/**
 * LexRaid V2 — Ascension Gauge, Holy Paladin Transformation & 50-Floor Ascension Tower Controller
 * Works seamlessly both with Spring Boot SQL Backend (/api/v1/tower/*) and static Demo Preview.
 */
(function () {
  const DEMO_STORAGE_KEY = 'glp.tower.demo.v1';

  const BLESSING_CATALOG = [
    { code: 'MORPHOLOGY_SURGE', name: 'Hậu Tố Bùng Nổ', desc: 'Từ đuôi -tion / -ing / -ed / -ly sạc +30% Thanh Thăng Hoa và +25% sát thương.' },
    { code: 'LONG_WORD_AEGIS', name: 'Khiên Từ Dài', desc: 'Ghép từ >= 6 chữ cái hồi +12 HP và tự động kích hoạt Né đòn (Evade) đòn phản công kế.' },
    { code: 'SM2_RECALL_EDGE', name: 'Mũi Kiếm Ký Ức SM-2', desc: 'Từ sắp quên gây x1.45 sát thương và cộng thêm +15% Thanh Thăng Hoa.' },
    { code: 'TEMPO_HOURGLASS', name: 'Đồng Hồ Cát Thánh', desc: 'Tăng thêm +10 giây thời gian suy nghĩ cho mỗi lượt đánh Boss Tháp.' },
    { code: 'PALADIN_BLESSING', name: 'Thánh Quang Vĩnh Cửu', desc: 'Kéo dài trạng thái Thánh Kỵ Sĩ thêm +1 lượt (tổng 4 lượt).' },
    { code: 'SHIELD_BREAKER', name: 'Phá Giáp Cổ Ngữ', desc: 'Mọi từ ghép chuẩn gây x2 sát thương lên Giáp của Boss Tháp.' },
    { code: 'VOWEL_RESONANCE', name: 'Cộng Hưởng Nguyên Âm', desc: 'Từ có >= 3 nguyên âm hồi ngay +2 MP và +10% Thanh Thăng Hoa.' },
    { code: 'SACRED_COMBO', name: 'Liên Hoàn Bất Diệt', desc: 'Giữ nguyên chuỗi Combo khi 1 từ không thuộc chủ đề.' },
    { code: 'GOLDEN_HARVEST', name: 'Kho Báu Đỉnh Tháp', desc: 'Tăng +40% Gold và XP nhận được sau mỗi tầng chinh phục.' }
  ];

  function tierForFloor(floor) {
    const f = Math.max(1, Math.min(50, Number(floor || 1)));
    if (f <= 10) return { tier: 'A2 – B1', label: 'Tầng Nhập Môn', boss: 'Crabby / Fierce Tooth' };
    if (f <= 25) return { tier: 'B1 – B2', label: 'Thử Thách Hình Thái', boss: 'Compiler Warden' };
    if (f <= 40) return { tier: 'B2 – C1', label: 'Đấu Trường SM-2 & IT', boss: 'Syntax Pyromancer' };
    return { tier: 'C1 – C2', label: 'Đỉnh Tháp Thánh Quang', boss: 'Frost Lexicon Wyrm' };
  }

  function loadDemoState() {
    try {
      const raw = JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object') return raw;
    } catch (_) {}
    return { currentFloor: 1, highestFloor: 1, ascensionGauge: 40, ascendedTurnsLeft: 0, blessings: [] };
  }

  function saveDemoState(st) {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify({
        currentFloor: st.currentFloor,
        highestFloor: st.highestFloor,
        ascensionGauge: st.ascensionGauge,
        ascendedTurnsLeft: st.ascendedTurnsLeft,
        blessings: st.blessings
      }));
    } catch (_) {}
  }

  const state = {
    towerActive: false,
    runId: null,
    currentFloor: 1,
    highestFloor: 1,
    ascensionGauge: 40,
    ascendedTurnsLeft: 0,
    blessings: [],
    pendingChoices: [],
    busy: false,
    ...loadDemoState()
  };

  function getBridge() {
    return window.__LEX_RAID_ARENA_BRIDGE__ || null;
  }

  function renderAscensionStrip() {
    const gaugeFill = document.getElementById('ascensionGaugeFill');
    const gaugePct = document.getElementById('ascensionGaugePct');
    const labelEl = document.getElementById('ascensionStatusLabel');
    const ultBtn = document.getElementById('paladinAscendBtn');
    const pct = Math.max(0, Math.min(100, Math.round(state.ascensionGauge)));

    if (gaugeFill) gaugeFill.style.width = `${pct}%`;
    if (gaugePct) gaugePct.textContent = `${pct}%`;
    if (labelEl) {
      labelEl.textContent = state.ascendedTurnsLeft > 0
        ? `★ THÁNH KỴ SĨ (${state.ascendedTurnsLeft} lượt · +35% DMG)`
        : 'Thanh Thăng Hoa';
    }
    if (ultBtn) {
      const isSql = Boolean(window.appApi?.isBackendConnected?.() && getBridge()?.getSessionId?.());
      const canFire = !state.busy && (pct >= 100 || !isSql);
      ultBtn.disabled = !canFire;
      ultBtn.classList.toggle('is-ready', pct >= 100);
      ultBtn.innerHTML = pct >= 100
        ? '<i class="bi bi-stars" aria-hidden="true"></i> Thăng Hoa Thánh Kỵ Sĩ (Anime 60fps)'
        : (!isSql
          ? '<i class="bi bi-play-circle-fill" aria-hidden="true"></i> Xem Thánh Kỵ Sĩ (Anime 60fps)'
          : `<i class="bi bi-lock-fill" aria-hidden="true"></i> Thăng Hoa (${pct}%)`);
    }
  }

  function renderTowerHud() {
    const bar = document.getElementById('towerHudBar');
    const towerBtn = document.getElementById('modeTowerBtn');
    const campBtn = document.getElementById('modeCampaignBtn');
    const pracBtn = document.getElementById('modePracticeBtn');
    if (towerBtn) {
      towerBtn.classList.toggle('is-active', state.towerActive);
      towerBtn.setAttribute('aria-pressed', String(state.towerActive));
    }
    if (state.towerActive) {
      campBtn?.classList.remove('is-active');
      pracBtn?.classList.remove('is-active');
    } else if (campBtn && pracBtn && !campBtn.classList.contains('is-active') && !pracBtn.classList.contains('is-active')) {
      campBtn.classList.add('is-active');
    }
    if (!bar) return;
    bar.hidden = !state.towerActive;
    if (!state.towerActive) return;
    const info = tierForFloor(state.currentFloor);
    const blHtml = state.blessings.length
      ? state.blessings.map((code) => {
          const item = BLESSING_CATALOG.find((b) => b.code === code);
          return `<span class="tower-blessing-chip">${window.appApi?.escapeHtml?.(item?.name || code) || code}</span>`;
        }).join('')
      : '<span class="small-muted" style="color:#cbd5e1;font-size:0.74rem">Chưa có Phước Lành — vượt tầng để chọn 1 trong 3</span>';

    bar.innerHTML = `
      <div class="tower-hud-bar__meta">
        <span class="tower-badge">THÁP VÔ TẬN · TẦNG ${state.currentFloor} / 50</span>
        <span class="tower-badge tower-badge--cefr">CEFR ${info.tier} · ${info.label}</span>
        <span style="color:#fde68a;font-weight:700">Kỷ lục: Tầng ${state.highestFloor}</span>
      </div>
      <div class="tower-blessings-row">
        ${blHtml}
        <button type="button" class="pixel-chip-btn" id="towerAdvanceDemoBtn" style="min-height:28px;padding:2px 9px;font-size:0.72rem">Chọn Phước Lành Tầng Kế →</button>
      </div>
    `;
    document.getElementById('towerAdvanceDemoBtn')?.addEventListener('click', () => openBlessingModal());
  }

  function ensureBlessingModal() {
    let modal = document.getElementById('towerBlessingModal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'towerBlessingModal';
    modal.className = 'tower-blessing-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Chọn Phước Lành Ngôn Ngữ');
    modal.hidden = true;
    modal.innerHTML = `
      <div class="tower-blessing-dialog">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
          <div>
            <div style="font-size:0.74rem;font-weight:800;color:#c084fc;letter-spacing:0.06em">THÁP VÔ TẬN · CHINH PHỤC TẦNG</div>
            <h2 id="towerBlessingHeading" style="margin:4px 0 0;font-size:1.15rem;color:#fef08a">Chọn 1 Phước Lành Ngôn Ngữ</h2>
          </div>
          <button type="button" class="pixel-chip-btn" id="closeBlessingModalBtn" aria-label="Đóng">Đóng</button>
        </div>
        <div class="tower-blessing-grid" id="towerBlessingGrid"></div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('#closeBlessingModalBtn').addEventListener('click', () => { modal.hidden = true; });
    return modal;
  }

  function openBlessingModal(serverChoices = null) {
    const modal = ensureBlessingModal();
    const grid = modal.querySelector('#towerBlessingGrid');
    const heading = modal.querySelector('#towerBlessingHeading');
    const nextFloor = Math.min(50, state.currentFloor + 1);
    if (heading) heading.textContent = `Tiến lên Tầng ${nextFloor}/50 — Chọn 1 Phước Lành Ngôn Ngữ`;

    const pool = Array.isArray(serverChoices) && serverChoices.length
      ? serverChoices.map((c) => BLESSING_CATALOG.find((b) => b.code === c) || { code: c, name: c, desc: 'Phước lành Tháp Vô Tận' })
      : BLESSING_CATALOG.filter((b) => !state.blessings.includes(b.code)).sort(() => Math.random() - 0.5).slice(0, 3);
    const choices = pool.length ? pool : BLESSING_CATALOG.slice(0, 3);

    grid.innerHTML = choices.map((b) => `
      <button type="button" class="tower-blessing-card" data-blessing-code="${b.code}">
        <strong>★ ${window.appApi?.escapeHtml?.(b.name) || b.name}</strong>
        <span>${window.appApi?.escapeHtml?.(b.desc) || b.desc}</span>
      </button>
    `).join('');

    grid.querySelectorAll('[data-blessing-code]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const code = btn.dataset.blessingCode;
        modal.hidden = true;
        await applyBlessingChoice(code);
      });
    });
    modal.hidden = false;
  }

  async function applyBlessingChoice(code) {
    if (window.appApi?.isBackendConnected?.() && state.runId && typeof window.appApi.chooseTowerBlessing === 'function') {
      try {
        const res = await window.appApi.chooseTowerBlessing({ runId: state.runId, blessingCode: code });
        if (res) syncFromServer(res);
      } catch (_) {}
    }
    if (!state.blessings.includes(code)) state.blessings.push(code);
    state.currentFloor = Math.min(50, state.currentFloor + 1);
    state.highestFloor = Math.max(state.highestFloor, state.currentFloor);
    state.ascensionGauge = Math.min(100, state.ascensionGauge + 25);
    saveDemoState(state);
    renderTowerHud();
    renderAscensionStrip();
    window.LexRaidSound?.playAscendChime?.();
    getBridge()?.notify?.(`Đã nhận Phước Lành & bước lên Tầng ${state.currentFloor}/50!`, 'success');
  }

  function syncFromServer(dto) {
    if (!dto || typeof dto !== 'object') return;
    if (dto.runId != null) state.runId = dto.runId;
    if (dto.currentFloor != null) state.currentFloor = Number(dto.currentFloor);
    if (dto.highestFloor != null) state.highestFloor = Number(dto.highestFloor);
    if (dto.ascensionGauge != null) state.ascensionGauge = Number(dto.ascensionGauge);
    if (dto.ascendedTurnsLeft != null) state.ascendedTurnsLeft = Number(dto.ascendedTurnsLeft);
    if (Array.isArray(dto.activeBlessings)) state.blessings = dto.activeBlessings;
    saveDemoState(state);
    renderTowerHud();
    renderAscensionStrip();
  }

  async function toggleTowerMode() {
    state.towerActive = !state.towerActive;
    if (state.towerActive && window.appApi?.isBackendConnected?.() && typeof window.appApi.startTowerRun === 'function') {
      try {
        const dto = await window.appApi.startTowerRun({ heroCode: getBridge()?.getUnitCode?.() || 'warrior' });
        if (dto) syncFromServer(dto);
      } catch (_) {}
    }
    renderTowerHud();
    renderAscensionStrip();
    const badge = document.getElementById('raidModeBadge');
    if (badge && state.towerActive) {
      badge.innerHTML = `<i class="bi bi-trophy-fill" aria-hidden="true"></i> Tháp Vô Tận · Tầng ${state.currentFloor}/50`;
    }
    getBridge()?.notify?.(
      state.towerActive
        ? `Tháp Vô Tận Tầng ${state.currentFloor}/50 đang mở — ghép từ hình thái học để sạc nhanh Thanh Thăng Hoa Thánh Kỵ Sĩ!`
        : 'Đã quay lại chế độ Chiến Dịch thường.',
      'success'
    );
  }

  async function triggerPaladinUltimate() {
    if (state.busy || !window.LexRaidCutsceneDirector) return;
    state.busy = true;
    renderAscensionStrip();

    const bridge = getBridge();
    const sessionId = bridge?.getSessionId?.();
    let dmg = state.towerActive ? (65 + state.currentFloor * 4) : 95;
    let turnsGranted = state.blessings.includes('PALADIN_BLESSING') ? 4 : 3;

    if (sessionId && window.appApi?.isBackendConnected?.() && typeof window.appApi.triggerAscendUltimate === 'function') {
      try {
        const actionId = window.appApi.createActionId ? window.appApi.createActionId('ascend') : `ascend_${Date.now()}`;
        const res = await window.appApi.triggerAscendUltimate(sessionId, {
          actionId,
          heroCode: bridge?.getUnitCode?.() || 'warrior',
          towerRunId: state.runId
        });
        if (res && typeof res.damageDealt === 'number') dmg = res.damageDealt;
        if (res && typeof res.ascendedTurnsLeft === 'number') turnsGranted = res.ascendedTurnsLeft;
      } catch (err) {
        state.busy = false;
        renderAscensionStrip();
        bridge?.notify?.(err?.message || 'Cần sạc đủ 100% Thanh Thăng Hoa trên SQL Server.', 'warning');
        return;
      }
    }

    const bossInfo = bridge?.getBossInfo?.() || { name: 'Boss', portrait: '/ui/assets/ui/avatars/portrait-boss-captain.png' };
    await window.LexRaidCutsceneDirector.play('warrior', {
      damage: dmg,
      bossName: bossInfo.name,
      bossPortrait: bossInfo.portrait
    });

    state.ascensionGauge = 0;
    state.ascendedTurnsLeft = turnsGranted;
    saveDemoState(state);
    state.busy = false;
    renderAscensionStrip();

    bridge?.applyAscendedUltimateResult?.({ damage: dmg, turnsLeft: turnsGranted });
  }

  function triggerQuickDodge() {
    const bridge = getBridge();
    window.LexRaidSound?.playDodgeWhoosh?.();
    bridge?.playDodge?.();
    bridge?.notify?.('Hiệp Sĩ tung bước Né Đòn (Evade) kèm 4 bóng mờ — giảm sát thương phản công kế tiếp!', 'info');
  }

  function onWordCharge(detail = {}) {
    const word = String(detail.word || '');
    const isMorph = Boolean(detail.morphologyVerified || /(TION|MENT|NESS|ING|ED|LY)$/i.test(word));
    let delta = 12;
    if (word.length >= 6) delta += 10;
    if (isMorph) delta += (state.blessings.includes('MORPHOLOGY_SURGE') ? 30 : 20);
    if (detail.coreSolved) delta += 35;

    if (state.ascendedTurnsLeft > 0) {
      state.ascendedTurnsLeft = Math.max(0, state.ascendedTurnsLeft - 1);
      getBridge()?.setAscendedVisual?.(state.ascendedTurnsLeft > 0, state.ascendedTurnsLeft);
    } else {
      state.ascensionGauge = Math.min(100, state.ascensionGauge + delta);
    }
    saveDemoState(state);
    renderAscensionStrip();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('modeTowerBtn')?.addEventListener('click', toggleTowerMode);
    document.getElementById('paladinAscendBtn')?.addEventListener('click', triggerPaladinUltimate);
    document.getElementById('quickDodgeBtn')?.addEventListener('click', triggerQuickDodge);

    // If user clicks Campaign or Practice, exit Tower banner cleanly
    document.getElementById('modeCampaignBtn')?.addEventListener('click', () => {
      if (state.towerActive) { state.towerActive = false; renderTowerHud(); }
    });
    document.getElementById('modePracticeBtn')?.addEventListener('click', () => {
      if (state.towerActive) { state.towerActive = false; renderTowerHud(); }
    });

    window.addEventListener('glp:raid-word-submitted', (e) => onWordCharge(e.detail || {}));
    window.addEventListener('glp:tower-floor-cleared', () => {
      if (state.towerActive) openBlessingModal();
    });

    // Hydrate from SQL backend if logged in
    if (window.appApi?.isBackendConnected?.() && typeof window.appApi.getTowerState === 'function') {
      window.appApi.getTowerState().then((dto) => { if (dto) syncFromServer(dto); }).catch(() => {});
    }

    renderAscensionStrip();
    renderTowerHud();
  });

  window.LexRaidAscensionTower = {
    getState: () => ({ ...state }),
    triggerPaladinUltimate,
    triggerQuickDodge,
    toggleTowerMode,
    openBlessingModal,
    BLESSING_CATALOG
  };
})();
