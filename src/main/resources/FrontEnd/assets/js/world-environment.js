/**
 * Shared Animated World Environment System (Phase P4-B.2)
 * Renders lightweight pixel-art layered parallax, flickering torches/campfires,
 * clouds, and optional waterfall across pages while respecting tab visibility
 * and prefers-reduced-motion.
 */
(function () {
  const BIOMES = {
    village: {
      label: 'Winter Starlight Village',
      sky: ['#091224', '#162544'],
      layers: [
        { src: '/ui/assets/backgrounds/v7/aurora_winter_kingdom.jpg', speed: 0, align: 'center', scaleMode: 'coverFull' }
      ],
      motes: '#9de5ff',
      credit: ''
    },
    forest: {
      label: 'Candlelit Volcard Library',
      sky: ['#141222', '#261d1c'],
      layers: [
        { src: '/ui/assets/backgrounds/v7/volcard_study.jpg', speed: 0, align: 'center', scaleMode: 'coverFull' }
      ],
      motes: '#ffe596',
      credit: ''
    },
    'mountain-dusk': {
      label: 'Winter Boss Citadel Bridge',
      sky: ['#10152b', '#272646'],
      layers: [
        { src: '/ui/assets/backgrounds/v7/winter_boss_citadel.jpg', speed: 0, align: 'center', scaleMode: 'coverFull' }
      ],
      motes: '#ffcf87',
      credit: ''
    },
    waterfall: {
      label: 'Sapphire Falls Sanctuary',
      sky: ['#142438', '#204568'],
      layers: [
        { src: '/ui/assets/backgrounds/worlds/mountain-dusk/sky.png', speed: 0, align: 'top', scaleMode: 'cover' },
        { src: '/ui/assets/backgrounds/worlds/tall-forest/far.png', speed: 4, align: 'bottom', scaleMode: 'coverY' }
      ],
      waterfall: {
        src: '/ui/assets/backgrounds/worlds/waterfall/waterfall_spritesheet.png',
        fw: 404,
        fh: 640,
        frames: 5,
        fps: 4.76
      },
      motes: '#9de5ff',
      credit: 'Waterfall pixel art by Burcu Sak'
    },
    academy: {
      label: 'Starlit Quiz Sanctuary',
      sky: ['#121530', '#26244f'],
      layers: [
        { src: '/ui/assets/backgrounds/v7/quiz_sanctuary.jpg', speed: 0, align: 'center', scaleMode: 'coverFull' }
      ],
      motes: '#a5c8ff',
      credit: ''
    },
    gate: {
      label: 'Snowy Hero Campfire Clearing',
      sky: ['#091724', '#132a36'],
      layers: [
        { src: '/ui/assets/backgrounds/v7/winter_hero_campfire.jpg', speed: 0, align: 'center', scaleMode: 'coverFull' }
      ],
      motes: '#ffb454',
      credit: ''
    }
  };

  const ROUTE_BIOME = [
    ['/app/minigame', 'mountain-dusk'],
    ['/app/volcard', 'forest'],
    ['/app/quiz', 'academy'],
    ['/app/memory', 'waterfall'],
    ['/app/speed-math', 'mountain-dusk'],
    ['/app/code-puzzle', 'academy'],
    ['/app/account', 'gate'],
    ['/app/auth', 'gate'],
    ['/app/home', 'village'],
    ['/app', 'village']
  ];

  const imageCache = new Map();
  function loadImage(src) {
    if (!src) return Promise.resolve(null);
    if (imageCache.has(src)) return imageCache.get(src);
    const p = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    imageCache.set(src, p);
    return p;
  }

  let hostEl = null;
  let canvas = null;
  let ctx = null;
  let creditEl = null;
  let activeBiomeId = 'village';
  let loadedLayers = [];
  let loadedFx = null;
  let loadedWaterfall = null;
  let rafId = 0;
  let lastDrawTs = 0;
  let paused = false;
  let animTimeSec = 0;
  let reducedMotion = false;

  const motes = Array.from({ length: 18 }, (_, idx) => ({
    x: ((idx * 53) % 97) / 100,
    y: ((idx * 37) % 89) / 100,
    speedY: 0.015 + (idx % 5) * 0.004,
    drift: (idx % 3 === 0 ? 1 : -1) * 0.008,
    size: idx % 4 === 0 ? 3 : 2
  }));

  function detectDefaultBiome() {
    const attr = document.body?.dataset?.world;
    if (attr && BIOMES[attr]) return attr;
    const p = (window.location?.pathname || '').toLowerCase();
    const hit = ROUTE_BIOME.find(([prefix]) => p.startsWith(prefix));
    return hit ? hit[1] : 'village';
  }

  function ensureHost() {
    if (hostEl && document.body.contains(hostEl)) return;
    hostEl = document.createElement('div');
    hostEl.id = 'worldBackdrop';
    hostEl.className = 'world-backdrop';
    hostEl.setAttribute('aria-hidden', 'true');

    canvas = document.createElement('canvas');
    canvas.className = 'world-backdrop__canvas';
    ctx = canvas.getContext('2d');

    const scrim = document.createElement('div');
    scrim.className = 'world-backdrop__scrim';

    creditEl = document.createElement('div');
    creditEl.className = 'world-backdrop__credit';
    creditEl.style.display = 'none';

    hostEl.appendChild(canvas);
    hostEl.appendChild(scrim);
    document.body.prepend(hostEl);
    document.body.appendChild(creditEl);
    resizeCanvas();
  }

  function isFullHdBiome(biomeId) {
    const spec = BIOMES[biomeId || activeBiomeId];
    return Boolean(spec?.layers?.some((l) => l.scaleMode === 'coverFull'));
  }

  function resizeCanvas() {
    if (!canvas) return;
    const vw = Math.max(320, window.innerWidth || 1280);
    const vh = Math.max(240, window.innerHeight || 720);
    const fullHd = isFullHdBiome(activeBiomeId);

    if (fullHd) {
      // Crisp Full HD HiDPI backing buffer (up to 1920x1080) for V7 HD-2D scenes!
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const maxW = vw <= 768 ? 1080 : 1920;
      const maxH = vw <= 768 ? 1080 : 1080;
      const targetW = Math.min(maxW, Math.max(vw <= 768 ? vw : 1440, Math.round(vw * dpr)));
      const targetH = Math.min(maxH, Math.round(targetW * (vh / vw)));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      canvas.style.imageRendering = 'auto';
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
      }
    } else {
      // Classic retro pixel-art parallax scale for low-res layered pixel biomes (e.g. waterfall)
      const aspect = Math.max(0.5, vw / vh);
      const targetH = 420;
      const targetW = Math.max(320, Math.round(targetH * aspect));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      canvas.style.imageRendering = 'pixelated';
      if (ctx) ctx.imageSmoothingEnabled = false;
    }
  }

  async function setBiome(biomeId) {
    const id = BIOMES[biomeId] ? biomeId : 'village';
    activeBiomeId = id;
    const spec = BIOMES[id];
    ensureHost();
    resizeCanvas();

    if (creditEl) {
      if (spec.credit) {
        creditEl.textContent = spec.credit;
        creditEl.style.display = 'block';
      } else {
        creditEl.style.display = 'none';
      }
    }

    const layerImgs = await Promise.all((spec.layers || []).map((l) => loadImage(l.src)));
    if (activeBiomeId !== id) return;
    loadedLayers = (spec.layers || []).map((l, idx) => ({ ...l, img: layerImgs[idx] })).filter((l) => l.img);
    loadedFx = spec.fx ? { ...spec.fx, img: await loadImage(spec.fx.src) } : null;
    loadedWaterfall = spec.waterfall ? { ...spec.waterfall, img: await loadImage(spec.waterfall.src) } : null;
    drawFrame(true);
  }

  function drawTiledLayer(img, speed, align, scaleMode) {
    if (!img || !ctx || !canvas) return;
    const cw = canvas.width;
    const ch = canvas.height;
    if (scaleMode === 'coverFull') {
      const s = Math.max(cw / img.width, ch / img.height);
      const dw = img.width * s;
      const dh = img.height * s;
      const dx = (cw - dw) / 2;
      const dy = (ch - dh) / 2;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
      return;
    }
    let drawW = img.width;
    let drawH = img.height;
    if (scaleMode === 'cover' || scaleMode === 'coverY') {
      const s = Math.max(ch / img.height, 1);
      drawW = Math.round(img.width * s);
      drawH = Math.round(img.height * s);
    } else if (scaleMode === 'coverWidth') {
      const s = Math.max(cw / img.width, ch * 0.55 / img.height);
      drawW = Math.round(img.width * s);
      drawH = Math.round(img.height * s);
    }
    const y = align === 'top' ? 0 : ch - drawH;
    const shift = speed ? Math.floor((animTimeSec * speed) % drawW) : 0;
    for (let x = -shift; x < cw; x += drawW) {
      ctx.drawImage(img, Math.round(x), Math.round(y), drawW, drawH);
    }
  }

  function drawFrame(force) {
    if (!ctx || !canvas) return;
    const spec = BIOMES[activeBiomeId] || BIOMES.village;
    const cw = canvas.width;
    const ch = canvas.height;
    ctx.imageSmoothingEnabled = false;

    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, spec.sky[0]);
    grad.addColorStop(1, spec.sky[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    for (const layer of loadedLayers) {
      drawTiledLayer(layer.img, reducedMotion ? 0 : layer.speed, layer.align, layer.scaleMode);
    }

    if (loadedWaterfall && loadedWaterfall.img) {
      const wf = loadedWaterfall;
      const frameIdx = reducedMotion ? 0 : Math.floor(animTimeSec * wf.fps) % wf.frames;
      const destH = ch;
      const destW = Math.round((wf.fw / wf.fh) * destH);
      const destX = Math.round(cw * 0.72 - destW * 0.5);
      ctx.globalAlpha = 0.72;
      ctx.drawImage(wf.img, frameIdx * wf.fw, 0, wf.fw, wf.fh, destX, 0, destW, destH);
      ctx.globalAlpha = 1;
    }

    if (loadedFx && loadedFx.img) {
      const fx = loadedFx;
      const frameIdx = reducedMotion ? 0 : Math.floor(animTimeSec * fx.fps) % fx.frames;
      const dw = fx.fw * (fx.scale || 1);
      const dh = fx.fh * (fx.scale || 1);
      const dx = Math.round(cw * fx.xPct - dw * 0.5);
      const dy = Math.round(ch * fx.yPct - dh * 0.5);
      ctx.drawImage(fx.img, frameIdx * fx.fw, 0, fx.fw, fx.fh, dx, dy, dw, dh);
    }

    const isChristmas = (document.documentElement.dataset.season || 'christmas') === 'christmas';
    if (spec.motes || isChristmas) {
      ctx.fillStyle = isChristmas ? '#e6f4ff' : spec.motes;
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const t = reducedMotion ? 0 : animTimeSec;
        const px = Math.round(((m.x + Math.sin(t + i) * 0.015 + t * m.drift) % 1 + 1) % 1 * cw);
        const pyRatio = isChristmas ? (m.y + t * m.speedY) : (m.y - t * m.speedY);
        const py = Math.round((pyRatio % 1 + 1) % 1 * ch);
        ctx.globalAlpha = isChristmas ? 0.58 : 0.45;
        ctx.fillRect(px, py, m.size, m.size);
      }
      ctx.globalAlpha = 1;
    }

    const activeTheme = document.documentElement.dataset.theme;
    if (isChristmas) {
      if (activeTheme === 'daylight') {
        ctx.fillStyle = 'rgba(218, 232, 246, 0.22)';
      } else if (activeTheme === 'combat') {
        ctx.fillStyle = 'rgba(10, 22, 40, 0.38)';
      } else {
        ctx.fillStyle = 'rgba(14, 25, 43, 0.42)';
      }
      ctx.fillRect(0, 0, cw, ch);
    } else if (activeTheme === 'daylight') {
      ctx.fillStyle = 'rgba(243, 238, 220, 0.24)';
      ctx.fillRect(0, 0, cw, ch);
    } else if (activeTheme === 'moonlight') {
      ctx.fillStyle = 'rgba(33, 42, 52, 0.36)';
      ctx.fillRect(0, 0, cw, ch);
    }
    if (force) lastDrawTs = performance.now();
  }

  function tick(ts) {
    if (paused || document.hidden || reducedMotion) {
      rafId = 0;
      return;
    }
    if (!lastDrawTs) lastDrawTs = ts;
    const elapsed = ts - lastDrawTs;
    if (elapsed >= 42) { // ~24fps lightweight world background
      animTimeSec += Math.min(0.15, elapsed / 1000);
      lastDrawTs = ts;
      drawFrame(false);
    }
    rafId = window.requestAnimationFrame(tick);
  }

  function pause() {
    paused = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function resume() {
    paused = false;
    lastDrawTs = 0;
    if (!reducedMotion && !document.hidden && !rafId) {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function mount(biomeId) {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    reducedMotion = Boolean(mq?.matches);
    mq?.addEventListener?.('change', (e) => {
      reducedMotion = Boolean(e.matches);
      if (reducedMotion) {
        drawFrame(true);
      } else if (!paused && !document.hidden) {
        resume();
      }
    });

    ensureHost();
    window.addEventListener('resize', () => {
      resizeCanvas();
      drawFrame(true);
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pause();
      else resume();
    });

    window.addEventListener('glp:themechange', () => {
      drawFrame(true);
    });
    window.addEventListener('glp:seasonchange', () => {
      drawFrame(true);
    });

    setBiome(biomeId || detectDefaultBiome());
    if (!reducedMotion && !document.hidden) {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  window.WorldEnvironment = {
    mount,
    setBiome,
    pause,
    resume,
    getState: () => ({
      biome: activeBiomeId,
      paused: paused || document.hidden || reducedMotion,
      reducedMotion,
      hidden: Boolean(document.hidden),
      layersLoaded: loadedLayers.length
    })
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => mount());
  } else {
    mount();
  }
})();
