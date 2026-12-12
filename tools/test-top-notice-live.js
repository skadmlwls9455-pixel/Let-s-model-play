#!/usr/bin/env node
/* tools/test-top-notice-live.js - 문어 이야기 알림은 화면 위에 (주인 11-24: "뚜루 관련 메세지도 아래에 띄우면 … 거슬리는 거 같아서 (게임 할 때는 자꾸 아래에 글자가 떠서 신경쓰였음) 위에 띄우도록").
 *
 *   NODE_PATH=$(npm root -g) node tools/test-top-notice-live.js [--shots <폴더>]
 *
 *   1 산책 행 알림 (진짜 출발): 위 (#toast.top) · 위 띠 (상태 줄 · '데모' · D+N · 조개 칩 · 단추 묶음) 와 안 겹침 · 위에서 내려오며 나타남 · aria-live 그대로
 *   2 달리기 중: 집에 있는 차례의 행 알림과 맺는 한 줄 ('쪽지 한 장 남겼어') 이 점수 띠 밑 — 아래 단추 둘을 덮지 않는다 (주인이 말한 바로 그 경우)
 *   3 놀이방 구석 쪽지 (진짜 귀가): 장면 왼쪽 위 · 위 띠 · 스틱 · 큰 단추와 안 겹침
 *   4 피하기 (알림을 그 자리에 띄워 잰다): 가게 계산대 카드 (S) · 위로 비킨 마을 문어 말상자 (N) · 공연장 콘테스트 카드 (F) · 화면을 다 덮는 콘테스트 시트의 간판 띠 · 먹는 동안의 큰 요리 그림
 *     · 뒤에 뜬 것도 피한다 (0.25 초마다 다시 잼)
 *   5 아래 그대로인 알림 (가게 · 저장 같은 것) 은 'top' 이 아니다 · 위 알림 뒤에 뜬 아래 알림에 위 자리가 남지 않는다
 *   6 쌓인 2D 배치 (?scene=2d): 쪽지는 장면 상자 안 (예전 자리) 에 보인다
 *   위키 요청은 대역.
 */
