#!/usr/bin/env node
/* tools/test-guide.js - 윤슬 안내 v0 (js/guide.js) 시험. node 만, 의존성 없음. 실패하면 exit 1.
 *
 *   node tools/test-guide.js          (-v: 통과한 검사도 한 줄씩)
 *
 *    0 불러오기: module.exports + 전역 GUIDE · Math.random / 네트워크 / localStorage 직접 쓰기 없음 · 자동 테스트에선 꺼짐 · 앱 연결 (index.html · app.js · css)
 *    1 이름과 조사: 뚜루를 · 뚜루가 · 받침 · 로마자 · 숫자 · 이름 없으면 '문어' · 앱 조사 함수를 쓴다
 *    2 쪽지 표: TUTORIAL §3.6 차례 · 글이 그 표에 그대로 있다 (안내 글은 한 곳) · 2줄까지 · 줄마다 20자 안
 *    3 상태: 새 사람 켬 · 이름 있는 기록은 한 번 묻기 · [괜찮아] 는 새 기능만 · [안내 그만 볼래] 는 다 끔 · 켤 때 본 표시 지움 · 넘긴 객체를 안 바꿈
 *    4 쪽지 자리: 위아래 넓은 쪽 · 폭 280 · 좌우 16 안 · 꼬리는 카드 안
 *    5 글: 이모지 · 문어 마음 말 · 출석 재촉 말 없음
 */
'use strict';
var fs = require('fs');
var path = require('path');

var ROOT = path.resolve(__dirname, '..');
var VERBOSE = process.argv.indexOf('-v') >= 0;
var passes = 0, failures = 0;
function check(ok, label) { if (ok) { passes++; if (VERBOSE) console.log('  ok  ' + label); } else { failures++; console.log('  FAIL ' + label); } }
function section(name, fn) { console.log('== ' + name); try { fn(); } catch (e) { failures++; console.log('  FAIL (던짐) ' + (e && e.stack || e)); } }

var SRC = fs.readFileSync(path.join(ROOT, 'js', 'guide.js'), 'utf8');
var G = require(path.join(ROOT, 'js', 'guide.js'));
var HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
var APPJS = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8');
var CSS = fs.readFileSync(path.join(ROOT, 'css', 'guide.css'), 'utf8');
var DOC = fs.readFileSync(path.join(ROOT, 'docs', 'TUTORIAL.md'), 'utf8');
var EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

