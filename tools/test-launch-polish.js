#!/usr/bin/env node
/* tools/test-launch-polish.js — 출시 손질 (12-16) 의 정직 검사. 순수 node: 브라우저 · 설치 · 네트워크 없이 돈다.
 *   node tools/test-launch-polish.js
 *   아직 npm test · CI 목록 (package.json · .github/workflows/test.yml) 에 없다 — 두 파일은 이 손질의 범위 밖이라 합치는 쪽이 한 줄씩 넣는다.
 *   그때까지는 손으로 돌린다 (설치 없이 3초쯤).
 *  1. 마을 살이 소리 (js/audio.js 의 AUDIO.on('village', { act, kind })) — 가짜 AudioContext 로 진짜 굽는다:
 *     기본은 꺼짐 (ctx · 요청 · 버퍼 0) · 켜면 목록 한 번만 받고 소리 파일 요청은 0 · 굽는 소리마다 NaN 없음 · 첫 표본 0 · 끝 0 · 피크 −3 dBFS 아래 ·
 *     소리 나는 구간 RMS 가 규칙 (−20 + rel dB) 안 · 두 번 구워도 같은 표본 (난수 없음) · 가락은 F 펜타토닉 · 같은 소리는 min_gap 안에 겹치지 않음 ·
 *     모르는 act · 이상한 값은 조용히 · 숨은 탭에선 울지 않음 · 끈 뒤엔 다시 조용
 *  2. 진동 무늬 (js/haptics.js): 예전 무늬 그대로 · 새 무늬도 부엌 무늬와 같은 규칙 (한 번 8~40 ms · 3 번 이하 · 250 ms 이하 · 쉼 70 ms 이상)
 *  3. 이웃 여덟의 생일 한마디 (js/npc.js 의 BDAY): 대본 규칙 (풍선 1~2 · 28자 · 마음 낱말 · 재촉 · 반말 · 말투 표지는 제 것만 · 겹치는 줄 없음) ·
 *     NPC.birthday 의 모양 · 그날 한 번 (NPC.gate) · 열쇠 묶음 계약은 그대로 · 생일 표 (js/festival.js) 와 같은 여덟
 *     금지 낱말 · 말투 표지 표는 tools/test-brain.js · tools/test-npc.js 의 것을 글자 그대로 읽어 쓴다 (기준은 한 곳)
 *  4. 첫 걸음 다섯째~일곱째 완료 연출 · 하루 일거리의 '더 둘러볼 곳' (js/tutorial.js): cheer 가 나오는 때 · 세는 칸 셋은 그대로 · 글 규칙
 *  5. js/app.js 연결: 문법 · 부르는 act · 진동 이름이 다 진짜 있다 · 지켜야 할 것 (씨앗 없음 알림 글 · 예전 DOM id · 저장 칸) ·
 *     js 줄 (주석까지) 에 바람 말 없음 — 브라우저 검사 tools/smoke.js 가 보는 것과 같은 식을 여기서 먼저 본다.
 *     함수 몇은 몸통을 글에서 잘라 가짜 화면에서 진짜로 돌린다: 생일 한마디 분기 (npcBirthday — 진짜 그날 한 번 칸 · 진짜 달력) ·
 *     더 둘러볼 곳의 지금 형편 (tutMoreCtx — 진짜 텃밭 · 채집 · 달력 모듈) · 완료 연출의 알림 줄 서기 (tutCheer) ·
 *     입장 화면이 걷힌 뒤에 알리기 · 위쪽 띠 다시 그리기 (tutFanfare · tutIntroWatch)
 *  6. credits.html (글꼴 라이선스 줄 · 지켜야 할 두 줄 · 죽은 링크 없음 · '저작권이 끝난 곡' 칸: 카페 레코드 (js/cafe-music.js) 와 같은 곡 · 같은 차례 ·
 *     악보를 옮겨 적은 분 이름은 악보 파일 (wip/round7/cafe-src/*.ly) 그대로 · 작곡가가 떠난 해 · 브라우저 검사 (tools/test-cook-audio.js 장면 G) 의 글자 규칙을 여기서 먼저 · 글자 16px 바닥) ·
 *     manifest.webmanifest (설치에 필요한 칸 · 아이콘 진짜 크기)
 *  7. 한글 글자는 Galmuri 서브셋 네 벌에 다 있다 (js · css · index.html — vendor/fonts/galmuri.css 의 unicode-range 로 본다) · credits.html 은 보이는 글자 전부
 */
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');
var ROOT = path.join(__dirname, '..');
var pass = 0, fail = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('  FAIL ' + msg); } }
function read(f) { return fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n'); }   /* 줄 끝이 CRLF 인 판 (윈도우 git 기본) 에서도 같은 답 — 글만 이 길로 읽는다 */
function has(f) { try { return fs.statSync(path.join(ROOT, f)).isFile(); } catch (e) { return false; } }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function tick() { return new Promise(function (r) { setImmediate(r); }); }
async function micro(n) { for (var i = 0; i < n; i++) await null; }   /* 약속 사슬만 n 번 돌린다 — 타이머 · 다음 일감으로는 넘어가지 않는다 */
async function until(fn, ms) { var t = Date.now(); while (!fn()) { if (Date.now() - t > (ms || 2000)) return false; await sleep(2); } return true; }   /* 될 때까지 (길어야 ms) 기다린다 */   /* 약속 사슬을 다 비운다 — AUDIO 의 play() 는 버퍼를 받은 뒤 (약속 끝에서) 소리를 건다 */
function rxFrom(src, name, file) {
  var m = src.match(new RegExp('var ' + name + ' = (\\/.+\\/)([a-z]*);'));
  if (!m) throw new Error(name + ' 를 ' + file + ' 에서 못 찾음');
  return new RegExp(m[1].slice(1, -1), m[2]);
}
var brainSrc = read('tools/test-brain.js'), npcTestSrc = read('tools/test-npc.js'), tutTestSrc = read('tools/test-tutorial.js');
var CLAIM_RX = rxFrom(brainSrc, 'CLAIM_RX', 'tools/test-brain.js'), TAP_BAN = rxFrom(brainSrc, 'TAP_BAN', 'tools/test-brain.js');
var PRESS_RX = rxFrom(npcTestSrc, 'PRESS_RX', 'tools/test-npc.js'), MODEL_RX = rxFrom(npcTestSrc, 'MODEL_RX', 'tools/test-npc.js');
var BAD_GLYPH = rxFrom(tutTestSrc, 'BAD_GLYPH', 'tools/test-tutorial.js');
ok(CLAIM_RX.test('좋아') && TAP_BAN.test('단골') && PRESS_RX.test('빨리 와') && MODEL_RX.test('인공지능') && BAD_GLYPH.test('a*b') && !CLAIM_RX.test('조개 받았어.'), '금지 낱말 식을 제대로 읽었다');
function rxSoft(file, name, fallback) {   /* 브라우저 검사 (tools/smoke.js · tools/test-cook-audio.js) 의 식 — 그 파일은 다른 손이 고치는 중일 수 있어, 못 읽으면 베낀 식으로 본다 */
  try { var m = read(file).match(new RegExp('var ' + name + ' = (\\/[^\\n]+?\\/)([a-z]*)[,;]')); if (m) return new RegExp(m[1].slice(1, -1), m[2]); } catch (e) { /* 베낀 식으로 */ }
  return fallback;
}
var WANT_RX = rxSoft('tools/smoke.js', 'WANT_RX', /싶대|싶어|싶었|싶다|싶은|궁금했|궁금해|끌렸/), FEEL_RX = rxSoft('tools/smoke.js', 'FEEL_RX', /좋아|신나|기뻐|기쁘|행복|즐거|싫어|슬퍼|외로|심심|맛있|꿈/);
ok(WANT_RX.test('가고 싶어') && !WANT_RX.test('조개 받았어') && FEEL_RX.test('기뻐') && !FEEL_RX.test('고마워'), '바람 말 · 느낌 말 식을 제대로 읽었다');
var EMOJI_RX = /[←-⇿⌀-⏿①-➿⤀-⯿　-〿️]|[\ud800-\udfff]/;   /* 화살표 · 기호 · 딩벳 · 이모지 (대리 쌍) — 플레이어 글엔 없다 */

/* ───────────── 1. 마을 살이 소리 ───────────── */
var ACTS = [['bite', 'fish'], ['bite', 'bug'], ['bite', 'fruit'], ['bite', 'wood'], ['catch', 'fish'], ['catch', 'bug'], ['catch', 'fruit'], ['perfect', 'fish'], ['perfect', 'bug'], ['miss', 'fish'], ['miss', 'wood'],
  ['chop', 'wood'], ['chop_perfect', 'wood'], ['plant', ''], ['water', ''], ['harvest', ''], ['ship', ''], ['market', ''], ['birthday', ''], ['cheer', ''], ['welcome', '']];
var SOUNDS = ['bite', 'rustle', 'tok', 'catch', 'plip', 'spark', 'release', 'miss', 'chop', 'chop_ok', 'plant', 'water', 'harvest', 'ship', 'market', 'birthday', 'cheer', 'welcome'];   /* 굽는 소리 열여덟 (id 는 vil_ + 이름) */
function audioEnv(o) {   /* js/audio.js 를 가짜 창 · 가짜 AudioContext 에 올린다. log 에 만든 ctx · 요청 · 구운 버퍼 · 튼 소리 · 경고가 남는다 */
  o = o || {};
  var log = { acs: [], fetch: [], buffers: [], started: [], warns: [], rests: 0 }, listeners = {};   /* rests: 0 ms 타이머로 숨 돌린 횟수 */
  function Param(v) { this.value = v; }
  ['cancelScheduledValues', 'setTargetAtTime', 'setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setValueCurveAtTime', 'cancelAndHoldAtTime'].forEach(function (k) { Param.prototype[k] = function () { return this; }; });
  function node() {
    return { gain: new Param(1), playbackRate: new Param(1), detune: new Param(0), frequency: new Param(0), Q: new Param(0), connect: function () {}, disconnect: function () {},
      start: function (t, off) { log.started.push({ t: t, off: off || 0, buf: this.buffer }); }, stop: function () {}, buffer: null, loop: false, loopStart: 0, loopEnd: 0, onended: null };
  }
  function AC() { log.acs.push(this); this.state = 'running'; this.currentTime = 1; this.sampleRate = o.sampleRate || 48000; this.destination = {}; this.onstatechange = null; }
  AC.prototype.createGain = node; AC.prototype.createBufferSource = node; AC.prototype.createBiquadFilter = node; AC.prototype.createDynamicsCompressor = node;
  AC.prototype.createBuffer = function (ch, n, sr) { var d = new Float32Array(n), b = { length: n, numberOfChannels: ch, sampleRate: sr, duration: n / sr, getChannelData: function () { return d; } }; log.buffers.push(b); return b; };
  AC.prototype.resume = function () { return Promise.resolve(); }; AC.prototype.suspend = function () { return Promise.resolve(); }; AC.prototype.close = function () { return Promise.resolve(); };
  AC.prototype.decodeAudioData = function () {   /* o.files: 파일 소리 (탭 소리) 도 받은 셈 친다 — 30 ms 빈 버퍼 (구운 버퍼 목록 log.buffers 에는 넣지 않는다) */
    if (!o.files) return Promise.reject(new Error('가짜: 풀 파일 없음'));
    var d = new Float32Array(1440); return Promise.resolve({ length: 1440, numberOfChannels: 1, sampleRate: 48000, duration: 0.03, getChannelData: function () { return d; } });
  };
  var store = {};
  function el() {
    return { style: {}, classList: { add: function () {}, remove: function () {}, toggle: function () {}, contains: function () { return false; } }, setAttribute: function () {}, getAttribute: function () { return null; }, removeAttribute: function () {},
      appendChild: function () {}, addEventListener: function () {}, removeEventListener: function () {}, canPlayType: function () { return ''; }, querySelector: function () { return null; }, querySelectorAll: function () { return []; }, closest: function () { return null; } };
  }
  var document = { hidden: false, visibilityState: 'visible', addEventListener: function (n, f) { (listeners[n] = listeners[n] || []).push(f); }, removeEventListener: function (n, f) { var a = listeners[n] || [], i = a.indexOf(f); if (i >= 0) a.splice(i, 1); },
    createElement: el, createDocumentFragment: el, getElementById: function () { return null; },
    querySelector: function () { return null; }, querySelectorAll: function () { return []; }, body: el(), documentElement: el() };
  var win = { AudioContext: AC, addEventListener: function () {}, removeEventListener: function () {}, location: { protocol: 'http:', search: '', href: 'http://localhost/index.html' }, matchMedia: function () { return { matches: false, addEventListener: function () {} }; } };
  var sandbox = {
    window: win, document: document, location: win.location, navigator: { userAgent: 'node' },
    localStorage: { getItem: function (k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem: function (k, v) { store[k] = String(v); }, removeItem: function (k) { delete store[k]; } },
    fetch: function (u) {
      log.fetch.push(String(u));
      if (/audio\/manifest\.json/.test(u)) return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(o.manifest || { version: 1, rules: {}, map: {}, sounds: [] }); } });
      if (o.files) return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.reject(new Error('json 아님')); }, arrayBuffer: function () { return Promise.resolve(new ArrayBuffer(8)); } });
      return Promise.resolve({ ok: false, status: 404, json: function () { return Promise.reject(new Error('404')); }, arrayBuffer: function () { return Promise.reject(new Error('404')); } });
    },
    console: { warn: function () { log.warns.push([].slice.call(arguments).join(' ')); }, log: function () {}, info: function () {}, error: function () { log.warns.push('error ' + [].slice.call(arguments).join(' ')); } },
    setTimeout: function (f, ms) { if (!ms) log.rests++; return setTimeout.apply(null, arguments); }, clearTimeout: clearTimeout, setInterval: setInterval, clearInterval: clearInterval, performance: { now: function () { return Date.now(); } },
    MutationObserver: function () { this.observe = function () {}; this.disconnect = function () {}; }
  };
  sandbox.globalThis = sandbox; win.document = document; win.localStorage = sandbox.localStorage;
  vm.createContext(sandbox);
  vm.runInContext((o.patch ? o.patch(read('js/audio.js')) : read('js/audio.js')) + '\n;this.AUDIO = AUDIO;', sandbox, { filename: 'js/audio.js' });   /* o.patch: 엔진 글을 한 군데 바꿔 올린다 (쪼개 굽는 문턱) */
  return { AUDIO: sandbox.AUDIO, log: log, document: document, store: store, listeners: listeners };
}
function db(x) { return 20 * Math.log10(Math.max(x, 1e-12)); }
function activeRms(y, sr) {   /* audio.js · audio/src/export.py 와 같은 잣대: 10 ms 창 가운데 가장 큰 창의 −50 dB 위만 */
  var win = Math.max(1, Math.round(0.01 * sr)), e = [], mx = 0, m = 0, k = 0;
  for (var w = 0; (w + 1) * win <= y.length; w++) { var s = 0; for (var j = w * win; j < (w + 1) * win; j++) s += y[j] * y[j]; e.push(s / win); mx = Math.max(mx, s / win); }
  e.forEach(function (v) { if (v > mx * 1e-5) { m += v; k++; } });
  return Math.sqrt(m / (k || 1));
}
function energy(y) { var s = 0; for (var i = 0; i < y.length; i++) s += y[i] * y[i]; return s; }
function winRms(y, a, b) { var s = 0; a = Math.max(0, a); b = Math.min(y.length, b); for (var i = a; i < b; i++) s += y[i] * y[i]; return Math.sqrt(s / Math.max(1, b - a)); }
function hp4(x, sr, f) {   /* 4차 버터워스 고역 통과 — 작은 폰 스피커 흉내 (f 아래는 거의 못 낸다) */
  function bq(u, q) {
    var w = 2 * Math.PI * f / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = (1 + c) / 2 / a0, b1 = -(1 + c) / a0, a1 = -2 * c / a0, a2 = (1 - al) / a0, y = new Float64Array(u.length), x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (var i = 0; i < u.length; i++) { var v = b0 * u[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = u[i]; y2 = y1; y1 = v; y[i] = v; }
    return y;
  }
  return bq(bq(x, 0.5412), 1.3066);
}
function goertzel(d, sr, f, i0, n) {   /* 한 주파수의 세기 (한 창 · 한 창틀) */
  var w = 2 * Math.PI * f / sr, c = 2 * Math.cos(w), s1 = 0, s2 = 0;
  for (var i = i0; i < i0 + n && i < d.length; i++) { var s0 = d[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * (i - i0) / n)) + c * s1 - s2; s2 = s1; s1 = s0; }
  return Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2));
}
var PENTA = { 0: 'F', 2: 'G', 4: 'A', 7: 'C', 9: 'D' };
function offScale(d, sr) {   /* 80 ms 창마다 가장 센 음 (F3~F7 반음 격자) 이 F 펜타토닉 밖이면 그 자리 · 음을 모은다 */
  var win = Math.round(0.08 * sr), hop = Math.round(0.04 * sr), bad = [], top = 0, rows = [], i0, s;
  for (i0 = 0; i0 + win <= d.length; i0 += hop) { var e = 0; for (var i = i0; i < i0 + win; i++) e += d[i] * d[i]; rows.push([i0, e]); top = Math.max(top, e); }
  rows.forEach(function (r) {
    if (r[1] < top * 0.02) return;   /* 조용한 창 (꼬리 · 쉼) 은 보지 않는다 */
    var best = -99, bm = -1;
    for (s = -12; s <= 36; s++) { var m = goertzel(d, sr, 349.228 * Math.pow(2, s / 12), r[0], win); if (m > bm) { bm = m; best = s; } }
    if (!PENTA[((best % 12) + 12) % 12]) bad.push((r[0] / sr).toFixed(2) + 's:' + best);
  });
  return bad;
}
async function audioPart() {
  var src = read('js/audio.js'), a0 = src.indexOf("var VIL = {"), a1 = src.indexOf('function on(name, d)');
  ok(a0 > 0 && a1 > a0, "js/audio.js 에 마을 살이 칸 (var VIL … function on) 이 있다");
  ok(!/Math\.random|Date\.now|new Date/.test(src.slice(a0, a1)), '마을 살이 칸은 난수 · 시계를 부르지 않는다 (늘 같은 소리)');
  ok(/case 'village': onVillage\(d\); break;/.test(src), "AUDIO.on('village') 갈래가 이어져 있다");
  var man = JSON.parse(read('audio/manifest.json'));
  ok(!(man.sounds || []).some(function (s) { return /^vil_/.test(s.id || ''); }), 'audio/manifest.json 에 vil_ 로 시작하는 파일 소리가 없다 (여기서 만드는 소리와 이름이 겹치지 않는다)');
  /* 소리 표 (V_PARTS · VIL · VIL_ACT) 를 그대로 읽는다 — 값만 있는 칸이라 따로 돌릴 수 있다 */
  var t0 = src.indexOf('var V_PARTS = {'), t1 = src.indexOf('function vilTone('), TAB = null;
  try { TAB = vm.runInNewContext(src.slice(t0, t1) + '\n;({ VIL: VIL, VIL_ACT: VIL_ACT, V_PARTS: V_PARTS });'); } catch (e) { TAB = null; }
  ok(t0 > 0 && t1 > t0 && !!TAB && !!TAB.VIL && !!TAB.VIL_ACT && !!TAB.V_PARTS, 'js/audio.js 의 소리 표 (V_PARTS · VIL · VIL_ACT) 를 읽는다');
  var VIL = (TAB && TAB.VIL) || {}, VACT = (TAB && TAB.VIL_ACT) || {}, VP = (TAB && TAB.V_PARTS) || {};
  ok(Object.keys(VIL).sort().join() === SOUNDS.slice().sort().join(), '소리 표는 딱 열여덟: ' + Object.keys(VIL).join(' '));
  ok(Object.keys(VACT).length >= 14 && Object.keys(VACT).every(function (k) { return Object.prototype.hasOwnProperty.call(VIL, VACT[k]); }), 'VIL_ACT 가 가리키는 소리는 다 표에 있다');
  /* 크기 (rel) 는 귀로 맞춘 값이 아니라 표로 정한 값 — 한 줄만 잘못 고쳐도 걸리게 그대로 적어 둔다 (아래 틀 −15…−26 은 오타 하나를 못 잡는다) */
  var REL = { bite: -17, rustle: -20, tok: -18, 'catch': -18, plip: -19, spark: -17, release: -16, miss: -25, chop: -16, chop_ok: -16, plant: -22, water: -21, harvest: -18, ship: -18, market: -17, birthday: -18, cheer: -17, welcome: -16 };
  ok(Object.keys(REL).sort().join() === SOUNDS.slice().sort().join(), '크기 표 (REL) 도 딱 열여덟');
  Object.keys(REL).forEach(function (k) { ok(!!VIL[k] && VIL[k].rel === REL[k], k + ': rel 이 정한 값 그대로 (' + REL[k] + ')'); });
  Object.keys(VIL).forEach(function (k) {
    var S = VIL[k], bad = [];
    ok(S.dur >= 0.25 && S.dur <= 3.6 && S.rel <= -15 && S.rel >= -26 && S.gap >= 100 && Array.isArray(S.m) && S.m.length >= 1 && S.m.length <= 16, k + ': 길이 · 크기 (rel −15…−26) · min_gap · 붓질 수가 틀 안');
    ok(S.fade == null || (S.fade > 0.03 && S.fade <= S.dur / 2), k + ': fade 는 30 ms 보다 길고 소리의 절반을 넘지 않는다');
    S.m.forEach(function (q, j) {
      if (q[0] === 'n') { if (!(q[1] >= 0 && q[2] > 0 && q[1] + q[2] <= S.dur + 1e-9 && q[3] > 0 && q[3] <= 1.5 && q[4] > 0 && q[5] > q[4])) bad.push(j + ':잡음 값'); return; }
      if (!VP[q[0]]) { bad.push(j + ':모르는 붓 ' + q[0]); return; }
      if (!PENTA[((q[2] % 12) + 12) % 12]) bad.push(j + ':음 ' + q[2]);
      if (!(q[1] >= 0 && q[1] < S.dur && q[3] > 0 && q[3] <= 1.5 && q[4] > 0)) bad.push(j + ':값');
      if (q[5] != null && !(q[5] > 0 && q[6] > 0)) bad.push(j + ':미끄럼');
    });
    ok(bad.length === 0, k + ': 붓질마다 음이 F 펜타토닉 (F G A C D) · 값이 틀 안 — ' + bad.join(' '));
  });

  /* 기본은 꺼짐: 아무것도 만들지도 받지도 않는다 */
  var off = audioEnv();
  off.AUDIO.init({});
  ACTS.forEach(function (a) { off.AUDIO.on('village', { act: a[0], kind: a[1] }); });
  await sleep(20);
  ok(off.AUDIO.state().played.length === 0, '소리 기본 꺼짐: 튼 소리 0');
  ok(off.AUDIO.enabled() === false && off.log.acs.length === 0 && off.log.fetch.length === 0 && off.log.buffers.length === 0 && off.log.started.length === 0,
    '소리 기본 꺼짐: AudioContext 0 · 요청 0 · 버퍼 0 · 재생 0 (지금 ' + [off.log.acs.length, off.log.fetch.length, off.log.buffers.length, off.log.started.length].join(' · ') + ')');
  ok(off.log.warns.length === 0, '꺼진 채 불러도 경고 없음: ' + off.log.warns.join(' | '));

  /* 켬: 목록 한 번 · 소리마다 한 번 굽는다 */
  async function on(sr) {
    var e = audioEnv({ sampleRate: sr });
    e.AUDIO.init({}); e.AUDIO.setEnabled(true, true);
    await sleep(40);
    return e;
  }
  var env = await on(48000), st = env.AUDIO.state();
  ok(st.enabled && st.started && env.log.acs.length === 1 && env.log.fetch.length === 1 && /audio\/manifest\.json/.test(env.log.fetch[0]), '켜면 AudioContext 하나 · 목록 (audio/manifest.json) 한 번');
  var clock = env.log.acs[0], byId = {}, seen = {};
  async function fire(a, k, dt, quiet) {   /* quiet: 울리지 않아야 하는 때 — 잠깐만 지켜본다. 그 밖엔 울릴 때까지 (긴 가락은 쪼개 굽느라 몇 박자 걸린다) */
    var nb = env.log.buffers.length, np = env.AUDIO.state().played.length, ns = env.log.started.length;
    clock.currentTime += dt == null ? 10 : dt; env.AUDIO.on('village', { act: a, kind: k });
    if (quiet) { await tick(); await sleep(15); } else await until(function () { return env.log.started.length > ns; }, 1500);
    await tick();
    return { buf: env.log.buffers.slice(nb), played: env.AUDIO.state().played.slice(np).map(function (x) { return x.id; }), started: env.log.started.length - ns };
  }
  for (var ai = 0; ai < ACTS.length; ai++) {
    var a = ACTS[ai], r = await fire(a[0], a[1]), name = a[0] + (a[1] ? ':' + a[1] : '');
    ok(r.played.length === 1 && /^vil_[a-z_]+$/.test(r.played[0] || '') && r.started === 1, name + ' → 소리 하나 (' + r.played.join(',') + ')');
    var id = r.played[0]; if (!id) continue;
    if (seen[id]) { ok(r.buf.length === 0, name + ' → 이미 구운 ' + id + ' 을 다시 쓴다 (새 버퍼 없음)'); continue; }
    seen[id] = 1;
    ok(r.buf.length === 1, name + ' → ' + id + ' 을 한 번 굽는다');
    if (r.buf.length) byId[id] = r.buf[0];
  }
  ok(Object.keys(byId).sort().join() === SOUNDS.map(function (s) { return 'vil_' + s; }).sort().join(), '굽는 소리는 딱 열여덟 (지금 ' + Object.keys(byId).length + ')');
  ok(env.log.fetch.length === 1, '마을 살이 소리는 파일을 받지 않는다 (요청은 목록 하나뿐 — 지금 ' + env.log.fetch.length + ')');
  var want = { bite: 'vil_bite', 'bite:bug': 'vil_rustle', 'bite:wood': 'vil_tok', 'catch:fish': 'vil_plip', 'catch:bug': 'vil_catch', 'perfect:fish': 'vil_release', 'perfect:bug': 'vil_spark', chop_perfect: 'vil_chop_ok', market: 'vil_market', birthday: 'vil_birthday' };
  async function one(a, k, dt) { return (await fire(a, k, dt)).played.join(); }
  ok(await one('bite', 'fish') === want.bite && await one('bite', 'bug') === want['bite:bug'] && await one('bite', 'fruit') === want['bite:bug'] && await one('bite', 'wood') === want['bite:wood'], '입질은 자리마다 다르다: 낚시 뽀글 · 숲길 톡톡 · 그 밖 바스락');
  ok(await one('catch', 'fish') === want['catch:fish'] && await one('catch', 'bug') === want['catch:bug'] && await one('perfect', 'fish') === want['perfect:fish'] && await one('perfect', 'bug') === want['perfect:bug'], '낚시는 놓아주는 퐁 · 완벽하면 방생 차임 · 그 밖 완벽은 반짝');
  ok(await one('chop', 'wood') === 'vil_chop' && await one('chop_perfect', 'wood') === want.chop_perfect && await one('ship', '') === 'vil_ship' && await one('market', '') === want.market && await one('birthday', '') === want.birthday, '도끼질 · 완벽 목금 · 출하 · 일요 장터 손종 · 생일 가락이 저마다 제 소리');
  Object.keys(byId).forEach(function (id) {
    var b = byId[id], d = b.getChannelData(0), sr = b.sampleRate, pk = 0, nan = 0, i, tail = 0, step = 0;
    for (i = 0; i < d.length; i++) { if (!isFinite(d[i])) nan++; pk = Math.max(pk, Math.abs(d[i])); if (i) step = Math.max(step, Math.abs(d[i] - d[i - 1])); }
    for (i = d.length - Math.round(0.005 * sr); i < d.length; i++) tail = Math.max(tail, Math.abs(d[i]));
    var ar = db(activeRms(d, sr));
    ok(nan === 0, id + ': NaN · 무한대 없음');
    ok(b.numberOfChannels === 1 && b.duration >= 0.25 && b.duration <= 3.6, id + ': 한 채널 · 길이 0.25~3.6 s (지금 ' + b.duration.toFixed(2) + ')');
    ok(Math.abs(d[0]) < 1e-3 && tail < 2e-3, id + ': 처음과 끝이 0 에서 (틱 소리 없음 — 처음 ' + d[0].toExponential(1) + ' · 끝 ' + tail.toExponential(1) + ')');
    ok(db(pk) <= -3 + 0.01 && db(pk) >= -40, id + ': 피크 −3 dBFS 아래 (지금 ' + db(pk).toFixed(1) + ')');
    var S = VIL[id.slice(4)] || {}, want = -20 + S.rel;
    ok(Math.abs(ar - want) <= 0.5, id + ': 소리 나는 구간 RMS = −20 + rel (' + want + ' dB) ± 0.5 (지금 ' + ar.toFixed(2) + ')');
    ok(d.length === Math.ceil(S.dur * sr), id + ': 길이가 표의 dur (' + S.dur + ' s) 그대로');
    ok(step < 0.25, id + ': 표본 사이가 튀지 않는다 (가장 큰 걸음 ' + step.toFixed(3) + ')');
    /* 폰 스피커 (400 Hz 아래를 거의 못 낸다) 에서도 들린다 — 낮은 쿵만으로 된 소리는 폰에서 사라진다 */
    var hi = energy(hp4(d, sr, 400)) / energy(d);
    ok(hi >= 0.55, id + ': 힘의 55 % 넘게가 400 Hz 위 (지금 ' + Math.round(hi * 100) + ' %)');
    /* 울리던 음이 끝에서 뚝 잘리지 않는다: 끝 30 ms 페이드 바로 앞 (20 ms) 이 가장 큰 20 ms 보다 24 dB 넘게 작다 */
    var w20 = Math.round(0.02 * sr), loud = 0;
    for (i = 0; i + w20 <= d.length; i += w20 >> 1) loud = Math.max(loud, winRms(d, i, i + w20));
    var endDb = db(winRms(d, d.length - Math.round(0.05 * sr), d.length - Math.round(0.03 * sr))) - db(loud);
    ok(endDb <= -24, id + ': 끝이 잦아든 뒤에 닫힌다 (끝 페이드 바로 앞이 가장 큰 순간보다 ' + endDb.toFixed(1) + ' dB)');
  });
  /* 가락은 F 펜타토닉 (집 테마 · 문 공명과 같은 음들) */
  ['vil_birthday', 'vil_welcome', 'vil_cheer', 'vil_spark'].forEach(function (id) { if (!byId[id]) return; var bad = offScale(byId[id].getChannelData(0), byId[id].sampleRate); ok(bad.length === 0, id + ': 가락이 F 펜타토닉 (F G A C D) 안 — 벗어난 창 ' + bad.join(' ')); });
  /* 겹침: 같은 소리는 min_gap 안에 다시 울지 않는다 · 지나면 다시 */
  var g1 = await fire('chop', 'wood'), g2 = await fire('chop', 'wood', 0.05, true), g3 = await fire('chop', 'wood', 0.5);
  ok(g1.played.length === 1 && g2.played.length === 0 && g3.played.length === 1, '같은 소리는 min_gap 안에 겹치지 않는다 (도끼질 0.05 s 뒤엔 없음 · 0.5 s 뒤엔 다시)');
  var bd1 = await fire('birthday', ''), bd2 = await fire('birthday', '', 2, true);
  ok(bd1.played.length === 1 && bd2.played.length === 0, '생일 가락은 울리는 동안 다시 시작하지 않는다');
  /* 모르는 act · 이상한 값 */
  var nb0 = env.log.buffers.length, np0 = env.AUDIO.state().played.length, threw = '';
  try {
    clock.currentTime += 10;
    [undefined, null, 5, 'bite', {}, { act: 'nope' }, { act: 5 }, { act: 'constructor' }, { act: '__proto__' }, { act: 'toString', kind: 'valueOf' }, { act: ['bite'] }, { act: 'bite:fish' }].forEach(function (d) { env.AUDIO.on('village', d); });
  } catch (e) { threw = String(e && e.message); }
  await tick();
  ok(!threw && env.log.buffers.length === nb0 && env.AUDIO.state().played.length === np0, '모르는 act · 이상한 값은 조용히 (던지지 않고 · 굽지 않고 · 울리지 않는다) ' + threw);
  clock.currentTime += 10; env.AUDIO.on('village', { act: 'bite', kind: { toString: function () { return 'fish'; } } }); await until(function () { return env.AUDIO.state().played.length > np0; }, 1500);
  ok(env.AUDIO.state().played.slice(np0).map(function (x) { return x.id; }).join() === 'vil_rustle', '모르는 kind 는 그 act 의 기본 소리로 (입질 → 바스락)');
  /* 숨은 탭 */
  env.document.hidden = true; env.document.visibilityState = 'hidden';
  ok((await fire('harvest', '', 10, true)).played.length === 0, '숨은 탭에선 울지 않는다');
  env.document.hidden = false; env.document.visibilityState = 'visible';
  ok((await fire('harvest', '')).played.length === 1, '다시 보이면 운다');
  ok(env.log.warns.length === 0, '켜고 쓰는 동안 경고 없음: ' + env.log.warns.join(' | '));
  /* 끄면 다시 조용 */
  env.AUDIO.setEnabled(false, true);
  ok((await fire('water', '', 10, true)).played.length === 0 && env.AUDIO.enabled() === false, '끈 뒤엔 조용하다');

  /* 늘 같은 소리: 다른 창에서 다시 구워도 표본이 같다 · 다른 표본율 (44.1 kHz) 에서도 규칙 그대로 */
  var env2 = await on(48000), same = true;
  env2.log.acs[0].currentTime += 10; env2.AUDIO.on('village', { act: 'water', kind: '' }); await until(function () { return env2.log.started.length === 1; }, 1500);
  env2.log.acs[0].currentTime += 10; env2.AUDIO.on('village', { act: 'bite', kind: 'bug' }); await until(function () { return env2.log.started.length === 2; }, 1500);
  [['vil_water', 0], ['vil_rustle', 1]].forEach(function (x) {
    var a = byId[x[0]] && byId[x[0]].getChannelData(0), b = env2.log.buffers[x[1]] && env2.log.buffers[x[1]].getChannelData(0);
    if (!a || !b || a.length !== b.length) { same = false; return; }
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) { same = false; break; }
  });
  ok(same, '잡음이 든 소리 (물 주기 · 바스락) 도 다시 구우면 표본이 똑같다 (고정 시드)');
  env2.AUDIO.setEnabled(false, true);
  var env3 = await on(44100), c3 = env3.log.acs[0];
  var LOW = [['birthday', ''], ['chop_perfect', 'wood'], ['bite', 'fish']];
  for (var li = 0; li < LOW.length; li++) {
    var la = LOW[li], lnb = env3.log.buffers.length, lns = env3.log.started.length; c3.currentTime += 10; env3.AUDIO.on('village', { act: la[0], kind: la[1] }); await until(function () { return env3.log.started.length > lns; }, 1500);
    var lb = env3.log.buffers[lnb], ld = lb && lb.getChannelData(0), lpk = 0, lnan = 0;
    if (ld) for (var i = 0; i < ld.length; i++) { if (!isFinite(ld[i])) lnan++; lpk = Math.max(lpk, Math.abs(ld[i])); }
    ok(!!ld && lb.sampleRate === 44100 && lnan === 0 && db(lpk) <= -3 + 0.01 && (la[0] !== 'birthday' || offScale(ld, 44100).length === 0), la[0] + ': 44.1 kHz 에서도 굽는다 (NaN 없음 · 피크 −3 dBFS 아래' + (la[0] === 'birthday' ? ' · 같은 가락' : '') + ')');
  }
  env3.AUDIO.setEnabled(false, true);

  /* 긴 가락 (1 초부터) 은 쪼개 굽는다: 붓질 사이에 숨을 돌려 그 손길의 화면이 먼저 그려진다. 짧은 소리는 그 자리에서 */
  var LONG = Object.keys(VIL).filter(function (k) { return VIL[k].dur >= 1; }).sort();
  ok(LONG.join() === 'birthday,chop_ok,market,release,welcome', '쪼개 굽는 긴 소리 다섯: ' + LONG.join(' '));
  var ce = await on(48000), cc = ce.log.acs[0];
  cc.currentTime += 10; ce.AUDIO.on('village', { act: 'plant', kind: '' }); await micro(40);
  ok(ce.log.buffers.length === 1 && ce.log.started.length === 1, '짧은 소리 (심기) 는 그 자리에서 굽고 바로 운다 — 타이머를 기다리지 않는다');
  cc.currentTime += 10; ce.AUDIO.on('village', { act: 'birthday', kind: '' }); await micro(40);
  ok(ce.log.buffers.length === 1 && ce.log.started.length === 1, '긴 가락 (생일) 은 한 번에 굽지 않는다 — 같은 일감 안에서는 아직 버퍼가 없다');
  ok(await until(function () { return ce.log.started.length === 2; }, 1500) && ce.log.buffers.length === 2, '숨을 돌려 가며 다 구우면 운다 (버퍼 하나 · 재생 하나)');
  cc.currentTime += 1; ce.AUDIO.on('village', { act: 'welcome', kind: '' }); cc.currentTime += 5; ce.AUDIO.on('village', { act: 'welcome', kind: '' });
  ok(await until(function () { return ce.log.started.length === 4; }, 1500) && ce.log.buffers.length === 3, '굽는 동안 또 불러도 한 번만 굽는다 (버퍼 하나 · 재생 둘)');
  ok(ce.log.warns.length === 0, '쪼개 굽는 동안 경고 없음: ' + ce.log.warns.join(' | '));
  ce.AUDIO.setEnabled(false, true);
  /* 숨 돌리는 횟수: 붓질 하나마다가 아니라 VIL_STEP 개마다. 화면이 느린 기기는 쉴 때마다 한 프레임을 기다린다 — 쉬는 횟수가 곧 가락이 늦는 프레임 수다
     (12-16 실제 브라우저 · 초당 11 프레임: 붓질마다 쉬던 때 생일 가락이 1.9 초 뒤에 울렸다) */
  var STEP = +((src.match(/\n  var VIL_STEP = (\d+);/) || [])[1] || 0);
  ok(STEP >= 3 && STEP <= 6, '한 번에 굽는 붓질 수 (VIL_STEP) 는 3~6: ' + STEP);
  var re = await on(48000);
  for (var li = 0; li < LONG.length; li++) {
    var lk = LONG[li], la = Object.keys(VACT).filter(function (x) { return VACT[x] === lk; })[0].split(':'), r0 = re.log.rests, s0 = re.log.started.length;
    re.log.acs[0].currentTime += 10; re.AUDIO.on('village', { act: la[0], kind: la[1] || '' });
    await until(function () { return re.log.started.length > s0; }, 1500);
    var rests = re.log.rests - r0, want = Math.ceil(VIL[lk].m.length / STEP) - 1;
    ok(re.log.started.length === s0 + 1 && rests === want && rests >= 1 && rests <= 3, lk + ': 붓질 ' + VIL[lk].m.length + ' 개를 ' + (rests + 1) + ' 번에 나눠 굽는다 (숨 돌리기 ' + rests + ' 번 · 바라는 것 ' + want + ' 번 · 1~3 번)');
  }
  re.AUDIO.setEnabled(false, true);
  /* 어느 쪽으로 구워도 표본이 같다: 문턱 (VIL_SLICE) 을 바꿔 열여덟을 다 한 번에 · 다 쪼개 구워 본 것과 견준다 */
  var SLICE = 'var VIL_SLICE = 1;';
  ok(src.split(SLICE).length === 2, 'js/audio.js 에 쪼개 굽는 문턱 (' + SLICE + ') 이 한 줄 있다');
  async function bakeAll(lim) {
    var e = audioEnv({ patch: function (t) { return t.replace(SLICE, 'var VIL_SLICE = ' + lim + ';'); } }), out = {};
    e.AUDIO.init({}); e.AUDIO.setEnabled(true, true);
    await sleep(40);
    for (var i = 0; i < SOUNDS.length; i++) {
      var k = SOUNDS[i], a = Object.keys(VACT).filter(function (x) { return VACT[x] === k; })[0].split(':'), nb = e.log.buffers.length, ns = e.log.started.length;
      e.log.acs[0].currentTime += 10; e.AUDIO.on('village', { act: a[0], kind: a[1] || '' });
      if (lim > 9) { await micro(40); if (e.log.started.length !== ns + 1) out.late = (out.late || '') + ' ' + k; }   /* 다 한 번에: 같은 일감 안에서 끝난다 */
      await until(function () { return e.log.started.length > ns; }, 1500);
      out[k] = e.log.buffers[nb];
    }
    e.AUDIO.setEnabled(false, true);
    return out;
  }
  function sameBuf(a, b) {
    var x = a && a.getChannelData(0), y = b && b.getChannelData(0); if (!x || !y || x.length !== y.length) return false;
    for (var i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
    return true;
  }
  var whole = await bakeAll(99), sliced = await bakeAll(0);
  ok(!whole.late, '문턱을 올리면 긴 가락도 그 자리에서 굽는다 (견줄 한 번에 굽기) —' + (whole.late || ''));
  SOUNDS.forEach(function (k) {
    ok(sameBuf(byId['vil_' + k], whole[k]) && sameBuf(byId['vil_' + k], sliced[k]), k + ': 한 번에 구워도 · 쪼개 구워도 표본이 똑같다');
  });
  var oe = await on(48000);
  oe.log.acs[0].currentTime += 10; oe.AUDIO.on('village', { act: 'birthday', kind: '' }); await micro(10); oe.AUDIO.setEnabled(false, true); await sleep(150);
  ok(oe.log.started.length === 0 && oe.log.warns.length === 0, '굽는 도중에 끄면 울리지 않는다 (경고도 없음)');

  /* 누름 한 번에 소리 하나: 채집 · 텃밭 시트 단추는 그 손길이 마을 소리를 내면 탭 소리 (ui_tap) 를 거둔다. 마을 소리가 없으면 탭 소리가 그대로 대답한다 */
  var te = audioEnv({ manifest: man, files: true });
  te.AUDIO.init({}); te.AUDIO.setEnabled(true, true);
  await sleep(60);
  var tclock = te.log.acs[0], clicks = te.listeners.click || [];
  ok(te.AUDIO.state().started && clicks.length === 1 && man.map && man.map.ui && man.map.ui.tap === 'ui_tap', '진짜 목록 (audio/manifest.json) 으로 켠다 · 탭 소리 귀 (click) 하나');
  function btn(id, inside, text) {   /* 가짜 단추: closest 는 제가 든 자리 (inside) 만 안다 */
    var b = { id: id || '', disabled: false, textContent: text || '단추', classList: { contains: function () { return false; } }, getAttribute: function () { return null; },
      closest: function (sel) { var ps = sel.split(',').map(function (x) { return x.trim(); }); if (ps.indexOf('button') >= 0) return b; for (var i = 0; i < ps.length; i++) if (inside.indexOf(ps[i]) >= 0) return {}; return null; } };
    return b;
  }
  async function press(b, act, kind, dt) {   /* 단추를 누른다 (엔진의 click 귀) → 그 단추의 손길이 villFx 를 부른다 (act 가 있으면) → 울린 소리 (탭 · 마을) */
    var np = te.AUDIO.state().played.length; tclock.currentTime += dt == null ? 10 : dt;
    clicks.forEach(function (f) { f({ target: b }); });
    if (act) te.AUDIO.on('village', { act: act, kind: kind || '' });
    await sleep(40);
    return te.AUDIO.state().played.slice(np).map(function (x) { return x.id.replace(/_\d+$/, ''); }).filter(function (id) { return /^(ui_tap|vil_)/.test(id); }).join('+');
  }
  var GS = ['#gather-sheet', 'dialog.sheet'], FS2 = ['#farm-sheet', 'dialog.sheet'], got;
  ok((got = await press(btn('btn-bag', []))) === 'ui_tap', '여느 단추 → 탭 소리 (지금 ' + got + ')');
  ok((got = await press(btn('gather-tap', GS, '찍기!'), 'chop', 'wood')) === 'vil_chop', '찍기! (도끼질) → 도끼질 소리 하나 · 탭 소리 없음 (지금 ' + got + ')');
  ok((got = await press(btn('gather-tap', GS), 'catch', 'fish')) === 'vil_plip', '낚시 잡기 → 퐁 하나 (지금 ' + got + ')');
  ok((got = await press(btn('gather-tap', GS), 'miss', 'fish')) === 'vil_miss', '놓침 → 놓친 소리 하나 (지금 ' + got + ')');
  ok((got = await press(btn('', FS2), 'ship', '')) === 'vil_ship', '출하 → 출하 소리 하나 (지금 ' + got + ')');
  ok((got = await press(btn('', FS2), 'ship', '', 0.1)) === 'ui_tap', '0.1 초 만에 또 출하 (min_gap 안) → 마을 소리가 못 우니 탭 소리가 대답한다 (지금 ' + got + ')');
  ok((got = await press(btn('farm-water-all', FS2))) === 'ui_tap', '한꺼번에 물 주기 · 줄 칸 없음 (마을 소리 없음) → 탭 소리 (지금 ' + got + ')');
  ok((got = await press(btn('farm-water-all', FS2), 'water', '')) === 'vil_water', '한꺼번에 물 주기 → 물 소리 하나 (지금 ' + got + ')');
  ok((got = await press(btn('farm-buy-seed', FS2), 'nope', '')) === 'ui_tap', '시트 단추 + 모르는 act → 탭 소리 (지금 ' + got + ')');
  ok((got = await press(btn('farm-close', FS2, '닫기'))) === '', '시트 닫기 단추는 전처럼 탭 소리 없음 (지금 ' + got + ')');
  ok((got = await press(btn('btn-plot0', ['#scene']), 'water', '')) === 'vil_water' && (got = await press(btn('btn-plot0', ['#scene']))) === '', '장면 안 단추는 전처럼 마을 소리만 · 탭 소리 없음 (지금 ' + got + ')');
  ok((got = await press(btn('cal-next', ['#cal-sheet', 'dialog.sheet']))) === 'ui_tap', '다른 시트 (달력) 단추는 전처럼 탭 소리 (지금 ' + got + ')');
  var BP = ['.bag-plots', '#bag-sheet', 'dialog.sheet'];   /* 살림 시트의 텃밭 칸 (3D 를 못 쓰는 화면): 누르면 gardenAct 가 마을 소리를 낸다 */
  ok((got = await press(btn('', BP, '텃밭 첫째 칸'), 'water', '')) === 'vil_water', '살림 시트 텃밭 칸 · 물 주기 → 물 소리 하나 (지금 ' + got + ')');
  ok((got = await press(btn('', BP, '텃밭 첫째 칸'), 'harvest', '')) === 'vil_harvest', '살림 시트 텃밭 칸 · 거두기 → 거두는 소리 하나 (지금 ' + got + ')');
  ok((got = await press(btn('', BP, '텃밭 첫째 칸'), 'plant', '')) === 'vil_plant', '살림 시트 텃밭 칸 · 심기 → 심는 소리 하나 (지금 ' + got + ')');
  ok((got = await press(btn('', BP, '텃밭 첫째 칸'))) === 'ui_tap', '살림 시트 텃밭 칸 · 오늘은 물을 줬어 (마을 소리 없음) → 탭 소리 (지금 ' + got + ')');
  ok((got = await press(btn('', ['#bag-sheet', 'dialog.sheet'], '선물 받기'))) === 'ui_tap', '살림 시트의 다른 단추는 전처럼 탭 소리 (지금 ' + got + ')');
  ok(te.log.warns.length === 0, '탭 소리 검사 동안 경고 없음: ' + te.log.warns.join(' | '));
  te.AUDIO.setEnabled(false, true);
  await sleep(20);
  var tnp = te.AUDIO.state().played.length; clicks.forEach(function (f) { f({ target: btn('farm-water-all', FS2) }); }); await sleep(30);
  ok(te.AUDIO.state().played.length === tnp, '끈 뒤엔 시트 단추도 조용하다');
  return { env: env };
}

