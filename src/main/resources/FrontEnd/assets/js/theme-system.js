/**
 * Shared Cozy Fantasy Theme Controller (Phase P4-B.3 Milestone F)
 * Supports 'daylight' (Sáng Ấm Cozy), 'moonlight' (Tối Thư Giãn Cozy), and route-locked
 * 'combat' mode on /app/minigame while keeping user preference in localStorage('glp.theme').
 */
(function () {
  const STORAGE_KEY = 'glp.theme';
  const SEASON_STORAGE_KEY = 'glp.season';

  function isCombatRoute() {
    try {
      return window.location.pathname.includes('/minigame');
    } catch (e) {
      return false;
    }
  }

  function isSeasonEnabled() {
    try {
      const saved = window.localStorage.getItem(SEASON_STORAGE_KEY);
      if (saved === 'off' || saved === 'classic') return false;
      if (saved === 'on' || saved === 'christmas') return true;
    } catch (e) {}
    return true;
  }

  function getSeasonMode() {
    return isSeasonEnabled() ? 'christmas' : 'classic';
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
    let target = mode;
    if (persist && (mode === 'daylight' || mode === 'moonlight')) {
      try {
        window.localStorage.setItem(STORAGE_KEY, mode);
      } catch (e) {}
    }
    if (isCombatRoute() && mode !== 'daylight' && mode !== 'moonlight') {
      target = 'combat';
    } else if (isCombatRoute() && !persist) {
      target = 'combat';
    }
    document.documentElement.dataset.theme = target;
    document.documentElement.dataset.preferredTheme = getSavedThemePreference();
    try {
      window.dispatchEvent(new CustomEvent('glp:themechange', {
        detail: { activeTheme: target, preferredTheme: getSavedThemePreference() }
      }));
    } catch (e) {}
    updateToggleButtons();
    return target;
  }

  function toggleTheme() {
    const currentPref = getSavedThemePreference();
    const next = currentPref === 'moonlight' ? 'daylight' : 'moonlight';
    if (isCombatRoute()) {
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch (e) {}
      document.documentElement.dataset.preferredTheme = next;
      updateToggleButtons();
      return next;
    }
    return applyTheme(next, true);
  }

  function updateToggleButtons() {
    const pref = getSavedThemePreference();
    const isMoon = pref === 'moonlight';
    const label = isMoon ? 'Moonlight' : 'Daylight';
    const title = isCombatRoute()
      ? `Chủ đề giao diện ngoài trận: ${label} (Đấu Boss luôn giữ Combat Theme)`
      : (isMoon ? 'Chuyển sang Sáng Ấm Cozy (Daylight)' : 'Chuyển sang Tối Thư Giãn (Moonlight)');
    document.querySelectorAll('#themeToggleBtn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(isMoon));
      btn.setAttribute('title', title);
      btn.innerHTML = isMoon
        ? '<i class="bi bi-moon-stars-fill" aria-hidden="true"></i><span>Moon</span>'
        : '<i class="bi bi-sun-fill" aria-hidden="true"></i><span>Sun</span>';
    });
  }

  function updateSeasonalButtons() {
    const enabled = isSeasonEnabled();
    const label = enabled ? 'Tắt hiệu ứng Giáng sinh' : 'Bật hiệu ứng Giáng sinh';
    document.querySelectorAll('#seasonalToggleBtn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(enabled));
      btn.setAttribute('title', label);
      btn.setAttribute('aria-label', label);
      btn.innerHTML = enabled
        ? '<i class="bi bi-snow2" aria-hidden="true"></i><span class="seasonal-toggle-btn__text">Giáng sinh</span>'
        : '<i class="bi bi-snow" aria-hidden="true"></i><span class="seasonal-toggle-btn__text">Cổ điển</span>';
    });
  }

  function applySeason(mode, persist = true) {
    const enabled = mode === true || mode === 'on' || mode === 'christmas';
    if (persist) {
      try {
        window.localStorage.setItem(SEASON_STORAGE_KEY, enabled ? 'on' : 'off');
      } catch (e) {}
    }
    const season = enabled ? 'christmas' : 'classic';
    document.documentElement.dataset.season = season;
    try {
      window.dispatchEvent(new CustomEvent('glp:seasonchange', {
        detail: { season, enabled }
      }));
    } catch (e) {}
    updateSeasonalButtons();
    return season;
  }

  function toggleSeason() {
    return applySeason(!isSeasonEnabled(), true);
  }

  function mountSeasonalButton() {
    const navLinks = document.getElementById('mainNavLinks');
    const navUserArea = document.getElementById('navUserArea');
    if (!navLinks || document.getElementById('seasonalToggleBtn')) {
      updateSeasonalButtons();
      return;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'seasonalToggleBtn';
    btn.className = 'seasonal-toggle-btn';
    btn.addEventListener('click', toggleSeason);
    if (navUserArea && navUserArea.parentElement === navLinks) {
      navLinks.insertBefore(btn, navUserArea);
    } else {
      navLinks.appendChild(btn);
    }
    updateSeasonalButtons();
  }

  function mountToggleButton() {
    mountSeasonalButton();
    const navLinks = document.getElementById('mainNavLinks');
    const navUserArea = document.getElementById('navUserArea');
    if (isCombatRoute()) {
      const existing = document.getElementById('themeToggleBtn');
      if (existing) existing.remove();
      return;
    }
    if (!navLinks || document.getElementById('themeToggleBtn')) {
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

  // Immediate synchronous application before paint to prevent flash
  const initial = isCombatRoute() ? 'combat' : getSavedThemePreference();
  document.documentElement.dataset.theme = initial;
  document.documentElement.dataset.preferredTheme = getSavedThemePreference();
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
    restoreCombatMode: () => applyTheme('combat', false)
  };

  window.LexSeason = {
    isEnabled: isSeasonEnabled,
    getSeason: getSeasonMode,
    setSeason: (mode) => applySeason(mode, true),
    toggle: toggleSeason,
    isReducedMotion: () => document.documentElement.dataset.motion === 'reduced'
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountToggleButton);
  } else {
    mountToggleButton();
  }
})();
