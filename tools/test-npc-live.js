/* tools/test-npc-live.js — 마을 문어의 말 · 게시판 · 처음 세 줄을 브라우저에서 (11-21 7차 N 갈래).
 *   NODE_PATH=$(npm root -g) node tools/test-npc-live.js
 * V 갈래의 단추와 장면 API 는 여기서 작은 가짜로 넣는다 (계약 C6: #btn-npc-* · #btn-plaza-board · scene.npcSet · scene.npcMark). */
'use strict';
var path = require('path');
var chromium = require('playwright').chromium;
var URL = 'file://' + path.join(__dirname, '..', 'index.html');
var pass = 0, fail = 0;
function ok(c, msg) { if (process.env.NPC_DEBUG) console.log('  .. ' + String(msg).slice(0, 60)); if (c) pass++; else { fail++; console.log('  FAIL ' + msg); } }
var SAVE = { octopus: { name: '뽈뽈' }, settings: { style: 'pixel', pixelFont: true }, user: { shells: 5, story: { notices: { help: '2026-11-01', later: 'keep' }, future: [1] } } };
function pxSceneInit() {
  var _sc;
  Object.defineProperty(window, 'SCENE3D', {
    configurable: true,
    get: function () { return _sc; },
    set: function (v) {
      if (v && typeof v.init === 'function' && !v.__pxWrap) {
        var oInit = v.init;
        v.init = function (box, opts) {
          if (/[?&]style=pixel(&|$)/.test(location.search)) {
            opts = Object.assign({}, opts || {}, { look: Object.assign({}, (opts && opts.look) || {}, { style: 'pixel' }) });
          }
          return oInit.call(this, box, opts);
        };
        v.__pxWrap = true;
      }
      _sc = v;
    }
  });
}