/* ───────────── 2. 진동 무늬 ───────────── */
function hapticsPart() {
  function load(o) {
    o = o || {};
    var calls = [], store = {};
    var sandbox = {
      navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile', vibrate: function (p) { calls.push(p); return true; }, userActivation: { hasBeenActive: o.active !== false } },
      matchMedia: function () { return { matches: o.coarse !== false }; }, document: { visibilityState: o.hidden ? 'hidden' : 'visible' },
      localStorage: { getItem: function (k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; }, setItem: function (k, v) { store[k] = String(v); } }, Date: Date, JSON: JSON
    };
    vm.createContext(sandbox);
    vm.runInContext(read('js/haptics.js') + '\n;this.HAPTICS = HAPTICS;', sandbox, { filename: 'js/haptics.js' });
    return { H: sandbox.HAPTICS, calls: calls };
  }
  var e = load(), P = e.H.PATTERNS;
  var OLD = { tick: 8, tap: 14, jump: 12, land: 8, hit: [40, 30, 40], flip: 24, cut: 16, done: [16, 80, 26], pick: 10, drop: 16, nope: [10, 40, 10] };
  Object.keys(OLD).forEach(function (n) { ok(JSON.stringify(P[n]) === JSON.stringify(OLD[n]), '예전 무늬 ' + n + ' 그대로 (' + JSON.stringify(OLD[n]) + ')'); });
  var NEW = ['bite', 'chop', 'water', 'harvest', 'ship', 'chime', 'party'];
  ok(Object.keys(P).sort().join() === Object.keys(OLD).concat(NEW).sort().join(), '무늬는 예전 열하나 + 마을 살이 일곱');
  NEW.forEach(function (n) {
    var a = Array.isArray(P[n]) ? P[n] : [P[n]], pulses = a.filter(function (v, i) { return i % 2 === 0; }), rests = a.filter(function (v, i) { return i % 2 === 1; }), total = a.reduce(function (s, v) { return s + v; }, 0);
    ok(a.length % 2 === 1 && a.every(function (v) { return typeof v === 'number' && v > 0 && Math.round(v) === v; }), n + ': 양의 정수 ms · 울림으로 끝난다');
    ok(pulses.every(function (v) { return v >= 8 && v <= 40; }), n + ': 한 번 울림 8~40 ms (' + pulses.join(',') + ')');
    ok(pulses.length <= 3 && total <= 250, n + ': 3 번 이하 · 모두 250 ms 이하 (' + pulses.length + '번 · ' + total + ' ms)');
    ok(rests.every(function (v) { return v >= 70; }), n + ': 쉼은 70 ms 이상 (따로 느껴지게 — ' + rests.join(',') + ')');
  });
  ok(e.H.buzz('bite') === true && JSON.stringify(e.calls[0]) === JSON.stringify(P.bite) && e.H.buzz('party') === true && e.H.buzz('없는무늬') === false && e.H.buzz('constructor') === false && e.calls.length === 2, '이름으로 울린다 · 모르는 이름은 조용히');
  e.H.set(false);
  ok(e.H.buzz('party') === false && e.calls.length === 2, '설정에서 끄면 울리지 않는다');
  var cold = load({ active: false }), hid = load({ hidden: true }), desk = load({ coarse: false });
  ok(cold.H.buzz('chime') === false && hid.H.buzz('chime') === false && desk.H.buzz('chime') === false && !cold.calls.length && !hid.calls.length && !desk.calls.length, '한 번도 안 누른 쪽 · 숨은 탭 · 손가락 화면이 없는 기기에선 부르지도 않는다');
  return P;
}

