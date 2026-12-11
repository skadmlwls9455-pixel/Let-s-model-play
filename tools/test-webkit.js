#!/usr/bin/env node
/* tools/test-webkit.js — 아이폰 사파리와 같은 엔진 (WebKit) 으로 한 바퀴. 실패하면 exit 1.
 *
 *   npx playwright install webkit   (처음 한 번)
 *   node tools/test-webkit.js        (-v: 통과한 검사도 한 줄씩)
 *
 * 왜: 주인은 아이폰이 없다 (12-11). 출시 전 안전 묶음 (js/keep-save.js · 점검 rel-02) 은 아이폰에서만 보이는 글이 있어서
 *     크롬 스모크로는 안 보인다. Playwright 의 WebKit 에 아이폰 기기 설정 (화면 · 터치 · 아이폰 UA) 을 씌워 그 길을 지나가 본다.
 * 진짜 아이폰과 다른 점: 리눅스에서 도는 WebKit 이라 iOS 의 기록 지우기 (7일 규칙) · 홈 화면 앱 · 저장 공간 정책 ·
 *     GPU 는 흉내 내지 못한다. 여기서 잡는 것은 'WebKit 에서 코드가 깨지는가' 와 '아이폰 UA 일 때 안내 길이 도는가' 까지다.
 *
 *   1 첫 실행: 쪽 오류 없이 부팅 · 이름 짓기 · 기록이 저장되고 새로고침해도 그대로 · 아이폰으로 알아봄 · 기록 지키기 부탁이 끝까지 돈다 (throw 없음)
 *   2 며칠 지난 기록: 설정 › 기록의 아이폰 한 줄 · 한 번만 뜨는 내보내기 알림 (다시 열면 안 뜸) — 브라우저가 기록을 지켜 주기로 했으면 둘 다 없어야 맞다
 *   3 내보내기: 설정의 [내보내기] 가 파일 하나를 내려받는다 (기록 JSON · 이름 그대로)
 */
'use strict';
var path = require('path');
var fs = require('fs');

var http = require('http');
var ROOT = path.resolve(__dirname, '..');
var INDEX = '';   /* http://127.0.0.1:<빈 포트>/index.html — 아이폰은 https 로 연다. file:// 는 WebKit 이 같은 폴더 읽기를 막아서 (Origin null) 진짜와 다르다 */
var MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
function serve() {   /* 저장소 뿌리를 127.0.0.1 빈 포트에 (읽기만) */
  return new Promise(function (resolve) {
    var srv = http.createServer(function (req, res) {
      var u = '/'; try { u = decodeURIComponent(String(req.url || '/').split('?')[0]); } catch (e) { u = '/'; }
      if (u === '/') u = '/index.html';
      var f = path.normalize(path.join(ROOT, u));
      if (f.indexOf(ROOT + path.sep) !== 0) { res.writeHead(403); res.end(); return; }
      fs.stat(f, function (err, st) {
        if (err || !st.isFile()) { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('404'); return; }
        res.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'content-length': st.size, 'cache-control': 'no-store' });
        fs.createReadStream(f).pipe(res);
      });
    });
    srv.listen(0, '127.0.0.1', function () { resolve(srv); });
  });
}
var VERBOSE = process.argv.indexOf('-v') >= 0;
var DEVICE = 'iPhone 13';
var passes = 0, failures = 0;
function check(ok, label, extra) { if (ok) { passes++; if (VERBOSE) console.log('  ok  ' + label); } else { failures++; console.log('  FAIL ' + label + (extra != null ? ' — ' + JSON.stringify(extra) : '')); } }

var pw;
try { pw = require('playwright'); } catch (e) { console.log('playwright 가 없다 — npm install --no-save playwright 뒤 npx playwright install webkit'); process.exit(1); }
var KS = require(path.join(ROOT, 'js', 'keep-save.js'));

