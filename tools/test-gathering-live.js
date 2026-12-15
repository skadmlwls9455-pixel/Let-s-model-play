/* tools/test-gathering-live.js — 채집 (동숲식 2단계) 을 브라우저에서 (12-14 · js/gathering.js + js/app.js [12-G] + js/scene3d.js vilGatherParts).
 *   NODE_PATH=/workspace/work/repo2/node_modules node tools/test-gathering-live.js
 * 390×844 (폰) 에서 마을 세 자리 (부두 · 숲길 · 광장) 를 걸어가 열고, 던지기 → 입질 → 잡기 · 놓치기 → 도감까지.
 * 화면은 tests/evidence/gathering/ 에 남긴다. ?gather=fast 로 기다림을 줄인다 (입질 창 1.5 s). */
'use strict';
var path = require('path'), fs = require('fs');
var chromium = require('playwright').chromium;
var URL = 'file://' + path.join(__dirname, '..', 'index.html');
var OUT = path.join(__dirname, '..', 'tests', 'evidence', 'gathering');
var DAY = '2026-12-14';
var pass = 0, fail = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('  FAIL ' + msg); } }

function save() {
  return {
    octopus: { name: '뽈뽈', born: '2026-11-01', days: ['2026-11-01', DAY], state: 'idle' },
    user: { shells: 9, seeds: 1, days: ['2026-11-01', DAY], earned: [], garden: [null, null, null], dyes: {}, story: { intro: '2026-11-01' } }
  };
}
async function open(browser) {
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
  var ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  var p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', function (e) { p.errs.push(e.message); });
  await p.addInitScript(function (s) { if (!localStorage.getItem('ppolppol_v2')) localStorage.setItem('ppolppol_v2', s); }, JSON.stringify(save()));
  await p.addInitScript({ content: 'window.__ppolTest = { today: "2026-12-14", hour: 12 }; window.__ppolLook = { hour: 12, key: 0.6, fill: 0.9 };' });   /* 낮 (사진은 낮에 — 장면의 시각은 __ppolLook 이 본다) */
  await p.goto(URL + '?intro=0&gather=fast');
  await p.waitForFunction(function () { return document.documentElement.classList.contains('booted'); });
  await p.waitForFunction(function () { return window.APP && APP.gather; }, null, { timeout: 15000 });
  await p.waitForTimeout(600);
  return p;
}
function quiet(p) {
  return p.waitForFunction(function () { return !document.getElementById('toast').classList.contains('show'); }, null, { timeout: 8000 }).catch(function () {});
}