function stubs() {   /* 페이지 안에서 돈다: V 의 단추가 없으면 가짜를 넣고, 있으면 (진짜 장면 — 바깥이 화면에 없을 때는 숨어 있다) 시험 동안 보이게 고정한다 */
  document.addEventListener('DOMContentLoaded', function () {
    var sc = document.getElementById('scene'), css = '';
    ['btn-npc-clothes', 'btn-npc-goods', 'btn-npc-cafe', 'btn-npc-sleep-1', 'btn-plaza-board'].forEach(function (id, i) {
      if (!document.getElementById(id)) {
        var b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'scene-spot'; b.setAttribute('aria-label', id); sc.appendChild(b);
      }
      css += '#' + id + ' { display: block !important; visibility: visible !important; pointer-events: auto !important; position: absolute !important; left: ' + (8 + i * 48) + 'px !important; top: 120px !important; transform: none !important; opacity: 1 !important; z-index: 30 !important; }\n';
    });
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  });
}
async function open(browser, q, opt) {
  opt = opt || {};
  var ctx = await browser.newContext({ viewport: { width: opt.w || 360, height: opt.h || 740 }, deviceScaleFactor: opt.d || 2, reducedMotion: opt.reduced ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(pxSceneInit);
  var p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', function (e) { p.errs.push(e.message); });
  if (opt.save) await p.addInitScript(function (s) { if (!localStorage.getItem('ppolppol_v2')) localStorage.setItem('ppolppol_v2', s); }, JSON.stringify(opt.save));
  await p.addInitScript({ content: 'window.__ppolTest = { today: "2026-11-21" };' });
  await p.addInitScript(stubs);
  var u = URL + (q || '');
  if (!/[?&]style=/.test(u)) u += (u.indexOf('?') >= 0 ? '&' : '?') + 'style=pixel';
  await p.goto(u);
  await p.waitForFunction(function () { return document.documentElement.classList.contains('booted'); });
  return p;
}
function box(p) {
  return p.evaluate(function () {
    var b = document.getElementById('npc-box'), r = b.getBoundingClientRect(), say = b.querySelector('.npc-say');
    return { hidden: b.hidden || getComputedStyle(b).display === 'none', tag: document.getElementById('npc-tag').textContent, text: document.getElementById('npc-text').textContent,
      live: say.getAttribute('aria-live'), role: b.getAttribute('role'), top: r.top, bottom: r.bottom, left: r.left, right: r.right, vw: innerWidth, vh: innerHeight,
      active: document.activeElement ? document.activeElement.id || document.activeElement.tagName : '', npc: APP.npc, parent: b.parentNode.id || b.parentNode.tagName };
  });
}

(async function () {
  var browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    /* ── 1. 대사창 (3D) ── */
    var p = await open(browser, '?intro=0', { save: SAVE });
    ok(await p.evaluate(function () { return APP.sceneMode; }) === '3d', '3D 장면');
    await p.evaluate(function () { window.__ppolTest.npcHold = true; if (typeof APP.scene.villageNear === 'function') APP.scene.villageNear = function () { return true; }; });   /* 11-22: 다락에서 시험한다 — 마을 단추의 '멀면 먼저 걸어가기' (V) 는 가까이 있는 것으로   /* 11-22: 확인하는 사이 저절로 넘어가 닫히지 않게 (저절로 넘김은 아래 ?slow 판에서 따로 본다) */
    await p.waitForFunction(function () { return !document.getElementById('toast').classList.contains('show'); }, null, { timeout: 8000 }).catch(function () {});
    var b0 = await box(p);
    ok(b0.hidden && b0.npc === null, '처음엔 대사창이 숨어 있다');
    ok(b0.live === 'polite' && b0.role === 'group', '읽기 영역 aria-live polite · 모달이 아니다');
    await p.evaluate(function () { window.__calls = []; APP.scene.npcSet = function (l) { window.__calls.push(['set', l]); }; APP.scene.npcMark = function (id, on) { window.__calls.push(['mark', id, on]); }; });
    ok(await p.evaluate(function () { return APP.npcSync(true); }) === true, 'scene.npcSet 이 있으면 오늘의 문어들을 넘긴다');   /* 11-22: 진짜 장면 (갈래 V) 이 부팅 때 이미 받았으므로 force 로 다시 넘겨 가로챈다 */
    var set = await p.evaluate(function () { return window.__calls[0][1]; });
    ok(set.length === 8 && set[0].id === 'clothes' && set[0].hat === 'beret' && set[3].id === 'sleep-1' && set[7].id === 'stylist', 'npcSet 목록 (가게 셋 + 집에 사는 넷 + 미용사)');
    ok(await p.evaluate(function () { return APP.npcSync(); }) === false, '같은 날 두 번 넘기지 않는다');

    await p.evaluate(function () { document.getElementById('btn-settings') && document.getElementById('btn-settings').focus(); window.__focus0 = document.activeElement; window.__r = null; APP.npcSay('clothes', 'shop.hello').then(function (v) { window.__r = v; }); });
    var b1 = await box(p);
    ok(!b1.hidden && b1.tag === '시침 · 대본', '옷가게 문어의 이름표: 시침 · 대본');
    ok(b1.text.length > 0 && b1.npc && b1.npc.key === 'shop.hello', '대본 줄이 보인다');
    ok(b1.left >= 0 && b1.right <= b1.vw && b1.top >= 0 && b1.bottom <= b1.vh, '화면 안에 있다');
    ok(await p.evaluate(function () { return document.activeElement === window.__focus0; }), '포커스를 옮기지 않는다');
    ok(!/[^\u0000-\u007f가-힣ㄱ-ㅎㅏ-ㅣ…·]/.test(b1.tag + b1.text), '이모지 · 기호 없음');
    ok(await p.evaluate(function () { return window.__calls.some(function (c) { return c[0] === 'mark' && c[1] === 'clothes' && c[2] === true; }); }), '말하는 동안 npcMark(id, true)');
    await p.click('#npc-next');
    await p.waitForFunction(function () { return window.__r !== null; });
    ok(await p.evaluate(function () { return window.__r; }) === true && (await box(p)).hidden, '누르면 닫히고 Promise 는 true');
    ok(await p.evaluate(function () { var c = window.__calls[window.__calls.length - 1]; return c[0] === 'mark' && c[2] === false; }), '끝나면 npcMark(id, false)');

    /* 풍선 둘짜리: 누르면 다음 풍선, 한 번 더 누르면 닫힘 */
    var two = await p.evaluate(function () { for (var i = 0; i < 8; i++) { APP.npcSay('goods', 'talk'); if (document.getElementById('npc-box').getAttribute('data-more') === '1') return APP.npc; } return null; });
    ok(!!two && two.i === 0 && two.tag === '모아 · 대본', '풍선 둘짜리 줄');
    await p.click('#npc-next');
    var b2 = await box(p); ok(!b2.hidden && b2.npc && b2.npc.i === 1 && b2.tag === '모아 · 대본', '둘째 풍선에도 이름표');
    await p.click('#npc-next'); ok((await box(p)).hidden, '마지막 풍선에서 누르면 닫힌다');

    /* Esc · 제 것이 아닌 열쇠 · 앞의 말 접기 */
    await p.evaluate(function () { window.__r = null; APP.npcSay('cafe', 'cafe.serve').then(function (v) { window.__r = v; }); });
    ok((await box(p)).tag === '느루 · 대본', '카페 문어 이름표');
    await p.keyboard.press('Escape'); await p.waitForFunction(function () { return window.__r !== null; });
    ok(await p.evaluate(function () { return window.__r; }) === false && (await box(p)).hidden, 'Esc 로 닫힌다 (false)');
    ok(await p.evaluate(function () { return APP.npcSay('cafe', 'shop.hello'); }) === false && (await box(p)).hidden, '제 것이 아닌 열쇠면 아무것도 안 보인다');
    ok(await p.evaluate(function () { return APP.npcSay('sleep-1', 'shop.hello'); }) === false, '집에 사는 문어에게 없는 열쇠면 아무것도 안 보인다');
    var rr = await p.evaluate(function () { var a = APP.npcSay('clothes', 'talk'), b = APP.npcSay('goods', 'shop.thanks'); return a.then(function (v) { return [v, APP.npc && APP.npc.id]; }); });
    ok(rr[0] === false && rr[1] === 'goods', '새 말이 오면 앞의 말은 접힌다 (한 번에 하나)');
    await p.keyboard.press('Escape');

    /* 자판: 가게 문어 단추에서 Enter → 말, 다시 Enter → 넘어감. Tab 은 갇히지 않는다 */
    await p.focus('#btn-npc-clothes'); await p.keyboard.press('Enter');
    var b3 = await box(p); ok(!b3.hidden && b3.npc.key === 'talk' && b3.npc.id === 'clothes' && b3.active === 'btn-npc-clothes', '단추에서 Enter → talk 한 줄 (포커스는 단추에 그대로)');
    for (var i = 0; i < 3 && !(await box(p)).hidden; i++) await p.keyboard.press('Enter');
    ok((await box(p)).hidden, 'Enter 를 다시 누르면 넘어가고 닫힌다');
    await p.click('#btn-npc-cafe'); await p.focus('#npc-next');
    var seen = {}; for (i = 0; i < 6; i++) { await p.keyboard.press('Tab'); seen[(await box(p)).active] = 1; }
    ok(Object.keys(seen).length >= 3 && Object.keys(seen).some(function (k) { return k !== 'npc-next'; }), 'Tab 이 대사창에 갇히지 않는다');
    await p.focus('#npc-next'); await p.keyboard.press('Enter');
    var guard = 0; while (!(await box(p)).hidden && guard++ < 3) await p.keyboard.press('Enter');
    ok((await box(p)).hidden, '대사창의 단추에서 Enter 로 닫힌다');

    /* 11-21 밤 (계약 C14): 방이 바뀌면 떠 있던 말은 접힌다 · 카드 (data-npc-avoid) 를 가리지 않는다 */
    var rm = await p.evaluate(function () {
      APP.npcSay('cafe', 'cafe.order'); var shown = !!APP.npc;
      document.dispatchEvent(new CustomEvent('ppol:room', { detail: { key: 'cafe' } }));
      return { shown: shown, folded: APP.npc === null };
    });
    ok(rm.shown && rm.folded, '방이 바뀌면 떠 있던 말은 접힌다');
    var av = await p.evaluate(function () {
      var sc = document.getElementById('scene'), r = sc.getBoundingClientRect(), c = document.createElement('div');
      c.setAttribute('data-npc-avoid', ''); c.style.cssText = 'position:absolute;left:40px;width:200px;height:120px;top:' + (r.height - 140) + 'px;background:#fff'; sc.appendChild(c);
      APP.npcSay('clothes', 'shop.pay', { shells: 12 });
      var b = document.getElementById('npc-box').getBoundingClientRect(), k = c.getBoundingClientRect(), txt = document.getElementById('npc-text').textContent;
      var over = b.right > k.left && b.left < k.right && b.bottom > k.top && b.top < k.bottom; c.remove(); return { over: over, top: b.top, txt: txt };
    });
    ok(!av.over && av.top >= 0 && /12개/.test(av.txt), '카드 (꼬리표 · 영수증) 를 가리지 않는다 · 조개 수를 말한다: ' + JSON.stringify(av));
    await p.keyboard.press('Escape');

    /* 11-22 (점검): 방이 바뀌는 그 틱에 다른 갈래가 부른 말은 접히지 않는다 (먼저 듣는 쪽이어도) · 그 전부터 떠 있던 말만 접힌다 */
    var tick = await p.evaluate(function () {
      APP.npcSay('cafe', 'talk'); var old = APP.npc && APP.npc.key;
      var f = function () { APP.npcSay('clothes', 'shop.enter'); };
      window.addEventListener('ppol:room', f, true);   /* 창에서 먼저 받는 듣는이 = 내 것보다 먼저 도는 다른 갈래 */
      document.dispatchEvent(new CustomEvent('ppol:room', { detail: { key: 'clothes' } }));
      window.removeEventListener('ppol:room', f, true);
      var r = { old: old, now: APP.npc && APP.npc.key };
      document.dispatchEvent(new CustomEvent('ppol:room', { detail: { key: null } })); r.after = APP.npc; return r;
    });
    ok(tick.old === 'talk' && tick.now === 'shop.enter' && tick.after === null, '방이 바뀐 틱에 부른 새 말은 살고, 다음 방 바뀜에 접힌다: ' + JSON.stringify(tick));
    /* 글자 크기: 어느 글꼴 설정에서도 16px 이상 (대사창 · 게시판 · 이야기 세 줄) */
    var fs = await p.evaluate(function () {
      APP.npcSay('goods', 'talk'); APP.openStory();
      var el = document.getElementById('story-intro'); el.hidden = false; document.getElementById('story-line').textContent = '가';
      var sel = ['.npc-tag', '.npc-text', '.story-note p', '.story-h', '.story-line', '.story-fast', '#story-close'], out = {}, root = document.documentElement, was = root.getAttribute('data-font');
      ['pixel', 'plain'].forEach(function (f) { root.setAttribute('data-font', f); sel.forEach(function (q) { var n = document.querySelector(q); out[f + ' ' + q] = n ? parseFloat(getComputedStyle(n).fontSize) : -1; }); });
      if (was == null) root.removeAttribute('data-font'); else root.setAttribute('data-font', was);
      el.hidden = true; document.getElementById('story-line').textContent = ''; document.getElementById('story-sheet').close(); return out;
    });
    ok(Object.keys(fs).every(function (k) { return fs[k] >= 16; }), '글자는 16px 이상 (두 글꼴 설정): ' + JSON.stringify(fs));
    await p.keyboard.press('Escape');
    /* 위로 올라갈 때도 상태 줄을 덮지 않고, 열린 창의 머리와 단추를 피한다 */
    var top1 = await p.evaluate(function () {
      document.getElementById('btn-settings').click();
      return new Promise(function (res) { setTimeout(function () {
        APP.npcSay('clothes', 'talk');
        var b = document.getElementById('npc-box').getBoundingClientRect(), tag = document.getElementById('npc-tag').getBoundingClientRect(), st = document.getElementById('status').getBoundingClientRect();
        var d = document.querySelector('dialog[open]'), h = d && d.querySelector('.dlg-top, h2, h3'), hr = h ? h.getBoundingClientRect() : null;
        var hit = function (a, c) { return a.right > c.left && a.left < c.right && a.bottom > c.top && a.top < c.bottom; };
        res({ status: hit(tag, st) || hit(b, st), head: hr ? hit(b, hr) || hit(tag, hr) : false, top: b.top });
      }, 500); });
    });
    ok(!top1.status && !top1.head, '창이 열려 있을 때 대사창이 상태 줄 · 창 머리를 덮지 않는다: ' + JSON.stringify(top1));
    /* 카드 (칠판 · 레코드) 를 피해 장면 위쪽으로 올라갈 때도 상태 줄 칸 (데모 꼬리표 · 조개 칩 · 오른쪽 위 단추) 을 덮지 않는다 */
    var top2 = await p.evaluate(function () {
      [].forEach.call(document.querySelectorAll('dialog[open]'), function (d) { d.close(); });
      var bag = document.getElementById('btn-bag'); bag.hidden = false;
      var sc = document.getElementById('scene'), r = sc.getBoundingClientRect(), c = document.createElement('div');
      c.setAttribute('data-npc-avoid', ''); c.style.cssText = 'position:absolute;left:0;right:0;height:' + Math.round(r.height * 0.55) + 'px;bottom:0;background:#fff'; sc.appendChild(c);
      APP.npcSay('cafe', 'cafe.serve');
      var b = document.getElementById('npc-box').getBoundingClientRect(), tag = document.getElementById('npc-tag').getBoundingClientRect();
      var hit = function (a, k) { return a.right > k.left && a.left < k.right && a.bottom > k.top && a.top < k.bottom; }, out = { top: b.top, over: [] };
      ['status', 'brain-tag', 'btn-bag', 'scene-ctl'].forEach(function (id) { var e = document.getElementById(id); if (e && !e.hidden && e.offsetWidth) { var k = e.getBoundingClientRect(); if (hit(b, k) || hit(tag, k)) out.over.push(id); } });
      c.remove(); return out;
    });
    ok(top2.top < 200 && top2.over.length === 0, '위로 올라가도 상태 줄 칸 (데모 꼬리표 · 조개 칩 · 단추) 아래에서 멈춘다: ' + JSON.stringify(top2));
    await p.keyboard.press('Escape');
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape');

    /* 11-24 (넷째 점검): 발자국 손잡이 · 큰 단추를 덮지 않는다
       12-12 (마감 ③): 손잡이는 보이는 그림 (#stick · 72px) 이 아니라 손가락이 닿는 #stick-zone (가로 62 % · 세로 30 %) 으로 잰다 —
       공연장에서 심사 문어가 말할 때 대사창이 그 칸 위에 앉아 걷기 끌기가 말 넘기기로 먹혔다 */
    var stk = await p.evaluate(function () {
      [].forEach.call(document.querySelectorAll('dialog[open]'), function (d) { d.close(); });
      var s = document.getElementById('stick'), z = document.getElementById('stick-zone'), was = s.hidden, zw = z.hidden;
      s.hidden = false; s.style.setProperty('display', 'block', 'important');
      z.hidden = false; z.style.setProperty('display', 'block', 'important');
      APP.npcSay('clothes', 'shop.enter');
      var hit = function (a, k) { return a.right > k.left && a.left < k.right && a.bottom > k.top && a.top < k.bottom; };
      var b = document.getElementById('npc-box').getBoundingClientRect(), out = [];
      ['stick', 'stick-zone', 'btn-go'].forEach(function (id) { var e = document.getElementById(id); if (e && e.offsetWidth && getComputedStyle(e).visibility !== 'hidden' && hit(b, e.getBoundingClientRect())) out.push(id); });   /* 11-28 P0-2: 대사창이 뜬 동안 큰 단추는 숨는다 (html.card-up) — 숨은 단추는 비키지 않는다 */
      var zr = z.getBoundingClientRect();
      s.hidden = was; s.style.removeProperty('display'); z.hidden = zw; z.style.removeProperty('display');
      return { over: out, zone: { w: Math.round(zr.width), h: Math.round(zr.height), top: Math.round(zr.top) }, boxTop: Math.round(b.top), boxBottom: Math.round(b.bottom) };
    });
    ok(stk.zone.w > 180 && stk.zone.h > 150, '스틱 칸 (#stick-zone · 누르는 곳) 이 그림보다 넓다: ' + JSON.stringify(stk.zone));
    ok(stk.over.length === 0, '대사창이 발자국 손잡이 (누르는 칸 포함) · (보이는) 큰 단추를 덮지 않는다: ' + JSON.stringify(stk));
    await p.keyboard.press('Escape');
    /* 시트 위의 대사 글자도 16px 이상 (픽셀 글꼴을 끈 설정) */
    var sf = await p.evaluate(function () {
      var root = document.documentElement, was = root.getAttribute('data-font'); root.setAttribute('data-font', 'plain');
      APP.openStory(); APP.npcSay('goods', 'talk');
      var f = parseFloat(getComputedStyle(document.getElementById('npc-text')).fontSize), par = document.getElementById('npc-box').parentNode.id;
      document.getElementById('story-sheet').close(); if (was == null) root.removeAttribute('data-font'); else root.setAttribute('data-font', was); return { f: f, par: par };
    });
    ok(sf.par === 'story-sheet' && sf.f >= 16, '시트 위의 대사 글자도 16px 이상: ' + JSON.stringify(sf));
    await p.keyboard.press('Escape');

    /* 11-24 (다섯째 바퀴): 말하는 문어가 화면에 보이게 — 가운데 띠 밖이면 화면을 그 문어 쪽으로 · 말상자는 그 문어를 가리지 않게 · 말이 끝나면 화면을 되돌림 · 카드가 떠 있으면 밀지 않음 */
    var look = await p.evaluate(function () {
      [].forEach.call(document.querySelectorAll('dialog[open]'), function (d) { d.close(); });
      var S = APP.scene, keep = { where: S.npcWhere, project: S.project, focus: S.roomFocus, home: S.roomHome, inRoom: S.inRoom }, log = [], at = { x: 0, y: 0, z: 0 }, sxy = { x: 30, y: 300 };
      var sc = document.getElementById('scene').getBoundingClientRect();
      S.npcWhere = function (id) { return id === 'clothes' ? at : null; };
      S.project = function () { return { x: sxy.x - sc.left, y: sxy.y - sc.top }; };
      S.roomFocus = function (x, z, y) { log.push('focus'); sxy = { x: innerWidth / 2, y: innerHeight * 0.55 }; return true; };
      S.roomHome = function () { log.push('home'); return true; };
      S.inRoom = function () { return 'clothes'; };
      var out = {};
      APP.npcSay('clothes', 'talk'); out.edge = log.slice();
      return new Promise(function (res) { setTimeout(function () {
        var b = document.getElementById('npc-box').getBoundingClientRect(), cx = innerWidth / 2, cy = innerHeight * 0.55;
        out.coverAfter = cx > b.left && cx < b.right && cy > b.top - 28 && cy < b.bottom;
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        setTimeout(function () {
          out.back = log.slice();
          log.length = 0; sxy = { x: innerWidth / 2, y: innerHeight * 0.3 }; APP.npcSay('clothes', 'talk'); out.middle = log.slice();
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          log.length = 0; sxy = { x: 20, y: 300 };
          var c = document.createElement('div'); c.setAttribute('data-npc-avoid', ''); c.style.cssText = 'position:absolute;left:0;top:0;width:10px;height:10px'; document.getElementById('scene').appendChild(c);
          APP.npcSay('clothes', 'talk'); out.card = log.slice(); c.remove();
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          log.length = 0; APP.npcSay('goods', 'talk'); out.notDrawn = log.slice();
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          Object.keys(keep).forEach(function (k) { if (keep[k] === undefined) delete S[k]; else S[k] = keep[k]; });
          res(out);
        }, 800);
      }, 900); });
    });
    ok(look.edge.join() === 'focus', '말하는 문어가 화면 가장자리면 화면을 그 문어 쪽으로: ' + JSON.stringify(look));
    ok(look.coverAfter === false, '말상자가 그 문어를 가리지 않는다');
    ok(look.back.indexOf('home') >= 0, '말이 끝나면 화면을 내 캐릭터 쪽으로 되돌린다');
    ok(look.middle.length === 0 && look.card.length === 0 && look.notDrawn.length === 0, '이미 잘 보이거나 · 카드가 떠 있거나 · 그려져 있지 않으면 화면을 밀지 않는다');
    /* 말을 걸 때 화면이 아직 되돌아가는 중 (앞 말의 roomHome) 이라 가운데 띠 안에 있어 보여도, 0.45 s 뒤 다시 보고 가장자리면 민다 */
    var again = await p.evaluate(function () {
      [].forEach.call(document.querySelectorAll('dialog[open]'), function (d) { d.close(); });
      var S = APP.scene, keep = { where: S.npcWhere, project: S.project, focus: S.roomFocus, home: S.roomHome }, log = [], sxy = { x: innerWidth / 2, y: innerHeight * 0.4 };
      var sc = document.getElementById('scene').getBoundingClientRect();
      S.npcWhere = function (id) { return id === 'clothes' ? { x: 0, y: 0, z: 0 } : null; };
      S.project = function () { return { x: sxy.x - sc.left, y: sxy.y - sc.top }; };
      S.roomFocus = function () { log.push('focus'); return true; }; S.roomHome = function () { log.push('home'); return true; };
      APP.npcSay('clothes', 'talk'); var first = log.slice(); sxy = { x: 20, y: innerHeight * 0.4 };   /* 되돌아가기가 끝나니 가장자리 */
      return new Promise(function (res) { setTimeout(function () {
        var out = { first: first, later: log.slice() };
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        Object.keys(keep).forEach(function (k) { if (keep[k] === undefined) delete S[k]; else S[k] = keep[k]; });
        res(out);
      }, 800); });
    });
    ok(again.first.length === 0 && again.later.indexOf('focus') >= 0, '화면이 되돌아가는 중이었으면 0.45 s 뒤 다시 보고 민다: ' + JSON.stringify(again));

    /* 12-01 둘째 (주인: 동글동글 · 친숙하게): 초상은 24×24 — 그림 px 마다 색을 모아, 꼴 여덟이 다 다르고 · 몸 색 · 눈 (눈동자 + 흰 반짝) · 그 사람의 머리 색이 그려졌는지 본다 */
    var hats = await p.evaluate(function () {
      [].forEach.call(document.querySelectorAll('dialog[open]'), function (d) { d.close(); });
      function hex(d) { return '#' + [d[0], d[1], d[2]].map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
      function grid(id) {
        APP.npcSay(id, 'talk');
        var cv = document.getElementById('npc-face'), k = cv.width / 24, g = cv.getContext('2d'), px = [], y, x, d;
        for (y = 0; y < 24; y++) for (x = 0; x < 24; x++) { d = g.getImageData(Math.floor(x * k + k / 2), Math.floor(y * k + k / 2), 1, 1).data; px.push(d[3] ? hex(d) : ''); }
        var out = { px: px, w: cv.width, css: parseFloat(cv.style.width) };
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        return out;
      }
      var ids = ['clothes', 'goods', 'cafe', 'sleep-1', 'sleep-2', 'sleep-3', 'sleep-4', 'stylist'], G = {};
      ids.forEach(function (id) { G[id] = grid(id); });
      function has(id, col) { return G[id].px.filter(function (c) { return c === col; }).length; }
      var masks = ids.map(function (id) { return G[id].px.map(function (c) { return c ? 1 : 0; }).join(''); });
      return { shapes: masks.filter(function (m, i) { return masks.indexOf(m) === i; }).length,
        size: ids.filter(function (id) { return G[id].w % 24 === 0 && G[id].css >= 44 && G[id].css <= 64; }).length,
        body: ids.filter(function (id) { return has(id, window.NPC.roster[id].color) >= 20; }),
        eyes: ids.filter(function (id) { return has(id, '#2a2620') >= 2 && has(id, '#fbf6ea') >= 1; }),
        hat: { beret: has('clothes', '#2a3f6a'), pencil: has('goods', '#e8b04a'), eraser: has('goods', '#e88a9a'), toque: has('cafe', '#f7f2e6') + has('cafe', '#fbf8f0'), cap: has('sleep-1', '#b04a3c'),
          apron: has('sleep-2', '#e39a8c'), none: ['#2a3f6a', '#e8b04a', '#f7f2e6', '#b04a3c', '#e39a8c', '#c9a152', '#9fc7e8'].reduce(function (n, c) { return n + has('sleep-3', c); }, 0),
          rope: has('sleep-4', '#c9a152'), combs: Math.min(has('stylist', '#9fc7e8'), has('stylist', '#9fe0c4')) },
        aria: ['btn-npc-clothes', 'btn-npc-goods', 'btn-npc-cafe', 'btn-npc-stylist', 'btn-npc-sleep-1'].map(function (id) { var b = document.getElementById(id); return b ? b.getAttribute('aria-label') : null; }), box: document.getElementById('npc-box').getAttribute('aria-label') };
    });
    ok(hats.shapes === 8, '초상 여덟의 꼴이 다 다르다 (몸 틀마다 — 갑오징어 · 랍스터 · 앵무조개 · 오징어 · 게 · 덤보문어 · 문어 · 소라게): ' + hats.shapes);
    ok(hats.size === 8, '초상은 24×24 · 그림 px 하나 = 기기 px 정수 · 44~64 CSS px: ' + hats.size);
    ok(hats.body.length === 8 && hats.eyes.length === 8, '여덟 모두 명단의 몸 색으로 · 눈동자와 흰 반짝이 있는 눈: ' + JSON.stringify([hats.body, hats.eyes]));
    ok(hats.aria.filter(Boolean).every(function (a) { return !/문어/.test(a); }) && hats.aria[0] === '시침' && hats.box === '마을 이웃의 말', '단추 · 대사창 이름에 마을 사람을 문어라 부르지 않는다: ' + JSON.stringify([hats.aria, hats.box]));
    var H8 = hats.hat;
    ok(H8.beret > 0 && H8.pencil > 0 && H8.eraser > 0 && H8.toque > 0 && H8.cap > 0 && H8.apron > 0 && H8.rope > 0 && H8.combs > 0 && H8.none === 0, '초상의 머리 일곱 (베레 · 연필과 지우개 · 구름 모자 · 캡 · 앞치마 끈 · 밧줄 · 빗) 이 그려지고 몽돌은 맨머리: ' + JSON.stringify(H8));

    /* 12-01 (주인): 말하는 문어가 보이면 머리 위 말풍선 ('이름 · 대본' 그대로) · 안 보이거나 카드에 가리면 대사창 */
    var bub = await p.evaluate(function () {
      [].forEach.call(document.querySelectorAll('dialog[open]'), function (d) { d.close(); });
      var S = APP.scene, keep = { where: S.npcWhere, project: S.project, focus: S.roomFocus, home: S.roomHome }, sc = document.getElementById('scene').getBoundingClientRect();
      var pt = { x: 180, y: 420 }, head = { x: 180, y: 380 }, box = document.getElementById('npc-box'), out = {};
      S.npcWhere = function (id) { return id === 'clothes' ? { x: 0, y: 0, z: 0 } : null; };
      S.project = function (x, y) { var q = y > 1 ? head : pt; return { x: q.x - sc.left, y: q.y - sc.top }; };
      S.roomFocus = function () { return false; }; S.roomHome = function () { return true; };
      var esc = function () { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); };
      APP.npcSay('clothes', 'talk');
      var b = box.getBoundingClientRect();
      out.vis = { bubble: box.classList.contains('bubble'), tag: document.getElementById('npc-tag').textContent, live: box.querySelector('.npc-say').getAttribute('aria-live'), above: b.bottom <= head.y, around: b.left < head.x && b.right > head.x, face: getComputedStyle(box.querySelector('.npc-frame')).display, inView: b.left >= 0 && b.right <= innerWidth };
      out.nextH = [Math.round(document.getElementById('npc-next').getBoundingClientRect().height)];   /* 12-02 (점검 N1): 말풍선의 누르는 곳 */
      esc();
      var root0 = document.documentElement, f0 = root0.getAttribute('data-font'); root0.setAttribute('data-font', 'system');
      APP.npcSay('clothes', 'talk'); out.nextH.push(box.classList.contains('bubble') ? Math.round(document.getElementById('npc-next').getBoundingClientRect().height) : -1); esc();
      if (f0 == null) root0.removeAttribute('data-font'); else root0.setAttribute('data-font', f0);
      pt = { x: 180, y: 900 }; head = { x: 180, y: 860 }; APP.npcSay('clothes', 'talk'); out.off = box.classList.contains('bubble'); esc();   /* 화면 밖 */
      pt = { x: 180, y: 420 }; head = { x: 180, y: 380 };
      var c = document.createElement('div'); c.setAttribute('data-npc-avoid', ''); c.style.cssText = 'position:absolute;left:40px;top:' + (300 - sc.top) + 'px;width:280px;height:140px'; document.getElementById('scene').appendChild(c);
      APP.npcSay('clothes', 'talk'); out.card = box.classList.contains('bubble'); var cb = box.getBoundingClientRect(), k = c.getBoundingClientRect(); out.cardOver = cb.right > k.left && cb.left < k.right && cb.bottom > k.top && cb.top < k.bottom; out.cardBox = { w: Math.round(cb.width), mid: Math.round((cb.left + cb.right) / 2), sceneMid: Math.round((sc.left + sc.right) / 2), styleW: box.style.width }; esc(); c.remove();
      var root = document.documentElement, was = root.getAttribute('data-motion'); root.setAttribute('data-motion', 'reduce');
      APP.npcSay('clothes', 'talk'); out.reduce = box.classList.contains('bubble') && getComputedStyle(box).animationName === 'none'; esc();
      if (was == null) root.removeAttribute('data-motion'); else root.setAttribute('data-motion', was);
      Object.keys(keep).forEach(function (k2) { if (keep[k2] === undefined) delete S[k2]; else S[k2] = keep[k2]; });
      return out;
    });
    /* 12-09 (점검 N2): 말풍선이 위 알림 (문어 이야기 — .top) 자리 근처에 떠 있을 때 위 알림이 뜨면 둘이 서로 밀지 않는다.
       예전: 위 알림은 말상자를 피해 내려가고 (topClear) · 말풍선은 위 알림을 피해 대사창으로 물러서고 · 그러면 위 알림이 도로 올라가고 … 0.25 s 마다 되풀이.
       이제 위 알림만 비킨다 — 말풍선은 그대로, 위 알림은 한 번 자리를 잡은 뒤 가만히, 둘이 겹치지 않음 */
    var pq = await open(browser, '?intro=0', { save: SAVE });   /* 새 쪽에서 (알림 · 말 · 장면 대역이 뒤 검사에 남지 않게) */
    var push = await pq.evaluate(async function () {
      window.__ppolTest.npcHold = true;   /* 12-16: 느린 SwiftShader 러너에서 50ms 루프가 3.5 s 를 넘기며 다음 대사 줄(2줄)로 자동 전환돼 말풍선 높이가 커져 플립하는 경합 방지 */
      [].forEach.call(document.querySelectorAll('dialog[open]'), function (d) { d.close(); });
      var S = APP.scene, keep = { where: S.npcWhere, project: S.project, focus: S.roomFocus, home: S.roomHome }, sc = document.getElementById('scene').getBoundingClientRect();
      var pt = { x: 180, y: 290 }, head = { x: 180, y: 250 }, box = document.getElementById('npc-box'), t = document.getElementById('toast');
      S.npcWhere = function (id) { return id === 'clothes' ? { x: 0, y: 0, z: 0 } : null; };
      S.project = function (x, y) { var q = y > 1 ? head : pt; return { x: q.x - sc.left, y: q.y - sc.top }; };
      S.roomFocus = function () { return false; }; S.roomHome = function () { return true; };
      var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, R = function (e) { var r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
      var esc = function () { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); };
      /* 말풍선이 설 수 있는 가장 높은 자리 (상태 줄 칸 바로 밑) — 위 알림 자리와 겹치는 곳. 머리를 4px 씩 올려 본다 */
      for (var hy = 300; hy >= 120; hy -= 4) { head.y = hy; pt.y = hy + 40; APP.npcSay('clothes', 'talk'); var okB = box.classList.contains('bubble'); esc(); if (!okB) { head.y = hy + 4; pt.y = hy + 44; break; } }
      APP.npcSay('clothes', 'talk'); await wait(120);
      var out = { headY: head.y, bubble0: box.classList.contains('bubble'), box0: R(box), flips: 0, toastMoves: 0, overlap: 0, overSpeaker: 0, samples: 0 };
      APP.toast('뚜루가 돌아왔어 · 등불 +1 · 포스터 1 · 처음 가 본 방 2', null, true); await wait(300);   /* 위 알림이 처음 자리를 잡는 박자 (topWatch 0.25 s) */
      var lastB = box.classList.contains('bubble'), lastT = Math.round(t.getBoundingClientRect().top), t0 = performance.now();
      for (var i = 0; i < 36; i++) {   /* 1.8 s — 알림 4.5 s 안. 느린 러너 (CI 소프트웨어 GL) 에선 50 ms 기다림이 1 s 가까이 늘어 알림이 먼저 사라진다 — 그때는 사라질 때까지 본다 */
        await wait(50);
        if (!t.classList.contains('show')) break;
        var bb = box.classList.contains('bubble'), tt = Math.round(t.getBoundingClientRect().top), br = R(box), tr = R(t);
        if (bb !== lastB) out.flips++; if (Math.abs(tt - lastT) > 1) out.toastMoves++;
        if (tr.r > br.l && tr.l < br.r && tr.b > br.t - 26 && tr.t < br.b) out.overlap++;   /* 26 = 이름표 */
        if (tr.r > head.x - 40 && tr.l < head.x + 40 && tr.b > head.y && tr.t < pt.y + 40) out.overSpeaker++;   /* 말하는 문어 몸 (머리 위 끝 ~ 발 밑) */
        lastB = bb; lastT = tt; out.samples++;
      }
      out.bubble1 = box.classList.contains('bubble'); out.toastTop = lastT; out.box1 = R(box); out.span = Math.round(performance.now() - t0);
      esc();
      Object.keys(keep).forEach(function (k2) { if (keep[k2] === undefined) delete S[k2]; else S[k2] = keep[k2]; });
      for (var j = 0; j < 80 && t.classList.contains('show'); j++) await wait(50);   /* 알림이 제 박자로 사라질 때까지 (뒤 검사에 남지 않게) */
      await wait(450);
      return out;
    });
    ok(push.bubble0 && push.bubble1 && push.flips === 0 && push.toastMoves === 0 && push.overlap === 0 && push.overSpeaker === 0 && push.samples >= 3 && push.span >= 1500,   /* 12-09 CI: 느린 러너는 표본 4~5 개 (4 s 넘게) — 본 시간으로 */
      '12-09 (점검 N2): 말풍선과 위 알림 (두 줄 귀가 요약) 이 서로 밀지 않는다 (말풍선 그대로 · 위 알림은 말상자 · 말하는 문어를 비킨 자리에 가만히): ' + JSON.stringify(push));
    /* 12-09 (점검 N3): 공연장 심사 — 심사 문어 머리 위의 팻말 (점수판 · #ct-world .ct-wplac) 을 말풍선 · 대사창이 가리지 않는다 */
    var plac = await pq.evaluate(function () {
      [].forEach.call(document.querySelectorAll('dialog[open]'), function (d) { d.close(); });
      var S = APP.scene, keep = { where: S.npcWhere, project: S.project, focus: S.roomFocus, home: S.roomHome }, scEl = document.getElementById('scene'), sc = scEl.getBoundingClientRect();
      var pt = { x: 180, y: 420 }, head = { x: 180, y: 380 }, box = document.getElementById('npc-box');
      S.npcWhere = function (id) { return id === 'clothes' ? { x: 0, y: 0, z: 0 } : null; };
      S.project = function (x, y) { var q = y > 1 ? head : pt; return { x: q.x - sc.left, y: q.y - sc.top }; };
      S.roomFocus = function () { return false; }; S.roomHome = function () { return true; };
      var made = !document.getElementById('ct-world'), w = document.getElementById('ct-world') || scEl.appendChild(Object.assign(document.createElement('div'), { id: 'ct-world', className: 'ct-world' }));
      var pl = document.createElement('div'); pl.className = 'ct-wplac'; pl.style.cssText = 'transform:translate(' + (150 - sc.left) + 'px,' + (300 - sc.top) + 'px);width:60px;height:60px'; w.appendChild(pl);
      APP.npcSay('clothes', 'talk');
      var b = box.getBoundingClientRect(), k = pl.getBoundingClientRect();
      var out = { bubble: box.classList.contains('bubble'), shown: !box.hidden, over: b.right > k.left && b.left < k.right && b.bottom > k.top && b.top - 26 < k.bottom, box: [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)], plac: [Math.round(k.left), Math.round(k.top), Math.round(k.right), Math.round(k.bottom)] };
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      pl.remove(); if (made) w.remove();
      Object.keys(keep).forEach(function (k2) { if (keep[k2] === undefined) delete S[k2]; else S[k2] = keep[k2]; });
      return out;
    });
    ok(plac.shown && !plac.over, '12-09 (점검 N3): 심사 팻말 (점수판) 을 말상자가 가리지 않는다 — 말풍선 자리가 팻말이면 대사창으로: ' + JSON.stringify(plac));
    ok(pq.errs.length === 0, '12-09 (점검 N2 · N3) 쪽 오류 없음: ' + pq.errs.join(' | '));
    await pq.context().close();
    ok(bub.reduce === true, '줄인 움직임에선 말풍선이 튀지 않는다');
    ok(bub.vis.bubble && bub.vis.tag === '시침 · 대본' && bub.vis.live === 'polite' && bub.vis.above && bub.vis.around && bub.vis.face === 'none' && bub.vis.inView, '보이는 문어는 머리 위 말풍선 (이름표 · 읽기 그대로): ' + JSON.stringify(bub.vis));
    ok(bub.off === false, '문어가 화면 밖이면 대사창');
    ok(bub.card === false && bub.cardOver === false, '카드에 걸리면 대사창 (카드를 덮지 않음)');
    ok(bub.nextH.length === 2 && bub.nextH.every(function (v) { return v >= 44; }), '12-02 (점검 N1): 말풍선의 누르는 곳이 44 px 이상 (픽셀 글꼴 · 시스템 글꼴) ' + JSON.stringify(bub.nextH));
    ok(bub.cardBox && bub.cardBox.styleW !== '' && bub.cardBox.w >= 200 && Math.abs(bub.cardBox.mid - bub.cardBox.sceneMid) <= 2, '12-02 (점검 N4): 말풍선을 재 보다 물러선 대사창은 너비를 되찾아 장면 가운데 ' + JSON.stringify(bub.cardBox));

    /* 12-01 P0-6: 직원 말 줄이기 — 같은 열쇠는 들름마다 한 번 (방에 들고 나면 다시) · cafe.hello 는 그날 한 번 · 누른 한마디 (talk) 는 세지 않음 */
    var gate = await p.evaluate(function () {
      [].forEach.call(document.querySelectorAll('dialog[open]'), function (d) { d.close(); });
      var out = {}, esc = function () { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); };
      document.dispatchEvent(new CustomEvent('ppol:room', { detail: { key: 'clothes' } }));
      APP.npcSay('clothes', 'shop.tryon', { item: '줄무늬 셔츠' }); out.first = !!APP.npc; esc();
      out.second = APP.npc === null && (APP.npcSay('clothes', 'shop.tryon', { item: '줄무늬 셔츠' }), APP.npc === null);
      document.dispatchEvent(new CustomEvent('ppol:room', { detail: { key: null } }));
      APP.npcSay('clothes', 'shop.tryon', { item: '줄무늬 셔츠' }); out.nextVisit = !!APP.npc; esc();
      APP.npcSay('cafe', 'cafe.hello'); out.hello1 = !!APP.npc; esc();
      document.dispatchEvent(new CustomEvent('ppol:room', { detail: { key: 'cafe' } }));
      APP.npcSay('cafe', 'cafe.hello'); out.hello2 = APP.npc === null;
      APP.npcSay('clothes', 'talk'); out.talk1 = !!APP.npc; esc(); APP.npcSay('clothes', 'talk'); out.talk2 = !!APP.npc; esc();
      document.dispatchEvent(new CustomEvent('ppol:room', { detail: { key: null } }));
      return out;
    });
    ok(gate.first && gate.second && gate.nextVisit, '입어 보기 줄은 들름마다 첫 번만 · 다시 들르면 다시: ' + JSON.stringify(gate));
    ok(gate.hello1 && gate.hello2, 'cafe.hello 는 그날 처음 한 번만 (다시 들어도)');
    ok(gate.talk1 && gate.talk2, '누른 문어의 한마디는 몇 번이고');
    /* 12-09 (점검 N5): 그날 한 번은 새로고침해도 한 번 — 저장 칸 story.daySaid (덧붙이기만 · 다른 story 칸은 그대로) */
    var saidSaved = await p.evaluate(function () { return JSON.parse(localStorage.getItem('ppolppol_v2')).user.story; });
    ok(saidSaved.daySaid && saidSaved.daySaid.day === '2026-11-21' && saidSaved.daySaid.said['cafe cafe.hello'] === 1 && saidSaved.notices.help === '2026-11-01' && saidSaved.future[0] === 1,
      '12-09 (점검 N5): 그날 한 번 줄은 저장에 (story.daySaid) · 쪽지 · 모르는 칸은 그대로: ' + JSON.stringify(saidSaved.daySaid));
    /* 새로고침 = 같은 저장으로 새 쪽 (이 쪽 p 는 뒤 검사가 쓰니 그대로 둔다) */
    var reSave = JSON.parse(JSON.stringify(SAVE)); reSave.user.story = saidSaved;
    var pr = await open(browser, '?intro=0', { save: reSave });
    var helloAfter = await pr.evaluate(function () {
      [].forEach.call(document.querySelectorAll('dialog[open]'), function (d) { d.close(); });
      var esc = function () { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); };
      APP.npcSay('cafe', 'cafe.hello'); var sameDay = APP.npc === null; esc();
      APP.npcSay('cafe', 'cafe.serve', { item: '딸기 케이크' }); var other = !!APP.npc; esc();
      window.__ppolTest.today = '2026-11-22'; APP.npcSay('cafe', 'cafe.hello'); var nextDay = !!APP.npc; esc();
      var kept = JSON.parse(localStorage.getItem('ppolppol_v2')).user.story.daySaid;
      return { sameDay: sameDay, other: other, nextDay: nextDay, kept: kept };
    });
    ok(helloAfter.sameDay && helloAfter.other && helloAfter.nextDay && helloAfter.kept.day === '2026-11-22',
      '12-09 (점검 N5): 새로고침한 뒤에도 cafe.hello 는 그날 다시 안 나옴 (다른 줄은 그대로) · 다음 날엔 다시: ' + JSON.stringify(helloAfter));
    await pr.context().close();

    /* 11-24: 집에 사는 문어 — 낮엔 처음 만남 인사 (이름표 '토리 · 대본'), 같은 날 다시 누르면 낮 말 · 저장에 만난 날 · 밤엔 '자고 있어.' 한 줄 (대사창 아님) */
    await p.evaluate(function () { window.__ppolLook = Object.assign(window.__ppolLook || {}, { hour: 12 }); });
    await p.click('#btn-npc-sleep-1');
    var r1 = await box(p);
    ok(!r1.hidden && r1.tag === '토리 · 대본' && r1.npc.key === 'home.first', '집에 사는 문어: 처음 만남 (이름표 토리 · 대본): ' + JSON.stringify(r1.npc));
    ok(await p.evaluate(function () { return document.getElementById('btn-npc-sleep-1').getAttribute('aria-label'); }) === '토리', '집 문어 단추의 이름은 그 문어의 이름');
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
    var r2 = await p.evaluate(function () { var k = APP.npcResident('sleep-1'), n = APP.npc; var saved = JSON.parse(localStorage.getItem('ppolppol_v2')).user.story; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return { k: k, key: n && n.key, met: saved.met && saved.met['sleep-1'] }; });
    ok(r2.k === 'say' && r2.key === 'talk' && r2.met === '2026-11-21', '같은 날 다시 → 낮 말 · 만난 날 저장: ' + JSON.stringify(r2));
    var r3 = await p.evaluate(function () { window.__ppolLook.hour = 23; var k = APP.npcResident('sleep-1'), t = document.getElementById('toast'); window.__ppolLook.hour = 12; return { k: k, npc: APP.npc, toast: t.classList.contains('show') && t.textContent }; });
    ok(r3.k === 'sleep' && r3.npc === null && r3.toast === '자고 있어.', '밤엔 자고 있다: "자고 있어." 한 줄 (대사창 아님): ' + JSON.stringify(r3));

    /* ── 2. 게시판 ── */
    await p.click('#btn-plaza-board');
    await p.waitForFunction(function () { return document.getElementById('story-sheet').open; });
    var st = await p.evaluate(function () {
      var d = document.getElementById('story-sheet'), saved = JSON.parse(localStorage.getItem('ppolppol_v2'));
      return { n: d.querySelectorAll('.story-note').length, pics: d.querySelectorAll('canvas.story-pic').length, texts: [].map.call(d.querySelectorAll('.story-note p'), function (x) { return x.textContent; }),
        story: saved.user.story, shells: saved.user.shells, name: saved.octopus.name, h: document.getElementById('story-h').textContent };
    });
    ok(st.n === 4 && st.pics === 4 && st.h === '게시판', '쪽지 넷 · 그림 넷');
    ok(st.texts[0] === '일손 구해요. 문어라면 누구든.' && /부탁해요/.test(st.texts[3]), '쪽지는 이야기 차례대로');
    ok(st.story.notices.help === '2026-11-01' && st.story.notices.leave === '2026-11-21' && st.story.notices.later === 'keep' && st.story.future.length === 1, '본 쪽지 저장 · 예전 값과 모르는 값은 그대로');
    ok(st.shells >= 5 && st.name === '뽈뽈', '다른 저장 값은 그대로');
    await p.evaluate(function () { APP.npcSay('goods', 'shop.hello'); });
    var b4 = await box(p), sheetTop = await p.evaluate(function () { return document.getElementById('story-sheet').getBoundingClientRect().top; });
    var geo = await p.evaluate(function () { var d = document.getElementById('story-sheet'), h = document.getElementById('story-h').getBoundingClientRect(), c = document.getElementById('story-close').getBoundingClientRect(); return { hb: h.bottom, ct: c.top }; });
    ok(!b4.hidden && b4.parent === 'story-sheet' && b4.top >= 0 && (b4.bottom <= sheetTop || (b4.top >= geo.hb && b4.bottom <= geo.ct)), '시트가 열려 있으면 그 위에, 자리가 없으면 시트 머리 아래 · 단추 위에 뜬다: ' + JSON.stringify([b4.top, b4.bottom, sheetTop, geo]));
    ok(await p.evaluate(function () { var b = document.getElementById('npc-box'), r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && b.contains(e); }), '시트 위에서도 누를 수 있다');
    await p.click('#story-close');
    /* 말이 떠 있는 동안 시트가 열리면 그 위로 옮겨 간다 */
    await p.evaluate(function () { APP.npcSay('cafe', 'talk'); APP.openStory(); });
    await p.waitForFunction(function () { return document.getElementById('npc-box').parentNode.id === 'story-sheet'; }, null, { timeout: 3000 }).catch(function () {});
    var b5 = await box(p); ok(!b5.hidden && b5.parent === 'story-sheet' && b5.npc.id === 'cafe', '말하는 중에 시트가 열리면 말이 시트 위로 옮겨 간다');
    await p.keyboard.press('Escape'); ok((await box(p)).hidden && await p.evaluate(function () { return document.getElementById('story-sheet').open; }), 'Esc 는 말만 닫고 시트는 둔다');
    await p.click('#story-close');
    ok(!(await p.evaluate(function () { return document.getElementById('story-sheet').open; })) && (await box(p)).hidden && b4.parent === 'story-sheet' && (await box(p)).parent === 'BODY', '시트를 닫으면 말도 접힌다');
    ok(p.errs.length === 0, '오류 없음: ' + p.errs.join(' | '));
    await p.context().close();

    /* 읽을 시간이 지나면 저절로 넘어간다 (?slow 로 시간을 줄여서 — 상태만 본다) */
    p = await open(browser, '?intro=0&slow=0.02', { save: SAVE });
    var auto = await p.evaluate(function () { return APP.npcSay('cafe', 'cafe.hello'); });
    ok(auto === true && (await box(p)).hidden, '누르지 않아도 읽을 시간이 지나면 닫힌다');
    await p.context().close();

    /* 12-01 (갈래 S 넘겨받음): 가로 화면에서 카드가 세로를 다 채우면 대사창은 카드 옆으로 비켜 선다 */
    p = await open(browser, '?intro=0', { save: SAVE, w: 1000, h: 600, d: 1 });
    var side = await p.evaluate(function () {
      window.__ppolTest.npcHold = true;
      var sc = document.getElementById('scene'), r = sc.getBoundingClientRect(), c = document.createElement('div');
      c.setAttribute('data-npc-avoid', ''); c.style.cssText = 'position:absolute;top:8px;height:' + Math.round(r.height - 16) + 'px;width:232px;left:40px;background:#fff'; sc.appendChild(c);   /* 미용실 목록 카드 꼴 (232px · 물건 곁에 붙어 한쪽으로) */
      APP.npcSay('stylist', 'salon.sit');
      var b = document.getElementById('npc-box').getBoundingClientRect(), k = c.getBoundingClientRect();
      var over = b.right > k.left && b.left < k.right && b.bottom > k.top && b.top < k.bottom;
      c.remove(); return { over: over, box: [b.left | 0, b.top | 0, b.width | 0], card: [k.left | 0, k.right | 0], inView: b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight };
    });
    ok(!side.over && side.inView && side.box[2] >= 180, '가로 화면 · 카드가 세로를 다 채울 때 대사창은 카드 옆에: ' + JSON.stringify(side));
    await p.context().close();

    /* ── 3. 2D: 바깥이 없다 → 아무것도 하지 않는다 ── */
    p = await open(browser, '?intro=0&scene=2d', { save: SAVE });
    ok(await p.evaluate(function () { return APP.sceneMode; }) === '2d', '2D 장면');
    ok(await p.evaluate(function () { return APP.npcSay('clothes', 'shop.hello'); }) === false && (await box(p)).hidden, '2D 에선 npcSay 가 아무것도 안 보인다');
    await p.click('#btn-npc-clothes', { force: true }); ok((await box(p)).hidden, '2D 에선 단추를 눌러도 조용하다');
    ok(await p.evaluate(function () { return APP.openStory(); }) === false && !(await p.evaluate(function () { return document.getElementById('story-sheet').open; })), '2D 에선 게시판도 안 열린다');
    ok(p.errs.length === 0, '2D 오류 없음: ' + p.errs.join(' | '));
    await p.context().close();

    /* ── 4. 처음 세 줄 ── */
    var LINES = ['도시의 회사에 다녔어. 나만 빼고 다 똑똑한 문어였고, 다들 아주 열심히 일했어.', '나는 지쳐서, 조용한 바닷가 마을로 왔어.', '다락에 올라가 보니, 문어 하나가 깨어 있었어.'];
    function story(pg) { return pg.evaluate(function () { var e = document.getElementById('story-intro'), l = document.getElementById('story-line'), f = document.getElementById('story-fast'); return { hidden: e.hidden, text: l.textContent, name: document.getElementById('name-dialog').open, phase: INTRO.phase, n: e.getAttribute('data-n'), state: e.getAttribute('data-state'), on: l.querySelectorAll('span.on').length, len: l.querySelectorAll('span').length, fast: !!f && !f.hidden && e.getAttribute('data-fast') === '1' }; }); }
    /* 12-15: 글자가 차례로 찍힌다 — 짧게 누르기는 페이지 안에서 한 번에 (찍는 중인지 · 다 찍혔는지가 검사 사이에 바뀌지 않게). 손가락 하나의 pointerdown → pointerup → click */
    function taps(pg, times, ifTyping) { return pg.evaluate(function (a) { var k = a[0], e = document.getElementById('story-intro'), l = document.getElementById('story-line'), nx = document.getElementById('story-next'), out = [];
      function st() { return { n: e.getAttribute('data-n'), state: e.getAttribute('data-state'), on: l.querySelectorAll('span.on').length, len: l.querySelectorAll('span').length, text: l.textContent }; }
      out.push(st()); if (a[1] && out[0].state !== 'typing') return out;   /* ifTyping: 찍는 중일 때만 누른다 (이미 다 찍혔으면 그대로) */
      for (var j = 0; j < k; j++) { nx.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 })); nx.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 })); nx.click(); out.push(st()); } return out; }, [times, !!ifTyping]); }
    async function toTitle(pg) { await pg.waitForFunction(function () { return INTRO.phase === 'title'; }, null, { timeout: 15000 }); }
    p = await open(browser, '?intro=1&story=1');
    await toTitle(p);
    var s0 = await story(p); ok(s0.hidden && !s0.name, '타이틀까지는 세 줄이 안 보인다');
    await p.mouse.click(180, 400);
    var s1 = await story(p); ok(!s1.hidden && s1.text === LINES[0] && !s1.name && s1.phase === 'title', '타이틀을 누르면 첫 줄 (이름 창보다 먼저)');
    ok(await p.evaluate(function () { var f = document.getElementById('story-fast'); return document.getElementById('story-line').getAttribute('aria-live') === 'polite' && !document.getElementById('story-skip') && !!f && f.hidden && !!f.querySelector('.story-fast-ico') && f.textContent.trim() === 'x 2'; }), '낭독 · 건너뛰기 단추는 없다 · 2배속 표시는 숨어 있다');
    ok(s1.len === LINES[0].length, '줄 글자는 처음부터 다 들어 있다 (보이기만 차례로): ' + s1.on + '/' + s1.len);
    var t1 = await taps(p, 1, true); ok(t1.length === 1 || (t1[0].on < t1[0].len && t1[1].n === '1' && t1[1].state === 'rest' && t1[1].on === t1[1].len && t1[1].text === LINES[0]), '찍는 중에 누르면 그 줄이 마저 보인다 (넘어가지 않는다): ' + JSON.stringify(t1));
    var t2 = await taps(p, 2);   /* 다 보인 첫 줄에서: 누르면 둘째 줄이 처음부터 찍히고, 또 누르면 마저 */
    ok(t2[0].state === 'rest' && t2[1].n === '2' && t2[1].text === LINES[1] && t2[1].state === 'typing' && t2[1].on === 0 && t2[2].n === '2' && t2[2].state === 'rest' && t2[2].on === t2[2].len, '다 보인 줄에서 누르면 둘째 줄 (처음부터 찍는다) · 또 누르면 마저: ' + JSON.stringify(t2));
    await p.keyboard.press('Enter'); var s2 = await story(p); ok(s2.text === LINES[2] && s2.n === '3', 'Enter 로 셋째 줄');
    await taps(p, 1, true);
    ok((await story(p)).state === 'rest' && !(await story(p)).name, '셋째 줄이 다 보여도 누르기 전엔 넘어가지 않는다');
    await p.mouse.click(180, 300);
    await p.waitForFunction(function () { return document.getElementById('name-dialog').open; }, null, { timeout: 8000 });
    var s3 = await story(p); ok(s3.name, '세 줄 뒤에 이름 짓기');
    await p.waitForFunction(function () { return document.getElementById('story-intro').hidden; });
    ok(await p.evaluate(function () { return APP.state.user.story.intro; }) === '2026-11-21', '본 날짜를 적는다');
    ok(await p.evaluate(function () { var called = false; var shown = APP.storyIntro(function () { called = true; }); return shown === false && called && document.getElementById('story-intro').hidden; }), '다시 부르면 안 보이고 바로 넘어간다 (한 번만)');
    ok(p.errs.length === 0, '세 줄 오류 없음: ' + p.errs.join(' | '));
    await p.context().close();

    /* 꾹 누르면 2배속 (12-15 — 건너뛰기 단추 대신) · Esc · 모션 감소 */
    p = await open(browser, '?intro=1&story=1'); await toTitle(p);
    var ghost = await p.evaluate(function () { INTRO.dismiss(); document.getElementById('story-next').click(); var e = document.getElementById('story-intro'); return [e.hidden, document.getElementById('story-line').textContent, e.getAttribute('data-state')]; });
    ok(ghost[0] === false && ghost[1] === LINES[0] && ghost[2] === 'typing', '타이틀을 누른 그 손가락의 click 은 첫 줄을 넘기지도 마저 보이지도 않는다: ' + ghost[2]);
    var hold = await p.evaluate(async function () {   /* 꾹 눌렀다 떼기: 0.25초 뒤부터 2배속 표시, 떼면 꺼지고 그 손가락의 click 은 '누르기' 가 아니다 */
      var e = document.getElementById('story-intro'), l = document.getElementById('story-line'), nx = document.getElementById('story-next'), f = document.getElementById('story-fast'), r = {};
      function st() { return { n: e.getAttribute('data-n'), state: e.getAttribute('data-state'), on: l.querySelectorAll('span.on').length, len: l.querySelectorAll('span').length, fast: !f.hidden && e.getAttribute('data-fast') === '1' }; }
      nx.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 })); r.down = st();
      await new Promise(function (res) { setTimeout(res, 330); });
      r.held = st(); r.box = f.getBoundingClientRect().width; r.fs = parseFloat(getComputedStyle(f).fontSize);
      nx.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 })); nx.click(); r.up = st();
      return r;
    });
    ok(hold.down.fast === false && hold.held.fast === true && hold.box > 0 && hold.fs >= 16, '꾹 누르면 (0.25초 뒤) >> x 2 가 뜬다: ' + JSON.stringify(hold));
    ok(hold.up.fast === false && hold.up.n === '1' && hold.up.state === 'typing' && hold.up.on < hold.up.len && hold.up.on > 0, '떼면 표시가 꺼지고, 뗀 손가락은 줄을 넘기지도 마저 보이지도 않는다: ' + JSON.stringify(hold.up));
    await p.mouse.move(180, 300); await p.mouse.down();   /* 진짜 누름을 떼지 않고 끝까지: 줄이 스스로 넘어가 이름 짓기까지 */
    await p.waitForFunction(function () { return document.getElementById('story-intro').getAttribute('data-fast') === '1' && !document.getElementById('story-fast').hidden; }, null, { timeout: 5000 });
    await p.waitForFunction(function () { return document.getElementById('name-dialog').open && document.getElementById('story-intro').hidden; }, null, { timeout: 20000 });
    await p.mouse.up();
    ok(await p.evaluate(function () { return !!APP.state.user.story.intro && document.getElementById('name-dialog').open && document.getElementById('story-fast').hidden && !APP.state.octopus.name; }), '꾹 누른 채 끝까지 가면 이름 짓기 · 본 것으로 적는다 · 손을 떼도 이름 창은 그대로');
    ok(p.errs.length === 0, '꾹 누르기 오류 없음: ' + p.errs.join(' | '));
    await p.context().close();
    p = await open(browser, '?intro=1&story=1'); await toTitle(p); await p.keyboard.press('Enter');   /* 자판: Enter 를 누르고 있으면 2배속 */
    ok(!(await story(p)).hidden, '첫 줄');
    await p.keyboard.down('Enter');
    await p.waitForFunction(function () { return document.getElementById('story-intro').getAttribute('data-fast') === '1'; }, null, { timeout: 5000 });
    await p.waitForFunction(function () { return document.getElementById('name-dialog').open && document.getElementById('story-intro').hidden; }, null, { timeout: 20000 });
    await p.keyboard.down('Enter');   /* 누르고 있는 자판의 되풀이 keydown — 막 뜬 이름 창이 이 Enter 를 받으면 안 된다 */
    ok(await p.evaluate(function () { return document.getElementById('name-dialog').open && !APP.state.octopus.name; }), '누르고 있던 Enter 가 이름 창을 닫지 않는다');
    await p.keyboard.up('Enter');
    ok(await p.evaluate(function () { return !!APP.state.user.story.intro && document.getElementById('name-dialog').open; }), '자판으로 꾹 눌러 끝까지 가도 본 것으로 적는다');
    await p.context().close();
    p = await open(browser, '?intro=1&story=1', { reduced: true }); await toTitle(p); await p.keyboard.press('Enter');
    var sr = await story(p); ok(!sr.hidden && sr.text === LINES[0] && sr.state === 'rest' && sr.on === sr.len, '모션 감소 · 자판: 첫 줄이 한꺼번에 나타난다 (찍지 않는다)');
    ok(await p.evaluate(function () { return getComputedStyle(document.getElementById('story-intro')).animationName === 'none'; }), '모션 감소면 나타나는 움직임이 없다');
    await p.keyboard.press('Escape');
    await p.waitForFunction(function () { return document.getElementById('name-dialog').open && document.getElementById('story-intro').hidden; }, null, { timeout: 8000 });
    ok(await p.evaluate(function () { return !!APP.state.user.story.intro; }), 'Esc 로 나간다 (자판 · 본 것으로 적는다)');
    await p.context().close();

    /* 이름이 있는 사람 · 자동화 기본값: 안 보인다 (기존 입장 검사 그대로) */
    p = await open(browser, '?intro=1&story=1', { save: SAVE }); await toTitle(p); await p.mouse.click(180, 400);
    await p.waitForFunction(function () { return INTRO.phase === 'done'; }, null, { timeout: 8000 });
    ok((await story(p)).hidden && (await story(p)).text === '', '이름을 지은 사람에겐 안 보인다');
    await p.context().close();
    p = await open(browser, '?intro=1'); await toTitle(p); await p.mouse.click(180, 400);
    await p.waitForFunction(function () { return document.getElementById('name-dialog').open; }, null, { timeout: 8000 });
    ok((await story(p)).hidden, '자동화 브라우저는 ?story=1 없이는 예전 그대로 (타이틀 → 이름 짓기)');
    await p.context().close();
  } catch (e) { fail++; console.log('  FAIL (예외) ' + (e && e.stack || e)); }
  /* ── 4. 문어에게 말 걸러 가는 걸음 (12-12 주인 제보) ───────────────────────────────────────────
     "소금이한테 말 걸려고 하는데 얘 누르면 갑자기 집 앞까지 질주해버리는 버그가 있음."
     먼 데서 문어 단추를 누르면 먼저 곁까지 걸어간다 — 그 걸음이 혼자 걷기 규칙 (길이 4 m 넘으면 뛴다) 을 써서
     5.6 m/s 로 달려갔다. 사람에게 가는 걸음은 걷는 걸음이어야 한다 (가게 · 문 · 무대 단추는 그대로 뛴다) */
  console.log('4. 문어에게 가는 걸음 — 걷는다');
  try {
    var wctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR' });
    await wctx.addInitScript(pxSceneInit);
    await wctx.addInitScript(function () { window.__ppolTest = { today: '2026-12-12' }; window.__ppolAwakeMs = 0; window.__ppolLook = { hour: 14 }; });
    var wp = await wctx.newPage(), werrs = [];
    wp.on('pageerror', function (e) { werrs.push(e.message); });
    await wp.goto(URL + '?intro=0&style=pixel');
    if (await wp.$('#name-dialog[open]')) { await wp.fill('#name-in', '뚜루'); await wp.click('#name-form button[type=submit]'); await wp.waitForSelector('#name-dialog[open]', { state: 'hidden' }); }
    await wp.waitForFunction(function () { return window.APP && APP.scene && document.documentElement.classList.contains('booted'); }, null, { timeout: 40000 });
    await wp.waitForTimeout(1200);
    var sim = async function (ms) { var end = Date.now() + ms; while (Date.now() < end) { await wp.evaluate(function () { try { APP.scene.debugSim(0.05, 2); } catch (e) {} }); await wp.waitForTimeout(16); } };
    await wp.evaluate(function () { APP.goRoom('yard'); }); await sim(5000);
    await wp.evaluate(function () { APP.goPlace && APP.goPlace('village'); }); await sim(4000);
    ok(await wp.evaluate(function () { return !!(APP.scene.wide && APP.scene.wide().on); }), '넓은 마을이 켜져 있다');
    var walkTo = async function (btn, from) {   /* from = [s, t] 에 세우고 누른다 · 0.2 초마다 자리를 재서 평균 속도 */
      await wp.evaluate(function (a) { APP.scene.debugPlayerAt((a[0] + a[1]) * Math.SQRT1_2, (a[0] - a[1]) * Math.SQRT1_2); }, from);
      await wp.evaluate(function () { APP.scene.debugSim(0.05, 6); });
      var a0 = await wp.evaluate(function () { return APP.scene.player().at; });
      await wp.evaluate(function (id) { var b = document.getElementById(id); b._vilGo = false; b.click(); }, btn);
      var t = 0, moved = 0, prev = a0, s = null, guard = 0;
      while (guard++ < 400) {
        await wp.evaluate(function () { APP.scene.debugSim(0.05, 4); });   /* 0.2 초 */
        t += 0.2;
        s = await wp.evaluate(function () { var q = APP.scene.player(), b = document.getElementById('npc-box'); return { at: q.at, walking: !!q.walking, talk: b && !b.hidden ? b.dataset.npc : null }; });
        moved += Math.hypot(s.at[0] - prev[0], s.at[2] - prev[2]); prev = s.at;
        if (!s.walking) break;
      }
      await wp.evaluate(function () { APP.scene.debugSim(0.05, 8); });
      return { from: a0, to: s.at, talk: s.talk, m: Math.hypot(s.at[0] - a0[0], s.at[2] - a0[2]), simS: t, speed: t > 0.2 ? moved / t : 0 };
    };
    var spot = await wp.evaluate(function () { var s = VILLAGE.spot('btn-npc-sleep-2'); return { stand: s.stand }; });
    var a = await walkTo('btn-npc-sleep-2', [42, 0]);
    ok(a.m > 4, '소금 (광장에서) — 먼 데서 눌러 먼저 걸어간다 (' + a.m.toFixed(2) + ' m)');
    ok(a.speed <= 3.2, '소금에게 가는 걸음은 걷는다 — 평균 ' + a.speed.toFixed(2) + ' m/s (≤ 3.2 · 예전엔 5.6 질주)');
    ok(a.talk === 'sleep-2' && Math.hypot((a.to[0] + a.to[2]) * Math.SQRT1_2 - spot.stand[0], (a.to[0] - a.to[2]) * Math.SQRT1_2 - spot.stand[1]) <= 0.5, '소금 앞 서는 자리에 서서 말이 걸린다 (' + a.talk + ')');
    await wp.evaluate(function () { var n = document.getElementById('npc-next'); if (n) n.click(); var m = document.getElementById('npc-next'); if (m) m.click(); });
    await sim(300);
    var b2 = await walkTo('btn-npc-clothes', [20.6, 0]);
    ok(b2.speed <= 3.2 && b2.talk === 'clothes', '가게 문어에게 가는 걸음도 걷는다 — 평균 ' + b2.speed.toFixed(2) + ' m/s · 말 ' + b2.talk);
    await wp.evaluate(function () { var n = document.getElementById('npc-next'); if (n) n.click(); var m = document.getElementById('npc-next'); if (m) m.click(); });
    await sim(300);
    var c3 = await walkTo('btn-npc-sleep-2', spot.stand);
    ok(Math.hypot(c3.to[0] - c3.from[0], c3.to[2] - c3.from[2]) < 0.05 && c3.talk === 'sleep-2', '서는 자리에서 누르면 그 자리에서 말한다 (걷지 않는다)');
    ok(werrs.length === 0, '오류 없음 (걸음): ' + werrs.slice(0, 2).join(' | '));
    await wctx.close();
  } catch (e) { fail++; console.log('  FAIL (예외: 걸음) ' + (e && e.stack || e)); }

  /* ── 12-13 (트랙2) 대사 · 놀이 루프: 같은 줄이 반복되지 않는다 · 부탁은 눌러서 (아래 세 가지) ── */
  try {
    console.log('\n== 12-13 트랙2: 톡 줄 돌리기 · 눌러서 부탁 · 사이가 깊으면 줄이 늘어난다');
    /* A. 문어 톡: 한 차례를 끝내고 세 번 톡 → 같은 줄만 나오지 않는다 */
    var ap = await open(browser, '?intro=0', { save: SAVE });
    await ap.evaluate(function () { window.__ppolTest.npcHold = true; window.__ppolAwakeMs = 120000; });
    await ap.waitForTimeout(700);
    await ap.evaluate(function () { window.__ppolTest.hint = ''; });
    await ap.click('#btn-go');
    await ap.waitForTimeout(400);
    await ap.waitForSelector('#btn-go.can-skip', { timeout: 30000 }); await ap.click('#btn-go');
    await ap.waitForFunction(function () { var b = document.getElementById('btn-go'); return b && !b.classList.contains('away') && !(window.APP && APP.goResting); }, null, { timeout: 60000 });
    await ap.waitForTimeout(600);
    var taps = [];
    for (var ti = 0; ti < 3; ti++) {
      await ap.evaluate(function () { APP.tapOct(); });
      await ap.waitForTimeout(260);
      taps.push(await ap.evaluate(function () { var b = document.getElementById('oct-bubble'); return b && !b.hidden ? b.textContent : ''; }));
      await ap.evaluate(function () { var b = document.getElementById('oct-bubble'); if (b) b.hidden = true; });
      await ap.waitForTimeout(120);
    }
    var tapUniq = taps.filter(function (x, i) { return x && taps.indexOf(x) === i; });
    ok(taps.every(function (x) { return !!x; }) && tapUniq.length >= 2, '한 차례에 톡을 세 번 하면 다른 줄이 나온다 (예전엔 같은 줄 셋) — ' + JSON.stringify(taps));
    ok(taps.filter(function (x, i) { return i && x === taps[i - 1]; }).length === 0, '연달아 같은 줄이 나오지 않는다');
    await ap.context().close();

    /* B. 오늘의 부탁 — 이웃을 누르면 부탁하는 말 · 다 하고 누르면 그 자리에서 답례 (조개 +2) */
    var DAY = '2026-11-21';
    var fr = { v: 1, at: '2026-11-01', n: {}, let: [], fav: { day: DAY, id: 'clothes', act: 'gift', need: 1, paid: false }, act: null };
    var fsave = JSON.parse(JSON.stringify(SAVE)); fsave.user.story.friends = fr;
    var bp = await open(browser, '?intro=0', { save: fsave });
    await bp.evaluate(function () { window.__ppolTest.npcHold = true; if (typeof APP.scene.villageNear === 'function') APP.scene.villageNear = function () { return true; }; });
    await bp.waitForTimeout(700);
    await bp.click('#btn-npc-clothes'); await bp.waitForTimeout(350);
    var f1 = await box(bp);
    ok(!f1.hidden && /골라라|매긴다/.test(f1.text) && f1.npc && f1.npc.key === 'friend.fav', '그 이웃을 누르면 부탁하는 말 (대본 talk 대신): ' + f1.text);
    await bp.keyboard.press('Escape'); await bp.waitForTimeout(250);
    var s0 = await bp.evaluate(function () { return APP.state.user.shells | 0; });
    await bp.evaluate(function () { FRIENDSHIP.mark(APP.state, 'gift', '2026-11-21'); APP.save(); });
    await bp.click('#btn-npc-clothes'); await bp.waitForTimeout(450);
    var s1 = await bp.evaluate(function () { return APP.state.user.shells | 0; });
    var ts = await bp.evaluate(function () { var t = document.getElementById('toast'); return t && t.classList.contains('show') ? t.textContent : ''; });
    ok(s1 === s0 + 2 && /답례/.test(ts), '다 하고 누르면 그 자리에서 답례 (조개 ' + s0 + ' → ' + s1 + ' · ' + ts + ')');
    await bp.keyboard.press('Escape'); await bp.waitForTimeout(250);
    await bp.click('#btn-npc-clothes'); await bp.waitForTimeout(350);
    var f2 = await box(bp);
    ok(!f2.hidden && !(f2.npc && f2.npc.key === 'friend.fav'), '답례를 받은 뒤엔 부탁을 다시 꺼내지 않는다');
    await bp.context().close();

    /* C. 사이가 깊으면 (아는 사이) 대본 5줄 + 그 이웃의 씨앗 줄 */
    var fr2 = { v: 1, at: '2026-11-01', n: { clothes: { p: 9, talk: '', gift: '', gk: '', shown: {} } }, let: [], fav: null, act: null };
    var csave = JSON.parse(JSON.stringify(SAVE)); csave.user.story.friends = fr2;
    var cp = await open(browser, '?intro=0', { save: csave });
    await cp.evaluate(function () { window.__ppolTest.npcHold = true; });
    await cp.waitForTimeout(700);
    var said = [];
    for (var ci = 0; ci < 9; ci++) {
      said.push(await cp.evaluate(function () { APP.npcSay('clothes', 'talk'); return document.getElementById('npc-text').textContent; }));
      await cp.keyboard.press('Escape'); await cp.waitForTimeout(110);
    }
    var su = said.filter(function (x, i) { return x && said.indexOf(x) === i; });
    ok(su.length >= 6, '아는 사이 — 말풀이 대본 5줄보다 늘어난다 (' + su.length + '줄)');
    ok(su.some(function (x) { return /치수는 다리로|둥글어서|실 색은/.test(x); }), '늘어난 줄은 그 이웃의 씨앗 줄 (docs/NPC_BIBLE.md 4절)');
    await cp.context().close();
  } catch (e) { fail++; console.log('  FAIL (예외: 트랙2) ' + (e && e.stack || e)); }

  await browser.close();
  console.log('test-npc-live: ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