/* 쪽 오류 · console.error 를 모은다 (에셋 · 글꼴 · 막아 둔 바깥 요청 실패는 폴백 설계라 뺀다) */
function watch(page, bag) {
  page.on('pageerror', function (e) { bag.push('pageerror: ' + e.message); });
  page.on('console', function (m) {
    if (m.type() !== 'error') return;
    var t = m.text();
    if (/Failed to load resource|ERR_|net::|fonts\.g|access control|Cross origin|cancelled|WebGL|webgl|GPU/i.test(t)) return;
    bag.push('console.error: ' + t);
  });
}
/* 알림 (#toast) 에 뜬 글을 다 적어 둔다 — 2.5 초 뒤 사라져도 시험이 볼 수 있게 */
var TOAST_LOG = "window.__toasts = []; document.addEventListener('DOMContentLoaded', function () { var t = document.getElementById('toast'); if (!t) return; new MutationObserver(function () { var s = (t.textContent || '').trim(); if (s && window.__toasts[window.__toasts.length - 1] !== s) window.__toasts.push(s); }).observe(t, { childList: true, characterData: true, subtree: true }); });";

/* 내려받기 실패를 알아보려고: 코드가 부른 a.click() 마다 download 이름 · 문서에 붙어 있었나 · 열린 모달 창이 있었나 */
var A_CLICKS = "window.__aclicks = []; (function () { var c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { try { window.__aclicks.push({ download: this.getAttribute('download') || '', href: String(this.href || '').slice(0, 12), connected: this.isConnected, modal: !!document.querySelector('dialog[open]') }); } catch (e) {} return c.apply(this, arguments); }; })();";

async function open(browser, init) {
  var dev = pw.devices[DEVICE];
  var ctx = await browser.newContext(Object.assign({}, dev, { locale: 'ko-KR', colorScheme: 'light', acceptDownloads: true }));
  await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
  await ctx.addInitScript({ content: TOAST_LOG });
  for (var s of (init || [])) await ctx.addInitScript({ content: s });
  await ctx.route(function (u) { return /^https?:/.test(u.href) && u.hostname !== '127.0.0.1'; }, function (r) { return r.abort(); });   /* 위키 · 순위 서버 · 글꼴 CDN 은 막는다 (오프라인 폴백 길) */
  await ctx.addInitScript({ content: A_CLICKS });
  var page = await ctx.newPage(), bag = [];
  watch(page, bag);
  return { ctx: ctx, page: page, bag: bag };
}
async function booted(page) {
  await page.waitForFunction(function () { return !!(window.APP && document.documentElement.classList.contains('booted')); }, null, { timeout: 60000 });
}
async function settingsText(page) {
  await page.click('#btn-settings');
  await page.waitForSelector('#settings-sheet[open]', { timeout: 10000 });
  var o = await page.evaluate(function () { var k = document.getElementById('set-keep'); return { keep: k ? k.textContent.trim() : '', exp: !!document.getElementById('set-export') }; });
  return o;
}

