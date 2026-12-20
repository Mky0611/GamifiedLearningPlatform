/**
 * Lex Raid V8 — Full HD Christmas Pixel Festival Engine
 * Handles crisp pixel-art SVG decorations (Santa Hat on brand, holly emblem, scalloped pine garland & fairy lights),
 * true HiDPI layered crystal snowfall, interactive cursor stardust trail, click snowflake bursts,
 * distant pixel Santa sleigh silhouette, and full visibility / reduced-motion lifecycle hygiene.
 */
(function () {
  const SVG_SPRITES = {
    santaHat: '<svg viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges">'
      + '<rect x="11" y="2" width="3" height="3" fill="#09111f"/>'
      + '<rect x="12" y="3" width="2" height="2" fill="#ffffff"/>'
      + '<rect x="5" y="3" width="6" height="2" fill="#09111f"/>'
      + '<rect x="6" y="4" width="5" height="2" fill="#e63946"/>'
      + '<rect x="4" y="5" width="8" height="3" fill="#c81e2b"/>'
      + '<rect x="6" y="5" width="4" height="2" fill="#ff5a67"/>'
      + '<rect x="3" y="8" width="9" height="3" fill="#a81622"/>'
      + '<rect x="4" y="8" width="6" height="2" fill="#e63946"/>'
      + '<rect x="1" y="10" width="12" height="4" fill="#09111f"/>'
      + '<rect x="2" y="11" width="10" height="2" fill="#ffffff"/>'
      + '<rect x="3" y="12" width="8" height="1" fill="#d8eeff"/>'
      + '</svg>',
    holly: '<svg viewBox="0 0 12 12" aria-hidden="true" shape-rendering="crispEdges">'
      + '<rect x="1" y="5" width="4" height="3" fill="#14532d"/>'
      + '<rect x="2" y="4" width="3" height="3" fill="#22c55e"/>'
      + '<rect x="7" y="5" width="4" height="3" fill="#14532d"/>'
      + '<rect x="7" y="4" width="3" height="3" fill="#16a34a"/>'
      + '<rect x="4" y="2" width="4" height="4" fill="#14532d"/>'
      + '<rect x="5" y="3" width="2" height="2" fill="#4ade80"/>'
      + '<rect x="4" y="6" width="2" height="2" fill="#ef4444"/>'
      + '<rect x="6" y="6" width="2" height="2" fill="#dc2626"/>'
      + '<rect x="5" y="8" width="2" height="2" fill="#f87171"/>'
      + '</svg>',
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
  let viewW = 1280;
  let viewH = 720;
  let flakes = [];
  let sparkles = []; // Interactive cursor trail + click crystal bursts
  let rafId = 0;
  let lastTs = 0;
  let elapsedTotalSec = 0;
  let reducedMotion = false;
  let mounted = false;
  let windCurrent = 0;
  let windTarget = 0;
  let lastTrailMs = 0;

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

  /**
   * Perch a crisp pixel-art Santa Hat on the LEX RAID emblem + tiny pixel holly leaf next to the brand text!
   */
  function mountBrandDecor() {
    const brand = document.querySelector('.main-nav .brand');
    if (!brand) return;
    if (!brand.querySelector('.xmas-brand-hat')) {
      const hat = document.createElement('span');
      hat.className = 'xmas-brand-hat christmas-only';
      hat.setAttribute('aria-hidden', 'true');
      hat.innerHTML = SVG_SPRITES.santaHat;
      brand.prepend(hat);
    }
    if (!brand.querySelector('.xmas-brand-holly')) {
      const holly = document.createElement('span');
      holly.className = 'xmas-brand-holly christmas-only';
      holly.setAttribute('aria-hidden', 'true');
      holly.innerHTML = SVG_SPRITES.holly;
      brand.appendChild(holly);
    }
  }

  function mountNavLights() {
    const nav = document.querySelector('.main-nav');
    if (!nav || nav.querySelector('.christmas-lights-strip')) return;
    const strip = document.createElement('div');
    strip.className = 'christmas-lights-strip christmas-only';
    strip.setAttribute('aria-hidden', 'true');
    const bulbCount = window.innerWidth <= 680 ? 11 : (window.innerWidth <= 1120 ? 18 : 26);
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
    if (w < 680 || cores <= 4) return 28;
    if (w < 1024) return 44;
    return 62;
  }

  function buildFlakes(cw, ch) {
    const count = desiredFlakeCount();
    flakes = [];
    for (let i = 0; i < count; i++) {
      // 0 = distant frost dust, 1 = mid pixel cross star, 2 = foreground 6-point crystal star
      const layer = i % 5 === 0 ? 2 : (i % 2 === 0 ? 1 : 0);
      const speedY = layer === 0 ? 22 : (layer === 1 ? 36 : 52);
      const radius = layer === 0 ? 1.6 : (layer === 1 ? 2.6 : 4.2);
      flakes.push({
        x: ((i * 197.31) % Math.max(1, cw)),
        y: ((i * 113.17) % Math.max(1, ch)),
        vx: (layer === 2 ? 12 : (layer === 1 ? 7 : 4)) * (i % 2 === 0 ? 1 : -1),
        vy: speedY + (i % 5) * 4.5,
        layer,
        radius,
        alpha: layer === 0 ? 0.36 : (layer === 1 ? 0.62 : 0.84),
        tint: i % 9 === 0 ? 'gold' : (i % 3 === 0 ? 'ice' : 'snow'),
        phase: i * 0.77,
        rot: (i * 0.52) % (Math.PI * 2),
        rotSpd: (i % 2 === 0 ? 1 : -1) * (0.45 + (i % 4) * 0.2)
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
    if (!snowCanvas || !snowCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = Math.max(320, window.innerWidth || 1280);
    viewH = Math.max(240, window.innerHeight || 720);
    const physW = Math.round(viewW * dpr);
    const physH = Math.round(viewH * dpr);
    if (snowCanvas.width !== physW || snowCanvas.height !== physH) {
      snowCanvas.width = physW;
      snowCanvas.height = physH;
      buildFlakes(viewW, viewH);
    } else if (flakes.length !== desiredFlakeCount()) {
      buildFlakes(viewW, viewH);
    }
    snowCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawCrystalStar(ctx, x, y, r, color, glowColor, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    // Subtle frost halo
    if (glowColor) {
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crisp 6-point crystal star arms
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.2, r * 0.28);
    ctx.lineCap = 'square';
    for (let a = 0; a < 3; a++) {
      const ang = (a * Math.PI) / 3;
      const dx = Math.cos(ang) * r;
      const dy = Math.sin(ang) * r;
      ctx.beginPath();
      ctx.moveTo(-dx, -dy);
      ctx.lineTo(dx, dy);
      ctx.stroke();
    }
    // Crisp bright center pixel
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  function drawMiniSpark(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x - r, y - 0.85, r * 2, 1.7);
    ctx.fillRect(x - 0.85, y - r, 1.7, r * 2);
  }

  /**
   * Charming distant miniature pixel-art Santa Sleigh + Rudolph gliding across the upper sky every 32s!
   */
  function drawDistantSleigh(ctx, nowSec) {
    if (reducedMotion || viewW < 640) return;
    const cycle = (nowSec + 25) % 34; // First joyful pass ~9s after page load!
    if (cycle > 10.5) return;
    const p = cycle / 10.5;
    const sx = -90 + p * (viewW + 180);
    const sy = 86 + Math.sin(p * Math.PI * 3) * 10;
    const alpha = Math.min(1, p * 6, (1 - p) * 6) * 0.72;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Golden sparkling stardust trail behind sleigh
    for (let i = 1; i <= 7; i++) {
      const tx = sx - 16 - i * 11;
      const ty = sy + 6 + Math.sin(nowSec * 6 + i) * 3.5;
      const a = (1 - i / 8) * alpha;
      drawMiniSpark(ctx, tx, ty, i % 2 === 0 ? 3.2 : 2.1, `rgba(255, 226, 118, ${a})`);
    }

    // Miniature crisp pixel sleigh + reindeer moving left-to-right
    const px = Math.round(sx);
    const py = Math.round(sy);
    // Sleigh runners & red body
    ctx.fillStyle = '#f6c344';
    ctx.fillRect(px - 14, py + 9, 16, 2);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(px - 13, py + 4, 13, 5);
    ctx.fillRect(px - 14, py + 2, 4, 3);
    // Santa silhouette & white hat trim
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(px - 9, py - 1, 5, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px - 9, py - 2, 5, 2);
    ctx.fillRect(px - 6, py - 4, 2, 2);
    // Reins
    ctx.fillStyle = 'rgba(255, 232, 160, 0.75)';
    ctx.fillRect(px, py + 5, 10, 1);
    // Reindeer Rudolph
    ctx.fillStyle = '#b47846';
    ctx.fillRect(px + 10, py + 3, 9, 4);
    ctx.fillRect(px + 17, py, 4, 4);
    const legShift = Math.floor(nowSec * 10) % 2;
    ctx.fillRect(px + 10 + legShift, py + 7, 2, 3);
    ctx.fillRect(px + 16 - legShift, py + 7, 2, 3);
    // Glowing red Rudolph nose!
    ctx.fillStyle = '#ff3b4e';
    ctx.fillRect(px + 21, py + 1, 2.5, 2.5);
    ctx.fillStyle = 'rgba(255, 72, 92, 0.45)';
    ctx.beginPath();
    ctx.arc(px + 22, py + 2, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function spawnCursorSparkle(x, y) {
    if (reducedMotion || !isSeasonEnabled()) return;
    if (sparkles.length > 42) sparkles.shift();
    sparkles.push({
      x: x + (Math.random() - 0.5) * 8,
      y: y + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 18,
      vy: 14 + Math.random() * 18,
      life: 0,
      maxLife: 0.52 + Math.random() * 0.22,
      size: 2.4 + Math.random() * 1.8,
      color: Math.random() > 0.45 ? '#ffe588' : '#7dd3fc',
      crystal: false
    });
  }

  function spawnClickBurst(x, y) {
    if (reducedMotion || !isSeasonEnabled()) return;
    const count = 7;
    for (let i = 0; i < count; i++) {
      if (sparkles.length > 56) sparkles.shift();
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.35;
      const spd = 34 + Math.random() * 44;
      sparkles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 12,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.28,
        size: i % 2 === 0 ? 4.0 : 2.8,
        color: i % 3 === 0 ? '#ffd859' : (i % 3 === 1 ? '#ffffff' : '#7dd3fc'),
        crystal: i % 2 === 0,
        rot: Math.random() * Math.PI
      });
    }
  }

  function drawSnowFrame(dtSec, nowSec) {
    if (!snowCtx || !snowCanvas) return;
    snowCtx.clearRect(0, 0, viewW, viewH);
    if (!isSeasonEnabled()) return;

    const light = isLightTheme();
    windCurrent += (windTarget - windCurrent) * Math.min(1, dtSec * 2.5);

    // 1. Distant Magical Santa Sleigh silhouette in upper sky
    drawDistantSleigh(snowCtx, nowSec);

    // 2. Crisp 3-Layer Full HD Crystal Snowfall
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      if (!reducedMotion && dtSec > 0) {
        f.y += f.vy * dtSec;
        f.x += (f.vx + windCurrent * (f.layer + 1) * 14 + Math.sin(nowSec * 1.25 + f.phase) * 11) * dtSec;
        f.rot += f.rotSpd * dtSec;
        if (f.y > viewH + 10) {
          f.y = -10;
          f.x = ((f.x + 83) % viewW + viewW) % viewW;
        }
        if (f.x < -12) f.x = viewW + 10;
        if (f.x > viewW + 12) f.x = -10;
      }

      const twinkle = 0.8 + 0.2 * Math.sin(nowSec * 2.6 + f.phase);
      snowCtx.globalAlpha = (light ? Math.min(0.92, f.alpha * 0.94) : f.alpha) * twinkle;

      let mainCol = '#f4f9ff';
      let glowCol = 'rgba(139, 224, 255, 0.22)';
      if (f.tint === 'gold') {
        mainCol = light ? '#f59e0b' : '#fde68a';
        glowCol = 'rgba(253, 230, 138, 0.24)';
      } else if (f.tint === 'ice' || light) {
        mainCol = light ? '#38bdf8' : '#bae6fd';
        glowCol = light ? 'rgba(56, 189, 248, 0.22)' : 'rgba(125, 211, 252, 0.22)';
      }

      if (f.layer === 2) {
        drawCrystalStar(snowCtx, f.x, f.y, f.radius, mainCol, glowCol, f.rot);
      } else if (f.layer === 1) {
        drawMiniSpark(snowCtx, f.x, f.y, f.radius, mainCol);
        snowCtx.fillStyle = '#ffffff';
        snowCtx.fillRect(f.x - 0.75, f.y - 0.75, 1.5, 1.5);
      } else {
        snowCtx.fillStyle = mainCol;
        snowCtx.beginPath();
        snowCtx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        snowCtx.fill();
      }
    }

    // 3. Interactive Cursor Sparkle Trail & Click Snowflake Bursts
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      if (!reducedMotion && dtSec > 0) {
        s.life += dtSec;
        if (s.life >= s.maxLife) {
          sparkles.splice(i, 1);
          continue;
        }
        s.x += s.vx * dtSec;
        s.y += s.vy * dtSec;
        s.vy += 46 * dtSec;
        s.vx *= 0.96;
        if (s.rot !== undefined) s.rot += 2.2 * dtSec;
      }
      const prog = s.life / s.maxLife;
      const a = Math.max(0, 1 - prog);
      snowCtx.globalAlpha = a * 0.92;
      if (s.crystal) {
        drawCrystalStar(snowCtx, s.x, s.y, s.size * (1 - prog * 0.25), s.color, null, s.rot || 0);
      } else {
        drawMiniSpark(snowCtx, s.x, s.y, s.size * (1 - prog * 0.3), s.color);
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
    if (elapsedMs >= 30) { // Smooth ~33 FPS full-HD snowfall with negligible CPU
      const dtSec = Math.min(0.1, elapsedMs / 1000);
      elapsedTotalSec += dtSec;
      lastTs = ts;
      drawSnowFrame(dtSec, elapsedTotalSec);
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
        snowCtx.clearRect(0, 0, viewW, viewH);
      } else if (reducedMotion && isSeasonEnabled()) {
        sparkles = [];
        drawSnowFrame(0, 0);
      }
      return;
    }
    if (!rafId) {
      lastTs = 0;
      rafId = window.requestAnimationFrame(tickSnow);
    }
  }

  function onPointerMove(e) {
    if (reducedMotion || !isSeasonEnabled()) return;
    // Gentle breeze shifts softly with mouse horizontal position
    windTarget = ((e.clientX / Math.max(1, viewW)) - 0.5) * 1.4;
    const now = performance.now();
    if (now - lastTrailMs >= 52) {
      lastTrailMs = now;
      spawnCursorSparkle(e.clientX, e.clientY);
    }
  }

  function onPointerDown(e) {
    if (reducedMotion || !isSeasonEnabled()) return;
    spawnClickBurst(e.clientX, e.clientY);
  }

  function onResize() {
    resizeSnowCanvas();
    drawSnowFrame(0, elapsedTotalSec);
  }

  function onVisibilityChange() {
    syncSnowPlayback();
  }

  function onSeasonChange() {
    syncSnowPlayback();
  }

  function onThemeChange() {
    if (snowCtx && snowCanvas) {
      drawSnowFrame(0, elapsedTotalSec);
    }
  }

  function onMotionChange() {
    reducedMotion = Boolean(
      document.documentElement.dataset.motion === 'reduced' ||
      window.LexSeason?.isReducedMotion?.() ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    );
    syncSnowPlayback();
  }

  function cleanup() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerdown', onPointerDown);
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
    reducedMotion = Boolean(
      document.documentElement.dataset.motion === 'reduced' ||
      window.LexSeason?.isReducedMotion?.() ||
      mq?.matches
    );
    mq?.addEventListener?.('change', () => onMotionChange());

    hydratePixelArt();
    mountBrandDecor();
    mountNavLights();
    ensureSnowCanvas();
    syncSnowPlayback();

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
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
    hydratePixelArt,
    burstAt: spawnClickBurst
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
