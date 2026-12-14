#!/usr/bin/env node
/* wip/track2/probe.js — 트랙2 (대사·놀이 루프) 전/후 확인 + 스크린샷
 *   node wip/track2/probe.js <out-dir>
 * 무엇을 보나
 *   A. 문어 톡: 한 차례를 끝내고 문어를 세 번 톡 → 소리가 세 번 다 달라야 한다 (예전엔 같은 줄).
 *   B. 이웃 부탁: 오늘의 부탁이 걸린 이웃을 누르면 부탁하는 말 · 다 하고 누르면 그 자리에서 답례 (조개 +2).
 *   C. 사이가 깊으면 대본 5줄 + 씨앗 줄 (아는 사이) 이 섞인다.
 */
'use strict';
var fs = require('fs'), path = require('path');
var chromium = require('playwright').chromium;
var ROOT = path.resolve(__dirname, '..', '..');
var URL = 'file://' + path.join(ROOT, 'index.html');
var OUT = process.argv[2] || path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
var pass = 0, fail = 0;
function ok(c, msg) { if (c) { pass++; console.log('  ok   ' + msg); } else { fail++; console.log('  FAIL ' + msg); } }

var SAVE = { octopus: { name: '뽈뽈' }, user: { shells: 5, story: { notices: { help: '2026-11-01' }, friends: null } } };
function stubs() {   /* 마을 문어 단추가 없으면 가짜로 — 화면 안에 보이게 고정 (test-npc-live 와 같다) */
  document.addEventListener('DOMContentLoaded', function () {
    var sc = document.getElementById('scene'), css = '';
    ['btn-npc-clothes', 'btn-npc-goods', 'btn-npc-cafe', 'btn-npc-sleep-1'].forEach(function (id, i) {
      if (!document.getElementById(id)) {
        var b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'scene-spot'; b.setAttribute('aria-label', id); sc.appendChild(b);
      }
      css += '#' + id + ' { display: block !important; visibility: visible !important; pointer-events: auto !important; position: absolute !important; left: ' + (8 + i * 48) + 'px !important; top: 120px !important; transform: none !important; opacity: 1 !important; z-index: 30 !important; }\n';
    });
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  });
}
function addInit(day, friends) {
  return [
    { content: 'window.__ppolTest = { today: "' + day + '" };' },
    { content: 'window.__ppolAwakeMs = 120000;' },
    stubs
  ];
}
async function open(browser, opt) {
  opt = opt || {};
  var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', colorScheme: 'light' });
  var p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', function (e) { p.errs.push(e.message); });
  var save = JSON.parse(JSON.stringify(opt.save || SAVE));
  if (opt.friends) save.user.story.friends = opt.friends;
  await p.addInitScript(function (s) { if (!localStorage.getItem('ppolppol_v2')) localStorage.setItem('ppolppol_v2', s); }, JSON.stringify(save));
  for (var i = 0; i < (opt.init || []).length; i++) await p.addInitScript(opt.init[i]);
  await p.goto(URL + (opt.q || '?intro=0'));
  await p.waitForFunction(function () { return document.documentElement.classList.contains('booted'); }, null, { timeout: 40000 });
  return p;
}
async function shot(p, name) { await p.screenshot({ path: path.join(OUT, name) }); console.log('  📷 ' + name); }
async function waitIdle(p) { await p.waitForFunction(function () { var b = document.getElementById('btn-go'); return b && !b.classList.contains('away') && !(window.APP && APP.goResting); }, null, { timeout: 60000 }); }
async function skipAway(p) { await p.waitForSelector('#btn-go.can-skip'); await p.click('#btn-go'); }
async function finishTrip(p, hint) {   /* 데모 산책 한 번을 끝까지 (빠르게): 출발 → 건너뛰기 → 귀가 */
  await p.evaluate(function (h) { window.__ppolTest = Object.assign(window.__ppolTest || {}, { hint: h || '' }); }, hint || '');
  await p.click('#btn-go');
  await p.waitForTimeout(400);
  await skipAway(p);
  await waitIdle(p);
  await p.waitForTimeout(600);
}
function bubble(p) { return p.evaluate(function () { var b = document.getElementById('oct-bubble'); return { text: b && !b.hidden ? b.textContent : '', tap: !!b && b.getAttribute('data-tap') === '1' }; }); }
function npcbox(p) { return p.evaluate(function () { var b = document.getElementById('npc-box'); return { hidden: b.hidden, tag: document.getElementById('npc-tag').textContent, text: document.getElementById('npc-text').textContent, key: APP.npc && APP.npc.key, id: APP.npc && APP.npc.id }; }); }

