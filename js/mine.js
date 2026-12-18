/* js/mine.js — 바닷가 동굴 실시간 탐험 엔진 (순수 로직 · Node 테스트 가능)
 *
 * 층마다 동굴 지형을 새로 파고(세포 자동자), 바위를 곡괭이로 깨서 숨은 사다리를 찾고,
 * 돌아다니는 말랑한 동굴 친구들(젤리 · 성게 · 해파리)을 검으로 콩 두드려 진정시킨다.
 * 장면(scene3d)은 매 프레임 step()에 주인공 위치를 넘기고, run.events 를 꺼내 연출/저장한다.
 * 이 파일은 저장 데이터(S)를 직접 건드리지 않는다. 획득·경험치 반영은 앱 쪽 몫이다.
 */
var MINE = (function () {
  'use strict';

  var W = 17, H = 17;
  var CELL = 0.6;
  var HALF = W * CELL / 2;          /* 5.1 m */
  var MAX_FLOOR = 15;
  var BOSS_FLOORS = { 5: 'king_jelly', 10: 'turtle', 15: 'angler' };
  var PLAYER_R = 0.25;

  /* ── 결정적 난수 ── */
  function rng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function biomeId(floor) {
    var f = clampFloor(floor);
    return f <= 5 ? 'tide' : (f <= 10 ? 'coral' : 'lantern');
  }
  function clampFloor(f) { return Math.max(1, Math.min(MAX_FLOOR, f | 0)); }

  /* ── 몬스터 도감 (게·가재 모양 없음 · 말랑하고 둥근 친구들) ── */
  var MON_NAMES = {
    tide:    { jelly: '물방울 젤리', urchin: '데굴 성게',   flyer: '둥실 해파리' },
    coral:   { jelly: '산호 젤리',   urchin: '자수정 성게', flyer: '분홍 해파리' },
    lantern: { jelly: '별빛 젤리',   urchin: '황동 성게',   flyer: '등불 해파리' }
  };
  var BOSS_INFO = {
    king_jelly: { name: '왕 물방울 젤리',   type: 'jelly',  hp: 120, atk: 10, def: 3, r: 0.55 },
    turtle:     { name: '산호 거북 수호령', type: 'urchin', hp: 260, atk: 18, def: 7, r: 0.5 },
    angler:     { name: '심해 등불 아귀',   type: 'flyer',  hp: 420, atk: 26, def: 9, r: 0.5 }
  };
  var MON_DROPS = {
    tide:    ['bone', 'pebble', 'flame_kelp', 'luck_salt'],
    coral:   ['coral', 'crystal', 'ice_shard', 'flame_kelp'],
    lantern: ['pearl_core', 'obsidian', 'brass', 'ice_shard']
  };
  var BOSS_DROPS = {
    5:  ['coral', 'crystal', 'luck_salt'],
    10: ['pearl_core', 'obsidian', 'brass'],
    15: ['pearl_core', 'brass', 'obsidian']
  };
  var SHELL_MUL = { tide: 1, coral: 2, lantern: 3 };

  function monStats(type, floor) {
    var f = clampFloor(floor);
    if (type === 'jelly')  return { hp: 18 + 4 * f, atk: 5 + 1.2 * f, def: 0.4 * f, r: 0.26 };
    if (type === 'urchin') return { hp: 26 + 5 * f, atk: 7 + 1.4 * f, def: 2 + 0.5 * f, r: 0.25 };
    return { hp: 14 + 3.5 * f, atk: 6 + 1.3 * f, def: 0.3 * f, r: 0.24 };
  }

  /* ── 좌표 ── */
  function cellToWorld(i, j) { return { x: -HALF + (i + 0.5) * CELL, z: -HALF + (j + 0.5) * CELL }; }
  function worldToCell(x, z) { return { i: Math.floor((x + HALF) / CELL), j: Math.floor((z + HALF) / CELL) }; }
  function inGrid(i, j) { return i >= 0 && j >= 0 && i < W && j < H; }

  /* ── 지형 생성 ── */
  function caGrid(r, p) {
    var g = new Array(W * H), i, j, k, it;
    for (j = 0; j < H; j++) for (i = 0; i < W; i++) {
      var edge = i === 0 || j === 0 || i === W - 1 || j === H - 1;
      g[j * W + i] = edge ? 1 : (r() < p ? 1 : 0);
    }
    for (it = 0; it < 4; it++) {
      var n = g.slice();
      for (j = 1; j < H - 1; j++) for (i = 1; i < W - 1; i++) {
        var c = 0;
        for (k = 0; k < 9; k++) {
          var a = i + (k % 3) - 1, b = j + ((k / 3) | 0) - 1;
          if (g[b * W + a]) c++;
        }
        n[j * W + i] = c >= 5 ? 1 : 0;
      }
      g = n;
    }
    return g;
  }

  function flood(g, si, sj) {
    var seen = new Array(W * H), q = [si + sj * W], n = 0;
    for (var t = 0; t < seen.length; t++) seen[t] = false;
    seen[q[0]] = true;
    while (q.length) {
      var c = q.pop(); n++;
      var ci = c % W, cj = (c / W) | 0;
      var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var k = 0; k < 4; k++) {
        var a = ci + nb[k][0], b = cj + nb[k][1];
        if (!inGrid(a, b)) continue;
        var id = b * W + a;
        if (!seen[id] && !g[id]) { seen[id] = true; q.push(id); }
      }
    }
    return { seen: seen, n: n };
  }

  function genFloor(floor, seed) {
    var f = clampFloor(floor);
    var boss = !!BOSS_FLOORS[f];
    var interior = (W - 2) * (H - 2);
    for (var attempt = 0; attempt < 12; attempt++) {
      var r = rng((seed | 0) * 7919 + f * 104729 + attempt * 31337);
      var g = caGrid(r, boss ? 0.3 : 0.42);
      var ei = 3 + Math.floor(r() * (W - 6)), ej = 3 + Math.floor(r() * (H - 6));
      for (var b = -1; b <= 1; b++) for (var a = -1; a <= 1; a++) g[(ej + b) * W + ei + a] = 0;
      var fl = flood(g, ei, ej);
      for (var t = 0; t < g.length; t++) if (!g[t] && !fl.seen[t]) g[t] = 1;
      if (fl.n >= interior * 0.38) return { tiles: g, entry: { i: ei, j: ej }, boss: boss, floor: f };
    }
    var g2 = new Array(W * H);
    for (var jj = 0; jj < H; jj++) for (var ii = 0; ii < W; ii++) {
      g2[jj * W + ii] = (ii === 0 || jj === 0 || ii === W - 1 || jj === H - 1) ? 1 : 0;
    }
    return { tiles: g2, entry: { i: 8, j: 8 }, boss: boss, floor: f };
  }

  /* ── 바위 ── */
  var ROCK_HP = { stone: 1, drift: 1, kelp: 1, ore: 3, gem: 4 };
  function rollRockKind(r, f, bio) {
    var x = r();
    var gem = 0.03 + 0.004 * f;
    var ore = gem + 0.12 + 0.006 * f;
    if (x < gem) return 'gem';
    if (x < ore) return 'ore';
    if (x < ore + 0.12) return 'kelp';
    if (x < ore + 0.24 && bio === 'tide') return 'drift';
    return 'stone';
  }
  function rockLoot(r, kind, bio, f) {
    var out = [];
    if (kind === 'stone') {
      if (r() < 0.25) out.push({ kind: 'mat', id: 'pebble', n: 1 });
      if (r() < 0.12) out.push({ kind: 'shell', id: 'shell', n: 1 });
    } else if (kind === 'drift') {
      if (r() < 0.7) out.push({ kind: 'mat', id: 'bone', n: 1 });
    } else if (kind === 'kelp') {
      if (r() < 0.8) out.push({ kind: 'mat', id: bio === 'lantern' ? 'ice_shard' : 'flame_kelp', n: 1 });
    } else if (kind === 'ore') {
      var tbl = bio === 'tide' ? ['pebble', 'pebble', 'luck_salt'] : (bio === 'coral' ? ['coral', 'coral', 'crystal'] : ['brass', 'obsidian', 'brass']);
      var cnt = 1 + (r() < 0.4 ? 1 : 0);
      for (var k = 0; k < cnt; k++) out.push({ kind: 'mat', id: tbl[Math.floor(r() * tbl.length)], n: 1 });
    } else if (kind === 'gem') {
      var gt = bio === 'tide' ? ['crystal', 'ice_shard'] : ['crystal', 'ice_shard', 'pearl_core'];
      out.push({ kind: 'mat', id: gt[Math.floor(r() * gt.length)], n: 1 });
      out.push({ kind: 'shell', id: 'shell', n: 2 * SHELL_MUL[bio] });
    }
    return out;
  }

  /* ── 몬스터 생성 ── */
  function makeMon(type, floor, x, z, bossKey, r) {
    var bio = biomeId(floor);
    var st, name;
    if (bossKey) {
      var bi = BOSS_INFO[bossKey];
      st = { hp: bi.hp, atk: bi.atk, def: bi.def, r: bi.r };
      name = bi.name; type = bi.type;
    } else {
      st = monStats(type, floor);
      name = MON_NAMES[bio][type];
    }
    return {
      type: type, boss: bossKey || null, name: name, bio: bio,
      x: x, z: z, r: st.r, hp: Math.round(st.hp), maxHp: Math.round(st.hp), atk: st.atk, def: st.def,
      alive: true, calmT: 0, st: 'rest', t: 0.4 + r() * 1.2, dx: 0, dz: 1, face: 0,
      hop: 0, shake: 0, hitT: 0, kx: 0, kz: 0, kT: 0, split: false, seed: Math.floor(r() * 1000)
    };
  }

  /* ── 한 층 시작 ── */
  function createRun(floor, seed, hs, hp) {
    var f = clampFloor(floor);
    var s = (seed == null ? Math.floor(Math.random() * 1e9) : seed) | 0;
    var gen = genFloor(f, s);
    var bio = biomeId(f);
    var r = rng(s ^ 0x5bd1e995 ^ (f * 2654435761));
    hs = hs || {};
    var maxHp = Math.max(1, hs.maxHp | 0 || 60);
    var run = {
      floor: f, seed: s, bio: bio, boss: gen.boss, W: W, H: H, CELL: CELL, HALF: HALF,
      tiles: gen.tiles, entry: gen.entry, entryPos: cellToWorld(gen.entry.i, gen.entry.j),
      rocks: [], rockGrid: [], mons: [], drops: [], ladder: null, chest: null,
      hp: hp == null ? maxHp : Math.max(1, Math.min(maxHp, hp | 0)), maxHp: maxHp,
      atk: hs.atk || 10, def: hs.def || 3, luck: hs.luck || 6,
      iT: 0, cd: 0, swingQ: null, over: false, descending: false, time: 0,
      inv: { mats: {}, shells: 0, food: {} }, calmed: 0, broke: 0, events: [], _r: r, _id: 0
    };
    var i, j, k;
    for (k = 0; k < W * H; k++) run.rockGrid[k] = -1;
    var e = gen.entry;
    var density = gen.boss ? 0.08 : 0.42;
    for (j = 1; j < H - 1; j++) for (i = 1; i < W - 1; i++) {
      if (run.tiles[j * W + i]) continue;
      if (Math.abs(i - e.i) <= 1 && Math.abs(j - e.j) <= 1) continue;
      if (r() >= density) continue;
      var kind = rollRockKind(r, f, bio);
      var hpR = ROCK_HP[kind] + (kind === 'stone' && f >= 6 ? 1 : 0);
      run.rockGrid[j * W + i] = run.rocks.length;
      run.rocks.push({ i: i, j: j, kind: kind, hp: hpR, maxHp: hpR, alive: true, v: Math.floor(r() * 4), hitT: 0 });
    }
    /* 몬스터: 입구에서 4칸 이상 떨어진 빈 칸 */
    var free = [];
    for (j = 1; j < H - 1; j++) for (i = 1; i < W - 1; i++) {
      if (run.tiles[j * W + i] || run.rockGrid[j * W + i] >= 0) continue;
      if (Math.max(Math.abs(i - e.i), Math.abs(j - e.j)) < 4) continue;
      free.push([i, j]);
    }
    function takeFree() {
      if (!free.length) return null;
      var idx = Math.floor(r() * free.length);
      var c = free[idx]; free.splice(idx, 1);
      return c;
    }
    if (gen.boss) {
      /* 보스는 입구에서 가장 먼 빈 칸 */
      var best = null, bd = -1;
      free.forEach(function (c) { var d = Math.abs(c[0] - e.i) + Math.abs(c[1] - e.j); if (d > bd) { bd = d; best = c; } });
      if (!best) best = [W - 3, H - 3];
      var bp = cellToWorld(best[0], best[1]);
      run.mons.push(makeMon(null, f, bp.x, bp.z, BOSS_FLOORS[f], r));
      free = free.filter(function (c) { return c !== best; });
      var minis = f === 5 ? 0 : 2;
      for (k = 0; k < minis; k++) {
        var c2 = takeFree(); if (!c2) break;
        var p2 = cellToWorld(c2[0], c2[1]);
        run.mons.push(makeMon(f >= 11 ? 'flyer' : 'jelly', f, p2.x, p2.z, null, r));
      }
    } else {
      var count = Math.min(7, 2 + Math.floor((f - 1) / 2));
      for (k = 0; k < count; k++) {
        var c = takeFree(); if (!c) break;
        var p = cellToWorld(c[0], c[1]);
        var x = r();
        var type = (f >= 2 && x < 0.25) ? 'flyer' : (x < 0.62 ? 'jelly' : 'urchin');
        run.mons.push(makeMon(type, f, p.x, p.z, null, r));
      }
    }
    /* 바위가 하나도 없는 일반 층이면 사다리를 바로 보여 준다 */
    if (!gen.boss && run.rocks.length === 0) placeLadderFar(run);
    return run;
  }

  function placeLadderFar(run) {
    var e = run.entry, best = null, bd = -1;
    for (var j = 1; j < H - 1; j++) for (var i = 1; i < W - 1; i++) {
      if (run.tiles[j * W + i] || run.rockGrid[j * W + i] >= 0) continue;
      var d = Math.abs(i - e.i) + Math.abs(j - e.j);
      if (d > bd) { bd = d; best = [i, j]; }
    }
    if (best) setLadder(run, best[0], best[1]);
  }

  function setLadder(run, i, j) {
    if (run.ladder || run.floor >= MAX_FLOOR) return;
    var p = cellToWorld(i, j);
    run.ladder = { i: i, j: j, x: p.x, z: p.z };
    run.events.push({ type: 'ladder', x: p.x, z: p.z, i: i, j: j });
  }

  /* ── 충돌 ── */
  function solidAt(run, x, z, ignoreRocks) {
    var c = worldToCell(x, z);
    if (!inGrid(c.i, c.j)) return true;
    var id = c.j * W + c.i;
    if (run.tiles[id]) return true;
    if (!ignoreRocks && run.rockGrid[id] >= 0) return true;
    return false;
  }
  function blockedCircle(run, x, z, r, ignoreRocks) {
    var q = r * 0.8;
    return solidAt(run, x - q, z - q, ignoreRocks) || solidAt(run, x + q, z - q, ignoreRocks) ||
      solidAt(run, x - q, z + q, ignoreRocks) || solidAt(run, x + q, z + q, ignoreRocks);
  }
  function moveMon(run, m, dx, dz) {
    var ign = m.type === 'flyer';
    var hit = false;
    if (dx && !blockedCircle(run, m.x + dx, m.z, m.r, ign)) m.x += dx; else if (dx) hit = true;
    if (dz && !blockedCircle(run, m.x, m.z + dz, m.r, ign)) m.z += dz; else if (dz) hit = true;
    return hit;
  }

  /* ── 드롭 ── */
  function spawnDrops(run, list, x, z) {
    var r = run._r;
    list.forEach(function (d) {
      var a = r() * Math.PI * 2, sp = 0.9 + r() * 0.9;
      run.drops.push({
        uid: ++run._id, kind: d.kind, id: d.id, n: d.n || 1,
        x: x, z: z, y: 0.25, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 2.2 + r() * 0.8,
        age: 0, taken: false
      });
    });
  }

  function monLoot(run, m) {
    var r = run._r, out = [], bio = m.bio;
    if (m.boss) {
      var tbl = BOSS_DROPS[run.floor] || MON_DROPS[bio];
      for (var k = 0; k < 3; k++) out.push({ kind: 'mat', id: tbl[k % tbl.length], n: 1 });
      out.push({ kind: 'shell', id: 'shell', n: run.floor === 5 ? 8 : (run.floor === 10 ? 14 : 24) });
      out.push({ kind: 'food', id: 'sea_pie', n: 1 });
      return out;
    }
    var list = MON_DROPS[bio];
    if (r() < 0.65) out.push({ kind: 'mat', id: list[Math.floor(r() * list.length)], n: 1 });
    out.push({ kind: 'shell', id: 'shell', n: (1 + (r() < 0.5 ? 1 : 0)) * SHELL_MUL[bio] });
    if (r() < 0.06) out.push({ kind: 'food', id: 'spring_water', n: 1 });
    return out;
  }

  /* ── 주인공 공격/채굴 ── */
  function dist(ax, az, bx, bz) { var dx = ax - bx, dz = az - bz; return Math.sqrt(dx * dx + dz * dz); }

  function nearestMon(run, P, reach) {
    var best = null, bd = reach;
    run.mons.forEach(function (m) {
      if (!m.alive) return;
      var d = dist(P.x, P.z, m.x, m.z) - m.r;
      if (d < bd) { bd = d; best = m; }
    });
    return best;
  }
  function pickRock(run, P) {
    var dx = P.dx || 0, dz = P.dz || 0, l = Math.sqrt(dx * dx + dz * dz);
    var best = -1, bd, k, rk, w;
    if (l > 0.01) {
      var px = P.x + dx / l * 0.55, pz = P.z + dz / l * 0.55;
      bd = 0.62;
      for (k = 0; k < run.rocks.length; k++) {
        rk = run.rocks[k]; if (!rk.alive) continue;
        w = cellToWorld(rk.i, rk.j);
        var d = dist(px, pz, w.x, w.z);
        if (d < bd) { bd = d; best = k; }
      }
      if (best >= 0) return best;
    }
    bd = 0.95;
    for (k = 0; k < run.rocks.length; k++) {
      rk = run.rocks[k]; if (!rk.alive) continue;
      w = cellToWorld(rk.i, rk.j);
      var d2 = dist(P.x, P.z, w.x, w.z);
      if (d2 < bd) { bd = d2; best = k; }
    }
    return best;
  }

  /* 지금 행동 버튼이 무엇을 할지: 'down' | 'sword' | 'pick' | null */
  function target(run, P) {
    if (!run || run.over) return null;
    if (run.ladder && dist(P.x, P.z, run.ladder.x, run.ladder.z) < 0.75) return 'down';
    if (nearestMon(run, P, 1.4)) return 'sword';
    if (pickRock(run, P) >= 0) return 'pick';
    return null;
  }

  /* 행동 버튼: 결과 {kind, fx, fz} — 장면이 동작/방향을 맞춘다 */
  function swing(run, P) {
    if (!run || run.over || run.descending) return { kind: 'none' };
    if (run.ladder && dist(P.x, P.z, run.ladder.x, run.ladder.z) < 0.75) {
      run.descending = true;
      run.events.push({ type: 'descend', floor: run.floor + 1 });
      return { kind: 'down' };
    }
    if (run.cd > 0) return { kind: 'busy' };
    var m = nearestMon(run, P, 1.4);
    var fx = P.dx || 0, fz = P.dz || 0;
    if (m) {
      fx = m.x - P.x; fz = m.z - P.z;
      run.swingQ = { t: 0.15, kind: 'sword', fx: fx, fz: fz };
      run.cd = 0.42;
      return { kind: 'sword', fx: fx, fz: fz };
    }
    var ri = pickRock(run, P);
    if (ri >= 0) {
      var w = cellToWorld(run.rocks[ri].i, run.rocks[ri].j);
      fx = w.x - P.x; fz = w.z - P.z;
      run.swingQ = { t: 0.15, kind: 'pick', rock: ri, fx: fx, fz: fz };
      run.cd = 0.5;
      return { kind: 'pick', fx: fx, fz: fz };
    }
    run.swingQ = { t: 0.15, kind: 'sword', fx: fx, fz: fz };
    run.cd = 0.42;
    return { kind: 'sword', fx: fx, fz: fz, whiff: true };
  }

  function resolveSword(run, P, q) {
    var r = run._r;
    var l = Math.sqrt(q.fx * q.fx + q.fz * q.fz);
    var fx = l > 0.01 ? q.fx / l : 0, fz = l > 0.01 ? q.fz / l : 1;
    var any = false;
    run.mons.forEach(function (m) {
      if (!m.alive) return;
      var dx = m.x - P.x, dz = m.z - P.z, d = Math.sqrt(dx * dx + dz * dz);
      if (d > 0.95 + m.r) return;
      if (d > 0.2) {
        var cos = (dx * fx + dz * fz) / d;
        if (cos < Math.cos(70 * Math.PI / 180)) return;
      }
      any = true;
      var base = Math.max(1, run.atk - m.def / 2);
      var crit = r() < Math.min(0.35, run.luck / 200);
      var dmg = Math.max(1, Math.round(base * (0.85 + r() * 0.3) * (crit ? 1.6 : 1)));
      m.hp -= dmg;
      m.hitT = 0.25;
      var kl = d > 0.01 ? d : 1;
      var kb = m.boss ? 0.25 : 0.6;
      m.kx = (d > 0.01 ? dx / kl : fx) * kb / 0.15;
      m.kz = (d > 0.01 ? dz / kl : fz) * kb / 0.15;
      m.kT = 0.15;
      if (m.st === 'tele' || m.st === 'charge') { m.st = 'rest'; m.t = 0.8; }
      run.events.push({ type: 'hit', x: m.x, z: m.z, dmg: dmg, crit: crit, boss: !!m.boss, hp: Math.max(0, m.hp), maxHp: m.maxHp, name: m.name });
      if (m.hp <= 0) calmMon(run, m);
    });
    if (!any) run.events.push({ type: 'whiff' });
  }

  function calmMon(run, m) {
    m.alive = false; m.hp = 0; m.calmT = 0;
    run.calmed++;
    var xp = m.boss ? (run.floor === 5 ? 40 : (run.floor === 10 ? 80 : 140)) : Math.round(3 + run.floor * 1.2);
    run.events.push({ type: 'calm', x: m.x, z: m.z, name: m.name, boss: !!m.boss, xp: xp, mon: m.type });
    spawnDrops(run, monLoot(run, m), m.x, m.z);
    var c = worldToCell(m.x, m.z);
    if (m.boss) {
      if (run.floor >= MAX_FLOOR) {
        run.chest = { x: m.x, z: m.z };
        run.events.push({ type: 'bottom', x: m.x, z: m.z });
      } else {
        setLadder(run, c.i, c.j);
      }
      run.events.push({ type: 'bossCalm', floor: run.floor, name: m.name });
    } else if (!run.boss && !run.ladder && run._r() < 0.12) {
      setLadder(run, c.i, c.j);
    }
  }

  function resolvePick(run, q) {
    var rk = run.rocks[q.rock];
    if (!rk || !rk.alive) return;
    var pow = 1 + (run.atk >= 30 ? 1 : 0);
    rk.hp -= pow;
    rk.hitT = 0.2;
    var w = cellToWorld(rk.i, rk.j);
    if (rk.hp > 0) { run.events.push({ type: 'rockHit', x: w.x, z: w.z, kind: rk.kind }); return; }
    rk.alive = false;
    run.rockGrid[rk.j * W + rk.i] = -1;
    run.broke++;
    var left = 0;
    for (var k = 0; k < run.rocks.length; k++) if (run.rocks[k].alive) left++;
    run.events.push({ type: 'rock', x: w.x, z: w.z, kind: rk.kind, i: rk.i, j: rk.j, idx: q.rock, xp: rk.kind === 'gem' ? 3 : (rk.kind === 'ore' ? 2 : 1) });
    spawnDrops(run, rockLoot(run._r, rk.kind, run.bio, run.floor), w.x, w.z);
    if (!run.boss && !run.ladder) {
      var chance = 0.02 + 1 / Math.max(1, left);
      if (left === 0 || run._r() < chance) setLadder(run, rk.i, rk.j);
    }
  }

  /* ── 몬스터 AI ── */
  function aiStep(run, m, dt, P) {
    var r = run._r;
    var dx = P.x - m.x, dz = P.z - m.z, d = Math.sqrt(dx * dx + dz * dz) || 1;
    var ux = dx / d, uz = dz / d;
    if (m.kT > 0) {
      var kt = Math.min(dt, m.kT);
      moveMon(run, m, m.kx * kt, m.kz * kt);
      m.kT -= dt;
    }
    if (m.hitT > 0) { m.hitT -= dt; return; }
    m.t -= dt;
    var big = !!m.boss;
    if (m.type === 'jelly') {
      if (m.st === 'hop') {
        var hd = big ? 0.6 : 0.45, sp = big ? 2.0 : 1.6;
        m.hop = Math.min(1, m.hop + dt / hd);
        moveMon(run, m, m.dx * sp * dt, m.dz * sp * dt);
        if (m.hop >= 1) {
          m.st = 'rest'; m.hop = 0;
          m.t = big ? 1.4 : (0.9 + r() * 0.4);
          if (big) run.events.push({ type: 'slam', x: m.x, z: m.z });
        }
      } else if (m.t <= 0) {
        m.st = 'hop'; m.hop = 0;
        if (d < 5) { m.dx = ux; m.dz = uz; }
        else { var a = r() * Math.PI * 2; m.dx = Math.cos(a); m.dz = Math.sin(a); }
      }
      if (big && !m.split && m.hp <= m.maxHp / 2) {
        m.split = true;
        for (var s = 0; s < 2; s++) {
          var mini = makeMon('jelly', run.floor, m.x + (s ? 0.3 : -0.3), m.z, null, r);
          if (blockedCircle(run, mini.x, mini.z, mini.r, false)) { mini.x = m.x; mini.z = m.z; }
          run.mons.push(mini);
        }
        run.events.push({ type: 'split', x: m.x, z: m.z });
      }
    } else if (m.type === 'urchin') {
      var teleT = big ? 0.7 : 0.55, chSp = big ? 3.0 : 2.4, chT = big ? 0.9 : 0.7;
      if (m.st === 'tele') {
        m.shake = 1;
        if (m.t <= 0) { m.st = 'charge'; m.t = chT; m.dx = ux; m.dz = uz; m.shake = 0; }
      } else if (m.st === 'charge') {
        var hit = moveMon(run, m, m.dx * chSp * dt, m.dz * chSp * dt);
        if (m.t <= 0 || hit) { m.st = 'rest'; m.t = big ? 1.2 : 1.0; }
      } else {
        if (m.st !== 'wander') { if (m.t <= 0) { m.st = 'wander'; m.t = 1.5 + r(); var a2 = r() * Math.PI * 2; m.dx = Math.cos(a2); m.dz = Math.sin(a2); } }
        else {
          if (moveMon(run, m, m.dx * 0.5 * dt, m.dz * 0.5 * dt) || m.t <= 0) {
            m.t = 1.5 + r(); var a3 = r() * Math.PI * 2; m.dx = Math.cos(a3); m.dz = Math.sin(a3);
          }
          if (d < (big ? 4 : 3.2) && r() < dt * 1.5) { m.st = 'tele'; m.t = teleT; }
        }
      }
    } else {
      /* 해파리 · 아귀: 둥실둥실 따라오기 */
      if (m.st === 'tele') {
        m.shake = 1;
        if (m.t <= 0) { m.st = 'charge'; m.t = 0.5; m.dx = ux; m.dz = uz; m.shake = 0; }
      } else if (m.st === 'charge') {
        moveMon(run, m, m.dx * 4 * dt, m.dz * 4 * dt);
        if (m.t <= 0) { m.st = 'rest'; m.t = 3.2; }
      } else {
        var wob = Math.sin(run.time * 2.1 + m.seed) * 0.6;
        var sp2 = d < 6 ? 0.7 : 0.3;
        moveMon(run, m, (ux + -uz * wob) * sp2 * dt, (uz + ux * wob) * sp2 * dt);
        if (big && m.t <= 0 && d < 5) { m.st = 'tele'; m.t = 0.6; }
      }
    }
    m.face = Math.atan2(m.st === 'charge' || m.st === 'hop' ? m.dx : ux, m.st === 'charge' || m.st === 'hop' ? m.dz : uz);
  }

  /* ── 매 프레임 ── */
  function step(run, dt, P) {
    var out = { kx: 0, kz: 0 };
    if (!run || run.over) return out;
    dt = Math.max(0, Math.min(0.1, dt || 0));
    run.time += dt;
    if (run.iT > 0) run.iT -= dt;
    if (run.cd > 0) run.cd -= dt;
    if (run.swingQ) {
      run.swingQ.t -= dt;
      if (run.swingQ.t <= 0) {
        var q = run.swingQ; run.swingQ = null;
        if (q.kind === 'sword') resolveSword(run, P, q); else resolvePick(run, q);
      }
    }
    var k;
    for (k = 0; k < run.rocks.length; k++) if (run.rocks[k].hitT > 0) run.rocks[k].hitT -= dt;
    for (k = 0; k < run.mons.length; k++) {
      var m = run.mons[k];
      if (!m.alive) { m.calmT += dt; continue; }
      aiStep(run, m, dt, P);
      if (run.descending) continue;
      var d = dist(P.x, P.z, m.x, m.z);
      if (run.iT <= 0 && d < m.r + PLAYER_R && m.hitT <= 0) {
        var dmg = Math.max(2, Math.round(m.atk - run.def * 0.5));
        run.hp = Math.max(0, run.hp - dmg);
        run.iT = 1.0;
        var l = d > 0.01 ? d : 1;
        out.kx = (d > 0.01 ? (P.x - m.x) / l : 0) * 0.45;
        out.kz = (d > 0.01 ? (P.z - m.z) / l : 1) * 0.45;
        run.events.push({ type: 'hurt', dmg: dmg, hp: run.hp, maxHp: run.maxHp, name: m.name });
        if (run.hp <= 0) { run.over = true; run.events.push({ type: 'faint', floor: run.floor }); return out; }
      }
    }
    /* 드롭: 튀어나왔다가 주인공에게 끌려온다 */
    for (k = run.drops.length - 1; k >= 0; k--) {
      var dr = run.drops[k];
      dr.age += dt;
      if (dr.y > 0.12 || dr.vy > 0) {
        dr.vy -= 9 * dt; dr.y += dr.vy * dt;
        if (dr.y <= 0.12) { dr.y = 0.12; dr.vy = 0; dr.vx *= 0.3; dr.vz *= 0.3; }
      }
      var nx = dr.x + dr.vx * dt, nz = dr.z + dr.vz * dt;
      if (!solidAt(run, nx, dr.z, false)) dr.x = nx; else dr.vx = -dr.vx * 0.4;
      if (!solidAt(run, dr.x, nz, false)) dr.z = nz; else dr.vz = -dr.vz * 0.4;
      dr.vx *= Math.max(0, 1 - 3 * dt); dr.vz *= Math.max(0, 1 - 3 * dt);
      var dd = dist(P.x, P.z, dr.x, dr.z);
      if (dr.age > 0.45 && dd < 1.3) {
        var pull = 4 * dt / Math.max(dd, 0.05);
        dr.x += (P.x - dr.x) * Math.min(1, pull); dr.z += (P.z - dr.z) * Math.min(1, pull);
        dd = dist(P.x, P.z, dr.x, dr.z);
      }
      if (dr.age > 0.45 && dd < 0.45) {
        run.drops.splice(k, 1);
        if (dr.kind === 'mat') run.inv.mats[dr.id] = (run.inv.mats[dr.id] | 0) + dr.n;
        else if (dr.kind === 'shell') run.inv.shells += dr.n;
        else run.inv.food[dr.id] = (run.inv.food[dr.id] | 0) + dr.n;
        run.events.push({ type: 'pickup', kind: dr.kind, id: dr.id, n: dr.n });
      }
    }
    /* 사다리 칸 한가운데를 밟아도 내려간다 */
    if (run.ladder && !run.descending && dist(P.x, P.z, run.ladder.x, run.ladder.z) < 0.2) {
      run.descending = true;
      run.events.push({ type: 'descend', floor: run.floor + 1 });
    }
    return out;
  }

  function heal(run, n) {
    if (!run || run.over) return 0;
    var before = run.hp;
    run.hp = Math.min(run.maxHp, run.hp + Math.max(0, n | 0));
    return run.hp - before;
  }

  function drain(run) {
    if (!run) return [];
    var ev = run.events; run.events = [];
    return ev;
  }

  function aliveRocks(run) { var n = 0; run.rocks.forEach(function (r) { if (r.alive) n++; }); return n; }
  function aliveMons(run) { var n = 0; run.mons.forEach(function (m) { if (m.alive) n++; }); return n; }

  return {
    W: W, H: H, CELL: CELL, HALF: HALF, MAX_FLOOR: MAX_FLOOR, BOSS_FLOORS: BOSS_FLOORS, BOSS_INFO: BOSS_INFO,
    MON_NAMES: MON_NAMES, PLAYER_R: PLAYER_R,
    rng: rng, biomeId: biomeId, cellToWorld: cellToWorld, worldToCell: worldToCell,
    genFloor: genFloor, createRun: createRun, step: step, swing: swing, target: target, heal: heal,
    drain: drain, solidAt: solidAt, aliveRocks: aliveRocks, aliveMons: aliveMons
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MINE;
