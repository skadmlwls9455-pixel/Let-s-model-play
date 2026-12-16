/* 마을 (갈래 V) 브라우저 시험 — 11-21 7차. docs/VILLAGE.md
   마을에 서 있는 것 · 단추 열 개 · NPC 문어 · 카페 자리 · 드로우콜. 땅과 등록부 배관 (갈래 W) 이 있으면 그 위에서, 없으면 장면의 시험 스텁
   (scene.debugVillageStub — 걷는 띠와 땅을 광장까지 늘리고 builders 를 부른다) 위에서 돈다. 결과 줄 머리의 'mode' 가 어느 쪽인지 말한다.
   실행: NODE_PATH=$(npm root -g) node tools/test-village-live.js */
var path = require('path');
var pw; try { pw = require('playwright'); } catch (e) { console.error('playwright 가 없다 (NODE_PATH=$(npm root -g))'); process.exit(2); }
var ROOT = path.resolve(__dirname, '..'), pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; console.error('  ✗ ' + m); } }
var T0 = Date.now(); function lap(m) { if (process.env.VIL_LAP) console.log('  [' + ((Date.now() - T0) / 1000).toFixed(0) + ' s] ' + m); }
var RED = '#e0564b', BORN = '2026-11-06T10:00:00.000Z';
var REC = { v: 2, octopus: { name: '뚜루', born: BORN, trips: 0, invites: 8, days: ['2026-11-06'], affinity: {}, visits: {}, state: 'idle', color: RED, colors: [{ at: BORN, date: '2026-11-06', color: RED, how: 'first', by: 'player' }] },
  room: { lantern: 8, souvenirs: [], posterOrder: [] }, trips: [], notes: {}, curiosityNotes: [], salon: { asks: [] }, settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: RED, flipped: false, style: 'pixel', pixelFont: true, albumSeen: 0 } };
var NPCS = [{ id: 'clothes', color: '#5c86b0', hat: 'beret', pose: 'stand' }, { id: 'goods', color: '#e8b04a', hat: 'cap', pose: 'stand' }, { id: 'cafe', color: '#9a5058', hat: 'apron', pose: 'stand' },
  { id: 'sleep-1', color: '#8cc05a', hat: 'none', pose: 'sleep' }, { id: 'sleep-2', color: '#e39a8c', hat: 'none', pose: 'sleep' }];
var BTNS = ['btn-shop-clothes', 'btn-shop-goods', 'btn-cafe-seat', 'btn-cafe-lp', 'btn-plaza-stage', 'btn-plaza-board', 'btn-npc-clothes', 'btn-npc-goods', 'btn-npc-cafe', 'btn-in-clothes', 'btn-in-goods', 'btn-in-cafe', 'btn-in-hall'];   /* 바깥의 단추 열셋 (가게 · 카페 · 광장 · 문어 셋 · 문 넷) */
var BTNS2 = ['btn-in-home-1', 'btn-in-home-2', 'btn-in-home-3', 'btn-in-home-4', 'btn-in-salon', 'btn-npc-sleep-1', 'btn-npc-sleep-2', 'btn-npc-sleep-3', 'btn-npc-sleep-4'];   /* 11-24 문어 집 넷 · 미용실의 문 + 집 문어 넷 (낮엔 밖 — 그 문어가 그려진 자리 위) */
var NPCS4 = NPCS.concat([{ id: 'sleep-3', color: '#8898b0', hat: 'none', pose: 'stand' }, { id: 'sleep-4', color: '#b0a088', hat: 'none', pose: 'stand' }, { id: 'stylist', color: '#c46a86', hat: 'beret', pose: 'stand' }]);

