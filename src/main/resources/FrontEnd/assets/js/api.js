(function(){
  const STORAGE_KEY='glp.auth';
  const PREFS_KEY='glp.account.prefs';
  let __serverHealthCache = null;
  let __serverHealthPromise = null;
  let __authSessionEpoch = 0;
  const __shownRewardEventKeys = new Set();

  async function request(path,options={}){
    const hasBody = options.body !== undefined;
    const headers = { ...(options.headers||{}) };
    const auth = getAuth();
    const pathStr = String(path || '');
    const isAuthPublic = pathStr.startsWith('/api/v1/auth/login') || pathStr.startsWith('/api/v1/auth/register');
    if (!isAuthPublic && auth?.accessToken && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${auth.accessToken}`;
    }
    if(hasBody && !headers['Content-Type']) headers['Content-Type']='application/json';
    const config={method:options.method||'GET',headers,credentials:'same-origin'};
    if(hasBody){config.body=typeof options.body==='string'?options.body:JSON.stringify(options.body)}
    const res=await fetch(path,config);
    const text=await res.text();
    let payload=null;
    try{payload=text?JSON.parse(text):null}catch(e){payload=null}
    const isAccountBlocked = res.status === 403 && payload?.errorCode === 'ACCOUNT_INACTIVE';
    if ((res.status === 401 || isAccountBlocked) && !isAuthPublic && auth?.accessToken && !options.silentAuthExpire) {
      clearAuth();
      renderNavUser();
      window.dispatchEvent(new CustomEvent('glp:auth-changed', {
        detail: { auth: null, reason: isAccountBlocked ? 'account_inactive' : 'unauthorized' }
      }));
      showGameToast({
        title: isAccountBlocked ? 'Tài khoản không khả dụng' : 'Phiên đăng nhập hết hạn',
        message: isAccountBlocked
          ? (payload?.message || 'Tài khoản đã bị khóa hoặc ngừng hoạt động.')
          : 'Vui lòng đăng nhập lại để tiếp tục đồng bộ SQL Server.',
        tone: 'warning',
        icon: '/ui/assets/ui/kibyra/icon4.png'
      });
    }
    if(!res.ok || (payload && payload.success===false)){throw new Error(payload?.message||`Request failed with status ${res.status}`)}
    return payload?.data??payload;
  }

  function getAuth(){const raw=localStorage.getItem(STORAGE_KEY); if(!raw) return null; try{return JSON.parse(raw)}catch(e){localStorage.removeItem(STORAGE_KEY);return null}}
  function getAuthEpoch(){return __authSessionEpoch}
  function saveAuth(auth){
    const prev = getAuth();
    if (!prev || prev.userId !== auth?.userId || prev.accessToken !== auth?.accessToken) {
      __authSessionEpoch += 1;
    }
    localStorage.setItem(STORAGE_KEY,JSON.stringify({...auth,savedAt:new Date().toISOString()}));
  }
  function clearAuth(){
    __authSessionEpoch += 1;
    localStorage.removeItem(STORAGE_KEY);
    try { window.RaidProgressionStore?.clearServerCache?.(); } catch (_) {}
  }
  function escapeHtml(input){const map={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};return String(input??'').replace(/[&<>"']/g,ch=>map[ch])}
  function getUserInitials(auth){const s=(auth?.displayName||auth?.username||'Learner').trim().split(/\s+/); return s.slice(0,2).map(v=>v.charAt(0).toUpperCase()).join('')}
  function getCurrentUserId(){const value=Number(getAuth()?.userId); return Number.isFinite(value) && value>0 ? value : null}
  function isBackendConnected(){const auth=getAuth(); return Boolean(auth && auth.jwtEnabled && auth.accessToken && getCurrentUserId())}
  function getScopedStorageKey(baseKey){
    const uid = getCurrentUserId();
    return uid ? `${baseKey}.u.${uid}` : `${baseKey}.guest`;
  }
  function createActionId(prefix = 'act'){
    const clean = String(prefix || 'act').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'act';
    let rand = '';
    try {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        rand = crypto.randomUUID().replace(/-/g, '').slice(0, 24);
      }
    } catch (_) {}
    if (!rand) {
      rand = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 8)}`;
    }
    return `${clean}-${Date.now().toString(36)}-${rand}`.slice(0, 80);
  }

  function normalizeUnitCode(value){
    const v=String(value||'').trim().toLowerCase();
    if(['warrior','lancer','archer','arcane_mage'].includes(v)) return v;
    return 'warrior';
  }
  function normalizeAvatarCode(value){
    const v=String(value||'').trim().toLowerCase();
    const map={
      'avatar1':'avatar1','avatar2':'avatar2','avatar3':'avatar3',
      'avatar-a':'avatar1','avatar-b':'avatar2','avatar-c':'avatar3',
      'avatar-ts-1':'avatar1','avatar-ts-8':'avatar2','avatar-ts-18':'avatar3'
    };
    return map[v] || 'avatar1';
  }
  function toDbAvatarKey(value){
    const v = normalizeAvatarCode(value);
    const map = { avatar1:'avatar-a', avatar2:'avatar-b', avatar3:'avatar-c' };
    return map[v] || 'avatar-a';
  }
  function getAccountPreferences(){
    const scopedKey = getScopedStorageKey(PREFS_KEY);
    let raw = localStorage.getItem(scopedKey);
    if(!raw && !getCurrentUserId()) {
      raw = localStorage.getItem(PREFS_KEY);
    }
    if(!raw) return null;
    try{
      const parsed = JSON.parse(raw);
      return {
        ...parsed,
        unitCode: normalizeUnitCode(parsed.selectedUnitCode || parsed.unitCode),
        avatarCode: normalizeAvatarCode(parsed.selectedAvatarKey || parsed.avatarCode || parsed.avatarKey)
      };
    }catch(e){localStorage.removeItem(scopedKey); return null;}
  }
  function saveAccountPreferences(pref){
    const scopedKey = getScopedStorageKey(PREFS_KEY);
    const normalizedAvatar = normalizeAvatarCode(pref?.selectedAvatarKey || pref?.avatarCode || pref?.avatarKey);
    const normalized={
      unitCode: normalizeUnitCode(pref?.selectedUnitCode || pref?.unitCode),
      avatarCode: normalizedAvatar,
      selectedUnitCode: normalizeUnitCode(pref?.selectedUnitCode || pref?.unitCode),
      selectedAvatarKey: normalizedAvatar,
      selectedAvatarDbKey: toDbAvatarKey(normalizedAvatar),
      savedAt:new Date().toISOString()
    };
    localStorage.setItem(scopedKey, JSON.stringify(normalized));
  }

  function getAvatarMap(){
    return {
      'avatar1':'/ui/assets/ui/avatars/avatar-ts-1.png',
      'avatar2':'/ui/assets/ui/avatars/avatar-ts-18.png',
      'avatar3':'/ui/assets/ui/avatars/avatar-ts-8.png'
    };
  }
  function getAvatarUrl(code){ return getAvatarMap()[normalizeAvatarCode(code)] || '/ui/assets/ui/avatars/avatar-ts-1.png'; }

  async function checkServerHealth(force = false) {
    if (!force && __serverHealthCache) return __serverHealthCache;
    if (!force && __serverHealthPromise) return __serverHealthPromise;
    __serverHealthPromise = fetch('/api/health', { credentials: 'same-origin' })
      .then(async (res) => {
        if (!res.ok) throw new Error('offline');
        const json = await res.json();
        const data = json?.data || json || {};
        __serverHealthCache = {
          online: data.status === 'UP',
          databaseConnected: data.database === 'CONNECTED'
        };
        return __serverHealthCache;
      })
      .catch(() => {
        __serverHealthCache = { online: false, databaseConnected: false };
        return __serverHealthCache;
      })
      .finally(() => {
        __serverHealthPromise = null;
      });
    return __serverHealthPromise;
  }

  async function syncAuthSession() {
    const auth = getAuth();
    if (!auth?.accessToken) return null;
    const capturedEpoch = __authSessionEpoch;
    const capturedUserId = Number(auth.userId || 0);
    const capturedToken = auth.accessToken;
    try {
      const me = await request('/api/v1/auth/me', { silentAuthExpire: false });
      const latest = getAuth();
      if (__authSessionEpoch !== capturedEpoch || !latest || latest.accessToken !== capturedToken || Number(latest.userId || 0) !== capturedUserId) {
        return latest;
      }
      if (me && me.userId) {
        const merged = {
          ...latest,
          userId: me.userId,
          username: me.username || latest.username,
          email: me.email || latest.email,
          displayName: me.displayName || latest.displayName,
          levelCurrent: me.levelCurrent ?? latest.levelCurrent ?? 1,
          xpTotal: me.xpTotal ?? latest.xpTotal ?? 0,
          coins: me.coins ?? latest.coins ?? 0,
          streakDays: me.streakDays ?? latest.streakDays ?? 0,
          jwtEnabled: true
        };
        saveAuth(merged);
        renderNavUser();
        return merged;
      }
    } catch (_) {
      return getAuth();
    }
    return getAuth();
  }

  function applyBackendRewardToAuth(expectedSession, reward = {}) {
    if (!expectedSession) return null;
    const current = getAuth();
    if (!current || __authSessionEpoch !== expectedSession.epoch || Number(current.userId || 0) !== Number(expectedSession.userId || 0) || current.accessToken !== expectedSession.accessToken) {
      return null;
    }
    const updated = {
      ...current,
      levelCurrent: reward.newLevel ?? current.levelCurrent ?? 1,
      xpTotal: reward.newXpTotal ?? current.xpTotal ?? 0,
      coins: reward.newCoins ?? current.coins ?? 0
    };
    saveAuth(updated);
    renderNavUser();
    window.dispatchEvent(new CustomEvent('glp:auth-changed', { detail: { auth: updated, reason: 'reward' } }));
    return updated;
  }

  function showXpRewardToast(opts = {}) {
    const xpEarned = Number(opts.xpEarned || 0);
    const coinsEarned = Number(opts.coinsEarned || 0);
    const levelUp = Boolean(opts.levelUpOccurred);
    if (xpEarned <= 0 && coinsEarned <= 0 && !levelUp) return false;
    const eventKey = opts.eventKey ? String(opts.eventKey) : '';
    if (eventKey) {
      if (__shownRewardEventKeys.has(eventKey)) return false;
      __shownRewardEventKeys.add(eventKey);
    }
    const parts = [];
    if (xpEarned > 0) parts.push(`+${xpEarned.toLocaleString('vi-VN')} XP`);
    if (coinsEarned > 0) parts.push(`+${coinsEarned.toLocaleString('vi-VN')} Xu`);
    if (Number.isFinite(Number(opts.newXpTotal)) && Number(opts.newXpTotal) > 0) {
      parts.push(`Tổng: ${Number(opts.newXpTotal).toLocaleString('vi-VN')} XP`);
    }
    const title = levelUp
      ? `Thăng Cấp Lv ${Number(opts.newLevel || 1)}!`
      : (opts.sourceLabel ? `${opts.sourceLabel} · Đã lưu SQL` : 'Nhận XP Thành Công!');
    showGameToast({
      title,
      message: parts.join(' · ') || 'Tiến trình đã được xác nhận trên SQL Server.',
      tone: levelUp ? 'levelup' : 'success',
      icon: levelUp ? '/ui/assets/ui/kibyra/icon53.png' : '/ui/assets/ui/kibyra/icon36.png',
      duration: Number(opts.duration || (levelUp ? 4600 : 3800))
    });
    return true;
  }

  function ensureToastStack() {
    let stack = document.getElementById('rpgToastStack');
    if (!stack && document.body) {
      stack = document.createElement('div');
      stack.id = 'rpgToastStack';
      stack.className = 'rpg-toast-stack';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    return stack;
  }

  function showGameToast(opts = {}) {
    const stack = ensureToastStack();
    if (!stack) return;
    const title = opts.title || 'Thông báo Quân Đoàn';
    const message = opts.message || '';
    const tone = opts.tone || 'success';
    const icon = opts.icon || '/ui/assets/ui/kibyra/icon36.png';
    const duration = Number(opts.duration || 3400);

    const toast = document.createElement('div');
    toast.className = 'rpg-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-atomic', 'true');
    toast.setAttribute('data-tone', tone);
    toast.innerHTML = `
      <div class="rpg-toast__icon"><img src="${escapeHtml(icon)}" alt=""></div>
      <div>
        <strong class="rpg-toast__title">${escapeHtml(title)}</strong>
        <div class="rpg-toast__msg">${escapeHtml(message)}</div>
      </div>
      <button class="rpg-toast__close" type="button" aria-label="Đóng">×</button>
      <div class="rpg-toast__bar" style="animation-duration:${duration}ms"></div>
    `;
    const dismiss = () => {
      if (toast.dataset.closed) return;
      toast.dataset.closed = '1';
      toast.classList.add('is-leaving');
      setTimeout(() => toast.remove(), 210);
    };
    toast.querySelector('.rpg-toast__close')?.addEventListener('click', dismiss);
    stack.appendChild(toast);
    if (duration > 0) setTimeout(dismiss, duration);
  }

  function trapModalTab(overlay, e) {
    if (e.key !== 'Tab' || !overlay) return;
    const focusables = Array.from(
      overlay.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')
    ).filter((el) => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function closeActiveModal(overlay) {
    if (!overlay || overlay.dataset.closing) return;
    overlay.dataset.closing = '1';
    const prev = overlay.__prevFocus;
    overlay.classList.add('is-closing');
    setTimeout(() => {
      overlay.remove();
      if (prev && typeof prev.focus === 'function' && prev.isConnected) {
        prev.focus();
      }
    }, 180);
  }

  async function performLogout(options = {}) {
    const currentAuth = getAuth();
    try {
      const headers = {};
      if (currentAuth?.accessToken) {
        headers['Authorization'] = `Bearer ${currentAuth.accessToken}`;
      }
      await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'same-origin', headers });
    } catch (_) {}
    clearAuth();
    renderNavUser();
    window.dispatchEvent(new CustomEvent('glp:auth-changed', { detail: { auth: null } }));
    showGameToast({
      title: 'Đã đăng xuất an toàn',
      message: 'Hẹn gặp lại Hiệp Sĩ ở trận chiến tiếp theo!',
      tone: 'info',
      icon: '/ui/assets/ui/kibyra/icon40.png'
    });
    if (options.redirectTo) {
      setTimeout(() => { location.href = options.redirectTo; }, 320);
    }
  }

  function openLogoutModal() {
    const auth = getAuth();
    if (!auth) return;
    document.getElementById('rpgActiveModal')?.remove();
    const prefs = getAccountPreferences() || {};
    const avatar = getAvatarUrl(prefs.avatarCode);
    const name = escapeHtml(auth.displayName || auth.username || 'Hiệp Sĩ');
    const uname = escapeHtml(auth.username || 'player');
    const level = Number(auth.levelCurrent || 1);
    const xp = Number(auth.xpTotal || 0).toLocaleString('vi-VN');
    const coins = Number(auth.coins || 0).toLocaleString('vi-VN');
    const isSql = isBackendConnected();

    const overlay = document.createElement('div');
    overlay.id = 'rpgActiveModal';
    overlay.className = 'rpg-modal-overlay';
    overlay.__prevFocus = document.activeElement;
    overlay.innerHTML = `
      <div class="rpg-modal-dialog rpg-modal-dialog--wood" role="dialog" aria-modal="true" aria-labelledby="rpgLogoutTitle">
        <div class="rpg-modal-head">
          <div>
            <span class="rpg-status-pill" data-mode="${isSql ? 'sql' : 'demo'}">
              <span class="rpg-status-dot"></span>
              <span>${isSql ? 'SQL Server Đã Đồng Bộ' : 'Chế Độ Demo'}</span>
            </span>
            <h3 class="rpg-modal-title" id="rpgLogoutTitle">Quán Trọ Hiệp Sĩ</h3>
          </div>
          <button class="rpg-modal-close" type="button" data-modal-close aria-label="Đóng">×</button>
        </div>
        <div class="rpg-user-summary">
          <img src="${avatar}" alt="Hero avatar">
          <div>
            <strong style="font-size:1.05rem;color:#ffebb3;display:block">${name}</strong>
            <span style="font-size:0.82rem;color:#dfc7a7">@${uname}</span>
          </div>
        </div>
        <div class="rpg-user-stats-mini">
          <div class="rpg-user-stat-box"><span>Cấp độ</span><strong>Lv ${level}</strong></div>
          <div class="rpg-user-stat-box"><span>Kinh nghiệm</span><strong>${xp}</strong></div>
          <div class="rpg-user-stat-box"><span>Xu vàng</span><strong>${coins}</strong></div>
        </div>
        <p style="margin:0 0 14px;font-size:0.88rem;color:#eeddc5;line-height:1.45">
          Bạn muốn tạm nghỉ và đăng xuất khỏi tài khoản hiện tại? Toàn bộ cấp độ và kỹ năng trên SQL Server vẫn được giữ an toàn.
        </p>
        <div class="rpg-modal-actions">
          <a class="pixel-btn pixel-btn--wood" href="/app/account">Hồ Sơ Nhân Vật</a>
          <button class="pixel-btn pixel-btn--wood" type="button" data-modal-close>Ở Lại</button>
          <button class="pixel-btn pixel-btn--danger" type="button" id="confirmLogoutActionBtn"><i class="bi bi-box-arrow-right"></i> Đăng Xuất</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    requestAnimationFrame(() => {
      overlay.querySelector('.rpg-modal-close, input, button')?.focus();
    });
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-modal-close]')) closeActiveModal(overlay);
    });
    const onKey = (e) => {
      if (e.key === 'Escape') {
        document.removeEventListener('keydown', onKey);
        closeActiveModal(overlay);
        return;
      }
      trapModalTab(overlay, e);
    };
    document.addEventListener('keydown', onKey);
    overlay.querySelector('#confirmLogoutActionBtn')?.addEventListener('click', async () => {
      document.removeEventListener('keydown', onKey);
      closeActiveModal(overlay);
      const onAuthPage = location.pathname.includes('/app/auth');
      await performLogout({ redirectTo: onAuthPage ? '/app/auth' : '' });
    });
  }

  async function openAuthModal(initialTab = 'login') {
    document.getElementById('rpgActiveModal')?.remove();
    const health = await checkServerHealth();
    const dbReady = health.online && health.databaseConnected;

    const overlay = document.createElement('div');
    overlay.id = 'rpgActiveModal';
    overlay.className = 'rpg-modal-overlay';
    overlay.__prevFocus = document.activeElement;
    overlay.innerHTML = `
      <div class="rpg-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="rpgAuthModalTitle">
        <div class="rpg-modal-head">
          <div>
            <span class="rpg-status-pill" data-mode="${dbReady ? 'sql' : 'demo'}">
              <span class="rpg-status-dot"></span>
              <span>${dbReady ? 'SQL Server Sẵn Sàng' : 'Máy Chủ Offline · Chế Độ Demo'}</span>
            </span>
            <h3 class="rpg-modal-title" id="rpgAuthModalTitle">Cổng Hiệp Sĩ Lex Raid</h3>
          </div>
          <button class="rpg-modal-close" type="button" data-modal-close aria-label="Đóng">×</button>
        </div>
        <div class="rpg-modal-tabs">
          <button class="rpg-modal-tab ${initialTab === 'login' ? 'is-active' : ''}" type="button" data-auth-tab="login">Đăng nhập</button>
          <button class="rpg-modal-tab ${initialTab === 'register' ? 'is-active' : ''}" type="button" data-auth-tab="register">Tạo nhân vật</button>
        </div>
        <div id="rpgModalFeedback" role="status" aria-live="polite"></div>
        ${!dbReady ? `<div class="inline-message" data-tone="preview" style="margin-bottom:12px;font-size:0.8rem"><i class="bi bi-info-circle"></i> Máy chủ lưu tiến trình hiện đang ngoại tuyến. Bạn vẫn có thể đóng hộp thoại này để trải nghiệm ngay chế độ Demo!</div>` : ''}
        <form class="rpg-modal-form ${initialTab === 'login' ? 'is-active' : ''}" id="rpgQuickLoginForm">
          <div class="rpg-modal-field">
            <label for="quickLoginUser">Username hoặc Email</label>
            <input class="pixel-input" id="quickLoginUser" name="usernameOrEmail" autocomplete="username" required placeholder="Nhập username hoặc email...">
          </div>
          <div class="rpg-modal-field">
            <label for="quickLoginPass">Mật khẩu</label>
            <input class="pixel-input" type="password" id="quickLoginPass" name="password" autocomplete="current-password" required placeholder="Nhập mật khẩu...">
          </div>
          <button class="pixel-btn pixel-btn--primary" type="submit" style="width:100%"><i class="bi bi-box-arrow-in-right"></i> Vào Vương Quốc</button>
        </form>
        <form class="rpg-modal-form ${initialTab === 'register' ? 'is-active' : ''}" id="rpgQuickRegisterForm">
          <div class="rpg-modal-row">
            <div class="rpg-modal-field">
              <label for="quickRegDisplay">Tên Hiệp Sĩ</label>
              <input class="pixel-input" id="quickRegDisplay" name="displayName" required minlength="2" maxlength="40" placeholder="VD: Knight Minh (2–40 ký tự)">
            </div>
            <div class="rpg-modal-field">
              <label for="quickRegUser">Username</label>
              <input class="pixel-input" id="quickRegUser" name="username" autocomplete="username" required minlength="4" maxlength="50" placeholder="Tối thiểu 4 ký tự">
            </div>
          </div>
          <div class="rpg-modal-field">
            <label for="quickRegEmail">Email</label>
            <input class="pixel-input" type="email" id="quickRegEmail" name="email" autocomplete="email" required maxlength="120" placeholder="ban@example.com">
          </div>
          <div class="rpg-modal-row">
            <div class="rpg-modal-field">
              <label for="quickRegPass">Mật khẩu</label>
              <input class="pixel-input" type="password" id="quickRegPass" name="password" autocomplete="new-password" required minlength="6" maxlength="100" placeholder="Tối thiểu 6 ký tự">
            </div>
            <div class="rpg-modal-field">
              <label for="quickRegConfirm">Nhập lại mật khẩu</label>
              <input class="pixel-input" type="password" id="quickRegConfirm" name="confirmPassword" autocomplete="new-password" required minlength="6" maxlength="100" placeholder="Xác nhận mật khẩu">
            </div>
          </div>
          <button class="pixel-btn pixel-btn--emerald" type="submit" style="width:100%"><i class="bi bi-stars"></i> Khởi Tạo &amp; Lưu DB</button>
        </form>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;font-size:0.78rem">
          <span style="color:#5c4636">Lưu Lv, XP, Cây Kỹ Năng vào SQL Server</span>
          <a href="/app/auth" style="color:#281b12;font-weight:800;text-decoration:underline">Trang cổng đầy đủ →</a>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    requestAnimationFrame(() => {
      overlay.querySelector('.rpg-modal-close, input, button')?.focus();
    });

    const setFeedback = (tone, text) => {
      const box = overlay.querySelector('#rpgModalFeedback');
      if (box) box.innerHTML = `<div class="inline-message" data-tone="${tone}" style="margin-bottom:10px">${escapeHtml(text)}</div>`;
    };

    overlay.querySelectorAll('[data-auth-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.authTab;
        overlay.querySelectorAll('[data-auth-tab]').forEach((b) => b.classList.toggle('is-active', b === btn));
        overlay.querySelector('#rpgQuickLoginForm')?.classList.toggle('is-active', tab === 'login');
        overlay.querySelector('#rpgQuickRegisterForm')?.classList.toggle('is-active', tab === 'register');
        const box = overlay.querySelector('#rpgModalFeedback');
        if (box) box.innerHTML = '';
      });
    });

    const onKey = (e) => {
      if (e.key === 'Escape') {
        document.removeEventListener('keydown', onKey);
        closeActiveModal(overlay);
        return;
      }
      trapModalTab(overlay, e);
    };
    document.addEventListener('keydown', onKey);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-modal-close]')) {
        document.removeEventListener('keydown', onKey);
        closeActiveModal(overlay);
      }
    });

    overlay.querySelector('#rpgQuickLoginForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector('button[type="submit"]');
      const body = Object.fromEntries(new FormData(e.target).entries());
      btn?.classList.add('is-loading');
      try {
        const res = await request('/api/v1/auth/login', { method: 'POST', body });
        saveAuth(res);
        renderNavUser();
        document.removeEventListener('keydown', onKey);
        closeActiveModal(overlay);
        window.dispatchEvent(new CustomEvent('glp:auth-changed', { detail: { auth: res } }));
        showGameToast({
          title: `Chào mừng ${res.displayName || res.username}!`,
          message: `Đã kết nối SQL Server · Lv ${res.levelCurrent || 1} (${Number(res.xpTotal || 0).toLocaleString('vi-VN')} XP)`,
          tone: 'success',
          icon: '/ui/assets/ui/kibyra/icon17.png'
        });
      } catch (err) {
        setFeedback('danger', err.message || 'Không thể đăng nhập. Hãy kiểm tra kết nối Backend.');
      } finally {
        btn?.classList.remove('is-loading');
      }
    });

    overlay.querySelector('#rpgQuickRegisterForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector('button[type="submit"]');
      const body = Object.fromEntries(new FormData(e.target).entries());
      if (body.password !== body.confirmPassword) {
        setFeedback('danger', 'Mật khẩu xác nhận chưa khớp.');
        return;
      }
      delete body.confirmPassword;
      btn?.classList.add('is-loading');
      try {
        const res = await request('/api/v1/auth/register', { method: 'POST', body });
        saveAuth(res);
        renderNavUser();
        document.removeEventListener('keydown', onKey);
        closeActiveModal(overlay);
        window.dispatchEvent(new CustomEvent('glp:auth-changed', { detail: { auth: res } }));
        showGameToast({
          title: 'Khởi tạo Hiệp Sĩ thành công!',
          message: `${res.displayName || res.username} đã sẵn sàng lưu tiến trình trên SQL Server.`,
          tone: 'success',
          icon: '/ui/assets/ui/kibyra/icon36.png'
        });
      } catch (err) {
        setFeedback('danger', err.message || 'Không thể tạo tài khoản.');
      } finally {
        btn?.classList.remove('is-loading');
      }
    });
  }

  function renderNavUser(){
    const el=document.getElementById('navUserArea');
    if(!el) return;
    const auth=getAuth();
    const prefs = getAccountPreferences() || {};
    if(!auth){
      el.innerHTML='<a class="nav-auth-pill" id="navLoginBtn" href="/app/auth"><i class="bi bi-box-arrow-in-right"></i><span>Đăng nhập</span></a>';
      const loginLink = document.getElementById('navLoginBtn');
      if (loginLink && !location.pathname.includes('/app/auth')) {
        loginLink.addEventListener('click', (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          openAuthModal('login');
        });
      }
      return;
    }
    const name=escapeHtml(auth.displayName||auth.username||'Learner');
    const level=Number(auth.levelCurrent||1);
    const xp=Number(auth.xpTotal||0).toLocaleString('vi-VN');
    const avatar = getAvatarUrl(prefs.avatarCode);
    const sqlBadge = isBackendConnected() ? '<span class="nav-db-tag" title="Đã đồng bộ SQL Server">SQL</span>' : '';
    el.innerHTML=`<div class="nav-user-cluster"><a class="nav-user-chip" href="/app/account"><div class="nav-user-chip__avatar nav-user-chip__avatar--image"><img src="${avatar}" alt="avatar"></div><div class="nav-user-chip__meta"><strong>${name} ${sqlBadge}</strong><span>Lv ${level} · ${xp} XP</span></div></a><button class="nav-pill-button" id="logoutBtn" type="button"><i class="bi bi-door-open"></i><span>Đăng xuất</span></button></div>`;
    document.getElementById('logoutBtn')?.addEventListener('click',()=>openLogoutModal());
  }

  function bindMobileNav(){
    const t=document.getElementById('mobileNavToggle');
    const l=document.getElementById('mainNavLinks');
    if(!t||!l||t.dataset.bound) return;
    t.dataset.bound='true';
    t.setAttribute('aria-controls', 'mainNavLinks');
    t.setAttribute('aria-expanded', 'false');
    const setOpen = (open) => {
      l.classList.toggle('is-open', open);
      t.setAttribute('aria-expanded', String(open));
      t.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
    };
    t.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(!l.classList.contains('is-open'));
    });
    document.addEventListener('click', (e) => {
      if (!l.classList.contains('is-open')) return;
      if (!e.target.closest('.main-nav')) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && l.classList.contains('is-open')) {
        setOpen(false);
        t.focus();
      }
    });
  }

  function initFancyCursor(){
    if(window.matchMedia('(pointer: coarse)').matches) return;
    const body=document.body;
    if(!body || body.dataset.cursorReady==='true') return;
    body.dataset.cursorReady='true';
    const cursor=document.createElement('div');
    cursor.className='fancy-cursor is-move is-hidden';
    body.appendChild(cursor);
    let state='move';
    let raf=0;
    let x=-1000,y=-1000;
    function applyPos(){ cursor.style.transform=`translate(${x}px,${y}px)`; raf=0; }
    function setState(next){ if(next===state) return; state=next; cursor.className=`fancy-cursor is-${next}`; }
    function resolve(target){
      if(!target) return 'move';
      if(target.closest('[data-cursor="forbidden"], [disabled], .is-disabled, [aria-disabled="true"]')) return 'forbidden';
      if(target.closest('.board-tile.is-selected, .btn-soft:active, [data-cursor="action"]')) return 'action';
      if(target.closest('a[href], button:not([disabled]), .btn-soft, .board-tile, input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [role="button"], [data-cursor="pointer"]')) return 'pointer';
      return 'move';
    }
    function moveHandler(e){
      x=e.clientX-8; y=e.clientY-6;
      if(!raf) raf=requestAnimationFrame(applyPos);
      setState(resolve(e.target));
      cursor.classList.remove('is-hidden');
      body.classList.add('cursor-enhanced');
    }
    document.addEventListener('pointermove', moveHandler, {passive:true});
    document.addEventListener('pointerdown', e=>setState('action'));
    document.addEventListener('pointerup', e=>setState(resolve(e.target)));
    document.addEventListener('mouseover', e=>setState(resolve(e.target)));
    document.addEventListener('mouseleave', ()=>cursor.classList.add('is-hidden'));
    window.addEventListener('blur', ()=>cursor.classList.add('is-hidden'));
  }
  document.addEventListener('DOMContentLoaded', initFancyCursor);

  const wordMeaningCache = new Map();
  async function lookupWordMeaning(word) {
    const clean = String(word || '').trim().toUpperCase().replace(/[^A-Z]/g, '');
    if (!clean || clean.length < 2) return null;
    if (wordMeaningCache.has(clean)) return wordMeaningCache.get(clean);
    try {
      const data = await request(`/api/v1/lex-raid/word-meaning?word=${encodeURIComponent(clean)}`, { timeoutMs: 2500 });
      wordMeaningCache.set(clean, data || null);
      if (wordMeaningCache.size > 300) {
        const firstKey = wordMeaningCache.keys().next().value;
        if (firstKey) wordMeaningCache.delete(firstKey);
      }
      return data || null;
    } catch (_) {
      return null;
    }
  }

  window.appApi={request,getAuth,getAuthEpoch,saveAuth,clearAuth,escapeHtml,getUserInitials,getCurrentUserId,isBackendConnected,getScopedStorageKey,createActionId,checkServerHealth,syncAuthSession,applyBackendRewardToAuth,showGameToast,showXpRewardToast,openAuthModal,openLogoutModal,logout:performLogout,renderNavUser,bindMobileNav,getAccountPreferences,saveAccountPreferences,getAvatarUrl,normalizeUnitCode,normalizeAvatarCode,toDbAvatarKey,lookupWordMeaning,
    login:(body)=>request('/api/v1/auth/login',{method:'POST',body}), register:(body)=>request('/api/v1/auth/register',{method:'POST',body}), getMe:()=>request('/api/v1/auth/me'),
    getHomeOverview:()=>request('/api/v1/home/overview'), getGames:()=>request('/api/v1/games'),
    getStages:()=>request('/api/v1/lex-raid/stages'), getRecommendedStage:()=>request('/api/v1/lex-raid/stages/recommended'), getStageDetail:(id)=>request(`/api/v1/lex-raid/stages/${id}`), getStageRuntime:(id)=>request(`/api/v1/lex-raid/stages/${id}/runtime`), startRaidSession:(body)=>request('/api/v1/lex-raid/sessions/start',{method:'POST',body}), getRaidSession:(id)=>request(`/api/v1/lex-raid/sessions/${id}`), syncRaidSession:(id,body)=>request(`/api/v1/lex-raid/sessions/${id}/sync`,{method:'POST',body}), finishRaidSession:(id,body)=>request(`/api/v1/lex-raid/sessions/${id}/finish`,{method:'POST',body}), submitRaidWord:(id,body)=>request(`/api/v1/lex-raid/sessions/${id}/submit-word`,{method:'POST',body}), guessCoreWord:(id,body)=>request(`/api/v1/lex-raid/sessions/${id}/guess-core-word`,{method:'POST',body}), castRaidSkill:(id,body)=>request(`/api/v1/lex-raid/sessions/${id}/cast-skill`,{method:'POST',body}), endRaidTurn:(id,body)=>request(`/api/v1/lex-raid/sessions/${id}/end-turn`,{method:'POST',body}),
    getQuizSets:()=>request('/api/v1/quiz/sets'), getQuizSet:(id)=>request(`/api/v1/quiz/sets/${id}`), startQuizSession:(body)=>request('/api/v1/quiz/sessions/start',{method:'POST',body}), submitQuizAnswer:(id,body)=>request(`/api/v1/quiz/sessions/${id}/submit`,{method:'POST',body}),
    getVolcardTopics:()=>request('/api/v1/volcard/topics'), getVolcardSets:(topicId)=>request(`/api/v1/volcard/topics/${topicId}/sets`), getVolcardCards:(setId,offset=0,limit=50,cefrLevel='',search='')=>request(`/api/v1/volcard/sets/${setId}/cards?offset=${offset}&limit=${limit}${cefrLevel?`&cefrLevel=${encodeURIComponent(cefrLevel)}`:''}${search?`&search=${encodeURIComponent(search)}`:''}`),
    getAccountCatalog:()=>request('/api/v1/account/options'), getAccountLoadout:(userId)=>request(`/api/v1/account/loadout${userId ? `?userId=${userId}` : ''}`), saveAccountLoadout:(body)=>request('/api/v1/account/loadout',{method:'PUT',body}),
    getAccountProfile:(userId)=>request(`/api/v1/account/profile${userId ? `?userId=${userId}` : ''}`),
    getProgression:()=>request('/api/v1/progression'), getProgressionHeroes:()=>request('/api/v1/progression/heroes'), getProgressionSkills:(heroCode)=>request(`/api/v1/progression/skills${heroCode?`?heroCode=${encodeURIComponent(heroCode)}`:''}`), learnProgressionSkill:(body)=>request('/api/v1/progression/skills/learn',{method:'POST',body}), upgradeProgressionSkill:(body)=>request('/api/v1/progression/skills/upgrade',{method:'POST',body}), saveProgressionLoadout:(body)=>request('/api/v1/progression/loadout',{method:'PUT',body}),
    getMasterySummary:()=>request('/api/v1/mastery'), getDueMasteryWords:(limit=20)=>request(`/api/v1/mastery/due?limit=${encodeURIComponent(limit)}`), createMasteryChallenge:(wordId)=>request(`/api/v1/mastery/recall-challenge?wordId=${encodeURIComponent(wordId)}`,{method:'POST'}), submitMasteryRecall:(body)=>request('/api/v1/mastery/recall',{method:'POST',body}),
    getTowerState:()=>request('/api/v1/tower/state'), startTowerRun:(body)=>request('/api/v1/tower/start',{method:'POST',body}), chooseTowerBlessing:(body)=>request('/api/v1/tower/choose-blessing',{method:'POST',body}), triggerAscendUltimate:(sessionId,body)=>request(`/api/v1/lex-raid/sessions/${sessionId}/ascend-ultimate`,{method:'POST',body})
  };
})();
