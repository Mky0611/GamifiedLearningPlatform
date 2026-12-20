/**
 * LexRaid V7 — Option S3 Living Pixel Scenes Engine (Full HD HiDPI + Autonomous Living World)
 * Renders 5 razor-sharp Full HD grounded multi-frame pixel-art animated stages using real local spritesheets,
 * automatic 4 Time-of-Day lighting by real system clock (no manual season switcher),
 * autonomous character choreography + distinct seamless Hover vs Click reactions (ZERO visible boxes or dots),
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
   * Synchronize a canvas backing buffer to crisp Full HD / HiDPI while preserving exact logical coordinates.
   * Returns { ctx, W, H, scale } where W & H are always the logical design dimensions (e.g. 960x460).
   */
  function prepHiDPICanvas(canvas, logicalW, logicalH) {
    if (!canvas) return null;
    const isMobile = (window.innerWidth || 1280) <= 680;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.clientWidth || logicalW;
    // Guarantee full crispness: minimum 2x logical (1920px wide on desktop, 1296px on Volcard) so Full HD backgrounds shine!
    const desiredScale = isMobile
      ? Math.min(1.6, Math.max(1.25, (cssW * dpr) / logicalW))
      : Math.min(2.25, Math.max(2.0, (cssW * dpr) / logicalW));
    const targetW = Math.round(logicalW * desiredScale);
    const targetH = Math.round(logicalH * desiredScale);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const scaleX = canvas.width / logicalW;
    const scaleY = canvas.height / logicalH;
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    return { ctx, W: logicalW, H: logicalH, scale: scaleX };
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
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  }

  function drawPixelSheet(ctx, img, sx, sy, sw, sh, dx, dy, dw, dh) {
    if (!img) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    ctx.restore();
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

  function drawFloorAura(ctx, cx, gy, rx, ry, colorStr, alpha = 0.42) {
    ctx.save();
    ctx.translate(cx, gy);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
    g.addColorStop(0, colorStr.replace('ALPHA', String(alpha)));
    g.addColorStop(0.65, colorStr.replace('ALPHA', String(alpha * 0.45)));
    g.addColorStop(1, colorStr.replace('ALPHA', '0'));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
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
    if (!pixelArt) ctx.imageSmoothingQuality = 'high';
    ctx.translate(cx, groundY - footPxFromTop + dh / 2 + yOffset);
    if (flip) ctx.scale(-1, 1);
    if (flashWhite) {
      ctx.filter = 'brightness(2.4) saturate(0.2)';
    }
    ctx.drawImage(img, sx, 0, fw, fh, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }

  function drawSparkle(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.fillRect(x - r, y - 1, r * 2, 2);
    ctx.fillRect(x - 1, y - r, 2, r * 2);
    ctx.restore();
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
    ctx.save();
    ctx.fillStyle = color;
    const ox = cx - (7 * s) / 2;
    const oy = cy - (6 * s) / 2;
    for (let r = 0; r < pat.length; r++) {
      for (let c = 0; c < pat[r].length; c++) {
        if (pat[r][c] === '1') {
          ctx.fillRect(ox + c * s, oy + r * s, s, s);
        }
      }
    }
    ctx.restore();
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
        tint: 'rgba(135, 206, 250, 0.06)',
        greeting: 'Chào buổi sáng! Làm 5 thẻ Volcard khởi động nhé! ☀',
        sleeping: false
      };
    }
    if (h >= 12 && h < 18) {
      return {
        key: 'sunset',
        icon: '🌇',
        label: `${hh}:${mm} · Chiều Hoàng Hôn Ấm · Tự động theo giờ thực`,
        tint: 'rgba(255, 160, 72, 0.07)',
        greeting: 'Keng keng! Đến giờ ôn từ SM-2 buổi chiều rồi!',
        sleeping: false
      };
    }
    if (h >= 18 && h < 23) {
      return {
        key: 'night',
        icon: '🌙',
        label: `${hh}:${mm} · Đêm Giáng Sinh Rực Rỡ · Tự động theo giờ thực`,
        tint: 'rgba(14, 24, 52, 0.04)',
        greeting: 'Meow~ Lò sưởi ấm quá! Rê chuột hoặc chạm vào bọn mình xem phản ứng nhé! ♥',
        sleeping: false
      };
    }
    return {
      key: 'midnight',
      icon: '✨',
      label: `${hh}:${mm} · Đêm Khuya Sao Băng · Tự động theo giờ thực`,
      tint: 'rgba(10, 18, 46, 0.14)',
      greeting: 'Zzz... Meow~ Đêm khuya rồi nhưng bọn mình vẫn thức canh lò sưởi cùng bạn đó! ✨',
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
    catBurstStart: -10,
    fireBlazeUntil: 0,
    treeRainbowUntil: 0,
    stockingSparkUntil: 0,
    bossPeekStart: -10,
    shootingStarStart: -10,
    heroEmote: { warrior: 0, archer: 0, lancer: 0, arcane_mage: 0 },
    campfireHeroAction: { warrior: 0, archer: 0, lancer: 0, arcane_mage: 0 },
    // Hover states (distinct subtle organic feedback — ZERO boxes!)
    hoveredEgg: null, // 'cat' | 'fire' | 'stockings' | 'window' | 'star' | 'gifts' | 'heroes-left' | 'heroes-right' | null
    hoveredHero: null, // 'warrior' | 'archer' | 'lancer' | 'arcane_mage' | null (live moving hit test!)
    pointerX: -1,
    pointerY: -1,
    combatHover: false,
    combatBoostUntil: 0,
    volcardBellUntil: 0,
    volcardHover: false,
    campfireHover: false,
    auroraHover: false,
    auroraBoostUntil: 0,
    snowflakesBonus: Number(localStorage.getItem('glp.v7.xmasSnowflakes') || 320),
    catFriendUnlocked: localStorage.getItem('glp.v7.catFriendBadge') === '1'
  };

  // Live moving positions of Hearth Cabin heroes for accurate hover detection without boxes
  const hearthHeroPos = {
    warrior: { x: 256, y: 404 },
    archer: { x: 344, y: 410 },
    arcane_mage: { x: 616, y: 406 },
    lancer: { x: 698, y: 412 }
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

    // Load all crisp Full HD visual assets in parallel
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
        sz: i % 3 === 0 ? 2.6 : 1.8,
        a: 0.45 + (i % 4) * 0.14
      }));

    const hearthWinSnow = makeFlakes(28, 515, 678, 86, 240);
    const hearthEmbers = Array.from({ length: 22 }, (_, i) => ({
      x0: 148 + ((i * 73) % 98),
      y0: 276 + ((i * 29) % 44),
      rise: 46 + (i % 4) * 20,
      ph: i / 22
    }));
    const treeLights = [
      [760, 130], [798, 162], [744, 184], [818, 204], [772, 224],
      [840, 248], [736, 260], [796, 280], [860, 296], [758, 314], [824, 324]
    ];
    const lightCols = ['#ff5c5c', '#ffde60', '#5cf0b2', '#70c6ff', '#d58cff'];
    const citadelSnow = makeFlakes(36, 0, 960, 0, 380);
    const campfireSnow = makeFlakes(38, 0, 960, 0, 380);
    const campfireEmbers = Array.from({ length: 20 }, (_, i) => ({
      x0: 452 + ((i * 37) % 56),
      y0: 252 + ((i * 19) % 34),
      rise: 65 + (i % 4) * 24,
      ph: i / 20
    }));
    const volcardDust = Array.from({ length: 22 }, (_, i) => ({
      x0: 38 + ((i * 127) % 572),
      y0: 44 + ((i * 91) % 390),
      rise: 24 + (i % 4) * 10,
      ph: i / 22
    }));
    const auroraSnow = makeFlakes(38, 0, 960, 0, 560);
    const villageWins = [
      [518, 434], [546, 446], [588, 424], [632, 448],
      [684, 456], [742, 462], [774, 468], [456, 462]
    ];

    // -----------------------------------------------------------------------
    // 1. RENDER HEARTH CABIN (Logical 960x460 -> Full HD 1920x920!)
    //    Autonomous Living Characters + Distinct Seamless Hover & Click Reactions
    // -----------------------------------------------------------------------
    function renderHearth(tSec) {
      const prep = prepHiDPICanvas(hearthCanvas, 960, 460);
      if (!prep) return;
      const { ctx, W, H } = prep;
      ctx.clearRect(0, 0, W, H);
      drawCover(ctx, bgHearth, W, H);

      const tod = getTimeOfDayState();
      const blaze = tSec < state.fireBlazeUntil;
      const fireHover = state.hoveredEgg === 'fire';
      const rainbow = tSec < state.treeRainbowUntil;
      const starHover = state.hoveredEgg === 'star';
      const winHover = state.hoveredEgg === 'window';
      const giftHover = state.hoveredEgg === 'gifts';
      const stockHover = state.hoveredEgg === 'stockings' || tSec < state.stockingSparkUntil;
      const catHover = state.hoveredEgg === 'cat';

      const fireBoost = blaze ? 1.38 : (fireHover ? 1.16 : 1.0);
      const firePulse = 0.5 + 0.5 * Math.sin(tSec * (blaze ? 12 : (fireHover ? 9 : 6)));

      // Warm fireplace light + clean flickering flames (brightens naturally on hover, roars on click!)
      drawGlow(
        ctx,
        198,
        308,
        148 * fireBoost,
        'rgba(255, 148, 48, ALPHA)',
        (blaze ? 0.46 : (fireHover ? 0.34 : 0.24)) + firePulse * 0.14
      );
      if (vfxFire) {
        const fIdx = Math.floor(tSec * (blaze ? 15 : (fireHover ? 12 : 10))) % 12;
        const fh = Math.round(104 * (blaze ? 1.24 : (fireHover ? 1.11 : 1.0)));
        drawPixelSheet(ctx, vfxFire, fIdx * 64, 0, 64, 64, 198 - fh / 2, 336 - fh, fh, fh);
      }

      // Stockings shimmer on hover / click (ZERO boxes!)
      if (stockHover) {
        const sp = 0.5 + 0.5 * Math.sin(tSec * 8);
        drawGlow(ctx, 162, 176, 46, 'rgba(255, 224, 128, ALPHA)', 0.22 + sp * 0.14);
        drawGlow(ctx, 272, 176, 46, 'rgba(255, 224, 128, ALPHA)', 0.22 + sp * 0.14);
        drawSparkle(ctx, 152 + Math.sin(tSec * 5) * 6, 166, 4.5, '#fff4b8');
        drawSparkle(ctx, 276 + Math.cos(tSec * 5) * 6, 172, 4.5, '#fff4b8');
      }

      // Masked snow inside arched window + shooting stars + autonomous/clicked Boss Captain peek!
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(516, 86, 162, 152, [80, 80, 6, 6]);
      ctx.clip();
      if (winHover) {
        drawGlow(ctx, 628, 126, 76, 'rgba(186, 230, 255, ALPHA)', 0.24 + 0.08 * Math.sin(tSec * 5));
      }
      ctx.fillStyle = 'rgba(235, 248, 255, 0.88)';
      const snowSpeedMult = winHover ? 1.75 : 1.0;
      for (const fl of hearthWinSnow) {
        const x = 516 + (((fl.x0 - 516) + tSec * 14 * snowSpeedMult + Math.sin(tSec * 2 + fl.x0) * 6) % 162 + 162) % 162;
        const y = 86 + (((fl.y0 - 86) + tSec * fl.spd * 68 * snowSpeedMult) % 152 + 152) % 152;
        ctx.globalAlpha = fl.a;
        ctx.fillRect(x, y, fl.sz, fl.sz);
      }
      ctx.globalAlpha = 1;

      // Periodic or click-triggered shooting star inside window
      const starAge = tSec - state.shootingStarStart;
      const autoStarPhase = (tSec % 7.5);
      const activeStar = (starAge >= 0 && starAge <= 1.2)
        ? starAge / 1.2
        : (autoStarPhase <= 1.1 ? autoStarPhase / 1.1 : -1);
      if (activeStar >= 0) {
        const sx = 532 + activeStar * 124;
        const sy = 104 + activeStar * 38;
        ctx.strokeStyle = 'rgba(220, 250, 255, 0.92)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx - 28, sy - 9);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        drawSparkle(ctx, sx, sy, 4.5, '#ffffe0');
      }

      // Boss Captain: CLICKED startled peek ("!? Bị lộ!"), HOVERED curious silhouette, or AUTONOMOUS sneak peek every 16s!
      const clickPeekAge = tSec - state.bossPeekStart;
      const clickPeekActive = clickPeekAge >= 0 && clickPeekAge <= 3.2;
      const autoPeekPhase = tSec % 16.0;
      const autoPeekActive = autoPeekPhase >= 11.4 && autoPeekPhase <= 14.0;

      if (bIdle[0] && (clickPeekActive || autoPeekActive || winHover)) {
        let pop = 0;
        let showExclaim = false;
        if (clickPeekActive) {
          pop = clickPeekAge < 0.35 ? clickPeekAge / 0.35 : (clickPeekAge > 2.6 ? Math.max(0, (3.2 - clickPeekAge) / 0.6) : 1);
          showExclaim = pop > 0.65;
        } else if (winHover) {
          pop = 0.56 + 0.08 * Math.sin(tSec * 5);
        } else {
          const ap = autoPeekPhase - 11.4;
          pop = ap < 0.5 ? ap / 0.5 : (ap > 2.0 ? Math.max(0, (2.6 - ap) / 0.6) : 0.72);
        }
        const by = 248 - pop * 64;
        drawPixelSheet(
          ctx,
          bIdle[Math.floor(tSec * 6) % bIdle.length],
          0, 0,
          bIdle[0].naturalWidth || bIdle[0].width,
          bIdle[0].naturalHeight || bIdle[0].height,
          568, by, 68, 42
        );
        if (showExclaim) {
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(614, by - 19, 58, 20, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#991b1b';
          ctx.font = 'bold 10px "Be Vietnam Pro", sans-serif';
          ctx.fillText('!? Bị lộ!', 621, by - 6);
        }
      }
      ctx.restore();

      // Tree fairy lights + pulsing top star (shimmers brightly on hover, rainbow wave on click!)
      const starR = (starHover ? 10 : 6.5) + Math.sin(tSec * (starHover ? 9 : 5)) * 2.5;
      if (starHover || rainbow) {
        drawGlow(ctx, 798, 68, starHover ? 48 : 38, 'rgba(255, 236, 128, ALPHA)', 0.42);
      }
      drawSparkle(
        ctx,
        798,
        68,
        starR,
        rainbow ? lightCols[Math.floor(tSec * 8) % lightCols.length] : '#fff4a3'
      );
      treeLights.forEach(([lx, ly], idx) => {
        const on = rainbow || starHover || ((Math.floor(tSec * 3) + idx) % 2 === 0);
        ctx.fillStyle = rainbow
          ? lightCols[(Math.floor(tSec * 9) + idx) % lightCols.length]
          : lightCols[idx % lightCols.length];
        ctx.globalAlpha = on ? 0.94 : 0.36;
        ctx.beginPath();
        ctx.arc(lx, ly, on ? (starHover ? 4.4 : 3.8) : 2.4, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Gift boxes shimmer autonomously & brighten smoothly on hover (ZERO boxes!)
      if (giftHover || (tSec % 4.6) > 3.9) {
        const ga = giftHover ? 0.95 : 0.65;
        drawGlow(ctx, 792, 354, giftHover ? 72 : 44, 'rgba(255, 214, 96, ALPHA)', giftHover ? 0.26 : 0.12);
        drawSparkle(ctx, 756 + Math.sin(tSec * 4) * 4, 326, giftHover ? 5.5 : 3.5, `rgba(255, 244, 168, ${ga})`);
        drawSparkle(ctx, 842 + Math.cos(tSec * 4.5) * 4, 336, giftHover ? 5 : 3.2, `rgba(128, 248, 224, ${ga})`);
      }

      // Rising fireplace embers
      const emberCount = blaze ? hearthEmbers.length : (fireHover ? 16 : 11);
      for (let i = 0; i < emberCount; i++) {
        const e = hearthEmbers[i];
        const ep = (tSec * (blaze ? 0.72 : (fireHover ? 0.52 : 0.36)) + e.ph) % 1;
        const ex = e.x0 + Math.sin(ep * 6.28 + e.ph * 10) * 10;
        const ey = e.y0 - ep * (blaze ? e.rise * 1.48 : (fireHover ? e.rise * 1.2 : e.rise));
        ctx.fillStyle = `rgba(255, 204, 88, ${(1 - ep) * 0.92})`;
        ctx.fillRect(ex, ey, 2.6, 2.6);
      }

      // =====================================================================
      // AUTONOMOUS LIVING 4 HEROES (Always patrolling/practicing on their own!)
      // + Distinct HOVER salute aura & CLICK squad combo VFX!
      // =====================================================================
      const wClick = tSec < state.heroEmote.warrior;
      const aClick = tSec < state.heroEmote.archer;
      const mClick = tSec < state.heroEmote.arcane_mage;
      const lClick = tSec < state.heroEmote.lancer;

      const wHover = state.hoveredHero === 'warrior' || (!state.hoveredHero && state.hoveredEgg === 'heroes-left');
      const aHover = state.hoveredHero === 'archer' || (!state.hoveredHero && state.hoveredEgg === 'heroes-left');
      const mHover = state.hoveredHero === 'arcane_mage' || (!state.hoveredHero && state.hoveredEgg === 'heroes-right');
      const lHover = state.hoveredHero === 'lancer' || (!state.hoveredHero && state.hoveredEgg === 'heroes-right');

      // 1) WARRIOR autonomous patrol between fireplace & rug (8.0s loop)
      const wCycle = tSec % 8.0;
      let wX = 256, wSheet = wIdle, wFrame = Math.floor(tSec * 8) % 8, wFlip = false, wKey = 'wi', wDust = false;
      if (wClick) {
        wX = 274;
        wSheet = wAtk; wFrame = Math.floor(tSec * 11) % 4; wKey = 'wa'; wFlip = false;
      } else if (wHover) {
        wX = 266;
        wSheet = wGrd || wIdle; wFrame = Math.floor(tSec * 8) % 6; wKey = 'wg'; wFlip = false;
      } else if (wCycle < 1.8) {
        // Warming near hearth
        wX = 228; wFlip = true;
      } else if (wCycle < 3.2) {
        const p = (wCycle - 1.8) / 1.4;
        wX = 228 + p * 60;
        wSheet = wRun; wFrame = Math.floor(tSec * 10) % 6; wKey = 'wr'; wFlip = false; wDust = true;
      } else if (wCycle < 4.1) {
        wX = 288;
        wSheet = wAtk; wFrame = Math.min(3, Math.floor(((wCycle - 3.2) / 0.9) * 4)); wKey = 'wa'; wFlip = false;
      } else if (wCycle < 6.4) {
        wX = 288; wFlip = false;
      } else {
        const p = (wCycle - 6.4) / 1.6;
        wX = 288 - p * 60;
        wSheet = wRun; wFrame = Math.floor(tSec * 10) % 6; wKey = 'wr'; wFlip = true; wDust = true;
      }
      hearthHeroPos.warrior.x = wX;
      if (wHover || wClick) {
        drawFloorAura(ctx, wX, 405, 34, 11, 'rgba(255, 206, 84, ALPHA)', wClick ? 0.56 : 0.34);
      }
      if (wDust && vfxDust) {
        const di = Math.floor(tSec * 12) % 8;
        drawPixelSheet(ctx, vfxDust, di * 32, 0, 32, 32, wFlip ? wX + 10 : wX - 38, 378, 30, 30);
      }
      drawGroundedSprite(ctx, wSheet, {
        frameIdx: wFrame, fw: 192, fh: 192, cx: wX, groundY: 404, cellH: 162, flip: wFlip, shadowRx: 24, cacheKey: wKey
      });
      if (wClick && vfxSlash) {
        const si = Math.floor(tSec * 14) % 5;
        drawPixelSheet(ctx, vfxSlash, si * 128, 0, 128, 128, wX + 8, 314, 92, 92);
      }

      // 2) ARCHER autonomous bounce & periodic playful bow flourish (7.2s loop)
      const aCycle = tSec % 7.2;
      const aAutoAtk = aCycle >= 4.4 && aCycle <= 5.5;
      const aX = aClick || aHover ? 344 : 344 + Math.sin(tSec * 0.85) * 14;
      const aHop = (!aClick && !aHover && aCycle >= 1.6 && aCycle <= 2.3)
        ? -Math.abs(Math.sin((aCycle - 1.6) * 9)) * 7
        : 0;
      const aUseAtk = aClick || aHover || aAutoAtk;
      hearthHeroPos.archer.x = aX;
      if (aHover || aClick) {
        drawFloorAura(ctx, aX, 411, 32, 10, 'rgba(92, 232, 255, ALPHA)', aClick ? 0.56 : 0.34);
      }
      drawGroundedSprite(ctx, aUseAtk ? aAtk : aIdle, {
        frameIdx: aHover && !aClick
          ? 3
          : Math.floor(tSec * (aUseAtk ? 10 : 7)) % (aUseAtk ? 8 : 6),
        fw: 192, fh: 192, cx: aX, groundY: 410, cellH: 158, flip: false, shadowRx: 22, yOffset: aHop, cacheKey: aUseAtk ? 'aa' : 'ai'
      });
      if ((aClick || aAutoAtk) && (aClick || aCycle >= 5.05)) {
        const sp = aClick ? ((tSec * 3) % 1) : ((aCycle - 5.05) / 0.45);
        drawSparkle(ctx, aX + 24 + sp * 28, 362 - sp * 18, 4, 'rgba(130, 248, 255, 0.92)');
      }

      // 3) ARCANE MAGE autonomous gentle glide & periodic violet starlight cast (6.6s loop)
      const mCycle = tSec % 6.6;
      const mAutoCast = mCycle >= 2.6 && mCycle <= 4.1;
      const mUseCast = mClick || mHover || mAutoCast;
      const mX = mClick || mHover ? 616 : 616 + Math.sin(tSec * 0.75 + 1.2) * 16;
      const mFloat = -Math.sin(tSec * 2.8) * 2.5;
      hearthHeroPos.arcane_mage.x = mX;
      if (mHover || mClick) {
        drawFloorAura(ctx, mX, 407, 34, 11, 'rgba(196, 128, 255, ALPHA)', mClick ? 0.58 : 0.36);
      }
      drawGroundedSprite(ctx, mUseCast ? mCast : mIdle, {
        frameIdx: Math.floor(tSec * (mUseCast ? 9 : 7)) % 6,
        fw: 210, fh: 180, cx: mX, groundY: 406, cellH: 132, flip: true, shadowRx: 24, yOffset: mFloat, cacheKey: mUseCast ? 'mc' : 'mi'
      });
      if (mUseCast) {
        drawGlow(ctx, mX - 20, 344, mClick ? 52 : 36, 'rgba(192, 112, 255, ALPHA)', mClick ? 0.58 : 0.38);
        const mp = (tSec * 1.4) % 1;
        drawSparkle(ctx, mX - 26 + Math.sin(tSec * 6) * 8, 344 - mp * 34, 4, `rgba(232, 180, 255, ${1 - mp * 0.6})`);
      }

      // 4) LANCER autonomous patrol near tree & gifts + periodic spear twirl (8.8s loop)
      const lCycle = tSec % 8.8;
      const lAutoAtk = lCycle >= 5.6 && lCycle <= 6.6;
      const lUseAtk = lClick || lAutoAtk;
      const lX = lClick || lHover ? 696 : 698 + Math.sin(tSec * 0.65 + 2.4) * 18;
      const lFlip = lClick || lHover ? true : Math.cos(tSec * 0.65 + 2.4) < 0;
      hearthHeroPos.lancer.x = lX;
      if (lHover || lClick) {
        drawFloorAura(ctx, lX, 413, 34, 11, 'rgba(110, 245, 198, ALPHA)', lClick ? 0.56 : 0.34);
      }
      drawGroundedSprite(ctx, lUseAtk ? lAtk : lIdle, {
        frameIdx: Math.floor(tSec * (lUseAtk ? 10 : 8)) % (lUseAtk ? 6 : 12),
        fw: 192, fh: 192, cx: lX, groundY: 412, cellH: 162, flip: lFlip, shadowRx: 24, cacheKey: lUseAtk ? 'la' : 'li'
      });
      if (lClick && vfxSpark) {
        const ki = Math.floor(tSec * 14) % 8;
        drawPixelSheet(ctx, vfxSpark, ki * 32, 0, 32, 32, lX - 54, 342, 54, 54);
      }

      // =====================================================================
      // STAR SANTA CAT (Dead-center on red rug · ALWAYS LIVELY 24/7!)
      // Autonomous cozy -> happy wave cycle, soft hover greeting, bold click celebration!
      // =====================================================================
      const catClicked = tSec < state.catHappyUntil;
      const catCycle = tSec % 6.8;
      // Even at midnight (tod.sleeping), Cat wakes up gently every cycle to wave cheerfully!
      const autoWave = tod.sleeping
        ? (catCycle >= 4.4 && catCycle <= 6.0)
        : (catCycle >= 3.4 && catCycle <= 5.5);

      if (catHover || catClicked) {
        drawFloorAura(
          ctx,
          480,
          418,
          catClicked ? 86 : 74,
          20,
          'rgba(255, 212, 108, ALPHA)',
          catClicked ? 0.45 : 0.28 + 0.08 * Math.sin(tSec * 6)
        );
      }

      if ((catClicked || catHover || autoWave) && catHappy) {
        const hopAmp = catClicked ? 15 : (catHover ? 9 : 6);
        const hopFreq = catClicked ? 9.5 : (catHover ? 6.5 : 5.2);
        const hop = -Math.abs(Math.sin(tSec * hopFreq)) * hopAmp;
        const sq = 1 + 0.03 * Math.cos(tSec * hopFreq * 2);
        drawGroundedSprite(ctx, catHappy, {
          cx: 480, groundY: 420, cellH: 136, shadowRx: 46, shadowRy: 10, shadowAlpha: 0.46, pixelArt: false, yOffset: hop, squashY: sq
        });

        // Distinct particle intensity: click burst > hover hearts > gentle autonomous heart
        const hp = (tSec * (catClicked ? 1.15 : 0.85)) % 1;
        drawPixelHeart(ctx, 480, 272 - hp * 36, 3, `rgba(255, 82, 126, ${1 - hp * 0.7})`);
        if (catHover || catClicked) {
          drawPixelHeart(ctx, 436, 294 - hp * 28, 2.5, `rgba(255, 138, 174, ${0.95 - hp * 0.7})`);
          drawSparkle(ctx, 526, 282 - hp * 24, 4.5, `rgba(255, 240, 132, ${1 - hp * 0.6})`);
        }
        // Celebration burst on click!
        const burstAge = tSec - state.catBurstStart;
        if (burstAge >= 0 && burstAge <= 1.8) {
          const bp = burstAge / 1.8;
          const offsets = [[-54, -18], [-24, -44], [24, -48], [56, -20], [-40, -64], [42, -62]];
          offsets.forEach(([ox, oy], idx) => {
            const x = 480 + ox * (0.4 + bp * 0.9);
            const y = 326 + oy * (0.3 + bp * 1.15);
            const a = Math.max(0, 1 - bp);
            if (idx % 2 === 0) {
              drawPixelHeart(ctx, x, y, 2.6, `rgba(255, 96, 140, ${a})`);
            } else {
              drawSparkle(ctx, x, y, 4.5, `rgba(255, 236, 128, ${a})`);
            }
          });
        }
      } else if (catCozy) {
        const breath = 1 + 0.036 * Math.sin(tSec * 3.4);
        drawGroundedSprite(ctx, catCozy, {
          cx: 480, groundY: 420, cellH: 122, shadowRx: 62, shadowRy: 11, shadowAlpha: 0.50, pixelArt: false, squashY: breath
        });
        if (tod.sleeping) {
          const zp = (tSec * 0.55) % 1;
          ctx.fillStyle = `rgba(186, 230, 253, ${1 - zp})`;
          ctx.font = 'bold 16px "Pixelify Sans", monospace';
          ctx.fillText('Z z z', 518 + zp * 18, 312 - zp * 34);
        } else {
          const hp = (tSec * 0.45) % 1;
          drawPixelHeart(ctx, 484 + Math.sin(hp * 6.28) * 6, 298 - hp * 22, 2.2, `rgba(255, 96, 132, ${(1 - hp) * 0.85})`);
        }
      }

      // Automatic Time-of-Day atmosphere glaze
      ctx.fillStyle = tod.tint;
      ctx.fillRect(0, 0, W, H);
    }

    // -----------------------------------------------------------------------
    // 2. RENDER BOSS CITADEL LIVE INTERACTIVE COMBAT (Logical 960x380 -> Full HD 1920x760!)
    // -----------------------------------------------------------------------
    function renderCombat(tSec) {
      const prep = prepHiDPICanvas(combatCanvas, 960, 380);
      if (!prep) return;
      const { ctx, W, H } = prep;
      ctx.clearRect(0, 0, W, H);
      drawCover(ctx, bgCitadel, W, H);

      // Left read gradient so text overlay stays WCAG AAA while right bridge battleground shines 100%!
      const lg = ctx.createLinearGradient(0, 0, W * 0.48, 0);
      lg.addColorStop(0, 'rgba(9, 12, 26, 0.86)');
      lg.addColorStop(0.7, 'rgba(9, 12, 26, 0.45)');
      lg.addColorStop(1, 'rgba(9, 12, 26, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, W * 0.52, H);

      const boosted = tSec < state.combatBoostUntil;
      const pulse = 0.5 + 0.5 * Math.sin(tSec * (boosted ? 12 : 8));
      const braziers = [[50, 298, 66], [174, 230, 50], [786, 230, 50], [910, 298, 66]];
      braziers.forEach(([bx, by, bsz], idx) => {
        drawGlow(ctx, bx, by - 16, bsz * 1.15, 'rgba(255, 132, 40, ALPHA)', (state.combatHover ? 0.36 : 0.28) + pulse * 0.14);
        if (vfxFire) {
          const fi = (Math.floor(tSec * 11) + idx * 3) % 12;
          drawPixelSheet(ctx, vfxFire, fi * 64, 0, 64, 64, bx - bsz / 2, by - bsz + 8, bsz, bsz);
        }
      });

      // 3.2s Seamless Interactive Combat Loop (Grounded on cobblestone deck GROUND_Y = 340!)
      const GROUND_Y = 340;
      const speed = boosted ? 1.28 : 1.0;
      const cycle = (tSec * speed) % 3.2;

      // Archer backline support
      const archerX = 452;
      const archerAttacking = cycle >= 0.55 && cycle <= 1.35;
      if (state.combatHover || boosted) {
        drawFloorAura(ctx, archerX, GROUND_Y - 3, 34, 10, 'rgba(104, 245, 255, ALPHA)', 0.30);
      }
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

      if (state.combatHover || boosted) {
        drawFloorAura(ctx, wx, GROUND_Y, 38, 11, 'rgba(255, 206, 92, ALPHA)', boosted ? 0.45 : 0.28);
      }
      drawGroundedSprite(ctx, wSheet, {
        frameIdx: wFrame, fw: 192, fh: 192, cx: wx, groundY: GROUND_Y, cellH: 214, flip: wFlip, shadowRx: 30, cacheKey: wKey
      });
      if (bossImg) {
        drawGroundedSprite(ctx, bossImg, {
          cx: bossX, groundY: GROUND_Y, cellH: 102, flip: true, shadowRx: 34, shadowRy: 7, flashWhite: bossFlash
        });
      }

      // Combat VFX (always isolated inside drawPixelSheet so background smoothing stays high!)
      if (showDust && vfxDust) {
        const di = Math.floor(tSec * 14) % 8;
        drawPixelSheet(ctx, vfxDust, di * 32, 0, 32, 32, wx - 54, GROUND_Y - 34, 42, 42);
      }
      if (cycle >= 0.96 && cycle <= 1.24 && aArr) {
        const ap = (cycle - 0.96) / 0.28;
        const ax = 480 + ap * 316;
        drawGlow(ctx, ax, GROUND_Y - 52, 26, 'rgba(100, 245, 255, ALPHA)', 0.55);
        drawPixelSheet(ctx, aArr, 0, 0, aArr.naturalWidth || aArr.width, aArr.naturalHeight || aArr.height, ax - 16, GROUND_Y - 68, 32, 32);
      }
      if (slashProg >= 0 && vfxSlash) {
        const si = Math.min(4, Math.floor(slashProg * 5));
        drawPixelSheet(ctx, vfxSlash, si * 128, 0, 128, 128, wx + 18, GROUND_Y - 122, 126, 126);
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
        ctx.fillText(boosted ? '-186 SUPER CRIT!' : '-112 AURORA CRIT!', bossX - 108, GROUND_Y - 116 - hitProg * 26);
        ctx.restore();
        if (vfxSpark) {
          const ki = Math.min(7, Math.floor(hitProg * 8));
          drawPixelSheet(ctx, vfxSpark, ki * 32, 0, 32, 32, bossX - 36, GROUND_Y - 90, 72, 72);
        }
      }
      if (guardSpark && vfxRing) {
        const ri = Math.floor(tSec * 16) % 8;
        drawPixelSheet(ctx, vfxRing, ri * 32, 0, 32, 32, wx + 4, GROUND_Y - 82, 76, 76);
      }

      // Wind-blown diagonal winter snowfall
      ctx.fillStyle = '#eaf6ff';
      for (const fl of citadelSnow) {
        const x = ((fl.x0 - tSec * 72 + Math.sin(tSec + fl.x0) * 6) % W + W) % W;
        const y = ((fl.y0 + tSec * fl.spd * 90) % H + H) % H;
        ctx.globalAlpha = fl.a;
        ctx.fillRect(x, y, fl.sz, fl.sz);
      }
      ctx.globalAlpha = 1;
    }

    // -----------------------------------------------------------------------
    // 3. RENDER VOLCARD LIBRARY + CENTERED BELL CAT (Logical 648x486 -> 1296x972!)
    // -----------------------------------------------------------------------
    function renderVolcard(tSec) {
      const prep = prepHiDPICanvas(volcardCanvas, 648, 486);
      if (!prep) return;
      const { ctx, W, H } = prep;
      ctx.clearRect(0, 0, W, H);
      drawCover(ctx, bgVolcard, W, H);

      const pulse = 0.5 + 0.5 * Math.sin(tSec * 4.5);
      [[186, 174], [464, 174], [72, 232], [574, 232]].forEach(([cx, cy]) => {
        drawGlow(ctx, cx, cy, 48, 'rgba(255, 198, 86, ALPHA)', 0.24 + pulse * 0.14);
      });

      // Soft left read scrim leaving Bell Cat on right bright & crisp!
      const lg = ctx.createLinearGradient(0, 0, W, 0);
      lg.addColorStop(0, 'rgba(10, 14, 26, 0.56)');
      lg.addColorStop(0.55, 'rgba(10, 14, 26, 0.14)');
      lg.addColorStop(1, 'rgba(10, 14, 26, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, W, H);

      // Grounded Bell Cat cleanly inside safe zone (cx=502 of 648, groundY=454 -> ZERO clipping!)
      if (catBell) {
        const breath = 1 + 0.03 * Math.sin(tSec * 3.8);
        const autoRing = (tSec % 3.2) > 1.5 && (tSec % 3.2) < 2.45;
        const activeRing = tSec < state.volcardBellUntil || state.volcardHover || autoRing;
        const dy = activeRing ? -Math.abs(Math.sin(tSec * (tSec < state.volcardBellUntil ? 16 : 12))) * (tSec < state.volcardBellUntil ? 9 : 5) : 0;
        if (state.volcardHover || tSec < state.volcardBellUntil) {
          drawFloorAura(ctx, 502, 454, 68, 16, 'rgba(255, 224, 118, ALPHA)', 0.34);
        }
        drawGroundedSprite(ctx, catBell, {
          cx: 502, groundY: 454, cellH: 158, shadowRx: 58, shadowRy: 11, shadowAlpha: 0.50, pixelArt: false, squashY: breath, yOffset: dy
        });
        if (activeRing) {
          const sp = ((tSec * 1.4) % 1);
          drawSparkle(ctx, 550, 358 - sp * 18, 5, `rgba(255, 240, 128, ${1 - sp * 0.45})`);
          drawSparkle(ctx, 566, 376 - sp * 14, 4, `rgba(130, 252, 230, ${0.9 - sp * 0.5})`);
        }
      }

      // Floating golden library dust motes
      for (const dm of volcardDust) {
        const dp = (tSec * 0.22 + dm.ph) % 1;
        const dx = dm.x0 + Math.sin(dp * 6.28 + dm.ph * 8) * 10;
        const dy = dm.y0 - dp * dm.rise;
        ctx.fillStyle = `rgba(255, 234, 145, ${Math.sin(dp * Math.PI) * 0.78})`;
        ctx.fillRect(dx, dy, 2.5, 2.5);
      }
    }

    // -----------------------------------------------------------------------
    // 4. RENDER GROUNDED 4-HERO CAMPFIRE CLEARING (Logical 960x380 -> Full HD 1920x760!)
    // -----------------------------------------------------------------------
    function renderCampfire(tSec) {
      const prep = prepHiDPICanvas(campfireCanvas, 960, 380);
      if (!prep) return;
      const { ctx, W, H } = prep;
      ctx.clearRect(0, 0, W, H);
      drawCover(ctx, bgCampfire, W, H);

      const pulse = 0.5 + 0.5 * Math.sin(tSec * (state.campfireHover ? 10 : 7.5));
      drawGlow(ctx, 480, 286, state.campfireHover ? 205 : 175, 'rgba(255, 148, 46, ALPHA)', (state.campfireHover ? 0.34 : 0.26) + pulse * 0.14);

      const cycle = tSec % 6.0;
      const wAct = tSec < state.campfireHeroAction.warrior || (cycle >= 0.4 && cycle <= 1.25);
      const aAct = tSec < state.campfireHeroAction.archer || (cycle >= 1.6 && cycle <= 2.55);
      const lAct = tSec < state.campfireHeroAction.lancer || (cycle >= 2.9 && cycle <= 3.85);
      const mAct = tSec < state.campfireHeroAction.arcane_mage || (cycle >= 4.2 && cycle <= 5.25);

      // Back row on snowy ground with lively subtle sway & autonomous actions
      const aX = 364 + Math.sin(tSec * 0.9) * 8;
      const lX = 598 + Math.cos(tSec * 0.85) * 8;
      if (tSec < state.campfireHeroAction.archer) drawFloorAura(ctx, aX, 267, 34, 10, 'rgba(103, 232, 249, ALPHA)', 0.45);
      if (tSec < state.campfireHeroAction.lancer) drawFloorAura(ctx, lX, 267, 34, 10, 'rgba(110, 231, 183, ALPHA)', 0.45);

      drawGroundedSprite(ctx, aAct ? aAtk : aIdle, {
        frameIdx: Math.floor(tSec * (aAct ? 10 : 7)) % (aAct ? 8 : 6),
        fw: 192, fh: 192, cx: aX, groundY: 266, cellH: 178, flip: false, shadowRx: 24, cacheKey: aAct ? 'aa' : 'ai'
      });
      if (aAct) {
        const sp = (tSec * 2.2) % 1;
        drawSparkle(ctx, aX + 26 + sp * 34, 212 - sp * 18, 4, `rgba(118, 246, 255, ${1 - sp * 0.6})`);
      }

      drawGroundedSprite(ctx, lAct ? lAtk : lIdle, {
        frameIdx: Math.floor(tSec * (lAct ? 9 : 8)) % (lAct ? 6 : 12),
        fw: 192, fh: 192, cx: lX, groundY: 266, cellH: 178, flip: true, shadowRx: 24, cacheKey: lAct ? 'la' : 'li'
      });

      // Crackling campfire flames on stone pit
      if (vfxFire) {
        const fi = Math.floor(tSec * 12) % 12;
        const sz = state.campfireHover ? 94 : 84;
        drawPixelSheet(ctx, vfxFire, fi * 64, 0, 64, 64, 480 - sz / 2, 304 - sz, sz, sz);
      }

      // Front row flanking campfire solidly ON the snow!
      const wX = 260 + Math.sin(tSec * 0.8 + 1.0) * 10;
      const mX = 704 + Math.cos(tSec * 0.75 + 0.5) * 10;
      if (tSec < state.campfireHeroAction.warrior) drawFloorAura(ctx, wX, 301, 40, 12, 'rgba(253, 224, 71, ALPHA)', 0.48);
      if (tSec < state.campfireHeroAction.arcane_mage) drawFloorAura(ctx, mX, 299, 40, 12, 'rgba(216, 180, 254, ALPHA)', 0.48);

      drawGroundedSprite(ctx, wAct ? wAtk : wIdle, {
        frameIdx: Math.floor(tSec * (wAct ? 9 : 8)) % (wAct ? 4 : 8),
        fw: 192, fh: 192, cx: wX, groundY: 300, cellH: 192, flip: false, shadowRx: 28, cacheKey: wAct ? 'wa' : 'wi'
      });
      drawGroundedSprite(ctx, mAct ? mCast : mIdle, {
        frameIdx: Math.floor(tSec * (mAct ? 9 : 7)) % 6,
        fw: 210, fh: 180, cx: mX, groundY: 298, cellH: 158, flip: true, shadowRx: 28, yOffset: -Math.sin(tSec * 2.6) * 2.5, cacheKey: mAct ? 'mc' : 'mi'
      });
      if (mAct) {
        drawGlow(ctx, mX - 30, 238, 46, 'rgba(188, 108, 255, ALPHA)', 0.52);
        const mp = (tSec * 1.5) % 1;
        drawSparkle(ctx, mX - 34, 236 - mp * 32, 4, `rgba(232, 184, 255, ${1 - mp * 0.6})`);
      }

      // Rising campfire embers + snowfall
      for (const e of campfireEmbers) {
        const ep = (tSec * (state.campfireHover ? 0.58 : 0.42) + e.ph) % 1;
        const ex = e.x0 + Math.sin(ep * 6.28 + e.ph * 8) * 14;
        const ey = e.y0 - ep * e.rise;
        ctx.fillStyle = `rgba(255, 208, 86, ${(1 - ep) * 0.92})`;
        ctx.fillRect(ex, ey, 2.6, 2.6);
      }
      ctx.fillStyle = '#eaf6ff';
      for (const fl of campfireSnow) {
        const x = ((fl.x0 + tSec * 14 + Math.sin(tSec * 1.4 + fl.x0) * 6) % W + W) % W;
        const y = ((fl.y0 + tSec * fl.spd * 70) % H + H) % H;
        ctx.globalAlpha = fl.a;
        ctx.fillRect(x, y, fl.sz, fl.sz);
      }
      ctx.globalAlpha = 1;
    }

    // -----------------------------------------------------------------------
    // 5. RENDER FULL-BLEED AURORA WINTER KINGDOM HORIZON (Logical 960x560 -> Full HD 1920x1120!)
    // -----------------------------------------------------------------------
    function renderAurora(tSec) {
      const prep = prepHiDPICanvas(auroraCanvas, 960, 560);
      if (!prep) return;
      const { ctx, W, H } = prep;
      ctx.clearRect(0, 0, W, H);
      drawCover(ctx, bgAurora, W, H);

      const auroraBoost = tSec < state.auroraBoostUntil || state.auroraHover;
      // Flowing emerald-cyan & violet-gold aurora shimmer
      const sh1 = Math.sin(tSec * 0.8) * 64;
      const sh2 = Math.cos(tSec * 0.7) * 72;
      drawGlow(ctx, 310 + sh1, 165, 235, 'rgba(60, 245, 198, ALPHA)', (auroraBoost ? 0.28 : 0.22) + 0.1 * Math.sin(tSec * 1.6));
      drawGlow(ctx, 635 + sh2, 145, 245, 'rgba(162, 108, 255, ALPHA)', (auroraBoost ? 0.26 : 0.20) + 0.09 * Math.cos(tSec * 1.5));

      // Two alternating shooting stars
      const s1 = tSec % 5.6;
      if (s1 < 1.1) {
        const p = s1 / 1.1;
        const sx = 420 - p * 185, sy = 74 + p * 74;
        ctx.strokeStyle = 'rgba(185, 255, 245, 0.92)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(sx + 52, sy - 20); ctx.lineTo(sx, sy); ctx.stroke();
        drawSparkle(ctx, sx, sy, 4.5, '#fffff0');
      }
      const s2 = (tSec + 2.8) % 5.6;
      if (s2 < 1.1) {
        const p = s2 / 1.1;
        const sx = 835 - p * 185, sy = 80 + p * 70;
        ctx.strokeStyle = 'rgba(255, 234, 168, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(sx + 48, sy - 18); ctx.lineTo(sx, sy); ctx.stroke();
        drawSparkle(ctx, sx, sy, 4.5, '#fffce0');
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
        ctx.fillRect(x, y, fl.sz, fl.sz);
      }
      ctx.globalAlpha = 1;

      // Grounded Happy Santa Cat standing on the snowy hilltop left of CTA!
      if (catHappy) {
        const hopAmp = auroraBoost ? 14 : 9;
        const hopFreq = auroraBoost ? 5.8 : 3.6;
        const hop = -Math.abs(Math.sin(tSec * hopFreq)) * hopAmp;
        if (auroraBoost) {
          drawFloorAura(ctx, 182, 534, 56, 14, 'rgba(110, 248, 224, ALPHA)', 0.36);
        }
        drawGroundedSprite(ctx, catHappy, {
          cx: 182, groundY: 534, cellH: 122, shadowRx: 44, shadowRy: 9, shadowAlpha: 0.48, pixelArt: false, yOffset: hop
        });
        const hp = (tSec * 0.75) % 1;
        drawPixelHeart(ctx, 182 + Math.sin(hp * 6.28) * 10, 412 - hp * 26, 2.4, `rgba(255, 110, 152, ${(1 - hp) * 0.9})`);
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

    window.addEventListener('resize', () => drawAll(true), { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) startLoop();
    });
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.addEventListener?.('change', () => startLoop());

    // -----------------------------------------------------------------------
    // SEAMLESS HOVER TRACKING (ZERO boxes! Pure in-canvas reactions!)
    // -----------------------------------------------------------------------
    const heroStage = document.getElementById('s3HeroStage');
    if (heroStage) {
      heroStage.addEventListener('pointermove', (e) => {
        const rect = heroStage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const lx = ((e.clientX - rect.left) / rect.width) * 960;
        const ly = ((e.clientY - rect.top) / rect.height) * 460;
        state.pointerX = lx;
        state.pointerY = ly;

        // Live moving Hero hit-test so hovering follows patrolling heroes seamlessly!
        let foundHero = null;
        if (ly >= 290 && ly <= 442) {
          for (const key of ['warrior', 'archer', 'arcane_mage', 'lancer']) {
            if (Math.abs(lx - hearthHeroPos[key].x) <= 42) {
              foundHero = key;
              break;
            }
          }
        }
        state.hoveredHero = foundHero;
      }, { passive: true });

      heroStage.addEventListener('pointerleave', () => {
        state.hoveredEgg = null;
        state.hoveredHero = null;
        state.pointerX = -1;
        state.pointerY = -1;
      }, { passive: true });
    }

    document.querySelectorAll('.s3-hotspot[data-egg]').forEach((btn) => {
      const eggKey = btn.dataset.egg;
      btn.addEventListener('pointerenter', () => {
        state.hoveredEgg = eggKey;
        if (eggKey === 'cat' && state.catClicks === 0) {
          showBubble('Meow~ Rê chuột thấy mình vẫy tay chưa? Bấm vào mình để vuốt ve nhé! ♥', 2400);
        }
        drawAll(true);
      });
      btn.addEventListener('pointerleave', () => {
        if (state.hoveredEgg === eggKey) state.hoveredEgg = null;
      });
    });

    // Interactive hover/click enhancements on other 4 living realms too!
    const combatWrap = combatCanvas?.parentElement;
    combatWrap?.addEventListener('pointerenter', () => { state.combatHover = true; });
    combatWrap?.addEventListener('pointerleave', () => { state.combatHover = false; });
    combatCanvas?.addEventListener('click', () => {
      state.combatBoostUntil = tSec + 3.2;
      drawAll(true);
    });

    const volcardWrap = volcardCanvas?.parentElement;
    volcardWrap?.addEventListener('pointerenter', () => { state.volcardHover = true; });
    volcardWrap?.addEventListener('pointerleave', () => { state.volcardHover = false; });
    document.getElementById('v4PreviewFlashcard')?.addEventListener('click', () => {
      state.volcardBellUntil = tSec + 2.0;
      drawAll(true);
    });

    const campfireStage = campfireCanvas?.parentElement;
    campfireStage?.addEventListener('pointerenter', () => { state.campfireHover = true; });
    campfireStage?.addEventListener('pointerleave', () => { state.campfireHover = false; });
    campfireStage?.addEventListener('click', () => {
      state.campfireHeroAction.warrior = tSec + 1.4;
      state.campfireHeroAction.archer = tSec + 1.5;
      state.campfireHeroAction.lancer = tSec + 1.6;
      state.campfireHeroAction.arcane_mage = tSec + 1.7;
      drawAll(true);
    });

    const auroraSection = auroraCanvas?.parentElement;
    auroraSection?.addEventListener('pointerenter', () => { state.auroraHover = true; });
    auroraSection?.addEventListener('pointerleave', () => { state.auroraHover = false; });

    // -----------------------------------------------------------------------
    // BIND ALL 7 INTERACTIVE HIDDEN EASTER EGGS (CLICK = BOLD SPECIAL REACTION!)
    // -----------------------------------------------------------------------
    document.getElementById('eggSantaCat')?.addEventListener('click', () => {
      state.catClicks += 1;
      state.catHappyUntil = tSec + 3.0;
      state.catBurstStart = tSec;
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
      state.fireBlazeUntil = tSec + 3.5;
      showBubble('Ấm quá đi~ Ngọn lửa lò sưởi vừa bùng sáng rực cả căn phòng! 🔥');
      toast('🔥 Bí mật #2 · Thêm củi lò sưởi', 'Ngọn lửa cháy bừng ấm áp 3 giây và 4 anh hùng đang hơ tay!', 'info');
      drawAll(true);
    });

    document.getElementById('eggTreeStar')?.addEventListener('click', () => {
      state.treeRainbowUntil = tSec + 4.2;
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
      state.stockingSparkUntil = tSec + 2.6;
      const idiom = CHRISTMAS_IDIOMS[Math.floor(Math.random() * CHRISTMAS_IDIOMS.length)];
      showBubble(`🧦 Thành ngữ mùa Đông: ${idiom}`);
      toast('🧦 Bí mật #6 · Chiếc tất lò sưởi', idiom, 'info');
      drawAll(true);
    });

    const triggerHeroesCombo = () => {
      state.heroEmote.warrior = tSec + 1.3;
      state.heroEmote.archer = tSec + 1.4;
      state.heroEmote.lancer = tSec + 1.4;
      state.heroEmote.arcane_mage = tSec + 1.5;
      showBubble('⚔ Cả 4 Anh Hùng đồng loạt tung chiêu combo chào bạn kìa!');
      toast('⚔ Bí mật #7 · Tổ đội 4 Anh Hùng', 'Warrior, Archer, Lancer & Mage đã sẵn sàng xuất chiến!', 'success');
      drawAll(true);
    };
    document.getElementById('eggHeroes')?.addEventListener('click', triggerHeroesCombo);
    document.getElementById('eggHeroesRight')?.addEventListener('click', triggerHeroesCombo);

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
          state.campfireHeroAction[code] = tSec + 1.6;
          drawAll(true);
        }
      });
    });

    // Expose tiny telemetry handle for QA verification
    window.LexLivingScenes = {
      isRunning: () => Boolean(rafId),
      getTimeOfDay: () => getTimeOfDayState().key,
      getCanvasResolutions: () => ({
        hearth: hearthCanvas ? `${hearthCanvas.width}x${hearthCanvas.height}` : null,
        combat: combatCanvas ? `${combatCanvas.width}x${combatCanvas.height}` : null,
        volcard: volcardCanvas ? `${volcardCanvas.width}x${volcardCanvas.height}` : null,
        campfire: campfireCanvas ? `${campfireCanvas.width}x${campfireCanvas.height}` : null,
        aurora: auroraCanvas ? `${auroraCanvas.width}x${auroraCanvas.height}` : null
      }),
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