(async function () {
  var browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    var p = await open(browser);
    ok(p.errs.length === 0, '쪽 오류 없음 (' + p.errs.slice(0, 2).join(' / ') + ')');
    ok(await p.evaluate(function () { return !!window.GATHERING && GATHERING.KIND.length >= 15; }), 'GATHERING · 것 열다섯 가지 이상');
    ok(await p.evaluate(function () { return APP.gather.view.fish.left === 3 && APP.gather.view.fruit.left === 2; }), '오늘 횟수 (낚시 3 · 열매 2)');

    /* 마을 세 자리 — 늘 있는 것 · 걸어가서 누를 수 있는 자리 */
    var spots = await p.evaluate(function () {
      return ['gatherFish', 'gatherBug', 'gatherFruit'].map(function (k) { var s = VILLAGE.spot(k); return s ? { k: k, btn: s.btn, label: s.label, stand: s.stand } : null; });
    });
    ok(spots.every(function (s) { return !!s; }), '마을 표에 채집 자리 셋');
    ok(await p.evaluate(function () { return document.querySelectorAll('#gather-sheet, #gather-body, #gather-close').length === 3; }), '채집 창 (#gather-sheet · #gather-body · #gather-close)');

    /* 살림 시트의 채집 칸 (기본 부드러운 동화 UI: 가방 팝아웃 → 살림 · 씨앗) */
    await p.click('#btn-bag');
    await p.waitForSelector('#knapsack-pop.open');
    await p.click('.knap-item[data-knap="bag"]');
    await p.waitForSelector('#bag-sheet[open]');
    var bag = await p.evaluate(function () {
      var n = document.getElementById('bag-gather-n'), o = document.getElementById('gather-open'), c = document.getElementById('codex-open');
      return { n: n ? n.textContent : '', open: !!o, txt: o ? o.textContent : '', codex: c ? c.textContent : '' };
    });
    ok(bag.open && bag.txt === '채집', '살림 시트에 [채집]');
    ok(/낚시 3번/.test(bag.n) && /곤충 채집 3번/.test(bag.n) && /열매 따기 2번/.test(bag.n), '살림 시트에 오늘 남은 횟수 (' + bag.n + ')');
    ok(bag.codex === '도감 보기', '살림 시트에 [도감 보기]');
    await p.evaluate(function () { var h = document.getElementById('bag-gather-h'); if (h) h.scrollIntoView({ block: 'start' }); });
    await quiet(p); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, 'gather-bag.png') });

    /* 채집 창 — 낚시 */
    await p.evaluate(function () { document.getElementById('gather-open').click(); });
    await p.waitForSelector('#gather-sheet[open]');
    ok(!(await p.evaluate(function () { return document.getElementById('bag-sheet').open; })), '살림 시트는 닫힌다 (창을 겹치지 않게)');
    var main = await p.evaluate(function () {
      var t = document.querySelectorAll('.gather-tab'), g = document.getElementById('gather-go');
      return { tabs: t.length, labels: Array.prototype.map.call(t, function (x) { return x.textContent; }).join(','), go: g ? g.textContent : '', dis: g ? g.disabled : true };
    });
    ok(main.tabs === 3 && main.labels === '낚시,곤충 채집,열매 따기', '놀이 셋 칩');
    ok(main.go === '던지기' && main.dis === false, '[던지기] (낚시) 가 눌린다');
    var box = await p.evaluate(function () { var r = document.getElementById('gather-sheet').getBoundingClientRect(); return { l: r.left, r: r.right, b: r.bottom, w: innerWidth, h: innerHeight }; });
    ok(box.l >= -0.5 && box.r <= box.w + 0.5 && box.b <= box.h + 0.5, '채집 창이 화면 안 (390×844)');
    await p.screenshot({ path: path.join(OUT, 'gather-main.png') });

    /* 던지기 → 입질 → 잡기 (이 판은 창을 길게 잡아 두고 그림을 찍는다 — 시험 훅) */
    await p.evaluate(function () { APP.gatherHold(20000); });
    await p.click('#gather-go');
    await p.waitForSelector('#gather-say', { timeout: 4000 });
    var waitTxt = await p.evaluate(function () { return document.getElementById('gather-say').textContent; });
    ok(/물결을 본다|입질이 왔어/.test(waitTxt), '기다리는 줄 (물결을 본다 → 입질)');
    await p.waitForSelector('#gather-tap', { timeout: 4000 });
    await p.screenshot({ path: path.join(OUT, 'gather-bite.png') });
    var shells0 = await p.evaluate(function () { return JSON.parse(localStorage.getItem('ppolppol_v2')).user.shells; });
    await p.click('#gather-tap', { timeout: 10000 });
    await p.waitForSelector('#gather-say.on', { timeout: 4000 });
    var res = await p.evaluate(function () {
      var say = document.getElementById('gather-say').textContent, first = document.getElementById('gather-first');
      var g = JSON.parse(localStorage.getItem('ppolppol_v2')).user.gather;
      return { say: say, first: first ? first.textContent : '', left: g.try.fish, got: Object.keys(g.got).length };
    });
    ok(res.got === 1 && res.left === 1, '한 번 잡으면 잡은 것 하나 · 오늘 한 번 씀');
    ok(res.say.length >= 2, '결과에 잡은 것 이름 (' + res.say + ')');
    var shells1 = await p.evaluate(function () { return JSON.parse(localStorage.getItem('ppolppol_v2')).user.shells; });
    ok(shells1 === shells0 + 2, '처음 잡은 것에 조개 2 (' + shells0 + ' → ' + shells1 + ')');
    ok(/도감에 적었어/.test(res.first), '처음 잡은 것은 도감에 (한 줄)');
    await quiet(p); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, 'gather-result.png') });

    /* 놓치기 — 입질 창이 지나면 '놓쳤어' */
    await p.evaluate(function () { if (document.getElementById('gather-again')) document.getElementById('gather-again').click(); else { APP.gatherCast(); } });
    await p.waitForSelector('#gather-tap', { timeout: 4000 });
    await p.waitForFunction(function () { var s = document.getElementById('gather-say'); return s && /놓쳤어/.test(s.textContent); }, null, { timeout: 9000 });
    ok(await p.evaluate(function () { return /놓쳤어/.test(document.getElementById('gather-say').textContent); }), '놓치면 놓쳤어 (잡은 것으로 안 센다)');
    ok(await p.evaluate(function () { return APP.gather.res.miss === true && APP.gather.res.ok === false; }), '놓친 결과 (miss)');
    await quiet(p);
    await p.screenshot({ path: path.join(OUT, 'gather-miss.png') });

    /* 오늘 몫을 다 쓰면 [던지기] 가 꺼진다 */
    await p.evaluate(function () { APP.gatherTake; });
    var leftNow = await p.evaluate(function () { return APP.gather.view.fish.left; });
    ok(leftNow === 1, '놓친 것도 한 번으로 센다 (남은 1)');
    await p.evaluate(function () { document.getElementById('gather-stop').click(); });
    await p.evaluate(function () { APP.gatherCast(); });
    await p.waitForSelector('#gather-tap', { timeout: 4000 });
    await p.click('#gather-tap', { timeout: 10000 });
    await p.waitForSelector('#gather-say.on', { timeout: 4000 });
    await quiet(p);
    var last = await p.evaluate(function () { document.getElementById('gather-stop').click(); return { left: APP.gather.view.fish.left, go: (document.getElementById('gather-go') || {}).disabled }; });
    ok(last.left === 0 && last.go === true, '오늘 몫을 다 쓰면 [던지기] 가 꺼진다');

    /* 도감 */
    await p.click('#gather-codex');
    await p.waitForSelector('#gather-sum');
    var cdx = await p.evaluate(function () {
      return { sum: document.getElementById('gather-sum').textContent, rows: document.querySelectorAll('.gather-row').length, seen: document.querySelectorAll('.gather-row.seen').length,
        first: (document.querySelector('.gather-row.seen .gather-meta') || {}).textContent || '', fact: (document.querySelector('.gather-row.seen .gather-fact') || {}).textContent || '' };
    });
    ok(cdx.rows === (await p.evaluate(function () { return GATHERING.KIND.length; })), '도감은 모든 것 (' + cdx.rows + ')');
    ok(cdx.seen >= 1 && /마리/.test(cdx.first), '도감 줄 — 잡은 수 · 처음 본 날');
    ok(cdx.fact.length > 4, '도감 한 줄 (사실)');
    await quiet(p); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, 'gather-codex.png') });
    await p.evaluate(function () { document.getElementById('gather-close').click(); });

    /* 곤충 · 열매 — 칩으로 바꾸고 한 번씩만 확인 (같은 길) */
    var multi = await p.evaluate(function () {
      APP.gatherOpen('bug', 'main');
      var r1 = { act: APP.gather.act, left: APP.gather.view.bug.left };
      APP.gatherOpen('fruit', 'main');
      var r2 = { act: APP.gather.act, left: APP.gather.view.fruit.left };
      document.getElementById('gather-close').click();
      return { bug: r1, fruit: r2 };
    });
    ok(multi.bug.act === 'bug' && multi.bug.left === 3, '곤충 채집 창 (오늘 3번)');
    ok(multi.fruit.act === 'fruit' && multi.fruit.left === 2, '열매 따기 창 (오늘 2번)');

    /* 마을에서 걸어가 열기 — 열매나무 (광장) 앞에서 한 장 */
    var sceneOk = await p.evaluate(function () { return !!APP.goPlace; });
    if (sceneOk) {
      await p.evaluate(function () { document.getElementById('btn-yard').click(); });   /* 다락 → 마당 */
      await p.waitForFunction(function () { return document.getElementById('scene').getAttribute('aria-label') === '마당'; }, null, { timeout: 15000 });
      await p.waitForTimeout(600);
      await p.evaluate(function () { return APP.goPlace('village'); });
      await p.waitForTimeout(1500);
      var walked = await p.evaluate(function () { return APP.villageGo('gatherFruit'); });
      await p.waitForTimeout(500);
      var nearFruit = await p.evaluate(function () {
        var K = Math.SQRT1_2, a = APP.scene.player().at, sp = VILLAGE.spot('gatherFruit').stand;
        return Math.hypot((a[0] + a[2]) * K - sp[0], (a[0] - a[2]) * K - sp[1]);
      });
      ok(nearFruit <= 0.5, '열매나무 앞에 선다 (서는 자리에서 ' + nearFruit.toFixed(2) + ' m)');
      ok(!!walked, '열매나무 앞까지 걸어간다');
      await quiet(p); await p.waitForTimeout(400);
      await p.screenshot({ path: path.join(OUT, 'village-fruit-tree.png') });
      var vis = await p.evaluate(function () { var b = document.getElementById('btn-gather-fruit'); return b ? !b.hidden : false; });
      ok(vis, '열매나무 단추가 화면에 보인다');
      if (vis) {
        await p.evaluate(function () { document.getElementById('btn-gather-fruit').click(); });
        await p.waitForSelector('#gather-sheet[open]', { timeout: 6000 });
        ok(await p.evaluate(function () { return APP.gather.act === 'fruit'; }), '나무를 누르면 열매 따기 창');
        await p.evaluate(function () { document.getElementById('gather-close').click(); });
      }
      /* 부두 — 낚시 자리 그림 */
      await p.evaluate(function () { return APP.goPlace('beach'); });
      await p.waitForTimeout(1600);
      await p.evaluate(function () { return APP.villageGo('gatherFish'); });
      await quiet(p); await p.waitForTimeout(500);
      var nearFish = await p.evaluate(function () {
        var K = Math.SQRT1_2, a = APP.scene.player().at, sp = VILLAGE.spot('gatherFish').stand;
        return Math.hypot((a[0] + a[2]) * K - sp[0], (a[0] - a[2]) * K - sp[1]);
      });
      ok(nearFish <= 0.5, '부두 끝에 선다 (서는 자리에서 ' + nearFish.toFixed(2) + ' m)');
      await p.screenshot({ path: path.join(OUT, 'village-pier.png') });
      var vis2 = await p.evaluate(function () { var b = document.getElementById('btn-gather-fish'); return b ? !b.hidden : false; });
      ok(vis2, '낚시 단추가 화면에 보인다');
    }

    ok(p.errs.length === 0, '끝까지 쪽 오류 없음 (' + p.errs.slice(0, 2).join(' / ') + ')');
    await p.context().close();
  } catch (e) {
    fail++; console.log('  FAIL 예외: ' + (e && e.stack ? e.stack.split('\n')[0] : e));
  } finally {
    await browser.close();
  }
  console.log('test-gathering-live: ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
