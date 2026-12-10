/**
 * Shared Seasonal & Light/Dark Theme Controller (P9 — Christmas Winter Season)
 * - Seasonal styling is automatic by season (no manual on/off seasonal toggle button).
 * - Dark Mode ('moonlight' / Tối) and Light Mode ('daylight' / Sáng) toggle is available
 *   consistently across EVERY page including LexRaid (/app/minigame), saved in localStorage('glp.theme').
 */
(function () {
  const STORAGE_KEY = 'glp.theme';
  const MOTION_STORAGE_KEY = 'glp.reducedMotion';
  const ACTIVE_SEASON = 'christmas';

  function resolveActiveSeason() {
    // Seasonal-by-design architecture: currently Christmas Winter Festival.
    // Future seasons (tet, spring, summer, autumn, halloween) swap automatically here.
    return ACTIVE_SEASON;
  }

  function isSeasonEnabled() {
    return resolveActiveSeason() === 'christmas';
  }

  function getSeasonMode() {
    return resolveActiveSeason();
  }

  function getMotionQueryOverride() {
    try {
      const q = new URLSearchParams(window.location.search || '');
      const val = q.get('reducedMotion');
      if (val === '1' || val === 'true') return true;
      if (val === '0' || val === 'false') return false;
    } catch (e) {}
    return null;
  }

  function getSavedMotionPreference() {
    try {
      const saved = window.localStorage.getItem(MOTION_STORAGE_KEY);
      if (saved === 'reduced') return true;
      if (saved === 'full') return false;
    } catch (e) {}
    return null;
  }

  let sessionMotionOverride = null;

  function resolveReducedMotion() {
    if (sessionMotionOverride !== null) return sessionMotionOverride;
    const queryOverride = getMotionQueryOverride();
    if (queryOverride !== null) return queryOverride;
    const saved = getSavedMotionPreference();
    if (saved !== null) return saved;
    try {
      return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {
      return false;
    }
  }

  function syncReducedMotionAttr(notify = false) {
    const reduced = resolveReducedMotion();
    const prev = document.documentElement.dataset.motion;
    document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
    if (notify || (prev && prev !== document.documentElement.dataset.motion)) {
      try {
        window.dispatchEvent(new CustomEvent('glp:motionchange', {
          detail: { reduced, mode: document.documentElement.dataset.motion }
        }));
      } catch (e) {}
    }
    return reduced;
  }

  function setReducedMotion(value) {
    if (value === null || value === undefined || value === 'system') {
      sessionMotionOverride = null;
      try { window.localStorage.removeItem(MOTION_STORAGE_KEY); } catch (e) {}
    } else {
      sessionMotionOverride = Boolean(value);
      try { window.localStorage.setItem(MOTION_STORAGE_KEY, sessionMotionOverride ? 'reduced' : 'full'); } catch (e) {}
    }
    return syncReducedMotionAttr(true);
  }

  function toggleReducedMotion() {
    return setReducedMotion(!resolveReducedMotion());
  }

  function getSavedThemePreference() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'daylight' || saved === 'moonlight') {
        return saved;
      }
    } catch (e) {}
    try {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'moonlight';
      }
    } catch (e) {}
    return 'daylight';
  }

  function applyTheme(mode, persist = false) {
    const target = mode === 'moonlight' ? 'moonlight' : 'daylight';
    if (persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, target);
      } catch (e) {}
    }
    document.documentElement.dataset.theme = target;
    document.documentElement.dataset.preferredTheme = target;
    try {
      window.dispatchEvent(new CustomEvent('glp:themechange', {
        detail: { activeTheme: target, preferredTheme: target }
      }));
    } catch (e) {}
    updateToggleButtons();
    return target;
  }

  function toggleTheme() {
    const currentPref = getSavedThemePreference();
    const next = currentPref === 'moonlight' ? 'daylight' : 'moonlight';
    return applyTheme(next, true);
  }

  function updateToggleButtons() {
    const pref = getSavedThemePreference();
    const isDark = pref === 'moonlight';
    const title = isDark
      ? 'Đang ở Chế độ Tối (Dark Mode) · Nhấn để chuyển sang Sáng'
      : 'Đang ở Chế độ Sáng (Light Mode) · Nhấn để chuyển sang Tối';
    document.querySelectorAll('#themeToggleBtn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('title', title);
      btn.setAttribute('aria-label', title);
      btn.innerHTML = isDark
        ? '<i class="bi bi-moon-stars-fill" aria-hidden="true"></i><span>Tối</span>'
        : '<i class="bi bi-sun-fill" aria-hidden="true"></i><span>Sáng</span>';
    });
  }

  function mountToggleButton() {
    // Ensure any legacy seasonal toggle button is never rendered (seasonal-by-design)
    const legacySeasonal = document.getElementById('seasonalToggleBtn');
    if (legacySeasonal) legacySeasonal.remove();

    const navLinks = document.getElementById('mainNavLinks');
    const navUserArea = document.getElementById('navUserArea');
    if (!navLinks) return;
    if (document.getElementById('themeToggleBtn')) {
      updateToggleButtons();
      return;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'themeToggleBtn';
    btn.className = 'theme-toggle-btn';
    btn.setAttribute('aria-label', 'Đổi chế độ Sáng / Tối');
    btn.addEventListener('click', toggleTheme);
    if (navUserArea && navUserArea.parentElement === navLinks) {
      navLinks.insertBefore(btn, navUserArea);
    } else {
      navLinks.appendChild(btn);
    }
    updateToggleButtons();
  }

  // Immediate synchronous application before first paint to prevent theme/season flash
  const initialTheme = getSavedThemePreference();
  document.documentElement.dataset.theme = initialTheme;
  document.documentElement.dataset.preferredTheme = initialTheme;
  document.documentElement.dataset.season = getSeasonMode();
  syncReducedMotionAttr();
  try {
    const motionMq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    motionMq?.addEventListener?.('change', () => syncReducedMotionAttr(true));
  } catch (e) {}

  window.LexTheme = {
    getPreference: getSavedThemePreference,
    getActiveTheme: () => document.documentElement.dataset.theme || 'daylight',
    setTheme: (mode) => applyTheme(mode, true),
    toggle: toggleTheme,
    restoreCombatMode: () => applyTheme(getSavedThemePreference(), false)
  };

  window.LexSeason = {
    isEnabled: isSeasonEnabled,
    getSeason: getSeasonMode,
    isReducedMotion: () => document.documentElement.dataset.motion === 'reduced',
    setReducedMotion,
    toggleReducedMotion
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountToggleButton);
  } else {
    mountToggleButton();
  }
})();
