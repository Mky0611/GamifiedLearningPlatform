/**
 * Phaser BattleScene State Machine, Lazy Asset Loader & 10-Profile Combat VFX Engine (P5)
 * Profiles: MELEE_SLASH, DASH_STRIKE, PROJECTILE, CHANNEL_BEAM, GROUND_CAST,
 *           SKY_STRIKE, SHIELD_CAST, SELF_HEAL, MULTI_HIT, ULTIMATE
 */
(function () {
  const STATES = {
    IDLE: 'IDLE',
    APPROACH: 'APPROACH',
    ATTACK: 'ATTACK',
    IMPACT: 'IMPACT',
    RECOVERY: 'RECOVERY',
    RETURN: 'RETURN',
    GUARD: 'GUARD',
    HURT: 'HURT',
    DEATH: 'DEATH',
    VICTORY: 'VICTORY'
  };

  function isQaEnvironment() {
    if (typeof window === 'undefined' || !window.location) return false;
    const host = String(window.location.hostname || '').toLowerCase();
    const isLoopback = host === '127.0.0.1' || host === 'localhost' || host === '::1';
    if (!isLoopback) return false;
    return new URLSearchParams(window.location.search || '').get('qa') === '1';
  }

  class BattleScene extends Phaser.Scene {
    constructor() {
      super('BattleScene');
      const initial = window.__RAID_INITIAL_STATE__ || {};
      window.__RAID_INITIAL_STATE__ = null;
      this.battleState = {
        unitCode: 'warrior',
        bossTheme: 'crabby',
        bossRarity: 'NORMAL',
        waveIndex: 1,
        heroMode: 'idle',
        bossMode: 'idle',
        biome: 'dusk',
        bossStatusAura: null,
        bossMechanicCode: null,
        bossMechanicState: null,
        bossMechanicEvent: null,
        errorText: '',
        ...initial
      };
      this.fsmState = STATES.IDLE;
      this.hero = null;
      this.boss = null;
      this.bgSprite = null;
      this.heroShadow = null;
      this.bossShadow = null;
      this.bossTimer = null;
      this.isBossDying = false;
      this.activeTimers = new Set();
      this.tempObjects = new Set();
      this.vfxPool = [];
      this.lastAnimCombo = 0;
      this._actionToken = 0;
      this._heroAnimHooks = [];
      this._pendingLoads = new Map();
      this._lastProfile = null;
      this._lastHeroMovedX = 0;
      this._lastImpactTier = null;
      this._lastShakeTriggered = false;
      this._onMotionChange = null;

      if (isQaEnvironment()) {
        this._qaStateFn = () => ({
          fsmState: this.fsmState,
          unitCode: this.battleState.unitCode,
          bossTheme: this.battleState.bossTheme,
          bossRarity: this.battleState.bossRarity || 'NORMAL',
          bossMechanicState: this.battleState.bossMechanicState || null,
          heroMode: this.battleState.heroMode,
          bossMode: this.battleState.bossMode,
          isBossDying: this.isBossDying,
          reducedMotion: this.isReducedMotion(),
          lastImpactTier: this._lastImpactTier,
          lastShakeTriggered: this._lastShakeTriggered,
          groundY: (window.RaidPhaserConfig && window.RaidPhaserConfig.groundY) || 302,
          heroX: this.hero ? Math.round(this.hero.x) : null,
          heroY: this.hero ? Math.round(this.hero.y) : null,
          heroScale: this.hero ? Number(this.hero.scaleX.toFixed(2)) : null,
          heroDisplayH: this.hero ? Math.round(this.hero.displayHeight) : null,
          bossX: this.boss ? Math.round(this.boss.x) : null,
          bossY: this.boss ? Math.round(this.boss.y) : null,
          bossScale: this.boss ? Number(this.boss.scaleX.toFixed(2)) : null,
          bossDisplayH: this.boss ? Math.round(this.boss.displayHeight) : null,
          activeVfxCount: this.vfxPool.filter((s) => s.visible).length,
          activeTempObjects: this.tempObjects.size,
          poolSize: this.vfxPool.length,
          pendingTimers: this.activeTimers.size,
          actionToken: this._actionToken,
          lastProfile: this._lastProfile,
          lastHeroMovedX: Math.round(this._lastHeroMovedX)
        });
        window.__LEX_RAID_SCENE_STATE__ = this._qaStateFn;
      }
    }

    isReducedMotion() {
      if (window.LexSeason && typeof window.LexSeason.isReducedMotion === 'function') {
        return Boolean(window.LexSeason.isReducedMotion());
      }
      if (document.documentElement?.dataset?.motion === 'reduced') return true;
      return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    }

    triggerCameraShake(durationMs, intensity) {
      if (this.isReducedMotion() || !this.cameras?.main) {
        this._lastShakeTriggered = false;
        return false;
      }
      this._lastShakeTriggered = true;
      this.cameras.main.shake(durationMs, intensity);
      return true;
    }

    triggerPresentationHitStop(durationMs) {
      if (this.isReducedMotion() || durationMs <= 0) return;
      const token = this._actionToken;
      if (this.hero?.anims?.isPlaying) this.hero.anims.pause();
      if (this.boss?.anims?.isPlaying) this.boss.anims.pause();
      this.addSafeTimer(durationMs, () => {
        if (token !== this._actionToken) return;
        if (this.hero?.anims?.isPaused) this.hero.anims.resume();
        if (this.boss?.anims?.isPaused) this.boss.anims.resume();
      });
    }

    resolveImpactTier(payload = {}) {
      const evt = String(payload?.bossMechanicEvent || '');
      if (evt === 'CARAPACE_RESISTED') return 'RESISTED';
      if (evt === 'CARAPACE_SHATTERED' || this._lastProfile === 'ULTIMATE') return 'LARGE';
      if (evt === 'CARAPACE_EXPOSED_HIT' || payload?.morphologyVerified || payload?.isTopicWord || payload?.skillMeta) {
        return 'MEDIUM';
      }
      return 'SMALL';
    }

    isBusy() {
      return this.isInLockedCombatState() || this.fsmState === STATES.GUARD || this.isBossDying;
    }

    clearHeroAnimListeners() {
      if (this.hero && this._heroAnimHooks.length) {
        for (const { event, fn } of this._heroAnimHooks) {
          this.hero.off(event, fn);
        }
      }
      this._heroAnimHooks = [];
    }

    onHeroAnimEvent(event, fn) {
      if (!this.hero) return;
      this.hero.on(event, fn);
      this._heroAnimHooks.push({ event, fn });
    }

    trackTempObject(obj) {
      if (obj) this.tempObjects.add(obj);
      return obj;
    }

    destroyTempObject(obj) {
      if (!obj) return;
      this.tempObjects.delete(obj);
      if (this.tweens) this.tweens.killTweensOf(obj);
      if (obj.destroy && obj.scene) obj.destroy();
    }

    cleanupTempObjects() {
      for (const obj of Array.from(this.tempObjects)) {
        if (this.tweens) this.tweens.killTweensOf(obj);
        if (obj && obj.destroy && obj.scene) obj.destroy();
      }
      this.tempObjects.clear();
    }

    create() {
      const cfg = window.RaidPhaserConfig;
      const groundY = cfg.groundY || 302;
      this.cameras.main.roundPixels = true;

      const initBgKey = this.textures.exists(`raid-bg-${this.battleState.biome}`) ? `raid-bg-${this.battleState.biome}` : cfg.backgroundKey;
      this.bgSprite = this.add.image(cfg.canvasWidth / 2, cfg.canvasHeight / 2, initBgKey)
        .setDisplaySize(cfg.canvasWidth, cfg.canvasHeight)
        .setAlpha(0.95);

      this.initChristmasAtmosphere();

      this.heroShadow = this.add.ellipse(cfg.heroX, groundY + 2, 96, 16, 0x000000, 0.25).setDepth(2);
      this.bossShadow = this.add.ellipse(cfg.bossX, groundY + 2, 108, 18, 0x000000, 0.28).setDepth(2);

      this.registerLoadedAnims();
      this.initVfxPool(16);
      this.spawnActors();

      // Silently warm-load remaining hero classes in background so class switching is instant
      this.time.delayedCall(450, () => {
        if (!this.scene || !this.scene.isActive()) return;
        const allUnits = Object.keys((window.RaidPhaserConfig && window.RaidPhaserConfig.heroes) || {});
        allUnits.forEach((u) => {
          if (u !== this.battleState.unitCode && !this.textures.exists(`hero-${u}-idle`)) {
            this.ensureHeroLoaded(u);
          }
        });
      });

      this.events.on('set-battle-state', this.setBattleState, this);
      this.events.on('play-attack-sequence', this.playAttackSequence, this);
      this.events.on('play-skill-sequence', this.playSkillSequence, this);
      this.events.on('play-dodge-sequence', this.playDodgeSequence, this);
      this.events.on('set-ascended-form', this.setAscendedForm, this);
      this.events.on('play-boss-turn-sequence', this.playBossTurnSequence, this);
      this.events.on('play-boss-death-sequence', this.playBossDeathSequence, this);
      this.events.on('play-boss-spawn-sequence', this.playBossSpawnSequence, this);
      this.events.on('show-hit-flash', this.showHitFlash, this);
      this.events.on('reset-actors', this.resetToIdleClean, this);
      this.events.on('preload-loadout-vfx', (animKeys) => this.ensureVfxLoaded(animKeys), this);

      this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanupScene, this);
      this.events.once(Phaser.Scenes.Events.DESTROY, this.cleanupScene, this);

      this._onVisibility = () => {
        if (document.hidden) this.settleActiveActionImmediately();
      };
      document.addEventListener('visibilitychange', this._onVisibility);

      this._onScaleResize = () => {
        this.cameras.main.roundPixels = true;
        const base = this.getBaseCoords();
        if (this.hero) {
          this.hero.y = base.heroY;
          if (!this.isInLockedCombatState() && this.fsmState !== STATES.GUARD) {
            this.hero.x = base.heroX;
          }
          if (this.heroShadow) this.heroShadow.setPosition(this.hero.x, base.heroY + 2);
        }
        if (this.boss && !this.isBossDying) {
          this.boss.y = base.bossY;
          if (!this.isInLockedCombatState()) this.boss.x = base.bossX;
          if (this.bossShadow) this.bossShadow.setPosition(this.boss.x, base.bossY + 2);
        }
      };
      this._onSeasonChange = () => this.syncChristmasAtmosphere();
      window.addEventListener('glp:seasonchange', this._onSeasonChange);
      this._onMotionChange = () => {
        if (this.isReducedMotion()) {
          this.settleActiveActionImmediately();
          this.drawChristmasSnow();
        }
      };
      window.addEventListener('glp:motionchange', this._onMotionChange);
      this.scale.on('resize', this._onScaleResize);
    }

    initChristmasAtmosphere() {
      const cfg = window.RaidPhaserConfig;
      const w = cfg.canvasWidth || 960;
      const h = cfg.canvasHeight || 360;
      const groundY = cfg.groundY || 302;

      this.xmasTintOverlay = this.add.rectangle(w / 2, h / 2, w, h, 0x0a1c36, 0.24).setDepth(1);

      const prop = this.add.graphics().setDepth(1);
      // Light snow crust along ground baseline behind combat shadows (non-interactive)
      prop.fillStyle(0xe6f2ff, 0.36);
      prop.fillRect(0, groundY - 2, w, 4);

      // Left corner mini pixel pine tree + lantern post (strictly x <= 84, clear of heroX=300)
      prop.fillStyle(0x144d2a, 0.92);
      prop.fillRect(30, groundY - 40, 20, 14);
      prop.fillStyle(0x1e6b3a, 0.92);
      prop.fillRect(24, groundY - 26, 32, 16);
      prop.fillStyle(0x6d4c35, 0.95);
      prop.fillRect(37, groundY - 10, 6, 10);
      prop.fillStyle(0xf6c344, 0.95);
      prop.fillRect(38, groundY - 46, 4, 6);
      prop.fillStyle(0xe03c44, 0.95);
      prop.fillRect(31, groundY - 20, 4, 4);
      prop.fillRect(46, groundY - 32, 4, 4);
      // Left glowing lantern post
      prop.fillStyle(0x1c120c, 0.92);
      prop.fillRect(72, groundY - 42, 4, 42);
      prop.fillRect(68, groundY - 44, 12, 4);
      prop.fillStyle(0xf6c344, 0.9);
      prop.fillRect(69, groundY - 38, 10, 10);

      // Right corner mini pixel pine tree + lantern post (strictly x >= w - 84, clear of bossX=660)
      prop.fillStyle(0x144d2a, 0.92);
      prop.fillRect(w - 50, groundY - 38, 20, 14);
      prop.fillStyle(0x1e6b3a, 0.92);
      prop.fillRect(w - 56, groundY - 24, 32, 14);
      prop.fillStyle(0x6d4c35, 0.95);
      prop.fillRect(w - 43, groundY - 10, 6, 10);
      prop.fillStyle(0xf6c344, 0.95);
      prop.fillRect(w - 42, groundY - 44, 4, 6);
      prop.fillStyle(0x8be0ff, 0.95);
      prop.fillRect(w - 49, groundY - 18, 4, 4);
      prop.fillStyle(0xe03c44, 0.95);
      prop.fillRect(w - 38, groundY - 30, 4, 4);
      prop.fillStyle(0x1c120c, 0.92);
      prop.fillRect(w - 76, groundY - 40, 4, 40);
      prop.fillRect(w - 80, groundY - 42, 12, 4);
      prop.fillStyle(0x8be0ff, 0.9);
      prop.fillRect(w - 79, groundY - 36, 10, 10);

      this.xmasPropGfx = prop;
      this.xmasSnowGfx = this.add.graphics().setDepth(85);
      this.bossCarapaceGfx = this.add.graphics().setDepth(7);
      this.xmasSnowAccMs = 0;
      this.xmasFlakes = [];
      for (let i = 0; i < 22; i++) {
        this.xmasFlakes.push({
          x: (i * 43.7) % w,
          y: (i * 29.3) % h,
          vy: 18 + (i % 4) * 7,
          vx: (i % 2 === 0 ? 1 : -1) * (4 + (i % 3) * 2),
          size: i % 3 === 0 ? 3 : 2,
          sparkle: i % 5 === 0
        });
      }
      this.syncChristmasAtmosphere();
    }

    syncChristmasAtmosphere() {
      const active = (document.documentElement.dataset.season || 'christmas') === 'christmas';
      if (this.xmasTintOverlay) this.xmasTintOverlay.setVisible(active);
      if (this.xmasPropGfx) this.xmasPropGfx.setVisible(active);
      if (this.xmasSnowGfx) {
        this.xmasSnowGfx.setVisible(active);
        if (!active) {
          this.xmasSnowGfx.clear();
        } else {
          this.drawChristmasSnow();
        }
      }
    }

    drawChristmasSnow() {
      if (!this.xmasSnowGfx || !this.xmasSnowGfx.visible || !this.xmasFlakes) return;
      this.xmasSnowGfx.clear();
      for (let i = 0; i < this.xmasFlakes.length; i++) {
        const f = this.xmasFlakes[i];
        this.xmasSnowGfx.fillStyle(f.sparkle ? 0x8be0ff : 0xf4f9ff, f.size >= 3 ? 0.78 : 0.56);
        this.xmasSnowGfx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
      }
    }

    update(time, delta) {
      if (!this.xmasSnowGfx || !this.xmasSnowGfx.visible || !this.xmasFlakes || document.hidden) return;
      if (this.isReducedMotion()) return;

      this.xmasSnowAccMs += delta || 16;
      if (this.xmasSnowAccMs < 33) return;
      const dtSec = Math.min(0.1, this.xmasSnowAccMs / 1000);
      this.xmasSnowAccMs = 0;

      const cfg = window.RaidPhaserConfig;
      const w = cfg.canvasWidth || 960;
      const h = cfg.canvasHeight || 360;
      for (let i = 0; i < this.xmasFlakes.length; i++) {
        const f = this.xmasFlakes[i];
        f.y += f.vy * dtSec;
        f.x += f.vx * dtSec;
        if (f.y > h) {
          f.y = -4;
          f.x = (f.x + 53) % w;
        }
        if (f.x < 0) f.x = w - 2;
        if (f.x > w) f.x = 0;
      }
      this.drawChristmasSnow();
    }

    cleanupScene() {
      this._actionToken += 1;
      this.clearAllTimers();
      this.stopBossTimer();
      this.clearHeroAnimListeners();
      this.cleanupTempObjects();
      if (this.hero) {
        this.tweens.killTweensOf(this.hero);
        if (this.hero.anims?.isPaused) this.hero.anims.resume();
      }
      if (this.boss) {
        this.tweens.killTweensOf(this.boss);
        if (this.boss.anims?.isPaused) this.boss.anims.resume();
      }
      if (this._onSeasonChange) {
        window.removeEventListener('glp:seasonchange', this._onSeasonChange);
        this._onSeasonChange = null;
      }
      if (this._onMotionChange) {
        window.removeEventListener('glp:motionchange', this._onMotionChange);
        this._onMotionChange = null;
      }
      if (this.xmasTintOverlay) {
        this.xmasTintOverlay.destroy();
        this.xmasTintOverlay = null;
      }
      if (this.xmasPropGfx) {
        this.xmasPropGfx.destroy();
        this.xmasPropGfx = null;
      }
      if (this.xmasSnowGfx) {
        this.xmasSnowGfx.destroy();
        this.xmasSnowGfx = null;
      }
      if (this.bossCarapaceGfx) {
        this.bossCarapaceGfx.destroy();
        this.bossCarapaceGfx = null;
      }
      this.xmasFlakes = [];
      if (this._onVisibility) {
        document.removeEventListener('visibilitychange', this._onVisibility);
        this._onVisibility = null;
      }
      if (this._onScaleResize && this.scale) {
        this.scale.off('resize', this._onScaleResize);
        this._onScaleResize = null;
      }
      this.vfxPool.forEach((s) => s.destroy());
      this.vfxPool = [];
      if (typeof window !== 'undefined' && this._qaStateFn && window.__LEX_RAID_SCENE_STATE__ === this._qaStateFn) {
        delete window.__LEX_RAID_SCENE_STATE__;
      }
      this._qaStateFn = null;
    }

    addSafeTimer(delay, callback) {
      const ev = this.time.delayedCall(delay, () => {
        this.activeTimers.delete(ev);
        if (this.scene && this.scene.isActive()) callback();
      });
      this.activeTimers.add(ev);
      return ev;
    }

    clearAllTimers() {
      for (const ev of this.activeTimers) {
        if (ev && ev.remove) ev.remove(false);
      }
      this.activeTimers.clear();
    }

    registerLoadedAnims() {
      const cfg = window.RaidPhaserConfig;
      Object.entries(cfg.heroes || {}).forEach(([unit, modes]) => {
        Object.entries(modes).forEach(([mode, meta]) => {
          if (!meta || typeof meta !== 'object' || !meta.url) return;
          const texKey = `hero-${unit}-${mode}`;
          const key = `anim-hero-${unit}-${mode}`;
          if (!this.textures.exists(texKey) || this.anims.exists(key)) return;
          this.anims.create({
            key,
            frames: this.anims.generateFrameNumbers(texKey, { start: 0, end: meta.frames - 1 }),
            frameRate: meta.rate,
            repeat: (mode === 'idle' || mode === 'run') ? -1 : 0
          });
        });
      });

      Object.entries(cfg.bosses || {}).forEach(([theme, modes]) => {
        Object.entries(modes).forEach(([mode, meta]) => {
          if (!meta || typeof meta !== 'object' || !meta.sheetUrl) return;
          const texKey = `boss-${theme}-${mode}-sheet`;
          const key = `anim-boss-${theme}-${mode}`;
          if (!this.textures.exists(texKey) || this.anims.exists(key)) return;
          this.anims.create({
            key,
            frames: this.anims.generateFrameNumbers(texKey, { start: 0, end: meta.frames - 1 }),
            frameRate: meta.rate || 8,
            repeat: (mode === 'hit' || mode === 'death') ? 0 : -1
          });
        });
      });

      if (cfg.vfx) {
        Object.entries(cfg.vfx).forEach(([texKey, meta]) => {
          if (!this.textures.exists(texKey)) return;
          Object.entries(meta.anims || {}).forEach(([animKey, range]) => {
            if (this.anims.exists(animKey)) return;
            this.anims.create({
              key: animKey,
              frames: this.anims.generateFrameNumbers(texKey, { start: range.start, end: range.end }),
              frameRate: range.rate || 14,
              repeat: 0
            });
          });
        });
      }
    }

    runLazyLoad(cacheKey, queueFn, onDone) {
      if (this._pendingLoads.has(cacheKey)) {
        this._pendingLoads.get(cacheKey).push(onDone);
        return;
      }
      this._pendingLoads.set(cacheKey, [onDone]);
      const queued = queueFn();
      const finishAll = () => {
        this.registerLoadedAnims();
        const cbs = this._pendingLoads.get(cacheKey) || [];
        this._pendingLoads.delete(cacheKey);
        cbs.forEach((cb) => { try { cb && cb(); } catch (_) {} });
      };
      if (!queued) {
        finishAll();
        return;
      }
      this.load.once('complete', finishAll);
      if (!this.load.isLoading()) this.load.start();
    }

    ensureHeroLoaded(unit, onDone) {
      const cfg = window.RaidPhaserConfig;
      const modes = cfg.heroes && cfg.heroes[unit];
      if (!modes || this.textures.exists(`hero-${unit}-idle`)) {
        if (onDone) onDone();
        return;
      }
      this.runLazyLoad(`hero:${unit}`, () => {
        let count = 0;
        Object.entries(modes).forEach(([mode, meta]) => {
          if (!meta || typeof meta !== 'object' || !meta.url) return;
          const texKey = `hero-${unit}-${mode}`;
          if (!this.textures.exists(texKey)) {
            this.load.spritesheet(texKey, meta.url, {
              frameWidth: Number(modes.frameWidth || cfg.heroFrameWidth || 192),
              frameHeight: Number(modes.frameHeight || cfg.heroFrameHeight || 192)
            });
            count++;
          }
        });
        return count > 0;
      }, onDone);
    }

    ensureBossLoaded(theme, onDone) {
      const cfg = window.RaidPhaserConfig;
      const modes = cfg.bosses && cfg.bosses[theme];
      if (!modes) { if (onDone) onDone(); return; }
      const alreadyLoaded = modes.isSheet
        ? this.textures.exists(`boss-${theme}-idle-sheet`)
        : this.textures.exists(`boss-${theme}-idle-0`);
      if (alreadyLoaded) {
        if (onDone) onDone();
        return;
      }
      this.runLazyLoad(`boss:${theme}`, () => {
        let count = 0;
        Object.entries(modes).forEach(([mode, meta]) => {
          if (!meta || typeof meta !== 'object') return;
          if (meta.sheetUrl) {
            const key = `boss-${theme}-${mode}-sheet`;
            if (!this.textures.exists(key)) {
              this.load.spritesheet(key, meta.sheetUrl, {
                frameWidth: Number(meta.fw || 32),
                frameHeight: Number(meta.fh || 32)
              });
              count++;
            }
          } else if (Array.isArray(meta.frames)) {
            meta.frames.forEach((src, idx) => {
              const key = `boss-${theme}-${mode}-${idx}`;
              if (!this.textures.exists(key)) {
                this.load.image(key, src);
                count++;
              }
            });
          }
        });
        return count > 0;
      }, onDone);
    }

    ensureBiomeLoaded(biome, onDone) {
      const cfg = window.RaidPhaserConfig;
      const url = cfg.biomeStages && cfg.biomeStages[biome];
      const texKey = `raid-bg-${biome}`;
      if (!url || this.textures.exists(texKey)) {
        if (onDone) onDone();
        return;
      }
      this.runLazyLoad(`biome:${biome}`, () => {
        this.load.image(texKey, url);
        return true;
      }, onDone);
    }

    ensureVfxLoaded(animKeys = [], onDone) {
      const cfg = window.RaidPhaserConfig;
      const list = Array.isArray(animKeys) ? animKeys.filter(Boolean) : [animKeys].filter(Boolean);
      const missingTextures = [];
      for (const aKey of list) {
        const texKey = this.resolveVfxTexture(aKey);
        if (texKey && !this.textures.exists(texKey) && !missingTextures.includes(texKey)) {
          missingTextures.push(texKey);
        }
      }
      if (missingTextures.length === 0) {
        if (onDone) onDone();
        return;
      }
      this.runLazyLoad(`vfx:${missingTextures.join(',')}`, () => {
        let count = 0;
        missingTextures.forEach((texKey) => {
          const meta = cfg.vfx[texKey];
          if (meta && !this.textures.exists(texKey)) {
            this.load.spritesheet(texKey, meta.url, {
              frameWidth: Number(meta.fw || 64),
              frameHeight: Number(meta.fh || 64)
            });
            count++;
          }
        });
        return count > 0;
      }, onDone);
    }

    initVfxPool(size) {
      for (let i = 0; i < size; i++) {
        const sp = this.add.sprite(0, 0, 'vfx-slash').setDepth(15).setVisible(false).setActive(false);
        sp.on('animationcomplete', () => {
          sp.setVisible(false).setActive(false);
        });
        this.vfxPool.push(sp);
      }
    }

    resolveVfxTexture(animKey) {
      const cfg = window.RaidPhaserConfig;
      if (!cfg.vfx || !animKey) return null;
      for (const [texKey, meta] of Object.entries(cfg.vfx)) {
        if (meta.anims && meta.anims[animKey]) return texKey;
      }
      return null;
    }

    spawnPooledVfx(animKey, x, y, scale = 2.0, flipX = false, extraOpts = {}) {
      if (!animKey || !this.anims.exists(animKey)) return null;
      const reduced = this.isReducedMotion();
      if (reduced && !extraOpts.allowReduced) return null;
      let sp = this.vfxPool.find((item) => !item.active);
      if (!sp) {
        sp = this.vfxPool[0];
        sp.stop();
      }
      const texKey = this.resolveVfxTexture(animKey);
      if (!texKey || !this.textures.exists(texKey)) return null;
      sp.setTexture(texKey);
      sp.setPosition(Math.round(x), Math.round(y));
      sp.setScale(scale);
      sp.setFlipX(Boolean(flipX));
      sp.setAngle(Number(extraOpts.angle || 0));
      sp.setDepth(Number(extraOpts.depth || 15));
      sp.setAlpha(1);
      sp.setActive(true).setVisible(true);
      sp.play(animKey);
      return sp;
    }

    getHeroConfig(unitCode) {
      const cfg = window.RaidPhaserConfig;
      return cfg.heroes[unitCode] || cfg.heroes.warrior;
    }

    getBaseCoords() {
      const cfg = window.RaidPhaserConfig;
      const heroCfg = this.getHeroConfig(this.battleState.unitCode);
      const groundY = cfg.groundY || 302;
      return {
        heroX: cfg.heroX + Number(heroCfg.battleOffsetX || 0),
        heroY: Number(heroCfg.battleY || groundY),
        bossX: cfg.bossX,
        bossY: groundY
      };
    }

    isInLockedCombatState() {
      return [STATES.APPROACH, STATES.ATTACK, STATES.IMPACT, STATES.RECOVERY, STATES.RETURN, STATES.HURT].includes(this.fsmState);
    }

    stopBossTimer() {
      if (this.bossTimer) {
        this.bossTimer.remove(false);
        this.bossTimer = null;
      }
    }

    spawnActors() {
      this.clearAllTimers();
      this.stopBossTimer();
      this.cleanupTempObjects();
      this.fsmState = STATES.IDLE;
      this.isBossDying = false;

      if (this.hero) { this.tweens.killTweensOf(this.hero); this.hero.destroy(); this.hero = null; }
      if (this.boss) { this.tweens.killTweensOf(this.boss); this.boss.destroy(); this.boss = null; }

      const cfg = window.RaidPhaserConfig;
      const unitCode = this.battleState.unitCode;
      if (!this.textures.exists(`boss-${this.battleState.bossTheme}-idle-0`) && !this.textures.exists(`boss-${this.battleState.bossTheme}-idle-sheet`)) {
        const bTheme = this.battleState.bossTheme;
        this.ensureBossLoaded(bTheme, () => {
          if (this.battleState.bossTheme === bTheme && this.scene.isActive()) this.applyVisualState(true);
        });
      }

      const heroReady = this.textures.exists(`hero-${unitCode}-idle`);
      const renderUnit = heroReady ? unitCode : 'warrior';
      const heroCfg = this.getHeroConfig(renderUnit);
      const base = this.getBaseCoords();
      const heroTex = heroReady ? `hero-${unitCode}-idle` : 'hero-warrior-idle';

      this.hero = this.add.sprite(cfg.heroX + Number(heroCfg.battleOffsetX || 0), Number(heroCfg.battleY || cfg.groundY || 302), heroTex, 0);
      this.hero.setScale(Number(heroCfg.scale || cfg.heroScale || 1.35));
      this.hero.setOrigin(Number(heroCfg.originX || 0.5), Number(heroCfg.originY || 0.7135));
      this.hero.setDepth(5);
      this.hero.__renderedUnit = renderUnit;

      if (!heroReady) {
        this.ensureHeroLoaded(unitCode, () => {
          if (this.battleState.unitCode === unitCode && this.scene.isActive()) this.switchHeroSmooth(unitCode);
        });
      }

      this.heroShadow.setPosition(base.heroX, base.heroY + 2).setScale(Number(heroCfg.shadowScale || 1.1), 1).setVisible(true).setAlpha(0.25);

      this.boss = this.createBossSprite(this.battleState.bossTheme, this.battleState.bossMode);
      this.applyVisualState(true);
    }

    switchHeroSmooth(targetUnit) {
      const unitCode = String(targetUnit || this.battleState.unitCode || 'warrior').toLowerCase();
      if (!this.scene || !this.scene.isActive()) return;
      if (!this.hero) {
        this.spawnActors();
        return;
      }
      if (!this.textures.exists(`hero-${unitCode}-idle`)) {
        // Keep current hero visible with matching origin while lazy-loading (no originY pop/teleport)
        this.ensureHeroLoaded(unitCode, () => {
          if (this.battleState.unitCode === unitCode && this.scene.isActive()) {
            this.switchHeroSmooth(unitCode);
          }
        });
        return;
      }
      this.registerLoadedAnims();
      const heroCfg = this.getHeroConfig(unitCode);
      const base = this.getBaseCoords();
      const targetScale = Number(heroCfg.scale || (window.RaidPhaserConfig && window.RaidPhaserConfig.heroScale) || 1.5);
      const reduced = this.isReducedMotion();

      this.tweens.killTweensOf(this.hero);
      this.hero.setFlipX(false);
      this.hero.clearTint();
      this.hero.setTexture(`hero-${unitCode}-idle`, 0);
      this.hero.setOrigin(Number(heroCfg.originX || 0.5), Number(heroCfg.originY || 0.7135));
      this.hero.setPosition(base.heroX, base.heroY);
      this.hero.__renderedUnit = unitCode;
      this.battleState.heroMode = 'idle';

      const idleKey = `anim-hero-${unitCode}-idle`;
      if (this.anims.exists(idleKey)) this.hero.play(idleKey, false);

      if (this.heroShadow) {
        this.heroShadow.setPosition(base.heroX, base.heroY + 2).setScale(Number(heroCfg.shadowScale || 1.3), 1);
      }

      if (reduced) {
        this.hero.setScale(targetScale).setAlpha(1);
        return;
      }

      // Crisp pixel swap entrance: puff + brief squash-and-stretch (Boss stays completely untouched!)
      this.spawnPooledVfx('vfx-dash-mono-anim', base.heroX, base.heroY - 10, 1.9, false, { depth: 4 });
      this.hero.setScale(targetScale * 0.78, targetScale * 1.18).setAlpha(0.75);
      this.tweens.add({
        targets: this.hero,
        scaleX: targetScale * 1.07,
        scaleY: targetScale * 0.94,
        alpha: 1,
        duration: 95,
        ease: 'Quad.Out',
        onComplete: () => {
          if (!this.hero || !this.hero.active) return;
          this.tweens.add({
            targets: this.hero,
            scaleX: targetScale,
            scaleY: targetScale,
            duration: 90,
            ease: 'Back.Out'
          });
        }
      });
    }

    getEffectiveBossScale(theme) {
      const cfg = window.RaidPhaserConfig || {};
      const themeMeta = cfg.bosses[theme] || cfg.bosses.crabby || {};
      const baseScale = Number(themeMeta.scale || 3.4);
      const rarityKey = String(this.battleState.bossRarity || 'NORMAL').toUpperCase();
      const rarityMul = Number((cfg.rarityScales && cfg.rarityScales[rarityKey]) || 1.0);
      return Number((baseScale * rarityMul).toFixed(2));
    }

    createBossSprite(theme, mode) {
      const cfg = window.RaidPhaserConfig;
      const groundY = cfg.groundY || 302;
      const themeMeta = cfg.bosses[theme] || cfg.bosses.crabby;
      const modeMeta = themeMeta[mode] || themeMeta.idle;
      const flip = themeMeta.nativeFacingLeft ? false : true;
      const effScale = this.getEffectiveBossScale(theme);

      let sprite;
      if (themeMeta.isSheet && modeMeta.sheetUrl && this.textures.exists(`boss-${theme}-${mode}-sheet`)) {
        sprite = this.add.sprite(cfg.bossX, groundY, `boss-${theme}-${mode}-sheet`, 0).setDepth(5);
        sprite.__isSheet = true;
        const animKey = `anim-boss-${theme}-${mode}`;
        if (this.anims.exists(animKey)) sprite.play(animKey);
      } else if (!themeMeta.isSheet && this.textures.exists(`boss-${theme}-${mode}-0`)) {
        sprite = this.add.image(cfg.bossX, groundY, `boss-${theme}-${mode}-0`).setDepth(5);
        sprite.__frameImages = (modeMeta.frames || []).map((_, idx) => `boss-${theme}-${mode}-${idx}`);
        sprite.__frameIndex = 0;
        if (sprite.__frameImages[0]) sprite.setTexture(sprite.__frameImages[0]);
        this.startBossFrames(sprite, modeMeta.rate || 8, mode !== 'hit');
      } else {
        // Fallback placeholder sprite while lazy-load completes
        const fallbackKey = this.textures.exists('boss-crabby-idle-0') ? 'boss-crabby-idle-0' : cfg.backgroundKey;
        sprite = this.add.image(cfg.bossX, groundY, fallbackKey).setDepth(5);
        sprite.__pendingTheme = theme;
        this.ensureBossLoaded(theme, () => {
          if (this.battleState.bossTheme === theme && this.scene.isActive() && !this.isBossDying) {
            this.applyVisualState(true);
          }
        });
      }

      sprite.setScale(effScale);
      sprite.setOrigin(Number(themeMeta.originX || 0.5), Number(themeMeta.originY || 0.9));
      sprite.setFlipX(flip);
      sprite.__theme = theme;
      sprite.__mode = mode;
      sprite.__rarity = this.battleState.bossRarity || 'NORMAL';

      this.bossShadow.setPosition(cfg.bossX, groundY + 2).setScale(Math.max(0.8, effScale / 3.4), 1).setVisible(true).setAlpha(0.28);
      return sprite;
    }

    startBossFrames(image, rate, loop) {
      this.stopBossTimer();
      if (!image || !image.__frameImages || image.__frameImages.length <= 1) return;
      const delay = Math.max(70, Math.round(1000 / Math.max(1, rate || 8)));
      this.bossTimer = this.time.addEvent({
        delay,
        loop,
        callback: () => {
          if (!image.active) return;
          image.__frameIndex += 1;
          if (image.__frameIndex >= image.__frameImages.length) {
            if (loop) image.__frameIndex = 0;
            else {
              image.__frameIndex = image.__frameImages.length - 1;
              this.stopBossTimer();
              return;
            }
          }
          if (this.textures.exists(image.__frameImages[image.__frameIndex])) {
            image.setTexture(image.__frameImages[image.__frameIndex]);
          }
        }
      });
    }

    setBattleState(next) {
      const prevUnit = this.battleState.unitCode;
      const prevBoss = this.battleState.bossTheme;
      const prevRarity = this.battleState.bossRarity;
      const prevBiome = this.battleState.biome;
      Object.assign(this.battleState, next || {});

      if (next && Array.isArray(next.activeVfxAnims)) {
        this.ensureVfxLoaded(next.activeVfxAnims);
      }

      if (this.bgSprite && next?.biome && next.biome !== prevBiome) {
        const bKey = `raid-bg-${next.biome}`;
        if (this.textures.exists(bKey)) this.bgSprite.setTexture(bKey);
        else {
          this.ensureBiomeLoaded(next.biome, () => {
            if (this.bgSprite && this.battleState.biome === next.biome && this.textures.exists(bKey)) {
              this.bgSprite.setTexture(bKey);
            }
          });
        }
      }

      const unitChanged = Boolean(next && Object.prototype.hasOwnProperty.call(next, 'unitCode') && next.unitCode !== prevUnit);
      const bossChanged = Boolean(next && ((Object.prototype.hasOwnProperty.call(next, 'bossTheme') && next.bossTheme !== prevBoss) || (Object.prototype.hasOwnProperty.call(next, 'bossRarity') && next.bossRarity !== prevRarity)));

      if (this.scene.isActive() && (!this.hero || !this.boss)) {
        this.spawnActors();
      } else if (this.scene.isActive() && unitChanged) {
        if (this.isInLockedCombatState() || this.fsmState === STATES.GUARD) {
          this.settleActiveActionImmediately();
        }
        this.switchHeroSmooth(this.battleState.unitCode);
        if (bossChanged) this.applyVisualState(true);
      } else {
        this.applyVisualState(bossChanged);
      }
      const uiScene = this.scene.get('UIScene');
      if (uiScene && uiScene.events) uiScene.events.emit('set-ui-state', this.battleState);
    }

    applyVisualState(forceBossRecreate = false) {
      if (!this.hero || !this.boss) return;
      const desiredHeroMode = this.battleState.heroMode || 'idle';
      const activeUnit = this.textures.exists(`hero-${this.battleState.unitCode}-idle`)
        ? this.battleState.unitCode
        : (this.hero.__renderedUnit || 'warrior');
      let heroKey = `anim-hero-${activeUnit}-${desiredHeroMode}`;
      if (!this.anims.exists(heroKey)) heroKey = `anim-hero-${activeUnit}-idle`;
      if (!this.anims.exists(heroKey)) heroKey = 'anim-hero-warrior-idle';
      if (this.anims.exists(heroKey) && this.hero.anims.currentAnim?.key !== heroKey) {
        this.hero.play(heroKey, true);
      }

      const heroCfg = this.getHeroConfig(activeUnit);
      const base = this.getBaseCoords();
      if (!this.tweens.isTweening(this.hero)) {
        this.hero.setScale(Number(heroCfg.scale || 1.56));
      }
      this.hero.setOrigin(Number(heroCfg.originX || 0.5), Number(heroCfg.originY || 0.7135));

      if (!this.isInLockedCombatState() && !this.isBossDying) {
        this.hero.setPosition(base.heroX, base.heroY);
        this.heroShadow.setPosition(base.heroX, base.heroY + 2).setScale(Number(heroCfg.shadowScale || 1.3), 1);
      }

      if (!this.isBossDying && this.boss) {
        const bossDiff = forceBossRecreate || this.boss.__pendingTheme || this.boss.__theme !== this.battleState.bossTheme || this.boss.__mode !== this.battleState.bossMode || this.boss.__rarity !== (this.battleState.bossRarity || 'NORMAL');
        if (bossDiff) {
          const prevX = this.boss.x;
          this.tweens.killTweensOf(this.boss);
          this.boss.destroy();
          this.stopBossTimer();
          this.boss = this.createBossSprite(this.battleState.bossTheme, this.battleState.bossMode);
          if (this.isInLockedCombatState() && this.boss) this.boss.x = prevX;
        }
        const aura = this.battleState.bossStatusAura;
        if (aura === 'frost') this.boss.setTint(0x9be7ff);
        else if (aura === 'burn') this.boss.setTint(0xffb088);
        else if (aura === 'stun') this.boss.setTint(0xffe57f);
        else if (this.battleState.bossMechanicState === 'SHATTERED') this.boss.setTint(0x99f6e4);
        else this.boss.clearTint();

        this.renderBossCarapaceVisual();
      }
    }

    renderBossCarapaceVisual() {
      if (!this.bossCarapaceGfx) return;
      this.bossCarapaceGfx.clear();
      if (!this.boss || this.isBossDying || !this.battleState.bossMechanicCode) return;

      const cx = this.boss.x;
      const cy = this.boss.y - Math.max(44, (this.boss.displayHeight || 110) * 0.45);
      const radius = Math.max(46, Math.min(76, (this.boss.displayWidth || 110) * 0.42));

      if (this.battleState.bossMechanicState === 'ARMORED') {
        // Original procedural vector Carapace shield ring (zero third-party media)
        this.bossCarapaceGfx.lineStyle(3, 0xf59e0b, 0.85);
        this.bossCarapaceGfx.strokeCircle(cx, cy, radius);
        this.bossCarapaceGfx.lineStyle(1.5, 0xfef3c7, 0.55);
        this.bossCarapaceGfx.strokeCircle(cx, cy, radius - 6);
      }

      if (this.battleState.bossMechanicEvent === 'CARAPACE_SHATTERED') {
        this.battleState.bossMechanicEvent = null;
        if (this.isReducedMotion()) {
          const staticMark = this.trackTempObject(this.add.circle(cx, cy, radius + 6, 0x22d3ee, 0.16).setStrokeStyle(3, 0x22d3ee, 0.95).setDepth(24));
          this.addSafeTimer(340, () => this.destroyTempObject(staticMark));
        } else {
          const ring = this.trackTempObject(this.add.circle(cx, cy, radius, 0x22d3ee, 0.14).setStrokeStyle(3, 0x22d3ee, 0.95).setDepth(24));
          this.tweens.add({
            targets: ring,
            scaleX: 1.55,
            scaleY: 1.55,
            alpha: 0,
            duration: 320,
            ease: 'Cubic.easeOut',
            onComplete: () => this.destroyTempObject(ring)
          });
        }
      }
    }

    settleActiveActionImmediately() {
      this._actionToken += 1;
      this.clearAllTimers();
      this.clearHeroAnimListeners();
      this.cleanupTempObjects();
      if (this.hero) {
        this.tweens.killTweensOf(this.hero);
        if (this.hero.anims?.isPaused) this.hero.anims.resume();
        this.hero.setFlipX(false);
        this.hero.clearTint();
        const hc = this.getHeroConfig(this.hero.__renderedUnit || this.battleState.unitCode);
        this.hero.setScale(Number(hc.scale || 1.56)).setAlpha(1);
      }
      if (this.boss && !this.isBossDying) {
        this.tweens.killTweensOf(this.boss);
        if (this.boss.anims?.isPaused) this.boss.anims.resume();
      }
      this.fsmState = STATES.IDLE;
      const base = this.getBaseCoords();
      if (this.hero) {
        this.hero.setPosition(base.heroX, base.heroY);
        this.heroShadow.setPosition(base.heroX, base.heroY + 2);
      }
      if (this.boss && !this.isBossDying) {
        this.boss.setPosition(base.bossX, base.bossY);
        this.bossShadow.setPosition(base.bossX, base.bossY + 2);
      }
      this.vfxPool.forEach((s) => s.stop().setVisible(false).setActive(false));
      this.battleState.heroMode = 'idle';
      if (!this.isBossDying) this.battleState.bossMode = 'idle';
      this.applyVisualState(false);
    }

    resetToIdleClean() {
      this.settleActiveActionImmediately();
    }

    spawnFloatingText(text, x, y, color = '#ffebb3', big = false) {
      if (!text || !this.scene || !this.scene.isActive()) return;
      const reduced = this.isReducedMotion();
      const label = this.add.text(Math.round(x), Math.round(y), String(text), {
        fontFamily: 'Pixelify Sans, sans-serif',
        fontSize: big ? '24px' : '18px',
        fontStyle: 'bold',
        color,
        stroke: '#140d09',
        strokeThickness: 5
      }).setOrigin(0.5, 1).setDepth(22);
      this.trackTempObject(label);
      if (reduced) {
        this.addSafeTimer(480, () => this.destroyTempObject(label));
        return;
      }
      this.tweens.add({
        targets: label,
        y: Math.round(y) - 34,
        alpha: { from: 1, to: 0 },
        duration: 720,
        ease: 'Cubic.Out',
        onComplete: () => this.destroyTempObject(label)
      });
    }

    applyBossHitReaction(dmgVal, payload, hitVfxAnim, labelSuffix = '', customY = null) {
      const base = this.getBaseCoords();
      const reduced = this.isReducedMotion();
      const tier = this.resolveImpactTier(payload);
      const evt = String(payload?.bossMechanicEvent || '');
      this._lastImpactTier = tier;

      this.showHitFlash({ tier, x: base.bossX, y: customY ?? (base.bossY - 56) });
      this.setBattleState({ bossMode: 'hit' });

      if (hitVfxAnim && (!reduced || tier === 'LARGE')) {
        this.spawnPooledVfx(hitVfxAnim, base.bossX - 10, customY ?? (base.bossY - 54), tier === 'RESISTED' ? 1.55 : 2.1, false);
      }

      if (tier === 'LARGE') {
        this.triggerPresentationHitStop(70);
      } else if (tier === 'MEDIUM') {
        this.triggerPresentationHitStop(48);
      }

      if (dmgVal > 0) {
        let floatText = `-${dmgVal}${labelSuffix}`;
        let floatColor = '#ffffff';
        let isBig = Boolean(payload?.isTopicWord || payload?.skillMeta || payload?.morphologyVerified);
        if (evt === 'CARAPACE_SHATTERED') {
          floatText = `PHÁ GIÁP! -${dmgVal}${labelSuffix}`;
          floatColor = '#22d3ee';
          isBig = true;
        } else if (evt === 'CARAPACE_RESISTED') {
          floatText = `-${dmgVal} KHÁNG`;
          floatColor = '#fbbf24';
          isBig = false;
        } else if (evt === 'CARAPACE_EXPOSED_HIT') {
          floatText = `-${dmgVal} +35%${labelSuffix}`;
          floatColor = '#67e8f9';
          isBig = true;
        } else if (payload?.isTopicWord && !labelSuffix) {
          floatText = `-${dmgVal} CRIT!`;
          floatColor = '#fde047';
          isBig = true;
        } else if (payload?.morphologyVerified && !labelSuffix) {
          floatText = `-${dmgVal} ✦`;
          floatColor = '#a5f3fc';
          isBig = true;
        }
        const jitterX = reduced ? 0 : (Math.random() * 14 - 7);
        this.spawnFloatingText(floatText, base.bossX + jitterX, (customY ?? (base.bossY - 96)), floatColor, isBig);
      } else if (payload?.combatLabel) {
        this.spawnFloatingText(payload.combatLabel, base.bossX, base.bossY - 96, '#fde047', true);
      }

      if (this.boss && !this.isBossDying) {
        this.tweens.killTweensOf(this.boss);
        this.boss.setPosition(base.bossX, base.bossY);
        if (reduced) {
          // Static accessible hit feedback: steady tint pulse without positional shake
          this.boss.setTint(tier === 'RESISTED' ? 0xfbbf24 : (tier === 'LARGE' ? 0x67e8f9 : 0xffe4b5));
          const token = this._actionToken;
          this.addSafeTimer(180, () => {
            if (token === this._actionToken && this.boss && !this.isBossDying) {
              this.applyVisualState(false);
            }
          });
        } else {
          const knockX = tier === 'RESISTED' ? 5 : (tier === 'LARGE' ? 16 : 11);
          this.tweens.add({
            targets: this.boss,
            x: base.bossX + knockX,
            y: base.bossY,
            duration: tier === 'LARGE' ? 90 : 75,
            yoyo: true,
            ease: 'Sine.InOut',
            onUpdate: () => { if (this.bossShadow) this.bossShadow.setPosition(this.boss.x, base.bossY + 2); },
            onComplete: () => {
              if (this.boss && !this.isBossDying) {
                this.boss.setPosition(base.bossX, base.bossY);
                if (this.bossShadow) this.bossShadow.setPosition(base.bossX, base.bossY + 2);
              }
            }
          });
        }
      }
    }

    playHeroAnimSafe(heroMode) {
      const unit = this.textures.exists(`hero-${this.battleState.unitCode}-idle`)
        ? this.battleState.unitCode
        : (this.hero?.__renderedUnit || 'warrior');
      const fallbackOrder = [heroMode, 'cast', 'guard', 'attack', 'idle'];
      let resolvedMode = 'idle';
      let targetKey = `anim-hero-${unit}-idle`;
      for (const m of fallbackOrder) {
        if (m && this.anims.exists(`anim-hero-${unit}-${m}`)) {
          resolvedMode = m;
          targetKey = `anim-hero-${unit}-${m}`;
          break;
        }
      }
      this.battleState.heroMode = resolvedMode;
      if (this.hero && this.anims.exists(targetKey)) {
        // Play once cleanly without double-triggering via setBattleState/applyVisualState
        this.hero.setFlipX(false);
        this.hero.play(targetKey, false);
      }
      return targetKey;
    }

    playCastAnticipationTween() {
      if (!this.hero || this.isReducedMotion()) return;
      const hc = this.getHeroConfig(this.hero.__renderedUnit || this.battleState.unitCode);
      const s = Number(hc.scale || 1.56);
      this.tweens.killTweensOf(this.hero);
      this.tweens.add({
        targets: this.hero,
        scaleX: s * 0.92,
        scaleY: s * 1.09,
        duration: 95,
        yoyo: true,
        ease: 'Sine.InOut',
        onComplete: () => { if (this.hero && this.hero.active) this.hero.setScale(s); }
      });
    }

    finishSkillToIdle(token, delayMs = 200) {
      this.addSafeTimer(delayMs, () => {
        if (token !== this._actionToken) return;
        this.clearHeroAnimListeners();
        this.fsmState = STATES.IDLE;
        this.setBattleState({
          heroMode: 'idle',
          bossMode: this.isBossDying ? this.battleState.bossMode : 'idle'
        });
      });
    }

    resolveProfile(skillMeta) {
      const reg = window.RaidRegistry;
      if (reg?.resolveAnimationProfile && skillMeta) {
        return reg.resolveAnimationProfile(skillMeta, this.battleState.unitCode);
      }
      if (skillMeta?.selfTarget) return skillMeta.healHp ? 'SELF_HEAL' : 'SHIELD_CAST';
      if (skillMeta?.animationProfile) return skillMeta.animationProfile;
      return this.battleState.unitCode === 'archer' || this.battleState.unitCode === 'arcane_mage' ? 'PROJECTILE' : 'MELEE_SLASH';
    }

    playAttackSequence(payload = {}) {
      this.playSkillSequence(payload);
    }

    playSkillSequence(payload = {}) {
      if (this.isBossDying) return;
      if (this.isInLockedCombatState() || this.fsmState === STATES.GUARD) {
        this.settleActiveActionImmediately();
      }

      const skillMeta = payload.skillMeta || null;
      const profile = this.resolveProfile(skillMeta);
      const implicitVfx = [];
      if (profile === 'PROJECTILE' || profile === 'MULTI_HIT') {
        implicitVfx.push(this.battleState.unitCode === 'archer' ? 'vfx-proj-steel' : 'vfx-proj-arcane', 'vfx-impact-arcane');
      } else if (profile === 'CHANNEL_BEAM') {
        implicitVfx.push('vfx-pvfx-magic-circle', 'vfx-pvfx-arcane-beam', 'vfx-impact-arcane');
      } else if (profile === 'GROUND_CAST') {
        implicitVfx.push('vfx-pvfx-rune-trap', 'vfx-spell-ice-shatter');
      } else if (profile === 'SKY_STRIKE') {
        implicitVfx.push('vfx-spell-lightning-strike');
      } else if (profile === 'SHIELD_CAST') {
        implicitVfx.push('vfx-pvfx-shield-bubble');
      } else if (profile === 'SELF_HEAL') {
        implicitVfx.push('vfx-pvfx-holy-heal');
      } else if (profile === 'DASH_STRIKE') {
        implicitVfx.push('vfx-pvfx-blink-dash');
      } else if (profile === 'ULTIMATE') {
        implicitVfx.push('vfx-pvfx-magic-circle', 'vfx-spell-lightning-strike');
      }
      const neededVfx = Array.from(new Set([skillMeta?.vfxAnim, skillMeta?.vfxExtraAnim, skillMeta?.vfxHitAnim, ...implicitVfx].filter(Boolean)));
      const hasUnloaded = neededVfx.some((a) => {
        const tx = this.resolveVfxTexture(a);
        return tx && !this.textures.exists(tx);
      });

      this._actionToken += 1;
      const token = this._actionToken;

      if (hasUnloaded) {
        this.ensureVfxLoaded(neededVfx, () => {
          if (token !== this._actionToken || this.isBossDying) return;
          this.executeProfileSequence(token, skillMeta, payload);
        });
        return;
      }
      this.executeProfileSequence(token, skillMeta, payload);
    }

    executeProfileSequence(token, skillMeta, payload) {
      const profile = this.resolveProfile(skillMeta);
      this._lastProfile = profile;
      this._lastHeroMovedX = 0;

      if (profile === 'SHIELD_CAST' || profile === 'SELF_HEAL') {
        this.playSupportSkillSequence(token, skillMeta || {}, payload, profile);
        return;
      }
      if (profile === 'PROJECTILE') {
        this.playProjectileSequence(token, skillMeta || {}, payload, 1);
        return;
      }
      if (profile === 'CHANNEL_BEAM') {
        this.playChannelBeamSequence(token, skillMeta || {}, payload);
        return;
      }
      if (profile === 'GROUND_CAST') {
        this.playGroundCastSequence(token, skillMeta || {}, payload);
        return;
      }
      if (profile === 'SKY_STRIKE') {
        this.playSkyStrikeSequence(token, skillMeta || {}, payload);
        return;
      }
      if (profile === 'DASH_STRIKE') {
        this.playDashStrikeSequence(token, skillMeta || {}, payload);
        return;
      }
      if (profile === 'MULTI_HIT') {
        const isRangedMulti = Boolean(skillMeta?.subProfile === 'PROJECTILE' || this.battleState.unitCode === 'archer' || this.battleState.unitCode === 'arcane_mage');
        if (isRangedMulti) {
          this.playProjectileSequence(token, skillMeta || {}, payload, Math.max(2, Number(skillMeta?.hitCount || 3)));
        } else {
          this.playMeleeSequence(token, skillMeta, payload, Math.max(2, Number(skillMeta?.hitCount || 3)));
        }
        return;
      }
      if (profile === 'ULTIMATE') {
        this.playUltimateSequence(token, skillMeta || {}, payload);
        return;
      }
      // Default: MELEE_SLASH (and ranged fallback guard if Archer/Mage somehow casts unmapped skill)
      if (this.battleState.unitCode === 'archer' || this.battleState.unitCode === 'arcane_mage') {
        this.playProjectileSequence(token, skillMeta || {}, payload, 1);
        return;
      }
      this.playMeleeSequence(token, skillMeta, payload, 1);
    }

    // Profile 1 & 9 (Melee): MELEE_SLASH / Melee MULTI_HIT
    playMeleeSequence(token, skillMeta, payload, hitCount = 1) {
      const base = this.getBaseCoords();
      const gap = Math.max(56, base.bossX - base.heroX);
      const targetX = Math.min(base.bossX - 84, base.heroX + Math.max(84, gap * 0.6));
      this._lastHeroMovedX = Math.abs(targetX - base.heroX);

      this.lastAnimCombo = (this.lastAnimCombo + 1) % 3;
      const heroAttackMode = skillMeta?.heroAnim || (this.lastAnimCombo === 2 ? 'attack2' : 'attack');
      const vfxMain = skillMeta?.vfxAnim || (heroAttackMode === 'attack2' ? 'vfx-slash-down' : 'vfx-slash-side');
      const vfxExtra = skillMeta?.vfxExtraAnim || null;
      const vfxHit = skillMeta?.vfxHitAnim || 'vfx-slash-hit';
      const vfxScale = skillMeta?.vfxScale || 2.2;

      const heroCfg = this.getHeroConfig(this.battleState.unitCode);
      const heroModeMeta = heroCfg[heroAttackMode] || heroCfg.attack || { frames: 4, rate: 10, hitFrame: 2 };
      const totalFrames = Math.max(1, Number(heroModeMeta.frames || 4));
      const animRate = Math.max(1, Number(heroModeMeta.rate || 10));
      const animDurationMs = Math.round((totalFrames / animRate) * 1000);
      const targetHitFrame = Math.min(totalFrames - 1, Math.max(0, Number(heroModeMeta.hitFrame ?? Math.floor(totalFrames / 2))));

      const reduced = this.isReducedMotion();
      this.fsmState = STATES.APPROACH;
      this.setBattleState({ heroMode: reduced ? 'attack' : 'run', bossMode: 'idle' });
      if (!reduced) {
        this.spawnPooledVfx('vfx-dash-mono-anim', base.heroX - 12, base.heroY - 12, 1.8, false);
      }

      this.tweens.killTweensOf(this.hero);
      this.tweens.add({
        targets: this.hero,
        x: reduced ? base.heroX : targetX,
        y: base.heroY,
        duration: reduced ? 10 : 160,
        ease: 'Quad.Out',
        onUpdate: () => { if (this.heroShadow) this.heroShadow.setPosition(this.hero.x, base.heroY + 2); },
        onComplete: () => {
          if (token !== this._actionToken || this.isBossDying) return;
          this.fsmState = STATES.ATTACK;
          let impactFired = false;
          let returning = false;
          const totalDmg = Number(payload.damage || skillMeta?.previewDmg || 0);
          const dmgPerHit = hitCount > 1 ? Math.max(1, Math.round(totalDmg / hitCount)) : totalDmg;

          const triggerImpact = () => {
            if (impactFired || token !== this._actionToken || this.isBossDying) return;
            impactFired = true;
            this.fsmState = STATES.IMPACT;
            for (let i = 0; i < hitCount; i++) {
              this.addSafeTimer(i * 115, () => {
                if (token !== this._actionToken || this.isBossDying) return;
                this.spawnPooledVfx(vfxMain, this.hero.x + 56, base.bossY - 56 + (i * 8 - 8), vfxScale, i % 2 === 1);
                if (i === 0 && vfxExtra) {
                  this.spawnPooledVfx(vfxExtra, base.bossX - 14, base.bossY - 60, Math.max(1.8, vfxScale * 0.9), false);
                }
                this.applyBossHitReaction(dmgPerHit, payload, vfxHit, hitCount > 1 ? ` x${i + 1}` : '', base.bossY - 96 - (i * 18));
              });
            }
          };

          const startReturn = () => {
            if (returning || token !== this._actionToken || this.isBossDying) return;
            returning = true;
            if (!impactFired) triggerImpact();
            this.clearHeroAnimListeners();
            this.fsmState = STATES.RETURN;
            if (!reduced && this.hero) {
              const runKey = `anim-hero-${this.hero.__renderedUnit || this.battleState.unitCode}-run`;
              if (this.anims.exists(runKey)) {
                this.hero.setFlipX(true);
                this.hero.play(runKey, true);
              }
            }
            this.tweens.killTweensOf(this.hero);
            this.tweens.add({
              targets: this.hero,
              x: base.heroX,
              y: base.heroY,
              duration: reduced ? 10 : 175,
              ease: 'Quad.Out',
              onUpdate: () => { if (this.heroShadow) this.heroShadow.setPosition(this.hero.x, base.heroY + 2); },
              onComplete: () => {
                if (token !== this._actionToken) return;
                if (this.hero) this.hero.setFlipX(false);
                this.fsmState = STATES.IDLE;
                this.setBattleState({ heroMode: 'idle', bossMode: this.isBossDying ? this.battleState.bossMode : 'idle' });
              }
            });
          };

          const resolvedKey = this.playHeroAnimSafe(heroAttackMode);
          this.clearHeroAnimListeners();
          this.onHeroAnimEvent('animationupdate', (anim, frame) => {
            if (token !== this._actionToken || !anim || anim.key !== resolvedKey) return;
            const zeroIdx = Math.max(0, Number(frame && frame.index ? frame.index - 1 : 0));
            if (zeroIdx >= targetHitFrame) triggerImpact();
          });
          this.onHeroAnimEvent('animationcomplete', (anim) => {
            if (token !== this._actionToken || !anim || anim.key !== resolvedKey) return;
            if (!impactFired) triggerImpact();
            this.fsmState = STATES.RECOVERY;
            this.addSafeTimer((hitCount - 1) * 115 + 50, startReturn);
          });

          this.addSafeTimer(Math.round((targetHitFrame / animRate) * 1000) + 25, triggerImpact);
          this.addSafeTimer(animDurationMs + (hitCount - 1) * 115 + 150, startReturn);
        }
      });
    }

    // Profile 2: DASH_STRIKE (Anticipation + Blink Dash + Afterimage + Double Hit)
    playDashStrikeSequence(token, skillMeta, payload) {
      const base = this.getBaseCoords();
      const dashTargetX = Math.min(base.bossX - 78, base.bossX - 72);
      this._lastHeroMovedX = Math.abs(dashTargetX - base.heroX);
      const totalDmg = Number(payload.damage || skillMeta?.previewDmg || 20);
      const hitCount = Math.max(1, Number(skillMeta?.hitCount || 2));
      const dmgPerHit = Math.max(1, Math.round(totalDmg / hitCount));

      const reduced = this.isReducedMotion();
      this.fsmState = STATES.APPROACH;
      this.playHeroAnimSafe(skillMeta.heroAnim || 'attack2');
      if (!reduced) {
        this.spawnPooledVfx(skillMeta.vfxAnim || 'vfx-pvfx-blink-dash', base.heroX + 18, base.heroY - 46, 2.0, false);

        // Spawn translucent afterimage clone that fades smoothly
        if (this.hero && this.textures.exists(this.hero.texture.key)) {
          const ghost = this.add.sprite(base.heroX + 40, base.heroY, this.hero.texture.key, 0)
            .setScale(this.hero.scaleX, this.hero.scaleY)
            .setOrigin(this.hero.originX, this.hero.originY)
            .setAlpha(0.55)
            .setTint(0x7dd3fc)
            .setDepth(4);
          this.trackTempObject(ghost);
          this.tweens.add({ targets: ghost, alpha: 0, duration: 240, onComplete: () => this.destroyTempObject(ghost) });
        }
      }

      this.tweens.killTweensOf(this.hero);
      this.tweens.add({
        targets: this.hero,
        x: reduced ? base.heroX : dashTargetX,
        y: base.heroY,
        duration: reduced ? 10 : 115,
        ease: 'Cubic.InOut',
        onUpdate: () => { if (this.heroShadow) this.heroShadow.setPosition(this.hero.x, base.heroY + 2); },
        onComplete: () => {
          if (token !== this._actionToken || this.isBossDying) return;
          this.fsmState = STATES.IMPACT;
          for (let i = 0; i < hitCount; i++) {
            this.addSafeTimer(i * 110, () => {
              if (token !== this._actionToken || this.isBossDying) return;
              this.spawnPooledVfx('vfx-slash-side', base.bossX - 18, base.bossY - 56, 2.1, i % 2 === 1);
              this.applyBossHitReaction(dmgPerHit, payload, skillMeta.vfxHitAnim || 'vfx-slash-hit', hitCount > 1 ? ` x${i + 1}` : '', base.bossY - 94 - i * 16);
            });
          }
          this.addSafeTimer(hitCount * 110 + 130, () => {
            if (token !== this._actionToken) return;
            this.fsmState = STATES.RETURN;
            if (!reduced && this.hero) {
              const runKey = `anim-hero-${this.hero.__renderedUnit || this.battleState.unitCode}-run`;
              if (this.anims.exists(runKey)) {
                this.hero.setFlipX(true);
                this.hero.play(runKey, true);
              }
            }
            this.tweens.add({
              targets: this.hero,
              x: base.heroX,
              y: base.heroY,
              duration: reduced ? 10 : 165,
              ease: 'Quad.Out',
              onUpdate: () => { if (this.heroShadow) this.heroShadow.setPosition(this.hero.x, base.heroY + 2); },
              onComplete: () => {
                if (token !== this._actionToken) return;
                if (this.hero) this.hero.setFlipX(false);
                this.fsmState = STATES.IDLE;
                this.setBattleState({ heroMode: 'idle', bossMode: this.isBossDying ? this.battleState.bossMode : 'idle' });
              }
            });
          });
        }
      });
    }

    // Profile 3 & 9 (Ranged): PROJECTILE / Ranged MULTI_HIT (Release synced to hero hitFrame!)
    playProjectileSequence(token, skillMeta, payload, volleyCount = 1) {
      const base = this.getBaseCoords();
      this._lastHeroMovedX = 0;
      this.fsmState = STATES.ATTACK;
      const desiredMode = skillMeta.heroAnim || (skillMeta.id ? 'cast' : 'attack');
      this.playHeroAnimSafe(desiredMode);
      const heroCfg = this.getHeroConfig(this.battleState.unitCode);
      const modeMeta = heroCfg[this.battleState.heroMode] || heroCfg.attack || { frames: 6, rate: 12, hitFrame: 3 };
      const reduced = this.isReducedMotion();
      const releaseDelayMs = reduced
        ? 40
        : Math.max(95, Math.round((Number(modeMeta.hitFrame ?? 3) / Math.max(1, Number(modeMeta.rate || 12))) * 1000));
      const fullAnimMs = Math.round((Number(modeMeta.frames || 6) / Math.max(1, Number(modeMeta.rate || 12))) * 1000);
      this.playCastAnticipationTween();

      const totalDmg = Number(payload.damage || skillMeta?.previewDmg || 15);
      const dmgPerBolt = Math.max(1, Math.round(totalDmg / volleyCount));
      const projAnim = skillMeta.vfxAnim || (this.battleState.unitCode === 'archer' ? 'vfx-proj-steel' : 'vfx-proj-arcane');
      const projTex = this.resolveVfxTexture(projAnim) || 'vfx-slash';
      const hitAnim = skillMeta.vfxHitAnim || 'vfx-impact-arcane';

      for (let i = 0; i < volleyCount; i++) {
        this.addSafeTimer(releaseDelayMs + i * 105, () => {
          if (token !== this._actionToken || this.isBossDying) return;
          const startX = base.heroX + 52;
          const startY = base.heroY - 62 + ((i - (volleyCount - 1) / 2) * 14);
          const endX = base.bossX - 18;
          const endY = base.bossY - 56 + ((i - (volleyCount - 1) / 2) * 10);

          const proj = this.add.sprite(startX, startY, this.textures.exists(projTex) ? projTex : 'vfx-slash')
            .setScale(1.65)
            .setDepth(16);
          if (this.anims.exists(projAnim)) proj.play(projAnim);
          this.trackTempObject(proj);

          this.tweens.add({
            targets: proj,
            x: endX,
            y: endY,
            duration: reduced ? 40 : 210,
            ease: 'Linear',
            onComplete: () => {
              this.destroyTempObject(proj);
              if (token !== this._actionToken || this.isBossDying) return;
              this.fsmState = STATES.IMPACT;
              this.applyBossHitReaction(dmgPerBolt, payload, hitAnim, volleyCount > 1 ? ` #${i + 1}` : '', base.bossY - 92 - i * 16);
            }
          });
        });
      }

      this.finishSkillToIdle(token, Math.max(fullAnimMs + 80, releaseDelayMs + (volleyCount - 1) * 105 + 280));
    }

    // Profile 4: CHANNEL_BEAM (Magic Circle + Beam across Arena + Multi Ticks)
    playChannelBeamSequence(token, skillMeta, payload) {
      const base = this.getBaseCoords();
      this._lastHeroMovedX = 0;
      this.fsmState = STATES.ATTACK;
      this.playHeroAnimSafe(skillMeta.heroAnim || 'cast');
      this.playCastAnticipationTween();

      this.spawnPooledVfx('vfx-pvfx-magic-circle', base.heroX + 46, base.heroY - 60, 1.35, false);

      const isDivineVertical = String(skillMeta.vfxAnim || '').includes('divine-beam');
      const beamAnim = skillMeta.vfxAnim || 'vfx-pvfx-arcane-beam';
      const beamTex = this.resolveVfxTexture(beamAnim);

      this.addSafeTimer(140, () => {
        if (token !== this._actionToken || this.isBossDying) return;
        let beamObj = null;
        if (beamTex && this.textures.exists(beamTex)) {
          if (isDivineVertical) {
            beamObj = this.add.sprite(base.bossX, base.bossY - 68, beamTex).setScale(2.8, 2.3).setDepth(16);
          } else {
            const midX = (base.heroX + 54 + base.bossX - 18) / 2;
            const span = Math.max(180, (base.bossX - base.heroX) - 60);
            beamObj = this.add.sprite(midX, base.heroY - 64, beamTex).setDisplaySize(span, 74).setDepth(16);
          }
          if (this.anims.exists(beamAnim)) beamObj.play(beamAnim);
          this.trackTempObject(beamObj);
        }

        const totalDmg = Number(payload.damage || skillMeta?.previewDmg || 30);
        const ticks = Math.max(2, Number(skillMeta?.hitCount || 3));
        const perTick = Math.max(1, Math.round(totalDmg / ticks));

        for (let t = 0; t < ticks; t++) {
          this.addSafeTimer(t * 135, () => {
            if (token !== this._actionToken || this.isBossDying) return;
            this.fsmState = STATES.IMPACT;
            this.applyBossHitReaction(perTick, payload, skillMeta.vfxHitAnim || 'vfx-impact-arcane', ` x${t + 1}`, base.bossY - 96 - t * 14);
          });
        }

        this.addSafeTimer(ticks * 135 + 140, () => {
          this.destroyTempObject(beamObj);
        });
      });

      this.finishSkillToIdle(token, 140 + 460 + 180);
    }

    // Profile 5: GROUND_CAST (Rune Trap / Ring beneath Boss -> Eruption)
    playGroundCastSequence(token, skillMeta, payload) {
      const base = this.getBaseCoords();
      this._lastHeroMovedX = 0;
      this.fsmState = STATES.ATTACK;
      this.playHeroAnimSafe(skillMeta.heroAnim || 'cast');
      this.playCastAnticipationTween();

      // Summon ground rune underneath Boss
      this.spawnPooledVfx(skillMeta.vfxAnim || 'vfx-pvfx-rune-trap', base.bossX, base.bossY - 8, Number(skillMeta.vfxScale || 2.3), false, { depth: 4 });
      if (skillMeta.vfxExtraAnim) {
        this.spawnPooledVfx(skillMeta.vfxExtraAnim, base.bossX, base.bossY - 12, 2.2, false, { depth: 4 });
      }

      this.addSafeTimer(190, () => {
        if (token !== this._actionToken || this.isBossDying) return;
        this.fsmState = STATES.IMPACT;
        const totalDmg = Number(payload.damage || skillMeta?.previewDmg || 18);
        this.applyBossHitReaction(totalDmg, payload, skillMeta.vfxHitAnim || 'vfx-spell-ice-shatter', '', base.bossY - 96);
      });

      this.finishSkillToIdle(token, 520);
    }

    // Profile 6: SKY_STRIKE (Telegraph Aura -> Sky Strike Descending onto Boss)
    playSkyStrikeSequence(token, skillMeta, payload) {
      const base = this.getBaseCoords();
      this._lastHeroMovedX = 0;
      this.fsmState = STATES.ATTACK;
      this.playHeroAnimSafe(skillMeta.heroAnim || 'cast');
      this.playCastAnticipationTween();

      this.spawnPooledVfx('vfx-ring-arcane-anim', base.bossX, base.bossY - 12, 2.1, false, { depth: 4 });
      const strikeAnim = skillMeta.vfxAnim || 'vfx-spell-lightning-strike';
      const strikeTex = this.resolveVfxTexture(strikeAnim);

      this.addSafeTimer(120, () => {
        if (token !== this._actionToken || this.isBossDying) return;
        if (strikeTex && this.textures.exists(strikeTex)) {
          const sky = this.add.sprite(base.bossX, base.bossY - 175, strikeTex).setScale(2.6).setDepth(17);
          if (this.anims.exists(strikeAnim)) sky.play(strikeAnim);
          this.trackTempObject(sky);
          this.tweens.add({
            targets: sky,
            y: base.bossY - 54,
            duration: 185,
            ease: 'Quad.In',
            onComplete: () => {
              this.addSafeTimer(180, () => this.destroyTempObject(sky));
              if (token !== this._actionToken || this.isBossDying) return;
              this.fsmState = STATES.IMPACT;
              const totalDmg = Number(payload.damage || skillMeta?.previewDmg || 22);
              this.applyBossHitReaction(totalDmg, payload, skillMeta.vfxHitAnim || 'vfx-thunder-burst-anim', '', base.bossY - 102);
            }
          });
        } else {
          this.fsmState = STATES.IMPACT;
          this.applyBossHitReaction(Number(payload.damage || skillMeta?.previewDmg || 22), payload, 'vfx-thunder-burst-anim');
        }
      });

      this.finishSkillToIdle(token, 640);
    }

    // Profile 7 & 8: SHIELD_CAST & SELF_HEAL (Self Support around Hero)
    playSupportSkillSequence(token, skillMeta, payload = {}, profile = 'SHIELD_CAST') {
      const base = this.getBaseCoords();
      this._lastHeroMovedX = 0;
      const heroCfg = this.getHeroConfig(this.battleState.unitCode);
      const guardMode = skillMeta.heroAnim || (profile === 'SELF_HEAL' ? 'cast' : 'guard');
      const guardMeta = heroCfg[guardMode] || heroCfg.guard || { frames: 6, rate: 9, hitFrame: 2 };
      const animRate = Math.max(1, Number(guardMeta.rate || 8));
      const totalFrames = Math.max(1, Number(guardMeta.frames || 6));
      const animMs = Math.max(460, Math.round((totalFrames / animRate) * 1000));
      const hitMs = Math.max(90, Math.round((Number(guardMeta.hitFrame ?? 2) / animRate) * 1000));

      this.fsmState = STATES.GUARD;
      this.clearHeroAnimListeners();
      let secondaryFired = false;

      const fireSecondary = () => {
        if (secondaryFired || token !== this._actionToken) return;
        secondaryFired = true;
        if (skillMeta.vfxHitAnim) {
          this.spawnPooledVfx(skillMeta.vfxHitAnim, base.heroX, base.heroY - 42, 2.2, false);
        }
        const floatMsg = skillMeta.healHp
          ? `+${skillMeta.healHp} HP`
          : (skillMeta.mitigationPct ? `GUARD -${skillMeta.mitigationPct}%` : '');
        if (floatMsg) {
          this.spawnFloatingText(floatMsg, base.heroX, base.heroY - 96, skillMeta.healHp ? '#4ade80' : '#93c5fd', true);
        }
      };

      const resolvedKey = this.playHeroAnimSafe(guardMode);
      this.playCastAnticipationTween();
      this.onHeroAnimEvent('animationupdate', (anim, frame) => {
        if (token !== this._actionToken || !anim || anim.key !== resolvedKey) return;
        const zeroIdx = Math.max(0, Number(frame && frame.index ? frame.index - 1 : 0));
        if (zeroIdx >= Number(guardMeta.hitFrame ?? 2)) fireSecondary();
      });

      const primaryVfx = skillMeta.vfxAnim || (profile === 'SELF_HEAL' ? 'vfx-pvfx-holy-heal' : 'vfx-pvfx-shield-bubble');
      this.spawnPooledVfx(primaryVfx, base.heroX, base.heroY - 50, Number(skillMeta.vfxScale || 2.3), false);
      this.addSafeTimer(hitMs, fireSecondary);
      this.addSafeTimer(animMs, () => {
        if (token !== this._actionToken) return;
        this.clearHeroAnimListeners();
        this.fsmState = STATES.IDLE;
        this.setBattleState({ heroMode: 'idle' });
      });
    }

    // Profile 10: ULTIMATE (Dramatic Vignette + Summon Magic Circle + SubProfile Burst)
    playUltimateSequence(token, skillMeta, payload) {
      const cfg = window.RaidPhaserConfig;
      const base = this.getBaseCoords();
      this._lastHeroMovedX = 0;
      const reduced = this.isReducedMotion();

      this.fsmState = STATES.ATTACK;
      this.playHeroAnimSafe(skillMeta.heroAnim || 'attack2');

      if (!reduced) {
        const dim = this.add.rectangle(cfg.canvasWidth / 2, cfg.canvasHeight / 2, cfg.canvasWidth, cfg.canvasHeight, 0x0c0705, 0.42).setDepth(3);
        this.trackTempObject(dim);
        this.tweens.add({ targets: dim, alpha: 0, duration: 720, onComplete: () => this.destroyTempObject(dim) });
      }

      this.spawnPooledVfx(skillMeta.vfxExtraAnim || 'vfx-pvfx-magic-circle', base.bossX, base.bossY - 46, 2.7, false);

      this.addSafeTimer(170, () => {
        if (token !== this._actionToken || this.isBossDying) return;
        const sub = skillMeta.subProfile || 'SKY_STRIKE';
        if (sub === 'PROJECTILE') {
          this.playProjectileSequence(token, skillMeta, payload, 1);
        } else if (sub === 'CHANNEL_BEAM') {
          this.playChannelBeamSequence(token, skillMeta, payload);
        } else {
          this.playSkyStrikeSequence(token, skillMeta, payload);
        }
      });
    }

    playBossTurnSequence(payload = {}) {
      if (!this.boss || this.isBossDying) return;
      if (this.isInLockedCombatState() || this.fsmState === STATES.GUARD) this.settleActiveActionImmediately();

      this._actionToken += 1;
      const token = this._actionToken;
      const base = this.getBaseCoords();
      const cfg = window.RaidPhaserConfig;
      const bossCfg = cfg.bosses[this.battleState.bossTheme] || cfg.bosses.crabby;
      const bossAtkMeta = bossCfg.attack || { frames: 4, rate: 10 };
      const atkFrameCount = Array.isArray(bossAtkMeta.frames) ? bossAtkMeta.frames.length : Number(bossAtkMeta.frames || 4);
      const bossAtkMs = Math.max(360, Math.round((atkFrameCount / Math.max(1, Number(bossAtkMeta.rate || 10))) * 1000));
      const reduced = this.isReducedMotion();
      const bossDamage = Number(payload?.bossDamage || 0);

      this.fsmState = STATES.HURT;
      this.setBattleState({ bossMode: 'attack' });

      const onHeroImpact = () => {
        if (token !== this._actionToken || this.isBossDying) return;
        this.boss.setPosition(base.bossX, base.bossY);
        if (this.bossShadow) this.bossShadow.setPosition(base.bossX, base.bossY + 2);
        this.triggerCameraShake(110, 0.0028);
        if (!reduced) {
          this.spawnPooledVfx('vfx-ring-ember-anim', base.heroX + 18, base.heroY - 48, 2.2, true);
        } else {
          const hitRing = this.trackTempObject(this.add.circle(base.heroX, base.heroY - 54, 42, 0xef4444, 0.14).setStrokeStyle(3, 0xf87171, 0.9).setDepth(20));
          this.addSafeTimer(240, () => this.destroyTempObject(hitRing));
        }
        if (bossDamage > 0) {
          this.spawnFloatingText(`-${bossDamage} HP`, base.heroX, base.heroY - 98, '#fca5a5', true);
        }
        if (this.hero) {
          this.hero.setTint(0xff9999);
          if (reduced) {
            this.addSafeTimer(200, () => {
              if (token === this._actionToken && this.hero) this.hero.clearTint();
            });
          } else {
            this.tweens.add({
              targets: this.hero,
              x: base.heroX - 8,
              duration: 75,
              yoyo: true,
              onComplete: () => {
                if (this.hero) {
                  this.hero.clearTint();
                  this.hero.x = base.heroX;
                }
              }
            });
          }
        }
        this.addSafeTimer(90, () => {
          if (token !== this._actionToken || this.isBossDying) return;
          this.setBattleState({ bossMode: 'idle', heroMode: 'guard' });
        });
        this.addSafeTimer(reduced ? 240 : bossAtkMs, () => {
          if (token !== this._actionToken || this.isBossDying) return;
          this.fsmState = STATES.IDLE;
          this.setBattleState({ heroMode: 'idle' });
        });
      };

      this.tweens.killTweensOf(this.boss);
      if (reduced) {
        this.addSafeTimer(40, onHeroImpact);
        return;
      }
      this.tweens.add({
        targets: this.boss,
        x: base.bossX - 42,
        y: base.bossY,
        duration: 160,
        yoyo: true,
        ease: 'Quad.Out',
        onUpdate: () => { if (this.bossShadow) this.bossShadow.setPosition(this.boss.x, base.bossY + 2); },
        onComplete: onHeroImpact
      });
    }

    showHitFlash(opts = {}) {
      const reduced = this.isReducedMotion();
      const base = this.getBaseCoords();
      const tier = opts?.tier || 'SMALL';
      const fxX = Number.isFinite(opts?.x) ? opts.x : base.bossX;
      const fxY = Number.isFinite(opts?.y) ? opts.y : (base.bossY - 56);

      const palette = {
        RESISTED: { fill: 0xf59e0b, stroke: 0xfef3c7, r: 44 },
        SMALL: { fill: 0xfff5df, stroke: 0xfde68a, r: 42 },
        MEDIUM: { fill: 0x38bdf8, stroke: 0xe0f2fe, r: 52 },
        LARGE: { fill: 0x22d3ee, stroke: 0xfef08a, r: 62 }
      }[tier] || { fill: 0xfff5df, stroke: 0xfde68a, r: 42 };

      // Compact localized target ring (photosensitivity-safe: well below WCAG 2.3.1 11% area threshold)
      if (reduced) {
        this._lastShakeTriggered = false;
        const staticMark = this.trackTempObject(
          this.add.circle(fxX, fxY, palette.r, palette.fill, 0.14).setStrokeStyle(3, palette.stroke, 0.9).setDepth(20)
        );
        this.addSafeTimer(200, () => this.destroyTempObject(staticMark));
        return;
      }

      const ring = this.trackTempObject(
        this.add.circle(fxX, fxY, palette.r * 0.72, palette.fill, 0.22).setStrokeStyle(3, palette.stroke, 0.92).setDepth(20)
      );
      this.tweens.add({
        targets: ring,
        scaleX: tier === 'LARGE' ? 1.55 : 1.28,
        scaleY: tier === 'LARGE' ? 1.55 : 1.28,
        alpha: 0,
        duration: tier === 'LARGE' ? 240 : 150,
        ease: 'Cubic.Out',
        onComplete: () => this.destroyTempObject(ring)
      });

      // Reserve camera shake strictly for consequential beats (Medium / Large); never on Routine or Resisted hits
      if (tier === 'LARGE') {
        this.triggerCameraShake(140, 0.0042);
      } else if (tier === 'MEDIUM') {
        this.triggerCameraShake(95, 0.002);
      } else {
        this._lastShakeTriggered = false;
      }
    }

    playBossDeathSequence() {
      if (!this.boss) return;
      this._actionToken += 1;
      this.isBossDying = true;
      this.fsmState = STATES.DEATH;
      this.clearAllTimers();
      this.clearHeroAnimListeners();
      this.cleanupTempObjects();
      this.stopBossTimer();
      if (this.hero) {
        this.tweens.killTweensOf(this.hero);
        if (this.hero.anims?.isPaused) this.hero.anims.resume();
      }
      this.tweens.killTweensOf(this.boss);
      if (this.boss.anims?.isPaused) this.boss.anims.resume();
      this.tweens.killTweensOf(this.bossShadow);

      const base = this.getBaseCoords();
      const reduced = this.isReducedMotion();
      this._lastImpactTier = 'LARGE';
      if (!reduced) {
        this.spawnPooledVfx('vfx-fire-burst-anim', this.boss.x, this.boss.y - 36, 2.6, false);
        this.spawnPooledVfx('fx-explosion-anim', this.boss.x, this.boss.y - 24, 1.5, false);
      }
      this.triggerCameraShake(220, 0.0055);

      this.tweens.add({
        targets: [this.boss, this.bossShadow],
        alpha: 0,
        scaleY: reduced ? this.boss.scaleY : 0,
        duration: reduced ? 160 : 620,
        ease: 'Quad.In',
        onComplete: () => {
          this.stopBossTimer();
          if (this.boss) this.boss.visible = false;
          if (this.bossShadow) this.bossShadow.visible = false;
          this.fsmState = STATES.VICTORY;
          if (this.hero) {
            this.hero.setPosition(base.heroX, base.heroY);
            this.heroShadow.setPosition(base.heroX, base.heroY + 2);
          }
          this.setBattleState({ heroMode: 'guard' });
        }
      });
    }

    playBossSpawnSequence(payload = {}) {
      this.isBossDying = false;
      this.spawnActors();
      const base = this.getBaseCoords();
      const rarity = String(this.battleState.bossRarity || 'NORMAL').toUpperCase();
      const isMajorBoss = rarity === 'CHAPTER_BOSS' || rarity === 'GUARDIAN' || Boolean(payload?.dramatic);
      const reduced = this.isReducedMotion();
      if (isMajorBoss && !reduced) {
        const cfg = window.RaidPhaserConfig;
        const dim = this.add.rectangle(cfg.canvasWidth / 2, cfg.canvasHeight / 2, cfg.canvasWidth, cfg.canvasHeight, 0x0c0705, 0.48).setDepth(3);
        this.trackTempObject(dim);
        this.tweens.add({ targets: dim, alpha: 0, duration: 920, ease: 'Quad.Out', onComplete: () => this.destroyTempObject(dim) });
        this.spawnPooledVfx('vfx-ring-arcane-anim', base.bossX, base.bossY - 46, 2.8, false);
        if (rarity === 'CHAPTER_BOSS') {
          this.spawnPooledVfx('vfx-fire-burst-anim', base.bossX, base.bossY - 52, 2.4, false);
        }
      } else {
        this.spawnPooledVfx('vfx-dash-mono-anim', base.bossX, base.bossY - 20, 2.0, true);
      }
      if (this.boss) {
        const finalScale = this.getEffectiveBossScale(this.battleState.bossTheme);
        this.boss.alpha = 0;
        this.boss.scaleY = 0;
        this.boss.visible = true;
        if (this.bossShadow) {
          this.bossShadow.visible = true;
          this.bossShadow.alpha = 0;
          this.tweens.add({ targets: this.bossShadow, alpha: 0.28, duration: reduced ? 120 : 460 });
        }
        this.tweens.add({
          targets: this.boss,
          alpha: 1,
          scaleY: finalScale,
          duration: reduced ? 120 : (isMajorBoss ? 680 : 460),
          ease: 'Back.Out'
        });
      }
    }

    playDodgeSequence() {
      if (!this.hero) return;
      const base = this.getBaseCoords();
      const reduced = this.isReducedMotion();
      window.LexRaidSound?.playDodgeWhoosh?.();
      this.spawnFloatingText('EVADE!', base.heroX - 18, base.heroY - 96, '#7DD3FC', true);
      if (reduced) {
        const ring = this.trackTempObject(this.add.circle(base.heroX, base.heroY - 48, 38, 0x38bdf8, 0.16).setStrokeStyle(3, 0x7dd3fc, 0.9).setDepth(20));
        this.addSafeTimer(240, () => this.destroyTempObject(ring));
        return;
      }
      this.spawnPooledVfx('vfx-dash-mono-anim', base.heroX + 16, base.heroY - 12, 2.2, true);
      // 4 cyan-gold ghost after-images trailing behind dash
      for (let i = 1; i <= 4; i++) {
        const ghost = this.trackTempObject(
          this.add.sprite(base.heroX - i * 15, base.heroY, this.hero.texture.key, this.hero.frame?.name)
            .setOrigin(this.hero.originX, this.hero.originY)
            .setScale(this.hero.scaleX, this.hero.scaleY)
            .setTint(0x7dd3fc)
            .setAlpha(0.55 - i * 0.1)
            .setDepth(4)
        );
        this.tweens.add({
          targets: ghost,
          alpha: 0,
          x: ghost.x - 18,
          duration: 240 + i * 45,
          onComplete: () => this.destroyTempObject(ghost)
        });
      }
      this.tweens.killTweensOf(this.hero);
      this.tweens.add({
        targets: this.hero,
        x: base.heroX - 64,
        duration: 150,
        yoyo: true,
        ease: 'Quad.Out',
        onUpdate: () => { if (this.heroShadow) this.heroShadow.setPosition(this.hero.x, base.heroY + 2); },
        onComplete: () => {
          if (this.hero) this.hero.x = base.heroX;
          if (this.heroShadow) this.heroShadow.setPosition(base.heroX, base.heroY + 2);
        }
      });
    }

    setAscendedForm(payload = {}) {
      const active = Boolean(payload?.ascendedActive);
      const base = this.getBaseCoords();
      if (this.ascendedAura) {
        this.destroyTempObject(this.ascendedAura);
        this.ascendedAura = null;
      }
      if (!active) {
        if (this.hero) this.hero.clearTint();
        return;
      }
      if (this.hero) {
        this.hero.setTint(0xfef08a);
      }
      const aura = this.trackTempObject(
        this.add.ellipse(base.heroX, base.heroY + 2, 134, 28, 0xfbbf24, 0.24)
          .setStrokeStyle(3, 0xfef08a, 0.92)
          .setDepth(3)
      );
      this.ascendedAura = aura;
      if (!this.isReducedMotion()) {
        this.tweens.add({
          targets: aura,
          scaleX: 1.12,
          scaleY: 1.18,
          alpha: 0.48,
          duration: 620,
          yoyo: true,
          repeat: -1
        });
      }
      const turns = Number(payload?.turnsLeft || 3);
      this.spawnFloatingText(`★ THÁNH KỴ SĨ (${turns}T)`, base.heroX, base.heroY - 112, '#FEF08A', true);
    }
  }

  window.RaidBattleScene = BattleScene;
  window.RAID_BATTLE_STATES = STATES;
})();
