#!/usr/bin/env node
/* tools/test-ui-calm-live.js — 다섯째 바퀴 UI 줄이기 (11-28 · wip/round7/r5/ui/P0.md 갈래 U) 를 진짜 브라우저에서.
 *   NODE_PATH=$(npm root -g) node tools/test-ui-calm-live.js
 * 본다: ① 장소 따라 윗줄 — 놀이방 · 마당 · 가게에서 망치 없음 · 마당 · 마을 · 가게에서 등불 칸 없음 · '데모' 꼬리표는 어디서나
 *         집 밖 (마을 · 가게) 에선 큰 단추 대신 글 없는 작은 문어 얼굴 종이 단추 (보이는 52 · 이름 '산책 갈래?') · 집 안 (마당 포함) 은 큰 단추 (12-01 주인)
 *       ② 계산대 목록이 뜨면 큰 단추 (작은 단추) · 조개 꼬리표 숨음 · 닫으면 돌아옴 · 목록 자리가 숨은 단추를 비키지 않음
 *       ③ 데모 산책 한 번의 알림 (예전 새 줄 알림 9 + 포스터 1 → 둘: 출발 줄 + 귀가 요약 한 장 '뚜루가 돌아왔어 · 등불 +1 · 포스터 1')
 *       ④ 부엌 창을 연 채 산책 → 창 안 산책 알림 0 · 닫을 때 낭독기 한 줄 · 다락에서 귀가 장면 뒤 귀가 요약 한 장
 *       ⑤ 미용실에서 물은 뒤 #toast 글에 '데모 규칙' 한 번 (미용실 결과 줄의 정직 꼬리가 화면에 나오는 길은 새 줄 알림 하나뿐)
 *       ⑥ 윗줄 아이콘 다섯 (12-11 사진기) · 주말 콘테스트 포스터의 누르는 곳 44 이상 (::before 포함) — 320 · 360 · 412 폭
 *       ⑦ 알림 길이 — 13자까지 2.5 s, 넘으면 1 s + 글자 수 / 9 s
 *       ⑧ 글자 바닥 (12-11 트랙 C): 픽셀 글꼴을 끈 상태에서 보이는 글자는 어느 화면 · 쪽에서도 16 px 밑으로 안 간다
 *          (HUD · 설정 · 기록 · 앨범 · 옷장 · 가게 둘 · 콘테스트 · 카페 · credits.html · cook.html — 11-23 점검의 11~15 px 자리)
 *       ⑨ 엄지 동선 (12-13): 390×844 · 360×740 에서 자주 누르는 둘 (오늘의 산책 · 살림) 은 화면 아래 · 사진기는 위 띠 안 ·
 *          설정 · 살림 시트 닫기는 스크롤 없이 화면 안이고 알림이 안 덮는다 */
'use strict';
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const DAY = '2026-11-25', BORN = '2026-11-06T10:00:00.000Z', RED = '#e0564b';
let pass = 0, fail = 0;
function ok(c, name, info) { if (c) pass++; else { fail++; console.log('  FAIL ' + name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); } }
function rec() {
  return { v: 2, octopus: { name: '뚜루', born: BORN, trips: 0, invites: 3, days: ['2026-11-06', '2026-11-07', '2026-11-08'], affinity: {}, visits: {}, state: 'idle', color: RED,
    colors: [{ at: BORN, date: '2026-11-06', color: RED, how: 'first', by: 'player' }] },
    room: { lantern: 3, souvenirs: [], posterOrder: [] }, trips: [], notes: {}, curiosityNotes: [], salon: { asks: [] },
    settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: RED, flipped: false, style: 'pixel', pixelFont: true, albumSeen: 0 },
    user: { shells: 10, seeds: 1, dyes: {}, days: [DAY], giftDay: DAY } };
}
/* 알림 기록: #toast 가 새 글로 뜰 때마다 { row, txt, inDlg } — 같은 글이 계속 떠 있는 동안은 한 번 */
const REC_TOAST = "window.__tst = []; document.addEventListener('DOMContentLoaded', function () { var t = document.getElementById('toast'); if (!t) return; var last = ''; " +
  "new MutationObserver(function () { if (!t.classList.contains('show')) { last = ''; return; } var k = (t.classList.contains('row') ? 'R|' : 'T|') + t.textContent; if (k === last) return; last = k; " +
  "window.__tst.push({ row: t.classList.contains('row'), txt: t.textContent, inDlg: !!t.closest('dialog'), at: performance.now() }); }).observe(t, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true, characterData: true }); });";