(async function main() {
  var srv = await serve();
  INDEX = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  var browser = await pw.webkit.launch();
  console.log('WebKit ' + browser.version() + ' · ' + DEVICE);
  try {
    /* ── 1 첫 실행 ── */
    console.log('== 1 첫 실행');
    var A = await open(browser), p = A.page;
    await p.goto(INDEX + '?dev=0&intro=0');
    await p.waitForSelector('#name-dialog[open]', { timeout: 60000 });
    await p.fill('#name-in', '안개');
    await p.click('#name-form button[type=submit]');
    await p.waitForSelector('#name-dialog[open]', { state: 'hidden', timeout: 10000 });
    await p.waitForTimeout(800);
    var a1 = await p.evaluate(function () {
      var sv = null; try { sv = JSON.parse(localStorage.getItem('ppolppol_v2') || 'null'); } catch (e) { sv = 'bad'; }
      return { name: sv && sv.octopus && sv.octopus.name, ios: !!(window.KEEPSAVE && KEEPSAVE.isIOS(navigator)), ks: window.KEEPSAVE ? KEEPSAVE.state() : 'none', ua: navigator.userAgent, persist: !!(navigator.storage && navigator.storage.persist), mode: document.documentElement.getAttribute('data-layout') };
    });
    check(a1.name === '안개', '이름이 기록에 저장됨', a1.name);
    check(a1.ios, '아이폰으로 알아봄 (UA)', a1.ua);
    await p.waitForFunction(function () { return window.KEEPSAVE && ['granted', 'denied', 'unsupported', 'skipped'].indexOf(KEEPSAVE.state()) >= 0; }, null, { timeout: 15000 }).catch(function () {});
    var ks1 = await p.evaluate(function () { return KEEPSAVE.state(); });
    check(['granted', 'denied', 'unsupported'].indexOf(ks1) >= 0, '기록 지키기 부탁이 끝까지 돎 (WebKit 은 묻는 창 없이)', ks1);
    console.log('   persist() ' + (a1.persist ? '있음' : '없음') + ' → ' + ks1 + ' · 배치 ' + a1.mode);
    await p.reload(); await booted(p); await p.waitForTimeout(600);
    var a2 = await p.evaluate(function () { return { name: APP.state.octopus.name, nameOpen: !!document.querySelector('#name-dialog[open]') }; });
    check(a2.name === '안개' && !a2.nameOpen, '새로고침해도 같은 문어 (이름 창 안 뜸)', a2);
    check(A.bag.length === 0, '첫 실행 쪽 오류 없음', A.bag.slice(0, 5));
    await A.ctx.close();

    /* ── 2 며칠 지난 기록 (아이폰 안내 한 줄 · 한 번만 뜨는 알림) ── */
    console.log('== 2 며칠 지난 기록');
    var SEED = "try { if (!localStorage.getItem('__wk_seed')) { localStorage.setItem('__wk_seed', '1'); localStorage.setItem('ppolppol_v2', JSON.stringify({ v: 2, octopus: { name: '안개', days: ['2026-12-01', '2026-12-04', '2026-12-08'] } })); } } catch (e) {}";
    var B = await open(browser, [SEED]), q = B.page;
    await q.goto(INDEX + '?dev=0&intro=0'); await booted(q);
    await q.waitForFunction(function () { return window.KEEPSAVE && ['granted', 'denied', 'unsupported'].indexOf(KEEPSAVE.state()) >= 0; }, null, { timeout: 15000 }).catch(function () {});
    var kept = await q.evaluate(function () { return KEEPSAVE.kept(); });
    await q.waitForTimeout(8000);   /* app.js: 입장이 끝난 뒤 6 초에 keepTip */
    var t1 = await q.evaluate(function () { return window.__toasts.slice(); });
    var tipN = t1.filter(function (s) { return s === KS.TEXT.tip; }).length;
    var st = await settingsText(q);
    if (kept) {
      console.log('   이 WebKit 은 기록을 지켜 주기로 했다 → 안내 없음이 맞다');
      check(tipN === 0, '지켜진 기록엔 알림 없음', t1);
      check(st.keep === '', '지켜진 기록엔 설정 한 줄 없음', st.keep);
    } else {
      check(tipN === 1, '내보내기 알림 한 번', t1);
      check(st.keep === KS.TEXT.safari, '설정 › 기록에 아이폰 한 줄', st.keep);
    }
    check(st.exp, '설정에 [내보내기] 단추');
    await q.click('#set-close');
    await q.reload(); await booted(q); await q.waitForTimeout(8000);
    var t2 = await q.evaluate(function () { return window.__toasts.slice(); });
    check(t2.filter(function (s) { return s === KS.TEXT.tip; }).length === 0, '다시 열면 알림 안 뜸 (한 번만)', t2);

    /* ── 3 내보내기 ── */
    console.log('== 3 내보내기');
    await settingsText(q);
    var where = await q.evaluate(function () { var b = document.getElementById('set-export'); if (!b) return null; b.scrollIntoView({ block: 'center' }); var r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); var d = document.getElementById('settings-sheet'), dr = d.getBoundingClientRect(), cs = getComputedStyle(d); return { sheet: { r: [Math.round(dr.top), Math.round(dr.height)], sh: d.scrollHeight, ch: d.clientHeight, st: d.scrollTop, mh: cs.maxHeight, oy: cs.overflowY, pos: cs.position, inset: [cs.top, cs.bottom].join(' '), disp: cs.display, tf: cs.transform, anim: cs.animationName }, dvh: CSS.supports('height', '1dvh'), r: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], vw: innerWidth, vh: innerHeight, hit: e ? (e.id || e.tagName) + (e.className ? '.' + String(e.className).split(' ')[0] : '') : null }; });
    /* 설정 시트가 열리는 연출 (fade-only · px-rise-8) 이 WebKit 에서 끝까지 도는지: 연 뒤 0.1 · 0.6 · 2 초의 불투명도 */
    var fades = [];
    for (var ms of [100, 500, 1400]) { await q.waitForTimeout(ms); fades.push(await q.evaluate(function () { var d = document.getElementById('settings-sheet'), c = getComputedStyle(d); return { op: c.opacity, tf: c.transform, an: d.getAnimations().map(function (a) { return (a.animationName || '?') + ':' + a.playState + '@' + Math.round(a.currentTime || 0); }).join(',') }; })); }
    console.log('   설정 시트 연출: ' + JSON.stringify(fades) + ' · 시간줄 ' + await q.evaluate(function () { return Math.round(document.timeline.currentTime || -1); }));
    fs.mkdirSync(path.join(ROOT, 'ci-shots'), { recursive: true });
    await q.screenshot({ path: path.join(ROOT, 'ci-shots', 'webkit-settings.png') }).catch(function () {});
    check(+fades[fades.length - 1].op === 1, '설정 창이 열리면 2 초 안에 다 보인다 (불투명도 1)', fades);
    /* 시트 본문을 손가락으로 끝까지 민 것처럼 (scrollTop) — WebKit 은 맨 위 층 <dialog> 안에서 scrollIntoView 가 안 움직였다 */
    var after = await q.evaluate(function () { var d = document.getElementById('settings-sheet'); d.scrollTop = d.scrollHeight; var b = document.getElementById('set-export'), r = b.getBoundingClientRect(), up = [];
      for (var e = b; e && e !== document; e = e.parentElement) { var c = getComputedStyle(e); if (c.visibility !== 'visible' || c.display === 'contents' || (c.contentVisibility && c.contentVisibility !== 'visible') || +c.opacity < 1 || e.inert) up.push((e.id || e.tagName) + ':' + [c.visibility, c.display, c.contentVisibility, c.opacity, e.inert ? 'inert' : ''].join('/')); }
      var hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { st: d.scrollTop, top: Math.round(r.top), cv: typeof b.checkVisibility === 'function' ? [b.checkVisibility(), b.checkVisibility({ visibilityProperty: true }), b.checkVisibility({ opacityProperty: true })] : null, up: up, hit: hit ? (hit.id || hit.tagName) : null, n: document.querySelectorAll('#set-export').length }; });
    await q.waitForTimeout(300);
    var dlP = q.waitForEvent('download', { timeout: 20000 }).catch(function (e) { return e; });
    var clickErr = await q.click('#set-export', { timeout: 8000 }).then(function () { return null; }).catch(function (e) { return String(e && e.message || e).split('\n').slice(0, 12).join(' | '); });
    var how = 'tap';
    if (clickErr) { how = 'el.click'; await q.evaluate(function () { document.getElementById('set-export').click(); }); }   /* 누르기 검사가 막혀도 내려받기 길은 본다 (어느 쪽이었는지 남긴다) */
    var dl = await dlP;
    console.log('   내보내기 누름: ' + how + ' · 시트 굴린 뒤 ' + JSON.stringify(after) + (clickErr ? ' · 누르기 막힘: ' + clickErr.slice(0, 300) : ''));
    check(!clickErr, '설정 시트를 끝까지 굴리면 [내보내기]를 누를 수 있음', { clickErr: clickErr, where: where, after: after });
    if (dl && typeof dl.suggestedFilename === 'function') {
      var name = dl.suggestedFilename(), file = await dl.path().catch(function () { return null; }), body = null;
      try { body = file ? JSON.parse(fs.readFileSync(file, 'utf8')) : null; } catch (e) { body = null; }
      check(/^ppolppol_\d{4}-\d\d-\d\d\.json$/.test(name), '내려받은 파일 이름', name);
      check(!!(body && body.octopus && body.octopus.name === '안개'), '내려받은 기록에 같은 문어', body && body.octopus && body.octopus.name);
    } else {
      var ac = await q.evaluate(function () { return window.__aclicks.slice(-3); });
      check(false, '내보내기가 파일을 내려받음', { err: String(dl && dl.message || dl).split('\n')[0], clicks: ac, how: how });
    }
    check(B.bag.length === 0, '며칠 지난 기록 쪽 오류 없음', B.bag.slice(0, 5));
    await B.ctx.close();
  } catch (e) {
    failures++; console.log('  FAIL (던짐) ' + (e && e.stack || e));
  } finally {
    await browser.close();
    srv.close();
  }
  console.log('\ntest-webkit: ' + passes + ' passed, ' + failures + ' failed');
  process.exit(failures ? 1 : 0);
})();