section('0 불러오기', function () {
  check(G && typeof G.init === 'function' && typeof G.wants === 'function', 'module.exports 로 불러진다');
  check(/root\.GUIDE = \{/.test(SRC), '전역 GUIDE');
  var code = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  check(!/Math\.random|fetch\(|XMLHttpRequest|localStorage|sessionStorage/.test(code), '난수 · 네트워크 · 저장소 직접 쓰기 없음 (본 표시는 앱이 넘긴 getUi/setUi 로만)');
  check(!/\bS\.|APP\.state/.test(code), '저장 기록 S 에 손대지 않는다');
  check(/navigator\.webdriver/.test(code) && /get\('guide'\)/.test(code), '자동 테스트 (webdriver) 에선 꺼짐 · ?guide=1 로 켬');
  check(G.init() === false && G.active() === false, 'node 에서 init 은 아무것도 안 한다');
  var gi = HTML.indexOf('src="js/guide.js"'), ai = HTML.indexOf('src="js/app.js"');
  check(gi > 0 && gi < ai, 'index.html: guide.js 가 app.js 앞에');
  check(HTML.indexOf('href="css/guide.css"') > 0, 'index.html: css/guide.css');
  check(/function guideInit\(\)/.test(APPJS) && /guideInit\(\);/.test(APPJS), 'app.js: 부팅 때 guideInit');
  check(/GUIDE\.settingsRows\(frag/.test(APPJS) && /'안내': 'guide'/.test(APPJS), 'app.js: 설정 › 안내 줄 · 접는 구역 이름');
  check(/calm: function \(\) \{ return !cer\.kind && !revealing; \}/.test(APPJS), 'app.js: 출발 · 귀가 연출 중엔 가로채지 않는다');
  check(/GUIDE\.up\(\)\)/.test(APPJS.slice(APPJS.indexOf('function badgeScreenQuiet'), APPJS.indexOf('function badgeScreenQuiet') + 900)), '배지 알림은 쪽지가 떠 있는 동안 기다린다');
  check(/prefers-reduced-motion|\.gd-still/.test(CSS) && /forced-colors/.test(CSS) && /Highlight/.test(CSS), 'css: 동작 줄이기 · 고대비');
  check(/min-height: 44px/.test(CSS), 'css: 누르는 곳 44px');
});

section('1 이름과 조사', function () {
  check(G.textOf('go', '뚜루')[0] === '뚜루를 산책에 부르는 단추야.' && G.textOf('go', '뚜루')[1] === '나갈지 집에 있을지는 뚜루가 정해.', '뚜루를 · 뚜루가');
  check(G.fill('{이름:을} {이름:이} {이름:은}', '하늘') === '하늘을 하늘이 하늘은', '받침 있는 이름: 을 · 이 · 은');
  check(G.fill('{이름:이}', 'Tom') === 'Tom이' && G.fill('{이름:이}', 'Bo') === 'Bo가', '로마자: m 끝은 받침');
  check(G.fill('{이름:이}', '3') === '3이' && G.fill('{이름:이}', '2') === '2가', '숫자: 읽는 소리');
  check(G.fill('{이름:이}', '') === '문어가' && G.fill('{이름:을}', '  ') === '문어를', '이름이 없으면 문어');
  var got = []; G.fill('{이름:이}', '뚜루', function (w, p) { got.push(w + '|' + p); return '가'; });
  check(got.join() === '뚜루|이', '앱 조사 함수 (giftJosa) 를 이름 · 짧은 조사로 부른다');
  check(G.fill('{이름:이}', '뚜루', function () { return null; }) === '뚜루가', '앱 함수가 답을 못 주면 안의 규칙');
});

section('2 쪽지 표', function () {
  var ids = G.NOTES.map(function (n) { return n.id; });
  var order = ['box', 'pet', 'go', 'together', 'pin', 'skip', 'table', 'mine', 'door', 'settings', 'album', 'backlog', 'decor', 'face', 'photo', 'badge'];
  var pos = ids.map(function (i) { return order.indexOf(i); });
  check(pos.every(function (p) { return p >= 0; }) && pos.every(function (p, i) { return !i || p > pos[i - 1]; }), '§3.6 표의 차례 (' + ids.join(' ') + ')');
  check(ids.length === new Set(ids).size, 'id 가 겹치지 않는다');
  G.NOTES.forEach(function (n) {
    var t = G.textOf(n.id, '뚜루');
    check(t.length >= 1 && t.length <= 2, n.id + ': 2줄까지');
    check(t.every(function (l) { return l.length <= 20; }), n.id + ': 줄마다 20자 안 (' + t.map(function (l) { return l.length; }).join(',') + ')');
    check(t.every(function (l) { return DOC.indexOf(l) >= 0; }), n.id + ': 글이 TUTORIAL §3.6 표에 그대로 있다 (안내 글은 한 곳)');
    check(typeof n.sel === 'string' && /^#[a-z-]+$/.test(n.sel) && HTML.indexOf('id="' + n.sel.slice(1) + '"') > 0, n.id + ': 대상 ' + n.sel + ' 이 index.html 에 있다');
  });
  check(G.NOTES.filter(function (n) { return n.fresh; }).map(function (n) { return n.id; }).join() === 'decor,photo', '새 기능 (누구에게나 처음): 꾸미기 · 사진');
  check(G.noteById('go').sel === G.noteById('skip').sel, 'go · skip 은 같은 큰 단추 (집에 있나 · 나가 있나로 가른다)');
});

section('3 상태', function () {
  check(G.modeOf({}, false) === 'on' && G.modeOf(null, false) === 'on', '새 사람: 켬');
  check(G.modeOf({}, true) === 'ask', '이름이 있는 기록 (주인 포함): 한 번 묻기');
  check(G.modeOf({ guide: 'off' }, false) === 'off' && G.modeOf({ guide: 'on' }, true) === 'on' && G.modeOf({ guide: 'x' }, true) === 'ask', '정해 둔 값은 그대로 · 엉터리 값은 처음처럼');
  check(G.wants('go', {}, false) && !G.wants('go', { tips: { go: '2026-12-11' } }, false), '켬: 안 본 쪽지만');
  check(!G.wants('go', {}, true) && G.wants('photo', {}, true), '묻기 전: 새 기능만');
  var no = G.apply({ guide: 'ask' }, 'no');
  check(no.guide === 'off' && no.guideNew === true && !G.wants('settings', no, true) && G.wants('photo', no, true), '[괜찮아]: 끔 · 새 기능은 처음 한 번 (§5.5)');
  var stop = G.apply(no, 'stop');
  check(stop.guide === 'off' && stop.guideNew === false && !G.wants('photo', stop, true), '[안내 그만 볼래]: 새 기능까지 끈다');
  var yes = G.apply({ guide: 'ask', guideNew: true }, 'yes');
  check(yes.guide === 'on' && !('guideNew' in yes), '[응, 알려 줘]: 켬');
  var seen = G.markSeen({ guide: 'on', keep: 1 }, 'go', '2026-12-11');
  check(seen.tips.go === '2026-12-11' && seen.keep === 1, '본 표시: 날짜 · 다른 칸은 그대로');
  var re = G.apply(seen, 'on');
  check(re.guide === 'on' && Object.keys(re.tips).length === 0, '설정에서 켤 때 본 표시를 지운다');
  var off = G.apply(seen, 'off');
  check(off.guide === 'off' && off.tips.go === '2026-12-11' && off.guideNew === false, '설정에서 끔: 본 표시는 남기고 새 기능도 끔');
  var src = { guide: 'on', tips: { go: '1' } }; G.markSeen(src, 'door', '2'); G.apply(src, 'on');
  check(src.tips.door === undefined && src.tips.go === '1', '넘긴 객체는 안 바꾼다');
  check(G.apply({}, 'init', 'name').guide === 'ask' && G.apply({}, 'init', '').guide === 'on', '처음 읽을 때 한 번 정해 둔다');
  check(!G.wants('nope', {}, false), '모르는 id 는 안 뜬다');
});

section('4 쪽지 자리', function () {
  var low = G.place({ left: 300, top: 640, right: 344, bottom: 684, width: 44, height: 44 }, 360, 740, 280, 110);
  check(!low.down && low.top + 110 <= 640, '아래가 좁으면 위에 (' + low.top + ')');
  check(low.left >= 16 && low.left + low.width <= 344 && low.width <= 280, '좌우 16 안 · 폭 280');
  check(low.tail >= 12 && low.tail <= low.width - 12, '꼬리는 카드 안 (' + low.tail + ')');
  var high = G.place({ left: 8, top: 40, right: 52, bottom: 84, width: 44, height: 44 }, 360, 740, 280, 110);
  check(high.down && high.top >= 84 && high.left === 16, '위가 좁으면 아래에 · 왼쪽 끝도 16 안');
  var narrow = G.place({ left: 100, top: 300, right: 150, bottom: 350, width: 50, height: 50 }, 240, 400, 280, 90);
  check(narrow.width <= 208 && narrow.left >= 16, '좁은 화면: 폭이 줄어든다 (' + narrow.width + ')');
});

section('5 글', function () {
  var all = G.NOTES.map(function (n) { return G.textOf(n.id, '뚜루').join(' '); }).concat(Object.keys(G.TEXT).map(function (k) { var v = G.TEXT[k]; return Array.isArray(v) ? v.join(' ') : v; })).join(' ');
  check(!EMOJI.test(all) && !/[★♥♡✓✔→←]/.test(all), '이모지 · 기호 없음');
  check(!/좋아해|기다렸대|보고 싶었대|고마워해|기뻐|슬퍼/.test(all), '윤슬은 문어 마음을 말하지 않는다 (§4-8)');
  check(!/오랜만|일째|아직 안 불렀|잘했어/.test(all), '출석 · 재촉 · 칭찬 쪽지 없음 (§3.7 · §4-9)');
  check(G.TEXT.stopped === '안내는 설정에서 다시 켤 수 있어.', '그만 볼래 토스트 (§5.4)');
});

console.log((failures ? 'FAILED: ' : '') + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
