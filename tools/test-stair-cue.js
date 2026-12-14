#!/usr/bin/env node
/* tools/test-stair-cue.js — 다락 계단 표시 (밤 초롱) 회귀 테스트 (12-11)
 *   node tools/test-stair-cue.js      → "N passed, M failed", 실패 있으면 exit 1
 *
 * 주인 (12-09 인계 '작은 흠'): "밤 다락 계단: 45° 에서 기둥 초롱이 기둥 뒤로 간다."
 *   45° = 기본 구도 (카메라 YAW 45°, 돌린 각 0). 그때 초롱이 계단 기둥 · 난간 **뒤**에 서서 밤에도 계단 발치가 안 보였다.
 *   → 초롱을 계단 기둥면에서 방 쪽으로 0.16 m 띄우고 짧은 팔로 기둥에 달았다 (js/scene3d.js stairCue armZ).
 *
 * S1 밤에는 켜지고 낮에는 꺼진다 (초롱 유리 발광 · 보임).
 * S2 돌려 보는 여덟 각 모두에서, 초롱 앞 (카메라 쪽) 을 계단 몸 ('attic-cut-stair' — 디딤판 · 옆판 · 난간 · 기둥) 이 가로막지 않는다.
 *    초롱 앞면을 3 × 4 로 나눠 그 자리에서 카메라로 광선을 쏘고, 처음 닿는 것이 무엇인지 본다 (scene.probe).
 *    예전 자리 (계단 기둥면 z 2.82) 에서는 돌린 각 0 (기본 구도) 에서 12 자리 가운데 10 이 계단에 가렸고 225° 는 12/12 였다 — 이 시험이 그 회귀를 잡는다.
 * S3 계단을 아래 두 칸만 남기고 자르는 각 (270° · 315°) 에서는 초롱도 같이 숨는다 (공중에 뜨지 않게 — 계단과 같이 사라진다).
 *
 * 시간에 기대지 않는다: 저장을 심고 (__ppolLook · __ppolTest) setTime(h, true) · setYaw(deg, true) 로 바로 바꾼다.
 */
'use strict';
var path = require('path');
var { chromium } = require('playwright');
var ROOT = path.resolve(__dirname, '..');
var fails = 0, passes = 0;
function ok(cond, msg) { if (cond) { passes++; console.log('  ok   ' + msg); } else { fails++; console.error('  FAIL ' + msg); } }

function rec(lv) {
  var RED = '#e0564b', BORN = '2026-11-06T10:00:00.000Z';
  return { v: 2, octopus: { name: '뚜루', born: BORN, trips: 0, invites: lv, days: ['2026-11-06', '2026-11-07', '2026-11-08'], affinity: {}, visits: {}, state: 'idle', color: RED,
    colors: [{ at: BORN, date: '2026-11-06', color: RED, how: 'first', by: 'player' }] }, room: { lantern: lv, souvenirs: [], posterOrder: [] }, trips: [], notes: {}, curiosityNotes: [], salon: { asks: [] },
    settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: RED, flipped: false, pixelFont: true, albumSeen: 0 } };
}
async function open(browser) {
  var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: 'ko-KR', hasTouch: true, isMobile: true });
  var page = await ctx.newPage();
  page.on('pageerror', function (e) { ok(false, 'pageerror: ' + e.message); });
  await page.addInitScript({ content: 'window.__ppolAwakeMs = 0; if (!localStorage.getItem("__seed")) { localStorage.setItem("__seed", "1"); localStorage.setItem("ppolppol_v2", ' + JSON.stringify(JSON.stringify(rec(3))) + '); }' +
    'window.__ppolTest = { today: "2026-11-14" }; window.__ppolLook = { hour: 22, weather: "clear", octState: "idle" };' });
  await page.goto('file://' + ROOT + '/index.html?dev=0&intro=0');
  await page.waitForSelector('#btn-go:not(.away)', { timeout: 30000 });
  await page.waitForFunction(function () { return window.APP && APP.sceneMode === '3d' && APP.scene && APP.scene.clock().frames > 4; }, null, { timeout: 30000 });
  return { ctx: ctx, page: page };
}