/* ───────────── 3. 이웃 생일 한마디 ───────────── */
function birthdayPart() {
  var NPC = require('../js/npc.js'), FV = require('../js/festival.js');
  var a = npcTestSrc.indexOf('function sentences('), b = npcTestSrc.indexOf('var EIGHT =');
  if (a < 0 || b < a) throw new Error('말투 표지 표 (MARK) 를 tools/test-npc.js 에서 못 찾음');
  var MARK = new Function(npcTestSrc.slice(a, b) + '\nreturn MARK;')();
  ok(Object.keys(MARK).length >= 18 && MARK['흠. (시침)'][1]('흠. 길다.') && !MARK['흠. (시침)'][1]('길어.'), '말투 표지 표를 제대로 읽었다 (' + Object.keys(MARK).length + '개)');
  var EIGHT = NPC.keepers.concat(NPC.residents, ['stylist']);
  ok(typeof NPC.birthday === 'function' && typeof NPC.birthdayVariants === 'function', 'NPC.birthday · NPC.birthdayVariants 가 있다');
  ok(FV.NPC_BDAYS.length === 8 && FV.NPC_BDAYS.map(function (x) { return x.id; }).sort().join() === EIGHT.slice().sort().join(), '생일 표 (js/festival.js) 의 여덟과 같은 여덟');
  var old = {}, fr = read('js/friendship.js'), re = /'((?:[^'\\]|\\.)*)'/g, m;
  EIGHT.forEach(function (id) { NPC.keys(id).forEach(function (k) { NPC.variants(id, k).forEach(function (v) { v.forEach(function (s) { old[s] = id + ' ' + k; }); }); }); });
  while ((m = re.exec(fr))) if (/[가-힣]/.test(m[1]) && !old[m[1]]) old[m[1]] = 'js/friendship.js';
  var seen = {};
  EIGHT.forEach(function (id) {
    var vs = NPC.birthdayVariants(id), r = NPC.roster[id], name = r.name, own = 0;
    ok(Array.isArray(vs) && vs.length >= 2 && vs.length <= 4, name + ': 생일 갈래 2~4 (지금 ' + (vs && vs.length) + ')');
    vs.forEach(function (v, i) {
      var w = name + ' 생일 ' + i, mine = false;
      ok(Array.isArray(v) && v.length >= 1 && v.length <= 2, w + ': 풍선 1~2개');
      ok(v.some(function (s) { return /생일/.test(s); }), w + ": 갈래마다 '생일' 낱말 (생일 전용 줄): " + v.join(' / '));
      v.forEach(function (s) {
        ok(typeof s === 'string' && s === s.trim() && !/ {2}/.test(s) && /^[가-힣0-9 .,…·]+$/.test(s), w + ': 한글 · 숫자 · . , … · 만 (빈칸 · 영문 · 이모지 · ? ! 없음): ' + s);
        ok(/[.…]$/.test(s), w + ': 마침표나 말줄임표로 끝난다: ' + s);
        ok(Array.from(s).length <= 28, w + ': 28자까지 (지금 ' + Array.from(s).length + '): ' + s);
        ok(!PRESS_RX.test(s) && !/선물|축하|뭐 줄|사 와|사 오|들고 와|가져와/.test(s), w + ': 재촉 · 조르는 말 없음 (생일 한마디엔 선물 · 축하라는 낱말 자체를 쓰지 않는다 — 조르는 말이 될 길을 막는다): ' + s);
        ok(!MODEL_RX.test(s), w + ': 모델인 척 없음: ' + s);
        ok(!CLAIM_RX.test(s), w + ': 마음 낱말 없음 (CLAIM_RX ' + ((s.match(CLAIM_RX) || [])[0] || '') + '): ' + s);
        ok(!TAP_BAN.test(s), w + ': 금지 낱말 없음 (TAP_BAN ' + ((s.match(TAP_BAN) || [])[0] || '') + '): ' + s);
        ok(!/다락/.test(s), w + ': 다락 문어 이야기를 하지 않는다: ' + s);
        ok(!/(요|니다)[.!?…]*$/.test(s), w + ': 반말: ' + s);
        if (/먹물|빨판/.test(s)) ok(/octopus|squid|cuttle|dumbo/.test(r.body), w + ': 먹물 · 빨판은 두족류만: ' + s);
        if (/집게/.test(s)) ok(/lobster|crab|hermit/.test(r.body), w + ': 집게는 집게 있는 몸만: ' + s);
        Object.keys(MARK).forEach(function (mk) { if (!MARK[mk][1](s)) return; if (MARK[mk][0] === id) mine = true; else ok(false, w + ': 남의 말투 표지 [' + mk + '] 가 샜다: ' + s); });
        ok(!old[s], w + ': 이미 있는 줄과 같다 (' + old[s] + '): ' + s);
        ok(!seen[s], w + ': 생일 줄끼리 같은 풍선 (' + seen[s] + '): ' + s);
        seen[s] = name;
      });
      if (mine) own++;
    });
    ok(own >= 2, name + ': 제 말투 표지가 든 갈래가 둘 이상 (지금 ' + own + ' / ' + vs.length + ')');
    /* NPC.birthday: line() 과 같은 모양 · 씨앗이 돌면 갈래가 다 나온다 · 같은 씨앗 같은 줄 · 표를 건드리지 못한다 */
    var got = {}, shape = true;
    for (var sd = 0; sd < 12; sd++) { var ln = NPC.birthday(id, sd); if (!ln || ln.id !== id || ln.key !== 'birthday' || ln.by !== 'script' || ln.name !== name || ln.tag !== name + ' · 대본' || JSON.stringify(ln.bubbles) !== JSON.stringify(vs[ln.n])) shape = false; else got[ln.n] = 1; }
    ok(shape && Object.keys(got).length === vs.length, name + ': NPC.birthday 는 대본 이름표 · 대본 그대로 · 씨앗이 돌면 갈래가 다 나온다');
    ok(JSON.stringify(NPC.birthday(id, 5)) === JSON.stringify(NPC.birthday(id, 5)) && !!NPC.birthday(id, 'x') && !!NPC.birthday(id), name + ': 같은 씨앗 같은 줄 · 씨앗이 글이거나 없어도 줄이 나온다');
    var cp = NPC.birthday(id, 0); cp.bubbles[0] = '고침'; ok(NPC.birthday(id, 0).bubbles[0] !== '고침', name + ': 돌려준 풍선을 고쳐도 대본은 그대로');
    ok(NPC.keys(id).indexOf('birthday') < 0 && NPC.line(id, 'birthday') === null, name + ': 열쇠 묶음 (LINES) 엔 생일 열쇠가 없다 — tools/test-npc.js 의 열쇠 계약 그대로');
  });
  ok(NPC.birthday('nobody', 0) === null && NPC.birthdayVariants('nobody').length === 0 && NPC.birthday('constructor', 0) === null, '모르는 이웃은 null');
  var swept = NPC.allText().filter(function (t) { return / birthday \d+\.\d+$/.test(t.where); });
  ok(swept.length === Object.keys(seen).length && swept.every(function (t) { return EIGHT.indexOf(t.npc) >= 0; }), '생일 줄이 allText 에 다 실린다 (tools/test-npc.js 의 글 검사도 같이 받는다)');
  var gs = {};
  ok(NPC.gate(gs, 'cafe', 'birthday', 'd1') === true && NPC.gate(gs, 'cafe', 'birthday', 'd1') === false && (gs.visit = {}, NPC.gate(gs, 'cafe', 'birthday', 'd1')) === false, '생일 한마디는 그날 한 번 (다시 들러도)');
  ok(NPC.gate(gs, 'goods', 'birthday', 'd1') === true && NPC.gate(gs, 'cafe', 'talk', 'd1') === true && NPC.gate(gs, 'cafe', 'birthday', 'd2') === true, '이웃마다 따로 · 평소 말은 막지 않는다 · 다음 날 (다음 해) 다시');
  return { NPC: NPC, EIGHT: EIGHT };
}

