/* 갈래 (12-12) 이동·카메라 개선: 뛸 때 화면 흔들림 · 앞보기 출렁임을 잰다.
   node wip/round8/cam-smooth/probe.js <게임 폴더> <out.json> [라벨]
   곳마다 스틱을 밀어 뛰고 (0.6 s 넘게 밀면 3.3 → 5.6 m/s), 60 fps · 30 fps (버벅임) · 키운 화면 (2×) · 방향 전환 · 서기 를 1/60 s 프레임으로 민다.
   프레임마다 APP.scene.camTrace(): 그려진 카메라 자리 · 밀기 (반올림 전) · 그려진 내 캐릭터의 화면 자리 (아트px) */
var path = require('path'), fs = require('fs'), { chromium } = require('playwright');
var ROOT = path.resolve(process.argv[2] || path.resolve(__dirname, '../../..'));
var OUT = path.resolve(process.argv[3] || path.join(__dirname, 'trace.json'));
var LABEL = process.argv[4] || 'probe';

(async function () {
  var browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  var out = { label: LABEL, at: new Date().toISOString(), runs: {} };
  for (var rm of [false, true]) {
    var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: 'ko-KR', hasTouch: true, isMobile: true });
    var page = await ctx.newPage();
    page.on('pageerror', function (e) { console.log('PAGEERROR ' + e.message); });
    var RED = '#e0564b', BORN = '2026-11-06T10:00:00.000Z', REC = { v: 2, octopus: { name: '뚜루', born: BORN, trips: 0, invites: 8, days: ['2026-11-06', '2026-11-07', '2026-11-08'], affinity: {}, visits: {}, state: 'idle', color: RED, colors: [{ at: BORN, date: '2026-11-06', color: RED, how: 'first', by: 'player' }] }, room: { lantern: 8, souvenirs: [], posterOrder: [] }, trips: [], notes: {}, curiosityNotes: [], salon: { asks: [] }, settings: { motion: rm ? 'reduce' : 'auto', thumbs: true, lastSeen: 1762650000000, octColor: RED, flipped: false, pixelFont: true, albumSeen: 0 } };
    await page.addInitScript({ content: 'localStorage.setItem("ppolppol_v2", ' + JSON.stringify(JSON.stringify(REC)) + '); window.__ppolAwakeMs = 0; window.__ppolTest = { today: "2026-11-14" }; window.__ppolLook = { hour: 13, weather: "clear" };' });
    await page.goto('file://' + ROOT + '/index.html?dev=0&intro=0');
    await page.waitForSelector('#btn-go:not(.away)', { timeout: 30000 });
    var res = await page.evaluate(async function () {
      var sc = APP.scene, K = Math.SQRT1_2, R = {}, tick = function () { return new Promise(function (q) { setTimeout(q, 0); }); };
      function rec(rows, dt) { var c = sc.camTrace(); c.dt = dt; c.moving = !!(sc.player().moving || sc.player().walking); rows.push(c); }
      async function settle() { sc.setPlayerInput(null); for (var i = 0; i < 90; i++) { sc.debugSim(1 / 60, 1); if (i % 30 === 29) await tick(); } }
      async function run(name, setup, input, frames, dts) {
        await setup(); await settle(); var rows = [];
        for (var f = 0; f < frames; f++) {
          var v = typeof input === 'function' ? input(f) : input; sc.setPlayerInput(v);
          var dt = typeof dts === 'function' ? dts(f) : 1 / 60; sc.debugSim(dt, 1); rec(rows, dt);
          if (f % 30 === 29) await tick();
        }
        sc.setPlayerInput(null); for (f = 0; f < 90; f++) { sc.debugSim(1 / 60, 1); rec(rows, 1 / 60); }
        R[name] = rows;
      }
      async function pump(p, n) { var v = null, f = 0; p.then(function (q) { v = q; }, function () { v = false; }); await tick(); for (; f < (n || 300) && v === null; f++) { sc.debugSim(0.05, 1); await tick(); } return v; }
      var down = { x: 0, y: -1 }, right = { x: 1, y: 0 }, left = { x: -1, y: 0 };
      var jank30 = function (f) { return f % 2 ? 1 / 30 : 1 / 60; };            /* 30 fps (한 장 걸러 두 배) */
      var jankDrop = function (f) { return f % 7 === 3 ? 0.1 : 1 / 60; };       /* 버벅이는 폰 */

      await pump(APP.goRoom('yard')); for (var i = 0; i < 40; i++) { sc.debugSim(0.05, 1); await tick(); }
      var at = function (x, z) { return function () { sc.debugPlayerAt(x * K, z * K); sc.wideFocus(); }; };
      await run('yard-dash-60', at(6, 6), down, 240);
      await run('yard-dash-30', at(6, 6), down, 180, jank30);
      await run('yard-dash-drop', at(6, 6), down, 160, jankDrop);
      await run('yard-dash-reverse', at(6, 6), function (f) { return f < 120 ? right : left; }, 240);
      await run('yard-dash-stop', at(6, 6), function (f) { return f < 120 ? right : null; }, 240);
      /* 키운 화면 (2×): 아트px 한 칸이 절반 — 같은 속도에 프레임당 픽셀이 두 배 */
      sc.zoomTo(Math.round(sc.stats().pw ? 1 / sc.stats().pw * 2 : 24));
      await run('yard-dash-60-zoom', at(6, 6), down, 240);
      await run('yard-dash-30-zoom', at(6, 6), down, 180, jank30);
      await run('yard-dash-reverse-zoom', at(6, 6), function (f) { return f < 120 ? right : left; }, 240);
      sc.zoomStep(0); for (i = 0; i < 10; i++) { sc.debugSim(0.05, 1); await tick(); }
      /* 마을 길 (넓은 바깥) */
      await run('village-dash-60', at(25, 25), right, 240);
      await run('village-dash-30', at(25, 25), right, 180, jank30);
      await run('village-dash-drop', at(25, 25), right, 160, jankDrop);
      await run('village-dash-reverse', at(25, 25), function (f) { return f < 120 ? right : left; }, 240);
      /* 방 안 (아트px 이 더 촘촘하다 — 27/m · 키우면 54/m: 같은 뛰기에 프레임당 픽셀이 세 배) */
      await pump(APP.goRoom('attic')); for (i = 0; i < 40; i++) { sc.debugSim(0.05, 1); await tick(); }
      await run('attic-dash-60', function () { }, down, 200);
      await run('attic-dash-30', function () { }, down, 160, jank30);
      await run('attic-dash-drop', function () { }, down, 160, jankDrop);
      await run('attic-dash-reverse', function () { }, function (f) { return f < 100 ? right : left; }, 200);
      sc.zoomTo(Math.round(1 / sc.stats().pw * 2));
      await run('attic-dash-60-zoom', function () { }, down, 200);
      await run('attic-dash-30-zoom', function () { }, down, 160, jank30);
      await run('attic-dash-reverse-zoom', function () { }, function (f) { return f < 100 ? right : left; }, 200);
      return R;
    });
    out.runs[rm ? 'reduce' : 'auto'] = res;
    await ctx.close();
  }
  await browser.close();
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out));
  console.log('ok ' + OUT);
})().catch(function (e) { console.error(e); process.exit(1); });
