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
      { id: 'skel_crab',  name: '잠든 유목 게인형', hp: 28, atk: 7,  def: 1, shape: 'crab',   color: '#e8dcc6', accent: '#7c5c42', drops: ['bone', 'pebble', 'flame_kelp'], shells: 2 },
      { id: 'mimic_shell',name: '잠든 소라 인형',   hp: 34, atk: 8,  def: 2, shape: 'shell',  color: '#d88c82', accent: '#f4e4ce', drops: ['pebble', 'coral', 'bone'],      shells: 2 },
      { id: 'pebble_bug', name: '조약돌 성게 인형', hp: 24, atk: 6,  def: 3, shape: 'urchin', color: '#8e9eb0', accent: '#c8d6e4', drops: ['pebble', 'luck_salt', 'ice_shard'], shells: 2 }
    ],
    coral: [
      { id: 'coral_golem',name: '산호 수호 인형',   hp: 56, atk: 13, def: 4, shape: 'golem',  color: '#e07a8a', accent: '#f8d2b4', drops: ['coral', 'crystal', 'flame_kelp'], shells: 4 },
      { id: 'glow_jelly', name: '등불 해파리령',    hp: 46, atk: 14, def: 2, shape: 'jelly',  color: '#72cce0', accent: '#f4e898', drops: ['crystal', 'ice_shard', 'luck_salt'], shells: 4 },
      { id: 'sea_urchin', name: '자수정 성게령',    hp: 50, atk: 12, def: 5, shape: 'urchin', color: '#785a98', accent: '#d2a8f0', drops: ['coral', 'bone', 'obsidian'],      shells: 4 }
    ],
    lantern: [
      { id: 'iron_crab',   name: '고대 황동 게인형', hp: 86,  atk: 19, def: 7, shape: 'crab',   color: '#525e78', accent: '#d8a64e', drops: ['obsidian', 'brass', 'crystal'],    shells: 6 },
      { id: 'drift_knight',name: '유목 파수꾼 인형', hp: 94,  atk: 21, def: 6, shape: 'golem',  color: '#745646', accent: '#f2c868', drops: ['bone', 'brass', 'pearl_core'],     shells: 6 },
      { id: 'star_jelly',  name: '별빛 해파리령',   hp: 78,  atk: 22, def: 4, shape: 'jelly',  color: '#5c7cd4', accent: '#ffe694', drops: ['pearl_core', 'ice_shard', 'luck_salt'], shells: 6 }
    ]
  };

  var BOSSES = {
    5:  { id: 'boss_anchor', name: '큰 닻 수호 게인형', hp: 68,  atk: 12, def: 3, shape: 'crab',   color: '#e8d4b8', accent: '#c45848', drops: ['coral', 'crystal', 'bone'],        shells: 8,  boss: true },
    10: { id: 'boss_coral',  name: '산호 수정 수호왕',  hp: 120, atk: 18, def: 6, shape: 'golem',  color: '#e66c84', accent: '#7ce2f0', drops: ['pearl_core', 'obsidian', 'brass'], shells: 14, boss: true },
    15: { id: 'boss_kraken', name: '심해 등불 수호신',  hp: 185, atk: 25, def: 8, shape: 'kraken', color: '#465884', accent: '#f6c858', drops: ['pearl_core', 'brass', 'obsidian'], shells: 24, boss: true }
  };

  /* ── 문어 & 8인 이웃 동료 시스템 (카드 동행 · 유대 레벨) ── */
  var COMPANION_ORDER = ['octopus', 'clothes', 'goods', 'cafe', 'sleep-1', 'sleep-2', 'sleep-3', 'sleep-4', 'stylist'];
  var COMPANIONS = {
    octopus:   { id: 'octopus',   name: '다락 문어', role: '단짝 문어',        cardName: '먹물 방울 응원', desc: '체력 +28 회복 · 공명 게이지 +35% · 수호 인형 진정',       atk: 0, def: 0, luck: 8,  hp: 12, color: '#e8463c', accent: '#f6c28c', kind: 'heal_calm' },
    clothes:   { id: 'clothes',   name: '시침',      role: '갑오징어 재단사',  cardName: '비단 매듭 수호', desc: '수호 울림 + 체력 +18 회복 · 공명 게이지 +30%',            atk: 1, def: 3, luck: 4,  hp: 10, color: '#d87860', accent: '#f6e4d2', kind: 'shield_wave' },
    goods:     { id: 'goods',     name: '모아',      role: '바닷가재 잡화상',  cardName: '보물 집게 발견', desc: '수호 울림 + 동굴 광물 1개 · 조개 +3 즉시 발견',          atk: 1, def: 1, luck: 15, hp: 8,  color: '#c8523c', accent: '#f4c878', kind: 'loot_wave' },
    cafe:      { id: 'cafe',      name: '느루',      role: '앵무조개 다방 주인', cardName: '따뜻한 온기 차', desc: '체력 +45 대량 회복 · 공명 게이지 +25%',                   atk: 0, def: 2, luck: 6,  hp: 20, color: '#c8966e', accent: '#f8e6ce', kind: 'big_heal' },
    'sleep-1': { id: 'sleep-1',   name: '토리',      role: '오징어 산책가',    cardName: '산들바람 연주',  desc: '강한 공명 울림(1.6배) · 공명 게이지 +40%',               atk: 3, def: 0, luck: 6,  hp: 8,  color: '#d6826a', accent: '#f6d8b8', kind: 'burst_sp' },
    'sleep-2': { id: 'sleep-2',   name: '소금',      role: '꽃게 목수',        cardName: '망치 공명 울림', desc: '묵직한 울림(1.4배) · 수호 인형 1턴 멈춤',                atk: 4, def: 2, luck: 4,  hp: 12, color: '#c45a46', accent: '#f0b888', kind: 'stun_hit' },
    'sleep-3': { id: 'sleep-3',   name: '몽돌',      role: '덤보문어 시인',    cardName: '조약돌 자장가',  desc: '수호 인형 1턴 멈춤 + 2턴 진정 · 공명 게이지 +45%',       atk: 1, def: 1, luck: 12, hp: 10, color: '#8898b0', accent: '#d8e4f2', kind: 'lullaby' },
    'sleep-4': { id: 'sleep-4',   name: '뱃고동',    role: '바닷가 문어',      cardName: '파도 고동 울림', desc: '강한 파도 공명(1.85배) · 체력 +16 회복',                 atk: 5, def: 1, luck: 6,  hp: 10, color: '#b0a088', accent: '#ece0cc', kind: 'tide_wave' },
    stylist:   { id: 'stylist',   name: '소라',      role: '소라게 미용사',    cardName: '프리즘 거울 빛', desc: '공명 울림(1.35배) + 온기·서리 공명 부여 · 게이지 +35%', atk: 2, def: 3, luck: 10, hp: 10, color: '#c46a86', accent: '#f8d2e0', kind: 'prism_wave' }
  };

  /* ── 다락방 '바다 수정 공방' 소품 3종 (제작 시 다락방 문어가 관찰하며 일기 기록) ── */
  var CURIO_ORDER = ['coral_orgel', 'star_lantern', 'deep_terrarium'];
  var CURIOS = {
    coral_orgel: {
      id: 'coral_orgel', name: '산호 오르골', a: 'coral', b: 'brass',
      color: '#e67e8c', accent: '#f4c868',
      desc: '다락방 선반에서 잔잔한 바다 오르골 소리를 내는 산호 장식',
      note: '태엽을 감으면 산호 틈에서 조개 부딪히는 소리가 나. 문어가 다리 끝을 오르골 옆에 대고 가만히 귀를 기울였어.'
    },
    star_lantern: {
      id: 'star_lantern', name: '별빛 해파리 등불', a: 'ice_shard', b: 'pearl_core',
      color: '#74d2e8', accent: '#fff2a6',
      desc: '다락방 천장 아래 은은한 청록빛을 드리우는 해파리 등불',
      note: '유리 종 안에서 작은 빛방울이 천천히 오르내려. 문어가 눈을 동그랗게 뜨고 올라가는 빛을 따라 고개를 들었어.'
    },
    deep_terrarium: {
      id: 'deep_terrarium', name: '심해 수정 테라리움', a: 'flame_kelp', b: 'crystal',
      color: '#58b89c', accent: '#a8f0dc',
      desc: '유리병 속 작은 바다수정과 해초가 어우러진 다락방 화분',
      note: '작은 유리병 안에 바다의 한 조각이 들어 있어. 문어가 유리벽에 이마를 콩 대고 한참 동안 안을 들여다봤어.'
    }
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
        kills: 0,
        companion: 'octopus',
        bond: { octopus: 1 },
        curios: {}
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
    if (!c.companion || !COMPANIONS[c.companion]) c.companion = 'octopus';
    if (!c.bond || typeof c.bond !== 'object') c.bond = { octopus: 1 };
    if (!c.bond.octopus) c.bond.octopus = 1;
    if (!c.curios || typeof c.curios !== 'object') c.curios = {};
    return c;
  }

  function isCompanionUnlocked(S, compId) {
    if (!COMPANIONS[compId]) return false;
    if (compId === 'octopus') return true;
    var c = state(S);
    if ((c.bond[compId] | 0) >= 1) return true;
    var fr = S && S.user && S.user.story && S.user.story.friends && S.user.story.friends.n && S.user.story.friends.n[compId];
    return !!(fr && (fr.p | 0) >= 1);
  }

  function companionList(S) {
    var c = state(S);
    var octName = (S && S.octopus && S.octopus.name) ? String(S.octopus.name) : '';
    var octCol = (S && S.octopus && S.octopus.color) ? String(S.octopus.color) : '';
    return COMPANION_ORDER.map(function (id) {
      var cp = COMPANIONS[id];
      return {
        id: cp.id,
        name: (id === 'octopus' && octName) ? octName : cp.name,
        role: cp.role,
        cardName: cp.cardName,
        desc: cp.desc,
        unlocked: isCompanionUnlocked(S, id),
        selected: c.companion === id,
        bond: c.bond[id] | 0,
        color: (id === 'octopus' && octCol) ? octCol : cp.color,
        accent: cp.accent,
        atk: cp.atk,
        def: cp.def,
        luck: cp.luck,
        hp: cp.hp,
        kind: cp.kind
      };
    });
  }

  function selectCompanion(S, compId) {
    if (!isCompanionUnlocked(S, compId)) return false;
    var c = state(S);
    c.companion = compId;
    c.bond[compId] = Math.max(1, c.bond[compId] | 0);
    return true;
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
    var cp = COMPANIONS[c.companion] || COMPANIONS.octopus;
    var lv = c.lv || 1;
    return {
      lv: lv,
      xp: c.xp || 0,
      nextXp: lv * 35,
      maxHp: 56 + (lv - 1) * 10 + w.hp + sh.hp + (ch ? ch.hp : 0) + (cp.hp | 0),
      atk: 4 + (lv - 1) * 2 + w.atk + sh.atk + (ch ? ch.atk : 0) + (cp.atk | 0),
      def: 1 + Math.floor((lv - 1) * 0.8) + w.def + sh.def + (ch ? ch.def : 0) + (cp.def | 0),
      luck: Math.min(60, 6 + w.luck + sh.luck + (ch ? ch.luck : 0) + (cp.luck | 0)),
      reflect: sh.reflect + (ch ? ch.reflect : 0),
      elem: w.elem || (ch ? ch.elem : null),
      weapon: w,
      shield: sh,
      charm: ch,
      companion: cp.id,
      bond: c.bond[cp.id] | 0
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
      companion: c.companion || 'octopus',
      cardUses: 2,
      maxCardUses: 2,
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

  function actCompanion(S, run) {
    var c = state(S);
    if (!run || run.status !== 'active' || (run.cardUses | 0) <= 0) return null;
    var compId = run.companion || c.companion || 'octopus';
    var cp = COMPANIONS[compId] || COMPANIONS.octopus;
    var n = curNode(run);
    var enemy = n && n.enemy ? n.enemy : null;
    run.cardUses = Math.max(0, (run.cardUses | 0) - 1);
    run.step += 1;
    c.bond[compId] = (c.bond[compId] | 0) + 1;

    var hs = heroStats(S);
    var dmg = 0, heal = 0, bonusMat = null, bonusShells = 0, stunned = false, spGain = 0;

    if (cp.kind === 'heal_calm') {
      heal = 28; spGain = 35;
      if (enemy) enemy.chill = Math.max(enemy.chill | 0, 2);
    } else if (cp.kind === 'shield_wave') {
      heal = 18; spGain = 30;
      if (enemy) dmg = Math.max(4, Math.round(hs.atk * 1.1));
    } else if (cp.kind === 'loot_wave') {
      spGain = 20;
      if (enemy) dmg = Math.max(4, Math.round(hs.atk * 1.05));
      var bio = biomeOf(run.floor);
      var dropPool = bio.id === 'tide' ? ['bone', 'pebble', 'coral'] : (bio.id === 'coral' ? ['coral', 'crystal', 'luck_salt'] : ['crystal', 'brass', 'pearl_core']);
      bonusMat = dropPool[Math.floor(hash(run.seed + run.step * 37) * dropPool.length)];
      addLoot(run, bonusMat, 1);
      bonusShells = 3;
      run.shells += bonusShells;
    } else if (cp.kind === 'big_heal') {
      heal = 45; spGain = 25;
    } else if (cp.kind === 'burst_sp') {
      spGain = 40;
      if (enemy) dmg = Math.max(6, Math.round(hs.atk * 1.6));
    } else if (cp.kind === 'stun_hit') {
      spGain = 25;
      if (enemy) { dmg = Math.max(5, Math.round(hs.atk * 1.4)); enemy.stun = Math.max(enemy.stun | 0, 1); stunned = true; }
    } else if (cp.kind === 'lullaby') {
      spGain = 45;
      if (enemy) { enemy.stun = Math.max(enemy.stun | 0, 1); enemy.chill = Math.max(enemy.chill | 0, 2); stunned = true; }
    } else if (cp.kind === 'tide_wave') {
      heal = 16; spGain = 25;
      if (enemy) dmg = Math.max(7, Math.round(hs.atk * 1.85));
    } else if (cp.kind === 'prism_wave') {
      spGain = 35;
      if (enemy) { dmg = Math.max(5, Math.round(hs.atk * 1.35)); enemy.burn = 2; enemy.chill = 2; }
    }

    if (heal > 0) {
      var prevHp = run.hp;
      run.hp = Math.min(run.maxHp, run.hp + heal);
      heal = run.hp - prevHp;
    }
    if (spGain > 0) run.sp = Math.min(100, run.sp + spGain);
    if (enemy && dmg > 0) enemy.hp = Math.max(0, enemy.hp - dmg);

    var res = {
      type: 'companion',
      companion: compId,
      compName: (compId === 'octopus' && S && S.octopus && S.octopus.name) ? S.octopus.name : cp.name,
      cardName: cp.cardName,
      dmg: dmg,
      heal: heal,
      spGain: spGain,
      stunned: stunned,
      bonusMat: bonusMat,
      bonusShells: bonusShells,
      bond: c.bond[compId],
      enemyDmg: 0,
      killed: false,
      drops: []
    };

    if (enemy) {
      if (enemy.hp <= 0) {
        res.killed = true;
        var k = resolveKill(S, run, enemy, hs);
        res.drops = k.drops; res.leveled = k.leveled; res.outcome = k.outcome;
      } else {
        var et = enemyTurn(S, run, enemy, hs, cp.kind === 'shield_wave');
        res.enemyDmg = et.enemyDmg; res.enemyBurn = et.enemyBurn;
        if (enemy.hp <= 0 && run.status === 'active') {
          res.killed = true;
          var k2 = resolveKill(S, run, enemy, hs);
          res.drops = k2.drops; res.leveled = k2.leveled; res.outcome = k2.outcome;
        }
      }
    }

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
    var c = state(S);
    var hs = heroStats(S);
    run.floor = nf;
    run.biome = biomeOf(nf);
    run.nodeIdx = 0;
    run.nodes = buildFloorNodes(nf, run.seed + nf * 13);
    run.companion = c.companion || run.companion || 'octopus';
    run.cardUses = 2;
    run.maxCardUses = 2;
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

  function findCurio(a, b) {
    if (!a || !b || a.kind !== 'mat' || b.kind !== 'mat') return null;
    for (var i = 0; i < CURIO_ORDER.length; i++) {
      var cr = CURIOS[CURIO_ORDER[i]];
      if ((cr.a === a.id && cr.b === b.id) || (cr.a === b.id && cr.b === a.id)) return cr;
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

    /* 1-b. 다락방 바다 수정 공방 소품 조합 */
    var curio = findCurio(slotA, slotB);
    if (curio) {
      return {
        ok: true,
        mode: 'curio',
        curioId: curio.id,
        outKind: 'curio',
        outId: curio.id,
        name: curio.name,
        item: curio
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
    if (p.mode === 'curio') {
      consumeRef(c, slotA);
      consumeRef(c, slotB);
      c.curios[p.curioId] = (c.curios[p.curioId] | 0) + 1;
      c.bond.octopus = (c.bond.octopus | 0) + 1;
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

  function craftCurio(S, curioId) {
    var cr = CURIOS[curioId];
    if (!cr) return { ok: false, why: 'unknown' };
    var c = state(S);
    if ((c.mats[cr.a] | 0) < 1 || (c.mats[cr.b] | 0) < 1) return { ok: false, why: 'missing' };
    consumeRef(c, { kind: 'mat', id: cr.a });
    consumeRef(c, { kind: 'mat', id: cr.b });
    c.curios[cr.id] = (c.curios[cr.id] | 0) + 1;
    c.bond.octopus = (c.bond.octopus | 0) + 1;
    return { ok: true, curio: cr, count: c.curios[cr.id] };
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

  function countMat(S, id) {
    var c = state(S);
    return MATERIALS[id] ? (c.mats[id] | 0) : 0;
  }

  function takeMat(S, id, n) {
    var c = state(S), amt = Math.max(1, n | 0);
    if (!MATERIALS[id] || (c.mats[id] | 0) < amt) return { ok: false };
    c.mats[id] = (c.mats[id] | 0) - amt;
    if (c.mats[id] <= 0) delete c.mats[id];
    return { ok: true };
  }

  function giftables(S) {
    var c = state(S), out = [];
    Object.keys(MATERIALS).forEach(function (k) {
      var n = c.mats[k] | 0;
      if (n > 0) out.push({ id: k, name: MATERIALS[k].name, n: n });
    });
    return out;
  }

  /* ── 스토리 진행 자동 포토앨범 ('추억 사진첩' & 추억 다시보기) ── */
  function storySnaps(S) {
    if (!S || typeof S !== 'object') return [];
    var c = state(S);
    var out = [];
    var octName = (S.octopus && S.octopus.name) ? String(S.octopus.name) : '';
    var octColor = (S.octopus && S.octopus.color) ? String(S.octopus.color) : '#e8463c';
    var days = (S.user && Array.isArray(S.user.days)) ? S.user.days : [];
    var firstDay = days[0] || '';

    if (octName) {
      out.push({
        id: 'meet_oct',
        kind: 'attic',
        title: octName + '와의 첫 만남',
        sub: '다락방 · 첫 인사',
        day: firstDay,
        lines: [
          '다락방에서 ' + octName + '의 이름을 처음 불러 준 날.',
          '작은 등불 아래에서 다리 끝을 까딱이며 인사를 나눴어.'
        ],
        scene: 'attic',
        whoId: 'octopus',
        whoName: octName,
        color: octColor
      });
    }

    if (Array.isArray(S.trips) && S.trips.length > 0) {
      var t0 = S.trips[0] || {};
      var tDay = (typeof t0.day === 'string' && t0.day) || (typeof t0.at === 'string' ? t0.at.slice(0, 10) : firstDay);
      out.push({
        id: 'first_walk',
        kind: 'walk',
        title: (octName || '문어') + '의 첫 바깥 산책',
        sub: '산책 귀가 · 첫 이야기',
        day: tDay,
        lines: [
          (octName || '문어') + '가 바깥 바람을 쐬고 다락방으로 돌아온 날.',
          '품에 안고 온 바깥 이야기를 함께 들었어.'
        ],
        scene: 'walk',
        whoId: 'octopus',
        whoName: octName || '문어',
        color: octColor
      });
    }

    if (S.user && S.user.tutorial && S.user.tutorial.welcomeDone) {
      out.push({
        id: 'tutorial_done',
        kind: 'village',
        title: '마을 첫걸음 일곱 완주',
        sub: '마당과 바닷가 마을',
        day: firstDay,
        lines: [
          '다락방 문을 열고 마당과 해변 마을을 한 바퀴 다 둘러본 날.',
          '이웃들과 인사를 트고 따뜻한 환영 꾸러미를 받았어.'
        ],
        scene: 'village',
        whoId: 'octopus',
        whoName: octName || '문어',
        color: '#5ca4d8'
      });
    }

    var fsMod = typeof FRIENDSHIP !== 'undefined' ? FRIENDSHIP : null;
    var frMap = S.user && S.user.story && S.user.story.friends && S.user.story.friends.n ? S.user.story.friends.n : null;
    if (frMap) {
      var ST_TH = [{ st: 2, at: 9, lbl: '아는 사이' }, { st: 3, at: 18, lbl: '단짝' }, { st: 4, at: 30, lbl: '오랜 이웃' }];
      Object.keys(frMap).forEach(function (fid) {
        var cp = COMPANIONS[fid];
        var rec = frMap[fid];
        if (!cp || !rec) return;
        var pts = rec.p | 0;
        var evs = fsMod && fsMod.EVENTS && fsMod.EVENTS[fid] ? fsMod.EVENTS[fid] : null;
        ST_TH.forEach(function (th) {
          var unlocked = pts >= th.at || (rec.evDone && rec.evDone[th.st]);
          if (!unlocked) return;
          var ev = null;
          if (Array.isArray(evs)) {
            for (var ei = 0; ei < evs.length; ei++) {
              if (evs[ei].at === th.st) { ev = evs[ei]; break; }
            }
          }
          var evLines = ev && Array.isArray(ev.lines) ? ev.lines.slice(0, 2) : [cp.name + '와 ' + th.lbl + '가 되어 나눈 조용한 시간.'];
          out.push({
            id: 'friend_' + fid + '_' + th.st,
            kind: 'friend',
            title: cp.name + ' · ' + (ev && ev.title ? ev.title : th.lbl + ' 추억'),
            sub: cp.role + ' · ' + th.lbl,
            day: rec.talk || firstDay,
            lines: evLines,
            scene: 'village',
            whoId: fid,
            whoName: cp.name,
            color: cp.color
          });
        });
      });
    }

    if (c.bestFloor >= 2 || (c.runs | 0) >= 1) {
      var comp = COMPANIONS[c.companion] || COMPANIONS.octopus;
      var compNm = (c.companion === 'octopus' && octName) ? octName : comp.name;
      out.push({
        id: 'cave_comp_' + comp.id,
        kind: 'cave',
        title: compNm + '와 함께한 해식동굴',
        sub: '동료 카드 동행 · 유대 Lv.' + (c.bond[comp.id] || 1),
        day: firstDay,
        lines: [
          compNm + '의 동료 카드를 품고 해식동굴 수정 길을 걸은 기록.',
          '잠든 수호 인형과 합을 맞추며 작은 등불을 밝혔어.'
        ],
        scene: 'cave',
        whoId: comp.id,
        whoName: compNm,
        color: comp.color
      });
    }

    if (c.elevators.indexOf(6) >= 0) {
      out.push({
        id: 'cave_boss_5', kind: 'cave', title: '5F 큰 닻 등불 깨우기',
        sub: '조개 해식동굴 · 수호 인형 대련 완료', day: firstDay,
        lines: ['5층의 큰 닻 수호 게인형과 합을 맞춘 뒤 등불이 켜졌어.', '산호 수정동굴로 내려가는 6층 승강기가 열렸어.'],
        scene: 'cave', whoId: 'octopus', whoName: octName || '문어', color: '#8bd8d2'
      });
    }
    if (c.elevators.indexOf(11) >= 0) {
      out.push({
        id: 'cave_boss_10', kind: 'cave', title: '10F 산호 수정 등불 깨우기',
        sub: '산호 수정동굴 · 수호왕 대련 완료', day: firstDay,
        lines: ['10층의 산호 수정 수호왕과 호흡을 맞춰 등불을 깨웠어.', '심해 등불유적으로 이어지는 11층 승강기가 열렸어.'],
        scene: 'cave', whoId: 'octopus', whoName: octName || '문어', color: '#f298a8'
      });
    }
    if (c.bestFloor >= 15 && (c.kills | 0) >= 3) {
      out.push({
        id: 'cave_boss_15', kind: 'cave', title: '15F 심해 등불 수호신 합 맞춤',
        sub: '심해 등불유적 · 가장 깊은 등불', day: firstDay,
        lines: ['해식동굴 맨 아래층의 심해 등불이 환하게 살아났어.', '동료와 함께 걸은 긴 바닷길의 끝에서 기념 컷을 남겼어.'],
        scene: 'cave', whoId: 'octopus', whoName: octName || '문어', color: '#f4c868'
      });
    }

    CURIO_ORDER.forEach(function (cid) {
      if ((c.curios[cid] | 0) <= 0) return;
      var cr = CURIOS[cid];
      out.push({
        id: 'curio_' + cid,
        kind: 'curio',
        title: '다락방 ' + cr.name,
        sub: '바다 수정 공방 · 관찰 기록',
        day: firstDay,
        lines: [cr.desc + '.', cr.note],
        scene: 'curio',
        whoId: 'octopus',
        whoName: octName || '문어',
        color: cr.color
      });
    });

    return out;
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
    COMPANIONS: COMPANIONS,
    COMPANION_ORDER: COMPANION_ORDER,
    CURIOS: CURIOS,
    CURIO_ORDER: CURIO_ORDER,
    biomeOf: biomeOf,
    state: state,
    isCompanionUnlocked: isCompanionUnlocked,
    companionList: companionList,
    selectCompanion: selectCompanion,
    gearStats: gearStats,
    heroStats: heroStats,
    grantXp: grantXp,
    startRun: startRun,
    curNode: curNode,
    actAttack: actAttack,
    actGuard: actGuard,
    actSkill: actSkill,
    actUseFood: actUseFood,
    actCompanion: actCompanion,
    mineNode: mineNode,
    nextFloor: nextFloor,
    retreat: retreat,
    previewMix: previewMix,
    mix: mix,
    craftCurio: craftCurio,
    equip: equip,
    bakeCropPie: bakeCropPie,
    totalMats: totalMats,
    countMat: countMat,
    takeMat: takeMat,
    giftables: giftables,
    storySnaps: storySnaps
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = CAVE;