/* ───────────── 4. 첫 걸음 완료 연출 · 더 둘러볼 곳 ───────────── */
function tutorialPart() {
  var TUT = require('../js/tutorial.js'), D = '2026-12-16';
  function fresh(done) { var d = {}; (done || []).forEach(function (id) { d[id] = D; }); return { octopus: { name: '뚜루' }, user: { tutorial: { v: 1, done: d } }, trips: [] }; }
  ok(Array.isArray(TUT.CHEER_IDS) && TUT.CHEER_IDS.join() === 'gather,shop,gift' && TUT.IDS.join() === 'pet,walk,yard,meet,gather,shop,gift', '축하하는 걸음은 다섯째~일곱째 (gather · shop · gift) · 걸음 일곱은 그대로');
  var S1 = fresh();
  ['pet', 'walk', 'yard', 'meet'].forEach(function (ev) { var r = TUT.sync(S1, { event: ev, day: D }); ok(r.changed && r.completedNow.join() === ev && r.cheer === null, ev + ': 앞의 네 걸음엔 축하 연출이 없다 (보상은 그대로 ' + (r.reward && r.reward.shells) + ')'); });
  var r5 = TUT.sync(S1, { event: 'gather', day: D }), r5b = TUT.sync(S1, { event: 'gather', day: D });
  ok(r5.changed && r5.cheer && r5.cheer.steps.join() === 'gather' && r5.cheer.all === false && r5.cheer.line === null && r5.reward.shells === 3 && r5.reward.seeds === 1, '다섯째 걸음: cheer { steps: [gather], all: false } · 보상은 예전 그대로 (조개 3 · 씨앗 1)');
  ok(!r5b.changed && !r5b.reward && !r5b.cheer, '같은 걸음을 다시 불러도 축하 · 보상은 한 번뿐');
  var r6 = TUT.sync(S1, { event: 'shop', day: D });
  ok(r6.cheer && r6.cheer.steps.join() === 'shop' && !r6.cheer.all && r6.reward.shells === 3, '여섯째 걸음: cheer { steps: [shop] }');
  var r7 = TUT.sync(S1, { event: 'gift', day: D }), r7b = TUT.sync(S1, { event: 'gift', day: D });
  ok(r7.cheer && r7.cheer.steps.join() === 'gift' && r7.cheer.all === true && r7.cheer.line === TUT.TEXT.allDone && r7.reward.shells === 5 && r7.reward.seeds === 1 && S1.user.tutorial.welcomeDone === true, '일곱째 걸음: cheer.all · 맺는 한 줄 · 보상 그대로 (조개 5 · 씨앗 1)');
  ok(!r7b.changed && !r7b.cheer && !r7b.reward, '다 뗀 뒤엔 다시 축하하지 않는다');
  var S2 = fresh(['pet', 'walk', 'yard', 'meet']); S2.user.gather = { v: 1, day: D, try: { fish: 1 }, got: { a: 1 } }; S2.user.friend = { v: 1, n: { goods: { p: 2, gift: D } } };
  var rAll = TUT.sync(S2, { event: 'shop', day: D, inRoom: 'clothes' });
  ok(rAll.cheer && rAll.cheer.steps.join() === 'gather,shop,gift' && rAll.cheer.all && rAll.reward.shells === 11 && rAll.reward.seeds === 2, '세 걸음이 한꺼번에 끝나도 축하는 한 번에 모아서 (보상 합 조개 11 · 씨앗 2)');
  var S3 = fresh(['pet', 'walk', 'yard', 'meet', 'gather', 'shop', 'gift']); S3.user.tutorial.welcomeDone = false;
  var rOld = TUT.sync(S3, { day: D, event: 'gift' });
  ok(!rOld.changed && !rOld.cheer && !rOld.reward, '일곱이 이미 적힌 옛 저장: 열 때마다 다시 축하하지 않는다');
  var S4 = fresh(['walk', 'yard', 'meet', 'gather', 'shop', 'gift']), rLast = TUT.sync(S4, { day: D, event: 'pet' });
  ok(rLast.changed && rLast.cheer && rLast.cheer.all && rLast.cheer.steps.length === 0 && rLast.cheer.line === TUT.TEXT.allDone && rLast.reward.shells === 2, '순서를 건너뛰어 앞 걸음이 마지막이어도: 다 뗀 순간엔 맺는 한 줄 (걸음 축하는 없음)');
  ok(TUT.sync(null, {}).changed === false && !TUT.sync({ octopus: {} }, {}).cheer, '이름 없는 저장 · 빈 값은 그대로 넘어간다');

  /* 진짜 이웃 장부 (js/friendship.js — S.user.story.friends) 로 넷째 · 일곱째 걸음이 넘어간다.
     12-16 에 고친 것: 예전엔 S.user.friend 만 읽어서, 진짜 저장에선 '이웃 만나기' 에서 멈춰 다섯째~일곱째 연출까지 가지 못했다 */
  var FS = require('../js/friendship.js');
  function real(done) { var S = fresh(done); S.user.shells = 9; S.user.seeds = 2; FS.normalize(S); return S; }
  var R1 = real(['pet', 'walk', 'yard']);
  ok(TUT.sync(R1, { day: D }).changed === false && TUT.view(R1, { day: D }).pillText === '4/7 · 이웃 만나기', '진짜 장부: 말을 걸기 전엔 넷째 걸음에 그대로');
  var tk = FS.talk(R1, 'cafe', D), m1 = TUT.sync(R1, { day: D });
  ok(!!tk && !tk.already && m1.changed && m1.completedNow.join() === 'meet' && m1.cheer === null && m1.reward.shells === 3 && R1.user.friend === undefined, '진짜 장부: 이웃에게 말을 걸면 넷째 걸음이 넘어간다 (S.user.friend 없이)');
  var R2 = real(['pet', 'walk', 'yard', 'meet', 'gather', 'shop']);
  var gf = FS.gift(R2, 'cafe', 'shell', {}, D), m2 = TUT.sync(R2, { day: D });
  ok(!!gf && gf.ok === true && m2.changed && m2.completedNow.join() === 'gift' && !!m2.cheer && m2.cheer.all === true && TUT.view(R2, { day: D }).mode === 'daily', '진짜 장부: 선물을 건네면 일곱째 걸음 + 맺는 연출 → 하루 일거리로');
  var R3 = real(['pet', 'walk', 'yard', 'meet', 'gather', 'shop']), fv = FS.fav(R3, D);
  for (var fi = 0; fv && fi < fv.need; fi++) FS.mark(R3, fv.act, D);
  var cl = FS.claim(R3, D), m3 = TUT.sync(R3, { day: D });
  ok(!!fv && !!cl && cl.ok === true && m3.changed && m3.completedNow.join() === 'gift', '진짜 장부: 부탁의 답례를 받아도 일곱째 걸음이 넘어간다');
  var R4 = real([]); FS.talk(R4, 'goods', D); FS.gift(R4, 'goods', 'shell', {}, D);
  var m4 = TUT.sync(R4, { day: D }), m5 = TUT.sync(R4, { day: D, event: 'pet' });
  ok(m4.changed === false && m5.completedNow.join() === 'pet' && m5.cheer === null, '앞 걸음을 안 뗐으면 장부에 적힌 것만으로 건너뛰지 않는다 (차례대로)');
  var legacy = fresh(['pet', 'walk', 'yard']); legacy.user.friend = { v: 1, n: { cafe: { p: 1, talk: D } } };
  ok(TUT.sync(legacy, { day: D }).completedNow.join() === 'meet', '옛 자리 (S.user.friend) 도 그대로 받는다');
  var broke = fresh(['pet', 'walk', 'yard']); broke.user.story = { friends: { n: { cafe: null, goods: 5, x: 'talk' }, fav: 'paid' } }; broke.user.friend = [1, 2];
  ok(TUT.sync(broke, { day: D }).changed === false, '깨진 장부 칸은 조용히 넘긴다 (던지지 않는다)');

  /* 더 둘러볼 곳: 세는 칸 셋은 그대로 · 아래에 셋 (텃밭 · 나무 · 달력) */
  var ctx0 = { day: D, favor: { whoName: '소금', state: 'pay', targetAction: 'plaza' }, mealToday: true };
  var p0 = TUT.dailyPlan(S1, ctx0), grid = [];
  var FARMS = [null, { ripe: 2, dry: 1, empty: 1, seeds: 3, stock: 4 }, { ripe: 0, dry: 3, empty: 0, seeds: 0, stock: 0 }, { ripe: 0, dry: 0, empty: 2, seeds: 5, stock: 1 }, { ripe: 0, dry: 0, empty: 2, seeds: 0, stock: 0 }, { ripe: 0, dry: 0, empty: 0, seeds: 9, stock: 12 }, { ripe: -3, dry: 'x', empty: null, seeds: 1.9, stock: Infinity }];
  var WOODS = [null, { left: 3, have: 0 }, { left: 1, have: 7 }, { left: 0, have: 0 }, { left: 0, have: 15 }, { left: NaN, have: -1 }];
  var CALS = [null, { bday: '느루', festival: '', market: false, next: null }, { bday: '뱃고동', festival: '', market: true, next: null }, { bday: '', festival: '겨울 등불 축제', market: false, next: null }, { bday: '', festival: '봄맞이 꽃길', market: true, next: null }, { bday: '', festival: '', market: true, next: null },
    { bday: '', festival: '', market: false, next: { name: '몽돌 생일', diff: 42 } }, { bday: '', festival: '', market: false, next: { name: '', diff: 3 } }, { bday: '<b>느루</b> 😀 * {x}', festival: 'a|b', market: 1, next: { name: 'x', diff: 'y' } }, { bday: 5, festival: {}, market: 0, next: 'x' }];
  FARMS.forEach(function (f) { WOODS.forEach(function (w) { CALS.forEach(function (c) { var mo = {}; if (f) mo.farm = f; if (w) mo.wood = w; if (c) mo.cal = c; grid.push(TUT.dailyPlan(S1, Object.assign({}, ctx0, { more: f || w || c ? mo : null }))); }); }); });
  ok(p0.total === 3 && p0.tasks.length === 3 && p0.doneCount === 1 && p0.hasReady === true && p0.tasks.map(function (t) { return t.id; }).join() === 'favor,gather,care', '하루 일거리 셋 (부탁 · 채집 · 돌봄) 과 세는 법은 그대로');
  ok(grid.every(function (p) { return p.total === 3 && p.doneCount === p0.doneCount && JSON.stringify(p.tasks) === JSON.stringify(p0.tasks); }), '더 둘러볼 곳의 형편이 무엇이든 세는 칸 · 세는 수는 바뀌지 않는다 (' + grid.length + ' 갈래)');
  ok(grid.every(function (p) { return Array.isArray(p.more) && p.more.map(function (x) { return x.id + '>' + x.action; }).join() === 'farm>farm,wood>wood,cal>cal'; }), '더 둘러볼 곳은 늘 셋: 마당 텃밭 · 숲길 나무 베기 · 마을 달력 (가는 곳 farm · wood · cal)');
  var texts = {}, shapes = true;
  Object.keys(TUT.TEXT).forEach(function (k) { texts[TUT.TEXT[k]] = 'TEXT.' + k; });
  grid.forEach(function (p) { p.more.forEach(function (x) { if (typeof x.title !== 'string' || typeof x.tag !== 'string' || typeof x.desc !== 'string' || typeof x.go !== 'string' || typeof x.hot !== 'boolean' || typeof x.done !== 'boolean' || !x.title || !x.tag || !x.desc || !x.go) shapes = false; texts[x.title] = x.id + ' title'; texts[x.tag] = x.id + ' tag'; texts[x.desc] = x.id + ' desc'; texts[x.go] = x.id + ' go'; }); });
  ok(shapes, '칸마다 title · tag · desc · go (글) · hot · done (참거짓)');
  Object.keys(texts).forEach(function (t) {
    var w = texts[t] + ': ' + t;
    ok(!CLAIM_RX.test(t) && !TAP_BAN.test(t), '마음 낱말 · 금지 낱말 없음 — ' + w + ' (' + ((t.match(CLAIM_RX) || t.match(TAP_BAN) || [])[0] || '') + ')');
    ok(!PRESS_RX.test(t) && !MODEL_RX.test(t), '재촉 · 모델인 척 없음 — ' + w);
    ok(!BAD_GLYPH.test(t) && !EMOJI_RX.test(t) && /^[가-힣0-9a-zA-Z .,·]+$/.test(t), '기호 · 이모지 없음 — ' + w);
    ok(!/undefined|null|NaN|Infinity|object/.test(t) && !/(요|니다)[.]?$/.test(t), '빈 값이 글로 새지 않는다 · 반말 — ' + w);
    ok(Array.from(t).length <= (/ (tag|go|title)$/.test(texts[t]) || /^TEXT\.(look|over|moreTitle|farmT|farmGo|woodT|woodGo|calT|calGo)$/.test(texts[t]) ? 12 : 60), '길이 (딱지 · 단추 12자 · 설명 60자 까지) — ' + w + ' (' + Array.from(t).length + ')');
  });
  function more(mo) { return TUT.dailyPlan(S1, Object.assign({}, ctx0, { more: mo })).more; }
  var intro = more(null), ripe = more({ farm: FARMS[1], cal: CALS[5] }), dry = more({ farm: FARMS[2] }), full = more({ farm: FARMS[5], wood: WOODS[4] }), bd = more({ cal: CALS[2] }), nx = more({ cal: CALS[6] }), bad = more({ cal: CALS[8], farm: FARMS[6], wood: WOODS[5] });
  ok(intro[0].desc === TUT.TEXT.farmIntro && intro[1].desc === TUT.TEXT.woodIntro && intro[2].desc === TUT.TEXT.calIntro && intro.every(function (x) { return x.tag === TUT.TEXT.look && !x.hot && !x.done; }), '형편을 모르면 소개 글 (딱지: 둘러보기)');
  ok(ripe[0].hot && /거둘 칸 2/.test(ripe[0].tag) && /4개/.test(ripe[0].desc) && /장터/.test(ripe[0].desc), '다 자란 칸이 있으면 그것부터 (강조) · 거둬 둔 작물과 장터 날을 잇는다: ' + ripe[0].desc);
  ok(more({ farm: FARMS[1] })[0].desc === '텃밭 2칸이 다 자랐어 · 거둬 둔 작물 4개' && more({ farm: { ripe: 1 } })[0].desc === '텃밭 1칸이 다 자랐어. 거둔 것은 팔거나 이웃에게 건넬 수 있어', '장터 날이 아니면 장터 말은 없다 · 거둬 둔 것이 없으면 쓸 곳을 알려 준다');
  /* 꽃은 거두면 염료 (선물 · 물들이기 — 팔 수는 없다): 다 자란 칸이 꽃뿐이면 파는 말을 하지 않는다. ripeCrop 을 안 주면 (옛 부름) 다 작물로 본다 */
  var SELL = '. 거둔 것은 팔거나 이웃에게 건넬 수 있어', DYE = '. 꽃은 거두면 염료가 돼';
  ok(more({ farm: { ripe: 2, ripeCrop: 0 } })[0].desc === '텃밭 2칸이 다 자랐어' + DYE, '다 자란 칸이 꽃뿐: ' + more({ farm: { ripe: 2, ripeCrop: 0 } })[0].desc);
  ok(more({ farm: { ripe: 2, ripeCrop: 1 } })[0].desc === '텃밭 2칸이 다 자랐어' + SELL && more({ farm: { ripe: 2, ripeCrop: 2 } })[0].desc === '텃밭 2칸이 다 자랐어' + SELL, '작물 칸이 하나라도 있으면 파는 말을 한다');
  ok(more({ farm: { ripe: 2, ripeCrop: 9 } })[0].desc === '텃밭 2칸이 다 자랐어' + SELL && more({ farm: { ripe: 2, ripeCrop: 'x' } })[0].desc === '텃밭 2칸이 다 자랐어' + SELL && more({ farm: { ripe: 2, ripeCrop: null } })[0].desc === '텃밭 2칸이 다 자랐어' + SELL, '이상한 ripeCrop (넘치는 수 · 글자 · null) 은 작물로 본다 (옛 글 그대로)');
  ok(more({ farm: { ripe: 2, ripeCrop: -1 } })[0].desc === '텃밭 2칸이 다 자랐어' + DYE && more({ farm: { ripe: 2, ripeCrop: 0.4 } })[0].desc === '텃밭 2칸이 다 자랐어' + DYE, '0 아래 · 1 이 안 되는 수는 0 으로 (꽃뿐)');
  ok(more({ farm: { ripe: 1, ripeCrop: 0, stock: 2 } })[0].desc === '텃밭 1칸이 다 자랐어 · 거둬 둔 작물 2개' && more({ farm: { ripe: 0, ripeCrop: 0, dry: 1 } })[0].desc === '텃밭 1칸에 아직 물을 안 줬어', '거둬 둔 작물이 있거나 다 자란 칸이 없으면 ripeCrop 은 글을 바꾸지 않는다');
  ok(dry[0].desc === '텃밭 3칸에 아직 물을 안 줬어' && Object.keys(texts).every(function (t) { return !/[0-9]곳/.test(t); }), '텃밭은 딱지도 글도 칸으로 센다 (한 칸에 두 가지 세는 말 없음): ' + dry[0].desc);
  /* 씨앗 하나가 한 칸: 들어갈 만큼만 말한다 (씨앗 8 · 빈 칸 1 → 1개) */
  ok(more({ farm: { empty: 1, seeds: 8 } })[0].desc === '씨앗 1개를 심을 자리가 있어' && more({ farm: { empty: 5, seeds: 2 } })[0].desc === '씨앗 2개를 심을 자리가 있어' && more({ farm: { empty: 3, seeds: 3 } })[0].tag === '빈 칸 3',
    '심을 자리: 씨앗 수와 빈 칸 수 가운데 작은 쪽 (' + more({ farm: { empty: 1, seeds: 8 } })[0].desc + ')');
  /* 장터 덤은 작물 하나마다 조개 하나 */
  var mkF = more({ farm: FARMS[5], cal: CALS[5] }), mkTexts = [mkF[0].desc, mkF[2].desc, ripe[0].desc];
  ok(mkTexts.every(function (t) { return /조개가 하나씩 더 붙어/.test(t); }) && Object.keys(texts).every(function (t) { return !/하나 더 붙어/.test(t); }), '장터 덤은 하나씩 (작물마다) 이라고 말한다: ' + mkF[2].desc);
  ok(mkF[0].tag === '장터 날' && mkF[0].hot && !mkF[0].done && full[0].done && !full[0].hot, '물은 다 줬어도 팔 것이 있는 장터 날은 마침이 아니다 (딱지 장터 날 · 강조) — 장터 날이 아니면 마침');
  /* 축제 이름은 js/festival.js 의 진짜 이름으로: '○○ 드는 날' 뒤에 또 '날' 을 붙이지 않는다 */
  var FVm = require('../js/festival.js'), fests = [];
  ['2026-12-21', '2027-04-05', '2027-07-20', '2027-10-10'].forEach(function (d) {
    var cal = FVm.calendarFor(S1, d), nm = cal && cal.todayFestival ? cal.todayFestival.name : '';
    fests.push(d + ' ' + nm + ' → ' + (nm ? more({ cal: { bday: '', festival: nm, market: !!(cal && cal.todayMarket), next: null } })[2].desc : '(축제 없음)'));
  });
  ok(fests.every(function (x) { return /날 → [가-힣 ]+날이야( · 일요일 장터도 서)?$/.test(x) && !/날 날/.test(x); }), '축제 날의 달력 칸: ' + fests.join(' | '));
  ok(more({ cal: CALS[3] })[2].desc === '겨울 등불 축제 날이야' && more({ cal: CALS[4] })[2].desc === '봄맞이 꽃길 날이야 · 일요일 장터도 서', "이름이 '날' 로 안 끝나면 '날이야' 를 붙인다");
  ok(/물 줄 칸 3/.test(dry[0].tag) && !dry[0].hot && !dry[0].done, '물 줄 칸: ' + dry[0].tag);
  ok(full[0].done && full[0].tag === TUT.TEXT.over && full[1].done && full[1].tag === TUT.TEXT.over && /15개/.test(full[1].desc), '다 한 칸은 마침 (텃밭 물 · 도끼질)');
  ok(bd[2].hot && bd[2].tag === '뱃고동 생일' && /뱃고동의 생일날/.test(bd[2].desc) && /장터/.test(bd[2].desc), '달력: 생일인 이웃이 먼저 (강조) · 장터 날이면 같이: ' + bd[2].desc);
  ok(nx[2].tag === '42일 뒤' && /몽돌 생일/.test(nx[2].desc) && !nx[2].hot, '달력: 다가오는 날: ' + nx[2].tag + ' · ' + nx[2].desc);
  ok(bad[2].tag === '느루 생일' && /^[가-힣0-9 .·]+$/.test(bad[2].tag + bad[2].desc) && bad[0].tag === TUT.TEXT.over && bad[1].tag === TUT.TEXT.over, '남이 넘긴 이름은 한글 · 숫자만 남기고 · 이상한 수는 0 으로 본다: ' + bad[2].tag);
  var odd = more({ cal: { bday: '  겨울  😀  등불 가나다라마바사아자차카타파하  ', festival: '', market: false } })[2];
  ok(odd.tag === '겨울 등불 가나다라마바사아자차 생일' && !/ {2}| $/.test(odd.tag), '긴 이름은 16자에서 자르고 빈칸을 겹치지 않는다: ' + odd.tag);
  var vDaily = TUT.view(S1, ctx0), vTut = TUT.view(fresh(['pet']), { day: D });
  ok(vDaily.mode === 'daily' && vDaily.pillText === '하루 일거리 · 1/3 · 답례 도착' && vDaily.plan.more.length === 3 && vTut.mode === 'tutorial' && vTut.pillText === '2/7 · 첫 산책 보내기', '위쪽 띠의 글은 예전 그대로 (하루 일거리 · n/3 · 첫 걸음 n/7)');
  var src = read('js/tutorial.js');
  ok(!/Math\.random|Date\.now|new Date|document\.|localStorage/.test(src), 'js/tutorial.js 는 난수 · 시계 · DOM · 저장소를 부르지 않는다');
  return TUT;
}

