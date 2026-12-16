#!/usr/bin/env node
/* tools/test-phase3-live.js — Cozy Soft Toy UI (Phase 1~3) 브라우저 통합 회귀 시험.
 *   NODE_PATH=$(npm root -g) node tools/test-phase3-live.js
 * 기본값(Soft Toy Cozy UI, ?style=pixel 없음)에서 다음을 검증한다:
 *   1) 마법 가방(#knapsack-pop · #knap-3d) · 3D HUD 아이콘 · 레트로 픽셀이 아닌 부드러운 3D 렌더
 *   2) 3D 주민 흉상 초상(UI3D.portraitUrl) · 느루(cafe) 생일(12-16) 뱃지 · 대화창 내 선물 트레이(+6 생일 좋아하는 작물 보너스 · 물고기 방생)
 *   3) 타이밍 바 채집(#gather-bar-wrap · #gather-pin 완벽 타이밍 보너스) · 4번째 [나무 베기] 탭(#gather-tab-wood) & 장작 교환
 *   4) 스타듀식 마당 텃밭(#farm-sheet: 계절 작물 수확 · 4번 밭 조기 해금 · 일요 장터 +1 출하 보너스)
 *   5) 마을 달력(#cal-sheet: 생일 배너 · 계절 일정 · 사계절 기념품 선반) · PC(1280×800) / 모바일(360×740) 넘침 0
 */
'use strict';
var path = require('path');
var chromium = require('playwright').chromium;
var URL = 'file://' + path.join(__dirname, '..', 'index.html');
var BDAY = '2026-12-16';   /* 느루(cafe) 생일 · 겨울 */
var MARKET = '2026-12-20'; /* 일요일 · 바닷가 장터 */
var pass = 0, fail = 0;

function ok(cond, msg) {
  if (cond) { pass++; console.log('  ok   ' + msg); }
  else { fail++; console.error('  FAIL ' + msg); }
}

function makeSave(day) {
  return {
    v: 2,
    octopus: { name: '뚜루', born: '2026-11-01T10:00:00.000Z', trips: 1, invites: 4, days: ['2026-11-01', day], state: 'idle', color: '#e8463c',
      colors: [{ at: '2026-11-01T10:00:00.000Z', date: '2026-11-01', color: '#e8463c', how: 'first', by: 'player' }] },
    room: { lantern: 4, souvenirs: [], posterOrder: [] },
    trips: [], notes: {}, curiosityNotes: [], salon: { asks: [] },
    settings: { motion: 'auto', thumbs: true, lastSeen: 1765800000000, octColor: '#e8463c', flipped: false, style: 'toy', pixelFont: false, albumSeen: 0 },
    user: {
      shells: 24, seeds: 3, days: ['2026-11-01', day], giftDay: day,
      garden: [
        { color: '#9478c4', crop: 'turnip', water: 2, need: 2, wateredDay: '' },
        null,
        null
      ],
      farm: { v: 1, extraPlots: 0, crops: { turnip: 2 }, harvested: 2 },
      gather: {
        day: day,
        try: { fish: 0, bug: 0, fruit: 0, wood: 0 },
        got: { jeongeo: { n: 2, first: '2026-11-01', last: day } },
        wood: 6
      },
      dyes: { red: 2 },
      story: { intro: '2026-11-01' }
    }
  };
}

async function openCozy(browser, o) {
  o = o || {};
  var day = o.day || BDAY;
  var w = o.w || 1280, h = o.h || 800, mob = w < 640;
  var ctx = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: mob ? 2 : 1,
    locale: 'ko-KR',
    hasTouch: mob,
    isMobile: mob
  });
  var page = await ctx.newPage();
  page.errs = [];
  page.on('pageerror', function (e) { page.errs.push('pageerror: ' + e.message); });
  page.on('console', function (m) {
    if (m.type() === 'error' && !/Failed to load resource|ERR_FILE_NOT_FOUND|net::/.test(m.text())) {
      page.errs.push('console: ' + m.text());
    }
  });
  await page.addInitScript(function (args) {
    if (!localStorage.getItem('ppolppol_v2')) localStorage.setItem('ppolppol_v2', args.save);
    window.__ppolAwakeMs = 0;
    window.__ppolTest = { today: args.day, hour: 12 };
    window.__ppolLook = { hour: 12, weather: 'clear', season: 'winter' };
  }, { save: JSON.stringify(makeSave(day)), day: day });
  await page.goto(URL + '?intro=0');
  await page.waitForFunction(function () { return document.documentElement.classList.contains('booted') && window.APP && APP.scene; }, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  return { ctx: ctx, page: page };
}

