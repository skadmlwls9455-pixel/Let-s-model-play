#!/usr/bin/env node
/* tools/test-walk-free-live.js - 문어가 산책하는 동안 캐릭터가 자유롭게 다니는가 (주인 11-24: "문어 산책 보낸 뒤에 방에만 있지 않고 캐릭터는 캐릭터대로 할 일 할 수 있도록").
 *
 *   NODE_PATH=$(npm root -g) node tools/test-walk-free-live.js [--shots <폴더>]
 *
 *   1 출발 의식 동안: 마당 문 단추가 보이고 goRoom('yard') 가 된다 → 마을 → 카페 방
 *   2 문어가 돌아옴 (캐릭터는 카페): 기록은 그 시각에 저장 (done) · 귀가 장면은 미룬다 (homeWaiting) · 알림 한 줄 · 큰 단추 '보러 갈래?' (읽는 이름도 그 말로 시작)
 *     · 장면 설명도 '돌아왔어' · 포스터는 아직 벽에 안 걸림 · 불러오기 (APP.importJSON) · 전체 초기화 (설정의 단추) 거절 글이 다락으로 가라고 말함 (위 알림 · 기록 그대로)
 *   3 집으로 (카페 → 마을 → 마당 → 다락): 그때 귀가 장면 (멀어지는 걸음 없이 귀가 길만) → 문어 집 · 큰 단추 원래대로 · 포스터 벽에
 *   4 놀이방에 있을 때 돌아옴: 구석 쪽지 · 큰 단추 ('보러 갈래?') 는 다락으로 데려가고 거기서 귀가 장면 전부 (데려오기로 줄이지 않는다 — 의식 훅의 skip 이 false)
 *   5 기다리는 중 새로 고침: 기록 그대로 · 문어는 집에서 연다
 *   6 다락에 그대로 있으면: 미루지 않는다 (예전과 같다)
 *   7 탭 둘: 기다리는 동안 다른 탭이 저장해도 여행은 그대로 · 낡은 사본의 늦은 저장 (60 초 안) 엔 여행을 다시 얹는다 · 다른 탭이 전체 초기화하면 새 기록에 옛 산책을 다시 넣지 않는다
 *     · 돌아온 지 오래된 (60 초 뒤) 여행이 빠진 기록 (옛 파일 불러오기) 에도 다시 넣지 않는다 · 산책이 도는 중에 다른 탭이 초기화해도 새 기록에 반영하지 않는다 (검토 11-24)
 *   8 산책 중 놀이방에서 혼자 먹기: 요리를 들고 가서 앉아 먹는 것이 끊기지 않는다 (검토 11-24)
 *   9 출발 의식 중 마당에 나갔다 바로 돌아오기: 그 뒤 산책은 다락에서 끝까지 · 9b (장면만, 때를 맞춰): 문간을 지나는 문어 위에 서지 않는다 (멀리 있으면 예전 자리)
 *   10 모델 산책 재생 (APP.importEvents) 을 마당에 있는 동안: 돌아온 시각에 저장 (한 번 · by mcp) · 미룸 · 다락에서 귀가 장면 · 두 번 적히지 않음
 *   11 (12-09 점검 C2) 카페에서 귀가 요약을 받고 바로 마을로: 구석 쪽지는 요약이 사라진 뒤 ('돌아왔어' 둘이 같이 뜨지 않음)
 *   12 (12-09 점검 C2) 다락에서 귀가 의식을 보다 놀이방으로: 쪽지가 떠 있는데 요약이 오면 쪽지는 요약 동안 걷혔다가 다시
 *   13 (12-09 점검 C2 검토) 12 처럼 쪽지가 걷힌 채 요약이 떠 있을 때 설정 창을 열면: 쪽지는 창 밑에 뜨지 않고 창을 닫을 때 다시
 *   위키 요청은 대역 (smoke 의 routeWiki 처럼) — 두뇌가 느린 망에 묶이지 않게
 */