/* ───────────── 5. js/app.js 연결 · 지켜야 할 것 ───────────── */
async function appPart(P, audio) {
  var app = read('js/app.js'), index = read('index.html');
  function count(s) { return app.split(s).length - 1; }
  /* 이 파일은 js/app.js 를 글로 읽고 몇 함수만 잘라 돌린다 → 문법 오류 (게임이 통째로 안 뜬다) 는 따로 본다. 번역만 하고 돌리지는 않는다 */
  var bad = ''; try { new vm.Script(app, { filename: 'js/app.js' }); } catch (e) { bad = String(e && e.message); }
  ok(!bad, 'js/app.js 는 문법 오류 없이 읽힌다 ' + bad);
  ok(count("toast('씨앗이 없어. 마당 텃밭에서 사거나 주간 선물로 생겨')") === 1, "씨앗 없음 알림 글은 글자 그대로 한 곳 ('씨앗이 없어. 마당 텃밭에서 사거나 주간 선물로 생겨')");
  ['btn-plot', 'gather-sheet', 'gather-tap', 'gather-pin', 'gather-bar-wrap', 'farm-sheet', 'farm-body', 'farm-close', 'farm-water-all', 'farm-harvest-all', 'farm-buy-seed', 'farm-wood-seed', 'farm-expand', 'cal-sheet', 'cal-body', 'quest-pill', 'quest-pill-txt', 'quest-sheet', 'quest-sub', 'quest-list', 'quest-go-row', 'quest-hide', 'quest-close', 'npc-box', 'npc-text', 'npc-tag', 'npc-ev-title', 'toast']
    .forEach(function (id) { ok(app.indexOf("'" + id) >= 0, '예전 DOM id 를 그대로 쓴다: #' + id); });
  ['btn-plot0', 'gather-sheet', 'farm-sheet', 'farm-body', 'cal-sheet', 'cal-body', 'quest-pill', 'quest-sheet', 'quest-list', 'quest-go-row', 'npc-box', 'toast'].forEach(function (id) { ok(index.indexOf('id="' + id + '"') >= 0, 'index.html 에 #' + id + ' 가 있다'); });
  ok(index.indexOf('quest-more') < 0 && count("id: 'quest-more'") === 1 && count("id: 'quest-more-h'") === 1, "새 칸 #quest-more · #quest-more-h 는 js 가 한 번 만든다 (index.html 엔 없다 — 겹치는 id 없음)");
  /* villFx(act, kind, buzz): 글자로 적힌 act · 진동 이름을 다 모아서 진짜 있는지 본다 */
  ok(/function villFx\(act, kind, buzz\) \{\s*if \(window\.AUDIO\) AUDIO\.on\('village', \{ act: act, kind: kind \|\| '' \}\);\s*if \(buzz && window\.HAPTICS\) HAPTICS\.buzz\(buzz\);\s*\}/.test(app), 'villFx 는 AUDIO · HAPTICS 가 있을 때만 부르는 얇은 다리 (둘 다 던지지 않는다)');
  var calls = [], i = 0, at;
  while ((at = app.indexOf('villFx(', i)) >= 0) {
    i = at + 7;
    if (app.slice(at - 9, at) === 'function ') continue;
    var depth = 1, j = i, args = [''], q = '';
    for (; j < app.length && depth > 0; j++) {
      var ch = app[j];
      if (q) { if (ch === q) q = ''; args[args.length - 1] += ch; continue; }
      if (ch === "'" || ch === '"') q = ch;
      if (ch === '(') depth++; else if (ch === ')') { depth--; if (!depth) break; }
      if (ch === ',' && depth === 1) args.push(''); else args[args.length - 1] += ch;
    }
    calls.push(args.map(function (s) { return s.trim(); }));
  }
  function lits(s) { return (s || '').match(/'[^']*'/g) || []; }
  ok(calls.length === 13, 'js/app.js 가 villFx 를 부르는 곳은 열셋 (지금 ' + calls.length + ')');
  var acts = {}, kinds = { '': 1, fish: 1, bug: 1, fruit: 1, wood: 1 }, buzzes = {};
  calls.forEach(function (c) { lits(c[0]).forEach(function (s) { acts[s.slice(1, -1)] = 1; }); lits(c[2]).forEach(function (s) { buzzes[s.slice(1, -1)] = 1; }); lits(c[1]).forEach(function (s) { kinds[s.slice(1, -1)] = 1; }); });
  ok(Object.keys(acts).sort().join() === 'birthday,bite,catch,cheer,chop,chop_perfect,harvest,market,miss,perfect,plant,ship,water,welcome', '부르는 act 열넷: ' + Object.keys(acts).sort().join(' '));
  Object.keys(buzzes).forEach(function (n) { ok(Object.prototype.hasOwnProperty.call(P, n), '부르는 진동 이름이 js/haptics.js 에 있다: ' + n); });
  ok(['bite', 'chop', 'water', 'harvest', 'ship', 'chime', 'party'].every(function (n) { return buzzes[n]; }), '새 진동 무늬 일곱을 다 쓴다 (안 쓰는 무늬 없음): ' + Object.keys(buzzes).sort().join(' '));
  if (audio) {
    var env = audio.env; env.AUDIO.setEnabled(true, true);
    await sleep(40);
    var an = Object.keys(acts), kn = Object.keys(kinds);
    for (var x = 0; x < an.length; x++) for (var y = 0; y < kn.length; y++) {
      var n0 = env.log.started.length; env.log.acs[0].currentTime += 10; env.AUDIO.on('village', { act: an[x], kind: kn[y] });   /* 엔진의 played 기록은 120 개까지만 남아, 재생 수 (가짜 ctx 의 start) 로 센다 */
      ok(await until(function () { return env.log.started.length === n0 + 1; }, 1500), 'js/app.js 가 부르는 act 는 소리가 있다: ' + an[x] + (kn[y] ? ':' + kn[y] : ''));
    }
    env.AUDIO.setEnabled(false, true);
  }
  /* 자리: 소리 · 진동이 붙은 곳 */
  [["villFx('plant', '', 'tick')", 1, '씨앗 심기'], ["villFx('harvest', '', 'harvest')", 2, '거두기 (한 칸 · 한꺼번에)'], ["villFx('water', '', 'water')", 2, '물 주기 (한 칸 · 한꺼번에)'],
    ["villFx('bite', gAct, 'bite')", 1, '입질'], ["villFx(gRes.perfect ? 'chop_perfect' : 'chop', 'wood', gRes.perfect ? 'chime' : 'chop')", 1, '도끼질 · 완벽하면 목금'], ["villFx(gRes.perfect ? 'perfect' : 'catch', gAct, gRes.perfect ? 'chime' : 'pick')", 1, '잡기 · 완벽하면 차임'],
    ["villFx(mkt ? 'market' : 'ship', '', 'ship')", 1, '출하 · 일요 장터'], ["villFx('birthday', '', 'party')", 1, '이웃 생일'], ["villFx(c.all ? 'welcome' : 'cheer', '', c.all ? 'party' : 'done')", 1, '첫 걸음 완료'],
    ["villFx('miss', 'wood')", 1, '빗나간 도끼질 (소리만)'], ["villFx('miss', gAct)", 1, '놓친 채집 (소리만)']]
    .forEach(function (x) { ok(calls.filter(function (c) { return 'villFx(' + c.join(', ') + ')' === x[0]; }).length === x[1], x[2] + ': ' + x[0] + ' × ' + x[1]); });
  ok(calls.filter(function (c) { return /'miss'/.test(c[0]); }).every(function (c) { return c.length === 2; }), '놓친 때는 소리만 (진동 없음)');
  /* 더 둘러볼 곳의 칸에는 살아 있는 단추가 있다 → 마친 칸도 흐리게 (.is-done — css 의 opacity .66) 하지 않는다 */
  var fm0 = app.indexOf('  function tutFillMore(v, list) {'), fm1 = app.indexOf('\n  }\n', fm0), fmBody = fm0 > 0 && fm1 > fm0 ? app.slice(fm0, fm1) : '';
  ok(/quest-card/.test(fmBody) && /tutRunAction\(mk\.action\)/.test(fmBody) && !/is-done/.test(fmBody), "tutFillMore: 단추가 든 칸에 is-done 을 붙이지 않는다 (딱지 '마침' 이 말로 알린다)");
  /* 생일 한마디 분기 */
  var fn = (app.match(/function npcBirthday\(id\) \{[\s\S]*?\n  \}/) || [''])[0], tap = (app.match(/function npcTap\(id\) \{[\s\S]*?\n  \}/) || [''])[0], res = (app.match(/function npcResident\(id\) \{[\s\S]*?\n  \}/) || [''])[0];
  ok(!!fn && /!npcIsBday\(id\)\) return false;/.test(fn) && /trial/.test(fn) && /sceneMode !== '3d'/.test(fn) && /\$\('npc-box'\)/.test(fn), 'npcBirthday: 그날 그 이웃일 때만 · 말할 수 없는 때 (2D · 말상자 없음 · 그려 보기) 는 넘긴다');
  ok(!/userState\(\)|S\.user|localStorage/.test(fn), 'npcBirthday 는 저장 칸을 새로 만들지 않는다 (그날 한 번은 story.daySaid — 예전 칸)');
  npcBirthdayPart(app);   /* 진짜 몸통을 돌려 본다: 그날 한 번 · 말할 수 없는 때 · 제 가게 안 */
  ok(tap.indexOf('npcBirthday(id)') > tap.indexOf('npcNext()') && tap.indexOf('npcBirthday(id)') < tap.indexOf('npcFavor(id)') && tap.indexOf("npcSay(id, 'talk')") > tap.indexOf('npcFavor(id)'), 'npcTap: 넘기기 → 생일 한마디 → 부탁 → 평소 말 차례');
  ok(res.indexOf('npcBirthday(id)') > res.indexOf("key === 'home.first'") && res.indexOf('npcBirthday(id)') < res.indexOf('npcFavor(id)') && res.indexOf('SLEEP_SAY') < res.indexOf('npcBirthday(id)'), 'npcResident: 자는 이웃 · 처음 만남 인사가 먼저 → 생일 한마디 → 부탁');
  ok(count('npcBirthday(id)') === 3, 'npcBirthday 를 부르는 곳은 둘 (npcTap · npcResident)');
  /* js 줄마다 (주석까지) 바람 말 없음 — tools/smoke.js 와 같은 범위: js 의 모든 파일, brain.js · world.js 만 빼고 */
  var wantHits = [];
  fs.readdirSync(path.join(ROOT, 'js')).filter(function (f) { return /\.js$/.test(f) && f !== 'brain.js' && f !== 'world.js'; }).forEach(function (f) {
    read('js/' + f).split('\n').forEach(function (l, n) { if (WANT_RX.test(l)) wantHits.push('js/' + f + ':' + (n + 1) + ': ' + l.trim().slice(0, 50)); });
  });
  ok(wantHits.length === 0, 'js 줄 (주석까지) 에 문어 바람 말 없음' + (wantHits.length ? ' — ' + wantHits.slice(0, 5).join(' | ') : ''));
  /* 첫 걸음 연출 · 더 둘러볼 곳 */
  var cheer = (app.match(/function tutCheer\(res\) \{[\s\S]*?\n  \}/) || [''])[0];
  ok(/!reduced\(\)/.test(cheer) && /p\.animate/.test(cheer), '띠가 통 하는 움직임은 움직임 줄이기에서 뺀다');
  cheerQueuePart(app);
  ok(/else if \(act === 'wood'\) \{\s*openGather\('wood', 'main'\);/.test(app) && /else if \(act === 'farm'\) \{\s*openFarm\(\);/.test(app) && /else if \(act === 'cal'\) \{\s*openCal\(\);/.test(app), '더 둘러볼 곳의 단추가 가는 곳: 텃밭 · 벌목 · 달력');
  var ft = (app.match(/function friendTalk\(id\) \{[\s\S]*?\n  \}/) || [''])[0];
  var fAt = ['if (!r || r.already) return null;', 'save(); frBagRefresh();', 'tutSync();', 'if (r.event)'].map(function (x) { return ft.indexOf(x); });
  ok(fAt.every(function (x) { return x >= 0; }) && fAt[0] < fAt[2] && fAt[1] < fAt[2] && fAt[2] < fAt[3], '말을 건 그 자리에서 첫 걸음을 다시 센다 (friendTalk — 그날 처음 건 말일 때만 · 저장한 뒤 · 추억 장면보다 먼저): ' + fAt.join(' '));
  ok(/more: more \? tutMoreCtx\(\) : null/.test(app) && count('tutCtx(null, true)') === 2, "지금 형편 (tutMoreCtx) 은 시트를 그릴 때만 센다 (띠를 그릴 때마다 세지 않는다)");
  moreCtxPart(app);   /* 진짜 몸통을 진짜 텃밭 · 채집 · 달력 모듈과 돌려 본다 */
  callSitesPart(app);   /* 위 함수들을 부르는 줄도 돌려 본다: 이웃 톡 (npcTap · npcResident) · 일거리 시트 그리기 (tutFillSheet → tutFillMore) */
}

/* js/app.js 의 두 칸 들여쓴 함수 하나를 글에서 잘라 낸다 — 한 줄짜리면 그 줄, 아니면 '  }' 줄까지 */
function cutFn(lines, name) {
  var a = lines.findIndex(function (l) { return l.indexOf('  function ' + name + '(') === 0; });
  if (a < 0) return '';
  var code = lines[a].split('/*')[0];
  if (code.split('{').length === code.split('}').length) return lines[a];
  var b = a + 1; while (b < lines.length && lines[b] !== '  }') b++;
  return b < lines.length ? lines.slice(a, b + 1).join('\n') : '';
}

/* 생일 한마디 분기 (npcBirthday): 진짜 몸통 + 진짜 그날 한 번 칸 (npcGatePass · NPC.gate) + 진짜 달력 (js/festival.js) 을 가짜 말상자에서 돌린다 */
function npcBirthdayPart(app) {
  var NPCb = require('../js/npc.js'), FVb = require('../js/festival.js'), lines = app.split('\n'), IDS = NPCb.keepers.concat(NPCb.residents, ['stylist']);
  var src = ['npcGatePass', 'festDay', 'npcIsBday', 'npcBirthday'].map(function (n) { return cutFn(lines, n); });
  ok(src.every(Boolean), 'npcGatePass · festDay · npcIsBday · npcBirthday 몸통을 잘라 냈다');
  if (!src.every(Boolean)) return;
  var bdays = {};   /* 이웃마다 생일 날 — 달력에서 한 해를 훑는다 */
  for (var t0 = Date.UTC(2026, 11, 16), k = 0; k < 366; k++) { var d = new Date(t0 + k * 864e5).toISOString().slice(0, 10), b = FVb.npcBirthdayOf(d); if (b) bdays[b.id] = d; }
  ok(Object.keys(bdays).sort().join() === IDS.slice().sort().join(), '달력에 이웃 여덟의 생일이 다 있다: ' + Object.keys(bdays).map(function (id) { return id + ' ' + bdays[id].slice(5); }).join(' · '));
  function world(day, story) {
    var w = { day: day, story: story || {}, spoke: [], fx: [], saves: 0, talks: [], trial: false, mode: '3d', hasBox: true, room: { key: null }, speakOk: true };
    var box = { NPCR: NPCb, FV: FVb,
      $: function (id) { return id === 'npc-box' && w.hasBox ? {} : null; }, todayKey: function () { return w.day; }, storyState: function () { return w.story; }, save: function () { w.saves++; },
      friendTalk: function (id) { w.talks.push(id); return 'UP ' + id; },
      friendSpeak: function (id, key, bubbles, up, opts) { if (!w.speakOk) return false; w.spoke.push({ id: id, key: key, bubbles: bubbles, up: up, expr: opts && opts.expr }); return true; },
      villFx: function (a, kd, bz) { w.fx.push([a, kd, bz].join('/')); } };
    ['trial', 'room'].forEach(function (n) { Object.defineProperty(box, n, { get: function () { return w[n]; } }); });
    Object.defineProperty(box, 'sceneMode', { get: function () { return w.mode; } });
    vm.createContext(box);
    vm.runInContext("var npcGateSt = { visit: {}, day: '', daySaid: {} };\n" + src.join('\n'), box);
    w.tap = function (id) { box.__id = id; return vm.runInContext('npcBirthday(__id)', box); };
    return w;
  }
  var D = '2026-12-16', who = FVb.npcBirthdayOf(D).id, want = NPCb.birthday(who, NPCb.hash(D + who) % 60);
  /* ① 생일인 이웃을 그날 처음 누르면: 대본 줄 그대로 · 말 걸기 +1 을 이어 받고 · 생일 가락 · 잔치 진동 한 번 · 그날 칸 저장 */
  var w1 = world(D), r1 = w1.tap(who);
  ok(r1 === true && w1.spoke.length === 1 && w1.spoke[0].id === who && w1.spoke[0].key === 'birthday' && JSON.stringify(w1.spoke[0].bubbles) === JSON.stringify(want.bubbles) && w1.spoke[0].up === 'UP ' + who && w1.spoke[0].expr === 'happy',
    '생일인 이웃 (' + who + ') 의 첫 누름: 대본 줄 그대로 (' + want.bubbles.join(' / ') + ') · 웃는 얼굴 · 말 걸기를 이어 받는다');
  ok(w1.fx.join() === 'birthday//party' && w1.saves === 1 && JSON.stringify(w1.story) === JSON.stringify({ daySaid: { day: D, said: (function () { var o = {}; o[who + ' birthday'] = 1; return o; })() } }), '생일 가락 · 잔치 진동 한 번 · 저장엔 그날 한 번 칸 하나만: ' + JSON.stringify(w1.story));
  /* ② 같은 날 다시 누르면 넘긴다 (부탁 · 평소 말로) — 새로고침한 뒤에도 */
  var r2 = w1.tap(who), w2 = world(D, JSON.parse(JSON.stringify(w1.story))), r2b = w2.tap(who);
  ok(r2 === false && w1.spoke.length === 1 && w1.fx.length === 1 && w1.talks.length === 1, '같은 날 두 번째 누름은 넘긴다 (말 · 소리 · 말 걸기 +1 없음)');
  ok(r2b === false && w2.spoke.length === 0 && w2.fx.length === 0 && w2.talks.length === 0 && w2.saves === 0, '새로고침한 뒤에도 그날은 한 번 (저장된 칸을 읽는다)');
  /* ③ 생일이 아닌 이웃 · 생일이 아닌 날 — 칸을 건드리지 않는다 */
  var other = IDS.filter(function (id) { return id !== who; })[0], w3 = world(D), r3 = w3.tap(other), w3b = world('2026-12-17'), r3b = w3b.tap(who);
  ok(r3 === false && r3b === false && w3.spoke.length + w3b.spoke.length === 0 && w3.talks.length + w3b.talks.length === 0 && w3.saves + w3b.saves === 0 && JSON.stringify(w3.story) === '{}' && JSON.stringify(w3b.story) === '{}', '생일이 아닌 이웃 (' + other + ') · 다음 날: 아무 일도 없다 (칸 · 말 걸기 그대로)');
  /* ④ 말할 수 없는 때 · 제 가게 안: 넘기되 그날 칸을 쓰지 않는다 → 그 뒤 말할 수 있을 때 한마디가 남아 있다 */
  [['그려 보기', function (w) { w.trial = true; }, function (w) { w.trial = false; }], ['2D', function (w) { w.mode = '2d'; }, function (w) { w.mode = '3d'; }], ['말상자 없음', function (w) { w.hasBox = false; }, function (w) { w.hasBox = true; }],
    ['제 가게 안', function (w) { w.room = { key: who }; }, function (w) { w.room = { key: null }; }]].forEach(function (c) {
    var w = world(D); c[1](w); var a = w.tap(who), quiet = a === false && w.spoke.length === 0 && w.fx.length === 0 && w.talks.length === 0 && w.saves === 0 && JSON.stringify(w.story) === '{}';
    c[2](w); var b2 = w.tap(who);
    ok(quiet && b2 === true && w.spoke.length === 1 && w.fx.length === 1, c[0] + ': 넘기고 칸을 쓰지 않는다 → 나중에 (가게 앞 · 3D) 한마디가 그대로 남아 있다');
  });
  var w4 = world(D); w4.room = { key: other }; ok(w4.tap(who) === true, '남의 가게 안에서 (' + other + ' 의 방) 는 막지 않는다 — 제 가게일 때만');
  /* ⑤ 말이 못 떴으면 (friendSpeak 가 아니라고 하면) 가락 · 진동도 없다 */
  var w5 = world(D); w5.speakOk = false; var r5 = w5.tap(who);
  ok(r5 === false && w5.fx.length === 0, '말이 못 떴으면 가락 · 진동도 없다');
  /* ⑥ 여덟 이웃 모두 제 생일에 제 줄 */
  IDS.forEach(function (id) {
    var day = bdays[id], w = world(day), a = w.tap(id), ln = NPCb.birthday(id, NPCb.hash(day + id) % 60);
    ok(a === true && w.spoke.length === 1 && JSON.stringify(w.spoke[0].bubbles) === JSON.stringify(ln.bubbles) && NPCb.birthdayVariants(id).some(function (v) { return JSON.stringify(v) === JSON.stringify(ln.bubbles); }) && w.fx.join() === 'birthday//party', id + ' 의 생일 (' + day.slice(5) + '): ' + ln.bubbles.join(' / '));
  });
}

/* '더 둘러볼 곳' 의 지금 형편 (tutMoreCtx): 진짜 몸통을 진짜 텃밭 (js/garden.js) · 채집 (js/gathering.js) · 달력 (js/festival.js) 과 돌려, 그 답을 TUTORIAL.dailyPlan 에 넣는다.
   세 덩이가 저마다 오류를 삼키고 소개 글로 물러나니 (try), 이름이 틀려도 던지지 않는다 → 여기서 답을 본다 */
function moreCtxPart(app) {
  var GDm = require('../js/garden.js'), GAm = require('../js/gathering.js'), FVm = require('../js/festival.js'), TUTm = require('../js/tutorial.js'), lines = app.split('\n');
  var src = ['tutMoreCtx', 'festDay', 'gDay', 'plotView', 'gardenOpen'].map(function (n) { return cutFn(lines, n); });
  var at = (app.match(/GARDEN_AT = (\[[0-9, ]+\])/) || [])[1];
  ok(src.every(Boolean) && !!at, 'tutMoreCtx · festDay · gDay · plotView · gardenOpen 몸통과 밭이 열리는 날 수 (GARDEN_AT) 를 잘라 냈다');
  if (!src.every(Boolean) || !at) return;
  function run(day, user, days) {
    var S = { octopus: { name: '뚜루', days: new Array(days || 2).fill(day) }, user: user };
    var box = { S: S, GD: GDm, GA: GAm, FV: FVm, userState: function () { return S.user; }, todayKey: function () { return day; }, dyeOf: function () { return null; }, FL_UNKNOWN: '#888' };
    vm.createContext(box);
    vm.runInContext('var GARDEN_AT = ' + at + ';\n' + src.join('\n'), box);
    var before = Object.keys(S.user).sort().join(), o = vm.runInContext('tutMoreCtx()', box);
    return { o: JSON.parse(JSON.stringify(o)), S: S, added: Object.keys(S.user).sort().join() === before ? '' : Object.keys(S.user).filter(function (k2) { return before.split(',').indexOf(k2) < 0; }).join() };
  }
  var BD = '2026-12-16', SUN = '2026-12-20', FE = '2026-12-21';
  function plots(day) { return [{ color: 'red', water: 2, wateredDay: '2026-12-10' }, { color: 'blue', water: 1, wateredDay: day }, { color: 'pink', water: 0, wateredDay: '' }, null, null, null]; }   /* 다 자람 · 오늘 물 줌 · 아직 안 줌 · 빈 칸 */
  /* ① 생일 날 · 밭 셋 (든 날 2일) · 씨앗 4 */
  var a = run(BD, { shells: 5, seeds: 4, garden: plots(BD) });
  ok(JSON.stringify(a.o.farm) === JSON.stringify({ ripe: 1, ripeCrop: 0, dry: 1, empty: 0, seeds: 4, stock: 0 }), '텃밭 형편: 다 자란 칸 1 (꽃 — 작물 0) · 물 안 준 칸 1 · 빈 칸 0 (밭 셋) · 씨앗 4 · 거둬 둔 것 0 — ' + JSON.stringify(a.o.farm));
  ok(a.o.wood && a.o.wood.left === GAm.woodLeft(a.S, BD) && a.o.wood.left > 0 && a.o.wood.have === 0, '나무 형편: 오늘 남은 도끼질 ' + (a.o.wood && a.o.wood.left) + ' · 장작 0');
  ok(a.o.cal && a.o.cal.bday === '느루' && a.o.cal.festival === '' && a.o.cal.market === false && a.o.cal.next && a.o.cal.next.diff > 0 && typeof a.o.cal.next.name === 'string', '달력 형편 (12-16): 느루 생일 · 다음 일 ' + JSON.stringify(a.o.cal && a.o.cal.next));
  ok(/^(farm,gather|gather,farm|farm|gather|)$/.test(a.added), '저장에 새 칸을 만들지 않는다 (텃밭 · 채집 장부의 기본 칸만 — 두 모듈이 스스로 만든다): ' + (a.added || '없음'));
  /* ② 밭이 여섯 (든 날 30일) · 빈 칸 셋 · 장작 · 거둬 둔 작물 */
  var S2u = { shells: 5, seeds: 1, garden: plots(SUN) }; GDm.book({ user: S2u }).crops[GDm.CROPS[0].id] = 3; GAm.chop({ user: S2u }, { day: SUN, got: true, perfect: true });
  var b = run(SUN, S2u, 30);
  if (!a.o.farm || !a.o.wood || !a.o.cal || !b.o.farm || !b.o.wood || !b.o.cal) { ok(false, '텃밭 · 나무 · 달력 형편이 다 나와야 한다 (하나라도 빠지면 그 칸은 소개 글로 물러난다): ' + JSON.stringify([a.o, b.o])); return; }
  ok(b.o.farm.empty === 3 && b.o.farm.stock === 3 && b.o.farm.seeds === 1, '밭 여섯 · 거둬 둔 작물 3: 빈 칸 3 · stock 3 — ' + JSON.stringify(b.o.farm));
  ok(b.o.wood.have === 2 && b.o.wood.have === GAm.woodCount(b.S) && b.o.wood.left === a.o.wood.left - 1 && b.o.wood.left === GAm.woodLeft(b.S, SUN), '완벽한 도끼질 한 번 뒤: 장작 ' + b.o.wood.have + ' · 남은 ' + b.o.wood.left);
  ok(b.o.cal.market === true && b.o.cal.bday === '' && b.o.cal.festival === '', '달력 형편 (12-20 일요일): 장터');
  /* ③ 축제 날 */
  var c = run(FE, { shells: 5, seeds: 0, garden: [null, null, null] });
  ok(c.o.cal.festival === '등불 드는 날' && c.o.cal.market === false && c.o.farm.empty === 3 && c.o.farm.seeds === 0, '달력 형편 (12-21): ' + c.o.cal.festival);
  /* ③-2 다 자란 작물 칸 (진짜 makeCropPlot) 은 따로 센다 — 꽃과 섞여 있어도 */
  var cropPlot = GDm.makeCropPlot(GDm.CROPS[0].id); cropPlot.water = cropPlot.need; cropPlot.wateredDay = '2026-12-10';
  var d = run(BD, { shells: 5, seeds: 0, garden: [cropPlot, { color: 'red', water: 2, wateredDay: '2026-12-10' }, null] });
  ok(JSON.stringify(d.o.farm) === JSON.stringify({ ripe: 2, ripeCrop: 1, dry: 0, empty: 1, seeds: 0, stock: 0 }), '다 자란 작물 1 · 꽃 1: ' + JSON.stringify(d.o.farm));
  /* ④ 그 답을 그대로 하루 일거리에 넣으면 — 칸 셋이 지금 형편을 말한다 */
  var St = { octopus: { name: '뚜루' }, user: { tutorial: { v: 1, done: {}, welcomeDone: true } } };
  function cards(o) { return TUTm.dailyPlan(St, Object.assign({ day: BD, view: 'attic' }, { more: o })).more.map(function (m) { return m.tag + ' | ' + m.desc; }); }
  var ca = cards(a.o), cb = cards(b.o), cc = cards(c.o), cd = cards(d.o);
  ok(cd[0] === '거둘 칸 2 | 텃밭 2칸이 다 자랐어. 거둔 것은 팔거나 이웃에게 건넬 수 있어', '작물이 섞여 자랐으면 파는 말이 있다: ' + cd[0]);
  ok(ca[0] === '거둘 칸 1 | 텃밭 1칸이 다 자랐어. 꽃은 거두면 염료가 돼' && /생일/.test(ca[2]) && /느루/.test(ca[2]), '생일 날의 칸 (다 자란 것이 꽃뿐 — 파는 말이 없다): ' + ca.join(' ‖ '));
  ok(/^거둘 칸 1 \| 텃밭 1칸이 다 자랐어 · 거둬 둔 작물 3개는 장터 날이라 조개가 하나씩 더 붙어$/.test(cb[0]) && cb[1] === b.o.wood.left + '번 남음 | 나이테에 맞춰 누르면 장작이 생겨 · 가진 장작 2개' && /^장터 날 \|/.test(cb[2]), '일요일의 칸: ' + cb.join(' ‖ '));
  ok(/^축제 날 \| 등불 드는 날이야$/.test(cc[2]) && /씨앗/.test(cc[0]), '축제 날의 칸: ' + cc.join(' ‖ '));
}

/* 부르는 줄: 위에서 몸통을 돌려 본 함수들 (npcBirthday · tutFillMore) 이 게임에 이어진 자리.
   글자 차례만 보면 '답을 안 쓰는 부름' · '안 부름' · '부를 때마다 칸을 또 만듦' 을 못 잡는다 → 진짜 npcTap · npcResident · h · tutFillSheet · tutFillMore 를 가짜 화면에서 돌린다 */
function callSitesPart(app) {
  var lines = app.split('\n');
  /* ① 이웃 톡: 생일 한마디가 떴으면 그 톡은 거기서 끝난다 (부탁 · 여느 말이 그 위를 덮지 않는다 — 덮으면 그날 한 번뿐인 줄이 사라진다) */
  var tapSrc = ['npcTap', 'npcResident'].map(function (n) { return cutFn(lines, n); });
  ok(tapSrc.every(Boolean), 'npcTap · npcResident 몸통을 잘라 냈다');
  if (tapSrc.every(Boolean)) {
    var tapWorld = function (bday) {
      var w = { log: [] };
      var box = { NPCR: { residentKey: function () { return 'home.day'; }, SLEEP_SAY: 'zz' }, sceneMode: '3d', npcNow: null,
        npcNext: function () { w.log.push('next'); }, npcBirthday: function () { w.log.push('bday'); return bday; }, npcFavor: function () { w.log.push('favor'); return null; },
        npcSay: function (id, key) { w.log.push('say ' + key); }, save: function () { w.log.push('save'); }, userState: function () { return {}; }, todayKey: function () { return '2026-12-16'; }, hourNow: function () { return 12; }, toast: function () {} };
      vm.createContext(box); vm.runInContext(tapSrc.join('\n'), box);
      w.run = function (fn, id) { box.__id = id; return vm.runInContext(fn + '(__id)', box); };
      return w;
    };
    var ta = tapWorld(true), ra = ta.run('npcTap', 'goods'), tb = tapWorld(false), rb = tb.run('npcTap', 'goods');
    ok(ra === 'say' && ta.log.join() === 'bday', '가게 이웃 톡 · 생일 한마디가 떴다 → 거기서 끝 (부탁 · 여느 말 없음): ' + ta.log.join());
    ok(rb === 'say' && tb.log.join() === 'bday,favor,save,say talk', '가게 이웃 톡 · 생일 한마디가 없다 → 전처럼 부탁 살피고 여느 말: ' + tb.log.join());
    var tc = tapWorld(true), rc = tc.run('npcResident', 'sleep-1'), td = tapWorld(false), rd = td.run('npcResident', 'sleep-1');
    ok(rc === 'say' && tc.log.filter(function (x) { return x !== 'save'; }).join() === 'bday', '집 이웃 톡 · 생일 한마디가 떴다 → 거기서 끝: ' + tc.log.join());
    ok(rd === 'say' && td.log.join() === 'bday,favor,save,say home.day', '집 이웃 톡 · 생일 한마디가 없다 → 전처럼 부탁 살피고 그 시간의 말: ' + td.log.join());
  }
  /* ② 일거리 시트: tutFillSheet 가 '더 둘러볼 곳' 세 칸을 진짜로 그린다 (진짜 h() · 진짜 TUTORIAL · 작은 가짜 DOM) */
  var TUTm = require('../js/tutorial.js'), drawSrc = ['h', 'tutFillSheet', 'tutFillMore'].map(function (n) { return cutFn(lines, n); });
  ok(drawSrc.every(Boolean), 'h · tutFillSheet · tutFillMore 몸통을 잘라 냈다');
  if (!drawSrc.every(Boolean)) return;
  function El(tag) { this.tag = tag; this.kids = []; this.attrs = {}; this.on = {}; this.className = ''; this.hidden = false; this.parentNode = null; this._t = ''; }
  El.prototype.appendChild = function (c) { c.parentNode = this; this.kids.push(c); return c; };
  El.prototype.insertBefore = function (c, ref) { c.parentNode = this; var i = ref ? this.kids.indexOf(ref) : -1; if (i < 0) this.kids.push(c); else this.kids.splice(i, 0, c); return c; };
  El.prototype.setAttribute = function (k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); };
  El.prototype.addEventListener = function (n, f) { this.on[n] = f; };
  Object.defineProperty(El.prototype, 'textContent', { get: function () { return this._t + this.kids.map(function (k) { return k.textContent; }).join(''); }, set: function (v) { this.kids = []; this._t = String(v); } });
  Object.defineProperty(El.prototype, 'nextSibling', { get: function () { var p = this.parentNode, i = p ? p.kids.indexOf(this) : -1; return p && i >= 0 ? p.kids[i + 1] || null : null; } });
  function all(el, f, out) { out = out || []; el.kids.forEach(function (k) { if (f(k)) out.push(k); all(k, f, out); }); return out; }
  function isMore(k) { return k.id === 'quest-more'; }
  function sheet() {
    var root = new El('dialog'), ids = {}, went = [];
    ['quest-sub', 'quest-list', 'quest-go-row', 'quest-hide'].forEach(function (id) { var e = new El('div'); e.id = id; root.appendChild(e); ids[id] = e; });
    var box = { TUTORIAL: TUTm, document: { createElement: function (t) { return new El(t); }, createTextNode: function (t) { var e = new El('#text'); e._t = String(t); return e; } },
      $: function (id) { return ids[id] || all(root, function (k) { return k.id === id; })[0] || null; }, sceneView: function () { return 'yard'; }, tutRunAction: function (a) { went.push(a); } };
    vm.createContext(box); vm.runInContext(drawSrc.join('\n'), box);
    return { root: root, went: went, fill: function (v) { box.__v = v; vm.runInContext('tutFillSheet(__v)', box); } };
  }
  var D = '2026-12-16', Sd = { octopus: { name: '뚜루' }, user: { tutorial: { v: 1, done: {}, welcomeDone: true } } };
  TUTm.IDS.forEach(function (id) { Sd.user.tutorial.done[id] = D; });
  var sh = sheet(), err = '';
  try { sh.fill(TUTm.view(Sd, { day: D, view: 'yard', more: { wood: { left: 2, have: 0 } } })); } catch (e) { err = String(e && e.message); }
  ok(!err, '하루 일거리 시트를 그리다 던지지 않는다 ' + err);
  var more = all(sh.root, isMore)[0], cards = more ? all(more, function (k) { return k.tag === 'li'; }) : [], btns = more ? all(more, function (k) { return k.tag === 'button'; }) : [];
  btns.forEach(function (b) { if (b.on.click) b.on.click(); });
  ok(!!more && !more.hidden && cards.length === 3 && btns.length === 3 && sh.went.join() === 'farm,wood,cal' && /2번 남음/.test(more.textContent) && all(sh.root, isMore).length === 1, "하루 일거리 아래 '더 둘러볼 곳' 세 칸이 그려지고 단추마다 제 곳으로 간다: " + sh.went.join());
  ok(cards.every(function (c) { return !/is-done/.test(c.className + ' ' + (c.attrs['class'] || '')); }), '그려진 칸에 is-done 이 없다 (단추가 흐려지지 않는다)');
  ok((all(sh.root, function (k) { return k.id === 'quest-go-row'; })[0] || { kids: [] }).kids.length >= 5, '전부터 있던 아래 단추 줄도 그대로 그려진다');
  try { sh.fill(TUTm.view(Sd, { day: D, view: 'yard', more: null })); } catch (e2) { err = String(e2 && e2.message); }
  ok(!err && all(sh.root, isMore).length === 1, '다시 그려도 #quest-more 는 하나 (같은 id 가 둘이 되지 않는다) ' + err);
  var S0 = { octopus: { name: '뚜루' }, user: { tutorial: { v: 1, done: {} } } }, sh0 = sheet();
  try { sh0.fill(TUTm.view(S0, { day: D, view: 'attic' })); } catch (e3) { err = String(e3 && e3.message); }
  ok(!err && all(sh0.root, isMore).length === 0, '첫 걸음 동안 (안내 중) 에는 그 칸이 없다 ' + err);
}

/* 완료 연출의 알림 줄 서기 (tutCheer): js/app.js 의 진짜 함수 몸통을 잘라 가짜 시계 · 가짜 알림 칸에서 돌린다.
   알림 칸은 하나라 새 알림이 앞의 것을 덮는다 (app.js toast) — 보상 줄은 그 일의 알림 ('잡았어' · 선물 알림) 에 덮이니 그 알림이 지난 뒤 다시,
   일곱을 다 마친 한 줄은 그 뒤에. 줄마다 제 시간만큼 떠 있어야 한다 (뒤 줄이 앞 줄을 바로 덮지 않는다) */
function cheerQueuePart(app) {
  var lines = app.split('\n'), a = lines.findIndex(function (l) { return l.indexOf('  var tutCheerQ = [], tutCheerT = 0;') === 0; }), b = a + 1;
  while (a >= 0 && b < lines.length && lines[b] !== '  }') b++;
  var src = a >= 0 && b < lines.length ? lines.slice(a, b + 1).join('\n') : '';
  ok(/function tutCheer\(res\)/.test(src), 'tutCheer 몸통을 잘라 냈다');
  if (!src) return;
  var R = '환영 꾸러미로 조개 5개와 씨앗 1개를 얻었어', ALL = '첫 걸음 일곱을 다 뗐어 · 이제 위쪽 띠에서 하루 일거리를 볼 수 있어', ACT = '모아에게 씨앗 · 사이 +2';
  function world() {
    var w = { now: 0, timers: [], seq: 0, shown: [], fx: [], el: { textContent: '', up: false, since: 0 } }, hide = 0;
    w.el.classList = { contains: function (c) { return c === 'show' && w.el.up; } };
    function setT(fn, ms) { var id = ++w.seq; w.timers.push({ id: id, at: w.now + Math.max(0, ms | 0), fn: fn }); return id; }
    function clearT(id) { w.timers = w.timers.filter(function (t) { return t.id !== id; }); }
    w.advance = function (to) {
      for (;;) { var nx = null; w.timers.forEach(function (t) { if (t.at <= to && (!nx || t.at < nx.at || (t.at === nx.at && t.id < nx.id))) nx = t; }); if (!nx) break; w.now = nx.at; clearT(nx.id); nx.fn(); }
      w.now = to;
    };
    w.toast = function (msg, by) {   /* 한 칸: 새 알림이 덮는다. 떠 있는 시간은 글 길이대로 (13자까지 2.5 s · 넘으면 1 s + 글자 수 / 9 s) */
      var n = Array.from(msg).length, last = w.shown[w.shown.length - 1];
      if (last && w.el.up) last.cut = w.now - last.at;   /* 앞의 알림이 덮였다 — 떠 있던 시간 */
      w.shown.push({ at: w.now, msg: msg, by: by, ms: n <= 13 ? 2500 : Math.round(1000 + n * 1000 / 9), cut: null });
      w.el.textContent = msg; w.el.up = true; clearT(hide); hide = setT(function () { w.el.up = false; }, w.shown[w.shown.length - 1].ms);
    };
    w.box = { setTimeout: setT, clearTimeout: clearT, $: function (id) { return id === 'toast' ? w.el : null; }, reduced: function () { return true; },
      villFx: function (act, kind, buzz) { w.fx.push(act + '/' + buzz); }, octToast: function (m) { w.toast(m, 'cheer'); } };
    vm.createContext(w.box); vm.runInContext(src, w.box);
    w.cheer = function (res) { w.box.res = res; vm.runInContext('tutCheer(res)', w.box); };
    w.by = function (who) { return w.shown.filter(function (s) { return s.by === who; }); };
    w.left = function () { return vm.runInContext('tutCheerQ.length', w.box); };
    return w;
  }
  /* ① 일곱째 걸음 (선물): 보상 알림 → 같은 순간 선물 알림이 덮음 → 선물 알림이 지난 뒤 보상 줄 다시 → 그 뒤 마침 줄 */
  var w1 = world(); w1.toast(R, 'sync'); w1.cheer({ reward: { msg: R }, cheer: { steps: ['gift'], all: true, line: ALL } }); w1.toast(ACT, 'act'); w1.advance(60000);
  var c1 = w1.by('cheer');
  ok(w1.fx.join() === 'welcome/party', '일곱을 다 마친 순간: 환영 가락 + 잔치 진동 (' + w1.fx.join() + ')');
  ok(c1.length === 2 && c1[0].msg === R && c1[1].msg === ALL, '덮인 보상 줄을 다시 띄우고 그 뒤에 마침 줄 (' + c1.map(function (s) { return s.at; }).join(' → ') + ' ms)');
  ok(c1.length === 2 && c1[0].at >= w1.by('act')[0].ms && c1[0].cut === null && c1[1].at >= c1[0].at + c1[0].ms && c1[1].cut === null, '선물 알림 · 보상 줄 · 마침 줄이 저마다 제 시간만큼 떠 있다 (서로 덮지 않는다)');
  ok(w1.left() === 0 && w1.timers.length === 0, '줄을 다 띄우면 기다리던 것이 남지 않는다');
  /* ② 보상 알림이 안 덮이고 그대로 떠 있었으면 다시 띄우지 않는다 (같은 줄 두 번 없음) */
  var w2 = world(); w2.toast(R, 'sync'); w2.cheer({ reward: { msg: R }, cheer: { steps: ['gift'], all: true, line: ALL } }); w2.advance(60000);
  var c2 = w2.by('cheer');
  ok(c2.length === 1 && c2[0].msg === ALL && c2[0].at >= w2.by('sync')[0].ms && w2.by('sync')[0].cut === null, '보상 알림이 그대로 떠 있었으면 다시 안 띄운다 — 마침 줄만 그 뒤에');
  /* ③ 다섯째 · 여섯째 걸음: 짧은 가락 + 완성 진동, 덮인 보상 줄만 다시 (마침 줄 없음) */
  var w3 = world(); w3.toast('조개 3개와 씨앗 1개를 얻었어', 'sync'); w3.cheer({ reward: { msg: '조개 3개와 씨앗 1개를 얻었어' }, cheer: { steps: ['gather'], all: false, line: null } }); w3.toast('전갱이 잡았어', 'act'); w3.advance(60000);
  ok(w3.fx.join() === 'cheer/done' && w3.by('cheer').length === 1 && w3.by('cheer')[0].msg === '조개 3개와 씨앗 1개를 얻었어' && w3.by('cheer')[0].at >= 2500, '다섯째 걸음: 짧은 가락 · 덮인 보상 줄만 다시 (' + w3.fx.join() + ')');
  /* ④ 축하할 것이 없으면 아무 일도 없다 */
  var w4 = world(); w4.cheer({ reward: { msg: R }, cheer: null }); w4.cheer(null); w4.advance(5000);
  ok(w4.fx.length === 0 && w4.shown.length === 0 && w4.timers.length === 0, 'cheer 가 없으면 소리 · 알림 · 기다림 없음');
  /* ⑤ 알림이 16초 넘게 이어져도 (계속 심고 물 주는 중): 기다리다 보상 줄을 띄운 뒤, 마침 줄은 제 차례를 처음부터 다시 기다린다 (0.6초 만에 덮지 않는다) */
  var w5 = world(); w5.toast(R, 'sync'); w5.cheer({ reward: { msg: R }, cheer: { steps: ['gift'], all: true, line: ALL } }); w5.toast(ACT, 'act');
  for (var t = 2000; t <= 18000; t += 2000) { w5.advance(t); w5.toast('씨앗을 심었어', 'player'); }
  w5.advance(90000);
  var c5 = w5.by('cheer');
  ok(c5.length === 2 && c5[0].msg === R && c5[1].msg === ALL && c5[1].at - c5[0].at >= 2000 && c5[1].cut === null && w5.left() === 0 && w5.timers.length === 0, '알림이 오래 이어져도 두 줄이 차례로 뜬다 (' + c5.map(function (s) { return s.at; }).join(' → ') + ' ms)');

  /* 입장 화면 (js/intro.js) 이 떠 있는 동안 마친 걸음 — 옛 기록은 켜자마자 일곱째 걸음을 마치기도 한다 — 은 걷힌 뒤에 알리고 축하한다 (tutFanfare) */
  var fa = lines.findIndex(function (l) { return l.indexOf('  function tutIntroWait() {') === 0; }), fb = lines.findIndex(function (l) { return l.indexOf('  function tutFanfare(res) {') === 0; });
  while (fb >= 0 && fb < lines.length && lines[fb] !== '  }') fb++;
  var upLine = lines.filter(function (l) { return l.indexOf('  function introUp() {') === 0; });   /* 한 줄짜리 — 하늘 · 타이틀 */
  var fsrc = fa >= 0 && fb > fa && fb < lines.length && upLine.length === 1 ? upLine[0] + '\n' + lines.slice(fa, fb + 1).join('\n') : '';
  ok(/function tutIntroWait\(\)/.test(fsrc) && /function tutIntroWatch\(\)/.test(fsrc) && /function tutFanfare\(res\)/.test(fsrc) && /function introUp\(\) \{ return [^\n]*'sky', 'title'[^\n]*\}$/m.test(fsrc) && fb < a, 'introUp · tutIntroWait · tutIntroWatch · tutFanfare 몸통을 잘라 냈다');
  /* 위쪽 띠: tutRender 가 입장 화면 탓에 숨겼으면 지켜보기를 건다 (안 그러면 입장한 뒤 다른 일이 생길 때까지 숨어 있다) */
  var tr0 = app.indexOf('  function tutRender() {'), tr1 = app.indexOf('\n  }\n', tr0), trBody = tr0 > 0 && tr1 > tr0 ? app.slice(tr0, tr1) : '';
  ok(/if \(!ok\) \{[^}]*p\.hidden = true;[^}]*if \(introUp\(\)\) tutIntroWatch\(\);[^}]*return;\s*\}/.test(trBody), 'tutRender: 입장 화면 때문에 띠를 숨겼으면 걷힐 때 다시 그리게 건다');
  ok(app.split('tutFanfare(res);').length === 2 && app.split('octToast(res.reward.msg)').length === 2 && /octToast\(res\.reward\.msg\);\n\s*tutCheer\(res\);/.test(fsrc), '보상 알림 · 연출은 tutFanfare 한 길로만 나간다 (tutSync 가 한 번 부른다)');
  if (!fsrc) return;
  function world2(intro) {   /* intro: { phase, enabled, on } — on = :root 의 intro-on */
    var w = world(); w.renders = []; w.intro = intro;
    w.box.window = { get INTRO() { return w.intro ? { phase: w.intro.phase, enabled: w.intro.enabled } : undefined; } };
    Object.defineProperty(w.box, 'INTRO', { get: function () { return w.box.window.INTRO; } });
    w.box.document = { documentElement: { classList: { contains: function (c) { return c === 'intro-on' && !!(w.intro && w.intro.on); } } } };
    w.box.setInterval = function (fn, ms) { var id = w.box.setTimeout(function tickI() { w.box.__iv[id] = w.box.setTimeout(tickI, ms); fn(); }, ms); w.box.__iv[id] = id; return id; };
    w.box.clearInterval = function (id) { w.box.clearTimeout(w.box.__iv[id]); delete w.box.__iv[id]; };
    w.box.__iv = {};
    w.box.tutRender = function () { w.renders.push(w.now); };
    vm.runInContext(fsrc, w.box);
    w.fanfare = function (res) { w.box.res = res; vm.runInContext('tutFanfare(res)', w.box); };
    w.watch = function () { vm.runInContext('tutIntroWatch()', w.box); };
    return w;
  }
  var GIFT = { reward: { msg: R }, cheer: { steps: ['gift'], all: true, line: ALL } };
  /* ⑥ 켜자마자 (INTRO.start 앞) → 하늘 → 타이틀에서 12초 → 걷히는 중 → 끝 */
  var w6 = world2({ phase: 'off', enabled: true, on: true }); w6.fanfare(GIFT);
  w6.advance(200); w6.intro.phase = 'sky'; w6.advance(3200); w6.intro.phase = 'title'; w6.advance(15000);
  var quiet6 = w6.shown.length === 0 && w6.fx.length === 0 && w6.renders.length === 0;
  w6.intro.phase = 'out'; w6.intro.on = false; w6.advance(15700);
  quiet6 = quiet6 && w6.shown.length === 0 && w6.fx.length === 0;
  w6.intro.phase = 'done'; w6.advance(90000);
  ok(quiet6, '입장 화면이 떠 있는 동안 (뜨기 직전 · 하늘 · 타이틀 · 걷히는 중) 엔 알림도 소리도 없다');
  ok(w6.shown.length === 2 && w6.shown[0].msg === R && w6.shown[1].msg === ALL && w6.shown[0].at >= 15700 && w6.shown[0].at <= 15700 + 400 && w6.shown[0].cut === null && w6.shown[1].at >= w6.shown[0].at + w6.shown[0].ms && w6.shown[1].cut === null,
    '걷힌 뒤 0.4초 안에 보상 줄, 그 뒤에 마침 줄 — 한 번씩 · 서로 덮지 않는다 (' + w6.shown.map(function (x) { return x.at; }).join(' → ') + ' ms)');
  ok(w6.fx.join() === 'welcome/party' && w6.timers.length === 0 && w6.left() === 0, '환영 가락 · 잔치 진동은 한 번 — 기다리던 것은 남지 않는다');
  ok(w6.renders.length >= 2 && w6.renders[0] > 15000 && w6.renders[0] <= 15400 && w6.shown.length > 0 && w6.renders[w6.renders.length - 1] <= w6.shown[0].at && w6.renders[w6.renders.length - 1] >= 15700,
    '위쪽 띠는 걷히기 시작한 지 0.4초 안에 다시 그린다 (하늘 · 타이틀 동안엔 0번) · 다 걷힌 때 한 번 더: ' + w6.renders.join(' · ') + ' ms');
  /* ⑩ 미뤄 둔 알림이 없어도 (보통 날) 띠는 돌아온다 — tutRender 가 건 지켜보기 */
  var w10 = world2({ phase: 'title', enabled: true, on: true }); w10.watch(); w10.watch(); w10.advance(8000);
  var none10 = w10.renders.length === 0 && w10.timers.length === 1;
  w10.intro.phase = 'out'; w10.intro.on = false; w10.advance(8900); var out10 = w10.renders.slice();
  w10.intro.phase = 'done'; w10.advance(60000);
  ok(none10 && out10.length >= 1 && out10[0] <= 8400 && w10.renders.length === out10.length + 1 && w10.shown.length === 0 && w10.fx.length === 0 && w10.timers.length === 0,
    '보통 날: 타이틀 동안 0번 (지켜보기는 하나) → 걷히기 시작하면 띠 (' + out10.join(' · ') + ' ms) → 다 걷히면 한 번 더 그리고 멈춘다 · 알림 · 소리 없음');
  /* ⑦ 입장 화면이 없으면 (같은 날 다시 열기 · 놀이 중에 마친 걸음) 그 자리에서 — 전과 같다 */
  [null, { phase: 'done', enabled: true, on: false }, { phase: 'off', enabled: false, on: false }].forEach(function (it, i) {
    var w = world2(it); w.fanfare(GIFT); var at0 = w.shown.length === 1 && w.shown[0].msg === R && w.shown[0].at === 0 && w.fx.join() === 'welcome/party'; w.advance(60000);
    ok(at0 && w.shown.length === 2 && w.shown[1].msg === ALL && w.renders.length === 0, '입장 화면이 없으면 그 자리에서 알리고 축하한다 (' + ['INTRO 없음', '입장 끝남', '입장 꺼짐'][i] + ')');
  });
  /* ⑧ 입장이 켜졌는데 끝내 안 뜬 판 (3초 뒤 js/intro.js 가 intro-on 을 걷는다) 에서도 묶이지 않는다 */
  var w8 = world2({ phase: 'off', enabled: true, on: true }); w8.fanfare(GIFT); w8.advance(3000); var held8 = w8.shown.length === 0; w8.intro.on = false; w8.advance(60000);
  ok(held8 && w8.shown.length === 2 && w8.shown[0].msg === R && w8.shown[0].at <= 3400 && w8.fx.length === 1, '입장이 끝내 안 뜬 판: intro-on 이 걷히면 바로 (' + (w8.shown[0] && w8.shown[0].at) + ' ms)');
  /* ⑨ 보상만 있는 걸음 (첫째~넷째) 도 입장 중엔 미룬다 · 축하 연출은 없다 */
  var w9 = world2({ phase: 'title', enabled: true, on: true }); w9.fanfare({ reward: { msg: '조개 2개를 얻었어' }, cheer: null }); w9.advance(5000); var held9 = w9.shown.length === 0; w9.intro.phase = 'done'; w9.intro.on = false; w9.advance(20000);
  ok(held9 && w9.shown.length === 1 && w9.shown[0].msg === '조개 2개를 얻었어' && w9.fx.length === 0 && w9.timers.length === 0, '보상만 있는 걸음: 입장이 걷힌 뒤 보상 줄 한 번 (소리 · 진동 없음)');
}

