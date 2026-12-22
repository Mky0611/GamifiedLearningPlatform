(function () {
  const MODE_META = {
    LEX_RAID: {
      icon: '/ui/assets/ui/kibyra/icon26.png',
      href: '/app/minigame',
      badge: 'RPG CHÍNH',
      time: 'BẢNG 5×7',
      cta: 'Vào Đấu Boss',
      shortDesc: 'Ghép từ trên bảng 5×7, phá giáp Boss bằng biến thể hình thái và tung kỹ năng.'
    },
    VOLCARD: {
      icon: '/ui/assets/ui/kibyra/icon32.png',
      href: '/app/volcard',
      badge: 'FLASHCARD',
      time: 'CEFR & IT',
      cta: 'Mở Cổ Thư',
      shortDesc: 'Học nhanh từ vựng CEFR & thuật ngữ IT kèm phát âm và kiểm tra Recall.'
    },
    QUIZ: {
      icon: '/ui/assets/ui/kibyra/icon37.png',
      href: '/app/quiz',
      badge: 'MASTERY',
      time: 'SQL SRS',
      cta: 'Làm Quiz',
      shortDesc: 'Trắc nghiệm tốc độ cao, tự động đồng bộ tiến độ ôn tập vào hàng đợi SRS.'
    },
    CODE_PUZZLE: {
      icon: '/ui/assets/ui/kibyra/icon27.png',
      href: '/app/code-puzzle',
      badge: 'LOGIC IT',
      time: 'TƯ DUY',
      cta: 'Giải Code',
      shortDesc: 'Đọc nhanh đoạn mã, đoán kết quả và rèn tư duy lập trình.'
    },
    MEMORY: {
      icon: '/ui/assets/ui/kibyra/icon35.png',
      href: '/app/memory',
      badge: 'TRÍ NHỚ',
      time: 'THƯ GIÃN',
      cta: 'Mở Thẻ',
      shortDesc: 'Lật thẻ tìm cặp từ khớp nhau để ghi nhớ mặt chữ tự nhiên.'
    },
    SPEED_MATH: {
      icon: '/ui/assets/ui/kibyra/icon59.png',
      href: '/app/speed-math',
      badge: 'PHẢN XẠ',
      time: '60 GIÂY',
      cta: 'Đua Tốc Độ',
      shortDesc: 'Khởi động não bộ siêu tốc và giữ chuỗi combo tập trung.'
    }
  };

  const CORE_ORDER = ['LEX_RAID', 'VOLCARD', 'QUIZ'];

  function gameCard(game) {
    const code = String(game.code || '').toUpperCase();
    const meta = MODE_META[code] || {
      icon: '/ui/assets/imgs/logo-mark.png',
      href: '/app/home',
      badge: game.gameType || 'MODE',
      time: 'NHANH',
      cta: 'Chơi ngay',
      shortDesc: game.description || 'Chế độ học tương tác.'
    };
    const isMain = code === 'LEX_RAID';
    const title = window.appApi.escapeHtml(game.name || code);
    const desc = window.appApi.escapeHtml(meta.shortDesc || game.description || '');
    return `
      <article class="soft-card feature-card ${isMain ? 'is-flagship' : ''}" data-code="${window.appApi.escapeHtml(code)}">
        <div class="feature-card__art">
          <img src="${meta.icon}" alt="" width="48" height="48">
          <span class="feature-card__badge">${window.appApi.escapeHtml(meta.badge)}</span>
        </div>
        <div>
          <h3 class="feature-card__title">${title}</h3>
          <p class="feature-card__desc">${desc}</p>
        </div>
        <div class="feature-card__actions">
          <span class="feature-card__time">${window.appApi.escapeHtml(meta.time)}</span>
          <a class="pixel-btn ${isMain ? 'pixel-btn--primary' : 'pixel-btn--wood'}" href="${meta.href}">${meta.cta}</a>
        </div>
      </article>`;
  }

  function renderGames(games) {
    const el = document.getElementById('featuredGamesGrid');
    if (!el) return;
    if (el.dataset.v4Story === 'true') {
      // V4 scroll-story keeps handcrafted HD-2D alternating bands; annotate live availability only.
      const incoming = Array.isArray(games) && games.length ? games : [];
      el.dataset.liveCount = String(incoming.length);
      return;
    }
    const defaults = [
      { code: 'LEX_RAID', name: 'Lex Raid · Đấu Boss' },
      { code: 'VOLCARD', name: 'Cổ Thư Volcard' },
      { code: 'QUIZ', name: 'Quiz & Mastery' }
    ];
    const incoming = Array.isArray(games) && games.length ? games : [];
    const byCode = new Map(incoming.map((g) => [String(g.code || '').toUpperCase(), g]));
    const coreGames = CORE_ORDER.map((code, idx) => byCode.get(code) || defaults[idx]);
    el.innerHTML = coreGames.map(gameCard).join('');
  }

  function renderLeaderboard(users, mode = 'live') {
    const el = document.getElementById('leaderboardList');
    if (!el) return;
    if (mode === 'loading') {
      el.innerHTML = '<div class="empty-state" style="padding:18px;text-align:center">Đang tải bảng vinh danh từ máy chủ...</div>';
      return;
    }
    if (mode === 'offline') {
      el.innerHTML = `
        <div class="inline-message" data-tone="preview" style="margin-bottom:10px;font-size:0.82rem">
          <span><i class="bi bi-wifi-off"></i> Không tải được bảng xếp hạng trực tuyến. Đang hiển thị chế độ ngoại tuyến.</span>
          <button type="button" class="pixel-chip-btn" id="homeRetryOverviewBtn" style="margin-left:auto"><i class="bi bi-arrow-clockwise"></i> Thử lại</button>
        </div>`;
      document.getElementById('homeRetryOverviewBtn')?.addEventListener('click', () => refreshHomeData());
      return;
    }
    const list = Array.isArray(users) ? users.slice(0, 5) : [];
    if (!list.length) {
      el.innerHTML = '<div class="empty-state" style="padding:18px;text-align:center">Chưa có hiệp sĩ trên bảng vinh danh. Hãy hoàn thành trận Đấu Boss hoặc Quiz đầu tiên!</div>';
      return;
    }
    el.innerHTML = list
      .map(
        (user, index) => `
      <div class="leaderboard-item" data-rank="${index + 1}">
        <div class="leaderboard-rank">#${index + 1}</div>
        <div style="min-width:0">
          <strong style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${window.appApi.escapeHtml(user.displayName || user.username)}</strong>
          <div class="small-muted">@${window.appApi.escapeHtml(user.username || 'player')}</div>
        </div>
        <div style="text-align:right">
          <span class="level-pill">Lv ${Number(user.levelCurrent || 1)}</span>
          <div class="small-muted" style="margin-top:4px">${Number(user.xpTotal || 0).toLocaleString('vi-VN')} XP</div>
        </div>
      </div>`
      )
      .join('');
  }

  function renderRecommendedStage(stage) {
    const card = document.getElementById('recommendedStageCard');
    const grid = document.getElementById('stagePreviewGrid');
    if (!card || !grid) return;
    const data = stage || {
      stageId: 1,
      chapterNo: 1,
      name: 'Bến Cảng Khởi Đầu',
      description: 'Cua Khổng Lồ Crabby đang trấn giữ cổng cảng. Ghép từ tiếng Anh để phá giáp và mở khóa Arcane Mage!',
      boss: { name: 'Crabby' },
      boardRows: 5,
      boardCols: 7,
      difficulty: 'CHAPTER 1'
    };
    const href = `/app/minigame?stageId=${data.stageId || 1}`;
    card.innerHTML = `
      <div class="hero-panel__content">
        <div class="hero-stage-top">
          <div>
            <span class="section-kicker"><i class="bi bi-lightning-charge-fill" aria-hidden="true"></i> Nhiệm Vụ Đề Xuất</span>
            <div class="hero-stage-name">${window.appApi.escapeHtml(data.name)}</div>
          </div>
          <img class="hero-boss-avatar" src="/ui/assets/ui/avatars/portrait-boss-crabby.png" alt="Boss ${window.appApi.escapeHtml(data.boss?.name || 'Crabby')}" width="72" height="72">
        </div>
        <p class="hero-stage-desc">${window.appApi.escapeHtml(data.description || 'Sẵn sàng bước vào trận đánh từ vựng 5 đợt quái.')}</p>
        <div class="hero-stage-tags">
          <span class="hero-stage-tag">Boss: ${window.appApi.escapeHtml(data.boss?.name || 'Crabby')}</span>
          <span class="hero-stage-tag">Bảng ${data.boardRows || 5}×${data.boardCols || 7}</span>
          <span class="hero-stage-tag">5 Đợt Quái</span>
        </div>
        <div class="hero-stage-loot">
          <div><span>Thưởng Ải</span><strong>+XP &amp; Xu</strong></div>
          <div><span>Tiến Hóa</span><strong>+2 SP Đầu</strong></div>
          <div><span>Chế Độ</span><strong>Chiến Dịch</strong></div>
        </div>
        <div class="hero-actions-row">
          <a class="pixel-btn pixel-btn--primary" href="${href}"><i class="bi bi-controller" aria-hidden="true"></i> Khiêu Chiến Ngay</a>
          <a class="pixel-btn pixel-btn--wood" href="/app/account?tab=chapters">Bản Đồ Ải</a>
        </div>
      </div>`;

    grid.innerHTML = `
      <article class="soft-card stage-preview-card">
        <span class="badge-soft"><i class="bi bi-diagram-3-fill" aria-hidden="true"></i> Vòng Lặp Học &amp; Tiến Hóa</span>
        <h3 style="margin:2px 0 0;font-weight:800;font-size:1.08rem;color:var(--text-primary)">Từ Vựng → Đấu Boss → Quiz → Mastery</h3>
        <div class="loop-steps">
          <div class="loop-step"><span>01 · CHIẾN THUẬT</span><strong>Ghép từ 5×7 &amp; biến thể</strong></div>
          <div class="loop-step"><span>02 · PHÁ GIÁP</span><strong>Đòn hình thái &amp; Kỹ năng</strong></div>
          <div class="loop-step"><span>03 · GHI NHỚ</span><strong>Quiz &amp; SQL Recall SRS</strong></div>
        </div>
        <p class="muted" style="margin:0;font-size:0.86rem">4 lớp nhân vật · 27 kỹ năng Lv 1–3 · tiến độ từ vựng đồng bộ trực tiếp vào Sảnh Anh Hùng.</p>
        <div class="stage-preview-card__footer">
          <a class="pixel-btn pixel-btn--primary" href="/app/account?tab=mastery">Ôn Recall Ngay</a>
          <a class="pixel-btn pixel-btn--wood" href="/app/account">Sảnh Anh Hùng</a>
        </div>
      </article>`;
  }

  function applyHeroSpriteClass(heroCode, anim = 'is-idle') {
    const sprite = document.getElementById('homeHeroSprite');
    if (!sprite) return;
    const safeHero = ['warrior', 'archer', 'lancer', 'arcane_mage'].includes(heroCode) ? heroCode : 'warrior';
    const switched = sprite.dataset.heroCode && sprite.dataset.heroCode !== safeHero;
    sprite.dataset.heroCode = safeHero;
    sprite.className = `pixel-unit pixel-unit--${safeHero} ${anim}`;
    if (switched && !window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      void sprite.offsetWidth;
      sprite.classList.add('is-swapping');
    }
    document.querySelectorAll('[data-hero-pick]').forEach((btn) => {
      const active = btn.dataset.heroPick === safeHero;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      const stateEl = btn.querySelector('.s3-hero-pick-card__state');
      if (stateEl) stateEl.textContent = active ? 'Đang chọn' : 'Chọn';
      const tileSprite = btn.querySelector('.pixel-unit');
      if (tileSprite) {
        const tileCode = btn.dataset.heroPick || 'warrior';
        tileSprite.className = `pixel-unit pixel-unit--${tileCode} ${active ? anim : 'is-idle'}`;
      }
    });
  }

  function renderPlayerDock(profileOverride = null) {
    const auth = window.appApi.getAuth();
    const prog = window.RaidProgressionStore?.loadState?.() || null;
    const prefs = window.appApi.getAccountPreferences() || {};
    const heroCode = prog?.selectedHero || prefs.unitCode || 'warrior';
    applyHeroSpriteClass(heroCode, 'is-idle');

    const greetingEl = document.getElementById('heroGreeting');
    const quickAuthBtn = document.getElementById('heroQuickAuthBtn');
    const joinBtn = document.getElementById('leaderboardJoinBtn');
    const nameEl = document.getElementById('homePlayerName');
    const lvEl = document.getElementById('homeLevelBadge');
    const xpFill = document.getElementById('homeXpFill');
    const statsEl = document.getElementById('homePlayerStats');

    if (auth) {
      const display = auth.displayName || auth.username || 'Hiệp Sĩ';
      if (greetingEl) {
        greetingEl.textContent = `Chào ${display}, săn Boss tiếp thôi!`;
      }
      if (quickAuthBtn) quickAuthBtn.style.display = 'none';
      if (joinBtn) {
        joinBtn.textContent = 'Hồ sơ của bạn →';
        joinBtn.onclick = () => { location.href = '/app/account'; };
      }
      const lv = Number(profileOverride?.levelCurrent ?? auth.levelCurrent ?? 1);
      const xp = Number(profileOverride?.xpTotal ?? auth.xpTotal ?? 0);
      const coins = Number(profileOverride?.coins ?? auth.coins ?? 0);
      const sp = prog?.skillPoints ?? 3;
      const pct = profileOverride?.levelProgressPercent !== undefined
        ? Math.max(8, Math.min(100, Number(profileOverride.levelProgressPercent)))
        : Math.max(12, (xp % 100));
      if (nameEl) nameEl.textContent = display;
      if (lvEl) lvEl.textContent = `Lv ${lv}`;
      if (xpFill) xpFill.style.width = `${pct}%`;
      if (statsEl) statsEl.textContent = `${xp.toLocaleString('vi-VN')} XP · ${coins.toLocaleString('vi-VN')} Xu · ${sp} SP`;
    } else {
      if (greetingEl) {
        greetingEl.innerHTML = 'Học Tiếng Anh<br>Như Chơi Game RPG';
      }
      if (quickAuthBtn) quickAuthBtn.style.display = '';
      if (joinBtn) {
        joinBtn.textContent = 'Đăng nhập ghi danh →';
        joinBtn.onclick = () => window.appApi.openAuthModal?.('login');
      }
      const sp = prog?.skillPoints ?? 3;
      const solved = prog?.learningStats?.validWordsSolved ?? 0;
      if (nameEl) nameEl.textContent = 'Chế độ Khách (Chơi thử ngay)';
      if (lvEl) lvEl.textContent = 'Lv 1';
      if (xpFill) xpFill.style.width = `${Math.min(100, 22 + solved * 4)}%`;
      if (statsEl) statsEl.textContent = `${sp} Điểm Kỹ Năng · Đã giải ${solved} từ · Bấm nhân vật để thử đòn!`;
    }
  }

  function updateServerStatusPill(health) {
    const pill = document.getElementById('homeServerPill');
    const txt = document.getElementById('homeServerText');
    const statusBox = document.getElementById('homeStatus');
    if (!pill || !txt) return;
    const isSqlAuth = window.appApi.isBackendConnected();
    if (isSqlAuth && health.online) {
      pill.setAttribute('data-mode', 'sql');
      txt.textContent = 'SQL Server Live · Đã đồng bộ';
      if (statusBox) statusBox.innerHTML = '';
    } else if (health.online && health.databaseConnected) {
      pill.setAttribute('data-mode', 'online');
      txt.textContent = 'SQL Server Sẵn Sàng · Đăng nhập để lưu';
      if (statusBox) statusBox.innerHTML = '';
    } else {
      pill.setAttribute('data-mode', 'demo');
      txt.textContent = 'Chế Độ Demo · Chơi ngay không cần đăng nhập';
      if (statusBox) statusBox.innerHTML = '';
    }
  }

  function bindInteractiveDock() {
    const stageBtn = document.getElementById('companionSpriteBtn');
    let attacking = false;
    stageBtn?.addEventListener('click', () => {
      if (attacking) return;
      attacking = true;
      const activeBtn = document.querySelector('[data-hero-pick].is-active');
      const hero = activeBtn?.dataset.heroPick || 'warrior';
      applyHeroSpriteClass(hero, 'is-attack');
      const pop = document.createElement('span');
      pop.className = 'companion-float-xp';
      pop.textContent = 'READY!';
      stageBtn.appendChild(pop);
      setTimeout(() => pop.remove(), 700);
      setTimeout(() => {
        applyHeroSpriteClass(hero, 'is-idle');
        attacking = false;
      }, 620);
    });

    document.querySelectorAll('[data-hero-pick]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const hero = btn.dataset.heroPick || 'warrior';
        const unlocked = window.RaidProgressionStore?.isHeroUnlocked?.(hero) ?? hero !== 'arcane_mage';
        applyHeroSpriteClass(hero, 'is-attack');
        setTimeout(() => applyHeroSpriteClass(hero, 'is-idle'), 580);
        if (unlocked) {
          const prevPref = window.appApi.getAccountPreferences() || {};
          const prevHero = prevPref.unitCode || 'warrior';
          window.RaidProgressionStore?.selectHero?.(hero);
          window.appApi.saveAccountPreferences({ ...prevPref, unitCode: hero, selectedUnitCode: hero });
          if (window.appApi.isBackendConnected?.()) {
            try {
              const userId = window.appApi.getCurrentUserId();
              await window.appApi.saveAccountLoadout({
                userId,
                unitCode: hero,
                selectedUnitCode: hero,
                avatarCode: prevPref.avatarCode || 'avatar1',
                selectedAvatarKey: window.appApi.toDbAvatarKey(prevPref.avatarCode || 'avatar1')
              });
              const heroLabel = btn.querySelector('strong')?.textContent?.trim() || btn.textContent.trim();
              window.appApi.showGameToast?.({
                title: `Đã đồng bộ ${heroLabel} (SQL)`,
                message: 'Lớp nhân vật đã được lưu lên SQL Server và sẵn sàng xuất chiến!',
                tone: 'success',
                icon: '/ui/assets/ui/kibyra/icon17.png',
                duration: 2400
              });
            } catch (err) {
              window.RaidProgressionStore?.selectHero?.(prevHero);
              window.appApi.saveAccountPreferences({ ...prevPref, unitCode: prevHero, selectedUnitCode: prevHero });
              applyHeroSpriteClass(prevHero, 'is-idle');
              window.appApi.showGameToast?.({
                title: 'Không thể lưu lớp nhân vật',
                message: err?.message || 'Lỗi kết nối SQL Server, đã khôi phục lựa chọn trước.',
                tone: 'warning',
                icon: '/ui/assets/ui/kibyra/icon36.png',
                duration: 3000
              });
            }
          } else {
            const heroLabel = btn.querySelector('strong')?.textContent?.trim() || btn.textContent.trim();
            window.appApi.showGameToast?.({
              title: `Đã chọn ${heroLabel}`,
              message: 'Sẵn sàng mang bộ kỹ năng này vào Đấu Boss!',
              tone: 'success',
              icon: '/ui/assets/ui/kibyra/icon17.png',
              duration: 2200
            });
          }
        } else {
          window.appApi.showGameToast?.({
            title: 'Arcane Mage đang khóa (Xem trước)',
            message: 'Vượt Ải 1 & giải ít nhất 1 từ Chủ đề để mở khóa chính thức!',
            tone: 'info',
            icon: '/ui/assets/ui/kibyra/icon36.png',
            duration: 3000
          });
        }
      });
    });

    document.getElementById('heroQuickAuthBtn')?.addEventListener('click', () => {
      window.appApi.openAuthModal?.('login');
    });

    // V4 Interactive Flashcard Recall Preview
    const previewCard = document.getElementById('v4PreviewFlashcard');
    if (previewCard) {
      previewCard.addEventListener('click', () => {
        const hidden = previewCard.classList.toggle('is-hidden-meaning');
        previewCard.setAttribute('aria-pressed', hidden ? 'true' : 'false');
        const meaning = document.getElementById('v4PreviewMeaning');
        const hint = document.getElementById('v4PreviewHint');
        if (meaning) meaning.textContent = hidden ? 'Đang ẩn nghĩa (Recall)' : 'n. thuật toán';
        if (hint) hint.textContent = hidden ? 'Bấm lại để kiểm tra đáp án' : 'Bấm thẻ để ẩn / hiện nghĩa (Recall)';
      });
    }

    // V4 Interactive Quiz Preview
    const previewQuiz = document.getElementById('v4PreviewQuiz');
    if (previewQuiz) {
      previewQuiz.querySelectorAll('[data-preview-opt]').forEach((opt) => {
        opt.addEventListener('click', () => {
          previewQuiz.querySelectorAll('[data-preview-opt]').forEach((b) => b.classList.remove('is-correct', 'is-wrong'));
          const ok = opt.dataset.previewOpt === 'ok';
          opt.classList.add(ok ? 'is-correct' : 'is-wrong');
          const fb = document.getElementById('v4PreviewQuizFb');
          if (fb) {
            fb.textContent = ok
              ? 'Chính xác! +12 XP · Lịch ôn SM-2 tiếp theo: 4 ngày.'
              : 'Chưa đúng — "Deploy" là triển khai ứng dụng lên hệ thống.';
            fb.style.color = ok ? '#86efac' : '#fecaca';
          }
        });
      });
    }
  }

  function isReducedMotion() {
    return document.documentElement.dataset.motion === 'reduced' || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  }

  function initScrollStoryMotion() {
    const reveals = Array.from(document.querySelectorAll('.v4-reveal'));
    if (isReducedMotion() || !('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('is-visible'));
    } else {
      document.documentElement.classList.add('v4-anim-ready');
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
      );
      reveals.forEach((el) => io.observe(el));
    }

    const layers = Array.from(document.querySelectorAll('[data-parallax]'));
    if (!layers.length) return;
    let ticking = false;
    const updateParallax = () => {
      ticking = false;
      if (isReducedMotion()) {
        layers.forEach((l) => { l.style.transform = ''; });
        return;
      }
      const vh = window.innerHeight || 900;
      for (const layer of layers) {
        const band = layer.closest('.v4-band');
        if (!band) continue;
        const rect = band.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) continue;
        const speed = Number(layer.dataset.parallax || 0.1);
        const offset = Math.max(-36, Math.min(36, (rect.top + rect.height / 2 - vh / 2) * speed));
        layer.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      }
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateParallax);
      }
    }, { passive: true });
    updateParallax();
  }

  let homeRefreshEpoch = 0;

  async function refreshHomeData() {
    const myEpoch = ++homeRefreshEpoch;
    const health = await window.appApi.checkServerHealth(true);
    await window.appApi.syncAuthSession?.();
    if (myEpoch !== homeRefreshEpoch) return;
    updateServerStatusPill(health);
    renderPlayerDock();

    const auth = window.appApi.getAuth();
    const capturedEpoch = window.appApi.getAuthEpoch?.() ?? 0;
    const capturedUserId = Number(auth?.userId || 0);
    const capturedToken = auth?.accessToken || null;
    if (auth?.userId && health.online) {
      Promise.allSettled([
        window.appApi.getAccountProfile(auth.userId),
        window.appApi.isBackendConnected() ? window.appApi.getProgression() : Promise.resolve(null)
      ]).then(([profRes, progRes]) => {
        if (myEpoch !== homeRefreshEpoch) return;
        const latestAuth = window.appApi.getAuth();
        const latestEpoch = window.appApi.getAuthEpoch?.() ?? 0;
        if (!latestAuth || latestEpoch !== capturedEpoch || Number(latestAuth.userId || 0) !== capturedUserId || (latestAuth.accessToken || null) !== capturedToken) {
          return;
        }
        const profile = profRes.status === 'fulfilled' ? profRes.value : null;
        const snap = progRes.status === 'fulfilled' ? progRes.value : null;
        if (snap) {
          window.RaidProgressionStore?.hydrateFromServerSnapshot?.(snap, null);
        }
        if (profile) {
          latestAuth.levelCurrent = profile.levelCurrent;
          latestAuth.xpTotal = profile.xpTotal;
          latestAuth.coins = profile.coins;
          latestAuth.streakDays = profile.streakDays;
          window.appApi.saveAuth(latestAuth);
          window.appApi.renderNavUser();
        }
        renderPlayerDock(profile);
      });
    }

    try {
      const overview = await window.appApi.getHomeOverview();
      if (myEpoch !== homeRefreshEpoch) return;
      renderGames(overview?.featuredGames || []);
      renderLeaderboard(overview?.leaderboardPreview || [], 'live');
      renderRecommendedStage(overview?.recommendedStage || null);
    } catch (_) {
      if (myEpoch !== homeRefreshEpoch) return;
      renderGames([]);
      renderLeaderboard([], 'offline');
      renderRecommendedStage(null);
    }
  }

  function init() {
    window.appApi.renderNavUser();
    window.appApi.bindMobileNav();
    bindInteractiveDock();
    initScrollStoryMotion();
    renderPlayerDock();
    renderGames([]);
    renderLeaderboard([], 'loading');
    renderRecommendedStage(null);
    refreshHomeData();
    window.addEventListener('glp:auth-changed', () => refreshHomeData());
  }

  document.addEventListener('DOMContentLoaded', init);
})();