'use strict';
var path = require('path'), fs = require('fs');
var chromium = require('playwright').chromium;
var ROOT = path.resolve(__dirname, '..');
var SHOTS = process.argv.indexOf('--shots') >= 0 ? process.argv[process.argv.indexOf('--shots') + 1] : null;
var INDEX = 'file://' + path.join(ROOT, 'index.html');
var WIKI_OK = { query: { pages: { '1': { pageid: 1, title: '모자', extract: '모자는 머리에 쓰는 물건이다. 햇빛과 추위를 막는다.', links: [{ ns: 0, title: '깃털' }, { ns: 0, title: '밀짚' }] } } } };
var passes = 0, failures = 0;
function ok(c, msg) { if (c) { passes++; console.log('  ok   ' + msg); } else { failures++; console.log('  FAIL ' + msg); } }
async function open(browser, o) {
  o = o || {};
  var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(function (t) { window.__ppolTest = t; window.__ppolAwakeMs = 0; window.__ppolLook = { hour: 14 }; }, { today: o.today || '2026-11-28', forceKind: o.kind || 'out' });   /* 11-28 = 토요일 (콘테스트가 열린다) */
  await ctx.route('https://ko.wikipedia.org/**', function (route) { return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(WIKI_OK) }); });
  var p = await ctx.newPage(), bag = { errors: [] };
  p.on('pageerror', function (e) { bag.errors.push(e.message); });
  await p.goto(INDEX + '?intro=0' + (o.q || ''));
  await p.waitForSelector('#name-dialog[open]', { timeout: 40000 }); await p.fill('#name-in', '뚜루'); await p.click('#name-form button[type=submit]');
  await p.waitForSelector('#name-dialog[open]', { state: 'hidden' }); await p.waitForTimeout(2500);
  return { ctx: ctx, page: p, bag: bag };
}
function until(p, fn, ms, arg) { return p.waitForFunction(fn, arg, { timeout: ms || 60000, polling: 50 }).then(function () { return true; }, function () { return false; }); }
async function shot(p, n) { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, n + '.png') }); }
/* 지금 화면의 알림 · 쪽지와 피해야 할 것들의 자리 (보이는 것만) → 겹치는 것의 이름 */
function measure(p, what) {
  return p.evaluate(function (what) {
    function R(e) { if (!e || e.hidden) return null; var r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return null; var cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) return null; return { x: Math.round(r.left), y: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; }
    var t = document.getElementById(what === 'note' ? 'back-note' : 'toast'), T = R(t) || { x: 0, y: 0, r: 0, b: 0 }, obs = {};
    ['status', 'brain-tag', 'day-n', 'btn-bag', 'scene-ctl', 'save-warn', 'tip', 'npc-box', 'back-note', 'meal-close', 'shop-card', 'ct-wcard', 'stick', 'btn-go'].forEach(function (id) { var e = document.getElementById(id); if (!e || e === t) return; if (id === 'tip' && !e.classList.contains('show')) return; var r = R(e); if (r) obs[id] = r; });
    [].forEach.call(document.querySelectorAll('#scene [data-npc-avoid], #ct-world .ct-wplac, dialog[open] .rn-top, dialog[open] .ct-band, dialog[open] .rn-pad button, dialog[open] .rn-btn'), function (e, i) { var r = R(e); if (r && !(e.id && obs[e.id])) obs[(e.id || e.className.split(' ')[0]) + '#' + i] = r; });
    var hits = Object.keys(obs).filter(function (k) { var o = obs[k]; return o.r > T.x && o.x < T.r && o.b > T.y && o.y < T.b; });
    var tt = document.getElementById('toast');
    return { rect: T, hits: hits, top: tt.classList.contains('top'), show: tt.classList.contains('show'), row: tt.classList.contains('row'), text: (t.textContent || '').trim().slice(0, 40), live: tt.getAttribute('aria-live'), tag: tt.tagName, tv: tt.style.getPropertyValue('--toast-t'), nv: (document.getElementById('back-note') || { style: { getPropertyValue: function () { return ''; } } }).style.getPropertyValue('--note-t'), vh: window.innerHeight, obs: obs };
  }, what || 'toast');
}
/* 위 알림을 지금 자리에서 띄운다 (문어 상태 알림과 같은 길: .top + 자리 재기) — 피하기만 볼 때 */
function fakeTop(p, txt) { return p.evaluate(function (txt) { var t = document.getElementById('toast'); t.textContent = txt; t.classList.remove('row'); t.classList.add('top'); t.classList.add('show'); window.dispatchEvent(new Event('resize')); return new Promise(function (res) { setTimeout(res, 700); }); }, txt); }
function clearToast(p) { return p.evaluate(function () { var t = document.getElementById('toast'); t.classList.remove('show'); t.classList.remove('top'); t.classList.remove('row'); t.textContent = ''; return new Promise(function (res) { setTimeout(res, 500); }); }); }
async function goVillage(p) { for (var i = 0; i < 12 && await p.evaluate(function () { return APP.scene.area() !== 'village'; }); i++) { await p.evaluate(function () { if (APP.room !== 'yard') APP.goRoom('yard'); else APP.goPlace('village'); }); await p.waitForTimeout(2500); } }

