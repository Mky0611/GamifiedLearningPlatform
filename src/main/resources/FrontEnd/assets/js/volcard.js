(function () {
  const PAGE_SIZE = 50;
  const FALLBACK_TOPICS = [
    { topicId: 1, name: 'General English' },
    { topicId: 3, name: 'Business English' },
    { topicId: 4, name: 'Technology' }
  ];
  const FALLBACK_CARDS = [
    { wordText: 'polymorphism', partOfSpeech: 'noun', meaningEn: 'the ability of different classes to respond to the same interface', meaningVi: 'tính đa hình trong lập trình hướng đối tượng', levelCefr: 'C1', itDomain: 'IT_OOP', itTier: 'Specialist', boardEligible: false },
    { wordText: 'continuous integration', partOfSpeech: 'noun', meaningEn: 'frequently merging developer code changes with automated builds', meaningVi: 'tích hợp liên tục trong quy trình phần mềm', levelCefr: 'B2', itDomain: 'IT_DEVOPS', itTier: 'Advanced', boardEligible: false },
    { wordText: 'authentication', partOfSpeech: 'noun', meaningEn: 'the process of verifying the identity of a user or system', meaningVi: 'xác thực danh tính người dùng', levelCefr: 'B2', itDomain: 'IT_SECURITY', itTier: 'Practitioner', boardEligible: false },
    { wordText: 'infrastructure', partOfSpeech: 'noun', meaningEn: 'foundational hardware, network, and cloud resources supporting applications', meaningVi: 'hạ tầng kỹ thuật và máy chủ', levelCefr: 'B2', itDomain: 'IT_CLOUD', itTier: 'Practitioner', boardEligible: false },
    { wordText: 'compile', partOfSpeech: 'verb', meaningEn: 'to convert source code into machine-executable instructions', meaningVi: 'biên dịch mã nguồn', levelCefr: 'B1', itDomain: 'IT_RUNTIMES', itTier: 'Foundation', boardEligible: true },
    { wordText: 'variable', partOfSpeech: 'noun', meaningEn: 'a named storage location in memory holding data', meaningVi: 'biến số lưu trữ', levelCefr: 'B1', itDomain: 'IT_PROG_FUND', itTier: 'Foundation', boardEligible: true },
    { wordText: 'firewall', partOfSpeech: 'noun', meaningEn: 'a network security system monitoring incoming and outgoing traffic', meaningVi: 'tường lửa bảo mật', levelCefr: 'B2', itDomain: 'IT_NETWORKS', itTier: 'Practitioner', boardEligible: true },
    { wordText: 'endpoint', partOfSpeech: 'noun', meaningEn: 'a specific URL where an API receives requests and serves resources', meaningVi: 'điểm cuối API', levelCefr: 'B1', itDomain: 'IT_BACKEND_API', itTier: 'Practitioner', boardEligible: true }
  ];

  const state = {
    topics: [],
    sets: [],
    cards: [],
    topicId: null,
    setId: null,
    index: 0,
    offset: 0,
    flipped: false,
    loading: false,
    total: 0,
    cefrFilter: 'ALL',
    searchQuery: '',
    searchDebounceTimer: null,
    cardsRequestSeq: 0,
    backendSource: 'loading',
    lastErrorAction: null,
    masteryByWordId: new Map(),
    masterySummary: null,
    recallBusy: false,
    activeChallenge: null
  };

  function status(text) {
    const el = document.getElementById('volcardStatus');
    if (el) el.textContent = text;
  }

  function showNotice(tone, html) {
    const el = document.getElementById('volcardNoticeBanner');
    if (!el) return;
    if (!html) {
      el.hidden = true;
      el.innerHTML = '';
      return;
    }
    el.hidden = false;
    el.innerHTML = `<div class="inline-message" data-tone="${tone}" style="margin-bottom:14px">${html}</div>`;
  }

  function updateServerBadge() {
    const pill = document.getElementById('volcardServerBadge');
    const txt = document.getElementById('volcardServerText');
    if (!pill || !txt) return;
    const isAuthSql = Boolean(window.appApi?.isBackendConnected?.());
    if (state.backendSource === 'sql' && isAuthSql) {
      pill.setAttribute('data-mode', 'sql');
      txt.textContent = 'SQL Server · Đã xác thực';
    } else if (state.backendSource === 'sql') {
      pill.setAttribute('data-mode', 'online');
      txt.textContent = 'SQL Server · Dữ liệu thật';
    } else if (state.backendSource === 'error') {
      pill.setAttribute('data-mode', 'demo');
      txt.textContent = 'Lỗi kết nối máy chủ';
    } else if (state.backendSource === 'demo') {
      pill.setAttribute('data-mode', 'demo');
      txt.textContent = 'Chế độ Demo Ngoại tuyến';
    } else {
      pill.setAttribute('data-mode', 'demo');
      txt.textContent = 'Đang tải dữ liệu...';
    }
  }

  function currentSet() {
    return state.sets.find((s) => s.vocabularySetId === state.setId) || null;
  }

  function updateMasteryText() {
    const el = document.getElementById('volcardMasteryText');
    if (!el) return;
    if (!window.appApi?.isBackendConnected?.()) {
      el.textContent = 'Đăng nhập để đồng bộ Word Mastery trên SQL Server';
      return;
    }
    if (state.masterySummary) {
      const rev = Number(state.masterySummary.uniqueReviewedCount || 0);
      const mas = Number(state.masterySummary.masteredCount || 0);
      el.textContent = `SQL Mastery: Đã ôn ${rev} từ · Thành thạo ${mas} từ`;
    } else {
      el.textContent = 'Đang kiểm tra dữ liệu Word Mastery...';
    }
  }

  async function refreshMasterySummary() {
    if (!window.appApi?.isBackendConnected?.()) {
      state.masteryByWordId = new Map();
      state.masterySummary = null;
      updateMasteryText();
      return;
    }
    const authSnapshot = window.appApi.getAuth();
    const epoch = window.appApi.getAuthEpoch?.() ?? 0;
    try {
      const summary = await window.appApi.getMasterySummary();
      if ((window.appApi.getAuthEpoch?.() ?? 0) !== epoch || window.appApi.getAuth()?.userId !== authSnapshot?.userId) {
        return;
      }
      const nextMap = new Map();
      (summary?.items || []).forEach((item) => {
        if (item.wordId != null) nextMap.set(Number(item.wordId), item);
      });
      state.masteryByWordId = nextMap;
      state.masterySummary = summary;
    } catch (_) {
      state.masterySummary = null;
    }
    updateMasteryText();
    renderCard();
  }

  function renderTopics() {
    const el = document.getElementById('topicList');
    if (!el) return;
    el.innerHTML = state.topics.map((t) =>
      `<button class="topic-item ${t.topicId === state.topicId ? 'is-active' : ''}" data-id="${t.topicId}" type="button">${window.appApi.escapeHtml(t.name || t.code || 'Topic')}</button>`
    ).join('');
    el.querySelectorAll('.topic-item').forEach((b) => {
      b.onclick = () => loadSets(Number(b.dataset.id));
    });
  }

  function renderSets() {
    const el = document.getElementById('setList');
    if (!el) return;
    el.innerHTML = state.sets.map((s) =>
      `<button class="set-item ${s.vocabularySetId === state.setId ? 'is-active' : ''}" data-id="${s.vocabularySetId}" type="button">
        <strong>${window.appApi.escapeHtml(s.title || 'Set')}</strong>
        <div class="small-muted">${Number(s.totalWords || 0)} từ · ${window.appApi.escapeHtml((s.languageCode || 'en').toUpperCase())} · ${window.appApi.escapeHtml(s.difficulty || 'Foundation')}</div>
        ${s.description ? `<div class="small-muted">${window.appApi.escapeHtml(s.description)}</div>` : ''}
      </button>`
    ).join('');
    el.querySelectorAll('.set-item').forEach((b) => {
      b.onclick = () => loadCards(Number(b.dataset.id), 0);
    });
  }

  function fitFlashWord() {
    const elWord = document.getElementById('flashWord');
    if (!elWord) return;
    elWord.style.fontSize = '';
    const maxW = elWord.parentElement ? elWord.parentElement.clientWidth - 2 : elWord.clientWidth;
    if (maxW <= 0) return;
    let computed = parseFloat(window.getComputedStyle(elWord).fontSize) || 28;
    while (elWord.scrollWidth > maxW + 1 && computed > 15) {
      computed -= 1;
      elWord.style.fontSize = `${computed}px`;
    }
  }

  function renderRecallBox(messageOnly = '') {
    const box = document.getElementById('volcardRecallBox');
    const flashCard = document.getElementById('flashCard');
    if (!box) return;
    if (messageOnly) {
      flashCard?.classList.remove('is-recall-hidden');
      box.hidden = false;
      box.innerHTML = `<div class="inline-message" data-tone="danger">${window.appApi.escapeHtml(messageOnly)}</div>`;
      return;
    }
    const ch = state.activeChallenge;
    if (!ch) {
      flashCard?.classList.remove('is-recall-hidden');
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    flashCard?.classList.add('is-recall-hidden');
    box.hidden = false;
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <strong><i class="bi bi-patch-check-fill"></i> Kiểm tra ghi nhớ (SQL Mastery):</strong>
        <button type="button" class="pixel-chip-btn" data-recall-cancel style="min-height:28px;padding:2px 8px">Hủy (Esc)</button>
      </div>
      <div>Chọn từ tiếng Anh đúng với nghĩa <em>"${window.appApi.escapeHtml(ch.promptMeaning || '')}"</em></div>
      <div class="volcard-recall-options">
        ${(ch.options || []).map((opt, idx) =>
          `<button class="volcard-recall-choice" type="button" data-recall-option="${window.appApi.escapeHtml(opt)}" data-recall-index="${idx + 1}"><span class="volcard-recall-key" aria-hidden="true">${idx + 1}</span> ${window.appApi.escapeHtml(opt)}</button>`
        ).join('')}
      </div>
    `;
    box.querySelector('[data-recall-cancel]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      state.activeChallenge = null;
      renderRecallBox();
      renderCard();
      document.getElementById('volcardRecallBtn')?.focus();
    });
    box.querySelectorAll('[data-recall-option]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        submitRecallOption(btn.dataset.recallOption);
      });
    });
    requestAnimationFrame(() => {
      box.querySelector('[data-recall-option]')?.focus();
    });
  }

  async function startRecallChallenge() {
    const card = state.cards[state.index];
    if (!card?.wordId || !window.appApi?.isBackendConnected?.() || state.recallBusy) return;
    state.recallBusy = true;
    const recallBtn = document.getElementById('volcardRecallBtn');
    if (recallBtn) recallBtn.disabled = true;
    try {
      const ch = await window.appApi.createMasteryChallenge(card.wordId);
      state.flipped = false;
      state.activeChallenge = ch;
      renderRecallBox();
      renderCard();
    } catch (err) {
      renderRecallBox(err.message || 'Không thể tạo thử thách ghi nhớ từ SQL Server.');
    } finally {
      state.recallBusy = false;
      if (recallBtn) recallBtn.disabled = false;
    }
  }

  async function submitRecallOption(selectedWord) {
    if (!state.activeChallenge || state.recallBusy) return;
    state.recallBusy = true;
    const challenge = state.activeChallenge;
    const box = document.getElementById('volcardRecallBox');
    box?.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    try {
      const res = await window.appApi.submitMasteryRecall({
        challengeId: challenge.challengeId,
        wordId: challenge.wordId,
        selectedWord
      });
      state.activeChallenge = null;
      await refreshMasterySummary();
      if (res.correct) {
        status(`SQL Server đã xác nhận: ${res.masteryState || 'REVIEWED_CORRECT'}.`);
        window.appApi.showGameToast?.({
          title: res.masteryState === 'MASTERED' ? 'Thành thạo từ vựng (SQL)!' : 'Ghi nhớ chính xác (SQL)!',
          message: res.message || `Đã cập nhật trạng thái Word Mastery: ${res.masteryState}`,
          tone: 'success',
          icon: '/ui/assets/ui/kibyra/icon32.png'
        });
      } else {
        status(res.message || 'Chưa chính xác. Bạn có thể tạo thử thách mới để ôn lại.');
        window.appApi.showGameToast?.({
          title: 'Chưa chính xác',
          message: res.message || 'Hãy lật thẻ xem lại nghĩa và thử lại.',
          tone: 'warning',
          icon: '/ui/assets/ui/kibyra/icon36.png'
        });
      }
      renderRecallBox();
    } catch (err) {
      state.activeChallenge = null;
      renderRecallBox(err.message || 'Không thể gửi kết quả ôn tập về SQL Server.');
    } finally {
      state.recallBusy = false;
    }
  }

  function updatePaginationControls() {
    const nav = document.getElementById('volcardPageNav');
    const prevPageBtn = document.getElementById('prevPageBtn');
    const nextPageBtn = document.getElementById('nextPageBtn');
    const label = document.getElementById('volcardPageLabel');
    if (!nav || !prevPageBtn || !nextPageBtn || !label) return;
    if (state.total <= PAGE_SIZE || state.backendSource !== 'sql') {
      nav.hidden = true;
      return;
    }
    const totalPages = Math.max(1, Math.ceil(state.total / PAGE_SIZE));
    const currentPage = Math.floor(state.offset / PAGE_SIZE) + 1;
    nav.hidden = false;
    label.textContent = `Trang ${currentPage} / ${totalPages} (${state.total} từ)`;
    prevPageBtn.disabled = state.loading || state.offset <= 0;
    nextPageBtn.disabled = state.loading || (state.offset + state.cards.length >= state.total);
  }

  function renderCard() {
    const card = state.cards[state.index];
    const set = currentSet();

    const elWord = document.getElementById('flashWord');
    const elMeaning = document.getElementById('flashMeaning');
    const elMeaningEn = document.getElementById('flashMeaningEn');
    const elMeaningVi = document.getElementById('flashMeaningVi');
    const elSet = document.getElementById('flashSet');
    const elIndex = document.getElementById('flashIndex');
    const elCard = document.getElementById('flashCard');
    const elPos = document.getElementById('flashPos');
    const elPosBack = document.getElementById('flashPosBack');
    const elCefr = document.getElementById('flashCefr');
    const elTier = document.getElementById('flashTier');
    const elDomain = document.getElementById('flashDomain');
    const elMasteryBadge = document.getElementById('flashMasteryBadge');
    const elBoardTag = document.getElementById('flashBoardTag');
    const elProgText = document.getElementById('volcardProgressText');
    const elProgFill = document.getElementById('volcardProgressFill');
    const prevBtn = document.getElementById('prevBtn');
    const flipBtn = document.getElementById('flipBtn');
    const nextBtn = document.getElementById('nextBtn');
    const ttsBtn = document.getElementById('ttsBtn');
    const recallBtn = document.getElementById('volcardRecallBtn');
    const resetFilterBtn = document.getElementById('resetFilterBtn');
    const retryBtn = document.getElementById('volcardRetryBtn');

    if (retryBtn) retryBtn.hidden = state.backendSource !== 'error' && state.backendSource !== 'demo';
    const hasFilter = state.cefrFilter !== 'ALL' || Boolean(state.searchQuery);
    if (resetFilterBtn) resetFilterBtn.hidden = !hasFilter;

    if (state.loading) {
      if (elWord) elWord.textContent = 'Đang tải thẻ...';
      if (elMeaning) elMeaning.textContent = 'Đang lấy dữ liệu từ vựng...';
      if (elMeaningEn) elMeaningEn.textContent = '';
      if (elMasteryBadge) elMasteryBadge.hidden = true;
      if (elBoardTag) elBoardTag.hidden = true;
      if (prevBtn) prevBtn.disabled = true;
      if (flipBtn) flipBtn.disabled = true;
      if (nextBtn) nextBtn.disabled = true;
      if (ttsBtn) ttsBtn.disabled = true;
      if (recallBtn) recallBtn.hidden = true;
      updatePaginationControls();
      return;
    }

    if (!card) {
      if (elWord) elWord.textContent = state.backendSource === 'error' ? 'Mất kết nối' : 'Không có thẻ';
      if (elMeaning) {
        elMeaning.textContent = state.backendSource === 'error'
          ? 'Không thể tải thẻ từ SQL Server.'
          : 'Không tìm thấy từ phù hợp với bộ lọc.';
      }
      if (elMeaningEn) {
        elMeaningEn.textContent = state.backendSource === 'error'
          ? 'Vui lòng kiểm tra backend rồi bấm Thử lại.'
          : 'Hãy đổi cấp độ CEFR hoặc xóa từ khóa tìm kiếm.';
      }
      if (elMeaningVi) elMeaningVi.textContent = set?.title || 'Bộ từ vựng';
      if (elSet) elSet.textContent = set?.title || 'Vocabulary set';
      if (elIndex) elIndex.textContent = '0/0';
      if (elPos) elPos.textContent = 'word';
      if (elPosBack) elPosBack.textContent = 'word';
      if (elCefr) elCefr.textContent = 'CEFR: --';
      if (elTier) elTier.textContent = set?.difficulty || 'Foundation';
      if (elDomain) elDomain.textContent = 'General';
      if (elMasteryBadge) elMasteryBadge.hidden = true;
      if (elBoardTag) elBoardTag.hidden = true;
      if (elProgText) elProgText.textContent = 'Thẻ 0 / 0';
      if (elProgFill) elProgFill.style.width = '0%';
      if (elCard) elCard.classList.remove('is-flipped');
      if (prevBtn) prevBtn.disabled = true;
      if (flipBtn) flipBtn.disabled = true;
      if (nextBtn) nextBtn.disabled = true;
      if (ttsBtn) ttsBtn.disabled = true;
      if (recallBtn) recallBtn.hidden = true;
      status(state.backendSource === 'error' ? 'Lỗi tải dữ liệu từ SQL Server. Hãy bấm Thử lại.' : 'Không có từ nào trong bộ lọc này.');
      updatePaginationControls();
      return;
    }

    if (prevBtn) prevBtn.disabled = state.cards.length <= 1;
    if (flipBtn) flipBtn.disabled = false;
    if (nextBtn) nextBtn.disabled = state.cards.length <= 1;
    if (ttsBtn) ttsBtn.disabled = false;

    const wordText = card.wordText || card.word || 'word';
    const cefrText = card.levelCefr ? `CEFR: ${card.levelCefr}` : 'CEFR: Chưa phân cấp';
    const posText = card.partOfSpeech || 'noun';
    const tierText = card.itTier || set?.difficulty || 'Foundation';
    const domainText = card.itDomain || set?.topicName || 'General';
    const absoluteNum = state.offset + state.index + 1;
    const totalCount = Math.max(state.total || state.cards.length, state.cards.length);
    const pct = totalCount > 0 ? Math.min(100, Math.round((absoluteNum / totalCount) * 100)) : 0;

    const recallActive = Boolean(state.activeChallenge);
    if (elWord) elWord.textContent = recallActive ? '🔒 Đang kiểm tra ghi nhớ...' : wordText;
    if (elMeaning) elMeaning.textContent = card.meaningVi || 'Chưa có nghĩa tiếng Việt';
    if (elMeaningEn) elMeaningEn.textContent = card.meaningEn || '';
    if (elMeaningVi) elMeaningVi.textContent = recallActive ? 'Hoàn tất Recall để xem lại từ gốc' : `Từ gốc: ${wordText}`;
    if (ttsBtn) ttsBtn.disabled = recallActive;
    if (flipBtn) flipBtn.disabled = recallActive;
    if (elPos) elPos.textContent = posText;
    if (elPosBack) elPosBack.textContent = posText;
    if (elCefr) elCefr.textContent = cefrText;
    if (elTier) elTier.textContent = tierText;
    if (elDomain) elDomain.textContent = domainText;
    if (elSet) elSet.textContent = [set?.title || 'Vocabulary set', (set?.languageCode || 'en').toUpperCase()].join(' · ');
    if (elIndex) elIndex.textContent = `${state.index + 1}/${state.cards.length}`;
    if (elProgText) elProgText.textContent = `Thẻ ${absoluteNum} / ${totalCount}`;
    if (elProgFill) elProgFill.style.width = `${pct}%`;

    // Strictly only show learned/mastered status when confirmed by SQL Server Mastery API
    const masteryRow = card.wordId != null ? state.masteryByWordId.get(Number(card.wordId)) : null;
    if (elMasteryBadge) {
      if (masteryRow && String(masteryRow.masteryState || '').toUpperCase() === 'MASTERED') {
        elMasteryBadge.hidden = false;
        elMasteryBadge.textContent = 'SQL · Thành thạo';
      } else if (masteryRow && Number(masteryRow.timesAnsweredCorrect || 0) > 0) {
        elMasteryBadge.hidden = false;
        elMasteryBadge.textContent = 'SQL · Đã ôn đúng';
      } else {
        elMasteryBadge.hidden = true;
      }
    }

    if (elBoardTag) {
      elBoardTag.hidden = !card.boardEligible;
    }

    const canSqlRecall = Boolean(window.appApi?.isBackendConnected?.() && card.wordId && state.backendSource === 'sql');
    if (recallBtn) recallBtn.hidden = !canSqlRecall;

    if (elCard) {
      elCard.classList.toggle('is-flipped', state.flipped);
    }
    if (flipBtn) {
      flipBtn.setAttribute('aria-pressed', String(state.flipped));
    }
    requestAnimationFrame(fitFlashWord);
    status(`Đang xem thẻ ${state.index + 1}/${state.cards.length}${totalCount > state.cards.length ? ` (tổng ${totalCount} từ)` : ''}. Click thẻ hoặc nhấn Space để lật.`);
    updatePaginationControls();
  }

  function speakCurrentWord() {
    const card = state.cards[state.index];
    if (!card) return;
    const wordText = card.wordText || card.word;
    if (!wordText) return;

    if ('speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function') {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(wordText);
        utterance.lang = 'en-US';
        utterance.rate = 0.9;
        utterance.onerror = () => status('Không phát được âm thanh trên trình duyệt này.');
        window.speechSynthesis.speak(utterance);
      } catch (_) {
        status('Trình duyệt không hỗ trợ phát âm lúc này.');
      }
    } else {
      status('Trình duyệt không hỗ trợ Web Speech API.');
    }
  }

  async function loadTopics() {
    state.loading = true;
    state.backendSource = 'loading';
    state.lastErrorAction = () => loadTopics();
    updateServerBadge();
    renderCard();

    try {
      const topics = await window.appApi.getVolcardTopics();
      if (Array.isArray(topics) && topics.length) {
        state.topics = topics;
        state.backendSource = 'sql';
        showNotice('', '');
      } else if (window.appApi?.isBackendConnected?.()) {
        state.topics = [];
        state.sets = [];
        state.cards = [];
        state.loading = false;
        state.backendSource = 'error';
        updateServerBadge();
        showNotice('danger', '<strong>Lỗi tải từ SQL Server:</strong> Không nhận được danh sách chủ đề.');
        renderTopics();
        renderSets();
        renderCard();
        return;
      } else {
        state.topics = FALLBACK_TOPICS;
        state.backendSource = 'demo';
        showNotice('preview', '<strong>Chế độ Demo ngoại tuyến:</strong> Máy chủ SQL chưa chạy, đang hiển thị bộ từ mẫu để xem trước.');
      }
    } catch (err) {
      if (window.appApi?.isBackendConnected?.()) {
        state.topics = [];
        state.sets = [];
        state.cards = [];
        state.loading = false;
        state.backendSource = 'error';
        updateServerBadge();
        showNotice('danger', `<strong>Lỗi tải từ SQL Server:</strong> ${window.appApi.escapeHtml(err.message || 'Không kết nối được máy chủ.')}`);
        renderTopics();
        renderSets();
        renderCard();
        return;
      }
      state.topics = FALLBACK_TOPICS;
      state.backendSource = 'demo';
      showNotice('preview', '<strong>Chế độ Demo ngoại tuyến:</strong> Máy chủ SQL chưa chạy, đang hiển thị bộ từ mẫu để xem trước.');
    }
    updateServerBadge();
    state.topicId = state.topics[0].topicId;
    renderTopics();
    await loadSets(state.topicId);
  }

  async function loadSets(topicId) {
    state.topicId = topicId;
    state.lastErrorAction = () => loadSets(topicId);
    renderTopics();
    if (state.backendSource === 'demo') {
      state.sets = [{ vocabularySetId: topicId * 100 + 1, title: 'Demo Starter Pack', totalWords: FALLBACK_CARDS.length, languageCode: 'en', difficulty: 'Practitioner', description: 'Bộ thẻ mẫu ngoại tuyến' }];
    } else {
      try {
        const fetchedSets = await window.appApi.getVolcardSets(topicId);
        if (Array.isArray(fetchedSets) && fetchedSets.length) {
          state.sets = fetchedSets;
          state.backendSource = 'sql';
        } else if (window.appApi?.isBackendConnected?.()) {
          state.sets = [];
          state.cards = [];
          state.loading = false;
          state.backendSource = 'error';
          updateServerBadge();
          showNotice('danger', '<strong>Lỗi tải bộ từ:</strong> Không có bộ từ vựng cho chủ đề này.');
          renderSets();
          renderCard();
          return;
        } else {
          state.sets = [{ vocabularySetId: topicId * 100 + 1, title: 'Demo Starter Pack', totalWords: FALLBACK_CARDS.length, languageCode: 'en', difficulty: 'Practitioner', description: 'Bộ thẻ mẫu ngoại tuyến' }];
          state.backendSource = 'demo';
        }
      } catch (err) {
        if (window.appApi?.isBackendConnected?.()) {
          state.sets = [];
          state.cards = [];
          state.loading = false;
          state.backendSource = 'error';
          updateServerBadge();
          showNotice('danger', `<strong>Lỗi tải bộ từ:</strong> ${window.appApi.escapeHtml(err.message || 'Mất kết nối.')}`);
          renderSets();
          renderCard();
          return;
        }
        state.sets = [{ vocabularySetId: topicId * 100 + 1, title: 'Demo Starter Pack', totalWords: FALLBACK_CARDS.length, languageCode: 'en', difficulty: 'Practitioner', description: 'Bộ thẻ mẫu ngoại tuyến' }];
        state.backendSource = 'demo';
      }
    }
    updateServerBadge();
    state.setId = state.sets[0]?.vocabularySetId || null;
    renderSets();
    if (state.setId) {
      await loadCards(state.setId, 0);
    } else {
      state.cards = [];
      state.loading = false;
      renderCard();
    }
  }

  async function loadCards(setId, offset = 0) {
    const seq = ++state.cardsRequestSeq;
    state.setId = setId;
    state.offset = Math.max(0, Number(offset || 0));
    state.index = 0;
    state.flipped = false;
    state.activeChallenge = null;
    state.loading = true;
    state.lastErrorAction = () => loadCards(setId, state.offset);
    renderRecallBox();
    renderSets();
    renderCard();

    if (state.backendSource === 'demo') {
      state.cards = filterFallbackCards();
      state.total = state.cards.length;
      state.loading = false;
      renderCard();
      return;
    }

    try {
      const page = await window.appApi.getVolcardCards(setId, state.offset, PAGE_SIZE, state.cefrFilter, state.searchQuery);
      if (seq !== state.cardsRequestSeq) return;
      state.cards = Array.isArray(page?.cards) ? page.cards : (Array.isArray(page) ? page : []);
      state.total = Number(page?.total ?? state.cards.length ?? 0);
      state.backendSource = 'sql';
      showNotice('', '');
    } catch (err) {
      if (seq !== state.cardsRequestSeq) return;
      if (window.appApi?.isBackendConnected?.()) {
        state.cards = [];
        state.total = 0;
        state.backendSource = 'error';
        showNotice('danger', `<strong>Lỗi tải thẻ từ vựng:</strong> ${window.appApi.escapeHtml(err.message || 'Mất kết nối máy chủ.')}`);
      } else {
        state.cards = filterFallbackCards();
        state.total = state.cards.length;
        state.backendSource = 'demo';
        showNotice('preview', '<strong>Chế độ Demo ngoại tuyến:</strong> Đang hiển thị bộ thẻ mẫu, không ghi nhận tiến trình SQL Server.');
      }
    }
    state.loading = false;
    updateServerBadge();
    renderCard();
  }

  function filterFallbackCards() {
    return FALLBACK_CARDS.filter((item) => {
      if (state.cefrFilter && state.cefrFilter !== 'ALL') {
        if (state.cefrFilter === 'UNKNOWN') {
          if (item.levelCefr) return false;
        } else if (item.levelCefr !== state.cefrFilter) {
          return false;
        }
      }
      if (state.searchQuery) {
        const q = state.searchQuery.toLowerCase();
        return item.wordText.toLowerCase().includes(q) || item.meaningVi.toLowerCase().includes(q);
      }
      return true;
    });
  }

  function flipCard() {
    if (state.loading || !state.cards.length || state.activeChallenge) return;
    state.flipped = !state.flipped;
    renderCard();
  }

  function prevCard() {
    if (state.loading || !state.cards.length) return;
    if (state.index === 0 && state.backendSource === 'sql' && state.offset > 0 && state.setId) {
      loadCards(state.setId, Math.max(0, state.offset - PAGE_SIZE));
      return;
    }
    state.flipped = false;
    state.activeChallenge = null;
    state.index = (state.index - 1 + state.cards.length) % state.cards.length;
    renderRecallBox();
    renderCard();
  }

  function nextCard() {
    if (state.loading || !state.cards.length) return;
    if (state.index === state.cards.length - 1 && state.backendSource === 'sql' && state.offset + state.cards.length < state.total && state.setId) {
      loadCards(state.setId, state.offset + PAGE_SIZE);
      return;
    }
    state.flipped = false;
    state.activeChallenge = null;
    state.index = (state.index + 1) % state.cards.length;
    renderRecallBox();
    renderCard();
  }

  function resetFilters() {
    state.cefrFilter = 'ALL';
    state.searchQuery = '';
    const input = document.getElementById('volcardSearch');
    if (input) input.value = '';
    document.querySelectorAll('#cefrPills .cefr-pill').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.level === 'ALL');
    });
    if (state.setId) loadCards(state.setId, 0);
  }

  function bindCefrPills() {
    const container = document.getElementById('cefrPills');
    if (!container) return;
    container.querySelectorAll('.cefr-pill').forEach((btn) => {
      btn.onclick = () => {
        container.querySelectorAll('.cefr-pill').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        state.cefrFilter = btn.dataset.level || 'ALL';
        if (state.setId) loadCards(state.setId, 0);
      };
    });
  }

  function bindSearchInput() {
    const input = document.getElementById('volcardSearch');
    if (!input) return;
    input.oninput = (e) => {
      clearTimeout(state.searchDebounceTimer);
      state.searchDebounceTimer = setTimeout(() => {
        state.searchQuery = (e.target.value || '').trim();
        if (state.setId) loadCards(state.setId, 0);
      }, 280);
    };
  }

  document.addEventListener('DOMContentLoaded', async () => {
    window.appApi.renderNavUser();
    window.appApi.bindMobileNav();
    await window.appApi.syncAuthSession?.();

    bindCefrPills();
    bindSearchInput();
    updateMasteryText();

    document.getElementById('flipBtn')?.addEventListener('click', flipCard);
    document.getElementById('nextBtn')?.addEventListener('click', nextCard);
    document.getElementById('prevBtn')?.addEventListener('click', prevCard);
    document.getElementById('ttsBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      speakCurrentWord();
    });
    document.getElementById('volcardRecallBtn')?.addEventListener('click', startRecallChallenge);
    document.getElementById('resetFilterBtn')?.addEventListener('click', resetFilters);
    document.getElementById('volcardRetryBtn')?.addEventListener('click', () => {
      if (state.backendSource === 'demo' || typeof state.lastErrorAction !== 'function') {
        loadTopics();
      } else {
        state.lastErrorAction();
      }
    });
    document.getElementById('prevPageBtn')?.addEventListener('click', () => {
      if (state.setId && state.offset > 0) loadCards(state.setId, Math.max(0, state.offset - PAGE_SIZE));
    });
    document.getElementById('nextPageBtn')?.addEventListener('click', () => {
      if (state.setId && state.offset + state.cards.length < state.total) loadCards(state.setId, state.offset + PAGE_SIZE);
    });

    const flashCard = document.getElementById('flashCard');
    if (flashCard) {
      flashCard.addEventListener('click', flipCard);
      flashCard.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          flipCard();
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || document.querySelector('#rpgActiveModal')) return;
      if (state.activeChallenge) {
        if (e.key === 'Escape') {
          e.preventDefault();
          state.activeChallenge = null;
          renderRecallBox();
          renderCard();
          document.getElementById('volcardRecallBtn')?.focus();
          return;
        }
        if (/^[1-4]$/.test(e.key) && !state.recallBusy) {
          const idx = Number(e.key) - 1;
          const opt = state.activeChallenge.options?.[idx];
          if (opt) {
            e.preventDefault();
            submitRecallOption(opt);
          }
          return;
        }
        return;
      }
      if (e.key === 'ArrowLeft') { e.preventDefault(); prevCard(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); nextCard(); }
    });

    window.addEventListener('resize', fitFlashWord);
    window.addEventListener('glp:auth-changed', () => {
      refreshMasterySummary();
      loadTopics();
    });

    await Promise.allSettled([refreshMasterySummary(), loadTopics()]);
  });
})();
