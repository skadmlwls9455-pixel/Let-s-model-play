#!/usr/bin/env node
/* tools/smoke.js — Playwright 스모크 (§12.3). 실패하면 exit 1.
 *   node tools/smoke.js            # js/world.js, js/brain.js 가 있으면 그대로, 없으면 tools/stubs.js 주입
 *   SMOKE_STUBS=1 node tools/smoke.js   # 스텁 강제 주입
 *   SHOTS=/path node tools/smoke.js     # 스크린샷 폴더 변경
 * 추가 시나리오: E 강제 집에 있는 날(window.__ppolTest.forceKind='home'), F v1→v2 마이그레이션(과제 페이로드),
 *   H 이틀째 메모 인사·재방문·귀가 요약(window.__ppolTest.today='YYYY-MM-DD'), I 출발·귀가 의식(바깥 장면)·건너뛰기·나가 있는 중 새로고침,
 *   W 낮잠에서 스스로 깸(20분 · 새 날) · 인사 초상, V 데모 조작 패널은 개발 모드(?dev=1 · localhost · file://)에서만,
 *   P 플레이어 화면(?dev=0): 힌트 칸 없이 산책 한 번 · 출발 행·일기에 힌트 얘기 없음 (결정 18),
 *   L 추억 앨범 아이콘(장면 오른쪽 위 · 점 · 날아가는 포스터 · 320 px 이름) · 이름 창 정직 표기, N 호기심 메모(저장 → 다음 산책 입력 · 모델 메모 · 내려놓기),
 *   M 반응은 모델·사람이 준 그대로 (안 주면 없음 · 네 가지 밖의 말 · 코드 줄 없음),
 *   S 7물결(주인 11-07): 플레이어 화면에 '방 보기' 없음 · ⚙ 설정(문어 색 · 내 모습(11-09 옷장 시트 — 설정엔 요약 줄 + 모습 바꾸기) · 소리 · 화면 · 기록 · 누가 고르나) · 소리 켜기는 설정 › 소리 맨 위 '켜기' 체크 칸 (11-08 — 장면 위 스피커 없음) · 등불·데모 말풍선 · 큰 버튼 건너뛰기(두 번 톡 보호) ·
 *     놀이방 문 → (8물결) 놀이방 → 오락기 → 달리기 창이 열린 채로 산책이 끝까지 (문 소리 훅 · 잠들 때 반응 훅 · 구석 쪽지) · 자정 넘김 → 오늘 칸만 · 앨범(문어의 요즘 · 일기 탭: 지난 날, 새 날 먼저).
 *   J 8물결: 다락 안 놀이방 문(투명 단추) → 진짜 놀이방 · 오락기 → 달리기 · 키보드 왕복 · 산책 중 놀이방(끌려 나가지 않음 · 구석 쪽지 · 보러 가기) · 두뇌 입력 0 · 모션 줄이기 컷 · 새로고침 · 2D.
 *   T 톡 한 줄(주인 11-08: 깨어 있으면 그 차례 한 줄 · 말풍선만 · 모델 줄은 그대로 24자 + … · 다음 날 · 빈 차례 '응?') · 깨어 있는 틈 → 잠 훅 한 번 · 장면 말풍선 맞추기(T-2),
 *   K 다녀오는 중… 을 눌러 데려오기: 기록은 안 데려온 것과 같다 · 짧은 귀가(문 · 토스트 · 등불 · 방 줄) · 두 번 눌러도 그대로 · 모션 줄이기 · 모델 차례.
 *   O 한 화면 배치(주인 11-08 · 3D 일 때 data-layout=one): 장면이 창을 다 씀 · 오늘의 산책 쪽지(단추 · Enter · Esc · 바깥 톡) · 닫아 둔 사이 새 줄 = 점 + 한 줄 알림(data-raw 그대로) ·
 *     혼잣말은 낭독기 한 줄만 · 대사 자리(APP.dlgDemo, 개발 모드) · 3D 가 멈추면 위아래 배치(2D) · 플레이어 화면 스크롤 없음 · 저장 경고 띠. 치수 · 사진은 tools/layout-shots.js
 *   O (둘째 묶음 — 같은 글자로 같이 돈다) 첫 실행 몸 색 (주인 11-08 밤 · docs/SALON.md §1): 이름 창 색 6칸 · 창 안 초상만 미리 보기 · 저장 때 장면 한 번 · by player/default · 320 px 높이 ·
 *     옛 기록 by migrated · 전체 초기화 → 다시 고름 · 설정 개발용 '바로 바꾸기'는 ?dev=1 탭만 (input 은 미리 보기 · change 한 번 = 기록 한 줄).
 *   Y 미용실 (주인 11-08 밤 · docs/SALON.md §3): 거울 단추 (손가락 톡으로도 열린 채 · 놀이방 · 위층 옷방 · 가구 배치 중엔 숨음) · 병 시트 (뒤 막 없음 · 지금 색 · 고르기 · 그만두기 = 기록 0) · 폭 · 테마 12 가지 ·
 *     밀어 둔 화면은 기본 구도로 · 묻기 → 행이 박자에 맞춰 (닫힌 쪽지 안 + 한 줄 알림) · 장면은 끝까지 옛 색 · 하루 한 번 (토스트) · 데모 시드 답 · 연출 중 새로고침 · '그대로' 한 색 7일 쉼 ·
 *     모션 줄이기 4.5 s · 연출 중 주 버튼 · 자는 문어 '쿨쿨…' · 앨범 일기 · 옷 물들이기(재봉틀)와 몸 색은 따로 · 개발용 '다음 대답' (?dev=1 만) · 2D.
 *   Q 이번 주 할 일 · 선물 상자 (검증 11-11 W1 · C4 · W2 · W12 · W10 · C10): 다섯 가지를 하고 안 받은 주간 선물은 주가 바뀔 때 넣어 준다 (새 주 첫 열기 = 입장 연출이 걷힌 뒤 알림 한 번 ·
 *     열어 둔 탭 · 두 탭 · 불러오기 · 시계 되돌리기) · 받은 주 · 덜 한 주 · 주 없는 기록은 그대로 · 모르는 칸 하나만 바꾸기 · (5/5) · 씨앗 없음 한 줄 · 내밀자마자 저장 · 안 쓴다는 답은 보통 얼굴.
 *     (11-12 둘째 묶음) 오늘 선물 알림도 볼 수 있을 때 (입장 · 다른 알림 · 가려진 탭 · 새로고침) · 열어 둔 탭의 다음 날 (훅 · 가짜 시계 1분 틱 · 두 탭 한 번) · 묻기 · 가구는 정말 한 것만 ·
 *     바꾸기는 그 칸이 보인 일 · 다 한 일 · 지금 못 하는 일(포스터 없음 · 2D)을 내지 않음 · 받기 단추 자리 · 꼬리표 점과 이름 · 320 px · 키보드 자리 · 놀이방 · 세트 이름 · 세트 도감 · 선물 상자 답 저장.
 *     날짜는 window.__ppolTest.today, 기록은 심어서 — 걸린 시간에 기대는 검사는 없다.
 *   Z 위층 문어 (11-12 검증 고침): 걷던 문어가 계단을 따라 오르면 idle · 위층에선 안 돌아다님 · 내려오면 다시 · 거울 길 · 대야 · '그대로' 에 비켜서기 · 거울 구석 나오기 ·
 *     문어 상태마다 거울 한 줄 · 방석 · 가구 배치는 다락을 떠나면 끝 · 장면 설명 · 밀어 둔 화면의 시트 올림 (페이지 시계 + debugStep 으로 민다).
 *   X 바깥 텃밭 (검증 11-11): 흙 · 심은 것을 톡 하면 그 칸 (세 크기) · 울타리 자리 문어 · 키보드 · 단추 이름 · 2D 글 · 모르는 꽃 색 · 다른 탭 · 불러오기 · 초기화 뒤 살림 · 씨앗 그림 · 울타리.
 *   (모든 문맥은 window.__ppolAwakeMs = 0 으로 시작 — 예전 시나리오는 '산책 직후 잠'. T · K 가 덮는다)
 *   SMOKE_ONLY=H,I node tools/smoke.js   # 그 시나리오만
 *   SMOKE_THROTTLE=4 node tools/smoke.js # 페이지 CPU 를 4배 늦춘다 (느린 CI 러너 흉내 — 시간에 기대는 검사의 경합을 여기서 다시 낸다)
 * 등불은 초대한 날마다 1칸 (DESIGN §4): 같은 날 두 번째 초대는 칸을 켜지 않는다 → 날을 넘기는 곳은 window.__ppolTest.today 로.
 * 시나리오: 이름 → 힌트 '모자의 역사' → 초대 → 건너뛰기 → 앨범 1·벽 1·등불 1 → 새로고침 → 그대로 →
 *           카드 탭 → 앞면 → 뒤집기 → 일기(뒷면) 정류장 ≥2 → 스크린샷 (라이트/다크/앞면/뒷면)
 * 위키 fetch 는 page.route 로 가짜 응답: (A) 성공+썸네일+링크, (B) 문서 없음, (C) 요청 중단.
 */
'use strict';
var fs = require('fs'), path = require('path');
var { chromium } = require('playwright');

var ROOT = path.resolve(__dirname, '..');
var INDEX = 'file://' + path.join(ROOT, 'index.html');
var RUNNER_V = require(path.join(ROOT, 'js/runner.js')).VERSION, RUNNER_KINDS = Object.assign({ moss: 1 }, require(path.join(ROOT, 'js/runner.js')).KINDS);   /* 지금 달리기 판 (11-24 runner-3) */
var DEV = INDEX + '?dev=1';   /* 데모 조작 패널(#demo)을 쓰는 시나리오: file:// 도 개발 모드지만 드러내 놓고 */
function dayAfter(n) { var d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
var SHOTS = process.env.SHOTS || '/tmp/claude-0/-home-user/779b4de3-ceb6-5233-b661-33f83b7682a5/scratchpad/build/shots/';
var haveReal = fs.existsSync(path.join(ROOT, 'js/world.js')) && fs.existsSync(path.join(ROOT, 'js/brain.js'));
var useStubs = !haveReal || process.env.SMOKE_STUBS === '1';
var THROTTLE = +process.env.SMOKE_THROTTLE || 0;
fs.mkdirSync(SHOTS, { recursive: true });

var fails = 0, passes = 0;
function ok(cond, msg) { if (cond) { passes++; console.log('  ok   ' + msg); } else { fails++; console.error('  FAIL ' + msg); } }
/* '전체 초기화' 는 4 초 안에 두 번 눌러야 한다 (첫 누름은 '정말?' 로 무장 — js/app.js 의 4000 ms). 바쁜 기계에서는 Playwright 의 click 두 번
   사이가 4 초를 넘겨 (6~10 초까지 봤다) 무장이 풀리고 초기화가 안 일어나, 뒤따르는 이름 창 기다림이 시간 초과로 죽었다 (11-10 · 게임 버그가 아니라
   이 시험이 느린 기계에 약했던 것). 두 누름을 evaluate 한 번 안에서 한다: 첫 누름 → 무장 글 확인 → 바로 한 번 더 */
async function resetTwice(pg) {
  try { return await pg.evaluate(function () { var b = document.getElementById('set-reset'); b.click(); var armed = /정말/.test(b.textContent); b.click(); return armed; }); }
  catch (e) { return null; }   /* 초기화가 쪽을 다시 그리며 evaluate 가 끊겨도 된다 — 결과는 뒤의 이름 창 기다림이 본다 */
}
function must(cond, msg) { ok(cond, msg); if (!cond) throw new Error('assertion: ' + msg); }

var WIKI_OK = {
  query: { pages: { '1': { pageid: 1, title: '모자', extract: '테스트용 요약: 모자. 가짜 위키 응답이라 실제 내용이 아니다. 세 번째 문장은 잘려야 한다.',
    thumbnail: { source: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="#5a7"/></svg>'), width: 40, height: 30 },
    links: [{ ns: 0, title: '깃털' }, { ns: 0, title: '밀짚' }, { ns: 0, title: '1990년' }, { ns: 0, title: '모자 목록' }] } } }
};
var WIKI_MISSING = { query: { pages: { '-1': { title: 'x', missing: '' } } } };

/* 장면 공통 조회: 3D(canvas) 와 2D(DOM) 어느 쪽이든 같은 답. 벽 포스터 수 · 소품 존재 */
function wallCount(page) { return page.evaluate(function () { var sc = document.getElementById('scene'), h3 = document.getElementById('scene3d'); return sc.classList.contains('mode-3d') ? (parseInt(h3.dataset.posters, 10) || 0) : document.querySelectorAll('#wall-posts .wall-mini').length; }); }
function hasItem(page, item) { return page.evaluate(function (it) { var sc = document.getElementById('scene'), h3 = document.getElementById('scene3d'); return sc.classList.contains('mode-3d') ? (h3.dataset.items || '').split(' ').indexOf(it) >= 0 : !!document.querySelector('#layers .layer[data-key="item.' + it + '"]'); }, item); }
function routeWiki(page, mode) {
  return page.route('https://ko.wikipedia.org/**', function (route) {
    if (mode === 'abort') return route.abort('failed');
    var body = mode === 'ok' ? WIKI_OK : WIKI_MISSING;
    if (mode === 'ok') { var t = decodeURIComponent((route.request().url().match(/titles=([^&]+)/) || [])[1] || '모자'); body = JSON.parse(JSON.stringify(WIKI_OK)); body.query.pages['1'].title = t; body.query.pages['1'].extract = body.query.pages['1'].extract.replace('모자', t); }   /* 제목마다 그 제목의 가짜 요약 (조사 없음) */
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
  });
}
/* 로그가 문어를 '성과·보고서를 내는 조사원'으로 그리지 않는지 (정직 표기). 막는 것: '결과' · '리서치' · '보고' 전부
   (보고서 · 보고했어 · 보고 드려 · 보고를 올렸어 · 탐험 보고 · 오늘의 보고 · 보고 내용 · 칸이 갈린 <b>보고</b>했어 까지).
   빼 주는 것은 동사 보다 + 고 하나: 목적어 뒤 '…를/을/걸/만 보고' 가 띄어쓰기·문장부호·끝으로 끝날 때 (뒤에 '드리다' 가 오면 보고드리다라 안 뺀다), '보고 싶'.
   world.js 다리 문구의 '보고' 20곳이 전부 이 꼴이다 (2026-11 확인). 다리 문구는 날짜 시드로 그날 로그에 나오므로 [A] 에서 WORLD 문구 전부를 같은 검사로 한 번 더 돌린다 */
function reportFramed(s) {
  var t = String(s).replace(/([을를걸만]) 보고(?=$|[\s,.…!?”’)](?!드[리려립릴렸]))/g, '$1 ◇').replace(/보고 싶/g, '◇ 싶');
  return /결과|리서치|보고/.test(t);
}
/* 페이지 안에서 돈다: #log 를 보이는 줄 단위로. 인라인 칸(<b>·<a>·span)은 이어 붙이고, 블록 칸(.ltool · .sub 같은 display 가 inline 이 아닌 것)과 행 경계에서 끊는다.
   textContent 는 다리 문구 칸 '…걸 보고' 와 다음 칸 '하늘…' 을 '보고하늘' 로 붙이고, 텍스트 노드를 하나씩 보면 '<b>보고</b>했어' 를 놓친다 */
function logLines() {
  var log = document.getElementById('log'), out = [], cur = '', curBox = null, w, n, b;
  if (!log) return out;
  function box(x) { for (var e = x.parentElement; e && e !== log; e = e.parentElement) { var d = getComputedStyle(e).display; if (d !== 'inline' && d !== 'contents') return e; } return log; }
  w = document.createTreeWalker(log, NodeFilter.SHOW_TEXT);
  while ((n = w.nextNode())) { b = box(n); if (b !== curBox) { if (cur.trim()) out.push(cur.trim()); cur = ''; curBox = b; } cur += n.nodeValue; }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
/* 페이지 안에서 돈다: WORLD 의 문자열 전부 (다리 문구 · 메모 · 집 활동 · 반응 …) — 어느 날이든 로그에 나올 수 있는 세계 문구 */
function worldStrings() {
  var out = [];
  (function walk(o, d) { if (typeof o === 'string') out.push(o); else if (o && typeof o === 'object' && d < 12) Object.keys(o).forEach(function (k) { walk(o[k], d + 1); }); })(window.WORLD, 0);
  return out;
}
/* running 여행 복구 한 줄 (app.js resumeRunning): 복구된 여행 종류마다. 빈 차례뿐이면 말하지 않는다 */
var AWAY_ROWS = { out: ['귀가 · 네가 없는 동안 다녀왔어'], home: ['집 · 네가 없는 동안 집에 있었어'], empty: [] };
function watchErrors(page, bag) {
  page.on('pageerror', function (e) { bag.push('pageerror: ' + e.message); });
  page.on('console', function (m) {
    if (m.type() !== 'error') return;
    var t = m.text();
    if (/Failed to load resource|ERR_FILE_NOT_FOUND|ERR_|fonts\.g|net::/.test(t)) { bag.ignored.push(t); return; }   /* 에셋/폰트 404 는 폴백 설계 */
    bag.push('console.error: ' + t);
  });
}
async function newPage(browser, wikiMode, initScripts) {
  var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: 'ko-KR', colorScheme: 'light' });
  /* 11-08 깨어 있는 틈: 돌아온 뒤 90 s 깨어 있다가 잔다 — 예전 시나리오는 '산책 직후 잠' 을 보므로 훅 0 으로 (이 문맥의 모든 탭. 새 시나리오 T · K 는 페이지 init 으로 덮는다) */
  await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
  var page = await ctx.newPage();
  if (THROTTLE > 1) { try { await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: THROTTLE }); } catch (e) { console.log('   (CPU 늦추기 실패: ' + e.message + ')'); } }
  var bag = []; bag.ignored = [];
  watchErrors(page, bag);
  if (useStubs) {
    await page.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') });
    /* 실제 모듈이 있는데 스텁을 강제한 경우: 페이지의 world.js/brain.js 요청을 빈 스크립트로 바꿔 스텁이 덮어써지지 않게 */
    if (haveReal) await page.route(/\/js\/(world|brain)\.js$/, function (route) { return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed by tools/smoke.js */' }); });
  }
  for (var s of (initScripts || [])) await page.addInitScript(s);
  await routeWiki(page, wikiMode);
  return { ctx: ctx, page: page, bag: bag };
}
/* 한 화면 배치(3D): 로그는 '오늘의 산책' 쪽지(#log-sheet) 안에 있다 — 닫힌 쪽지 안의 로그는 크기가 없어서, 로그의 모양 · 자리(아이콘 폭 · 잘림 · 스크롤)를 재는 검사는 쪽지를 열고 잰다.
   여닫는 길은 플레이어와 같이 오늘 단추(#btn-today) · 닫기 단추(#log-close). 위아래 배치(2D)에선 아무것도 안 한다. 돌려주는 값: 한 화면 배치인지 */
/* 11-15 (UI 점검): 페이지 안에서 — 가구 모드 판 모양 (단추 줄 ↔ 가구 줄 틈 · 보이는 글자 · 가짜 굵게 · 그림 대비 · 눈금) */
function FURN_LOOK() {
  function lum(c) { var m = c.match(/[\d.]+/g).map(Number); return m.slice(0, 3).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (a, v, i) { return a + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function con(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  var ui = document.getElementById('furn-ui'), bar = document.getElementById('furn-bar').getBoundingClientRect(), it = document.getElementById('furn-items').getBoundingClientRect(), words = [], bold = [], minCon = 99;
  ui.querySelectorAll('*').forEach(function (e) {
    var cs = getComputedStyle(e), r = e.getBoundingClientRect();
    var own = Array.prototype.some.call(e.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
    if (own && r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none') words.push(e.id || e.className, e.textContent.trim());
    if (own && /^"?Galmuri(9|7)/.test(cs.fontFamily) && +cs.fontWeight >= 600 && cs.fontSynthesis !== 'none' && cs.fontSynthesisWeight !== 'none') bold.push(e.id || e.className);
  });
  ['furn-turn', 'furn-small', 'furn-big'].forEach(function (id) { var b = document.getElementById(id), ic = b.querySelector('.furn-act-ico'); minCon = Math.min(minCon, con(getComputedStyle(ic).color, getComputedStyle(b).backgroundColor)); });
  return { gap: Math.round((it.top - bar.bottom) * 100) / 100, words: words, bold: bold, minCon: minCon, meter: document.getElementById('furn-meter').getAttribute('data-step'), hand: !document.getElementById('furn-hand').hidden, pics: ['furn-x', 'furn-ok'].every(function (id) { return document.querySelectorAll('#' + id + ' svg.furn-pic path').length >= 3; }),   /* 취소 · 저장하기 = 색이 든 그림 (빨간 X · 플로피 디스크 — 어두운 틀선이 있어 두 테마에서 보인다) */ off: document.getElementById('furn-turn').disabled && document.getElementById('furn-big').disabled,
    titles: ['furn-x', 'furn-ok', 'furn-turn', 'furn-small', 'furn-big'].filter(function (id) { return document.getElementById(id).hasAttribute('title'); }) };   /* 11-15 (검증 O-7): 마우스를 올려도 글자가 뜨지 않게 (이름은 aria-label 로만) */
}
/* 11-15 (UI 점검): 페이지 안에서 — 보이는 글자 중 Galmuri9 · Galmuri7 인데 굵게 (브라우저가 가짜로 칠한다) 인 것 · 한글이 Galmuri7 인 것 */
function FAKE_BOLD() {
  var bad = [], g7 = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (var n = w.nextNode(); n; n = w.nextNode()) {
    var t = n.textContent.trim(), e = n.parentElement; if (!t || !e) continue;
    var r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || e.closest('[hidden], .sr-only, dialog:not([open])')) continue;
    var cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    var f = cs.fontFamily.replace(/"/g, '').split(',')[0].trim();
    if ((f === 'Galmuri9' || f === 'Galmuri7') && +cs.fontWeight >= 600 && cs.fontSynthesisWeight !== 'none' && cs.fontSynthesis !== 'none') bad.push(f + ' ' + t.slice(0, 8));
    if (f === 'Galmuri7' && /[가-힣]/.test(t)) g7.push(t.slice(0, 8));
  }
  return { bold: bad, g7: g7 };
}
async function logSheetOf(pg, on) {
  var st = await pg.evaluate(function () { var d = document.getElementById('log-sheet'); return { one: document.documentElement.getAttribute('data-layout') === 'one', open: !!(d && d.open) }; });
  if (!st.one || st.open === on) return st.one;
  if (on) { await pg.click('#btn-today'); await pg.waitForSelector('#log-sheet[open]', { timeout: 5000 }); }
  else { await pg.click('#log-close'); await pg.waitForFunction(function () { return !document.querySelector('#log-sheet[open]'); }, null, { timeout: 5000 }); }
  return true;
}
async function pickName(page, hint) {
  /* 이름에 따라 시드가 바뀐다. 오늘 시드로 '외출'이 되는 이름을 고른다(집에 있는 날도 정당한 결말이지만 일기 정류장 ≥2 를 보려고).
     hint: 그 산책에 넣을 힌트 (기본 '모자의 역사'; 플레이어 화면 P 는 힌트 칸이 없으니 '') */
  return page.evaluate(async function (hint) {
    var names = ['뚜루', '안개', '삐죠', '구름', '조약돌', '먹물', '단추', '파도', '이끼', '별'];
    var d = new Date(), dk = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    for (var n of names) {
      var seed = BRAIN.hashSeed(dk, hint, 1, n);
      var t = await BRAIN.plan({ seed: seed, dateKey: dk, seq: 1, hint: hint, name: n, state: { visits: {}, affinity: {}, lantern: 0, recent: [], todayOut: 0 }, now: d, online: false, by: 'demo' });
      if (t.kind === 'out' && t.receipt && t.receipt.stops.length >= 2) return n;
    }
    return names[0];
  }, hint == null ? '모자의 역사' : hint);
}
async function waitIdle(page, ms) {
  /* 큰 버튼이 '뽈뽈 다녀와' 로 돌아오고, 막 데려온 뒤 연달아 누름으로 받지 않는 짧은 틈(APP.goResting — 모션 줄이기면 귀가가 한 프레임이라 다음 초대가 그 안에 온다)도 지난 뒤 */
  await page.waitForFunction(function () { var b = document.getElementById('btn-go'); return b && !b.classList.contains('away') && !(window.APP && APP.goResting); }, null, { timeout: ms || 30000 });
}
/* 8물결: 그림 위 문 · 오락기 단추는 pointer-events: none (톡은 장면이 받아 그린 순서대로 단추를 누른다). 진짜 손가락처럼 그 단추 칸 안에서
   장면이 그 단추로 고르는 자리(3D = pickAt 'spot', 2D = 문어가 아닌 그림)를 찾아 마우스로 누른다 — 문 앞에 문어가 서 있으면 문어 몸은 피한다 */
async function clickSpot(pg, sel) {
  var pt = await pg.evaluate(function (sel) {
    var b = document.querySelector(sel); b.scrollIntoView({ block: 'nearest' });
    var r = b.getBoundingClientRect(), oct = document.getElementById('oct'), id = { 'btn-door': 'atticPlay', 'btn-play-door': 'playAttic', 'btn-machine': 'machine', 'btn-salon': 'salon' }[b.id], F = [0.5, 0.35, 0.65, 0.2, 0.8, 0.1, 0.9];
    for (var i = 0; i < F.length; i++) for (var j = 0; j < F.length; j++) {
      var x = r.left + r.width * F[j], y = r.top + r.height * F[i];
      if (APP.sceneMode === '3d') { var k = APP.scene.pickAt(x, y); if (k && k.kind === 'spot' && k.id === id) return [x, y]; }
      else { var e = document.elementFromPoint(x, y); if (e && e.closest('#stage') && !(oct && oct.contains(e))) return [x, y]; }
    }
    return [r.left + r.width / 2, r.top + r.height / 2];
  }, sel);
  await pg.mouse.click(pt[0], pt[1]);
}
/* 나가 있는 동안 큰 버튼(#btn-go = "다녀오는 중…" 글자만)을 누르면 바로 데려온다 (예전 #btn-skip — 주인 11-07 에 합침).
   막 누른 직후 0.6 s 는 건너뛰지 않으니(두 번 톡 보호) .can-skip 을 기다렸다가, 확인과 누르기를 페이지 안 한 틱에서 한다 (그사이 산책이 끝나 새 초대가 되지 않게).
   빨리 끝나는 차례(빈 차례)는 can-skip 전에 끝날 수 있다 → 그때는 누르지 않고 끝난 걸로 본다 */
async function skipAway(page, timeout) {
  await page.waitForFunction(function () {
    var b = document.getElementById('btn-go'); if (!b) return false;
    if (!b.classList.contains('away')) return true;
    if (b.classList.contains('can-skip')) { b.click(); return true; }
    return false;
  }, null, { timeout: timeout || 30000, polling: 50 });   /* 30 s: 부하 큰 기계(4코어에 부하 7)에선 10 s 가 모자랐다 */
}
/* 추억 앨범은 장면 오른쪽 위 아이콘(#btn-album)으로 여는 시트 (#album-sheet) — 카드·필터는 그 안에 있다. 카드 수 세기(#album .pcard)는 닫힌 채로도 된다 */
async function openAlbum(page) {
  if (await page.$('#album-sheet[open]')) return;
  await page.click('#btn-album');
  await page.waitForSelector('#album-sheet[open]');
}
async function closeAlbum(page) {
  if (!(await page.$('#album-sheet[open]'))) return;
  await page.click('#al-close');
  await page.waitForSelector('#album-sheet[open]', { state: 'hidden' });
}
async function openCard(page, sel) {
  await openAlbum(page);
  await page.click(sel || '#album .pcard');
  await page.waitForSelector('#poster-dialog[open]');
}
async function closePoster(page, keepAlbum) {
  await page.click('#pd-close');
  await page.waitForSelector('#poster-dialog[open]', { state: 'hidden' });
  if (!keepAlbum) await closeAlbum(page);
}

async function scenarioMain(browser) {
  console.log('\n== A. 성공 응답 (extract + thumb + links) · 핵심 루프');
  var s = await newPage(browser, 'ok');
  var page = s.page;
  await page.goto(DEV);
  await page.waitForSelector('#name-dialog[open]');
  var name = await pickName(page);
  await page.fill('#name-in', name);
  await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  ok((await page.textContent('#oct-name')).trim() === name, '이름 저장: ' + name);
  ok(await page.$('#log .lrow'), '첫 인사 로그 있음');
  await page.screenshot({ path: path.join(SHOTS, 'phone-light-start.png') });

  await page.evaluate(function (h) { window.__ppolTest = Object.assign(window.__ppolTest || {}, { hint: h }); }, '모자의 역사');   /* 힌트 칸은 없앴다 (11-10) — 두뇌의 옛 길은 테스트 훅으로만 */
  await waitIdle(page);   /* 11-14 (게이트): 이름 창이 막 닫힌 뒤 SHEET_SETTLE 안의 누름은 큰 버튼이 받지 않는다 (미용실 갈래 E1 = P1 — 두 번 톡의 둘째) → APP.goResting 이 풀릴 때까지 */
  await page.click('#btn-go');
  await page.waitForSelector('#btn-go.away', { timeout: 10000 });
  ok((await page.textContent('#btn-go')).indexOf('다녀오는 중') >= 0, '나가 있는 동안 버튼 라벨');
  ok(await page.evaluate(function () { return APP.state.trips.length === 1 && APP.state.trips[0].status === 'running'; }), 'running 여행이 저장됨');
  /* 한 화면 배치 (주인 11-08): 3D 에선 기록(#log)이 닫힌 '오늘 기록' 시트 안에 있어 눈에 안 보인다 — 줄이 '생겼는지'(attached)만 기다린다. 2D 폴백에선 예전처럼 보이는 자리 */
  await page.waitForSelector('#log .lrow.typing, #log .lrow.c-amber', { state: 'attached', timeout: 10000 });
  await page.waitForTimeout(1200);
  await page.click('#btn-go');   /* 큰 버튼 = 바로 데려오기 (0.6 s 지난 뒤) */
  await waitIdle(page);
  var st = await page.evaluate(function () {
    var t = APP.state.trips[0];
    return { kind: t.kind, status: t.status, lantern: APP.state.room.lantern, trips: APP.state.octopus.trips, invites: APP.state.octopus.invites, days: APP.state.octopus.days.length,
      stops: t.receipt ? t.receipt.stops.length : 0, read: t.receipt ? t.receipt.counts.read : 0, hasPoster: !!t.poster, octState: APP.state.octopus.state, firstPeek: (t.events.filter(function (e) { return e.type === 'peek'; })[0] || {}).target,
      hintFollowed: t.hint && t.hint.followed, hintNote: t.hint && t.hint.note };
  });
  console.log('   trip:', JSON.stringify(st));
  must(st.kind === 'out' && st.status === 'done', '여행 kind=out, done');
  ok(st.lantern === 1, '등불 1칸');
  ok(st.trips === 1 && st.invites === 1 && st.days === 1, '여행 1 · 초대 1 · 함께한 날 1');
  ok(st.stops >= 2, '정류장 ≥2 (' + st.stops + ')');
  ok(st.read >= 1, '성공 응답이면 read ≥1 (' + st.read + ')');
  /* 데모 두뇌는 힌트를 넷에 셋쯤 따른다 (날짜 시드 — 문어를 조종하지 않는다). 그래서 날마다 갈린다: 따른 날 → 첫 정류장 hat, 안 따른 날 → hat 은 길에서 빠지고 메모가 남는다 (test-brain 과 같은 약속) */
  if (st.hintFollowed === 'ignored') ok(st.firstPeek && st.firstPeek.id !== 'hat' && !!st.hintNote, "힌트 '모자의 역사' 를 오늘은 안 따름 → hat 없이 · 메모 '" + st.hintNote + "'");
  else ok(st.firstPeek && st.firstPeek.id === 'hat', "힌트 '모자의 역사' → 첫 정류장 hat (" + st.hintFollowed + ')');
  ok(st.octState === 'sleep', '마무리 뒤 문어 sleep');
  ok((await page.$$('#album .pcard')).length === 1, '앨범 카드 1개');
  ok((await wallCount(page)) === 1, '벽 썸네일 1개');
  ok((await page.$$('#pips .pip.on')).length === 1, '상태줄 pip 1개 켜짐');
  ok((await page.getAttribute('#pips', 'aria-label')) === '등불 1/8', 'pips aria-label');
  var strip = await page.evaluate(function () {
    var st = document.getElementById('status'), r = st.getBoundingClientRect(), tg = document.getElementById('brain-tag'), tr = tg && tg.getBoundingClientRect(), who = st.querySelector('.who').getBoundingClientRect();
    return { h: r.height, txt: st.textContent.replace(/\s+/g, ' ').trim(), rows: st.querySelectorAll('.srow').length, nameTop: document.getElementById('oct-name').getBoundingClientRect().top, pipsTop: document.getElementById('pips').getBoundingClientRect().top, demo: !!document.getElementById('chip-demo'), stat: !!document.getElementById('stat-trips'),
      tag: tg && !tg.hidden && tr.width > 0 && tr.left >= r.left - 0.5 && tr.right <= r.right + 0.5 && tr.top >= r.top - 0.5 && tr.bottom <= r.bottom + 24 ? tg.querySelector('[aria-hidden="true"]').textContent : null, tagSr: tg ? (tg.querySelector('.sr-only') || {}).textContent : null, tagFs: tg ? parseFloat(getComputedStyle(tg).fontSize) : 0 };
  });
  console.log('   strip:', JSON.stringify(strip));
  ok(strip.h <= 44 && strip.rows === 1 && Math.abs(strip.nameTop - strip.pipsTop) < 12, '상태 줄 한 줄 ≤44px (' + strip.h + 'px)');
  ok(/등불/.test(strip.txt) && /1\/8/.test(strip.txt) && !strip.demo && !strip.stat && !/여행|함께한 날/.test(strip.txt), "상태 줄: '등불 … 1/8', 예전 데모 두뇌 칩·여행·함께한 날 없음");
  /* 11-15 5차 (주인: 작은 글자도 받침이 안 뭉개지게 — Galmuri7 8px → Galmuri11 12px, 기기 배율에 맞추면 최대 약 13.7px): 작되 읽히는 크기 */
  ok(strip.tag === '데모' && strip.tagSr === '데모 규칙이 움직이는 중' && strip.tagFs >= 16 && strip.tagFs <= 16 * 1.35 + 0.02, "상태 줄(좁으면 바로 아래)의 '데모' 표시 — 11-22 보이는 글자는 16 px 이상 (" + strip.tagFs + "px, 화면 낭독기 '데모 규칙이 움직이는 중')");
  ok(!(await page.$('#hint-in')) && !(await page.$('#hint-box')), '힌트 칸은 개발 화면에도 없다 (11-10 에 없앰)');
  ok((await page.$$('#log .lrow')).length >= 5, '로그 행 ≥5');
  await page.waitForTimeout(200);
  var dlg = await page.evaluate(function () {
    var rows = document.querySelectorAll('#log .lrow.dialog'), cv = document.querySelector('#log .lrow.dialog canvas.lport-cv'); if (!cv) return { rows: rows.length, cv: false };
    var d = cv.getContext('2d').getImageData(0, 0, 64, 64).data, n = 0, colors = {}; for (var i = 0; i < d.length; i += 4) { if (d[i + 3] > 0) n++; colors[d[i] + ',' + d[i + 1] + ',' + d[i + 2]] = 1; }
    return { rows: rows.length, cv: true, exprs: Array.prototype.map.call(rows, function (r) { return r.dataset.expr; }), drawn: n, colors: Object.keys(colors).length, hidden: cv.getAttribute('aria-hidden'), css: getComputedStyle(cv).width, sceneExpr: APP.scene.expression(), cache: APP.portraitCache };
  });
  console.log('   dialog:', JSON.stringify(dlg));
  ok(dlg.cv && dlg.rows >= 3 && dlg.drawn > 64 * 64 * 0.5 && dlg.colors >= 3 && dlg.hidden === 'true' && dlg.css === '96px', '여행 뒤 대화창 행 + 초상 캔버스 (그려짐, aria-hidden, 96px)');
  ok(dlg.exprs && dlg.exprs.length >= 3 && dlg.exprs.every(function (e) { return e === 'idle'; }), '데모 차례의 대화창 행 (인사 · 귀가 · 기억 · 마무리) 은 모두 평소 얼굴 idle — 11-15 주인 C6 b (예전 귀가 calm · 기억 curious · 인사 happy): ' + JSON.stringify(dlg.exprs));
  ok(await hasItem(page, 'moss'), '등불 1 → 이끼 화분');
  var sc3 = await page.evaluate(function () { return { mode: APP.sceneMode, stats: APP.scene.stats(), webgl: !!(document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl')) }; });
  console.log('   scene:', JSON.stringify(sc3));
  ok(sc3.mode === (sc3.webgl ? '3d' : '2d'), '장면 모드 = WebGL 유무에 맞음 (' + sc3.mode + ')');
  if (sc3.mode === '3d') { ok(sc3.stats.calls > 0 && sc3.stats.calls <= 150, '3D 드로우콜 ≤150 (' + sc3.stats.calls + ')'); ok(sc3.stats.palette <= 72, '팔레트 ≤72색 (' + sc3.stats.palette + ' · ' + sc3.stats.paletteName + ')'); }
  var logText = await page.textContent('#log');
  var logLinesNow = await page.evaluate(logLines);   /* 보이는 줄마다: textContent 는 이웃 칸을 띄어쓰기 없이 붙인다 ('…걸 보고' + '하늘…') */
  var stChips = await page.evaluate(function () { return [].map.call(document.querySelectorAll('#log .ltext .st'), function (x) { return { w: x.textContent, img: !!x.querySelector('img.ua-ico.ua-both') }; }); });
  ok(stChips.length >= 1 && stChips.every(function (x) { return /^(읽음|책장 메모|모의 방문|못 읽음|앉아만 있었음)/.test(x.w) && x.img; }) && !/[\u2190-\u27BF]|[\uD83C-\uD83E][\uDC00-\uDFFF]/.test(logText),
    '로그 읽기 상태: 픽셀 그림 + 단어 (이모지 없음 — 주인 11-07) ' + JSON.stringify(stChips.slice(0, 2)));
  /* UI 아트 (css/ui-art.css · js/ui-art.js, docs/UI_ART.md) — 픽셀 모드. 한 화면 배치에선 쪽지를 열고 잰다 (아이콘 폭 · 보이는 라벨) */
  await logSheetOf(page, true);
  var ua = await page.evaluate(function () {
    var sheet = Array.prototype.filter.call(document.styleSheets, function (x) { return /css\/ui-art\.css$/.test(x.href || ''); })[0], rules = 0;
    try { rules = sheet ? sheet.cssRules.length : 0; } catch (e) { rules = -1; }   /* file:// 에서는 cssRules 를 못 읽는다 → 아래 탐침으로 */
    var probe = document.createElement('span'); probe.className = 'ua-fx'; document.body.appendChild(probe);
    var probeDisp = getComputedStyle(probe).display; probe.remove();   /* ui-art.css 가 있으면 픽셀 모드 block · 시스템 모드 none, 없으면 inline */
    var voice = document.querySelector('#log .lrow.voice.ua-frame-dialog');
    var tool = document.querySelector('#log .lrow .ltool.ua-tool'), img = tool && tool.querySelector('img.ua-ico');
    var st = document.querySelector('#log .ltext .st.ua-st'), stImg = st && st.querySelector('img.ua-ico');
    function vis(el) { var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; }
    return { font: document.documentElement.getAttribute('data-font'), uiart: typeof UIART === 'object' && typeof UIART.onRow === 'function', rules: rules,
      probe: probeDisp, voice: !!voice, voiceBorder: voice ? getComputedStyle(voice).borderImageSource : '', newest: document.querySelectorAll('#log .lrow.ua-newest > .ua-next').length,
      img: !!img, imgOk: !!(img && img.complete && img.naturalWidth === 16), imgW: img ? img.getBoundingClientRect().width : 0,
      alt: img ? img.getAttribute('alt') : null, hidden: img ? img.getAttribute('aria-hidden') : null,
      label: tool ? tool.textContent.trim() : '', labelVis: tool ? vis(tool) : false,
      stImg: !!(stImg && stImg.naturalWidth === 16), stWord: st ? st.textContent.replace(/[^가-힣]/g, '') : '' };
  });
  console.log('   ui-art:', JSON.stringify(ua));
  await logSheetOf(page, false);
  ok(ua.uiart && (ua.rules > 10 || (ua.rules === -1 && ua.probe !== 'inline')), 'css/ui-art.css · js/ui-art.js 로드됨 (UIART, 탐침 display ' + ua.probe + ') — 콘솔 에러 0 은 아래 [A] 에서');
  if (ua.font === 'pixel') {
    ok(ua.voice && /frame_dialog\.png/.test(ua.voiceBorder), '목소리 행에 대화창 틀 클래스 (.ua-frame-dialog → ui.frame.dialog)');
    ok(ua.newest === 1, '▼ 는 가장 새 목소리 행 하나에만 (' + ua.newest + ')');
    ok(ua.img && ua.imgOk && ua.imgW === 32 && (ua.alt || ua.hidden === 'true') && ua.label.length >= 1 && ua.labelVis, '로그 행 아이콘 img(16→32px, alt/aria-hidden) + 보이는 라벨 (' + ua.label + ')');
    ok(ua.stImg && ua.stWord.length >= 2, '읽기 상태 칩: 아이콘 + 상태 단어 (' + ua.stWord + ')');
  }
  var harvest = logLinesNow.filter(reportFramed);
  ok(logLinesNow.length >= 5 && !harvest.length, "로그 " + logLinesNow.length + "줄에 '결과/리서치/보고' 같은 성과·보고 틀 없음 (동사 '…걸 보고' 만 괜찮음)" + (harvest.length ? ': ' + JSON.stringify(harvest.slice(0, 3)) : ''));
  var wStr = await page.evaluate(worldStrings), wBad = wStr.filter(reportFramed);   /* 오늘 시드가 안 고른 다리 문구까지 — 날짜와 상관없이 같은 검사 */
  ok(wStr.length > 0 && !wBad.length, 'WORLD 문구 ' + wStr.length + '개 전부 성과·보고 틀 없음' + (wBad.length ? ': ' + JSON.stringify(wBad.slice(0, 3)) : ''));

  console.log('\n== 새로고침 → 그대로');
  await page.waitForTimeout(1000);   /* file:// 원점의 localStorage 커밋이 새로고침과 겹치지 않게 (3D 렌더로 바쁜 탭에서는 300ms 로는 간헐 실패) */
  await page.reload();
  await page.waitForSelector('#btn-go:not(.away)');
  ok((await page.$$('#album .pcard')).length === 1, '새로고침 후 앨범 카드 1개');
  ok((await wallCount(page)) === 1, '새로고침 후 벽 썸네일 1개');
  ok((await page.$$('#pips .pip.on')).length === 1, '새로고침 후 등불 1칸');
  ok((await page.$$('#log .lrow')).length >= 5, '새로고침 후 로그가 trips 에서 다시 그려짐');
  ok(await page.evaluate(function () { return document.getElementById('oct').className.indexOf('st-sleep') >= 0; }), '새로고침 후 문어는 자고 있음');
  await page.screenshot({ path: path.join(SHOTS, 'phone-light.png') });

  console.log('\n== 앨범 아이콘 → 카드 탭 → 모달 앞면 → 뒤집기 → 일기');
  await openCard(page);
  ok(await page.$('#pd-front svg'), '앞면 SVG');
  ok(!(await page.evaluate(function () { return document.getElementById('flipper').classList.contains('flip'); })), '처음엔 앞면');
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(SHOTS, 'poster-front.png') });
  /* 12-01 (UI 피로 P0-12): 단추 넷은 짧은 글 ('일기' · '그림 저장' · '복사' · '닫기') 로 창 아래 한 줄 — 긴 이름은 낭독기에. 창을 열자마자 닫기가 화면 안 (예전엔 포스터 · 글 아래 세 줄이라 굴려야 보였다).
     360x740 · 320x568 · 픽셀 글꼴과 시스템 글꼴 모두 · 글 16px 이상 · 누르는 곳 44px 이상 */
  ok((await page.textContent('#pd-flip')) === '일기' && (await page.getAttribute('#pd-flip', 'aria-label')) === '일기 전체 보기' && (await page.textContent('#pd-save')) === '그림 저장' && /그림 저장/.test(await page.getAttribute('#pd-save', 'aria-label') || ''), "단추 글 '일기' · '그림 저장' (낭독기 이름 '일기 전체 보기' · '그림 저장 …')");
  var pdRow = [];
  for (var pv of [[360, 740], [320, 568]]) for (var pf of ['pixel', 'system']) {
    await page.setViewportSize({ width: pv[0], height: pv[1] });
    pdRow.push(await page.evaluate(async function (a) {
      document.documentElement.setAttribute('data-font', a.f); var d = document.getElementById('poster-dialog'); d.scrollTop = 0; await new Promise(function (r) { setTimeout(r, 250); });
      var bs = [].slice.call(d.querySelectorAll('.btn-row .btn')).filter(function (b) { return !b.hidden; }).map(function (b) { var q = b.getBoundingClientRect(); return { t: Math.round(q.top), b: q.bottom, w: Math.round(q.width), h: Math.round(q.height), fs: parseFloat(getComputedStyle(b).fontSize) }; });
      var c = document.getElementById('pd-close').getBoundingClientRect(), dr = d.getBoundingClientRect();
      return { at: a.w + 'x' + a.h + ' ' + a.f, n: bs.length, oneRow: bs.every(function (q) { return q.t === bs[0].t; }), closeIn: c.top >= dr.top && c.bottom <= Math.min(innerHeight, dr.bottom) + 0.5, scrolls: d.scrollHeight > d.clientHeight + 4, fs: Math.min.apply(null, bs.map(function (q) { return q.fs; })), minW: Math.min.apply(null, bs.map(function (q) { return q.w; })), minH: Math.min.apply(null, bs.map(function (q) { return q.h; })) };
    }, { w: pv[0], h: pv[1], f: pf }));
  }
  await page.setViewportSize({ width: 360, height: 740 }); await page.evaluate(function () { document.documentElement.setAttribute('data-font', 'pixel'); });
  console.log('   포스터 단추 줄:', JSON.stringify(pdRow));
  ok(pdRow.length === 4 && pdRow.every(function (q) { return q.n === 4 && q.oneRow && q.closeIn && q.fs >= 16 && q.minW >= 44 && q.minH >= 44; }) && pdRow.some(function (q) { return q.scrolls; }), '포스터 창: 단추 넷이 한 줄 · 창을 연 그 자리에서 닫기가 보인다 (글이 창보다 길어도) · 글 16px · 44px 이상 — 360x740 · 320x568 × 두 글꼴');
  await page.evaluate(function () { document.documentElement.setAttribute('data-font', 'system'); });   /* 12-01 (검토): 일기가 창 안에 드는 글꼴에서 편다 — 저절로 굴러간 자리에서 끝줄이 단추 줄 밑에 서면 안 된다 */
  await page.click('#pd-flip');
  await page.waitForTimeout(reducedWait(700));
  await page.waitForFunction(function () { var d = document.getElementById('poster-dialog'), y = d.scrollTop; return new Promise(function (r) { setTimeout(function () { r(d.scrollTop === y); }, 250); }); }, null, { timeout: 10000 });   /* 부드러운 굴림이 멈출 때까지 */
  var byPos = await page.evaluate(function () { var by = document.querySelector('#pd-back .by'), bar = document.querySelector('#poster-dialog .btn-row').getBoundingClientRect(), d = document.getElementById('poster-dialog').getBoundingClientRect(), q = by ? by.getBoundingClientRect() : null; document.documentElement.setAttribute('data-font', 'pixel');
    return q ? { by: [Math.round(q.top), Math.round(q.bottom)], bar: Math.round(bar.top), dlg: Math.round(d.bottom), hidden: q.bottom > bar.top + 0.5 && q.top < d.bottom } : null; });
  ok(!!byPos && !byPos.hidden, "'일기' 를 편 뒤 저절로 굴러간 자리: 일기 끝줄 ('고른 이') 이 단추 줄 밑에 가려지지 않는다 (위에 보이거나 아직 아래) " + JSON.stringify(byPos));
  ok(await page.evaluate(function () { return document.getElementById('flipper').classList.contains('flip'); }), '뒤집기 → .flip');
  var dh = await page.evaluate(function () { var b = document.getElementById('pd-flip'); return { h3: document.querySelector('#pd-back .receipt h3').textContent, id: APP.state.trips[0].id, btn: b.textContent, label: b.getAttribute('aria-label'), exp: b.getAttribute('aria-expanded') }; });
  ok(/^일기 · \d{4}\.\d{2}\.\d{2}$/.test(dh.h3) && dh.h3.indexOf(dh.id) < 0 && dh.btn === '접기' && dh.label === '일기 접기' && dh.exp === 'true', "뒷면 머리 '" + dh.h3 + "' (여행 id 없음) · 버튼 '접기' (낭독기 '일기 접기' · 펼침)");
  var rows = await page.$$('#pd-back .receipt .row');
  ok(rows.length >= 2, '영수증 정류장 ≥2 (' + rows.length + ')');
  var back = await page.textContent('#pd-back');
  ok(back.indexOf('고른 이: 데모 두뇌(규칙)') >= 0, "영수증 '고른 이: 데모 두뇌(규칙)'");
  ok(back.indexOf('힌트') >= 0 && /따라감|무시함|도중에 벗어남/.test(back), '영수증 힌트 따름 표기');
  ok((await page.$$('#pd-back .receipt a[href^="https://ko.wikipedia.org"]')).length >= 1, 'read 항목에 출처 링크');
  await page.screenshot({ path: path.join(SHOTS, 'receipt-back.png') });
  await closePoster(page);

  console.log('\n== 다크 모드 · ⚙ 설정');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS, 'phone-dark.png') });
  await page.click('#btn-settings');
  await page.waitForSelector('#settings-sheet[open]');
  var rs = await page.textContent('#set-body');
  ok(/미리 만든 규칙/.test(rs) && /고른 이/.test(rs), "설정 '누가 고르나': 규칙이 고른다 · 고른 이는 일기에 (정직 표기)");
  ok((await page.textContent('#set-stats')) === '산책 1 · 함께한 날 1 · 읽음 ' + st.read, '설정 › 기록 한 줄: 산책 1 · 함께한 날 1 · 읽음 ' + st.read);
  await page.screenshot({ path: path.join(SHOTS, 'settings-dark.png') });
  await page.click('#set-close');
  await page.emulateMedia({ colorScheme: 'light' });
  /* 연결된 방이 있으면 설정에 '방의 언어' 고르기가 생긴다 (다국어 11-10). select 는 가장 긴 option 만큼 넓어져서, 첫 칸 '자동 · Claude 대화를 따라감 (지금 한국어)' 가
     360 px 에서 시트보다 114 px 넓었고 시트가 옆으로 밀렸다 → 가장 긴 이름 (Bahasa Indonesia) 으로 잰다. 방은 이 검사 동안만 넣는다 (저장하지 않고 서버에 묻지 않는다) */
  await page.waitForSelector('#settings-sheet[open]', { state: 'hidden' });
  await page.evaluate(function () { APP.state.settings.claudeRoom = { key: new Array(41).join('k'), mcp: 'https://example.invalid/api/mcp/k', last: null, lang: 'id', pin: false }; });
  await page.click('#btn-settings');
  await page.evaluate(function () { [].forEach.call(document.querySelectorAll('#set-body details.set-sec'), function (d) { d.open = true; }); });   /* 11-21: 설정 구역은 접혀서 열린다 → 펼치고 누른다 */
  await page.waitForSelector('#set-claude-lang');
  var lp = await page.evaluate(function () {
    var d = document.getElementById('settings-sheet'), sel = document.getElementById('set-claude-lang'), cs = getComputedStyle(d);
    var o = { first: sel.options[0].text, n: sel.options.length, sel: Math.round(sel.getBoundingClientRect().width), room: Math.round(d.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)), side: d.scrollWidth - d.clientWidth };
    APP.state.settings.claudeRoom = null;   /* 되돌린다 (저장한 적 없음 — 아래 saved 가 본다) */
    o.saved = !!(JSON.parse(localStorage.getItem('ppolppol_v2') || '{}').settings || {}).claudeRoom;
    return o;
  });
  ok(lp.first === '자동 (지금 Bahasa Indonesia)' && lp.n === 11 && lp.sel <= lp.room && lp.side === 0 && !lp.saved, "설정 › 방의 언어 고르기 (연결된 방 · 자동 + 가장 긴 이름 · 360 px): 시트 안에 들어가고 시트가 옆으로 밀리지 않음 " + JSON.stringify(lp));
  await page.click('#set-close');
  await page.waitForSelector('#settings-sheet[open]', { state: 'hidden' });

  console.log('\n== 두 번째 초대 (같은 힌트, seq 2 → 다른 시드)');
  await page.evaluate(function (h) { window.__ppolTest = Object.assign(window.__ppolTest || {}, { hint: h }); }, '모자의 역사');   /* 힌트 칸은 없앴다 (11-10) — 두뇌의 옛 길은 테스트 훅으로만 */
  await page.click('#btn-go');
  await skipAway(page);
  await waitIdle(page);
  var two = await page.evaluate(function () { var t = APP.state.trips; return { n: t.length, seeds: t.map(function (x) { return x.seed; }), lantern: APP.state.room.lantern, days: APP.state.octopus.days.length, invites: APP.state.octopus.invites, sm: t[1].summary }; });
  ok(two.n === 2 && two.seeds[0] !== two.seeds[1], '같은 힌트 두 번 → 다른 시드');
  ok(two.lantern === 1 && two.invites === 2 && (!two.sm || !two.sm.lantern), '같은 날 두 번째 초대 → 등불 그대로 1칸 (초대한 날마다 1칸), 초대 수는 2 · 요약에 등불 없음');
  ok(two.days === 1, '같은 날 → 함께한 날 그대로 1');
  ok((await page.$$('#album .pcard')).length >= 1, '앨범 카드 ≥1');

  console.log('\n== 이벤트 JSON 불러오기 (by: mcp)');
  var evs = [{ type: 'depart', t: 0, hint: '' }, { type: 'peek', t: 1000, target: { kind: 'room', id: 'hat', title: '모자' }, status: 'builtin', ms: 4000, note: '책장 메모' },
    { type: 'peek', t: 2000, target: { kind: 'url', url: 'https://example.org/x' }, status: 'simulated', ms: 0 }, { type: 'return', t: 3000, reason: 'enough' },
    { type: 'remember', t: 3500, stopIdx: 0, sticker: 'hat', line: '모델이 보낸 산책' }, { type: 'hang_poster', t: 4000 }, { type: 'wrap_up', t: 4500, reaction: '덤덤' }];
  await page.click('#demo summary');
  await page.fill('#d-json', JSON.stringify(evs));
  await page.click('#d-import');
  await skipAway(page);
  await waitIdle(page);
  var mcp = await page.evaluate(function () { var t = APP.state.trips[APP.state.trips.length - 1]; return { by: t.by, kind: t.kind, stops: t.receipt.stops.length, st: t.receipt.stops.map(function (s) { return s.status; }), lantern: APP.state.room.lantern }; });
  ok(mcp.by === 'mcp' && mcp.kind === 'out' && mcp.stops === 2, 'MCP 재생: by=mcp, 정류장 2');
  ok(mcp.st.indexOf('read') < 0, "MCP 재생: 읽지 않은 것을 '읽음' 으로 올리지 않음");
  await openCard(page, '#album .pcard:last-child');
  ok((await page.textContent('#pd-back')).indexOf('고른 이: 모델(MCP)') >= 0, "영수증 '고른 이: 모델(MCP)'");
  await closePoster(page);
  /* 읽음이 확인된 정류장에서 모델이 쓴 메모는 따옴표 없이 '모델이 쓴 메모' 로, 따옴표는 위키백과 요약에만 (모델 말이 인용문처럼 보이지 않게) */
  var nb = await page.evaluate(function () {
    var t = { by: 'mcp', kind: 'out', date: '2026-11-07', seq: 9, hint: { raw: '' }, receipt: { stops: [{ name: '모자', status: 'read', ms: 1000, note: '오래된 물건이라 놀랐어', noteBy: 'model',
      source: { url: 'https://ko.wikipedia.org/wiki/%EB%AA%A8%EC%9E%90', extract: '모자는 머리에 쓰는 물건이다.' } }], counts: { read: 1 } } };
    var d = document.createElement('div'); d.innerHTML = APP.receiptHTML(t);
    return [].map.call(d.querySelectorAll('.row .note'), function (e) { return e.textContent; });
  });
  ok(nb.length === 2 && nb[0].indexOf('“') < 0 && /모델이 쓴 메모/.test(nb[0]) && nb[1] === '“모자는 머리에 쓰는 물건이다.”', "일기: 모델 메모는 따옴표 없이 '모델이 쓴 메모', 위키 요약만 따옴표 " + JSON.stringify(nb));
  /* 출처 이름은 읽은 위키의 것 (다국어 11-10): 일기는 저장된 attribution 이 아니라 주소의 언어로 적는다 — 옛 기록에는 ja · en … 을 읽고도 'Wikipedia (ko)' 가 적혀 있다. ko 와 라이선스는 그대로 */
  var sl = await page.evaluate(function () {
    function stop(l, saved) { return { name: 'T', status: 'read', ms: 1000, note: 'x', source: { url: 'https://' + l + '.wikipedia.org/wiki/Hat', extract: 'x', license: 'CC BY-SA 4.0', attribution: saved } }; }
    var t = { by: 'mcp', kind: 'out', date: '2026-11-10', seq: 9, hint: { raw: '' }, receipt: { stops: [stop('ja', 'Wikipedia (ko)'), stop('en', 'Wikipedia (ko)'), stop('hi'), stop('ko', 'Wikipedia (ko)')], counts: { read: 4 } } };
    var d = document.createElement('div'); d.innerHTML = APP.receiptHTML(t);
    return [].map.call(d.querySelectorAll('.row a'), function (a) { return a.textContent; });
  });
  ok(sl.join(' | ') === ['ja', 'en', 'hi', 'ko'].map(function (l) { return '출처: Wikipedia (' + l + ') · CC BY-SA 4.0'; }).join(' | '), '일기: 출처 이름은 읽은 위키의 것 (저장된 이름이 달라도 주소의 언어로) ' + JSON.stringify(sl));

  console.log('\n== 데모 조작 (사람)');
  ok(await page.evaluate(function () { return document.getElementById('d-peek').disabled && !document.getElementById('d-depart').disabled; }), '출발 전: 출발만 활성');
  await page.click('#d-depart');
  ok(await page.evaluate(function () { return !document.getElementById('d-peek').disabled && document.getElementById('d-depart').disabled; }), '나간 뒤: 기웃/귀가 활성');
  await page.fill('#d-peek-in', '깃털'); await page.click('#d-peek');
  await page.click('#d-return');
  ok(await page.evaluate(function () { return !document.getElementById('d-poster').disabled && !document.getElementById('d-wrap').disabled; }), '귀가 뒤: 포스터/마무리 활성');
  await page.click('#d-poster'); await page.click('#d-wrap');
  await waitIdle(page);
  var hum = await page.evaluate(function () { var t = APP.state.trips[APP.state.trips.length - 1]; return { by: t.by, kind: t.kind, lantern: APP.state.room.lantern }; });
  ok(hum.by === 'human' && hum.kind === 'out', '사람이 조작한 여행 저장 (by=human)');

  console.log('\n== 집에 있는 날 · 빈 차례 (이벤트 재생, 다음 날)');
  await page.evaluate(function (d) { window.__ppolTest = { today: d }; }, dayAfter(1));   /* 새 날 → 그날 첫 차례라 등불이 켜진다 */
  await page.fill('#d-json', JSON.stringify([{ type: 'stay_home', t: 0, activity: 'count_rain', line: '창가에서 빗방울을 세다가 잠들었어', anchor: 'window' }, { type: 'wrap_up', t: 2000, reaction: '졸림' }]));
  await page.click('#d-import'); await skipAway(page); await waitIdle(page);
  var home = await page.evaluate(function () { var t = APP.state.trips[APP.state.trips.length - 1]; return { id: t.id, kind: t.kind, type: t.poster && t.poster.type, trips: APP.state.octopus.trips, lantern: APP.state.room.lantern, log: document.getElementById('log').textContent }; });
  ok(home.kind === 'home' && home.type === 'note', '집에 있는 날 → 쪽지');
  ok(home.log.indexOf('오늘은 집. 등불 +1') >= 0 && !/미안|아쉽/.test(home.log), "로그 '오늘은 집. 등불 +1', 사과 문구 없음");
  await openAlbum(page);
  await page.click('.fchip[data-f="note"]');
  ok((await page.$$('#album .pcard.note')).length >= 1, '앨범 필터 쪽지 → 쪽지 카드');
  /* 이 차례의 쪽지를 연다 (data-trip) — 앨범의 첫 쪽지가 아니다. 위 '두 번째 초대' 는 종류를 정해 두지 않아서 그날 시드와 시각에 따라 집에 있는 날이 된다
     (js/brain.js stayProbability: 0~5시엔 +0.20 — CI 11-10 05:45 UTC 가 그랬다). 그러면 그 쪽지가 앨범에 먼저 있고, 그 뒷면은 '오늘은 집' 뿐이다 (그날 등불은 첫 초대가 이미 켰다) */
  await page.click('#album .pcard.note[data-trip="' + home.id + '"]'); await page.waitForSelector('#poster-dialog[open]');
  ok((await page.textContent('#pd-back')).indexOf('오늘은 집. 등불 +1') >= 0, "쪽지 뒷면 '오늘은 집. 등불 +1'");
  await page.screenshot({ path: path.join(SHOTS, 'note-front.png') });
  await closePoster(page, true); await page.click('.fchip[data-f="all"]'); await closeAlbum(page);
  var before = await page.evaluate(function () { return { l: APP.state.room.lantern, n: APP.state.trips.length, tr: APP.state.octopus.trips }; });
  await page.fill('#d-json', JSON.stringify([{ type: 'empty_turn', t: 0 }]));
  await page.click('#d-import'); await waitIdle(page);
  var empty = await page.evaluate(function () { var t = APP.state.trips[APP.state.trips.length - 1]; return { kind: t.kind, poster: t.poster, l: APP.state.room.lantern, n: APP.state.trips.length, tr: APP.state.octopus.trips }; });
  ok(empty.kind === 'empty' && !empty.poster && empty.l === before.l && empty.n === before.n + 1 && empty.tr === before.tr, '빈 차례 (같은 날 두 번째 차례): 포스터 없음, 등불 그대로, 여행 수 그대로');
  await page.evaluate(function (d) { window.__ppolTest = { today: d }; }, dayAfter(2));
  await page.fill('#d-json', JSON.stringify([{ type: 'empty_turn', t: 0 }]));
  await page.click('#d-import'); await waitIdle(page);
  var empty2 = await page.evaluate(function () { return { l: APP.state.room.lantern, days: APP.state.octopus.days.length }; });
  ok(empty2.l === Math.min(8, before.l + 1) && empty2.days === 3, '빈 차례도 그날 첫 차례면 등불 +1 (아무것도 안 해도 된다) · 함께한 날 3');
  await page.evaluate(function () { delete window.__ppolTest; });
  ok((await page.evaluate(function () { return document.documentElement.scrollWidth; })) <= 360, '가로 스크롤 없음 (360px)');

  console.log('\n== 내보내기 JSON 형식');
  var exp = await page.evaluate(function () { var s = JSON.stringify(APP.state); return JSON.parse(s).v; });
  ok(exp === 2, 'state.v === 2');
  ok(await page.evaluate(function () { return typeof APP.posterSVG(APP.state.trips[0], 300, 400) === 'string' && APP.posterSVG(APP.state.trips[0]).indexOf('<svg') === 0; }), 'APP.posterSVG 문자열');
  reportErrors(s.bag, 'A');
  await s.ctx.close();
  await scenarioMainPhone(browser);
  await scenarioTypeFloor(browser);
  await scenarioHonestLines(browser);
}
/* 11-15 (UI 점검): 폰 배율로 첫 화면 · 살림 시트 — 360x740 @3 (밝음) · 412x915 @2.625 (어두움). DPR 1 만 보던 시험이 어두운 테마 가구 그림 · 가짜 굵게를 놓쳤다.
   보이는 글자 중 Galmuri9 · 7 의 가짜 굵게 없음 · 한글이 Galmuri7 아님 · 조개 꼬리표는 그림 + 수 · 스크린샷 (owner 리포트용) */
async function scenarioMainPhone(browser) {
  console.log('\n== A-폰. 첫 화면 · 살림 (폰 배율 3 · 2.625 어두움)');
  for (var ph of [{ w: 360, h: 740, dpr: 3, dark: false }, { w: 412, h: 915, dpr: 2.625, dark: true }]) {
    var ctx = await browser.newContext({ viewport: { width: ph.w, height: ph.h }, deviceScaleFactor: ph.dpr, locale: 'ko-KR', colorScheme: ph.dark ? 'dark' : 'light', hasTouch: true, isMobile: true });
    await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
    var page = await ctx.newPage(), bag = []; bag.ignored = []; watchErrors(page, bag);
    await routeWiki(page, 'ok');
    await page.goto(INDEX + '?dev=0&intro=0'); await nameOct(page, '뽈뽈'); await page.waitForTimeout(400);
    var tag = ph.w + 'x' + ph.h + ' @' + ph.dpr + (ph.dark ? ' 어두움' : '');
    var m = await page.evaluate(FAKE_BOLD), chip = await page.evaluate(function () { var b = document.getElementById('btn-bag'), i = b.querySelector('img.bag-shell'); return { txt: document.getElementById('bag-n').textContent.trim(), img: !!i, label: b.getAttribute('aria-label') }; });
    await page.screenshot({ path: path.join(SHOTS, 'phone-main-' + ph.w + (ph.dark ? 'd' : '') + '.png') });
    ok(!m.bold.length && !m.g7.length && /^\d+$/.test(chip.txt) && chip.img && /^살림, 조개 \d+/.test(chip.label), '[' + tag + '] 첫 화면: 가짜 굵게 없음 ' + JSON.stringify(m.bold) + ' · 한글 Galmuri7 없음 ' + JSON.stringify(m.g7) + ' · 조개 꼬리표 = 그림 + «' + chip.txt + '» (읽어 주기 «' + chip.label + '»)');
    await page.click('#btn-bag'); await page.waitForSelector('#bag-sheet[open]'); await page.waitForTimeout(400);
    var mb = await page.evaluate(FAKE_BOLD), bh = await page.evaluate(function () { var e = document.getElementById('bag-h'), cs = getComputedStyle(e); return cs.fontFamily.replace(/"/g, '').split(',')[0] + ' ' + cs.fontWeight; });
    await page.screenshot({ path: path.join(SHOTS, 'phone-bag-' + ph.w + (ph.dark ? 'd' : '') + '.png') });
    ok(!mb.bold.length && !mb.g7.length && /^Galmuri11 700/.test(bh), '[' + tag + '] 살림 시트: 가짜 굵게 없음 ' + JSON.stringify(mb.bold) + ' · 한글 Galmuri7 없음 ' + JSON.stringify(mb.g7) + ' · 제목 ' + bh + ' (진짜 굵은 꼴)');
    reportErrors(bag, 'A-폰 ' + tag); await ctx.close();
  }
}
/* 11-15 (검증 U-1 · O-1 · T-1 · T-2): 글자 크기 바닥 — 폰 배율 2 · 2.625 에서 4차 크기 밑이 없다. 소제목 (설정 · 살림 · 세트 도감 · 만든 것들 h2) · 돌아가기 · 첫 안내 20px 이상,
   만든 것들 제목 24px 이상, 숫자 (n16: 소리 80 · 할 일 0/2) 16px 이상. 모두 글꼴 눈금 (Galmuri7 8 · 9 10 · 11 12) 한 점이 기기 px 정수 개 · 가운데 맞춘 첫 안내는 줄 시작도 기기 px.
   가장 가까운 크기로만 맞추던 때 배율 2 소제목이 18px · 2.625 에서 안내 19.06px · 숫자 15.25px 였다 (js/fs-snap.js 올림 역할) */
function TYPE_SIZES(a) {
  var G = { Galmuri7: 8, Galmuri9: 10, Galmuri11: 12 }, d = window.devicePixelRatio || 1;
  return [].map.call(document.querySelectorAll(a[0]), function (e) {
    var cs = getComputedStyle(e), f = cs.fontFamily.replace(/"/g, '').split(',')[0].trim(), fs = parseFloat(cs.fontSize), g = G[f], k = g ? fs * d / g : 0;
    return { t: e.textContent.trim().replace(/\s+/g, ' ').slice(0, 12), f: f, fs: Math.round(fs * 1000) / 1000, ok: fs >= a[1] - 1e-3 && !!g && Math.abs(k - Math.round(k)) < 0.02 };
  });
}
async function scenarioTypeFloor(browser) {
  console.log('\n== A-글자. 크기 바닥 (폰 배율 2 · 2.625: 4차 크기 밑 없음 · 눈금 한 점 = 기기 px 정수)');
  function line(rows) { return rows.map(function (r) { return r.t + ' ' + r.f + ' ' + r.fs + (r.ok ? '' : ' (X)'); }).join(' · '); }
  function good(rows) { return rows.length > 0 && rows.every(function (r) { return r.ok; }); }
  for (var ph of [{ w: 360, h: 740, dpr: 2 }, { w: 412, h: 915, dpr: 2.625 }]) {
    var ctx = await browser.newContext({ viewport: { width: ph.w, height: ph.h }, deviceScaleFactor: ph.dpr, locale: 'ko-KR', colorScheme: 'light', hasTouch: true, isMobile: true });
    await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
    var page = await ctx.newPage(), bag = [], tag = '[' + ph.w + 'x' + ph.h + ' @' + ph.dpr + '] '; bag.ignored = []; watchErrors(page, bag);
    await routeWiki(page, 'ok');
    await page.goto(INDEX + '?dev=0&intro=0'); await nameOct(page, '뽈뽈');
    await page.evaluate(function () { APP.openSettings(); }); await page.waitForSelector('#settings-sheet[open]'); await page.waitForTimeout(300);
    var sh = await page.evaluate(TYPE_SIZES, ['#set-body h3', 20]), sv = await page.evaluate(TYPE_SIZES, ['#settings-sheet .snd-val', 16]);
    await page.evaluate(function () { document.getElementById('set-close').click(); }); await page.waitForTimeout(400);
    await page.evaluate(function () { document.getElementById('btn-bag').click(); }); await page.waitForSelector('#bag-sheet[open]'); await page.waitForTimeout(300);
    var bh = await page.evaluate(TYPE_SIZES, ['#bag-sheet h3', 20]), wn = await page.evaluate(TYPE_SIZES, ['#bag-sheet .week-row:not(.done) .week-n', 16]);
    await page.evaluate(function () { document.getElementById('bag-close').click(); }); await page.waitForTimeout(400);
    await page.evaluate(function () { document.getElementById('btn-sew').click(); }); await page.waitForSelector('#sew-sheet[open]'); await page.waitForTimeout(300);
    var ss = await page.evaluate(TYPE_SIZES, ['#sew-sheet .sew-sets > summary', 20]);
    await page.evaluate(function () { document.getElementById('sew-sheet').close(); });
    ok(good(sh) && good(bh) && good(ss), tag + '소제목 20px 이상 · 눈금 정수: 설정 ' + line(sh.slice(0, 2)) + ' 외 ' + (sh.length - 2) + ' · 살림 ' + line(bh) + ' · 재봉틀 ' + line(ss) + (good(sh) ? '' : ' | 설정 전부: ' + line(sh)));
    ok(good(sv) && good(wn), tag + '숫자 16px 이상 · 눈금 정수: 소리 ' + line(sv) + ' · 할 일 ' + line(wn));
    await page.goto('file://' + path.join(ROOT, 'credits.html')); await page.evaluate(function () { return document.fonts.ready; }); await page.waitForTimeout(200);
    var c1 = await page.evaluate(TYPE_SIZES, ['.cr h1', 24]), c2 = await page.evaluate(TYPE_SIZES, ['.cr h2', 20]), cb = await page.evaluate(TYPE_SIZES, ['#cr-back', 20]);
    ok(good(c1) && good(c2) && good(cb), tag + '만든 것들: 제목 ' + line(c1) + ' · 소제목 ' + line(c2.slice(0, 2)) + ' 외 ' + (c2.length - 2) + ' · 돌아가기 ' + line(cb) + (good(c2) ? '' : ' | 소제목 전부: ' + line(c2)));
    await page.goto(INDEX + '?dev=0&intro=1'); await page.waitForSelector('.intro.hinted', { timeout: 30000 }); await page.evaluate(function () { return document.fonts.ready; }); await page.waitForTimeout(300);
    var ih = await page.evaluate(TYPE_SIZES, ['.intro-hint', 20]);
    var ix = await page.evaluate(function () { var e = document.querySelector('.intro-hint'), rg = document.createRange(); rg.selectNodeContents(e); var q = rg.getClientRects()[0], d = devicePixelRatio, x = q.left * d; return { frac: Math.round(Math.abs(x - Math.round(x)) * 1000) / 1000, mid: Math.round((q.left + q.width / 2 - innerWidth / 2) * 100) / 100, lines: rg.getClientRects().length }; });
    ok(good(ih) && ix.frac < 0.02 && Math.abs(ix.mid) <= 1 && ix.lines === 1, tag + '첫 안내 ' + line(ih) + ' · 한 줄 · 시작 ' + ix.frac + ' 기기 px 어긋남 · 가운데에서 ' + ix.mid + 'px');
    reportErrors(bag, 'A-글자 ' + ph.w + ' @' + ph.dpr); await ctx.close();
  }
}
/* 11-13 (금지선 1): 코드가 쓴 세 줄이 문어 마음을 지어내지 않는다 — 쓰다듬기 말풍선 '…' (예전 '…좋아') · 폴짝/우쭐 뒤 장면 설명 (예전 '신나 있어') ·
   낮잠 이름표 '자는 중' 하나 (예전 '꿈꾸는 중' 과 번갈음). 고정 앵글 훅(__ppolLook)으로 상태를 정하고, 기다림은 시간이 아니라 상태로 한다 */
var FEEL_RX = /좋아|신나|기뻐|기쁘|행복|즐거|싫어|슬퍼|외로|심심|맛있|꿈/;
async function scenarioHonestLines(browser) {
  console.log('\n== A-2. 코드가 쓴 줄이 문어 마음을 말하지 않는다 (11-13)');
  /* 0. 정적 글: index.html · cook.html · play.html · credits.html 의 보이는 글(주석·스크립트·스타일 밖, 글자와 alt/title/aria-label/placeholder)과 js/ 의 줄에 '하고 싶대' 같은 바람 말이 없다.
     (먼 바다 문 첫 줄이 예전 '가 보고 싶대' — 모델은 제안만 했다). js/brain.js · js/world.js 의 데모 두뇌 줄은 '데모' 꼬리표가 붙고 주인이 정할 일이라 뺀다 */
  var WANT_RX = /싶대|싶어|싶었|싶다|싶은|궁금했|궁금해|끌렸/, wantHits = [];
  ['index.html', 'cook.html', 'play.html', 'credits.html'].forEach(function (f) {
    var fp = path.join(ROOT, f); if (!fs.existsSync(fp)) return;
    var t = fs.readFileSync(fp, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
    var bits = t.replace(/<[^>]*>/g, '\n').split('\n').concat(t.match(/(?:alt|title|aria-label|placeholder)="[^"]*"/g) || []);
    bits.forEach(function (x) { if (WANT_RX.test(x) || FEEL_RX.test(x)) wantHits.push(f + ': ' + x.trim().slice(0, 60)); });
  });
  fs.readdirSync(path.join(ROOT, 'js')).filter(function (f) { return /\.js$/.test(f) && f !== 'brain.js' && f !== 'world.js'; }).forEach(function (f) {
    fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').split('\n').forEach(function (l, i) { if (WANT_RX.test(l)) wantHits.push('js/' + f + ':' + (i + 1) + ': ' + l.trim().slice(0, 60)); });
  });
  ok(wantHits.length === 0, '보이는 정적 글 · js 줄에 문어 바람 · 느낌 말 없음' + (wantHits.length ? ': ' + wantHits.join(' | ') : ''));
  /* 1. 폴짝 · 우쭐 뒤 상태 happy 의 장면 설명: 보이는 몸짓만 (통통 뛴다) */
  var h = await newPage(browser, 'ok', [{ content: "window.__ppolLook = { octState: 'happy', anchor: 'center' };" }]);
  await h.page.goto(INDEX + '?dev=0');
  await h.page.waitForFunction(function () { return window.APP && APP.oct.state === 'happy' && document.getElementById('scene-desc').textContent; }, null, { timeout: 20000 });
  var hd = await h.page.evaluate(function () { return document.getElementById('scene-desc').textContent; });
  ok(/통통 뛰고 있어/.test(hd) && !FEEL_RX_IN(hd), "상태 happy 의 장면 설명은 몸짓만 — 느낌 말 없음 ('" + hd + "')");
  reportErrors(h.bag, 'A-2 happy');
  await h.ctx.close();
  /* 2. 낮잠 이름표: 9–15 s 마다 도는 낮잠 타이머를 40 ms 로 줄여 여러 번 돌린다 — 이름표는 늘 '자는 중' */
  var z = await newPage(browser, 'ok', [{ content: "window.__ppolLook = { octState: 'sleep', anchor: 'blanket' }; window.__napSeen = []; (function () { var o = window.setTimeout; window.setTimeout = function (f, ms) { if (typeof f === 'function' && ms >= 9000 && ms <= 15000 && String(f).indexOf('scheduleDreamLabel') >= 0) { var g = f; f = function () { g(); var l = document.getElementById('oct-label'); window.__napSeen.push(l ? l.textContent : null); }; ms = 40; } return o.apply(window, [f, ms].concat([].slice.call(arguments, 2))); }; })();" }]);
  await z.page.goto(INDEX + '?dev=0');
  await z.page.waitForFunction(function () { return window.APP && APP.oct.state === 'sleep' && window.__napSeen.length >= 8; }, null, { timeout: 20000 }).catch(function () {});
  var nz = await z.page.evaluate(function () { return window.__napSeen.slice(); });
  ok(nz.length >= 8 && nz.every(function (t) { return t === '자는 중'; }), "낮잠 이름표는 타이머가 " + nz.length + "번 돌아도 늘 '자는 중' ('꿈꾸는 중' 없음) " + JSON.stringify(nz.filter(function (t, i, a) { return a.indexOf(t) === i; })));
  reportErrors(z.bag, 'A-2 nap');
  await z.ctx.close();
  /* 3. 쓰다듬기 (2D 꾹 누르기 — 0.35 s 뒤 쓰다듬기): 2 s 뒤 열에 일곱은 말풍선, 나머지는 다른 자리로 걸어간다 (꾸밈 뽑기 uiRng — 시험이 못 정한다).
     두 갈래를 다 볼 때까지 (최대 25번) 누르고, 그동안 뜬 말풍선은 전부 '…' 하나 — 걸어가는 갈래에 말이 붙어도 잡힌다 */
  var q = await newPage(browser, 'ok', [{ content: "window.__ppolLook = { octState: 'idle', anchor: 'center' };" }]);
  await q.page.goto(INDEX + '?dev=0&scene=2d');
  await nameOct(q.page, '쓰담문어');
  var pr = await q.page.evaluate(function () {
    function until(fn) { return new Promise(function (res) { (function w() { if (fn()) res(); else setTimeout(w, 20); })(); }); }
    var b = document.getElementById('oct-bubble'), o = document.getElementById('oct'), seen = [], tries = 0, said = [], sawBubble = false, sawWalk = false, multi = 0;
    /* 11-14 (주인 O2 c): 쓰다듬는 동안 · '…' 뒤 4 s 동안 2D 얼굴 — 홍조(.blush) · 표정 · '…' 행 초상 표정 · 하트 파티클을 프레임마다 모은다 */
    var face = { frames: 0, blush: 0, exprs: {}, after: {}, fx: 0 }, bl = o.querySelector('.blush');
    if (window.UIART) { var fx0 = UIART.fx; UIART.fx = function (k) { if (k === 'heart') face.fx++; return fx0.apply(this, arguments); }; }
    (function spy() { var st = APP.oct.state, ex = APP.scene.expression(); if (st === 'pet' || (!b.hidden && b.textContent === '…')) { face.frames++; if (bl && +getComputedStyle(bl).opacity > 0.05) face.blush++; (st === 'pet' ? face.exprs : face.after)[ex] = 1; } if (!window.__petSpyOff) requestAnimationFrame(spy); })();
    new MutationObserver(function () { var t = b.hidden ? '' : b.textContent; if (t && seen[seen.length - 1] !== t) seen.push(t); }).observe(b, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    function once() {
      tries++; seen.length = 0; var from;
      return until(function () { return APP.oct.state === 'idle' && !APP.oct.busy; }).then(function () {
        from = APP.oct.anchor;
        var r = o.getBoundingClientRect();
        o.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerType: 'mouse' }));
        return until(function () { return APP.oct.state === 'pet'; });
      }).then(function () {
        o.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerType: 'mouse' }));
        return until(function () { return APP.oct.state !== 'pet'; });
      }).then(function () {
        return until(function () { return APP.oct.state === 'idle' && !APP.oct.busy; });   /* 걸어가는 갈래는 다 걸을 때까지 */
      }).then(function () { return new Promise(function (res) { setTimeout(res, 60); }); }).then(function () {
        var walked = APP.oct.anchor !== from;
        if (seen.length) said.push(seen.slice());
        if (seen.length > 1) multi++;
        if (walked) sawWalk = true; else if (seen.length) sawBubble = true;
        return (sawBubble && sawWalk) || tries >= 25 ? null : once();
      });
    }
    return once().then(function () {
      window.__petSpyOff = true;
      var rows = Array.prototype.slice.call(document.querySelectorAll('#log .lrow')).filter(function (r) { return r.dataset.say === '…'; }).map(function (r) { return r.dataset.expr; });
      function bare(svg) { return String(svg).replace(/<g transform="[^"]*">/, '<g>'); }   /* 눌림 자세(transform) 만 빼고 같은 도형인가 */
      return { tries: tries, said: said, sawBubble: sawBubble, sawWalk: sawWalk, multi: multi, face: face, rows: rows, portSame: bare(APP.scene.portraitSVG('pet')) === bare(APP.scene.portraitSVG('idle')) };
    });
  });
  console.log('   쓰다듬기:', JSON.stringify(pr));
  var petAll = [].concat.apply([], pr.said);
  ok(pr.sawBubble && pr.sawWalk && pr.multi === 0 && petAll.length >= 1 && petAll.every(function (t) { return t === '…' && !FEEL_RX_IN(t); }),
    "쓰다듬기 뒤 말풍선은 '…' 하나 — 말 없음 (두 갈래 다: 말풍선 " + pr.sawBubble + ' · 걸어감 ' + pr.sawWalk + ', ' + pr.tries + '번: ' + JSON.stringify(pr.said) + ')');
  /* 11-14 (주인 O2 c): 쓰다듬기는 사람이 한 일 — 하트 파티클은 그대로, 문어 얼굴은 idle (웃는 눈 · 입 · 홍조 · 밝아진 몸 없음) */
  ok(pr.face.frames > 0 && pr.face.blush === 0 && pr.portSame && pr.rows.length >= 1 && pr.rows.every(function (e) { return e === 'idle'; }) && !pr.face.after.pet && pr.face.fx >= pr.tries,
    "2D 쓰다듬기: 하트는 뜨고 (" + pr.face.fx + '/' + pr.tries + ") 얼굴은 idle — 장면 홍조 0/" + pr.face.frames + '프레임 · pet 초상 = idle 초상 (눌림만 다름) ' + pr.portSame + " · '…' 행 초상 " + JSON.stringify(pr.rows) + ' · 표정 ' + JSON.stringify(pr.face));
  reportErrors(q.bag, 'A-2 pet');
  await q.ctx.close();
  /* 4. 3D 쓰다듬기 (11-14 주인 O2 c): 문어 위에서 손을 움직인다 (진짜 쓰다듬기 — 블록 E2 와 같은 길). 쓰다듬는 동안 · '…' 뒤에 장면 얼굴을 프레임마다 모은다:
     웃는 눈(arcs) · 입(smile) · 홍조(blush) 없음 · 눈은 뜬 채 · 몸빛은 몸색 그대로. '…' 행 초상은 idle, 'pet' 초상에 idle 에 없는 색(홍조 · 몸빛)이 없다. 하트 파티클은 뜬다 */
  var t3 = await newPage(browser, 'ok', [{ content: "window.__ppolLook = { octState: 'idle', anchor: 'center' };" }]);
  await t3.page.goto(INDEX + '?dev=0');
  await nameOct(t3.page, '쓰담셋');
  if (await t3.page.evaluate(function () { return APP.sceneMode; }) !== '3d') { console.log('   (3D 없음 — 4 건너뜀)'); await t3.ctx.close(); return; }
  await t3.page.evaluate(function () {
    var F = window.__pf = { pet: 0, enter: 0, bub: 0, bad: [], after: {}, fx: 0, n: 0 }, b = document.getElementById('oct-bubble'), was = '', wasB = false;
    if (window.UIART) { var fx0 = UIART.fx; UIART.fx = function (k) { if (k === 'heart') F.fx++; return fx0.apply(this, arguments); }; }
    (function spy() {   /* 프레임마다 (시간이 아니라 상태로 센다 — 바쁜 기계에서도 같은 결과) */
      var st = APP.oct.state, bub = !b.hidden && b.textContent === '…';
      if (st === 'pet' && was !== 'pet') F.enter++;
      if (bub && !wasB) F.bub++;
      was = st; wasB = bub;
      if (st === 'pet' || bub) {
        var f = APP.scene.faceShown(); F.n++; if (st === 'pet') F.pet++; else F.after[f.expr] = 1;
        if (f.arcs || f.smile || f.blush || (!f.eyes && f.applied !== 'blink') || String(f.hex).toLowerCase() !== String(f.color).toLowerCase()) { if (F.bad.length < 4) F.bad.push(st + ' ' + JSON.stringify(f)); }   /* 깜빡임(blink)은 idle 처럼 끼어든다 */
      }
      requestAnimationFrame(spy);
    })();
  });
  /* 쓰다듬기 뒤 열에 일곱은 '…' (꾸밈 뽑기 uiRng — 시험이 못 정한다): '…' 를 한 번 볼 때까지 (최대 8번) 쓰다듬는다. 센 것은 페이지 안 프레임 감시(__pf)의 수 */
  function pf() { return t3.page.evaluate(function () { return { enter: window.__pf.enter, bub: window.__pf.bub }; }); }
  for (var pi3 = 0; pi3 < 8 && !((await pf()).bub >= 1); pi3++) {
    await t3.page.waitForFunction(function () { return APP.oct.state === 'idle' && !APP.oct.busy && document.getElementById('oct-bubble').hidden; }, null, { timeout: 40000 }).catch(function () {});
    var e0 = (await pf()).enter;
    var oq3 = await t3.page.evaluate(function () { var p = APP.scene.octScreenPos && APP.scene.octScreenPos(); if (!p) return null; for (var dy = 0; dy <= 60; dy += 6) for (var dx = -12; dx <= 12; dx += 6) { var k = APP.scene.pickAt(p.x + dx, p.y + 20 + dy); if (k && k.kind === 'oct') return [p.x + dx, p.y + 20 + dy]; } return null; });
    if (!oq3) continue;
    await t3.page.mouse.move(oq3[0] - 6, oq3[1]); await t3.page.mouse.down(); for (var mi3 = 1; mi3 <= 6; mi3++) await t3.page.mouse.move(oq3[0] - 6 + mi3 * 3, oq3[1] + (mi3 % 2)); await t3.page.mouse.up();
    await t3.page.waitForFunction(function (e0) { return window.__pf.enter > e0; }, e0, { timeout: 5000 }).catch(function () {});
    await t3.page.waitForFunction(function () { return APP.oct.state !== 'pet'; }, null, { timeout: 15000 }).catch(function () {});
    await t3.page.waitForFunction(function () { var b = document.getElementById('oct-bubble'); return (!b.hidden && b.textContent === '…') || APP.oct.state === 'walk'; }, null, { timeout: 6000 }).catch(function () {});
  }
  await t3.page.waitForFunction(function () { return document.getElementById('oct-bubble').hidden; }, null, { timeout: 15000 }).catch(function () {});   /* '…' 뒤 4 s 의 얼굴까지 본다 */
  var cnt3 = await pf(), pets = cnt3.enter, bubbled = cnt3.bub >= 1;
  var r3 = await t3.page.evaluate(function () {
    function cols(e) { var c = APP.scene.portrait(e, { bg: 'navy' }), d = c.getContext('2d').getImageData(0, 0, 64, 64).data, m = {}; for (var i = 0; i < d.length; i += 4) { var k = d[i] + ',' + d[i + 1] + ',' + d[i + 2]; m[k] = (m[k] || 0) + 1; } return m; }
    var idle = cols('idle'), pet = cols('pet'), novel = 0; Object.keys(pet).forEach(function (k) { if (!idle[k]) novel += pet[k]; });
    function lum(m) { var t = 0, n = 0; Object.keys(m).forEach(function (k) { var c = k.split(',').map(Number); if (c[0] > 150 && c[1] < 200) { t += (c[0] + c[1] + c[2]) * m[k]; n += m[k]; } }); return n ? t / n : 0; }   /* 몸빛: 붉은 몸 칸의 평균 밝기 (팔레트에 맞춰 찍혀 새 색이 거의 안 생겨도 홍조는 몸을 밝게 한다 — 예전 +4.6 ~ +7.6, 지금 −0.8) */
    var flush = +(lum(pet) - lum(idle)).toFixed(1);
    var rows = Array.prototype.slice.call(document.querySelectorAll('#log .lrow')).filter(function (r) { return r.dataset.say === '…'; }).map(function (r) { return r.dataset.expr; });
    APP.scene.portrait('pet', { bg: 'navy', fresh: true });   /* 11-14 고침 둘째: 몸빛은 어림(밝기 ≤ 2 — 10 % 홍조는 지나간다) 말고 칠한 색 그대로도 본다 */
    var pl = APP.scene.portraitShown ? APP.scene.portraitShown() : null;
    var portExact = !!pl && pl.expr === 'pet' && String(pl.hex).toLowerCase() === String(pl.base).toLowerCase() && !pl.arcs && !pl.smile && !pl.blush && pl.eyes;
    return { F: window.__pf, novel: novel, flush: flush, rows: rows, portExact: portExact, pl: pl };
  });
  console.log('   3D 쓰다듬기:', JSON.stringify({ pets: pets, bubbled: bubbled, r: r3 }));
  must(pets >= 1 && r3.F.pet > 0, '3D 문어 위에서 손을 움직이면 쓰다듬기가 시작된다 (아래 검사의 전제 — ' + pets + '번)');
  ok(r3.F.bad.length === 0 && r3.F.fx >= pets && r3.novel <= 8 && r3.flush <= 2 && r3.portExact && (!bubbled || (r3.rows.length >= 1 && r3.rows.every(function (e) { return e === 'idle'; }) && !r3.F.after.pet)),
    "3D 쓰다듬기: 하트는 뜨고 (" + r3.F.fx + '/' + pets + ") 얼굴은 idle — 웃는 눈 · 입 · 홍조 · 몸빛 없음 (" + r3.F.n + '프레임: ' + JSON.stringify(r3.F.bad) + ") · 'pet' 초상에 idle 에 없는 색 " + r3.novel + "px (≤ 8, 눌림 가장자리) · 'pet' 초상 몸빛 " + r3.flush + " (≤ 2) · 'pet' 초상에 칠한 색 = 몸색 · 웃는 눈 · 입 · 홍조 없음 " + r3.portExact + ' ' + JSON.stringify(r3.pl) + " · '…' 행 초상 " + JSON.stringify(r3.rows) + ' · 뒤 표정 ' + JSON.stringify(r3.F.after));
  reportErrors(t3.bag, 'A-2 pet 3D');
  await t3.ctx.close();
}
function FEEL_RX_IN(t) { return FEEL_RX.test(String(t || '')); }
function reducedWait(ms) { return ms; }
function reportErrors(bag, label) {
  ok(bag.length === 0, '[' + label + '] 페이지 에러/콘솔 에러 0' + (bag.length ? ': ' + bag.join(' | ') : ''));
  if (bag.ignored.length) console.log('   (무시한 리소스 404: ' + bag.ignored.length + '건, 예: ' + bag.ignored[0].slice(0, 80) + ')');
}

async function scenarioFail(browser, mode, label) {
  console.log('\n== ' + label);
  var s = await newPage(browser, mode);
  var page = s.page;
  await page.goto(INDEX);
  await page.waitForSelector('#name-dialog[open]');
  var name = await pickName(page);
  await page.fill('#name-in', name);
  await page.click('#name-form button[type=submit]');
  await page.evaluate(function (h) { window.__ppolTest = Object.assign(window.__ppolTest || {}, { hint: h }); }, '모자의 역사');   /* 힌트 칸은 없앴다 (11-10) — 두뇌의 옛 길은 테스트 훅으로만 */
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  await waitIdle(page);   /* 11-14 (게이트): 이름 창이 막 닫힌 뒤 SHEET_SETTLE 안의 누름은 큰 버튼이 받지 않는다 (미용실 갈래 E1 = P1 — 두 번 톡의 둘째) → APP.goResting 이 풀릴 때까지 */
  await page.click('#btn-go');
  await skipAway(page);
  await waitIdle(page);
  var r = await page.evaluate(function () { var t = APP.state.trips[0]; return { kind: t.kind, st: t.receipt ? t.receipt.stops.map(function (x) { return x.status; }) : [], lantern: APP.state.room.lantern }; });
  console.log('   statuses:', JSON.stringify(r.st));
  ok(r.kind === 'out', 'kind=out');
  ok(r.st.indexOf('read') < 0, 'fetch 실패 → read 없음 (정직하게 builtin/failed)');
  ok(r.st.length >= 2 && r.st.every(function (x) { return ['builtin', 'failed', 'none', 'simulated'].indexOf(x) >= 0; }), '상태값이 허용 집합 안');
  ok(r.lantern === 1, '실패해도 등불은 켜진다');
  await openCard(page);
  await page.click('#pd-flip');
  var back = await page.textContent('#pd-back');
  var rst = await page.evaluate(function () { return [].map.call(document.querySelectorAll('#pd-back .receipt .row .st'), function (x) { return x.textContent; }); });
  ok(rst.length >= 1 && !rst.some(function (x) { return /^읽음/.test(x); }), "영수증 정류장에 '읽음' 없음 (" + rst.join(' / ') + ')');
  ok(/책장 메모|못 읽음/.test(back), "영수증에 '책장 메모' 또는 '못 읽음' (상태는 단어 + 픽셀 그림)");
  if (mode === 'missing') await page.screenshot({ path: path.join(SHOTS, 'receipt-missing.png') });
  reportErrors(s.bag, label);
  await s.ctx.close();
}

async function scenarioMigrate(browser) {
  console.log('\n== D. v1 → v2 마이그레이션 · running 복구 · 축소 모션');
  var v1 = { octopus: { name: '옛문어', total_trips: 3 }, room: { light_level: 2 }, currency: { raindrops: 40, hearts: 4 }, posters: [{ id: 'pa', title: 'arxiv.org', ts: Date.now() - 86400000 * 2 }, { id: 'pb', title: '오늘의 탐험', ts: Date.now() - 86400000 }] };
  var s = await newPage(browser, 'ok', [{ content: "localStorage.setItem('ppolppol_v1', " + JSON.stringify(JSON.stringify(v1)) + ');' }]);
  var page = s.page;
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(INDEX);
  await page.waitForSelector('#btn-go:not(.away)');
  var m = await page.evaluate(function () { return { name: APP.state.octopus.name, trips: APP.state.octopus.trips, invites: APP.state.octopus.invites, lantern: APP.state.room.lantern, n: APP.state.trips.length, by: APP.state.trips[0].by, line: APP.state.trips[0].poster.line, bak: !!localStorage.getItem('ppolppol_v1_backup'), v1: localStorage.getItem('ppolppol_v1'), v2: !!localStorage.getItem('ppolppol_v2') }; });
  ok(m.name === '옛문어' && m.trips === 3 && m.invites === 4 && m.lantern === 2, '이름·여행·초대(hearts)·등불 이전');
  ok(m.n === 2 && m.by === 'legacy' && m.line.indexOf('복원된 포스터') >= 0, '옛 포스터 → legacy 여행 (정직한 문구)');
  ok(m.bak && !m.v1 && m.v2, 'ppolppol_v1 → ppolppol_v1_backup 로 이름만 바꿈, v2 저장');
  ok((await page.$$('#album .pcard')).length === 2, '복원 포스터 카드 2개');
  /* 오늘의 산책은 오늘 칸만 (주인 11-07) — 지난 날(옛 포스터 둘)은 앨범 › 일기, 새 날이 위 */
  var dd = await page.evaluate(function () {
    var past = document.querySelectorAll('#log .lday:not([data-day="' + document.querySelector('#log .lday').dataset.day + '"]), #log details').length;
    APP.openAlbum(); document.querySelector('#album-sheet .fchip[data-f="diary"]').click();
    var days = [].map.call(document.querySelectorAll('#album-diary details.dday'), function (d) { return d.dataset.day; }), rows = document.querySelectorAll('#album-diary .dday[open] .lrow').length;
    document.querySelector('#album-sheet .fchip[data-f="all"]').click(); document.getElementById('album-sheet').close();
    return { past: past, days: days, rows: rows };
  });
  ok(dd.past === 0 && dd.days.length === 2 && dd.days[0] > dd.days[1] && dd.rows >= 1, '지난 날 로그는 아래 오늘 칸에 없고 앨범 › 일기에 (새 날 먼저 · 가장 새 날 펼침) ' + JSON.stringify(dd));
  ok(!(await page.$('#name-dialog[open]')), '이름이 있으니 이름 모달 없음');
  /* running 여행 심어 두고 새로고침 → 즉시 귀가 */
  await page.evaluate(async function () {
    var dk = new Date(); dk = dk.getFullYear() + '-' + String(dk.getMonth() + 1).padStart(2, '0') + '-' + String(dk.getDate()).padStart(2, '0');
    var seed = BRAIN.hashSeed(dk, '', 1, APP.state.octopus.name);
    var t = await BRAIN.plan({ seed: seed, dateKey: dk, seq: 1, hint: '', name: APP.state.octopus.name, state: { visits: {}, affinity: {}, lantern: 2, recent: [], todayOut: 0 }, now: new Date(), online: false, by: 'demo' });
    APP.state.trips.push(Object.assign({ id: 'trip_run1', date: dk, seq: 1, seed: seed, status: 'running', startedAt: Date.now() - 60000, endedAt: null }, t));
    return { saved: APP.save(), kind: t.kind, n: APP.state.trips.length, stored: (JSON.parse(localStorage.getItem('ppolppol_v2') || '{}').trips || []).map(function (x) { return x.id + ':' + x.status; }) };
  }).then(function (inj) { console.log('   injected:', JSON.stringify(inj)); });
  await page.waitForTimeout(1000);   /* 위와 같은 이유 */
  await page.reload();
  await page.waitForSelector('#btn-go:not(.away)');
  await page.waitForFunction(function () { return APP.state.trips.every(function (t) { return t.status === 'done'; }); });
  var rr = await page.evaluate(function () {
    var sv = null; try { sv = JSON.parse(localStorage.getItem('ppolppol_v2') || 'null'); } catch (e) {}
    var run = sv && sv.trips ? sv.trips.filter(function (t) { return t.id === 'trip_run1'; })[0] : null;
    return { lantern: APP.state.room.lantern, invites: APP.state.octopus.invites, log: document.getElementById('log').textContent, oct: document.getElementById('oct').className, kind: run ? run.kind : null,
      away: [].filter.call(document.querySelectorAll('#log .lrow'), function (row) { return row.textContent.indexOf('네가 없는 동안') >= 0; }).map(function (row) { var tl = row.querySelector('.ltool'), tx = row.querySelector('.ltext'); return (tl ? tl.textContent : '?') + ' · ' + (tx ? tx.textContent : row.textContent); }) };
  });
  console.log('   resume:', JSON.stringify({ lantern: rr.lantern, invites: rr.invites, kind: rr.kind, away: rr.away, oct: rr.oct.trim(), tail: rr.log.slice(-60) }));
  ok(rr.lantern === 3 && rr.invites === 5, 'running 여행 즉시 귀가 처리 (등불 +1, 초대 +1)');
  /* 심은 여행은 오늘 시드대로라 외출일 수도 집일 수도 빈 차례일 수도 있다 → 복구된 여행 종류(localStorage)에 맞는 한 줄 */
  ok(JSON.stringify(rr.away) === JSON.stringify(AWAY_ROWS[rr.kind] || ['?']), '복구 한 줄이 복구된 여행 종류(' + rr.kind + ')대로: ' + JSON.stringify(rr.away) + ' — 기대 ' + JSON.stringify(AWAY_ROWS[rr.kind] || ['?']));
  ok(rr.oct.indexOf('st-sleep') >= 0 || rr.oct.indexOf('st-idle') >= 0, '복구 뒤 문어 상태 유효 (' + rr.oct.trim() + ')');
  /* 축소 모션에서도 초대 한 번 (즉시 이동 경로) */
  await page.evaluate(function (h) { window.__ppolTest = Object.assign(window.__ppolTest || {}, { hint: h }); }, 'https://example.org/page');   /* 힌트 칸은 없앴다 (11-10) — 두뇌의 옛 길은 테스트 훅으로만 */
  /* 그날 시드가 집·빈 차례면 URL 정류장도 건너뛰기도 시험이 안 된다 → 이 초대만 외출로 강제 (brain.js 테스트 훅, plan 때 읽음 · 난수 순서 그대로) */
  await page.evaluate(function () { window.__ppolTest = Object.assign(window.__ppolTest || {}, { forceKind: 'out' }); });
  await page.click('#btn-go');
  await skipAway(page);
  await waitIdle(page);
  var u = await page.evaluate(function () { delete window.__ppolTest; var t = APP.state.trips[APP.state.trips.length - 1]; return { kind: t.kind, st: t.receipt ? t.receipt.stops.map(function (x) { return x.status; }) : [] }; });
  ok(u.kind === 'out' && u.st[0] === 'simulated', 'URL 힌트 → 외출 · 첫 정류장 simulated(모의 방문) (' + JSON.stringify(u) + ')');
  await page.screenshot({ path: path.join(SHOTS, 'phone-reduced-motion.png') });
  reportErrors(s.bag, 'D');
  await s.ctx.close();
}

/* (a) 강제 집에 있는 날: window.__ppolTest={forceKind:'home'} 는 BRAIN.plan 이 훅이 있을 때만 존중한다 */
async function scenarioForcedHome(browser) {
  console.log('\n== E. 강제 집에 있는 날 (window.__ppolTest.forceKind=home)');
  var s = await newPage(browser, 'ok', [{ content: "window.__ppolTest = { forceKind: 'home' };" }]);
  var page = s.page;
  await page.goto(INDEX);
  await page.waitForSelector('#name-dialog[open]');
  await page.fill('#name-in', '집문어');
  await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  var before = await page.evaluate(function () { return { l: APP.state.room.lantern, tr: APP.state.octopus.trips, inv: APP.state.octopus.invites }; });
  await page.evaluate(function (h) { window.__ppolTest = Object.assign(window.__ppolTest || {}, { hint: h }); }, '모자의 역사');   /* 힌트 칸은 없앴다 (11-10) — 두뇌의 옛 길은 테스트 훅으로만 */
  await waitIdle(page);   /* 11-14 (게이트): 이름 창이 막 닫힌 뒤 SHEET_SETTLE 안의 누름은 큰 버튼이 받지 않는다 (미용실 갈래 E1 = P1 — 두 번 톡의 둘째) → APP.goResting 이 풀릴 때까지 */
  await page.click('#btn-go');
  await skipAway(page);
  await waitIdle(page);
  var r = await page.evaluate(function () {
    var t = APP.state.trips[APP.state.trips.length - 1];
    return { kind: t.kind, status: t.status, type: t.poster && t.poster.type, line: t.poster && t.poster.line, act: t.receipt && t.receipt.activity && t.receipt.activity.id,
      l: APP.state.room.lantern, tr: APP.state.octopus.trips, inv: APP.state.octopus.invites, oct: document.getElementById('oct').className,
      log: document.getElementById('log').textContent, cards: document.querySelectorAll('#album .pcard.note').length };
  });
  r.wall = await wallCount(page);
  console.log('   home:', JSON.stringify({ kind: r.kind, type: r.type, act: r.act, line: r.line }));
  must(r.kind === 'home' && r.status === 'done', '강제 집 → kind=home, done');
  ok(r.type === 'note' && r.line && r.line.length > 0, '쪽지 카드 (poster.type=note, 한 줄 있음)');
  ok(r.l === before.l + 1, '등불 +1 (' + before.l + ' → ' + r.l + ')');
  ok(r.tr === before.tr, '여행 횟수 그대로 (' + r.tr + ')');
  ok(r.inv === before.inv + 1, '초대 +1');
  ok(r.cards === 1 && r.wall === 1, '앨범 쪽지 1 · 벽 1');
  ok(r.log.indexOf('오늘은 집. 등불 +1') >= 0, "로그 '오늘은 집. 등불 +1'");
  ok(!/미안|죄송|아쉽|못 나가/.test(r.log), '사과·아쉬움 문구 없음');
  ok(r.oct.indexOf('st-away') < 0, '집에 있는 날 문어는 방을 떠나지 않음 (' + r.oct.trim() + ')');
  /* 훅이 없으면 강제되지 않는다: 같은 시드로 훅 없이 계산 → 강제값과 무관한 보통 결과 */
  var plain = await page.evaluate(async function () {
    var t = APP.state.trips[APP.state.trips.length - 1];
    var inp = { seed: t.seed, dateKey: t.date, seq: t.seq, hint: t.hint.raw, name: APP.state.octopus.name, state: { visits: {}, affinity: {}, lantern: 0, recent: [], todayOut: 0 }, now: new Date(), online: false };
    window.__ppolTest = { forceKind: 'out' }; var out = await BRAIN.plan(inp);
    delete window.__ppolTest; var a = await BRAIN.plan(inp), b = await BRAIN.plan(inp);
    return { out: out.kind, same: JSON.stringify(a.events) === JSON.stringify(b.events), plainKind: a.kind };
  });
  ok(plain.out === 'out', "forceKind:'out' → kind=out");
  ok(plain.same, '훅 제거 뒤 결정적 (같은 입력 → 같은 events)');
  reportErrors(s.bag, 'E');
  await s.ctx.close();
}

/* (b) v1 마이그레이션 — 과제에 적힌 그대로의 페이로드 */
async function scenarioMigrateExact(browser) {
  console.log('\n== F. v1 → v2 마이그레이션 (뚜루 · total_trips 3 · light_level 2 · hearts 4 · 포스터 1)');
  var v1 = { octopus: { name: '뚜루', total_trips: 3 }, room: { light_level: 2 }, currency: { hearts: 4 }, posters: [{ id: 'p1', title: '옛 포스터', ts: 1 }] };
  var s = await newPage(browser, 'ok', [{ content: "localStorage.setItem('ppolppol_v1', " + JSON.stringify(JSON.stringify(v1)) + ');' }]);
  var page = s.page;
  await page.goto(INDEX);
  await page.waitForSelector('#btn-go:not(.away)');
  var m = await page.evaluate(function () {
    var t = APP.state.trips[0];
    return { name: APP.state.octopus.name, trips: APP.state.octopus.trips, invites: APP.state.octopus.invites, lantern: APP.state.room.lantern,
      n: APP.state.trips.length, by: t && t.by, kind: t && t.kind, line: t && t.poster && t.poster.line, title: t && t.poster && t.poster.title, events: t && t.events.length, receipt: t && t.receipt,
      pips: document.querySelectorAll('#pips .pip.on').length, pipsN: (document.querySelector('#pips .pips-n') || {}).textContent, nameEl: document.getElementById('oct-name').textContent,
      rsStats: (function () { APP.openSettings(); var t = document.getElementById('set-stats').textContent; document.getElementById('settings-sheet').close(); return t; })(),
      bak: localStorage.getItem('ppolppol_v1_backup'), v1: localStorage.getItem('ppolppol_v1'), cards: document.querySelectorAll('#album .pcard').length, nameDlg: !!document.querySelector('#name-dialog[open]') };
  });
  ok(m.name === '뚜루' && m.nameEl === '뚜루', '이름 뚜루 유지');
  ok(m.lantern === 2 && m.pips === 2 && m.pipsN === '2/8', '등불 2 (light_level) · pip 2 · 2/8');
  ok(m.trips === 3 && /^산책 3 · /.test(m.rsStats), '여행 3 (total_trips) — 설정 › 기록 한 줄 (' + m.rsStats + ')');
  ok(m.invites === 4, '초대 4 (hearts)');
  ok(m.n === 1 && m.by === 'legacy' && m.kind === 'out' && m.events === 0 && m.receipt === null, '옛 포스터 1 → by:legacy, events 없음, receipt 없음');
  ok(m.title === '옛 포스터' && m.line === '(복원된 포스터 · 기록 없음)', "legacy 카드 한 줄 '(복원된 포스터 · 기록 없음)'");
  ok(m.cards === 1 && !m.nameDlg, '앨범 카드 1 · 이름 모달 없음');
  ok(m.bak && JSON.parse(m.bak).octopus.name === '뚜루' && m.v1 === null, 'ppolppol_v1 → ppolppol_v1_backup (내용 보존)');
  await openCard(page);
  var front = await page.evaluate(function () { return { text: document.getElementById('pd-text').textContent, svgText: document.querySelectorAll('#pd-front svg text').length }; });   /* 11-15 (주인 답 · 검증 U-6): 포스터 위 작은 글은 뺐다 — 복원 문구는 앞면의 포스터 아래 큰 글 (#pd-text) */
  ok(front.text.indexOf('복원된 포스터') >= 0 && front.svgText === 0, '앞면에 복원 문구 (포스터 아래 글 · 포스터 그림 위 글 ' + front.svgText + ')');
  await page.click('#pd-flip');
  await page.waitForTimeout(700);
  var back = await page.textContent('#pd-back');
  ok(back.indexOf('기록은 남아 있지 않아') >= 0 && !/읽음 ·|\d초/.test(back), '뒷면: 기록 없음 정직 표기, 읽음 주장 없음');
  ok(back.indexOf('고른 이') >= 0, "뒷면 '고른 이' 표기");
  await closePoster(page);
  reportErrors(s.bag, 'F');
  await s.ctx.close();
}

/* H. §17.1 이틀째 · §17.3 귀가 요약: window.__ppolTest.today 로 날짜를 넘긴다 (훅이 있을 때만 app 이 존중)
   1일째 외출 → 요약 행 · 메모 저장 → 2일째 새로고침 → 첫 인사 = 어제 memo.tomorrow 그대로 → 같은 힌트 재방문 → 기웃 행 한마디 · 지난번 메모 · 날씨 */
async function scenarioDay2(browser) {
  console.log('\n== H. 이틀째 메모 인사 · 재방문 · 귀가 요약 (§17.1 · §17.3)');
  var DAY1 = '2026-11-03', DAY2 = '2026-11-04';
  /* 날짜 훅은 init 스크립트에만 둔다 (localStorage 에 두지 않는다): file:// 새로고침 직후 문서가 원점 localStorage 를 통째로 빈 것으로 보는
     크로미움 경합(tools/test-resume.js 'empty-snapshot') 이 나면 '__smoke_today' 도 같이 사라져 2일째가 1일째로 돌아갔다 (H 간헐 실패의 원인).
     app 은 같은 탭 미러(window.name)로 기록을 살리지만 테스트 입력은 거기 없다. 2일째 init 스크립트는 무조건 덮어쓰고, 1일째 것은 비어 있을 때만 쓴다 → 실행 순서와 무관 */
  var s = await newPage(browser, 'ok', [{ content: "window.__ppolTest = window.__ppolTest || { today: '" + DAY1 + "', forceKind: 'out' };" }]);
  var page = s.page;
  await page.goto(INDEX);
  await page.waitForSelector('#name-dialog[open]');
  /* 두 날 모두 힌트를 따라 모자에서 시작하는 이름 */
  var name = await page.evaluate(async function (days) {
    var names = ['뚜루', '안개', '삐죠', '구름', '조약돌', '먹물', '단추', '파도', '이끼', '별', '솔방울', '종이배'];
    for (var n of names) {
      var good = true;
      for (var d of days) {
        var t = await BRAIN.plan({ seed: BRAIN.hashSeed(d, '모자의 역사', 1, n), dateKey: d, seq: 1, hint: '모자의 역사', name: n, state: { visits: { hat: 1 }, affinity: {}, lantern: 0, recent: [], todayOut: 0 }, now: new Date(), online: false, by: 'demo' });
        if (!(t.kind === 'out' && t.receipt.stops[0].nodeId === 'hat')) { good = false; break; }
      }
      if (good) return n;
    }
    return names[0];
  }, [DAY1, DAY2]);
  await page.fill('#name-in', name);
  await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  async function goTrip() {
    await page.evaluate(function (h) { window.__ppolTest = Object.assign(window.__ppolTest || {}, { hint: h }); }, '모자의 역사');   /* 힌트 칸은 없앴다 (11-10) — 두뇌의 옛 길은 테스트 훅으로만 */
    await waitIdle(page);   /* 11-14 (게이트): 이름 창이 막 닫힌 뒤 SHEET_SETTLE 안의 누름은 큰 버튼이 받지 않는다 (미용실 갈래 E1 = P1 — 두 번 톡의 둘째) → APP.goResting 이 풀릴 때까지 */
    await page.click('#btn-go');
    await skipAway(page);
    await waitIdle(page);
    await page.waitForTimeout(300);
  }
  function summaryOf(t) {
    var sm = t.summary, p = ['오늘 바뀐 것'];
    if (sm.lantern) p.push('등불 +1'); if (sm.rooms) p.push('새 방 ' + sm.rooms + '곳'); if (sm.souvenir) p.push('기념품 ' + sm.souvenir); if (sm.poster) p.push('포스터 ' + sm.poster); if (sm.note) p.push('쪽지 ' + sm.note);
    return p.join(' · ');
  }
  await goTrip();
  var d1 = await page.evaluate(function () {
    var t = APP.state.trips[APP.state.trips.length - 1], rows = document.querySelectorAll('#log .lday[data-day="' + t.date + '"] .lrow'), last = rows[rows.length - 1];
    return { date: t.date, kind: t.kind, memo: t.memo, weather: t.weather, summary: t.summary, stops: t.receipt.stops.map(function (x) { return x.nodeId; }), notes: APP.state.notes,
      lastLabel: last && last.querySelector('.ltool').textContent, lastText: last && last.querySelector('.ltext').textContent, lastDialog: last && last.classList.contains('dialog') };
  });
  console.log('   day1:', JSON.stringify({ date: d1.date, stops: d1.stops, memo: d1.memo && d1.memo.tomorrow, weather: d1.weather, summary: d1.lastText }));
  must(d1.date === DAY1 && d1.kind === 'out', '1일째 외출 (날짜 훅 ' + DAY1 + ')');
  ok(d1.memo && typeof d1.memo.tomorrow === 'string' && d1.memo.tomorrow.length > 0 && d1.memo.tomorrow.length <= 60, 'trip.memo.tomorrow (≤60): ' + (d1.memo && d1.memo.tomorrow));
  ok(d1.notes.hat && d1.notes.hat.text === d1.memo.notes.hat && d1.notes.hat.date === DAY1, 'state.notes.hat = {text, tripId, date}');
  ok(d1.weather === 'rain', '1일째 trip.weather 저장 (' + d1.weather + ')');
  ok(d1.lastLabel === '요약' && !d1.lastDialog && d1.lastText === summaryOf(d1), '귀가 요약 시스템 행: ' + d1.lastText);
  ok(/^오늘 바뀐 것 · 등불 \+1 · 새 방 \d+곳 · (기념품 1 · )?포스터 1$/.test(d1.lastText), '요약 형식 (등불·새 방·포스터, 0 항목 생략)');

  /* 2일째 */
  await page.addInitScript({ content: "window.__ppolTest = { today: '" + DAY2 + "', forceKind: 'out' };" });
  await page.reload();
  await page.waitForSelector('#btn-go:not(.away)');
  await page.waitForTimeout(400);
  var g = await page.evaluate(function (d) {
    var sec = document.querySelector('#log .lday[data-day="' + d + '"]'), rows = sec ? sec.querySelectorAll('.lrow') : [];
    return [].map.call(rows, function (r) { return { label: r.querySelector('.ltool').textContent, text: r.querySelector('.ltext').textContent, expr: r.dataset.expr || null, dialog: r.classList.contains('dialog') }; });
  }, DAY2);
  console.log('   day2 greeting:', JSON.stringify(g));
  ok(g.length === 2 && g[0].label === '오늘', '2일째: 시각 인사 행 (집 목소리 \'오늘\')');
  ok(g[1] && g[1].label === '어제 메모' && g[1].text === d1.memo.tomorrow, '2일째 첫 인사 = 어제 memo.tomorrow 그대로');
  ok(g[1] && g[1].dialog && g[1].expr === 'idle', "메모 인사는 문어 대화창 행 (초상 평소 얼굴 'idle' — 11-15 주인 C6 b, 예전 calm)");
  await page.evaluate(function () { var r = document.querySelector('#log .lrow.memo'); if (r) r.scrollIntoView({ block: 'center' }); });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SHOTS, 'phone-day2-greeting.png') });

  await goTrip();
  var d2 = await page.evaluate(function (d) {
    var t = APP.state.trips[APP.state.trips.length - 1], sec = document.querySelector('#log .lday[data-day="' + d + '"]');
    var peek = [].filter.call(sec.querySelectorAll('.lrow'), function (r) { return r.querySelector('.ltool').textContent === '기웃'; })[0];
    var rows = sec.querySelectorAll('.lrow'), last = rows[rows.length - 1];
    if (peek) peek.scrollIntoView({ block: 'center' });
    return { date: t.date, stops: t.receipt.stops.map(function (x) { return x.nodeId; }), aside: (t.events.filter(function (e) { return e.type === 'peek'; })[0] || {}).aside, recall: t.recall, weather: t.weather,
      peekSubs: peek ? [].map.call(peek.querySelectorAll('.sub'), function (x) { return x.textContent; }) : [], summary: t.summary, lastLabel: last.querySelector('.ltool').textContent, lastText: last.querySelector('.ltext').textContent,
      greetStill: !!sec.querySelector('.lrow.memo'), notesHat: APP.state.notes.hat };
  }, DAY2);
  console.log('   day2:', JSON.stringify({ stops: d2.stops, aside: d2.aside, subs: d2.peekSubs, summary: d2.lastText }));
  must(d2.date === DAY2 && d2.stops[0] === 'hat', '2일째 같은 힌트 → 다시 모자');
  ok(d2.stops.length >= 3, '재방문: 한 단계 더 깊게 (정류장 ' + d2.stops.length + ' ≥ 3)');
  ok(d2.aside === '모자? 그거 1일 전에 봤잖아. 이번엔 안쪽까지 가 볼게' && d2.peekSubs.indexOf(d2.aside) >= 0, '첫 기웃 행: "' + d2.aside + '"');
  ok(d2.peekSubs.indexOf("지난번 메모: '" + d1.memo.notes.hat + "'") >= 0, "기웃 행: 지난번 메모: '" + d1.memo.notes.hat + "'");
  ok(d2.peekSubs.indexOf('지난번에도 비가 왔어') >= 0 || d2.peekSubs.some(function (x) { return /^지난번엔 /.test(x); }), '기웃 행: 그때 날씨 한 줄');
  ok(d2.lastLabel === '요약' && d2.lastText === summaryOf({ summary: d2.summary }), '2일째 귀가 요약: ' + d2.lastText);
  ok(d2.notesHat && d2.notesHat.date === DAY2, 'state.notes.hat 최신 것으로 갱신');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOTS, 'phone-day2-revisit.png') });
  await page.evaluate(function () { var l = document.getElementById('log'); l.scrollTop = l.scrollHeight; });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SHOTS, 'phone-day2-summary.png') });
  /* 다시 그려도 같은 말 (recall 은 계획 때 고정) */
  await page.reload();
  await page.waitForSelector('#btn-go:not(.away)');
  var again = await page.evaluate(function (d) {
    var sec = document.querySelector('#log .lday[data-day="' + d + '"]');
    var peek = [].filter.call(sec.querySelectorAll('.lrow'), function (r) { return r.querySelector('.ltool').textContent === '기웃'; })[0];
    return { subs: peek ? [].map.call(peek.querySelectorAll('.sub'), function (x) { return x.textContent; }) : [], memoRow: !!sec.querySelector('.lrow.memo'), summaries: sec.querySelectorAll('.lrow.summary').length };
  }, DAY2);
  ok(again.subs.indexOf("지난번 메모: '" + d1.memo.notes.hat + "'") >= 0 && !again.memoRow && again.summaries === 1, '새로고침 뒤: 지난번 메모 그대로 · 오늘 산책이 있으니 메모 인사 없음 · 요약 1행');
  reportErrors(s.bag, 'H');
  await s.ctx.close();
}

/* I. 출발·귀가 의식 (DESIGN §15.3): 외출 초대 → 나가 있는 동안 바깥 → 귀가 의식 → 다락 → 포스터 걸림.
   건너뛰기 = 의식을 감아 다락으로. 나가 있는 중 새로고침 → 바깥을 한 번도 안 보이고 다락에서 즉시 귀가 */
/* 초기 스크립트 (문서가 시작될 때, 페이지 스크립트보다 먼저 돈다) 에서는 localStorage 를 건드리지 않는다. 11-10 까지는 여기서 localStorage.length 를 읽어 두었다
   (__lsLen0 — I-4 가 흔들려서 들여다보려던 것, 11-04). 그런데 크로미움에서는 바로 그 읽기가 그 문서의 저장소를 흔들었다: 문서가 빈 저장소로 시작하거나
   그 문서가 쓴 값이 브라우저 쪽으로 넘어가지 않아서, 새로고침하면 지정 계절이 사라졌다 (11-10 에 따로 재 봄: 읽으면 새 문맥 60번 중 17번, 안 읽으면 40번 중 0번).
   게임은 그렇게 일찍 저장소를 읽지 않는다 — 시험이 만든 경합이었다 */
var PLACE_PROBE = "window.__placeLog = []; (function poll() { try { if (window.APP && APP.scene && APP.scene.place) { var p = APP.scene.place(), L = window.__placeLog; if (L[L.length - 1] !== p) L.push(p); } } catch (e) {} setTimeout(poll, 16); })();";
/* 크로미움은 localStorage 쓰기를 브라우저 프로세스로 늦게 넘긴다. 넘어가기 전에 새로고침하면 새 문서가 예전 스냅숏을 읽는다 (CI 11-07: ls0 1, 지정 전 값).
   같은 file:// 저장소를 보는 둘째 쪽(앱을 안 띄우는 JSON 파일)에서 값이 보일 때까지 기다린다. 끝내 안 보이면 저장이 정말 안 된 것 → false.
   (11-10: 그 CI 실패의 원인은 PLACE_PROBE 의 저장소 읽기였다 — 위. 이 기다림은 둘째 쪽에서도 값이 보이는지 확인하는 것으로 남긴다) */
async function waitCommitted(ctx, key, test, ms) {
  var probe = await ctx.newPage(), until = Date.now() + (ms || 5000), seen = false;
  try {
    await probe.goto('file://' + path.join(ROOT, 'assets/manifest.json'));
    while (!seen && Date.now() < until) {
      seen = await probe.evaluate(function (a) { try { return localStorage.getItem(a); } catch (e) { return null; } }, key).then(test);
      if (!seen) await probe.waitForTimeout(100);
    }
  } finally { await probe.close(); }
  return seen;
}
function hasLabel(page, label) { return page.evaluate(function (lb) { return [].some.call(document.querySelectorAll('#log .lrow .ltool'), function (e) { return e.textContent === lb; }); }, label); }
async function scenarioCeremony(browser) {
  console.log('\n== I. 출발·귀가 의식 · 바깥 장면 (§15.3)');
  var s = await newPage(browser, 'ok', [{ content: "window.__ppolTest = { forceKind: 'out' };" }, { content: PLACE_PROBE }]);
  var page = s.page;
  await page.goto(INDEX + '?slow=0.5&dev=1');   /* --speed 0.5: 공개 간격·의식 모두 절반 · 데모 패널(계절 칩, I-4) */
  await page.waitForSelector('#name-dialog[open]');
  await page.fill('#name-in', await pickName(page));
  await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  var mode = await page.evaluate(function () {
    window.__ink = []; window.__bub = [];
    if (window.UIART) { var ob = UIART.onBubble; UIART.onBubble = function (text, kind) { if (text) window.__bub.push({ text: text, kind: kind, skin: UIART.bubbleSkin(text, kind), place: APP.scene.place(), state: APP.oct.state, peekRows: [].filter.call(document.querySelectorAll('#log .lrow .ltool'), function (e) { return e.textContent === '기웃'; }).length, ov: getComputedStyle(document.getElementById('oct')).visibility }); return ob.apply(this, arguments); }; }
    if (window.UIART) { var f = UIART.fx; UIART.fx = function (n) { if (n === 'ink') window.__ink.push({ place: APP.scene.place(), m: APP.scene.motion ? APP.scene.motion() : null }); return f.apply(this, arguments); }; }
    /* '출발' 행이 공개되는 바로 그 순간의 장면 상태를 페이지 안에서 적어 둔다. 밖에서 행을 본 뒤 다시 물으면 그사이(다음 이벤트까지 0.55~1.2 s, --speed 0.5)에
       첫 바깥 기웃이 시작돼 있을 수 있다 — 느린 러너(소프트웨어 렌더 · 한 화면 배치로 커진 장면)에선 늘 그랬다 (CI 11-10: cer 'peek'). 재현: taskset -c 0 */
    window.__dep = null;
    new MutationObserver(function () {
      if (window.__dep || ![].some.call(document.querySelectorAll('#log .lrow .ltool'), function (e) { return e.textContent === '출발'; })) return;
      window.__dep = { place: APP.scene.place(), cer: APP.scene.ceremony(), oct: document.getElementById('oct').className, busy: document.getElementById('btn-go').classList.contains('away'), state: APP.oct.state };
    }).observe(document.getElementById('log'), { childList: true, subtree: true, characterData: true });
    return APP.sceneMode;
  });
  ok(await page.evaluate(function () { return APP.scene.place() === 'attic'; }), '처음엔 다락 (' + mode + ')');
  await page.evaluate(function (h) { window.__ppolTest = Object.assign(window.__ppolTest || {}, { hint: h }); }, '모자의 역사');   /* 힌트 칸은 없앴다 (11-10) — 두뇌의 옛 길은 테스트 훅으로만 */
  await page.click('#btn-go');
  if (mode === '3d') {
    await page.waitForFunction(function () { return APP.scene.ceremony() === 'depart'; }, null, { timeout: 10000 });
    ok(!(await hasLabel(page, '출발')), '출발 의식 동안엔 아직 공개 전 (출발 행 없음)');
  }
  await page.waitForFunction(function () { return APP.oct.state === 'away' && APP.scene.place() === 'exterior'; }, null, { timeout: 20000 });
  await page.waitForFunction(function () { return !!window.__dep; }, null, { timeout: 10000 });
  var away = await page.evaluate(function () { var d = window.__dep; return { place: d.place, cer: d.cer, oct: d.oct, busy: d.busy, state: d.state, now: { place: APP.scene.place(), cer: APP.scene.ceremony(), busy: document.getElementById('btn-go').classList.contains('away') }, ink: window.__ink, log: window.__placeLog.slice() }; });
  console.log('   away:', JSON.stringify({ place: away.place, cer: away.cer, oct: away.oct.trim(), now: away.now, ink: away.ink.map(function (x) { return x.place + (x.m ? '/vis=' + x.m.octVisible + '/door=' + x.m.door : ''); }), log: away.log }));
  /* 출발 행이 공개된 순간: 출발 의식은 끝났고(cer '') 바깥 · 나가 있는 중. 그 뒤로도(지금) 바깥 그대로 — 그사이 시작된 바깥 기웃('peek')은 공개의 일부다 */
  ok(away.place === 'exterior' && away.cer === '' && away.busy && away.state === 'away' && /st-away/.test(away.oct) && away.now.place === 'exterior' && away.now.busy && (away.now.cer === '' || away.now.cer === 'peek'), '나가 있는 동안 바깥 장면 유지 (의식 끝, 공개 중)');
  if (mode === '3d') ok(away.ink.length === 1 && away.ink[0].place === 'exterior' && away.ink[0].m.octVisible, '먹물은 한 번, 문어가 현관문을 나설 때 (바깥 · 문어 보임)');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOTS, 'phone-away-exterior.png') });
  /* 바깥 기웃: 자세를 잡는 순간 말풍선 + 그 기웃 행 (3D) */
  if (mode === '3d') {
    await page.waitForFunction(function () { return window.__bub.some(function (b) { return b.state === 'away'; }); }, null, { timeout: 30000 });
    await page.screenshot({ path: path.join(ROOT, 'tests/evidence/peek-bubble.png') });
    await page.screenshot({ path: path.join(SHOTS, 'phone-peek-bubble.png') });
  }
  /* 건너뛰지 않고 끝까지: 귀가 의식 → 다락 → 보드 → 포스터 */
  if (mode === '3d') await page.waitForFunction(function () { return APP.scene.ceremony() === 'return'; }, null, { timeout: 60000 });
  await page.waitForFunction(function () { return APP.scene.place() === 'attic' && APP.oct.state !== 'away'; }, null, { timeout: 60000 });
  await waitIdle(page);
  await page.waitForTimeout(400);
  var back = await page.evaluate(function () { var t = APP.state.trips[0]; return { place: APP.scene.place(), status: t.status, kind: t.kind, poster: !!t.poster, oct: APP.state.octopus.state, log: window.__placeLog.slice() }; });
  console.log('   back:', JSON.stringify(back));
  ok(back.status === 'done' && back.kind === 'out' && back.place === 'attic', '귀가 → 다락, 여행 done');
  ok(back.log.join('>') === 'attic>exterior>attic', '장소 순서 다락 → 바깥 → 다락 (' + back.log.join('>') + ')');
  ok(back.poster && (await wallCount(page)) === 1, '포스터가 벽에 걸림');
  ok(back.oct === 'sleep', '마무리 뒤 잠듦');
  var bub = await page.evaluate(function () { return { all: window.__bub, peeks: APP.state.trips[0].events.filter(function (e) { return e.type === 'peek'; }).map(function (e) { return (e.target && e.target.id) + ':' + e.status + (e.first ? ':first' : ''); }) }; });
  var awayB = bub.all.filter(function (b) { return b.state === 'away'; });
  console.log('   peeks:', JSON.stringify(bub.peeks), ' bubbles(away):', JSON.stringify(awayB.map(function (b) { return b.place + '|' + b.kind + '|' + b.text + '|rows=' + b.peekRows + '|' + b.ov; })));
  if (mode === '3d') {
    ok(awayB.length === bub.peeks.length && awayB.every(function (b) { return b.place === 'exterior' && ['shout', 'think', 'whisper', 'say'].indexOf(b.kind) >= 0; }), '기웃마다 바깥에서 말풍선 (shout/think/whisper/say) — ' + awayB.length + '/' + bub.peeks.length);
    ok(awayB.every(function (b, i) { return b.peekRows === i + 1; }), '기웃 행은 말풍선과 같은 순간에 (n번째 말풍선 때 기웃 행 n개)');
    ok(awayB.every(function (b) { return b.ov === 'visible'; }), '나가 있는 동안에도 말풍선 오버레이가 보임 (.st-away 들어 올림)');
    ok(awayB.every(function (b) { return b.skin === (b.kind === 'shout' ? 'say' : b.kind); }), 'UI 아트 말풍선 모양 = 상태별 종류 (외침은 가시 없이 보통 풍선, 11-07)');
  }
  ok(!bub.all.some(function (b) { return b.place === 'attic' && /찾았다/.test(b.text); }), "다락에선 '찾았다' 말풍선 없음");
  await page.screenshot({ path: path.join(SHOTS, 'phone-returned-attic.png') });

  console.log('\n== I-2. 출발 의식 중 건너뛰기 → 다락');
  await page.evaluate(function () { window.__placeLog = [APP.scene.place()]; });
  await page.evaluate(function (h) { window.__ppolTest = Object.assign(window.__ppolTest || {}, { hint: h }); }, '');   /* 힌트 칸은 없앴다 (11-10) — 두뇌의 옛 길은 테스트 훅으로만 */
  await page.click('#btn-go');
  if (mode === '3d') await page.waitForFunction(function () { return APP.scene.ceremony() === 'depart'; }, null, { timeout: 10000 });
  await skipAway(page);
  await waitIdle(page);
  var sk = await page.evaluate(function () { var t = APP.state.trips[APP.state.trips.length - 1]; return { place: APP.scene.place(), cer: APP.scene.ceremony(), status: t.status, kind: t.kind, oct: APP.state.octopus.state, posters: APP.state.room.posterOrder.length }; });
  console.log('   skip:', JSON.stringify(sk));
  ok(sk.place === 'attic' && sk.cer === '' && sk.status === 'done', '건너뛰기: 의식을 감고 다락에서 끝남');
  ok((await wallCount(page)) === sk.posters, '건너뛰기 뒤 벽 포스터 = 저장된 포스터 수 (' + sk.posters + ')');

  console.log('\n== I-3. 나가 있는 중 새로고침 → 다락에서 즉시 귀가 (바깥 안 보임)');
  await page.click('#btn-go');
  await page.waitForFunction(function () { return APP.oct.state === 'away' && APP.scene.place() === 'exterior'; }, null, { timeout: 20000 });
  ok(await page.evaluate(function () { return APP.state.trips.some(function (t) { return t.status === 'running'; }); }), '바깥에 나가 있는 동안 running 여행 저장됨');
  await page.reload();
  await page.waitForSelector('#btn-go:not(.away)');
  await page.waitForFunction(function () { return APP.state.trips.every(function (t) { return t.status === 'done'; }); }, null, { timeout: 15000 });
  await page.waitForTimeout(1500);
  var rl = await page.evaluate(function () { return { log: window.__placeLog.slice(), place: APP.scene.place(), text: document.getElementById('log').textContent, oct: document.getElementById('oct').className, busy: document.getElementById('btn-go').classList.contains('away'), n: APP.state.trips.length }; });
  console.log('   reload:', JSON.stringify({ log: rl.log, place: rl.place, oct: rl.oct.trim(), trips: rl.n }));
  ok(rl.n === 3, '새로고침 뒤 여행 3건 그대로 (미러 복구 포함)');
  ok(rl.log.indexOf('exterior') < 0 && rl.place === 'attic', '새로고침 뒤 바깥은 한 번도 안 보임 (' + rl.log.join('>') + ')');
  ok(rl.text.indexOf('네가 없는 동안 다녀왔어') >= 0 && /st-(sleep|idle)/.test(rl.oct) && !rl.busy, "'네가 없는 동안 다녀왔어' · 문어 유효 · 버튼 활성");

  console.log('\n== I-4. 계절: 데모 패널 한 줄 · 지정 (룩 설정에 저장)');
  var mo = new Date().getMonth() + 1, KO = mo >= 3 && mo <= 5 ? '봄' : mo >= 6 && mo <= 8 ? '여름' : mo >= 9 && mo <= 11 ? '가을' : '겨울';
  async function seasonLine() { return page.textContent('#dv-season-line'); }   /* 예전 방 보기 한 줄 → 데모 패널 (개발용) */
  var l1 = await seasonLine();
  ok(l1 === '계절: ' + KO + ' (실제 날짜)', '데모 패널: "' + l1 + '"');
  await page.click('#demo summary');
  ok((await page.$$('#dv-season .fchip')).length === 5 && (await page.textContent('#dv-season .fchip.on')) === '자동', '데모 패널 계절 칩 5 (자동 켜짐)');
  var other = KO === '겨울' ? ['summer', '여름'] : ['winter', '겨울'];
  await page.click('#dv-season .fchip[data-season="' + other[0] + '"]');
  var ov = await page.evaluate(function () { return { season: APP.scene.season(), mode: APP.scene.seasonMode(), saved: JSON.parse(localStorage.getItem('ppolppol_look') || '{}').season }; });
  ok(ov.season === other[0] && ov.mode === other[0] && ov.saved === other[0], '지정 → scene.setSeason · ppolppol_look.season 저장 (' + JSON.stringify(ov) + ')');
  ok((await seasonLine()) === '계절: ' + other[1] + ' (지정)', '데모 패널: 계절: ' + other[1] + ' (지정)');
  var committed = await waitCommitted(s.ctx, 'ppolppol_look', function (v) { try { return JSON.parse(v || '{}').season === other[0]; } catch (e) { return false; } });
  await page.reload();
  await page.waitForSelector('#btn-go:not(.away)');
  var ov2 = await page.evaluate(function () { var on = document.querySelector('#dv-season .fchip.on'); return { season: APP.scene.season(), on: on ? on.dataset.season : null }; });
  /* 룩 설정(ppolppol_look)은 기록과 달리 탭 미러가 없다 → 저장소만 믿고 새로고침을 넘는다. 11-10 까지는 '크로미움 저장소 경합' 이 보이면 이 검사를 건너뛰었다 (#41).
     그 경합은 이 시험의 초기 스크립트가 localStorage 를 읽어서 생긴 것이었고 (위 PLACE_PROBE), 이제 읽지 않으니 늘 검사한다. 둘째 쪽이 5초 안에 값을 못 본 것도 실패다 */
  ok(committed && ov2.season === other[0] && ov2.on === other[0], '새로고침 뒤에도 지정 계절 유지 (' + JSON.stringify(ov2) + (committed ? '' : ' · 둘째 쪽이 5초 안에 못 봄') + ')');
  if (!(await page.evaluate(function () { return document.getElementById('demo').open; }))) await page.click('#demo summary');
  await page.click('#dv-season .fchip[data-season="auto"]');
  var ov3 = await page.evaluate(function () { return { mode: APP.scene.seasonMode(), saved: JSON.parse(localStorage.getItem('ppolppol_look') || '{}').season }; });
  ok(ov3.mode === 'auto' && ov3.saved === undefined && (await seasonLine()) === '계절: ' + KO + ' (실제 날짜)', '자동으로 되돌림 → 실제 날짜 (' + JSON.stringify(ov3) + ')');
  reportErrors(s.bag, 'I');
  await s.ctx.close();
}

/* I-5. 입장 레이어(js/intro.js, ?intro=1 강제 — 자동화 브라우저는 기본 생략)가 켜진 채로: 하늘 → 타이틀 탭 → 이름 → 외출 의식 → 바깥 기웃 → 건너뛰기 → 다락.
   나가 있는 중 새로고침하면 입장 레이어가 다시 뜨는 동안에도 다락에서 즉시 귀가 (바깥 안 보임) */
async function scenarioCeremonyIntro(browser) {
  console.log('\n== I-5. 입장 레이어 켠 채 의식 (?intro=1)');
  var s = await newPage(browser, 'ok', [{ content: "window.__ppolTest = { forceKind: 'out' };" }, { content: PLACE_PROBE }]);
  var page = s.page;
  await page.goto(INDEX + '?intro=1&slow=0.5');
  var on = await page.waitForSelector('#intro', { timeout: 10000 }).then(function () { return true; }, function () { return false; });
  ok(on && await page.evaluate(function () { return INTRO.phase !== 'off' && APP.scene.place() === 'attic'; }), '입장 레이어 시작 (다락)');
  if (on) { await page.waitForTimeout(600); await page.click('#intro', { force: true }); }
  await page.waitForFunction(function () { return !window.INTRO || INTRO.phase === 'done' || INTRO.phase === 'off'; }, null, { timeout: 15000 });
  await page.waitForSelector('#name-dialog[open]', { timeout: 10000 });
  await page.fill('#name-in', await pickName(page));
  await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  var mode = await page.evaluate(function () { window.__bub = []; if (window.UIART) { var ob = UIART.onBubble; UIART.onBubble = function (t, k) { if (t) window.__bub.push({ t: t, k: k, place: APP.scene.place(), state: APP.oct.state }); return ob.apply(this, arguments); }; } return APP.sceneMode; });
  await page.evaluate(function (h) { window.__ppolTest = Object.assign(window.__ppolTest || {}, { hint: h }); }, '모자의 역사');   /* 힌트 칸은 없앴다 (11-10) — 두뇌의 옛 길은 테스트 훅으로만 */
  await waitIdle(page);   /* 11-14 (게이트): 이름 창이 막 닫힌 뒤 SHEET_SETTLE 안의 누름은 큰 버튼이 받지 않는다 (미용실 갈래 E1 = P1 — 두 번 톡의 둘째) → APP.goResting 이 풀릴 때까지 */
  await page.click('#btn-go');
  await page.waitForFunction(function () { return APP.oct.state === 'away' && APP.scene.place() === 'exterior'; }, null, { timeout: 20000 });
  if (mode === '3d') await page.waitForFunction(function () { return window.__bub.some(function (b) { return b.state === 'away' && b.place === 'exterior'; }); }, null, { timeout: 30000 });
  ok(true, '입장 뒤 출발 의식 → 바깥' + (mode === '3d' ? ' → 바깥 기웃 말풍선' : ''));
  await skipAway(page);
  await waitIdle(page);
  var r = await page.evaluate(function () { return { place: APP.scene.place(), cer: APP.scene.ceremony(), st: APP.state.trips[0].status, oct: APP.state.octopus.state }; });
  ok(r.place === 'attic' && r.cer === '' && r.st === 'done' && r.oct === 'sleep' && (await wallCount(page)) === 1, '건너뛰기 → 다락 · 포스터 1 · 잠 (' + JSON.stringify(r) + ')');
  await page.click('#btn-go');
  await page.waitForFunction(function () { return APP.oct.state === 'away' && APP.scene.place() === 'exterior'; }, null, { timeout: 20000 });
  await page.reload();
  await page.waitForFunction(function () { return window.APP && APP.state.trips.length === 2 && APP.state.trips.every(function (t) { return t.status === 'done'; }); }, null, { timeout: 15000 });
  var mid = await page.evaluate(function () { return { intro: window.INTRO ? INTRO.phase : 'none', log: window.__placeLog.slice() }; });
  if (await page.$('#intro')) await page.click('#intro', { force: true });
  await page.waitForSelector('#btn-go:not(.away)', { timeout: 15000 });
  await page.waitForTimeout(800);
  var rl = await page.evaluate(function () { return { log: window.__placeLog.slice(), place: APP.scene.place(), text: document.getElementById('log').textContent }; });
  console.log('   reload(intro):', JSON.stringify({ introAtResume: mid.intro, log: rl.log }));
  ok(rl.log.indexOf('exterior') < 0 && rl.place === 'attic' && rl.text.indexOf('네가 없는 동안 다녀왔어') >= 0, '입장 레이어 중 새로고침 복구: 다락에서 즉시 귀가, 바깥 안 보임');
  reportErrors(s.bag, 'I-5');
  await s.ctx.close();
}

/* G. 2D 폴백 (?scene=2d): 같은 API 로 초대 한 번 — 레이어 DOM · 벽 · 문어 클래스 */
async function scenario2D(browser) {
  console.log('\n== G. 2D 폴백 (?scene=2d)');
  var s = await newPage(browser, 'ok');
  var page = s.page;
  await page.goto(INDEX + '?scene=2d');
  await page.waitForSelector('#name-dialog[open]');
  await page.fill('#name-in', await pickName(page));
  await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  ok(await page.evaluate(function () { return APP.sceneMode === '2d' && document.getElementById('scene').classList.contains('mode-2d') && !document.getElementById('scene').classList.contains('mode-3d'); }), '2D 모드로 내려감');
  ok(await page.$('#layers .layer[data-key="bg.room"]'), '2D 배경 레이어 있음');
  /* 등불 0칸에도 등불 속 작은 불씨 (결정 14 — 3D 와 같은 뜻): 정수 좌표 · crispEdges · Apollo 호박 램프만 */
  var ember0 = await page.evaluate(function () {
    var L = document.querySelector('#layers .layer[data-key="ember"]'), sv = L && L.querySelector('svg'); if (!sv) return null;
    var rs = Array.prototype.slice.call(sv.querySelectorAll('rect')), fills = {};
    rs.forEach(function (r) { var f = r.getAttribute('fill') || (r.parentNode.getAttribute && r.parentNode.getAttribute('fill')); if (f) fills[f.toLowerCase()] = 1; });
    return { n: rs.length, ints: rs.every(function (r) { return ['x', 'y', 'width', 'height'].every(function (a) { return /^\d+$/.test(r.getAttribute(a) || ''); }); }), crisp: sv.getAttribute('shape-rendering'), fills: Object.keys(fills), title: document.getElementById('room-title'), day: !!document.getElementById('day-n') };
  });
  console.log('   ember0:', JSON.stringify(ember0));
  ok(ember0 && ember0.n >= 3 && ember0.ints && ember0.crisp === 'crispEdges' && ember0.fills.every(function (f) { return ['#be772b', '#de9e41', '#e8c170'].indexOf(f) >= 0; }), '2D 등불 0칸: 등불 속 불씨 레이어 (정수 좌표 · crispEdges · Apollo 호박)');
  ok(ember0 && ember0.title === null && ember0.day === true, "11-21: 상태 줄에 방 제목 칸 없음 · 날 수 칸 (#day-n) 있음 (" + JSON.stringify(ember0 && [ember0.title, ember0.day]) + ')');
  ok(await page.evaluate(function () { function vis(id) { var e = document.getElementById(id), r = e && e.getBoundingClientRect(); return !!r && r.width >= 44 && r.height >= 44; } return vis('btn-settings') && vis('btn-door') && !document.getElementById('btn-sound'); }), '2D 폴백에도 ⚙ 설정 · 놀이방 문 (누르는 곳 44px) · 장면 위 소리 단추 없음 (설정 안으로, 11-08)');
  await page.evaluate(function (h) { window.__ppolTest = Object.assign(window.__ppolTest || {}, { hint: h }); }, '모자의 역사');   /* 힌트 칸은 없앴다 (11-10) — 두뇌의 옛 길은 테스트 훅으로만 */
  await waitIdle(page);   /* 11-14 (게이트): 이름 창이 막 닫힌 뒤 SHEET_SETTLE 안의 누름은 큰 버튼이 받지 않는다 (미용실 갈래 E1 = P1) → APP.goResting 이 풀릴 때까지 */
  await page.click('#btn-go');
  await skipAway(page);
  await page.waitForSelector('#btn-go:not(.away)', { timeout: 30000 });
  ok((await page.evaluate(function () { return APP.state.room.lantern; })) === 1, '2D 폴백에서도 등불 1');
  ok(!(await page.$('#layers .layer[data-key="ember"]')), '2D 등불 1칸: 불씨 레이어 없음 (등불이 켜졌다)');
  ok((await wallCount(page)) === 1 && !!(await page.$('#wall-posts .wall-mini')), '2D 벽 썸네일 1개 (DOM)');
  ok(await hasItem(page, 'moss'), '2D 이끼 화분 레이어');
  ok(await page.waitForFunction(function () { return /st-(sleep|idle)/.test(document.getElementById('oct').className); }, null, { timeout: 12000 }).then(function () { return true; }, function () { return false; }), '2D 문어 상태 클래스 (데려온 귀가 뒤 문에서 담요로 걸어간 다음 — 11-08)');
  await page.waitForTimeout(200);
  var dlg2 = await page.evaluate(function () {
    var cv = document.querySelector('#log .lrow.dialog canvas.lport-cv'); if (!cv) return { cv: false };
    var d = cv.getContext('2d').getImageData(0, 0, 64, 64).data, n = 0; for (var i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return { cv: true, drawn: n, expr: cv.dataset.expr, ex: document.getElementById('oct').className.match(/ex-[a-z]+/) + '', svg: typeof APP.scene.portraitSVG === 'function' && APP.scene.portraitSVG('happy').indexOf('<svg') === 0 };
  });
  console.log('   dialog2d:', JSON.stringify(dlg2));
  ok(dlg2.cv && dlg2.drawn > 64 * 64 * 0.5 && dlg2.svg, '2D 폴백: 대화창 행 + SVG 얼굴 초상 캔버스 그려짐');
  /* 설정 › 내 모습 (2D): 안내 한 줄 · 미리보기 캔버스 없음 · '모습 바꾸기' → 옷장은 그림 없는 글자 타일 + 안내 한 줄, 전신 칸 없음 · 타일을 누르면 저장은 된다 (2D setPlayer 는 모습만 기억) */
  await page.click('#btn-settings'); await page.waitForSelector('#settings-sheet[open]');
  var p2s = await page.evaluate(function () { return { note: !!document.getElementById('set-parts-note'), port: !!document.getElementById('set-pl-port'), sum: (document.getElementById('set-look-sum') || {}).textContent }; });
  await page.click('#set-look-open'); await page.waitForSelector('#look-sheet[open]');
  await page.click('#look-items .look-tile[data-part="hair"][data-id="twin"]');
  var p2d = await page.evaluate(function () {
    var p = APP.scene.player && APP.scene.player(), d = document.getElementById('look-sheet'), it = document.getElementById('look-items'), on = it.querySelector('[data-part="hair"][aria-pressed="true"]'), tiles = it.querySelectorAll('.look-tile');
    return { tabs: d.querySelectorAll('[role=tab]').length, tiles: tiles.length, names: [].every.call(tiles, function (b) { return !!(b.querySelector('.look-name') || {}).textContent; }), canvases: d.querySelectorAll('canvas').length,
      note: (document.getElementById('look-note') || {}).textContent, noShot: document.getElementById('look-body').classList.contains('no-shot'), stage: !!document.getElementById('look-stage-cv') || !!document.getElementById('look-turn'), on: on ? on.dataset.id : null,
      over: d.scrollWidth - d.clientWidth, vover: d.scrollHeight - d.clientHeight, doc: document.documentElement.scrollWidth - window.innerWidth,
      saved: APP.state.settings.player.hair, stored: JSON.parse(localStorage.getItem('ppolppol_v2')).settings.player.hair, look: p ? p.look.hair : null };
  });
  ok(p2s.note && !p2s.port && p2s.sum === '부스스 · 문어 티', '2D 내 모습 (설정): 안내 한 줄 · 미리보기 캔버스 없음 · 요약 줄 ' + JSON.stringify(p2s));
  ok(p2d.tabs === 6 && p2d.tiles === 24 && p2d.names && p2d.canvases === 0 && /미리보기가 없어/.test(p2d.note || '') && p2d.noShot && !p2d.stage && p2d.over <= 0 && p2d.vover <= 0 && p2d.doc <= 0,
    '2D 옷장: 갈래 탭 6 · 그림 없는 글자 타일 24 (머리 13 + 앞머리 5 + 11-28 미용실 색의 잠긴 칸 6) + 안내 한 줄 · 전신 칸 없음 · 넘침 없음 ' + JSON.stringify(p2d));
  ok(p2d.on === 'twin' && p2d.saved === 'twin' && p2d.stored === 'twin' && p2d.look === 'twin', '2D 옷장: 타일을 누르면 켜지고 저장 (2D 장면도 look 기억) ' + JSON.stringify([p2d.on, p2d.saved, p2d.stored, p2d.look]));
  await page.screenshot({ path: path.join(SHOTS, 'phone-2d-look.png') });
  await page.click('#look-close'); await page.waitForSelector('#look-sheet[open]', { state: 'hidden' });
  await page.waitForFunction(function (t) { return document.getElementById('set-look-sum').textContent === t; }, '양갈래 · 문어 티', { timeout: 3000 }).catch(function () {});   /* close 이벤트는 닫힌 뒤 한 박자 늦게 온다 — 요약 줄은 그때 바뀐다 */
  var p2c = await page.evaluate(function () { return { sum: document.getElementById('set-look-sum').textContent, under: document.getElementById('settings-sheet').open, dlg: document.querySelectorAll('dialog[open]').length, focus: document.activeElement && document.activeElement.id }; });
  ok(p2c.sum === '양갈래 · 문어 티' && !p2c.under && p2c.dlg === 0 && p2c.focus === 'btn-settings', "2D 옷장: '다 골랐어' → 설정으로 돌아가지 않고 장면으로 (열린 판 0 · 12-01 P0-7) · 포커스는 설정 단추 · 요약 줄이 새 모습 " + JSON.stringify(p2c));
  await page.screenshot({ path: path.join(SHOTS, 'phone-2d-fallback.png') });
  ok(s.bag.length === 0, '2D 폴백 콘솔/페이지 에러 없음' + (s.bag.length ? ' → ' + s.bag.join(' | ') : ''));
  await s.ctx.close();
}
/* W. 낮잠 (DESIGN §5.9): 산책 뒤 담요에서 잠들고 → 바로 새로고침해도 자고 있음 → 마지막 산책이 20분 넘게 지났거나 날짜가 바뀌면 스스로 깨어 있다.
   같은 페이지에서도 낮잠이 끝나면 깬다 (꿈 라벨 틱) — 작은 혼잣말 '…응?' 은 말풍선만, 로그엔 없음. 자는 동안 창문을 누르면 '쿨쿨…' (예전 '…zZ').
   인사 초상: 처음 인사 · 깨어 있는 날 인사 = 웃는 얼굴(happy), 자는 중 = 자는 얼굴(sleep). 2D 장면(?scene=2d)이라 창문 레이어를 바로 누른다 */
async function scenarioWake(browser) {
  console.log('\n== W. 낮잠에서 스스로 깸 · 인사 초상 (§5.9)');
  var BUB = "window.__bubs = []; (function w() { if (window.UIART && !UIART.__w) { UIART.__w = 1; var o = UIART.onBubble; UIART.onBubble = function (t, k) { if (t) window.__bubs.push(t); return o.apply(this, arguments); }; } else setTimeout(w, 5); })();";
  var s = await newPage(browser, 'ok', [{ content: "window.__ppolTest = window.__ppolTest || { forceKind: 'out' };" }, { content: BUB }]);
  var page = s.page;
  await page.goto(INDEX + '?scene=2d');
  await page.waitForSelector('#name-dialog[open]');
  await page.fill('#name-in', '낮잠문어');
  await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  function greet() { return page.evaluate(function () { var r = document.querySelector('#log .lday:last-child .lrow'); return { label: r && r.querySelector('.ltool').textContent, text: r && r.querySelector('.ltext').textContent, expr: r && r.dataset.expr, oct: document.getElementById('oct').className, st: APP.state.octopus.state }; }); }
  var g0 = await greet();
  ok(g0.label === '인사' && g0.expr === 'idle' && /^안녕, 나는 /.test(g0.text), '처음 인사는 문어의 자기소개 · 평소 얼굴 (11-15 주인 C6 b, 예전 웃는 얼굴) (' + g0.expr + ' · ' + g0.text + ')');
  async function walk() {
    await waitIdle(page);   /* 11-14 (게이트): 이름 창이 막 닫힌 뒤 SHEET_SETTLE 안의 누름은 큰 버튼이 받지 않는다 (미용실 갈래 E1 = P1 — 두 번 톡의 둘째) → 받는 때까지 기다렸다가 누른다 */
    await page.click('#btn-go');
    await page.waitForFunction(function () { var g = document.getElementById('btn-go'); if (g && g.classList.contains('can-skip')) { g.click(); return true; } return g && !g.classList.contains('away'); }, null, { timeout: 30000, polling: 100 });
    await waitIdle(page);
  }
  await walk();
  await page.waitForTimeout(1000);   /* file:// localStorage 커밋 (A 와 같은 이유) */
  await page.reload(); await waitIdle(page);
  var g1 = await greet();
  ok(/st-sleep/.test(g1.oct) && g1.label === '오늘' && /[은는] 아직 자고 있어/.test(g1.text) && !g1.expr, '산책 직후 새로고침: 자고 있음 · 집 목소리 "…는 아직 자고 있어" (문어 초상 없음: ' + g1.text + ')');
  await page.evaluate(function () { window.__bubs = []; document.querySelector('#layers .layer[data-key="window"]').click(); });
  await page.waitForTimeout(300);
  var wt = await page.evaluate(function () { return { b: window.__bubs.slice(), oct: document.getElementById('oct').className }; });
  ok(wt.b.indexOf('쿨쿨…') >= 0 && /st-sleep/.test(wt.oct), "자는 동안 창문 탭 → '쿨쿨…' (예전 '…zZ'), 깨우지 않음");
  await page.evaluate(function () { var t = APP.state.trips[APP.state.trips.length - 1]; t.endedAt -= 21 * 60000; APP.save(); });
  await page.waitForTimeout(1000);
  await page.reload(); await waitIdle(page);
  var g2 = await greet();
  ok(/st-idle/.test(g2.oct) && g2.st === 'idle', '마지막 산책 21분 전 → 새로고침 → 깨어 있음 (' + g2.oct.trim() + ')');
  ok(g2.label === '오늘' && /[은는] 다락방에 있어/.test(g2.text) && g2.text.indexOf('기다리고') < 0 && !g2.expr, "깬 날 인사: 집 목소리 '…는 다락방에 있어' · '기다리고 있었어' 없음 (" + g2.text + ')');
  await walk();
  var n0 = await page.evaluate(function () { window.__bubs = []; var t = APP.state.trips[APP.state.trips.length - 1]; t.endedAt -= 21 * 60000; return document.querySelectorAll('#log .lrow').length; });
  var woke = await page.waitForFunction(function () { return APP.oct.state === 'idle'; }, null, { timeout: 25000 }).then(function () { return true; }, function () { return false; });
  var lw = await page.evaluate(function () { return { ex: APP.scene.expression(), b: window.__bubs.slice(), n: document.querySelectorAll('#log .lrow').length, log: document.getElementById('log').textContent, saved: JSON.parse(localStorage.getItem('ppolppol_v2')).octopus.state }; });
  ok(woke && lw.saved === 'idle', '같은 페이지: 낮잠이 끝나면 스스로 깸 (저장도 idle)');
  ok(lw.b.indexOf('…응?') >= 0 && lw.n === n0 && lw.log.indexOf('…응?') < 0, "깰 때 혼잣말 '…응?' 은 말풍선만 (로그 행 그대로 " + lw.n + ')');
  ok(lw.ex === 'idle', "깰 때 얼굴은 눈을 뜬 평소 얼굴 idle (11-15 주인 C6 b, 예전 curious · 반쯤 감은 calm·sleepy 아님): " + lw.ex);
  await walk();
  await page.addInitScript({ content: "window.__ppolTest = { forceKind: 'out', today: '" + dayAfter(1) + "' };" });
  await page.waitForTimeout(1000);
  await page.reload(); await waitIdle(page);
  ok(/st-idle/.test((await greet()).oct), '날짜가 바뀌면 산책 직후여도 깨어 있음');
  /* 등불 정직 (§4): 두 탭이 같은 날 첫 차례를 함께 계획하면 둘 다 쪽지 뒷면에 '+1' 을 쓴다 → 다른 탭이 먼저 켜 이 차례가 안 켜졌으면 저장 기록에서도 '+1' 을 지운다 */
  var lose = await page.evaluate(function () {
    var dk = APP.state.octopus.days[0], l0 = APP.state.room.lantern;
    var t = { id: 'trip_race', date: dk, seq: 9, seed: 9, kind: 'home', by: 'demo', hint: { raw: '' }, status: 'running', startedAt: Date.now(), endedAt: null, events: [], receipt: { activity: { id: 'hum' } }, poster: { type: 'note', title: '오늘은 집', line: '…', detail: '', back: '오늘은 집. 등불 +1' }, visitsDelta: {}, affinityDelta: {} };
    APP.state.trips.push(t); APP.commitTrip(t);
    return { back: t.poster.back, lit: t.summary.lantern, same: APP.state.room.lantern === l0 };
  });
  ok(lose.back === '오늘은 집' && lose.lit === 0 && lose.same, "그날 칸이 이미 켜졌으면 쪽지 뒷면에 '등불 +1' 을 남기지 않음 (" + lose.back + ')');
  reportErrors(s.bag, 'W');
  await s.ctx.close();
}

/* 배포 주소처럼 보이는 가짜 호스트 O 로 저장소 파일을 그대로 낸다 (localhost·file:// 가 아니라 app.js DEV 가 기본 꺼짐) */
function routeRepo(page, O) {
  return page.route(O + '/**', function (route) {
    var p = decodeURIComponent(new URL(route.request().url()).pathname), f = path.join(ROOT, p === '/' ? 'index.html' : p);
    if (f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
    var ct = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' }[path.extname(f)] || 'application/octet-stream';
    return route.fulfill({ status: 200, contentType: ct, body: fs.readFileSync(f) });
  });
}
/* V. 데모 조작 패널(#demo, 개발용)은 플레이어 화면에 없다: ?dev=1(이 탭 동안 기억) · localhost/127.0.0.1 · file:// 에서만.
   플레이어 화면은 패널에서 저장한 룩·계절 지정을 따르지 않는다 (저장은 그대로 둔다). 배포 주소처럼 보이게 가짜 호스트로 저장소 파일을 그대로 낸다 */
async function scenarioDevPanel(browser) {
  console.log('\n== V. 데모 조작 패널은 개발 모드에서만');
  var O = 'http://ppolppol.example';
  var s = await newPage(browser, 'ok', [{ content: "if (!localStorage.getItem('__v_look')) { localStorage.setItem('__v_look', '1'); localStorage.setItem('ppolppol_look', JSON.stringify({ season: 'winter', pixelSize: 2 })); }" }]);
  var page = s.page;
  await routeRepo(page, O);
  function look() { return page.evaluate(function () { var d = document.getElementById('demo'); return { shown: !!d && !d.hidden && d.getBoundingClientRect().height > 0, season: APP.scene.seasonMode ? APP.scene.seasonMode() : 'auto', kept: JSON.parse(localStorage.getItem('ppolppol_look') || '{}').season }; }); }
  await page.goto(O + '/index.html'); await page.waitForFunction(function () { return window.APP && APP.scene; });
  var a = await look();
  ok(!a.shown, '배포 주소: 데모 조작 패널 안 보임');
  ok(a.season === 'auto' && a.kept === 'winter', '배포 주소: 저장된 계절 지정을 따르지 않음 (' + a.season + '), 저장은 남김 (' + a.kept + ')');
  await page.goto(O + '/index.html?dev=1'); await page.waitForFunction(function () { return window.APP && APP.scene; });
  var b = await look();
  ok(b.shown && b.season === 'winter', '?dev=1: 패널 보임 · 계절 지정 따름 (' + b.season + ')');
  await page.goto(O + '/index.html'); await page.waitForFunction(function () { return window.APP && APP.scene; });
  ok((await look()).shown, '?dev=1 은 이 탭 동안 기억 (sessionStorage)');
  reportErrors(s.bag, 'V');
  await s.ctx.close();
}

/* P. 플레이어 화면 (주인 결정 18): 힌트 칸 없이 버튼 줄만. http 가짜 호스트 + ?dev=0 (개발 모드 강제로 끔).
   힌트 라벨·입력·도움말 안 보임 · 버튼 줄이 초대 바 맨 위(빈 자리 없음, 픽셀·시스템 글꼴) · 첫 토스트에 힌트 얘기 없음 ·
   #btn-go 로 산책 한 번 끝까지 → hint.raw '' · 출발 행에 '힌트'·'네가 골라봐' 없음(집 목소리 '… 산책 나갔어') · 일기에 힌트 줄 없음 · 등불 0칸 방 제목 */
async function scenarioPlayer(browser) {
  console.log('\n== P. 플레이어 화면: 힌트 칸 없음 (?dev=0)');
  var O = 'http://ppolppol.example';
  var s = await newPage(browser, 'ok');
  var page = s.page;
  await routeRepo(page, O);
  await page.goto(O + '/index.html?dev=0');
  await page.waitForSelector('#name-dialog[open]', { timeout: 20000 });
  function inviteBox() {
    return page.evaluate(function () {
      function shown(el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; }
      var inv = document.getElementById('invite'), row = inv.querySelector('.btn-row'), ir = inv.getBoundingClientRect(), rr = row.getBoundingClientRect();
      return { input: shown(document.getElementById('hint-in')), label: shown(inv.querySelector('label[for="hint-in"]')), help: shown(document.getElementById('hint-help')),
        gap: Math.round(rr.top - ir.top - parseFloat(getComputedStyle(inv).paddingTop)), bottom: Math.round(ir.bottom - rr.bottom - parseFloat(getComputedStyle(inv).paddingBottom)),
        font: document.documentElement.getAttribute('data-font'), docW: document.documentElement.scrollWidth, vw: innerWidth };
    });
  }
  var ib = await inviteBox();
  console.log('   invite:', JSON.stringify(ib));
  ok(!ib.input && !ib.label && !ib.help, '플레이어 화면: 힌트 라벨·입력·도움말 안 보임');
  ok(ib.gap === 0 && ib.bottom === 0 && ib.docW <= ib.vw, '플레이어 화면(' + ib.font + '): 초대 바 = 버튼 줄만 (위 빈 자리 ' + ib.gap + 'px, 가로 스크롤 없음)');
  await page.evaluate(function () { document.documentElement.setAttribute('data-font', 'system'); });
  var ibs = await inviteBox();
  ok(!ibs.input && ibs.gap === 0 && ibs.docW <= ibs.vw, '플레이어 화면(system): 초대 바 = 버튼 줄만 (위 빈 자리 ' + ibs.gap + 'px)');
  await page.evaluate(function () { document.documentElement.setAttribute('data-font', 'pixel'); });
  var name = await pickName(page, '');
  await page.fill('#name-in', name);
  await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  await page.waitForTimeout(150);
  var toastT = await page.evaluate(function () { var t = document.getElementById('toast'); return t && !t.hidden ? t.textContent : ''; });
  ok(!/힌트|네가 골라/.test(toastT), '플레이어 화면: 첫 실행 토스트에 힌트 얘기 없음 (' + JSON.stringify(toastT) + ')');
  var t0 = await page.evaluate(function () { return { title: !!document.getElementById('room-title'), st: document.getElementById('status').innerText, desc: document.getElementById('scene-desc').textContent, doc: document.title }; });
  ok(!t0.title && !/다락/.test(t0.st + t0.doc) && / · 뽈뽈 문어$|^뽈뽈 문어$/.test(t0.doc) && /다락/.test(t0.desc) && !/어두운|꺼진/.test(t0.desc + t0.doc), "등불 0칸 (11-21): 상태 줄 · 탭 제목에 방 제목 없음 ('<이름> · 뽈뽈 문어') · 장면 설명은 그대로 방을 말한다 · '어두운/꺼진' 없음 (" + t0.doc + ' / ' + t0.desc + ')');
  await waitIdle(page);   /* 11-14 (게이트): 이름 창이 막 닫힌 뒤 SHEET_SETTLE 안의 누름은 큰 버튼이 받지 않는다 (미용실 갈래 E1 = P1 — 두 번 톡의 둘째) → APP.goResting 이 풀릴 때까지 */
  await page.click('#btn-go');
  await page.waitForSelector('#btn-go.away', { timeout: 10000 });
  await page.waitForTimeout(1200);
  await skipAway(page);
  await waitIdle(page);
  var tr = await page.evaluate(function () { var t = APP.state.trips[0]; return { n: APP.state.trips.length, kind: t.kind, status: t.status, raw: t.hint && t.hint.raw, by: t.by, lantern: APP.state.room.lantern }; });
  console.log('   trip:', JSON.stringify(tr));
  must(tr.n === 1 && tr.status === 'done', '#btn-go 로 산책 한 번 끝까지 (done)');
  ok(tr.raw === '' && tr.by === 'demo', "플레이어 산책은 hint.raw '' · 고른 이 demo");
  ok(tr.lantern === 1, '플레이어 산책 뒤 등불 1칸');
  var dep = await page.evaluate(function () {
    var r = Array.prototype.filter.call(document.querySelectorAll('#log .lrow'), function (x) { var l = x.querySelector('.ltool'); return l && /출발/.test(l.textContent); })[0];
    return r ? r.querySelector('.ltext').textContent : null;
  });
  ok(tr.kind !== 'out' || (dep !== null && !/힌트|네가 골라/.test(dep) && dep.indexOf(name) === 0 && /^.+[이가] 산책 나갔어/.test(dep)), "출발 행: '힌트'·'네가 골라봐' 없이 집 목소리 한 줄 (" + dep + ')');
  var logAll = await page.textContent('#log');
  ok(!/네가 골라|힌트:/.test(logAll), "로그 어디에도 '네가 골라봐'·'힌트:' 없음");
  await openCard(page);
  await page.click('#pd-flip');
  await page.waitForTimeout(reducedWait(700));
  var bk = await page.evaluate(function () { return { keys: Array.prototype.map.call(document.querySelectorAll('#pd-back .receipt .kv > span:first-child'), function (x) { return x.textContent; }), text: document.getElementById('pd-back').textContent }; });
  ok(bk.keys.indexOf('힌트') < 0 && !/힌트/.test(bk.text), '일기에 힌트 줄 없음 (' + bk.keys.join(', ') + ')');
  ok(bk.text.indexOf('고른 이: 데모 두뇌(규칙)') >= 0, "일기 '고른 이: 데모 두뇌(규칙)' 그대로");
  await page.screenshot({ path: path.join(SHOTS, 'player-receipt.png') });
  await closePoster(page);
  await page.screenshot({ path: path.join(SHOTS, 'player-invite.png') });
  await page.waitForTimeout(1000);
  /* P-2 (11-15 · 주인 정직 기본값): 11-10 전 산책 (힌트를 적던 때) 의 '힌트: …' 줄 · 따름 표기 · 힌트 한마디는 화면 어디에도 없다 — 저장은 그대로.
     그 날 데모 규칙이 고른 '우쭐' 과 힌트 얘기 줄 ('네가 흘린 힌트, …') 도 안 보인다 (Q4 b). 앨범 쪽지 빈 칸은 집 목소리 사실 한 줄 */
  var OLDH = '모자의 역사', OLDL = '네가 흘린 힌트, 끝까지 따라갔어';
  var oldId = await page.evaluate(function (a) {
    var S = JSON.parse(localStorage.getItem('ppolppol_v2')), t = JSON.parse(JSON.stringify(S.trips[0]));
    t.id = t.id + 'x'; t.date = '2026-11-08'; t.startedAt -= 6 * 864e5; t.endedAt -= 6 * 864e5;
    t.hint = { raw: a.h, match: { kind: 'node', id: 'hat' }, followed: 'followed', note: '지금은 바깥 글을 못 읽어서 힌트 쪽엔 못 갔어' };
    if (!t.events.some(function (e) { return e.type === 'depart'; })) t.events.unshift({ type: 'depart', t: 0, hint: a.h });
    t.events.forEach(function (e) { if (e.type === 'depart') e.hint = a.h; if (e.type === 'wrap_up') e.reaction = '우쭐'; });
    if (!t.events.some(function (e) { return e.type === 'wrap_up'; })) t.events.push({ type: 'wrap_up', t: 9000, reaction: '우쭐' });
    t.reaction = '우쭐'; t.reactionBy = 'demo-rules'; t.reactionLine = a.l; if (t.receipt) { t.receipt.reaction = '우쭐'; t.receipt.reactionLine = a.l; }
    S.trips.unshift(t);
    return { id: t.id, json: JSON.stringify(S) };
  }, { h: OLDH, l: OLDL });
  /* 페이지를 떠날 때 앱이 자기 기록을 다시 쓰므로, 심은 기록은 다음 열기 직전에 (한 번만) 넣는다 */
  await page.addInitScript({ content: "if (!sessionStorage.getItem('__oldHint')) { sessionStorage.setItem('__oldHint', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(oldId.json) + "); }" });
  oldId = oldId.id;
  await page.goto(O + '/index.html?dev=0');
  await page.waitForSelector('#btn-go:not(.away)');
  await openAlbum(page);
  await page.click('.fchip[data-f="diary"]');
  await page.evaluate(function () { document.querySelectorAll('#album-diary details').forEach(function (d) { d.open = true; }); });
  await page.waitForTimeout(200);
  var oh = await page.evaluate(function (id) {
    var t = APP.state.trips.filter(function (x) { return x.id === id; })[0], b = document.createElement('div'), c = document.createElement('div');
    b.innerHTML = APP.receiptHTML(t); c.innerHTML = APP.inspectHTML(t);
    var saved = JSON.parse(localStorage.getItem('ppolppol_v2')).trips.filter(function (x) { return x.id === id; })[0];
    return { log: document.getElementById('log').textContent, diary: document.getElementById('album-diary').textContent, back: b.textContent, ins: c.textContent,
      saved: { raw: saved.hint.raw, f: saved.hint.followed, note: saved.hint.note, r: saved.reaction, line: saved.reactionLine, dep: saved.events.filter(function (e) { return e.type === 'depart'; })[0].hint } };
  }, oldId);
  var allH = oh.log + oh.diary + oh.back + oh.ins;
  ok(oh.diary.length > 10 && !/힌트/.test(allH) && allH.indexOf(OLDH) < 0 && !/따라감|무시함|도중에 벗어남/.test(oh.back) && allH.indexOf('우쭐') < 0,
    "11-10 전 힌트 산책: 로그 · 앨범 일기 · 일기 뒷면 · 열람 기록 어디에도 '힌트' · 힌트 글 · 따름 표기 · 데모 '우쭐' 없음");
  ok(oh.saved.raw === OLDH && oh.saved.f === 'followed' && !!oh.saved.note && oh.saved.r === '우쭐' && oh.saved.line === OLDL && oh.saved.dep === OLDH, '저장된 힌트 · 반응 · 줄은 그대로 (' + JSON.stringify(oh.saved) + ')');
  await page.click('.fchip[data-f="note"]');
  var emp = await page.evaluate(function () { var n = APP.state.trips.filter(function (t) { return t.poster && t.poster.type === 'note'; }).length; if (n) { APP.state.trips.forEach(function (t) { if (t.poster && t.poster.type === 'note') t.poster.type = 'x-note'; }); APP.renderAlbum(); } var e = document.querySelector('#album .lempty'); var tx = e ? e.textContent : null; if (n) APP.state.trips.forEach(function (t) { if (t.poster && t.poster.type === 'x-note') t.poster.type = 'note'; }); return tx; });
  ok(emp === '아직 쪽지는 없어. 집에 있던 날마다 한 장씩 생겨.', "쪽지 빈 칸: 집 목소리 사실 (예전 '…하나 써 둘게' 는 코드가 문어 대신 한 약속) — " + emp);
  await closeAlbum(page).catch(function () {});
  await page.goto(O + '/index.html');   /* ?dev 없이 다시: 배포 주소는 기본 플레이어 화면 */
  await page.waitForSelector('#btn-go:not(.away)');
  ok(!(await inviteBox()).input, '배포 주소 다시 열기: 힌트 칸 여전히 숨김');
  reportErrors(s.bag, 'P');
  await s.ctx.close();
}

/* L. 추억 앨범 아이콘 (DESIGN §6.3 · §7.2): 앨범은 페이지 흐름에서 빠지고 장면 오른쪽 위 묶음(앨범 · 설정)의 아이콘으로 연다.
   첫 화면 정직 표기(이름 창) · 첫 포스터 전엔 아이콘 숨김 · 산책 뒤 새 포스터 점(숫자 없음) + 아이콘으로 날아가는 포스터(≤0.6 s, 정수 px 계단) ·
   Enter 로 열기 · 포커스 · 필터 · 포스터 창 · Esc 로 닫으면 아이콘으로 포커스 · 열면 점 사라짐(새로고침 뒤에도) · 모션 줄이기면 날지 않고 점만 ·
   320–412 px 픽셀·시스템 테마에서 1–4 글자 이름이 안 잘리고 가로 스크롤 없음 */
async function scenarioAlbumIcon(browser) {
  console.log('\n== L. 추억 앨범 아이콘 · 첫 화면 정직 표기 · 좁은 폭 이름');
  var s = await newPage(browser, 'ok', [{ content: "window.__ppolTest = { forceKind: 'out' };" }]);
  var page = s.page;
  await page.goto(INDEX);
  await page.waitForSelector('#name-dialog[open]');
  var hon = await page.evaluate(function () { var p = document.querySelector('#name-dialog .honest'); return { lines: [].map.call(p.querySelectorAll('.ln'), function (x) { return x.textContent; }), text: p.textContent }; });
  ok(JSON.stringify(hon.lines) === JSON.stringify(['지금은 미리 만든 규칙으로', '움직이는 체험판이야.']) && !/MCP|모델/.test(hon.text), "이름 창 정직 표기: '지금은 미리 만든 규칙으로 / 움직이는 체험판이야.' (MCP 설명 없음) — " + JSON.stringify(hon.lines));
  ok(!(await page.$('#album-sec')) && !!(await page.$('#log-sec')), '페이지 흐름에 앨범 칸(#album-sec) 없음 · 로그는 그대로');
  await page.fill('#name-in', '뚜루'); await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  var b0 = await page.evaluate(function () { var b = document.getElementById('btn-album'); return { hidden: b.hidden, inCtl: !!b.closest('#scene #scene-ctl'), sound: !!document.querySelector('#btn-sound, .sound-btn'), gear: !!document.getElementById('btn-settings').closest('#scene-ctl'),
    order: [].map.call(document.querySelectorAll('#scene-ctl .icon-btn'), function (x) { return x.id; }).join(','), statusIcons: document.querySelectorAll('#status #btn-album, #status #btn-settings, #status .icon-btn').length,
    one: document.documentElement.getAttribute('data-layout') === 'one', today: !document.getElementById('btn-today').hidden }; });
  /* 한 화면 배치 (주인 11-08 · 3D): 묶음 맨 앞에 '오늘의 산책' 쪽지 단추가 하나 더 있다 (2D 폴백에선 숨는다 — 목록이 페이지에 그대로 있으므로) */
  ok(b0.hidden && b0.inCtl && !b0.sound && b0.gear && b0.order === 'btn-furn,btn-today,btn-album,btn-photo,btn-settings' && b0.today === b0.one && b0.statusIcons === 0, '첫 포스터 전엔 앨범 아이콘 숨김 · 가구 (11-10 · 11-28 맨 왼쪽: 다락 밖에선 빠진다) · [오늘의 산책 (한 화면 배치만 보임)] · 앨범 · ⚙ = 장면 오른쪽 위 묶음 (소리는 설정 안, 11-08) · 상태 줄엔 아이콘 없음 ' + JSON.stringify(b0));
  var rs = await page.evaluate(function () { APP.openSettings(); var t = document.getElementById('set-body').textContent; document.getElementById('settings-sheet').close(); return t; });
  ok(/누가 고르나/.test(rs) && /모델이 아니라 미리 만든 규칙이 골라/.test(rs) && /고른 이는 포스터와 쪽지 뒷면/.test(rs) && !/MCP/.test(rs), "설정 '누가 고르나' 한 줄: 규칙이 고른다 · 고른 이는 포스터·쪽지 뒷면 (MCP 같은 말 없이 — 이름 창과 같다)");
  /* 날아가는 포스터 관찰: #scene 에 붙었다 떨어지는 .album-fly, 붙는 순간의 애니메이션 길이·칸 위치 */
  await page.evaluate(function () {
    window.__fly = [];
    new MutationObserver(function (ms) { ms.forEach(function (m) {
      [].forEach.call(m.addedNodes, function (n) { if (!n.classList || !n.classList.contains('album-fly')) return; var a = n.getAnimations ? n.getAnimations()[0] : null; window.__fly.push({ add: performance.now(), dur: a ? a.effect.getTiming().duration : null, kf: a ? a.effect.getKeyframes().map(function (k) { return k.transform; }) : [] }); });
      [].forEach.call(m.removedNodes, function (n) { if (n.classList && n.classList.contains('album-fly')) window.__fly.push({ gone: performance.now() }); });
    }); }).observe(document.getElementById('scene'), { childList: true });
  });
  await page.click('#btn-go'); await page.waitForSelector('#btn-go.away'); await page.waitForTimeout(800); await skipAway(page); await waitIdle(page);
  await page.waitForTimeout(1000);
  var a1 = await page.evaluate(function () {
    var b = document.getElementById('btn-album'), r = b.getBoundingClientRect(), dot = b.querySelector('.ib-dot'), sc = document.getElementById('scene').getBoundingClientRect();
    return { hidden: b.hidden, w: r.width, h: r.height, label: b.getAttribute('aria-label'), dot: !dot.hidden && dot.getBoundingClientRect().width > 0, desc: document.getElementById('album-new').textContent,
      corner: r.right <= sc.right + 0.5 && r.top >= sc.top - 0.5 && sc.right - r.right < 50 + 88 && r.top - sc.top < 50 && document.getElementById('scene-ctl').getBoundingClientRect().right > sc.right - 10, fly: window.__fly.slice(), font: document.documentElement.getAttribute('data-font') };
  });
  console.log('   album icon:', JSON.stringify({ w: a1.w, h: a1.h, dot: a1.dot, fly: a1.fly }));
  /* 11-28 P0 (반박 S1): 아이콘은 어느 폭에서나 누르는 곳 44×44 (예전 360 폭은 40×44 — 이제 바 안의 등불 칸이 작아진다). 폭마다 재는 건 아래 '좁은 폭' 검사 */
  ok(!a1.hidden && a1.w >= 44 && a1.h >= 44 && a1.label === '추억 앨범' && a1.corner, "앨범 아이콘: 장면 오른쪽 위 · 누르는 곳 44×44 (360 폭 · " + a1.w + '×' + a1.h + ") · aria-label '추억 앨범'");
  ok(a1.dot && a1.desc === '새로 붙은 포스터가 있어', '산책 뒤 새 포스터 점 (숫자 없음) + 화면 낭독기 설명');
  var f = a1.fly[0] || {}, g = a1.font === 'pixel' ? 2 : 1;
  var snapped = (f.kf || []).length >= 4 && f.kf.every(function (t) { var m = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(t || ''); return m && +m[1] % g === 0 && +m[2] % g === 0; });
  ok(a1.fly.length === 2 && a1.fly[1].gone && f.dur > 0 && f.dur <= 600 && snapped, '새 포스터가 아이콘으로 날아감: ' + f.dur + 'ms ≤ 600 · 칸마다 ' + g + 'px 격자 (' + (f.kf || []).length + '칸) · 끝나면 사라짐');
  /* 장면 말풍선은 아이콘 묶음의 보이는 상자와 겹치면 그 왼쪽으로 비켜 선다 (UIART.avoidCtl — 3D keepInside · 2D keepBubble2D 공용) */
  var av = await page.evaluate(function () {
    var q = document.querySelector('#scene-ctl #btn-album .snd-box').getBoundingClientRect(), L = Math.min.apply(null, [].map.call(document.querySelectorAll('#scene-ctl .icon-btn:not([hidden]) .snd-box'), function (x) { return x.getBoundingClientRect().left; }));
    var o = { one: document.documentElement.getAttribute('data-layout') === 'one', over: UIART.avoidCtl({ left: L - 100, right: L + 10, top: q.top + 2, bottom: q.bottom + 40 }, 4), below: UIART.avoidCtl({ left: L - 100, right: L + 10, top: q.bottom + 1, bottom: q.bottom + 60 }, 4), clear: UIART.avoidCtl({ left: L - 120, right: L - 5, top: q.top, bottom: q.bottom }, 4) };
    if (o.one) {   /* 위 띠 = 상태 줄 + 아이콘 묶음. 풍선이 어느 상자와 옆으로 겹치면 그 상자 밑 + 4px 가 위 한계, 둘 사이 틈에 다 들어가면 0 */
      var st = document.getElementById('status').getBoundingClientRect();
      o.band = UIART.topBand({ left: L + 6, right: L + 40 }, 4) - (q.bottom + 4); o.bandSt = UIART.topBand({ left: st.left + 10, right: st.left + 60 }, 4) - (st.bottom + 4);   /* 묶음하고만 · 상태 줄하고만 겹치는 풍선 */
      o.both = UIART.topBand({ left: st.right - 20, right: L + 10 }, 4) - (Math.max(st.bottom, q.bottom) + 4);   /* 둘 다 걸치면 더 낮은 쪽 밑 */
      o.gapW = Math.round(L - st.right); o.gap = o.gapW > 12 ? UIART.topBand({ left: st.right + 5, right: L - 5 }, 4) : 0;
    }
    return o;
  });
  /* 한 화면 배치: 옆으로 비킬 틈이 없어 (왼쪽엔 상태 줄) 묶음은 옆 비킴 무리에서 빠지고, 위 띠를 아래로 비킨다 (UIART.topBand). 2D 폴백은 예전처럼 왼쪽으로 */
  if (av.one) ok(av.over === 0 && av.below === 0 && av.clear === 0 && Math.abs(av.band) < 0.5 && Math.abs(av.bandSt) < 0.5 && Math.abs(av.both) < 0.5 && av.gap === 0, '말풍선 ↔ 위 띠 (한 화면 배치): 옆으로 안 밀고 · 겹치는 상자 밑 4px 가 위 한계 (둘 다 걸치면 더 낮은 쪽) · 상태 줄과 묶음 사이 틈(' + av.gapW + 'px)에선 그대로 ' + JSON.stringify(av));
  else ok(Math.round(av.over) === -14 && av.below === 0 && av.clear === 0, '말풍선 ↔ 아이콘 묶음: 겹치면 상자 왼쪽 4px 까지 비킴 · 안 겹치면 그대로 ' + JSON.stringify(av));
  /* 새 플레이어의 첫 새로고침: 앨범을 안 열었으면 점은 그대로 — 첫 저장부터 settings.albumSeen 0 이 적혀 있어 '옛 기록'으로 오인해 본 것으로 치지 않는다 */
  var sv0 = await page.evaluate(function () { var o = JSON.parse(localStorage.getItem('ppolppol_v2') || '{}'); return o.settings && 'albumSeen' in o.settings ? o.settings.albumSeen : 'none'; });
  await page.reload(); await page.waitForSelector('#btn-go:not(.away)'); await page.waitForTimeout(300);
  var rl = await page.evaluate(function () { return { dot: !document.querySelector('#btn-album .ib-dot').hidden, seen: APP.state.settings.albumSeen }; });
  ok(sv0 === 0 && rl.dot && rl.seen === 0, '앨범을 안 연 채 새로고침: 점 그대로 (저장된 albumSeen 0) ' + JSON.stringify({ saved: sv0, after: rl }));
  /* 키보드: Enter 로 열기 → 포커스 제목 · 점 사라짐 · 필터 · 포스터 창 · Esc → 아이콘으로 */
  await page.focus('#btn-album'); await page.keyboard.press('Enter');
  await page.waitForSelector('#album-sheet[open]');
  var a2 = await page.evaluate(function () { return { focus: document.activeElement && document.activeElement.id, dot: !document.querySelector('#btn-album .ib-dot').hidden, cards: document.querySelectorAll('#album-sheet #album .pcard').length,
    chips: [].map.call(document.querySelectorAll('#album-sheet .fchip[data-f]'), function (c) { return c.textContent; }), notes: !!document.querySelector('#album-notes .cnote') }; });
  ok(a2.focus === 'al-h' && !a2.dot && a2.cards === 1 && a2.chips.join('/') === '전체/포스터/쪽지/일기', 'Enter 로 열림 · 포커스는 시트 제목 · 점 사라짐 · 카드 1 · 필터 전체/포스터/쪽지/일기');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SHOTS, 'album-sheet.png') });
  await page.click('#album-sheet .fchip[data-f="note"]');
  var fn = await page.evaluate(function () { return { cards: document.querySelectorAll('#album .pcard').length, empty: (document.querySelector('#album .lempty') || {}).textContent || '', pressed: document.querySelector('.fchip[data-f="note"]').getAttribute('aria-pressed') }; });
  await page.click('#album-sheet .fchip[data-f="poster"]');
  var fp = await page.evaluate(function () { return document.querySelectorAll('#album .pcard').length; });
  await page.click('#album-sheet .fchip[data-f="all"]');
  ok(fn.cards === 0 && /쪽지/.test(fn.empty) && fn.pressed === 'true' && fp === 1, '필터: 쪽지 0장(빈 문구) · 포스터 1장');
  await page.click('#album .pcard'); await page.waitForSelector('#poster-dialog[open]');
  ok(!!(await page.$('#pd-front svg')) && !!(await page.$('#album-sheet[open]')), '카드 → 포스터 창 (앨범 시트 위에)');
  await closePoster(page, true);
  ok(await page.evaluate(function () { return document.activeElement && document.activeElement.classList.contains('pcard'); }), '포스터 창 닫으면 포커스는 카드로');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#album-sheet[open]', { state: 'hidden' });
  ok(await page.evaluate(function () { return document.activeElement && document.activeElement.id === 'btn-album'; }), 'Esc 로 닫으면 포커스는 앨범 아이콘으로');
  await page.waitForTimeout(1000);
  await page.reload(); await page.waitForSelector('#btn-go:not(.away)');
  ok(await page.evaluate(function () { var b = document.getElementById('btn-album'); return !b.hidden && b.querySelector('.ib-dot').hidden; }), '새로고침 뒤: 아이콘 그대로 · 점 없음 (본 것으로 저장)');
  /* 모션 줄이기: 날지 않고 점만 */
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(function () {
    window.__fly2 = 0;
    new MutationObserver(function (ms) { ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) { if (n.classList && n.classList.contains('album-fly')) window.__fly2++; }); }); }).observe(document.getElementById('scene'), { childList: true });
  });
  await page.click('#btn-go'); await skipAway(page); await waitIdle(page);
  await page.waitForTimeout(600);
  var a3 = await page.evaluate(function () { return { fly: window.__fly2, dot: !document.querySelector('#btn-album .ib-dot').hidden, poster: !!APP.state.trips[APP.state.trips.length - 1].poster }; });
  ok(!a3.poster || (a3.fly === 0 && a3.dot), '모션 줄이기: 날아가는 포스터 없음 · 점은 켜짐 ' + JSON.stringify(a3));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  /* 앨범을 연 채 산책이 끝나면: 막 뒤로 날지 않는다 · 새 카드는 시트 안에서 · 열린 동안 점 없음 · 닫으면 본 것 (빠르게: --speed 0.1) */
  await page.evaluate(function () {
    document.documentElement.style.setProperty('--speed', '0.1'); window.__fly3 = 0;
    new MutationObserver(function (ms) { ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) { if (n.classList && n.classList.contains('album-fly')) window.__fly3++; }); }); }).observe(document.getElementById('scene'), { childList: true });
  });
  var n4 = await page.evaluate(function () { return APP.state.trips.length; });
  await page.click('#btn-go'); await page.waitForSelector('#btn-go.away');
  await page.evaluate(function () { APP.openAlbum(); });
  await waitIdle(page, 60000); await page.waitForTimeout(600);   /* 앨범을 연 채 끝까지 걷는 산책은 HEAD 에서도 22–23 s — 30 s 는 바쁜 기계에서 빠듯했다 (검증 7b: 3번 중 2번 시간 초과로 뒤 시나리오까지 멈춤) */
  var a4 = await page.evaluate(function () { var t = APP.state.trips[APP.state.trips.length - 1]; return { fly: window.__fly3, open: document.getElementById('album-sheet').open, dot: !document.querySelector('#btn-album .ib-dot').hidden, poster: !!t.poster, cards: document.querySelectorAll('#album .pcard').length }; });
  await closeAlbum(page);
  var a4b = await page.evaluate(function () { document.documentElement.style.removeProperty('--speed'); return { dot: !document.querySelector('#btn-album .ib-dot').hidden, seen: APP.state.settings.albumSeen }; });
  var nPost = await page.evaluate(function () { return APP.state.trips.filter(function (t) { return t.poster && t.status === 'done'; }).length; });
  ok(!a4.poster || (a4.fly === 0 && a4.open && !a4.dot && a4.cards === nPost && !a4b.dot), '앨범을 연 채 산책이 끝남: 막 뒤로 날지 않음 · 새 카드는 시트 안에 · 점 없음 · 닫아도 점 없음 ' + JSON.stringify({ a4: a4, after: a4b, trips: n4 + 1 }));
  /* 좁은 폭: 1–4 글자 이름 · 두 테마 · 가로 스크롤 없음 · 아이콘 묶음은 화면 안 */
  var fit = [];
  for (var w of [320, 340, 360, 375, 380, 412, 420, 480]) {
    await page.setViewportSize({ width: w, height: 740 });
    for (var font of ['pixel', 'system']) {
      var r = await page.evaluate(async function (font) {
        document.documentElement.setAttribute('data-font', font);
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        var out = { cut: [], docW: 0, ctlRight: 0 }, keep = APP.state.octopus.name;
        for (var n of ['별', '뚜루', '조약돌', '조약돌이']) {
          APP.state.octopus.name = n; APP.renderStatus(false);
          await new Promise(function (res) { requestAnimationFrame(function () { requestAnimationFrame(res); }); });
          var el = document.getElementById('oct-name');
          if (el.scrollWidth > el.clientWidth + 0.5 || el.textContent !== n) out.cut.push(n);
        }
        APP.state.octopus.name = keep; APP.renderStatus(false);
        out.docW = document.documentElement.scrollWidth; out.ctlRight = Math.max(document.getElementById('scene-ctl').getBoundingClientRect().right, document.getElementById('btn-door').getBoundingClientRect().right);
        var bs = [].filter.call(document.querySelectorAll('#scene-ctl .icon-btn'), function (x) { return !x.hidden && getComputedStyle(x).display !== 'none'; }).map(function (x) { return x.getBoundingClientRect(); });
        out.btnN = bs.length; out.btnW = Math.min.apply(null, bs.map(function (q) { return q.width; })); out.btnH = Math.min.apply(null, bs.map(function (q) { return q.height; }));
        out.ctlLeft = document.getElementById('scene-ctl').getBoundingClientRect().left; out.stRight = Math.max.apply(null, [].map.call(document.querySelectorAll('#oct-name, #pips'), function (x) { return x.getBoundingClientRect().right; }));
        return out;
      }, font);
      fit.push({ w: w, font: font, cut: r.cut, docW: r.docW, ctl: Math.round(r.ctlRight), btnN: r.btnN, btnW: r.btnW, btnH: r.btnH, over: Math.round(r.stRight - r.ctlLeft) });
      if (w === 320 && font === 'pixel') await page.screenshot({ path: path.join(SHOTS, 'status-320-pixel.png'), clip: { x: 0, y: 0, width: 320, height: 420 } });
    }
  }
  /* 아이콘 넷(가구 · 오늘 · 앨범 · 설정) — 12-11 사진기가 보이면 다섯 — 의 누르는 곳: 어느 폭에서나 44 × 44 (11-28 P0 — 예전 340–379 는 40 · 그 아래는 36). 이름 · 등불은 아이콘 묶음 밑으로 들어가지 않는다 (좁은 폭은 등불 칸이 작다) */
  var bad = fit.filter(function (x) { return x.cut.length || x.docW > x.w || x.ctl > x.w || (x.btnN < 4 || x.btnN > 5) || x.btnH < 44 || x.btnW < 44 || x.over > 0; });
  ok(!bad.length && fit.length === 16, '320–480 px · 픽셀·시스템: 1–4 글자 이름 안 잘림 · 가로 스크롤 없음 · 아이콘 넷–다섯 (누르는 곳 44 × 44) · 이름 · 등불이 묶음과 안 겹침 · 놀이방 문 화면 안' + (bad.length ? ' ✗ ' + JSON.stringify(bad) : ''));
  await page.evaluate(function () { document.documentElement.setAttribute('data-font', 'pixel'); });
  await page.setViewportSize({ width: 360, height: 740 });
  reportErrors(s.bag, 'L');
  await s.ctx.close();
}

/* N. 호기심 메모 (docs/CURIOSITY_NOTES.md · 계약 R2/R3): 데모 산책의 메모(by demo-rules) 저장 → 다음 산책 두뇌 입력 state.notes 에 그대로 ·
   모델 이벤트(wrap_up.note · setDown) 불러오기 → 모델 메모 저장(글 그대로 · 모델 이름) · 내려놓은 메모는 다음 입력에서 빠지고 '다음 산책에 같이 가' 표시도 없고 앨범에 '내려놓은 메모' ·
   메모를 내려놓는 버튼은 없다 · 새로고침 뒤 그대로 · 메모 없는 옛 기록도 열린다 */
async function scenarioNotes(browser) {
  console.log('\n== N. 호기심 메모: 저장 → 다음 산책 입력 · 모델 메모 · 내려놓기');
  var s = await newPage(browser, 'ok', [{ content: "window.__ppolTest = { forceKind: 'out' };" }]);
  var page = s.page;
  await page.goto(DEV);
  await page.waitForSelector('#name-dialog[open]');
  /* 오늘 첫 산책이 메모(noteOut)를 남기는 이름 — 메모를 쓰지 않는 날도 정당하지만 여기선 이어지는 걸 보려고 */
  /* 미리 굴리는 입력은 앱(brainInput)과 같게: 온라인 · 그날의 '오늘의 서가' (11-12 — 서가 산책은 방이 없어 메모가 안 생긴다. 서가 없이 굴리면 그런 날 다른 이름을 못 골라 실패했다) */
  var name = await page.evaluate(async function () {
    var names = ['뚜루', '안개', '삐죠', '구름', '조약돌', '먹물', '단추', '파도', '이끼', '별', '솔방울', '종이배'];
    var d = new Date(), dk = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    for (var n of names) {
      var t = await BRAIN.plan({ seed: BRAIN.hashSeed(dk, '', 1, n), dateKey: dk, seq: 1, hint: '', name: n, state: { visits: {}, affinity: {}, lantern: 0, recent: [], todayOut: 0, lanternLeft: true }, now: d, online: navigator.onLine !== false, by: 'demo', shelf: (typeof SHELF !== 'undefined' && SHELF.today) ? SHELF.today(dk, BRAIN, 8) : undefined });
      if (t.kind === 'out' && t.noteOut && t.noteOut.text) return n;
    }
    return names[0];
  });
  await page.fill('#name-in', name); await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  await page.evaluate(function () {
    window.__planIn = []; window.__replayIn = [];
    var p0 = BRAIN.plan, r0 = BRAIN.replay;
    BRAIN.plan = function (inp) { window.__planIn.push(JSON.parse(JSON.stringify((inp && inp.state && inp.state.notes) || null))); return p0.apply(this, arguments); };
    BRAIN.replay = function (evs, meta) { window.__replayIn.push(JSON.parse(JSON.stringify((meta && meta.state && meta.state.notes) || null))); return r0.apply(this, arguments); };
  });
  async function walk() { await page.click('#btn-go'); await skipAway(page); await waitIdle(page); await page.waitForTimeout(200); }
  await walk();
  var n1 = await page.evaluate(function () { var t = APP.state.trips[APP.state.trips.length - 1]; return { trip: { id: t.id, noteOut: t.noteOut || null }, notes: APP.state.curiosityNotes.slice(), first: window.__planIn[0] }; });
  console.log('   walk1:', JSON.stringify({ name: name, noteOut: n1.trip.noteOut, notes: n1.notes.length }));
  ok(n1.first === null, '첫 산책: 메모가 없으니 두뇌 입력에 notes 필드 없음 (예전과 같은 입력)');
  must(n1.trip.noteOut && n1.notes.length === 1, '데모 산책의 메모가 저장됨 (curiosityNotes 1)');
  var c1 = n1.notes[0];
  ok(/^cn_/.test(c1.id) && c1.text === n1.trip.noteOut.text && c1.by === 'demo-rules' && c1.session === n1.trip.id && c1.status === 'active' && c1.setDownAt === null && typeof c1.at === 'string' && !c1.model
    && JSON.stringify(c1.about) === JSON.stringify(n1.trip.noteOut.about), "메모 모양: id cn_… · 글 그대로 · by 'demo-rules' · session = 여행 id · active · about 그대로 · model 없음");
  await walk();
  var in2 = await page.evaluate(function () { return window.__planIn[window.__planIn.length - 1]; });
  ok(Array.isArray(in2) && in2.length >= 1 && in2[0].id === c1.id && in2[0].text === c1.text && in2[0].by === 'demo-rules' && in2[0].session === c1.session && !('status' in in2[0]),
    '다음 산책 두뇌 입력 state.notes 에 지난 메모 (id·글·작성 주체·세션 그대로, status 없음)');
  /* 모델 이벤트: 긴 메모(70자) + 첫 메모 내려놓기 + 없는 id · 숫자는 무시 */
  var LONG = '조개를 귀에 대면 소리가 나. 다른 소리 나는 것도 궁금해. 바람 소리, 파도 소리, 그리고 비 오는 날의 지붕 소리까지 다 듣고 싶어';
  var evs = [{ type: 'depart', t: 0, hint: '' }, { type: 'peek', t: 1000, target: { kind: 'room', id: 'hat', title: '모자' }, status: 'builtin', ms: 3000 },
    { type: 'return', t: 2000, reason: 'enough' }, { type: 'remember', t: 2500, stopIdx: 0, sticker: 'hat', line: '모델이 고른 모자' }, { type: 'hang_poster', t: 3000 },
    { type: 'wrap_up', t: 3500, reaction: '덤덤', note: { text: LONG, about: { kind: 'node', id: 'hat' } }, setDown: [c1.id, 'cn_nope', 7], model: 'claude-test' }];
  await page.click('#demo summary').catch(function () {});
  await page.evaluate(function () { document.getElementById('demo').open = true; });
  await page.fill('#d-json', JSON.stringify(evs)); await page.click('#d-import');
  await skipAway(page); await waitIdle(page);
  var m = await page.evaluate(function () { var t = APP.state.trips[APP.state.trips.length - 1]; return { by: t.by, id: t.id, notes: APP.state.curiosityNotes.slice(), rin: window.__replayIn[window.__replayIn.length - 1] }; });
  var cm = m.notes.filter(function (x) { return x.session === m.id; })[0] || {}, d1 = m.notes.filter(function (x) { return x.id === c1.id; })[0] || {};
  console.log('   mcp:', JSON.stringify({ notes: m.notes.map(function (x) { return x.id + ':' + x.by + ':' + x.status; }) }));
  ok(Array.isArray(m.rin) && m.rin.some(function (x) { return x.id === c1.id; }), '모델 이벤트 재생 입력에도 active 메모 (내려놓기 전)');
  ok(cm.by === 'model' && cm.text === LONG && cm.model === 'claude-test' && cm.about && cm.about.id === 'hat' && cm.status === 'active', "모델 메모: by 'model' · 70자 글 그대로 저장 · 모델 이름 · about hat");
  ok(d1.status === 'set_down' && typeof d1.setDownAt === 'string' && m.notes.filter(function (x) { return x.status === 'set_down'; }).length === 1, '모델이 내려놓은 메모만 set_down (없는 id · 숫자는 무시)');
  await walk();
  var in3 = await page.evaluate(function () { return window.__planIn[window.__planIn.length - 1]; });
  ok(Array.isArray(in3) && in3.length <= 3 && in3[0].id === cm.id && !in3.some(function (x) { return x.id === c1.id; }) && in3[0].model === 'claude-test',
    '다음 입력: 내려놓은 메모 빠짐 · 새것부터 (모델 메모 먼저, 모델 이름 포함) · 최대 3 — ' + JSON.stringify((in3 || []).map(function (x) { return x.id + ':' + x.by; })));
  /* 앨범 '남긴 메모': 다음 산책에 같이 가는 메모(active 최근 ≤3 = 두뇌 입력과 같은 목록)에 표시 (예전 방 보기 '우리 방의 지난 메모') */
  await openAlbum(page);
  var rs = await page.evaluate(function (ids) {
    var items = [].map.call(document.querySelectorAll('#album-notes .cnote'), function (li) { var tg = li.querySelector('.cn-tag'); return { id: li.dataset.note, text: li.querySelector('.cn-text').textContent, meta: li.querySelector('.cn-meta').textContent, tag: tg ? tg.textContent : '' }; });
    var next = items.filter(function (x) { return x.tag === '다음 산책에 같이 가'; }).map(function (x) { return x.id; });
    var btns = [].filter.call(document.querySelectorAll('#settings-sheet button, #album-sheet button'), function (b) { return /내려놓/.test(b.textContent); }).length;
    return { items: items, next: next, btns: btns, last: (window.__planIn[window.__planIn.length - 1] || []).map(function (x) { return x.id; }), downNext: next.indexOf(ids.down) >= 0 };
  }, { down: c1.id });
  var mi = rs.items.filter(function (x) { return x.id === cm.id; })[0] || {};
  ok(rs.next.length >= 1 && rs.next.length <= 3 && !rs.downNext && rs.btns === 0 && rs.next.indexOf(cm.id) >= 0, "앨범 '남긴 메모': '다음 산책에 같이 가' 표시 ≤3 (내려놓은 메모엔 없음) · 내려놓기 버튼 없음 " + JSON.stringify(rs.next));
  ok(mi.text === '“' + Array.from(LONG).slice(0, 60).join('') + '…”' && /^문어\(모델\)가 남김 \(claude-test\) · \d+\.\d+ · \d+번째 뽈뽈$/.test(mi.meta), "모델 메모: 60자 + '…' · '문어(모델)가 남김' · 날짜 · 몇 번째 뽈뽈 — " + mi.meta);
  ok(rs.items.some(function (x) { return /^데모 규칙 · /.test(x.meta); }) || rs.items.every(function (x) { return x.id === cm.id; }), "데모 메모는 '데모 규칙' 으로 표시");
  await page.click('#album-notes .cnote[data-note="' + cm.id + '"] button.cn-text');
  ok((await page.textContent('#album-notes .cnote[data-note="' + cm.id + '"] .cn-text')) === '“' + LONG + '”', '누르면 전체 글 (원문 그대로)');
  await page.screenshot({ path: path.join(SHOTS, 'album-next-notes.png') });
  await closeAlbum(page);
  await openAlbum(page);
  var al = await page.evaluate(function (ids) {
    var items = [].map.call(document.querySelectorAll('#album-notes .cnote'), function (li) { return { id: li.dataset.note, tag: (li.querySelector('.cn-tag') || {}).textContent || '' }; });   /* 표시는 '내려놓은 메모' 또는 '다음 산책에 같이 가' (S · 위 블록) */
    return { n: items.length, all: APP.state.curiosityNotes.length, down: items.filter(function (x) { return x.id === ids.down; })[0], tags: items.filter(function (x) { return x.tag === '내려놓은 메모'; }).length };
  }, { down: c1.id });
  ok(al.n === al.all && al.down && al.down.tag === '내려놓은 메모' && al.tags === 1, "앨범 '남긴 메모': 메모 전부 (" + al.n + ") · 내려놓은 메모에만 '내려놓은 메모' 표시");
  await page.click('#album-sheet .fchip[data-f="poster"]');
  ok(!(await page.$('#album-notes .cnote')), '포스터 필터에선 메모 목록 숨김');
  await page.click('#album-sheet .fchip[data-f="all"]');
  await page.screenshot({ path: path.join(SHOTS, 'album-notes.png') });
  await closeAlbum(page);
  /* 새로고침 → 그대로 */
  var before = await page.evaluate(function () { return JSON.stringify(APP.state.curiosityNotes); });
  await page.waitForTimeout(1000);
  await page.reload(); await page.waitForSelector('#btn-go:not(.away)');
  ok((await page.evaluate(function () { return JSON.stringify(APP.state.curiosityNotes); })) === before, '새로고침 뒤 메모·상태 그대로');
  /* 메모 없는 옛 기록 (curiosityNotes · albumSeen · 새 여행 필드 없음) → 새 탭에서 앱보다 먼저 심는다 (열린 탭은 떠날 때 제 기록을 다시 저장한다) → 열린다 · 메모 [] · 옛 포스터에 점 없음 */
  var oldJSON = await page.evaluate(function () {
    var o = JSON.parse(JSON.stringify(APP.state)); delete o.curiosityNotes; delete o.settings.albumSeen;
    o.trips.forEach(function (t) { delete t.noteOut; delete t.setDown; delete t.reactionBy; delete t.reactionRaw; delete t.reactionLine; });
    return JSON.stringify(o);
  });
  reportErrors(s.bag, 'N');
  await s.ctx.close();
  var s2 = await newPage(browser, 'ok', [{ content: "if (!sessionStorage.getItem('__oldSave')) { sessionStorage.setItem('__oldSave', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(oldJSON) + "); }" }]);
  await s2.page.goto(DEV); await s2.page.waitForSelector('#btn-go:not(.away)');
  var old = await s2.page.evaluate(function () { var b = document.getElementById('btn-album'); return { notes: APP.state.curiosityNotes, btn: !b.hidden, dot: !b.querySelector('.ib-dot').hidden, trips: APP.state.trips.length, rows: document.querySelectorAll('#log .lrow').length }; });
  ok(Array.isArray(old.notes) && old.notes.length === 0 && old.btn && !old.dot && old.trips >= 4 && old.rows >= 5, '메모 없는 옛 기록: 그대로 열림 · 메모 [] · 앨범 아이콘 있음 · 옛 포스터엔 점 없음 ' + JSON.stringify({ trips: old.trips, rows: old.rows, dot: old.dot }));
  reportErrors(s2.bag, 'N2');
  await s2.ctx.close();
}

/* M. 반응은 고른 이의 것 그대로 (MODEL_VOICE §2·§3 · 계약 R1): 모델(by mcp) 집에 있는 날 '폴짝' → '폴짝' 그대로, 코드가 지은 줄 없음 ·
   반응을 안 주면 반응 자리가 비어 있음(마무리 행 · 일기 반응 칸 · 열람 기록 반응 줄 없음) · 네 가지 밖의 말(40자 넘음) + 모델이 쓴 줄 → 그대로(40자 + '…') ·
   데모 조작(사람)의 '졸림' → 그대로, 코드 줄 없음 */
async function scenarioReactions(browser) {
  console.log('\n== M. 반응: 모델·사람이 준 그대로 · 안 주면 없음');
  var s = await newPage(browser, 'ok');
  var page = s.page;
  await page.goto(DEV);
  await page.waitForSelector('#name-dialog[open]');
  await page.fill('#name-in', '뚜루'); await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  await page.evaluate(function () { document.getElementById('demo').open = true; });
  async function importEvs(evs) {
    await page.fill('#d-json', JSON.stringify(evs)); await page.click('#d-import');
    await skipAway(page).catch(function () {});
    await waitIdle(page); await page.waitForTimeout(200);
  }
  /* 이 여행의 로그 행 · 열람 기록 · 일기를 여행 객체에서 바로 그려 본다 (화면과 같은 함수) */
  function view() {
    return page.evaluate(function () {
      var t = APP.state.trips[APP.state.trips.length - 1], rows = [].filter.call(document.querySelectorAll('#log .lrow'), function (r) { var l = r.querySelector('.ltool'); return l && l.textContent === '마무리'; });
      var box = document.createElement('div'); box.innerHTML = APP.receiptHTML(t);
      var kv = [].filter.call(box.querySelectorAll('.kv'), function (k) { return k.firstChild.textContent === '반응'; })[0];
      var ins = document.createElement('div'); ins.innerHTML = APP.inspectHTML(t);
      return { trip: { by: t.by, kind: t.kind, reaction: t.reaction, raw: t.reactionRaw || null, by2: t.reactionBy || null, line: t.reactionLine || null }, wrapRows: rows.length,
        lastRow: rows.length ? rows[rows.length - 1].querySelector('.ltext').textContent : null, lastExpr: rows.length ? rows[rows.length - 1].dataset.expr : null,
        kv: kv ? kv.querySelector('b').textContent : null, kvTitle: kv ? kv.querySelector('b').getAttribute('title') : null, dims: [].map.call(box.querySelectorAll('p.dim'), function (p) { return p.textContent; }),
        say: (ins.querySelector('.say') || {}).textContent || null, back: box.textContent };
    });
  }
  var W0 = await page.evaluate(function () { return [].concat.apply([], Object.keys((WORLD && WORLD.reactions) || {}).map(function (k) { var r = WORLD.reactions[k], w = r.when || {}; return [].concat.apply([].concat(r.lines || [], r.home || []), Object.keys(w).map(function (q) { return w[q]; })).filter(function (x) { return typeof x === 'string'; }); })); });
  function noCodeLine(v) { return !W0.some(function (l) { return l && (v.back.indexOf(l) >= 0 || (v.lastRow || '').indexOf(l) >= 0 || (v.say || '').indexOf(l) >= 0); }); }
  /* 1. 모델 · 집 · 폴짝 */
  await importEvs([{ type: 'stay_home', t: 0, activity: 'nap', line: '담요 속에서 낮잠' }, { type: 'wrap_up', t: 2000, reaction: '폴짝' }]);
  var v1 = await view();
  console.log('   mcp home 폴짝:', JSON.stringify({ trip: v1.trip, row: v1.lastRow, kv: v1.kv, say: v1.say }));
  ok(v1.trip.by === 'mcp' && v1.trip.kind === 'home' && v1.trip.reaction === '폴짝' && v1.trip.by2 === 'model', "모델 집에 있는 날 '폴짝' → 기록도 '폴짝' (reactionBy model)");
  ok(v1.lastRow === '폴짝' && v1.lastExpr === 'happy' && v1.kv === '폴짝' && v1.say === '폴짝' && !v1.dims.length && noCodeLine(v1), "로그 '폴짝' (단어만 — 이모지 없음) · 일기 반응 '폴짝' · 코드가 지은 반응 줄 없음");
  /* 2. 모델 · 반응 생략 */
  var rowsBefore = v1.wrapRows;
  await importEvs([{ type: 'stay_home', t: 0, activity: 'nap', line: '담요 속에서 낮잠' }, { type: 'wrap_up', t: 2000 }]);
  var v2 = await view();
  ok(v2.trip.reaction === null && !v2.trip.raw && v2.trip.by2 === null, '반응을 안 주면 기록에도 반응 없음 (지어내지 않음)');
  ok(v2.wrapRows === rowsBefore && v2.kv === null && v2.say === null && !v2.dims.length, '반응 자리 비움: 마무리 행 없음 · 일기 반응 칸 없음 · 열람 기록 반응 줄 없음');
  /* 3. 모델 · 외출 · 네 가지 밖의 반응(40자 넘음) + 모델이 쓴 줄 */
  var RAW = '오늘은 좀 묘했어 그런데 나쁘지 않았어 다음에도 이런 날이면 좋겠다 정말로', LINE = '모자 안쪽 띠가 제일 재밌었어';
  await importEvs([{ type: 'depart', t: 0, hint: '' }, { type: 'peek', t: 1000, target: { kind: 'room', id: 'hat', title: '모자' }, status: 'builtin', ms: 3000 }, { type: 'return', t: 2000, reason: 'enough' },
    { type: 'remember', t: 2500, stopIdx: 0, sticker: 'hat', line: '모델이 고른 모자' }, { type: 'hang_poster', t: 3000 }, { type: 'wrap_up', t: 3500, reaction: RAW, line: LINE }]);
  var v3 = await view(), clip40 = Array.from(RAW).slice(0, 40).join('') + '…';
  console.log('   mcp raw:', JSON.stringify({ trip: v3.trip, row: v3.lastRow, kv: v3.kv }));
  ok(v3.trip.reaction === null && v3.trip.raw === RAW && v3.trip.line === LINE, '네 가지 밖의 반응은 reactionRaw 에 원문 그대로 · 모델이 쓴 줄은 reactionLine 그대로');
  ok(v3.lastRow === clip40 + ' · ' + LINE && v3.lastExpr === 'idle' && v3.kv === clip40 && v3.kvTitle === RAW && v3.dims.indexOf(LINE) >= 0 && v3.say === LINE, "로그·일기: 40자 + '…' (원문은 title) · 모델이 쓴 줄 그대로");
  /* 4. 데모 조작(사람) · 집 · 졸림 */
  await page.click('#d-stay'); await waitIdle(page); await page.waitForTimeout(200);
  var v4 = await view();
  ok(v4.trip.by === 'human' && v4.trip.reaction === '졸림' && v4.trip.by2 === 'human' && v4.lastRow === '졸림' && !v4.dims.length && noCodeLine(v4), "사람(데모 조작)이 준 '졸림' 그대로 · 코드 줄 없음 (" + v4.lastRow + ')');
  /* 5. 데모 두뇌(규칙) 산책은 예전처럼 반응 + 줄 (reactionBy demo-rules) */
  await page.evaluate(function () { window.__ppolTest = { forceKind: 'home' }; });
  await page.click('#btn-go'); await skipAway(page); await waitIdle(page);
  await page.evaluate(function () { delete window.__ppolTest; });
  var v5 = await view();
  var hid5 = v5.trip.reaction === '우쭐' || v5.trip.reaction === '덤덤';   /* 11-15 (주인 Q4 b): 데모 규칙의 우쭐 · 덤덤은 화면에 쓰지 않는다 */
  ok(v5.trip.by === 'demo' && v5.trip.by2 === 'demo-rules' && !!v5.trip.reaction && (hid5 ? (v5.lastRow || '').indexOf(v5.trip.reaction) < 0 && v5.back.indexOf(v5.trip.reaction) < 0 : !!v5.lastRow && v5.lastRow.indexOf(v5.trip.reaction) >= 0) && (!v5.lastExpr || v5.lastExpr === 'idle'),
    "데모 두뇌 차례: 반응 값은 기록에 그대로 (reactionBy 'demo-rules') · 우쭐 · 덤덤이면 낱말은 안 보이고 · 얼굴은 idle — " + v5.trip.reaction + ' · ' + v5.lastRow + ' · ' + v5.lastExpr);
  /* 6. 11-15 (주인 Q4 b · C6 b): 데모 규칙이 고른 반응 넷을 하나씩 (두뇌 계획의 반응만 바꿔 — 규칙의 결과와 같은 꼴, 줄 없이 낱말만).
        우쭐 · 덤덤 = 말풍선 · 마무리 행 · 일기 · 열람 기록에 낱말 없음 · 폴짝 · 졸림 = 낱말 그대로. 어느 쪽이든 행 초상 · 장면 얼굴은 idle (happy · calm · sleepy 없음) */
  await page.evaluate(function () {
    var plan0 = BRAIN.plan;
    BRAIN.plan = function () { return plan0.apply(BRAIN, arguments).then(function (p) { var r = window.__forceRx; if (r && p && p.kind !== 'empty') { p.reaction = r; p.reactionLine = null; if (p.receipt) { p.receipt.reaction = r; p.receipt.reactionLine = null; } (p.events || []).forEach(function (e) { if (e.type === 'wrap_up') e.reaction = r; }); } return p; }); };
    var se = APP.scene.setExpression; window.__ex = []; APP.scene.setExpression = function (n) { window.__ex.push(n); return se.apply(this, arguments); };
    var so = APP.scene.setOctState; APP.scene.setOctState = function (n) { window.__ex.push('S:' + n); return so.apply(this, arguments); };   /* 상태 happy = 장면 웃는 얼굴 (장면 안 STATE_EXPR) */
    var sb = APP.scene.bubble; window.__bub = []; APP.scene.bubble = function (t) { if (t) window.__bub.push(String(t)); return sb.apply(this, arguments); };
  });
  for (var rx6 of ['우쭐', '덤덤', '폴짝', '졸림']) {
    await page.evaluate(function (r) { window.__forceRx = r; window.__ex = []; window.__bub = []; window.__ppolTest = { forceKind: r === '우쭐' || r === '폴짝' ? 'out' : 'home' }; }, rx6);
    await waitIdle(page); await page.click('#btn-go'); await skipAway(page).catch(function () {}); await waitIdle(page); await page.waitForTimeout(300);
    var v6 = await view(), f6 = await page.evaluate(function () { delete window.__ppolTest; return { ex: window.__ex.slice(), bub: window.__bub.slice(), log: document.getElementById('log').textContent }; });
    var hide6 = rx6 === '우쭐' || rx6 === '덤덤', moodFace = f6.ex.filter(function (e) { return e === 'happy' || e === 'calm' || e === 'sleepy' || e === 'curious' || e === 'S:happy'; });
    ok(v6.trip.by === 'demo' && v6.trip.reaction === rx6 && v6.trip.by2 === 'demo-rules' &&
      (hide6 ? v6.wrapRows === v5.wrapRows && f6.log.indexOf(rx6) < 0 && v6.back.indexOf(rx6) < 0 && !v6.say && !v6.kv && !f6.bub.some(function (b) { return b.indexOf(rx6) >= 0; })
        : v6.lastRow === rx6 && v6.kv === rx6 && f6.bub.indexOf(rx6) >= 0) &&
      (!hide6 ? v6.lastExpr === 'idle' : true) && !moodFace.length,
      '데모 규칙 ' + rx6 + ': ' + (hide6 ? '낱말이 말풍선 · 로그 · 일기 · 열람 기록 어디에도 없다' : '낱말은 그대로 (말풍선 · 행 · 일기)') + ' · 기록 값 그대로 · 얼굴 idle (장면 얼굴 ' + JSON.stringify(f6.ex) + ' · 행 ' + v6.lastExpr + ')');
    if (!hide6) v5 = v6;
  }
  /* 6b. 출발 움츠림 (anticipate) 의 장면 얼굴도 평소 얼굴 (11-15 검증: 예전 반눈 calm — 집에 남는 차례에도 보였다) */
  var ant = await page.evaluate(function () { APP.scene.setOctState('anticipate'); var e = APP.scene.expression(); APP.scene.setOctState('idle'); return e; });
  ok(ant === 'idle', "출발 움츠림 (anticipate) 장면 얼굴 = idle (" + ant + ')');
  /* 7. 모델이 고른 우쭐 (재생 길) → 낱말 · 웃는 얼굴 그대로 (고른 이의 것) */
  await page.evaluate(function () { window.__forceRx = null; window.__ex = []; });
  await importEvs([{ type: 'depart', t: 0, hint: '' }, { type: 'peek', t: 500, target: { kind: 'room', id: 'hat' }, status: 'builtin', ms: 1000 }, { type: 'return', t: 1500, reason: 'enough' },
    { type: 'remember', t: 2000, stopIdx: 0, sticker: 'hat', line: '모자를 봤어' }, { type: 'hang_poster', t: 2500 }, { type: 'wrap_up', t: 3000, reaction: '우쭐' }]);
  var v7 = await view(), f7 = await page.evaluate(function () { return window.__ex.slice(); });
  ok(v7.trip.by === 'mcp' && v7.trip.reaction === '우쭐' && v7.lastRow === '우쭐' && v7.lastExpr === 'happy' && v7.kv === '우쭐' && f7.indexOf('happy') >= 0 && f7.indexOf('S:happy') >= 0,
    "모델이 고른 '우쭐' 은 그대로: 행 · 일기 낱말 · 행 초상 happy · 장면 얼굴 happy (" + JSON.stringify(f7) + ')');
  reportErrors(s.bag, 'M');
  await s.ctx.close();
}

/* R2 (R 안에서). 11-15 runner-2 세로 전체 화면 — 360×740 진짜 터치: 무대가 창을 채움 · 동그라미 둘 ≥ 64 px 이고 바닥선(장애물 줄) 아래 ·
 *   무대 다른 곳 탭은 아무 일 없음 · 왼쪽 = 점프 · 오른쪽 = 숙이기 · 닫기 → 놀이방 그대로. 옛 최고(runner-1 best)는 '예전 게임 최고' 로 남고 새 최고는 따로 */
async function runnerTouch(br) {
  var ctx = await br.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', hasTouch: true, isMobile: true });
  try {
    var page = await ctx.newPage(), bag = []; bag.ignored = [];
    watchErrors(page, bag);
    if (useStubs) await page.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') });
    await page.addInitScript({ content: "if (!localStorage.getItem('ppolppol_runner')) localStorage.setItem('ppolppol_runner', JSON.stringify({ v: 1, best: 345, runs: 9, day: '2026-11-10', dayN: 2, last: null }));" });
    await page.addInitScript({ content: "window.__vib = []; try { navigator.vibrate = function (p) { window.__vib.push(JSON.stringify(p)); return true; }; } catch (e) {}" });   /* 11-15 (검증 O-5): 진동 무늬를 적어 둔다 */
    await routeWiki(page, 'ok');
    await page.goto(INDEX);
    await page.waitForSelector('#name-dialog[open]');
    await page.fill('#name-in', '뚜루'); await page.click('#name-form button[type=submit]');
    await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
    await waitIdle(page);
    await clickSpot(page, '#btn-door');
    await page.waitForFunction(function () { var m = document.getElementById('btn-machine'); return APP.scene.view() === 'play' && m && !m.hidden; }, null, { timeout: 20000 });
    await clickSpot(page, '#btn-machine');
    await page.waitForSelector('#runner-dlg[open]');
    await page.waitForFunction(function () { return RUNNER.live() && RUNNER.live().state === 'ready'; });
    var g = await page.evaluate(function () {
      function box(id) { var r = document.getElementById(id).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, b: r.bottom, r: r.right }; }
      var d = document.getElementById('runner-dlg').getBoundingClientRect(), cv = document.getElementById('rn-cv');
      return { dlg: { w: d.width, h: d.height }, cv: box('rn-cv'), j: box('rn-jump'), du: box('rn-duck'), close: box('rn-close'), view: RUNNER.live().view,
        hidden: ['rn-title', 'rn-note', 'rn-moss'].filter(function (id) { return document.getElementById(id); }), scrollW: document.documentElement.scrollWidth, cw: cv.width };
    });
    console.log('   R2 touch:', JSON.stringify(g));
    ok(g.dlg.w === 360 && g.dlg.h === 740 && g.cv.x <= 0 && g.cv.y <= 0 && g.cv.r >= 360 && g.cv.b >= 740, '무대가 360×740 창을 꽉 채움');
    ok(!g.hidden.length, '제목 줄 · 메모 · 이끼 HUD 없음 (' + g.hidden.join(',') + ')');
    ok(g.j.w >= 64 && g.j.h >= 64 && g.du.w >= 64 && g.du.h >= 64, '동그라미 둘 ≥ 64 px (' + g.j.w + ' · ' + g.du.w + ')');
    ok(g.j.x < 60 && g.du.r > 300 && g.j.b > 640 && g.du.b > 640, '왼쪽 아래 점프 · 오른쪽 아래 숙이기');
    var groundY = g.view.G * g.view.css;
    ok(g.j.y > groundY && g.du.y > groundY, '동그라미가 바닥선(장애물 줄, y ' + Math.round(groundY) + ') 아래 — 장애물을 가리지 않음 (' + Math.round(g.j.y) + ')');
    ok(g.close.w >= 44 && g.close.h >= 44 && g.close.r > 320 && g.close.y < 60, '닫기 오른쪽 위 ≥ 44 px');
    ok(g.scrollW <= 360, '가로 스크롤 없음');
    /* 11-15 5차 (주인 '화면 반쪽씩'): 오른쪽 반 = 숙이기 — 준비 화면에선 출발하지 않는다 (출발은 점프 쪽 · 왼쪽 반) */
    await page.touchscreen.tap(280, 300); await page.touchscreen.tap(300, Math.round(groundY) - 20);
    ok(await page.evaluate(function () { var L = RUNNER.live(); return L.state === 'ready' && L.inputs.length === 0; }), '준비 화면에서 오른쪽 반 톡은 출발하지 않음 (준비 그대로)');
    /* 왼쪽 반 = 점프 (출발), 오른쪽 반 = 숙이기 — 진짜 손가락 (CDP) 으로 누르고 있다가 뗀다. 동그라미 밖 (화면 위쪽) 과 동그라미 안 둘 다 */
    var cdp = await ctx.newCDPSession(page);
    async function hold(b, until) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + b.w / 2, y: b.y + b.h / 2, id: 1 }] });
      var got = await page.waitForFunction(until, null, { timeout: 4000 }).then(function () { return true; }, function () { return false; });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      return got;
    }
    ok(await hold({ x: 60, y: 260, w: 40, h: 40 }, function () { var L = RUNNER.live(); return L.state === 'run' && !L.ground; }), '왼쪽 반 어디든 (동그라미 밖 위쪽) → 출발하고 점프');
    await page.waitForFunction(function () { var L = RUNNER.live(); return L.state !== 'run' || L.ground; });
    ok(await hold({ x: 260, y: 260, w: 40, h: 40 }, function () { var L = RUNNER.live(); return L.state !== 'run' || L.duck; }) && await page.evaluate(function () { var L = RUNNER.live(); return L.inputs.some(function (e) { return e.a === 'dd'; }); }), '오른쪽 반 어디든 → 숙이기');
    await page.waitForFunction(function () { var L = RUNNER.live(); return L.state !== 'run' || L.ground; });
    ok(await hold(g.j, function () { var L = RUNNER.live(); return L.state !== 'run' || !L.ground; }), '왼쪽 동그라미 → 점프 (동그라미는 왼쪽 반 안)');
    await page.waitForFunction(function () { var L = RUNNER.live(); return L.state !== 'run' || L.ground; });
    ok(await hold(g.du, function () { var L = RUNNER.live(); return L.state !== 'run' || L.duck; }), '오른쪽 동그라미 → 숙이기 (누르는 동안 · 느린 러너에서 그새 판이 끝났으면 넘어감 — 반쪽 숙이기는 위에서 엄격히 봤다)');
    var ins = await page.evaluate(function () { return RUNNER.live().inputs.map(function (e) { return e.a; }).join(','); });
    /* 가로로 돌려도 (740×360) 바닥선은 동그라미 위 · 창은 가운데 430 px 기둥 (11-15 점검) */
    await page.setViewportSize({ width: 740, height: 360 });
    await page.waitForFunction(function () { var v = RUNNER.live().view; return v && v.H * v.css >= 359 && v.H * v.css < 460; });
    /* 11-15 (CI R): 느린 러너에선 그새 장애물에 부딪혀 판이 끝나고, 끝나면 동그라미 줄(#rn-ctrls)이 숨어 위치가 0 으로 재졌다 — 판 상태와 상관없이 배치만 잰다 (잠깐 보이게 해서 재고 되돌린다) */
    var land = await page.evaluate(function () { var c = document.getElementById('rn-ctrls'), hid = c.hidden; c.hidden = false; var v = RUNNER.live().view, j = document.getElementById('rn-jump').getBoundingClientRect(), d = document.getElementById('runner-dlg').getBoundingClientRect(); c.hidden = hid; return { G: v.G * v.css + d.top, pad: j.top, w: d.width, W: v.W, over: hid }; });
    ok(land.G < land.pad && land.w <= 430, '가로 740×360: 바닥선(' + Math.round(land.G) + ') < 동그라미(' + Math.round(land.pad) + ') · 창 폭 ' + land.w + ' (보이는 폭 ' + land.W + ')');
    var bd = await page.evaluate(function () { var cs = getComputedStyle(document.getElementById('runner-dlg'), '::backdrop'); return { bg: cs.backgroundColor, img: cs.backgroundImage, font: document.documentElement.getAttribute('data-font') }; });
    ok(bd.bg === 'rgb(9, 10, 20)' && bd.img === 'none', '가로 740×360 (' + bd.font + '): 430 px 기둥 양옆은 #090a14 한 색 — 방 화면이 비치지 않음 (11-15 검증 R-5 · ' + bd.bg + ' · ' + bd.img.slice(0, 24) + ')');
    await page.setViewportSize({ width: 360, height: 740 });
    await page.waitForFunction(function () { var v = RUNNER.live().view; return v && v.H * v.css >= 739; });
    ok(/^jd,ju,dd,du/.test(ins), '입력 기록 jd,ju,dd,du (' + ins + ')');
    await page.touchscreen.tap(g.close.x + g.close.w / 2, g.close.y + g.close.h / 2);
    await page.waitForSelector('#runner-dlg[open]', { state: 'hidden' });
    var after = await page.evaluate(function () { var st = JSON.parse(localStorage.getItem('ppolppol_runner')); return { view: APP.scene.view(), best: st.best, best2: st.best2, last: st.last && st.last.version, focus: document.activeElement && document.activeElement.id }; });
    ok(after.view === 'play' && after.focus === 'btn-machine', '닫기 → 놀이방 그대로 · 오락기로 포커스');
    ok(after.best === 345 && after.last === RUNNER_V && after.best2 >= 0, '옛 최고(best 345)는 그대로 · 새 판 ('  + RUNNER_V + ') 은 best2 로 따로 (runner-2 부터의 최고 — 11-24 runner-3 도 점수 규칙이 같아 이어 간다 · best2 ' + after.best2 + ')');
    var q = await page.evaluate(function () { return { vib: window.__vib || [] }; });
    ok(q.vib.indexOf('12') >= 0 && q.vib.every(function (v) { return v === '12' || v === '[40,30,40]'; }), '진동은 점프 (12) · 부딪힘 ([40,30,40]) 만 — 착지 · 이끼 없음 (11-15 검증 O-5 · ' + q.vib.join(' ') + ')');
    reportErrors(bag, 'R2');
  } finally { await ctx.close(); }
}

/* R3 (R 안에서). 11-15 (검증 R-1 · R-2 · R-7 · R-8): 412×915 @2.625 (진짜 터치 · 픽셀 글꼴) 준비 · 달리는 중 · 결과 판에서 보이는 글 줄마다 Range 왼쪽 × 배율이
 *   정수에서 0.05 안 (글 칸 .rn-snap 을 js 가 기기 px 에 민다). 360×740 @2 옛 기록(runner-1)의 '예전 게임 최고' 줄은 남고 시작이 정수 · 320×568 로 줄여도 그대로 ·
 *   큰 점수 = 기기 px 에 맞춘 24 의 두 배, '1024' 도 한 줄. http (가짜 주소) 에서 서버 시드를 붙잡아 두면 동그라미 둘이 흐리고 탭을 안 받다가, 시드가 오면 밝아진다 */
function RN_STARTS() {   /* 페이지 안: 달리기 창의 보이는 글 줄 시작 (읽어 주기 전용 · 숨은 것은 뺀다) */
  var d = devicePixelRatio, out = [], w = document.createTreeWalker(document.getElementById('runner-dlg'), NodeFilter.SHOW_TEXT);
  for (var n = w.nextNode(); n; n = w.nextNode()) {
    var t = n.textContent.trim(), e = n.parentElement; if (!t || !e || e.closest('[hidden], .sr-only, #toast:not(.show)')) continue;   /* 11-18: 사라진 알림 (창 안으로 옮겨진 채 opacity 0) 의 글은 보이는 글이 아니다 */
    var cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    var rg = document.createRange(); rg.selectNodeContents(n);
    [].forEach.call(rg.getClientRects(), function (r) { if (r.width < 1 || r.height < 1) return; var x = r.left * d; out.push({ t: t, id: (e.closest('[id]') || {}).id || '', off: Math.round(Math.abs(x - Math.round(x)) * 1000) / 1000 }); });
  }
  return { dpr: d, font: document.documentElement.getAttribute('data-font'), state: RUNNER.live() && RUNNER.live().state, runs: out };
}
function RN_BIG() {   /* 페이지 안: 큰 점수에 '1024' 를 넣어 보고 크기 · 한 줄 · 판 넘침을 잰다 (마지막에만 — 화면 글을 바꾼다) */
  var n = document.getElementById('rn-final-n'), b = document.getElementById('rn-final-bn'), ov = document.getElementById('rn-over'), u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fs-u24')) || 24;
  n.textContent = '1024'; b.textContent = '1024';
  var rg = document.createRange(); rg.selectNodeContents(n);
  return { fs: parseFloat(getComputedStyle(n).fontSize), u24: u, best: parseFloat(getComputedStyle(b).fontSize), lines: rg.getClientRects().length, overX: ov.scrollWidth - ov.clientWidth };
}
async function runnerCrisp(br) {
  async function game(w, h, dpr, extra) {
    var ctx = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, locale: 'ko-KR', hasTouch: true, isMobile: true });
    var page = await ctx.newPage(), bag = []; bag.ignored = [];
    watchErrors(page, bag);
    if (useStubs) await page.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') });
    await page.addInitScript({ content: "if (!localStorage.getItem('ppolppol_runner')) localStorage.setItem('ppolppol_runner', JSON.stringify({ v: 1, best: 345, runs: 9, day: '2026-11-10', dayN: 2, last: null }));" });
    if (extra) await extra(page);
    await routeWiki(page, 'ok');
    return { ctx: ctx, page: page, bag: bag };
  }
  async function toRunner(page, url, before) {   /* before(page): 오락기를 누르기 바로 전에 (11-18 R-9) */
    await page.goto(url || INDEX);
    await page.waitForSelector('#name-dialog[open]');
    await page.fill('#name-in', '뚜루'); await page.click('#name-form button[type=submit]');
    await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
    await waitIdle(page);
    await clickSpot(page, '#btn-door');
    await page.waitForFunction(function () { var m = document.getElementById('btn-machine'); return APP.scene.view() === 'play' && m && !m.hidden; }, null, { timeout: 20000 });
    if (before) await before(page);
    await clickSpot(page, '#btn-machine');
    await page.waitForSelector('#runner-dlg[open]');
  }
  function readyHand(page) { return page.waitForFunction(function () { var L = RUNNER.live(); return L && L.state === 'ready' && !document.getElementById('rn-hand').hidden; }, null, { timeout: 15000 }); }
  function crisp(m, label) {
    var far = m.runs.reduce(function (a, r) { return r.off > a.off ? r : a; }, { off: 0, id: '', t: '' });
    ok(m.runs.length > 0 && far.off <= 0.05, label + ': 보이는 글 ' + m.runs.length + '줄 모두 기기 px 에서 시작 (가장 먼 ' + far.off + (far.id ? ' ' + far.id + ' "' + far.t + '"' : '') + ' · ' + m.font + ' @' + m.dpr + ')');
  }
  var A = await game(412, 915, 2.625);
  try {
    await toRunner(A.page); await readyHand(A.page);
    crisp(await A.page.evaluate(RN_STARTS), 'R-1 412×915 @2.625 준비');
    await A.page.touchscreen.tap(100, 360);
    await A.page.waitForFunction(function () { return RUNNER.live().state !== 'ready'; });
    await A.page.waitForTimeout(300);
    var mr = await A.page.evaluate(RN_STARTS);
    if (mr.state === 'run') crisp(mr, 'R-1 412×915 @2.625 달리는 중'); else console.log('   (달리는 중을 재기 전에 판이 끝남: ' + mr.state + ')');
    await A.page.waitForFunction(function () { return RUNNER.live().state === 'over'; }, null, { timeout: 20000 });
    await A.page.waitForTimeout(600);
    var mo = await A.page.evaluate(RN_STARTS);
    crisp(mo, 'R-1 412×915 @2.625 결과 판');
    ok(mo.runs.some(function (r) { return r.id === 'rn-final-old' && /^예전 게임 최고 345$/.test(r.t); }) && mo.runs.some(function (r) { return r.id === 'rn-final-n'; }), "결과 판에 큰 점수 · '예전 게임 최고 345' 줄 (2.625)");
    var b1 = await A.page.evaluate(RN_BIG);
    ok(Math.abs(b1.fs - 2 * b1.u24) < 0.01 && b1.fs >= 2 * b1.best && b1.lines === 1 && b1.overX <= 0, 'R-7 큰 점수 = 기기 px 에 맞춘 24 의 두 배 (' + b1.fs + 'px · 최고 ' + b1.best + 'px) · 1024 도 한 줄 · 판 가로 넘침 없음 (2.625)');
    reportErrors(A.bag, 'R3 412');
  } finally { await A.ctx.close(); }
  var B = await game(360, 740, 2);
  try {
    await toRunner(B.page); await readyHand(B.page);
    /* R-3: 달리다 위 '닫기' 로 닫은 판 — 조개는 받되 따로 뜨는 알림 글 없음 (quiet), 위 조개 칸 수만 바뀐다 */
    await B.page.evaluate(function () { window.__earn = []; var f = APP.earnFromPlay; Object.defineProperty(APP, 'earnFromPlay', { configurable: true, value: function (r, o) { var n = f.apply(this, arguments); window.__earn.push({ quiet: !!(o && o.quiet), n: n }); return n; } }); });
    await B.page.touchscreen.tap(90, 300);
    await B.page.waitForFunction(function () { return RUNNER.live().state === 'run'; });
    await B.page.waitForTimeout(300);
    var cb = await B.page.evaluate(function () { var r = document.getElementById('rn-close').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, state: RUNNER.live().state }; });
    await B.page.touchscreen.tap(cb.x, cb.y);
    await B.page.waitForSelector('#runner-dlg[open]', { state: 'hidden' });
    var q3 = await B.page.evaluate(function () { var t = document.getElementById('toast'), st = JSON.parse(localStorage.getItem('ppolppol_runner')); return { earn: window.__earn, toast: t && t.classList.contains('show') ? t.textContent : '', chip: (document.getElementById('bag-n') || {}).textContent, shells: APP.state.user && APP.state.user.shells, end: st.last && st.last.end }; });
    ok(cb.state === 'run' && q3.end === 'quit' && q3.earn.length === 1 && q3.earn[0].quiet && q3.earn[0].n >= 2 && !/^조개 \d+개 · 이제/.test(q3.toast) && q3.chip === String(q3.shells), "R-3 달리다 '닫기' 로 닫은 판: 조개 알림 글 없음 (quiet) · 위 조개 칸 수는 바뀜 (" + JSON.stringify(q3) + ')');
    await clickSpot(B.page, '#btn-machine'); await B.page.waitForSelector('#runner-dlg[open]'); await readyHand(B.page);
    await B.page.touchscreen.tap(90, 300);
    await B.page.waitForFunction(function () { return RUNNER.live().state === 'over'; }, null, { timeout: 20000 });
    await B.page.waitForTimeout(600);
    var m2 = await B.page.evaluate(RN_STARTS), old = m2.runs.filter(function (r) { return r.id === 'rn-final-old'; });
    ok(old.length === 1 && old[0].t === '예전 게임 최고 345' && old[0].off < 0.01, "R-2 360×740 @2 옛 기록: '예전 게임 최고 345' 줄은 보이고 시작이 기기 px 정수 (" + JSON.stringify(old) + ')');
    crisp(m2, 'R-1 360×740 @2 결과 판');
    await B.page.setViewportSize({ width: 320, height: 568 });
    await B.page.waitForFunction(function () { return document.getElementById('runner-dlg').clientWidth === 320; });
    await B.page.waitForTimeout(200);
    crisp(await B.page.evaluate(RN_STARTS), 'R-1 320×568 @2 로 줄인 뒤 결과 판 (fit 이 다시 맞춤)');
    var b2 = await B.page.evaluate(RN_BIG);
    ok(b2.lines === 1 && b2.overX <= 0 && b2.fs >= 2 * b2.best, 'R-7 320×568 @2: 큰 점수 1024 도 한 줄 · 판 가로 넘침 없음 (' + b2.fs + 'px)');
    reportErrors(B.bag, 'R3 360');
  } finally { await B.ctx.close(); }
  var O = 'http://ppolppol.example', release = null, gate = new Promise(function (r) { release = r; });
  var C = await game(360, 740, 2, async function (page) {
    /* 이 쪽에서만: 달리기가 서버 시드를 기다리는 2 초를 늘려 시드를 붙잡아 둔다 (느린 기계에서도 기다리는 동안을 본다) */
    await page.addInitScript({ content: "(function () { var st = window.setTimeout; window.setTimeout = function (f, ms) { if (ms === 2000) ms = 30000; return st.apply(window, [f, ms].concat([].slice.call(arguments, 2))); }; })();" });
    await routeRepo(page, O);
    await page.route(O + '/api/runner/**', async function (route) {
      var p = new URL(route.request().url()).pathname.replace(/^.*\/api\/runner\//, '');
      if (p === 'seed') { await gate; return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'tok', seed: 4242, night: false, week: '2026-W46', v: 'runner-3' }) }); }
      return route.fulfill(p === 'top' ? { status: 200, contentType: 'application/json', body: '{"ok":true,"top":[]}' } : { status: 404, contentType: 'application/json', body: '{}' });
    });
  });
  try {
    await toRunner(C.page, O + '/index.html');
    var PADS = function () { var c = document.getElementById('rn-ctrls'), L = RUNNER.live(); return { msg: document.getElementById('rn-msg').textContent, state: L && L.state, inputs: L ? L.inputs.length : -1, wait: c.classList.contains('rn-wait'), op: [getComputedStyle(document.getElementById('rn-jump')).opacity, getComputedStyle(document.getElementById('rn-duck')).opacity], hand: !document.getElementById('rn-hand').hidden, anim: document.getElementById('rn-jump').getAnimations().length + document.getElementById('rn-duck').getAnimations().length }; };
    var p0 = await C.page.evaluate(PADS);
    ok(/고르는/.test(p0.msg) && p0.state === 'ready' && p0.wait && p0.op[0] === '0.5' && p0.op[1] === '0.5' && !p0.hand && p0.anim === 0, 'R-8 서버 시드를 기다리는 동안: 동그라미 둘이 흐리게 (0.5 · 깜빡임 없이) · 손 그림 없음 · 글 없음 (' + JSON.stringify(p0) + ')');
    await C.page.touchscreen.tap(90, 300); await C.page.waitForTimeout(150);
    var p1 = await C.page.evaluate(PADS);
    ok(p1.state === 'ready' && p1.inputs === 0 && p1.wait, 'R-8 기다리는 동안 왼쪽 반 톡은 출발하지 않음 · 흐린 채 (' + JSON.stringify(p1) + ')');
    release();
    await readyHand(C.page);
    var p2 = await C.page.evaluate(PADS);
    ok(/출발/.test(p2.msg) && !p2.wait && p2.op[0] === '1' && p2.op[1] === '1' && p2.hand, 'R-8 시드가 오면 다시 밝게 · 손 그림 (' + JSON.stringify(p2) + ')');
    reportErrors(C.bag, 'R3 http');
  } finally { release(); await C.ctx.close(); }
  /* 5차 검증: 배포 판 (http) 결과 판의 순위 칸 (닉네임 · 기록 올리기 · 알림 · 순위 10 · 저장 안내) 도 기기 px 에서 시작 — file:// 에선 이 칸이 안 보인다. 412×915 @2.625 */
  var TOP = [];
  for (var ti = 1; ti <= 10; ti++) TOP.push({ rank: ti, nick: ['뚜루', '해초', '조약돌', '물방울', '꼬마게', '바다별', '모래', '파도', '진주', '소라'][ti - 1], score: 900 - ti * 37 });
  var D = await game(412, 915, 2.625, async function (page) {
    await routeRepo(page, O);
    await page.route(O + '/api/runner/**', function (route) {
      var p = new URL(route.request().url()).pathname.replace(/^.*\/api\/runner\//, '');
      if (p === 'seed') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, token: 'tok', seed: 4242, night: false, week: '2026-W46', v: 'runner-3' }) });
      if (p === 'top') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, top: TOP }) });
      return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
    });
  });
  try {
    /* 11-18 (R-9): 알림이 떠 있는 채 달리기 창이 열리면 알림이 창 안 (최상층) 으로 옮겨진다 — 옮긴 자리에서도 글 시작이 기기 px (app.js raiseToast 가 다시 맞춘다).
       첫날 선물 알림 (자기소개 말풍선 2.8 s 뒤) 이 떠 있을 때 오락기를 누른 것과 같다: CI 에선 그 때가 가끔 겹쳤고, 겹친 판에서 이 검사가 사라진 알림 글까지 재다가 한 번 멈췄다
       (64a36e8 — '가장 먼 0.5 toast "3"'). 때에 맡기지 않게: 첫 알림이 지나간 뒤, 창이 열리는 바로 그 순간에 선물 알림을 한 번 더 띄운다 */
    await toRunner(D.page, O + '/index.html', async function (page) {
      await page.waitForFunction(function () { var u = APP.state.user, t = document.getElementById('toast'); return u && u.giftDay && !u.giftTell && !t.classList.contains('show'); }, null, { timeout: 20000 });
      await page.evaluate(function () {
        var o = HTMLDialogElement.prototype.showModal;
        HTMLDialogElement.prototype.showModal = function () {
          if (this.id === 'runner-dlg') { HTMLDialogElement.prototype.showModal = o; APP.state.user.giftDay = ''; APP.dailyGift(); }
          return o.apply(this, arguments);
        };
      });
    });
    var TOAST_DIAG = function () {   /* 알림 안의 자리 (기기 px): 글 줄 · 조개 그림 · 틈 — 어긋나면 어디서 어긋났는지 로그에 남게 */
      var t = document.getElementById('toast'), d = devicePixelRatio, r3 = function (v) { return Math.round(v * 1000) / 1000; }, runs = [], w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
      for (var n = w.nextNode(); n; n = w.nextNode()) { var e = n.parentElement; if (!n.textContent.trim()) continue; var rg = document.createRange(); rg.selectNodeContents(n); [].forEach.call(rg.getClientRects(), function (r) { runs.push([n.textContent.trim().slice(0, 6), e.className || e.id, r3(r.left * d), r3(r.width * d), getComputedStyle(e).position]); }); }
      var ic = t.querySelector('.shell-ico'), am = t.querySelector('.shell-amt'), ir = ic && ic.getBoundingClientRect(), ar = am && am.getBoundingClientRect(), ics = ic && getComputedStyle(ic), tr = t.getBoundingClientRect(), tc = getComputedStyle(t);
      return { inside: !!t.closest('#runner-dlg'), show: t.classList.contains('show'), text: t.textContent, left: r3(tr.left), snap: t.style.translate || '', box: [r3(tr.left * d), r3(tr.width * d)], pad: tc.paddingLeft, bord: tc.borderLeftWidth, fs: tc.fontSize, ff: tc.fontFamily.slice(0, 10),
        font9: document.fonts.check(tc.fontSize + ' Galmuri9'), runs: runs,
        ico: ic ? { x: r3(ir.left * d), w: r3(ir.width * d), m: ics.marginLeft + ' ' + ics.marginRight, disp: ics.display, done: ic.complete, nat: ic.naturalWidth, src: String(ic.getAttribute('src')).slice(0, 40) } : null,
        amt: am ? { x: r3(ar.left * d), w: r3(ar.width * d), gap: getComputedStyle(am).gap, disp: getComputedStyle(am).display, kids: am.children.length } : null };
    };
    var mt = await D.page.evaluate(RN_STARTS), tt = await D.page.evaluate(TOAST_DIAG);
    var tr9 = mt.runs.filter(function (r) { return r.id === 'toast'; });
    ok(tt.inside && tt.show && /선물/.test(tt.text) && tr9.length >= 3, 'R-9 떠 있던 알림은 열린 달리기 창 안으로 옮겨져 그대로 보인다 (' + JSON.stringify(tt) + ' · 글 ' + tr9.length + '줄)');
    crisp({ runs: tr9, font: mt.font, dpr: mt.dpr }, 'R-9 412×915 @2.625 달리기 창 안으로 옮겨진 알림');   /* 알림 글만 — 창의 글은 준비가 끝난 뒤 아래에서 잰다 */
    await D.page.waitForTimeout(700);
    var tt2 = await D.page.evaluate(TOAST_DIAG); console.log('   R-9 0.7 s 뒤: ' + JSON.stringify({ runs: tt2.runs, ico: tt2.ico, amt: tt2.amt, show: tt2.show }));
    await readyHand(D.page);
    await D.page.touchscreen.tap(100, 360);
    await D.page.waitForFunction(function () { return RUNNER.live().state === 'over'; }, null, { timeout: 20000 });
    await D.page.waitForFunction(function () { var o = document.getElementById('rn-top10'); return o && !o.hidden && o.children.length === 10; }, null, { timeout: 8000 });
    await D.page.waitForTimeout(600);
    var md = await D.page.evaluate(RN_STARTS), net = md.runs.filter(function (r) { return /^rn-(nick|submit|top10|net)/.test(r.id) || r.t === '닉네임' || /저장해|새로 시작해/.test(r.t); });
    ok(net.length >= 33, '순위 칸 글이 보인다 (' + net.length + '줄: 닉네임 · 기록 올리기 · 순위 10 × 3 · 저장 안내)');
    crisp(md, 'R-1 412×915 @2.625 배포 판 결과 판 (순위 칸 포함)');
    reportErrors(D.bag, 'R3 http 순위');
  } finally { await D.ctx.close(); }
}

/* R. 다락방 달리기 (js/runner.js): 놀이방 문(#btn-door) → 놀이방 → 오락기(#btn-machine, 8물결) → 6초 스크립트 탭 → 부딪힘 또는 닫기 → 저장된 판의 simulate() 점수 = 화면 점수.
 *   SwiftShader(WebGL 강제, look-shots 와 같은 인자) · 360×740 @2x · 스크린샷 tests/evidence/runner-{start,mid,over}.png
 *   실제 판 기록은 tests/evidence/runner-live-run.json 에 남겨 node tools/test-runner.js 가 다시 시뮬한다. */
/* 11-24 runner-3: RUNNER.probeArt (실제 drawOct · drawObs 로 하나만 그린 보이는 픽셀) 를 시뮬 부딪힘 칸과 잰다 — 페이지 안에서 돈다.
   maxOut = 칸 밖 픽셀이 칸에서 떨어진 가장 먼 거리 (체비쇼프 px) · cover = 칸 안 칸 중 보이는 픽셀 비율 (거미줄은 그물이라 아래 끝만 · 천장까지 실은 뺀다) */
function artMeasure() {
  function M(what, o) {
    var r = RUNNER.probeArt(what, o), B = r.box, set = {};
    r.px.forEach(function (p) { set[p[0] + ',' + p[1]] = 1; });
    function dist(x, h) { return Math.min.apply(null, B.map(function (b) { return Math.max(Math.max(b[0] - x, 0, x - (b[1] - 1)), Math.max(b[2] - h, 0, h - (b[3] - 1))); })); }
    var maxOut = 0; r.px.forEach(function (p) { maxOut = Math.max(maxOut, dist(p[0], p[1])); });
    var cells = 0, filled = 0; B.forEach(function (b) { for (var x = b[0]; x < b[1]; x++) for (var h = b[2]; h < Math.min(b[3], what === 'web' ? b[2] + 10 : 999); h++) { cells++; if (set[x + ',' + h]) filled++; } });
    return { what: what, f: o && o.f != null ? o.f : null, y: o && o.y, n: r.px.length, maxOut: maxOut, cover: +(filled / Math.max(1, cells)).toFixed(3) };
  }
  var L = [M('stand', {}), M('land', {}), M('air', { y: 20 }), M('duck', {}), M('hit', {})];
  [1, 2, 3].forEach(function (f) { L.push(M('stand', { f: f })); });
  ['crate', 'crate2', 'candle', 'books', 'web', 'rain', 'moss'].forEach(function (k) { L.push(M(k)); });
  return L;
}
/* 봐주는 몫: 문어 다리 끝 4 px (걸음 칸에서 흔들리는 다리 끝 6) · 촛불 끝 3 px · 빗방울 4 px · 그 밖 0. 칸 안의 보이는 몸: 둥근 머리를 네모 칸에 담아 75 % 이상 (거미줄 그물 · 물웅덩이 빗방울 칸은 성기게) */
var ARTLIM = { _: { out: 4, cover: 0.75 }, stand: { out: 6, cover: 0.75 }, crate: { out: 0, cover: 0.95 }, crate2: { out: 0, cover: 0.95 }, books: { out: 0, cover: 0.85 },
  candle: { out: 3, cover: 0.8 }, web: { out: 0, cover: 0.3 }, rain: { out: 4, cover: 0.5 }, moss: { out: 0, cover: 0.7 } };   /* 물웅덩이: 칸 = 웅덩이 + 튀는 물 (높이 0..2), 위에서 떨어지는 빗방울 (높이 3..6) 은 넘어도 된다 */

async function scenarioRunner() {
  console.log('\n== R. 다락방 달리기 (같이 놀기)');
  var EVD = path.join(ROOT, 'tests/evidence'); fs.mkdirSync(EVD, { recursive: true });
  var br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    var ctx = await br.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', colorScheme: 'light' });
    var page = await ctx.newPage(), bag = []; bag.ignored = [];
    watchErrors(page, bag);
    if (useStubs) await page.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') });
    await routeWiki(page, 'ok');
    await page.goto(INDEX);
    await page.waitForSelector('#name-dialog[open]');
    await page.fill('#name-in', '뚜루'); await page.click('#name-form button[type=submit]');
    await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
    await page.waitForTimeout(600);
    must(await page.$('#scene #btn-door'), '장면에 놀이방 문 (#btn-door)');
    /* 8물결: 다락 안 놀이방 문 → 놀이방 → '다락방 달리기' 오락기 (#btn-machine) → 달리기 창 */
    await clickSpot(page, '#btn-door');
    await page.waitForFunction(function () { var m = document.getElementById('btn-machine'); return APP.scene.view() === 'play' && m && !m.hidden; }, null, { timeout: 20000 });
    await clickSpot(page, '#btn-machine');
    await page.waitForSelector('#runner-dlg[open]');
    await page.waitForTimeout(400);
    var info = await page.evaluate(function () {
      var cv = document.getElementById('rn-cv'), r = cv.getBoundingClientRect(), L = RUNNER.live();
      var b = [].map.call(document.querySelectorAll('#runner-dlg button:not([hidden])'), function (x) { var q = x.getBoundingClientRect(); return q.width && q.height ? Math.min(q.width, q.height) : 99; });
      return { w: r.width, h: r.height, cw: cv.width, ch: cv.height, dpr: devicePixelRatio, focus: document.activeElement && document.activeElement.id, state: L.state, sprites: L.sprites, phase: L.phase, season: L.season, minBtn: Math.min.apply(null, b), docW: document.documentElement.scrollWidth };
    });
    console.log('   start:', JSON.stringify(info));
    ok(info.state === 'ready' && info.focus === 'rn-cv', '준비 상태 · 캔버스에 포커스');
    ok(info.w >= 360 && info.h >= 740 && info.cw <= 192 && Number.isInteger(Math.round(info.w * info.dpr) / info.cw) && Math.round(info.w * info.dpr) % info.cw === 0, '11-15 캔버스가 창을 꽉 채움 · 아트 px 정수 배 (' + info.cw + '×' + info.ch + ' 아트 px, ' + (info.w * info.dpr / info.cw) + '×)');
    ok(info.sprites === 'bake', '11-18 문어 스프라이트 = 다락 3D 문어를 그대로 구움 (bake)');
    /* 11-18 6차: 상태별 구운 그림 — 크기 (스펙 §7 표 ±2) · 알파 0/255 · 같은 상태 칸은 한 상자 */
    var spr = await page.evaluate(function () {
      var S = RUNNER.sprites(), out = { src: S.src, gw: S.gw, st: {} };
      ['run', 'jump', 'land', 'duck', 'hit', 'idle'].forEach(function (k) {
        var fr = S[k], semi = 0, sizes = fr.map(function (c) { return c.width + 'x' + c.height; });
        fr.forEach(function (c) { var d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (var i = 3; i < d.length; i += 4) if (d[i] !== 0 && d[i] !== 255) semi++; });
        var c0 = fr[0], d0 = c0.getContext('2d').getImageData(0, c0.height - 1, c0.width, 1).data, foot = 0; for (var j = 3; j < d0.length; j += 4) if (d0[j]) foot++;
        out.st[k] = { n: fr.length, w: c0.width, h: c0.height, same: sizes.every(function (z) { return z === sizes[0]; }), semi: semi, foot: foot };
      });
      return out;
    });
    console.log('   sprites:', JSON.stringify(spr));
    var SPEC = { run: [32, 23], jump: [30, 25], land: [35, 20], duck: [38, 15], hit: [32, 23], idle: [32, 23] }, MEAS = { land: [38, 21], duck: [40, 13] };   /* 착지는 잰 크기 (스펙의 ≈ 표보다 3 px 넓다: 외곽선 1 px 씩) · 숙이기는 11-18 리드: sq y 0.36 → 거미줄 아래로 (보고서) */
    Object.keys(SPEC).forEach(function (k) {
      var e = MEAS[k] || SPEC[k], g = spr.st[k];
      ok(g && Math.abs(g.w - e[0]) <= 2 && Math.abs(g.h - e[1]) <= 2 && g.same && g.semi === 0 && (k !== 'run' || g.n === 4), '11-18 문어 ' + k + ' ' + (g && g.w + '×' + g.h) + ' (기준 ' + e.join('×') + ' ±2) · 알파 0/255 · 칸 ' + (g && g.n));
    });
    var webLo = await page.evaluate(function () { return RUNNER.KINDS.web.lo; });   /* 거미줄 그림 아래 끝 = 바닥 위 lo px (그림 맨 아래 줄은 바닥선 위 lo + 1 번째 줄) */
    ok(spr.st.duck.h <= webLo, '11-18 숙인 문어 꼭대기가 거미줄 그림 아래 끝보다 1 px 넘게 아래 (숙이기 높이 ' + spr.st.duck.h + ' ≤ ' + webLo + ' — 겹친 줄 0, 빈 줄 ' + (webLo - spr.st.duck.h + 1) + ')');
    /* 11-24 runner-3 (주인: "캐릭터 크기를 늘리는 바람에 장애물 부딪히는 게 싱크가 안 맞게"): 실제 그리기 함수로 그린 보이는 픽셀 ↔ 시뮬 부딪힘 칸.
       문어 (서기 · 걸음 칸 넷 · 착지 · 뛰기 · 숙이기 · 부딪힘) 와 장애물 마다: 칸 밖으로 나간 픽셀은 가장자리 몇 px 까지만 (봐주는 몫) · 칸 안은 대부분 보이는 몸 */
    var art = await page.evaluate(artMeasure);
    console.log('   그림 ↔ 판정: ' + art.map(function (r) { return r.what + (r.f != null ? r.f : '') + ' 밖 ' + r.maxOut + ' · 찬 ' + r.cover; }).join(' | '));
    art.forEach(function (r) {
      var lim = ARTLIM[r.what] || ARTLIM._;
      ok(r.n > 0 && r.maxOut <= lim.out && r.cover >= lim.cover, '11-24 ' + r.what + (r.f != null ? ' 걸음 ' + r.f : '') + (r.y ? ' 높이 ' + r.y : '') + ': 보이는 픽셀이 부딪힘 칸에서 ' + r.maxOut + ' px 안 (≤ ' + lim.out + ') · 칸의 ' + Math.round(r.cover * 100) + ' % 가 보이는 몸 (≥ ' + Math.round(lim.cover * 100) + ' %)');
    });
    ok(spr.st.idle.foot > 0 && spr.st.duck.foot > 0, '11-18 발이 그림 맨 아래 줄에 닿음 (idle ' + spr.st.idle.foot + ' · duck ' + spr.st.duck.foot + ' px)');
    await page.evaluate(function () {   /* 그리기 호출 엿보기: 문어 그림은 제 크기 그대로(인자 3 개) · 정수 자리 */
      var cx = document.getElementById('rn-cv').getContext('2d'), o = cx.drawImage; window.__octDraws = [];
      cx.drawImage = function (img) { if (img && img.octKey) { var L = RUNNER.live(); window.__octDraws.push({ k: img.octKey, n: arguments.length, x: arguments[1], y: arguments[2], foot: arguments[2] + img.height - 1, want: L.view.G - 1 - Math.floor(L.y / 256), st: L.state }); } return o.apply(this, arguments); };   /* 11-24: 발 줄 = 높이 0 의 줄 (장애물 아랫줄) − 높이 */
    });
    ok(info.minBtn >= 44, '보이는 버튼 ≥ 44px (' + info.minBtn + ')');
    ok(info.docW <= 360, '가로 스크롤 없음');
    await page.screenshot({ path: path.join(EVD, 'runner-start.png') });

    /* 6초 스크립트 탭: 처음 셋은 Playwright 실제 입력(스페이스·점프 버튼 포인터), 그 뒤는 페이지 안 자동 조종이 실제 keydown/keyup 을 캔버스에 보낸다 */
    var t0 = Date.now();
    await page.keyboard.down(' '); await page.waitForTimeout(90); await page.keyboard.up(' ');
    await page.waitForTimeout(600);
    var jb = await (await page.$('#rn-jump')).boundingBox();
    await page.mouse.move(jb.x + jb.width / 2, jb.y + jb.height / 2); await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.up();
    await page.evaluate(function () {
      var cv = document.getElementById('rn-cv'), busy = 0, ducking = false;
      function key(type, k) { cv.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true, cancelable: true })); }
      window.__rnPilot = setInterval(function () {
        var L = RUNNER.live(); if (!L || L.state !== 'run') { clearInterval(window.__rnPilot); return; }
        var X = RUNNER.C.OCT_X + RUNNER.C.OCT_W, sp = L.speed / 256, near = null;
        L.obs.forEach(function (o) { if (o.k !== 'moss' && o.x + o.w > RUNNER.C.OCT_X && (!near || o.x < near.x)) near = o; });
        if (ducking && (!near || near.k !== 'web')) { key('keyup', 'ArrowDown'); ducking = false; }
        if (!near || Date.now() < busy) return;
        var d = near.x - X;
        if (near.k === 'web') { if (d < 12 * sp && !ducking) { key('keydown', 'ArrowDown'); ducking = true; } return; }
        var hold = { crate: 60, candle: 200, books: 220, crate2: 220, rain: 240 }[near.k] || 120, lead = { candle: 7, crate: 9 }[near.k] || 10;
        if (L.ground && d < lead * sp && d > -4) { key('keydown', ' '); busy = Date.now() + hold + 120; setTimeout(function () { key('keyup', ' '); }, hold); }
      }, 16);
    });
    await page.waitForTimeout(Math.max(0, 1500 - (Date.now() - t0)));
    if ((await page.evaluate(function () { return RUNNER.live().state; })) === 'run') await page.screenshot({ path: path.join(EVD, 'runner-mid.png') });
    await page.waitForTimeout(Math.max(0, 3200 - (Date.now() - t0)));
    if ((await page.evaluate(function () { var L = RUNNER.live(); return L.state === 'run' && L.obs.length >= 2; }))) await page.screenshot({ path: path.join(EVD, 'runner-mid.png') });
    var rest = 6000 - (Date.now() - t0); if (rest > 0) await page.waitForFunction(function () { return RUNNER.live().state === 'over'; }, null, { timeout: rest }).catch(function () {});
    var midObs = await page.evaluate(function () { clearInterval(window.__rnPilot); return RUNNER.live().ticks; });
    var od = await page.evaluate(function () { var D = window.__octDraws || [], seen = {}; D.forEach(function (d) { seen[d.k] = (seen[d.k] || 0) + 1; }); var run = D.filter(function (d) { return d.st === 'run' || d.st === 'over'; }); return { n: D.length, bad: D.filter(function (d) { return d.n !== 3 || d.x !== Math.round(d.x) || d.y !== Math.round(d.y); }).length, seen: seen, feet: run.length, feetBad: run.filter(function (d) { return d.foot !== d.want; }).length }; });
    ok(od.feet > 10 && od.feetBad === 0, '11-24 달리는 동안 문어 발 줄 = 바닥선 − 높이 (장애물 아랫줄과 같은 줄) · ' + od.feet + '번 중 어긋남 ' + od.feetBad);
    ok(od.n > 20 && od.bad === 0 && od.seen.run > 0, '11-18 문어 그리기 ' + od.n + '번 모두 제 크기 · 정수 자리 (상태별 ' + JSON.stringify(od.seen) + ')');
    var ended = await page.evaluate(function () { return RUNNER.live().state; });
    if (ended !== 'over') { await page.click('#rn-close'); await page.waitForSelector('#runner-dlg[open]', { state: 'hidden' }); }
    else await page.waitForTimeout(600);
    var res = await page.evaluate(function () {
      var st = JSON.parse(localStorage.getItem('ppolppol_runner') || 'null'), run = st && st.last;
      var shown = document.getElementById('rn-score').textContent;
      var sim = run && RUNNER.simulate(run.seed, run.inputs, { night: run.night, until: run.end === 'hit' ? null : run.ticks });
      return { run: run, best: st && st.best2, shown: shown, sim: sim, verify: run ? RUNNER.verify(run) : false, focus: document.activeElement && document.activeElement.id };
    });
    console.log('   run: end=' + (res.run && res.run.end) + ' ticks=' + (res.run && res.run.ticks) + ' inputs=' + (res.run && res.run.inputs.length) + ' saved=' + (res.run && res.run.score) + ' shown=' + res.shown + ' sim=' + JSON.stringify(res.sim) + ' (6초 동안 ' + midObs + ' 틱)');
    must(res.run && res.run.version === RUNNER_V && res.run.inputs.length >= 2, 'localStorage ppolppol_runner 에 판 기록 (seed·inputs·score·version)');
    ok(res.sim.score === res.run.score && String(res.sim.score) === res.shown, 'simulate() 점수 = 저장 점수 = 화면 점수 (' + res.shown + ')');
    ok(res.verify, 'RUNNER.verify(기록) 통과');
    ok(res.best >= res.run.score, '최고 기록 저장');
    if (ended !== 'over') ok(res.focus === 'btn-machine', '닫으면 오락기(놀이방)로 포커스가 돌아감');
    fs.writeFileSync(path.join(EVD, 'runner-live-run.json'), JSON.stringify(Object.assign({ displayed: res.shown }, res.run), null, 1));

    /* 게임 오버 화면: 입력 없이 한 판 (첫 상자에 부딪힘) */
    if (ended === 'over') await page.click('#rn-again'); else await clickSpot(page, '#btn-machine');
    await page.waitForFunction(function () { return RUNNER.live() && RUNNER.live().state === 'ready'; });
    /* 11-15 5차 (주인 답 a): 준비 · 쉬는 중에 들판에 뜬 문장 없음 — 손 그림 · 동그라미 · (쉴 땐) 일시정지 그림. 위 최고 = 왕관 그림 + 수 */
    var rnSeen = function () {
      return page.evaluate(function () {
        function shown(e) { var r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && !e.closest('[hidden], .sr-only') && getComputedStyle(e).visibility !== 'hidden'; }
        var words = [].filter.call(document.querySelectorAll('#runner-dlg *'), function (e) { return shown(e) && !e.closest('#toast') && [].some.call(e.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); }); })   /* 11-23: 들판의 글만 — 창이 열릴 때 떠 있던 알림 (#toast) 은 창 안으로 옮겨져 잠깐 보이는 것이 맞다 (R-9). 부팅 2.5 s 뒤의 오늘 선물이 앞 판을 닫은 틈에 뜨면 여기 잡혔다 (CI 37eb9b0) */
          .map(function (e) { return e.textContent.trim(); }).filter(function (t) { return !/^\d+$/.test(t) && t !== '닫기'; });
        var hb = document.querySelector('.rn-hud-best');
        return { state: RUNNER.live().state, words: words, hand: shown(document.getElementById('rn-hand')), pause: shown(document.getElementById('rn-pause')), msg: document.getElementById('rn-msg').textContent,
          crown: !!(hb && hb.querySelector('svg') && shown(hb.querySelector('svg'))), best: document.getElementById('rn-best').textContent };
      });
    };
    var rs = await rnSeen();
    ok(rs.state === 'ready' && rs.words.length === 0 && rs.hand && !rs.pause && /출발/.test(rs.msg), '달리기 준비: 보이는 문장 없음 · 손 그림 · 안내는 읽어 주기만 (' + JSON.stringify(rs.words) + ')');
    ok(rs.crown && /^\d+$/.test(rs.best), '달리기 위: 최고 = 왕관 그림 + 수 (' + rs.best + ')');
    await page.focus('#rn-cv'); await page.keyboard.press(' ');
    await page.evaluate(function () { Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return true; } }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; });
    rs = await rnSeen();
    if (rs.state === 'pause') {
      ok(rs.words.length === 0 && rs.pause && rs.hand && /쉬는/.test(rs.msg), '달리기 쉬는 중: 보이는 문장 없음 · 일시정지 그림 · 손 그림 (' + JSON.stringify(rs.words) + ')');
      await page.focus('#rn-cv'); await page.keyboard.press(' ');
    } else console.log('   (쉬기 전에 부딪힘 — 쉬는 중 검사는 건너뜀: ' + rs.state + ')');
    await page.evaluate(function () { var t = document.getElementById('toast'); if (t) t.classList.remove('show'); });   /* 앞 판의 알림은 지우고 이번 판만 본다 */
    await page.waitForFunction(function () { return RUNNER.live().state === 'over'; }, null, { timeout: 15000 });
    await page.waitForTimeout(700);
    var rc = await page.evaluate(function () {
      var row = document.getElementById('rn-final-shell'), t = document.getElementById('toast');
      return { shell: !row.hidden && !!row.querySelector('img') && row.getBoundingClientRect().height > 0, n: document.getElementById('rn-shell-n').textContent, toast: t && t.classList.contains('show') ? t.textContent : '',
        crown: !!document.querySelector('#rn-final-best svg'), score: document.getElementById('rn-final-n').textContent, sr: document.getElementById('rn-final-sr').textContent };
    });
    ok(rc.shell && /^\+\d+$/.test(rc.n) && rc.crown, "달리기 결과 판: 조개 그림 + '" + rc.n + "' · 왕관 그림 + 최고");
    ok(!/조개/.test(rc.toast), '달리기 결과: 따로 뜨는 조개 알림 없음 (판 안으로) (' + rc.toast + ')');
    ok(new RegExp('^' + rc.score + '만큼 달렸어').test(rc.sr), '달리기 결과 읽어 주기 = 예전 문장 (' + rc.sr + ')');
    var ov = await page.evaluate(function () {
      var st = JSON.parse(localStorage.getItem('ppolppol_runner')), run = st.last;
      return { final: document.getElementById('rn-final').textContent, best: document.getElementById('rn-final-bn').textContent, crown: !!document.querySelector('#rn-final-best svg'), again: document.activeElement && document.activeElement.id, shown: document.getElementById('rn-score').textContent, sim: RUNNER.simulate(run.seed, run.inputs, { night: run.night }).score, saved: run.score, end: run.end };
    });
    console.log('   over:', JSON.stringify(ov));
    ok((await page.textContent('#rn-again')) === '다시' && (await page.textContent('#rn-stop')) === '닫기', '게임 오버: "다시" / "닫기" (11-15)');
    ok(ov.again === 'rn-again' && ov.crown && /^\d+$/.test(ov.best), '게임 오버: 최고 기록 표시 (11-15 5차: 왕관 그림 + 수) · "다시" 에 포커스');
    ok(ov.end === 'hit' && ov.sim === ov.saved && String(ov.sim) === ov.shown, '부딪힌 판도 재시뮬 점수 = 화면 점수 (' + ov.shown + ')');
    await page.screenshot({ path: path.join(EVD, 'runner-over.png') });
    await page.click('#rn-stop');
    await page.waitForSelector('#runner-dlg[open]', { state: 'hidden' });
    /* 11-18: 미용실 색 (파랑) 이면 구운 몸의 가장 흔한 색이 그 색의 문어 램프 */
    var blue = await page.evaluate(function () {
      var was = APP.scene.color(); APP.scene.setColor('#3b6fd8', { still: true });
      var S = RUNNER.sprites(), c = S.run[0], d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = {}, top = null;
      for (var i = 0; i < d.length; i += 4) if (d[i + 3]) { var h = '#' + [d[i], d[i + 1], d[i + 2]].map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join(''); n[h] = (n[h] || 0) + 1; if (!top || n[h] > n[top]) top = h; }
      var ramp = (APP.scene.palette().filter(function (r) { return r.name === 'oct'; })[0] || { colors: [] }).colors.map(function (x) { return String(x).toLowerCase(); });
      APP.scene.setColor(was, { still: true });
      return { src: S.src, top: top, ramp: ramp, back: RUNNER.sprites().src };
    });
    ok(blue.src === 'bake' && blue.ramp.indexOf(blue.top) >= 0, '11-18 파랑 몸색으로 구우면 가장 흔한 색 ' + blue.top + ' = 문어 램프 ' + JSON.stringify(blue.ramp));
    reportErrors(bag, 'R');
    await ctx.close();
    await runnerTouch(br);
    await runnerCrisp(br);
    /* 11-24: 3D 가 없을 때 그린 문어 ('drawn') 도 같은 부딪힘 칸에 맞는다 */
    var c2d = await br.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR' }), p2d = await c2d.newPage();
    await p2d.goto(INDEX + '?dev=0&intro=0&scene=2d'); await p2d.waitForFunction(function () { return window.RUNNER && RUNNER.probeArt; }, null, { timeout: 30000 });
    var art2 = await p2d.evaluate(function (src) { var f = eval('(' + src + ')'); return { src: RUNNER.sprites().src, L: f() }; }, artMeasure.toString());
    console.log('   그림 ↔ 판정 (2D 그린 문어): ' + art2.L.filter(function (r) { return !RUNNER_KINDS[r.what]; }).map(function (r) { return r.what + (r.f != null ? r.f : '') + ' 밖 ' + r.maxOut + ' · 찬 ' + r.cover; }).join(' | '));
    ok(art2.src === 'drawn' && art2.L.every(function (r) { var lim = ARTLIM[r.what] || ARTLIM._; return r.n > 0 && r.maxOut <= lim.out && r.cover >= lim.cover; }), '11-24 3D 없이 그린 문어도 보이는 픽셀이 부딪힘 칸에 맞는다 (' + art2.src + ')');
    await c2d.close();
  } finally { await br.close(); }
}

/* F. 첫 몇 분 (11-18 점검 J1 · J2): 이름을 지으면 자기소개 첫 문장이 말풍선으로 (첫날 선물 알림은 말풍선이 내려간 뒤) · 2D 도 ·
   첫 산책이 다 끝나 집에 오면 손 그림이 놀이방 문 → 마당 문 → 위층 계단 순서로 한 번씩 (보이는 것만, 숨은 건 다음에) · 새로 열면 없음 · 여러 번 다녀온 기록은 없음 */
async function scenarioFirst(browser) {
  console.log('\n== F. 첫 몇 분 (말풍선 인사 · 첫 손 힌트)');
  var bag = []; bag.ignored = [];
  async function fresh(q, dpr) {
    var c = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: dpr || 2, locale: 'ko-KR', colorScheme: 'light' });
    /* 11-23 (CI e41d779 · 11-23 에 FM 10/2): 데모 문어가 날짜 시드로 첫 초대에도 '집에 있기' 를 고르는 날이 있어 첫 산책 뒤 손 힌트가 안 떴다 — 이 시나리오는 늘 나가는 차례로 (forceKind, 스모크 K 와 같은 훅) */
    await c.addInitScript({ content: "window.__ppolAwakeMs = 0; window.__ppolTest = Object.assign(window.__ppolTest || {}, { forceKind: 'out' });" });
    var pg = await c.newPage(); watchErrors(pg, bag);
    if (useStubs) { await pg.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') }); if (haveReal) await pg.route(/\/js\/(world|brain)\.js$/, function (route) { return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed by tools/smoke.js */' }); }); }
    await routeWiki(pg, 'ok');
    await pg.goto(INDEX + '?dev=0&intro=0' + (q || ''));
    await pg.waitForSelector('#name-dialog[open]');
    return { c: c, p: pg };
  }
  async function greet(pg, tag) {
    await pg.fill('#name-in', '뚜루');
    await pg.evaluate(function () {   /* 50 ms 마다: 말풍선 글 · 알림이 떠 있나 */
      var t0 = performance.now(), L = window.__fs = [];
      (function tick() { var b = document.getElementById('oct-bubble'), t = document.getElementById('toast'), r = b && b.getBoundingClientRect();
        L.push({ t: Math.round(performance.now() - t0), bub: b && !b.hidden && r.width > 0 && getComputedStyle(b).visibility !== 'hidden' && getComputedStyle(b).opacity !== '0' ? b.textContent.trim() : '', toast: !!(t && t.classList.contains('show')), open: document.getElementById('name-dialog').open });
        if (L.length < 160) setTimeout(tick, 50); })();
    });
    await pg.click('#name-form button[type=submit]');
    await pg.waitForFunction(function () { return window.__fs.length >= 160; }, null, { timeout: 30000 }).catch(function () {});
    var g = await pg.evaluate(function () { return { log: window.__fs, row: [].map.call(document.querySelectorAll('#log .lrow'), function (r) { return r.textContent; }).join(' | ') }; });
    var shut = (g.log.filter(function (x) { return !x.open; })[0] || { t: 0 }).t; g.log.forEach(function (x) { x.t -= shut; });   /* 이름 창이 닫힌 때부터 (첫 3 초는 장면을 세우느라 바빠 누름 자체가 늦다) */
    var first = g.log.filter(function (x) { return x.bub; })[0], over = g.log.filter(function (x) { return x.bub && x.toast && first && x.bub === first.bub; }), both = over.length, toastAt = (g.log.filter(function (x) { return x.toast; })[0] || {}).t;
    /* 12-11: 겹침은 첫 인사 말풍선과만 센다 — 배지 v0 의 '안녕, 이름' 알림은 토스트와 '오!' 말풍선이 일부러 같이 뜬다 (알아봤다는 몸짓 · ACHIEVEMENTS §7.3). 배지 알림은 선물 알림 · 다른 말풍선이 걷힌 뒤 3 초에야 오니
       표본 끝 (느린 CI 에선 8 초를 넘긴다) 에 그 짝이 걸려 '겹침' 으로 셌다 (FM 12-11 · 겹친 표본 4 · 6). 무엇과 겹쳤는지는 실패 줄에 남긴다 */
    var otherBub = g.log.filter(function (x) { return x.bub && x.toast && first && x.bub !== first.bub; }).map(function (x) { return x.bub; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    ok(first && first.bub === '안녕, 나는 뚜루야.' && first.t <= 1000, '11-18 ' + tag + ' 이름 짓고 ' + (first && first.t) + ' ms 에 문어 말풍선 «' + (first && first.bub) + '»');
    ok(both === 0 && toastAt != null, '11-18 ' + tag + ' 첫날 선물 알림은 말풍선이 내려간 뒤 (' + toastAt + ' ms · 겹친 표본 ' + both + (both ? ' 첫 겹침 ' + over[0].t + ' ms' : '') + (otherBub.length ? ' · 다른 말풍선과 알림이 같이 뜬 것: ' + otherBub.join(' / ') : '') + ')');
    ok(/안녕, 나는 뚜루야\. 비 오는 다락방에 온 걸 환영해\./.test(g.row), '11-18 ' + tag + ' 기록 행은 온 문장 그대로');
    return first;
  }
  var A = await fresh('', 2);
  await greet(A.p, '3D');
  var B = await fresh('&scene=2d', 2); await greet(B.p, '2D'); await B.c.close();

  /* 첫 산책 → 집 → 손 힌트 */
  var pg = A.p;
  await waitIdle(pg); await pg.click('#btn-go'); await pg.waitForSelector('#btn-go.away', { timeout: 10000 });
  await pg.waitForSelector('#log .lrow.typing, #log .lrow.c-amber', { state: 'attached', timeout: 10000 }); await pg.waitForTimeout(1200);
  await pg.evaluate(function () {   /* 손이 뜰 때마다: 어느 단추 위였나 (손가락 끝 = 손 왼쪽 · 4 번째 줄) */
    var H = window.__hh = [], was = false;
    (function tick() { var e = document.getElementById('hint-hand'), on = !!(e && !e.hidden);
      var pos = on ? e.style.left + ',' + e.style.top + ',' + e.style.animation : '';
      if (on && (!was || pos !== window.__hpos)) { window.__hpos = pos; var r = e.getBoundingClientRect(), x = e.classList.contains('flip') ? r.right - 1 : r.left + 1, y = r.top + r.height * 3.5 / 12, hit = ['btn-door', 'btn-yard', 'btn-stair'].map(function (id) { var b = document.getElementById(id), q = b && !b.hidden && b.getBoundingClientRect(); return q && q.width ? { id: id, d: Math.hypot(x - (q.left + q.width / 2), y - (q.top + q.height / 2)), r: [q.left, q.top, q.width, q.height].map(Math.round) } : null; }).filter(Boolean).sort(function (a, b) { return a.d - b.d; })[0];   /* 손가락 끝에 가운데가 가장 가까운 단추 (마당 문 단추가 계단 칸과 겹칠 수 있다) */
        hit = hit && hit.d < 4 ? hit.id : '?';
        var d = devicePixelRatio; H.push({ t: Math.round(performance.now()), on: hit, dlg: !!document.querySelector('dialog[open]'), crisp: [r.left, r.top, r.width].every(function (v) { return Math.abs(v * d - Math.round(v * d)) < 0.06; }), aria: e.getAttribute('aria-hidden'), title: e.hasAttribute('title'), text: e.textContent }); }
      was = on; setTimeout(tick, 40); })();
  });
  await pg.click('#btn-go'); await waitIdle(pg);
  var walk = await pg.evaluate(function () { return APP.state.trips.filter(function (t) { return t.status === 'done' && t.kind === 'out'; }).length; });
  await pg.waitForFunction(function () { var o = JSON.parse(localStorage.getItem('ppolppol_ui') || '{}'); return o.hints && Object.keys(o.hints).length >= 2; }, null, { timeout: 30000 }).catch(function () {});
  await pg.waitForFunction(function () { var e = document.getElementById('hint-hand'); return e && !e.hidden; }, null, { timeout: 20000 }).catch(function () {}); await pg.waitForTimeout(200); await pg.screenshot({ path: path.join(SHOTS, 'first-hint.png') });
  await pg.waitForTimeout(5000);
  var hs = await pg.evaluate(function () { return { seen: window.__hh, pref: JSON.parse(localStorage.getItem('ppolppol_ui') || '{}'), yard: !document.getElementById('btn-yard').hidden, inV2: !!JSON.parse(localStorage.getItem('ppolppol_v2')).hints }; });
  console.log('   hints:', JSON.stringify(hs));
  var order = hs.seen.map(function (x) { return x.on; }), want = ['btn-door', 'btn-yard'].filter(function (id) { return order.indexOf(id) >= 0; });   /* 11-21: 계단 손 힌트는 뺐다 (가장자리 계단 단추가 없다) */
  ok(walk === 1 && order.length >= 2 && order.join() === want.join() && order[0] === 'btn-door' && order.indexOf('btn-stair') < 0, '11-18 첫 산책 뒤 손 힌트: 차례대로 한 번씩 ' + JSON.stringify(order));
  ok(hs.seen.every(function (x) { return x.crisp && x.aria === 'true' && !x.title && !x.text && !x.dlg; }), '11-18 손 힌트: 기기 px 정수 자리 · aria-hidden · title 없음 · 글자 없음 · 시트 열린 동안 없음');
  ok(Object.keys(hs.pref.hints || {}).length === order.length && !hs.inV2, '11-18 본 힌트는 ppolppol_ui 에만 (' + JSON.stringify(hs.pref.hints) + ')');
  /* 새로 열기 → 본 힌트는 다시 없음 */
  var before = hs.seen.length;
  await pg.reload(); await pg.waitForSelector('#btn-go:not(.away)', { timeout: 30000 });
  var re = await pg.evaluate(function () { return new Promise(function (res) { var n = 0, was = false; var iv = setInterval(function () { var e = document.getElementById('hint-hand'), on = !!(e && !e.hidden); if (on && !was) n++; was = on; }, 40); setTimeout(function () { clearInterval(iv); res({ n: n, pref: JSON.parse(localStorage.getItem('ppolppol_ui') || '{}').hints }); }, 7000); }); });
  ok(re.n === 2 - before && Object.keys(re.pref || {}).length === 2, '11-18 새로 열면 본 힌트는 다시 없음 (11-21: 힌트는 둘 — 놀이방 문 · 마당 문. 남은 것만 ' + re.n + ' · ' + JSON.stringify(re.pref) + ')');
  /* 여러 번 다녀온 기록: 둘째 산책 뒤엔 (기기 표시를 지워도) 켜지지 않는다 */
  /* 11-22: 둘째 초대에 데모 문어가 '집에 있기' 로 정하는 날이 있다 (날짜 시드 — 'home' 차례는 산책이 아니다). 산책 기록이 둘이 될 때까지 (넷까지) 다시 초대한다 */
  for (var inv = 0; inv < 4; inv++) {
    await waitIdle(pg); await pg.click('#btn-go'); await pg.waitForSelector('#btn-go.away', { timeout: 10000 }); await pg.waitForTimeout(1200); await pg.click('#btn-go'); await waitIdle(pg);
    if ((await pg.evaluate(function () { return APP.state.trips.filter(function (t) { return t.status === 'done' && t.kind === 'out'; }).length; })) >= 2) break;
  }
  await pg.evaluate(function () { localStorage.setItem('ppolppol_ui', '{}'); });   /* 기기 표시를 지우고 새로 열어도 (산책 둘) 켜지지 않는다 */
  await pg.reload(); await pg.waitForSelector('#btn-go:not(.away)', { timeout: 30000 });
  var two = await pg.evaluate(function () { return new Promise(function (res) { var n = 0; var iv = setInterval(function () { var e = document.getElementById('hint-hand'); if (e && !e.hidden) n++; }, 40); setTimeout(function () { clearInterval(iv); res({ n: n, walks: APP.state.trips.filter(function (t) { return t.status === 'done' && t.kind === 'out'; }).length, arm: JSON.parse(localStorage.getItem('ppolppol_ui') || '{}').hintsArm }); }, 6000); }); });
  ok(two.n === 0 && !two.arm, '11-18 이미 여러 번 다녀온 기록은 (기기 표시를 지우고 새로 열어도) 손 힌트 없음 (산책 ' + two.walks + ' · ' + JSON.stringify(two) + ')');
  await A.c.close();
  reportErrors(bag, 'F');
}

/* S. 7물결 (주인 11-07 · docs/OWNER_DECISIONS.md '주인 답 (11-07)'): 방 보기는 없앴다 → ⚙ 설정 시트 · 앨범(문어의 요즘 · 다음 산책 메모 · 일기 탭) ·
   등불을 누르면 "초대한 날마다 한 칸 켜져" (폰 폭에선 첫 줄에 방 제목) · 건너뛰기는 큰 버튼에 (나가 있는 동안 "다녀오는 중…" 글자만 — 기호 없음) · 놀이방 문(임시) → 달리기 창, 그동안 산책은 그대로 이어진다 ·
   잠들 때 소리 훅에 그 차례의 반응 (D-1 자장가). 플레이어 화면 = 가짜 http 호스트 + ?dev=0 · --speed 0.4 (공개 간격·의식이 빨리) · 날짜 훅으로 사흘 */
var AUDIO_SPY = "window.__aud = []; (function w() { if (window.AUDIO && !AUDIO.__spy) { AUDIO.__spy = 1; var o = AUDIO.on; AUDIO.on = function (n, d) { if (n === 'door' || n === 'state') window.__aud.push({ n: n, d: JSON.parse(JSON.stringify(d || {})), has: !!d && 'reaction' in d }); return o.apply(this, arguments); }; } else if (!window.AUDIO) setTimeout(w, 5); })();";
async function scenarioWave7(browser) {
  console.log('\n== S. 7물결: 방 보기 없음 · ⚙ 설정 · 등불 말풍선 · 큰 버튼 건너뛰기 · 놀이방 문 · 앨범 일기');
  var O = 'http://ppolppol.example', DAY1 = '2026-11-03', DAY2 = '2026-11-04', DAY3 = '2026-11-05', SPEED = 0.4;
  var s = await newPage(browser, 'ok', [{ content: "window.__ppolTest = window.__ppolTest || { today: '" + DAY1 + "', forceKind: 'out' };" }, { content: AUDIO_SPY }]);
  var page = s.page;
  await routeRepo(page, O);
  await page.goto(O + '/index.html?dev=0&slow=' + SPEED);
  await page.waitForSelector('#name-dialog[open]', { timeout: 20000 });
  await page.fill('#name-in', '뚜루'); await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  /* 11-21: 새 사람의 기본 모습이 바뀌었다 (부스스 · 문어 티 — 시나리오 P7 이 본다). 아래 옷장 검사들은 예전 기본 모습 (단발 · 원피스 · 리본) 에서 출발해 시트의 동작을 보므로 그 모습으로 갈아입고 시작한다 */
  await page.evaluate(function () { var L = SCENE3D.PLAYER_LEGACY; Object.keys(L).forEach(function (k) { APP.setPlayerPart(k, L[k]); }); });

  /* 1. 플레이어 화면에 '방 보기' 가 어디에도 없다 */
  var nv = await page.evaluate(function () {
    function shown(el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; }
    var g = document.getElementById('btn-settings'), gr = g.getBoundingClientRect();
    return { text: document.body.innerText.indexOf('방 보기') >= 0, ids: ['btn-look', 'btn-skip', 'room-sheet', 'rs-body', 'rs-play'].filter(function (id) { return !!document.getElementById(id); }), api: typeof APP.openRoomSheet,
      inv: [].filter.call(document.querySelectorAll('#invite button'), shown).map(function (b) { return b.id; }), demo: !shown(document.getElementById('demo')),
      gear: { label: g.getAttribute('aria-label'), w: gr.width, h: gr.height, inCtl: !!g.closest('#scene-ctl') }, door: (function () { var d = document.getElementById('btn-door'), r = d.getBoundingClientRect(), sc = document.getElementById('scene').getBoundingClientRect(), sp = APP.scene.spotRect('atticPlay'); return { label: d.getAttribute('aria-label'), w: r.width, h: r.height, spot: d.dataset.spot, popup: d.hasAttribute('aria-haspopup'), inside: r.left >= sc.left && r.right <= sc.right && r.top >= sc.top && r.bottom <= sc.bottom, over: !!sp && sp.mode === 'over' && Math.abs(sp.client.x - r.left) < 1.5 && Math.abs(sp.client.y - r.top) < 1.5, img: !!d.querySelector('img.door-ico[src]') && d.querySelector('img.door-ico').naturalWidth === 16 }; })() };
  });
  console.log('   player:', JSON.stringify(nv));
  ok(!nv.text && !nv.ids.length && nv.api === 'undefined' && nv.inv.join() === 'btn-go' && nv.demo, "플레이어 화면: '방 보기' 글자·버튼·시트 없음 · 따로 된 건너뛰기 없음 · 초대 바는 큰 버튼 하나");
  ok(nv.gear.label === '설정' && nv.gear.inCtl && nv.gear.w >= 44 && nv.gear.h >= 44, "⚙ 설정 아이콘: 장면 오른쪽 위 묶음 · aria-label '설정' · 누르는 곳 44×44 (11-28 P0: 어느 폭에서나 — 시나리오 L 이 폭마다 잰다) " + nv.gear.w + '×' + nv.gear.h);
  ok(nv.door.label === '놀이방' && nv.door.w >= 44 && nv.door.h >= 44 && nv.door.spot === 'over' && nv.door.over && nv.door.inside && !nv.door.popup && nv.door.img, "놀이방 문 (8물결): 다락 안 3D 문 위 투명 단추 (data-spot over · 장면 안 · aria-label '놀이방' · 44px 이상 · 창을 여는 단추가 아님) · 바깥용 16×16 픽셀 그림은 그대로 실림 " + JSON.stringify(nv.door));
  /* 1b. 문 앞(장면 오른쪽 위 묶음 바로 아래)에서 긴 말: 비켜 서도 말풍선과 겹치는 버튼은 말풍선이 보이는 동안 숨는다 (투명 · 탭 통과) — 겹치지 않는 버튼은 그대로.
         예전엔 묶음 전체를 0.3 으로 옅게만 해서 아이콘(이번 물결에 ⚙ 이 늘어 셋)이 말풍선 글자 위에 그려졌다. 말풍선이 사라지면 모두 돌아온다 */
  await page.evaluate(function () { return Promise.race([APP.walkTo('door'), new Promise(function (r) { setTimeout(r, 6000); })]); });
  await page.evaluate(function () { APP.say('여기 창문 너머로 빗소리가 들려. 오늘은 어디 갈까 생각 중이야', 'happy', 1600); });
  await page.waitForTimeout(700);
  function ctlOps() { return page.evaluate(function () {
    var bb = document.getElementById('oct-bubble'), q = bb.hidden ? null : bb.getBoundingClientRect();
    return [].map.call(document.querySelectorAll('#scene-ctl .icon-btn:not([hidden]), #btn-door'), function (btn) {
      var z = btn.querySelector('.snd-box, .door-box').getBoundingClientRect(), op = 1, e = btn; while (e && e !== document.body) { op *= +getComputedStyle(e).opacity; e = e.parentElement; }
      return { id: btn.id, over: !!q && q.left < z.right && q.right > z.left && q.top < z.bottom && q.bottom > z.top, op: +op.toFixed(2), pe: getComputedStyle(btn).pointerEvents, spot: btn.dataset.spot || '' };
    });
  }); }
  var yo = await ctlOps();
  /* 11-08: 말풍선은 이제 아이콘 옆까지 끝까지 비켜 선다 (한도는 꼬리만 — js/ui-art.js keepInside) → 보통은 아무 버튼과도 겹치지 않는다. 그래도 겹치면 그 버튼만 숨는다 */
  ok(yo.every(function (x) { return x.over ? x.op === 0 && x.pe === 'none' : x.op === 1; }), '문 앞 긴 말: 말풍선이 아이콘 옆으로 비켜 서고, 그래도 겹치는 버튼만 숨김 (글자 위에 아이콘이 안 그려짐) · 나머지는 그대로 ' + JSON.stringify(yo));
  await page.waitForFunction(function () { return document.getElementById('oct-bubble').hidden; }, null, { timeout: 8000 });
  /* 되돌림은 ui-art 의 0.2 s 타이머 + 0.25 s 페이드 — 전체 스모크처럼 CPU 가 바쁘면 타이머와 애니메이션 프레임이 늦으므로 (표시는 걷혔는데 페이드가 아직 0 에 머문 회차가 있었다)
     고정 0.4 s 대신 다 돌아올 때까지 최대 3 s 기다린다. 영영 안 돌아오면 아래 검사가 잡는다 */
  await page.waitForFunction(function () {
    if (document.querySelector('.yield')) return false;
    return [].every.call(document.querySelectorAll('#scene-ctl .icon-btn:not([hidden]), #btn-door'), function (btn) { var op = 1, e = btn; while (e && e !== document.body) { op *= +getComputedStyle(e).opacity; e = e.parentElement; } return op === 1; });
  }, null, { timeout: 3000 }).catch(function () {});
  var yb = await ctlOps();
  ok(yb.every(function (x) { return x.op === 1 && (x.pe !== 'none' || x.spot === 'over'); }) && !(await page.$('.yield')), '말풍선이 사라지면 버튼이 모두 돌아옴 (3D 문 위 투명 문 단추는 원래 pointer-events: none — 톡은 장면이 받는다) ' + JSON.stringify(yb.map(function (x) { return x.id + ':' + x.op; })));
  /* 1c. 비켜 설 수 없을 때 (검증 11-08 — 이제 말풍선은 보통 아이콘 옆으로 비켜 서서 숨기기 길은 위에서 안 쓰인다): ⚙ 를 장면 안쪽으로 밀어 두면 (시험용 CSS)
         긴 말풍선이 장면 왼쪽 끝까지 가도 못 피한다 → 겹친 그 버튼만 말풍선이 보이는 동안 숨는다 · 말풍선이 사라지면 돌아온다 */
  await page.evaluate(function () { var st = document.createElement('style'); st.id = 'smoke-ovl'; st.textContent = '#btn-settings { margin-right: 120px !important; }'; document.head.appendChild(st); APP.say('여기 창문 너머로 빗소리가 들려. 오늘은 어디 갈까 생각 중이야', 'happy', 1600); });
  await page.waitForTimeout(700);
  var yf = await ctlOps();
  var yOne = await page.evaluate(function () { return document.documentElement.getAttribute('data-layout') === 'one'; });
  /* 한 화면 배치 (11-10): 말풍선은 옆이 아니라 **위 띠 아래로** 비킨다 (js/ui-art.js topBand — 띠의 상자가 어디 있든 그 밑) → ⚙ 를 안쪽으로 밀어도 안 겹치고 아무것도 안 숨는다.
     숨기기 길(.yield)은 이 배치에선 놀이방 문에만 남으므로, 규칙 자체는 아래에서 ctlYield 를 바로 불러 본다 */
  if (yOne) ok(yf.every(function (x) { return !x.over && x.op === 1; }), '한 화면 배치: ⚙ 를 안쪽으로 밀어도 말풍선이 띠 아래로 비켜 서서 아무 버튼과도 안 겹침 · 아무것도 안 숨음 ' + JSON.stringify(yf));
  else ok(yf.some(function (x) { return x.id === 'btn-settings' && x.over && x.op === 0 && x.pe === 'none'; }) && yf.every(function (x) { return x.over ? x.op === 0 && x.pe === 'none' : x.op === 1; }), '못 비켜 서면 겹친 버튼만 말풍선이 보이는 동안 숨는다 (⚙ 를 안쪽으로 민 시험) ' + JSON.stringify(yf));
  await page.waitForFunction(function () { return document.getElementById('oct-bubble').hidden; }, null, { timeout: 8000 }).catch(function () {});
  await page.evaluate(function () { var st = document.getElementById('smoke-ovl'); if (st) st.remove(); });
  await page.waitForFunction(function () { return !document.querySelector('.yield'); }, null, { timeout: 3000 }).catch(function () {});
  ok(!(await page.$('.yield')), '그 말풍선이 사라지면 ⚙ 도 돌아온다');
  if (yOne) {
    /* 숨기기 규칙 자체 (말풍선이 없을 때 직접): ⚙ 상자와 겹치는 풍선 상자를 주면 ⚙ 만 숨고(투명 · 탭 통과), false 를 주면 돌아온다 */
    await page.evaluate(function () { var q = document.querySelector('#btn-settings .snd-box').getBoundingClientRect(); UIART.ctlYield({ left: q.left + 4, right: q.left + 20, top: q.top + 4, bottom: q.bottom + 30 }); });   /* ⚙ 상자 안쪽만 (옆 단추 상자는 16px 떨어져 있다) */
    await page.waitForFunction(function () { return +getComputedStyle(document.getElementById('btn-settings')).opacity === 0; }, null, { timeout: 3000 }).catch(function () {});   /* 0.25 s 로 옅어진다 — 바쁜 기계에선 프레임이 늦다 */
    var yd = await ctlOps(), ydCls = await page.evaluate(function () { return [].map.call(document.querySelectorAll('.yield'), function (x) { return x.id; }).join(','); });
    await page.evaluate(function () { UIART.ctlYield(false); });
    await page.waitForFunction(function () { return +getComputedStyle(document.getElementById('btn-settings')).opacity === 1; }, null, { timeout: 3000 }).catch(function () {});
    var ye = await ctlOps();
    ok(ydCls === 'btn-settings' && yd.every(function (x) { return x.id === 'btn-settings' ? x.op === 0 && x.pe === 'none' : x.op === 1; }) && ye.every(function (x) { return x.op === 1; }) && !(await page.$('.yield')),
      '숨기기 규칙 (ctlYield 직접): 겹친 ⚙ 만 투명 · 탭 통과, 나머지는 그대로 · 풀면 돌아옴 ' + JSON.stringify({ cls: ydCls, on: yd.map(function (x) { return x.id + ':' + x.op + ':' + x.pe; }), off: ye.map(function (x) { return x.id + ':' + x.op; }) }));
  }
  await page.evaluate(function () { return Promise.race([APP.walkTo('center'), new Promise(function (r) { setTimeout(r, 6000); })]); });

  /* 2. ⚙ 설정 시트: (문어 색 — 거울이 생긴 뒤 안내 한 줄만) · 소리(js/audio.js) · 화면 · 기록 · 누가 고르나 (플레이어에겐 팔레트 없음)
        몸 색은 첫 실행 창에서 처음 한 번만 고른다 (주인 11-08 밤 · docs/SALON.md §1.2): 플레이어 설정엔 색 슬라이더 · 프리셋이 없다 (?dev=0 · 배포 주소). 개발용 칸은 시나리오 O */
  await page.click('#btn-settings'); await page.waitForSelector('#settings-sheet[open]');
  var fold0 = await page.evaluate(function () { return [].map.call(document.querySelectorAll('#set-body > details.set-sec'), function (d) { return d.getAttribute('data-sec') + (d.open ? '+' : '-'); }).join(' '); });
  ok(fold0 === 'gift+ look+ sound- screen- claude- data- who-', "11-21 설정 구역 접기: '문어 선물 상자' · '내 모습' 만 펼쳐져 열린다 (" + fold0 + ')');
  await page.evaluate(function () { [].forEach.call(document.querySelectorAll('#set-body details.set-sec'), function (d) { d.open = true; }); });   /* 아래 검사는 칸을 누르고 재므로 다 펼친다 */
  var st = await page.evaluate(function () {
    var b = document.getElementById('set-body');
    return { hs: [].map.call(b.querySelectorAll('h3'), function (x) { return x.textContent; }), hue: !!document.getElementById('set-hue'), presets: b.querySelectorAll('.presets .preset').length, colorLine: !!document.getElementById('set-color'), lantern: APP.state.room.lantern,
      music: !!document.getElementById('set-music'), sfx: !!document.getElementById('set-sfx'), motion: !!document.getElementById('set-motion'), pixel: !!document.getElementById('set-pixel'), thumbs: !!document.getElementById('set-thumbs'),
      stats: (document.getElementById('set-stats') || {}).textContent, data: [].map.call(b.querySelectorAll('.set-data .btn'), function (x) { return x.textContent.trim(); }), dataH: [].map.call(b.querySelectorAll('.set-data .btn'), function (x) { return Math.round(x.getBoundingClientRect().height); }),
      who: (document.getElementById('set-who') || {}).textContent, pal: !!b.querySelector('[data-pal]'), focus: document.activeElement && document.activeElement.id, text: document.getElementById('settings-sheet').innerText };
  });
  console.log('   settings:', JSON.stringify({ hs: st.hs, stats: st.stats, data: st.data, who: st.who }));
  ok(st.lantern < 2 && st.hs.indexOf('문어 색') < 0 && !st.colorLine && !st.hue && st.presets === 0 && st.hs.indexOf('내 모습') === 1, "설정 (거울 전 · 등불 " + st.lantern + "칸): '문어 색' 칸 자체가 없다 (제목도 안내 줄도) · 색 슬라이더 · 프리셋 없음 — 색은 첫 실행 창에서 처음 한 번, 그 뒤엔 미용실 거울 앞에서 · '내 모습' 은 둘째 제목 " + JSON.stringify(st.hs));

  /* 2b. 내 모습 (docs/PLAYER_PARTS.md §3 · 주인 11-09 옷장): 설정에는 요약 한 줄 + '모습 바꾸기' 단추만 — 고르기는 그 단추가 여는 옷장 시트(#look-sheet)에서.
         문어 색 바로 아래 h3 · 미리보기 캔버스는 3D + playerPortrait 있을 때만 (64px · pixelated), 2D 면 한 줄 안내 · 이모지·기호 없음 */
  var PARTS_CATS = 'hair,bangs,hairColor,skin,eyes,eyeColor,nose,mouth,cheek,outfit,shoes,acc,brow,body', LOOK_PARTS = 'hair,bangs,hairColor,eyes,eyeColor,brow,skin,nose,mouth,cheek,body,outfit,shoes,acc', LOOK_IDS = ['hair', 'eyes', 'face', 'outfit', 'shoes', 'acc'];
  var pp = await page.evaluate(function () {
    var b = document.getElementById('set-body'), hs = [].map.call(b.querySelectorAll('h3'), function (x) { return x.textContent; });
    var port = document.getElementById('set-pl-port'), pr = port ? port.getBoundingClientRect() : null, open = document.getElementById('set-look-open'), sum = document.getElementById('set-look-sum'), row = open ? open.parentNode : null;
    return { hs: hs, idx: hs.indexOf('내 모습'), sum: sum ? sum.textContent : null, open: open ? open.textContent.trim() : null, pop: open ? open.getAttribute('aria-haspopup') : null, openH: open ? Math.round(open.getBoundingClientRect().height) : 0, chips: b.querySelectorAll('[data-part]').length,
      mode: APP.sceneMode, setFn: typeof APP.scene.setPlayer, portFn: typeof APP.scene.playerPortrait, shotFn: typeof APP.scene.playerShot, port: !!port, portW: pr ? Math.round(pr.width) : 0, portPx: port ? /pixelated|crisp-edges/.test(getComputedStyle(port).imageRendering) : false,
      note2d: !!document.getElementById('set-parts-note'), emoji: /\p{Extended_Pictographic}/u.test(row ? row.innerText : ''), saved: APP.state.settings.player };
  });
  console.log('   look row:', JSON.stringify({ idx: pp.idx, sum: pp.sum, open: pp.open, openH: pp.openH, mode: pp.mode, setFn: pp.setFn, portFn: pp.portFn, shotFn: pp.shotFn, port: pp.port, saved: pp.saved }));
  ok(pp.idx === 1 && pp.sum === '단발 · 원피스 · 리본' && pp.open === '모습 바꾸기' && pp.pop === 'dialog' && pp.openH >= 32 && pp.chips === 0,
    "설정 › 내 모습: 문어 색 바로 아래 · 요약 한 줄 (단발 · 원피스 · 리본) + '모습 바꾸기' 단추 (aria-haspopup=dialog · 높이 32px 이상) · 고르는 칩은 설정 안에 없음 " + JSON.stringify([pp.idx, pp.sum, pp.open, pp.pop, pp.openH, pp.chips]));
  ok(!pp.emoji && pp.saved && Object.keys(pp.saved).join() === PARTS_CATS && pp.saved.hair === 'bob' && pp.saved.bangs === 'spiky' && pp.saved.hairColor === 'blonde' && pp.saved.skin === 'peach' && pp.saved.acc === 'ribbon' && pp.saved.nose === 'tri' && pp.saved.mouth === 'smile' && pp.saved.cheek === 'none', '내 모습: 이모지 0 · settings.player 기본값 (단발 · 삐죽 앞머리 · 금발 · 살구 피부 · 리본 · 세모코 · 미소 · 볼 없음 — 앞머리 · 피부색은 11-10 에 생겼다, 키 12개) ' + JSON.stringify(pp.saved));
  if (pp.mode === '3d') ok(pp.port === (pp.portFn === 'function') && (!pp.port || (pp.portW === 64 && pp.portPx)) && !pp.note2d, '내 모습 미리보기: 3D 에서 playerPortrait 가 있으면 64px pixelated 캔버스, 없으면 생략 (portFn ' + pp.portFn + ' · port ' + pp.port + ' ' + pp.portW + 'px)');
  else ok(!pp.port && pp.note2d, '내 모습 미리보기: 2D 장면에서는 캔버스 없이 한 줄 안내만');

  /* 2b-1. 옷장 시트 (설정 위에 겹쳐 뜬다): 갈래 탭 여섯(tablist) · 고를 것(tabpanel — 그림 타일 / 색 동그라미) · 3D 면 전신 미리보기(앞 · 뒤). 2D 면 글자 타일 + 안내 한 줄.
           그림 검사는 3D + scene.playerShot 이 있을 때만 (CAN_SHOT) */
  var CAN_SHOT = pp.mode === '3d' && pp.shotFn === 'function';
  function portSig(pg) {   /* 설정 줄의 미리보기 그림 지문 — 두 프레임 기다린 뒤 (다시 그리기는 rAF) */
    return pg.evaluate(function () {
      return new Promise(function (res) { requestAnimationFrame(function () { requestAnimationFrame(function () {
        var cv = document.getElementById('set-pl-port'); if (!cv) return res(null);
        var d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, hsh = 0, ink = 0;
        for (var i = 0; i < d.length; i += 4) { if (d[i + 3] > 0) ink++; hsh = (hsh * 31 + d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7 + d[i + 3]) >>> 0; }
        res({ ink: ink, h: hsh });
      }); }); });
    });
  }
  function lookWait(pg) {   /* 3D: 보이는 타일 그림이 다 그려질 때까지 (한 프레임에 6ms 어치씩 그린다) */
    if (!CAN_SHOT) return pg.waitForTimeout(60);
    return pg.waitForFunction(function () { var t = document.querySelectorAll('#look-items .look-tile'); return t.length > 0 && [].every.call(t, function (b) { var c = b.querySelector('.look-thumb'); return !c || c.dataset.drawn === '1'; }); }, null, { timeout: 20000 }).catch(function () {});
  }
  async function lookTabGo(pg, id) { await pg.click('#look-tab-' + id); await lookWait(pg); }
  function lookRead(pg) {
    return pg.evaluate(function () {
      function sig(cv) { try { var d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, hsh = 0, ink = 0; for (var i = 0; i < d.length; i += 4) { if (d[i + 3] > 0) ink++; hsh = (hsh * 31 + d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7 + d[i + 3]) >>> 0; } return { ink: ink, h: hsh }; } catch (e) { return { ink: -1, h: 0 }; } }
      function px(el) { return /pixelated|crisp-edges/.test(getComputedStyle(el).imageRendering); }
      var sheet = document.getElementById('look-sheet'), body = document.getElementById('look-body'), rail = document.getElementById('look-rail'), it = document.getElementById('look-items'), cv = document.getElementById('look-stage-cv'),
        turn = document.getElementById('look-turn'), now = document.getElementById('look-now'), note = document.getElementById('look-note'), eye = document.getElementById('look-eye-note'), close = document.getElementById('look-close');
      var tabs = [].map.call(rail.querySelectorAll('[role=tab]'), function (t) { var r = t.getBoundingClientRect(), ic = t.querySelector('.look-tab-ico'); return { id: t.dataset.tab, name: t.textContent.trim(), sel: t.getAttribute('aria-selected'), ti: t.tabIndex, ctl: t.getAttribute('aria-controls'), w: Math.round(r.width), h: Math.round(r.height), ico: !!ic && ic.getBoundingClientRect().width >= 16 }; });
      var groups = [].map.call(it.querySelectorAll('[role=group]'), function (g) {
        var bs = [].slice.call(g.querySelectorAll('[data-id]')), color = g.classList.contains('look-colors'), on = bs.filter(function (b) { return b.getAttribute('aria-pressed') === 'true' && b.classList.contains('on'); });
        var th = bs.map(function (b) { return b.querySelector('canvas.look-thumb'); }).filter(Boolean), sg = th.map(sig), seen = {}; sg.forEach(function (x) { seen[x.h] = 1; });
        return { part: g.dataset.part, color: color, label: g.getAttribute('aria-label'), n: bs.length, on: on.length, onId: on[0] ? on[0].dataset.id : null,
          kind: bs.every(function (b) { return b.dataset.part === g.dataset.part && (color ? b.classList.contains('preset') && b.classList.contains('pl-color') : b.classList.contains('look-tile')); }),
          named: bs.every(function (b) { return color ? !!b.getAttribute('aria-label') && !!b.title : !!(b.querySelector('.look-name') || {}).textContent; }),
          tall: bs.every(function (b) { var r = b.getBoundingClientRect(); return r.height >= 32 && r.width >= 32; }),
          thumbs: th.length, drawn: th.filter(function (c) { return c.dataset.drawn === '1'; }).length, ink: sg.length ? Math.min.apply(null, sg.map(function (x) { return x.ink; })) : 0, distinct: Object.keys(seen).length, sigs: sg.map(function (x) { return x.h; }),
          thW: th[0] ? th[0].clientWidth : 0, thPx: th[0] ? px(th[0]) : false,
          locked: bs.filter(function (b) { return !!b.querySelector('.look-lock'); }).length, lockedThumbs: bs.filter(function (b) { return !!b.querySelector('.look-lock') && !!b.querySelector('canvas.look-thumb'); }).length };   /* 11-24 (주인 '옷가게에서 파는 것들은 미리 보여주지 말고 이름만'): 안 가진 칸은 그림 없이 이름 + 자물쇠 */
      });
      var cs = cv ? sig(cv) : null, kr = close.getBoundingClientRect(), lbl = cv ? cv.getAttribute('aria-label') || '' : '', cut = lbl.indexOf(': ');   /* 11-15 (검증 T-6): 지금 고른 것들은 그림 이름 뒤 (': ' 다음) — 그림 밑 보이는 한 줄은 없다 */
      return { open: sheet.open, under: document.getElementById('settings-sheet').open, focus: document.activeElement ? document.activeElement.id : null, rail: { role: rail.getAttribute('role'), label: rail.getAttribute('aria-label'), ori: rail.getAttribute('aria-orientation') }, tabs: tabs,
        sel: tabs.filter(function (t) { return t.sel === 'true'; }).map(function (t) { return t.id; }).join(), zero: tabs.filter(function (t) { return t.ti === 0; }).map(function (t) { return t.id; }).join(),
        panel: { role: it.getAttribute('role'), by: it.getAttribute('aria-labelledby') }, secs: [].map.call(it.querySelectorAll('h3.look-sec'), function (x) { return x.textContent; }), groups: groups,
        note2d: note ? note.textContent : null, noShot: body.classList.contains('no-shot'), more: body.classList.contains('more'), room: it.scrollHeight - it.clientHeight - it.scrollTop,
        stage: cv ? { w: cv.width, h: cv.height, cw: cv.clientWidth, ch: cv.clientHeight, px: px(cv), role: cv.getAttribute('role'), label: cut < 0 ? lbl : lbl.slice(0, cut), ink: cs.ink, sig: cs.h } : null,
        turn: turn ? turn.textContent.trim() : null, now: cv ? (cut < 0 ? '' : lbl.slice(cut + 2)) : null, nowEl: !!now, eye: eye ? eye.textContent : null, close: close.textContent.trim(), closeIn: kr.top >= 0 && kr.bottom <= window.innerHeight + 0.5,
        emoji: /\p{Extended_Pictographic}/u.test(sheet.innerText), canvases: sheet.querySelectorAll('canvas').length };
    });
  }
  async function lookUntil(pg, fn) { var x; for (var i = 0; i < 80; i++) { x = await lookRead(pg); if (fn(x)) break; await pg.waitForTimeout(100); } return x; }
  function lookOn(x) { return x.groups.map(function (g) { return g.on === 1 ? g.onId : '?' + g.on; }).join(); }
  var port0 = await portSig(page);
  await page.click('#set-look-open'); await page.waitForSelector('#look-sheet[open]'); await lookWait(page);
  var lookDlg = await page.evaluate(function () { return document.querySelectorAll('dialog[open]').length; });
  var lookSt = { hair: await lookRead(page) };
  for (var lookI = 1; lookI < LOOK_IDS.length; lookI++) { await lookTabGo(page, LOOK_IDS[lookI]); lookSt[LOOK_IDS[lookI]] = await lookRead(page); }
  var lookAll = LOOK_IDS.map(function (id) { return lookSt[id]; }), lookGroups = [].concat.apply([], lookAll.map(function (x) { return x.groups; })), stage0 = lookSt.hair.stage;
  console.log('   look:', JSON.stringify({ focus: lookSt.hair.focus, rail: lookSt.hair.rail, tabs: lookSt.hair.tabs.map(function (t) { return t.name + ' ' + t.w + 'x' + t.h; }), groups: lookGroups.map(function (g) { return g.part + ':' + g.n + (g.thumbs ? ' 그림 ' + g.drawn + ' 서로 다른 ' + g.distinct + ' 잉크≥' + g.ink : ''); }),
    stage: stage0, now: lookAll.map(function (x) { return x.now; }), more: lookAll.map(function (x) { return [x.more, x.room]; }) }));
  ok(lookSt.hair.open && !lookSt.hair.under && lookDlg === 1 && lookSt.hair.focus === 'look-h' && lookSt.hair.close === '다 골랐어' && lookSt.hair.closeIn, "옷장: '모습 바꾸기' → 설정 위에 옷장 시트 · 포커스는 제목으로 · 아래 '다 골랐어' 단추가 화면 안 " + JSON.stringify([lookSt.hair.focus, lookSt.hair.close, lookSt.hair.closeIn]));
  ok(lookSt.hair.rail.role === 'tablist' && lookSt.hair.rail.label === '고를 갈래' && lookSt.hair.rail.ori === 'vertical' && lookSt.hair.tabs.map(function (t) { return t.id; }).join() === LOOK_IDS.join() && lookSt.hair.tabs.map(function (t) { return t.name; }).join('/') === '머리/눈/얼굴/옷/신발/장식'
    && lookSt.hair.tabs.every(function (t) { return t.ctl === 'look-items' && t.ico && t.w >= 44 && t.h >= 44; }), '옷장 갈래 탭: tablist(360px 에선 세로) · 머리 · 눈 · 얼굴 · 옷 · 신발 · 장식 · 탭마다 픽셀 그림 + 이름 · 44px 이상 ' + JSON.stringify(lookSt.hair.tabs.map(function (t) { return [t.name, t.w, t.h, t.ico]; })));
  ok(LOOK_IDS.every(function (id) { var x = lookSt[id]; return x.sel === id && x.zero === id && x.panel.role === 'tabpanel' && x.panel.by === 'look-tab-' + id; }), '옷장 갈래 탭: 누른 탭 하나만 aria-selected · tabindex 0 (나머지 -1) · 고를 것 칸(tabpanel)의 이름 = 그 탭 ' + JSON.stringify(lookAll.map(function (x) { return [x.sel, x.zero, x.panel.by]; })));
  ok(lookGroups.map(function (g) { return g.part; }).join() === LOOK_PARTS && lookGroups.map(function (g) { return g.label; }).join('/') === '머리/앞머리/머리 색/눈/눈 색/눈썹/피부색/코/입/볼/몸/옷/신발/장식' && lookAll.map(function (x) { return x.secs.join('+'); }).join('/') === '모양+앞머리+색/모양+색+눈썹/피부색+코+입+볼/몸+옷//',
    '옷장: 여섯 갈래에 열두 가지 (머리: 모양 · 앞머리 · 색 / 눈: 모양 · 색 / 얼굴: 피부색 · 코 · 입 · 볼 / 옷 / 신발 / 장식) · 묶음마다 이름(role=group) · 한 가지뿐인 갈래엔 작은 제목 없음 ' + JSON.stringify([lookGroups.map(function (g) { return g.label; }), lookAll.map(function (x) { return x.secs.join('+'); })]));
  ok(lookGroups.length === 14 && lookGroups.every(function (g) { return g.n >= (g.part === 'cheek' || g.part === 'body' ? 2 : 3) && g.on === 1 && g.kind && g.named && g.tall; }), '옷장: 묶음마다 고를 것 3개 이상 (볼은 없음 · 주근깨 둘 — 볼터치는 11-10 에 뺐다) · 켜진 것 하나(.on + aria-pressed) · 색은 .preset(aria-label·title 이름) · 나머지는 이름 있는 타일 · 32px 이상 ' + JSON.stringify(lookGroups.map(function (g) { return [g.part, g.n, g.on, g.kind, g.named, g.tall]; })));
  ok(lookAll.every(function (x) { return !x.emoji; }) && lookSt.eyes.eye === '눈 색은 크게 봐야 잘 보여', '옷장: 이모지 0 · 눈 갈래엔 눈 색 안내 한 줄 (' + lookSt.eyes.eye + ')');
  if (CAN_SHOT) {
    var lookTiles = lookGroups.filter(function (g) { return !g.color; });
    ok(lookAll.every(function (x) { return !x.noShot && x.note2d === null; }) && lookTiles.length === 12 && lookTiles.every(function (g) { var own = g.n - g.locked; return g.thumbs === own && g.drawn === own && g.thW === 64 && g.thPx && g.ink > 40 && g.distinct === own && g.lockedThumbs === 0; }) && lookGroups.every(function (g) { return !g.color || g.thumbs === 0; }),
      '옷장 (3D): 가진 타일마다 그림 (32×32 → 64px pixelated · 다 그려짐 · 빈 그림 없음 · 한 묶음 안에서 서로 다른 그림) · 안 가진 (잠긴) 타일엔 그림 없음 · 색 동그라미엔 그림 없음 ' + JSON.stringify(lookTiles.map(function (g) { return [g.part, g.n, g.locked, g.thumbs, g.drawn, g.distinct, g.ink, g.thW, g.lockedThumbs]; })));
    ok(stage0 && stage0.w === 64 && stage0.h === 96 && stage0.cw === 128 && stage0.ch === 192 && stage0.px && stage0.role === 'img' && stage0.label === '내 모습 앞모습' && stage0.ink > 300 && lookSt.hair.turn === '뒤 보기', '옷장 (3D): 전신 미리보기 64×96 → 128×192px pixelated · role=img 앞모습 · 그려짐 · 뒤 보기 단추 ' + JSON.stringify(stage0));
    ok(lookAll.map(function (x) { return x.now; }).join(' / ') === '단발 · 삐죽 · 금발 / 동그란 · 흑갈색 · 눈썹 없음 / 살구 · 세모코 · 미소 · 볼 없음 / 동글 · 원피스 / 단화 / 리본' && lookAll.every(function (x) { return !x.nowEl; }), '옷장 (3D): 미리보기 그림 이름 (읽어 주기) = 그 갈래에서 지금 고른 것 · 그림 밑 보이는 한 줄은 없음 ' + JSON.stringify(lookAll.map(function (x) { return x.now; })));
    await page.click('#look-turn'); var lookBack = await lookRead(page);
    await page.click('#look-turn'); var lookFront = await lookRead(page);
    ok(lookBack.turn === '앞 보기' && lookBack.stage.label === '내 모습 뒷모습' && lookBack.stage.ink > 300 && lookBack.stage.sig !== stage0.sig && lookFront.turn === '뒤 보기' && lookFront.stage.label === '내 모습 앞모습' && lookFront.stage.sig === stage0.sig,
      "옷장 (3D): '뒤 보기' → 뒷모습 그림 + 단추는 '앞 보기' · 다시 누르면 처음 앞모습 그대로 " + JSON.stringify([lookBack.turn, lookBack.stage.label, lookFront.turn, lookFront.stage.label]));
  } else {
    ok(lookAll.every(function (x) { return x.noShot && /미리보기가 없어/.test(x.note2d || '') && !x.stage && x.turn === null && x.canvases === 0; }), '옷장 (2D): 그림 없는 글자 타일 + 안내 한 줄 · 전신 칸 없음');
  }
  /* 키보드: 탭 줄에서 화살표(세로 · 가로) · Home · End — 포커스가 가면 바로 고른다 · 끝에서 처음으로 돈다 */
  await lookTabGo(page, 'hair'); await page.focus('#look-tab-hair');
  var lookKeys = [];
  for (var lookKey of ['ArrowDown', 'End', 'ArrowDown', 'ArrowUp', 'Home', 'ArrowRight', 'ArrowLeft']) {
    await page.keyboard.press(lookKey);
    lookKeys.push(await page.evaluate(function () { var s = document.querySelector('#look-rail [aria-selected="true"]'); return (s ? s.dataset.tab : '?') + '|' + (document.activeElement ? document.activeElement.id : '') + '|' + document.getElementById('look-items').getAttribute('aria-labelledby') + '|' + document.getElementById('look-sheet').open; }));
  }
  ok(lookKeys.join(' ') === ['eyes', 'acc', 'hair', 'acc', 'hair', 'eyes', 'hair'].map(function (id) { return id + '|look-tab-' + id + '|look-tab-' + id + '|true'; }).join(' '), '옷장 키보드: ↓ 눈 · End 장식 · ↓ 머리(돈다) · ↑ 장식 · Home 머리 · → 눈 · ← 머리 — 포커스와 고른 탭이 같이 간다 ' + JSON.stringify(lookKeys.map(function (k) { return k.split('|')[0]; })));
  /* '더 있다' 띠: 고를 것 칸에 굴릴 것이 남았을 때만 #look-body.more — 끝까지 굴리면 꺼지고, 올리면 다시 */
  var moreTab = LOOK_IDS.filter(function (id) { return lookSt[id].room > 4; })[0];
  ok(lookAll.every(function (x) { return x.more === (x.room > 4); }) && !!moreTab, "옷장: 굴릴 것이 남은 갈래에만 '더 있다' 띠 (#look-body.more) " + JSON.stringify(lookAll.map(function (x) { return [x.sel, x.more, x.room]; })));
  if (moreTab) {
    await lookTabGo(page, moreTab);
    await page.evaluate(function () { var it = document.getElementById('look-items'); it.scrollTop = it.scrollHeight; });
    await page.waitForFunction(function () { return !document.getElementById('look-body').classList.contains('more'); }, null, { timeout: 3000 }).catch(function () {});
    var moreEnd = await page.evaluate(function () { var it = document.getElementById('look-items'), r = { more: document.getElementById('look-body').classList.contains('more'), top: it.scrollTop }; it.scrollTop = 0; return r; });
    await page.waitForFunction(function () { return document.getElementById('look-body').classList.contains('more'); }, null, { timeout: 3000 }).catch(function () {});
    var moreTop = await page.evaluate(function () { return document.getElementById('look-body').classList.contains('more'); });
    ok(!moreEnd.more && moreEnd.top > 4 && moreTop, "옷장 (" + moreTab + "): 끝까지 굴리면 '더 있다' 띠가 꺼지고 · 맨 위로 오면 다시 켜진다 " + JSON.stringify([moreEnd, moreTop]));
  }
  /* 고르기: 타일 · 색을 누르면 바로 저장 · 방의 캐릭터 · 전신 미리보기 · 아래 한 줄 · 보이는 타일 그림이 같이 바뀐다 */
  await lookTabGo(page, 'hair');
  if (CAN_SHOT) {
    var hairSig0 = (await lookRead(page)).groups[0].sigs;
    await page.click('#look-items .preset[data-part="hairColor"][data-id="pink"]');
    var hairPink = await lookUntil(page, function (x) { return x.groups[0].sigs.every(function (s, i) { return s !== hairSig0[i]; }); });
    await page.click('#look-items .preset[data-part="hairColor"][data-id="blonde"]');
    var hairBack = await lookUntil(page, function (x) { return x.groups[0].sigs.join() === hairSig0.join(); });
    ok(hairPink.groups[0].sigs.every(function (s, i) { return s !== hairSig0[i]; }) && hairPink.now === '단발 · 삐죽 · 분홍' && hairPink.stage.sig !== stage0.sig && hairBack.groups[0].sigs.join() === hairSig0.join() && hairBack.stage.sig === stage0.sig,
      '옷장 (3D): 머리 색을 바꾸면 보이는 머리 타일 여섯 장이 전부 그 색으로 다시 그려진다 (전신 · 아래 한 줄도) · 되돌리면 그림도 제자리 ' + JSON.stringify([hairPink.now, lookOn(hairPink), lookOn(hairBack)]));
  }
  await page.click('#look-items .look-tile[data-part="hair"][data-id="long"]');
  var pickHair = await lookRead(page);
  await lookTabGo(page, 'eyes');
  await page.click('#look-items .preset[data-part="eyeColor"][data-id="sea"]');
  await page.click('#look-items .look-tile[data-part="eyes"][data-id="smile"]');
  var pickEyes = await lookRead(page);
  await lookTabGo(page, 'face');
  var pickFace = await lookRead(page);
  var pc = await page.evaluate(function () {
    var stored = JSON.parse(localStorage.getItem('ppolppol_v2')).settings.player, cur = (APP.scene.player && APP.scene.player()) ? APP.scene.player().look : undefined;
    return { saved: APP.state.settings.player, stored: stored, look: cur, setFn: typeof APP.scene.setPlayer };
  });
  console.log('   look pick:', JSON.stringify({ hair: lookOn(pickHair), eyes: lookOn(pickEyes), now: [pickHair.now, pickEyes.now], eye: pickEyes.eye, saved: pc.saved, look: pc.look }));
  ok(pc.saved.hair === 'long' && pc.saved.eyeColor === 'sea' && pc.saved.eyes === 'smile' && pc.saved.hairColor === 'blonde' && pc.stored && pc.stored.hair === 'long' && pc.stored.eyeColor === 'sea' && pc.stored.eyes === 'smile',
    '옷장: 긴생머리 · 바다색 눈 · 웃는 눈 → settings.player 에 저장 (localStorage ppolppol_v2) · 안 누른 것은 그대로');
  ok(lookOn(pickHair) === 'long,spiky,blonde' && lookOn(pickEyes) === 'smile,sea,none' && /눈 색이 안 보여/.test(pickEyes.eye || ''), '옷장: 누른 것만 켜짐 (묶음마다 하나) · 웃는 눈이면 눈 색 안내가 바뀐다 ' + JSON.stringify([lookOn(pickHair), lookOn(pickEyes), pickEyes.eye]));
  if (pp.mode === '3d' && pc.setFn === 'function') ok(pc.look && pc.look.hair === 'long' && pc.look.eyeColor === 'sea' && pc.look.eyes === 'smile', '옷장 (3D): scene.player().look 이 고른 대로 ' + JSON.stringify(pc.look));
  else console.log('   (skip) scene.setPlayer 없음 (' + pp.mode + ' · ' + pc.setFn + ') → look 검사 건너뜀');
  if (CAN_SHOT) ok(pickHair.stage.sig !== stage0.sig && pickEyes.stage.sig !== pickHair.stage.sig && pickHair.now === '긴생머리 · 삐죽 · 금발' && pickEyes.now === '웃는 · 바다색 · 눈썹 없음' && pickFace.groups.every(function (g, i) { return g.drawn === g.n && g.sigs.every(function (s, j) { return s !== lookSt.face.groups[i].sigs[j]; }); }),
    '옷장 (3D): 고르면 전신 미리보기 · 아래 한 줄이 바뀌고 (머리 · 눈) · 다른 갈래의 타일 그림도 지금 모습(긴생머리 · 웃는 눈)으로 그려진다 ' + JSON.stringify([pickHair.now, pickEyes.now]));
  if (CAN_SHOT) await page.click('#look-turn');   /* 뒷모습인 채로 닫는다 — 다시 열면 앞모습부터 (2d 에서 본다) */
  await page.click('#look-close'); await page.waitForSelector('#look-sheet[open]', { state: 'hidden' });
  await page.waitForFunction(function (t) { return document.getElementById('set-look-sum').textContent === t; }, '긴생머리 · 원피스 · 리본', { timeout: 3000 }).catch(function () {});   /* close 이벤트는 닫힌 뒤 한 박자 늦게 온다 — 요약 줄은 그때 바뀐다 */
  var port1 = await portSig(page);
  var lookClosed = await page.evaluate(function () { return { under: document.getElementById('settings-sheet').open, dlg: document.querySelectorAll('dialog[open]').length, sum: document.getElementById('set-look-sum').textContent, focus: document.activeElement && document.activeElement.id }; });
  ok(!lookClosed.under && lookClosed.dlg === 0 && lookClosed.sum === '긴생머리 · 원피스 · 리본' && lookClosed.focus === 'btn-settings', "옷장: '다 골랐어' → 설정으로 돌아가지 않고 장면으로 (열린 판 0 · 12-01 P0-7) · 요약 줄이 새 모습 · 포커스는 설정 단추로 " + JSON.stringify(lookClosed));
  if (port0 && port1) ok(port0.ink > 0 && port1.h !== port0.h, '옷장을 닫으면 설정의 미리보기 그림도 새 모습으로 다시 그려진다');
  /* 새로고침 = 같은 저장소를 읽는 새 탭: 고른 모습이 그대로 · 장면도 그 모습으로 시작 (3D + player().look 이 있을 때) */
  var P2 = await s.ctx.newPage(); watchErrors(P2, s.bag);
  if (useStubs) { await P2.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') }); if (haveReal) await P2.route(/\/js\/(world|brain)\.js$/, function (route) { return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed by tools/smoke.js */' }); }); }
  await P2.addInitScript({ content: "window.__ppolTest = { today: '" + DAY1 + "', forceKind: 'out' };" });
  await routeWiki(P2, 'ok'); await routeRepo(P2, O);
  await P2.goto(O + '/index.html?dev=0&slow=' + SPEED);
  await P2.waitForFunction(function () { return window.APP && APP.state.octopus.name === '뚜루'; }, null, { timeout: 20000 });
  await P2.click('#btn-settings'); await P2.waitForSelector('#settings-sheet[open]');
  var sum2 = await P2.evaluate(function () { return document.getElementById('set-look-sum').textContent; });
  await P2.click('#set-look-open'); await P2.waitForSelector('#look-sheet[open]');
  var pr2 = await P2.evaluate(function () {
    var on = function (cat) { var q = document.querySelector('#look-items [data-part="' + cat + '"][aria-pressed="true"]'); return q ? q.dataset.id : null; };
    var cur = (APP.scene.player && APP.scene.player()) ? APP.scene.player().look : undefined, tab = document.querySelector('#look-rail [aria-selected="true"]').dataset.tab, hair = on('hair');
    document.getElementById('look-tab-eyes').click();   /* 탭 누름은 그 자리에서 다시 그린다 → 바로 읽어도 된다 */
    return { saved: APP.state.settings.player, tab: tab, on: [hair, on('eyeColor'), on('eyes')], look: cur, mode: APP.sceneMode, setFn: typeof APP.scene.setPlayer };
  });
  pr2.sum = sum2;
  await P2.close();
  console.log('   look reload:', JSON.stringify(pr2));
  ok(pr2.saved.hair === 'long' && pr2.saved.eyeColor === 'sea' && pr2.saved.eyes === 'smile' && pr2.sum === '긴생머리 · 원피스 · 리본' && pr2.tab === 'hair' && pr2.on.join() === 'long,sea,smile', '내 모습: 새로 연 탭에서도 고른 모습 그대로 (저장 · 요약 줄 · 옷장의 켜진 타일 — 옷장은 첫 갈래 머리부터)');
  if (pr2.mode === '3d' && pr2.setFn === 'function') ok(pr2.look && pr2.look.hair === 'long' && pr2.look.eyes === 'smile', '내 모습 (3D): 새로 연 탭의 장면이 저장된 모습으로 시작 (opts.player) ' + JSON.stringify(pr2.look));
  /* 2c. 불러오기 · 전체 초기화 · 옛 저장 부팅 (리뷰 11-08: importJSON·resetAll 이 renderAll 만 불러 설정 칩은 새 값인데 3D 캐릭터·미리보기는 옛 모습이었다).
         저장소를 공유하지 않는 새 컨텍스트에서 — storage 이벤트로 본 탭 기록을 흔들지 않게 */
  var s3 = await newPage(browser, 'ok', [{ content: "window.__ppolTest = { today: '" + DAY1 + "', forceKind: 'out' };" }]);
  await routeRepo(s3.page, O);
  await s3.page.goto(O + '/index.html?dev=0&slow=' + SPEED);
  await s3.page.waitForSelector('#name-dialog[open]', { timeout: 20000 });
  await s3.page.fill('#name-in', '뚜루'); await s3.page.click('#name-form button[type=submit]');
  await s3.page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  var io = await s3.page.evaluate(function () {
    function look() { var p = APP.scene.player && APP.scene.player(); return p ? [p.look.hair, p.look.hairColor, p.look.acc].join() : 'none'; }
    APP.setPlayerPart('hair', 'twin'); APP.setPlayerPart('hairColor', 'pink'); APP.setPlayerPart('acc', 'catears');
    var txt = JSON.stringify(APP.state), exported = look();   /* 내보내기 = 이 기록의 JSON */
    APP.setPlayerPart('hair', 'bob'); APP.setPlayerPart('hairColor', 'blonde'); APP.setPlayerPart('acc', 'ribbon');
    var before = look(), r = APP.importJSON(txt), after = look(), sv = APP.state.settings.player;
    return { mode: APP.sceneMode, exported: exported, before: before, r: r, after: after, saved: [sv.hair, sv.hairColor, sv.acc].join() };
  });
  console.log('   import:', JSON.stringify(io));
  ok(io.r === true && io.exported === 'twin,pink,catears' && io.before === 'bob,blonde,ribbon' && io.saved === 'twin,pink,catears' && (io.mode !== '3d' || io.after === 'twin,pink,catears'), '불러오기: settings.player 와 장면 look 이 같이 바뀐다 (양갈래 · 분홍 · 고양이귀) ' + io.after);
  /* 전체 초기화 = 설정 시트의 단추 두 번 (첫 탭은 '정말?' 무장) */
  await s3.page.click('#btn-settings'); await s3.page.waitForSelector('#settings-sheet[open]');
  await resetTwice(s3.page);
  await s3.page.waitForSelector('#name-dialog[open]', { timeout: 10000 });
  var rs = await s3.page.evaluate(function () { var p = APP.scene.player && APP.scene.player(), d = SCENE3D.PLAYER_DEFAULT; return { mode: APP.sceneMode, reset: p ? [p.look.hair, p.look.hairColor, p.look.acc].join() : 'none', def: [d.hair, d.hairColor, d.acc].join(), sameDef: JSON.stringify(APP.state.settings.player) === JSON.stringify(d) }; });
  console.log('   reset:', JSON.stringify(rs));
  ok(rs.sameDef && (rs.mode !== '3d' || rs.reset === rs.def), '전체 초기화: settings.player 와 장면 look 이 기본값으로 · 이름 대화창 ' + rs.reset);
  /* 옛 저장(settings.player 가 문자열/없음)으로 부팅 → 그 칸만 기본값, 기록은 그대로 */
  /* 11-21: 기록은 앱이 뜨기 전에 넣는다 (쪽에서 그냥 쓰면 떠나는 순간 앱의 저장이 덮는다). born 이 있는 기록 = 이미 있던 사람 → 예전 기본 모습 */
  await s3.page.addInitScript({ content: "(function () { var v = sessionStorage.getItem('__inj'); if (v) { sessionStorage.removeItem('__inj'); localStorage.setItem('ppolppol_v2', v); } })();" });
  await s3.page.evaluate(function () { var k = 'ppolppol_v2', o = JSON.parse(localStorage.getItem(k)); o.octopus.name = '뚜루'; o.octopus.born = '2026-11-03T10:00:00.000Z'; o.settings.player = 'bob'; sessionStorage.setItem('__inj', JSON.stringify(o)); });
  await s3.page.reload();
  await s3.page.waitForFunction(function () { return window.APP && APP.state && APP.scene; }, null, { timeout: 20000 });
  var old = await s3.page.evaluate(function () { var p = APP.scene.player && APP.scene.player(); return { sameDef: JSON.stringify(APP.state.settings.player) === JSON.stringify(SCENE3D.PLAYER_LEGACY), look: p ? p.look.hair : null, name: APP.state.octopus.name }; });
  ok(old.sameDef && old.look === 'bob' && old.name === '뚜루', '옛 저장(settings.player 가 문자열) 부팅: 내 모습만 예전 기본값 (11-21: 이미 있던 기록은 새 기본 모습으로 바뀌지 않는다) 으로, 기록은 그대로 ' + JSON.stringify(old));
  ok(s3.bag.length === 0, '[S 불러오기·초기화] 페이지 에러/콘솔 에러 0' + (s3.bag.length ? ' → ' + s3.bag.join(' | ') : ''));
  await s3.ctx.close();
  /* 2d. 옷장 다시 열기 → 마지막에 보던 갈래 · 앞모습부터 → 기본 모습으로 되돌린다 (뒤 검사·스크린샷은 기본 모습으로) → 320–412 px · 픽셀·시스템 · 여섯 갈래 넘침 검사 → Esc 는 옷장만 닫는다 */
  await page.click('#btn-settings'); await page.waitForSelector('#settings-sheet[open]');   /* 12-01 P0-7: 옷장을 닫으면 설정도 닫혀 있다 — 다시 연다 */
  await page.click('#set-look-open'); await page.waitForSelector('#look-sheet[open]'); await lookWait(page);
  var lookRe = await lookRead(page);
  ok(lookRe.sel === 'face' && lookRe.focus === 'look-h' && (!CAN_SHOT || (lookRe.turn === '뒤 보기' && lookRe.stage.label === '내 모습 앞모습')), '옷장을 다시 열면: 마지막에 보던 갈래(얼굴) 그대로 · 미리보기는 앞모습부터 ' + JSON.stringify([lookRe.sel, lookRe.turn, lookRe.stage && lookRe.stage.label]));
  await lookTabGo(page, 'eyes');
  await page.click('#look-items .preset[data-part="eyeColor"][data-id="dark"]');
  await page.click('#look-items .look-tile[data-part="eyes"][data-id="round"]');
  await lookTabGo(page, 'hair');
  await page.click('#look-items .look-tile[data-part="hair"][data-id="bob"]');
  var lookDef = await lookRead(page);
  if (CAN_SHOT) ok(lookDef.stage.sig === stage0.sig && lookDef.now === '단발 · 삐죽 · 금발', '옷장 (3D): 기본 모습으로 되돌리면 전신 미리보기도 처음 그림 그대로 (' + lookDef.now + ')');
  var lookWide = [];
  for (var lookW of [320, 360, 412]) {
    await page.setViewportSize({ width: lookW, height: 740 });
    for (var lookFont of ['pixel', 'system']) {
      await page.evaluate(function (f) { document.documentElement.setAttribute('data-font', f); }, lookFont);
      for (var lookT of LOOK_IDS) {
        await page.click('#look-tab-' + lookT);
        await page.waitForFunction(function (narrow) { var b = document.getElementById('look-body'), it = document.getElementById('look-items'), r = document.getElementById('look-rail'); return r.getAttribute('aria-orientation') === (narrow ? 'horizontal' : 'vertical') && b.classList.contains('more') === (it.scrollHeight - it.clientHeight - it.scrollTop > 4); }, lookW < 360, { timeout: 3000 }).catch(function () {});
        var lookM = await page.evaluate(function () {
          var d = document.getElementById('look-sheet'), b = document.getElementById('look-body'), it = document.getElementById('look-items'), rail = document.getElementById('look-rail'), k = document.getElementById('look-close').getBoundingClientRect(), dr = d.getBoundingClientRect(), cols = {}, tabs = [].slice.call(rail.querySelectorAll('[role=tab]'));
          [].forEach.call(it.querySelectorAll('.look-tile'), function (t) { cols[Math.round(t.getBoundingClientRect().left)] = 1; });
          var names = [].map.call(it.querySelectorAll('.look-name'), function (n) { return n.scrollWidth - n.clientWidth; }).concat(tabs.map(function (t) { return t.scrollWidth - t.clientWidth; }));
          return { sheet: d.scrollWidth - d.clientWidth, v: d.scrollHeight - d.clientHeight, doc: document.documentElement.scrollWidth, items: it.scrollWidth - it.clientWidth, name: Math.max.apply(null, names.concat([0])),
            closeIn: k.top >= 0 && k.bottom <= window.innerHeight + 0.5 && k.left >= 0 && k.right <= window.innerWidth + 0.5, inView: dr.left >= -0.5 && dr.right <= window.innerWidth + 0.5 && dr.top >= -0.5,
            ori: rail.getAttribute('aria-orientation'), cols: Object.keys(cols).length, tabMin: Math.round(Math.min.apply(null, tabs.map(function (t) { var r = t.getBoundingClientRect(); return Math.min(r.width, r.height); })) * 10) / 10,
            moreOk: b.classList.contains('more') === (it.scrollHeight - it.clientHeight - it.scrollTop > 4) };
        });
        lookM.w = lookW; lookM.font = lookFont; lookM.tab = lookT; lookWide.push(lookM);
      }
      if (lookFont === 'pixel' && lookW !== 412) { await lookTabGo(page, 'hair'); await page.waitForTimeout(350); await page.screenshot({ path: path.join(SHOTS, 'look-' + lookW + '.png') }); }
    }
  }
  await page.evaluate(function () { document.documentElement.setAttribute('data-font', 'pixel'); });
  await page.setViewportSize({ width: 360, height: 740 });
  await page.waitForFunction(function () { return document.getElementById('look-rail').getAttribute('aria-orientation') === 'vertical'; }, null, { timeout: 3000 }).catch(function () {});
  var lookBad = lookWide.filter(function (x) { return x.sheet > 0 || x.v > 0 || x.doc > x.w || x.items > 0 || x.name > 0 || !x.closeIn || !x.inView || !x.moreOk || x.ori !== (x.w < 360 ? 'horizontal' : 'vertical') || x.tabMin < 44 || (CAN_SHOT && x.cols !== 2); });
  console.log('   look wide:', JSON.stringify(lookWide.filter(function (x) { return x.tab === 'hair'; }).map(function (x) { return [x.w, x.font, x.ori, x.cols, x.tabMin]; })));
  ok(lookWide.length === 36 && !lookBad.length, '옷장 320–412 px · 픽셀·시스템 · 여섯 갈래: 가로·세로 넘침 없음 · 이름 안 잘림 · 닫기 단추가 화면 안 · 탭 44px 이상 · 타일 두 줄(3D) · 320 px 에선 탭이 가로 줄 (aria-orientation 도 따라간다)' + (lookBad.length ? ' ✗ ' + JSON.stringify(lookBad.slice(0, 6)) : ''));
  await page.keyboard.press('Escape'); await page.waitForSelector('#look-sheet[open]', { state: 'hidden' });
  await page.waitForFunction(function (t) { return document.getElementById('set-look-sum').textContent === t; }, '단발 · 원피스 · 리본', { timeout: 3000 }).catch(function () {});   /* close 이벤트는 닫힌 뒤 한 박자 늦게 온다 — 요약 줄은 그때 바뀐다 */
  var port2 = await portSig(page);
  var lookEnd = await page.evaluate(function () { return { under: document.getElementById('settings-sheet').open, dlg: document.querySelectorAll('dialog[open]').length, sum: document.getElementById('set-look-sum').textContent, focus: document.activeElement && document.activeElement.id, def: JSON.stringify(APP.state.settings.player) === JSON.stringify(SCENE3D.PLAYER_LEGACY) }; });
  ok(!lookEnd.under && lookEnd.dlg === 0 && lookEnd.sum === '단발 · 원피스 · 리본' && lookEnd.focus === 'btn-settings' && lookEnd.def && (!port0 || (!!port2 && port2.h === port0.h)), "Esc 는 옷장을 닫고 장면으로 (설정은 '모습 바꾸기' 때 이미 닫힘 · 열린 판 0 · 12-01 P0-7) · 요약 줄 · 미리보기 · 저장이 기본 모습으로 · 포커스는 설정 단추로 " + JSON.stringify(lookEnd));
  await page.click('#btn-settings'); await page.waitForSelector('#settings-sheet[open]');   /* 아래 소리 칸 검사는 설정 안에서 */

  ok(st.music && st.sfx, '설정: 소리 칸 (js/audio.js 가 붙인 음악 · 효과음 크기)');
  /* 소리 켜기·끄기 (주인 11-08 "환경 설정에서 음량 음소거 하게"): 장면 위 스피커는 없고, 설정 › 소리 칸 맨 위 '켜기' 체크 칸 하나 — AUDIO 상태와 같이 간다 */
  function sndNow() { return page.evaluate(function () {
    var c = document.getElementById('set-sound'), row = c && c.closest('label'), h = document.getElementById('rs-sound'), r = row && row.getBoundingClientRect(), n = document.getElementById('rs-sound-note');
    return { ctl: [].map.call(document.querySelectorAll('#scene-ctl button'), function (x) { return x.id; }).join(','), speaker: !!document.querySelector('#btn-sound, .sound-btn, #scene-ctl [aria-label*="소리"]'),
      has: !!c, type: c && c.type, name: row && row.textContent.trim(), cls: row && row.className, first: !!h && !!row && (h.closest('summary') || h).nextElementSibling === row && !!(row.compareDocumentPosition(document.getElementById('set-music')) & Node.DOCUMENT_POSITION_FOLLOWING) && !!(row.compareDocumentPosition(document.getElementById('set-sfx')) & Node.DOCUMENT_POSITION_FOLLOWING),
      checked: c && c.checked, en: AUDIO.enabled(), avail: AUDIO.state().available, focusable: !!c && c.tabIndex >= 0 && !c.disabled, h: r ? Math.round(r.height) : 0, note: n ? (n.hidden ? '' : n.textContent) : null };
  }); }
  var sn0 = await sndNow();
  sn0.axName = await page.getByRole('checkbox', { name: '소리 켜기', exact: true }).count();   /* 화면 낭독기 이름 = 칸 제목 '소리' + 글자 '켜기' (aria-labelledby) */
  console.log('   sound:', JSON.stringify(sn0));
  /* 한 화면 배치 (11-10)엔 맨 앞에 '오늘의 산책' 쪽지 단추가 하나 더 있다 (2D 폴백엔 없다 — 목록이 페이지에 그대로 보여서) */
  ok(!sn0.speaker && (sn0.ctl === 'btn-album,btn-photo,btn-settings' || (yOne && sn0.ctl === 'btn-furn,btn-today,btn-album,btn-photo,btn-settings')), '장면 오른쪽 위 묶음에 소리 단추 없음 (' + (yOne ? '오늘의 산책 · 가구 · ' : '') + '앨범 · 설정뿐) — ' + sn0.ctl);
  ok(sn0.has && sn0.type === 'checkbox' && sn0.name === '켜기' && sn0.axName === 1 && sn0.cls === 'set' && sn0.first && sn0.focusable && sn0.h >= 44, "설정 › 소리 맨 위 '켜기' 체크 칸 ('소리 / 소리' 겹침 없이 · 낭독 이름 '소리 켜기' · 음악 · 효과음 위 · 다른 켜고 끄기 줄과 같은 모양 · Tab 으로 감 · 줄 높이 " + sn0.h + 'px)');
  ok(sn0.avail && sn0.checked === false && sn0.en === false && sn0.note === '', '처음엔 빈 칸 = 꺼짐 (AUDIO 와 같음) · 보통 때 안내 줄 없음');
  await page.click('#set-sound');
  await page.waitForFunction(function () { var x = AUDIO.state(); return x.started && x.ctx === 'running'; }, null, { timeout: 15000 }).catch(function () {});
  var sn1 = await sndNow();
  await page.keyboard.press('Space');   /* 포커스는 체크 칸에 남아 있다 → 키보드로 끈다 */
  await page.waitForTimeout(300);
  var sn2 = await sndNow();
  ok(sn1.checked === true && sn1.en === true && sn2.checked === false && sn2.en === false && sn2.note === '', '체크 칸 톡 → 켜짐 (AUDIO 켜짐 · 체크) · Space → 꺼짐 (빈 칸) — ' + JSON.stringify({ on: [sn1.checked, sn1.en], off: [sn2.checked, sn2.en] }));
  ok(st.motion && st.pixel && st.thumbs, '설정: 모션 · 픽셀 글꼴 · 포스터 썸네일');
  ok(st.stats === '산책 0 · 함께한 날 0 · 읽음 0' && st.data.join('/') === '내보내기/불러오기/전체 초기화' && st.dataH.every(function (x) { return x >= 44; }), '설정 › 기록: 작은 한 줄 + 내보내기 · 불러오기 · 전체 초기화 (보이는 높이 44px 넘음 ' + st.dataH.join('/') + ')');
  ok(/미리 만든 규칙/.test(st.who) && /고른 이는 포스터와 쪽지 뒷면/.test(st.who) && !/MCP|일기/.test(st.who) && !st.pal && st.focus === 'set-h' && !/방 보기/.test(st.text), "설정: '누가 고르나' 한 줄 (MCP 같은 말 없이 · 고른 이는 포스터·쪽지 뒷면) · 플레이어에겐 팔레트 없음 · 포커스는 시트 제목 · '방 보기' 없음");
  /* 문어 색은 설정에서 못 바꾼다 (미용실 2부: 색은 거울 앞에서 문어에게 묻는다 — 시나리오 Y · tools/test-salon.js). 여기엔 슬라이더 · 프리셋 · 개발용 칸이 없고, 처음 색 기록 한 줄 그대로다 (?dev=1 을 직접 붙인 탭의 개발용 칸은 scenarioFirstColor) */
  var c1 = await page.evaluate(function () { var b = document.getElementById('set-body'), c = APP.state.octopus.colors || []; return { hue: !!document.getElementById('set-hue'), dev: !!document.getElementById('set-color-dev'), presets: b.querySelectorAll('.presets .preset, .preset[data-hex]').length, n: c.length, how: c[0] && c[0].how, color: APP.state.octopus.color, saved: APP.state.settings.octColor, stored: JSON.parse(localStorage.getItem('ppolppol_v2')).octopus.color, scene: String(APP.scene.color()).toLowerCase() }; });
  ok(!c1.hue && !c1.dev && c1.presets === 0 && c1.n === 1 && c1.how === 'first' && c1.color === '#e8463c' && c1.saved === c1.color && c1.stored === c1.color && c1.scene === c1.color, '문어 색: 설정엔 바꾸는 칸이 없다 (슬라이더 · 프리셋 · 개발용 칸 0) · 처음 색 기록 한 줄 그대로 ' + JSON.stringify(c1));
  await page.click('#set-reset');
  var rz = await page.evaluate(function () { return { t: document.getElementById('set-reset').textContent, name: APP.state.octopus.name }; });
  ok(/정말/.test(rz.t) && rz.name === '뚜루', '전체 초기화는 2단계 (한 번 누르면 묻기만)');
  /* 거울이 생긴 뒤(등불 2칸)의 설정엔 '문어 색' 제목 + 안내 한 줄이 있다 (누르는 것 없음) — 그 줄까지 넣고 폭을 잰다. 등불은 잠깐만 2칸으로 (저장하지 않는다) */
  await page.keyboard.press('Escape'); await page.waitForSelector('#settings-sheet[open]', { state: 'hidden' });
  var mz = await page.evaluate(function () { var keep = APP.state.room.lantern; APP.state.room.lantern = 2; return { lantern: keep }; });
  await page.click('#btn-settings'); await page.waitForSelector('#settings-sheet[open]');
  mz.row = await page.evaluate(function () { var b = document.getElementById('set-body'), l = document.getElementById('set-color'), h = document.getElementById('set-color-h'); return { hs: [].map.call(b.querySelectorAll('h3'), function (x) { return x.textContent; }), line: l ? l.textContent : '', hue: !!document.getElementById('set-hue'), presets: b.querySelectorAll('.preset[data-hex]').length, h: h ? h.textContent : '', next: !!l && !!h && (h.closest('summary') || h).nextElementSibling === l, ctrls: l ? l.querySelectorAll('button, input, select, a').length : -1, dev: !!document.getElementById('set-color-dev') }; });
  ok(mz.lantern < 2 && mz.row.h === '문어 색' && mz.row.hs.indexOf('문어 색') >= 0 && mz.row.hs.indexOf('문어 색') < mz.row.hs.indexOf('내 모습') && mz.row.next && mz.row.line === '거울 앞에서 뚜루에게 물어볼 수 있어.' && !/\p{Extended_Pictographic}/u.test(mz.row.line) && mz.row.ctrls === 0 && !mz.row.hue && mz.row.presets === 0 && !mz.row.dev, "설정 (등불 2칸 = 거울 뒤): '문어 색' 제목 ('내 모습' 위) + 바로 아래 '거울 앞에서 뚜루에게 물어볼 수 있어.' 한 줄 · 누르는 것 · 색 슬라이더 · 프리셋 · 개발용 칸 없음 " + JSON.stringify(mz.row));
  var wide = [];
  for (var w of [320, 360, 412]) {
    await page.setViewportSize({ width: w, height: 740 });
    for (var font of ['pixel', 'system']) {
      var r = await page.evaluate(function (font) { document.documentElement.setAttribute('data-font', font); var d = document.getElementById('settings-sheet'); return { sheet: d.scrollWidth - d.clientWidth, doc: document.documentElement.scrollWidth }; }, font);
      wide.push({ w: w, font: font, sheet: r.sheet, doc: r.doc });
      if (w === 320 && font === 'pixel') await page.screenshot({ path: path.join(SHOTS, 'settings-320.png') });
    }
  }
  await page.evaluate(function (lv) { document.documentElement.setAttribute('data-font', 'pixel'); APP.state.room.lantern = lv; }, mz.lantern);   /* 잠깐 2칸으로 놓았던 등불을 되돌린다 (저장한 적 없음) */
  await page.setViewportSize({ width: 360, height: 740 });
  var badW = wide.filter(function (x) { return x.sheet > 0 || x.doc > x.w; });
  ok(!badW.length, '설정 시트 (문어 색 안내 줄 포함) 320–412 px · 픽셀·시스템: 가로 넘침 없음' + (badW.length ? ' ✗ ' + JSON.stringify(badW) : ''));
  await page.keyboard.press('Escape'); await page.waitForSelector('#settings-sheet[open]', { state: 'hidden' });
  ok(await page.evaluate(function () { return document.activeElement && document.activeElement.id === 'btn-settings'; }), 'Esc 로 닫으면 포커스는 ⚙ 로');

  /* 3. 등불 · 데모를 누르면 작은 말풍선 (2.5 s · 다시 누르면 닫힘 · polite · 모션 줄이기면 그냥) · 폰 폭에선 첫 줄 = 방 제목 (상태 줄에서 숨긴 것)
        말풍선은 큰 버튼 위에 겹친다 → 말풍선을 누르면 말풍선만 닫히고 산책은 나가지 않는다 · 가로에서 띄운 뒤 세로로 돌려도 옆으로 밀리지 않는다 */
  function tipNow() { return page.evaluate(function () { var t = document.getElementById('tip'), r = t.getBoundingClientRect(), p = document.getElementById('pips').getBoundingClientRect(); return { text: t.textContent, head: (t.querySelector('.tip-head') || {}).textContent || '', line: (t.querySelector('.tip-line') || {}).textContent || '', room: document.getElementById('room-title') ? 'x' : '', show: t.classList.contains('show'), role: t.getAttribute('role'), live: t.getAttribute('aria-live'), left: r.left, right: r.right, top: r.top, pb: p.bottom, vw: innerWidth, docW: document.documentElement.scrollWidth, exp: document.getElementById('pips').getAttribute('aria-expanded'), pl: document.getElementById('pips').getAttribute('aria-label'), numOff: getComputedStyle(document.querySelector('#pips .pips-n')).display === 'none' }; }); }
  await page.click('#pips'); await page.waitForTimeout(300);
  var t1 = await tipNow();
  console.log('   tip:', JSON.stringify(t1));
  /* 한 화면 배치 (11-10)는 폭 ≤ 419 에서 쪽지의 등불 숫자(n/8)도 숨긴다 → 숨긴 것은 설명 머리에 그대로 붙는다: '방 제목 · 등불 n/8' (app.js pipsHead) */
  var t1Head = t1.numOff ? t1.pl : '';   /* 11-21: 방 제목은 뺐다 (주인) — 첫 줄은 숨긴 등불 수뿐 */
  ok(yOne === t1.numOff, '등불 숫자: 한 화면 배치 360 px 에선 쪽지에서 숨김 · 2D 폴백에선 보임 (' + JSON.stringify({ one: yOne, numOff: t1.numOff }) + ')');
  ok(t1.line === '초대한 날마다 한 칸 켜져' && t1.head === t1Head && t1.room === '' && /^등불 \d\/8$/.test(t1.pl) && t1.show && t1.role === 'status' && t1.live === 'polite' && t1.exp === 'true', "등불 누름 → 말풍선 '" + t1.head + "' / '초대한 날마다 한 칸 켜져' (360 px: 첫 줄 = 쪽지에서 숨긴 것" + (t1.numOff ? ' — 등불 수' : ' 없음') + ' · role=status · polite)');
  ok(t1.left >= 15.5 && t1.right <= t1.vw - 15.5 && t1.top >= t1.pb - 0.5 && t1.docW <= t1.vw, '말풍선은 등불 아래 · 화면 안 16px 여백 · 가로 스크롤 없음');
  /* 다시 누르기는 페이지 안 한 틱에서 (느린 기계에서 page.click 이 2.5 s 를 넘겨 저절로 닫힌 뒤 다시 여는 일이 없게) */
  var t2 = await page.evaluate(function () { var t = document.getElementById('tip'), was = t.classList.contains('show'); document.getElementById('pips').click(); return { was: was, show: t.classList.contains('show'), text: t.textContent, exp: document.getElementById('pips').getAttribute('aria-expanded') }; });
  ok(t2.was && !t2.show && t2.text === '' && t2.exp === 'false', '같은 등불을 다시 누르면 닫힘');
  /* 저절로 닫히는 시각은 페이지 안에서 잰다 (부하에 상관없이) */
  var auto = await page.evaluate(function () { return new Promise(function (res) { var t = document.getElementById('tip'), t0 = performance.now(); document.getElementById('pips').click(); var at2 = null; setTimeout(function () { at2 = t.classList.contains('show'); }, 2000); var mo = new MutationObserver(function () { if (!t.classList.contains('show')) { mo.disconnect(); res({ ms: Math.round(performance.now() - t0), at2: at2 }); } }); mo.observe(t, { attributes: true, attributeFilter: ['class'] }); }); });
  ok(auto.at2 === true && auto.ms >= 2450 && auto.ms < 4500, '2.5 s 뒤 저절로 닫힘 (2 s 에는 아직 보임 · ' + auto.ms + ' ms)');
  /* 말풍선 자체를 누르면: 말풍선만 닫히고 아래 큰 버튼은 눌리지 않는다 (산책 안 나감) */
  await page.click('#pips'); await page.waitForTimeout(200);
  var tq = await page.evaluate(function () { var r = document.getElementById('tip').getBoundingClientRect(), g = document.getElementById('btn-go').getBoundingClientRect(), x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2), e = document.elementFromPoint(x, y); return { x: x, y: y, overGo: r.bottom > g.top && r.top < g.bottom, onTip: !!(e && e.closest('#tip')), overScene: (function () { var sc = document.getElementById('scene').getBoundingClientRect(); return x >= sc.left && x <= sc.right && y >= sc.top && y <= sc.bottom; })(), n: APP.state.trips.length }; });   /* overScene: 말풍선이 장면 그림 위에 떠 있다 (DOM 으로는 상태 쪽지의 자식) */
  await page.mouse.click(tq.x, tq.y); await page.waitForTimeout(300);
  var tq2 = await page.evaluate(function () { return { n: APP.state.trips.length, away: document.getElementById('btn-go').classList.contains('away'), show: document.getElementById('tip').classList.contains('show') }; });
  /* 한 화면 배치 (11-10): 말풍선은 위 쪽지 아래(장면 위)에 뜨고 큰 버튼은 맨 아래라 서로 안 겹친다 → 누름을 말풍선이 받는지 · 그 밑(장면)으로 새지 않는지만 본다 */
  if (yOne) ok(!tq.overGo && tq.onTip && tq.overScene && tq2.n === tq.n && !tq2.away && !tq2.show, '한 화면 배치: 말풍선은 큰 버튼과 안 겹침 · 말풍선을 누르면 말풍선만 닫힘 (산책 안 나감) ' + JSON.stringify({ overGo: tq.overGo, onTip: tq.onTip, trips: tq.n + '→' + tq2.n, away: tq2.away }));
  else ok(tq.overGo && tq2.n === tq.n && !tq2.away && !tq2.show, '큰 버튼 위에 겹친 말풍선을 누르면 말풍선만 닫힘 (산책 안 나감) ' + JSON.stringify({ overGo: tq.overGo, trips: tq.n + '→' + tq2.n, away: tq2.away }));
  /* 가로(740)에서 띄운 말풍선: 열린 채 세로로 돌리면 닫히고, 저절로 닫힌 뒤 돌려도 빈 말풍선이 화면 밖에 남지 않는다 */
  await page.setViewportSize({ width: 740, height: 360 }); await page.waitForTimeout(150);
  await page.click('#pips'); await page.waitForTimeout(150);
  await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(200);
  var rot1 = await page.evaluate(function () { return { doc: document.documentElement.scrollWidth, show: document.getElementById('tip').classList.contains('show') }; });
  await page.setViewportSize({ width: 740, height: 360 }); await page.waitForTimeout(150);
  await page.evaluate(function () { document.getElementById('pips').click(); });
  await page.waitForFunction(function () { return !document.getElementById('tip').classList.contains('show'); }, null, { timeout: 6000 });
  await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(200);
  var rot2 = await page.evaluate(function () { var t = document.getElementById('tip'), r = t.getBoundingClientRect(); return { doc: document.documentElement.scrollWidth, right: Math.round(r.right), left: t.style.left }; });
  ok(!rot1.show && rot1.doc <= 360 && rot2.doc <= 360 && rot2.right <= 360 && rot2.left === '', '가로에서 띄운 말풍선 → 세로로 돌려도 가로 스크롤 없음 (열린 채면 닫힘 · 닫힌 뒤엔 자리도 비움) ' + JSON.stringify({ rot1: rot1, rot2: rot2 }));
  /* '데모' 누르는 곳은 말풍선이 닫혀 있을 때 잰다 (열린 말풍선은 꼬리표 바로 밑에 떠서 그 아래쪽 누르는 곳을 덮는다 — 말풍선도 누르면 닫힌다) */
  var tagHit = await page.evaluate(function () { var r = document.getElementById('brain-tag').getBoundingClientRect(); function at(y) { var e = document.elementFromPoint(r.left + r.width / 2, y); return !!(e && e.closest('#brain-tag')); } return at(r.top - 5) && at(r.top + 37); });
  await page.click('#brain-tag'); await page.waitForTimeout(50);
  var bt = await tipNow();
  ok(bt.show && bt.text === '지금은 모델이 아니라 미리 만든 규칙이 골라', "'데모' 누름 → 정직한 한 줄 (" + bt.text + ')');
  var hit = await page.evaluate(function () { function at(id, dy) { var r = document.getElementById(id).getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2 + dy); return !!(e && e.closest('#' + id)); } /* 11-10 위쪽 바: 좁은 폰(≤419)에선 '데모' 꼬리표가 바 아래 왼쪽에 매달려 있다 — 위는 바(이름)라 누르는 곳을 위로 6px 만, 나머지는 아래로 뻗는다 (꼬리표 윗변 −6 … +38 = 44px) */
    var tg = document.getElementById('brain-tag').getBoundingClientRect(), st = document.getElementById('status').getBoundingClientRect(), th = tg.height / 2;
    var tp = document.getElementById('tip').getBoundingClientRect();
    return { tag: at('brain-tag', 0) && at('brain-tag', -th + 1) && at('brain-tag', th - 1) && tp.top >= tg.bottom, pips: at('pips', -19) && at('pips', 19), hang: tg.top >= st.bottom && tg.top - st.bottom <= 6 && tg.width > 0 && tg.left >= 0 }; });
  ok(tagHit && hit.tag && hit.pips && hit.hang, "'데모'·등불 누르는 곳 위아래 44px (보이는 크기는 그대로 · '데모' 는 바 바로 아래에 매달려 늘 보인다 — 제 말풍선이 떠도 안 가려짐) " + JSON.stringify({ zone: tagHit, open: hit }));
  await page.mouse.click(180, 600);   /* 다른 곳을 누르면 닫힘 */
  ok(!(await tipNow()).show, '다른 곳을 누르면 말풍선 닫힘');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.click('#pips');
  var rm = await page.evaluate(function () { var cs = getComputedStyle(document.getElementById('tip')); return { op: cs.opacity, dur: cs.transitionDuration, tf: cs.transform }; });
  ok(rm.op === '1' && /^0s(, 0s)*$/.test(rm.dur) && rm.tf === 'none', '모션 줄이기: 말풍선이 움직임 없이 바로 ' + JSON.stringify(rm));
  await page.screenshot({ path: path.join(SHOTS, 'lantern-tip.png'), clip: { x: 0, y: yOne ? 0 : 200, width: 360, height: 220 } });   /* 한 화면 배치: 쪽지 · 말풍선이 장면 맨 위 */
  await page.mouse.click(180, 600); await page.emulateMedia({ reducedMotion: 'no-preference' });

  /* 4. 큰 버튼 건너뛰기: 나가 있는 동안 "다녀오는 중…" 글자만 (꺼지지 않음 · 44px · 기호 없음 — 주인 11-07) · 바로 한 번 더 톡은 무시 · 0.6 s 뒤(.can-skip) 누르면 바로 데려옴 */
  await page.dblclick('#btn-go');   /* 두 번 톡: 첫 톡이 초대, 바로 이은 둘째 톡(0.6 s 안)은 건너뛰기가 되면 안 된다 */
  var a0 = await page.evaluate(function () { var b = document.getElementById('btn-go'), r = b.getBoundingClientRect(); return { away: b.classList.contains('away'), dis: b.disabled, txt: b.textContent, h: r.height, w: r.width, label: b.getAttribute('aria-label'), skip: !!document.getElementById('btn-skip') }; });
  var g0 = await page.evaluate(function () { return { running: APP.state.trips.some(function (t) { return t.status === 'running'; }), away: document.getElementById('btn-go').classList.contains('away'), can: document.getElementById('btn-go').classList.contains('can-skip') }; });
  console.log('   away button:', JSON.stringify({ a0: a0, g0: g0 }));
  ok(a0.away && !a0.dis && /^다녀오는 중…/.test(a0.txt) && a0.h >= 44 && !a0.skip && /바로/.test(a0.label || ''), "나가 있는 동안 큰 버튼: '다녀오는 중…' · 꺼지지 않음 · 44px 넘음 · 따로 된 건너뛰기 없음");
  ok(g0.running && g0.away && !g0.can, '바로 한 번 더 톡 (0.6 s 안): 건너뛰지 않음 (두 번 톡 보호)');
  await page.waitForSelector('#btn-go.can-skip', { timeout: 5000 });
  var a1 = await page.evaluate(function () { var b = document.getElementById('btn-go'); return { txt: b.textContent, sk: !!b.querySelector('.go-skip, .emo, img'), sym: /[\u2190-\u21FF\u2300-\u23FF\u25A0-\u27BF\u2B00-\u2BFF\uFE0F]|[\uD83C-\uD83E][\uDC00-\uDFFF]/.test(b.textContent + (b.getAttribute('aria-label') || '')) }; });
  ok(a1.txt === '다녀오는 중…' && !a1.sk && !a1.sym, "0.6 s 뒤에도 '다녀오는 중…' 글자만 (⏩ 같은 기호 · 이모지 없음) " + JSON.stringify(a1.txt));
  /* 나가 있는 동안 등불 말풍선을 누르면 말풍선만 닫힌다 (아래 큰 버튼 = 건너뛰기가 눌리지 않는다) */
  await page.evaluate(function () { document.getElementById('pips').click(); });
  var tw = await page.evaluate(function () { var r = document.getElementById('tip').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });
  await page.mouse.click(tw.x, tw.y); await page.waitForTimeout(200);
  var tw2 = await page.evaluate(function () { return { away: document.getElementById('btn-go').classList.contains('away'), st: APP.state.trips[APP.state.trips.length - 1].status, show: document.getElementById('tip').classList.contains('show') }; });
  ok(tw2.away && tw2.st === 'running' && !tw2.show, '나가 있는 동안 말풍선을 눌러도 건너뛰지 않음 (말풍선만 닫힘) ' + JSON.stringify(tw2));
  await page.screenshot({ path: path.join(SHOTS, 'away-skip-button.png') });
  var tS = Date.now(); await page.click('#btn-go'); await waitIdle(page);
  var k1 = await page.evaluate(function () { var t = APP.state.trips[APP.state.trips.length - 1]; return { n: APP.state.trips.length, st: t.status, kind: t.kind, txt: document.getElementById('btn-go').textContent }; });
  ok(k1.n === 1 && k1.st === 'done' && k1.kind === 'out' && Date.now() - tS < 15000 && k1.txt === '산책 갈래?', "0.6 s 뒤 큰 버튼 → 바로 데려옴 (여행 1 · done · 버튼은 다시 '뽈뽈 다녀와' 글자만)");

  /* 5. 놀이방 (8물결): 산책 중 바깥이 보이는 동안 #btn-door = 장면 왼쪽 아래 픽셀 집 단추(data-spot edge, 주인 11-08 밤) → 놀이방 → 오락기 → 달리기 창을 연 채로 산책이 끝까지 ·
        문 소리 훅 open · close (놀이방) · 잠들 때 반응 훅 (D-1) · 창을 닫으면 오락기로 포커스 · 놀이방 그대로 · 구석 쪽지 → 보러 가기 → 다락 (포커스는 다락 문) */
  await page.evaluate(function () { window.__aud.length = 0; });
  await page.click('#btn-go');
  await page.waitForFunction(function () { var d = document.getElementById('btn-door'); return APP.oct.state === 'away' && APP.scene.view() === 'exterior' && !d.hidden && d.dataset.spot === 'edge'; }, null, { timeout: 30000 });
  var r0 = await page.evaluate(function () { return document.querySelectorAll('#log .lrow').length; });
  var ed = await page.evaluate(function () {
    var d = document.getElementById('btn-door'), r = d.getBoundingClientRect(), sc = document.getElementById('scene'), s = sc.getBoundingClientRect(), cs = getComputedStyle(sc), q = d.querySelector('.door-box').getBoundingClientRect(), g = document.querySelector('#btn-settings .snd-box').getBoundingClientRect();   /* 맨 오른쪽 ⚙ (앨범 아이콘이 있으면 그 왼쪽에 하나 더) */
    var gap = [q.left - s.left - parseFloat(cs.borderLeftWidth), s.bottom - parseFloat(cs.borderBottomWidth) - q.bottom], gear = [s.right - parseFloat(cs.borderRightWidth) - g.right, g.top - s.top - parseFloat(cs.borderTopWidth)];
    return { w: r.width, h: r.height, corner: r.right < s.left + s.width / 2 && r.top > s.top + s.height / 2, gap: gap.map(Math.round), gear: gear.map(Math.round), box: q.width, img: d.querySelector('img.door-ico').naturalWidth === 16, icon: d.querySelector('img.door-ico').getAttribute('data-icon') };
  });
  ok(ed.w >= 44 && ed.h >= 44 && ed.corner && ed.gap[0] === 8 && ed.gap[1] === 8 && ed.box >= 30 && ed.img && ed.icon === 'ctl/home', '산책 중 바깥이 보이는 동안: 놀이방 가는 단추는 장면 왼쪽 아래 빨간 지붕 집 (44px · 16×16 그림 · 보이는 상자는 틀에서 8px 안쪽 — 설정 아이콘은 11-10 부터 위쪽 바 안의 납작한 그림이라 간격을 견주지 않는다) ' + JSON.stringify(ed));
  /* 11-15: 산책 중엔 집 단추 오른쪽에 마당 가장자리 단추 (#btn-yard, 갈래 D) 도 있다 — 말풍선은 둘 다 비킨다. 왼쪽 아래 무리의 오른쪽 끝(보이는 마지막 상자)을 기준으로 잰다 */
  var av = await page.evaluate(function () {
    var q = document.querySelector('#btn-door .door-box').getBoundingClientRect(), y = document.getElementById('btn-yard'), yb = y && !y.hidden && y.dataset.spot === 'edge' ? (y.querySelector('.door-box') || y).getBoundingClientRect() : null, R = yb && yb.width ? Math.max(q.right, yb.right) : q.right;
    return { yard: !!yb, door: UIART.avoidCtl({ left: q.right - 10, right: q.right + 100, top: q.top + 2, bottom: q.bottom - 2 }, 4) - (R - q.right), clear: UIART.avoidCtl({ left: R + 5, right: R + 120, top: q.top, bottom: q.bottom }, 4) };
  });
  ok(Math.round(av.door) === 14 && av.clear === 0, '말풍선 ↔ 바깥의 집 단추 (왼쪽 아래, 마당 단추가 있으면 그것까지): 겹치면 무리 오른쪽 4px 까지 비킴 ' + JSON.stringify(av));
  await page.click('#btn-door');
  await page.waitForFunction(function () { var m = document.getElementById('btn-machine'); return APP.scene.view() === 'play' && m && !m.hidden; }, null, { timeout: 20000 });
  var d0 = await page.evaluate(function () { return { running: APP.state.trips.some(function (t) { return t.status === 'running'; }), door: window.__aud.filter(function (a) { return a.n === 'door'; }).map(function (a) { return a.d.act + ':' + a.d.room; }), focus: document.activeElement && document.activeElement.id, place: APP.scene.place() }; });
  ok(d0.running && d0.door.join() === 'open:play,close:play' && d0.focus === 'btn-play-door' && d0.place === 'exterior', "산책 중 놀이방으로: 문 소리 훅 door { act: 'open' } → { act: 'close' } (room 'play') · 포커스는 놀이방 문 · 이야기 장소는 바깥 그대로 " + JSON.stringify(d0));
  await clickSpot(page, '#btn-machine');
  await page.waitForSelector('#runner-dlg[open]');
  ok(await page.evaluate(function () { return RUNNER.live() && RUNNER.live().state === 'ready'; }), '오락기 → 다락방 달리기 창 (준비)');
  /* 11-24: 놀이방 (달리기 창) 에 있는 동안 돌아오면 기록은 그 시각에 저장 (done) · 귀가 장면은 다락에 들어설 때 (APP.homeWaiting) — 잠들기 · 그 소리 훅도 그 뒤 */
  await page.waitForFunction(function () { return APP.state.trips.every(function (t) { return t.status === 'done'; }) && APP.homeWaiting === true; }, null, { timeout: 120000 });
  await page.waitForTimeout(300);
  var d1 = await page.evaluate(function () {
    var t = APP.state.trips[APP.state.trips.length - 1], r = t.reaction !== undefined ? t.reaction : (t.receipt || {}).reaction, four = ['폴짝', '우쭐', '덤덤', '졸림'].indexOf(r) >= 0;
    var want = four ? r : (typeof t.reactionRaw === 'string' && t.reactionRaw.trim() ? t.reactionRaw : (typeof r === 'string' && r.trim() ? r : null));
    var sl = window.__aud.filter(function (a) { return a.n === 'state' && a.d.state === 'sleep'; });
    return { open: document.getElementById('runner-dlg').open, rows: document.querySelectorAll('#log .lrow').length, st: t.status, oct: APP.state.octopus.state, sleep: sl.length, has: sl.length ? sl[sl.length - 1].has : false, got: sl.length ? sl[sl.length - 1].d.reaction : undefined, want: want, view: APP.scene.view() };
  });
  console.log('   door walk:', JSON.stringify(Object.assign({ rows0: r0 }, d1)));
  ok(d1.open && d1.st === 'done' && d1.rows > r0 && d1.view === 'play', '달리기 창을 연 채로 산책이 끝까지 (로그 행 ' + r0 + ' → ' + d1.rows + ' · 창은 그대로 · 놀이방 그대로)');
  /* 미루는 동안: 새 잠들기 훅 없음 · 마무리 행도 아직 (앞 단계의 낮잠 훅이 __aud 에 남아 있을 수 있어 수를 세어 둔다) */
  await page.waitForTimeout(2000);
  var d1b = await page.evaluate(function () { return { sleep: window.__aud.filter(function (a) { return a.n === 'state' && a.d.state === 'sleep'; }).length, rows: document.querySelectorAll('#log .lrow').length, wait: APP.homeWaiting }; });
  ok(d1b.wait && d1b.sleep === d1.sleep && d1b.rows === d1.rows, '귀가 장면을 미루는 동안 (2초): 잠들지 않고 마무리 행도 아직 ' + JSON.stringify(d1b));
  await page.screenshot({ path: path.join(SHOTS, 'runner-over-walk.png') });
  await page.keyboard.press('Escape'); await page.waitForSelector('#runner-dlg[open]', { state: 'hidden' });
  var d2 = await page.evaluate(function () { var n = document.getElementById('back-note'); return { focus: document.activeElement && document.activeElement.id, view: APP.scene.view(), note: !n.hidden, txt: document.getElementById('back-note-txt').textContent }; });
  ok(d2.focus === 'btn-machine' && d2.view === 'play', '달리기 창을 닫으면 포커스는 오락기로 · 놀이방 그대로 ' + JSON.stringify(d2));
  ok(d2.note && d2.txt === '뚜루가 돌아왔어.', "놀이방에 있는 동안 문어가 돌아옴 → 구석 쪽지 '뚜루가 돌아왔어.' " + JSON.stringify(d2.txt));
  await page.click('#btn-back-see');
  await page.waitForFunction(function () { return APP.scene.view() === 'attic' && !APP.scene.room() && !APP.scene.ceremony() && document.activeElement && document.activeElement.id === 'btn-door'; }, null, { timeout: 60000 }).catch(function () {});
  var d3 = await page.evaluate(function () { return { view: APP.scene.view(), focus: document.activeElement && document.activeElement.id, note: !document.getElementById('back-note').hidden, door: window.__aud.filter(function (a) { return a.n === 'door'; }).length }; });
  ok(d3.view === 'attic' && d3.focus === 'btn-door' && !d3.note && d3.door === 4, '보러 가기 → 문으로 나와 귀가 장면 → 다락 (쪽지는 걷힘 · 포커스는 다락 문 · 문 소리 넷) ' + JSON.stringify(d3));
  await page.waitForFunction(function () { return !document.getElementById('btn-go').classList.contains('away'); }, null, { timeout: 60000 });
  var d4 = await page.evaluate(function (want) {
    var sl = window.__aud.filter(function (a) { return a.n === 'state' && a.d.state === 'sleep'; });
    return { oct: APP.state.octopus.state, sleep: sl.length, has: sl.length ? sl[sl.length - 1].has : false, got: sl.length ? sl[sl.length - 1].d.reaction : undefined, want: want, rows: document.querySelectorAll('#log .lrow').length };
  }, d1.want);
  ok(d4.oct === 'sleep' && d4.sleep > d1.sleep && d4.has && d4.got === d4.want, "귀가 장면 뒤 (새로) 잠들 때 소리 훅 state { state: 'sleep', reaction: " + JSON.stringify(d4.got) + ' } = 이 차례의 반응 (' + d1.sleep + ' → ' + d4.sleep + ')');
  ok(d4.rows > r0 + 2, '귀가 장면 뒤 로그 행 ' + r0 + ' → ' + d4.rows + ' (산책 행 + 마무리 행)');

  /* 6. 자정 넘김: 1분 틱(여기선 화면 돌아옴)에 오늘 칸만 · 지난 날은 앨범 › 일기 (새 날 먼저 · 읽기만) · 문어의 요즘
     6a. 다른 탭(B): 자정 뒤 이 탭이 산책이 아닌 것(문어 색)을 저장하면 B 는 저장 이벤트로 다시 그리며 넘긴다 → 인사 · 어제 메모가 1분 틱으로 넘긴 이 탭과 같다
         (예전엔 renderLog 가 날짜만 넘기고 인사는 어제 것 · 어제 메모 없음, 그 뒤 1분 틱도 다시 넘기지 않았다) */
  var B = await s.ctx.newPage(); watchErrors(B, s.bag);
  if (useStubs) { await B.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') }); if (haveReal) await B.route(/\/js\/(world|brain)\.js$/, function (route) { return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed by tools/smoke.js */' }); }); }
  await B.addInitScript({ content: "window.__ppolTest = { today: '" + DAY1 + "', forceKind: 'out' };" });
  await routeWiki(B, 'ok'); await routeRepo(B, O);
  await B.goto(O + '/index.html?dev=0&slow=' + SPEED);
  await B.waitForFunction(function () { return window.APP && APP.state.octopus.name === '뚜루' && document.querySelector('#log .lrow'); }, null, { timeout: 20000 });
  await B.evaluate(function (d) { window.__ppolTest.today = d; }, DAY2);
  var b0Col = await B.evaluate(function () { return String(APP.scene.color()).toLowerCase(); });
  /* 한 인자 = 개발용 기록 (how dev) — 몸 색을 바꾸는 저장. 이 탭의 기록은 바꾼 그 자리 (같은 일) 에서 읽는다.
     11-15 CI (9a8f835): 뒤에 (B 를 닫은 뒤) 읽었더니 A 엔 첫 줄만 · B 엔 두 줄이었다 — 두 탭이 거의 같이 저장하면 서로 상대의 저장을 받아
     (마지막에 쓴 쪽이 이김) 이 탭의 개발용 줄이 빠질 수 있다. 이 검사가 보려는 것은 setOctColor 한 인자의 기록 · 사본 · 저장 · 장면이라
     다른 탭의 저장 시각에 기대지 않게 했다 (다른 탭이 따라오는지는 아래 B 검사가 본다) */
  var aDev = await page.evaluate(function (d) {
    window.__ppolTest.today = d; APP.setOctColor('#f08a3c');
    var c = APP.state.octopus.colors, sv = JSON.parse(localStorage.getItem('ppolppol_v2'));
    return { first: c[0], last: c[c.length - 1], n: c.length, color: APP.state.octopus.color, copy: APP.state.settings.octColor, saved: sv.octopus.color, savedCopy: sv.settings.octColor, scene: String(APP.scene.color()).toLowerCase() };
  }, DAY2);
  await B.waitForFunction(function (d) { var x = document.querySelector('#log .lday'); return x && x.dataset.day === d; }, DAY2, { timeout: 5000 });
  var bRows = await B.evaluate(function () { return [].map.call(document.querySelectorAll('#log .lrow .ltool'), function (x) { return x.textContent; }); });
  /* 다른 탭의 장면 몸색도 저장 이벤트로 따라온다 (adoptRemote → applyLook, 흔들기 없이) · 이 탭 기록엔 개발용 한 줄 { how: 'dev', by: 'dev' } + 사본 */
  var bCol = await B.waitForFunction(function () { return String(APP.scene.color()).toLowerCase() === '#f08a3c'; }, null, { timeout: 5000 }).then(function () { return true; }, function () { return false; });
  var bSt = await B.evaluate(function () { return { color: APP.state.octopus.color, copy: APP.state.settings.octColor, n: APP.state.octopus.colors.length }; });
  await B.close();
  ok(aDev.n === 2 && aDev.first.how === 'first' && aDev.first.by === 'default' && aDev.last.how === 'dev' && aDev.last.by === 'dev' && aDev.last.color === '#f08a3c' && aDev.last.date === DAY2 && aDev.color === '#f08a3c' && aDev.copy === '#f08a3c' && aDev.saved === '#f08a3c' && aDev.savedCopy === '#f08a3c' && aDev.scene === '#f08a3c',
    "APP.setOctColor(hex) 한 인자 = 개발용 기록 한 줄 { how: 'dev', by: 'dev' } (처음 색 줄은 by 'default' — 이름 창에서 색을 안 누름) · octopus.color · 사본 settings.octColor · 저장 · 장면 " + JSON.stringify({ first: aDev.first && aDev.first.by, last: aDev.last }));
  ok(b0Col === '#e8463c' && bCol && bSt.color === '#f08a3c' && bSt.copy === '#f08a3c' && bSt.n === 2, '다른 탭: 몸 색이 저장 이벤트로 따라온다 (장면 ' + b0Col + ' → #f08a3c · 기록 · 사본) ' + JSON.stringify(bSt));
  await page.evaluate(function (d) { window.__ppolTest.today = d; APP.state.trips.forEach(function (t) { if (t.endedAt) t.endedAt -= 180000; }); document.dispatchEvent(new Event('visibilitychange')); }, DAY2);
  var lg = await page.evaluate(function () { var secs = document.querySelectorAll('#log .lday'); return { days: [].map.call(secs, function (x) { return x.dataset.day; }), labels: [].map.call(document.querySelectorAll('#log .lrow .ltool'), function (x) { return x.textContent; }) }; });
  ok(lg.days.join() === DAY2 && lg.labels[0] === '오늘' && lg.labels.indexOf('기웃') < 0, '자정이 지나면 아래 로그는 새 날 칸만 (인사부터, 어제 산책 행 없음) ' + JSON.stringify(lg.labels));
  ok(bRows.join() === lg.labels.join() && bRows[1] === '어제 메모', '다른 탭이 자정 뒤에 저장해도(저장 이벤트로 다시 그림) 새 날 인사 · 어제 메모로 넘김 = 1분 틱으로 넘긴 탭과 같음 ' + JSON.stringify({ B: bRows, A: lg.labels }));
  await page.click('#btn-go'); await skipAway(page); await waitIdle(page);
  await page.evaluate(function (d) { window.__ppolTest.today = d; }, DAY3);
  await page.click('#btn-go');   /* 새 날 첫 초대가 오늘 칸을 넘긴다 (1분 틱을 기다리지 않고) */
  var lg3 = await page.evaluate(function () { return [].map.call(document.querySelectorAll('#log .lday'), function (x) { return x.dataset.day; }); });
  await skipAway(page); await waitIdle(page);
  ok(lg3.join() === DAY3, '새 날에 초대하면 그 자리에서 오늘 칸을 새로 (' + lg3.join() + ')');
  await openAlbum(page);
  await page.click('#album-sheet .fchip[data-f="diary"]');
  var di = await page.evaluate(function () {
    var dd = document.querySelectorAll('#album-diary details.dday'), open = document.querySelectorAll('#album-diary details.dday[open]');
    return { days: [].map.call(dd, function (d) { return d.dataset.day; }), sums: [].map.call(dd, function (d) { return d.querySelector('summary').textContent; }), open: [].map.call(open, function (d) { return d.dataset.day; }),
      rows: document.querySelectorAll('#album-diary .dday[open] .lrow').length, ctrls: document.querySelectorAll('#album-diary .dday-rows :is(button, input, select, textarea, a[href])').length,
      cards: !document.getElementById('album').hidden, notes: document.querySelectorAll('#album-notes .cnote').length, pressed: document.querySelector('.fchip[data-f="diary"]').getAttribute('aria-pressed') };
  });
  console.log('   diary:', JSON.stringify(di));
  ok(di.days.join() === [DAY2, DAY1].join() && /^어제 · 1건$/.test(di.sums[0]) && di.open.join() === DAY2 && di.rows >= 4, "앨범 › 일기: 지난 날만, 새 날 먼저 ('어제 · 1건' 펼침 · 행 " + di.rows + ')');
  ok(di.ctrls === 0 && !di.cards && di.notes === 0 && di.pressed === 'true', '일기 탭: 읽기만 (누를 것 없음) · 카드·메모는 숨김');
  await page.click('#album-diary details.dday[data-day="' + DAY1 + '"] summary');
  var d1rows = await page.evaluate(function (d) { return document.querySelectorAll('#album-diary details.dday[data-day="' + d + '"] .lrow').length; }, DAY1);
  ok(d1rows >= 8, '접힌 날을 펼치면 그날 행 (' + DAY1 + ': 산책 둘 · ' + d1rows + '행)');
  await page.setViewportSize({ width: 320, height: 740 });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS, 'album-diary-320.png') });
  var dw = await page.evaluate(function () { var d = document.getElementById('album-sheet'); return { sheet: d.scrollWidth - d.clientWidth, doc: document.documentElement.scrollWidth }; });
  ok(dw.sheet <= 0 && dw.doc <= 320, '320 px: 앨범 일기 가로 넘침 없음 ' + JSON.stringify(dw));
  await page.setViewportSize({ width: 360, height: 740 });
  await page.click('#album-sheet .fchip[data-f="all"]');
  var rc = await page.evaluate(function () {
    var box = document.getElementById('al-recent'), act = APP.state.curiosityNotes.filter(function (x) { return x.status === 'active'; }).length;
    return { h: (box.querySelector('h3') || {}).textContent, ps: [].map.call(box.querySelectorAll('p'), function (p) { return p.textContent; }), top: box.getBoundingClientRect().top < document.getElementById('album').getBoundingClientRect().top,
      next: document.querySelectorAll('#album-notes .cn-tag.next').length, want: Math.min(3, act), cards: document.querySelectorAll('#album .pcard').length };
  });
  console.log('   recent:', JSON.stringify(rc));
  ok(rc.h === '문어의 요즘' && rc.ps.length >= 1 && rc.ps.length <= 2 && rc.top, "앨범 맨 위 '문어의 요즘' 한두 줄 (" + rc.ps.join(' / ') + ')');
  ok(rc.next === rc.want && rc.cards === 4, "남긴 메모: '다음 산책에 같이 가' 표시 = active 최근 " + rc.want + '개 · 카드 4');
  await page.screenshot({ path: path.join(SHOTS, 'album-recent.png') });
  await closeAlbum(page);
  ok(!(await page.evaluate(function () { return document.body.innerText.indexOf('방 보기') >= 0; })), "끝까지 어디에도 '방 보기' 없음");
  reportErrors(s.bag, 'S');
  await s.ctx.close();
}
/* O. 첫 실행 몸 색 (주인 11-08 밤 "처음에 선택한 이후로는 사용자가 못 바꾸게" · docs/SALON.md §1 · §9.3):
 *   이름 창 = 제목 → 한 줄 → 초상 → 몸 색 6칸(type=button · aria-pressed · 짧은 이름) → 이름 칸 → 저장 → 정직 줄. 처음엔 빨강이 눌린 채.
 *   손가락 기기면 포커스는 제목(링 없음), 마우스면 이름 칸. 파랑을 누르면 창 안 초상만 바뀌고(장면 문어는 빨강 그대로) 폼은 제출되지 않는다.
 *   저장 → octopus.color 파랑 · colors[0] { how: first, by: player } · 사본 · 장면 문어 파랑 → 새로고침해도 같다. 색을 안 누르면 by 'default'.
 *   320×568 두 글꼴: 창 스크롤 없음 · 정직 줄 보임 · 색 줄 한 줄 / 320×460: [이름 저장] 보임.
 *   미용실 전에 놀던 기록(settings.octColor 만)은 지금 색 그대로 by 'migrated' (이름 창 없음) · 설정엔 거울 뒤 안내 한 줄. 전체 초기화 → 같은 창 · 색도 다시.
 *   설정의 개발용 '바로 바꾸기'(슬라이더 + 프리셋 6)는 ?dev=1 을 직접 붙인 탭만 (file:// 자동 개발 모드로는 안 보임): input 10번은 장면 미리 보기만, change 1번 = 기록 한 줄 */
async function scenarioFirstColor(browser) {
  console.log('\n== O. 첫 실행 몸 색: 이름 창 색 6칸 · 처음 한 번만 · 설정 안내 한 줄 · 개발용 칸은 ?dev=1 탭만');
  var O = 'http://ppolppol.example', bag = [], BLUE = '#4a86d8', RED = '#e8463c', GREEN = '#4fa868';
  bag.ignored = [];
  async function open(o) {   /* o = { touch, w, h, init: [initScript] } — 손가락 기기(hasTouch · isMobile)면 (pointer: coarse) */
    var ctx = await browser.newContext({ viewport: { width: o.w || 360, height: o.h || 740 }, deviceScaleFactor: 1, locale: 'ko-KR', colorScheme: 'light', hasTouch: !!o.touch, isMobile: !!o.touch });
    await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
    var page = await ctx.newPage(); watchErrors(page, bag);
    if (useStubs) { await page.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') }); if (haveReal) await page.route(/\/js\/(world|brain)\.js$/, function (route) { return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed by tools/smoke.js */' }); }); }
    for (var s of (o.init || [])) await page.addInitScript(s);
    await routeWiki(page, 'ok'); await routeRepo(page, O);
    return { ctx: ctx, page: page };
  }
  function dlg(pg) { return pg.evaluate(function () {
    var d = document.getElementById('name-dialog'), f = document.getElementById('name-form'), dr = d.getBoundingClientRect(), row = document.getElementById('name-colors');
    var bs = [].map.call(row.querySelectorAll('button'), function (b) { var q = b.getBoundingClientRect(); return { hex: b.dataset.hex, type: b.type, label: b.getAttribute('aria-label'), pressed: b.getAttribute('aria-pressed'), top: Math.round(q.top), w: Math.round(q.width), h: Math.round(q.height) }; });
    var hon = f.querySelector('.honest').getBoundingClientRect(), sub = f.querySelector('button[type=submit]').getBoundingClientRect(), cv = document.getElementById('name-port'), img = f.querySelector('img.oct-pic');
    var px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, sum = 0; for (var i = 0; i < px.length; i += 4) sum += px[i] * 3 + px[i + 1] * 5 + px[i + 2] * 7;
    return { open: d.open, order: [].filter.call(f.children, function (e) { return !e.hidden && e.getBoundingClientRect().height > 0; }).map(function (e) { return e.id || e.className.split(' ')[0] || e.tagName.toLowerCase(); }).join(' > '),
      role: row.getAttribute('role'), group: row.getAttribute('aria-label'), bs: bs, oneRow: bs.every(function (b) { return b.top === bs[0].top; }), rowW: Math.round(row.scrollWidth), rowCW: Math.round(row.clientWidth),
      focus: document.activeElement && (document.activeElement.id || document.activeElement.tagName), outline: getComputedStyle(document.getElementById('name-h')).outlineStyle,
      scrolls: d.scrollHeight > d.clientHeight + 1, honest: hon.top >= 0 && hon.bottom <= innerHeight && hon.bottom <= dr.bottom + 0.5, submit: sub.top >= 0 && sub.bottom <= innerHeight && sub.bottom <= dr.bottom + 0.5,
      docW: document.documentElement.scrollWidth, vw: innerWidth, portrait: !cv.hidden && (!img || img.hidden), sum: sum, scene: String(APP.scene.color()).toLowerCase(), name: APP.state.octopus.name, colors: APP.state.octopus.colors.length };
  }); }
  function rec(pg) { return pg.evaluate(function () { var sv = JSON.parse(localStorage.getItem('ppolppol_v2') || 'null'), so = (sv && sv.octopus) || {}; return { color: APP.state.octopus.color, colors: APP.state.octopus.colors, copy: APP.state.settings.octColor, saved: so.color, savedN: Array.isArray(so.colors) ? so.colors.length : null, savedCopy: sv && sv.settings && sv.settings.octColor, scene: String(APP.scene.color()).toLowerCase(), dlg: !!document.querySelector('#name-dialog[open]'), today: APP.state.octopus.colors.length && APP.state.octopus.colors[0].date }; }); }
  async function nameIt(pg, nm) { await pg.fill('#name-in', nm); await pg.click('#name-form button[type=submit]'); await pg.waitForSelector('#name-dialog[open]', { state: 'hidden' }); }
  function todayKeyIn(pg) { return pg.evaluate(function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }); }

  /* 1. 손가락 기기 (360×740): 순서 · 빨강 눌림 · 포커스 제목 (링 없음) · 파랑 → 창 초상만 · 저장 → 파랑 by player · 새로고침 */
  var A = await open({ touch: true }), pa = A.page;
  await pa.goto(O + '/index.html?dev=0');
  await pa.waitForSelector('#name-dialog[open]', { timeout: 20000 });
  await pa.waitForTimeout(200);
  var d0 = await dlg(pa);
  console.log('   dialog:', JSON.stringify({ order: d0.order, bs: d0.bs.map(function (b) { return b.label + ':' + b.pressed; }), focus: d0.focus, portrait: d0.portrait }));
  ok(d0.order === 'name-h > name-lead > name-pic > name-colors > name-in > btn > honest', '이름 창 순서: 제목 → 한 줄 → 초상 → 색 줄 → 이름 칸 → 저장 → 정직 줄 (' + d0.order + ')');
  ok(d0.role === 'group' && d0.group === '몸 색' && d0.bs.length === 6 && d0.bs.every(function (b) { return b.type === 'button' && b.w === 36 && b.h === 36; }) && d0.bs.map(function (b) { return b.label; }).join() === '빨강,주황,보라,파랑,초록,분홍',
    "색 6칸: group '몸 색' · button[type=button] 36 px · aria-label 짧은 이름 (화면엔 라벨 · 이름 줄 없음)");
  ok(d0.bs.map(function (b) { return b.pressed; }).join() === 'true,false,false,false,false,false' && d0.oneRow && d0.portrait && d0.scene === RED && d0.colors === 0, '처음엔 빨강이 눌린 채 · 한 줄 · 창 안 초상 (대체 그림은 숨김) · 장면 문어 빨강 · 아직 기록 없음');
  ok(d0.focus === 'name-h' && d0.outline === 'none', '손가락 기기: 열 때 포커스는 제목 (자판이 색 줄을 가리지 않게) · 제목에 링 없음 (' + d0.focus + ')');
  await pa.evaluate(function () { window.__sub = 0; window.__inv = 0; document.getElementById('name-form').addEventListener('submit', function () { window.__sub++; }, true); document.getElementById('name-in').addEventListener('invalid', function () { window.__inv++; }); });
  await pa.tap('#name-colors .preset[data-hex="' + BLUE + '"]');
  await pa.waitForTimeout(150);
  var d1 = await dlg(pa), sub1 = await pa.evaluate(function () { return { sub: window.__sub, inv: window.__inv }; });
  ok(d1.open && sub1.sub === 0 && sub1.inv === 0 && d1.name === null && d1.colors === 0, '파랑을 눌러도 폼은 제출되지 않는다 (이름 필수 검사 없음 · 기록 없음) ' + JSON.stringify(sub1));
  ok(d1.bs.map(function (b) { return b.pressed; }).join() === 'false,false,false,true,false,false' && d1.sum !== d0.sum && d1.portrait && d1.scene === RED, '파랑 → aria-pressed 파랑 · 창 안 초상만 다시 찍힘 (픽셀 바뀜) · 장면 문어는 빨강 그대로 (' + d1.scene + ')');
  await pa.screenshot({ path: path.join(SHOTS, 'first-color-blue.png') });
  var today = await todayKeyIn(pa);
  await nameIt(pa, '뚜루');
  await pa.waitForTimeout(150);
  var r1 = await rec(pa);
  console.log('   saved:', JSON.stringify(r1));
  ok(r1.color === BLUE && r1.copy === BLUE && r1.colors.length === 1 && r1.colors[0].how === 'first' && r1.colors[0].by === 'player' && r1.colors[0].color === BLUE && r1.colors[0].date === today && typeof r1.colors[0].at === 'number',
    "저장: octopus.color 파랑 · colors[0] { how: 'first', by: 'player', date: 오늘 } · 사본 settings.octColor 같음");
  ok(r1.saved === BLUE && r1.savedCopy === BLUE && r1.savedN === 1 && r1.scene === BLUE && !r1.dlg, '이름과 함께 한 번에 저장 · 장면 문어는 저장 때 한 번 파랑으로');
  await pa.reload(); await pa.waitForSelector('#btn-go:not(.away)'); await pa.waitForTimeout(300);
  var r2 = await rec(pa);
  ok(!r2.dlg && r2.color === BLUE && r2.colors.length === 1 && r2.colors[0].by === 'player' && r2.scene === BLUE, '새로고침해도 같다 (이름 창 없음 · 파랑 · 기록 한 줄)');
  await A.ctx.close();

  /* 2. 320×568 두 글꼴: 스크롤 없음 · 정직 줄 · 색 한 줄 · 가로 스크롤 없음 / 320×460: 저장 보임. 색을 안 누르고 저장 → 빨강 by default */
  var C = await open({ touch: true, w: 320, h: 568 }), pc = C.page;
  await pc.goto(O + '/index.html?dev=0');
  await pc.waitForSelector('#name-dialog[open]', { timeout: 20000 });
  var fit = [];
  for (var hgt of [568, 460]) {
    await pc.setViewportSize({ width: 320, height: hgt });
    for (var font of ['pixel', 'system']) {
      await pc.evaluate(function (f) { document.documentElement.setAttribute('data-font', f); return document.fonts && document.fonts.ready; }, font);
      await pc.waitForTimeout(250);
      var q = await dlg(pc);
      fit.push({ h: hgt, font: font, scrolls: q.scrolls, honest: q.honest, submit: q.submit, oneRow: q.oneRow, rowFits: q.rowW <= q.rowCW, docW: q.docW });
      if (font === 'pixel') await pc.screenshot({ path: path.join(SHOTS, 'first-color-320x' + hgt + '.png') });
    }
  }
  console.log('   fit:', JSON.stringify(fit));
  var f568 = fit.filter(function (x) { return x.h === 568; }), f460 = fit.filter(function (x) { return x.h === 460; });
  ok(f568.every(function (x) { return !x.scrolls && x.honest && x.oneRow && x.rowFits && x.docW <= 320; }), '320×568 픽셀 · 시스템: 창이 스크롤되지 않고 정직 줄이 보임 · 색 6칸 한 줄 (줄바꿈 · 넘침 없음) · 가로 스크롤 없음');
  ok(f460.every(function (x) { return x.submit && x.oneRow; }), '320×460 픽셀 · 시스템: [이름 저장]이 화면 안');
  await pc.evaluate(function () { document.documentElement.setAttribute('data-font', 'pixel'); });
  await pc.setViewportSize({ width: 320, height: 568 });
  await nameIt(pc, '안개');
  var r3 = await rec(pc);
  ok(r3.color === RED && r3.colors.length === 1 && r3.colors[0].how === 'first' && r3.colors[0].by === 'default' && r3.colors[0].color === RED && r3.scene === RED, "색을 안 누르고 저장 → 빨강 { how: 'first', by: 'default' }");
  await C.ctx.close();

  /* 3. 마우스 (pointer: fine): 열 때 포커스는 이름 칸 (예전처럼) */
  var M = await open({ touch: false }), pm = M.page;
  await pm.goto(O + '/index.html?dev=0');
  await pm.waitForSelector('#name-dialog[open]', { timeout: 20000 });
  var mf = await pm.waitForFunction(function () { return document.activeElement && document.activeElement.id === 'name-in'; }, null, { timeout: 3000 }).then(function () { return true; }, function () { return false; });
  ok(mf, '마우스(pointer: fine): 열 때 포커스는 이름 칸');
  await M.ctx.close();

  /* 4. 미용실 전에 놀던 기록 (settings.octColor 만, 옛 설정 슬라이더 색) → 지금 색 그대로 by 'migrated' · 이름 창 없음 · 설정엔 거울 뒤 안내 한 줄 (등불 3칸) · 개발용 칸 없음.
        전체 초기화 → 같은 이름 창이 색 줄과 함께 다시 (빨강 눌림 · 장면도 빨강) → 초록을 골라 저장 */
  var OLD = { v: 2, octopus: { name: '옛문어', born: 1762600000000, trips: 2, invites: 3, days: ['2026-11-01', '2026-11-02', '2026-11-03'], affinity: {}, visits: {}, state: 'idle' }, room: { lantern: 3, souvenirs: [], posterOrder: [] }, trips: [], notes: {}, curiosityNotes: [],
    settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: '#c06040', flipped: false, pixelFont: true, albumSeen: 0 } };
  var D = await open({ touch: false, init: [{ content: "if (!localStorage.getItem('__o_seed')) { localStorage.setItem('__o_seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(OLD)) + '); }' }] }), pd = D.page;
  await pd.goto(O + '/index.html?dev=0');
  await pd.waitForSelector('#btn-go:not(.away)', { timeout: 20000 }); await pd.waitForTimeout(300);
  var r4 = await rec(pd);
  console.log('   migrated:', JSON.stringify(r4));
  ok(!r4.dlg && r4.color === '#c06040' && r4.copy === '#c06040' && r4.colors.length === 1 && r4.colors[0].how === 'first' && r4.colors[0].by === 'migrated' && r4.colors[0].color === '#c06040' && r4.colors[0].at === 1762600000000 && r4.colors[0].date === null && r4.scene === '#c06040',
    "미용실 전 기록: 지금 색(옛 설정 색 #c06040) 그대로 { how: 'first', by: 'migrated', at: born, date: null } · 장면도 그 색 · 이름 창 없음");
  var s4 = await pd.evaluate(function () { APP.openSettings(); var b = document.getElementById('set-body'), o = { h: (document.getElementById('set-color-h') || {}).textContent, line: (document.getElementById('set-color') || {}).textContent, dev: !!document.getElementById('set-color-dev'), hue: !!document.getElementById('set-hue'), presets: b.querySelectorAll('.preset').length, who: (document.getElementById('set-who') || {}).textContent }; return o; });
  ok(s4.h === '문어 색' && s4.line === '거울 앞에서 옛문어에게 물어볼 수 있어.' && !s4.dev && !s4.hue && s4.presets === 0, "설정 (등불 3칸 · 배포 주소): '문어 색' + 안내 한 줄뿐 · 색 슬라이더 · 프리셋 · 개발용 칸 없음 " + JSON.stringify(s4));
  ok(s4.who === '지금은 모델이 아니라 미리 만든 규칙이 골라. 고른 이는 포스터와 쪽지 뒷면, 미용실 · 식탁 줄에 적혀.', "설정 '누가 고르나': 고른 이는 포스터와 쪽지 뒷면, 미용실 · 식탁 줄에 (" + s4.who + ')');   /* 11-18 식탁 줄 */
  await resetTwice(pd);
  await pd.waitForSelector('#name-dialog[open]', { timeout: 10000 });
  await pd.waitForTimeout(200);
  var d5 = await dlg(pd);
  ok(!(await pd.$('#name-colors[hidden]')) && d5.bs.map(function (b) { return b.pressed; }).join() === 'true,false,false,false,false,false' && d5.colors === 0 && d5.scene === RED && d5.name === null, '전체 초기화 → 같은 이름 창 · 색 줄도 다시 (빨강 눌림 · 기록 비움 · 장면 문어 빨강)');
  await pd.click('#name-colors .preset[data-hex="' + GREEN + '"]');
  await nameIt(pd, '새문어');
  var r5 = await rec(pd);
  ok(r5.color === GREEN && r5.colors.length === 1 && r5.colors[0].by === 'player' && r5.scene === GREEN, '초기화 뒤 다시 고른 색 (초록 · by player)');
  await D.ctx.close();

  /* 5. 개발용 '바로 바꾸기': file:// (자동 개발 모드 — #demo 패널은 보임)이라도 ?dev=1 을 직접 붙이지 않으면 없다 */
  var F = await open({ touch: false }), pf = F.page;
  await pf.goto(INDEX);
  await pf.waitForSelector('#name-dialog[open]', { timeout: 20000 });
  await nameIt(pf, '뚜루');
  var f1 = await pf.evaluate(function () { var keep = APP.state.room.lantern; APP.state.room.lantern = 2; APP.openSettings(); var b = document.getElementById('set-body'), o = { line: !!document.getElementById('set-color'), dev: !!document.getElementById('set-color-dev'), hue: !!document.getElementById('set-hue'), presets: b.querySelectorAll('.preset').length, demo: !document.getElementById('demo').hidden, explicit: APP.devExplicit }; APP.state.room.lantern = keep; document.getElementById('settings-sheet').close(); return o; });
  ok(f1.line && !f1.dev && !f1.hue && f1.presets === 0 && f1.demo && f1.explicit === false, "file:// (자동 개발 모드, #demo 는 보임): ?dev=1 이 없으면 '바로 바꾸기' · 슬라이더 · 프리셋 없음 " + JSON.stringify(f1));
  /* ?dev=1 을 직접 붙인 탭: '개발용 · 바로 바꾸기' + 슬라이더 + 프리셋 6 (거울 전에도). input 10번 = 장면 미리 보기만, change 1번 = 기록 한 줄 · 프리셋 = 한 줄 · 미리 보기만 하고 닫으면 기록 색으로 */
  await pf.goto(INDEX + '?dev=1');
  await pf.waitForSelector('#btn-go:not(.away)', { timeout: 20000 });
  await pf.click('#btn-settings'); await pf.waitForSelector('#settings-sheet[open]');
  var g0 = await pf.evaluate(function () { var b = document.getElementById('set-body'); return { h: (document.getElementById('set-color-h') || {}).textContent, dev: (document.getElementById('set-color-dev') || {}).textContent, line: !!document.getElementById('set-color'), hue: !!document.getElementById('set-hue'), presets: b.querySelectorAll('.preset').length, explicit: APP.devExplicit, n: APP.state.octopus.colors.length, lantern: APP.state.room.lantern }; });
  ok(g0.explicit && g0.h === '문어 색' && g0.dev === '개발용 · 바로 바꾸기' && g0.hue && g0.presets === 6 && !g0.line && g0.lantern < 2, "?dev=1 탭: '문어 색' 아래 '개발용 · 바로 바꾸기' + 슬라이더 + 프리셋 6 (거울 전이라 안내 줄은 없음) " + JSON.stringify(g0));
  var g1 = await pf.evaluate(function () {
    var h = document.getElementById('set-hue'), seen = [], saved0 = localStorage.getItem('ppolppol_v2');
    for (var i = 1; i <= 10; i++) { h.value = String(i * 30); h.dispatchEvent(new Event('input', { bubbles: true })); seen.push(String(APP.scene.color()).toLowerCase()); }
    var mid = { n: APP.state.octopus.colors.length, color: APP.state.octopus.color, sameSave: localStorage.getItem('ppolppol_v2') === saved0, scenes: seen.filter(function (c, k) { return seen.indexOf(c) === k; }).length };
    h.dispatchEvent(new Event('change', { bubbles: true }));
    var c = APP.state.octopus.colors;
    return { mid: mid, n: c.length, last: c[c.length - 1], color: APP.state.octopus.color, scene: String(APP.scene.color()).toLowerCase(), saved: JSON.parse(localStorage.getItem('ppolppol_v2')).octopus.colors.length };
  });
  console.log('   dev slider:', JSON.stringify(g1));
  ok(g1.mid.n === g0.n && g1.mid.color === RED && g1.mid.sameSave && g1.mid.scenes >= 8, '개발용 슬라이더 input 10번: 장면만 미리 보임 (색 ' + g1.mid.scenes + '가지) · 기록 · 저장 그대로');
  ok(g1.n === g0.n + 1 && g1.last.how === 'dev' && g1.last.by === 'dev' && g1.last.color === g1.color && g1.scene === g1.color && g1.saved === g1.n, "change 1번 → 기록 한 줄 { how: 'dev', by: 'dev' } · 장면 = 기록 색 (" + g1.color + ')');
  await pf.evaluate(function () { [].forEach.call(document.querySelectorAll('#set-body details.set-sec'), function (d) { d.open = true; }); });   /* 11-21: 설정 구역은 접혀서 열린다 → 펼치고 누른다 (?dev=1 탭 · 위 슬라이더 검사는 접힌 채로도 돈다) */
  await pf.click('#set-body .preset[data-hex="' + BLUE + '"]');
  var g2 = await pf.evaluate(function () { var c = APP.state.octopus.colors; return { n: c.length, last: c[c.length - 1], on: (document.querySelector('#set-body .preset.on') || {}).dataset }; });
  ok(g2.n === g1.n + 1 && g2.last.how === 'dev' && g2.last.color === BLUE && g2.on && g2.on.hex === BLUE, '개발용 프리셋 파랑 → 한 줄 더 · 칩 켜짐');
  await pf.evaluate(function () { var h = document.getElementById('set-hue'); h.value = '300'; h.dispatchEvent(new Event('input', { bubbles: true })); });
  var pv = await pf.evaluate(function () { return String(APP.scene.color()).toLowerCase(); });
  await pf.click('#set-close'); await pf.waitForSelector('#settings-sheet[open]', { state: 'hidden' });
  /* dialog 의 close 이벤트는 닫힌 뒤 따로 오는 일(task)이라 (open 속성은 먼저 빠진다) 그 이벤트가 장면을 되돌릴 때까지 기다린다 (3 s 안) */
  await pf.waitForFunction(function (c) { return String(APP.scene.color()).toLowerCase() === c; }, BLUE, { timeout: 3000 }).catch(function () {});
  var g3 = await pf.evaluate(function () { return { scene: String(APP.scene.color()).toLowerCase(), color: APP.state.octopus.color, n: APP.state.octopus.colors.length }; });
  ok(pv !== BLUE && g3.scene === BLUE && g3.color === BLUE && g3.n === g2.n, '미리 보기만 하고 닫으면 장면은 기록 색으로 (기록 그대로) ' + JSON.stringify({ preview: pv, after: g3.scene }));
  /* 같은 탭은 ?dev=1 을 기억 (sessionStorage) · ?dev=0 이면 끔 */
  await pf.goto(INDEX); await pf.waitForSelector('#btn-go:not(.away)', { timeout: 20000 });
  var e1 = await pf.evaluate(function () { APP.openSettings(); var o = { explicit: APP.devExplicit, dev: !!document.getElementById('set-color-dev') }; document.getElementById('settings-sheet').close(); return o; });
  await pf.goto(INDEX + '?dev=0'); await pf.waitForSelector('#btn-go:not(.away)', { timeout: 20000 });
  var e0 = await pf.evaluate(function () { APP.openSettings(); var o = { explicit: APP.devExplicit, dev: !!document.getElementById('set-color-dev'), h: !!document.getElementById('set-color-h') }; document.getElementById('settings-sheet').close(); return o; });
  ok(e1.explicit && e1.dev && !e0.explicit && !e0.dev && !e0.h, '?dev=1 은 이 탭 동안 기억 · ?dev=0 이면 개발용 칸 없음 (거울 전이라 문어 색 칸 자체도 없음) ' + JSON.stringify({ remembered: e1, off: e0 }));
  await F.ctx.close();
  reportErrors(bag, 'O');
}

/* Y. 미용실 (주인 11-08 밤 "대신 이 색으로 염색해볼까? 이런 식으로 미용실" · docs/SALON.md §3 · §9.3): 플레이어 화면(가짜 http 호스트 + ?dev=0), 날짜는 훅 (__ppolTest.today — 이 탭 sessionStorage 로 새로고침에도).
 *   등불 2칸: 거울 단추(#btn-salon)가 거울 위 (44×44 이상 · over) · items 에 salon · 장면 설명 끝에 몸 색 · 놀이방 · 산책 중엔 숨음 · 등불 1칸엔 없음.
 *   톡 → 시트 (포커스 제목 · 뒤 막 없음 두 테마) · 지금 색 병 aria-disabled + '지금' · 파랑 → 장면 병이 앞으로 · 닫기 · Esc → 병 제자리 · 기록 0.
 *   폭 · 테마 (320×568 · 360×640 · 412×780 × 픽셀 · 시스템 × 밝음 · 어둠): 가로 스크롤 0 · 병 6 한 줄 · 시트 글자에 이모지 · 기호 없음 · 거울 단추 상자와 거울 옆 문어가 시트 윗변보다 위.
 *   첫 물음 (11-09 · 보통 속도): 행이 박자에 맞춰 (행 1 → 대답 → 몸 색 + 꼬리 '데모 규칙') · 장면은 첨벙까지 옛 색 · 연출 중 거울 단추 · 놀이방 문 숨김 · 기록 { how: 'salon', by: 'demo-rules', ask }.
 *   다시 톡 → 토스트 '내일 또 물어볼 수 있어.' (시트 없음). 11-10: 답 = SALON.demoAnswer(…, asksBefore 1) = '그대로' · 연출 중 새로고침 → 행 셋이 한 번씩 · 연출 없음 · 색 그대로 →
 *   그 병은 11-10 … 11-16 쉬고 11-17 에 열림 (시트: aria-disabled · 이름 줄). 11-11 모션 줄이기: [물어보기] → 행 3 까지 4.5 s 안 · 걷기 · 폴짝 · 물보라 없음.
 *   11-12: 연출 중 주 버튼 → 끝 상태로 감기고 (새 색 · 대야 없음 · 행 셋) 초대가 간다 → 돌아와 자는 문어: 거울 톡 = '쿨쿨…' 만. 앨범 '일기': 물음만 있는 지난 날 · 행 셋.
 *   file://: ?dev=1 없으면 '다음 미용실 대답' · '바로 바꾸기' 없음 (등불 1칸엔 거울 단추 · 소품도 없음) · ?dev=1 이면 있음 · 2D 장면에서 '그대로' → by 'human' · 문어 행 없음 · 꼬리 '사람이 정함' · '바꾸기' → 2D 몸 색도 */
async function scenarioSalon(browser) {
  console.log('\n== Y. 미용실: 거울 단추 · 병 시트 · 묻기 · 연출 · 하루 한 번 · 7일 쉼 · 로그 · 일기 · 모션 줄이기 · 주 버튼 · 폭 · 테마 · 개발용 다음 대답 · 2D');
  var O = 'http://ppolppol.example', bag = []; bag.ignored = [];
  var RED = '#e8463c', ORANGE = '#f08a3c', BLUE = '#4a86d8', GREEN = '#4fa868', PINK = '#f07aa8', BORN = 1762600000000;
  var D1 = '2026-11-09', D2 = '2026-11-10', D3 = '2026-11-11', D4 = '2026-11-12';
  var GUARD = { content: '(' + glyphGuardInit.toString() + ')();' };
  function REC(lv) {
    return { v: 2, octopus: { name: '뚜루', born: BORN, trips: 0, invites: lv, days: ['2026-11-06', '2026-11-07', '2026-11-08'].slice(0, lv), affinity: {}, visits: {}, state: 'idle', color: RED,
      colors: [{ at: BORN, date: '2026-11-06', color: RED, how: 'first', by: 'player' }] }, room: { lantern: lv, souvenirs: [], posterOrder: [] }, trips: [], notes: {}, curiosityNotes: [], salon: { asks: [] },
      settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: RED, flipped: false, pixelFont: true, albumSeen: 0 } };
  }
  async function open(o) {   /* o = { w, h, dark, rec, file, touch } — 기록을 한 번 심고 (새로고침엔 그대로), 날짜 훅은 이 탭 sessionStorage 에서. touch = 손가락 기기 (hasTouch · isMobile) */
    var ctx = await browser.newContext({ viewport: { width: o.w || 360, height: o.h || 740 }, deviceScaleFactor: 1, locale: 'ko-KR', colorScheme: o.dark ? 'dark' : 'light', hasTouch: !!o.touch, isMobile: !!o.touch });
    await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
    var page = await ctx.newPage(); watchErrors(page, bag);
    if (useStubs) { await page.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') }); if (haveReal) await page.route(/\/js\/(world|brain)\.js$/, function (route) { return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed by tools/smoke.js */' }); }); }
    await page.addInitScript({ content: "if (!localStorage.getItem('__y_seed')) { localStorage.setItem('__y_seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(o.rec || REC(2))) + '); } ' +
      "window.__ppolTest = { today: sessionStorage.getItem('__y_day') || '" + D1 + "' };" });
    await page.addInitScript(GUARD);
    await routeWiki(page, 'ok'); if (!o.file) await routeRepo(page, O);
    return { ctx: ctx, page: page };
  }
  function setDay(pg, d) { return pg.evaluate(function (d) { sessionStorage.setItem('__y_day', d); window.__ppolTest.today = d; }, d); }
  /* 11-11: 미용실은 위층으로 이사했다 — 거울을 쓰려면 계단으로 위층에 오른다. 문어가 깨어서 집에 있으면 따라 올라오고 (scene.octUp), 그때만 거울 단추가 뜬다. 새로 열거나 새로고침한 뒤마다 부른다 */
  async function up(pg) {
    await pg.evaluate(function () { return APP.goRoom('loft'); });
    return pg.waitForFunction(function () { return APP.room === 'loft' && APP.scene.octUp && APP.scene.octUp() && !document.getElementById('btn-salon').hidden; }, null, { timeout: 15000 }).then(function () { return true; }, function () { return false; });
  }
  function st(pg) { return pg.evaluate(function () {
    var b = document.getElementById('btn-salon'), d = document.getElementById('salon-sheet'), S = APP.state, m = (APP.scene.motion && APP.scene.motion().salon) || {}, bb = document.getElementById('oct-bubble'), t = document.getElementById('toast');
    var rows = [].map.call(document.querySelectorAll('#log .lrow[data-salon]'), function (r) {
      var x = r.querySelector('.ltext'), by = x && x.querySelector('.lby'), tx = x ? x.textContent : '';
      return { id: r.getAttribute('data-salon'), n: +r.getAttribute('data-n'), label: (r.querySelector('.ltool') || {}).textContent, text: (by ? tx.slice(0, tx.length - by.textContent.length) : tx).replace(/\s+$/, ''), full: tx, tail: by ? by.textContent : null, voice: r.classList.contains('voice'), raw: !!r.querySelector('[data-raw]'), expr: r.dataset.expr || null };
    });
    var stair = document.getElementById('btn-stair');
    return { btn: { hidden: b.hidden, spot: b.dataset.spot || null, w: b.offsetWidth, h: b.offsetHeight }, open: d.open, stage: APP.salonStage ? { id: APP.salonStage.id, n: APP.salonStage.n, face: APP.salonStage.face } : null, active: APP.salonActive,
      door: getComputedStyle(document.getElementById('btn-door')).visibility, stair: stair ? getComputedStyle(stair).visibility : 'hidden', user: JSON.stringify(S.user || null), clothes: APP.scene.playerDye ? APP.scene.playerDye() : null, row: t.classList.contains('show') && t.classList.contains('row'), offer: m.offer || null, tub: !!m.tub, splash: !!m.splash, beat: m.beat || '', sceneColor: String(APP.scene.color()).toLowerCase(), color: S.octopus.color, copy: S.settings.octColor,
      colors: S.octopus.colors.map(function (c) { return { how: c.how, by: c.by, color: c.color, ask: c.ask || null }; }), asks: S.salon.asks.map(function (a) { return { id: a.id, date: a.date, action: a.action, by: a.by, line: a.line, offer: a.offer, status: a.status }; }),
      saved: ((JSON.parse(localStorage.getItem('ppolppol_v2') || '{}').salon || {}).asks || []).length, rows: rows, oct: APP.oct.state, toast: t.classList.contains('show') ? t.textContent : '', bubble: bb && !bb.hidden ? bb.textContent : '' };
  }); }
  function rowsOf(s, id) { return s.rows.filter(function (r) { return r.id === id; }); }
  function sheet(pg) { return pg.evaluate(function () {
    var d = document.getElementById('salon-sheet'), nm = document.getElementById('salon-name'), a = document.getElementById('salon-ask');
    return { open: d.open, focus: document.activeElement && document.activeElement.id, ask: a.getAttribute('aria-disabled'), name: nm.textContent, nameH: nm.offsetHeight, offer: (APP.scene.motion().salon || {}).offer || null,
      bs: [].map.call(d.querySelectorAll('.bcell'), function (c) { var b = c.querySelector('.bottle'), n = c.querySelector('.bnote'); return { hex: b.dataset.hex, label: b.getAttribute('aria-label'), dis: b.getAttribute('aria-disabled'), pressed: b.getAttribute('aria-pressed'), type: b.type, w: b.offsetWidth, h: b.offsetHeight, note: n.textContent, noteShown: n.offsetHeight > 0 && !!n.textContent }; }) };
  }); }
  async function openSheet(pg) { if (!(await pg.$('#salon-sheet[open]'))) { await pg.evaluate(function () { APP.openSalon(); }); await pg.waitForSelector('#salon-sheet[open]', { timeout: 5000 }); } await pg.waitForTimeout(200); }
  function waitStageEnd(pg, ms) { return pg.waitForFunction(function () { return !APP.salonStage; }, null, { timeout: ms || 45000, polling: 100 }).then(function () { return true; }, function () { return false; }); }
  /* 문어를 그 자리에 세운다. 걷던 걸음은 먼저 끝낸다 (finishWalk) — jumpTo 만 부르면 도착 폴짝 도중이던 걸음이 취소되면서 장면의 oct.hop 이 떠 있는 채로 남는다 (js/scene3d.js jumpTo — 미용실 밖의 숨은 결함, 보고만) */
  function park(pg, anchor) { return pg.evaluate(function (a) { if (APP.scene.finishWalk) APP.scene.finishWalk(); APP.scene.jumpTo(a); APP.oct.anchor = a; APP.octState('idle'); }, anchor); }
  function spotOf(pg) { return pg.evaluate(function () { var r = APP.scene.spotRect('salon'), b = document.getElementById('btn-salon'); return !b.hidden && r && r.client ? { x: r.client.x + r.client.w / 2, y: r.client.y + r.client.h / 2 } : null; }); }

  /* 1. 등불 2칸 (11-09): 거울 단추 · items · 장면 설명 · 놀이방에선 숨음 */
  var A = await open({}), pa = A.page;
  await pa.goto(O + '/index.html?dev=0');
  await pa.waitForSelector('#btn-go:not(.away)', { timeout: 20000 }); await pa.waitForTimeout(800);
  /* 다락(거실)에는 거울이 없다: 단추는 숨고 시트는 열리지 않는다 → 위층에 오르면 문어가 따라오고 단추가 뜬다 */
  var a0 = await pa.evaluate(function () { var r = APP.openSalon(), o = { hidden: document.getElementById('btn-salon').hidden, opened: r, sheet: document.getElementById('salon-sheet').open, up: APP.scene.octUp() }; if (o.sheet) document.getElementById('salon-sheet').close(); return o; });
  var upOk = await up(pa); await pa.waitForTimeout(400);
  ok(a0.hidden && !a0.opened && !a0.sheet && !a0.up && upOk, '다락에선 거울 단추가 숨고 미용실 시트가 열리지 않는다 → 위층에 오르면 문어가 따라 올라오고 단추가 뜬다 ' + JSON.stringify(a0));
  var b0 = await pa.evaluate(function () { var r = APP.scene.spotRect('salon'), b = document.getElementById('btn-salon'), q = b.getBoundingClientRect(); return { r: r && { mode: r.mode, art: r.art, c: r.client }, q: { x: Math.round(q.left), y: Math.round(q.top), w: Math.round(q.width), h: Math.round(q.height) }, hidden: b.hidden, spot: b.dataset.spot, desc: document.getElementById('scene-desc').textContent, label: b.getAttribute('aria-label'), ctl: b.getAttribute('aria-controls'), mode: APP.sceneMode }; });
  console.log('   mirror button:', JSON.stringify(b0));
  ok(!b0.hidden && b0.spot === 'over' && b0.q.w >= 44 && b0.q.h >= 44 && b0.r && b0.r.mode === 'over' && Math.abs(b0.r.c.x - b0.q.x) <= 1 && Math.abs(b0.r.c.y - b0.q.y) <= 1 && b0.label === '미용실' && b0.ctl === 'salon-sheet',
    "등불 2칸 · 위층: 거울 단추 #btn-salon 이 거울 코너 위 (over · " + b0.q.w + '×' + b0.q.h + " · aria-label '미용실' · aria-controls salon-sheet)");
  ok(await hasItem(pa, 'salon'), "장면 items 에 'salon' (상자와 같은 날 — 등불 2칸)");
  ok(/몸은 빨간색이야\.$/.test(b0.desc), '장면 설명 끝에 몸 색 한 마디 (' + b0.desc + ')');
  await pa.evaluate(function () { return APP.goRoom('attic'); });
  var down = await pa.waitForFunction(function () { return APP.room === null && document.getElementById('btn-salon').hidden && !APP.scene.octUp(); }, null, { timeout: 10000 }).then(function () { return true; }, function () { return false; });
  var back = await up(pa);
  ok(down && back, '아래층으로 내려오면 문어도 다락으로 돌아가고 거울 단추가 숨는다 · 다시 오르면 따라 올라오고 단추가 보인다');
  /* 위층 옷방: 재봉틀은 내 캐릭터의 옷을 물들인다 (S.user.dye → scene.setPlayerDye) — 문어 몸 색 · 색 기록 · 물음 기록은 그대로 (둘은 따로다). 재봉틀 단추와 거울 단추가 같이 보인다 */
  var inLoft = await pa.evaluate(function () { return APP.room === 'loft' && !document.getElementById('btn-salon').hidden && !document.getElementById('btn-sew').hidden; });
  var o0 = await st(pa);
  await pa.evaluate(function () { if (!APP.state.user) APP.state.user = {}; APP.state.user.shells = 6; document.getElementById('btn-sew').click(); });   /* 조개 6 = 옷감 한 번 값 (메모리만) */
  await pa.waitForSelector('#sew-sheet[open]', { timeout: 5000 }); await pa.waitForTimeout(200);
  /* 11-18 (주인: 확인하고 사고 · 물들일 것은 나중에 고른다): 파랑 칸 → '살까?' → 살래 (염료 +1 · 옷은 그대로) → 파랑 칸 → '물들일까?' → 물들일래 */
  var blueChip = function () { var c = [].filter.call(document.querySelectorAll('#sew-sheet .sew-chip'), function (x) { return /파랑/.test(x.textContent); })[0]; if (c) c.click(); return { ask: !!document.querySelector('#sew-sheet .sew-ask'), yes: (document.querySelector('#sew-sheet .sew-yes') || {}).textContent || '', shells: APP.state.user.shells, dyes: APP.state.user.dyes.blue | 0, clothes: APP.scene.playerDye ? APP.scene.playerDye() : null }; };
  var sewYes = function () { var b = document.querySelector('#sew-sheet .sew-yes'); if (b) b.click(); return { ask: !!document.querySelector('#sew-sheet .sew-ask'), shells: APP.state.user.shells, dyes: APP.state.user.dyes.blue | 0, clothes: APP.scene.playerDye ? APP.scene.playerDye() : null, dyed: JSON.stringify(APP.state.user.dyed) }; };
  var b1 = await pa.evaluate(blueChip), y0 = await pa.evaluate(sewYes);   /* 확인 줄이 뜨자마자 누른 '살래' (빠른 두 번 톡의 둘째) */
  await pa.waitForTimeout(700); var y1 = await pa.evaluate(sewYes); await pa.waitForTimeout(150);
  var b2 = await pa.evaluate(blueChip); await pa.waitForTimeout(700); var y2 = await pa.evaluate(sewYes);
  await pa.waitForTimeout(300);
  var o1 = await st(pa);
  ok(y0.ask && y0.shells === 6 && y0.dyes === 0 && !y0.clothes, "11-18 (검증) 재봉틀: 확인 줄이 뜬 직후 (0.6 s 안) 의 '살래' 는 받지 않는다 — 색 칸을 빠르게 두 번 톡해도 조개가 나가지 않는다 (" + JSON.stringify(y0) + ')');
  ok(b1.ask && b1.yes === '살래' && b1.shells === 6 && b1.dyes === 0 && !b1.clothes && y1.shells === 0 && y1.dyes === 1 && !y1.clothes,
    "11-18 재봉틀: 염료가 없는 색 칸을 눌러도 조개는 그대로 — '살래' 를 눌러야 조개 6 → 염료 1 (옷은 아직 그대로) (" + JSON.stringify([b1, y1]) + ')');
  ok(b2.ask && b2.yes === '물들일래' && b2.dyes === 1 && !b2.clothes && y2.dyes === 0 && y2.clothes === BLUE && /"outfit":\{"dress":"#4a86d8"\}/.test(y2.dyed),
    "11-18 재봉틀: 염료가 있는 색 칸 → '물들일래' 를 눌러야 고른 옷 (지금 입은 원피스) 이 파랑 · 염료 1 → 0 (" + JSON.stringify([b2, y2]) + ')');
  await pa.evaluate(function () { var c = [].filter.call(document.querySelectorAll('#sew-sheet button'), function (x) { return /원래 색으로/.test(x.textContent); })[0]; if (c) c.click(); }); await pa.waitForTimeout(700);
  await pa.evaluate(function () { var y = document.querySelector('#sew-sheet .sew-yes'); if (y) y.click(); document.getElementById('sew-sheet').close(); });   /* 옷은 원래 색으로 (공짜 · 11-18: '돌릴래' 확인 한 번) */
  await pa.waitForTimeout(200);
  var o2 = await st(pa);
  ok(inLoft, '위층에선 재봉틀 단추와 거울 단추가 같이 보인다');
  ok(o1.clothes === BLUE && o0.clothes !== BLUE && o1.color === RED && o1.sceneColor === RED && o1.copy === RED && o1.colors.length === 1 && o1.asks.length === 0 && !o2.clothes && o2.color === RED,
    '재봉틀로 옷을 파랑으로 물들여도 문어 몸 색 · 색 기록 · 물음 기록은 그대로 (옷 ' + o0.clothes + ' → ' + o1.clothes + ' → ' + o2.clothes + ' · 문어 ' + o1.sceneColor + ')');

  /* 2. 톡 → 시트: 포커스 제목 · 뒤 막 없음 (두 테마) · 지금 색 병 · 파랑 고르기 → 장면 병이 앞으로 · 닫기 · Esc → 병 제자리 · 기록 0 */
  await clickSpot(pa, '#btn-salon');
  await pa.waitForSelector('#salon-sheet[open]', { timeout: 5000 }); await pa.waitForTimeout(300);
  var h0 = await sheet(pa);
  var bd = await pa.evaluate(function () {
    var d = document.getElementById('salon-sheet'), out = {};
    ['pixel', 'system'].forEach(function (f) { document.documentElement.setAttribute('data-font', f); var c = getComputedStyle(d, '::backdrop'); out[f] = [c.backgroundColor, c.backgroundImage, c.backdropFilter].join(' / '); });
    document.documentElement.setAttribute('data-font', 'pixel'); return out;
  });
  console.log('   sheet:', JSON.stringify({ focus: h0.focus, bs: h0.bs.map(function (b) { return b.label + (b.dis ? '!' : '') + (b.note ? '[' + b.note + ']' : ''); }), ask: h0.ask, backdrop: bd }));
  ok(h0.open && h0.focus === 'salon-h', '거울 톡 → 미용실 시트 · 포커스는 제목 (' + h0.focus + ')');
  /* 시트의 글자 (검증 11-10 W5): 제목 · 병 묶음 이름 · 단추 둘은 index.html 에 적혀 있다 (앱이 SALON.TEXT 에서 짓지 않는다) → 화면 글자를 스펙 글자 · SALON.TEXT 와 견준다.
     단추는 '물어보기' 와 '닫기' 뿐 — 조르는 말 ('한 번만' · '부탁' …) 이 단추에 들어오지 않게 */
  var lab2 = await pa.evaluate(function () {
    var d = document.getElementById('salon-sheet'), T = SALON.TEXT;
    function tx(q) { var e = d.querySelector(q); return e ? e.textContent : null; }
    return { got: { sheet: tx('#salon-h'), group: d.querySelector('#salon-bottles').getAttribute('aria-label'), ask: tx('#salon-ask'), close: tx('#salon-close') }, text: { sheet: T.sheet, group: T.group, ask: T.ask, close: T.close },
      btns: [].map.call(d.querySelectorAll('button:not(.bottle)'), function (b) { return b.textContent; }), askLabel: d.querySelector('#salon-ask').getAttribute('aria-label') };
  });
  ok(JSON.stringify(lab2.got) === JSON.stringify({ sheet: '미용실', group: '몸 색', ask: '물어보기', close: '닫기' }) && JSON.stringify(lab2.got) === JSON.stringify(lab2.text) && lab2.btns.join('|') === '물어보기|닫기' && lab2.askLabel === null,
    "시트의 글자는 스펙 그대로 (= SALON.TEXT): 제목 '미용실' · 병 묶음 '몸 색' · 단추는 '물어보기' 와 '닫기' 뿐 " + JSON.stringify(lab2.got) + ' ' + JSON.stringify(lab2.btns));
  ok(/^rgba\(0, 0, 0, 0\) \/ none \/ none$/.test(bd.pixel) && /^rgba\(0, 0, 0, 0\) \/ none \/ none$/.test(bd.system), '미용실 시트만 뒤 막 없음 (픽셀 · 시스템 테마 둘 다: 배경 투명 · 무늬 없음 · backdrop-filter none) ' + JSON.stringify(bd));
  ok(h0.bs.length === 6 && h0.bs.every(function (b) { return b.type === 'button' && b.w === 36 && b.h === 36; }) && h0.bs.map(function (b) { return b.hex; }).join() === [RED, ORANGE, '#9a5cc8', BLUE, GREEN, PINK].join(),
    '병 6 (빨강 주황 보라 파랑 초록 분홍) · button[type=button] · 보이는 칸 36 px');
  var hit = await pa.evaluate(function () {   /* 누르는 곳 44 px: 보이는 칸 밖 3 px (위 · 아래 · 바깥 옆)도 그 병 · 병 사이 간격 8 px */
    var bs = document.querySelectorAll('#salon-bottles .bottle'), a = bs[0].getBoundingClientRect(), b = bs[1].getBoundingClientRect(), z = bs[5].getBoundingClientRect();
    function at(x, y) { var e = document.elementFromPoint(x, y); return e && e.closest('.bottle') ? e.closest('.bottle').dataset.hex : null; }
    return { gap: Math.round(b.left - a.right), up: at(a.left + 18, a.top - 3), down: at(a.left + 18, a.bottom + 3), left: at(a.left - 3, a.top + 18), right: at(z.right + 3, z.top + 18), hexes: [bs[0].dataset.hex, bs[5].dataset.hex] };
  });
  ok(hit.gap === 8 && hit.up === hit.hexes[0] && hit.down === hit.hexes[0] && hit.left === hit.hexes[0] && hit.right === hit.hexes[1], '병 사이 간격 8 px · 누르는 곳은 보이는 칸보다 넓다 (밖 3 px 도 그 병 — 44 px) ' + JSON.stringify(hit));
  ok(h0.bs[0].dis === 'true' && h0.bs[0].label === '빨강, 지금 색' && h0.bs[0].noteShown && h0.bs[0].note === '지금' && h0.bs.slice(1).every(function (b) { return !b.dis && !b.note; }) && h0.ask === 'true' && h0.name === '' && h0.nameH >= 20,
    "지금 색 병: aria-disabled · '빨강, 지금 색' · 아래 '지금' · [물어보기] aria-disabled · 이름 줄은 비어도 한 줄 높이 (" + h0.nameH + ' px)');
  await pa.click('#salon-bottles .bottle[data-hex="' + BLUE + '"]'); await pa.waitForTimeout(250);
  var h1 = await sheet(pa);
  ok(h1.offer === BLUE && h1.name === '파란색' && h1.ask === 'false' && h1.bs[3].pressed === 'true', "파랑 → aria-pressed · 이름 줄 '파란색' · [물어보기] 켜짐 · scene.motion().salon.offer = " + h1.offer);
  await pa.click('#salon-bottles .bottle[data-hex="' + RED + '"]', { force: true }); await pa.waitForTimeout(200);   /* aria-disabled 병도 누를 수 있다 (누르면 이름 줄이 까닭을 말한다) — Playwright 는 aria-disabled 를 '꺼짐' 으로 봐서 force */
  var h2 = await sheet(pa);
  ok(h2.name === '지금 이 색이야.' && h2.ask === 'true' && h2.offer === null && h2.bs.every(function (b) { return b.pressed === 'false'; }), "지금 색 병을 누르면 이름 줄 '지금 이 색이야.' · 고른 병 놓음 · [물어보기] 다시 꺼짐");
  await pa.click('#salon-bottles .bottle[data-hex="' + BLUE + '"]');
  await pa.click('#salon-close'); await pa.waitForSelector('#salon-sheet[open]', { state: 'hidden' }); await pa.waitForTimeout(250);
  var c1 = await st(pa);
  ok(!c1.open && c1.asks.length === 0 && c1.saved === 0 && c1.color === RED, '병을 고른 채 [닫기] 로 그만두면 그 자리에서 기록 0 (물음을 만들지 않는다 — 닫기마다 바로 본다. 검증 11-10 E7) ' + JSON.stringify({ asks: c1.asks.length, saved: c1.saved }));
  await openSheet(pa); await pa.click('#salon-bottles .bottle[data-hex="' + GREEN + '"]');
  await pa.keyboard.press('Escape'); await pa.waitForSelector('#salon-sheet[open]', { state: 'hidden' }); await pa.waitForTimeout(250);
  var c2 = await st(pa);
  ok(!c1.open && c1.offer === null && !c2.open && c2.offer === null && c2.asks.length === 0 && c2.saved === 0 && c2.color === RED, '[닫기] · Esc 로 그만두면 병은 제자리 (offer null) · 기록 0 · 몸 색 그대로');
  /* 손잡이를 아래로 끌어 닫기 (설정 · 앨범 시트와 같은 길 — 연 뒤 0.5 s 는 잠겨 있다) · 바깥 톡 (마우스) 도 그만두기 */
  await openSheet(pa); await pa.click('#salon-bottles .bottle[data-hex="' + ORANGE + '"]'); await pa.waitForTimeout(650);
  var hd = await pa.evaluate(function () { var q = document.querySelector('#salon-sheet > .handle').getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, h: document.getElementById('salon-sheet').offsetHeight }; });
  await pa.mouse.move(hd.x, hd.y); await pa.mouse.down();
  for (var dq = 1; dq <= 6; dq++) { await pa.mouse.move(hd.x, hd.y + hd.h * 0.8 * dq / 6); await pa.waitForTimeout(40); }
  await pa.mouse.up(); await pa.waitForTimeout(400);
  var c3 = await st(pa);
  await openSheet(pa); await pa.click('#salon-bottles .bottle[data-hex="' + PINK + '"]'); await pa.waitForTimeout(450);
  await pa.mouse.click(40, 110); await pa.waitForTimeout(400);
  var c4 = await st(pa);
  ok(!c3.open && c3.offer === null && c3.asks.length === 0 && !c4.open && c4.offer === null && c4.asks.length === 0 && c4.saved === 0 && c4.color === RED, '손잡이를 끌어 닫아도 · 바깥을 눌러도 그만두기 (병 제자리 · 기록 0) ' + JSON.stringify({ drag: !c3.open, outside: !c4.open }));
  /* 2t. 손가락 (폰): 거울을 손가락으로 톡 → 시트가 열린 채로 남는다. 장면이 pointerup 에서 단추를 눌러 시트를 열면 브라우저가 같은 톡의 click 을 한 번 더 보내는데,
         시트가 낮아 그 자리가 '바깥' 이라 열리자마자 닫히던 결함 (검증 11-10 — 마우스로만 재던 탓에 안 잡혔다). 병도 손가락으로 고르고, 나중의 바깥 톡은 그만두기 (기록 0) */
  var T = await open({ touch: true }), pt = T.page;
  await pt.goto(O + '/index.html?dev=0');
  await pt.waitForSelector('#btn-go:not(.away)', { timeout: 20000 }); await pt.waitForTimeout(800); await up(pt); await pt.waitForTimeout(300);
  var tp = await spotOf(pt);
  if (tp) await pt.touchscreen.tap(tp.x, tp.y);
  await pt.waitForTimeout(700);
  var t1 = await sheet(pt);
  if (t1.open) await pt.tap('#salon-bottles .bottle[data-hex="' + BLUE + '"]');
  await pt.waitForTimeout(300);
  var t2 = await sheet(pt);
  await pt.touchscreen.tap(40, 110); await pt.waitForTimeout(600);   /* 시트 밖 (장면 왼쪽 위) */
  var t3 = await st(pt);
  ok(!!tp && t1.open && t1.focus === 'salon-h', '손가락 톡으로 거울을 누르면 시트가 열린 채로 남는다 (뒤따르는 click 이 닫지 않는다) ' + JSON.stringify({ at: tp, open: t1.open }));
  ok(t2.open && t2.name === '파란색' && t2.offer === BLUE && !t3.open && t3.offer === null && t3.asks.length === 0 && t3.saved === 0, '손가락으로 병을 고르고 · 나중의 바깥 톡은 그만두기 (병 제자리 · 기록 0) ' + JSON.stringify({ name: t2.name, closed: !t3.open }));
  /* 2d. 두 번 톡 (검증 11-10 — 손가락):
         P6 = E12: 거울을 두 번 톡 해도 시트는 열린 채로 (예전엔 둘째 톡이 방금 연 시트를 닫았다 — 브라우저의 바깥 톡 닫기 + 바깥 click). 그 뒤의 바깥 톡은 그만두기 그대로.
         E1 = P1: 한 화면 배치에선 큰 버튼이 시트의 [닫기] · [물어보기] 오른쪽 밑에 있다 → 두 번 톡의 둘째가 시트가 사라진 자리의 큰 버튼에 떨어져 청하지 않은 산책이 나가고 ([닫기] — 미용실 · 로그 · 앨범 · 살림 · 설정),
         [물어보기] 뒤엔 대답 연출이 한 번에 감겼다. 시트가 닫힌 뒤 짧은 틈 (SHEET_SETTLE) 의 누름은 큰 버튼이 받지 않는다 — 그 틈이 지난 한 번의 누름은 평소대로 초대 */
  /* 진짜 두 번 톡: 둘째 톡을 첫 톡의 처리가 끝나기를 기다리지 않고 보낸다 (손가락은 화면이 바쁘다고 기다리지 않는다). touchscreen.tap 을 두 번 부르면 첫 톡이 시트를 여는 일 (바쁜 기계에서 0.5 – 1 s) 이 끝난 뒤에야 둘째가 나가
     두 톡 사이가 0.55 s 를 넘겼다 (11-11 실측) → 같은 입력을 CDP 로 차례만 지켜 보낸다 (start · end · gap · start · end) */
  async function tapTwice(pg, x, y, gap) {
    var c = pg.__cdp || (pg.__cdp = await pg.context().newCDPSession(pg)), at = [{ x: Math.round(x), y: Math.round(y) }];
    function ev(type, pts) { return c.send('Input.dispatchTouchEvent', { type: type, touchPoints: pts }); }
    await ev('touchStart', at); var e1 = ev('touchEnd', []);
    await new Promise(function (r) { setTimeout(r, gap); });
    var s2 = ev('touchStart', at), e2 = ev('touchEnd', []);
    await Promise.all([e1, s2, e2]);
  }
  function overGo(pg, sel) { return pg.evaluate(function (sel) {   /* 그 단추와 큰 버튼이 겹치는 곳의 가운데 (안 겹치면 null) */
    /* 11-12 합침: 살림 시트 (주간 할 일이 들어와 길어졌다) · 설정 시트는 안에서 굴러가고 [닫기] 가 맨 아래에 있다 → 손가락이 하듯 [닫기] 까지 굴려 보이게 한 뒤 잰다 (보이는 시트는 그대로) */
    var el = document.querySelector(sel); try { el.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    var a = el.getBoundingClientRect(), g = document.getElementById('btn-go').getBoundingClientRect();
    var l = Math.max(a.left, g.left), r = Math.min(a.right, g.right), t = Math.max(a.top, g.top), b = Math.min(a.bottom, g.bottom);
    return r - l > 8 && b - t > 8 ? { x: Math.round((l + r) / 2), y: Math.round((t + b) / 2), w: Math.round(r - l), h: Math.round(b - t) } : null;
  }, sel); }
  function goState(pg) { return pg.evaluate(function () { var g = document.getElementById('btn-go'); return { away: g.classList.contains('away'), running: APP.state.trips.filter(function (t) { return t.status === 'running'; }).length, trips: APP.state.trips.length, dlg: !!document.querySelector('dialog[open]'), rooms: window.__dt.rooms.slice(), room: APP.room }; }); }
  /* 11-12 합침: 이 탭은 위층에 있다 (거울이 거기). 위층에서 큰 버튼을 누르면 먼저 계단으로 내려가고 (backToOctRoom — 내 캐릭터가 계단까지 걸어간 뒤) 그다음 초대라, 산책은 1 s 넘게 늦게 난다.
     → 큰 버튼이 받은 누름은 '방 옮기기를 불렀나' (scene.goRoom 호출 — 누른 그 일 바로 뒤) 로 바로 본다. 산책 · 내려감이 있었으면 다시 올라와 문어를 데려온다 */
  async function ensureUp(pg) { if (!(await pg.evaluate(function () { return APP.room === 'loft' && !!APP.scene.octUp(); }))) await up(pg); }
  /* 두 번 톡이 정말 두 번 톡이었나를 페이지 안에서 잰다 (바쁜 기계에선 톡 사이가 늘어진다 — 틈(0.6 s)을 넘긴 둘째 톡은 따로 한 번 누른 것이라 검사 거리가 아니다 → 다시 한다):
     afterShut = 큰 버튼에 떨어진 click 의 시각 − 대화상자가 닫힌 때 · afterOpen = 둘째 손가락이 떨어진 때 − 미용실 시트를 연 때 */
  await pt.evaluate(function () {
    var M = window.__dt = { shut: 0, go: [], ups: [], rooms: [] }, sc = APP.scene, gr = sc.goRoom;
    sc.goRoom = function (to) { M.rooms.push(String(to)); M.roomDone = 0; var r = gr.apply(this, arguments); Promise.resolve(r).then(function () { M.roomDone = performance.now(); }, function () {}); return r; };   /* 큰 버튼이 방을 옮기러 갔나 (위의 goState) · 그 방 옮기기가 끝난 때 */
    new MutationObserver(function (rs) { rs.forEach(function (r) { if (r.target.tagName === 'DIALOG' && !r.target.open) M.shut = performance.now(); }); }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['open'] });
    document.getElementById('btn-go').addEventListener('click', function (e) { M.go.push(e.timeStamp); }, true);
    window.addEventListener('pointerup', function (e) { M.ups.push(e.timeStamp); }, true);
  });
  function dtReset(pg) { return pg.evaluate(function () { var M = window.__dt; M.shut = 0; M.go = []; M.ups = []; M.rooms = []; }); }
  function dtRead(pg) { return pg.evaluate(function () { var M = window.__dt, d = document.getElementById('salon-sheet'); return { afterShut: M.go.length && M.shut ? Math.round(M.go[0] - M.shut) : null, afterOpen: M.ups.length >= 2 && d._openedAt ? Math.round(M.ups[M.ups.length - 1] - d._openedAt) : null }; }); }
  var DT_MAX = 550, d1 = null, dm = null, tp2 = null;
  for (var dti = 0; dti < 3; dti++) {
    await pt.evaluate(function () { var d = document.getElementById('salon-sheet'); if (d.open) d.close(); }); await pt.waitForTimeout(800);
    tp2 = await spotOf(pt); if (!tp2) break;
    await dtReset(pt); await tapTwice(pt, tp2.x, tp2.y, 100);
    await pt.waitForSelector('#salon-sheet[open]', { timeout: 6000 }).catch(function () {}); await pt.waitForTimeout(900);   /* 바쁜 기계에선 첫 톡이 시트를 여는 데 1 s 까지 걸린다 → 열린 뒤 둘째 톡이 처리될 틈을 더 준다 */
    dm = await dtRead(pt); d1 = await sheet(pt);
    if (dm.afterOpen !== null && dm.afterOpen < DT_MAX) break;
    console.log('   (거울 두 번 톡: 둘째 톡이 시트를 연 뒤 ' + dm.afterOpen + ' ms — 두 번 톡이 아니다 (바쁜 기계). 다시)'); d1 = null;
  }
  ok(!!tp2 && !!d1 && d1.open, '거울을 두 번 톡 해도 시트는 열린 채로 남는다 (둘째 톡이 방금 연 시트를 닫지 않는다) ' + JSON.stringify({ open: d1 && d1.open, secondTapAfterOpenMs: dm && dm.afterOpen }));
  await pt.waitForTimeout(300); await pt.touchscreen.tap(40, 110); await pt.waitForTimeout(600);
  var d2 = await st(pt);
  ok(!d2.open && d2.asks.length === 0, '…그 뒤의 바깥 톡은 그만두기 그대로 (기록 0)');
  /* 느린 두 번 톡 (11-12 합침 — 고침의 다른 반쪽을 지킨다): 둘째 톡이 시트를 연 뒤 0.38 – 0.55 s 에 떨어진다 (검증 11-10 의 120 · 250 · 450 ms 간격 가운데 긴 쪽).
     위의 빠른 두 번 톡 (0.1 s) 은 예전 규칙 (연 뒤 350 ms 안에 *처리된* click 은 연 톡의 것) 으로도 열린 채라 salonOpeningTap 을 되돌려도 통과했다 →
     이 간격의 둘째 톡은 예전 규칙이면 바깥 톡으로 닫히고, 지금 규칙 (톡의 시각이 연 뒤 SHEET_SETTLE 안) 이면 열린 채다.
     바쁜 기계에선 첫 톡이 시트를 여는 데 0.5 – 1.5 s 가 들쭉날쭉하고, 그 뒤 보내는 톡도 1 – 2.5 s 늦게 들어가 (11-12 실측) 간격을 맞춰 보낼 수 없다 →
     둘째 톡은 그 톡이 *일어난 시각* (CDP 의 timestamp = 시트가 열린 때 + aim ms) 을 달고 보낸다. 늦게 처리돼도 시각은 그대로인 느린 기기의 톡과 같다 — 고친 규칙은 그 시각을 보고, 예전 규칙은 처리하는 지금을 봤다.
     실제로 페이지에 온 시각 (pointerup 의 timeStamp − 연 때) 을 다시 재고 0.38 – 0.55 s 가 아니면 다시 (4번까지) */
  async function tapAfterOpen(pg, x, y, aim) {
    var c = pg.__cdp || (pg.__cdp = await pg.context().newCDPSession(pg)), at = [{ x: Math.round(x), y: Math.round(y) }];
    function ev(type, pts, t) { var o = { type: type, touchPoints: pts }; if (t) o.timestamp = t; return c.send('Input.dispatchTouchEvent', o); }
    await ev('touchStart', at); await ev('touchEnd', []);
    var t0 = await pg.evaluate(function () { return new Promise(function (res) { var d = document.getElementById('salon-sheet'), w0 = performance.now();
      (function f() { if (d.open && d._openedAt) { res(performance.timeOrigin + d._openedAt); return; } if (performance.now() - w0 > 6000) { res(0); return; } setTimeout(f, 4); })(); }); });
    if (!t0) return;
    await ev('touchStart', at, (t0 + aim - 40) / 1000); await ev('touchEnd', [], (t0 + aim) / 1000);
  }
  var d3 = null, dm3 = null, tp3 = null, aim3 = 420;
  for (var dtj = 0; dtj < 4; dtj++) {
    await pt.evaluate(function () { var d = document.getElementById('salon-sheet'); if (d.open) d.close(); d._openedAt = 0; }); await pt.waitForTimeout(800);
    tp3 = await spotOf(pt); if (!tp3) break;
    await dtReset(pt); await tapAfterOpen(pt, tp3.x, tp3.y, aim3);
    await pt.waitForSelector('#salon-sheet[open]', { timeout: 6000 }).catch(function () {}); await pt.waitForTimeout(900);
    dm3 = await dtRead(pt); d3 = await sheet(pt);
    if (dm3.afterOpen !== null && dm3.afterOpen >= 380 && dm3.afterOpen < DT_MAX) break;
    console.log('   (거울 느린 두 번 톡: 연 뒤 ' + aim3 + ' ms 에 보냄 → 둘째 톡이 연 뒤 ' + dm3.afterOpen + ' ms — 0.38 – 0.55 s 가 아니다. 맞춰 다시)');
    if (dm3.afterOpen !== null) aim3 = Math.max(0, Math.min(540, aim3 + 450 - dm3.afterOpen)); d3 = null;
  }
  ok(!!tp3 && !!d3 && d3.open, '거울을 느리게 두 번 톡 해도 (둘째 톡이 연 뒤 0.38 – 0.55 s) 시트는 열린 채로 남는다 ' + JSON.stringify({ open: d3 && d3.open, aim: aim3, secondTapAfterOpenMs: dm3 && dm3.afterOpen }));
  await pt.evaluate(function () { var d = document.getElementById('salon-sheet'); if (d.open) d.close(); }); await pt.waitForTimeout(700);
  var one2 = await pt.evaluate(function () { return document.documentElement.getAttribute('data-layout') === 'one'; }), dbl = [];
  var SHEETS = [['미용실', function () { APP.openSalon(); }, '#salon-close'], ['로그', function () { APP.openLog(); }, '#log-close'], ['앨범', function () { APP.openAlbum(); }, '#al-close'],
    ['살림', function () { document.getElementById('btn-bag').click(); }, '#bag-close'], ['설정', function () { APP.openSettings(); }, '#set-close'],
    ['내 모습', function () { APP.openLook(); }, '#look-close']];   /* 11-12 (검증 N-test-coverage-2d): 내 모습 시트의 [다 골랐어] 도 큰 버튼과 겹친다 */
  for (var si = 0; one2 && si < SHEETS.length; si++) {
    for (var sj = 0; sj < 3; sj++) {
      await waitIdle(pt, 60000); if (si === 0) await ensureUp(pt); await pt.waitForTimeout(300);   /* 미용실 시트는 위층에서만 열린다 */
      await pt.evaluate(SHEETS[si][1]); await pt.waitForSelector('dialog[open] ' + SHEETS[si][2], { timeout: 5000 }); await pt.waitForTimeout(750);
      var og = await overGo(pt, SHEETS[si][2]);
      if (!og) { console.log('   (' + SHEETS[si][0] + ' 시트의 [닫기] 는 이 폭에서 큰 버튼과 겹치지 않는다 — 건너뜀)'); await pt.evaluate(function () { [].forEach.call(document.querySelectorAll('dialog[open]'), function (d) { d.close(); }); }); await pt.waitForTimeout(700); break; }
      await dtReset(pt); await tapTwice(pt, og.x, og.y, 100);
      await pt.waitForFunction(function () { return !document.querySelector('dialog[open]'); }, null, { timeout: 6000 }).catch(function () {}); await pt.waitForTimeout(900);
      var gs = await goState(pt), gm = await dtRead(pt), real = gm.afterShut !== null && gm.afterShut < DT_MAX;
      if (gs.dlg) { await pt.evaluate(function () { [].forEach.call(document.querySelectorAll('dialog[open]'), function (d) { d.close(); }); }); await pt.waitForTimeout(700); }
      var goneAway = gs.away || (gs.rooms.length > 0 && await pt.waitForSelector('#btn-go.away', { timeout: 15000 }).then(function () { return true; }, function () { return false; }));   /* 위층에서 받은 누름은 내려간 뒤에야 산책이 난다 — 뒷정리만을 위해 기다린다 (검사 값은 위의 gs) */
      if (goneAway) { await skipAway(pt); await waitIdle(pt, 60000); await pt.evaluate(function () { if (APP.oct.state === 'sleep') { APP.state.octopus.state = 'idle'; APP.octState('idle'); } }); }   /* 산책이 나갔으면 (고침 전 · 또는 틈을 넘긴 누름) 데려오고, 다음 시트를 위해 깨워 둔다 */
      if (real) { dbl.push({ sheet: SHEETS[si][0], over: og.w + 'x' + og.h, secondTapAfterCloseMs: gm.afterShut, closed: !gs.dlg, away: gs.away, trips: gs.trips, rooms: gs.rooms.join(), room: gs.room }); break; }
      console.log('   (' + SHEETS[si][0] + ' [닫기] 두 번 톡: 둘째 톡이 큰 버튼에 ' + (gm.afterShut === null ? '떨어지지 않았다' : '닫힌 뒤 ' + gm.afterShut + ' ms 에 떨어졌다') + ' — 두 번 톡이 아니다 (바쁜 기계). 다시)');
    }
  }
  console.log('   double tap on [닫기]:', JSON.stringify(dbl));
  if (one2) ok(dbl.length >= 4 && dbl.every(function (x) { return x.closed && !x.away && x.trips === 0 && x.rooms === '' && x.room === 'loft'; }), '시트의 [닫기] 를 두 번 톡 해도 산책이 나가지 않는다 · 위층에서 내려가지도 않는다 (미용실 · 로그 · 앨범 · 살림 · 설정 · 내 모습 가운데 큰 버튼과 겹치는 ' + dbl.length + '개 — 시트만 닫힌다)');
  if (one2) {
    await waitIdle(pt, 60000); await ensureUp(pt);
    await openSheet(pt); await pt.tap('#salon-bottles .bottle[data-hex="' + BLUE + '"]'); await pt.waitForTimeout(700);
    var oa = await overGo(pt, '#salon-ask');
    await dtReset(pt);
    if (oa) await tapTwice(pt, oa.x, oa.y, 100);
    await pt.waitForSelector('#salon-sheet[open]', { state: 'hidden', timeout: 6000 }).catch(function () {}); await pt.waitForTimeout(700);
    var da = await st(pt), dg = await goState(pt), am = await dtRead(pt);
    console.log('   double tap on [물어보기]:', JSON.stringify({ over: oa && oa.w + 'x' + oa.h, secondTapAfterCloseMs: am.afterShut, asks: da.asks.length, stage: !!da.stage, away: dg.away, scene: da.sceneColor }));
    if (am.afterShut !== null && am.afterShut >= DT_MAX) console.log('   (둘째 톡이 시트가 닫힌 뒤 ' + am.afterShut + ' ms 에 떨어졌다 — 두 번 톡이 아니라 따로 누른 것 (바쁜 기계). 하루 한 번이라 다시 못 한다: 이 검사는 건너뜀)');
    else ok(!!oa && am.afterShut !== null && da.asks.length === 1 && !!da.stage && da.active && !dg.away && dg.trips === 0 && dg.rooms.length === 0 && da.sceneColor === RED,
      '[물어보기] 의 큰 버튼과 겹치는 쪽을 두 번 톡 해도 물음은 하나 · 대답 연출이 감기지 않는다 · 산책도 안 나간다 (둘째 톡은 닫힌 뒤 ' + am.afterShut + ' ms)');
    await pt.evaluate(function () { APP.salonFinish(); }); await pt.waitForTimeout(300);
    if (dg.away || (dg.rooms.length > 0 && await pt.waitForSelector('#btn-go.away', { timeout: 15000 }).then(function () { return true; }, function () { return false; }))) { await skipAway(pt); await waitIdle(pt, 60000); }
    /* 그 틈이 지난 뒤의 한 번 누름은 평소대로: 시트를 닫고 → 큰 버튼이 다시 받는 때 (APP.goResting 이 풀림) → 같은 자리를 한 번 톡 → 초대 */
    await waitIdle(pt, 60000);
    await pt.evaluate(function () { APP.openLog(); }); await pt.waitForSelector('#log-sheet[open]', { timeout: 5000 }); await pt.waitForTimeout(750);
    var ol = await overGo(pt, '#log-close'), rest0 = false, tClose = 0, tReady = 0;
    if (ol) {
      await dtReset(pt); await pt.touchscreen.tap(ol.x, ol.y); tClose = Date.now();
      await pt.waitForSelector('#log-sheet[open]', { state: 'hidden', timeout: 5000 });
      rest0 = await pt.evaluate(function () { return APP.goResting; });
      await waitIdle(pt, 10000); tReady = Date.now();
      await pt.touchscreen.tap(ol.x, ol.y);
    }
    /* 11-12 합침: 위층에서 받은 누름은 평소대로 먼저 계단으로 내려가고 (블록 9 와 같다 — scene.goRoom('attic')) 방 옮기기가 끝난 뒤 초대한다. 내려가는 걸음은 새로 생긴 단계라 그 끝까지 따로 기다린다 (up 과 같은 15 s) — 초대를 기다리는 5 s 는 그 뒤부터 그대로 */
    var took2 = !!ol && await pt.waitForFunction(function () { return window.__dt.rooms.length > 0; }, null, { timeout: 5000 }).then(function () { return true; }, function () { return false; });
    var down2 = took2 && await pt.waitForFunction(function () { return window.__dt.roomDone > 0 && APP.room === null; }, null, { timeout: 15000 }).then(function () { return true; }, function () { return false; });   /* 방 옮기기(계단 → 다락)가 다 끝난 때 — 초대는 그 바로 뒤 */
    var went2 = await pt.waitForSelector('#btn-go.away', { timeout: 5000 }).then(function () { return true; }, function () { return false; }), wm = await dtRead(pt), gs2 = await goState(pt);
    ok(!!ol && took2 && gs2.rooms.join() === 'attic' && down2 && went2 && wm.afterShut >= 600, '시트를 닫고 틈이 지난 뒤 한 번 누르면 평소대로 (위층이면 먼저 내려가서) 초대 (다녀오는 중… — 닫힌 뒤 ' + wm.afterShut + ' ms 의 누름) ' + JSON.stringify({ restingRightAfterClose: rest0, readyAfterMs: tReady - tClose, rooms: gs2.rooms, down: down2, room: gs2.room }));
    /* 틈의 크기 (SHEET_SETTLE — 검증 11-12 T-E1-window): 위의 두 번 톡은 둘째가 시트가 닫히기도 전에 처리돼 (닫힌 뒤 −0.3 … −1.4 s) 틈이 50 ms 여도 통과하고,
       '틈이 지난 뒤' 의 누름은 닫힌 뒤 1.2 – 2.2 s 라 틈이 1.5 s 여도 통과했다. 폰에선 두 번 톡의 둘째가 닫힌 뒤 0.1 – 0.3 s 에 온다 →
       시트를 닫은 그때 (위의 지켜보기가 적은 닫힌 때) 에서 시각을 단 누름 둘을 큰 버튼에 보낸다 (CDP timestamp — 위의 느린 거울 톡과 같은 길):
       닫힌 뒤 250 ms 의 누름은 받지 않는다 (두 번 톡의 둘째) · 닫힌 뒤 700 ms 의 누름은 평소대로 (위층이면 먼저 내려간다 — goRoom('attic')).
       누름은 그 시각이 지난 뒤에 보낸다 (아직 오지 않은 시각은 브라우저가 처리하는 지금으로 바꾼다) · 페이지가 받은 시각 (click 의 timeStamp − 닫힌 때) 도 잰다 */
    async function tapStamped(pg, x, y, tEpoch) {
      var c = pg.__cdp || (pg.__cdp = await pg.context().newCDPSession(pg)), at = [{ x: Math.round(x), y: Math.round(y) }];
      await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at, timestamp: (tEpoch - 40) / 1000 });
      await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: tEpoch / 1000 });
    }
    if (gs2.away || went2 || (gs2.rooms.length > 0 && await pt.waitForSelector('#btn-go.away', { timeout: 15000 }).then(function () { return true; }, function () { return false; }))) await skipAway(pt);
    await waitIdle(pt, 60000); await pt.evaluate(function () { if (APP.oct.state === 'sleep') { APP.state.octopus.state = 'idle'; APP.octState('idle'); } }); await ensureUp(pt); await waitIdle(pt, 60000); await pt.waitForTimeout(300);
    await pt.evaluate(function () { APP.openLog(); }); await pt.waitForSelector('#log-sheet[open]', { timeout: 5000 }); await pt.waitForTimeout(750);
    await dtReset(pt); var tr0 = (await goState(pt)).trips;
    var tShut = await pt.evaluate(function () { return new Promise(function (res) { var M = window.__dt, w0 = performance.now(); document.getElementById('log-sheet').close();
      (function f() { if (M.shut) { res(performance.timeOrigin + M.shut); return; } if (performance.now() - w0 > 6000) { res(0); return; } setTimeout(f, 4); })(); }); });
    var gxy = await pt.evaluate(function () { var r = document.getElementById('btn-go').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    var w250 = null, w700 = null;
    if (tShut) {
      await pt.waitForFunction(function () { return performance.now() - window.__dt.shut > 300; }, null, { timeout: 5000 });
      await tapStamped(pt, gxy.x, gxy.y, tShut + 250);
      var got1 = await pt.waitForFunction(function () { return window.__dt.go.length >= 1; }, null, { timeout: 8000 }).then(function () { return true; }, function () { return false; });
      await pt.waitForTimeout(400);
      w250 = Object.assign(await goState(pt), { got: got1, at: await pt.evaluate(function () { var M = window.__dt; return M.go.length ? Math.round(M.go[0] - M.shut) : null; }) });
      await pt.waitForFunction(function () { return performance.now() - window.__dt.shut > 800; }, null, { timeout: 5000 });
      await tapStamped(pt, gxy.x, gxy.y, tShut + 700);
      var got2 = await pt.waitForFunction(function () { return window.__dt.go.length >= 2; }, null, { timeout: 8000 }).then(function () { return true; }, function () { return false; });
      await pt.waitForFunction(function () { return window.__dt.rooms.length > 0 || document.getElementById('btn-go').classList.contains('away'); }, null, { timeout: 5000 }).catch(function () {});
      w700 = Object.assign(await goState(pt), { got: got2, at: await pt.evaluate(function () { var M = window.__dt; return M.go.length >= 2 ? Math.round(M.go[1] - M.shut) : null; }) });
    }
    console.log('   stamped presses after a close:', JSON.stringify({ at250: w250, at700: w700 }));
    ok(!!w250 && w250.got && w250.at >= 240 && w250.at < 300 && !w250.away && w250.trips === tr0 && w250.rooms.length === 0 && w250.room === 'loft',
      '시트가 닫힌 뒤 250 ms 의 누름 (폰의 두 번 톡 둘째) 은 큰 버튼이 받지 않는다 (산책 · 내려가기 없음 — 닫힌 뒤 ' + (w250 && w250.at) + ' ms)');
    ok(!!w700 && w700.got && w700.at >= 690 && w700.at < 760 && (w700.rooms.join() === 'attic' || w700.away),
      '시트가 닫힌 뒤 700 ms 의 누름은 평소대로 받는다 (위층이면 먼저 내려가서 초대 — 닫힌 뒤 ' + (w700 && w700.at) + ' ms · ' + JSON.stringify(w700 && { rooms: w700.rooms, away: w700.away }) + ')');
  }
  await T.ctx.close();

  /* 3. 폭 · 테마: 320×568 · 360×640 · 412×780 × 픽셀 · 시스템 × 밝음 · 어둠 — 가로 스크롤 0 · 병 한 줄 · 시트 글자 (U 규칙) · 거울 상자 · 거울 옆 문어가 시트 윗변보다 위 */
  var fits = [];
  for (var vp of [[320, 568], [360, 640], [412, 780]]) {
    for (var font of ['pixel', 'system']) {
      for (var dark of [false, true]) {
        await pa.setViewportSize({ width: vp[0], height: vp[1] }); await pa.emulateMedia({ colorScheme: dark ? 'dark' : 'light' });
        await pa.evaluate(function (f) { document.documentElement.setAttribute('data-font', f); window.scrollTo(0, 0); }, font);
        await park(pa, 'salon');
        await pa.waitForTimeout(400);
        await openSheet(pa); await pa.evaluate(function () { APP.salonPick('#4a86d8'); }); await pa.waitForTimeout(250);
        var q = await pa.evaluate(function () {
          var d = document.getElementById('salon-sheet'), top = d.getBoundingClientRect().top, sp = APP.scene.spotRect('salon'), oc = APP.sceneMode === '3d' ? (APP.scene.targets().filter(function (t) { return t.kind === 'oct'; })[0] || {}).rect : { b: document.getElementById('oct').getBoundingClientRect().bottom };
          var tops = [].map.call(d.querySelectorAll('.bottle'), function (b) { return Math.round(b.getBoundingClientRect().top); });
          var g = window.__glyph ? window.__glyph.scan().filter(function (x) { return /salon|bottle|bnote|bcell/.test(x.at); }).map(function (x) { return x.at + ' ' + x.chars; }) : ['검사기 없음'];
          return { top: Math.round(top), spotB: sp && sp.client ? Math.round(sp.client.y + sp.client.h) : null, octB: oc && isFinite(oc.b) ? Math.round(oc.b) : null, docW: document.documentElement.scrollWidth, vw: innerWidth, oneRow: tops.every(function (t) { return t === tops[0]; }), glyph: g };
        });
        q.k = vp.join('x') + ' ' + font + ' ' + (dark ? 'dark' : 'light');
        fits.push(q);
        if (vp[0] === 320 && !dark) await pa.screenshot({ path: path.join(SHOTS, 'salon-sheet-320x568-' + font + '.png') });
      }
    }
  }
  console.log('   fit:', JSON.stringify(fits.map(function (f) { return f.k + ': top ' + f.top + ' · 단추 아래 ' + f.spotB + ' · 문어 아래 ' + f.octB + (f.docW > f.vw ? ' · 가로 ' + f.docW : '') + (f.oneRow ? '' : ' · 두 줄'); })));
  ok(fits.every(function (f) { return f.docW <= f.vw; }), '12 가지 폭 · 글꼴 · 테마 모두 가로 스크롤 0');
  ok(fits.every(function (f) { return f.oneRow; }), '병 6 은 어느 폭이든 한 줄');
  ok(fits.every(function (f) { return f.glyph.length === 0; }), '시트 글자 · aria-label · 장식에 이모지 · 기호 없음 (두 테마, U 규칙) ' + JSON.stringify(fits.filter(function (f) { return f.glyph.length; }).map(function (f) { return f.k + ' ' + f.glyph.join(','); })));
  ok(fits.every(function (f) { return f.spotB !== null && f.spotB < f.top && f.octB !== null && f.octB < f.top; }), '거울 단추 상자 아래 끝 · 거울 옆에 선 문어가 시트 윗변보다 위 (12 가지 모두)');
  /* 병 7개 (처음 색이 프리셋이 아니고 지금 색도 아니면 '처음 색' 병 하나 더): 320 px 은 4 + 3 · 360 px 은 한 줄 (메모리만 바꿔 본다 — 저장 안 함) */
  var seven = [];
  await pa.evaluate(function () { APP.state.octopus.colors[0].color = '#c06040'; });
  for (var w7 of [320, 360]) {
    await pa.setViewportSize({ width: w7, height: 640 }); await pa.evaluate(function () { document.documentElement.setAttribute('data-font', 'pixel'); });
    await pa.waitForTimeout(250); await openSheet(pa); await pa.evaluate(function () { APP.renderSalonSheet(); });
    seven.push(await pa.evaluate(function () {
      var bs = [].map.call(document.querySelectorAll('#salon-bottles .bottle'), function (b) { return Math.round(b.getBoundingClientRect().top); }), rows = bs.filter(function (t, i) { return bs.indexOf(t) === i; });
      var last = document.querySelector('#salon-bottles .bcell:last-child');
      return { n: bs.length, perRow: rows.map(function (t) { return bs.filter(function (x) { return x === t; }).length; }).join('+'), note: last.querySelector('.bnote').textContent, label: last.querySelector('.bottle').getAttribute('aria-label'), docW: document.documentElement.scrollWidth, vw: innerWidth };
    }));
    if (w7 === 320) await pa.screenshot({ path: path.join(SHOTS, 'salon-sheet-7-320.png') });
  }
  await pa.evaluate(function () { APP.state.octopus.colors[0].color = '#e8463c'; APP.renderSalonSheet(); });
  ok(seven[0].n === 7 && seven[0].perRow === '4+3' && seven[1].perRow === '7' && seven[0].note === '처음' && seven[0].label === '처음 색' && seven.every(function (x) { return x.docW <= x.vw; }),
    "처음 색이 프리셋이 아니면 일곱째 '처음 색' 병 (아래 '처음'): 320 px 은 4 + 3 · 360 px 은 한 줄 " + JSON.stringify(seven));
  await pa.keyboard.press('Escape'); await pa.waitForSelector('#salon-sheet[open]', { state: 'hidden' });
  await pa.setViewportSize({ width: 360, height: 740 }); await pa.emulateMedia({ colorScheme: 'light' });
  await pa.evaluate(function () { document.documentElement.setAttribute('data-font', 'pixel'); window.scrollTo(0, 0); });
  await pa.waitForTimeout(300);
  /* 3p. 한 화면 배치 (11-10): 장면이 화면을 다 쓰고 시트는 그 아래쪽을 덮는다 → 화면을 아래로 끝까지 밀어 둔 채 거울을 누르면 거울 옆 문어가 시트에 가렸다.
         그때만 기본 구도로 되돌린다 (app.js salonFrame → scene.recenter) — 조금 민 화면 (거울이 시트 위 띠 안)은 그대로 둔다 */
  if (await pa.evaluate(function () { return APP.sceneMode === '3d' && typeof APP.scene.pan === 'function' && typeof APP.scene.recenter === 'function'; })) {
    async function drag(dx, dy) { var x0 = 220, y0 = 470; await pa.mouse.move(x0, y0); await pa.mouse.down(); for (var q = 1; q <= 8; q++) { await pa.mouse.move(x0 + dx * q / 8, y0 + dy * q / 8); await pa.waitForTimeout(30); } await pa.mouse.up(); await pa.waitForTimeout(900); }
    function frame() { return pa.evaluate(function () { var d = document.getElementById('salon-sheet'), sp = APP.scene.spotRect('salon'), oc = (APP.scene.targets().filter(function (t) { return t.kind === 'oct'; })[0] || {}).rect, pn = APP.scene.pan(); return { open: d.open, top: Math.round(d.getBoundingClientRect().top), spotB: sp && sp.client ? Math.round(sp.client.y + sp.client.h) : null, octB: oc && isFinite(oc.b) ? Math.round(oc.b) : null, pan: [Math.round(pn.x), Math.round(pn.y)] }; }); }
    await park(pa, 'salon');
    await drag(0, 260);
    var pn0 = await frame(), pp = await spotOf(pa);
    if (pp) await pa.mouse.click(pp.x, pp.y);
    await pa.waitForSelector('#salon-sheet[open]', { timeout: 5000 }).catch(function () {});
    await pa.waitForFunction(function () { var p = APP.scene.pan(); return !p.mode && !p.x && !p.y; }, null, { timeout: 5000 }).catch(function () {});
    var pn1 = await frame();
    await pa.keyboard.press('Escape'); await pa.waitForSelector('#salon-sheet[open]', { state: 'hidden' });
    console.log('   pan:', JSON.stringify({ dragged: pn0, opened: pn1 }));
    ok(pn0.pan[1] > 20 && pn1.open && pn1.pan.join() === '0,0' && pn1.spotB < pn1.top && pn1.octB < pn1.top, '아래로 밀어 둔 화면에서 거울을 누르면 기본 구도로 돌아와 거울 · 거울 옆 문어가 시트 위에 보인다 ' + JSON.stringify({ dragged: pn0.pan, octBefore: pn0.octB, opened: pn1 }));
    await drag(-40, 0);
    var pn2 = await frame();
    await openSheet(pa); await pa.waitForTimeout(600);
    var pn3 = await frame();
    await pa.keyboard.press('Escape'); await pa.waitForSelector('#salon-sheet[open]', { state: 'hidden' });
    ok(pn2.pan[0] !== 0 && pn3.pan.join() === pn2.pan.join() && pn3.spotB < pn3.top, '조금 민 화면 (거울이 시트 위에 그대로 보임)은 되돌리지 않는다 ' + JSON.stringify({ before: pn2.pan, after: pn3.pan }));
    await pa.evaluate(function () { APP.scene.recenter(); }); await pa.waitForTimeout(600);
  }
  /* 3f. 11-15 가구 모드는 다락에서만: 거울이 있는 위층에서 망치를 누르면 모드가 열리지 않고 (흔들림만) 거울 단추 · 시트는 그대로 */
  /* 12-01 (UI 피로 P0-1, 갈래 U): 망치는 다락에서만 보인다 (html[data-zone] — 다락 밖에선 흔들리기만 하던 죽은 단추를 숨김). 위층에선 안 보여야 하고, 보일 때 (2D 등) 만 예전 흔들림 검사 */
  var furnVis = await pa.evaluate(function () { var b = document.getElementById('btn-furn'); if (!b || b.hidden) return false; var cs = getComputedStyle(b); return cs.display !== 'none' && cs.visibility !== 'hidden' && b.getClientRects().length > 0; });
  if (await pa.evaluate(function () { return document.documentElement.dataset.zone || ''; })) ok(!furnVis, '12-01 P0-1: 위층에선 망치 단추가 안 보인다 (가구 모드는 다락 일 · data-zone ' + await pa.evaluate(function () { return document.documentElement.dataset.zone; }) + ')');
  if (furnVis) {
    await pa.click('#btn-furn'); await pa.waitForTimeout(400);
    var fm = await pa.evaluate(function () { var b = document.getElementById('btn-salon'), r = APP.openSalon(), o = { room: APP.room, on: document.documentElement.classList.contains('furn-on'), hidden: b.hidden, opened: r, sheet: document.getElementById('salon-sheet').open }; if (o.sheet) document.getElementById('salon-sheet').close(); return o; });
    ok(fm.room === 'loft' && !fm.on && !fm.hidden && fm.opened && fm.sheet, '위층에서 망치를 눌러도 가구 모드는 열리지 않는다 (다락 일) · 거울 단추 · 시트는 그대로 ' + JSON.stringify(fm));
    await pa.waitForTimeout(300);
  }

  /* 4. 첫 물음 (11-09, 보통 속도): 답은 바로 저장 · 시트 닫힘 · 장면은 첨벙까지 옛 색 · 행은 박자에 맞춰 · 연출 중 단추 숨김 */
  await pa.waitForFunction(function () { return !document.getElementById('toast').classList.contains('show'); }, null, { timeout: 6000 }).catch(function () {});   /* 떠 있는 보통 알림(가구 배치 안내)은 새 줄 알림을 밀어내지 않는다 → 걷힌 뒤에 묻는다 */
  await openSheet(pa); await pa.click('#salon-bottles .bottle[data-hex="' + BLUE + '"]');
  var u0 = await st(pa);   /* 묻기 전의 살림 · 옷 색 */
  await pa.click('#salon-ask');
  var a0 = await st(pa), t0 = Date.now(), seq = [], firstAt = {}, flipAt = 0, tubSeen = false, bubbleSeen = '', hiddenAll = true, notices = [];
  for (var k = 0; k < 400; k++) {
    var s = await st(pa), el = Date.now() - t0, id = a0.asks[0] && a0.asks[0].id;
    rowsOf(s, id).forEach(function (r) { if (!(r.n in firstAt)) firstAt[r.n] = el; });
    if (!flipAt && s.sceneColor === BLUE) flipAt = el;
    if (s.tub) tubSeen = true;
    if (s.bubble && !bubbleSeen) bubbleSeen = s.bubble;
    if (s.row && s.toast && notices.indexOf(s.toast) < 0) notices.push(s.toast);
    if (s.stage && (!s.btn.hidden || s.door !== 'hidden' || s.stair !== 'hidden')) hiddenAll = false;
    if (!s.stage) break;
    await pa.waitForTimeout(120);
  }
  for (var kn = 0; kn < 10 && !notices.some(function (x) { return x.indexOf('몸 색 · ') === 0; }); kn++) {   /* 행 3 의 알림은 행이 붙고 120 ms 뒤에 뜬다 (연출이 끝난 바로 뒤) */
    await pa.waitForTimeout(100); var sn = await st(pa); if (sn.row && sn.toast && notices.indexOf(sn.toast) < 0) notices.push(sn.toast);
  }
  var a1 = await st(pa), id1 = a0.asks[0] && a0.asks[0].id, r1 = rowsOf(a1, id1);
  console.log('   first ask:', JSON.stringify({ at: firstAt, flip: flipAt, rows: r1.map(function (r) { return r.n + ' ' + r.label + ' ' + r.text + (r.tail ? ' [' + r.tail + ']' : ''); }), bubble: bubbleSeen }));
  ok(a0.asks.length === 1 && a0.saved === 1 && a0.color === BLUE && a0.copy === BLUE && a0.sceneColor === RED && !a0.open && a0.active && !!a0.stage, '[물어보기]: 물음 · 몸 색을 바로 한 번에 저장 · 시트 닫힘 · 장면 문어는 아직 빨강 (연출이 끝날 때까지 옛 색)');
  ok(hiddenAll, '연출 중엔 거울 단추 · 놀이방 문 단추 · 위층 계단 단추가 숨는다');
  ok(firstAt[1] !== undefined && firstAt[2] > firstAt[1] && firstAt[3] > firstAt[2] && flipAt > firstAt[2] && flipAt <= firstAt[3] && tubSeen, '행이 박자에 맞춰 붙는다: 행 1 → (숨 고르기 · 움츠림) → 대답 → (대야 · 첨벙에서 파랑) → 몸 색 ' + JSON.stringify(firstAt) + ' · 첨벙 ' + flipAt + ' ms');
  ok(r1.length === 3 && r1[0].label === '미용실' && r1[0].text === '파란색 어때? 하고 물어봤어.' && !r1[0].voice && r1[1].label === '대답' && r1[1].text === '응, 해 볼래.' && r1[1].voice && r1[1].expr === 'happy' && !r1[1].raw &&
    r1[2].label === '몸 색' && r1[2].text === '뚜루 몸이 파란색이 됐어.' && r1[2].tail === '데모 규칙', "행 셋: '미용실' 파란색 어때? 하고 물어봤어. → '대답' 응, 해 볼래. (문어 목소리 · 웃는 초상) → '몸 색' 뚜루 몸이 파란색이 됐어. + 꼬리 '데모 규칙'");
  var lastC = a1.colors[a1.colors.length - 1];
  ok(a1.color === BLUE && a1.sceneColor === BLUE && lastC.how === 'salon' && lastC.by === 'demo-rules' && lastC.ask === id1 && a1.asks[0].action === 'dye' && a1.asks[0].by === 'demo-rules' && !a1.active && !a1.stage && !a1.btn.hidden && a1.door !== 'hidden' && !a1.tub,
    "끝: 몸 색 파랑 · colors 마지막 { how: 'salon', by: 'demo-rules', ask } · 대야 없음 · 거울 단추 · 놀이방 문 다시");
  ok(bubbleSeen === '응, 해 볼래.', '대답 말풍선 (' + bubbleSeen + ')');
  /* 한 화면 배치 (11-10): 로그는 닫힌 '오늘의 산책' 쪽지 안에 있다 → 행이 붙을 때마다 화면엔 한 줄 알림 (라벨 · 글). 결과 문장과 꼬리 사이는 한 칸 (알림 · 낭독이 '됐어.데모 규칙' 으로 붙지 않게) */
  var one4 = await pa.evaluate(function () { return document.documentElement.getAttribute('data-layout') === 'one'; });
  console.log('   notices:', JSON.stringify(notices));
  if (one4) ok(notices.some(function (x) { return x.indexOf('미용실 · 파란색 어때?') === 0; }) && notices.some(function (x) { return x.indexOf('몸 색 · 뚜루 몸이') === 0; }), '한 화면 배치: 행이 붙을 때마다 한 줄 알림 (미용실 · … / 몸 색 · …) ' + JSON.stringify(notices));
  ok(r1[2].full === '뚜루 몸이 파란색이 됐어. 데모 규칙', "결과 문장과 고른 이 꼬리 사이는 한 칸 ('" + r1[2].full + "')");
  var lab4 = await pa.evaluate(function () {   /* 라벨 '미용실' (세 글자) 이 좁은 라벨 칸에서 '미용 / 실' 로 꺾이지 않는다 (픽셀 · 시스템 글꼴) — 쪽지를 열고 잰다 */
    var d = document.getElementById('log-sheet'), was = d && d.open, out = {};
    if (d && !was && document.documentElement.getAttribute('data-layout') === 'one') d.showModal();
    ['pixel', 'system'].forEach(function (f) { document.documentElement.setAttribute('data-font', f); out[f] = [].map.call(document.querySelectorAll('#log .lrow[data-salon] .ltool'), function (t) { var c = getComputedStyle(t), lh = parseFloat(c.lineHeight) || parseFloat(c.fontSize) * 1.4; return t.textContent + ':' + (t.getBoundingClientRect().height <= lh * 1.5 ? 1 : 2); }).join(','); });
    document.documentElement.setAttribute('data-font', 'pixel'); if (d && !was && d.open) d.close();
    return out;
  });
  ok(lab4.pixel === '미용실:1,대답:1,몸 색:1' && lab4.system === '미용실:1,대답:1,몸 색:1', '미용실 행의 라벨은 한 줄 (픽셀 · 시스템) ' + JSON.stringify(lab4));
  ok(a1.user === u0.user && a0.user === u0.user && a1.clothes === u0.clothes, '미용실은 살림(조개 · 씨앗 · 염료)과 내 캐릭터 옷 색을 건드리지 않는다 (묻기 전 = 묻자마자 = 연출 뒤) ' + a1.user);

  /* 5. 같은 날 다시 톡 → 토스트만 (시트 없음) */
  await clickSpot(pa, '#btn-salon'); await pa.waitForTimeout(400);
  var a2 = await st(pa);
  ok(!a2.open && a2.toast === '내일 또 물어볼 수 있어.' && a2.asks.length === 1, "오늘 이미 물었으면 거울 톡 = 토스트 '내일 또 물어볼 수 있어.' (시트 없음 · 기록 그대로)");

  /* 6. 11-10: 답 = 데모 규칙 시드 ('그대로') · 연출 중 새로고침 → 행 셋이 한 번씩 · 연출 없음 · 색 그대로 */
  await setDay(pa, D2);
  var want2 = await pa.evaluate(function (d) { return SALON.demoAnswer({ dateKey: d, name: '뚜루', born: APP.state.octopus.born, asksBefore: 1 }); }, D2);
  await openSheet(pa); await pa.click('#salon-bottles .bottle[data-hex="' + GREEN + '"]'); await pa.click('#salon-ask');
  await pa.waitForFunction(function () { return APP.salonStage && APP.salonStage.n >= 1; }, null, { timeout: 5000 });
  var mid = await st(pa);
  await pa.reload(); await pa.waitForSelector('#btn-go:not(.away)', { timeout: 20000 }); await pa.waitForTimeout(900); await up(pa);
  var a3 = await st(pa), ask2 = a3.asks[1] || {}, r2 = rowsOf(a3, ask2.id);
  console.log('   11-10:', JSON.stringify({ want: want2, ask: ask2, rows: r2.map(function (r) { return r.n + ' ' + r.text + (r.tail ? ' [' + r.tail + ']' : ''); }), midRows: rowsOf(mid, ask2.id).length }));
  ok(want2.action === 'keep' && ask2.action === want2.action && ask2.line === want2.line && ask2.by === 'demo-rules' && ask2.date === D2, "11-10 답 = SALON.demoAnswer({ dateKey, name, born, asksBefore: 1 }) ('" + want2.action + "' · " + want2.line + ')');
  ok(rowsOf(mid, ask2.id).length < 3 && r2.length === 3 && r2.map(function (r) { return r.n; }).join() === '1,2,3' && r2[0].text === '초록색 어때? 하고 물어봤어.' && r2[1].text === want2.line && r2[2].text === '색은 그대로야.' && r2[2].tail === '데모 규칙',
    "연출 중 새로고침 → 행 셋이 한 번씩 (초록색 어때? · " + want2.line + " · 색은 그대로야. + '데모 규칙')");
  ok(!a3.stage && !a3.active && !a3.tub && a3.color === BLUE && a3.sceneColor === BLUE && !a3.rows.some(function (r) { return r.id === id1; }), '새로고침은 연출을 다시 하지 않는다 · 몸 색 그대로 (파랑) · 지난 날 행은 오늘 칸에 없다');

  /* 7. 그 병은 11-10 … 11-16 쉬고 11-17 에 열린다 (시트: aria-disabled · 이름 줄 · [물어보기] 꺼짐) */
  await setDay(pa, D3);
  await openSheet(pa);
  var g0 = await sheet(pa), gb = g0.bs.filter(function (b) { return b.hex === GREEN; })[0] || {};
  await pa.click('#salon-bottles .bottle[data-hex="' + GREEN + '"]', { force: true }); await pa.waitForTimeout(200);
  var g1 = await sheet(pa);
  var rest = await pa.evaluate(function (G) { var out = {}; ['2026-11-10', '2026-11-13', '2026-11-16', '2026-11-17'].forEach(function (d) { out[d] = SALON.bottles(APP.state, d).filter(function (b) { return b.hex === G; })[0].resting; }); return out; }, GREEN);
  ok(gb.dis === 'true' && gb.label === '초록, 며칠 뒤에 물어볼 수 있어' && g1.name === '이 색은 며칠 뒤에 물어볼 수 있어.' && g1.ask === 'true' && g1.offer === null, "'그대로' 한 초록 병: aria-disabled · '초록, 며칠 뒤에 물어볼 수 있어' · 이름 줄 '이 색은 며칠 뒤에 물어볼 수 있어.' (남은 날 수는 숨김)");
  ok(rest['2026-11-10'] && rest['2026-11-13'] && rest['2026-11-16'] && !rest['2026-11-17'], '쉼: 11-10 … 11-16 쉬고 11-17 에 열림 ' + JSON.stringify(rest));

  /* 8. 11-11 모션 줄이기: [물어보기] → 행 3 까지 4.5 s 안 · 걷기 · 폴짝 · 물보라 없음 */
  await pa.keyboard.press('Escape'); await pa.waitForSelector('#salon-sheet[open]', { state: 'hidden' });
  await pa.click('#btn-settings'); await pa.waitForSelector('#settings-sheet[open]'); await pa.evaluate(function () { [].forEach.call(document.querySelectorAll('#set-body details.set-sec'), function (d) { d.open = true; }); }); await pa.selectOption('#set-motion', 'reduce'); await pa.click('#set-close'); await pa.waitForSelector('#settings-sheet[open]', { state: 'hidden' });
  await park(pa, 'window');   /* 거울에서 떨어진 곳에서 묻는다 (모션 줄이기면 걷지 않고 그 자리로) */
  await openSheet(pa); await pa.click('#salon-bottles .bottle[data-hex="' + PINK + '"]');
  await pa.evaluate(function () {
    var Y = window.__ys = { walk: false, hop: 0, splash: false, t0: 0, t3: 0, id: null };
    document.getElementById('salon-ask').addEventListener('click', function () { if (!Y.t0) Y.t0 = performance.now(); }, true);
    Y.iv = setInterval(function () {
      if (!Y.t0) return;
      var s = APP.salonStage; if (s && !Y.id) Y.id = s.id;
      if (APP.oct.state === 'walk') Y.walk = true;
      var m = APP.scene.motion(); Y.hop = Math.max(Y.hop, Math.abs(m.hop || 0)); if (m.salon && m.salon.splash) Y.splash = true;
      if (Y.id && !Y.t3 && document.querySelector('#log .lrow[data-salon="' + Y.id + '"][data-n="3"]')) Y.t3 = performance.now();
    }, 25);
    /* 행 3 이 붙는 순간은 지켜보기로도 잰다 (붙는 그 일(task) 안에서 불린다): 연출이 끝난 바로 뒤 25 ms 틱이 돌기 전에 아래에서 값을 읽어 가면 t3 가 0 으로 남던 경합 (검증 11-10, 바쁜 기계) */
    var have = [].map.call(document.querySelectorAll('#log .lrow[data-salon][data-n="3"]'), function (r) { return r.getAttribute('data-salon'); });
    Y.mo = new MutationObserver(function () { if (!Y.t0 || Y.t3) return; var r = [].filter.call(document.querySelectorAll('#log .lrow[data-salon][data-n="3"]'), function (x) { return have.indexOf(x.getAttribute('data-salon')) < 0; })[0]; if (r) Y.t3 = performance.now(); });
    Y.mo.observe(document.getElementById('log'), { childList: true, subtree: true });
  });
  await pa.click('#salon-ask');
  var rEnd = await waitStageEnd(pa, 20000);
  var ys = await pa.evaluate(function () { var Y = window.__ys; clearInterval(Y.iv); Y.mo.disconnect(); return { walk: Y.walk, hop: Y.hop, splash: Y.splash, t0: Y.t0, t3: Y.t3, id: Y.id }; }), a4 = await st(pa), ask3 = a4.asks[2] || {};
  console.log('   reduced:', JSON.stringify({ ms: Math.round(ys.t3 - ys.t0), walk: ys.walk, hop: ys.hop, splash: ys.splash, ask: ask3.action + ' ' + ask3.line }));
  ok(rEnd && ys.t3 > 0 && ys.t3 - ys.t0 <= 4500, '모션 줄이기: [물어보기] → 행 3 까지 ' + Math.round(ys.t3 - ys.t0) + ' ms (4.5 s 안)');
  ok(!ys.walk && ys.hop === 0 && !ys.splash, '모션 줄이기: 걷기 · 폴짝 · 물보라 없음 (리듬만 남는다)');
  ok(ask3.action === 'dye' && a4.color === PINK && a4.sceneColor === PINK, "11-11 '바꾸기' → 분홍 (장면도)");
  var gives = await pa.evaluate(function () { var S = APP.state; return { lantern: S.room.lantern, days: S.octopus.days.length, souvenirs: S.room.souvenirs.length, invites: S.octopus.invites, trips: S.trips.length, affinity: Object.keys(S.octopus.affinity).length, notes: S.curiosityNotes.length }; });
  ok(gives.lantern === 2 && gives.days === 2 && gives.souvenirs === 0 && gives.invites === 2 && gives.trips === 0 && gives.affinity === 0 && gives.notes === 0, '미용실은 아무것도 주지 않는다: 물음 셋 뒤에도 등불 · 함께한 날 · 기념품 · 초대 수 · 취향 · 메모 그대로 ' + JSON.stringify(gives));
  await pa.click('#btn-settings'); await pa.waitForSelector('#settings-sheet[open]'); await pa.evaluate(function () { [].forEach.call(document.querySelectorAll('#set-body details.set-sec'), function (d) { d.open = true; }); }); await pa.selectOption('#set-motion', 'auto'); await pa.click('#set-close'); await pa.waitForSelector('#settings-sheet[open]', { state: 'hidden' });

  /* 9. 11-12: 연출 중 주 버튼 → 남은 연출을 한 번에 (새 색 · 대야 없음 · 행 셋) · 초대는 평소대로 → 돌아와 자는 문어는 거울 톡에 '쿨쿨…' 만 */
  await setDay(pa, D4);
  var want4 = await pa.evaluate(function (d) { return SALON.demoAnswer({ dateKey: d, name: '뚜루', born: APP.state.octopus.born, asksBefore: 3 }); }, D4);
  await openSheet(pa); await pa.click('#salon-bottles .bottle[data-hex="' + ORANGE + '"]'); await pa.click('#salon-ask');
  await pa.waitForFunction(function () { return APP.salonStage && APP.salonStage.n >= 2; }, null, { timeout: 8000 }).catch(function () {});
  /* 연출 중 문어 톡 · 쓰다듬기: 아무 일도 없다 (톡 한 줄 · 하트 · 쓰다듬 상태 없음 — 문어가 고른 대답을 덮지 않는다) */
  var q9 = await pa.evaluate(function () { var b = document.getElementById('oct-bubble'), o = (APP.scene.targets ? APP.scene.targets() : []).filter(function (t) { return t.kind === 'oct'; })[0]; return { on: !!APP.salonStage, bubble: b && !b.hidden ? b.textContent : '', x: o ? o.x : null, y: o ? o.y : null }; });
  if (q9.on && q9.x != null) { await pa.mouse.move(q9.x, q9.y); await pa.mouse.down(); await pa.waitForTimeout(450); await pa.mouse.up(); }
  var q9b = await pa.evaluate(function () { APP.tapOct(); var b = document.getElementById('oct-bubble'); return { on: !!APP.salonStage, bubble: b && !b.hidden ? b.textContent : '', state: APP.oct.state, line: APP.tapLine ? (APP.tapLine() || {}).text || '' : '' }; });
  if (q9.on && q9b.on) ok(q9b.state !== 'pet' && (q9b.bubble === q9.bubble || q9b.bubble === '') && (!q9b.line || q9b.bubble !== q9b.line), '연출 중 문어를 누르고 있거나 톡 해도 쓰다듬기 · 톡 한 줄이 없다 ' + JSON.stringify({ state: q9b.state, bubble: q9b.bubble }));
  await pa.click('#btn-go');
  var a5 = await st(pa), ask4 = a5.asks[3] || {}, r4 = rowsOf(a5, ask4.id), col4 = want4.action === 'dye' ? ORANGE : PINK;
  ok(!a5.stage && !a5.active && !a5.tub && r4.length === (want4.line ? 3 : 2) && r4[r4.length - 1].n === 3 && a5.color === col4 && a5.sceneColor === col4,
    '연출 중 주 버튼 → 끝 상태로 감김 (행 ' + r4.map(function (r) { return r.n; }).join() + ' · 몸 색 ' + a5.sceneColor + ' · 대야 없음)');
  var went = await pa.waitForSelector('#btn-go.away', { timeout: 5000 }).then(function () { return true; }, function () { return false; });
  ok(went, '…그리고 초대는 평소대로 (다녀오는 중…)');
  await skipAway(pa); await waitIdle(pa);
  await pa.waitForFunction(function () { return APP.oct.state === 'sleep'; }, null, { timeout: 15000 }).catch(function () {});
  await pa.evaluate(function () { if (APP.oct.state !== 'sleep') APP.octState('sleep'); });   /* 빈 차례였으면 (자지 않는다) 잠든 문어로 */
  await pa.waitForTimeout(400);
  /* 11-11: 자는 문어는 위층에 따라 올라오지 않는다. 위층 거울 단추는 보이고, 누르면 한 줄만 (깨우지 않음 · 시트 없음 · 기록 0) */
  await pa.evaluate(function () { return APP.goRoom('loft'); });
  await pa.waitForFunction(function () { return APP.room === 'loft' && !document.getElementById('btn-salon').hidden; }, null, { timeout: 15000 }).catch(function () {});
  await pa.waitForFunction(function () { return !document.getElementById('toast').classList.contains('show'); }, null, { timeout: 8000 }).catch(function () {});
  var z0 = await st(pa), zUp = await pa.evaluate(function () { return APP.scene.octUp(); });
  await clickSpot(pa, '#btn-salon'); await pa.waitForTimeout(300);
  var z1 = await st(pa);
  ok(z0.oct === 'sleep' && !zUp && !z0.btn.hidden && !z1.open && z1.toast === '지금은 아래층에서 자고 있어.' && z1.oct === 'sleep' && z1.asks.length === z0.asks.length, "자는 문어: 위층에 따라 올라오지 않는다 · 거울 단추는 보이고, 누르면 '지금은 아래층에서 자고 있어.' 한 줄만 (깨우지 않음 · 시트 없음 · 기록 그대로)");
  await pa.evaluate(function () { return APP.goRoom('attic'); }); await pa.waitForFunction(function () { return APP.room === null; }, null, { timeout: 10000 }).catch(function () {});

  /* 10. 앨범 '일기': 물음만 있는 지난 날 (11-10) · 날 머리 '· 1건' · 행 셋 */
  await openAlbum(pa); await pa.click('.fchip[data-f="diary"]'); await pa.waitForTimeout(300);
  if (await pa.$('#album-diary details[data-day="' + D2 + '"]:not([open])')) await pa.click('#album-diary details[data-day="' + D2 + '"] > summary');
  await pa.waitForTimeout(300);
  var dy = await pa.evaluate(function (d) {
    var det = document.querySelector('#album-diary details[data-day="' + d + '"]'); if (!det) return null;
    var rows = [].map.call(det.querySelectorAll('.lrow[data-salon]'), function (r) { return r.getAttribute('data-n') + ' ' + (r.querySelector('.ltool') || {}).textContent; });
    return { sum: det.querySelector('summary').textContent, rows: rows, trips: det.querySelectorAll('.lrow:not([data-salon])').length };
  }, D2);
  console.log('   diary 11-10:', JSON.stringify(dy));
  ok(dy && /· 1건$/.test(dy.sum) && dy.rows.join('|') === '1 미용실|2 대답|3 몸 색' && dy.trips === 0, "앨범 '일기': 물음만 있는 지난 날도 나오고 (· 1건) 행 셋 (미용실 · 대답 · 몸 색)");
  await closeAlbum(pa);
  await A.ctx.close();

  /* 10b. 다른 탭 (docs/SALON.md §7.5): 탭 B 가 병을 고른 채 시트를 열어 둔 사이 탭 A 가 먼저 묻는다 → B 의 [물어보기] 는 저장소를 다시 읽고 묻지 않는다 (시트 닫힘 · 토스트 · 물음은 A 것 하나 · B 장면도 그 색).
          그 뒤 낡은 기록(물음 없음)이 저장소에 덮여 써지면 A 는 60 s 안의 제 물음 · 색 줄을 다시 얹어 저장한다 (SALON.merge 의 mine) */
  var W = await open({}), wa = W.page;
  async function tabOf(ctx, deaf) {   /* deaf = 이 탭은 window.__deaf 를 끌 때까지 storage 이벤트를 못 받는다 (먼저 붙은 잡는 단계 듣개가 막는다 — 이벤트가 늦거나 빠진 탭 흉내) */
    var pg = await ctx.newPage(); watchErrors(pg, bag);
    if (deaf) await pg.addInitScript({ content: "window.__deaf = true; window.addEventListener('storage', function (e) { if (window.__deaf) e.stopImmediatePropagation(); }, true);" });
    if (useStubs) { await pg.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') }); if (haveReal) await pg.route(/\/js\/(world|brain)\.js$/, function (route) { return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed by tools/smoke.js */' }); }); }
    await pg.addInitScript({ content: "window.__ppolAwakeMs = 0; window.__ppolTest = { today: sessionStorage.getItem('__y_day') || '" + D1 + "' };" });
    await routeWiki(pg, 'ok'); await routeRepo(pg, O);
    return pg;
  }
  await wa.goto(O + '/index.html?dev=0'); await wa.waitForSelector('#btn-go:not(.away)', { timeout: 20000 });
  await wa.waitForFunction(function (d) { return APP.state.user && APP.state.user.giftDay === d && !document.getElementById('toast').classList.contains('show'); }, D1, { timeout: 10000 }).catch(function () {});   /* 그날 선물 알림(살림, 열고 2.5 s 뒤)이 지나간 뒤에 — 둘째 탭은 이미 받은 날이라 알림이 없다 */
  await up(wa);
  /* 탭 B 는 storage 이벤트를 못 받는 채로 묻는다 (검증 11-10 E7 — 이벤트가 늦거나 빠진 탭): A 가 물은 뒤에도 B 의 기록엔 물음이 없다 → B 의 [물어보기] 는 그 순간 저장소를 다시 읽어야만 거절할 수 있다 (salonAsk 의 syncFromStore).
     예전 검사는 B 가 이벤트를 이미 받은 뒤에 눌러서, 다시 읽기를 빼도 통과했다. 거절을 본 뒤엔 다시 듣게 한다 (아래 낡은 기록 · 옷장 검사는 이벤트로 간다) */
  var wb = await tabOf(W.ctx, true);
  await wb.goto(O + '/index.html?dev=0'); await wb.waitForSelector('#btn-go:not(.away)', { timeout: 20000 }); await wb.waitForTimeout(500); await up(wb);
  await openSheet(wb); await wb.evaluate(function (h) { APP.salonPick(h); }, BLUE);
  await openSheet(wa); await wa.evaluate(function (h) { APP.salonPick(h); APP.salonAsk(); APP.salonFinish(); }, GREEN);
  await wb.waitForTimeout(600);
  var tb0 = await wb.evaluate(function () { return { asks: APP.state.salon.asks.length, saved: ((JSON.parse(localStorage.getItem('ppolppol_v2') || '{}').salon || {}).asks || []).length, open: document.getElementById('salon-sheet').open, pick: document.getElementById('salon-ask').getAttribute('aria-disabled') }; });
  await wb.evaluate(function () { document.getElementById('salon-ask').click(); });
  await wb.waitForTimeout(600);
  var tb = await st(wb), ta = await st(wa);
  await wb.evaluate(function () { window.__deaf = false; });
  ok(tb0.asks === 0 && tb0.saved === 1 && tb0.open && tb0.pick === 'false' && tb.asks.length === 1 && tb.asks[0].id === (ta.asks[0] || {}).id && !tb.open && !tb.stage && tb.saved === 1,
    'storage 이벤트를 못 받은 탭 (제 기록엔 아직 물음 0 · 저장소엔 1) 도 [물어보기] 순간 저장소를 다시 읽는다: 제 물음을 만들지 않는다 ' + JSON.stringify({ before: tb0, after: { asks: tb.asks.length, stage: !!tb.stage, open: tb.open, saved: tb.saved } }));
  ok(ta.asks.length === 1 && ta.asks[0].offer === GREEN && ta.asks[0].action === 'dye' && tb.asks.length === 1 && tb.asks[0].id === ta.asks[0].id && !tb.open && !tb.stage && tb.toast === '내일 또 물어볼 수 있어.' && tb.color === GREEN && tb.sceneColor === GREEN,
    "다른 탭이 오늘 먼저 물었으면 이 탭의 [물어보기] 는 묻지 않는다 (시트 닫힘 · '내일 또 물어볼 수 있어.' · 물음 하나 · 몸 색은 그 탭의 답) " + JSON.stringify({ b: { asks: tb.asks.length, toast: tb.toast, color: tb.sceneColor, open: tb.open } }));
  await wb.evaluate(function (RED) {   /* 낡은 탭의 저장 흉내: 물음 · 미용실 색 줄이 없는 기록을 더 새 것처럼 덮어쓴다 */
    var o = JSON.parse(localStorage.getItem('ppolppol_v2'));
    o.salon.asks = []; o.octopus.colors = o.octopus.colors.filter(function (c) { return c.how !== 'salon'; }); o.octopus.color = RED; o.settings.octColor = RED; o.settings.lastSeen = Date.now() + 50;
    localStorage.setItem('ppolppol_v2', JSON.stringify(o));
  }, RED);
  var kept = await wa.waitForFunction(function () { var sv = JSON.parse(localStorage.getItem('ppolppol_v2') || '{}'); return ((sv.salon || {}).asks || []).length === 1 && sv.octopus.color !== '#e8463c'; }, null, { timeout: 5000 }).then(function () { return true; }, function () { return false; });
  var ta2 = await st(wa);
  ok(kept && ta2.asks.length === 1 && ta2.asks[0].offer === GREEN && ta2.color === GREEN && ta2.sceneColor === GREEN && ta2.saved === 1 && ta2.colors[ta2.colors.length - 1].how === 'salon' && ta2.colors[ta2.colors.length - 1].ask === ta2.asks[0].id,
    '낡은 기록이 덮어써도 방금 한 물음 · 그 색 줄은 다시 얹혀 저장된다 (하루 한 번 · 색의 출처 하나) ' + JSON.stringify({ asks: ta2.asks.length, color: ta2.color, saved: ta2.saved }));
  /* 10c. 다른 탭의 옷장 (검증 11-10 E3 — 미용실 밖, 합치며 빠졌던 한 줄): 탭 A 가 내 모습 (머리 · 옷) 을 바꿔 저장하면 탭 B 의 3D 캐릭터도 따라간다 (예전엔 기록 · 설정 칩만 새 값이고 장면은 새로고침까지 옛 모습) */
  var lk = await wa.evaluate(function () {
    if (!APP.scene.player || !APP.scene.player()) return null;
    var P = APP.playerParts(), cur = APP.state.settings.player, out = {};
    ['hair', 'outfit'].forEach(function (c) { var o = (P[c] || []).filter(function (x) { return x.id !== cur[c]; })[0]; if (o && APP.setPlayerPart(c, o.id)) out[c] = o.id; });
    return out;
  });
  if (lk) {
    var lkB = await wb.waitForFunction(function (w) { var p = APP.scene.player && APP.scene.player(); return !!p && !!p.look && Object.keys(w).every(function (k) { return p.look[k] === w[k]; }); }, lk, { timeout: 6000 }).then(function () { return true; }, function () { return false; });
    var lkS = await wb.evaluate(function () { var p = APP.scene.player(); return { rec: { hair: APP.state.settings.player.hair, outfit: APP.state.settings.player.outfit }, scene: p && p.look ? { hair: p.look.hair, outfit: p.look.outfit } : null }; });
    ok(Object.keys(lk).length === 2 && lkB && lkS.rec.hair === lk.hair && lkS.rec.outfit === lk.outfit, '다른 탭이 내 모습을 바꿔 저장하면 이 탭의 3D 캐릭터도 따라간다 (기록 · 장면 둘 다) ' + JSON.stringify({ want: lk, got: lkS }));
  } else console.log('   (이 장면엔 내 캐릭터가 없다 — 다른 탭 옷장 검사 건너뜀)');
  await W.ctx.close();

  /* 12. 검증 11-10 의 고침 — 새 탭 하나 (11-09 부터, 물음마다 하루씩):
         E2  묻는 순간 떠 있던 혼잣말 (쓰다듬기 '…' — 11-13 전엔 '…좋아') 을 내리고 쓰다듬기를 끝낸다 → 물음과 대답 사이에 대답 아닌 말풍선이 없다 (예전엔 '…좋아' 뒤에 '안 바꿀래.' 가 올 수 있었다)
         W10 연출이 끝나면 다음 돌아다니기를 20–40 s 뒤로 다시 건다 (두 답 모두 — 예전엔 끝나자마자 걸어 나갈 수 있었다)
         E11 시트를 열어 둔 채 날이 바뀌어 쉼이 풀린 병을 누르면 aria-disabled · '며칠 뒤에 …' 라벨이 걷힌다
         E4  행 3 을 붙이다 오류가 나도 연출 표시가 풀린다 (거울 · 문 단추 · 약속) · 장면이 거울 단추 허락을 못 받았으면 (던짐) 다음 맞춤 때 다시 준다
         E10 연출 중인 물음이 다른 탭의 이른 물음에 밀리면 (dropped) 남은 연출을 그 자리에서 접는다 (몸 색 · 행은 그쪽 답)
         E9  방향키를 누른 채 창을 열면 그 키를 놓는다 (내 캐릭터가 열린 시트 뒤에서 계속 걷지 않는다)
         (11-12 합침: 거울은 위층에 있다 → 열고 나서 위층에 오른다 (up · 문어가 따라 올라온다). park 의 'center' · 'window' 는 위층에서도 거울 코너 기준의 그 자리로 뛴다 — 블록 3 · 8 과 같다) */
  var Zc = await open({}), pz = Zc.page;
  await pz.goto(O + '/index.html?dev=0');
  await pz.waitForSelector('#btn-go:not(.away)', { timeout: 20000 }); await pz.waitForTimeout(800); await up(pz);
  await pz.waitForFunction(function () { return !document.getElementById('toast').classList.contains('show'); }, null, { timeout: 8000 }).catch(function () {});
  await pz.evaluate(function () {   /* 지켜보기: 말풍선에 뜬 글 (차례대로) · 20–40 s 짜리 예약 (돌아다니기) 이 걸린 때 */
    var Z = window.__yz = { bub: [], to: [] }, b = document.getElementById('oct-bubble'), o = window.setTimeout;
    new MutationObserver(function () { var t = b.hidden ? '' : b.textContent; if (Z.bub[Z.bub.length - 1] !== t) Z.bub.push(t); }).observe(b, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    window.setTimeout = function (f, ms) { if (ms >= 20000 && ms <= 40000) Z.to.push(performance.now()); return o.apply(window, arguments); };
  });
  function askNow(pg, hex) { return pg.evaluate(function (hex) {   /* 한 일(task) 안에서: 시트 → 병 → [물어보기] → 바로 그때의 말풍선 · 문어 상태 */
    var Z = window.__yz, b = document.getElementById('oct-bubble'), before = b.hidden ? '' : b.textContent, st0 = APP.oct.state;
    APP.openSalon(); APP.salonPick(hex); Z.bub = []; var okA = APP.salonAsk();
    return { ok: okA, before: before, after: b.hidden ? '' : b.textContent, state0: st0, state: APP.oct.state, id: APP.salonStage && APP.salonStage.id };
  }, hex); }
  function finishCount(pg) { return pg.evaluate(function () { var Z = window.__yz, n0 = Z.to.length; APP.salonFinish(); return { armed: Z.to.length - n0, bub: Z.bub.filter(Boolean), stage: !!APP.salonStage, active: APP.salonActive }; }); }
  function pickable(pg, n) { return pg.evaluate(function (n) { return SALON.bottles(APP.state, window.__ppolTest.today).filter(function (b) { return b.selectable; }).map(function (b) { return b.hex; })[n || 0]; }, n); }
  /* 12a. 11-09 (첫 물음 = '바꾸기'): 쓰다듬기 혼잣말 '…' 가 떠 있는 채로 묻는다 (쓰다듬기 뒤 2–4 s 에 묻는 때와 같은 화면) */
  await park(pz, 'center');
  await pz.evaluate(function () { APP.say('…', 'idle', 1800); });   /* 쓰다듬기 뒤 혼잣말과 같은 부름 (11-14: 표정 idle — 예전 'pet') */
  var e2a = await askNow(pz, BLUE);
  await pz.waitForFunction(function () { return APP.salonStage && APP.salonStage.n >= 2; }, null, { timeout: 15000 }).catch(function () {});
  var e2b = await finishCount(pz), z1 = await st(pz);
  ok(e2a.ok && e2a.before === '…' && e2a.after === '', "묻는 순간 떠 있던 혼잣말 말풍선 ('" + e2a.before + "') 은 내려간다 (대답 앞에 코드가 쓴 쓰다듬기 말풍선이 남지 않는다)");
  ok(e2b.bub.length >= 1 && e2b.bub.every(function (t) { return t === '응, 해 볼래.'; }), '물음과 대답 사이 · 대답 뒤에 뜬 말풍선은 대답뿐 ' + JSON.stringify(e2b.bub));
  ok(e2b.armed === 1 && !e2b.stage && !e2b.active && z1.color === BLUE && z1.sceneColor === BLUE, "연출이 끝나는 그 자리에서 다음 돌아다니기를 20–40 s 뒤로 다시 건다 ('바꾸기' — 예약 " + e2b.armed + '개)');
  /* 12b. 11-10 ('그대로' — 블록 6 과 같은 시드): 진짜 쓰다듬기 (문어 위에서 손을 움직임) 가 시작된 채로 곧 (0.6 s 뒤) 묻는다 (2 s 뒤의 쓰다듬기 '…' 예약이 살아 있을 때 — 예전엔 그 예약 · 쓰다듬기 상태가 시트가 닫히는 0.25 s 뒤까지 남았다) */
  await setDay(pz, D2);
  await park(pz, 'center'); await pz.waitForTimeout(400);
  await pz.evaluate(function (hex) {   /* 쓰다듬기가 시작된 때부터 0.6 s 뒤에 (페이지 안 타이머 — 바쁜 기계에선 0.6 s 넘게 늦기도 한다: 그래도 2 s 예약보다 먼저) 한 일 안에서 시트 → 병 → [물어보기] */
    window.__e2c = null;
    var iv = setInterval(function () {
      if (APP.oct.state !== 'pet') return;
      clearInterval(iv);
      setTimeout(function () {
        var Z = window.__yz, b = document.getElementById('oct-bubble'), st0 = APP.oct.state;
        APP.openSalon(); APP.salonPick(hex); Z.bub = []; var okA = APP.salonAsk();
        window.__e2c = { ok: okA, state0: st0, state: APP.oct.state, after: b.hidden ? '' : b.textContent, id: APP.salonStage && APP.salonStage.id };
        /* 연출이 스스로 끝나는 때를 본다 (같은 일 안에서 건다 — 바쁜 기계에선 다음 evaluate 가 '그대로' 연출 (약 4 s) 보다 늦게 올 수 있다): 끝나는 그 일 안에서 걸린 20–40 s 예약 수 · 끝난 뒤 걷기 시작했나 */
        Z.endArmed = -1; Z.endAt = 0; Z.walked = false;
        var sg = APP.salonStage; if (sg) sg.done.then(function () { var now = performance.now(); Z.endArmed = Z.to.filter(function (t) { return t >= now - 200; }).length; Z.endAt = now; });
        Z.iv = setInterval(function () { if (Z.endAt && APP.oct.state === 'walk') Z.walked = true; }, 30);
      }, 600);
    }, 4);
  }, GREEN);
  var petOn = false;
  for (var pi = 0; pi < 3 && !petOn; pi++) {
    var oq = await pz.evaluate(function () { var p = APP.scene.octScreenPos && APP.scene.octScreenPos(); if (!p) return null; for (var dy = 0; dy <= 60; dy += 6) for (var dx = -12; dx <= 12; dx += 6) { var k = APP.scene.pickAt(p.x + dx, p.y + 20 + dy); if (k && k.kind === 'oct') return [p.x + dx, p.y + 20 + dy]; } return null; });
    if (!oq) break;
    await pz.mouse.move(oq[0] - 6, oq[1]); await pz.mouse.down(); for (var mi = 1; mi <= 6; mi++) await pz.mouse.move(oq[0] - 6 + mi * 3, oq[1] + (mi % 2)); await pz.mouse.up();
    petOn = await pz.waitForFunction(function () { return APP.oct.state === 'pet' || !!window.__e2c; }, null, { timeout: 1200, polling: 20 }).then(function () { return true; }, function () { return false; });
  }
  must(petOn, '문어 위에서 손을 움직이면 쓰다듬기가 시작된다 (연출 밖 — 아래 검사의 전제)');
  await pz.waitForFunction(function () { return !!window.__e2c; }, null, { timeout: 8000 }).catch(function () {});
  var e2c = (await pz.evaluate(function () { return window.__e2c; })) || {};
  var endK = await waitStageEnd(pz, 30000);
  await pz.waitForTimeout(2500);
  var e2d = await pz.evaluate(function () { var Z = window.__yz; clearInterval(Z.iv); var says = [].map.call(document.querySelectorAll('#log .lrow'), function (r) { return r.dataset.say || ''; }).filter(Boolean); return { bub: Z.bub.filter(Boolean), armed: Z.endArmed, walked: Z.walked, says: says }; }), z2 = await st(pz), askK = z2.asks[1] || {};
  console.log('   pet → ask:', JSON.stringify({ ask: e2c, end: e2d, answer: askK.action + ' ' + askK.line }));
  ok(e2c.ok && e2c.state0 === 'pet' && e2c.state === 'idle', '쓰다듬는 중에 물으면 그 순간 쓰다듬기를 끝낸다 (문어 상태 ' + e2c.state0 + ' → ' + e2c.state + " — 2 s 뒤의 '…' 예약도 지운다)");
  ok(endK && askK.action === 'keep' && e2d.bub.length >= 1 && e2d.bub.every(function (t) { return t === askK.line; }) && e2d.bub.indexOf('…') < 0 && e2d.bub.indexOf('…좋아') < 0, "'그대로' 대답 앞뒤로 쓰다듬기 '…' 가 뜨지 않는다 (말풍선은 대답 '" + askK.line + "' 뿐) " + JSON.stringify(e2d.bub));
  ok(e2d.armed >= 1 && !e2d.walked && z2.color === BLUE && z2.sceneColor === BLUE, "'그대로' 연출이 스스로 끝날 때도 돌아다니기를 다시 건다 · 끝난 뒤 2.5 s 동안 걸어 나가지 않는다 " + JSON.stringify({ armed: e2d.armed, walked: e2d.walked }));
  /* 12c. 초록 병은 11-10 … 11-16 쉰다. 11-16 에 시트를 열어 둔 채 11-17 이 되면: 누른 병이 고를 수 있는 병으로 다시 그려진다 (E11) */
  await setDay(pz, '2026-11-16'); await openSheet(pz);
  var m0 = (await sheet(pz)).bs.filter(function (b) { return b.hex === GREEN; })[0] || {};
  await setDay(pz, '2026-11-17');
  await pz.click('#salon-bottles .bottle[data-hex="' + GREEN + '"]', { force: true }); await pz.waitForTimeout(200);
  var m1s = await sheet(pz), m1 = m1s.bs.filter(function (b) { return b.hex === GREEN; })[0] || {}, m1f = await pz.evaluate(function () { var a = document.activeElement; return a && a.dataset ? a.dataset.hex || a.id : null; });
  ok(m0.dis === 'true' && /며칠 뒤/.test(m0.label) && m1.dis === null && m1.label === '초록' && m1.pressed === 'true' && m1s.name === '초록색' && m1s.ask === 'false' && m1f === GREEN,
    '시트를 열어 둔 채 날이 바뀌어 쉼이 풀린 병: 누르면 aria-disabled · 쉬는 라벨이 걷히고 고른 병이 된다 (포커스는 그 병) ' + JSON.stringify({ before: [m0.dis, m0.label], after: [m1.dis, m1.label, m1.pressed], focus: m1f }));
  /* 12d. 11-17: 행 3 을 붙이는 중에 오류 (UIART.syncLog 가 한 번 던진다) → 연출 표시가 풀리고 단추가 돌아오고 약속이 풀린다 (E4) */
  await pz.click('#salon-ask');
  await pz.waitForFunction(function () { return APP.salonStage && APP.salonStage.n >= 1; }, null, { timeout: 8000 }).catch(function () {});
  var f1 = await pz.evaluate(function () {
    var s = APP.salonStage, id = s && s.id, o = UIART.syncLog, out = { threw: false, err: null, done: false };
    if (!s) return out;
    window.__f1 = out; s.done.then(function () { out.done = true; });
    UIART.syncLog = function () { if (!out.threw && document.querySelector('#log .lrow[data-salon="' + id + '"][data-n="3"]')) { out.threw = true; UIART.syncLog = o; throw new Error('smoke: syncLog at row 3'); } return o.apply(this, arguments); };
    try { APP.salonFinish(); } catch (e) { out.err = String(e && e.message); }
    UIART.syncLog = o;
    return out;
  });
  await pz.waitForTimeout(300);
  var f1s = await st(pz), f1d = await pz.evaluate(function () { return !!(window.__f1 && window.__f1.done); });
  ok(f1.threw && !f1.err && f1d && !f1s.active && !f1s.stage && !f1s.btn.hidden && f1s.door !== 'hidden' && f1s.sceneColor === f1s.color,
    '행 3 을 붙이다 오류가 나도 연출 표시는 풀린다 (거울 단추 · 놀이방 문 · 몸 색 · 약속 — 새로고침 없이) ' + JSON.stringify({ threw: f1.threw, leaked: f1.err, done: f1d, active: f1s.active, btnHidden: f1s.btn.hidden, door: f1s.door }));
  /* 12e. 11-18: 연출 끝에 장면의 setSalonOpen(true) 이 한 번 던진다 → 다음 맞춤 때 다시 준다 (예전엔 준 것으로 적어 놓아 거울 단추가 새로고침까지 숨었다 — E4 의 작은 쪽) */
  await setDay(pz, '2026-11-18');
  var h5 = await pickable(pz, 0), f2 = await askNow(pz, h5);
  var f2r = await pz.evaluate(function () {
    var sc = APP.scene, o = sc.setSalonOpen, out = { threw: false, err: null };
    sc.setSalonOpen = function (v) { if (!out.threw && v === true) { out.threw = true; sc.setSalonOpen = o; throw new Error('smoke: setSalonOpen'); } return o.apply(this, arguments); };
    try { APP.salonFinish(); } catch (e) { out.err = String(e && e.message); }
    sc.setSalonOpen = o;
    out.hiddenAfter = document.getElementById('btn-salon').hidden; out.active = APP.salonActive;
    APP.setSalonActive(false);   /* 다음 맞춤 (산책이 끝날 때 · 방을 옮길 때와 같은 길) */
    out.hiddenNext = document.getElementById('btn-salon').hidden;
    return out;
  });
  await pz.waitForTimeout(300);
  var f2s = await st(pz);
  ok(f2.ok && f2r.threw && !f2r.err && !f2r.active && !f2s.btn.hidden && !f2s.stage, '장면이 거울 단추 허락을 못 받았어도 (던짐) 연출은 끝나고 다음 맞춤 때 단추가 돌아온다 ' + JSON.stringify(f2r));
  /* 12f. 11-19: 이 탭이 묻고 연출하는 중에 다른 탭의 더 이른 물음이 온다 (두 탭이 서로 보기 전에 물었다) → 이 물음은 밀리고 (dropped) 남은 연출은 그 자리에서 접힌다 (E10) */
  await setDay(pz, '2026-11-19');
  var hMine = await pickable(pz, 0), hWin = await pickable(pz, 1);
  await pz.evaluate(function () { window.__raw0 = localStorage.getItem('ppolppol_v2'); });   /* 이 탭이 묻기 전의 기록 (그쪽 탭이 본 것) */
  var t0c = (await st(pz)).sceneColor, f3 = await askNow(pz, hMine);
  await pz.waitForFunction(function () { return APP.salonStage && APP.salonStage.n >= 1; }, null, { timeout: 8000 }).catch(function () {});
  var win = await pz.evaluate(function (a) {   /* 그쪽 탭의 기록: 묻기 전의 기록 + 이 탭 물음보다 1 ms 이른 물음 ('바꾸기'). 날짜 훅으로 며칠을 몇 초에 지나므로 at 은 앞 물음들보다 뒤 · 이 물음보다 앞이어야 한다 */
    var R = JSON.parse(window.__raw0), mine = APP.state.salon.asks.filter(function (x) { return x.id === a.id; })[0];
    var w = mine ? SALON.makeAsk(R, { at: mine.at - 1, today: a.day, offer: a.hex, answer: SALON.humanAnswer('dye') }) : null;
    if (!w) return null; SALON.commit(R, w); R.settings.lastSeen = Date.now() + 50; window.__win = JSON.stringify(R); return { id: w.id, color: R.octopus.color };
  }, { day: '2026-11-19', hex: hWin, id: f3.id });
  var f3m = await st(pz);
  var f3r = await pz.evaluate(function () { window.dispatchEvent(new StorageEvent('storage', { key: 'ppolppol_v2', newValue: window.__win })); return { stage: !!APP.salonStage, active: APP.salonActive, scene: String(APP.scene.color()).toLowerCase(), color: APP.state.octopus.color }; });
  await pz.waitForTimeout(300);
  var f3s = await st(pz), mineA = f3s.asks.filter(function (a) { return a.id === f3.id; })[0] || {};
  ok(!!win && f3.ok && !!f3m.stage && f3m.sceneColor === t0c && !f3r.stage && !f3r.active && f3r.color === win.color && f3r.scene === win.color && mineA.status === 'dropped' && !f3s.tub && rowsOf(f3s, f3.id).length === 0 && rowsOf(f3s, win.id).length >= 2,
    '연출 중인 물음이 다른 탭의 이른 물음에 밀리면 남은 연출을 바로 접는다 (몸 색 · 행은 그쪽 답 · 대야 없음) ' + JSON.stringify({ mid: !!f3m.stage, stage: f3r.stage, rec: f3r.color, scene: f3r.scene, want: win && win.color, mine: mineA.status, rowsMine: rowsOf(f3s, f3.id).length, rowsWin: win ? rowsOf(f3s, win.id).length : 0 }));
  /* 12g. 방향키를 누른 채 창을 연다 (마우스로 설정 단추) → 눌린 키가 놓인다 (E9) */
  await pz.evaluate(function () { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  await pz.keyboard.down('ArrowRight');
  var k0 = await pz.waitForFunction(function () { return APP.stick.keys.length > 0 && !!APP.stick.input; }, null, { timeout: 3000 }).then(function () { return true; }, function () { return false; });
  await pz.click('#btn-settings'); await pz.waitForSelector('#settings-sheet[open]', { timeout: 5000 }); await pz.waitForTimeout(200);
  var k1 = await pz.evaluate(function () { return { keys: APP.stick.keys, input: APP.stick.input }; });
  await pz.keyboard.up('ArrowRight');
  await pz.click('#set-close'); await pz.waitForSelector('#settings-sheet[open]', { state: 'hidden' });
  ok(k0 && k1.keys.length === 0 && (!k1.input || (k1.input.x === 0 && k1.input.y === 0)), '방향키를 누른 채 창을 열면 그 키를 놓는다 (내 캐릭터가 열린 창 뒤에서 계속 걷지 않는다) ' + JSON.stringify({ held: k0, afterOpen: k1 }));
  await Zc.ctx.close();

  /* 13. 화면 쪽 지킴 (검증 11-10 W5 · E7 · W1) — 새 탭 하나. 기록에 지난 물음 하나 (11-01 '그대로') 가 있어 '맨 처음은 꼭 바꾸기' 가 끼지 않는다. 물음마다 하루씩 (11-09 · 11-10 · 11-11).
         모델 길은 앱에 아직 없다 → 모델 답은 SALON.makeAsk 에서 끼워 넣는다 (모델 길이 넘길 것 그대로: readReply(원문) + by 'model').
         W5  모델의 말은 화면에 글자 그대로: 행 2 (data-raw="model" · 태그 · 이모지 · & 그대로) · 말풍선 (앞 24 글자 + '…' · data-raw) · 꼬리 '모델' · 그 말풍선이 떠 있는 동안 '데모' 꼬리표 숨김
             '그대로' 의 얼굴: 데모 규칙이면 idle (시무룩 · 반눈 없음), 모델이면 모델이 고른 얼굴 그대로 · 빈칸뿐인 말은 행 2 도 말풍선도 없다
         E7  [물어보기] 한 번 = 저장 한 번 (그 한 번에 물음 · 새 몸 색 · 색 줄이 다 들어 있다) · 연출 중엔 다른 길이 몸색 맞춤을 불러도 장면은 옛 색 · 연출 중 불러오기는 연출을 먼저 접는다
         W1  묻기 전에 내보낸 파일을 다시 불러와도 (같은 문어) 그 물음 · '그대로' 의 쉼 · 바뀐 색이 남는다. 다른 문어의 파일은 그대로 들어온다 */
  var MLINE = '<b>음</b> 파랑은 바다 같아 \u{1F419} 그래도 & 이대로 있을래. 물어봐 줘서 고마워';
  var MBUB = Array.from(new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(MLINE), function (x) { return x.segment; }).slice(0, 24).join('') + '…';
  var recM = REC(2);
  recM.salon.asks.push({ id: 'ask_y13seed', date: '2026-11-01', at: BORN + 5000, from: RED, offer: ORANGE, offerName: '주황색', offerKind: 'preset', offeredBy: 'player', status: 'done', action: 'keep', actionRaw: null,
    by: 'demo-rules', rule: 'seed', line: '안 바꿀래.', expr: 'idle', exprRaw: null, seed: 1, via: null, model: null, raw: null, sent: 0, lateRaw: null });
  recM.salon.asks.push({ id: 'ask_y13drop', date: '2026-11-01', at: BORN + 6000, from: RED, offer: PINK, offerName: '분홍색', offerKind: 'preset', offeredBy: 'player', status: 'dropped', action: 'dye', actionRaw: null,   /* 같은 날 늦게 물어 밀린 물음 (다른 탭) — 색 줄 없음 */
    by: 'demo-rules', rule: 'seed', line: '응, 해 볼래.', expr: 'happy', exprRaw: null, seed: 2, via: null, model: null, raw: null, sent: 0, lateRaw: null });
  var Mc = await open({ rec: recM }), pm = Mc.page;
  await pm.goto(O + '/index.html?dev=0');
  await pm.waitForSelector('#btn-go:not(.away)', { timeout: 20000 }); await pm.waitForTimeout(800); await up(pm);   /* 11-12 합침: 거울은 위층 (블록 12 와 같다) */
  await pm.waitForFunction(function () { return !document.getElementById('toast').classList.contains('show'); }, null, { timeout: 8000 }).catch(function () {});
  await pm.evaluate(function () {   /* 지켜보기: 말풍선이 뜬 그때의 글 · data-raw · '데모' 꼬리표 · 연출의 얼굴 (뜬 그 일 바로 뒤에 불린다) / [물어보기] 한 번에 저장소에 쓴 기록 / makeAsk 에 끼워 넣을 모델 답 */
    var M = window.__ym = { bub: [], writes: [], inject: null, spy: false }, b = document.getElementById('oct-bubble'), tag = document.getElementById('brain-tag');
    new MutationObserver(function () {
      var t = b.hidden ? '' : b.textContent, last = M.bub[M.bub.length - 1];
      if (!t || (last && last.text === t)) return;
      var r = b.querySelector('[data-raw]'), s = APP.salonStage;
      M.bub.push({ text: t, raw: r ? r.getAttribute('data-raw') : null, rawText: r ? r.textContent : null, tagHidden: tag.hidden, face: s ? s.face : null, n: s ? s.n : null });
    }).observe(b, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    var set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (M.spy && this === window.localStorage && k === 'ppolppol_v2') M.writes.push(String(v)); return set.apply(this, arguments); };
    var mk = SALON.makeAsk;
    SALON.makeAsk = function (state, o) { var raw = M.inject; M.inject = null; return raw == null ? mk.call(SALON, state, o) : mk.call(SALON, state, Object.assign({}, o, { answer: Object.assign({}, SALON.readReply(raw), { by: 'model', via: 'sampling', sent: 1 }) })); };
  });
  function askM(pg, hex, raw) { return pg.evaluate(function (a) {   /* 한 일(task) 안에서: 시트 → 병 → [물어보기] (그 사이의 저장을 센다) → 바로 몸색 맞춤을 불러 본다 */
    var M = window.__ym, tag = document.getElementById('brain-tag');
    var before = { color: APP.state.octopus.color, scene: String(APP.scene.color()).toLowerCase(), tagHidden: tag.hidden, asks: APP.state.salon.asks.length };
    APP.openSalon(); APP.salonPick(a.hex); M.bub = []; M.writes = []; M.inject = a.raw; M.spy = true;
    var okA = APP.salonAsk(); M.spy = false; M.inject = null;
    var s = APP.salonStage, id = s && s.id;
    var writes = M.writes.map(function (v) { var o = JSON.parse(v), q = ((o.salon || {}).asks || []).filter(function (x) { return x.id === id; })[0]; return { ask: q ? { status: q.status, action: q.action, by: q.by, line: q.line } : null, color: o.octopus.color, copy: o.settings.octColor, lines: o.octopus.colors.filter(function (c) { return c.ask === id; }).length }; });
    var look = APP.applyLook({ still: true });   /* 다른 탭의 저장 · 다시 그리기가 부르는 것과 같은 길 */
    return { ok: okA, id: id, before: before, writes: writes, look: look, scene: String(APP.scene.color()).toLowerCase(), color: APP.state.octopus.color, active: APP.salonActive, open: document.getElementById('salon-sheet').open };
  }, { hex: hex, raw: raw == null ? null : raw }); }
  function rowsM(pg, id) { return pg.evaluate(function (id) {   /* 그 물음의 행 (글자 그대로 — 다듬지 않고 읽는다) + 기록의 그 물음 */
    var rows = [].map.call(document.querySelectorAll('#log .lrow[data-salon="' + id + '"]'), function (r) {
      var x = r.querySelector('.ltext'), raw = x.querySelector('[data-raw]'), by = x.querySelector('.lby');
      return { n: +r.getAttribute('data-n'), text: x.textContent, raw: raw ? raw.getAttribute('data-raw') : null, rawText: raw ? raw.textContent : null, kids: x.children.length, tail: by ? by.textContent : null, expr: r.dataset.expr || null };
    });
    var S = APP.state, a = S.salon.asks.filter(function (x) { return x.id === id; })[0] || null, sv = JSON.parse(localStorage.getItem('ppolppol_v2') || '{}'), day = window.__ppolTest.today, t = document.getElementById('toast');
    return { rows: rows, ask: a && { status: a.status, action: a.action, by: a.by, line: a.line, expr: a.expr, date: a.date, offer: a.offer }, saved: !!((sv.salon || {}).asks || []).filter(function (x) { return x.id === id; })[0],
      asks: S.salon.asks.length, can: SALON.canAsk(S, day, 'idle').reason, color: S.octopus.color, scene: String(APP.scene.color()).toLowerCase(), line: S.octopus.colors.filter(function (c) { return c.ask === id; }).map(function (c) { return c.how + '/' + c.by + '/' + c.color; }).join(),
      stage: !!APP.salonStage, active: APP.salonActive, btnHidden: document.getElementById('btn-salon').hidden, toast: t.classList.contains('show') ? t.textContent : '', name: S.octopus.name, tagHidden: document.getElementById('brain-tag').hidden };
  }, id); }
  /* 13z. 앨범 '일기' (검증 11-10 E7 — 앱 쪽 거르기): 지난 날 (11-01) 의 밀린 물음 (dropped) 은 세지도 그리지도 않는다 → 날 머리 '· 1건' · 행은 정한 물음의 셋 */
  await openAlbum(pm); await pm.click('.fchip[data-f="diary"]'); await pm.waitForTimeout(300);
  if (await pm.$('#album-diary details[data-day="2026-11-01"]:not([open])')) await pm.click('#album-diary details[data-day="2026-11-01"] > summary');
  await pm.waitForTimeout(300);
  var dz = await pm.evaluate(function () {
    var det = document.querySelector('#album-diary details[data-day="2026-11-01"]'); if (!det) return null;
    return { sum: det.querySelector('summary').textContent, rows: [].map.call(det.querySelectorAll('.lrow[data-salon]'), function (r) { return r.getAttribute('data-salon') + ':' + r.getAttribute('data-n'); }).join(), rec: APP.state.salon.asks.map(function (a) { return a.id + ':' + a.status; }).join() };
  });
  ok(dz && dz.rec === 'ask_y13seed:done,ask_y13drop:dropped' && /· 1건$/.test(dz.sum) && dz.rows === 'ask_y13seed:1,ask_y13seed:2,ask_y13seed:3', "앨범 '일기': 밀린 물음 (dropped) 은 세지 않고 그리지 않는다 (날 머리 '· 1건' · 정한 물음의 행 셋) " + JSON.stringify(dz));
  await closeAlbum(pm);
  /* 13a. 11-09: 모델이 '그대로' 를 고르고 긴 말 (태그 · 이모지 · & 가 든 46 글자) 과 얼굴 curious 를 준다 */
  await park(pm, 'center');
  var m1 = await askM(pm, BLUE, JSON.stringify({ action: 'keep', line: MLINE, expr: 'curious' }));
  await pm.waitForFunction(function () { return !APP.salonStage || APP.salonStage.n >= 2; }, null, { timeout: 15000 }).catch(function () {});
  var m1b = await pm.evaluate(function () { var M = window.__ym, out = M.bub.slice(); APP.salonFinish(); return out; }), m1r = await rowsM(pm, m1.id), mr1 = m1r.rows;
  var tagBack = await pm.waitForFunction(function () { return !document.getElementById('brain-tag').hidden; }, null, { timeout: 15000 }).then(function () { return true; }, function () { return false; });
  console.log('   model keep:', JSON.stringify({ writes: m1.writes, bubble: m1b, rows: mr1.map(function (r) { return r.n + (r.raw ? '[' + r.raw + ']' : '') + ' ' + r.text.slice(0, 16); }) }));
  ok(m1.ok && m1.writes.length === 1 && !!m1.writes[0].ask && m1.writes[0].ask.status === 'done' && m1.writes[0].ask.by === 'model' && m1.writes[0].ask.action === 'keep' && m1.writes[0].ask.line === MLINE && m1.writes[0].color === RED && m1.writes[0].lines === 0 && !m1.open,
    "[물어보기] 한 번 = 저장 한 번 ('그대로'): 그 한 번에 물음 · 모델의 말이 글자 그대로 들어 있다 (저장 " + m1.writes.length + '번)');
  ok(mr1.map(function (r) { return r.n; }).join() === '1,2,3' && mr1[1].text === MLINE && mr1[1].raw === 'model' && mr1[1].rawText === MLINE && mr1[1].kids === 1 && mr1[1].expr === 'curious' && m1r.ask.line === MLINE && m1r.ask.by === 'model',
    '모델의 말은 행 2 에 글자 그대로 (태그 · 이모지 · & 포함 ' + Array.from(MLINE).length + ' 글자 · data-raw="model" · 줄이지 않는다 · 초상은 모델이 고른 얼굴) ' + JSON.stringify(mr1[1] && { text: mr1[1].text, raw: mr1[1].raw, kids: mr1[1].kids, expr: mr1[1].expr }));
  ok(mr1.length === 3 && mr1[2].text === '색은 그대로야. 모델' && mr1[2].tail === '모델' && m1r.color === RED && m1r.scene === RED, "모델이 고른 '그대로': 행 3 '색은 그대로야.' + 꼬리 '모델' · 몸 색 그대로");
  ok(m1b.length === 1 && m1b[0].text === MBUB && m1b[0].raw === 'model' && m1b[0].rawText === MBUB && m1b[0].n === 2, "모델 말의 말풍선: 앞 24 글자 + '…' 를 글자 그대로 (data-raw=\"model\") — '" + (m1b[0] && m1b[0].text) + "'");
  ok(m1.before.tagHidden === false && m1b.length === 1 && m1b[0].tagHidden === true && tagBack, "모델의 말풍선이 떠 있는 동안 '데모' 꼬리표는 숨는다 (묻기 전엔 보이고 · 말풍선이 내려가면 돌아온다) " + JSON.stringify({ before: m1.before.tagHidden, during: m1b[0] && m1b[0].tagHidden, back: tagBack }));
  ok(m1b.length === 1 && m1b[0].face === 'curious', "모델이 '그대로' 와 함께 고른 얼굴 (curious) 을 그대로 쓴다 (" + (m1b[0] && m1b[0].face) + ')');
  /* 13b. 11-10: 데모 규칙의 '그대로' (블록 6 과 같은 시드). 묻기 전에 내보내 둔 파일을 대답 뒤에 다시 불러온다 (W1) */
  await setDay(pm, D2); await park(pm, 'center');
  var wantK = await pm.evaluate(function (d) { return SALON.demoAnswer({ dateKey: d, name: '뚜루', born: APP.state.octopus.born, asksBefore: 2 }); }, D2);
  var backB = await pm.evaluate(function () { return APP.exportJSON(); });   /* 설정의 [내보내기] 가 부르는 그 함수 (파일 내용 = 돌려주는 글) */
  var m2 = await askM(pm, GREEN, null);
  var endB = await waitStageEnd(pm, 30000), m2b = await pm.evaluate(function () { return window.__ym.bub.slice(); }), m2r = await rowsM(pm, m2.id), mr2 = m2r.rows;
  console.log('   demo keep:', JSON.stringify({ want: wantK.action + ' ' + wantK.line, bubble: m2b, writes: m2.writes.length, rest: m2r.can }));
  ok(m2.ok && endB && wantK.action === 'keep' && m2r.ask.action === 'keep' && m2r.ask.by === 'demo-rules' && m2b.length === 1 && m2b[0].text === wantK.line && m2b[0].face === 'idle' && m2b[0].n === 2 && mr2.length === 3 && mr2[1].expr === 'idle' && mr2[1].text === wantK.line && mr2[1].raw === null,
    "데모 규칙의 '그대로': 대답을 보이는 순간의 얼굴은 idle (시무룩 · 반눈 없음) · 행 2 초상도 idle " + JSON.stringify({ face: m2b[0] && m2b[0].face, row: mr2[1] && mr2[1].expr }));
  ok(m2b.length === 1 && m2b[0].tagHidden === false && m2b[0].raw === null && m2.writes.length === 1 && m2.writes[0].ask && m2.writes[0].ask.action === 'keep', "데모 규칙의 말이 떠 있는 동안엔 '데모' 꼬리표가 보인다 · 저장은 한 번");
  /* 불러오기는 물은 지 몇 분 뒤 (검증 11-12 T-W1-60s): 두 탭 합치기의 60 s 창 (SALON.MINE_MS) 은 불러오기에 없다 — 며칠 뒤에 불러와도 대답이 남아야 한다.
     이 테스트 안에선 물음이 늘 60 s 안이라, 불러오기가 그 창을 쓰게 바뀌어도 (merge 에 Date.now() — 오래된 물음을 버림) 통과했다 →
     이 탭의 물음 (13a · 13b) 을 10 분 전 것으로 돌려 둔다: 기록 · 저장소 · 그때 내보낸 파일 (13a 의 물음) 을 모두 같은 만큼 — 물음 차례 · 날짜는 그대로 */
  var aged = await pm.evaluate(function (a) {
    var cut = Date.now() - 5 * 60000, n = 0;
    function age(asks) { (asks || []).forEach(function (x) { if (typeof x.at === 'number' && x.at > cut) { x.at -= a.age; n++; } }); }
    age(APP.state.salon.asks);
    var sv = JSON.parse(localStorage.getItem('ppolppol_v2')); age(sv.salon.asks); localStorage.setItem('ppolppol_v2', JSON.stringify(sv));
    var f = JSON.parse(a.bk); age(f.salon.asks);
    var mine = APP.state.salon.asks.filter(function (x) { return x.id === a.id; })[0];
    return { file: JSON.stringify(f), n: n, oldMs: mine ? Date.now() - mine.at : 0, win: SALON.MINE_MS };
  }, { bk: backB, age: 600000, id: m2.id });
  backB = aged.file;
  var imp = await pm.evaluate(function (bk) {
    var G = '#4fa868', t = document.getElementById('toast'), out = { had: (JSON.parse(bk).salon.asks || []).length, ok: APP.importJSON(bk) };
    out.toast = t.classList.contains('show') ? t.textContent : '';
    out.rest = SALON.bottles(APP.state, window.__ppolTest.today).filter(function (b) { return b.hex === G; })[0].resting; out.until = SALON.restingUntil(APP.state, G, window.__ppolTest.today);
    out.opened = APP.openSalon(); out.sheet = document.getElementById('salon-sheet').open; out.toast2 = t.classList.contains('show') ? t.textContent : '';
    return out;
  }, backB);
  var m2i = await rowsM(pm, m2.id), m1i = await pm.evaluate(function (id) { var a = APP.state.salon.asks.filter(function (x) { return x.id === id; })[0]; return a ? a.line : null; }, m1.id);
  ok(aged.n === 5 && aged.oldMs > aged.win && imp.had === 3 && imp.ok && imp.toast === '기록을 불러왔어' && m2i.asks === 4 && !!m2i.ask && m2i.ask.action === 'keep' && m2i.ask.status === 'done' && m2i.saved && m2i.can === 'asked_today' && imp.rest && imp.until === '2026-11-17' &&
    !imp.opened && !imp.sheet && imp.toast2 === '내일 또 물어볼 수 있어.' && m2i.rows.map(function (r) { return r.n; }).join() === '1,2,3' && m2i.color === RED && m1i === MLINE,
    "묻기 전에 내보낸 파일을 (물은 지 10 분 뒤 — 두 탭의 60 s 창 밖) 다시 불러와도 (같은 문어) 오늘의 '그대로' 는 남는다: 물음 · 행 셋 · 초록의 쉼 (11-17 까지) · 거울 톡은 '내일 또 물어볼 수 있어.' " + JSON.stringify({ aged: aged.n, askAgeMs: aged.oldMs, file: imp.had, asks: m2i.asks, can: m2i.can, rest: imp.rest, until: imp.until, toast: imp.toast2, rows: m2i.rows.length }));
  /* 13c. 11-11: 모델이 '바꾸기' 를 고르고 말은 빈칸뿐 → 행 2 · 말풍선 없음. 저장은 한 번 (새 색까지). 연출 중엔 장면이 옛 색. 대야 연출 중에 (묻기 전 파일을) 불러오면 연출을 먼저 접고, 바뀐 색 · 물음은 남는다 */
  await setDay(pm, D3); await park(pm, 'window');
  var backC = await pm.evaluate(function () { return JSON.stringify(APP.state); });
  await pm.evaluate(function (bk) {   /* 대답을 보인 바로 뒤 (n ≥ 2 — 걷기 · 대야가 남았다) 에 페이지 안에서 재고 불러온다: 바쁜 기계에서 다음 evaluate 가 연출보다 늦게 와도 '연출 중' 이 지켜진다 */
    var M = window.__ym; M.mid = null;
    M.midIv = setInterval(function () {
      var s = APP.salonStage; if (!s || s.n < 2) return;
      clearInterval(M.midIv);
      var o = { bub: M.bub.length, n: s.n, face: s.face, stage: true, active: APP.salonActive, scene: String(APP.scene.color()).toLowerCase(), had: (JSON.parse(bk).salon.asks || []).length,
        rows: [].map.call(document.querySelectorAll('#log .lrow[data-salon="' + s.id + '"]'), function (r) { return +r.getAttribute('data-n'); }).join() };
      o.ok = APP.importJSON(bk); o.stageAfter = !!APP.salonStage; o.activeAfter = APP.salonActive;
      M.mid = o;
    }, 20);
  }, backC);
  var m3 = await askM(pm, PINK, JSON.stringify({ action: 'dye', line: '   ' }));
  await pm.waitForFunction(function () { return !!window.__ym.mid; }, null, { timeout: 40000, polling: 100 }).catch(function () {});
  var m3a = (await pm.evaluate(function () { var M = window.__ym; clearInterval(M.midIv); return M.mid; })) || {};
  await pm.waitForTimeout(300);
  var m3r = await rowsM(pm, m3.id), m3b = await pm.evaluate(function () { return window.__ym.bub.slice(); }), mr3 = m3r.rows;
  console.log('   model dye:', JSON.stringify({ writes: m3.writes, look: m3.look, mid: m3a, rows: mr3.map(function (r) { return r.n + ' ' + r.text; }), line: m3r.line }));
  ok(m3.ok && m3.writes.length === 1 && !!m3.writes[0].ask && m3.writes[0].ask.status === 'done' && m3.writes[0].ask.action === 'dye' && m3.writes[0].ask.by === 'model' && m3.writes[0].ask.line === null && m3.writes[0].color === PINK && m3.writes[0].copy === PINK && m3.writes[0].lines === 1 && m3.color === PINK,
    "[물어보기] 한 번 = 저장 한 번 ('바꾸기'): 그 한 번에 물음 · 새 몸 색 · 사본 · 색 줄이 다 들어 있다 (저장 " + m3.writes.length + '번 · ' + JSON.stringify(m3.writes.map(function (w) { return w.color; })) + ')');
  ok(m3.before.scene === RED && m3.active && m3.look === false && m3.scene === RED && m3a.stage && m3a.scene === RED, '연출 중엔 다른 길이 몸색 맞춤을 불러도 장면 문어는 옛 색 (기록은 이미 분홍 · 장면 ' + m3.scene + ' → 대답 뒤 ' + m3a.scene + ')');
  ok(m3a.stage && m3a.n >= 2 && m3a.rows === '1' && m3a.bub === 0 && m3b.length === 0 && m3a.face === 'idle' && mr3.map(function (r) { return r.n; }).join() === '1,3' && m3r.ask.line === null,
    '빈칸뿐인 말: 행 2 도 말풍선도 없다 (데모 문구로 채우지 않는다) · 얼굴은 idle ' + JSON.stringify({ rowsMid: m3a.rows, bubbles: m3b.length, rows: mr3.map(function (r) { return r.n; }).join() }));
  ok(m3a.stage && m3a.active && m3a.ok && !m3a.stageAfter && !m3a.activeAfter && !m3r.stage && !m3r.active && !m3r.btnHidden, '연출 중에 불러오면 남은 연출을 먼저 접는다 (연출 표시 풀림 · 거울 단추 다시) ' + JSON.stringify({ mid: m3a.stage, ok: m3a.ok, stageAfter: m3a.stageAfter, activeAfter: m3a.activeAfter }));
  ok(m3a.had === 4 && m3r.asks === 5 && !!m3r.ask && m3r.ask.action === 'dye' && m3r.saved && m3r.can === 'asked_today' && m3r.color === PINK && m3r.scene === PINK && m3r.line === 'salon/model/' + PINK && mr3.length === 2 && mr3[1].text === '뚜루 몸이 분홍색이 됐어. 모델' && mr3[1].tail === '모델',
    "묻기 전의 파일을 불러와도 '바꾸기' 대답은 남는다: 물음 · 색 줄 (by model) · 몸 색 분홍 (기록 · 장면) · 행 1 · 3 + 꼬리 '모델' " + JSON.stringify({ file: m3a.had, asks: m3r.asks, color: m3r.color, scene: m3r.scene, line: m3r.line }));
  /* 13d. 다른 문어 (born 이 다름) 의 파일은 그대로 들어온다: 이 문어의 물음을 얹지 않는다 */
  var recX = REC(2); recX.octopus.born = BORN + 1; recX.octopus.name = '모모';
  var m4 = await pm.evaluate(function (r) { var out = { ok: APP.importJSON(JSON.stringify(r)) }, S = APP.state; out.asks = S.salon.asks.length; out.color = S.octopus.color; out.scene = String(APP.scene.color()).toLowerCase(); out.name = S.octopus.name; out.can = SALON.canAsk(S, window.__ppolTest.today, 'idle').ok; out.saved = ((JSON.parse(localStorage.getItem('ppolppol_v2')).salon || {}).asks || []).length; return out; }, recX);
  ok(m4.ok && m4.asks === 0 && m4.saved === 0 && m4.color === RED && m4.scene === RED && m4.name === '모모' && m4.can, '다른 문어의 파일은 그대로 들어온다 (이 문어의 물음을 얹지 않는다 · 몸 색은 그 파일의 색) ' + JSON.stringify(m4));
  /* 13e. 탭이 숨으면 지킴이 (250 ms 마다) 가 남은 연출을 접는다 (검증 11-10 E7): 묻자마자 document.hidden 이 참이 된다. 이 문어 (13d 의 파일) 의 맨 처음 물음 = '바꾸기' —
          지킴이가 있으면 숨은 뒤 첫 틱에 끝난다 = 대답을 보이는 박자 (숨 고르기 · 움츠림 1.75 s 뒤) 전에 끝난다 → 대답 말풍선이 한 번도 뜨지 않은 채 행 셋이 붙는다.
          시각이 아니라 차례로 본다 (바쁜 기계에서 타이머가 밀려도 지킴이 틱이 대답 박자보다 먼저다). 걸린 시간은 참고로만 찍는다 */
  await park(pm, 'window');
  var m5 = await pm.evaluate(function (hex) {
    var M = window.__ym; M.hid = { t0: 0, t1: 0, bub: -1 };
    APP.openSalon(); APP.salonPick(hex); M.bub = []; var okA = APP.salonAsk(), s = APP.salonStage;
    if (s) s.done.then(function () { M.hid.t1 = performance.now(); M.hid.bub = M.bub.length; });
    Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return true; } });
    M.hid.t0 = performance.now();
    return { ok: okA, id: s && s.id, rule: (APP.state.salon.asks[0] || {}).rule };
  }, BLUE);
  var hidEnd = await pm.waitForFunction(function () { return !APP.salonStage && window.__ym.hid.t1 > 0; }, null, { timeout: 25000, polling: 50 }).then(function () { return true; }, function () { return false; });
  var m5r = await pm.evaluate(function () { delete document.hidden; var M = window.__ym; return { ms: Math.round(M.hid.t1 - M.hid.t0), bub: M.hid.bub, hidden: document.hidden }; }), m5s = await rowsM(pm, m5.id);
  ok(m5.ok && m5.rule === 'first' && hidEnd && m5r.bub === 0 && !m5r.hidden && !m5s.stage && !m5s.active && !m5s.btnHidden && m5s.rows.map(function (r) { return r.n; }).join() === '1,2,3' && m5s.color === BLUE && m5s.scene === BLUE,
    '연출 중에 탭이 숨으면 지킴이가 남은 연출을 바로 접는다 (대답 박자 전에 — 대답 말풍선 ' + m5r.bub + '번 · 숨은 뒤 ' + m5r.ms + ' ms · 행 셋 · 새 색 · 거울 단추 다시) ' + JSON.stringify({ ended: hidEnd, rows: m5s.rows.length, scene: m5s.scene }));
  await Mc.ctx.close();

  /* 11. file:// (자동 개발 모드 — #demo 는 보임): 등불 1칸엔 거울 없음 · ?dev=1 이 없으면 '다음 미용실 대답' · '바로 바꾸기' 없음 → ?dev=1&scene=2d: 있음 · '그대로' (사람이 정함) · '바꾸기' (2D 몸 색) */
  var F = await open({ file: true, rec: REC(1) }), pf = F.page;
  await pf.goto(INDEX); await pf.waitForSelector('#btn-go:not(.away)', { timeout: 20000 }); await pf.waitForTimeout(600);
  await pf.evaluate(function () { return APP.goRoom('loft'); }); await pf.waitForFunction(function () { return APP.room === 'loft' && APP.scene.octUp(); }, null, { timeout: 15000 }).catch(function () {});   /* 등불 1칸: 위층에 올라와도 (문어가 따라와도) 거울은 아직 없다 */
  var f0 = await pf.evaluate(function () { APP.openSettings(); var o = { btn: document.getElementById('btn-salon').hidden, dv: !!document.getElementById('dv-salon'), dev: !!document.getElementById('set-color-dev'), demo: !document.getElementById('demo').hidden, explicit: APP.devExplicit }; document.getElementById('settings-sheet').close(); return o; });
  ok(f0.btn && !(await hasItem(pf, 'salon')) && !f0.dv && !f0.dev && f0.demo && !f0.explicit, "등불 1칸: 거울 단추 · 소품 없음 · file:// 에서 ?dev=1 이 없으면 '다음 미용실 대답' · '바로 바꾸기' 없음 (#demo 는 보임) " + JSON.stringify(f0));
  await pf.evaluate(function (r) { return APP.importJSON(JSON.stringify(r)); }, REC(2));
  await pf.goto(INDEX + '?dev=1&scene=2d'); await pf.waitForSelector('#btn-go:not(.away)', { timeout: 20000 }); await pf.waitForTimeout(600);
  var f1 = await pf.evaluate(function () { APP.openSettings(); var o = { mode: APP.sceneMode, btn: !document.getElementById('btn-salon').hidden, spot: document.getElementById('btn-salon').dataset.spot, dv: !!document.getElementById('dv-salon'), chips: [].map.call(document.querySelectorAll('[data-salon-next]'), function (b) { return b.textContent + ':' + b.getAttribute('aria-pressed'); }).join(','), dev: (document.getElementById('set-color-dev') || {}).textContent }; document.getElementById('settings-sheet').close(); return o; });
  ok(f1.mode === '2d' && f1.btn && f1.spot === 'over' && f1.dv && f1.chips === '규칙대로:true,바꾸기:false,그대로:false,대답 없음:false' && f1.dev === '개발용 · 바로 바꾸기', "?dev=1 (2D): 거울 단추 · '다음 미용실 대답' (규칙대로 · 바꾸기 · 그대로 · 대답 없음) · '바로 바꾸기' " + JSON.stringify(f1));
  await pf.click('#demo summary').catch(function () {});
  await pf.evaluate(function () { document.getElementById('demo').open = true; });
  await pf.click('[data-salon-next="keep"]');
  await openSheet(pf); await pf.click('#salon-bottles .bottle[data-hex="' + BLUE + '"]'); await pf.click('#salon-ask');
  var e1 = await waitStageEnd(pf, 30000), k1 = await st(pf), hk = k1.asks[k1.asks.length - 1] || {}, rk = rowsOf(k1, hk.id);
  var chipBack = await pf.evaluate(function () { return (document.querySelector('[data-salon-next][aria-pressed="true"]') || {}).textContent; });
  ok(e1 && hk.by === 'human' && hk.action === 'keep' && hk.line === null && rk.map(function (r) { return r.n; }).join() === '1,3' && rk[1].text === '색은 그대로야.' && rk[1].tail === '사람이 정함' && k1.color === RED && chipBack === '규칙대로',
    "개발용 '다음 대답: 그대로' → by 'human' · 문어 행 · 말풍선 없음 · 꼬리 '사람이 정함' · 한 번 쓰면 '규칙대로' 로 " + JSON.stringify({ by: hk.by, rows: rk.map(function (r) { return r.n + ' ' + r.text + ' [' + r.tail + ']'; }), chip: chipBack }));
  await setDay(pf, D2);
  await pf.click('[data-salon-next="dye"]');
  await openSheet(pf); await pf.click('#salon-bottles .bottle[data-hex="' + GREEN + '"]'); await pf.click('#salon-ask');
  var e2 = await waitStageEnd(pf, 40000), k2 = await st(pf), hd = k2.asks[k2.asks.length - 1] || {}, rd = rowsOf(k2, hd.id);
  ok(e2 && hd.by === 'human' && hd.action === 'dye' && rd.map(function (r) { return r.n; }).join() === '1,3' && rd[1].text === '뚜루 몸이 초록색이 됐어.' && rd[1].tail === '사람이 정함' && k2.color === GREEN && k2.sceneColor === GREEN,
    "2D 장면 · 개발용 '바꾸기' → 대야 연출 뒤 2D 문어도 초록 · 행 1 · 3 (사람이 정함) " + JSON.stringify({ scene: k2.sceneColor, rows: rd.map(function (r) { return r.n + ' ' + r.text; }) }));
  await F.ctx.close();
  reportErrors(bag, 'Y');
}

/* J. 8물결 놀이방 (카드 18 · 주인 11-07 "방 클릭하면 … 그 방문 앞으로 가면 끼익 열리면서 다른 방으로"): 플레이어 화면(가짜 http 호스트 + ?dev=0).
 *   다락 안 놀이방 문(#btn-door — 3D 문 위 투명 단추, 장면 안 · 44px 이상) → 문 소리 open 한 번 → 가로 전환(위아래 움직임 없음 · 정수 px) → 놀이방 ('문어 방' · '다락방 달리기' 단추) → close.
 *   오락기 → 달리기 창 → 닫으면 오락기로 포커스 · 놀이방 그대로 · 키보드 Tab/Enter 왕복 · 저장(S)은 놀이방에서 한 일로 1 바이트도 안 바뀐다.
 *   놀이방에서 큰 버튼 → 먼저 문으로 다락 → 출발. 산책 중 바깥의 문 단추 → 놀이방 → 로그 행은 계속 쌓이고 화면은 끌려 나가지 않는다 → 문어가 돌아오면 구석 쪽지 → 보러 가기 → 다락.
 *   두뇌 입력은 놀이방을 모른다. 모션 줄이기 = 미끄럼 없이 컷. 셰이더 프로그램 수는 두 번째 왕복 뒤 그대로. 새로고침 = 문어 방. 2D 폴백(?scene=2d) = 문 그림 + 컷 + 놀이방 그림 */
async function scenarioWave8(browser) {
  console.log('\n== J. 8물결: 다락 안 놀이방 문 · 진짜 놀이방 · 오락기 · 산책 중 놀이방 · 구석 쪽지 · 2D');
  var O = 'http://ppolppol.example', DAY1 = '2026-11-08', SPEED = 0.4;
  var SPY = "window.__ev = []; window.__plans = []; (function w() { if (window.AUDIO && !AUDIO.__spy8) { AUDIO.__spy8 = 1; var o = AUDIO.on; AUDIO.on = function (n, d) { if (n === 'door' || n === 'ceremony') window.__ev.push({ n: n, act: d && (d.act || d.kind), room: d && d.room, view: window.APP && APP.scene && APP.scene.view ? APP.scene.view() : '' }); return o.apply(this, arguments); }; } else if (!window.AUDIO) setTimeout(w, 5); })();" +
    " (function b() { if (window.BRAIN && !BRAIN.__spy8) { BRAIN.__spy8 = 1; var p = BRAIN.plan; BRAIN.plan = function (inp) { try { var c = Object.assign({}, inp); delete c.now; window.__plans.push(JSON.stringify(c)); } catch (e) {} return p.apply(this, arguments); }; } else if (!window.BRAIN) setTimeout(b, 5); })();";
  var s = await newPage(browser, 'ok', [{ content: "window.__ppolTest = window.__ppolTest || { today: '" + DAY1 + "', forceKind: 'out' };" }, { content: SPY }]);
  var page = s.page;
  await routeRepo(page, O);
  await page.route(O + '/api/**', function (route) { return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }); });
  await page.goto(O + '/index.html?dev=0&slow=' + SPEED);
  await page.waitForSelector('#name-dialog[open]', { timeout: 20000 });
  await page.fill('#name-in', '뚜루'); await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  await page.waitForTimeout(600);
  function spots() { return page.evaluate(function () {
    var sc = document.getElementById('scene').getBoundingClientRect(), ctl = document.getElementById('scene-ctl').getBoundingClientRect();
    function r(id) { var e = document.getElementById(id), q = e.getBoundingClientRect(); return { label: e.getAttribute('aria-label'), hidden: e.hidden, spot: e.dataset.spot || '', w: Math.round(q.width), h: Math.round(q.height), inside: q.left >= sc.left - 0.5 && q.right <= sc.right + 0.5 && q.top >= sc.top - 0.5 && q.bottom <= sc.bottom + 0.5, ctl: q.left < ctl.right && q.right > ctl.left && q.top < ctl.bottom && q.bottom > ctl.top, popup: e.getAttribute('aria-haspopup') }; }
    return { view: APP.scene.view(), room: APP.scene.room(), place: APP.scene.place(), door: r('btn-door'), pdoor: r('btn-play-door'), mach: r('btn-machine'), oct: getComputedStyle(document.getElementById('oct')).display !== 'none' && getComputedStyle(document.getElementById('oct')).visibility !== 'hidden',
      label: document.getElementById('scene').getAttribute('aria-label'), desc: document.getElementById('scene-desc').textContent, focus: document.activeElement && document.activeElement.id, programs: APP.scene.stats().programs };
  }); }
  function inPlay() { return page.waitForFunction(function () { var m = document.getElementById('btn-machine'); return APP.scene.view() === 'play' && APP.scene.room() === 'play' && m && !m.hidden && document.activeElement && document.activeElement.id === 'btn-play-door'; }, null, { timeout: 20000 }); }
  function inAttic() { return page.waitForFunction(function () { var d = document.getElementById('btn-door'); return APP.scene.view() !== 'play' && !APP.scene.room() && !d.hidden && document.activeElement && document.activeElement.id === 'btn-door'; }, null, { timeout: 20000 }); }
  /* 프레임마다 장면 움직임을 적는다 (가로 전환 · 한 프레임 한 장소 · 위아래 움직임 없음) */
  function watchMotion() { return page.evaluate(function () { window.__mo = []; (function f() { var m = APP.scene.motion(); window.__mo.push({ view: m.view, dq: m.dq, x: m.slidePx, up: m.slideUpPx, axis: m.transAxis, da: m.doorAttic, dp: m.doorPlay }); if (window.__mo.length < 400) window.__moRaf = requestAnimationFrame(f); })(); }); }
  function stopMotion() { return page.evaluate(function () { cancelAnimationFrame(window.__moRaf); return window.__mo; }); }
  /* 11-08 움직이기 — 발자국 손잡이(#stick, 장면 왼쪽 아래 가상 스틱): 자리 · 크기 · 겹침 · 글자(이모지 0) · 장면 API 유무 */
  function stickInfo(pg) { return (pg || page).evaluate(function () {
    var st = document.getElementById('stick'), q = st.getBoundingClientRect(), sc = document.getElementById('scene').getBoundingClientRect(), ctl = document.getElementById('scene-ctl').getBoundingClientRect();
    function ov(id) { var e = document.getElementById(id); if (!e || e.hidden) return false; var box = e.querySelector('.door-box'), r = box && box.getBoundingClientRect().width ? box.getBoundingClientRect() : e.getBoundingClientRect(); return r.width > 0 && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }
    var ico = st.querySelector('.stick-ico'), sticks = window.APP && APP.stick;
    return { hidden: st.hidden, w: Math.round(q.width), h: Math.round(q.height), left: Math.round(q.left - sc.left), bottom: Math.round(sc.bottom - q.bottom),
      inside: q.left >= sc.left - 0.5 && q.right <= sc.right + 0.5 && q.top >= sc.top - 0.5 && q.bottom <= sc.bottom + 0.5, ctl: q.left < ctl.right && q.right > ctl.left && q.top < ctl.bottom && q.bottom > ctl.top,
      door: ov('btn-door'), pdoor: ov('btn-play-door'), mach: ov('btn-machine'), note: ov('back-note'), edge: !document.getElementById('btn-door').hidden && document.getElementById('btn-door').dataset.spot === 'edge',
      text: st.textContent.replace(/\s+/g, ''), icon: !!ico && ico.complete && ico.naturalWidth > 0 && getComputedStyle(ico).display !== 'none', noImg: st.classList.contains('no-img'), aria: st.getAttribute('aria-hidden'),
      pe: getComputedStyle(st).pointerEvents, ta: getComputedStyle(st).touchAction, zone: (function () { var z = document.getElementById('stick-zone'); if (!z) return null; var zr = z.getBoundingClientRect(), zs = getComputedStyle(z); return { hidden: z.hidden, aria: z.getAttribute('aria-hidden'), pe: zs.pointerEvents, ta: zs.touchAction, covers: zr.left <= q.left && zr.right >= q.right && zr.top <= q.top && zr.bottom >= q.bottom, text: z.textContent }; })(), api: typeof APP.scene.setPlayerInput === 'function', allowed: !!(sticks && sticks.allowed), view: APP.scene.view(), mode: APP.sceneMode };
  }); }
  /* 프레임마다: 스틱과 바깥의 집 단추(edge)가 같은 프레임에 둘 다 보이는 일이 없는지 · 보이는 장소별로 스틱이 보인 프레임 수 */
  function watchBoth() { return page.evaluate(function () { window.__both = { frames: 0, both: 0, byView: {} }; (function f() { var st = document.getElementById('stick'), d = document.getElementById('btn-door'), v = APP.scene.view(), b = window.__both, sv = !st.hidden, dv = !d.hidden && d.dataset.spot === 'edge'; b.frames++; if (sv && dv) b.both++; var k = b.byView[v] = b.byView[v] || { n: 0, stick: 0, edge: 0 }; k.n++; if (sv) k.stick++; if (dv) k.edge++; window.__bothRaf = requestAnimationFrame(f); })(); }); }
  function stopBoth() { return page.evaluate(function () { cancelAnimationFrame(window.__bothRaf); return window.__both; }); }
  /* 스틱 가운데를 누르고 (dx, dy) 만큼 끌어 ms 동안 잡고 있다가 놓는다 → 잡는 중 · 놓은 뒤의 스틱 · 캐릭터 상태 */
  async function dragStick(dx, dy, ms) {
    var c = await page.evaluate(function () { var r = document.getElementById('stick').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    function snap() { return page.evaluate(function () { var st = document.getElementById('stick'), k = st.querySelector(st.classList.contains('no-img') ? '.stick-txt' : '.stick-ico'), s = APP.stick;   /* 손잡이 = 발자국 그림 (회색 네모 손잡이는 11-10 에 뺐다) */ return { on: st.classList.contains('on'), input: s.input, pointer: s.pointer, knob: getComputedStyle(k).transform, pl: APP.scene.player(), view: APP.scene.view(), doorEv: window.__ev.filter(function (e) { return e.n === 'door'; }).length }; }); }
    await page.mouse.move(c[0], c[1]); await page.mouse.down(); await page.mouse.move(c[0] + dx, c[1] + dy, { steps: 4 });
    await page.waitForTimeout(150);
    var mid = await snap();
    await page.waitForTimeout(ms);
    await page.mouse.up(); await page.waitForTimeout(200);
    var end = await snap();
    return { mid: mid, end: end };
  }
  function dist2(a, b) { return a && b ? Math.hypot((a[0] || 0) - (b[0] || 0), (a[2] || 0) - (b[2] || 0)) : NaN; }

  /* 1. 다락: 문 단추는 3D 문 위 (장면 안 · 44px 이상 · 그 자리가 장면이 투영한 문 상자) */
  var a0 = await spots(), sp0 = await page.evaluate(function () { return APP.scene.spotRect('atticPlay'); });
  /* 살림(11-10): 저장의 user 칸(조개 · 씨앗 · 들어온 날 선물)은 놀이방에서 한 일로 바뀐다 (달리기 한 판 → 조개 · 부팅 2.5 s 뒤 오늘 선물) → 문어 쪽(user 를 뺀 나머지)이 한 바이트도 안 바뀌는지를 본다.
     저장할 때마다 찍히는 시각 도장(settings.lastSeen)도 뺀다 — 조개를 적으며 save() 가 한 번 돌기 때문. 문어 · 방 · 산책 · 그 밖의 설정은 그대로여야 한다 */
  function saveParts() { return page.evaluate(function () { var o = JSON.parse(localStorage.getItem('ppolppol_v2')), u = o.user || null; delete o.user; if (o.settings) delete o.settings.lastSeen; return { rest: JSON.stringify(o), user: u, keys: Object.keys(o).join() }; }); }
  var SV0 = await saveParts(), S0 = SV0.rest;
  console.log('   attic:', JSON.stringify({ door: a0.door, sp: sp0 && sp0.art, view: a0.view, programs: a0.programs }));
  ok(a0.view === 'attic' && a0.door.label === '놀이방' && !a0.door.hidden && a0.door.spot === 'over' && a0.door.w >= 44 && a0.door.h >= 44 && a0.door.inside && !a0.door.ctl && !a0.door.popup, "다락: 놀이방 문 단추 = 3D 문 위 투명 단추 (aria-label '놀이방' · 44px 이상 · 장면 안 · 오른쪽 위 묶음과 안 겹침)");
  ok(!!sp0 && sp0.mode === 'over' && sp0.art.r - sp0.art.l >= 8 && sp0.art.b - sp0.art.t >= 30 && a0.pdoor.hidden && a0.mach.hidden, '3D 문이 화면에 보인다 (투영 상자 ' + (sp0 ? (sp0.art.r - sp0.art.l) + '×' + (sp0.art.b - sp0.art.t) : '-') + ' px) · 놀이방 단추는 숨음');
  await page.locator('#scene').screenshot({ path: path.join(SHOTS, 'w8-attic-door.png') });

  /* 1b. 발자국 손잡이 (11-08 움직이기): 다락이 보이면 장면 왼쪽 아래에 보인다 (hidden false · 44px 이상 · 장면 안 · 오른쪽 위 묶음 · 문 단추와 안 겹침 · 손가락을 받는다 · 글자는 '걷기' 뿐).
     끌면 APP.scene.player().at 이 바뀌고 놓으면 멈춘다 · 끄는 동안 장면 톡(문)은 안 난다 · 방향키 · WASD 도 같은 입력, 열린 창이 있으면 무시 */
  var st0 = await stickInfo();
  console.log('   stick(attic):', JSON.stringify(st0));
  var stickApi = st0.api;
  if (!stickApi) console.log('   (skip) 장면에 setPlayerInput 이 아직 없음 — 스틱 보임 · 끌기 · 키보드 검사는 건너뜀 (숨김 · 글자 검사만)');
  /* 11-10 떠다니는 스틱: 손가락은 보이지 않는 구역(#stick-zone, 장면 왼쪽 아래)이 받고 #stick 은 그림만 (pointer-events none) */
  ok(/^(걷기)?$/.test(st0.text) && st0.aria === 'true' && st0.pe === 'none' && !!st0.zone && st0.zone.aria === 'true' && st0.zone.text === '' && (!stickApi || (!st0.zone.hidden && st0.zone.pe === 'auto' && st0.zone.ta === 'none' && st0.zone.covers)),
    "스틱: 글자는 '걷기' 폴백뿐 (이모지 0) · aria-hidden · 그림은 pointer-events none · 누르는 구역(#stick-zone)이 그림을 덮고 pointer-events auto · touch-action none " + JSON.stringify({ text: st0.text, icon: st0.icon, noImg: st0.noImg, zone: st0.zone }));
  if (stickApi) {
    ok(!st0.hidden && st0.allowed && st0.w >= 44 && st0.h >= 44 && st0.inside && !st0.ctl && !st0.door && !st0.edge && st0.left >= 8 && st0.bottom >= 8 && (st0.icon || st0.noImg), '다락: 스틱이 왼쪽 아래에 보인다 (' + st0.w + '×' + st0.h + ' · 장면 안 · 오른쪽 위 묶음 · 문 단추와 안 겹침 · 집 단추는 숨음 · 발자국 그림)');
    await page.evaluate(function () { window.__ev.length = 0; if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    var at0 = await page.evaluate(function () { return APP.scene.player().at; });
    var dg = await dragStick(0, -30, 350);   /* 위쪽(문 · 계단 반대쪽 — 뒷벽 왼쪽 구석)으로 — 오른쪽으로 끌면 캐릭터가 문 앞에 서서 아래 문 톡의 pick 을 가리고, 왼쪽은 11-18 부터 계단 발치로 이어져 위층으로 올라간다 */
    var moved = dist2(at0, dg.end.pl.at);
    console.log('   drag:', JSON.stringify({ at0: at0, mid: { input: dg.mid.input, walking: dg.mid.pl.walking, knob: dg.mid.knob }, end: { at: dg.end.pl.at, input: dg.end.input, walking: dg.end.pl.walking }, moved: Math.round(moved * 1000) / 1000 }));
    ok(dg.mid.on && dg.mid.pointer && dg.mid.input && dg.mid.input.y > 0.9 && Math.abs(dg.mid.input.x) < 0.05 && dg.mid.knob !== 'none' && dg.mid.view === 'attic', '스틱을 위쪽으로 끌면: .on · 손가락 잡음 · 장면에 { x: 0, y: 1 } · 손잡이가 움직인다 ' + JSON.stringify(dg.mid.input));
    ok(moved > 0.05 && !dg.end.on && !dg.end.pointer && dg.end.input === null && dg.end.view === 'attic' && !dg.end.doorEv, '끄는 동안 내 캐릭터가 걸었다 (' + Math.round(moved * 100) / 100 + ' m) · 놓으면 null · .on 해제 · 장면 톡(문 · 밀기)은 안 났다');
    await page.locator('#scene').screenshot({ path: path.join(SHOTS, 'w8-stick.png') });
    await page.keyboard.down('ArrowUp'); await page.waitForTimeout(120);
    var k0 = await page.evaluate(function () { return { s: APP.stick, w: APP.scene.player().walking }; });
    await page.keyboard.down('d'); await page.waitForTimeout(80);
    var k1 = await page.evaluate(function () { return APP.stick; });
    await page.keyboard.up('ArrowUp'); await page.keyboard.up('d'); await page.waitForTimeout(80);
    var k2 = await page.evaluate(function () { return APP.stick; });
    ok(k0.s.input && Math.abs(k0.s.input.y - 1) < 1e-6 && k0.s.input.x === 0 && k1.input && Math.abs(k1.input.x - Math.SQRT1_2) < 1e-6 && Math.abs(k1.input.y - Math.SQRT1_2) < 1e-6 && k2.input === null && !k2.keys.length, '키보드: 위 화살표 = { 0, 1 } · + D(e.code) = 대각선 정규화 · 다 떼면 null ' + JSON.stringify({ up: k0.s.input, diag: k1.input, off: k2.input }));
    await page.click('#btn-settings'); await page.waitForSelector('#settings-sheet[open]');
    await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(80);
    var k3 = await page.evaluate(function () { return APP.stick; });
    await page.keyboard.up('ArrowLeft'); await page.keyboard.press('Escape'); await page.waitForSelector('#settings-sheet[open]', { state: 'hidden' }); await page.waitForTimeout(100);
    ok(k3.input === null && !k3.keys.length, '열린 창(설정 시트)이 있으면 방향키는 스틱 입력이 아니다');
    await page.evaluate(function () { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });   /* 시트를 닫으면 포커스가 설정 단추로 돌아온다 → 아래 문 톡의 '도착한 쪽 단추 포커스' 규칙(포커스가 딴 데 있으면 안 옮긴다)이 원래 흐름(body)대로 돌게 */
  }

  /* 2. 문 톡 → 문 소리 open (다락이 보일 때) → 가로 전환 → 놀이방 → close */
  await page.evaluate(function () { window.__ev.length = 0; });
  await watchMotion();
  await clickSpot(page, '#btn-door');
  await inPlay();
  var mo = await stopMotion(), p1 = await spots();
  var ev1 = await page.evaluate(function () { return window.__ev.filter(function (e) { return e.n === 'door'; }); });
  var slid = mo.filter(function (m) { return m.x; }), views = mo.map(function (m) { return m.view; }).filter(function (v, i, a) { return i === 0 || a[i - 1] !== v; });
  console.log('   enter:', JSON.stringify({ ev: ev1, frames: mo.length, slid: slid.length, xs: slid.map(function (m) { return m.x; }).slice(0, 12), views: views, door: mo.map(function (m) { return m.da; }).filter(function (v, i, a) { return i === 0 || a[i - 1] !== v; }) }));
  ok(ev1.length === 2 && ev1[0].act === 'open' && ev1[0].room === 'play' && ev1[0].view === 'attic' && ev1[1].act === 'close' && ev1[1].view === 'play', "문 소리 훅: 다락이 보일 때 door { act: 'open', room: 'play' } 한 번 → 놀이방에서 { act: 'close' } 한 번 " + JSON.stringify(ev1.map(function (e) { return e.act + '@' + e.view; })));
  ok(mo.every(function (m) { return !m.up; }) && slid.every(function (m) { return m.axis === 'x' && Math.round(m.x) === m.x; }) && views.join('>') === 'attic>play', '전환: 가로로만 (위아래 0 · 정수 px) · 다락 → 놀이방 한 번 바뀜 (한 프레임엔 한 장소) ' + views.join('>'));
  ok(p1.view === 'play' && p1.room === 'play' && p1.place === 'attic' && p1.door.hidden && !p1.pdoor.hidden && !p1.mach.hidden && p1.pdoor.label === '문어 방' && p1.mach.label === '다락방 달리기' && p1.mach.popup === 'dialog'
    && [p1.pdoor, p1.mach].every(function (b) { return b.spot === 'over' && b.w >= 44 && b.h >= 44 && b.inside && !b.ctl; }), "놀이방: '문어 방' 문 · '다락방 달리기' 오락기 단추 (44px 이상 · 장면 안) · 다락 문 단추는 숨음 · 이야기 장소는 다락 그대로");
  ok(!p1.oct && p1.label === '놀이방' && /^놀이방/.test(p1.desc) && /다락방에 있어/.test(p1.desc) && p1.focus === 'btn-play-door', '놀이방엔 문어가 없다 (이름표 · 말풍선 숨김) · 장면 이름 · 설명 · 포커스는 놀이방 문 ' + JSON.stringify(p1.desc));
  var stP = await stickInfo();
  console.log('   stick(play):', JSON.stringify({ hidden: stP.hidden, allowed: stP.allowed, ctl: stP.ctl, pdoor: stP.pdoor, mach: stP.mach }));
  if (stickApi) ok(!stP.hidden && stP.allowed && stP.inside && !stP.ctl && !stP.pdoor && !stP.mach && !stP.edge, '놀이방: 스틱이 보인다 (장면 안 · 오른쪽 위 묶음 · 문어 방 문 · 오락기 단추와 안 겹침)');
  if (stickApi) {   /* 11-09 리뷰 고침: 문으로 도착한 뒤(포커스 = 문 단추) 방향키가 걷는다 · 방향키를 누른 채 수정키를 눌렀다 떼도 키가 남지 않는다 · 로그에 포커스가 있으면 방향키는 로그 몫 */
    var kf0 = await page.evaluate(function () { return document.activeElement && document.activeElement.id; });
    await page.keyboard.down('ArrowDown'); await page.waitForTimeout(150);
    var kd = await page.evaluate(function () { return { s: APP.stick, w: APP.scene.player().walking, ae: document.activeElement && document.activeElement.id }; });
    await page.keyboard.up('ArrowDown'); await page.waitForTimeout(80);
    ok(kf0 === 'btn-play-door' && kd.s.input && kd.s.input.y === -1 && kd.w && kd.ae !== 'btn-play-door' && kd.ae !== 'btn-machine', '문으로 도착해 포커스가 문 단추에 있어도 방향키로 걷는다 · 걷기 키를 누르면 방 단추의 포커스를 놓는다 (11-10 — 포커스 링이 걷는 내내 켜져 있지 않게) ' + JSON.stringify({ focus: kf0, after: kd.ae, input: kd.s.input, walking: kd.w }));
    await page.keyboard.down('ArrowRight'); await page.waitForTimeout(60); await page.keyboard.down('Control'); await page.keyboard.up('ArrowRight'); await page.keyboard.up('Control'); await page.waitForTimeout(300);
    var km = await page.evaluate(function () { return { s: APP.stick, w: APP.scene.player().walking }; });
    ok(!km.s.keys.length && km.s.input === null && !km.w, '방향키를 누른 채 Ctrl 을 눌렀다 떼도 키가 남지 않는다 (keyup 은 수정키와 상관없이 지운다) ' + JSON.stringify(km));
    /* 한 화면 배치 (11-10): 로그는 '오늘의 산책' 쪽지 시트 안에 있다 — 닫힌 시트 안의 #log 는 포커스를 못 받으므로 시트를 열고 본다 (2D 폴백은 페이지에 그대로 있다) */
    var klOne = await page.evaluate(function () { var one = document.documentElement.getAttribute('data-layout') === 'one'; if (one) APP.openLog(); return one; });
    if (klOne) await page.waitForSelector('#log-sheet[open]');
    await page.evaluate(function () { document.getElementById('log').focus(); });
    var klAe = await page.evaluate(function () { return document.activeElement && document.activeElement.id; });
    await page.keyboard.down('ArrowDown'); await page.waitForTimeout(80);
    var kl = await page.evaluate(function () { return APP.stick; });
    await page.keyboard.up('ArrowDown');
    ok(klAe === 'log' && kl.input === null && !kl.keys.length, '로그(#log)에 포커스가 있으면 방향키는 스틱 입력이 아니다 (로그 굴리기' + (klOne ? ' · 오늘의 산책 쪽지 안' : '') + ') — 포커스 ' + klAe);
    if (klOne) { await page.evaluate(function () { document.getElementById('log-sheet').close(); }); await page.waitForFunction(function () { return !document.querySelector('dialog[open]'); }); }
    await page.evaluate(function () { var d = document.getElementById('btn-play-door'); if (d) d.focus({ preventScroll: true }); APP.scene.debugPlayerAt(0.15, 0.45); });   /* 원래 흐름으로 (포커스 = 놀이방 문 · 쉬는 자리) */
  }
  await page.locator('#scene').screenshot({ path: path.join(SHOTS, 'w8-play.png') });

  /* 3. 오락기 → 달리기 창 → 한 판 → 닫으면 오락기로 포커스 · 놀이방 그대로 · 저장(S) 그대로 */
  await clickSpot(page, '#btn-machine'); await page.waitForSelector('#runner-dlg[open]');
  await page.focus('#rn-cv'); await page.keyboard.press(' '); await page.waitForTimeout(600); await page.keyboard.press(' ');
  await page.waitForTimeout(400);
  await page.keyboard.press('Escape'); await page.waitForSelector('#runner-dlg[open]', { state: 'hidden' });
  var p2 = await spots(), SV1 = await saveParts(), S1 = { s: SV1.rest, r: await page.evaluate(function () { return !!localStorage.getItem('ppolppol_runner'); }) };
  ok(p2.focus === 'btn-machine' && p2.view === 'play' && !p2.mach.hidden, '달리기 창을 닫으면 포커스는 오락기 · 놀이방 그대로');
  ok(S1.s === S0 && S1.r && /octopus/.test(SV0.keys) && /room/.test(SV0.keys) && /trips/.test(SV0.keys) && /settings/.test(SV0.keys), '놀이방에서 한 일(문 · 오락기 · 달리기 한 판)은 문어 저장(ppolppol_v2 의 문어 · 방 · 산책 · 설정 — user 칸과 저장 시각 도장을 뺀 전부)을 한 바이트도 바꾸지 않는다 (달리기는 제 열쇠만)');
  var sh0 = SV0.user ? SV0.user.shells | 0 : 0, sh1 = SV1.user ? SV1.user.shells | 0 : -1, ern = SV1.user && SV1.user.earned ? SV1.user.earned.length : 0;
  ok(SV1.user && sh1 >= sh0 && sh1 - sh0 <= 8 + 13 && ern <= 1 && (ern === 0 || sh1 - sh0 >= 2), '살림: 바뀐 건 user 칸뿐 — 달리기 한 판이 기록됐으면 조개 2–8 (한 판 한 번) · 오늘 선물은 많아야 한 번 ' + JSON.stringify({ shells: [sh0, sh1], earned: ern, giftDay: SV1.user && SV1.user.giftDay }));

  /* 4. 키보드 왕복: Shift+Tab → 놀이방 문 · Enter → 다락 (포커스 다락 문) · Enter → 놀이방 (포커스 놀이방 문) · 셰이더 프로그램 수 그대로 */
  /* 오락기에서 Shift+Tab: 가방 칩(#btn-bag, 11-10 살림 — 문과 오락기 사이에 있다)을 지나 놀이방 문으로 */
  var kfSeen = [], kf = '';
  for (var kfi = 0; kfi < 2 && kf !== 'btn-play-door'; kfi++) { await page.keyboard.press('Shift+Tab'); kf = await page.evaluate(function () { return document.activeElement && document.activeElement.id; }); kfSeen.push(kf); }
  console.log('   Shift+Tab:', kfSeen.join(' → '));
  await page.keyboard.press('Enter'); await inAttic();
  var k1 = await spots();
  await page.keyboard.press('Enter'); await inPlay();
  await page.keyboard.press('Enter'); await inAttic();
  var k2 = await spots();
  ok(kf === 'btn-play-door' && kfSeen.join() === 'btn-bag,btn-play-door' && k1.view === 'attic' && k1.focus === 'btn-door' && k2.focus === 'btn-door' && k1.oct, '키보드: Shift+Tab 으로 (가방 칩을 지나) 놀이방 문 · Enter 로 다락 (포커스는 다락 문) · Enter 로 다시 놀이방 · 다락에선 문어가 다시 보인다');
  ok(k2.programs === k1.programs && k1.programs === p1.programs, '셰이더 프로그램 수: 첫 방문 ' + p1.programs + ' → 왕복 뒤 ' + k1.programs + ' → 두 번째 왕복 뒤 ' + k2.programs);
  ok((await saveParts()).rest === S0, '문 왕복 세 번 뒤에도 문어 저장 그대로 (user 칸을 뺀 전부)');

  /* 5. 놀이방에서 큰 버튼 (뽈뽈 다녀와): 먼저 문으로 다락 → 그다음 출발 (출발 의식은 다락에서 보인다) */
  await page.keyboard.press('Enter'); await inPlay();
  await page.evaluate(function () { window.__ev.length = 0; });
  await watchBoth();   /* 여기부터 바깥이 보일 때까지: 스틱과 집 단추가 같은 프레임에 둘 다 보이는 일이 없는지 */
  await page.click('#btn-go');
  await page.waitForFunction(function () { return document.getElementById('btn-go').classList.contains('away'); }, null, { timeout: 20000 });
  var g1 = await page.evaluate(function () { return { ev: window.__ev.map(function (e) { return e.n + ':' + e.act + '@' + e.view; }), view: APP.scene.view(), room: APP.scene.room() }; });
  ok(g1.ev.slice(0, 2).join() === 'door:open@play,door:close@attic' && !g1.room && g1.view !== 'play', '놀이방에서 큰 버튼 → 먼저 문으로 다락 (문 소리 open · close) → 출발 ' + JSON.stringify(g1.ev));

  /* 6. 산책 중: 바깥이 보이는 동안 집 단추(왼쪽 아래) → 놀이방. 로그 행이 쌓이고, 화면은 끌려 나가지 않는다 → 문어가 돌아오면 구석 쪽지 */
  await page.waitForFunction(function () { var d = document.getElementById('btn-door'); return APP.scene.view() === 'exterior' && !d.hidden && d.dataset.spot === 'edge'; }, null, { timeout: 30000 });
  var e0 = await spots(), stE = await stickInfo(), both = await stopBoth();
  ok(e0.door.spot === 'edge' && e0.door.w >= 44 && e0.door.h >= 44 && e0.door.inside && !e0.door.ctl, '산책 중 바깥: 놀이방 가는 집 단추는 장면 왼쪽 아래 (44px · 오른쪽 위 묶음과 안 겹침)');
  console.log('   stick(exterior):', JSON.stringify({ hidden: stE.hidden, allowed: stE.allowed, edge: stE.edge, both: both.both, frames: both.frames, byView: both.byView }));
  ok(stE.hidden && !stE.allowed && stE.edge && both.frames > 10 && both.both === 0 && (!both.byView.exterior || !both.byView.exterior.stick) && (!stickApi || (both.byView.play && both.byView.play.stick > 0)), '바깥이 보일 땐 스틱은 숨고 집 단추만 — 놀이방 → 다락 → 바깥 ' + both.frames + ' 프레임 동안 둘 다 보인 프레임 0 · 바깥에서 스틱 0 프레임');
  await page.locator('#scene').screenshot({ path: path.join(SHOTS, 'w8-exterior-door.png') });
  await page.click('#btn-door'); await inPlay();
  /* 행 수는 진짜 행만 센다 (11-12): '…' 쓰는 중 자리 행(.lrow.typing)은 다음 행이 오면 그 자리를 대신한다 — 놀이방에 들어간 순간 그 자리 행이 떠 있으면 귀가 행이 와도 수가 그대로라 맞고 틀림이 기계 속도에 달렸다 */
  var w0 = await page.evaluate(function () {
    window.__left = []; window.__inPlay = true;
    (function f() { if (!window.__inPlay) return; var v = APP.scene.view(); if (v !== 'play') window.__left.push(v); requestAnimationFrame(f); })();
    return { rows: document.querySelectorAll('#log .lrow:not(.typing)').length, place: APP.scene.place(), running: APP.state.trips.some(function (t) { return t.status === 'running'; }) };
  });
  await page.waitForFunction(function () { return !document.getElementById('back-note').hidden && document.getElementById('back-note-txt').textContent; }, null, { timeout: 90000 });
  var w1 = await page.evaluate(function () {
    var n = document.getElementById('back-note'), b = document.getElementById('btn-back-see').getBoundingClientRect(), sc = document.getElementById('scene').getBoundingClientRect(), ctl = document.getElementById('scene-ctl').getBoundingClientRect(), q = n.getBoundingClientRect();
    return { rows: document.querySelectorAll('#log .lrow:not(.typing)').length, place: APP.scene.place(), view: APP.scene.view(), left: window.__left.slice(), txt: document.getElementById('back-note-txt').textContent, role: document.getElementById('back-note-txt').getAttribute('role'), btn: { t: document.getElementById('btn-back-see').textContent, w: Math.round(b.width), h: Math.round(b.height) },
      inside: q.left >= sc.left && q.right <= sc.right && q.bottom <= sc.bottom + 0.5, ctl: q.left < ctl.right && q.right > ctl.left && q.top < ctl.bottom && q.bottom > ctl.top, oct: getComputedStyle(document.getElementById('oct')).display, bub: !document.getElementById('oct-bubble').hidden && getComputedStyle(document.getElementById('oct')).display !== 'none' };
  });
  console.log('   in play during walk:', JSON.stringify({ w0: w0, w1: w1 }));
  var hw1 = await page.evaluate(function () { return APP.homeWaiting === true; });
  /* 11-24 (주인: "문어 산책 보낸 뒤에 … 캐릭터는 캐릭터대로 할 일"): 놀이방에 있는 동안 돌아오면 귀가 장면은 다락에 들어설 때 — 이야기 장소는 바깥 그대로 · 기다림 표시 */
  ok(w0.running && w0.place === 'exterior' && w1.rows > w0.rows && w1.place === 'exterior' && hw1 && w1.view === 'play' && !w1.left.length, '산책은 놀이방에서도 그대로 (로그 행 ' + w0.rows + ' → ' + w1.rows + ') · 돌아오면 귀가 장면은 미룬다 (이야기 장소 바깥 그대로) · 화면은 한 번도 놀이방을 떠나지 않음');
  ok(w1.txt === '뚜루가 돌아왔어.' && w1.role === 'status' && w1.btn.t === '보러 가기' && w1.btn.h >= 44 && w1.btn.w >= 44 && w1.inside && !w1.ctl && !w1.bub, "구석 쪽지: '뚜루가 돌아왔어.' (조사 · 기호 없음 · role=status) + '보러 가기' (44px) · 장면 안 · 오른쪽 위 묶음과 안 겹침 · 문어 말풍선은 놀이방에 안 뜬다");
  var stN = await stickInfo();
  if (stickApi) ok(!stN.hidden && !stN.note, '구석 쪽지가 떠 있어도 놀이방 스틱과 안 겹친다 (11-24: 쪽지는 장면 왼쪽 위) ' + JSON.stringify({ stick: { left: stN.left, bottom: stN.bottom }, overlap: stN.note }));
  await page.locator('#scene').screenshot({ path: path.join(SHOTS, 'w8-note.png') });
  var plans = await page.evaluate(function () { return window.__plans.slice(); });
  /* 큰 도서관 (11-10): 입력에 '오늘의 서가' shelf (문서 제목 글자열 몇 개) 가 하나 더 있다 — 위키 문서 제목뿐, 놀이방 · 살림(조개) 은 여전히 모른다 */
  var KEYS = 'by,dateKey,hint,id,name,online,seed,seq,shelf,state', SKEYS = ['affinity', 'lantern', 'lanternLeft', 'lastVisit', 'notes', 'owned', 'posters', 'recent', 'todayOut', 'visits'];
  var pOk = plans.length >= 1 && plans.every(function (j) { var o = JSON.parse(j); return Object.keys(o).sort().join() === KEYS && Array.isArray(o.shelf) && o.shelf.length >= 1 && o.shelf.length <= 8 && o.shelf.every(function (t) { return typeof t === 'string' && !!t; }) && !/shells|seeds|조개|user/.test(j) && Object.keys(o.state).every(function (k) { return SKEYS.indexOf(k) >= 0; }) && !/runner|play|놀이방|오락기|달리기/.test(j); });
  ok(pOk, '두뇌 입력은 놀이방 · 살림을 모른다 (알던 칸 + 오늘의 서가 제목 ≤ 8 · 달리기 · 놀이방 · 조개 낱말 0) — 두뇌 호출 ' + plans.length + '번');
  await page.click('#btn-back-see');
  await inAttic();
  await page.evaluate(function () { window.__inPlay = false; });
  var hw2 = await page.waitForFunction(function () { return !APP.homeWaiting && (APP.scene.ceremony() === 'leave' || APP.scene.ceremony() === 'return'); }, null, { timeout: 10000 }).then(function () { return true; }, function () { return false; });
  ok(hw2, '보러 가기 → 놀이방을 나서자 귀가 장면 (퇴장 · 귀가 의식)');
  await page.waitForFunction(function () { return APP.scene.view() === 'attic' && !APP.scene.ceremony(); }, null, { timeout: 60000 });
  await page.waitForTimeout(300);
  var w2 = await spots(), n2 = await page.evaluate(function () { return !document.getElementById('back-note').hidden; });
  ok(w2.view === 'attic' && w2.oct && !n2 && w2.focus === 'btn-door', '보러 가기 → 귀가 장면 뒤 다락 (쪽지는 걷힘 · 문어가 보인다 · 포커스는 다락 문)');
  await page.waitForFunction(function () { return !document.getElementById('btn-go').classList.contains('away'); }, null, { timeout: 60000 });

  /* 7. 모션 줄이기: 열린 문 한 장 → 컷 (미끄럼 없음) · 문 소리 open · close 는 그대로 */
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.waitForTimeout(200);
  await page.evaluate(function () { window.__ev.length = 0; });
  await watchMotion();
  await clickSpot(page, '#btn-door'); await inPlay();
  var rm = await stopMotion(), rev = await page.evaluate(function () { return window.__ev.filter(function (e) { return e.n === 'door'; }).map(function (e) { return e.act; }); });
  ok(rm.every(function (m) { return !m.x && !m.up; }) && rm.some(function (m) { return m.da === 4; }) && rev.join() === 'open,close', '모션 줄이기: 미끄럼 없이 컷 · 열린 문 한 장 · 문 소리 open · close ' + JSON.stringify({ frames: rm.length, door: rm.map(function (m) { return m.da; }).filter(function (v, i, a) { return i === 0 || a[i - 1] !== v; }) }));
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  /* 8. 새로고침 = 늘 문어 방 (지금 방은 저장하지 않는다) */
  await page.reload();
  await page.waitForFunction(function () { return window.APP && APP.scene && typeof APP.scene.view === 'function' && !document.getElementById('btn-door').hidden; }, null, { timeout: 20000 });
  var rl = await spots();
  ok(rl.view === 'attic' && !rl.room && rl.door.spot === 'over' && rl.pdoor.hidden && rl.mach.hidden && !(await page.evaluate(function () { return APP.scene.stats().playBuilt; })), '새로고침 → 문어 방 (놀이방은 들어가기 전까지 짓지 않는다)');

  /* 8b. 놀이방에서 '다녀오는 중…' (데려오기) 을 눌렀는데 문을 지나는 사이 산책이 끝나면: 새 산책이 되지 않는다 (누른 그때의 뜻 = 데려오기) */
  await page.click('#btn-go');
  await page.waitForFunction(function () { var d = document.getElementById('btn-door'); return APP.scene.view() === 'exterior' && !d.hidden && d.dataset.spot === 'edge'; }, null, { timeout: 30000 });
  await page.click('#btn-door'); await inPlay();
  await page.waitForFunction(function () { return document.getElementById('btn-go').classList.contains('can-skip'); }, null, { timeout: 20000 });
  var r8 = await page.evaluate(function () { var n0 = APP.state.trips.length; document.getElementById('btn-go').click(); APP.skip(); return n0; });   /* 큰 버튼 → 문이 열리기 시작 · 그사이 산책이 끝난다 */
  await page.waitForFunction(function () { return !APP.scene.room() && APP.scene.view() !== 'play'; }, null, { timeout: 20000 });
  await page.waitForTimeout(2500);
  var r8b = await page.evaluate(function () { return { n: APP.state.trips.length, running: APP.state.trips.filter(function (t) { return t.status === 'running'; }).length, away: document.getElementById('btn-go').classList.contains('away') }; });
  ok(r8b.n === r8 && !r8b.running && !r8b.away, "놀이방에서 '다녀오는 중…' 을 눌렀는데 문을 지나는 사이 산책이 끝나면 새 산책이 되지 않는다 " + JSON.stringify({ before: r8, after: r8b }));
  reportErrors(s.bag, 'J');
  await s.ctx.close();

  /* 9. 2D 폴백 (?scene=2d): 다락 문 그림 위 단추 → 컷 → 놀이방 그림 (오락기 · 문) → 달리기 → 문어 방 */
  var s2 = await newPage(browser, 'ok', [{ content: "window.__ppolTest = { today: '" + DAY1 + "' };" }, { content: SPY }]);
  var p = s2.page;
  await routeRepo(p, O);
  await p.addInitScript({ content: "try { if (!localStorage.getItem('ppolppol_v2')) localStorage.setItem('ppolppol_v2', JSON.stringify({ v: 2, octopus: { name: '안개' } })); } catch (e) {}" });
  await p.goto(O + '/index.html?dev=0&scene=2d');
  await p.waitForFunction(function () { return window.APP && APP.sceneMode === '2d' && !document.getElementById('btn-door').hidden; }, null, { timeout: 20000 });
  await p.waitForTimeout(500);
  var t0 = await p.evaluate(function () { var d = document.getElementById('btn-door').getBoundingClientRect(), L = document.querySelector('#layers .layer[data-key="door.play"]'), q = L && L.getBoundingClientRect(); return { w: d.width, h: d.height, spot: document.getElementById('btn-door').dataset.spot, drawn: !!q && d.left <= q.left + 1 && d.right >= q.right - 1 && d.top <= q.top + 1 && d.bottom >= q.bottom - 1 }; });
  ok(t0.spot === 'over' && t0.w >= 44 && t0.h >= 44 && t0.drawn, '2D: 다락 벽에 놀이방 문 그림 · 그 위 단추 (44px 이상) ' + JSON.stringify(t0));
  var st2 = await stickInfo(p);
  ok(st2.hidden && !st2.allowed && st2.mode === '2d', '2D 폴백: 발자국 손잡이는 늘 숨김 (내 캐릭터가 없다)');
  /* 2D 문어가 문 앞(가운데 · 상자 자리)에 서 있으면 그 몸을 누른 톡은 문어 몫 (문 단추는 그림 위에서 pointer-events: none · 그린 순서대로) */
  for (var an of ['center', 'crate']) {
    await p.evaluate(function (a) { APP.scene.jumpTo(a); window.__ev.length = 0; }, an); await p.waitForTimeout(300);
    var oc = await p.evaluate(function () { var r = document.getElementById('oct').getBoundingClientRect(), x = r.left + r.width * 0.62, y = r.top + r.height * 0.55, e = document.elementFromPoint(x, y); return { x: x, y: y, oct: !!(e && e.closest('#oct')) }; });
    await p.mouse.click(oc.x, oc.y); await p.waitForTimeout(500);
    var oc2 = await p.evaluate(function () { return { view: APP.scene.view(), door: window.__ev.filter(function (e) { return e.n === 'door'; }).length }; });
    ok(oc.oct && oc2.view === 'attic' && !oc2.door, '2D: 문 앞(' + an + ')의 문어를 누르면 문어 (맨 위 요소 #oct · 놀이방으로 가지 않음) ' + JSON.stringify({ top: oc.oct, after: oc2 }));
  }
  await p.evaluate(function () { APP.scene.jumpTo('window'); window.__ev.length = 0; }); await p.waitForTimeout(300);
  await clickSpot(p, '#btn-door');
  await p.waitForFunction(function () { return APP.scene.view() === 'play' && !document.getElementById('btn-machine').hidden && document.activeElement && document.activeElement.id === 'btn-play-door'; }, null, { timeout: 5000 });
  var t1 = await p.evaluate(function () { var pl = document.getElementById('play2d'); return { bg: !!pl && !pl.hidden && !!pl.querySelector('svg'), layers: getComputedStyle(document.getElementById('layers')).visibility, oct: getComputedStyle(document.getElementById('oct')).visibility, ev: window.__ev.filter(function (e) { return e.n === 'door'; }).map(function (e) { return e.act + ':' + e.room; }), mach: document.getElementById('btn-machine').getBoundingClientRect().height }; });
  ok(t1.bg && t1.layers === 'hidden' && t1.oct === 'hidden' && t1.ev.join() === 'open:play,close:play' && t1.mach >= 44, '2D: 컷으로 놀이방 그림 (다락 그림 · 문어 숨김) · 문 소리 open · close · 오락기 단추 ' + JSON.stringify(t1));
  await p.locator('#scene').screenshot({ path: path.join(SHOTS, 'w8-2d-play.png') });
  await clickSpot(p, '#btn-machine'); await p.waitForSelector('#runner-dlg[open]');
  await p.keyboard.press('Escape'); await p.waitForSelector('#runner-dlg[open]', { state: 'hidden' });
  ok(await p.evaluate(function () { return document.activeElement && document.activeElement.id === 'btn-machine' && APP.scene.view() === 'play'; }), '2D: 오락기 → 달리기 → 닫으면 오락기로 포커스 · 놀이방 그대로');
  await clickSpot(p, '#btn-play-door');
  await p.waitForFunction(function () { return APP.scene.view() === 'attic' && !document.getElementById('btn-door').hidden && document.activeElement && document.activeElement.id === 'btn-door'; }, null, { timeout: 5000 });
  ok(await p.evaluate(function () { return getComputedStyle(document.getElementById('layers')).visibility === 'visible' && document.getElementById('play2d').hidden; }), '2D: 문어 방으로 (다락 그림이 다시 · 포커스는 다락 문)');
  reportErrors(s2.bag, 'J 2D');
  await s2.ctx.close();
}
/* U. 플레이어 화면 글자 지킴이 (주인 11-07: "개발자용이 아니라 실 사용자한테 바로 배포할 거라고 생각하고 이모티콘 같은 건 다 빼").
 *   플레이어 화면(가짜 http 호스트 + ?dev=0)을 상태마다 돌며 — 입장 · 이름 창 · 첫 인사 · 등불/데모 말풍선 · 설정 · 나가 있는 중(말풍선) · 산책 뒤 로그(읽음 · 책장 · 모의 · 못 읽음 · 앉아만) ·
 *   잠 · 포스터 앞면/열람 기록/일기(외출 · 집 · 모델) · 복사 토스트 · 앨범 칩 넷(전체 · 포스터 · 쪽지 · 일기, 날 펼치기) · 놀이방 문 → 놀이방(문 · 오락기 포커스) → 달리기(준비 · 달리는 중 · 끝 · 랭킹) ·
 *   산책 중 바깥의 놀이방 문 단추 · 산책 중 놀이방 · 구석 쪽지(두 테마) · 2D 장면(기념품 그림 실패 · 기념품 누름 · 2D 놀이방) —
 *   보이는 글자 노드 · aria-label · title · placeholder · alt · SVG 글자 · ::before/::after content · 목록 표시(::marker) 에 이모지나 허용 목록 밖 기호가 있으면 실패. 두 글꼴 테마(픽셀 · 시스템) 다.
 *   허용: 한글 · ASCII · 공백 · 문장부호 · … ‘ ’ “ ” — – (~ ! ? : ( ) / % + 는 ASCII). 그 밖(✅ 📚 🎉 💤 ▲ ✕ ↗ → ● ♡ …)은 실패.
 *   빼는 것: 개발용(#demo · #hint-box)과 [data-raw] 표시가 붙은 칸(속성만이면 data-raw-attr) — 모델이 쓴 말 · 위키백과 글 · 사람이 쓴 이름(랭킹 닉네임)은 바이트 그대로 보여야 해서 (docs/MODEL_VOICE.md).
 *   그 대신 data-raw 칸은 원문만이어야 한다: 안에 요소가 없고 글자가 기록(APP.state)의 원문 · 넣은 닉네임의 한 조각 (우리 문구가 숨어 들어가면 실패). data-raw-attr 속성은 원문을 지운 나머지를 검사.
 *   그래서 이 시나리오는 일부러 이모지가 든 모델 말 · 위키 요약 · 닉네임 · 기호가 든 위키 제목 · 모델이 고른 이름 · 옛 기록 제목을 넣고, 그 글이 그대로(data-raw 안에) 보이는지도 본다.
 *   ASCII 도 허용 목록만 (영숫자 . , ! ? : ; ' " ( ) / % + ~ - 와 '#숫자'): '* … >>' · '…zZ' · '^^' 같은 글자 꾸밈도 실패. 목록 기호(::marker)는 숫자 차례만.
 *   더 지나는 상태: 설정 초기화 한 번 · 내보내기 · 불러오기 실패/성공 · 모델의 집에 있는 날(줄 없는 반응) · 빈 차례 · 저장 실패 · 달리기 쉬는 중 · 올리기 실패/이미 올림/됨 ·
 *   2D 문어 톡(깨어 · 잠) · 쓰다듬기 · 창문 · 오프라인 산책 · 아이콘 404(스티커 깨진 그림 없음) · 옛 기록(v1) · 깨진 기록 · 저장소 막힘. 로그를 조금 올리면 끌어내리지 않는지도.
 *   잠깐 보였다 사라지는 것(말풍선 · 토스트 · 타자 행)과 보이는 동안 바뀐 속성(aria-label · title …)은 문서 전체 MutationObserver 가 바뀌는 순간마다 같은 검사를 한다 */
function glyphGuardInit() {
  /* 허용 글자: 공백 · 한글 · 영숫자 · 문장부호 . , ! ? : ; ' " ( ) / % + ~ - · … ‘ ’ “ ” — –. '#' 은 바로 뒤에 숫자가 올 때만 (공유 한 줄 '뽈뽈 #3').
     그 밖의 ASCII(* > < ^ = _ | [ ] { } @ $ & ` \)도 장식으로 본다 (예: '* 뽈뽈 다녀와 >>'). 글자 이모티콘('…zZ' · '^^' · '<3' · ':)')도 실패 */
  var BAD = /[^\sA-Za-z0-9.,!?:;'"()\/%+~\-ᄀ-ᇿ㄰-㆏가-힣·…‘’“”—–]/gu;
  var EMOTE = /zZ|Zz|\^\^|<3|[:;]-?[()]|T_T|>_</g;
  function badOf(text) { var s = String(text == null ? '' : text).replace(/#(?=\d)/g, ''); return (s.match(BAD) || []).concat(s.match(EMOTE) || []); }
  var SKIP = 'script, style, noscript, template, #demo, #hint-box, [data-raw]';
  var ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'aria-valuetext', 'aria-roledescription', 'data-share'];
  /* 목록 표시(::marker): 숫자 · 글자 차례만 (순위 1 2 3). 점 · 동그라미 · 펼침 세모 · 글자 목록 기호('★ ')는 실패 */
  var MARK_OK = /^(none|decimal|decimal-leading-zero|lower-alpha|upper-alpha|lower-latin|upper-latin|lower-roman|upper-roman|hangul|hangul-consonant|korean-hangul-formal|korean-hanja-informal|korean-hanja-formal)$/;
  function where(el) {
    var cn = typeof el.className === 'string' ? el.className : (el.className && el.className.baseVal) || '';
    var s = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (cn.trim() ? '.' + cn.trim().split(/\s+/).slice(0, 2).join('.') : '');
    var p = el.parentElement, k = 0; while (p && !p.id && k < 6) { p = p.parentElement; k++; }
    return (p && p.id ? '#' + p.id + ' ' : '') + s;
  }
  function push(out, seen, kind, el, chars, text) {
    var key = kind + '|' + where(el) + '|' + text; if (seen[key]) return; seen[key] = 1;
    out.push({ kind: kind, at: where(el), chars: chars, text: String(text).replace(/\s+/g, ' ').slice(0, 70) });
  }
  function check(out, seen, kind, el, text) {
    var m = badOf(text); if (!m.length) return;
    push(out, seen, kind, el, Array.from(new Set(m)).join(''), text);
  }
  function textsIn(root, out, seen) {
    if (root.nodeType === 3) { var pe = root.parentElement; if (pe && !pe.closest(SKIP)) check(out, seen, 'text', pe, root.nodeValue); return; }
    if (root.nodeType !== 1 || root.closest(SKIP)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { var p = n.parentElement; if (p && !p.closest(SKIP)) check(out, seen, 'text', p, n.nodeValue); }
  }
  /* 남의 글(data-raw) 칸은 원문 그대로만: 안에 요소가 없고, 글자가 기록에 있는 원문(모델 · 사람이 쓴 말 · 위키 글 · 위키 / 모델이 준 정류장 이름 · 옛 제목 ·
     시나리오가 넣은 닉네임)의 한 조각이어야 한다 (줄인 것은 끝 '…' 를 빼고). 우리 문구가 data-raw 안에 숨어 검사를 피하지 못하게 (예: 출처 링크의 ' · ' 와 라이선스).
     속성만 남의 글(data-raw-attr)이면 그 속성에서 원문을 지운 나머지를 검사한다 */
  var extra = [];
  function sources() {
    var out = extra.slice(), S = window.APP && APP.state, N = (window.WORLD && WORLD.nodes) || {};
    function add(v) { if (typeof v === 'string' && v.trim()) out.push(v); }
    function room(id) { return !!(id && N[id]); }
    if (!S) return out;
    (S.trips || []).forEach(function (t) {
      var given = t.by === 'mcp' || t.by === 'human', r = t.receipt || {};
      (r.stops || []).forEach(function (s) { if (!room(s.nodeId)) { add(s.name); add(s.title); } if (s.source) add(s.source.extract); if (s.noteBy || s.status === 'read') add(s.note); if (given) add(s.bridge); });
      (t.events || []).forEach(function (e) {
        var tg = e.target || {};
        if (!room(tg.id)) { add(tg.title); add(tg.url); }
        if (e.noteBy || e.status === 'read') add(e.note);
        if (e.source) add(e.source.extract);
        add(e.hint);
        if (given) { add(e.aside); add(e.line); add(e.bridge); add(e.detail); add(e.reaction); if (e.note && typeof e.note === 'object') add(e.note.text); }
      });
      if (t.hint) add(t.hint.raw);
      if (given) {
        add(t.reactionRaw); add(t.reactionLine);
        if (r.activity) { add(r.activity.line); add(r.activity.detail); }
        if (t.poster) { add(t.poster.line); add(t.poster.detail); add(t.poster.title); }
        if (t.memo && t.memo.notes) Object.keys(t.memo.notes).forEach(function (k) { add(t.memo.notes[k]); });
      }
      if (t.by === 'legacy' && t.poster) add(t.poster.title);
    });
    (S.curiosityNotes || []).forEach(function (n) { if (n.by === 'model' || n.by === 'human') add(n.text); });
    ((S.salon && S.salon.asks) || []).forEach(function (a) { if (a && a.by === 'model') add(a.line); });   /* 미용실: 모델이 준 대답 말 (행 2 · 말풍선 — 그대로) */
    return out;
  }
  function fromSource(text, src) {
    var t = String(text == null ? '' : text); if (!t) return true;
    var probe = [t]; if (t.slice(-1) === '…') probe.push(t.slice(0, -1));
    return probe.some(function (p) { return p && src.some(function (s) { return s.indexOf(p) >= 0; }); });
  }
  function rawIn(root, out, seen, src) {
    if (!root || root.nodeType !== 1) return;
    var els = [].slice.call(root.querySelectorAll('[data-raw]')); if (root.matches('[data-raw]')) els.unshift(root);
    els.forEach(function (el) {
      if (el.closest('#demo, #hint-box')) return;
      if (el.children.length) push(out, seen, 'data-raw', el, '요소', '안에 요소가 있음: ' + el.innerHTML.slice(0, 60));
      else if (el.closest('#shelf-list')) { if (!(window.SHELF && SHELF.pool.indexOf(el.textContent) >= 0)) push(out, seen, 'data-raw', el, '서가에 없는 제목', el.textContent); }   /* 큰 도서관 '오늘의 서가' (11-10): 위키백과 제목 그대로 = js/shelf.js 후보 목록의 한 줄과 글자 하나까지 같아야 한다 */
      else if (!fromSource(el.textContent, src)) push(out, seen, 'data-raw', el, '원문 아님', el.textContent);
    });
  }
  function minusSources(v, src) {
    var s = String(v);
    src.slice().sort(function (a, b) { return b.length - a.length; }).forEach(function (x) { if (x && s.indexOf(x) >= 0) s = s.split(x).join(' '); });
    return s;
  }
  function attrCheck(out, seen, el, a, src) {
    var v = el.getAttribute(a); if (!v || el.closest(SKIP)) return;
    var rawAttr = (el.getAttribute('data-raw-attr') || '').split(/\s+/);   /* 속성만 남의 글 (예: 앨범 카드 이름표에 위키 제목 · 모델이 쓴 한 줄) */
    check(out, seen, '@' + a, el, rawAttr.indexOf(a) >= 0 ? minusSources(v, src) : v);
  }
  function scan() {
    var out = [], seen = {}, src = sources();
    check(out, seen, 'title', document.documentElement, document.title);
    textsIn(document.body, out, seen);
    rawIn(document.body, out, seen, src);
    [document.documentElement].concat([].slice.call(document.body.querySelectorAll('*'))).forEach(function (el) {
      if (el.closest('#demo, #hint-box')) return;
      ATTRS.forEach(function (a) { attrCheck(out, seen, el, a, src); });
      ['::before', '::after'].forEach(function (p) {
        var c = getComputedStyle(el, p).content;
        if (!c || c === 'none' || c === 'normal') return;
        (c.match(/"(?:[^"\\]|\\.)*"/g) || []).forEach(function (q) { check(out, seen, p, el, q.slice(1, -1)); });
      });
      var cs = getComputedStyle(el);
      if (cs.display === 'list-item' && cs.listStyleImage === 'none') {
        var mk = getComputedStyle(el, '::marker').content, lt = cs.listStyleType;
        if (mk && mk !== 'none' && mk !== 'normal') (mk.match(/"(?:[^"\\]|\\.)*"/g) || []).forEach(function (q) { check(out, seen, '::marker', el, q.slice(1, -1)); });
        if (mk !== 'none' && lt !== 'none') {
          if (/^["']/.test(lt)) push(out, seen, '::marker', el, lt, '목록 기호 글자 ' + lt);
          else if (!MARK_OK.test(lt)) push(out, seen, '::marker', el, lt, '목록 기호 ' + lt);
        }
      }
    });
    /* 깨진 그림: 그려지는 것만 (안 오면 숨기고 글자로 바꾸는 것 — 놀이방 문 .no-img — 은 빼고) */
    [].forEach.call(document.querySelectorAll('img'), function (im) { if (im.complete && im.getAttribute('src') && !im.naturalWidth && !im.closest('#demo') && im.getClientRects().length) out.push({ kind: 'img', at: where(im), chars: '', text: '깨진 그림 ' + String(im.getAttribute('src')).slice(0, 50) }); });
    return out;
  }
  /* SVG 안 그림(포스터 스티커 · 장면): 주소마다 Image 로 다시 받아 본다 → 안 오는 주소 목록 (깨진 그림 표시가 남았는지) */
  function svgBroken() {
    var hs = [].map.call(document.querySelectorAll('svg image'), function (im) { return im.getAttribute('href') || im.getAttribute('xlink:href') || ''; }).filter(function (x) { return x && !/^data:/.test(x); });
    hs = hs.filter(function (x, i) { return hs.indexOf(x) === i; });
    return Promise.all(hs.map(function (x) { return new Promise(function (r) { var i = new Image(); i.onload = function () { r(null); }; i.onerror = function () { r(x); }; i.src = x; }); })).then(function (a) { return a.filter(Boolean); });
  }
  /* 두 테마: 지금 테마 · 다른 테마 (글자는 같고 ::before/::after · 보이는 칸만 다르다) */
  function scanBoth() {   /* 테마를 잠깐 바꿨다 되돌린다 — 굴러가 있던 칸(로그 · 시트)의 스크롤 자리는 같은 틱 안에 되돌려 앱이 '손으로 굴렸다'로 보지 않게 */
    var root = document.documentElement, was = root.getAttribute('data-font') || 'pixel', other = was === 'pixel' ? 'system' : 'pixel', res = [];
    var keep = [].filter.call(document.querySelectorAll('#log, dialog[open], #album, #album-diary'), function (e) { return e.scrollTop || e.scrollLeft; }).map(function (e) { return [e, e.scrollTop, e.scrollLeft]; });
    var pb = document.getElementById('log') && document.getElementById('log').style.paddingBottom;
    scan().forEach(function (x) { x.theme = was; res.push(x); });
    root.setAttribute('data-font', other);
    scan().forEach(function (x) { if (!res.some(function (y) { return y.kind === x.kind && y.at === x.at && y.text === x.text; })) { x.theme = other; res.push(x); } });
    root.setAttribute('data-font', was);
    if (document.getElementById('log')) document.getElementById('log').style.paddingBottom = pb;
    keep.forEach(function (k) { k[0].scrollTop = k[1]; k[0].scrollLeft = k[2]; });
    return res;
  }
  var live = [], liveSeen = {}, bubbles = [];
  function watch() {
    new MutationObserver(function (ms) {
      var src = null;
      ms.forEach(function (m) {
        var t = m.type === 'characterData' ? m.target.parentElement : m.target;
        if (!t || !t.isConnected) return;
        if (!src) src = sources();
        if (m.type === 'attributes') { if (ATTRS.indexOf(m.attributeName) >= 0 && !t.closest('#demo, #hint-box')) attrCheck(live, liveSeen, t, m.attributeName, src); return; }   /* 보이는 동안 바뀐 aria-label · title 도 */
        textsIn(t, live, liveSeen);
        rawIn(t.nodeType === 1 ? t : t.parentElement, live, liveSeen, src);
        if (m.type === 'childList') [].forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) ATTRS.forEach(function (a) { attrCheck(live, liveSeen, n, a, src); }); });
      });
      var b = document.getElementById('oct-bubble');   /* 본 말풍선 (덮개: 바깥 기웃 말풍선이 실제로 지나갔는지) */
      if (b && !b.hidden && b.textContent) { var k = b.textContent + (b.querySelector('img.ua-ico') ? ' [그림 ' + b.querySelector('img.ua-ico').getAttribute('src').split('/').pop().slice(0, 24) + ']' : ''); if (bubbles.indexOf(k) < 0) bubbles.push(k); }
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  /* 오늘의 산책 로그: 위 가장자리가 행(초상 대화창)을 가운데서 자르는지 (7물결 점검 c). 스크롤 · 행 수가 1.5 s 멈춘 상태마다 잰다
     (부드러운 스크롤 · 등장 애니메이션 중간은 빼고 — 앱은 스크롤이 도중에 멈추면 1 s 뒤 제자리에 놓는다) */
  var lw = 0, lwLast = '', lwSame = 0, lwRes = [];
  function logState() {
    var log = document.getElementById('log'); if (!log || !log.offsetParent) return null;
    var rows = log.querySelectorAll('.lrow'); if (!rows.length) return null;
    var lr = log.getBoundingClientRect(), top = lr.top + log.clientTop, bottom = top + log.clientHeight;
    var cut = [].filter.call(rows, function (r) { var q = r.getBoundingClientRect(); return q.top < top - 1 && q.bottom > top + 1; }).map(function (r) { return (r.querySelector('.ltool') || {}).textContent || '?'; });
    var nq = rows[rows.length - 1].getBoundingClientRect();
    return { cut: cut, newestFull: nq.bottom <= bottom + 1 && nq.top >= top - 1, newestTall: nq.height > log.clientHeight, st: Math.round(log.scrollTop), n: rows.length, sh: log.scrollHeight };
  }
  function logWatch(on) {
    clearInterval(lw); lw = 0; lwLast = '';
    if (on) lw = setInterval(function () {
      var q = logState(); if (!q) return;
      var key = q.st + '|' + q.n + '|' + q.sh + '|' + innerWidth + '|' + document.documentElement.getAttribute('data-font');
      lwSame = key === lwLast ? lwSame + 1 : 0; lwLast = key;
      if (lwSame >= 5 && (!lwRes.length || lwRes[lwRes.length - 1].key !== key)) { q.key = key; q.w = innerWidth; q.font = document.documentElement.getAttribute('data-font'); lwRes.push(q); }
    }, 300);
  }
  /* 다시 그린 뒤 로그가 자리 잡기를 기다린다: 잘린 행 없음 · 가장 새 행 다 보임 · 스크롤 0.3 s 그대로 — 그때의 상태. ms 안에 안 되면 마지막 상태 (= 실패).
     앱은 부드러운 스크롤이 멈추면 1 s 뒤 제자리에 놓으니 ms 는 그보다 넉넉히 (바쁜 기계에서 400 ms 만 보고 실패하던 것 — 검증 7b) */
  function logSettle(ms) {
    return new Promise(function (res) {
      var t0 = Date.now(), last = null, same = 0;
      (function tick() {
        var q = logState(), good = !!q && !q.cut.length && (q.newestFull || q.newestTall);
        same = q && last && q.st === last.st && q.n === last.n ? same + 1 : 0; last = q;
        if ((good && same >= 2) || Date.now() - t0 > ms) { if (q) q.waited = Date.now() - t0; res(q); return; }
        setTimeout(tick, 150);
      })();
    });
  }
  window.__glyph = { scan: scan, scanBoth: scanBoth, live: live, bubbles: bubbles, bad: BAD, logState: logState, logWatch: logWatch, logRes: lwRes, logSettle: logSettle, svgBroken: svgBroken, extra: extra, sources: sources };
  if (document.documentElement) watch(); else document.addEventListener('DOMContentLoaded', watch);
}
async function scenarioGlyphs(browser) {
  console.log('\n== U. 플레이어 화면 글자: 이모지 · 장식 기호 없음 (픽셀 아이콘이나 글자만)');
  var O = 'http://ppolppol.example', DAY1 = '2026-11-03', DAY2 = '2026-11-04', SPEED = 0.4;
  var WIKI_EMO = ' 머리 위 🎩 이야기.';   /* 위키 요약에 든 이모지 — 출처 글이라 그대로 보여야 한다 (data-raw 안) */
  var NICK = '문어왕🐙', NICKS = [NICK, '뚜루'];   /* 랭킹 닉네임 — 다른 사람이 쓴 이름이라 그대로 (data-raw 안) */
  var WT = 'C♯ (음)';                    /* 기호가 든 진짜 위키 문서 제목 — 데모 산책이 기억한 곳이 이 문서면 (우리 문구 속 제목만 data-raw) */
  var WILD = '고래🐋';                   /* 모델이 고른 들판 정류장 이름 (이모지 그대로) */
  var GUARD = { content: '(' + glyphGuardInit.toString() + ')();' };
  var s = await newPage(browser, 'ok', [{ content: "window.__ppolTest = window.__ppolTest || { today: '" + DAY1 + "', forceKind: 'out' };" }, GUARD]);
  var page = s.page, found = [], states = 0, extraOk = [];
  await routeRepo(page, O);
  async function wikiRoute(pg) {
    await pg.route('https://ko.wikipedia.org/**', function (route) {
      var t = decodeURIComponent((route.request().url().match(/titles=([^&]+)/) || [])[1] || '모자'), body = JSON.parse(JSON.stringify(WIKI_OK));
      body.query.pages['1'].title = t; body.query.pages['1'].extract = t + WIKI_EMO + ' 가짜 위키 응답이라 실제 내용이 아니다.';
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
    });
  }
  await wikiRoute(page);
  var submitMode = '503';
  await page.route(O + '/api/runner/**', function (route) {
    var u = new URL(route.request().url()), p = u.pathname.replace(/^.*\/api\/runner\//, '');
    if (p === 'submit') {
      if (submitMode === 'dup') return route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'duplicate' }) });
      if (submitMode === 'ok') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, runId: 'abcdef123456', rank: 3, week: '2026-W45', nick: '뚜루' }) });
      return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
    }
    var j = p === 'seed' ? { ok: true, token: 'tok', seed: 12345, night: false, week: '2026-W45' } : p === 'top' ? { ok: true, top: [{ rank: 1, nick: NICK, score: 321 }, { rank: 2, nick: '뚜루', score: 12 }] } : null;
    return route.fulfill(j ? { status: 200, contentType: 'application/json', body: JSON.stringify(j) } : { status: 503, contentType: 'application/json', body: '{}' });
  });
  async function scan(label, pg) {
    states++;
    var r = await (pg || page).evaluate(function (nicks) { if (!window.__glyph) return null; nicks.forEach(function (n) { if (window.__glyph.extra.indexOf(n) < 0) window.__glyph.extra.push(n); }); return window.__glyph.scanBoth(); }, NICKS);
    if (!r) { found.push({ label: label, kind: 'guard', at: '', chars: '', text: '검사기 없음' }); return; }
    r.forEach(function (x) { x.label = label; if (!found.some(function (y) { return y.kind === x.kind && y.at === x.at && y.text === x.text; })) found.push(x); });
  }
  var liveAll = [], bubAll = [];   /* 문서 관찰자의 기록은 페이지를 옮기면 사라진다 → 옮기기 전에 모은다 */
  async function collectLive(pg) {
    var r = await (pg || page).evaluate(function () { return window.__glyph ? { live: window.__glyph.live.splice(0), bubbles: window.__glyph.bubbles.splice(0) } : { live: [], bubbles: [] }; });
    liveAll = liveAll.concat(r.live); r.bubbles.forEach(function (b) { if (bubAll.indexOf(b) < 0) bubAll.push(b); });
  }
  async function walkAndScan(label, w, font) {   /* 끝까지 걷게 둔다 (바깥 기웃 말풍선 · 귀가 연출까지) — 잠깐 보인 것은 문서 관찰자가 본다. w · font: 이 산책 동안의 폭 · 테마 (로그 잘림 검사) */
    if (w) await page.setViewportSize({ width: w, height: 740 });
    if (font) await page.evaluate(function (f) { document.documentElement.setAttribute('data-font', f); }, font);
    await page.evaluate(function () { window.__glyph.logWatch(true); });
    await page.click('#btn-go'); await page.waitForSelector('#btn-go.away', { timeout: 10000 });
    for (var i = 0; i < 40; i++) { await page.waitForTimeout(700); if (i === 6) await logSheet(true); if (i % 4 === 0) await scan(label + ' (나가 있는 중)'); if (!(await page.$('#btn-go.away'))) break; }
    await page.evaluate(function () { window.__glyph.logWatch(false); });
    await logSheet(false);
    await page.evaluate(function () { document.documentElement.setAttribute('data-font', 'pixel'); });
    if (w) await page.setViewportSize({ width: 360, height: 740 });
    await skipAway(page).catch(function () {}); await waitIdle(page); await page.waitForTimeout(400);
  }
  async function importAndWait(evs, label, w) {
    if (w) await page.setViewportSize({ width: w, height: 740 });
    must(await page.evaluate(function (e) { return APP.importEvents(e); }, evs), label + ' 재생 시작');
    for (var k = 0; k < 40; k++) { await page.waitForTimeout(700); if (k === 6) await logSheet(true); if (k % 4 === 0) await scan(label + ' (나가 있는 중)'); if (!(await page.$('#btn-go.away'))) break; }
    await logSheet(false);
    await skipAway(page).catch(function () {}); await waitIdle(page); await page.waitForTimeout(400);
    if (w) await page.setViewportSize({ width: 360, height: 740 });
  }
  function logSheet(on) { return logSheetOf(page, on); }   /* 나가 있는 동안 앞쪽은 쪽지를 닫은 채(새 줄 알림의 글자도 문서 관찰자가 본다), 뒤쪽(4 s 뒤)은 열고 본다 */
  function toastSays(re) { return page.waitForFunction(function (src) { var t = document.getElementById('toast'); return t && t.classList.contains('show') && new RegExp(src).test(t.textContent); }, re.source, { timeout: 5000 }).then(function () { return true; }, function () { return false; }); }

  /* 1. 입장 (?intro=1 — 자동화 브라우저는 기본 생략) → 이름 창 */
  await page.goto(O + '/index.html?dev=0&intro=1&slow=' + SPEED);
  await page.waitForSelector('#intro .intro-title', { timeout: 20000 }).catch(function () {});
  await page.waitForTimeout(600);
  await scan('입장');
  await page.click('#intro .intro-title').catch(function () {});
  await page.waitForSelector('#name-dialog[open]', { timeout: 20000 });
  await page.waitForTimeout(300);
  await scan('이름 창');
  await page.fill('#name-in', '뚜루'); await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  await page.waitForTimeout(500);
  await scan('첫 인사');
  /* 2. 말풍선 둘 · 설정 (초기화 한 번 누름 · 내보내기 · 불러오기 실패 / 성공) */
  await page.click('#pips'); await page.waitForTimeout(250); await scan('등불 말풍선');
  await page.click('#brain-tag'); await page.waitForTimeout(250); await scan('데모 말풍선');
  await page.click('#brain-tag'); await page.waitForTimeout(100);
  await page.click('#btn-settings'); await page.waitForSelector('#settings-sheet[open]'); await scan('설정');
  /* 옷장 (설정 › 내 모습 › 모습 바꾸기): 여섯 갈래의 탭 이름 · 타일 이름 · 색 이름(aria-label · title) · 안내 줄 */
  await page.click('#set-look-open'); await page.waitForSelector('#look-sheet[open]');
  for (var lookTab of [['hair', '머리'], ['eyes', '눈'], ['face', '얼굴'], ['outfit', '옷'], ['shoes', '신발'], ['acc', '장식']]) { await page.click('#look-tab-' + lookTab[0]); await page.waitForTimeout(120); await scan('옷장 · ' + lookTab[1]); }
  await page.click('#look-close'); await page.waitForSelector('#look-sheet[open]', { state: 'hidden' });
  await page.click('#btn-settings'); await page.waitForSelector('#settings-sheet[open]');   /* 12-01 P0-7: 옷장을 닫으면 장면으로 — 설정을 다시 연다 */
  await page.evaluate(function () { [].forEach.call(document.querySelectorAll('#set-body details.set-sec'), function (d) { d.open = true; }); });   /* 11-21: 설정 구역은 접혀서 열린다 → 펼치고 누른다 */
  await page.click('#set-reset'); await page.waitForTimeout(150); await scan('설정 · 초기화 한 번 누름 (다시 누르면 지워짐)');
  var dl = page.waitForEvent('download', { timeout: 4000 }).catch(function () { return null; });
  await page.click('#set-export'); await dl; await scan('설정 · 내보내기');
  await page.setInputFiles('#set-import', { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{ "v": 2, 깨진 파일') });
  var badT = await toastSays(/아닌 것 같아/); await scan('설정 · 불러오기 실패');
  var good = await page.evaluate(function () { return JSON.stringify(APP.state); });
  await page.setInputFiles('#set-import', { name: 'ok.json', mimeType: 'application/json', buffer: Buffer.from(good) });
  var goodT = await toastSays(/불러왔어/); await scan('설정 · 불러오기 됨');
  ok(badT && goodT, '설정: 불러오기 실패 · 성공 토스트가 떴다 (그 글자도 검사)');
  await page.waitForSelector('#settings-sheet[open]', { state: 'hidden', timeout: 3000 }).catch(function () {});
  if (await page.$('#settings-sheet[open]')) { await page.click('#set-close'); await page.waitForSelector('#settings-sheet[open]', { state: 'hidden' }); }
  /* 3. 외출 (데모 두뇌, 위키 읽음) · 집에 있는 날 (쪽지) */
  await walkAndScan('외출', 360, 'pixel');
  await page.waitForFunction(function () { return APP.oct.state === 'sleep'; }, null, { timeout: 8000 }).catch(function () {});
  await scan('외출 뒤 (로그 · 잠)');
  await page.evaluate(function () { window.__ppolTest.forceKind = 'home'; });
  await walkAndScan('집에 있는 날', 320, 'system');
  await page.evaluate(function () { window.__ppolTest.forceKind = 'out'; });
  /* 4. 모델(MCP) 차례: 모델이 쓴 말에 이모지 (그대로 보여야 한다) + 읽기 상태 다섯 가지 + 모델이 고른 들판(이름에 이모지)을 기억 → 새 포스터 토스트의 제목도 그대로 */
  var M = { aside: '챙이 넓어 🎩', note: '안쪽 띠가 좋아 🧵', line: '모자 생각 🎩', raw: '두근 ✨', rline: '좋았어 😌', memo: '다음엔 바다 🐚' };
  var evs = [{ type: 'depart', t: 0, hint: '' },
    { type: 'peek', t: 1000, target: { kind: 'room', id: 'hat', title: '모자' }, status: 'builtin', ms: 3000, aside: M.aside, note: M.note },
    { type: 'peek', t: 1500, target: { kind: 'url', url: 'https://example.org/x' }, status: 'simulated', ms: 0 },
    { type: 'peek', t: 2000, target: { kind: 'room', id: 'shell', title: '조개' }, status: 'failed', ms: 1200 },
    { type: 'peek', t: 2500, target: { kind: 'room', id: 'slow_room', title: '느린 글의 방' }, status: 'none', ms: 2000 },
    { type: 'peek', t: 3000, target: { kind: 'room', id: 'rain', title: '비' }, status: 'read', ms: 2000 },
    { type: 'peek', t: 3200, target: { kind: 'wild', title: WILD }, status: 'read', ms: 1500 },
    { type: 'return', t: 3500, reason: 'enough' }, { type: 'remember', t: 3700, stopIdx: 5, sticker: 'hat', line: M.line }, { type: 'hang_poster', t: 4000 },
    { type: 'wrap_up', t: 4500, reaction: M.raw, line: M.rline, note: { text: M.memo, about: { kind: 'node', id: 'shell' } }, model: 'claude-test' }];
  await page.setViewportSize({ width: 412, height: 740 });
  await page.evaluate(function () { window.__glyph.logWatch(true); });
  await importAndWait(evs, '모델 차례');
  await page.evaluate(function () { window.__glyph.logWatch(false); }); await page.setViewportSize({ width: 360, height: 740 });
  await scan('모델 차례 뒤');
  /* 모델의 집에 있는 날: 쪽지 한 줄 · 뒷면 글에 이모지 · 반응은 네 가지 밖의 말(줄 없이) → 마무리 말풍선이 그 말 그대로 (data-raw) */
  var MH = { line: '창밖만 봤어 🌧', detail: '빗방울 셋 💧', raw: '두근두근 ✨' };
  await importAndWait([{ type: 'stay_home', t: 0, line: MH.line, detail: MH.detail, anchor: 'window' }, { type: 'wrap_up', t: 1500, reaction: MH.raw }], '모델 집에 있는 날');
  await scan('모델 집에 있는 날 뒤');
  /* 빈 차례 (모델이 아무것도 안 함) */
  await importAndWait([{ type: 'empty_turn', t: 0 }], '빈 차례');
  await scan('빈 차례 뒤');
  /* 5. 읽는 사람이 로그를 조금(한 행보다 덜 — 60px) 올리면 다음 행이 와도 그 자리 그대로 (GF R13 · 검증 7b: 예전엔 우리 스크롤 길 안이라고 보고 끌어내렸다) */
  await page.setViewportSize({ width: 360, height: 740 });
  await page.click('#btn-go'); await page.waitForSelector('#btn-go.away', { timeout: 10000 });
  var yOne = await logSheet(true);   /* 한 화면 배치: 로그는 쪽지 안 — 열어 두고 잰다 (닫힌 쪽지 안의 로그는 크기가 없다) */
  var yready = await page.waitForFunction(function () {
    var l = document.getElementById('log'), g = window.__yk || (window.__yk = { y: -1, n: 0 }), y = l.scrollTop;
    g.n = Math.abs(y - g.y) < 1 ? g.n + 1 : 0; g.y = y;
    return l.scrollHeight - l.clientHeight > 120 && g.n >= 5 && !!document.querySelector('#btn-go.away');
  }, null, { timeout: 20000, polling: 150 }).then(function () { return true; }, function () { return false; });
  var yk = { ready: yready };
  if (yready) {
    var ya = await page.evaluate(function () { var l = document.getElementById('log'); l.scrollBy(0, -60); return { y: Math.round(l.scrollTop), n: l.querySelectorAll('.lrow').length }; });
    yk.y0 = ya.y;
    yk.row = await page.waitForFunction(function (n) { return document.querySelectorAll('#log .lrow').length > n; }, ya.n, { timeout: 20000, polling: 100 }).then(function () { return true; }, function () { return false; });
    await page.waitForTimeout(1600);
    yk.y1 = await page.evaluate(function () { return Math.round(document.getElementById('log').scrollTop); });
    await page.evaluate(function () { var l = document.getElementById('log'); l.scrollTop = l.scrollHeight; });   /* 읽는 사람이 다시 맨 아래로 → 다시 따라간다 */
  }
  console.log('   로그 조금 올림:', JSON.stringify(yk));
  ok(yk.ready && yk.row && Math.abs(yk.y1 - yk.y0) <= 4, '로그를 60px 올려 두면 다음 행이 와도 끌어내리지 않음 (' + yk.y0 + ' → ' + yk.y1 + ')' + (yOne ? ' · 오늘의 산책 쪽지 안' : ''));
  await logSheet(false);
  await skipAway(page).catch(function () {}); await waitIdle(page); await page.waitForTimeout(400);
  /* 데모 산책이 기억한 곳이 기호가 든 위키 문서였다면 (우리 문구 속 제목만 data-raw — 로그 기억 행 · 포스터 앞면 글 · 열람 첫 줄 · 일기 '기억으로 고른 곳' · 카드 이름표 · 제목) */
  var wt = await page.evaluate(function (T) {
    var t = APP.state.trips.filter(function (x) { return x.kind === 'out' && x.by === 'demo' && x.receipt && x.status === 'done' && x.poster && x.receipt.rememberedIdx >= 0; })[0];
    if (!t) return null;
    var st = t.receipt.stops[t.receipt.rememberedIdx], old = st.name;
    (t.events || []).forEach(function (e) { if (e.type === 'peek' && e.target && e.target.id && e.target.id === st.nodeId) e.target = { kind: 'wild', title: T }; });
    st.name = T; st.title = T; st.nodeId = null; st.corner = 'wild';
    t.poster.title = T; t.poster.line = old && (t.poster.line || '').indexOf(old) >= 0 ? t.poster.line.split(old).join(T) : T + '에 오래 있었어';
    (t.events || []).forEach(function (e) { if (e.type === 'remember') e.line = t.poster.line; });
    APP.save(); APP.renderAll();
    return { id: t.id, line: t.poster.line };
  }, WT);
  must(wt, '데모 산책 하나를 위키 문서 ' + WT + ' 를 기억한 산책으로 (' + JSON.stringify(wt) + ')');
  await page.waitForTimeout(500);
  await scan('위키 제목에 기호 (로그)');
  /* 로그 잘림 (7물결 점검 c): 산책 동안 멈춘 상태마다 + 지금 로그를 폭 셋 × 테마 둘로 다시 그려서 — 다시 그린 뒤 자리 잡기를 3 s 까지 기다린다 */
  var cutRes = await page.evaluate(function () { return window.__glyph.logRes.slice(); });
  var cutOne = await logSheet(true);   /* 한 화면 배치: 쪽지를 연 채 폭 · 테마를 바꿔 가며 다시 그린다 */
  for (var cw of [320, 360, 412]) for (var cf of ['pixel', 'system']) {
    await page.setViewportSize({ width: cw, height: 740 });
    await page.evaluate(function (f) { document.documentElement.setAttribute('data-font', f); APP.renderLog(); }, cf);
    var q = await page.evaluate(function () { return window.__glyph.logSettle(3000).then(function (x) { if (x) { x.w = innerWidth; x.font = document.documentElement.getAttribute('data-font'); x.key = 'renderLog'; } return x; }); });
    if (q) cutRes.push(q);
    if (cw === 320 && cf === 'pixel') await page.locator(cutOne ? '#log-sheet' : '#log-sec').screenshot({ path: path.join(SHOTS, 'log-snap-320.png') });
  }
  await logSheet(false);
  await page.evaluate(function () { document.documentElement.setAttribute('data-font', 'pixel'); });
  await page.setViewportSize({ width: 360, height: 740 });
  var cutBad = cutRes.filter(function (x) { return x.cut.length || (!x.newestFull && !x.newestTall); });
  var combos = {}; cutRes.forEach(function (x) { combos[x.w + ' ' + x.font] = (combos[x.w + ' ' + x.font] || 0) + 1; });
  console.log('   로그 멈춘 상태 ' + cutRes.length + '곳: ' + JSON.stringify(combos));
  ok(cutRes.length >= 8 && Object.keys(combos).length >= 6 && !cutBad.length, '오늘의 산책 로그: 위 가장자리에 반쯤 잘린 행 없음 · 가장 새 행은 다 보임 (나가 있는 중 · 다시 그림, 320/360/412 · 두 테마)' + (cutBad.length ? ' ✗ ' + JSON.stringify(cutBad.slice(0, 4)) : ''));
  var mt = await page.evaluate(function (A) {
    var raws = [].map.call(document.querySelectorAll('[data-raw]'), function (e) { return e.textContent + '|' + (e.getAttribute('title') || ''); }).join('\n');
    var mcp = APP.state.trips.filter(function (x) { return x.by === 'mcp'; });
    var all = {}; APP.state.trips.forEach(function (x) { (x.receipt && x.receipt.stops || []).forEach(function (q) { all[q.status] = 1; }); });
    return { by: mcp.map(function (x) { return x.kind; }), st: Object.keys(all), shown: Object.keys(A).filter(function (k) { return raws.indexOf(A[k]) >= 0 || raws.indexOf(A[k].slice(0, 6)) >= 0; }) };
  }, Object.assign({}, M, { hLine: MH.line, hDetail: MH.detail, wild: WILD, wiki: WT }));
  console.log('   model:', JSON.stringify(mt));
  ok(mt.by.indexOf('out') >= 0 && mt.by.indexOf('home') >= 0 && ['read', 'builtin', 'simulated', 'failed', 'none'].every(function (x) { return mt.st.indexOf(x) >= 0; }), '로그에 읽기 상태 다섯 가지 (읽음 · 책장 · 모의 · 못 읽음 · 앉아만 — ' + mt.st.join(',') + ') · 모델 차례 외출 · 집');
  ok(['aside', 'note', 'raw', 'rline', 'hLine', 'hDetail', 'wild', 'wiki'].every(function (k) { return mt.shown.indexOf(k) >= 0; }), '모델이 쓴 말 · 모델이 고른 이름 · 위키 제목(이모지 · 기호 포함)은 고치지 않고 그대로 보임 — data-raw 칸 (' + mt.shown.join(',') + ')');
  /* 6. 포스터: 앞면 · 열람 기록 · 일기 — 카드마다 (외출 · 쪽지 · 모델 · 위키 제목) · 복사 토스트. 스티커 기울기는 <image> 에 (새 카드 등장 애니메이션이 덮어쓰지 않게) */
  await openAlbum(page); await scan('앨범 전체');
  var stk = await page.evaluate(function () {
    var gs = [].slice.call(document.querySelectorAll('#album .pcard svg g.stk'));
    return { n: gs.length, inN: document.querySelectorAll('#album .pcard.in svg g.stk').length, bad: gs.filter(function (g) { var im = g.querySelector('image'); return g.getAttribute('transform') || !im || !/^rotate\(/.test(im.getAttribute('transform') || ''); }).length };
  });
  ok(stk.n >= 3 && !stk.bad, '포스터 스티커: 바깥 g.stk 엔 transform 없음 · 기울기는 <image> 에 (' + JSON.stringify(stk) + ')');
  var nCards = await page.evaluate(function () { return document.querySelectorAll('#album .pcard').length; });
  for (var c = 0; c < nCards; c++) {
    await page.click('#album .pcard >> nth=' + c); await page.waitForSelector('#poster-dialog[open]'); await page.waitForTimeout(300);
    await scan('포스터 ' + (c + 1) + ' 앞면');
    await page.click('#pd-flip'); await page.waitForTimeout(600); await scan('포스터 ' + (c + 1) + ' 일기');
    if (c === 0) { await page.click('#pd-copy'); await page.waitForTimeout(250); await scan('복사 토스트'); }
    await closePoster(page, true);
  }
  var share = await page.evaluate(function () { return [].map.call(document.querySelectorAll('#album .pcard'), function (c) { return c.getAttribute('data-trip'); }).map(function (id) { APP.openPoster(id, true); var b = document.querySelector('#pd-back [data-share]'); var v = b ? b.getAttribute('data-share') : ''; document.getElementById('poster-dialog').close(); return v; }); });
  console.log('   공유 한 줄:', JSON.stringify(share));
  ok(share.length && share.every(function (x) { return /^뽈뽈 (#\d+ · (비|가랑비|눈) 오는 날|#\d+ · 맑은 날|· 오늘은 집)/.test(x) && x.indexOf(WT) < 0 && x.indexOf(WILD) < 0 && x.indexOf('모자') < 0; }), '공유 한 줄은 갈래 낱말만 (정류장 이름 · 위키 제목 · 모델이 준 이름 없음, 스포일러 없음)');
  for (var f of ['poster', 'note', 'all']) { await page.click('#album-sheet .fchip[data-f="' + f + '"]'); await page.waitForTimeout(150); await scan('앨범 ' + f); }
  await closeAlbum(page);
  /* 저장 실패 (저장소가 꽉 찼거나 막힘): 조용한 한 줄 */
  await page.evaluate(function () { window.__setItem = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new Error('막힘'); }; APP.save(); });
  await page.waitForTimeout(200); await scan('저장 실패 한 줄');
  await page.evaluate(function () { Storage.prototype.setItem = window.__setItem; });
  /* 7. 다음 날: 앨범 › 일기 (날 머리 · 펼치기) */
  await page.evaluate(function (d) { window.__ppolTest.today = d; APP.state.trips.forEach(function (t) { if (t.endedAt) t.endedAt -= 180000; }); document.dispatchEvent(new Event('visibilitychange')); }, DAY2);
  await page.waitForTimeout(300);
  await scan('다음 날 (어제 메모)');
  await openAlbum(page);
  await page.click('#album-sheet .fchip[data-f="diary"]'); await page.waitForTimeout(200);
  await scan('앨범 일기 (펼침)');
  await page.click('#album-diary details.dday summary'); await page.waitForTimeout(150); await scan('앨범 일기 (접힘)');
  await closeAlbum(page);
  /* 8. 놀이방 (8물결): 다락 문 → 놀이방 (문 · 오락기 단추, 키보드 포커스) → 오락기 → 달리기: 준비 · 달리는 중 · 쉬는 중(창을 가림) · 끝(랭킹 · 닉네임) · 올리기 (서버 503 · 이미 올린 판 409 · 됨) */
  async function inPlayRoom(pg) { await (pg || page).waitForFunction(function () { var m = document.getElementById('btn-machine'); return APP.scene.view() === 'play' && m && !m.hidden && !document.getElementById('btn-play-door').hidden; }, null, { timeout: 20000 }); await (pg || page).waitForTimeout(300); }
  async function inAttic(pg) { await (pg || page).waitForFunction(function () { var d = document.getElementById('btn-door'); return APP.scene.view() !== 'play' && !APP.scene.room() && !d.hidden; }, null, { timeout: 20000 }); await (pg || page).waitForTimeout(200); }
  await page.focus('#btn-door'); await page.keyboard.press('Enter');
  await inPlayRoom(); await scan('놀이방 (문 포커스)');
  await page.keyboard.press('Tab'); await page.waitForTimeout(150); await scan('놀이방 (오락기 포커스)');
  /* 시스템 테마 · 320 px 에서도 놀이방 한 번 (scan 은 두 테마를 다 보지만 폭은 지금 폭) */
  await page.setViewportSize({ width: 320, height: 740 }); await page.waitForTimeout(400); await scan('놀이방 (320)');
  await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(300);
  await clickSpot(page, '#btn-machine'); await page.waitForSelector('#runner-dlg[open]'); await page.waitForTimeout(500);
  await scan('달리기 준비');
  await page.focus('#rn-cv'); await page.keyboard.press(' '); await page.waitForTimeout(200);
  await page.evaluate(function () { Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return true; } }); document.dispatchEvent(new Event('visibilitychange')); });   /* 창을 가림 → 쉬는 중 */
  await page.waitForTimeout(200);
  var paused = await page.evaluate(function () { return RUNNER.live().state; });
  await scan('달리기 쉬는 중');
  await page.evaluate(function () { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await page.focus('#rn-cv'); await page.keyboard.press(' '); await page.waitForTimeout(150);
  await scan('달리기 중');
  await page.waitForFunction(function () { return RUNNER.live().state === 'over'; }, null, { timeout: 15000 });
  await page.waitForTimeout(900);
  var top = await page.evaluate(function () { var n = document.querySelector('#rn-top10 .rn-top-nick'); return n ? { text: n.textContent, raw: !!n.closest('[data-raw]') } : null; });
  await scan('달리기 끝 (랭킹)');
  ok(top && top.text === NICK && top.raw, '랭킹 닉네임(다른 사람이 쓴 이름)은 그대로 · data-raw (' + JSON.stringify(top) + ')');
  async function submit(mode, re) {
    submitMode = mode;
    await page.click('#rn-submit');
    return page.waitForFunction(function (src) { var m = document.getElementById('rn-net-msg'); return m && new RegExp(src).test(m.textContent); }, re.source, { timeout: 6000 }).then(function () { return true; }, function () { return false; });
  }
  var sub = { paused: paused };
  sub.e503 = await submit('503', /못 올렸어/); await scan('달리기 · 올리기 실패 (서버)');
  sub.dup = await submit('dup', /벌써 올렸어/); await scan('달리기 · 이미 올린 판');
  await page.waitForFunction(function () { var b = document.getElementById('rn-again'); return b && !b.disabled; }, null, { timeout: 3000 }).catch(function () {});
  await page.click('#rn-again'); await page.waitForTimeout(300);
  await page.focus('#rn-cv'); await page.keyboard.press(' ');
  await page.waitForFunction(function () { return RUNNER.live().state === 'over'; }, null, { timeout: 15000 });
  await page.waitForTimeout(600);
  sub.ok = await submit('ok', /등이야/); await page.waitForTimeout(300); await scan('달리기 · 올림 (등수)');
  ok(sub.paused === 'pause' && sub.e503 && sub.dup && sub.ok, '달리기: 쉬는 중 · 올리기 실패 · 이미 올린 판 · 올림 화면을 지나며 검사 (' + JSON.stringify(sub) + ')');
  await page.click('#rn-stop'); await page.waitForSelector('#runner-dlg[open]', { state: 'hidden' });
  await page.waitForTimeout(200); await scan('놀이방 (달리기를 닫음 · 오락기 포커스)');
  await clickSpot(page, '#btn-play-door'); await inAttic(); await scan('놀이방에서 문어 방으로');
  /* 8b. 산책 중 놀이방: 바깥이 보이는 동안 장면 왼쪽 아래 집 단추 → 놀이방 → 문어가 돌아오면 구석 쪽지 → 보러 가기 (scan 이 상태마다 두 테마를 다 본다) */
  for (var nf of ['pixel']) {
    await page.click('#btn-go');
    await page.waitForFunction(function () { var d = document.getElementById('btn-door'); return APP.scene.view() === 'exterior' && !d.hidden && d.dataset.spot === 'edge'; }, null, { timeout: 30000 });
    await page.waitForTimeout(200); await scan('바깥 (놀이방 문 단추 · ' + nf + ')');
    await page.click('#btn-door'); await inPlayRoom(); await scan('산책 중 놀이방 (' + nf + ')');
    await page.waitForFunction(function () { return !document.getElementById('back-note').hidden && document.getElementById('back-note-txt').textContent; }, null, { timeout: 90000 });
    await scan('구석 쪽지 (' + nf + ')');
    await page.focus('#btn-back-see'); await scan('구석 쪽지 · 보러 가기 포커스 (' + nf + ')');
    await page.keyboard.press('Enter'); await inAttic();
    await page.waitForFunction(function () { return !document.getElementById('btn-go').classList.contains('away'); }, null, { timeout: 60000 });
    await page.waitForTimeout(300); await scan('보러 가기 뒤 다락 (' + nf + ')');
  }
  /* 9. 2D 장면: 기념품 그림이 안 오면 · 기념품을 누르면 (말풍선 + 일기) · 깨어 있는 문어 톡 · 꾹(쓰다듬기) · 창문 · 오프라인 산책 뒤 자는 문어 톡 · 창문 */
  var tid = await page.evaluate(function () { var t = APP.state.trips.filter(function (x) { return x.kind === 'out' && x.status === 'done'; })[0]; APP.state.room.souvenirs.push({ id: 'shell', tripId: t.id }); APP.save(); return t.id; });
  await page.route(O + '/assets/souvenirs/**', function (route) { return route.fulfill({ status: 404, body: '' }); });
  await page.waitForTimeout(600);
  await collectLive();
  await page.goto(O + '/index.html?dev=0&scene=2d&slow=' + SPEED);
  await page.waitForFunction(function () { return window.APP && APP.sceneMode === '2d' && document.querySelector('#souvenir-row button'); }, null, { timeout: 15000 });
  await page.waitForTimeout(800);
  await scan('2D 장면 (기념품 그림 실패)');
  await page.evaluate(function () { document.querySelector('#souvenir-row button').click(); });   /* 2D 무대에선 문어(#oct)가 선반 위에 겹칠 수 있다 */
  await page.waitForSelector('#poster-dialog[open]'); await page.waitForTimeout(300);
  await scan('2D 기념품 누름');
  await page.click('#pd-close');
  async function octPress(holdMs) {
    await page.evaluate(function () { var o = document.getElementById('oct'), r = o.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; o.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y, pointerType: 'mouse' })); });
    await page.waitForTimeout(holdMs);
    await page.evaluate(function () { var o = document.getElementById('oct'); o.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse' })); });
  }
  await page.waitForFunction(function () { return !APP.oct.busy; }, null, { timeout: 8000 }).catch(function () {});
  var tap = {};
  await octPress(30); await page.waitForTimeout(250);
  tap.awake = await page.evaluate(function () { var b = document.getElementById('oct-bubble'); return b.hidden ? '' : b.textContent; });
  await scan('2D 깨어 있는 문어 톡');
  await page.waitForTimeout(1800);
  await octPress(500); await page.waitForTimeout(2300); await scan('2D 쓰다듬기');
  await page.waitForFunction(function () { return !APP.oct.busy && APP.oct.state !== 'pet'; }, null, { timeout: 8000 }).catch(function () {});
  await page.evaluate(function () { document.querySelector('#layers .layer[data-key="window"]').click(); });
  await page.waitForTimeout(2500); await scan('2D 창문 (깨어 있음)');
  await s.ctx.setOffline(true);   /* 오프라인 산책 (위키를 못 읽음) → 담요에서 잠 */
  await page.click('#btn-go'); await page.waitForSelector('#btn-go.away', { timeout: 10000 });
  await page.waitForTimeout(1500); await scan('2D 오프라인 산책 (나가 있는 중)');
  await skipAway(page).catch(function () {}); await waitIdle(page);
  await s.ctx.setOffline(false);
  await page.waitForFunction(function () { return APP.oct.state === 'sleep' && !APP.oct.busy; }, null, { timeout: 15000 }).catch(function () {});
  await page.waitForTimeout(800);
  await octPress(30); await page.waitForTimeout(250);
  tap.asleep = await page.evaluate(function () { var b = document.getElementById('oct-bubble'); return b.hidden ? '' : b.textContent; });
  await scan('2D 자는 문어 톡');
  await page.waitForTimeout(1700);
  await page.evaluate(function () { document.querySelector('#layers .layer[data-key="window"]').click(); });
  await page.waitForTimeout(300); await scan('2D 창문 (자는 중)');
  await clickSpot(page, '#btn-door'); await inPlayRoom(); await scan('2D 놀이방');
  await clickSpot(page, '#btn-play-door'); await inAttic(); await scan('2D 놀이방에서 문어 방으로');
  console.log('   문어 톡:', JSON.stringify(tap));
  ok(tap.awake === '응?' && tap.asleep === '쿨쿨…', "문어 톡: 깨어 있으면 '응?' · 자면 '쿨쿨…' (글자만 — 예전 '?' · '…zZ')");
  /* 10. 아이콘이 안 오면 (나쁜 배포 · 끊긴 망): 포스터 스티커는 깨진 그림 표시 없이 빠진다 (카드 · 앞면 · 2D 벽) */
  await collectLive();
  await page.route(O + '/assets/icons/**', function (route) { return route.fulfill({ status: 404, body: '' }); });
  await page.goto(O + '/index.html?dev=0&slow=' + SPEED);
  await page.waitForFunction(function () { return window.APP && APP.scene; }, null, { timeout: 15000 });
  await page.waitForTimeout(1500);
  await openAlbum(page); await page.waitForTimeout(600);
  var brokenA = await page.evaluate(function () { return window.__glyph.svgBroken(); });
  await page.click('#album .pcard >> nth=0'); await page.waitForSelector('#poster-dialog[open]'); await page.waitForTimeout(600);
  var brokenF = await page.evaluate(function () { return window.__glyph.svgBroken(); });
  await scan('아이콘 404 · 포스터 앞면');
  await closePoster(page);
  console.log('   아이콘 404 뒤 깨진 SVG 그림:', JSON.stringify({ album: brokenA, front: brokenF }));
  ok(!brokenA.length && !brokenF.length, '아이콘이 안 와도 포스터 스티커에 깨진 그림 표시 없음 (앨범 카드 · 앞면)');
  await page.unroute(O + '/assets/icons/**');
  await collectLive();
  reportErrors(s.bag, 'U');
  await s.ctx.close();

  /* 11. 따로 연 페이지: 옛 기록(v1)의 포스터 제목에 이모지 (옛 저장 그대로 — data-raw) · 깨진 기록 · 저장소가 막힌 브라우저 */
  async function side(label, init, fn) {
    var p2 = await newPage(browser, 'ok', [{ content: init }, GUARD]);
    await routeRepo(p2.page, O); await wikiRoute(p2.page);
    await p2.page.goto(O + '/index.html?dev=0&slow=' + SPEED);
    await p2.page.waitForFunction(function () { return window.APP && APP.scene; }, null, { timeout: 15000 });
    await p2.page.waitForTimeout(800);
    await fn(p2.page);
    await collectLive(p2.page);
    reportErrors(p2.bag, 'U ' + label);
    await p2.ctx.close();
  }
  var LEG = { octopus: { name: '옛문어', total_trips: 3 }, room: { light_level: 2 }, currency: { hearts: 4 }, posters: [{ id: 'pa', title: '🎩 모자의 역사', ts: Date.now() - 2 * 864e5 }, { id: 'pb', title: '오늘의 탐험 ✨', ts: Date.now() - 864e5 }] };
  await side('옛 기록', "if (!localStorage.getItem('__lg')) { localStorage.setItem('__lg', '1'); localStorage.setItem('ppolppol_v1', " + JSON.stringify(JSON.stringify(LEG)) + '); }', async function (p) {
    await scan('옛 기록 (첫 화면)', p);
    await p.click('#btn-album'); await p.waitForSelector('#album-sheet[open]'); await p.waitForTimeout(300);
    await scan('옛 기록 · 앨범', p);
    await p.click('#album .pcard >> nth=0'); await p.waitForSelector('#poster-dialog[open]'); await p.waitForTimeout(300);
    await scan('옛 기록 · 포스터 앞면', p);
    await p.click('#pd-flip'); await p.waitForTimeout(500); await scan('옛 기록 · 일기', p);
    await p.click('#pd-close'); await p.waitForSelector('#poster-dialog[open]', { state: 'hidden' });
    await p.click('#album-sheet .fchip[data-f="diary"]'); await p.waitForTimeout(200);
    await p.evaluate(function () { [].forEach.call(document.querySelectorAll('#album-diary details.dday'), function (d) { d.open = true; }); });
    await p.waitForTimeout(300);
    var legRaw = await p.evaluate(function () { return [].map.call(document.querySelectorAll('#album-diary [data-raw]'), function (e) { return e.getAttribute('data-raw') + ':' + e.textContent; }); });
    await scan('옛 기록 · 앨범 일기', p);
    console.log('   옛 제목:', JSON.stringify(legRaw));
    extraOk.push(['옛 기록의 포스터 제목은 옛 저장 그대로 (data-raw player): ' + JSON.stringify(legRaw), legRaw.indexOf('player:오늘의 탐험 ✨') >= 0 && legRaw.indexOf('player:🎩 모자의 역사') >= 0]);
  });
  await side('깨진 기록', "if (!localStorage.getItem('__bk')) { localStorage.setItem('__bk', '1'); localStorage.setItem('ppolppol_v2', '{\"v\":2,\"octopus\":{\"name\":\"깨'); }", async function (p) {
    await scan('깨진 기록 (첫 화면)', p);
  });
  await side('저장소 막힘', "Storage.prototype.setItem = function () { throw new Error('막힘'); };", async function (p) {
    await scan('저장소 막힘 (첫 화면)', p);
    var nm = await p.$('#name-dialog[open]');
    if (nm) { await p.fill('#name-in', '뚜루'); await p.click('#name-form button[type=submit]'); await p.waitForTimeout(400); }
    var warn = await p.evaluate(function () { var w = document.getElementById('save-warn'); return w && !w.hidden ? w.textContent : ''; });
    await scan('저장소 막힘 (조용한 한 줄)', p);
    extraOk.push(['저장소가 막힌 브라우저: 조용한 한 줄이 보였다 (' + warn + ')', !!warn]);
  });
  extraOk.forEach(function (x) { ok(x[1], x[0]); });

  var bubs = bubAll;
  console.log('   본 말풍선: ' + JSON.stringify(bubs));
  ok(bubs.some(function (b) { return /^(찾았다!|처음 와 봤어!|음…|읽음|책장 메모)/.test(b) && /\[그림/.test(b); }) && bubs.some(function (b) { return /이거 가져온 날 \[그림/.test(b); }),
    '바깥 기웃 말풍선 · 기념품 말풍선: 말 뒤에 픽셀 그림 (이모지 대신)');
  ok(bubs.indexOf(MH.raw) >= 0, '모델이 준 네 가지 밖의 반응(줄 없이)은 마무리 말풍선에 그대로 (' + MH.raw + ')');
  var live = liveAll;
  live.forEach(function (x) { x.label = '잠깐 보인 글자'; if (!found.some(function (y) { return y.at === x.at && y.text === x.text; })) found.push(x); });
  console.log('   상태 ' + states + '곳 × 테마 둘 · 잠깐 보인 글자 검사 ' + live.length + '건');
  found.forEach(function (x) { console.log('   ✗ [' + x.label + '] ' + (x.theme || '') + ' ' + x.kind + ' ' + x.at + ' «' + x.chars + '» ' + x.text); });
  ok(!found.length, '플레이어 화면 어디에도 이모지 · 장식 기호 없음 · 남의 글 칸엔 원문만 (상태 ' + states + '곳 · 픽셀/시스템 테마)' + (found.length ? ' — ' + found.length + '건' : ''));
}
/* ── 11-08 주인: "눌렀을 때 응? 대신 문어가 직전에 다녀온 뽈뽈에 대한 짧은 대사 하나" · "다녀오는 중 버튼을 한 번 더 누르면 애가 자동으로 집으로 쉬는 느낌" ──
   소리 훅 · 말풍선 기록 (페이지 안): AUDIO.on 의 state · bubble · ceremony · lantern 만 값과 함께, UIART.onBubble 의 글자 */
var TAP_SPY = "window.__aud = []; window.__bubs = []; (function w() { if (window.AUDIO && !AUDIO.__tk) { AUDIO.__tk = 1; var o = AUDIO.on; AUDIO.on = function (n, d) { var keep = n === 'state' || n === 'bubble' || n === 'ceremony' || n === 'lantern'; window.__aud.push({ n: n, d: keep && d ? JSON.parse(JSON.stringify(d)) : null, t: performance.now() }); return o.apply(this, arguments); }; } if (window.UIART && !UIART.__tk) { UIART.__tk = 1; var u = UIART.onBubble; UIART.onBubble = function (t, k) { if (t) window.__bubs.push(t); return u.apply(this, arguments); }; } if (!(window.AUDIO && AUDIO.__tk && window.UIART && UIART.__tk)) setTimeout(w, 5); })();";
function bubbleNow(page) { return page.evaluate(function () { var b = document.getElementById('oct-bubble'); return b && !b.hidden ? b.textContent : ''; }); }
async function nameOct(page, nm) {
  await page.waitForSelector('#name-dialog[open]', { timeout: 20000 });
  await page.fill('#name-in', nm); await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  await page.waitForTimeout(300);
  await waitIdle(page);   /* 11-14 (CI T): 이름 창이 닫힌 뒤 600 ms (SHEET_SETTLE) 안의 큰 버튼 톡은 받지 않는다 — 느린 러너에서 첫 산책이 시작되지 않았다 */
}
async function scenarioTapLine(browser) {
  console.log('\n== T. 톡 한 줄 (말풍선만) · 데려와도 짧은 귀가 뒤 깨어 있는 틈 → 낮잠 (주인 11-08)');
  var s = await newPage(browser, 'ok', [{ content: "window.__ppolAwakeMs = 9000; window.__ppolTest = window.__ppolTest || { forceKind: 'out' };" }, { content: TAP_SPY }]);
  var page = s.page;
  await page.clock.install({ time: new Date(2026, 10, 8, 14, 0, 0) });   /* 낮 14시 (밤이면 졸림 → 틈이 짧다) · 시간은 그대로 흐른다 */
  await page.goto(INDEX + '?dev=0');
  await nameOct(page, '톡문어');
  /* 1. 산책 전: '응?' · 로그 행 없음 */
  var r0 = await page.evaluate(function () { var n = document.querySelectorAll('#log .lrow').length; APP.tapOct(); return { b: document.getElementById('oct-bubble').textContent, rows: document.querySelectorAll('#log .lrow').length - n, line: APP.tapLine(), awake: window.__ppolAwakeMs }; });
  ok(r0.awake === 9000, '시험 훅: 이 시나리오는 깨어 있는 틈 9 s (공통 0 을 덮음)');
  ok(r0.b === '응?' && r0.rows === 0 && r0.line === null, "산책 전 톡 → '응?' · 말풍선만 (로그 행 +" + r0.rows + ')');
  /* 1a. 톡마다 몸이 작게 톡 — 산책 전, 가만히 있을 때 잰다 (걸으며 통통하는 몸짓과 섞이지 않게). 장면 시계는 손으로 1/60 s 씩 — 기계가 바빠 프레임이 느려도 같은 값.
     11-18 CI: 예전엔 다녀온 뒤 깨어 있는 틈 (이 시나리오 9 s) 안에서 쟀는데, 느린 러너에선 문어가 담요에 가만히 서기 전에 틈이 끝나 잠들었다 (hop 0 · nap) → 틈과 경합하지 않는 산책 전으로 옮김 */
  await page.waitForFunction(function () { var m = APP.scene.motion ? APP.scene.motion() : null; return APP.oct.state === 'idle' && !!m && !(m.gait && m.gait.moving); }, null, { timeout: 20000 });
  var hp = await page.evaluate(function () {
    var sc = APP.scene; if (typeof sc.debugStep !== 'function') return null;
    var step = typeof sc.debugSim === 'function' ? function () { sc.debugSim(1 / 60, 1); } : function () { sc.debugStep(1 / 60); };   /* 11-18: 그리지 않고 민다 — 한 호출 안의 108 프레임이 소프트웨어 렌더에 쌓여, 느린 러너에선 바로 아래 '산책 갈래?' 누름이 30 s 를 넘겼다 (CPU 한 코어에 묶으면 재현). 재는 값 (hop) 은 그리기와 무관하다 */
    function peak(n) { var m = -1; for (var i = 0; i < n; i++) { step(); m = Math.max(m, sc.motion().hop); } return m; }
    function settle(n) { for (var i = 0; i < n; i++) step(); return sc.motion().hop; }
    settle(60);   /* 위 '응?' 톡의 몸짓이 다 끝난 뒤부터 */
    var base = peak(4); APP.tapOct(); var tap = peak(4); var after = settle(40); sc.resume();   /* 2px 위로 90 ms → 0.67 s 뒤엔 제자리 */
    return { base: base, tap: tap, after: after, oct: APP.oct.state, phase: APP.restPhase() };
  });
  ok(hp && hp.oct === 'idle' && hp.tap - hp.base >= 0.02 && hp.after - hp.base < 0.02, '톡마다 몸이 작게 톡 (산책 전 가만히 · 3D 2px 위로 90 ms → 제자리: hop ' + JSON.stringify(hp) + ')');
  /* 2. 산책 → 큰 버튼으로 데려옴 → 깨어 있는 틈 */
  await page.click('#btn-go'); await skipAway(page); await waitIdle(page);
  await page.waitForTimeout(250);
  var a1 = await page.evaluate(function () { var t = APP.state.trips[APP.state.trips.length - 1]; return { phase: APP.restPhase(), oct: APP.oct.state, anchor: APP.oct.anchor, saved: APP.state.octopus.state, line: APP.tapLine(), reaction: t.reaction, poster: t.poster && t.poster.line, sleeps: window.__aud.filter(function (a) { return a.n === 'state' && a.d.state === 'sleep'; }).length }; });
  console.log('   돌아온 뒤:', JSON.stringify(a1));
  ok(a1.phase === 'awake' && /^(idle|walk)$/.test(a1.oct) && a1.saved === 'sleep' && a1.sleeps === 0, '데려온 뒤 곧장 자지 않는다: 깨어 있는 틈 (저장은 쉬는 중 · 잠 훅 아직 0)');
  ok(a1.line && a1.line.by === 'demo-rules' && a1.line.text && a1.line.text !== a1.poster, '데모 산책 톡 한 줄이 있다 (포스터 한 줄과 다름): ' + (a1.line && a1.line.text));
  /* 3. 톡 다섯 번: 그 줄 · 로그 행 · 저장 · 기록 그대로 · 소리는 한 번 · '데모' 꼬리표 보임 · 몸이 톡 */
  /* 11-21 CI (2ed1134 · 스모크 T 42/1): 귀가 공개의 마지막 저장 ('새 포스터' 알림 뒤 — save() 는 settings.lastSeen 을 올린다) 이 큰 단추가 돌아온 뒤에 올 수 있다.
     느린 러너에서 그 저장이 아래 280 ms 창 안에 들어 '상태 · 저장 그대로' 가 톡과 무관하게 깨졌다 (여기서 잰 차례: 알림 4.8 s → 단추 5.6 s, 러너에선 뒤집힘).
     → 저장이 0.5 s 동안 잠잠해진 뒤부터 잰다 (최대 4 s · 틈 9 s 안). 톡이 저장을 건드리면 여전히 잡힌다 (기준은 톡 바로 앞) · 어긋나면 바뀐 칸을 같이 적는다 */
  await page.evaluate(function () { return new Promise(function (res) { var last = localStorage.getItem('ppolppol_v2'), t0 = performance.now(), q0 = t0;
    (function poll() { var now = performance.now(), cur = localStorage.getItem('ppolppol_v2'); if (cur !== last) { last = cur; q0 = now; } if (now - q0 >= 500 || now - t0 >= 4000) return res(); setTimeout(poll, 50); })(); }); });
  var r3 = await page.evaluate(function () {
    return new Promise(function (res) {
      function flat(o, p, out) { if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { flat(o[k], p ? p + '.' + k : k, out); }); else out[p] = JSON.stringify(o); return out; }
      /* 11-23 (CI 1f443c8 · 스모크 T 42/1): 첫날 선물 타이머 (부팅 2.5 s · 첫인사 2.8 s · 1분 틱) 가 280 ms 창 안에 들면 settings.lastSeen · user.giftTell 이 바뀌어 톡과 무관하게 깨졌다 → 그날 선물 칸 (gift · days · shells · seeds) 과 lastSeen 은 빼고 본다. 톡이 바꾸는 다른 칸은 여전히 잡힌다 */
      var BG = /^(settings\.lastSeen|user\.(giftTell|giftDay|days|shells|seeds)(\.|$))/;
      function changedAll(a, b) { var A = flat(JSON.parse(a), '', {}), B = flat(JSON.parse(b), '', {}); return Object.keys(B).filter(function (k) { return A[k] !== B[k]; }).concat(Object.keys(A).filter(function (k) { return !(k in B); })); }
      function changed(a, b) { return changedAll(a, b).slice(0, 8); }
      function same(a, b) { if (a === b) return true; try { return changedAll(a, b).filter(function (k) { return !BG.test(k); }).length === 0; } catch (e) { return false; } }
      var rows = document.querySelectorAll('#log .lrow').length, st = JSON.stringify(APP.state), ls = localStorage.getItem('ppolppol_v2');
      window.__aud = []; APP.tapOct(); APP.tapOct(); APP.tapOct();
      var b = document.getElementById('oct-bubble'), text = b.hidden ? '' : b.textContent, sr = document.getElementById('oct-say');
      setTimeout(function () { var srText = sr ? sr.textContent : null; APP.tapOct(); setTimeout(function () { APP.tapOct();
        var st2 = JSON.stringify(APP.state);
        res({ text: text, rows: document.querySelectorAll('#log .lrow').length - rows, sameState: same(st, st2), sameLS: same(ls, localStorage.getItem('ppolppol_v2')), changed: st2 === st ? [] : changed(st, st2),
          voice: window.__aud.filter(function (a) { return a.n === 'bubble'; }).length, tag: !document.getElementById('brain-tag').hidden, tapAttr: b.getAttribute('data-tap'),
          sr: srText, srLive: sr ? sr.getAttribute('aria-live') + '/' + sr.getAttribute('role') + '/' + sr.className : null, srLog: !!(sr && sr.closest('#log')) });
      }, 120); }, 160);
    });
  });
  console.log('   톡:', JSON.stringify(r3));
  ok(r3.text === a1.line.text && r3.tapAttr === '1', '깨어 있는 문어를 톡 → 그 차례 한 줄이 말풍선에 (' + r3.text + ')');
  ok(r3.rows === 0 && r3.sameState && r3.sameLS, '톡 다섯 번: 로그 행 · 상태 · 저장 그대로 (말풍선만 — 결과물 없음 · 두뇌 입력 그대로)');
  ok(r3.voice === 1, '같은 줄을 다시 눌러도 목소리는 한 번 (' + r3.voice + ')');
  ok(r3.tag, "데모 규칙이 지은 줄은 '데모' 꼬리표가 보이는 동안");
  ok(r3.sr === r3.text && r3.srLive === 'polite/status/sr-only' && !r3.srLog, '화면 낭독기: 같은 한 줄을 보이지 않는 칸(role=status · aria-live polite)에 — 로그 행 아님 (' + JSON.stringify([r3.sr, r3.srLive]) + ')');
  /* 4. 틈이 끝나면 담요에서 잠 — 잠 훅 한 번 · 이 차례의 반응 */
  var slept = await page.waitForFunction(function () { return APP.oct.state === 'sleep'; }, null, { timeout: 25000 }).then(function () { return true; }, function () { return false; });
  await page.waitForTimeout(400);
  var r4 = await page.evaluate(function () { var sl = window.__aud.filter(function (a) { return a.n === 'state' && a.d.state === 'sleep'; }); APP.tapOct(); return { n: sl.length, rx: sl.length ? sl[0].d.reaction : undefined, phase: APP.restPhase(), b: document.getElementById('oct-bubble').textContent, anchor: APP.oct.anchor }; });
  ok(slept && r4.n === 1 && r4.rx === a1.reaction && r4.phase === 'nap', "틈이 끝나면 눕는다: 잠 훅 한 번 { state: 'sleep', reaction: " + JSON.stringify(r4.rx) + ' } (' + r4.n + ' · ' + r4.phase + ' · ' + r4.anchor + ')');
  ok(r4.b === '쿨쿨…', "자는 동안 톡 → '쿨쿨…'");
  /* 5. 틈 안에서 새로고침: 깨어 있음 · 인사 '다락방에 있어' · 같은 줄 */
  await page.evaluate(function () { var t = APP.state.trips[APP.state.trips.length - 1]; t.endedAt = Date.now() - 500; APP.state.octopus.state = 'sleep'; APP.save(); });
  await page.addInitScript({ content: 'window.__ppolAwakeMs = 60000;' });
  await page.waitForTimeout(1000);
  await page.reload(); await waitIdle(page); await page.waitForTimeout(400);
  var r5 = await page.evaluate(function () { var g = document.querySelector('#log .lday:last-child .lrow .ltext'); APP.tapOct(); return { phase: APP.restPhase(), oct: APP.oct.state, greet: g ? g.textContent : '', b: document.getElementById('oct-bubble').textContent, line: APP.tapLine() }; });
  ok(r5.phase === 'awake' && r5.oct === 'idle' && /다락방에 있어/.test(r5.greet) && r5.b === a1.line.text, "틈 안에 새로고침: 깨어 담요 위 · 인사 '…다락방에 있어' · 톡 한 줄 같음 (" + r5.greet + ')');
  /* 6. 다음 날: 오늘 끝낸 차례가 없으니 '응?' */
  await page.addInitScript({ content: "window.__ppolTest = { forceKind: 'out', today: '" + dayAfter(1) + "' };" });
  await page.reload(); await waitIdle(page); await page.waitForTimeout(300);
  var r6 = await page.evaluate(function () { APP.tapOct(); return { b: document.getElementById('oct-bubble').textContent, line: APP.tapLine(), oct: APP.oct.state }; });
  ok(r6.b === '응?' && r6.line === null && r6.oct !== 'sleep', "다음 날 톡 → '응?' (어제 한 줄은 '어제 메모' 몫)");
  /* 7. 모델 차례: 그들이 쓴 마무리 줄만 — 24글자 + '…' · data-raw="model" · 기록 그대로 · 그동안 '데모' 꼬리표 숨김 */
  var LONG = '모자 안쪽 띠가 땀을 막는 거래 🎩 그럼 모자는 머리를 지키는 걸까 날씨를 지키는 걸까 다음엔 그쪽으로';
  ok(await page.evaluate(function (L) { return APP.importEvents([{ type: 'depart', t: 0, hint: '' }, { type: 'peek', t: 1, target: { kind: 'room', id: 'hat' }, status: 'builtin', aside: '챙이 넓네' }, { type: 'return', t: 2, reason: 'enough' }, { type: 'remember', t: 3, stopIdx: 0, line: '모자 보러 갔어' }, { type: 'hang_poster', t: 4 }, { type: 'wrap_up', t: 5, reaction: '덤덤', line: L }]); }, LONG), '모델 이벤트 재생 시작');
  await skipAway(page); await waitIdle(page); await page.waitForTimeout(3300);   /* 마무리 말풍선이 내려간 뒤 */
  var r7 = await page.evaluate(function () {
    APP.tapOct();
    var b = document.getElementById('oct-bubble'), raw = b.querySelector('[data-raw="model"]'), t = APP.state.trips[APP.state.trips.length - 1], wu = t.events.filter(function (e) { return e.type === 'wrap_up'; })[0];
    return { text: b.textContent, raw: raw ? raw.textContent : null, tagHidden: document.getElementById('brain-tag').hidden, line: wu.line, by: t.by, ms: 0 };
  });
  var want7 = Array.from(LONG).slice(0, 24).join('') + '…';
  ok(r7.text === want7 && r7.raw === want7 && r7.line === LONG && r7.by === 'mcp', "모델 차례 톡: 그들이 쓴 마무리 줄 그대로 24글자 + '…' (data-raw=model · 기록은 원문 그대로): " + r7.text);
  ok(r7.tagHidden, "모델이 쓴 줄이 떠 있는 동안 '데모' 꼬리표를 숨긴다 (규칙이 고른 말처럼 보이지 않게)");
  await page.waitForFunction(function () { return document.getElementById('oct-bubble').hidden; }, null, { timeout: 8000 }).catch(function () {});
  /* 꼬리표는 말풍선 타이머 60 ms 뒤 타이머로 돌아온다 — 느린 러너 (SwiftShader 프레임이 수백 ms) 에선 고정 200 ms 를 넘길 때가 있어 조건으로 기다린다 (CI 509b943) */
  await page.waitForFunction(function () { return !document.getElementById('brain-tag').hidden; }, null, { timeout: 3000 }).catch(function () {});
  ok(!(await page.evaluate(function () { return document.getElementById('brain-tag').hidden; })) && (await page.evaluate(function () { return document.getElementById('oct-bubble').hidden; })), "말풍선이 내려가면 '데모' 꼬리표가 돌아온다");
  /* 8. 말을 안 쓴 모델 차례 · 빈 차례 → '응?' */
  ok(await page.evaluate(function () { return APP.importEvents([{ type: 'depart', t: 0, hint: '' }, { type: 'peek', t: 1, target: { kind: 'room', id: 'hat' }, status: 'builtin', aside: '모자?' }, { type: 'return', t: 2, reason: 'enough' }, { type: 'wrap_up', t: 3, reaction: '덤덤' }]); }), '말 없는 모델 이벤트 재생 시작');
  await skipAway(page); await waitIdle(page); await page.waitForTimeout(3300);
  var r8 = await page.evaluate(function () { APP.tapOct(); return { b: document.getElementById('oct-bubble').textContent, line: APP.tapLine() }; });
  ok(r8.b === '응?' && r8.line === null, "마무리 말을 안 쓴 모델 차례 → '응?' (기웃 한마디 · 기억 줄을 대신 말하지 않는다)");
  await page.evaluate(function () { window.__ppolTest.forceKind = 'empty'; });
  await page.click('#btn-go'); await skipAway(page).catch(function () {}); await waitIdle(page); await page.waitForTimeout(300);
  var r9 = await page.evaluate(function () { APP.tapOct(); var t = APP.state.trips[APP.state.trips.length - 1]; return { kind: t.kind, b: document.getElementById('oct-bubble').textContent, line: APP.tapLine() }; });
  ok(r9.kind === 'empty' && r9.b === '응?' && r9.line === null, "빈 차례 뒤 톡 → '응?' (그 차례는 아무것도 쓰지 않았다)");
  reportErrors(s.bag, 'T');
  await s.ctx.close();
  await scenarioTapFit(browser);
  await scenarioAwakeMore(browser);
}
/* T-3. 깨어 있는 틈 더 (검증 11-08): 창 · 숨은 탭 · 장면을 아래로 내려 둔 동안 멈춤 → 돌아오면 적어도 틈만큼 · 그동안 초대 → 다음 차례 · 졸림은 25 s 까지 ·
   새로고침은 이 탭의 남은 틈을 이어 받는다 (sessionStorage, 게임 기록엔 없음) · 다른 탭이 차례를 끝내면 앞 낮잠에 자던 이 탭 문어도 깨어 같은 틈 */
async function scenarioAwakeMore(browser) {
  console.log('\n== T-3. 깨어 있는 틈: 멈춤 · 초대 · 졸림 25 s · 새로고침 · 두 탭 (검증 11-08)');
  var s = await newPage(browser, 'ok', [{ content: "window.__ppolAwakeMs = 6000; window.__ppolTest = window.__ppolTest || { forceKind: 'out' };" }, { content: TAP_SPY }]);
  var page = s.page;
  await page.clock.install({ time: new Date(2026, 10, 8, 14, 0, 0) });   /* 낮 14시 · 시간은 그대로 흐른다 */
  await page.goto(INDEX + '?dev=0');
  await nameOct(page, '틈문어');
  function sleeps(pg) { return (pg || page).evaluate(function () { return window.__aud.filter(function (a) { return a.n === 'state' && a.d.state === 'sleep'; }).length; }); }
  function asleep(pg, ms) { return (pg || page).waitForFunction(function () { return APP.oct.state === 'sleep'; }, null, { timeout: ms || 60000 }).then(function () { return true; }, function () { return false; }); }
  async function bringBack(pg) { pg = pg || page; await pg.click('#btn-go'); await skipAway(pg); await waitIdle(pg, 90000); }
  /* 1. 앨범이 열린 동안 멈춤 */
  await bringBack();
  var p0 = await page.evaluate(function () { return APP.restPhase(); });
  await page.click('#btn-album'); await page.waitForSelector('#album-sheet[open]');
  await page.waitForTimeout(8000);
  var p1 = await page.evaluate(function () { return { phase: APP.restPhase(), oct: APP.oct.state, rest: APP.rest }; }), n1 = await sleeps();
  await page.click('#al-close'); await page.waitForSelector('#album-sheet[open]', { state: 'hidden' });
  var t1 = Date.now(), z1 = await asleep(), dt1 = Date.now() - t1, n2 = await sleeps();
  ok(p0 === 'awake' && p1.phase === 'awake' && p1.oct !== 'sleep' && n1 === 0, '앨범이 열린 8 s (틈 6 s 보다 김) 동안 틈이 줄지 않는다 ' + JSON.stringify(p1));
  ok(z1 && dt1 >= 5000 && n2 === 1, '앨범을 닫으면 적어도 틈만큼 (6 s) 더 깨어 있다가 잠 훅 한 번 (' + dt1 + ' ms · ' + n2 + ')');
  /* 2. 탭이 숨은 동안 멈춤 */
  await bringBack();
  await page.evaluate(function () { Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return true; } }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return 'hidden'; } }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(8000);
  var h1 = await page.evaluate(function () { return { phase: APP.restPhase(), oct: APP.oct.state }; }), hn1 = await sleeps();
  var t2 = Date.now();
  await page.evaluate(function () { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
  var z2 = await asleep(), dt2 = Date.now() - t2, hn2 = await sleeps();
  ok(h1.phase === 'awake' && h1.oct !== 'sleep' && hn1 === 1, '탭이 숨은 8 s 동안 틈이 줄지 않는다 ' + JSON.stringify(h1));
  ok(z2 && dt2 >= 5000 && hn2 === 2, '다시 보이면 적어도 틈만큼 깨어 있다가 잠 훅 한 번 더 (' + dt2 + ' ms · ' + hn2 + ')');
  /* 3. 로그를 읽으려고 장면을 아래로 내려 둔 동안 멈춤 */
  await bringBack();
  await page.evaluate(function () { document.body.style.paddingBottom = '3000px'; var r = document.getElementById('scene').getBoundingClientRect(); window.scrollTo(0, window.scrollY + r.bottom + 10); });
  await page.waitForTimeout(8000);
  var c1 = await page.evaluate(function () { return { phase: APP.restPhase(), oct: APP.oct.state, sceneBottom: Math.round(document.getElementById('scene').getBoundingClientRect().bottom) }; }), cn1 = await sleeps();
  await page.evaluate(function () { window.scrollTo(0, 0); document.body.style.paddingBottom = ''; });
  var z3 = await asleep(), cn2 = await sleeps();
  ok(c1.phase === 'awake' && c1.oct !== 'sleep' && c1.sceneBottom <= 0 && cn1 === 2 && z3 && cn2 === 3, '장면을 아래로 내려 둔 8 s 동안 틈이 줄지 않고, 다시 올려 보면 이어 센 뒤 잠 ' + JSON.stringify(c1));
  /* 4. 틈 안에서 초대 → 다음 차례가 바로 · 틈은 걷힘 · 그 차례 뒤 새 틈 · 끊긴 틈은 잠 훅을 내지 않는다 */
  await bringBack();
  var w0 = await page.evaluate(function () { return { phase: APP.restPhase(), n: APP.state.trips.length }; });
  await page.waitForTimeout(1000);
  await page.click('#btn-go'); await page.waitForSelector('#btn-go.away', { timeout: 10000 });
  var w1 = await page.evaluate(function () { return { n: APP.state.trips.length, saved: APP.state.octopus.state, rest: APP.rest }; });
  await skipAway(page); await waitIdle(page, 90000);
  var w2 = await page.evaluate(function () { return APP.restPhase(); }), wn = await sleeps();
  ok(w0.phase === 'awake' && w1.n === w0.n + 1 && w1.rest === null && w1.saved === 'idle', '틈 안에서 초대: 다음 차례가 바로 · 틈은 걷힘 · 저장은 깬 상태 ' + JSON.stringify(w1));
  ok(w2 === 'awake' && wn === 3, '그 차례 뒤엔 새 틈 · 끊긴 틈은 잠 훅을 내지 않는다 (' + w2 + ' · 잠 훅 ' + wn + ')');
  /* 5. 졸림으로 마무리한 차례도 잠깐 깨어 있다 — 틈은 25 s 까지 (훅이 60 s 여도) */
  await page.evaluate(function () { window.__ppolAwakeMs = 60000; });
  await page.waitForTimeout(1000);
  ok(await page.evaluate(function () { return APP.importEvents(JSON.stringify([{ type: 'stay_home', t: 0, activity: 'nap', line: '담요 속에서 낮잠 잤어' }, { type: 'wrap_up', t: 1500, reaction: '졸림', line: '눈이 감겨' }])); }), '졸림 집 차례 재생 시작');
  await skipAway(page); await waitIdle(page, 90000);
  var zz = await page.evaluate(function () { return { phase: APP.restPhase(), rest: APP.rest, oct: APP.oct.state }; });
  ok(zz.phase === 'awake' && zz.rest && zz.rest.left > 0 && zz.rest.left <= 25000 && zz.oct !== 'sleep', '졸림으로 마무리한 차례 뒤에도 깨어 있는 틈 — 25 s 까지 (훅 60 s): ' + JSON.stringify(zz));
  /* 6. 새로고침: 이 탭의 남은 틈을 이어 받는다 (앨범으로 멈췄던 만큼) — sessionStorage · 읽으면 지움 · 게임 기록엔 없음 */
  await page.waitForTimeout(1000);
  await bringBack();
  await page.click('#btn-album'); await page.waitForSelector('#album-sheet[open]');
  await page.waitForTimeout(12000);
  await page.click('#al-close'); await page.waitForSelector('#album-sheet[open]', { state: 'hidden' });
  var b6 = await page.evaluate(function () { var t = APP.state.trips[APP.state.trips.length - 1]; return { left: APP.rest ? APP.rest.left : -1, clock: 60000 - (Date.now() - t.endedAt) }; });
  await page.addInitScript({ content: 'window.__ppolAwakeMs = 60000;' });
  await page.reload(); await waitIdle(page); await page.waitForTimeout(300);
  var r6 = await page.evaluate(function () { var g = JSON.parse(localStorage.getItem('ppolppol_v2') || '{}'), t = g.trips[g.trips.length - 1]; return { phase: APP.restPhase(), left: APP.rest ? APP.rest.left : -1, clock: 60000 - (Date.now() - t.endedAt), kept: sessionStorage.getItem('ppolppol_rest'), inSave: /"left"|"rest"/.test(JSON.stringify(g.octopus)) }; });
  ok(r6.phase === 'awake' && r6.left > r6.clock + 5000 && Math.abs(r6.left - b6.left) < 5000 && r6.kept === null && !r6.inSave, '틈 안에 새로고침: 앨범으로 멈췄던 만큼 남은 틈을 이어 받는다 (sessionStorage · 읽으면 지움 · 게임 기록엔 없음) ' + JSON.stringify({ before: b6, after: r6 }));
  /* 7. 두 탭: 이 탭(B) 문어는 앞 낮잠에 자는 중 → 다른 탭(A)이 차례를 끝내면 B 문어도 담요에서 깨어 그 틈 · B 에서 톡하면 A 차례의 한 줄 */
  await page.evaluate(function () { window.__ppolAwakeMs = 1500; });
  await page.waitForTimeout(1000);
  await bringBack();
  var bz = await asleep(page, 60000);
  await page.evaluate(function () { window.__ppolAwakeMs = 30000; });
  var nowB = await page.evaluate(function () { return Date.now(); });
  var A = await s.ctx.newPage(); watchErrors(A, s.bag);
  await A.clock.install({ time: new Date(nowB) });   /* 두 탭이 같은 시계 (끝난 시각을 서로 잰다) */
  await A.addInitScript({ content: "window.__ppolTest = { forceKind: 'out' };" });
  await routeWiki(A, 'ok');
  await A.goto(INDEX + '?dev=0'); await A.waitForSelector('#btn-go'); await A.waitForTimeout(500);
  await bringBack(A);
  var tw = await page.waitForFunction(function () { return APP.restPhase() === 'awake' && APP.oct.state !== 'sleep'; }, null, { timeout: 15000 }).then(function () { return true; }, function () { return false; });
  var r7 = await page.evaluate(function () { var L = APP.tapLine(); APP.tapOct(); var b = document.getElementById('oct-bubble'); return { phase: APP.restPhase(), oct: APP.oct.state, anchor: APP.oct.anchor, rest: APP.rest, line: L && L.text, b: b.hidden ? '' : b.textContent, last: APP.state.trips[APP.state.trips.length - 1].id }; });
  ok(bz && tw && r7.line && r7.b === r7.line && r7.rest && r7.rest.id === r7.last, '두 탭: 자던 이 탭 문어도 다른 탭이 끝낸 차례 뒤 담요에서 깨어 있다 · 톡 → 그 차례 한 줄 ' + JSON.stringify(r7));
  await A.close();
  reportErrors(s.bag, 'T-3');
  await s.ctx.close();
}
/* T-2. 말풍선 맞추기 (3D): 폰 세 폭 × 두 테마 × 앵커 여섯 × 줄 셋 — 풍선이 장면 칸 안 4px 안쪽에 · 많이 내려오면 꼬리 없음 */
async function scenarioTapFit(browser) {
  console.log('\n== T-2. 장면 말풍선 맞추기 (3D · 320 / 360 / 412 · 픽셀 · 시스템 · 라이트 / 다크)');
  var LINES = ['테셀레이션 보다가 뫼비우스 띠로 넘어갔어', Array.from('ㅋㅋ 이건 좀 웃겼어 그런데 다음엔 바다 쪽으로 가 볼래').slice(0, 24).join('') + '…', '처음 가 본 데가 있었어. 다리가 아직 들썩거려 그리고 또 갈래'];
  var ANCH = ['window', 'center', 'crate', 'blanket', 'board', 'door'], VPS = [[320, 568], [360, 740], [412, 915]], bad = [], n = 0, tailBad = 0, slid = 0, sizeBad = [];
  for (var vi = 0; vi < VPS.length; vi++) {
    var vp = VPS[vi];
    for (var scheme of (vi === 0 ? ['light', 'dark'] : ['light'])) {
      var ctx = await browser.newContext({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: 1, locale: 'ko-KR', colorScheme: scheme });
      await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
      var page = await ctx.newPage(), bag = []; bag.ignored = []; watchErrors(page, bag);
      await routeWiki(page, 'ok');
      await page.goto(INDEX + '?dev=0'); await nameOct(page, '풍선');
      await page.evaluate(function () { APP.state.room.lantern = 8; APP.renderScene(); APP.walkTo = APP.walkTo; });
      for (var theme of ['pixel', 'system']) {
        await page.evaluate(function (f) { document.documentElement.setAttribute('data-font', f); }, theme);
        for (var a of ANCH) for (var li = 0; li < LINES.length; li++) {
          var r = await page.evaluate(function (o) {
            return new Promise(function (res) {
              APP.scene.jumpTo(o.a); APP.say(o.t, 'say', 8000);
              setTimeout(function () { requestAnimationFrame(function () { requestAnimationFrame(function () {
                var b = document.getElementById('oct-bubble'), s = document.getElementById('scene').getBoundingClientRect(), r = b.getBoundingClientRect(), dy = parseFloat(b.style.getPropertyValue('--bub-dy')) || 0;
                var cs = getComputedStyle(b); res({ l: r.left - s.left, r: s.right - r.right, t: r.top - s.top, b: s.bottom - r.bottom, w: Math.round(r.width), h: Math.round(r.height), dy: dy, tail: b.getAttribute('data-tail'), hidden: b.hidden, sw: s.width, fs: cs.fontSize, ff: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(), lh: parseFloat(cs.lineHeight) || 0, bt: parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth) + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), dpr: window.devicePixelRatio || 1 });
              }); }); }, 520);   /* 순간이동 뒤 5 Hz 다시 맞추기가 두 번 돈 다음 (바쁜 기계에선 첫 프레임이 옛 자리를 잴 수 있다) */
            });
          }, { a: a, t: LINES[li] });
          n++;
          if (r.hidden || r.l < 3.5 || r.r < 3.5 || r.t < 3.5 || r.b < 0) bad.push(vp[0] + 'x' + vp[1] + ' ' + scheme + ' ' + theme + ' ' + a + ' L' + li + ' ' + JSON.stringify(r));
          if (r.dy) slid++;
          /* 11-15 갈래 H (주인: 말풍선이 화면을 가린다) → 5차 (주인: 글자 조금 키움): 폭은 장면의 60% (150~220px) · 픽셀은 Galmuri11 을 기기 px 에 맞춘 약 17px
             (눈금 12 × 정수 n / 배율 — index.html 머리 스크립트의 --bub-fs, 배율 1 이면 12px) · 줄 높이 1.5 · 24+… 줄은 세 줄 안 */
          var capW = Math.max(150, Math.min(220, Math.floor(r.sw * 0.6))), bubFs = (function (v) { return v > 17 * 1.35 ? 17 : v; })(Math.ceil(12 * Math.max(1, Math.ceil(17 * r.dpr / 12 - 1e-6)) / r.dpr * 64) / 64);   /* 11-24 js/fs-snap.js 그대로 (17 px 밑으로 안 내려감 · 다음 눈금이 너무 크면 17) */
          if (r.w > capW + 0.5) sizeBad.push(vp[0] + ' ' + theme + ' ' + a + ' L' + li + ' w ' + r.w + ' > ' + capW);
          if (theme === 'pixel' && (Math.abs(parseFloat(r.fs) - bubFs) > 0.01 || r.ff !== 'Galmuri11' || Math.abs(r.lh - bubFs * 1.5) > 0.6)) sizeBad.push(vp[0] + ' pixel font ' + r.fs + ' ' + r.ff + ' ' + r.lh + ' (바람 ' + bubFs + ')');
          if (li === 1 && r.lh && Math.round((r.h - r.bt) / r.lh) > 3) sizeBad.push(vp[0] + ' ' + theme + ' ' + a + ' lines ' + Math.round((r.h - r.bt) / r.lh));
          if (theme === 'pixel' && ((r.dy > 12) !== (r.tail === 'off'))) tailBad++;
          var shot = (vp[0] === 320 && theme === 'pixel' && a === 'board' && li === 0 && scheme === 'light') ? 'fit-board-320x568-pixel.png'
            : (vp[0] === 320 && theme === 'system' && a === 'door' && li === 1 && scheme === 'light') ? 'fit-door-320-system.png'
            : (vp[0] === 412 && theme === 'pixel' && a === 'blanket' && li === 2) ? 'fit-blanket-412-pixel.png'
            : (vp[0] === 320 && theme === 'pixel' && a === 'board' && li === 2 && scheme === 'dark') ? 'fit-board-320x568-pixel-dark.png' : null;
          if (shot) await page.screenshot({ path: path.join(SHOTS, shot) });
        }
      }
      ok(!bag.length, '[T-2 ' + vp.join('x') + ' ' + scheme + '] 페이지 에러 0' + (bag.length ? ': ' + bag.join(' | ') : ''));
      await ctx.close();
    }
  }
  /* 11-15 (UI 점검): 폰 배율 2.625 · 3 — 말풍선 줄은 왼쪽 맞춤이고 줄마다 시작이 기기 px 정수 (가운데 맞춤은 .47 ~ .73 기기 px 에서 시작해 흐렸다) */
  for (var dp of [2.625, 3]) {
    var ctxD = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: dp, locale: 'ko-KR', colorScheme: 'light' });
    await ctxD.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
    var pd = await ctxD.newPage(), bagD = []; bagD.ignored = []; watchErrors(pd, bagD);
    await routeWiki(pd, 'ok'); await pd.goto(INDEX + '?dev=0'); await nameOct(pd, '풍선');
    var offD = [];
    for (var aD of ['window', 'center', 'door']) for (var lD = 0; lD < LINES.length; lD++) {
      var rD = await pd.evaluate(function (o) {
        return new Promise(function (res) {
          APP.scene.jumpTo(o.a); APP.say(o.t, 'say', 8000);
          setTimeout(function () { requestAnimationFrame(function () {
            var b = document.getElementById('oct-bubble'), d = window.devicePixelRatio, rg = document.createRange(); rg.selectNodeContents(b);
            var ls = {}; Array.prototype.forEach.call(rg.getClientRects(), function (q) { var k = Math.round(q.top); if (!(k in ls) || q.left < ls[k]) ls[k] = q.left; });
            res({ align: getComputedStyle(b).textAlign, frac: Object.keys(ls).map(function (k) { var v = ls[k] * d; return Math.abs(v - Math.round(v)); }) });
          }); }, 520);
        });
      }, { a: aD, t: LINES[lD] });
      var worst = Math.max.apply(null, rD.frac.concat([0]));
      if (rD.align !== 'left' || worst > 0.02) offD.push(aD + ' L' + lD + ' ' + rD.align + ' ' + worst.toFixed(3));
    }
    ok(!offD.length && !bagD.length, '[T-2 360x740 @' + dp + '] 말풍선 줄은 왼쪽 맞춤 · 줄 시작이 기기 px 정수 (0.02 안)' + (offD.length ? ': ' + offD.slice(0, 4).join(' | ') : '') + (bagD.length ? ' · 에러 ' + bagD.join(' | ') : ''));
    await ctxD.close();
  }
  console.log('   배치 ' + n + '곳 · 아래로 민 것 ' + slid + (bad.length ? ' · 밖: ' + bad.slice(0, 4).join(' | ') : ''));
  ok(n >= 140 && bad.length === 0, '말풍선이 장면 칸 안 (가장자리 4px 안쪽 — 위 · 옆 · 아래) · 폰 세 폭 · 두 테마 · 앵커 여섯 · 22자 · 24+… · 40자 (' + n + '곳, 밖 ' + bad.length + ')');
  ok(tailBad === 0, '픽셀 꼬리는 12px 넘게 내려왔을 때만 뺀다 (' + tailBad + ')');
  ok(sizeBad.length === 0, '11-15 5차 말풍선: 폭 ≤ 장면의 60% (150~220px) · 픽셀 Galmuri11 기기 px 맞춤 (약 17px, 줄 1.5) · 24+… 줄은 세 줄 안 (' + n + '곳' + (sizeBad.length ? ', 어긋남 ' + sizeBad.length + ': ' + sizeBad.slice(0, 4).join(' | ') : '') + ')');
}
/* K. 데려오기: 기록은 안 데려온 것과 바이트 하나까지 같다 · 짧은 귀가(문 · 토스트 · 등불)가 보인다 · 두 번 눌러도 그대로 · 모션 줄이기 */
async function scenarioBringBack(browser) {
  console.log('\n== K. 다녀오는 중… 을 눌러 데려오기: 같은 기록 · 짧은 귀가 · 그 뒤 깨어 있는 틈 (주인 11-08)');
  var DAY = '2026-11-05';
  async function run(mode) {   /* mode: 'watch' 끝까지 · 'bring' 누를 수 있게 되자마자 데려오기 · 'reduce' 모션 줄이기 + 데려오기 */
    var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: 'ko-KR', colorScheme: 'light', reducedMotion: mode === 'reduce' ? 'reduce' : 'no-preference' });
    await ctx.addInitScript({ content: "window.__ppolAwakeMs = 3000; window.__ppolTest = { forceKind: 'out', today: '" + DAY + "' };" });
    await ctx.addInitScript({ content: TAP_SPY });
    var page = await ctx.newPage(), bag = []; bag.ignored = []; watchErrors(page, bag);
    await page.clock.install({ time: new Date(2026, 10, 5, 14, 0, 0) });   /* 같은 시각에 계획 (시각 → 반응) */
    await routeWiki(page, 'ok');
    await page.goto(INDEX + '?dev=0' + (mode === 'watch' ? '&slow=0.2' : '')); await nameOct(page, '데려와');
    await page.evaluate(function () {
      window.__tl = []; window.__fly = 0; var t0 = performance.now();
      new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (x) { if (x.classList && x.classList.contains('album-fly')) window.__fly++; }); }); }).observe(document.getElementById('scene'), { childList: true, subtree: true });
      document.getElementById('btn-go').addEventListener('click', function () { window.__tl.push({ k: 'click', t: performance.now() - t0, fr: window.__fr | 0, away: document.getElementById('btn-go').classList.contains('away') }); }, true);
      new MutationObserver(function () { window.__tl.push({ k: 'flip', t: performance.now() - t0, away: document.getElementById('btn-go').classList.contains('away') }); }).observe(document.getElementById('btn-go'), { attributes: true, attributeFilter: ['class'] });
      window.__retFrames = 0; window.__fr = 0; (function fr() { window.__fr++; if (APP.ceremony === 'return') window.__retFrames++; requestAnimationFrame(fr); })();   /* __fr = 그린 프레임 수 (11-14: 귀가 시작을 벽시계 대신 프레임으로 잰다) */
      (function tick() { var tst = document.getElementById('toast'), pip = document.querySelector('#pips .pip.on'); window.__tl.push({ k: 'tick', t: performance.now() - t0, fr: window.__fr | 0, cer: APP.ceremony, toast: tst && tst.classList.contains('show') ? tst.textContent : '', pip: !!pip, away: document.getElementById('btn-go').classList.contains('away'), oct: APP.oct.state }); if (window.__tl.length < 3000) setTimeout(tick, 25); })();
    });
    await waitIdle(page);   /* 11-14 (게이트): 이름 창이 막 닫힌 뒤 SHEET_SETTLE 안의 누름은 큰 버튼이 받지 않는다 (미용실 갈래 E1 = P1 — 두 번 톡의 둘째) → APP.goResting 이 풀릴 때까지 */
    await page.click('#btn-go');
    var dbl = null;
    if (mode !== 'watch') {
      await page.waitForSelector('#btn-go.can-skip', { timeout: 10000 });
      await page.waitForFunction(function () { return APP.scene.ceremony() === '' && APP.oct.state === 'away'; }, null, { timeout: 15000, polling: 50 }).catch(function () {});   /* 나간 뒤 (바깥) */
      if (mode === 'reduce') {
        /* 모션 줄이기: 귀가가 한 프레임이라 두 번 톡의 둘째는 버튼이 '뽈뽈 다녀와' 로 돌아온 뒤에 온다 → 새 산책이 되면 안 된다 (둘째 톡 = 돌아온 바로 그때, 페이지 안에서) */
        dbl = await page.evaluate(function () { return new Promise(function (res) {
          var go = document.getElementById('btn-go'), n0 = APP.state.trips.length, t0 = performance.now(), second = -1;
          var mo = new MutationObserver(function () { if (second < 0 && !go.classList.contains('away')) { second = performance.now() - t0; go.click(); } });
          mo.observe(go, { attributes: true, attributeFilter: ['class'] });
          go.click();
          setTimeout(function () { mo.disconnect(); res({ n0: n0, n: APP.state.trips.length, second: Math.round(second), away: go.classList.contains('away') }); }, 1500);
        }); });
      } else {
        await page.click('#btn-go');
        await page.waitForFunction(function () { return APP.ceremony === 'return'; }, null, { timeout: 4000, polling: 20 }).catch(function () {});
        await page.evaluate(function () { document.getElementById('btn-go').click(); });   /* 귀가 중 한 번 더 */
      }
    }
    await waitIdle(page, 90000); await page.waitForTimeout(300);
    var out = await page.evaluate(function () {
      var S = JSON.parse(JSON.stringify(APP.state)), t = S.trips[S.trips.length - 1];
      delete t.startedAt; delete t.endedAt;
      S.room.souvenirs.forEach(function (x) { delete x.at; }); S.curiosityNotes.forEach(function (x) { delete x.at; });
      var o = S.octopus;
      return { trip: t, room: S.room, oct: { trips: o.trips, invites: o.invites, days: o.days, affinity: o.affinity, visits: o.visits, state: o.state }, notes: S.notes, cn: S.curiosityNotes, ntrips: S.trips.length,
        tl: window.__tl, fly: window.__fly, retFrames: window.__retFrames, phase: APP.restPhase(), octNow: APP.oct.state, rows: [].map.call(document.querySelectorAll('#log .lrow .ltool'), function (x) { return x.textContent; }),
        roomRow: [].filter.call(document.querySelectorAll('#log .lrow'), function (r) { return r.querySelector('.ltool').textContent === '방'; }).map(function (r) { return { text: r.querySelector('.ltext').textContent, expr: r.dataset.expr || '' }; }),
        sleeps: window.__aud.filter(function (a) { return a.n === 'state' && a.d.state === 'sleep'; }).length };
    });
    out.page = page; out.ctx = ctx; out.bag = bag; out.dbl = dbl;
    return out;
  }
  var A = await run('watch'), Bq = await run('bring');
  function same(x, y) { return JSON.stringify(x) === JSON.stringify(y); }
  ok(A.trip.kind === 'out' && same(A.trip, Bq.trip), '데려와도 산책 기록은 같다 (시작 · 끝 시각만 빼고 바이트 그대로)' + (same(A.trip, Bq.trip) ? '' : ' — ' + JSON.stringify(A.trip).slice(0, 120) + ' vs ' + JSON.stringify(Bq.trip).slice(0, 120)));
  ok(same(A.room, Bq.room) && same(A.oct, Bq.oct) && same(A.notes, Bq.notes) && same(A.cn, Bq.cn) && A.ntrips === Bq.ntrips && A.ntrips === 1, '데려와도 방 · 등불 · 기념품 · 방문 · 취향 · 메모 · 호기심 메모가 같다');
  /* 데려온 쪽의 시간표 (누른 순간부터) */
  var tl = Bq.tl, clicks = tl.filter(function (x) { return x.k === 'click' && x.away; }), c0 = clicks.length ? clicks[0].t : 0;
  function first(f) { for (var i = 0; i < tl.length; i++) if (tl[i].k === 'tick' && tl[i].t >= c0 && f(tl[i])) return Math.round(tl[i].t - c0); return -1; }
  var c0f = clicks.length ? clicks[0].fr : 0;
  function firstF(f) { for (var i = 0; i < tl.length; i++) if (tl[i].k === 'tick' && tl[i].t >= c0 && f(tl[i])) return tl[i].fr - c0f; return -1; }   /* 누른 뒤 그 일이 보일 때까지 그린 프레임 수 */
  var fRet = firstF(function (x) { return x.cer === 'return'; });
  var tRet = first(function (x) { return x.cer === 'return'; }), tToast = first(function (x) { return /돌아왔어 · .*포스터 1/.test(x.toast); })   /* 12-01 (주인): 새 포스터 알림은 귀가 요약 한 장 ('<이름>가 돌아왔어 · 등불 +1 · … 포스터 1') 에 합쳤다 — 등불 칸 뒤에 뜬다 */, tPip = first(function (x) { return x.pip; }), tDone = (function () { for (var i = 0; i < tl.length; i++) if (tl[i].k === 'flip' && tl[i].t >= c0 && !tl[i].away) return Math.round(tl[i].t - c0); return -1; })();
  console.log('   데려오기 시간표 (ms, 누른 뒤): 귀가 ' + tRet + ' · 토스트 ' + tToast + ' · 등불 ' + tPip + ' · 버튼 ' + tDone + ' · 누름 ' + clicks.length);
  ok(clicks.length >= 2, '나가 있는 동안 두 번 눌렀다 (데려오기 + 귀가 중 한 번 더)');
  /* 폰(60 fps)에선 귀가 ≈ 0.7 s · 토스트 ≈ 1 s · 버튼 ≈ 2 s. 헤드리스 소프트웨어 GL · 다른 일로 바쁜 기계에선 프레임과 타이머가 늦어(장면 dt 상한 0.1 s) 벽시계로는 몇 배까지 늘어난다 →
     짧은 귀가인지는 프레임 수로 (긴 귀가 = 길 · 계단 · 현관 ≈ 8 s 장면 시간 = 80 프레임 넘게, 짧은 귀가 ≈ 0.7 s = 7~45 프레임), 벽시계는 순서와 넉넉한 상한만 */
  /* 11-14 (CI 스모크 K, 4313 ms 로 한 번 빨강): '곧' 은 프레임으로 잰다 — 폰(60 fps)에선 귀가 시작 ≈ 0.7 s ≈ 42 프레임, 느린 러너는 프레임이 띄엄띄엄이라
     벽시계로 몇 배가 된다. 데려오기가 안 되면 귀가는 산책이 다 끝난 뒤(장면 시간 수십 초 = 수백 프레임)라 90 프레임으로 가른다. 벽시계는 넉넉한 상한만 */
  ok(tRet >= 0 && fRet >= 0 && fRet <= 90 && tRet <= 30000, '누르면 곧 다락 문으로 귀가가 시작된다 (' + fRet + ' 프레임 · ' + tRet + ' ms)');   /* 11-23: '곧' 은 프레임 (fRet ≤ 90) 이 지킨다 — 러너가 누른 순간 10 ~ 18 s 멈춘 판이 셋 (37eb9b0 · db95288), 벽시계는 넉넉히 */
  /* 아래 한도: 짧은 귀가는 장면 시간 ≈ 0.55 s 이고 장면 dt 상한이 0.1 s 라 기계가 바빠도 5 프레임 넘게 걸린다 — 귀가 중 한 번 더 누른 게 의식을 감아 버리면 1~2 프레임 */
  ok(Bq.retFrames >= 5 && Bq.retFrames <= 45, '귀가 의식은 짧은 판 (다락 문 0.3 s 전환 + 문간에서 2배 걸음 — 길 · 계단 없음) · 귀가 중 한 번 더 눌러도 감기지 않는다: ' + Bq.retFrames + ' 프레임');
  /* 11-15 (CI K): 누른 순간 한 프레임이 느린 러너에선 5~6 s 멈춰 (로컬 1~3 s), 그 뒤 모든 벽시계가 밀렸다 — 귀가가 시작된 때부터 잰다.
     지키는 것은 그대로: 데려오면 짧은 귀가 (긴 귀가는 길 · 계단을 걸어 20 s 를 훌쩍 넘는다) */
  /* 11-23 (CI 37eb9b0 · 1f443c8): 소프트웨어 GL 러너가 3~6 fps 로 그리면 장면 시간 (dt 상한 0.1 s) 이 벽시계보다 느리게 흘러 짧은 귀가도 토스트 14.6 s · 버튼 18 s 가 된다
     (같은 기계에서 552fe54 와 프레임 · 콜 수 같음 — 코드가 느려진 것 아님). '짧은 판' 은 위의 retFrames (5~45) 가 지킨다 — 벽시계는 순서와 넉넉한 상한만 (db95288: 토스트 25.7 s → 60 s · 버튼 70 s) */
  ok(tToast > tRet && tToast - tRet <= 60000 && tPip >= 0 && tToast >= tPip, "짧은 귀가 → 등불 칸 → 귀가 요약 한 장 '… 돌아왔어 · … 포스터 1' (귀가 시작부터 등불 " + (tPip - tRet) + ' · 요약 ' + (tToast - tRet) + ' ms)');
  ok(tDone >= tPip && tDone - tRet <= 70000, '버튼은 짧은 귀가 뒤 돌아온다 (귀가 시작부터 ' + (tDone - tRet) + ' ms · 귀가 중 한 번 더 눌러도 새 산책 없음: 차례 ' + Bq.ntrips + ')');
  ok(Bq.fly >= 1 && Bq.phase === 'awake' && Bq.sleeps === 0, '포스터가 앨범으로 날아가고 · 문어는 깨어 있다 (잠 훅 아직 0 · ' + Bq.phase + ')');
  ok(Bq.roomRow.length === 1 && Bq.roomRow[0].text === '창턱에 이끼 화분이 놓였어' && !Bq.roomRow[0].expr, "데려와도 '방' 줄 — 집 목소리 사실 문장, 문어 초상 없음 (" + JSON.stringify(Bq.roomRow) + ')');
  var sl = await Bq.page.waitForFunction(function () { return window.__aud.filter(function (a) { return a.n === 'state' && a.d.state === 'sleep'; }).length >= 1; }, null, { timeout: 45000 }).then(function () { return true; }, function () { return false; });
  await Bq.page.waitForTimeout(800);
  var nSleep = await Bq.page.evaluate(function () { return window.__aud.filter(function (a) { return a.n === 'state' && a.d.state === 'sleep'; }).length; });
  ok(sl && nSleep === 1, '틈이 끝나면 잠 훅 한 번 (' + nSleep + ')');
  [A, Bq].forEach(function (x, i) { ok(!x.bag.length, '[K ' + (i ? '데려옴' : '끝까지') + '] 페이지 에러 0' + (x.bag.length ? ': ' + x.bag.join(' | ') : '')); });
  await A.ctx.close(); await Bq.ctx.close();
  /* 모션 줄이기: 날아가지 않아도 토스트 · 등불 칸 · 방 줄은 보인다 */
  var R = await run('reduce');
  var toastR = R.tl.some(function (x) { return x.k === 'tick' && /돌아왔어 · .*포스터 1/.test(x.toast); }), pipR = R.tl.some(function (x) { return x.k === 'tick' && x.pip; });   /* 12-01: 토스트 = 귀가 요약 한 장 */
  ok(R.fly === 0 && toastR && pipR && R.roomRow.length === 1, "모션 줄이기 + 데려오기: 앨범으로 날지 않지만 토스트 · 등불 칸 · '방' 줄은 보인다 (fly " + R.fly + ' · 요약 ' + toastR + ' · 등불 ' + pipR + ' · 방 줄 ' + R.roomRow.length + ' · 기록 ' + R.tl.length + ')');   /* 12-09: CI 에서 한 번 빨강 (로컬 통과) — 어느 것이 빠졌는지 보이게 */
  ok(R.dbl && R.dbl.second >= 0 && R.dbl.second < 900 && R.dbl.n === R.dbl.n0 && !R.dbl.away && R.ntrips === 1, '모션 줄이기 + 두 번 톡: 둘째 톡(버튼이 돌아온 바로 그때)은 새 산책이 되지 않는다 ' + JSON.stringify(R.dbl));
  ok(!R.bag.length, '[K 모션 줄이기] 페이지 에러 0' + (R.bag.length ? ': ' + R.bag.join(' | ') : ''));
  await R.ctx.close();
  /* 모델(MCP) 차례를 데려와도 기록은 같다 */
  var EV = [{ type: 'depart', t: 0, hint: '' }, { type: 'peek', t: 1000, target: { kind: 'room', id: 'hat' }, status: 'builtin', ms: 3000, aside: '챙이 넓네' }, { type: 'peek', t: 2000, target: { kind: 'room', id: 'shell' }, status: 'builtin', ms: 2000 }, { type: 'return', t: 3000, reason: 'enough' }, { type: 'remember', t: 3500, stopIdx: 1, line: '조개 줄무늬를 셌어' }, { type: 'hang_poster', t: 4000 }, { type: 'wrap_up', t: 4500, reaction: '덤덤', line: '조용히 다녀왔어' }];
  async function model(bring) {   /* bring: false 끝까지 (빠르게) · true 나가자마자 데려오기 · 'returning' 길을 걸어 오는 중에 데려오기 (보통 속도) */
    var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: 'ko-KR' });
    await ctx.addInitScript({ content: "window.__ppolAwakeMs = 0; window.__ppolTest = { today: '" + DAY + "' };" });
    var page = await ctx.newPage(), bag = []; bag.ignored = []; watchErrors(page, bag);
    await page.clock.install({ time: new Date(2026, 10, 5, 14, 0, 0) });
    await routeWiki(page, 'ok');
    await page.goto(INDEX + '?dev=0' + (bring ? '' : '&slow=0.2')); await nameOct(page, '데려와');
    await page.evaluate(function (e) { APP.importEvents(e); }, EV);
    var rp = null;
    if (bring === true) await skipAway(page);
    if (bring === 'returning') rp = await page.evaluate(function () { return new Promise(function (res) {
      /* 바깥 길에서 집으로 걸어 오는 중 (귀가 의식 · 바깥 · 문어가 보임)에 큰 버튼 — 프레임마다 문어 자리 · 귀가 의식 프레임 수 */
      var go = document.getElementById('btn-go'), log = [], pressed = false, frames = 0, t0 = performance.now();
      (function f() {
        var m = APP.scene.motion ? APP.scene.motion() : {};
        if (!pressed && APP.ceremony === 'return' && m.place === 'exterior' && m.octVisible) { pressed = true; go.click(); }
        if (pressed) { var k = APP.oct.anchor + '/' + APP.oct.state + '/' + m.place; if (log[log.length - 1] !== k) log.push(k); if (APP.ceremony === 'return') frames++; }
        if (pressed && !go.classList.contains('away')) { res({ log: log, frames: frames }); return; }
        if (performance.now() - t0 > 150000) { res({ timeout: true, pressed: pressed, log: log.slice(-6) }); return; }
        requestAnimationFrame(f);
      })();
    }); });
    await waitIdle(page, 90000); await page.waitForTimeout(200);
    var t = await page.evaluate(function () { var S = JSON.parse(JSON.stringify(APP.state)), t = S.trips[S.trips.length - 1]; delete t.startedAt; delete t.endedAt; return { t: t, lantern: S.room.lantern, visits: S.octopus.visits }; });
    await ctx.close();
    return { r: t, bag: bag, rp: rp };
  }
  var M1 = await model(false), M2 = await model(true), M3 = await model('returning');
  ok(M1.r.t.by === 'mcp' && same(M1.r, M2.r), '모델 차례를 데려와도 기록이 같다 (큰 버튼은 모델에게 아무것도 보내지 않는다 — 보이는 속도만)');
  var rl = (M3.rp && M3.rp.log) || [], atDoor = rl.some(function (x) { return /^door\/.*\/attic$/.test(x); }), atBoard = rl.some(function (x) { return /^board\//.test(x); });
  ok(M3.rp && !M3.rp.timeout && atDoor && !atBoard && M3.rp.frames >= 5 && M3.rp.frames <= 45, '길을 걸어 오는 중에 데려와도 자르지 않는다: 짧은 귀가로 다락 문에 들어와 문 앞 (보드 앞에 툭 나타나지 않음) · 귀가 ' + (M3.rp && M3.rp.frames) + ' 프레임 · ' + JSON.stringify(rl.slice(0, 6)));
  ok(same(M1.r, M3.r), '길을 걸어 오는 중에 데려와도 기록이 같다');
  ok(!M1.bag.length && !M2.bag.length && !M3.bag.length, '[K 모델] 페이지 에러 0' + (M3.bag.length ? ': ' + M3.bag.join(' | ') : ''));
}
/* ── O. 한 화면 배치 (주인 11-08: "문어 대사가 아래에 슥 뜨고 실제로는 방 움직이고 돌아다니는 쪽으로 … 화면이 반으로 나뉘어져있는 느낌인 게 불편해서") ──
   3D 일 때만 <html data-layout="one">: 장면이 창을 다 쓰고 상태 쪽지(위) · 큰 버튼(아래)이 그 위에 얹힌다. 오늘의 산책은 쪽지(#log-sheet — 단추 · Enter · Esc · 바깥 톡).
   쪽지를 닫아 둔 사이의 새 줄은 점(숫자 없음) + 한 줄 알림(남의 글 표시 data-raw 그대로), 열어 둔 동안엔 둘 다 없음. 혼잣말은 말풍선으로 보였으니 낭독기 한 줄(#say-live)만.
   대사 자리(#dlg-host — 개발 모드의 APP.dlgDemo, 플레이어 화면에선 아무것도 안 뜸). 3D 그림이 3 s 넘게 멈추면 위아래 배치(2D)로 되돌아가고 목록도 제자리로.
   플레이어 화면(?dev=0)은 스크롤이 없고, 저장 경고 띠가 떠도 그 높이만큼 장면이 줄어 스크롤이 안 생긴다. 네 화면 크기의 치수 · 증거 사진은 tools/layout-shots.js */
async function scenarioLayoutOne(browser) {
  console.log('\n== O. 한 화면 배치 (3D): 장면이 창을 다 씀 · 오늘의 산책 쪽지 · 새 줄 점 + 알림 · 대사 자리 · 3D 가 멈추면 위아래 배치 · 저장 경고 띠');
  var O = 'http://ppolppol.example', DAY1 = '2026-11-03', SPEED = 0.4;
  var HOOK = { content: "window.__ppolTest = window.__ppolTest || { today: '" + DAY1 + "', forceKind: 'out' };" };
  function layOf(pg) {
    return pg.evaluate(function () {
      function rc(id) { var e = document.getElementById(id); if (!e) return null; var r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; }
      function shown(id) { var e = document.getElementById(id); if (!e) return false; var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }
      var root = document.documentElement, log = document.getElementById('log'), bt = document.getElementById('btn-today'), t = document.getElementById('toast'), d = document.getElementById('log-sheet');
      var dot = bt && bt.querySelector('.ib-dot'), dh = document.getElementById('dlg-host'), w = document.getElementById('save-warn'), rows = log ? log.querySelectorAll('.lrow') : [];
      var last = rows.length ? rows[rows.length - 1].getBoundingClientRect() : null, lr = log ? log.getBoundingClientRect() : null;
      return { one: root.getAttribute('data-layout'), mode: APP.sceneMode, vw: innerWidth, vh: innerHeight, docW: root.scrollWidth, docH: root.scrollHeight,
        scene: rc('scene'), status: rc('status'), go: rc('btn-go'), stick: rc('stick'), sheetBox: rc('log-sheet'), host: rc('dlg-host'), warn: w && !w.hidden ? rc('save-warn') : null,
        logIn: log && log.parentNode.id, logShown: shown('log'), secShown: shown('log-sec'), today: !!bt && !bt.hidden && shown('btn-today'), hint: shown('hint-in'),
        dot: !!(dot && !dot.hidden), sr: (document.getElementById('today-new') || {}).textContent || '', sheet: !!(d && d.open),
        newest: !!(last && lr && last.top >= lr.top - 1 && last.bottom <= lr.bottom + 1),
        dlg: !!(dh && dh.classList.contains('show')), dlgOn: root.classList.contains('dlg-on'), dlgH: root.style.getPropertyValue('--dlg-h'), warnH: root.style.getPropertyValue('--warn-h'),
        toast: { show: t.classList.contains('show'), row: t.classList.contains('row'), ico: !!t.querySelector('svg.t-ico'), txt: (t.querySelector('.t-txt') || {}).textContent || '', all: t.textContent, box: rc('toast') },
        rows: rows.length, ae: document.activeElement && document.activeElement.id, say: (document.getElementById('say-live') || {}).textContent || '' };
    });
  }
  function apart(a, b) { return !a || !b || a.r <= b.x || b.r <= a.x || a.b <= b.y || b.b <= a.y; }
  function sheetShut(pg) { return pg.waitForFunction(function () { return !document.querySelector('#log-sheet[open]'); }, null, { timeout: 5000 }); }
  function rowToastGone(pg) { return pg.waitForFunction(function () { var t = document.getElementById('toast'); return !t.classList.contains('show'); }, null, { timeout: 10000 }); }

  var s = await newPage(browser, 'ok', [HOOK]);
  var page = s.page;
  function lay() { return layOf(page); }
  await routeRepo(page, O);
  await page.goto(O + '/index.html?dev=1&slow=' + SPEED);
  await nameOct(page, '뚜루');
  await page.waitForSelector('#btn-go:not(.away)');

  /* 1. 틀: 장면이 창을 다 쓰고 나머지는 그 위에. 목록은 닫힌 쪽지 안, 예전 목록 칸은 안 보임 */
  var L = await lay();
  console.log('   틀:', JSON.stringify({ one: L.one, mode: L.mode, scene: L.scene, status: L.status, go: L.go, stick: L.stick, logIn: L.logIn, doc: [L.docW, L.docH] }));
  must(L.one === 'one' && L.mode === '3d', '3D 장면이면 <html data-layout="one"> (' + L.one + ' · ' + L.mode + ')');
  ok(L.scene.x === 0 && L.scene.y === 0 && L.scene.w === L.vw && L.scene.h === L.vh && L.docW <= L.vw, '장면이 창을 다 쓴다 (' + L.scene.w + '×' + L.scene.h + ' / ' + L.vw + '×' + L.vh + ') · 가로 스크롤 없음');
  ok(L.status.y >= 0 && L.status.b < L.vh / 2 && L.go.y > L.vh / 2 && L.go.b <= L.vh && L.go.r <= L.vw && L.go.w >= 44 && L.go.h >= 44 && apart(L.go, L.stick), '상태 쪽지는 위 · 큰 버튼은 아래 (창 안 · 44px 이상 · 발자국 손잡이와 안 겹침)');
  ok(L.logIn === 'log-slot' && !L.logShown && !L.secShown && L.today && !L.sheet && !L.dot && L.sr === '', '오늘의 산책 목록은 닫힌 쪽지(#log-slot) 안 · 예전 목록 칸은 안 보임 · 오늘 단추 보임(점 없음)');
  ok(!L.dlg && !L.dlgOn && L.dlgH === '', '대사 자리는 대사가 있을 때만 (지금은 숨김)');

  /* 2. 쪽지 열고 닫기: 단추 → 닫기 단추(포커스가 단추로 돌아옴) · Enter → Esc · 바깥 톡 */
  await page.click('#btn-today'); await page.waitForSelector('#log-sheet[open]');
  L = await lay();
  ok(L.sheet && L.logShown && L.ae === 'log-h' && L.sheetBox.b <= L.vh + 1 && L.sheetBox.w <= L.vw, '오늘 단추 → 쪽지가 열리고 목록이 보인다 (포커스는 제목 — ' + L.ae + ')');
  await page.click('#log-close'); await sheetShut(page);
  L = await lay();
  ok(!L.sheet && !L.logShown && L.ae === 'btn-today', '닫기 → 쪽지 닫힘 · 포커스는 오늘 단추로 (' + L.ae + ')');
  await page.keyboard.press('Enter'); await page.waitForSelector('#log-sheet[open]');
  await page.keyboard.press('Escape'); await sheetShut(page);
  L = await lay();
  ok(!L.sheet && L.ae === 'btn-today', '키보드: Enter 로 열고 Esc 로 닫기 · 포커스는 오늘 단추로 (' + L.ae + ')');
  await page.click('#btn-today'); await page.waitForSelector('#log-sheet[open]'); await page.waitForTimeout(450);
  var sb = (await lay()).sheetBox;
  await page.mouse.click(Math.round(sb.x + sb.w / 2), Math.max(4, Math.round(sb.y / 2)));
  var outShut = await sheetShut(page).then(function () { return true; }, function () { return false; });
  ok(outShut && sb.y > 40, '쪽지 바깥(위쪽 장면)을 톡 → 닫힘 (쪽지 위 가장자리 y ' + sb.y + ')');
  if (!outShut) { await page.evaluate(function () { document.getElementById('log-sheet').close(); }); await sheetShut(page); }

  /* 3. 닫아 둔 사이 새 줄: 점 + 한 줄 알림 (오늘 그림 + 글) — 큰 버튼 · 상태 쪽지와 안 겹침 */
  await rowToastGone(page).catch(function () {});
  await page.evaluate(function (h) { window.__ppolTest = Object.assign(window.__ppolTest || {}, { hint: h }); }, '모자의 역사');   /* 힌트 칸은 없앴다 (11-10) — 두뇌의 옛 길은 테스트 훅으로만 */
  await page.click('#btn-go'); await page.waitForSelector('#btn-go.away', { timeout: 10000 });
  var gotRow = await page.waitForFunction(function () { var t = document.getElementById('toast'); return t.classList.contains('show') && t.classList.contains('row'); }, null, { timeout: 15000, polling: 50 }).then(function () { return true; }, function () { return false; });
  L = await lay();
  console.log('   새 줄 알림:', JSON.stringify(L.toast), '점', L.dot, '·', L.sr);
  ok(gotRow && L.toast.ico && L.toast.txt.length > 0 && L.dot && L.sr === '새 줄이 있어', '쪽지를 닫아 둔 사이 새 줄 → 오늘 단추에 점(낭독기: 새 줄이 있어) + 한 줄 알림(오늘 그림 + 글 «' + L.toast.txt.slice(0, 24) + '»)');
  ok(gotRow && apart(L.toast.box, L.go) && apart(L.toast.box, L.status) && L.toast.box.x >= 0 && L.toast.box.r <= L.vw && L.toast.box.b <= L.vh, '한 줄 알림은 창 안 · 큰 버튼 · 상태 쪽지와 안 겹침 (' + JSON.stringify(L.toast.box) + ')');
  await page.screenshot({ path: path.join(SHOTS, 'one-row-toast.png') });

  /* 4. 나가 있는 중에 쪽지를 열면: 점 · 알림이 바로 사라지고, 열어 둔 동안 오는 줄은 목록에서 바로 읽는다 (점 · 알림 없음 · 가장 새 줄이 보임) */
  await page.click('#btn-today'); await page.waitForSelector('#log-sheet[open]');
  L = await lay();
  ok(L.sheet && !L.dot && L.sr === '' && !(L.toast.show && L.toast.row), '쪽지를 열면 점 · 한 줄 알림이 사라진다');
  var n0 = L.rows;
  var more = await page.waitForFunction(function (n) { return document.querySelectorAll('#log .lrow').length > n; }, n0, { timeout: 20000, polling: 100 }).then(function () { return true; }, function () { return false; });
  /* 줄은 붙은 뒤에 글이 채워지며 키가 큰다 (기웃 → 읽은 글) → 목록이 다시 따라 내려갈 때까지 잠깐(≤0.5 s) 아래가 잘려 보인다. 자리 잡은 상태를 본다:
     가장 새 줄이 다 보이고 스크롤이 0.3 s 그대로 (8 s 안에 그런 상태가 없으면 따라가지 못한 것) */
  var settled = await page.evaluate(function () {
    return new Promise(function (res) {
      var t0 = Date.now(), last = -1, same = 0;
      (function tick() {
        var l = document.getElementById('log'), rs = l.querySelectorAll('.lrow'), q = rs[rs.length - 1].getBoundingClientRect(), r = l.getBoundingClientRect();
        var full = q.top >= r.top - 1 && q.bottom <= r.bottom + 1, st = Math.round(l.scrollTop);
        same = st === last ? same + 1 : 0; last = st;
        if (full && same >= 2) { res({ ok: true, ms: Date.now() - t0 }); return; }
        if (Date.now() - t0 > 8000) { res({ ok: false, st: st, sh: l.scrollHeight, ch: l.clientHeight, row: [Math.round(q.top - r.top), Math.round(q.height)] }); return; }
        setTimeout(tick, 150);
      })();
    });
  });
  L = await lay();
  ok(more && !L.dot && !(L.toast.show && L.toast.row) && settled.ok, '쪽지를 열어 둔 동안 온 줄: 점 · 알림 없음 · 목록이 따라 내려가 가장 새 줄이 다 보임 (' + n0 + ' → ' + L.rows + '줄' + (settled.ok ? '' : ' ✗ ' + JSON.stringify(settled)) + ')');
  await page.screenshot({ path: path.join(SHOTS, 'one-log-sheet.png') });
  await page.click('#log-close'); await sheetShut(page);
  await skipAway(page).catch(function () {}); await waitIdle(page);
  var dotBack = await page.waitForFunction(function () { var d = document.querySelector('#btn-today .ib-dot'); return d && !d.hidden; }, null, { timeout: 15000 }).then(function () { return true; }, function () { return false; });
  ok(dotBack, '닫은 뒤 돌아오며 붙은 줄 → 점이 다시 켜짐');
  await page.click('#btn-today'); await page.waitForSelector('#log-sheet[open]');
  L = await lay();
  ok(!L.dot && L.sr === '', '다시 열면 점이 꺼짐');
  await page.click('#log-close'); await sheetShut(page);
  await page.waitForTimeout(600);

  /* 5. 혼잣말: 말풍선으로 보였으니 점 · 알림 없이 낭독기 한 줄만 (닫힌 쪽지 안의 role=log 는 읽히지 않는다) */
  await rowToastGone(page).catch(function () {});
  var r0 = (await lay()).rows;
  await page.evaluate(function () { APP.say('바람이 좋다'); });
  await page.waitForTimeout(500);
  L = await lay();
  ok(L.say === '혼잣말 · 바람이 좋다' && !L.dot && !(L.toast.show && L.toast.row) && L.rows === r0 + 1, '혼잣말: 낭독기 한 줄(#say-live «' + L.say + '») · 점 · 알림 없음 · 목록엔 한 줄 남음');

  /* 6. 모델이 쓴 말(이모지 포함)이 한 줄 알림에 뜰 때도 남의 글 표시(data-raw) 안에 원문 그대로 — 알림이 뜰 때마다 적어 둔다 */
  var ASIDE = '챙이 넓어 🎩', NOTE = '안쪽 띠가 좋아 🧵';
  await page.evaluate(function () {
    window.__rowT = [];
    var t = document.getElementById('toast');
    new MutationObserver(function () {
      if (!t.classList.contains('row') || !t.classList.contains('show')) return;
      var raw = [].map.call(t.querySelectorAll('[data-raw]'), function (e) { return e.getAttribute('data-raw') + '|' + e.textContent; });
      var c = t.cloneNode(true); [].forEach.call(c.querySelectorAll('[data-raw]'), function (e) { e.remove(); });
      var k = raw.join('¦') + '¦¦' + c.textContent;
      if (window.__rowT.indexOf(k) < 0) window.__rowT.push(k);
    }).observe(t, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  });
  /* 11-28 P0-3: 산책 이야기 줄 (기웃 · 마무리) 은 이제 알림 없이 점 + 낭독기 — 모델의 말은 알림이 남은 '출발' 줄의 힌트 (그들의 글) 로 본다 */
  must(await page.evaluate(function (e) { return APP.importEvents(e); }, [{ type: 'depart', t: 0, hint: '모자 구경 🎩' },
    { type: 'peek', t: 800, target: { kind: 'room', id: 'hat', title: '모자' }, status: 'builtin', ms: 2500, aside: ASIDE, note: NOTE },
    { type: 'return', t: 4500, reason: 'enough' }, { type: 'wrap_up', t: 5500, reaction: '두근 ✨', line: '좋았어 😌' }]), '모델 차례 재생 시작');
  await page.waitForSelector('#btn-go.away', { timeout: 10000 }).catch(function () {});
  for (var i = 0; i < 40; i++) { await page.waitForTimeout(500); if (!(await page.$('#btn-go.away'))) break; }
  await waitIdle(page); await page.waitForTimeout(800);
  var rowT = await page.evaluate(function () { return window.__rowT; });
  console.log('   모델 차례 동안 뜬 한 줄 알림:', JSON.stringify(rowT));
  var EMO = /[\u{1F300}-\u{1FAFF}✨]/u;
  var rawOk = rowT.some(function (k) { return k.split('¦¦')[0].split('¦').some(function (r) { return /^model\|/.test(r) && EMO.test(r); }); });
  var leak = rowT.filter(function (k) { return EMO.test(k.split('¦¦')[1] || ''); });
  ok(rowT.length >= 1 && rawOk && !leak.length, '모델이 쓴 말이 뜬 한 줄 알림: 남의 글 표시(data-raw="model") 안에 원문 그대로 · 표시 밖엔 이모지 없음' + (leak.length ? ' ✗ ' + JSON.stringify(leak) : ''));

  /* 7. 대사 자리 (개발 모드의 APP.dlgDemo — 진짜 대사창은 다음 물결): 아래에서 뜨고 큰 버튼 · 손잡이를 밀어 올리지 않고 덮지도 않는다. 대사를 누르면 끝나고 자리도 사라진다 */
  await rowToastGone(page).catch(function () {});
  var DTEXT = '오늘은 등대 아래까지 걸어가 보고 싶어. 바람이 좀 불어도 괜찮아.';
  var dStart = await page.evaluate(function (t) { window.__dlgDone = false; var p = APP.dlgDemo(t, 'wait'); if (!p) return false; p.then(function () { window.__dlgDone = true; }); return true; }, DTEXT);
  await page.waitForTimeout(400);
  L = await lay();
  var dTxt = await page.evaluate(function () { var x = document.querySelector('#dlg-host .dlg-text'); return x ? x.textContent : ''; });
  console.log('   대사 자리:', JSON.stringify({ host: L.host, dlgH: L.dlgH, go: L.go, stick: L.stick }));
  ok(dStart && L.dlg && L.dlgOn && /^\d+px$/.test(L.dlgH) && dTxt === DTEXT, '대사 자리: APP.dlgDemo → #dlg-host 가 뜨고 html.dlg-on · --dlg-h (' + L.dlgH + ') · 대사 글 그대로');
  ok(L.host && L.host.y > L.vh / 2 && L.host.b <= L.vh && L.host.x >= 0 && L.host.r <= L.vw && apart(L.host, L.status), '대사 자리는 창 아래쪽 (창 안 · 상태 쪽지와 안 겹침 — ' + JSON.stringify(L.host) + ')');
  await page.screenshot({ path: path.join(SHOTS, 'one-dialogue.png') });
  await page.click('#dlg-host .dlg-next');
  var dDone = await page.waitForFunction(function () { return window.__dlgDone === true; }, null, { timeout: 5000 }).then(function () { return true; }, function () { return false; });
  L = await lay();
  ok(dDone && !L.dlg && !L.dlgOn && L.dlgH === '', '대사를 누르면 끝난다 → 대사 자리가 사라지고 --dlg-h 도 지워짐');

  /* 8. 3D 그림이 멈추면 (컨텍스트를 잃고 3 s 안에 안 돌아옴) 위아래 배치(2D)로: 속성이 떨어지고 목록은 제자리 · 열려 있던 쪽지는 닫힘 · 오늘 단추 숨김 */
  await page.click('#btn-today'); await page.waitForSelector('#log-sheet[open]');
  var lost = await page.evaluate(function () {
    var c = document.querySelector('#scene3d canvas'); if (!c) return 'no canvas';
    var gl = c.getContext('webgl2') || c.getContext('webgl'); if (!gl) return 'no context';
    var x = gl.getExtension('WEBGL_lose_context'); if (!x) return 'no extension';
    x.loseContext(); return 'lost';
  });
  var fell = await page.waitForFunction(function () { return APP.sceneMode === '2d'; }, null, { timeout: 12000 }).then(function () { return true; }, function () { return false; });
  await page.waitForTimeout(500);
  L = await lay();
  console.log('   3D 멈춤:', lost, JSON.stringify({ one: L.one, mode: L.mode, logIn: L.logIn, sheet: L.sheet, today: L.today, scene: L.scene, status: L.status, toast: L.toast.all }));
  ok(lost === 'lost' && fell && L.one === null && L.logIn === 'log-sec' && L.logShown && L.secShown && !L.sheet && !L.today && !L.dot, '3D 그림이 멈추면 2D · 위아래 배치로: data-layout 없음 · 목록은 #log-sec 로 · 쪽지 닫힘 · 오늘 단추 숨김');
  ok(L.scene.h < L.vh && L.status.y >= L.scene.b - 1 && /3D 그림이 멈춰서 2D로 바꿨어/.test(L.toast.all), '위아래 배치: 상태 줄은 장면 아래 (장면 높이 ' + L.scene.h + ') · 알림 «3D 그림이 멈춰서 2D로 바꿨어»');
  await page.screenshot({ path: path.join(SHOTS, 'one-fallback-2d.png') });
  reportErrors(s.bag, 'O');
  await s.ctx.close();

  /* 9. 플레이어 화면 (?dev=0): 같은 배치 · 스크롤 없음 · 힌트 칸 없음 · APP.dlgDemo 는 아무것도 안 띄움. 저장 경고 띠가 뜨면 그 높이만큼 장면이 줄고 스크롤은 여전히 없음 */
  var s2 = await newPage(browser, 'ok', [HOOK]);
  var p2 = s2.page;
  await routeRepo(p2, O);
  await p2.goto(O + '/index.html?dev=0');
  await nameOct(p2, '뚜루');
  await p2.waitForSelector('#btn-go:not(.away)');
  var P = await layOf(p2);
  var pDemo = await p2.evaluate(function () { return APP.dlgDemo('x', 'wait') === null && !document.getElementById('dlg-host').classList.contains('show'); });
  ok(P.one === 'one' && P.scene.w === P.vw && P.scene.h === P.vh && P.docW <= P.vw && P.docH <= P.vh && !P.hint && !P.warn && P.warnH === '', '플레이어 화면: 한 화면 배치 · 세로 · 가로 스크롤 없음 (' + P.docW + '×' + P.docH + ' / ' + P.vw + '×' + P.vh + ') · 힌트 칸 없음');
  ok(pDemo, '플레이어 화면: APP.dlgDemo 는 아무것도 안 띄운다 (개발 모드 전용)');
  await p2.evaluate(function () { window.__setItem = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new Error('막힘'); }; APP.save(); });
  await p2.waitForTimeout(300);
  P = await layOf(p2);
  console.log('   저장 경고 띠:', JSON.stringify({ warn: P.warn, warnH: P.warnH, scene: P.scene, doc: [P.docW, P.docH], go: P.go }));
  ok(P.warn && P.warn.h > 0 && P.warnH === P.warn.h + 'px' && P.scene.y === P.warn.b && P.scene.h === P.vh - P.warn.h && P.docH <= P.vh && P.go.b <= P.vh, '저장 경고 띠가 뜨면 그 높이(' + P.warnH + ')만큼 장면이 줄어든다 · 스크롤 없음 · 큰 버튼은 창 안');
  await p2.screenshot({ path: path.join(SHOTS, 'one-save-warn.png') });
  await p2.evaluate(function () { Storage.prototype.setItem = window.__setItem; });
  reportErrors(s2.bag, 'O-2');
  await s2.ctx.close();
}

/* Q. 이번 주 할 일 · 선물 상자 (검증 11-11). 기록은 심고 날짜는 훅으로 넘긴다. 기다림은 전부 '그 상태가 될 때까지' 이고, 걸린 시간을 재는 검사는 없다 (바쁜 기계).
   주: 2026-11-09(월)~11-15(일) = 지난주, 11-16(월) = 새 주. 지난주 일곱 가지 가운데 다섯(산책 묻기 2/2 · 내 모습 · 달리기 · 가구 · 위층 옷방)을 하고 선물은 안 받은 기록 (11-12: '사흘 들어오기' 를 뺀 뒤 — 주인 W4 (b)) */
async function scenarioWeek(browser) {
  console.log('\n== Q. 이번 주 할 일: 안 받은 주간 선물은 주가 바뀔 때 넣어 준다 · 모르는 칸만 바꾸기 · (5/5) · 선물 상자 (바로 저장 · 보통 얼굴)');
  var O = 'http://ppolppol.example', bag = []; bag.ignored = [];
  var RED = '#e8463c', BORN = 1762600000000, WK1 = '2026-11-09', SUN = '2026-11-15', MON = '2026-11-16';
  var WAIT = +process.env.SMOKE_WAIT || 180000;   /* '그 상태가 될 때까지' 의 넉넉한 끝 (검사가 아니다) */
  var TOLD = '지난주 선물은 살림에 넣어 뒀어. 조개 12 · 씨앗 2', LINE = '지난주 선물은 살림에 넣어 뒀어 (조개 12 · 씨앗 2).';
  function WEEK(o) { return Object.assign({ key: WK1, q: [{ id: 'ask', n: 2, rr: 0 }, { id: 'look', n: 1, rr: 0 }, { id: 'run', n: 1, rr: 0 }, { id: 'furn', n: 1, rr: 0 }, { id: 'loft', n: 1, rr: 0 }, { id: 'harvest', n: 0, rr: 1 }, { id: 'diary', n: 0, rr: 3 }], claimed: false }, o || {}); }
  function USER(o) { return Object.assign({ shells: 20, seeds: 1, dyes: {}, days: [WK1, '2026-11-11', SUN], earned: [], garden: [null, null, null], giftDay: SUN, week: WEEK() }, o || {}); }
  function REC(user) {
    return { v: 2, octopus: { name: '뚜루', born: BORN, trips: 0, invites: 3, days: ['2026-11-06', '2026-11-07', '2026-11-08'], affinity: {}, visits: {}, state: 'idle', color: RED,
      colors: [{ at: BORN, date: '2026-11-06', color: RED, how: 'first', by: 'player' }] }, room: { lantern: 3, souvenirs: [], posterOrder: [] }, trips: [], notes: {}, curiosityNotes: [], salon: { asks: [] },
      settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: RED, flipped: false, pixelFont: true, albumSeen: 0 }, user: user };
  }
  /* 알림(#toast)이 뜰 때마다 글 · 그때의 입장 단계를 적는다 (2.5 s 만 떠 있어 나중에 보면 놓친다) · 장면 표정이 바뀔 때마다 적는다 (4 s 뒤 기본 표정으로 돌아가므로) */
  /* hid = 그때까지 알림이 몇 번 걷혔나 (11-12: 앞 알림이 걷힌 뒤에 떴는지 — 밀어내고 떴으면 앞 알림과 같은 수) */
  var REC_UI = "window.__toasts = []; window.__exprs = []; window.__hid = 0; document.addEventListener('DOMContentLoaded', function () { var t = document.getElementById('toast'); if (!t) return; var was = false; " +
    "new MutationObserver(function (ms) { var on = t.classList.contains('show'); if (was && !on) window.__hid++; was = on; if (on && ms.some(function (m) { return m.type === 'childList'; })) window.__toasts.push({ t: t.textContent, pic: !!t.querySelector('.shell-amt .shell-ico'), intro: window.INTRO ? INTRO.phase : '', ex: window.__exprs.slice(), hid: window.__hid }); }).observe(t, { childList: true, attributes: true, attributeFilter: ['class'] }); });";
  async function ctxOf(o) {   /* 기록은 문맥에 한 번만 심는다 (새로고침 · 둘째 탭엔 그대로) · 날짜 훅은 탭마다 sessionStorage */
    var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: 'ko-KR', colorScheme: 'light' });
    await ctx.addInitScript({ content: 'window.__ppolAwakeMs = ' + (o.awake | 0) + ';' });   /* 깨어 있는 틈 (기본 0 — 22 만 길게) */
    await ctx.addInitScript({ content: "if (!localStorage.getItem('__q_seed')) { localStorage.setItem('__q_seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(o.rec)) + '); } ' +
      "window.__ppolTest = { today: sessionStorage.getItem('__q_day') || localStorage.getItem('__q_day') || '" + o.day + "' };" + REC_UI });   /* localStorage: 같은 날로 여는 새 탭 (11-12) */
    return ctx;
  }
  async function tab(ctx) {
    var page = await ctx.newPage(); watchErrors(page, bag);
    page.on('crash', function () { console.log('   (탭의 렌더러가 죽었다 — ' + page.url() + ')'); });   /* 11-12: 바쁜 기계에서 한 번 본 '닫힌 탭' 이 게임 탓인지 가리려고 */
    page.setDefaultNavigationTimeout(180000);   /* 바쁜 기계: 쪽 여는 데 걸리는 시간은 검사가 아니다 */
    if (useStubs) { await page.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') }); if (haveReal) await page.route(/\/js\/(world|brain)\.js$/, function (route) { return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed by tools/smoke.js */' }); }); }
    await routeWiki(page, 'ok'); await routeRepo(page, O);
    return page;
  }
  function setDay(pg, d) { return pg.evaluate(function (d) { sessionStorage.setItem('__q_day', d); window.__ppolTest.today = d; }, d); }
  /* 저장된 기록(disk: 조개 · 씨앗 · 주 · 넣었다는 표시)과 이 탭이 들고 있는 것(mem — 넣을 것 없이 넘어간 새 주는 다음 저장 때 적힌다) */
  function snap(pg) { return pg.evaluate(function () {
    var d = JSON.parse(localStorage.getItem('ppolppol_v2') || '{}').user || {}, m = APP.state.user || {}, w = d.week || {}, mw = m.week || {}, b = document.getElementById('btn-bag');
    return { shells: d.shells, seeds: d.seeds, giftDay: d.giftDay, key: w.key, prev: w.prev || null,
      mem: { shells: m.shells, seeds: m.seeds, key: mw.key, claimed: mw.claimed, prev: mw.prev || null, q: (mw.q || []).map(function (x) { return x && x.id + ':' + x.n + ':' + x.rr; }) },
      dot: b.classList.contains('has-gift'), chip: b.textContent.trim(), toasts: window.__toasts.map(function (x) { return x.t; }), told: window.__toasts.filter(function (x) { return /지난주/.test(x.t); }) };
  }); }
  /* 살림을 연다 (플레이어와 같은 단추) → 주 목록 둘레의 글을 읽고 닫는다 */
  function bagOf(pg) { return pg.evaluate(function () {
    var sh = document.getElementById('bag-sheet'); if (!sh.open) document.getElementById('btn-bag').click();
    var body = document.getElementById('bag-body'), notes = [].map.call(body.querySelectorAll('.set-note'), function (x) { return x.textContent; }), pv = document.getElementById('week-prev');
    var o = { open: sh.open, top: (body.querySelector('.bag-line') || {}).textContent || '', note: notes.filter(function (t) { return /일곱 가지/.test(t); })[0] || '', prev: pv ? pv.textContent : null, prevPic: !!pv && !!pv.querySelector('.shell-amt .shell-ico'), prevShown: !!pv && pv.offsetHeight > 0, claim: !!document.getElementById('week-claim'), got: notes.indexOf('이번 주 선물은 받았어.') >= 0,
      rows: [].map.call(body.querySelectorAll('.week-list')[0].querySelectorAll('.week-row'), function (r) { return r.querySelector('.week-txt').textContent + '|' + r.querySelector('.week-n').textContent; }) };
    document.getElementById('bag-close').click();
    return o;
  }); }
  /* 지금 탭의 기록을 바꿔 저장한다 (다음 검사의 출발점) */
  function setUser(pg, day, user) { return pg.evaluate(function (a) { sessionStorage.setItem('__q_day', a.day); window.__ppolTest.today = a.day; var u = APP.state.user; Object.keys(a.user).forEach(function (k) { if (a.user[k] === null) delete u[k]; else u[k] = a.user[k]; }); APP.save(); window.__toasts = []; }, { day: day, user: user }); }
  function toldOf(s) { return !!(s && s.prev && s.prev.told === 1); }   /* 알렸다는 표시가 저장돼 있나 */
  function toldWait(pg, ms) { return pg.waitForFunction(function () { return window.__toasts.some(function (x) { return /지난주/.test(x.t); }); }, null, { timeout: ms || WAIT, polling: 100 }).then(function () { return true; }, function () { return false; }); }

  /* 1. 새 주에 처음 연다 (입장 연출 켠 채 — 진짜 첫 방문처럼 오늘 선물도 아직): 부팅 때 바로 넣고 새 주와 함께 저장 · 알림은 입장이 걷힌 뒤 한 번 · 새로고침해도 한 번 */
  var c1 = await ctxOf({ rec: REC(USER()), day: MON }), pa = await tab(c1);
  await pa.goto(O + '/index.html?dev=0&intro=1');
  var titled = await pa.waitForFunction(function () { return window.INTRO && INTRO.phase === 'title' && window.APP && !!APP.state.octopus.name; }, null, { timeout: WAIT }).then(function () { return true; }, function () { return false; });
  var a1 = await snap(pa), gift1 = a1.giftDay === MON ? 1 : 0;   /* 오늘 선물(부팅 2.5 s 뒤 · 조개 3 + 씨앗 1)이 이미 들어왔는지는 같은 사본에서 본다 */
  console.log('   새 주 첫 열기 (입장 중):', JSON.stringify(a1));
  ok(titled && a1.key === MON && a1.shells === 32 + 3 * gift1 && a1.seeds === 3 + gift1 && a1.prev && a1.prev.shells === 12 && a1.prev.seeds === 2 && a1.mem.claimed === false && a1.mem.shells === a1.shells && a1.mem.key === MON,
    '새 주 첫 열기: 안 받은 지난주 선물(조개 12 · 씨앗 2)이 부팅 때 들어가고 새 주(' + a1.key + ')와 함께 저장돼 있다 (조개 20 → ' + a1.shells + (gift1 ? ' = 오늘 선물 3 포함' : '') + ' · 씨앗 1 → ' + a1.seeds + ')');
  ok(titled && !a1.told.length && !toldOf(a1), '입장 연출이 떠 있는 동안에는 지난주 선물 알림을 띄우지 않는다 (알림 ' + a1.told.length + ' · 알렸다는 표시 ' + toldOf(a1) + ')');
  /* 알림을 보기 전에 새로고침해도 (입장 중에 닫았다 다시 연 것): 또 넣지 않고, 알림은 다음 입장이 걷힌 뒤에 뜬다 */
  await pa.reload();
  var titled2 = await pa.waitForFunction(function () { return window.INTRO && INTRO.phase === 'title' && window.APP && !!APP.state.octopus.name; }, null, { timeout: WAIT }).then(function () { return true; }, function () { return false; });
  var a1b = await snap(pa);
  ok(titled2 && a1b.key === MON && a1b.shells === 32 + 3 * (a1b.giftDay === MON ? 1 : 0) && a1b.seeds === 3 + (a1b.giftDay === MON ? 1 : 0) && !a1b.told.length && !toldOf(a1b), '알림 전에 새로고침: 또 넣지 않는다 (조개 ' + a1b.shells + ') · 입장 중이라 아직 안 알림');
  await pa.evaluate(function () { INTRO.dismiss(); });
  var told1 = await toldWait(pa);
  await pa.waitForFunction(function () { return (JSON.parse(localStorage.getItem('ppolppol_v2')).user || {}).giftDay === window.__ppolTest.today; }, null, { timeout: WAIT }).catch(function () {});
  var a2 = await snap(pa);
  console.log('   입장 뒤:', JSON.stringify({ toasts: a2.toasts, told: a2.told, shells: a2.shells, seeds: a2.seeds, prev: a2.prev }));
  var iDay = a2.toasts.map(function (t) { return /^오늘 선물/.test(t); }).indexOf(true), iWeek = a2.toasts.indexOf(TOLD);
  ok(told1 && a2.told.length === 1 && a2.told[0].t === TOLD && a2.told[0].pic && a2.told[0].intro === 'done' && toldOf(a2), '입장이 걷힌 뒤 알림 한 번 «' + TOLD + '» (조개는 그림 + 수 · 읽어 주기 글은 그대로 · 그때 입장 단계 ' + (a2.told[0] && a2.told[0].intro) + ') · 알렸다는 표시가 저장됨');
  ok(a2.shells === 35 && a2.seeds === 4 && (iDay < 0 || iDay < iWeek), '오늘 선물까지: 조개 20 + 12 + 3 = ' + a2.shells + ' · 씨앗 1 + 2 + 1 = ' + a2.seeds);
  await pa.reload();
  await pa.waitForFunction(function () { return window.INTRO && INTRO.phase === 'title' && window.APP && !!APP.state.octopus.name; }, null, { timeout: WAIT }).catch(function () {});
  await pa.evaluate(function () { INTRO.dismiss(); });
  await pa.waitForFunction(function () { return INTRO.phase === 'done'; }, null, { timeout: WAIT }).catch(function () {});
  await pa.waitForTimeout(1500);
  var a3 = await snap(pa), b3 = await bagOf(pa);
  console.log('   새로고침 뒤:', JSON.stringify({ shells: a3.shells, seeds: a3.seeds, toasts: a3.toasts, bag: b3 }));
  ok(a3.shells === 35 && a3.seeds === 4 && a3.key === MON && !a3.told.length, '새로고침해도 한 번만: 조개 ' + a3.shells + ' · 씨앗 ' + a3.seeds + ' 그대로 · 알림도 다시 안 뜬다');
  ok(b3.open && b3.prev === LINE && b3.prevPic && b3.prevShown && /\(0\/5\)/.test(b3.note) && !b3.claim && !b3.got && !a3.dot, '살림 › 이번 주 할 일 아래에 그 주 동안 한 줄 «' + b3.prev + '» (11-15 검증 U-4: 조개는 그림 + 수) · 새 주는 0/5 · 꼬리표 점 없음');
  await c1.close();

  /* 1-2. 입장 연출 없이 새 주에 처음 연다 (오늘 선물도 아직): 부팅 2.5 s 뒤의 오늘 선물 알림이 먼저 뜨고, 지난주 알림은 그 뒤에 — 먼저 떴다가 오늘 선물 알림에 밀려 사라지지 않는다 */
  var c1b = await ctxOf({ rec: REC(USER()), day: MON }), pn = await tab(c1b);
  await pn.goto(O + '/index.html?dev=0');
  await pn.waitForSelector('#btn-go:not(.away)', { timeout: WAIT });
  var toldN = await toldWait(pn), n1 = await snap(pn);
  console.log('   입장 없이 새 주 첫 열기:', JSON.stringify({ toasts: n1.toasts, shells: n1.shells, seeds: n1.seeds, prev: n1.prev }));
  ok(toldN && n1.toasts.length === 2 && /^오늘 선물: 조개 3 · 씨앗 1/.test(n1.toasts[0]) && n1.toasts[1] === TOLD && n1.shells === 35 && n1.seeds === 4 && toldOf(n1), '입장 없이: 오늘 선물 알림 → 그 뒤에 지난주 알림 (' + JSON.stringify(n1.toasts) + ') · 조개 35 · 씨앗 4');
  await c1b.close();

  /* 2. 일요일에 열어 둔 탭이 월요일을 맞는다 (새로고침 없이): 탭으로 돌아온 순간(visibilitychange → checkDay)에 넣고 저장 · 점이 꺼진다 · 알림 한 번 */
  var c2 = await ctxOf({ rec: REC(USER()), day: SUN }), pb = await tab(c2);
  await pb.goto(O + '/index.html?dev=0');
  await pb.waitForSelector('#btn-go:not(.away)', { timeout: WAIT });
  var s0 = await snap(pb), g0 = await bagOf(pb);
  ok(s0.mem.key === WK1 && s0.dot && g0.claim && /\(5\/5\)/.test(g0.note) && g0.prev === null && s0.mem.shells === 20, '일요일: 다섯 가지 함 (5/5) · 받기 단추 · 꼬리표 점 · 아직 조개 20 (안 받음)');
  await setDay(pb, MON);
  var s1 = await pb.evaluate(function () {
    document.dispatchEvent(new Event('visibilitychange'));   /* 탭으로 돌아옴: 앱이 새 날을 알아채는 그 길 (1분 틱과 같은 checkDay) */
    var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user, b = document.getElementById('btn-bag');
    return { shells: u.shells, seeds: u.seeds, key: u.week.key, prev: u.week.prev || null, dot: b.classList.contains('has-gift'), chip: b.textContent.trim() };
  });
  console.log('   열어 둔 탭, 월요일:', JSON.stringify(s1));
  /* 12-10 (주인 '다 들어가도록'): 예전엔 이 자리에서 주간 선물만 든 찰나의 32 를 기대했다. 그날 선물 (조개 3 · 씨앗 1) 은 1분 틱 · 탭으로 돌아온 신호 · 부팅 2.5 초 타이머
     어느 길로 먼저 들어오느냐에 따라 있어도 없어도 해서 32 · 35 로 갈렸다 (느린 러너에서 35 인데 giftTell 은 이미 알림으로 지워진 때 — run 48172306521 · 스모크 Q).
     이제 checkDay 가 새 날을 알아챈 그 자리에서 그날 선물까지 같은 저장에 넣으므로 (js/app.js), 열어 둔 탭은 그날 처음 연 탭과 같은 수 (20 + 12 + 3 = 35 · 씨앗 1 + 2 + 1 = 4) 에 바로 선다 — 중간값이 아니라 끝 상태를 본다 */
  ok(s1.key === MON && s1.shells === 35 && s1.seeds === 4 && s1.prev && s1.prev.shells === 12 && s1.prev.seeds === 2 && !s1.dot && s1.chip === '조개 35', '열어 둔 탭: 새 날을 알아챈 그 자리에서 조개 20 → 35 (지난주 선물 12 + 그날 선물 3) · 씨앗 1 → 4 가 새 주와 함께 저장되고 꼬리표가 «조개 35» · 점 없음으로 다시 그려진다');
  var told2 = await toldWait(pb);
  await pb.evaluate(function () { document.dispatchEvent(new Event('visibilitychange')); });
  var g2 = await bagOf(pb), s2 = await snap(pb), d2i = s2.toasts.map(function (t) { return /^오늘 선물: 조개 3 · 씨앗 1/.test(t); }).indexOf(true);
  /* 11-12: 34f77ad(66c8110)부터 탭으로 돌아온 순간 그날 선물(조개 3 · 씨앗 1)도 들어온다 — 그 알림이 먼저, 지난주 알림이 그 뒤 (예전 기대 '조개 32' 는 그날 선물이 없던 때의 것) */
  ok(told2 && s2.told.length === 1 && s2.told[0].t === TOLD && toldOf(s2) && s2.shells === 35 && s2.seeds === 4 && d2i >= 0 && d2i < s2.toasts.indexOf(TOLD) && g2.prev === LINE, '열어 둔 탭: 알림 한 번 «' + TOLD + '» (그날 선물 알림 뒤) · 다시 불러도 조개 35 (20 + 지난주 12 + 그날 3) 그대로 · 살림에 한 줄');

  /* 3. 넣지 않는 경우 (같은 탭에서 기록을 바꿔 가며 — 살림을 여는 톡이 주를 넘긴다): 이미 받은 주 · 네 가지만 한 주 · 주가 없는 기록 · 같은 주 */
  async function roll(user, day) { user = Object.assign({ giftDay: day || MON }, user); await setUser(pb, day || MON, user);   /* 그날 선물은 이미 받은 날로 (66c8110 의 1분 틱이 검사 도중 조개 3 을 끼워 넣지 않게) */ var g = await bagOf(pb), s = await snap(pb); await pb.waitForTimeout(900); s.late = (await snap(pb)).told.length; s.bag = g; return s; }
  var r1 = await roll({ shells: 20, seeds: 1, days: [WK1, '2026-11-11', SUN], week: WEEK({ claimed: true }) });
  console.log('   받은 주:', JSON.stringify({ disk: [r1.shells, r1.seeds, r1.key], mem: r1.mem, late: r1.late, prev: r1.bag.prev }));
  ok(r1.mem.key === MON && r1.shells === 20 && r1.seeds === 1 && r1.mem.shells === 20 && !r1.mem.prev && r1.bag.prev === null && !r1.late, '이미 받은 주가 넘어가면 더 넣지 않는다 (조개 20 · 씨앗 1 그대로 · 한 줄 · 알림 없음)');
  var w4 = WEEK(); w4.q[4] = { id: 'loft', n: 0, rr: 0 };   /* '위층 옷방' 미완 → 네 가지 */
  var r2 = await roll({ shells: 20, seeds: 1, days: [WK1, SUN], week: w4 });
  ok(r2.mem.key === MON && r2.shells === 20 && r2.seeds === 1 && r2.mem.shells === 20 && !r2.mem.prev && r2.bag.prev === null && !r2.late && /\(0\/5\)/.test(r2.bag.note), '네 가지만 한 주는 예전처럼 조용히 새 주로 (넣는 것 · 한 줄 · 알림 없음)');
  var r3 = await roll({ shells: 20, seeds: 1, week: null });
  ok(r3.mem.key === MON && r3.shells === 20 && r3.mem.shells === 20 && !r3.mem.prev && r3.mem.q.length === 7 && r3.mem.q[0] === 'ask:0:0' && r3.bag.rows.length === 7 && !r3.late, '주가 없는 기록: 새 일곱 가지만 생긴다 (넣는 것 없음)');
  /* 시계가 한 주 뒤로 갔다가 다시 앞으로: 뒤로 갈 때 한 번 넣고(옛 주가 사라지므로), 돌아와도 또 넣지 않는다 */
  var r4 = await roll({ shells: 20, seeds: 1, days: [WK1, '2026-11-11', SUN], week: WEEK() }, '2026-11-08');
  var r5 = await roll({}, SUN);
  ok(/^조개 32 · 씨앗 3$/.test(r4.bag.top) && r4.bag.prev === '전에 안 받은 주간 선물은 살림에 넣어 뒀어 (조개 12 · 씨앗 2).' && r4.chip === '조개 32',   /* 11-13 (C5): 넣은 주(11-09)가 바로 앞 주가 아니다 (시계가 뒤로) — '지난주' 라고 하지 않는다 */ '살림을 여는 톡이 주를 넘겨도 그 시트의 맨 윗줄이 이미 넣은 수 («' + r4.bag.top + '») · 한 줄 · 꼬리표 «' + r4.chip + '»');
  ok(r4.key === '2026-11-02' && r4.shells === 32 && r4.seeds === 3 && r4.prev && r5.mem.key === WK1 && r5.shells === 32 && r5.seeds === 3 && r5.mem.shells === 32 && !r5.mem.prev, '시계가 한 주 뒤로 갔다 다시 와도 한 번만 넣는다 (뒤로: 조개 ' + r4.shells + ' · 다시 앞으로: ' + r5.shells + ')');

  /* 4. 불러오기: 지난주에 다섯 가지를 하고 안 받은 기록을 새 주에 불러오면, 그 기록을 오늘 연 것과 같다 — 그 기록의 조개 위에 한 번 */
  await setUser(pb, MON, { shells: 500, seeds: 50 });
  var imp = await pb.evaluate(function (rec) { return APP.importJSON(JSON.stringify(rec)); }, REC(USER({ shells: 7, seeds: 0, giftDay: MON })));
  var i1 = await bagOf(pb), i2 = await snap(pb), i3 = (await bagOf(pb), await snap(pb));
  ok(imp && i2.key === MON && i2.shells === 19 && i2.seeds === 2 && i1.prev === LINE && /^조개 19 · 씨앗 2$/.test(i1.top) && i3.shells === 19 && i3.seeds === 2, '불러오기: 불러온 기록의 조개 7 · 씨앗 0 위에 지난주 선물 한 번 (조개 ' + i2.shells + ' · 씨앗 ' + i2.seeds + ') · 살림에 한 줄 · 다시 열어도 그대로');

  /* 5. 같은 주인데 칸 하나가 모르는 일이면 (나중 빌드가 일을 빼거나 이름을 바꿈) 그 칸만 바꾼다: 받은 표시 · 다른 칸의 진행 · 바꾼 횟수는 그대로. 길이가 모자라면 모자란 칸만 채운다 */
  var KEEP = ['ask:2:0', null, 'run:1:1', 'look:1:0', 'furn:1:0', 'harvest:0:3', 'water:1:2'];
  var r6 = await roll({ shells: 40, seeds: 5, week: { key: MON, claimed: true, q: [{ id: 'ask', n: 2, rr: 0 }, { id: 'cook', n: 1, rr: 2 }, { id: 'run', n: 1, rr: 1 }, { id: 'look', n: 1, rr: 0 }, { id: 'furn', n: 1, rr: 0 }, { id: 'harvest', n: 0, rr: 3 }, { id: 'water', n: 1, rr: 2 }] } });
  var q6 = r6.mem.q, kept = KEEP.every(function (k, i) { return k === null || q6[i] === k; }), fresh = q6[1] || '', ids = q6.map(function (x) { return String(x).split(':')[0]; });
  console.log('   모르는 칸 하나:', JSON.stringify(q6), '받음', r6.mem.claimed);
  ok(r6.mem.claimed === true && kept && q6.length === 7 && /^[a-z]+:0:0$/.test(fresh) && fresh.indexOf('cook') < 0 && ids.indexOf(ids[1]) === 1 && ids.lastIndexOf(ids[1]) === 1 && r6.shells === 40 && r6.mem.shells === 40 && r6.bag.got && !r6.bag.claim && r6.bag.rows.length === 7,
    '모르는 일이 든 칸 하나만 다른 일(' + fresh + ')로: 받은 표시 그대로 · 나머지 여섯 칸의 진행 · 바꾼 횟수 그대로 · 겹치는 일 없음 · 조개 그대로');
  var r7 = await roll({ shells: 40, seeds: 5, week: { key: MON, claimed: true, q: [{ id: 'ask', n: 2, rr: 0 }, { id: 'run', n: 1, rr: 1 }, null, { id: 'look', n: 1, rr: 0 }] } });
  var q7 = r7.mem.q;
  ok(r7.mem.claimed === true && q7.length === 7 && q7[0] === 'ask:2:0' && q7[1] === 'run:1:1' && q7[3] === 'look:1:0' && q7.every(function (x) { return /^[a-z]+:\d:\d$/.test(String(x)); }) && r7.bag.rows.length === 7, '칸이 모자라거나 깨진 주도 받은 표시 · 멀쩡한 칸은 그대로, 빈 칸만 채운다 (' + JSON.stringify(q7) + ')');

  /* 6. 일곱 가지를 다 해도 쪽지의 수는 (5/5) · 씨앗이 없을 때의 한 줄 */
  var r8 = await roll({ shells: 20, seeds: 0, garden: [null, null, null], days: [MON, '2026-11-17', '2026-11-18'], week: { key: MON, claimed: false, q: [{ id: 'ask', n: 2, rr: 0 }, { id: 'look', n: 1, rr: 0 }, { id: 'run', n: 1, rr: 0 }, { id: 'furn', n: 1, rr: 0 }, { id: 'loft', n: 1, rr: 0 }, { id: 'harvest', n: 1, rr: 0 }, { id: 'diary', n: 1, rr: 0 }] } }, '2026-11-18');
  ok(/\(5\/5\)/.test(r8.bag.note) && !/7\/5/.test(r8.bag.note) && r8.bag.claim && r8.bag.rows.every(function (r) { return /\|했어$/.test(r); }), '일곱 가지를 다 해도 쪽지는 (5/5) — «' + r8.bag.note + '»');
  var seedT = await pb.evaluate(function () { window.__toasts = []; document.getElementById('btn-bag').click(); document.getElementById('btn-plot0').click();   /* 11-15: 밭 단추는 마당에 (시트엔 없다) */ var t = document.getElementById('toast').textContent; document.getElementById('bag-close').click(); return { t: t, seeds: APP.state.user.seeds, plot: APP.state.user.garden[0] }; });
  ok(seedT.t === '씨앗이 없어. 들어온 날 선물이나 주간 선물로 생겨' && seedT.seeds === 0 && seedT.plot === null, '씨앗 없이 빈 밭을 누르면 «' + seedT.t + '» (주간 선물에서도 생긴다)');

  /* 7. 선물 상자: 내밀자마자 '오늘 물어봄' 이 저장된다 (할 일 목록에 선물 일이 없어도) · 안 쓴다는 답에는 보통 얼굴 (반눈 calm 아님). 답은 게임과 같은 시드(날 · 물건 · 이름)로 미리 알아낸다 */
  var pick = await pb.evaluate(function () {
    var list = SCENE3D.COSTUMES.filter(function (c) { return !c.award; }), d = new Date(2026, 10, 18);
    for (var k = 0; k < 30; k++) {
      var dk = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      for (var i = 0; i < list.length; i++) if (!(BRAIN.rng(BRAIN.hashSeed('gift', dk, list[i].id, '뚜루'))() < 0.65)) return { day: dk, i: i, id: list[i].id, name: list[i].name };
      d.setDate(d.getDate() + 1);
    }
    return null;
  });
  must(!!pick && await pb.evaluate(function () { return APP.sceneMode === '3d'; }), '선물 상자: 3D 장면 · 데모 규칙이 안 쓴다고 답할 날 · 물건을 찾음 ' + JSON.stringify(pick));
  var wkOf = await pb.evaluate(function (dk) { var p = dk.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }, pick.day);
  await setUser(pb, pick.day, { giftDay: pick.day, week: { key: wkOf, claimed: false, q: [{ id: 'ask', n: 0, rr: 0 }, { id: 'look', n: 0, rr: 0 }, { id: 'run', n: 0, rr: 0 }, { id: 'furn', n: 0, rr: 0 }, { id: 'loft', n: 0, rr: 0 }, { id: 'harvest', n: 0, rr: 0 }, { id: 'diary', n: 0, rr: 0 }] } });   /* 선물 일이 목록에 없다 → questMark 가 대신 저장해 주지 않는다 */
  await pb.evaluate(function () { document.dispatchEvent(new Event('visibilitychange')); });   /* 앱이 바뀐 날짜를 먼저 알아채게 (1분 틱이 검사 도중에 오늘 칸을 다시 그려 화면에만 있는 선물 줄을 지우지 않게) */
  await waitIdle(pb, WAIT);
  var off = await pb.evaluate(function (p) {
    var sc = APP.scene, set = sc.setExpression; window.__exprs = []; sc.setExpression = function (e) { window.__exprs.push(e); return set.apply(this, arguments); };
    window.__toasts = []; APP.openSettings();
    var chips = document.querySelectorAll('.gift-chips .fchip'); chips[p.i].click(); document.getElementById('gift-go').click();
    var st = JSON.parse(localStorage.getItem('ppolppol_v2')).settings, ga = st.giftAsked || {};
    return { chip: chips[p.i].textContent, day: ga.day, asked: !!(ga.ids && ga.ids[p.id]), n: st.giftN, exprs: window.__exprs.slice(), oct: APP.oct.state };
  }, pick);
  console.log('   내민 직후:', JSON.stringify(off));
  ok(off.day === pick.day && off.asked && off.n >= 1 && off.exprs[0] === 'idle', '선물 상자: ' + pick.name + ' 내밀자마자 그날 물어봤다는 기록이 저장돼 있다 (giftAsked ' + off.day + ' · ' + pick.id + ') — 답이 나오기 전');
  var NO = new RegExp('^문어 뚜루는 ' + pick.name + '(을|를) 안 (쓰기|두르기)로 했어\\. \\(데모 규칙이 고름\\)$');   /* 11-24 (주인: 내 캐릭터가 거절한 것처럼 읽혔다): 주어 '문어 <이름>' · 받침대로 조사 · 알림에도 데모 규칙 */
  var ans = await pb.waitForFunction(function () { return window.__toasts.some(function (x) { return /기로 했어\. \(데모 규칙이 고름\)/.test(x.t); }); }, null, { timeout: WAIT, polling: 50 }).then(function () { return true; }, function () { return false; });
  var fin = await pb.evaluate(function () { var a = window.__toasts.filter(function (x) { return /기로 했어\. \(데모 규칙이 고름\)/.test(x.t); })[0]; return { toast: a ? a.t : '', exprs: a ? a.ex : [], wear: APP.state.settings.octWear || null, row: [].map.call(document.querySelectorAll('#log .lrow'), function (r) { return r.textContent; }).filter(function (t) { return /선물/.test(t); }).pop() || '' }; });
  console.log('   답:', JSON.stringify(fin));
  ok(ans && NO.test(fin.toast) && /\(데모 규칙이 고름\)/.test(fin.row), '선물 상자: 답은 «' + fin.toast + '» · 기록 줄에 (데모 규칙이 고름)');
  ok(ans && fin.exprs.length >= 1 && fin.exprs.every(function (e) { return e === 'idle'; }), '안 쓴다는 답이 뜬 순간까지의 장면 얼굴: 들여다보는 틈도 답도 평소 얼굴 (11-15 주인 C6 b — 예전 curious → idle) (' + fin.exprs.join(' → ') + ') — 반눈 calm 없음');
  /* 8. 두 탭을 열어 둔 채 주가 바뀐다 (맨 끝에: 닫히는 탭은 한 번 더 저장하므로 그 뒤에 다른 검사를 두지 않는다). 가려진 탭이 먼저 새 주를 알아채 넣으면: 보이는 탭은 그 기록을 받아 따라가고 (제 차례에 또 넣지 않는다 — 둘 합쳐 한 번), 알림은 보이는 탭에서 뜬다 (가려진 탭은 띄우지 않는다) */
  await setUser(pb, SUN, { shells: 20, seeds: 1, days: [WK1, '2026-11-11', SUN], giftDay: SUN, week: WEEK() });   /* giftDay 일요일: 일요일 선물은 이미 받음 (11-12 — 34f77ad 부터 탭으로 돌아오면 그날 선물이 들어온다) */
  await pb.evaluate(function () { document.dispatchEvent(new Event('visibilitychange')); });   /* 이 탭의 '오늘' 을 일요일로 (앞 검사가 넘겨 둔 날짜에서) */
  var pc = await tab(c2);
  await pc.addInitScript({ content: "Object.defineProperty(document, 'hidden', { get: function () { return true; }, configurable: true });" });   /* 이 탭은 가려진 탭 (뒤에 있는 탭) */
  await pc.goto(O + '/index.html?dev=0');
  await pc.waitForSelector('#btn-go:not(.away)', { timeout: WAIT });
  var t0 = await pc.evaluate(function () { var u = APP.state.user; return { key: u.week && u.week.key, shells: u.shells, day: window.__ppolTest.today, hidden: document.hidden }; });
  await pb.waitForFunction(function () { return !document.getElementById('toast').classList.contains('show'); }, null, { timeout: 15000 }).catch(function () {});
  await setDay(pb, MON); await setDay(pc, MON);
  var t1 = await pc.evaluate(function () { document.getElementById('btn-bag').click(); document.getElementById('bag-close').click(); var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user; return { key: u.week.key, shells: u.shells, seeds: u.seeds, day: u.giftDay === window.__ppolTest.today ? 1 : 0 }; });   /* 가려진 탭에서 주가 넘어간다 (살림 다시 그리기 = 1분 틱의 꼬리표 다시 그리기와 같은 weekState) */
  /* 보이는 탭의 1분 틱(66c8110)이 이 사이 월요일 선물(조개 3 · 씨앗 1)을 줄 수 있다 — 그 몫은 기록의 giftDay 로 보고 더한다 (주간 선물은 그래도 둘 합쳐 한 번) */
  var synced = await pb.waitForFunction(function (k) { var u = APP.state.user; return u.week && u.week.key === k && u.shells === 32 + (u.giftDay === k ? 3 : 0); }, MON, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  var toldV = await toldWait(pb);
  await pc.waitForFunction(function () { var p = APP.state.user.week.prev; return p && p.told === 1; }, null, { timeout: WAIT }).catch(function () {});
  var gb = await bagOf(pb), gc = await bagOf(pc), tb = await snap(pb), tc = await snap(pc);
  console.log('   두 탭:', JSON.stringify({ before: t0, paidByHidden: t1, visible: { shells: tb.shells, mem: tb.mem.shells, told: tb.told.length }, hidden: { shells: tc.shells, mem: tc.mem.shells, told: tc.told.length } }));
  var dk = tb.giftDay === MON ? 1 : 0;
  ok(t0.key === WK1 && t0.shells === 20 && t0.hidden && t1.key === MON && t1.shells === 32 + 3 * t1.day && synced && tb.shells === 32 + 3 * dk && tb.seeds === 3 + dk && tb.mem.shells === tb.shells && tc.mem.shells === tb.shells && gb.prev === LINE && gc.prev === LINE,
    '두 탭: 한 탭이 넣으면(조개 32) 다른 탭이 그 기록을 받아 같은 새 주 · 둘 다 살림을 열어도 두 번 넣지 않는다 (둘 합쳐 조개 32 · 씨앗 3' + (dk ? ' + 그날 선물 3 · 1' : '') + ')');
  ok(toldV && tb.told.length === 1 && tc.told.length === 0 && toldOf(tb), '두 탭: 알림은 보이는 탭에서 한 번 (보이는 탭 ' + tb.told.length + ' · 가려진 탭 ' + tc.told.length + ')');
  reportErrors(bag, 'Q');
  await c2.close();

  /* ── 11-12 둘째 묶음 (검증 F19 · F3/C3 · F10 · C12 · C11 · F8 · W13 · C19 · F5 · W8 · F20 · F7 · F6 · F11 · F12 · C14 · F16 · C16) ── 이 묶음의 페이지 에러는 따로 센다 */
  bag = []; bag.ignored = [];
  var TUE = '2026-11-17', WED = '2026-11-18', DAYT = /^오늘 선물: 조개 \d+ · 씨앗 1 \(들어온 날 \d+일째\)$/;
  function keyAddQ(k, n) { var p = k.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2] + n); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function Q7(ids, o) { return Object.assign({ key: MON, claimed: false, q: ids.map(function (id) { return typeof id === 'string' ? { id: id, n: 0, rr: 0 } : id; }) }, o || {}); }
  function dayToasts(pg) { return pg.evaluate(function () { return window.__toasts.filter(function (x) { return /^오늘 선물/.test(x.t); }).map(function (x) { return { t: x.t, pic: x.pic, intro: x.intro, hid: x.hid }; }); }); }
  function dayWait(pg) { return pg.waitForFunction(function () { return window.__toasts.some(function (x) { return /^오늘 선물/.test(x.t); }); }, null, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; }); }
  function disk(pg) { return pg.evaluate(function () { var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user; return { shells: u.shells, seeds: u.seeds, days: u.days, giftDay: u.giftDay, tell: u.giftTell || null, week: u.week }; }); }
  function rowsOf(pg) { return pg.evaluate(function () { document.getElementById('btn-bag').click(); var r = [].map.call(document.querySelectorAll('#bag-body .week-list > li'), function (li) { return li.querySelector('.week-txt').textContent + '|' + li.querySelector('.week-n').textContent; }); document.getElementById('bag-close').click(); return r; }); }
  async function ready(pg, url) { await pg.goto(O + '/index.html?dev=0' + (url || '')); await pg.waitForSelector('#btn-go:not(.away)', { timeout: WAIT }); }
  /* 버튼을 눌러 (플레이어와 같은 길) 칸마다 바꾸기를 다 쓴다 → 칸마다 보인 일 */
  function swapAll(pg) { return pg.evaluate(function () {
    var out = [], sh = document.getElementById('bag-sheet'); if (!sh.open) document.getElementById('btn-bag').click();
    for (var i = 0; i < 7; i++) { var seen = [APP.state.user.week.q[i].id]; for (var k = 0; k < 3; k++) { var b = document.querySelectorAll('#bag-body .week-list > li')[i].querySelector('.week-rr'); if (!b) break; b.click(); seen.push(APP.state.user.week.q[i].id); } out.push(seen); }
    document.getElementById('bag-close').click(); return { slots: out, list: APP.state.user.week.q.map(function (x) { return x.id; }) };
  }); }
  var FIVE = Q7([{ id: 'ask', n: 2, rr: 0 }, { id: 'look', n: 1, rr: 0 }, { id: 'run', n: 1, rr: 0 }, { id: 'kitchen', n: 1, rr: 0 }, { id: 'furn', n: 1, rr: 0 }, { id: 'harvest', n: 0, rr: 1 }, 'water']);

  /* 9. 오늘 선물 알림은 입장 연출 밑에 깔리지 않는다 (F19): 입장이 떠 있는 동안 선물은 들어가고(저장) 알림 줄은 기다린다 → 그 사이 새로고침해도 줄은 남아, 입장이 걷힌 뒤 한 번 */
  var c9 = await ctxOf({ rec: REC(USER({ week: WEEK({ claimed: true }), giftDay: SUN })), day: MON }), p9 = await tab(c9);
  await p9.goto(O + '/index.html?dev=0&intro=1');
  var given9 = await p9.waitForFunction(function () { var u = (JSON.parse(localStorage.getItem('ppolppol_v2')) || {}).user || {}; return window.INTRO && INTRO.phase === 'title' && u.giftDay === window.__ppolTest.today; }, null, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  var u9 = await disk(p9), d9 = await dayToasts(p9), ph9 = await p9.evaluate(function () { return INTRO.phase; });
  console.log('   입장 중 오늘 선물:', JSON.stringify({ given: given9, phase: ph9, shells: u9.shells, tell: u9.tell, toasts: d9 }));
  ok(given9 && ph9 === 'title' && u9.shells === 23 && u9.seeds === 2 && u9.days.indexOf(MON) >= 0 && !d9.length && u9.tell && u9.tell.day === MON, '입장 연출 중: 오늘 선물은 바로 들어가 저장되고 (조개 20 → ' + u9.shells + ') 알림 줄은 띄우지 않고 기다린다 (알림 ' + d9.length + ')');
  await p9.reload();
  await p9.waitForFunction(function () { return window.INTRO && INTRO.phase === 'title' && window.APP && !!APP.state.octopus.name; }, null, { timeout: WAIT }).catch(function () {});
  var d9b = await dayToasts(p9);
  await p9.evaluate(function () { INTRO.dismiss(); });
  var seen9 = await dayWait(p9), d9c = await dayToasts(p9), u9c = await disk(p9);
  ok(!d9b.length && seen9 && d9c.length === 1 && d9c[0].intro === 'done' && d9c[0].t === '오늘 선물: 조개 3 · 씨앗 1 (들어온 날 4일째)' && d9c[0].pic && !u9c.tell && u9c.shells === 23, '입장 중 새로고침해도 오늘 선물 줄은 남아 입장이 걷힌 뒤 한 번 «' + (d9c[0] && d9c[0].t) + '» (그때 ' + (d9c[0] && d9c[0].intro) + ') · 또 주지 않는다 (조개 ' + u9c.shells + ')');
  await c9.close();

  /* 10. 열어 둔 탭이 다음 날을 맞는다 (66c8110: 탭으로 돌아온 순간 · F3/C3): 그날 선물이 들어가고 들어온 날 기록 (user.days · '들어온 날 N일째') 이 하루 오른다 — 할 일 목록은 그대로 (11-12: '사흘 들어오기' 는 뺐다 — 주인 W4 (b)).
     이 탭은 돌아온 그 순간만 보이고 곧 다시 가려진다 — 1분 틱(보이는 탭에서만)이 대신 주지 못하게 해서 '돌아온 순간' 의 길만 본다. 그 순간 탭은 보이므로 알림 줄도 그때 한 번 (12-10: 선물과 같은 저장 · 같은 자리) — 가려진 동안 안 띄우는 것은 11번이 본다 */
  var THU = '2026-11-19';
  var c10 = await ctxOf({ rec: REC(USER({ seeds: 0, days: [MON], giftDay: MON, week: Q7(['ask', 'look', 'run', 'plant', 'harvest', 'water', 'kitchen']) })), day: MON });
  await c10.addInitScript({ content: "window.__hide = false; Object.defineProperty(document, 'hidden', { get: function () { return !!window.__hide; }, configurable: true });" });
  var pd = await tab(c10);
  await ready(pd);
  var r10a = await rowsOf(pd);
  var diag10 = await pd.evaluate(function (d) { window.__hide = true; sessionStorage.setItem('__q_day', d); window.__ppolTest.today = d; window.__toasts = []; var pre = APP.dayDiag ? APP.dayDiag() : null; window.__hide = false; document.dispatchEvent(new Event('visibilitychange')); var post = APP.dayDiag ? APP.dayDiag() : null; window.__hide = true; return { pre: pre, post: post, giftDay: APP.state.user.giftDay }; }, TUE);   /* 12-11: 막은 것을 실패 줄에 남기려고 그 순간의 상태도 읽는다 (읽기만) */
  var gave10 = await pd.waitForFunction(function (d) { return JSON.parse(localStorage.getItem('ppolppol_v2')).user.giftDay === d; }, TUE, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  var hid10 = await dayToasts(pd);
  await pd.evaluate(function () { window.__hide = false; });
  var seen10 = await dayWait(pd), u10 = await disk(pd), r10b = await rowsOf(pd), t10a = await dayToasts(pd);
  console.log('   열어 둔 탭, 다음 날:', JSON.stringify({ rows: [r10a[3], r10b[3]], shells: u10.shells, days: u10.days, hidden: hid10.length, shown: t10a }));
  if (hid10.length !== 1) console.log('   (12-11 진단) 돌아온 순간 알림이 없었다:', JSON.stringify(diag10), JSON.stringify(await pd.evaluate(function () { return window.__toasts.map(function (x) { return [x.t, x.hid]; }); })));
  ok(gave10 && u10.giftDay === TUE && u10.days.join() === [MON, TUE].join() && u10.shells === 23 && u10.seeds === 1 && r10a[3] === '씨앗 심기|0/1' && r10b.join() === r10a.join() && !/사흘/.test(r10b.join()) && hid10.length === 1 && seen10 && t10a.length === 1 && t10a[0].t === '오늘 선물: 조개 3 · 씨앗 1 (들어온 날 2일째)',
    '열어 둔 탭이 다음 날로 (날짜 훅 + 탭으로 돌아옴): 그날 선물 조개 3 · 씨앗 1 · 들어온 날 ' + u10.days.length + ' · 알림 «' + (t10a[0] && t10a[0].t) + '» 은 돌아온 그 순간 한 번 (다시 보여도 한 번) · 할 일 목록은 그대로 (들어온 날로 오르는 일 없음)');
  /* 그날 선물 알림은 떠 있는 다른 알림을 밀어내지 않는다 (F19): 다른 알림(씨앗 없음)이 뜬 채 그날 선물이 들어오면, 그 알림이 걷힌 뒤에 */
  var other = await pd.evaluate(function (d) { sessionStorage.setItem('__q_day', d); window.__ppolTest.today = d; window.__toasts = []; APP.state.user.seeds = 0;
    document.getElementById('btn-bag').click(); document.getElementById('btn-plot0').click();   /* 11-15: 밭 단추는 마당에 (시트엔 없다) */ document.getElementById('bag-close').click(); var t = document.getElementById('toast').textContent; APP.dailyGift(); return t; }, WED);   /* 날짜 넘김 · 다른 알림 · 그날 선물을 한 번에 (1분 틱이 끼어들 틈 없이) */
  var seen10b = await dayWait(pd), t10 = await pd.evaluate(function () { return window.__toasts.slice(); });
  var i10 = t10.map(function (x) { return DAYT.test(x.t); }).indexOf(true);
  ok(seen10b && /^씨앗이 없어/.test(other) && i10 === 1 && t10[0].t === other && t10[1].hid > t10[0].hid && t10.filter(function (x) { return DAYT.test(x.t); }).length === 1, '그날 선물 알림은 떠 있던 다른 알림(«' + other.slice(0, 8) + '…»)이 걷힌 뒤에 한 번 (밀어내지 않는다 — 걷힘 ' + (t10[0] && t10[0].hid) + ' → ' + (t10[1] && t10[1].hid) + ')');

  /* 두 탭 (둘 다 보이는 탭): 한 탭이 그날 선물을 주면 다른 탭은 그 기록을 받아 또 주지 않는다 · 알림도 둘 합쳐 한 번 */
  await pd.evaluate(function (d) { localStorage.setItem('__q_day', d); }, WED);   /* 새 탭도 같은 날로 연다 (탭마다의 날짜 훅이 없을 때) */
  var pd2 = await tab(c10); await ready(pd2);
  await setDay(pd, THU); await setDay(pd2, THU);
  await pd2.evaluate(function () { window.__toasts = []; });   /* 12-11: 다른 탭의 알림 기록도 선물 전에 비운다 — 기록을 받은 다른 탭이 먼저 띄운 한 번을 받은 뒤에 비우면 지워져 0 + 0 으로 셌다 */
  await pd.evaluate(function () { window.__toasts = []; APP.dailyGift(); });
  var sync10 = await pd2.waitForFunction(function (d) { return APP.state.user.giftDay === d; }, THU, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  await pd2.evaluate(function () { APP.dailyGift(); });
  await Promise.race([dayWait(pd), dayWait(pd2)]); await pd.waitForTimeout(1500);   /* 12-11: 어느 탭이 띄우든 한 번 (먼저 본 탭) — 그 뒤 잠깐 더 봐서 두 번째가 오면 센다 */
  var u10c = await disk(pd), a10 = await dayToasts(pd), b10 = await dayToasts(pd2);
  if (a10.length + b10.length !== 1) { var dg = function (pg) { return pg.evaluate(function () { return { d: APP.dayDiag ? APP.dayDiag() : null, gt: APP.state.user.giftTell || null, gd: APP.state.user.giftDay, hidden: document.hidden, intro: window.INTRO ? INTRO.phase : '', toasts: window.__toasts.map(function (x) { return [x.t, x.hid]; }) }; }); }; console.log('   (12-11 진단) 두 탭 알림:', JSON.stringify({ a: await dg(pd), b: await dg(pd2), sync: sync10 })); }
  ok(sync10 && u10c.shells === 29 && u10c.seeds === 2 && u10c.days.filter(function (d) { return d === THU; }).length === 1 && a10.length + b10.length === 1, '두 탭: 그날 선물은 둘 합쳐 한 번 (조개 26 → ' + u10c.shells + ' · 알림 ' + a10.length + ' + ' + b10.length + ')');
  await c10.close();

  /* 11. 가려진 탭 · 1분 틱 (가짜 시계 — 66c8110): 가려진 동안엔 주지도 알리지도 않고, 보이게 된 뒤 1분 틱이 자정을 넘긴 날의 선물을 준다 (한 번) */
  var c11 = await ctxOf({ rec: REC(USER({ days: [MON], giftDay: MON, week: Q7(['ask', 'look', 'run', 'plant', 'harvest', 'water', 'kitchen']) })), day: '' });
  await c11.addInitScript({ content: "window.__hide = true; Object.defineProperty(document, 'hidden', { get: function () { return !!window.__hide; }, configurable: true });" });
  var pk = await tab(c11);
  await pk.clock.install({ time: new Date(2026, 10, 17, 23, 57, 0) });   /* 화요일 밤 (날짜 훅 없이 — 가짜 시계의 날짜) */
  await ready(pk);
  var gave11 = await pk.waitForFunction(function () { var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user; return u.giftDay === '2026-11-17'; }, null, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });   /* 가려진 채 연 탭: 부팅 2.5 s 뒤에 주기는 한다 */
  var k1 = await dayToasts(pk), u11 = await disk(pk);
  await pk.evaluate(function () { window.__hide = false; });   /* 보이게 된다 (신호 없이 — 탭으로 돌아온 신호의 400 ms 뒤 그날 선물이 아래 시계 넘김에 섞이지 않게) */
  var seen11 = await dayWait(pk), k2 = await dayToasts(pk);
  ok(gave11 && !k1.length && u11.tell && seen11 && k2.length === 1, '가려진 탭: 그날 선물은 들어가도 알림 줄은 가려진 동안 띄우지 않고 (' + k1.length + '), 보이게 되면 한 번 (' + k2.length + ')');
  await pk.evaluate(function () { window.__hide = true; window.__toasts = []; });
  await pk.clock.fastForward('04:00');   /* 수요일 00:01 — 가려진 탭의 1분 틱 */
  var u11b = await disk(pk), k3 = await dayToasts(pk);
  await pk.evaluate(function () { window.__hide = false; });
  await pk.clock.fastForward('01:05');   /* 보이는 탭의 1분 틱 (탭으로 돌아온 신호 없이) */
  var seen11c = await dayWait(pk), u11c = await disk(pk), k4 = await dayToasts(pk), r11 = await rowsOf(pk);
  console.log('   가짜 시계:', JSON.stringify({ hiddenTick: { giftDay: u11b.giftDay, toasts: k3.length }, visibleTick: { giftDay: u11c.giftDay, days: u11c.days, shells: u11c.shells, toasts: k4 }, row: r11[3] }));
  ok(u11b.giftDay === '2026-11-17' && !k3.length && seen11c && u11c.giftDay === WED && u11c.days.join() === [MON, '2026-11-17', WED].join() && u11c.shells === 26 && k4.length === 1 && k4[0].t === '오늘 선물: 조개 3 · 씨앗 1 (들어온 날 3일째)' && r11[3] === '씨앗 심기|0/1', '1분 틱 (가짜 시계로 자정 넘김): 가려진 동안엔 그대로 (' + u11b.giftDay + ') · 보이면 수요일 선물 한 번 «' + (k4[0] && k4[0].t) + '» · 할 일 칸 ' + r11[3]);
  await c11.close();

  /* 12. 산책 묻기 · 가구 옮기기는 정말 한 것만 센다 (F10 · C12) */
  var c12 = await ctxOf({ rec: REC(USER({ days: [MON], giftDay: MON, week: Q7(['ask', 'furn', 'look', 'run', 'plant', 'harvest', 'water']) })), day: MON }), pf = await tab(c12);
  await ready(pf);
  function qn(pg, id) { return pg.evaluate(function (id) { return APP.state.user.week.q.filter(function (x) { return x.id === id; })[0].n | 0; }, id); }
  var fm = await pf.evaluate(function () {
    var sc = APP.scene, id = 'crate', r = { id: id };
    function n() { return APP.state.user.week.q[1].n | 0; }
    r.carry1 = sc.furnMode(true); sc.furnSelect(id); sc.furnSave(); r.same = n();   /* 11-15 가구 모드: 열고 아무것도 안 바꾸고 저장하기 */
    r.carry2 = sc.furnMode(true); sc.furnSelect(id); r.rot = sc.furnRotate(); sc.furnSave(); r.turned = n();   /* 돌려서 저장하기 */
    return r;
  });
  ok(fm.carry1 && fm.carry2 && fm.rot && fm.same === 0 && fm.turned === 1, '가구: 모드를 열고 그대로 저장하면 안 센다 (' + fm.same + ') · 돌려 저장하면 센다 (' + fm.turned + ')');
  await pf.evaluate(function () { window.__plan = BRAIN.plan; BRAIN.plan = function () { BRAIN.plan = window.__plan; return Promise.reject(new Error('test: brain stop')); }; window.__toasts = []; document.getElementById('btn-go').click(); });
  var stop12 = await pf.waitForFunction(function () { return window.__toasts.some(function (x) { return /^두뇌가 잠깐 멈췄어/.test(x.t); }); }, null, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  var ask1 = await qn(pf, 'ask'), trips1 = await pf.evaluate(function () { return APP.state.trips.length; });
  await waitIdle(pf, WAIT);
  await pf.evaluate(function () { document.getElementById('btn-go').click(); });
  var ask2ok = await pf.waitForFunction(function () { return (APP.state.user.week.q[0].n | 0) === 1; }, null, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  ok(stop12 && ask1 === 0 && trips1 === 0 && ask2ok, '산책 묻기: 두뇌가 멈춰 차례가 없던 물음은 안 센다 (' + ask1 + ') · 차례가 시작된 물음은 센다 (1)');
  await waitIdle(pf, WAIT);
  await c12.close();

  /* 13. 나눠 주는 일 (C11 · F8 · W13): 바꾸기는 그 칸이 이번 주에 보여 준 일을 다시 내지 않고, 뺀 '사흘 들어오기' 를 내지 않고 (주인 11-12 W4 (b)), 포스터가 없으면 '포스터 일기' 를 내지 않는다 (새 주에도). 낸 목록은 바로 저장 · 다시 열어도 같다 */
  var c13 = await ctxOf({ rec: REC(USER({ days: [MON, TUE, WED], giftDay: WED, week: Q7(['ask', 'look', 'run', 'furn', 'harvest', 'water', 'kitchen']) })), day: WED }), pr = await tab(c13);
  await ready(pr);
  var sw13 = await swapAll(pr), all13 = [].concat.apply([], sw13.slots);
  var rep13 = sw13.slots.filter(function (s) { return s.some(function (id, k) { return s.indexOf(id) !== k; }); });
  ok(sw13.slots.every(function (s) { return s.length >= 2; }) && !rep13.length && all13.indexOf('days') < 0 && all13.indexOf('diary') < 0, '바꾸기: 들어온 날이 사흘이어도 뺀 «사흘 들어오기» 는 나오지 않고 · 포스터가 없으면 «포스터 일기» 도 내지 않는다 · 칸마다 보인 일이 겹치지 않는다 (' + JSON.stringify(sw13.slots) + ')');
  /* 여러 주에 걸쳐: 새 주의 일곱 가지 + 칸마다 바꾸기 세 번 */
  var weeks = ['2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21'], dealt = [], reps = rep13.length, dia = 0, saved = 0, same = 0;
  for (var wi = 0; wi < weeks.length; wi++) {
    await setUser(pr, weeks[wi], { giftDay: weeks[wi], week: null });
    var w1 = await pr.evaluate(function () { document.getElementById('btn-bag').click(); document.getElementById('bag-close').click(); var d = JSON.parse(localStorage.getItem('ppolppol_v2')).user.week; return { q: d && d.q.map(function (x) { return x.id; }), key: d && d.key }; });
    await pr.reload(); await pr.waitForSelector('#btn-go:not(.away)', { timeout: WAIT });
    var w2 = await pr.evaluate(function () { return APP.state.user.week.q.map(function (x) { return x.id; }); });
    if (w1.key === weeks[wi]) saved++; if (w1.q && w1.q.join() === w2.join()) same++;
    dealt.push(w2.join(',')); if (w2.indexOf('diary') >= 0) dia++;
    var sw = await swapAll(pr);
    reps += sw.slots.filter(function (s) { return s.some(function (id, k) { return s.indexOf(id) !== k; }); }).length;
    dia += [].concat.apply([], sw.slots).filter(function (id) { return id === 'diary'; }).length;
  }
  console.log('   나눠 준 주:', JSON.stringify(dealt));
  ok(reps === 0, '바꾸기: 한 칸이 이번 주에 보여 준 일은 다시 나오지 않는다 (6주 · 42칸 · 바꾸기 세 번씩 — 되돌아온 칸 ' + reps + ')');
  ok(dia === 0 && saved === weeks.length && same === weeks.length, '새 주: 포스터가 없으면 «포스터 일기» 를 나눠 주지 않는다 (' + dia + ') · 나눈 목록은 바로 저장 (' + saved + '/' + weeks.length + ') · 새로고침해도 같다 (' + same + '/' + weeks.length + ')');
  /* 포스터가 생기면 다시 나온다 (빼기만 하는 게 아니다) · 예전에 나눠 준 목록은 그대로 · 옛 기록(seen 없음 · 뺀 '선물 상자' 일)도 그대로 열린다 */
  await setUser(pr, '2026-12-28', { giftDay: '2026-12-28', week: null });
  await pr.evaluate(function () { APP.state.trips.push({ id: 'tq-poster', date: '2026-12-20', seq: 1, status: 'done', kind: 'out', startedAt: 1, endedAt: 2, events: [], receipt: null, poster: { title: '시험 포스터', type: 'poster' } }); APP.save(); });
  var withP = 0;
  for (var pi = 0; pi < 6; pi++) { await setUser(pr, keyAddQ('2026-12-28', 7 * pi), { giftDay: keyAddQ('2026-12-28', 7 * pi), week: null }); var ids = (await pr.evaluate(function () { document.getElementById('btn-bag').click(); document.getElementById('bag-close').click(); return APP.state.user.week.q.map(function (x) { return x.id; }); })); if (ids.indexOf('diary') >= 0) withP++; }
  await setUser(pr, '2027-03-01', { giftDay: '2027-03-01', week: { key: '2027-03-01', claimed: false, q: [{ id: 'ask', n: 1, rr: 0 }, { id: 'gift', n: 1, rr: 0 }, { id: 'diary', n: 0, rr: 1 }, { id: 'run', n: 1, rr: 2 }, { id: 'look', n: 0, rr: 0 }, { id: 'water', n: 1, rr: 0 }, { id: 'plant', n: 0, rr: 0 }] } });
  var old13 = await pr.evaluate(function () { APP.state.trips = []; document.getElementById('btn-bag').click(); var q = APP.state.user.week.q.map(function (x) { return x.id + ':' + x.n + ':' + x.rr; }); var b = document.querySelectorAll('#bag-body .week-list > li')[4].querySelector('.week-rr'); if (b) b.click(); var y = APP.state.user.week.q[4]; document.getElementById('bag-close').click(); return { q: q, swapped: y.id + ':' + y.n + ':' + y.rr, seen: y.seen }; });
  console.log('   옛 목록:', JSON.stringify(old13));
  ok(withP >= 1 && old13.q[0] === 'ask:1:0' && !/^gift/.test(old13.q[1]) && old13.q[2] === 'diary:0:1' && old13.q[3] === 'run:1:2' && /^[a-z]+:0:1$/.test(old13.swapped) && old13.swapped.indexOf('look') < 0 && JSON.stringify(old13.seen) === '["look"]',
    '포스터가 생기면 «포스터 일기» 도 다시 나온다 (' + withP + '/6주) · 예전에 나눈 목록은 그대로 (포스터 없이도 «포스터 일기» 칸 유지) · 뺀 선물 일 칸만 다른 일로 · seen 없는 옛 칸도 바꾸기가 된다');
  await c13.close();

  /* 14. 2D 장면 (C19): '위층 옷방' · '가구' 는 새 주에도 · 바꾸기로도 나눠 주지 않는다 (예전에 나눈 칸은 그대로) */
  var c14 = await ctxOf({ rec: REC(USER({ days: [MON], giftDay: MON, week: Q7(['ask', 'loft', 'furn', 'look', 'run', 'water', 'kitchen']) })), day: MON }), p2 = await tab(c14);
  await ready(p2, '&scene=2d');
  var mode14 = await p2.evaluate(function () { return APP.sceneMode; }), keep14 = await rowsOf(p2), bad2d = 0, sw14 = [];
  for (var ti = 0; ti < 4; ti++) {
    await setUser(p2, keyAddQ('2026-11-23', 7 * ti), { giftDay: keyAddQ('2026-11-23', 7 * ti), week: null });
    var sw2 = await swapAll(p2); sw14.push(sw2.slots.map(function (s) { return s.join('>'); }).join(' '));
    bad2d += [].concat.apply([], sw2.slots).filter(function (id) { return id === 'loft' || id === 'furn'; }).length;
  }
  console.log('   2D 주:', JSON.stringify(sw14));
  ok(mode14 === '2d' && bad2d === 0 && keep14[1] === '위층 옷방 가 보기|0/1' && keep14[2] === '가구 하나 옮기기|0/1', '2D 장면: 새 주 · 바꾸기에서 «위층 옷방» · «가구» 가 나오지 않는다 (4주 — ' + bad2d + ') · 전에 나눈 칸은 그대로');
  await c14.close();

  /* 15. 살림 시트 (360x740): 다섯 가지를 하면 받기 단추가 쪽지 바로 아래 · 화면 안 (F5). 꼬리표 점은 바탕과 떨어진 색 · 이름에도 (W8). 받으면 '받았어' 줄이 그 자리 · 키보드 자리도 그 줄 (F6) */
  var c15 = await ctxOf({ rec: REC(USER({ days: [MON], giftDay: MON, week: FIVE, sets: { attic: '2026-11-10', school: '2026-11-12' } })), day: MON }), pg = await tab(c15);
  await ready(pg);
  var v15 = await pg.evaluate(function () {
    var b = document.getElementById('btn-bag'), a = getComputedStyle(b, '::after'), bs = getComputedStyle(b);
    var r = { aria: b.getAttribute('aria-label'), dot: { w: parseFloat(a.width), anim: a.animationName, bg: a.backgroundColor, frame: bs.borderTopColor, ring: a.boxShadow } };
    b.click(); var body = document.getElementById('bag-body'), kids = [].slice.call(body.children), note = kids.filter(function (x) { return /일곱 가지/.test(x.textContent); })[0], c = document.getElementById('week-claim'), cr = c.getBoundingClientRect();
    r.claim = { next: note && note.nextElementSibling === c, beforeList: !!(c.compareDocumentPosition(body.querySelector('.week-list')) & 4), top: Math.round(cr.top), bottom: Math.round(cr.bottom), vh: innerHeight, door: document.getElementById('btn-door').getAttribute('aria-label') };
    r.kitchen = [].map.call(body.querySelectorAll('.week-txt'), function (x) { return x.textContent; }).filter(function (t) { return /들르기/.test(t); })[0];
    c.focus(); c.click();
    var got = document.getElementById('week-got'), n2 = [].slice.call(body.children).filter(function (x) { return /일곱 가지/.test(x.textContent); })[0];
    r.after = { got: !!got, place: !!got && n2.nextElementSibling === got, focus: document.activeElement === got, aria: b.getAttribute('aria-label'), dot: b.classList.contains('has-gift') };
    document.getElementById('bag-close').click(); return r;
  });
  console.log('   시트 · 꼬리표:', JSON.stringify(v15));
  ok(v15.claim.next && v15.claim.beforeList && v15.claim.bottom <= v15.claim.vh, '다섯 가지를 하면 «주간 선물 받기» 가 쪽지 바로 아래 · 목록 위 · 360x740 화면 안 (위 ' + v15.claim.top + ' · 아래 ' + v15.claim.bottom + ' / ' + v15.claim.vh + ')');
  ok(v15.aria === '살림, 조개 20, 주간 선물이 있어' && v15.dot.w >= 10 && v15.dot.anim === 'none' && v15.dot.bg !== v15.dot.frame && /0px 0px 0px 2px/.test(v15.dot.ring), '꼬리표: 이름 «' + v15.aria + '» · 점 ' + v15.dot.w + 'px · 틀(' + v15.dot.frame + ')과 다른 색(' + v15.dot.bg + ') · 바탕색 테두리 · 깜빡임 없음');
  ok(v15.after.got && v15.after.place && v15.after.focus && v15.after.aria === '살림, 조개 32' && !v15.after.dot, '받은 뒤: «이번 주 선물은 받았어.» 가 단추 자리 · 키보드 자리도 그 줄 · 꼬리표 이름에서 선물이 빠지고 점 없음 («' + v15.after.aria + '»)');
  ok(v15.kitchen === '놀이방 들르기' && v15.claim.door === '놀이방', '할 일 이름은 문에 적힌 방 이름 그대로 («' + v15.kitchen + '» · 문 «' + v15.claim.door + '»)');
  /* 바꾸기 · 다시 입기 뒤 키보드 자리 (F6) · 세트 이름 한 번 (F12) */
  await setUser(pg, MON, { week: FIVE });
  var f15 = await pg.evaluate(function () {
    document.getElementById('btn-bag').click(); var li = function (i) { return document.querySelectorAll('#bag-body .week-list > li')[i]; }, r = {};
    var b = li(6).querySelector('.week-rr'); b.focus(); b.click(); r.rr = li(6).contains(document.activeElement) && document.activeElement !== document.body; r.rrOn = document.activeElement.className;
    var b5 = li(5).querySelector('.week-rr'); b5.focus(); b5.click(); b5 = li(5).querySelector('.week-rr'); b5.focus(); b5.click(); r.rr2 = li(5).contains(document.activeElement); r.rr2On = document.activeElement.className;   /* 마지막 바꾸기: 단추가 없어지면 그 줄의 글 */
    document.getElementById('bag-close').click();
    window.__toasts = []; document.getElementById('btn-sew').click(); document.querySelector('#sew-body details.sew-sets').open = true; var sl = document.querySelectorAll('#sew-body .week-list > li'), at = -1;   /* 11-15: 접힌 세트 도감을 펼친다 (다시 입기 뒤 다시 그려도 펼친 채) */
    [].forEach.call(sl, function (x, k) { if (/다락방 차림/.test(x.textContent)) at = k; });
    var w = sl[at].querySelector('.week-rr'); r.label = w.getAttribute('aria-label'); w.focus(); w.click();
    r.wear = document.querySelectorAll('#sew-body .week-list > li')[at].querySelector('.week-rr') === document.activeElement; r.toast = document.getElementById('toast').textContent;
    document.getElementById('sew-close').click(); return r;
  });
  console.log('   키보드 자리:', JSON.stringify(f15));
  ok(f15.rr && /week-rr/.test(f15.rrOn) && f15.rr2 && /week-txt/.test(f15.rr2On) && f15.wear, '키보드 자리: 바꾸기 뒤 같은 줄의 바꾸기 단추 · 단추가 없어지면 그 줄의 글 · 다시 입기 뒤 같은 줄의 다시 입기 (body 로 떨어지지 않는다)');
  ok(f15.label === '다락방 차림 다시 입기' && f15.toast === '다락방 차림으로 입었어', '세트 이름은 한 번: «' + f15.label + '» · «' + f15.toast + '»');
  await c15.close();

  /* 16. 320x568: 받기 단추의 수량은 한 줄 (F20) · 바꾸기 · 다시 입기는 누르는 곳 높이 44px, 줄은 그대로, 시트 몸이 옆으로 넘치지 않는다 (F7 · C13) */
  var c16 = await browser.newContext({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 1, locale: 'ko-KR', colorScheme: 'light', hasTouch: true, isMobile: true });
  await c16.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
  await c16.addInitScript({ content: "if (!localStorage.getItem('__q_seed')) { localStorage.setItem('__q_seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(REC(USER({ days: [MON], giftDay: MON, week: FIVE, sets: { attic: '2026-11-10', school: '2026-11-12' } })))) + '); } ' + "window.__ppolTest = { today: '" + MON + "' };" + REC_UI });
  var pt = await tab(c16); await ready(pt);
  var m16 = await pt.evaluate(function () {
    function hit(x) { x.scrollIntoView({ block: 'center' }); var q = x.getBoundingClientRect(), cx = q.x + q.width / 2, cy = q.y + q.height / 2; return { h: Math.round(q.height), up: document.elementFromPoint(cx, cy - 21.5) === x, down: document.elementFromPoint(cx, cy + 21.5) === x }; }
    document.getElementById('btn-bag').click(); var body = document.getElementById('bag-body'), r = {};
    var nb = document.querySelector('#week-claim .nobr'), ys = {}; [].forEach.call(nb.getClientRects(), function (q) { ys[Math.round(q.top)] = 1; }); r.amountLines = Object.keys(ys).length; r.amount = nb.textContent;
    r.rr = [].map.call(body.querySelectorAll('.week-rr'), hit); r.bagX = body.scrollWidth - body.clientWidth;
    r.rows = [].map.call(body.querySelectorAll('.week-row'), function (x) { var inner = Math.max.apply(null, [].map.call(x.children, function (c) { return c.getBoundingClientRect().height; })); return Math.round(x.getBoundingClientRect().height - Math.max(44, inner + 4)); });   /* 줄 높이 − max(44, 안의 것 + 위아래 2px) : 단추 때문에 더 커진 만큼 (테두리 2px 까지) */
    document.getElementById('bag-close').click(); document.getElementById('btn-sew').click(); var sb = document.getElementById('sew-body'); sb.querySelector('details.sew-sets').open = true;   /* 11-15: 접힌 세트 도감을 펼쳐서 잰다 */
    r.wear = [].map.call(sb.querySelectorAll('.week-rr'), hit); r.sewX = sb.scrollWidth - sb.clientWidth; document.getElementById('sew-close').click();
    return r;
  });
  console.log('   320:', JSON.stringify(m16));
  ok(m16.amountLines === 1 && m16.amount === '(조개 12 · 씨앗 2)', '320 px: 받기 단추의 수량 «' + m16.amount + '» 은 한 줄 (끊기지 않는다)');
  ok(m16.rr.length >= 2 && m16.wear.length === 2 && m16.rr.concat(m16.wear).every(function (x) { return x.up && x.down; }) && m16.rows.every(function (d) { return d <= 2; }) && m16.bagX === 0 && m16.sewX === 0,
    '320 px: 바꾸기 · 다시 입기는 보이는 높이 ' + m16.rr[0].h + 'px 여도 누르는 곳 44px (위아래 끝 톡이 단추) · 줄이 단추 때문에 더 커지지 않는다 (' + Math.max.apply(null, m16.rows) + ') · 시트 몸 옆 넘침 ' + m16.bagX + ' · ' + m16.sewX);
  await c16.close();

  /* 17. 세트 도감은 옷 · 신발 · 장식을 바꿨을 때만 본다 (C14): 기본 옷(= '다락방 차림')에서 머리만 바꾸거나 재봉틀 시트를 열어도 적지 않고, 옷을 바꿨다가 기본 옷으로 돌아오면 그때 적는다 */
  var c17 = await ctxOf({ rec: REC(USER({ days: [MON], giftDay: MON, week: Q7(['ask', 'look', 'run', 'plant', 'harvest', 'water', 'kitchen']) })), day: MON }), pl = await tab(c17);
  await ready(pl);
  function lookPickQ(pg, tabId, cat, id) { return pg.evaluate(async function (a) { window.__toasts = []; if (!document.getElementById('look-sheet').open) APP.openLook(); document.getElementById('look-tab-' + a.tab).click(); document.querySelector('#look-items [data-part="' + a.cat + '"][data-id="' + a.id + '"]').click(); await Promise.resolve(); var st = APP.state.user.sets || {}; return { toasts: window.__toasts.map(function (x) { return x.t; }), attic: st.attic || null, outfit: APP.state.settings.player && APP.state.settings.player.outfit }; }, { tab: tabId, cat: cat, id: id }); }
  var h1 = await lookPickQ(pl, 'hair', 'hair', 'short');
  var sew17 = await pl.evaluate(function () { document.getElementById('look-sheet').close(); document.getElementById('btn-sew').click(); var t = [].map.call(document.querySelectorAll('#sew-body details.sew-sets > summary'), function (x) { return x.textContent; }).filter(function (x) { return /세트 도감/.test(x); })[0] || '';   /* 11-15: 세트 도감은 접힌 한 줄 (summary) */ document.getElementById('sew-close').click(); return { h: t, attic: (APP.state.user.sets || {}).attic || null }; });
  var o1 = await lookPickQ(pl, 'outfit', 'outfit', 'knit'), o2 = await lookPickQ(pl, 'outfit', 'outfit', 'dress');
  console.log('   세트 도감:', JSON.stringify({ hair: h1, sew: sew17, knit: o1, dress: o2 }));
  ok(h1.outfit === 'dress' && !h1.attic && !h1.toasts.length && !sew17.attic && /0\/9/.test(sew17.h), '기본 옷 그대로 머리만 바꾸면 세트 도감에 적지 않는다 (알림 ' + h1.toasts.length + ') · 재봉틀 시트를 열어도 («' + sew17.h + '»)');
  ok(!o1.attic && o2.attic === MON && o2.toasts.indexOf('세트 도감에 적었어: 다락방 차림') >= 0, '옷을 바꿨다가 기본 옷으로 돌아오면 그때 «세트 도감에 적었어: 다락방 차림»');
  await c17.close();

  /* 18. 선물 상자 (F16 · C16): 답은 누른 순간에 정해져 물어봤다는 표시와 같은 저장에 (쓰기로 했으면 쓰는 것까지) — 1.3 s 틈에 새로고침해도 답이 남는다. ids 없는 기록도 그날 처음 묻는 것으로 */
  var c18 = await ctxOf({ rec: REC(USER({ days: [MON], giftDay: MON, week: Q7(['ask', 'look', 'run', 'plant', 'harvest', 'water', 'kitchen']) })), day: MON }), pz = await tab(c18);
  await ready(pz);
  var yesPick = await pz.evaluate(function () {
    var list = SCENE3D.COSTUMES.filter(function (c) { return !c.award; }), d = new Date(2026, 10, 16);
    for (var k = 0; k < 30; k++) {
      var dk = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      for (var i = 0; i < list.length; i++) if (BRAIN.rng(BRAIN.hashSeed('gift', dk, list[i].id, '뚜루'))() < 0.65) return { day: dk, i: i, id: list[i].id, slot: list[i].slot, name: list[i].name };
      d.setDate(d.getDate() + 1);
    }
    return null;
  });
  must(!!yesPick, '선물 상자: 쓰기로 할 날 · 물건을 찾음 ' + JSON.stringify(yesPick));
  await setUser(pz, yesPick.day, { giftDay: yesPick.day });
  await pz.evaluate(function (d) { APP.state.settings.giftAsked = { day: d }; APP.save(); document.dispatchEvent(new Event('visibilitychange')); }, yesPick.day);   /* ids 없는 그날 기록 (손으로 고친 · 남의 빌드) */
  await waitIdle(pz, WAIT);
  var at18 = await pz.evaluate(function (p) {
    APP.openSettings(); var chips = document.querySelectorAll('.gift-chips .fchip'); chips[p.i].click(); document.getElementById('gift-go').click();
    var st = JSON.parse(localStorage.getItem('ppolppol_v2')).settings;   /* 누른 바로 그 순간의 저장 (= 이때 새로고침하면 열리는 기록) */
    return { asked: !!(st.giftAsked && st.giftAsked.ids && st.giftAsked.ids[p.id]), wear: st.octWear || null };
  }, yesPick);
  await pz.reload(); await pz.waitForSelector('#btn-go:not(.away)', { timeout: WAIT });
  var re18 = await pz.evaluate(function (p) { window.__toasts = []; APP.openSettings(); var chips = document.querySelectorAll('.gift-chips .fchip'); chips[p.i].click(); document.getElementById('gift-go').click(); var t = document.getElementById('toast').textContent; return { toast: t, wear: APP.state.settings.octWear || null }; }, yesPick);
  console.log('   선물 상자 (쓰기로):', JSON.stringify({ pick: yesPick, atPress: at18, afterReload: re18 }));
  ok(at18.asked && at18.wear && at18.wear[yesPick.slot] === yesPick.id && re18.wear && re18.wear[yesPick.slot] === yesPick.id && re18.toast === '오늘은 이미 물어봤어. 내일 또 물어볼 수 있어',
    '선물 상자: ' + yesPick.name + ' 을 내민 순간 «물어봄» 과 «쓰기로 함» 이 같이 저장 → 1.3 s 안에 새로고침해도 쓰고 있다 · 다시 내밀면 같은 한 줄');
  await c18.close();

  /* 19. 뺀 일이 든 옛 주 (주인 11-12, 검증 W4 (b) — '이번 주에 사흘 들어오기' 는 들어온 날만 세는 출석 숙제라 뺐다): 그 칸만 모르는 칸처럼 다른 일로 바뀌고 바로 저장된다.
         다른 여섯 칸의 진행 · 바꾼 횟수 · 보여 준 일 · 받은 표시 · 조개 · 씨앗 · 들어온 날 기록은 그대로. 새로고침해도 · 같은 기록을 다른 문맥에서 열어도 같은 일 (시드) */
  var OLD19 = Q7([{ id: 'ask', n: 1, rr: 0 }, { id: 'look', n: 1, rr: 1, seen: ['water'] }, { id: 'run', n: 0, rr: 2 }, { id: 'days', n: 0, rr: 1, seen: ['plant'] }, { id: 'harvest', n: 1, rr: 0 }, { id: 'furn', n: 0, rr: 0 }, { id: 'kitchen', n: 1, rr: 3 }]);
  var U19 = USER({ shells: 41, seeds: 3, days: [MON, TUE], giftDay: TUE, week: OLD19 });
  async function open19() {
    var c = await ctxOf({ rec: REC(U19), day: TUE }), p = await tab(c); await ready(p);
    var r = await p.evaluate(function () { var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user, w = u.week; return { disk: w.q.map(function (x) { return x.id + ':' + x.n + ':' + x.rr + (x.seen ? ':' + x.seen.join('/') : ''); }), mem: APP.state.user.week.q.map(function (x) { return x.id + ':' + x.n + ':' + x.rr; }), key: w.key, claimed: w.claimed, shells: u.shells, seeds: u.seeds, days: u.days.join(), giftDay: u.giftDay, kept: w.kept === undefined ? null : w.kept }; });
    r.rows = await rowsOf(p);
    return { c: c, p: p, r: r };
  }
  var o19 = await open19(), a19 = o19.r;
  await o19.p.reload(); await o19.p.waitForSelector('#btn-go:not(.away)', { timeout: WAIT });
  var b19 = await o19.p.evaluate(function () { return APP.state.user.week.q.map(function (x) { return x.id + ':' + x.n + ':' + x.rr; }); });
  await o19.c.close();
  var o19b = await open19(), c19 = o19b.r; await o19b.c.close();
  var new19 = String(a19.disk[3]).split(':'), ids19 = a19.disk.map(function (x) { return String(x).split(':')[0]; });
  console.log('   뺀 일이 든 옛 주:', JSON.stringify({ disk: a19.disk, reload: b19, other: c19.disk, rows: a19.rows }));
  ok(a19.key === MON && a19.claimed === false && a19.disk[0] === 'ask:1:0' && a19.disk[1] === 'look:1:1:water' && a19.disk[2] === 'run:0:2' && a19.disk[4] === 'harvest:1:0' && a19.disk[5] === 'furn:0:0' && a19.disk[6] === 'kitchen:1:3'
    && new19[0] !== 'days' && new19[1] === '0' && new19[2] === '0' && ids19.indexOf(new19[0]) === 3 && ids19.lastIndexOf(new19[0]) === 3 && a19.mem.join() === a19.disk.map(function (x) { return x.split(':').slice(0, 3).join(':'); }).join()
    && a19.shells === 41 && a19.seeds === 3 && a19.days === [MON, TUE].join() && a19.giftDay === TUE && a19.rows.length === 7 && !/사흘/.test(a19.rows.join()) && a19.kept === null,
    "뺀 «이번 주에 사흘 들어오기» 가 든 옛 주: 그 칸만 «" + new19[0] + "» (0 · 바꾸기 그대로 3번) 로 바뀌어 바로 저장 · 나머지 여섯 칸 (진행 · 바꾼 횟수 · 보여 준 일) · 받은 표시 · 조개 41 · 씨앗 3 · 들어온 날 기록 그대로 (들어온 날 둘 — 한 일로 남기지 않는다)");
  ok(b19.join() === a19.mem.join() && c19.disk.join() === a19.disk.join(), '그 바뀐 칸은 새로고침해도 같고 · 같은 기록을 다른 문맥에서 열어도 같은 일 (' + c19.disk[3] + ')');

  /* 20. 자는 문어를 깨운 «산책 갈래?» 는 '문어한테 산책 갈지 묻기' 로 세지 않는다 (주인 11-12, 검증 W5 (b)). 누름은 그대로 깨우고 차례도 그대로.
         깨우는 동안 한 번 더 눌러도 (큰 버튼 · APP.invite) 셈이 생기지 않는다. 깨어 있는 문어에게 묻기는 예전처럼 센다 (차례가 정해진 뒤) */
  var c20 = await ctxOf({ rec: REC(USER({ days: [MON], giftDay: MON, week: Q7(['ask', 'look', 'run', 'plant', 'harvest', 'water', 'kitchen']) })), day: MON }), pw = await tab(c20);   /* 깨어 있는 틈 0 (차례가 끝나면 바로 눕는다) */
  await ready(pw);
  await pw.evaluate(function () { window.__ppolTest.forceKind = 'home'; document.getElementById('btn-go').click(); });   /* 깨어 있는 문어에게 (두뇌 훅: 집에 있는 날 — 차례가 끝나면 담요에서 잔다) */
  var aw20 = await pw.waitForFunction(function () { return (APP.state.user.week.q[0].n | 0) === 1; }, null, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  await waitIdle(pw, WAIT);
  var slept20 = await pw.waitForFunction(function () { return APP.oct.state === 'sleep' && APP.restPhase() === 'nap'; }, null, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  var w20 = await pw.evaluate(function () {
    var n0 = APP.state.trips.length, b = document.getElementById('btn-go'), st0 = APP.oct.state;
    b.click(); var st1 = APP.oct.state; APP.invite(); b.click();   /* 깨우는 누름 · 그 차례 동안 또 묻기 (APP.invite) · 또 큰 버튼 */
    return { n0: n0, st0: st0, st1: st1 };
  });
  var done20 = await pw.waitForFunction(function (n0) { return APP.state.trips.length === n0 + 1 && APP.state.trips.every(function (t) { return t.status === 'done'; }); }, w20.n0, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  await waitIdle(pw, WAIT);
  var e20 = await pw.evaluate(function () { return { n: APP.state.user.week.q[0].n | 0, disk: JSON.parse(localStorage.getItem('ppolppol_v2')).user.week.q[0].n | 0, trips: APP.state.trips.length }; });
  console.log('   깨운 누름:', JSON.stringify({ awake: aw20, slept: slept20, press: w20, end: e20 }));
  ok(aw20 && slept20 && w20.st0 === 'sleep' && w20.st1 !== 'sleep' && done20 && e20.trips === w20.n0 + 1 && e20.n === 1 && e20.disk === 1,
    '자는 문어를 깨운 «산책 갈래?»: 깨우고 차례는 그대로 (차례 ' + w20.n0 + ' → ' + e20.trips + ') · 묻기 칸은 그대로 1/2 (깨우는 동안 또 눌러도) — 깨어 있을 때 물은 것만 셌다');
  await c20.close();
  /* 21. 뺀 «사흘 들어오기» 를 그 주에 이미 한 옛 주 (검증 OW-1): 그 하나는 잃지 않는다. 다른 넷을 했으면 (5/5) 그대로 · 받기 단추 · 꼬리표 점 · 까닭 한 줄 · 받으면 조개 12 + 씨앗 2.
         같은 주: 들어온 날 MON · TUE + 오늘 WED (부팅 때 고치면 오늘 선물이 아직 오늘을 안 적었다). 주가 바뀜: 그 칸을 고치기 전에 주가 지나갔다 (지난주 11-09 · 11-11 · 11-15) → 월요일에 넣어 준다 */
  var KEPT = '목록에서 빠진 일도 이번 주엔 한 걸로 셌어.';   /* 11-13: 뺀 일이 둘 (사흘 · 선물 상자) — 어느 쪽이든 맞는 한 줄 */
  var OLD21 = Q7([{ id: 'ask', n: 2, rr: 0 }, { id: 'look', n: 1, rr: 0 }, { id: 'run', n: 1, rr: 0 }, { id: 'days', n: 0, rr: 0 }, { id: 'harvest', n: 1, rr: 0 }, { id: 'plant', n: 0, rr: 0 }, { id: 'water', n: 0, rr: 0 }]);
  var c21 = await ctxOf({ rec: REC(USER({ shells: 41, seeds: 3, days: [MON, TUE], giftDay: TUE, week: OLD21 })), day: WED }), p21 = await tab(c21);
  await ready(p21);
  await p21.waitForFunction(function () { return JSON.parse(localStorage.getItem('ppolppol_v2')).user.giftDay === window.__ppolTest.today; }, null, { timeout: WAIT, polling: 100 }).catch(function () {});   /* 오늘 선물 (부팅 2.5 s 뒤 조개 3) 이 먼저 — 받기 전후 조개를 견줄 수 있게 */
  function bag21(pg) { return pg.evaluate(function () {
    var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user, b = document.getElementById('btn-bag'), sh = document.getElementById('bag-sheet'); if (!sh.open) b.click();
    var body = document.getElementById('bag-body'), notes = [].map.call(body.querySelectorAll('.set-note'), function (x) { return x.textContent; });
    var o = { kept: u.week.kept === undefined ? null : u.week.kept, q3: u.week.q[3].id, claimed: u.week.claimed, shells: u.shells, seeds: u.seeds, dot: b.classList.contains('has-gift'), label: b.getAttribute('aria-label'),
      note: notes.filter(function (t) { return /일곱 가지/.test(t); })[0] || '', line: notes.indexOf('목록에서 빠진 일도 이번 주엔 한 걸로 셌어.') >= 0, claim: !!document.getElementById('week-claim'),
      rows: [].map.call(body.querySelectorAll('.week-list > li'), function (li) { return li.querySelector('.week-txt').textContent + '|' + li.querySelector('.week-n').textContent; }) };
    document.getElementById('bag-close').click(); return o;
  }); }
  var a21 = await bag21(p21);
  await p21.reload(); await p21.waitForSelector('#btn-go:not(.away)', { timeout: WAIT });
  var r21 = await bag21(p21);
  var g21 = await p21.evaluate(function () { var s0 = APP.state.user.shells; document.getElementById('btn-bag').click(); var c = document.getElementById('week-claim'); if (c) c.click(); document.getElementById('bag-close').click(); return { before: s0 }; });
  var e21 = await bag21(p21);
  console.log('   뺀 일을 이미 한 주:', JSON.stringify({ open: a21, reload: r21, claim: g21, after: e21 }));
  ok(a21.kept === 1 && a21.q3 !== 'days' && /\(5\/5\)/.test(a21.note) && a21.claim && a21.dot && /주간 선물이 있어/.test(a21.label) && a21.line && a21.rows.length === 7 && !/사흘/.test(a21.rows.join()) && a21.rows.filter(function (r) { return /\|했어$/.test(r); }).length === 4,
    '그 주에 사흘 들어온 옛 주: «사흘 들어오기» 칸은 «' + a21.q3 + '» 로 바뀌어도 한 일 하나로 남는다 — (5/5) · 받기 단추 · 꼬리표 점 · 까닭 한 줄 «' + KEPT + '» (다 한 줄은 넷)');
  ok(r21.kept === 1 && r21.claim && r21.dot && /\(5\/5\)/.test(r21.note) && e21.claimed === true && !e21.claim && !e21.dot && e21.shells === g21.before + 12,
    '새로고침해도 그대로 (저장된 kept ' + r21.kept + ') · 받기를 누르면 조개 ' + g21.before + ' → ' + e21.shells + ' · 받은 뒤 점 없음');
  await c21.close();
  /* 11-13 (재검증 RO-1): 같은 주에 칸을 고친 (kept 1) 채 받지 않고 다음 월요일 → 그 주 선물을 넣어 준다 (due 의 '+ kept') */
  var NEXT21 = '2026-11-23', c21c = await ctxOf({ rec: REC(USER({ shells: 41, seeds: 3, days: [MON, TUE], giftDay: TUE, week: OLD21 })), day: WED }), p21c = await tab(c21c);
  await ready(p21c);
  await p21c.waitForFunction(function () { return JSON.parse(localStorage.getItem('ppolppol_v2')).user.giftDay === window.__ppolTest.today; }, null, { timeout: WAIT, polling: 100 }).catch(function () {});
  var k21 = await p21c.evaluate(function () { var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user; return { kept: u.week.kept, claimed: u.week.claimed, shells: u.shells, seeds: u.seeds }; });
  await setDay(p21c, NEXT21); await p21c.reload(); await p21c.waitForSelector('#btn-go:not(.away)', { timeout: WAIT });
  await p21c.waitForFunction(function (d) { return JSON.parse(localStorage.getItem('ppolppol_v2')).user.giftDay === d; }, NEXT21, { timeout: WAIT, polling: 100 }).catch(function () {});   /* 그 월요일 선물 (조개 3) 까지 */
  var n21 = await p21c.evaluate(function () { var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user; return { key: u.week.key, prev: u.week.prev || null, shells: u.shells, seeds: u.seeds, giftDay: u.giftDay }; });
  console.log('   고친 주를 안 받고 월요일:', JSON.stringify({ wed: k21, mon: n21 }));
  ok(k21.kept === 1 && k21.claimed === false && n21.key === NEXT21 && n21.giftDay === NEXT21 && n21.prev && n21.prev.shells === 12 && n21.prev.seeds === 2 && n21.shells === k21.shells + 12 + 3 && n21.seeds === k21.seeds + 2 + 1,
    '«사흘 들어오기» 칸을 그 주에 고친 (kept 1) 채 안 받고 다음 월요일: 주간 선물을 넣어 준다 (조개 ' + k21.shells + ' → ' + n21.shells + ' = 주간 12 + 그날 3)');
  await c21c.close();
  var LAST21 = WEEK({ q: [{ id: 'ask', n: 2, rr: 0 }, { id: 'look', n: 1, rr: 0 }, { id: 'run', n: 1, rr: 0 }, { id: 'furn', n: 1, rr: 0 }, { id: 'days', n: 0, rr: 0 }, { id: 'harvest', n: 0, rr: 1 }, { id: 'diary', n: 0, rr: 3 }] });
  var c21b = await ctxOf({ rec: REC(USER({ week: LAST21 })), day: MON }), p21b = await tab(c21b);
  await ready(p21b);
  var m21 = await p21b.evaluate(function () { var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user; return { key: u.week.key, prev: u.week.prev || null, shells: u.shells, seeds: u.seeds, giftDay: u.giftDay }; });
  console.log('   뺀 일을 이미 한 지난주 → 월요일:', JSON.stringify(m21));
  ok(m21.key === MON && m21.prev && m21.prev.shells === 12 && m21.prev.seeds === 2 && m21.shells === 32 + (m21.giftDay === MON ? 3 : 0), '«사흘 들어오기» 를 한 채 안 받은 지난주 (다른 넷도 함): 월요일에 주간 선물을 넣어 준다 (조개 20 → ' + m21.shells + ')');
  await c21b.close();
  /* 11-13 (재검증 RO-2): 같은 지난주인데 들어온 날이 둘뿐 (다른 넷은 함 · 칸은 안 고침) → 월요일에 주간 선물 없음 (오늘은 지난주가 아니다 — oldDone 의 'd <= ek') */
  var c21d = await ctxOf({ rec: REC(USER({ days: [WK1, '2026-11-11'], giftDay: '2026-11-11', week: LAST21 })), day: MON }), p21d = await tab(c21d);
  await ready(p21d);
  await p21d.waitForFunction(function (d) { return JSON.parse(localStorage.getItem('ppolppol_v2')).user.giftDay === d; }, MON, { timeout: WAIT, polling: 100 }).catch(function () {});
  var d21 = await p21d.evaluate(function () { var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user; return { key: u.week.key, prev: u.week.prev || null, shells: u.shells, seeds: u.seeds, giftDay: u.giftDay }; });
  console.log('   들어온 날 둘인 지난주 → 월요일:', JSON.stringify(d21));
  ok(d21.key === MON && d21.giftDay === MON && d21.prev === null && d21.shells === 20 + 3 && d21.seeds === 1 + 1, '지난주 들어온 날이 둘뿐이면 (다른 넷은 함) 월요일에 주간 선물은 없고 그날 선물만 (조개 20 → ' + d21.shells + ')');
  await c21d.close();

  /* 22. 차례 뒤 깨어 있는 틈의 문어 (검증 OW-2): 낮잠 전이라 깨어 있다 — «산책 갈래?» 는 '묻기' 로 센다 (20 은 틈 0 이라 이 길을 안 본다). 틈은 10분 (끝나기 전에 누른다) */
  var c22 = await ctxOf({ rec: REC(USER({ days: [MON], giftDay: MON, week: Q7(['ask', 'look', 'run', 'plant', 'harvest', 'water', 'kitchen']) })), day: MON, awake: 600000 }), pv = await tab(c22);
  await ready(pv);
  await pv.evaluate(function () { window.__ppolTest.forceKind = 'home'; document.getElementById('btn-go').click(); });
  var n22a = await pv.waitForFunction(function () { return (APP.state.user.week.q[0].n | 0) === 1; }, null, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  await waitIdle(pv, WAIT);
  var up22 = await pv.waitForFunction(function () { return APP.restPhase() === 'awake' && APP.oct.state !== 'sleep' && APP.state.octopus.state === 'sleep'; }, null, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  var w22 = await pv.evaluate(function () { var ph = APP.restPhase(), st = APP.oct.state, n0 = APP.state.trips.length; document.getElementById('btn-go').click(); return { phase: ph, oct: st, n0: n0 }; });
  var n22b = await pv.waitForFunction(function () { return (APP.state.user.week.q[0].n | 0) === 2; }, null, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  await waitIdle(pv, WAIT);
  var e22 = await pv.evaluate(function () { return { n: APP.state.user.week.q[0].n | 0, disk: JSON.parse(localStorage.getItem('ppolppol_v2')).user.week.q[0].n | 0, trips: APP.state.trips.length }; });
  console.log('   깨어 있는 틈의 누름:', JSON.stringify({ first: n22a, awake: up22, press: w22, end: e22 }));
  ok(n22a && up22 && w22.phase === 'awake' && w22.oct !== 'sleep' && n22b && e22.n === 2 && e22.disk === 2 && e22.trips === w22.n0 + 1,
    '차례 뒤 깨어 있는 틈 (낮잠 전, 문어 ' + w22.oct + ') 에 누른 «산책 갈래?» 는 묻기로 센다: 1/2 → ' + e22.n + '/2 (저장 ' + e22.disk + ')');
  await c22.close();
  await qGone();
  reportErrors(bag, 'Q-2');
  /* 23. 11-13 (재검증 C1 · S1 · V1 · S2 · C5 · V3/P6 · S4 · P4): 뺀 일 둘 ('이번 주에 사흘 들어오기' · '선물 상자에서 하나 내밀기' — production 이 나눠 준 일) 은 그 주에 이미 했으면 한 일로 남고,
         한 주에 한 번씩만 센다 (옛 빌드 탭이 같은 일을 다시 나눠 줘도) · 몇 주 만에 넣어 준 선물은 '지난주' 라고 하지 않는다 · 320x568 에서 받기 단추가 보이게 열린다 ·
         전체 초기화는 앞 문어의 깨어 있는 틈도 지운다 · 열어 둔 채 자정을 넘기면 '오늘의 산책' 도 그날 선물과 같은 때 새 날로 */
  async function qGone() {
    var KEPT23 = '목록에서 빠진 일도 이번 주엔 한 걸로 셌어.', PAST23 = '전에 안 받은 주간 선물은 살림에 넣어 뒀어';
    function w23(pg) { return pg.evaluate(function () {
      var b = document.getElementById('btn-bag'), sh = document.getElementById('bag-sheet'); if (!sh.open) b.click();
      var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user, w = u.week, body = document.getElementById('bag-body'), kl = document.getElementById('week-kept'), pv = document.getElementById('week-prev');
      var o = { key: w.key, kept: w.kept === undefined ? null : w.kept, ids: Array.isArray(w.keptIds) ? w.keptIds.join() : null, q: w.q.map(function (x) { return x.id + ':' + x.n; }).join(), claimed: w.claimed, prev: w.prev || null, shells: u.shells, seeds: u.seeds, giftDay: u.giftDay,
        note: [].map.call(body.querySelectorAll('.set-note'), function (x) { return x.textContent; }).filter(function (t) { return /일곱 가지/.test(t); })[0] || '', claim: !!document.getElementById('week-claim'), dot: b.classList.contains('has-gift'),
        line: kl ? kl.textContent : null, prevLine: pv ? pv.textContent : null, done: body.querySelectorAll('.week-list > li.done').length, mem: APP.state.user.shells };
      document.getElementById('bag-close').click(); return o;
    }); }
    function giftOn(pg, d) { return pg.waitForFunction(function (d) { return JSON.parse(localStorage.getItem('ppolppol_v2')).user.giftDay === d; }, d, { timeout: WAIT, polling: 100 }).catch(function () {}); }
    /* 23-1. production 의 한 주: '선물 상자에서 하나 내밀기' 를 하고 다른 넷도 함 (안 받음) → 같은 주엔 (5/5) · 받기 단추 · 꼬리표 점 · 까닭 한 줄, 새로고침해도 · 다음 월요일엔 조개 12 · 씨앗 2 를 한 번 */
    var G23 = WEEK({ q: [{ id: 'ask', n: 2, rr: 0 }, { id: 'look', n: 1, rr: 0 }, { id: 'run', n: 1, rr: 0 }, { id: 'gift', n: 1, rr: 0 }, { id: 'loft', n: 1, rr: 0 }, { id: 'harvest', n: 0, rr: 1 }, { id: 'diary', n: 0, rr: 3 }] });
    var c1 = await ctxOf({ rec: REC(USER({ week: G23 })), day: SUN }), p1 = await tab(c1);
    await ready(p1);
    var a1 = await w23(p1);
    await p1.reload(); await p1.waitForSelector('#btn-go:not(.away)', { timeout: WAIT });
    var b1 = await w23(p1);
    console.log('   선물 상자 일을 한 주 (같은 주):', JSON.stringify({ open: a1, reload: b1 }));
    ok(a1.key === WK1 && a1.ids === 'gift' && a1.kept === 1 && !/gift/.test(a1.q) && /\(5\/5\)/.test(a1.note) && a1.claim && a1.dot && a1.line === KEPT23 && a1.done === 4 && a1.shells === 20 && b1.ids === 'gift' && b1.kept === 1 && b1.claim && b1.dot && /\(5\/5\)/.test(b1.note),
      '뺀 «선물 상자에서 하나 내밀기» 를 한 production 의 주: 그 칸은 다른 일로 바뀌어도 한 일 하나 — (5/5) · 받기 단추 · 꼬리표 점 · «' + a1.line + '» (다 한 줄은 ' + a1.done + ') · 새로고침해도 그대로');
    await setDay(p1, MON);
    await p1.evaluate(function () { document.dispatchEvent(new Event('visibilitychange')); });
    await giftOn(p1, MON);
    var told1 = await toldWait(p1), m1 = await w23(p1);
    await p1.reload(); await p1.waitForSelector('#btn-go:not(.away)', { timeout: WAIT });
    var n1 = await w23(p1), t1 = await p1.evaluate(function () { return window.__toasts.map(function (x) { return x.t; }); });
    console.log('   선물 상자 일을 한 주 → 월요일:', JSON.stringify({ mon: m1, reload: n1, toasts: t1 }));
    ok(m1.key === MON && m1.prev && m1.prev.shells === 12 && m1.prev.seeds === 2 && m1.prev.from === WK1 && m1.giftDay === MON && m1.shells === 35 && m1.seeds === 4 && told1 && m1.prevLine === LINE && n1.shells === 35 && n1.seeds === 4 && !t1.some(function (t) { return /선물은 살림에/.test(t); }),
      '그 주를 안 받고 월요일: 주간 선물이 한 번 들어간다 (조개 20 → ' + m1.shells + ' = 12 + 그날 3 · 씨앗 1 → ' + m1.seeds + ') · 알림 «' + TOLD + '» · 새로고침해도 ' + n1.shells);
    await c1.close();
    /* 23-1b. 11-13 (재검 T1): 안 한 '선물 상자' 칸 (n 0 — production 이 나눠 준 이름 대부분) 은 세지 않는다 → 다른 넷만 한 주는 (4/5) · 받기 단추 · 점 · 까닭 줄 없음 · 월요일에 주간 선물 없음 */
    var c1b = await ctxOf({ rec: REC(USER({ week: WEEK({ q: G23.q.map(function (x) { return x.id === 'gift' ? { id: 'gift', n: 0, rr: 0 } : x; }) }) })), day: SUN }), p1b = await tab(c1b);
    await ready(p1b);
    var a1b = await w23(p1b);
    await setDay(p1b, MON);
    await p1b.evaluate(function () { document.dispatchEvent(new Event('visibilitychange')); });
    await giftOn(p1b, MON);
    var m1b = await w23(p1b);
    console.log('   안 한 선물 상자 칸 + 넷:', JSON.stringify({ sun: a1b, mon: m1b }));
    ok(a1b.key === WK1 && a1b.ids === null && a1b.kept === null && !/gift/.test(a1b.q) && /\(4\/5\)/.test(a1b.note) && !a1b.claim && !a1b.dot && a1b.line === null && a1b.done === 4 &&
      m1b.key === MON && m1b.prev === null && m1b.giftDay === MON && m1b.shells === 23 && m1b.seeds === 2,
      '안 한 «선물 상자» 칸 (n 0) 은 세지 않는다: ' + (a1b.note.match(/\(\d\/5\)/) || [''])[0] + ' · 받기 단추 ' + a1b.claim + ' · 점 ' + a1b.dot + ' · 월요일엔 그날 선물만 (조개 20 → ' + m1b.shells + ')');
    await c1b.close();
    /* 23-1c. (재검 T3): 칸이 다 멀쩡한 주 (고칠 것 없음) 에 keptIds 가 겹치고 숫자 kept 가 다르면 — 이름으로 한 번씩만: 정말 한 셋 + 뺀 일 하나 = (4/5) · 받기 단추 없음 */
    var c1c = await ctxOf({ rec: REC(USER({ week: WEEK({ q: G23.q.map(function (x) { return x.id === 'gift' ? { id: 'furn', n: 0, rr: 0 } : x.id === 'loft' ? { id: 'loft', n: 0, rr: 0 } : x; }), keptIds: ['days', 'days'], kept: 3 }) })), day: SUN }), p1c = await tab(c1c);
    await ready(p1c);
    var a1c = await w23(p1c);
    console.log('   겹친 keptIds:', JSON.stringify(a1c));
    ok(a1c.done === 3 && /\(4\/5\)/.test(a1c.note) && !a1c.claim && !a1c.dot && a1c.line === KEPT23,
      'keptIds 가 겹치고 (days · days) 숫자 kept 가 3 이어도 뺀 일 하나: 다 한 줄 ' + a1c.done + ' + 1 = ' + (a1c.note.match(/\(\d\/5\)/) || [''])[0] + ' · 받기 단추 ' + a1c.claim);
    await c1c.close();

    /* 23-2. 옛 빌드 탭이 고친 주를 받아 같은 일을 다시 나눠 준다 (재검증 S2): 시험 빌드가 남긴 kept 2 (이름 없음) + '사흘 들어오기' 칸 → 하나. 다른 탭의 쓰기로 그 칸이 또 와도 하나 ·
           '선물 상자' 를 그 탭에서 하면 둘 · 그 칸이 또 와도 둘 (한 주에 뺀 일마다 한 번) */
    var S23 = Q7([{ id: 'ask', n: 2, rr: 0 }, { id: 'look', n: 1, rr: 0 }, { id: 'loft', n: 1, rr: 0 }, { id: 'days', n: 0, rr: 1 }, { id: 'furn', n: 0, rr: 0 }, { id: 'run', n: 0, rr: 0 }, { id: 'kitchen', n: 0, rr: 0 }], { kept: 2 });
    var c2 = await ctxOf({ rec: REC(USER({ shells: 41, seeds: 3, days: [MON, TUE], giftDay: TUE, week: S23 })), day: WED }), p2 = await tab(c2);
    await ready(p2); await giftOn(p2, WED);
    var a2 = await w23(p2);
    var pw = await c2.newPage(); await routeRepo(pw, O); await pw.goto(O + '/__old-tab');   /* 옛 빌드 탭의 쓰기 흉내 (게임을 띄우지 않는 같은 출처 쪽) */
    async function oldTab(mark, slot, x) {
      await pw.evaluate(function (a) { var st = JSON.parse(localStorage.getItem('ppolppol_v2')); st.user.week.q[a.slot] = a.x; st.user.shells = a.mark; st.settings.lastSeen = Date.now() + 1; localStorage.setItem('ppolppol_v2', JSON.stringify(st)); }, { mark: mark, slot: slot, x: x });
      await p2.waitForFunction(function (m) { return APP.state.user.shells === m && APP.state.user.week.q.every(function (y) { return y.id !== 'days' && y.id !== 'gift'; }); }, mark, { timeout: WAIT, polling: 100 }).catch(function () {});
      return w23(p2);
    }
    var b2 = await oldTab(51, 3, { id: 'days', n: 0, rr: 1 }), c2a = await oldTab(52, 4, { id: 'gift', n: 1, rr: 1 }), d2 = await oldTab(53, 4, { id: 'gift', n: 1, rr: 1 }), e2 = await oldTab(54, 3, { id: 'days', n: 0, rr: 2 });
    await p2.reload(); await p2.waitForSelector('#btn-go:not(.away)', { timeout: WAIT });
    var f2 = await w23(p2);
    console.log('   옛 탭이 다시 나눠 줌:', JSON.stringify({ open: a2, days: b2, gift: c2a, giftAgain: d2, daysAgain: e2, reload: f2 }));
    ok(a2.ids === 'days' && a2.kept === 1 && /\(4\/5\)/.test(a2.note) && !a2.claim && !a2.dot && a2.line === KEPT23 && b2.mem === 51 && b2.ids === 'days' && b2.kept === 1 && /\(4\/5\)/.test(b2.note) && !b2.claim,
      '시험 빌드의 kept 2 (이름 없음) 는 «사흘 들어오기» 하나로 · 옛 탭이 그 일을 다시 나눠 줘도 하나 — (4/5) · 받기 단추 없음 (다 한 줄 ' + b2.done + ' + 뺀 일 ' + b2.kept + ')');
    ok(c2a.mem === 52 && c2a.ids === 'days,gift' && c2a.kept === 2 && /\(5\/5\)/.test(c2a.note) && c2a.claim && d2.mem === 53 && d2.ids === 'days,gift' && d2.kept === 2 && e2.mem === 54 && e2.ids === 'days,gift' && /\(5\/5\)/.test(e2.note) && f2.ids === 'days,gift' && f2.kept === 2,
      '옛 탭에서 «선물 상자» 를 하면 둘 (5/5) · 같은 일이 든 칸이 또 와도 그대로 둘 (' + [c2a.kept, d2.kept, e2.kept, f2.kept].join(' · ') + ')');
    await c2.close();
    /* 주가 바뀜: 고친 주 (keptIds days) 에 옛 탭이 '사흘 들어오기' 칸을 다시 넣은 채 지나감 · 정말 한 일은 셋 + 뺀 일 하나 = 넷 → 월요일에 주간 선물 없음 */
    var L23 = WEEK({ q: [{ id: 'ask', n: 2, rr: 0 }, { id: 'look', n: 1, rr: 0 }, { id: 'run', n: 1, rr: 0 }, { id: 'days', n: 0, rr: 1 }, { id: 'harvest', n: 0, rr: 0 }, { id: 'plant', n: 0, rr: 0 }, { id: 'water', n: 0, rr: 0 }], keptIds: ['days'], kept: 1 });
    var c3 = await ctxOf({ rec: REC(USER({ week: L23 })), day: MON }), p3 = await tab(c3);
    await ready(p3); await giftOn(p3, MON);
    var a3 = await w23(p3);
    console.log('   뺀 일 하나 + 셋 → 월요일:', JSON.stringify(a3));
    ok(a3.key === MON && a3.prev === null && a3.shells === 23 && a3.seeds === 2, '지난주 정말 한 일 셋 + 뺀 일 «사흘 들어오기» 하나 (칸이 다시 와 있어도 한 번): 월요일에 주간 선물 없음 · 그날 선물만 (조개 20 → ' + a3.shells + ')');
    await c3.close();

    /* 23-3. 몇 주 만에 연다 (재검증 C5): 세 주 전에 다섯 가지를 하고 안 받은 주 → 넣어 주되 '지난주' 라고 하지 않는다 (알림 · 살림 한 줄) */
    var OLD3 = keyAddQ(MON, -21), c4 = await ctxOf({ rec: REC(USER({ days: [OLD3], giftDay: OLD3, week: WEEK({ key: OLD3 }) })), day: MON }), p4 = await tab(c4);
    await ready(p4);
    var told4 = await p4.waitForFunction(function () { return window.__toasts.some(function (x) { return /선물은 살림에 넣어/.test(x.t); }); }, null, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
    var a4 = await w23(p4), t4 = await p4.evaluate(function () { return window.__toasts.map(function (x) { return x.t; }).filter(function (t) { return /선물은 살림에/.test(t); }); });
    console.log('   세 주 만에:', JSON.stringify({ week: a4, toasts: t4 }));
    ok(told4 && t4.length === 1 && t4[0] === PAST23 + '. 조개 12 · 씨앗 2' && a4.prevLine === PAST23 + ' (조개 12 · 씨앗 2).' && a4.prev && a4.prev.from === OLD3 && a4.prev.shells === 12,
      '세 주 전 (' + OLD3 + ') 의 안 받은 선물: 넣어 주고 «' + t4[0] + '» · 살림 «' + a4.prevLine + '» (지난주라고 하지 않는다)');
    await c4.close();

    /* 23-4. 320x568 · 픽셀 글꼴 (재검증 V3 · P6): 받을 선물이 있으면 살림을 열자마자 받기 단추가 다 보인다 */
    var c5 = await browser.newContext({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 1, locale: 'ko-KR', colorScheme: 'light', hasTouch: true, isMobile: true });
    await c5.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
    await c5.addInitScript({ content: "if (!localStorage.getItem('__q_seed')) { localStorage.setItem('__q_seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(REC(USER({ days: [MON], giftDay: MON, week: FIVE })))) + '); } ' + "window.__ppolTest = { today: '" + MON + "' };" + REC_UI });
    var p5 = await tab(c5); await ready(p5);
    await p5.evaluate(function () { document.getElementById('btn-bag').click(); });
    await p5.waitForFunction(function () { return document.getElementById('bag-sheet').getAnimations({ subtree: true }).every(function (a) { return a.playState !== 'running'; }); }, null, { timeout: WAIT, polling: 100 }).catch(function () {});
    var v5 = await p5.evaluate(function () { var c = document.getElementById('week-claim').getBoundingClientRect(), sh = document.getElementById('bag-sheet'); return { font: document.documentElement.dataset.font, top: Math.round(c.top), bottom: Math.round(c.bottom), vh: innerHeight, scrolled: sh.scrollTop, page: scrollY }; });
    console.log('   320x568 살림:', JSON.stringify(v5));
    ok(v5.font === 'pixel' && v5.top >= 0 && v5.bottom <= v5.vh && v5.page === 0, '320x568 픽셀 글꼴: 받을 선물이 있으면 살림을 열자마자 받기 단추가 다 보인다 (위 ' + v5.top + ' · 아래 ' + v5.bottom + ' / ' + v5.vh + ' · 시트만 ' + v5.scrolled + 'px 굴림 · 뒤 화면 ' + v5.page + ')');
    await c5.close();

    /* 23-5. 깨어 있는 틈 (차례 뒤) 에 전체 초기화 (재검증 S4): 앞 문어의 틈이 메모리에 남지 않는다 */
    var now6 = Date.now(), T6 = { id: 'tq-rest', date: MON, seq: 1, status: 'done', kind: 'out', startedAt: now6 - 60000, endedAt: now6, events: [], receipt: null };
    var R6 = REC(USER({ days: [MON], giftDay: MON, week: Q7(['ask', 'look', 'run', 'plant', 'harvest', 'water', 'kitchen']) })); R6.trips = [T6]; R6.octopus.state = 'sleep';
    var c6 = await ctxOf({ rec: R6, day: MON, awake: 600000 }), p6 = await tab(c6);
    await ready(p6);
    var on6 = await p6.waitForFunction(function () { return !!APP.rest && APP.restPhase() === 'awake'; }, null, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
    await p6.evaluate(function () { APP.openSettings(); });
    await resetTwice(p6);
    await p6.waitForSelector('#name-dialog[open]', { timeout: WAIT });
    var r6 = await p6.evaluate(function () { return { rest: APP.rest, name: APP.state.octopus.name || null, kept: sessionStorage.getItem('ppolppol_rest') }; });
    console.log('   틈에 초기화:', JSON.stringify({ armed: on6, after: r6 }));
    ok(on6 && r6.rest === null && r6.name === null && r6.kept === null, '깨어 있는 틈에 전체 초기화: 앞 문어의 틈이 메모리에도 남지 않는다 (' + JSON.stringify(r6.rest) + ')');
    await c6.close();

    /* 23-6. 열어 둔 채 자정 (재검증 P4): 방금 끝난 산책이 있어도 그날 선물이 들어오는 그때 '오늘의 산책' 도 새 날 (어제 칸이 남지 않는다) */
    var c7 = await ctxOf({ rec: REC(USER({ days: [MON], giftDay: MON, week: Q7(['ask', 'look', 'run', 'plant', 'harvest', 'water', 'kitchen']) })), day: MON }), p7 = await tab(c7);
    await ready(p7);
    var a7 = await p7.evaluate(function (d) { APP.state.trips.push({ id: 'tq-late', date: d, seq: 1, status: 'done', kind: 'out', startedAt: Date.now() - 60000, endedAt: Date.now(), events: [], receipt: null }); return document.querySelector('#log .lday').dataset.day; }, MON);
    await setDay(p7, TUE);
    await p7.evaluate(function () { document.dispatchEvent(new Event('visibilitychange')); });
    await giftOn(p7, TUE);
    var b7 = await p7.evaluate(function () { return { day: document.querySelector('#log .lday').dataset.day, gift: APP.state.user.giftDay }; });
    console.log('   열어 둔 채 자정:', JSON.stringify({ before: a7, after: b7 }));
    ok(a7 === MON && b7.gift === TUE && b7.day === TUE, '방금 산책이 끝난 채 자정을 넘긴 탭: 그날 선물이 들어올 때 «오늘의 산책» 도 새 날 (' + a7 + ' → ' + b7.day + ')');
    await c7.close();
  }
}

/* Z. 위층 문어 (11-12 검증 고침): 걷던 문어가 계단을 따라 오르면 도착으로 끝남 (idle · 폴짝 0) · 위층에선 돌아다니지 않음 · 내려오면 다시 돌아다님 ·
   거울로 걷는 길 · 대야 · 거울 자리에서 내 캐릭터가 비켜섬 ('바꾸기' · '그대로') · 거울 구석에서 스틱으로 나옴 · 문어 상태마다 거울은 시트 아니면 사실 한 줄 ·
   방석이 문어 자리에 안 깔림 · 가구 배치는 다락을 떠나면 끝남 · 장면 설명(위층 · 아래층 · 다락에 돌아온 자리) · 밀어 둔 화면의 시트 올림.
   시간은 페이지 시계(clock)와 장면 debugStep 을 0.1 s 씩 같이 민다 — 기계 속도와 상관없이 같은 순간을 본다 (화면 사진 대신 상태 · 좌표로 잰다: 시트가 열린 사진은 이 브라우저 깃발에서 검게 찍힌다) */
async function scenarioLoft(browser) {
  console.log('\n== Z. 위층 문어: 계단 · 돌아다니기 · 거울 길 · 비켜서기 · 거울 구석 · 거울 한 줄 · 방석 · 가구 배치 · 장면 설명 · 시트 올림');
  var O = 'http://ppolppol.example', bag = []; bag.ignored = [];
  var RED = '#e8463c', BLUE = '#4a86d8', BORN = 1762600000000;
  function REC(lv) {
    return { v: 2, octopus: { name: '뚜루', born: BORN, trips: 0, invites: lv, days: ['2026-11-06', '2026-11-07', '2026-11-08'].slice(0, lv), affinity: {}, visits: {}, state: 'idle', color: RED,
      colors: [{ at: BORN, date: '2026-11-06', color: RED, how: 'first', by: 'player' }] }, room: { lantern: lv, souvenirs: [], posterOrder: [] }, trips: [], notes: {}, curiosityNotes: [], salon: { asks: [] },
      settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: RED, flipped: false, pixelFont: true, albumSeen: 0 } };
  }
  /* 새 탭: 손가락 기기 · 페이지 시계 고정 · 소리 훅(AUDIO.on 부름을 센다) → 장면 루프를 멈추고 시계를 세운 뒤 tick 으로만 민다 */
  async function open(o) {
    o = o || {};
    var ctx = o.ctx;   /* o.ctx = 같은 문맥의 둘째 탭 (기록 · 시계 · 깨어 있는 틈 훅은 문맥 것 그대로) */
    if (!ctx) {
      ctx = await browser.newContext({ viewport: { width: o.w || 360, height: o.h || 740 }, deviceScaleFactor: o.dpr || 1, locale: 'ko-KR', colorScheme: o.dark ? 'dark' : 'light', hasTouch: true, isMobile: true });   /* 11-15 (UI 점검): o.dpr · o.dark = 폰 배율 · 어두운 테마 */
      await ctx.clock.install({ time: new Date('2026-11-09T11:00:00') });
      await ctx.addInitScript({ content: 'window.__ppolAwakeMs = ' + (o.awake | 0) + '; window.__snd = []; (function hook() { if (window.AUDIO && AUDIO.on && !AUDIO.__z) { var f = AUDIO.on; AUDIO.on = function (k) { window.__snd.push(k); return f.apply(this, arguments); }; AUDIO.__z = 1; } else setTimeout(hook, 50); })();' });   /* awake: 차례 뒤 깨어 있는 틈 (ms, 기본 0 = 바로 눕는다) */
    }
    var page = await ctx.newPage(); watchErrors(page, bag);
    if (useStubs) { await page.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') }); if (haveReal) await page.route(/\/js\/(world|brain)\.js$/, function (route) { return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed by tools/smoke.js */' }); }); }
    await page.addInitScript({ content: "if (!localStorage.getItem('__z_seed')) { localStorage.setItem('__z_seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(o.rec || REC(2))) + '); } window.__ppolTest = Object.assign({ today: "2026-11-09" }, ' + JSON.stringify(o.test || {}) + ');' });   /* test: 두뇌 훅 (forceKind) */
    await routeWiki(page, 'ok'); await routeRepo(page, O);
    await page.goto(O + '/index.html?' + (o.q || 'dev=0'));
    await settle(page);
    return { ctx: ctx, page: page };
  }
  /* 쪽이 열린 뒤 (처음 · 새로고침): 장면 루프를 멈추고 시계를 세운다 · 스틱 도우미 */
  async function settle(page) {
    await page.waitForFunction(function () { return window.APP && APP.scene && APP.sceneMode === '3d'; }, null, { timeout: 60000 });
    await page.waitForSelector('#btn-go:not(.away)', { timeout: 60000 });
    await page.evaluate(function () { APP.scene.pause(); });
    var now = await page.evaluate(function () { return Date.now(); });
    for (var k = 0; k < 5; k++) { try { await page.clock.pauseAt(now + 500 + k * 2000); break; } catch (e) { now = await page.evaluate(function () { return Date.now(); }); } }
    await tick(page, 0.5);
    await page.evaluate(function () {   /* 스틱: 월드 수평 방향 (wx, wz) 으로 민다 (화면 축으로 바꿔서) */
      var sc = APP.scene, o = sc.screenOf(0, 0, 0), ex = sc.screenOf(1, 0, 0), ez = sc.screenOf(0, 0, 1), b = ex.y - o.y, d = ez.y - o.y, a = ex.x - o.x, c = ez.x - o.x;
      var rh = [d, -b], n = Math.hypot(rh[0], rh[1]); rh = [rh[0] / n, rh[1] / n]; if (a * rh[0] + c * rh[1] < 0) rh = [-rh[0], -rh[1]];
      var fh = [rh[1], -rh[0]];
      window.__push = function (wx, wz) { var l = Math.hypot(wx, wz) || 1; wx /= l; wz /= l; sc.setPlayerInput({ x: wx * rh[0] + wz * rh[1], y: wx * fh[0] + wz * fh[1] }); };
    });
  }
  /* 시간 밀기: 페이지 타이머 dt + 장면 한 프레임 dt (기본 0.1 s · 가만히 지켜보는 긴 틈은 0.5 s). cond(페이지 안 함수)가 참이면 멈춤. each(t) = 매 n 칸.
     window.__zEach (페이지 안) = 프레임 바로 뒤 같은 evaluate 에서 — 그 사이엔 페이지 타이머(돌아다니기 20–40 s)가 끼지 못한다 (11-12: 돌아다니기 타이머와 겨루던 읽기를 여기로) */
  async function tick(pg, secs, cond, each, every, dt) {
    dt = dt || 0.1;
    var n = Math.ceil(secs / dt - 1e-9), src = cond ? cond.toString() : null;
    for (var i = 1; i <= n; i++) {
      await pg.clock.runFor(Math.round(dt * 1000));
      var r = await pg.evaluate(function (o) { APP.scene.debugStep(o.dt); if (window.__zEach) window.__zEach(); return o.src ? !!(new Function('return (' + o.src + ')();'))() : false; }, { src: src, dt: dt });
      if (each && (i % (every || 1) === 0 || r)) await each(+(i * dt).toFixed(2));
      if (r) return { done: true, t: +(i * dt).toFixed(2) };
    }
    return { done: false, t: secs };
  }
  async function tap(pg, id) { var r = await pg.evaluate(function (id) { var e = document.getElementById(id); if (!e || e.hidden) return null; var q = e.getBoundingClientRect(), c = { x: q.left + q.width / 2, y: q.top + q.height / 2 };
    if (id !== 'btn-stair') return c;
    if (e.dataset.spot === 'key') { e.click(); return { key: true }; }   /* 11-21: 계단이 화면 밖 (360 폭 기본 구도) 이면 단추는 안 보이는 키보드 칸 — 키보드가 하듯 단추를 누른다 (손가락 길은 tools/test-light.js L5 가 본다) */   /* 11-15: 계단 단추 칸은 바로 왼쪽 뒷벽 문간 (마당 문) 위까지 덮는다 — 보이는 계단을 톡 한다 (칸 안에서 장면이 '계단' 이라고 하는 점, 가운데에서 가까운 것) */
    var best = null, bd = 1e9; for (var y = q.top + 2; y < q.bottom; y += 4) for (var x = q.left + 2; x < q.right; x += 4) { var k = APP.scene.pickAt(x, y), d = Math.hypot(x - c.x, y - c.y); if (k && k.id === 'atticStair' && d < bd) { bd = d; best = { x: x, y: y }; } }
    return best || c; }, id); if (r && !r.key) await pg.touchscreen.tap(r.x, r.y); return !!r; }
  async function stair(pg, up) { await tap(pg, up ? 'btn-stair' : 'btn-loft-stair'); var r = await tick(pg, 16, up ? function () { var m = APP.scene.motion(); return APP.room === 'loft' && m.dq === '' && !m.trans; } : function () { var m = APP.scene.motion(); return !APP.room && m.dq === '' && !m.trans; }); await tick(pg, 0.5); return r.done; }
  async function tapMirror(pg) { var sp = await pg.evaluate(function () { var b = document.getElementById('btn-salon'); if (b.hidden) return null; var r = APP.scene.spotRect('salon'); return r && r.client ? { x: r.client.x + r.client.w / 2, y: r.client.y + r.client.h / 2 } : null; }); if (sp) { await pg.touchscreen.tap(sp.x, sp.y); await tick(pg, 0.6); } return !!sp; }
  function S(pg) { return pg.evaluate(function () { var m = APP.scene.motion(), t = document.getElementById('toast'), bb = document.getElementById('oct-bubble'), b = document.getElementById('btn-salon');
    return { room: APP.room, up: APP.scene.octUp(), st: APP.oct.state, an: APP.oct.anchor, at: m.gait.at, mv: m.gait.moving, hop: m.hop, pl: m.player.at, cer: APP.ceremony, btn: b.hidden ? 'hidden' : 'shown', sheet: document.getElementById('salon-sheet').open,
      toast: t.classList.contains('show') ? t.textContent : '', bubble: bb && !bb.hidden ? bb.textContent : '', rows: document.querySelectorAll('#log .lrow[data-salon]').length, asks: APP.state.salon.asks.length,
      desc: document.getElementById('scene-desc').textContent, snd: window.__snd.filter(function (k) { return k === 'salon'; }).length, stairVis: getComputedStyle(document.getElementById('btn-stair')).visibility }; }); }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[2] - b[2]); }
  function outOfCorner(at) { return !(at[0] < -0.6 && at[2] < -0.75); }   /* 거울 구석 = 재봉 의자(x −0.61 까지) 왼쪽 · 거울 쪽 바닥 (마네킹 · 거울 · 대야 자리 사이) */
  var A, pg, s, ZP = String(process.env.SMOKE_Z || '1,2,3,4,5,6').split(',');   /* SMOKE_Z=2 → 그 묶음만 (고침을 하나씩 되돌려 볼 때) */

  /* 1. 걷던 문어가 계단을 따라 오른다 (걸음 중간 · 도착 폴짝 중) → 위층에서 idle · 폴짝 0. 위층 65 s (돌아다니기 타이머 20–40 s 가 두 번쯤): 그 자리 그대로.
        시트를 연 채 45 s 도 그대로 (예전엔 시트 밑으로 걸어 들어갔다). 내려오면 다시 돌아다닌다 */
  if (ZP.indexOf('1') >= 0) for (var D of [0.6, 0.15]) {
    A = await open({ w: 320, h: 568 }); pg = A.page;
    await pg.evaluate(function () { var a = APP.scene.doorAnchors.atticStair; APP.scene.debugPlayerAt(a[0], a[2]); });   /* 계단 발치 (11-18: 왼벽 앞쪽 구석 — 이 화면에선 왼쪽 밖이라 단추는 가장자리의 계단 그림 단추): 누르면 바로 오른다 */
    var w0 = await tick(pg, 60, function () { return APP.oct.state === 'walk'; });   /* 앱이 스스로 돌아다니기 시작 (걸음 첫 프레임까지 0.1 s 씩) */
    var tg = await pg.evaluate(function () { return APP.scene.anchors[APP.oct.anchor]; });
    await tick(pg, 10, new Function('var a = APP.scene.motion().gait.at, t = ' + JSON.stringify(tg) + '; return Math.hypot(a[0] - t[0], a[2] - t[2]) < ' + D + ';'));
    var pre = await S(pg); var upOk = await stair(pg, true); s = await S(pg);
    ok(w0.done && pre.mv && upOk && s.up && s.st === 'idle' && s.hop === 0, '걷던 문어(목표까지 ' + dist(pre.at, tg).toFixed(2) + ' m)가 계단을 따라 오르면 걸음은 도착으로 끝난다: 위층 · idle · 폴짝 0 ' + JSON.stringify({ up: s.up, st: s.st, hop: s.hop }));
    if (D !== 0.6) {   /* 다락에서 도착 폴짝 도중에 자리를 옮겨도(앱의 octPlace → jumpTo) 몸이 뜬 채 남지 않는다 */
      await stair(pg, false);
      await pg.evaluate(function () { clearTimeout(APP.oct.wanderTimer); APP.walkTo('window').then(function () { APP.octState('idle'); }); });   /* 돌아다니기는 끈다 (그 걸음의 흔들림이 폴짝 읽기에 끼지 않게) */
      var hp = await tick(pg, 6, function () { return APP.scene.motion().hop > 0.02 && !APP.scene.motion().gait.moving; });
      await pg.evaluate(function () { APP.scene.jumpTo('center'); APP.oct.anchor = 'center'; APP.octState('idle'); }); await tick(pg, 0.3); s = await S(pg);
      ok(hp.done && s.hop === 0, '도착 폴짝 도중에 자리를 옮겨도 몸이 뜬 채 남지 않는다 (폴짝 ' + s.hop + ')');
      reportErrors(bag, 'Z-1b'); await A.ctx.close(); continue;
    }
    ok(/^위층 다락 옷방, /.test(s.desc) && /문어는 위층에서 쉬고 있어\./.test(s.desc), '장면 설명: 위층 · 문어도 위층 (' + s.desc + ')');
    var at0 = s.at, an0 = s.an, moved = null;
    await tick(pg, 65, null, async function () { var q = await S(pg); if (!moved && (dist(q.at, at0) > 0.001 || q.st !== 'idle' || q.an !== an0)) moved = q; }, 1, 0.5);
    ok(!moved, '위층에선 65 s 동안 돌아다니지 않는다 (자리 · 상태 · 앱 자리 그대로)' + (moved ? ' ' + JSON.stringify({ at: moved.at, st: moved.st, an: moved.an }) : ''));
    await pg.evaluate(function () { APP.walkTo('window').then(function () { APP.octState('idle'); }); });   /* 위층에서 다락 자리로 걷기 (낮잠 · 창문 톡이 부르는 길) */
    await tick(pg, 4); s = await S(pg);
    ok(dist(s.at, at0) < 0.001, "위층에서 다락 자리('창가')로 걷기를 받아도 문어는 그 자리 (위층 염색통 위로 가지 않는다) " + JSON.stringify(s.at));
    await pg.evaluate(function (a) { APP.oct.anchor = a; }, an0);
    var opened = await tapMirror(pg); moved = null;
    await tick(pg, 45, null, async function () { var q = await S(pg); if (!moved && dist(q.at, at0) > 0.001) moved = q; }, 1, 0.5);
    s = await S(pg);
    ok(opened && s.sheet && !moved, '미용실 시트를 연 채 45 s: 문어는 그 자리 (시트 밑으로 걸어 들어가지 않는다)');
    await pg.evaluate(function () { document.getElementById('salon-close').click(); }); await tick(pg, 0.6);
    await pg.evaluate(function () { window.__zUn = null; window.__zEach = function () { if (!window.__zUn && !APP.scene.octUp()) window.__zUn = { st: APP.oct.state, hop: APP.scene.motion().hop, an: APP.oct.anchor, walk: APP.scene.motion().gait.moving }; }; });
    var dnOk = await stair(pg, false); s = await S(pg); var un = await pg.evaluate(function () { window.__zEach = null; return window.__zUn; });   /* 문어가 다락으로 옮겨진 바로 그 프레임 (예전엔 0.5 s 뒤에 읽어 그 틈에 시작한 돌아다니기와 겨뤘다 — 다섯 번에 한 번 'walk') */
    var wd = await tick(pg, 60, function () { return APP.scene.motion().gait.moving; }, null, 1, 0.5);
    ok(dnOk && !s.up && un && un.st === 'idle' && un.hop === 0 && !un.walk && un.an !== 'salon' && wd.done, '내려오면 문어도 다락 제자리 · 옮겨진 순간 idle · 폴짝 0 ' + JSON.stringify(un) + ' · 다시 돌아다닌다 (' + wd.t + ' s 뒤)');
    ok(!/위층|아래층/.test(s.desc) && /^등불 2칸 켜진 다락/.test(s.desc), '다락 장면 설명엔 위층 · 아래층이 없다 (' + s.desc + ')');
    reportErrors(bag, 'Z-1'); await A.ctx.close();
  }

  /* 2. 묻기 ('바꾸기' · '그대로') — 내 캐릭터가 선 곳마다: 문어가 거울로 걷는 길 위 · 대야 자리(거울 앞) · 대야 뒤 · 거울 옆 자리 · 문어 바로 앞 (두 곳).
        길 위면 문어가 오기 전에 비켜선다 (가장 가까울 때도 둘레 밖) · 대야는 내 캐릭터 위에 놓이지 않는다 · 뒤 구석에 끼지 않는다 · 대답이 보이는 박자부터는 문어를 가리지 않는다 (두 답 다).
        hold = 첫 박자(행 1)에 스틱을 쥐고 있다가 대답 박자 뒤에 놓는다 (그때는 비켜서기가 쉰다) */
  async function ask(o) {
    A = await open({ w: o.w || 360, h: o.h || 740, q: 'dev=1' }); pg = A.page;
    await stair(pg, true);
    var o0 = await S(pg), g = await pg.evaluate(function () { var m = APP.scene.motion(), g = m.salon.geom, a = APP.scene.anchors.salon; return { tx: g.tx, tz: g.tz, sx: a[0] + (g.x + 1.48), sz: a[2] + 0.3 }; });
    var P = o.spot === 'tub' ? [g.tx, g.tz] : o.spot === 'behind' ? [g.tx - 0.2, g.tz - 0.2] : o.spot === 'path' ? [(o0.at[0] + g.sx) / 2, (o0.at[2] + g.sz) / 2] : o.spot === 'mirror' ? [g.sx, g.sz]
      : o.spot === 'front2' ? [o0.at[0] + 0.3, o0.at[2] + 0.6] : [o0.at[0] + 0.45, o0.at[2] + 0.45];   /* mirror = 문어가 갈 거울 옆 자리 · front2 = 문어 앞, 구경 자리로 곧장 가면 문어 둘레에 막히는 곳 */
    await pg.evaluate(function (p) { APP.scene.debugPlayerAt(p[0], p[1]); }, P); await tick(pg, 0.3);
    await tapMirror(pg);
    await pg.evaluate(function (a) { document.querySelector('[data-salon-next="' + a + '"]').click(); }, o.ans);   /* 개발용 '다음 대답' (?dev=1) */
    var q = await pg.evaluate(function (hex) { var x = document.querySelector('#salon-bottles .bottle[data-hex="' + hex + '"]').getBoundingClientRect(), y = document.getElementById('salon-ask').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2, y.left + y.width / 2, y.top + y.height / 2]; }, BLUE);
    await pg.touchscreen.tap(q[0], q[1]); await tick(pg, 0.4);
    if (o.hold) await pg.evaluate(function () { APP.scene.setPlayerInput({ x: 0, y: 0 }); });   /* 데드존 = 쥐고만 있다 (안 움직임) */
    await pg.touchscreen.tap(q[2], q[3]);
    var r = { minOP: 9, tubD: null, frames: 0, ans: 0, ansHide: 0, P: P, g: g }, held = !!o.hold;
    await tick(pg, 40, function () { return !APP.salonStage && !APP.scene.motion().salon.active && !APP.scene.motion().player.walking; }, async function (t) {
      var v = await pg.evaluate(function () { var sc = APP.scene, m = sc.motion(), at = m.gait.at, pl = m.player.at, g = m.salon.geom, ss = APP.salonStage;
        return { beat: m.salon.beat, dOP: Math.hypot(at[0] - pl[0], at[2] - pl[2]), dTub: Math.hypot(g.tx - pl[0], g.tz - pl[2]), stage: !!ss, n: ss ? ss.n : 0,
          hide: Math.abs((pl[0] - pl[2]) - (at[0] - at[2])) < 0.9 && (pl[0] + pl[2]) - (at[0] + at[2]) > -0.2 }; });   /* 장면의 '가림' 규칙 (화면 가로 0.64 m 안 · 카메라 쪽) */
      if (v.stage) { r.minOP = Math.min(r.minOP, v.dOP); r.frames++; }
      if (v.stage && v.n >= 2) { r.ans++; if (v.hide) r.ansHide++; }   /* 행 2 = 대답이 보인 박자부터 */
      if (held && v.n >= 2) { held = false; await pg.evaluate(function () { APP.scene.setPlayerInput(null); }); }
      if (v.beat === 'splash' && r.tubD == null) r.tubD = v.dTub;   /* 첨벙 때 (대야가 놓인 뒤 내 캐릭터가 비켜설 틈 0.8 s) */
    });
    await tick(pg, 1.5); r.end = await S(pg);
    return r;
  }
  if (ZP.indexOf('2') >= 0) {
  var R = await ask({ ans: 'dye', spot: 'path' });
  ok(R.end.rows >= 2 && R.minOP >= 0.5, "'바꾸기' · 내 캐릭터가 문어가 거울로 걸어갈 길 위: 먼저 비켜서서 문어가 뚫고 지나가지 않는다 (가장 가까울 때 " + R.minOP.toFixed(2) + ' m · 행 ' + R.end.rows + ')');
  reportErrors(bag, 'Z-2a'); await A.ctx.close();
  R = await ask({ ans: 'dye', spot: 'tub' });
  ok(R.end.rows >= 2 && R.tubD != null && R.tubD >= 0.55 && R.minOP >= 0.5 && outOfCorner(R.end.pl), "'바꾸기' · 내 캐릭터가 거울 앞(대야 자리): 첨벙 때 내 캐릭터는 대야 둘레 밖 (" + (R.tubD == null ? '대야 없음' : R.tubD.toFixed(2)) + ' m) · 문어와 ' + R.minOP.toFixed(2) + ' m');
  ok(/문어는 위층 거울 옆에서 /.test(R.end.desc), "'바꾸기' 뒤 위층 장면 설명: 문어는 위층 거울 옆 (" + R.end.desc + ')');
  /* 거울 구석에서 나오기: 문어가 거울 자리에 선 채, 거울 앞(대야 자리)에서 스틱 8 방향 2 s 씩 — 둥근 의자가 있던 때는 0/8 (스틱으로 못 나왔다) */
  var outs = [], octStill = true;
  for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4; await pg.evaluate(function (p) { APP.scene.debugPlayerAt(p[0], p[1]); }, [R.g.tx, R.g.tz]); await tick(pg, 0.2); await pg.evaluate(function (q) { window.__push(q[0], q[1]); }, [Math.sin(a), Math.cos(a)]); await tick(pg, 2); s = await S(pg); await pg.evaluate(function () { APP.scene.setPlayerInput(null); }); await tick(pg, 0.2); octStill = octStill && s.up && dist(s.at, R.end.at) < 0.01; outs.push(outOfCorner(s.pl) ? 1 : 0); }
  ok(octStill && outs[1] === 1 && outs.reduce(function (a, b) { return a + b; }, 0) >= 2, '문어가 거울 자리에 선 채 거울 앞에서 스틱으로 나온다 (8 방향 중 ' + outs.reduce(function (a, b) { return a + b; }, 0) + ' · 화면 아래쪽(+x+z) ' + (outs[1] ? '나옴' : '막힘') + ' · 문어 그대로 ' + octStill + ')');
  /* 다락으로 내려오면: 문어는 다락 제자리 · 앱 자리도 그것 ('거울 옆' 이 아니다 — 다락엔 거울이 없다) */
  await stair(pg, false); s = await S(pg);
  ok(!s.up && s.an !== 'salon' && !/거울/.test(s.desc), "'바꾸기' 뒤 내려오면 앱 자리도 다락 자리 (" + s.an + ') · 장면 설명에 거울 없음 (' + s.desc + ')');
  reportErrors(bag, 'Z-2b'); await A.ctx.close();
  /* 대야 뒤(벽 쪽) · 거울 옆 자리: 대야가 내 캐릭터 위에 놓이지 않고, 대야 · 문어 둘레 · 가구에 둘러싸인 뒤 구석에 끼지도 않는다 (예전: 뒤 구석 대야 0.55 m 옆에 서서 끝났다).
     hold: 거울 옆 자리에서 스틱을 쥔 채 연출을 맞다가 대답 뒤에 놓음 — 문어가 거울로 걸어올 때 비켜서되 대야 자리 · 그 뒤 구석으로는 가지 않는다 */
  for (var cz of [{ spot: 'behind', name: '대야 자리 바로 뒤(벽 쪽)' }, { spot: 'mirror', name: '거울 옆 자리(문어가 갈 곳)' }, { spot: 'mirror', hold: true, name: '거울 옆 자리 · 스틱을 쥔 채 대답까지' }]) {
    R = await ask({ ans: 'dye', spot: cz.spot, hold: cz.hold });
    ok(R.end.rows >= 2 && R.tubD != null && R.tubD >= 0.55 && R.minOP >= 0.5 && outOfCorner(R.end.pl), "'바꾸기' · 내 캐릭터가 " + cz.name + ': 첨벙 때 대야 둘레 밖 (' + (R.tubD == null ? '대야 없음' : R.tubD.toFixed(2)) + ' m) · 문어와 ' + R.minOP.toFixed(2) + ' m · 끝 자리 ' + JSON.stringify(R.end.pl) + (outOfCorner(R.end.pl) ? '' : ' ← 뒤 구석'));
    reportErrors(bag, 'Z-2d'); await A.ctx.close();
  }
  /* 대야 바로 뒤에서 스틱을 쥔 채 대답까지 (첫 박자의 비켜서기가 쉰다): 대야가 놓일 때 대야 · 문어 둘레 · 가구에 둘러싸여 구경 자리로 갈 길이 없다 →
     대야만은 내 캐릭터 위에 놓이지 않고 (둘레 밖으로 물러섬), 연출이 끝나 대야를 치우면 스틱 한 방향(화면 아래쪽 +x+z)으로 구석을 나온다 */
  R = await ask({ ans: 'dye', spot: 'behind', hold: true });
  await pg.evaluate(function () { window.__push(1, 1); }); var esc = await tick(pg, 3, function () { var a = APP.scene.motion().player.at; return !(a[0] < -0.6 && a[2] < -0.75); }); await pg.evaluate(function () { APP.scene.setPlayerInput(null); });
  ok(R.end.rows >= 2 && R.tubD != null && R.tubD >= 0.55 && esc.done, "'바꾸기' · 대야 바로 뒤에서 스틱을 쥔 채 대답까지: 첨벙 때 대야 둘레 밖 (" + (R.tubD == null ? '대야 없음' : R.tubD.toFixed(2)) + ' m) · 끝 자리 ' + JSON.stringify(R.end.pl) + ' · 대야를 치운 뒤 스틱으로 구석을 나옴 ' + (esc.done ? esc.t + ' s' : '못 나옴'));
  reportErrors(bag, 'Z-2e'); await A.ctx.close();
  /* '그대로' (그리고 '바꾸기') — 문어 바로 앞 두 곳: 대답이 보이는 박자부터 연출 끝까지 문어를 가리지 않는다 (예전: 대답 말풍선 · 몸 돌리기 동안 내내 가리고, 마지막 0.5 s 에야 걸었다 · front2 는 끝까지 가렸다) */
  for (var kz of [{ ans: 'keep', spot: 'front' }, { ans: 'keep', spot: 'front2' }, { ans: 'dye', spot: 'front2' }]) {
    R = await ask(kz);
    var pe = R.end.pl, oe = R.end.at, hides = Math.abs((pe[0] - pe[2]) - (oe[0] - oe[2])) < 0.9 && (pe[0] + pe[2]) - (oe[0] + oe[2]) > -0.2;
    ok(R.end.rows >= 2 && R.ans > 5 && R.ansHide === 0 && !hides && R.minOP >= 0.5, (kz.ans === 'keep' ? "'그대로'" : "'바꾸기'") + ' · 내 캐릭터가 문어 앞(' + kz.spot + '): 대답 박자부터 문어를 가리는 프레임 ' + R.ansHide + '/' + R.ans + ' · 끝 자리 ' + JSON.stringify(pe) + (hides ? ' ← 가림' : '') + ' · 문어와 ' + R.minOP.toFixed(2) + ' m');
    reportErrors(bag, 'Z-2c'); await A.ctx.close();
  }
  }

  /* 3. 거울은 문어가 어떤 상태든 시트 아니면 사실 한 줄 (내가 위층에 있을 때): 아래층에서 잠 · 깨어서 아래층 · 따라 올라옴 · 차례(나감 · 나가 있음 · 돌아옴) 동안.
        깨우지 않는다 · 물음 · 로그 행 0 · 미용실 소리 0. 차례 동안 거울 단추가 숨어 있으면 누를 것이 없다 (그것도 '아무 일 없는 단추' 가 아니다) */
  if (ZP.indexOf('3') >= 0) {
  A = await open({ w: 360, h: 740 }); pg = A.page;
  var lines = [];
  async function mirror(label, want) {
    var b0 = await S(pg), tapped = await tapMirror(pg), q = await S(pg);
    var good = b0.btn === 'hidden' ? !tapped && want.hidden !== false : q.st === b0.st && q.rows === 0 && q.asks === 0 && q.snd === 0 && (want.sheet ? q.sheet && !q.toast : !q.sheet && q.toast === want.toast);
    lines.push(label + ': ' + (b0.btn === 'hidden' ? '단추 숨음' : q.sheet ? '시트' : JSON.stringify(q.toast)) + (good ? '' : ' ← 틀림 ' + JSON.stringify({ st: [b0.st, q.st], rows: q.rows, asks: q.asks, snd: q.snd, bubble: q.bubble })));
    if (q.sheet) { await pg.evaluate(function () { document.getElementById('salon-close').click(); }); await tick(pg, 0.6); }
    await tick(pg, 4);   /* 토스트가 걷힐 때까지 */
    return good;
  }
  await pg.evaluate(function () { APP.octState('sleep'); }); await tick(pg, 0.5);
  await stair(pg, true); await tick(pg, 4);
  var allGood = await mirror('아래층에서 잠', { toast: '지금은 아래층에서 자고 있어.', hidden: false });
  await pg.evaluate(function () { APP.octState('idle'); clearTimeout(APP.oct.wanderTimer); }); await tick(pg, 0.5);   /* 내가 위층에 있는 동안 깼다 (스스로 깸과 같은 상태) — 혼자 올라오지 않는다. 돌아다니기 타이머는 같은 순간에 끈다 (아래층에서 걷기 시작하면 '깨어서 아래층' 읽기와 겨뤘다) */
  allGood = await mirror('깨어서 아래층', { toast: '깨어 있을 때 같이 올라오면 물어볼 수 있어.', hidden: false }) && allGood;
  s = await S(pg); allGood = allGood && !s.up && /문어는 아래층 .+에서 쉬고 있어\./.test(s.desc);
  lines.push('장면 설명: ' + s.desc);
  await pg.evaluate(function () { APP.walkTo(APP.oct.anchor === 'window' ? 'center' : 'window').then(function () { APP.octState('idle'); }); }); await tick(pg, 0.3);   /* 아래층에서 걷는 중 (내가 위층에서 들으면) */
  s = await S(pg); allGood = allGood && !s.up && s.st === 'walk' && /문어는 아래층에서 걸어가는 중이야\./.test(s.desc);
  lines.push('걷는 중 장면 설명: ' + s.desc);
  await tick(pg, 10, function () { return APP.oct.state === 'idle'; });
  await stair(pg, false); await stair(pg, true);
  allGood = await mirror('따라 올라옴', { sheet: true, hidden: false }) && allGood;
  await tap(pg, 'btn-go');   /* 위층에서 큰 버튼: 내려가서 초대 (차례 시작) */
  var seen = {}, guard = 0;
  while (guard++ < 400) {
    await tick(pg, 0.5); s = await S(pg);
    var hw = await pg.evaluate(function () { return APP.homeWaiting === true; });
    var ph = s.cer === 'depart' ? '나가는 중' : s.cer === 'return' ? '돌아오는 중' : hw ? '귀가 기다림' : s.st === 'away' ? '나가 있음' : null;   /* 11-24: 위층에 있는 동안 돌아오면 귀가 장면은 다락에 내려올 때 (기다림) */
    if (ph && !seen[ph]) {
      seen[ph] = 1;
      if (ph === '돌아오는 중') { lines.push('돌아오는 중: 내려와서 귀가 장면을 본다 (위층에 있으면 귀가는 미뤄진다 — 위층 거울로 볼 일은 없다)'); continue; }
      if (!s.room && s.stairVis === 'visible') await stair(pg, true);
      allGood = await mirror(ph + ' (' + ((await S(pg)).room || '다락') + ')', { hidden: true, toast: ph === '나가 있음' ? '지금은 산책 나가 있어.' : '' }) && allGood;
      if (ph === '귀가 기다림') { var sw = await S(pg); allGood = allGood && /돌아왔어/.test(sw.desc); lines.push('귀가 기다림 장면 설명: ' + sw.desc); await stair(pg, false); }   /* 장면 설명도 돌아왔다고 · 내려가면 귀가 장면 */
    }
    if (seen['돌아오는 중'] && !s.cer && s.st !== 'away') break;
  }
  console.log('   거울 한 줄:', lines.join(' | '));
  ok(allGood && seen['나가 있음'] && seen['귀가 기다림'] && seen['돌아오는 중'], '위층의 거울: 문어 상태마다 시트 아니면 사실 한 줄 (깨우지 않음 · 물음 · 행 · 미용실 소리 0) — ' + Object.keys(seen).join(' · '));
  reportErrors(bag, 'Z-3'); await A.ctx.close();
  }

  /* 4. 방석 · 가구 배치 · 시트 올림 */
  if (ZP.indexOf('4') >= 0) {
  A = await open({ w: 320, h: 568 }); pg = A.page;
  await stair(pg, true); s = await S(pg);
  var cu = await pg.evaluate(function () { return APP.scene.loftProps().cushions; });
  var gap = Math.min.apply(null, cu.map(function (c) { return Math.hypot(s.at[0] - c[0], s.at[2] - c[1]) - c[2] - 0.42; }));
  ok(s.up && gap >= 0, '따라 올라온 문어는 빈 바닥에 선다: 방석과 몸(0.42) 사이 ' + gap.toFixed(2) + ' m ' + JSON.stringify({ at: s.at, cushions: cu }));
  await stair(pg, false);
  await tap(pg, 'btn-furn'); await tick(pg, 0.5);
  var f0 = await pg.evaluate(function () { return { on: document.documentElement.classList.contains('furn-on'), stair: getComputedStyle(document.getElementById('btn-stair')).visibility }; });
  var fGo = await pg.evaluate(function () { return APP.goRoom('loft'); }); await tick(pg, 1);
  var fIn = await pg.evaluate(function () { return { room: APP.room, on: document.documentElement.classList.contains('furn-on') }; });
  await pg.evaluate(function () { document.getElementById('furn-ok').click(); }); await tick(pg, 0.5);
  var fUp = await stair(pg, true);
  var f1 = await pg.evaluate(function () { var g = document.getElementById('btn-go'); return { on: document.documentElement.classList.contains('furn-on'), ui: !document.getElementById('furn-ui').hidden, salon: !document.getElementById('btn-salon').hidden, go: getComputedStyle(g).visibility !== 'hidden' && getComputedStyle(g).display !== 'none' }; });
  ok(f0.on && f0.stair === 'hidden' && !fGo.ok && fGo.reason === 'furn' && fIn.on && fIn.room !== 'loft' && fUp && !f1.on && !f1.ui && f1.salon && f1.go, '11-15 가구 모드 중엔 계단이 숨고 방을 안 옮긴다 · 저장하기 뒤 오르면 위층 그대로 (거울 · 큰 버튼 보임) ' + JSON.stringify([f0, fGo, fIn, f1]));
  /* 밀어 둔 화면(아래로 끌어 둠)에서 거울: 시트가 열리면 기본 구도로 돌아가고, 올림은 기본 구도에서 연 것과 같다 */
  await tapMirror(pg); await tick(pg, 1); var l0 = await pg.evaluate(function () { return APP.scene.lift().to; });
  await pg.evaluate(function () { document.getElementById('salon-close').click(); }); await tick(pg, 1);
  var c = await pg.evaluate(function () { var r = document.getElementById('scene').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.25]; });
  await pg.mouse.move(c[0], c[1]); await pg.mouse.down(); for (var i = 1; i <= 8; i++) { await pg.mouse.move(c[0], c[1] + 40 * i); await tick(pg, 0.1); } await pg.mouse.up();
  await tick(pg, 2); var pan = await pg.evaluate(function () { return APP.scene.pan(); });
  await tapMirror(pg); await tick(pg, 1.5); var l1 = await pg.evaluate(function () { return { lift: APP.scene.lift().to, pan: APP.scene.pan() }; });
  ok(pan.y > 10 && Math.abs(l1.lift - l0) < 0.05 && Math.abs(l1.pan.y) < 0.5, '아래로 밀어 둔 화면에서 연 시트: 기본 구도로 돌아가고 올림은 기본 구도에서와 같다 (' + JSON.stringify({ panY: pan.y, lift: [l0, l1.lift], panAfter: l1.pan.y }) + ')');
  reportErrors(bag, 'Z-4'); await A.ctx.close();
  }

  /* 5. 차례 뒤 깨어 있는 틈 (낮잠 전) 엔 위층에 따라 오르지 않는다 (주인 11-12, 검증 W3 (b) — 잠과 같이). 틈에 들어오고 나가는 길마다:
        다락에서 틈이 시작된 뒤 오름 · 틈이 끝나 낮잠 · 집에 있는 차례 동안 올라가 있다가 차례가 끝남 · 틈에 새로고침 · 다른 탭의 차례 · 위층에 있는 동안 날이 바뀌어 틈이 끝남.
        문어는 다락 담요에 · 깨우지 않는다 · 거울은 '아래층' 한 줄 (물음 · 행 · 미용실 소리 0) · 틈은 보는 다락에서만 준다 (주인 11-08 — 위층에선 그대로). 틈이 끝나 깨어 있으면 예전처럼 따라 온다.
        11-13 주인 (OW-3 b): 이미 위층에 따라 와 있던 채 차례가 끝나면 내가 내려갈 때까지 위층 그 자리 (깨어 있는 틈) — 내려가면 (계단 · 새로고침) 다락 담요. 위층에서 자는 문어는 없다 */
  if (ZP.indexOf('5') >= 0) {
  var AW = 60000, DOWN = '깨어 있을 때 같이 올라오면 물어볼 수 있어.', DOWN_Z = '지금은 아래층에서 자고 있어.';   /* 깨어 있는 틈 60 s (테스트 훅) · 등불 4칸 (담요 자리가 있다) */
  function R5(pg) { return pg.evaluate(function () { var t = document.getElementById('toast'); return { room: APP.room, up: APP.scene.octUp(), st: APP.oct.state, an: APP.oct.anchor, phase: APP.restPhase(), rest: APP.rest, saved: APP.state.octopus.state,
    running: APP.state.trips.some(function (x) { return x.status === 'running'; }), rows: document.querySelectorAll('#log .lrow').length, snd: window.__snd.filter(function (k) { return k === 'salon'; }).length, toast: t.classList.contains('show') ? t.textContent : '' }; }); }
  function J5(r) { return JSON.stringify({ room: r.room, up: r.up, st: r.st, an: r.an, phase: r.phase, left: r.rest && r.rest.left, saved: r.saved }); }
  var IDLE5 = function () { return !APP.state.trips.some(function (x) { return x.status === 'running'; }) && APP.restPhase() === 'awake' && !!APP.rest && APP.oct.state === 'idle'; };
  async function homeTurn(pg) { await tap(pg, 'btn-go'); return (await tick(pg, 90, IDLE5, null, 1, 0.2)).done; }   /* 큰 버튼 (두뇌 훅: 집에 있는 날) → 차례가 끝나 깨어 있는 틈 */
  async function mirror5(pg) {   /* 거울을 누른다: 시트 없이 한 줄 · 문어 상태 그대로 · 행 · 미용실 소리 없음 */
    var b = await R5(pg), tapped = await tapMirror(pg), q = await R5(pg), sheet = await pg.evaluate(function () { return document.getElementById('salon-sheet').open; });
    await tick(pg, 4);
    return { toast: q.toast, quiet: tapped && !sheet && q.st === b.st && q.rows === b.rows && q.snd === b.snd && !q.up };
  }
  /* 5-1. 다락에서 틈이 시작된 뒤 오른다 → 문어는 담요 · 거울 한 줄 · 위층 30 s 동안 틈은 그대로 · 내려오면 틈이 줄어 눕는다 → 다시 올라도 자는 채 아래층 */
  A = await open({ awake: AW, rec: REC(4), test: { forceKind: 'home' } }); pg = A.page;
  var h51 = await homeTurn(pg), z0 = await R5(pg);
  var u51 = await stair(pg, true), z1 = await R5(pg), m51 = await mirror5(pg);
  await tick(pg, 30, null, null, 1, 0.5); var z2 = await R5(pg);
  console.log('   틈 · 다락에서 오름:', J5(z0), '→', J5(z1), '→ 30 s', J5(z2), '거울', m51.toast);
  ok(h51 && u51 && z0.an === 'blanket' && z1.room === 'loft' && !z1.up && z1.st === 'idle' && z1.an === 'blanket' && z1.phase === 'awake' && z1.saved === 'sleep' && m51.toast === DOWN && m51.quiet && !z2.up && z2.st === 'idle' && z2.phase === 'awake' && z2.rest && z1.rest && z2.rest.left === z1.rest.left,
    '차례 뒤 깨어 있는 틈에 위층으로 오르면 문어는 따라 오르지 않는다 (다락 담요 · 깨어 있음 · 거울 «' + m51.toast + '» · 위층 30 s 동안 틈 ' + (z2.rest && z2.rest.left) + ' ms 그대로)');
  await stair(pg, false);
  var lay5 = await tick(pg, 120, function () { return APP.oct.state === 'sleep' && !APP.rest; }, null, 1, 0.5);
  await stair(pg, true); var z3 = await R5(pg), m52 = await mirror5(pg);
  ok(lay5.done && z3.room === 'loft' && !z3.up && z3.st === 'sleep' && z3.phase === 'nap' && m52.toast === DOWN_Z && m52.quiet, '틈이 끝나 담요에서 잠든 뒤 올라도 그대로 (자는 채 아래층 · 거울 «' + m52.toast + '»)');
  /* 5-2. 위층에 있는 동안 틈이 끝난다 (날이 바뀜 = 낮잠도 끝): 깨어서 아래층 · 다음에 오르면 예전처럼 따라 온다 */
  await stair(pg, false);
  var h52 = await homeTurn(pg);   /* 자는 문어를 깨운 차례 → 새 틈 */
  await stair(pg, true); var z4 = await R5(pg);
  await pg.evaluate(function () { APP.state.user.giftDay = '2026-11-10'; window.__ppolTest.today = '2026-11-10'; }); await tick(pg, 2);   /* 그날 선물은 받은 날로 (알림이 거울 한 줄과 겹치지 않게) */
  var z5 = await R5(pg), m53 = await mirror5(pg);
  await stair(pg, false);
  await pg.evaluate(function () { clearTimeout(APP.oct.wanderTimer); APP.scene.jumpTo('window'); APP.oct.anchor = 'window'; });   /* 11-13: 담요 아닌 제 자리 (창가) 에서 따라 오르게 · 돌아다니기는 끈다 */
  await stair(pg, true); var z6 = await R5(pg);
  ok(h52 && !z4.up && z4.phase === 'awake' && z5.phase === 'up' && !z5.up && z5.st === 'idle' && m53.toast === DOWN && m53.quiet && z6.up && z6.st === 'idle', '위층에 있는 동안 날이 바뀌어 틈이 끝나면: 깨어서 아래층 (거울 «' + m53.toast + '») · 내려갔다 다시 오르면 따라 온다 (' + J5(z6) + ')');
  /* 11-13: 쉬지 않는 (틈이 끝난) 문어는 내려오면 제 자리 — 담요로 옮기는 건 쉬는 차례만 (on.octUp 의 restPhase). 다락으로 옮겨진 바로 그 프레임 */
  await pg.evaluate(function () { window.__zUn = null; window.__zEach = function () { if (!window.__zUn && !APP.scene.octUp()) { var m = APP.scene.motion(), w = APP.scene.anchors.window; window.__zUn = { an: APP.oct.anchor, st: APP.oct.state, phase: APP.restPhase(), d: +Math.hypot(m.gait.at[0] - w[0], m.gait.at[2] - w[2]).toFixed(4) }; } }; });
  var d52 = await stair(pg, false), un52 = await pg.evaluate(function () { window.__zEach = null; return window.__zUn; });
  ok(d52 && z6.an === 'window' && un52 && un52.phase === 'up' && un52.an === 'window' && un52.d < 0.01 && un52.st === 'idle', '틈이 끝나 따라 온 문어는 내려오면 제 자리 (창가 — 담요로 옮기지 않는다) ' + JSON.stringify(un52));
  reportErrors(bag, 'Z-5a'); await A.ctx.close();
  /* 11-13 주인 (OW-3 b): 위층에 따라 와 있던 채 차례가 끝나면 문어는 내가 내려갈 때까지 위층 그 자리. 프레임마다 적는다 (__zEach): 아래층으로 간 프레임 · 걸음 · 처음 자리에서 옮겨 간 거리 · 위층에서 자는 프레임 */
  async function track5(pg) { var a = (await S(pg)).at; await pg.evaluate(function (a) { window.__zT = { down: 0, walk: 0, moved: 0, sleepUp: 0 }; window.__zEach = function () { var m = APP.scene.motion(), z = window.__zT, up = APP.scene.octUp(); if (!up) z.down++; if (m.gait.moving) z.walk++; if (up && APP.oct.state === 'sleep') z.sleepUp++; z.moved = Math.max(z.moved, +Math.hypot(m.gait.at[0] - a[0], m.gait.at[2] - a[2]).toFixed(4)); }; }, a); }
  function untrack5(pg) { return pg.evaluate(function () { window.__zEach = null; return window.__zT; }); }
  function seen5(pg) { return pg.evaluate(function () { var p = APP.scene.octScreenPos(), r = document.getElementById('scene').getBoundingClientRect(), m = APP.scene.motion();   /* 장면이 투영한 문어 자리가 장면 · 화면 안 */
    return { vis: m.octVisible && m.octFade >= 1, hop: m.hop, in: !!p && p.x > Math.max(r.left, 0) && p.x < Math.min(r.right, innerWidth) && p.y > Math.max(r.top, 0) && p.y < Math.min(r.bottom, innerHeight) }; }); }
  async function blanket5(pg) { var s = await S(pg), b = await pg.evaluate(function () { return APP.scene.anchors.blanket; }); return dist(s.at, b) < 0.01; }   /* 장면 문어가 다락 담요 자리 */
  var SEEN = 15000;   /* AWAKE_SEEN — 다시 보이면 적어도 이만큼 남긴다 */
  /* 5-3. 집에 있는 차례 동안 따라 올라와 있다가 차례가 끝난다 → 위층 그 자리에서 깨어 있는 틈 (걸음 · 폴짝 · 사라짐 없이 · 화면 안 · 틈은 줄지 않는다 · 톡 한 줄 · 거울은 시트) ·
        내려가면 다락 담요에서 깨어 있는 틈 (적어도 AWAKE_SEEN) · 다시 올라도 오지 않는다. 5-4. 그 틈에 새로고침 → 틈이 이어지고 오르면 오지 않는다 */
  A = await open({ awake: AW, rec: REC(4), test: { forceKind: 'home' } }); pg = A.page;
  await pg.evaluate(function () { var f = BRAIN.plan; BRAIN.plan = function () { var a = arguments; BRAIN.plan = f; return new Promise(function (r) { setTimeout(r, 20000); }).then(function () { return f.apply(BRAIN, a); }); }; });   /* 두뇌가 20 s 생각한다 (모델 두뇌처럼) — 그동안 내가 오르면 문어는 깨어 있어 따라 온다 */
  await tap(pg, 'btn-go'); await tick(pg, 0.3);
  var u53 = await stair(pg, true), z7 = await R5(pg), sn7 = await pg.evaluate(function () { return window.__snd.slice(); });
  await track5(pg);
  var e53 = await tick(pg, 90, IDLE5, null, 1, 0.2), z8 = await R5(pg), f53 = await untrack5(pg), v53 = await seen5(pg), sn8 = await pg.evaluate(function () { return window.__snd.slice(); });
  var snNew = sn8.slice(sn7.length).filter(function (k) { return ['step', 'door', 'ceremony', 'peek', 'salon'].indexOf(k) >= 0; });   /* 차례가 끝나며 나는 소리 훅 (행 · 상태 · 말풍선) 말고 — 걸음 · 문 · 의식 · 미용실 소리는 없다 */
  console.log('   차례 동안 위층:', J5(z7), '→ 차례 끝', J5(z8), JSON.stringify(f53), JSON.stringify(v53), '소리 훅', JSON.stringify(sn8.slice(sn7.length)));
  ok(u53 && z7.running && z7.up && e53.done && z8.room === 'loft' && z8.up && z8.st === 'idle' && z8.phase === 'awake' && z8.saved === 'sleep' && z8.rest && z8.rest.away && f53.down === 0 && f53.walk === 0 && f53.moved < 0.001 && f53.sleepUp === 0 && v53.vis && v53.in && v53.hop === 0 && !snNew.length,
    '집에 있는 차례 동안 위층에 따라 와 있다가 차례가 끝나면 그 자리에서 깨어 있는 틈 (사라지지 · 걷지 · 옮겨지지 않는다 · 화면 안 · 폴짝 0 · 걸음 소리 없음) ' + JSON.stringify(f53));
  var tl = await pg.evaluate(function () { var L = APP.tapLine(); return L ? L.text : null; }), op = await pg.evaluate(function () { return APP.scene.octScreenPos(); });
  if (op) { await pg.touchscreen.tap(op.x, op.y); await tick(pg, 0.3); }   /* null = 문어가 이 방에 없다 */
  var b53 = await pg.evaluate(function () { var b = document.getElementById('oct-bubble'); return { text: b && !b.hidden ? b.textContent : '', tap: !!b && b.getAttribute('data-tap') === '1', st: APP.oct.state }; });
  await tick(pg, 6, function () { var b = document.getElementById('oct-bubble'); return !b || b.hidden || !b.textContent; }, null, 1, 0.5);
  var r53 = await R5(pg), so53 = await tapMirror(pg), q53 = await pg.evaluate(function () { return { sheet: document.getElementById('salon-sheet').open, asks: APP.state.salon.asks.length }; }), rw53 = (await R5(pg)).rows;
  await pg.evaluate(function () { document.getElementById('salon-close').click(); }); await tick(pg, 0.6);
  await tick(pg, 10, null, null, 1, 0.5); var z8b = await R5(pg);
  console.log('   위층 틈: 톡', JSON.stringify(b53), '줄', JSON.stringify(tl), '· 거울', JSON.stringify(q53), '· 10 s 뒤', J5(z8b));
  ok(!!tl && b53.text === tl && b53.tap && b53.st === 'idle' && so53 && q53.sheet && q53.asks === 0 && rw53 === r53.rows && z8b.up && z8b.phase === 'awake' && z8b.rest && z8.rest && z8b.rest.left === z8.rest.left,
    '위층에 남은 깨어 있는 틈: 톡하면 그 차례 한 줄 («' + b53.text + '») · 거울은 깬 문어처럼 시트 (묻기 · 행 0) · 틈은 위층에서 줄지 않는다 (' + (z8b.rest && z8b.rest.left) + ' ms)');
  await stair(pg, false); var z9 = await R5(pg), bl9 = await blanket5(pg);
  await stair(pg, true); var z9u = await R5(pg);
  console.log('   내려감:', J5(z9), '담요', bl9, '→ 다시 오름', J5(z9u));
  ok(!z9.up && !z9.room && z9.an === 'blanket' && bl9 && z9.st === 'idle' && z9.phase === 'awake' && z9.rest && z9.rest.left >= SEEN && z9u.room === 'loft' && !z9u.up && z9u.phase === 'awake',
    '내가 내려가면 문어는 다락 담요에서 깨어 있는 틈 (남은 ' + (z9.rest && z9.rest.left) + ' ms ≥ ' + SEEN + ') · 다시 올라도 따라 오지 않는다');
  await stair(pg, false); var z10 = await R5(pg);
  await pg.reload(); await settle(pg);
  var z11 = await R5(pg), u54 = await stair(pg, true), z12 = await R5(pg), m55 = await mirror5(pg);
  console.log('   틈에 새로고침:', J5(z10), '→', J5(z11), '→ 오름', J5(z12));
  ok(z10.phase === 'awake' && z11.phase === 'awake' && z11.rest && z11.rest.left > 0 && z11.st === 'idle' && u54 && !z12.up && z12.st === 'idle' && m55.toast === DOWN && m55.quiet, '깨어 있는 틈에 새로고침: 틈이 이어지고 (남은 ' + (z11.rest && z11.rest.left) + ' ms) 위층으로 올라도 따라 오지 않는다 (거울 «' + m55.toast + '»)');
  reportErrors(bag, 'Z-5b'); await A.ctx.close();
  /* 5-5. 다른 탭: 이 탭에선 문어가 위층에 따라 와 있는데 (깨어서 집에 — 예전 그대로) 다른 탭이 집에 있는 차례를 끝낸다.
        틈 안 (바로 받음) → 이 탭 문어는 위층 그 자리에서 깨어 있는 틈 · 그 틈에 새로고침하면 다락 담요에서 틈이 이어지고 다시 올라도 오지 않는다.
        틈 밖 (이 탭이 그 저장을 틈이 지난 뒤에야 받음 — 멈춰 있던 탭) → 낮잠: 위층에서 자지 않고 다락 담요에서 잔다 (예전 그대로 옮긴다) */
  A = await open({ awake: AW, rec: REC(4) }); pg = A.page;
  var u55 = await stair(pg, true), z13 = await R5(pg); await track5(pg);
  var B5 = await open({ ctx: A.ctx, test: { forceKind: 'home' } }), h55 = await homeTurn(B5.page);
  var g55 = await tick(pg, 5, function () { return !!APP.rest; }), z14 = await R5(pg), f55 = await untrack5(pg), v55 = await seen5(pg);
  console.log('   다른 탭의 차례 (틈 안):', J5(z13), '→', J5(z14), JSON.stringify(f55), JSON.stringify(v55));
  ok(u55 && z13.up && h55 && g55.done && z14.room === 'loft' && z14.up && z14.st === 'idle' && z14.phase === 'awake' && z14.saved === 'sleep' && z14.rest && z14.rest.away && f55.down === 0 && f55.walk === 0 && f55.moved < 0.001 && f55.sleepUp === 0 && v55.vis && v55.in,
    '다른 탭이 차례를 끝내면 (틈 안) 이 탭 위층에 따라 와 있던 문어는 그 자리에서 깨어 있는 틈 (사라지지 · 걷지 · 옮겨지지 않는다 · 화면 안) ' + JSON.stringify(f55));
  await pg.reload(); await settle(pg);
  var z15 = await R5(pg), bl15 = await blanket5(pg), u56 = await stair(pg, true), z16 = await R5(pg);
  console.log('   위층에서 새로고침:', J5(z15), '담요', bl15, '→ 오름', J5(z16));
  ok(!z15.room && !z15.up && z15.an === 'blanket' && bl15 && z15.st === 'idle' && z15.phase === 'awake' && z15.rest && z15.rest.left >= SEEN && u56 && !z16.up && z16.phase === 'awake',
    '위층에 남은 틈에 새로고침: 다락 담요에서 틈이 이어지고 (남은 ' + (z15.rest && z15.rest.left) + ' ms) 다시 올라도 따라 오지 않는다');
  reportErrors(bag, 'Z-5c'); await A.ctx.close();
  A = await open({ awake: AW, rec: REC(4) }); pg = A.page;
  await A.ctx.addInitScript({ content: "(function () { var add = window.addEventListener; window.addEventListener = function (n, fn, o) { if (n !== 'storage') return add.call(this, n, fn, o); return add.call(this, n, function (e) { if (window.__zHold) { window.__zHeld = { k: e.key, v: e.newValue }; return; } return fn.call(this, e); }, o); }; })();" });   /* 쥐기 훅: __zHold 면 앱이 그 저장을 못 받는다 (멈춰 있던 탭) — 마지막 것만 쥔다. 다시 연 쪽부터 */
  await pg.reload(); await settle(pg);
  var u57 = await stair(pg, true);
  await pg.evaluate(function () { window.__zHold = true; window.__zHeld = null; });
  B5 = await open({ ctx: A.ctx, test: { forceKind: 'home' } }); var h57 = await homeTurn(B5.page);
  await tick(pg, AW / 1000 + 5, null, null, 1, 0.5); var z17 = await R5(pg); await track5(pg);
  var held = await pg.evaluate(function () { window.__zHold = false; var h = window.__zHeld; if (h) window.dispatchEvent(new StorageEvent('storage', { key: h.k, newValue: h.v })); return !!h; });   /* 틈이 지난 뒤에야 받는다 */
  var n57 = await tick(pg, 10, function () { return !APP.scene.octUp() && APP.oct.state === 'sleep'; }), z18 = await R5(pg), f57 = await untrack5(pg), bl18 = await blanket5(pg);
  console.log('   다른 탭의 차례 (틈 밖):', J5(z17), '→', J5(z18), '담요', bl18, JSON.stringify(f57));
  ok(u57 && h57 && held && z17.up && z17.phase === 'up' && n57.done && !z18.up && z18.an === 'blanket' && bl18 && z18.st === 'sleep' && z18.phase === 'nap' && f57.sleepUp === 0,
    '다른 탭의 차례를 틈이 지난 뒤에 받으면 위층에서 자지 않는다: 다락 담요에서 낮잠 (' + J5(z18) + ')');
  reportErrors(bag, 'Z-5d'); await A.ctx.close();
  /* 5-6. 틈 없음 (테스트 훅 0 — 차례가 끝나면 바로 눕는다): 위층에 따라 와 있던 채 차례가 끝나도 위층에서 자는 프레임은 없다 · 다락 담요에서 잔다 */
  A = await open({ awake: 0, rec: REC(4), test: { forceKind: 'home' } }); pg = A.page;
  await pg.evaluate(function () { var f = BRAIN.plan; BRAIN.plan = function () { var a = arguments; BRAIN.plan = f; return new Promise(function (r) { setTimeout(r, 20000); }).then(function () { return f.apply(BRAIN, a); }); }; });
  await tap(pg, 'btn-go'); await tick(pg, 0.3);
  var u58 = await stair(pg, true), z19 = await R5(pg); await track5(pg);
  var e58 = await tick(pg, 90, function () { return !APP.state.trips.some(function (x) { return x.status === 'running'; }) && APP.oct.state === 'sleep' && !APP.rest; }, null, 1, 0.2), z20 = await R5(pg), f58 = await untrack5(pg), bl20 = await blanket5(pg);
  console.log('   틈 없음:', J5(z19), '→', J5(z20), '담요', bl20, JSON.stringify(f58));
  ok(u58 && z19.running && z19.up && e58.done && !z20.up && z20.an === 'blanket' && bl20 && z20.st === 'sleep' && z20.phase === 'nap' && f58.sleepUp === 0,
    '틈 없이 바로 눕는 차례 (훅 0) 가 위층에서 끝나도 위층에서 자지 않는다: 다락 담요에서 잔다 (' + J5(z20) + ')');
  reportErrors(bag, 'Z-5e'); await A.ctx.close();
  /* 5-7. 11-13 (재검 RC3-1): 틈이 끝나 담요로 걸어가는 몇 초 (lieDown) 사이에 날이 바뀌면 낮잠도 끝이라 쉬는 차례가 아니다 → 내가 오르면 걷던 문어가 따라 오른다.
        그 걸음이 위층에 닿아 끝나 잠들어도 (place 없는 sleepNow) 위층에서 자지 않는다: 다락 담요에서 잔다. 문 앞에 두어 담요까지 몇 초 걷게 하고, 나는 계단 발치에 미리 선다 */
  A = await open({ awake: 10000, rec: REC(4), test: { forceKind: 'home' } }); pg = A.page;
  await pg.evaluate(function () { window.__zPw = null; APP.scene.playerWalkTo('atticStair').then(function (r) { window.__zPw = r || {}; }); });
  var pw59 = await tick(pg, 10, function () { return !!window.__zPw; });
  var h59 = await homeTurn(pg);
  await pg.evaluate(function () { clearTimeout(APP.oct.wanderTimer); APP.scene.jumpTo('door'); APP.oct.anchor = 'door'; });
  var w59 = await tick(pg, 40, function () { return APP.oct.state === 'walk' && APP.oct.anchor === 'blanket'; }, null, 1, 0.2), z21 = await R5(pg);
  await pg.evaluate(function () { APP.state.user.giftDay = '2026-11-10'; window.__ppolTest.today = '2026-11-10';   /* 날이 바뀜 (그날 선물은 받은 날로 — 알림이 겹치지 않게) */
    window.__zP = { up: 0, sleepUp: 0, first: null }; window.__zEach = function () { var z = window.__zP, up = APP.scene.octUp(); if (!up) return; z.up++; if (!z.first) z.first = { st: APP.oct.state, phase: APP.restPhase() }; if (APP.oct.state === 'sleep') z.sleepUp++; }; });
  await pg.evaluate(function () { window.__zGo = null; APP.goRoom('loft', document.getElementById('btn-stair')).then(function (r) { window.__zGo = r; }); });   /* 계단 단추가 하는 그대로 (문 앞 문어가 단추 자리를 가려 톡이 문어에 닿는다) */
  var c59 = await tick(pg, 16, function () { var m = APP.scene.motion(); return APP.room === 'loft' && m.dq === '' && !m.trans; }); await tick(pg, 4);
  var go59 = await pg.evaluate(function () { return window.__zGo; }), f59 = await pg.evaluate(function () { window.__zEach = null; return window.__zP; }), z22 = await R5(pg), bl22 = await blanket5(pg);
  console.log('   담요로 걷는 사이 날이 바뀜:', J5(z21), '→ 오름', JSON.stringify(go59), J5(z22), '담요', bl22, JSON.stringify(f59));
  ok(pw59.done && h59 && w59.done && c59.done && go59 && go59.ok && f59.up >= 1 && f59.first && f59.first.phase === 'up' && f59.sleepUp === 0 && z22.room === 'loft' && !z22.up && z22.an === 'blanket' && bl22 && z22.st === 'sleep',
    '담요로 걷던 사이 날이 바뀌어 따라 올라온 문어가 그 걸음 끝에 잠들어도 위층에서 자지 않는다: 다락 담요에서 잔다 (' + J5(z22) + ' · ' + JSON.stringify(f59) + ')');
  reportErrors(bag, 'Z-5f'); await A.ctx.close();
  /* 5-8. 11-13 (마지막 검증 C-1 · C-2): 위층에 남은 깨어 있는 틈에 낮잠 중인 기록을 불러오면 문어는 다락 담요에서 잔다 (위층에서 자지 않는다) · 이 탭의 옛 틈은 남지 않는다 */
  A = await open({ awake: AW, rec: REC(4), test: { forceKind: 'home' } }); pg = A.page;
  await pg.evaluate(function () { var f = BRAIN.plan; BRAIN.plan = function () { var a = arguments; BRAIN.plan = f; return new Promise(function (r) { setTimeout(r, 20000); }).then(function () { return f.apply(BRAIN, a); }); }; });
  await tap(pg, 'btn-go'); await tick(pg, 0.3);
  var u60 = await stair(pg, true), e60 = await tick(pg, 90, IDLE5, null, 1, 0.2), z23 = await R5(pg);
  var r60 = await pg.evaluate(function () { var o = JSON.parse(JSON.stringify(APP.state)), t = o.trips[o.trips.length - 1]; t.endedAt = Date.now() - 5 * 60 * 1000; o.octopus.state = 'sleep'; return APP.importJSON(JSON.stringify(o)); });   /* 5 분 전에 끝난 차례 = 틈은 지났고 20 분 낮잠 안 */
  await tick(pg, 1); var z24 = await R5(pg), bl24 = await blanket5(pg);
  console.log('   위층에서 낮잠 기록 불러오기:', J5(z23), '→', J5(z24), '담요', bl24);
  ok(u60 && e60.done && z23.up && z23.phase === 'awake' && r60 && !z24.up && z24.st === 'sleep' && z24.an === 'blanket' && bl24 && z24.phase === 'nap' && !z24.rest,
    '위층에 남은 틈에 낮잠 중인 기록을 불러오면 위층에서 자지 않는다: 다락 담요에서 낮잠 · 옛 틈은 없다 (' + J5(z24) + ')');
  reportErrors(bag, 'Z-5g'); await A.ctx.close();
  /* 5-9. 11-14 (게이트 Y): 위층에 따라 와 있는 동안 깨어 있는 기록을 불러오면 문어는 내 곁 그 자리에 그대로 — 아래층으로 가지 않고 (거울은 미용실 시트 그대로) ·
        다락 자리 좌표로 옮겨 서지도 않는다 (예전) · 이 탭의 옛 틈은 남지 않는다. 프레임마다 적는다 (track5: 아래층 프레임 · 처음 자리에서 옮겨 간 거리) */
  A = await open({ awake: AW, rec: REC(4), test: { forceKind: 'home' } }); pg = A.page;
  await pg.evaluate(function () { var f = BRAIN.plan; BRAIN.plan = function () { var a = arguments; BRAIN.plan = f; return new Promise(function (r) { setTimeout(r, 20000); }).then(function () { return f.apply(BRAIN, a); }); }; });
  await tap(pg, 'btn-go'); await tick(pg, 0.3);
  var u61 = await stair(pg, true), e61 = await tick(pg, 90, IDLE5, null, 1, 0.2), z25 = await R5(pg);
  await track5(pg);
  var r61 = await pg.evaluate(function () { var o = JSON.parse(JSON.stringify(APP.state)), t = o.trips[o.trips.length - 1]; t.endedAt = Date.now() - 30 * 60 * 1000; o.octopus.state = 'idle'; return APP.importJSON(JSON.stringify(o)); });   /* 30 분 전에 끝난 차례 · 깨어 있는 문어 = 틈도 낮잠도 지났다 */
  await tick(pg, 2); var z26 = await R5(pg), f61 = await untrack5(pg);
  var so61 = await tapMirror(pg), q61 = await pg.evaluate(function () { return { sheet: document.getElementById('salon-sheet').open }; }), z27 = await R5(pg);
  console.log('   위층에서 깨어 있는 기록 불러오기:', J5(z25), '→', J5(z26), JSON.stringify(f61), '거울 시트', q61.sheet, z27.toast);
  ok(u61 && e61.done && z25.up && z25.phase === 'awake' && r61 && z26.up && z26.st === 'idle' && z26.phase === 'up' && !z26.rest && f61.down === 0 && f61.moved < 0.01 && so61 && q61.sheet && z27.toast !== DOWN,
    '위층에 따라 와 있는 동안 깨어 있는 기록을 불러오면 문어는 내 곁 그 자리에 그대로 (아래층 프레임 ' + f61.down + ' · 옮겨 간 거리 ' + f61.moved + ' · 옛 틈 없음) · 거울은 미용실 시트 (' + J5(z26) + ')');
  reportErrors(bag, 'Z-5h'); await A.ctx.close();
  /* 5-10. 11-14 (P-2): 틈에 위층에 다녀온 뒤 (틈은 위층에서 멈춘다) 방금 내보낸 내 파일을 불러오면 그 틈 그대로 — 시계로 다시 세어 위층에서 멈춘 시간까지 빼지 않는다 (예전: 남은 틈이 15 s 로 · 시계로 끝났으면 바로 낮잠) */
  A = await open({ awake: AW, rec: REC(4), test: { forceKind: 'home' } }); pg = A.page;
  var h62 = await homeTurn(pg); await tick(pg, 5, null, null, 1, 0.5);
  var u62 = await stair(pg, true); await tick(pg, 30, null, null, 1, 0.5); var d62 = await stair(pg, false), z28 = await R5(pg);
  var r62 = await pg.evaluate(function () { return APP.importJSON(APP.exportJSON()); }); await tick(pg, 0.5); var z29 = await R5(pg);
  console.log('   틈에 내 파일 다시 불러오기:', J5(z28), '→', J5(z29));
  ok(h62 && u62 && d62 && z28.phase === 'awake' && z28.rest && r62 && z29.st === 'idle' && z29.an === 'blanket' && z29.phase === 'awake' && z29.rest && z29.rest.id === z28.rest.id && Math.abs(z29.rest.left - z28.rest.left) <= 1500,
    '깨어 있는 틈에 방금 내보낸 내 파일을 불러오면 그 틈이 그대로 이어진다 (' + (z28.rest && z28.rest.left) + ' → ' + (z29.rest && z29.rest.left) + ' ms)');
  reportErrors(bag, 'Z-5i'); await A.ctx.close();
  /* 5-11. 11-14 (C-a): 다른 탭. 이 탭은 차례 X 뒤 낮잠을 본 뒤 (빈 차례로 깸) 위층에 올라 문어가 따라 와 있다. 다른 탭이 X 뒤 낮잠 때 내보낸 파일을 불러온다 →
        이 탭 문어도 위층에서 자지 않고 다락 담요에서 잔다 (예전: 이 탭이 이미 본 차례라 syncRest 가 넘어가 기록은 잠인데 위층에서 깬 채) */
  A = await open({ awake: AW, rec: REC(4), test: { forceKind: 'home' } }); pg = A.page;
  var h63 = await homeTurn(pg), l63 = await tick(pg, 150, function () { return APP.oct.state === 'sleep' && !APP.rest; }, null, 1, 0.5);
  var F63 = await pg.evaluate(function () { return JSON.stringify(APP.state); });   /* X 뒤 낮잠 중에 내보낸 파일 */
  await pg.evaluate(function () { window.__ppolTest.forceKind = 'empty'; }); await tap(pg, 'btn-go');
  var e63 = await tick(pg, 60, function () { return !APP.state.trips.some(function (x) { return x.status === 'running'; }) && APP.oct.state === 'idle' && !document.getElementById('btn-go').classList.contains('away'); }, null, 1, 0.2);
  var u63 = await stair(pg, true), z30 = await R5(pg); await track5(pg);
  var B63 = await open({ ctx: A.ctx }), i63 = await B63.page.evaluate(function (t) { return APP.importJSON(t); }, F63);
  var n63 = await tick(pg, 10, function () { return !APP.scene.octUp() && APP.oct.state === 'sleep'; }), z31 = await R5(pg), f63 = await untrack5(pg), bl31 = await blanket5(pg), zb = await R5(B63.page);
  console.log('   다른 탭이 본 차례의 낮잠 기록을 불러옴:', J5(z30), '→', J5(z31), '담요', bl31, JSON.stringify(f63), '· 불러온 탭', J5(zb));
  ok(h63 && l63.done && e63.done && u63 && z30.up && z30.saved === 'idle' && i63 && zb.st === 'sleep' && n63.done && !z31.up && z31.room === 'loft' && z31.st === 'sleep' && z31.an === 'blanket' && bl31 && z31.phase === 'nap' && z31.saved === 'sleep' && f63.sleepUp === 0,
    '다른 탭이 이 탭이 본 차례 뒤 낮잠 기록을 불러오면 이 탭 문어도 다락 담요에서 잔다 (위층에서 자는 프레임 ' + f63.sleepUp + ' · ' + J5(z31) + ')');
  reportErrors(bag, 'Z-5j'); await A.ctx.close();
  /* 5-12. 11-14 (C-b): 차례 동안 내보낸 파일 (그 차례가 running) 을 나중에 불러오면 부팅처럼 지금 데려온다 — 같은 한 줄 · 반영은 한 번 (부팅과 같은 기록 · 다른 탭도 같은 수) ·
        다음 차례 뒤 담요에서 눕는다 (예전: running 이 남아 lieDown 이 틈을 버려 기록은 잠인데 깬 채 — 새로고침까지) */
  var CB = { awake: AW, rec: REC(4), test: { forceKind: 'home' } };
  A = await open(CB); pg = A.page;
  await pg.evaluate(function () { var f = BRAIN.plan; BRAIN.plan = function () { var a = arguments; BRAIN.plan = f; return new Promise(function (r) { setTimeout(r, 20000); }).then(function () { return f.apply(BRAIN, a); }); }; });
  await tap(pg, 'btn-go'); await tick(pg, 1);
  var F64 = await pg.evaluate(function () { return APP.exportJSON(); }), x64 = JSON.parse(F64).trips.filter(function (t) { return t.status === 'running'; }).map(function (t) { return t.id; });   /* 내보내기는 차례 동안에도 된다 */
  var e64 = await tick(pg, 90, IDLE5, null, 1, 0.2);
  var B64 = await open({ ctx: A.ctx });   /* 열려 있는 다른 탭 */
  var KEY64 = function (id) { function k(S) { var t = S.trips.filter(function (x) { return x.id === id; })[0] || {}; return JSON.stringify({ inv: S.octopus.invites, trips: S.octopus.trips, days: S.octopus.days, lantern: S.room.lantern, sv: S.room.souvenirs.map(function (x) { return x.id; }), po: S.room.posterOrder, aff: S.octopus.affinity, vis: S.octopus.visits, notes: Object.keys(S.notes).sort(), cn: S.curiosityNotes.length, n: S.trips.length, kind: t.kind, st: t.status, rc: t.receipt, poster: t.poster, sum: t.summary }); }
    var rows = Array.prototype.map.call(document.querySelectorAll('#log .lrow'), function (r) { return r.textContent; }).filter(function (x) { return /네가 없는 동안/.test(x); });
    return { app: k(APP.state), store: k(JSON.parse(localStorage.getItem('ppolppol_v2'))), rows: rows, running: APP.state.trips.some(function (x) { return x.status === 'running'; }) }; };
  await pg.evaluate(function () { window.__logTrace = []; });   /* 12-11 진단: 불러온 뒤 기록 줄을 다시 그린 길 */
  var i64 = await pg.evaluate(function (t) { return APP.importJSON(t); }, F64); await tick(pg, 1); await tick(B64.page, 1);
  var z32 = await R5(pg), k64 = await pg.evaluate(KEY64, x64[0]), kb64 = await B64.page.evaluate(KEY64, x64[0]);
  var trace64 = await pg.evaluate(function () { var t = window.__logTrace || []; window.__logTrace = null; return t; }), rows64 = await pg.evaluate(function () { return Array.prototype.map.call(document.querySelectorAll('#log .lrow'), function (r) { return r.textContent.slice(0, 40); }); }), kind64 = await pg.evaluate(function (id) { var t = APP.state.trips.filter(function (x) { return x.id === id; })[0] || {}; return { kind: t.kind, status: t.status, fb: !!t.fallback, ev: (t.events || []).length }; }, x64[0]);
  var C64 = await open(Object.assign({}, CB, { rec: JSON.parse(F64) }));   /* 같은 파일로 부팅 (새로고침이 하는 그대로) */
  await tick(C64.page, 5, function () { return !APP.state.trips.some(function (x) { return x.status === 'running'; }); }); var kc64 = await C64.page.evaluate(KEY64, x64[0]), kindC64 = await C64.page.evaluate(function (id) { var t = APP.state.trips.filter(function (x) { return x.id === id; })[0] || {}; return { kind: t.kind, status: t.status, fb: !!t.fallback, ev: (t.events || []).length, rows: Array.prototype.map.call(document.querySelectorAll('#log .lrow'), function (r) { return r.textContent.slice(0, 30); }) }; }, x64[0]); await C64.ctx.close();
  console.log('   차례 동안 내보낸 파일 불러오기:', J5(z32), '줄', JSON.stringify(k64.rows), '· 부팅과 같음', k64.app === kc64.app, '· 다른 탭', kb64.app === k64.app);
  console.log('   (12-11 진단) 5-12 조건:', JSON.stringify({ x: x64.length, e: e64.done, i: !!i64, run: k64.running, rows: k64.rows, boot: kc64.rows, store: k64.store === k64.app, bApp: kb64.app === k64.app, bStore: kb64.store === k64.app, bRun: kb64.running, z: [z32.phase, !!z32.rest, z32.an] }));
  if (k64.rows.length !== 1) console.log('   (12-11 진단) 불러온 탭 기록 다시 그림:', JSON.stringify(trace64), '· 행', JSON.stringify(rows64), '· 차례', JSON.stringify(kind64), '· 부팅 탭', JSON.stringify(kindC64));
  ok(x64.length === 1 && e64.done && i64 && !k64.running && JSON.parse(k64.app).st === 'done' && k64.rows.length === 1 && k64.rows[0] === kc64.rows[0] && k64.app === kc64.app && k64.store === k64.app && kb64.app === k64.app && kb64.store === k64.app && !kb64.running && z32.phase === 'awake' && z32.rest && z32.an === 'blanket',
    '차례 동안 내보낸 파일을 불러오면 그 차례를 부팅처럼 지금 데려온다 (같은 한 줄 «' + k64.rows[0] + '» · 반영 한 번 — 부팅 · 저장소 · 다른 탭이 같은 수) ' + JSON.stringify(JSON.parse(k64.app), ['inv', 'days', 'lantern', 'kind', 'st']));
  var h64 = await homeTurn(pg), l64 = await tick(pg, 150, function () { return APP.oct.state === 'sleep' && !APP.rest; }, null, 1, 0.5), z33 = await R5(pg);
  ok(h64 && l64.done && z33.st === 'sleep' && z33.an === 'blanket' && z33.phase === 'nap' && !z33.running, '그 뒤 다음 차례가 끝나면 틈 뒤 담요에서 눕는다 (' + J5(z33) + ')');
  reportErrors(bag, 'Z-5k'); await A.ctx.close();
  /* 5-13. 11-14: 위층에 따라 와 있는 동안 전체 초기화 → 새 문어는 다락 창가 (다락 자리 좌표로 위층 방 안에 서지 않는다) · 이름 창 그대로 · 이름을 지은 뒤 다시 오르면 따라 온다 */
  A = await open({ awake: AW, rec: REC(4) }); pg = A.page;
  var u65 = await stair(pg, true), z34 = await R5(pg);
  await pg.evaluate(function () { APP.openSettings(); var r = document.getElementById('set-reset'); r.click(); r.click(); }); await tick(pg, 1);   /* 두 번 눌러 지운다 */
  var z35 = await R5(pg), w35 = await pg.evaluate(function () { var at = APP.scene.motion().gait.at, w = APP.scene.anchors.window; return { d: +Math.hypot(at[0] - w[0], at[2] - w[2]).toFixed(4), dlg: document.getElementById('name-dialog').open, name: APP.state.octopus.name, desc: document.getElementById('scene-desc').textContent }; });
  await pg.evaluate(function () { document.getElementById('name-in').value = '새문어'; document.querySelector('#name-form button[type=submit]').click(); });
  await tick(pg, 2, function () { return !APP.goResting; });
  var nm65 = await pg.evaluate(function () { return { name: APP.state.octopus.name, dlg: document.getElementById('name-dialog').open }; });
  var d65 = await stair(pg, false), u66 = await stair(pg, true), z36 = await R5(pg);
  console.log('   위층에서 전체 초기화:', J5(z34), '→', J5(z35), JSON.stringify(w35), '→ 이름', JSON.stringify(nm65), '→ 다시 오름', J5(z36));
  ok(u65 && z34.up && !z35.up && z35.room === 'loft' && z35.st === 'idle' && z35.an === 'window' && w35.d < 0.01 && w35.dlg && !w35.name && /아래층/.test(w35.desc) && nm65.name === '새문어' && !nm65.dlg && d65 && u66 && z36.up,
    '위층에 따라 와 있는 동안 전체 초기화: 새 문어는 다락 창가 (거리 ' + w35.d + ') · 이름 창 · 이름 뒤 다시 오르면 따라 온다');
  reportErrors(bag, 'Z-5l'); await A.ctx.close();
  }
  /* 6. 11-15 가구 모드 (망치 단추): 문어 · 캐릭터 숨김 · 기본 각도 · 끌면 칸에 딱딱 (뗀 자리 그대로) · 못 놓는 곳은 빨강 → 끌기 전 자리 · 돌리기 90° · 작게/크게 0.1 (0.7~1.5 끝에서 멈춤) ·
        겹치면 안 바뀜 · 취소 = 연 때 그대로 · 저장하기 = 같은 모양 · 옛 15° / 0.85 배치는 그대로 · 양초는 상자 뚜껑 위 · 문어 자리는 가구 밖 · 문어 길은 가구를 돈다 · 문어가 나가면 저장하고 닫힘 */
  if (ZP.indexOf('6') >= 0) {
  var LAY6 = { sofa: [-1.9, 1.75, 15, 0.85], crate: [2, -0.75, 45, 0.85] };   /* 옛 슬라이더 배치 (15° · 45° · 0.05 칸 크기) */
  var R6 = REC(5); R6.room.layout = JSON.parse(JSON.stringify(LAY6));
  A = await open({ rec: R6 }); pg = A.page;
  var L6 = function () { return pg.evaluate(function () { return APP.scene.layout(); }); };
  var lay0 = await L6();
  ok(lay0.sofa[2] === 15 && lay0.sofa[3] === 0.85 && Math.abs(lay0.sofa[1] - 1.75) < 1e-6 && lay0.crate[2] === 45 && lay0.crate[3] === 0.85, '옛 배치 (15° · 45° · 0.85) 를 그대로 읽는다 (칸에 다시 맞추지 않는다) ' + JSON.stringify(lay0));
  /* 두 손가락 비틀기로 각도를 바꿔 둔 뒤 (지금 손짓이 각도를 바꾸면) 모드를 열면 기본 각도 */
  var cdp6 = await A.ctx.newCDPSession(pg), T6 = function (type, pts) { return cdp6.send('Input.dispatchTouchEvent', { type: type, touchPoints: pts }); };
  async function fingers(from, to, n) { var at = function (k) { return from.map(function (p, i) { return { x: p[0] + (to[i][0] - p[0]) * k, y: p[1] + (to[i][1] - p[1]) * k, id: i }; }); }; await T6('touchStart', at(0)); for (var i = 1; i <= n; i++) await T6('touchMove', at(i / n)); }
  var tw = function (a) { var t = a * Math.PI / 180; return [[180 + 70 * Math.cos(t), 420 + 70 * Math.sin(t)], [180 - 70 * Math.cos(t), 420 - 70 * Math.sin(t)]]; };
  await fingers(tw(0), tw(40), 16); await T6('touchEnd', []); await tick(pg, 0.3);
  var y6 = await pg.evaluate(function () { return APP.scene.furnLook().yaw; });
  await pg.evaluate(function () { APP.scene.jumpTo('window'); APP.oct.anchor = 'window'; APP.scene.setLayout({ crate: [0.5, -0.75, 45, 0.85] }); });   /* 끌어 볼 빈 바닥 (저장은 안 한다 — 저장값은 LAY6 그대로) */
  var lay1 = await L6();
  await tap(pg, 'btn-furn'); await tick(pg, 0.3);
  var o6 = await pg.evaluate(function () { var l = APP.scene.furnLook(), st = document.getElementById('stick'); return { on: document.documentElement.classList.contains('furn-on'), oct: l.oct, pl: l.pl, yaw: l.yaw, zoom: l.zoom, stick: !st || st.hidden || getComputedStyle(st).display === 'none' || getComputedStyle(st).visibility === 'hidden', go: getComputedStyle(document.getElementById('invite')).visibility, hint: !document.getElementById('furn-hint').hidden, hand: !document.getElementById('furn-hand').hidden, ed: APP.scene.furnEditing() }; });
  ok(o6.on && !o6.oct && !o6.pl && o6.yaw === 0 && o6.zoom <= 1 && o6.stick && o6.go === 'hidden' && o6.hint && o6.hand && o6.ed && !o6.ed.id, '망치 → 가구 모드: 문어 · 캐릭터 · 스틱 · 큰 버튼 숨김 · 기본 각도 (비튼 각도 ' + (y6 * 180 / Math.PI).toFixed(0) + '° → 0) · 바닥 다 보이게 ' + o6.zoom.toFixed(3) + '× · 안내 한 줄 ' + JSON.stringify(o6));
  var gr6 = await pg.evaluate(function () { return APP.goRoom('loft'); });
  ok(!gr6.ok && gr6.reason === 'furn', '모드 중엔 방을 옮기지 않는다 ' + JSON.stringify(gr6));
  /* 끌기 (진짜 손가락): 상자를 왼쪽 아래로 → 손가락 밑 칸에 딱딱 · 떼면 보이던 자리 그대로 */
  async function rect6(id) { return pg.evaluate(function (id) { var ui = document.getElementById('furn-ui').getBoundingClientRect(), s = APP.scene.furnEditing().id; APP.scene.furnSelect(id); var r = APP.scene.furnSelRect(); APP.scene.furnSelect(s); return { x: ui.left + (r.l + r.r) / 2, y: ui.top + r.b - 10, cx: ui.left + (r.l + r.r) / 2, cy: ui.top + (r.t + r.b) / 2, r: r }; }, id); }
  var c6 = await rect6('crate');
  await fingers([[c6.x, c6.y]], [[c6.x - 30, c6.y + 12]], 14); await tick(pg, 0.1);
  var m6 = await pg.evaluate(function () { return { ed: APP.scene.furnEditing(), at: APP.scene.layout().crate, r: APP.scene.furnSelRect(), look: APP.scene.furnLook(), pan: APP.scene.pan() }; });
  await T6('touchEnd', []); await tick(pg, 0.2);
  var a6 = await pg.evaluate(function () { return { pan: APP.scene.pan(), ed: APP.scene.furnEditing(), at: APP.scene.layout().crate, r: APP.scene.furnSelRect(), row: !document.getElementById('furn-turn').disabled && document.getElementById('furn-meter').getAttribute('data-step') === String(Math.round((APP.scene.furnEditing().scale - 0.7) * 10) + 1),   /* 11-15 (UI 점검): 아래 한 판 — 고르면 단추가 켜지고 눈금이 지금 단계 */ hint: !document.getElementById('furn-hint').hidden }; });
  var onGrid = function (v, lim) { return Math.abs(v / 0.25 - Math.round(v / 0.25)) < 1e-6 || lim; };
  ok(m6.ed.dragging && !m6.ed.bad && m6.look.sel && !m6.look.nope && (m6.at[0] !== lay1.crate[0] || m6.at[1] !== lay1.crate[1]) && onGrid(m6.at[0]) && onGrid(m6.at[1]) && a6.at[0] === m6.at[0] && a6.at[1] === m6.at[1] && Math.abs(a6.r.l - m6.r.l) <= 1 && Math.abs(a6.r.t - m6.r.t) <= 1 && a6.ed.id === 'crate' && !a6.ed.dragging && a6.row && !a6.hint,
    '끌면 0.25 m 칸에 딱딱 (' + m6.at.slice(0, 2) + ') ' + JSON.stringify([m6.at, a6.at]) + ' · 떼도 그 자리 (튐 없음, 화면 ' + (a6.r.l - m6.r.l) + ',' + (a6.r.t - m6.r.t) + ' px) · 고른 채 단추 줄 · 안내는 걷힘');
  /* 못 놓는 곳: 상자를 소파 위로 → 흰 테 굵게 (11-15 검증 U-2: 빨강은 바닥 · 소파에 묻혔다) · 떼면 끌기 전 자리 */
  var c6b = await rect6('crate'), s6 = await rect6('sofa'), before6 = await L6();
  await fingers([[c6b.x, c6b.y]], [[s6.cx, s6.cy]], 20); await tick(pg, 0.1);
  var r6 = await pg.evaluate(function () { return { ed: APP.scene.furnEditing(), look: APP.scene.furnLook(), at: APP.scene.layout().crate }; });
  await T6('touchEnd', []); await tick(pg, 0.2);
  var r6b = (await L6()).crate;
  ok(r6.ed.bad && r6.look.nope && r6b[0] === before6.crate[0] && r6b[1] === before6.crate[1], '소파 위로 끌면 흰 테 굵게 (' + r6.at.slice(0, 2) + ') · 떼면 끌기 전 자리로 ' + JSON.stringify([before6.crate, r6b]));
  /* 빈 바닥 한 손가락 = 밀기 (가구는 그대로) */
  var p6 = await pg.evaluate(function () { return APP.scene.pan(); }), lp6 = await L6();
  await fingers([[60, 520]], [[110, 480]], 8); await tick(pg, 0.1);   /* 11-15: 아래 한 판이 높아져 (단추 줄 + 가구 줄) 바닥은 그 위 */
  var p6b = await pg.evaluate(function () { return { pan: APP.scene.pan(), ed: APP.scene.furnEditing() }; }); await T6('touchEnd', []); await tick(pg, 0.5);
  ok(JSON.stringify(await L6()) === JSON.stringify(lp6) && !p6b.ed.dragging && JSON.stringify(p6b.pan) !== JSON.stringify(p6), '빈 바닥에서 끌면 화면이 밀리고 가구는 안 움직인다 ' + JSON.stringify([p6, p6b.pan]));
  /* 단추 줄: 돌리기 90° · 작게/크게 0.1 · 끝에서 멈춤 (단추 꺼짐) */
  async function btn6(id) { await pg.evaluate(function (id) { document.getElementById(id).click(); }, id); await tick(pg, 0.1); return pg.evaluate(function () { var e = APP.scene.furnEditing(); return { rot: e.rot, sc: e.scale, small: document.getElementById('furn-small').disabled, big: document.getElementById('furn-big').disabled }; }); }
  var t6 = await btn6('furn-turn'), sc6 = [];
  await pg.evaluate(function () { APP.scene.setLayout({ crate: [0.75, -0.5, 135, 0.85] }); APP.scene.furnSelect('crate'); });   /* 1.5 까지 키울 빈 자리 */
  for (var k6 = 0; k6 < 3; k6++) sc6.push(await btn6('furn-small'));
  ok(t6.rot === 135 && sc6[0].sc === 0.75 && sc6[1].sc === 0.7 && sc6[1].small && sc6[2].sc === 0.7, '돌리기 = 90° (45 → ' + t6.rot + ') · 작게 = 0.1 씩, 0.7 에서 멈추고 단추가 꺼진다 ' + JSON.stringify(sc6.map(function (x) { return x.sc; })));
  var bg6 = []; for (k6 = 0; k6 < 9; k6++) bg6.push((await btn6('furn-big')).sc);
  var bl6 = await pg.evaluate(function () { return document.getElementById('furn-big').disabled; });
  ok(bg6[0] === 0.8 && bg6.indexOf(1.5) >= 0 && bg6[bg6.length - 1] === 1.5 && bl6, '크게 = 0.1 씩, 1.5 에서 멈추고 단추가 꺼진다 ' + JSON.stringify(bg6));
  /* 겹치면 안 바뀐다: 소파를 상자 바로 옆에 두고 상자를 키운다 */
  var ov6 = await pg.evaluate(function () {
    var sc = APP.scene; sc.setLayout({ crate: [2, -0.75, 0, 1], sofa: [1, -0.75, 0, 1] }); sc.furnSelect('crate');
    var a = sc.furnScale(1), s1 = sc.furnEditing().scale, b = sc.furnScale(1), s2 = sc.furnEditing().scale; return { a: a, b: b, s1: s1, s2: s2 };
  });
  ok(ov6.a && ov6.s1 === 1.1 && !ov6.b && ov6.s2 === 1.1, '키우면 소파와 겹칠 때는 안 바뀐다 ' + JSON.stringify(ov6));
  /* 취소 = 연 때 그대로 */
  await pg.evaluate(function () { document.getElementById('furn-x').click(); }); await tick(pg, 0.3);
  var x6 = await pg.evaluate(function () { var l = APP.scene.furnLook(); return { lay: APP.scene.layout(), on: document.documentElement.classList.contains('furn-on'), oct: l.oct, pl: l.pl, zoom: l.zoom, saved: APP.state.room.layout }; });
  ok(JSON.stringify(x6.lay) === JSON.stringify(lay1) && !x6.on && x6.oct && x6.pl && x6.zoom === 1 && JSON.stringify(x6.saved) === JSON.stringify(LAY6), '취소 = 연 때 그대로 (저장도 그대로) · 문어 · 캐릭터 다시 보임 · 1× ' + JSON.stringify(x6.lay));
  /* 저장하기: 옮긴 가구만 같은 모양으로 · 안 건드린 소파는 옛 값 그대로 */
  await tap(pg, 'btn-furn'); await tick(pg, 0.3);
  var c6c = await rect6('crate');
  await fingers([[c6c.x, c6c.y]], [[c6c.x - 30, c6c.y + 12]], 12); await T6('touchEnd', []); await tick(pg, 0.2);
  var mv6 = (await L6()).crate;
  await pg.evaluate(function () { document.getElementById('furn-ok').click(); }); await tick(pg, 0.3);
  var sv6 = await pg.evaluate(function () { return { saved: APP.state.room.layout, disk: JSON.parse(localStorage.getItem('ppolppol_v2')).room.layout, on: document.documentElement.classList.contains('furn-on') }; });
  ok(!sv6.on && JSON.stringify(sv6.saved.sofa) === JSON.stringify(LAY6.sofa) && Array.isArray(sv6.saved.crate) && sv6.saved.crate.length === 4 && sv6.saved.crate.every(function (v) { return typeof v === 'number'; }) && sv6.saved.crate[0] === mv6[0] && sv6.saved.crate[1] === mv6[1] && sv6.saved.crate[2] === 45 && sv6.saved.crate[3] === 0.85 && JSON.stringify(sv6.disk) === JSON.stringify(sv6.saved),
    '저장하기: 옮긴 상자만 [x, z, rot, scale] 로 (' + JSON.stringify(sv6.saved.crate) + ') · 소파는 옛 값 그대로 · 디스크와 같다');
  /* 양초: 상자 뚜껑 위 (0.7 · 1.0 · 1.5 × 0 · 90 · 180 · 270°) — 자리 · 높이 · 돌림 · 크기 · 빛 */
  var cd6 = await pg.evaluate(function () {
    var sc = APP.scene, bad = [], n = 0;
    [0.7, 1, 1.5].forEach(function (s) { [0, 90, 180, 270].forEach(function (r) {
      sc.setLayout({ crate: [1.5, 0.5, r, s] }); var f = sc.furnFoot('crate'), c = sc.furnCandle(), t = r * Math.PI / 180, dx = c.x - f.x, dz = c.z - f.z;
      var lx = (dx * Math.cos(t) - dz * Math.sin(t)) / s, lz = (dx * Math.sin(t) + dz * Math.cos(t)) / s; n++;
      if (Math.abs(lx - 0.05) > 1e-3 || Math.abs(lz + 0.05) > 1e-3 || Math.abs(c.y - 0.72 * s) > 1e-3 || Math.abs(c.sc - s) > 1e-6 || Math.abs(c.ry - t) > 1e-6 || Math.abs(c.lx - c.x) > 1e-6 || Math.abs(c.ly - c.y - 0.43 * s) > 1e-3) bad.push([s, r, lx, lz, c.y]);
    }); });
    sc.setLayout(APP.state.room.layout); return { n: n, bad: bad };
  });
  ok(cd6.n === 12 && !cd6.bad.length, '양초는 상자 뚜껑 위 · 상자와 같이 돌고 커진다 (12 가지) ' + JSON.stringify(cd6.bad));
  /* 문어 자리: 어느 배치에서도 소파 · 상자 발자국(+ 문어 몸 0.42) 밖 · 가구 값은 안 바뀐다 */
  var sp6 = await pg.evaluate(function () {
    var sc = APP.scene, bad = [], cases = [{ sofa: [0, 0.2, 0, 1.5] }, { sofa: [-0.65, 1.0, 90, 1.5], crate: [-1.9, -1.0, 0, 1.5] }, { crate: [-0.65, 1.5, 0, 0.7] }, { sofa: [1.25, -1.0, 45, 1.3], crate: [-1.8, 0.4, 90, 1.2] }];
    cases.forEach(function (c, i) {
      sc.setLayout(c); var lay = sc.layout();
      Object.keys(c).forEach(function (id) { if (Math.abs(lay[id][2] - c[id][2]) > 1e-6 || Math.abs(lay[id][3] - c[id][3]) > 1e-6) bad.push(['moved', i, id]); });
      ['crate', 'blanket', 'center', 'window', 'door', 'board'].forEach(function (k) { var p = sc.octSpot(k); ['sofa', 'crate'].forEach(function (id) { var f = sc.furnFoot(id), dx = Math.max(Math.abs(p[0] - f.x) - f.hw, 0), dz = Math.max(Math.abs(p[1] - f.z) - f.hd, 0); if (dx < 0.42 - 1e-6 && dz < 0.42 - 1e-6) bad.push([i, k, id, p]); }); });
    });
    return bad;
  });
  ok(!sp6.length, '문어 자리 (상자 옆 · 담요 · 가운데 · 창가 · 문 · 보드) 는 어느 배치에서도 소파 · 상자 + 문어 몸 밖 (가구 값은 그대로) ' + JSON.stringify(sp6));
  /* 문어 길: 소파를 가운데에 두고 창가 → 문 앞으로 걸으면 소파를 돌아간다 */
  await pg.evaluate(function () { APP.scene.setLayout({ sofa: [0.25, -0.5, 0, 1.5] }); APP.scene.jumpTo('window'); window.__w6 = []; window.__zEach = function () { var m = APP.scene.motion(); window.__w6.push(m.gait.at); }; APP.scene.moveTo('door'); });
  var wk6 = await tick(pg, 12, function () { return !APP.scene.motion().gait.moving && window.__w6.length > 5; });
  var wb6 = await pg.evaluate(function () { window.__zEach = null; var f = APP.scene.furnFoot('sofa'), n = 0; window.__w6.forEach(function (p) { if (Math.abs(p[0] - f.x) < f.hw + 0.2 && Math.abs(p[2] - f.z) < f.hd + 0.2) n++; }); var e = window.__w6[window.__w6.length - 1], d = APP.scene.octSpot('door'); return { n: n, frames: window.__w6.length, end: e, door: d }; });
  ok(wk6.done && wb6.n === 0 && Math.hypot(wb6.end[0] - wb6.door[0], wb6.end[2] - wb6.door[1]) < 0.05, '문어 길은 가운데 소파를 돌아간다 (소파 속 프레임 ' + wb6.n + ' / ' + wb6.frames + ') · 문 앞 도착');
  await pg.evaluate(function () { APP.scene.setLayout(APP.state.room.layout); });
  /* 담요에서 자던 문어: 담요를 옮기고 저장하면 새 담요 자리에 */
  await pg.evaluate(function () { APP.scene.jumpTo('blanket'); APP.oct.anchor = 'blanket'; });
  await tap(pg, 'btn-furn'); await tick(pg, 0.3);
  var bk6 = await rect6('blanket');
  await fingers([[bk6.cx, bk6.cy]], [[bk6.cx + 40, bk6.cy - 50]], 12); await T6('touchEnd', []); await tick(pg, 0.2);
  var bm6 = await pg.evaluate(function () { return APP.scene.furnEditing(); });
  await pg.evaluate(function () { document.getElementById('furn-ok').click(); }); await tick(pg, 0.3);
  var bw6 = await pg.evaluate(function () { var f = APP.scene.furnFoot('blanket'), m = APP.scene.motion(); return { at: m.gait.at, bed: APP.scene.octSpot('blanket'), f: f, oct: APP.scene.furnLook().oct }; });
  ok(bm6.id === 'blanket' && Math.hypot(bw6.at[0] - bw6.bed[0], bw6.at[2] - bw6.bed[1]) < 0.02 && Math.abs(bw6.bed[0] - bw6.f.x) < 1e-6 && bw6.oct, '담요에 있던 문어는 저장 뒤 담요의 새 자리에 ' + JSON.stringify(bw6));
  /* (검증 11-15) 걷던 문어: 모드를 열면 도착해 있고, 그 자리엔 가구를 못 놓는다 · 소파를 담요 옆에서 돌리면 가까운 빈 칸으로 비켜 돈다 · 문어 자리 동그라미 */
  await pg.evaluate(function () { APP.scene.setLayout(APP.state.room.layout); APP.scene.jumpTo('window'); APP.oct.anchor = 'board'; APP.scene.moveTo('board'); });
  await tick(pg, 0.2); await tap(pg, 'btn-furn'); await tick(pg, 0.2);
  var wv6 = await pg.evaluate(function () { var m = APP.scene.motion(), b = APP.scene.octSpot('board'); APP.scene.furnSelect('sofa'); var r = APP.scene.furnRotate(), e = APP.scene.furnEditing(); return { moving: m.gait.moving, d: Math.hypot(m.gait.at[0] - b[0], m.gait.at[2] - b[1]), here: APP.scene.furnDragTest('crate', b[0], b[1]), turn: r, rot: e.rot }; });
  await pg.evaluate(function () { document.getElementById('furn-x').click(); }); await tick(pg, 0.2);
  ok(!wv6.moving && wv6.d < 0.05 && !wv6.here && wv6.turn && wv6.rot === 105, '걷던 문어는 모드를 열 때 도착 (그 자리엔 가구 못 놓음) · 담요 옆 소파도 돌아간다 (15 → ' + wv6.rot + ') ' + JSON.stringify(wv6));
  /* 11-15 (UI 점검 · 주인 답): 아래 한 판 (단추 줄이 가구 줄에 틈 없이) · 보이는 글자 0 · 가짜 굵게 없음 · 막히면 방 안 고른 가구 테가 흰색 굵게 깜빡 */
  await tap(pg, 'btn-furn'); await tick(pg, 0.3);
  var ui6 = await pg.evaluate(FURN_LOOK);
  ok(ui6.pics && ui6.gap === 0 && !ui6.words.length && !ui6.titles.length && !ui6.bold.length && ui6.meter === '0' && ui6.off, '가구 모드 아래 한 판: 단추 줄 밑 = 가구 줄 위 (틈 ' + ui6.gap + 'px) · 보이는 글자 없음 ' + JSON.stringify(ui6.words) + ' · 올리면 뜨는 글 (title) 없음 ' + JSON.stringify(ui6.titles) + ' · 가짜 굵게 없음 ' + JSON.stringify(ui6.bold) + ' · 고른 것 없으면 단추 꺼짐 · 눈금 빈칸');
  var np6 = await pg.evaluate(function () { var sc = APP.scene; sc.setLayout({ crate: [2, -0.75, 0, 1], sofa: [1, -0.75, 0, 1] }); sc.furnSelect('crate'); sc.furnScale(1); var ok1 = sc.furnScale(1); return { ok: ok1, step: document.getElementById('furn-meter').getAttribute('data-step') }; });
  await tick(pg, 0.05); var np6a = await pg.evaluate(function () { return APP.scene.furnLook().nope; });
  await tick(pg, 0.6); var np6b = await pg.evaluate(function () { return APP.scene.furnLook().nope; });
  ok(!np6.ok && np6.step === '5' && np6a && !np6b, '키우기가 막히면 고른 상자 테가 잠깐 흰색 굵게 (' + np6a + ' → 0.6 s 뒤 ' + np6b + ') · 눈금은 지금 단계 (1.1 = 9칸 중 ' + np6.step + ')');
  await pg.evaluate(function () { document.getElementById('furn-x').click(); }); await tick(pg, 0.3);
  /* 문어가 나가면 (출발 의식) 모드는 저장하고 닫힌다 */
  await tap(pg, 'btn-furn'); await tick(pg, 0.3);
  var c6d = await rect6('crate');
  await fingers([[c6d.x, c6d.y]], [[c6d.x + 40, c6d.y + 40]], 12); await T6('touchEnd', []); await tick(pg, 0.2);
  var mv6d = (await L6()).crate;
  await pg.evaluate(function () { APP.scene.departCeremony(); }); await tick(pg, 0.3);
  var dp6 = await pg.evaluate(function () { return { on: document.documentElement.classList.contains('furn-on'), ui: !document.getElementById('furn-ui').hidden, saved: APP.state.room.layout.crate, cer: APP.scene.ceremony() }; });
  ok(!dp6.on && !dp6.ui && dp6.cer === 'depart' && dp6.saved[0] === mv6d[0] && dp6.saved[1] === mv6d[1], '모드 중 문어가 나가면 저장하고 닫힌다 ' + JSON.stringify(dp6));
  await cdp6.detach();
  reportErrors(bag, 'Z-6'); await A.ctx.close();
  /* 11-15 (UI 점검): 폰 배율 — 360x740 @3 (밝음) · 412x915 @2.625 (어두움) · 320x568 @2: 한 판 · 글자 0 · 그림 대비 3:1 이상 (예전 어두운 테마 1.1:1) · 가짜 굵게 없음 */
  for (var ph6 of [{ w: 360, h: 740, dpr: 3 }, { w: 412, h: 915, dpr: 2.625, dark: true }, { w: 320, h: 568, dpr: 2 }]) {
    A = await open({ rec: REC(5), w: ph6.w, h: ph6.h, dpr: ph6.dpr, dark: ph6.dark }); pg = A.page;
    await tap(pg, 'btn-furn'); await tick(pg, 0.3); await pg.evaluate(function () { APP.scene.furnSelect('sofa'); }); await tick(pg, 0.1);
    var q6 = await pg.evaluate(FURN_LOOK), tag6 = ph6.w + 'x' + ph6.h + ' @' + ph6.dpr + (ph6.dark ? ' 어두움' : '');
    ok(q6.gap === 0 && !q6.words.length && !q6.bold.length && q6.minCon >= 3 && q6.meter === '4', tag6 + ': 한 판 (틈 ' + q6.gap + ') · 글자 없음 ' + JSON.stringify(q6.words) + ' · 그림 대비 최소 ' + q6.minCon.toFixed(2) + ':1 · 굵게 ' + JSON.stringify(q6.bold) + ' · 눈금 ' + q6.meter);
    await pg.screenshot({ path: path.join(SHOTS, 'z6-furn-' + ph6.w + (ph6.dark ? 'd' : '') + '.png') });
    reportErrors(bag, 'Z-6 ' + tag6); await A.ctx.close();
  }
  }
}

/* X. 바깥 텃밭 (검증 11-11): 흙 · 심은 것을 톡 하면 그 칸 (세 크기 · 칸마다 흙 격자 · 진짜 손가락) · 울타리 자리에 선 문어를 톡 하면 밭이 아니라 문어 ·
   키보드(단추 · Enter · 링이 제 칸 위) · 단추 이름(칸 · 든 것 · 누르면 할 일, 바뀔 때마다) · 2D 에선 '밭을 바로 톡' 글이 없다 · 모르는 꽃 색이어도 살림이 열리고 물 · 거두기 ·
   다른 탭 · 불러오기 · 전체 초기화 뒤 꼬리표 · 점 · 열린 살림 · 재봉틀 시트 · 바깥 밭 · 씨앗이 보인다(칸 상자 안 픽셀 차) · 울타리가 밭 밖 · 심은 것 지오메트리가 버릴 목록에 (늘지 않게) */
async function scenarioGarden(browser) {
  console.log('\n== X. 마당 텃밭 (11-15: 바깥 → 마당): 톡한 칸 · 바깥엔 밭 없음 · 키보드 · 단추 이름 · 2D 글 · 모르는 색 · 다른 탭 · 불러오기 · 초기화 · 씨앗 그림 · 울타리');
  var O = 'http://ppolppol.example', bag = []; bag.ignored = [];
  var RED = '#e8463c', BORN = 1762600000000, DAY = '2026-11-11', NEXT = '2026-11-12', WK = '2026-11-09';
  var WAIT = +process.env.SMOKE_WAIT || 180000;   /* '그 상태가 될 때까지' 의 넉넉한 끝 (검사가 아니다) */
  var WEEK5 = { key: WK, q: [{ id: 'ask', n: 2, rr: 0 }, { id: 'run', n: 1, rr: 0 }, { id: 'water', n: 2, rr: 0 }, { id: 'plant', n: 1, rr: 0 }, { id: 'harvest', n: 1, rr: 0 }, { id: 'furn', n: 0, rr: 0 }, { id: 'loft', n: 0, rr: 0 }], claimed: false };
  function USER(o) { return Object.assign({ shells: 10, seeds: 60, dyes: {}, days: [DAY], earned: [], garden: [null, null, null], giftDay: DAY }, o || {}); }
  function REC(user) {
    var r = { v: 2, octopus: { name: '뚜루', born: BORN, trips: 0, invites: 3, days: ['2026-11-06', '2026-11-07', '2026-11-08'], affinity: {}, visits: {}, state: 'idle', color: RED,
      colors: [{ at: BORN, date: '2026-11-06', color: RED, how: 'first', by: 'player' }] }, room: { lantern: 3, souvenirs: [], posterOrder: [] }, trips: [], notes: {}, curiosityNotes: [], salon: { asks: [] },
      settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: RED, flipped: false, pixelFont: true, albumSeen: 0 } };
    if (user) r.user = user;
    return r;
  }
  /* 기록은 문맥에 한 번만 심는다 (둘째 탭엔 그대로) · 날짜 훅 · 낮 맑음 (그림 비교가 시각 · 날씨에 흔들리지 않게) · 장면 위치는 장면의 투영으로 (__xp: 월드 → 클라이언트 px) */
  async function ctxOf(o) {
    var ctx = await browser.newContext({ viewport: { width: o.w || 360, height: o.h || 740 }, deviceScaleFactor: 1, locale: 'ko-KR', colorScheme: 'light', hasTouch: true, isMobile: true });
    await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
    await ctx.addInitScript({ content: "if (!localStorage.getItem('__x_seed')) { localStorage.setItem('__x_seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(o.rec)) + '); } ' +
      "window.__ppolTest = { today: sessionStorage.getItem('__x_day') || '" + DAY + "' }; window.__ppolLook = { hour: 13, weather: 'clear' };" +
      "window.__xp = function (w) { var s = APP.scene.spotRect('plot0') || APP.scene.spotRect('plot1') || APP.scene.spotRect('plot2'), q = APP.scene.screenOf(w[0], w[1], w[2]); return [s.client.x - s.x + q.x, s.client.y - s.y + q.y]; };" });
    return ctx;
  }
  async function tab(ctx, q) {
    var page = await ctx.newPage(); watchErrors(page, bag);
    page.setDefaultNavigationTimeout(WAIT);
    if (useStubs) { await page.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') }); if (haveReal) await page.route(/\/js\/(world|brain)\.js$/, function (route) { return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed by tools/smoke.js */' }); }); }
    await routeWiki(page, 'ok'); await routeRepo(page, O);
    await page.goto(O + '/index.html?dev=0' + (q || ''));
    await page.waitForSelector('#btn-go:not(.away)', { timeout: WAIT });
    return page;
  }
  /* 11-15: 밭은 마당에 — 마당 문으로 나가 밭 단추 셋이 올라올 때까지 (함께한 날 3 → 세 칸) */
  async function outside(pg) {
    await pg.waitForFunction(function () { return !APP.goResting; }, null, { timeout: WAIT });
    await pg.evaluate(function () { return APP.goRoom('yard'); });
    await pg.waitForFunction(function () { return APP.scene.view() === 'yard' && [0, 1, 2].every(function (i) { return !document.getElementById('btn-plot' + i).hidden; }); }, null, { timeout: WAIT });
  }
  function frames(pg) { return pg.evaluate(function () { return new Promise(function (res) { var n = 0; (function f() { if (++n > 6) res(); else requestAnimationFrame(f); })(); }); }); }
  function planted(pg) { return pg.waitForFunction(function () { var g = APP.state.user.garden, i = [0, 1, 2].filter(function (k) { return !!g[k]; }); return i.length ? i.join('+') : false; }, null, { timeout: 20000, polling: 50 }).then(function (h) { return h.jsonValue(); }, function () { return 'none'; }); }
  function sceneG(pg) { return pg.evaluate(function () { return APP.scene.garden().map(function (g) { return g ? g.water : null; }); }); }
  function labels(pg) { return pg.evaluate(function () { return [0, 1, 2].map(function (i) { return document.getElementById('btn-plot' + i).getAttribute('aria-label'); }); }); }
  function sheetLabels(pg) { return pg.evaluate(function () { var sh = document.getElementById('bag-sheet'); if (!sh.open) document.getElementById('btn-bag').click(); var o = [].map.call(document.querySelectorAll('#bag-body .bag-plot'), function (b) { return b.getAttribute('aria-label'); }); document.getElementById('bag-close').click(); return o; }); }

  /* 1. 세 크기: 흙 격자 (칸마다 7×7) · 씨앗 · 새싹 · 꽃을 톡 → 그 칸 · 진짜 손가락 톡 (가운데 · 네 모서리) */
  for (var vp of [[320, 568], [360, 740], [412, 915]]) {
    var tag = vp.join('x'), c1 = await ctxOf({ w: vp[0], h: vp[1], rec: REC(USER()) }), p1 = await tab(c1);
    await outside(p1);
    var gr = await p1.evaluate(function () {
      APP.scene.setGarden([null, null, null]);
      var d = APP.scene.plotsDebug(), F = [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9], out = { n: 0, wrong: [] };
      d.c.forEach(function (c, i) { F.forEach(function (a) { F.forEach(function (b) {
        var p = __xp([c[0] + a * d.half, c[1], c[2] + b * d.half]), k = APP.scene.pickAt(p[0], p[1]), got = k ? (k.kind === 'spot' ? k.id : k.kind) : null;
        out.n++; if (got !== 'plot' + i) out.wrong.push(i + '@' + a + ',' + b + '>' + got + '(' + Math.round(p[0]) + ',' + Math.round(p[1]) + ')');
      }); }); });
      return out;
    });
    ok(gr.n === 147 && !gr.wrong.length, tag + ': 흙 위 ' + gr.n + '곳을 톡 하면 그 칸 (틀린 곳 ' + gr.wrong.length + (gr.wrong.length ? ': ' + gr.wrong.slice(0, 8).join(' ') : '') + ')');
    var pl = await p1.evaluate(function () {   /* 심은 것: 씨앗 둔덕 · 팻말 / 새싹 줄기 · 잎 / 꽃송이 · 줄기 (흙 윗면에서 잰 높이) */
      var d = APP.scene.plotsDebug(), o = d.origin, PTS = { 0: [[0, 0.05, 0], [0.17, 0.27, -0.15], [0.16, 0.12, -0.16]], 1: [[0, 0.12, 0], [0.09, 0.12, 0]], 2: [[0, 0.56, 0], [0, 0.3, 0], [0.09, 0.25, 0]] }, out = { n: 0, wrong: [] };
      [0, 1, 2].forEach(function (w) {
        APP.scene.setGarden([0, 1, 2].map(function () { return { color: '#4a86d8', water: w }; }));
        d.c.forEach(function (c, i) { PTS[w].forEach(function (q) { var p = __xp([c[0] + q[0], c[1] + q[1], c[2] + q[2]]), k = APP.scene.pickAt(p[0], p[1]), got = k ? (k.kind === 'spot' ? k.id : k.kind) : null; out.n++; if (got !== 'plot' + i) out.wrong.push('w' + w + ':' + i + '@' + q.join(',') + '>' + got); }); });
      });
      APP.scene.setGarden([null, null, null]); return out;
    });
    ok(!pl.wrong.length, tag + ': 씨앗 · 새싹 · 꽃 (' + pl.n + '곳)을 톡 하면 그 칸 (틀린 곳 ' + pl.wrong.length + (pl.wrong.length ? ': ' + pl.wrong.join(' ') : '') + ')');
    var taps = await p1.evaluate(function () { var d = APP.scene.plotsDebug(), out = []; d.c.forEach(function (c, i) { [[0, 0], [-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]].forEach(function (f) { var p = __xp([c[0] + f[0] * d.half, c[1], c[2] + f[1] * d.half]); out.push({ i: i, f: f.join(','), x: p[0], y: p[1] }); }); }); return out; });
    var bad = [];
    for (var t of taps) {
      await p1.evaluate(function () { APP.state.user.garden = [null, null, null]; APP.state.user.seeds = 60; APP.scene.setGarden([null, null, null]); });
      await p1.touchscreen.tap(t.x, t.y);
      var got = await planted(p1); if (got !== String(t.i)) bad.push(t.i + '@' + t.f + '>' + got);
    }
    ok(!bad.length, tag + ': 진짜 손가락으로 흙 ' + taps.length + '곳 (칸마다 가운데 · 네 모서리) → 그 칸에 심었다' + (bad.length ? ' — 틀림: ' + bad.join(' ') : ''));

    if (vp[0] === 412) {   /* 2. 11-15: 산책 바깥 화면엔 밭이 없다 — 문어가 울타리 자리(numbers)에 서 있어도 예전 밭 자리를 톡 하면 밭 단추가 아니다 · 밭 단추는 다 숨는다 · 마당엔 문어가 없다 */
      var yo = await p1.evaluate(function () { var drawn = false; APP.scene.scene.traverseVisible(function (o) { if (o.name === 'oct') drawn = true; }); return { oct: APP.scene.octScreenPos(), oc: drawn }; });   /* 그려지는 그래프에 문어 그룹이 없다 */
      await p1.evaluate(function () { return APP.goRoom('attic'); });
      await p1.waitForFunction(function () { return APP.scene.view() === 'attic' && !APP.scene.room(); }, null, { timeout: WAIT });
      var oc = await p1.evaluate(async function () {
        APP.oct.state = 'away'; APP.scene.setOctState('away'); APP.scene.setPlace('exterior', { instant: true });
        await APP.scene.peekOutside({ corner: 'numbers', status: 'builtin' });
        var pk = APP.scene.peek(), old = [0.65, 1.52, 2.39].map(function (x) { var q = APP.scene.screenOf(x, 0.07, 2.3), r = document.getElementById('scene').getBoundingClientRect(); return [r.left + q.x, r.top + q.y]; });
        return { pk: pk, view: APP.scene.view(), btns: [0, 1, 2, 3, 4, 5].filter(function (i) { return !document.getElementById('btn-plot' + i).hidden; }), picks: old.map(function (p) { var k = APP.scene.pickAt(p[0], p[1]); return k ? (k.kind === 'spot' ? k.id : k.kind) : null; }) };
      });
      console.log('   바깥 (산책 중):', JSON.stringify(oc), '마당의 문어:', JSON.stringify(yo));
      ok(oc.view === 'exterior' && oc.pk.on && oc.pk.key === 'numbers' && !oc.btns.length && oc.picks.every(function (k) { return !/^plot/.test(k || ''); }), '산책 바깥 화면: 밭 단추 없음 · 예전 밭 자리 톡도 밭이 아니다 (' + JSON.stringify(oc.picks) + ')');
      ok(yo.oct === null && yo.oc === false, '마당엔 문어가 없다 (화면 자리 ' + JSON.stringify(yo.oct) + ' · 보임 ' + yo.oc + ')');
    }

    if (vp[0] === 360) {
      /* 3. 키보드: 단추 셋 · 링(단추 상자)의 가운데가 제 칸 흙에 가장 가깝고 제 칸 가운데를 품는다 · Enter 는 그 칸 */
      var kb = await p1.evaluate(function () {
        var d = APP.scene.plotsDebug(), cs = d.c.map(function (c) { return __xp(c); });
        return [0, 1, 2].map(function (i) { var r = document.getElementById('btn-plot' + i).getBoundingClientRect(), mx = r.left + r.width / 2, my = r.top + r.height / 2, near = 0;
          cs.forEach(function (c, j) { if (Math.hypot(c[0] - mx, c[1] - my) < Math.hypot(cs[near][0] - mx, cs[near][1] - my)) near = j; });
          return { near: near, inside: cs[i][0] >= r.left && cs[i][0] <= r.right && cs[i][1] >= r.top && cs[i][1] <= r.bottom }; });
      });
      ok(kb.every(function (k, i) { return k.near === i && k.inside; }), '단추 셋의 링이 저마다 제 칸 위: ' + JSON.stringify(kb));
      var kbad = [];
      for (var ki = 0; ki < 3; ki++) {
        await p1.evaluate(function (i) { APP.state.user.garden = [null, null, null]; APP.state.user.seeds = 60; APP.scene.setGarden([null, null, null]); document.getElementById('btn-plot' + i).focus(); }, ki);
        await p1.keyboard.press('Enter');
        var kg = await planted(p1); if (kg !== String(ki)) kbad.push(ki + '>' + kg);
      }
      ok(!kbad.length, '키보드: 단추에 포커스 + Enter → 그 칸에 심었다' + (kbad.length ? ' — 틀림: ' + kbad.join(' ') : ''));

      /* 4. 단추 이름: 칸 · 든 것 · 누르면 할 일. 바깥 단추와 살림 시트 단추가 같은 말, 바뀔 때마다 */
      await p1.evaluate(function (d) { var u = APP.state.user; u.garden = [null, null, null]; u.seeds = 1; u.giftDay = d; APP.save(); APP.renderAll(); document.getElementById('btn-plot0').focus(); }, DAY);   /* 오늘 선물은 받은 날로 (매분 선물이 씨앗을 늘리지 않게) */
      var L0 = await labels(p1), S0 = await sheetLabels(p1);
      await p1.keyboard.press('Enter'); await planted(p1);
      var L1 = await labels(p1), S1 = await sheetLabels(p1);
      await p1.evaluate(function () { document.getElementById('btn-plot0').focus(); });
      await p1.keyboard.press('Enter'); await p1.waitForFunction(function () { return APP.state.user.garden[0].water === 1; }, null, { timeout: WAIT });
      var L2 = await labels(p1);
      await p1.evaluate(function (d) { sessionStorage.setItem('__x_day', d); window.__ppolTest.today = d; APP.state.user.giftDay = d; APP.save(); document.getElementById('btn-plot1').focus(); document.getElementById('btn-plot0').focus(); }, NEXT);   /* 다음 날: 포커스만으로도 이름이 새로 */
      var L3 = await labels(p1);
      await p1.keyboard.press('Enter'); await p1.waitForFunction(function () { return APP.state.user.garden[0].water === 2; }, null, { timeout: WAIT });
      var L4 = await labels(p1), S4 = await sheetLabels(p1), fl = await p1.evaluate(function () { var c = APP.state.user.garden[0].color; return { red: '빨강', yellow: '노랑', green: '초록', blue: '파랑', purple: '보라', pink: '분홍' }[c]; });
      await p1.evaluate(function () { document.getElementById('btn-plot0').focus(); });
      await p1.keyboard.press('Enter'); await p1.waitForFunction(function () { return !APP.state.user.garden[0]; }, null, { timeout: WAIT });
      var L5 = await labels(p1);
      console.log('   단추 이름:', JSON.stringify({ L0: L0, L1: L1, L2: L2[0], L3: L3[0], L4: L4[0], L5: L5[0], S4: S4 }));
      ok(L0[0] === '텃밭 첫째 칸, 빈 칸, 씨앗 심기' && L0[2] === '텃밭 셋째 칸, 빈 칸, 씨앗 심기' && S0.length === 0, '빈 밭 (씨앗 1): «' + L0[0] + '» · 살림 시트엔 밭 단추가 없다 (11-15: 마당에서만)');
      ok(L1[0] === '텃밭 첫째 칸, 씨앗, 물 주기' && L1[1] === '텃밭 둘째 칸, 빈 칸, 씨앗이 없어' && S1.length === 0, '심은 뒤: «' + L1[0] + '» · 씨앗이 떨어진 빈 칸 «' + L1[1] + '»');
      ok(L2[0] === '텃밭 첫째 칸, 새싹, 오늘은 물을 줬어', '물 준 날: «' + L2[0] + '»');
      ok(L3[0] === '텃밭 첫째 칸, 새싹, 물 주기', '다음 날 (포커스 때 다시): «' + L3[0] + '»');
      ok(!!fl && L4[0] === '텃밭 첫째 칸, ' + fl + ' 꽃, 거두기' && S4.length === 0, '꽃: «' + L4[0] + '»');
      ok(L5[0] === '텃밭 첫째 칸, 빈 칸, 씨앗이 없어', '거둔 뒤: «' + L5[0] + '»');

      /* 5. 그림: 씨앗 칸은 빈 칸과 칸 상자 안에서 눈에 띄게 다르다 (빈 칸끼리 차 = 잡음 바닥) · 울타리 끝 기둥은 첫째 칸 테 밖 */
      async function boxPng(i) { var r = await p1.evaluate(function (i) { var s = APP.scene.spotRect('plot' + i), a = s.art, ox = s.client.x - s.x, oy = s.client.y - s.y; return { x: Math.floor(a.l + ox), y: Math.floor(a.t + oy), width: Math.ceil(a.r - a.l), height: Math.ceil(a.b - a.t) }; }, i); await frames(p1); return (await p1.screenshot({ clip: r })).toString('base64'); }
      function pxDiff(a, b) { return p1.evaluate(async function (ab) {
        function load(s) { return new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.src = 'data:image/png;base64,' + s; }); }
        var A = await load(ab[0]), B = await load(ab[1]), cv = document.createElement('canvas'); cv.width = A.width; cv.height = A.height; var x = cv.getContext('2d');
        x.drawImage(A, 0, 0); var da = x.getImageData(0, 0, cv.width, cv.height).data; x.clearRect(0, 0, cv.width, cv.height); x.drawImage(B, 0, 0); var db = x.getImageData(0, 0, cv.width, cv.height).data, n = 0;
        for (var i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 30) n++;
        return n; }, [a, b]); }
      await p1.evaluate(function () { APP.scene.setGarden([null, null, null]); });
      var e1 = await boxPng(1), e2 = await boxPng(1);
      await p1.evaluate(function () { APP.scene.setGarden([null, { color: '#c8323a', water: 0 }, null]); });
      var s1 = await boxPng(1), noise = await pxDiff(e1, e2), seedPx = await pxDiff(e1, s1);
      await p1.evaluate(function () { APP.scene.setGarden([null, null, null]); });
      var gN = await p1.evaluate(function () { return APP.scene.pan().n || 27; }), gNeed = Math.round(100 * Math.pow(gN / 27, 2));   /* 11-22 7차: 넓은 바깥은 m 당 18 아트px (2/3 배) — 같은 둔덕이 화면에서 (2/3)² 넓이. 문턱도 같은 비로 (예전 점 둔덕 42 px 의 두 배 넘게 그대로) */
      ok(seedPx >= gNeed + noise, '씨앗을 심은 칸은 빈 칸과 칸 상자 안 ' + seedPx + ' px 다르다 (' + gNeed + ' px 이상 · m 당 ' + gN + ' 아트px — 예전 4×3 px 점 둔덕은 27 배율에서 42 px · 빈 칸끼리 잡음 ' + noise + ' px)');
      var dbg = await p1.evaluate(function () { return APP.scene.plotsDebug(); });
      ok(dbg.fence[0] + 0.04 < dbg.c[0][0] - dbg.frame, '울타리 끝 기둥(x ' + (dbg.fence[0] + 0.04).toFixed(2) + ' 까지)은 첫째 칸 테(x ' + (dbg.c[0][0] - dbg.frame).toFixed(2) + ' 부터) 밖');

      /* 6. 심은 것 지오메트리: 장면을 버릴 때 같이 놓는 목록(keep)에 있고, 다시 지어도 목록이 늘지 않는다 · 같은 밭 · 같은 옷 색이면 renderAll 이 다시 짓지 않는다 */
      var kp = await p1.evaluate(function () {
        var S = [[{ color: '#c8323a', water: 2 }, null, null], [null, { color: '#4a86d8', water: 1 }, { color: '#4a86d8', water: 0 }]];
        APP.scene.setGarden(S[0]); var a = APP.scene.plotsDebug();
        for (var i = 0; i < 10; i++) APP.scene.setGarden(S[i & 1]);
        var b = APP.scene.plotsDebug(); APP.state.user.garden = [{ color: 'green', water: 1, wateredDay: '' }, null, null]; APP.renderAll(); var c = APP.scene.plotsDebug();
        for (var j = 0; j < 3; j++) APP.renderAll();
        var e = APP.scene.plotsDebug(); return { a: a, b: b, c: c, e: e };
      });
      ok(kp.a.plants && kp.a.plants.kept && kp.b.plants.kept && kp.b.disposables === kp.a.disposables, '심은 것 지오메트리는 버릴 목록에 있고 (' + (kp.a.plants && kp.a.plants.kept) + ') 열 번 다시 지어도 목록 길이 그대로 (' + kp.a.disposables + ' → ' + kp.b.disposables + ')');
      ok(kp.e.plants && kp.c.plants && kp.e.plants.id === kp.c.plants.id && kp.e.playerGeo === kp.c.playerGeo && kp.e.disposables === kp.c.disposables, 'renderAll 세 번: 같은 밭 · 같은 옷 색이면 심은 것 · 내 캐릭터를 다시 짓지 않는다');
    }
    await c1.close();
  }

  /* 7. 11-15: 3D 살림 시트엔 밭 단추가 없다 · 2D 폴백 (마당 장면 없음) 은 '텃밭' 소제목 + 열린 칸 단추 그대로.
     12-01 (UI 피로 P0-11): 3D 는 '텃밭' 소제목째 빼고, 씨앗이 있는데 열린 칸에 심은 게 없을 때만 '씨앗은 마당 밭에 심어.' 한 줄 (예전 '텃밭은 마당에 있어.').
     머리 줄은 조개 · 씨앗만 (들어온 날은 윗줄 D+N) · 조개 버는 곳 한 줄은 늘 (2D 엔 바닷가 없음) · '쉬어도 잃는 건 없어.' 는 들어온 날 2일까지만 */
  var c2 = await ctxOf({ rec: REC(USER()) }), p2 = await tab(c2, '&scene=2d'), p3 = await tab(c2);
  function noteOf(pg) { return pg.evaluate(function () { document.getElementById('btn-bag').click(); var b = document.getElementById('bag-body'), t = [].map.call(b.querySelectorAll('.set-note'), function (x) { return x.textContent; }).filter(function (x) { return /밭/.test(x); })[0] || ''; var n = b.querySelectorAll('.bag-plot').length, h3 = [].map.call(b.querySelectorAll('h3'), function (x) { return x.textContent; }).join(), earn = (document.getElementById('bag-earn') || {}).textContent || '', top = (b.querySelector('.bag-line') || {}).textContent || ''; document.getElementById('bag-close').click(); return { mode: APP.sceneMode, t: t, n: n, h3: h3, earn: earn, top: top, days: APP.state.user.days.length, seeds: APP.state.user.seeds }; }); }
  var n2 = await noteOf(p2), n3 = await noteOf(p3);
  console.log('   살림 시트 (2D · 3D):', JSON.stringify([n2, n3]));
  ok(n2.mode === '2d' && n2.n === 3 && n2.t === '' && /텃밭/.test(n2.h3) && n3.mode === '3d' && n3.n === 0 && n3.seeds > 0 && n3.t === '씨앗은 마당 밭에 심어.' && !/텃밭/.test(n3.h3), '2D 시트: «텃밭» 소제목 · 밭 단추 ' + n2.n + '개 · 3D 시트: 소제목 없이 단추 ' + n3.n + '개 · 씨앗 ' + n3.seeds + ' · 빈 밭 «' + n3.t + '»');
  ok(n3.days === 1 && !/들어온 날/.test(n3.top) && !/들어온 날/.test(n2.top) && n3.earn === '조개는 바닷가 · 달리기 · 선물에서. 쉬어도 잃는 건 없어.' && n2.earn === '조개는 달리기 · 선물에서. 쉬어도 잃는 건 없어.', '살림 머리: «' + n3.top + '» (들어온 날 없음) · 버는 곳 «' + n3.earn + '» (2D «' + n2.earn + '»)');
  var n4 = await p3.evaluate(function () { var u = APP.state.user; u.days = ['2026-11-01', '2026-11-02', u.days[u.days.length - 1]]; u.garden[1] = { color: 'red', water: 0, watered: u.days[2] }; APP.save(); document.getElementById('btn-bag').click(); var r = { earn: (document.getElementById('bag-earn') || {}).textContent || '', plant: !!document.getElementById('bag-plant') }; document.getElementById('bag-close').click(); return r; });
  ok(n4.earn === '조개는 바닷가 · 달리기 · 선물에서.' && !n4.plant, '들어온 날 3일부터는 «' + n4.earn + '» 만 · 밭에 심은 게 있으면 밭 한 줄 없음');
  await c2.close();

  /* 8. 모르는 꽃 색 (손댄 기록 · 나중 빌드): 살림이 열리고 · 꽃으로 보이고 · 물 · 거두기가 되고 · 저장된 색은 그대로 · 객체가 아닌 칸만 빈 칸 */
  var c4 = await ctxOf({ rec: REC(USER({ garden: [{ color: 'teal', water: 2, wateredDay: '' }, 'junk', { color: 'teal', water: 1, wateredDay: '' }] })) }), p4 = await tab(c4);
  var u1 = await p4.evaluate(function () {
    document.getElementById('btn-bag').click();   /* 살림이 열리나 (11-15: 밭 단추는 마당 단추 — 숨어 있어도 click() 은 받는다) */
    var sh = document.getElementById('bag-sheet'), bp = [0, 1, 2].map(function (i) { return document.getElementById('btn-plot' + i); }), o = { open: sh.open, labels: bp.map(function (b) { return b.getAttribute('aria-label'); }), scene: APP.scene.garden().map(function (g) { return g ? g.water : null; }), saved: JSON.parse(localStorage.getItem('ppolppol_v2')).user.garden };
    bp[2].click(); o.watered = JSON.parse(JSON.stringify(APP.state.user.garden[2]));
    bp[0].click();
    o.harvested = APP.state.user.garden[0]; o.dyes = JSON.parse(JSON.stringify(APP.state.user.dyes)); o.toast = document.getElementById('toast').textContent; o.mem1 = APP.state.user.garden[1];
    document.getElementById('bag-close').click(); return o;
  });
  console.log('   모르는 색:', JSON.stringify(u1));
  ok(u1.open && u1.labels[0] === '텃밭 첫째 칸, 꽃, 거두기' && u1.labels[1] === '텃밭 둘째 칸, 빈 칸, 씨앗 심기' && u1.labels[2] === '텃밭 셋째 칸, 새싹, 물 주기' && JSON.stringify(u1.scene) === '[2,null,1]',
    '모르는 색 «teal»: 살림이 열린다 · 꽃 · 새싹으로 보이고 이름도 («' + u1.labels[0] + '») · 바깥 밭에도 [' + u1.scene + '] · 객체가 아닌 칸은 빈 칸');
  ok(u1.watered && u1.watered.color === 'teal' && u1.watered.water === 2 && u1.harvested === null && u1.dyes.teal === 1 && u1.toast === '꽃을 거뒀어', '물 주기 → 꽃 (색 «' + (u1.watered && u1.watered.color) + '» 그대로) · 거두기 → 기록엔 염료 teal 1 (나중 빌드를 위해) · 알림은 보이지 않는 염료를 말하지 않는다 «' + u1.toast + '» (11-13 재검증 V2)');
  /* 11-13: 모르는 색 꽃은 마당과 (2D 폴백의) 살림 시트에서 같은 한 색 · 염료 여섯 색 어느 것과도 OKLab 0.12 넘게 다르다 (예전엔 바깥은 노랑 #e8a93a, 시트는 분홍 #f07aa8 그대로) */
  var p4b = await tab(c4, '&scene=2d'), u2s = await p4b.evaluate(function () {
    function hx(c) { var m = /^\s*rgb/.test(c) && String(c).match(/\d+/g); return m && m.length >= 3 ? '#' + m.slice(0, 3).map(function (v) { return ('0' + (+v).toString(16)).slice(-2); }).join('') : String(c).trim().toLowerCase(); }
    document.getElementById('btn-bag').click(); var pot = document.querySelectorAll('#bag-body .bag-pot')[2], o = { sheet: pot ? hx(getComputedStyle(pot).getPropertyValue('--fl')) : null, st2: !!pot && pot.classList.contains('st2') };
    document.getElementById('bag-close').click(); return o;
  });
  await p4b.close();
  var u2 = await p4.evaluate(function (sh) {
    var o = { scene: APP.scene.garden()[2] && APP.scene.garden()[2].color, sheet: sh.sheet, st2: sh.st2 };
    var u = APP.state.user, keep = u.garden; o.dyes = ['red', 'yellow', 'green', 'blue', 'purple', 'pink'].map(function (c) { u.garden = [{ color: c, water: 2, wateredDay: '' }, null, null]; APP.renderAll(); return APP.scene.garden()[0].color; });
    u.garden = keep; APP.renderAll(); return o;
  }, u2s);
  function okl(h) { var c = [1, 3, 5].map(function (i) { var v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    var l = Math.cbrt(0.4122214708 * c[0] + 0.5363325363 * c[1] + 0.0514459929 * c[2]), m = Math.cbrt(0.2119034982 * c[0] + 0.6806995451 * c[1] + 0.1073969566 * c[2]), q = Math.cbrt(0.0883024619 * c[0] + 0.2817188376 * c[1] + 0.6299787005 * c[2]);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * q, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * q, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * q]; }
  var u2d = /^#[0-9a-f]{6}$/.test(String(u2.scene)) && u2.dyes.every(function (h) { return /^#[0-9a-f]{6}$/.test(h); }) ? u2.dyes.map(function (h) { var a = okl(u2.scene), b = okl(h); return +Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]).toFixed(3); }) : [];
  ok(u2.st2 && u2.scene === u2.sheet && u2d.length === 6 && Math.min.apply(null, u2d) > 0.12, '모르는 색 꽃: 바깥 ' + u2.scene + ' · 시트 ' + u2.sheet + ' · 염료 색과의 거리 ' + JSON.stringify(u2d));
  await c4.close();

  /* 8b. 11-13 손댄 기록 더: 색 글자가 없는 칸은 빈 칸 (거둬도 염료 'undefined' 가 생기지 않는다) · 물 값이 음수 · 글자면 한 번 주면 새싹 · 너무 크면 꽃 ·
     밭이 넷 이상이면 살림 단추 · 바깥 밭은 셋, 넷째 칸과 나머지 기록은 그대로 */
  var G4 = { color: 'green', water: 2, wateredDay: '' };
  var c6 = await ctxOf({ rec: REC(USER({ seeds: 0, shells: 17, garden: [{ water: 2, wateredDay: '' }, { color: 'red', water: -3, wateredDay: '' }, { color: 'blue', water: 'x', wateredDay: '' }, G4] })) }), p6 = await tab(c6);
  var d1 = await p6.evaluate(function () {
    function sheet() { return [0, 1, 2, 3, 4, 5].map(function (i) { return document.getElementById('btn-plot' + i); }); }   /* 11-15: 마당 밭 단추 (숨어 있어도 click() 은 받는다) */
    function lab(i) { return document.getElementById('btn-plot' + i).getAttribute('aria-label'); }
    var o = { n: APP.scene.garden().length, out0: lab(0), scene: APP.scene.garden().map(function (g) { return g ? g.water : null; }) };
    var bp = sheet();
    bp[0].click(); o.toast0 = document.getElementById('toast').textContent;
    bp[1].click(); bp[2].click(); bp[3].click();   /* 넷째 칸은 아직 안 생겼다 (함께한 날 3) — 눌러도 아무 일 없음 */
    o.st = [1, 2].map(function (i) { return /새싹/.test(lab(i)) ? '새싹' : lab(i); }); o.out = [1, 2].map(lab); o.sceneAfter = APP.scene.garden().map(function (g) { return g ? g.water : null; });
    var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user; o.saved = { dyes: u.dyes, water: [1, 2].map(function (i) { return u.garden[i] && u.garden[i].water; }), g3: u.garden[3], len: u.garden.length, shells: u.shells, days: u.days };
    document.getElementById('bag-close').click(); return o;
  });
  console.log('   손댄 기록:', JSON.stringify(d1));
  ok(d1.n === 3 && d1.out0 === '텃밭 첫째 칸, 빈 칸, 씨앗이 없어' && d1.scene[0] === null && d1.toast0 === '씨앗이 없어. 들어온 날 선물이나 주간 선물로 생겨' && !!d1.saved && JSON.stringify(d1.saved.dyes) === '{}',
    '색 글자가 없는 칸은 빈 칸 («' + d1.out0 + '») · 누르면 «' + d1.toast0 + '» · 염료 ' + JSON.stringify(d1.saved && d1.saved.dyes));
  ok(!!d1.saved && JSON.stringify(d1.saved.water) === '[1,1]' && JSON.stringify(d1.st) === '["새싹","새싹"]' && d1.out[0] === '텃밭 둘째 칸, 새싹, 오늘은 물을 줬어' && d1.out[1] === '텃밭 셋째 칸, 새싹, 오늘은 물을 줬어' && JSON.stringify(d1.sceneAfter.slice(1)) === '[1,1]',
    '물 값이 -3 · 글자인 칸: 물을 한 번 주면 새싹 (기록 ' + JSON.stringify(d1.saved && d1.saved.water) + ' · 시트 ' + JSON.stringify(d1.st) + ' · 바깥 ' + JSON.stringify(d1.sceneAfter) + ')');
  ok(d1.n === 3 && d1.scene.length === 3 && !!d1.saved && d1.saved.len === 6 && JSON.stringify(d1.saved.g3) === JSON.stringify(G4) && d1.saved.shells === 17 && d1.saved.days.join() === DAY,
    '밭 기록이 넷 (11-15: 여섯 칸으로 늘며 빈 칸만 덧붙음 · 함께한 날 3 이라 열린 칸 셋): 마당 밭 ' + d1.scene.length + '칸 · 기록 ' + (d1.saved && d1.saved.len) + '칸 · 넷째 칸 ' + JSON.stringify(d1.saved && d1.saved.g3) + ' 그대로 (안 열린 칸을 눌러도) · 조개 · 들어온 날 그대로');
  var d2 = await p6.evaluate(function () {
    var u = APP.state.user; u.garden[0] = { color: 'pink', water: 9, wateredDay: '' }; APP.save(); APP.renderAll();
    var o = { out: document.getElementById('btn-plot0').getAttribute('aria-label'), scene: APP.scene.garden()[0] && APP.scene.garden()[0].water };
    document.getElementById('btn-plot0').click();
    o.dyes = JSON.parse(localStorage.getItem('ppolppol_v2')).user.dyes; o.g0 = APP.state.user.garden[0]; return o;
  });
  ok(d2.out === '텃밭 첫째 칸, 분홍 꽃, 거두기' && d2.scene === 2 && d2.dyes.pink === 1 && d2.g0 === null, '물 값이 9 인 칸: 꽃 («' + d2.out + '») · 거두면 분홍 염료 1 (' + JSON.stringify(d2.dyes) + ')');
  /* 11-13: 색이 빈 글자 '' · 글자가 아닌 7 인 칸도 빈 칸 — 꽃으로 보이고 거두면 염료 '' · '7' 이 생기지 않게 (씨앗 0 이라 누르면 '씨앗이 없어') */
  var d3 = await p6.evaluate(function () {
    var u = APP.state.user; u.garden[0] = { color: '', water: 2, wateredDay: '' }; u.garden[1] = { color: 7, water: 2, wateredDay: '' }; APP.save(); APP.renderAll();
    var o = { out: [0, 1].map(function (i) { return document.getElementById('btn-plot' + i).getAttribute('aria-label'); }), scene: APP.scene.garden().slice(0, 2).map(function (g) { return g ? g.water : null; }), toast: [] };
    [0, 1].forEach(function (i) { document.getElementById('btn-plot' + i).click(); o.toast.push(document.getElementById('toast').textContent); });
    o.dyes = JSON.parse(localStorage.getItem('ppolppol_v2')).user.dyes; return o;
  });
  ok(d3.out[0] === '텃밭 첫째 칸, 빈 칸, 씨앗이 없어' && d3.out[1] === '텃밭 둘째 칸, 빈 칸, 씨앗이 없어' && JSON.stringify(d3.scene) === '[null,null]' && d3.toast.every(function (t) { return /^씨앗이 없어/.test(t); }) && JSON.stringify(d3.dyes) === '{"pink":1}',
    '색이 \'\' · 7 인 칸: 빈 칸 («' + d3.out.join('» · «') + '») · 누르면 «' + d3.toast[1] + '» · 염료 ' + JSON.stringify(d3.dyes));
  await c6.close();

  /* 9. 다른 탭 · 불러오기 · 전체 초기화 뒤 화면이 기록을 따른다 (꼬리표 조개 수 · 점 · 열린 살림 · 열린 재봉틀 시트 · 바깥 밭) */
  var c5 = await ctxOf({ rec: REC(USER({ shells: 10, week: WEEK5 })) }), pa = await tab(c5), pb = await tab(c5);
  await pa.evaluate(function () { document.getElementById('btn-bag').click(); });
  var a0 = await pa.evaluate(function () { var b = document.getElementById('btn-bag'); return { dot: b.classList.contains('has-gift'), chip: b.textContent.trim(), open: document.getElementById('bag-sheet').open }; });   /* 11-15: 꼬리표 = 조개 그림 + 수 (글 '조개 ' 는 sr-only) */
  var b0 = await pb.evaluate(function () {
    document.getElementById('btn-bag').click(); document.getElementById('btn-plot0').click(); APP.earnFromPlay({ id: 'x-run-1', score: 0 });
    var c = document.getElementById('week-claim'), had = !!c; if (c) c.click(); document.getElementById('bag-close').click();
    return { had: had, shells: APP.state.user.shells };
  });
  var a1 = await pa.waitForFunction(function (n) {
    var b = document.getElementById('btn-bag'), line = (document.querySelector('#bag-body .bag-line') || {}).textContent || '', g = APP.scene.garden();
    return b.textContent.trim() === '조개 ' + n && !b.classList.contains('has-gift') && /^조개 /.test(line) && line.indexOf('조개 ' + n + ' ') === 0 && !!g[0] && document.getElementById('bag-sheet').open && { chip: b.textContent.trim(), line: line, garden: g.map(function (x) { return x ? x.water : null; }), plot0: document.getElementById('btn-plot0').getAttribute('aria-label') };
  }, b0.shells, { timeout: WAIT, polling: 100 }).then(function (h) { return h.jsonValue(); }, function () { return null; });
  if (!a1) console.log('   다른 탭 뒤 A:', JSON.stringify(await pa.evaluate(function () { var b = document.getElementById('btn-bag'); return { chip: b.textContent.trim(), dot: b.classList.contains('has-gift'), line: (document.querySelector('#bag-body .bag-line') || {}).textContent, garden: APP.scene.garden(), saved: APP.state.user.shells }; })));
  ok(a0.dot && a0.chip === '조개 10' && a0.open && b0.had && !!a1 && a1.plot0 === '텃밭 첫째 칸, 씨앗, 물 주기', '다른 탭이 심고 · 조개를 벌고 · 주간 선물을 받으면 이 탭의 꼬리표(«' + (a1 && a1.chip) + '» · 점 꺼짐) · 열린 살림(«' + (a1 && a1.line) + '») · 바깥 밭(' + (a1 && JSON.stringify(a1.garden)) + ')이 따라온다');
  await pa.evaluate(function () { document.getElementById('bag-close').click(); document.getElementById('btn-sew').click(); });
  var b1 = await pb.evaluate(function () { APP.earnFromPlay({ id: 'x-run-2', score: 0 }); return APP.state.user.shells; });
  var a2 = await pa.waitForFunction(function (n) { var sh = document.getElementById('sew-sheet'), l = (document.querySelector('#sew-body .bag-line') || {}).textContent || ''; return sh.open && l === '조개 ' + n && l; }, b1, { timeout: WAIT, polling: 100 }).then(function (h) { return h.jsonValue(); }, function () { return null; });
  if (!a2) console.log('   재봉틀 시트:', JSON.stringify(await pa.evaluate(function () { return { open: document.getElementById('sew-sheet').open, line: (document.querySelector('#sew-body .bag-line') || {}).textContent, shells: APP.state.user.shells }; })));
  ok(!!a2, '열어 둔 재봉틀 시트도 다른 탭의 조개 수를 따라온다 («' + a2 + '» = 조개 ' + b1 + ')');
  await pa.evaluate(function () { document.getElementById('sew-close').click(); });
  await pb.close();
  /* 불러오기: 조개 40 · 다섯 가지 한 주 · 셋째 칸에 꽃 → 꼬리표 · 점 · 바깥 밭 / 살림이 없는 기록 → 조개 0 · 빈 밭 */
  var im1 = await pa.evaluate(function (rec) { var r = APP.importJSON(JSON.stringify(rec)), b = document.getElementById('btn-bag'); return { r: r, chip: b.textContent.trim(), dot: b.classList.contains('has-gift'), hidden: b.hidden, garden: APP.scene.garden().map(function (g) { return g ? g.water : null; }) }; },
    REC(USER({ shells: 40, week: WEEK5, garden: [null, null, { color: 'green', water: 2, wateredDay: '' }] })));
  ok(im1.r && im1.chip === '조개 40' && im1.dot && !im1.hidden && JSON.stringify(im1.garden) === '[null,null,2]', '불러오기 뒤: 꼬리표 «' + im1.chip + '» · 점 ' + im1.dot + ' · 바깥 밭 ' + JSON.stringify(im1.garden));
  /* 11-13: 불러오기 전에 쓰인 다른 탭 기록 (닫힌 탭의 마지막 저장처럼) 의 storage 이벤트가 불러온 뒤에 오면 버린다 (예전엔 옛 밭 · 조개 40 이 돌아왔다).
     11-13 (재검 T2): 불러오기와 그 늦은 이벤트는 한 호출에서, 단조 시계를 멈춘 채 — 두 호출 사이가 1 s 를 넘는 바쁜 기계에서도 '불러온 직후' 다 */
  var im2 = await pa.evaluate(function (rec) {
    var pre = localStorage.getItem('ppolppol_v2'), pn = performance.now, t = pn.call(performance), o; performance.now = function () { return t; };
    try {
      var r = APP.importJSON(JSON.stringify(rec)), b = document.getElementById('btn-bag'); o = { r: r, chip: b.textContent.trim(), dot: b.classList.contains('has-gift'), garden: APP.scene.garden().map(function (g) { return g ? g.water : null; }), pre: JSON.parse(pre).user.shells };
      window.dispatchEvent(new StorageEvent('storage', { key: 'ppolppol_v2', newValue: pre }));
      o.stale = { chip: b.textContent.trim(), shells: APP.state.user.shells, garden: APP.scene.garden().map(function (g) { return g ? g.water : null; }), plot2: document.getElementById('btn-plot2').getAttribute('aria-label') };
    } finally { performance.now = pn; }
    return o;
  }, REC(null));
  ok(im2.r && im2.chip === '조개 0' && !im2.dot && JSON.stringify(im2.garden) === '[null,null,null]', '살림이 없는 기록을 불러오면: «' + im2.chip + '» · 점 없음 · 빈 밭');
  /* 불러온 뒤에 쓰인 기록은 그대로 받는다 */
  var im3 = await pa.evaluate(function () {
    var b = document.getElementById('btn-bag'), o = {};
    var R = JSON.parse(localStorage.getItem('ppolppol_v2')); R.user.shells = 5; R.settings.lastSeen = Date.now() + 1000;
    window.dispatchEvent(new StorageEvent('storage', { key: 'ppolppol_v2', newValue: JSON.stringify(R) }));
    o.fresh = { chip: b.textContent.trim(), shells: APP.state.user.shells }; return o;
  });
  ok(im2.pre === 40 && im2.stale.chip === '조개 0' && im2.stale.shells === 0 && JSON.stringify(im2.stale.garden) === '[null,null,null]' && im2.stale.plot2 === '텃밭 셋째 칸, 빈 칸, 씨앗이 없어' && im3.fresh.chip === '조개 5' && im3.fresh.shells === 5,
    '불러오기 전에 쓰인 다른 탭 기록 (조개 ' + im2.pre + ') 이 늦게 와도 불러온 기록 그대로 (' + JSON.stringify(im2.stale) + ') · 그 뒤에 쓰인 기록은 받는다 («' + im3.fresh.chip + '»)');
  /* 11-13: 시계가 한 시간 앞선 기기에서 내보낸 파일 (lastSeen 이 미래) 을 불러온 뒤에도, 그 뒤 다른 탭이 지금 시각으로 쓴 기록 (전체 초기화 · 보통 저장) 은 받는다 —
     예전엔 불러온 lastSeen 을 기준으로 삼아 버렸고, 이 탭의 다음 저장이 옛 기록을 되써서 그쪽 초기화가 없던 일이 됐다 */
  var im4 = await pa.evaluate(function (rec) {
    var fut = Date.now() + 3600e3; rec.settings.lastSeen = fut; var r = APP.importJSON(JSON.stringify(rec)), b = document.getElementById('btn-bag'), o = { r: r, chip0: b.textContent.trim(), seen0: APP.state.settings.lastSeen < fut && APP.state.settings.lastSeen <= Date.now() + 1 };   /* 11-13 (재검): 불러온 기록의 lastSeen 은 지금으로 잘린다 */
    var R = JSON.parse(localStorage.getItem('ppolppol_v2')); R.user.shells = 7; R.user.garden = [null, null, null]; R.settings.lastSeen = Date.now();
    window.dispatchEvent(new StorageEvent('storage', { key: 'ppolppol_v2', newValue: JSON.stringify(R) }));
    o.chip = b.textContent.trim(); o.shells = APP.state.user.shells; o.garden = APP.scene.garden().map(function (g) { return g ? g.water : null; }); o.plot0 = document.getElementById('btn-plot0').getAttribute('aria-label');
    APP.save(); o.saved = JSON.parse(localStorage.getItem('ppolppol_v2')).user.shells; return o;
  }, REC(USER({ shells: 33, garden: [{ color: 'red', water: 1, wateredDay: '' }, null, null] })));
  ok(im4.r && im4.chip0 === '조개 33' && im4.seen0 && im4.chip === '조개 7' && im4.shells === 7 && JSON.stringify(im4.garden) === '[null,null,null]' && im4.plot0 === '텃밭 첫째 칸, 빈 칸, 씨앗 심기' && im4.saved === 7,
    'lastSeen 이 한 시간 앞선 파일을 불러온 뒤 다른 탭이 지금 쓴 기록: «' + im4.chip + '» · 바깥 밭 ' + JSON.stringify(im4.garden) + ' · 이 탭이 다시 저장해도 조개 ' + im4.saved + ' (불러온 것 «' + im4.chip0 + '» · 그 lastSeen 은 지금으로 ' + im4.seen0 + ')');
  /* 11-13 (재검): 그 파일을 불러온 탭이 다시 저장하기 전에 새로고침해도 다른 탭이 그 뒤 쓴 기록 그대로 — 예전엔 이 탭 미러(window.name)의 미래 lastSeen 이 이겨
     옛 기록(조개 33)이 돌아오고 저장소에 되써져 다른 탭의 초기화 · 불러오기가 없던 일이 됐다 */
  await pa.evaluate(function (rec) {
    rec.settings.lastSeen = Date.now() + 3600e3; APP.importJSON(JSON.stringify(rec));
    var R = JSON.parse(localStorage.getItem('ppolppol_v2')); R.user.shells = 9; R.settings.lastSeen = Date.now() + 1;
    var raw = JSON.stringify(R); localStorage.setItem('ppolppol_v2', raw);   /* 다른 탭의 저장 흉내: 저장소에 쓰고 이 탭엔 이벤트로 (이 탭은 다시 저장하지 않는다) */
    window.dispatchEvent(new StorageEvent('storage', { key: 'ppolppol_v2', newValue: raw }));
  }, REC(USER({ shells: 33 })));
  await pa.reload(); await pa.waitForSelector('#btn-go:not(.away)', { timeout: WAIT });
  var im5 = await pa.evaluate(function () { return { shells: APP.state.user.shells, stored: JSON.parse(localStorage.getItem('ppolppol_v2')).user.shells, chip: document.getElementById('btn-bag').textContent.trim() }; });
  ok(im5.shells === 9 && im5.stored === 9 && im5.chip === '조개 9', 'lastSeen 이 앞선 파일을 불러온 탭이 다시 저장하기 전에 새로고침해도 다른 탭이 그 뒤 쓴 기록 (조개 ' + im5.shells + ' · 저장소 ' + im5.stored + ' · «' + im5.chip + '»)');
  /* 전체 초기화: 이름 창 위에 꼬리표가 남지 않고 · 바깥 밭이 빈다 · 새 이름 뒤에도 빈 밭 · 꼬리표는 새 조개 수 */
  await pa.evaluate(function (rec) { APP.importJSON(JSON.stringify(rec)); }, REC(USER({ shells: 40, garden: [{ color: 'red', water: 1, wateredDay: '' }, { color: 'blue', water: 2, wateredDay: '' }, null] })));
  var r0 = await pa.evaluate(function () { document.getElementById('btn-plot2').click(); return APP.scene.garden().map(function (g) { return g ? g.water : null; }); });   /* 셋째 칸에 심어 (gardenAct 가 직접 그린다) 바깥에 세 칸 다 있는 데서 초기화 */
  await pa.evaluate(function () { APP.openSettings(); });
  await resetTwice(pa);
  await pa.waitForSelector('#name-dialog[open]', { timeout: WAIT });
  var r1 = await pa.evaluate(function () { var b = document.getElementById('btn-bag'); return { hidden: b.hidden, garden: APP.scene.garden().map(function (g) { return g ? g.water : null; }) }; });
  await pa.fill('#name-in', '구름'); await pa.click('#name-form button[type=submit]');
  var r2 = await pa.waitForFunction(function () { var b = document.getElementById('btn-bag'); return !b.hidden && APP.state.user && b.textContent.trim() === '조개 ' + APP.state.user.shells && { chip: b.textContent.trim(), garden: APP.scene.garden().map(function (g) { return g ? g.water : null; }), saved: APP.state.user.garden }; }, null, { timeout: WAIT, polling: 100 }).then(function (h) { return h.jsonValue(); }, function () { return null; });
  ok(JSON.stringify(r0) === '[1,2,0]' && r1.hidden && JSON.stringify(r1.garden) === '[null,null,null]', '전체 초기화: 이름 창 위에 꼬리표가 안 보이고 바깥 밭(전 ' + JSON.stringify(r0) + ')이 빈다 (' + JSON.stringify(r1) + ')');
  ok(!!r2 && JSON.stringify(r2.garden) === '[null,null,null]' && JSON.stringify(r2.saved) === '[null,null,null,null,null,null]', '새 이름 뒤: 꼬리표 «' + (r2 && r2.chip) + '» · 바깥 밭도 기록도 빈 밭');
  /* 11-13 (재검증 C4 · C6 · C2): 불러오기의 '먼저 그려 보기' 는 저장소에 쓰지 않는다 (파일의 미래 lastSeen 이 저장소 · 다른 탭으로 가지 않게) · storage 이벤트의 기록은 한 번만 읽는다 ·
     불러오기 전에 쓰인 기록은 불러온 직후에만 버린다 — 그 뒤 기기 시계가 뒤로 간 다른 탭의 초기화는 따른다 (이 탭의 다음 저장이 옛 기록을 되쓰지 않는다) */
  var g1 = await pa.evaluate(function (rec) {
    var fut = Date.now() + 3600e3, w = [], set = Storage.prototype.setItem, pn = performance.now, t = pn.call(performance); rec.settings.lastSeen = fut;
    var P = JSON.parse(localStorage.getItem('ppolppol_v2')); P.settings.lastSeen = Date.now() - 1; var pre = JSON.stringify(P);   /* 11-13 (재검 T2): 불러오기 전에 쓰인 기록 (지금 저장소의 '구름') — 이 호출 안에서 잡는다 (새로고침 뒤엔 window.__xpre 가 없다) */
    performance.now = function () { return t; };   /* 단조 시계를 멈춘다: 불러오기와 늦은 이벤트 사이는 기계가 바빠도 '불러온 직후' */
    Storage.prototype.setItem = function (k, v) { if (k === 'ppolppol_v2') w.push(JSON.parse(v).settings.lastSeen); return set.apply(this, arguments); };
    try {
      var r = APP.importJSON(JSON.stringify(rec)); Storage.prototype.setItem = set;
      var o = { r: r, writes: w.length, future: w.filter(function (x) { return x >= fut; }).length, name: APP.state.octopus.name };
      window.dispatchEvent(new StorageEvent('storage', { key: 'ppolppol_v2', newValue: pre }));   /* 불러오기 전의 기록이 늦게 옴 (닫힌 탭의 마지막 저장) */
      o.late = { pre: P.octopus.name, name: APP.state.octopus.name, shells: APP.state.user.shells };
    } finally { Storage.prototype.setItem = set; performance.now = pn; }
    var R = JSON.parse(localStorage.getItem('ppolppol_v2')); R.user.shells = 22; R.settings.lastSeen = Date.now() + 5; var raw = JSON.stringify(R), parse = JSON.parse, seen = 0;
    JSON.parse = function (t) { if (t === raw) seen++; return parse.apply(JSON, arguments); };
    try { window.dispatchEvent(new StorageEvent('storage', { key: 'ppolppol_v2', newValue: raw })); } finally { JSON.parse = parse; }
    o.parsed = seen; o.shells = APP.state.user.shells; return o;
  }, REC(USER({ shells: 21 })));
  console.log('   불러오기 그려 보기 · 한 번 읽기 · 늦은 기록:', JSON.stringify(g1));
  ok(g1.r && g1.writes >= 1 && g1.future === 0, '불러오기: 그려 보는 동안 저장소에 쓰지 않는다 — 쓴 기록 ' + g1.writes + '번 중 파일의 미래 lastSeen 그대로인 것 ' + g1.future + '번 (C4)');
  ok(g1.late.pre === '구름' && g1.late.name === '뚜루' && g1.late.shells === 21 && g1.parsed === 1 && g1.shells === 22, '불러온 직후 늦게 온 옛 기록은 버리고 (' + JSON.stringify(g1.late) + ') · 그 뒤 기록은 받는다 (조개 ' + g1.shells + ') · 그 기록 JSON 은 한 번만 읽는다 (' + g1.parsed + '번, C6)');
  /* 불러온 탭은 그대로 열어 둔 채 시간이 지난다 (단조 시계를 2 s 민다 — 기다리지 않게). 다른 탭 기기 시계가 한 시간 뒤로 간 채 전체 초기화 */
  await pa.evaluate(function () { var pn = performance.now.bind(performance); performance.now = function () { return pn() + 2000; }; window.__mk = 0; window.addEventListener('storage', function (e) { if (e.key === '__x_mark') window.__mk++; }); });
  var pc = await tab(c5);
  await pc.evaluate(function () { var dn = Date.now; Date.now = function () { return dn() - 3600e3; }; APP.openSettings(); });
  await resetTwice(pc);
  await pc.waitForSelector('#name-dialog[open]', { timeout: WAIT });
  await pc.evaluate(function () { localStorage.setItem('__x_mark', '1'); });   /* 같은 탭의 쓰기는 차례대로 온다: 이 표시가 오면 초기화 기록도 이미 왔다 */
  await pa.waitForFunction(function () { return window.__mk >= 1; }, null, { timeout: WAIT, polling: 100 });
  var g2 = await pa.evaluate(function () { var o = { name: APP.state.octopus.name || null, shells: APP.state.user.shells }; APP.save(); o.stored = JSON.parse(localStorage.getItem('ppolppol_v2')).octopus.name || null; return o; });
  console.log('   시계가 뒤로 간 다른 탭의 초기화:', JSON.stringify(g2));
  ok(g2.name === null && g2.stored === null, '불러오고 조금 지나 시계가 한 시간 뒤로 간 다른 탭이 전체 초기화: 이 탭도 따르고 (이름 ' + g2.name + ') · 이 탭이 다시 저장해도 초기화 그대로 (저장소 이름 ' + g2.stored + ', C2)');
  await pc.close();
  await c5.close();

  /* 10. 11-13: 바깥 밭 단추 이름은 포커스 없이도 맞다 (화면 낭독기로 훑으면 포커스가 없다) — 날이 바뀌어 1분 틱이 오늘 선물을 줄 때 · 탭이 다시 보일 때 · 주간 선물을 받을 때.
     가짜 시계 (1분 틱을 기다리지 않게) · 날짜 훅 · document.hidden 은 init 스크립트가 쥔다 */
  var NEXT2 = '2026-11-13', c7 = await ctxOf({ rec: REC(USER({ seeds: 0, garden: [{ color: 'red', water: 1, wateredDay: DAY }, null, null], week: WEEK5 })) });
  await c7.addInitScript({ content: "window.__hide = false; Object.defineProperty(document, 'hidden', { get: function () { return !!window.__hide; }, configurable: true });" });
  await c7.clock.install();
  var p7 = await tab(c7); await outside(p7);
  function noFocus(pg) { return pg.evaluate(function () { var a = document.activeElement; return !a || !/^btn-plot/.test(a.id || ''); }); }
  var N0 = await labels(p7);
  await p7.evaluate(function (d) { sessionStorage.setItem('__x_day', d); window.__ppolTest.today = d; }, NEXT);
  await p7.clock.fastForward('01:05');   /* 1분 틱: 새 날의 오늘 선물 (씨앗 1) */
  var g1 = await p7.waitForFunction(function (d) { return APP.state.user.giftDay === d; }, NEXT, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  var N1 = await labels(p7), nf1 = await noFocus(p7);
  ok(N0[0] === '텃밭 첫째 칸, 새싹, 오늘은 물을 줬어' && N0[1] === '텃밭 둘째 칸, 빈 칸, 씨앗이 없어' && g1 && nf1 && N1[0] === '텃밭 첫째 칸, 새싹, 물 주기' && N1[1] === '텃밭 둘째 칸, 빈 칸, 씨앗 심기',
    '날이 바뀌고 1분 틱이 오늘 선물을 주면 포커스 없이도 이름이 새로: «' + N1[0] + '» · «' + N1[1] + '» (전 «' + N0[1] + '»)');
  await p7.evaluate(function (d) { var u = APP.state.user; u.seeds = 0; u.garden[0].wateredDay = d; APP.save(); APP.renderAll(); window.__hide = true; }, NEXT);   /* 물 준 날 · 씨앗 없음 → 가려진다 */
  var N2 = await labels(p7);
  await p7.evaluate(function (d) { sessionStorage.setItem('__x_day', d); window.__ppolTest.today = d; window.__hide = false; document.dispatchEvent(new Event('visibilitychange')); }, NEXT2);   /* 다음 날 다시 보인다 */
  var g2 = await p7.waitForFunction(function (d) { return APP.state.user.giftDay === d; }, NEXT2, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  var N3 = await labels(p7), nf3 = await noFocus(p7);
  ok(N2[0] === '텃밭 첫째 칸, 새싹, 오늘은 물을 줬어' && N2[1] === '텃밭 둘째 칸, 빈 칸, 씨앗이 없어' && g2 && nf3 && N3[0] === '텃밭 첫째 칸, 새싹, 물 주기' && N3[1] === '텃밭 둘째 칸, 빈 칸, 씨앗 심기',
    '탭이 다음 날 다시 보여 오늘 선물을 받으면 포커스 없이도: «' + N3[0] + '» · «' + N3[1] + '»');
  var N4 = await p7.evaluate(function () { var u = APP.state.user; u.seeds = 0; APP.save(); APP.renderAll(); return document.getElementById('btn-plot1').getAttribute('aria-label'); });
  var w7 = await p7.evaluate(function () { document.getElementById('btn-bag').click(); var c = document.getElementById('week-claim'), had = !!c; if (c) c.click(); document.getElementById('bag-close').click(); return { had: had, seeds: APP.state.user.seeds }; });
  var N5 = await labels(p7), nf5 = await noFocus(p7);
  ok(N4 === '텃밭 둘째 칸, 빈 칸, 씨앗이 없어' && w7.had && w7.seeds === 2 && nf5 && N5[1] === '텃밭 둘째 칸, 빈 칸, 씨앗 심기', '주간 선물(씨앗 ' + w7.seeds + ')을 받으면 바깥 단추도 «' + N5[1] + '» (전 «' + N4 + '»)');
  await c7.close();

  /* 11. 11-13: 돌리고(요 18°) 2× 로 키워 손가락으로 밀어, 가운데 칸이 화면 왼쪽 끝에 7 px 쯤 보이면 (8 px 아래라 그 칸 단추는 숨는다) 그 흙 · 테를 톡 해도 아무 칸도 안 심긴다.
     예전엔 맞은 칸 단추가 없으면 단추 칸 상자로 내려가, 앞에 겹친 셋째 칸을 심었다. 칸 상자 · 흙은 장면의 투영과 레이캐스트로 찾는다 */
  var c8 = await ctxOf({ rec: REC(USER({ seeds: 60 })) }), p8 = await tab(c8); await outside(p8);
  await p8.evaluate(function () { APP.scene.setLook({ yaw: 18 }); APP.scene.zoomStep(6); });
  var cdp8 = await c8.newCDPSession(p8);
  function box1() { return p8.evaluate(function () { var d = APP.scene.plotsDebug(), c = d.c[1], l = 1e9, r = -1e9; for (var k = 0; k < 8; k++) { var q = __xp([c[0] + (k & 1 ? 0.4 : -0.4), c[1] - 0.07 + (k & 2 ? 0.75 : 0), c[2] + (k & 4 ? 0.4 : -0.4)]); l = Math.min(l, q[0]); r = Math.max(r, q[0]); } return { l: l, r: r, pan: APP.scene.pan() }; }); }
  async function swipe8(dx) {   /* 한 손가락 가로 밀기 (끝에서 멈췄다 떼어 관성 없음) → 밀기가 쉴 때까지 */
    var x0 = 180 - dx / 2, y0 = 300;
    await cdp8.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0, id: 1 }] });
    for (var i = 1; i <= 10; i++) await cdp8.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + dx * i / 10, y: y0, id: 1 }] });
    await p8.waitForTimeout(150); await cdp8.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p8.waitForFunction(function () { return !APP.scene.pan().mode; }, null, { timeout: WAIT, polling: 50 });
  }
  var b8 = await box1(), vis8 = b8.r;
  for (var it = 0; it < 8 && !(vis8 >= 6 && vis8 <= 7.8); it++) { var want = 7 - vis8, mv = Math.abs(want) < 12 ? (want > 0 ? 40 : -40) : Math.max(-200, Math.min(200, want)); await swipe8(mv); if (Math.abs(want) < 12) await swipe8(-mv + want); b8 = await box1(); vis8 = b8.r; }
  await frames(p8);
  var e8 = await p8.evaluate(function () {
    var d = APP.scene.plotsDebug(), cam = APP.scene.camera, ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), cv = document.getElementById('scene').getBoundingClientRect(), vis = [], pts = [], bad = [];
    APP.scene.scene.updateMatrixWorld(); APP.scene.scene.traverseVisible(function (o) { if (o.isMesh && o.material && o.material.visible !== false) vis.push(o); });
    for (var y = cv.top + 0.5; y < cv.bottom; y += 1) for (var x = cv.left + 0.5; x < cv.left + 8; x += 1) {
      ndc.set(((x - cv.left) / cv.width) * 2 - 1, -((y - cv.top) / cv.height) * 2 + 1); ray.setFromCamera(ndc, cam);
      var h = ray.intersectObjects(vis, false); if (!h.length) continue; var q = h[0].point;
      if (Math.abs(q.x - d.c[1][0]) <= 0.39 && Math.abs(q.z - d.c[1][2]) <= 0.39 && q.y > 0.05 && q.y < 0.8) { var k = APP.scene.pickAt(x, y); pts.push([x, y]); if (k) bad.push(k.id + '@' + x + ',' + y); }
    }
    return { btn: [0, 1, 2].map(function (i) { return !document.getElementById('btn-plot' + i).hidden; }), pts: pts, bad: bad };
  });
  var taps8 = e8.pts.filter(function (q, i) { return i % 4 === 3 || i === e8.pts.length - 1; });   /* 흙 · 테 점의 넷에 하나 (아래 끝 포함) */
  await p8.evaluate(function () { window.__ups = 0; window.addEventListener('pointerup', function () { window.__ups++; }, true); });   /* 장면은 pointerup 에서 바로 처리한다 → 다 셌으면 다 처리됐다 */
  for (var t8 of taps8) await p8.touchscreen.tap(t8[0], t8[1]);
  var f8 = await p8.waitForFunction(function (n) { return window.__ups >= n; }, taps8.length, { timeout: WAIT, polling: 50 }).then(function () { return p8.evaluate(function () {
    document.getElementById('btn-plot2').click();   /* 끝으로 셋째 칸 단추: 빈 칸이면 심는다 (앞의 톡이 셋째 칸을 심었으면 물을 준다) */
    var u = APP.state.user; return { g: u.garden.map(function (g) { return g ? g.water : null; }), seeds: u.seeds }; }); }, function () { return null; });
  console.log('   화면 끝 칸:', JSON.stringify({ vis: vis8, pan: b8.pan, btn: e8.btn, pts: e8.pts.length, bad: e8.bad.slice(0, 4), taps: taps8, after: f8 }));
  ok(vis8 >= 6 && vis8 <= 7.8 && e8.btn[0] === false && e8.btn[1] === false && e8.btn[2] === true && taps8.length >= 3 && e8.bad.length === 0 && !!f8 && JSON.stringify(f8.g) === '[null,null,0,null,null,null]' && f8.seeds === 59,
    '돌리고 키워 민 화면: 둘째 칸이 왼쪽 끝에 ' + (+vis8).toFixed(1) + ' px (단추 숨음) · 그 흙 ' + e8.pts.length + '점은 아무 칸도 아님 (옆 칸 ' + e8.bad.length + ') · 진짜 톡 ' + taps8.length + '번 뒤 셋째 칸 톡 → 밭 ' + JSON.stringify(f8 && f8.g) + ' · 씨앗 ' + (f8 && f8.seeds));
  await c8.close();

  /* 12. 11-13: 산책 중 (바깥 밭 단추가 떠 있는 유일한 때) 다른 탭이 주간 선물을 받아 씨앗이 생기면 이 탭의 바깥 단추 이름도 곧바로 '씨앗 심기' —
     다른 탭 기록은 산책이 끝날 때까지 다시 그리기를 미루지만 단추 이름은 기록만 읽는다. 산책이 그 사이 끝나지 않게 바깥이 뜬 뒤 가짜 시계를 세운다 (둘 다 같은 문맥 시계) */
  var c9 = await ctxOf({ rec: REC(USER({ seeds: 0, week: WEEK5 })) });
  await c9.clock.install();
  var q1 = await tab(c9), q2 = await tab(c9);
  var go9 = await q1.evaluate(function () { return APP.importEvents([{ type: 'depart', t: 0, hint: '' }, { type: 'peek', t: 60000, target: { kind: 'room', id: 'hat' }, status: 'builtin', aside: '모자' }, { type: 'return', t: 120000, reason: 'enough' }, { type: 'wrap_up', t: 120100, reaction: '덤덤' }]); });
  /* 11-15: 산책 중엔 바깥 화면 왼쪽 아래 마당 단추로 마당에 나가 밭 단추를 본다 (바깥 화면엔 밭이 없다) */
  var ext9 = await q1.waitForFunction(function () { var y = document.getElementById('btn-yard'); return APP.scene.view() === 'exterior' && !y.hidden && y.dataset.spot === 'edge' && [0, 1, 2, 3, 4, 5].every(function (i) { return document.getElementById('btn-plot' + i).hidden; }); }, null, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  if (ext9) await q1.evaluate(function () { document.getElementById('btn-yard').click(); });
  var up9 = ext9 && await q1.waitForFunction(function () { return APP.scene.view() === 'yard' && [0, 1, 2].every(function (i) { return !document.getElementById('btn-plot' + i).hidden; }); }, null, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  var now9 = await q1.evaluate(function () { return Date.now(); });
  for (var k9 = 0; k9 < 5; k9++) { try { await q1.clock.pauseAt(now9 + 500 + k9 * 2000); break; } catch (e) { now9 = await q1.evaluate(function () { return Date.now(); }); } }
  var L0 = await labels(q1);
  var w9 = await q2.evaluate(function () { document.getElementById('btn-bag').click(); var c = document.getElementById('week-claim'), had = !!c; if (c) c.click(); document.getElementById('bag-close').click(); return { had: had, seeds: APP.state.user.seeds }; });
  var s9 = null;   /* 시계가 서 있어 waitForFunction 대신 evaluate 로 그 상태를 기다린다 (storage 이벤트는 타이머가 아니다) */
  for (var i9 = 0; i9 < 400 && !(s9 && s9.seeds === 2); i9++) s9 = await q1.evaluate(function () { return { seeds: APP.state.user.seeds, busy: document.getElementById('btn-go').classList.contains('away'), view: APP.scene.view(),
    btn: [0, 1, 2].map(function (i) { return !document.getElementById('btn-plot' + i).hidden; }), L: [0, 1, 2].map(function (i) { return document.getElementById('btn-plot' + i).getAttribute('aria-label'); }) }; });
  console.log('   산책 중 다른 탭 씨앗:', JSON.stringify({ go: go9, up: up9, L0: L0, claim: w9, after: s9 }));
  ok(go9 && up9 && L0[1] === '텃밭 둘째 칸, 빈 칸, 씨앗이 없어' && w9.had && w9.seeds === 2 && !!s9 && s9.seeds === 2 && s9.busy && s9.view === 'yard' && s9.btn.every(Boolean) && s9.L.every(function (l, i) { return l === '텃밭 ' + ['첫째', '둘째', '셋째'][i] + ' 칸, 빈 칸, 씨앗 심기'; }),
    '산책 중 (바깥 화면엔 밭 없음 ' + ext9 + ' → 마당) 다른 탭이 주간 선물(씨앗 ' + w9.seeds + ')을 받으면 마당 단추 이름도 «' + (s9 && s9.L[1]) + '» (전 «' + L0[1] + '») · 산책 중 ' + (s9 && s9.busy));
  /* 11-13 (재검): 산책 중 다른 탭이 밭을 바꾸면 (첫째 칸에 심기) 이 탭의 바깥 그림도 곧바로 — 예전엔 이름만 바뀌어 빈 칸 그림 위에 '씨앗' 이름이 붙었다 (거두면 꽃이 그대로 그려졌다) */
  var p9 = await q2.evaluate(function () { document.getElementById('btn-plot0').click(); var g = APP.state.user.garden[0]; return g ? g.water : null; });
  var g9 = null;
  for (var j9 = 0; j9 < 400 && !(g9 && g9.scene[0] === 0); j9++) g9 = await q1.evaluate(function () { return { scene: APP.scene.garden().map(function (g) { return g ? g.water : null; }), L0: document.getElementById('btn-plot0').getAttribute('aria-label'), busy: document.getElementById('btn-go').classList.contains('away') }; });
  ok(p9 === 0 && !!g9 && g9.busy && JSON.stringify(g9.scene) === '[0,null,null]' && g9.L0 === '텃밭 첫째 칸, 씨앗, 물 주기',
    '산책 중 다른 탭이 첫째 칸에 심으면 바깥 그림도 곧바로 ' + JSON.stringify(g9 && g9.scene) + ' · 이름 «' + (g9 && g9.L0) + '» · 산책 중 ' + (g9 && g9.busy));
  await c9.close();

  /* 13. 11-15 마당: 다락 뒷벽 문간(문어 산책 문)을 진짜 손가락으로 톡 → 마당 · 현관 톡 → 다락 · 함께한 날 6 → 세 칸, 7 → 넷, 15 → 다섯, 30 → 여섯 (잠긴 칸은 단추도 그림도 없다) ·
     새 칸 한 줄은 한 번 (알린 칸 수를 기록에) · 마당에서 심기 · 물 · 거두기 → 염료 · 주간 할 일이 센다 · 세 칸에 심어 둔 옛 기록은 자리 · 내용 그대로 (뒤에 빈 칸만) · 출발 의식 동안에도 마당 문이 열려 있고 (11-24) 귀가 의식 동안은 기다린다 */
  function DAYS(n) { var out = []; for (var i = 0; i < n; i++) out.push(new Date(Date.UTC(2026, 8, 1) + i * 864e5).toISOString().slice(0, 10)); return out; }
  var Y3 = [{ color: 'red', water: 2, wateredDay: '' }, { color: 'blue', water: 1, wateredDay: '' }, { color: 'green', water: 0, wateredDay: '' }];
  var WK0 = { key: WK, q: ['ask', 'run', 'water', 'plant', 'harvest', 'furn', 'loft'].map(function (id) { return { id: id, n: 0, rr: 0 }; }), claimed: false };
  var recY = REC(USER({ seeds: 3, garden: JSON.parse(JSON.stringify(Y3)), week: WK0 })); recY.octopus.days = DAYS(7);
  var cY = await ctxOf({ rec: recY });
  await cY.addInitScript({ content: "window.__toasts = []; document.addEventListener('DOMContentLoaded', function () { var t = document.getElementById('toast'); if (!t) return; new MutationObserver(function (ms) { if (t.classList.contains('show') && ms.some(function (m) { return m.type === 'childList'; })) window.__toasts.push(t.textContent); }).observe(t, { childList: true, attributes: true, attributeFilter: ['class'] }); });" });
  var pY = await tab(cY);
  var NEWP = '마당에 밭 한 칸이 새로 생겼어';
  var toldY = await pY.waitForFunction(function (w) { return window.__toasts.indexOf(w) >= 0; }, NEWP, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  var y0 = await pY.evaluate(function () { var d = JSON.parse(localStorage.getItem('ppolppol_v2')).user; return { told: d.plotTold, garden: d.garden, mem: APP.state.user.garden.slice(0, 3), n: APP.scene.garden().length, yb: (function () { var b = document.getElementById('btn-yard'); return { hidden: b.hidden, spot: b.dataset.spot, label: b.getAttribute('aria-label') }; })() }; });
  ok(toldY && y0.told === 4 && y0.n === 4 && JSON.stringify(y0.mem) === JSON.stringify(Y3) && y0.garden.length === 6 && JSON.stringify(y0.garden.slice(0, 3)) === JSON.stringify(Y3) && y0.garden.slice(3).every(function (g) { return g === null; }),
    '함께한 날 7: 한 줄 «' + NEWP + '» · 알린 칸 ' + y0.told + ' · 열린 칸 ' + y0.n + ' · 옛 세 칸은 자리 · 내용 그대로, 뒤에 빈 칸 셋 (' + JSON.stringify(y0.garden) + ')');
  await pY.waitForFunction(function () { return !APP.goResting && !document.querySelector('dialog[open]'); }, null, { timeout: WAIT });
  var dr = await pY.evaluate(function () { var b = document.getElementById('btn-yard'), r = b.getBoundingClientRect(); return { hidden: b.hidden, spot: b.dataset.spot, x: r.left + r.width / 2, y: r.top + r.height * 0.6 }; });
  if (!dr.hidden) await pY.touchscreen.tap(dr.x, dr.y);
  var inY = await pY.waitForFunction(function () { return APP.scene.view() === 'yard' && APP.scene.player().place === 'yard' && APP.scene.room() === 'yard' && [0, 1, 2, 3].every(function (i) { return !document.getElementById('btn-plot' + i).hidden; }) && document.getElementById('btn-plot4').hidden && document.getElementById('btn-plot5').hidden && !document.getElementById('btn-yard-door').hidden; }, null, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  var y1 = await pY.evaluate(function () { return { title: document.getElementById('scene').getAttribute('aria-label'), desc: document.getElementById('scene-desc').textContent, oct: APP.scene.octScreenPos(), door: document.getElementById('btn-yard-door').getAttribute('aria-label') }; });
  ok(dr.spot === 'over' && !dr.hidden && y0.yb.label === '마당으로' && inY && y1.title === '마당' && y1.oct === null && /텃밭 4칸/.test(y1.desc) && y1.door === '집으로',
    '다락 뒷벽 문간(«' + y0.yb.label + '») 을 손가락으로 톡 → 마당 (밭 단추 넷 · 다섯째 · 여섯째 없음 · 문어 없음 · «' + y1.desc + '»)');
  /* 마당에서 손가락으로: 넷째 칸 심기 · 둘째 칸 물 · 첫째 칸 거두기 */
  async function tapPlot(i) { var r = await pY.evaluate(function (i) { var q = document.getElementById('btn-plot' + i).getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, i); await pY.touchscreen.tap(r[0], r[1]); }
  await tapPlot(3); var a3 = await pY.waitForFunction(function () { return !!APP.state.user.garden[3]; }, null, { timeout: 20000, polling: 50 }).then(function () { return true; }, function () { return false; });
  await tapPlot(1); var a1y = await pY.waitForFunction(function () { return APP.state.user.garden[1].water === 2; }, null, { timeout: 20000, polling: 50 }).then(function () { return true; }, function () { return false; });
  await tapPlot(0); var a0y = await pY.waitForFunction(function () { return APP.state.user.garden[0] === null; }, null, { timeout: 20000, polling: 50 }).then(function () { return true; }, function () { return false; });
  var y2 = await pY.evaluate(function () { var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user, q = {}; u.week.q.forEach(function (x) { q[x.id] = x.n; }); return { seeds: u.seeds, dyes: u.dyes, g: u.garden.map(function (g) { return g ? g.water : null; }), q: q, scene: APP.scene.garden().map(function (g) { return g ? g.water : null; }) }; });
  ok(a3 && a1y && a0y && y2.seeds === 2 && y2.dyes.red === 1 && JSON.stringify(y2.g) === '[null,2,0,0,null,null]' && JSON.stringify(y2.scene) === '[null,2,0,0]' && y2.q.plant === 1 && y2.q.water === 1 && y2.q.harvest === 1,
    '마당에서 톡: 넷째 칸 심기 · 둘째 칸 물 (꽃) · 첫째 칸 거두기 → 빨강 염료 1 · 주간 할 일 심기 ' + y2.q.plant + ' · 물 ' + y2.q.water + ' · 거두기 ' + y2.q.harvest + ' · 밭 ' + JSON.stringify(y2.g));
  var bagY = await pY.evaluate(function () { document.getElementById('btn-bag').click(); var o = { plots: document.querySelectorAll('#bag-body .bag-plot').length, note: [].map.call(document.querySelectorAll('#bag-body .set-note'), function (x) { return x.textContent; }).join(' | ') }; document.getElementById('bag-close').click(); return o; });
  ok(bagY.plots === 0 && !/밭/.test(bagY.note) && /빨강 1/.test(bagY.note), '살림 시트: 밭 단추 없음 · 심은 칸이 있으면 밭 한 줄도 없음 (12-01 P0-11) · 염료 수는 그대로 (' + bagY.note.slice(-40) + ')');
  /* 현관 톡 → 다락 */
  await pY.waitForFunction(function () { return !APP.goResting && !document.querySelector('dialog[open]'); }, null, { timeout: WAIT });
  var hd = await pY.evaluate(function () { var q = document.getElementById('btn-yard-door').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
  await pY.touchscreen.tap(hd[0], hd[1]);
  var backY = await pY.waitForFunction(function () { return APP.scene.view() === 'attic' && !APP.scene.room() && APP.scene.player().place === 'attic'; }, null, { timeout: WAIT, polling: 100 }).then(function () { return true; }, function () { return false; });
  ok(backY, '마당 현관을 손가락으로 톡 → 다락 (내 캐릭터도 다락)');
  /* 함께한 날로 열리는 칸 수 */
  var cnt = await pY.evaluate(function (D) { var out = {}; [6, 7, 14, 15, 29, 30, 40].forEach(function (n) { APP.state.octopus.days = D.slice(0, n); APP.renderAll(); out[n] = APP.scene.garden().length; }); APP.state.octopus.days = D.slice(0, 7); APP.renderAll(); return out; }, DAYS(40));
  ok(JSON.stringify(cnt) === JSON.stringify({ 6: 3, 7: 4, 14: 4, 15: 5, 29: 5, 30: 6, 40: 6 }), '함께한 날 → 열린 칸: ' + JSON.stringify(cnt));
  /* 다시 열어도 한 줄은 다시 안 뜬다 (알린 칸 수 = 열린 칸 수) */
  await pY.reload(); await pY.waitForSelector('#btn-go:not(.away)', { timeout: WAIT });
  var y3 = await pY.evaluate(function () { return { told: APP.state.user.plotTold, open: APP.scene.garden().length }; });
  ok(y3.told === 4 && y3.open === 4, '다시 열어도 알린 칸 ' + y3.told + ' = 열린 칸 ' + y3.open + ' (그 한 줄은 다시 없다)');
  /* 출발 의식 동안 (11-24 바뀜 — 주인: "문어 산책 보낸 뒤에 … 캐릭터는 캐릭터대로 할 일"): 마당 문 단추가 보이고 goRoom('yard') 로 나간다. 문어는 다락에서 제 걸음으로 나간다 */
  await pY.waitForFunction(function () { return !APP.goResting && !document.querySelector('dialog[open]'); }, null, { timeout: WAIT });
  var dep = await pY.evaluate(function () { window.__dep = new Promise(function (r) { APP.scene.departCeremony(r); }); return new Promise(function (res) { requestAnimationFrame(function () { requestAnimationFrame(function () { var b = document.getElementById('btn-yard'), hid = b.hidden, cer0 = APP.scene.ceremony(); Promise.resolve(APP.goRoom('yard')).then(function (r) { res({ cer: cer0, hidden: hid, r: r, view: APP.scene.view() }); }); }); }); }); });
  await pY.evaluate(function () { return window.__dep; });
  ok(dep.cer === 'depart' && !dep.hidden && dep.r && dep.r.ok === true && dep.view === 'yard', '문어 출발 의식 동안에도 마당 문이 보이고 · 마당으로 나간다 (' + JSON.stringify(dep.r) + ')');
  /* 귀가 의식 동안 (문어가 그 문간으로 들어온다) 은 그대로 막는다 (11-24 검토: 남은 문 잠금도 시험): 마당 현관 단추는 숨고 goRoom('attic') 은 'ceremony' 로 기다리라고 돌려준다 */
  var ret = await pY.evaluate(function () { window.__ret = new Promise(function (r) { APP.scene.returnCeremony(r); }); return new Promise(function (res) { requestAnimationFrame(function () { requestAnimationFrame(function () { var b = document.getElementById('btn-yard-door'), hid = !b || b.hidden, cer0 = APP.scene.ceremony(); Promise.resolve(APP.goRoom('attic')).then(function (r) { res({ cer: cer0, hidden: hid, r: r, view: APP.scene.view() }); }); }); }); }); });
  await pY.evaluate(function () { return window.__ret; });
  ok(ret.cer === 'return' && ret.hidden && ret.r && ret.r.ok === false && ret.r.reason === 'ceremony' && ret.view === 'yard', '문어 귀가 의식 동안엔 마당 현관이 기다린다 (단추 숨음 · ' + JSON.stringify(ret.r) + ')');
  await cY.close();
  reportErrors(bag, 'X');
}

/* E2. 장면 톡 뒤 따라오는 진짜 click (11-15 4차 갈래 E): 장면이 pointerup 에서 단추를 누르고 시트가 열리면, 브라우저가 같은 손가락의 click 을 그 자리에 또 보낸다 —
   시트 바깥이면 닫히고(재봉틀이 첫 톡에 안 열리던 결함) 안이면 염료 칩이 눌렸다. 진짜 손가락(touchscreen.tap)으로 재봉틀을 톡 → 시트가 열린 채 · 칩은 안 눌림 (토스트 · 조개 그대로).
   관성으로 흐르는 중에 단추를 톡 해도 연다 (예전엔 멈추기만). 세트 도감은 접힌 한 줄 · 시트는 화면 반쯤 */
/* 11-18 6차 (주인: "폰이랑 컴퓨터 기준 중앙에서 오른쪽으로 뽈뽈"): 로딩 문어 — app.js 를 붙잡아 덮개를 세워 두고 잰다.
   가운데에서 출발 (±1 기기 px) · 크기 56u × 39u (u = max(round(2·dpr), floor(짧은 변·dpr/200)) / dpr) · 0.5 초에 아트 26 px (52 px/초 ±10 %) · 자리와 크기는 기기 px 정수 ·
   동작 줄이기면 가운데 멈춤 · 최소 1.0 초 (booted 가 일찍 와도 boot-min 전엔 안 걷힘) · 아무것도 안 붙잡으면 첫 표시부터 ≥ 1.0 초 뒤 booted 와 함께 걷힘 */
async function bootCrawl(browser) {
  var holdApp = function (route) { return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* held back by tools/smoke.js */' }); };
  var probe = function () {
    var e = document.querySelector('#boot .boot-oct'), cross = e.getAnimations().filter(function (a) { return a.animationName === 'boot-cross'; })[0], dpr = devicePixelRatio, vw = innerWidth, vh = innerHeight;
    var U = Math.max(Math.round(2 * dpr), Math.floor(Math.min(vw, vh) * dpr / 200)), u = U / dpr, cs = getComputedStyle(e);
    function at(t) { if (cross) { cross.pause(); cross.currentTime = t; } var r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }
    var a0 = at(0), a5 = at(500); if (cross) cross.play();
    return { dpr: dpr, u: u, U: U, cross: !!cross, cw: parseFloat(cs.width), ch: parseFloat(cs.height), a0: a0, a5: a5, cx0: Math.round((vw / 2 - 28 * u) * dpr) / dpr, cy0: Math.round((vh / 2 - 19.5 * u) * dpr) / dpr };
  };
  function whole(v, dpr) { return Math.abs(v * dpr - Math.round(v * dpr)) < 0.06; }
  for (var V of [[360, 740, 2], [412, 915, 2.625], [1280, 800, 1]]) {
    var tag = V[0] + 'x' + V[1] + '@' + V[2];
    var c = await browser.newContext({ viewport: { width: V[0], height: V[1] }, deviceScaleFactor: V[2], locale: 'ko-KR' });
    var p = await c.newPage(); await p.route(/\/js\/app\.js$/, holdApp);
    await p.goto(INDEX + '?dev=0&intro=0'); await p.waitForSelector('#boot .boot-oct'); await p.waitForTimeout(150);
    var b = await p.evaluate(probe);
    var mv = (b.a5.x - b.a0.x) / b.u;
    ok(b.cross && Math.abs(b.a0.x - b.cx0) * b.dpr <= 1 && Math.abs(b.a0.y - b.cy0) * b.dpr <= 1, '11-18 로딩 문어 ' + tag + ': 가운데에서 출발 (x ' + b.a0.x.toFixed(2) + ' · 기대 ' + b.cx0.toFixed(2) + ')');
    ok(Math.abs(b.cw - 56 * b.u) < 0.02 && Math.abs(b.ch - 39 * b.u) < 0.02 && (V[2] !== 1 || V[0] !== 1280 || b.u === 4), '11-18 로딩 문어 ' + tag + ': 크기 56u × 39u (u ' + b.u.toFixed(3) + ' CSS px = 기기 ' + b.U + ' px · ' + b.cw.toFixed(2) + '×' + b.ch.toFixed(2) + ')');
    ok(Math.abs(mv - 26) <= 2.6, '11-18 로딩 문어 ' + tag + ': 0.5 초에 아트 ' + mv.toFixed(1) + ' px 오른쪽 (52 px/초 ±10 %)');
    ok([b.a0.x, b.a5.x, b.a0.y, b.a0.w, b.a0.h].every(function (v) { return whole(v, b.dpr); }), '11-18 로딩 문어 ' + tag + ': 자리 · 크기가 기기 px 정수 (' + [b.a0.x, b.a5.x, b.a0.w].map(function (v) { return (v * b.dpr).toFixed(2); }).join(' · ') + ')');
    if (V[0] === 360) {   /* 최소 1.0 초: booted 를 일찍 붙여도 boot-min 전엔 덮개가 그대로.
        11-24: booted 는 새 쪽에서 #boot 가 생기는 순간 붙인다 (MutationObserver) — 예전엔 'load' · 문어 재기 뒤에 붙여서, CI 러너가 느린 날엔 이미 1 초가 지나 boot-min 이 붙은 뒤였다 (CI d5e0582 스모크 Z: min true · early none) */
      var pm = await c.newPage(); await pm.route(/\/js\/app\.js$/, holdApp);
      await pm.addInitScript(function () {
        var done = false;
        function go() {
          var b = document.getElementById('boot'); if (done || !b) return; done = true;
          var de = document.documentElement, t0 = performance.now(), min = de.classList.contains('boot-min');
          de.classList.add('booted');
          var d = getComputedStyle(b).display;
          (function w() { if (getComputedStyle(b).display === 'none') window.__bootMin = { early: d, min: min, at: performance.now() - t0 }; else setTimeout(w, 20); })();
        }
        new MutationObserver(function (m, o) { go(); if (done) o.disconnect(); }).observe(document, { childList: true, subtree: true });
      });
      await pm.goto(INDEX + '?dev=0&intro=0', { waitUntil: 'commit' });
      await pm.waitForFunction(function () { return !!window.__bootMin; }, null, { timeout: 8000 }).catch(function () {});
      var mc = await pm.evaluate(function () { return window.__bootMin || null; });
      await pm.close();
      ok(!!mc && !mc.min && mc.early !== 'none' && mc.at < 1200, '11-18 로딩 최소 1.0 초: 일찍 온 booted 에도 덮개가 남았다가 boot-min 과 함께 걷힘 (' + JSON.stringify(mc) + ')');
    }
    await c.close();
  }
  var c2 = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', reducedMotion: 'reduce' });
  var p2 = await c2.newPage(); await p2.route(/\/js\/app\.js$/, holdApp);
  await p2.goto(INDEX + '?dev=0&intro=0'); await p2.waitForSelector('#boot .boot-oct'); await p2.waitForTimeout(400);
  var rm = await p2.evaluate(function () { var e = document.querySelector('#boot .boot-oct'), r = e.getBoundingClientRect(); return { n: e.getAnimations().length, x: r.left, mid: innerWidth / 2 - r.width / 2, bp: getComputedStyle(e).backgroundPosition, min: document.documentElement.classList.contains('boot-min') }; });
  ok(rm.n === 0 && Math.abs(rm.x - rm.mid) <= 0.5 && /^0(px)? 0(px)?$/.test(rm.bp) && rm.min, '11-18 로딩 문어 동작 줄이기: 가운데 멈춘 첫 칸 · 최소 시간 없음 (' + JSON.stringify(rm) + ')');
  await c2.close();
  var c3 = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, locale: 'ko-KR' });
  await c3.addInitScript({ content: "window.__ppolAwakeMs = 0; (function () { var r = window.__cov = { shown: null, hide: null, booted: null }; requestAnimationFrame(function t() { var b = document.getElementById('boot'); if (b) { var d = getComputedStyle(b).display; if (d !== 'none' && r.shown == null) r.shown = performance.now(); if (d === 'none' && r.shown != null) { r.hide = performance.now(); r.booted = document.documentElement.classList.contains('booted'); return; } } requestAnimationFrame(t); }); })();" });
  var p3 = await c3.newPage(); await p3.goto(INDEX + '?dev=0&intro=0');
  await p3.waitForFunction(function () { return window.__cov && window.__cov.hide != null; }, null, { timeout: 30000 });
  var cv = await p3.evaluate(function () { return window.__cov; });
  ok(cv.booted && cv.hide - cv.shown >= 950, '11-18 로딩 덮개 (아무것도 안 붙잡음, 1280×800@1): 첫 표시부터 ' + Math.round(cv.hide - cv.shown) + ' ms 뒤 booted 와 함께 걷힘 (≥ 1.0 초)');
  await c3.close();
}

async function scenarioSceneTap(browser) {
  console.log('\n== Z2. 장면 톡: 재봉틀 첫 톡 · 관성 중 톡 · 재봉틀 시트 크기');
  var bag = []; bag.ignored = [];
  var RED = '#e8463c', BORN = '2026-11-06T10:00:00.000Z';
  var rec = { v: 2, octopus: { name: '뚜루', born: BORN, trips: 0, invites: 5, days: ['2026-11-06', '2026-11-07', '2026-11-08', '2026-11-09', '2026-11-10'], affinity: {}, visits: {}, state: 'idle', color: RED,
    colors: [{ at: BORN, date: '2026-11-06', color: RED, how: 'first', by: 'player' }] }, room: { lantern: 5, souvenirs: [], posterOrder: [] }, trips: [], notes: {}, curiosityNotes: [], salon: { asks: [] },
    settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: RED, flipped: false, pixelFont: true, albumSeen: 0 } };
  var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: 'ko-KR', colorScheme: 'light', hasTouch: true, isMobile: true });
  await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
  var page = await ctx.newPage(); watchErrors(page, bag);
  if (useStubs) { await page.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') }); if (haveReal) await page.route(/\/js\/(world|brain)\.js$/, function (route) { return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed by tools/smoke.js */' }); }); }
  await page.addInitScript({ content: "if (!localStorage.getItem('__e2_seed')) { localStorage.setItem('__e2_seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(rec)) + "); } window.__ppolTest = { today: '2026-11-10' };" });
  /* 11-15 5차 검증 K-1: 부엌 쪽 (cook.html) 에서만 — 그림 기록 (paint) · <html> 에 ck-embed 가 붙은 때 · 프레임마다 문 (.ck-home) 이 그려졌나 */
  await page.addInitScript(function () {
    if (!/cook\.html$/.test(location.pathname)) return;
    var r = window.__ckBoot = { embedAt: null, paints: [], homeFrames: 0, frames: 0 };
    try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { r.paints.push([e.name, e.startTime]); }); }).observe({ type: 'paint', buffered: true }); } catch (e) { /* 기록 없음 → 아래 검사가 실패로 본다 */ }
    function on(de) { function see() { if (r.embedAt === null && de.classList.contains('ck-embed')) r.embedAt = performance.now(); } see(); new MutationObserver(see).observe(de, { attributes: true, attributeFilter: ['class'] }); }
    if (document.documentElement) on(document.documentElement);
    else new MutationObserver(function (m, ob) { if (document.documentElement) { ob.disconnect(); on(document.documentElement); } }).observe(document, { childList: true });
    requestAnimationFrame(function tick() { var h = document.querySelector('.ck-home'), cs = h && getComputedStyle(h); r.frames++; if (cs && cs.display !== 'none' && cs.visibility !== 'hidden') r.homeFrames++; if (r.frames < 400) requestAnimationFrame(tick); });
  });
  await page.goto(INDEX + '?dev=0&intro=0');
  await page.waitForFunction(function () { return window.APP && APP.sceneMode && !APP.goResting && !document.getElementById('btn-go').classList.contains('away'); }, null, { timeout: 30000 });
  /* 0. 로딩 문어 (11-15): 정적 HTML 에 #boot (스크립트 전부터) · 그 전엔 2D 벡터 문어를 숨기는 규칙 · 게임이 서면 걷힌다 */
  var html0 = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  var bootStatic = /<body>\s*<div id="boot" aria-hidden="true"><i class="boot-oct"><\/i><\/div>/.test(html0) && html0.indexOf('html:not(.booted) #oct-svg { visibility: hidden; }') > 0 && /loading_oct\.png/.test(html0);
  var bootDone = await page.waitForFunction(function () { var b = document.getElementById('boot'); return document.documentElement.classList.contains('booted') && b && getComputedStyle(b).display === 'none'; }, null, { timeout: 10000 }).then(function () { return true; }, function () { return false; });
  ok(bootStatic && bootDone, '로딩 문어: 정적 HTML 의 첫 줄 #boot (스크립트 전부터 · 벡터 문어는 숨김) · 게임이 서면 걷힌다');
  await bootCrawl(browser);
  if (await page.evaluate(function () { return APP.sceneMode !== '3d'; })) { console.log('   (3D 장면이 없어 건너뜀)'); await ctx.close(); return; }
  await page.evaluate(function () { return APP.goRoom('loft'); });
  await page.waitForFunction(function () { var e = document.getElementById('btn-sew'); return APP.room === 'loft' && e && !e.hidden && e.getBoundingClientRect().width > 0 && !APP.goResting; }, null, { timeout: 20000 });
  await page.waitForTimeout(600);
  /* 1. 진짜 손가락 톡 (단추 칸 가운데 · 위쪽) */
  var taps = [];
  for (var f of [[0.5, 0.5], [0.3, 0.25]]) {
    var r = await page.evaluate(function () { window.__toasts = []; var q = document.getElementById('btn-sew').getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height, shells: APP.state.user.shells, dye: APP.state.user.dye || null }; });
    await page.touchscreen.tap(r.x + r.w * f[0], r.y + r.h * f[1]);
    var opened = await page.waitForSelector('#sew-sheet[open]', { timeout: 5000 }).then(function () { return true; }, function () { return false; });
    await page.waitForTimeout(900);   /* 따라오는 click 이 올 틈 (800 ms 막이 지난 뒤에도 열려 있는지) */
    taps.push(await page.evaluate(function (r0) { var d = document.getElementById('sew-sheet'), q = d.getBoundingClientRect(); return { opened: true, open: d.open, toasts: (function () { var t = document.getElementById('toast'); return t && t.classList.contains('show') && /모자라|물들였어/.test(t.textContent) ? [t.textContent] : []; })(), shells: APP.state.user.shells === r0.shells, dye: (APP.state.user.dye || null) === r0.dye, frac: +(q.height / innerHeight).toFixed(2), sets: !!document.querySelector('#sew-body details.sew-sets:not([open]) > summary'), title: document.getElementById('sew-h').textContent }; }, r));
    taps[taps.length - 1].opened = opened;
    await page.evaluate(function () { document.getElementById('sew-close').click(); });
    await page.waitForFunction(function () { return !document.getElementById('sew-sheet').open && !APP.goResting; }, null, { timeout: 5000 });
    await page.waitForTimeout(700);
  }
  console.log('   재봉틀 톡:', JSON.stringify(taps));
  ok(taps.every(function (t) { return t.opened && t.open && !t.toasts.length && t.shells && t.dye; }), '진짜 손가락으로 재봉틀을 톡 하면 시트가 열린 채 남고, 그 톡이 염료 칩을 누르지 않는다 (알림 · 조개 · 옷 색 그대로)');
  ok(taps[0].frac <= 0.5 && taps[0].sets && taps[0].title === '재봉틀', '재봉틀 시트는 화면 반 이하 (' + taps[0].frac + ') · 제목 «' + taps[0].title + '» · 세트 도감은 접힌 한 줄');
  /* 11-15 (검증 O-3): 조개가 모자란 색 칸을 진짜 손가락으로 톡 → 긴 안내 글 대신 그 칸의 값 표가 짧게 흔들리고 알림은 조개 그림 + 모자란 수 한 줄 (읽어 주기는 예전 글 그대로) · 진동 없음 · 조개 · 옷 색 그대로.
     (위 검사의 알림 보기도 11-15 에 바꿨다: 이 문맥엔 알림 기록기 (__toasts) 가 없어 늘 비어 있었다 — 떠 있는 알림을 바로 본다) */
  await page.evaluate(function () { document.getElementById('btn-sew').click(); });
  await page.waitForSelector('#sew-sheet[open]', { timeout: 5000 }); await page.waitForTimeout(900);
  var sc0 = await page.evaluate(function () { window.__vib = []; navigator.vibrate = function (p) { window.__vib.push(p); return true; }; var b = [].filter.call(document.querySelectorAll('#sew-body .sew-chip'), function (x) { return !x.classList.contains('on') && !x.querySelector('.sew-cost.own'); })[0], q = b.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2, shells: APP.state.user.shells, dye: APP.state.user.dye || null }; });
  await page.touchscreen.tap(sc0.x, sc0.y); await page.waitForTimeout(120);
  var sc1 = await page.evaluate(function (r0) {
    var t = document.getElementById('toast'), vis = '', sr = [].filter.call(t.children, function (c) { return c.classList.contains('sr-only'); })[0], hid = t.querySelector('[aria-hidden="true"]');
    (function walk(n) { if (n.nodeType === 3) { vis += n.nodeValue; return; } if (n.nodeType !== 1 || n.classList.contains('sr-only')) return; [].forEach.call(n.childNodes, walk); })(t);
    return { show: t.classList.contains('show'), vis: vis, sr: sr ? sr.textContent : '', pic: !!(hid && hid.querySelector('.shell-amt .shell-ico')), shake: !!document.querySelector('#sew-body .sew-cost.furn-no'), vib: window.__vib.length, same: APP.state.user.shells === r0.shells && (APP.state.user.dye || null) === r0.dye };
  }, sc0);
  await page.evaluate(function () { document.getElementById('sew-close').click(); });
  await page.waitForFunction(function () { return !document.getElementById('sew-sheet').open && !APP.goResting; }, null, { timeout: 5000 });
  ok(sc0.shells < 6 && sc1.show && sc1.pic && sc1.vis === (6 - sc0.shells) + ' 모자라' && sc1.sr === '조개가 ' + (6 - sc0.shells) + '개 모자라. 다락방 달리기나 들어온 날 선물로 생겨' && sc1.shake && !sc1.vib && sc1.same,
    '조개가 모자란 색 칸: 알림은 조개 그림 + «' + sc1.vis + '» 한 줄 (읽어 주기 «' + sc1.sr + '») · 값 표가 흔들림 ' + sc1.shake + ' · 진동 ' + sc1.vib + ' · 조개 ' + sc0.shells + ' · 옷 색 그대로 ' + sc1.same);
  /* 11-18: 위층 마네킹 (흰 원피스) — 진짜 손가락으로 톡 하면 재봉틀과 같은 창. 단추 칸이 뜬다는 것은 장면의 단추 목록 (SPOT_KEYS) · 앱의 단추 표 (ROOM_SPOT) 에 마네킹이 들어 있다는 뜻 (둘 다 그 표의 줄 밖에서 덧붙인다) */
  var dl = await page.evaluate(function () { var e = document.getElementById('btn-sew-doll'), q = e.getBoundingClientRect(), k = APP.scene.pickAt(q.x + q.width / 2, q.y + q.height / 2); return { hidden: e.hidden, x: q.x, y: q.y, w: q.width, h: q.height, pick: k && k.id, title: e.getAttribute('title'), name: e.getAttribute('aria-label') || '' }; });
  await page.touchscreen.tap(dl.x + dl.w / 2, dl.y + dl.h / 2);
  var dlOpen = await page.waitForSelector('#sew-sheet[open]', { timeout: 5000 }).then(function () { return true; }, function () { return false; });
  await page.waitForTimeout(900);
  var dlStay = await page.evaluate(function () { return document.getElementById('sew-sheet').open; });
  await page.evaluate(function () { document.getElementById('sew-close').click(); });
  await page.waitForFunction(function () { return !document.getElementById('sew-sheet').open && !APP.goResting; }, null, { timeout: 5000 });
  ok(!dl.hidden && dl.w >= 44 && dl.h >= 44 && (dl.pick === 'sewDoll' || dl.pick === 'sew') && dl.title === null && /마네킹/.test(dl.name) && dlOpen && dlStay,
    '위층 마네킹을 진짜 손가락으로 톡 하면 재봉틀 창이 열린 채 남는다 (단추 칸 ' + Math.round(dl.w) + '×' + Math.round(dl.h) + ' · 장면 톡 = ' + dl.pick + ' · 이름 «' + dl.name + '» · title ' + dl.title + ')');
  await page.waitForTimeout(700);
  /* 2. 관성 중 톡: 느린 기계에선 CDP 손가락 사이가 길어 관성이 안 생긴다 → 페이지 안에서 8 ms 간격 합성 PointerEvent 로 밀어 놓고 그 사이 재봉틀 칸을 톡 */
  await page.evaluate(function () { APP.scene.zoomTo(9999); }); await page.waitForTimeout(600);
  var co = await page.evaluate(function () {
    var cv = document.querySelector('#scene3d canvas'), keep = cv.setPointerCapture; cv.setPointerCapture = function () {};
    function wait(ms) { var t = performance.now(); while (performance.now() - t < ms); }
    function ev(type, x, y, id) { cv.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1 })); }
    var q0 = document.getElementById('btn-sew').getBoundingClientRect(), x0 = q0.x + q0.width / 2, y0 = Math.max(120, q0.y - 40), dir = x0 > innerWidth / 2 ? 1 : -1;
    ev('pointerdown', x0, y0, 7); for (var i = 1; i <= 5; i++) { wait(8); ev('pointermove', x0 + dir * i * 4, y0, 7); } wait(4); ev('pointerup', x0 + dir * 20, y0, 7);
    var mode = APP.scene.pan().mode, q = document.getElementById('btn-sew').getBoundingClientRect(), x = q.x + q.width / 2, y = q.y + q.height / 2, k = APP.scene.pickAt(x, y);
    ev('pointerdown', x, y, 8); ev('pointerup', x, y, 8);
    cv.setPointerCapture = keep;
    /* 11-24: 장면 톡은 손 뗌 처리가 끝난 다음 차례에 연다 (scene3d afterUp — closedby="any" 가 그 손 뗌으로 바로 닫지 않게) → 메시지 한 차례 뒤에 본다 */
    return new Promise(function (res) { var ch = new MessageChannel(); ch.port1.onmessage = function () {
      var r = { mode: mode, pick: k && k.kind + ':' + k.id, open: document.getElementById('sew-sheet').open };
      document.getElementById('sew-sheet').close();
      res(r); }; ch.port2.postMessage(0); });
  });
  console.log('   관성 중 톡:', JSON.stringify(co));
  ok(co.mode === 'coast' && co.pick === 'spot:sew' && co.open, '관성으로 흐르는 중에 재봉틀을 톡 하면 멈추고 시트도 연다 (' + co.mode + ' · ' + co.pick + ')');
  /* 3. 놀이방 조리대 톡 → 부엌 (cook.html?embed=1 iframe) · 부엌의 닫기 → 놀이방 그대로 (장면 · 밀기 · 포커스는 조리대 단추) · 다시 열고 Esc 도 닫는다 */
  await page.evaluate(function () { APP.scene.zoomTo(1); return APP.goRoom('attic'); });
  await page.waitForFunction(function () { return APP.scene.view() === 'attic' && !APP.goResting; }, null, { timeout: 20000 }); await page.waitForTimeout(600);
  await page.evaluate(function () { return APP.goRoom('play'); });
  await page.waitForFunction(function () { var e = document.getElementById('btn-cook'); return APP.scene.view() === 'play' && e && !e.hidden && !APP.goResting; }, null, { timeout: 20000 }); await page.waitForTimeout(600);
  var cpt = await page.evaluate(function () { var q = document.getElementById('btn-cook').getBoundingClientRect(), F = [0.5, 0.35, 0.65, 0.2, 0.8]; for (var i = 0; i < F.length; i++) for (var j = 0; j < F.length; j++) { var x = q.x + q.width * F[j], y = q.y + q.height * F[i], k = APP.scene.pickAt(x, y); if (k && k.kind === 'spot' && k.id === 'counter') return { x: x, y: y, w: q.width, h: q.height, label: document.getElementById('btn-cook').getAttribute('aria-label'), pan: JSON.stringify(APP.scene.pan()) }; } return null; });
  var ck = { spot: !!cpt }, k2 = {};
  /* 11-21 7차 (T): 요리 쟁반은 없다 — 조리대 톡이 바로 부엌 덮개를 연다 (레시피 북은 부엌 안) */
  async function pickDish() { return page.waitForSelector('#cook-overlay[open]', { timeout: 5000 }).then(function () { return true; }, function () { return false; }); }
  function cookStore() { return page.evaluate(function () { return localStorage.getItem('ppolppol_cook_v0'); }); }
  if (cpt) {
    /* 11-18 (점검 rel-01): 부엌 쪽이 못 열리면 (cook.html 대신 빈 쪽 = 네트워크가 끊겨 'ready' 가 오지 않는 것처럼) 300 ms 뒤 문어 그림 + 게임 쪽 닫기 → 놀이방으로.
       또 막힌 채 열면 6 초 뒤 덮개를 닫고 토스트 한 줄. 저장은 그대로. 풀고 나서 열면 새로 불러와 부엌이 열린다 */
    await page.evaluate(function () {
      var d = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'src'); window.__ckBlock = true;
      Object.defineProperty(HTMLIFrameElement.prototype, 'src', { configurable: true, get: function () { return d.get.call(this); },
        set: function (v) { if (/cook\.html/.test(String(v))) window.__ckLastSrc = String(v); d.set.call(this, window.__ckBlock && /cook\.html/.test(String(v)) ? 'about:blank#k2-blocked' : v); } });   /* 아무것도 안 오는 쪽 = 'ready' 없음 */
    });
    k2.s0 = await cookStore();
    await page.touchscreen.tap(cpt.x, cpt.y);
    k2.direct = await page.waitForSelector('#cook-overlay[open]', { timeout: 5000 }).then(function () {
      return page.evaluate(function () { var f = document.querySelector('#cook-overlay iframe'), raw = f ? f.getAttribute('src') || '' : '', m = /[?&]ctx=([^&]*)/.exec(window.__ckLastSrc || raw), c = null; try { c = m ? JSON.parse(decodeURIComponent(m[1])) : null; } catch (e) { c = 'bad'; }
        return { tray: !!document.getElementById('dish-pick'), go: getComputedStyle(document.getElementById('btn-go')).visibility, ctx: c }; });
    }, function () { return null; });
    k2.wait = await page.waitForSelector('#cook-wait:not([hidden])', { timeout: 3000 }).then(function () {
      return page.evaluate(function () { var c = document.getElementById('cook-close'), r = c.getBoundingClientRect(), o = document.querySelector('#cook-wait .cw-oct').getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
        return { label: c.getAttribute('aria-label'), text: c.textContent, title: c.hasAttribute('title'), w: r.width, h: r.height, top: r.top, right: window.innerWidth - r.right, oct: [o.width * dpr % 56, o.x * dpr % 1, o.y * dpr % 1] }; });
    }, function () { return null; });
    await page.tap('#cook-close');
    k2.closed = await page.waitForFunction(function () { return !document.getElementById('cook-overlay').open && document.getElementById('cook-wait').hidden; }, null, { timeout: 3000 })   /* 11-21: 'close' 이벤트는 닫힌 뒤 따로 온다 — 기다림 그림이 걷힌 상태까지 기다린다 */.then(function () {
      return page.evaluate(function () { return { view: APP.scene.view(), focus: document.activeElement && document.activeElement.id, waitHidden: document.getElementById('cook-wait').hidden }; }); }, function () { return null; });
    await page.waitForTimeout(700);
    await page.touchscreen.tap(cpt.x, cpt.y);
    await pickDish('jeon');
    await page.waitForTimeout(6400);
    k2.timeout = await page.evaluate(function () { var t = document.getElementById('toast'); return { open: document.getElementById('cook-overlay').open, toast: t && t.classList.contains('show') ? t.textContent : null }; });
    k2.s1 = await cookStore();
    await page.evaluate(function () { window.__ckBlock = false; });
    await page.waitForTimeout(2700);
    await page.touchscreen.tap(cpt.x, cpt.y);
    k2.pickFirst = await pickDish('jeon');
    ck.open = await page.waitForSelector('#cook-overlay[open]', { timeout: 5000 }).then(function () { return true; }, function () { return false; });
    var fh = await page.$('#cook-overlay iframe'), fr = fh && await fh.contentFrame();
    ck.kitchen = !!fr && await fr.waitForFunction(function () { return window.COOK && COOK.isOpen() && document.documentElement.classList.contains('ck-embed'); }, null, { timeout: 15000 }).then(function () { return true; }, function () { return false; });
    if (ck.kitchen) {
      ck.home = await fr.evaluate(function () { var h = document.querySelector('.ck-home'); return h ? getComputedStyle(h).display : 'none'; });
      ck.boot = await fr.waitForFunction(function () { var r = window.__ckBoot; return !!r && r.paints.some(function (p) { return p[0] === 'first-contentful-paint'; }); }, null, { timeout: 5000 }).catch(function () { /* 아래 검사가 본다 */ }).then(function () {
        return fr.evaluate(function () { var r = window.__ckBoot; if (!r) return null; var f = r.paints.filter(function (p) { return p[0] === 'first-contentful-paint'; })[0]; return { fcp: f ? Math.round(f[1]) : null, embedAt: r.embedAt === null ? null : Math.round(r.embedAt), homeFrames: r.homeFrames, frames: r.frames }; });
      });
      /* 11-15 5차 (가까이 보기 §12 · §15.3): 열자마자 단계 · 글자 0 · 닫기는 그림 단추 · 부모가 잰 안전 여백이 --ck-safe-* 로 · 닫을 때 키보드였는지 */
      await page.evaluate(function () { window.__ckMsgs = []; window.addEventListener('message', function (e) { var d = e.data; if (d && typeof d === 'object' && d.ppolCook) window.__ckMsgs.push(JSON.parse(JSON.stringify(d))); }); });
      await fr.waitForFunction(function () { return getComputedStyle(document.documentElement).getPropertyValue('--ck-safe-t').trim() !== ''; }, null, { timeout: 5000 }).catch(function () { /* 아래에서 본다 */ });
      ck.z = await fr.evaluate(function () {
        var l = COOK.live(), d = document.getElementById('cook-dlg'), c = document.querySelector('.ck-close'), cr = c && c.getBoundingClientRect(), dc = d && d.cloneNode(true), say = dc && dc.querySelector('.ck-say');
        if (say) say.remove();
        var cs = getComputedStyle(document.documentElement);
        return { screen: l.screen, kind: l.kind, id: l.id, text: dc ? dc.textContent : null, titles: d ? d.querySelectorAll('[title]').length : -1,
          close: c ? { label: c.getAttribute('aria-label'), text: c.textContent, w: cr.width, h: cr.height } : null,
          safe: ['t', 'r', 'b', 'l'].map(function (k) { return cs.getPropertyValue('--ck-safe-' + k).trim(); }), credits: document.querySelectorAll('#cook-dlg .ckh-credits').length };
      });
      /* 부모 쪽에서 노치 · 홈 막대가 있는 폰처럼 보낸다 (헤드리스 크로미움의 env() 는 0): 값이 들어가고, 0..200 으로 자르고, 숫자가 아니면 0 */
      await page.evaluate(function () { document.querySelector('#cook-overlay iframe').contentWindow.postMessage({ ppolCook: 'safe', t: 47, r: 999, b: 34, l: 'x' }, '*'); });
      ck.safe2 = await fr.waitForFunction(function () { return getComputedStyle(document.documentElement).getPropertyValue('--ck-safe-t').trim() === '47px'; }, null, { timeout: 3000 }).then(function () {
        return fr.evaluate(function () { var cs = getComputedStyle(document.documentElement), v = COOK.live().view; return { css: ['t', 'r', 'b', 'l'].map(function (k) { return cs.getPropertyValue('--ck-safe-' + k).trim(); }), view: v ? v.safe : null }; });
      }, function () { return null; });
      await page.evaluate(function () { window.dispatchEvent(new Event('resize')); });   /* 크기가 바뀌면 (100 ms 모아서) 부모가 진짜 값을 다시 보낸다 */
      ck.safe3 = await fr.waitForFunction(function () { return getComputedStyle(document.documentElement).getPropertyValue('--ck-safe-t').trim() === '0px'; }, null, { timeout: 3000 }).then(function () { return true; }, function () { return false; });
      await (await fr.$('.ck-close')).tap();
      ck.closed = await page.waitForFunction(function () { return !document.getElementById('cook-overlay').open; }, null, { timeout: 5000 }).then(function () { return true; }, function () { return false; });
      ck.after = await page.evaluate(function () { return { view: APP.scene.view(), room: APP.room, focus: document.activeElement && document.activeElement.id, pan: JSON.stringify(APP.scene.pan()) }; });
      ck.tapMsg = await page.evaluate(function () { return window.__ckMsgs.filter(function (m) { return m.ppolCook === 'close'; }).pop() || null; });
      await page.waitForTimeout(700);
      await fr.evaluate(function () { window.__ckIn = []; window.addEventListener('message', function (e) { var d = e.data; if (d && typeof d === 'object' && d.ppolCook) window.__ckIn.push(d.ppolCook); }); });
      await page.evaluate(function () { window.__ckMsgs = []; document.getElementById('btn-cook').click(); });
      await pickDish('jeon');
      ck.again = await fr.waitForFunction(function () { return COOK.isOpen(); }, null, { timeout: 5000 }).then(function () { return true; }, function () { return false; });
      ck.again2 = await fr.evaluate(function () { var l = COOK.live(); return { screen: l.screen, kind: l.kind, id: l.id }; });
      ck.inOrder = await fr.evaluate(function () { return window.__ckIn.slice(); });   /* 다시 열 때 iframe 이 받은 차례: 'safe' 가 'open' 바로 앞 */
      await page.keyboard.press('Escape');
      ck.esc = await page.waitForFunction(function () { return !document.getElementById('cook-overlay').open; }, null, { timeout: 5000 }).then(function () { return true; }, function () { return false; });
      ck.escShut = !(await fr.evaluate(function () { return COOK.isOpen(); }));
      ck.escMsg = await page.evaluate(function () { return window.__ckMsgs.filter(function (m) { return m.ppolCook === 'close'; }).pop() || null; });
      /* 5차 검증 K-11: Esc 로 닫은 뒤 손가락으로 다시 열면 칩에 포커스 링이 없다 (부엌 안의 마지막 입력이 그 Esc 여도 — 게임이 'open' 에 kbd 를 실어 보낸다) */
      await page.waitForTimeout(600);
      await page.touchscreen.tap(cpt.x, cpt.y);
      await pickDish('jeon');
      ck.finger = await fr.waitForFunction(function () { return COOK.isOpen(); }, null, { timeout: 5000 }).then(function () {
        return fr.evaluate(function () { var v = document.querySelector('.ck-verb'); return { ring: document.getElementById('cook-dlg').classList.contains('ck-kbd'), chipFocus: document.activeElement === v, quiet: COOK.live().quiet }; });
      }, function () { return null; });
      await page.keyboard.press('Escape');
      await page.waitForFunction(function () { return !document.getElementById('cook-overlay').open; }, null, { timeout: 5000 }).catch(function () { /* 아래 검사가 본다 */ });
      /* 5차 검증 K-5: 게임 설정 › 화면 › 모션 '모션 줄이기' 가 부엌 iframe 에도 닿는다 (COOK.live().reduced · data-motion) — 톡톡 단계가 끝나 화덕으로 가도 미끄러짐 0 */
      await page.waitForTimeout(600);
      await page.click('#btn-settings'); await page.waitForSelector('#settings-sheet[open]'); await page.evaluate(function () { [].forEach.call(document.querySelectorAll('#set-body details.set-sec'), function (d) { d.open = true; }); }); await page.selectOption('#set-motion', 'reduce'); await page.click('#set-close'); await page.waitForSelector('#settings-sheet[open]', { state: 'hidden' });
      await page.waitForTimeout(400);
      await page.touchscreen.tap(cpt.x, cpt.y);
      await pickDish('jeon');
      ck.red = await fr.waitForFunction(function () { return COOK.isOpen(); }, null, { timeout: 5000 }).then(async function () {
        var r0 = await fr.evaluate(function () { var l0 = COOK.live(); if (l0.screen === 'book' && typeof COOK.pick === 'function') COOK.pick('jeon2'); var l = COOK.live(); COOK.auto(true); return { reduced: l.reduced, motion: document.documentElement.getAttribute('data-motion'), kind: l.kind }; });   /* 11-21 (lane/7-k 와 함께): 책이 먼저면 해초전을 고른다 */
        var flip = await fr.waitForFunction(function () { var l = COOK.live(); return (l.kind === 'flip' || l.si >= 1) && l.phase === 'step'; }, null, { timeout: 30000 }).then(function () { return true; }, function () { return false; });
        var r1 = await fr.evaluate(function () { COOK.auto(false); var l = COOK.live(); return { kind: l.kind, slides: l.stats.slides, shake: l.stats.shake, parts: l.stats.parts }; });
        return { open: r0, flip: flip, after: r1 };
      }, function () { return null; });
      await page.keyboard.press('Escape');
      await page.waitForFunction(function () { return !document.getElementById('cook-overlay').open; }, null, { timeout: 5000 }).catch(function () { /* 끝 */ });
      /* 11-18 6차 (K2) 쟁반 규칙: 단계를 끝낸 냄비 (부엌의 tuneOf 그대로) → 쟁반 없이 바로 그 요리 · 빈 냄비 (si 0) → 쟁반 · 옛 판 냄비 → 쟁반,
         고르면 그 냄비는 potOld 에 바이트 그대로 · 다른 요리를 고르면 빈 냄비도 potOld 로 · 주먹밥을 다 만들면 'result' 한 번 */
      async function shut(noKey) {   /* Esc 로 닫고, 바쁜 기계에서 Esc 가 빠졌으면 덮개를 직접 닫는다 — 다음 검사는 부엌까지 닫힌 데서 시작 */
        if (!noKey) await page.keyboard.press('Escape');
        var gone = await page.waitForFunction(function () { return !document.getElementById('cook-overlay').open; }, null, { timeout: 3000 }).then(function () { return true; }, function () { return false; });
        if (!gone) await page.evaluate(function () { var d = document.getElementById('cook-overlay'); if (d.open) d.close(); });
        var shutOk = await fr.waitForFunction(function () { return !COOK.isOpen(); }, null, { timeout: 5000 }).then(function () { return true; }, function () { return false; });
        (k2.shuts = k2.shuts || []).push(shutOk ? 1 : await fr.evaluate(function () { var l = COOK.live(); return { r: l.recipe, si: l.si, s: l.screen, url: location.search }; }).catch(function (e) { return String(e).slice(0, 80); }));
        await page.waitForTimeout(700);
      }
      await shut(true);
      async function setPot(pot) { await page.evaluate(function (p) { var o = JSON.parse(localStorage.getItem('ppolppol_cook_v0') || '{}'); o.pot = p; localStorage.setItem('ppolppol_cook_v0', JSON.stringify(o)); }, pot); }
      async function tapCounter() { await page.touchscreen.tap(cpt.x, cpt.y); await page.waitForTimeout(500); return page.evaluate(function () { return { tray: !!document.getElementById('dish-pick'), overlay: document.getElementById('cook-overlay').open }; }); }
      k2.straight = [];
      for (var rid of ['jeon', 'jumeokbap', 'kkochi']) {
        var pot1 = await fr.evaluate(function (id) { var b = [{ t: 400, k: 'b' }, { t: 800, k: 'b' }, { t: 1200, k: 'b' }, { t: 1600, k: 'b' }]; return COOK.potOf(COOK.simulate(id, 5, [b], { run: true }).run, 1); }, rid);
        await setPot(pot1);
        var tc = await tapCounter();
        var lv = await fr.waitForFunction(function () { return COOK.isOpen(); }, null, { timeout: 5000 }).then(function () { return fr.evaluate(function () { var l = COOK.live(); return { r: l.recipe, si: l.si }; }); }, function () { return null; });
        k2.straight.push({ id: rid, tune: pot1.tune, tray: tc.tray, overlay: tc.overlay, live: lv });
        await shut();
      }
      /* 11-21 7차 (T · 계약 C2): 빈 냄비여도 쟁반 없이 부엌이 열린다 · 'open' 에 ctx { canCall, unlocked } · 요리를 다 만들면 'result' 한 번, 게임은 'ctx' 로 답한다 ·
         부엌의 'serve' 뒤에 닫히면 요리가 식탁에 띡 놓이지 않고 내 캐릭터가 들고 간다 (끝나면 식탁에 · 저장은 result 때 그대로) */
      await setPot(null);
      await page.click('#btn-settings'); await page.waitForSelector('#settings-sheet[open]'); await page.evaluate(function () { [].forEach.call(document.querySelectorAll('#set-body details.set-sec'), function (d) { d.open = true; }); }); await page.selectOption('#set-motion', 'auto'); await page.click('#set-close'); await page.waitForSelector('#settings-sheet[open]', { state: 'hidden' });   /* 위에서 켠 모션 줄이기를 되돌린다 (들고 가는 걸음을 본다) */
      await page.waitForTimeout(400);
      await fr.evaluate(function () { window.__ckOpen = []; window.addEventListener('message', function (e) { var d = e.data; if (d && typeof d === 'object' && (d.ppolCook === 'open' || d.ppolCook === 'ctx')) window.__ckOpen.push(JSON.parse(JSON.stringify(d))); }); });
      await page.evaluate(function () { window.__ckMsgs = []; });
      k2.empty = await tapCounter();
      k2.openMsg = await fr.waitForFunction(function () { return COOK.isOpen() && window.__ckOpen.length > 0; }, null, { timeout: 5000 }).then(function () { return fr.evaluate(function () { return window.__ckOpen[0]; }); }, function () { return null; });
      await fr.evaluate(function () { var l0 = COOK.live(); if (l0.screen === 'book' && typeof COOK.pick === 'function') COOK.pick('jeon2'); COOK.auto(true); });
      k2.result = await fr.waitForFunction(function () { return COOK.live().screen === 'reveal'; }, null, { timeout: 90000 }).then(async function () {
        await page.waitForTimeout(500);
        return page.evaluate(function () { return window.__ckMsgs.filter(function (m) { return m.ppolCook === 'result'; }); });
      }, function () { return null; });
      await fr.evaluate(function () { COOK.auto(false); });
      k2.ctxBack = await fr.evaluate(function () { return window.__ckOpen.filter(function (m) { return m.ppolCook === 'ctx'; }); });
      k2.waiting = await page.evaluate(function () { var u = APP.state.user || {}, i = APP.scene.tableInfo ? APP.scene.tableInfo() : null; return { table: u.table ? u.table.id : null, scene: i && i.dish ? i.dish.id : null }; });
      var rid0 = k2.result && k2.result[0] ? k2.result[0].id : '';
      /* 새 부엌 (lane/7-k) 이면 진짜 끝 단추 '식탁에 두기' 를 누른다 (900 ms 지킴 뒤 · serve 다음에 스스로 닫힌다). 옛 부엌이면 같은 글을 보내고 닫기 칩 */
      k2.realEnd = await fr.waitForFunction(function () { var t = document.querySelector('.ck-table'); return !!t && !t.hidden; }, null, { timeout: 4000 }).then(function () { return true; }, function () { return false; });
      if (k2.realEnd) { await page.waitForTimeout(1200); await fr.evaluate(function () { document.querySelector('.ck-table').click(); }); }
      else { await fr.evaluate(function (id) { window.parent.postMessage({ ppolCook: 'serve', id: id, mode: 'table' }, '*'); }, rid0); await page.waitForTimeout(150); await (await fr.$('.ck-close')).tap(); }
      k2.serve = await page.waitForFunction(function () { return !document.getElementById('cook-overlay').open; }, null, { timeout: 5000 }).then(function () {
        return page.evaluate(function () { var i = APP.scene.tableInfo ? APP.scene.tableInfo() : null; return { meal: APP.meal && APP.meal.stage, busy: APP.mealBusy(), carry: i && i.carry, dish: i && i.dish ? i.dish.id : null }; }); }, function () { return null; });
      k2.busyTap = k2.serve && k2.serve.busy ? await tapCounter() : null;   /* 들고 가는 동안 조리대는 아무것도 안 한다 */
      k2.served = await page.waitForFunction(function () { return !APP.mealBusy(); }, null, { timeout: 15000 }).then(function () {
        return page.evaluate(function () { var u = APP.state.user || {}, i = APP.scene.tableInfo ? APP.scene.tableInfo() : null; return { table: u.table ? u.table.id : null, scene: i && i.dish ? i.dish.id : null, carry: i && i.carry, me: i && i.me, meals: (u.meals || []).length }; }); }, function () { return null; });
      /* R19: 문어를 부르는 동안 (M 의 mealBusy() 가 참) 조리대는 아무것도 안 한다 — smoke EAT 가 본다 */
      /* 조리대를 두 번 톡 (120 ms) 해도 부엌은 한 번만 열리고 열린 채 */
      await page.waitForTimeout(700);
      var cdpT = await page.context().newCDPSession(page);   /* touchscreen.tap 은 한 번에 수백 ms 걸려서 진짜 두 번 톡 (톡 사이 120 ms) 은 CDP 로 */
      for (var tt = 0; tt < 2; tt++) {
        await cdpT.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cpt.x, y: cpt.y, id: 7 + tt }] }); await page.waitForTimeout(40);
        await cdpT.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); if (!tt) await page.waitForTimeout(120);
      }
      await page.waitForTimeout(600);
      k2.dbl = await page.evaluate(function () { return { overlay: document.getElementById('cook-overlay').open, frames: document.querySelectorAll('#cook-overlay iframe').length }; });
      await shut();
    }
  }
  console.log('   K2 쟁반 · 못 열린 부엌:', JSON.stringify(k2));
  var dr = k2.direct || {}, UNL = ['jeon2', 'gyeran', 'jumeokbap2'];
  ok(k2.direct && dr.tray === false && dr.go === 'visible', '빈 저장에 조리대 톡 → 요리 쟁반 없이 바로 부엌 덮개 (#dish-pick 은 없다 · ' + JSON.stringify(dr) + ')');
  ok(dr.ctx && typeof dr.ctx.canCall === 'boolean' && Array.isArray(dr.ctx.unlocked) && UNL.every(function (id) { return dr.ctx.unlocked.indexOf(id) >= 0; }), "부엌 주소에 ctx { canCall, unlocked } (계약 C2 · 처음 여는 길): " + JSON.stringify(dr.ctx));
  ok(k2.wait && k2.wait.label === '닫기' && k2.wait.text === '' && !k2.wait.title && k2.wait.w >= 44 && k2.wait.oct.join() === '0,0,0', '부엌이 못 열리면 300 ms 뒤 문어 그림 + 글자 없는 닫기 그림 단추 (aria-label 닫기 · title 없음 · 44px 이상 · 문어는 기기 px 위) (' + JSON.stringify(k2.wait) + ')');
  ok(k2.closed && k2.closed.view === 'play' && k2.closed.focus === 'btn-cook' && k2.closed.waitHidden, '그 닫기 → 놀이방 그대로 · 포커스 조리대 (' + JSON.stringify(k2.closed) + ')');
  ok(k2.timeout && !k2.timeout.open && k2.timeout.toast === '부엌을 못 열었어. 다시 눌러 줘.', "막힌 채 6 초 → 덮개 닫힘 · 토스트 '부엌을 못 열었어. 다시 눌러 줘.' (" + JSON.stringify(k2.timeout) + ')');
  ok(k2.s0 === k2.s1, '못 열린 부엌은 저장을 건드리지 않는다 (ppolppol_cook_v0 그대로)');
  ok(k2.pickFirst && ck.open && ck.kitchen, '풀고 다시 누르면 새로 불러와 부엌이 열린다');
  ok((k2.straight || []).length === 3 && k2.straight.every(function (q) { return !q.tray && q.overlay && q.live; }),
    '단계를 끝낸 냄비가 있어도 쟁반 없이 부엌이 열린다 — 이을지는 부엌이 정한다 (게임은 요리를 정해 주지 않는다 · ' + JSON.stringify(k2.straight) + ')');
  ok(k2.empty && !k2.empty.tray && k2.empty.overlay, '냄비가 없어도 쟁반 없이 부엌 (' + JSON.stringify(k2.empty) + ')');
  var om = k2.openMsg || {};
  ok(om.ppolCook === 'open' && om.ctx && typeof om.ctx.canCall === 'boolean' && Array.isArray(om.ctx.unlocked) && UNL.every(function (id) { return om.ctx.unlocked.indexOf(id) >= 0; }), "다시 열 때의 'open' 에 ctx { canCall, unlocked } (" + JSON.stringify(om) + ')');
  var rs = k2.result || [];
  ok(rs.length === 1 && typeof rs[0].recipe === 'string' && rs[0].v === 1 && /^ck_/.test(rs[0].id) && rs[0].look && /^\d{4}-\d{2}-\d{2}$/.test(rs[0].day), "요리를 다 만들면 게임이 'result' 를 한 번 받는다 (" + JSON.stringify(rs) + ')');
  ok((k2.ctxBack || []).length >= 1 && typeof k2.ctxBack[0].canCall === 'boolean', "'result' 에 게임이 'ctx' { canCall } 로 답한다 (" + JSON.stringify(k2.ctxBack) + ')');
  ok(k2.waiting && rs[0] && k2.waiting.table === rs[0].id && k2.waiting.scene !== rs[0].id, '요리는 result 때 저장되고 (user.table), 부엌이 열려 있는 동안 식탁엔 아직 없다 (' + JSON.stringify(k2.waiting) + ')');
  var sv = k2.serve || {}, sd = k2.served || {};
  ok(sv.meal === 'serving' && sv.busy === true && sv.carry && sv.dish === (rs[0] && rs[0].id), "부엌의 'serve' (식탁에 두기) 뒤 닫힘 → 띡 놓이지 않고 내 캐릭터가 든다 (" + JSON.stringify(sv) + ')');
  ok(k2.busyTap && !k2.busyTap.overlay, '들고 가는 동안 조리대는 아무것도 안 한다 (' + JSON.stringify(k2.busyTap) + ')');
  ok(sd.table === (rs[0] && rs[0].id) && sd.scene === sd.table && !sd.carry && sd.me !== 'seated' && sd.meals === 0, "끝: 요리는 식탁에 · 서 있다 · 아무것도 먹지 않았다 (" + JSON.stringify(sd) + ')');
  ok(k2.dbl && k2.dbl.overlay && k2.dbl.frames === 1, '조리대 두 번 톡 (120 ms) → 부엌은 하나, 열린 채 (' + JSON.stringify(k2.dbl) + ')');
  console.log('   조리대:', JSON.stringify({ pt: cpt, ck: ck }));
  ok(ck.spot && cpt.w >= 44 && cpt.h >= 44 && cpt.label === '부엌', '놀이방 조리대 위에 부엌 단추 (44px 이상 · «' + (cpt && cpt.label) + '»)');
  ok(ck.open && ck.kitchen && ck.home === 'none', '조리대를 손가락으로 톡 → 게임 안 화면 가득 부엌 (cook.html?embed=1 · 자기 문 · 링크는 숨김)');
  var kb = ck.boot || {};
  ok(kb.fcp != null && kb.embedAt != null && kb.embedAt <= kb.fcp && kb.frames > 0 && kb.homeFrames === 0, '처음 여는 부엌: 첫 그림 (FCP ' + kb.fcp + ' ms) 전에 ck-embed (' + kb.embedAt + ' ms) · 문 · 링크가 그려진 프레임 0 (' + kb.homeFrames + ' / ' + kb.frames + ')');
  ok(ck.closed && ck.after && ck.after.view === 'play' && ck.after.focus === 'btn-cook' && ck.after.pan === cpt.pan, '부엌의 닫기 → 놀이방 그대로 (장면 ' + (ck.after && ck.after.view) + ' · 포커스 ' + (ck.after && ck.after.focus) + ')');
  ok(ck.again && ck.esc && ck.escShut, '다시 열고 Esc 로도 닫힌다 (부엌도 닫힌다)');
  var z = ck.z || {};
  ok(z.screen === 'book' || (z.screen === 'step' && z.kind === 'tap'), '부엌은 열자마자 레시피 북 (lane/7-k 와 함께) — 옛 부엌이면 바로 요리 단계 (' + z.screen + ' · ' + z.kind + ')');
  ok(z.text === '' && z.titles === 0 && z.credits === 0, '부엌 창의 보이는 글자 0 · title 0 · 창 안 크레딧 링크 0 (' + JSON.stringify(z.text) + ')');
  ok(z.close && z.close.label === '닫기' && z.close.text === '' && z.close.w >= 48 && z.close.h >= 48, '닫기는 글자 없는 그림 단추 · aria-label 닫기 · 48px 이상 (' + JSON.stringify(z.close) + ')');
  ok(z.safe && z.safe[0] === '0px' && z.safe.every(function (v) { return /^\d+(\.\d+)?px$/.test(v); }), 'iframe 의 --ck-safe-* 를 부모가 보냈다 (준비됐을 때: ' + JSON.stringify(z.safe) + ')');
  ok(ck.safe2 && ck.safe2.css.join() === '47px,200px,34px,0px' && (!ck.safe2.view || ck.safe2.view.join() === '47,200,34,0'), "부모의 'safe' 47 · 999 · 34 · 'x' → --ck-safe-* 47 · 200 · 34 · 0 px, 열린 부엌이 다시 맞춤 (" + JSON.stringify(ck.safe2) + ')');
  ok(ck.safe3, '부모 창 크기가 바뀌면 진짜 값을 다시 보낸다 (100 ms 모아서)');
  ok(ck.inOrder && ck.inOrder.slice(0, 3).join() === 'safe,motion,open', "다시 열기 바로 전에 'safe' · 'motion' 을 먼저 보낸다 (" + JSON.stringify(ck.inOrder) + ')');
  ok(ck.again2 && (ck.again2.screen === 'book' ? z.screen === 'book' : ck.again2.screen === 'step' && ck.again2.id === z.id), '다시 열면 같은 자리 (책이면 책 · 하던 판이면 그 판: ' + (ck.again2 && ck.again2.screen) + ' · run ' + (ck.again2 && ck.again2.id) + ')');
  ok(ck.tapMsg && ck.tapMsg.kbd === false && ck.escMsg && ck.escMsg.kbd === true, "부엌이 닫힐 때 알린다: 손가락 닫기 kbd false · Esc kbd true (" + JSON.stringify([ck.tapMsg, ck.escMsg]) + ')');
  ok(ck.finger && !ck.finger.ring && !ck.finger.chipFocus && ck.finger.quiet, 'Esc 로 닫은 뒤 손가락으로 다시 열면 칩에 포커스 링 · 포커스 없음 (' + JSON.stringify(ck.finger) + ')');
  var kr = ck.red || {};
  ok(kr.open && kr.open.reduced === true && kr.open.motion === 'reduce' && kr.flip && kr.after && kr.after.slides === 0 && kr.after.shake === 0 && kr.after.parts === 0, "게임 설정 '모션 줄이기' → 부엌도 줄임 (reduced · data-motion) · 다음 단계로 가도 미끄러짐 · 흔들림 · 입자 0 (" + JSON.stringify(kr) + ')');
  ok(!bag.length, '장면 톡 시나리오 오류 없음' + (bag.length ? ': ' + bag.join(' | ') : ''));
  await ctx.close();
}

/* ── CAM. 11-15 돌려 보기 (갈래 A): 두 손가락 비틀기 1:1 · 끝 없음 · 핀치와 데드존 · 관성 (모션 줄이기면 없음) · 스틱은 돌려도 '위 = 화면 안쪽' · 단추가 그 물건 위 ·
   180° 에서 카메라 쪽 벽은 잘리고 먼 벽은 온전 · 바닥 안에 허공 색이 없다 · 새로고침하면 0° · setYaw(0) · 바깥(산책)에선 기본 구도로 갔다가 돌아온다 · 셰이더 수 그대로.
   진짜 손가락 = CDP Input.dispatchTouchEvent. 각은 장면 값(APP.scene.yawInfo)으로, 끝 상태를 기다린다 (시간이 아니라) ── */
async function scenarioTurn(browser) {
  console.log('\n== CAM. 돌려 보기: 두 손가락 비틀기 · 핀치 · 관성 · 스틱 · 단추 · 벽 자르기 · 새로고침 · 바깥');
  var O = 'http://ppolppol.example', bag = []; bag.ignored = [];
  var RED = '#e8463c', BORN = 1762600000000, WAIT = +process.env.SMOKE_WAIT || 180000;
  var REC = { v: 2, octopus: { name: '뚜루', born: BORN, trips: 0, invites: 5, days: ['2026-11-06', '2026-11-07', '2026-11-08', '2026-11-09', '2026-11-10'], affinity: {}, visits: {}, state: 'idle', color: RED,
    colors: [{ at: BORN, date: '2026-11-06', color: RED, how: 'first', by: 'player' }] }, room: { lantern: 5, souvenirs: [], posterOrder: [] }, trips: [], notes: {}, curiosityNotes: [], salon: { asks: [] },
    settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: RED, flipped: false, pixelFont: true, albumSeen: 0 } };
  var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: 'ko-KR', colorScheme: 'light', hasTouch: true, isMobile: true });
  await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
  await ctx.addInitScript({ content: "if (!localStorage.getItem('__cam_seed')) { localStorage.setItem('__cam_seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(REC)) + '); } ' +
    "window.__ppolTest = { today: '2026-11-11' }; window.__ppolLook = { hour: 13, weather: 'clear' };" });
  var page = await ctx.newPage(); watchErrors(page, bag); page.setDefaultNavigationTimeout(WAIT);
  if (useStubs) { await page.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') }); if (haveReal) await page.route(/\/js\/(world|brain)\.js$/, function (route) { return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed by tools/smoke.js */' }); }); }
  await routeWiki(page, 'ok'); await routeRepo(page, O);
  async function boot() { await page.waitForSelector('#btn-go:not(.away)', { timeout: WAIT }); await page.waitForFunction(function () { return window.APP && APP.scene && APP.scene.yawInfo; }, null, { timeout: WAIT }); }
  await page.goto(O + '/index.html?dev=0&intro=0'); await boot();
  var cdp = await ctx.newCDPSession(page);
  function info() { return page.evaluate(function () { var y = APP.scene.yawInfo(); y.zoom = APP.scene.pan().zoom; return y; }); }
  function rest() { return page.waitForFunction(function () { var y = APP.scene.yawInfo(); return !y.easing && !y.mode && !APP.scene.pan().mode; }, null, { timeout: WAIT, polling: 50 }); }
  /* 두 손가락: 가운데 (cx, cy) 둘레 반지름 r0 → r1 로, 각 a0 → a1 (도). hold = 끝에서 멈춘 채 120 ms (관성 0) */
  async function fingers(a0, a1, r0, r1, n, hold, stamp) {   /* stamp = 손가락이 움직인 시각을 16 ms 간격으로 달아 보낸다 (느린 기계에서도 관성 속도가 같게 — 밀기 관성 검사와 같은 방법) */
    var cx = 180, cy = 330, T0 = Date.now() + 50;
    function at(k) { var a = (a0 + (a1 - a0) * k) * Math.PI / 180, r = r0 + (r1 - r0) * k; return [{ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), id: 1 }, { x: cx - r * Math.cos(a), y: cy - r * Math.sin(a), id: 2 }]; }
    function ev(type, pts, i) { var o = { type: type, touchPoints: pts }; if (stamp) o.timestamp = (T0 + 16 * i) / 1000; return cdp.send('Input.dispatchTouchEvent', o); }
    await ev('touchStart', at(0), 0);
    for (var i = 1; i <= n; i++) { await ev('touchMove', at(i / n), i); await page.waitForTimeout(16); }
    if (stamp && !hold) { await ev('touchEnd', [], n + 1); return; }
    if (hold) { await page.waitForTimeout(130); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(1) }); await page.waitForTimeout(130); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  var progs0 = await page.evaluate(function () { return APP.scene.stats().programs; });

  /* 1. +90° 비틀기 → 90° (±2) · 줌 그대로 · 2. 180° · 360° 를 넘어도 계속 (끝 없음) */
  var y0 = await info();
  await fingers(0, 90, 90, 90, 18, true); await rest(); var y1 = await info();
  ok(Math.abs(y1.yaw - y0.yaw - 90) <= 2 && y1.shown === y1.yaw && y1.zoom === y0.zoom, '두 손가락 +90° 비틀기 → 방도 ' + (y1.yaw - y0.yaw) + '° (±2) · 줌 그대로 ' + y1.zoom);
  await fingers(0, 120, 90, 90, 24, true); await rest(); var y2 = await info();
  await fingers(0, 170, 90, 90, 34, true); await rest(); var y3 = await info();
  ok(y2.yaw > 180 && y3.yaw > 360 && Math.abs(y3.yaw - y0.yaw - 380) <= 4, '180° · 360° 를 넘어도 끝없이: ' + y1.yaw + ' → ' + y2.yaw + ' → ' + y3.yaw + '° (9° 계단 · ±25° 끝 없음)');
  await fingers(0, -60, 90, 90, 12, true); await rest(); var y3b = await info();
  ok(Math.abs(y3b.yaw - y3.yaw + 60) <= 2, '거꾸로 −60° 비틀면 ' + (y3b.yaw - y3.yaw) + '° (방이 손가락과 같은 쪽으로)');
  /* 3. 핀치만 (각 그대로, 거리 ×1.6) → 안 돈다 · 줌은 는다 · 데드존 안의 작은 비틀기 (5°) 는 안 돈다 */
  var p0 = await info(); await fingers(30, 30, 60, 96, 12, true); await rest(); var p1 = await info();
  ok(p1.yaw === p0.yaw && p1.zoom > p0.zoom, '핀치만: 각 그대로 (' + p0.yaw + ' → ' + p1.yaw + ') · 줌 ' + p0.zoom + ' → ' + p1.zoom);
  await fingers(30, 35, 96, 96, 5, true); await rest(); var p2 = await info();
  ok(p2.yaw === p1.yaw && p2.zoom === p1.zoom, '데드존 안의 5° 비틀기는 안 돈다 (' + p2.yaw + ') · 줌도 그대로');
  /* 4. setYaw(0) · 관성 (멈추지 않고 떼면 조금 더 돌고 0.5 s 안에 선다) · 모션 줄이기면 관성 없음 */
  var z0 = await page.evaluate(function () { APP.scene.setYaw(0, true); APP.scene.zoomStep(0); return APP.scene.yawInfo(); });
  ok(z0.yaw === 0 && z0.shown === 0, 'setYaw(0, true) → 0° (보이는 각도 0)');
  await rest();
  await fingers(0, 60, 90, 90, 6, false, true); var c0 = await info(); await rest(); var c1 = await info();
  ok(c0.v > 0 && c1.yaw > c0.yaw && c1.yaw - c0.yaw <= 30 && c1.v === 0, '떼는 순간 돌던 손이면 살짝 관성: 뗄 때 ' + c0.yaw + '° (v ' + c0.v + ') → 멈춤 ' + c1.yaw + '° (더 돈 것 ≤ 30°)');
  await page.evaluate(function () { APP.scene.setReducedMotion(true); APP.scene.setYaw(0, true); });
  await fingers(0, 60, 90, 90, 6, false, true); var r0 = await info(); await page.waitForTimeout(200); var r1 = await info();
  ok(r0.v === 0 && r1.yaw === r0.yaw && Math.abs(r0.yaw - 60) <= 2, '모션 줄이기: 관성 없음 (뗄 때 ' + r0.yaw + '° → ' + r1.yaw + '°)');
  await page.evaluate(function () { APP.scene.setReducedMotion(false); });
  /* 5. 180° 에서: 스틱 위 = 화면 안쪽 (카메라에서 멀어짐) · 다락 벽 (왼 · 뒤 잘림, 오른 · 앞 온전) */
  await page.evaluate(function () { APP.scene.setYaw(180, true); }); await rest();
  var st5 = await page.evaluate(function () { var p = APP.scene.player(); APP.scene.debugPlayerAt(0.4, 0.6); return { at: APP.scene.player().at, was: p.at }; });
  await page.evaluate(function () { APP.scene.setPlayerInput({ x: 0, y: 1 }); });
  await page.waitForFunction(function (a) { var p = APP.scene.player().at; return Math.hypot(p[0] - a[0], p[2] - a[2]) > 0.5; }, st5.at, { timeout: WAIT, polling: 30 });
  var st6 = await page.evaluate(function () { APP.scene.setPlayerInput(null); return { at: APP.scene.player().at, shown: APP.scene.yawInfo().shown, cut: APP.scene.yawInfo().cut }; });
  var a6 = (45 + st6.shown) * Math.PI / 180, dx = st6.at[0] - st5.at[0], dz = st6.at[2] - st5.at[2], away = -(dx * Math.sin(a6) + dz * Math.cos(a6)) / Math.hypot(dx, dz);
  ok(away > 0.9, '180° 에서 스틱 위 → 캐릭터가 카메라에서 멀어진다 (방향 내적 ' + away.toFixed(3) + ')');
  ok(st6.cut.left && st6.cut.back && st6.cut.corner && !st6.cut.right && !st6.cut.front, '다락 180°: 카메라 쪽 왼벽 · 뒷벽 · 모서리 잘림 · 오른벽 · 앞벽 온전 ' + JSON.stringify(st6.cut));
  var c90 = await page.evaluate(function () { APP.scene.setYaw(0, true); return APP.scene.yawInfo().cut; });
  ok(c90.right && c90.front && !c90.left && !c90.back && !c90.corner && !c90.stair && !c90.either, '다락 0°: 예전처럼 앞 · 오른쪽이 열려 있다 (새 벽 숨김) · 예전 벽은 온전 ' + JSON.stringify(c90));
  /* 6. 방마다 180°: 잘린 벽 · 먼 벽 · 바닥 안에 허공 색 없음 (바닥 네 모서리 투영을 안쪽으로 20 % 줄인 다각형 안의 픽셀) · 90° · 180° 에 단추가 그 물건 위 */
  function voidIn(corners, H) {   /* 방 그림자 실루엣 (바닥 네 모서리 + 안 잘린 벽이 닿는 모서리는 벽 높이 H 까지) 의 볼록 껍질을 가운데로 6 % 줄인 안쪽 3 px 마다: 그 픽셀이 허공인가
                                     (장면 레이캐스트 — 보이고 그려지는 메시에 하나도 안 맞음). 먼 벽이 없으면 (예전 다락을 뒤에서 보면) 바닥 너머 위쪽이 허공으로 걸린다 */
    return page.evaluate(function (a) {
      var cut = APP.scene.yawInfo().cut, adj = [['left', 'back'], ['right', 'back'], ['right', 'front'], ['left', 'front']], r = document.getElementById('scene').getBoundingClientRect(), pts = [];
      a.cs.forEach(function (c, i) { [0, a.H].forEach(function (h) { if (h && cut[adj[i][0]] && cut[adj[i][1]]) return; if (h && !(!cut[adj[i][0]] || !cut[adj[i][1]])) return; var p = APP.scene.screenOf(c[0], h, c[1]); pts.push([r.left + p.x, r.top + p.y]); }); });
      pts.sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; });
      function cr(o, p, q) { return (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]); }
      var lo = [], up = []; pts.forEach(function (p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
      pts.slice().reverse().forEach(function (p) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); });
      var P = lo.slice(0, -1).concat(up.slice(0, -1)), mx = 0, my = 0; P.forEach(function (p) { mx += p[0] / P.length; my += p[1] / P.length; }); P = P.map(function (p) { return [mx + (p[0] - mx) * 0.94, my + (p[1] - my) * 0.94]; });
      function inside(x, y) { var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) { var xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1]; if (((yi > y) !== (yj > y)) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
      var n = 0, bad = 0, at = null;
      for (var y = Math.max(r.top, 0); y < Math.min(r.bottom, innerHeight); y += 3) for (var x = 0; x < innerWidth; x += 3) if (inside(x, y)) { n++; if (APP.scene.voidAt(x, y) && APP.scene.voidAt(x + 1.5, y) && APP.scene.voidAt(x, y + 1.5)) { bad++; if (!at) at = [x, y]; } }   /* 이웃도 허공일 때만 (판자 두 개가 맞닿은 금을 지나는 한 줄기 빗나감은 허공이 아니다) */
      return { n: n, bad: bad, at: at };
    }, { cs: corners, H: H });
  }
  var CORN = { attic: [[-2.5, -2.5], [3.5, -2.5], [3.5, 3.5], [-2.5, 3.5]], loft: [[-2.2, -2.2], [2.2, -2.2], [2.2, 2.2], [-2.2, 2.2]], play: [[-2.8, -2.8], [2.8, -2.8], [2.8, 2.8], [-2.8, 2.8]] };
  var WALL_H = { attic: 3.0, loft: 1.5, play: 2.2 };   /* 위층은 무릎벽 높이 (박공은 그보다 높다) */
  for (var room of ['attic', 'loft', 'play']) {
    if (room !== 'attic') { await page.evaluate(function (r) { return APP.goRoom(r); }, room); await page.waitForFunction(function (r) { return APP.scene.view() === r && !APP.scene.motion().dq && !APP.scene.motion().trans; }, room, { timeout: WAIT }); }
    var cc = await page.evaluate(function () { APP.scene.setYaw(180, true); APP.scene.zoomStep(0); return APP.scene.yawInfo().cut; }); await rest();
    var vd = await voidIn(CORN[room], WALL_H[room]);
    ok(cc.left && cc.back && !cc.right && !cc.front && vd.n > 400 && vd.bad === 0, room + ' 180°: 왼 · 뒤 잘림 · 오른 · 앞 온전 · 방 실루엣 안에 허공 ' + vd.bad + '/' + vd.n + ' 칸' + (vd.at ? ' (처음 ' + vd.at + ')' : ''));
    for (var a2 of [90, 270]) {
      await page.evaluate(function (a) { APP.scene.setYaw(a, true); }, a2); await rest();
      var v2 = await voidIn(CORN[room], WALL_H[room]);
      ok(v2.n > 400 && v2.bad === 0, room + ' ' + a2 + '°: 방 실루엣 안에 허공 ' + v2.bad + '/' + v2.n + ' 칸' + (v2.at ? ' (처음 ' + v2.at + ')' : ''));
    }
    if (room === 'play') {   /* 11-18 주인: 내 캐릭터는 카메라 쪽으로 슉 돌지 않는다 — 방을 돌려도 · 스틱을 놓아도 마지막으로 보던 쪽 그대로 */
      await page.waitForFunction(function () { var p = APP.scene.player(); return !p.walking && !p.pending; }, null, { timeout: 20000, polling: 100 });
      var pf = await page.evaluate(function () {
        var a = APP.scene.player().yaw; APP.scene.setYaw(APP.scene.yawInfo().yaw + 90, true);
        return new Promise(function (r) { setTimeout(function () { r({ before: a, after: APP.scene.player().yaw, walking: APP.scene.player().walking }); }, 900); });
      });
      ok(!pf.walking && pf.after === pf.before, '놀이방: 방을 90° 더 돌려도 쉬는 내 캐릭터는 보던 쪽 그대로 (' + pf.before + '° → ' + pf.after + '°)');
      var ps = await page.evaluate(function () {
        APP.scene.setPlayerInput({ x: 1, y: 0 });
        return new Promise(function (r) { setTimeout(function () { var mid = APP.scene.player().yaw; APP.scene.setPlayerInput(null); setTimeout(function () { r({ mid: mid, after: APP.scene.player().yaw }); }, 900); }, 600); });
      });
      ok(ps.after === ps.mid, '놀이방: 스틱을 놓아도 내 캐릭터는 걷던 쪽 그대로 (' + ps.mid + '° → ' + ps.after + '°, 카메라 쪽으로 돌지 않음)');
    }
    if (room === 'attic') {   /* 270° (11-18: 계단이 왼벽 앞쪽 구석으로 옮겨 가며 90° → 270°): 계단이 잘려 아래 두 칸만 — 위층 단추도 그 두 칸 위만 (방 가운데 톡이 위층으로 가지 않게) */
      var sr = await page.evaluate(function () { APP.scene.setYaw(90, true); var a = APP.scene.spotRect('atticStair'); APP.scene.setYaw(270, true); var b = APP.scene.spotRect('atticStair'); var cut = APP.scene.yawInfo().cut.stair; var mid = APP.scene.screenOf(0.5, 0.3, 0.5), r = document.getElementById('scene').getBoundingClientRect(), k = APP.scene.pickAt(r.left + mid.x, r.top + mid.y); return { a: a && a.h, b: b && b.h, cut: cut, mid: k && k.id }; });
      ok(sr.cut && sr.b && sr.a && sr.b < sr.a * 0.6 && sr.mid !== 'atticStair', '다락 270°: 계단이 잘리면 위층 단추도 낮은 두 칸만 (높이 ' + sr.a + ' → ' + sr.b + ') · 방 가운데 톡은 계단이 아니다 (' + sr.mid + ')');
      await page.evaluate(function () { APP.scene.setYaw(180, true); });
    }
    if (room === 'play') for (var ang of [90, 180]) {
      await page.evaluate(function (a) { APP.scene.setYaw(a, true); }, ang); await rest();
      var hs = await page.evaluate(function () { var s = APP.scene.spotRect('machine'), q = APP.scene.screenOf(-1.8, 0.83, -2.47); return { s: s && { x: s.x, y: s.y, w: s.w, h: s.h }, q: q }; });
      ok(!!hs.s && hs.q.x >= hs.s.x && hs.q.x <= hs.s.x + hs.s.w && hs.q.y >= hs.s.y && hs.q.y <= hs.s.y + hs.s.h, '놀이방 ' + ang + '°: 오락기 단추가 오락기 위 ' + JSON.stringify(hs));
    }
    await page.evaluate(function () { APP.scene.setYaw(0, true); });
    if (room !== 'attic') { await page.evaluate(function () { return APP.goRoom('attic'); }); await page.waitForFunction(function () { return APP.scene.view() === 'attic' && !APP.scene.motion().dq && !APP.scene.motion().trans; }, null, { timeout: WAIT }); }
  }
  var progs1 = await page.evaluate(function () { return APP.scene.stats().programs; });
  /* 7. 바깥(산책 화면)은 기본 구도 · 돌아오면 돌려 둔 각 그대로 · 새로고침 = 0° (저장 안 함) */
  await page.evaluate(function () { APP.scene.setYaw(120, true); APP.scene.setPlace('exterior', { instant: true }); }); await rest();
  var ex = await info();
  await page.evaluate(function () { APP.scene.setPlace('attic', { instant: true }); }); await rest(); var bk = await info();
  ok(ex.held && Math.abs(ex.shown % 360) < 0.01 && ex.yaw === 120 && !bk.held && bk.shown === 120, '바깥에선 기본 구도 (' + ex.shown + '°, 돌린 각 ' + ex.yaw + ' 은 그대로) → 다락으로 오면 ' + bk.shown + '°');
  var saved = await page.evaluate(function () { return localStorage.getItem('ppolppol_v2'); });
  await page.reload(); await boot(); var rl = await info();
  ok(rl.yaw === 0 && rl.shown === 0 && !/yaw/i.test(saved), '새로고침하면 0° (기록에 각도가 없다)');
  ok(progs1 === progs0 || progs1 <= progs0 + 2, '돌리고 세 방을 오가도 셰이더 프로그램 ' + progs0 + ' → ' + progs1 + ' (방이 처음 지어질 때 것만)');
  ok(bag.length === 0, 'CAM 페이지 에러 없음' + (bag.length ? ' — ' + bag.slice(0, 3).join(' | ') : ''));
  await ctx.close();
}
/* ───────── EAT. 11-18 식탁 (lane M · docs/MEAL.md · wip/round6/eat-spec.md §4.3–§6) ─────────
   기다리는 해초전 → 놀이방 → 식탁 → 앉기 → 부르기 칩 (이름 · 글자 0 · title 없음 · 44 px) → 문어가 와서 앉음 → 생각 '…' 이 보이고 소리 없음 → 알림 '데모 규칙' →
   한 입씩 → 효과 둘 (처음 = 먹기) → 기록 (table null · meals 하나: ask + ate) → 연출 중 오락기 · 조리대가 아무것도 안 함 → 앉은 채 둘째 요리: 문어 위 칩 · 걸어오지 않음 →
   새로고침: 효과 그대로 → 다음 날: 효과 없음 · 기록 그대로 → 혼자 먹기 (식사 행만) → 자는 문어: 칩 없음 · 저장 없음 → 다른 탭이 쉬는 차례를 끝냄 + 숨김 · 보임:
   식탁에서 잠들지 않고 다락 자리로 뛰지 않음 · 떠난 뒤에 잠 → 두 탭 (다른 탭에 효과) → 모션 줄이기 → ?scene=2d (식탁 UI 없음 · 에러 0).
   lane D 의 식탁이 아직 없는 장면이면 tools/meal-stub-scene.js 대역으로 돈다 (그림 없이 상태 · 부른 기록만 — 로그에 '대역' 이라고 적는다).
   부엌 result 글은 APP.mealDish 로 대신 넣는다 (K2 의 cookMsg 가 부르는 것과 같은 함수) */
async function scenarioEat(browser) {
  console.log('\n== EAT. 식탁: 앉기 · 부르기 · 데모 대답 · 한 입씩 · 효과 · 하루 · 혼자 · 잠 · 두 탭 · 모션 줄이기 · 2D');
  var bag = []; bag.ignored = [];
  var BORN = 1762600000000, D1 = '2026-11-18', D2 = '2026-11-19';
  var STUB = { path: path.join(ROOT, 'tools/meal-stub-scene.js') };
  var appSrc = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
  var cookGuarded = (appSrc.match(/typeof mealBusy === 'function' && mealBusy\(\)\) return false;/g) || []).length >= 2;   /* K2 의 openCook 줄이 들어왔나 */
  function dish(id, recipe) { return { ppolCook: 'result', v: 1, id: id, recipe: recipe || 'jeon', seed: 5, look: { band: 1, plate: 0 }, day: D1 }; }
  function REC(o) {
    o = o || {};
    return { v: 2, octopus: { name: '뚜루', born: BORN, trips: 0, invites: 2, days: ['2026-11-16', '2026-11-17'], affinity: {}, visits: {}, state: 'idle', color: '#4a86d8',
      colors: [{ at: BORN, date: '2026-11-06', color: '#4a86d8', how: 'first', by: 'player' }] }, room: { lantern: 2, souvenirs: [], posterOrder: [] }, trips: [], notes: {}, curiosityNotes: [], salon: { asks: [] },
      settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: '#4a86d8', flipped: false, pixelFont: true, albumSeen: 0 },
      user: { table: o.table === undefined ? { v: 1, id: 'ck_first', recipe: 'jeon', seed: 5, look: { band: 1, plate: 0 }, day: D1, at: 1 } : o.table, meals: o.meals || [] } };
  }
  async function open(o) {
    o = o || {};
    var ctx = o.ctx || await browser.newContext({ viewport: { width: o.w || 360, height: o.h || 740 }, deviceScaleFactor: o.dpr || 1, locale: 'ko-KR', reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
    if (!o.ctx) await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
    var page = await ctx.newPage(); watchErrors(page, bag);
    if (useStubs) { await page.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') }); if (haveReal) await page.route(/\/js\/(world|brain)\.js$/, function (route) { return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed by tools/smoke.js */' }); }); }
    await page.addInitScript(STUB);
    await page.addInitScript({ content: "if (!localStorage.getItem('__eat_seed')) { localStorage.setItem('__eat_seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(o.rec || REC())) + '); } ' +
      "window.__ppolTest = { today: sessionStorage.getItem('__eat_day') || '" + D1 + "' }; window.__eatSounds = [];" });
    await routeWiki(page, 'ok');
    await page.goto(INDEX + '?intro=0' + (o.q || ''));
    await page.waitForFunction(function () { return window.APP && APP.scene && document.documentElement.classList.contains('booted'); }, null, { timeout: 30000 });
    await page.evaluate(function () { if (window.AUDIO && AUDIO.on && !AUDIO.__eat) { var f = AUDIO.on; AUDIO.on = function (k, d) { window.__eatSounds.push(k + ':' + (d && (d.kind || d.act) || '')); return f.apply(this, arguments); }; AUDIO.__eat = true; } });
    return { ctx: ctx, page: page };
  }
  function st(pg) { return pg.evaluate(function () {
    var sc = APP.scene, info = sc && sc.tableInfo ? sc.tableInfo() : null, call = document.getElementById('btn-call'), tb = document.getElementById('btn-table'), seat = document.getElementById('btn-seat'), bb = document.getElementById('oct-bubble'), t = document.getElementById('toast');
    function box(b) { var r = b.getBoundingClientRect(); return { hidden: b.hidden || getComputedStyle(b).visibility === 'hidden', w: r.width, h: r.height, x: r.left, y: r.top, label: b.getAttribute('aria-label'), title: b.hasAttribute('title'), text: b.textContent.replace(/\s/g, '') }; }
    var rows = [].map.call(document.querySelectorAll('#log .lrow[data-meal]'), function (r) { var x = r.querySelector('.ltext'), by = x && x.querySelector('.lby'); return { day: (r.closest('[data-day]') || { getAttribute: function () { return null; } }).getAttribute('data-day'), n: +r.getAttribute('data-n'), label: (r.querySelector('.ltool') || {}).textContent, text: x ? x.textContent : '', tail: by ? by.textContent : null, expr: r.dataset.expr || null }; });
    var u = APP.state.user || {};
    return { stub: !!window.__mealStub, info: info, call: box(call), table: box(tb), seat: box(seat), meal: APP.meal, busy: APP.mealBusy(), atTable: APP.octAtTable(), oct: APP.oct.state, anchor: APP.oct.anchor,
      bubble: bb && !bb.hidden ? bb.textContent : '', octVis: getComputedStyle(document.getElementById('oct')).visibility, toast: t.classList.contains('show') ? t.textContent : '', tail: (t.querySelector('.lby') || {}).textContent || null,
      rows: rows, table0: u.table ? u.table.id : null, meals: (u.meals || []).map(function (m) { return { dish: m.dish, ask: m.ask ? m.ask.action + '/' + m.ask.by + '/' + (m.ask.rule || '') : null, ate: m.ate ? { oct: m.ate.oct, fx: m.ate.fx, date: m.ate.date } : null }; }),
      saved: JSON.parse(localStorage.getItem('ppolppol_v2') || '{}').user || null, sounds: window.__eatSounds.slice(), calls: window.__mealStub ? window.__mealStub.calls.slice() : [], desc: document.getElementById('scene-desc').textContent,
      aura: info && info.aura ? info.aura : null, room: APP.room };
  }); }
  async function toPlay(pg) { await pg.evaluate(function () { return APP.goRoom('play'); }); return pg.waitForFunction(function () { return APP.room === 'play' && !document.getElementById('btn-table').hidden; }, null, { timeout: 20000 }).then(function () { return true; }, function () { return false; }); }
  async function tapSpot(pg, sel) {   /* 11-18 리드 (합친 뒤): 진짜 장면 (lane D) 에선 장면 위 단추 (data-spot="over") 가 누름을 받지 않는다 — 손가락 · 마우스는
                                         캔버스로 가고 장면이 보이는 면으로 고른다 (진짜 길 · 오락기 · 조리대와 같다). 대역 장면에선 그 자리의 단추가 받는다 */
    var c = await pg.evaluate(function (s) { var r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
    await pg.mouse.click(c.x, c.y);
  }
  async function sit(pg) { await tapSpot(pg, '#btn-table'); return pg.waitForFunction(function () { var i = APP.scene.tableInfo(); return i && i.me === 'seated'; }, null, { timeout: 15000 }).then(function () { return true; }, function () { return false; }); }
  async function poke(pg, from) {   /* 다른 탭(from)의 storage 이벤트를 손으로 (헤드리스에선 늦거나 저장소 경합에 묻힐 수 있다) — 그 탭이 가진 기록 그대로 */
    var v = await from.evaluate(function () { return JSON.stringify(APP.state); });
    return pg.evaluate(function (v) { window.dispatchEvent(new StorageEvent('storage', { key: 'ppolppol_v2', newValue: v })); }, v);
  }
  function idle(pg, ms) { return pg.waitForFunction(function () { return !APP.mealBusy(); }, null, { timeout: ms || 20000 }).then(function () { return true; }, function () { return false; }); }

  /* 1. 처음 부름 = 먹기 */
  var A = await open({ dpr: 2 });
  var pa = A.page, s0 = await st(pa);
  console.log('  (식탁 장면: ' + (s0.stub ? '대역 tools/meal-stub-scene.js — lane D 를 합친 뒤 진짜로 다시' : '진짜 (lane D)') + ')');
  ok(s0.table0 === 'ck_first' && s0.meals.length === 0, '기다리는 해초전 하나 · 식탁 기록 없음');
  ok(await toPlay(pa), '놀이방: 식탁 단추가 보인다');
  var s1 = await st(pa);
  ok(s1.table.label === '식탁, 해초전' && !s1.table.title && s1.table.text === '' && s1.table.w >= 44 && s1.table.h >= 44, "식탁 단추: '식탁, 해초전' · title 없음 · 글자 0 · 44 px (" + JSON.stringify(s1.table) + ')');
  ok(!s1.seat.hidden && s1.seat.label === '식탁에 앉기' && !s1.seat.title && s1.seat.w >= 44, "노란 점: '식탁에 앉기' · title 없음 · 44 px");
  ok(s1.call.hidden, '앉기 전엔 부르기 칩 없음');
  ok(await sit(pa), '식탁을 누르면 앉는다');
  await pa.waitForFunction(function () { return !document.getElementById('btn-call').hidden; }, null, { timeout: 5000 }).catch(function () {});
  var s2 = await st(pa);
  ok(!s2.call.hidden && s2.call.label === '뚜루 부르기' && !s2.call.title && s2.call.text === '' && s2.call.w >= 44 && s2.call.h >= 44, "부르기 칩: '뚜루 부르기' · 그림만 · title 없음 · 44 px (" + JSON.stringify(s2.call) + ')');
  ok(s2.table.label === '해초전 먹기' && s2.seat.hidden, "앉은 뒤 식탁 단추 = '해초전 먹기' · 노란 점은 숨음");
  var dprOk = await pa.evaluate(function () { var b = document.getElementById('btn-call'), r = b.getBoundingClientRect(), d = window.devicePixelRatio; var a = b.querySelector('.call-art').getBoundingClientRect(); return [r.left, r.top, a.left, a.top, a.width].every(function (v) { return Math.abs(v * d - Math.round(v * d)) < 0.01; }) && Math.round(a.width * d) === 16 * Math.floor(2 * d); });
  ok(dprOk, '칩 자리 · 그림이 기기 px 에 맞고 한 칸 = floor(2·dpr) 기기 px');
  await pa.screenshot({ path: path.join(SHOTS, 'eat-call-chip.png') });
  await pa.evaluate(function () { window.__eatSounds.length = 0; });
  await pa.click('#btn-call');
  await pa.waitForFunction(function () { var m = APP.meal; return m && m.stage === 'thinking'; }, null, { timeout: 15000 }).catch(function () {});
  var s3 = await st(pa);
  ok(s3.busy && s3.atTable && s3.bubble === '…' && s3.octVis === 'visible', "문어가 와서 앉고 생각 말풍선 '…' 이 보인다 (" + JSON.stringify({ busy: s3.busy, at: s3.atTable, b: s3.bubble, v: s3.octVis }) + ')');
  ok(s3.sounds.filter(function (x) { return /^bubble/.test(x); }).length === 0, '생각 말풍선은 소리 훅을 부르지 않는다 (' + s3.sounds.join(',') + ')');
  ok(s3.meals.length === 1 && s3.meals[0].ask === 'eat/demo-rules/first' && s3.meals[0].ate === null && s3.saved.meals.length === 1 && s3.saved.meals[0].ask, '대답은 누른 순간 저장 (처음 = 먹기 · 아직 안 먹음)');
  ok(s3.call.hidden && s3.table.hidden, '연출 중엔 칩 · 식탁 단추가 숨는다');
  var blocked = await pa.evaluate(function () { var r = APP.openMachine(); var c = document.getElementById('btn-cook'); if (c) c.click(); return { machine: r, runner: !!document.querySelector('.rn-overlay[open], dialog#runner[open], #runner-dlg[open]'), cook: document.getElementById('cook-overlay').open }; });
  ok(blocked.machine === false && !blocked.runner, '연출 중 오락기는 아무것도 안 한다');
  if (cookGuarded) ok(!blocked.cook, '연출 중 조리대는 아무것도 안 한다 (K2 openCook 줄)');
  else console.log('  (조리대 막기: K2 의 openCook 줄이 아직 없다 — 합친 뒤 다시)');
  if (blocked.cook) await pa.evaluate(function () { document.getElementById('cook-overlay').close(); });
  await pa.waitForFunction(function () { return document.getElementById('toast').textContent.indexOf('데모 규칙') >= 0; }, null, { timeout: 8000 }).catch(function () {});
  var s4 = await st(pa);
  ok(s4.toast === '뚜루도 같이 먹기로 했어. 데모 규칙' && s4.tail === '데모 규칙', "알림: '뚜루도 같이 먹기로 했어.' + 꼬리 '데모 규칙' (" + s4.toast + ')');
  var tl = await pa.evaluate(function () { var t = document.getElementById('toast'), b = t.querySelector('.lby'), cs = getComputedStyle(b); return { rects: b.getClientRects().length, fs: cs.fontSize, tfs: getComputedStyle(t).fontSize, col: cs.color, tcol: getComputedStyle(t).color }; });
  ok(tl.rects === 1 && tl.fs === tl.tfs && tl.col !== tl.tcol, '알림 꼬리는 한 줄 통째 · 글자 크기 그대로 · 꼬리 색 (' + JSON.stringify(tl) + ')');
  await pa.screenshot({ path: path.join(SHOTS, 'eat-answer.png') });
  ok(await idle(pa), '식사가 끝난다');
  var s5 = await st(pa);
  ok(s5.table0 === null && s5.meals.length === 1 && s5.meals[0].ate && s5.meals[0].ate.oct === true && s5.meals[0].ate.fx === 'sparkle', '기록: 식탁 비움 · ate { oct: true, fx: sparkle }');
  ok(s5.saved.table === null && s5.saved.meals[0].ate, '식사가 저장됐다');
  ok(s5.rows.length === 2 && s5.rows[0].label === '식탁' && s5.rows[0].text === '뚜루도 같이 먹기로 했어. 데모 규칙' && s5.rows[0].tail === '데모 규칙' && s5.rows[1].text === '해초전을 같이 먹었어. 오늘 하루 둘 다 반짝이가 따라다녀.', "로그 '식탁' 행 둘 (" + JSON.stringify(s5.rows) + ')');
  ok(s5.rows.every(function (r) { return r.expr === null; }), '식탁 행에 초상 · 얼굴 없음 (집 목소리)');
  ok(s5.aura && s5.aura.me === 'sparkle' && s5.aura.oct === 'sparkle', '효과: 나 · 문어 둘 다 반짝이');
  if (s5.stub) {
    var bites = s5.calls.filter(function (c) { return c[0] === 'bite'; }).map(function (c) { return c[1]; }).join(',');
    ok(bites === 'me,oct,me,oct', '한 입씩: 나 · 문어 · 나 · 문어 (' + bites + ')');
    ok(s5.calls.some(function (c) { return c[0] === 'aura' && c[1] === 'me' && c[2] === 'sparkle' && c[3]; }), '효과는 피어나며 (bloom) 켜진다');
    var beats = s5.calls.filter(function (c) { return c[0] === 'beat'; }).map(function (c) { return c[1]; }).join(',');
    ok(beats === 'think,ponder,eat', '박자: think · ponder · eat (' + beats + ')');
  }
  ok(s5.atTable && !s5.call.hidden === false || s5.atTable, '식사 뒤 문어는 앉아 있다 (내가 앉아 있는 동안)');
  ok(/뚜루는 식탁 맞은편에 앉아 있어\./.test(s5.desc) && /반짝이가 따라다녀\./.test(s5.desc), '장면 설명: 맞은편 · 효과 (' + s5.desc + ')');
  await pa.screenshot({ path: path.join(SHOTS, 'eat-after.png') });

  /* 2. 앉은 채 둘째 요리 → 문어 위 칩 → 걸어오지 않고 묻는다 */
  await pa.evaluate(function (d) { APP.mealDish(d); }, dish('ck_second', 'kkochi'));
  await pa.waitForFunction(function () { return !document.getElementById('btn-call').hidden; }, null, { timeout: 5000 }).catch(function () {});
  var s6 = await st(pa);
  ok(!s6.call.hidden && s6.atTable && s6.table0 === 'ck_second', '둘째 요리: 앉아 있는 문어 위에 칩');
  var comes0 = s6.calls.filter(function (c) { return c[0] === 'come'; }).length;
  await pa.click('#btn-call');
  ok(await idle(pa), '둘째 식사도 끝난다');
  var s7 = await st(pa);
  ok(s7.meals.length === 2 && s7.meals[1].ask && s7.meals[1].ate && s7.meals[1].ate.oct === (s7.meals[1].ask.indexOf('eat/') === 0), '둘째 요리에 대답 하나 · 대답대로 먹음');
  if (s7.stub) { var c2 = s7.calls.filter(function (c) { return c[0] === 'come'; }).slice(comes0); ok(c2.length === 1 && c2[0][2] === 'seated', '이미 앉아 있어서 걸어오지 않는다 (octToTable 은 바로 풀림)'); }
  else ok(s7.info.oct === 'seated', '문어는 그대로 앉아 있다');
  ok(s7.aura.me === 'petal', '내 효과는 늦게 먹은 꽃잎으로 바뀐다');

  /* 3. 새로고침: 효과 그대로 · 다시 묻지 않음 */
  await pa.reload(); await pa.waitForFunction(function () { return window.APP && APP.scene && document.documentElement.classList.contains('booted'); }, null, { timeout: 30000 });
  await pa.waitForTimeout(300);
  var s8 = await st(pa);
  ok(s8.meals.length === 2 && s8.meals.every(function (m) { return m.ate; }) && s8.aura && s8.aura.me === 'petal', '새로고침: 기록 그대로 · 효과 다시 (' + JSON.stringify(s8.aura) + ')');
  ok(s8.rows.length >= 3, '새로고침: 오늘 칸에 식탁 행이 다시 그려진다 (' + s8.rows.length + ')');
  /* 4. 다음 날: 효과 없음 · 기록 그대로 */
  await pa.evaluate(function (d) { sessionStorage.setItem('__eat_day', d); window.__ppolTest.today = d; APP.mealApply(); }, D2);
  var s9 = await st(pa);
  ok(s9.aura && s9.aura.me === null && s9.aura.oct === null && s9.meals.length === 2, '다음 날: 효과 없음 · 기록 그대로');
  await pa.screenshot({ path: path.join(SHOTS, 'eat-next-day.png') });
  /* 5. 혼자 먹기: 식사 행만 */
  await pa.evaluate(function (d) { APP.mealDish(d); }, Object.assign(dish('ck_alone', 'jumeokbap'), { day: D2 }));
  ok(await toPlay(pa) && await sit(pa), '셋째 요리: 놀이방 · 앉기');
  await tapSpot(pa, '#btn-table');
  ok(await idle(pa), '혼자 먹기가 끝난다');
  var s10 = await st(pa);
  var al = s10.meals[2];
  ok(al && al.ask === null && al.ate && al.ate.oct === null && al.ate.fx === 'star', '혼자: ask 없음 · ate.oct null');
  var todayRows = s10.rows.filter(function (r) { return r.day === D2; });   /* 어제 칸은 1분 틱이 넘길 때까지 남아 있을 수 있다 — 오늘 칸만 본다 */
  ok(todayRows.length === 1 && todayRows[0].text === '주먹밥을 먹었어. 오늘 하루 별이 따라다녀.', "식사 행만 ('" + (todayRows[0] || {}).text + "')");
  ok(s10.aura.me === 'star' && s10.aura.oct === null, '내 효과만');
  /* 6. 자는 문어: 칩 없음 · 저장 없음 */
  await pa.evaluate(function (d) { APP.mealDish(d); }, Object.assign(dish('ck_sleep', 'jeon'), { day: D2 }));
  await pa.evaluate(function () { APP.octState('sleep'); });
  await pa.waitForTimeout(500);
  var s11 = await st(pa), before = JSON.stringify(s11.saved.meals);
  var r11 = await pa.evaluate(function () { return APP.mealCall(); });
  var s12 = await st(pa);
  ok(s11.call.hidden && r11 === false && JSON.stringify(s12.saved.meals) === before && !s12.atTable, '자는 문어: 칩 없음 · 불러도 저장 없음 · 깨우지 않음');
  await pa.evaluate(function () { APP.octState('idle'); });
  await A.ctx.close();

  /* 7. 두 탭 · 다른 탭이 쉬는 차례를 끝냄 · 숨김 → 보임 */
  var ctx2 = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, locale: 'ko-KR' });
  await ctx2.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
  var T1 = await open({ ctx: ctx2 }), T2 = await open({ ctx: ctx2 });
  var p1 = T1.page, p2 = T2.page;
  ok(await toPlay(p1) && await sit(p1), '[두 탭] 1: 놀이방 · 앉기');
  await p1.waitForFunction(function () { return !document.getElementById('btn-call').hidden; }, null, { timeout: 5000 }).catch(function () {});
  var px26 = await p1.evaluate(function () { var b = document.getElementById('btn-call'), r = b.getBoundingClientRect(), d = window.devicePixelRatio, a = b.querySelector('.call-art').getBoundingClientRect(); return { d: d, v: [r.left, r.top, a.left, a.top].map(function (v) { return +(v * d).toFixed(3); }), w: +(a.width * d).toFixed(2) }; });
  ok(px26.d === 2.625 && px26.v.every(function (v) { return Math.abs(v - Math.round(v)) < 0.1; }) && Math.abs(px26.w - 80) < 0.1, '[412×915 @2.625] 칩 자리 · 그림 왼쪽 위가 기기 px 에 (레이아웃 단위 1/64 CSS px 반올림 안 — 그리기는 기기 px 에 맞춰진다) · 한 칸 5 기기 px (' + JSON.stringify(px26) + ')');
  await p1.click('#btn-call');
  await p1.waitForFunction(function () { var m = APP.meal; return m && (m.stage === 'thinking' || m.stage === 'answer' || m.stage === 'eating'); }, null, { timeout: 10000 }).catch(function () {});
  /* 다른 탭: 방금 끝난 산책 (깨어 있는 틈 0 → 바로 낮잠) */
  var other = await p2.evaluate(function () { var S = APP.state, now = Date.now(); S.trips.push({ id: 'trip_eat', status: 'done', kind: 'out', date: window.__ppolTest.today, startedAt: now - 60000, endedAt: now, by: 'demo', events: [] }); S.octopus.state = 'sleep'; APP.save(); return JSON.stringify(S); });
  await p1.evaluate(function (v) { window.dispatchEvent(new StorageEvent('storage', { key: 'ppolppol_v2', newValue: v })); }, other);   /* 그 탭이 쓴 그대로 (저장소 경합 없이) */
  var tw = await p1.evaluate(function () { return { trip: APP.state.trips.some(function (t) { return t.id === 'trip_eat'; }), st: APP.state.octopus.state, oct: APP.oct.state, at: APP.octAtTable() }; });
  ok(tw.trip && tw.st === 'sleep' && tw.oct !== 'sleep' && tw.at, '[두 탭] 다른 탭의 쉬는 차례를 받았지만 식탁에선 잠들지 않는다 (' + JSON.stringify(tw) + ')');
  await p1.evaluate(function () { Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return true; } }); document.dispatchEvent(new Event('visibilitychange')); });
  await p1.waitForTimeout(400);
  await p1.evaluate(function () { delete document.hidden; Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return false; } }); document.dispatchEvent(new Event('visibilitychange')); });
  await idle(p1);
  var t1 = await st(p1);
  ok(t1.oct !== 'sleep' && t1.anchor !== 'blanket' || !t1.atTable, '[두 탭] 식탁에 앉은 채 잠들지 않고 담요 자리로 뛰지 않는다 (oct ' + t1.oct + ', anchor ' + t1.anchor + ', atTable ' + t1.atTable + ')');
  var meal1 = t1.meals.filter(function (m) { return m.dish === 'ck_first'; })[0];
  ok(meal1 && meal1.ask && (meal1.ate === null ? t1.rows.length === 0 : true), '[두 탭] 숨김 전에 먹지 않았으면 대답만 남고 행은 없다 (' + JSON.stringify(meal1) + ')');
  /* 일어남 → 문어가 떠남 → 그 뒤에 잠 */
  await p1.evaluate(function () { if (window.__mealStub) __mealStub.stand(); else return APP.scene.playerStandTable(); });
  await p1.waitForFunction(function () { return !APP.octAtTable(); }, null, { timeout: 10000 }).catch(function () {});
  await p1.waitForFunction(function () { return APP.oct.state === 'sleep'; }, null, { timeout: 15000 }).catch(function () {});
  var t2 = await st(p1);
  ok(!t2.atTable && t2.oct === 'sleep', '[두 탭] 문어는 집에 간 뒤에 잔다 (oct ' + t2.oct + ')');
  /* 다른 탭이 먹은 식사의 효과를 본다 */
  var hasAte = t2.meals.some(function (m) { return m.ate; });
  if (hasAte) {
    await poke(p2, p1);
    var t3 = await st(p2);
    ok(t3.aura && t3.aura.me, '[두 탭] 다른 탭도 효과를 켠다 (' + JSON.stringify(t3.aura) + ')');
  } else {
    await p1.evaluate(function () { APP.octState('idle'); });
    ok(await sit(p1), '[두 탭] 다시 앉기');
    await tapSpot(p1, '#btn-table');
    await idle(p1);
    await poke(p2, p1);
    var t4 = await st(p2);
    ok(t4.aura && t4.aura.me === 'sparkle' && t4.meals.some(function (m) { return m.dish === 'ck_first' && m.ate; }), '[두 탭] 다른 탭이 먹은 식사 · 효과를 받는다 (' + JSON.stringify(t4.aura) + ')');
  }
  await ctx2.close();

  /* 8. 모션 줄이기 */
  var R = await open({ reduced: true, w: 320, h: 568, dpr: 2 });
  ok(await toPlay(R.page) && await sit(R.page), '[모션 줄이기] 앉기');
  await R.page.waitForFunction(function () { return !document.getElementById('btn-call').hidden; }, null, { timeout: 5000 }).catch(function () {});
  var r0 = await st(R.page);
  ok(!r0.call.hidden && r0.call.y >= 0, '[모션 줄이기 · 320×568] 칩이 보인다');
  await R.page.click('#btn-call');
  ok(await idle(R.page), '[모션 줄이기] 식사가 끝난다');
  var r1 = await st(R.page);
  ok(r1.meals[0] && r1.meals[0].ate, '[모션 줄이기] 기록');
  if (r1.stub) ok(r1.calls.some(function (c) { return c[0] === 'come' && c[1] === true; }), '[모션 줄이기] 문어는 바로 앉는다 (instant)');
  await R.ctx.close();

  /* 9. ?scene=2d: 식탁 UI 없음 · 요리는 기다림 · 에러 0 */
  var G = await open({ q: '&scene=2d' });
  await G.page.evaluate(function () { return APP.goRoom('play'); });
  await G.page.waitForTimeout(800);
  var g = await G.page.evaluate(function (d) {
    var ok1 = APP.mealDish(d);
    return { mode: APP.sceneMode, ok: ok1, table: APP.state.user.table && APP.state.user.table.id, b: ['btn-table', 'btn-seat', 'btn-call'].map(function (id) { return document.getElementById(id).hidden; }), tap: APP.mealTableTap(), call: APP.mealCall() };
  }, dish('ck_twod'));
  ok(g.mode === '2d' && g.ok && g.table === 'ck_twod' && g.b.every(Boolean) && g.tap === false && g.call === false, '[2D] 식탁 단추 없음 · 요리는 기록 · 누름은 아무것도 안 함 (' + JSON.stringify(g) + ')');
  await G.ctx.close();
  ok(bag.length === 0, '[EAT] 페이지 에러/콘솔 에러 0' + (bag.length ? ': ' + bag.join(' | ') : ''));
}

/* ── 7차 갈래 자리 (11-21): 새 시나리오 함수는 제 표시 줄 바로 아래에만 ── */
/* [7-U] */
/* U7 (11-21 갈래 U): 상태 줄 날 수 'D+N' · (아래에 이어서) 설정 접기 · 스티커 크기 · 전체 화면 놀이 중 장면 멈춤 */
async function scenarioU7(browser) {
  console.log('\n== U7. 상태 줄 D+N');
  var days = ['2026-11-01', '2026-11-03', '2026-11-08'];
  var RED = '#e8463c', BORN = 1762600000000, bag = []; bag.ignored = [];
  var rec = { v: 2, octopus: { name: '뚜루', born: BORN, trips: 0, invites: 3, days: days.slice(), affinity: {}, visits: {}, state: 'idle', color: RED, colors: [{ at: BORN, date: '2026-11-06', color: RED, how: 'first', by: 'player' }] },
    room: { lantern: 3, souvenirs: [], posterOrder: [] }, trips: [], notes: {}, curiosityNotes: [], salon: { asks: [] }, user: { shells: 4, seeds: 1, days: days.slice(), giftDay: '2026-11-08' },
    settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: RED, flipped: false, pixelFont: true, albumSeen: 0 } };
  /* 새 탭: w × h · 기록 (없으면 첫 실행) · 오늘 */
  async function openApp(w, h, seed, today, q) {
    var ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: 'ko-KR', colorScheme: 'light', hasTouch: w < 1000, isMobile: w < 1000 });
    await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
    var page = await ctx.newPage(); watchErrors(page, bag);
    await page.addInitScript({ content: (seed ? "if (!localStorage.getItem('__seed')) { localStorage.setItem('__seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(seed)) + '); } ' : '') + 'window.__ppolTest = Object.assign(window.__ppolTest || {}, { today: ' + JSON.stringify(today || '2026-11-08') + ' });' });
    await page.goto('file://' + ROOT + '/index.html?dev=0&intro=0' + (q || ''));
    await page.waitForFunction(function () { return window.APP && APP.state; }, null, { timeout: 20000 });
    if (seed) { await page.waitForSelector('#btn-go:not(.away)', { timeout: 20000 }); await page.waitForFunction(function () { return !APP.goResting; }, null, { timeout: 20000 }); }
    await page.waitForTimeout(400);
    return { ctx: ctx, page: page };
  }
  var o = await openApp(360, 740, rec), page = o.page;
  async function dayNow() { return page.evaluate(function () { var e = document.getElementById('day-n'), r = e.getBoundingClientRect(), n = document.getElementById('oct-name'), nr = n.getBoundingClientRect(), pr = document.querySelector('#pips .pip-row').getBoundingClientRect(), tg = document.getElementById('brain-tag').getBoundingClientRect();
    return { txt: e.textContent, aria: e.getAttribute('aria-label'), hidden: e.hidden, w: r.width, l: r.left, r: r.right, vis: r.width > 0 && r.height > 0 && r.right <= innerWidth && r.left >= 0, cut: n.scrollWidth > n.clientWidth, nameR: nr.right, pipsL: pr.left, pipsR: pr.right, pipsW: pr.width, tagR: tg.right, tagW: tg.width, n: APP.dayCount, fs: parseFloat(getComputedStyle(e).fontSize), doc: document.title }; }); }
  var d0 = await dayNow();
  console.log('   day:', JSON.stringify(d0));
  ok(d0.txt === 'D+3' && d0.aria === '들어온 지 3일째' && !d0.hidden && d0.n === 3, "상태 줄 'D+3' · aria '들어온 지 3일째' (오늘 선물 줄의 '들어온 날 N일째' 와 같은 수)");
  ok(d0.vis && !d0.cut && d0.pipsW >= 55 && d0.tagW > 0 && d0.l >= d0.tagR - 0.5 && d0.fs >= 12, '360 px: 이름 (안 잘림) · 데모 · 등불 칸 · D+N 이 다 보이고 안 겹친다 (글자 ' + d0.fs + 'px)');
  ok(d0.doc === '뚜루 · 뽈뽈 문어', "탭 제목 '<이름> · 뽈뽈 문어' (" + d0.doc + ')');
  /* 설정 구역 접기 (11-21): 선물 상자 · 내 모습만 펼쳐서 열린다 · 제목 줄 (summary) 을 누르면 펼쳐진다 · 닫았다 다시 열어도 그대로 (쪽이 사는 동안) · 꺾쇠는 그림 (글자 없음) */
  function folds() { return page.evaluate(function () { return [].map.call(document.querySelectorAll('#set-body > details.set-sec'), function (d) { return d.getAttribute('data-sec') + (d.open ? '+' : '-'); }).join(' '); }); }
  await page.click('#btn-settings'); await page.waitForSelector('#settings-sheet[open]');
  var f0 = await folds(), fi = await page.evaluate(function () {
    var sm = document.querySelector('#set-body details[data-sec="sound"] > summary'), r = sm.getBoundingClientRect(), af = getComputedStyle(sm, '::after'), snd = document.getElementById('set-sound').getBoundingClientRect();
    return { focus: document.activeElement && document.activeElement.id, h: r.height, h3: !!sm.querySelector('h3#rs-sound'), mark: af.content, clip: af.clipPath !== 'none', mw: parseFloat(af.width), sndH: snd.height, last: document.getElementById('set-body').lastElementChild.className, txt: sm.innerText.trim() };
  });
  ok(f0 === 'gift+ color- look+ sound- screen- claude- data- who-', "설정: '문어 선물 상자' · '내 모습' 만 펼쳐져 열린다 (" + f0 + ')');
  fi.sndH = (await page.isVisible('#set-sound')) ? 1 : 0;
  ok(fi.focus === 'set-h' && fi.h >= 44 && fi.h3 && fi.txt === '소리' && fi.mark === '\"\"' && fi.clip && fi.mw >= 9 && fi.sndH === 0 && /set-credits/.test(fi.last), '설정: 포커스는 제목 · 접힌 구역의 제목 줄 44px 이상 · 꺾쇠는 그림 (글자 없음) · 접힌 칸은 안 보임 · 맨 아래 링크는 구역 밖 ' + JSON.stringify(fi));
  await page.click('#set-body details[data-sec="sound"] > summary'); await page.waitForTimeout(100);
  await page.focus('#set-body details[data-sec="gift"] > summary'); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
  var f1 = await folds(); await page.click('#set-sound'); await page.click('#set-sound');   /* 펼친 구역의 칸은 눌린다 (켰다 끈다) */
  await page.click('#set-close'); await page.waitForSelector('#settings-sheet[open]', { state: 'hidden' });
  await page.click('#btn-settings'); await page.waitForSelector('#settings-sheet[open]');
  var f2 = await folds();
  ok(f1 === 'gift- color- look+ sound+ screen- claude- data- who-' && f2 === f1, '설정: 제목 줄을 누르면 (키보드 Enter 도) 펼쳐지고 접힌다 · 닫았다 다시 열어도 그대로 (' + f1 + ' → ' + f2 + ')');
  await page.click('#set-close'); await page.waitForSelector('#settings-sheet[open]', { state: 'hidden' });
  /* 포스터 스티커 (11-21 주인: "너무 작아서 안 보여"): 앨범 카드 32 CSS px (예전 16) · 크게 보기 앞면 1.5배 (300 단위 포스터: 방 그림 있음 32 → 48 · 없음 64 → 96) — 아트 1px = 기기 px 정수 · 장면 칸 안 */
  await page.evaluate(function () { APP.state.trips.push({ id: 'u7-poster', date: '2026-11-08', seq: 1, seed: 77, status: 'done', kind: 'out', startedAt: 1, endedAt: 2, events: [], receipt: null, poster: { title: '시험 포스터', type: 'poster', line: '시험', scene: 'home', stickerPos: { x: 70, y: 28, rot: 0 } } }); APP.state.room.posterOrder.push('u7-poster'); APP.save(); APP.renderAll(); });
  function stk(sel) { return page.evaluate(function (sel) { var e = document.querySelector(sel); if (!e) return null; var r = e.getBoundingClientRect(), sv = e.ownerSVGElement.getBoundingClientRect(), d = devicePixelRatio; return { css: r.width, per: r.width * d / 16, inside: r.left >= sv.left - 0.5 && r.right <= sv.right + 0.5 && r.top >= sv.top - 0.5 && r.bottom <= sv.bottom + 0.5, units: +e.getAttribute('data-ss'), k: sv.width / e.ownerSVGElement.viewBox.baseVal.width }; }, sel); }
  await page.click('#btn-album'); await page.waitForSelector('#album-sheet[open]'); await page.waitForTimeout(500);
  var sc = await stk('#album .pcard[data-trip="u7-poster"] .stk image');
  await page.click('#album .pcard[data-trip="u7-poster"]'); await page.waitForSelector('#poster-dialog[open]'); await page.waitForTimeout(1500);
  var sf = await stk('#pd-front .stk image');
  console.log('   stickers:', JSON.stringify({ card: sc, front: sf }));
  ok(sc && Math.abs(sc.css - 32) < 0.01 && Math.abs(sc.per - Math.round(sc.per)) < 0.01 && sc.inside, '앨범 카드 스티커 32 CSS px (아트 1px = 기기 px 정수 · 카드 안)');
  ok(sf && (sf.units === 48 || sf.units === 96) && sf.css >= 44 && Math.abs(sf.per - Math.round(sf.per)) < 0.01 && sf.inside, '크게 보기 앞면 스티커: ' + (sf && sf.units) + ' 단위 (예전 32 · 64 의 1.5배) · 그려진 크기 ' + (sf && sf.css.toFixed(1)) + ' CSS px 가 기기 px 정수 배 · 포스터 안');
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  if (await page.$('#album-sheet[open]')) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  /* 전체 화면 놀이 (달리기 · 부엌) 가 열린 동안 3D 장면은 그리지 않는다 (계산은 1 초 10 번 — 귀가 같은 흐름은 끝난다) · 닫으면 시계가 뛰지 않고 잇는다 (11-21) */
  if (await page.evaluate(function () { return APP.sceneMode === '3d' && typeof APP.scene.setCovered === 'function'; })) {
    function clk() { return page.evaluate(function () { var c = APP.scene.clock(); return { t: c.time, n: c.frames, d: c.draws, cov: APP.scene.covered() }; }); }
    await page.evaluate(function () { return APP.goRoom('play'); });
    await page.waitForFunction(function () { var m = APP.scene.motion(); return APP.room === 'play' && !m.trans && m.dq === ''; }, null, { timeout: 30000 }); await page.waitForTimeout(600);
    var c0 = await clk(); await page.waitForTimeout(700); var c1 = await clk();
    await page.evaluate(function () { document.getElementById('btn-machine').click(); }); await page.waitForSelector('#runner-dlg[open]', { timeout: 15000 }); await page.waitForTimeout(300);
    var c2 = await clk(); await page.waitForTimeout(1200); var c3 = await clk();
    await page.evaluate(function () { RUNNER.close(); }); await page.waitForFunction(function () { return APP.scene.clock().frames > 0 && !APP.scene.covered(); }, null, { timeout: 5000 }); await page.waitForTimeout(700);
    var c4 = await clk();
    console.log('   covered:', JSON.stringify([c0, c1, c2, c3, c4]));
    ok(!c0.cov && c1.d > c0.d && c2.cov && c3.cov && c3.d === c2.d && c3.n > c2.n, '달리기 창이 열린 동안 장면은 그리지 않는다 (그리기 ' + c2.d + ' → ' + c3.d + ') · 시뮬레이션은 돈다 (' + c2.n + ' → ' + c3.n + ' — 창을 연 채 산책이 끝나야 한다) · 평소엔 그린다 (' + c0.d + ' → ' + c1.d + ')');
    ok(!c4.cov && c4.d > c3.d && c4.t - c3.t < (c4.n - c3.n) * 0.1 + 1e-6, '닫으면 다시 그리고 시계는 뛰지 않는다 (+' + (c4.t - c3.t).toFixed(2) + ' s · ' + (c4.n - c3.n) + ' 프레임 · 그리기 +' + (c4.d - c3.d) + ')');
    await page.evaluate(function () { var o = document.getElementById('cook-overlay'); o.showModal(); }); await page.waitForTimeout(200);
    var k0 = await clk(); await page.waitForTimeout(800); var k1 = await clk();
    await page.evaluate(function () { document.getElementById('cook-overlay').close(); }); await page.waitForTimeout(600);
    var k2 = await clk();
    ok(k0.cov && k1.d === k0.d && !k2.cov && k2.d > k1.d, '부엌 창이 열린 동안에도 그리기 0 · 닫으면 다시 그린다 (' + [k0.d, k1.d, k2.d].join(' → ') + ')');
    await page.evaluate(function () { return APP.goRoom('attic'); });
    await page.waitForFunction(function () { var m = APP.scene.motion(); return !APP.room && !m.trans && m.dq === ''; }, null, { timeout: 30000 });
  }
  /* 열어 둔 탭에서 날이 바뀌면 같이 오른다 (dailyGift) */
  await page.evaluate(function () { window.__ppolTest.today = '2026-11-09'; APP.dailyGift(); });
  var d1 = await dayNow();
  ok(d1.txt === 'D+4' && d1.aria === '들어온 지 4일째', "날이 바뀌면 'D+4' (" + d1.txt + ')');
  await o.ctx.close();
  /* 첫 날을 세기 전 (기록 없음 · 이름 짓기 전) 엔 아무것도 안 보인다 */
  var o2 = await openApp(360, 740, null);
  var d2 = await o2.page.evaluate(function () { var e = document.getElementById('day-n'); return { hidden: e.hidden, txt: e.textContent, w: e.getBoundingClientRect().width, aria: e.getAttribute('aria-label') }; });
  ok(d2.hidden && d2.txt === '' && d2.w === 0 && d2.aria === null, '첫 날을 세기 전: D+N 안 보임 (' + JSON.stringify(d2) + ')');
  await o2.ctx.close();
  /* 넓은 화면: 바 안에 한 줄로 */
  var o3 = await openApp(1280, 800, rec);
  var d3 = await o3.page.evaluate(function () { var e = document.getElementById('day-n').getBoundingClientRect(), s = document.getElementById('status').getBoundingClientRect(); return { inBar: e.top >= s.top && e.bottom <= s.bottom && e.right <= s.right, txt: document.getElementById('day-n').textContent }; });
  ok(d3.inBar && d3.txt === 'D+3', '1280 px: D+N 이 바 안 (' + JSON.stringify(d3) + ')');
  await o3.ctx.close();
  /* 빈 화면 채우기 (11-21): 실내 (다락 · 위층 · 놀이방) 의 허공에 먼 풍경 — 마당 (바깥) 에는 없음 · 드로콜은 ?vista=0 과 같다 · 돌려 보면 몇 px 밀린다 · 모션 줄이기면 물결이 멈춘다 */
  var o4 = await openApp(360, 740, rec, '2026-11-08'), p4 = o4.page;
  if (await p4.evaluate(function () { return APP.sceneMode === '3d' && typeof APP.scene.vista === 'function' && !!window.VISTA; })) {
    async function settle(pg, room) { await pg.evaluate(function (r) { return APP.goRoom(r); }, room); await pg.waitForFunction(function (r) { var m = APP.scene.motion(); return (APP.room || 'attic') === r && !m.trans && m.dq === ''; }, room, { timeout: 30000 }); await pg.waitForTimeout(700); }
    function vis(pg) { return pg.evaluate(function () { var v = APP.scene.vista(), st = APP.scene.stats(); return { shown: v.shown, w: v.w, h: v.h, t: st.target, frame: v.frame, paints: v.paints, off: v.off, calls: st.calls, key: v.key }; }); }
    /* 화면 구석 (허공) 의 색: 풍경이 깔렸으면 한 가지 색이 아니다 */
    function corners(pg) { return pg.evaluate(function () { var c = document.querySelector('#scene canvas'), r = c.getBoundingClientRect(), n = {}, k = 0; for (var y = 4; y < r.height; y += 9) [3, r.width - 4].forEach(function (x) { if (APP.scene.voidAt(r.left + x, r.top + y)) k++; }); return { voids: k }; }); }
    var va = await vis(p4), ca = await corners(p4);
    ok(va.shown && va.w === va.t[0] + 40 && va.h === va.t[1] && /\|(day|dusk|night|dawn)\|/.test(va.key) && ca.voids > 20, '다락: 허공에 먼 풍경 (그림 = 렌더 타깃 ' + va.t.join('×') + ' + 좌우 여백 · 가장자리 허공 ' + ca.voids + ' 점) ' + va.key);
    await p4.evaluate(function () { APP.scene.setYaw(90, true); }); await p4.waitForTimeout(500);
    var vy = await vis(p4); await p4.evaluate(function () { APP.scene.setYaw(0, true); }); await p4.waitForTimeout(300);
    ok(va.off === 0 && vy.off !== 0 && Math.abs(vy.off) <= 20, '방을 돌리면 풍경이 반대쪽으로 몇 px 밀린다 (0° ' + va.off + ' → 90° ' + vy.off + ' 아트 px)');
    var f0 = va.frame; await p4.waitForTimeout(1500); var vb = await vis(p4);
    ok(vb.frame !== f0 && vb.paints > va.paints && vb.paints - va.paints <= 8, '물결은 1 초에 두세 칸만 다시 그린다 (1.5 s 에 ' + (vb.paints - va.paints) + ' 번)');
    await settle(p4, 'loft'); var vl = await vis(p4); await settle(p4, 'attic'); await settle(p4, 'play'); var vp = await vis(p4); await settle(p4, 'attic');
    ok(vl.shown && vp.shown, '위층 · 놀이방에도 풍경');
    if (await p4.evaluate(function () { return !document.getElementById('btn-yard').hidden || true; })) { await settle(p4, 'yard'); var vyd = await vis(p4); ok(!vyd.shown, '마당 (바깥) 에는 풍경을 깔지 않는다 (땅이 화면 끝까지)'); await settle(p4, 'attic'); }
    await p4.evaluate(function () { APP.scene.setReducedMotion(true); }); await p4.waitForTimeout(700); var r0 = await vis(p4); await p4.waitForTimeout(1200); var r1 = await vis(p4);
    ok(r0.shown && r0.frame === 0 && r1.frame === 0 && r1.paints === r0.paints, '모션 줄이기: 물결이 멈춘다 (다시 그리지 않음)');
    var o5 = await openApp(360, 740, rec, '2026-11-08', '&vista=0'), v5 = await vis(o5.page);
    ok(!v5.shown && v5.calls === va.calls, '?vista=0 이면 끔 (예전 하늘 띠) · 드로콜은 켰을 때와 같다 (' + va.calls + ' = ' + v5.calls + ')');
    await o5.ctx.close();
  }
  await o4.ctx.close();
  /* 11-24 보이는 글자는 16 px 이상 — 픽셀 글꼴을 끈 (data-font=system) 화면 · 시트 전부 (HUD · 등불 말풍선 · 알림 · 설정 (다 펼침) · 앨범 · 오늘의 산책 · 가방 · 옷장) */
  var sysRec = JSON.parse(JSON.stringify(rec)); sysRec.settings.pixelFont = false;
  var o6 = await openApp(360, 740, sysRec), p6 = o6.page;
  function small(tag) { return p6.evaluate(function (tag) {
    var out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      var e = n.parentElement; if (!n.nodeValue.trim() || !e || e.closest('svg, .sr-only')) continue;
      var r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
      var p = e, vis = true; while (p) { var c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden' || (p.tagName === 'DIALOG' && !p.open) || (p.tagName === 'DETAILS' && !p.open && !e.closest('summary'))) { vis = false; break; } p = p.parentElement; }
      if (vis && parseFloat(getComputedStyle(e).fontSize) < 15.99) out.push(tag + ':' + (e.id || e.className || e.tagName) + ' ' + getComputedStyle(e).fontSize + ' «' + n.nodeValue.trim().slice(0, 8) + '»');
    }
    return out; }, tag); }
  var sm = [].concat(await small('hud'));
  await p6.click('#pips'); await p6.waitForTimeout(200); sm = sm.concat(await small('tip'));
  for (var sh of [['set', function () { APP.openSettings(); [].forEach.call(document.querySelectorAll('#set-body details'), function (d) { d.open = true; }); }], ['album', function () { document.getElementById('btn-album').click(); }],
    ['today', function () { var b = document.getElementById('btn-today'); if (b) b.click(); }], ['bag', function () { document.getElementById('btn-bag').click(); }], ['look', function () { APP.openLook(); }]]) {
    await p6.evaluate(function () { [].forEach.call(document.querySelectorAll('dialog[open]'), function (d) { d.close(); }); }); await p6.waitForTimeout(300);
    await p6.evaluate(sh[1]); await p6.waitForTimeout(700); sm = sm.concat(await small(sh[0]));
  }
  ok(sm.length === 0, '픽셀 글꼴을 끈 화면 · 시트에 16 px 밑 글자 없음 (' + sm.length + ' · ' + sm.slice(0, 4).join(' / ') + ')');
  await o6.ctx.close();
  /* 11-24 모션 줄이기: '산책 갈래?' 를 빠르게 두 번 (110 ms) 톡 → 둘째는 데려오기가 아니다 (SKIP_GUARD 600 ms 는 모션과 상관없이) */
  var rmRec = JSON.parse(JSON.stringify(rec)); rmRec.settings.motion = 'reduce';
  var o7 = await openApp(360, 740, rmRec), p7 = o7.page;
  await p7.route(/wikipedia\.org/, function (r) { return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); });   /* 나가는 산책의 위키 요청은 밖으로 보내지 않는다 */
  await p7.emulateMedia({ reducedMotion: 'reduce' }); await p7.waitForTimeout(2600);
  var dt = await p7.evaluate(function () { return new Promise(function (res) { var g = document.getElementById('btn-go'); g.click(); setTimeout(function () { g.click(); }, 110);
    setTimeout(function () { res({ away: g.classList.contains('away'), running: APP.state.trips.filter(function (t) { return t.status === 'running'; }).length }); }, 450); }); });
  ok(dt.away && dt.running === 1, '모션 줄이기: 빠른 두 번 톡의 둘째는 산책을 끝내지 않는다 (' + JSON.stringify(dt) + ')');
  await o7.ctx.close();
  /* 11-24 (주인: 거실에서 포스터를 누르면 화면이 검어졌다 깜빡인다): 벽 포스터를 손가락으로 톡 → 포스터 창이 열린 채 남고, 톡 뒤 프레임 (화면 그대로 떠서) 에 앞뒤보다 어두운 장이 없다.
     원인은 장면이 pointerup 처리 안에서 창을 열어 closedby="any" 가 그 손 뗌으로 2 ms 뒤 닫던 것 · 창 뒤 막이 한 번에 깔리던 것 */
  var pRec = JSON.parse(JSON.stringify(rec)); pRec.room.lantern = 5; pRec.room.posterOrder = ['u7w1']; pRec.trips = [{ id: 'u7w1', date: '2026-11-07', seq: 1, seed: 71, status: 'done', kind: 'out', startedAt: 1, endedAt: 2, events: [], receipt: null, poster: { title: '시험 포스터', type: 'poster', line: '시험 한 줄', scene: 'home' } }];
  var o8 = await openApp(360, 740, pRec), p8 = o8.page; await p8.waitForTimeout(1500);
  var wp = await p8.evaluate(function () { if (APP.sceneMode !== '3d') return null; for (var y = 60; y < innerHeight - 140; y += 5) for (var x = 8; x < innerWidth - 8; x += 5) { var r = APP.scene.pickAt(x, y); if (r && r.kind === 'poster') return [x, y]; } return null; });
  if (wp) {
    var cdp8 = await o8.ctx.newCDPSession(p8), fr8 = [];
    cdp8.on('Page.screencastFrame', function (f) { fr8.push(f.data); cdp8.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(function () {}); });
    await cdp8.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 }); await p8.waitForTimeout(300);
    await p8.evaluate(function () { window.__pdlog = []; var d = document.getElementById('poster-dialog'); new MutationObserver(function () { window.__pdlog.push(d.open); }).observe(d, { attributes: true, attributeFilter: ['open'] }); });
    await p8.touchscreen.tap(wp[0], wp[1]); await p8.waitForTimeout(1600); await cdp8.send('Page.stopScreencast');
    var pd = await p8.evaluate(function () { return { open: document.getElementById('poster-dialog').open, log: window.__pdlog }; });
    var lum = []; for (var fi = 0; fi < fr8.length; fi++) lum.push(await p8.evaluate(function (src) { return new Promise(function (res) { var im = new Image(); im.onload = function () { var c = document.createElement('canvas'); c.width = im.width; c.height = im.height; var g = c.getContext('2d'); g.drawImage(im, 0, 0); var d = g.getImageData(0, 0, c.width, c.height).data, s = 0, n = 0; for (var k = 0; k < d.length; k += 28) { s += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]; n++; } res(s / n / 255); }; im.src = 'data:image/png;base64,' + src; }); }, fr8[fi]));
    var dip = 0; for (var li = 1; li < lum.length - 1; li++) dip = Math.max(dip, Math.min(lum[li - 1], lum[li + 1]) - lum[li]);
    ok(pd.open && pd.log.join() === 'true', '벽 포스터 톡 → 포스터 창이 열린 채 (열림 기록 ' + JSON.stringify(pd.log) + ' — 예전엔 true,false: 2 ms 뒤 닫힘)');
    ok(lum.length >= 5 && dip < 0.04, '톡 뒤 ' + lum.length + ' 장: 앞뒤보다 어두운 장 없음 (가장 깊은 꺼짐 ' + dip.toFixed(3) + ' · 밝기 ' + lum.map(function (v) { return v.toFixed(2); }).join(' ') + ')');
  }
  await o8.ctx.close();
  ok(bag.length === 0, 'U7: 페이지 오류 없음 (' + bag.join(' | ').slice(0, 200) + ')');
}


/* [7-T] */
async function scenarioEatServe(browser) {
  console.log('\n== EAT (7차 T). 부엌 → 식탁: 들고 가기 (부르기 · 식탁에 두기) · 끊김 · 숨은 탭 · 모션 줄이기 · 2D · 새 요리 · 레시피');
  var bag = []; bag.ignored = [];
  var BORN = 1762600000000, D1 = '2026-11-21';
  var haveSpr = false;   /* 갈래 A 가 그림을 채웠나 (바탕 파일은 비어 있다 — get 이 null) */
  try { var CS0 = require(path.join(ROOT, 'js/cook-sprites.js')); haveSpr = !!(CS0 && CS0.get('table.gyeran', 0) && CS0.get('dish.gyeran', 0)); } catch (e) { haveSpr = false; }
  /* 갈래 A 의 그림 파일이 아직 없으면 (이 갈래만 있을 때) 작은 대역 그림으로 — 접시 (아래 넓은 줄) 위에 음식 상자 */
  var FAKE = "(function(){function mk(w,h,f){var d=new Uint8ClampedArray(w*h*4);for(var y=0;y<h;y++)for(var x=0;x<w;x++){var c=f(x,y);if(c){var k=(y*w+x)*4;d[k]=c[0];d[k+1]=c[1];d[k+2]=c[2];d[k+3]=255;}}return{w:w,h:h,d:d};}" +
    "function t(){return mk(16,12,function(x,y){if(y>=8&&y<=10)return[235,237,233];if(y>=3&&y<8&&x>=4&&x<=11)return[244,212,122];return null;});}" +
    "function b(){return mk(80,56,function(x,y){if(y>=40&&y<=50&&x>=4&&x<=75)return[235,237,233];if(y>=12&&y<40&&x>=18&&x<=61)return[244,212,122];return null;});}" +
    "var S={};['jeon','gyeran','jumeokbap','kkochi','cake'].forEach(function(n){S['table.'+n]=t();S['dish.'+n]=b();});" +
    "window.COOK_SPR={get:function(id){return S[id]||null;},ids:function(){return Object.keys(S);},info:function(id){var a=S[id];return a?{w:a.w,h:a.h,frames:1,ax:a.w===16?8:40,ay:a.w===16?10:44}:null;}};window.__fakeSpr=true;})();";
  function dish(id, recipe) { return { ppolCook: 'result', v: 1, id: id, recipe: recipe, seed: 5, look: { band: 1 }, day: D1 }; }
  function REC(user) {
    return { v: 2, octopus: { name: '뚜루', born: BORN, trips: 0, invites: 2, days: ['2026-11-19', '2026-11-20'], affinity: {}, visits: {}, state: 'idle', color: '#4a86d8',
      colors: [{ at: BORN, date: '2026-11-06', color: '#4a86d8', how: 'first', by: 'player' }] }, room: { lantern: 2, souvenirs: [], posterOrder: [] }, trips: [], notes: {}, curiosityNotes: [], salon: { asks: [] },
      settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: '#4a86d8', flipped: false, pixelFont: true, albumSeen: 0 }, user: user || { table: null, meals: [] } };
  }
  async function open(o) {
    o = o || {};
    var ctx = await browser.newContext({ viewport: { width: o.w || 360, height: o.h || 740 }, deviceScaleFactor: o.dpr || 2, locale: 'ko-KR', reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
    await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
    var page = await ctx.newPage(); watchErrors(page, bag);
    if (useStubs) { await page.addInitScript({ path: path.join(ROOT, 'tools/stubs.js') }); if (haveReal) await page.route(/\/js\/(world|brain)\.js$/, function (route) { return route.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stubbed by tools/smoke.js */' }); }); }
    await page.addInitScript({ content: "if (!localStorage.getItem('__sv_seed')) { localStorage.setItem('__sv_seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(REC(o.user))) + '); ' +
      (o.book ? "localStorage.setItem('ppolppol_cook_v0', " + JSON.stringify(JSON.stringify(o.book)) + '); ' : '') + "} window.__ppolTest = { today: '" + D1 + "' };" });
    await routeWiki(page, 'ok');
    if (!haveSpr || o.noSpr) await page.route(/\/js\/cook-sprites\.js$/, function (route) { return route.fulfill({ status: 200, contentType: 'application/javascript', body: o.noSpr ? '/* no pictures */' : FAKE }); });
    await page.goto(INDEX + '?intro=0' + (o.q || ''));
    await page.waitForFunction(function () { return window.APP && APP.scene && document.documentElement.classList.contains('booted'); }, null, { timeout: 30000 });
    return { ctx: ctx, page: page };
  }
  async function toPlay(pg) { await pg.evaluate(function () { return APP.goRoom('play'); }); var r = await pg.waitForFunction(function () { return APP.room === 'play' && !document.getElementById('btn-table').hidden; }, null, { timeout: 20000 }).then(function () { return true; }, function () { return false; }); await pg.waitForTimeout(500); return r; }
  function st(pg) { return pg.evaluate(function () {
    var i = APP.scene.tableInfo ? APP.scene.tableInfo() : null, u = APP.state.user || {}, mc = document.getElementById('meal-close'), p = APP.scene.player ? APP.scene.player() : null;
    return { carry: i && i.carry, me: i && i.me, oct: i && i.oct, dish: i && i.dish ? i.dish.id : null, sprite: i && i.sprite, pieces: i && i.pieces, aura: i && i.aura, meal: APP.meal && APP.meal.stage, busy: APP.mealBusy(), table: u.table ? u.table.id : null,
      meals: (u.meals || []).map(function (m) { return { dish: m.dish, ask: m.ask ? m.ask.action + '/' + m.ask.by : null, ate: m.ate ? { oct: m.ate.oct, fx: m.ate.fx } : null }; }), close: !!mc && !mc.hidden, at: p && p.at,
      rows: [].map.call(document.querySelectorAll('#log .lrow[data-meal] .ltext'), function (x) { return x.textContent; }), call: !document.getElementById('btn-call').hidden };
  }); }
  function until(pg, fn, ms, arg) { return pg.waitForFunction(fn, arg === undefined ? null : arg, { timeout: ms || 15000 }).then(function () { return true; }, function () { return false; }); }
  function idle(pg, ms) { return until(pg, function () { return !APP.mealBusy(); }, ms || 30000); }

  /* 1. 문어 부르기: 들기 → 걷기 → 내려놓기 → 앉기 → 부르기 길 → 먹기 → 방울 */
  var A = await open({}), pa = A.page;
  ok(await toPlay(pa), '놀이방');
  var c0 = await pa.evaluate(function () { return APP.cookCtx(); });
  ok(c0.canCall === true && c0.unlocked.join() === 'jeon2,gyeran,jumeokbap2', 'ctx: 깨어 있는 문어 · 놀이방 → canCall true · 처음 레시피 셋 (' + JSON.stringify(c0) + ')');
  await pa.evaluate(function (d) { APP.cookMsgTest(d); }, dish('ck_sv1', 'gyeran'));
  var a0 = await st(pa);
  ok(a0.table === 'ck_sv1' && a0.dish === 'ck_sv1', '새 요리 (계란말이) 가 기록 · 식탁에');
  ok(a0.sprite === true, '식탁 위 요리는 작은 그림 (COOK_SPR table.gyeran)' + (haveSpr ? '' : ' — 대역 그림'));
  var seen = [], pos0 = null;
  ok(await pa.evaluate(function () { return APP.cookServe('call'); }) === true, "cookServe('call') — 부엌의 끝 단추처럼");
  for (var i = 0; i < 300; i++) {
    var q = await pa.evaluate(function () { var t = APP.scene.tableInfo(), p = APP.scene.player ? APP.scene.player() : null; return { c: t.carry, m: APP.meal && APP.meal.stage, b: APP.mealBusy(), at: p && p.at, me: t.me }; });
    if (q.c && seen.indexOf(q.c) < 0) { seen.push(q.c); if (q.c === 'hold') pos0 = q.at; if (q.c === 'walk') await pa.screenshot({ path: path.join(SHOTS, 'eat-serve-walk.png') }); }
    if (q.c === 'hold' && !seen.blocked) { seen.blocked = await pa.evaluate(function () { var r = APP.openMachine(); document.getElementById('btn-cook').click(); return { machine: r, cook: document.getElementById('cook-overlay').open, tap: APP.mealTableTap(), call: APP.mealCall(), hid: document.getElementById('btn-seat').hidden && document.getElementById('btn-call').hidden, stage: APP.meal && APP.meal.stage }; }); }
    if (!q.c && q.m !== 'serving') break;
    await pa.waitForTimeout(30);
  }
  ok(seen.join() === 'hold,walk,put,sit' || seen.join() === 'hold,walk,sit', '들기 → 걷기 → 내려놓기 → 앉기 (' + seen.join() + ')');
  ok(pos0 && Math.abs(pos0[0] - 1.3) < 0.05 && Math.abs(pos0[2] + 1.8) < 0.05, '처음엔 조리대 앞에 선다 (' + JSON.stringify(pos0) + ')');
  var bl = seen.blocked || {};
  ok(bl.stage === 'serving' && bl.machine === false && bl.cook === false && bl.tap === false && bl.call === false && bl.hid, '들고 가는 동안 오락기 · 조리대 · 식탁 · 부르기는 아무것도 안 한다 (' + JSON.stringify(bl) + ')');
  ok(await until(pa, function () { var m = APP.meal; return !!m && m.stage !== 'serving'; }, 8000), '앉으면 부르기 길로 이어진다');
  var a1 = await st(pa);
  ok(a1.me === 'seated' && a1.meals.length === 1 && a1.meals[0].ask === 'eat/demo-rules' && a1.meals[0].ate === null, '앉았다 · 대답이 저장됐다 (처음 = 먹기 · 데모 규칙)');
  ok(await until(pa, function () { return APP.meal && APP.meal.stage === 'eating' && !document.getElementById('meal-close').hidden; }, 20000), '먹는 동안 큰 요리 그림이 보인다');
  var cl = await pa.evaluate(function () { var el = document.getElementById('meal-close'), cv = el.querySelector('canvas'), r = cv.getBoundingClientRect(), b = el.getBoundingClientRect(), d = window.devicePixelRatio, sc = document.getElementById('scene').getBoundingClientRect(), i = APP.scene.tableInfo().geom;
    return { w: cv.width, h: cv.height, cssW: r.width, dev: [r.left * d, r.top * d, r.width * d], n: cv.width / 80, text: el.textContent.trim(), hid: el.getAttribute('aria-hidden'), pe: getComputedStyle(el).pointerEvents, bottom: b.bottom - sc.top, left: b.left - sc.left, right: sc.right - b.right, pix: getComputedStyle(cv).imageRendering }; });
  ok(cl.w % 80 === 0 && cl.h === cl.w / 80 * 56 && cl.n === 4 && Math.abs(cl.cssW - 160) < 0.01 && cl.dev.every(function (v) { return Math.abs(v - Math.round(v)) < 0.05; }) && cl.pix === 'pixelated', '큰 그림: 한 칸 = 4 기기 px (360 @2 → 160 CSS px) · 기기 px 위 (' + JSON.stringify(cl) + ')');
  ok(cl.text === '' && cl.hid === 'true' && cl.pe === 'none' && cl.left >= 8 && cl.right >= 8, '큰 그림: 글자 0 · 누름을 받지 않는다 · 장면 안');
  var spots = await pa.evaluate(function () { var b = document.getElementById('meal-close').getBoundingClientRect(), t = document.getElementById('btn-table').getBoundingClientRect(); return { panel: b.bottom, table: t.top }; });
  ok(spots.panel <= spots.table, '큰 그림은 식탁 자리 (두 캐릭터) 를 가리지 않는다 (' + JSON.stringify(spots) + ')');
  var ink0 = await pa.evaluate(function () { var cv = document.querySelector('#meal-close canvas'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, n = 0; for (var i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n; });
  await pa.screenshot({ path: path.join(SHOTS, 'eat-serve-close.png') });
  ok(await idle(pa), '식사가 끝난다');
  var a2 = await st(pa);
  ok(a2.meals[0].ate && a2.meals[0].ate.oct === true && a2.meals[0].ate.fx === 'bubble' && a2.table === null, '기록: 같이 먹음 · 효과 bubble · 식탁 비움');
  ok(a2.aura.me === 'bubble' && a2.aura.oct === 'bubble', '효과: 둘 다 방울 (' + JSON.stringify(a2.aura) + ')');
  ok(a2.rows.join('|') === '뚜루도 같이 먹기로 했어. 데모 규칙|계란말이를 같이 먹었어. 오늘 하루 둘 다 방울이 따라다녀.', '로그 행 (' + a2.rows.join('|') + ')');
  ok(!a2.close && a2.pieces === 0 && a2.sprite === true, '끝나면 큰 그림은 사라지고 식탁엔 그 요리의 빈 그릇 그림 (11-22: 회색 둥근 접시로 안 바뀐다)');
  var au = await pa.evaluate(function () { var x = APP.scene.auraInfo('me'); return { fx: x.fx, n: x.n, parts: x.parts, vis: x.visible }; });
  ok(au.fx === 'bubble' && au.vis && au.n > 0 && au.n <= 64, '방울 알갱이가 그려진다 (' + JSON.stringify(au) + ')');
  ok(ink0 > 0, '큰 그림에 그림이 있다 (' + ink0 + ' px)');
  /* 앉은 채 둘째 요리 (딸기 케이크) 를 식탁에 두기: 걷지 않고 식탁에 · 혼자 먹으면 색종이 */
  await pa.evaluate(function (d) { APP.cookMsgTest(d); }, dish('ck_sv2', 'cake'));
  await pa.evaluate(function () { return APP.cookServe('table'); });
  ok(await idle(pa, 5000), "[앉은 채 · 'table'] 바로 끝난다");
  var a3 = await st(pa);
  ok(a3.me === 'seated' && a3.dish === 'ck_sv2' && a3.table === 'ck_sv2' && a3.meals.length === 1, '[앉은 채] 걷지 않는다 · 요리는 식탁에 · 먹지 않았다');
  await A.ctx.close();

  /* 2. 식탁에 두기: 내려놓고 서 있다 · 부르지 않는다 */
  var B = await open({ w: 412, h: 915 }), pb = B.page;
  await toPlay(pb);
  await pb.evaluate(function (d) { APP.cookMsgTest(d); }, dish('ck_tb1', 'cake'));
  await pb.evaluate(function () { return APP.cookServe('table'); });
  ok(await until(pb, function () { return APP.scene.tableInfo().carry === 'walk'; }, 5000), "['table'] 든 채 걷는다");
  ok(await idle(pb, 15000), "['table'] 끝난다");
  await pb.waitForTimeout(600);
  var b1 = await st(pb);
  ok(b1.me === 'none' && b1.oct === 'none' && b1.dish === 'ck_tb1' && b1.table === 'ck_tb1' && b1.meals.length === 0 && !b1.carry && !b1.meal, "['table'] 요리는 식탁에 · 서 있다 · 문어를 부르지 않았다 (" + JSON.stringify({ me: b1.me, oct: b1.oct, meals: b1.meals.length }) + ')');
  ok(b1.at && Math.abs(b1.at[0] - 0.21) < 0.1 && Math.abs(b1.at[2] + 0.30) < 0.1, "['table'] 식탁 옆 통로에 선다 (" + JSON.stringify(b1.at) + ')');
  var free = await pb.evaluate(function () { return APP.scene.playerInputAllowed ? APP.scene.playerInputAllowed() : null; });
  ok(free !== false, "['table'] 바로 움직일 수 있다");
  /* 3. 걷는 중 스틱 → 그 자리에서 끝: 요리는 식탁에 · 부르지 않는다 */
  await pb.evaluate(function (d) { APP.cookMsgTest(d); }, dish('ck_tb2', 'jumeokbap2'));
  await pb.evaluate(function () { return APP.cookServe('call'); });
  ok(await until(pb, function () { return APP.scene.tableInfo().carry === 'walk'; }, 5000), '[끊김] 걷는 중');
  await pb.waitForTimeout(250);
  await pb.evaluate(function () { APP.scene.setPlayerInput({ x: 1, y: 0 }); });
  ok(await idle(pb, 3000), '[끊김] 스틱을 밀면 바로 끝난다');
  await pb.evaluate(function () { APP.scene.setPlayerInput(null); });
  await pb.waitForTimeout(500);
  var b2 = await st(pb);
  ok(b2.dish === 'ck_tb2' && b2.table === 'ck_tb2' && !b2.carry && b2.me === 'none' && b2.oct === 'none' && b2.meals.length === 0, '[끊김] 요리는 식탁에 · 캐릭터는 선 자리 · 부르지 않았다 (' + JSON.stringify({ dish: b2.dish, me: b2.me, oct: b2.oct, at: b2.at }) + ')');
  ok(b2.at && Math.hypot(b2.at[0] - 0.21, b2.at[2] + 0.30) > 0.3, '[끊김] 식탁까지 가지 않았다 (' + JSON.stringify(b2.at) + ')');
  /* 4. 숨은 탭 → 끝 상태 */
  await pb.evaluate(function (d) { APP.cookMsgTest(d); }, dish('ck_tb3', 'kkochi2'));
  await pb.evaluate(function () { return APP.cookServe('call'); });
  await until(pb, function () { return !!APP.scene.tableInfo().carry; }, 3000);
  await pb.evaluate(function () { Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return true; } }); document.dispatchEvent(new Event('visibilitychange')); });
  await pb.waitForTimeout(300);
  var b3 = await st(pb);
  await pb.evaluate(function () { delete document.hidden; Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return false; } }); document.dispatchEvent(new Event('visibilitychange')); });
  ok(!b3.busy && !b3.carry && b3.dish === 'ck_tb3' && b3.table === 'ck_tb3' && b3.meals.length === 0, '[숨은 탭] 바로 끝 상태 (요리는 식탁에 · 부르지 않았다)');
  /* 새로고침: 기다리는 요리 그대로 */
  await pb.reload(); await pb.waitForFunction(function () { return window.APP && APP.scene && document.documentElement.classList.contains('booted'); }, null, { timeout: 30000 });
  await toPlay(pb);
  var b4 = await st(pb);
  ok(b4.table === 'ck_tb3' && b4.dish === 'ck_tb3' && !b4.busy, '[새로고침] 기다리는 요리가 식탁에');
  /* 방을 옮기면 끝 */
  await pb.evaluate(function () { return APP.cookServe('table'); });
  await until(pb, function () { return APP.scene.tableInfo().carry === 'hold'; }, 3000);
  await pb.evaluate(function () { window.__svRoom = Promise.resolve(APP.goRoom('attic')).then(function (r) { window.__svRoomDone = r; }); });
  ok(await idle(pb, 8000), '[방 옮김] 들고 가기가 끝난다');
  var b5 = await st(pb);
  ok(!b5.carry && b5.table === 'ck_tb3', '[방 옮김] 요리는 기록에 그대로');
  /* 독립 점검 (11-21): 드는 박자 (hold) 에 문을 누르면 문까지 걷는 걸음을 들고 가기가 덮어써서 방이 안 바뀌고 방 단추가 영영 숨었다 → 그 걸음을 그대로 두고 끝 상태로 */
  ok(await until(pb, function () { return !!window.__svRoomDone && window.__svRoomDone.ok === true && APP.scene.view() === 'attic' && !APP.goResting; }, 20000), '[방 옮김 · 드는 박자] 방이 정말 바뀐다 (문 작업이 풀린다)');
  ok(await toPlay(pb), '[방 옮김] 놀이방으로 돌아올 수 있다');
  var b6 = await pb.evaluate(function () { var i = APP.scene.tableInfo(); return { cook: !document.getElementById('btn-cook').hidden, dish: i.dish && i.dish.id, input: APP.scene.playerInputAllowed(), busy: APP.mealBusy() }; });
  ok(b6.cook && b6.dish === 'ck_tb3' && b6.input && !b6.busy, '[방 옮김] 돌아오면 조리대 단추 · 식탁의 요리 · 움직임 그대로 (' + JSON.stringify(b6) + ')');
  await B.ctx.close();

  /* 5. 그림 파일이 없을 때 (COOK_SPR 없음): 덮개 접시로 들고 가고, 큰 그림은 없다 */
  var N = await open({ noSpr: true }), pn = N.page;
  await toPlay(pn);
  await pn.evaluate(function (d) { APP.cookMsgTest(d); }, dish('ck_ns1', 'gyeran'));
  await pn.evaluate(function () { return APP.cookServe('call'); });
  ok(await until(pn, function () { return APP.scene.tableInfo().carry === 'walk' && APP.scene.tableInfo().sprite === false; }, 5000), '[그림 없음] 예전 덮개 접시를 들고 걷는다');
  ok(await until(pn, function () { return APP.meal && APP.meal.stage === 'eating'; }, 25000), '[그림 없음] 먹기까지 이어진다');
  ok(await pn.evaluate(function () { return document.getElementById('meal-close').hidden; }), '[그림 없음] 큰 그림 칸은 안 보인다');
  ok(await idle(pn), '[그림 없음] 식사가 끝난다');
  /* 옛 요리 (jeon) 는 그대로: 그림 아닌 예전 모양 · 들고 갈 수 있다 */
  await pn.evaluate(function () { return APP.scene.playerStandTable(); }); await pn.waitForTimeout(900);
  await N.ctx.close();
  var L = await open({ user: { table: { v: 1, id: 'ck_old1', recipe: 'kkochi', seed: 5, look: { band: 1, plate: 0 }, day: D1, at: 1 }, meals: [] } }), pl = L.page;
  await toPlay(pl);
  var l0 = await st(pl);
  ok(l0.dish === 'ck_old1' && l0.sprite === false, '[옛 요리] 기다리던 과일 꼬치 (kkochi) 가 예전 모양으로 식탁에');
  await pl.evaluate(function () { return APP.cookServe('table'); });
  ok(await idle(pl, 15000), '[옛 요리] 들고 가기도 된다');
  ok((await st(pl)).dish === 'ck_old1', '[옛 요리] 식탁에');
  await L.ctx.close();

  /* 6. 모션 줄이기: 걸음 없이 — 'call' 은 앉아서 부른다 */
  var R = await open({ reduced: true, w: 320, h: 568 }), pr = R.page;
  await toPlay(pr);
  await pr.evaluate(function (d) { APP.cookMsgTest(d); }, dish('ck_rd1', 'jeon2'));
  var walked = false;
  await pr.evaluate(function () { window.__sawCarry = false; var iv = setInterval(function () { if (APP.scene.tableInfo().carry) window.__sawCarry = true; }, 16); setTimeout(function () { clearInterval(iv); }, 4000); return APP.cookServe('call'); });
  ok(await until(pr, function () { return APP.scene.tableInfo().me === 'seated'; }, 3000), '[모션 줄이기] 바로 앉아 있다');
  ok(await idle(pr), '[모션 줄이기] 부르기 · 식사가 끝난다');
  var r1 = await st(pr); walked = await pr.evaluate(function () { return window.__sawCarry; });
  ok(!walked && r1.meals.length === 1 && r1.meals[0].ate && r1.meals[0].ate.fx === 'sparkle' && r1.aura.me === 'sparkle', '[모션 줄이기] 걷는 연출 없음 · 해초전 (jeon2) 기록 · 반짝이');
  ok(r1.rows[r1.rows.length - 1].indexOf('해초전을') === 0, '[모션 줄이기] 식사 행 (' + r1.rows[r1.rows.length - 1] + ')');
  await R.ctx.close();

  /* 7. 2D: 식탁이 없다 — canCall false · serve 는 기록만 */
  var G = await open({ q: '&scene=2d' }), pg = G.page;
  await pg.evaluate(function () { return APP.goRoom('play'); }); await pg.waitForTimeout(800);
  var g = await pg.evaluate(function (d) { APP.cookMsgTest(d); var c = APP.cookCtx(), r = APP.cookServe('call'); return { mode: APP.sceneMode, can: c.canCall, unl: c.unlocked.length, r: r, table: APP.state.user.table && APP.state.user.table.id, busy: APP.mealBusy(), meals: APP.state.user.meals.length }; }, dish('ck_2d', 'cake'));
  ok(g.mode === '2d' && g.can === false && g.unl === 3 && g.table === 'ck_2d' && !g.busy && g.meals === 0, '[2D] canCall false · 요리는 기록에 기다린다 · 연출 없음 (' + JSON.stringify(g) + ')');
  await G.ctx.close();

  /* 8. 레시피: 처음 셋 · 카페 세 번째에 선물 (한 번) · 저장 · 옛 수첩이 있으면 과일 꼬치 */
  var P = await open({}), pp = P.page;
  var rc = await pp.evaluate(function () {
    var out = { u0: APP.recipesUnlocked().join(), eats: [] };
    for (var i = 0; i < 4; i++) out.eats.push(APP.recipeEat('cake'));
    out.other = APP.recipeEat('coffee'); out.u1 = APP.recipesUnlocked().join();
    out.saved = (JSON.parse(localStorage.getItem('ppolppol_v2')).user || {}).recipes;
    return out;
  });
  ok(rc.u0 === 'jeon2,gyeran,jumeokbap2' && rc.eats.map(function (e) { return e.n + ':' + e.gift; }).join() === '1:false,2:false,3:true,4:false' && rc.other.n === 0 && rc.u1 === 'jeon2,gyeran,jumeokbap2,cake', '레시피: 셋 → 케이크 세 번째에 선물 한 번 → 넷 (' + JSON.stringify(rc.eats) + ' · ' + rc.u1 + ')');
  ok(rc.saved && rc.saved.cake && rc.saved.cake.n === 4 && rc.saved.cake.got === D1, '레시피가 저장됐다 (' + JSON.stringify(rc.saved) + ')');
  await pp.reload(); await pp.waitForFunction(function () { return window.APP && APP.scene && document.documentElement.classList.contains('booted'); }, null, { timeout: 30000 });
  ok(await pp.evaluate(function () { return APP.recipesUnlocked().join(); }) === 'jeon2,gyeran,jumeokbap2,cake', '새로고침 뒤에도 열려 있다');
  var ex = await pp.evaluate(function () { APP.state.user.recipes.future = { n: 2, got: null, lv: 5 }; APP.save(); return !!JSON.parse(localStorage.getItem('ppolppol_v2')).user.recipes.future; });
  await pp.reload(); await pp.waitForFunction(function () { return window.APP && APP.scene && document.documentElement.classList.contains('booted'); }, null, { timeout: 30000 });
  var keep = await pp.evaluate(function () { APP.recipeEat('kkochi2'); return (JSON.parse(localStorage.getItem('ppolppol_v2')).user || {}).recipes; });
  ok(ex && keep.future && keep.future.lv === 5 && keep.cake.n === 4 && keep.kkochi2.n === 1, '모르는 레시피 칸 (나중 판) 은 그대로 남는다 (' + JSON.stringify(keep) + ')');
  await P.ctx.close();
  /* 9. 계약 C12: 다른 갈래가 쓰는 장면 함수 — 내 캐릭터가 든 그림 · 한 자리의 그림 (모르는 그림이면 false · null 이면 치움) */
  var C12 = await open({}), pc = C12.page;
  var c12 = await pc.evaluate(function () {
    var s = APP.scene, out = { fn: typeof s.playerCarry === 'function' && typeof s.spriteProp === 'function' };
    out.carry = s.playerCarry('table.cake', 0); out.bad = s.playerCarry('no.such', 0); out.afterBad = s.debugSprites().carry;
    out.carry2 = s.playerCarry('table.gyeran', 0);
    out.prop = s.spriteProp('t', { x: 0.5, y: 0, z: 0.5 }, 'dish.cake', 0); out.propBad = s.spriteProp('u', { x: 0, z: 0 }, 'no.such', 0);
    return out;
  });
  await pc.waitForTimeout(400);
  var c12b = await pc.evaluate(function () { var s = APP.scene, a = s.debugSprites(); s.playerCarry(null); s.spriteProp('t', null); return { a: a, b: s.debugSprites() }; });
  ok(c12.fn && c12.carry === true && c12.bad === false && c12.afterBad === null && c12.carry2 === true && c12.prop === true && c12.propBad === false, '[C12] playerCarry · spriteProp: 있는 그림 true · 모르는 그림 false (' + JSON.stringify(c12) + ')');
  ok(c12b.a.carry && c12b.a.carry.id === 'table.gyeran' && c12b.a.carry.visible && c12b.a.carry.n > 0 && c12b.a.props.t && c12b.a.props.t.visible && !c12b.a.props.u, '[C12] 든 그림 · 놓인 그림이 그려진다 (' + JSON.stringify(c12b.a) + ')');
  ok(c12b.b.carry === null && Object.keys(c12b.b.props).length === 0, '[C12] null 로 치운다');
  await C12.ctx.close();
  var O = await open({ book: { v: 1, day: D1, dayN: 1, seen: ['tap'], pot: null, book: [{ id: 'ck_o1', recipe: 'jeon', seed: 1, swaps: [], look: {}, day: '2026-11-18', madeAt: 1 }] } }), po = O.page;
  var ob = await po.evaluate(function () { var cook0 = localStorage.getItem('ppolppol_cook_v0'), u = APP.recipesUnlocked().join(), e = [APP.recipeEat('kkochi2'), APP.recipeEat('kkochi2'), APP.recipeEat('kkochi2')]; return { u: u, gifts: e.filter(function (x) { return x.gift; }).length, saved: (JSON.parse(localStorage.getItem('ppolppol_v2')).user || {}).recipes, same: cook0 === localStorage.getItem('ppolppol_cook_v0') }; });
  ok(ob.u === 'jeon2,gyeran,jumeokbap2,kkochi2' && ob.gifts === 0 && ob.saved.kkochi2.old === true && ob.same, '옛 수첩이 있던 사람: 과일 꼬치가 열려 있다 · 다시 선물하지 않는다 · 부엌 저장은 읽기만 (' + JSON.stringify(ob) + ')');
  await po.evaluate(function () { localStorage.removeItem('ppolppol_cook_v0'); });
  ok(await po.evaluate(function () { return APP.recipesUnlocked().join(); }) === 'jeon2,gyeran,jumeokbap2,kkochi2', '수첩이 없어져도 과일 꼬치는 남는다 (recipes.kkochi2.old)');
  await O.ctx.close();
  ok(bag.length === 0, '[EAT 7차] 페이지 에러/콘솔 에러 0' + (bag.length ? ': ' + bag.join(' | ') : ''));
}


/* [7-P] */
/* P7 (11-21 내 캐릭터): 새 사람의 기본 모습 · 옛 기록의 모습 그대로 · 옷장 목록 (태그 · 값 · 가진 것) · 가게 물건은 가져야 입는다 · 옷장의 잠긴 칸 · 뛰는 속도 */
async function scenarioPlayer7(browser) {
  console.log('\n== P7. 내 캐릭터: 기본 모습 · 옷장 목록 · 잠긴 칸 · 뛰기');
  var O = 'http://ppolppol.example';
  var s = await newPage(browser, 'ok');
  var page = s.page;
  await routeRepo(page, O);
  await page.goto(O + '/index.html?dev=0');
  await page.waitForSelector('#name-dialog[open]', { timeout: 20000 });
  await page.fill('#name-in', '뚜루'); await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#name-dialog[open]', { state: 'hidden' });
  var OLD = ['bob', 'short', 'long', 'twin', 'pony', 'wave', 'dress', 'knit', 'hoodie', 'overall', 'raincoat', 'hanbok', 'uniform', 'varsity', 'flannel', 'flat', 'boot', 'sneaker', 'loafer', 'none', 'ribbon', 'beret', 'glasses', 'catears', 'strawhat'];
  var TAGS = ['cute', 'cool', 'cosy', 'sporty', 'neat', 'sea', 'flower', 'star', 'warm', 'fresh', 'c-red', 'c-orange', 'c-yellow', 'c-green', 'c-blue', 'c-purple', 'c-pink', 'c-brown', 'c-white', 'c-black'];
  var a = await page.evaluate(function (q) {
    var p = APP.state.settings.player, w = APP.wardrobe(), all = [], bad = [];
    w.cats.forEach(function (c) { c.items.forEach(function (i) { all.push(c.key + ':' + i.id);
      if (!Array.isArray(i.tags) || i.tags.some(function (t) { return q.TAGS.indexOf(t) < 0; }) || i.tags.filter(function (t) { return t.indexOf('c-') === 0; }).length > 1 || typeof i.name !== 'string' || !i.name) bad.push(c.key + ':' + i.id);
      if (q.OLD.indexOf(i.id) >= 0 && (i.shop !== null || !i.owned)) bad.push('old ' + c.key + ':' + i.id);
      if (i.shop && !(i.shop.price >= 4 && i.shop.price <= 36)) bad.push('price ' + i.id);   /* 11-24 가게 갈래 S: 첫날 조개로도 하나는 사게 야구모자 4 · 목도리 5 */
      if (i.award ? i.owned || i.shop : !!i.shop === i.owned) bad.push('owned ' + i.id); }); });   /* 11-24: 주간 상은 값 없이도 받아야 가진다 (새 사람은 아직 없다) */
    var shop = []; w.cats.forEach(function (c) { c.items.forEach(function (i) { if (i.shop) shop.push(c.key + ':' + i.id); }); });
    var P = APP.playerParts();
    return { look: [p.hair, p.outfit, p.shoes, p.acc, p.body, p.brow].join(), scene: APP.sceneMode === '3d' ? APP.scene.player().look.outfit : 'octee', keys: w.cats.map(function (c) { return c.key + c.items.length; }).join(), bad: bad, shop: shop,
      wearing: APP.wearing().map(function (x) { return x.cat + ':' + x.id; }).join(), wtags: APP.wearing().every(function (x) { return Array.isArray(x.tags); }),
      n: [P.body.length, P.brow.length, P.eyes.length, P.hair.length, P.outfit.length, P.shoes.length, P.acc.length].join(),
      refuse: APP.setPlayerPart('outfit', 'suit'), still: APP.state.settings.player.outfit, user: !!(APP.state.user && APP.state.user.owned && Object.keys(APP.state.user.owned).length),
      sp: APP.sceneMode === '3d' && APP.scene.playerSpeeds ? APP.scene.playerSpeeds() : null, mode: APP.sceneMode, thumb: (function () { var c = APP.itemThumb('acc', 'cap', 64); return c ? c.width + 'x' + c.height : null; })() };
  }, { OLD: OLD, TAGS: TAGS });
  ok(a.look === 'tousle,octee,sneaker,none,a,soft' && a.scene === 'octee', 'P7 새로 시작한 사람의 기본 모습: 부스스 · 문어 티 · 운동화 · 장식 없음 · 몸 a · 둥근 눈썹 (' + a.look + ')');
  ok(a.keys === 'hair13,outfit17,shoes6,acc14' && a.n === '2,4,10,13,17,6,14' && !a.bad.length, 'P7 옷장 목록: 머리 13 · 옷 17 · 신발 6 · 장식 14 (11-24 주간 상 둘) (몸 2 · 눈썹 4 · 눈 10) · 물건마다 이름 · 정해진 낱말만 · 색 갈래는 하나 · 예전 것은 전부 그냥 가진 것 ' + JSON.stringify([a.keys, a.n, a.bad]));
  ok(a.shop.join() === 'outfit:sailor,outfit:fisher,outfit:windbreak,outfit:cardigan,outfit:suit,shoes:hightop,acc:cap,acc:headphones,acc:scarf,acc:bag', 'P7 가게 물건 열 가지 (조개 4~36) ' + a.shop.join());
  ok(a.wearing === 'hair:tousle,outfit:octee,shoes:sneaker,acc:none' && a.wtags, 'P7 wearing(): 지금 입은 머리 · 옷 · 신발 · 장식과 낱말 (' + a.wearing + ')');
  ok(a.refuse === false && a.still === 'octee' && !a.user, 'P7 아직 없는 가게 옷은 입을 수 없다 (setPlayerPart false · 옷 그대로 · 가진 것 기록 없음)');
  if (a.mode === '3d') ok(a.sp && a.sp.walk === 3.3 && Math.abs(a.sp.run - 5.6) < 0.01 && a.thumb === '64x64', 'P7 scene.playerSpeeds() 걷기 3.3 · 뛰기 5.6 · itemThumb 64 px 그림 ' + JSON.stringify([a.sp, a.thumb]));
  /* 옷장의 잠긴 칸: 옷 갈래에 다섯 · 누르면 한 줄 · 입은 옷은 그대로. 가지면 (ownItem) 풀리고 입을 수 있다 · 새로 열어도 남는다 */
  await page.click('#btn-settings'); await page.waitForSelector('#settings-sheet[open]');
  await page.click('#set-look-open'); await page.waitForSelector('#look-sheet[open]');
  await page.click('#look-tab-outfit'); await page.waitForTimeout(300);
  var lk = await page.evaluate(function () {
    var L = [].slice.call(document.querySelectorAll('#look-items .look-tile.locked')), t = L[0], r = t.getBoundingClientRect(), amt = t.querySelector('.shell-amt');
    var cs = getComputedStyle(t, '::before');
    return { n: L.length, ids: L.map(function (b) { return b.dataset.id; }).join(), price: amt ? amt.textContent.replace(/\D+/g, '') : '', pics: L.filter(function (b) { return b.querySelector('canvas, img'); }).length, name: (t.querySelector('.look-name') || {}).textContent || '', mark: parseFloat(cs.width) > 0, h: Math.round(r.height), title: !!t.getAttribute('title'), emoji: /\p{Extended_Pictographic}/u.test(t.innerText) };
  });
  await page.evaluate(function () { document.querySelector('#look-items .look-tile.locked[data-id="suit"]').click(); });
  await page.waitForTimeout(200);
  var lk2 = await page.evaluate(function () { return { toast: document.getElementById('toast').textContent, outfit: APP.state.settings.player.outfit, own: APP.ownItem('outfit', 'suit'), left: document.querySelectorAll('#look-items .look-tile.locked').length, wear: APP.setPlayerPart('outfit', 'suit'), now: APP.state.settings.player.outfit, key: APP.state.user.owned['outfit:suit'], unknown: APP.ownItem('outfit', 'nope') }; });
  ok(lk.n === 5 && lk.ids === 'sailor,fisher,windbreak,cardigan,suit' && lk.price === '' && lk.pics === 0 && lk.name === '세일러' && lk.mark && lk.h >= 44 && !lk.title && !lk.emoji, 'P7 옷장 옷 갈래: 잠긴 칸 다섯 — 11-24 (주인: "미리 보여주지 말고 이름만") 그림 · 값 없이 이름과 자물쇠 표시 · 44px 이상 · 이모지 없음 ' + JSON.stringify(lk));
  ok(lk2.toast === '마을 옷가게에서 팔아.' && lk2.outfit === 'octee', 'P7 잠긴 칸을 누르면 한 줄 («' + lk2.toast + '») · 옷은 그대로');
  ok(lk2.own === true && lk2.left === 4 && lk2.wear === true && lk2.now === 'suit' && /^\d{4}-\d\d-\d\d$/.test(lk2.key || '') && lk2.unknown === false, 'P7 ownItem 뒤: 잠긴 칸 넷 · 입을 수 있다 · S.user.owned 에 산 날 · 모르는 물건은 false ' + JSON.stringify(lk2));
  /* 11-24 주간 상 (종이 왕관 · 황제 망토): 받기 전엔 장식 갈래의 잠긴 칸 (한 줄은 달리기 상) · 받으면 옷장을 열 때 내 옷장에 들어와 입을 수 있다 (문어의 답과 따로) */
  var aw = await page.evaluate(async function () {
    document.getElementById('look-tab-acc').click(); await new Promise(function (r) { setTimeout(r, 200); });
    var q = function () { return [].map.call(document.querySelectorAll('#look-items .look-tile.locked'), function (b) { return b.dataset.id; }).join(); }, before = q();
    document.querySelector('#look-items .look-tile[data-id="emperor_cape"]').click(); await new Promise(function (r) { setTimeout(r, 100); });
    var t0 = document.getElementById('toast').textContent, acc0 = APP.state.settings.player.acc;
    localStorage.setItem('ppolppol_runner', JSON.stringify({ net: { awards: { paper_crown: [], emperor_cape: ['2026-W47'] } } }));
    document.getElementById('look-sheet').close(); APP.openLook(); document.getElementById('look-tab-acc').click(); await new Promise(function (r) { setTimeout(r, 200); });
    var after = q(), key = (APP.state.user.owned || {})['acc:emperor_cape'];
    document.querySelector('#look-items .look-tile[data-id="emperor_cape"]').click(); await new Promise(function (r) { setTimeout(r, 100); });
    var acc1 = APP.state.settings.player.acc; localStorage.removeItem('ppolppol_runner'); APP.setPlayerPart('acc', acc0); document.getElementById('look-tab-outfit').click();
    return { before: before, toast: t0, acc0: acc0, after: after, key: key, acc1: acc1 };
  });
  ok(/paper_crown/.test(aw.before) && /emperor_cape/.test(aw.before) && aw.toast === '다락방 달리기 주간 상으로 받아.' && aw.acc0 !== 'emperor_cape' && /paper_crown/.test(aw.after) && !/emperor_cape/.test(aw.after) && /^\d{4}-\d\d-\d\d$/.test(aw.key || '') && aw.acc1 === 'emperor_cape', 'P7 주간 상: 받기 전엔 잠긴 칸 («' + aw.toast + '») · 받으면 내 옷장에 (받은 날) 들어와 입을 수 있다 ' + JSON.stringify(aw));
  await page.reload();
  await page.waitForFunction(function () { return window.APP && APP.state && APP.scene; }, null, { timeout: 20000 });
  var re = await page.evaluate(function () { var k = 'ppolppol_v2', o = JSON.parse(localStorage.getItem(k)); return { outfit: APP.state.settings.player.outfit, owned: APP.isOwned('outfit', 'suit'), saved: o.user && o.user.owned && !!o.user.owned['outfit:suit'] }; });
  ok(re.outfit === 'suit' && re.owned && re.saved, 'P7 새로 열어도 산 옷 · 입은 옷 그대로 ' + JSON.stringify(re));
  /* 옛 기록 (눈썹 · 몸 칸이 없던 때의 모습 · 모르는 값이 든 owned): 모습은 그대로, 빈 칸만 예전 기본 (눈썹 없음 · 몸 a), 모르는 열쇠는 지우지 않는다 */
  await page.addInitScript({ content: "(function () { var v = sessionStorage.getItem('__inj'); if (v) { sessionStorage.removeItem('__inj'); localStorage.setItem('ppolppol_v2', v); } })();" });   /* 앱이 뜨기 전에 넣는다 (쪽에서 그냥 쓰면 떠날 때의 저장이 덮는다) */
  await page.evaluate(function () { var k = 'ppolppol_v2', o = JSON.parse(localStorage.getItem(k)); o.settings.player = { hair: 'twin', bangs: 'full', hairColor: 'pink', skin: 'honey', eyes: 'smile', eyeColor: 'sea', nose: 'dot', mouth: 'open', cheek: 'freckle', outfit: 'hanbok', shoes: 'boot', acc: 'beret' }; o.user.owned['outfit:later-thing'] = '2027-01-01'; sessionStorage.setItem('__inj', JSON.stringify(o)); });
  await page.reload();
  await page.waitForFunction(function () { return window.APP && APP.state && APP.scene; }, null, { timeout: 20000 });
  var od = await page.evaluate(function () { var p = APP.state.settings.player; APP.setPlayerPart('shoes', 'flat'); var o = JSON.parse(localStorage.getItem('ppolppol_v2')); return { look: [p.hair, p.bangs, p.hairColor, p.skin, p.eyes, p.eyeColor, p.nose, p.mouth, p.cheek, p.outfit, p.shoes, p.acc, p.brow, p.body].join(), later: o.user.owned['outfit:later-thing'], suit: !!o.user.owned['outfit:suit'] }; });
  ok(od.look === 'twin,full,pink,honey,smile,sea,dot,open,freckle,hanbok,boot,beret,none,a' && od.later === '2027-01-01' && od.suit, 'P7 옛 기록: 저장된 모습 그대로 + 눈썹 없음 · 몸 a · 모르는 owned 열쇠는 저장 뒤에도 남는다 ' + JSON.stringify(od));
  /* C11 입어 보기 · 마네킹 (11-21): 입어 보면 장면은 바로 바뀌고 저장은 그대로 · 방을 나오면 (ppol:room null) 벗는다 · wear 는 저장하고 입어 보기를 끝낸다 · 마네킹은 받은 자리에 선다 */
  var c11 = await page.evaluate(async function () {
    var sc = APP.scene, threeD = APP.sceneMode === '3d', r = {};
    r.was = APP.state.settings.player.outfit;
    r.on = APP.tryOn('outfit', 'sailor'); r.trying = JSON.stringify(APP.trying()); r.scene = threeD ? sc.player().look.outfit : 'sailor';
    r.saved = JSON.parse(localStorage.getItem('ppolppol_v2')).settings.player.outfit; r.state = APP.state.settings.player.outfit;
    document.dispatchEvent(new CustomEvent('ppol:room', { detail: { key: null } }));
    r.offT = JSON.stringify(APP.trying()); r.offScene = threeD ? sc.player().look.outfit : r.state;
    APP.tryOn('acc', 'headphones'); r.wear = APP.wear('acc', 'sqglasses'); r.afterWear = JSON.stringify(APP.trying()); r.acc = APP.state.settings.player.acc; APP.wear('acc', 'none');
    if (threeD) {
      r.mq = sc.mannequins('clothes', [{ slot: 'mq0', parts: { outfit: 'sailor' }, pos: [-0.6, 0, 1.6, 0] }, { slot: 'mq1', parts: null, sold: true, pos: [0.3, 0, 1.9, 0] }, { slot: 'mq9', parts: { outfit: 'suit' } }]).map(function (q) { return q.ok; }).join();
      r.mqInfo = sc.mannequinInfo('clothes').map(function (q) { return q.slot + ':' + (q.parts ? q.parts.outfit : 'bare') + ':' + q.sold; }).join();
      r.pose = await sc.playerPose('bow'); r.badPose = await sc.playerPose('nope');
      sc.mannequins('clothes', []); r.gone = sc.mannequinInfo('clothes').length;
    }
    return r;
  });
  ok(c11.on && c11.trying === '{"outfit":"sailor"}' && c11.scene === 'sailor' && c11.saved === c11.was && c11.state === c11.was, 'P7 C11 입어 보기: 장면은 세일러 · 저장 · 상태는 입던 옷 그대로 (가게 물건도 입어 볼 수 있다) ' + JSON.stringify(c11));
  ok(c11.offT === '{}' && c11.offScene === c11.was && c11.wear === true && c11.afterWear === '{}' && c11.acc === 'sqglasses', 'P7 C11 방을 나오면 다 벗는다 · wear 는 그 갈래만 저장하고 그 갈래의 입어 보기를 끝낸다');
  if (c11.mq !== undefined) ok(c11.mq === 'true,true,false' && c11.mqInfo === 'mq0:sailor:false,mq1:bare:true' && c11.pose === true && c11.badPose === false && c11.gone === 0, 'P7 C11 마네킹: 자리 있는 둘은 서고 (옷 · 민몸 + 팔림) 자리 없는 것은 false · 몸짓 bow 끝남 · 모르는 몸짓 false · 빈 목록이면 다 치움 ' + JSON.stringify([c11.mq, c11.mqInfo, c11.pose, c11.gone]));
  /* 11-24 (검토): 베레모는 밤갈색 머리면 초록으로 그려진다 → 옷장 목록 · 입은 것의 색 꼬리표도 초록 (콘테스트 색 심사가 읽는다) · 금발이면 빨강 */
  var bt = await page.evaluate(function () {
    if (APP.sceneMode !== '3d') return null;
    function fam(t) { return (t || []).filter(function (q) { return q.indexOf('c-') === 0; }).join(); }
    function ward() { var r = null; APP.wardrobe().cats.forEach(function (c) { if (c.key === 'acc') c.items.forEach(function (i) { if (i.id === 'beret') r = i.tags; }); }); return r; }
    APP.setPlayerPart('acc', 'beret'); APP.setPlayerPart('hairColor', 'brown');
    var a = { ward: fam(ward()), worn: fam((APP.wearing().filter(function (x) { return x.cat === 'acc'; })[0] || {}).tags) };
    APP.setPlayerPart('hairColor', 'blonde');
    var b = { ward: fam(ward()), worn: fam((APP.wearing().filter(function (x) { return x.cat === 'acc'; })[0] || {}).tags) };
    APP.setPlayerPart('acc', 'none');
    return [a, b];
  });
  if (bt) ok(bt[0].ward === 'c-green' && bt[0].worn === 'c-green' && bt[1].ward === 'c-red' && bt[1].worn === 'c-red', 'P7 베레모 색 꼬리표 = 그려진 색: 밤갈색 머리 → 초록 · 금발 → 빨강 (옷장 목록 · 입은 것) ' + JSON.stringify(bt));
  /* 11-28 미용실 머리 색 (주인 결정 '마을에 미용실, 조개로' · "옷가게에서 파는 것들은 미리 보여주지 말고 이름만 보여주고 사고 입어보는 건 옷가게에서"):
     처음 여섯은 그대로 공짜 · 새 여섯은 미용실에서만 (값 8~12) · 가진 것 기록은 옷과 같은 자리 · 옷장 머리 → 색 에서 가진 색은 동그라미, 없는 색은 이름 + 자물쇠만 (색 값이 마디에 없다) */
  var hc = await page.evaluate(async function () {
    var A = APP, r = {}, threeD = A.sceneMode === '3d', NEW = ['scarlet', 'tangerine', 'sky', 'violet', 'pine', 'plum'];
    function saved() { return JSON.parse(localStorage.getItem('ppolppol_v2')); }
    function wait(ms) { return new Promise(function (f) { setTimeout(f, ms); }); }
    function fam(t) { return (t || []).filter(function (q) { return q.indexOf('c-') === 0; }).join(); }
    function grp() { return document.querySelector('#look-items .look-colors[data-part="hairColor"]'); }
    function lockBox() { return document.querySelector('#look-items .look-hc-locks[data-part="hairColor"]'); }
    function cells() { var g = grp(), lb = lockBox(); return { circles: [].map.call(g.querySelectorAll('[data-id]'), function (b) { return (b.classList.contains('preset') && b.classList.contains('pl-color') ? '' : '?') + b.dataset.id; }).join(), locked: lb ? [].map.call(lb.querySelectorAll('.look-tile.locked'), function (b) { return b.dataset.id + '=' + b.querySelector('.look-name').textContent; }).join() : '', after: !!lb && lb.previousElementSibling === g && lb.classList.contains('look-tiles') && !lb.getAttribute('role') }; }
    A.setPlayerPart('hairColor', 'blonde'); A.setPlayerPart('acc', 'none');
    var cat = A.salonCatalogue(), P = A.playerParts();
    r.keys = Object.keys(cat).sort().join(); r.styles = cat.styles.length === P.hair.length && cat.styles.every(function (x) { return x.price === 0 && x.owned === true && typeof x.name === 'string' && !!x.name; });
    r.colors = cat.colors.map(function (x) { return x.id + ':' + x.price + ':' + (x.owned ? 1 : 0); }).join(' '); r.hex = cat.colors.every(function (x) { return /^#[0-9a-f]{6}$/.test(x.hex) && typeof x.name === 'string' && x.name.length >= 2 && x.name.length <= 4; });
    r.names = cat.colors.slice(6).map(function (x) { return x.name; }).join();
    r.refuse = A.setPlayerPart('hairColor', 'sky'); r.still = A.state.settings.player.hairColor;
    r.bad = [A.salonBuy('hairColor', 'nope'), A.salonBuy('outfit', 'suit'), A.salonBuy('hairColor'), A.salonBuy('toString', 'sky')].join();
    /* 입어 보기: 머리 색 · 모양 · 앞머리를 받는다 (없는 색도) · 저장은 그대로 · 방을 나오면 벗는다 */
    r.tryOn = [A.tryOn('hairColor', 'sky'), A.tryOn('hair', 'long'), A.tryOn('bangs', 'center'), A.tryOn('skin', 'fair'), A.tryOn('hairColor', 'nope')].join(); r.trying = JSON.stringify(A.trying());
    var lk = threeD ? A.scene.player().look : { hairColor: 'sky', hair: 'long', bangs: 'center' }, sv = saved().settings.player;
    r.tryScene = [lk.hairColor, lk.hair, lk.bangs].join(); r.trySaved = sv.hairColor === A.state.settings.player.hairColor && sv.hairColor === 'blonde' && !(saved().user.owned || {})['hairColor:sky'];
    document.dispatchEvent(new CustomEvent('ppol:room', { detail: { key: null } })); r.tryOff = JSON.stringify(A.trying()) + (threeD ? A.scene.player().look.hairColor : 'blonde');
    A.tryOn('hairColor', 'plum'); A.tryOn('outfit', 'sailor'); document.dispatchEvent(new CustomEvent('ppol:salon-seat', { detail: { on: true } })); r.seatOn = JSON.stringify(A.trying());
    document.dispatchEvent(new CustomEvent('ppol:salon-seat', { detail: { on: false } })); r.seatOff = JSON.stringify(A.trying()); A.tryOff(); var sl = document.getElementById('shop-list'); r.seatList = !sl || !sl.querySelector('.ls-item');
    /* 옷장 머리 → 색 */
    var d = document.getElementById('look-sheet'); if (d.open) d.close(); A.openLook(); document.getElementById('look-tab-hair').click(); await wait(250);
    var g = grp(), html = (g.outerHTML + lockBox().outerHTML).toLowerCase(), locks = [].slice.call(lockBox().querySelectorAll('.look-tile.locked'));
    r.cells0 = cells();
    r.noHex = cat.colors.slice(6).every(function (x) { return html.indexOf(x.hex.toLowerCase()) < 0; }) && locks.every(function (b) { return !b.dataset.hex && !b.getAttribute('style') && !b.title && !b.querySelector('canvas') && !!b.querySelector('.look-lock .sr-only') && b.getAttribute('aria-pressed') === null; });
    r.size = locks.every(function (b) { var q = b.getBoundingClientRect(); return q.width >= 44 && q.height >= 44; });
    document.getElementById('toast').textContent = ''; lockBox().querySelector('.look-tile.locked[data-id="sky"]').click(); await wait(80);
    r.toast = document.getElementById('toast').textContent; r.lockLook = A.state.settings.player.hairColor;
    /* 사기 (미용실이 값을 받은 뒤 부른다): 가짐에 산 날 · 조개는 안 건드린다 · 옷장에 동그라미로 */
    var sh0 = (A.state.user || {}).shells; r.buy = A.salonBuy('hairColor', 'sky'); r.day = (saved().user.owned || {})['hairColor:sky']; r.shells = (A.state.user || {}).shells === sh0;
    r.again = A.salonBuy('hairColor', 'sky') && (saved().user.owned || {})['hairColor:sky'] === r.day; r.free = A.salonBuy('hairColor', 'pink') && !(saved().user.owned || {})['hairColor:pink'] && A.salonBuy('hair', 'long') && !(saved().user.owned || {})['hair:long'];
    await wait(80); r.cells1 = cells();
    grp().querySelector('.preset.pl-color[data-id="sky"]').click(); await wait(120);
    r.worn = A.state.settings.player.hairColor + ',' + saved().settings.player.hairColor; r.on = [].map.call(grp().querySelectorAll('.on[aria-pressed="true"]'), function (b) { return b.dataset.id; }).join();
    r.cat1 = A.salonCatalogue().colors.filter(function (x) { return x.id === 'sky'; }).map(function (x) { return x.price + ':' + x.owned; }).join();
    r.famSky = fam((A.wearing().filter(function (x) { return x.cat === 'hair'; })[0] || {}).tags);
    r.fams = P.hairColor.map(function (x) { A.state.settings.player.hairColor = x.id; var f = fam((A.wearing().filter(function (q) { return q.cat === 'hair'; })[0] || {}).tags); return f; }).join(); A.state.settings.player.hairColor = 'sky';
    /* 빨강 쪽 머리 (다홍 · 귤빛 · 자두빛): 빨간 베레모 · 리본이 머리에 묻히지 않게 베레모는 초록 · 리본은 흰색 — 꼬리표도 그 색 */
    if (threeD) {
      A.salonBuy('hairColor', 'scarlet'); A.setPlayerPart('hairColor', 'scarlet');
      A.setPlayerPart('acc', 'beret'); r.beret = fam((A.wearing().filter(function (x) { return x.cat === 'acc'; })[0] || {}).tags);
      A.setPlayerPart('acc', 'ribbon'); r.ribbon = fam((A.wearing().filter(function (x) { return x.cat === 'acc'; })[0] || {}).tags);
      A.setPlayerPart('hairColor', 'sky'); r.ribbonSky = fam((A.wearing().filter(function (x) { return x.cat === 'acc'; })[0] || {}).tags); A.setPlayerPart('acc', 'none');
    }
    document.getElementById('look-sheet').close();
    return r;
  });
  ok(hc.keys === 'colors,styles' && hc.styles && hc.hex && hc.colors === 'blonde:0:1 brown:0:1 ink:0:1 silver:0:1 pink:0:1 lime:0:1 scarlet:8:0 tangerine:8:0 sky:10:0 violet:10:0 pine:10:0 plum:12:0' && hc.names === '다홍,귤빛,하늘빛,보랏빛,솔잎색,자두빛',
    'P7 미용실 목록 (APP.salonCatalogue): 머리 모양은 전부 공짜 · 처음 여섯 색은 가진 것 (값 0) · 새 여섯 색은 값 8~12 · 이름 2~4 자 ' + JSON.stringify([hc.colors, hc.names]));
  ok(hc.refuse === false && hc.still === 'blonde' && hc.bad === 'false,false,false,false', 'P7 없는 색은 setPlayerPart 가 안 받는다 · salonBuy 는 모르는 색 · 다른 갈래를 안 받는다 ' + JSON.stringify([hc.refuse, hc.still, hc.bad]));
  ok(hc.tryOn === 'true,true,true,false,false' && hc.trying === '{"hairColor":"sky","hair":"long","bangs":"center"}' && hc.tryScene === 'sky,long,center' && hc.trySaved && hc.tryOff === '{}blonde' && hc.seatOn === '{"hairColor":"plum","outfit":"sailor"}' && hc.seatOff === '{"outfit":"sailor"}',
    'P7 입어 보기: 머리 색 (없는 색도) · 모양 · 앞머리를 받는다 · 장면만 바뀌고 저장 · 가짐은 그대로 · 방을 나오면 벗는다 · 미용 의자에서 일어나면 머리만 벗는다 (옷은 그대로) ' + JSON.stringify([hc.tryOn, hc.trying, hc.tryScene, hc.trySaved, hc.tryOff, hc.seatOn, hc.seatOff]));
  ok(hc.cells0.circles === 'blonde,brown,ink,silver,pink,lime' && hc.cells0.locked === 'scarlet=다홍,tangerine=귤빛,sky=하늘빛,violet=보랏빛,pine=솔잎색,plum=자두빛' && hc.cells0.after && hc.noHex && hc.size,
    'P7 옷장 머리 → 색: 가진 여섯은 색 동그라미 (묶음) · 없는 여섯은 그 아래 타일 격자에 이름 + 자물쇠만 (색 값 · 그림이 마디에 없다 · 44px 이상) ' + JSON.stringify([hc.cells0, hc.noHex, hc.size]));
  ok(hc.toast === '마을 미용실에서 팔아.' && hc.lockLook === 'blonde', 'P7 잠긴 색을 누르면 «' + hc.toast + '» 한 줄 · 모습은 그대로');
  ok(hc.buy === true && /^\d{4}-\d\d-\d\d$/.test(hc.day || '') && hc.shells && hc.again && hc.free && hc.cells1.circles === 'blonde,brown,ink,silver,pink,lime,sky' && hc.cells1.locked === 'scarlet=다홍,tangerine=귤빛,violet=보랏빛,pine=솔잎색,plum=자두빛' && hc.worn === 'sky,sky' && hc.on === 'sky' && hc.cat1 === '10:true',
    'P7 salonBuy: 가짐에 산 날 (조개는 부른 쪽이 낸다 · 다시 불러도 그 날 그대로 · 공짜 색 · 모양은 적지 않는다) → 옷장에 동그라미로 들어와 고를 수 있다 ' + JSON.stringify([hc.buy, hc.day, hc.cells1, hc.worn, hc.on, hc.cat1]));
  ok(hc.famSky === 'c-blue' && hc.fams === 'c-yellow,c-brown,c-black,c-white,c-pink,c-green,c-red,c-orange,c-blue,c-purple,c-green,c-red', 'P7 머리 색의 색 낱말 (콘테스트 색 심사가 읽는다): 열두 색마다 하나 ' + hc.fams);
  if (hc.beret !== undefined) ok(hc.beret === 'c-green' && hc.ribbon === 'c-white' && hc.ribbonSky === 'c-red', 'P7 빨강 쪽 머리 (다홍): 베레모 초록 · 리본 흰색으로 그려지고 꼬리표도 그 색 · 하늘빛 머리의 리본은 빨강 ' + JSON.stringify([hc.beret, hc.ribbon, hc.ribbonSky]));
  await page.reload();
  await page.waitForFunction(function () { return window.APP && APP.state && APP.scene; }, null, { timeout: 20000 });
  var hr = await page.evaluate(function () { var o = JSON.parse(localStorage.getItem('ppolppol_v2')); return { worn: APP.state.settings.player.hairColor, scene: APP.sceneMode === '3d' ? APP.scene.player().look.hairColor : 'sky', owned: APP.isOwned('hairColor', 'sky') && !APP.isOwned('hairColor', 'plum'), later: o.user.owned['outfit:later-thing'] }; });
  ok(hr.worn === 'sky' && hr.scene === 'sky' && hr.owned && hr.later === '2027-01-01', 'P7 새로 열어도 산 머리 색 · 고른 색 그대로 · 모르는 owned 열쇠도 그대로 ' + JSON.stringify(hr));
  ok(s.bag.length === 0, '[P7] 페이지 에러/콘솔 에러 0' + (s.bag.length ? ' → ' + s.bag.join(' | ') : ''));
  await s.ctx.close();
}


/* [7-W] */


/* [7-V] */


/* [7-S] */
/* 11-24 다섯째 바퀴 · 가게: 사는 건 계산대 목록에서만 (2D 시트에서도 같은 목록). 담기는 아무것도 쓰지 않고, '사기' 한 번에 계산, 닫으면 담은 것은 버린다 */
async function scenarioShop7(browser) {
  console.log('\n== S7. 가게 계산대 목록');
  var BORN = 1762600000000, RED = '#e8463c', bag = []; bag.ignored = [];
  var rec = { v: 2, octopus: { name: '뚜루', born: BORN, trips: 0, invites: 3, days: ['2026-11-21'], affinity: {}, visits: {}, state: 'idle', color: RED, colors: [{ at: BORN, date: '2026-11-21', color: RED, how: 'first', by: 'player' }] },
    room: { lantern: 3, souvenirs: [], posterOrder: [] }, trips: [], notes: {}, curiosityNotes: [], salon: { asks: [] }, user: { shells: 10, seeds: 1, days: ['2026-11-21'], giftDay: '2026-11-21', later: { keep: 1 } },
    settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: RED, flipped: false, pixelFont: true, albumSeen: 0 } };
  var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: 'ko-KR', hasTouch: true, isMobile: true });
  await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
  var page = await ctx.newPage(); watchErrors(page, bag);
  await page.addInitScript({ content: "if (!localStorage.getItem('__seed')) { localStorage.setItem('__seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(rec)) + "); } window.__ppolTest = { today: '2026-11-21' };" });
  await page.goto('file://' + ROOT + '/index.html?dev=0&intro=0&scene=2d');
  await page.waitForSelector('#btn-go:not(.away)', { timeout: 20000 }); await page.waitForTimeout(500);
  var opened = await page.evaluate(function () { return APP.openShop('goods'); });
  var r0 = await page.evaluate(function () { var L = document.getElementById('shop-list'); return { list: !!L, rows: L ? L.querySelectorAll('.ls-item').length : 0, purse: L ? L.querySelector('.ls-purse').textContent.replace(/\s+/g, ' ') : '', buyOff: L ? L.querySelector('.ls-buy').disabled : null }; });
  ok(opened && r0.list && r0.rows === 4 && /10/.test(r0.purse) && r0.buyOff, "잡화점: 목록 네 줄 · 위에 조개 10 · 담기 전엔 '사기' 를 못 누름");
  await page.waitForTimeout(700);
  await page.click('#shop-list .ls-item[data-key="seed"] .ls-plus'); await page.click('#shop-list .ls-item[data-key="seed"] .ls-plus');
  var r1 = await page.evaluate(function () { return { cart: APP.shopList.cart.seed, shells: APP.state.user.shells, left: document.querySelector('#shop-list .ls-purse').textContent }; });
  ok(r1.cart === 2 && r1.shells === 10 && /담으면 6 남아/.test(r1.left), '담기: 씨앗 둘 · 담으면 6 남아 · 조개는 아직 그대로');
  await page.click('#shop-list .ls-buy');
  var r2 = await page.evaluate(function () { var u = APP.state.user; return { shells: u.shells, seeds: u.seeds, keep: u.later && u.later.keep, paid: /냈어/.test(document.getElementById('shop-list').textContent) }; });
  ok(r2.shells === 6 && r2.seeds === 3 && r2.keep === 1 && r2.paid, "'사기' 한 번에 계산 · 같은 자리가 영수증 (모르는 값 그대로)");
  await page.waitForTimeout(1700); await page.waitForTimeout(700);
  await page.click('#shop-list .ls-item[data-key="seed"] .ls-plus');
  await page.click('#shop-close'); await page.waitForTimeout(200);
  ok(await page.evaluate(function () { return APP.state.user.shells === 6 && APP.state.user.seeds === 3 && !APP.shopList; }), '닫으면 담은 것은 버린다 (조개 그대로)');
  reportErrors(bag, 'S7'); await ctx.close();
}


/* [7-C] */


/* [7-N] */


/* [7-F] */


/* [7-K] */


/* [12-T] 돌아와서 대화 v0 (12-11): 이 탭에서 끝난 데모 차례 → 큰 단추 위 칩 셋 → 대답 말풍선 (사실) · S.talk 저장 → 차례 2 → [그만] → 다시 묻지 않음 · 새로고침해도 안 물음 */
async function scenarioTalk(browser) {
  console.log('\n== TLK. 돌아와서 대화 v0');
  var BORN = 1762600000000, RED = '#e8463c', bag = []; bag.ignored = [];
  var rec = { v: 2, octopus: { name: '뚜루', born: BORN, trips: 0, invites: 1, days: ['2026-11-21'], affinity: {}, visits: {}, state: 'idle', color: RED, colors: [{ at: BORN, date: '2026-11-21', color: RED, how: 'first', by: 'player' }] },
    room: { lantern: 1, souvenirs: [], posterOrder: [] }, notes: {}, curiosityNotes: [], salon: { asks: [] }, user: { shells: 0, seeds: 1, days: ['2026-11-21'], giftDay: '2026-11-21' }, trips: [],
    badges: { got: [{ id: 'hello', on: '2026-11-21', at: BORN, retro: true }], seen: [{ id: 'hello', on: '2026-11-21', by: null }], claimed: [], at: BORN },
    settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: RED, flipped: false, pixelFont: true, albumSeen: 0 } };
  var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: 'ko-KR', hasTouch: true, isMobile: true });
  await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
  var page = await ctx.newPage(); watchErrors(page, bag);
  await page.addInitScript({ content: "if (!localStorage.getItem('__seed')) { localStorage.setItem('__seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(rec)) + "); } window.__ppolTest = { today: '2026-11-21' };" });
  await page.goto('file://' + ROOT + '/index.html?dev=0&intro=0&scene=2d');
  await page.waitForSelector('#btn-go:not(.away)', { timeout: 20000 });
  await page.waitForTimeout(1500);
  ok(await page.evaluate(function () { return document.getElementById('talk-chips').hidden && !APP.talkNow(); }), '산책 전: 칩 없음');
  await page.evaluate(function () {   /* 이 탭에서 막 끝난 데모 차례 (나감 · 들른 곳 셋 · 기억 = 자물쇠 · 반응 폴짝) */
    APP.state.trips.push({ id: 'trip_tlk1', date: '2026-11-21', seq: 1, seed: 7, kind: 'out', by: 'demo', status: 'done', startedAt: Date.now() - 60000, endedAt: Date.now(), hint: { raw: '' },
      events: [{ type: 'wrap_up', t: 1, reaction: '폴짝' }],
      receipt: { rememberedIdx: 1, reaction: '폴짝', counts: {}, stops: [{ idx: 0, nodeId: 'hat', name: '모자', status: 'builtin' }, { idx: 1, nodeId: 'lock', name: '자물쇠', status: 'read' }, { idx: 2, nodeId: 'key', name: '열쇠', status: 'builtin' }] }, poster: null });
  });
  await page.waitForFunction(function () { var c = document.getElementById('talk-chips'); return c && !c.hidden && c.querySelectorAll('button').length === 3; }, null, { timeout: 30000 });
  var r1 = await page.evaluate(function () {
    var c = document.getElementById('talk-chips'), bs = [].slice.call(c.querySelectorAll('button')), go = document.getElementById('btn-go').getBoundingClientRect();
    return { labels: bs.map(function (b) { return b.textContent; }).join('|'), hs: bs.map(function (b) { return Math.round(b.getBoundingClientRect().height); }), ws: bs.map(function (b) { return Math.round(b.getBoundingClientRect().width); }),
      inView: bs.every(function (b) { var r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }), overGo: bs.some(function (b) { var r = b.getBoundingClientRect(); return r.bottom > go.top + 1 && r.top < go.bottom - 1 && r.right > go.left && r.left < go.right; }),
      pressed: bs.some(function (b) { return b.getAttribute('aria-pressed') === 'true'; }), group: c.getAttribute('role') + ':' + c.getAttribute('aria-label'), sx: document.documentElement.scrollWidth - innerWidth };
  });
  console.log('   ' + JSON.stringify(r1));
  ok(r1.labels === '어디 갔어?|어땠어?|그만' && r1.group === 'group:문어에게 묻기' && !r1.pressed, "차례 1 칩: '어디 갔어? · 어땠어? · 그만' · 미리 골라진 것 없음");
  ok(r1.hs.every(function (x) { return x >= 44; }) && r1.inView && !r1.overGo && r1.sx <= 0, '칩 높이 44px 이상 · 화면 안 · 큰 단추를 덮지 않음 · 가로 넘침 없음 (' + r1.ws + ')');
  await page.click('#talk-chips button[data-talk="where"]');
  await page.waitForFunction(function () { var b = document.getElementById('oct-bubble'); return b && !b.hidden && /자물쇠/.test(b.textContent); }, null, { timeout: 5000 });
  var r2 = await page.evaluate(function () {
    var d = JSON.parse(localStorage.getItem('ppolppol_v2')).talk || [];
    return { bub: document.getElementById('oct-bubble').textContent.trim(), chips: !document.getElementById('talk-chips').hidden, saved: d.map(function (x) { return x.who + '/' + x.by + '/' + x.text; }), tag: !document.getElementById('brain-tag').hidden };
  });
  console.log('   ' + JSON.stringify(r2));
  ok(r2.bub === '모자, 자물쇠에 갔어.' && !r2.chips && r2.tag, "대답: '모자, 자물쇠에 갔어.' (사실) · '데모' 꼬리표 아래 · 대답 동안 칩 걷힘");
  ok(r2.saved.join('|') === 'user/user/어디 갔어?|octopus/demo-rules/모자, 자물쇠에 갔어.', 'S.talk 두 줄 저장 (칩 · 데모 대답)');
  await page.waitForFunction(function () { var n = APP.talkNow(); return n && n.round === 2 && !document.getElementById('talk-chips').hidden; }, null, { timeout: 10000 });
  var lab2 = await page.evaluate(function () { return [].map.call(document.querySelectorAll('#talk-chips button'), function (b) { return b.textContent; }).join('|'); });
  ok(lab2 === '뭐 봤어?|어땠어?|그만', "차례 2: '뭐 봤어? · 어땠어? · 그만' (" + lab2 + ')');
  await page.click('#talk-chips button[data-talk="stop"]');
  await page.waitForTimeout(3200);
  var r3 = await page.evaluate(function () { return { hidden: document.getElementById('talk-chips').hidden, now: APP.talkNow(), n: (JSON.parse(localStorage.getItem('ppolppol_v2')).talk || []).length }; });
  ok(r3.hidden && !r3.now && r3.n === 2, '[그만]: 조용히 끝 · 다시 묻지 않음 · 그만은 적지 않음');
  await page.reload(); await page.waitForSelector('#btn-go:not(.away)', { timeout: 20000 }); await page.waitForTimeout(3500);
  var r4 = await page.evaluate(function () { return { hidden: document.getElementById('talk-chips').hidden, n: (APP.state.talk || []).length }; });
  ok(r4.hidden && r4.n === 2, '새로고침: 기록 두 줄 그대로 · 옛 차례엔 다시 묻지 않음');
  reportErrors(bag, 'TLK'); await ctx.close();
}

/* [12-P] 사진 모드 v0 (12-11): 사진기 단추 (3D · 이름 뒤) → 테두리 · 다른 단추 숨김 · 비율 · 옆으로 · 셔터 → 방금 찍은 줄 · 사진첩 (IndexedDB) · 지우기 · 되돌리기 · Esc 로 나가면 들어오기 전 각도 */
async function scenarioPhoto(browser) {
  console.log('\n== PH. 사진 모드 v0');
  var BORN = 1762600000000, bag = []; bag.ignored = [];
  var rec = { v: 2, octopus: { name: '뚜루', born: BORN, trips: 1, invites: 2, days: ['2026-11-20'], affinity: {}, visits: {}, state: 'idle' },
    room: { lantern: 1, souvenirs: [], posterOrder: [] }, notes: {}, curiosityNotes: [], salon: { asks: [] }, user: { shells: 10, seeds: 1, days: ['2026-11-21'], giftDay: '2026-11-21' },
    trips: [], settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, flipped: false, pixelFont: true, albumSeen: 0 } };
  var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: 'ko-KR', hasTouch: true, isMobile: true, acceptDownloads: true });
  await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
  var page = await ctx.newPage(); watchErrors(page, bag);
  await page.addInitScript({ content: "if (!localStorage.getItem('__seed')) { localStorage.setItem('__seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(rec)) + "); }" +
    " window.__toasts = []; document.addEventListener('DOMContentLoaded', function () { var t = document.getElementById('toast'); if (t) new MutationObserver(function () { var s = (t.textContent || '').replace(/\\s+/g, ' ').trim(); if (s && window.__toasts[window.__toasts.length - 1] !== s) window.__toasts.push(s); }).observe(t, { childList: true, subtree: true, characterData: true }); });" });
  await routeWiki(page, 'ok');
  await page.goto('file://' + ROOT + '/index.html?dev=0&intro=0');
  await page.waitForFunction(function () { return window.APP && APP.scene && APP.sceneMode === '3d'; }, null, { timeout: 60000 });
  await page.waitForSelector('#btn-go:not(.away)', { timeout: 60000 });
  await page.waitForSelector('#btn-photo:not([hidden])', { timeout: 10000 }).catch(function () {});
  var vis = function (id) { return page.evaluate(function (i) { var e = document.getElementById(i); if (!e) return false; var r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none'; }, id); };
  ok(await vis('btn-photo'), '사진기 단추: 3D 장면 · 이름을 지은 뒤 보인다');
  /* 12-11 (스모크 A 가 조개 꼬리표를 못 눌렀다): 한 화면 배치에서 띠 밑에 따로 뜬 사진기가 꼬리표를 덮지 않는다 — 두 단추 가운데를 누르면 저마다 제 단추 */
  var hitBP = await page.evaluate(function () {
    function at(id) { var e = document.getElementById(id); if (!e || e.hidden) return 'none'; var r = e.getBoundingClientRect(), x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return x && x.closest('#' + id) ? 'ok' : (x ? (x.id || x.className || x.tagName) : 'null'); }
    function edge(id) { var e = document.getElementById(id); if (!e || e.hidden) return 'none'; var r = e.getBoundingClientRect(), x = document.elementFromPoint(r.left + r.width / 2, r.bottom - 2); return x && x.closest('#' + id) ? 'ok' : (x ? (x.id || x.className || x.tagName) : 'null'); }
    return { bag: at('btn-bag'), bagLow: edge('btn-bag'), photo: at('btn-photo'), one: document.documentElement.getAttribute('data-layout') === 'one' };
  });
  ok(hitBP.bag === 'ok' && hitBP.bagLow === 'ok' && hitBP.photo === 'ok', '조개 꼬리표 · 사진기 단추가 서로 안 덮는다 (가운데 · 꼬리표 아래 끝을 누르면 제 단추) ' + JSON.stringify(hitBP));
  var y0 = await page.evaluate(function () { return APP.scene.yaw(); });
  await page.click('#btn-photo'); await page.waitForTimeout(400);
  var f1 = await page.evaluate(function () {
    var f = document.getElementById('photo-frame').getBoundingClientRect(), sc = document.getElementById('scene').getBoundingClientRect();
    return { on: document.documentElement.classList.contains('photo-on'), w: f.width, h: f.height, inside: f.left >= sc.left - 1 && f.right <= sc.right + 1 && f.top >= sc.top - 1 && f.bottom <= sc.bottom + 1, focus: document.activeElement && document.activeElement.id, now: APP.photoNow() };
  });
  console.log('   들어감: ' + JSON.stringify(f1));
  ok(f1.on && f1.w > 50 && Math.abs(f1.w / f1.h - 0.8) < 0.04 && f1.inside && f1.focus === 'photo-shutter', '사진 모드: 4:5 테두리가 장면 안 · 포커스는 셔터');
  ok(!(await vis('btn-go')) && !(await vis('btn-settings')) && await vis('photo-shutter') && await vis('photo-x'), '큰 단추 · 설정 단추는 숨고 셔터 · [나가기] 가 보인다');
  var hs = await page.evaluate(function () { return [].map.call(document.querySelectorAll('#photo-ui button'), function (b) { var r = b.getBoundingClientRect(); return r.height; }).filter(function (h) { return h > 0; }); });
  ok(hs.length >= 8 && hs.every(function (h) { return h >= 44; }), '사진 모드 단추는 모두 44px 이상 (' + hs.map(Math.round).join(',') + ')');
  await page.click('#photo-ratio'); await page.waitForTimeout(200);
  var f2 = await page.evaluate(function () { var f = document.getElementById('photo-frame').getBoundingClientRect(); return { r: f.width / f.height, t: document.getElementById('photo-ratio').textContent }; });
  ok(f2.t === '1:1' && Math.abs(f2.r - 1) < 0.04, '비율 칩: 4:5 → 1:1 (테두리도 정사각)');
  await page.click('#photo-angle [data-act="right"]'); await page.waitForTimeout(700);
  var y1 = await page.evaluate(function () { return APP.scene.yaw(); });
  ok(Math.abs(y1 - (Math.round((y0 + 15) / 15) * 15)) < 1.5, '[오른쪽]: 15° 돈다 (' + y0 + ' → ' + y1 + ')');
  await page.click('#photo-shutter');
  await page.waitForSelector('#photo-just:not([hidden])', { timeout: 10000 }).catch(function () {});
  await page.waitForFunction(function () { return APP.photoNow().n >= 1; }, null, { timeout: 10000 }).catch(function () {});
  var s1 = await page.evaluate(function () { var im = document.getElementById('photo-thumb'); return new Promise(function (res) { var done = function () { res({ nw: im.naturalWidth, nh: im.naturalHeight, src: /^blob:/.test(im.src || ''), now: APP.photoNow(), angle: document.getElementById('photo-angle').hidden, toasts: window.__toasts.slice() }); }; if (im.complete && im.naturalWidth) done(); else { im.onload = done; setTimeout(done, 3000); } }); });
  console.log('   찍음: ' + JSON.stringify(s1));
  ok(s1.src && s1.nw > 0 && s1.nw === s1.nh && s1.nw >= 4 * 100, '셔터: 정사각 PNG · 아트 px 를 4 배 이상 정수로 키움 (' + s1.nw + '×' + s1.nh + ')');
  ok(s1.now.n === 1 && s1.angle && s1.toasts.some(function (t) { return /^찍었어/.test(t) || /사진첩을 못 남겨/.test(t); }), '사진첩에 한 장 · 방금 찍은 줄이 각도 줄 자리에 · 알림 한 줄');
  ok(await page.evaluate(function () { return !('photos' in APP.state) && !JSON.stringify(JSON.parse(localStorage.getItem('ppolppol_v2'))).includes('ph_'); }), '저장 기록에는 사진이 안 들어간다 (사진은 내 몫)');
  await page.click('#photo-shutter'); await page.waitForTimeout(100);
  ok(await page.evaluate(function () { return APP.photoNow().n; }) <= 2, '셔터 연달아: 400 ms 안의 두 번째는 무시');
  await page.waitForTimeout(500);
  await page.click('#photo-again'); await page.waitForTimeout(150);
  ok(!(await vis('photo-just')) && await vis('photo-angle'), '[다시 찍기]: 각도 줄로 돌아온다');
  await page.click('#photo-album-btn'); await page.waitForSelector('#photo-album[open]', { timeout: 5000 });
  await page.waitForFunction(function () { return document.querySelectorAll('#pa-grid .pa-cell').length >= 1; }, null, { timeout: 5000 }).catch(function () {});
  var n0 = await page.evaluate(function () { return document.querySelectorAll('#pa-grid .pa-cell').length; });
  await page.click('#pa-grid .pa-cell'); await page.waitForSelector('#pa-view:not([hidden])', { timeout: 5000 }).catch(function () {});
  var cap = await page.evaluate(function () { return document.getElementById('pa-cap').textContent; });
  ok(n0 >= 1 && /^\d+월 \d+일 (새벽|아침|낮|저녁|밤)( · 다락)?/.test(cap), '내 사진첩: 칸 ' + n0 + ' · 크게 보기 한 줄 «' + cap + '»');
  await page.click('#pa-del'); await page.waitForSelector('#pa-note:not([hidden])', { timeout: 5000 }).catch(function () {});
  var n1 = await page.evaluate(function () { return APP.photoNow().n; });
  await page.click('#pa-undo');
  await page.waitForFunction(function (n) { return APP.photoNow().n === n; }, n0, { timeout: 5000 }).catch(function () {});   /* 12-11: 되돌리기는 사진첩 (IndexedDB) 에 다시 적고 목록을 다시 읽는다 — 바쁜 러너에선 400 ms 를 넘겼다 (새로고침 뒤엔 두 장 그대로였다) */
  var n2 = await page.evaluate(function () { return APP.photoNow().n; });
  ok(n1 === n0 - 1 && n2 === n0, '[지우기] 는 확인 창 없이 · [되돌리기] 로 다시 (' + n0 + ' → ' + n1 + ' → ' + n2 + ')');
  await page.click('#pa-close'); await page.waitForTimeout(300);
  await page.keyboard.press('Escape'); await page.waitForTimeout(800);
  var out = await page.evaluate(function () { return { on: document.documentElement.classList.contains('photo-on'), yaw: APP.scene.yaw(), ui: document.getElementById('photo-ui').hidden }; });
  ok(!out.on && out.ui && Math.abs(out.yaw - y0) < 1.5 && await vis('btn-go'), 'Esc: 나가면 들어오기 전 각도 (' + out.yaw + ') · 큰 단추가 돌아온다');
  await page.reload(); await page.waitForFunction(function () { return window.APP && APP.photoRefresh; }, null, { timeout: 60000 });
  var kept = await page.evaluate(function () { return APP.photoRefresh().then(function (l) { return l.length; }); });
  ok(kept === n0, '새로고침해도 사진첩 그대로 (' + kept + '장)');
  reportErrors(bag, 'PH');
  await ctx.close();
}

/* [12-G] 윤슬 안내 v0 (12-11, js/guide.js · docs/TUTORIAL.md §3.6 · §5): ?guide=1 로만 켠다 (자동 테스트에선 꺼져 있다 — 다른 시나리오의 첫 누름이 막히지 않게).
   첫 누름은 동작 없이 비춤 + 쪽지 · 포커스는 그 단추 · 탭은 셋 안에서 · 밝은 단추를 다시 누르면 진짜로 눌린다 · 어두운 곳은 쪽지만 닫는다 · Esc · 동작 줄이기면 움직임 0 ·
   [안내 그만 볼래] · 설정 › 안내 (켤 때 본 표시 지움) · 둘러보기 (눌러도 동작 안 함 · 본 표시 안 남김) · 이름 있는 기록은 한 번 묻기 · [괜찮아] 뒤에도 새 기능은 처음 한 번 */
async function scenarioGuide(browser) {
  console.log('\n== GD. 윤슬 안내 v0');
  var BORN = 1762600000000, bag = []; bag.ignored = [];
  var rec = { v: 2, octopus: { name: '뚜루', born: BORN, trips: 1, invites: 2, days: ['2026-11-20'], affinity: {}, visits: {}, state: 'idle' },
    room: { lantern: 1, souvenirs: [], posterOrder: [] }, notes: {}, curiosityNotes: [], salon: { asks: [] }, user: { shells: 10, seeds: 1, days: ['2026-11-21'], giftDay: '2026-11-21' },
    trips: [], settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, flipped: false, pixelFont: true, albumSeen: 0 } };
  var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: 'ko-KR', hasTouch: true, isMobile: true });
  await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
  var page = await ctx.newPage(); watchErrors(page, bag);
  await page.addInitScript({ content: "if (!localStorage.getItem('__seed')) { localStorage.setItem('__seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(rec)) + "); localStorage.setItem('ppolppol_ui', '{\"guide\":\"on\"}'); }" +
    " window.__toasts = []; document.addEventListener('DOMContentLoaded', function () { var t = document.getElementById('toast'); if (t) new MutationObserver(function () { var s = (t.textContent || '').replace(/\\s+/g, ' ').trim(); if (s && window.__toasts[window.__toasts.length - 1] !== s) window.__toasts.push(s); }).observe(t, { childList: true, subtree: true, characterData: true }); });" });
  await routeWiki(page, 'ok');
  var URL1 = 'file://' + ROOT + '/index.html?dev=0&intro=0&guide=1';
  await page.goto(URL1);
  await page.waitForFunction(function () { return window.APP && APP.scene && APP.sceneMode === '3d'; }, null, { timeout: 60000 });
  await page.waitForSelector('#btn-go:not(.away)', { timeout: 60000 });
  var ui = function () { return page.evaluate(function () { return JSON.parse(localStorage.getItem('ppolppol_ui') || '{}'); }); };
  var st = function () { return page.evaluate(function () { var l = document.getElementById('guide-layer'), c = document.getElementById('gd-card'); return { up: !!l, now: GUIDE.now(), text: c ? c.textContent : '', focus: document.activeElement && document.activeElement.id, sheet: !!document.querySelector('#settings-sheet[open]') }; }); };
  ok(await page.evaluate(function () { return GUIDE.active(); }), '?guide=1: 안내가 켜진다');

  await page.click('#btn-settings'); await page.waitForSelector('#guide-layer', { timeout: 5000 }).catch(function () {});
  var a = await st();
  var a2 = await page.evaluate(function () { var b = document.getElementById('btn-settings'), k = document.getElementById('gd-ok'); return { desc: b.getAttribute('aria-describedby') || '', okH: k ? k.getBoundingClientRect().height : 0, sr: (document.querySelector('#gd-text .sr-only') || {}).textContent }; });
  console.log('   첫 누름: ' + JSON.stringify(a) + ' ' + JSON.stringify(a2));
  ok(a.up && a.now && a.now.id === 'settings' && !a.sheet, '설정 첫 누름: 동작 없이 비춤 + 쪽지 (시트는 안 열림)');
  ok(/여기서 바꿔/.test(a.text) && a2.sr === '안내: ' && a.focus === 'btn-settings' && /gd-text/.test(a2.desc), '쪽지 글 · 머리말 "안내:" · 포커스는 밝힌 단추 · aria-describedby 로 쪽지를 잇는다');
  ok(a2.okH >= 44, '[알겠어] 44px 이상 (' + Math.round(a2.okH) + ')');
  var ring = [];
  for (var i = 0; i < 3; i++) { await page.keyboard.press('Tab'); ring.push(await page.evaluate(function () { return document.activeElement && document.activeElement.id; })); }
  ok(ring.join() === 'gd-ok,gd-stop,btn-settings', '탭 키는 셋 안에서만 돈다 (' + ring.join(' → ') + ')');
  await page.click('#btn-settings'); await page.waitForTimeout(400);
  var b = await st(), u1 = await ui();
  ok(!b.up && b.sheet && u1.tips && u1.tips.settings, '밝은 단추를 다시 누르면 진짜로 눌린다 (시트 열림) · 본 표시');
  await page.click('#set-close'); await page.waitForTimeout(500);
  await page.click('#btn-settings'); await page.waitForTimeout(400);
  var c = await st();
  ok(!c.up && c.sheet, '단추마다 딱 한 번: 두 번째부터는 바로 열린다');
  await page.click('#set-close'); await page.waitForTimeout(500);

  await page.click('#btn-go'); await page.waitForSelector('#guide-layer', { timeout: 5000 }).catch(function () {});
  var d = await st();
  ok(d.up && d.now && d.now.id === 'go' && /뚜루를 산책에 부르는 단추야/.test(d.text) && /뚜루가 정해/.test(d.text), '큰 단추 첫 누름: go 쪽지 (이름 + 조사)');
  await page.mouse.click(30, 200); await page.waitForTimeout(300);
  var e = await st(), away = await page.evaluate(function () { return document.getElementById('btn-go').classList.contains('away'); }), u2 = await ui();
  ok(!e.up && !away && u2.tips && u2.tips.go, '어두운 곳을 누르면 쪽지만 닫힌다 (산책은 안 나감) · 본 표시');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  var phVis = await page.evaluate(function () { var b = document.getElementById('btn-photo'); return !!b && !b.hidden && b.getBoundingClientRect().width > 0; });
  if (phVis) {
    await page.click('#btn-photo'); await page.waitForSelector('#guide-layer', { timeout: 5000 }).catch(function () {});
    var f = await page.evaluate(function () { var l = document.getElementById('guide-layer'); return { up: !!l, still: !!l && l.classList.contains('gd-still'), anim: l && l.getAnimations ? l.getAnimations({ subtree: true }).length : -1, on: document.documentElement.classList.contains('photo-on') }; });
    ok(f.up && f.still && f.anim === 0 && !f.on, '동작 줄이기: 비춤 · 쪽지 · 얼굴 움직임 0개 (' + f.anim + ') · 사진 모드는 안 들어감');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    var g = await st();
    ok(!g.up && g.focus === 'btn-photo' && (await ui()).tips.photo, 'Esc 로 닫힌다 · 포커스는 그 단추에 그대로');
  } else ok(true, '(사진기 단추가 안 보이는 화면 — 동작 줄이기 칸은 건너뜀)');
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  var fuVis = await page.evaluate(function () { var b = document.getElementById('btn-furn'); return !!b && !b.hidden && b.getBoundingClientRect().width > 0 && getComputedStyle(b).visibility !== 'hidden' && getComputedStyle(b).display !== 'none'; });
  if (fuVis) {
    await page.click('#btn-furn'); await page.waitForSelector('#guide-layer', { timeout: 5000 }).catch(function () {});
    var h1 = await st();
    ok(h1.up && h1.now && h1.now.id === 'decor', '가구 단추 첫 누름: decor 쪽지');
    await page.click('#gd-stop'); await page.waitForTimeout(400);
    var h2 = await st(), u3 = await ui(), toasts = await page.evaluate(function () { return window.__toasts.slice(); });
    ok(!h2.up && u3.guide === 'off' && u3.guideNew === false && toasts.some(function (t) { return t === '안내는 설정에서 다시 켤 수 있어.'; }), '[안내 그만 볼래]: 끔 · 토스트 한 줄 · 확인 창 없음');
  } else {
    await page.evaluate(function () { var o = JSON.parse(localStorage.getItem('ppolppol_ui') || '{}'); o.guide = 'off'; o.guideNew = false; localStorage.setItem('ppolppol_ui', JSON.stringify(o)); });
    ok(true, '(가구 단추가 안 보이는 화면 — 그만 볼래 칸은 건너뜀)');
  }

  await page.click('#btn-settings'); await page.waitForSelector('#settings-sheet[open]', { timeout: 5000 });
  await page.click('details.set-sec[data-sec="guide"] > summary'); await page.waitForTimeout(200);
  var s1 = await page.evaluate(function () { var c = document.getElementById('set-guide'), t = document.getElementById('set-guide-tour'), w = document.getElementById('set-who-guide'); return { has: !!c && !!t, checked: c && c.checked, who: w ? w.textContent : '' }; });
  ok(s1.has && s1.checked === false && /윤슬은 게임이 정해 둔 말을 해/.test(s1.who), '설정 › 안내: 두 줄 (끔 상태) · 누가 고르나에 윤슬 한 줄');
  await page.click('#set-guide'); await page.waitForTimeout(200);
  var u4 = await ui();
  ok(u4.guide === 'on' && u4.tips && Object.keys(u4.tips).length === 0, '버튼 안내 켬: 본 표시를 지운다');
  var save0 = await page.evaluate(function () { var s = JSON.parse(localStorage.getItem('ppolppol_v2')); return JSON.stringify([s.trips, s.octopus.name, s.room.lantern, s.octopus.trips]); });
  await page.click('#set-guide-tour'); await page.waitForSelector('#guide-layer', { timeout: 5000 }).catch(function () {});
  var t1 = await st();
  ok(t1.up && t1.now && t1.now.kind === 'tour' && !t1.sheet && /둘러보는 중/.test(t1.text), '[처음 안내 다시 보기]: 설정이 닫히고 둘러보기 (' + (t1.now && t1.now.id) + ')');
  var sel = await page.evaluate(function () { var n = GUIDE.now(); return n ? GUIDE.noteById(n.id).sel : null; });
  if (sel) await page.click(sel);
  await page.waitForTimeout(300);
  var t2 = await st(), ph = await page.evaluate(function () { return document.documentElement.classList.contains('photo-on') || !!document.querySelector('dialog[open]') || document.getElementById('btn-go').classList.contains('away'); });
  ok(!ph && (!t2.up || (t2.now && t2.now.kind === 'tour' && t2.now.id !== t1.now.id)), '둘러보기: 밝힌 단추를 눌러도 동작하지 않고 다음으로 (' + (t2.now && t2.now.id) + ')');
  if (t2.up) { await page.click('#gd-quit'); await page.waitForTimeout(300); }
  var t3 = await st(), u5 = await ui(), save1 = await page.evaluate(function () { var s = JSON.parse(localStorage.getItem('ppolppol_v2')); return JSON.stringify([s.trips, s.octopus.name, s.room.lantern, s.octopus.trips]); });
  ok(!t3.up && save1 === save0 && Object.keys(u5.tips || {}).length === 0, '[그만]: 원래 화면 · 저장 그대로 · 본 표시 안 남김');

  await page.evaluate(function () { localStorage.setItem('ppolppol_ui', '{}'); });
  await page.reload();
  await page.waitForFunction(function () { return window.APP && window.GUIDE && GUIDE.active(); }, null, { timeout: 60000 });
  var asked = await page.waitForSelector('#gd-yes', { timeout: 25000 }).then(function () { return true; }).catch(function () { return false; });
  var k = await page.evaluate(function () { var c = document.getElementById('gd-card'); return { role: c && c.getAttribute('role'), text: c ? c.textContent : '', focus: document.activeElement && document.activeElement.id, ui: JSON.parse(localStorage.getItem('ppolppol_ui') || '{}') }; });
  ok(asked && k.role === 'alertdialog' && /한 줄씩 알려 줄까/.test(k.text) && k.focus === 'gd-yes' && k.ui.guide === 'ask', '이름 있는 기록: 조용한 때 한 번 묻는다 (' + JSON.stringify(k.ui) + ')');
  if (asked) await page.click('#gd-no');
  await page.waitForTimeout(300);
  var u6 = await ui();
  ok(u6.guide === 'off' && u6.guideNew === true, '[괜찮아]: 끔 · 새 기능만 남김');
  await page.click('#btn-settings'); await page.waitForTimeout(400);
  var m = await st();
  ok(!m.up && m.sheet, '[괜찮아] 뒤: 예전 단추는 바로 동작');
  await page.click('#set-close'); await page.waitForTimeout(500);
  if (phVis) {
    await page.click('#btn-photo'); await page.waitForSelector('#guide-layer', { timeout: 5000 }).catch(function () {});
    var n2 = await st();
    ok(n2.up && n2.now && n2.now.id === 'photo', '새 기능 (사진) 은 [괜찮아] 뒤에도 처음 한 번');
    await page.click('#gd-ok'); await page.waitForTimeout(300);
  }
  await page.goto('file://' + ROOT + '/index.html?dev=0&intro=0');
  await page.waitForFunction(function () { return window.APP && window.GUIDE; }, null, { timeout: 60000 });
  ok(!(await page.evaluate(function () { return GUIDE.active(); })), '자동 테스트 (webdriver) 에선 ?guide=1 없이 꺼져 있다');
  reportErrors(bag, 'GD');
  await ctx.close();
}

/* [12-B] 배지 v0 (12-11): 옛 기록에서 한꺼번에 찾기 → 토스트 한 줄 · 살림 시트 배지 칸 (받은 것만) · 조개 받기 (한 번) · 문어 기록 자세히 · 새 배지 · 새로고침 */
async function scenarioBadges(browser) {
  console.log('\n== BDG. 배지 v0');
  var BORN = 1762600000000, RED = '#e8463c', bag = []; bag.ignored = [];
  var days = ['2026-11-01', '2026-11-03', '2026-11-05', '2026-11-09', '2026-11-12', '2026-11-15', '2026-11-20'];
  var rec = { v: 2, octopus: { name: '뚜루', born: BORN, trips: 1, invites: 7, days: days.slice(), affinity: {}, visits: {}, state: 'idle', color: RED, colors: [{ at: BORN, date: '2026-11-01', color: RED, how: 'first', by: 'player' }] },
    room: { lantern: 3, souvenirs: [], posterOrder: [] }, notes: {}, curiosityNotes: [], salon: { asks: [] }, user: { shells: 10, seeds: 1, days: ['2026-11-21'], giftDay: '2026-11-21' },
    trips: [{ id: 'trip_home1', date: '2026-11-20', seq: 1, seed: 1, kind: 'home', by: 'demo-rules', hint: { raw: '' }, status: 'done', startedAt: BORN, endedAt: BORN + 1000, events: [], receipt: null, poster: null }],
    settings: { motion: 'auto', thumbs: true, lastSeen: 1762650000000, octColor: RED, flipped: false, pixelFont: true, albumSeen: 0 } };
  var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, locale: 'ko-KR', hasTouch: true, isMobile: true });
  await ctx.addInitScript({ content: 'window.__ppolAwakeMs = 0;' });
  var page = await ctx.newPage(); watchErrors(page, bag);
  await page.addInitScript({ content: "if (!localStorage.getItem('__seed')) { localStorage.setItem('__seed', '1'); localStorage.setItem('ppolppol_v2', " + JSON.stringify(JSON.stringify(rec)) + "); localStorage.setItem('ppolppol_runner', JSON.stringify({ v: 1, best: 120, best2: 0, runs: 1, day: '', dayN: 0, last: null })); } window.__ppolTest = { today: '2026-11-21' };" +
    " window.__toasts = []; window.__oh = 0; document.addEventListener('DOMContentLoaded', function () { var t = document.getElementById('toast'), b = document.getElementById('oct-bubble');" +
    " if (t) new MutationObserver(function () { var s = (t.textContent || '').replace(/\\s+/g, ' ').trim(); if (s && window.__toasts[window.__toasts.length - 1] !== s) window.__toasts.push(s); }).observe(t, { childList: true, subtree: true, characterData: true });" +
    " if (b) new MutationObserver(function () { if (/오!/.test(b.textContent || '') && !b.hidden) window.__oh++; }).observe(b, { childList: true, subtree: true, characterData: true, attributes: true }); });" });
  await page.goto('file://' + ROOT + '/index.html?dev=0&intro=0&scene=2d');
  await page.waitForSelector('#btn-go:not(.away)', { timeout: 20000 });
  await page.waitForFunction(function () { var b = APP.state.user.badges; return b && b.got.length >= 5 && b.seen.length >= b.got.length; }, null, { timeout: 15000 });
  var r0 = await page.evaluate(function () {
    var b = APP.state.user.badges, sv = JSON.parse(localStorage.getItem('ppolppol_v2')), d = (sv.user || {}).badges || { got: [] };
    return { got: b.got.map(function (g) { return g.id; }).sort().join(), retro: b.got.every(function (g) { return g.retro; }), sh: (b.got.filter(function (g) { return g.id === 'stay_home'; })[0] || {}).chosenBy, saved: d.got.length, top: 'badges' in sv, toasts: window.__toasts.slice(), oh: window.__oh,
      chip: document.getElementById('btn-bag').classList.contains('has-gift'), label: document.getElementById('btn-bag').getAttribute('aria-label') };
  });
  console.log('   ' + JSON.stringify(r0));
  ok(r0.got === 'days_7,hello,runner_first,send_off,stay_home' && r0.retro && r0.saved === 5 && !r0.top, '옛 기록: 배지 다섯 (안녕 · 잘 다녀와 · 일곱 날 · 상자에 콩! · 오늘은 집 — 모습을 안 바꿨으니 내 모습은 없음) · retro · 살림 칸 (user.badges) 에 저장됨');
  ok(r0.toasts.indexOf('지난 기록에서 배지 5개를 찾았어') >= 0 && r0.oh === 0, "토스트 한 줄 '지난 기록에서 배지 5개를 찾았어' · 문어 '오!' 없음 (옛 기록)");
  ok(r0.sh === 'demo-rules', '문어 기록 (오늘은 집) 에 고른 이 = 데모 규칙');
  ok(r0.chip && /배지 조개를 받을 수 있어/.test(r0.label), '받을 조개가 있으면 살림 꼬리표에 금빛 점 · 이름에도');
  await page.click('#btn-bag'); await page.waitForSelector('#bag-sheet[open]'); await page.waitForTimeout(300);
  var r1 = await page.evaluate(function () {
    var sh = document.getElementById('bag-sheet'), cells = sh.querySelectorAll('.bdg-cell'), img = sh.querySelector('.bdg-img'), r = img ? img.getBoundingClientRect() : null;
    return { n: cells.length, cnt: (document.getElementById('bag-badge-n') || {}).textContent, frac: /\d+\s*\/\s*\d+|%/.test([].map.call(sh.querySelectorAll('#bag-badge-h, #bag-badge-n, .bdg-grid, #bdg-detail'), function (e) { return e.textContent; }).join(' ')), sx: sh.scrollWidth - sh.clientWidth, imgW: r ? r.width : 0, imgOk: img ? img.naturalWidth === 24 : false, due: sh.querySelectorAll('.bdg-cell.due').length, hits: [].map.call(cells, function (c) { var b = c.getBoundingClientRect(); return Math.round(b.width) + 'x' + Math.round(b.height); }).join(' ') };
  });
  console.log('   ' + JSON.stringify(r1));
  ok(r1.n === 5 && r1.cnt === '배지 5개' && !r1.frac, "살림 시트: 받은 배지 다섯 칸만 · '배지 5개' · 'n/m' · % 없음");
  ok(r1.imgW === 48 && r1.imgOk && r1.due === 1 && r1.sx <= 0, '그림 24×24 → 48px · 받을 칸 하나에 점 · 가로 넘침 없음 (' + r1.hits + ')');
  await page.click('.bdg-cell[aria-label^="상자에 콩!"]'); await page.waitForTimeout(150);
  var r2 = await page.evaluate(function () { var d = document.getElementById('bdg-detail'); return { txt: d ? d.textContent.replace(/\s+/g, ' ') : '', btn: !!document.getElementById('bdg-claim'), exp: (document.querySelector('.bdg-cell[aria-expanded="true"]') || {}).getAttribute && document.querySelector('.bdg-cell[aria-expanded="true"]').getAttribute('aria-label') }; });
  ok(/상자에 콩!/.test(r2.txt) && /다락방 달리기 첫 판/.test(r2.txt) && r2.btn && /^상자에 콩!/.test(r2.exp || ''), '칸 톡 → 자세히 (이름 · 받은 날 · 조건) · [조개 5 받기]');
  await page.click('#bdg-claim'); await page.waitForTimeout(200);
  var r3 = await page.evaluate(function () { var s = APP.state, d = JSON.parse(localStorage.getItem('ppolppol_v2')); return { shells: s.user.shells, saved: d.user.shells, cl: (d.user.badges.claimed || []).map(function (c) { return c.id; }).join(), btn: !!document.getElementById('bdg-claim'), focus: document.activeElement && document.activeElement.id, toasts: window.__toasts.slice(-2), chip: document.getElementById('btn-bag').classList.contains('has-gift') }; });
  console.log('   ' + JSON.stringify(r3));
  ok(r3.shells === 15 && r3.saved === 15 && r3.cl === 'runner_first' && !r3.btn && r3.focus === 'bdg-d-name', '받기: 조개 10 → 15 · 저장 · 단추가 사라지고 포커스는 배지 이름');
  ok(r3.toasts.indexOf('조개 5 받았어. 지금 15.') >= 0 && !r3.chip, "토스트 '조개 5 받았어. 지금 15.' · 꼬리표 점 꺼짐");
  ok(await page.evaluate(function () { return APP.badgeClaim('runner_first') === 0 && APP.state.user.shells === 15; }), '두 번 받기 = 0 (장부 한 줄)');
  await page.click('.bdg-cell[aria-label^="오늘은 집"]'); await page.waitForTimeout(150);
  var r4 = await page.evaluate(function () { var d = document.getElementById('bdg-detail'); return { txt: d ? d.textContent.replace(/\s+/g, ' ') : '', btn: !!document.getElementById('bdg-claim') }; });
  ok(/문어가 스스로 고른 일의 기록이야/.test(r4.txt) && /고른 것: 데모 규칙/.test(r4.txt) && /11\.20 받음/.test(r4.txt) && !r4.btn, '문어 기록 자세히: 기록이라는 말 · 고른 것 · 그날 날짜 · 받기 없음');
  await page.click('#bag-close'); await page.waitForSelector('#bag-sheet[open]', { state: 'hidden' });
  await page.evaluate(function () { window.__oh = 0; localStorage.setItem('ppolppol_runner', JSON.stringify({ v: 1, best: 120, best2: 0, runs: 30, day: '', dayN: 0, last: null })); });
  await page.waitForFunction(function () { return APP.state.user.badges.seen.some(function (s) { return s.id === 'runner_30'; }); }, null, { timeout: 70000 });
  var r5 = await page.evaluate(function () { var s = APP.state.user.badges.seen.filter(function (x) { return x.id === 'runner_30'; })[0], g = APP.state.user.badges.got.filter(function (x) { return x.id === 'runner_30'; })[0]; return { by: s.by, retro: g.retro, toasts: window.__toasts.slice(-3), oh: window.__oh, tag: !document.getElementById('brain-tag').hidden }; });
  console.log('   ' + JSON.stringify(r5));
  ok(r5.retro === false && r5.toasts.indexOf('배지 하나 · 다락 단골') >= 0, "새 배지 (달리기 30판): '배지 하나 · 다락 단골' · retro 아님");
  ok(r5.by === null || (r5.by === 'demo-rules' && r5.oh > 0 && r5.tag), "문어 반응은 '데모' 꼬리표 아래에서만 '오!' (by " + r5.by + ' · 오! ' + r5.oh + ')');
  await page.reload(); await page.waitForSelector('#btn-go:not(.away)', { timeout: 20000 }); await page.waitForTimeout(2500);
  var r6 = await page.evaluate(function () { var b = APP.state.user.badges; return { got: b.got.length, cl: b.claimed.length, pend: b.got.length - b.seen.length, shells: APP.state.user.shells, toasts: (window.__toasts || []).filter(function (t) { return /배지/.test(t); }) }; });
  ok(r6.got === 6 && r6.cl === 1 && r6.pend === 0 && r6.shells === 15 && !r6.toasts.length, '새로고침: 배지 여섯 · 받은 것 그대로 · 다시 알리지 않음');
  reportErrors(bag, 'BDG'); await ctx.close();
}


(async function main() {
  console.log('smoke: ' + (useStubs ? 'tools/stubs.js 주입' : '실제 js/world.js + js/brain.js') + ' · ' + INDEX);
  var browser = await chromium.launch();
  try {
    var only = String(process.env.SMOKE_ONLY || '').toUpperCase().split(/[,\s]+/).filter(Boolean);   /* SMOKE_ONLY=H,I → 그 시나리오만 */
    var all = [['A', function () { return scenarioMain(browser); }], ['B', function () { return scenarioFail(browser, 'missing', 'B. 문서 없음(missing) 응답'); }],
      ['C', function () { return scenarioFail(browser, 'abort', 'C. 요청 중단(abort)'); }], ['D', function () { return scenarioMigrate(browser); }],
      ['E', function () { return scenarioForcedHome(browser); }], ['F', function () { return scenarioMigrateExact(browser); }], ['G', function () { return scenario2D(browser); }],
      ['H', function () { return scenarioDay2(browser); }], ['I', function () { return scenarioCeremony(browser).then(function () { return scenarioCeremonyIntro(browser); }); }],
      ['W', function () { return scenarioWake(browser); }], ['V', function () { return scenarioDevPanel(browser); }], ['P', function () { return scenarioPlayer(browser); }],
      ['L', function () { return scenarioAlbumIcon(browser); }], ['N', function () { return scenarioNotes(browser); }], ['M', function () { return scenarioReactions(browser); }],
      ['O', function () { return scenarioFirstColor(browser); }], ['Y', function () { return scenarioSalon(browser); }],   /* 미용실: 첫 실행 몸 색은 글자 O 의 둘째 묶음 (O 의 첫 묶음 = 한 화면 배치 scenarioLayoutOne 은 아래 줄 — SMOKE_ONLY=O 면 둘 다 돈다, 따로 try/catch) · Y = 미용실 */
      ['R', function () { return scenarioRunner(); }], ['FM', function () { return scenarioFirst(browser); }], ['S', function () { return scenarioWave7(browser); }], ['J', function () { return scenarioWave8(browser); }], ['U', function () { return scenarioGlyphs(browser); }],
      ['T', function () { return scenarioTapLine(browser); }], ['K', function () { return scenarioBringBack(browser); }], ['O', function () { return scenarioLayoutOne(browser); }],
      ['Q', function () { return scenarioWeek(browser); }],   /* Q = 이번 주 할 일 · 선물 상자 (검증 11-11) */
      ['Z', function () { return scenarioSceneTap(browser); }],   /* 11-15 장면 톡 (재봉틀 첫 톡 · 관성 중 톡 · 조리대 → 부엌) */
      ['Z', function () { return scenarioLoft(browser); }],   /* 11-12 위층 문어 (계단 · 돌아다니기 · 거울 길 · 비켜서기 · 거울 한 줄 · 방석 · 가구 배치 · 시트 올림) */
      ['X', function () { return scenarioGarden(browser); }],   /* X = 바깥 텃밭 · 살림 다시 그리기 (검증 11-11) */
      ['EAT', function () { return scenarioEat(browser); }],   /* EAT = 11-18 식탁 (부르기 · 데모 대답 · 효과 · 두 탭 · 2D) — lane D 가 없으면 tools/meal-stub-scene.js 대역 */
      /* [7-U] 목록 줄: ['U7', function () { return scenario…(browser); }], */
      ['U7', function () { return scenarioU7(browser); }],

      /* [7-T] 목록 줄: ['T7', function () { return scenario…(browser); }], */
      ['EAT', function () { return scenarioEatServe(browser); }],   /* 11-21 7차 T: 부엌 → 식탁 (들고 가기 · 새 요리 · 레시피) — SMOKE_ONLY=EAT 면 식탁 시나리오 둘 다 */

      /* [7-P] 목록 줄: ['P7', function () { return scenario…(browser); }], */
      ['P7', function () { return scenarioPlayer7(browser); }],

      /* [7-W] 목록 줄: ['W7', function () { return scenario…(browser); }], */

      /* [7-V] 목록 줄: ['V7', function () { return scenario…(browser); }], */

      /* [7-S] 목록 줄: ['S7', function () { return scenario…(browser); }], */
      ['S7', function () { return scenarioShop7(browser); }],

      /* [7-C] 목록 줄: ['C7', function () { return scenario…(browser); }], */

      /* [7-N] 목록 줄: ['N7', function () { return scenario…(browser); }], */

      /* [7-F] 목록 줄: ['F7', function () { return scenario…(browser); }], */

      /* [7-K] 목록 줄: ['K7', function () { return scenario…(browser); }], */

      ['BDG', function () { return scenarioBadges(browser); }],
      ['PH', function () { return scenarioPhoto(browser); }],   /* PH = 12-11 사진 모드 v0 (테두리 · 비율 · 셔터 · 사진첩 · 되돌리기) */
      ['GD', function () { return scenarioGuide(browser); }],   /* GD = 12-11 윤슬 안내 v0 (첫 누름 비춤 · 탭 · Esc · 그만 볼래 · 설정 › 안내 · 둘러보기 · 한 번 묻기) */
      ['TLK', function () { return scenarioTalk(browser); }],   /* TLK = 12-11 돌아와서 대화 v0 (칩 · 사실 대답 · S.talk · 그만) */   /* BDG = 12-11 배지 v0 (옛 기록 · 살림 시트 칸 · 받기 · 새 배지) */
      ['CAM', function () { return scenarioTurn(browser); }]];   /* CAM = 11-15 돌려 보기 (두 손가락 360° · 벽 자르기) — SMOKE_ONLY=CAM */
    for (var sc of all) {   /* 한 시나리오가 터져도 (부하 큰 기계의 시간 초과 등) 뒤 시나리오는 돈다 — 터진 것은 실패 하나로 센다 */
      if (only.length && only.indexOf(sc[0]) < 0) continue;
      try { await sc[1](); } catch (e) { fails++; console.error('\nCRASH in ' + sc[0] + ': ' + (e && e.stack || e)); }
    }
  } catch (e) {
    fails++; console.error('\nCRASH: ' + (e && e.stack || e));
  } finally {
    await browser.close();
  }
  console.log('\n' + passes + ' passed, ' + fails + ' failed · shots → ' + SHOTS);
  process.exit(fails ? 1 : 0);
})();