async function main() {
  var browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });

  console.log('== 1. 산책 행 알림 (진짜 출발)');
  var A = await open(browser, { kind: 'out' }), p = A.page, m;
  await p.evaluate(function () { window.__first = null; var t = document.getElementById('toast'); new MutationObserver(function () { if (window.__first === null && t.classList.contains('show') && t.classList.contains('row')) window.__first = Math.round(t.getBoundingClientRect().top); }).observe(t, { attributes: true, attributeFilter: ['class'] }); });
  await p.click('#btn-go');
  ok(await until(p, function () { var t = document.getElementById('toast'); return t.classList.contains('show') && t.classList.contains('row'); }, 30000), '출발 행 알림이 뜬다');
  await p.waitForTimeout(600);
  m = await measure(p);
  ok(m.top && m.rect.b < m.vh / 2, '화면 위 (#toast.top · y ' + m.rect.y + '-' + m.rect.b + ')');
  ok(m.hits.length === 0 && m.obs.status && m.rect.y >= m.obs.status.b, '위 띠 · 조개 칩과 안 겹침 (' + (m.hits.join(',') || '없음') + ')');
  var first = await p.evaluate(function () { return window.__first; });
  ok(first !== null && first < m.rect.y, '위에서 내려오며 나타남 (처음 ' + first + ' → ' + m.rect.y + ')');
  ok(m.live === 'polite' && m.tag === 'OUTPUT', '화면 낭독기 알림 그대로 (<output aria-live=polite>)');
  await shot(p, 'after-6-row-toast');
  ok(A.bag.errors.length === 0, '페이지 오류 없음' + (A.bag.errors.length ? ': ' + A.bag.errors.join(' | ') : ''));
  await A.ctx.close();

  console.log('== 2. 달리기 중: 집에 있는 차례의 알림과 맺는 한 줄 (12-01 주인: 맺는 한 줄 = 귀가 요약 한 장 — 집에 있던 차례는 \'오늘 바뀐 것 · …\')');
  A = await open(browser, { kind: 'home' }); p = A.page;
  await p.evaluate(function () { window.__seen = []; var t = document.getElementById('toast'); setInterval(function () { if (!t.classList.contains('show')) return; var d = document.getElementById('runner-dlg'), r = t.getBoundingClientRect(), top = d && d.querySelector('.rn-top'), tb = top ? top.getBoundingClientRect().bottom : 0, low = 0; if (d && d.open) [].forEach.call(d.querySelectorAll('button'), function (b) { var q = b.getBoundingClientRect(); if (q.width > 0 && q.top > window.innerHeight / 2 && q.right > r.left && q.left < r.right && q.bottom > r.top && q.top < r.bottom) low++; }); window.__seen.push({ txt: t.textContent.trim().slice(0, 14), top: t.classList.contains('top'), y: Math.round(r.top), b: Math.round(r.bottom), band: Math.round(tb), inDlg: !!(d && d.open && d.contains(t)), low: low }); }, 100); });
  await p.click('#btn-go');
  await p.waitForTimeout(300);
  await p.evaluate(function () { return APP.goRoom('play'); });
  ok(await until(p, function () { var b = document.getElementById('btn-machine'); return APP.room === 'play' && b && !b.hidden; }, 20000), '차례가 도는 동안 놀이방으로');
  await p.evaluate(function () { document.getElementById('btn-machine').click(); });
  ok(await until(p, function () { var d = document.getElementById('runner-dlg'); return d && d.open; }, 20000), '달리기를 연다');
  if (await until(p, function () { var t = document.getElementById('toast'); return t.classList.contains('show') && /쪽지 한 장|새 포스터|오늘 바뀐 것|돌아왔어 · /.test(t.textContent); }, 120000)) { await p.waitForTimeout(350); await shot(p, 'after-7b-runner-closing'); }   /* 맺는 한 줄이 떠 있는 동안의 사진 */
  ok(await until(p, function () { var t = APP.state.trips.slice(-1)[0]; return t && t.status === 'done' && !document.getElementById('btn-go').classList.contains('away'); }, 120000), '차례가 끝난다 (집에 있는 차례)');
  await p.waitForTimeout(3200);
  var seen = (await p.evaluate(function () { return window.__seen; })).filter(function (x) { return x.inDlg; });
  var closing = seen.filter(function (x) { return /쪽지 한 장|새 포스터|오늘 바뀐 것|돌아왔어 · /.test(x.txt); });
  ok(seen.length > 0, '달리기 중에 알림이 떴다 (' + seen.length + ' 번 봄 · 글: ' + seen.map(function (x) { return x.txt; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' / ') + ')');
  ok(closing.length > 0, '맺는 한 줄도 달리기 중에 떴다');
  ok(seen.every(function (x) { return x.top && x.y >= x.band && x.b < 370 && x.low === 0; }), '모두 점수 띠 밑 · 화면 위쪽 · 아래 단추를 덮지 않음 (' + JSON.stringify(seen.filter(function (x) { return !(x.top && x.y >= x.band && x.b < 370 && x.low === 0); }).slice(0, 2)) + ')');
  await p.keyboard.press('Escape'); await p.waitForTimeout(600);
  ok(A.bag.errors.length === 0, '페이지 오류 없음' + (A.bag.errors.length ? ': ' + A.bag.errors.join(' | ') : ''));
  await A.ctx.close();

  console.log('== 3. 놀이방 구석 쪽지 (진짜 귀가)');
  A = await open(browser, { kind: 'out' }); p = A.page;
  await p.click('#btn-go');
  ok(await until(p, function () { return APP.ceremony === 'depart'; }, 30000), '산책 출발');
  await p.evaluate(function () { return APP.goRoom('play'); });
  ok(await until(p, function () { var n = document.getElementById('back-note'); return APP.homeWaiting === true && n && !n.hidden && !!document.getElementById('back-note-txt').textContent; }, 150000, null), '돌아옴: 구석 쪽지');
  await p.waitForTimeout(500);
  m = await measure(p, 'note');
  ok(m.rect.b < m.vh / 2 && m.rect.x < 60, '쪽지는 장면 왼쪽 위 (y ' + m.rect.y + '-' + m.rect.b + ' · x ' + m.rect.x + ')');
  ok(m.hits.length === 0, '위 띠 · 스틱 · 큰 단추와 안 겹침 (' + (m.hits.join(',') || '없음') + ')');
  await shot(p, 'after-8-back-note');
  /* 먹는 동안의 큰 요리 그림: 쪽지와 알림이 그 그림을 가리지 않는다 */
  await p.evaluate(function () { APP.cookMsgTest({ ppolCook: 'result', v: 1, id: 'ck_top1', recipe: 'gyeran', seed: 5, look: { band: 1 }, day: '2026-11-28' }); });
  await until(p, function () { return !!(APP.state.user.table && APP.state.user.table.id === 'ck_top1'); }, 5000);
  await p.evaluate(function () { APP.mealTableTap(document.getElementById('btn-table')); });
  await until(p, function () { return APP.scene.tableInfo && APP.scene.tableInfo().me === 'seated'; }, 15000);
  await p.evaluate(function () { APP.mealTableTap(document.getElementById('btn-table')); });
  ok(await until(p, function () { var c = document.getElementById('meal-close'); return c && !c.hidden && c.getBoundingClientRect().height > 0; }, 15000), '혼자 먹기: 큰 요리 그림이 뜬다');
  await p.waitForTimeout(400);
  m = await measure(p, 'note');
  ok(!!m.obs['meal-close'] && m.hits.indexOf('meal-close') < 0, '쪽지가 요리 그림을 가리지 않음 (쪽지 y ' + m.rect.y + '-' + m.rect.b + ' · 그림 ' + JSON.stringify(m.obs['meal-close']) + ')');
  await fakeTop(p, '뚜루가 돌아왔어.');
  m = await measure(p);
  ok(m.hits.length === 0, '위 알림도 요리 그림 · 쪽지와 안 겹침 (' + (m.hits.join(',') || '없음') + ' · y ' + m.rect.y + ')');
  await shot(p, 'after-12-meal-close');
  await clearToast(p);
  ok(A.bag.errors.length === 0, '페이지 오류 없음' + (A.bag.errors.length ? ': ' + A.bag.errors.join(' | ') : ''));
  await A.ctx.close();

  console.log('== 4. 피하기: 계산대 카드 · 말상자 · 콘테스트 카드 · 콘테스트 시트');
  A = await open(browser, { kind: 'out' }); p = A.page;
  await goVillage(p);
  ok(await p.evaluate(function () { return APP.goInside('clothes'); }), '옷가게에 들어감');
  /* 말상자가 위쪽에 있을 때 (N 이 카드 · 그 문어를 피해 위로 비킨 자리를 흉내 — 들어설 때의 가게 문어 말): 알림이 먼저 떠 있어도 뒤에 온 말상자를 피한다 */
  var real = await until(p, function () { var b = document.getElementById('npc-box'); return b && !b.hidden && b.offsetHeight > 0; }, 6000);
  if (!real) await p.evaluate(function () { document.getElementById('npc-box').hidden = false; });   /* 그 말이 이미 지나갔으면 상자만 세운다 (자리 피하기를 보는 것이라) */
  await fakeTop(p, '뚜루가 나가 있어');
  /* 12-01 (갈래 N 말풍선 뒤): 말이 떠 있는 동안 npcFollow 가 매 프레임 (대사창은 열 장마다) 자리를 다시 잡아 손으로 옮긴 top 을 곧 덮는다 —
     한 번 숨겨 따라가기를 멈추고 (step 이 box.hidden 을 보면 그친다) 대사창 꼴로 위에 세운다 */
  await p.evaluate(function () { document.getElementById('npc-box').hidden = true; }); await p.waitForTimeout(150);
  await p.evaluate(function () { var b = document.getElementById('npc-box'); b.classList.remove('bubble'); b.hidden = false; b.style.top = '96px'; }); await p.waitForTimeout(700);
  m = await measure(p);
  ok(m.obs['npc-box'] && m.obs['npc-box'].y < 120 && m.hits.length === 0 && m.rect.y >= m.obs['npc-box'].b, '뒤에 위로 온 말상자 밑으로 다시 자리 잡음 (말상자 ' + JSON.stringify(m.obs['npc-box']) + ' · 알림 y ' + m.rect.y + (real ? '' : ' · 상자만 세움') + ')');
  await shot(p, 'after-10b-npc-top');
  await clearToast(p);
  await p.evaluate(function () { var b = document.getElementById('npc-box'); b.style.top = ''; if (!b.hidden) b.click(); b.hidden = true; }); await p.waitForTimeout(600);
  await p.evaluate(function () { APP.shopListOpen('clothes', 'card'); }); await p.waitForTimeout(800);
  await fakeTop(p, '뚜루가 나가 있어');
  m = await measure(p);
  ok(!!m.obs['shop-card'] && m.hits.length === 0, '계산대 카드가 떠 있어도 안 겹침 (y ' + m.rect.y + ' · ' + (m.hits.join(',') || '없음') + ')');
  await shot(p, 'after-9-shop-card');
  await clearToast(p);
  /* 12-02 (점검 C1): 키 큰 카드 (잡화점 목록 · 320x568 · 가로 화면 — 위 띠부터 큰 단추 위까지 찬 것) 가 떠 있으면 카드 밑 틈이 화면 아래라 알림이 큰 단추 · 스틱 위에 떴다 → 위 띠 바로 밑 (카드 머리를 잠깐 덮는다) */
  await p.evaluate(function () { var c = document.getElementById('shop-card'), r = c.getBoundingClientRect(); c.style.height = Math.max(120, window.innerHeight - r.top - 64) + 'px'; c.style.maxHeight = 'none'; }); await p.waitForTimeout(200);
  await fakeTop(p, '뚜루가 나가 있어');
  m = await measure(p);
  ok(!!m.obs['shop-card'] && m.rect.b > 0 && m.rect.b < 740 * 0.5 && m.hits.indexOf('stick') < 0 && m.hits.indexOf('btn-go') < 0, '키 큰 계산대 카드가 떠 있어도 문어 알림은 위 (아래 큰 단추 · 스틱 위로 떨어지지 않음 — y ' + m.rect.y + '-' + m.rect.b + ' · 겹침 ' + (m.hits.join(',') || '없음') + ')');
  await clearToast(p);
  await p.evaluate(function () { var c = document.getElementById('shop-card'); if (c) { c.style.height = ''; c.style.maxHeight = ''; } });
  await p.evaluate(function () { APP.listClose(true); }); await p.waitForTimeout(500);
  await p.evaluate(function () { return APP.goOutside(); }); await p.waitForTimeout(2500);
  ok(await p.evaluate(function () { return APP.contestOpen() && APP.goInside('hall'); }), '공연장에 들어감 (콘테스트가 열린 날)');
  await p.waitForTimeout(2500);
  await p.evaluate(function () { return APP.contestStageTap(); });
  ok(await until(p, function () { var c = document.getElementById('ct-wcard'); return c && c.offsetWidth > 0; }, 20000), '콘테스트 카드가 뜬다');
  await p.waitForTimeout(1200);
  await fakeTop(p, '뚜루가 나가 있어');
  m = await measure(p);
  ok(m.obs['ct-wcard'] && m.obs['ct-wcard'].y < 200 && m.hits.length === 0, '공연장 위쪽의 콘테스트 카드와 안 겹침 (카드 ' + JSON.stringify(m.obs['ct-wcard']) + ' · 알림 y ' + m.rect.y + ')');
  await shot(p, 'after-11-contest-card');
  await clearToast(p);
  ok(A.bag.errors.length === 0, '페이지 오류 없음' + (A.bag.errors.length ? ': ' + A.bag.errors.join(' | ') : ''));
  await A.ctx.close();
  /* 화면을 다 덮는 콘테스트 시트 (움직임 줄이기면 시트로 열린다): 간판 띠 밑 */
  A = await open(browser, { kind: 'out', reduced: true }); p = A.page;
  ok(await p.evaluate(function () { return APP.openContest(); }) !== false && await until(p, function () { var d = document.getElementById('contest-sheet'); return d && d.open; }, 10000), '콘테스트 시트를 연다');
  await p.waitForTimeout(600);
  await fakeTop(p, '뚜루가 돌아왔어.');
  m = await measure(p);
  var band = Object.keys(m.obs).filter(function (k) { return /^ct-band/.test(k); })[0];
  ok(!!band && m.hits.length === 0 && m.rect.y >= m.obs[band].b, '콘테스트 시트의 간판 띠 밑 (띠 ' + JSON.stringify(band && m.obs[band]) + ' · 알림 y ' + m.rect.y + ')');
  await clearToast(p);
  await p.evaluate(function () { document.getElementById('contest-close').click(); }); await p.waitForTimeout(500);

  console.log('== 5. 아래 그대로인 알림');
  await fakeTop(p, '뚜루가 돌아왔어.');
  await p.evaluate(function () { APP.importJSON('not json'); });   /* '이 파일은 뽈뽈 기록이 아닌 것 같아' — 문어 이야기가 아닌 알림 */
  await p.waitForTimeout(500);
  m = await measure(p);
  ok(m.show && !m.top && m.rect.y > m.vh / 2, '문어 이야기가 아닌 알림은 아래 (' + m.text + ' · y ' + m.rect.y + ') · 위 알림 뒤여도 위 자리가 남지 않음');
  ok(A.bag.errors.length === 0, '페이지 오류 없음' + (A.bag.errors.length ? ': ' + A.bag.errors.join(' | ') : ''));
  await A.ctx.close();

  console.log('== 6. 쌓인 2D 배치: 쪽지는 장면 상자 안');
  A = await open(browser, { kind: 'out', q: '&scene=2d' }); p = A.page;
  ok(await p.evaluate(function () { return APP.sceneMode === '2d' && document.documentElement.getAttribute('data-layout') !== 'one'; }), '2D · 쌓인 배치');
  await p.click('#btn-go'); await p.waitForTimeout(900);
  await p.evaluate(function () { return APP.goRoom('play'); });
  var note2 = await until(p, function () { var n = document.getElementById('back-note'); return n && !n.hidden && !!document.getElementById('back-note-txt').textContent; }, 150000);
  ok(note2, '놀이방에 있는 동안 돌아옴: 구석 쪽지');
  var n2 = await p.evaluate(function () { var n = document.getElementById('back-note'), s = document.getElementById('scene'), a = n.getBoundingClientRect(), b = s.getBoundingClientRect(); return { note: [Math.round(a.left), Math.round(a.top), Math.round(a.right), Math.round(a.bottom)], scene: [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)], nv: n.style.getPropertyValue('--note-t') }; });
  ok(note2 && n2.note[1] >= n2.scene[1] && n2.note[3] <= n2.scene[3] && n2.note[3] > n2.note[1] && !n2.nv, '쪽지가 장면 상자 안에 다 보인다 (' + JSON.stringify(n2) + ')');
  ok(A.bag.errors.length === 0, '페이지 오류 없음' + (A.bag.errors.length ? ': ' + A.bag.errors.join(' | ') : ''));
  await A.ctx.close();

  await browser.close();
  console.log('\n위 알림: 통과 ' + passes + ' · 실패 ' + failures);
  process.exit(failures ? 1 : 0);
}
main().catch(function (e) { console.error(e); process.exit(1); });
