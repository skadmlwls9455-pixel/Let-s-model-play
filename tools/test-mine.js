/* tools/test-mine.js — 실시간 동굴 탐험 엔진(js/mine.js) 단위 테스트 (Node 전용) */
'use strict';

const MINE = require('../js/mine.js');

let pass = 0, fail = 0;
function ok(cond, msg) {
  if (cond) { pass++; }
  else { fail++; console.error('FAIL:', msg); }
}

const HS = { maxHp: 76, atk: 12, def: 5, luck: 18 };
const W = MINE.W, H = MINE.H;

function reachable(run) {
  const seen = new Set();
  const q = [[run.entry.i, run.entry.j]];
  seen.add(run.entry.i + ',' + run.entry.j);
  while (q.length) {
    const [i, j] = q.pop();
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => {
      const x = i + a, y = j + b, k = x + ',' + y;
      if (x < 0 || y < 0 || x >= W || y >= H || seen.has(k) || run.tiles[y * W + x]) return;
      seen.add(k); q.push([x, y]);
    });
  }
  return seen;
}

/* 1. 지형: 모든 층 · 여러 씨앗에서 연결 · 입구 비움 · 충분히 넓음 */
{
  let allOk = true, wideOk = true, entryOk = true, rockOk = true, monOk = true;
  for (let f = 1; f <= 15; f++) {
    for (let s = 0; s < 12; s++) {
      const run = MINE.createRun(f, s * 977 + 13, HS);
      const seen = reachable(run);
      let open = 0;
      for (let k = 0; k < W * H; k++) if (!run.tiles[k]) { open++; if (!seen.has((k % W) + ',' + Math.floor(k / W))) allOk = false; }
      if (open < (W - 2) * (H - 2) * 0.38) wideOk = false;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        const id = (run.entry.j + b) * W + run.entry.i + a;
        if (run.tiles[id] || run.rockGrid[id] >= 0) entryOk = false;
      }
      run.rocks.forEach(r => { if (run.tiles[r.j * W + r.i]) rockOk = false; });
      run.mons.forEach(m => { if (MINE.solidAt(run, m.x, m.z, false)) monOk = false; });
      for (let i = 0; i < W; i++) { if (!run.tiles[i] || !run.tiles[(H - 1) * W + i]) allOk = false; }
    }
  }
  ok(allOk, '모든 빈 칸이 입구와 이어지고 테두리는 벽');
  ok(wideOk, '층마다 빈 칸이 38% 이상');
  ok(entryOk, '입구 3x3은 벽·바위 없이 비어 있음');
  ok(rockOk, '바위는 바닥 칸에만');
  ok(monOk, '몬스터는 빈 칸에서 시작');
}

/* 2. 같은 씨앗이면 같은 층 */
{
  const a = MINE.createRun(3, 4242, HS), b = MINE.createRun(3, 4242, HS);
  ok(JSON.stringify(a.tiles) === JSON.stringify(b.tiles) && a.rocks.length === b.rocks.length && a.mons.length === b.mons.length, '씨앗 결정성');
  const c = MINE.createRun(3, 4243, HS);
  ok(JSON.stringify(a.tiles) !== JSON.stringify(c.tiles), '씨앗이 다르면 다른 지형');
}

/* 3. 일반 층: 바위를 모두 깨면 사다리가 반드시 나옴 */
{
  let found = 0, tries = 0;
  for (let s = 1; s <= 20; s++) {
    const run = MINE.createRun(2, s, HS);
    run.mons.forEach(m => { m.alive = false; });
    tries++;
    for (let k = 0; k < run.rocks.length && !run.ladder; k++) {
      const rk = run.rocks[k];
      let guard = 0;
      while (rk.alive && guard++ < 10) {
        const w = MINE.cellToWorld(rk.i, rk.j);
        const P = { x: w.x + 0.5, z: w.z, dx: -1, dz: 0 };
        run.cd = 0;
        run.swingQ = { t: 0, kind: 'pick', rock: k, fx: -1, fz: 0 };
        MINE.step(run, 0.016, P);
      }
    }
    if (run.ladder) found++;
    ok(!run.ladder || !run.tiles[run.ladder.j * W + run.ladder.i], '사다리는 바닥 칸 위');
  }
  ok(found === tries, '모든 바위를 깨기 전에 사다리 발견 (' + found + '/' + tries + ')');
}

/* 4. 곡괭이: 바위 옆에서 행동 버튼 → 채굴, 드롭이 튀어나오고 줍기 이벤트 */
{
  let picked = false, pickedKind = false;
  for (let s = 1; s <= 30 && !picked; s++) {
    const run = MINE.createRun(1, s, HS);
    run.mons.forEach(m => { m.alive = false; });
    const rk = run.rocks.find(r => r.kind === 'drift' || r.kind === 'kelp');
    if (!rk) continue;
    const w = MINE.cellToWorld(rk.i, rk.j);
    const P = { x: w.x, z: w.z + 0.55, dx: 0, dz: -1 };
    ok(MINE.target(run, P) === 'pick', '바위 앞에서는 곡괭이 표시');
    const res = MINE.swing(run, P);
    ok(res.kind === 'pick', '행동 버튼이 곡괭이질');
    for (let t = 0; t < 120; t++) {
      MINE.step(run, 1 / 30, P);
      const ev = MINE.drain(run);
      if (ev.some(e => e.type === 'rock')) pickedKind = true;
      if (ev.some(e => e.type === 'pickup')) { picked = true; break; }
    }
  }
  ok(pickedKind, '바위가 깨짐');
  ok(picked, '튀어나온 재료를 주움');
}