/* ───────────── 6. credits.html · manifest.webmanifest ───────────── */
function launchPart() {
  var cr = read('credits.html'), index = read('index.html');
  ok(cr.split('<p class="cr-own" lang="en">Copyright 2026 Katherine Nahm. All rights reserved.</p>').length === 2, 'credits.html: 저작권 줄이 글자 그대로 한 번');
  ok(cr.split("<script>try { var raw = localStorage.getItem('ppolppol_v2') || ''; if (!/[?&]style=pixel(&|$)/.test(location.search || '') && raw.indexOf('\"style\":\"pixel\"') === -1 && (raw.indexOf('\"pixelFont\":false') !== -1 || raw.indexOf('\"font\":\"system\"') !== -1)) document.documentElement.removeAttribute('data-font'); } catch (e) { /* 저장소 없음 → 기본(픽셀 글꼴) */ }</script>").length === 2, 'credits.html: 글꼴 고르기 한 줄이 글자 그대로 한 번');
  var fontSec = (cr.match(/<h2>글꼴<\/h2>([\s\S]*?)(<h2>|<\/main>)/) || ['', ''])[1];
  ok(/Pretendard/.test(fontSec) && /SIL Open Font License 1\.1/.test((fontSec.match(/<li>[^\n]*Pretendard[^\n]*<\/li>/) || [''])[0]) && /href="vendor\/fonts\/PRETENDARD-LICENSE\.txt"/.test(fontSec), "credits.html '글꼴' 칸에 Pretendard · SIL Open Font License 1.1 · 라이선스 글 링크");
  var lic = has('vendor/fonts/PRETENDARD-LICENSE.txt') ? read('vendor/fonts/PRETENDARD-LICENSE.txt') : '';
  ok(/^Copyright \(c\) 2021, Kil Hyung-jin /.test(lic) && /with Reserved Font Name Pretendard\./.test(lic) && /SIL OPEN FONT LICENSE Version 1\.1/i.test(lic) && /PERMISSION & CONDITIONS/i.test(lic), 'vendor/fonts/PRETENDARD-LICENSE.txt: Pretendard 저작권 줄 (만든 이 · 예약한 글꼴 이름) + OFL 1.1 본문');
  var cozy = has('vendor/fonts/cozy.css') ? read('vendor/fonts/cozy.css') : '', faces = cozy.match(/url\(['"]?([^'")]+)['"]?\)/g) || [];
  ok(/Pretendard/.test(cozy) && faces.length >= 1 && faces.every(function (u) { var f = u.replace(/^url\(['"]?|['"]?\)$/g, ''); return /^(https?:|data:)/.test(f) || has(path.join('vendor/fonts', f)); }), 'vendor/fonts/cozy.css 가 가리키는 Pretendard 글꼴 파일이 다 있다');
  /* OFL 3항: Pretendard 는 글꼴 이름을 예약했다 (라이선스 글 둘째 줄) — 고친 판 (부분 집합 포함) 은 그 이름을 못 쓴다. 싣는 파일은 원본 v1.3.9 그대로다
     (npm pretendard@1.3.9 의 dist/web/variable/woff2/PretendardVariable.woff2 와 바이트까지 같다, 12-16 확인). 값이 다르면: 원본 새 판으로 바꾼 것이면 아래 값만 고치고,
     줄이거나 고친 파일이면 글꼴 안의 이름과 cozy.css 의 font-family 를 다른 이름으로 바꿔야 한다 */
  var PRET_SHA = '9599f12fd42fc0bce1cd50b47a0c022e108d7aa64dd0d1bb0ed44f3282d900b4';
  var pretSha = has('vendor/fonts/PretendardVariable.woff2') ? require('crypto').createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'vendor/fonts/PretendardVariable.woff2'))).digest('hex') : '';
  ok(pretSha === PRET_SHA, 'vendor/fonts/PretendardVariable.woff2 는 원본 v1.3.9 그대로 (고친 판이면 Pretendard 라는 이름을 못 쓴다 — OFL 3항)');
  ok(/font-family:\s*'Pretendard Variable'/.test(cozy), "cozy.css 는 그 글꼴을 제 이름 ('Pretendard Variable') 으로 건다");
  /* 글꼴 칸의 줄마다: 이름 · 만든 이 · 라이선스 (저장소 안의 라이선스 글) */
  (fontSec.match(/<li>[\s\S]*?<\/li>/g) || []).forEach(function (li) { var name = li.replace(/<[^>]+>/g, '').trim().split(' · ')[0]; ok(/ · /.test(li) && /href="vendor\/fonts\/[A-Z-]+\.txt"/.test(li), "credits.html 글꼴 줄 '" + name + "': 만든 이 · 저장소 안의 라이선스 글 링크"); });
  var hrefs = (cr.match(/(?:href|src)="([^"]+)"/g) || []).map(function (s) { return s.replace(/^(?:href|src)="|"$/g, ''); }).filter(function (u) { return !/^(https?:|mailto:|#|data:)/.test(u); });
  ok(hrefs.length >= 5 && hrefs.every(function (u) { return has(u.split(/[?#]/)[0]); }), 'credits.html: 저장소 안을 가리키는 링크 · 파일이 다 있다 (' + hrefs.filter(function (u) { return !has(u.split(/[?#]/)[0]); }).join(' ') + ')');
  var vis = cr.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ');
  ok(!EMOJI_RX.test(vis), 'credits.html 보이는 글에 이모지 · 기호 글자 없음');
  var attrs = (cr.replace(/<!--[\s\S]*?-->/g, '').match(/(?:alt|title|aria-label|placeholder)="[^"]*"/g) || []).join(' ');
  ok(!WANT_RX.test(vis + ' ' + attrs) && !FEEL_RX.test(vis + ' ' + attrs), 'credits.html 보이는 글 · 이름표에 바람 말 · 느낌 말 없음');
  ok((cr.match(/class="cr-line"/g) || []).length === 2 && /<h1>만든 것들<\/h1>/.test(cr) && /id="cr-back" href="index\.html"/.test(cr), 'credits.html: CC BY 두 줄 · 제목 · 돌아가기 그대로 (tools/test-cook-audio.js 계약)');
  /* 저작자 표시가 붙는 라이선스 (CC BY · CC BY-SA) 는 이름만 적지 않고 라이선스 글 주소를 건다 (CC0 는 표시 의무가 없다) */
  var body = cr.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/g, ''), ccNames = body.match(/CC BY(?:-SA)? \d\.\d/g) || [];
  ok(ccNames.length >= 4 && ccNames.every(function (nm) { return body.indexOf('href="https://creativecommons.org/licenses/' + nm.replace(/^CC /, '').replace(/ /, '/').toLowerCase() + '/"') >= 0; }), 'credits.html: CC BY · CC BY-SA 를 적은 곳마다 그 라이선스 글 주소가 걸려 있다 (' + ccNames.join(', ') + ')');
  ok(/위키백과 \(<a href="https:\/\/creativecommons\.org\/licenses\/by-sa\/4\.0\/"[^>]*>CC BY-SA 4\.0<\/a>\)/.test(body), "credits.html '산책에서 읽는 글': 위키백과의 CC BY-SA 4.0 에 라이선스 글 주소");
  var outs = body.match(/<a\s[^>]*href="https?:[^>]*>/g) || [];
  ok(outs.length >= 25 && outs.every(function (a) { return /target="_blank"/.test(a) && /rel="noopener"/.test(a); }), 'credits.html: 바깥으로 가는 링크는 새 창 + rel="noopener" (' + outs.length + '개 — 25 밑이면 이 식이 링크를 못 찾았거나 링크가 빠졌다. 일부러 뺐으면 바닥 25 를 내린다)');
  /* ── '저작권이 끝난 곡' 칸 (12-17): 카페 레코드 (js/cafe-music.js) 의 곡과 그 악보의 출처. 두 겹을 섞지 않는다 —
     곡은 오래되어 저작권이 끝났고, 악보는 요즘 사람들이 옮겨 적어 누구나 쓰도록 내놓은 것이다 (Mutopia Project · wip/round7/cafe-src/*.ly 의
     license · copyright 줄이 "Public Domain"). 자장가는 옮겨 적은 분이 새로 편곡한 악보다 (source = "Arranged by typesetter") — 끝난 것이 아니라 내놓은 것이다.
     이름은 악보가 스스로 찍는 이름 그대로다 ("Typeset using LilyPond by" 뒤의 maintainer · 편곡은 arranger 줄의 이름). ── */
  try {   /* 이 칸은 js/cafe-music.js · tools/build-cafe-music.js · wip/ 의 악보 · docs/ 의 장부도 읽는다 — 거기서 던져도 아래 글자 규칙 · 16px 바닥 · manifest 검사는 돈다 */
    var PD_HEAD = '저작권이 끝난 곡', PD_SITE = 'https://www.mutopiaproject.org/';   /* www 가 있어야 열린다 (12-17: 맨 주소 mutopiaproject.org 에는 A · AAAA 기록이 없다) */
    function crSec(hd) { var mm = body.match(new RegExp('<h2>' + hd + '<\\/h2>([\\s\\S]*?)(<h2>|<\\/main>)')); return mm ? mm[1] : null; }
    function crText(s) { return s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); }
    var pdSec = crSec(PD_HEAD), pd = pdSec || '', pdText = crText(pd), crH2 = (body.match(/<h2>[^<]*<\/h2>/g) || []).map(crText);
    ok(pdSec !== null && body.split('<h2>' + PD_HEAD + '</h2>').length === 2, "credits.html: '" + PD_HEAD + "' 칸이 한 번 있다");
    ok(crH2.indexOf(PD_HEAD) === crH2.indexOf('음악') + 1 && crH2.indexOf('음악') >= 0 && crH2[crH2.length - 1] === '이 게임', "credits.html: 새 칸은 '음악' 바로 아래 · '이 게임' 이 맨 아래 칸 (" + crH2.join(' · ') + ')');
    ok(/<h2>이 게임<\/h2>\s*<p>위에 적은 것 말고,/.test(body) && /<p class="cr-own" lang="en">Copyright 2026 Katherine Nahm\. All rights reserved\.<\/p>\s*<\/main>/.test(body), "credits.html: '이 게임' 은 '위에 적은 것 말고,' 로 시작하고 저작권 줄이 main 의 마지막 요소 (위 칸들은 제 라이선스 그대로)");
    ok((body.match(/<h2[\s>]/g) || []).length === (body.match(/<h2>/g) || []).length && (body.match(/<h1[\s>]/g) || []).length === 1 && !/<h[3-6][\s>]/.test(body), 'credits.html: h2 는 모두 속성 없는 <h2> · h1 하나 · h3~h6 없음 (위의 글꼴 칸 자르기 · 브라우저 검사의 .cr h2 · h1 이 기대는 모양)');
    /* 칸의 모양: 머리말 <p> · 곡 <ul> · 악보 출처 <p> · 고마운 분들 <ul lang="en"> 한 줄뿐. 다른 요소 · 속성 · 맨 글이 끼면 아래 글 검사들이 그 글을 못 본다
       (덧붙인 글월 · hidden · template · 둘로 나눈 고마운 분들 줄 · 이름표의 title). 브라우저는 --!> · <!--> 에서도 주석을 닫는다 — 이 쪽은 --> 로만 닫는다 */
    ok(/^\s*<p>[^<]+<\/p>\s*<ul>(?:\s*<li>[^<]+<\/li>)+\s*<\/ul>\s*<p>[^<]+<\/p>\s*<ul lang="en">\s*<li><a [^>]+>[^<]+<\/a>[^<]+<\/li>\s*<\/ul>\s*$/.test(pd) && !/--!>|<!---?>/.test(cr), "credits.html: 새 칸은 <p> 머리말 · <ul> 곡 줄 · <p> 악보 출처 · <ul lang=\"en\"> 고마운 분들 한 줄뿐 · 주석은 --> 로만 닫는다 (" + pd.replace(/<li>[^<]*<\/li>\s*/g, '<li>').replace(/<a [^>]*>/g, '<a>').replace(/>\s+</g, '><').replace(/>[^<]+</g, '>…<').replace(/\s+/g, ' ').trim().slice(0, 300) + ')');
    /* 곡 줄: 레코드 선반과 같은 차례 · 게임이 레코드 이름표에 쓰는 글 (js/app.js 의 name + ' · ' + by) 그대로 — 레코드를 더하거나 빼면 여기도 같이 */
    var pdTunes = require(path.join(ROOT, 'js/cafe-music.js')).list(), pdLists = pd.match(/<ul[^>]*>[\s\S]*?<\/ul>/g) || [];
    var pdLis = ((pdLists[0] || '').match(/<li[^>]*>[\s\S]*?<\/li>/g) || []).map(crText);
    ok(pdTunes.length >= 1 && pdLis.length === pdTunes.length && pdLists.length === 2 && /^<ul>/.test(pdLists[0] || '') && /^<ul lang="en">/.test(pdLists[1] || ''), 'credits.html: 곡 줄 수 = 카페 레코드 수 (' + pdLis.length + ' / ' + pdTunes.length + ') · 목록은 둘 — 속성 없는 <ul> 곡 · <ul lang="en"> 고마운 분들 (' + pdLists.map(function (u) { return u.match(/^<ul[^>]*>/)[0]; }).join(' ') + ')');
    pdTunes.forEach(function (t, i) { ok(pdLis[i] === t.name + ' · ' + t.by, "credits.html: " + (i + 1) + "째 곡 줄은 레코드 이름표 그대로 '" + t.name + ' · ' + t.by + "' (" + pdLis[i] + ')'); });
    /* 악보: 파일마다 라이선스 줄 · 옮겨 적은 분 이름 (편곡한 악보면 편곡한 분 이름으로 한 번만) */
    var pdSpec = require(path.join(ROOT, 'tools/build-cafe-music.js')).SPEC, pdThanks = crText(pdLists[1] || ''), pdWho = [], pdArr = [];
    ok(pdSpec.length === pdTunes.length && pdSpec.every(function (s, i) { return s.id === pdTunes[i].id; }), '카페 곡 표 (tools/build-cafe-music.js 의 SPEC) 와 레코드 (js/cafe-music.js) 가 같은 차례');
    pdSpec.forEach(function (s) {
      var ly = 'wip/round7/cafe-src/' + s.file.replace(/\.mid$/, '.ly'), src = has(ly) ? read(ly) : '';
      function field(k) { return (src.match(new RegExp('^\\s*' + k + '\\s*=\\s*"([^"]*)"', 'm')) || [])[1] || ''; }
      var licL = ['license', 'copyright'].map(field).filter(Boolean);   /* 둘 다 있으면 둘 다 본다 */
      ok(licL.length >= 1 && licL.every(function (v) { return v === 'Public Domain'; }), ly + ': 악보 파일의 라이선스 줄 (license · copyright) 이 모두 Public Domain (' + licL.join(' / ') + ')');
      var who = field('maintainer'), arr = field('arranger').replace(/^Arreglo por /, '');
      if (/^Arranged by typesetter$/.test(field('source'))) { ok(!!arr && arr.split(' ')[0] === who.split(' ')[0], ly + ': 편곡한 분 = 옮겨 적은 분 (' + arr + ' / ' + who + ')'); who = arr; pdArr.push({ tune: s.name, who: arr }); }
      ok(!!who && pdThanks.indexOf(who) >= 0, "credits.html: '" + s.name + "' 악보를 옮겨 적은 분 (" + who + ') 이 고마운 분들 줄에 있다');
      if (who && pdWho.indexOf(who) < 0) pdWho.push(who);
    });
    var pdNames = (pdThanks.split(' · ')[1] || '').split(', ');
    ok(pdThanks.split(' · ').length === 3 && pdThanks.split(' · ')[0] === 'Mutopia Project' && pdThanks.split(' · ')[2] === 'Public Domain' && pdNames.join('|') === pdWho.join('|'), 'credits.html: 고마운 분들 줄 = Mutopia Project · 옮겨 적은 분들 (곡 차례 · 한 번씩 · 더도 덜도 없이) · Public Domain (' + pdNames.join(', ') + ' / ' + pdWho.join(', ') + ')');
    var pdLead = crText((pd.match(/<\/ul>\s*(<p>[\s\S]*?<\/p>)\s*<ul lang="en">/) || ['', ''])[1]);
    function rxEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
    ok((pdText.match(/편곡/g) || []).length === pdArr.length && pdArr.every(function (a) { return new RegExp(rxEsc(a.tune) + '.{0,12}' + rxEsc(a.who) + '.{0,12}편곡').test(pdLead); }), 'credits.html: 편곡한 악보 (' + pdArr.map(function (a) { return a.tune + ' — ' + a.who; }).join(', ') + ') 는 편곡이라고 따로 말한다 · 편곡이라는 말은 편곡한 악보 수만큼만 (' + pdLead + ')');
    var pdMix = pdText.match(/악보[^.]{0,12}(?:저작권|만료)|(?:저작권|만료)[^.,]{0,10}악보|(?:옛|오래된|백 년 넘은|백 년이 넘은) 악보/g) || [];
    ok(/누구나 쓰도록 내놓은/.test(pdText) && pdMix.length === 0, "credits.html: 악보는 끝난 것이 아니라 내놓은 것이라고 말한다 — '누구나 쓰도록 내놓은' 이 있고, 악보에 저작권 · 만료 · 옛 · 백 년 을 붙이지 않는다 (곡과 악보를 섞지 않는다) " + pdMix.join(' | '));
    /* 녹음은 쓰지 않는다는 말 — js/cafe-music.js 가 소리 파일을 하나도 받지 않는 동안만 참이다 */
    var cmSrc = read('js/cafe-music.js');
    var pdHit = (cmSrc.match(/\bfetch\s*\(|XMLHttpRequest|decodeAudioData|\bAudio\s*\(|createMediaElementSource|\bAUDIO\./) || cmSrc.match(/createElement\(\s*['"]audio|<audio|\.(?:ogg|oga|m4a|mp3|mp4|aac|wav|opus|flac|webm|weba)\b/i) || [''])[0];
    ok(/녹음은 쓰지 않/.test(pdText) && !pdHit && /createOscillator/.test(cmSrc), "credits.html: '녹음은 쓰지 않' 는다고 말하고, js/cafe-music.js 는 소리 파일을 받지 않는다 (신시사이저가 음표를 낸다)" + (pdHit ? ' — 걸린 것 ' + pdHit : ''));
    /* '세상을 떠난 지 백 년이 넘었' 다는 말 — 작곡가가 떠난 해 (12-17 에 Mutopia · 위키백과 · IMSLP 를 맞춰 봤다). 새 레코드의 작곡가는 여기에 해를 적어야 지나간다.
       기준 해는 쪽 맨 아래 저작권 줄의 해 (오늘 날짜를 읽지 않는다). 악보 파일 · 곡 장부 (docs/CAFE_MUSIC.md) 에 해가 적혀 있으면 그것과도 같아야 한다 */
    var PD_DIED = { '브람스': 1897, '드뷔시': 1918, '슈만': 1856, '바흐': 1750, '조플린': 1917, '베토벤': 1827, '쇼팽': 1849 };
    var pdYear = +((cr.match(/Copyright (\d{4}) Katherine Nahm/) || [])[1] || 0), pdLedger = has('docs/CAFE_MUSIC.md') ? read('docs/CAFE_MUSIC.md') : '';
    pdSpec.forEach(function (s) {
      var died = PD_DIED[s.by] || 0, ly = 'wip/round7/cafe-src/' + s.file.replace(/\.mid$/, '.ly'), src = has(ly) ? read(ly) : '';
      var printed = +((src.match(/^\s*composer\s*=\s*"[^"]*\(\d{4}-(\d{4})\)"/m) || [])[1] || 0);
      var row = (pdLedger.match(new RegExp('^\\|\\s*' + s.id + '\\s*\\|[^\\n]*$', 'm')) || [''])[0], ledger = +((row.match(new RegExp(s.by + '\\s*\\((?:\\d{4}\\s*[-–~]\\s*)?(\\d{4})')) || [])[1] || 0);   /* 칸 사이 빈칸 · (태어난 해-떠난 해) · (떠난 해년) 도 읽는다 */
      ok(died > 0 && pdYear - died > 100 && (!printed || printed === died) && (!ledger || ledger === died), "'" + s.name + "' 의 작곡가 (" + s.by + ') 가 떠난 해 ' + (died || '? — 이 파일의 PD_DIED 에 적는다') + ' — ' + pdYear + ' 년에서 백 년이 넘는다 (악보 파일 ' + (printed || '안 적힘') + ' · 장부 ' + (ledger || '안 적힘') + ')');
    });
    ok(/작곡가는 모두 세상을 떠난 지 백 년이 넘었어\./.test(pdText) && !/\d{4}/.test(pdText), "credits.html: '작곡가는 모두 세상을 떠난 지 백 년이 넘었어.' — 해는 적지 않는다 (조플린이 태어난 해는 책마다 다르다)");
    var crMusic = crSec('음악');
    ok(crMusic !== null && crText(crMusic) === '음악은 카페 레코드만 빼고, 효과음은 부엌 소리만 빼고 이 게임을 위해 새로 만들었어.' && crH2.indexOf('부엌 소리') >= 0 && crH2.indexOf('부엌 소리') < crH2.indexOf('음악'), "credits.html '음악' 칸: 남의 것 둘 (카페 레코드 · 위의 부엌 소리) 을 빼고 말한다 (" + crText(crMusic || '') + ')');
    var pdOut = pd.match(/<a\s[^>]*>/g) || [], pdRef = pd.match(/(?:href|src)="[^"]*"/g) || [];
    ok(pdOut.length === 1 && pdRef.length === 1 && pdOut[0] === '<a href="' + PD_SITE + '" target="_blank" rel="noopener">' && />Mutopia Project<\/a>/.test(pd), 'credits.html: 새 칸의 링크는 Mutopia Project 하나 (' + PD_SITE + ' · 새 창 · rel="noopener") · 저장소 안을 가리키는 링크 없음 (docs/ · wip/ 는 배포에 안 나간다) ' + pdOut.join(' '));
    ok(!/CC BY|CC0/.test(pd) && (body.match(/class="[^"]*\bcr-line\b[^"]*"/g) || []).length === 2 && !/class="/.test(pd), 'credits.html: 새 칸은 CC 라이선스를 말하지 않는다 · class 없음 · .cr-line 은 (다른 class 와 같이 써도) 둘뿐');
  } catch (ePd) { ok(false, "6. '저작권이 끝난 곡' 검사가 던졌다: " + (ePd && ePd.stack || ePd)); }
  /* 브라우저 검사 (tools/test-cook-audio.js 장면 G) 의 글자 규칙을 여기서 먼저 — 위의 EMOJI_RX 는 악센트 글자 · & · # · 엔티티를 못 잡는다 */
  var GLYPH_SRC = rxSoft('tools/test-cook-audio.js', 'BAD', /[^\sA-Za-z0-9.,!?:;'"()\/%+~\-ᄀ-ᇿ㄰-㆏가-힣·…‘’“”—–]/gu).source;
  ok(!new RegExp(GLYPH_SRC, 'u').test('가 A1 · (x) – "y"') && ('a_b&c#d©é♪→'.match(new RegExp(GLYPH_SRC, 'gu')) || []).join('') === '_&#©é♪→', '글자 규칙 식 (tools/test-cook-audio.js 의 BAD) 을 읽었고 12-17 에 베낀 식과 같은 글자를 거른다 — 그 식을 일부러 바꿨으면 이 줄의 자기 시험 글과 rxSoft 의 베낀 식도 같이 고친다');
  var crGlyphBad = body.replace(/<p class="cr-line"[^>]*>[\s\S]*?<\/p>/g, function (mm) { return mm.replace(/_/g, ''); }).replace(/<[^>]+>/g, ' ').match(new RegExp(GLYPH_SRC, 'gu')) || [];
  ok(crGlyphBad.length === 0, 'credits.html 보이는 글은 허용 글자만 (브라우저 검사와 같은 식 — & 가 안 되므로 엔티티도 걸린다) ' + Array.from(new Set(crGlyphBad)).map(function (c) { return c + ' U+' + c.codePointAt(0).toString(16).toUpperCase(); }).join(' '));
  /* 글자 크기 바닥 16px: 기본 글꼴 (Pretendard) 화면은 어느 브라우저 검사도 재지 않는다 — 모양으로 지킨다. 이 쪽 안의 <style> 만 본다 (css/style.css 가 .cr 글을 줄이면 여기서는 못 본다) */
  ok(!/<(small|sub|sup|code|kbd|samp|pre|table|img|iframe|b|strong|i|em|font|big)[\s>]/i.test(body) && !/<[^>]+\sstyle\s*=/i.test(body), 'credits.html 몸통: 글자가 작아지는 · 굵게 · 기울임 · 넘치는 요소 없음 · style 속성 없음');
  var crStyle = (cr.match(/<style[^>]*>[\s\S]*?<\/style>/g) || []).join('\n').replace(/<\/?style[^>]*>/g, '').replace(/\/\*[\s\S]*?\*\//g, '');   /* style 요소 모두 */
  var crSizes = (crStyle.match(/(?:^|[\s;{])font(?:-size)?\s*:\s*[^;}]+/gi) || []).map(function (s) { var v = s.replace(/^[\s;{]*font(?:-size)?\s*:\s*/i, '').trim(), mm = /^(\d+(?:\.\d+)?)px$/.exec(v) || /^var\(--fs-[a-z0-9]+,\s*(\d+(?:\.\d+)?)px\)$/.exec(v); return { v: v, px: mm ? +mm[1] : NaN }; });
  ok(crSizes.length >= 9 && crSizes.every(function (s) { return s.px >= 16; }), 'credits.html 쪽 안 스타일의 글자 크기는 모두 16px 이상 (font 줄임 꼴은 크기를 못 읽어 늘 걸린다 · 읽은 크기 ' + crSizes.length + '개, 바닥 9) ' + crSizes.filter(function (s) { return !(s.px >= 16); }).map(function (s) { return s.v; }).join(' | '));

  var raw = read('manifest.webmanifest'), M = null;
  try { M = JSON.parse(raw); } catch (e) { M = null; }
  ok(!!M, 'manifest.webmanifest 는 JSON 이다');
  if (!M) return;
  ok(M.name === '뽈뽈 문어' && typeof M.short_name === 'string' && Array.from(M.short_name).length <= 12, '이름 · 짧은 이름 (12자 까지): ' + M.name + ' / ' + M.short_name);
  ok(M.lang === 'ko' && M.display === 'standalone' && M.start_url === './' && M.scope === './', 'lang ko · standalone · start_url · scope 는 ./ (하위 경로 · 내보낸 묶음에서도 열린다)');
  ok(/^#[0-9a-f]{6}$/.test(M.background_color || '') && /^#[0-9a-f]{6}$/.test(M.theme_color || ''), '배경색 · 테마색은 #rrggbb');
  ok(/<link rel="manifest" href="manifest\.webmanifest">/.test(index), 'index.html 이 manifest 를 가리킨다');
  /* 색은 시작 화면 (index.html) 을 따른다: 테마색 = 어두운 쪽 theme-color 메타 (여는 화면이 어둡다) · 배경색 = 여는 화면 (#boot) 바탕.
     index.html 의 메타만 바꾸고 여기를 두면 설치한 앱의 첫 화면 · 앱 전환 화면 색이 어긋난다 (12-15 에 한 번 그랬다). index.html 에 그 줄이 없으면 따를 것이 없으니 넘긴다 */
  var metas = (index.match(/<meta\s[^>]*name="theme-color"[^>]*>/g) || []).map(function (t) { return { c: ((t.match(/content="(#[0-9a-fA-F]{6})"/) || [])[1] || '').toLowerCase(), dark: /prefers-color-scheme:\s*dark/.test(t), any: !/media=/.test(t) }; }).filter(function (t) { return t.c; });
  var want = metas.filter(function (t) { return t.dark; })[0] || metas.filter(function (t) { return t.any; })[0] || null;
  ok(!want || M.theme_color === want.c, '테마색이 index.html 의 어두운 쪽 theme-color 메타와 같다 (' + M.theme_color + ' / ' + (want ? want.c : '메타 없음') + ')');
  var boot = ((index.match(/#boot\s*\{[^}]*?background(?:-color)?:\s*(#[0-9a-fA-F]{6})\b/) || [])[1] || '').toLowerCase();
  ok(!boot || M.background_color === boot, '배경색이 여는 화면 (#boot) 바탕과 같다 (' + M.background_color + ' / ' + (boot || '못 찾음') + ')');
  ok(metas.length >= 1 && !!boot, 'index.html 에서 theme-color 메타 · #boot 바탕을 읽었다 (위 두 줄이 빈 검사가 아니다)');
  var icons = Array.isArray(M.icons) ? M.icons : [], sizes = {};
  icons.forEach(function (ic) {
    var okFile = has(ic.src), w = 0, h = 0;
    if (okFile) { var b = fs.readFileSync(path.join(ROOT, ic.src)); if (b.slice(0, 8).toString('hex') === '89504e470d0a1a0a' && b.slice(12, 16).toString('latin1') === 'IHDR') { w = b.readUInt32BE(16); h = b.readUInt32BE(20); } }
    ok(okFile && ic.type === 'image/png' && ic.sizes === w + 'x' + h && w === h, '아이콘 ' + ic.src + ': PNG · 적힌 크기 (' + ic.sizes + ') 가 진짜 크기 (' + w + 'x' + h + ')');
    ok(/^assets\/[\w\/.-]+\.png$/.test(ic.src), '아이콘 주소는 앞에 ./ 나 / 가 없는 상대 경로 (tools/test-export.js 가 그대로 읽는다): ' + ic.src);
    sizes[(ic.purpose || 'any') + ' ' + ic.sizes] = 1;
  });
  ok(sizes['any 192x192'] && sizes['any 512x512'] && sizes['maskable 512x512'], '아이콘: 192 · 512 (any) + 512 maskable');
  Object.keys(M).forEach(function (k) { if (typeof M[k] === 'string') ok(!EMOJI_RX.test(M[k]) && !MODEL_RX.test(M[k]), 'manifest 글 (' + k + ') 에 이모지 · 모델 이름 없음: ' + M[k]); });
  return M;
}

/* ───────────── 7. 한글은 Galmuri 서브셋에 다 있다 ───────────── */
function fontPart(NPC, TUT) {
  var css = read('vendor/fonts/galmuri.css'), faces = [], re = /@font-face\s*\{([^}]*)\}/g, m;
  while ((m = re.exec(css))) {
    var src = (m[1].match(/url\('([^']+)'\)/) || [])[1] || '', ur = (m[1].match(/unicode-range:\s*([^;]+);/) || [])[1] || '';
    if (!/^Galmuri.*\.sub\.woff2$/.test(src)) continue;
    faces.push({ src: src, ranges: ur.split(',').map(function (t) { var p = t.trim().replace(/^U\+/i, '').split('-'); return [parseInt(p[0], 16), parseInt(p[1] || p[0], 16)]; }).filter(function (r) { return isFinite(r[0]); }) });
  }
  ok(faces.length === 4 && faces.every(function (f) { return f.ranges.length > 100 && has(path.join('vendor/fonts', f.src)); }), 'Galmuri 서브셋 네 벌 (11 · 11 Bold · 9 · 7) 과 그 unicode-range 를 읽었다');
  function inFace(f, cp) { for (var i = 0; i < f.ranges.length; i++) if (cp >= f.ranges[i][0] && cp <= f.ranges[i][1]) return true; return false; }
  function missing(text) {   /* 한글 (음절 · 호환 자모) 가운데 어느 한 벌에라도 없는 글자 */
    var out = {}; Array.from(new Set(text)).forEach(function (ch) { var cp = ch.codePointAt(0); if (!((cp >= 0xAC00 && cp <= 0xD7A3) || (cp >= 0x3131 && cp <= 0x318E))) return; if (faces.some(function (f) { return !inFace(f, cp); })) out[ch] = 1; });
    return Object.keys(out);
  }
  /* 검사 함수가 빈 검사가 아닌지: 서브셋에 없는 음절을 하나 찾아 (11,172 자 가운데 삼천 자쯤만 싣는다) 그것은 잡고, 흔한 글자는 안 잡는다 */
  var absent = ''; for (var cp0 = 0xAC00; cp0 <= 0xD7A3 && !absent; cp0++) if (!inFace(faces[0], cp0)) absent = String.fromCodePoint(cp0);
  ok(!!absent && missing('문어 ' + absent).join('') === absent && missing('문어가 산책을 갔어').length === 0, '검사 함수가 없는 글자는 잡고 (' + absent + ') 있는 글자는 안 잡는다');
  var files = fs.readdirSync(path.join(ROOT, 'js')).filter(function (f) { return /\.js$/.test(f); }).map(function (f) { return 'js/' + f; }).concat(fs.readdirSync(path.join(ROOT, 'css')).filter(function (f) { return /\.css$/.test(f); }).map(function (f) { return 'css/' + f; }), ['index.html']);
  files.forEach(function (f) { var ms = missing(read(f)); ok(ms.length === 0, f + ': 한글이 Galmuri 서브셋 네 벌에 다 있다' + (ms.length ? ' — 없는 글자 ' + ms.join(' ') + ' (python3 tools/subset-fonts.py 로 다시 굽는다)' : '')); });
  /* credits.html (12-17): 위 목록에 없고 tools/subset-fonts.py 도 이 쪽은 읽지 않는다 — 보이는 글자 전부 (한글 · 영문 · 숫자 · 문장 부호) 를 네 벌에서 찾는다.
     하나라도 없으면 브라우저가 그 굵기의 온 글꼴 (167~505 KB) 을 그 한 글자 때문에 받아 온다 */
  var crVis = read('credits.html').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ');
  var crMiss = Array.from(new Set(crVis)).filter(function (ch) { var cp = ch.codePointAt(0); return /\S/.test(ch) && faces.some(function (f) { return !inFace(f, cp); }); });
  ok(/만든 것들/.test(crVis) && crMiss.length === 0, 'credits.html: 보이는 글자 (한글 · 영문 · 기호 전부) 가 Galmuri 서브셋 네 벌에 다 있다' + (crMiss.length ? ' — 없는 글자 ' + crMiss.map(function (c) { return c + ' U+' + c.codePointAt(0).toString(16).toUpperCase(); }).join(' ') + ' (tools/subset-fonts.py 는 이 쪽을 읽지 않는다: 글을 바꾸거나, 그 스크립트가 credits.html 도 읽게 고친 뒤 다시 굽는다)' : ''));
  /* 이번에 더한 플레이어 글 (생일 한마디 · 첫 걸음 글) 은 따로 한 번 더 */
  var mine = NPC.allText().filter(function (t) { return / birthday /.test(t.where); }).map(function (t) { return t.text; }).concat(Object.keys(TUT.TEXT).map(function (k) { return TUT.TEXT[k]; })).join('\n');
  ok(missing(mine).length === 0 && /생일/.test(mine), '생일 한마디 · 첫 걸음 글의 한글 누락 0' + (missing(mine).length ? ' — ' + missing(mine).join(' ') : ''));
}

(async function () {
  var audio = null, P = {}, npc = null, TUT = null;
  try { audio = await audioPart(); } catch (e) { ok(false, '1. 마을 살이 소리 검사가 던졌다: ' + (e && e.stack || e)); }
  try { P = hapticsPart(); } catch (e2) { ok(false, '2. 진동 무늬 검사가 던졌다: ' + (e2 && e2.stack || e2)); }
  try { npc = birthdayPart(); } catch (e3) { ok(false, '3. 생일 한마디 검사가 던졌다: ' + (e3 && e3.stack || e3)); }
  try { TUT = tutorialPart(); } catch (e4) { ok(false, '4. 첫 걸음 검사가 던졌다: ' + (e4 && e4.stack || e4)); }
  try { await appPart(P, audio); } catch (e5) { ok(false, '5. js/app.js 검사가 던졌다: ' + (e5 && e5.stack || e5)); }
  try { launchPart(); } catch (e6) { ok(false, '6. credits · manifest 검사가 던졌다: ' + (e6 && e6.stack || e6)); }
  try { if (npc && TUT) fontPart(npc.NPC, TUT); else ok(false, '7. 글꼴 검사를 못 했다 (앞 검사가 던졌다)'); } catch (e7) { ok(false, '7. 글꼴 검사가 던졌다: ' + (e7 && e7.stack || e7)); }
  console.log('test-launch-polish: ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