async function open(browser, q, look, reduce) {   /* reduce = 움직임 줄이기 (설정 + 기기) */
  var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: 'ko-KR', hasTouch: true, isMobile: true, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  var rec = JSON.parse(JSON.stringify(REC)); if (reduce) rec.settings.motion = 'reduce';
  var page = await ctx.newPage(), errs = [];
  page.on('pageerror', function (e) { errs.push('pageerror: ' + e.message); });
  page.on('console', function (m) { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await page.addInitScript({ content: 'window.__ppolAwakeMs = 0; localStorage.setItem("ppolppol_v2", ' + JSON.stringify(JSON.stringify(rec)) + '); window.__ppolTest = { today: "2026-11-14" }; window.__ppolLook = ' + JSON.stringify(Object.assign({ season: 'autumn' }, look || { hour: 13, weather: 'clear' })) + ';' });   /* 철은 가을로 고정 (12-01: 철을 기기 달력으로 정하니 12 월엔 겨울이라 눈 · 지붕 시험이 날짜 따라 깨졌다) */
  await page.goto('file://' + ROOT + '/index.html?dev=0&intro=0&style=pixel' + (q || ''));
  await page.waitForSelector('#btn-go:not(.away)', { timeout: 30000 });
  return { ctx: ctx, page: page, errs: errs };
}
/* 페이지 안 도우미: 마당으로 나가 (스텁이면 먼저 켠다) 마을을 짓고, 자리 옮기기 · 프레임 밀기 */
async function village(page) {
  return page.evaluate(async function () {
    var sc = APP.scene, K = Math.SQRT1_2, stub = typeof sc.debugVillageStub === 'function' ? sc.debugVillageStub() : false;
    await APP.goRoom('yard'); await new Promise(function (r) { setTimeout(r, 1200); });
    window.__V = {
      stub: stub,
      at: function (s, t) {   /* 내 캐릭터를 (s, t) 에 놓고 화면이 따라오게 한다 (따라가기는 스틱을 쥔 동안만이라 제자리에서 앞뒤로 민다) */
        sc.debugPlayerAt((s + t) * K, (s - t) * K);
        for (var f = 0; f < 160; f++) { sc.setPlayerInput({ x: 0, y: f % 2 ? 1 : -1 }); sc.debugSim(0.1, 1); }
        sc.setPlayerInput(null); sc.debugPlayerAt((s + t) * K, (s - t) * K); sc.debugSim(0.1, 6); this.frame();
      },
      frame: function () { sc.debugStep(0.1); if (stub) sc.debugVillageFrame(0.1); sc.debugStep(0.1); },
      run: async function (n, until) { for (var i = 0; i < n; i++) { sc.debugSim(0.05, 2); if (stub) sc.debugVillageFrame(0.1); await new Promise(function (r) { setTimeout(r, 0); }); if (until && until()) return true; } return !until; },
      st: function () { var a = sc.player().at; return [(a[0] + a[2]) * K, (a[0] - a[2]) * K]; },
      clock: function (h) { window.__ppolLook.hour = h; sc.setTime(h, true); }   /* 장면 시각과 앱 시계를 같이 — 앱은 1 분마다 scene.setTime(hourNow()) 를 불러 (hourNow = __ppolLook.hour) 장면만 바꾸면 그 틱에 되돌아간다 (11-28 검토) */
    };
    return { stub: stub, info: sc.villageInfo(), view: sc.view() };
  });
}

(async function () {
  var browser = await pw.chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    /* ── A. 마을 위에서 ── */
    var o = await open(browser, '&wide=1'), page = o.page;
    var v = await village(page), mode = v.stub ? 'stub (갈래 W 없음)' : 'wide (갈래 W 의 땅)';
    console.log('mode: ' + mode);
    ok(v.view === 'yard' && v.info.on && v.info.built, '마당에 나가면 마을이 지어진다');
    ok(v.info.reg.builders >= 1 && v.info.reg.spots >= 10 && v.info.reg.boxes >= 6 && v.info.reg.circles >= 30 && v.info.reg.segments >= 4 && v.info.reg.frame >= 1, '등록부가 채워졌다 ' + JSON.stringify(v.info.reg));

    lap('A1. NPC');
    /* A1. NPC: npcSet 으로 나타나고 사라진다 · 자리 = npcSpots · 표시 */
    var n1 = await page.evaluate(function (list) {
      var sc = APP.scene, r = {}; r.spots = sc.npcSpots(); r.n = sc.npcSet(list); __V.frame(); r.info = sc.villageInfo().npcs;
      r.mark = sc.npcMark('clothes', true); r.marks = sc.villageInfo().marks; r.markNo = sc.npcMark('sleep-3', true); sc.npcMark('clothes', false); r.marks0 = sc.villageInfo().marks;
      r.same = sc.npcSet(list); r.one = sc.npcSet([list[0], { id: 'nobody', color: '#ffffff' }, { id: 'goods', color: 'red', hat: 'crown', pose: 'dance' }]); r.info1 = sc.villageInfo().npcs;
      r.zero = sc.npcSet([], { all: true }); r.info0 = sc.villageInfo().npcs; sc.npcSet(list); return r;
    }, NPCS);
    ok(n1.spots.length === 7 && n1.spots.every(function (s) { return typeof s.x === 'number' && typeof s.z === 'number' && typeof s.face === 'number'; }), 'npcSpots 일곱');
    ok(n1.n === 5 && n1.info.length === 5, 'npcSet 다섯 → 다섯이 그려진다');
    ok(n1.info.every(function (q) { var s = n1.spots.filter(function (p) { return p.id === q.id; })[0]; return s && Math.abs(s.x - q.at[0]) < 1e-6 && Math.abs(s.z - q.at[2]) < 1e-6 && Math.abs(q.at[1] - s.y) <= 0.05; }), '그려진 자리 = npcSpots');
    ok(n1.mark === true && n1.marks.join() === 'clothes' && n1.markNo === false && n1.marks0.length === 0, 'npcMark 켜고 끄기 (없는 문어는 false)');
    ok(n1.same === 5 && n1.one === 2 && n1.info1.length === 2, '목록에 없는 문어는 지워진다 · 모르는 id 는 버린다 · 모르는 모자 · 자세는 기본값');
    ok(n1.zero === 0 && n1.info0.length === 0, 'npcSet([]) 은 모두 지운다');

    lap('A2. 단추');
    /* A2. 단추: 자리가 화면 안이면 단추가 그 위에 · 밖이면 숨는다 (여섯 곳에서) */
    var seen = {};
    await page.evaluate(function (list) { APP.scene.npcSet(list); }, NPCS4);   /* 집 문어 넷 다 (낮 13 시 = 밖) */
    for (var pt of [[26.5, -1.8], [26.5, 1.8], [25.6, -2.15], [33.5, 4.6], [32.4, 6.2], [41.2, -1.5], [44.4, 2.6], [16.1, -2.6], [16.1, 2.6], [41.9, -7.5], [41.9, 7.5], [19.6, -2.7], [33.4, -2.0], [55, -7.9], [55.3, 4.7]]) {
      var b2 = await page.evaluate(function (a) {
        __V.at(a.pt[0], a.pt[1]); var sc = APP.scene, box = document.getElementById('scene').getBoundingClientRect(), out = [], drawn = {};
        sc.villageInfo().npcs.forEach(function (q) { drawn[q.id] = q.at; });
        a.btns.forEach(function (id) {
          var el = document.getElementById(id), sp = VILLAGE.spot(id) || VILLAGE.DOORS.filter(function (d) { return d.btn === id; })[0], q = VILLAGE.xz(sp.s, sp.t), r = el.getBoundingClientRect();
          var res = /^btn-npc-sleep/.test(id), at = res ? drawn[sp.npc] : null, p = res ? (at ? sc.screenOf(at[0], at[1] + 0.35, at[2]) : { x: -999, y: -999 }) : sc.screenOf(q[0], sp.y, q[1]);   /* 집 문어 단추 = 그려진 문어 위 (바닷가는 모래 높이) */
          out.push({ id: id, hidden: el.hidden, px: [p.x, p.y], rect: [r.left - box.left, r.top - box.top, r.width, r.height], w: box.width, h: box.height });
        });
        return out;
      }, { pt: pt, btns: BTNS.concat(BTNS2) });
      b2.forEach(function (q) {
        var inside = q.px[0] > 30 && q.px[0] < q.w - 30 && q.px[1] > 80 && q.px[1] < q.h - 120;   /* 가장자리 · 위 막대 · 아래 단추 자리는 판단하지 않는다 */
        if (!q.hidden) { seen[q.id] = true; ok(q.rect[2] >= 44 && q.rect[3] >= 44, q.id + ' 단추가 44 px 이상'); if (inside) ok(q.px[0] >= q.rect[0] - 2 && q.px[0] <= q.rect[0] + q.rect[2] + 2 && q.px[1] >= q.rect[1] - 2 && q.px[1] <= q.rect[1] + q.rect[3] + 2, q.id + ' 단추가 자리 위에 있다 (' + pt + ')'); }
        else if (inside) ok(false, q.id + ' 자리가 화면 안인데 단추가 숨었다 (' + pt + ') ' + JSON.stringify(q.px.map(Math.round)));
      });
    }
    ok(BTNS2.every(function (id) { return seen[id] || v.stub; }), '새 단추 아홉 (집 문 넷 · 미용실 문 · 집 문어 넷) 이 다 한 번은 보였다: ' + BTNS2.filter(function (id) { return !seen[id]; }).join(' '));
    await page.evaluate(function (list) { APP.scene.npcSet(list); }, NPCS);
    ok(BTNS.every(function (id) { return seen[id] || (v.stub && /clothes$/.test(id) && id !== 'btn-npc-clothes'); }),   /* 스텁 (W 가 합쳐지기 전 · 화면 폭 6.7 m) 에선 옷가게 문 · 옷걸이가 화면 가장자리 22 px 밖 — W 의 10 m 화면에선 보인다 */ '바깥 단추 열셋이 다 한 번은 보였다: ' + BTNS.filter(function (id) { return !seen[id]; }).join(' '));

    lap('A3. 누르면');
    /* A3. 누르면 걸어가서 누른다 (멀리서) · 가까이서는 바로 · 걷다가 스틱을 밀면 눌리지 않는다 */
    var t3 = await page.evaluate(async function () {
      var sc = APP.scene, r = {}, el = document.getElementById('btn-npc-clothes'), n = 0, sp = VILLAGE.spot('npcClothes');
      el.addEventListener('click', function () { n++; });
      __V.at(27.5, 1.6); r.near0 = sc.villageNear('btn-npc-clothes');
      el.click(); r.n0 = n; r.walking = sc.player().walking;
      r.done = await __V.run(200, function () { return n > 0; }); r.n1 = n; var p = __V.st(); r.d = Math.hypot(p[0] - sp.stand[0], p[1] - sp.stand[1]); r.near1 = sc.villageNear('btn-npc-clothes');
      el.click(); r.n2 = n;
      __V.at(27.5, 1.6); el.click(); await __V.run(4); sc.setPlayerInput({ x: 1, y: 0 }); await __V.run(6); sc.setPlayerInput(null); await __V.run(60); r.n3 = n;
      /* 식탁 너머에서 카페 자리 단추: 길 찾기로 돌아가 선다 */
      var seat = document.getElementById('btn-cafe-seat'), m = 0; seat.addEventListener('click', function () { m++; });
      __V.at(34.6, 5.6); seat.click(); r.seatDone = await __V.run(260, function () { return m > 0; }); var q = __V.st(), a = VILLAGE.CAFE.seat.aisle; r.seatD = Math.hypot(q[0] - a[0], q[1] - a[1]);
      return r;
    });
    ok(t3.near0 === false && t3.n0 === 0 && t3.walking, '멀리서 누르면 바로 눌리지 않고 걷기 시작한다');
    ok(t3.done && t3.n1 === 1 && t3.d <= 0.35 && t3.near1 === true, '걸어가 선 뒤 한 번 눌린다 (자리에서 ' + t3.d.toFixed(2) + ' m)');
    ok(t3.n2 === 2, '가까이서는 바로 눌린다');
    ok(t3.n3 === 2, '걷다가 스틱을 밀면 눌리지 않는다');
    ok(t3.seatDone && t3.seatD <= 0.35, '식탁 너머에서 카페 자리까지 돌아가 선다 (' + t3.seatD.toFixed(2) + ' m)');

    /* A3b. 11-28 (검증) 길 찾기가 내 캐릭터가 부딪히는 것 모두 (등록부: 숲길 벤치 · 덤불 · 해변 배 · 바위 · 표지판) 를 돌아간다.
       가. 셈만: 걷는 곳의 격자 → 모든 문 · 자리. 어느 구간도 둘레 (r + 몸 0.25) 를 파고들지 않고 걷는 곳을 벗어나지 않는다
       나. 진짜 걸음 (60 프레임 걸음): 검증에서 섰던 자리들 — 한 번 눌러 서는 자리 0.3 m 안에 서고, 길을 다시 잡지 않는다 */
    lap('A3b. 길 찾기');
    var t3b = await page.evaluate(async function () {
      var sc = APP.scene, K = Math.SQRT1_2, BODY = 0.25, cols = sc.debugVillageCols(), r = { nC: cols.circles.length, nB: cols.boxes.length, n: 0, hit: 0, walk: 0, first: '', maxMs: 0, walks: [] };
      function pen(x, z) { var p = -1e9, i, c, b, d; for (i = 0; i < cols.circles.length; i++) { c = cols.circles[i]; d = c[2] + BODY - Math.hypot(x - c[0], z - c[1]); if (d > p) p = d; }
        for (i = 0; i < cols.boxes.length; i++) { b = cols.boxes[i]; d = Math.min(x - (Math.min(b[0], b[2]) - BODY), Math.max(b[0], b[2]) + BODY - x, z - (Math.min(b[1], b[3]) - BODY), Math.max(b[1], b[3]) + BODY - z); if (d > p) p = d; } return p; }
      var targets = VILLAGE.SPOTS.map(function (sp) { return [sp.btn, sp.stand]; }).concat(VILLAGE.DOORS.map(function (d) { return [d.btn, d.stand]; })), starts = [];
      for (var s = 5.3; s <= 65.5; s += 0.9) for (var t = -11.5; t <= 11.5; t += 0.7) { if (VILLAGE.inWalk(s, t, 0.1) && pen((s + t) * K, (s - t) * K) < -0.05) starts.push([+s.toFixed(2), +t.toFixed(2)]); }   /* 부두 (s 59.7 ~ 65.7) 까지 */
      r.starts = starts.length; r.pier = starts.filter(function (q) { return q[0] > 59.8; }).length; r.direct = 0;
      starts.forEach(function (p, pi) { targets.forEach(function (tg, ti) {
        if ((pi * 7 + ti) % 5) return;
        var t0 = performance.now(), rt = VILLAGE.route(p, tg[1], null, cols), ms = performance.now() - t0, prev = p, eq = [(tg[1][0] + tg[1][1]) * K, (tg[1][0] - tg[1][1]) * K], pe = Math.max(0, pen(eq[0], eq[1])), bad = '';
        r.n++; if (ms > r.maxMs) r.maxMs = ms;
        rt.forEach(function (q2, li) {
          var a = [(prev[0] + prev[1]) * K, (prev[0] - prev[1]) * K], b = [(q2[0] + q2[1]) * K, (q2[0] - q2[1]) * K], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(L / 0.03));
          for (var k = 0; k <= n; k++) { var u = k / n, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u;
            if (!VILLAGE.inWalk((x + z) * K, (x - z) * K, -0.03)) bad = bad || 'walk'; if (pen(x, z) > (li === rt.length - 1 ? pe : 0) + 1e-6) bad = 'hit'; }
          prev = q2;
        });
        if (bad === 'hit') r.hit++; else if (bad === 'walk') r.walk++;
        if (bad && rt.length === 1) r.direct++;
        if (bad && !r.first) r.first = bad + ' (' + p + ') → ' + tg[0] + ' ' + rt.length + ' 구간';
      }); });
      /* 나. 진짜 걸음 */
      async function go(from, id) {
        var sp = VILLAGE.spot(id) || VILLAGE.DOORS.filter(function (d) { return d.btn === id; })[0], done = false, val, n = 0, a0 = sc.debugVillageWalk().again;
        sc.setPlayerInput(null); sc.debugPlayerAt((from[0] + from[1]) * K, (from[0] - from[1]) * K); sc.debugSim(1 / 60, 2);
        sc.villageGo(id).then(function (v) { done = true; val = v; }); await new Promise(function (res) { setTimeout(res, 0); });
        while (!done && n++ < 1500) { sc.debugSim(1 / 60, 3); await new Promise(function (res) { setTimeout(res, 0); }); }
        var q = __V.st(); return { from: from, id: id, val: done ? val : 'PENDING', d: +Math.hypot(q[0] - sp.stand[0], q[1] - sp.stand[1]).toFixed(3), again: sc.debugVillageWalk().again - a0, end: sc.debugVillageWalk().end, legs: VILLAGE.route(from, sp.stand, null, cols).length };
      }
      var W = [[[5.5, 0], 'btn-in-home-1'], [[10, 2.2], 'btn-in-home-1'], [[10, 2.75], 'btn-in-home-1'], [[13, -1.1], 'btn-in-home-1'], [[5.5, 0], 'btn-npc-sleep-1'],
        [[51.2, -1.2], 'btn-npc-sleep-3'], [[46.3, 0], 'btn-npc-sleep-3'], [[49, 0], 'btn-npc-sleep-3'], [[58.4, 6], 'btn-npc-sleep-3'], [[49.4, -0.4], 'btn-npc-sleep-4'], [[57.5, 2.8], 'btn-npc-sleep-4'], [[58.4, 8.4], 'btn-npc-sleep-4'],
        [[60.6, 7], 'btn-plaza-stage'], [[64, 7], 'btn-in-home-3']];   /* 부두에서 (11-28 재검토: 부두가 걷는 곳 표에 없어 모래 가장자리에서 2 ~ 5 초 섰다) */
      for (var wi = 0; wi < W.length; wi++) r.walks.push(await go(W[wi][0], W[wi][1]));
      /* 다. 마당 네모 안에서 (화면을 밀어 놓고 마을 단추를 누른 때): 울타리 문을 거쳐 간다 */
      r.yard = []; var Y = [[[0, 0], 'btn-in-home-1'], [[-1, 3], 'btn-in-home-4'], [[2, -2.5], 'btn-npc-sleep-1']];
      for (wi = 0; wi < Y.length; wi++) r.yard.push(await go(Y[wi][0], Y[wi][1]));
      /* 바. 12-15 (주인: "소금이 집 부분을 클릭하면 갑자기 위 쪽으로 캐릭터가 멋대로 달려나가는"): 걷는 곳 가장자리에 붙어 선 채 누른 단추도 울타리 문 (s 5.1) 으로 돌아가지 않는다.
         가장자리 자리는 장면의 yardClamp 가 세우는 그대로 만든다 — 마을 길 가장자리 (s, −2.2) 를 x · z 로. 그 x · z 를 (s, t) 로 되돌리면 √½ 의 반올림으로 t 가 −2.2 를 넘는 자리만 고른다
         (예전에 걸리던 자리 — 걷기가 '걷는 곳 밖 = 마당 안' 으로 보고 울타리 문부터 갔다). 문 바로 앞 (1.5 m 안) 은 걷지 않고 바로 누르니 뺀다 */
      async function goEdge(es, id) {
        var sp = VILLAGE.spot(id) || VILLAGE.DOORS.filter(function (d) { return d.btn === id; })[0], done = false, val, n = 0, a0 = sc.debugVillageWalk().again;
        var ex0 = (es + -2.2) * K, ez0 = (es - -2.2) * K;
        sc.setPlayerInput(null); sc.debugPlayerAt(ex0, ez0); sc.debugSim(1 / 60, 2);
        var p0 = __V.st(), minS = p0[0], out = !VILLAGE.inWalk((ex0 + ez0) * K, (ex0 - ez0) * K, 0) && Math.hypot(p0[0] - es, p0[1] - -2.2) < 0.01;   /* 걷기가 읽는 그대로 (세운 x · z 를 되돌린 값) 로 본다 — __V.st() 는 소수 셋째 자리로 둥글린 값이라 1e-15 의 넘침이 안 보인다 (12-15 첫 실행에서 넷 다 '안' 으로 읽혀 빨강) · 두 프레임 뒤에도 그 자리인지는 둥글린 값으로 */
        sc.villageGo(id).then(function (v3) { done = true; val = v3; }); await new Promise(function (res) { setTimeout(res, 0); });
        while (!done && n++ < 1500) { sc.debugSim(1 / 60, 3); await new Promise(function (res) { setTimeout(res, 0); }); var q0 = __V.st(); if (q0[0] < minS) minS = q0[0]; }
        var q = __V.st();
        return { s: +es.toFixed(2), id: id, out: out, val: done ? val : 'PENDING', back: +Math.max(0, Math.min(p0[0], sp.stand[0]) - minS).toFixed(2), d: +Math.hypot(q[0] - sp.stand[0], q[1] - sp.stand[1]).toFixed(3), again: sc.debugVillageWalk().again - a0, end: sc.debugVillageWalk().end };
      }
      r.edge = []; r.edgeOut = 0;
      for (var es = 30.6; es <= 36.4; es += 0.05) {
        var ex = (es + -2.2) * K, ez = (es - -2.2) * K; if (VILLAGE.inWalk((ex + ez) * K, (ex - ez) * K, 0)) continue;
        r.edgeOut++; if (Math.abs(es - 33.1) < 1.3 || r.edge.length >= 4 || r.edgeOut % 9) continue;   /* 아홉째마다 하나씩 넷 (문 왼쪽 · 오른쪽에 고루) */
        r.edge.push(await goEdge(es, r.edge.length % 2 ? 'btn-npc-sleep-2' : 'btn-in-home-2'));
      }
      /* 라. 걸려서 서면 선 자리에서 길을 한 번 다시 잡는다: 걷기가 곧은 길을 잡은 뒤에 그 길 한가운데에 원 하나를 잠깐 떨어뜨린다 (등록부에) — 정면으로 막혀 서고, 다시 잡은 길은 그 원을 돌아간다 */
      r.retry = await (async function () {
        var from = [22, 0], id = 'btn-in-home-2', sp = VILLAGE.DOORS.filter(function (d) { return d.btn === id; })[0], done = false, val, n = 0, a0 = sc.debugVillageWalk().again, R = sc.wideReg;
        sc.setPlayerInput(null); sc.debugPlayerAt((from[0] + from[1]) * K, (from[0] - from[1]) * K); sc.debugSim(1 / 60, 2);
        var legs0 = VILLAGE.route(from, sp.stand, null, sc.debugVillageCols()).length;
        sc.villageGo(id).then(function (v2) { done = true; val = v2; }); await new Promise(function (res) { setTimeout(res, 0); });
        for (var f = 0; f < 12; f++) { sc.debugSim(1 / 60, 1); await new Promise(function (res) { setTimeout(res, 0); }); }
        var p = sc.player().at, tx = (sp.stand[0] + sp.stand[1]) * K, tz = (sp.stand[0] - sp.stand[1]) * K, d = Math.hypot(tx - p[0], tz - p[2]);
        R.circles.push([p[0] + (tx - p[0]) / d * 1.6, p[2] + (tz - p[2]) / d * 1.6, 0.25]);
        while (!done && n++ < 2500) { sc.debugSim(1 / 60, 3); await new Promise(function (res) { setTimeout(res, 0); }); }
        R.circles.pop(); sc.debugSim(1 / 60, 2);
        var q = __V.st(); return { legs0: legs0, val: done ? val : 'PENDING', d: +Math.hypot(q[0] - sp.stand[0], q[1] - sp.stand[1]).toFixed(3), again: sc.debugVillageWalk().again - a0 };
      })();
      /* 마. 꺾이는 길도 한 걸음으로: 구간 사이에 멈칫 (0.12 s 움찔) 이 없다 — 프레임마다 자리를 보아, 걷기 시작한 뒤 네 프레임 넘게 제자리인 토막을 센다 */
      r.pace = await (async function () {
        var from = [5.3, 0.5], id = 'btn-npc-sleep-4', sp = VILLAGE.spot(id), done = false, val, n = 0, halts = 0, still = 0, moved = false, prev = null;
        sc.setPlayerInput(null); sc.debugPlayerAt((from[0] + from[1]) * K, (from[0] - from[1]) * K); sc.debugSim(1 / 60, 2);
        var legs0 = VILLAGE.route(from, sp.stand, null, sc.debugVillageCols()).length;
        sc.villageGo(id).then(function (v2) { done = true; val = v2; }); await new Promise(function (res) { setTimeout(res, 0); });
        while (!done && n++ < 3000) {
          sc.debugSim(1 / 60, 1); await new Promise(function (res) { setTimeout(res, 0); });
          var a = sc.player().at, dd = prev ? Math.hypot(a[0] - prev[0], a[2] - prev[2]) : 0; prev = [a[0], a[1], a[2]];
          if (dd > 1e-4) { moved = true; if (still >= 4) halts++; still = 0; } else if (moved && !done) still++;
        }
        var q = __V.st(); return { legs0: legs0, val: done ? val : 'PENDING', d: +Math.hypot(q[0] - sp.stand[0], q[1] - sp.stand[1]).toFixed(3), halts: halts, secs: +(n / 60).toFixed(1) };
      })();
      return r;
    });
    ok(t3b.starts >= 300 && t3b.n >= 1500, '길 셈: 부딪힘 원 ' + t3b.nC + ' · 네모 ' + t3b.nB + ' · 출발 ' + t3b.starts + ' 자리 · ' + t3b.n + ' 갈래 (가장 오래 걸린 셈 ' + t3b.maxMs.toFixed(0) + ' ms)');
    ok(t3b.hit === 0 && t3b.walk === 0, '길 셈: 어느 구간도 둘레를 파고들지 않고 (' + t3b.hit + ') 걷는 곳을 벗어나지 않는다 (' + t3b.walk + ')' + (t3b.first ? ' — 첫째: ' + t3b.first : ''));
    ok(t3b.pier >= 5 && t3b.direct === 0, '길 셈: 부두의 ' + t3b.pier + ' 자리에서도 길을 잡는다 (길을 못 잡고 곧은 길로 물러난 갈래 ' + t3b.direct + ')');
    ok(v.stub || (t3b.retry.legs0 === 1 && t3b.retry.val === true && t3b.retry.d <= 0.3 && t3b.retry.again === 1), '걸려서 서면 선 자리에서 길을 한 번 다시 잡아 간다 (곧은 길 ' + t3b.retry.legs0 + ' 구간 위에 원을 떨어뜨림 → ' + t3b.retry.val + ' · ' + t3b.retry.d + ' m · 다시 잡은 길 ' + t3b.retry.again + ')');
    ok(t3b.pace.legs0 >= 3 && t3b.pace.val === true && t3b.pace.d <= 0.3 && t3b.pace.halts === 0, '꺾이는 길 (' + t3b.pace.legs0 + ' 구간) 을 한 걸음으로 간다: 구간 사이에 멈칫한 곳 ' + t3b.pace.halts + ' (' + t3b.pace.secs + ' s — 11-28 재검토: 꺾이는 점마다 0.12 s 섰고 뛰다 걷다 했다)');
    ok(t3b.maxMs < 120, '길 셈이 한 번 누름에 견딜 만하다 (가장 오래 ' + t3b.maxMs.toFixed(0) + ' ms)');
    t3b.yard.forEach(function (w) { ok(v.stub || (w.val === true && w.d <= 0.3 && w.again <= 1), '마당 안 (' + w.from + ') 에서 누른 ' + w.id + ': 울타리 문을 거쳐 서는 자리까지 (' + w.d + ' m · 다시 잡은 길 ' + w.again + ' · ' + w.end + ')'); });
    ok(v.stub || (t3b.edgeOut >= 20 && t3b.edge.length === 4), '마을 길 가장자리 자리: 반올림으로 걷는 곳을 넘는 자리 ' + t3b.edgeOut + ' 곳 · 그 가운데 ' + t3b.edge.length + ' 곳에서 걸어 본다');
    t3b.edge.forEach(function (w) { ok(v.stub || (w.out && w.val === true && w.d <= 0.3 && w.back <= 0.6), '마을 길 가장자리 (s ' + w.s + ') 에 붙어 서서 누른 ' + w.id + ': 울타리 문으로 달려가지 않고 서는 자리까지 (위로 벗어난 거리 ' + w.back + ' m · ' + w.d + ' m · 다시 잡은 길 ' + w.again + ' · ' + w.end + (w.out ? '' : ' · 가장자리 밖에 서지 않았다') + ')'); });
    t3b.walks.forEach(function (w) { ok(w.val === true && w.d <= 0.3 && w.again === 0, '걸음 (' + w.from + ') → ' + w.id + ': 서는 자리 0.3 m 안 (' + w.d + ' m · ' + w.legs + ' 구간 · 다시 잡은 길 ' + w.again + ' · ' + w.end + ')'); });

    lap('A4. 카페');
    /* A4. 카페 자리: 앉기 · 잔 · 일어나기 · 스틱으로 일어나기 · 알림 */
    var t4 = await page.evaluate(async function () {
      var sc = APP.scene, r = {}, ev = [];
      await __V.run(80, function () { return sc.cafeSeated(); });   /* (걸어가 앉는 중이면 다 앉을 때까지) */
      if (sc.cafeSeated()) { sc.cafeSit(false); await __V.run(60, function () { return !sc.cafeSeated() && !sc.playerSitting(); }); }   /* 카페 갈래가 합쳐져 있으면 A3 의 자리 단추가 진짜로 앉혔다 — 일으켜 세우고 시작 */
      await __V.run(10); document.addEventListener('ppol:cafe-seat', function (e) { ev.push(e.detail.on); });
      r.cupNo = sc.cafeCup(true);
      __V.at(32.2, 4.6); var p = sc.cafeSit(true), res = null; p.then(function (x) { res = x; });
      await __V.run(200, function () { return res !== null; }); r.sat = res; r.seated = sc.cafeSeated(); r.sitting = sc.playerSitting(); r.cup = sc.cafeCup(true); r.cupInfo = sc.villageInfo().cup;
      r.again = await sc.cafeSit(true); r.nearSeated = sc.villageNear('btn-cafe-lp');
      var q = sc.cafeSit(false), res2 = null; q.then(function (x) { res2 = x; }); await __V.run(80, function () { return res2 !== null; }); r.stood = res2; r.seated2 = sc.cafeSeated(); r.cup2 = sc.villageInfo().cup; r.sitting2 = sc.playerSitting();
      var a = VILLAGE.CAFE.seat.aisle, s = __V.st(); r.standD = Math.hypot(s[0] - a[0], s[1] - a[1]);
      res = null; sc.cafeSit(true).then(function (x) { res = x; }); await __V.run(200, function () { return res !== null; }); r.sat2 = res; sc.cafeCup(true);
      sc.setPlayerInput({ x: -1, y: 0 }); await __V.run(4); sc.setPlayerInput(null); await __V.run(30); r.stick = { seated: sc.cafeSeated(), sitting: sc.playerSitting(), cup: sc.villageInfo().cup }; s = __V.st(); r.stickS = s;
      r.ev = ev; r.stoodNo = await sc.cafeSit(false);
      return r;
    });
    ok(t4.cupNo === false, '앉기 전에는 잔이 나오지 않는다');
    ok(t4.sat === true && t4.seated && t4.sitting && t4.cup === true && t4.cupInfo, '걸어가 앉는다 · 잔이 나온다');
    ok(t4.again === false && t4.nearSeated === true, '앉은 채로 다시 앉기는 false · 앉은 채로 카페 것은 그 자리에서');
    ok(t4.stood === true && !t4.seated2 && !t4.cup2 && !t4.sitting2 && t4.standD <= 0.1, '일어나면 걸상 옆 통로에 선다 · 잔이 치워진다');
    ok(t4.sat2 === true && !t4.stick.seated && !t4.stick.sitting && !t4.stick.cup, '스틱을 밀면 일어난다 · 잔이 치워진다');
    ok(VILLAGE_inDeck(t4.stickS), '스틱으로 일어난 자리가 덱 · 길 안이다 ' + JSON.stringify(t4.stickS.map(function (x) { return +x.toFixed(2); })));
    ok(t4.ev.join() === 'true,false,true,false' && t4.stoodNo === false, "'ppol:cafe-seat' 알림 네 번 (앉음 · 일어남 · 앉음 · 일어남): " + t4.ev.join());

    lap('A5. 드로우콜');
    /* A5. 드로우콜: s 25 · 34 · 42 에서 네 각 — 바깥 전체 ≤ 150 · 마을 것만 ≤ 40 · 셰이더 프로그램 그대로. 밤 (등 · 빛 원판) 도 */
    var t5 = await page.evaluate(async function () {
      var sc = APP.scene, out = [], p0 = sc.stats().programs; sc.cafeSit(true); await __V.run(120, function () { return sc.cafeSeated(); }); sc.cafeCup(true); sc.npcMark('goods', true);
      for (var s of [25, 34, 42]) { __V.at(s, s === 34 ? 3.6 : 0); if (s === 34) { sc.cafeSit(true); await __V.run(120, function () { return sc.cafeSeated(); }); sc.cafeCup(true); }
        for (var y of [0, 90, 180, 270]) { sc.setYaw(y); sc.debugSim(0.1, 12); __V.frame(); var all = sc.stats().calls; sc.debugVillageHide(true); __V.frame(); var base = sc.stats().calls; sc.debugVillageHide(false); __V.frame(); out.push({ s: s, yaw: y, all: all, mine: all - base, cut: sc.villageInfo().cut }); }
        sc.setYaw(0); sc.debugSim(0.1, 12); if (s === 34) { sc.cafeSit(false); await __V.run(60); } }
      /* 새 집 넷의 문턱 (0.2 — 15° 넘게 돌면): 200° 에선 왼쪽 집 둘만 · 160° 에선 오른쪽 둘만 잘리고 가게 줄 (0.5 — 30° 넘게) 은 아직 · 10° 안쪽으로는 아무것도 */
      var cutAt = {}; __V.at(16.1, 0);
      [[180, 200], [180, 160], [0, 350], [0, 10]].forEach(function (q) { sc.setYaw(q[0], true); sc.debugSim(0.1, 2); sc.setYaw(q[1], true); sc.debugSim(0.1, 2); cutAt[q[1]] = sc.villageInfo().cut; });
      sc.setYaw(0, true); sc.debugSim(0.1, 4);
      /* 겨울: 지붕 눈은 그릴 것을 늘리지 않는다 (건물 덩어리의 꼭짓점 끝 토막 — 그리는 범위만 바뀐다). 마을 그룹 아래 보이는 메시 수가 철과 상관없이 같고, 겨울에도 예산 안.
         (드로우콜 수 자체는 겨울 해가 낮아 그림자 패스에 드는 메시가 한둘 달라질 수 있다 — 눈과는 상관없다) */
      var mine = function () { __V.frame(); var all = sc.stats().calls; sc.debugVillageHide(true); __V.frame(); var b = sc.stats().calls; sc.debugVillageHide(false); __V.frame(); return all - b; };
      var root = sc.wideReg.segments.filter(function (q) { return q.obj && /^vil-/.test(q.obj.name); })[0].obj.parent;
      var seen = function () { var n = 0, ranged = 0; root.traverse(function (m) { if (!m.isMesh) return; for (var p = m; p; p = p.parent) if (!p.visible) return; n++; if (m.geometry.drawRange.count !== Infinity) ranged++; }); return [n, ranged]; };
      /* 그리는 범위의 경계 = 몸과 눈 사이: 범위 밖 꼭짓점은 모두 한 색 (눈) 이고 지붕 높이며, 범위 안의 마지막 꼭짓점은 그 색이 아니다 (경계가 눈 속에 있으면 다른 철에 눈이 보이고, 몸 속에 있으면 겨울 아닌 철에 몸이 빠진다) */
      var edgeBad = 0, edgeN = 0; root.traverse(function (m) {
        if (!m.isMesh || m.geometry.drawRange.count === Infinity) return; edgeN++;
        var g = m.geometry, n = g.drawRange.count, pos = g.attributes.position, col = g.attributes.color, N = pos.count, same = function (i, j) { return Math.abs(col.getX(i) - col.getX(j)) < 1e-4 && Math.abs(col.getY(i) - col.getY(j)) < 1e-4 && Math.abs(col.getZ(i) - col.getZ(j)) < 1e-4; };
        var okk = n > 0 && n < N && n % 3 === 0 && (N - n) % 3 === 0 && !same(n - 1, n); for (var i = n; okk && i < N; i++) if (!same(i, n) || pos.getY(i) < 1.2) okk = false;
        if (!okk) edgeBad++;
      });
      var s0 = sc.seasonMode ? sc.seasonMode() : 'auto', win = [];
      for (var sw of [16.1, 25, 42]) { __V.at(sw, 0); var plain = mine(), m0 = seen(); sc.setSeason('winter'); sc.debugSim(0.1, 4); var wn = mine(), m1 = seen(), sn = sc.villageInfo().snowN; sc.setSeason(s0); sc.debugSim(0.1, 4); win.push({ s: sw, plain: plain, winter: wn, snowN: sn, m0: m0, m1: m1 }); }
      return { rows: out, p0: p0, p1: sc.stats().programs, cutAt: cutAt, win: win, edgeN: edgeN, edgeBad: edgeBad };
    });
    t5.rows.forEach(function (r) { ok(r.all <= 150 && r.mine <= 40 && r.mine > 0, 's ' + r.s + ' · ' + r.yaw + '°: 전체 ' + r.all + ' (≤ 150) · 마을 ' + r.mine + ' (≤ 40)'); });
    console.log('  draw calls (낮): ' + t5.rows.map(function (r) { return r.s + '/' + r.yaw + '° ' + r.all + '(' + r.mine + ')'; }).join(' · '));
    ok(t5.p1 === t5.p0, '셰이더 프로그램 수 그대로 (' + t5.p0 + ' → ' + t5.p1 + ')');
    var c90 = t5.rows.filter(function (r) { return r.yaw === 90; })[0].cut, c270 = t5.rows.filter(function (r) { return r.yaw === 270; })[0].cut, c0 = t5.rows[0].cut;
    ok(!c0.vilL && !c0.vilR && c90.vilL !== c90.vilR && c270.vilL !== c270.vilR && c90.vilL !== c270.vilL, '기본 각에선 안 자른다 · 90° 와 270° 에선 카메라 쪽 줄만 무릎 높이로 자른다');
    ok(['vilhL', 'vilhR', 'vilpL', 'vilpR'].every(function (k) { return c0[k] === false; }) && c90.vilhL === c90.vilL && c90.vilpL === c90.vilL && c90.vilhR === c90.vilR && c90.vilpR === c90.vilR && c270.vilhL === c270.vilL && c270.vilpL === c270.vilL && c270.vilhR === c270.vilR && c270.vilpR === c270.vilR,
      '새 집 넷 (숲길 둘 · 광장 집 · 미용실) 도 가게 줄과 같이 잘린다 — 제 쪽 줄이 잘리는 각에서만 (11-28 검토: 자르기가 없어 돌려 보면 문 앞의 캐릭터를 가렸다) ' + JSON.stringify(c270));
    var ca = t5.cutAt, on = function (c) { return Object.keys(c).filter(function (k) { return c[k]; }).sort().join(); };
    ok(on(ca[200]) === 'vilhL,vilpL' && on(ca[160]) === 'vilhR,vilpR' && on(ca[350]) === '' && on(ca[10]) === '', '새 집은 15° 넘게 돌면 제 쪽 둘만 잘린다 — 가게 줄 (30°) 보다 먼저 (11-28 검증: 줄의 문턱으론 자르기 직전 각에서 문 앞 캐릭터가 41 % 까지 가려졌다): 200° [' + on(ca[200]) + '] · 160° [' + on(ca[160]) + '] · 350° [' + on(ca[350]) + '] · 10° [' + on(ca[10]) + ']');
    ok(t5.edgeN === 6 && t5.edgeBad === 0, '지붕 눈의 경계: 여섯 덩어리 모두 그리는 범위 밖은 눈 꼭짓점뿐이고 범위 안은 몸뿐 (어긋난 덩어리 ' + t5.edgeBad + ' / ' + t5.edgeN + ')');
    t5.win.forEach(function (w) { ok(w.snowN === 6 && w.m1[0] === w.m0[0] && w.m0[1] === 6 && w.m1[1] === 0 && w.winter <= 40 && w.winter <= w.plain + 3, '겨울 s ' + w.s + ': 지붕 눈 여섯 덩어리는 따로 그리는 메시가 없다 (보이는 메시 ' + w.m0[0] + ' → ' + w.m1[0] + ' · 눈을 뺀 범위만 그리는 덩어리 ' + w.m0[1] + ' → ' + w.m1[1] + ') · 마을 드로우콜 ' + w.plain + ' → ' + w.winter + ' (≤ 40 — 11-28 검증: 눈을 따로 그리면 42 ~ 43)'); });
    /* A6. 콘테스트 (계약 C10 — 공연장 방 안의 자리): stage() 의 꼴 · stageDress · 심사 / 경쟁 문어는 바깥에 그려지지 않는다 */
    var t8 = await page.evaluate(function (list) {
      var sc = APP.scene, r = {}, st = sc.stage(); r.st = st;
      r.d0 = st.dressed; r.d1 = sc.stageDress(true); r.d2 = sc.stage().dressed; r.d3 = sc.stageDress(false);
      r.n = sc.npcSet(list.concat([{ id: 'judge0', color: '#3f9c9c', hat: 'beret', pose: 'sit' }, { id: 'rival0', color: '#d9694f', hat: 'none', pose: 'stand' }]));
      r.out = sc.villageInfo().npcs.map(function (q) { return q.id; }); r.placeNo = sc.npcPlace('nobody', 0, 0, 0); r.poseNo = sc.npcPose('nobody', 'sit');
      r.keeper = sc.npcPlace('clothes', sc.npcSpots()[0].x + 0.5, sc.npcSpots()[0].z, 0); r.kAt = sc.villageInfo().npcs.filter(function (q) { return q.id === 'clothes'; })[0].at[0] - sc.npcSpots()[0].x; sc.npcPlace('clothes', null);
      return r;
    }, NPCS);
    ok(t8.st.room === 'hall' && t8.st.path.length === 4 && t8.st.judges.length === 3 && t8.st.podium.length === 4 && t8.st.wait.length === 2 && t8.st.judges[0].length === 3, 'stage() 의 꼴 (공연장 방 안 좌표)');
    ok(t8.d0 === false && t8.d1 === true && t8.d2 === true && t8.d3 === false, 'stageDress 켜고 끄기');
    ok(t8.n === 7 && t8.out.indexOf('judge0') < 0 && t8.out.indexOf('rival0') < 0 && t8.out.length === 5, '심사 · 경쟁 문어는 npcSet 이 받되 바깥에는 그려지지 않는다');
    ok(t8.placeNo === false && t8.poseNo === false && t8.keeper === true && Math.abs(t8.kAt - 0.5) < 0.05, 'npcPlace: 마을 문어를 옮긴다 · 모르는 id 는 false');

    /* A7. 들어가는 방 (갈래 W 의 방 배관이 있을 때만): 들어가기 · 단추 · 가게 문어 · 드로우콜 ≤ 60 · 카페 자리 / 잔 / 레코드 · 나오기 */
    var hasRooms = await page.evaluate(function () { return typeof APP.scene.enterRoom === 'function' && APP.scene.villageRooms().reg; });
    if (!hasRooms) console.log('  (방 배관 없음 — 방은 debugVillageRoom 으로만 짓는다: 아래에서 짓기만 시험)');
    ok(!!hasRooms || v.stub, '넓은 바깥이면 방 배관이 있다 (없으면 방 · 집 · 미용실 · 움직임 줄이기 시험이 통째로 빠진다 — 11-28 재검토)');
    for (var rk of ['clothes', 'cafe', 'hall', 'goods']) {
      var t9 = await page.evaluate(async function (a) {
        var sc = APP.scene, r = { key: a.key };
        if (!a.has) { r.dbg = sc.debugVillageRoom(a.key); sc.debugStep(0.1); r.rooms = sc.villageRooms(); sc.debugVillageRoom(null); return r; }
        if (a.key === 'goods') r.shelfPre = sc.villageRooms().rooms.goods ? 'built' : sc.goodsShelf([{ type: 'dye', hex: '#40a040' }]);   /* 방을 짓기 전: 기억만 (−1) — 지을 때 그린다 */
        var res = null; sc.enterRoom(a.key).then(function (x) { res = x; }); await __V.run(500, function () { return res !== null; }); await __V.run(20); __V.frame();
        r.enter = res; r.in = sc.inRoom(); r.rooms = sc.villageRooms(); r.calls = sc.stats().calls; r.slots = sc.roomSlots(a.key);
        r.btns = VILLAGE.ROOMS[a.key].spots.map(function (sp) { var el = document.getElementById(sp.btn); return [sp.btn, !!el && !el.hidden]; });
        if (a.key === 'goods') { r.shelfBuilt = sc.villageRooms().rooms.goods.shelf; r.shelf1 = sc.goodsShelf([{ type: 'seed', key: 'seed', left: 3 }, { type: 'dye', hex: '#d04040' }, { type: 'dye', hex: '#40a040', sold: true }]); __V.frame(); r.callsShelf = sc.stats().calls; r.shelfV1 = sc.villageRooms().rooms.goods.shelf; r.shelfE = sc.goodsShelf([{ type: 'seed', left: 0 }]); r.shelfVE = sc.villageRooms().rooms.goods.shelf; r.shelf0 = sc.goodsShelf(null); }   /* 11-24 그날 파는 것 */
        if (a.key === 'hall') {   /* 공연장: 심사 · 경쟁 문어가 방 안에 · 시상대 위 · 무대 위에 서면 올려 그린다 */
          var st = sc.stage(); sc.stageDress(true); sc.npcSet([{ id: 'judge0', color: '#3f9c9c', hat: 'beret', pose: 'sit' }, { id: 'judge1', color: '#cdb94a', hat: 'apron', pose: 'sit' }, { id: 'judge2', color: '#a67c62', hat: 'cap', pose: 'sit' }, { id: 'rival0', color: '#d9694f', hat: 'none', pose: 'stand' }, { id: 'rival1', color: '#5c86b0', hat: 'none', pose: 'stand' }, { id: 'rival2', color: '#9a5058', hat: 'none', pose: 'stand' }]);
          sc.npcPlace('rival0', st.podium[0][0], st.podium[0][1], 0); sc.npcPlace('rival1', st.path[3][0] + 1.2, st.path[3][1] + 0.5, 0);
          __V.frame(); r.walking = sc.npcWalking().slice(); await __V.run(400, function () { return sc.npcWalking().length === 0; }); __V.frame(); r.hall = sc.villageRooms().hallNpcs; r.st = st;
          var wk = null, bob = [], rolls = {}; sc.npcWalk('rival2', st.path.slice()).then(function (x) { wk = x; });
          for (var fq = 0; fq < 90 && wk === null; fq++) { await __V.run(1); var qb = sc.villageRooms().hallNpcs.filter(function (z) { return z.id === 'rival2'; })[0]; if (qb) { bob.push(qb.bob); rolls[qb.roll] = 1; } }   /* 12-11: 걷는 동안 발이 바닥에서 뜨는가 (bob) · 굴림 세 단 */
          await __V.run(20, function () { return wk !== null; });
          r.walked = wk; r.bobMax = bob.length ? Math.max.apply(null, bob.map(Math.abs)) : -1; r.bobN = bob.length; r.rolls = Object.keys(rolls).sort().join(); r.r2 = sc.villageRooms().hallNpcs.filter(function (q) { return q.id === 'rival2'; })[0];
          sc.npcPlace('rival2', null); await __V.run(600, function () { return sc.npcWalking().length === 0; });
          sc.debugPlayerAt(st.wait[0], st.wait[1]); await __V.run(30); var W0 = document.getElementById('scene') ? document.getElementById('scene').getBoundingClientRect().width : 360; r.pathX = st.path.map(function (p, i) { return Math.round(sc.project(p[0], st.pathY[i] + 0.4, p[1]).x); }); r.sceneW = W0;
          sc.debugPlayerAt(st.path[1][0], st.path[1][1]); await __V.run(6); r.lift = sc.villageRooms().lift; sc.debugPlayerAt(st.wait[0], st.wait[1]); await __V.run(6); r.lift0 = sc.villageRooms().lift; r.calls2 = sc.stats().calls;
          sc.npcSet(a.list); r.hallKeep = sc.villageRooms().hallNpcs.length; sc.npcSet([], { all: true }); sc.stageDress(false); r.hall0 = sc.villageRooms().hallNpcs.length; sc.npcSet(a.list);
        }
        if (a.key === 'cafe') { sc.npcSet(a.list.concat([{ id: 'sleep-3', color: '#8898b0', hat: 'none', pose: 'sleep', room: 'cafe', slot: 'nap' }])); await __V.run(2); r.guests = sc.villageRooms().rooms.cafe.guests; r.outside = sc.villageInfo().npcs.map(function (q) { return q.id; }); sc.npcSet(a.list); }
        if (a.key === 'cafe') { var s = null; sc.cafeSit(true).then(function (x) { s = x; }); await __V.run(400, function () { return s !== null; }); r.sat = s; r.seated = sc.cafeSeated(); r.cup = sc.cafeCup(true); r.rec = sc.cafeRecord(true, '#3f6690'); __V.frame(); r.info = sc.villageRooms().rooms.cafe; var p = sc.player().at, S = VILLAGE.ROOMS.cafe.slots.seat; r.seatD = Math.hypot(p[0] - S[0], p[2] - S[2]); sc.cafeRecord(false); }
        var out = null; sc.leaveRoom().then(function (x) { out = x; }); await __V.run(1); r.walkSit = sc.playerSitting(); r.walkIn = sc.inRoom();   /* 문으로 걷기 시작한 첫 0.1 s: 아직 방 안 (걸상에서 0.5 m 안) 인데 이미 선 몸 */
        await __V.run(500, function () { return out !== null; }); await __V.run(20); r.leave = out; r.after = sc.inRoom(); r.seatedAfter = sc.cafeSeated(); r.sitAfter = sc.playerSitting(); r.view = sc.view(); var pa = sc.player().at, dq = VILLAGE.DOORS.filter(function (q) { return q.room === a.key; })[0], k = Math.SQRT1_2; r.outD = dq ? Math.hypot((pa[0] + pa[2]) * k - dq.stand[0], (pa[0] - pa[2]) * k - dq.stand[1]) : 0;
        return r;
      }, { key: rk, has: hasRooms, list: NPCS });
      if (!hasRooms) { ok(t9.dbg === true && t9.rooms.rooms[rk] && (rk === 'hall' || t9.rooms.rooms[rk].keeper === true), rk + ' 방이 지어진다 (가게 문어 포함)'); continue; }
      ok(t9.enter && t9.enter.ok && t9.in === rk, rk + ' 에 들어간다');
      ok(t9.rooms.cur === rk && (rk === 'hall' || t9.rooms.rooms[rk].keeper === true), rk + ' 안에 가게 문어가 서 있다');
      if (rk === 'hall') { var hn = function (id) { return t9.hall.filter(function (q) { return q.id === id; })[0]; }; ok(t9.hall.length === 6 && Math.abs(hn('rival0').at[1] - t9.st.podium[0][2]) < 0.02 && Math.abs(hn('rival1').at[1] - t9.st.y) < 0.02 && Math.abs(hn('rival2').at[1]) < 0.02 && Math.abs(hn('judge1').at[0] - t9.st.judges[1][0]) < 0.02, '공연장: 문어 여섯 · 시상대 위 · 무대 위 · 바닥 · 심사석'); ok(t9.walking.length === 2 && t9.walked === true && Math.abs(t9.r2.at[1] - t9.st.pathY[3]) < 0.02 && Math.abs(t9.r2.at[2] - t9.st.path[3][1]) < 0.01, '공연장: 자리를 옮기면 걸어간다 (' + t9.walking.join() + ') · npcWalk 로 길 끝까지'); ok(t9.bobN > 8 && t9.bobMax === 0 && t9.rolls === '-0.12,0,0.12', '공연장 걷기: 발이 바닥에서 안 뜨고 (bob ' + t9.bobMax + ' · 표본 ' + t9.bobN + ') 세 단으로 기운다 (' + t9.rolls + ') — 12-11: 예전엔 한 걸음마다 3.7 cm 씩 떠올라 뜀으로 보였다'); ok(t9.pathX.every(function (x) { return x > 8 && x < t9.sceneW - 8; }), '기다리는 자리에서 길의 네 점이 다 화면 안 (' + t9.pathX.join(' ') + ' / ' + t9.sceneW + ')'); ok(t9.hallKeep === 6, '마을 문어 목록만 다시 보내도 공연장의 여섯은 남는다'); ok(t9.lift > 0.25 && t9.lift0 < 0.05 && t9.calls2 <= 60 && t9.hall0 === 0, '공연장: 길 위에 서면 0.3 m 올려 그린다 (' + t9.lift + ' / ' + t9.lift0 + ') · 드로우콜 ' + t9.calls2); }
      ok(t9.calls <= 60, rk + ' 드로우콜 ' + t9.calls + ' (≤ 60)');
      if (rk === 'goods') ok(t9.shelfPre === -1 && t9.shelfBuilt > 0 && t9.shelfV1 > 0 && t9.shelfE === 0 && t9.shelfVE === 0, '잡화점 선반: 방을 짓기 전엔 기억만 (' + t9.shelfPre + ') · 지으면 그려져 있다 (꼭짓점 ' + t9.shelfBuilt + ') · 다 팔린 목록이면 빈 선반 (' + t9.shelfVE + ')');
      if (rk === 'goods') ok(t9.shelf1 === 3 * 4 + 12 * 4 && t9.shelf0 > t9.shelf1 && t9.callsShelf <= 60, '잡화점 선반 = 그날 파는 것: 씨앗 셋 · 염료 한 색 (팔린 색은 빈 칸) → 조각 ' + t9.shelf1 + ' · 목록 없으면 예전 진열 ' + t9.shelf0);
      ok(t9.slots && t9.slots.slots && (rk === 'hall' ? t9.slots.slots.stage : t9.slots.slots.keeper) && t9.slots.slots.exit && t9.slots.built, rk + ' roomSlots(key).slots 에 내 자리들');
      ok(t9.btns.filter(function (q) { return q[1]; }).length >= Math.min(3, t9.btns.length),   /* 방이 화면보다 넓어 먼 구석의 단추는 가려 있을 수 있다 */ rk + ' 단추가 보인다: ' + t9.btns.filter(function (q) { return !q[1]; }).map(function (q) { return q[0]; }).join(' '));
      if (rk === 'cafe') ok(t9.guests.join() === 'sleep-3' && t9.outside.indexOf('sleep-3') < 0, 'npcSet 의 room · slot: 카페 구석에서 자는 문어 (바깥에는 없다)');
      if (rk === 'cafe') ok(t9.sat === true && t9.seated && t9.cup === true && t9.rec === true && t9.info.cup && t9.info.record && t9.seatD < 0.1, '카페 안에서 앉기 · 잔 · 레코드 (걸상에서 ' + t9.seatD.toFixed(2) + ' m)');
      ok(t9.leave && t9.leave.ok && t9.after === null && t9.view === 'yard' && !t9.seatedAfter && t9.sitAfter === false, rk + ' 에서 나온다 (앉은 채였어도 선 채로 밖에)');
      if (rk === 'cafe') ok(t9.walkSit === false && t9.walkIn === 'cafe', '카페 걸상에 앉은 채 나가면 걷기 시작하는 그때 일어난다 (0.1 s 뒤: 앉음 ' + t9.walkSit + ' · 아직 ' + t9.walkIn + ' 안 — 11-28 재검토: 이 줄을 지워도 통과하던 것)');
      ok(t9.outD < 0.3, rk + ' 에서 나오면 문 앞 선 자리에 (' + t9.outD.toFixed(2) + ' m)');
    }
    /* A8. 11-28 (독립 검토) npcSet 의 목록 규칙: 콘테스트 문어만 든 목록은 마을을 그대로 둔다 · { extras } 는 여섯만 · { all } 은 다 · 자세 (npcPose) 는 시간 칸이 바뀌어도 남는다 · 제 걸상에 놓인 심사 문어는 걸상 높이 */
    if (hasRooms) {
      var tA = await page.evaluate(async function (list) {
        var sc = APP.scene, r = {}, yard = function () { return sc.villageInfo().npcs.map(function (q) { return q.id; }).sort().join(); }, hall = function () { return sc.villageRooms().hallNpcs; };
        var X = [0, 1, 2].map(function (i) { return { id: 'judge' + i, color: '#8a8494', hat: 'none', pose: 'stand' }; }).concat([0, 1, 2].map(function (i) { return { id: 'rival' + i, color: '#d9694f', hat: 'none', pose: 'stand' }; }));
        __V.clock(13); __V.at(30, 0); sc.npcSet(list, { all: true }); r.y0 = yard();
        r.nX = sc.npcSet(X); r.y1 = yard(); r.h1 = hall().length;
        var st = sc.stage(); st.judges.forEach(function (j, i) { sc.npcPlace('judge' + i, j[0], j[1], j[2]); sc.npcPose('judge' + i, 'sit'); });
        r.jy = hall().filter(function (q) { return /^judge/.test(q.id); }).map(function (q) { return q.at[1]; });
        sc.npcPose('clothes', 'sit');
        __V.clock(17.2); await __V.run(6); r.h17 = hall().filter(function (q) { return /^judge/.test(q.id); }).map(function (q) { return q.pose; }).join(); r.y17 = yard();
        r.k17 = (sc.villageInfo().npcs.filter(function (q) { return q.id === 'clothes'; })[0] || {}).pose;
        __V.clock(13); await __V.run(6); r.y13 = yard();
        r.nE = sc.npcSet([], { extras: true }); r.y2 = yard(); r.h2 = hall().length;
        sc.npcSet(X); r.nA = sc.npcSet([], { all: true }); r.y3 = yard(); r.h3 = hall().length;
        r.nB = sc.npcSet(list); r.y4 = yard();
        return r;
      }, NPCS);
      var Y0 = 'cafe,clothes,goods,sleep-1,sleep-2';
      ok(tA.y0 === Y0 && tA.nX === 11 && tA.y1 === Y0 && tA.h1 === 6, '콘테스트 문어만 든 목록은 마을 문어를 그대로 둔다 (' + tA.y1 + ' · 공연장 ' + tA.h1 + ')');
      ok(tA.jy.length === 3 && tA.jy.every(function (y) { return Math.abs(y - 0.3) < 0.01; }), '제 걸상에 놓인 (npcPlace) 심사 문어는 걸상 높이 0.3 에 (' + tA.jy.join(' ') + ')');
      ok(tA.h17 === 'sit,sit,sit' && tA.k17 === 'sit' && tA.y17 === 'cafe,clothes,goods' && tA.y13 === Y0, '시간 칸이 바뀌어 (13 → 17 시) 집 문어를 다시 놓아도 npcPose 의 자세는 남는다 (심사 ' + tA.h17 + ' · 옷가게 ' + tA.k17 + ' · 밖 ' + tA.y17 + ')');
      ok(tA.nE === 5 && tA.y2 === Y0 && tA.h2 === 0, 'npcSet([], { extras: true }) 는 콘테스트 문어만 지운다');
      ok(tA.nA === 0 && tA.y3 === '' && tA.h3 === 0 && tA.nB === 5 && tA.y4 === Y0, 'npcSet([], { all: true }) 는 다 지운다 · 마을 목록을 다시 주면 돌아온다');
    }
    /* A9. 11-28 새 머리 넷 (주인 결정 · docs/NPC_BIBLE.md 6 절 — pencil · toque · rope · combs): npcSet 에 그 id 를 넘기면 어디서나 그 머리로 그린다 —
       바깥 · 가게 방 keeper · 공연장 심사 / 경쟁 · 미용사 · 집 문어 (저녁 식탁). 그린 메시의 꼭짓점 수 = 몸 + 그 머리 (debugVillageHat 이 머리마다 따로 구운 수 — 머리 여덟의 수가 다 달라 어느 머리인지 가른다) */
    if (hasRooms) {
      lap('A9. 새 머리');
      var tH = await page.evaluate(async function (list) {
        var sc = APP.scene, r = { H: {}, bad: [] }, HAT = { clothes: 'beret', goods: 'pencil', cafe: 'toque', 'sleep-1': 'cap', 'sleep-2': 'apron', 'sleep-3': 'none', 'sleep-4': 'rope', stylist: 'combs', judge0: 'pencil', judge1: 'toque', judge2: 'combs', rival0: 'rope' };
        VILLAGE.HATS.forEach(function (h) { r.H[h] = sc.debugVillageHat(h); });   /* 머리 자리는 예전 문어 (basic) 머리 둘레로 잰다 */
        var X = function (id) { return sc.debugVillageHat(HAT[id], VILLAGE.bodyOf(id)).n; };   /* 그 사람 몸 틀 + 그 머리의 꼭짓점 수 (12-01 몸 틀) */
        var col = { clothes: '#3f9c9c', goods: '#cdb94a', cafe: '#a67c62', 'sleep-1': '#9fb5a0', 'sleep-2': '#c8b89a', 'sleep-3': '#8898b0', 'sleep-4': '#d0a0a0', stylist: '#c75c7a', judge0: '#8a8494', judge1: '#8a8494', judge2: '#8a8494', rival0: '#d9694f' };
        var all = Object.keys(HAT).map(function (id) { return { id: id, color: col[id], hat: HAT[id], pose: 'stand' }; });
        var want = function (id, v, where) { var h = HAT[id], x = h ? X(id) : null; if (!h || v !== x) r.bad.push(where + ' ' + id + ' (' + VILLAGE.bodyOf(id) + ' · ' + h + ') ' + v + ' ≠ ' + x); };
        var go = async function (fn) { var x = null; fn().then(function (y) { x = y; }); await __V.run(600, function () { return x !== null; }); await __V.run(10); return x; };
        __V.clock(13); __V.at(30, 0); sc.npcSet(all, { all: true }); await __V.run(4);
        var out = sc.villageInfo().npcs; r.out = out.map(function (q) { return q.id; }).sort().join(); out.forEach(function (q) { want(q.id, q.verts, '밖'); });
        var R = sc.villageRooms(); ['clothes', 'goods', 'cafe'].forEach(function (k) { if (R.rooms[k] && R.rooms[k].keeper) want(k, R.rooms[k].keeperVerts, k + ' 방'); else r.bad.push(k + ' 방 문어 없음'); });
        r.hall = R.hallNpcs.map(function (q) { return q.id; }).sort().join(); R.hallNpcs.forEach(function (q) { want(q.id, q.verts, '공연장'); });
        var e = await go(function () { return sc.enterRoom('salon'); }), S = sc.villageRooms().rooms.salon; r.salon = !!(e && e.ok);
        if (S && S.keeper) want('stylist', S.keeperVerts, '미용실'); else r.bad.push('미용실 미용사 없음');
        await go(function () { return sc.leaveRoom(); });
        __V.clock(18); await __V.run(6);   /* 저녁: 집 문어는 집 안 식탁 */
        e = await go(function () { return sc.enterRoom('home4'); }); var Hm = sc.villageRooms().rooms.home4; r.home = !!(e && e.ok);
        if (Hm && Hm.guestVerts && Hm.guestVerts['sleep-4'] != null) want('sleep-4', Hm.guestVerts['sleep-4'], '집 4 식탁'); else r.bad.push('집 4 에 sleep-4 없음');
        await go(function () { return sc.leaveRoom(); });
        __V.clock(13); sc.npcSet(list, { all: true }); await __V.run(4);
        return r;
      }, NPCS);
      var Hn = tH.H, distinct = Object.keys(Hn).map(function (h) { return Hn[h].n; }).filter(function (n, i, a) { return a.indexOf(n) === i; }).length;
      ok(['pencil', 'toque', 'rope', 'combs'].every(function (h) { return Hn[h] && Hn[h].hat > 0; }) && distinct === 8, '새 머리 넷이 구워진다 · 머리 여덟의 꼭짓점 수가 다 다르다 (' + Object.keys(Hn).map(function (h) { return h + ' ' + Hn[h].hat; }).join(' · ') + ')');
      var bx = function (h) { return Hn[h] && Hn[h].min ? Hn[h] : { min: [0, 0, 0], max: [0, 0, 0] }; }, P = bx('pencil'), Tq = bx('toque'), Rp = bx('rope'), Cb = bx('combs');
      ok(P.min[0] > 0.5 && P.max[1] > 1.8, '연필: 머리 오른쪽 옆에만 (x ' + P.min[0].toFixed(2) + ' ~ ' + P.max[0].toFixed(2) + ' — 정수리는 빈다) · 머리 위로 솟는다 (y ' + P.max[1].toFixed(2) + ')');
      ok(Tq.min[1] > 1.5 && Math.abs(Tq.min[0] + Tq.max[0]) < 0.2 && Tq.max[1] > 2.3, '구름 모자: 머리 위 가운데에 봉긋 (y ' + Tq.min[1].toFixed(2) + ' ~ ' + Tq.max[1].toFixed(2) + ')');
      ok(Rp.min[0] < -1.05 && Rp.max[0] > 0.9 && Rp.min[2] < -0.9 && Rp.max[2] > 0.9 && Rp.max[1] < 1.7, '밧줄 머리띠: 이마 둘레를 돈다 · 매듭은 왼쪽 (x ' + Rp.min[0].toFixed(2) + ' ~ ' + Rp.max[0].toFixed(2) + ' · y ~ ' + Rp.max[1].toFixed(2) + ')');
      ok(Cb.min[1] > 1.5 && Cb.max[0] < 0.7 && Cb.min[0] > -0.7 && Cb.max[1] > 2.4, '빗 셋: 정수리에 볏처럼 (x ' + Cb.min[0].toFixed(2) + ' ~ ' + Cb.max[0].toFixed(2) + ' · y ' + Cb.min[1].toFixed(2) + ' ~ ' + Cb.max[1].toFixed(2) + ')');
      ok(tH.out === 'cafe,clothes,goods,sleep-1,sleep-2,sleep-3,sleep-4' && tH.hall === 'judge0,judge1,judge2,rival0' && tH.salon && tH.home && tH.bad.length === 0,
        'npcSet 에 새 머리 id 를 넘기면 바깥 · 가게 방 · 공연장 · 미용실 · 집 (저녁) 모두 그 머리로 그린다' + (tH.bad.length ? ' — 어긋남: ' + tH.bad.slice(0, 4).join(' | ') : ''));
    }
    /* A10. 12-01 주인 ("애들이 생김새 다 똑같고 색이랑 악세사리만 바꾼 수준 … 랍스타라던지 두족류를 섞어서"): 마을 사람 여덟은 몸 틀부터 다르다 (VILLAGE.BODY).
       몸 틀마다 꼭짓점 수 · 키 · 너비가 다르고, 그 사람 id 로 그린 메시가 그 몸 틀이다 · npcSet 의 body 로 바꿀 수 있다 · 심사 셋은 시침 · 모아 · 느루 의 몸 · 경쟁자는 예전 문어 */
    if (hasRooms) {
      lap('A10. 몸 틀');
      var tB = await page.evaluate(async function (list) {
        var sc = APP.scene, r = { B: {}, drawn: {}, bad: [] }, IDS = ['clothes', 'goods', 'cafe', 'sleep-1', 'sleep-2', 'sleep-3', 'sleep-4', 'stylist'];
        VILLAGE.BODIES.forEach(function (b) { r.B[b] = sc.debugVillageHat('none', b); });
        r.bodies = IDS.map(function (id) { return VILLAGE.bodyOf(id); });
        __V.clock(13); __V.at(30, 0);
        sc.npcSet(IDS.map(function (id) { return { id: id, color: '#8898b0', hat: 'none', pose: 'stand' }; }).concat([{ id: 'judge0', color: '#8898b0', hat: 'none', pose: 'stand' }, { id: 'judge1', color: '#8898b0', hat: 'none', pose: 'stand' }, { id: 'judge2', color: '#8898b0', hat: 'none', pose: 'stand' }, { id: 'rival0', color: '#8898b0', hat: 'none', pose: 'stand' }]), { all: true }); await __V.run(4);
        sc.villageInfo().npcs.forEach(function (q) { r.drawn[q.id] = q.body; if (q.verts !== r.B[q.body].n) r.bad.push('밖 ' + q.id + ' ' + q.body + ' ' + q.verts + ' ≠ ' + r.B[q.body].n); });
        var R = sc.villageRooms(); r.hall = {}; R.hallNpcs.forEach(function (q) { var b = VILLAGE.bodyOf(q.id); r.hall[q.id] = b; if (q.verts !== r.B[b].n) r.bad.push('공연장 ' + q.id + ' ' + b + ' ' + q.verts + ' ≠ ' + r.B[b].n); });
        sc.npcSet([{ id: 'goods', color: '#8898b0', hat: 'none', pose: 'stand', body: 'crab' }, { id: 'clothes', color: '#8898b0', hat: 'none', pose: 'stand', body: 'nope' }]); await __V.run(4);
        var by = {}; sc.villageInfo().npcs.forEach(function (q) { by[q.id] = q; }); r.over = by.goods ? [by.goods.body, by.goods.verts === r.B.crab.n] : null; r.unknown = by.clothes ? by.clothes.body : null;
        /* 방 안 메시도 바꾼 몸 틀로 다시 굽는다 — 가게 keeper · 공연장 심사 · 집 식탁 손님 (12-01 검토: 그 셋의 메시 열쇠에서 body 를 빼도 이 시험이 몰랐다) */
        var go = async function (fn) { var x = null; fn().then(function (y) { x = y; }); await __V.run(600, function () { return x !== null; }); await __V.run(10); return x; };
        var R2 = sc.villageRooms(); r.roomBody = { goods: !!(R2.rooms.goods && R2.rooms.goods.keeperVerts === r.B.crab.n) };
        sc.npcSet([{ id: 'judge0', color: '#8898b0', hat: 'none', pose: 'stand', body: 'squid' }]); await __V.run(4);
        var j0 = sc.villageRooms().hallNpcs.filter(function (q) { return q.id === 'judge0'; })[0]; r.roomBody.hall = !!j0 && j0.verts === r.B.squid.n;
        __V.clock(18); sc.npcSet([{ id: 'sleep-4', color: '#8898b0', hat: 'none', pose: 'stand', body: 'lobster' }]); await __V.run(6);
        var e4 = await go(function () { return sc.enterRoom('home4'); }), G4 = sc.villageRooms().rooms.home4;
        r.roomBody.home = !!(e4 && e4.ok && G4 && G4.guestVerts && G4.guestVerts['sleep-4'] === r.B.lobster.n);
        await go(function () { return sc.leaveRoom(); }); __V.clock(13); await __V.run(4);
        /* 자는 오징어는 뒤로 기댄다 (선 몸이 눌린 꼴이 아니다): 잠든 메시의 꼭대기가 선 메시보다 확 낮다 */
        sc.npcSet([{ id: 'sleep-1', color: '#8898b0', hat: 'cap', pose: 'sleep' }]); await __V.run(4); var sq = sc.villageInfo().npcs.filter(function (q) { return q.id === 'sleep-1'; })[0];
        r.squidSleepTop = sq ? sq.top : null; r.squidTop = sc.debugVillageHat('cap', 'squid').top;
        sc.npcSet(list, { all: true }); await __V.run(4);
        return r;
      }, NPCS);
      var Bn = tB.B, uniq = function (a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); };
      ok(uniq(tB.bodies).length === 8 && tB.bodies.indexOf('basic') < 0, '마을 사람 여덟의 몸 틀이 다 다르다: ' + tB.bodies.join(' · '));
      ok(uniq(VILLAGE_BODIES_N(Bn)).length === VILLAGE_BODIES_N(Bn).length, '몸 틀 아홉의 꼭짓점 수가 다 다르다 (그린 메시로 어느 몸인지 가른다): ' + Object.keys(Bn).map(function (b) { return b + ' ' + Bn[b].n; }).join(' · '));
      var sz = function (b, k) { return Bn[b].size[k]; }, top = function (b) { return Bn[b].top; };
      ok(sz('crab', 0) > 3 && sz('crab', 1) < 1.9 && sz('nautilus', 0) < 1.6 && top('nautilus') > 2.1 && top('squid') > 2.0 && sz('squid', 0) < 2.1 && sz('octopus', 0) > 3.2 && sz('lobster', 0) > 3 && sz('lobster', 2) > 2.8 && top('lobster') > 2.5 && sz('cuttle', 2) > 3.2 && sz('cuttle', 1) < 1.8 && top('hermit') > 2.3,
        '몸 틀마다 비율이 다르다 — 게는 넓고 낮게 · 앵무조개는 좁고 높게 · 오징어는 가늘고 높게 · 문어는 다리가 길게 · 랍스터는 높고 (더듬이) 꼬리를 옆으로 둘러 넓게 · 갑오징어는 앞뒤로 길고 낮게 · 소라게는 껍데기가 높게 (' + ['crab', 'nautilus', 'squid', 'octopus', 'lobster', 'cuttle', 'hermit'].map(function (b) { return b + ' ' + Bn[b].size.map(function (v) { return v.toFixed(1); }).join('×'); }).join(' · ') + ')');
      ok(tB.bad.length === 0 && Object.keys(tB.drawn).length === 7 && tB.drawn.goods === 'lobster' && tB.drawn['sleep-3'] === 'dumbo', 'npcSet 의 id 로 그 사람 몸 틀을 그린다 (바깥 ' + JSON.stringify(tB.drawn) + ')' + (tB.bad.length ? ' — 어긋남: ' + tB.bad.slice(0, 3).join(' | ') : ''));
      ok(tB.hall.judge0 === 'cuttle' && tB.hall.judge1 === 'lobster' && tB.hall.judge2 === 'nautilus' && tB.hall.rival0 === 'basic', '공연장: 심사 셋은 시침 · 모아 · 느루 의 몸 · 경쟁자는 예전 문어 (' + JSON.stringify(tB.hall) + ')');
      ok(tB.over && tB.over[0] === 'crab' && tB.over[1] && tB.unknown === 'cuttle', 'npcSet 의 body 로 몸 틀을 바꾼다 (모아 → ' + (tB.over && tB.over[0]) + ') · 모르는 body 는 그 사람 기본 몸 (' + tB.unknown + ')');
      ok(tB.roomBody && tB.roomBody.goods && tB.roomBody.hall && tB.roomBody.home, '방 안 메시도 바꾼 몸 틀로 다시 굽는다 (가게 keeper → 게 · 공연장 심사 → 오징어 · 집 4 식탁 → 랍스터: ' + JSON.stringify(tB.roomBody) + ')');
      ok(tB.squidSleepTop != null && tB.squidSleepTop < tB.squidTop * 0.6, '자는 오징어는 반듯이 눕는다 (꼭대기 ' + (tB.squidSleepTop || 0).toFixed(2) + ' < 선 몸 ' + tB.squidTop.toFixed(2) + ' × 0.6 — 선 채 눌리거나 머리판에 기댄 꼴이 아니다)');

      /* A10b. 눈 (12-12 — 느루 · 모아 다시 다듬기): 마을 사람의 눈은 둘 · 좌우가 같고 (거울) · 서로 붙지 않고 · 얼굴 앞 (+z) · 눈알은 몸 너비의 8 ~ 45 % (24×24 초상은 5 px / 24 = 21 %).
         느루 (앵무조개) 는 눈이 두건 앞면 *밖으로* 나와야 한다 — 12-11 그림에서는 껍데기 밑에 반쯤 묻혀 눈이 점처럼 보였다 (이번에 두건을 앞 · 아래로 키우고 눈을 앞 · 위로 올렸다).
         모아 (랍스터) 는 눈이 등딱지 위 · 앞 (자루 끝) 에서 더듬이 그늘 밖에 있어야 한다 — 예전엔 긴 더듬이가 눈을 가로질렀다 (이번에 더듬이 뿌리를 눈 뒤로 물렸다) */
      lap('A10b. 눈');
      var tY = await page.evaluate(function () {
        var r = {}, BS = ['octopus', 'dumbo', 'squid', 'cuttle', 'nautilus', 'lobster', 'crab', 'hermit'];
        BS.forEach(function (b) {
          var e = APP.scene.debugBodyEyes(b); if (!e || !e.left || !e.right) { r[b] = null; return; }
          var L = e.left, R = e.right;
          r[b] = { w: e.w, eyeW: (R.max[0] - R.min[0] + L.max[0] - L.min[0]) / 2, x: (R.min[0] + R.max[0]) / 2, sep: R.min[0] - L.max[0],
            y: (L.min[1] + L.max[1] + R.min[1] + R.max[1]) / 4, z: (L.min[2] + L.max[2] + R.min[2] + R.max[2]) / 4,
            zHi: Math.max(L.max[2], R.max[2]), mirror: Math.abs(L.max[0] + R.min[0]) };
        });
        return r;
      });
      var EY = ['octopus', 'dumbo', 'squid', 'cuttle', 'nautilus', 'lobster', 'crab', 'hermit'], eN = function (f) { return EY.map(function (b) { return b + ' ' + f(tY[b]); }).join(' · '); };
      ok(EY.every(function (b) { return tY[b] && tY[b].x > 0.1 && tY[b].z > 0; }),
        '몸 틀마다 눈이 둘 · 좌우로 벌어져 얼굴 앞 (+z) 에 있다 (' + eN(function (q) { return 'x±' + q.x.toFixed(2) + ' z' + q.z.toFixed(2); }) + ')');
      ok(EY.every(function (b) { return tY[b] && tY[b].mirror < 0.03 && tY[b].sep > 0; }),
        '눈 둘은 좌우가 같고 (거울) 서로 붙지 않는다 — 고글로 보이지 않게 (틈 ' + eN(function (q) { return q.sep.toFixed(2); }) + ')');
      ok(EY.every(function (b) { var q = tY[b]; return q && q.eyeW / q.w > 0.08 && q.eyeW / q.w < 0.45; }),
        '눈알은 몸 너비의 8 ~ 45 % — 24×24 초상 (5 px / 24 = 21 %) 과 같은 잣대 (' + eN(function (q) { return (q.eyeW / q.w * 100).toFixed(0) + '%'; }) + ')');
      ok(tY.nautilus && tY.nautilus.y > 1.3 && tY.nautilus.zHi > 1.3,
        '느루: 눈이 두건 앞면 밖으로 나온다 — 얼굴 가운데 높이 · 껍데기 밑에 묻히지 않게 (눈 가운데 y ' + (tY.nautilus ? tY.nautilus.y.toFixed(2) : '?') + ' · 눈 앞면 z ' + (tY.nautilus ? tY.nautilus.zHi.toFixed(2) : '?') + ')');
      ok(tY.lobster && tY.lobster.y > 2.1 && tY.lobster.z > 0.6,
        '모아: 자루 눈이 등딱지 위 · 앞에 서서 더듬이 그늘 밖에 있다 (y ' + (tY.lobster ? tY.lobster.y.toFixed(2) : '?') + ' · z ' + (tY.lobster ? tY.lobster.z.toFixed(2) : '?') + ')');
    }
    /* A11. 12-01 (갈래 P 발견 · 리드 — 주인의 '와리가리' 와 같은 병): 방에 들어서면 내 캐릭터가 문 안 자리에 서는데 '밖으로' 칸 (문 앞 1 m 상자 — 107×121 px) 이 그 몸을 덮어,
       몸 둘레 톡 절반이 밖으로 나갔다 (아홉 방 모두). 다락 문과 같은 규칙: ① 몸 위 톡 (가운데 · 발 · 양옆 · 머리) 은 '밖으로' 가 아니다 ② 방이 보이고 0.8 s 안의 톡은 '밖으로' 가 아니다
       ③ 그래도 문 깔개 ('밖으로' 그림 상자의 몸 밖) 는 0.9 s 뒤 '밖으로' · 캐릭터 둘레 7×7 격자의 몸 밖 점 가운데 '밖으로' 는 여덟 이하 (예전 13).
       진짜 손가락 (터치): 들어서고 1.5 s 뒤 몸 가운데 · 발을 눌러도 방 그대로, 문 깔개를 누르면 나간다 */
    if (hasRooms) {
      lap('A11. 밖으로 톡');
      var tX = await page.evaluate(async function () {
        var sc = APP.scene, r = { rooms: {}, bad: [] }, KEYS = ['clothes', 'goods', 'cafe', 'salon', 'hall', 'home1', 'home2', 'home3', 'home4'];
        __V.clock(13); __V.at(30, 0);
        for (var k of KEYS) {
          var e = null; sc.enterRoom(k).then(function (x) { e = x; }); await __V.run(600, function () { return e !== null; });
          if (!e || !e.ok) { r.bad.push(k + ' 못 들어감 ' + JSON.stringify(e)); continue; }
          var s, cx, ty, fy, H, hw, q = {};
          var geo = function () { s = document.getElementById('scene').getBoundingClientRect(); var p = sc.player(), top = sc.project(p.at[0], p.height + 0.08, p.at[2]), foot = sc.project(p.at[0], -0.05, p.at[2]); cx = s.left + top.x; ty = s.top + top.y; fy = s.top + foot.y; H = fy - ty; hw = Math.max(10, H * 0.3); };   /* 잴 때마다 새로 — 방 화면이 들어선 뒤 몇 px 따라 움직인다 */
          geo();
          var isExit = function (x, y) { var kk = sc.pickAt(x, y); return !!(kk && kk.kind === 'spot' && kk.id === k + '.roomExit'); };
          var onBody = function (x, y) { return y >= ty - 8 && y <= fy + 8 && Math.abs(x - cx) <= hw + 7; };   /* 장면의 몸 상자 (키의 0.3 + 5 px · 위아래 6 px) 밖이 확실한 점만 '몸 밖' */
          var clear = function (x, y) { return !(y >= ty - 12 && y <= fy + 12 && Math.abs(x - cx) <= hw + 12); };   /* 몸 상자에서 넉넉히 떨어진 점 (장면 상자와 시험의 셈이 몇 px 어긋나도 몸이 아니게) */
          var matPt = function () { var b = sc.spotRect(k + '.roomExit'), best = null, bd = 1e9; if (!b || !b.art) return null; for (var yy = b.art.t + 3; yy < b.art.b - 2; yy += 3) for (var xx = b.art.l + 3; xx < b.art.r - 2; xx += 3) { var X = s.left + xx, Y = s.top + yy, dd = Math.hypot(X - cx, Y - fy); if (clear(X, Y) && X > s.left + 2 && X < s.right - 2 && dd < bd) { bd = dd; best = [X, Y]; } } return best; };   /* 문 깔개에서 발에 가장 가까운 몸 밖 점 */
          var m0 = matPt(); q.early = m0 ? isExit(m0[0], m0[1]) : null;
          await new Promise(function (res) { setTimeout(res, 900); });   /* ② 은 진짜 시각 (performance.now) — 시뮬레이션 (debugSim) 만 밀어선 0.8 s 가 안 지난다. '밖으로' 톡을 기대하는 검사는 들어선 뒤 진짜 0.8 s 를 기다린다 */
          geo(); q.body = [['mid', cx, (ty + fy) / 2], ['feet', cx, fy - 2], ['left', cx - hw * 0.6, (ty + fy) / 2], ['right', cx + hw * 0.6, (ty + fy) / 2], ['head', cx, ty + H * 0.15], ['armL', cx - hw - 2, ty + H * 0.65], ['armR', cx + hw + 2, ty + H * 0.65], ['toe', cx, fy + 4]].filter(function (b) { return isExit(b[1], b[2]); }).map(function (b) { return b[0]; });
          var m1 = matPt(); q.mat = m1 ? isExit(m1[0], m1[1]) : null;
          var n = 0, hit = 0; for (var j = 0; j < 7; j++) for (var i = 0; i < 7; i++) { var x = cx - 2.5 * hw + i * (5 * hw / 6), y = ty - 0.3 * H + j * (1.6 * H / 6); if (onBody(x, y)) continue; n++; if (isExit(x, y)) hit++; }
          q.grid = [hit, n];
          var lv = null; sc.leaveRoom().then(function (x) { lv = x; }); await __V.run(500, function () { return lv !== null; }); await __V.run(10);
          /* 나와서 문 앞 (stand) 에 선 내 캐릭터의 몸 위 톡은 그 문 (들어가기) 이 아니다 — 12-01 검토: 공연장 문 칸이 나온 캐릭터의 몸 · 머리를 덮어 도로 들어갔다 (반대쪽 와리가리) */
          var dk = VILLAGE.DOORS.filter(function (d) { return d.room === k; })[0].key, s2 = document.getElementById('scene').getBoundingClientRect(), p2 = sc.player(), t2 = sc.project(p2.at[0], p2.height + 0.08, p2.at[2]), f2 = sc.project(p2.at[0], -0.05, p2.at[2]);
          var c2 = s2.left + t2.x, y0 = s2.top + t2.y, y1 = s2.top + f2.y, w2 = Math.max(6, (y1 - y0) * 0.3);
          q.door = [['mid', c2, (y0 + y1) / 2], ['feet', c2, y1 - 2], ['left', c2 - w2, (y0 + y1) / 2], ['right', c2 + w2, (y0 + y1) / 2], ['head', c2, y0 + (y1 - y0) * 0.1]].filter(function (b) { var kk = sc.pickAt(b[1], b[2]); return !!(kk && kk.id === dk); }).map(function (b) { return dk + ':' + b[0]; });
          r.rooms[k] = q;
        }
        return r;
      });
      var RX = tX.rooms, ks = Object.keys(RX);
      ok(tX.bad.length === 0 && ks.length === 9, '아홉 방에 들어선다' + (tX.bad.length ? ' — ' + tX.bad.join(' | ') : ''));
      ok(ks.every(function (k) { return RX[k].early === false; }), '방이 보이고 0.8 s 안: 문 깔개 톡도 밖으로가 아니다 (' + ks.map(function (k) { return k + ' ' + RX[k].early; }).join(' · ') + ')');
      ok(ks.every(function (k) { return RX[k].body.length === 0; }), '몸 위 톡 (가운데 · 발 · 양옆 · 머리 · 팔 끝 · 발끝) 은 밖으로가 아니다 ' + JSON.stringify(ks.map(function (k) { return k + ':' + RX[k].body.join('/'); })));
      ok(ks.every(function (k) { return RX[k].door && RX[k].door.length === 0; }), '나와서 문 앞에 선 캐릭터의 몸 위 톡은 그 방 문 (들어가기) 이 아니다 ' + JSON.stringify(ks.map(function (k) { return RX[k].door; }).filter(function (d) { return d && d.length; })));
      ok(ks.every(function (k) { return RX[k].mat === true; }), '0.9 s 뒤 문 깔개 (밖으로 그림 상자의 몸 밖) 는 밖으로 (' + ks.map(function (k) { return k + ' ' + RX[k].mat; }).join(' · ') + ')');
      ok(ks.every(function (k) { return RX[k].grid[0] <= 8; }), '캐릭터 둘레 7×7 격자의 몸 밖 점 가운데 밖으로는 여덟 이하 (예전 13): ' + ks.map(function (k) { return k + ' ' + RX[k].grid.join('/'); }).join(' · '));
      for (var rk2 of ['home1', 'clothes']) {   /* 진짜 손가락 — 누를 자리는 누르기 바로 전에 잰다 (방 화면이 캐릭터 쪽으로 천천히 따라가 몇 초 사이에 자리가 옮겨진다) */
        var inOk = await page.evaluate(async function (k) { var sc = APP.scene, e = null; sc.enterRoom(k).then(function (x) { e = x; }); await __V.run(600, function () { return e !== null; }); await new Promise(function (res) { setTimeout(res, 1500); }); return !!(e && e.ok); }, rk2);
        var ptsAt = function (k) {
          return page.evaluate(function (k) {
            var sc = APP.scene, s = document.getElementById('scene').getBoundingClientRect(), p = sc.player(), top = sc.project(p.at[0], p.height + 0.08, p.at[2]), foot = sc.project(p.at[0], -0.05, p.at[2]);
            var cx = s.left + top.x, ty = s.top + top.y, fy = s.top + foot.y, hw = Math.max(10, (fy - ty) * 0.3), b = sc.spotRect(k + '.roomExit'), mat = null, bd = 1e9;
            if (b && b.art) for (var yy = b.art.t + 3; yy < b.art.b - 2; yy += 3) for (var xx = b.art.l + 3; xx < b.art.r - 2; xx += 3) {   /* 문 깔개에서 발에 가장 가까운 몸 밖 점 — 장면 그림 위 (스틱 구역 같은 앱 칸 위가 아닌) 를 먼저: 스틱 구역은 0.4 s 안에 뗀 톡만 장면에 넘기는데 이 시험 브라우저는 그 사이에 그리기가 끼어 넘길 수 있다 */
              var X = s.left + xx, Y = s.top + yy, e0 = document.elementFromPoint(X, Y), dd = Math.hypot(X - cx, Y - fy) + (e0 && e0.tagName === 'CANVAS' ? 0 : 1000);
              if (!(Y >= ty - 12 && Y <= fy + 12 && Math.abs(X - cx) <= hw + 12) && X > s.left + 2 && X < s.right - 2 && dd < bd) { bd = dd; mat = [X, Y]; }
            }
            var el = mat && document.elementFromPoint(mat[0], mat[1]);
            return { mid: [cx, (ty + fy) / 2], feet: [cx, fy - 2], mat: mat, under: el ? (el.id || el.tagName) : null, pick: mat ? (sc.pickAt(mat[0], mat[1]) || {}).id : null };
          }, k);
        };
        if (!inOk) { ok(false, rk2 + ' 진짜 손가락: 방에 못 들어감'); continue; }
        var stay = [], tp;
        for (var wh of ['mid', 'feet']) { tp = await ptsAt(rk2); await page.touchscreen.tap(tp[wh][0], tp[wh][1]); stay.push(wh + ':' + await page.evaluate(async function () { await __V.run(60); return APP.scene.inRoom(); })); }
        tp = await ptsAt(rk2); if (!tp.mat) { ok(false, rk2 + ' 진짜 손가락: 문 깔개 점 없음 ' + JSON.stringify(tp)); continue; }
        await page.touchscreen.tap(tp.mat[0], tp.mat[1]);
        var gone = await page.evaluate(async function () { await __V.run(500, function () { return APP.scene.inRoom() === null; }); await __V.run(10); return APP.scene.inRoom(); });
        if (gone !== null) await page.evaluate(async function () { var lv = null; APP.scene.leaveRoom().then(function (x) { lv = x; }); await __V.run(500, function () { return lv !== null; }); await __V.run(10); });
        ok(stay.join() === 'mid:' + rk2 + ',feet:' + rk2 && gone === null, rk2 + ' 진짜 손가락: 몸 가운데 · 발 톡은 방 그대로 (' + stay.join(' ') + ') · 문 깔개 톡은 밖으로 (' + gone + ' · 누른 곳 ' + tp.under + ' · ' + tp.pick + ')');
      }
      /* 스틱 (다락 문과 같은 규칙 — 갈래 P 의 PL.backDoor): 들어선 자리가 문 밀기 선에서 0.3 m 라 문 쪽 (화면 왼쪽 아래) 으로 0.1 s 만 밀어도 나갔다.
         들어서자마자 여덟 방향 0.1 s · 문 쪽 셋 0.3 s 밀어도 그 방 그대로 · 문 쪽으로 0.7 s 밀면 나간다 (잠그지 않고 늦출 뿐) · 한 번 1.6 m 벗어나면 예전대로 — 60 fps */
      var tS = await page.evaluate(async function () {
        var sc = APP.scene, tick = function () { return new Promise(function (q) { setTimeout(q, 0); }); }, out = { flick: [], straight: {} };
        var DIRS = { right: [1, 0], 'up-right': [0.707, 0.707], up: [0, 1], 'up-left': [-0.707, 0.707], left: [-1, 0], 'down-left': [-0.707, -0.707], down: [0, -1], 'down-right': [0.707, -0.707] };
        async function enter(k) { if (sc.inRoom() === k) return true; var e = null; sc.enterRoom(k).then(function (x) { e = x; }); await __V.run(600, function () { return e !== null; }); return !!(e && e.ok); }
        async function leave() { if (!sc.inRoom()) return; var lv = null; sc.leaveRoom().then(function (x) { lv = x; }); await __V.run(500, function () { return lv !== null; }); await __V.run(4); }
        async function push(v, frames) { for (var f = 0; f < frames; f++) { sc.setPlayerInput({ x: v[0], y: v[1] }); sc.debugSim(1 / 60, 1); if (f % 6 === 5) await tick(); } sc.setPlayerInput(null); for (f = 0; f < 60; f++) { sc.debugSim(1 / 60, 1); if (f % 10 === 9) await tick(); } }
        var tries = [['home1', 6, Object.keys(DIRS)], ['home1', 18, ['left', 'down-left', 'down']], ['clothes', 6, ['left', 'down-left', 'down']], ['clothes', 18, ['left', 'down-left', 'down']]];
        for (var t of tries) for (var d of t[2]) { await leave(); if (!(await enter(t[0]))) { out.flick.push(t[0] + ' 못 들어감'); continue; } await push(DIRS[d], t[1]); if (sc.inRoom() !== t[0]) out.flick.push(t[0] + ' ' + d + ' ' + t[1] + 'f → ' + sc.inRoom()); }
        for (var k of ['home1', 'clothes']) { await leave(); await enter(k); await push(DIRS['down-left'], 42); out.straight[k] = sc.inRoom(); }
        await leave(); await enter('home1'); await push(DIRS['up-right'], 66); out.away = sc.roomReg.home1.pushOut; await leave();
        return out;
      });
      ok(tS.flick.length === 0, '스틱: 들어서자마자 여덟 방향 0.1 s · 문 쪽 셋 0.3 s 밀어도 그 방 그대로 (집 · 옷가게) ' + JSON.stringify(tS.flick));
      ok(tS.straight.home1 === null && tS.straight.clothes === null, '스틱: 문 쪽으로 0.7 s 밀면 나간다 (집 ' + tS.straight.home1 + ' · 옷가게 ' + tS.straight.clothes + ')');
      ok(tS.away === true, '스틱: 들어선 자리를 한 번 1.6 m 벗어나면 문 밀기는 예전대로 (pushOut ' + tS.away + ')');
    }
    ok(o.errs.length === 0, '오류 없음 (낮): ' + o.errs.slice(0, 3).join(' | '));
    await o.ctx.close();

    lap('── B. 밤');
    /* ── B. 밤: 등이 켜진다 · 드로우콜 ── */
    o = await open(browser, '&wide=1', { hour: 22, weather: 'clear' }); page = o.page; await village(page);
    var t6 = await page.evaluate(function (list) {
      var sc = APP.scene, out = []; sc.npcSet(list);
      [25, 34, 42].forEach(function (s) { __V.at(s, 0); var all = sc.stats().calls; sc.debugVillageHide(true); __V.frame(); var base = sc.stats().calls; sc.debugVillageHide(false); __V.frame(); out.push({ s: s, all: all, mine: all - base }); });
      return { rows: out, lamps: sc.villageInfo().lamps };
    }, NPCS);
    ok(t6.lamps === true, '밤에는 가로등이 켜진다');

    /* B2. 11-24 문어 집 넷 · 미용실 (밤 22 시 — 집 문어 넷은 집 안 침대). 11-28 (독립 검토) 다시 씀:
       · 진짜 먼 톡 — 단추를 그냥 누른다 (첫 누름은 걷기로, 문 앞에 서면 다시 눌려 들어간다). 예전엔 villageGo 를 직접 부르고 표시를 단 누름으로 들어가 '먼저 걸어가기' 를 지나치지 않았다
       · 사는 문어 · 미용사의 자리는 장면이 그린 자리 (npcWhere) 로 · 단추는 그 자리의 화면 좌표가 단추 네모 안인가로
       · 시각은 앱 시계와 같이 (__V.clock) · 저녁 (식탁) · 21 시 경계 · 아침 (나감) 을 집 안에 있는 채로
       · 미용실: 앉기 / 일어나기 · 앉은 동안 미용사가 다시 지어져도 의자 옆 · 문 단추로 나갈 때 인사 알림 · 앉은 채 나가면 밖에서 서 있다 (알림 true → false · 먼 단추가 걷는다) */
    if (hasRooms) {
      var t7 = await page.evaluate(async function (list) {
        var sc = APP.scene, K = Math.SQRT1_2, out = [], seatEv = [];
        document.addEventListener('ppol:salon-seat', function (e) { seatEv.push(e.detail.on + '@' + (sc.inRoom() || 'yard')); });
        var near = function (p, q, d) { return !!p && Math.hypot(p.x - q[0], p.z - q[2]) < (d || 0.15); };
        var over = function (id, x, y, z) {   /* 그 단추가 보이고, 방 안 (x, y, z) 의 화면 자리가 단추 네모 안인가 */
          var el = document.getElementById(id); if (!el || el.hidden) return false; var q = el.getBoundingClientRect(), b = document.getElementById('scene').getBoundingClientRect(), p = sc.project(x, y, z);
          return p.x >= q.left - b.left - 2 && p.x <= q.right - b.left + 2 && p.y >= q.top - b.top - 2 && p.y <= q.bottom - b.top + 2;
        };
        __V.clock(22); sc.npcSet(list);
        for (var d of ['inHome1', 'inHome2', 'inHome3', 'inHome4', 'inSalon']) {
          var D = VILLAGE.DOORS.filter(function (q) { return q.key === d; })[0], r = { key: d, room: D.room };
          var from = D.lot === 'home1' || D.lot === 'home4' ? [10, 0] : D.lot === 'empty' ? [26, 0] : [39.6, 0];   /* 광장 가운데 (42, 0) 는 우물 */
          __V.at(from[0], from[1]);
          var b = document.getElementById(D.btn); b.click(); await __V.run(3); r.in0 = sc.inRoom(); r.walk0 = !!sc.player().walking;
          await __V.run(1600, function () { return sc.inRoom() === D.room; }); await __V.run(20); __V.frame();
          r.in = sc.inRoom(); r.calls = sc.stats().calls; r.label = document.getElementById('scene').getAttribute('aria-label'); r.name = VILLAGE.ROOMS[D.room].name;
          var info = sc.villageRooms().rooms[D.room] || {}; r.frontHigh = info.frontHigh; r.look = info.look || null;
          var who = VILLAGE.homeOf(D.room);
          if (who) {
            var S2 = VILLAGE.ROOMS[D.room].slots, pb = sc.project(S2.bed[0], S2.bed[1] + 0.25, S2.bed[2]);
            r.who = who; r.atBed = near(sc.npcWhere(who), S2.bed); r.bedX = Math.round(pb.x); r.resBtn = over('btn-npc-sleep-' + D.room.slice(4), S2.bed[0], S2.bed[1] + 0.25, S2.bed[2]);
          }
          if (D.room === 'home1') {
            var S1 = VILLAGE.ROOMS.home1.slots, rb = document.getElementById('btn-npc-sleep-1');
            __V.clock(20.5); await __V.run(6); __V.frame(); r.eve = near(sc.npcWhere('sleep-1'), S1.table); r.eveBtn = over('btn-npc-sleep-1', S1.table[0], S1.table[1] + 0.45, S1.table[2]);
            __V.clock(21.2); await __V.run(6); __V.frame(); r.night = near(sc.npcWhere('sleep-1'), S1.bed);
            __V.clock(7.2); await __V.run(6); __V.frame(); r.morn = sc.npcWhere('sleep-1'); r.mornBtn = !rb.hidden; r.mornOpen = sc.homeOpen('home1').open;
            __V.clock(22); await __V.run(6); __V.frame(); r.back = near(sc.npcWhere('sleep-1'), S1.bed);
          }
          if (D.room === 'salon') {
            var SS = VILLAGE.ROOMS.salon.slots; r.sty0 = near(sc.npcWhere('stylist'), SS.keeper);
            var s1 = null; sc.salonSit(true).then(function (x) { s1 = x; }); await __V.run(600, function () { return s1 !== null; }); r.sat = s1; r.seated = sc.salonSeated(); await __V.run(4); __V.frame();
            r.sty1 = near(sc.npcWhere('stylist'), SS.stylistWork); var pk = sc.project(SS.stylistWork[0], 0.5, SS.stylistWork[2]), pc = sc.project(SS.chair[0], 0.6, SS.chair[2]); r.stylistX = Math.round(pk.x); r.chairX = Math.round(pc.x);
            sc.npcSet(list.map(function (w) { return w.id === 'stylist' ? { id: 'stylist', color: '#7a5ca8', hat: 'cap', pose: 'stand' } : w; })); await __V.run(2); r.sty1b = near(sc.npcWhere('stylist'), SS.stylistWork); sc.npcSet(list); await __V.run(2);
            var s2 = null; sc.salonSit(false).then(function (x) { s2 = x; }); await __V.run(300, function () { return s2 !== null; }); r.stood = s2; r.seated2 = sc.salonSeated(); r.sty2 = near(sc.npcWhere('stylist'), SS.keeper); r.ev = seatEv.join();
          }
          if (D.room === 'salon' && typeof sc.roomSpotGo === 'function') {   /* 미용실은 문 단추로 나간다: 문 쪽으로 걷기 시작하면 'ppol:room-leaving' (미용사 인사) — 아직 방 안일 때 한 번 */
            var lev = []; var onLv = function (e) { lev.push([e.detail.key, sc.inRoom()]); }; document.addEventListener('ppol:room-leaving', onLv);
            r.exitGo = sc.roomSpotGo('btn-room-exit'); await __V.run(900, function () { return sc.inRoom() === null; }); await __V.run(20);
            document.removeEventListener('ppol:room-leaving', onLv); r.leaveEv = JSON.stringify(lev);
          } else { var lv = null; sc.leaveRoom().then(function (x) { lv = x; }); await __V.run(500, function () { return lv !== null; }); await __V.run(20); }
          var pa = sc.player().at; r.outD = Math.hypot((pa[0] + pa[2]) * K - D.stand[0], (pa[0] - pa[2]) * K - D.stand[1]); r.after = sc.inRoom();
          if (D.room === 'salon') {   /* 앉은 채 나가기 (11-28 검토 MUST): 일어나지 않고 leaveRoom — 걷기 시작하면 일어나고, 밖에선 서 있고, 알림은 true → false, 그 뒤 먼 마을 단추가 걷는다 */
            var e2 = null; sc.enterRoom('salon').then(function (x) { e2 = x; }); await __V.run(600, function () { return e2 !== null; }); await __V.run(20);
            seatEv.length = 0; var s3 = null; sc.salonSit(true).then(function (x) { s3 = x; }); await __V.run(600, function () { return s3 !== null; }); await __V.run(4);
            var lv2 = null; sc.leaveRoom().then(function (x) { lv2 = x; }); await __V.run(1); var ws = sc.playerSitting(), wi2 = sc.inRoom();   /* 걷기 시작한 첫 0.1 s: 아직 방 안인데 이미 선 몸 */
            await __V.run(900, function () { return lv2 !== null; }); await __V.run(10);
            r.ls = { sat: s3, left: !!(lv2 && lv2.ok), walkSit: ws, walkIn: wi2, sittingOut: sc.playerSitting(), ev: seatEv.join(), flag: sc.salonSeated() };
            var g2 = null; sc.villageGo('btn-plaza-board').then(function (x) { g2 = x; }); await __V.run(900, function () { return g2 !== null; }); r.ls.go = g2;
          }
          out.push(r);
        }
        return { rows: out, W: document.getElementById('scene').getBoundingClientRect().width };
      }, NPCS4);
      var lum = function (hex) { var n = parseInt(hex.slice(1), 16); return 0.2126 * (n >> 16 & 255) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255); };
      t7.rows.forEach(function (r) {
        ok(r.in0 === null && r.walk0 === true && r.in === r.room, r.key + ': 먼 데서 문 톡 → 먼저 걸어가 (' + r.walk0 + ') 들어간다 (' + r.in + ')');
        ok(r.calls <= 60, r.key + ' 드로우콜 ' + r.calls + ' (≤ 60)');
        ok(r.label === r.name && !!r.name, r.key + ': 방 안의 #scene 이름 = ' + r.label + ' (그 방 이름)');
        ok(r.frontHigh === 0, r.key + ': 늘 잘리는 앞쪽 두 벽 (+x · +z) 에 무릎 위로 건 것 없음 (' + r.frontHigh + ')');
        if (r.look) ok(lum(r.look.fb) / lum(r.look.fa) > 0.75 && lum(r.look.fb) / lum(r.look.fa) < 1.35 && lum(r.look.wb) / lum(r.look.wa) > 0.75 && lum(r.look.wb) / lum(r.look.wa) < 1.35, r.key + ': 바닥 · 벽의 두 색이 가까운 짝 (' + r.look.fa + ' ' + r.look.fb + ' · ' + r.look.wa + ' ' + r.look.wb + ')');
        if (r.who) ok(r.atBed && r.bedX > 8 && r.bedX < t7.W - 8, r.key + ': 밤엔 사는 문어 (' + r.who + ') 가 침대에 그려져 있다 · 침대가 360 화면 안 (' + r.bedX + ')');
        if (r.who) ok(r.resBtn, r.key + ': 사는 문어 단추 (#btn-npc-sleep-N) 가 침대의 문어 위에 있다');
        if (r.room === 'home1') ok(r.eve && r.eveBtn && r.night && r.morn === null && !r.mornBtn && r.mornOpen === false && r.back, '집 안에 있는 채로 시간 칸이 바뀐다: 저녁엔 식탁 (' + r.eve + ' · 단추 ' + r.eveBtn + ') · 21 시 넘으면 침대 (' + r.night + ') · 아침엔 나가고 단추가 꺼진다 (' + JSON.stringify(r.morn) + ' · ' + r.mornBtn + ') · 다시 밤이면 침대 (' + r.back + ')');
        if (r.room === 'salon') ok(r.sat === true && r.seated && r.stood === true && !r.seated2 && r.ev === 'true@salon,false@salon' && r.stylistX > 8 && r.stylistX < t7.W - 8 && r.chairX > 8 && r.chairX < t7.W - 8, '미용실: 의자에 앉고 일어난다 · ppol:salon-seat (' + r.ev + ') · 의자 · 미용사 자리가 화면 안 (' + r.chairX + ' / ' + r.stylistX + ')');
        if (r.room === 'salon') ok(r.sty0 && r.sty1 && r.sty1b && r.sty2, '미용사: 평소 제자리 (' + r.sty0 + ') · 앉으면 의자 옆 (' + r.sty1 + ') · 앉은 동안 다시 지어져도 의자 옆 (' + r.sty1b + ') · 일어나면 제자리 (' + r.sty2 + ')');
        ok(r.after === null && r.outD < 0.3, r.key + ': 나오면 문 앞 선 자리 (' + r.outD.toFixed(2) + ' m)');
        if (r.room === 'salon') ok(r.exitGo === true && r.leaveEv === '[["salon","salon"]]', '미용실: 문 단추로 나가면 걷기 시작할 때 ppol:room-leaving 한 번 (아직 방 안) ' + r.leaveEv);
        if (r.room === 'salon') ok(r.ls && r.ls.walkSit === false && r.ls.walkIn === 'salon', '미용실: 앉은 채 나가면 걷기 시작하는 그때 일어난다 (0.1 s 뒤: 앉음 ' + (r.ls && r.ls.walkSit) + ' · 아직 ' + (r.ls && r.ls.walkIn) + ' 안)');
        if (r.room === 'salon') ok(r.ls && r.ls.sat === true && r.ls.left && r.ls.sittingOut === false && r.ls.flag === false && r.ls.ev === 'true@salon,false@salon' && r.ls.go === true, '미용실: 앉은 채 나가면 걷기 시작할 때 일어나고 밖에선 서 있다 · 알림 ' + (r.ls && r.ls.ev) + ' · 먼 마을 단추가 걷는다 (' + (r.ls && r.ls.go) + ')');
      });
      /* 낮 (12 시): 집이 비어 문이 잠긴다 — 먼 데서 눌러도 걸어간 뒤에야 사실 한 줄이 뜨고 들어가지 않는다 */
      var t8 = await page.evaluate(async function (list) {
        var sc = APP.scene, r = {}, K2 = Math.SQRT1_2; __V.clock(12); await __V.run(4);
        var toast = function () { var t = document.getElementById('toast'); return t && t.classList.contains('show') ? t.textContent : ''; };
        for (var w0 = 0; w0 < 120 && toast(); w0++) await new Promise(function (res) { setTimeout(res, 50); });   /* 앞에서 뜬 알림이 내려갈 때까지 */
        r.open = sc.homeOpen('home3'); r.out = sc.villageInfo().npcs.map(function (q) { return q.id; }).filter(function (id) { return /^sleep/.test(id); }).sort().join();
        var D = VILLAGE.DOORS.filter(function (q) { return q.key === 'inHome3'; })[0]; __V.at(39.6, 0);
        var b = document.getElementById(D.btn); b.click(); await __V.run(3); r.toast0 = toast(); r.walk0 = !!sc.player().walking;
        await __V.run(1600, function () { return !!toast(); }); r.toast = toast(); var p = __V.st(); r.toastD = Math.hypot(p[0] - D.stand[0], p[1] - D.stand[1]); await __V.run(30); r.in = sc.inRoom(); r.salon = sc.homeOpen('salon').open;
        /* 마을 길 집 (예전 빈 집) 낮: 마루의 문어 단추와 문 단추가 둘 다 보이고 44 px 넘게 떨어져 있다 · 먼 바닷가 문어 단추는 화면 밖이라 숨는다 */
        var D2 = VILLAGE.DOORS.filter(function (q) { return q.key === 'inHome2'; })[0]; __V.at(D2.stand[0], D2.stand[1]); await __V.run(4); __V.frame();
        var rc = function (id) { var e = document.getElementById(id), q = e.getBoundingClientRect(); return e.hidden ? null : [q.left + q.width / 2, q.top + q.height / 2, q.width, q.height]; };
        var a2 = rc('btn-npc-sleep-2'), d2 = rc('btn-in-home-2'); r.out2 = !!a2; r.door2 = !!d2; r.out3 = !document.getElementById('btn-npc-sleep-3').hidden;
        r.sep = a2 && d2 ? Math.hypot(a2[0] - d2[0], a2[1] - d2[1]) : -1; r.lap = a2 && d2 ? Math.max(0, Math.min(a2[0] + a2[2] / 2, d2[0] + d2[2] / 2) - Math.max(a2[0] - a2[2] / 2, d2[0] - d2[2] / 2)) * Math.max(0, Math.min(a2[1] + a2[3] / 2, d2[1] + d2[3] / 2) - Math.max(a2[1] - a2[3] / 2, d2[1] - d2[3] / 2)) : -1;
        /* 집 문어 단추도 먼 데서 누르면 먼저 걸어간다 (가게 문어와 같이): 첫 누름은 삼키고, 서는 자리에 선 뒤 다시 누른다 */
        var bb = document.getElementById('btn-npc-sleep-2'), cnt = 0, S2 = VILLAGE.spot('npcSleep2'); bb.addEventListener('click', function () { cnt++; });
        __V.at(24, 0); await __V.run(4); bb.click(); r.cnt0 = cnt;
        await __V.run(800, function () { return cnt > 0; }); r.cnt1 = cnt; var pa2 = sc.player().at; r.walkD = Math.hypot((pa2[0] + pa2[2]) * K2 - S2.stand[0], (pa2[0] - pa2[2]) * K2 - S2.stand[1]);
        /* 걷는 사이에 그 문어가 집에 들어가면 (17 시) 누름을 다시 보내지 않는다 (11-28 재검토: 숨겨진 단추에 누름이 가서 없는 문어의 말 상자가 떴다) */
        var b3 = document.getElementById('btn-npc-sleep-3'), c3 = 0; b3.addEventListener('click', function () { c3++; });
        __V.clock(16.95); await __V.run(4); __V.at(51.5, -5.5); await __V.run(4); __V.frame(); r.g3 = { hidden0: b3.hidden, near0: sc.villageNear('btn-npc-sleep-3') };
        b3.click(); await __V.run(3); r.g3.walking = !!sc.player().walking; __V.clock(17.05);   /* 12-01: 걸음 1.5 배 (갈래 P) 뒤엔 이 길 (약 3 m) 이 1.1 s 에 끝난다 — 예전처럼 1.2 s (run 12) 를 기다리면 문어가 들어가기 전에 이미 도착해 눌렀다. 걷기 시작 0.3 s 에 17 시로 */ await __V.run(6); __V.frame(); r.g3.hidden1 = b3.hidden; r.g3.where = sc.npcWhere ? sc.npcWhere('sleep-3') : null;
        await __V.run(600, function () { return !sc.player().walking; }); await __V.run(10); r.g3.clicks = c3; r.g3.end = sc.debugVillageWalk().end;
        __V.clock(12); await __V.run(4);
        /* 겨울: 새 지붕 넷에도 눈 (가게 두 줄 + 집 넷 = 눈 메시 여섯) */
        var s0 = sc.seasonMode ? sc.seasonMode() : 'auto'; sc.setSeason('winter'); await __V.run(4); r.snowN = sc.villageInfo().snowN; sc.setSeason(s0); await __V.run(2); r.snow0 = sc.villageInfo().snowN;
        __V.clock(22); return r;
      }, NPCS4);
      ok(t8.open.open === false && t8.open.line === '문이 잠겨 있어. 지금은 바닷가 바위에 있어.' && t8.salon === true, '낮엔 문어 집 문이 잠긴다 (' + t8.open.line + ') · 미용실은 열림');
      ok(t8.toast0 === '' && t8.walk0 === true && t8.toast === '문이 잠겨 있어. 지금은 바닷가 바위에 있어.' && t8.toastD < 0.5 && t8.in === null, '잠긴 문을 먼 데서 누르면 걸어간 뒤에 (문 앞 ' + (t8.toastD || 0).toFixed(2) + ' m) 한 줄이 뜨고 들어가지 않는다: ' + t8.toast);
      ok(t8.cnt0 === 0 && t8.cnt1 === 1 && t8.walkD < 0.5, '집 문어 단추: 먼 데서 누르면 걸어가 선 뒤에 눌린다 (' + t8.cnt0 + ' → ' + t8.cnt1 + ', 선 자리에서 ' + (t8.walkD || 0).toFixed(2) + ' m)');
      ok(t8.out2 && t8.door2 && !t8.out3, '낮: 마을 길 집 마루의 문어 단추 · 문 단추가 보인다 · 먼 바닷가 문어 단추는 화면 밖이라 숨는다');
      ok(t8.sep >= 44 && t8.lap === 0, '마루의 문어 단추와 문 단추가 44 px 넘게 떨어져 있다 (가운데 사이 ' + (t8.sep || 0).toFixed(0) + ' px · 겹침 ' + t8.lap + ')');
      ok(t8.out === 'sleep-1,sleep-2,sleep-3,sleep-4', '낮엔 집 문어 넷이 밖에 (' + t8.out + ')');
      ok(t8.g3.hidden0 === false && t8.g3.near0 === false && t8.g3.walking && t8.g3.hidden1 === true && t8.g3.clicks === 0 && t8.g3.end === 'ok', '걷는 사이에 숨겨진 단추 (그 문어가 17 시에 집에 들어감) 는 누르지 않는다: ' + JSON.stringify(t8.g3));
      ok(t8.snowN === 6 && t8.snow0 === 0, '겨울엔 새 지붕 넷에도 눈 (눈 메시 ' + t8.snowN + ' — 가게 두 줄 + 집 넷) · 다른 철엔 없다 (' + t8.snow0 + ')');
    }
    t6.rows.forEach(function (r) { ok(r.all <= 150 && r.mine <= 40, '밤 s ' + r.s + ': 전체 ' + r.all + ' · 마을 ' + r.mine); });
    console.log('  draw calls (밤): ' + t6.rows.map(function (r) { return r.s + ' ' + r.all + '(' + r.mine + ')'; }).join(' · '));
    ok(o.errs.length === 0, '오류 없음 (밤): ' + o.errs.slice(0, 3).join(' | '));
    await o.ctx.close();

    lap('── D. 움직임 줄이기');
    /* ── D. 움직임 줄이기 (11-28 독립 검토): 앉은 채 방을 나가면 — 걸음도 덮기도 없이 한 번에 바깥 — 밖에서 서 있다 (미용 의자 · 카페 걸상 둘 다). 일어남 알림이 오고, 먼 마을 단추가 걷는다 ── */
    if (hasRooms) {
      o = await open(browser, '&wide=1', { hour: 13, weather: 'clear' }, true); page = o.page; await village(page);
      var tD = await page.evaluate(async function (list) {
        var sc = APP.scene, out = { reduced: sc.motion ? sc.motion().reduced : null }; sc.npcSet(list);
        for (var room of ['salon', 'cafe']) {
          var ev = [], name = 'ppol:' + room + '-seat', on = function (e) { ev.push(e.detail.on + '@' + (sc.inRoom() || 'yard')); }; document.addEventListener(name, on);
          var D = VILLAGE.DOORS.filter(function (q) { return q.room === room; })[0]; __V.at(D.stand[0], D.stand[1]);
          var e1 = null; sc.enterRoom(room).then(function (x) { e1 = x; }); await __V.run(400, function () { return e1 !== null; }); await __V.run(6);
          var s1 = null; (room === 'salon' ? sc.salonSit(true) : sc.cafeSit(true)).then(function (x) { s1 = x; }); await __V.run(400, function () { return s1 !== null; }); await __V.run(4);
          var r = { in: sc.inRoom(), sat: s1, sitting: sc.playerSitting() };
          var lv = null; sc.leaveRoom().then(function (x) { lv = x; }); await __V.run(400, function () { return lv !== null; }); await __V.run(4); __V.frame();
          r.left = !!(lv && lv.ok); r.after = sc.inRoom(); r.sittingOut = sc.playerSitting(); r.ev = ev.join(); r.flag = room === 'salon' ? sc.salonSeated() : sc.cafeSeated();
          var p0 = __V.st(), g = null; sc.villageGo('btn-plaza-board').then(function (x) { g = x; }); await __V.run(400, function () { return g !== null; }); var p1 = __V.st(); r.go = g; r.moved = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
          document.removeEventListener(name, on); out[room] = r;
        }
        return out;
      }, NPCS4);
      ok(tD.reduced === true, '움직임 줄이기가 켜진 쪽');
      ['salon', 'cafe'].forEach(function (k) {
        var r = tD[k] || {};
        ok(r.in === k && r.sat === true && r.sitting === true, k + ' (움직임 줄이기): 들어가 앉는다');
        ok(r.left && r.after === null && r.sittingOut === false && r.flag === false, k + ' (움직임 줄이기): 앉은 채 나가면 밖에서 서 있다 (앉음 ' + r.sittingOut + ')');
        ok(/^true@\w+,false@\w+$/.test(r.ev || ''), k + ' (움직임 줄이기): 앉음 · 일어남 알림이 차례로 온다 (' + r.ev + ')');
        ok(r.go === true && r.moved > 1, k + ' (움직임 줄이기): 나온 뒤 먼 마을 단추가 걷는다 (' + (r.moved || 0).toFixed(1) + ' m)');
      });
      ok(o.errs.length === 0, '오류 없음 (움직임 줄이기): ' + o.errs.slice(0, 3).join(' | '));
      await o.ctx.close();
    }

    lap('── C. 넓은');
    /* ── C. 넓은 바깥이 꺼진 마당 (wide=0) · 2D 장면: 오류 없음 · 단추는 숨은 채 · 눌러도 아무 일 없음 ── */
    for (var q of ['&wide=0', '&scene=2d']) {
      o = await open(browser, q); page = o.page;
      var t7 = await page.evaluate(async function (btns) {
        var sc = APP.scene, r = { three: typeof sc.villageInfo === 'function' };
        if (r.three) { await APP.goRoom('yard'); await new Promise(function (res) { setTimeout(res, 1200); }); sc.debugStep(0.1); r.wide = sc.wide().on; r.info = sc.villageInfo(); r.set = sc.npcSet([{ id: 'clothes', color: '#5c86b0', hat: 'none', pose: 'stand' }]); r.sit = await sc.cafeSit(true); r.go = await sc.villageGo('btn-shop-clothes'); sc.debugStep(0.1); }
        r.hidden = btns.every(function (id) { var el = document.getElementById(id); return el && el.hidden; });
        var n = 0, el = document.getElementById('btn-shop-clothes'); el.addEventListener('click', function () { n++; }); el.click(); r.n = n;
        return r;
      }, BTNS);
      ok(t7.hidden, q + ': 마을 단추는 숨은 채');
      ok(q === '&scene=2d' ? !t7.three && t7.n === 1 : (t7.wide ? true : !t7.info.built && t7.sit === false && t7.go === false), q + ': 마을이 없으면 아무것도 짓지 않는다 ' + JSON.stringify({ three: t7.three, wide: t7.wide, built: t7.info && t7.info.built }));
      ok(o.errs.length === 0, q + ': 오류 없음 ' + o.errs.slice(0, 3).join(' | '));
      await o.ctx.close();
    }
  } finally { await browser.close(); }
  console.log('test-village-live: ' + pass + ' pass, ' + fail + ' fail');
  process.exit(fail ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });

function VILLAGE_BODIES_N(B) { return Object.keys(B).map(function (b) { return B[b].n; }); }
function VILLAGE_inDeck(p) { var V = require(path.join(ROOT, 'js/village.js')); return V.inWalk(p[0], p[1], -0.05); }