async function open(browser, o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: { width: o.w || 360, height: o.h || 740 }, deviceScaleFactor: 1, locale: 'ko-KR', hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('pageerror', e => { fail++; console.log('  PAGEERROR ' + e.message); });
  await page.addInitScript({ content: "window.__ppolAwakeMs = 0; if (!localStorage.getItem('__seed')) { localStorage.setItem('__seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(rec())) + "); } " +
    "window.__ppolTest = Object.assign(window.__ppolTest || {}, { today: '" + DAY + "', forceKind: 'out' }); window.__ppolLook = { hour: 13, weather: 'clear' }; " + REC_TOAST });
  await page.goto('file://' + ROOT + '/index.html?dev=0&intro=0' + (o.q || ''));
  await page.waitForSelector('#btn-go:not(.away)', { timeout: 30000 });
  await page.waitForFunction(() => window.APP && !APP.goResting, null, { timeout: 30000 });
  await page.waitForTimeout(600);
  return { ctx, page };
}
const vis = (page, id) => page.evaluate(id => { const e = document.getElementById(id); if (!e || e.hidden) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }, id);
const calm = page => page.evaluate(() => { const c = APP.calm || {}; return { zone: c.zone, cardUp: c.cardUp, purse: c.purse, go: !!c.goRect, shown: c.shown, held: c.held }; });
/* 산책이 다 끝남: 큰 단추가 돌아오고 귀가 의식 · 기록 줄이 4 s 동안 더 붙지 않는다 */
const walkDone = page => page.waitForFunction(() => { const n = document.querySelectorAll('#log .lrow').length, now = performance.now(), w = window.__wd || (window.__wd = { n: -1, at: now });
  if (n !== w.n) { w.n = n; w.at = now; } return !document.getElementById('btn-go').classList.contains('away') && !APP.goResting && !APP.ceremony && now - w.at > 4000; }, null, { timeout: 120000, polling: 250 }).then(() => true, () => false);