'use strict';
var path = require('path'), fs = require('fs');
var chromium = require('playwright').chromium;
var ROOT = path.resolve(__dirname, '..');
var SHOTS = process.argv.indexOf('--shots') >= 0 ? process.argv[process.argv.indexOf('--shots') + 1] : null;
var URL0 = 'file://' + path.join(ROOT, 'index.html') + '?intro=0';
var WIKI_OK = { query: { pages: { '1': { pageid: 1, title: '모자', extract: '모자는 머리에 쓰는 물건이다. 햇빛과 추위를 막는다.', links: [{ ns: 0, title: '깃털' }, { ns: 0, title: '밀짚' }] } } } };
var passes = 0, failures = 0;
function ok(c, msg) { if (c) { passes++; console.log('  ok   ' + msg); } else { failures++; console.log('  FAIL ' + msg); } }
async function context(browser) {
  var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR' });
  await ctx.addInitScript(function () { window.__ppolTest = { today: '2026-11-24', forceKind: 'out' };   /* 데모 규칙이 '집에 있을래' 를 고르면 산책이 없다 — 시험은 늘 산책으로 */ window.__ppolAwakeMs = 0; window.__ppolLook = { hour: 14 }; });
  await ctx.route('https://ko.wikipedia.org/**', function (route) { return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(WIKI_OK) }); });
  return ctx;
}
async function page(ctx, bag, name) {
  var p = await ctx.newPage();
  p.on('pageerror', function (e) { bag.errors.push(e.message); });
  await p.goto(URL0);
  if (name) { await p.waitForSelector('#name-dialog[open]', { timeout: 40000 }); await p.fill('#name-in', name); await p.click('#name-form button[type=submit]'); await p.waitForSelector('#name-dialog[open]', { state: 'hidden' }); }
  else await p.waitForFunction(function () { return window.APP && APP.scene && document.documentElement.classList.contains('booted'); }, null, { timeout: 40000 });
  await p.waitForTimeout(2500);
  return p;
}
function until(p, fn, ms, arg) { return p.waitForFunction(fn, arg, { timeout: ms || 60000, polling: 200 }).then(function () { return true; }, function () { return false; }); }
function st(p) { return p.evaluate(function () { var s = APP.scene, t = APP.state.trips.slice(-1)[0] || {}, n = document.getElementById('back-note'), go = document.getElementById('btn-go'), pw = document.querySelector('[data-posters]'); return { cer: APP.ceremony, view: s.view(), room: APP.room, area: s.area ? s.area() : null, inRoom: s.inRoom ? s.inRoom() : null, trip: t.status, tripId: t.id, poster: !!t.poster && t.posterHung !== false, wait: APP.homeWaiting, away: go.classList.contains('away'), goTxt: go.textContent.trim(), goName: go.getAttribute('aria-label') || '', note: n && !n.hidden ? document.getElementById('back-note-txt').textContent : '', toast: document.getElementById('toast').classList.contains('show') ? document.getElementById('toast').textContent : '', posters: pw ? +pw.dataset.posters : -1, desc: (document.getElementById('scene-desc') || {}).textContent || '', yardBtn: !document.getElementById('btn-yard').hidden }; }); }
async function shot(p, n) { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(SHOTS, n + '.png') }); }
async function goVillage(p) {
  for (var i = 0; i < 12 && await p.evaluate(function () { return APP.scene.area() !== 'village'; }); i++) { await p.evaluate(function () { if (APP.room !== 'yard') APP.goRoom('yard'); else APP.goPlace('village'); }); await p.waitForTimeout(2500); }
}
async function invite(p) {   /* 큰 단추로 새 산책을 시작 → 출발 의식까지 (쉬는 문어는 같은 톡에 깨우고 출발한다 · 누름이 먹지 않은 때만 다시 누른다). 한 번 시작된 차례는 다시 누르지 않는다 (누르면 데려오기가 된다) */
  for (var i = 0; i < 4; i++) {
    await until(p, function () { return !APP.goResting && !document.querySelector('dialog[open]'); }, 60000); await p.waitForTimeout(700);
    var n = await p.evaluate(function () { return APP.state.trips.length; });
    await p.click('#btn-go');
    if (await until(p, function (k) { return APP.state.trips.length > k; }, 5000, n)) return until(p, function () { return APP.ceremony === 'depart'; }, 30000);
  }
  return false;
}
function bothSpy(p) {   /* 12-09 (점검 C2): 0.05 초마다 — '돌아왔어' 알림과 구석 쪽지가 같이 떠 있는 때를 센다 */
  return p.evaluate(function () {
    var B = window.__both = { both: 0, toast: 0, note: 0, at: [] };
    setInterval(function () {
      var t = document.getElementById('toast'), n = document.getElementById('back-note'), ts = t.classList.contains('show') && /돌아왔어/.test(t.textContent), ns = !!n && !n.hidden;
      if (ts) B.toast++; if (ns) B.note++;
      if (ts && ns) { B.both++; if (B.at.length < 3) B.at.push(t.textContent.trim().slice(0, 30)); }
    }, 50);
  });
}
function noteUp() { var n = document.getElementById('back-note'); return !!n && !n.hidden && !!document.getElementById('back-note-txt').textContent; }
function cerSpy(p) { return p.evaluate(function () { window.__cers = []; window.__rets = window.__rets || []; if (!window.AUDIO || window.__spyOn) return; window.__spyOn = 1; var on0 = AUDIO.on; AUDIO.on = function (n, d) { if (n === 'ceremony' && d) window.__cers.push({ kind: d.kind, skip: !!d.skip }); if (n === 'row' && d && d.ev && d.ev.type === 'return') window.__rets.push({ later: !!d.later }); return on0.apply(this, arguments); }; }); }   /* 소리 훅을 엿본다: 의식 (kind · skip) 과 귀가 행 (later = 귀가 소리를 미룬 장면으로 넘김) */
async function main() {
  var browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  var bag = { errors: [] }, ctx = await context(browser), p = await page(ctx, bag, '뚜루'), r;

  console.log('== 1. 출발 의식 동안 마당으로 · 마을 · 카페');
  await p.evaluate(function () { window.__back = null; var t = document.getElementById('toast'); new MutationObserver(function () { if (!window.__back && t.classList.contains('show') && !t.classList.contains('row') && /돌아왔어/.test(t.textContent)) window.__back = { top: t.classList.contains('top'), txt: t.textContent }; }).observe(t, { attributes: true, attributeFilter: ['class'] }); });   /* '돌아왔어' 알림이 뜨는 순간을 적어 둔다 (2.5 초 창에 기대지 않게) */
  var wall0 = (await st(p)).posters;
  ok(wall0 >= 0, '벽 포스터 수를 읽는다 (' + wall0 + ')');
  await p.click('#btn-go');
  ok(await until(p, function () { return APP.ceremony === 'depart'; }, 30000), '산책 갈래 → 출발 의식');
  r = await st(p);
  ok(r.yardBtn, '출발 의식 동안 마당 문 단추가 보인다');
  await shot(p, 'after-1-depart');
  var g = await p.evaluate(function () { return APP.goRoom('yard'); });
  ok(g && g.ok === true, '출발 의식 동안 goRoom(\'yard\') 가 된다 (' + JSON.stringify(g) + ')');
  r = await st(p);
  ok(r.view === 'yard', '마당에 나왔다');
  await goVillage(p);
  ok((await st(p)).area === 'village', '마을로 갔다');
  var gi = await p.evaluate(function () { return typeof APP.goInside === 'function' ? APP.goInside('cafe') : null; });
  ok(gi === null || await until(p, function () { return APP.scene.inRoom() === 'cafe'; }, 40000), '카페 방에 들어갔다');

  console.log('== 2. 문어가 돌아옴 (캐릭터는 밖)');
  ok(await until(p, function () { var t = APP.state.trips.slice(-1)[0]; return t && t.status === 'done'; }, 150000), '여행이 돌아온 시각에 끝남 (done)');
  ok(await until(p, function () { return APP.homeWaiting === true; }, 10000), '귀가 장면은 미룬다 (homeWaiting)');
  var disk = await p.evaluate(function () { var s = JSON.parse(localStorage.getItem('ppolppol_v2') || 'null'), t = s && s.trips[s.trips.length - 1]; return t ? { status: t.status, ended: typeof t.endedAt === 'number', lantern: s.room.lantern } : null; });
  ok(disk && disk.status === 'done' && disk.ended && disk.lantern >= 1, '…저장소에도 그 시각에 적힘 (장면을 미루는 동안 · ' + JSON.stringify(disk) + ')');
  await p.waitForTimeout(300);
  r = await st(p);
  var bk = await p.evaluate(function () { return window.__back; });
  ok(bk && /돌아왔어/.test(bk.txt) && bk.top === true, '한 줄 (카페 안이라 위 알림): ' + JSON.stringify(bk));
  ok(r.inRoom === 'cafe' && r.cer !== 'return', '캐릭터는 카페에 그대로 · 귀가 의식은 아직');
  ok(r.goTxt === '보러 갈래?' && r.goName.indexOf('보러 갈래?') === 0, '큰 단추: "보러 갈래?" · 읽는 이름도 그 말로 시작 ("' + r.goName + '")');
  ok(/돌아왔어/.test(r.desc) && !/산책 나갔어/.test(r.desc), '장면 설명도 돌아왔다고 ("' + r.desc + '")');
  ok(r.posters === wall0, '포스터는 아직 벽에 안 걸림 (' + r.posters + ')');
  await shot(p, 'after-2-cafe-note');   /* 거절 글을 띄우기 전에 ('돌아왔어' 한 줄이 떠 있는 동안) */
  var rf = await p.evaluate(function () { var t = document.getElementById('toast'); return { imp: APP.importJSON('{}') === false ? t.textContent : '', top: t.classList.contains('top') }; });
  ok(/돌아왔어/.test(rf.imp) && /다락/.test(rf.imp) && !/다녀오는 중/.test(rf.imp) && rf.top, '불러오기 거절 글이 다락으로 가라고 말함 · 위 알림 ("' + rf.imp + '")');
  await p.click('#btn-settings'); await p.waitForSelector('#settings-sheet[open]', { timeout: 10000 }); await p.waitForTimeout(700);
  var rs = await p.evaluate(function () { var n = APP.state.trips.length, b = document.getElementById('set-reset'), t = document.getElementById('toast'); b.click(); b.click(); return { txt: t.textContent, top: t.classList.contains('top'), n0: n, n1: APP.state.trips.length, name: APP.state.octopus.name, wait: APP.homeWaiting, named: !!document.querySelector('#name-dialog[open]') }; });   /* 전체 초기화 (두 번 눌러야 지운다) */
  ok(/돌아왔어/.test(rs.txt) && /지워 줘/.test(rs.txt) && rs.top && rs.n1 === rs.n0 && rs.name === '뚜루' && rs.wait === true && !rs.named, '전체 초기화도 기다리는 동안엔 거절 · 기록 그대로 (' + JSON.stringify(rs) + ')');
  await p.keyboard.press('Escape'); await p.waitForSelector('#settings-sheet[open]', { state: 'hidden', timeout: 10000 }).catch(function () {}); await p.waitForTimeout(400);
  await p.waitForTimeout(3000);
  r = await st(p);
  ok(r.wait && r.inRoom === 'cafe', '3초 뒤에도 기다린다 (캐릭터를 다락으로 끌고 가지 않는다)');

  console.log('== 3. 집으로 → 그때 귀가 장면');
  await cerSpy(p);
  await p.evaluate(function () { return APP.goOutside(); }); await until(p, function () { return !APP.scene.inRoom(); }, 30000);
  r = await st(p); ok(r.wait, '카페를 나와 마을: 아직 기다린다');
  await p.evaluate(function () { return APP.goPlace('home'); }); await p.waitForTimeout(2500);
  r = await st(p); ok(r.wait && /돌아왔어/.test(r.note), '마당: 아직 기다리고 · 구석 쪽지가 다시 ("' + r.note + '")');
  await p.evaluate(function () { return APP.goRoom('attic'); });
  ok(await until(p, function () { return !APP.room; }, 40000), '다락 (이야기 장소) 으로 들어왔다');
  ok(await until(p, function () { return APP.homeWaiting === false; }, 5000), '기다림이 풀렸다');
  ok(await until(p, function () { return APP.ceremony === 'return'; }, 10000), '귀가 장면이 지금 나온다');
  await shot(p, 'after-3-home-scene');
  ok(await until(p, function () { return !document.getElementById('btn-go').classList.contains('away') && !APP.ceremony; }, 90000), '문어가 집에 들어왔다 · 큰 단추 원래대로');
  var c3 = await p.evaluate(function () { return window.__cers; });
  ok(c3.length && c3.every(function (c) { return c.kind === 'return' && !c.skip; }), '다락에서 본 장면은 귀가 길만 (멀어지는 걸음 없음 · 줄이지 않음): ' + JSON.stringify(c3));
  r = await st(p);
  ok(r.view === 'attic', '다락에 있다');
  ok(await until(p, function (w) { var e = document.querySelector('[data-posters]'), t = APP.state.trips.slice(-1)[0]; return !!e && +e.dataset.posters === w + (t && t.poster && t.posterHung !== false ? 1 : 0); }, 8000, wall0), '포스터가 이제 벽에 (' + (await st(p)).posters + ')');
  ok(bag.errors.length === 0, '페이지 오류 없음' + (bag.errors.length ? ': ' + bag.errors.join(' | ') : ''));
  await shot(p, 'after-4-home');

  console.log('== 4. 놀이방에서 기다리다 큰 단추로 데려오기');
  await cerSpy(p);
  ok(await invite(p), '다음 산책 출발');
  g = await p.evaluate(function () { return APP.goRoom('play'); });
  ok(g && g.ok, '출발 의식 동안 놀이방으로');
  ok(await until(p, function () { return APP.homeWaiting === true; }, 150000), '돌아옴: 놀이방이라 미룬다');
  await until(p, function () { return !!document.getElementById('back-note-txt').textContent; }, 3000);
  r = await st(p);
  ok(/돌아왔어/.test(r.note), '구석 쪽지: "' + r.note + '"');
  ok(/^놀이방/.test(r.desc) && /돌아왔어/.test(r.desc) && !/산책 나갔어/.test(r.desc), '놀이방 장면 설명도 돌아왔다고 ("' + r.desc + '")');
  var later4 = await p.evaluate(function () { return (window.__rets || []).slice(-1)[0] || null; });
  ok(later4 && later4.later === true, '귀가 소리는 미룬 장면으로 넘김 (귀가 행 훅 later · ' + JSON.stringify(later4) + ')');
  await shot(p, 'after-5-play-note');
  await cerSpy(p);
  await p.click('#btn-go');
  ok(await until(p, function () { return !APP.room && !APP.homeWaiting; }, 30000), '큰 단추 "보러 갈래?": 다락으로 데려간다');
  ok(await until(p, function () { return APP.ceremony === 'return'; }, 10000), '…거기서 귀가 장면');
  ok(await p.evaluate(function () { return document.getElementById('btn-go').textContent.trim(); }) === '다녀오는 중…', '…장면 동안 큰 단추는 "다녀오는 중…"');
  ok(await until(p, function () { return !document.getElementById('btn-go').classList.contains('away') && !APP.ceremony; }, 90000), '…문어가 집에 들어왔다');
  var c4 = await p.evaluate(function () { return window.__cers; });
  ok(c4.length && c4.every(function (c) { return !c.skip; }) && c4.some(function (c) { return c.kind === 'return'; }), '…줄이지 않은 귀가 (의식 훅 skip 모두 false): ' + JSON.stringify(c4));

  console.log('== 5. 기다리는 중 새로 고침');
  await p.evaluate(function () { return APP.goRoom('attic'); }); await until(p, function () { return !APP.room; }, 30000);
  ok(await invite(p), '다음 산책 출발');
  var g5 = await p.evaluate(function () { return APP.goRoom('yard'); });
  ok(g5 && g5.ok && await until(p, function () { return APP.room === 'yard'; }, 20000), '출발 의식 동안 마당으로');
  ok(await until(p, function () { return APP.homeWaiting === true; }, 150000), '마당에서 기다림');
  r = await st(p);
  ok(/^마당/.test(r.desc) && /돌아왔어/.test(r.desc) && !/산책 나갔어/.test(r.desc), '마당 장면 설명도 돌아왔다고 ("' + r.desc + '")');
  var id = (await st(p)).tripId, n0 = await p.evaluate(function () { return APP.state.trips.length; });
  await p.reload(); await p.waitForTimeout(3000);
  r = await p.evaluate(function (tid) { var t = APP.state.trips.filter(function (x) { return x.id === tid; })[0]; return { n: APP.state.trips.length, status: t && t.status, away: document.getElementById('btn-go').classList.contains('away'), wait: APP.homeWaiting }; }, id);
  ok(r.n === n0 && r.status === 'done' && !r.away && !r.wait, '새로 고침: 그 여행 기록 그대로 (done) · 문어는 집 · 기다림 없음 (' + JSON.stringify(r) + ')');

  console.log('== 6. 다락에 그대로 있으면 미루지 않는다');
  await p.evaluate(function () { window.__w = false; setInterval(function () { if (APP.homeWaiting) window.__w = true; }, 100); });
  await cerSpy(p);
  ok(await invite(p), '다음 산책 출발');
  ok(await until(p, function () { var t = APP.state.trips.slice(-1)[0]; return t && t.status === 'done' && !document.getElementById('btn-go').classList.contains('away') && !APP.ceremony; }, 150000), '다락에서 끝까지 지켜봄');
  ok(!(await p.evaluate(function () { return window.__w; })), '한 번도 미루지 않았다');
  var later6 = await p.evaluate(function () { return (window.__rets || []).slice(-1)[0] || null; });
  ok(later6 && later6.later === false, '미루지 않으면 귀가 소리도 그때 (귀가 행 훅 later 아님 · ' + JSON.stringify(later6) + ')');
  ok(bag.errors.length === 0, '페이지 오류 없음' + (bag.errors.length ? ': ' + bag.errors.join(' | ') : ''));
  await ctx.close();

  console.log('== 7. 탭 둘 (같은 기록)');
  var KEY = 'ppolppol_v2';
  function stale(pg, raw) { return pg.evaluate(function (a) { var s = JSON.parse(a.raw); s.settings.lastSeen = Date.now(); localStorage.setItem(a.k, JSON.stringify(s)); }, { raw: raw, k: KEY }); }   /* 그 여행이 생기기 전의 기록을 다른 탭이 쓴다 (낡은 사본의 늦은 저장) */
  function stored(pg, tid) { return pg.evaluate(function (a) { var s = JSON.parse(localStorage.getItem(a.k) || 'null'), t = s && s.trips.filter(function (x) { return x.id === a.tid; })[0]; return s ? { n: s.trips.length, status: t ? t.status : null, lantern: s.room.lantern, posters: s.room.posterOrder.length, invites: s.octopus.invites, wait: APP.homeWaiting, away: document.getElementById('btn-go').classList.contains('away'), mem: APP.state.trips.some(function (x) { return x.id === a.tid; }) } : null; }, { k: KEY, tid: tid }); }
  var bag7 = { errors: [] }, ctx7 = await context(browser), a = await page(ctx7, bag7, '뚜루');
  var rec0 = await a.evaluate(function (k) { return localStorage.getItem(k); }, KEY);
  ok(await invite(a), '탭 A: 산책 출발');
  ok((await a.evaluate(function () { return APP.goRoom('yard'); })).ok, '탭 A: 마당으로');
  ok(await until(a, function () { return APP.homeWaiting === true; }, 150000), '탭 A: 귀가 장면을 기다린다');
  var tA = (await st(a)).tripId;
  var b = await page(ctx7, bag7, null);
  /* 같은 문어의 다른 탭이 저장 (설정 한 칸) → 기다리는 여행은 기록에 그대로 */
  await b.click('#btn-settings'); await b.waitForSelector('#settings-sheet[open]', { timeout: 10000 }); await b.waitForTimeout(700);
  await a.evaluate(function (tid) { APP.state.trips.forEach(function (x) { if (x.id === tid) x.endedAt -= 120000; }); }, tA);   /* 돌아온 지 2분 지난 것으로 — 그쪽 기록에도 있는 여행은 60 초가 지나도 기다림을 끊지 않는다 */
  await b.evaluate(function () { document.getElementById('set-thumbs').click(); });   /* 설정 한 칸 = 같은 문어의 저장 */
  await a.waitForTimeout(1200);
  var keep = await a.evaluate(function (tid) { var s = JSON.parse(localStorage.getItem('ppolppol_v2') || 'null'), t = s && s.trips.filter(function (x) { return x.id === tid; })[0]; return { status: t && t.status, wait: APP.homeWaiting, thumbs: APP.state.settings.thumbs }; }, tA);
  ok(keep.status === 'done' && keep.wait === true && keep.thumbs === false, '같은 문어 탭 B 가 저장해도 (돌아온 지 오래여도): 그 기록을 받아들이고 · 여행은 그대로 (done) · A 는 계속 기다림 (' + JSON.stringify(keep) + ')');
  /* 낡은 사본의 늦은 저장 (그 여행이 없는 기록) 이 돌아온 지 60 초 안에 오면: 기다리던 탭이 여행을 다시 얹는다 (잃지 않는다 · 두 번 세지 않는다) */
  var was = await stored(a, tA);
  await a.evaluate(function (tid) { APP.state.trips.forEach(function (x) { if (x.id === tid) x.endedAt = Date.now(); }); }, tA);   /* 느린 기계에서도 '돌아온 지 60 초 안' 이게 (탭 B 가 뜨는 데 걸린 시간을 빼 준다) */
  await stale(b, rec0); await a.waitForTimeout(1500);
  var back = await stored(a, tA);
  ok(back.status === 'done' && back.wait === true && back.n === was.n && back.invites === was.invites && back.lantern === was.lantern && back.posters === was.posters, '낡은 사본이 덮어써도 (60 초 안): 여행을 다시 얹음 · 수는 그대로 (' + JSON.stringify(back) + ')');
  /* 다른 탭이 전체 초기화 (다른 문어) → 새 기록에 옛 산책이 들어가지 않는다 */
  await b.evaluate(function () { var r = document.getElementById('set-reset'); r.click(); r.click(); });   /* 전체 초기화 (두 번 눌러야 지운다) */
  await b.waitForTimeout(500);
  ok(await until(a, function () { return APP.homeWaiting === false && !document.getElementById('btn-go').classList.contains('away'); }, 30000), '탭 A: 기다림이 끝나고 큰 단추 원래대로 (남은 장면은 빨리 감음)');
  await a.waitForTimeout(1500);
  var rec = await a.evaluate(function (tid) { var s = JSON.parse(localStorage.getItem('ppolppol_v2') || 'null'); return s ? { n: s.trips.length, has: s.trips.some(function (x) { return x.id === tid; }), lantern: s.room.lantern, posters: s.room.posterOrder.length, name: s.octopus.name || '', aTrips: APP.state.trips.length } : null; }, tA);
  ok(rec && !rec.has && rec.n === 0 && rec.lantern === 0 && rec.posters === 0 && rec.aTrips === 0, '초기화한 기록에 옛 산책 · 등불 · 포스터가 다시 들어가지 않음 (' + JSON.stringify(rec) + ')');
  ok(bag7.errors.length === 0, '페이지 오류 없음' + (bag7.errors.length ? ': ' + bag7.errors.join(' | ') : ''));
  await ctx7.close();

  console.log('== 7b. 탭 둘: 돌아온 지 오래된 여행이 빠진 기록 (다른 탭이 옛 파일을 불러옴)');
  var bag7b = { errors: [] }, ctx7b = await context(browser), a2 = await page(ctx7b, bag7b, '뚜루');
  var rec1 = await a2.evaluate(function (k) { return localStorage.getItem(k); }, KEY), base1 = JSON.parse(rec1);
  ok(await invite(a2), '탭 A: 산책 출발');
  ok((await a2.evaluate(function () { return APP.goRoom('yard'); })).ok, '탭 A: 마당으로');
  ok(await until(a2, function () { return APP.homeWaiting === true; }, 150000), '탭 A: 귀가 장면을 기다린다');
  var tA2 = (await st(a2)).tripId;
  await a2.evaluate(function (tid) { APP.state.trips.forEach(function (x) { if (x.id === tid) x.endedAt -= 120000; }); }, tA2);   /* 돌아온 지 2분 지난 것으로 (기다림은 몇 시간일 수도 있다) */
  var b2 = await page(ctx7b, bag7b, null);
  ok(await b2.evaluate(function (raw) { return APP.importJSON(raw); }, rec1) === true, '탭 B: 그 여행이 없는 옛 파일을 불러옴 (설정의 불러오기와 같은 길)');
  ok(await until(a2, function () { return APP.homeWaiting === false && !document.getElementById('btn-go').classList.contains('away'); }, 30000), '탭 A: 기다림이 끝나고 큰 단추 원래대로');
  await a2.waitForTimeout(1500);
  var old = await stored(a2, tA2);
  ok(old && old.status === null && !old.mem && old.n === base1.trips.length && old.lantern === base1.room.lantern && old.posters === base1.room.posterOrder.length && old.invites === base1.octopus.invites, '일부러 바꾼 기록 (60 초 뒤): 옛 산책을 다시 얹지 않음 (' + JSON.stringify(old) + ')');
  ok(bag7b.errors.length === 0, '페이지 오류 없음' + (bag7b.errors.length ? ': ' + bag7b.errors.join(' | ') : ''));
  await ctx7b.close();

  console.log('== 7c. 탭 둘: 산책이 아직 도는 중에 다른 탭이 전체 초기화');
  var bag7c = { errors: [] }, ctx7c = await context(browser), a3 = await page(ctx7c, bag7c, '뚜루'), b3 = await page(ctx7c, bag7c, null);   /* 탭 B 는 산책 전에 열어 둔다 (도는 중에 새로 열면 그 탭이 바로 데려온다 — 다른 길) */
  await b3.click('#btn-settings'); await b3.waitForSelector('#settings-sheet[open]', { timeout: 10000 }); await b3.waitForTimeout(700);
  ok(await invite(a3), '탭 A: 산책 출발');
  ok((await a3.evaluate(function () { return APP.goRoom('yard'); })).ok, '탭 A: 마당으로');
  var run3 = await a3.evaluate(function () { var t = APP.state.trips.slice(-1)[0]; return { id: t.id, status: t.status }; });
  ok(run3.status === 'running', '아직 도는 중 (' + run3.status + ')');
  await b3.evaluate(function () { var r = document.getElementById('set-reset'); r.click(); r.click(); });
  ok(await until(a3, function () { return !document.getElementById('btn-go').classList.contains('away') && APP.homeWaiting === false; }, 60000), '탭 A: 남은 산책을 빨리 감고 큰 단추 원래대로');
  await a3.waitForTimeout(1500);
  var rec3 = await a3.evaluate(function (tid) { var s = JSON.parse(localStorage.getItem('ppolppol_v2') || 'null'); return s ? { n: s.trips.length, has: s.trips.some(function (x) { return x.id === tid; }), lantern: s.room.lantern, posters: s.room.posterOrder.length, invites: s.octopus.invites, state: s.octopus.state, notes: (s.curiosityNotes || []).length, aTrips: APP.state.trips.length } : null; }, run3.id);
  ok(rec3 && !rec3.has && rec3.n === 0 && rec3.lantern === 0 && rec3.posters === 0 && rec3.invites === 0 && rec3.notes === 0 && rec3.state !== 'sleep' && rec3.aTrips === 0, '새 기록에 옛 산책이 반영되지 않음 (여행 · 등불 · 포스터 · 초대 수 · 메모 · 잠 상태 — ' + JSON.stringify(rec3) + ')');
  ok(bag7c.errors.length === 0, '페이지 오류 없음' + (bag7c.errors.length ? ': ' + bag7c.errors.join(' | ') : ''));
  await ctx7c.close();

  console.log('== 8. 산책 중 놀이방에서 혼자 먹기');
  var bag8 = { errors: [] }, ctx8 = await context(browser), m = await page(ctx8, bag8, '뚜루');
  ok(await invite(m), '산책 출발');
  ok((await m.evaluate(function () { return APP.goRoom('play'); })).ok && await until(m, function () { return APP.room === 'play' && !document.getElementById('btn-table').hidden; }, 20000), '출발 의식 동안 놀이방으로');
  await m.evaluate(function () { APP.cookMsgTest({ ppolCook: 'result', v: 1, id: 'ck_walk1', recipe: 'gyeran', seed: 5, look: { band: 1 }, day: '2026-11-24' }); });
  ok(await until(m, function () { return !!(APP.state.user.table && APP.state.user.table.id === 'ck_walk1'); }, 5000), '요리가 기록 · 식탁에');
  var sv = await m.evaluate(function () { var r = APP.cookServe('table'); return { r: r, stage: APP.meal && APP.meal.stage, carry: APP.scene.tableInfo().carry }; });
  ok(sv.r === true && sv.stage === 'serving', '산책 중에도 요리를 들고 간다 (들고 가는 연출이 시작됨 · ' + JSON.stringify(sv) + ')');
  ok(sv.carry === 'walk' || await until(m, function () { return APP.scene.tableInfo().carry === 'walk'; }, 5000), '…든 채 걷는다 (장면이 들고 가기를 받았다)');
  ok(await until(m, function () { return !APP.mealBusy(); }, 30000), '…내려놓음');
  await m.evaluate(function () { APP.mealTableTap(document.getElementById('btn-table')); });
  ok(await until(m, function () { return APP.scene.tableInfo && APP.scene.tableInfo().me === 'seated'; }, 10000), '식탁에 앉음');
  await m.evaluate(function () {
    window.__close = false; window.__cover = [];
    setInterval(function () {
      var c = document.getElementById('meal-close'); if (!c || c.hidden) return; window.__close = true;
      var r = c.getBoundingClientRect(); if (!(r.height > 0)) return;
      [document.getElementById('toast'), document.getElementById('back-note')].forEach(function (e) { if (!e || e.hidden || (e.id === 'toast' && !e.classList.contains('show'))) return; var q = e.getBoundingClientRect(); if (q.height > 0 && q.right > r.left && q.left < r.right && q.bottom > r.top && q.top < r.bottom) window.__cover.push(e.id + ' ' + Math.round(q.top) + '-' + Math.round(q.bottom)); });
    }, 100);
    APP.mealTableTap(document.getElementById('btn-table'));
  });
  await m.waitForTimeout(1500);
  var mid = await m.evaluate(function () { return { meal: APP.meal, busy: APP.state.trips.slice(-1)[0].status }; });
  ok(mid.meal && mid.meal.stage === 'eating', '1.5 초 뒤에도 먹는 중 (끊기지 않음 · ' + JSON.stringify(mid) + ')');
  ok(await until(m, function () { return !APP.meal; }, 60000), '…다 먹음');
  var ate = await m.evaluate(function () { var e = (APP.state.user.meals || []).filter(function (x) { return x.dish === 'ck_walk1'; })[0]; return { ate: e && e.ate ? e.ate : null, close: window.__close, cover: window.__cover.slice(0, 3) }; });
  ok(ate.ate && ate.close, '먹은 기록과 큰 그림 (' + JSON.stringify(ate.ate) + ')');
  ok(ate.cover.length === 0, '먹는 동안 산책 알림 · 쪽지가 큰 요리 그림을 가리지 않음 (' + (ate.cover.join(' | ') || '겹침 없음') + ')');
  ok(bag8.errors.length === 0, '페이지 오류 없음' + (bag8.errors.length ? ': ' + bag8.errors.join(' | ') : ''));
  await ctx8.close();

  console.log('== 9. 출발 의식 중 마당에 나갔다 바로 돌아오기');
  var bag9 = { errors: [] }, ctx9 = await context(browser), q = await page(ctx9, bag9, '뚜루');
  ok(await invite(q), '산책 출발');
  ok((await q.evaluate(function () { return APP.goRoom('yard'); })).ok && await q.waitForFunction(function () { return APP.room === 'yard'; }, null, { timeout: 20000, polling: 50 }).then(function () { return true; }, function () { return false; }), '마당으로');
  var g9 = await q.evaluate(function () { return APP.goRoom('attic'); });
  ok(g9 && g9.ok, '출발 의식 중에도 다락으로 돌아온다 (' + JSON.stringify(g9 && { ok: g9.ok, reason: g9.reason }) + ')');
  await q.waitForFunction(function () { return !APP.room; }, null, { timeout: 20000, polling: 50 }).catch(function () {});
  var m9 = await q.evaluate(function () { var m = APP.scene.motion(), a = m.player && m.player.at, o = m.gait.at; return { cer: m.ceremony, vis: m.octVisible, place: m.place, d: a && o ? +Math.hypot(a[0] - o[0], a[2] - o[2]).toFixed(2) : null, pl: a, oct: o }; });
  console.log('   문간 (참고 — 판정은 9b): ' + JSON.stringify({ cer: m9.cer, vis: m9.vis, place: m9.place, d: m9.d }));
  ok(await until(q, function () { var t = APP.state.trips.slice(-1)[0]; return t && t.status === 'done' && !document.getElementById('btn-go').classList.contains('away') && !APP.ceremony; }, 180000), '다락에서 끝까지 (산책 · 귀가)');
  ok(bag9.errors.length === 0, '페이지 오류 없음' + (bag9.errors.length ? ': ' + bag9.errors.join(' | ') : ''));
  await ctx9.close();

  console.log('== 9b. 문간을 지나는 문어와 같은 순간에 들어오기 (장면만 — 때를 맞춰서)');
  /* 마당에서 다락으로 들어오는 프레임의 내 캐릭터 자리를 장면에서 바로 읽는다 (프레임마다). near = 출발 의식의 문어가 마당 문간 0.85 m 안에 왔을 때 들어온다 */
  function enterProbe(pg, near) {
    return pg.evaluate(function (near) {
      return new Promise(function (res) {
        var A = [1.9, -1.95], t0 = performance.now(), fired = false, out = { fired: false };
        if (near) APP.scene.departCeremony(function () {});
        (function tick() {
          var m = APP.scene.motion(), o = m.gait.at, d = Math.hypot(o[0] - A[0], o[2] - A[1]);
          if (!fired && (!near || (m.octVisible && d < 0.85))) { fired = true; out.fired = true; out.fireD = +d.toFixed(2); APP.goRoom('attic'); }
          if (fired && !m.room) { var pl = m.player.at; out.vis = m.octVisible; out.pl = [+pl[0].toFixed(2), +pl[2].toFixed(2)]; out.oct = [+o[0].toFixed(2), +o[2].toFixed(2)]; out.dist = +Math.hypot(o[0] - pl[0], o[2] - pl[2]).toFixed(2); return res(out); }
          if (performance.now() - t0 > 20000) return res(out);
          requestAnimationFrame(tick);
        })();
      });
    }, near);
  }
  function toYard(pg) { return pg.evaluate(function () { return APP.goRoom('yard'); }).then(function () { return pg.waitForFunction(function () { return APP.room === 'yard'; }, null, { timeout: 20000, polling: 50 }); }).then(function () { return pg.waitForTimeout(800); }).then(function () { return true; }, function () { return false; }); }
  var bag9b = { errors: [] }, ctx9b = await context(browser), z = await page(ctx9b, bag9b, '뚜루');
  ok(await toYard(z), '마당으로');
  var e0 = await enterProbe(z, false);
  ok(e0.pl && Math.hypot(e0.pl[0] - 1.9, e0.pl[1] + 1.95) < 0.1, '문어가 멀리 있으면: 문 앞 자리에 들어선다 (예전 그대로 · ' + JSON.stringify(e0) + ')');
  await z.waitForFunction(function () { return !APP.room; }, null, { timeout: 20000, polling: 50 }).catch(function () {}); await z.waitForTimeout(1500);
  ok(await toYard(z), '다시 마당으로');
  var e1 = await enterProbe(z, true);
  ok(e1.fired && e1.vis === true, '문어가 문간 0.85 m 안을 지나는 때에 들어옴 (' + JSON.stringify(e1) + ')');
  ok(e1.pl && Math.hypot(e1.pl[0] - 0.95, e1.pl[1] + 0.55) < 0.1 && e1.dist >= 0.6, '…문어 위가 아니라 한 걸음 비킨 자리 (사이 ' + e1.dist + ' m)');
  ok(bag9b.errors.length === 0, '페이지 오류 없음' + (bag9b.errors.length ? ': ' + bag9b.errors.join(' | ') : ''));
  await ctx9b.close();

  console.log('== 10. 모델 산책 재생 (APP.importEvents — 가져오기와 같은 길) 을 마당에 있는 동안');
  var bag10 = { errors: [] }, ctx10 = await context(browser), w = await page(ctx10, bag10, '뚜루');
  ok((await w.evaluate(function () { return APP.goRoom('yard'); })).ok && await until(w, function () { return APP.room === 'yard'; }, 20000), '마당으로');
  await w.waitForTimeout(600);
  var n10 = await w.evaluate(function () { return APP.state.trips.length; });
  ok(await w.evaluate(function () { return APP.importEvents([{ type: 'depart', t: 0, hint: '' }, { type: 'peek', t: 60000, target: { kind: 'room', id: 'hat' }, status: 'builtin', aside: '모자' }, { type: 'return', t: 120000, reason: 'enough' }, { type: 'wrap_up', t: 120100, reaction: '덤덤' }]); }) === true, '모델 산책 재생을 시작 (캐릭터는 마당에 그대로)');
  ok(await until(w, function () { return APP.homeWaiting === true; }, 150000), '돌아옴: 마당이라 귀가 장면을 미룬다');
  var d10 = await w.evaluate(function () { var s = JSON.parse(localStorage.getItem('ppolppol_v2') || 'null'), t = s && s.trips[s.trips.length - 1]; return s ? { n: s.trips.length, status: t && t.status, by: t && t.by, room: APP.room } : null; });
  ok(d10 && d10.n === n10 + 1 && d10.status === 'done' && d10.by === 'mcp' && d10.room === 'yard', '모델 산책도 돌아온 시각에 저장소에 (한 번 · done · by mcp · ' + JSON.stringify(d10) + ')');
  await w.evaluate(function () { return APP.goRoom('attic'); });
  ok(await until(w, function () { return !APP.room && APP.homeWaiting === false; }, 40000) && await until(w, function () { return APP.ceremony === 'return'; }, 10000), '다락에 들어서자 귀가 장면');
  ok(await until(w, function () { return !document.getElementById('btn-go').classList.contains('away') && !APP.ceremony; }, 90000), '문어가 집에 들어왔다');
  await w.waitForTimeout(800);
  var e10 = await w.evaluate(function () { var s = JSON.parse(localStorage.getItem('ppolppol_v2') || 'null'); return { n: s.trips.length, mem: APP.state.trips.length, done: s.trips.filter(function (x) { return x.status === 'done'; }).length }; });
  ok(e10.n === n10 + 1 && e10.mem === n10 + 1 && e10.done === n10 + 1, '기록은 하나 그대로 (두 번 적히지 않음 · ' + JSON.stringify(e10) + ')');
  ok(bag10.errors.length === 0, '페이지 오류 없음' + (bag10.errors.length ? ': ' + bag10.errors.join(' | ') : ''));
  await ctx10.close();

  console.log('== 11. 카페에서 귀가 요약을 받고 바로 마을로 — 쪽지는 요약이 사라진 뒤 (12-09 점검 C2)');
  var bag11 = { errors: [] }, ctx11 = await context(browser), c11 = await page(ctx11, bag11, '뚜루');
  ok(await invite(c11), '산책 출발');
  ok((await c11.evaluate(function () { return APP.goRoom('yard'); })).ok, '출발 의식 동안 마당으로');
  await goVillage(c11);
  await c11.evaluate(function () { return APP.goInside('cafe'); });
  ok(await until(c11, function () { return APP.scene.inRoom() === 'cafe'; }, 40000), '카페 방에 들어갔다');
  await bothSpy(c11);
  ok(await until(c11, function () { return APP.homeWaiting === true; }, 150000) && await until(c11, function () { var t = document.getElementById('toast'); return t.classList.contains('show') && /돌아왔어/.test(t.textContent); }, 5000), '카페에서 돌아옴: 귀가 요약 한 장 (위 알림)');
  await c11.evaluate(function () { return APP.goOutside(); });
  ok(await until(c11, noteUp, 15000), '마을로 나오면 구석 쪽지');
  var s11 = await c11.evaluate(function () { return window.__both; });
  ok(s11.both === 0 && s11.toast > 0, '요약이 떠 있는 동안 쪽지는 기다린다 — \'돌아왔어\' 둘이 같이 뜨지 않음 (' + JSON.stringify(s11) + ')');
  ok(bag11.errors.length === 0, '페이지 오류 없음' + (bag11.errors.length ? ': ' + bag11.errors.join(' | ') : ''));
  await ctx11.close();

  console.log('== 12. 다락에서 귀가 의식을 보다 놀이방으로 — 쪽지가 떠 있는데 요약이 오면 (12-09 점검 C2)');
  var bag12 = { errors: [] }, ctx12 = await context(browser), c12 = await page(ctx12, bag12, '뚜루');
  ok(await invite(c12), '산책 출발');
  ok(await until(c12, function () { return APP.ceremony === 'return'; }, 150000), '다락에 그대로 — 귀가 의식 (걸어 들어옴)');
  await bothSpy(c12);
  ok((await c12.evaluate(function () { return APP.goRoom('play'); })).ok, '귀가 의식 동안 놀이방으로');
  ok(await until(c12, noteUp, 60000), '문어가 다락 문으로 들어오자 구석 쪽지 (미루지 않은 귀가)');
  ok(await until(c12, function () { var t = document.getElementById('toast'); return t.classList.contains('show') && /돌아왔어/.test(t.textContent); }, 60000), '포스터를 건 뒤 귀가 요약 한 장');
  ok(await until(c12, function () { var n = document.getElementById('back-note'); return !document.getElementById('toast').classList.contains('show') && !n.hidden && !!document.getElementById('back-note-txt').textContent; }, 15000), '요약이 사라지면 쪽지가 다시');
  var s12 = await c12.evaluate(function () { return window.__both; });
  ok(s12.both === 0 && s12.toast > 0 && s12.note > 0, '쪽지는 요약 동안 걷힌다 — \'돌아왔어\' 둘이 같이 뜨지 않음 (' + JSON.stringify(s12) + ')');
  ok(bag12.errors.length === 0, '페이지 오류 없음' + (bag12.errors.length ? ': ' + bag12.errors.join(' | ') : ''));
  await ctx12.close();

  console.log('== 13. 요약이 떠 있는 동안 창을 열면 — 쪽지는 창이 닫힐 때 (12-09 점검 C2 검토)');
  var bag13 = { errors: [] }, ctx13 = await context(browser), c13 = await page(ctx13, bag13, '뚜루');
  ok(await invite(c13), '산책 출발');
  ok(await until(c13, function () { return APP.ceremony === 'return'; }, 150000), '다락에 그대로 — 귀가 의식');
  ok((await c13.evaluate(function () { return APP.goRoom('play'); })).ok, '귀가 의식 동안 놀이방으로');
  ok(await until(c13, noteUp, 60000), '구석 쪽지');
  ok(await until(c13, function () { var t = document.getElementById('toast'); return t.classList.contains('show') && /돌아왔어/.test(t.textContent) && document.getElementById('back-note').hidden; }, 60000), '귀가 요약 한 장 — 쪽지는 걷힘');
  var d13 = await c13.evaluate(function () { document.getElementById('btn-settings').click(); return new Promise(function (res) { setTimeout(function () { res({ open: !!document.getElementById('settings-sheet').open, toast: document.getElementById('toast').classList.contains('show'), note: !document.getElementById('back-note').hidden }); }, 600); }); });
  ok(d13.open && !d13.toast && !d13.note, '설정 창을 열면 요약은 걷히고 쪽지는 창 밑에 뜨지 않는다 — 낭독기가 못 읽는다 (' + JSON.stringify(d13) + ')');
  await c13.keyboard.press('Escape');
  ok(await until(c13, function () { var n = document.getElementById('back-note'); return !document.getElementById('settings-sheet').open && !n.hidden && !!document.getElementById('back-note-txt').textContent; }, 5000), '창을 닫으면 쪽지가 다시');
  ok(bag13.errors.length === 0, '페이지 오류 없음' + (bag13.errors.length ? ': ' + bag13.errors.join(' | ') : ''));
  await ctx13.close();

  await browser.close();
  console.log('\n산책 중 자유: 통과 ' + passes + ' · 실패 ' + failures);
  process.exit(failures ? 1 : 0);
}
main().catch(function (e) { console.error(e); process.exit(1); });
