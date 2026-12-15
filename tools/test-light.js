#!/usr/bin/env node
/* tools/test-light.js — 저녁·밤 밝기 · 계단 표시 회귀 테스트 (11-15, 주인 11-14 "저녁이라 해도 너무 어두워서 조금 더 밝게" · "계단이 어두울 때는 잘 안 보이는데 눈에 띄게")
 *   node tools/test-light.js      → "N passed, M failed", 실패 있으면 exit 1   (Playwright 전역: NODE_PATH=$(npm root -g))
 *   L1 노을 → 밤 섞기: SCENE3D.duskBlend 가 19:00 0 → 15분마다 1/8 → 21:00 1 (8칸, 단조, 19시 전 0 = 툭 바뀌지 않음) · 조명 열쇠도 8번 바뀐다
 *   L2 22시 장면: 밤 등불 세기 1.5 · 닿는 거리 7.5 · 달빛 바닥 0.48 (등불 0칸이면 헤미가 그 값)
 *   L3 20시 · 등불 3 · 맑음: 다락 방 띠 평균 루마 ≥ 바닥값 (예전 0.117 · 지금 0.147 — 재어 둔 값에서 여유를 뺀 것)
 *   L9 (11-18 검증) 마당 어디서 집 문을 톡해도 계단 발치를 거쳐 문 앞에 선다 (왼쪽 절반 · 집 뒤 포함 — 길 찾기가 상자 여럿 · 나무를 돌아간다)
 *   L8 (11-18 시험판) 넓은 바깥 (?wide=1): 끄면 마당은 예전 그대로 · 켜면 땅이 화면을 채우고 · 울타리는 앞 모서리의 문으로만 나가고 · 문 밖 띠 안에서만 걷고 · 화면이 따라오고 ·
 *      돌려 봐도 캐릭터가 그 자리 (돌린 뒤 빈 땅 톡 · 키우기 · 손 떼기에도 · 천천히 돌려도) · 드로우콜 · 셰이더 프로그램 그대로 · 문 밖에서 집 문을 톡하면 울타리 문을 거쳐 들어온다
 *   L7 (11-18) 톡 격자: 다락 계단 그림 위 톡은 계단으로 · 뒷벽 문간 위 톡은 마당으로 (계단이 문 옆이던 때는 계단 톡이 마당 문으로 갔다) · 가장자리 단추가 뜬 동안에도 보이는 계단은 눌린다
 *   L15 (11-24 갈래 P) 방금 들어온 놀이방 ↔ 다락 문: 스틱을 살짝 밀어도 안 되돌아간다 · 문 쪽으로 0.4 s 넘게 밀면 (방향키 하나도) 넘어간다 · 마당 현관도 · 몸 위 톡은 문이 아니다
 *   L6 (11-18 검증) 쥔 채로 들어온 문으로 되튀지 않는다 (마당 → 다락, 60 fps 걸음)
 *   L5 (11-18) 다락 계단 단추 (가장자리) · 걸음 따라오기 · 내려오면 계단이 보임 · 방을 옮겨도 방향키가 이어짐
 *   L4 계단 표시: 다락 · 위층 모두 밤엔 켜짐 · 낮엔 꺼짐 · 20시 등불 0 에서 계단 칸의 루마 대비 ≥ 바닥값 · 위층 다녀와도 셰이더 프로그램 그대로
 *   L8 덧붙임 (11-19 검증) 울타리 밖에서 집 문으로: 울타리 문 바로 밖 (s 6.5) 에서만 문을 거쳐 걸어 들어오고 · 멀리서 (길 끝) 는 걷지 않고 바로 넘어간다 (앱의 goRoom 2 s 안 — 예전 11 s)
 * 시간에 기대지 않는다: 저장을 심고(__ppolLook · __ppolTest), setTime(h, true) 로 바로 바꾸고, 상태를 기다린다.
 */
'use strict';
var fs = require('fs'), path = require('path'), os = require('os');
var { chromium } = require('playwright');
var LM = require('./look-metrics.js');
var ROOT = path.resolve(__dirname, '..');
var fails = 0, passes = 0;
function ok(cond, msg) { if (cond) { passes++; console.log('  ok   ' + msg); } else { fails++; console.error('  FAIL ' + msg); } }

/* 재어 둔 값 (11-15, 360×740 · swiftshader): 예전 → 지금. 바닥값은 지금 값에서 여유를 뺐다 */
var ROOM_BAND = [0, 90, 360, 520];   /* 360×740 에서 방이 그려지는 띠 (위 막대·아래 말풍선·단추 빼고) */
/* 예전 → 지금 (등불 0 · 20시 · 맑음/비 같음): 다락 계단 칸 p95−p50 0.032 → 0.726 (초롱) · 위층 구멍 칸 루마 > 0.6 인 화소 0 → 136 (띠 · 초롱; 22시 184) · 다락 20시 등불 3 띠 평균 0.117 → 0.147 */
/* 11-18 계단을 왼벽 앞쪽 구석으로 옮긴 뒤: 기본 구도에선 계단이 왼쪽 가장자리 밖이라 (단추는 가장자리의 계단 그림 단추) 계단이 온전히 보이는 90° 에서 계단 상자 전체 (57×145) 를 잰다.
   상자가 커져 초롱은 5% 가 안 된다 → p95 는 띠 색 (0.426), p50 은 어두운 나무 (0.133): 0.293. 띠가 없던 예전엔 0.03 대
   12-11 (초롱을 계단 앞면으로 0.16 m — 기둥 뒤로 숨던 것 고침): 초롱이 난간 틈으로 번지지 않고 제 윤곽으로 서서 밝은 면적이 줄었다 → p95 0.322, p50 0.133 (0.189). 그림으로는 더 또렷하다 (tests/evidence/stair-cue/l4-old · l4-new.png). 바닥값은 0.19 에서 여유를 뺐다 */
var FLOOR = { roomL20: 0.135, stairSpread: 0.17, loftBright: 60 };   /* 12-11: stairSpread 0.22 → 0.17 (위 주석 — 초롱이 제 윤곽으로 서면서 p95 0.426 → 0.322) */

function rec(lv) {
  var RED = '#e0564b', BORN = '2026-11-06T10:00:00.000Z';
  return { v: 2, octopus: { name: '뚜루', born: BORN, trips: 0, invites: lv, days: ['2026-11-06', '2026-11-07', '2026-11-08'].slice(0, Math.max(1, Math.min(3, lv))), affinity: {}, visits: {}, state: 'idle', color: RED,
    colors: [{ at: BORN, date: '2026-11-06', color: RED, how: 'first', by: 'player' }] }, room: { lantern: lv, souvenirs: [], posterOrder: [] }, trips: [], notes: {}, curiosityNotes: [], salon: { asks: [] },
    settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: RED, flipped: false, style: 'pixel', pixelFont: true, albumSeen: 0 } };
}
async function open(browser, lv, look, vp, q) {   /* vp = [폭, 높이] (기본 360×740) · q = 주소 뒤에 붙일 것 ('&wide=1') */
  var ctx = await browser.newContext({ viewport: { width: vp ? vp[0] : 360, height: vp ? vp[1] : 740 }, deviceScaleFactor: 1, locale: 'ko-KR', hasTouch: true, isMobile: true });
  var page = await ctx.newPage();
  page.on('pageerror', function (e) { ok(false, 'pageerror: ' + e.message); });
  await page.addInitScript({ content: 'window.__ppolAwakeMs = 0; if (!localStorage.getItem("__seed")) { localStorage.setItem("__seed", "1"); localStorage.setItem("ppolppol_v2", ' + JSON.stringify(JSON.stringify(rec(lv))) + '); }' +
    'window.__ppolTest = { today: "2026-11-14" }; window.__ppolLook = ' + JSON.stringify(look) + ';' });
  await page.goto('file://' + ROOT + '/index.html?dev=0&intro=0' + (q || ''));
  await page.waitForSelector('#btn-go:not(.away)', { timeout: 30000 });
  await page.waitForFunction(function () { return window.APP && APP.scene && !APP.goResting; }, null, { timeout: 30000 });
  return { ctx: ctx, page: page };
}
async function at(page, h) { await page.evaluate(function (h) { APP.scene.setTime(h, true); }, h); await page.waitForTimeout(400); }
async function shot(page) { var f = path.join(os.tmpdir(), 'ppol-light-' + process.pid + '.png'); await page.screenshot({ path: f, timeout: 120000 }); var img = LM.decodePNG(f); fs.unlinkSync(f); return img; }
function region(img, r) {   /* r = [l, t, r, b] → { mean, std, p50, p95 } 루마 (0..1) · bright = 루마 > 0.6 화소 수 */
  var s = 0, s2 = 0, n = 0, all = [], hi = 0;
  for (var y = Math.max(0, r[1] | 0); y < Math.min(img.h, r[3] | 0); y++) for (var x = Math.max(0, r[0] | 0); x < Math.min(img.w, r[2] | 0); x++) {
    var i = (y * img.w + x) * img.bpp, l = (0.2126 * img.px[i] + 0.7152 * img.px[i + 1] + 0.0722 * img.px[i + 2]) / 255; s += l; s2 += l * l; n++; all.push(l); if (l > 0.6) hi++;
  }
  all.sort(function (a, b) { return a - b; });
  var m = n ? s / n : 0; return { mean: m, std: n ? Math.sqrt(Math.max(0, s2 / n - m * m)) : 0, p50: n ? all[(n * 0.5) | 0] : 0, p95: n ? all[(n * 0.95) | 0] : 0, bright: hi };
}
function rectOf(page, sel) { return page.evaluate(function (sel) { var e = document.querySelector(sel); if (!e || e.hidden) return null; var q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }, sel); }

