/* js/cave.js — 바닷가 해식동굴 탐험 엔진 (스타듀 밸리 광산 × 핀과 해골들 조합·강화 프로토타입)
 *
 * 규칙:
 *  - DOM 없음 (순수 로직 · Node 단위 테스트 tools/test-cave.js 로 검증 가능)
 *  - AI 생성 이미지 / 이모지 0개 — 모든 아이콘·전투 연출은 코드 기반 벡터/Canvas/3D로 렌더
 *  - 저장: S.user.cave (기존 세이브 100% 하위 호환)
 */
var CAVE = (function () {
  'use strict';

  var MAX_FLOOR = 15;
  var ELEVATORS = [1, 6, 11];
  var MAX_UPGRADE = 5;

  var BIOMES = [
    { id: 'tide',    from: 1,  to: 5,  name: '조개 해식동굴', bg: '#21313e', bg2: '#334d5e', rock: '#5f7382', crystal: '#8bd8d2' },
    { id: 'coral',   from: 6,  to: 10, name: '산호 수정동굴', bg: '#2c223c', bg2: '#4b345c', rock: '#7d5776', crystal: '#f298a8' },
    { id: 'lantern', from: 11, to: 15, name: '심해 등불유적', bg: '#161e2e', bg2: '#263654', rock: '#4b5a74', crystal: '#f4c868' }
  ];

  var MATERIALS = {
    bone:       { id: 'bone',       name: '유목뼈',   color: '#efe3c8', accent: '#c9b490', stat: 'atk',  val: 2 },
    pebble:     { id: 'pebble',     name: '조약돌',   color: '#9aa8b8', accent: '#687686', stat: 'def',  val: 2 },
    flame_kelp: { id: 'flame_kelp', name: '불꽃해초', color: '#e66c48', accent: '#f6b856', stat: 'atk',  val: 2, elem: 'fire' },
    coral:      { id: 'coral',      name: '산호조각', color: '#e47c8c', accent: '#f6b8c0', stat: 'atk',  val: 3 },
    crystal:    { id: 'crystal',    name: '바다수정', color: '#6ec8d8', accent: '#c4f4fa', stat: 'def',  val: 3 },
    ice_shard:  { id: 'ice_shard',  name: '얼음수정', color: '#9ed2f6', accent: '#e6f6ff', stat: 'def',  val: 2, elem: 'ice' },
    luck_salt:  { id: 'luck_salt',  name: '행운소금', color: '#f2da7c', accent: '#fff4c4', stat: 'luck', val: 6 },
    obsidian:   { id: 'obsidian',   name: '흑요석',   color: '#4c4662', accent: '#9888c4', stat: 'atk',  val: 4 },
    pearl_core: { id: 'pearl_core', name: '진주핵',   color: '#f8ece4', accent: '#f2b8a8', stat: 'luck', val: 9, elem: 'tide' },
    brass:      { id: 'brass',      name: '고대황동', color: '#d8a64e', accent: '#fae096', stat: 'def',  val: 4 }
  };

  var GEAR = {
    /* 검 (무기) */
    wood_sword:      { id: 'wood_sword',      slot: 'weapon', name: '유목 검',       atk: 8,  def: 0, luck: 4,  hp: 0,  elem: null,   color: '#b88450', accent: '#e6c28e' },
    bone_dagger:     { id: 'bone_dagger',     slot: 'weapon', name: '뼈단검',        atk: 14, def: 0, luck: 12, hp: 0,  elem: null,   color: '#efe3c8', accent: '#c8a678' },
    coral_blade:     { id: 'coral_blade',     slot: 'weapon', name: '산호수정 검',   atk: 23, def: 0, luck: 10, hp: 0,  elem: 'fire', color: '#e66c6c', accent: '#f8c266' },
    pearl_spear:     { id: 'pearl_spear',     slot: 'weapon', name: '심해 진주창',   atk: 33, def: 2, luck: 14, hp: 0,  elem: 'ice',  color: '#7cd2e4', accent: '#f8ece4' },
    lantern_trident: { id: 'lantern_trident', slot: 'weapon', name: '등불 삼지창',   atk: 45, def: 3, luck: 20, hp: 10, elem: 'tide', color: '#e6b24c', accent: '#fff2b6' },
    /* 방패 */
    wood_shield:     { id: 'wood_shield',     slot: 'shield', name: '나무 방패',     atk: 0,  def: 4, luck: 0,  hp: 8,  elem: null,   color: '#9c6a3e', accent: '#d6ae76' },
    shell_shield:    { id: 'shell_shield',    slot: 'shield', name: '조개 방패',     atk: 0,  def: 10, luck: 4, hp: 18, elem: null,   color: '#f2c4b4', accent: '#fff0e4' },
    crystal_shield:  { id: 'crystal_shield',  slot: 'shield', name: '수정 파도방패', atk: 2,  def: 18, luck: 6, hp: 30, elem: 'ice',  color: '#6ec8d8', accent: '#d8f6fc', reflect: 6 },
    /* 부적 (장신구) */
    wish_bone:       { id: 'wish_bone',       slot: 'charm',  name: '행운 뼈부적',   atk: 2,  def: 2, luck: 20, hp: 12, elem: null,   color: '#f4dc86', accent: '#fff6d4' },
    lantern_charm:   { id: 'lantern_charm',   slot: 'charm',  name: '등불 수호부적', atk: 3,  def: 6, luck: 10, hp: 38, elem: 'tide', color: '#e8b654', accent: '#ffeec2' }
  };

  var FOODS = {
    spring_water: { id: 'spring_water', name: '맑은 샘물',   heal: 48, color: '#78ccf0', accent: '#d8f4ff' },
    sea_pie:      { id: 'sea_pie',      name: '바닷가 파이', heal: 90, color: '#e4a258', accent: '#f8dcb0' },
    power_tonic:  { id: 'power_tonic',  name: '힘 물약',     heal: 20, color: '#e2624c', accent: '#f8be72', infuse: { stat: 'atk', val: 5, elem: 'fire' } },
    guard_tonic:  { id: 'guard_tonic',  name: '방어 물약',   heal: 25, color: '#5ca4d8', accent: '#c4e8fc', infuse: { stat: 'def', val: 4, elem: 'ice' } }
  };

  /* 핀과 해골들식 2슬롯 조합 레시피 (순서 무관: A+B === B+A) */
  var RECIPES = [
    { id: 'r_bone_dagger',     a: 'bone',       b: 'pebble',       outKind: 'gear', outId: 'bone_dagger' },
    { id: 'r_coral_blade',     a: 'coral',      b: 'crystal',      outKind: 'gear', outId: 'coral_blade' },
    { id: 'r_pearl_spear',     a: 'crystal',    b: 'pearl_core',   outKind: 'gear', outId: 'pearl_spear' },
    { id: 'r_lantern_trident', a: 'obsidian',   b: 'pearl_core',   outKind: 'gear', outId: 'lantern_trident' },
    { id: 'r_shell_shield',    a: 'pebble',     b: 'coral',        outKind: 'gear', outId: 'shell_shield' },
    { id: 'r_crystal_shield',  a: 'crystal',    b: 'obsidian',     outKind: 'gear', outId: 'crystal_shield' },
    { id: 'r_wish_bone',       a: 'bone',       b: 'luck_salt',    outKind: 'gear', outId: 'wish_bone' },
    { id: 'r_lantern_charm',   a: 'brass',      b: 'pearl_core',   outKind: 'gear', outId: 'lantern_charm' },
    { id: 'r_spring_water',    a: 'flame_kelp', b: 'ice_shard',    outKind: 'food', outId: 'spring_water' },
    { id: 'r_sea_pie',         a: 'pebble',     b: 'spring_water', outKind: 'food', outId: 'sea_pie' },
    { id: 'r_power_tonic',     a: 'coral',      b: 'luck_salt',    outKind: 'food', outId: 'power_tonic' },
    { id: 'r_guard_tonic',     a: 'crystal',    b: 'spring_water', outKind: 'food', outId: 'guard_tonic' }
  ];

  var ENEMIES = {
    tide: [
      { id: 'skel_crab',  name: '유목 해골게', hp: 28, atk: 7,  def: 1, shape: 'crab',   color: '#e8dcc6', accent: '#7c5c42', drops: ['bone', 'pebble', 'flame_kelp'], shells: 2 },
      { id: 'mimic_shell',name: '소라 미믹',   hp: 34, atk: 8,  def: 2, shape: 'shell',  color: '#d88c82', accent: '#f4e4ce', drops: ['pebble', 'coral', 'bone'],      shells: 2 },
      { id: 'pebble_bug', name: '조약돌 소라', hp: 24, atk: 6,  def: 3, shape: 'urchin', color: '#8e9eb0', accent: '#c8d6e4', drops: ['pebble', 'luck_salt', 'ice_shard'], shells: 2 }
    ],
    coral: [
      { id: 'coral_golem',name: '산호 골렘',   hp: 56, atk: 13, def: 4, shape: 'golem',  color: '#e07a8a', accent: '#f8d2b4', drops: ['coral', 'crystal', 'flame_kelp'], shells: 4 },
      { id: 'glow_jelly', name: '등불 해파리', hp: 46, atk: 14, def: 2, shape: 'jelly',  color: '#72cce0', accent: '#f4e898', drops: ['crystal', 'ice_shard', 'luck_salt'], shells: 4 },
      { id: 'sea_urchin', name: '가시 성게',   hp: 50, atk: 12, def: 5, shape: 'urchin', color: '#785a98', accent: '#d2a8f0', drops: ['coral', 'bone', 'obsidian'],      shells: 4 }
    ],
    lantern: [
      { id: 'iron_crab',   name: '심해 갑주게',   hp: 86,  atk: 19, def: 7, shape: 'crab',   color: '#525e78', accent: '#d8a64e', drops: ['obsidian', 'brass', 'crystal'],    shells: 6 },
      { id: 'drift_knight',name: '고대 유목기사', hp: 94,  atk: 21, def: 6, shape: 'golem',  color: '#745646', accent: '#f2c868', drops: ['bone', 'brass', 'pearl_core'],     shells: 6 },
      { id: 'star_jelly',  name: '별빛 해파리',   hp: 78,  atk: 22, def: 4, shape: 'jelly',  color: '#5c7cd4', accent: '#ffe694', drops: ['pearl_core', 'ice_shard', 'luck_salt'], shells: 6 }
    ]
  };

  var BOSSES = {
    5:  { id: 'boss_anchor', name: '큰 닻 해골게',     hp: 68,  atk: 12, def: 3, shape: 'crab',   color: '#e8d4b8', accent: '#c45848', drops: ['coral', 'crystal', 'bone'],        shells: 8,  boss: true },
    10: { id: 'boss_coral',  name: '수정 산호왕',      hp: 120, atk: 18, def: 6, shape: 'golem',  color: '#e66c84', accent: '#7ce2f0', drops: ['pearl_core', 'obsidian', 'brass'], shells: 14, boss: true },
    15: { id: 'boss_kraken', name: '심해 크라켄 토템', hp: 185, atk: 25, def: 8, shape: 'kraken', color: '#465884', accent: '#f6c858', drops: ['pearl_core', 'brass', 'obsidian'], shells: 24, boss: true }
  };

  function hash(n) {
    var x = (n | 0) ^ 0x9e3779b9;
    x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }

  function biomeOf(floor) {
    var f = Math.max(1, Math.min(MAX_FLOOR, floor | 0));
    for (var i = 0; i < BIOMES.length; i++) {
      if (f >= BIOMES[i].from && f <= BIOMES[i].to) return BIOMES[i];
    }
    return BIOMES[0];
  }

  function state(S) {
    if (!S || typeof S !== 'object') S = {};
    if (!S.user || typeof S.user !== 'object') S.user = {};
    var c = S.user.cave;
    if (!c || typeof c !== 'object') {
      c = S.user.cave = {
        v: 1,
        bestFloor: 1,
        elevators: [1],
        xp: 0,
        lv: 1,
        equip: { weapon: 'wood_sword', shield: 'wood_shield', charm: null },
        owned: { wood_sword: 1, wood_shield: 1 },
        upg: {},
        mats: { bone: 2, pebble: 2, flame_kelp: 1, ice_shard: 1 },
        foods: { spring_water: 2 },
        recipes: [],
        runs: 0,
        kills: 0
      };
    }
    if (!c.equip) c.equip = { weapon: 'wood_sword', shield: 'wood_shield', charm: null };
    if (!c.owned) c.owned = { wood_sword: 1, wood_shield: 1 };
    if (!c.owned.wood_sword) c.owned.wood_sword = 1;
    if (!c.owned.wood_shield) c.owned.wood_shield = 1;
    if (!c.equip.weapon || !GEAR[c.equip.weapon]) c.equip.weapon = 'wood_sword';
    if (!c.equip.shield || !GEAR[c.equip.shield]) c.equip.shield = 'wood_shield';
    if (!c.upg) c.upg = {};
    if (!c.mats) c.mats = {};
    if (!c.foods) c.foods = {};
    if (!Array.isArray(c.recipes)) c.recipes = [];
    if (!Array.isArray(c.elevators) || !c.elevators.length) c.elevators = [1];
    if (c.elevators.indexOf(1) < 0) c.elevators.unshift(1);
    c.bestFloor = Math.max(1, Math.min(MAX_FLOOR, c.bestFloor | 0));
    c.lv = Math.max(1, c.lv | 0);
    c.xp = Math.max(0, c.xp | 0);
    return c;
  }

  function gearStats(S, gid) {
    var base = GEAR[gid];
    if (!base) return null;
    var c = state(S);
    var u = c.upg[gid] || { lv: 0, atk: 0, def: 0, luck: 0, elem: null };
    return {
      id: base.id,
      slot: base.slot,
      name: base.name,
      lv: u.lv | 0,
      atk: base.atk + (u.atk | 0),
      def: base.def + (u.def | 0),
      luck: base.luck + (u.luck | 0),
      hp: base.hp | 0,
      reflect: base.reflect | 0,
      elem: u.elem || base.elem || null,
      color: base.color,
      accent: base.accent
    };
  }

  function heroStats(S) {
    var c = state(S);
    var w = gearStats(S, c.equip.weapon) || gearStats(S, 'wood_sword');
    var sh = gearStats(S, c.equip.shield) || gearStats(S, 'wood_shield');
    var ch = c.equip.charm ? gearStats(S, c.equip.charm) : null;
    var lv = c.lv || 1;
    return {
      lv: lv,
      xp: c.xp || 0,
      nextXp: lv * 35,
      maxHp: 56 + (lv - 1) * 10 + w.hp + sh.hp + (ch ? ch.hp : 0),
      atk: 4 + (lv - 1) * 2 + w.atk + sh.atk + (ch ? ch.atk : 0),
      def: 1 + Math.floor((lv - 1) * 0.8) + w.def + sh.def + (ch ? ch.def : 0),
      luck: Math.min(60, 6 + w.luck + sh.luck + (ch ? ch.luck : 0)),
      reflect: sh.reflect + (ch ? ch.reflect : 0),
      elem: w.elem || (ch ? ch.elem : null),
      weapon: w,
      shield: sh,
      charm: ch
    };
  }

  function grantXp(S, amt) {
    var c = state(S);
    c.xp += Math.max(0, amt | 0);
    var leveled = 0;
    while (c.xp >= c.lv * 35 && c.lv < 20) {
      c.xp -= c.lv * 35;
      c.lv += 1;
      leveled += 1;
    }
    return leveled;
  }

  function spawnEnemy(floor, nodeIdx, seed) {
    var bio = biomeOf(floor);
    var tpl;
    if (nodeIdx === 2 && BOSSES[floor]) {
      tpl = BOSSES[floor];
    } else {
      var pool = ENEMIES[bio.id] || ENEMIES.tide;
      var pick = Math.floor(hash(floor * 97 + nodeIdx * 31 + (seed | 0) * 13) * pool.length);
      tpl = pool[pick % pool.length];
    }
    var scale = 1 + ((floor - bio.from) * 0.14);
    var maxHp = Math.round(tpl.hp * (tpl.boss ? 1 : scale));
    var atk = Math.round(tpl.atk * (tpl.boss ? 1 : (1 + (floor - bio.from) * 0.10)));
    return {
      id: tpl.id,
      name: tpl.name,
      shape: tpl.shape,
      color: tpl.color,
      accent: tpl.accent,
      boss: !!tpl.boss,
      maxHp: maxHp,
      hp: maxHp,
      atk: atk,
      def: tpl.def,
      drops: tpl.drops.slice(),
      shells: tpl.shells,
      turn: 0,
      stun: 0,
      burn: 0,
      chill: 0,
      intent: 'attack'
    };
  }

  function nextIntent(enemy) {
    if (!enemy) return 'attack';
    if (enemy.stun > 0) return 'stun';
    var t = enemy.turn % 3;
    if (enemy.boss) return t === 1 ? 'heavy' : (t === 2 ? 'guard' : 'attack');
    return t === 2 ? 'heavy' : (t === 1 && enemy.def >= 4 ? 'guard' : 'attack');
  }

  function buildFloorNodes(floor, seed) {
    var isBoss = !!BOSSES[floor];
    return [
      { kind: 'battle', done: false, enemy: spawnEnemy(floor, 0, seed) },
      { kind: 'mine',   done: false, hitsLeft: 3, maxHits: 3, biome: biomeOf(floor).id },
      { kind: isBoss ? 'boss' : 'battle', done: false, enemy: spawnEnemy(floor, 2, seed + 7) }
    ];
  }

  function startRun(S, floorOpt, seedOpt) {
    var c = state(S);
    var f = Math.max(1, Math.min(MAX_FLOOR, (floorOpt | 0) || 1));
    if (c.elevators.indexOf(f) < 0 && f > c.bestFloor) f = c.elevators[c.elevators.length - 1] || 1;
    var hs = heroStats(S);
    var seed = (seedOpt != null ? seedOpt : (c.runs * 17 + f * 7 + 3)) | 0;
    c.runs = (c.runs | 0) + 1;
    var nodes = buildFloorNodes(f, seed);
    return {
      floor: f,
      biome: biomeOf(f),
      seed: seed,
      nodeIdx: 0,
      nodes: nodes,
      hp: hs.maxHp,
      maxHp: hs.maxHp,
      sp: 0,
      guarding: false,
      status: 'active',   /* 'active' | 'floor_clear' | 'defeat' | 'retreat' */
      loot: {},
      shells: 0,
      kills: 0,
      step: 0,
      lastEvent: { type: 'start', floor: f }
    };
  }

  function curNode(run) {
    return run && run.nodes ? run.nodes[run.nodeIdx] || null : null;
  }

  function addLoot(run, matId, n) {
    if (!MATERIALS[matId]) return;
    run.loot[matId] = (run.loot[matId] | 0) + (n || 1);
  }

  function rollDrops(run, enemy, luck) {
    var gained = [];
    var drops = enemy.drops || ['bone'];
    var cnt = enemy.boss ? 3 : 1;
    var bonus = hash(run.seed + run.step * 29 + run.floor * 11) * 100 < (luck + 18) ? 1 : 0;
    for (var i = 0; i < cnt + bonus; i++) {
      var idx = Math.floor(hash(run.seed + run.step * 41 + i * 19) * drops.length);
      var mid = drops[idx % drops.length];
      addLoot(run, mid, 1);
      gained.push(mid);
    }
    run.shells += enemy.shells || 2;
    return gained;
  }

  function bankLoot(S, run, ratio) {
    var c = state(S);
    var r = ratio != null ? ratio : 1;
    Object.keys(run.loot || {}).forEach(function (k) {
      var amt = Math.floor((run.loot[k] | 0) * r);
      if (amt > 0) c.mats[k] = (c.mats[k] | 0) + amt;
    });
    var sh = Math.floor((run.shells | 0) * r);
    if (sh > 0 && S && S.user) S.user.shells = (S.user.shells | 0) + sh;
    run.loot = {};
    run.shells = 0;
    return sh;
  }

  function advanceNode(S, run) {
    var n = curNode(run);
    if (n) n.done = true;
    if (run.nodeIdx + 1 < run.nodes.length) {
      run.nodeIdx += 1;
      return 'next_node';
    }
    /* 층 클리어! */
    var c = state(S);
    if (run.floor + 1 > c.bestFloor && run.floor < MAX_FLOOR) c.bestFloor = run.floor + 1;
    if (run.floor === 5 && c.elevators.indexOf(6) < 0) c.elevators.push(6);
    if (run.floor === 10 && c.elevators.indexOf(11) < 0) c.elevators.push(11);
    c.elevators.sort(function (a, b) { return a - b; });
    run.status = 'floor_clear';
    bankLoot(S, run, 1);
    return 'floor_clear';
  }

  function enemyTurn(S, run, enemy, hs, guarded) {
    var ev = { enemyDmg: 0, parried: false, reflected: 0, enemyBurn: 0 };
    if (enemy.burn > 0) {
      var bd = Math.max(3, Math.round(hs.atk * 0.28));
      enemy.hp = Math.max(0, enemy.hp - bd);
      enemy.burn -= 1;
      ev.enemyBurn = bd;
      if (enemy.hp <= 0) return ev;
    }
    if (enemy.stun > 0) {
      enemy.stun -= 1;
      enemy.turn += 1;
      enemy.intent = nextIntent(enemy);
      return ev;
    }
    var intent = enemy.intent || 'attack';
    var raw = intent === 'heavy' ? Math.round(enemy.atk * 1.65) : (intent === 'guard' ? 0 : enemy.atk);
    if (enemy.chill > 0) {
      raw = Math.round(raw * 0.72);
      enemy.chill -= 1;
    }
    if (raw > 0) {
      if (guarded && intent === 'heavy') {
        /* 완벽 패링! 피해 0 + 적 기절 + 필살기 대폭 충전 + 반사 피해 */
        ev.parried = true;
        enemy.stun = 1;
        run.sp = Math.min(100, run.sp + 45);
        if (hs.reflect > 0) {
          enemy.hp = Math.max(0, enemy.hp - hs.reflect);
          ev.reflected = hs.reflect;
        }
      } else {
        var reduced = Math.max(1, raw - hs.def);
        if (guarded) reduced = Math.max(1, Math.round(reduced * 0.28));
        run.hp = Math.max(0, run.hp - reduced);
        ev.enemyDmg = reduced;
      }
    }
    enemy.turn += 1;
    enemy.intent = nextIntent(enemy);
    if (run.hp <= 0) {
      run.status = 'defeat';
      /* 쓰러져도 파밍한 재료의 절반은 챙겨서 돌아온다 (좌절감 방지) */
      bankLoot(S, run, 0.5);
    }
    return ev;
  }

  function resolveKill(S, run, enemy, hs) {
    var c = state(S);
    c.kills = (c.kills | 0) + 1;
    run.kills += 1;
    var drops = rollDrops(run, enemy, hs.luck);
    var leveled = grantXp(S, enemy.boss ? 42 : (10 + run.floor * 2));
    if (leveled > 0) {
      var nh = heroStats(S);
      run.maxHp = nh.maxHp;
      run.hp = Math.min(run.maxHp, run.hp + 16);
    }
    var outcome = advanceNode(S, run);
    return { drops: drops, leveled: leveled, outcome: outcome };
  }

  function actAttack(S, run) {
    var n = curNode(run);
    if (!run || run.status !== 'active' || !n || !n.enemy) return null;
    run.step += 1;
    var hs = heroStats(S), enemy = n.enemy;
    var isCrit = hash(run.seed + run.step * 53) * 100 < hs.luck;
    var dmg = Math.max(2, hs.atk - (enemy.intent === 'guard' ? enemy.def * 2 : enemy.def));
    if (isCrit) dmg = Math.round(dmg * 1.75);
    enemy.hp = Math.max(0, enemy.hp - dmg);
    run.sp = Math.min(100, run.sp + (isCrit ? 36 : 28));
    var heal = 0;
    if (hs.elem === 'fire') enemy.burn = 2;
    else if (hs.elem === 'ice') enemy.chill = 2;
    else if (hs.elem === 'tide') { heal = 5; run.hp = Math.min(run.maxHp, run.hp + heal); }

    var res = { type: 'attack', dmg: dmg, crit: isCrit, elem: hs.elem, heal: heal, enemyDmg: 0, parried: false, killed: false, drops: [] };
    if (enemy.hp <= 0) {
      res.killed = true;
      var k = resolveKill(S, run, enemy, hs);
      res.drops = k.drops; res.leveled = k.leveled; res.outcome = k.outcome;
    } else {
      var et = enemyTurn(S, run, enemy, hs, false);
      res.enemyDmg = et.enemyDmg; res.enemyBurn = et.enemyBurn;
      if (enemy.hp <= 0 && run.status === 'active') {
        res.killed = true;
        var k2 = resolveKill(S, run, enemy, hs);
        res.drops = k2.drops; res.leveled = k2.leveled; res.outcome = k2.outcome;
      }
    }
    run.lastEvent = res;
    return res;
  }

  function actGuard(S, run) {
    var n = curNode(run);
    if (!run || run.status !== 'active' || !n || !n.enemy) return null;
    run.step += 1;
    var hs = heroStats(S), enemy = n.enemy;
    run.sp = Math.min(100, run.sp + 24);
    var et = enemyTurn(S, run, enemy, hs, true);
    var res = { type: 'guard', dmg: et.reflected, parried: et.parried, enemyDmg: et.enemyDmg, enemyBurn: et.enemyBurn, killed: false, drops: [] };
    if (enemy.hp <= 0 && run.status === 'active') {
      res.killed = true;
      var k = resolveKill(S, run, enemy, hs);
      res.drops = k.drops; res.leveled = k.leveled; res.outcome = k.outcome;
    }
    run.lastEvent = res;
    return res;
  }

  function actSkill(S, run) {
    var n = curNode(run);
    if (!run || run.status !== 'active' || !n || !n.enemy || run.sp < 100) return null;
    run.step += 1;
    var hs = heroStats(S), enemy = n.enemy;
    run.sp = 0;
    var dmg = Math.max(6, Math.round(hs.atk * 2.15));
    enemy.hp = Math.max(0, enemy.hp - dmg);
    var heal = 0;
    if (hs.elem === 'fire') enemy.burn = 3;
    else if (hs.elem === 'ice') enemy.stun = 1;
    else if (hs.elem === 'tide') { heal = 14; run.hp = Math.min(run.maxHp, run.hp + heal); }
    else enemy.stun = 1;

    var res = { type: 'skill', dmg: dmg, crit: true, elem: hs.elem, heal: heal, enemyDmg: 0, killed: false, drops: [] };
    if (enemy.hp <= 0) {
      res.killed = true;
      var k = resolveKill(S, run, enemy, hs);
      res.drops = k.drops; res.leveled = k.leveled; res.outcome = k.outcome;
    } else {
      var et = enemyTurn(S, run, enemy, hs, false);
      res.enemyDmg = et.enemyDmg; res.enemyBurn = et.enemyBurn;
      if (enemy.hp <= 0 && run.status === 'active') {
        res.killed = true;
        var k2 = resolveKill(S, run, enemy, hs);
        res.drops = k2.drops; res.leveled = k2.leveled; res.outcome = k2.outcome;
      }
    }
    run.lastEvent = res;
    return res;
  }

  function actUseFood(S, run, foodId) {
    var c = state(S), f = FOODS[foodId];
    if (!run || run.status !== 'active' || !f || (c.foods[foodId] | 0) < 1) return null;
    c.foods[foodId] = (c.foods[foodId] | 0) - 1;
    if (c.foods[foodId] <= 0) delete c.foods[foodId];
    var before = run.hp;
    run.hp = Math.min(run.maxHp, run.hp + f.heal);
    var res = { type: 'food', foodId: foodId, heal: run.hp - before };
    run.lastEvent = res;
    return res;
  }

  function mineNode(S, run) {
    var n = curNode(run);
    if (!run || run.status !== 'active' || !n || n.kind !== 'mine') return null;
    run.step += 1;
    n.hitsLeft = Math.max(0, (n.hitsLeft | 0) - 1);
    var res = { type: 'mine', hitsLeft: n.hitsLeft, cracked: n.hitsLeft === 0, drops: [], shells: 0 };
    if (n.hitsLeft === 0) {
      var bio = biomeOf(run.floor);
      var table = bio.id === 'tide' ? ['pebble', 'bone', 'flame_kelp', 'ice_shard', 'coral']
        : (bio.id === 'coral' ? ['coral', 'crystal', 'ice_shard', 'luck_salt', 'obsidian']
          : ['obsidian', 'brass', 'pearl_core', 'crystal', 'luck_salt']);
      for (var i = 0; i < 2; i++) {
        var mid = table[Math.floor(hash(run.seed + run.step * 61 + i * 23) * table.length)];
        addLoot(run, mid, 1);
        res.drops.push(mid);
      }
      var sh = 2 + Math.floor(run.floor / 4);
      run.shells += sh;
      res.shells = sh;
      res.outcome = advanceNode(S, run);
    }
    run.lastEvent = res;
    return res;
  }

  function nextFloor(S, run) {
    if (!run || run.status !== 'floor_clear' || run.floor >= MAX_FLOOR) return null;
    var nf = run.floor + 1;
    var hs = heroStats(S);
    run.floor = nf;
    run.biome = biomeOf(nf);
    run.nodeIdx = 0;
    run.nodes = buildFloorNodes(nf, run.seed + nf * 13);
    run.maxHp = hs.maxHp;
    run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.25));
    run.status = 'active';
    run.lastEvent = { type: 'descend', floor: nf };
    return run;
  }

  function retreat(S, run) {
    if (!run) return 0;
    run.status = 'retreat';
    return bankLoot(S, run, 1);
  }

  /* ── 핀과 해골들식 2슬롯 조합 · 직접 장비 강화 시스템 ──
   * slotRef = { kind: 'mat'|'gear'|'food', id: '...' } */
  function findRecipe(a, b) {
    if (!a || !b) return null;
    for (var i = 0; i < RECIPES.length; i++) {
      var r = RECIPES[i];
      if ((r.a === a.id && r.b === b.id) || (r.a === b.id && r.b === a.id)) return r;
    }
    return null;
  }

  function hasSlotItem(S, ref) {
    var c = state(S);
    if (!ref || !ref.id) return false;
    if (ref.kind === 'mat') return (c.mats[ref.id] | 0) > 0;
    if (ref.kind === 'food') return (c.foods[ref.id] | 0) > 0;
    if (ref.kind === 'gear') return !!(c.owned[ref.id]);
    return false;
  }

  function previewMix(S, slotA, slotB) {
    if (!slotA || !slotB) return { ok: false, why: 'empty' };
    if (!hasSlotItem(S, slotA) || !hasSlotItem(S, slotB)) return { ok: false, why: 'missing' };
    if (slotA.kind === slotB.kind && slotA.id === slotB.id) {
      var c = state(S);
      if (slotA.kind === 'gear') return { ok: false, why: 'same_gear' };
      var cnt = slotA.kind === 'mat' ? (c.mats[slotA.id] | 0) : (c.foods[slotA.id] | 0);
      if (cnt < 2) return { ok: false, why: 'need_two' };
    }

    /* 1. 재료/음식 레시피 조합 */
    var rec = findRecipe(slotA, slotB);
    if (rec) {
      var outObj = rec.outKind === 'gear' ? GEAR[rec.outId] : FOODS[rec.outId];
      return {
        ok: true,
        mode: 'recipe',
        recipeId: rec.id,
        outKind: rec.outKind,
        outId: rec.outId,
        name: outObj ? outObj.name : rec.outId,
        item: outObj
      };
    }

    /* 2. 장비 + 재료/강화 물약 → 직접 주입 강화 (핀과 해골들 시그니처!) */
    var gRef = slotA.kind === 'gear' ? slotA : (slotB.kind === 'gear' ? slotB : null);
    var mRef = gRef === slotA ? slotB : slotA;
    if (gRef && mRef && (mRef.kind === 'mat' || (mRef.kind === 'food' && FOODS[mRef.id] && FOODS[mRef.id].infuse))) {
      var gCur = gearStats(S, gRef.id);
      if (!gCur) return { ok: false, why: 'bad_gear' };
      if (gCur.lv >= MAX_UPGRADE) return { ok: false, why: 'max_lv' };
      var inf = mRef.kind === 'mat' ? MATERIALS[mRef.id] : FOODS[mRef.id].infuse;
      if (!inf) return { ok: false, why: 'no_recipe' };
      return {
        ok: true,
        mode: 'infuse',
        gearId: gRef.id,
        matRef: mRef,
        nextLv: gCur.lv + 1,
        stat: inf.stat,
        val: inf.val,
        elem: inf.elem || null,
        name: gCur.name + ' +' + (gCur.lv + 1)
      };
    }

    return { ok: false, why: 'no_recipe' };
  }

  function consumeRef(c, ref) {
    if (ref.kind === 'mat') {
      c.mats[ref.id] = Math.max(0, (c.mats[ref.id] | 0) - 1);
      if (!c.mats[ref.id]) delete c.mats[ref.id];
    } else if (ref.kind === 'food') {
      c.foods[ref.id] = Math.max(0, (c.foods[ref.id] | 0) - 1);
      if (!c.foods[ref.id]) delete c.foods[ref.id];
    }
  }

  function mix(S, slotA, slotB) {
    var p = previewMix(S, slotA, slotB);
    if (!p.ok) return p;
    var c = state(S);
    if (p.mode === 'recipe') {
      consumeRef(c, slotA);
      consumeRef(c, slotB);
      if (p.outKind === 'gear') {
        c.owned[p.outId] = 1;
        /* 더 강한 장비면 자동 장착 */
        var g = GEAR[p.outId];
        if (g && (!c.equip[g.slot] || (GEAR[c.equip[g.slot]] && (g.atk + g.def) > (GEAR[c.equip[g.slot]].atk + GEAR[c.equip[g.slot]].def)))) {
          c.equip[g.slot] = p.outId;
        }
      } else {
        c.foods[p.outId] = (c.foods[p.outId] | 0) + 1;
      }
      if (c.recipes.indexOf(p.recipeId) < 0) c.recipes.push(p.recipeId);
      return p;
    }
    if (p.mode === 'infuse') {
      consumeRef(c, p.matRef);
      var u = c.upg[p.gearId] || (c.upg[p.gearId] = { lv: 0, atk: 0, def: 0, luck: 0, elem: null });
      u.lv = (u.lv | 0) + 1;
      u[p.stat] = (u[p.stat] | 0) + p.val;
      if (p.elem) u.elem = p.elem;
      return p;
    }
    return { ok: false, why: 'unknown' };
  }

  function equip(S, gearId) {
    var c = state(S), g = GEAR[gearId];
    if (!g || !c.owned[gearId]) return false;
    c.equip[g.slot] = gearId;
    return true;
  }

  /* 마을 텃밭 작물 1개를 바닷가 파이(HP +90) 1개로 바로 굽기 (마을 농사 ↔ 동굴 탐험 연결!) */
  function bakeCropPie(S, gardenMod) {
    var c = state(S);
    if (!gardenMod || typeof gardenMod.pantry !== 'function' || typeof gardenMod.takeCrop !== 'function') return { ok: false, why: 'no_garden' };
    var crops = gardenMod.pantry(S);
    if (!crops || !crops.length) return { ok: false, why: 'no_crop' };
    var cid = crops[0].id;
    var tk = gardenMod.takeCrop(S, cid);
    if (!tk || !tk.ok) return { ok: false, why: 'no_crop' };
    c.foods.sea_pie = (c.foods.sea_pie | 0) + 1;
    return { ok: true, cropName: crops[0].name, outId: 'sea_pie' };
  }

  function totalMats(S) {
    var c = state(S), n = 0;
    Object.keys(c.mats).forEach(function (k) { n += c.mats[k] | 0; });
    return n;
  }

  return {
    MAX_FLOOR: MAX_FLOOR,
    ELEVATORS: ELEVATORS,
    MAX_UPGRADE: MAX_UPGRADE,
    BIOMES: BIOMES,
    MATERIALS: MATERIALS,
    GEAR: GEAR,
    FOODS: FOODS,
    RECIPES: RECIPES,
    BOSSES: BOSSES,
    biomeOf: biomeOf,
    state: state,
    gearStats: gearStats,
    heroStats: heroStats,
    startRun: startRun,
    curNode: curNode,
    actAttack: actAttack,
    actGuard: actGuard,
    actSkill: actSkill,
    actUseFood: actUseFood,
    mineNode: mineNode,
    nextFloor: nextFloor,
    retreat: retreat,
    previewMix: previewMix,
    mix: mix,
    equip: equip,
    bakeCropPie: bakeCropPie,
    totalMats: totalMats
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = CAVE;
