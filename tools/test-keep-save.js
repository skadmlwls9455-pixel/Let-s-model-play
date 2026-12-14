#!/usr/bin/env node
/* tools/test-keep-save.js — 기록 지키기 (js/keep-save.js · 전역 KEEPSAVE) 검사. node 만 쓴다 (의존성 없음). 실패하면 exit 1.
 *
 *   12-11 (점검 rel-02): 브라우저에 '지우지 말아 줘' 를 한 번만 부탁하는지 · 묻는 창을 띄우는 브라우저 (파이어폭스) 엔 안 부탁하는지 ·
 *   아이폰에서만 안내 한 줄 (사파리 / 홈 화면 앱) · 한 번만 뜨는 알림의 조건.
 */
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');
var SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'keep-save.js'), 'utf8');
var fails = 0, passes = 0;
function check(c, m) { if (c) passes++; else { fails++; console.error('  FAIL ' + m); } }

var ctx = {};
vm.createContext(ctx);
vm.runInContext(SRC + '\n;this.KEEPSAVE = KEEPSAVE;', ctx);
var K = ctx.KEEPSAVE;

var UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  ipadDesk: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  fxios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/127.0 Mobile/15E148 Safari/605.1.15',
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  firefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0'
};

(async function () {
  /* 1. 아이폰 가르기 */
  check(K.isIOS({ userAgent: UA.iphone }) === true, '아이폰 사파리');
  check(K.isIOS({ userAgent: UA.ipadDesk, platform: 'MacIntel', maxTouchPoints: 5 }) === true, '아이패드 (데스크톱처럼 보이는 사파리 · 터치 점 5)');
  check(K.isIOS({ userAgent: UA.ipadDesk, platform: 'MacIntel', maxTouchPoints: 0 }) === false, '진짜 맥은 아님');
  check(K.isIOS({ userAgent: UA.fxios }) === true, '아이폰 파이어폭스도 같은 엔진');
  check(K.isIOS({ userAgent: UA.android }) === false && K.isIOS(null) === false, '안드로이드 · 없음은 아님');

  /* 2. 홈 화면 앱 */
  check(K.isStandalone({ navigator: { standalone: true } }) === true, 'navigator.standalone');
  check(K.isStandalone({ navigator: {}, matchMedia: function (q) { return { matches: q === '(display-mode: standalone)' }; } }) === true, 'display-mode: standalone');
  check(K.isStandalone({ navigator: {}, matchMedia: function () { return { matches: false }; } }) === false, '브라우저 탭');
  check(K.isStandalone({ navigator: {}, matchMedia: function () { throw new Error('x'); } }) === false, 'matchMedia 가 던져도 false');

  /* 3. 부탁하기: 한 번만 */
  var calls = 0;
  function nav(ua, persisted, grant) { return { userAgent: ua, storage: { persisted: function () { return Promise.resolve(persisted); }, persist: function () { calls++; return Promise.resolve(grant); } } }; }
  K.reset(); calls = 0;
  check(await K.ask(nav(UA.android, false, true)) === 'granted' && calls === 1 && K.kept() === true, '안드로이드 크롬: 부탁 → granted');
  check(await K.ask(nav(UA.android, false, true)) === 'granted' && calls === 1, '두 번째 부탁은 하지 않는다');
  K.reset(); calls = 0;
  check(await K.ask(nav(UA.iphone, true, false)) === 'granted' && calls === 0, '이미 지켜지는 기록이면 persist 를 안 부른다');
  K.reset(); calls = 0;
  check(await K.ask(nav(UA.iphone, false, false)) === 'denied' && K.kept() === false, '거절되면 denied');
  K.reset(); calls = 0;
  check(await K.ask(nav(UA.firefox, false, true)) === 'skipped' && calls === 0, '파이어폭스 (묻는 창을 띄움) 엔 부탁하지 않는다');
  K.reset(); calls = 0;
  check(await K.ask(nav(UA.fxios, false, true)) === 'granted' && calls === 1, '아이폰 파이어폭스 (FxiOS) 는 묻는 창이 없어 부탁한다');
  K.reset();
  check(await K.ask({ userAgent: UA.iphone }) === 'unsupported', 'storage 가 없으면 unsupported');
  K.reset();
  check(await K.ask({ userAgent: UA.android, storage: { persist: function () { return Promise.reject(new Error('no')); } } }) === 'denied', 'persist 가 실패해도 throw 없이 denied');
  K.reset();
  var p = K.ask(nav(UA.android, false, true));
  check(K.state() === 'asking', '기다리는 동안은 asking');
  await p;

  /* 4. 설정 › 기록 한 줄 */
  check(K.line({ ios: false }) === '', '아이폰이 아니면 한 줄 없음');
  check(K.line({ ios: true, standalone: false, kept: false }) === K.TEXT.safari, '아이폰 사파리 · 안 지켜짐 → 내보내기 안내');
  check(K.line({ ios: true, standalone: false, kept: true }) === '', '아이폰 사파리 · 지켜짐 → 없음');
  check(K.line({ ios: true, standalone: true, kept: true }) === K.TEXT.home, '홈 화면 앱 → 사파리 기록 불러오기 안내 (지켜져도)');

  /* 5. 한 번만 뜨는 알림 */
  var base = { ios: true, standalone: false, kept: false, days: K.TIP_DAYS, shown: false };
  check(K.tipDue(base) === true, '아이폰 사파리 · 날이 쌓임 · 처음 → 띄움');
  check(K.tipDue(Object.assign({}, base, { days: K.TIP_DAYS - 1 })) === false, '첫날엔 안 띄움');
  check(K.tipDue(Object.assign({}, base, { shown: true })) === false, '이미 띄웠으면 다시 안 띄움');
  check(K.tipDue(Object.assign({}, base, { kept: true })) === false, '지켜지는 기록이면 안 띄움');
  check(K.tipDue(Object.assign({}, base, { standalone: true })) === false, '홈 화면 앱엔 안 띄움 (설정 한 줄만)');
  check(K.tipDue(Object.assign({}, base, { ios: false })) === false, '아이폰이 아니면 안 띄움');

  /* 6. 글: 이모지 · 기호 없이 (지킬 선) · 16px 규칙과는 무관 (글자 수만) */
  Object.keys(K.TEXT).forEach(function (k) { check(!/[\u{1F300}-\u{1FAFF}☀-➿!~]/u.test(K.TEXT[k]), '글 ' + k + ' 에 이모지 · 느낌표 없음'); });

  if (fails) { console.error('\ntest-keep-save: ' + passes + ' passed, ' + fails + ' failed'); process.exit(1); }
  console.log('test-keep-save: ' + passes + ' passed, 0 failed');
})().catch(function (e) { console.error(e); process.exit(1); });