(async function () {
  var browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    /* ── L1 · L2 ── */
    var o = await open(browser, 0, { hour: 22, weather: 'clear' }), page = o.page;
    var L1 = await page.evaluate(function () {
      var hs = [], ks = [], keys = [];
      for (var m = 18 * 60 + 45; m <= 21 * 60 + 15; m += 5) { var h = m / 60; hs.push(h); ks.push(SCENE3D.duskBlend(h)); keys.push(SCENE3D.lightKey(h)); }
      var q = []; for (var i = 0; i <= 8; i++) q.push(SCENE3D.duskBlend(19 + i / 4));
      return { hs: hs, ks: ks, keys: keys, q: q, pre: SCENE3D.duskBlend(18.99), mid: SCENE3D.duskBlend(19.24), late: SCENE3D.duskBlend(23), early: SCENE3D.duskBlend(3), day: SCENE3D.duskBlend(12) };
    });
    ok(L1.q.every(function (v, i) { return Math.abs(v - i / 8) < 1e-9; }), 'L1 노을→밤 섞기: 19:00 · 19:15 … 21:00 = 0, 1/8 … 1 (' + L1.q.join(', ') + ')');
    ok(L1.pre === 0 && L1.mid === 0 && L1.late === 1 && L1.early === 1 && L1.day === 0, 'L1 19시 전 0 (툭 바뀌지 않음) · 19:14 는 아직 첫 칸 · 23시 · 3시 1 · 낮 0');
    ok(L1.ks.every(function (v, i) { return !i || v >= L1.ks[i - 1]; }), 'L1 18:45 → 21:15 단조 증가');
    var distinct = L1.keys.filter(function (k, i) { return !i || k !== L1.keys[i - 1]; });
    ok(distinct.length === 10, 'L1 조명 열쇠: 노을 → 8칸 (dn0 … dn7) → 밤 = 10 묶음 (' + distinct.join(' ') + ')');
    var dn0 = await page.evaluate(function () { APP.scene.setTime(18.9, true); var a = APP.scene.stats(); APP.scene.setTime(19.0, true); var b = APP.scene.stats(); return { a: a.em, b: b.em, ka: a.lightKey, kb: b.lightKey }; });
    ok(dn0.a === dn0.b && dn0.ka === 'dusk' && dn0.kb === 'dn0', 'L1 18:54 → 19:00 장면 em 그대로 (' + dn0.a + ' → ' + dn0.b + ') — 19시에 밤으로 툭 넘어가지 않는다');
    var emb = [];
    for (var eh of [19.25, 19.5, 20, 20.5]) { await at(page, eh); emb.push(await page.evaluate(function () { return APP.scene.stats().lampI; })); }   /* applyLamp 은 다음 프레임에 (lampDirty) */
    ok(emb.every(function (v, i) { return v > 0 && (!i || v >= emb[i - 1]); }), 'L2 등불 0칸 불씨: 19:15 부터 켜지고 섞기 따라 커진다 (' + emb.join(', ') + ')');
    await at(page, 22);
    var s22 = await page.evaluate(function () { return APP.scene.stats(); });
    ok(s22.lampBase === 1.5 && s22.lampD === 7.5, 'L2 22시 밤 등불 세기 1.5 · 거리 7.5 (장면 ' + s22.lampBase + ' · ' + s22.lampD + ')');
    ok(s22.moonHemi === 0.48 && Math.abs(s22.hemiNow - 0.48) < 0.005, 'L2 달빛 바닥 0.48 · 등불 0칸 22시 헤미 = ' + s22.hemiNow);
    /* L4 계단 표시 켜짐/꺼짐 (다락) */
    ok(s22.cueAttic === true && s22.cueK === 1, 'L4 22시 다락 계단 표시 켜짐');
    await at(page, 12);
    var s12 = await page.evaluate(function () { return APP.scene.stats(); });
    ok(s12.cueAttic === false && s12.cueK === 0, 'L4 12시 다락 계단 표시 꺼짐 (낮 모습 그대로)');
    await at(page, 7);
    ok((await page.evaluate(function () { return APP.scene.stats().cueAttic; })) === false, 'L4 7시 (새벽) 계단 표시 꺼짐');
    /* L4 계단 칸 대비 20시 · 등불 0 · 맑음 */
    await at(page, 20);
    await page.evaluate(function () { APP.scene.setYaw(90, true); }); await page.waitForTimeout(500);   /* 11-18: 계단이 왼벽 앞쪽 구석으로 옮겨 가 기본 구도에선 왼쪽 가장자리 밖이다 → 계단이 온전히 보이는 각 (90°) 에서 잰다 */
    var srMode = await page.evaluate(function () { return document.getElementById('btn-stair').dataset.spot; });
    var sr = srMode === 'over' ? await rectOf(page, '#btn-stair') : null, img = await shot(page), st = sr && region(img, sr);   /* 그림 위 단추 (over) 일 때만 잰다 */
    await page.evaluate(function () { APP.scene.setYaw(0, true); }); await page.waitForTimeout(300);
    ok(!!st && st.p95 - st.p50 >= FLOOR.stairSpread, 'L4 20시 등불 0 다락 계단 칸 루마 대비 p95−p50 ' + (st ? (st.p95 - st.p50).toFixed(3) : '없음') + ' ≥ ' + FLOOR.stairSpread + ' (예전 0.032)');
    /* 위층: 표시 켜짐/꺼짐 · 대비 · 셰이더 그대로 */
    var prog0 = (await page.evaluate(function () { return APP.scene.stats(); })).programs;
    var gr = await page.evaluate(function () { return APP.goRoom('loft'); });
    await page.waitForFunction(function () { return APP.room === 'loft' && APP.scene.stats().view === 'loft'; }, null, { timeout: 30000 });
    await at(page, 20);
    var ls = await page.evaluate(function () { return APP.scene.stats(); });
    ok(gr.ok && ls.cueLoft === true, 'L4 20시 위층 계단 구멍 표시 켜짐');
    var lr = await rectOf(page, '#btn-loft-stair'), limg = await shot(page), lst = lr && region(limg, lr);
    ok(!!lst && lst.bright >= FLOOR.loftBright, 'L4 20시 등불 0 위층 계단 구멍 칸 밝은 화소 ' + (lst ? lst.bright : '없음') + ' ≥ ' + FLOOR.loftBright + ' (예전 0)');
    await at(page, 12);
    ok((await page.evaluate(function () { return APP.scene.stats().cueLoft; })) === false, 'L4 12시 위층 계단 구멍 표시 꺼짐');
    await page.evaluate(function () { return APP.goRoom('attic'); });
    await page.waitForFunction(function () { return APP.scene.stats().view === 'attic'; }, null, { timeout: 30000 });
    await at(page, 22);
    var prog1 = (await page.evaluate(function () { return APP.scene.stats(); })).programs;
    ok(prog1 === prog0, 'L4 위층을 다녀와도 셰이더 프로그램 그대로 (' + prog0 + ' → ' + prog1 + ')');
    await o.ctx.close();

    /* ── L3 20시 · 등불 3 · 맑음: 다락 평균 루마 ── */
    o = await open(browser, 3, { hour: 20, weather: 'clear' }); page = o.page;
    await at(page, 20);
    var rimg = await shot(page), rl = region(rimg, ROOM_BAND);
    ok(rl.mean >= FLOOR.roomL20, 'L3 20시 등불 3 맑음 다락 평균 루마 ' + rl.mean.toFixed(4) + ' ≥ ' + FLOOR.roomL20 + ' (예전 0.117)');
    await o.ctx.close();

    /* ── L5 (11-18) 다락 계단 단추 · 톡해서 걸어갈 때 화면이 따라옴 · 내려오면 계단이 보임 · 방을 옮겨도 방향키가 이어짐 ── */
    o = await open(browser, 8, { hour: 13, weather: 'clear' }); page = o.page;
    var e5 = await page.evaluate(function () {
      var b = document.getElementById('btn-stair'), r = b.getBoundingClientRect(), st = document.getElementById('stick').getBoundingClientRect(), sf = document.getElementById('btn-sofa'), sr = sf && !sf.hidden ? sf.getBoundingClientRect() : null, bx = { width: b.querySelectorAll('*').length }, k = APP.scene.pickAt(r.left + r.width / 2, r.top + r.height / 2);
      function hit(a, c) { return !!c && a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom; }
      return { hidden: b.hidden, spot: b.dataset.spot, side: b.dataset.side, w: r.width, h: r.height, left: r.left, top: r.top, box: bx.width, ico: !!b.querySelector('svg'), stick: hit(r, st), sofa: hit(r, sr), label: b.getAttribute('aria-label'), pe: getComputedStyle(b).pointerEvents, bg: getComputedStyle(b).backgroundColor, pick: k ? k.id : '', sw: document.documentElement.scrollWidth, iw: innerWidth };
    });
    /* 11-21 (주인: "문 근처에 가면 계단 버튼이 떠서 어색해"): 가장자리의 계단 그림 단추는 없다. 계단이 화면 밖인 동안 단추는 왼쪽 가장자리의 안 보이는 칸 (data-spot="key") —
       키보드 · 낭독기만 닿는다 (그림 · 바탕 없음 · 손가락은 못 누른다: 그 자리를 톡 해도 계단이 아니다). 손가락은 화면을 밀어 보이는 계단 그림을 누른다 */
    ok(!e5.hidden && e5.spot === 'key' && e5.w >= 44 && e5.h >= 44 && e5.left >= 0 && e5.left <= 4 && e5.box === 0 && !e5.ico && e5.pe === 'none' && /rgba\(0, 0, 0, 0\)|transparent/.test(e5.bg) && e5.pick !== 'atticStair' && !e5.stick && e5.label === '위층으로' && e5.sw <= e5.iw,
      'L5 360px 기본 구도: 계단이 화면 밖이면 계단 단추는 안 보이는 키보드 칸 (그림 없음 · 손가락은 못 누름 · 스틱과 안 겹침 · 가로 스크롤 없음) ' + JSON.stringify({ spot: e5.spot, at: [e5.left, e5.top], w: e5.w, pe: e5.pe, pick: e5.pick }));
    await page.touchscreen.tap(e5.left + e5.w / 2, e5.top + e5.h / 2); await page.waitForTimeout(900);
    var k5 = await page.evaluate(function () { var m = APP.scene.motion(); return { room: APP.room || '', dq: m.dq, trans: !!m.trans }; });
    ok(!k5.room && k5.dq === '' && !k5.trans, 'L5 안 보이는 칸 자리를 톡 해도 위층으로 가지 않는다 ' + JSON.stringify(k5));
    /* 화면을 오른쪽으로 밀면 (한 손가락) 계단이 보이고 그림 위 단추 (over) 가 된다 → 보이는 디딤판을 톡 */
    await page.waitForTimeout(1200);
    var cdp5 = await page.context().newCDPSession(page);
    await cdp5.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 120, y: 330, id: 0 }] });
    for (var s5 = 1; s5 <= 12; s5++) { await cdp5.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 120 + 15 * s5, y: 330, id: 0 }] }); await page.waitForTimeout(16); }
    await cdp5.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await cdp5.detach(); await page.waitForTimeout(800);
    var v5 = await page.evaluate(function () {
      var b = document.getElementById('btn-stair'), q = b.getBoundingClientRect(), pt = null, n = 0;
      for (var y = q.top + 2; y < q.bottom; y += 4) for (var x = q.left + 2; x < q.right; x += 4) { var k = APP.scene.pickAt(x, y); if (k && k.id === 'atticStair') { n++; if (!pt || x > pt.x) pt = { x: x, y: y }; } }
      return { spot: b.hidden ? 'hidden' : b.dataset.spot, w: q.width, n: n, pt: pt };
    });
    ok(v5.spot === 'over' && v5.w >= 44 && v5.n > 20 && !!v5.pt, 'L5 화면을 밀면 계단이 보이고 (그림 위 단추 · 폭 ' + Math.round(v5.w) + ' px) 디딤판이 눌린다 (' + v5.n + ' 점)');
    await page.touchscreen.tap(v5.pt ? v5.pt.x : 80, v5.pt ? v5.pt.y : 300);
    var w5 = { minX: 1e9, n: 0, up: false };
    for (var i5 = 0; i5 < 150 && !w5.up; i5++) {
      await page.waitForTimeout(80);
      var q5 = await page.evaluate(function () { var p = APP.scene.player(), m = APP.scene.motion(), s = APP.scene.screenOf(p.at[0], 0.6, p.at[2]); return { x: s ? s.x : null, room: APP.room, trans: !!m.trans, dq: m.dq, walking: p.walking }; });
      if (!q5.room && !q5.trans && q5.walking && q5.x !== null) { w5.n++; if (q5.x < w5.minX) w5.minX = q5.x; }
      if (q5.room === 'loft' && !q5.trans && q5.dq === '') w5.up = true;
    }
    ok(w5.up && w5.n > 3 && w5.minX >= 20, 'L5 보이는 계단 톡 → 걸어가 오른다 · 걷는 동안 화면이 따라와 캐릭터가 화면 안 (가장 왼쪽 ' + Math.round(w5.minX) + ' px ≥ 20 · ' + w5.n + ' 프레임)');
    await page.waitForTimeout(700);
    await page.evaluate(function () { return APP.goRoom('attic'); });
    await page.waitForFunction(function () { var m = APP.scene.motion(); return !APP.room && !m.trans && m.dq === ''; }, null, { timeout: 20000 });
    await page.waitForTimeout(1500);
    var d5 = await page.evaluate(function () { var b = document.getElementById('btn-stair'), p = APP.scene.player(), s = APP.scene.screenOf(p.at[0], 0.6, p.at[2]), a = APP.scene.doorAnchors.atticStair; return { spot: b.hidden ? 'hidden' : b.dataset.spot, x: s.x, at: p.at, a: a }; });
    ok(d5.spot === 'over' && d5.x >= 20 && Math.abs(d5.at[0] - d5.a[0]) < 0.05 && Math.abs(d5.at[2] - d5.a[2]) < 0.05, 'L5 위층에서 내려오면 계단 발치에 서고 계단이 화면에 보인다 (단추는 계단 그림 위 · 캐릭터 ' + Math.round(d5.x) + ' px) ' + JSON.stringify({ spot: d5.spot, at: d5.at }));
    /* 방향키를 쥔 채 놀이방 문을 지나면 도착해서 그대로 걷는다 (놓았다 다시 누르지 않아도) */
    await page.evaluate(function () { var a = APP.scene.doorAnchors.atticPlayDoor; APP.scene.debugPlayerAt(a[0] - 0.9, a[2]); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    await page.waitForTimeout(200);
    await page.keyboard.down('ArrowRight'); await page.keyboard.down('ArrowDown');   /* 화면 오른쪽 + 아래 = 월드 +x (문 쪽) */
    var kp5 = await page.waitForFunction(function () { var m = APP.scene.motion(); return APP.room === 'play' && !m.trans && m.dq === '' && APP.scene.playerInputAllowed(); }, null, { timeout: 20000 }).then(function () { return true; }, function () { return false; });
    await page.waitForTimeout(400);
    var k5 = await page.evaluate(function () { var p = APP.scene.player(); return { room: APP.room, input: p.input, walking: p.walking, keys: APP.stick.keys.length }; });
    await page.keyboard.up('ArrowRight'); await page.keyboard.up('ArrowDown'); await page.waitForTimeout(200);
    var k6 = await page.evaluate(function () { return { input: APP.scene.player().input, keys: APP.stick.keys.length }; });
    ok(kp5 && k5.room === 'play' && !!k5.input && k5.walking && k5.keys === 2 && k6.input === null && k6.keys === 0, 'L5 방향키를 쥔 채 놀이방 문을 지나면 도착해서 그대로 걷는다 · 놓으면 멈춘다 ' + JSON.stringify({ arrive: k5, off: k6 }));
    await o.ctx.close();

    /* ── L6 (11-18 검증) 쥔 채로 들어온 문으로 되튀지 않는다 — 60 fps 걸음으로 (느린 프레임에선 안 드러난다): 마당 현관에서 위쪽 (−x−z) 만 쥐고 집에 들어가면
          이어 걷는 방향이 다락 쪽 마당 문 조건 (−z) 에도 맞아, 예전엔 0.2 s 뒤 다시 마당으로 나갔다 ── */
    o = await open(browser, 8, { hour: 13, weather: 'clear' }); page = o.page;
    await page.evaluate(function () { return APP.goRoom('yard'); });
    await page.waitForFunction(function () { var m = APP.scene.motion(); return APP.room === 'yard' && !m.trans && m.dq === ''; }, null, { timeout: 30000 });
    await page.waitForTimeout(500);
    await page.evaluate(function () { APP.scene.debugPlayerAt(0.95, -1.1); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); APP.scene.debugStep(1 / 60); APP.scene.debugStep(1 / 60); });
    await page.keyboard.down('ArrowUp');
    var seq6 = [], last6 = null;
    for (var i6 = 1; i6 <= 420; i6++) {
      var v6 = await page.evaluate(function () { APP.scene.debugStep(1 / 60); return APP.scene.view(); });
      if (v6 !== last6) { seq6.push([v6, i6]); last6 = v6; }
      if (seq6.length >= 3 || (seq6.length === 2 && i6 - seq6[1][1] > 200)) break;
    }
    await page.keyboard.up('ArrowUp');
    ok(seq6.length === 2 && seq6[0][0] === 'yard' && seq6[1][0] === 'attic', 'L6 마당에서 위쪽을 쥔 채 집에 들어가면 다락에 머문다 (다시 마당으로 되튀지 않음 · 60 fps) ' + JSON.stringify(seq6));
    await o.ctx.close();

    /* ── L7 (11-18) 톡 격자 — 계단 디딤판 위 7×5 점 · 뒷벽 문간 (x 1.5~2.4) 위 7×7 점을 화면에 내려 그 자리를 장면에 묻는다 (pickAt: 누르지는 않는다).
          계단이 마당 문 옆 (뒷벽 오른쪽 구석) 이던 때는 계단을 눌러도 마당 문으로 갔다 (다른 세션 점검 J3) → 계단을 왼벽 앞쪽 구석으로 옮긴 뒤 둘이 화면에서 겹치지 않는다.
          뒤에서 보면 (180°) 계단 맨 아래 칸은 소파 등받이에 가려 있다 — 그 두 점은 소파 몫이라 계단 비율의 바닥값은 0.85 ── */
    var grid7 = function () {
      var sc = APP.scene, cv = document.querySelector('canvas'), cr = cv.getBoundingClientRect(), co = cv.parentElement.getBoundingClientRect(), a = sc.doorAnchors.atticStair;
      var X1 = a[0] - 0.32, X0 = X1 - 0.82, Z0 = a[2] - 0.33, Z1 = a[2] + 0.33, TOP = 2.5, sp = [], dp = [], i, j;
      for (i = 0; i < 7; i++) for (j = 0; j < 5; j++) sp.push([X1 - (i + 0.5) * (X1 - X0) / 7, (i + 1) * TOP / 7, Z0 + (j + 0.5) * (Z1 - Z0) / 5]);
      for (i = 0; i < 7; i++) for (j = 0; j < 7; j++) dp.push([1.55 + i * 0.8 / 6, 0.15 + j * 1.2 / 6, -2.5]);
      function tally(pts) { var t = { n: 0, stair: 0, yard: 0, none: 0 }; pts.forEach(function (p) { var s = sc.screenOf(p[0], p[1], p[2]), x = co.left + s.x, y = co.top + s.y; if (x < cr.left + 2 || x > cr.right - 2 || y < cr.top + 2 || y > cr.bottom - 2) return; var k = sc.pickAt(x, y), id = k ? k.id : ''; t.n++; if (id === 'atticStair') t.stair++; else if (id === 'atticYard') t.yard++; else if (!id) t.none++; }); return t; }
      return { stair: tally(sp), door: tally(dp), spot: document.getElementById('btn-stair').dataset.spot || '' };
    };
    o = await open(browser, 8, { hour: 13, weather: 'clear' }); page = o.page;
    var g7 = {};
    for (var y7 of [0, 90, 180]) { await page.evaluate(function (y) { APP.scene.setYaw(y, true); }, y7); await page.waitForTimeout(500); g7[y7] = await page.evaluate(grid7); }
    await o.ctx.close();
    o = await open(browser, 8, { hour: 13, weather: 'clear' }, [412, 915]); page = o.page;
    await page.waitForTimeout(400); var g7w = await page.evaluate(grid7);
    await o.ctx.close();
    var all7 = [g7[0], g7[90], g7[180], g7w];
    ok(all7.every(function (g) { return g.stair.yard === 0 && g.door.stair === 0; }), 'L7 계단 위 톡이 마당 문으로 가는 것 0 · 문간 위 톡이 계단으로 가는 것 0 (360 폭 0° · 90° · 180° · 412 폭 0°) ' + JSON.stringify(all7.map(function (g) { return [g.stair.yard, g.door.stair]; })));
    ok(all7.every(function (g) { return g.door.n > 0 && g.door.yard >= g.door.n * 0.95; }), 'L7 뒷벽 문간 위 톡 → 마당 문 ≥ 95% ' + JSON.stringify(all7.map(function (g) { return g.door.yard + '/' + g.door.n; })));
    ok(g7[90].spot === 'over' && g7[90].stair.n === 35 && g7[90].stair.stair >= 34, 'L7 계단이 온전히 보일 때 (90°) 계단 위 톡 → 계단 ' + g7[90].stair.stair + '/' + g7[90].stair.n + ' (≥ 95%)');
    ok(g7[180].spot === 'key' && g7[180].stair.n >= 10 && g7[180].stair.stair >= g7[180].stair.n * 0.85, 'L7 계단이 가장자리에 걸친 동안 (360 폭 180° · 단추는 안 보이는 키보드 칸) 에도 보이는 계단 위 톡 → 계단 ' + g7[180].stair.stair + '/' + g7[180].stair.n + ' (≥ 85% · 맨 아래 칸은 소파 뒤 — 예전 0)');
    ok(g7w.spot === 'key' && g7w.stair.n >= 5 && g7w.stair.stair === g7w.stair.n, 'L7 412 폭 기본 구도: 왼쪽 가장자리에 걸친 계단 위 톡 → 계단 ' + g7w.stair.stair + '/' + g7w.stair.n + ' (예전 0)');

    /* ── L8 (11-18 시험판) 넓은 바깥 — 주소에 ?wide=1 이 있을 때만. 스틱 값은 화면 축 (오른쪽 +x · 위 +y): 아래 (0, −1) = 월드 (+x, +z) = 앞 모서리 쪽 · (0.707, −0.707) = 월드 +x.
          대각 좌표 s = (x + z)/√2 (화면 아래) · t = (x − z)/√2 (화면 오른쪽). 프레임은 0.1 s 씩 손으로 민다 (소프트웨어 렌더가 밀리지 않게 적게) ── */
    var yardGo = async function (pg) {
      await pg.evaluate(function () { return APP.goRoom('yard'); });
      await pg.waitForFunction(function () { var m = APP.scene.motion(); return APP.room === 'yard' && !m.trans && m.dq === ''; }, null, { timeout: 30000 });
      await pg.waitForTimeout(500);
    };
    var corners8 = async function (pg) {   /* 장면 네 구석의 평균 루마 (위 막대 · 아래 단추 · 조개 표 · 스틱 자리를 피해 조금 안쪽) — 허공은 0.05 아래, 낮의 풀은 0.4 위 */
      var im = await shot(pg); return [[8, 150, 40, 190], [300, 150, 340, 190], [8, 560, 40, 600], [150, 610, 180, 640]].map(function (r) { return +region(im, r).mean.toFixed(3); });
    };
    o = await open(browser, 8, { hour: 13, weather: 'clear' }, null, '&wide=0'); page = o.page;   /* 11-21 7차: 넓은 바깥이 기본 — 예전 마당은 wide=0 일 때만 */
    await yardGo(page);
    var offY = await page.evaluate(function () { var sc = APP.scene, r = []; function p() { var q = sc.pan(); r.push(q.x, q.y); } sc.debugSim(0.1, 2); sc.setYaw(90, true); sc.debugSim(0.05, 3); p(); sc.zoomStep(1); sc.debugSim(0.05, 3); p(); sc.zoomStep(0); sc.setYaw(0, true); sc.debugSim(0.05, 3); p(); return r; });
    ok(offY.length === 6 && offY.every(function (v) { return v === 0; }), 'L8 wide=0 이면 돌려 보기 · 키우기에도 밀기 값은 0 그대로 ' + JSON.stringify(offY));
    var off8 = await page.evaluate(function () { var sc = APP.scene; sc.debugPlayerAt(3.6, 3.6); sc.setPlayerInput({ x: 0, y: -1 }); sc.debugSim(0.1, 30); sc.setPlayerInput(null); sc.debugStep(0.1); return { on: sc.wide().on, at: sc.player().at }; });
    var offC = await corners8(page);
    ok(off8.on === false && off8.at[0] <= 3.96 && off8.at[2] <= 3.96 && Math.min.apply(null, offC) < 0.08, 'L8 wide=0 이면 마당은 예전 그대로: 앞 모서리에서 더 못 나가고 (' + off8.at[0] + ', ' + off8.at[2] + ') 받침 밖은 허공 (구석 루마 ' + JSON.stringify(offC) + ')');
    /* ── L9 (11-18 검증) 마당 어디서 집 문을 톡해도 (playerWalkTo('yardAttic')) 계단 발치를 거쳐 통로로 올라 문 앞에 선다.
          예전엔 길 찾기가 처음 걸리는 상자 하나만 돌아, 왼쪽 절반 · 집 뒤에서는 현관 옆이나 뒷벽에 걸린 채 '도착' 으로 치고 그 자리에서 집 안으로 넘어갔다.
          1.3 m 격자에서 걸어서 설 수 있는 자리만: 여덟 방향으로 세 걸음 나갔다 그대로 되돌아와지는 곳 (장애물 둘레 안에 놓인 자리는 나갈 수만 있고 못 되돌아온다) ── */
    await o.ctx.close();
    o = await open(browser, 8, { hour: 13, weather: 'clear' }); page = o.page;   /* 11-21 7차: 기본 (넓은 바깥) 의 마당 네모에서 */
    await yardGo(page);
    var d9 = await page.evaluate(async function () {
      var sc = APP.scene, A = sc.doorAnchors.yardAttic, rows = [], tick = function () { return new Promise(function (r) { setTimeout(r, 0); }); };
      function stand(x, z) {   /* 두 걸음 (0.33 m) 을 다 나간 방향만 본다 — 벽에 막혀 덜 나간 방향은 되돌아올 때 지나쳐서 가릴 수 없다. 11-24 (갈래 P · 걸음 1.5 배): 세 걸음 → 두 걸음 (3.3 m/s 면 0.05 s 두 번이 예전 세 번과 같은 0.33 m — 세 번이면 0.495 m 라 설 자리가 25 → 5 로 줄었다) */
        var full = 0;
        for (var k = 0; k < 8; k++) {
          var ix = Math.cos(k * Math.PI / 4), iy = Math.sin(k * Math.PI / 4);
          sc.debugPlayerAt(x, z); sc.setPlayerInput(null); sc.debugSim(0.05, 1);   /* 11-22: 빈 입력 한 프레임 — 뛰기 (P 갈래: 0.6 s 넘게 쥐면 5.6 m/s · 11-24 전 3.74) 의 쥔 시간이 방향마다 이어 쌓이지 않게 (쌓이면 나갈 때 · 올 때 걸음새가 달라 되돌아오지 못한다) */
          sc.setPlayerInput({ x: ix, y: iy }); sc.debugSim(0.05, 2); var a = sc.player().at, went = Math.hypot(a[0] - x, a[2] - z);
          sc.setPlayerInput({ x: -ix, y: -iy }); sc.debugSim(0.05, 2); sc.setPlayerInput(null); a = sc.player().at;
          if (went >= 0.3) { full++; if (Math.hypot(a[0] - x, a[2] - z) > 0.05) return false; }
        }
        return full >= 4;
      }
      var spots = [];   /* 설 수 있는 자리를 먼저 다 고른다 — 걸음 사이에 스틱을 넣지 않게 (문 앞에 선 뒤의 스틱 입력은 앱의 문 작업을 부를 수 있다) */
      for (var xi = -3; xi <= 3; xi++) for (var zi = -3; zi <= 3; zi++) {
        var sx = xi * 1.3, sz = zi * 1.3;
        if (sx > -2.7 && sx < 1.6 && sz > -2.5 && sz < 0.4) continue;   /* 집 · 현관 */
        if (stand(sx, sz)) spots.push([sx, sz]);
      }
      for (var si = 0; si < spots.length; si++) {
        var x = spots[si][0], z = spots[si][1];
        sc.debugPlayerAt(x, z); sc.debugSim(0.05, 1);
        var done = null, f = 0, foot = false; sc.playerWalkTo('yardAttic').then(function (q) { done = q; });
        for (; f < 400 && !done; f++) { sc.debugSim(0.05, 1); var p = sc.player().at; if (p[0] > A[0] + 1.0 && Math.abs(p[2] - A[2]) < 0.36) foot = true; if (f % 8 === 7) await tick(); }
        await tick();
        var e = sc.player().at; rows.push([+x.toFixed(1), +z.toFixed(1), +(f * 0.05).toFixed(1), +Math.hypot(e[0] - A[0], e[2] - A[2]).toFixed(2), foot]);
      }
      return rows;
    });
    var miss9 = d9.filter(function (q) { return q[3] > 0.1 || !q[4]; }), left9 = d9.filter(function (q) { return q[0] <= 0; }).length, back9 = d9.filter(function (q) { return q[0] < -2.65 && q[1] < 0.4; }).length;
    ok(d9.length >= 20 && left9 >= 8 && back9 >= 1 && miss9.length === 0 && Math.max.apply(null, d9.map(function (q) { return q[2]; })) <= 9,
      'L9 마당 ' + d9.length + ' 자리 (왼쪽 절반 ' + left9 + ' · 집 뒤 ' + back9 + ') 어디서 집 문을 톡해도 계단 발치를 거쳐 문 앞에 선다 (가장 긴 걸음 ' + Math.max.apply(null, d9.map(function (q) { return q[2]; })) + ' s' + (miss9.length ? ' · 못 닿은 자리 [x, z, 초, 남은 m, 발치] ' + JSON.stringify(miss9) : '') + ')');
    /* 집 뒤 (현관 통로와 같은 z 띠) 에서 서쪽 (−x) 으로 밀어도 집 안으로 넘어가지 않는다 — 문 조건에 x 아래 끝이 없어 넘어갔다 (스틱 (−0.707, 0.707) = 월드 −x) */
    var b9 = await page.evaluate(async function () {
      var sc = APP.scene, A = sc.doorAnchors.yardAttic;
      sc.debugPlayerAt(-3.3, A[2] - 0.2); sc.debugSim(0.05, 2);
      sc.setPlayerInput({ x: -0.707, y: 0.707 }); sc.debugSim(0.05, 12); var mid = sc.playerInputAllowed(); sc.setPlayerInput(null); sc.debugSim(0.05, 4);
      await new Promise(function (r) { setTimeout(r, 50); }); sc.debugSim(0.05, 10);
      return { mid: mid, allowed: sc.playerInputAllowed(), view: sc.view(), room: APP.room, at: sc.player().at.map(function (v) { return +v.toFixed(2); }) };
    });
    ok(b9.mid && b9.allowed && b9.view === 'yard' && b9.room === 'yard' && b9.at[0] < -3.3, 'L9 집 뒤에서 서쪽으로 밀어도 집 안으로 넘어가지 않는다 (문 작업 없음 · 그대로 마당 ' + JSON.stringify(b9) + ')');
    await o.ctx.close();
    o = await open(browser, 8, { hour: 13, weather: 'clear' }); page = o.page;
    await yardGo(page);
    var homeC = await corners8(page);
    var w8 = await page.evaluate(function () {
      var sc = APP.scene, K = Math.SQRT1_2, r = { on: sc.wide().on, S1: sc.wide().S1, T: sc.wide().T }, st0 = sc.stats();
      function push(x, y, n) { sc.setPlayerInput({ x: x, y: y }); sc.debugSim(0.1, n); sc.setPlayerInput(null); sc.debugStep(0.1); return sc.player().at; }   /* 걷는 동안은 그리지 않고 민다 (debugSim) · 멈춘 뒤 한 프레임만 그린다 */
      function st(a) { return [+((a[0] + a[2]) * K).toFixed(2), +((a[0] - a[2]) * K).toFixed(2)]; }
      function scr() { var a = sc.player().at, q = sc.screenOf(a[0], 0.6, a[2]); return [Math.round(q.x), Math.round(q.y)]; }
      r.calls0 = st0.calls; r.prog0 = st0.programs;
      sc.debugPlayerAt(3.6, 1.0); r.fence = push(0.707, -0.707, 25);                       /* 오른쪽 변의 울타리로 민다 → 마당 안 */
      sc.debugPlayerAt(3.6, 3.6); r.out = st(push(0, -1, 50)); r.outScr = scr();          /* 앞 모서리의 문으로 나가 길을 따라 6 m */
      sc.debugPlayerAt(16 * K, 16 * K); sc.wideFocus();                                     /* 11-22: 옆으로 밀기는 늘 같은 자리 (s 16 · t 0) 에서 — 5 s 쥐면 뛰기 (P 갈래) 로 s 24 까지 가서 길가 소품 (V 갈래) 에 걸린다 */
      r.side = st(push(1, 0, 45)); r.sideScr = scr();                                      /* 띠의 오른쪽 끝까지 */
      sc.debugPlayerAt(57 * K, 57 * K); sc.wideFocus(); r.end = st(push(0, -1, 30)); r.endScr = scr();    /* 11-21 7차: 길은 바다까지 — 물가 (s 57 에서 아래로 6 m 를 밀어도 S1 에서 선다) */
      var p0 = scr(); sc.setYaw(120, true); sc.debugSim(0.1, 3); sc.debugStep(0.1); r.turn = [p0, scr()]; sc.setYaw(0, true); sc.debugSim(0.1, 3); sc.debugStep(0.1); r.back = scr();
      var st1 = sc.stats(); r.calls1 = st1.calls; r.prog1 = st1.programs; r.trees = sc.wide().trees; r.vh = innerHeight; r.vw = innerWidth;
      return r;
    });
    var pathC = await corners8(page);
    ok(w8.on === true && Math.min.apply(null, homeC) > 0.25 && Math.min.apply(null, pathC) > 0.25, 'L8 넓은 바깥: 땅 · 바다가 화면 네 구석까지 (집 앞 ' + JSON.stringify(homeC) + ' · 물가 ' + JSON.stringify(pathC) + ' — 허공이면 0.05 아래)');
    ok(w8.fence[0] <= 3.96, 'L8 울타리는 못 지나간다 (오른쪽 변으로 밀어도 x ' + w8.fence[0] + ' ≤ 3.95)');
    ok(w8.out[0] > 10 && Math.abs(w8.out[1]) < 0.3 && w8.outScr[1] > 90 && w8.outScr[1] < w8.vh - 230, 'L8 앞 모서리의 문으로 나가 길을 걷는다 (s ' + w8.out[0] + ' · t ' + w8.out[1] + ') · 화면이 따라와 캐릭터가 단추들 위에 (y ' + w8.outScr[1] + ')');
    ok(w8.side[1] <= w8.T + 0.02 && w8.side[1] > w8.T - 0.2 && w8.sideScr[0] > 20 && w8.sideScr[0] < w8.vw - 20, 'L8 문 밖 띠의 옆 끝에서 멈춘다 (t ' + w8.side[1] + ' ≤ ' + w8.T + ') · 캐릭터는 화면 안 (x ' + w8.sideScr[0] + ')');
    ok(w8.end[0] <= w8.S1 + 0.02 && w8.end[0] > w8.S1 - 0.3 && w8.endScr[1] > 90 && w8.endScr[1] < w8.vh - 230, 'L8 물가에서 멈춘다 (s ' + w8.end[0] + ' ≤ ' + w8.S1 + ') · 캐릭터가 단추들 위에 (y ' + w8.endScr[1] + ')');
    ok(Math.abs(w8.turn[0][0] - w8.turn[1][0]) <= 8 && Math.abs(w8.turn[0][1] - w8.turn[1][1]) <= 8 && Math.abs(w8.turn[0][0] - w8.back[0]) <= 8 && Math.abs(w8.turn[0][1] - w8.back[1]) <= 8, 'L8 길 끝에서 돌려 봐도 (120° · 다시 0°) 캐릭터는 화면 그 자리 ' + JSON.stringify(w8.turn) + ' → ' + JSON.stringify(w8.back));
    ok(w8.calls1 <= 150 && w8.prog1 === w8.prog0 && w8.trees.every(function (t) { return t[0] < t[1]; }), 'L8 드로우콜 ' + w8.calls0 + ' → ' + w8.calls1 + ' (≤ 150) · 셰이더 프로그램 그대로 (' + w8.prog0 + ') · 숲은 보이는 나무만 ' + JSON.stringify(w8.trees));
    /* 11-19 (검증): 길 끝 (울타리 밖 멀리) 에서 집 문으로 — 걷지 않고 바로 풀리고, 앱의 goRoom (집 문 단추 · '산책 갈래?' 가 타는 길) 은 모의 시간 2 s 안에 다락.
       예전엔 울타리 문을 거쳐 11 초를 혼자 걸었고 그동안 입력이 막혔다. 끝나면 다시 마당으로 (장면 루프가 멈춰 있어 손으로 민다) */
    var far8 = await page.evaluate(async function () {
      var sc = APP.scene, r = {}, tick = function () { return new Promise(function (q) { setTimeout(q, 0); }); };
      var p0 = sc.player().at, far = null, ff = 0, A = sc.doorAnchors.yardAttic; sc.playerWalkTo('yardAttic').then(function (q) { far = q; }); await tick();
      for (; ff < 10 && !far; ff++) { sc.debugSim(0.1, 1); await tick(); }   /* 11-21 7차: 걷지 않고 0.3 s 페이드 (빠른 이동과 같은) 로 문 앞에 선 뒤 풀린다 */
      r.far = far; r.farSec = +(ff * 0.1).toFixed(1); r.moved = Math.hypot(sc.player().at[0] - A[0], sc.player().at[2] - A[2]); r.walking = sc.player().walking; r.from = Math.hypot(p0[0] - A[0], p0[2] - A[2]);
      sc.debugPlayerAt(57 * Math.SQRT1_2, 57 * Math.SQRT1_2); sc.debugSim(0.1, 1);   /* 다시 물가에서: 앱의 길 (goRoom) 도 같은 페이드를 탄다 */
      var res = null, f = 0; APP.goRoom('attic').then(function (q) { res = q; }); await tick();
      for (; f < 60 && !(res && sc.view() === 'attic' && sc.playerInputAllowed()); f++) { sc.debugSim(0.1, 1); await tick(); }
      r.go = { res: res, sec: +(f * 0.1).toFixed(1), view: sc.view(), room: APP.room || '', allowed: sc.playerInputAllowed() };
      var back = null; APP.goRoom('yard').then(function (q) { back = q; }); await tick();
      for (var j = 0; j < 100 && !back; j++) { sc.debugSim(0.1, 1); await tick(); }
      sc.debugSim(0.1, 6); await tick(); r.back = !!(back && back.ok) && APP.room === 'yard';
      return r;
    });
    ok(!!far8.far && far8.far.ok === true && far8.far.walked === false && far8.from > 40 && far8.moved < 0.05 && far8.farSec <= 0.5 && !far8.walking, 'L8 물가 (집 문에서 ' + far8.from.toFixed(1) + ' m) 에서 집 문으로: 걷지 않고 ' + far8.farSec + ' s 페이드로 문 앞에 선 뒤 풀린다 ' + JSON.stringify(far8.far));
    ok(!!far8.go.res && far8.go.res.ok === true && far8.go.view === 'attic' && !far8.go.room && far8.go.allowed && far8.go.sec <= 2 && far8.back, 'L8 물가에서 앱의 goRoom("attic"): 모의 시간 ' + far8.go.sec + ' s (≤ 2 — 예전 11 s) 안에 다락 · 입력이 돌아온다 · 다시 마당으로 ' + JSON.stringify(far8.go));
    var in8 = await page.evaluate(async function () {   /* 울타리 문 바로 밖 (s 6.5) 에서 집 문 앵커로 걸어가라고 하면 앞 모서리의 문을 거쳐 현관 문 앞까지 (11-19: 멀리서는 걷지 않는다 — 위) */
      var sc = APP.scene, done = false, minGate = 9;
      sc.debugPlayerAt(6.5 * Math.SQRT1_2, 6.5 * Math.SQRT1_2); sc.debugSim(0.1, 1);
      sc.playerWalkTo('yardAttic').then(function (q) { done = !!q && q.ok === true && q.walked === true; });   /* 걸어서 닿았을 때만 */
      for (var i = 0; i < 420 && !done; i++) { sc.debugSim(0.1, 1); var a = sc.player().at; if (a[0] > 3.96 || a[2] > 3.96) { if (a[0] > 3.96 && a[0] < 4.6) minGate = Math.min(minGate, a[2]); if (a[2] > 3.96 && a[2] < 4.6) minGate = Math.min(minGate, a[0]); } await new Promise(function (r) { setTimeout(r, 0); }); }
      return { done: done, at: sc.player().at, a: sc.doorAnchors.yardAttic, minGate: +minGate.toFixed(2), gate: sc.wide().gate };
    });
    ok(in8.done && Math.abs(in8.at[0] - in8.a[0]) < 0.1 && Math.abs(in8.at[2] - in8.a[2]) < 0.1 && in8.minGate > in8.gate + 0.2, 'L8 문 밖에서 집 문으로: 울타리 문을 거쳐 (울타리 줄을 넘은 자리 ' + in8.minGate + ' > 문 기둥 ' + in8.gate + ') 현관 문 앞에 선다 ' + JSON.stringify(in8.at));
    await o.ctx.close();
    /* L8 (11-18 검증) 높은 화면 (768×1024) 에서 길 끝에 서도 화면 아래가 허공이 아니다 — 카메라가 타깃에서 24 m 일 땐 near 평면이 s ≈ 30 에서 땅을 잘라 아래 28 px 가 허공이었다
       (위의 '땅이 화면 네 구석까지' 는 360×740 만 잰다). 장면 아래 끝에서 위로: 11 열 가운데 6 열 넘게 허공 (voidAt) 인 줄의 높이 */
    /* ── L10 (11-21 7차 갈래 W) 바깥 한 장: 집 문에서 물가까지 ──
       허공: 맵의 다섯 자리 (집 앞 · 숲길 · 마을 · 광장 · 물가) × 네 각 (0° · 90° · 180° · 270°) 에서 장면 어디에도 허공 픽셀이 없다 (11 × 15 눈금 — 360×740 과 768×1024).
       예전 카메라는 세로로 민 만큼 높이도 내려가 s 55 쯤에서 땅 밑으로 들어갔다 → 넓은 바깥에선 땅과 나란히 움직인다 */
    var voidScan = function () {
      var sc = APP.scene, K = Math.SQRT1_2, r = document.getElementById('scene3d').getBoundingClientRect(), out = [];
      [[0, 0, 'home'], [12, 0, 'road'], [29, 1.5, 'village'], [42, -7, 'plaza'], [59, 11, 'beach']].forEach(function (pt) {
        [0, 90, 180, 270].forEach(function (yw) {
          if (pt[2] !== 'home') sc.debugPlayerAt((pt[0] + pt[1]) * K, (pt[0] - pt[1]) * K);
          sc.setYaw(yw, true); sc.debugSim(0.1, 1); sc.wideFocus(); sc.setPlayerInput({ x: 0, y: 0.01 }); sc.debugSim(0.1, 12); sc.setPlayerInput(null); sc.debugSim(0.1, 3); sc.debugStep(0.1);
          var n = 0, a = sc.player().at, q = sc.screenOf(a[0], 0.6, a[2]);
          for (var iy = 0; iy <= 14; iy++) for (var ix = 0; ix <= 10; ix++) if (sc.voidAt(r.left + 3 + (r.width - 6) * ix / 10, r.top + 3 + (r.height - 6) * iy / 14)) n++;
          out.push([pt[2], yw, n, Math.round(q.x), Math.round(q.y), sc.stats().calls, sc.stats().programs]);
        });
      });
      sc.setYaw(0, true); sc.debugSim(0.1, 3);
      return { rows: out, w: Math.round(r.width), h: Math.round(r.height), prog0: sc.stats().programs };
    };
    var voidOk = function (v, name) {
      var bad = v.rows.filter(function (q) { return q[2] > 0; }), off = v.rows.filter(function (q) { return q[0] !== 'home' && (q[3] < 30 || q[3] > v.w - 30 || q[4] < 60 || q[4] > v.h - 60); }), mc = Math.max.apply(null, v.rows.map(function (q) { return q[5]; }));
      ok(v.rows.length === 20 && bad.length === 0, 'L10 ' + name + ': 다섯 자리 × 네 각 어디에도 허공 픽셀이 없다' + (bad.length ? ' — [자리, 각, 허공 눈금] ' + JSON.stringify(bad.map(function (q) { return q.slice(0, 3); })) : ''));
      ok(off.length === 0, 'L10 ' + name + ': 어느 자리 · 각에서도 캐릭터가 화면 안 (가장자리에서 30 · 60 px 넘게)' + (off.length ? ' — ' + JSON.stringify(off) : ''));
      ok(mc <= 150 && v.rows.every(function (q) { return q[6] === v.rows[0][6]; }), 'L10 ' + name + ': 드로우콜 가장 많은 곳 ' + mc + ' (≤ 150) · 셰이더 프로그램 어디서나 ' + v.rows[0][6] + ' — [자리, 콜] ' + JSON.stringify(v.rows.filter(function (q) { return q[1] === 0; }).map(function (q) { return [q[0], q[5]]; })));
    };
    o = await open(browser, 8, { hour: 13, weather: 'clear' }, [768, 1024]); page = o.page;
    await yardGo(page);
    voidOk(await page.evaluate(voidScan), '768×1024');
    await o.ctx.close();
    o = await open(browser, 8, { hour: 13, weather: 'clear' }); page = o.page;
    /* 등록부 (WIDE_REG): 마당을 짓기 전에 넣은 builder 가 한 번 불리고, 자리 · 부딪힘 · 구간 · 프레임이 읽힌다 (갈래 V 가 채우는 길 그대로) */
    await page.evaluate(function () {
      var R = APP.scene.wideReg, K = Math.SQRT1_2; window.__reg = { built: 0, frames: 0, clicks: 0 };
      var b = document.createElement('button'); b.id = 'btn-w-test'; b.className = 'scene-spot'; b.hidden = true; b.setAttribute('aria-label', '시험'); document.getElementById('scene').appendChild(b); b.addEventListener('click', function () { window.__reg.clicks++; });
      R.builders.push(function (g) { window.__reg.built++; window.__reg.group = !!(g && g.isGroup); window.__reg.seg = { visible: true }; R.segments.push({ s0: 40, s1: 44, obj: window.__reg.seg }); });
      R.spots.push({ key: 'wtest', btn: 'btn-w-test', x: 25 * K, y: 0.8, z: 25 * K, r: 0.5 });
      R.boxes.push([27 * K - 0.5, 27 * K - 0.5, 27 * K + 0.5, 27 * K + 0.5]);   /* 길 한가운데 (s 27 · t 0) 의 1 m 상자 */
      R.frame.push(function (dt, now) { if (dt >= 0 && now > 0) window.__reg.frames++; });
    });
    await yardGo(page);
    voidOk(await page.evaluate(voidScan), '360×740');
    var reg = await page.evaluate(function () {
      var sc = APP.scene, K = Math.SQRT1_2, G = window.__reg, r = { built: G.built, group: G.group, frames: G.frames, segHome: null };
      function push(x, y, n) { sc.setPlayerInput({ x: x, y: y }); sc.debugSim(0.1, n); sc.setPlayerInput(null); sc.debugStep(0.1); return sc.player().at; }
      sc.debugPlayerAt(1.9, 0.5); sc.wideFocus(); push(0, 0.01, 4); r.segHome = G.seg.visible;
      sc.debugPlayerAt(36 * K, 36 * K); sc.wideFocus(); push(0, 0.01, 4); r.segNear = G.seg.visible;
      sc.debugPlayerAt(23.6 * K, 23.6 * K); sc.wideFocus(); push(0, 0.01, 4);
      var b = document.getElementById('btn-w-test'), q = b.getBoundingClientRect(); r.btn = [b.hidden, Math.round(q.left + q.width / 2), Math.round(q.top + q.height / 2), b.dataset.spot];
      var pk = sc.pickAt(q.left + q.width / 2, q.top + q.height / 2); r.pick = pk && pk.id;
      return r;
    });
    await page.touchscreen.tap(reg.btn[1], reg.btn[2]); await page.waitForTimeout(200);
    var regClicks = await page.evaluate(function () { return window.__reg.clicks; });
    var reg2 = await page.evaluate(function () {
      var sc = APP.scene, K = Math.SQRT1_2, r = {};
      var gap = 9, a; sc.setPlayerInput({ x: 0.05, y: -1 });   /* 상자로 걸어 든다 — 비껴 돌아가도 상자 (+ 몸 0.25) 안으로는 못 든다 */
      for (var f = 0; f < 40; f++) { sc.debugSim(0.1, 1); a = sc.player().at; gap = Math.min(gap, Math.max(Math.abs(a[0] - 27 * K), Math.abs(a[2] - 27 * K))); }
      sc.setPlayerInput(null); sc.debugStep(0.1); r.gap = +gap.toFixed(3); r.past = +((a[0] + a[2]) * K).toFixed(2); r.cols = sc.wideMap().cols;
      return r;
    });
    ok(reg.built === 1 && reg.group === true && reg.frames > 10, 'L10 등록부: builder 는 마당을 지을 때 한 번 (' + reg.built + ') 마당 그룹을 받고 · frame 은 마당이 보이는 프레임마다 (' + reg.frames + ')');
    ok(reg.segHome === false && reg.segNear === true, 'L10 등록부: 구간 (s 40~44) 은 집 앞에선 숨고 (' + reg.segHome + ') 가까이 가면 보인다 (' + reg.segNear + ')');
    ok(reg.btn[0] === false && reg.btn[3] === 'over' && reg.pick === 'wtest' && regClicks === 1, 'L10 등록부: 자리 위에 단추가 놓이고 (' + JSON.stringify(reg.btn) + ') 그림 위 톡이 단추를 한 번 누른다 (' + regClicks + ')');
    ok(reg2.cols[0] >= 1 && reg2.gap >= 0.749 && reg2.past > 28, 'L10 등록부: 길 한가운데 넣은 상자를 뚫지 못하고 비껴 지나간다 (상자 가운데까지 가장 가까이 ' + reg2.gap + ' m ≥ 0.75 · 지나서 s ' + reg2.past + ')');
    /* 문에서 물가까지 걸어갔다 온다 (스틱 아래로 · 위로 — 표지판 둘은 비껴 간다) · 빠른 이동 셋은 걷는 곳 안에 선다 · 조개는 켠 것만 보이고 멀면 걸어간 뒤 눌린다 */
    var trip = await page.evaluate(async function () {
      var sc = APP.scene, K = Math.SQRT1_2, r = {}, tick = function () { return new Promise(function (q) { setTimeout(q, 0); }); }, M = sc.wideMap();
      function st(a) { return [+((a[0] + a[2]) * K).toFixed(2), +((a[0] - a[2]) * K).toFixed(2)]; }
      function inside(a) { var s = (a[0] + a[2]) * K, t = (a[0] - a[2]) * K; return (Math.abs(a[0]) <= 3.951 && Math.abs(a[2]) <= 3.951) || M.areas.some(function (A) { return s >= A[0] - 1e-3 && s <= A[1] + 1e-3 && t >= A[2] - 1e-3 && t <= A[3] + 1e-3; }); }
      sc.wideReg.boxes.length = 0;   /* 위에서 넣은 시험 상자는 치운다 */
      sc.debugPlayerAt(3.6, 3.6); sc.setPlayerInput({ x: 0.06, y: -1 }); var f = 0, areas = {};
      for (; f < 700 && st(sc.player().at)[0] < 59.6; f++) { sc.debugSim(0.1, 1); areas[sc.area()] = 1; }
      r.down = st(sc.player().at); r.downSec = +(f * 0.1).toFixed(1); r.areas = Object.keys(areas); r.y = sc.groundY(sc.player().at[0], sc.player().at[2]);
      sc.setPlayerInput({ x: -0.06, y: 1 }); for (f = 0; f < 700 && st(sc.player().at)[0] > 5.4; f++) sc.debugSim(0.1, 1);
      sc.setPlayerInput(null); sc.debugSim(0.1, 2); r.up = st(sc.player().at); r.upSec = +(f * 0.1).toFixed(1);
      r.go = [];
      for (var pl of ['beach', 'village', 'home']) {
        var res = null, g = 0; APP.goPlace(pl).then(function (q) { res = q; }); await tick();
        for (; g < 20 && res === null; g++) { sc.debugSim(0.05, 1); await tick(); }
        sc.debugSim(0.05, 2); var a = sc.player().at, q = sc.screenOf(a[0], 0.6, a[2]);
        r.go.push([pl, res, +(g * 0.05).toFixed(2), st(a), inside(a), sc.area(), Math.round(q.x), Math.round(q.y)]);
      }
      r.vw = innerWidth; r.vh = innerHeight;
      r.none = Array.prototype.filter.call(document.querySelectorAll('[id^=btn-beach-shell-]'), function (b) { return !b.hidden; }).length;
      sc.beachShells([1, 3]); sc.debugPlayerAt(52 * K + 2 * K, 52 * K - 2 * K); sc.wideFocus(); sc.setPlayerInput({ x: 0, y: 0.01 }); sc.debugSim(0.1, 12); sc.setPlayerInput(null); sc.debugStep(0.1);
      r.on = sc.wideMap().shellOn; r.near1 = sc.beachShellNear(1);
      var b1 = document.getElementById('btn-beach-shell-1'); r.b1 = b1 ? b1.hidden : null; r.b0 = document.getElementById('btn-beach-shell-0').hidden;
      window.__shell = 0; b1.addEventListener('click', function () { window.__shell++; });
      b1.click(); await tick(); r.clickFar = window.__shell;   /* 2.4 m 밖: 누름은 삼키고 걸어간다 */
      for (var h = 0; h < 80 && !window.__shell; h++) { sc.debugSim(0.05, 1); await tick(); }
      await tick(); r.clickNear = window.__shell; r.near2 = sc.beachShellNear(1); r.walkSec = +(h * 0.05).toFixed(2);
      sc.beachShells([]); sc.debugSim(0.1, 2); r.off = document.getElementById('btn-beach-shell-1').hidden;
      return r;
    });
    ok(trip.down[0] >= 59.6 && trip.downSec < 60 && Math.abs(trip.y + 0.6) < 1e-6 && ['yard', 'road', 'village', 'plaza', 'beach'].every(function (a) { return trip.areas.indexOf(a) >= 0; }),
      'L10 울타리 문에서 물가까지 걸어간다 (s ' + trip.down[0] + ' · ' + trip.downSec + ' s · 지난 곳 ' + trip.areas.join(' → ') + ' · 모래 높이 ' + trip.y + ')');
    ok(trip.up[0] <= 5.6 && trip.upSec < 60, 'L10 물가에서 울타리 문까지 걸어 돌아온다 (s ' + trip.up[0] + ' · ' + trip.upSec + ' s)');
    ok(trip.go.length === 3 && trip.go.every(function (g) { return g[1] === true && g[2] <= 0.4 && g[4] === true && Math.abs(g[6] - trip.vw / 2) < 40 && g[7] > 90 && g[7] < trip.vh - 230; }) && trip.go[0][5] === 'beach' && trip.go[1][5] === 'village' && trip.go[2][5] === 'road',
      'L10 빠른 이동 (APP.goPlace) 셋: 0.4 s 안에 걷는 곳 안에 서고 화면이 따라온다 — [곳, 됨, 초, (s, t), 안, 구역, 화면 x, y] ' + JSON.stringify(trip.go));
    ok(trip.none === 0 && JSON.stringify(trip.on) === '[1,3]' && trip.b1 === false && trip.b0 === true && trip.off === true, 'L10 조개: 켜기 전엔 없고 · 켠 것 (1 · 3) 만 단추가 보이고 · 끄면 사라진다');
    ok(trip.near1 === false && trip.clickFar === 0 && trip.clickNear === 1 && trip.near2 === true, 'L10 조개: 멀리서 (1.5 m 밖) 누르면 먼저 걸어가고 (' + trip.walkSec + ' s) 곁에서 한 번 눌린다 (' + trip.clickFar + ' → ' + trip.clickNear + ')');
    /* 시드 막걷기 20 만 프레임 (1/30 s · 여덟 출발점 × 2.5 만): 어느 프레임에도 걷는 곳 (마당 네모 + 네모 여럿) 밖이 아니다 · 부두 · 카페 마루 · 광장 가장자리까지 다 밟는다 */
    var rw = await page.evaluate(async function () {
      var sc = APP.scene, K = Math.SQRT1_2, M = sc.wideMap(), seed = 20261121, out = 0, worst = null, n = 0, seen = {}, tick = function () { return new Promise(function (q) { setTimeout(q, 0); }); };
      function rnd() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
      var starts = [[3, 0], [10, 1], [25, -2], [33, 5], [42, 6], [47.5, 0], [55, -10], [60, 7]];   /* 마을 길 (±2.2) · 카페 마루 · 부두 안에서도 출발 */
      for (var si = 0; si < starts.length; si++) {
        sc.debugPlayerAt((starts[si][0] + starts[si][1]) * K, (starts[si][0] - starts[si][1]) * K);
        for (var f = 0; f < 25000; f++) {
          if (f % 24 === 0) { var a = rnd() * Math.PI * 2, m = 0.4 + rnd() * 0.6; sc.setPlayerInput({ x: Math.cos(a) * m, y: Math.sin(a) * m }); }
          sc.debugSim(1 / 30, 1); n++;
          var p = sc.player().at, s = (p[0] + p[2]) * K, t = (p[0] - p[2]) * K, k = -1;
          var inYard = Math.abs(p[0]) <= 3.951 && Math.abs(p[2]) <= 3.951;
          for (var i = 0; i < M.areas.length && k < 0; i++) { var A = M.areas[i]; if (s >= A[0] - 1e-3 && s <= A[1] + 1e-3 && t >= A[2] - 1e-3 && t <= A[3] + 1e-3) k = i; }
          if (inYard) seen.yard = 1; else if (k >= 0) seen[k] = 1; else { out++; if (!worst) worst = [si, f, +s.toFixed(3), +t.toFixed(3)]; }
          if (f % 5000 === 4999) await tick();
        }
      }
      sc.setPlayerInput(null); sc.debugSim(0.1, 2);
      return { n: n, out: out, worst: worst, seen: Object.keys(seen).sort() };
    });
    ok(rw.n === 200000 && rw.out === 0 && rw.seen.length === 8, 'L10 막걷기 ' + rw.n + ' 프레임: 걷는 곳 밖으로 나간 프레임 ' + rw.out + (rw.worst ? ' (처음: [출발, 프레임, s, t] ' + JSON.stringify(rw.worst) + ')' : '') + ' · 밟은 곳 ' + rw.seen.join(' '));
    await o.ctx.close();
    /* 표지판 → 빠른 이동 창 (#travel-pick): 진짜 톡 · 진짜 프레임으로. 칩은 그림만 (글자 0 · title 없음) · 선 곳의 칩은 숨김 · Esc 는 닫고 표지판 단추로 돌아온다 · 고르면 그곳에 선다 */
    o = await open(browser, 8, { hour: 13, weather: 'clear' }); page = o.page;
    await yardGo(page);
    await page.evaluate(function () { var sc = APP.scene, K = Math.SQRT1_2; sc.debugPlayerAt(37.5 * K, 37.5 * K); sc.wideFocus(); });
    await page.waitForTimeout(500);
    var sg = await page.evaluate(function () { var b = document.getElementById('btn-sign-1'), r = b.getBoundingClientRect(); return [b.hidden, r.left + r.width / 2, r.top + r.height / 2, b.getAttribute('aria-label'), b.hasAttribute('title')]; });
    await page.touchscreen.tap(sg[1], sg[2]); await page.waitForTimeout(400);
    var dl = await page.evaluate(function () {
      var d = document.getElementById('travel-pick'), dpr = devicePixelRatio || 1;
      return { open: d.open, text: (d.innerText || '').trim(), titles: d.querySelectorAll('[title]').length, chips: Array.prototype.map.call(d.querySelectorAll('button[data-place]'), function (b) { var r = b.getBoundingClientRect(), c = b.querySelector('canvas').getBoundingClientRect(); return [b.getAttribute('aria-label'), b.hidden, Math.round(r.width), +(c.width * dpr / 16).toFixed(3), r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight]; }) };
    });
    var seen = dl.chips.filter(function (c) { return !c[1]; });
    ok(sg[0] === false && sg[3] === '표지판' && sg[4] === false && dl.open === true, 'L10 표지판 (마을) 을 톡하면 빠른 이동 창이 열린다');
    ok(dl.text === '' && dl.titles === 0 && seen.length === 2 && seen[0][0] === '집' && seen[1][0] === '바닷가' && seen.every(function (c) { return c[2] >= 44 && c[3] === Math.round(c[3]) && c[4]; }),
      'L10 빠른 이동 창: 보이는 글자 0 · title 0 · 선 곳 (마을) 은 숨기고 칩 둘 (집 · 바닷가) · 누르는 곳 ≥ 44 px · 그림 한 칸 = 정수 기기 px · 화면 안 ' + JSON.stringify(dl.chips));
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    var esc = await page.evaluate(function () { return [document.getElementById('travel-pick').open, document.activeElement && document.activeElement.id, APP.scene.area()]; });
    ok(esc[0] === false && esc[1] === 'btn-sign-1' && esc[2] === 'village', 'L10 Esc 는 창을 닫고 표지판 단추로 돌아온다 (아무 데도 안 간다) ' + JSON.stringify(esc));
    /* 12-11 (트랙 C): 6차 점검의 '칩 사이 틈을 손가락으로 톡 하면 옆 칩이 열린다'. 크롬 터치 보정은 틈에 떨어진 톡을 옆 칩으로 옮겨 붙이고
       click 의 clientX·clientY 까지 그 칩 안으로 옮긴다 → 앱은 pointerup 의 손가락 자리로 칩을 고른다. 틈 톡은 아무 곳도 열지 않는다 */
    await page.waitForTimeout(700); await page.touchscreen.tap(sg[1], sg[2]); await page.waitForTimeout(400);
    var gap = await page.evaluate(function () {
      var d = document.getElementById('travel-pick'), cs = Array.prototype.filter.call(d.querySelectorAll('button[data-place]'), function (b) { return !b.hidden; }).map(function (b) { var r = b.getBoundingClientRect(); return { p: b.getAttribute('data-place'), l: r.left, t: r.top, r: r.right, b: r.bottom }; });
      if (d.open !== true || cs.length < 2) return null;
      return { x: (cs[0].r + cs[1].l) / 2, y: (cs[0].t + cs[0].b) / 2, w: +(cs[1].l - cs[0].r).toFixed(1), at: cs.map(function (c) { return c.p; }) };
    });
    if (gap) { await page.touchscreen.tap(gap.x, gap.y); await page.waitForTimeout(800); }
    var gt = await page.evaluate(function () { return { open: document.getElementById('travel-pick').open, area: APP.scene.area() }; });
    ok(gap && gap.w >= 8 && gt.open === false && gt.area === 'village',
      'L10 칩 사이 틈 (' + (gap ? gap.w + ' px · ' + gap.at.join(' · ') : '없음') + ') 을 손가락으로 톡 해도 옆 칩이 열리지 않는다 (창만 닫히고 마을 그대로) ' + JSON.stringify(gt));
    await page.waitForTimeout(700); await page.touchscreen.tap(sg[1], sg[2]); await page.waitForTimeout(400);
    var recap = await page.evaluate(function () { return document.getElementById('travel-pick').open; });
    ok(recap === true, 'L10 틈 톡으로 닫힌 뒤 다시 열린다');
    await page.click('#travel-pick button[data-place="beach"]'); await page.waitForTimeout(900);
    var went = await page.evaluate(function () { var sc = APP.scene, a = sc.player().at, q = sc.screenOf(a[0], 0.6, a[2]), raw = localStorage.getItem('ppolppol_v2'); return { open: document.getElementById('travel-pick').open, area: sc.area(), s: +((a[0] + a[2]) * Math.SQRT1_2).toFixed(2), x: Math.round(q.x), fade: sc.wideMap().jump, save: !!raw && JSON.parse(raw).octopus.name === '뚜루', go: getComputedStyle(document.getElementById('btn-go')).visibility }; });
    ok(went.open === false && went.area === 'beach' && Math.abs(went.s - 51.5) < 0.01 && Math.abs(went.x - 180) < 40 && went.fade === false && went.save && went.go === 'visible', 'L10 칩 (바닷가) 을 고르면 창이 닫히고 바닷가 표지판 곁에 선다 · 큰 단추가 돌아온다 · 저장은 그대로 ' + JSON.stringify(went));
    await o.ctx.close();
    /* 돌려 본 뒤 (11-18 검증): 돌려 보기가 맞춘 밀기 값을 경계가 품는다 → 빈 땅 톡 · 키우기 · 손 떼기에서 화면이 띠 경계 안으로 덜컥 돌아가지 않는다.
       마당에 막 들어선 집 앞에서 가장 크다 (예전: 90° 에서 톡 44 px · 키우기 0.82 m / 두 손가락 135° 를 천천히 — 이동 하나에 프레임 둘 — 돌리면 13 px 흐르고 떼면 32 px 더) */
    o = await open(browser, 8, { hour: 13, weather: 'clear' }); page = o.page;
    await yardGo(page);
    var t8 = await page.evaluate(function () {
      var sc = APP.scene;
      window.__scr8 = function () { var a = sc.player().at, r = document.getElementById('scene3d').getBoundingClientRect(), q = sc.screenOf(a[0], 0.6, a[2]); return [Math.round(r.left + q.x), Math.round(r.top + q.y)]; };   /* 캐릭터의 화면 자리 (클라이언트 px) */
      sc.debugSim(0.1, 3); var p0 = window.__scr8(); sc.setYaw(90, true); sc.debugSim(0.05, 3); var p1 = window.__scr8(), hit = null;
      [[-70, -60], [70, -60], [-90, 30], [90, 30], [0, -110], [0, 100]].forEach(function (d) {   /* 캐릭터 둘레의 빈 땅 (톡해도 아무 일 없는 곳) */
        var x = p1[0] + d[0], y = p1[1] + d[1], e = document.elementFromPoint(x, y);
        if (!hit && e && /scene3d-canvas/.test(String(e.className)) && !sc.pickAt(x, y)) hit = [x, y];
      });
      return { p0: p0, p1: p1, hit: hit };
    });
    if (t8.hit) await page.touchscreen.tap(t8.hit[0], t8.hit[1]);
    var u8 = await page.evaluate(function () {
      var sc = APP.scene; sc.debugSim(0.05, 12);
      var p2 = window.__scr8(), a = sc.pan(); sc.zoomStep(1); sc.debugSim(0.05, 4); var b = sc.pan();
      sc.zoomStep(0); sc.setYaw(0, true); sc.debugSim(0.05, 4);
      return { p2: p2, m0: [+(a.x / a.n).toFixed(3), +(a.y / a.n).toFixed(3)], m1: [+(b.x / b.n).toFixed(3), +(b.y / b.n).toFixed(3)], p4: window.__scr8() };
    });
    var near8 = function (a, b, d) { return Math.abs(a[0] - b[0]) <= d && Math.abs(a[1] - b[1]) <= d; };
    ok(!!t8.hit && near8(t8.p0, t8.p1, 8) && near8(t8.p1, u8.p2, 8) && near8(u8.m0, u8.m1, 0.08) && near8(t8.p0, u8.p4, 8),
      'L8 돌려 본 뒤 (90°) 빈 땅 톡 · 키우기에도 화면이 덜컥 돌아가지 않는다: 캐릭터 ' + JSON.stringify(t8.p0) + ' → 돌림 ' + JSON.stringify(t8.p1) + ' → 톡 ' + JSON.stringify(u8.p2) + ' (±8 px) · 밀기 ' + JSON.stringify(u8.m0) + ' → 키움 ' + JSON.stringify(u8.m1) + ' m (±0.08) · 다시 0° ' + JSON.stringify(u8.p4));
    var cdp8 = await page.context().newCDPSession(page);
    var fin8 = function (a) { var t = a * Math.PI / 180; return [{ x: 180 + 90 * Math.cos(t), y: 300 + 90 * Math.sin(t), id: 0 }, { x: 180 - 90 * Math.cos(t), y: 300 - 90 * Math.sin(t), id: 1 }]; };   /* 두 손가락이 원을 따라 돈다 (거리 그대로 — 핀치 아님) */
    var q8 = await page.evaluate(function () { var sc = APP.scene; sc.recenter(); sc.debugSim(0.1, 5); return window.__scr8(); }), dev8 = 0, last8 = q8;   /* 밀기 0 · 기본 구도에서 다시 (위 검사가 남긴 자리와 무관하게) */
    await cdp8.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fin8(20) });
    for (var i8 = 1; i8 <= 45; i8++) {
      await cdp8.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fin8(20 + 135 * i8 / 45) });
      last8 = await page.evaluate(function () { APP.scene.debugSim(0.04, 2); return window.__scr8(); });   /* 이동 하나에 프레임 둘 = 각이 안 바뀐 프레임이 사이에 낀다 */
      dev8 = Math.max(dev8, Math.abs(last8[0] - q8[0]), Math.abs(last8[1] - q8[1]));
    }
    await page.waitForTimeout(120);   /* 80 ms 넘게 멈췄다 뗀다 → 돌기 관성 없음 */
    await cdp8.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp8.detach();
    var end8 = await page.evaluate(function () { var sc = APP.scene; sc.debugSim(0.05, 12); return { p: window.__scr8(), yaw: sc.yawInfo().shown }; });
    ok(end8.yaw > 100 && dev8 <= 4 && near8(last8, end8.p, 8), 'L8 두 손가락으로 천천히 돌리고 (' + end8.yaw + '°) 떼도 캐릭터는 화면 그 자리: 돌리는 동안 가장 멀리 ' + dev8 + ' px (≤ 4) · 떼기 직전 ' + JSON.stringify(last8) + ' → 뗀 뒤 ' + JSON.stringify(end8.p) + ' (±8 px)');
    await o.ctx.close();
    /* ── L11 (11-22 7차 계약 C9) 걸어 들어가는 방: 등록부의 방 하나로 들어가 걷고 · 자리를 톡하고 · 나온다. 방은 방 배율 · 점광 둘 (프로그램 그대로) · 60 콜 안 ── */
    o = await open(browser, 8, { hour: 13, weather: 'clear' }); page = o.page;
    await yardGo(page);
    var rm = await page.evaluate(async function () {
      var sc = APP.scene, K = Math.SQRT1_2, r = {}, tick = function () { return new Promise(function (q) { setTimeout(q, 0); }); };
      async function run(p, n) { var v = null, f = 0; p.then(function (q) { v = q; }); await tick(); for (; f < (n || 200) && v === null; f++) { sc.debugSim(0.05, 1); await tick(); } sc.debugSim(0.05, 2); await tick(); return [v, +(f * 0.05).toFixed(2)]; }
      window.__room = { ev: [], clicks: 0, built: 0, frames: 0 }; document.addEventListener('ppol:room', function (e) { window.__room.ev.push(e.detail.key); });
      var b = document.createElement('button'); b.id = 'btn-w-room'; b.className = 'scene-spot'; b.hidden = true; b.setAttribute('aria-label', '시험'); document.getElementById('scene').appendChild(b); b.addEventListener('click', function () { window.__room.clicks++; });
      sc.roomReg.wtest = { half: [3.0, 2.6], wallH: 2.3, door: [2.6, 0.8], pushOut: false,   /* 바닥 끝까지 미는 검사가 문 밖으로 나가지 않게 (문 자리에서 밀면 나가기는 따로) */ outside: [24.8, -2.1], boxes: [[-0.5, -0.5, 0.5, 0.5]], circles: [[-1.8, 1.4, 0.3]],
        spots: [{ key: 'room.wtest.a', btn: 'btn-w-room', x: -2.6, y: 0.9, z: -1.2, r: 0.4, stand: [-2.0, -1.2] }], build: function (g, kit) { window.__room.built++; window.__room.kit = !!(g && g.isGroup && kit && kit.mesh && kit.box && kit.flower); kit.mesh([{ g: kit.box(1, 0.8, 1), m: kit.M(0, 0.4, 0), c: kit.PAL.paper[1] }]); }, frame: function (dt, t) { if (dt >= 0 && t > 0) window.__room.frames++; } };
      r.none = (await run(sc.enterRoom('nope'), 5))[0];
      sc.debugPlayerAt(27 * K, 27 * K); sc.debugSim(0.05, 3); var st0 = sc.stats(); r.n0 = sc.pan().n; r.prog0 = st0.programs;
      var en = await run(APP.goInside('wtest'), 300); r.enter = en; r.inside = APP.inside; r.room = APP.room; r.view = sc.view(); r.sceneIn = sc.inRoom(); r.n1 = sc.pan().n; r.allowed = sc.playerInputAllowed();
      sc.debugStep(0.05); var st1 = sc.stats(); r.calls = st1.calls; r.prog1 = st1.programs; r.at0 = sc.player().at; r.slots = sc.roomSlots('wtest'); r.ds = document.getElementById('scene3d').dataset.inside;
      r.focus = sc.roomFocus(-2.6, -1.2); sc.debugSim(0.05, 10); var pf = sc.project(-2.6, 1.0, -1.2); r.focusAt = [Math.round(pf.x), Math.round(pf.y)]; sc.zoomTo ? 0 : 0;
      var pc = sc.project(0, 0, 0), pa = sc.screenOf(0, 0, 0); r.proj = [Math.round(pc.x), Math.round(pc.y), Math.round(pa.x), Math.round(pa.y), innerWidth, innerHeight];
      function push(x, y, n) { sc.setPlayerInput({ x: x, y: y }); sc.debugSim(0.05, n); sc.setPlayerInput(null); sc.debugSim(0.05, 1); return sc.player().at; }
      var ext = [0, 0, 0, 0]; [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7]].forEach(function (d) { var a = push(d[0], d[1], 80); ext[0] = Math.min(ext[0], a[0]); ext[1] = Math.max(ext[1], a[0]); ext[2] = Math.min(ext[2], a[2]); ext[3] = Math.max(ext[3], a[2]); });
      r.ext = ext.map(function (v) { return +v.toFixed(2); });
      sc.debugPlayerAt(2.0, 0); var gap = 9; sc.setPlayerInput({ x: -0.707, y: 0.707 }); for (var f = 0; f < 60; f++) { sc.debugSim(0.05, 1); var a2 = sc.player().at; gap = Math.min(gap, Math.max(Math.abs(a2[0]), Math.abs(a2[2]))); } sc.setPlayerInput(null); r.gap = +gap.toFixed(3);
      sc.debugPlayerAt(1.5, 1.5); sc.debugSim(0.05, 2); sc.debugStep(0.05);
      var q = b.getBoundingClientRect(); r.btn = [b.hidden, b.dataset.spot, Math.round(q.left + q.width / 2), Math.round(q.top + q.height / 2)]; var pk = sc.pickAt(q.left + q.width / 2, q.top + q.height / 2); r.pick = pk && pk.id;
      sc.debugPlayerAt(2.6, 2.2); sc.debugSim(0.05, 30); sc.debugStep(0.05); var pe = sc.project(-2.6, 0.9, -1.2); r.edge = [Math.round(pe.x), b.hidden];   /* 자리 가운데가 화면 밖이면 단추도 숨는다 */
      sc.debugPlayerAt(1.5, 1.5); sc.debugSim(0.05, 30); sc.debugStep(0.05);
      r.walkStart = sc.roomSpotGo('btn-w-room'); r.c0 = window.__room.clicks;
      for (f = 0; f < 200 && !window.__room.clicks; f++) { sc.debugSim(0.05, 1); await tick(); } await tick(); r.c1 = window.__room.clicks; r.stand = sc.player().at; r.frames = window.__room.frames;
      var out = await run(APP.goOutside(), 300); r.leave = out; r.inside2 = APP.inside; r.view2 = sc.view(); r.n2 = sc.pan().n; var a3 = sc.player().at; r.back = [+((a3[0] + a3[2]) * K).toFixed(2), +((a3[0] - a3[2]) * K).toFixed(2)]; r.area = sc.area(); r.allowed2 = sc.playerInputAllowed(); r.prog2 = sc.stats().programs;
      var sq = sc.screenOf(a3[0], 0.6, a3[2]); r.scr = [Math.round(sq.x), Math.round(sq.y)];
      r.again = (await run(APP.goInside('wtest'), 300))[0]; r.built = window.__room.built; r.kit = window.__room.kit;
      var home = await run(APP.goRoom('attic'), 400); r.home = [home[0] && home[0].ok, sc.view(), APP.room || '', APP.inside, home[1]]; r.ev = window.__room.ev;
      return r;
    });
    ok(rm.none && rm.none.ok === false && rm.none.reason === 'none' && rm.enter[0] === true && rm.inside === 'wtest' && rm.sceneIn === 'wtest' && rm.room === 'inside' && rm.view === 'inside' && rm.ds === 'wtest' && rm.allowed === true, 'L11 방으로 들어간다 (APP.goInside → ' + rm.enter[0] + ' · ' + rm.enter[1] + ' s · APP.inside ' + rm.inside + ' · 장소 ' + rm.view + ') · 없는 방은 none');
    ok(rm.n0 === 18 && rm.n1 === 38 && rm.n2 === 18 && rm.prog1 === rm.prog0 && rm.prog2 === rm.prog0 && rm.calls <= 60, 'L11 방 안은 방 배율 (m 당 ' + rm.n0 + ' → ' + rm.n1 + ' → 나오면 ' + rm.n2 + ' 아트px) · 셰이더 프로그램 그대로 (' + rm.prog0 + ') · 방 ' + rm.calls + ' 콜 (≤ 60)');
    ok(rm.ext[0] >= -2.651 && rm.ext[1] <= 2.651 && rm.ext[2] >= -2.251 && rm.ext[3] <= 2.251 && rm.ext[0] < -2.5 && rm.ext[1] > 2.5 && rm.ext[2] < -2.1 && rm.ext[3] > 2.1 && rm.gap >= 0.749, 'L11 방 안 걸음은 바닥 안 (x ' + rm.ext[0] + ' ~ ' + rm.ext[1] + ' · z ' + rm.ext[2] + ' ~ ' + rm.ext[3] + ') · 가운데 상자는 못 뚫는다 (가장 가까이 ' + rm.gap + ' m ≥ 0.75)');
    ok(rm.btn[0] === false && rm.btn[1] === 'over' && rm.pick === 'room.wtest.a' && (rm.edge[0] >= 0 || rm.edge[1] === true) && rm.walkStart === true && rm.c0 === 0 && rm.c1 === 1 && Math.hypot(rm.stand[0] + 2.0, rm.stand[2] + 1.2) < 0.1 && rm.frames > 10, 'L11 방 안의 자리: 단추가 그림 위에 놓이고 (가운데가 화면 밖이면 숨고 ' + JSON.stringify(rm.edge) + ') · 멀리서 누르면 설 자리 (' + rm.stand[0] + ', ' + rm.stand[2] + ') 로 걸어간 뒤 한 번 눌린다 · frame 콜백 ' + rm.frames);
    ok(Math.abs(rm.proj[0] - rm.proj[2]) <= 1 && Math.abs(rm.proj[1] - rm.proj[3]) <= 1 && rm.proj[0] > 0 && rm.proj[0] < rm.proj[4] && rm.proj[1] > 0 && rm.proj[1] < rm.proj[5] && rm.slots && rm.slots.half[0] === 3 && !!rm.slots.spots['room.wtest.a'] && rm.slots.built === true, 'L11 scene.project 는 방 좌표를 #scene 안 px 로 (' + rm.proj.slice(0, 2) + ') · roomSlots 가 치수와 자리를 돌려준다');
    ok(rm.focus === true && rm.focusAt[0] > 20 && rm.focusAt[0] < rm.proj[4] - 20 && rm.focusAt[1] > 60 && rm.focusAt[1] < rm.proj[5] * 0.55, 'L11 roomFocus: 방 구석의 자리가 화면 위쪽 절반 안에 온다 ' + JSON.stringify(rm.focusAt));
    ok(rm.leave[0] === true && rm.inside2 === null && rm.view2 === 'yard' && rm.area === 'village' && Math.abs(rm.back[0] - 24.8) < 0.05 && Math.abs(rm.back[1] + 2.1) < 0.05 && rm.allowed2 === true && Math.abs(rm.scr[0] - 180) < 40 && rm.scr[1] > 90, 'L11 나오면 들어간 문 밖 (s ' + rm.back[0] + ' · t ' + rm.back[1] + ') 에 서고 화면이 따라온다 ' + JSON.stringify(rm.scr) + ' (' + rm.leave[1] + ' s)');
    ok(rm.again === true && rm.built === 1 && rm.kit === true && rm.home[0] === true && rm.home[1] === 'attic' && !rm.home[2] && rm.home[3] === null && JSON.stringify(rm.ev) === '["wtest",null,"wtest",null]', 'L11 다시 들어가도 build 는 한 번 · 방 안에서 집으로 (goRoom attic) = 먼저 나온 뒤 다락 (' + rm.home[4] + ' s) · ppol:room 사건 ' + JSON.stringify(rm.ev));
    await o.ctx.close();
    /* ── L12 (7차 다섯째 바퀴 갈래 W) 뛸 때 화면이 안 흔들린다 (주인: "뛸 때 화면이 같이 흔들려 울렁거려") ──
       마당 길 · 마을 지그재그 · 다락에서 스틱으로 뛰고 (버벅이는 폰처럼 0.1 s 프레임을 섞어) 프레임마다 camTrace 를 잰다.
       ① 그려진 캐릭터의 화면 자리가 앞뒤로 떨지 않는다 (방향이 뒤집힌 횟수 — 예전엔 프레임마다 0 · 1 아트px 를 오갔다)
       ② 카메라 (반올림 전 밀기) 의 가속이 부드럽다 (2차 차분) ③ 뛰다 서도 카메라가 한 프레임에 2 아트px 넘게 튀지 않는다 ── */
    o = await open(browser, 8, { hour: 13, weather: 'clear' }); page = o.page;
    await yardGo(page);
    var sh = await page.evaluate(async function () {
      var sc = APP.scene, K = Math.SQRT1_2, tick = function () { return new Promise(function (q) { setTimeout(q, 0); }); }, out = {};
      async function pump(p) { var v = null, f = 0; p.then(function (q) { v = q; }, function () { v = false; }); await tick(); for (; f < 300 && v === null; f++) { sc.debugSim(0.05, 1); await tick(); } return v; }
      async function trial(name, setup, input, n, dts) {
        setup(); sc.setPlayerInput(null); sc.debugSim(1 / 60, 90); var R = [];
        for (var f = 0; f < n + 90; f++) { var dt = f < n && dts ? dts(f) : 1 / 60; sc.setPlayerInput(f < n ? input(f) : null); sc.debugSim(dt, 1); var c = sc.camTrace(); c.dt = dt; R.push(c); if (f % 40 === 39) await tick(); }
        var flips = 0, back = 0, acc = 0, stopStep = 0, run = R.some(function (c) { return c.run; });
        function quick(key) {   /* 한 칸 갔다가 4 프레임 안에 거꾸로 한 칸 = 떨림 (방향을 틀어 천천히 돌아오는 건 안 센다) */
          var m = 0; for (var k = 0; k < 2; k++) { var ls = 0, lf = -99; for (var f = 1; f < R.length; f++) { var d = R[f][key][k] - R[f - 1][key][k], s = d > 0.5 ? 1 : d < -0.5 ? -1 : 0; if (!s) continue; if (ls && s !== ls && f - lf <= 4) m++; ls = s; lf = f; } } return m;
        }
        flips = quick('pl'); back = quick('cam');
        for (f = 2; f < R.length; f++) for (var k = 0; k < 2; k++) acc = Math.max(acc, Math.abs((R[f].pan[k] - R[f - 1].pan[k]) / (R[f].dt * 60) - (R[f - 1].pan[k] - R[f - 2].pan[k]) / (R[f - 1].dt * 60)));   /* 속도 (아트px / 60분의 1 초) 의 프레임 사이 변화 — 버벅인 프레임도 같은 잣대 */
        for (f = n + 1; f < R.length; f++) stopStep = Math.max(stopStep, Math.abs(R[f].cam[0] - R[f - 1].cam[0]), Math.abs(R[f].cam[1] - R[f - 1].cam[1]));
        var lo = [9, 9], hi = [-9, -9];
        for (var w = 0; w < n; w++) for (var kw = 0; kw < 2; kw++) { lo[kw] = Math.min(lo[kw], R[w].pl[kw]); hi[kw] = Math.max(hi[kw], R[w].pl[kw]); }
        out[name] = { flips: flips, back: back, acc: +acc.toFixed(2), stop: +stopStep.toFixed(2), run: run, rest: R[R.length - 1].mode, spread: [Math.round(hi[0] - lo[0]), Math.round(hi[1] - lo[1])] };
      }
      await trial('yard', function () { sc.debugPlayerAt(6 * K, 6 * K); sc.wideFocus(); }, function () { return { x: 0, y: -1 }; }, 150, function (f) { return f % 9 === 4 ? 0.1 : 1 / 60; });
      await trial('village', function () { sc.debugPlayerAt(25 * K, 25 * K); sc.wideFocus(); }, function (f) { return f % 60 < 30 ? { x: 0.7, y: -0.7 } : { x: -0.7, y: -0.7 }; }, 180);
      await pump(APP.goRoom('attic')); sc.debugSim(0.05, 20);
      await trial('attic', function () { sc.debugPlayerAt(2.6, -0.6); }, function (f) { return f < 55 ? { x: -1, y: 0 } : { x: 1, y: 0 }; }, 110);   /* 11-24 (갈래 P · 걸음 1.5 배): 가구에 안 닿는 줄에서 잰다 — 예전 길 (80 프레임씩 비스듬히) 은 빨라진 걸음으로 상자 모서리와 뒷벽에 닿아, 미끄러지기 시작할 때 · 벗어날 때의 진짜 방향 틀기가 떨림으로 세어졌다 (3 번). 카메라는 그때도 0 번 */
      sc.zoomStep(6); sc.debugSim(0.05, 10);   /* 12-12: 2× — 아트px 한 칸이 절반이라 같은 뛰기에 프레임당 픽셀이 두 배 (뛸 때 화면 흔들림이 가장 크던 자리) */
      await trial('yardZoom', function () { sc.debugPlayerAt(6 * K, 6 * K); sc.wideFocus(); }, function () { return { x: 0, y: -1 }; }, 150, function (f) { return f % 2 ? 1 / 30 : 1 / 60; });
      sc.zoomStep(0); sc.debugSim(0.05, 10);
      return out;
    });
    ['yard', 'village', 'attic'].forEach(function (k) { var v = sh[k], lim = k === 'village' ? 8 : 2;   /* 마을은 0.5 s 마다 방향을 튼다 (여섯 번) — 틀 때 한 번씩까지 (고치기 전 같은 길 100 번 남짓) */
      ok(v && v.flips <= lim && v.back <= 2 && v.acc <= 1.5 && v.stop <= 2 && v.rest === '', 'L12 ' + k + ' 뛰기: 캐릭터 화면 떨림 ' + (v && v.flips) + ' 번 (≤ ' + lim + ' — 예전 수십 번) · 땅 떨림 ' + (v && v.back) + ' 번 (≤ 2) · 카메라 가속 최대 ' + (v && v.acc) + ' 아트px/프레임² (≤ 1.5) · 서고 나서 한 프레임 ' + (v && v.stop) + ' 아트px (≤ 2) · 쉬면 멈춤 ' + JSON.stringify(v)); });
    var vz = sh.yardZoom;
    ok(vz && vz.flips <= 2 && vz.back <= 2 && vz.acc <= 1.5 && vz.stop <= 2 && vz.rest === '', 'L12 yardZoom (2× · 30 fps) 뛰기: 캐릭터 화면 떨림 ' + (vz && vz.flips) + ' 번 (≤ 2) · 땅 떨림 ' + (vz && vz.back) + ' 번 (≤ 2) · 카메라 가속 최대 ' + (vz && vz.acc) + ' 아트px/프레임² (≤ 1.5) · 서고 나서 한 프레임 ' + (vz && vz.stop) + ' 아트px (≤ 2) · 쉬면 멈춤 ' + JSON.stringify(vz));   /* 12-12: 아트px 한 칸이 절반인 2× · 30 fps — 프레임당 픽셀이 가장 큰 자리 (캐릭터가 화면에서 움직인 폭은 함께 적는다) */
    ok(sh.yard.run && sh.village.run, 'L12 시험이 실제로 뛰었다 (스틱 0.6 s 넘게)');
    await o.ctx.close();
    /* ── L13 (7차 다섯째 바퀴 갈래 W · 갈래 V 알림) 숲길 · 광장 집 문을 누르면 서는 자리까지 걸어가 들어간다 ──
       예전: 숲길 집 1 문 바로 앞 그루터기 + 울타리 밖에선 장애물을 돌지 않는 걸음 → 문 2 m 앞에서 섰다 (건너편에서 누르면 20 s 넘게 끼었다).
       18 시 (집 문어가 집에 있어 문이 열림) · 앱과 같은 길 (단추 → villageGo → enterRoom) */
    o = await open(browser, 8, { hour: 18, weather: 'clear' }); page = o.page;
    await yardGo(page);
    var dr = await page.evaluate(async function () {
      var sc = APP.scene, K = Math.SQRT1_2, tick = function () { return new Promise(function (q) { setTimeout(q, 0); }); }, out = [];
      if (typeof VILLAGE === 'undefined' || !VILLAGE.DOORS) return null;
      function st() { var a = sc.player().at; return [(a[0] + a[2]) * K, (a[0] - a[2]) * K]; }
      var D = {}; VILLAGE.DOORS.forEach(function (d) { D[d.btn] = d; });
      var CASES = [['btn-in-home-1', [8, 0]], ['btn-in-home-1', [16, 0]], ['btn-in-home-1', [12, 2.5]], ['btn-in-home-1', [16, 2.6]], ['btn-in-home-4', [12, -2.5]], ['btn-in-home-4', [16, -2.6]], ['btn-in-home-3', [38, 0]], ['btn-in-salon', [44, -4]]];
      for (var c = 0; c < CASES.length; c++) {
        var btn = CASES[c][0], s0 = CASES[c][1], d = D[btn]; if (!d) { out.push([btn, 'no door']); continue; }
        sc.debugPlayerAt((s0[0] + s0[1]) * K, (s0[0] - s0[1]) * K); sc.wideFocus(); sc.debugSim(0.05, 10);
        document.getElementById(btn).click(); var f = 0, end = st();
        for (; f < 160 && !sc.inRoom(); f++) { sc.debugSim(0.05, 1); if (!sc.inRoom()) end = st(); if (f % 20 === 19) await tick(); }
        out.push([btn, s0, !!sc.inRoom(), +(f * 0.05).toFixed(2), +Math.hypot(end[0] - d.stand[0], end[1] - d.stand[1]).toFixed(2)]);
        if (sc.inRoom()) {
          for (var i = 0; i < 40; i++) { sc.debugSim(0.05, 1); if (i % 10 === 9) await tick(); }
          for (var tries = 0; tries < 5 && sc.inRoom(); tries++) { var lv = null; APP.goOutside().then(function (q) { lv = q; }); for (i = 0; i < 200 && (lv === null || sc.inRoom()); i++) { sc.debugSim(0.05, 1); await tick(); } }
          sc.debugSim(0.05, 10);
        }
      }
      return out;
    });
    if (dr === null) ok(true, 'L13 마을 없음 — 건너뜀');
    else { var bad13 = dr.filter(function (q) { return !(q[2] === true && q[3] <= 6 && q[4] <= 0.2); });
      ok(bad13.length === 0, 'L13 집 문 넷 · 출발 자리 ' + dr.length + ' 곳: 서는 자리 (20 cm 안) 까지 걸어가 6 s 안에 들어간다 — [단추, 출발 (s, t), 들어감, 초, 서는 자리까지 m] ' + JSON.stringify(bad13.length ? bad13 : dr.map(function (q) { return [q[0].replace('btn-in-', ''), q[3], q[4]]; }))); }
    await o.ctx.close();
    /* ── L14 (7차 다섯째 바퀴 갈래 W · 주인 11-24 '길 찾기 + 막히면 폴짝') 문어가 가구를 뚫고 걷지 않는다 ──
       프레임마다 (1/60 s) 문어 가운데에서 가구 발자국까지의 틈 < 0.15 m 인데 몸이 그 가구 키보다 낮으면 '뚫음'.
       ① 소파 · 상자로 문을 둘러싼 배치에서 출발 의식 (예전: 소파 · 상자를 뚫고 문으로) ② 문어 둘레로 가구를 바짝 붙인 뒤 문으로 ③ 가구 모드로 옮긴 소파 (칸 지도를 다시 짓는다) ④ 위층 거울로 */
    o = await open(browser, 8, { hour: 13, weather: 'clear' }); page = o.page;
    var nv = await page.evaluate(async function () {
      var sc = APP.scene, tick = function () { return new Promise(function (q) { setTimeout(q, 0); }); }, out = {};
      async function pump(p, n) { var v = null, f = 0; p.then(function (q) { v = q; }, function () { v = false; }); await tick(); for (; f < (n || 300) && v === null; f++) { sc.debugSim(0.05, 1); await tick(); } return v; }
      function rd(x, z, b) { var dx = Math.max(b[0] - x, 0, x - b[1]), dz = Math.max(b[2] - z, 0, z - b[3]); return Math.hypot(dx, dz); }
      async function watch(act, frames) {
        var B = sc.octNav().rects || [], bad = 0, minC = 9, maxHop = 0, fr = 0, done = false, p = act(); if (p && p.then) p.then(function () { done = true; });
        for (; fr < frames && !done; fr++) {
          sc.debugSim(1 / 60, 1); var o2 = sc.octNav(); if (!o2.attic && !o2.up) break;
          B.forEach(function (r) { if (r[5]) return; var d = rd(o2.at[0], o2.at[2], r); if (d < minC) minC = d; if (d < 0.15 && o2.hop < r[4]) bad++; }); maxHop = Math.max(maxHop, o2.hop);
          if (fr % 60 === 59) await tick();
        }
        return { bad: bad, minC: +minC.toFixed(3), hop: +maxHop.toFixed(2), frames: fr, last: sc.octNav().last };
      }
      var DEF = { sofa: [-1.9, 2.0, 0, 1], crate: [2.0, -0.75, 0, 1] };
      /* ④ 위층 먼저 (의식이 남기 전에) */
      sc.setLayout(DEF); sc.debugSim(1 / 60, 2); sc.jumpTo('center'); sc.debugSim(1 / 60, 2);
      await pump(APP.goRoom('loft'), 200); sc.debugSim(0.05, 20);
      out.loftUp = sc.octNav().up; out.loft = out.loftUp ? await watch(function () { return sc.moveTo('salon'); }, 600) : null;
      await pump(APP.goRoom('attic'), 200); sc.debugSim(0.05, 20);
      /* ② 문어 둘레로 가구를 바짝 (저장된 배치를 불러온 것처럼 — 가구 모드는 문어 몸 둘레엔 못 놓는다) */
      sc.setLayout(DEF); sc.debugSim(1 / 60, 2); sc.jumpTo('center'); sc.debugSim(1 / 60, 2);
      var c0 = sc.octNav().at; sc.setLayout({ sofa: [c0[0] - 0.7, c0[2], 0, 1], crate: [c0[0] + 0.8, c0[2] - 0.3, 90, 1] }); sc.debugSim(1 / 60, 2);
      out.tight = sc.octNav().rects.filter(function (r) { return !r[5]; }).map(function (r) { return +rd(c0[0], c0[2], r).toFixed(2); });
      out.gap = await watch(function () { return sc.moveTo('door'); }, 900);
      /* ③ 가구 모드: 소파를 골라 방향키로 네 칸 옮기고 저장 → 칸 지도를 다시 짓고 그 둘레로 */
      sc.setLayout(DEF); sc.debugSim(1 / 60, 2); sc.jumpTo('window'); sc.debugSim(1 / 60, 2); sc.octNav([0, 0], [1, 1]);
      var b0 = sc.octNav().builds, k0 = JSON.stringify(sc.octNav().rects);
      out.fm = sc.furnMode(true); sc.furnSelect('crate'); var moved = 0, tries = [[0, -1], [0, -1], [0, -1], [0, -1], [0, -1], [0, -1], [0, -1], [1, 0]];   /* 상자를 창가 → 문 곧은 길 위로 (방향키 (0, −1) = 바닥 −x · (1, 0) = −z) */
      for (var i = 0; i < tries.length; i++) if (sc.furnNudge(tries[i][0], tries[i][1])) moved++; sc.furnSave(); sc.debugSim(1 / 60, 2);
      out.moved = moved; out.fmLayout = sc.layout().crate;
      out.fmWalk = await watch(function () { return sc.moveTo('door'); }, 900);
      out.rebuilt = sc.octNav().builds > b0 && JSON.stringify(sc.octNav().rects) !== k0;
      /* ⑤ 막힌 주머니 (가구 모드로 놓을 수 있는 배치 — 소파를 왼벽 가운데 · 상자를 뒷벽 왼쪽): 상자 옆 자리가 소파 · 상자 · 벽 사이에 갇힌다 (예전: 길이 없어 상자를 뚫고 곧장) */
      sc.setLayout({ sofa: [-1.92, -0.5, 0, 1], crate: [-0.6, -1.9, 0, 1] }); sc.debugSim(1 / 60, 2); sc.jumpTo('crate'); sc.debugSim(1 / 60, 2); out.pocketAt = sc.octNav().at;
      out.pocket = await watch(function () { return sc.moveTo('door'); }, 900);
      /* ⑥ 계단 곁 (가구 모드 규칙 안 — 작게 돌린 소파 · 크게 한 상자를 계단 앞에): 예전 자리 정하기는 계단을 몰라 상자 옆 자리가 계단 발치 0.06 m 에 놓였고 길이 없어 소파를 뚫었다 */
      sc.setLayout({ sofa: [-1.75, 2.0, 90, 0.7], crate: [0, 2.75, 0, 1.4] }); sc.debugSim(1 / 60, 2); sc.jumpTo('window'); sc.debugSim(1 / 60, 2);
      out.stairTo = await watch(function () { return sc.moveTo('crate'); }, 900); out.stairAt = sc.octNav().at;
      out.stairBack = await watch(function () { return sc.moveTo('window'); }, 900);
      /* ⑦ 먼 돌아가기 (리드 11-24 — '막히면 폴짝' 의 '막힘' 을 '너무 먼 돌아가기' 까지): 가구 모드 규칙 안 배치 (1.3 배 소파 · 1.5 배 상자) 에서 판자 자리 → 문 (곧은 거리 1.6 m) —
         상자와 뒷벽 사이 통로를 지도가 막아, 예전엔 방을 한 바퀴 (10.8 m · 9 s) 돌아 걸었다 → 가장 낮은 것부터 넘어 보고 1 s 넘게 빠른 폴짝 길 */
      sc.setLayout({ sofa: [0.75, 0.75, 0, 1.3], crate: [0.5, -1, 0, 1.5] }); sc.debugSim(1 / 60, 2); sc.jumpTo('board'); sc.debugSim(1 / 60, 2);
      out.detour = await watch(function () { return sc.moveTo('door'); }, 900);
      /* ① 문을 둘러싼 배치 (가구 모드 규칙 안 — 문 앞 금지 구역 둘레: 상자를 왼쪽 · 소파를 돌려 크게 앞을 막고 오른쪽 벽까지) 에서 출발 */
      sc.setLayout({ crate: [0.78, -1.95, 0, 1], sofa: [2.2, -1.09, 90, 1.2] }); sc.debugSim(1 / 60, 2); sc.jumpTo('center'); sc.debugSim(1 / 60, 2);
      out.depart = await watch(function () { return sc.departCeremony(); }, 900);
      sc.cancelCeremony(); sc.setLayout(DEF); sc.debugSim(1 / 60, 2);
      return out;
    });
    ok(nv.depart.bad === 0 && nv.depart.hop >= 0.79, 'L14 문을 둘러싼 배치에서 출발: 가구를 뚫은 프레임 ' + nv.depart.bad + ' · 가장 낮은 가구 (1.2 배 소파 — 등받이 0.98 m) 위로 폴짝 (몸이 ' + nv.depart.hop + ' m 까지) ' + JSON.stringify(nv.depart.last));
    ok(nv.stairTo.bad === 0 && nv.stairBack.bad === 0 && nv.stairTo.last && nv.stairTo.last.mode !== 'none' && nv.stairBack.last && nv.stairBack.last.mode !== 'none', 'L14 계단 곁 배치: 상자 옆 자리 ' + JSON.stringify(nv.stairAt) + ' 오가며 뚫은 프레임 ' + nv.stairTo.bad + ' · ' + nv.stairBack.bad + ' ' + JSON.stringify([nv.stairTo.last, nv.stairBack.last]));
    ok(nv.pocket.bad === 0 && nv.pocket.minC >= 0.15, 'L14 막힌 주머니 (상자 옆 자리 ' + JSON.stringify(nv.pocketAt) + ') 에서 문으로: 뚫은 프레임 ' + nv.pocket.bad + ' · 가장 좁은 틈 ' + nv.pocket.minC + ' m (폴짝 중 포함 · 0.38 m 틈은 몸보다 좁아 비집지 않고 소파 쪽으로 넘는다) · ' + JSON.stringify(nv.pocket.last));
    ok(nv.gap.bad === 0 && Math.min.apply(null, nv.tight) < 0.42 && nv.gap.last && nv.gap.last.mode !== 'none', 'L14 문어 둘레로 가구를 바짝 붙여도 (틈 ' + JSON.stringify(nv.tight) + ' m) 문으로 가는 길에 뚫은 프레임 ' + nv.gap.bad + ' · 가장 좁은 틈 ' + nv.gap.minC + ' m · ' + JSON.stringify(nv.gap.last));
    ok(nv.fm === true && nv.moved >= 6 && nv.rebuilt === true && nv.fmWalk.bad === 0 && nv.fmWalk.last && nv.fmWalk.last.mode === 'walk', 'L14 가구 모드로 옮긴 상자 (' + nv.moved + ' 칸 → ' + JSON.stringify(nv.fmLayout) + ' — 창가에서 문으로 가는 곧은 길 위): 칸 지도를 다시 짓고 (' + nv.rebuilt + ') 돌아서 가며 뚫은 프레임 ' + nv.fmWalk.bad + ' · ' + JSON.stringify(nv.fmWalk.last));
    ok(nv.loftUp === true && nv.loft && nv.loft.bad === 0, 'L14 위층 거울로 가는 길도 가구를 안 뚫는다 (뚫은 프레임 ' + (nv.loft && nv.loft.bad) + ' · ' + JSON.stringify(nv.loft && nv.loft.last) + ')');
    ok(nv.detour.bad === 0 && nv.detour.last && nv.detour.last.mode === 'hop' && nv.detour.last.detour === true && nv.detour.frames <= 300, 'L14 먼 돌아가기 (1.3 배 소파 · 1.5 배 상자): 판자 자리 → 문 (곧은 거리 1.6 m) 을 예전처럼 방을 한 바퀴 (10.8 m · 9 s) 돌지 않고 가장 낮은 것 (' + (nv.detour.last && nv.detour.last.hops) + ' m) 위로 폴짝 · ' + nv.detour.frames + ' 프레임 안에 도착 · 뚫은 프레임 ' + nv.detour.bad + ' · ' + JSON.stringify(nv.detour.last));
    await o.ctx.close();
    /* ── L15 (7차 다섯째 바퀴 갈래 W · 갈래 V 알림 11-28) 마을 걸음 · 방 나오기 셋 (넓은 바깥) ──
       ① 움직임 줄이기에서 옷가게를 나오면 가게 문어 단추 (바깥 자리 · 방 안 자리가 같이 쓰는 btn-npc-clothes) 가 다시 보인다 (예전: 숨은 채 남았다)
       ② 미용 의자에서 일어나는 폴짝 중에 문 앞에서 바로 나가도 (스틱으로 문 밖 밀기와 같은 길) 미용실 문 밖에 서고 폴짝 약속이 풀린다
          (예전: 방 안 통로 좌표 그대로 마당 가운데 (−0.3, −0.35) 로 튀었다)
       ③ 60 fps 걸음이 끝까지 간다: 해변 표지판 옆 → 둔덕 · 숲길 → 마당 안 · 마당 안 → 숲길 (예전: 표지판 둘레를 스쳐 서고 다시 눌러도 섬 · 숲길에서 마당으로는 곧장 걸어 9.5 에서 섬) */
    o = await open(browser, 8, { hour: 13, weather: 'clear' }, null, '&wide=1'); page = o.page;
    var vw = await page.evaluate(async function () {
      var sc = APP.scene, K = Math.SQRT1_2, tick = function () { return new Promise(function (q) { setTimeout(q, 0); }); }, out = {}, D = {};
      async function pump(p, n) { var v = null, f = 0; p.then(function (q) { v = q; }, function () { v = false; }); await tick(); for (; f < (n || 300) && v === null; f++) { sc.debugSim(0.05, 1); await tick(); } return v; }
      function xz(s, t) { return [(s + t) * K, (s - t) * K]; }
      function st() { var a = sc.player().at; return [+((a[0] + a[2]) * K).toFixed(2), +((a[0] - a[2]) * K).toFixed(2)]; }
      function stand(k) { var q = xz(D[k].stand[0], D[k].stand[1]); sc.debugPlayerAt(q[0], q[1]); sc.wideFocus(); sc.debugSim(0.05, 6); return sc.player().at; }
      VILLAGE.DOORS.forEach(function (d) { D[d.room] = d; });
      await pump(APP.goRoom('yard'), 300); sc.debugSim(0.05, 20);
      sc.setReducedMotion(true); stand('clothes'); sc.debugStep(0.05);
      var el = document.getElementById('btn-npc-clothes'); out.b0 = !!el && !el.hidden;
      var e1 = await pump(sc.enterRoom('clothes'), 400); sc.debugSim(0.05, 6);
      var l1 = await pump(sc.leaveRoom(), 400); sc.debugSim(0.05, 6); sc.debugStep(0.05); sc.debugStep(0.05);
      out.clothes = { inOk: !!(e1 && e1.ok), outOk: !!(l1 && l1.ok), room: sc.inRoom(), shown: !!el && !el.hidden };
      sc.setReducedMotion(false);
      if (!sc.salonSit) out.salon = { skip: true };   /* 미용실 방 (salonSit) 이 아직 없는 가지 */
      else {
        var a0 = stand('salon'), e2 = await pump(sc.enterRoom('salon'), 400); sc.debugSim(0.05, 6);
        var s1 = await pump(sc.salonSit(true), 300), up = null; sc.salonSit(false).then(function (q) { up = q; }); sc.debugSim(1 / 60, 2);
        var mid = up === null, l2 = await pump(sc.leaveRoom(true), 400); sc.debugSim(0.05, 30); await tick(); var a1 = sc.player().at;
        out.salon = { inOk: !!(e2 && e2.ok), sat: s1, mid: mid, outOk: !!(l2 && l2.ok), room: sc.inRoom(), place: sc.player().place, sitting: sc.playerSitting(), up: up, at: a1, off: +Math.hypot(a1[0] - a0[0], a1[2] - a0[2]).toFixed(2) };
      }
      async function walk(s0, s1) {
        var p0 = xz(s0[0], s0[1]), p1 = xz(s1[0], s1[1]), done = null, f = 0; sc.debugPlayerAt(p0[0], p0[1]); sc.wideFocus(); sc.debugSim(0.05, 4);
        sc.playerWalkPath([p1]).then(function (q) { done = q; });
        for (; f < 1800 && done === null; f++) { sc.debugSim(1 / 60, 1); if (f % 60 === 59) await tick(); }
        var e = st(); return { end: e, miss: +Math.hypot(e[0] - s1[0], e[1] - s1[1]).toFixed(2), s: +(f / 60).toFixed(1) };
      }
      out.sign = await walk([49.4, -0.4], [55.3, 4.7]); out.into = await walk([12, 1.5], [-3, 2]); out.outof = await walk([0, 0], [12, 1.5]);
      return out;
    });
    ok(vw.b0 && vw.clothes.inOk && vw.clothes.outOk && vw.clothes.room === null && vw.clothes.shown, 'L15 움직임 줄이기에서 옷가게를 나오면 가게 문어 단추 (바깥 · 방 안 자리가 같이 쓰는 btn-npc-clothes) 가 다시 보인다 ' + JSON.stringify(vw.clothes));
    ok(vw.salon.skip || (vw.salon.inOk && vw.salon.sat === true && vw.salon.mid && vw.salon.outOk && vw.salon.place === 'yard' && !vw.salon.sitting && vw.salon.up !== null && vw.salon.off < 1.5), 'L15 미용 의자에서 일어나는 폴짝 중에 문 앞에서 바로 나가도 미용실 문 밖에 선다 ' + (vw.salon.skip ? '(건너뜀 — 미용실 방이 없는 가지)' : '(들어가기 전 자리에서 ' + vw.salon.off + ' m · 앉음 풀림 · 폴짝 약속 풀림) ' + JSON.stringify(vw.salon)));
    ok([vw.sign, vw.into, vw.outof].every(function (w) { return w.miss < 0.1; }), 'L15 60 fps 걸음이 끝까지 간다: 해변 표지판 옆 → 둔덕 · 숲길 → 마당 안 (울타리 문을 거쳐) · 마당 안 → 숲길 ' + JSON.stringify([vw.sign, vw.into, vw.outof]));
    await o.ctx.close();
    /* ── L15 (11-24 갈래 P · 주인 "게임 요리 방이랑 실제 거실이랑 자꾸 잘못 누르면 사이 와리가리 하게 잘못 들어가게 되는") 방금 들어온 놀이방 ↔ 다락 문 ──
       ① 도착해 선 자리에서 스틱을 0.1 · 0.3 s 밀어도 (여덟 방향) 되돌아가지 않는다 — 예전엔 벽 쪽 ±75° 인 세 방향이 곧장 되돌아갔다 (선 자리가 문 구역 5 ~ 15 cm 밖)
       ② 문 쪽으로 0.6 s 밀면 넘어간다 — 똑바로 · 방향키 하나 (화면 축, 벽에 45°) · 다락에서 문 그림이 그려진 쪽 (화면 오른쪽) 모두 (11-10 주인 "부엌 → 방이 안 넘어감" 이 되살아나지 않게)
       ③ 문 앞을 한 번 벗어났다 오면 비스듬히 밀어도 넘어간다 ③' 마당: 집에서 나와 계단 발치로 비켜선 뒤 여덟 방향 0.3 · 0.6 s 밀어도 집으로 안 되돌아간다
       ④ 내 캐릭터 몸 위 톡 (가운데 · 발 · 양 어깨) 은 문이 아니다 (다락 · 놀이방 · 마당) ⑤ 그래도 문 그림 (몸 밖) 은 0.9 s 뒤 문이다. 60 fps 걸음 (debugSim) ── */
    o = await open(browser, 8, { hour: 13, weather: 'clear' }); page = o.page;
    var d14 = await page.evaluate(async function () {
      var sc = APP.scene, tick = function () { return new Promise(function (q) { setTimeout(q, 0); }); }, out = { flick: [], body: [] };
      function room() { return APP.room || 'attic'; }
      async function pump(p) { var v = null, f = 0; p.then(function (q) { v = q; }, function () { v = false; }); await tick(); for (; f < 400 && v === null; f++) { sc.debugSim(1 / 60, 3); await tick(); } return v; }
      async function settle() { for (var i = 0; i < 40; i++) { sc.debugSim(1 / 60, 6); await tick(); var m = sc.motion(); if (!m.trans && m.dq === '' && !sc.player().walking) break; } sc.debugSim(1 / 60, 30); await tick(); }
      async function go(to) { if (room() !== to) await pump(APP.goRoom(to)); await settle(); }
      async function push(v, frames) { for (var f = 0; f < frames; f++) { sc.setPlayerInput({ x: v[0], y: v[1] }); sc.debugSim(1 / 60, 1); if (f % 6 === 5) await tick(); } sc.setPlayerInput(null); for (f = 0; f < 150; f++) { sc.debugSim(1 / 60, 1); if (f % 10 === 9) await tick(); } await settle(); }
      var DIRS = { right: [1, 0], 'up-right': [0.707, 0.707], up: [0, 1], 'up-left': [-0.707, 0.707], left: [-1, 0], 'down-left': [-0.707, -0.707], down: [0, -1], 'down-right': [0.707, -0.707] };
      var STRAIGHT = { play: 'up-left', attic: 'down-right' }, AWAY = { play: 'down', attic: 'up' }, BACK = { play: 'up', attic: 'down' };   /* 화면 축 (기본 구도): 놀이방 문 = 왼쪽 위 벽 · 다락의 놀이방 문 = 오른쪽 아래 벽 */
      for (var pair of [['attic', 'play'], ['play', 'attic']]) {
        var here = pair[1];
        for (var fr of [6, 18]) for (var d in DIRS) { await go(pair[0]); await go(here); await push(DIRS[d], fr); if (room() !== here) out.flick.push(here + ' ' + d + ' ' + fr + 'f → ' + room()); }
        await go(pair[0]); await go(here); await push(DIRS[STRAIGHT[here]], 36); out['straight_' + here] = room();
        out['keys_' + here] = [];   /* 방향키 하나 = 화면 축 하나 (앱의 STICK_KEYS) — 0.8 s */
        for (var kd of (here === 'play' ? ['left', 'up'] : ['right', 'down'])) { await go(pair[0]); await go(here); await push(DIRS[kd], 48); out['keys_' + here].push(kd + '→' + room()); }
        await go(pair[0]); await go(here); await push(DIRS[AWAY[here]], 40); var mid = room(); await push(DIRS[BACK[here]], 90); out['leave_' + here] = mid + ' → ' + room();
      }
      out.yard = [];
      for (var yf of [18, 36]) for (var yd in DIRS) { await go('attic'); await go('yard'); await push(DIRS[yd], yf); if (room() !== 'yard') out.yard.push(yd + ' ' + yf + 'f → ' + room()); }
      /* 톡: 몸 위 네 점은 문이 아니다 · 문 그림의 몸 밖 점은 (0.9 s 뒤) 문 */
      var DOORS = ['playAttic', 'atticPlay', 'atticYard', 'yardAttic', 'atticStair', 'loftStair'];
      async function bodyTaps(tag, doorId) {
        var p = sc.player(), s = document.getElementById('scene').getBoundingClientRect(), top = sc.project(p.at[0], 1.2, p.at[2]), foot = sc.project(p.at[0], 0, p.at[2]), cx = s.left + top.x, my = s.top + (top.y + foot.y) / 2;
        [['mid', cx, my], ['feet', cx, s.top + foot.y - 2], ['left', cx - 7, my], ['right', cx + 7, my]].forEach(function (q) { var k = sc.pickAt(q[1], q[2]); if (k && k.kind === 'spot' && DOORS.indexOf(k.id) >= 0) out.body.push(tag + ' ' + q[0] + ' → ' + k.id); });
        if (!doorId) return;
        await new Promise(function (r) { setTimeout(r, 950); });
        var b = sc.spotRect(doorId), hit = 0, n = 0, bx = [cx - 22, cx + 22];
        if (b && b.art) for (var y = b.art.t + 6; y < b.art.b - 4; y += 8) for (var x = b.art.l + 4; x < b.art.r - 2; x += 6) { if (s.left + x > bx[0] && s.left + x < bx[1]) continue; n++; var k2 = sc.pickAt(s.left + x, s.top + y); if (k2 && k2.id === doorId) hit++; }
        out['art_' + tag] = [hit, n];
      }
      await go('attic'); await go('play'); await bodyTaps('play', 'playAttic');
      await go('attic'); await bodyTaps('attic', 'atticPlay');
      await go('yard'); await bodyTaps('yard', null);
      await go('attic'); await bodyTaps('attic-from-yard', null);
      return out;
    });
    ok(d14.flick.length === 0, 'L15 방금 들어온 문: 선 자리에서 스틱을 0.1 s · 0.3 s 밀어도 여덟 방향 모두 그 방 그대로 (놀이방 · 다락 32 번) ' + JSON.stringify(d14.flick));
    ok(d14.straight_play === 'attic' && d14.straight_attic === 'play', 'L15 들어오자마자 문을 똑바로 0.6 s 밀면 넘어간다 (놀이방 → ' + d14.straight_play + ' · 다락 → ' + d14.straight_attic + ')');
    ok(d14.keys_play.join() === 'left→attic,up→attic' && d14.keys_attic.join() === 'right→play,down→play', 'L15 들어오자마자 방향키 하나로 0.8 s 밀어도 넘어간다 (벽에 45° — 벽을 타고 미끄러져도 · 다락 오른쪽 = 문 그림 쪽) ' + JSON.stringify([d14.keys_play, d14.keys_attic]));
    ok(d14.yard.length === 0, 'L15 마당: 집에서 나와 계단 발치로 비켜선 뒤 여덟 방향 0.3 · 0.6 s 밀어도 집으로 안 되돌아간다 (저절로 내려간 걸음은 현관 잠금을 안 푼다) ' + JSON.stringify(d14.yard));
    ok(d14.leave_play === 'play → attic' && d14.leave_attic === 'attic → play', 'L15 문 앞을 한 번 벗어났다 오면 비스듬히 밀어도 넘어간다 (' + d14.leave_play + ' · ' + d14.leave_attic + ')');
    ok(d14.body.length === 0, 'L15 내 캐릭터 몸 위 톡 (가운데 · 발 · 양 어깨) 은 문 · 계단이 아니다 (놀이방 · 다락 · 마당 · 마당에서 들어온 다락) ' + JSON.stringify(d14.body));
    ok(d14.art_play && d14.art_play[1] >= 6 && d14.art_play[0] === d14.art_play[1] && d14.art_attic && d14.art_attic[1] >= 6 && d14.art_attic[0] === d14.art_attic[1], 'L15 그래도 문 그림 (몸 밖) 은 0.9 s 뒤 문이다 (놀이방 ' + JSON.stringify(d14.art_play) + ' · 다락 ' + JSON.stringify(d14.art_attic) + ' 점)');
    await o.ctx.close();
  } catch (e) {
    fails++; console.error('CRASH ' + (e && e.stack || e));
  } finally { await browser.close(); }
  console.log('\n' + passes + ' passed, ' + fails + ' failed');
  process.exit(fails ? 1 : 0);
})();
