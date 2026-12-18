(function () {
  const seq = (count, pattern) => Array.from({ length: count }, (_, i) => pattern(i + 1));

  window.RaidPhaserConfig = {
    canvasWidth: 960,
    canvasHeight: 360,
    groundY: 302,
    heroScale: 1.56,
    heroX: 300,
    heroY: 302,
    bossX: 660,
    bossY: 302,
    rarityScales: {
      NORMAL: 1.0,
      ELITE: 1.22,
      GUARDIAN: 1.38,
      CHAPTER_BOSS: 1.56
    },
    backgroundKey: 'raid-bg',
    backgroundUrl: '/ui/assets/backgrounds/worlds/mountain-dusk/mountain-dusk-a.png',
    biomeStages: {
      forest: '/ui/assets/backgrounds/worlds/tall-forest/forest-preview.png',
      dusk: '/ui/assets/backgrounds/worlds/mountain-dusk/mountain-dusk-a.png',
      canyon: '/ui/assets/backgrounds/worlds/mountain-dusk/mountain-dusk-b.png',
      town: '/ui/assets/backgrounds/worlds/gothicvania-town/environment-preview.png'
    },
    heroes: {
      warrior: {
        frameWidth: 192,
        frameHeight: 192,
        scale: 1.56,
        battleY: 302,
        battleOffsetX: -4,
        originX: 0.5,
        originY: 0.7135, // 137 / 192
        shadowScale: 1.35,
        previewScale: 1.4,
        portrait: '/ui/assets/ui/avatars/portrait-hero-warrior.png',
        idle: { url: '/ui/assets/units/warrior/idle.png', frames: 8, rate: 8 },
        run: { url: '/ui/assets/units/warrior/run.png', frames: 6, rate: 10 },
        attack: { url: '/ui/assets/units/warrior/attack.png', frames: 4, rate: 10, hitFrame: 2 },
        attack2: { url: '/ui/assets/sprites/tiny-swords/Warrior_Attack2.png', frames: 4, rate: 11, hitFrame: 2 },
        cast: { url: '/ui/assets/units/warrior/cast.png', frames: 6, rate: 11, hitFrame: 3 },
        guard: { url: '/ui/assets/units/warrior/guard.png', frames: 6, rate: 9, hitFrame: 2 }
      },
      lancer: {
        frameWidth: 192,
        frameHeight: 192,
        scale: 1.50,
        battleY: 302,
        battleOffsetX: -2,
        originX: 0.5,
        originY: 0.9271, // 178 / 192
        shadowScale: 1.3,
        previewScale: 1.35,
        portrait: '/ui/assets/ui/avatars/portrait-hero-lancer.png',
        idle: { url: '/ui/assets/units/lancer/normalized/idle.png', frames: 12, rate: 10 },
        run: { url: '/ui/assets/units/lancer/normalized/run.png', frames: 6, rate: 12 },
        attack: { url: '/ui/assets/units/lancer/normalized/attack_smooth.png', frames: 6, rate: 13, hitFrame: 3 },
        attack2: { url: '/ui/assets/units/lancer/normalized/attack_smooth.png', frames: 6, rate: 15, hitFrame: 3 },
        cast: { url: '/ui/assets/units/lancer/normalized/cast.png', frames: 6, rate: 11, hitFrame: 3 },
        guard: { url: '/ui/assets/units/lancer/normalized/guard.png', frames: 6, rate: 9, hitFrame: 2 }
      },
      archer: {
        frameWidth: 192,
        frameHeight: 192,
        scale: 1.56,
        battleY: 302,
        battleOffsetX: 2,
        originX: 0.5,
        originY: 0.7083, // 136 / 192
        shadowScale: 1.35,
        previewScale: 1.4,
        portrait: '/ui/assets/ui/avatars/portrait-hero-archer.png',
        idle: { url: '/ui/assets/units/archer/idle.png', frames: 6, rate: 8 },
        run: { url: '/ui/assets/units/archer/run.png', frames: 4, rate: 10 },
        attack: { url: '/ui/assets/units/archer/attack.png', frames: 8, rate: 13, hitFrame: 5 },
        attack2: { url: '/ui/assets/units/archer/attack.png', frames: 8, rate: 15, hitFrame: 5 },
        cast: { url: '/ui/assets/units/archer/cast.png', frames: 6, rate: 11, hitFrame: 3 },
        guard: { url: '/ui/assets/units/archer/cast.png', frames: 6, rate: 10, hitFrame: 3 }
      },
      arcane_mage: {
        frameWidth: 210,
        frameHeight: 180,
        scale: 1.48,
        battleY: 302,
        battleOffsetX: 0,
        originX: 0.5,
        originY: 0.9222, // 166 / 180
        shadowScale: 1.35,
        previewScale: 1.32,
        portrait: '/ui/assets/ui/avatars/portrait-hero-arcane_mage.png',
        idle: { url: '/ui/assets/units/arcane_mage/idle.png', frames: 6, rate: 8 },
        run: { url: '/ui/assets/units/arcane_mage/run.png', frames: 7, rate: 12 },
        jump: { url: '/ui/assets/units/arcane_mage/jump.png', frames: 6, rate: 10 },
        attack: { url: '/ui/assets/units/arcane_mage/attack1.png', frames: 4, rate: 12, hitFrame: 2 },
        attack2: { url: '/ui/assets/units/arcane_mage/attack2.png', frames: 4, rate: 14, hitFrame: 2 },
        attack3: { url: '/ui/assets/units/arcane_mage/attack3.png', frames: 4, rate: 10, hitFrame: 2 },
        cast: { url: '/ui/assets/units/arcane_mage/cast.png', frames: 6, rate: 11, hitFrame: 3 },
        guard: { url: '/ui/assets/units/arcane_mage/drink.png', frames: 6, rate: 9, hitFrame: 3 },
        hit: { url: '/ui/assets/units/arcane_mage/hit.png', frames: 4, rate: 10 },
        death: { url: '/ui/assets/units/arcane_mage/death.png', frames: 7, rate: 10 }
      }
    },
    vfx: {
      'vfx-slash': { url: '/ui/assets/effects/vfx/fx-slash-clean.png', fw: 80, fh: 64, anims: {
        'vfx-slash-side': { start: 0, end: 6, rate: 18 },
        'vfx-slash-down': { start: 8, end: 14, rate: 18 },
        'vfx-slash-spin': { start: 16, end: 24, rate: 20 },
        'vfx-slash-hit': { start: 26, end: 29, rate: 18 }
      } },
      'vfx-spark-ember': { url: '/ui/assets/effects/vfx/hit_spark_ember.png', fw: 32, fh: 32, anims: { 'vfx-spark-ember-anim': { start: 0, end: 5, rate: 16 } } },
      'vfx-spark-frost': { url: '/ui/assets/effects/vfx/hit_spark_frost.png', fw: 32, fh: 32, anims: { 'vfx-spark-frost-anim': { start: 0, end: 5, rate: 16 } } },
      'vfx-spark-arcane': { url: '/ui/assets/effects/vfx/hit_spark_arcane.png', fw: 32, fh: 32, anims: { 'vfx-spark-arcane-anim': { start: 0, end: 5, rate: 16 } } },
      'vfx-ring-ember': { url: '/ui/assets/effects/vfx/impact_ring_ember.png', fw: 32, fh: 32, anims: { 'vfx-ring-ember-anim': { start: 0, end: 6, rate: 16 } } },
      'vfx-ring-frost': { url: '/ui/assets/effects/vfx/impact_ring_frost.png', fw: 32, fh: 32, anims: { 'vfx-ring-frost-anim': { start: 0, end: 6, rate: 16 } } },
      'vfx-ring-arcane': { url: '/ui/assets/effects/vfx/impact_ring_arcane.png', fw: 32, fh: 32, anims: { 'vfx-ring-arcane-anim': { start: 0, end: 6, rate: 16 } } },
      'vfx-heal-frost': { url: '/ui/assets/effects/vfx/heal_plus_frost.png', fw: 32, fh: 32, anims: { 'vfx-heal-frost-anim': { start: 0, end: 7, rate: 14 } } },
      'vfx-parry-frost': { url: '/ui/assets/effects/vfx/parry_flash_frost.png', fw: 32, fh: 32, anims: { 'vfx-parry-frost-anim': { start: 0, end: 5, rate: 16 } } },
      'vfx-dash-mono': { url: '/ui/assets/effects/vfx/dash_dust_mono.png', fw: 32, fh: 32, anims: { 'vfx-dash-mono-anim': { start: 0, end: 7, rate: 16 } } },
      'vfx-fire-burst': { url: '/ui/assets/effects/vfx/fire_explosion_64x64.png', fw: 64, fh: 64, anims: { 'vfx-fire-burst-anim': { start: 0, end: 11, rate: 16 } } },
      'vfx-ice-spikes': { url: '/ui/assets/effects/vfx/ice_spikes_64x64.png', fw: 64, fh: 64, anims: { 'vfx-ice-spikes-anim': { start: 0, end: 9, rate: 14 } } },
      'vfx-thunder-burst': { url: '/ui/assets/effects/vfx/thunder_burst_64x64.png', fw: 64, fh: 64, anims: { 'vfx-thunder-burst-anim': { start: 0, end: 8, rate: 15 } } },
      'vfx-acid-splash': { url: '/ui/assets/effects/vfx/acid_splash_64x64.png', fw: 64, fh: 64, anims: { 'vfx-acid-splash-anim': { start: 0, end: 9, rate: 14 } } },
      'fx-explosion': { url: '/ui/assets/ui/fx/explosion_01.png', fw: 192, fh: 192, anims: { 'fx-explosion-anim': { start: 0, end: 7, rate: 12 } } },
      'pvfx-arcane-beam': { lazy: true, url: '/ui/assets/effects/vfx/p5/pvfx-arcane-beam.png', fw: 168, fh: 64, anims: { 'vfx-pvfx-arcane-beam': { start: 0, end: 7, rate: 13 } } },
      'pvfx-magic-circle': { lazy: true, url: '/ui/assets/effects/vfx/p5/pvfx-magic-circle.png', fw: 96, fh: 64, anims: { 'vfx-pvfx-magic-circle': { start: 0, end: 19, rate: 14 } } },
      'pvfx-blink-dash': { lazy: true, url: '/ui/assets/effects/vfx/p5/pvfx-blink-dash.png', fw: 128, fh: 48, anims: { 'vfx-pvfx-blink-dash': { start: 0, end: 21, rate: 18 } } },
      'pvfx-rune-trap': { lazy: true, url: '/ui/assets/effects/vfx/p5/pvfx-rune-trap.png', fw: 64, fh: 48, anims: { 'vfx-pvfx-rune-trap': { start: 0, end: 18, rate: 15 } } },
      'pvfx-holy-cast': { lazy: true, url: '/ui/assets/effects/vfx/p5/pvfx-holy-cast.png', fw: 64, fh: 64, anims: { 'vfx-pvfx-holy-cast': { start: 0, end: 15, rate: 16 } } },
      'pvfx-holy-heal': { lazy: true, url: '/ui/assets/effects/vfx/p5/pvfx-holy-heal.png', fw: 64, fh: 96, anims: { 'vfx-pvfx-holy-heal': { start: 0, end: 20, rate: 14 } } },
      'pvfx-holy-sword-fall': { lazy: true, url: '/ui/assets/effects/vfx/p5/pvfx-holy-sword-fall.png', fw: 104, fh: 112, anims: { 'vfx-pvfx-holy-sword-fall': { start: 0, end: 13, rate: 16 } } },
      'pvfx-divine-beam': { lazy: true, url: '/ui/assets/effects/vfx/p5/pvfx-divine-beam.png', fw: 48, fh: 96, anims: { 'vfx-pvfx-divine-beam': { start: 0, end: 18, rate: 15 } } },
      'pvfx-shield-bubble': { lazy: true, url: '/ui/assets/effects/vfx/p5/pvfx-shield-bubble.png', fw: 72, fh: 88, anims: { 'vfx-pvfx-shield-bubble': { start: 0, end: 15, rate: 14 } } },
      'pvfx-meteor-strike': { lazy: true, url: '/ui/assets/effects/vfx/p5/pvfx-meteor-strike.png', fw: 96, fh: 96, anims: { 'vfx-pvfx-meteor-strike': { start: 0, end: 25, rate: 16 } } },
      'pvfx-ground-slam': { lazy: true, url: '/ui/assets/effects/vfx/p5/pvfx-ground-slam.png', fw: 128, fh: 64, anims: { 'vfx-pvfx-ground-slam': { start: 0, end: 18, rate: 15 } } },
      'pvfx-unlock-burst': { lazy: true, url: '/ui/assets/effects/vfx/p5/pvfx-unlock-burst.png', fw: 64, fh: 96, anims: { 'vfx-pvfx-unlock-burst': { start: 0, end: 19, rate: 14 } } },
      'proj-steel': { lazy: true, url: '/ui/assets/effects/vfx/p5/proj-steel-64.png', fw: 64, fh: 64, anims: { 'vfx-proj-steel': { start: 0, end: 7, rate: 14 } } },
      'proj-arcane': { lazy: true, url: '/ui/assets/effects/vfx/p5/proj-arcane-64.png', fw: 64, fh: 64, anims: { 'vfx-proj-arcane': { start: 0, end: 7, rate: 14 } } },
      'proj-plasma': { lazy: true, url: '/ui/assets/effects/vfx/p5/proj-plasma-64.png', fw: 64, fh: 64, anims: { 'vfx-proj-plasma': { start: 0, end: 7, rate: 14 } } },
      'impact-steel': { lazy: true, url: '/ui/assets/effects/vfx/p5/impact-steel-64.png', fw: 64, fh: 64, anims: { 'vfx-impact-steel': { start: 0, end: 7, rate: 16 } } },
      'impact-arcane': { lazy: true, url: '/ui/assets/effects/vfx/p5/impact-arcane-64.png', fw: 64, fh: 64, anims: { 'vfx-impact-arcane': { start: 0, end: 7, rate: 16 } } },
      'spell-fireball': { lazy: true, url: '/ui/assets/effects/vfx/p5/spell-fireball-64.png', fw: 64, fh: 64, anims: { 'vfx-spell-fireball': { start: 0, end: 7, rate: 14 } } },
      'spell-fire-burst': { lazy: true, url: '/ui/assets/effects/vfx/p5/spell-fire-burst-64.png', fw: 64, fh: 64, anims: { 'vfx-spell-fire-burst': { start: 0, end: 9, rate: 15 } } },
      'spell-ice-shard': { lazy: true, url: '/ui/assets/effects/vfx/p5/spell-ice-shard-64.png', fw: 64, fh: 64, anims: { 'vfx-spell-ice-shard': { start: 0, end: 7, rate: 14 } } },
      'spell-ice-shatter': { lazy: true, url: '/ui/assets/effects/vfx/p5/spell-ice-shatter-64.png', fw: 64, fh: 64, anims: { 'vfx-spell-ice-shatter': { start: 0, end: 9, rate: 15 } } },
      'spell-spark-orb': { lazy: true, url: '/ui/assets/effects/vfx/p5/spell-spark-orb-64.png', fw: 64, fh: 64, anims: { 'vfx-spell-spark-orb': { start: 0, end: 7, rate: 14 } } },
      'spell-lightning-strike': { lazy: true, url: '/ui/assets/effects/vfx/p5/spell-lightning-strike-64.png', fw: 64, fh: 64, anims: { 'vfx-spell-lightning-strike': { start: 0, end: 9, rate: 15 } } },
      'spell-rune-ring': { lazy: true, url: '/ui/assets/effects/vfx/p5/spell-rune-ring-64.png', fw: 64, fh: 64, anims: { 'vfx-spell-rune-ring': { start: 0, end: 11, rate: 14 } } }
    },
    knightSkills: [
      { id: 'knight_slash', name: 'Knight Slash', deckGroup: 'knight', icon: '/ui/assets/ui/kibyra/icon17.png', manaCost: 0, cooldown: 0, heroAnim: 'attack', vfxAnim: 'vfx-slash-side', vfxScale: 2.2, vfxHitAnim: 'vfx-spark-ember-anim', allowedHeroes: ['warrior'], previewDmg: 14, desc: 'Nhát chém hiệp sĩ chuẩn mực kèm tia lửa công kích (Warrior).' },
      { id: 'heavy_slash', name: 'Heavy Slash', deckGroup: 'knight', icon: '/ui/assets/ui/kibyra/icon18.png', manaCost: 2, cooldown: 2, heroAnim: 'attack2', vfxAnim: 'vfx-slash-down', vfxScale: 2.5, vfxHitAnim: 'vfx-fire-burst-anim', hitStopMs: 45, allowedHeroes: ['warrior'], previewDmg: 20, desc: 'Bổ kiếm hạng nặng kích nổ hỏa diễm (+45% preview, Warrior).' },
      { id: 'royal_guard', name: 'Royal Guard', deckGroup: 'both', icon: '/ui/assets/ui/kibyra/icon19.png', manaCost: 1, cooldown: 2, heroAnim: 'guard', vfxAnim: 'vfx-parry-frost-anim', vfxScale: 2.8, vfxHitAnim: 'vfx-ring-frost-anim', selfTarget: true, allowedHeroes: ['warrior', 'lancer'], mitigationPct: 75, reflectDmg: 6, desc: 'Dựng khiên hoàng gia giảm 75% sát thương đòn boss kế & phản 6 băng.' },
      { id: 'blade_storm', name: 'Blade Storm', deckGroup: 'knight', icon: '/ui/assets/ui/kibyra/icon26.png', manaCost: 3, cooldown: 3, heroAnim: 'attack2', vfxAnim: 'vfx-slash-spin', vfxExtraAnim: 'vfx-slash-side', vfxScale: 2.6, vfxHitAnim: 'vfx-ring-ember-anim', allowedHeroes: ['warrior'], minCombo: 2, previewDmg: 18, desc: 'Xoáy kiếm đa vòng càn quét boss (Yêu cầu Combo >= x2, Warrior).' },
      { id: 'sacred_recovery', name: 'Sacred Recovery', deckGroup: 'both', icon: '/ui/assets/ui/kibyra/icon14.png', manaCost: 2, cooldown: 3, heroAnim: 'cast', vfxAnim: 'vfx-heal-frost-anim', vfxScale: 2.8, vfxHitAnim: 'vfx-ring-arcane-anim', selfTarget: true, allowedHeroes: ['warrior', 'lancer', 'archer', 'arcane_mage'], healHp: 18, desc: 'Hồi phục 18 sinh lực hiệp sĩ trong chế độ xem trước kỹ năng.' },
      { id: 'lexical_judgment', name: 'Lexical Judgment', deckGroup: 'both', icon: '/ui/assets/ui/kibyra/icon59.png', manaCost: 4, cooldown: 4, heroAnim: 'cast', vfxAnim: 'vfx-thunder-burst-anim', vfxExtraAnim: 'vfx-ring-arcane-anim', vfxScale: 2.6, vfxHitAnim: 'vfx-fire-burst-anim', hitStopMs: 55, allowedHeroes: ['warrior', 'lancer', 'archer', 'arcane_mage'], requiresCoreClue: true, previewDmg: 24, desc: 'Triệu hồi Thiên Lôi Ngôn Từ (Yêu cầu mở manh mối Core Word).' },
      { id: 'fire_blade', name: 'Fire Blade', deckGroup: 'spell', icon: '/ui/assets/ui/kibyra/icon11.png', manaCost: 2, cooldown: 2, heroAnim: 'attack2', vfxAnim: 'vfx-slash-side', vfxExtraAnim: 'vfx-spark-ember-anim', vfxScale: 2.5, vfxHitAnim: 'vfx-fire-burst-anim', allowedHeroes: ['warrior', 'lancer', 'archer'], previewDmg: 16, applyStatus: 'burn', statusTurns: 2, desc: 'Hỏa Kiếm 16 DMG + Thiêu đốt 2 lượt (-7 HP/lượt, khóa hồi Slime).' },
      { id: 'frost_seal', name: 'Frost Seal', deckGroup: 'spell', icon: '/ui/assets/ui/kibyra/icon27.png', manaCost: 2, cooldown: 3, heroAnim: 'cast', vfxAnim: 'vfx-ring-frost-anim', vfxExtraAnim: 'vfx-parry-frost-anim', vfxScale: 2.6, vfxHitAnim: 'vfx-ice-spikes-anim', isRemoteSpell: true, allowedHeroes: ['warrior', 'lancer', 'archer', 'arcane_mage'], previewDmg: 14, applyStatus: 'frost', statusTurns: 2, timeBonusSec: 4, desc: 'Ấn Băng 14 DMG, giảm 30% công địch 2 lượt & +4s thời gian lượt.' },
      { id: 'thunder_strike', name: 'Thunder Strike', deckGroup: 'spell', icon: '/ui/assets/ui/kibyra/icon57.png', manaCost: 3, cooldown: 3, heroAnim: 'cast', vfxAnim: 'vfx-thunder-burst-anim', vfxExtraAnim: 'vfx-spark-frost-anim', vfxScale: 2.7, vfxHitAnim: 'vfx-ring-arcane-anim', isRemoteSpell: true, hitStopMs: 50, allowedHeroes: ['warrior', 'lancer', 'archer', 'arcane_mage'], previewDmg: 16, shieldMultiplier: 2, applyStatus: 'stunOnBreak', desc: 'Lôi Kích gây x2 sát thương Shield & Choáng 1 lượt khi phá giáp.' }
    ],
    bosses: {
      captain: {
        label: 'Captain Clown Nose', scale: 3.2,
        portrait: '/ui/assets/ui/avatars/portrait-boss-captain.png',
        originX: 0.5, originY: 0.8,
        idle: { frames: seq(5, n => `/ui/assets/bosses/captain/boss-captain-idle-${String(n).padStart(2, '0')}.png`), rate: 8 },
        attack: { frames: seq(3, n => `/ui/assets/bosses/captain/boss-captain-attack-${String(n).padStart(2, '0')}.png`), rate: 10 },
        hit: { frames: seq(4, n => `/ui/assets/bosses/captain/boss-captain-hit-${String(n).padStart(2, '0')}.png`), rate: 10 }
      },
      crabby: {
        label: 'Crabby', scale: 3.5,
        portrait: '/ui/assets/ui/avatars/portrait-boss-crabby.png',
        originX: 0.5, originY: 0.9062,
        idle: { frames: seq(9, n => `/ui/assets/bosses/crabby/boss-crabby-idle-${String(n).padStart(2, '0')}.png`), rate: 10 },
        attack: { frames: seq(4, n => `/ui/assets/bosses/crabby/boss-crabby-attack-${String(n).padStart(2, '0')}.png`), rate: 12 },
        hit: { frames: seq(4, n => `/ui/assets/bosses/crabby/boss-crabby-hit-${String(n).padStart(2, '0')}.png`), rate: 12 }
      },
      fierce: {
        label: 'Fierce Tooth', scale: 3.8,
        portrait: '/ui/assets/ui/avatars/portrait-boss-fierce.png',
        originX: 0.5, originY: 0.9333,
        idle: { frames: seq(8, n => `/ui/assets/bosses/fierce/boss-fierce-idle-${String(n).padStart(2, '0')}.png`), rate: 10 },
        attack: { frames: seq(5, n => `/ui/assets/bosses/fierce/boss-fierce-attack-${String(n).padStart(2, '0')}.png`), rate: 12 },
        hit: { frames: seq(4, n => `/ui/assets/bosses/fierce/boss-fierce-hit-${String(n).padStart(2, '0')}.png`), rate: 12 }
      },
      pink: {
        label: 'Pink Star', scale: 3.8,
        portrait: '/ui/assets/ui/avatars/portrait-boss-pink.png',
        originX: 0.5, originY: 0.9667,
        idle: { frames: seq(8, n => `/ui/assets/bosses/pink/boss-pink-idle-${String(n).padStart(2, '0')}.png`), rate: 10 },
        attack: { frames: seq(4, n => `/ui/assets/bosses/pink/boss-pink-attack-${String(n).padStart(2, '0')}.png`), rate: 12 },
        hit: { frames: seq(4, n => `/ui/assets/bosses/pink/boss-pink-hit-${String(n).padStart(2, '0')}.png`), rate: 12 }
      },
      totem1: {
        label: 'Totem Head I', scale: 3.6,
        portrait: '/ui/assets/ui/avatars/portrait-boss-totem1.png',
        originX: 0.5, originY: 0.9688,
        idle: { frames: ['/ui/assets/bosses/totem1/boss-totem1-idle-01.png'], rate: 6 },
        attack: { frames: seq(6, n => `/ui/assets/bosses/totem1/boss-totem1-attack-${String(n).padStart(2, '0')}.png`), rate: 12 },
        hit: { frames: seq(4, n => `/ui/assets/bosses/totem1/boss-totem1-hit-${String(n).padStart(2, '0')}.png`), rate: 12 }
      },
      totem2: {
        label: 'Totem Head II', scale: 3.6,
        portrait: '/ui/assets/ui/avatars/portrait-boss-totem2.png',
        originX: 0.5, originY: 1.0,
        idle: { frames: ['/ui/assets/bosses/totem2/boss-totem2-idle-01.png'], rate: 6 },
        attack: { frames: seq(6, n => `/ui/assets/bosses/totem2/boss-totem2-attack-${String(n).padStart(2, '0')}.png`), rate: 12 },
        hit: { frames: seq(4, n => `/ui/assets/bosses/totem2/boss-totem2-hit-${String(n).padStart(2, '0')}.png`), rate: 12 }
      },
      totem3: {
        label: 'Totem Head III', scale: 3.6,
        portrait: '/ui/assets/ui/avatars/portrait-boss-totem3.png',
        originX: 0.5, originY: 1.0,
        idle: { frames: ['/ui/assets/bosses/totem3/boss-totem3-idle-01.png'], rate: 6 },
        attack: { frames: seq(6, n => `/ui/assets/bosses/totem3/boss-totem3-attack-${String(n).padStart(2, '0')}.png`), rate: 12 },
        hit: { frames: seq(4, n => `/ui/assets/bosses/totem3/boss-totem3-hit-${String(n).padStart(2, '0')}.png`), rate: 12 }
      },
      seashell: {
        label: 'Seashell', scale: 3.6,
        portrait: '/ui/assets/ui/avatars/portrait-boss-seashell.png',
        originX: 0.5, originY: 1.0,
        idle: { frames: ['/ui/assets/bosses/seashell/boss-seashell-idle-01.png'], rate: 6 },
        attack: { frames: seq(6, n => `/ui/assets/bosses/seashell/boss-seashell-attack-${String(n).padStart(2, '0')}.png`), rate: 12 },
        hit: { frames: seq(4, n => `/ui/assets/bosses/seashell/boss-seashell-hit-${String(n).padStart(2, '0')}.png`), rate: 12 }
      },
      cannon: {
        label: 'Cannon', scale: 3.6,
        portrait: '/ui/assets/ui/avatars/portrait-boss-cannon.png',
        originX: 0.5, originY: 1.0,
        idle: { frames: ['/ui/assets/bosses/cannon/boss-cannon-idle-01.png'], rate: 6 },
        attack: { frames: seq(6, n => `/ui/assets/bosses/cannon/boss-cannon-attack-${String(n).padStart(2, '0')}.png`), rate: 12 },
        hit: { frames: seq(4, n => `/ui/assets/bosses/cannon/boss-cannon-hit-${String(n).padStart(2, '0')}.png`), rate: 12 }
      },
      slime: {
        label: 'Verdant Slime (Preview)', scale: 3.8, isSheet: true, nativeFacingLeft: true,
        portrait: '/ui/assets/ui/avatars/portrait-boss-slime.png',
        originX: 0.5, originY: 0.9688,
        idle: { sheetUrl: '/ui/assets/monsters/slime/idle.png', fw: 32, fh: 32, frames: 4, rate: 7 },
        run: { sheetUrl: '/ui/assets/monsters/slime/run.png', fw: 32, fh: 32, frames: 6, rate: 10 },
        attack: { sheetUrl: '/ui/assets/monsters/slime/attack.png', fw: 32, fh: 32, frames: 6, rate: 12, hitFrame: 3 },
        hit: { sheetUrl: '/ui/assets/monsters/slime/hit.png', fw: 32, fh: 32, frames: 3, rate: 10 },
        death: { sheetUrl: '/ui/assets/monsters/slime/death.png', fw: 32, fh: 32, frames: 8, rate: 10 }
      },
      skeleton: {
        label: 'Cursed Skeleton (Preview)', scale: 3.9, isSheet: true, nativeFacingLeft: true,
        portrait: '/ui/assets/ui/avatars/portrait-boss-skeleton.png',
        originX: 0.5, originY: 1.0,
        idle: { sheetUrl: '/ui/assets/monsters/skeleton/idle.png', fw: 32, fh: 32, frames: 4, rate: 7 },
        run: { sheetUrl: '/ui/assets/monsters/skeleton/run.png', fw: 32, fh: 32, frames: 6, rate: 10 },
        attack: { sheetUrl: '/ui/assets/monsters/skeleton/attack.png', fw: 32, fh: 32, frames: 6, rate: 12, hitFrame: 3 },
        hit: { sheetUrl: '/ui/assets/monsters/skeleton/hit.png', fw: 32, fh: 32, frames: 3, rate: 10 },
        death: { sheetUrl: '/ui/assets/monsters/skeleton/death.png', fw: 32, fh: 32, frames: 8, rate: 10 }
      }
    },
    bossOrder: ['crabby', 'fierce', 'pink', 'captain', 'totem1', 'totem2', 'totem3', 'seashell', 'cannon'],
    previewBossOrder: ['crabby', 'fierce', 'pink', 'captain', 'totem1', 'totem2', 'totem3', 'seashell', 'cannon', 'slime', 'skeleton']
  };
})();