/* 초롱 앞면 3 × 4 자리 (초롱 자리 기준 상대 m) — 난간 · 기둥이 앞을 가로지르면 여기서 계단 몸이 먼저 닿는다 */
var DX = [-0.05, 0, 0.05], DY = [0.02, 0.07, 0.12, 0.17];

(async function () {
  var browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    var o = await open(browser), page = o.page;
    var cue = await page.evaluate(function () { return APP.scene.stairCue(); });
    ok(cue && cue.pos && Math.abs(cue.k - 1) < 1e-9 && cue.on, 'S1 밤 (22시) 다락 계단 초롱이 켜진다 (자리 ' + (cue && cue.pos.join(', ')) + ' · 밤 정도 ' + (cue && cue.k) + ')');
    var day = await page.evaluate(function () { APP.scene.setTime(12, true); var c = APP.scene.stairCue(); APP.scene.setTime(22, true); return c; });
    ok(day && !day.on, 'S1 낮 (12시) 엔 초롱이 숨는다 (낮 그림 그대로)');

    var ANGS = [0, 45, 90, 135, 180, 225, 270, 315], CUT_ANGS = [270, 315], bad = [], out = [], hidden = [];
    for (var i = 0; i < ANGS.length; i++) {
      var y = ANGS[i];
      await page.evaluate(function (a) { APP.scene.setYaw(a, true); }, y);
      await page.waitForTimeout(220);   /* 자르기 (벽 · 계단) 는 다음 프레임에 맞춘다 — 그 뒤에 잰다 */
      var r = await page.evaluate(function (a) {
        var cue = APP.scene.stairCue(), n = 0, total = 0, first = {};
        for (var i = 0; i < a.DX.length; i++) for (var j = 0; j < a.DY.length; j++) {
          var h = APP.scene.probe(cue.pos[0] + a.DX[i], cue.pos[1] + a.DY[j], cue.pos[2]);
          total++;
          var t = h.hits.length ? h.hits[0].name : '(없음)';
          if (/^attic-cut-stair$/.test(t)) n++;
          first[t] = (first[t] || 0) + 1;
        }
        return { n: n, total: total, first: first, on: cue.on };
      }, { DX: DX, DY: DY });
      out.push(y + '° ' + (r.total - r.n) + '/' + r.total + ' 보임');
      if (CUT_ANGS.indexOf(y) >= 0) { if (r.on) hidden.push(y + '°'); }
      else if (r.n) bad.push(y + '° ' + r.n + '/' + r.total + ' 가림 (먼저 닿은 것 ' + JSON.stringify(r.first) + ')');
    }
    console.log('   ' + out.join(' · '));
    ok(!bad.length, 'S2 돌려 보는 여섯 각 (0 · 45 · 90 · 135 · 180 · 225°) 에서 초롱 앞을 계단 기둥 · 난간이 가로막지 않는다' + (bad.length ? ' — ' + bad.join(' / ') : ' (기본 구도 0° 포함 — 예전 자리에서는 225° 가 12/12 가림 · 180° 1/12 였다)'));
    ok(!hidden.length, 'S3 계단을 아래 두 칸만 남기고 자르는 각 (270° · 315°) 에서는 초롱도 계단과 같이 숨는다 (공중에 뜨지 않게)' + (hidden.length ? ' — ' + hidden.join(' ') + ' 에서 아직 보임' : ''));

    await page.evaluate(function () { APP.scene.setYaw(0, true); });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(ROOT, 'tests/evidence/stair-cue/attic-night-default.png') });
    await o.ctx.close();
  } finally { await browser.close(); }
  console.log('\n' + passes + ' passed, ' + fails + ' failed');
  process.exit(fails ? 1 : 0);
})();