/* 5. 검: 몬스터 앞에서는 검 · 데미지 · 진정 · 보상 */
{
  const run = MINE.createRun(1, 77, HS);
  run.mons.forEach((m, k) => { if (k) m.alive = false; });
  const m = run.mons[0];
  m.hitT = 99; /* 움직이지 않게 */
  const P = { x: m.x, z: m.z + 0.7, dx: 0, dz: -1 };
  ok(MINE.target(run, P) === 'sword', '몬스터 앞에서는 검 표시');
  let calm = false, hits = 0;
  for (let n = 0; n < 20 && !calm; n++) {
    run.cd = 0; m.hitT = 0; m.st = 'rest'; m.t = 99; m.x = P.x; m.z = P.z - 0.7;
    MINE.swing(run, P);
    for (let t = 0; t < 10; t++) MINE.step(run, 0.02, { x: P.x, z: P.z });
    const ev = MINE.drain(run);
    hits += ev.filter(e => e.type === 'hit').length;
    if (ev.some(e => e.type === 'calm')) calm = true;
    run.iT = 99;
  }
  ok(hits >= 1 && calm, '검으로 두드려 진정 (' + hits + '번)');
  ok(run.drops.length >= 1, '진정하면 조개/재료가 떨어짐');
}

/* 6. 접촉 피해 · 무적 시간 · 기절 */
{
  const run = MINE.createRun(4, 9, HS);
  const m = run.mons[0];
  const P = { x: m.x, z: m.z };
  run.mons.forEach((o, k) => { if (k) o.alive = false; });
  m.hitT = 0; m.st = 'rest'; m.t = 99;
  let out = MINE.step(run, 0.016, P);
  let ev = MINE.drain(run);
  ok(ev.some(e => e.type === 'hurt') && run.hp < run.maxHp, '몬스터에 닿으면 체력 감소');
  ok(Math.abs(out.kx) + Math.abs(out.kz) > 0, '닿으면 살짝 밀려남');
  const hp1 = run.hp;
  MINE.step(run, 0.016, P);
  ok(run.hp === hp1, '맞은 직후 무적 시간');
  ok(MINE.heal(run, 20) > 0, '회복 음식으로 체력 회복');
  let fainted = false;
  for (let t = 0; t < 2000 && !fainted; t++) {
    run.iT = 0; m.x = P.x; m.z = P.z; m.hitT = 0; m.st = 'rest'; m.t = 99;
    MINE.step(run, 0.016, P);
    if (MINE.drain(run).some(e => e.type === 'faint')) fainted = true;
  }
  ok(fainted && run.over, '체력이 다하면 기절 이벤트');
}

/* 7. 보스 층: 보스 1마리 · 진정 시 사다리(5,10) · 15층은 바닥 상자 */
{
  [5, 10, 15].forEach(f => {
    const run = MINE.createRun(f, 31, Object.assign({}, HS, { atk: 400 }));
    const bosses = run.mons.filter(m => m.boss);
    ok(bosses.length === 1, f + '층 보스 1마리');
    ok(!run.ladder, f + '층 사다리는 처음엔 숨김');
    const b = bosses[0];
    run.mons.forEach(m => { if (!m.boss) m.alive = false; });
    let ev = [];
    for (let n = 0; n < 10 && b.alive; n++) {
      b.hitT = 0; b.st = 'rest'; b.t = 99;
      const P = { x: b.x, z: b.z + 0.8, dx: 0, dz: -1 };
      run.cd = 0; run.iT = 99;
      MINE.swing(run, P);
      for (let t = 0; t < 10; t++) MINE.step(run, 0.02, P);
      ev = ev.concat(MINE.drain(run));
    }
    ok(!b.alive && ev.some(e => e.type === 'bossCalm'), f + '층 보스 진정');
    if (f < 15) ok(!!run.ladder, f + '층 보스 진정 후 사다리');
    else ok(!!run.chest && ev.some(e => e.type === 'bottom') && !run.ladder, '15층 바닥 상자');
  });
}

/* 8. 사다리 옆에서 행동 버튼 → 내려가기 이벤트 */
{
  const run = MINE.createRun(2, 5, HS);
  run.mons.forEach(m => { m.alive = false; });
  const e = run.entryPos;
  run.ladder = { i: run.entry.i, j: run.entry.j, x: e.x, z: e.z };
  const P = { x: e.x + 0.5, z: e.z, dx: -1, dz: 0 };
  ok(MINE.target(run, P) === 'down', '사다리 옆에서는 내려가기 표시');
  const r = MINE.swing(run, P);
  ok(r.kind === 'down' && MINE.drain(run).some(x => x.type === 'descend' && x.floor === 3), '내려가기 이벤트');
}

/* 9. 몬스터는 벽을 뚫지 않음 (긴 시뮬레이션) */
{
  let inWall = false;
  for (let s = 0; s < 6; s++) {
    const run = MINE.createRun(7 + s, s + 100, Object.assign({}, HS, { maxHp: 99999 }));
    const P = { x: run.entryPos.x, z: run.entryPos.z };
    for (let t = 0; t < 900; t++) {
      run.iT = 99;
      MINE.step(run, 1 / 30, P);
      MINE.drain(run);
      run.mons.forEach(m => { if (m.alive && MINE.solidAt(run, m.x, m.z, m.type === 'flyer')) inWall = true; });
    }
  }
  ok(!inWall, '몬스터가 벽/바위 속으로 들어가지 않음');
}

console.log('test-mine: ' + pass + ' passed, ' + fail + ' failed');
if (fail) process.exit(1);
