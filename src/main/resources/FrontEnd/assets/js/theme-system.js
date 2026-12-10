/**
 * Shared Seasonal & Light/Dark Theme Controller (P9 — Christmas Winter Season)
 * - Seasonal styling is automatic by season (no manual on/off seasonal toggle button).
 * - Dark Mode ('moonlight' / Tối) and Light Mode ('daylight' / Sáng) toggle is available
 *   consistently across EVERY page including LexRaid (/app/minigame), saved in localStorage('glp.theme').
 */
(function () {
  const STORAGE_KEY = 'glp.theme';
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

  function syncReducedMotionAttr() {
    try {
      const reduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
      return reduced;
    } catch (e) {
      document.documentElement.dataset.motion = 'full';
      return false;
    }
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
    motionMq?.addEventListener?.('change', syncReducedMotionAttr);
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
    isReducedMotion: () => document.documentElement.dataset.motion === 'reduced'
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountToggleButton);
  } else {
    mountToggleButton();
  }
})();
