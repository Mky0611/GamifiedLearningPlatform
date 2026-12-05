(function () {
  function msg(tone, html) {
    const el = document.getElementById('authMessage');
    if (el) el.innerHTML = `<div class="inline-message" data-tone="${tone}">${html}</div>`;
  }

  function setTab(isLogin) {
    document.getElementById('loginTab')?.classList.toggle('is-active', isLogin);
    document.getElementById('registerTab')?.classList.toggle('is-active', !isLogin);
    document.getElementById('loginForm')?.classList.toggle('is-active', isLogin);
    document.getElementById('registerForm')?.classList.toggle('is-active', !isLogin);
  }

  function sanitizeReturnUrl(raw, baseOrigin = location.origin) {
    const fallback = '/app/home';
    if (typeof raw !== 'string') return fallback;
    const candidate = raw.trim();
    if (!candidate || !candidate.startsWith('/') || candidate.startsWith('//')) return fallback;
    if (/[\u0000-\u001f\u007f\\]/.test(candidate)) return fallback;
    let decoded = candidate;
    try {
      decoded = decodeURIComponent(candidate);
    } catch (_) {
      return fallback;
    }
    if (!decoded.startsWith('/') || decoded.startsWith('//') || decoded.includes('\\')) return fallback;
    const pathOnly = candidate.split(/[?#]/)[0];
    if (/%2f|%5c/i.test(pathOnly) || /%5c/i.test(candidate)) return fallback;
    try {
      const resolved = new URL(candidate, baseOrigin);
      if (resolved.origin !== baseOrigin) return fallback;
      if (!resolved.pathname.startsWith('/') || resolved.pathname.startsWith('//')) return fallback;
      return `${resolved.pathname}${resolved.search}${resolved.hash}`;
    } catch (_) {
      return fallback;
    }
  }

  function getReturnUrl() {
    const params = new URLSearchParams(location.search);
    return sanitizeReturnUrl(params.get('returnTo'), location.origin);
  }

  window.__glpAuthHelpers = { sanitizeReturnUrl };

  async function renderServerBanner() {
    const auth = window.appApi.getAuth();
    const health = await window.appApi.checkServerHealth();
    if (auth && window.appApi.isBackendConnected()) {
      const safeName = window.appApi.escapeHtml(auth.displayName || auth.username || 'Hiệp Sĩ');
      msg(
        'success',
        `<i class="bi bi-check-circle-fill"></i> Đang đăng nhập: <strong>${safeName}</strong> (Lv ${Number(auth.levelCurrent || 1)} · SQL Server). <a href="/app/home">Về Trang Chủ</a> hoặc <button type="button" data-inline-logout="1" style="background:none;border:0;padding:0;color:inherit;font-weight:800;text-decoration:underline;cursor:pointer">Đăng xuất đổi tài khoản</button>.`
      );
      document.querySelector('[data-inline-logout]')?.addEventListener('click', () => {
        window.appApi.logout({ redirectTo: '/app/auth' });
      });
      return;
    }
    if (health.online && health.databaseConnected) {
      msg('success', '<i class="bi bi-hdd-network-fill"></i> <strong>SQL Server Sẵn Sàng:</strong> Đăng nhập hoặc tạo nhân vật để lưu cấp độ, XP và kỹ năng trực tiếp vào cơ sở dữ liệu.');
    } else {
      msg('preview', '<i class="bi bi-wifi-off"></i> <strong>Chế độ Demo Tĩnh:</strong> Máy chủ SQL Server hiện chưa bật trên môi trường này. Bạn vẫn có thể vào thẳng <a href="/app/minigame">Đấu Boss</a> để chơi ngay!');
    }
  }

  async function onLogin(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const fd = new FormData(e.target);
    const body = Object.fromEntries(fd.entries());
    btn?.classList.add('is-loading');
    try {
      const res = await window.appApi.login(body);
      window.appApi.saveAuth(res);
      const safeName = window.appApi.escapeHtml(res.displayName || res.username || 'Hiệp Sĩ');
      msg('success', `Đăng nhập thành công! Chào mừng <strong>${safeName}</strong> quay trở lại.`);
      window.appApi.showGameToast?.({
        title: `Chào mừng ${res.displayName || res.username}!`,
        message: 'Đã kết nối tài khoản SQL Server — đang vào Vương Quốc...',
        tone: 'success',
        icon: '/ui/assets/ui/kibyra/icon17.png'
      });
      setTimeout(() => { location.href = getReturnUrl(); }, 480);
    } catch (err) {
      msg('danger', window.appApi.escapeHtml(err.message || 'Đăng nhập thất bại.'));
    } finally {
      btn?.classList.remove('is-loading');
    }
  }

  async function onRegister(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const fd = new FormData(e.target);
    const body = Object.fromEntries(fd.entries());
    if (body.password !== body.confirmPassword) {
      msg('danger', 'Mật khẩu xác nhận chưa khớp.');
      return;
    }
    delete body.confirmPassword;
    btn?.classList.add('is-loading');
    try {
      const res = await window.appApi.register(body);
      window.appApi.saveAuth(res);
      msg('success', 'Khởi tạo Hiệp Sĩ thành công! Đang tiến vào Vương Quốc...');
      window.appApi.showGameToast?.({
        title: 'Tạo nhân vật thành công!',
        message: `${res.displayName || res.username} đã được lưu vào SQL Server.`,
        tone: 'success',
        icon: '/ui/assets/ui/kibyra/icon36.png'
      });
      setTimeout(() => { location.href = getReturnUrl(); }, 480);
    } catch (err) {
      msg('danger', window.appApi.escapeHtml(err.message || 'Không thể đăng ký tài khoản.'));
    } finally {
      btn?.classList.remove('is-loading');
    }
  }

  function bindPasswordToggles() {
    document.querySelectorAll('[data-password-toggle]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.passwordToggle);
        if (!input) return;
        const nextVisible = input.type === 'password';
        input.type = nextVisible ? 'text' : 'password';
        btn.setAttribute('aria-pressed', String(nextVisible));
        btn.setAttribute('aria-label', nextVisible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
        btn.innerHTML = `<i class="bi bi-eye${nextVisible ? '-slash' : ''}" aria-hidden="true"></i>`;
      })
    );
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.appApi.renderNavUser();
    window.appApi.bindMobileNav();
    window.appApi.syncAuthSession?.();
    renderServerBanner();
    const params = new URLSearchParams(location.search);
    if (params.get('tab') === 'register') setTab(false);
    document.getElementById('loginTab')?.addEventListener('click', () => setTab(true));
    document.getElementById('registerTab')?.addEventListener('click', () => setTab(false));
    document.getElementById('loginForm')?.addEventListener('submit', onLogin);
    document.getElementById('registerForm')?.addEventListener('submit', onRegister);
    bindPasswordToggles();
    window.addEventListener('glp:auth-changed', renderServerBanner);
  });
})();
