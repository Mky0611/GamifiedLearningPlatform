(function(){
  function initShell(){
    if(window.appApi){
      window.appApi.renderNavUser();
      window.appApi.bindMobileNav();
    }
  }

  function setText(id, value){
    const el=document.getElementById(id);
    if(el) el.textContent=String(value);
  }

  function setHtml(id, value){
    const el=document.getElementById(id);
    if(el) el.innerHTML=value;
  }

  function escapeHtml(input){
    if(window.appApi && window.appApi.escapeHtml) return window.appApi.escapeHtml(input);
    return String(input ?? '').replace(/[&<>"']/g,(ch)=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
  }

  function normalizeConfig(arg, fallback){
    if(typeof arg === 'string') return { ...fallback, mountId: arg };
    return { ...fallback, ...(arg || {}) };
  }

  function mountQuiz(configOrMountId, scoreId, progressId) {
    const config = typeof configOrMountId === 'string'
      ? { mountId: configOrMountId, scoreId, progressId }
      : normalizeConfig(configOrMountId, {
          mountId: 'quizMount',
          scoreId: 'quizScore',
          progressId: 'quizProgress',
          streakId: 'quizStreak',
          noteId: 'quizNote'
        });

    const fallbackQuestions = [
      { question: 'What does "Polymorphism" mean in Object-Oriented Programming?', choices: ['Data hiding inside private fields', 'Multiple forms sharing a common interface', 'Single-table inheritance only', 'Manual memory deallocation'], correct: 1, explain: 'Polymorphism (Tính đa hình) cho phép cùng một phương thức hoạt động linh hoạt trên các kiểu đối tượng khác nhau.' },
      { question: 'Which process verifies "Authentication" before granting access?', choices: ['Encrypting backups offline', 'Verifying who a user is (identity check)', 'Compressing static CSS files', 'Restarting SQL Server'], correct: 1, explain: 'Authentication là xác thực danh tính người dùng trước bước Authorization (phân quyền).' },
      { question: 'What is the primary goal of "Continuous Integration" (CI)?', choices: ['Merging code frequently with automated builds & tests', 'Deploying without automated checks', 'Replacing SQL Server with JSON', 'Editing HTML manually on prod'], correct: 0, explain: 'CI giúp tích hợp mã thường xuyên kèm kiểm thử tự động để phát hiện lỗi sớm.' },
      { question: 'Which term describes an API request safe to retry without duplicate rewards?', choices: ['Race condition', 'Idempotent', 'Deadlock', 'Overflow'], correct: 1, explain: 'Idempotent (lũy đẳng) đảm bảo gọi lại nhiều lần không phát sinh phần thưởng hay giao dịch trùng lặp.' },
      { question: 'In Lex Raid, what happens when you solve the Core Word?', choices: ['Changes account password', 'Triggers critical strike to shatter the boss phase', 'Deletes your leaderboard rank', 'Turns off pixel art mode'], correct: 1, explain: 'Giải đúng Từ Khóa Cốt Lõi (Core Word) tung đòn chí mạng vào Boss.' }
    ];

    const mount = document.getElementById(config.mountId);
    if (!mount) return;

    let phase = 'LOADING'; // LOADING | INTRO | INTRO_ERROR | ACTIVE | GRADED | COMPLETED
    let sets = [];
    let selectedSetId = null;
    let questions = [];
    let backendSessionId = null;
    let backendEnabled = false;
    let sessionAuthSnapshot = null;
    let index = 0;
    let score = 0;
    let streak = 0;
    let correctCount = 0;
    let answeredCount = 0;
    let selectedChoice = null;
    let gradedResult = null;
    let finalSummary = null;
    let masteryUpdates = [];
    let introError = '';
    let submitError = '';
    let startingBusy = false;
    let submittingBusy = false;
    let questionShownAt = Date.now();

    function totalCount() {
      return questions.length || 0;
    }

    function currentQuestion() {
      return questions[index] || null;
    }

    function setNote(value) {
      if (config.noteId) setText(config.noteId, value);
    }

    function syncHeaderMode() {
      const pill = document.getElementById('quizModePill');
      const txt = document.getElementById('quizModeText');
      const stat = document.getElementById('quizModeStat');
      const isSql = Boolean(window.appApi?.isBackendConnected?.());
      if (pill && txt) {
        if (backendEnabled || (phase === 'INTRO' && isSql)) {
          pill.setAttribute('data-mode', 'sql');
          txt.textContent = 'SQL Server · Tính EXP thật';
        } else if (phase === 'INTRO_ERROR') {
          pill.setAttribute('data-mode', 'demo');
          txt.textContent = 'Lỗi kết nối máy chủ';
        } else {
          pill.setAttribute('data-mode', 'demo');
          txt.textContent = 'Chế độ Demo · Không lưu SQL';
        }
      }
      if (stat) {
        stat.textContent = backendEnabled || isSql ? 'SQL Server' : 'Demo';
      }
    }

    function syncMeta() {
      setText(config.scoreId, score);
      const total = totalCount();
      const shownIdx = total > 0 ? Math.min(phase === 'COMPLETED' ? total : index + 1, total) : 0;
      setText(config.progressId, `${shownIdx} / ${total}`);
      if (config.streakId) setText(config.streakId, `${streak}`);
      const bar = document.getElementById('quizProgressBar');
      if (bar) {
        const pct = total > 0 ? Math.min(100, Math.round((answeredCount / total) * 100)) : 0;
        bar.style.width = `${pct}%`;
      }
      syncHeaderMode();
    }

    function renderIntro() {
      syncMeta();
      const isSql = Boolean(window.appApi?.isBackendConnected?.());
      if (phase === 'LOADING') {
        mount.innerHTML = `<div class="quiz-intro-card"><div class="empty-state">Đang tải danh sách bài khảo hạch...</div></div>`;
        return;
      }
      if (phase === 'INTRO_ERROR') {
        mount.innerHTML = `
          <div class="quiz-intro-card">
            <div class="inline-message" data-tone="danger"><strong>Không thể tải bộ đề từ SQL Server:</strong> ${escapeHtml(introError || 'Lỗi mạng hoặc máy chủ.')}</div>
            <div class="quiz-actions-bar">
              <button class="pixel-btn pixel-btn--primary" type="button" data-quiz-reload-sets><i class="bi bi-arrow-clockwise"></i> Thử lại</button>
              <button class="pixel-btn pixel-btn--wood" type="button" data-quiz-start-demo><i class="bi bi-controller"></i> Chơi bản Demo ngoại tuyến</button>
            </div>
          </div>`;
        mount.querySelector('[data-quiz-reload-sets]')?.addEventListener('click', loadSets);
        mount.querySelector('[data-quiz-start-demo]')?.addEventListener('click', startDemoSession);
        return;
      }

      const activeSets = sets.length ? sets : [{
        questionSetId: 'demo-it',
        title: 'Bộ đề chuẩn IT & Lex Raid (Demo)',
        description: '5 câu hỏi trắc nghiệm OOP, Authentication, CI và Idempotency.',
        totalQuestions: fallbackQuestions.length,
        timeLimitSec: 60
      }];
      if (!selectedSetId || !activeSets.some((s) => String(s.questionSetId) === String(selectedSetId))) {
        selectedSetId = activeSets[0].questionSetId;
      }

      setNote(isSql
        ? 'Hoàn thành trọn bộ câu hỏi để SQL Server chấm điểm, cộng EXP và Xu.'
        : 'Bạn đang ở chế độ Demo. Đăng nhập tài khoản để lưu điểm và nhận EXP thật trên SQL Server.');

      mount.innerHTML = `
        <div class="quiz-intro-card">
          ${!isSql ? `<div class="inline-message" data-tone="preview"><i class="bi bi-info-circle"></i> <strong>Chế độ Demo:</strong> Bạn có thể luyện tập ngay, hoặc <button type="button" data-quiz-open-auth style="background:none;border:0;padding:0;color:inherit;font-weight:800;text-decoration:underline;cursor:pointer">đăng nhập SQL Server</button> để nhận EXP thật.</div>` : ''}
          ${submitError ? `<div class="inline-message" data-tone="danger">${escapeHtml(submitError)}</div>` : ''}
          <div class="quiz-set-list" role="radiogroup" aria-label="Chọn bộ câu hỏi Quiz">
            ${activeSets.map((s) => `
              <button type="button" class="quiz-set-option ${String(s.questionSetId) === String(selectedSetId) ? 'is-active' : ''}" data-quiz-set="${escapeHtml(s.questionSetId)}">
                <strong>${escapeHtml(s.title || 'Quiz Set')}</strong>
                <div class="small-muted">${escapeHtml(s.description || 'Khảo hạch trắc nghiệm tiếng Anh & IT.')}</div>
                <div class="quiz-set-option__meta">
                  <span><i class="bi bi-list-check"></i> ${Number(s.totalQuestions || 5)} câu</span>
                  <span><i class="bi bi-clock"></i> ${Number(s.timeLimitSec || 60)} giây</span>
                  <span><i class="bi bi-award"></i> ${isSql ? 'Có EXP & Xu SQL' : 'Luyện tập Demo'}</span>
                </div>
              </button>
            `).join('')}
          </div>
          <div class="quiz-actions-bar">
            <span class="small-muted">${isSql ? 'Phiên thi sẽ được bảo vệ bằng JWT & khóa chống nộp trùng.' : 'Chế độ chơi thử không ghi nhận EXP vào DB.'}</span>
            <button class="pixel-btn pixel-btn--primary ${startingBusy ? 'is-loading' : ''}" type="button" data-quiz-start ${startingBusy ? 'disabled' : ''}>
              <i class="bi bi-play-fill"></i> ${startingBusy ? 'Đang khởi tạo...' : (isSql ? 'Bắt đầu Khảo Hạch' : 'Chơi thử (Demo)')}
            </button>
          </div>
        </div>`;

      mount.querySelectorAll('[data-quiz-set]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedSetId = btn.dataset.quizSet;
          renderIntro();
        });
      });
      mount.querySelector('[data-quiz-open-auth]')?.addEventListener('click', () => {
        window.appApi?.openAuthModal?.('login');
      });
      mount.querySelector('[data-quiz-start]')?.addEventListener('click', () => {
        if (isSql) startBackendSession();
        else startDemoSession();
      });
    }

    async function loadSets() {
      phase = 'LOADING';
      introError = '';
      submitError = '';
      renderIntro();
      const isSql = Boolean(window.appApi?.isBackendConnected?.());
      try {
        const fetched = await window.appApi.getQuizSets();
        sets = Array.isArray(fetched) ? fetched : [];
        if (isSql && !sets.length) {
          phase = 'INTRO_ERROR';
          introError = 'Chưa có bộ đề Quiz đang hoạt động trong SQL Server.';
        } else {
          phase = 'INTRO';
        }
      } catch (err) {
        sets = [];
        if (isSql) {
          phase = 'INTRO_ERROR';
          introError = err.message || 'Không kết nối được backend Quiz.';
        } else {
          phase = 'INTRO';
        }
      }
      renderIntro();
    }

    async function startBackendSession() {
      if (startingBusy) return;
      const auth = window.appApi?.getAuth?.();
      const userId = window.appApi?.getCurrentUserId?.();
      if (!auth?.accessToken || !userId || !window.appApi?.isBackendConnected?.()) {
        submitError = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
        renderIntro();
        return;
      }
      startingBusy = true;
      submitError = '';
      renderIntro();
      const capturedEpoch = window.appApi.getAuthEpoch?.() ?? 0;
      try {
        const session = await window.appApi.startQuizSession({
          userId,
          questionSetId: Number(selectedSetId || sets[0]?.questionSetId || 1)
        });
        if ((window.appApi.getAuthEpoch?.() ?? 0) !== capturedEpoch || Number(window.appApi.getAuth?.()?.userId || 0) !== Number(userId)) {
          startingBusy = false;
          loadSets();
          return;
        }
        if (!Array.isArray(session?.questions) || !session.questions.length) {
          throw new Error('Bộ đề chưa có câu hỏi hợp lệ.');
        }
        backendEnabled = true;
        backendSessionId = session.gameSessionId;
        sessionAuthSnapshot = { userId, accessToken: auth.accessToken, epoch: capturedEpoch };
        questions = session.questions.map((q) => ({
          questionId: q.questionId,
          questionText: q.questionText,
          difficulty: q.difficulty,
          pointsBase: q.pointsBase || 10,
          options: q.options || []
        }));
        index = 0;
        score = Number(session.scoreTotal || 0);
        streak = 0;
        correctCount = 0;
        answeredCount = Number(session.answeredCount || 0);
        selectedChoice = null;
        gradedResult = null;
        finalSummary = null;
        masteryUpdates = [];
        questionShownAt = Date.now();
        phase = 'ACTIVE';
        renderQuestion();
      } catch (err) {
        submitError = err.message || 'Không thể bắt đầu phiên Quiz trên máy chủ.';
        phase = 'INTRO';
      } finally {
        startingBusy = false;
        if (phase === 'INTRO') {
          renderIntro();
        }
      }
    }

    function startDemoSession() {
      backendEnabled = false;
      backendSessionId = null;
      sessionAuthSnapshot = null;
      questions = [...fallbackQuestions];
      index = 0;
      score = 0;
      streak = 0;
      correctCount = 0;
      answeredCount = 0;
      selectedChoice = null;
      gradedResult = null;
      finalSummary = null;
      submitError = '';
      questionShownAt = Date.now();
      phase = 'ACTIVE';
      renderQuestion();
    }

    function renderCompletedSummary() {
      syncMeta();
      const total = totalCount();
      const res = finalSummary || {};
      const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
      const lastVerdict = gradedResult
        ? `<div class="inline-message" data-tone="${gradedResult.correct ? 'success' : 'danger'}">${gradedResult.correct ? `Câu cuối chính xác (+${Number(gradedResult.pointsEarned || 0)} điểm).` : 'Câu cuối chưa chính xác.'}</div>`
        : '';

      if (backendEnabled) {
        const xpEarned = Number(res.xpEarned || 0);
        const coinsEarned = Number(res.coinsEarned || 0);
        const levelUpHtml = res.levelUpOccurred
          ? `<div class="inline-message" data-tone="success"><strong>⭐ LEVEL UP! Bạn đã đạt Level ${Number(res.newLevel || 1)}!</strong></div>`
          : '';
        const syncedWordsHtml = masteryUpdates.length
          ? `<div class="quiz-mastery-summary" role="region" aria-label="Đồng bộ từ vựng Mastery">
              <div class="quiz-mastery-summary__head"><i class="bi bi-mortarboard-fill" aria-hidden="true"></i> <strong>Mastery &amp; SRS đã đồng bộ (${masteryUpdates.length} từ)</strong></div>
              <div class="quiz-mastery-chips">${masteryUpdates.map((m) => `
                <span class="quiz-mastery-chip ${m.dueForRecall ? 'is-due' : 'is-synced'}">
                  <strong>${escapeHtml(m.wordText || 'Word')}</strong>
                  <span>${escapeHtml(m.dueForRecall ? 'Cần Recall' : (m.masteryState || 'REVIEWED'))} · ${Number(m.masteryScore || 0)}%</span>
                </span>`).join('')}
              </div>
            </div>`
          : '';
        const hasDueWords = masteryUpdates.some((m) => m.dueForRecall);
        setNote(`Đã lưu kết quả Quiz #${backendSessionId} vào SQL Server (+${xpEarned} XP).`);
        mount.innerHTML = `
          <div class="quiz-summary-card">
            <div class="module-pill">Hoàn thành Khảo Hạch · SQL Server Đã Xác Nhận</div>
            <h3>Tổng Kết Khảo Hạch</h3>
            ${lastVerdict}
            ${levelUpHtml}
            ${syncedWordsHtml}
            <div class="quiz-reward-grid">
              <div class="quiz-reward-tile"><span>Điểm số</span><strong>${score.toLocaleString('vi-VN')} (${accuracy}%)</strong></div>
              <div class="quiz-reward-tile"><span>EXP Nhận</span><strong>+${xpEarned.toLocaleString('vi-VN')} XP</strong></div>
              <div class="quiz-reward-tile"><span>Xu Vàng</span><strong>+${coinsEarned.toLocaleString('vi-VN')} Xu</strong></div>
            </div>
            <p class="small-muted">Đúng ${correctCount}/${total} câu · Tổng EXP hiện tại: ${Number(res.newXpTotal || 0).toLocaleString('vi-VN')} XP (Lv ${Number(res.newLevel || 1)}).</p>
            <div class="quiz-actions-bar">
              <button class="pixel-btn pixel-btn--primary" type="button" data-quiz-restart>Làm lượt mới</button>
              <a class="pixel-btn ${hasDueWords ? 'pixel-btn--emerald' : 'pixel-btn--wood'}" href="/app/account?tab=mastery"><i class="bi bi-arrow-repeat" aria-hidden="true"></i> ${hasDueWords ? 'Ôn Recall Ngay' : 'Xem Mastery & Nhân vật'}</a>
              <a class="pixel-btn pixel-btn--wood" href="/app/home">Về Home</a>
            </div>
          </div>`;
      } else {
        setNote('Hoàn thành lượt chơi thử (Demo). Đăng nhập SQL Server để nhận EXP & Xu thật.');
        mount.innerHTML = `
          <div class="quiz-summary-card">
            <div class="module-pill">Hoàn Thành Chế Độ Demo</div>
            <h3>Tổng Kết Chơi Thử</h3>
            ${lastVerdict}
            <div class="quiz-reward-grid">
              <div class="quiz-reward-tile"><span>Điểm Demo</span><strong>${score.toLocaleString('vi-VN')}</strong></div>
              <div class="quiz-reward-tile"><span>Độ chính xác</span><strong>${correctCount}/${total} (${accuracy}%)</strong></div>
              <div class="quiz-reward-tile"><span>EXP SQL</span><strong>Chế độ Demo</strong></div>
            </div>
            <div class="inline-message" data-tone="preview">Chế độ Demo không cộng EXP vào tài khoản. Hãy đăng nhập SQL Server để tích lũy cấp độ thật!</div>
            <div class="quiz-actions-bar">
              <button class="pixel-btn pixel-btn--primary" type="button" data-quiz-restart>Chơi lại</button>
              <button class="pixel-btn pixel-btn--emerald" type="button" data-quiz-login>Đăng nhập lưu SQL</button>
              <a class="pixel-btn pixel-btn--wood" href="/app/home">Về Home</a>
            </div>
          </div>`;
        mount.querySelector('[data-quiz-login]')?.addEventListener('click', () => {
          window.appApi?.openAuthModal?.('login');
        });
      }

      mount.querySelector('[data-quiz-restart]')?.addEventListener('click', () => {
        phase = 'INTRO';
        loadSets();
      });
    }

    function renderQuestion() {
      if (phase === 'COMPLETED') {
        renderCompletedSummary();
        return;
      }
      const item = currentQuestion();
      if (!item) return;
      syncMeta();

      const choices = item.choices || item.options || [];
      const isGraded = phase === 'GRADED';
      const pointsLabel = Number(item.pointsBase || 10);

      if (!isGraded) {
        setNote(item.explain || (backendEnabled
          ? `Câu ${index + 1}/${totalCount()} (${item.difficulty || 'EASY'}, +${pointsLabel} điểm). Chọn 1 phương án rồi bấm Xác nhận.`
          : 'Chọn đáp án rồi bấm Xác nhận để xem giải thích chi tiết.'));
      }

      mount.innerHTML = `
        <div class="quiz-question-card">
          <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center">
            <div class="module-pill">${backendEnabled ? 'SQL Server Quiz' : 'Demo Quiz'} · Câu ${index + 1} / ${totalCount()}</div>
            <span class="small-muted">${escapeHtml(item.difficulty || 'STANDARD')} · +${pointsLabel} điểm</span>
          </div>
          <h3>${escapeHtml(item.question || item.questionText || 'Question')}</h3>
          ${submitError ? `<div class="inline-message" data-tone="danger" data-quiz-submit-error>${escapeHtml(submitError)}</div>` : ''}
          ${isGraded && gradedResult?.masteryUpdated ? `
            <div class="quiz-mastery-sync ${gradedResult.dueForRecall ? 'is-due' : 'is-synced'}" role="status" aria-live="polite">
              <i class="bi ${gradedResult.dueForRecall ? 'bi-exclamation-triangle-fill' : 'bi-check-circle-fill'}" aria-hidden="true"></i>
              <span>${escapeHtml(gradedResult.masteryMessage || `Đã cập nhật Mastery (${gradedResult.masteryState || 'REVIEWED'})`)}</span>
            </div>` : ''}
          <div class="choice-list" role="radiogroup" aria-label="Các phương án trả lời">
            ${choices.map((choice, choiceIndex) => {
              const answerId = choice.answerId ?? '';
              const isSelected = selectedChoice === choiceIndex;
              let cls = 'choice-btn';
              if (isGraded) {
                const isCorrectOpt = backendEnabled
                  ? Number(answerId) === Number(gradedResult?.correctAnswerId)
                  : choiceIndex === Number(item.correct);
                if (isCorrectOpt) cls += ' is-correct';
                else if (isSelected && !gradedResult?.correct) cls += ' is-wrong';
              } else if (isSelected) {
                cls += ' is-selected';
              }
              return `<button class="${cls}" data-choice="${choiceIndex}" data-answer-id="${escapeHtml(answerId)}" type="button" ${isGraded || submittingBusy ? 'disabled' : ''} aria-pressed="${isSelected}">
                <span>${choiceIndex + 1}.</span>
                <strong>${escapeHtml(choice.answerText || choice)}</strong>
              </button>`;
            }).join('')}
          </div>
          <div class="quiz-actions-bar">
            <span class="small-muted">${isGraded
              ? (gradedResult?.correct ? `Chính xác! +${Number(gradedResult.pointsEarned || 0)} điểm. (Enter tiếp tục)` : 'Chưa đúng. Đáp án đúng đã được tô xanh. (Enter tiếp tục)')
              : (selectedChoice !== null ? `Đã chọn phương án ${selectedChoice + 1}. Nhấn Enter hoặc bấm Xác nhận.` : 'Chọn đáp án (phím 1–4) rồi nhấn Enter.')}</span>
            ${isGraded
              ? `<button class="pixel-btn pixel-btn--primary" type="button" data-quiz-next>${index + 1 < totalCount() ? 'Câu tiếp theo →' : 'Xem tổng kết →'}</button>`
              : `<button class="pixel-btn pixel-btn--primary ${submittingBusy ? 'is-loading' : ''}" type="button" data-quiz-confirm ${selectedChoice === null || submittingBusy ? 'disabled' : ''}>${submittingBusy ? 'Đang chấm...' : 'Xác nhận đáp án'}</button>`}
          </div>
        </div>`;

      mount.querySelectorAll('.choice-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isGraded || submittingBusy) return;
          selectedChoice = Number(btn.dataset.choice);
          submitError = '';
          renderQuestion();
        });
      });

      mount.querySelector('[data-quiz-confirm]')?.addEventListener('click', confirmCurrentAnswer);
      mount.querySelector('[data-quiz-next]')?.addEventListener('click', () => {
        if (index + 1 < totalCount()) {
          index += 1;
          selectedChoice = null;
          gradedResult = null;
          submitError = '';
          questionShownAt = Date.now();
          phase = 'ACTIVE';
          renderQuestion();
        } else {
          phase = 'COMPLETED';
          renderCompletedSummary();
        }
      });
    }

    async function confirmCurrentAnswer() {
      if (submittingBusy || selectedChoice === null || phase !== 'ACTIVE') return;
      const item = currentQuestion();
      if (!item) return;
      const choices = item.choices || item.options || [];
      const pickedOpt = choices[selectedChoice];
      if (!pickedOpt) return;

      if (!backendEnabled) {
        const isCorrect = selectedChoice === Number(item.correct);
        const pts = isCorrect ? 20 : 0;
        score += pts;
        streak = isCorrect ? streak + 1 : 0;
        if (isCorrect) correctCount += 1;
        answeredCount += 1;
        gradedResult = { correct: isCorrect, pointsEarned: pts };
        setNote(`${isCorrect ? 'Đúng rồi.' : 'Chưa đúng.'} ${item.explain || ''}`);
        if (answeredCount >= totalCount()) {
          phase = 'COMPLETED';
          renderCompletedSummary();
        } else {
          phase = 'GRADED';
          renderQuestion();
        }
        return;
      }

      const authNow = window.appApi?.getAuth?.();
      if (!authNow?.accessToken || !sessionAuthSnapshot || Number(authNow.userId || 0) !== Number(sessionAuthSnapshot.userId) || (window.appApi.getAuthEpoch?.() ?? 0) !== sessionAuthSnapshot.epoch) {
        submitError = 'Phiên đăng nhập đã thay đổi hoặc hết hạn. Vui lòng đăng nhập lại.';
        renderQuestion();
        return;
      }

      submittingBusy = true;
      submitError = '';
      renderQuestion();

      const elapsedMs = Math.max(0, Date.now() - questionShownAt);
      try {
        const result = await window.appApi.submitQuizAnswer(backendSessionId, {
          questionId: item.questionId,
          selectedAnswerId: Number(pickedOpt.answerId || 0) || null,
          responseTimeMs: elapsedMs
        });

        score = Number(result.updatedScore ?? score);
        answeredCount = Number(result.answeredCount ?? (answeredCount + 1));
        if (result.correct) {
          streak += 1;
          correctCount += 1;
          setNote(`Chính xác! +${Number(result.pointsEarned || 0)} điểm (SQL Server đã ghi nhận).`);
        } else {
          streak = 0;
          setNote('Chưa chính xác. Đáp án đúng từ SQL Server đã được đánh dấu.');
        }

        gradedResult = result;
        if (result.masteryUpdated && result.linkedWordId) {
          masteryUpdates.push({
            wordId: result.linkedWordId,
            wordText: result.linkedWordText,
            masteryState: result.masteryState,
            masteryScore: result.masteryScore,
            intervalDays: result.intervalDays,
            dueForRecall: Boolean(result.dueForRecall)
          });
        }
        if (result.sessionStatus === 'COMPLETED') {
          finalSummary = result;
          window.appApi.applyBackendRewardToAuth(sessionAuthSnapshot, result);
          window.appApi.showXpRewardToast({
            eventKey: `quiz:${backendSessionId}:completed`,
            xpEarned: result.xpEarned,
            coinsEarned: result.coinsEarned,
            levelUpOccurred: result.levelUpOccurred,
            newLevel: result.newLevel,
            newXpTotal: result.newXpTotal,
            sourceLabel: 'Hoàn thành Quiz'
          });
          phase = 'COMPLETED';
          renderCompletedSummary();
        } else {
          phase = 'GRADED';
          renderQuestion();
        }
      } catch (err) {
        if (!window.appApi?.getAuth?.()) {
          submitError = 'Phiên JWT đã hết hạn (401). Hãy đăng nhập lại để tiếp tục.';
        } else {
          submitError = `Chưa thể chấm câu này (${err.message || 'Lỗi kết nối'}). Lựa chọn của bạn vẫn được giữ — hãy bấm Xác nhận lại.`;
        }
      } finally {
        submittingBusy = false;
        if (phase === 'ACTIVE') renderQuestion();
      }
    }

    async function boot() {
      await window.appApi?.syncAuthSession?.();
      await loadSets();
    }

    window.addEventListener('glp:auth-changed', (ev) => {
      if (ev?.detail?.reason === 'reward') return;
      backendEnabled = false;
      backendSessionId = null;
      sessionAuthSnapshot = null;
      loadSets();
    });

    document.addEventListener('keydown', (e) => {
      if (!document.body.contains(mount)) return;
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || document.querySelector('#rpgActiveModal')) return;
      if (phase === 'ACTIVE' && !submittingBusy) {
        if (/^[1-4]$/.test(e.key)) {
          const item = currentQuestion();
          const choices = item?.choices || item?.options || [];
          const pickIdx = Number(e.key) - 1;
          if (pickIdx >= 0 && pickIdx < choices.length) {
            e.preventDefault();
            selectedChoice = pickIdx;
            submitError = '';
            renderQuestion();
          }
          return;
        }
        if (e.key === 'Enter' && selectedChoice !== null && tag !== 'button' && tag !== 'a') {
          e.preventDefault();
          confirmCurrentAnswer();
          return;
        }
      } else if (phase === 'GRADED' && e.key === 'Enter' && tag !== 'button' && tag !== 'a') {
        e.preventDefault();
        mount.querySelector('[data-quiz-next]')?.click();
      }
    });

    boot();
  }

  function mountMemory(configOrMountId){
    const config = typeof configOrMountId === 'string'
      ? { mountId: configOrMountId }
      : normalizeConfig(configOrMountId, {
          mountId: 'memoryMount',
          movesId: 'memoryMoves',
          matchesId: 'memoryMatches',
          pairsId: 'memoryPairs',
          timerId: 'memoryTimer',
          stateId: 'memoryState',
          noteId: 'memoryNote',
          resetBtnId: 'memoryResetBtn'
        });

    const words = ['RAID','CORE','CLUE','WORD','BOSS','TURN'];
    const mount = document.getElementById(config.mountId);
    if(!mount) return;

    function buildShuffledDeck(){
      const items = [...words, ...words].map((value, idx)=>({ key: `${value}-${idx}`, value }));
      for(let i = items.length - 1; i > 0; i--){
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
      }
      return items;
    }

    function formatTimer(totalSec){
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    let deck = buildShuffledDeck();
    let opened = [];
    const solved = new Set();
    let moves = 0;
    let elapsedSeconds = 0;
    let started = false;
    let completed = false;
    let timerInterval = null;
    let pendingFlipTimer = null;

    function stopTimer(){
      if(timerInterval){
        window.clearInterval(timerInterval);
        timerInterval = null;
      }
    }

    function clearPendingFlip(){
      if(pendingFlipTimer){
        window.clearTimeout(pendingFlipTimer);
        pendingFlipTimer = null;
      }
    }

    function startTimerIfNeeded(){
      if(timerInterval || completed) return;
      timerInterval = window.setInterval(()=>{
        if(!document.body.contains(mount) || completed){
          stopTimer();
          return;
        }
        elapsedSeconds += 1;
        if(config.timerId) setText(config.timerId, formatTimer(elapsedSeconds));
      }, 1000);
    }

    function syncMeta(customNote = null){
      const matchText = `${solved.size / 2}/${words.length}`;
      if(config.movesId) setText(config.movesId, moves);
      if(config.matchesId) setText(config.matchesId, matchText);
      if(config.pairsId) setText(config.pairsId, matchText);
      if(config.timerId) setText(config.timerId, formatTimer(elapsedSeconds));
      if(config.stateId){
        const stateText = completed ? 'Hoàn thành' : (started ? 'Đang chơi' : 'Đang chờ');
        setText(config.stateId, stateText);
      }
      if(config.noteId){
        if(customNote !== null){
          setText(config.noteId, customNote);
        } else {
          setText(
            config.noteId,
            completed
              ? `Hoàn thành toàn bộ ${words.length} cặp thẻ trong ${moves} lượt (${formatTimer(elapsedSeconds)}). Bấm CHƠI LẠI để thử ván mới!`
              : 'Lật 2 ô để tìm cặp giống nhau. Khi đúng, ô sẽ mờ đi như đã clear.'
          );
        }
      }
    }

    function resetGame(){
      stopTimer();
      clearPendingFlip();
      deck = buildShuffledDeck();
      opened = [];
      solved.clear();
      moves = 0;
      elapsedSeconds = 0;
      started = false;
      completed = false;
      syncMeta('Đã làm mới bàn chơi! Lật 2 ô để bắt đầu.');
      render(true);
    }

    function render(skipMetaSync = false){
      if(!skipMetaSync) syncMeta();
      mount.innerHTML = `<div class="memory-grid">${deck.map((card, index)=>{
        const active = opened.includes(index) || solved.has(index);
        return `<button class="memory-tile ${solved.has(index) ? 'is-done' : (opened.includes(index) ? 'is-open' : '')}" data-index="${index}" type="button" ${solved.has(index) ? 'disabled' : ''}>${active ? escapeHtml(card.value) : '?'}</button>`;
      }).join('')}</div>`;
      mount.querySelectorAll('.memory-tile').forEach((button)=>{
        button.addEventListener('click',()=>{
          const index = Number(button.dataset.index);
          if(completed || pendingFlipTimer || solved.has(index) || opened.includes(index) || opened.length >= 2) return;
          if(!started){
            started = true;
            startTimerIfNeeded();
          }
          opened.push(index);
          render(true);
          syncMeta();
          if(opened.length === 2){
            moves += 1;
            const [first, second] = opened;
            const matched = deck[first].value === deck[second].value;
            let feedbackNote = null;
            if(matched){
              solved.add(first);
              solved.add(second);
              if(solved.size === deck.length){
                completed = true;
                stopTimer();
              } else {
                feedbackNote = `Matched: ${deck[first].value}. Giữ nhịp tốt đấy.`;
              }
            }else{
              feedbackNote = `Chưa khớp: ${deck[first].value} và ${deck[second].value}. Hãy nhớ vị trí của chúng.`;
            }
            syncMeta(feedbackNote);
            pendingFlipTimer = window.setTimeout(()=>{
              pendingFlipTimer = null;
              opened = [];
              render(true);
              if(completed) syncMeta();
            }, matched ? 380 : 680);
          }
        });
      });
    }

    if(config.resetBtnId){
      const resetBtn = document.getElementById(config.resetBtnId);
      if(resetBtn){
        resetBtn.onclick = resetGame;
      }
    }

    render();
  }

  function mountMath(configOrMountId){
    const config = typeof configOrMountId === 'string'
      ? { mountId: configOrMountId }
      : normalizeConfig(configOrMountId, { mountId: 'mathMount', scoreId: 'mathScore', timerId: 'mathTimer', streakId: 'mathStreak', noteId: 'mathNote' });

    const mount = document.getElementById(config.mountId);
    if(!mount) return;

    let score = 0;
    let streak = 0;
    let left = 45;
    let a = 0;
    let b = 0;
    let operator = '+';
    let timer = null;
    let finished = false;

    function stopTimer(){
      if(timer){
        window.clearInterval(timer);
        timer = null;
      }
    }

    function nextProblem(focusInput = false){
      a = Math.ceil(Math.random() * 20);
      b = Math.ceil(Math.random() * 20);
      operator = ['+','-','×'][Math.floor(Math.random() * 3)];
      if(operator === '-' && b > a){ [a, b] = [b, a]; }
      render(focusInput);
    }

    function answer(){
      if(operator === '+') return a + b;
      if(operator === '-') return a - b;
      return a * b;
    }

    function syncMeta(){
      if(config.scoreId) setText(config.scoreId, score);
      if(config.timerId) setText(config.timerId, `${left}s`);
      if(config.streakId) setText(config.streakId, streak);
    }

    function renderDone(){
      finished = true;
      stopTimer();
      syncMeta();
      if(config.noteId) setText(config.noteId, `Hết giờ! Tổng điểm: ${score}. Bấm Chơi lại để mở vòng mới.`);
      mount.innerHTML = `
        <div class="math-panel math-panel--done">
          <div class="module-pill">Hết giờ · Offline Luyện Tập</div>
          <div class="math-expression">${score} điểm</div>
          <p class="small-muted">Vòng luyện phản xạ đã kết thúc (không tính XP SQL). Bấm Chơi lại để bắt đầu lượt 45 giây mới.</p>
          <div class="hero-actions" style="margin-top:12px;">
            <button class="pixel-btn pixel-btn--primary" id="mathReplayBtn" type="button"><i class="bi bi-arrow-clockwise"></i> Chơi lại</button>
          </div>
        </div>`;
      document.getElementById('mathReplayBtn')?.addEventListener('click', startRound);
    }

    function render(focusInput = false){
      syncMeta();
      mount.innerHTML = `
        <div class="math-panel">
          <div class="module-pill">Vòng tốc độ · Offline</div>
          <div class="math-expression">${a} ${operator} ${b} = ?</div>
          <div class="math-toolbar">
            <label for="mathAnswer" class="sr-only">Đáp án phép toán ${a} ${operator} ${b}</label>
            <input class="math-input" id="mathAnswer" inputmode="numeric" autocomplete="off" aria-label="Nhập đáp án phép tính" placeholder="Nhập đáp án">
            <button class="btn-soft btn-primary-soft" id="mathSubmit" type="button">Trả lời</button>
          </div>
          <div class="small-muted">Nhập số nguyên để trả lời. Ô trống sẽ không được tính điểm.</div>
        </div>`;
      const input = document.getElementById('mathAnswer');
      const submit = document.getElementById('mathSubmit');
      const onSubmit = ()=>{
        if(finished) return;
        const raw = String(input.value || '').trim();
        if(!raw || !/^-?\d+$/.test(raw)){
          if(config.noteId) setText(config.noteId, 'Vui lòng nhập số nguyên hợp lệ trước khi nộp đáp án.');
          input.focus({ preventScroll: true });
          return;
        }
        const value = Number(raw);
        if(value === answer()){
          score += 15;
          streak += 1;
          if(config.noteId) setText(config.noteId, `Chính xác. ${a} ${operator} ${b} = ${answer()}.`);
        }else{
          streak = 0;
          if(config.noteId) setText(config.noteId, `Sai rồi. Đáp án đúng là ${answer()}.`);
        }
        syncMeta();
        nextProblem(true);
      };
      submit.addEventListener('click', onSubmit);
      input.addEventListener('keydown',(event)=>{
        if(event.key === 'Enter') onSubmit();
      });
      if(focusInput) input.focus({ preventScroll: true });
    }

    function startRound(){
      stopTimer();
      score = 0;
      streak = 0;
      left = 45;
      finished = false;
      if(config.noteId) setText(config.noteId, 'Trả lời liên tiếp chính xác để tích lũy chuỗi streak.');
      timer = window.setInterval(()=>{
        left -= 1;
        syncMeta();
        if(left <= 0){
          renderDone();
        }
      }, 1000);
      nextProblem(false);
    }

    startRound();
  }

  function mountCodePuzzle(configOrMountId){
    const config = typeof configOrMountId === 'string'
      ? { mountId: configOrMountId }
      : normalizeConfig(configOrMountId, { mountId: 'codePuzzleMount', scoreId: 'codePuzzleScore', progressId: 'codePuzzleProgress', noteId: 'codePuzzleNote' });

    const mount = document.getElementById(config.mountId);
    if(!mount) return;

    const puzzles = [
      {
        title: '1. Loop output',
        code: `let sum = 0;\nfor (let i = 1; i <= 3; i++) {\n  sum += i;\n}\nconsole.log(sum);`,
        options: ['3', '6', '9', 'undefined'],
        correct: 1,
        explain: '1 + 2 + 3 = 6, nên output cuối là 6.'
      },
      {
        title: '2. Condition check',
        code: `const score = 72;\nif (score >= 80) {\n  console.log('A');\n} else if (score >= 60) {\n  console.log('B');\n} else {\n  console.log('C');\n}`,
        options: ['A', 'B', 'C', 'Không in gì'],
        correct: 1,
        explain: '72 không đạt 80 nhưng >= 60 nên nhánh B được chạy.'
      },
      {
        title: '3. Array index',
        code: `const words = ['raid', 'core', 'boss'];\nconsole.log(words[1]);`,
        options: ['raid', 'core', 'boss', 'undefined'],
        correct: 1,
        explain: 'Mảng JS bắt đầu từ index 0, nên words[1] là core.'
      },
      {
        title: '4. String trim & length',
        code: `const raw = '  lex  ';\nconsole.log(raw.trim().length);`,
        options: ['3', '5', '7', '0'],
        correct: 0,
        explain: "trim() xóa khoảng trắng hai đầu tạo chuỗi 'lex' dài 3 ký tự."
      },
      {
        title: '5. Boolean short-circuit',
        code: `const hp = 0;\nconst shield = 12;\nconsole.log(hp > 0 || shield > 5);`,
        options: ['true', 'false', '12', '0'],
        correct: 0,
        explain: 'hp > 0 là false nhưng shield > 5 là true nên phép || trả về true.'
      }
    ];

    let score = 0;
    let index = 0;
    let locked = false;
    let correctCount = 0;
    let nextTimer = null;

    function syncMeta(){
      if(config.scoreId) setText(config.scoreId, score);
      if(config.progressId) setText(config.progressId, `${Math.min(index + 1, puzzles.length)} / ${puzzles.length}`);
    }

    function renderDone(){
      if(config.scoreId) setText(config.scoreId, score);
      if(config.progressId) setText(config.progressId, `${puzzles.length} / ${puzzles.length}`);
      setText(config.noteId, `Hoàn thành ${correctCount}/${puzzles.length} thử thách (${score} điểm · chế độ luyện logic offline).`);
      mount.innerHTML = `
        <div class="code-puzzle-card math-panel--done">
          <div class="module-pill">Hoàn thành · ${correctCount}/${puzzles.length} câu đúng</div>
          <h3 style="margin:10px 0 6px; font-family:var(--font-display); font-weight:800;">Tổng kết Code Puzzle</h3>
          <p class="small-muted" style="margin:0 0 12px;">Điểm đạt được: <strong>${score} / ${puzzles.length * 25}</strong>. Đây là chế độ rèn tư duy logic offline (không cộng XP SQL).</p>
          <div class="hero-actions">
            <button class="pixel-btn pixel-btn--primary" id="codePuzzleReplayBtn" type="button"><i class="bi bi-arrow-clockwise"></i> Chơi lại</button>
            <a class="pixel-btn pixel-btn--wood" href="/app/quiz">Sang Quiz SQL</a>
          </div>
        </div>`;
      document.getElementById('codePuzzleReplayBtn')?.addEventListener('click', ()=>{
        if(nextTimer) window.clearTimeout(nextTimer);
        score = 0;
        index = 0;
        correctCount = 0;
        locked = false;
        render();
      });
    }

    function render(){
      if(index >= puzzles.length){
        renderDone();
        return;
      }
      const puzzle = puzzles[index];
      syncMeta();
      setText(config.noteId, 'Đọc kỹ luồng thực thi đoạn mã và chọn kết quả in ra chính xác.');
      mount.innerHTML = `
        <div class="code-puzzle-card">
          <div class="module-pill">${escapeHtml(puzzle.title)} · Câu ${index + 1}/${puzzles.length}</div>
          <pre class="code-block">${escapeHtml(puzzle.code)}</pre>
          <div class="choice-list choice-list--compact">
            ${puzzle.options.map((option, optionIndex)=>`<button class="choice-btn" data-choice="${optionIndex}" type="button"><strong>${escapeHtml(option)}</strong></button>`).join('')}
          </div>
        </div>`;
      mount.querySelectorAll('.choice-btn').forEach((button)=>{
        button.addEventListener('click',()=>{
          if(locked) return;
          locked = true;
          const picked = Number(button.dataset.choice);
          const buttons = Array.from(mount.querySelectorAll('.choice-btn'));
          buttons.forEach((btn)=>btn.disabled = true);
          buttons[puzzle.correct].classList.add('is-correct');
          if(picked === puzzle.correct){
            score += 25;
            correctCount += 1;
            setText(config.noteId, `Đúng! ${puzzle.explain}`);
          }else{
            button.classList.add('is-wrong');
            setText(config.noteId, `Chưa đúng. ${puzzle.explain}`);
          }
          syncMeta();
          nextTimer = window.setTimeout(()=>{
            index += 1;
            locked = false;
            render();
          }, 950);
        });
      });
    }

    render();
  }

  window.gamesLite = { initShell, mountQuiz, mountMemory, mountMath, mountCodePuzzle };
})();
