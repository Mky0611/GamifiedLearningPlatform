(function(){
  const query = new URLSearchParams(location.search);
  const storeInit = window.RaidProgressionStore?.loadState?.();
  let stageId = Number(query.get('stageId') || query.get('stage') || storeInit?.selectedStageId || 1);
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  const state = {
    stage: null,
    runtime: null,
    raidSessionId: null,
    board: [],
    selected: [],
    currentWord: '',
    score: 0,
    combo: 1,
    bossHp: 100,
    bossShield: 30,
    rage: 0,
    playerHp: 112,
    playerMaxHp: 112,
    turn: 1,
    recentWords: [],
    revealedIndexes: [],
    topicCount: 0,
    longWord: 0,
    coreGuess: 0,
    guessed: false,
    timeLeft: 20,
    timer: null,
    dragging: false,
    lastHoveredKey: '',
    invalidResetTimer: null,
    bossTheme: 'crabby',
    bossRarity: 'NORMAL',
    bossPhase: 1,
    waveIndex: 1,
    totalWaves: 5,
    monsterAnimator: null,
    unitCode: 'warrior',
    avatarCode: 'avatar1',
    renderer: null,
    currentCoreIndex: 0,
    currentBossDetails: null,
    transitioning: false,
    isSubmitting: false,
    finished: false,
    completionRecorded: false,
    grantedRewards: [],
    previewMana: 4,
    maxPreviewMana: 6,
    skillCooldowns: {},
    activeSkillId: null,
    royalGuardActive: false,
    royalGuardMitigationPct: 0,
    royalGuardReflect: 0,
    soundEnabled: (() => { try { return localStorage.getItem('glp.raidSound') === 'on'; } catch (e) { return false; } })(),
    swingAudio: null,
    forfeitConfirmTimer: null,
    forfeitArmed: false,
    hintCharges: 3,
    hintsUsedCount: 0,
    boardSeedOffset: 0,
    discoveredWords: [],
    playMode: 'campaign',
    wavePlan: [],
    waveTurn: 1,
    bossMaxHp: 100,
    bossMaxShield: 30,
    bossStatuses: {},
    timerPaused: false,
    skillDeck: 'knight',
    meaningHintShown: false,
    lexicalUnlocked: false,
    wrongWords: [],
    lockedStageBlocked: null,
    skillTickTimers: [],
    maxTurns: 10,
    defeatedBy: null,
    lastFinishWin: false,
    serverEncounterRoster: [],
    bossMechanicCode: null,
    bossMechanicName: null,
    bossMechanicState: null,
    bossMechanicHint: null,
    lastBossMechanicEvent: null,
    pendingActions: {
      submitWord: null,
      guessCoreWord: null,
      endTurn: null,
      castSkill: null
    }
  };

  function getOrCreateActionId(kind, signature){
    const existing = state.pendingActions?.[kind];
    if (existing && existing.signature === signature && existing.actionId) {
      return existing.actionId;
    }
    const nextId = window.appApi?.createActionId
      ? window.appApi.createActionId(kind)
      : `${kind}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`.slice(0, 80);
    state.pendingActions[kind] = { signature, actionId: nextId };
    return nextId;
  }

  function clearPendingAction(kind){
    if (!kind) {
      state.pendingActions = { submitWord: null, guessCoreWord: null, endTurn: null, castSkill: null };
      return;
    }
    if (state.pendingActions) state.pendingActions[kind] = null;
  }

  function setActionButtonsBusy(busy){
    const submitBtn = document.getElementById('submitWordBtn');
    const guessBtn = document.getElementById('guessCoreBtn');
    const passBtn = document.getElementById('passTurnBtn');
    const disabled = Boolean(busy || state.finished || state.transitioning);
    if (submitBtn) {
      submitBtn.disabled = disabled;
      submitBtn.classList.toggle('is-loading', Boolean(busy));
    }
    if (guessBtn) {
      guessBtn.disabled = disabled;
      guessBtn.classList.toggle('is-loading', Boolean(busy));
    }
    if (passBtn) {
      passBtn.disabled = disabled;
    }
  }

  function formatDefeatReason(code){
    if (code === 'TURN_LIMIT_EXCEEDED') return 'Hết số lượt tối đa của ải';
    if (code === 'PLAYER_HP_ZERO') return 'Hiệp sĩ đã cạn HP';
    if (code === 'SESSION_EXPIRED') return 'Phiên chiến đấu quá 60 phút';
    return '';
  }

  function formatBossCounterText(res){
    if (!res) return '';
    const act = String(res.bossActionType || '').toUpperCase();
    const dmg = Number(res.bossDamageToPlayer || 0);
    if (act === 'WAVE_ENTER') return `Đợt ${res.waveIndex || state.waveIndex}/${res.totalWaves || state.totalWaves} xuất trận!`;
    if (act === 'STUNNED') return 'Boss bị Choáng — mất lượt phản công!';
    if (dmg > 0) {
      const label = act === 'TIMEOUT_STRIKE'
        ? 'Hết giờ! Boss tập kích'
        : (act === 'PASS_STRIKE' ? 'Bỏ lượt! Boss tấn công' : (act === 'PHASE2_SURGE' ? 'Boss Phase 2 phản công mạnh' : 'Boss phản công'));
      return `${label} (-${dmg} HP)`;
    }
    return '';
  }

  function detectBossThemeFromEnemyCode(code, name){
    const raw = `${code || ''} ${name || ''}`.toUpperCase();
    if (raw.includes('CAPTAIN')) return 'captain';
    if (raw.includes('CRAB')) return 'crabby';
    if (raw.includes('FIERCE') || raw.includes('TOOTH')) return 'fierce';
    if (raw.includes('PINK') || raw.includes('STAR')) return 'pink';
    if (raw.includes('SLIME') || raw.includes('TOXIC') || raw.includes('SPORE')) return 'slime';
    if (raw.includes('SKELETON')) return 'skeleton';
    if (raw.includes('TOTEM')) {
      if (raw.includes('III') || raw.includes('3')) return 'totem3';
      if (raw.includes('II') || raw.includes('2')) return 'totem2';
      return 'totem1';
    }
    if (raw.includes('SHELL')) return 'seashell';
    if (raw.includes('CANNON')) return 'cannon';
    return null;
  }

  function applyServerEnemyMetadata(waveIdx, enemyCode, enemyName){
    const roster = Array.isArray(state.serverEncounterRoster) ? state.serverEncounterRoster : [];
    const idx = Math.max(0, Number(waveIdx || state.waveIndex || 1) - 1);
    const waveEntry = roster[idx] || null;
    const resolvedCode = enemyCode || waveEntry?.enemyCode || '';
    const resolvedName = enemyName || waveEntry?.enemyName || state.currentBossDetails?.name || state.stage?.boss?.name || 'Boss';
    const mappedTheme = detectBossThemeFromEnemyCode(resolvedCode, resolvedName);
    if (mappedTheme) state.bossTheme = mappedTheme;
    if (waveEntry?.rarity) state.bossRarity = String(waveEntry.rarity).toUpperCase();
    if (waveEntry?.maxHp) state.bossMaxHp = Math.max(1, Number(waveEntry.maxHp));
    if (waveEntry?.shield != null) state.bossMaxShield = Math.max(0, Number(waveEntry.shield));
    const lore = bossLore[state.bossTheme];
    state.currentBossDetails = {
      name: resolvedName,
      element: lore?.element || state.stage?.boss?.elementType || 'SHADOW'
    };
  }

  function isQaEnvironment(){
    if (typeof window === 'undefined' || !window.location) return false;
    const host = String(window.location.hostname || '').toLowerCase();
    const isLoopback = host === '127.0.0.1' || host === 'localhost' || host === '::1';
    if (!isLoopback) return false;
    return new URLSearchParams(window.location.search || '').get('qa') === '1';
  }

  function isBattleAnimationBusy(){
    return Boolean(state.renderer && typeof state.renderer.isBusy === 'function' && state.renderer.isBusy());
  }

  const monsterFrames = Object.fromEntries(
    Object.entries((window.RaidPhaserConfig && window.RaidPhaserConfig.bosses) || {}).map(([key, value]) => [
      key,
      {
        idle: Array.isArray(value.idle?.frames) ? value.idle.frames : (value.portrait ? [value.portrait] : []),
        attack: Array.isArray(value.attack?.frames) ? value.attack.frames : (value.portrait ? [value.portrait] : []),
        hit: Array.isArray(value.hit?.frames) ? value.hit.frames : (value.portrait ? [value.portrait] : [])
      }
    ])
  );

  const themeLabel = {
    captain: 'Captain Clown Nose',
    crabby: 'Crabby',
    fierce: 'Fierce Tooth',
    pink: 'Pink Star',
    totem1: 'Totem Head I',
    totem2: 'Totem Head II',
    totem3: 'Totem Head III',
    seashell: 'Seashell',
    cannon: 'Cannon',
    slime: 'Verdant Slime (Preview)',
    skeleton: 'Cursed Skeleton (Preview)'
  };

  const bossLore = {
    captain: {
      title: 'Captain Clown Nose',
      desc: 'Một tên cướp biển hề đáng sợ, chỉ huy tàu hải tặc khét tiếng. Hắn sử dụng những trò đùa tai quái và quả bom hề để tàn phá đối thủ.',
      element: 'FIRE'
    },
    crabby: {
      title: 'Crabby',
      desc: 'Cua chiến binh khổng lồ được gia cố lớp vỏ giáp sắt kiên cố dưới biển sâu. Đôi càng sắc bén có thể bẻ gãy mọi vũ khí của các hiệp sĩ.',
      element: 'WATER'
    },
    fierce: {
      title: 'Fierce Tooth',
      desc: 'Sinh vật hoang dã khát máu với hàm răng sắc nhọn như dao cạo. Nó sở hữu tốc độ săn mồi cực nhanh và sự hung tợn bộc phát từ bóng đêm.',
      element: 'SHADOW'
    },
    pink: {
      title: 'Pink Star',
      desc: 'Một sinh vật cổ xưa mang hình dáng sao biển màu hồng đầy bí ẩn. Hắn hấp thụ sức mạnh ma thuật từ các rạn san hô cổ đại để hồi phục vết thương.',
      element: 'ARCANE'
    },
    totem1: {
      title: 'Totem Head I',
      desc: 'Cột đá Totem ma thuật đầu tiên, chứa đựng linh hồn bảo vệ rừng già. Có khả năng phòng ngự vững chắc trước mọi sát thương vật lý.',
      element: 'VOID'
    },
    totem2: {
      title: 'Totem Head II',
      desc: 'Cột Totem thứ hai được truyền sức mạnh thần bí từ đất đá, kiểm soát các xúc tu đá khổng lồ để tấn công kẻ xâm nhập.',
      element: 'VOID'
    },
    totem3: {
      title: 'Totem Head III',
      desc: 'Cột Totem tối thượng mang lời nguyền hủy diệt của bộ tộc cổ xưa. Nó sẽ giải phóng cơn thịnh nộ thiêu rụi bất cứ kẻ nào dám đối đầu.',
      element: 'VOID'
    },
    seashell: {
      title: 'Seashell Sentry',
      desc: 'Vệ binh vỏ sò khổng lồ bảo vệ kho báu đại dương. Lớp vỏ ngọc trai phản chiếu ánh sáng ma pháp có thể hấp thụ mọi đòn đánh phép thuật.',
      element: 'ICE'
    },
    cannon: {
      title: 'Cannon Golem',
      desc: 'Một cỗ máy chiến tranh cổ đại chạy bằng năng lượng lõi lửa. Họng pháo khổng lồ sẵn sàng nã đạn quét sạch đấu trường.',
      element: 'TECH'
    },
    slime: {
      title: 'Verdant Slime (Preview)',
      desc: 'Tinh linh nhớt rừng thẳm mang tinh thể cổ ngữ. Xuất hiện trong chế độ xem trước P4-B.2 để thử nghiệm hoạt ảnh và hiệu ứng chiến đấu.',
      element: 'TOXIN'
    },
    skeleton: {
      title: 'Cursed Skeleton (Preview)',
      desc: 'Bộ xương kỵ sĩ canh giữ pháo đài cổ. Xuất hiện trong chế độ xem trước P4-B.2 với hiệu ứng chém và đỡ đòn.',
      element: 'SHADOW'
    }
  };

  const bossOrder = ((window.RaidPhaserConfig && window.RaidPhaserConfig.bossOrder) || ['crabby']);

  const randomBosses = [
    { name: 'Raincap Warden', element: 'SHADOW' },
    { name: 'Spore Monarch', element: 'VOID' },
    { name: 'Compiler Wraith', element: 'TECH' },
    { name: 'Archive Phantom', element: 'ARCANE' },
    { name: 'Ledger Golem', element: 'VOID' },
    { name: 'Toxic Tyrant', element: 'FIRE' },
    { name: 'Swamp Oracle', element: 'WATER' },
    { name: 'Scholar Mycel', element: 'ARCANE' },
    { name: 'Forest Hexcap', element: 'ICE' },
    { name: 'Gilded Merchant', element: 'FIRE' }
  ];

  function getRandomBossTheme(excludeTheme) {
    const list = bossOrder.filter(theme => theme !== excludeTheme);
    return list[Math.floor(Math.random() * list.length)];
  }

  const unitTheme = {
    warrior: {label:'Knight (Warrior) · Cận chiến cân bằng'},
    lancer: {label:'Vanguard (Lancer) · Phá giáp & Phản công'},
    archer: {label:'Ranger (Archer) · Tầm xa đa tiễn'},
    arcane_mage: {label:'Arcane Mage · Pháp sư nguyên tố'}
  };

  function setFillBar(id, current, max){
    const el = document.getElementById(id);
    if(!el) return;
    const pct = Math.max(0, Math.min(100, (Number(current || 0) / Math.max(1, Number(max || 1))) * 100));
    el.style.transform = `scaleX(${pct / 100})`;
    el.dataset.percent = String(pct);
  }

  function getCoreWordEntries(){
    const raw = Array.isArray(state.runtime?.coreWords)
      ? state.runtime.coreWords
      : Array.isArray(state.runtime?.stageCoreWords)
      ? state.runtime.stageCoreWords
      : [];

    const mapped = raw.map((entry)=>{
      if(typeof entry === 'string'){
        const norm = normalizeWord(entry);
        return {
          stageCoreWordId: null,
          coreWord: norm,
          coreWordMask: null,
          coreWordLength: norm.length,
          solved: false,
          clueText: state.runtime?.clueText || state.runtime?.clue || ''
        };
      }
      const rawWord = normalizeWord(entry?.coreWord || entry?.wordText || entry?.word || entry?.normalizedWord || '');
      const mask = typeof entry?.coreWordMask === 'string' && entry.coreWordMask.trim() ? entry.coreWordMask.trim() : null;
      const len = Number(entry?.coreWordLength || rawWord.length || (mask ? mask.replace(/\s+/g, '').length : 0));
      return {
        stageCoreWordId: entry?.stageCoreWordId ?? entry?.id ?? null,
        coreWord: rawWord,
        coreWordMask: mask,
        coreWordLength: len,
        solved: Boolean(entry?.solved),
        clueText: entry?.clueText || entry?.clue || entry?.clueTextOverride || state.runtime?.clueText || state.runtime?.clue || ''
      };
    }).filter((entry)=>entry.coreWord || entry.coreWordMask || entry.coreWordLength > 0 || entry.stageCoreWordId != null);

    if (!mapped.length) {
      const fallback = normalizeWord(state.runtime?.coreWord || '');
      const fallbackMask = typeof state.runtime?.activeCoreWordMask === 'string' && state.runtime.activeCoreWordMask.trim()
        ? state.runtime.activeCoreWordMask.trim()
        : null;
      const fallbackLen = Number(state.runtime?.activeCoreWordLength || fallback.length || (fallbackMask ? fallbackMask.replace(/\s+/g, '').length : 0));
      if (fallback || fallbackMask || fallbackLen > 0) {
        mapped.push({
          stageCoreWordId: state.runtime?.stageCoreWordId || state.runtime?.activeStageCoreWordId || null,
          coreWord: fallback,
          coreWordMask: fallbackMask,
          coreWordLength: fallbackLen,
          solved: false,
          clueText: state.runtime?.clueText || state.runtime?.activeClueText || state.runtime?.clue || 'Tìm topic words để mở clue rồi đoán core word.'
        });
      }
    }

    // In multi-wave Preview Mode, append unused topic vocabulary words so solving one Core Word
    // smoothly advances to a fresh Core Word with its own clue & board without repeating the same word.
    if (!state.raidSessionId) {
      const seen = new Set(mapped.map((e) => e.coreWord).filter(Boolean));
      const vocab = Array.isArray(state.runtime?.vocabulary) ? state.runtime.vocabulary : [];
      vocab.forEach((v) => {
        const w = normalizeWord(v?.wordText || v?.normalizedText || v?.word || '');
        if (w && w.length >= 3 && w.length <= 8 && !seen.has(w)) {
          seen.add(w);
          const meaning = v?.meaningVi || v?.meaningEn || null;
          const pos = v?.partOfSpeech ? `${v.partOfSpeech} · ` : '';
          mapped.push({
            stageCoreWordId: null,
            coreWord: w,
            coreWordMask: null,
            coreWordLength: w.length,
            solved: false,
            clueText: meaning ? `${pos}${meaning}` : `Từ khóa chủ đề gồm ${w.length} chữ cái — ghép các chữ trên bảng để tấn công.`
          });
        }
      });
    }

    if(mapped.length) return mapped;

    return [{
      stageCoreWordId: null,
      coreWord: 'LEARN',
      coreWordMask: null,
      coreWordLength: 5,
      solved: false,
      clueText: 'Động từ chỉ việc học hỏi, tiếp thu kiến thức.'
    }];
  }

  function getActiveCoreEntry(){
    const entries = getCoreWordEntries();
    const index = Math.max(0, Math.min(state.currentCoreIndex, entries.length - 1));
    state.currentCoreIndex = index;
    return entries[index];
  }

  function getActiveCoreWord(){
    return normalizeWord(getActiveCoreEntry()?.coreWord || '');
  }

  function getActiveCoreWordLength(){
    const entry = getActiveCoreEntry();
    return Number(entry?.coreWordLength || state.runtime?.activeCoreWordLength || entry?.coreWord?.length || 0);
  }

  function getActiveCoreWordId(){
    return getActiveCoreEntry()?.stageCoreWordId || state.runtime?.stageCoreWordId || state.runtime?.activeStageCoreWordId || null;
  }

  function getActiveClueText(){
    const entry = getActiveCoreEntry();
    const rawClue = entry?.clueText || state.runtime?.activeClueText || state.runtime?.clueText || state.runtime?.clue || 'Tìm topic words để mở clue rồi đoán core word.';
    const baseClue = String(rawClue).replace(/^[\s,·;:-]+/, '').trim() || 'Tìm topic words để mở clue rồi đoán core word.';
    if (!state.meaningHintShown) return baseClue;
    const word = getActiveCoreWord();
    const wordLen = getActiveCoreWordLength();
    const rules = getEffectiveChapterRules();
    const allowFirstLetter = (state.playMode === 'practice' || rules.chapterNo <= 1) && Boolean(word);
    if (allowFirstLetter) {
      const firstLetter = word[0];
      return `Gợi ý: ${baseClue} (${wordLen} chữ cái · Bắt đầu bằng "${firstLetter}")`;
    }
    return wordLen > 0 ? `Gợi ý ngữ cảnh: ${baseClue} (${wordLen} chữ cái)` : `Gợi ý ngữ cảnh: ${baseClue}`;
  }

  function applyBoardFromPayload(board){
    if(!Array.isArray(board) || !board.length) return false;
    state.board = board.map((row)=>Array.isArray(row)
      ? row.map((ch)=>normalizeWord(String(ch || '')).slice(0, 1) || randomLetter())
      : []);
    return true;
  }

  function rebuildBoardForActiveCoreWord(forceRegenerate = false){
    if(!forceRegenerate && applyBoardFromPayload(state.runtime?.board)){
      renderBoard(true);
      return;
    }
    state.board = buildFallbackBoard(getActiveCoreWord(), state.stage?.boardRows || 5, state.stage?.boardCols || 7);
    renderBoard(true);
    triggerBoardWaveAnimation();
  }

  function syncRuntimeCoreFromResult(result, options = {}){
    if(!result) return false;
    state.runtime = state.runtime || {};
    let changed = false;

    if(Array.isArray(result.coreWords) && result.coreWords.length){
      state.runtime.coreWords = result.coreWords;
      changed = true;
    }

    if(typeof result.activeCoreIndex === 'number' && Number.isFinite(result.activeCoreIndex)){
      state.currentCoreIndex = Math.max(0, result.activeCoreIndex);
      state.runtime.activeCoreIndex = state.currentCoreIndex;
      changed = true;
    }

    if(result.activeStageCoreWordId != null){
      state.runtime.stageCoreWordId = result.activeStageCoreWordId;
      state.runtime.activeStageCoreWordId = result.activeStageCoreWordId;
      changed = true;
    }
    if(result.activeCoreWord){
      state.runtime.coreWord = result.activeCoreWord;
      changed = true;
    }
    if(result.activeCoreWordMask !== undefined){
      state.runtime.activeCoreWordMask = result.activeCoreWordMask;
      changed = true;
    }
    if(result.activeCoreWordLength !== undefined){
      state.runtime.activeCoreWordLength = result.activeCoreWordLength;
      changed = true;
    }
    if(result.activeClueText){
      state.runtime.clueText = result.activeClueText;
      state.runtime.activeClueText = result.activeClueText;
      changed = true;
    }
    if(!options.deferBoard && applyBoardFromPayload(result.board)){
      state.runtime.board = state.board;
      changed = true;
    }

    return changed;
  }

  function advanceCoreWord(){
    const entries = getCoreWordEntries();
    state.meaningHintShown = false;
    state.revealedIndexes = [];
    if(state.currentCoreIndex < entries.length - 1){
      state.currentCoreIndex += 1;
      state.guessed = false;
      return true;
    }
    if (!state.raidSessionId && entries.length > 1) {
      state.currentCoreIndex = 0;
      state.guessed = false;
      return true;
    }
    state.guessed = true;
    return false;
  }

  async function mountRaidRenderer(forceRemount = false){
    const mount = document.getElementById('raidPhaserMount');
    if(!mount || !window.RaidPhaserBridge) return;

    if(forceRemount && state.renderer && state.renderer.destroy){
      state.renderer.destroy();
      state.renderer = null;
    }

    const activeVfxAnims = (typeof getVisibleSkillsForDeck === 'function' ? getVisibleSkillsForDeck() : [])
      .flatMap((sk) => [sk.vfxAnim, sk.vfxExtraAnim, sk.vfxHitAnim])
      .filter(Boolean);

    if(!state.renderer){
      state.renderer = await window.RaidPhaserBridge.mount(mount, {
        unitCode: state.unitCode,
        bossTheme: state.bossTheme,
        biome: state.stage?.biome || 'dusk',
        heroMode: 'idle',
        bossMode: 'idle',
        activeVfxAnims
      });
    }else if(state.renderer.setState){
      state.renderer.setState({
        unitCode: state.unitCode,
        bossTheme: state.bossTheme,
        biome: state.stage?.biome || 'dusk',
        heroMode: 'idle',
        bossMode: 'idle',
        activeVfxAnims
      });
    }

    const note = document.getElementById('raidEngineNote');
    if(note){
      const message = state.renderer?.errorText || '';
      note.textContent = message;
      note.classList.toggle('is-visible', Boolean(message));
      const stage = note.closest('.battle-stage');
      if(stage) stage.dataset.renderer = state.renderer?.renderer || '';
    }
  }

  function updateRaidRenderer(next){
    if(state.renderer && state.renderer.setState) state.renderer.setState(next || {});
  }

  function getBossStatusAura(){
    if (state.bossStatuses?.stun > 0) return 'stun';
    if (state.bossStatuses?.frost > 0) return 'frost';
    if (state.bossStatuses?.burn > 0) return 'burn';
    return null;
  }

  function syncRendererState(extra = {}){
    updateRaidRenderer({
      unitCode: state.unitCode,
      bossTheme: state.bossTheme,
      bossRarity: state.bossRarity || 'NORMAL',
      waveIndex: state.waveIndex || 1,
      bossStatusAura: getBossStatusAura(),
      bossMechanicCode: state.bossMechanicCode,
      bossMechanicState: state.bossMechanicState,
      bossMechanicEvent: extra.bossMechanicEvent || null,
      ...extra
    });
  }

  async function applyLoadout(){
    const prefs = window.appApi.getAccountPreferences() || {};
    const userId = window.appApi.getCurrentUserId ? window.appApi.getCurrentUserId() : null;
    let remote = null;

    if(userId){
      try{
        remote = await window.appApi.getAccountLoadout(userId);
      }catch(error){
        remote = null;
      }
    }

    const progState = window.RaidProgressionStore?.loadState?.();
    const demoUnit = (progState && window.RaidProgressionStore.isHeroUnlocked(progState.selectedHero, progState))
      ? progState.selectedHero
      : null;
    const mergedUnitCode = remote?.selectedUnitCode || remote?.unitCode || demoUnit || prefs?.selectedUnitCode || prefs?.unitCode || 'warrior';
    const mergedAvatarCode = remote?.selectedAvatarKey || remote?.avatarCode || remote?.avatarKey || prefs?.selectedAvatarKey || prefs?.avatarCode || prefs?.avatarKey || 'avatar1';

    state.unitCode = window.appApi.normalizeUnitCode(mergedUnitCode);
    if (progState && !remote && !window.RaidProgressionStore.isHeroUnlocked(state.unitCode, progState)) {
      state.unitCode = 'warrior';
    }
    const heroStats = window.RaidRegistry?.getHero?.(state.unitCode);
    if (heroStats) {
      state.playerMaxHp = Number(heroStats.baseHp || 112);
      state.playerHp = state.playerMaxHp;
      state.maxPreviewMana = Number(heroStats.maxMp || 8);
      state.previewMana = Math.max(4, Number(heroStats.baseMp || 6));
    }
    state.avatarCode = window.appApi.normalizeAvatarCode(mergedAvatarCode);

    window.appApi.saveAccountPreferences({
      unitCode: state.unitCode,
      avatarCode: state.avatarCode,
      selectedUnitCode: state.unitCode,
      selectedAvatarKey: window.appApi.toDbAvatarKey ? window.appApi.toDbAvatarKey(state.avatarCode) : state.avatarCode
    });

    const avatarUrl = (heroStats && heroStats.portrait)
      || (window.appApi.getAvatarUrl ? window.appApi.getAvatarUrl(state.avatarCode) : '/ui/assets/imgs/avatar1.png');

    const heroName = window.appApi.getAuth()?.displayName || window.appApi.getAuth()?.username || 'Knight Learner';
    const role = unitTheme[state.unitCode]?.label || unitTheme.warrior.label;

    ['heroSprite','heroStageSprite'].forEach((id)=>{
      const el = document.getElementById(id);
      if(el) el.className = `pixel-unit pixel-unit--${state.unitCode} is-idle`;
    });

    const avatarEl = document.getElementById('heroAvatarImg');
    if(avatarEl) avatarEl.src = avatarUrl;

    const nameEl = document.getElementById('playerName');
    if(nameEl) nameEl.textContent = heroName;

    const roleEl = document.getElementById('heroRoleText');
    if(roleEl) roleEl.textContent = `${role} · Chiến binh từ vựng`;
  }

  function boardKey(row, col){ return `${row}:${col}`; }
  function randomLetter(){ return alphabet[Math.floor(Math.random() * alphabet.length)]; }
  function normalizeWord(word){ return String(word || '').trim().toUpperCase().replace(/[^A-Z]/g, ''); }

  function renderStatus(message, tone = 'danger', options = {}){
    const el = document.getElementById('raidStatus');
    if(!el) return;
    el.replaceChildren();

    const cfg = (message && typeof message === 'object' && !Array.isArray(message))
      ? message
      : { text: message, tone, ...options };

    const textValue = String(cfg.text ?? '').trim();
    if(!textValue && !cfg.badge) return;

    const box = document.createElement('div');
    box.className = 'inline-message';
    box.dataset.tone = cfg.isPreview ? 'preview' : (cfg.tone || 'danger');

    if(cfg.badge){
      const badgeEl = document.createElement('span');
      badgeEl.className = 'pixel-badge pixel-badge--status';
      if(cfg.icon){
        const iconEl = document.createElement('i');
        iconEl.className = cfg.icon;
        badgeEl.appendChild(iconEl);
      }
      const badgeLabel = document.createElement('span');
      badgeLabel.textContent = String(cfg.badge);
      badgeEl.appendChild(badgeLabel);
      box.appendChild(badgeEl);
    } else if(cfg.icon){
      const iconEl = document.createElement('i');
      iconEl.className = cfg.icon;
      box.appendChild(iconEl);
    }

    const msgSpan = document.createElement('span');
    msgSpan.className = 'status-message-text';
    msgSpan.textContent = textValue;
    box.appendChild(msgSpan);

    if (typeof cfg.retryAction === 'function') {
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'pixel-chip-btn';
      retryBtn.style.marginLeft = 'auto';
      retryBtn.innerHTML = '<i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Thử gửi lại';
      retryBtn.addEventListener('click', () => cfg.retryAction());
      box.appendChild(retryBtn);
    }

    el.appendChild(box);
  }

  function currentWord(){
    return state.selected.map((tile)=>tile.value || state.board[tile.row]?.[tile.col] || '').join('');
  }

  function allRuntimeWords(){
    const raw = state.runtime?.vocabulary || state.runtime?.vocabularyWords || state.runtime?.words || [];
    return raw.map((entry)=>normalizeWord(entry.wordText || entry.word || entry.normalizedText)).filter(Boolean);
  }

  function isTopicWord(word){
    const normalized = normalizeWord(word);
    if (!normalized) return false;
    return allRuntimeWords().includes(normalized) || normalized === getActiveCoreWord();
  }

  function isValidWord(word){
    const normalized = normalizeWord(word);
    if(normalized.length < 2 || normalized.length > 12) return false;
    if (normalized.length === 2) {
      return Boolean(window.LexRaidBalance && window.LexRaidBalance.TWO_LETTER_WHITELIST?.has(normalized));
    }
    if (isTopicWord(normalized)) return true;
    return Boolean(window.LexRaidBalance && window.LexRaidBalance.isEnglishLexiconWord(normalized));
  }

  function getEffectiveChapterRules(){
    const chapterNo = Number(state.stage?.chapterNo || 1);
    if (window.LexRaidBalance && typeof window.LexRaidBalance.getChapterRules === 'function') {
      return window.LexRaidBalance.getChapterRules(chapterNo, state.playMode);
    }
    return {
      mode: state.playMode,
      chapterNo,
      timeSec: state.playMode === 'practice' ? 0 : (chapterNo === 1 ? 45 : 35),
      freeHints: state.playMode === 'practice' ? 99 : (chapterNo === 1 ? 3 : 2),
      bossAtkBase: chapterNo === 1 ? 6 : 8,
      shieldFactor: chapterNo === 1 ? 0.75 : 1.0,
      traitsUnlocked: chapterNo >= 2
    };
  }

  function parseStageChip(){
    const stage = state.stage || {};
    const rules = getEffectiveChapterRules();
    const timerChip = rules.timeSec > 0 ? `${rules.timeSec}s / turn` : 'Practice ∞';
    const boardRows = state.board?.length || stage.boardRows || 5;
    const boardCols = state.board?.[0]?.length || stage.boardCols || 7;
    document.getElementById('stageChipRow').innerHTML = `
      <span class="raid-chip">Stage ${stage.stageId || stageId} · Ch.${stage.chapterNo || 1}</span>
      <span class="raid-chip">${boardRows} x ${boardCols}</span>
      <span class="raid-chip">${timerChip}</span>
      <span class="raid-chip">${window.appApi.escapeHtml(stage.difficulty || 'NORMAL')}</span>`;
  }

  function getCurrentWaveEntry(){
    if (!Array.isArray(state.wavePlan) || !state.wavePlan.length) return null;
    return state.wavePlan[Math.min(state.wavePlan.length - 1, Math.max(0, (state.waveIndex || 1) - 1))];
  }

  function renderBossTelegraphAndStatuses(){
    const wave = getCurrentWaveEntry();
    const telEl = document.getElementById('bossTelegraphText');
    if (telEl) {
      if (state.bossStatuses?.stun > 0) {
        telEl.textContent = 'Choáng: Quái vật mất lượt phản công sắp tới!';
      } else if (state.bossPhase >= 2) {
        telEl.textContent = `Phase 2! ${wave?.telegraph || 'Thủ lĩnh tung đòn mạnh!'}`;
      } else {
        telEl.textContent = wave?.telegraph || 'Sẵn sàng công kích';
      }
    }
    const statusEl = document.getElementById('bossStatusPills');
    if (statusEl) {
      const chips = [];
      if (state.bossStatuses?.burn > 0) chips.push(`<span class="status-pill status-pill--burn">Thiêu đốt (${state.bossStatuses.burn})</span>`);
      if (state.bossStatuses?.frost > 0) chips.push(`<span class="status-pill status-pill--frost">Băng giá (${state.bossStatuses.frost})</span>`);
      if (state.bossStatuses?.stun > 0) chips.push(`<span class="status-pill status-pill--stun">Choáng (${state.bossStatuses.stun})</span>`);
      if (state.royalGuardActive) chips.push('<span class="status-pill status-pill--guard">Khiên Hoàng Gia</span>');
      statusEl.innerHTML = chips.join('');
    }
    const mechEl = document.getElementById('bossMechanicBanner');
    if (mechEl) {
      if (state.bossMechanicCode && state.bossMechanicState) {
        const isShattered = state.bossMechanicState === 'SHATTERED';
        const iconCls = isShattered ? 'bi-lightning-charge-fill' : 'bi-shield-lock-fill';
        const stateLabel = isShattered ? 'GIÁP VỠ (+35% DMG)' : 'GIÁP RẬP KHUÔN';
        mechEl.hidden = false;
        mechEl.className = `boss-mechanic-banner ${isShattered ? 'is-shattered' : 'is-armored'}`;
        if (state.lastBossMechanicEvent === 'CARAPACE_SHATTERED') mechEl.classList.add('is-event-shatter');
        else if (state.lastBossMechanicEvent === 'CARAPACE_RESISTED') mechEl.classList.add('is-event-resist');
        mechEl.innerHTML = `
          <span class="boss-mechanic-badge"><i class="bi ${iconCls}" aria-hidden="true"></i> ${window.appApi.escapeHtml(stateLabel)}</span>
          <span class="boss-mechanic-hint">${window.appApi.escapeHtml(state.bossMechanicHint || '')}</span>`;
      } else {
        mechEl.hidden = true;
        mechEl.innerHTML = '';
      }
    }
  }

  function initEncounterPlan(){
    if (state.raidSessionId || !window.LexRaidEncounters) {
      if (state.raidSessionId) {
        state.totalWaves = Math.max(1, Number(state.totalWaves || state.serverEncounterRoster?.length || 5));
        applyServerEnemyMetadata(state.waveIndex, null, null);
      } else {
        state.totalWaves = 5;
      }
      return;
    }
    const ch = Number(state.stage?.chapterNo || 1);
    const paramSeed = Number(query.get('seed'));
    const wantsRandomEncounter = state.playMode === 'practice' || query.get('encounter') === 'random';
    const encounterMode = query.get('encounter') === 'random'
      ? 'random'
      : (state.playMode === 'practice' ? 'practice' : 'campaign');
    const lockLoreBoss = !wantsRandomEncounter && Boolean(detectBossTheme());
    const seed = (Number.isFinite(paramSeed) && paramSeed > 0)
      ? paramSeed
      : (isQaEnvironment()
        ? Number(state.stage?.stageId || 1) * 97 + ch * 31 + (encounterMode === 'practice' ? 19 : 0)
        : ((Date.now() ^ Math.floor(Math.random() * 1000000)) >>> 0));
    state.wavePlan = window.LexRaidEncounters.generateFiveWavePlan({
      chapterNo: ch,
      seed,
      chapterBossTheme: detectBossTheme(),
      encounterMode,
      lockLoreBoss
    });
    state.totalWaves = state.wavePlan.length || 5;
  }

  async function playBossEntrance(waveEntry, forceDramatic = false){
    const rarity = String(waveEntry?.rarity || state.bossRarity || 'NORMAL').toUpperCase();
    const isMajor = forceDramatic || rarity === 'CHAPTER_BOSS' || rarity === 'GUARDIAN';
    if (!isMajor) return;

    state.transitioning = true;
    pauseTimer(true);
    const banner = document.getElementById('bossEntranceBanner');
    const reduced = Boolean(window.LexSeason?.isReducedMotion?.() || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    if (banner) {
      const bossTitle = themeLabel[state.bossTheme] || state.currentBossDetails?.name || 'Boss';
      const elementVal = state.currentBossDetails?.element || 'SHADOW';
      const kicker = rarity === 'CHAPTER_BOSS' ? 'CHAPTER BOSS APPEARS' : 'GUARDIAN ENCOUNTER';
      banner.innerHTML = `
        <span class="boss-entrance-banner__kicker">${kicker} · P${state.bossPhase || 1}</span>
        <strong class="boss-entrance-banner__name">${window.appApi.escapeHtml(bossTitle)}</strong>
        <span class="boss-entrance-banner__sub">${rarity.replace('_', ' ')} · ${window.appApi.escapeHtml(elementVal)} · ${window.appApi.escapeHtml(waveEntry?.traitName || 'Chiến đấu!')}</span>`;
      banner.classList.add('is-visible');
    }
    updateRaidRenderer({ playBossSpawn: { dramatic: true }, bossTheme: state.bossTheme, bossRarity: rarity, waveIndex: state.waveIndex });
    await new Promise((r) => setTimeout(r, reduced ? 220 : 1200));
    if (banner) banner.classList.remove('is-visible');
    state.transitioning = false;
    pauseTimer(false);
  }

  function applyWaveEncounter(waveNumber, isInitial = false){
    if (state.raidSessionId) return;
    const plan = state.wavePlan;
    if (!Array.isArray(plan) || !plan.length) return;
    const idx = Math.max(1, Math.min(plan.length, Number(waveNumber || 1)));
    const entry = plan[idx - 1];
    state.waveIndex = idx;
    state.waveTurn = 1;
    state.bossTheme = entry.theme;
    state.bossRarity = entry.rarity;
    state.bossPhase = 1;
    state.bossStatuses = {};

    const rules = getEffectiveChapterRules();
    const baseHp = Number(state.stage?.boss?.baseHp || 100);
    const baseShield = Number(state.stage?.boss?.baseShield || 30);
    state.bossMaxHp = Math.max(60, Math.round(baseHp * entry.hpScale));
    state.bossMaxShield = Math.max(10, Math.round(baseShield * entry.shieldScale * rules.shieldFactor));
    state.bossHp = state.bossMaxHp;
    state.bossShield = state.bossMaxShield;

    const meta = window.RaidPhaserConfig?.bosses?.[entry.theme];
    const lore = bossLore[entry.theme];
    state.currentBossDetails = {
      name: `${meta?.label || themeLabel[entry.theme] || 'Boss'}`,
      element: lore?.element || 'SHADOW'
    };
    if (!isInitial) {
      renderStatus(`Đợt ${idx}/${state.totalWaves}: ${state.currentBossDetails.name} (${entry.label}) xuất trận!`, 'warning');
    }
  }

  function setPlayMode(nextMode, opts = {}){
    const mode = nextMode === 'practice' ? 'practice' : 'campaign';
    const { silent = false, skipTimer = false } = opts || {};
    if (!silent && state.raidSessionId && mode !== state.playMode && !state.finished) {
      const nextParams = new URLSearchParams(location.search || '');
      nextParams.set('stageId', String(state.stage?.stageId || stageId));
      nextParams.set('mode', mode);
      const targetUrl = `/app/minigame?${nextParams.toString()}`;
      if (state.turn > 1 || state.discoveredWords.length > 0) {
        if (!window.confirm(`Chuyển sang ${mode === 'practice' ? 'Practice Mode' : 'Campaign Mode'} sẽ bắt đầu phiên chiến đấu mới trên SQL Server. Tiếp tục?`)) {
          return;
        }
      }
      location.href = targetUrl;
      return;
    }
    state.playMode = mode;
    const campaignBtn = document.getElementById('modeCampaignBtn');
    const practiceBtn = document.getElementById('modePracticeBtn');
    const modeBadge = document.getElementById('raidModeBadge');
    if (campaignBtn) {
      campaignBtn.classList.toggle('is-active', mode === 'campaign');
      campaignBtn.setAttribute('aria-pressed', String(mode === 'campaign'));
    }
    if (practiceBtn) {
      practiceBtn.classList.toggle('is-active', mode === 'practice');
      practiceBtn.setAttribute('aria-pressed', String(mode === 'practice'));
    }
    if (modeBadge) {
      modeBadge.innerHTML = mode === 'practice'
        ? '<i class="bi bi-cup-hot-fill"></i> Practice Mode · Học thư giãn'
        : '<i class="bi bi-shield-shaded"></i> Campaign · Boss Hunt';
    }
    const rules = getEffectiveChapterRules();
    state.hintCharges = rules.freeHints;
    if (!state.raidSessionId && state.turn === 0 && !state.discoveredWords.length && !state.finished && state.stage) {
      initEncounterPlan();
      applyWaveEncounter(1, true);
      fillBars();
      syncRendererState();
    }
    updateHintControls();
    parseStageChip();
    if (!skipTimer) {
      tickTimer(true);
    }
    if (!silent) {
      renderStatus(mode === 'practice'
        ? 'Practice Mode: không giới hạn thời gian · mở rộng gợi ý học từ vựng (không tính thưởng xếp hạng).'
        : `Campaign Mode · Chapter ${rules.chapterNo}: ${rules.timeSec}s mỗi lượt.`,
        mode === 'practice' ? 'success' : 'warning');
    }
  }

  function detectBossTheme(){
    const bossCode = String(state.stage?.boss?.code || '').toUpperCase();
    const bossName = String(state.stage?.boss?.name || '').toUpperCase();
    if (bossCode.includes('CAPTAIN') || bossName.includes('CAPTAIN')) return 'captain';
    if (bossCode.includes('CRAB') || bossName.includes('CRAB')) return 'crabby';
    if (bossCode.includes('FIERCE') || bossCode.includes('TOOTH') || bossName.includes('FIERCE')) return 'fierce';
    if (bossCode.includes('PINK') || bossName.includes('STAR')) return 'pink';
    if (bossCode.includes('TOXIC') || bossCode.includes('BLOOM') || bossCode.includes('SPORE') || bossCode.includes('SLIME') || bossName.includes('TOXIC') || bossName.includes('SPORE')) return 'slime';
    if (bossCode.includes('TOTEM') || bossName.includes('TOTEM')) {
      if (bossCode.includes('III') || bossName.includes('III')) return 'totem3';
      if (bossCode.includes('II') || bossName.includes('II')) return 'totem2';
      return 'totem1';
    }
    if (bossCode.includes('SHELL') || bossName.includes('SHELL')) return 'seashell';
    if (bossCode.includes('CANNON') || bossName.includes('CANNON')) return 'cannon';
    const stageNo = Math.max(0, Number(state.stage?.stageNo || state.stage?.stageId || 1) - 1);
    return bossOrder[stageNo % bossOrder.length];
  }

  function stopMonsterAnimator(){
    if(state.monsterAnimator){
      clearInterval(state.monsterAnimator);
      state.monsterAnimator = null;
    }
  }

  function playFrameMonster(theme, mode = 'idle', duration){
    stopMonsterAnimator();

    const stageContainer = document.querySelector('.battle-stage');
    const isFallback = stageContainer && stageContainer.getAttribute('data-renderer') === 'canvas-fallback';
    if (!isFallback) {
      return;
    }

    const img = document.getElementById('bossFrameSprite');
    if (!img) return;
    const sheet = document.getElementById('bossSpriteSheet');
    if (sheet) sheet.style.display = 'none';

    const frames = monsterFrames[theme]?.[mode] || monsterFrames[theme]?.idle;
    if(!frames || !frames.length) return;
    sheet.style.display = 'none';
    img.classList.add('is-visible');
    let index = 0;
    img.src = frames[0];
    state.monsterAnimator = setInterval(()=>{
      index = (index + 1) % frames.length;
      img.src = frames[index];
    }, 110);
    if(duration){
      setTimeout(()=>{
        stopMonsterAnimator();
        playFrameMonster(theme, 'idle');
      }, duration);
    }
  }

  function setHeroMode(mode = 'idle', duration){
    ['heroSprite','heroStageSprite'].forEach((id)=>{
      const el = document.getElementById(id);
      if(el) el.className = `pixel-unit pixel-unit--${state.unitCode} is-${mode}`;
    });
    if(duration) setTimeout(()=>setHeroMode('idle'), duration);
  }

  const liveMeaningLookupState = { seq: 0, timer: null, cache: new Map() };

  function findVocabMetadata(word){
    const target = normalizeWord(word);
    if (!target) return null;
    const raw = Array.isArray(state.runtime?.vocabulary)
      ? state.runtime.vocabulary
      : (Array.isArray(state.runtime?.vocabularyWords) ? state.runtime.vocabularyWords : []);
    const match = raw.find((entry) => normalizeWord(entry?.wordText || entry?.normalizedText || entry?.word) === target);
    if (match) {
      return {
        wordText: match.wordText || target,
        partOfSpeech: match.partOfSpeech || null,
        meaningVi: match.meaningVi || null,
        meaningEn: match.meaningEn || null,
        levelCefr: match.levelCefr || null
      };
    }
    const morph = window.LexRaidBalance?.analyzeMorphology?.(target);
    if (morph && morph.derived && morph.rootCandidate) {
      const rootMatch = raw.find((entry) => normalizeWord(entry?.wordText || entry?.normalizedText || entry?.word) === morph.rootCandidate);
      if (rootMatch) {
        const baseVi = rootMatch.meaningVi || rootMatch.meaningEn || '';
        return {
          wordText: target,
          partOfSpeech: rootMatch.partOfSpeech || null,
          meaningVi: baseVi ? `${morph.vietnameseTag} của "${morph.rootCandidate.toLowerCase()}" · ${baseVi}` : `${morph.vietnameseTag} của "${morph.rootCandidate.toLowerCase()}"`,
          meaningEn: rootMatch.meaningEn || null,
          levelCefr: rootMatch.levelCefr || null,
          morphTag: morph.vietnameseTag
        };
      }
    }
    const cached = liveMeaningLookupState.cache.get(target);
    if (cached && cached.formattedMeaning) {
      return {
        wordText: target,
        partOfSpeech: cached.partOfSpeech || null,
        meaningVi: cached.formattedMeaning,
        meaningEn: cached.meaningEn || null,
        levelCefr: cached.levelCefr || null,
        morphTag: cached.morphTag || null
      };
    }
    if (morph && morph.derived && morph.vietnameseTag && morph.rootCandidate) {
      return {
        wordText: target,
        partOfSpeech: null,
        meaningVi: `${morph.vietnameseTag} của "${morph.rootCandidate.toLowerCase()}"`,
        meaningEn: null,
        levelCefr: null,
        morphTag: morph.vietnameseTag
      };
    }
    const core = getActiveCoreEntry();
    if (core && normalizeWord(core.coreWord) === target) {
      return {
        wordText: core.coreWord,
        partOfSpeech: null,
        meaningVi: core.clueText || null,
        meaningEn: null,
        levelCefr: null
      };
    }
    return null;
  }

  function speakEnglishWord(word){
    const clean = String(word || '').trim();
    if (!clean) return false;
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function') {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = 'en-US';
        utter.rate = 0.92;
        window.speechSynthesis.speak(utter);
        return true;
      }
    } catch (e) {
      // Ignore audio errors cleanly in headless browsers
    }
    return false;
  }

  function renderWordFeedback(entry){
    const toast = document.getElementById('wordFeedbackToast');
    if (!toast || !entry) return;
    const badgeClass = entry.wordCategory === 'TOPIC' || entry.wordCategory === 'CORE'
      ? 'word-feedback-badge word-feedback-badge--topic'
      : 'word-feedback-badge';
    const badgeLabel = entry.wordCategory === 'CORE'
      ? 'CORE WORD'
      : (entry.wordCategory === 'TOPIC' ? 'TOPIC +30%' : 'GLOBAL LEXICON');
    const meaningText = entry.meaningText
      ? window.appApi.escapeHtml(entry.meaningText)
      : 'Từ tiếng Anh hợp lệ';
    const statsText = `${entry.damageDealt} DMG · +${entry.manaGain} MP`;
    const morphChip = entry.morphologyVerified && entry.morphologyEffectLabel
      ? `<span class="word-morph-pill"><i class="bi bi-stars" aria-hidden="true"></i> ${window.appApi.escapeHtml(entry.morphologyEffectLabel)}${entry.morphologyRoot ? ` (gốc: ${window.appApi.escapeHtml(entry.morphologyRoot.toLowerCase())})` : ''}</span>`
      : '';
    let bossEventChip = '';
    if (entry.bossMechanicEvent === 'CARAPACE_SHATTERED') {
      bossEventChip = '<span class="word-boss-pill word-boss-pill--shatter"><i class="bi bi-lightning-charge-fill" aria-hidden="true"></i> PHÁ GIÁP RẬP KHUÔN!</span>';
    } else if (entry.bossMechanicEvent === 'CARAPACE_RESISTED') {
      bossEventChip = '<span class="word-boss-pill word-boss-pill--resist"><i class="bi bi-shield-lock-fill" aria-hidden="true"></i> Giáp kháng từ ngắn (-40% DMG)</span>';
    } else if (entry.bossMechanicEvent === 'CARAPACE_EXPOSED_HIT') {
      bossEventChip = '<span class="word-boss-pill word-boss-pill--exposed"><i class="bi bi-bullseye" aria-hidden="true"></i> Đánh xuyên giáp vỡ (+35% DMG)</span>';
    }
    toast.innerHTML = `
      <span class="${badgeClass}">${badgeLabel}</span>
      <strong>${window.appApi.escapeHtml(entry.word)}</strong>
      <span>(${statsText})</span>
      ${morphChip}
      ${bossEventChip}
      <span>· ${meaningText}</span>
      <button type="button" class="word-tts-btn" id="wordTtsBtn" aria-label="Phát âm từ ${window.appApi.escapeHtml(entry.word)}">
        <i class="bi bi-volume-up-fill"></i> Nghe
      </button>`;
    toast.classList.add('is-visible');
    toast.classList.toggle('is-topic-pop', entry.wordCategory === 'TOPIC' || entry.wordCategory === 'CORE');
    const ttsBtn = document.getElementById('wordTtsBtn');
    if (ttsBtn) ttsBtn.onclick = () => speakEnglishWord(entry.word);
  }

  function recordWordJournal(entry){
    if (!entry || !entry.word) return;
    const exists = state.discoveredWords.some((item) => item.word === entry.word);
    if (!exists) {
      state.discoveredWords.push(entry);
    }
    try {
      const key = window.appApi?.getScopedStorageKey ? window.appApi.getScopedStorageKey('glp.wordJournal') : 'glp.wordJournal';
      const current = JSON.parse(localStorage.getItem(key) || '[]');
      const list = Array.isArray(current) ? current : [];
      const idx = list.findIndex((item) => item && item.word === entry.word);
      const record = {
        word: entry.word,
        wordCategory: entry.wordCategory,
        meaningText: entry.meaningText || null,
        hasMeaningCard: Boolean(entry.meaningText),
        learnedAt: new Date().toISOString()
      };
      if (idx >= 0) {
        list[idx] = { ...list[idx], ...record };
      } else {
        list.unshift(record);
      }
      localStorage.setItem(key, JSON.stringify(list.slice(0, 80)));
    } catch (e) {
      // Ignore storage quota errors
    }
  }

  function updateHintControls(){
    const chargeEl = document.getElementById('hintChargeVal');
    if (chargeEl) chargeEl.textContent = state.raidSessionId ? 'Auto' : String(Math.max(0, state.hintCharges));
    const revealBtn = document.getElementById('hintRevealBtn');
    if (revealBtn) {
      revealBtn.disabled = Boolean(state.raidSessionId) || state.hintCharges <= 0 || state.finished;
      revealBtn.title = state.raidSessionId
        ? 'Chế độ SQL Server tự động hé lộ chữ cái Core Word sau mỗi từ hợp lệ'
        : 'Mở 1 chữ cái Core Word';
    }
    const refreshBtn = document.getElementById('boardRefreshBtn');
    if (refreshBtn) {
      refreshBtn.disabled = Boolean(state.raidSessionId) || state.finished;
      refreshBtn.title = state.raidSessionId ? 'Làm mới bảng chỉ dùng trong chế độ Preview' : 'Làm mới bàn cờ';
    }
  }

  function useMeaningHint(){
    if (state.finished) return;
    state.meaningHintShown = true;
    state.hintsUsedCount += 1;
    const hintText = getActiveClueText();
    renderCore();
    renderStatus(hintText, 'success');
  }

  function useRevealLetterHint(){
    if (state.finished) return;
    const word = getActiveCoreWord();
    if (!word) return;
    if (state.hintCharges <= 0) {
      renderStatus('Hết lượt mở chữ cho chapter này!', 'warning');
      return;
    }
    if (state.revealedIndexes.length >= word.length) {
      renderStatus('Core Word đã mở đủ các chữ cái!', 'success');
      return;
    }
    state.hintCharges -= 1;
    state.hintsUsedCount += 1;
    nextReveal();
    renderCore();
    updateHintControls();
    renderStatus(`Đã mở gợi ý chữ cái (${state.revealedIndexes.length}/${word.length}).`, 'success');
  }

  function refreshSolvableBoard(){
    if (state.finished || state.transitioning) return;
    state.boardSeedOffset += 1;
    state.selected = [];
    rebuildBoardForActiveCoreWord(true);
    updateHintControls();
    if (state.raidSessionId) syncSession();
    renderStatus('Đã tạo bảng chữ mới (đảm bảo có từ hợp lệ & Core Word).', 'success');
  }

  function buildFallbackBoard(coreWord, rows = 5, cols = 7){
    if (window.LexRaidBalance && typeof window.LexRaidBalance.generateSolvableBoard === 'function') {
      const seed = (Math.floor(Math.random() * 1e9) ^ Date.now()) + Number(state.boardSeedOffset || 0) * 53;
      const generated = window.LexRaidBalance.generateSolvableBoard({
        coreWord,
        topicWords: allRuntimeWords(),
        rows,
        cols,
        seed,
        minGlobalWords: 8
      });
      if (generated && Array.isArray(generated.board) && generated.board.length) {
        return generated.board;
      }
    }
    const totalCells = rows * cols;
    const board = Array.from({ length: rows }, () => Array.from({ length: cols }, randomLetter));
    const letters = normalizeWord(coreWord).split('').filter(Boolean);

    if (!letters.length) return board;

    const answerLetters = letters.slice(0, totalCells);
    const centerRow = Math.floor(rows / 2);
    const centerCol = Math.floor(cols / 2);

    const positions = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const distance = Math.abs(r - centerRow) + Math.abs(c - centerCol);
        positions.push({ row: r, col: c, distance });
      }
    }

    positions.sort((a, b) => a.distance - b.distance);

    const chosen = positions.slice(0, answerLetters.length);
    for (let i = chosen.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
    }

    answerLetters.forEach((ch, index) => {
      const pos = chosen[index];
      board[pos.row][pos.col] = ch;
    });

    return board;
  }

  function fillBars(){
    const boss = state.stage?.boss || {};
    const hp = Math.max(0, state.bossHp);
    const maxHp = Math.max(Number(state.bossMaxHp || boss.baseHp || 100), hp);
    const shield = Math.max(0, state.bossShield);
    const maxShield = Math.max(Number(state.bossMaxShield || boss.baseShield || 30), shield, 1);
    const maxRage = Number(boss.rageThreshold || 20);
    const rage = Math.max(0, state.rage);

    document.getElementById('bossName').textContent = state.currentBossDetails?.name || boss.name || 'Boss';
    const bossElementEl = document.getElementById('bossElement');
    if (bossElementEl) {
      const elementVal = state.currentBossDetails?.element || boss.elementType || 'Arcane';
      bossElementEl.textContent = elementVal;
      bossElementEl.className = 'element-badge element-badge--' + String(elementVal).toLowerCase();
    }
    document.getElementById('bossHpValue').textContent = `${hp} / ${maxHp}`;
    document.getElementById('bossShieldValue').textContent = `${shield} / ${maxShield}`;
    document.getElementById('bossRageValue').textContent = `${rage} / ${maxRage}`;
    
    const bossHpHud = document.getElementById('bossHpHudValue');
    if (bossHpHud) bossHpHud.textContent = String(hp);
    
    const bossShieldHud = document.getElementById('bossShieldHudValue');
    if (bossShieldHud) bossShieldHud.textContent = String(shield);
    
    const playerHpHud = document.getElementById('playerHpHudValue');
    if (playerHpHud) playerHpHud.textContent = String(state.playerHp);
    
    const maxPlayerHp = Math.max(1, Number(state.playerMaxHp || 100));
    document.getElementById('playerHpValue').textContent = `${state.playerHp} / ${maxPlayerHp}`;
    setFillBar('playerHpBar', state.playerHp, maxPlayerHp);
    setFillBar('playerHpBarGhost', state.playerHp, maxPlayerHp);
    setFillBar('playerHpBarMob', state.playerHp, maxPlayerHp);
    setFillBar('bossHpBar', hp, maxHp);
    setFillBar('bossHpBarGhost', hp, maxHp);
    setFillBar('bossHpBarMob', hp, maxHp);
    setFillBar('bossShieldBar', shield, maxShield || 1);
    setFillBar('bossShieldBarGhost', shield, maxShield || 1);
    setFillBar('bossShieldBarMob', shield, maxShield || 1);
    setFillBar('bossRageBar', rage, maxRage);
    setFillBar('bossRageBarGhost', rage, maxRage);
    setFillBar('bossRageBarMob', rage, maxRage);
    const bossRageHud = document.getElementById('bossRageHudValue');
    if (bossRageHud) bossRageHud.textContent = String(rage);

    const setProgressAria = (id, now, max) => {
      const bar = document.getElementById(id);
      if (!bar) return;
      bar.setAttribute('aria-valuemax', String(Math.max(1, Number(max || 1))));
      bar.setAttribute('aria-valuenow', String(Math.max(0, Number(now || 0))));
    };
    setProgressAria('playerHpProgress', state.playerHp, maxPlayerHp);
    const curMp = Math.max(0, Number(state.previewMana ?? 0));
    const maxMp = Math.max(1, Number(state.maxPreviewMana ?? 8));
    setFillBar('playerMpBar', curMp, maxMp);
    setFillBar('playerMpBarMob', curMp, maxMp);
    setProgressAria('playerMpProgress', curMp, maxMp);
    const mpValEl = document.getElementById('playerMpValue');
    if (mpValEl) mpValEl.textContent = `${curMp}/${maxMp}`;
    const mpHudEl = document.getElementById('playerMpHudValue');
    if (mpHudEl) mpHudEl.textContent = `${curMp}/${maxMp}`;
    const comboInline = document.getElementById('comboHudInline');
    if (comboInline) comboInline.textContent = `x${state.combo}`;
    setProgressAria('bossHpProgress', hp, maxHp);
    setProgressAria('bossShieldProgress', shield, maxShield || 1);
    setProgressAria('bossRageProgress', rage, maxRage);

    const hpPct = (state.playerHp / maxPlayerHp) * 100;
    const isLowHp = state.playerHp > 0 && hpPct <= 30;
    const turnMaxNum = state.playMode === 'practice' ? 999 : Math.max(1, Number(state.maxTurns || state.stage?.turnLimit || 10));
    const turnsRemaining = Math.max(0, turnMaxNum - Number(state.turn || 1) + 1);
    const isLowTurns = state.playMode !== 'practice' && !state.finished && turnsRemaining <= 2;
    const fighterPanel = document.querySelector('.fighter-panel');
    if (fighterPanel) fighterPanel.classList.toggle('is-danger-low', isLowHp || isLowTurns);
    const dangerBadge = document.getElementById('playerDangerBadge');
    if (dangerBadge) {
      const alerts = [];
      if (isLowHp) alerts.push(`HP thấp (${Math.round(hpPct)}%)`);
      if (isLowTurns) alerts.push(`Còn ${turnsRemaining} lượt`);
      if (alerts.length && !state.finished) {
        dangerBadge.hidden = false;
        dangerBadge.innerHTML = `<i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i> <span>Cảnh báo: ${alerts.join(' · ')}</span>`;
      } else {
        dangerBadge.hidden = true;
        dangerBadge.innerHTML = '';
      }
    }

    const bossAvatarImg = document.querySelector('.avatar-boss img');
    if (bossAvatarImg) {
      const theme = state.bossTheme || 'crabby';
      bossAvatarImg.src = `/ui/assets/ui/avatars/portrait-boss-${theme}.png`;
      bossAvatarImg.alt = themeLabel[theme] || 'Boss';
      const bossHudAv = document.getElementById('bossAvatarHudImg');
      if (bossHudAv) bossHudAv.src = bossAvatarImg.src;
    }
    const heroAvatarImg = document.getElementById('heroAvatarImg');
    if (heroAvatarImg) {
      const unit = state.unitCode || 'warrior';
      heroAvatarImg.src = `/ui/assets/ui/avatars/portrait-hero-${unit}.png`;
      const heroHudAv = document.getElementById('heroAvatarHudImg');
      if (heroHudAv) heroHudAv.src = heroAvatarImg.src;
    }
    const roleEl = document.getElementById('heroRoleText');
    if (roleEl) {
      const unit = state.unitCode || 'warrior';
      const role = unitTheme[unit]?.label || unitTheme.warrior.label;
      roleEl.textContent = `${role} · Chiến binh từ vựng`;
    }
    const bossNameEl = document.getElementById('bossName');
    if (bossNameEl) {
      const theme = state.bossTheme || 'crabby';
      const cfg = window.RaidPhaserConfig;
      const bossMeta = cfg?.bosses?.[theme];
      bossNameEl.textContent = state.currentBossDetails?.name || bossMeta?.label || state.stage?.boss?.name || 'Raincap Warden';
    }
    document.getElementById('comboValue').textContent = `x${state.combo}`;
    document.getElementById('scoreValue').textContent = String(state.score);
    const displayMaxTurns = state.playMode === 'practice' ? '∞' : String(state.maxTurns || state.stage?.turnLimit || 10);
    document.getElementById('turnValue').textContent = `${state.turn}/${displayMaxTurns}`;
    document.getElementById('topicCountValue').textContent = String(state.topicCount);
    document.getElementById('coreGuessValue').textContent = String(state.coreGuess);
    document.getElementById('monsterThemeLabel').textContent = themeLabel[state.bossTheme] || 'Boss';
    const rarity = String(state.bossRarity || 'NORMAL').toUpperCase();
    const rarityEl = document.getElementById('bossRarityBadge');
    if (rarityEl) {
      rarityEl.textContent = rarity.replace('_', ' ');
      rarityEl.className = `rarity-pill rarity-pill--${rarity.toLowerCase()}`;
    }
    const bossPanel = document.querySelector('.boss-panel');
    if (bossPanel) {
      bossPanel.classList.toggle('is-elite', rarity === 'ELITE');
      bossPanel.classList.toggle('is-guardian', rarity === 'GUARDIAN');
      bossPanel.classList.toggle('is-chapter-boss', rarity === 'CHAPTER_BOSS');
    }
    const crownEl = document.getElementById('bossCrownBadge');
    if (crownEl) {
      crownEl.style.display = (rarity === 'CHAPTER_BOSS' || rarity === 'GUARDIAN') ? 'inline-flex' : 'none';
    }
    const phaseEl = document.getElementById('bossPhaseBadge');
    if (phaseEl) {
      phaseEl.textContent = `P${state.bossPhase || 1}`;
      phaseEl.classList.toggle('is-phase2', (state.bossPhase || 1) >= 2);
    }
    const telEl = document.getElementById('bossTelegraphText');
    if (telEl) telEl.classList.toggle('is-danger', (state.bossPhase || 1) >= 2);
    const waveText = `Wave ${state.waveIndex || 1}/${state.totalWaves || 5}`;
    const waveEl = document.getElementById('waveBadge');
    if (waveEl) waveEl.textContent = waveText;
    const waveHudEl = document.getElementById('waveHudValue');
    if (waveHudEl) waveHudEl.textContent = `W${state.waveIndex || 1}/${state.totalWaves || 5}`;
    renderBossTelegraphAndStatuses();
  }

  function renderCore(){
    const entry = getActiveCoreEntry();
    const maskStr = entry?.coreWordMask || state.runtime?.activeCoreWordMask || '';
    const word = getActiveCoreWord();
    let slots = [];
    if (state.raidSessionId && maskStr) {
      slots = maskStr.trim().split(/\s+/).map((tok) => (tok === '_' || tok === '?' ? '?' : tok.toUpperCase()));
    } else if (word) {
      slots = Array.from(word).map((ch, index) => (state.guessed || state.revealedIndexes.includes(index) ? ch : '?'));
    } else {
      const len = Math.max(3, getActiveCoreWordLength() || 5);
      slots = Array.from({ length: len }, () => '?');
    }
    const maskEl = document.getElementById('coreMask');
    if (maskEl) {
      maskEl.innerHTML = slots.map((slot)=>`<div class="core-mask__slot ${slot !== '?' ? 'is-revealed' : ''}">${window.appApi.escapeHtml(slot)}</div>`).join('');
    }
    const clueEl = document.getElementById('clueText');
    if (clueEl) clueEl.textContent = getActiveClueText();
  }

  function renderObjectives(){
    const list = document.getElementById('objectiveList');
    const objectives = state.runtime?.objectives || [
      { objectiveType: 'TOPIC_WORD_COUNT', description: 'Tạo 3 topic words', targetValue: 3 },
      { objectiveType: 'CORE_GUESS_COUNT', description: 'Đoán core word', targetValue: 1 }
    ];
    list.innerHTML = objectives.map((objective)=>{
      let current = 0;
      if(objective.objectiveType === 'TOPIC_WORD_COUNT') current = state.topicCount;
      if(objective.objectiveType === 'LONG_WORD_COUNT') current = state.longWord;
      if(objective.objectiveType === 'CORE_GUESS_COUNT') current = state.coreGuess;
      const done = current >= Number(objective.targetValue || 1);
      return `
        <div class="objective-item ${done ? 'is-done' : ''}">
          <div class="objective-dot">${done ? '✓' : '○'}</div>
          <div>
            <strong>${window.appApi.escapeHtml(objective.description || 'Objective')}</strong>
            <div class="small-muted">${current}/${objective.targetValue || 1}</div>
          </div>
        </div>`;
    }).join('');
  }

  function renderRecent(){
    const el = document.getElementById('recentWords');
    el.innerHTML = state.recentWords.length
      ? state.recentWords.slice(0, 10).map((word)=>`<span class="recent-word-chip">${window.appApi.escapeHtml(word)}</span>`).join('')
      : '<span class="small-muted">Chưa có từ nào được submit.</span>';
  }

  function evaluateLiveWordState(word) {
    const clean = normalizeWord(word);
    if (!clean) {
      return { clean: '', isValid: false, isDuplicate: false, isTopic: false, morph: null, metrics: null };
    }
    const isDuplicate = state.recentWords.includes(clean);
    const morph = window.LexRaidBalance?.analyzeMorphology?.(clean) || null;
    const exactTopic = isTopicWord(clean);
    const rootTopic = Boolean(!exactTopic && morph?.derived && morph.rootCandidate && isTopicWord(morph.rootCandidate));
    const isTopic = exactTopic || rootTopic;
    const isValid = !isDuplicate && (isTopic || isValidWord(clean));
    const nextCombo = (state.combo || 0) + 1;
    const metrics = isValid && window.LexRaidBalance?.calculateAttackMetrics
      ? window.LexRaidBalance.calculateAttackMetrics(clean.length, nextCombo, isTopic)
      : null;
    return { clean, isValid, isDuplicate, isTopic, morph, metrics };
  }

  function scheduleLiveMeaningLookup(cleanWord, metaEl) {
    if (!cleanWord || !window.appApi?.lookupWordMeaning) return;
    if (liveMeaningLookupState.cache.has(cleanWord)) return;
    if (liveMeaningLookupState.timer) clearTimeout(liveMeaningLookupState.timer);
    const seq = ++liveMeaningLookupState.seq;
    liveMeaningLookupState.timer = setTimeout(async () => {
      const res = await window.appApi.lookupWordMeaning(cleanWord);
      if (res) {
        liveMeaningLookupState.cache.set(cleanWord, res);
      }
      if (seq === liveMeaningLookupState.seq && normalizeWord(state.currentWord) === cleanWord && metaEl && res?.formattedMeaning) {
        renderWord();
      }
    }, 180);
  }

  function renderWord(){
    state.currentWord = state.selected.map((tile)=>String(tile.value || state.board[tile.row]?.[tile.col] || '')).join('');
    const dockEl = document.getElementById('attackDock') || document.querySelector('.attack-dock');
    const wordEl = document.getElementById('currentWordValue') || document.querySelector('.attack-dock__word');
    const metaEl = document.getElementById('currentWordMeta') || document.querySelector('.attack-dock__meta');
    const pillEl = document.getElementById('wordStatusPill');
    const submitBtn = document.getElementById('submitWordBtn');

    const evalState = evaluateLiveWordState(state.currentWord);
    const tierCode = evalState.metrics?.powerTier?.code || 'NORMAL';

    if (dockEl) {
      dockEl.classList.toggle('is-valid-word', evalState.isValid);
      dockEl.classList.toggle('is-duplicate-word', evalState.isDuplicate);
      dockEl.classList.toggle('is-tier-strong', evalState.isValid && tierCode === 'STRONG');
      dockEl.classList.toggle('is-tier-super', evalState.isValid && tierCode === 'SUPER');
      dockEl.classList.toggle('is-tier-legendary', evalState.isValid && tierCode === 'LEGENDARY');
    }
    if (submitBtn) {
      submitBtn.classList.toggle('is-ready', evalState.isValid && !state.isSubmitting && !state.finished);
    }

    if (wordEl) {
      if (!evalState.clean) {
        wordEl.innerHTML = '<span class="attack-dock__placeholder">Bấm ô chữ hoặc gõ A–Z...</span>';
      } else {
        const chars = evalState.clean.split('');
        wordEl.innerHTML = chars
          .map((ch, idx) => `<span class="word-rune-chip${idx === chars.length - 1 ? ' is-newest' : ''}">${window.appApi.escapeHtml(ch)}</span>`)
          .join('');
      }
    }

    if (pillEl) {
      if (!evalState.clean) {
        pillEl.hidden = true;
      } else if (evalState.isDuplicate) {
        pillEl.hidden = false;
        pillEl.className = 'word-status-pill is-warn';
        pillEl.textContent = '⚠ ĐÃ DÙNG';
      } else if (evalState.isValid) {
        pillEl.hidden = false;
        const tierClass = tierCode === 'LEGENDARY'
          ? 'is-tier-legendary'
          : (tierCode === 'SUPER' ? 'is-tier-super' : (tierCode === 'STRONG' ? 'is-tier-strong' : ''));
        pillEl.className = `word-status-pill ${tierClass}`.trim();
        const formNote = evalState.morph?.derived && evalState.morph.vietnameseTag
          ? ` · ${evalState.morph.vietnameseTag}`
          : '';
        const badgePrefix = evalState.isTopic ? '★ CHỦ ĐỀ +30%' : `✓ ${evalState.metrics?.powerTier?.label || 'HỢP LỆ'}`;
        pillEl.textContent = `${badgePrefix}${formNote}`;
      } else {
        pillEl.hidden = false;
        pillEl.className = 'word-status-pill is-forming';
        pillEl.textContent = `${evalState.clean.length} KÝ TỰ`;
      }
    }

    if (metaEl) {
      if (!evalState.clean) {
        metaEl.textContent = '0 DMG · chọn chữ';
      } else if (evalState.isDuplicate) {
        metaEl.textContent = `Từ "${evalState.clean}" đã dùng trong trận này — hãy ghép từ khác để tiếp tục tấn công.`;
      } else if (evalState.isValid && evalState.metrics) {
        const localMeta = findVocabMetadata(evalState.clean);
        const dmgText = `⚡ ~${evalState.metrics.totalDamage} DMG${evalState.metrics.lengthBonus > 0 ? ` (+${evalState.metrics.lengthBonus} từ dài)` : ''} · +${evalState.metrics.manaGain} MP`;
        const meaningSnippet = localMeta?.meaningVi
          ? ` · Nghĩa: ${localMeta.meaningVi}`
          : ' · Sẵn sàng tấn công!';
        metaEl.textContent = `${dmgText}${meaningSnippet}`;
        if (!localMeta?.meaningVi || !liveMeaningLookupState.cache.has(evalState.clean)) {
          scheduleLiveMeaningLookup(evalState.clean, metaEl);
        }
      } else {
        metaEl.textContent = evalState.clean.length < 2
          ? 'Tiếp tục chọn thêm chữ cái để tạo thành từ tiếng Anh có nghĩa...'
          : `Đang ghép "${evalState.clean}" (${evalState.clean.length} chữ) · Chưa khớp từ tiếng Anh hợp lệ.`;
      }
    }

    // Sync valid-chain glow on currently selected tiles on the board
    const boardEl = document.getElementById('boardGrid');
    if (boardEl) {
      boardEl.querySelectorAll('.board-tile.is-selected').forEach((btn) => {
        btn.classList.toggle('is-valid-chain', evalState.isValid);
      });
    }
  }

  function renderTileLetter(letter){
    const value = String(letter || '').toUpperCase();
    const klass = value === 'I' ? 'is-i' : (value === 'L' ? 'is-l' : '');
    return `<span class="board-tile__letter ${klass}">${value || '&nbsp;'}</span>`;
  }

  function formatTileAriaLabel(letter, row, col, orderNum = 0){
    const ch = String(letter || '').toUpperCase() || 'trống';
    const pos = `hàng ${row + 1} cột ${col + 1}`;
    return orderNum > 0
      ? `Chữ ${ch}, ${pos}, đã chọn thứ tự ${orderNum}`
      : `Chữ ${ch}, ${pos}, chưa chọn`;
  }

  function buildBoardMarkup(){
    return state.board.flatMap((row, rowIndex)=>row.map((ch, colIndex)=>`
      <button class="board-tile" data-key="${boardKey(rowIndex, colIndex)}" data-row="${rowIndex}" data-col="${colIndex}" data-letter="${ch}" type="button" aria-pressed="false" aria-label="${formatTileAriaLabel(ch, rowIndex, colIndex, 0)}">${renderTileLetter(ch)}</button>`)).join('');
  }

  function syncBoardTiles(changedKeys = null){
    const el = document.getElementById('boardGrid');
    if (!el) return;
    el.querySelectorAll('.board-tile').forEach((button)=>{
      const row = Number(button.dataset.row);
      const col = Number(button.dataset.col);
      const key = button.dataset.key || boardKey(row, col);
      if (changedKeys && !changedKeys.has(key)) return;
      const letter = state.board[row]?.[col] || '';
      button.dataset.letter = letter;
      button.innerHTML = renderTileLetter(letter);
      button.setAttribute('aria-label', formatTileAriaLabel(letter, row, col, 0));
    });
  }

  function triggerBoardWaveAnimation(){
    const el = document.getElementById('boardGrid');
    if (!el) return;
    el.querySelectorAll('.board-tile').forEach((button) => {
      const r = Number(button.dataset.row || 0);
      const c = Number(button.dataset.col || 0);
      button.classList.remove('is-consuming', 'is-spawning', 'is-wave-spawning');
      button.style.setProperty('--wave-stagger', String(r + c));
      void button.offsetWidth;
      button.classList.add('is-wave-spawning');
    });
    setTimeout(() => {
      el.querySelectorAll('.board-tile.is-wave-spawning').forEach((b) => b.classList.remove('is-wave-spawning'));
    }, 800);
  }

  function animateBoardTileTransition(consumedTiles = [], nextBoard = null, isFullReset = false) {
    const el = document.getElementById('boardGrid');
    const reduced = Boolean(window.LexSeason?.isReducedMotion?.());
    const applyNextBoardNow = () => {
      if (Array.isArray(nextBoard) && nextBoard.length) {
        applyBoardFromPayload(nextBoard);
        if (state.runtime) state.runtime.board = state.board;
      }
      const rows = state.board.length || state.stage?.boardRows || 5;
      const cols = (state.board[0]?.length) || state.stage?.boardCols || 7;
      if (el) {
        el.style.setProperty('--board-cols', cols);
        el.style.gridTemplateColumns = `repeat(${cols}, var(--tile-size, minmax(0, 1fr)))`;
      }
      if (!el || isFullReset || el.children.length !== rows * cols) {
        renderBoard(true);
        if (!reduced) triggerBoardWaveAnimation();
        return;
      }
      const replacedOrderMap = new Map();
      consumedTiles.forEach((tile, idx) => replacedOrderMap.set(boardKey(tile.row, tile.col), idx));
      el.querySelectorAll('.board-tile').forEach((button) => {
        const r = Number(button.dataset.row);
        const c = Number(button.dataset.col);
        const key = button.dataset.key || boardKey(r, c);
        const newLetter = String(state.board[r]?.[c] || '').toUpperCase();
        const oldLetter = String(button.dataset.letter || '').toUpperCase();
        const isReplaced = replacedOrderMap.has(key) || newLetter !== oldLetter;
        button.classList.remove('is-selected', 'is-valid-chain', 'is-invalid', 'is-consuming', 'is-spawning');
        const oldOrder = button.querySelector('.board-tile__order');
        if (oldOrder) oldOrder.remove();
        if (isReplaced) {
          button.dataset.letter = newLetter;
          button.innerHTML = renderTileLetter(newLetter);
          if (!reduced) {
            const stagger = replacedOrderMap.has(key) ? replacedOrderMap.get(key) : 0;
            button.style.setProperty('--tile-stagger', String(stagger));
            void button.offsetWidth;
            button.classList.add('is-spawning');
          }
        }
      });
      renderWord();
      if (!reduced) {
        setTimeout(() => {
          el.querySelectorAll('.board-tile.is-spawning').forEach((b) => b.classList.remove('is-spawning'));
        }, 720);
      }
    };

    if (!el || reduced || !consumedTiles.length) {
      applyNextBoardNow();
      return Promise.resolve();
    }

    // Stage 1: Ignite & Dissolve ONLY the consumed tiles in exact spelling order
    consumedTiles.forEach((tile, idx) => {
      const btn = el.querySelector(`.board-tile[data-key="${boardKey(tile.row, tile.col)}"]`);
      if (btn) {
        btn.classList.remove('is-spawning', 'is-wave-spawning');
        btn.style.setProperty('--tile-stagger', String(idx));
        btn.classList.add('is-consuming');
      }
    });

    const consumeDuration = Math.min(340, 220 + consumedTiles.length * 22);
    return new Promise((resolve) => {
      setTimeout(() => {
        applyNextBoardNow();
        resolve();
      }, consumeDuration);
    });
  }

  function updateBoardSelection(invalidKeys = []){
    const el = document.getElementById('boardGrid');
    if (!el) return;
    const orderByKey = new Map();
    state.selected.forEach((tile, idx) => orderByKey.set(boardKey(tile.row, tile.col), idx + 1));
    const invalid = new Set(invalidKeys);
    const evalState = evaluateLiveWordState(state.selected.map((t) => t.value || state.board[t.row]?.[t.col] || '').join(''));
    el.querySelectorAll('.board-tile').forEach((button)=>{
      const r = Number(button.dataset.row);
      const c = Number(button.dataset.col);
      const key = button.dataset.key || boardKey(r, c);
      const orderNum = orderByKey.get(key) || 0;
      const isSel = Boolean(orderNum);
      button.classList.toggle('is-selected', isSel);
      button.classList.toggle('is-valid-chain', isSel && evalState.isValid);
      button.classList.toggle('is-invalid', invalid.has(key));
      button.setAttribute('aria-pressed', String(isSel));
      button.setAttribute('aria-label', formatTileAriaLabel(button.dataset.letter, r, c, orderNum));
      let badge = button.querySelector('.board-tile__order');
      if (isSel) {
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'board-tile__order';
          button.appendChild(badge);
        }
        badge.textContent = String(orderNum);
      } else if (badge) {
        badge.remove();
      }
    });
  }

  function renderBoard(force = false, invalidKeys = []){
    const rows = state.board.length || state.stage?.boardRows || 5;
    const cols = (state.board[0]?.length) || state.stage?.boardCols || 7;
    const el = document.getElementById('boardGrid');
    if (!el) return;
    el.style.setProperty('--board-cols', cols);
    el.style.gridTemplateColumns = `repeat(${cols}, var(--tile-size, minmax(0, 1fr)))`;
    const expectedCount = rows * cols;
    if (force || el.children.length !== expectedCount) {
      el.innerHTML = buildBoardMarkup();
    }
    syncBoardTiles();
    updateBoardSelection(invalidKeys);
    renderWord();
    initBoardInteractions();
  }

  function clearPendingReset(){
    if (state.invalidResetTimer) {
      clearTimeout(state.invalidResetTimer);
      state.invalidResetTimer = null;
    }
  }

  function resetSelection(message, tone = 'danger'){
    if (state.finished || state.transitioning) return;
    clearPendingReset();
    state.selected = [];
    state.dragging = false;
    state.lastHoveredKey = '';
    renderBoard(false);
    if (message) renderStatus(message, tone);
  }

  function flashInvalidSelection(invalidKeys, message){
    clearPendingReset();
    state.dragging = false;
    state.lastHoveredKey = '';
    renderBoard(false, invalidKeys);
    if (message) renderStatus(message, 'danger');
    state.invalidResetTimer = setTimeout(()=>{
      state.selected = [];
      renderBoard(false);
      state.invalidResetTimer = null;
    }, 180);
  }

  function addTileToPath(row, col){
    if (state.finished || state.transitioning) return;
    clearPendingReset();
    const index = state.selected.findIndex((tile)=>tile.row === row && tile.col === col);
    if (index > -1) {
      if (index === state.selected.length - 1) {
        state.selected.pop();
        renderWord();
        updateBoardSelection();
      }
      return;
    }
    state.selected.push({ row, col, value: String(state.board[row]?.[col] || '').toUpperCase() });
    renderWord();
    updateBoardSelection();
  }

  function initBoardInteractions(){
    const el = document.getElementById('boardGrid');
    if (!el || el.dataset.bound === 'true') return;
    el.dataset.bound = 'true';

    el.addEventListener('click', (event)=>{
      const button = event.target.closest('.board-tile');
      if (!button) return;
      addTileToPath(Number(button.dataset.row), Number(button.dataset.col));
    });

    el.addEventListener('pointercancel', () => {
      state.dragging = false;
      state.lastHoveredKey = '';
    });

    el.addEventListener('keydown', (event) => {
      const button = event.target.closest('.board-tile');
      if (!button) return;
      const r = Number(button.dataset.row);
      const c = Number(button.dataset.col);
      const rows = state.board.length || 5;
      const cols = state.board[0]?.length || 7;
      let nr = r;
      let nc = c;
      if (event.key === 'ArrowRight') nc = (c + 1) % cols;
      else if (event.key === 'ArrowLeft') nc = (c - 1 + cols) % cols;
      else if (event.key === 'ArrowDown') nr = (r + 1) % rows;
      else if (event.key === 'ArrowUp') nr = (r - 1 + rows) % rows;
      else return;
      event.preventDefault();
      el.querySelector(`.board-tile[data-row="${nr}"][data-col="${nc}"]`)?.focus();
    });
  }

  function refillSelected(){
    state.selected.forEach((tile)=>{ state.board[tile.row][tile.col] = randomLetter(); });
    // Guarantee active core word remains formable on the board
    const core = getActiveCoreWord();
    if (core) {
      const flat = [];
      state.board.forEach((row, r) => row.forEach((ch, c) => flat.push({ r, c, ch: String(ch || '').toUpperCase() })));
      const available = {};
      flat.forEach((cell) => { available[cell.ch] = (available[cell.ch] || 0) + 1; });
      const needed = {};
      for (const ch of core) needed[ch] = (needed[ch] || 0) + 1;
      const missing = [];
      Object.keys(needed).forEach((ch) => {
        const diff = needed[ch] - (available[ch] || 0);
        for (let i = 0; i < diff; i += 1) missing.push(ch);
      });
      if (missing.length && state.selected.length) {
        for (let i = 0; i < Math.min(missing.length, state.selected.length); i += 1) {
          const slot = state.selected[i];
          if (state.board[slot.row]) state.board[slot.row][slot.col] = missing[i];
        }
      }
    }
  }

  function nextReveal(){
    const word = getActiveCoreWord();
    for(let index = 0; index < word.length; index += 1){
      if(!state.revealedIndexes.includes(index)){
        state.revealedIndexes.push(index);
        break;
      }
    }
  }

  function pauseTimer(paused){
    state.timerPaused = Boolean(paused);
    if (state.timerPaused) {
      clearInterval(state.timer);
      state.timer = null;
      return;
    }
    if (!state.finished && !state.transitioning) {
      tickTimer(false);
    }
  }

  function tickTimer(resetDuration = true){
    clearInterval(state.timer);
    state.timer = null;
    if (state.finished || state.transitioning || state.timerPaused) return;
    const rules = getEffectiveChapterRules();
    const timerEl = document.getElementById('timerValue');
    const timerHud = document.getElementById('timerHudValue');
    if (rules.timeSec <= 0) {
      state.timeLeft = 0;
      if (timerEl) timerEl.textContent = '∞';
      if (timerHud) timerHud.textContent = '∞';
      return;
    }
    if (resetDuration || !Number.isFinite(state.timeLeft) || state.timeLeft <= 0) {
      state.timeLeft = rules.timeSec;
    }
    const formatSecs = (s) => `00:${String(Math.max(0, s)).padStart(2, '0')}`;
    if (timerEl) timerEl.textContent = formatSecs(state.timeLeft);
    if (timerHud) timerHud.textContent = formatSecs(state.timeLeft);
    state.timer = setInterval(()=>{
      if (state.timerPaused || state.transitioning || state.finished) return;
      state.timeLeft -= 1;
      const formatted = formatSecs(state.timeLeft);
      if (timerEl) timerEl.textContent = formatted;
      if (timerHud) timerHud.textContent = formatted;
      if(state.timeLeft <= 0){
        clearInterval(state.timer);
        bossTurn('Hết thời gian, boss phản công.', 'TIMEOUT');
      }
    }, 1000);
  }

  function checkAndTriggerBossPhase2(){
    if (state.raidSessionId || state.bossPhase >= 2 || state.bossHp <= 0) return false;
    const wave = getCurrentWaveEntry();
    const halfHp = Math.floor(Math.max(1, state.bossMaxHp) * 0.5);
    const eligible = state.bossRarity === 'CHAPTER_BOSS' || state.bossRarity === 'GUARDIAN' || (wave && wave.traitsActive);
    if (eligible && state.bossHp <= halfHp) {
      state.bossPhase = 2;
      state.bossShield = Math.min(state.bossMaxShield + 15, state.bossShield + 12);
      state.rage = Math.min(999, state.rage + 4);
      renderStatus(`${themeLabel[state.bossTheme] || 'Boss'} bước vào Phase 2! (+12 Shield)`, 'warning');
      return true;
    }
    return false;
  }

  function applyServerCombatState(res){
    if (!res) return;
    const prevWave = Number(state.waveIndex || 1);
    if (typeof res.comboAfter === 'number') state.combo = Math.max(1, res.comboAfter);
    if (typeof res.rageValue === 'number') state.rage = res.rageValue;
    if (typeof res.bossShieldRemaining === 'number') state.bossShield = res.bossShieldRemaining;
    if (typeof res.bossHpRemaining === 'number') state.bossHp = res.bossHpRemaining;
    if (typeof res.playerHp === 'number') state.playerHp = res.playerHp;
    if (typeof res.playerMaxHp === 'number') state.playerMaxHp = res.playerMaxHp;
    if (typeof res.manaAfter === 'number') state.previewMana = Math.min(state.maxPreviewMana, res.manaAfter);
    if (typeof res.currentRound === 'number') state.turn = res.currentRound;
    if (typeof res.maxTurns === 'number' && res.maxTurns > 0) state.maxTurns = res.maxTurns;
    if (typeof res.totalWaves === 'number' && res.totalWaves > 0) state.totalWaves = res.totalWaves;
    if (typeof res.waveIndex === 'number' && res.waveIndex > 0) state.waveIndex = res.waveIndex;
    if (res.skillCooldowns && typeof res.skillCooldowns === 'object') {
      state.skillCooldowns = { ...res.skillCooldowns };
    }
    if (res.session && typeof res.session.totalScore === 'number') {
      state.score = res.session.totalScore;
    } else if (typeof res.scoreGain === 'number' && !res.replayed) {
      state.score += res.scoreGain;
    }
    if (res.defeatedBy) state.defeatedBy = res.defeatedBy;

    // V1 Feature C: Synchronize server-authoritative Boss Mechanic state (display-only on FE)
    const mechSource = (res.bossMechanicCode !== undefined || res.bossMechanicState !== undefined) ? res : (res.session || {});
    state.bossMechanicCode = mechSource.bossMechanicCode || null;
    state.bossMechanicName = mechSource.bossMechanicName || null;
    state.bossMechanicState = mechSource.bossMechanicState || null;
    state.bossMechanicHint = mechSource.bossMechanicHint || null;
    state.lastBossMechanicEvent = res.bossMechanicEvent || null;

    const waveAdvanced = Boolean(res.waveAdvanced) || Number(state.waveIndex || 1) > prevWave;
    if (waveAdvanced || res.currentEnemyCode || res.currentEnemyName) {
      applyServerEnemyMetadata(state.waveIndex, res.currentEnemyCode, res.currentEnemyName);
    }
    if (waveAdvanced) {
      state.bossMaxHp = Math.max(Number(state.bossMaxHp || 100), Number(state.bossHp || 100));
      state.bossMaxShield = Math.max(Number(state.bossMaxShield || 0), Number(state.bossShield || 0));
    }
    return waveAdvanced;
  }

  async function bossTurn(message, reason = 'TIMEOUT'){
    if (state.finished) return;

    // P8 Authoritative Server End-Turn (with retry-reused actionId)
    if (state.raidSessionId && window.appApi?.endRaidTurn) {
      if (state.isSubmitting || state.transitioning) return;
      state.isSubmitting = true;
      setActionButtonsBusy(true);
      clearInterval(state.timer);
      const turnReason = reason === 'PASS' ? 'PASS' : 'TIMEOUT';
      const signature = `${state.raidSessionId}|${state.turn}|${turnReason}`;
      const actionId = getOrCreateActionId('endTurn', signature);
      try {
        const res = await window.appApi.endRaidTurn(state.raidSessionId, {
          reason: turnReason,
          actionId
        });
        clearPendingAction('endTurn');
        applyServerCombatState(res);
        const counterMsg = formatBossCounterText(res);
        const replayTag = res?.replayed ? ' · Đã đồng bộ lại lượt trước' : '';
        if (Number(res?.bossDamageToPlayer || 0) > 0) {
          syncRendererState({ playBossTurn: true, bossDamage: Number(res.bossDamageToPlayer) });
          setHeroMode('guard', 600);
          playFrameMonster(state.bossTheme, 'attack', 750);
        }
        fillBars();
        renderObjectives();
        if (typeof renderSkillBar === 'function') renderSkillBar();
        renderStatus(`${counterMsg || message}${replayTag}`, Number(res?.bossDamageToPlayer || 0) > 0 ? 'danger' : 'warning');

        if (res?.raidStatus === 'LOST' || state.playerHp <= 0) {
          finishBattle(false, res?.session || null, res?.defeatedBy || (state.playerHp <= 0 ? 'PLAYER_HP_ZERO' : 'TURN_LIMIT_EXCEEDED'));
          return;
        }
        resetSelection();
        tickTimer(true);
      } catch (err) {
        renderStatus({
          text: err?.message || 'Lỗi kết nối khi kết thúc lượt (actionId được giữ nguyên để thử lại an toàn).',
          tone: 'danger',
          badge: 'NETWORK',
          retryAction: () => bossTurn(message, turnReason)
        });
      } finally {
        state.isSubmitting = false;
        setActionButtonsBusy(false);
        if (typeof renderSkillBar === 'function') renderSkillBar();
      }
      return;
    }

    state.turn += 1;
    state.waveTurn += 1;
    const wave = getCurrentWaveEntry();
    const rules = getEffectiveChapterRules();

    // Burn status damage ticks cleanly in Preview Mode
    let extraNote = '';
    if (!state.raidSessionId && state.bossStatuses?.burn > 0) {
      const burnDmg = 7;
      state.bossHp = Math.max(1, state.bossHp - burnDmg);
      state.bossStatuses.burn -= 1;
      extraNote += ` (Thiêu đốt -${burnDmg} HP)`;
    }

    // Stun skips enemy counter-attack turn
    if (!state.raidSessionId && state.bossStatuses?.stun > 0) {
      state.bossStatuses.stun -= 1;
      if (state.bossStatuses.frost > 0) state.bossStatuses.frost -= 1;
      fillBars();
      renderObjectives();
      renderStatus(`Boss bị Choáng, bỏ qua lượt phản công!${extraNote}`, 'success');
      resetSelection();
      tickTimer(true);
      return;
    }

    state.rage = Math.min(999, state.rage + 3);
    let bossDmg = state.raidSessionId
      ? 8
      : Math.max(4, Math.round(rules.bossAtkBase * (wave?.atkScale || 1)));
    let finalMessage = message;

    if (!state.raidSessionId && wave?.traitsActive && window.LexRaidEncounters) {
      const trait = window.LexRaidEncounters.getMonsterTrait(state.bossTheme);
      if (trait && typeof trait.onBossTurn === 'function') {
        const traitFx = trait.onBossTurn({
          waveTurn: state.waveTurn,
          phase: state.bossPhase,
          hasBurn: Boolean(state.bossStatuses?.burn > 0)
        });
        if (traitFx) {
          if (traitFx.addShield) state.bossShield = Math.min(state.bossMaxShield + 20, state.bossShield + traitFx.addShield);
          if (traitFx.healHp && state.bossHp > 0) state.bossHp = Math.min(state.bossMaxHp, state.bossHp + traitFx.healHp);
          if (traitFx.addRage) state.rage = Math.min(999, state.rage + traitFx.addRage);
          if (traitFx.dmgMultiplier) bossDmg = Math.max(4, Math.round(bossDmg * traitFx.dmgMultiplier));
          if (traitFx.note) extraNote += ` · ${traitFx.note}`;
        }
      }
    }

    if (!state.raidSessionId && state.bossStatuses?.frost > 0) {
      bossDmg = Math.max(2, Math.round(bossDmg * 0.7));
      state.bossStatuses.frost -= 1;
      extraNote += ' · Băng giá giảm 30% sát thương địch';
    }

    if (!state.raidSessionId && state.royalGuardActive) {
      const pct = Math.min(90, Math.max(0, Number(state.royalGuardMitigationPct || 75)));
      const rawBossDmg = bossDmg;
      bossDmg = Math.max(1, Math.round(bossDmg * (1 - pct / 100)));
      const reflect = Math.max(0, Number(state.royalGuardReflect || 6));
      state.royalGuardActive = false;
      state.royalGuardMitigationPct = 0;
      state.royalGuardReflect = 0;
      if (reflect > 0) {
        if (state.bossShield > 0) {
          const spill = Math.max(0, reflect - state.bossShield);
          state.bossShield = Math.max(0, state.bossShield - reflect);
          state.bossHp = Math.max(1, state.bossHp - spill);
        } else {
          state.bossHp = Math.max(1, state.bossHp - reflect);
        }
      }
      finalMessage = `${message} Royal Guard chặn đòn (-${bossDmg} HP thay vì -${rawBossDmg}${reflect ? `, phản ${reflect} băng` : ''}).`;
    }
    state.playerHp = Math.max(0, state.playerHp - bossDmg);
    syncRendererState({ playBossTurn: true, bossDamage: bossDmg });
    setHeroMode('guard', 600);
    playFrameMonster(state.bossTheme, 'attack', 750);
    fillBars();
    renderObjectives();
    renderStatus(`${finalMessage}${extraNote}`);
    if (typeof renderSkillBar === 'function') renderSkillBar();
    const maxTurns = state.playMode === 'practice' ? 99 : Math.max(Number(state.stage?.turnLimit || 5), 10);
    if(state.playerHp <= 0 || state.turn > maxTurns){
      finishBattle(false);
      return;
    }
    resetSelection();
    tickTimer(true);
    syncSession();
  }

  function renderBattleResultOverlay(stateType, data, win){
    const star1 = document.getElementById('finishStar1');
    const star2 = document.getElementById('finishStar2');
    const star3 = document.getElementById('finishStar3');
    const xpEl = document.getElementById('finishXpVal');
    const coinsEl = document.getElementById('finishCoinsVal');
    const scoreEl = document.getElementById('finishScoreVal');
    const levelUpBanner = document.getElementById('finishLevelUpBanner');
    const finishText = document.getElementById('finishText');
    const retrySyncBtn = document.getElementById('finishRetrySyncBtn');
    const unlockPanel = document.getElementById('finishUnlockPanel');
    const replayBtn = document.getElementById('finishReplayBtn');

    if (retrySyncBtn) retrySyncBtn.hidden = stateType !== 'ERROR';
    if (replayBtn) {
      replayBtn.href = `/app/minigame?stageId=${encodeURIComponent(state.stage?.stageId || stageId)}&mode=${encodeURIComponent(state.playMode)}`;
    }
    const resolvedScore = Number(data?.totalScore ?? state.score ?? 0);
    if(scoreEl) scoreEl.textContent = resolvedScore.toLocaleString('vi-VN');
    const defeatNote = !win && state.defeatedBy ? ` · Lý do: ${formatDefeatReason(state.defeatedBy)}` : '';

    if(stateType === 'PENDING'){
      if(star1) star1.className = 'pixel-star';
      if(star2) star2.className = 'pixel-star';
      if(star3) star3.className = 'pixel-star';
      if(xpEl) xpEl.innerHTML = '<span class="small-muted" style="font-size:0.85rem"><i class="bi bi-hourglass-split"></i> Đang xác nhận...</span>';
      if(coinsEl) coinsEl.innerHTML = '<span class="small-muted" style="font-size:0.85rem"><i class="bi bi-hourglass-split"></i> Đang xác nhận...</span>';
      if(levelUpBanner) levelUpBanner.style.display = 'none';
      if(unlockPanel) unlockPanel.style.display = 'none';
      if(finishText) finishText.textContent = `Score ${resolvedScore} · Topic words ${state.topicCount} · Core guesses ${state.coreGuess}${defeatNote} (Đang xác nhận kết quả với SQL Server...)`;
    } else if(stateType === 'CONFIRMED'){
      const stars = Number(data?.starsEarned ?? (win ? 3 : 0));
      if(star1) star1.className = `pixel-star ${stars >= 1 ? 'is-active' : ''}`;
      if(star2) star2.className = `pixel-star ${stars >= 2 ? 'is-active' : ''}`;
      if(star3) star3.className = `pixel-star ${stars >= 3 ? 'is-active' : ''}`;

      const xpEarned = Number(data?.xpEarned || 0);
      const coinsEarned = Number(data?.coinsEarned || 0);
      const isPrac = String(data?.playMode || state.playMode).toUpperCase() === 'PRACTICE';
      if(xpEl) xpEl.textContent = isPrac ? '0 XP (Practice)' : `+${xpEarned.toLocaleString('vi-VN')} XP`;
      if(coinsEl) coinsEl.textContent = isPrac ? '0 Gold (Practice)' : `+${coinsEarned.toLocaleString('vi-VN')} Gold`;

      if(levelUpBanner){
        if(data?.levelUpOccurred){
          levelUpBanner.style.display = 'flex';
          const sub = document.getElementById('finishLevelUpSub');
          if(sub) sub.textContent = `Bạn đã thăng cấp lên Level ${data.userLevelCurrent || ''}!`;
        } else {
          levelUpBanner.style.display = 'none';
        }
      }
      if (unlockPanel) {
        const ms = Array.isArray(data?.grantedMilestones) ? data.grantedMilestones : [];
        if (ms.length) {
          unlockPanel.style.display = 'grid';
          unlockPanel.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <strong><i class="bi bi-stars text-warning"></i> Cột Mốc Mở Khóa Mới (SQL Server)</strong>
              <span class="small-muted">Đã lưu vĩnh viễn</span>
            </div>
            <div class="review-prompt-list">
              ${ms.map((label) => `<div class="finish-unlock-chip">
                <i class="bi bi-gem text-warning fs-4" aria-hidden="true"></i>
                <div style="display:grid">
                  <strong>${window.appApi.escapeHtml(label)}</strong>
                  <span class="small-muted">Đã đồng bộ vào Sảnh Anh Hùng</span>
                </div>
              </div>`).join('')}
            </div>`;
        } else {
          unlockPanel.style.display = 'none';
        }
      }
      if(finishText) finishText.textContent = `Score ${resolvedScore} · Topic words ${state.topicCount} · Core guesses ${state.coreGuess} · Wave ${state.waveIndex}/${state.totalWaves}${defeatNote}`;
    } else if(stateType === 'ERROR'){
      if(star1) star1.className = 'pixel-star';
      if(star2) star2.className = 'pixel-star';
      if(star3) star3.className = 'pixel-star';
      if(xpEl) xpEl.innerHTML = '<span class="text-danger small-muted" style="font-size:0.8rem"><i class="bi bi-exclamation-triangle"></i> Chưa lưu (Lỗi mạng)</span>';
      if(coinsEl) coinsEl.innerHTML = '<span class="text-danger small-muted" style="font-size:0.8rem"><i class="bi bi-exclamation-triangle"></i> Chưa lưu (Lỗi mạng)</span>';
      if(levelUpBanner) levelUpBanner.style.display = 'none';
      if(unlockPanel) unlockPanel.style.display = 'none';
      if(finishText) finishText.textContent = `Không thể kết nối máy chủ để ghi nhận phần thưởng. Điểm lượt chơi: ${resolvedScore}. Bấm "Thử xác nhận lại" bên dưới khi mạng ổn định.`;
    } else if(stateType === 'PREVIEW'){
      const stars = win ? 3 : 1;
      if(star1) star1.className = `pixel-star ${stars >= 1 ? 'is-active' : ''}`;
      if(star2) star2.className = `pixel-star ${stars >= 2 ? 'is-active' : ''}`;
      if(star3) star3.className = `pixel-star ${stars >= 3 ? 'is-active' : ''}`;
      if(xpEl) xpEl.innerHTML = `<span class="small-muted" style="font-size:0.85rem">Demo Progression · ${state.playMode === 'practice' ? 'Practice' : 'Campaign'}</span>`;
      if(coinsEl) coinsEl.innerHTML = '<span class="small-muted" style="font-size:0.85rem">Chưa đồng bộ SQL Server</span>';
      if(levelUpBanner) levelUpBanner.style.display = 'none';
      if(finishText) finishText.textContent = `Score ${resolvedScore} · Quái vật: ${themeLabel[state.bossTheme] || 'Boss'} · Topic: ${state.topicCount} từ (Demo Progression)`;

      if (unlockPanel) {
        const rewards = Array.isArray(state.grantedRewards) ? state.grantedRewards : [];
        if (rewards.length) {
          unlockPanel.style.display = 'grid';
          unlockPanel.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <strong><i class="bi bi-stars text-warning"></i> Phần Thưởng Mở Khóa Mới (Demo)</strong>
              <span class="small-muted">Có hiệu lực ngay trong trình duyệt</span>
            </div>
            <div class="review-prompt-list">
              ${rewards.map((rw) => `<div class="finish-unlock-chip">
                ${rw.icon ? `<img src="${rw.icon}" alt="">` : '<i class="bi bi-gem text-warning fs-4"></i>'}
                <div style="display:grid">
                  <strong>${window.appApi.escapeHtml(rw.label)}</strong>
                  <span class="small-muted">${rw.rarity ? `Độ hiếm: ${rw.rarity}` : 'Skill Point nâng cấp cây kỹ năng'}</span>
                </div>
              </div>`).join('')}
            </div>`;
        } else {
          unlockPanel.style.display = 'none';
        }
      }
    }

    const reviewPanel = document.getElementById('finishReviewPanel');
    if (reviewPanel && (stateType === 'CONFIRMED' || stateType === 'PREVIEW' || stateType === 'ERROR')) {
      const coreWord = getActiveCoreWord();
      const coreMask = getActiveCoreEntry()?.coreWordMask || state.runtime?.activeCoreWordMask || '';
      const coreDisplay = coreWord || coreMask || '(đang ẩn)';
      const coreMeta = coreWord ? findVocabMetadata(coreWord) : null;
      const coreDesc = coreMeta && (coreMeta.meaningVi || coreMeta.meaningEn)
        ? `${coreMeta.meaningVi || coreMeta.meaningEn}`
        : getActiveClueText();
      // Prioritize solved CORE words + Topic words for meaningful review
      const sortedDiscovered = [...state.discoveredWords].sort((a, b) => {
        const rank = (x) => (x.solvedAsCore ? 0 : (x.wordCategory === 'TOPIC' ? 1 : 2));
        return rank(a) - rank(b);
      });
      const prompts = sortedDiscovered.slice(0, 5);
      const promptHtml = prompts.length
        ? prompts.map((item) => {
            const desc = item.meaningText
              ? window.appApi.escapeHtml(item.meaningText)
              : 'Từ tiếng Anh hợp lệ — bấm Ôn Volcard để luyện sâu.';
            return `<div class="review-prompt-chip" style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <span><strong>${window.appApi.escapeHtml(item.word)}</strong> <span class="small-muted">(${item.wordCategory}${item.solvedAsCore ? ' · Đã giải' : ''})</span> · ${desc}</span>
              <button type="button" class="pixel-chip-btn review-tts-btn" data-tts-word="${window.appApi.escapeHtml(item.word)}" aria-label="Nghe phát âm ${window.appApi.escapeHtml(item.word)}" style="min-height:28px;padding:2px 8px"><i class="bi bi-volume-up-fill"></i></button>
            </div>`;
          }).join('')
        : `<div class="review-prompt-chip">Core Word hiện tại: <strong>${window.appApi.escapeHtml(coreDisplay)}</strong> — ${window.appApi.escapeHtml(coreDesc)}</div>`;
      const wrongSummary = state.wrongWords.length
        ? `<div class="small-muted">Cần ôn lại (${state.wrongWords.length}): <strong>${window.appApi.escapeHtml(state.wrongWords.slice(0, 5).join(', '))}</strong></div>`
        : '';
      reviewPanel.style.display = 'grid';
      reviewPanel.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
          <strong><i class="bi bi-journal-bookmark-fill"></i> Sổ Tay Từ Vựng Trận Đấu</strong>
          <span>Tìm thấy ${state.discoveredWords.length} từ (${state.topicCount} chủ đề · ${state.hintsUsedCount} gợi ý)</span>
        </div>
        <div class="small-muted">Từ khóa đang giải: <strong>${window.appApi.escapeHtml(coreDisplay)}</strong> · ${window.appApi.escapeHtml(coreDesc)}</div>
        ${wrongSummary}
        <div class="review-prompt-list">${promptHtml}</div>`;
      reviewPanel.querySelectorAll('.review-tts-btn').forEach((btn) => {
        btn.onclick = () => speakEnglishWord(btn.dataset.ttsWord);
      });
    } else if (reviewPanel && stateType === 'PENDING') {
      reviewPanel.style.display = 'none';
    }
  }

  async function finalizeServerOverlaySession(res, win, capturedEpoch, capturedUserId, capturedToken, finishedRaidId){
    const latestAuth = window.appApi.getAuth();
    const latestEpoch = window.appApi.getAuthEpoch?.() ?? 0;
    if (!latestAuth || latestEpoch !== capturedEpoch || Number(latestAuth.userId || 0) !== capturedUserId || (latestAuth.accessToken || null) !== capturedToken) {
      return;
    }
    renderBattleResultOverlay('CONFIRMED', res, win);
    if (res.userLevelCurrent) {
      latestAuth.levelCurrent = res.userLevelCurrent;
      latestAuth.xpTotal = res.userXpTotal;
      latestAuth.coins = res.userCoins;
      window.appApi.saveAuth(latestAuth);
      window.appApi.renderNavUser();
    }
    window.appApi.showXpRewardToast?.({
      sourceLabel: 'Lex Raid',
      eventKey: `raid-${finishedRaidId}`,
      xpEarned: res.xpEarned || 0,
      coinsEarned: res.coinsEarned || 0,
      levelUpOccurred: Boolean(res.levelUpOccurred),
      newLevel: res.userLevelCurrent,
      newXpTotal: res.userXpTotal
    });
    if (window.appApi.isBackendConnected?.() && window.RaidProgressionStore?.hydrateFromServerSnapshot) {
      try {
        const snap = await window.appApi.getProgression();
        if ((window.appApi.getAuthEpoch?.() ?? 0) === capturedEpoch) {
          window.RaidProgressionStore.hydrateFromServerSnapshot(snap);
        }
      } catch (_) {}
    }
  }

  function requestServerFinishConfirmation(win){
    const capturedEpoch = window.appApi.getAuthEpoch?.() ?? 0;
    const capturedUserId = Number(window.appApi.getAuth()?.userId || 0);
    const capturedToken = window.appApi.getAuth()?.accessToken || null;
    const finishedRaidId = state.raidSessionId;
    renderBattleResultOverlay('PENDING', null, win);
    window.appApi.finishRaidSession(finishedRaidId, {
      resultCode: win ? 'WON' : 'LOST',
      scoreTotal: state.score
    }).then(async (res) => {
      if (res) {
        await finalizeServerOverlaySession(res, win, capturedEpoch, capturedUserId, capturedToken, finishedRaidId);
      } else {
        renderBattleResultOverlay('ERROR', null, win);
      }
    }).catch(() => {
      if ((window.appApi.getAuthEpoch?.() ?? 0) === capturedEpoch) {
        renderBattleResultOverlay('ERROR', null, win);
      }
    });
  }

  function clearSkillTickTimers(){
    if (Array.isArray(state.skillTickTimers) && state.skillTickTimers.length) {
      state.skillTickTimers.forEach((id) => clearTimeout(id));
      state.skillTickTimers = [];
    }
  }

  function finishBattle(win, confirmedSession = null, defeatedBy = null){
    if (state.finished || (state.transitioning && !win && !confirmedSession)) return;
    state.finished = true;
    state.lastFinishWin = Boolean(win);
    if (defeatedBy) state.defeatedBy = defeatedBy;
    clearInterval(state.timer);
    clearSkillTickTimers();
    setActionButtonsBusy(false);
    if (typeof renderSkillBar === 'function') renderSkillBar();
    const overlayEl = document.getElementById('finishOverlay');
    overlayEl?.classList.add('is-open');
    document.getElementById('finishTitle').textContent = win ? 'Victory' : 'Battle ended';
    document.getElementById('finishHeading').textContent = win
      ? 'Boss Defeated!'
      : (state.defeatedBy === 'TURN_LIMIT_EXCEEDED' ? 'Hết Lượt Chiến Đấu' : 'Trận Đấu Kết Thúc');

    if(!state.raidSessionId){
      if (!state.completionRecorded && window.RaidProgressionStore?.recordBattleCompletion) {
        state.completionRecorded = true;
        const progRes = window.RaidProgressionStore.recordBattleCompletion({
          victory: Boolean(win),
          stageId: state.stage?.stageId || stageId,
          isPractice: state.playMode === 'practice',
          heroId: state.unitCode,
          score: state.score,
          validWords: state.discoveredWords.length,
          topicWords: state.topicCount,
          coreWords: state.coreGuess
        });
        state.grantedRewards = progRes?.grantedRewards || [];
      }
      renderBattleResultOverlay('PREVIEW', null, win);
      requestAnimationFrame(() => document.getElementById('finishReplayBtn')?.focus());
      return;
    }

    if (confirmedSession && (confirmedSession.status === 'WON' || confirmedSession.status === 'LOST')) {
      const capturedEpoch = window.appApi.getAuthEpoch?.() ?? 0;
      const capturedUserId = Number(window.appApi.getAuth()?.userId || 0);
      const capturedToken = window.appApi.getAuth()?.accessToken || null;
      finalizeServerOverlaySession(confirmedSession, win, capturedEpoch, capturedUserId, capturedToken, state.raidSessionId);
      requestAnimationFrame(() => document.getElementById('finishReplayBtn')?.focus());
      return;
    }

    requestServerFinishConfirmation(win);
    requestAnimationFrame(() => document.getElementById('finishReplayBtn')?.focus());
  }

  async function syncSession(){
    if(!state.raidSessionId) return;
    try{
      await window.appApi.syncRaidSession(state.raidSessionId, {
        currentRound: state.turn,
        bossHpRemaining: state.bossHp,
        bossShieldRemaining: state.bossShield,
        rageValue: state.rage,
        comboCount: state.combo,
        manaValue: 0,
        totalScore: state.score,
        boardJson: JSON.stringify(state.board),
        selectedPathJson: JSON.stringify(state.selected),
        clueProgressJson: JSON.stringify(state.revealedIndexes)
      });
    }catch(error){
    }
  }

  async function triggerBossDeathAndNextWave() {
    state.transitioning = true;
    clearInterval(state.timer);
    
    updateRaidRenderer({ playBossDeath: true });
    playFrameMonster(state.bossTheme, 'hit', 500);
    renderStatus(`Đợt ${state.waveIndex}/${state.totalWaves} hoàn tất! Quái vật tiếp theo đang tiến vào...`, "success");
    window.dispatchEvent(new CustomEvent('glp:tower-floor-cleared', { detail: { waveIndex: state.waveIndex } }));

    await new Promise(resolve => setTimeout(resolve, 950));

    if (!state.raidSessionId && state.wavePlan.length) {
      const nextWave = Math.min(state.totalWaves, (state.waveIndex || 1) + 1);
      applyWaveEncounter(nextWave, false);
    } else {
      state.waveIndex = Math.min(state.totalWaves, (state.waveIndex || 1) + 1);
      state.bossTheme = getRandomBossTheme(state.bossTheme);
      state.bossHp = Number(state.stage?.boss?.baseHp || 100);
      state.bossShield = Number(state.stage?.boss?.baseShield || 30);
    }

    rebuildBoardForActiveCoreWord(true);
    playFrameMonster(state.bossTheme, 'idle');

    state.selected = [];
    fillBars();
    renderCore();
    renderObjectives();
    renderBoard(true);

    const waveEntry = getCurrentWaveEntry();
    const isMajorSpawn = String(state.bossRarity || 'NORMAL').toUpperCase() === 'CHAPTER_BOSS' || String(state.bossRarity || 'NORMAL').toUpperCase() === 'GUARDIAN';
    if (isMajorSpawn) {
      await playBossEntrance(waveEntry, true);
    } else {
      updateRaidRenderer({ playBossSpawn: true, bossTheme: state.bossTheme, bossRarity: state.bossRarity, waveIndex: state.waveIndex });
    }

    await syncSession();

    state.transitioning = false;
    tickTimer(true);
  }

  async function triggerBossDeathAndVictory(confirmedSession = null) {
    state.transitioning = true;
    clearInterval(state.timer);

    updateRaidRenderer({ playBossDeath: true });
    playFrameMonster(state.bossTheme, 'hit', 500);
    renderStatus("Quái vật cuối cùng đã bị hạ gục! Chiến thắng!", "success");
    window.dispatchEvent(new CustomEvent('glp:tower-floor-cleared', { detail: { waveIndex: state.waveIndex, victory: true } }));

    await new Promise(resolve => setTimeout(resolve, 1100));

    state.transitioning = false;
    finishBattle(true, confirmedSession, null);
  }

  async function submitWord(){
    if (state.finished || state.transitioning || state.isSubmitting) return;
    state.isSubmitting = true;
    setActionButtonsBusy(true);
    try {
      const word = normalizeWord(state.currentWord);
      const isWhitelist2 = word.length === 2 && isValidWord(word);
      if(word.length < 2 || (word.length === 2 && !isWhitelist2)){
        renderStatus('Từ phải có ít nhất 3 ký tự (hoặc từ 2 ký tự thông dụng như GO, DO, BE, UP, IN).');
        return;
      }
      if(!state.selected.length){
        renderStatus('Hãy bấm các ô chữ trước khi attack.');
        return;
      }
      const uniqueSelectedKeys = new Set(state.selected.map((tile) => boardKey(tile.row, tile.col)));
      if (uniqueSelectedKeys.size !== state.selected.length) {
        renderStatus('Mỗi ô trên bảng chỉ được dùng một lần cho mỗi từ.');
        return;
      }
      const invalidKeys = state.selected.map((tile)=>boardKey(tile.row, tile.col));
      if(state.recentWords.includes(word)){
        flashInvalidSelection(invalidKeys, 'Từ này đã dùng rồi, hãy ghép từ khác.');
        return;
      }
      const lexStatus = window.LexRaidBalance?.getLexiconStatus?.();
      const skipLocalLexCheck = Boolean(state.raidSessionId && lexStatus && lexStatus.status === 'DEGRADED_STARTER');
      if(!skipLocalLexCheck && !isValidWord(word)){
        if (!state.wrongWords.includes(word)) state.wrongWords.push(word);
        const chNo = Number(state.stage?.chapterNo || 1);
        if (chNo <= 1) {
          state.combo = Math.max(1, Math.floor(state.combo / 2));
        } else {
          state.combo = 1;
        }
        fillBars();
        flashInvalidSelection(invalidKeys, 'Từ chưa có trong từ điển tiếng Anh — giữ vững nhịp và thử lại!');
        return;
      }

      const pathPayload = state.selected.map((tile)=>(
        { row: tile.row, col: tile.col, value: tile.value || state.board[tile.row]?.[tile.col] || '' }
      ));

      let backendResult = null;
      if(state.raidSessionId){
        const pathSig = pathPayload.map((t) => `${t.row}:${t.col}`).join(',');
        const actionId = getOrCreateActionId('submitWord', `${state.raidSessionId}|${state.turn}|${word}|${pathSig}`);
        try{
          backendResult = await window.appApi.submitRaidWord(state.raidSessionId, {
            submittedWord: word,
            word,
            normalizedWord: word,
            path: pathPayload,
            boardJson: JSON.stringify(state.board),
            roundNo: state.turn,
            selectedPathJson: JSON.stringify(pathPayload),
            actionId
          });
          clearPendingAction('submitWord');
        }catch(error){
          renderStatus({
            text: error?.message || 'Lỗi kết nối máy chủ khi gửi từ (actionId được giữ nguyên để thử gửi lại an toàn).',
            tone: 'danger',
            badge: 'NETWORK',
            retryAction: () => submitWord()
          });
          return;
        }
      }

      if(backendResult && backendResult.accepted === false){
        const serverSyncedBoard = Array.isArray(backendResult.board) && backendResult.board.length > 0;
        applyServerCombatState(backendResult);
        syncRuntimeCoreFromResult(backendResult);
        fillBars();
        renderCore();
        if (serverSyncedBoard) {
          state.selected = [];
          renderBoard(false);
          renderStatus(backendResult.rejectionReason || `Backend từ chối từ ${word}. Bảng chữ đã được đồng bộ lại.`, 'danger');
        } else {
          flashInvalidSelection(invalidKeys, backendResult.rejectionReason || `Backend từ chối từ ${word}.`);
        }
        return;
      }

      let accepted = false;
      let movedCoreFromSubmit = false;
      let coreSolved = false;
      let wordCategory = 'GLOBAL';
      let damageDealt = 0;
      let bonusDamage = 0;
      let manaGain = 0;
      let isTopicMatch = isTopicWord(word);
      let serverWaveAdvanced = false;
      let serverBoardProvided = false;

      const consumedTilesSnapshot = state.selected.map((t) => ({ row: t.row, col: t.col, value: t.value }));
      let deferredNextBoard = null;

      if(backendResult && backendResult.accepted){
        accepted = true;
        const previousIndex = state.currentCoreIndex;
        serverWaveAdvanced = applyServerCombatState(backendResult);
        isTopicMatch = Boolean(backendResult.topicBonusApplied || backendResult.wordCategory === 'TOPIC' || backendResult.wordCategory === 'CORE');
        wordCategory = backendResult.wordCategory || (isTopicMatch ? 'TOPIC' : 'GLOBAL');
        damageDealt = Number(backendResult.damageDealt || 0) + Number(backendResult.shieldDamage || 0);
        bonusDamage = Number(backendResult.bonusDamage || 0);
        manaGain = Number(backendResult.manaGain || 0);
        if (isTopicMatch) state.topicCount += 1;
        if(word.length >= 5) state.longWord += 1;
        coreSolved = Boolean(backendResult.coreSolved);
        if (coreSolved) {
          state.lexicalUnlocked = true;
        }
        serverBoardProvided = Array.isArray(backendResult.board) && backendResult.board.length > 0;
        if (serverBoardProvided) {
          deferredNextBoard = backendResult.board;
        }
        if(syncRuntimeCoreFromResult(backendResult, { deferBoard: true })){
          movedCoreFromSubmit = state.currentCoreIndex > previousIndex;
          state.guessed = false;
        }
      } else {
        // Preview Mode deterministic combat metrics matching backend LexRaidBalanceConfig
        const balance = window.LexRaidBalance;
        const nextCombo = state.combo + 1;
        const metrics = balance
          ? balance.calculateAttackMetrics(word.length, nextCombo, isTopicMatch)
          : {
              baseDamage: word.length * 5 + nextCombo * 2,
              bonusDamage: isTopicMatch ? Math.round((word.length * 5 + nextCombo * 2) * 0.3) : 0,
              totalDamage: isTopicMatch ? Math.round((word.length * 5 + nextCombo * 2) * 1.3) : (word.length * 5 + nextCombo * 2),
              manaGain: Math.min(6, Math.max(1, Math.floor(word.length / 2)) + (isTopicMatch ? 1 : 0))
            };
        damageDealt = metrics.totalDamage;
        bonusDamage = metrics.bonusDamage;
        manaGain = metrics.manaGain;

        if (word === getActiveCoreWord()) {
          accepted = true;
          coreSolved = true;
          wordCategory = 'CORE';
          state.lexicalUnlocked = true;
          const coreStrike = Math.max(45, metrics.totalDamage + 24);
          damageDealt = coreStrike;
          state.score += 45 + metrics.totalDamage;
          state.combo = nextCombo;
          state.previewMana = Math.min(state.maxPreviewMana, state.previewMana + Math.min(state.maxPreviewMana, manaGain + 2));
          state.topicCount += 1;
          if(word.length >= 5) state.longWord += 1;
          state.bossShield = 0;
          state.bossHp = Math.max(0, state.bossHp - coreStrike);
          const moved = advanceCoreWord();
          movedCoreFromSubmit = moved;
          state.revealedIndexes = [];
          state.meaningHintShown = false;
        } else {
          wordCategory = isTopicMatch ? 'TOPIC' : 'GLOBAL';
          const wave = getCurrentWaveEntry();
          if (wave?.traitsActive && window.LexRaidEncounters) {
            const trait = window.LexRaidEncounters.getMonsterTrait(state.bossTheme);
            if (trait && typeof trait.modifyIncomingDamage === 'function') {
              damageDealt = trait.modifyIncomingDamage({
                damage: damageDealt,
                isTopicWord: isTopicMatch,
                wordLength: word.length,
                turn: state.turn
              });
            }
          }
          state.score += Math.max(10, word.length * 8 + (isTopicMatch ? 8 : 0));
          state.combo = nextCombo;
          if (isTopicMatch) state.topicCount += 1;
          if(word.length >= 5) state.longWord += 1;
          state.previewMana = Math.min(state.maxPreviewMana, state.previewMana + manaGain);
          const bypassShield = Boolean(wave?.traitsActive && word.length >= 5 && window.LexRaidEncounters?.getMonsterTrait(state.bossTheme)?.bypassShieldIfLong);
          if(state.bossShield > 0 && !bypassShield){
            const remainingShield = Math.max(0, state.bossShield - damageDealt);
            const spill = Math.max(0, damageDealt - state.bossShield);
            state.bossShield = remainingShield;
            state.bossHp = Math.max(0, state.bossHp - spill);
          }else{
            state.bossHp = Math.max(0, state.bossHp - damageDealt);
          }
          checkAndTriggerBossPhase2();
        }
      }

      state.recentWords.unshift(word);
      state.recentWords = [...new Set(state.recentWords)].slice(0, 10);
      const meta = findVocabMetadata(word);
      const meaningText = (backendResult && Array.isArray(backendResult.unlockedClues) && backendResult.unlockedClues.length)
        ? backendResult.unlockedClues[0]
        : (meta ? [meta.partOfSpeech, meta.meaningVi || meta.meaningEn, meta.levelCefr].filter(Boolean).join(' · ') : null);
      const wordEntry = {
        word,
        wordCategory,
        damageDealt,
        manaGain,
        meaningText: meaningText || null,
        hasMeaningCard: Boolean(meaningText),
        morphologyVerified: Boolean(backendResult?.morphologyVerified),
        morphologyForm: backendResult?.morphologyForm || null,
        morphologyRoot: backendResult?.morphologyRoot || null,
        morphologyEffectLabel: backendResult?.morphologyEffectLabel || null,
        bossMechanicEvent: backendResult?.bossMechanicEvent || null
      };
      recordWordJournal(wordEntry);
      renderWordFeedback(wordEntry);
      window.dispatchEvent(new CustomEvent('glp:raid-word-submitted', {
        detail: { word, morphologyVerified: Boolean(backendResult?.morphologyVerified), coreSolved }
      }));

      if(!state.raidSessionId && !movedCoreFromSubmit && !coreSolved){
        nextReveal();
      }

      syncRendererState({
        playAttack: true,
        damage: damageDealt,
        isTopicWord: isTopicMatch || wordCategory === 'CORE',
        morphologyVerified: Boolean(backendResult?.morphologyVerified),
        morphologyEffectLabel: backendResult?.morphologyEffectLabel || null,
        bossMechanicEvent: backendResult?.bossMechanicEvent || null,
        bossMechanicState: state.bossMechanicState || null
      });
      setHeroMode('attack', 650);
      playFrameMonster(state.bossTheme, 'hit', 420);

      // Compute Preview Mode surgical replacement board (replacing ONLY consumed slots with new random letters)
      if (!serverBoardProvided) {
        if (window.LexRaidBalance?.replaceUsedTilesClient) {
          deferredNextBoard = window.LexRaidBalance.replaceUsedTilesClient(state.board, consumedTilesSnapshot, getActiveCoreWord());
        } else {
          refillSelected();
          deferredNextBoard = state.board.map((r) => r.slice());
        }
      }
      state.selected = [];
      if (!state.raidSessionId) {
        tickSkillCooldowns();
      }
      fillBars();
      renderCore();
      renderObjectives();
      renderRecent();
      if (typeof renderSkillBar === 'function') renderSkillBar();

      // Play 2-stage choreographed tile transition: Stage 1 (Consume Burst) -> Stage 2 (Frost Drop-In on replaced slots)
      const isFullBoardSwap = Boolean(serverWaveAdvanced || coreSolved);
      await animateBoardTileTransition(consumedTilesSnapshot, deferredNextBoard, isFullBoardSwap);

      // Backend authoritative outcome handling (WON / LOST / WAVE_ENTER / Boss Counterattack)
      if (backendResult) {
        const counterText = formatBossCounterText(backendResult);
        const replayTag = backendResult.replayed ? ' · Đã đồng bộ lại lượt trước' : '';
        if (Number(backendResult.bossDamageToPlayer || 0) > 0) {
          const bDmg = Number(backendResult.bossDamageToPlayer);
          setTimeout(() => {
            if (!state.finished) {
              syncRendererState({ playBossTurn: true, bossDamage: bDmg });
              setHeroMode('guard', 500);
            }
          }, 420);
        }
        if (backendResult.raidStatus === 'WON') {
          triggerBossDeathAndVictory(backendResult.session || null);
          return;
        }
        if (backendResult.raidStatus === 'LOST') {
          renderStatus(`${word} (${damageDealt} DMG)${counterText ? ` · ${counterText}` : ''}${replayTag}`, 'danger');
          finishBattle(false, backendResult.session || null, backendResult.defeatedBy || null);
          return;
        }
        if (serverWaveAdvanced) {
          updateRaidRenderer({ playBossSpawn: true, bossTheme: state.bossTheme, bossRarity: state.bossRarity, waveIndex: state.waveIndex });
          renderStatus(`${word} kết liễu đợt trước! ${counterText}${replayTag}`, 'success');
          tickTimer(true);
          return;
        }
        const categoryTag = wordCategory === 'TOPIC'
          ? `Chủ đề +${bonusDamage} DMG`
          : (wordCategory === 'CORE' ? 'Core Word!' : 'Từ tiếng Anh');
        renderStatus(`${word} (${categoryTag}) · ${damageDealt} DMG · +${manaGain} MP${counterText ? ` · ${counterText}` : ''}${replayTag}`, 'success');
        tickTimer(true);
        return;
      }

      const hasMorePreviewWaves = !state.raidSessionId && state.waveIndex < state.totalWaves;
      if(state.bossHp <= 0){
        if ((coreSolved && movedCoreFromSubmit) || advanceCoreWord() || hasMorePreviewWaves){
          if (hasMorePreviewWaves) {
            triggerBossDeathAndNextWave();
          } else {
            triggerBossDeathAndVictory();
          }
        }else{
          triggerBossDeathAndVictory();
        }
        return;
      }

      if (coreSolved && !state.raidSessionId) {
        rebuildBoardForActiveCoreWord(true);
        renderCore();
        renderStatus(`Giải đúng Core Word ${word}! Đã mở khóa Lexical Judgment & chuyển sang từ khóa mới: ${getActiveCoreWord().length} chữ cái.`, 'success');
        tickTimer(true);
        return;
      }

      const categoryTag = wordCategory === 'TOPIC'
        ? `Chủ đề +${bonusDamage} sát thương`
        : (wordCategory === 'CORE' ? 'Core Word!' : 'Từ tiếng Anh');
      renderStatus(`${word} (${categoryTag}) · ${damageDealt} DMG · +${manaGain} MP`, 'success');
      tickTimer(true);
      syncSession();
    } finally {
      state.isSubmitting = false;
      setActionButtonsBusy(false);
      if (typeof renderSkillBar === 'function') renderSkillBar();
    }
  }

  async function guessCoreWord(){
    if (state.finished || state.transitioning || state.isSubmitting) return;
    state.isSubmitting = true;
    setActionButtonsBusy(true);
    try {
      const target = getActiveCoreWord();
      const guess = normalizeWord(currentWord() || state.currentWord || '');
      if(!guess){
        renderStatus('Hãy chọn các chữ để ghép từ rồi mới đoán Từ Khóa Cốt Lõi.');
        return;
      }

      let backendResult = null;
      const activeCoreWordId = getActiveCoreWordId();

      if(state.raidSessionId && activeCoreWordId){
        const actionId = getOrCreateActionId('guessCoreWord', `${state.raidSessionId}|${state.turn}|${activeCoreWordId}|${guess}`);
        try{
          backendResult = await window.appApi.guessCoreWord(state.raidSessionId, {
            stageCoreWordId: activeCoreWordId,
            guessedWord: guess,
            actionId
          });
          clearPendingAction('guessCoreWord');
        }catch(error){
          renderStatus({
            text: error?.message || 'Lỗi kết nối máy chủ khi đoán Core Word (actionId được giữ nguyên để thử gửi lại an toàn).',
            tone: 'danger',
            badge: 'NETWORK',
            retryAction: () => guessCoreWord()
          });
          return;
        }
      }

      if(backendResult){
        const serverWaveAdvanced = applyServerCombatState(backendResult);
        syncRuntimeCoreFromResult(backendResult);
        const counterText = formatBossCounterText(backendResult);
        const replayTag = backendResult.replayed ? ' · Đã đồng bộ lại lượt trước' : '';

        if(backendResult.accepted){
          state.coreGuess += 1;
          state.lexicalUnlocked = true;
          const dmg = Number(backendResult.damageDealt || 45);
          const unlockedMeaning = Array.isArray(backendResult.unlockedClues) && backendResult.unlockedClues.length
            ? backendResult.unlockedClues[0]
            : null;
          const solvedEntry = {
            word: guess,
            wordCategory: 'CORE',
            damageDealt: dmg,
            manaGain: 0,
            meaningText: unlockedMeaning,
            hasMeaningCard: Boolean(unlockedMeaning),
            solvedAsCore: true,
            bossMechanicEvent: backendResult?.bossMechanicEvent || null
          };
          recordWordJournal(solvedEntry);
          renderWordFeedback(solvedEntry);
          window.dispatchEvent(new CustomEvent('glp:raid-word-submitted', {
            detail: { word: guess, morphologyVerified: false, coreSolved: true }
          }));

          syncRendererState({
            playAttack: true,
            damage: dmg,
            isTopicWord: true,
            bossMechanicEvent: backendResult?.bossMechanicEvent || null,
            bossMechanicState: state.bossMechanicState || null
          });
          setHeroMode('attack', 650);
          playFrameMonster(state.bossTheme, 'hit', 500);

          state.selected = [];
          fillBars();
          renderCore();
          renderObjectives();
          renderBoard(false);
          if (typeof renderSkillBar === 'function') renderSkillBar();

          if (backendResult.raidStatus === 'WON') {
            triggerBossDeathAndVictory(backendResult.session || null);
            return;
          }
          if (backendResult.raidStatus === 'LOST') {
            renderStatus(`Đoán đúng "${guess}" (${dmg} DMG)${counterText ? ` · ${counterText}` : ''}${replayTag}`, 'warning');
            finishBattle(false, backendResult.session || null, backendResult.defeatedBy || null);
            return;
          }
          if (serverWaveAdvanced) {
            updateRaidRenderer({ playBossSpawn: true, bossTheme: state.bossTheme, bossRarity: state.bossRarity, waveIndex: state.waveIndex });
            renderStatus(`Core Word "${guess}" (${dmg} DMG) kết liễu đợt trước! ${counterText}${replayTag}`, 'success');
            tickTimer(true);
            return;
          }
          if (Number(backendResult.bossDamageToPlayer || 0) > 0) {
            const bDmg = Number(backendResult.bossDamageToPlayer);
            setTimeout(() => {
              if (!state.finished) {
                syncRendererState({ playBossTurn: true, bossDamage: bDmg });
                setHeroMode('guard', 500);
              }
            }, 420);
          }
          renderStatus(`Chính xác Core Word "${guess}" (${dmg} DMG, phá khiên)${counterText ? ` · ${counterText}` : ''}${replayTag}`, 'success');
          tickTimer(true);
          return;
        }

        // Server ALREADY applied +5 shield penalty and authoritative Boss counterattack — NEVER double-call bossTurn()!
        if (!state.wrongWords.includes(guess)) state.wrongWords.push(guess);
        if (Number(backendResult.bossDamageToPlayer || 0) > 0) {
          syncRendererState({ playBossTurn: true, bossDamage: Number(backendResult.bossDamageToPlayer) });
          setHeroMode('guard', 600);
          playFrameMonster(state.bossTheme, 'attack', 750);
        }
        state.selected = [];
        fillBars();
        renderCore();
        renderObjectives();
        renderBoard(false);
        if (typeof renderSkillBar === 'function') renderSkillBar();
        renderStatus(
          `${backendResult.rejectionReason || 'Core word chưa đúng'} (+${Number(backendResult.shieldDamage || 5)} Shield Boss)${counterText ? ` · ${counterText}` : ''}${replayTag}`,
          'danger'
        );
        if (backendResult.raidStatus === 'LOST' || state.playerHp <= 0) {
          finishBattle(false, backendResult.session || null, backendResult.defeatedBy || (state.playerHp <= 0 ? 'PLAYER_HP_ZERO' : 'TURN_LIMIT_EXCEEDED'));
          return;
        }
        tickTimer(true);
        return;
      }

      if(guess === target){
        state.coreGuess += 1;
        const solvedMeta = findVocabMetadata(target);
        const solvedMeaning = solvedMeta ? [solvedMeta.partOfSpeech, solvedMeta.meaningVi || solvedMeta.meaningEn].filter(Boolean).join(' · ') : getActiveClueText();
        const coreDamage = 60;
        const solvedEntry = {
          word: target,
          wordCategory: 'CORE',
          damageDealt: coreDamage,
          manaGain: 2,
          meaningText: solvedMeaning || null,
          hasMeaningCard: Boolean(solvedMeaning),
          solvedAsCore: true
        };
        recordWordJournal(solvedEntry);
        renderWordFeedback(solvedEntry);
        window.dispatchEvent(new CustomEvent('glp:raid-word-submitted', {
          detail: { word: target, morphologyVerified: false, coreSolved: true }
        }));
        state.lexicalUnlocked = true;
        state.score += 65;
        state.previewMana = Math.min(state.maxPreviewMana, state.previewMana + 2);
        state.bossShield = 0;
        state.bossHp = Math.max(0, state.bossHp - coreDamage);
        syncRendererState({ playAttack: true, damage: coreDamage, isTopicWord: true });
        setHeroMode('attack', 650);
        playFrameMonster(state.bossTheme, 'hit', 500);

        advanceCoreWord();
        state.meaningHintShown = false;
        state.revealedIndexes = [];
        const hasMorePreviewWaves = !state.raidSessionId && state.waveIndex < state.totalWaves;
        fillBars();
        renderCore();
        renderObjectives();
        if (typeof renderSkillBar === 'function') renderSkillBar();

        if(state.bossHp <= 0){
          if(hasMorePreviewWaves){
            renderStatus(`Core Word ${target} kết liễu quái vật! Đợt tiếp theo đang tiến vào...`, 'success');
            triggerBossDeathAndNextWave();
          }else{
            triggerBossDeathAndVictory();
          }
          return;
        }

        rebuildBoardForActiveCoreWord(true);
        renderStatus(`Chính xác "${target}"! Mở khóa Lexical Judgment · Từ khóa mới đã sẵn sàng trên bảng.`, 'success');
        resetSelection();
        tickTimer(true);
        return;
      } else {
        if (!state.wrongWords.includes(guess)) state.wrongWords.push(guess);
        resetSelection();
        fillBars();
        renderCore();
        renderObjectives();
        renderStatus('Sai core word, path reset và boss phản công.');
        bossTurn('Đoán sai core word, boss phản công.');
      }
      syncSession();
    } finally {
      state.isSubmitting = false;
      setActionButtonsBusy(false);
      if (typeof renderSkillBar === 'function') renderSkillBar();
    }
  }

  const SHARED_SPELL_DECK_IDS = ['fire_blade', 'frost_seal', 'thunder_strike', 'sacred_recovery'];

  function getStaticSkillEligibility(skill){
    if (!skill) return { ok: false, code: 'MISSING', reason: 'Kỹ năng không tồn tại.' };
    if (state.finished) {
      return { ok: false, code: 'FINISHED', reason: 'Trận đấu đã kết thúc.' };
    }
    const reg = window.RaidRegistry;
    const store = window.RaidProgressionStore;
    if (reg && store) {
      const progState = store.loadState();
      if (!store.isHeroUnlocked(state.unitCode, progState)) {
        return { ok: false, code: 'HERO_LOCKED', reason: `Hero ${state.unitCode} chưa được mở khóa.` };
      }
      const learnedLv = Number(progState.skillLevels?.[skill.id] || 0);
      if (learnedLv < 1) {
        return { ok: false, code: 'SKILL_LOCKED', reason: `${skill.name} chưa được học trong Cây Kỹ Năng.` };
      }
      const missingPre = (skill.prerequisites || []).filter((pre) => Number(progState.skillLevels?.[pre] || 0) < 1);
      if (missingPre.length > 0) {
        return { ok: false, code: 'PREREQ_LOCKED', reason: `${skill.name} chưa mở khóa kỹ năng tiên quyết.` };
      }
      const activeLoadout = store.getActiveCombatLoadout(state.unitCode, progState);
      const inLoadout = activeLoadout.some((s) => s.id === skill.id);
      const inSharedSpells = SHARED_SPELL_DECK_IDS.includes(skill.id);
      if (!inLoadout && !inSharedSpells) {
        return { ok: false, code: 'NOT_EQUIPPED', reason: `${skill.name} chưa được trang bị trong Loadout của ${state.unitCode}.` };
      }
    }
    if (Array.isArray(skill.allowedHeroes) && !skill.allowedHeroes.includes(state.unitCode)) {
      return { ok: false, code: 'HERO_MISMATCH', reason: `${skill.name} chỉ dành cho ${skill.allowedHeroes.join('/')} (đang chọn ${state.unitCode}).` };
    }
    const cd = Number(state.skillCooldowns[skill.id] || 0);
    if (cd > 0) {
      return { ok: false, code: 'COOLDOWN', reason: `${skill.name} đang hồi chiêu (${cd} lượt).` };
    }
    if (skill.minCombo && state.combo < skill.minCombo) {
      return { ok: false, code: 'COMBO', reason: `${skill.name} yêu cầu Combo >= x${skill.minCombo} (hiện tại x${state.combo}).` };
    }
    const hasCoreUnlock = state.raidSessionId
      ? (state.coreGuess >= 1 || state.lexicalUnlocked)
      : (state.revealedIndexes.length >= 1 || state.coreGuess >= 1 || state.guessed || state.lexicalUnlocked);
    if (skill.requiresCoreClue && !hasCoreUnlock) {
      return { ok: false, code: 'CORE_CLUE', reason: `${skill.name} yêu cầu mở ít nhất 1 manh mối hoặc giải Core Word.` };
    }
    if (skill.manaCost > state.previewMana) {
      return { ok: false, code: 'NO_MANA', reason: `Chưa đủ Preview Mana (${state.previewMana}/${skill.manaCost}). Ghép từ hợp lệ để hồi MP!` };
    }
    return { ok: true, code: 'READY', reason: skill.desc };
  }

  function getSkillEligibility(skill){
    const baseCheck = getStaticSkillEligibility(skill);
    if (!baseCheck.ok) return baseCheck;
    if (state.transitioning || state.isSubmitting) {
      return { ok: false, code: 'STATE_BUSY', reason: 'Đang chuyển lượt hoặc gửi dữ liệu, vui lòng chờ.' };
    }
    if (isBattleAnimationBusy()) {
      return { ok: false, code: 'ANIM_BUSY', reason: 'Nhân vật đang thực hiện động tác chiến đấu.' };
    }
    return baseCheck;
  }

  function getVisibleSkillsForDeck(){
    const deck = state.skillDeck === 'spell' ? 'spell' : 'knight';
    const reg = window.RaidRegistry;
    const store = window.RaidProgressionStore;
    if (reg && store) {
      const progState = store.loadState();
      if (!store.isHeroUnlocked(state.unitCode, progState)) {
        return [];
      }
      if (deck === 'spell') {
        return SHARED_SPELL_DECK_IDS
          .map((id) => {
            const lv = Number(progState.skillLevels?.[id] || 0);
            if (lv < 1) return null;
            const sk = reg.getSkill(id, lv);
            if (!sk || (Array.isArray(sk.allowedHeroes) && !sk.allowedHeroes.includes(state.unitCode))) return null;
            const missingPre = (sk.prerequisites || []).some((pre) => Number(progState.skillLevels?.[pre] || 0) < 1);
            return missingPre ? null : sk;
          })
          .filter(Boolean);
      }
      return store.getActiveCombatLoadout(state.unitCode, progState).slice(0, 5);
    }

    const all = (window.RaidPhaserConfig && window.RaidPhaserConfig.knightSkills) || [];
    let filtered = [];
    if (deck === 'spell') {
      filtered = all.filter((s) => s.deckGroup === 'spell' || s.id === 'sacred_recovery' || s.id === 'lexical_judgment');
    } else if (state.unitCode === 'warrior') {
      filtered = all.filter((s) => s.deckGroup === 'knight' || s.deckGroup === 'both');
    } else {
      filtered = all.filter((s) => Array.isArray(s.allowedHeroes) && s.allowedHeroes.includes(state.unitCode));
    }
    return filtered.slice(0, 6);
  }

  function renderSkillBar(){
    const bar = document.getElementById('knightSkillBar');
    if(!bar) return;
    const isBackend = Boolean(state.raidSessionId);
    const skills = getVisibleSkillsForDeck();
    const cycleBtn = document.getElementById('cycleBossPreviewBtn');
    if (cycleBtn) {
      cycleBtn.hidden = isBackend;
      cycleBtn.disabled = isBackend || state.finished;
      cycleBtn.title = isBackend ? 'Đổi quái vật Preview chỉ dùng trong chế độ xem trước' : 'Đổi quái vật Preview (Slime & Skeleton)';
    }
    const cdHtml = (s, elig) => {
      const cd = Number(state.skillCooldowns[s.id] || 0);
      if (cd > 0) return `<span class="skill-preview-chip__cd">CD:${cd}T</span>`;
      if (elig.code === 'HERO_MISMATCH') return '<span class="skill-preview-chip__cd">HERO</span>';
      if (elig.code === 'COMBO') return `<span class="skill-preview-chip__cd">x${s.minCombo}+</span>`;
      if (elig.code === 'CORE_CLUE') return '<span class="skill-preview-chip__cd">CORE</span>';
      return s.manaCost > 0 ? `<span class="skill-preview-chip__cd">${s.manaCost}MP</span>` : '<span class="skill-preview-chip__cd">0MP</span>';
    };
    const curMp = Math.max(0, Number(state.previewMana ?? 0));
    const maxMp = Math.max(1, Number(state.maxPreviewMana ?? 8));
    setFillBar('playerMpBar', curMp, maxMp);
    setFillBar('playerMpBarMob', curMp, maxMp);
    const mpValEl = document.getElementById('playerMpValue');
    if (mpValEl) mpValEl.textContent = `${curMp}/${maxMp}`;
    const mpHudEl = document.getElementById('playerMpHudValue');
    if (mpHudEl) mpHudEl.textContent = `${curMp}/${maxMp}`;
    const mpProg = document.getElementById('playerMpProgress');
    if (mpProg) {
      mpProg.setAttribute('aria-valuemax', String(maxMp));
      mpProg.setAttribute('aria-valuenow', String(curMp));
    }
    const guardPill = state.royalGuardActive ? `<span class="skill-mp-pill skill-mp-pill--guard" title="Khiên kích hoạt (-${state.royalGuardMitigationPct}% DMG)">GUARD</span>` : '';
    const metaPill = `<span class="skill-mp-pill" title="${isBackend ? 'Mana chiến đấu đồng bộ SQL Server' : 'Mana chiến đấu từ ghép từ vựng'}">${isBackend ? 'MP' : 'Demo MP'} ${state.previewMana}/${state.maxPreviewMana}</span>${guardPill}`;
    const deckLabel = state.skillDeck === 'spell' ? 'Loadout' : 'Phép (4)';

    const isReduced = Boolean(window.LexSeason?.isReducedMotion?.());
    bar.innerHTML = `
      <div class="skill-bar-preview__meta">
        ${metaPill}
        <button class="skill-deck-tab ${state.skillDeck === 'spell' ? 'is-active' : ''}" id="skillDeckToggle" type="button" title="Chuyển giữa Loadout Hero & Phép Nguyên Tố" aria-pressed="${state.skillDeck === 'spell'}">${deckLabel}</button>
        <button class="skill-sound-toggle ${state.soundEnabled ? 'is-on' : ''}" id="raidSoundBtn" type="button" title="${state.soundEnabled ? 'Tắt âm thanh VFX' : 'Bật âm thanh VFX (Mặc định tắt)'}" aria-label="${state.soundEnabled ? 'Tắt âm thanh VFX' : 'Bật âm thanh VFX'}" aria-pressed="${state.soundEnabled}"><i class="bi ${state.soundEnabled ? 'bi-volume-up-fill' : 'bi-volume-mute-fill'}" aria-hidden="true"></i></button>
        <button class="skill-sound-toggle ${isReduced ? 'is-on' : ''}" id="raidMotionBtn" type="button" title="${isReduced ? 'Đang bật Giảm chuyển động · Nhấn để bật đầy đủ hiệu ứng' : 'Tắt rung lắc & bật Giảm chuyển động (Reduced Motion)'}" aria-label="${isReduced ? 'Đang bật Giảm chuyển động' : 'Bật Giảm chuyển động'}" aria-pressed="${isReduced}"><i class="bi ${isReduced ? 'bi-pause-circle-fill' : 'bi-stars'}" aria-hidden="true"></i></button>
      </div>
      ${skills.map((s) => {
        const elig = getStaticSkillEligibility(s);
        const active = state.activeSkillId === s.id;
        const lvBadge = s.level && s.level > 1 ? `<span class="skill-lv-badge">Lv${s.level}</span>` : '';
        const ultCls = s.isUltimate ? 'skill-preview-chip--ultimate' : '';
        const isDisabled = !elig.ok || state.isSubmitting || state.transitioning;
        return `<button class="skill-preview-chip ${ultCls} ${active ? 'is-active' : ''}" data-skill-id="${s.id}" data-lock-reason="${window.appApi.escapeHtml(elig.code)}" type="button" title="${window.appApi.escapeHtml((s.levelSummary || s.desc || '') + (elig.ok ? '' : ' · ' + elig.reason))}" ${isDisabled ? 'disabled' : ''}>
          <img src="${s.icon}" alt="">
          <span class="skill-preview-chip__label">${window.appApi.escapeHtml(s.name)}</span>
          ${lvBadge}
          ${cdHtml(s, elig)}
        </button>`;
      }).join('')}`;

    bar.querySelectorAll('[data-skill-id]').forEach((btn) => {
      btn.addEventListener('click', () => castKnightSkill(btn.dataset.skillId));
    });
    document.getElementById('skillDeckToggle')?.addEventListener('click', () => {
      state.skillDeck = state.skillDeck === 'spell' ? 'knight' : 'spell';
      renderSkillBar();
    });
    const sndBtn = document.getElementById('raidSoundBtn');
    if (sndBtn) {
      sndBtn.addEventListener('click', () => {
        state.soundEnabled = !state.soundEnabled;
        try { localStorage.setItem('glp.raidSound', state.soundEnabled ? 'on' : 'off'); } catch (e) {}
        renderSkillBar();
      });
    }
    const motionBtn = document.getElementById('raidMotionBtn');
    if (motionBtn) {
      motionBtn.addEventListener('click', () => {
        const nextReduced = window.LexSeason?.toggleReducedMotion?.();
        renderSkillBar();
        renderStatus(nextReduced
          ? 'Đã bật chế độ Giảm chuyển động (tắt rung màn hình và hoạt ảnh lớn).'
          : 'Đã bật lại hiệu ứng chiến đấu đầy đủ.', 'info');
      });
    }
  }

  function playSwingSfx(){
    if (!state.soundEnabled) return;
    if (window.LexRaidSound && typeof window.LexRaidSound.playAttackSlash === 'function') {
      try { window.LexRaidSound.playAttackSlash(state.combo || 1); } catch (_) {}
    }
    if (typeof Audio === 'undefined') return;
    try {
      if (!state.swingAudio) {
        state.swingAudio = new Audio('/ui/assets/audio/fx-slash-swing.wav');
        state.swingAudio.volume = 0.25;
      }
      state.swingAudio.currentTime = 0;
      state.swingAudio.play().catch(() => {});
    } catch (e) {}
  }

  function applySkillDamageTick(dmgChunk, shieldMult, applyStatus) {
    if (state.finished || state.bossHp <= 0) return false;
    const hadShieldBefore = state.bossShield > 0;
    if (state.bossShield > 0) {
      const shieldDmg = dmgChunk * shieldMult;
      const absorbed = Math.min(state.bossShield, shieldDmg);
      const leftover = Math.max(0, dmgChunk - Math.ceil(absorbed / shieldMult));
      state.bossShield = Math.max(0, state.bossShield - shieldDmg);
      state.bossHp = Math.max(0, state.bossHp - leftover);
    } else {
      state.bossHp = Math.max(0, state.bossHp - dmgChunk);
    }
    if (applyStatus === 'stunOnBreak' && state.bossShield === 0 && hadShieldBefore) {
      state.bossStatuses.stun = 1;
    }
    checkAndTriggerBossPhase2();
    return true;
  }

  function finalizeBossZeroIfNeeded() {
    if (state.bossHp <= 0 && !state.finished && !state.transitioning) {
      clearSkillTickTimers();
      const hasMorePreviewWaves = !state.raidSessionId && state.waveIndex < state.totalWaves;
      if (hasMorePreviewWaves) triggerBossDeathAndNextWave();
      else triggerBossDeathAndVictory();
    }
  }

  function applyServerSkillStatus(statusApplied, skill) {
    if (skill?.mitigationPct) {
      state.royalGuardActive = true;
      state.royalGuardMitigationPct = Number(skill.mitigationPct || 75);
      state.royalGuardReflect = Number(skill.reflectDmg || 6);
    }
    const statusStr = String(statusApplied || '').trim().toLowerCase();
    if (!statusStr) return;
    if (statusStr === 'burn') {
      state.bossStatuses.burn = Math.max(Number(state.bossStatuses.burn || 0), Number(skill?.statusTurns || 2));
    } else if (statusStr === 'frost') {
      state.bossStatuses.frost = Math.max(Number(state.bossStatuses.frost || 0), Number(skill?.statusTurns || 2));
      if (skill?.timeBonusSec && state.playMode === 'campaign') {
        state.timeLeft = Math.min(60, state.timeLeft + Number(skill.timeBonusSec));
      }
    } else if (statusStr === 'stun' || statusStr === 'stunonbreak') {
      state.bossStatuses.stun = Math.max(Number(state.bossStatuses.stun || 0), Number(skill?.statusTurns || 1));
    }
  }

  function castKnightSkill(skillId){
    const reg = window.RaidRegistry;
    const store = window.RaidProgressionStore;
    let skill = null;
    if (reg && store) {
      const progState = store.loadState();
      const lv = Number(progState?.skillLevels?.[skillId] || 0);
      if (lv < 1) {
        const meta = reg.SKILL_MAP?.[skillId];
        renderStatus(`${meta?.name || skillId} chưa được học (Lv0); không thể thi triển.`, 'warning', { badge: 'LOCKED', isPreview: !state.raidSessionId });
        renderSkillBar();
        return false;
      }
      skill = reg.getSkill(skillId, lv);
    } else {
      skill = getVisibleSkillsForDeck().find((s) => s.id === skillId) || null;
    }
    const elig = getSkillEligibility(skill);
    if (!elig.ok) {
      renderStatus(elig.reason, 'warning', { badge: 'SKILL', isPreview: !state.raidSessionId });
      renderSkillBar();
      return false;
    }

    if (state.raidSessionId && window.appApi?.isBackendConnected?.() && window.appApi.castRaidSkill) {
      const actionId = getOrCreateActionId('castSkill', `${state.raidSessionId}|${state.turn}|${skill.id}`);
      state.isSubmitting = true;
      setActionButtonsBusy(true);
      renderSkillBar();
      return (async () => {
        try {
          const res = await window.appApi.castRaidSkill(state.raidSessionId, { skillCode: skill.id, actionId });
          clearPendingAction('castSkill');
          if (!res || res.accepted === false) {
            if (typeof res?.manaAfter === 'number') state.previewMana = res.manaAfter;
            if (res?.skillCooldowns && typeof res.skillCooldowns === 'object') {
              state.skillCooldowns = { ...res.skillCooldowns };
            }
            fillBars();
            renderSkillBar();
            renderStatus(res?.rejectionReason || `${skill.name} bị máy chủ từ chối.`, 'warning', { badge: 'SERVER SKILL' });
            return false;
          }

          const waveAdvanced = applyServerCombatState(res);

          const totalSkillDmg = Number(res.damageDealt || 0) + Number(res.shieldDamage || 0);
          applyServerSkillStatus(res.statusApplied, skill);
          checkAndTriggerBossPhase2();

          state.activeSkillId = skill.id;
          playSwingSfx();
          syncRendererState({
            playSkill: true,
            skillMeta: skill,
            damage: totalSkillDmg,
            bossMechanicEvent: res?.bossMechanicEvent || null,
            bossMechanicState: state.bossMechanicState || null
          });
          setHeroMode(skill.heroAnim === 'guard' ? 'guard' : 'attack', 650);
          if (totalSkillDmg > 0) {
            playFrameMonster(state.bossTheme, 'hit', 420);
          }

          if (waveAdvanced) {
            updateRaidRenderer({ playBossSpawn: true, bossTheme: state.bossTheme, bossRarity: state.bossRarity, waveIndex: state.waveIndex });
          }

          fillBars();
          renderCore();
          renderObjectives();

          const effectSummary = totalSkillDmg > 0
            ? `gây ${totalSkillDmg} sát thương`
            : (Number(res.healHp || 0) > 0 ? `hồi +${res.healHp} HP` : 'kích hoạt hiệu ứng');
          const carapaceNote = res?.bossMechanicEvent === 'CARAPACE_EXPOSED_HIT' ? ' · Xuyên Giáp Vỡ (+35% DMG)' : '';
          const replayTag = res.replayed ? ' · Đã đồng bộ lại' : '';
          renderStatus(
            `${skill.name} (Lv${res.skillLevel || skill.level || 1}): ${effectSummary}${carapaceNote} · MP ${state.previewMana}/${state.maxPreviewMana}${waveAdvanced ? ` · Đợt ${state.waveIndex}/${state.totalWaves}!` : ''}${replayTag}`,
            'success',
            { badge: 'SERVER SKILL' }
          );

          if (res.raidStatus === 'WON' || (state.bossHp <= 0 && Number(state.waveIndex || 1) >= Number(state.totalWaves || 1))) {
            triggerBossDeathAndVictory(res.session || null);
          }
          return true;
        } catch (err) {
          renderStatus({
            text: err?.message || 'Lỗi máy chủ khi thi triển kỹ năng (actionId được giữ nguyên để thử lại an toàn).',
            tone: 'warning',
            badge: 'SERVER SKILL',
            retryAction: () => castKnightSkill(skillId)
          });
          return false;
        } finally {
          state.isSubmitting = false;
          setActionButtonsBusy(false);
          renderSkillBar();
        }
      })();
    }

    state.previewMana = Math.max(0, state.previewMana - skill.manaCost);
    if (skill.cooldown > 0) state.skillCooldowns[skill.id] = skill.cooldown;
    state.activeSkillId = skill.id;
    playSwingSfx();
    syncRendererState({ playSkill: true, skillMeta: skill, damage: Number(skill.previewDmg || 0) });
    setHeroMode(skill.heroAnim === 'guard' ? 'guard' : 'attack', 650);

    const maxPlayerHp = Math.max(1, Number(state.playerMaxHp || 100));
    if (skill.healHp) {
      state.playerHp = Math.min(maxPlayerHp, state.playerHp + Number(skill.healHp || 18));
    }
    if (skill.mitigationPct) {
      state.royalGuardActive = true;
      state.royalGuardMitigationPct = Number(skill.mitigationPct || 75);
      state.royalGuardReflect = Number(skill.reflectDmg || 6);
    }
    if (!skill.selfTarget && Number(skill.previewDmg || 0) > 0) {
      const totalDmg = Number(skill.previewDmg || 14);
      const shieldMult = Number(skill.shieldMultiplier || 1);
      if (skill.applyStatus === 'burn') {
        state.bossStatuses.burn = Math.max(Number(state.bossStatuses.burn || 0), Number(skill.statusTurns || 2));
      } else if (skill.applyStatus === 'frost') {
        state.bossStatuses.frost = Math.max(Number(state.bossStatuses.frost || 0), Number(skill.statusTurns || 2));
        if (skill.timeBonusSec && state.playMode === 'campaign') {
          state.timeLeft = Math.min(60, state.timeLeft + Number(skill.timeBonusSec));
        }
      } else if (skill.applyStatus === 'stun') {
        state.bossStatuses.stun = Math.max(Number(state.bossStatuses.stun || 0), Number(skill.statusTurns || 1));
      }
      const hitCount = Math.max(1, Number(skill.hitCount || 1));
      if (hitCount > 1) {
        const baseChunk = Math.floor(totalDmg / hitCount);
        const remainder = totalDmg - baseChunk * hitCount;
        const chunks = Array.from({ length: hitCount }, (_, i) => baseChunk + (i < remainder ? 1 : 0));
        applySkillDamageTick(chunks[0], shieldMult, skill.applyStatus);
        finalizeBossZeroIfNeeded();
        for (let tIdx = 1; tIdx < chunks.length; tIdx++) {
          const timerId = setTimeout(() => {
            if (state.finished || state.bossHp <= 0) return;
            applySkillDamageTick(chunks[tIdx], shieldMult, skill.applyStatus);
            fillBars();
            finalizeBossZeroIfNeeded();
          }, tIdx * 145);
          state.skillTickTimers.push(timerId);
        }
      } else {
        applySkillDamageTick(totalDmg, shieldMult, skill.applyStatus);
      }
    }
    fillBars();
    renderSkillBar();
    renderStatus(`${skill.name} (Lv${skill.level || 1}): ${skill.levelSummary || skill.desc}`, 'success', { badge: state.raidSessionId ? 'SERVER SKILL' : 'DEMO SKILL', isPreview: !state.raidSessionId });
    finalizeBossZeroIfNeeded();
    return true;
  }

  function tickSkillCooldowns(){
    Object.keys(state.skillCooldowns).forEach((k) => {
      if (state.skillCooldowns[k] > 0) state.skillCooldowns[k] -= 1;
    });
    renderSkillBar();
  }

  function cyclePreviewBoss(){
    if (state.raidSessionId || state.finished || state.transitioning) return;
    const cfg = window.RaidPhaserConfig || {};
    const order = cfg.previewBossOrder || cfg.bossOrder || ['crabby', 'slime', 'skeleton'];
    const curIdx = order.indexOf(state.bossTheme);
    const nextTheme = order[(curIdx + 1) % order.length];
    state.bossTheme = nextTheme;
    const meta = cfg.bosses?.[nextTheme];
    const lore = bossLore[nextTheme];
    state.currentBossDetails = {
      name: meta?.label || themeLabel[nextTheme] || nextTheme,
      element: lore?.element || 'SHADOW'
    };
    if (window.WorldEnvironment) {
      const biome = nextTheme === 'slime' ? 'forest' : (nextTheme === 'crabby' || nextTheme === 'seashell' ? 'waterfall' : 'mountain-dusk');
      window.WorldEnvironment.setBiome(biome);
    }
    syncRendererState({ bossTheme: nextTheme, biome: nextTheme === 'slime' ? 'forest' : 'dusk', resetActors: true });
    playFrameMonster(nextTheme, 'idle');
    fillBars();
    renderStatus(`Boss Preview: ${state.currentBossDetails.name}`, 'success', { badge: 'MONSTER PREVIEW', isPreview: true });
  }

  async function init(){
    const lexiconPromise = window.LexRaidBalance?.loadOfflineLexicon();
    const requestedModeParam = String(query.get('mode') || '').trim().toLowerCase();
    const isPracticeBoot = requestedModeParam === 'practice';
    if (isPracticeBoot) {
      state.playMode = 'practice';
    }

    if (window.appApi.isBackendConnected?.() && window.RaidProgressionStore?.hydrateFromServerSnapshot) {
      try {
        const snap = await window.appApi.getProgression();
        window.RaidProgressionStore.hydrateFromServerSnapshot(snap);
      } catch (_) {}
    }
    await applyLoadout();
    window.appApi.renderNavUser();
    window.appApi.bindMobileNav();

    let catalogStages = [];
    try {
      const fetchedStages = await window.appApi.getStages?.();
      if (Array.isArray(fetchedStages)) catalogStages = fetchedStages;
    } catch (_) {
      catalogStages = [];
    }
    state.catalogStages = catalogStages;
    const catalogIds = catalogStages
      .map((s) => Number(s?.stageId))
      .filter((id) => Number.isFinite(id) && id > 0);

    const requestedStageParam = Number(query.get('stageId') || query.get('stage') || 0);
    const progBoot = window.RaidProgressionStore ? window.RaidProgressionStore.loadState() : null;
    const unlockedIds = Object.entries(progBoot?.chapterProgress || {})
      .filter(([, st]) => st && st.status !== 'LOCKED')
      .map(([id]) => Number(id))
      .filter((id) => Number.isFinite(id) && id > 0 && (!catalogIds.length || catalogIds.includes(id)))
      .sort((a, b) => b - a);
    const highestUnlocked = unlockedIds[0] || 1;

    if (requestedStageParam > 0 && catalogIds.length > 0 && !catalogIds.includes(requestedStageParam)) {
      state.lockedStageBlocked = { requestedStageId: requestedStageParam, fallbackStageId: highestUnlocked, reason: 'STAGE_NOT_FOUND' };
      stageId = highestUnlocked;
    } else if (requestedStageParam > 1 && !isPracticeBoot && window.RaidProgressionStore) {
      const reqProg = progBoot?.chapterProgress?.[requestedStageParam];
      if (!reqProg || reqProg.status === 'LOCKED') {
        state.lockedStageBlocked = { requestedStageId: requestedStageParam, fallbackStageId: highestUnlocked };
        stageId = highestUnlocked;
      } else {
        stageId = requestedStageParam;
      }
    } else if (requestedStageParam > 0) {
      stageId = requestedStageParam;
    }

    try{
      const fetchedStage = await window.appApi.getStageDetail(stageId);
      if (!fetchedStage || typeof fetchedStage !== 'object' || (!fetchedStage.stageId && !fetchedStage.name)) {
        throw new Error('Offline stage fallback');
      }
      state.stage = fetchedStage;
    }catch(error){
      const regStage = window.RaidRegistry?.getStage?.(stageId);
      const bossLabelMap = { crabby: 'Crabby', fierce: 'Fierce Tooth', totem1: 'Totem Head I', cannon: 'Cannon Golem', captain: 'Captain Clown Nose' };
      const bTheme = regStage?.bossTheme || 'crabby';
      state.stage = {
        stageId: regStage?.stageId || stageId,
        stageNo: regStage?.chapter || stageId,
        chapterNo: regStage?.chapter || 1,
        biome: regStage?.biome || 'dusk',
        name: regStage?.title || 'Whispering Rain Gate',
        description: regStage?.lore || 'Cửa ải Mưa Thầm — ghép từ vựng mở phong ấn và hạ gục quái vật cổ đại.',
        boardRows: 5,
        boardCols: 7,
        turnLimit: 5,
        timePerRoundSec: 20,
        difficulty: regStage && regStage.chapter >= 4 ? 'HARD' : 'NORMAL',
        boss: {
          name: bossLabelMap[bTheme] || 'Raincap Warden',
          baseHp: Number(regStage?.bossHpBase || 100),
          baseShield: 30,
          rageThreshold: 20,
          elementType: 'SHADOW',
          code: String(bTheme).toUpperCase()
        }
      };
      renderStatus('Đang dùng màn chơi Demo Progression (chưa đồng bộ SQL Server).', 'warning', {
        badge: 'Demo Progression',
        icon: 'bi bi-eye',
        isPreview: true
      });
    }

    try{
      const fetchedRuntime = await window.appApi.getStageRuntime(stageId);
      if (!fetchedRuntime || typeof fetchedRuntime !== 'object' || (!fetchedRuntime.coreWord && !Array.isArray(fetchedRuntime.coreWords) && !Array.isArray(fetchedRuntime.board))) {
        throw new Error('Offline runtime fallback');
      }
      state.runtime = fetchedRuntime;
    }catch(error){
      state.runtime = {
        coreWord: 'LEARN',
        clueText: 'Động từ chỉ việc học hỏi, tiếp thu kiến thức.',
        coreWords: [
          { coreWord: 'LEARN', clueText: 'Động từ chỉ việc học hỏi, tiếp thu kiến thức.' },
          { coreWord: 'CACHE', clueText: 'Bộ nhớ đệm tăng tốc truy xuất dữ liệu.' },
          { coreWord: 'QUERY', clueText: 'Câu truy vấn tìm kiếm hoặc trích xuất dữ liệu.' },
          { coreWord: 'STACK', clueText: 'Ngăn xếp dữ liệu LIFO hoặc chồng tài liệu.' },
          { coreWord: 'LIGHT', clueText: 'Ánh sáng hoặc tính từ mang nghĩa nhẹ, sáng sủa.' }
        ],
        vocabulary: [
          { wordText: 'learn', partOfSpeech: 'verb', meaningVi: 'học hỏi, tiếp thu kiến thức' },
          { wordText: 'cache', partOfSpeech: 'noun', meaningVi: 'bộ nhớ đệm' },
          { wordText: 'query', partOfSpeech: 'noun', meaningVi: 'câu truy vấn' },
          { wordText: 'stack', partOfSpeech: 'noun', meaningVi: 'ngăn xếp' },
          { wordText: 'light', partOfSpeech: 'noun', meaningVi: 'ánh sáng; nhẹ' },
          { wordText: 'raid', partOfSpeech: 'noun', meaningVi: 'cuộc đột kích' },
          { wordText: 'clue', partOfSpeech: 'noun', meaningVi: 'manh mối, gợi ý' },
          { wordText: 'word', partOfSpeech: 'noun', meaningVi: 'từ vựng' },
          { wordText: 'game', partOfSpeech: 'noun', meaningVi: 'trò chơi' },
          { wordText: 'battle', partOfSpeech: 'noun', meaningVi: 'trận chiến' }
        ],
        objectives: [
          { objectiveType: 'TOPIC_WORD_COUNT', description: 'Tạo 3 topic words', targetValue: 3 },
          { objectiveType: 'CORE_GUESS_COUNT', description: 'Đoán core word 1 lần', targetValue: 1 }
        ]
      };
    }

    state.currentCoreIndex = Number.isFinite(Number(state.runtime?.activeCoreIndex)) ? Number(state.runtime.activeCoreIndex) : 0;
    state.guessed = false;
    state.revealedIndexes = [];

    document.getElementById('stageTitle').textContent = state.stage.name || 'Lex Raid';
    document.getElementById('stageSubtitle').textContent = state.stage.description || 'Boss Hunt';
    state.bossTheme = detectBossTheme();
    state.currentBossDetails = {
      name: state.stage?.boss?.name || 'Raincap Warden',
      element: state.stage?.boss?.elementType || 'SHADOW'
    };
    state.bossMaxHp = Number(state.stage?.boss?.baseHp || 100);
    state.bossMaxShield = Number(state.stage?.boss?.baseShield || 30);
    state.bossHp = state.bossMaxHp;
    state.bossShield = state.bossMaxShield;

    if (lexiconPromise) {
      await lexiconPromise.catch(() => null);
    }

    if(!applyBoardFromPayload(state.runtime?.board)){
      state.board = buildFallbackBoard(getActiveCoreWord(), state.stage.boardRows || 5, state.stage.boardCols || 7);
    }

    try{
      const userId = window.appApi.getCurrentUserId ? window.appApi.getCurrentUserId() : null;
      if(userId){
        const session = await window.appApi.startRaidSession({
          userId,
          stageId: state.stage.stageId || stageId,
          playMode: state.playMode === 'practice' ? 'PRACTICE' : 'CAMPAIGN',
          heroCode: state.unitCode || 'warrior'
        });
        state.raidSessionId = session?.raidSessionId || session?.id || null;
        if(session) {
          state.turn = Number(session.currentRound ?? 1);
          state.maxTurns = Number(session.maxTurns ?? state.stage?.turnLimit ?? 10);
          state.waveIndex = Number(session.waveIndex ?? 1);
          state.totalWaves = Number(session.totalWaves ?? 5);
          state.playerHp = Number(session.playerHp ?? state.playerHp);
          state.playerMaxHp = Number(session.playerMaxHp ?? state.playerMaxHp);
          state.previewMana = Number(session.manaValue ?? state.previewMana);
          state.bossHp = Number(session.bossHpRemaining ?? state.bossHp);
          state.bossShield = Number(session.bossShieldRemaining ?? state.bossShield);
          state.bossMaxHp = Math.max(1, state.bossHp);
          state.bossMaxShield = Math.max(0, state.bossShield);
          if (Array.isArray(session.encounterRoster) && session.encounterRoster.length) {
            state.serverEncounterRoster = session.encounterRoster;
          }
          if (Array.isArray(session.board) && session.board.length) {
            applyBoardFromPayload(session.board);
          }
          applyServerEnemyMetadata(state.waveIndex, session.currentEnemyCode, session.currentEnemyName);
          state.bossMechanicCode = session.bossMechanicCode || null;
          state.bossMechanicName = session.bossMechanicName || null;
          state.bossMechanicState = session.bossMechanicState || null;
          state.bossMechanicHint = session.bossMechanicHint || null;
          state.lastBossMechanicEvent = null;
        }
      } else {
        state.raidSessionId = null;
      }
    }catch(error){
      state.raidSessionId = null;
    }

    initEncounterPlan();
    if (!state.raidSessionId) {
      applyWaveEncounter(1, true);
    }
    state.hintCharges = getEffectiveChapterRules().freeHints;
    setPlayMode(state.playMode, { silent: true, skipTimer: true });

    await mountRaidRenderer(true);
    syncRendererState();
    setTimeout(()=>syncRendererState(), 80);

    renderCore();
    renderObjectives();
    renderRecent();
    renderSkillBar();
    fillBars();
    renderBoard(true);
    playFrameMonster(state.bossTheme, 'idle');
    const lexStatus = window.LexRaidBalance?.getLexiconStatus?.();
    if (lexStatus && lexStatus.status === 'DEGRADED_STARTER') {
      renderStatus('Đang dùng từ điển khởi đầu giới hạn (chưa tải được toàn bộ từ điển offline).', 'warning', {
        badge: 'Từ điển rút gọn',
        isPreview: true
      });
    }
    if (state.lockedStageBlocked) {
      const reqId = state.lockedStageBlocked.requestedStageId;
      const isMissing = state.lockedStageBlocked.reason === 'STAGE_NOT_FOUND';
      renderStatus(
        isMissing
          ? `Stage ${reqId} không tồn tại! Đã chuyển an toàn về Stage ${state.lockedStageBlocked.fallbackStageId}.`
          : `Stage ${reqId} chưa mở khóa trong Campaign! Đã chuyển an toàn về Stage ${state.lockedStageBlocked.fallbackStageId}.`,
        'warning',
        { badge: isMissing ? 'INVALID STAGE' : 'STAGE LOCKED', isPreview: !state.raidSessionId }
      );
      if (!isMissing) {
        const statusBox = document.querySelector('#raidStatus .inline-message');
        if (statusBox) {
          const pracLink = document.createElement('a');
          pracLink.href = `/app/minigame?stageId=${encodeURIComponent(reqId)}&mode=practice`;
          pracLink.className = 'pixel-btn pixel-btn--ghost';
          pracLink.style.marginLeft = '10px';
          pracLink.textContent = `Chơi Practice Stage ${reqId}`;
          statusBox.appendChild(pracLink);
        }
      }
    }
    // Start turn timer only after interactive board is mounted and rendered
    tickTimer(true);

    function disarmForfeitConfirm() {
      if (state.forfeitConfirmTimer) {
        clearTimeout(state.forfeitConfirmTimer);
        state.forfeitConfirmTimer = null;
      }
      state.forfeitArmed = false;
      const btn = document.getElementById('finishBattleBtn');
      if (btn) {
        btn.classList.remove('pixel-btn--confirm-armed');
        btn.innerHTML = '<i class="bi bi-flag" aria-hidden="true"></i> Kết Thúc';
      }
    }

    document.getElementById('submitWordBtn').onclick = () => { disarmForfeitConfirm(); playSwingSfx(); return submitWord(); };
    document.getElementById('guessCoreBtn').onclick = () => { disarmForfeitConfirm(); playSwingSfx(); return guessCoreWord(); };
    document.getElementById('clearPathBtn').onclick = () => { disarmForfeitConfirm(); resetSelection(); };
    document.getElementById('passTurnBtn')?.addEventListener('click', () => { disarmForfeitConfirm(); bossTurn('Bạn bỏ lượt, boss phản công.', 'PASS'); });
    document.getElementById('finishBattleBtn').onclick = () => {
      if (state.finished) return;
      if (!state.forfeitArmed) {
        state.forfeitArmed = true;
        const btn = document.getElementById('finishBattleBtn');
        if (btn) {
          btn.classList.add('pixel-btn--confirm-armed');
          btn.innerHTML = '<i class="bi bi-exclamation-triangle-fill" aria-hidden="true"></i> Xác nhận thoát?';
        }
        renderStatus('Bấm "Xác nhận thoát?" lần nữa trong 4 giây để kết thúc sớm trận đấu (hoặc nhấn Esc để hủy).', 'warning');
        state.forfeitConfirmTimer = setTimeout(disarmForfeitConfirm, 4000);
        return;
      }
      disarmForfeitConfirm();
      finishBattle(false);
    };
    window.addEventListener('blur', () => {
      state.dragging = false;
      state.lastHoveredKey = '';
      disarmForfeitConfirm();
    });
    window.addEventListener('glp:motionchange', () => renderSkillBar());
    document.getElementById('finishRetrySyncBtn')?.addEventListener('click', () => {
      if (state.raidSessionId) requestServerFinishConfirmation(state.lastFinishWin);
    });
    document.getElementById('cycleBossPreviewBtn')?.addEventListener('click', cyclePreviewBoss);
    document.getElementById('hintMeaningBtn')?.addEventListener('click', useMeaningHint);
    document.getElementById('hintRevealBtn')?.addEventListener('click', useRevealLetterHint);
    document.getElementById('boardRefreshBtn')?.addEventListener('click', refreshSolvableBoard);
    document.getElementById('modeCampaignBtn')?.addEventListener('click', () => setPlayMode('campaign'));
    document.getElementById('modePracticeBtn')?.addEventListener('click', () => setPlayMode('practice'));
    updateHintControls();

    // P8 Desktop Keyboard Play: A-Z picks next unused matching tile, Backspace pops, Enter attacks, Esc clears
    document.addEventListener('keydown', (e) => {
      if (state.finished || state.transitioning || state.isSubmitting) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (document.querySelector('#rpgActiveModal, #bossInfoModal.is-open, #finishOverlay.is-open')) return;

      if (e.key === 'Backspace') {
        if (state.selected.length) {
          e.preventDefault();
          state.selected.pop();
          renderWord();
          updateBoardSelection();
        }
        return;
      }
      if (e.key === 'Escape') {
        if (state.forfeitArmed) {
          e.preventDefault();
          disarmForfeitConfirm();
          renderStatus('Đã hủy yêu cầu kết thúc trận.', 'info');
          return;
        }
        if (state.selected.length) {
          e.preventDefault();
          resetSelection();
        }
        return;
      }
      if (e.key === 'Enter' && tag !== 'button' && tag !== 'a') {
        if (state.selected.length) {
          e.preventDefault();
          playSwingSfx();
          submitWord();
        }
        return;
      }
      if (/^[a-zA-Z]$/.test(e.key)) {
        const ch = e.key.toUpperCase();
        const usedKeys = new Set(state.selected.map((t) => boardKey(t.row, t.col)));
        for (let r = 0; r < state.board.length; r += 1) {
          for (let c = 0; c < (state.board[r]?.length || 0); c += 1) {
            if (String(state.board[r][c] || '').toUpperCase() === ch && !usedKeys.has(boardKey(r, c))) {
              e.preventDefault();
              addTileToPath(r, c);
              return;
            }
          }
        }
      }
    });

    // Initialize boss info modal with Escape close, focus trap, and focus return
    const bossInfoBtn = document.getElementById('bossInfoBtn');
    const bossInfoModal = document.getElementById('bossInfoModal');
    const closeBossInfoBtn = document.getElementById('closeBossInfoBtn');
    let lastBossModalTrigger = null;

    function getModalFocusable(container) {
      if (!container) return [];
      return Array.from(container.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'))
        .filter((el) => el.offsetParent !== null);
    }

    function openBossInfoModal() {
      if (!bossInfoModal) return;
      const theme = state.bossTheme || 'crabby';
      const lore = bossLore[theme] || {
        title: state.currentBossDetails?.name || 'Raincap Warden',
        desc: 'Quái vật canh giữ cổng Lex Raid. Hãy cẩn thận sức mạnh ma pháp của chúng.',
        element: state.currentBossDetails?.element || 'SHADOW'
      };

      document.getElementById('modalBossName').textContent = lore.title;
      document.getElementById('modalBossElement').textContent = lore.element;
      document.getElementById('modalBossDesc').textContent = lore.desc;

      const avatarImg = document.querySelector('.avatar-boss img');
      if (avatarImg) {
        document.getElementById('modalBossAvatar').src = avatarImg.src;
      }

      lastBossModalTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : bossInfoBtn;
      bossInfoModal.classList.add('is-open');
      pauseTimer(true);
      requestAnimationFrame(() => {
        (closeBossInfoBtn || getModalFocusable(bossInfoModal)[0])?.focus();
      });
    }

    function closeBossInfoModal() {
      if (!bossInfoModal || !bossInfoModal.classList.contains('is-open')) return;
      bossInfoModal.classList.remove('is-open');
      pauseTimer(false);
      if (lastBossModalTrigger && typeof lastBossModalTrigger.focus === 'function') {
        lastBossModalTrigger.focus();
      }
      lastBossModalTrigger = null;
    }

    if (bossInfoBtn && bossInfoModal) {
      bossInfoBtn.onclick = openBossInfoModal;
    }

    if (bossInfoModal && closeBossInfoBtn) {
      closeBossInfoBtn.onclick = closeBossInfoModal;
      bossInfoModal.onclick = (e) => {
        if (e.target === bossInfoModal) {
          closeBossInfoModal();
        }
      };
      document.addEventListener('keydown', (e) => {
        if (!bossInfoModal.classList.contains('is-open')) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          closeBossInfoModal();
          return;
        }
        if (e.key === 'Tab') {
          const focusables = getModalFocusable(bossInfoModal);
          if (!focusables.length) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      });
    }

    // Trap keyboard Tab navigation inside Finish Result dialog while open
    const finishOverlayEl = document.getElementById('finishOverlay');
    if (finishOverlayEl) {
      document.addEventListener('keydown', (e) => {
        if (!finishOverlayEl.classList.contains('is-open') || e.key !== 'Tab') return;
        const focusables = getModalFocusable(finishOverlayEl);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      });
    }

    if (isQaEnvironment()) {
      window.__LEX_RAID_TEST_HOOKS__ = {
        getActiveCoreWord: () => getActiveCoreWord(),
        getValidWords: () => allRuntimeWords(),
        getScore: () => state.score,
        getBossHp: () => state.bossHp,
        getBossShield: () => state.bossShield,
        getPlayerHp: () => state.playerHp,
        getTurn: () => state.turn,
        getCombo: () => state.combo,
        getUnitCode: () => state.unitCode,
        getRevealedCount: () => state.revealedIndexes.length,
        getRoyalGuard: () => state.royalGuardActive,
        getBossTheme: () => state.bossTheme,
        getSkillState: () => ({
          previewMana: state.previewMana,
          cooldowns: { ...state.skillCooldowns },
          activeSkillId: state.activeSkillId,
          royalGuardActive: state.royalGuardActive,
          soundEnabled: state.soundEnabled,
          skillDeck: state.skillDeck,
          bossStatuses: { ...state.bossStatuses }
        }),
        castSkill: (skillId) => castKnightSkill(skillId),
        cycleBossPreview: () => cyclePreviewBoss(),
        resetSceneActors: () => syncRendererState({ resetActors: true }),
        getRenderer: () => state.renderer?.renderer || null,
        isAnimationBusy: () => isBattleAnimationBusy(),
        isFinished: () => state.finished,
        isBackendMode: () => Boolean(state.raidSessionId),
        setLoadoutAndBoss: ({ unitCode, bossTheme } = {}) => {
          if (unitCode) state.unitCode = unitCode;
          if (bossTheme) state.bossTheme = bossTheme;
          syncRendererState();
          fillBars();
          renderSkillBar();
        },
        triggerBossTurn: () => bossTurn('Boss phản công (kiểm thử).'),
        isSubmitting: () => state.isSubmitting,
        isFallback: () => !state.raidSessionId,
        isValidWord: (w) => isValidWord(w),
        isTopicWord: (w) => isTopicWord(w),
        getDiscoveredWords: () => [...state.discoveredWords],
        getBoard: () => state.board.map((r) => [...r]),
        getHintCharges: () => state.hintCharges,
        useHintMeaning: () => useMeaningHint(),
        useHintReveal: () => useRevealLetterHint(),
        refreshBoard: () => refreshSolvableBoard(),
        speakWord: (w) => speakEnglishWord(w),
        setPlayMode: (m) => setPlayMode(m),
        getPlayMode: () => state.playMode,
        getChapterRules: () => getEffectiveChapterRules(),
        getWaveState: () => ({
          waveIndex: state.waveIndex,
          totalWaves: state.totalWaves,
          bossRarity: state.bossRarity,
          bossPhase: state.bossPhase,
          bossTheme: state.bossTheme,
          wavePlanThemes: state.wavePlan.map((w) => ({ waveIndex: w.waveIndex, theme: w.theme, rarity: w.rarity }))
        }),
        setChapterPreview: (ch) => {
          if (state.raidSessionId) return;
          if (!state.stage) state.stage = {};
          state.stage.chapterNo = Number(ch || 1);
          initEncounterPlan();
          applyWaveEncounter(1, true);
          state.hintCharges = getEffectiveChapterRules().freeHints;
          updateHintControls();
          parseStageChip();
          syncRendererState();
          fillBars();
          tickTimer(true);
        },
        getProgressionState: () => window.RaidProgressionStore?.loadState?.() || null,
        getLockedStageAttempt: () => state.lockedStageBlocked,
        advanceWaveForTest: () => triggerBossDeathAndNextWave(),
        triggerBossEntranceForTest: () => {
          if (state.raidSessionId) return null;
          applyWaveEncounter(5, true);
          fillBars();
          syncRendererState();
          return playBossEntrance(getCurrentWaveEntry(), true);
        }
      };
    }

    // Public arena bridge for Ascension Tower & Holy Paladin Cutscene Director
    window.__LEX_RAID_ARENA_BRIDGE__ = {
      getSessionId: () => state.raidSessionId || null,
      getUnitCode: () => state.unitCode || 'warrior',
      getBossInfo: () => ({
        name: document.getElementById('bossName')?.textContent?.trim() || state.stage?.boss?.name || 'Boss',
        portrait: window.RaidPhaserConfig?.bosses?.[state.bossTheme]?.portrait || '/ui/assets/ui/avatars/portrait-boss-captain.png'
      }),
      notify: (msg, tone = 'info') => renderStatus(msg, tone),
      playDodge: () => {
        if (state.renderer && typeof state.renderer.setState === 'function') {
          state.renderer.setState({ playDodge: true });
        }
      },
      setAscendedVisual: (active, turnsLeft) => {
        if (state.renderer && typeof state.renderer.setState === 'function') {
          state.renderer.setState({ ascendedActive: Boolean(active), turnsLeft: Number(turnsLeft || 0) });
        }
      },
      applyAscendedUltimateResult: ({ damage = 95, turnsLeft = 3 } = {}) => {
        if (state.renderer && typeof state.renderer.setState === 'function') {
          state.renderer.setState({ ascendedActive: true, turnsLeft });
        }
        if (!state.raidSessionId && !state.finished) {
          state.bossShield = 0;
          state.bossHp = Math.max(1, Number(state.bossHp || 100) - Number(damage || 95));
          state.score = Number(state.score || 0) + Number(damage || 95) * 4;
          fillBars();
        }
        renderStatus(`⚔️ Thiên Phạt Trảm gây ${damage} sát thương Thánh Quang! Duy trì dạng Thánh Kỵ Sĩ (${turnsLeft} lượt).`, 'success');
      }
    };
  }

  document.addEventListener('DOMContentLoaded', init);
})();