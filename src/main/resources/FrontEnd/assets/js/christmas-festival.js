/**
 * Lex Raid P5 — Christmas Pixel Festival Engine
 * Handles crisp SVG pixel decorations, layered canvas snowfall (performance & reduced-motion aware),
 * fairy lights garland, and lifecycle cleanup on teardown.
 */
(function () {
  const SVG_SPRITES = {
    tree: '<svg viewBox="0 0 16 16" aria-hidden="true">'
      + '<rect x="7" y="0" width="2" height="2" fill="#f6c344"/>'
      + '<rect x="6" y="1" width="4" height="1" fill="#ffebb3"/>'
      + '<rect x="6" y="2" width="4" height="2" fill="#1e6b3a"/>'
      + '<rect x="5" y="4" width="6" height="2" fill="#144d2a"/>'
      + '<rect x="4" y="6" width="8" height="2" fill="#1e6b3a"/>'
      + '<rect x="3" y="8" width="10" height="2" fill="#144d2a"/>'
      + '<rect x="2" y="10" width="12" height="2" fill="#1e6b3a"/>'
      + '<rect x="6" y="3" width="1" height="1" fill="#f4f9ff"/>'
      + '<rect x="9" y="5" width="1" height="1" fill="#e03c44"/>'
      + '<rect x="5" y="7" width="1" height="1" fill="#8be0ff"/>'
      + '<rect x="10" y="9" width="1" height="1" fill="#f6c344"/>'
      + '<rect x="4" y="11" width="1" height="1" fill="#e03c44"/>'
      + '<rect x="11" y="11" width="1" height="1" fill="#8be0ff"/>'
      + '<rect x="6" y="12" width="4" height="3" fill="#6d4c35"/>'
      + '<rect x="1" y="13" width="4" height="3" fill="#b8222a"/>'
      + '<rect x="2" y="13" width="2" height="3" fill="#f6c344"/>'
      + '<rect x="11" y="14" width="4" height="2" fill="#246894"/>'
      + '<rect x="12" y="14" width="2" height="2" fill="#f4f9ff"/>'
      + '</svg>',
    snowman: '<svg viewBox="0 0 16 16" aria-hidden="true">'
      + '<rect x="5" y="1" width="6" height="2" fill="#1c120c"/>'
      + '<rect x="4" y="3" width="8" height="1" fill="#b8222a"/>'
      + '<rect x="5" y="4" width="6" height="4" fill="#f4f9ff"/>'
      + '<rect x="6" y="5" width="1" height="1" fill="#09111f"/>'
      + '<rect x="9" y="5" width="1" height="1" fill="#09111f"/>'
      + '<rect x="7" y="6" width="3" height="1" fill="#f59e0b"/>'
      + '<rect x="4" y="8" width="8" height="1" fill="#b8222a"/>'
      + '<rect x="10" y="9" width="2" height="2" fill="#e03c44"/>'
      + '<rect x="4" y="9" width="8" height="6" fill="#e6f2ff"/>'
      + '<rect x="5" y="10" width="6" height="4" fill="#f4f9ff"/>'
      + '<rect x="7" y="10" width="2" height="1" fill="#144d2a"/>'
      + '<rect x="7" y="12" width="2" height="1" fill="#144d2a"/>'
      + '<rect x="2" y="10" width="2" height="1" fill="#6d4c35"/>'
      + '<rect x="12" y="10" width="2" height="1" fill="#6d4c35"/>'
      + '</svg>',
    wreath: '<svg viewBox="0 0 16 16" aria-hidden="true">'
      + '<rect x="5" y="2" width="6" height="2" fill="#1e6b3a"/>'
      + '<rect x="3" y="4" width="3" height="8" fill="#144d2a"/>'
      + '<rect x="10" y="4" width="3" height="8" fill="#144d2a"/>'
      + '<rect x="5" y="12" width="6" height="2" fill="#1e6b3a"/>'
      + '<rect x="4" y="5" width="1" height="2" fill="#359452"/>'
      + '<rect x="11" y="7" width="1" height="2" fill="#359452"/>'
      + '<rect x="6" y="11" width="4" height="2" fill="#b8222a"/>'
      + '<rect x="7" y="13" width="2" height="2" fill="#e03c44"/>'
      + '<rect x="4" y="9" width="1" height="1" fill="#f6c344"/>'
      + '<rect x="11" y="4" width="1" height="1" fill="#e03c44"/>'
      + '<rect x="7" y="2" width="2" height="1" fill="#f6c344"/>'
      + '</svg>',
    gifts: '<svg viewBox="0 0 16 16" aria-hidden="true">'
      + '<rect x="1" y="6" width="7" height="9" fill="#b8222a"/>'
      + '<rect x="1" y="6" width="7" height="2" fill="#e03c44"/>'
      + '<rect x="4" y="6" width="1" height="9" fill="#f6c344"/>'
      + '<rect x="1" y="10" width="7" height="1" fill="#f6c344"/>'
      + '<rect x="3" y="4" width="3" height="2" fill="#f6c344"/>'
      + '<rect x="8" y="8" width="7" height="7" fill="#1e6b3a"/>'
      + '<rect x="11" y="8" width="1" height="7" fill="#ffebb3"/>'
      + '<rect x="8" y="11" width="7" height="1" fill="#ffebb3"/>'
      + '<rect x="10" y="6" width="3" height="2" fill="#e03c44"/>'
      + '</svg>',
    lantern: '<svg viewBox="0 0 16 16" aria-hidden="true">'
      + '<rect x="6" y="1" width="4" height="2" fill="#473123"/>'
      + '<rect x="4" y="3" width="8" height="2" fill="#1c120c"/>'
      + '<rect x="5" y="5" width="6" height="7" fill="#d49b29"/>'
      + '<rect x="6" y="6" width="4" height="5" fill="#fff5e1"/>'
      + '<rect x="7" y="7" width="2" height="3" fill="#f6c344"/>'
      + '<rect x="4" y="12" width="8" height="2" fill="#1c120c"/>'
      + '<rect x="6" y="14" width="4" height="1" fill="#473123"/>'
      + '</svg>',
    bell: '<svg viewBox="0 0 16 16" aria-hidden="true">'
      + '<rect x="7" y="1" width="2" height="2" fill="#9a6912"/>'
      + '<rect x="5" y="3" width="6" height="2" fill="#f6c344"/>'
      + '<rect x="4" y="5" width="8" height="4" fill="#d49b29"/>'
      + '<rect x="5" y="5" width="2" height="4" fill="#ffebb3"/>'
      + '<rect x="3" y="9" width="10" height="2" fill="#f6c344"/>'
      + '<rect x="7" y="11" width="2" height="2" fill="#b8222a"/>'
      + '<rect x="4" y="2" width="2" height="2" fill="#1e6b3a"/>'
      + '<rect x="10" y="2" width="2" height="2" fill="#1e6b3a"/>'
      + '</svg>',
    candy: '<svg viewBox="0 0 16 16" aria-hidden="true">'
      + '<rect x="6" y="2" width="4" height="2" fill="#f4f9ff"/>'
      + '<rect x="5" y="4" width="2" height="2" fill="#b8222a"/>'
      + '<rect x="9" y="4" width="2" height="10" fill="#f4f9ff"/>'
      + '<rect x="9" y="5" width="2" height="2" fill="#e03c44"/>'
      + '<rect x="9" y="9" width="2" height="2" fill="#e03c44"/>'
      + '<rect x="9" y="12" width="2" height="2" fill="#e03c44"/>'
      + '<rect x="5" y="1" width="2" height="1" fill="#f6c344"/>'
      + '</svg>',
    snow: '<svg viewBox="0 0 16 16" aria-hidden="true">'
      + '<rect x="7" y="1" width="2" height="14" fill="#8be0ff"/>'
      + '<rect x="1" y="7" width="14" height="2" fill="#8be0ff"/>'
      + '<rect x="4" y="4" width="2" height="2" fill="#f4f9ff"/>'
      + '<rect x="10" y="4" width="2" height="2" fill="#f4f9ff"/>'
      + '<rect x="4" y="10" width="2" height="2" fill="#f4f9ff"/>'
      + '<rect x="10" y="10" width="2" height="2" fill="#f4f9ff"/>'
      + '<rect x="6" y="6" width="4" height="4" fill="#f4f9ff"/>'
      + '</svg>'
  };

  let snowCanvas = null;
  let snowCtx = null;
  let flakes = [];
  let rafId = 0;
  let lastTs = 0;
  let reducedMotion = false;
  let mounted = false;

  function isSeasonEnabled() {
    return (document.documentElement.dataset.season || 'christmas') === 'christmas';
  }

  function isLightTheme() {
    return (document.documentElement.dataset.theme || 'daylight') === 'daylight';
  }

  function hydratePixelArt() {
    document.querySelectorAll('[data-xmas-svg]').forEach((host) => {
      const key = host.dataset.xmasSvg;
      const svg = SVG_SPRITES[key];
      if (!svg) return;
      host.setAttribute('aria-hidden', 'true');
      if (!host.dataset.xmasHydrated) {
        host.innerHTML = svg;
        host.dataset.xmasHydrated = '1';
      }
    });
  }

  function mountNavLights() {
    const nav = document.querySelector('.main-nav');
    if (!nav || nav.querySelector('.christmas-lights-strip')) return;
    const strip = document.createElement('div');
    strip.className = 'christmas-lights-strip christmas-only';
    strip.setAttribute('aria-hidden', 'true');
    const bulbCount = window.innerWidth <= 680 ? 12 : 24;
    const tones = ['gold', 'red', 'green', 'ice'];
    let html = '';
    for (let i = 0; i < bulbCount; i++) {
      html += `<span class="christmas-bulb christmas-bulb--${tones[i % tones.length]}"></span>`;
    }
    strip.innerHTML = html;
    nav.appendChild(strip);
  }

  function desiredFlakeCount() {
    const w = window.innerWidth || 1280;
    const cores = navigator.hardwareConcurrency || 8;
    if (w < 680 || cores <= 4) return 18;
    if (w < 1024) return 30;
    return 44;
  }

  function buildFlakes(cw, ch) {
    const count = desiredFlakeCount();
    flakes = [];
    for (let i = 0; i < count; i++) {
      const layer = i % 3; // 0 far, 1 mid, 2 near
      const speedY = layer === 0 ? 14 : (layer === 1 ? 23 : 34);
      const size = layer === 0 ? 1 : (layer === 1 ? 2 : 3);
      flakes.push({
        x: ((i * 97.31) % Math.max(1, cw)),
        y: ((i * 53.17) % Math.max(1, ch)),
        vx: (layer === 2 ? 6 : 3) * (i % 2 === 0 ? 1 : -1),
        vy: speedY + (i % 5) * 2.1,
        size,
        alpha: layer === 0 ? 0.35 : (layer === 1 ? 0.62 : 0.88),
        sparkle: i % 7 === 0,
        phase: i * 0.7
      });
    }
  }

  function ensureSnowCanvas() {
    if (snowCanvas && document.body.contains(snowCanvas)) return;
    snowCanvas = document.getElementById('christmasSnowCanvas');
    if (!snowCanvas) {
      snowCanvas = document.createElement('canvas');
      snowCanvas.id = 'christmasSnowCanvas';
      snowCanvas.className = 'christmas-snow-canvas';
      snowCanvas.setAttribute('aria-hidden', 'true');
      const shell = document.querySelector('.app-shell') || document.body;
      shell.prepend(snowCanvas);
    }
    snowCtx = snowCanvas.getContext('2d');
    resizeSnowCanvas();
  }

  function resizeSnowCanvas() {
    if (!snowCanvas) return;
    // Half-resolution pixel buffer keeps crisp pixel edges with negligible GPU/CPU cost
    const scale = 2;
    const cw = Math.max(160, Math.floor(window.innerWidth / scale));
    const ch = Math.max(120, Math.floor(window.innerHeight / scale));
    if (snowCanvas.width !== cw || snowCanvas.height !== ch) {
      snowCanvas.width = cw;
      snowCanvas.height = ch;
      buildFlakes(cw, ch);
    } else if (flakes.length !== desiredFlakeCount()) {
      buildFlakes(cw, ch);
    }
    if (snowCtx) snowCtx.imageSmoothingEnabled = false;
  }

  function drawSnowFrame(dtSec, nowSec) {
    if (!snowCtx || !snowCanvas) return;
    const cw = snowCanvas.width;
    const ch = snowCanvas.height;
    snowCtx.clearRect(0, 0, cw, ch);

    if (!isSeasonEnabled()) return;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      if (!reducedMotion && dtSec > 0) {
        f.y += f.vy * dtSec;
        f.x += (f.vx + Math.sin(nowSec * 1.1 + f.phase) * 5.0) * dtSec;
        if (f.y > ch + 4) {
          f.y = -4;
          f.x = (f.x + 37) % cw;
        }
        if (f.x < -4) f.x = cw + 2;
        if (f.x > cw + 4) f.x = -2;
      }

      const px = Math.round(f.x);
      const py = Math.round(f.y);
      const light = isLightTheme();
      snowCtx.globalAlpha = light ? Math.min(0.95, f.alpha * 0.92) : f.alpha;
      if (light) {
        // Soft ice-blue rim makes snow crisp against daylight parchment while staying cozy
        snowCtx.fillStyle = f.sparkle ? '#38bdf8' : '#e0f2fe';
      } else {
        snowCtx.fillStyle = f.sparkle ? '#8be0ff' : '#f4f9ff';
      }
      snowCtx.fillRect(px, py, f.size, f.size);
      if (f.sparkle && f.size >= 2) {
        snowCtx.fillStyle = light ? '#bae6fd' : '#ffffff';
        snowCtx.fillRect(px - 1, py + 1, 1, 1);
        snowCtx.fillRect(px + f.size, py + 1, 1, 1);
      }
    }
    snowCtx.globalAlpha = 1;
  }

  function tickSnow(ts) {
    if (!isSeasonEnabled() || reducedMotion || document.hidden) {
      rafId = 0;
      return;
    }
    if (!lastTs) lastTs = ts;
    const elapsedMs = ts - lastTs;
    if (elapsedMs >= 33) { // Capped ~30 FPS for steady CPU & zero Phaser competition
      const dtSec = Math.min(0.1, elapsedMs / 1000);
      lastTs = ts;
      drawSnowFrame(dtSec, ts / 1000);
    }
    rafId = window.requestAnimationFrame(tickSnow);
  }

  function syncSnowPlayback() {
    ensureSnowCanvas();
    if (!isSeasonEnabled() || reducedMotion || document.hidden) {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (!isSeasonEnabled() && snowCtx && snowCanvas) {
        snowCtx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
      } else if (reducedMotion && isSeasonEnabled()) {
        drawSnowFrame(0, 0);
      }
      return;
    }
    if (!rafId) {
      lastTs = 0;
      rafId = window.requestAnimationFrame(tickSnow);
    }
  }

  function onResize() {
    resizeSnowCanvas();
    drawSnowFrame(0, performance.now() / 1000);
  }

  function onVisibilityChange() {
    syncSnowPlayback();
  }

  function onSeasonChange() {
    syncSnowPlayback();
  }

  function onThemeChange() {
    if (snowCtx && snowCanvas) {
      drawSnowFrame(0, performance.now() / 1000);
    }
  }

  function onMotionChange() {
    reducedMotion = Boolean(window.LexSeason?.isReducedMotion?.() || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    syncSnowPlayback();
  }

  function cleanup() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('glp:seasonchange', onSeasonChange);
    window.removeEventListener('glp:themechange', onThemeChange);
    window.removeEventListener('glp:motionchange', onMotionChange);
    window.removeEventListener('pagehide', cleanup);
    mounted = false;
  }

  function init() {
    if (mounted) return;
    mounted = true;

    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    reducedMotion = Boolean(window.LexSeason?.isReducedMotion?.() || mq?.matches);
    mq?.addEventListener?.('change', () => onMotionChange());

    hydratePixelArt();
    mountNavLights();
    ensureSnowCanvas();
    syncSnowPlayback();

    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('glp:seasonchange', onSeasonChange);
    window.addEventListener('glp:themechange', onThemeChange);
    window.addEventListener('glp:motionchange', onMotionChange);
    window.addEventListener('pagehide', cleanup);
  }

  window.LexChristmas = {
    init,
    cleanup,
    getFlakeCount: () => flakes.length,
    isPlaying: () => Boolean(rafId),
    getSprites: () => ({ ...SVG_SPRITES }),
    hydratePixelArt
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
