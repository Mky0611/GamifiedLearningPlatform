/**
 * LexRaid Cinematic Cutscene Director — Data-Driven 7-Act 18.5s Pixel Anime Short Film Engine
 * Phase 1 Hero: Knight -> Thánh Kỵ Sĩ (Holy Paladin · Thiên Phạt Trảm)
 * Features:
 *  - 6-Frame Step-by-Step Transformation (Base Knight -> Cracked Armor -> Golden Wings -> Celestial Blade)
 *  - 2-Stage Animated Close-Up Cut-In Banner (Shadowed Visor Lightning Crack -> Blazing Cyan-Gold Eyes)
 *  - Multi-Slash Choreography (Triple Phantom X-Slash + Sakuga Impact Frame)
 *  - 48-Shard Voronoi Space Fracture & Cosmic Void Shatter
 *  - Synchronized 18.5s Stereo Symphonic Orchestra Track + Live Web Audio SFX
 *  - Accessible Skip (Space/Escape), Full 18.5s vs Fast 4.5s toggle, & WCAG Reduced Motion fallback
 */
(function () {
  const SPEED_PREF_KEY = 'glp.cutsceneMode'; // 'full' | 'fast'

  const CUTSCENE_CATALOG = {
    warrior: {
      heroCode: 'warrior',
      ascendedCode: 'holy_paladin',
      title: 'THIÊN PHẠT TRẢM',
      subtitle: 'THÁNH KỴ SĨ · JUDGMENT OF LEXICON · AOE',
      shatterCaption: 'HOLY SPACE FRACTURE · THÁNH QUANG PHÁ GIÁP!',
      accentHex: '#FDE047',
      secondaryHex: '#C084FC',
      bannerStart: '#1B1035',
      bannerMid: '#4A1228',
      bannerEnd: '#7C2D12',
      cellSize: 256,
      transformStripUrl: '/ui/assets/units/paladin/transform_strip.png',
      combatStripUrl: '/ui/assets/units/paladin/combat_strip.png',
      cutinPreUrl: '/ui/assets/cutins/paladin_cutin_pre.jpg',
      cutinIgniteUrl: '/ui/assets/cutins/paladin_cutin_ignite.jpg',
      bgUrl: '/ui/assets/backgrounds/v7/winter_boss_citadel.jpg',
      scoreUrl: '/ui/assets/audio/paladin_ascension_18s.wav',
      videoUrl: '/ui/assets/video/paladin_ascension_60fps.mp4',
      posterUrl: '/ui/assets/cutins/paladin_cutin_ignite.jpg',
      fullDurationSec: 19.7,
      fastDurationSec: 9.8
    }
  };

  function isReducedMotion() {
    if (window.LexSeason && typeof window.LexSeason.isReducedMotion === 'function') {
      return Boolean(window.LexSeason.isReducedMotion());
    }
    if (document.documentElement?.dataset?.motion === 'reduced') return true;
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  }

  function getSpeedMode() {
    try {
      return localStorage.getItem(SPEED_PREF_KEY) === 'fast' ? 'fast' : 'full';
    } catch (_) {
      return 'full';
    }
  }

  function setSpeedMode(mode) {
    const clean = mode === 'fast' ? 'fast' : 'full';
    try {
      localStorage.setItem(SPEED_PREF_KEY, clean);
    } catch (_) {}
    return clean;
  }

  function loadImage(url) {
    return new Promise((resolve) => {
      if (!url) return resolve(null);
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = url;
    });
  }

  function buildShards(W, H) {
    const shards = [];
    const cols = 6, rows = 4;
    const pts = [];
    for (let r = 0; r <= rows; r++) {
      pts[r] = [];
      for (let c = 0; c <= cols; c++) {
        const bx = (c / cols) * W;
        const by = (r / rows) * H;
        const jx = (c === 0 || c === cols) ? 0 : (Math.random() - 0.5) * (W / cols) * 0.45;
        const jy = (r === 0 || r === rows) ? 0 : (Math.random() - 0.5) * (H / rows) * 0.45;
        pts[r][c] = { x: bx + jx, y: by + jy };
      }
    }
    const cx = W * 0.56, cy = H * 0.48;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p0 = pts[r][c], p1 = pts[r][c + 1], p2 = pts[r + 1][c + 1], p3 = pts[r + 1][c];
        for (const poly of [[p0, p1, p2], [p0, p2, p3]]) {
          const mx = (poly[0].x + poly[1].x + poly[2].x) / 3;
          const my = (poly[0].y + poly[1].y + poly[2].y) / 3;
          const dx = mx - cx, dy = my - cy;
          const dist = Math.hypot(dx, dy) + 1;
          shards.push({
            poly, mx, my,
            vx: (dx / dist) * (130 + Math.random() * 250),
            vy: (dy / dist) * (100 + Math.random() * 210) - 24,
            rotSpeed: (Math.random() - 0.5) * 3.1,
            delay: (dist / Math.max(W, 1)) * 0.28
          });
        }
      }
    }
    return shards;
  }

  function ensureOverlayDom() {
    let root = document.getElementById('lexCutsceneCinema');
    if (root) return root;
    root = document.createElement('div');
    root.id = 'lexCutsceneCinema';
    root.className = 'lex-cutscene-overlay';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Hoạt ảnh kỹ năng Thăng Hoa');
    root.hidden = true;
    root.innerHTML = `
      <div class="lex-cutscene-stage">
        <video id="lexCutsceneVideo" playsinline preload="metadata" hidden></video>
        <canvas id="lexCutsceneCanvas" width="960" height="540"></canvas>
        <div class="lex-cutscene-damage-callout" id="lexCutsceneDamageCallout" aria-live="polite"></div>
        <div class="lex-cutscene-hud-top">
          <span class="lex-cutscene-act-pill" id="lexCutsceneActLabel">CẢNH 1/3 · NGẨNG ĐẦU &amp; ÁNH SÁNG XOẸT MẮT</span>
          <div class="lex-cutscene-controls">
            <button type="button" class="lex-cutscene-btn" id="lexCutsceneModeBtn" title="Chuyển tốc độ 1.0× hoặc Nhanh 1.75×">🎬 Phim 60fps</button>
            <button type="button" class="lex-cutscene-btn" id="lexCutsceneMuteBtn" title="Bật/tắt âm thanh">🔊 Âm thanh</button>
            <button type="button" class="lex-cutscene-btn lex-cutscene-btn--skip" id="lexCutsceneSkipBtn" aria-label="Bỏ qua hoạt ảnh">Bỏ qua (Space) ⏭</button>
          </div>
        </div>
        <div class="lex-cutscene-progress"><div class="lex-cutscene-progress__fill" id="lexCutsceneProgressFill"></div></div>
      </div>
    `;
    document.body.appendChild(root);
    return root;
  }

  let activeRun = null;

  async function play(heroCode = 'warrior', opts = {}) {
    const cfg = CUTSCENE_CATALOG[heroCode] || CUTSCENE_CATALOG.warrior;
    if (activeRun) activeRun.cancel();

    const prevFocus = document.activeElement;
    const damageNum = Number(opts.damage || 9999);
    const bossName = String(opts.bossName || 'Boss');
    const bossPortraitUrl = opts.bossPortrait || '/ui/assets/ui/avatars/portrait-boss-captain.png';
    const reduced = isReducedMotion();
    const speedMode = opts.forceMode || getSpeedMode();
    const isFast = speedMode === 'fast';

    const root = ensureOverlayDom();
    const video = root.querySelector('#lexCutsceneVideo');
    const canvas = root.querySelector('#lexCutsceneCanvas');
    const damageCallout = root.querySelector('#lexCutsceneDamageCallout');
    const ctx = canvas.getContext('2d');
    const actLabel = root.querySelector('#lexCutsceneActLabel');
    const progFill = root.querySelector('#lexCutsceneProgressFill');
    const skipBtn = root.querySelector('#lexCutsceneSkipBtn');
    const modeBtn = root.querySelector('#lexCutsceneModeBtn');
    const muteBtn = root.querySelector('#lexCutsceneMuteBtn');
    const W = canvas.width, H = canvas.height;

    modeBtn.textContent = isFast ? '⚡ Nhanh 1.75×' : '🎬 Phim 60fps';
    muteBtn.textContent = window.LexRaidSound?.isMuted?.() ? '🔇 Đã tắt' : '🔊 Âm thanh';
    if (damageCallout) {
      damageCallout.classList.remove('is-visible');
      damageCallout.textContent = '';
    }

    root.hidden = false;
    requestAnimationFrame(() => skipBtn.focus());

    // WCAG Reduced Motion Safe Calm Showcase (1.8s cross-fade, zero rapid flashing)
    if (reduced) {
      if (video) { video.pause(); video.hidden = true; }
      canvas.hidden = false;
      const [cbImg, cutIgnite] = await Promise.all([
        loadImage(cfg.combatStripUrl),
        loadImage(cfg.cutinIgniteUrl)
      ]);
      actLabel.textContent = `THĂNG HOA · ${cfg.title} (Reduced Motion)`;
      ctx.fillStyle = '#090d1a';
      ctx.fillRect(0, 0, W, H);
      if (cutIgnite) {
        ctx.globalAlpha = 0.45;
        ctx.drawImage(cutIgnite, 0, 0, W, H);
        ctx.globalAlpha = 1;
      }
      if (cbImg) {
        ctx.drawImage(cbImg, 7 * 256, 0, 256, 256, W * 0.24 - 115, H * 0.52 - 115, 230, 230);
      }
      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 36px "Be Vietnam Pro", system-ui';
      ctx.fillText(cfg.title, W * 0.46, H * 0.44);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '700 16px "Be Vietnam Pro", system-ui';
      ctx.fillText(`${cfg.subtitle}`, W * 0.46, H * 0.53);
      ctx.fillStyle = '#6EE7B7';
      ctx.font = '900 28px "Be Vietnam Pro", system-ui';
      ctx.fillText(`-${damageNum.toLocaleString('en-US')} HOLY CRIT · ${bossName}`, W * 0.46, H * 0.66);
      progFill.style.width = '100%';
      window.LexRaidSound?.playAscendChime?.();
      return new Promise((resolve) => {
        const done = () => {
          clearTimeout(timer);
          document.removeEventListener('keydown', onKey);
          root.hidden = true;
          activeRun = null;
          if (prevFocus && prevFocus.focus) prevFocus.focus();
          resolve({ completed: true, skipped: false, reduced: true });
        };
        const onKey = (e) => { if (e.key === 'Escape' || e.key === ' ') { e.preventDefault(); done(); } };
        skipBtn.onclick = done;
        document.addEventListener('keydown', onKey);
        const timer = setTimeout(done, 1900);
        activeRun = { cancel: done };
      });
    }

    // PRIMARY MODE: Real 60fps Anime Movie MP4 (Veo 3.1 + Optical-Flow 60fps!)
    if (video && cfg.videoUrl && !opts.forceCanvas) {
      let curFast = isFast;
      video.hidden = false;
      canvas.hidden = true;
      if (video.getAttribute('src') !== cfg.videoUrl) {
        video.setAttribute('src', cfg.videoUrl);
      }
      if (cfg.posterUrl) video.setAttribute('poster', cfg.posterUrl);
      video.currentTime = 0;
      video.playbackRate = curFast ? 1.75 : 1.0;
      video.muted = Boolean(window.LexRaidSound?.isMuted?.());

      const videoOutcome = await new Promise((resolve) => {
        let finished = false;
        let rafId = 0;

        const finishVideo = (status, skipped = false) => {
          if (finished) return;
          finished = true;
          cancelAnimationFrame(rafId);
          document.removeEventListener('keydown', onKey);
          video.removeEventListener('ended', onEnded);
          video.removeEventListener('error', onError);
          try { video.pause(); } catch (_) {}
          if (damageCallout) damageCallout.classList.remove('is-visible');
          if (status !== 'fallback') {
            video.hidden = true;
            root.hidden = true;
            activeRun = null;
            if (prevFocus && prevFocus.focus) prevFocus.focus();
          }
          resolve({ status, skipped });
        };

        const onEnded = () => finishVideo('done', false);
        const onError = () => finishVideo('fallback', false);
        const onKey = (e) => {
          if (e.key === 'Escape' || e.key === ' ') {
            e.preventDefault();
            finishVideo('done', true);
          }
        };

        skipBtn.onclick = () => finishVideo('done', true);
        modeBtn.onclick = () => {
          curFast = !curFast;
          setSpeedMode(curFast ? 'fast' : 'full');
          video.playbackRate = curFast ? 1.75 : 1.0;
          modeBtn.textContent = curFast ? '⚡ Nhanh 1.75×' : '🎬 Phim 60fps';
        };
        muteBtn.onclick = () => {
          const nextMuted = window.LexRaidSound?.toggleMute ? window.LexRaidSound.toggleMute() : !video.muted;
          video.muted = Boolean(nextMuted);
          muteBtn.textContent = video.muted ? '🔇 Đã tắt' : '🔊 Âm thanh';
        };

        document.addEventListener('keydown', onKey);
        video.addEventListener('ended', onEnded);
        video.addEventListener('error', onError);
        activeRun = { cancel: () => finishVideo('done', true) };

        const syncHud = () => {
          if (finished) return;
          const ct = Number(video.currentTime || 0);
          const dur = Number(video.duration || cfg.fullDurationSec || 19.7);
          progFill.style.width = `${Math.min(100, (ct / Math.max(0.1, dur)) * 100)}%`;
          if (ct < 5.8) {
            actLabel.textContent = 'CẢNH 1/3 · NGẨNG ĐẦU & ÁNH SÁNG XOẸT MẮT (60FPS)';
          } else if (ct < 13.3) {
            actLabel.textContent = 'CẢNH 2/3 · BIẾN HÌNH GIÁP & ĐÔI CÁNH THÁNH KỴ SĨ (60FPS)';
          } else {
            actLabel.textContent = 'CẢNH 3/3 · THIÊN PHẠT TRẢM & ĐỨT GÃY KHÔNG GIAN (60FPS)';
          }
          if (damageCallout) {
            if (ct >= 14.5 && ct <= 18.6) {
              damageCallout.textContent = `⚔️ THIÊN PHẠT TRẢM · -${damageNum.toLocaleString('en-US')} HOLY CRIT · ${bossName}`;
              damageCallout.classList.add('is-visible');
            } else {
              damageCallout.classList.remove('is-visible');
            }
          }
          rafId = requestAnimationFrame(syncHud);
        };

        const p = video.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            rafId = requestAnimationFrame(syncHud);
          }).catch(() => {
            // Autoplay with audio blocked by browser policy -> retry muted cleanly
            video.muted = true;
            muteBtn.textContent = '🔇 Chạm để bật tiếng';
            const p2 = video.play();
            if (p2 && typeof p2.then === 'function') {
              p2.then(() => { rafId = requestAnimationFrame(syncHud); })
                .catch(() => finishVideo('fallback', false));
            } else {
              finishVideo('fallback', false);
            }
          });
        } else {
          rafId = requestAnimationFrame(syncHud);
        }
      });

      if (videoOutcome.status === 'done') {
        return { completed: !videoOutcome.skipped, skipped: videoOutcome.skipped, mode: curFast ? 'fast' : 'full', renderer: 'video-60fps' };
      }
      // Graceful fallback to procedural canvas if MP4 codec unavailable
      video.hidden = true;
      canvas.hidden = false;
    }

    // FALLBACK MODE: Load Canvas sprites if MP4 could not play
    const [tfImg, cbImg, cutPre, cutIgnite, bgImg, bossImg] = await Promise.all([
      loadImage(cfg.transformStripUrl),
      loadImage(cfg.combatStripUrl),
      loadImage(cfg.cutinPreUrl),
      loadImage(cfg.cutinIgniteUrl),
      loadImage(opts.bgUrl || cfg.bgUrl),
      loadImage(bossPortraitUrl)
    ]);

    // Play 18.5s stereo symphonic score (or offset to Act 3 fanfare in fast mode)
    const timeScale = isFast ? (cfg.fullDurationSec / cfg.fastDurationSec) : 1.0;
    window.LexRaidSound?.playScore?.(cfg.scoreUrl, {
      playbackRate: isFast ? 1.0 : 1.0,
      offsetSec: isFast ? 7.0 : 0.0,
      volume: 0.94
    });

    const offCanvas = document.createElement('canvas');
    offCanvas.width = W; offCanvas.height = H;
    const offCtx = offCanvas.getContext('2d');

    const particles = [];
    const spawnBurst = (x, y, count, color, speed = 220) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = speed * (0.28 + Math.random() * 0.92);
        particles.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life: 0.45 + Math.random() * 0.65, size: 2.5 + Math.random() * 4.5, color
        });
      }
    };

    const drawSheetCell = (targetCtx, sheet, idx, cx, groundY, scale = 1.0, alpha = 1.0, glow = true) => {
      if (!sheet) return;
      const cell = cfg.cellSize;
      const dw = cell * scale, dh = cell * scale;
      targetCtx.save();
      targetCtx.globalAlpha = alpha;
      if (glow) {
        targetCtx.shadowColor = 'rgba(251, 191, 36, 0.85)';
        targetCtx.shadowBlur = 24;
      }
      targetCtx.drawImage(sheet, idx * cell, 0, cell, cell, cx - dw / 2, groundY - dh * 0.94, dw, dh);
      targetCtx.restore();
    };

    const drawMagicSeal = (targetCtx, x, y, r, rot, alpha = 0.9, color = '#FDE047') => {
      targetCtx.save();
      targetCtx.translate(x, y);
      targetCtx.scale(1, 0.3);
      targetCtx.rotate(rot);
      targetCtx.globalAlpha = alpha;
      targetCtx.strokeStyle = color;
      targetCtx.lineWidth = 3;
      targetCtx.beginPath(); targetCtx.arc(0, 0, r, 0, Math.PI * 2); targetCtx.stroke();
      targetCtx.lineWidth = 1.6;
      targetCtx.beginPath(); targetCtx.arc(0, 0, r * 0.72, 0, Math.PI * 2); targetCtx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        targetCtx.beginPath();
        targetCtx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        targetCtx.lineTo(Math.cos(a + 2.094) * r, Math.sin(a + 2.094) * r);
        targetCtx.stroke();
      }
      targetCtx.restore();
    };

    const drawCitadel = (targetCtx, dim = 0.35, showBoss = true, bossShakeX = 0) => {
      if (bgImg) targetCtx.drawImage(bgImg, 0, 0, W, H);
      else { targetCtx.fillStyle = '#0a1020'; targetCtx.fillRect(0, 0, W, H); }
      targetCtx.fillStyle = `rgba(6, 9, 22, ${dim})`;
      targetCtx.fillRect(0, 0, W, H);
      if (showBoss && bossImg) {
        targetCtx.save();
        targetCtx.fillStyle = 'rgba(0,0,0,0.48)';
        targetCtx.beginPath(); targetCtx.ellipse(720 + bossShakeX, 376, 52, 13, 0, 0, Math.PI * 2); targetCtx.fill();
        targetCtx.translate(720 + bossShakeX, 326);
        targetCtx.scale(-1, 1);
        targetCtx.drawImage(bossImg, -56, -56, 112, 112);
        targetCtx.restore();
      }
    };

    let shards = [];
    let shardsReady = false;
    let burstFlags = {};
    let simT = 0;
    let lastTs = performance.now();
    let rafId = 0;
    let finished = false;

    const totalSec = cfg.fullDurationSec;

    return new Promise((resolve) => {
      const cleanup = (skipped) => {
        if (finished) return;
        finished = true;
        cancelAnimationFrame(rafId);
        document.removeEventListener('keydown', onKey);
        window.LexRaidSound?.stopScore?.(240);
        root.hidden = true;
        activeRun = null;
        if (prevFocus && prevFocus.focus) prevFocus.focus();
        resolve({ completed: !skipped, skipped: Boolean(skipped), mode: speedMode });
      };

      const onKey = (e) => {
        if (e.key === 'Escape' || e.key === ' ') {
          e.preventDefault();
          cleanup(true);
        }
      };

      skipBtn.onclick = () => cleanup(true);
      modeBtn.onclick = () => {
        const next = getSpeedMode() === 'full' ? 'fast' : 'full';
        setSpeedMode(next);
        modeBtn.textContent = next === 'fast' ? '⚡ Nhanh 4.5s' : '🎬 Phim 18s';
      };
      muteBtn.onclick = () => {
        const m = window.LexRaidSound?.toggleMute?.();
        muteBtn.textContent = m ? '🔇 Đã tắt' : '🔊 Âm thanh';
      };
      document.addEventListener('keydown', onKey);
      activeRun = { cancel: () => cleanup(true) };

      const frame = (ts) => {
        if (finished) return;
        const realDt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;
        simT += realDt * timeScale;
        const t = simT;
        progFill.style.width = `${Math.min(100, (t / totalSec) * 100).toFixed(1)}%`;

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx * realDt; p.y += p.vy * realDt;
          p.life -= realDt;
          if (p.life <= 0) particles.splice(i, 1);
        }

        ctx.save();
        // Micro camera shake during heavy impacts
        let shake = 0;
        if (t > 2.0 && t < 3.4) shake = 4;
        else if (t > 6.95 && t < 7.25) shake = 10;
        else if (t > 12.8 && t < 15.6) shake = t > 14.5 ? 18 : 7;
        if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

        // ============================================================
        // HỒI 1 (0.0s – 3.5s): KHỞI PHÁP & NỨT GIÁP CŨ (Frames 0 -> 1)
        // ============================================================
        if (t < 3.5) {
          actLabel.textContent = 'HỒI 1/7 · KHỞI PHÁP & NỨT GIÁP HIỆP SĨ';
          const zoom = 1 + (t / 3.5) * 0.14;
          ctx.save();
          ctx.translate(W * 0.34, H * 0.65);
          ctx.scale(zoom, zoom);
          ctx.translate(-W * 0.34, -H * 0.65);
          drawCitadel(ctx, 0.25 + (t / 3.5) * 0.4, true);
          drawMagicSeal(ctx, 290, 382, 35 + Math.min(1, t / 1.8) * 105, t * 1.9, Math.min(1, t * 1.2));
          // Transition from kneeling intact Knight (frame 0) -> armor cracking with golden lightning (frame 1)
          const fIdx = t < 1.85 ? 0 : 1;
          drawSheetCell(ctx, tfImg, fIdx, 290, 382, 1.02, 1.0, fIdx === 1);
          ctx.restore();
          if (t >= 1.85 && !burstFlags.crack1) {
            burstFlags.crack1 = true;
            spawnBurst(290, 290, 24, '#60A5FA', 210);
            spawnBurst(290, 290, 18, '#FDE047', 170);
          }
          if (t > 2.2 && Math.random() < 0.45) spawnBurst(290, 360, 2, '#FDE047', 130);
        }

        // ============================================================
        // HỒI 2 (3.5s – 7.0s): BIẾN HÌNH THÁNH KỴ SĨ TỪNG MẢNH (Frames 2 -> 5)
        // ============================================================
        else if (t < 7.0) {
          actLabel.textContent = 'HỒI 2/7 · BIẾN HÌNH THÁNH KỴ SĨ TỪNG MẢNH';
          const lt = t - 3.5; // 0 -> 3.5s
          drawCitadel(ctx, 0.72, true);
          drawMagicSeal(ctx, 310, 384, 155, -t * 2.8, 0.95);

          // Towering Golden Ascension Pillar
          const pw = 90 + Math.sin(lt * 7) * 28 + (lt / 3.5) * 85;
          const pGrad = ctx.createLinearGradient(310 - pw, 0, 310 + pw, 0);
          pGrad.addColorStop(0, 'rgba(253,224,71,0)');
          pGrad.addColorStop(0.5, 'rgba(255,252,215,0.78)');
          pGrad.addColorStop(1, 'rgba(253,224,71,0)');
          ctx.fillStyle = pGrad;
          ctx.fillRect(310 - pw, 0, pw * 2, H);

          // Smooth step-by-step frame progression: 2 (light cocoon) -> 3 (wing bud) -> 4 (wing spread) -> 5 (full paladin!)
          const fIdx = lt < 0.95 ? 2 : (lt < 1.8 ? 3 : (lt < 2.65 ? 4 : 5));
          drawSheetCell(ctx, tfImg, fIdx, 310, 384, 1.06 + (lt / 3.5) * 0.1, 1.0, true);
          if (fIdx === 5 && !burstFlags.wingsFull) {
            burstFlags.wingsFull = true;
            spawnBurst(310, 270, 42, '#FEF08A', 280);
          }
          if (Math.random() < 0.65) spawnBurst(310 + (Math.random() - 0.5) * 90, 380, 2, '#FEF08A', 150);
        }

        // ============================================================
        // HỒI 3 (7.0s – 10.0s): VỆT CẮT NGANG & CẬN MẶT THỨC TỈNH (Pre -> Ignite!)
        // ============================================================
        else if (t < 10.0) {
          actLabel.textContent = 'HỒI 3/7 · VỆT CẮT NGANG & ÁNH MẮT THÁNH KỴ SĨ';
          const lt = t - 7.0; // 0 -> 3.0s
          drawCitadel(ctx, 0.86, true);
          drawSheetCell(ctx, tfImg, 5, 310, 384, 1.16, 0.35, true);

          const openP = lt < 0.16 ? lt / 0.16 : (lt > 2.75 ? Math.max(0, 1 - (lt - 2.75) / 0.25) : 1);
          const bh = 236 * openP;
          const by = H / 2 - bh / 2;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(0, by + 16); ctx.lineTo(W, by - 16);
          ctx.lineTo(W, by + bh - 16); ctx.lineTo(0, by + bh + 16);
          ctx.closePath();
          ctx.clip();

          const bGrad = ctx.createLinearGradient(0, by, W, by + bh);
          bGrad.addColorStop(0, cfg.bannerStart);
          bGrad.addColorStop(0.55, cfg.bannerMid);
          bGrad.addColorStop(1, cfg.bannerEnd);
          ctx.fillStyle = bGrad;
          ctx.fillRect(0, by - 24, W, bh + 48);

          // 2-Stage Animated Face Close-up: Shadowed Pre-Crack (0..1.15s) -> Flash -> Blazing Eyes Ignite (1.15..3.0s)!
          const portrait = lt < 1.15 ? cutPre : cutIgnite;
          if (portrait) {
            const zoom = lt < 1.15 ? (1.16 - lt * 0.05) : (1.18 - (lt - 1.15) * 0.04);
            const sx = -24 + lt * 16;
            const iw = 540 * zoom, ih = iw * (portrait.height / portrait.width);
            const rightEdge = sx + iw;
            ctx.drawImage(portrait, sx, H / 2 - ih * 0.48, iw, ih);
            const fadeStart = Math.max(300, rightEdge - 210);
            const fade = ctx.createLinearGradient(fadeStart, 0, rightEdge + 12, 0);
            fade.addColorStop(0, 'rgba(130,24,24,0)');
            fade.addColorStop(0.65, 'rgba(130,24,24,0.82)');
            fade.addColorStop(1, 'rgba(130,24,24,1)');
            ctx.fillStyle = fade;
            ctx.fillRect(fadeStart, by - 24, (rightEdge + 24) - fadeStart, bh + 48);
          }

          // Eye Ignition Lightning Flash right at 1.15s
          if (lt >= 1.12 && lt <= 1.28) {
            ctx.fillStyle = `rgba(255, 255, 255, ${1 - Math.abs(lt - 1.18) / 0.12})`;
            ctx.fillRect(0, by - 20, W, bh + 40);
          }

          // Blazing Speedlines
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.58)';
          for (let i = 0; i < 18; i++) {
            const lx = ((t * 1600 + i * 149) % (W + 280)) - 280;
            const ly = by + ((i * 27) % Math.max(24, bh));
            ctx.lineWidth = (i % 3) + 1;
            ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 185, ly - 5); ctx.stroke();
          }

          ctx.shadowColor = 'rgba(0,0,0,0.92)'; ctx.shadowBlur = 14;
          ctx.fillStyle = '#FEF08A';
          ctx.font = '900 40px "Be Vietnam Pro", system-ui';
          ctx.fillText(cfg.title, 520, H / 2 - 4);
          ctx.fillStyle = '#FED7AA';
          ctx.font = '700 14px "Be Vietnam Pro", system-ui';
          ctx.fillText(cfg.subtitle, 522, H / 2 + 28);
          ctx.restore();

          ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 4.5;
          ctx.beginPath(); ctx.moveTo(0, by + 16); ctx.lineTo(W, by - 16); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, by + bh + 16); ctx.lineTo(W, by + bh - 16); ctx.stroke();

          if (lt < 0.14) {
            ctx.fillStyle = `rgba(255,255,255,${1 - lt / 0.14})`;
            ctx.fillRect(0, H / 2 - 18, W, 36);
          }
        }

        // ============================================================
        // HỒI 4 (10.0s – 12.8s): ĐẠP KHÔNG & TRIỆU HỒI THIÊN TRỤ
        // ============================================================
        else if (t < 12.8) {
          actLabel.textContent = 'HỒI 4/7 · LÃNH ĐỊA TINH TÚ & TRIỆU HỒI THIÊN TRỤ';
          const lt = t - 10.0; // 0 -> 2.8s
          const vGrad = ctx.createRadialGradient(W * 0.45, H * 0.42, 20, W * 0.5, H * 0.5, W * 0.72);
          vGrad.addColorStop(0, '#2E1065');
          vGrad.addColorStop(0.5, '#0F172A');
          vGrad.addColorStop(1, '#02040D');
          ctx.fillStyle = vGrad; ctx.fillRect(0, 0, W, H);

          // Starfield + Constellation
          ctx.fillStyle = '#FEF9C3';
          for (let i = 0; i < 64; i++) {
            const sx = (i * 113 + t * 14) % W;
            const sy = (i * 67) % H;
            ctx.fillRect(sx, sy, (i % 3) === 0 ? 2.5 : 1.5, (i % 3) === 0 ? 2.5 : 1.5);
          }

          // Trembling Boss on right
          if (bossImg) {
            ctx.save();
            ctx.translate(740 + (Math.random() - 0.5) * 7, 326);
            ctx.scale(-1, 1);
            ctx.drawImage(bossImg, -56, -56, 112, 112);
            ctx.restore();
          }

          // Rotating Celestial Seal in Sky
          drawMagicSeal(ctx, 340, 392, 165, t * 3.5, 0.85, '#FDE047');

          if (lt < 1.35) {
            // Frame 3: Mid-air Levitation with 3 Floating Light Swords!
            const hoverY = 320 - Math.sin(Math.min(1, lt / 0.6) * Math.PI * 0.5) * 46 + Math.sin(lt * 7) * 8;
            drawSheetCell(ctx, cbImg, 3, 340, hoverY, 1.12, 1.0, true);
          } else {
            // Frame 5: Skyward Greatsword Summoning Towering Celestial Pillar!
            const beamW = 72 + Math.sin(lt * 20) * 18;
            const bGrad = ctx.createLinearGradient(340 - beamW, 0, 340 + beamW, 0);
            bGrad.addColorStop(0, 'rgba(251,191,36,0)');
            bGrad.addColorStop(0.5, 'rgba(255,253,225,0.95)');
            bGrad.addColorStop(1, 'rgba(251,191,36,0)');
            ctx.fillStyle = bGrad; ctx.fillRect(340 - beamW, 0, beamW * 2, H);
            drawSheetCell(ctx, cbImg, 5, 340, 378, 1.18, 1.0, true);
          }
          if (Math.random() < 0.7) spawnBurst(340, 180, 2, '#FEF08A', 210);
        }

        // ============================================================
        // HỒI 5 (12.8s – 15.0s): LIÊN HOÀN TAM TRẢM & NHÁT CHÉM XÉ KHÔNG GIAN
        // ============================================================
        else if (t < 15.0) {
          actLabel.textContent = 'HỒI 5/7 · LIÊN HOÀN TAM TRẢM & CHỚP XÉ KHÔNG GIAN';
          const lt = t - 12.8; // 0 -> 2.2s
          ctx.fillStyle = '#060818'; ctx.fillRect(0, 0, W, H);
          if (bossImg) {
            ctx.save();
            ctx.translate(715 + (Math.random() - 0.5) * 14, 326);
            ctx.scale(-1, 1);
            if (lt < 1.6) ctx.filter = 'brightness(2.2)';
            ctx.drawImage(bossImg, -58, -58, 116, 116);
            ctx.restore();
          }

          if (lt < 0.52) {
            // Slash 1: Blistering Forward Dash Thrust (Frame 1)
            const p = lt / 0.52;
            drawSheetCell(ctx, cbImg, 1, 280 + p * 340, 358, 1.18, 1.0, true);
            ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 10;
            ctx.beginPath(); ctx.moveTo(140, 290); ctx.lineTo(840, 290); ctx.stroke();
            if (!burstFlags.s1) { burstFlags.s1 = true; spawnBurst(715, 295, 26, '#FDE047', 260); }
          } else if (lt < 1.05) {
            // Slash 2: Upward Reverse Backhand Crescent (Frame 2)
            const p = (lt - 0.52) / 0.53;
            drawSheetCell(ctx, cbImg, 2, 620 - p * 80, 355 - p * 40, 1.2, 1.0, true);
            ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 11;
            ctx.beginPath(); ctx.moveTo(540, 395); ctx.lineTo(880, 120); ctx.stroke();
            if (!burstFlags.s2) { burstFlags.s2 = true; spawnBurst(715, 265, 28, '#FEF08A', 280); }
          } else if (lt < 1.62) {
            // Slash 3: Massive Overhead-to-Earth Cleaving Dive (Frame 6)!
            const p = (lt - 1.05) / 0.57;
            drawSheetCell(ctx, cbImg, 6, 380 + p * 260, 185 + p * 155, 1.28, 1.0, true);
            ctx.save();
            ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 22;
            ctx.shadowColor = '#FBBF24'; ctx.shadowBlur = 36;
            ctx.beginPath(); ctx.moveTo(130, 12); ctx.lineTo(890, 438); ctx.stroke();
            ctx.restore();
          } else {
            // 150ms Sakuga Black & White Invert Impact Frame + Snapshot before Shatter!
            const isWhite = lt < 1.78;
            ctx.fillStyle = isWhite ? '#FFFFFF' : '#09090B';
            ctx.fillRect(0, 0, W, H);
            ctx.strokeStyle = isWhite ? '#09090B' : '#FDE047';
            ctx.lineWidth = 28;
            ctx.beginPath(); ctx.moveTo(110, 0); ctx.lineTo(900, H); ctx.stroke();

            if (!shardsReady) {
              drawCitadel(offCtx, 0.25, true, 16);
              drawSheetCell(offCtx, cbImg, 6, 610, 336, 1.22, 1.0, true);
              shards = buildShards(W, H);
              shardsReady = true;
              spawnBurst(W * 0.56, H * 0.48, 56, '#FEF08A', 360);
              spawnBurst(W * 0.56, H * 0.48, 40, '#C084FC', 310);
            }
          }
        }

        // ============================================================
        // HỒI 6 (15.0s – 17.2s): ĐỨT GÃY KHÔNG GIAN 48 MẢNH KÍNH & -9,999!
        // ============================================================
        else if (t < 17.2) {
          actLabel.textContent = 'HỒI 6/7 · ĐỨT GÃY KHÔNG GIAN & SIÊU BÙNG NỔ';
          const lt = t - 15.0; // 0 -> 2.2s
          if (!shardsReady) {
            drawCitadel(offCtx, 0.25, true, 16);
            shards = buildShards(W, H);
            shardsReady = true;
          }

          // Exposed Cosmic Rift Abyss
          const rift = ctx.createRadialGradient(W * 0.56, H * 0.48, 15, W * 0.56, H * 0.48, 490);
          rift.addColorStop(0, '#FEF08A');
          rift.addColorStop(0.24, '#A855F7');
          rift.addColorStop(0.58, '#1E1042');
          rift.addColorStop(1, '#02040D');
          ctx.fillStyle = rift; ctx.fillRect(0, 0, W, H);

          // Twin Supernova Shockwaves
          for (let r = 0; r < 2; r++) {
            const rad = Math.max(0, (lt - r * 0.16) * 580);
            const al = Math.max(0, 1 - rad / 620);
            ctx.strokeStyle = r === 0 ? `rgba(254,240,138,${al})` : `rgba(192,132,252,${al})`;
            ctx.lineWidth = 7 * al + 1;
            ctx.beginPath(); ctx.arc(W * 0.56, H * 0.48, rad, 0, Math.PI * 2); ctx.stroke();
          }

          // 48 Shattered Reality Shards
          shards.forEach((s) => {
            const sp = Math.max(0, lt - s.delay);
            const ease = 1 - Math.pow(1 - Math.min(1, sp / 1.55), 2.3);
            const tx = s.vx * ease;
            const ty = s.vy * ease + 34 * ease * ease;
            const rot = s.rotSpeed * ease;
            const alpha = Math.max(0, 1 - Math.max(0, lt - 1.4) / 0.78);
            if (alpha <= 0.01) return;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(s.mx + tx, s.my + ty);
            ctx.rotate(rot);
            ctx.beginPath();
            ctx.moveTo(s.poly[0].x - s.mx, s.poly[0].y - s.my);
            ctx.lineTo(s.poly[1].x - s.mx, s.poly[1].y - s.my);
            ctx.lineTo(s.poly[2].x - s.mx, s.poly[2].y - s.my);
            ctx.closePath();
            ctx.clip();
            ctx.drawImage(offCanvas, -s.mx, -s.my);
            ctx.strokeStyle = 'rgba(254, 240, 138, 0.88)';
            ctx.lineWidth = 2.4;
            ctx.stroke();
            ctx.restore();
          });

          // Bouncing Colossal Damage Popup
          const sc = lt < 0.2 ? 0.35 + (lt / 0.2) * 0.9 : 1.08;
          ctx.save();
          ctx.translate(W * 0.56, H * 0.46 - lt * 16);
          ctx.scale(sc, sc);
          ctx.textAlign = 'center';
          ctx.font = '900 54px "Be Vietnam Pro", system-ui';
          ctx.strokeStyle = '#450A0A'; ctx.lineWidth = 9;
          ctx.strokeText(`-${damageNum.toLocaleString('en-US')}`, 0, 0);
          ctx.fillStyle = '#FEF08A';
          ctx.fillText(`-${damageNum.toLocaleString('en-US')}`, 0, 0);
          ctx.font = '800 15px "Be Vietnam Pro", system-ui';
          ctx.strokeStyle = '#1E1042'; ctx.lineWidth = 5;
          ctx.strokeText(cfg.shatterCaption, 0, 30);
          ctx.fillStyle = '#F3E8FF';
          ctx.fillText(cfg.shatterCaption, 0, 30);
          ctx.restore();
        }

        // ============================================================
        // HỒI 7 (17.2s – 18.5s): KHÉP VẾT NỨT & HẠ CÁNH THÁNH KỴ SĨ
        // ============================================================
        else if (t < totalSec) {
          actLabel.textContent = 'HỒI 7/7 · KHÉP KHÔNG GIAN & DUY TRÌ THÁNH KỴ SĨ (3 LƯỢT)';
          const lt = t - 17.2; // 0 -> 1.3s
          drawCitadel(ctx, 0.22, true);
          if (lt < 0.55) {
            ctx.fillStyle = `rgba(254, 249, 195, ${(1 - lt / 0.55) * 0.82})`;
            ctx.fillRect(0, 0, W, H);
          }
          drawMagicSeal(ctx, 290, 384, 110 * (1 - lt * 0.25), t * 2, 0.85);
          // Frame 7 (sword-planted landing) -> Frame 0 (battle-ready Holy Paladin)
          drawSheetCell(ctx, cbImg, lt < 0.85 ? 7 : 0, 290, 384, 1.1, 1.0, true);
        } else {
          cleanup(false);
          return;
        }

        // Particles on top
        particles.forEach((p) => {
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, p.size, p.size);
        });
        ctx.globalAlpha = 1;
        ctx.restore();

        rafId = requestAnimationFrame(frame);
      };

      rafId = requestAnimationFrame(frame);
    });
  }

  window.LexRaidCutsceneDirector = {
    play,
    getSpeedMode,
    setSpeedMode,
    CATALOG: CUTSCENE_CATALOG
  };
})();