async function checkSheetFit(page, sheetId, label) {
  var m = await page.evaluate(function (id) {
    var sh = document.getElementById(id);
    if (!sh || !sh.open) return { open: false };
    var r = sh.getBoundingClientRect();
    var cl = sh.querySelector('.sheet-x, .close, [id$="-close"]');
    var cr = cl ? cl.getBoundingClientRect() : null;
    return {
      open: true,
      vw: innerWidth,
      vh: innerHeight,
      overflowX: sh.scrollWidth - sh.clientWidth,
      inX: r.left >= -1 && r.right <= innerWidth + 1,
      inY: r.top >= -1 && r.bottom <= innerHeight + 2,
      hasClose: !!cr && cr.width >= 24 && cr.height >= 24
    };
  }, sheetId);
  ok(m.open && m.overflowX <= 1 && m.inX && m.inY && m.hasClose, label + ' 화면 안·가로 넘침 0 (' + JSON.stringify(m) + ')');
}

(async function () {
  var browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    console.log('== 1. PC (1280x800) Cozy Soft Toy UI · 마법 가방 · 3D 흉상 · 생일 선물');
    var pc = await openCozy(browser, { w: 1280, h: 800, day: BDAY }), p = pc.page;
    var boot = await p.evaluate(function () {
      return {
        dataStyle: document.documentElement.getAttribute('data-style'),
        sceneStyle: APP.scene && APP.scene.lookStyle ? APP.scene.lookStyle() : null,
        hasUI3D: !!window.UI3D,
        hasGarden: !!window.GARDEN,
        hasFestival: !!window.FESTIVAL
      };
    });
    ok(boot.dataStyle === 'toy' && boot.sceneStyle === 'toy' && boot.hasUI3D && boot.hasGarden && boot.hasFestival,
      'Cozy Soft Toy 기본값 + 핵심 모듈 로드 (' + JSON.stringify(boot) + ')');

    /* 마법 가방 팝아웃 */
    await p.click('#btn-bag');
    await p.waitForSelector('#knapsack-pop.open', { timeout: 5000 });
    var knap = await p.evaluate(function () {
      var pop = document.getElementById('knapsack-pop');
      var items = Array.prototype.map.call(pop.querySelectorAll('.knap-item'), function (el) { return el.dataset.knap; });
      var c3 = document.getElementById('knap-3d');
      return { open: pop.classList.contains('open'), items: items, has3d: !!c3 && c3.width > 0 };
    });
    ok(knap.open && knap.has3d && knap.items.indexOf('bag') >= 0 && knap.items.indexOf('friend') >= 0 && knap.items.indexOf('quest') >= 0,
      '마법 가방 팝아웃 · 3D 캔버스 · 살림/이웃/일거리 항목 (' + JSON.stringify(knap) + ')');
    await p.evaluate(function () { APP.closeKnapsack(); });

    /* 3D 주민 흉상 + 느루(cafe) 생일 대화창 + 인라인 선물(+6 좋아하는 작물 + 생일 보너스) */
    var bust = await p.evaluate(function () {
      var u = window.UI3D && typeof UI3D.portraitUrl === 'function' ? UI3D.portraitUrl('cafe', 'happy') : '';
      return { url: u, ok: typeof u === 'string' && /port_cafe_happy\.png$/.test(u) };
    });
    ok(bust.ok, '사전 베이크 Three.js 3D 주민 흉상 초상(느루 happy): ' + bust.url);

    await p.evaluate(function () { window.__ppolTest.npcHold = true; APP.npcSay('cafe', 'talk'); });
    await p.waitForFunction(function () { var b = document.getElementById('npc-box'); return b && !b.hidden; }, null, { timeout: 5000 });
    var bdayDlg = await p.evaluate(function () {
      var b = document.getElementById('npc-box'), ev = document.getElementById('npc-ev-title');
      var gBtn = Array.prototype.filter.call(document.querySelectorAll('#npc-acts button'), function (x) { return /선물/.test(x.textContent); })[0];
      return { bubble: b.classList.contains('bubble'), evText: ev && !ev.hidden ? ev.textContent : '', hasGiftBtn: !!gBtn };
    });
    ok(!bdayDlg.bubble && /오늘 생일/.test(bdayDlg.evText) && bdayDlg.hasGiftBtn,
      'Cozy 하단 대화창 + 느루(cafe) 생일 뱃지 + 선물 버튼 (' + JSON.stringify(bdayDlg) + ')');

    var pts0 = await p.evaluate(function () { var n = FRIENDSHIP.book(APP.state).n.cafe; return (n && n.p) || 0; });
    await p.evaluate(function () {
      var gBtn = Array.prototype.filter.call(document.querySelectorAll('#npc-acts button'), function (x) { return /선물/.test(x.textContent); })[0];
      if (gBtn) gBtn.click();
    });
    await p.waitForFunction(function () { var t = document.getElementById('npc-gift-tray'); return t && !t.hidden && t.querySelectorAll('.npc-gift-chip').length > 0; }, null, { timeout: 5000 });
    var tray = await p.evaluate(function () {
      return Array.prototype.map.call(document.querySelectorAll('#npc-gift-tray .npc-gift-chip'), function (c) {
        return { text: c.textContent, fav: c.classList.contains('fav'), fish: c.classList.contains('fish') };
      });
    });
    ok(tray.some(function (c) { return /순무/.test(c.text); }) && tray.some(function (c) { return /장작/.test(c.text); }) && tray.some(function (c) { return /염료/.test(c.text); }),
      '인라인 선물 트레이에 계절 작물(겨울 순무) + 장작 + 염료 칩 표시 (' + tray.length + '종)');
    await p.evaluate(function () {
      var c = Array.prototype.filter.call(document.querySelectorAll('#npc-gift-tray .npc-gift-chip'), function (x) { return /순무/.test(x.textContent); })[0];
      if (c) c.click();
    });
    await p.waitForTimeout(300);
    var pts1 = await p.evaluate(function () { var n = FRIENDSHIP.book(APP.state).n.cafe; return (n && n.p) || 0; });
    ok(pts1 - pts0 === 6, '느루 생일 당일 좋아하는 작물(겨울 순무) 선물 보너스 +6 (' + pts0 + ' → ' + pts1 + ')');
    await p.keyboard.press('Escape');

    /* 포식 없는 물고기 관찰 후 방생 */
    var fishRes = await p.evaluate(function () {
      return FRIENDSHIP.gift(APP.state, 'sleep-4', 'catch', { id: 'jeongeo', name: '전어', act: 'fish' }, '2026-12-16');
    });
    var fishLine = fishRes && Array.isArray(fishRes.giftLine) ? fishRes.giftLine.join(' ') : '';
    ok(fishRes && fishRes.ok && fishRes.fish === true && fishLine.length > 0 && !/먹|맛있|요리|회/.test(fishLine),
      '물고기 선물은 관찰 후 바다 방생(FISH_RELEASE) · 포식 문구 0 (' + fishLine + ')');

    console.log('== 2. 타이밍 바 채집 (낚시 완벽 보너스) · 4번째 [나무 베기] 탭 · 장작 교환');
    await p.evaluate(function () { APP.gatherOpen('fish'); });
    await p.waitForSelector('#gather-sheet[open]', { timeout: 5000 });
    var gTabs = await p.evaluate(function () {
      return {
        std: document.querySelectorAll('.gather-tab').length,
        hasWood: !!document.getElementById('gather-tab-wood')
      };
    });
    ok(gTabs.std === 3 && gTabs.hasWood, '채집 시트 기존 3탭 계약 유지 + 4번째 [나무 베기] 탭');
    await checkSheetFit(p, 'gather-sheet', 'PC 채집 시트');

    var shBeforeFish = await p.evaluate(function () { return APP.state.user.shells; });
    await p.evaluate(function () { APP.gatherHold(20000); });
    await p.click('#gather-go');
    await p.waitForSelector('#gather-tap', { timeout: 5000 });
    await p.waitForSelector('#gather-bar-wrap #gather-pin', { timeout: 5000 });
    /* rAF 핀 이동 경합 없이 같은 프레임에서 중앙(50%) 맞추고 누름 */
    await p.evaluate(function () { APP.gatherSetPin(50); document.getElementById('gather-tap').click(); });
    await p.waitForSelector('#gather-say.on', { timeout: 5000 });
    var fishOut = await p.evaluate(function () { return { res: APP.gather.res, shells: APP.state.user.shells }; });
    ok(fishOut.res && fishOut.res.ok && fishOut.res.perfect === true && fishOut.res.bonusShells === 1 && fishOut.shells > shBeforeFish,
      '낚시 타이밍 바 완벽 보너스 (perfect: true · bonusShells: +1 · 조개 ' + shBeforeFish + '→' + fishOut.shells + ')');

    /* 4번째 나무 베기 탭 + 완벽 도끼질 + 장작 교환 */
    await p.click('#gather-tab-wood');
    await p.waitForSelector('#gather-wood-box', { timeout: 5000 });
    var wood0 = await p.evaluate(function () { return GATHERING.woodCount(APP.state); });
    await p.evaluate(function () { APP.gatherHold(20000); });
    await p.click('#gather-go');
    await p.waitForSelector('#gather-tap', { timeout: 5000 });
    await p.evaluate(function () { APP.gatherSetPin(50); document.getElementById('gather-tap').click(); });
    await p.waitForSelector('#gather-say.on', { timeout: 5000 });
    var woodOut = await p.evaluate(function () { return { res: APP.gather.res, wood: GATHERING.woodCount(APP.state) }; });
    ok(woodOut.res && woodOut.res.ok && woodOut.res.perfect === true && woodOut.res.gain === 2 && woodOut.wood === wood0 + 2,
      '나무 베기 완벽 도끼질 (장작 ×2: ' + wood0 + '→' + woodOut.wood + ')');

    var seeds0 = await p.evaluate(function () { return APP.state.user.seeds; });
    await p.click('#wood-to-seed');
    await p.waitForTimeout(200);
    var afterTrade = await p.evaluate(function () { return { wood: GATHERING.woodCount(APP.state), seeds: APP.state.user.seeds }; });
    ok(afterTrade.wood === woodOut.wood - 2 && afterTrade.seeds === seeds0 + 1,
      '장작 2 → 씨앗 1 교환 (' + woodOut.wood + '→' + afterTrade.wood + ', 씨앗 ' + seeds0 + '→' + afterTrade.seeds + ')');
    await p.click('#gather-close');

    console.log('== 3. 마을 달력(#cal-sheet · 12-16 생일 배너)');
    await p.evaluate(function () { APP.calOpen(); });
    await p.waitForSelector('#cal-sheet[open]', { timeout: 5000 });
    var calBday = await p.evaluate(function () {
      var bn = document.querySelector('#cal-body .cal-banner');
      return { banner: bn ? bn.textContent : '', rows: document.querySelectorAll('#cal-body .cal-row').length, keeps: document.querySelectorAll('#cal-body .cal-keep').length };
    });
    ok(/느루/.test(calBday.banner) && calBday.rows >= 2 && calBday.keeps === 4,
      '12-16 달력에 느루 생일 배너 + 계절 일정 + 4계절 기념품 선반 (' + JSON.stringify(calBday) + ')');
    await checkSheetFit(p, 'cal-sheet', 'PC 달력 시트');
    await p.click('#cal-close');
    ok(pc.page.errs.length === 0, 'PC(12-16) 페이지/콘솔 에러 0 (' + pc.page.errs.join(' | ') + ')');
    await pc.ctx.close();

    console.log('== 4. 일요일 바닷가 장터(12-20) 마당 텃밭(#farm-sheet) · 4번 밭 해금 · 출하 보너스');
    var sun = await openCozy(browser, { w: 1280, h: 800, day: MARKET }), sp = sun.page;
    await sp.evaluate(function () { APP.farmOpen(); });
    await sp.waitForSelector('#farm-sheet[open]', { timeout: 5000 });
    await checkSheetFit(sp, 'farm-sheet', 'PC 텃밭 시트');
    var farm0 = await sp.evaluate(function () {
      var mkt = document.querySelector('#farm-body .farm-mkt');
      return { mkt: mkt ? mkt.textContent : '', cells: document.querySelectorAll('#farm-body .farm-cell').length, hasExpand: !!document.getElementById('farm-expand') };
    });
    ok(/일요/.test(farm0.mkt) && farm0.cells === 6 && farm0.hasExpand,
      '일요일 장터 배너 + 6칸 텃밭 + 4번 밭 해금 버튼 (' + JSON.stringify(farm0) + ')');

    /* 수확(1번 칸) + 4번 밭 조기 해금 + 장터 보너스 출하 */
    await sp.click('#farm-harvest-all');
    await sp.waitForTimeout(200);
    await sp.click('#farm-expand');
    await sp.waitForTimeout(200);
    var shPreSell = await sp.evaluate(function () { return APP.state.user.shells; });
    await sp.click('#farm-body .farm-sell');
    await sp.waitForTimeout(200);
    var farm1 = await sp.evaluate(function () {
      return {
        plots: GARDEN.openPlots(APP.state, 3),
        shells: APP.state.user.shells,
        crops: APP.state.user.farm.crops.turnip | 0,
        basePrice: GARDEN.CROP_BY.turnip.sell
      };
    });
    ok(farm1.plots === 4 && farm1.shells === shPreSell + farm1.basePrice + 1,
      '4번 밭 조기 해금(3→4) + 일요 장터 출하 +1 보너스 (조개 ' + shPreSell + '→' + farm1.shells + ', 기본 ' + farm1.basePrice + '+1)');
    await sp.click('#farm-close');
    ok(sp.errs.length === 0, 'PC(12-20) 페이지/콘솔 에러 0 (' + sp.errs.join(' | ') + ')');
    await sun.ctx.close();

    console.log('== 5. 모바일(360x740) Cozy 시트 3종 레이아웃·넘침 점검');
    var mob = await openCozy(browser, { w: 360, h: 740, day: BDAY }), mp = mob.page;
    await mp.evaluate(function () { APP.farmOpen(); });
    await mp.waitForSelector('#farm-sheet[open]', { timeout: 5000 });
    await checkSheetFit(mp, 'farm-sheet', '모바일 텃밭 시트');
    await mp.click('#farm-close');

    await mp.evaluate(function () { APP.gatherOpen('wood'); });
    await mp.waitForSelector('#gather-sheet[open]', { timeout: 5000 });
    await checkSheetFit(mp, 'gather-sheet', '모바일 채집/벌목 시트');
    await mp.click('#gather-close');

    await mp.evaluate(function () { APP.calOpen(); });
    await mp.waitForSelector('#cal-sheet[open]', { timeout: 5000 });
    await checkSheetFit(mp, 'cal-sheet', '모바일 달력 시트');
    await mp.click('#cal-close');

    ok(mp.errs.length === 0, '모바일 페이지/콘솔 에러 0 (' + mp.errs.join(' | ') + ')');
    await mob.ctx.close();
  } catch (e) {
    fail++;
    console.error('  ERROR ' + (e && e.stack || e));
  } finally {
    await browser.close();
  }
  console.log('\ntest-phase3-live: ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