const toasts = page => page.evaluate(() => window.__tst.slice());
/* 큰 단추의 모양: 작은 얼굴 단추인가 · 상자 · 보이는 글 · 낭독기 이름 · 얼굴 그림 */
const goBtn = page => page.evaluate(() => { const b = document.getElementById('btn-go'), r = b.getBoundingClientRect(), t = b.querySelector('.go-txt'), tr = t ? t.getBoundingClientRect() : { width: 0 }, cs = getComputedStyle(b);
  return { small: /^(out|in)$/.test(document.documentElement.getAttribute('data-zone')), w: Math.round(r.width), h: Math.round(r.height), seen: tr.width > 2, txt: t ? t.textContent : '', name: (b.getAttribute('aria-label') || (t ? t.textContent : '')).trim(), face: /url\(/.test(cs.backgroundImage) }; });

async function zones(browser) {
  console.log('== ① 장소 따라 윗줄 · ② 판이 뜨면 큰 단추가 물러남');
  const { ctx, page } = await open(browser);
  let z = await calm(page);
  ok(z.zone === 'attic' && await vis(page, 'btn-furn') && await vis(page, 'pips') && await vis(page, 'brain-tag'), '다락: 망치 · 등불 칸 · 데모 꼬리표 보임', z);
  ok(await page.evaluate(() => [...document.querySelectorAll('#scene-ctl .icon-btn')].map(b => b.id)[0]) === 'btn-furn', '망치는 묶음 맨 왼쪽 (다락 밖에서 빠져도 옆 아이콘 자리가 안 튄다)');
  const ctlR = () => page.evaluate(() => ['btn-today', 'btn-settings'].map(id => Math.round(document.getElementById(id).getBoundingClientRect().left)).join());
  const r0 = await ctlR();
  ok((await page.evaluate(() => APP.goRoom('play').then(r => r.ok))) === true, '놀이방으로'); await page.waitForTimeout(1200);
  z = await calm(page);
  ok(z.zone === 'home' && !(await vis(page, 'btn-furn')) && await vis(page, 'pips') && await vis(page, 'brain-tag'), '놀이방: 망치 없음 · 등불 칸 · 데모 꼬리표 보임', z);
  ok(await ctlR() === r0, '망치가 빠져도 오늘 · 설정 아이콘 자리 그대로', [r0, await ctlR()]);
  await page.evaluate(() => APP.goRoom('attic')); await page.waitForTimeout(1200);
  ok((await page.evaluate(() => APP.goRoom('yard').then(r => r.ok))) === true, '마당으로'); await page.waitForTimeout(1200);
  z = await calm(page);
  let g = await goBtn(page);
  ok(z.zone === 'yard' && !(await vis(page, 'btn-furn')) && !(await vis(page, 'pips')) && await vis(page, 'brain-tag'), '집 마당: 망치 · 등불 칸 없음 (마당 장면은 바깥) · 데모 꼬리표 보임', z);
  ok(!g.small && g.w >= 160 && g.txt === '산책 갈래?', '집 마당 (집 안): 큰 단추 그대로', g);
  ok((await page.evaluate(() => APP.goPlace('village'))) === true, '마을로 (표지판 길)');
  await page.waitForFunction(() => APP.calm.zone === 'out', null, { timeout: 5000 }).catch(() => {});
  z = await calm(page); g = await goBtn(page);
  ok(z.zone === 'out' && !(await vis(page, 'btn-furn')) && !(await vis(page, 'pips')) && await vis(page, 'brain-tag'), '마을: 망치 · 등불 칸 없음 · 데모 꼬리표 보임', z);
  ok(g.small && g.w === 52 && g.h === 52 && !g.seen && g.name === '산책 갈래?' && g.face, '마을 (집 밖): 글 없는 작은 문어 얼굴 종이 단추 (보이는 52 · 이름 «산책 갈래?» · 얼굴 그림)', g);
  ok((await page.evaluate(() => APP.goInside('goods'))) === true, '잡화점 안으로'); await page.waitForTimeout(1500);
  z = await calm(page);
  ok(z.zone === 'in' && !(await vis(page, 'btn-furn')) && !(await vis(page, 'pips')) && await vis(page, 'brain-tag'), '가게 안: 망치 · 등불 칸 없음 · 데모 꼬리표 보임', z);
  /* ② 가게 주인 인사 (대사창도 판이다) 가 떠 있는 동안 큰 단추 숨음 · 조개 꼬리표는 그대로 (대사창엔 조개 수가 없다) */
  const npcUp = await page.evaluate(() => !document.getElementById('npc-box').hidden);
  if (npcUp) ok(z.cardUp && !z.purse && !(await vis(page, 'btn-go')) && await vis(page, 'btn-bag'), '대사창이 뜬 동안: 큰 단추 숨음 · 조개 꼬리표 보임', z);
  /* 계산대 목록: 큰 단추 · 조개 꼬리표 숨음 → 닫으면 돌아옴. 목록은 숨은 큰 단추 자리까지 쓴다 */
  await page.waitForFunction(() => document.getElementById('npc-box').hidden, null, { timeout: 15000 }).catch(() => {});   /* 인사가 걷히기를 */
  await page.waitForTimeout(300);
  ok(await vis(page, 'btn-go') && await vis(page, 'btn-bag'), '목록 전: 큰 단추 · 조개 꼬리표 보임');
  const goR = await page.evaluate(() => { const r = document.getElementById('btn-go').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; });
  await page.evaluate(() => document.getElementById('btn-room-counter').click()); await page.waitForTimeout(700);
  z = await calm(page);
  const card = await page.evaluate(() => { const c = document.getElementById('shop-card'); if (!c) return null; const r = c.getBoundingClientRect(), s = document.getElementById('scene').getBoundingClientRect(); return { list: c.classList.contains('list'), purse: !!c.querySelector('.ls-purse'), top: r.top, bottom: r.bottom, left: r.left, right: r.right, sb: s.bottom }; });
  ok(card && card.list && card.purse, '계산대 톡 → 목록 카드 (조개 수가 든)', card);
  ok(z.cardUp && z.purse && !z.go && !(await vis(page, 'btn-go')) && !(await vis(page, 'btn-bag')) && await page.evaluate(() => document.documentElement.classList.contains('card-up')), '목록이 뜬 동안: html.card-up · 큰 단추 · 조개 꼬리표 숨음 (주황 하나 · 조개 수 하나)', z);
  ok(await page.evaluate(() => getComputedStyle(document.getElementById('btn-go')).visibility === 'hidden' && getComputedStyle(document.getElementById('btn-go')).display !== 'none'), '큰 단추는 visibility 로 숨는다 (자리 · 포커스 차례는 그대로)');
  ok(card && card.bottom > goR.top + 1 && card.bottom <= card.sb, '목록 카드가 숨은 큰 단추 자리를 비키지 않는다 (카드 아래 ' + (card && Math.round(card.bottom)) + ' > 큰 단추 위 ' + Math.round(goR.top) + ')', { card, goR });
  const under = await page.evaluate(g => { const e = document.elementFromPoint((g.left + g.right) / 2, (g.top + g.bottom) / 2); return e ? (e.closest('#shop-card') ? 'card' : e.closest('#invite') ? 'invite' : e.id || e.tagName) : null; }, goR);
  ok(under === 'card', '숨은 큰 단추 자리를 누르면 카드가 받는다 (큰 단추 줄이 가로채지 않음 — ' + under + ')');
  await page.evaluate(() => { const x = document.querySelector('#shop-list .ls-close'); if (x) x.click(); }); await page.waitForTimeout(500);
  z = await calm(page);
  ok(!z.cardUp && !z.purse && z.go && await vis(page, 'btn-go') && await vis(page, 'btn-bag') && !(await page.evaluate(() => document.documentElement.classList.contains('card-up'))), '목록을 닫으면 큰 단추 · 조개 꼬리표가 돌아온다', z);
  await ctx.close();
}

async function walkCount(browser) {
  console.log('== ③ 데모 산책 한 번의 알림 수');
  const { ctx, page } = await open(browser, { q: '&slow=0.3' });
  await page.evaluate(() => { window.__tst.length = 0; });
  await page.click('#btn-go'); await page.waitForSelector('#btn-go.away', { timeout: 10000 });
  ok(await walkDone(page), '산책이 끝난다');
  await page.waitForTimeout(1500);
  const T = await toasts(page), rows = T.filter(x => x.row), log = await page.evaluate(() => [...document.querySelectorAll('#log .lrow .ltool')].map(e => e.textContent));
  const sum = T.filter(x => !x.row && /^뚜루가 돌아왔어/.test(x.txt)), trip = await page.evaluate(() => { const t = APP.state.trips.slice(-1)[0]; return t ? { kind: t.kind, poster: !!t.poster, sm: t.summary || null } : null; });
  console.log('   기록 줄 ' + log.length + ' (' + log.join(' · ') + ') · 알림 ' + T.length + ' (' + T.map(x => (x.row ? '[줄] ' : '') + x.txt).join(' / ') + ')');
  ok(rows.length === 1 && /^출발/.test(rows[0].txt), '새 줄 알림은 출발 하나 (예전엔 이야기 줄마다 — 9) · 산책 이야기 · 귀가 · 방 줄은 점 + 낭독기', rows.map(x => x.txt));
  ok(sum.length === 1 && T.length === 2, "귀가 요약 한 장 «" + (sum[0] && sum[0].txt) + "» — 산책 한 번의 알림은 둘 (예전엔 새 포스터 알림이 따로)", T.map(x => x.txt));
  ok(!trip || !trip.poster || (sum[0] && / · 포스터 1/.test(sum[0].txt)), '요약에 포스터 수 (summaryText)', { trip, sum: sum[0] && sum[0].txt });
  ok(log.some(x => x === '기웃') && log.some(x => x === '귀가'), '기록엔 이야기 줄이 그대로 남는다', log);
  ok(await page.evaluate(() => !document.querySelector('#btn-today .ib-dot').hidden), '오늘 아이콘에 점');
  ok(await page.evaluate(() => document.getElementById('say-live').textContent.length > 0), '낭독기 한 줄 (#say-live)');
  await ctx.close();
}

async function kitchenWalk(browser) {
  console.log('== ④ 부엌 창을 연 채 산책');
  const { ctx, page } = await open(browser, { q: '&slow=0.3' });
  await page.click('#btn-go'); await page.waitForSelector('#btn-go.away', { timeout: 10000 });
  await page.waitForFunction(() => window.__tst.some(x => x.row), null, { timeout: 15000 }).catch(() => {});   /* '출발' 알림이 뜬 뒤 — 문어가 나간 사이 놀이방 부엌으로 */
  const inPlay = await page.waitForFunction(() => { if (APP.scene.view() === 'play') return true; if (!window.__goP) { window.__goP = 1; APP.goRoom('play').then(r => { window.__goP = r && r.ok ? 2 : 0; }); } return false; }, null, { timeout: 30000, polling: 300 }).then(() => true, () => false);
  ok(inPlay, '산책 중 놀이방으로');
  await page.waitForFunction(() => { const e = document.getElementById('btn-cook'); return e && !e.hidden; }, null, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(700);
  await page.evaluate(() => document.getElementById('btn-cook').click());
  const opened = await page.waitForSelector('#cook-overlay[open]', { timeout: 8000 }).then(() => true, () => false);
  ok(opened, '부엌 창이 열린다');
  await page.evaluate(() => { window.__tst.length = 0; });
  /* 문어가 돌아온다 — 캐릭터가 집 (다락) 밖이라 귀가 장면은 다락에 들어설 때 (갈래 C: 큰 단추 '보러 갈래?') */
  const back = await page.waitForFunction(() => [...document.querySelectorAll('#log .lrow .ltool')].some(e => e.textContent === '귀가') && /보러 갈래/.test(document.getElementById('btn-go').textContent), null, { timeout: 120000, polling: 250 }).then(() => true, () => false);
  ok(back, '창이 열린 채 문어가 돌아온다 (귀가 줄 · 큰 단추 «보러 갈래?»)');
  await page.waitForTimeout(1200);
  const inDlg = (await toasts(page)).filter(x => x.inDlg && (x.row || /^(뚜루가 돌아왔어|새 포스터|쪽지 한 장)/.test(x.txt)));   /* 산책이 스스로 띄운 것만 센다 (부엌에서 누른 것의 대답은 창 안에 뜨는 게 맞다) */
  ok(await page.evaluate(() => document.getElementById('cook-overlay').open) && inDlg.length === 0, '창 안에 뜬 산책 알림 0 (새 줄 · 귀가 모두)', inDlg.map(x => x.txt));
  await page.evaluate(() => { window.__tst.length = 0; document.getElementById('say-live').textContent = ''; });
  await page.evaluate(() => { const c = document.getElementById('cook-close'); if (c && c.offsetParent) c.click(); else document.getElementById('cook-overlay').close(); });
  await page.waitForFunction(() => !document.getElementById('cook-overlay').open, null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(500);
  const say = await page.evaluate(() => document.getElementById('say-live').textContent);
  ok(say === '뚜루가 돌아왔어.', '창을 닫으면 낭독기 한 줄 «' + say + '»');
  /* 보러 가기 → 다락에서 귀가 장면 → 귀가 요약 한 장 (창 밖 · 위) */
  await page.waitForFunction(() => !APP.goResting, null, { timeout: 5000 }).catch(() => {});
  await page.click('#btn-go');
  ok(await walkDone(page), '다락에서 귀가 장면이 끝난다');
  await page.waitForTimeout(800);
  const T = await toasts(page), sum = T.filter(x => !x.row && /^뚜루가 돌아왔어 · /.test(x.txt));
  ok(sum.length === 1 && !sum[0].inDlg && T.filter(x => x.row).length === 0, '귀가 요약 한 장 «' + (sum[0] && sum[0].txt) + '» (새 줄 알림 없음)', T.map(x => x.txt));
  await ctx.close();
}

async function salon(browser) {
  console.log("== ⑤ 미용실 결과 줄의 '데모 규칙'");
  const { ctx, page } = await open(browser);
  await page.evaluate(() => APP.goRoom('loft'));   /* 거울은 위층에 — 문어가 따라 올라온다 */
  await page.waitForFunction(() => APP.room === 'loft' && APP.scene.octUp && APP.scene.octUp() && !document.getElementById('btn-salon').hidden, null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(600);
  await page.evaluate(() => { window.__tst.length = 0; APP.openSalon(); });
  ok(await page.waitForSelector('#salon-sheet[open]', { timeout: 5000 }).then(() => true, () => false), '미용실 시트');
  await page.waitForTimeout(300);
  await page.click('#salon-bottles .bottle:not([aria-disabled="true"])'); await page.waitForTimeout(250);
  await page.click('#salon-ask');
  const rowed = await page.waitForFunction(() => [...document.querySelectorAll('#log .lrow .lby')].some(e => /데모 규칙/.test(e.textContent)), null, { timeout: 40000 }).then(() => true, () => false);
  await page.waitForTimeout(1500);
  const T = await toasts(page), demo = T.filter(x => /데모 규칙/.test(x.txt));
  console.log('   알림: ' + T.map(x => (x.row ? '[줄] ' : '') + x.txt).join(' / '));
  ok(rowed, "결과 줄 (꼬리 '데모 규칙') 이 기록에");
  ok(demo.length === 1 && demo[0].row && !demo[0].inDlg, "#toast 글에 '데모 규칙' 한 번 (결과 줄 알림)", T.map(x => x.txt));
  await ctx.close();
}

async function hits(browser) {
  console.log('== ⑥ 윗줄 누르는 곳 44 · ⑦ 알림 길이');
  const { ctx, page } = await open(browser);
  for (const w of [320, 360, 412]) {
    await page.setViewportSize({ width: w, height: 740 }); await page.waitForTimeout(250);
    const r = await page.evaluate(() => {
      document.getElementById('btn-album').hidden = false;   /* 첫 포스터 뒤의 아이콘 다섯 (가장 좁은 때) */
      const hit = e => { const q = e.getBoundingClientRect(), b = getComputedStyle(e, '::before'); let L = q.left, T = q.top, R = q.right, B = q.bottom;
        if (b.content !== 'none' && b.position === 'absolute') { L = Math.min(L, q.left + parseFloat(b.left || 0)); T = Math.min(T, q.top + parseFloat(b.top || 0)); R = Math.max(R, q.right - parseFloat(b.right || 0)); B = Math.max(B, q.bottom - parseFloat(b.bottom || 0)); }   /* inset 이 음수면 상자 밖으로 넓어진다 */
        return { id: e.id, L: L, T: Math.max(0, T), R: R, B: B, w: R - L, h: B - Math.max(0, T) }; };
      const icons = [...document.querySelectorAll('#scene-ctl .icon-btn')].filter(e => !e.hidden && getComputedStyle(e).display !== 'none').map(hit);
      const st = Math.max(...['oct-name', 'pips'].map(id => document.getElementById(id).getBoundingClientRect().right));
      const name = document.getElementById('oct-name'), cut = name.scrollWidth > name.clientWidth + 0.5;
      /* 주말 콘테스트 포스터 (광장 무대 옆 — 장면 안 #ct-world): 같은 틀로 하나 세워 잰다 */
      const sc = document.getElementById('scene'), wd = document.createElement('div'); wd.className = 'ct-world'; wd.id = '__ctw';
      const pb = document.createElement('button'); pb.className = 'ct-wposter'; const cv = document.createElement('canvas'); cv.width = 32; cv.height = 32; cv.style.display = 'block'; cv.style.width = '32px'; cv.style.height = '32px'; pb.appendChild(cv);
      pb.style.transform = 'translate(120px, 200px)'; wd.appendChild(pb); sc.appendChild(wd);
      const pq = pb.getBoundingClientRect(), ph = hit(pb); wd.remove();
      document.getElementById('btn-album').hidden = true;
      return { icons, st, cut, poster: { seen: [Math.round(pq.width), Math.round(pq.height)], hit: [Math.round(ph.w), Math.round(ph.h)] }, vw: innerWidth };
    });
    const small = r.icons.filter(x => x.w < 43.5 || x.h < 43.5), lap = r.icons.some((x, i) => r.icons.some((y, j) => j > i && x.L < y.R - 0.5 && y.L < x.R - 0.5 && x.T < y.B - 0.5 && y.T < x.B - 0.5));   /* 12-11: 한 화면 배치에선 사진기가 띠 아래 따로 뜬다 (css) — DOM 차례 왼→오른 대신 두 상자씩 진짜 겹침을 본다 */
    ok(r.icons.length === 5 && !small.length && !lap && r.icons.every(x => x.R <= r.vw + 0.5), w + ' px: 윗줄 아이콘 다섯 (사진 12-11) 누르는 곳 44 × 44 이상 · 서로 안 겹침 · 화면 안', r.icons.map(x => x.id + ' ' + Math.round(x.w) + 'x' + Math.round(x.h)));
    ok(r.st <= r.icons[0].L + 0.5 && !r.cut, w + ' px: 이름 · 등불 칸이 아이콘 묶음과 안 겹치고 네 글자 이름이 안 잘림', { st: r.st, left: r.icons[0].L, cut: r.cut });
    ok(r.poster.seen[0] === 38 && r.poster.hit[0] >= 44 && r.poster.hit[1] >= 44, w + ' px: 주말 콘테스트 포스터 — 보이는 판 38 · 누르는 곳 ' + r.poster.hit.join('x'), r.poster);
  }
  /* ⑦ 알림 길이 (플레이어가 누른 것의 대답 — 바로 뜬다) */
  /* 떠 있던 시간 = 'show' 가 빠지는 순간 (MutationObserver — 장면이 바빠 타이머가 늦게 도는 만큼은 너그럽게) */
  const dur = async text => page.evaluate(text => new Promise(res => { const t = document.getElementById('toast'), t0 = performance.now(); const mo = new MutationObserver(() => { if (!t.classList.contains('show')) { mo.disconnect(); res(Math.round(performance.now() - t0)); } }); APP.toast(text); mo.observe(t, { attributes: true, attributeFilter: ['class'] }); }), text);
  const SHORT = '복사했어', LONG = '모자 (데모 규칙이 고름) 내 옷장엔 있어. 내일 또 물어볼 수 있어';
  const d1 = await dur(SHORT), d2 = await dur(LONG), want = 1000 + Array.from(LONG).length * 1000 / 9;
  ok(d1 >= 2450 && d1 <= 3100, '짧은 알림 (' + Array.from(SHORT).length + '자) 2.5 s — ' + d1 + ' ms');
  ok(d2 >= want - 50 && d2 <= want + 600, '긴 알림 (' + Array.from(LONG).length + '자) 1 s + 글자 수 / 9 s = ' + Math.round(want) + ' ms — ' + d2 + ' ms');
  await ctx.close();
}

/* ⑧ 글자 바닥: 보이는 글자가 16 px 밑이면 모은다 (화면 낭독기 전용 · svg · 그림 속 글은 뺀다 — app.js FF 와 같은 범위) */
const SMALL_TEXT = `(() => {
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('.sr-only, [data-ff-skip]') || el.namespaceURI !== 'http://www.w3.org/1999/xhtml') continue;
    let txt = '';
    for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && /\\S/.test(c.nodeValue)) txt += c.nodeValue;
    txt = txt.trim(); if (!txt) continue;
    const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05) continue;
    const fs = parseFloat(cs.fontSize);
    if (fs < 15.99) out.push(Math.round(fs * 100) / 100 + 'px ' + el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/)[0] : '') + ' "' + txt.slice(0, 18) + '"');
  }
  return out;
})()`;
async function fonts(browser) {
  console.log('== ⑧ 글자 바닥 (픽셀 글꼴 끔 · 360×740 · 배율 2)');
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', hasTouch: true, isMobile: true });
  const seed = JSON.stringify(rec()).replace('"pixelFont":true', '"pixelFont":false');
  const page = await ctx.newPage();
  page.on('pageerror', e => { fail++; console.log('  PAGEERROR ' + e.message); });
  await page.addInitScript({ content: "window.__ppolAwakeMs = 0; if (!localStorage.getItem('__seed')) { localStorage.setItem('__seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(seed) + "); } window.__ppolTest = Object.assign(window.__ppolTest || {}, { today: '" + DAY + "', forceKind: 'out' }); window.__ppolLook = { hour: 13, weather: 'clear' }; " });
  await page.goto('file://' + ROOT + '/index.html?dev=0&intro=0');
  await page.waitForSelector('#btn-go:not(.away)', { timeout: 30000 });
  await page.waitForFunction(() => window.APP && !APP.goResting, null, { timeout: 30000 });
  await page.waitForTimeout(900);
  ok(await page.evaluate(() => document.documentElement.getAttribute('data-font')) !== 'pixel', '픽셀 글꼴 끈 상태 (data-font 가 pixel 이 아니다)');
  const floor = () => page.evaluate(() => { const f = APP.fontFloor || {}; return { on: f.on, raised: f.raised }; });
  const seen = [];
  async function look(name) {
    await page.waitForTimeout(450);
    const small = await page.evaluate(SMALL_TEXT);
    if (small.length) seen.push(name + ': ' + small.slice(0, 6).join(' | ') + (small.length > 6 ? ' …' : ''));
    return small.length;
  }
  const screens = [
    ['HUD', null],
    ['설정', () => page.evaluate(() => APP.openSettings())],
    ['기록', () => page.evaluate(() => APP.openLog())],
    ['앨범', () => page.evaluate(() => APP.openAlbum())],
    ['옷장', () => page.evaluate(() => APP.openLook())],
    ['가게 (옷)', () => page.evaluate(() => APP.openShop('clothes'))],
    ['가게 (잡화)', () => page.evaluate(() => APP.openShop('goods'))],
    ['콘테스트', () => page.evaluate(() => APP.openContest())],
    ['카페', () => page.evaluate(() => APP.openCafe())]
  ];
  for (const [name, open] of screens) {
    if (open) await open();
    const n = await look(name);
    const f = await floor();
    ok(n === 0, name + ': 16 px 밑 글자 ' + n + ' (글자 바닥 ' + (f.on ? '켜짐 · ' + f.raised + '곳 올림' : '꺼짐') + ')');
    await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) { try { d.close(); } catch (e) {} } });
  }
  await ctx.close();
  /* 앱 밖 쪽 둘: credits.html (돌아가기 · 만든 것들) · cook.html — 글자 바닥 (app.js FF) 이 없는 쪽이라 css 가 스스로 16 px 이어야 한다 */
  for (const [tag, file, wait] of [['credits.html', 'credits.html', 1200], ['cook.html', 'cook.html', 2500]]) {
    const c2 = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR' });
    const p2 = await c2.newPage();
    p2.on('pageerror', e => { fail++; console.log('  PAGEERROR ' + tag + ': ' + e.message); });
    await p2.addInitScript({ content: "try { localStorage.setItem('ppolppol_v2', " + JSON.stringify(seed) + "); } catch (e) {}" });
    await p2.goto('file://' + ROOT + '/' + file);
    await p2.evaluate(() => (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve())).catch(() => {});
    await p2.waitForTimeout(wait);
    const small = await p2.evaluate(SMALL_TEXT);
    if (small.length) seen.push(tag + ': ' + small.slice(0, 6).join(' | '));
    ok(small.length === 0, tag + ': 16 px 밑 글자 ' + small.length + (small.length ? ' — ' + small[0] : ''));
    await c2.close();
  }
  if (seen.length) console.log('  16 px 밑: ' + seen.join(' ／ '));
}

/* ⑨ 12-13 엄지 동선 · 시트 닫기: 390×844 · 360×740 에서
 *   (가) 자주 누르는 둘 (오늘의 산책 · 살림) 은 화면 아래 (엄지 자리) — 누르는 곳 44 이상 · 큰 단추와 안 겹침 · 화면 안
 *   (나) 사진기는 위 띠 안 (띠 밑에 떠 있던 것을 없앴다) — 띠 높이 안, 장면 위로 안 떨어짐
 *   (다) 설정 · 살림 시트의 닫기는 스크롤하지 않아도 화면 안 (시트 바닥에 붙어 있다) · 떠 있는 알림이 그 단추를 덮지 않는다 */
async function thumbRow(browser) {
  console.log('== ⑨ 엄지 동선 · 시트 닫기');
  for (const [w, h] of [[390, 844], [360, 740]]) {
    const { ctx, page } = await open(browser, { w, h });
    const r = await page.evaluate(() => {
      const hit = e => { const q = e.getBoundingClientRect(), b = getComputedStyle(e, '::before'); let L = q.left, T = q.top, R = q.right, B = q.bottom;
        if (b.content !== 'none' && b.position === 'absolute') { L = Math.min(L, q.left + parseFloat(b.left || 0)); T = Math.min(T, q.top + parseFloat(b.top || 0)); R = Math.max(R, q.right - parseFloat(b.right || 0)); B = Math.max(B, q.bottom - parseFloat(b.bottom || 0)); }
        return { id: e.id, L, T: Math.max(0, T), R, B, w: R - L, h: B - Math.max(0, T) }; };
      const vw = innerWidth, vh = innerHeight, band = document.getElementById('scene-ctl').getBoundingClientRect();
      const out = { vw, vh, band: { T: band.top, B: band.bottom } };
      ['btn-today', 'btn-bag'].forEach(id => { const e = document.getElementById(id); if (!e || e.hidden) return; out[id] = hit(e); });
      const ph = document.getElementById('btn-photo');
      if (ph && !ph.hidden) { const q = ph.getBoundingClientRect(); out.photo = { T: q.top, B: q.bottom, L: q.left, R: q.right }; }
      const go = document.getElementById('btn-go').getBoundingClientRect(); out.go = { T: go.top, L: go.left };
      return out;
    });
    const near = x => !!x && x.T >= r.vh * 0.6 && x.B <= r.vh + 0.5 && x.L >= 0 && x.R <= r.vw + 0.5 && x.w >= 43.5 && x.h >= 43.5;
    ok(near(r['btn-today']) && near(r['btn-bag']), w + '×' + h + ': 오늘의 산책 · 살림은 화면 아래 (엄지 자리) — 누르는 곳 44 이상 · 화면 안 ' + JSON.stringify([r['btn-today'], r['btn-bag']]));
    const apart = (a, b) => !(a.L < b.R && b.L < a.R && a.T < b.B && b.T < a.B);
    ok(apart(r['btn-today'], r.go) && apart(r['btn-bag'], r.go) && apart(r['btn-today'], r['btn-bag']), w + '×' + h + ': 아래 줄 셋 (오늘 · 살림 · 큰 단추) 이 서로 안 겹침 ' + JSON.stringify({ today: r['btn-today'], bag: r['btn-bag'], go: r.go }));
    ok(!r.photo || (r.photo.T >= r.band.T - 0.5 && r.photo.B <= r.band.B + 0.5), w + '×' + h + ': 사진기는 위 띠 안 (장면 위에 따로 떠 있지 않다) ' + JSON.stringify({ photo: r.photo, band: r.band }));
    /* 설정 · 살림 시트: 닫기가 스크롤 없이 화면 안 · 그 자리를 누르면 닫기 단추가 받는다 · 알림도 안 덮는다 */
    for (const [open, id, closeId] of [[() => page.evaluate(() => APP.openSettings()), 'settings-sheet', 'set-close'], [() => page.evaluate(() => document.getElementById('btn-bag').click()), 'bag-sheet', 'bag-close']]) {
      await open();
      await page.waitForSelector('#' + id + '[open]', { timeout: 8000 });
      await page.evaluate(() => APP.toast('한 줄 알림이 닫기 단추를 덮나'));
      await page.waitForTimeout(450);
      const s = await page.evaluate(cid => {
        const c = document.getElementById(cid).getBoundingClientRect(), t = document.getElementById('toast').getBoundingClientRect(),
          tc = document.getElementById('toast').classList.contains('show'),
          x = document.elementFromPoint((c.left + c.right) / 2, (c.top + c.bottom) / 2), inView = c.top >= 0 && c.bottom <= innerHeight + 0.5;
        return { inView, hit: !!x && !!x.closest('#' + cid), over: tc && t.left < c.right && t.right > c.left && t.top < c.bottom && t.bottom > c.top, c: [Math.round(c.top), Math.round(c.bottom)], t: [Math.round(t.top), Math.round(t.bottom)] };
      }, closeId);
      ok(s.inView && s.hit && !s.over, w + '×' + h + ' ' + id + ': 닫기가 스크롤 없이 화면 안 · 누르면 닫기 · 알림이 안 덮음 ' + JSON.stringify(s));
      await page.evaluate(id => { const d = document.getElementById(id); if (d && d.open) d.close(); }, id);
      await page.waitForTimeout(300);
    }
    await ctx.close();
  }
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const [k, run] of [['z', zones], ['w', walkCount], ['k', kitchenWalk], ['s', salon], ['h', hits], ['f', fonts], ['t', thumbRow]]) {   /* ONLY=zwkshft 로 골라 돌린다 */
    if (process.env.ONLY && process.env.ONLY.indexOf(k) < 0) continue;
    try { await run(browser); } catch (e) { fail++; console.log('  ERROR ' + String(e && e.message || e).split('\n')[0]); }
  }
  await browser.close();
  console.log('\n' + (fail ? 'FAIL' : 'OK') + ' — ' + pass + ' 통과 · ' + fail + ' 실패');
  process.exit(fail ? 1 : 0);
})();