(async function () {
  var browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    /* ── A. 문어 톡 세 번: 같은 줄이 반복되지 않는다 ── */
    console.log('\n== A. 문어 톡 — 한 차례에 다른 줄');
    var p = await open(browser, { init: addInit('2026-11-21') });
    await p.evaluate(function () { window.__ppolTest.npcHold = true; });
    await p.waitForTimeout(800);
    await finishTrip(p, '');
    var texts = [];
    for (var i = 0; i < 3; i++) {
      await p.evaluate(function () { APP.tapOct(); });
      await p.waitForTimeout(260);
      var b = await bubble(p);
      texts.push(b.text);
      if (i === 0) await shot(p, 'A1-tap-1.png');
      if (i === 1) await shot(p, 'A2-tap-2.png');
      if (i === 2) await shot(p, 'A3-tap-3.png');
      await p.evaluate(function () { var b = document.getElementById('oct-bubble'); if (b) b.hidden = true; });
      await p.waitForTimeout(120);
    }
    console.log('  톡 셋: ' + JSON.stringify(texts));
    ok(texts[0] && texts[1] && texts[2], '세 번 다 한 줄이 떴다');
    ok(texts[0] !== texts[1] || texts[1] !== texts[2], '연달아 같은 줄만 나오지 않는다');
    ok(texts.filter(function (t, i) { return t && texts.indexOf(t) === i; }).length >= 2, '서로 다른 줄이 둘 이상 (예전엔 하나)');
    await p.context().close();

    /* ── B. 오늘의 부탁: 눌러서 부탁 듣고 · 눌러서 답례 받기 ── */
    console.log('\n== B. 이웃 부탁 — 말 걸기에서');
    var FAV = { day: '2026-11-21', id: 'clothes', act: 'gift', need: 1, paid: false };
    var fr0 = { v: 1, at: '2026-11-01', n: {}, let: [], fav: FAV, act: null };
    var p2 = await open(browser, { init: addInit('2026-11-21'), friends: fr0 });
    await p2.evaluate(function () { window.__ppolTest.npcHold = true; if (typeof APP.scene.villageNear === 'function') APP.scene.villageNear = function () { return true; }; });
    await p2.waitForTimeout(700);
    await p2.click('#btn-npc-clothes');
    await p2.waitForTimeout(350);
    var n1 = await npcbox(p2);
    await shot(p2, 'B1-favor-ask.png');
    console.log('  부탁: ' + JSON.stringify(n1));
    ok(!n1.hidden && /골라라|매긴다/.test(n1.text), '부탁하는 말이 뜬다 (대본 talk 대신)');
    var shells0 = await p2.evaluate(function () { return APP.state.user.shells | 0; });
    /* 부탁을 들어준다: 선물 한 번 (장부에 gift 로 센다) */
    await p2.evaluate(function () { FRIENDSHIP.mark(APP.state, 'gift', '2026-11-21'); APP.save(); });
    await p2.keyboard.press('Escape');
    await p2.waitForTimeout(250);
    await p2.click('#btn-npc-clothes');
    await p2.waitForTimeout(450);
    var shells1 = await p2.evaluate(function () { return APP.state.user.shells | 0; });
    var toastTxt = await p2.evaluate(function () { var t = document.getElementById('toast'); return t && t.classList.contains('show') ? t.textContent : ''; });
    await shot(p2, 'B2-favor-pay.png');
    console.log('  답례: 조개 ' + shells0 + ' → ' + shells1 + ' · 알림 ' + JSON.stringify(toastTxt));
    ok(shells1 === shells0 + 2, '그 자리에서 답례 조개 +2');
    ok(/답례/.test(toastTxt), '답례 알림이 뜬다');
    await p2.waitForTimeout(200);
    await p2.click('#btn-npc-clothes');
    await p2.waitForTimeout(350);
    var n2 = await npcbox(p2);
    ok(!n2.hidden && n2.key !== 'friend.fav', '답례 뒤엔 부탁을 다시 꺼내지 않는다 (' + n2.key + ')');
    await p2.keyboard.press('Escape');
    await p2.context().close();

    /* ── C. 사이가 깊으면 대본 5줄 + 씨앗 줄 ── */
    console.log('\n== C. 아는 사이 — 말풀이 늘어난다');
    var fr1 = { v: 1, at: '2026-11-01', n: { clothes: { p: 9, talk: '', gift: '', gk: '', shown: {} } }, let: [], fav: null, act: null };
    var p3 = await open(browser, { init: addInit('2026-11-21'), friends: fr1 });
    await p3.evaluate(function () { window.__ppolTest.npcHold = true; });
    await p3.waitForTimeout(700);
    var seen = [], seeds = 0;
    for (var k = 0; k < 9; k++) {
      var t = await p3.evaluate(function () { window.__r = null; APP.npcSay('clothes', 'talk'); var b = document.getElementById('npc-text').textContent; return { text: b, key: APP.npc && APP.npc.key, tag: document.getElementById('npc-tag').textContent }; });
      seen.push(t.text);
      if (k === 8 || /치수는 다리로|둥글어서/.test(t.text)) { await shot(p3, 'C1-seed-' + k + '.png'); }
      await p3.keyboard.press('Escape'); await p3.waitForTimeout(120);
    }
    var uniq = seen.filter(function (x, i) { return x && seen.indexOf(x) === i; });
    console.log('  말풀 ' + uniq.length + '줄: ' + JSON.stringify(uniq));
    ok(uniq.length >= 6, '아는 사이 — 대본 5줄보다 많은 줄이 돈다 (' + uniq.length + '줄)');
    await p3.context().close();

    console.log('\nprobe: ' + pass + ' ok, ' + fail + ' fail');
    process.exit(fail ? 1 : 0);
  } catch (e) {
    console.error('probe crashed:', e && e.stack || e);
    process.exit(2);
  } finally {
    await browser.close();
  }
})();
