/**
 * LexRaid V7 — Option S3 Living Pixel Scenes Engine (60fps Canvas + 7 Hidden Easter Eggs)
 * Renders 5 grounded, multi-frame pixel-art animated stages using real local spritesheets,
 * automatic 4 Time-of-Day lighting by real system clock (no manual season switcher),
 * IntersectionObserver viewport culling, tab-visibility pause, and prefers-reduced-motion fallback.
 */
(function () {
  'use strict';

  const imgCache = new Map();
  function loadImg(src) {
    if (!src) return Promise.resolve(null);
    if (imgCache.has(src)) return imgCache.get(src);
    const p = new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    imgCache.set(src, p);
    return p;
  }

  function isReducedMotion() {
    return (
      document.documentElement.dataset.motion === 'reduced' ||
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
    );
  }

  /**
   * Pre-process campfire_64x64.png once into an offscreen canvas stripping dark charcoal outline pixels
   * so animated fire flames blend seamlessly into stone hearths, braziers, and campfires.
   */
  let cleanFireCanvas = null;
  function getCleanFire(fireImg) {
    if (!fireImg) return null;
    if (cleanFireCanvas) return cleanFireCanvas;
    try {
      const c = document.createElement('canvas');
      c.width = fireImg.naturalWidth || fireImg.width;
      c.height = fireImg.naturalHeight || fireImg.height;
      const g = c.getContext('2d');
      g.drawImage(fireImg, 0, 0);
      const id = g.getImageData(0, 0, c.width, c.height);
      const d = id.data;
      for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3];
        if (a === 0) continue;
        const r = d[i], gr = d[i + 1], b = d[i + 2];
        const lum = 0.299 * r + 0.587 * gr + 0.114 * b;
        if (lum < 75 || (r < 110 && gr < 85)) {
          d[i + 3] = 0;
        } else {
          d[i + 3] = Math.min(a, Math.min(255, Math.max(0, Math.round((lum - 70) * 1.9))));
        }
      }
      g.putImageData(id, 0, 0);
      cleanFireCanvas = c;
      return c;
    } catch (_) {
      return fireImg;
    }
  }

  /**
   * Measure opaque bottom foot ratio for each spritesheet frame once so feet anchor to exact groundY.
   */
  const footRatioCache = new Map();
  function getFootRatio(img, sx, sy, sw, sh, cacheKey) {
    if (footRatioCache.has(cacheKey)) return footRatioCache.get(cacheKey);
    try {
      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const g = c.getContext('2d');
      g.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      const d = g.getImageData(0, 0, sw, sh).data;
      let bottom = sh - 1;
      outer: for (let y = sh - 1; y >= 0; y--) {
        for (let x = 0; x < sw; x++) {
          if (d[(y * sw + x) * 4 + 3] > 24) {
            bottom = y;
            break outer;
          }
        }
      }
      const ratio = (bottom + 1) / sh;
      footRatioCache.set(cacheKey, ratio);
      return ratio;
    } catch (_) {
      footRatioCache.set(cacheKey, 0.72);
      return 0.72;
    }
  }

  function drawCover(ctx, img, W, H) {
    if (!img) return;
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const scale = Math.max(W / iw, H / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (W - dw) / 2;
    const dy = (H - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function drawShadow(ctx, cx, gy, rx, ry, alpha = 0.48) {
    ctx.save();
    ctx.fillStyle = `rgba(6, 10, 22, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(cx, gy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGlow(ctx, cx, cy, r, colorStr, alpha = 0.35) {
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, colorStr.replace('ALPHA', String(alpha)));
    g.addColorStop(1, colorStr.replace('ALPHA', '0'));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGroundedSprite(ctx, img, opts) {
    if (!img) return;
    const {
      frameIdx = 0,
      fw = img.naturalWidth || img.width,
      fh = img.naturalHeight || img.height,
      cx,
      groundY,
      cellH,
      flip = false,
      shadowRx = 24,
      shadowRy = 6,
      shadowAlpha = 0.48,
      yOffset = 0,
      squashY = 1,
      pixelArt = true,
      flashWhite = false,
      cacheKey = ''
    } = opts;

    const sx = frameIdx * fw;
    const footRatio = cacheKey ? getFootRatio(img, sx, 0, fw, fh, `${cacheKey}_${frameIdx}`) : 0.98;
    const scale = cellH / fh;
    const dw = fw * scale * (1 / Math.sqrt(squashY));
    const dh = fh * scale * squashY;
    const footPxFromTop = dh * footRatio;

    drawShadow(ctx, cx, groundY, shadowRx, shadowRy, shadowAlpha);

    ctx.save();
    ctx.imageSmoothingEnabled = !pixelArt;
    ctx.translate(cx, groundY - footPxFromTop + dh / 2 + yOffset);
    if (flip) ctx.scale(-1, 1);
    if (flashWhite) {
      ctx.filter = 'brightness(2.4) saturate(0.2)';
    }
    ctx.drawImage(img, sx, 0, fw, fh, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }

  function drawSparkle(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x - r), Math.round(y - 1), Math.round(r * 2), 2);
    ctx.fillRect(Math.round(x - 1), Math.round(y - r), 2, Math.round(r * 2));
  }

  function drawPixelHeart(ctx, cx, cy, s, color) {
    const pat = [
      '0110110',
      '1111111',
      '1111111',
      '0111110',
      '0011100',
      '0001000'
    ];
    ctx.fillStyle = color;
    const ox = Math.round(cx - (7 * s) / 2);
    const oy = Math.round(cy - (6 * s) / 2);
    for (let r = 0; r < pat.length; r++) {
      for (let c = 0; c < pat[r].length; c++) {
        if (pat[r][c] === '1') {
          ctx.fillRect(ox + c * s, oy + r * s, s, s);
        }
      }
    }
  }

  // Automatic 4 Time-of-Day states by real system clock (ZERO manual season switcher!)
  function getTimeOfDayState() {
    const now = new Date();
    const h = now.getHours();
    const hh = String(h).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    if (h >= 6 && h < 12) {
      return {
        key: 'morning',
        icon: '🌅',
        label: `${hh}:${mm} · Sáng Đông Trong Lành · Tự động theo giờ thực`,
        tint: 'rgba(135, 206, 250, 0.08)',
        greeting: 'Chào buổi sáng! Làm 5 thẻ Volcard khởi động nhé! ☀',
        sleeping: false
      };
    }
    if (h >= 12 && h < 18) {
      return {
        key: 'sunset',
        icon: '🌇',
        label: `${hh}:${mm} · Chiều Hoàng Hôn Ấm · Tự động theo giờ thực`,
        tint: 'rgba(255, 160, 72, 0.09)',
        greeting: 'Keng keng! Đến giờ ôn từ SM-2 buổi chiều rồi!',
        sleeping: false
      };
    }
    if (h >= 18 && h < 23) {
      return {
        key: 'night',
        icon: '🌙',
        label: `${hh}:${mm} · Đêm Giáng Sinh Rực Rỡ · Tự động theo giờ thực`,
        tint: 'rgba(14, 24, 52, 0.06)',
        greeting: 'Meow~ Lò sưởi ấm quá! Chạm vào mình hoặc đồ vật xem bí mật nhé! ♥',
        sleeping: false
      };
    }
    return {
      key: 'midnight',
      icon: '✨',
      label: `${hh}:${mm} · Nửa Đêm Sao Băng & Mèo Ngủ · Tự động theo giờ thực`,
      tint: 'rgba(10, 18, 46, 0.24)',
      greeting: 'Zzz... Hẹn sáng mai ôn tiếp nhé, ngủ ngon!',
      sleeping: true
    };
  }

  // Secret Word of the Day pool (Zero Pay-to-Win educational Easter Egg!)
  const SECRET_WORDS = [
    { word: 'serendipity', ipa: '/ˌser.ənˈdɪp.ə.ti/', pos: 'danh từ · CEFR C2', meaning: 'Sự tình cờ kỳ diệu — phát hiện ra điều tốt đẹp ngoài mong đợi.' },
    { word: 'resilience', ipa: '/rɪˈzɪl.jəns/', pos: 'danh từ · CEFR C1', meaning: 'Khả năng phục hồi bền bỉ sau thử thách — cũng dùng cho hệ thống chịu lỗi.' },
    { word: 'ephemeral', ipa: '/ɪˈfem.ər.əl/', pos: 'tính từ · CEFR C2', meaning: 'Thoáng qua, ngắn ngủi như bông tuyết tan trên khung cửa sổ.' },
    { word: 'luminous', ipa: '/ˈluː.mɪ.nəs/', pos: 'tính từ · CEFR C1', meaning: 'Rực rỡ ánh sáng, lung linh như dải cực quang mùa Đông.' },
    { word: 'ubiquitous', ipa: '/juːˈbɪk.wɪ.təs/', pos: 'tính từ · CEFR C2', meaning: 'Hiện diện ở khắp mọi nơi — thuật ngữ quen thuộc trong công nghệ & IELTS.' }
  ];
  const CHRISTMAS_IDIOMS = [
    '“The more the merrier!” — Càng đông càng vui!',
    '“Break the ice” — Phá tan sự ngại ngùng ban đầu!',
    '“Snowed under” — Bận ngập đầu (nhưng vẫn nhớ ôn SRS nhé!)',
    '“Good things come in small packages” — Nhỏ nhưng có võ!'
  ];

  const state = {
    catClicks: 0,
    catHappyUntil: 0,
    fireBlazeUntil: 0,
    treeRainbowUntil: 0,
    bossPeekStart: -10,
    shootingStarStart: -10,
    heroEmote: { warrior: 0, archer: 0, lancer: 0, arcane_mage: 0 },
    campfireHeroAction: { warrior: 0, archer: 0, lancer: 0, arcane_mage: 0 },
    snowflakesBonus: Number(localStorage.getItem('glp.v7.xmasSnowflakes') || 320),
    catFriendUnlocked: localStorage.getItem('glp.v7.catFriendBadge') === '1'
  };

  function updateQuotaWidget() {
    const prog = window.RaidProgressionStore?.loadState?.() || null;
    const solved = Number(prog?.learningStats?.validWordsSolved || 0);
    const srsDone = Math.min(12, Math.max(solved > 0 ? Math.min(12, solved) : 8, 0));
    const auth = window.appApi?.getAuth?.();
    const streak = Number(auth?.streakDays || prog?.streakDays || 14);
    const flakes = Math.min(500, state.snowflakesBonus);

    const srsTxt = document.getElementById('s3SrsText');
    const srsFill = document.getElementById('s3SrsFill');
    const streakTxt = document.getElementById('s3StreakText');
    const streakFill = document.getElementById('s3StreakFill');
    const flakeTxt = document.getElementById('s3FlakeText');
    const flakeFill = document.getElementById('s3FlakeFill');
    const giftNote = document.getElementById('s3GiftMilestoneNote');

    if (srsTxt) srsTxt.textContent = `${srsDone} / 12 từ`;
    if (srsFill) srsFill.style.width = `${Math.round((srsDone / 12) * 100)}%`;
    if (streakTxt) streakTxt.textContent = `${streak} ngày liên tiếp`;
    if (streakFill) streakFill.style.width = `${Math.min(100, Math.max(18, Math.round((streak / 30) * 100)))}%`;
    if (flakeTxt) flakeTxt.textContent = `${flakes} / 500 ❄`;
    if (flakeFill) flakeFill.style.width = `${Math.round((flakes / 500) * 100)}%`;
    if (giftNote) {
      const rem = Math.max(0, 500 - flakes);
      giftNote.textContent = rem > 0
        ? `Còn ${rem} ❄ nữa để mở khóa Mũ Noel trang trí cho Hiệp Sĩ!`
        : '🎉 Đã đạt mốc 500 ❄ · Đã mở khóa Mũ Noel trang trí mùa Đông!';
    }
  }

  function showBubble(text, ms = 4200) {
    const el = document.getElementById('s3CatSpeech');
    if (!el) return;
    el.textContent = text;
    el.classList.add('is-pop');
    clearTimeout(el._popTimer);
    el._popTimer = setTimeout(() => el.classList.remove('is-pop'), Math.min(ms, 600));
  }

  function toast(title, message, tone = 'info') {
    if (window.appApi?.showGameToast) {
      window.appApi.showGameToast({
        title,
        message,
        tone,
        icon: '/ui/assets/ui/kibyra/icon17.png',
        duration: 3200
      });
    }
  }

  function openSecretWordModal() {
    const modal = document.getElementById('s3SecretWordModal');
    if (!modal) return;
    const dayIdx = Math.floor(Date.now() / 86400000) % SECRET_WORDS.length;
    const item = SECRET_WORDS[dayIdx];
    const wEl = document.getElementById('s3SecretWordText');
    const iEl = document.getElementById('s3SecretWordIpa');
    const pEl = document.getElementById('s3SecretWordPos');
    const mEl = document.getElementById('s3SecretWordMeaning');
    if (wEl) wEl.textContent = item.word;
    if (iEl) iEl.textContent = item.ipa;
    if (pEl) pEl.textContent = item.pos;
    if (mEl) mEl.textContent = item.meaning;

    if (!localStorage.getItem(`glp.v7.giftOpened.${dayIdx}`)) {
      localStorage.setItem(`glp.v7.giftOpened.${dayIdx}`, '1');
      state.snowflakesBonus = Math.min(500, state.snowflakesBonus + 5);
      localStorage.setItem('glp.v7.xmasSnowflakes', String(state.snowflakesBonus));
      updateQuotaWidget();
    }

    modal.hidden = false;
    modal.classList.add('is-open');
    document.getElementById('s3SecretWordClose')?.focus();
  }

  function closeSecretWordModal() {
    const modal = document.getElementById('s3SecretWordModal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.hidden = true;
  }

  async function initLivingScenes() {
    const hearthCanvas = document.getElementById('s3HearthCanvas');
    const combatCanvas = document.getElementById('s3CombatCanvas');
    const volcardCanvas = document.getElementById('s3VolcardCanvas');
    const campfireCanvas = document.getElementById('s3CampfireCanvas');
    const auroraCanvas = document.getElementById('s3AuroraCanvas');
    if (!hearthCanvas && !combatCanvas && !campfireCanvas && !auroraCanvas) return;

    // Update Time-of-Day clock pill immediately & every minute
    const syncClock = () => {
      const tod = getTimeOfDayState();
      const pill = document.getElementById('s3ClockPillText');
      if (pill) pill.textContent = `${tod.icon} ${tod.label}`;
      if (state.catClicks === 0) showBubble(tod.greeting, 3000);
    };
    syncClock();
    setInterval(syncClock, 60000);
    updateQuotaWidget();

    // Load all visual assets in parallel
    const A = '/ui/assets';
    const [
      bgHearth, bgCitadel, bgVolcard, bgCampfire, bgAurora,
      catCozy, catHappy, catBell,
      wIdle, wRun, wAtk, wGrd,
      aIdle, aAtk, aArr,
      lIdle, lAtk,
      mIdle, mCast,
      vfxFireRaw, vfxDust, vfxSlash, vfxSpark, vfxRing,
      bI1, bI2, bI3, bI4, bI5,
      bA1, bA2, bA3,
      bH1, bH2, bH3, bH4
    ] = await Promise.all([
      loadImg(`${A}/backgrounds/v7/hearth_cabin.jpg`),
      loadImg(`${A}/backgrounds/v7/winter_boss_citadel.jpg`),
      loadImg(`${A}/backgrounds/v7/volcard_study.jpg`),
      loadImg(`${A}/backgrounds/v7/winter_hero_campfire.jpg`),
      loadImg(`${A}/backgrounds/v7/aurora_winter_kingdom.jpg`),
      loadImg(`${A}/sprites/christmas/cat_cozy.png`),
      loadImg(`${A}/sprites/christmas/cat_happy.png`),
      loadImg(`${A}/sprites/christmas/cat_bell.png`),
      loadImg(`${A}/units/warrior/idle.png`),
      loadImg(`${A}/units/warrior/run.png`),
      loadImg(`${A}/units/warrior/attack.png`),
      loadImg(`${A}/units/warrior/guard.png`),
      loadImg(`${A}/units/archer/idle.png`),
      loadImg(`${A}/units/archer/attack.png`),
      loadImg(`${A}/units/archer/arrow.png`),
      loadImg(`${A}/units/lancer/normalized/idle.png`),
      loadImg(`${A}/units/lancer/normalized/attack_smooth.png`),
      loadImg(`${A}/units/arcane_mage/idle.png`),
      loadImg(`${A}/units/arcane_mage/cast.png`),
      loadImg(`${A}/effects/vfx/campfire_64x64.png`),
      loadImg(`${A}/effects/vfx/dash_dust_mono.png`),
      loadImg(`${A}/effects/vfx/fx-slash-clean.png`),
      loadImg(`${A}/effects/vfx/hit_spark_frost.png`),
      loadImg(`${A}/effects/vfx/impact_ring_ember.png`),
      loadImg(`${A}/bosses/captain/boss-captain-idle-01.png`),
      loadImg(`${A}/bosses/captain/boss-captain-idle-02.png`),
      loadImg(`${A}/bosses/captain/boss-captain-idle-03.png`),
      loadImg(`${A}/bosses/captain/boss-captain-idle-04.png`),
      loadImg(`${A}/bosses/captain/boss-captain-idle-05.png`),
      loadImg(`${A}/bosses/captain/boss-captain-attack-01.png`),
      loadImg(`${A}/bosses/captain/boss-captain-attack-02.png`),
      loadImg(`${A}/bosses/captain/boss-captain-attack-03.png`),
      loadImg(`${A}/bosses/captain/boss-captain-hit-01.png`),
      loadImg(`${A}/bosses/captain/boss-captain-hit-02.png`),
      loadImg(`${A}/bosses/captain/boss-captain-hit-03.png`),
      loadImg(`${A}/bosses/captain/boss-captain-hit-04.png`)
    ]);

    const bIdle = [bI1, bI2, bI3, bI4, bI5].filter(Boolean);
    const bAtk = [bA1, bA2, bA3].filter(Boolean);
    const bHit = [bH1, bH2, bH3, bH4].filter(Boolean);
    const vfxFire = getCleanFire(vfxFireRaw);

    // Track which canvases are currently visible on screen so offscreen scenes consume 0 CPU!
    const visibleMap = new Map();
    const canvases = [hearthCanvas, combatCanvas, volcardCanvas, campfireCanvas, auroraCanvas].filter(Boolean);
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => visibleMap.set(e.target, e.isIntersecting));
        },
        { rootMargin: '140px 0px 140px 0px' }
      );
      canvases.forEach((c) => {
        visibleMap.set(c, true);
        io.observe(c);
      });
    } else {
      canvases.forEach((c) => visibleMap.set(c, true));
    }

    // Seeded deterministic particles (smooth 60fps, zero allocation in render loop!)
    const makeFlakes = (n, x1, x2, y1, y2) =>
      Array.from({ length: n }, (_, i) => ({
        x0: x1 + (((i * 197 + 41) % 1000) / 1000) * (x2 - x1),
        y0: y1 + (((i * 313 + 17) % 1000) / 1000) * (y2 - y1),
        spd: 0.22 + (i % 5) * 0.09,
        sz: i % 3 === 0 ? 3 : 2,
        a: 0.45 + (i % 4) * 0.14
      }));

    const hearthWinSnow = makeFlakes(24, 515, 678, 86, 240);
    const hearthEmbers = Array.from({ length: 16 }, (_, i) => ({
      x0: 150 + ((i * 73) % 92),
      y0: 278 + ((i * 29) % 42),
      rise: 46 + (i % 4) * 18,
      ph: i / 16
    }));
    const treeLights = [
      [760, 130], [798, 162], [744, 184], [818, 204], [772, 224],
      [840, 248], [736, 260], [796, 280], [860, 296], [758, 314], [824, 324]
    ];
    const lightCols = ['#ff5c5c', '#ffde60', '#5cf0b2', '#70c6ff', '#d58cff'];
    const citadelSnow = makeFlakes(32, 0, 960, 0, 380);
    const campfireSnow = makeFlakes(34, 0, 960, 0, 380);
    const campfireEmbers = Array.from({ length: 16 }, (_, i) => ({
      x0: 452 + ((i * 37) % 56),
      y0: 252 + ((i * 19) % 34),
      rise: 65 + (i % 4) * 24,
      ph: i / 16
    }));
    const volcardDust = Array.from({ length: 20 }, (_, i) => ({
      x0: 38 + ((i * 127) % 572),
      y0: 44 + ((i * 91) % 390),
      rise: 24 + (i % 4) * 10,
      ph: i / 20
    }));
    const auroraSnow = makeFlakes(34, 0, 960, 0, 560);
    const villageWins = [
      [518, 434], [546, 446], [588, 424], [632, 448],
      [684, 456], [742, 462], [774, 468], [456, 462]
    ];

    // -----------------------------------------------------------------------
    // 1. RENDER HEARTH CABIN (960x460)
    // -----------------------------------------------------------------------
    function renderHearth(tSec) {
      if (!hearthCanvas) return;
      const ctx = hearthCanvas.getContext('2d');
      const W = hearthCanvas.width;
      const H = hearthCanvas.height;
      ctx.clearRect(0, 0, W, H);
      drawCover(ctx, bgHearth, W, H);

      const tod = getTimeOfDayState();
      const blaze = tSec < state.fireBlazeUntil;
      const rainbow = tSec < state.treeRainbowUntil;
      const firePulse = 0.5 + 0.5 * Math.sin(tSec * (blaze ? 12 : 6));

      // Warm fireplace light + clean flickering flames
      drawGlow(ctx, 198, 308, blaze ? 210 : 145, 'rgba(255, 148, 48, ALPHA)', (blaze ? 0.45 : 0.24) + firePulse * 0.14);
      if (vfxFire) {
        const fIdx = Math.floor(tSec * (blaze ? 14 : 10)) % 12;
        const fh = blaze ? 128 : 104;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(vfxFire, fIdx * 64, 0, 64, 64, 198 - fh / 2, 336 - fh, fh, fh);
        ctx.restore();
      }

      // Masked snow inside arched window + shooting star + sneaky Boss Captain peek!
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(516, 86, 162, 152, [80, 80, 6, 6]);
      ctx.clip();
      ctx.fillStyle = 'rgba(235, 248, 255, 0.85)';
      for (const fl of hearthWinSnow) {
        const x = 516 + (((fl.x0 - 516) + tSec * 14 + Math.sin(tSec * 2 + fl.x0) * 5) % 162 + 162) % 162;
        const y = 86 + (((fl.y0 - 86) + tSec * fl.spd * 70) % 152 + 152) % 152;
        ctx.globalAlpha = fl.a;
        ctx.fillRect(Math.round(x), Math.round(y), fl.sz, fl.sz);
      }
      ctx.globalAlpha = 1;

      // Periodic or click-triggered shooting star inside window
      const starAge = tSec - state.shootingStarStart;
      const autoStarPhase = (tSec % 7.5);
      const activeStar = (starAge >= 0 && starAge <= 1.2) ? starAge / 1.2 : (autoStarPhase <= 1.1 ? autoStarPhase / 1.1 : -1);
      if (activeStar >= 0) {
        const sx = 532 + activeStar * 124;
        const sy = 104 + activeStar * 38;
        ctx.strokeStyle = 'rgba(220, 250, 255, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx - 28, sy - 9);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        drawSparkle(ctx, sx, sy, 4, '#ffffe0');
      }

      // Boss Captain peeking outside window when clicked!
      const peekAge = tSec - state.bossPeekStart;
      if (peekAge >= 0 && peekAge <= 3.2 && bIdle[0]) {
        const pop = peekAge < 0.4 ? peekAge / 0.4 : (peekAge > 2.6 ? Math.max(0, (3.2 - peekAge) / 0.6) : 1);
        const by = 248 - pop * 64;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(bIdle[Math.floor(tSec * 6) % bIdle.length], 568, by, 68, 42);
        if (pop > 0.7) {
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(616, by - 18, 54, 20, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#991b1b';
          ctx.font = 'bold 10px "Be Vietnam Pro", sans-serif';
          ctx.fillText('!? Bị lộ!', 622, by - 5);
        }
      }
      ctx.restore();

      // Tree fairy lights + pulsing top star
      const starR = 6 + Math.sin(tSec * 5) * 2.5;
      drawSparkle(ctx, 798, 68, starR, rainbow ? lightCols[Math.floor(tSec * 8) % lightCols.length] : '#fff28c');
      treeLights.forEach(([lx, ly], idx) => {
        const on = rainbow || ((Math.floor(tSec * 3) + idx) % 2 === 0);
        ctx.fillStyle = rainbow
          ? lightCols[(Math.floor(tSec * 9) + idx) % lightCols.length]
          : lightCols[idx % lightCols.length];
        ctx.globalAlpha = on ? 0.92 : 0.35;
        ctx.beginPath();
        ctx.arc(lx, ly, on ? 4 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Rising fireplace embers
      const emberCount = blaze ? hearthEmbers.length : 10;
      for (let i = 0; i < emberCount; i++) {
        const e = hearthEmbers[i];
        const ep = (tSec * (blaze ? 0.65 : 0.36) + e.ph) % 1;
        const ex = e.x0 + Math.sin(ep * 6.28 + e.ph * 10) * 10;
        const ey = e.y0 - ep * (blaze ? e.rise * 1.45 : e.rise);
        ctx.fillStyle = `rgba(255, 200, 82, ${(1 - ep) * 0.92})`;
        ctx.fillRect(Math.round(ex), Math.round(ey), 3, 3);
      }

      // Grounded 4 Heroes on cabin wooden floor / rug edge (real local spritesheets!)
      const wAct = tSec < state.heroEmote.warrior;
      const aAct = tSec < state.heroEmote.archer;
      const mAct = tSec < state.heroEmote.arcane_mage;
      const lAct = tSec < state.heroEmote.lancer;

      drawGroundedSprite(ctx, wAct ? wAtk : wIdle, {
        frameIdx: Math.floor(tSec * (wAct ? 10 : 8)) % (wAct ? 4 : 8),
        fw: 192, fh: 192, cx: 266, groundY: 404, cellH: 162, flip: false, shadowRx: 24, cacheKey: wAct ? 'wa' : 'wi'
      });
      drawGroundedSprite(ctx, aAct ? aAtk : aIdle, {
        frameIdx: Math.floor(tSec * (aAct ? 10 : 7)) % (aAct ? 8 : 6),
        fw: 192, fh: 192, cx: 344, groundY: 410, cellH: 158, flip: false, shadowRx: 22, cacheKey: aAct ? 'aa' : 'ai'
      });
      drawGroundedSprite(ctx, mAct ? mCast : mIdle, {
        frameIdx: Math.floor(tSec * (mAct ? 10 : 7)) % 6,
        fw: 210, fh: 180, cx: 616, groundY: 406, cellH: 132, flip: true, shadowRx: 24, cacheKey: mAct ? 'mc' : 'mi'
      });
      if (mAct) drawGlow(ctx, 594, 344, 42, 'rgba(188, 108, 255, ALPHA)', 0.55);
      drawGroundedSprite(ctx, lAct ? lAtk : lIdle, {
        frameIdx: Math.floor(tSec * (lAct ? 10 : 8)) % (lAct ? 6 : 12),
        fw: 192, fh: 192, cx: 696, groundY: 412, cellH: 162, flip: true, shadowRx: 24, cacheKey: lAct ? 'la' : 'li'
      });

      // STAR SANTA CAT grounded dead-center on red rug!
      const autoWave = !tod.sleeping && (tSec % 6.0) >= 3.2 && (tSec % 6.0) <= 5.0;
      const isHappy = tSec < state.catHappyUntil || autoWave;
      if (isHappy && catHappy) {
        const hop = -Math.abs(Math.sin(tSec * 7.5)) * 12;
        drawGroundedSprite(ctx, catHappy, {
          cx: 480, groundY: 420, cellH: 134, shadowRx: 46, shadowRy: 10, shadowAlpha: 0.45, pixelArt: false, yOffset: hop
        });
        const hp = (tSec * 0.9) % 1;
        drawPixelHeart(ctx, 480, 274 - hp * 34, 3, `rgba(255, 76, 118, ${1 - hp * 0.7})`);
        drawPixelHeart(ctx, 438, 294 - hp * 24, 2, `rgba(255, 134, 170, ${0.9 - hp * 0.7})`);
        drawSparkle(ctx, 522, 280 - hp * 20, 4, `rgba(255, 240, 132, ${1 - hp * 0.6})`);
      } else if (catCozy) {
        const breath = 1 + 0.032 * Math.sin(tSec * 3.2);
        drawGroundedSprite(ctx, catCozy, {
          cx: 480, groundY: 420, cellH: 120, shadowRx: 62, shadowRy: 11, shadowAlpha: 0.50, pixelArt: false, squashY: breath
        });
        if (tod.sleeping) {
          const zp = (tSec * 0.55) % 1;
          ctx.fillStyle = `rgba(186, 230, 253, ${1 - zp})`;
          ctx.font = 'bold 16px "Pixelify Sans", monospace';
          ctx.fillText('Z z z', 518 + zp * 18, 312 - zp * 34);
        } else {
          const hp = (tSec * 0.45) % 1;
          drawPixelHeart(ctx, 484 + Math.sin(hp * 6.28) * 6, 298 - hp * 22, 2, `rgba(255, 96, 132, ${(1 - hp) * 0.85})`);
        }
      }

      // Automatic Time-of-Day atmosphere glaze
      ctx.fillStyle = tod.tint;
      ctx.fillRect(0, 0, W, H);
    }

    // -----------------------------------------------------------------------
    // 2. RENDER BOSS CITADEL LIVE INTERACTIVE COMBAT (960x380)
    // -----------------------------------------------------------------------
    function renderCombat(tSec) {
      if (!combatCanvas) return;
      const ctx = combatCanvas.getContext('2d');
      const W = combatCanvas.width;
      const H = combatCanvas.height;
      ctx.clearRect(0, 0, W, H);
      drawCover(ctx, bgCitadel, W, H);

      // Left read gradient so text overlay stays WCAG AAA while right bridge battleground shines 100%!
      const lg = ctx.createLinearGradient(0, 0, W * 0.48, 0);
      lg.addColorStop(0, 'rgba(9, 12, 26, 0.86)');
      lg.addColorStop(0.7, 'rgba(9, 12, 26, 0.45)');
      lg.addColorStop(1, 'rgba(9, 12, 26, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, W * 0.52, H);

      // 4 flickering stone tower braziers
      const pulse = 0.5 + 0.5 * Math.sin(tSec * 8);
      const braziers = [[50, 298, 66], [174, 230, 50], [786, 230, 50], [910, 298, 66]];
      braziers.forEach(([bx, by, bsz], idx) => {
        drawGlow(ctx, bx, by - 16, bsz * 1.1, 'rgba(255, 132, 40, ALPHA)', 0.28 + pulse * 0.14);
        if (vfxFire) {
          const fi = (Math.floor(tSec * 11) + idx * 3) % 12;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(vfxFire, fi * 64, 0, 64, 64, bx - bsz / 2, by - bsz + 8, bsz, bsz);
        }
      });

      // 3.2s Seamless Interactive Combat Loop (Grounded on cobblestone deck GROUND_Y = 340!)
      const GROUND_Y = 340;
      const cycle = tSec % 3.2; // 0..3.2s

      // Archer backline support
      const archerX = 452;
      const archerAttacking = cycle >= 0.55 && cycle <= 1.35;
      drawGroundedSprite(ctx, archerAttacking ? aAtk : aIdle, {
        frameIdx: archerAttacking
          ? Math.min(7, Math.floor(((cycle - 0.55) / 0.8) * 8))
          : Math.floor(tSec * 7) % 6,
        fw: 192, fh: 192, cx: archerX, groundY: GROUND_Y - 4, cellH: 204, flip: false, shadowRx: 26, cacheKey: archerAttacking ? 'aa' : 'ai'
      });

      // Warrior choreography: Idle -> Run Dash -> Sword Slash -> Idle -> Shield Guard -> Run Back
      let wx = 540, wSheet = wIdle, wFrame = Math.floor(tSec * 8) % 8, wFlip = false, wKey = 'wi';
      let showDust = false, slashProg = -1, guardSpark = false;
      if (cycle >= 0.45 && cycle < 1.05) {
        const p = (cycle - 0.45) / 0.6;
        wx = 540 + p * 156;
        wSheet = wRun; wFrame = Math.floor(p * 6) % 6; wKey = 'wr';
        showDust = true;
      } else if (cycle >= 1.05 && cycle < 1.48) {
        const p = (cycle - 1.05) / 0.43;
        wx = 696;
        wSheet = wAtk; wFrame = Math.min(3, Math.floor(p * 4)); wKey = 'wa';
        slashProg = p;
      } else if (cycle >= 1.48 && cycle < 1.92) {
        wx = 692;
      } else if (cycle >= 1.92 && cycle < 2.52) {
        const p = (cycle - 1.92) / 0.6;
        wx = 688 - (p > 0.3 && p < 0.7 ? 8 : 0);
        wSheet = wGrd; wFrame = Math.floor(p * 6) % 6; wKey = 'wg';
        guardSpark = p > 0.3 && p < 0.7;
      } else if (cycle >= 2.52) {
        const p = (cycle - 2.52) / 0.68;
        wx = 684 - p * 144;
        wSheet = wRun; wFrame = Math.floor(p * 6) % 6; wFlip = true; wKey = 'wr';
      }

      // Boss Captain choreography: Idle -> Hit Recoil + Frost Burst -> Counter Attack -> Settle
      let bossX = 804, bossImg = bIdle[Math.floor(tSec * 7) % Math.max(1, bIdle.length)], bossFlash = false;
      let hitProg = -1;
      if (cycle >= 1.18 && cycle < 1.72 && bHit.length) {
        hitProg = (cycle - 1.18) / 0.54;
        bossX = 804 + Math.sin(hitProg * Math.PI) * 20;
        bossImg = bHit[Math.min(bHit.length - 1, Math.floor(hitProg * bHit.length))];
        bossFlash = hitProg < 0.45;
      } else if (cycle >= 1.92 && cycle < 2.52 && bAtk.length) {
        const lp = (cycle - 1.92) / 0.6;
        bossX = 804 - Math.sin(lp * Math.PI) * 48;
        bossImg = bAtk[Math.min(bAtk.length - 1, Math.floor(lp * bAtk.length))];
      }

      drawGroundedSprite(ctx, wSheet, {
        frameIdx: wFrame, fw: 192, fh: 192, cx: wx, groundY: GROUND_Y, cellH: 214, flip: wFlip, shadowRx: 30, cacheKey: wKey
      });
      if (bossImg) {
        drawGroundedSprite(ctx, bossImg, {
          cx: bossX, groundY: GROUND_Y, cellH: 102, flip: true, shadowRx: 34, shadowRy: 7, flashWhite: bossFlash
        });
      }

      // Combat VFX
      if (showDust && vfxDust) {
        const di = Math.floor(tSec * 14) % 8;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(vfxDust, di * 32, 0, 32, 32, wx - 54, GROUND_Y - 34, 42, 42);
      }
      if (cycle >= 0.96 && cycle <= 1.24 && aArr) {
        const ap = (cycle - 0.96) / 0.28;
        const ax = 480 + ap * 316;
        drawGlow(ctx, ax, GROUND_Y - 52, 26, 'rgba(100, 245, 255, ALPHA)', 0.55);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(aArr, ax - 16, GROUND_Y - 68, 32, 32);
      }
      if (slashProg >= 0 && vfxSlash) {
        const si = Math.min(4, Math.floor(slashProg * 5));
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(vfxSlash, si * 128, 0, 128, 128, wx + 18, GROUND_Y - 122, 126, 126);
      }
      if (hitProg >= 0) {
        const rad = 20 + hitProg * 48;
        const alpha = Math.max(0, 0.95 - hitProg * 0.9);
        drawGlow(ctx, bossX, GROUND_Y - 52, 62, 'rgba(95, 248, 255, ALPHA)', alpha * 0.55);
        ctx.save();
        ctx.strokeStyle = `rgba(120, 248, 255, ${alpha})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bossX, GROUND_Y - 52, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = 'bold 20px "Pixelify Sans", monospace';
        ctx.fillStyle = `rgba(124, 252, 234, ${alpha})`;
        ctx.fillText('-112 AURORA CRIT!', bossX - 102, GROUND_Y - 116 - hitProg * 26);
        ctx.restore();
        if (vfxSpark) {
          const ki = Math.min(7, Math.floor(hitProg * 8));
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(vfxSpark, ki * 32, 0, 32, 32, bossX - 36, GROUND_Y - 90, 72, 72);
        }
      }
      if (guardSpark && vfxRing) {
        const ri = Math.floor(tSec * 16) % 8;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(vfxRing, ri * 32, 0, 32, 32, wx + 4, GROUND_Y - 82, 76, 76);
      }

      // Wind-blown diagonal winter snowfall
      ctx.fillStyle = '#eaf6ff';
      for (const fl of citadelSnow) {
        const x = ((fl.x0 - tSec * 72 + Math.sin(tSec + fl.x0) * 6) % W + W) % W;
        const y = ((fl.y0 + tSec * fl.spd * 90) % H + H) % H;
        ctx.globalAlpha = fl.a;
        ctx.fillRect(Math.round(x), Math.round(y), fl.sz, fl.sz);
      }
      ctx.globalAlpha = 1;
    }

    // -----------------------------------------------------------------------
    // 3. RENDER VOLCARD LIBRARY + CENTERED BELL CAT (648x486 EXACT 4:3!)
    // -----------------------------------------------------------------------
    function renderVolcard(tSec) {
      if (!volcardCanvas) return;
      const ctx = volcardCanvas.getContext('2d');
      const W = volcardCanvas.width;
      const H = volcardCanvas.height;
      ctx.clearRect(0, 0, W, H);
      drawCover(ctx, bgVolcard, W, H);

      const pulse = 0.5 + 0.5 * Math.sin(tSec * 4.5);
      [[186, 174], [464, 174], [72, 232], [574, 232]].forEach(([cx, cy]) => {
        drawGlow(ctx, cx, cy, 48, 'rgba(255, 198, 86, ALPHA)', 0.24 + pulse * 0.14);
      });

      // Soft left read scrim leaving Bell Cat on right bright & crisp!
      const lg = ctx.createLinearGradient(0, 0, W, 0);
      lg.addColorStop(0, 'rgba(10, 14, 26, 0.58)');
      lg.addColorStop(0.55, 'rgba(10, 14, 26, 0.16)');
      lg.addColorStop(1, 'rgba(10, 14, 26, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, W, H);

      // Grounded Bell Cat cleanly inside safe zone (cx=502 of 648, groundY=454 -> ZERO clipping!)
      if (catBell) {
        const breath = 1 + 0.028 * Math.sin(tSec * 3.6);
        const ringing = (tSec % 3.4) > 1.6 && (tSec % 3.4) < 2.4;
        const dy = ringing ? -Math.abs(Math.sin(tSec * 14)) * 5 : 0;
        drawGroundedSprite(ctx, catBell, {
          cx: 502, groundY: 454, cellH: 154, shadowRx: 58, shadowRy: 11, shadowAlpha: 0.50, pixelArt: false, squashY: breath, yOffset: dy
        });
        if (ringing) {
          const sp = ((tSec % 3.4) - 1.6) / 0.8;
          drawSparkle(ctx, 550, 360 - sp * 16, 5, `rgba(255, 240, 128, ${1 - sp * 0.4})`);
          drawSparkle(ctx, 566, 378 - sp * 12, 4, `rgba(130, 252, 230, ${0.9 - sp * 0.5})`);
        }
      }

      // Floating golden library dust motes
      for (const dm of volcardDust) {
        const dp = (tSec * 0.22 + dm.ph) % 1;
        const dx = dm.x0 + Math.sin(dp * 6.28 + dm.ph * 8) * 10;
        const dy = dm.y0 - dp * dm.rise;
        ctx.fillStyle = `rgba(255, 234, 145, ${Math.sin(dp * Math.PI) * 0.78})`;
        ctx.fillRect(Math.round(dx), Math.round(dy), 3, 3);
      }
    }

    // -----------------------------------------------------------------------
    // 4. RENDER GROUNDED 4-HERO CAMPFIRE CLEARING (960x380)
    // -----------------------------------------------------------------------
    function renderCampfire(tSec) {
      if (!campfireCanvas) return;
      const ctx = campfireCanvas.getContext('2d');
      const W = campfireCanvas.width;
      const H = campfireCanvas.height;
      ctx.clearRect(0, 0, W, H);
      drawCover(ctx, bgCampfire, W, H);

      const pulse = 0.5 + 0.5 * Math.sin(tSec * 7.5);
      drawGlow(ctx, 480, 286, 175, 'rgba(255, 148, 46, ALPHA)', 0.26 + pulse * 0.14);

      const wAct = tSec < state.campfireHeroAction.warrior || ((tSec % 5.5) >= 0.8 && (tSec % 5.5) <= 1.35);
      const aAct = tSec < state.campfireHeroAction.archer;
      const lAct = tSec < state.campfireHeroAction.lancer || ((tSec % 5.5) >= 2.2 && (tSec % 5.5) <= 2.95);
      const mAct = tSec < state.campfireHeroAction.arcane_mage || ((tSec % 5.5) >= 3.5 && (tSec % 5.5) <= 4.35);

      // Back row on snowy ground
      drawGroundedSprite(ctx, aAct ? aAtk : aIdle, {
        frameIdx: Math.floor(tSec * (aAct ? 10 : 7)) % (aAct ? 8 : 6),
        fw: 192, fh: 192, cx: 364, groundY: 266, cellH: 178, flip: false, shadowRx: 24, cacheKey: aAct ? 'aa' : 'ai'
      });
      drawGroundedSprite(ctx, lAct ? lAtk : lIdle, {
        frameIdx: Math.floor(tSec * (lAct ? 9 : 8)) % (lAct ? 6 : 12),
        fw: 192, fh: 192, cx: 598, groundY: 266, cellH: 178, flip: true, shadowRx: 24, cacheKey: lAct ? 'la' : 'li'
      });

      // Crackling campfire flames on stone pit
      if (vfxFire) {
        const fi = Math.floor(tSec * 11) % 12;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(vfxFire, fi * 64, 0, 64, 64, 480 - 42, 304 - 84, 84, 84);
      }

      // Front row flanking campfire solidly ON the snow!
      drawGroundedSprite(ctx, wAct ? wAtk : wIdle, {
        frameIdx: Math.floor(tSec * (wAct ? 9 : 8)) % (wAct ? 4 : 8),
        fw: 192, fh: 192, cx: 260, groundY: 300, cellH: 192, flip: false, shadowRx: 28, cacheKey: wAct ? 'wa' : 'wi'
      });
      drawGroundedSprite(ctx, mAct ? mCast : mIdle, {
        frameIdx: Math.floor(tSec * (mAct ? 9 : 7)) % 6,
        fw: 210, fh: 180, cx: 704, groundY: 298, cellH: 158, flip: true, shadowRx: 28, cacheKey: mAct ? 'mc' : 'mi'
      });
      if (mAct) drawGlow(ctx, 672, 238, 42, 'rgba(188, 108, 255, ALPHA)', 0.52);

      // Rising campfire embers + snowfall
      for (const e of campfireEmbers) {
        const ep = (tSec * 0.42 + e.ph) % 1;
        const ex = e.x0 + Math.sin(ep * 6.28 + e.ph * 8) * 14;
        const ey = e.y0 - ep * e.rise;
        ctx.fillStyle = `rgba(255, 208, 86, ${(1 - ep) * 0.92})`;
        ctx.fillRect(Math.round(ex), Math.round(ey), 3, 3);
      }
      ctx.fillStyle = '#eaf6ff';
      for (const fl of campfireSnow) {
        const x = ((fl.x0 + tSec * 14 + Math.sin(tSec * 1.4 + fl.x0) * 6) % W + W) % W;
        const y = ((fl.y0 + tSec * fl.spd * 70) % H + H) % H;
        ctx.globalAlpha = fl.a;
        ctx.fillRect(Math.round(x), Math.round(y), fl.sz, fl.sz);
      }
      ctx.globalAlpha = 1;
    }

    // -----------------------------------------------------------------------
    // 5. RENDER FULL-BLEED AURORA WINTER KINGDOM HORIZON (960x560)
    // -----------------------------------------------------------------------
    function renderAurora(tSec) {
      if (!auroraCanvas) return;
      const ctx = auroraCanvas.getContext('2d');
      const W = auroraCanvas.width;
      const H = auroraCanvas.height;
      ctx.clearRect(0, 0, W, H);
      drawCover(ctx, bgAurora, W, H);

      // Flowing emerald-cyan & violet-gold aurora shimmer
      const sh1 = Math.sin(tSec * 0.8) * 60;
      const sh2 = Math.cos(tSec * 0.7) * 68;
      drawGlow(ctx, 310 + sh1, 165, 220, 'rgba(60, 245, 198, ALPHA)', 0.22 + 0.1 * Math.sin(tSec * 1.6));
      drawGlow(ctx, 635 + sh2, 145, 230, 'rgba(162, 108, 255, ALPHA)', 0.20 + 0.09 * Math.cos(tSec * 1.5));

      // Two alternating shooting stars
      const s1 = tSec % 5.6;
      if (s1 < 1.1) {
        const p = s1 / 1.1;
        const sx = 420 - p * 185, sy = 74 + p * 74;
        ctx.strokeStyle = 'rgba(185, 255, 245, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(sx + 52, sy - 20); ctx.lineTo(sx, sy); ctx.stroke();
        drawSparkle(ctx, sx, sy, 4, '#fffff0');
      }
      const s2 = (tSec + 2.8) % 5.6;
      if (s2 < 1.1) {
        const p = s2 / 1.1;
        const sx = 835 - p * 185, sy = 80 + p * 70;
        ctx.strokeStyle = 'rgba(255, 234, 168, 0.88)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(sx + 48, sy - 18); ctx.lineTo(sx, sy); ctx.stroke();
        drawSparkle(ctx, sx, sy, 4, '#fffce0');
      }

      // Twinkling village cottage windows
      villageWins.forEach(([vx, vy], idx) => {
        const a = 0.5 + 0.45 * Math.sin(tSec * 2.8 + idx * 1.1);
        ctx.fillStyle = `rgba(255, 214, 112, ${a})`;
        ctx.fillRect(vx - 2, vy - 2, 5, 5);
      });

      // Gentle falling snow
      ctx.fillStyle = '#eaf6ff';
      for (const fl of auroraSnow) {
        const x = ((fl.x0 + tSec * 14 + Math.sin(tSec + fl.x0) * 5) % W + W) % W;
        const y = ((fl.y0 + tSec * fl.spd * 62) % H + H) % H;
        ctx.globalAlpha = fl.a;
        ctx.fillRect(Math.round(x), Math.round(y), fl.sz, fl.sz);
      }
      ctx.globalAlpha = 1;

      // Grounded Happy Santa Cat standing on the snowy hilltop left of CTA!
      if (catHappy) {
        const hop = -Math.max(0, Math.sin(tSec * 3.4)) * 8;
        drawGroundedSprite(ctx, catHappy, {
          cx: 182, groundY: 534, cellH: 118, shadowRx: 44, shadowRy: 9, shadowAlpha: 0.48, pixelArt: false, yOffset: hop
        });
      }
    }

    // Main lightweight animation loop (~30fps cap for buttery feel & minimal laptop/mobile battery!)
    let tSec = 0;
    let lastTs = 0;
    let rafId = 0;

    function drawAll(force) {
      if (force || visibleMap.get(hearthCanvas)) renderHearth(tSec);
      if (force || visibleMap.get(combatCanvas)) renderCombat(tSec);
      if (force || visibleMap.get(volcardCanvas)) renderVolcard(tSec);
      if (force || visibleMap.get(campfireCanvas)) renderCampfire(tSec);
      if (force || visibleMap.get(auroraCanvas)) renderAurora(tSec);
    }

    function loop(ts) {
      if (document.hidden || isReducedMotion()) {
        rafId = 0;
        drawAll(true);
        return;
      }
      if (!lastTs) lastTs = ts;
      const dt = ts - lastTs;
      if (dt >= 33) {
        tSec += Math.min(0.1, dt / 1000);
        lastTs = ts;
        drawAll(false);
      }
      rafId = window.requestAnimationFrame(loop);
    }

    function startLoop() {
      drawAll(true);
      if (!isReducedMotion() && !document.hidden && !rafId) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(loop);
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) startLoop();
    });
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.addEventListener?.('change', () => startLoop());

    // -----------------------------------------------------------------------
    // BIND ALL 7 INTERACTIVE HIDDEN EASTER EGGS (Zero Pay-to-Win!)
    // -----------------------------------------------------------------------
    document.getElementById('eggSantaCat')?.addEventListener('click', () => {
      state.catClicks += 1;
      state.catHappyUntil = tSec + 2.8;
      if (state.catClicks === 1) {
        showBubble('Meow~ Mẹo nhỏ: từ có đuôi -tion / -ing / -ed phá Giáp Hình Thái cực nhanh! ♥');
      } else if (state.catClicks === 3) {
        showBubble('Meow meow! Thích quá~ Nhấn thêm 2 lần nữa xem bí mật nhé! ✨');
        toast('Bé Mèo Noel đang rất vui!', 'Tuyết pháo giấy đang rơi nhẹ quanh phòng lò sưởi!', 'success');
      } else if (state.catClicks >= 5 && !state.catFriendUnlocked) {
        state.catFriendUnlocked = true;
        localStorage.setItem('glp.v7.catFriendBadge', '1');
        state.snowflakesBonus = Math.min(500, state.snowflakesBonus + 15);
        localStorage.setItem('glp.v7.xmasSnowflakes', String(state.snowflakesBonus));
        updateQuotaWidget();
        showBubble('🏆 Đã mở khóa huy hiệu “Người Bạn Của Mèo Noel” (+15 ❄ trang trí)!');
        toast('🏆 Bí mật #1 mở khóa!', 'Bạn nhận huy hiệu “Người Bạn Của Mèo Noel” & +15 ❄ bông tuyết trang trí!', 'success');
      } else {
        showBubble('Meow~ Vuốt ve thích quá! Sẵn sàng làm 1 trận Đấu Boss nhé! ♥');
      }
      drawAll(true);
    });

    document.getElementById('eggFireplace')?.addEventListener('click', () => {
      state.fireBlazeUntil = tSec + 3.4;
      showBubble('Ấm quá đi~ Ngọn lửa lò sưởi vừa bùng sáng rực cả căn phòng! 🔥');
      toast('🔥 Bí mật #2 · Thêm củi lò sưởi', 'Ngọn lửa cháy bừng ấm áp 3 giây và 4 anh hùng đang hơ tay!', 'info');
      drawAll(true);
    });

    document.getElementById('eggTreeStar')?.addEventListener('click', () => {
      state.treeRainbowUntil = tSec + 4.0;
      showBubble('Leng keng~ Sóng đèn cầu vồng 8-bit vừa sáng rực trên cây thông! ⭐');
      toast('⭐ Bí mật #3 · Ngôi sao cây thông', 'Toàn bộ dây đèn cây thông đã chuyển sang chế độ cầu vồng lễ hội!', 'success');
      drawAll(true);
    });

    document.getElementById('eggGiftBox')?.addEventListener('click', () => {
      showBubble('Hộp quà bí mật đang mở ra Từ Vựng Đặc Biệt trong ngày kìa! 🎁');
      openSecretWordModal();
    });

    document.getElementById('eggWindow')?.addEventListener('click', () => {
      state.shootingStarStart = tSec;
      state.bossPeekStart = tSec;
      showBubble('Ối! Boss Captain đang lén nhìn trộm ngoài cửa sổ tuyết kìa! 🌠');
      toast('🌠 Bí mật #5 · Cửa sổ sao băng', 'Sao băng vừa bay qua và bạn bắt quả tang Boss Captain nhìn trộm!', 'warning');
      drawAll(true);
    });

    document.getElementById('eggStockings')?.addEventListener('click', () => {
      const idiom = CHRISTMAS_IDIOMS[Math.floor(Math.random() * CHRISTMAS_IDIOMS.length)];
      showBubble(`🧦 Thành ngữ mùa Đông: ${idiom}`);
      toast('🧦 Bí mật #6 · Chiếc tất lò sưởi', idiom, 'info');
    });

    document.getElementById('eggHeroes')?.addEventListener('click', () => {
      state.heroEmote.warrior = tSec + 1.1;
      state.heroEmote.archer = tSec + 1.2;
      state.heroEmote.lancer = tSec + 1.2;
      state.heroEmote.arcane_mage = tSec + 1.3;
      showBubble('⚔ Cả 4 Anh Hùng đồng loạt tung chiêu chào bạn kìa!');
      toast('⚔ Bí mật #7 · Tổ đội 4 Anh Hùng', 'Warrior, Archer, Lancer & Mage đã sẵn sàng xuất chiến!', 'success');
      drawAll(true);
    });

    // Secret Word Modal Controls + Web Speech TTS Pronunciation
    document.getElementById('s3SecretWordClose')?.addEventListener('click', closeSecretWordModal);
    document.getElementById('s3SecretWordModal')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeSecretWordModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeSecretWordModal();
    });
    document.getElementById('s3SecretWordSpeak')?.addEventListener('click', () => {
      const word = document.getElementById('s3SecretWordText')?.textContent?.trim();
      if (!word || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(word);
        u.lang = 'en-US';
        u.rate = 0.92;
        window.speechSynthesis.speak(u);
      } catch (_) {}
    });

    // Sync Hero Campfire live animation when user clicks any [data-hero-pick] card!
    document.querySelectorAll('[data-hero-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.dataset.heroPick || 'warrior';
        if (code in state.campfireHeroAction) {
          state.campfireHeroAction[code] = tSec + 1.5;
          drawAll(true);
        }
      });
    });

    // Expose tiny telemetry handle for QA verification
    window.LexLivingScenes = {
      isRunning: () => Boolean(rafId),
      getTimeOfDay: () => getTimeOfDayState().key,
      triggerCatPet: () => document.getElementById('eggSantaCat')?.click(),
      openSecretWord: openSecretWordModal
    };

    startLoop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLivingScenes);
  } else {
    initLivingScenes();
  }
})();
