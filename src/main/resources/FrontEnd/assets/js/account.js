/**
 * LEX RAID P5 — Path of Legends Character Hall, Skill Tree, Spellbook, Loadout & Chapter Map
 */
(function () {
  const reg = () => window.RaidRegistry;
  const store = () => window.RaidProgressionStore;

  const avatars = [
    { code: 'avatar1', dbKey: 'avatar-a', name: 'Knight Warrior', url: '/ui/assets/ui/avatars/avatar-ts-1.png', desc: 'Chiến binh quả cảm' },
    { code: 'avatar2', dbKey: 'avatar-b', name: 'Royal Lancer', url: '/ui/assets/ui/avatars/avatar-ts-18.png', desc: 'Kỵ sĩ hoàng gia' },
    { code: 'avatar3', dbKey: 'avatar-c', name: 'Elven Archer', url: '/ui/assets/ui/avatars/avatar-ts-8.png', desc: 'Xạ thủ tinh linh' }
  ];

  const state = {
    unitCode: 'warrior',
    avatarCode: 'avatar1',
    activeTab: 'heroes',
    treeHero: 'warrior',
    selectedSkillId: 'knight_slash',
    spellFilterHero: 'ALL',
    spellFilterProfile: 'ALL',
    loadoutHero: 'warrior',
    lastDummySkillId: 'knight_slash',
    lastDummyHeroId: 'warrior',
    dummyRenderer: null
  };
  let liveProfile = null;
  let liveMastery = null;
  let liveDueMastery = [];
  let isSavingAccount = false;

  async function saveServerHeroLoadout(heroId, showSuccessMsg = true) {
    if (!window.appApi.isBackendConnected?.()) return null;
    const prog = store()?.loadState();
    const list = prog?.loadouts?.[heroId] || [];
    const activeSkillCodes = list.filter((id) => !reg()?.SKILL_MAP[id]?.isUltimate).slice(0, 4);
    const ultimateSkillCode = list.find((id) => reg()?.SKILL_MAP[id]?.isUltimate) || null;
    const snap = await window.appApi.saveProgressionLoadout({ heroCode: heroId, activeSkillCodes, ultimateSkillCode });
    store()?.hydrateFromServerSnapshot(snap, liveMastery);
    if (showSuccessMsg) {
      showStatus(`Đã lưu Hero ${reg()?.getHero(heroId)?.shortName || heroId} & Loadout vào SQL Server!`, 'success');
    }
    return snap;
  }

  function normalizeAvatarCode(input) {
    const value = String(input || '').trim().toLowerCase();
    if (value === 'avatar-a' || value === 'avatar1') return 'avatar1';
    if (value === 'avatar-b' || value === 'avatar2') return 'avatar2';
    if (value === 'avatar-c' || value === 'avatar3') return 'avatar3';
    return 'avatar1';
  }

  function toDbAvatarKey(input) {
    const code = normalizeAvatarCode(input);
    if (code === 'avatar1') return 'avatar-a';
    if (code === 'avatar2') return 'avatar-b';
    if (code === 'avatar3') return 'avatar-c';
    return 'avatar-a';
  }

  function normalizeIncoming(payload = {}) {
    return {
      unitCode: window.appApi.normalizeUnitCode(payload.selectedUnitCode || payload.unitCode || state.unitCode),
      avatarCode: normalizeAvatarCode(payload.selectedAvatarKey || payload.avatarCode || payload.avatarKey || state.avatarCode)
    };
  }

  function showStatus(msg, tone = 'success') {
    const el = document.getElementById('accountStatus');
    if (!el) return;
    el.innerHTML = `<div class="inline-message" data-tone="${tone}">${window.appApi.escapeHtml(msg)}</div>`;
  }

  function renderProfile() {
    const auth = window.appApi.getAuth() || {};
    const prog = store()?.loadState();
    const name = liveProfile?.displayName || auth.displayName || auth.username || 'Knight Learner';
    const level = liveProfile?.levelCurrent || Number(auth.levelCurrent || 1);
    const xpTotal = liveProfile?.xpTotal !== undefined ? liveProfile.xpTotal : Number(auth.xpTotal || 0);
    const coins = liveProfile?.coins !== undefined ? liveProfile.coins : Number(auth.coins || 0);
    const streak = liveProfile?.streakDays !== undefined ? liveProfile.streakDays : Number(auth.streakDays || 0);

    const xpInLevel = liveProfile?.xpCurrentInLevel !== undefined ? liveProfile.xpCurrentInLevel : 0;
    const xpNeeded = liveProfile?.xpNeededForNextLevel !== undefined ? liveProfile.xpNeededForNextLevel : 100;
    const levelSpan = xpInLevel + xpNeeded;
    const progressPercent = liveProfile?.levelProgressPercent !== undefined
      ? liveProfile.levelProgressPercent
      : (levelSpan > 0 ? (xpInLevel / levelSpan) * 100 : 0);

    const clearedCount = prog ? Object.values(prog.chapterProgress || {}).filter((c) => (c.clears || 0) > 0).length : 0;
    const totalBattles = liveProfile?.totalBattles ?? (prog?.learningStats?.totalRuns || 0);
    const bestScore = liveProfile?.bestScore ?? Math.max(0, ...(Object.values(prog?.chapterProgress || {}).map((c) => c.bestScore || 0)));

    document.getElementById('accountDisplayName').textContent = name;
    document.getElementById('accountLevelText').textContent = `LV ${level}`;
    document.getElementById('accountXpRatio').textContent = `${xpInLevel.toLocaleString('vi-VN')} / ${levelSpan.toLocaleString('vi-VN')}`;
    const xpPctClamped = Math.min(100, Math.max(0, progressPercent));
    document.getElementById('accountXpBar').style.width = `${xpPctClamped}%`;
    document.getElementById('accountXpNeededText').textContent = `Còn ${xpNeeded.toLocaleString('vi-VN')} XP tới cấp tiếp theo · Tổng ${xpTotal.toLocaleString('vi-VN')} XP`;
    document.getElementById('accountCoins').textContent = coins.toLocaleString('vi-VN');
    document.getElementById('accountStreak').textContent = streak;
    document.getElementById('accountStagesCleared').textContent = `${liveProfile?.stagesCleared ?? clearedCount} / 6`;
    document.getElementById('accountTotalBattles').textContent = totalBattles;
    document.getElementById('accountBestScore').textContent = Number(bestScore || 0).toLocaleString('vi-VN');

    const isConnected = Boolean(window.appApi.isBackendConnected?.());
    const spEl = document.getElementById('demoSpBadge');
    if (spEl && prog) {
      const modeTag = isConnected ? 'SQL Server' : 'Demo';
      spEl.innerHTML = `<i class="bi bi-gem" aria-hidden="true"></i> ${modeTag} · ${prog.skillPoints} SP · ${prog.unlockedHeroes.length}/4 Anh hùng`;
    }
    const spInline = document.getElementById('profileSpInline');
    if (spInline && prog) spInline.textContent = `${prog.skillPoints} SP`;
    const modeNoteEl = document.getElementById('hallModeNote');
    if (modeNoteEl) {
      modeNoteEl.textContent = isConnected
        ? 'Đã đồng bộ SQL Server · Tài khoản hoạt động'
        : 'Chế độ Demo cục bộ (chưa đồng bộ SQL Server)';
    }
    const resetDemoBtn = document.getElementById('resetDemoProgBtn');
    if (resetDemoBtn) {
      resetDemoBtn.hidden = isConnected;
    }

    const av = avatars.find((v) => v.code === state.avatarCode) || avatars[0];
    const heroMeta = reg()?.getHero(state.unitCode);
    document.getElementById('accountProfileAvatar').src = av.url;
    document.getElementById('accountSummary').textContent = `${heroMeta?.name || state.unitCode} · ${heroMeta?.role || av.name}`;

    if (heroMeta) {
      const titleEl = document.getElementById('profileHeroTitle');
      if (titleEl) titleEl.textContent = heroMeta.title || heroMeta.role || '';
      const hpVal = document.getElementById('profileHeroHpVal');
      const hpBar = document.getElementById('profileHeroHpBar');
      if (hpVal) hpVal.textContent = `${heroMeta.baseHp} / ${heroMeta.baseHp}`;
      if (hpBar) hpBar.style.width = '100%';
      const mpVal = document.getElementById('profileHeroMpVal');
      const mpBar = document.getElementById('profileHeroMpBar');
      if (mpVal) mpVal.textContent = `${heroMeta.baseMp} / ${heroMeta.maxMp}`;
      if (mpBar) mpBar.style.width = `${Math.min(100, Math.round((heroMeta.baseMp / Math.max(1, heroMeta.maxMp)) * 100))}%`;
      const atkEl = document.getElementById('profileAtkVal');
      if (atkEl) atkEl.textContent = `×${Number(heroMeta.attackScale || 1).toFixed(2)}`;
      const styleEl = document.getElementById('profileStyleVal');
      if (styleEl) styleEl.textContent = heroMeta.isRanged ? 'Tầm xa' : 'Cận chiến';
    }
  }

  function renderHeroesTab() {
    const prog = store()?.loadState();
    const heroes = Object.values(reg()?.HEROES || {});
    const grid = document.getElementById('unitGrid');
    if (grid) {
      grid.innerHTML = heroes.map((h) => {
        const unlocked = store()?.isHeroUnlocked(h.heroId, prog);
        const selected = unlocked && h.heroId === state.unitCode;
        const displayName = h.heroId === 'arcane_mage' ? 'Arcane Mage' : (h.shortName || h.name);
        const hpPct = Math.min(100, Math.round((Number(h.baseHp || 100) / 120) * 100));
        const mpPct = Math.min(100, Math.round((Number(h.baseMp || 6) / 10) * 100));
        const atkScale = Number(h.attackScale || 1);
        const atkPct = Math.min(100, Math.round((atkScale / 1.25) * 100));
        const brief = (h.strengths && h.strengths[0]) ? h.strengths[0] : (h.role || '');
        const lockShort = h.unlockRule?.stageId ? `Vượt Ải ${h.unlockRule.stageId} để mở` : 'Đang khóa';
        const lockFull = h.unlockRule?.label || 'Chưa mở khóa';
        const primaryBtnCls = selected
          ? 'ts-btn-red ts-btn--compact v5-hero-cta'
          : (unlocked ? 'ts-btn-blue ts-btn--compact v5-hero-cta' : 'v5-hero-cta v5-hero-cta--locked');
        const primaryLabel = selected ? 'Đang chọn' : (unlocked ? 'Chọn xuất chiến' : lockShort);
        return `
          <div class="option-card v5-hero-card ${selected ? 'is-selected' : ''} ${unlocked ? '' : 'is-locked'}" data-hero-card="${h.heroId}">
            <div class="unit-stage">
              <span class="option-card__badge" aria-hidden="true"><i class="bi bi-check2"></i></span>
              ${!unlocked ? '<span class="v5-lock-badge">ĐANG KHÓA</span>' : ''}
              <div class="pixel-unit pixel-unit--${h.heroId} is-idle"></div>
            </div>
            <div class="v5-hero-card__body">
              <div class="v5-hero-card__head">
                <strong class="v5-hero-card__name">${window.appApi.escapeHtml(displayName)}</strong>
                <div class="v5-hero-card__role">${window.appApi.escapeHtml(h.role)}</div>
              </div>
              <div class="v5-hero-mini-bars">
                <div class="v5-mini-bar">
                  <div class="v5-mini-bar__head"><span>HP</span><strong>${h.baseHp}</strong></div>
                  <div class="ts-bar ts-bar--sml"><div class="ts-bar__cavity"><div class="ts-bar__fill ts-bar__fill--hp-red" style="width:${hpPct}%"></div></div></div>
                </div>
                <div class="v5-mini-bar">
                  <div class="v5-mini-bar__head"><span>MP</span><strong>${h.baseMp}/${h.maxMp}</strong></div>
                  <div class="ts-bar ts-bar--sml"><div class="ts-bar__cavity"><div class="ts-bar__fill ts-bar__fill--mp-blue" style="width:${mpPct}%"></div></div></div>
                </div>
                <div class="v5-mini-bar">
                  <div class="v5-mini-bar__head"><span>ATK</span><strong>×${atkScale.toFixed(2)}</strong></div>
                  <div class="ts-bar ts-bar--sml"><div class="ts-bar__cavity"><div class="ts-bar__fill ts-bar__fill--xp-gold" style="width:${atkPct}%"></div></div></div>
                </div>
              </div>
              <p class="v5-hero-card__desc">${window.appApi.escapeHtml(brief)}</p>
              <div class="hero-card-actions v5-hero-card__actions">
                <button class="${primaryBtnCls}" data-select-hero="${h.heroId}" type="button" ${unlocked ? '' : `disabled title="${window.appApi.escapeHtml(lockFull)}"`}>${window.appApi.escapeHtml(primaryLabel)}</button>
                <button class="pixel-chip-btn v5-hero-preview-btn" data-preview-hero="${h.heroId}" type="button"><i class="bi bi-play-fill" aria-hidden="true"></i> Thử chiêu</button>
              </div>
            </div>
          </div>`;
      }).join('');

      grid.querySelectorAll('[data-select-hero]').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const hid = btn.dataset.selectHero;
          const prevHero = state.unitCode;
          const res = store()?.selectHero(hid);
          if (!res?.ok) {
            showStatus(res?.reason || 'Hero đang khóa.', 'warning');
            return;
          }
          state.unitCode = hid;
          state.treeHero = hid;
          state.loadoutHero = hid;
          if (window.appApi.isBackendConnected?.()) {
            try {
              await saveServerHeroLoadout(hid, true);
              window.appApi.saveAccountPreferences({
                unitCode: hid,
                avatarCode: state.avatarCode,
                selectedUnitCode: hid,
                selectedAvatarKey: toDbAvatarKey(state.avatarCode)
              });
            } catch (err) {
              store()?.selectHero(prevHero);
              state.unitCode = prevHero;
              state.treeHero = prevHero;
              state.loadoutHero = prevHero;
              showStatus(`Không thể lưu vào SQL Server (đã khôi phục lựa chọn trước): ${err.message}`, 'danger');
            }
          } else {
            showStatus(`Đã chọn ${reg().getHero(hid).name} làm đơn vị xuất chiến (Demo Progression).`, 'success');
          }
          renderHeroesTab();
          renderProfile();
        });
      });

      grid.querySelectorAll('[data-preview-hero]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const hid = btn.dataset.previewHero;
          const hero = reg()?.getHero(hid);
          const firstSkillId = hero?.defaultLoadout?.[1] || hero?.defaultLoadout?.[0] || 'knight_slash';
          state.lastDummyHeroId = hid;
          state.lastDummySkillId = firstSkillId;
          switchTab('spellbook');
          setTimeout(() => runDummySkill(firstSkillId, hid), 180);
        });
      });
    }

    const backlogEl = document.getElementById('backlogHeroNotice');
    if (backlogEl) {
      backlogEl.hidden = true;
      backlogEl.innerHTML = '';
    }
  }

  function renderAvatars() {
    const html = avatars.map((avatar) => `
      <button class="option-card avatar-option ${avatar.code === state.avatarCode ? 'is-selected' : ''}" data-avatar="${avatar.code}" type="button">
        <span class="option-card__badge"><i class="bi bi-check2"></i></span>
        <div class="avatar-option__frame"><img src="${avatar.url}" alt="${avatar.name}"></div>
        <div><strong style="display:block;font-size:1.05rem">${avatar.name}</strong><div class="muted" style="font-size:0.85rem">${avatar.desc || 'Chân dung hiệp sĩ'}</div></div>
      </button>`).join('');
    const grid = document.getElementById('avatarGrid');
    if (!grid) return;
    grid.innerHTML = html;
    grid.querySelectorAll('[data-avatar]').forEach((el) => el.addEventListener('click', () => {
      state.avatarCode = el.dataset.avatar;
      renderAvatars();
      renderProfile();
    }));
  }

  function renderHeroSelectorChips(containerId, activeHeroId, onPick) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = Object.values(reg()?.HEROES || {}).map((h) => `
      <button class="pixel-chip-btn ${h.heroId === activeHeroId ? 'is-active' : ''}" data-pick-hero="${h.heroId}" type="button">${window.appApi.escapeHtml(h.shortName)}</button>
    `).join('');
    el.querySelectorAll('[data-pick-hero]').forEach((btn) => {
      btn.addEventListener('click', () => onPick(btn.dataset.pickHero));
    });
  }

  function stateLabel(st) {
    const map = {
      LOCKED: 'LOCKED 🔒',
      AVAILABLE: 'AVAILABLE ✨',
      LEARNED: 'LEARNED ✔',
      EQUIPPED: 'EQUIPPED ⚔',
      UPGRADE_AVAILABLE: 'UPGRADE ⬆',
      MAX_LEVEL: 'MAX Lv3 ★'
    };
    return map[st] || st;
  }

  function frameSpriteForState(st) {
    if (st === 'MAX_LEVEL') return '/ui/assets/ui/progression/skill-maxed@2x.png';
    if (st === 'LEARNED' || st === 'EQUIPPED' || st === 'UPGRADE_AVAILABLE') return '/ui/assets/ui/progression/skill-unlocked@2x.png';
    if (st === 'AVAILABLE') return '/ui/assets/ui/progression/skill-available@2x.png';
    return '/ui/assets/ui/progression/skill-locked@2x.png';
  }

  function renderSkillTreeTab() {
    const prog = store()?.loadState();
    const hero = reg()?.getHero(state.treeHero);
    renderHeroSelectorChips('treeHeroSelector', state.treeHero, (hid) => {
      state.treeHero = hid;
      const firstId = reg().getHero(hid)?.trees?.[0]?.skillIds?.[0];
      if (firstId) state.selectedSkillId = firstId;
      renderSkillTreeTab();
    });

    const container = document.getElementById('skillTreeContainer');
    if (container && hero) {
      const heroSkillsAll = reg().getSkillsForHero(hero.heroId);
      if (!heroSkillsAll.some((s) => s.id === state.selectedSkillId)) {
        state.selectedSkillId = hero.trees?.[0]?.skillIds?.[0] || heroSkillsAll[0]?.id;
      }

      container.innerHTML = (hero.trees || []).map((branch) => {
        const nodesHtml = (branch.skillIds || []).map((sid, idx) => {
          const sk = reg().SKILL_MAP[sid];
          if (!sk) return '';
          const status = store().getSkillStatus(sid, hero.heroId, prog);
          const stars = [1, 2, 3].map((lv) => `<img src="/ui/assets/ui/progression/${status.level >= lv ? 'star-full@2x.png' : 'star-empty@2x.png'}" alt="">`).join('');
          const connector = idx > 0
            ? `<div class="skill-node-connector ${status.level > 0 || status.state === 'AVAILABLE' ? 'is-active' : ''}"></div>`
            : '';
          return `${connector}
            <button class="skill-node-btn state-${status.state} ${state.selectedSkillId === sid ? 'is-selected' : ''}" data-tree-skill="${sid}" type="button">
              <span class="skill-node-frame">
                <img class="node-bg" src="${frameSpriteForState(status.state)}" alt="">
                <img class="node-icon" src="${sk.icon}" alt="">
              </span>
              <span class="skill-node-meta">
                <span class="skill-node-title">${window.appApi.escapeHtml(sk.name)}</span>
                <span class="skill-node-stars">${stars} <small>(${sk.animationProfile})</small></span>
                <span class="skill-state-pill st-${status.state}">${stateLabel(status.state)}</span>
              </span>
            </button>`;
        }).join('');

        return `<div class="skill-branch-col">
          <h3 class="skill-branch-title"><span>${window.appApi.escapeHtml(branch.label)}</span><small>SP: ${prog.skillPoints}</small></h3>
          <div class="skill-node-list">${nodesHtml}</div>
        </div>`;
      }).join('');

      container.querySelectorAll('[data-tree-skill]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.selectedSkillId = btn.dataset.treeSkill;
          renderSkillTreeTab();
        });
      });
    }

    renderSkillInspector(prog);
  }

  function renderSkillInspector(prog) {
    const el = document.getElementById('skillInspector');
    if (!el) return;
    const sk = reg()?.SKILL_MAP[state.selectedSkillId];
    if (!sk) { el.innerHTML = ''; return; }
    const status = store().getSkillStatus(sk.id, state.treeHero, prog);
    const levelsHtml = [1, 2, 3].map((lv) => `
      <div class="evo-step ${status.level === lv ? 'is-active' : ''}">
        <strong>Level ${lv}${status.level === lv ? ' (Hiện tại)' : ''}</strong>
        <div>${window.appApi.escapeHtml(sk.levels?.[lv]?.summary || sk.desc)}</div>
      </div>`).join('');

    const canLearnOrUp = status.canLearn || status.canUpgrade;
    const actionLabel = status.level === 0 ? 'Học kỹ năng (1 SP)' : (status.level < 3 ? `Nâng lên Lv ${status.level + 1} (1 SP)` : 'Đã tối đa Lv 3');
    const heroUnlocked = store().isHeroUnlocked(state.treeHero, prog);

    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:10px">
          <img src="${sk.icon}" alt="" style="width:40px;height:40px;image-rendering:pixelated;border:2px solid #3c2a1a;background:#1e130c">
          <div>
            <strong style="font-size:1.05rem">${window.appApi.escapeHtml(sk.name)} · Tier ${sk.tier} (${sk.rarity})</strong>
            <div class="small-muted">Profile: <strong>${sk.animationProfile}</strong> · Branch: ${window.appApi.escapeHtml(sk.branch)} · ${sk.manaCost} MP · CD ${sk.cooldown}T</div>
          </div>
        </div>
        <div class="account-actions">
          <button class="pixel-chip-btn" id="inspectTestAnimBtn" type="button"><i class="bi bi-play-fill"></i> Thử hoạt ảnh</button>
          <button class="pixel-btn pixel-btn--primary" id="inspectUpgradeBtn" type="button" ${canLearnOrUp ? '' : 'disabled'}>${actionLabel}</button>
          ${status.level >= 1 && heroUnlocked ? `<button class="pixel-btn pixel-btn--wood" id="inspectEquipBtn" type="button">${status.equipped ? 'Gỡ khỏi Loadout' : 'Trang bị vào Loadout'}</button>` : ''}
        </div>
      </div>
      <div class="small-muted">${window.appApi.escapeHtml(status.reason)}</div>
      <div class="evolution-steps">${levelsHtml}</div>`;

    document.getElementById('inspectUpgradeBtn')?.addEventListener('click', async () => {
      if (window.appApi.isBackendConnected?.()) {
        try {
          const snap = status.level === 0
            ? await window.appApi.learnProgressionSkill({ heroCode: state.treeHero, skillCode: sk.id })
            : await window.appApi.upgradeProgressionSkill({ heroCode: state.treeHero, skillCode: sk.id });
          store()?.hydrateFromServerSnapshot(snap, liveMastery);
          const nextLv = snap?.skillLevels?.[sk.id] || (status.level + 1);
          showStatus(`Đã nâng ${sk.name} lên Level ${nextLv} trong SQL Server!`, 'success');
        } catch (err) {
          showStatus(err.message, 'warning');
        }
      } else {
        const res = store().learnOrUpgradeSkill(sk.id, state.treeHero);
        showStatus(res.ok ? `Đã nâng ${sk.name} lên Level ${res.newLevel}!` : res.reason, res.ok ? 'success' : 'warning');
      }
      renderSkillTreeTab();
      renderProfile();
    });
    document.getElementById('inspectEquipBtn')?.addEventListener('click', async () => {
      const prevLoadout = [...(store()?.loadState()?.loadouts?.[state.treeHero] || [])];
      const res = store().toggleSkillInLoadout(state.treeHero, sk.id);
      if (res.ok && window.appApi.isBackendConnected?.()) {
        try {
          await saveServerHeroLoadout(state.treeHero, false);
          showStatus(`Đã lưu Loadout ${reg().getHero(state.treeHero).shortName} lên SQL Server.`, 'success');
        } catch (err) {
          store().setHeroLoadout(state.treeHero, prevLoadout);
          showStatus(`Không thể lưu Loadout lên SQL Server: ${err.message}`, 'danger');
        }
      } else {
        showStatus(res.ok ? `Đã cập nhật Loadout cho ${reg().getHero(state.treeHero).shortName}.` : res.reason, res.ok ? 'success' : 'warning');
      }
      renderSkillTreeTab();
    });
    document.getElementById('inspectTestAnimBtn')?.addEventListener('click', () => {
      state.lastDummyHeroId = state.treeHero;
      state.lastDummySkillId = sk.id;
      switchTab('spellbook');
      setTimeout(() => runDummySkill(sk.id, state.treeHero), 180);
    });
  }

  let phaserLoadPromise = null;
  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.async = false;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Không tải được script: ${src}`));
      document.body.appendChild(script);
    });
  }

  function ensureDummyPhaserLoaded() {
    if (window.RaidPhaserBridge) return Promise.resolve();
    if (phaserLoadPromise) return phaserLoadPromise;
    const scripts = [
      '/ui/assets/vendor/phaser.min.js',
      '/ui/assets/js/phaser/boot-scene.js',
      '/ui/assets/js/phaser/battle-scene.js',
      '/ui/assets/js/phaser/ui-scene.js',
      '/ui/assets/js/phaser/raid-phaser-main.js',
      '/ui/assets/js/raid-phaser-embed.js'
    ];
    phaserLoadPromise = (async () => {
      for (const src of scripts) {
        await loadScriptOnce(src);
      }
    })();
    return phaserLoadPromise;
  }

  async function ensureDummyMounted(heroId = state.lastDummyHeroId) {
    const mount = document.getElementById('trainingStageMount');
    if (!mount) return null;
    if (!window.RaidPhaserBridge) {
      mount.innerHTML = '<div class="small-muted" style="padding:18px;text-align:center;color:#eeddc5;">Đang nạp engine Sa bàn Hình Nộm...</div>';
      try {
        await ensureDummyPhaserLoaded();
      } catch (err) {
        mount.innerHTML = `<div class="small-muted" style="padding:18px;text-align:center;color:#fecaca;">${window.appApi.escapeHtml(err.message)}</div>`;
        return null;
      }
    }
    if (!window.RaidPhaserBridge) return null;
    if (!state.dummyRenderer) {
      mount.innerHTML = '';
      state.dummyRenderer = await window.RaidPhaserBridge.mount(mount, {
        unitCode: heroId || 'warrior',
        bossTheme: 'crabby',
        biome: 'dusk',
        heroMode: 'idle',
        bossMode: 'idle'
      });
    } else if (state.dummyRenderer.setState) {
      state.dummyRenderer.setState({ unitCode: heroId || 'warrior', bossTheme: 'crabby', heroMode: 'idle', bossMode: 'idle' });
    }
    return state.dummyRenderer;
  }

  async function runDummySkill(skillId, heroIdOverride) {
    const prog = store()?.loadState();
    const sk = reg()?.getSkill(skillId, Math.max(1, Number(prog?.skillLevels?.[skillId] || 1)));
    if (!sk) return;
    const heroId = heroIdOverride || (sk.allowedHeroes.includes(state.lastDummyHeroId) ? state.lastDummyHeroId : sk.allowedHeroes[0]) || 'warrior';
    state.lastDummyHeroId = heroId;
    state.lastDummySkillId = skillId;

    const lbl = document.getElementById('trainingHeroLabel');
    if (lbl) lbl.textContent = `Sa bàn Hình Nộm: ${reg().getHero(heroId).shortName} -> ${sk.name} [${sk.animationProfile}]`;

    const renderer = await ensureDummyMounted(heroId);
    if (renderer && renderer.setState) {
      renderer.setState({
        unitCode: heroId,
        bossTheme: 'crabby',
        playSkill: true,
        skillMeta: sk,
        damage: Number(sk.previewDmg || 18),
        isTopicWord: sk.tier >= 3
      });
    }
  }

  function renderSpellbookTab() {
    const filterEl = document.getElementById('spellbookFilterBar');
    if (filterEl) {
      const heroOpts = ['ALL', 'warrior', 'archer', 'lancer', 'arcane_mage'];
      filterEl.innerHTML = heroOpts.map((h) => `
        <button class="pixel-chip-btn ${state.spellFilterHero === h ? 'is-active' : ''}" data-sb-hero="${h}" type="button">${h === 'ALL' ? 'Tất cả (27)' : reg().getHero(h).shortName}</button>
      `).join('');
      filterEl.querySelectorAll('[data-sb-hero]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.spellFilterHero = btn.dataset.sbHero;
          renderSpellbookTab();
        });
      });
    }

    const prog = store()?.loadState();
    const list = (reg()?.SKILLS || []).filter((s) => state.spellFilterHero === 'ALL' || s.allowedHeroes.includes(state.spellFilterHero));
    const grid = document.getElementById('spellbookGrid');
    if (grid) {
      grid.innerHTML = list.map((sk) => {
        const lv = Number(prog?.skillLevels?.[sk.id] || 0);
        return `<div class="spell-card">
          <div>
            <div class="spell-card-head">
              <img src="${sk.icon}" alt="">
              <div>
                <strong>${window.appApi.escapeHtml(sk.name)}</strong>
                <div class="small-muted">${window.appApi.escapeHtml(sk.branch)} · Tier ${sk.tier}</div>
              </div>
            </div>
            <div class="spell-card-tags" style="margin:6px 0">
              <span class="spell-tag">${sk.animationProfile}</span>
              <span class="spell-tag">${sk.manaCost} MP</span>
              <span class="spell-tag">${lv > 0 ? `Lv ${lv}` : 'Chưa học'}</span>
            </div>
            <div style="font-size:.78rem">${window.appApi.escapeHtml(sk.desc)}</div>
          </div>
          <button class="pixel-chip-btn" data-dummy-cast="${sk.id}" type="button"><i class="bi bi-play-fill"></i> Thử trên Hình Nộm</button>
        </div>`;
      }).join('');

      grid.querySelectorAll('[data-dummy-cast]').forEach((btn) => {
        btn.addEventListener('click', () => runDummySkill(btn.dataset.dummyCast));
      });
    }
    ensureDummyMounted(state.lastDummyHeroId);
  }

  function renderLoadoutTab() {
    const prog = store()?.loadState();
    renderHeroSelectorChips('loadoutHeroSelector', state.loadoutHero, (hid) => {
      state.loadoutHero = hid;
      renderLoadoutTab();
    });

    const hero = reg()?.getHero(state.loadoutHero);
    const currentIds = prog.loadouts?.[state.loadoutHero] || [];
    const activeIds = currentIds.filter((id) => !reg().SKILL_MAP[id]?.isUltimate).slice(0, 4);
    const ultId = currentIds.find((id) => reg().SKILL_MAP[id]?.isUltimate) || null;

    const slotsEl = document.getElementById('loadoutSlotsPanel');
    if (slotsEl) {
      const slotBoxes = [0, 1, 2, 3].map((i) => {
        const sid = activeIds[i];
        const sk = sid ? reg().getSkill(sid, prog.skillLevels?.[sid] || 1) : null;
        return `<div class="loadout-slot ${sk ? 'is-filled' : ''}">
          <small>Active Slot ${i + 1}</small>
          ${sk ? `<img src="${sk.icon}" alt=""><strong>${window.appApi.escapeHtml(sk.name)}</strong><small>Lv${sk.level} · ${sk.manaCost} MP</small><button class="pixel-chip-btn" data-unequip="${sk.id}" type="button">Gỡ</button>` : '<span class="small-muted">Trống</span>'}
        </div>`;
      });
      const ultSk = ultId ? reg().getSkill(ultId, prog.skillLevels?.[ultId] || 1) : null;
      slotBoxes.push(`<div class="loadout-slot is-ult ${ultSk ? 'is-filled' : ''}">
        <small>Ultimate Slot (Max 1)</small>
        ${ultSk ? `<img src="${ultSk.icon}" alt=""><strong>${window.appApi.escapeHtml(ultSk.name)}</strong><small>Lv${ultSk.level} · ${ultSk.manaCost} MP</small><button class="pixel-chip-btn" data-unequip="${ultSk.id}" type="button">Gỡ</button>` : '<span class="small-muted">Chưa trang bị</span>'}
      </div>`);
      slotsEl.innerHTML = slotBoxes.join('');

      slotsEl.querySelectorAll('[data-unequip]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const prevLoadout = [...(store()?.loadState()?.loadouts?.[state.loadoutHero] || [])];
          const res = store().toggleSkillInLoadout(state.loadoutHero, btn.dataset.unequip);
          if (res.ok && window.appApi.isBackendConnected?.()) {
            try {
              await saveServerHeroLoadout(state.loadoutHero, false);
              showStatus('Đã gỡ kỹ năng và đồng bộ Loadout lên SQL Server.', 'success');
            } catch (err) {
              store().setHeroLoadout(state.loadoutHero, prevLoadout);
              showStatus(`Không thể đồng bộ SQL Server (đã hoàn tác): ${err.message}`, 'danger');
            }
          } else {
            showStatus(res.ok ? 'Đã gỡ kỹ năng khỏi Loadout.' : res.reason, res.ok ? 'success' : 'warning');
          }
          renderLoadoutTab();
        });
      });
    }

    const poolEl = document.getElementById('loadoutPoolGrid');
    if (poolEl && hero) {
      const classSkills = reg().getSkillsForHero(hero.heroId);
      poolEl.innerHTML = classSkills.map((sk) => {
        const lv = Number(prog.skillLevels?.[sk.id] || 0);
        const equipped = currentIds.includes(sk.id);
        return `<div class="spell-card">
          <div>
            <div class="spell-card-head">
              <img src="${sk.icon}" alt="">
              <div>
                <strong>${window.appApi.escapeHtml(sk.name)}</strong>
                <div class="small-muted">${sk.isUltimate ? 'ULTIMATE' : 'Active'} · ${lv > 0 ? `Đã học Lv${lv}` : 'Chưa mở khóa'}</div>
              </div>
            </div>
            <div style="font-size:.76rem;margin-top:6px">${window.appApi.escapeHtml(sk.desc)}</div>
          </div>
          <button class="pixel-chip-btn ${equipped ? 'is-active' : ''}" data-toggle-loadout="${sk.id}" type="button" ${lv < 1 ? 'disabled' : ''}>${equipped ? 'Đang trang bị (Gỡ)' : (lv < 1 ? 'Chưa học' : 'Trang bị')}</button>
        </div>`;
      }).join('');

      poolEl.querySelectorAll('[data-toggle-loadout]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const prevLoadout = [...(store()?.loadState()?.loadouts?.[state.loadoutHero] || [])];
          const res = store().toggleSkillInLoadout(state.loadoutHero, btn.dataset.toggleLoadout);
          if (res.ok && window.appApi.isBackendConnected?.()) {
            try {
              await saveServerHeroLoadout(state.loadoutHero, false);
              showStatus('Đã cập nhật và đồng bộ Loadout lên SQL Server.', 'success');
            } catch (err) {
              store().setHeroLoadout(state.loadoutHero, prevLoadout);
              showStatus(`Không thể đồng bộ SQL Server (đã hoàn tác): ${err.message}`, 'danger');
            }
          } else {
            showStatus(res.ok ? 'Đã cập nhật Loadout xuất trận.' : res.reason, res.ok ? 'success' : 'warning');
          }
          renderLoadoutTab();
        });
      });
    }
  }

  function renderChaptersTab() {
    const prog = store()?.loadState();
    const grid = document.getElementById('chapterMapGrid');
    if (!grid) return;
    grid.innerHTML = (reg()?.CHAPTER_STAGES || []).map((st) => {
      const stProg = prog.chapterProgress?.[st.stageId] || { status: st.stageId === 1 ? 'AVAILABLE' : 'LOCKED', clears: 0, bestScore: 0, stars: 0 };
      const locked = stProg.status === 'LOCKED';
      const bossCfg = window.RaidPhaserConfig?.bosses?.[st.bossTheme];
      return `<div class="chapter-card ${locked ? 'is-locked' : ''} ${stProg.status === 'MASTERED' ? 'is-mastered' : ''}">
        <div class="chapter-head">
          <img src="${bossCfg?.portrait || '/ui/assets/ui/avatars/portrait-boss-crabby.png'}" alt="${window.appApi.escapeHtml(st.bossTheme)}">
          <div>
            <span class="chapter-status-badge st-${stProg.status}">${stProg.status}</span>
            <strong style="display:block;margin-top:3px">Stage ${st.stageId}: ${window.appApi.escapeHtml(st.title)}</strong>
            <div class="small-muted">${window.appApi.escapeHtml(st.subtitle)} · Topic: ${st.topicBias}</div>
          </div>
        </div>
        <div style="font-size:.82rem">${window.appApi.escapeHtml(st.lore)}</div>
        <div class="small-muted"><strong>Thưởng:</strong> +${st.rewards.skillPoints} SP${st.rewards.heroUnlock ? `, Hero ${reg().getHero(st.rewards.heroUnlock).shortName}` : ''}${st.rewards.skillUnlock ? `, Skill ${reg().SKILL_MAP[st.rewards.skillUnlock]?.name}` : ''}</div>
        <div class="small-muted">Đã vượt: <strong>${stProg.clears}</strong> · Best Score: <strong>${stProg.bestScore}</strong></div>
        <div class="hero-card-actions">
          ${locked
            ? `<span class="chapter-locked-btn" aria-disabled="true"><i class="bi bi-lock-fill"></i> Chưa mở khóa</span> <a class="pixel-btn pixel-btn--ghost" href="/app/minigame?stageId=${st.stageId}&mode=practice"><i class="bi bi-cup-hot"></i> Luyện tập</a>`
            : `<a class="pixel-btn pixel-btn--primary" href="/app/minigame?stageId=${st.stageId}"><i class="bi bi-swords"></i> Vào Đấu Boss</a>`}
        </div>
      </div>`;
    }).join('');
  }

  function buildRecallQuizOptions(entry, journal) {
    const targetWord = String(entry?.word || '').trim().toUpperCase();
    const distractorPool = [
      ...(journal || []).map((j) => String(j.word || '').trim().toUpperCase()),
      'LEARN', 'QUEST', 'CACHE', 'QUERY', 'STACK', 'SHIELD', 'LIGHT', 'SWORD', 'BLADE', 'MAGE'
    ].filter((w) => w && w !== targetWord);
    const uniqueDist = Array.from(new Set(distractorPool)).slice(0, 6);
    const picks = [targetWord, ...uniqueDist.slice(0, 2)];
    // Deterministic order so UI doesn't jump randomly while keeping recall honest
    return picks.sort();
  }

  function formatMasteryStateBadge(item) {
    const st = String(item?.masteryState || '').toUpperCase();
    if (st === 'MASTERED') return '<span class="skill-state-pill st-MAX_LEVEL">THÀNH THẠO ★</span>';
    if (Number(item?.timesAnsweredCorrect || 0) > 0 || st === 'FAMILIAR' || st === 'REVIEWED_CORRECT') {
      return '<span class="skill-state-pill st-LEARNED">ĐÃ ÔN ĐÚNG ✔</span>';
    }
    return '<span class="skill-state-pill st-AVAILABLE">ĐÃ GẶP (CHƯA ÔN)</span>';
  }

  function renderMasteryTab() {
    const prog = store()?.loadState();
    const isConnected = Boolean(window.appApi.isBackendConnected?.());
    const journalKey = window.appApi?.getScopedStorageKey ? window.appApi.getScopedStorageKey('glp.wordJournal') : 'glp.wordJournal';
    let journal = [];
    try { journal = JSON.parse(localStorage.getItem(journalKey) || '[]'); } catch (_) {}
    const stats = prog?.learningStats || {};
    const uniqueReviewed = Array.isArray(stats.uniqueReviewedWords) ? stats.uniqueReviewedWords : [];
    const container = document.getElementById('wordMasteryContent');
    if (!container) return;

    // In SQL Server Mode, render authoritative liveMastery + SRS Due Queue instead of relying only on localStorage!
    if (isConnected) {
      const dueList = Array.isArray(liveDueMastery) ? liveDueMastery : [];
      const dueIds = new Set(dueList.map((d) => Number(d.wordId)));
      const serverItems = Array.isArray(liveMastery?.items) ? liveMastery.items : [];
      const combined = [...dueList, ...serverItems.filter((it) => !dueIds.has(Number(it.wordId)))];
      const reviewedCount = Number(liveMastery?.uniqueReviewedCount ?? uniqueReviewed.length ?? 0);
      const masteredCount = Number(liveMastery?.masteredCount ?? 0);
      const topicCount = Number(liveMastery?.topicWordsSolved ?? stats.topicWordsSolved ?? 0);

      container.innerHTML = `
        <div class="mastery-stats-grid">
          <div class="mastery-stat-box"><strong>${dueList.length}</strong><span>Đến hạn ôn (SRS)</span></div>
          <div class="mastery-stat-box"><strong>${reviewedCount}</strong><span>Đã ôn đúng (SQL)</span></div>
          <div class="mastery-stat-box"><strong>${masteredCount}</strong><span>Thành thạo ★</span></div>
          <div class="mastery-stat-box"><strong>${topicCount}</strong><span>Từ đúng Topic</span></div>
        </div>
        <div id="masteryRecallBox" class="mastery-quiz-card" aria-live="polite" hidden></div>
        <div class="mastery-list">
          ${combined.length ? combined.slice(0, 20).map((it) => {
            const isDue = dueIds.has(Number(it.wordId));
            const word = String(it.wordText || '').trim();
            const meaning = it.meaningVi || it.meaningEn || 'Từ vựng tiếng Anh';
            const streak = Number(it.recallStreak || 0);
            const intervalDays = Number(it.intervalDays || 0);
            return `
            <div class="mastery-row" data-mastery-word-id="${it.wordId}">
              <div>
                <strong>${window.appApi.escapeHtml(word)}</strong>
                ${isDue ? '<span class="skill-state-pill st-UPGRADE_AVAILABLE">ĐẾN HẠN ÔN</span>' : ''}
                ${formatMasteryStateBadge(it)}
                <div class="small-muted" style="margin-top:3px">
                  ${window.appApi.escapeHtml(meaning)}${streak > 0 ? ` · Chuỗi nhớ: ${streak}${intervalDays > 0 ? ` · Lịch ôn: ${intervalDays} ngày` : ''}` : ''}
                </div>
              </div>
              <div class="mastery-word-actions">
                <button class="pixel-chip-btn" data-tts-word="${window.appApi.escapeHtml(word)}" type="button"><i class="bi bi-volume-up-fill"></i> Nghe</button>
                <button class="pixel-chip-btn" data-sql-recall-id="${it.wordId}" type="button"><i class="bi bi-patch-check-fill"></i> Kiểm tra nhớ từ</button>
              </div>
            </div>`;
          }).join('') : '<div class="mastery-row">Chưa có từ vựng nào trên SQL Server. Hãy hoàn thành một trận Đấu Boss hoặc vào Kho Volcard để kiểm tra ghi nhớ!</div>'}
        </div>`;

      container.querySelectorAll('[data-tts-word]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const w = btn.dataset.ttsWord;
          if (window.speechSynthesis && w) {
            window.speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(w);
            u.lang = 'en-US';
            window.speechSynthesis.speak(u);
          }
          showStatus(`Đã phát âm từ "${w}". Hãy dùng "Kiểm tra nhớ từ" (Recall) để tăng độ thành thạo trên SQL Server.`, 'success');
        });
      });

      container.querySelectorAll('[data-sql-recall-id]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const wordId = Number(btn.dataset.sqlRecallId || 0);
          const quizBox = document.getElementById('masteryRecallBox');
          if (!wordId || !quizBox || !window.appApi.createMasteryChallenge) return;
          btn.disabled = true;
          try {
            const ch = await window.appApi.createMasteryChallenge(wordId);
            const listEl = container.querySelector('.mastery-list');
            if (listEl) listEl.classList.add('is-recall-masked');
            quizBox.hidden = false;
            quizBox.innerHTML = `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                <strong><i class="bi bi-patch-question-fill"></i> Thử thách Recall (SQL · SRS):</strong>
                <button type="button" class="pixel-chip-btn" data-cancel-recall>Đóng</button>
              </div>
              <div>Chọn đúng từ tiếng Anh có nghĩa: <em>"${window.appApi.escapeHtml(ch.promptMeaning || '')}"</em></div>
              <div class="mastery-quiz-choices">
                ${(ch.options || []).map((opt) => `<button class="pixel-chip-btn mastery-choice-btn" data-recall-choice="${window.appApi.escapeHtml(opt)}" type="button">${window.appApi.escapeHtml(opt)}</button>`).join('')}
              </div>`;
            quizBox.querySelector('[data-cancel-recall]')?.addEventListener('click', () => {
              quizBox.hidden = true;
              quizBox.innerHTML = '';
              listEl?.classList.remove('is-recall-masked');
            });
            quizBox.querySelectorAll('[data-recall-choice]').forEach((choiceBtn) => {
              choiceBtn.addEventListener('click', async () => {
                quizBox.querySelectorAll('button').forEach((b) => { b.disabled = true; });
                try {
                  const res = await window.appApi.submitMasteryRecall({
                    challengeId: ch.challengeId,
                    wordId: ch.wordId,
                    selectedWord: choiceBtn.dataset.recallChoice
                  });
                  const [mRes, dRes, pRes] = await Promise.allSettled([
                    window.appApi.getMasterySummary(),
                    window.appApi.getDueMasteryWords(20),
                    window.appApi.getProgression()
                  ]);
                  if (mRes.status === 'fulfilled' && mRes.value) liveMastery = mRes.value;
                  if (dRes.status === 'fulfilled' && Array.isArray(dRes.value)) liveDueMastery = dRes.value;
                  if (pRes.status === 'fulfilled' && pRes.value) store()?.hydrateFromServerSnapshot(pRes.value, liveMastery);
                  showStatus(res.message || (res.correct ? 'Chính xác! Đã cập nhật lịch ôn SRS.' : 'Chưa đúng! Từ sẽ được ưu tiên ôn lại sớm.'), res.correct ? 'success' : 'warning');
                  renderMasteryTab();
                  renderProfile();
                } catch (err) {
                  listEl?.classList.remove('is-recall-masked');
                  showStatus(err.message || 'Không thể nộp kết quả Recall.', 'danger');
                  quizBox.hidden = true;
                }
              });
            });
          } catch (err) {
            showStatus(err.message || 'Không thể tạo thử thách Recall từ SQL Server.', 'danger');
          } finally {
            btn.disabled = false;
          }
        });
      });
      return;
    }

    container.innerHTML = `
      <div class="mastery-stats-grid">
        <div class="mastery-stat-box"><strong>${stats.validWordsSolved || 0}</strong><span>Từ hợp lệ</span></div>
        <div class="mastery-stat-box"><strong>${stats.topicWordsSolved || 0}</strong><span>Từ đúng Topic</span></div>
        <div class="mastery-stat-box"><strong>${stats.coreWordsSolved || 0}</strong><span>Core Words</span></div>
        <div class="mastery-stat-box"><strong>${uniqueReviewed.length}</strong><span>Từ đã ôn (Recall)</span></div>
        <div class="mastery-stat-box"><strong>${stats.pronunciationPlays || 0}</strong><span>Nghe phát âm</span></div>
      </div>
      <div id="masteryRecallBox" class="mastery-quiz-card" aria-live="polite" hidden></div>
      <div class="mastery-list">
        ${journal.length ? journal.slice(0, 12).map((w, idx) => {
          const upper = String(w.word || '').trim().toUpperCase();
          const mastered = uniqueReviewed.includes(upper);
          return `
          <div class="mastery-row">
            <div>
              <strong>${window.appApi.escapeHtml(w.word || '')}</strong>
              <span class="small-muted">(${window.appApi.escapeHtml(w.wordCategory || 'VALID')})</span>
              ${mastered ? '<span class="skill-state-pill st-LEARNED">ĐÃ ÔN ✔</span>' : '<span class="skill-state-pill st-AVAILABLE">ĐÃ GẶP</span>'}
              · ${window.appApi.escapeHtml(w.meaningText || 'Từ vựng tiếng Anh')}
            </div>
            <div class="mastery-word-actions">
              <button class="pixel-chip-btn" data-tts-word="${window.appApi.escapeHtml(w.word || '')}" type="button"><i class="bi bi-volume-up-fill"></i> Nghe phát âm</button>
              <button class="pixel-chip-btn" data-recall-idx="${idx}" type="button"><i class="bi bi-patch-check-fill"></i> Kiểm tra nhớ từ</button>
            </div>
          </div>`;
        }).join('') : '<div class="mastery-row">Chưa có từ vựng nào trong Nhật ký trận đấu. Hãy chơi một trận Đấu Boss để tích lũy từ mới!</div>'}
      </div>`;

    container.querySelectorAll('[data-tts-word]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = btn.dataset.ttsWord;
        if (window.speechSynthesis && w) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(w);
          u.lang = 'en-US';
          window.speechSynthesis.speak(u);
        }
        store()?.recordPronunciationPlay(w);
        showStatus(`Đã phát âm từ "${w}" (chỉ tính lượt nghe, cần Recall đúng để tăng mốc Word Mastery).`, 'success');
        renderMasteryTab();
      });
    });

    container.querySelectorAll('[data-recall-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.recallIdx || 0);
        const entry = journal[idx];
        const quizBox = document.getElementById('masteryRecallBox');
        if (!quizBox || !entry) return;
        const listEl = container.querySelector('.mastery-list');
        if (listEl) listEl.classList.add('is-recall-masked');
        const options = buildRecallQuizOptions(entry, journal);
        quizBox.hidden = false;
        quizBox.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <strong>Thử thách Recall (Demo):</strong>
            <button type="button" class="pixel-chip-btn" data-cancel-recall>Đóng</button>
          </div>
          <div>Chọn đúng từ tiếng Anh có nghĩa: <em>"${window.appApi.escapeHtml(entry.meaningText || 'Từ vựng đã gặp trong trận')}"</em></div>
          <div class="mastery-quiz-choices">
            ${options.map((opt) => `<button class="pixel-chip-btn mastery-choice-btn" data-recall-choice="${window.appApi.escapeHtml(opt)}" type="button">${window.appApi.escapeHtml(opt)}</button>`).join('')}
          </div>`;
        quizBox.querySelector('[data-cancel-recall]')?.addEventListener('click', () => {
          quizBox.hidden = true;
          quizBox.innerHTML = '';
          listEl?.classList.remove('is-recall-masked');
        });
        quizBox.querySelectorAll('[data-recall-choice]').forEach((choiceBtn) => {
          choiceBtn.addEventListener('click', () => {
            const chosen = String(choiceBtn.dataset.recallChoice || '').toUpperCase();
            const target = String(entry.word || '').trim().toUpperCase();
            const isCorrect = chosen === target;
            const res = store()?.recordWordRecallAttempt(target, isCorrect);
            if (isCorrect) {
              showStatus(
                res?.isNewUnique
                  ? `Chính xác "${target}"! Đã ghi nhận thêm 1 từ duy nhất vào Word Mastery (${res.uniqueCount} từ).`
                  : `Chính xác "${target}" (từ này đã nằm trong danh sách ôn tập duy nhất).`,
                'success'
              );
            } else {
              showStatus(`Chưa đúng ("${chosen}" ≠ nghĩa trên). Hãy nghe lại phát âm và thử lại!`, 'warning');
            }
            renderMasteryTab();
          });
        });
      });
    });
  }

  function switchTab(tabKey) {
    state.activeTab = tabKey;
    document.querySelectorAll('[data-hall-tab]').forEach((btn) => {
      const isAct = btn.dataset.hallTab === tabKey;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
    });
    document.querySelectorAll('.hall-pane').forEach((pane) => {
      pane.classList.toggle('is-active', pane.id === `hallPane-${tabKey}`);
    });
    if (tabKey === 'heroes') { renderHeroesTab(); renderAvatars(); }
    if (tabKey === 'tree') renderSkillTreeTab();
    if (tabKey === 'spellbook') renderSpellbookTab();
    if (tabKey === 'loadout') renderLoadoutTab();
    if (tabKey === 'chapters') renderChaptersTab();
    if (tabKey === 'mastery') renderMasteryTab();
  }

  async function save() {
    if (isSavingAccount) return;
    const prog = store()?.loadState();
    const isConnected = window.appApi.isBackendConnected?.();
    if (prog && !store().isHeroUnlocked(state.unitCode, prog)) {
      showStatus('Hero chưa được mở khóa; không thể lưu làm đơn vị xuất chiến.', 'warning');
      return;
    }
    const saveBtn = document.getElementById('saveLoadoutBtn');
    isSavingAccount = true;
    if (saveBtn) { saveBtn.disabled = true; saveBtn.classList.add('is-loading'); }
    const payload = {
      unitCode: state.unitCode,
      avatarCode: state.avatarCode,
      selectedUnitCode: state.unitCode,
      selectedAvatarKey: toDbAvatarKey(state.avatarCode)
    };
    const userId = window.appApi.getCurrentUserId();
    try {
      if (isConnected) {
        await saveServerHeroLoadout(state.unitCode, false);
        await window.appApi.saveAccountLoadout({ userId, ...payload });
        window.appApi.saveAccountPreferences(payload);
        store()?.selectHero(state.unitCode);
        showStatus('Đã lưu Hero, Loadout & Avatar lên SQL Server thành công!', 'success');
      } else {
        window.appApi.saveAccountPreferences(payload);
        store()?.selectHero(state.unitCode);
        showStatus('Đã lưu thiết lập nhân vật & loadout cục bộ (Demo Mode)!', 'success');
      }
      window.appApi.renderNavUser();
      renderProfile();
    } catch (err) {
      showStatus(`Không thể lưu thiết lập lên SQL Server: ${err.message}`, 'danger');
    } finally {
      isSavingAccount = false;
      if (saveBtn) { saveBtn.disabled = false; saveBtn.classList.remove('is-loading'); }
    }
  }

  let listenersBound = false;

  async function refreshAccountSession() {
    window.appApi.renderNavUser();
    liveProfile = null;
    liveMastery = null;
    liveDueMastery = [];

    let prog = store()?.loadState();
    const prefs = window.appApi.getAccountPreferences() || {};
    state.unitCode = prog && store().isHeroUnlocked(prog.selectedHero, prog)
      ? prog.selectedHero
      : window.appApi.normalizeUnitCode(prefs.unitCode || 'warrior');
    state.avatarCode = normalizeAvatarCode(prefs.avatarCode || 'avatar1');
    state.treeHero = state.unitCode;
    state.loadoutHero = state.unitCode;
    state.lastDummyHeroId = state.unitCode;

    const userId = window.appApi.getCurrentUserId();
    const isConnected = window.appApi.isBackendConnected?.();
    try {
      if (userId) {
        const reqs = [
          window.appApi.getAccountLoadout(userId),
          window.appApi.getAccountProfile(userId)
        ];
        if (isConnected) {
          reqs.push(
            window.appApi.getProgression(),
            window.appApi.getMasterySummary(),
            window.appApi.getDueMasteryWords ? window.appApi.getDueMasteryWords(20) : Promise.resolve([])
          );
        }
        const [loadoutRes, profileRes, progRes, masteryRes, dueRes] = await Promise.allSettled(reqs);
        if (masteryRes?.status === 'fulfilled' && masteryRes.value) {
          liveMastery = masteryRes.value;
        }
        if (dueRes?.status === 'fulfilled' && Array.isArray(dueRes.value)) {
          liveDueMastery = dueRes.value;
        }
        if (progRes?.status === 'fulfilled' && progRes.value && store()?.hydrateFromServerSnapshot) {
          prog = store().hydrateFromServerSnapshot(progRes.value, liveMastery);
          state.unitCode = prog.selectedHero || state.unitCode;
          state.treeHero = state.unitCode;
          state.loadoutHero = state.unitCode;
          state.lastDummyHeroId = state.unitCode;
        }
        if (loadoutRes?.status === 'fulfilled' && loadoutRes.value) {
          const norm = normalizeIncoming(loadoutRes.value);
          state.avatarCode = norm.avatarCode;
          if (!isConnected && (!prog || store().isHeroUnlocked(norm.unitCode, prog))) state.unitCode = norm.unitCode;
        }
        if (profileRes?.status === 'fulfilled' && profileRes.value) {
          liveProfile = profileRes.value;
          const auth = window.appApi.getAuth();
          if (auth) {
            auth.levelCurrent = liveProfile.levelCurrent;
            auth.xpTotal = liveProfile.xpTotal;
            auth.coins = liveProfile.coins;
            auth.streakDays = liveProfile.streakDays;
            window.appApi.saveAuth(auth);
            window.appApi.renderNavUser();
          }
        }
      }
    } catch (_) {}

    switchTab(state.activeTab || 'heroes');
    renderProfile();

    if (isConnected) {
      showStatus('Đã kết nối SQL Server (BACKEND_CONNECTED · JWT Authenticated).', 'success');
    } else if (!userId) {
      showStatus('Đang chạy chế độ Demo cục bộ trên trình duyệt (chưa đồng bộ SQL Server).', 'warning');
    }
  }

  function bindListenersOnce() {
    if (listenersBound) return;
    listenersBound = true;

    document.querySelectorAll('[data-hall-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.hallTab));
    });

    document.getElementById('saveLoadoutBtn')?.addEventListener('click', save);
    document.getElementById('resetLoadoutBtn')?.addEventListener('click', () => {
      state.unitCode = 'warrior';
      state.avatarCode = 'avatar1';
      store()?.selectHero('warrior');
      renderHeroesTab();
      renderAvatars();
      renderProfile();
    });
    document.getElementById('resetDemoProgBtn')?.addEventListener('click', () => {
      if (window.appApi.isBackendConnected?.()) {
        showStatus('Đang ở chế độ SQL Server: tiến trình thật được bảo toàn trên DB.', 'warning');
        return;
      }
      store()?.resetDemoProgression();
      state.unitCode = 'warrior';
      state.treeHero = 'warrior';
      state.loadoutHero = 'warrior';
      switchTab(state.activeTab);
      renderProfile();
      showStatus('Đã đặt lại Demo Progression về trạng thái khởi đầu.', 'warning');
    });
    document.getElementById('replayDummyBtn')?.addEventListener('click', () => {
      runDummySkill(state.lastDummySkillId, state.lastDummyHeroId);
    });
    const launchPaladinCutscene = () => {
      if (window.LexRaidCutsceneDirector) {
        window.LexRaidCutsceneDirector.play('warrior', {
          damage: 9999,
          bossName: 'Hình Nộm Sa Bàn',
          bossPortrait: '/ui/assets/ui/avatars/portrait-boss-crabby.png'
        });
      }
    };
    document.getElementById('playPaladinCutsceneDummyBtn')?.addEventListener('click', launchPaladinCutscene);
    document.getElementById('playPaladinHeroShowcaseBtn')?.addEventListener('click', launchPaladinCutscene);

    window.addEventListener('glp:auth-changed', async () => {
      const nowAuth = window.appApi.getAuth();
      if (!nowAuth || !window.appApi.isBackendConnected?.()) {
        liveProfile = null;
        liveMastery = null;
        liveDueMastery = [];
        state.unitCode = 'warrior';
        state.avatarCode = 'avatar1';
        state.treeHero = 'warrior';
        state.loadoutHero = 'warrior';
        renderProfile();
        switchTab(state.activeTab);
        showStatus('Đã đăng xuất. Đang hiển thị chế độ Demo cục bộ (không giữ dữ liệu tài khoản trước).', 'warning');
      } else {
        await refreshAccountSession();
      }
    });
  }

  async function init() {
    window.appApi.bindMobileNav();
    const tabParam = new URLSearchParams(window.location.search || '').get('tab');
    if (tabParam && ['heroes', 'tree', 'spellbook', 'loadout', 'chapters', 'mastery'].includes(tabParam)) {
      state.activeTab = tabParam;
    }
    bindListenersOnce();
    await refreshAccountSession();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
