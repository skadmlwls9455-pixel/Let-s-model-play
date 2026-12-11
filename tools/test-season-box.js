#!/usr/bin/env node
/* tools/test-season-box.js - 계절 상자 v0 (js/season-box.js) 시험. node 만, 의존성 없음. 실패하면 exit 1.
 *
 *   node tools/test-season-box.js          (-v: 통과한 검사도 한 줄씩)
 *
 *    0 불러오기: module.exports + 전역 SEASON_BOX · 난수 / 네트워크 / 저장소 직접 쓰기 없음 · 앱 · 장면 연결 (index.html · app.js · scene3d.js)
 *    1 들어오는 때: 달력으로 (그 철 첫날부터) · 철이 지나도 남는다 · 출시 (12월) 엔 가을 · 겨울
 *    2 꺼내기: 하루 하나 · 정해진 차례 (지금 철 먼저) · 중복 없음 · 놓친 날은 쌓이지 않는다 · 다 꺼내면 'all'
 *    3 저장: 추가만 · 깨진 줄 · 겹친 줄만 정리 · 모르는 가구 id 는 둔다 · 안 가진 가구는 다락에 못 둔다
 *    4 가구 표: id · 이름 · 치수 · 장면 메시 · 가구 줄 그림이 짝을 이룬다
 *    5 글: 이모지 · 재촉 · 한정 · 남은 날 말 없음 · 조사
 */
'use strict';
var fs = require('fs');
var path = require('path');

var ROOT = path.resolve(__dirname, '..');
var VERBOSE = process.argv.indexOf('-v') >= 0;
var passes = 0, failures = 0;
function check(ok, label) { if (ok) { passes++; if (VERBOSE) console.log('  ok  ' + label); } else { failures++; console.log('  FAIL ' + label); } }
function section(name, fn) { console.log('== ' + name); try { fn(); } catch (e) { failures++; console.log('  FAIL (던짐) ' + (e && e.stack || e)); } }

var SRC = fs.readFileSync(path.join(ROOT, 'js', 'season-box.js'), 'utf8');
var B = require(path.join(ROOT, 'js', 'season-box.js'));
var HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
var APPJS = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8');
var S3D = fs.readFileSync(path.join(ROOT, 'js', 'scene3d.js'), 'utf8');
var EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
function fresh() { return { user: {} }; }

section('0 불러오기', function () {
  check(B && typeof B.open === 'function' && typeof B.normalize === 'function', 'module.exports 로 불러진다');
  check(/var SEASON_BOX = \(function/.test(SRC), '전역 SEASON_BOX');
  var code = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  check(!/Math\.random|fetch\(|XMLHttpRequest|localStorage|sessionStorage|Date\.now|new Date/.test(code), '난수 · 네트워크 · 저장소 · 시계를 직접 쓰지 않는다 (오늘은 앱이 넘긴다)');
  var si = HTML.indexOf('src="js/season-box.js"'), ai = HTML.indexOf('src="js/app.js"');
  check(si > 0 && si < ai, 'index.html: season-box.js 가 app.js 앞에');
  check(/SEASON_BOX\.normalize\(s\)/.test(APPJS), 'app.js: 불러올 때 정리');
  check(/sbSection\(frag\)/.test(APPJS) && /function sbOpen\(\)/.test(APPJS), 'app.js: 살림 시트 칸 · 꺼내기');
  check(/try \{ if \(scene\) sbSync\(\); \}/.test(APPJS), 'app.js: 장면을 만들 때 다락에 둔 가구를 되살린다');
  check(/seasonFurn: seasonFurn/.test(S3D) && /function seasonFurn\(list, layout, items\)/.test(S3D), 'scene3d.js: seasonFurn');
  check(!/\['sofa', 'crate'\]\.forEach/.test(S3D) && !/\['sofa', 'crate', 'blanket'\]\.forEach/.test(S3D), 'scene3d.js: 가구 목록을 FURN 에서 읽는다 (소파 · 상자만 적은 줄이 없다)');
  var ub = APPJS.indexOf('function sbSection'), seg = APPJS.slice(ub, ub + 2400);
  check(!/has-gift|classList\.toggle\('due'/.test(seg), '알림 점 없음 (살림 꼬리표 금빛 점은 배지 조개 · 주간 선물만)');
});

section('1 들어오는 때', function () {
  var ids = function (dk) { return B.arrived(dk).map(function (s) { return s.key; }).join(','); };
  check(ids('2026-08-31') === '', '가을 전엔 아무 세트도 없다');
  check(ids('2026-09-01') === 'autumn-2026', '가을 첫날부터 가을 세트');
  check(ids('2026-12-11') === 'winter-2026,autumn-2026', '출시 (12월): 겨울 · 가을 (새 것부터)');
  check(ids('2027-07-01') === 'winter-2026,autumn-2026', '철이 지나도 남는다');
  check(B.arrived('나쁜 날').length === 0, '날짜가 아니면 빈 목록');
  check(B.seasonOf('2026-12-11') === 'winter' && B.seasonOf('2027-02-28') === 'winter' && B.seasonOf('2026-10-01') === 'autumn' && B.seasonOf('2027-04-01') === 'spring' && B.seasonOf('2027-07-01') === 'summer', '철 = 달 (장면과 같은 규칙)');
  check(B.order('2026-12-11')[0].id === 'sb_snowman', '12월: 겨울 세트 먼저');
  check(B.order('2026-10-01').map(function (x) { return x.id; }).join(',') === 'sb_pumpkin,sb_acorn,sb_leafrug', '10월: 가을 세트만');
  var oct27 = B.order('2027-10-01').map(function (x) { return x.season; });
  check(oct27[0] === 'autumn' && oct27[3] === 'winter', '다음 해 가을: 지금 철 (가을) 먼저, 겨울은 그 뒤');
});

section('2 꺼내기', function () {
  var S = fresh(), d1 = '2026-12-11';
  check(B.status(S, d1) === 'ready', '처음엔 오늘 하나 꺼낼 수 있다');
  var a = B.open(S, d1);
  check(a && a.id === 'sb_snowman' && a.name === '눈사람 인형' && a.seasonName === '겨울', '첫 가구: 눈사람 인형 (겨울)');
  check(B.status(S, d1) === 'took' && B.open(S, d1) === null, '같은 날 두 번은 안 된다');
  check(S.user.seasonBox.got.length === 1 && S.user.seasonBox.day === d1, '저장: got 한 줄 · day');
  var b = B.open(S, '2026-12-20');
  check(b && b.id === 'sb_logs' && S.user.seasonBox.got.length === 2, '며칠 뒤에 열어도 하나만 (놓친 날은 쌓이지 않는다)');
  var seen = {}, dup = false, n = 2;
  ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'].forEach(function (d) { var x = B.open(S, d); if (x) { if (seen[x.id]) dup = true; seen[x.id] = 1; n++; } });
  check(n === 6 && !dup && !seen.sb_snowman && !seen.sb_logs, '여섯 개를 겹치지 않게 다 꺼낸다');
  check(B.status(S, '2026-12-25') === 'all' && B.open(S, '2026-12-25') === null, '다 꺼내면 all · 더 안 나온다');
  var S2 = fresh(); B.open(S2, '2026-10-05');
  check(S2.user.seasonBox.got[0].id === 'sb_pumpkin', '가을에 시작하면 가을 가구부터');
  check(B.open(fresh(), '2026-08-01') === null && B.status(fresh(), '2026-08-01') === 'all', '세트가 아직 없으면 꺼낼 게 없다');
  check(B.open(fresh(), 'x') === null, '날짜가 아니면 안 꺼낸다');
});

section('3 저장', function () {
  var S = { user: { seasonBox: { got: [{ id: 'sb_acorn', on: '2026-12-01' }, { id: 'sb_acorn', on: '2026-12-02' }, null, { id: 7 }, { id: 'sb_future', on: 'bad' }], day: 3, out: { sb_acorn: true, sb_snowman: true, sb_future: 'yes' } } } };
  B.normalize(S);
  var b = S.user.seasonBox;
  check(b.got.length === 2 && b.got[0].id === 'sb_acorn' && b.got[1].id === 'sb_future', '겹친 줄 · 깨진 줄만 빼고 모르는 id 는 둔다');
  check(b.got[1].on === null && b.day === null, '날짜가 아닌 값은 null');
  check(b.out.sb_acorn === true && !b.out.sb_snowman && !b.out.sb_future, '안 가진 가구 · true 가 아닌 값은 다락에서 뺀다');
  check(B.view(S).map(function (x) { return x.id; }).join(',') === 'sb_acorn', '살림 칸엔 아는 가구만');
  check(B.setOut(S, 'sb_snowman', true) === false && B.setOut(S, 'sb_future', true) === false, '안 가진 가구 · 모르는 가구는 다락에 못 둔다');
  check(B.setOut(S, 'sb_acorn', false) === true && B.isOut(S, 'sb_acorn') === false && B.has(S, 'sb_acorn'), '상자에 넣어도 잃지 않는다');
  var S0 = {}; B.normalize(S0);
  check(Array.isArray(S0.user.seasonBox.got) && S0.user.seasonBox.got.length === 0, '빈 기록도 칸을 만든다');
  check(B.normalize(null) === null, 'null 은 그대로');
  var S3 = fresh(); B.open(S3, '2026-12-11'); B.setOut(S3, 'sb_snowman', true);
  check(JSON.stringify(B.sceneList(S3)) === '[{"id":"sb_snowman","out":true}]', '장면에 넘길 목록');
});

section('4 가구 표', function () {
  var ids = B.ids();
  check(ids.length === 6, '가구 여섯 (세트 둘 × 셋)');
  var names = {}; ids.forEach(function (id) { names[B.item(id).name] = 1; });
  check(Object.keys(names).length === 6, '이름이 겹치지 않는다');
  ids.forEach(function (id) {
    var it = B.item(id);
    check(/^sb_[a-z]+$/.test(id), id + ': id 꼴');
    check(it.w > 0 && it.w <= 0.6 && it.d > 0 && it.d <= 0.6 && it.h > 0 && it.h < 1.2, id + ': 치수 (다락에 들어갈 작은 가구)');
    check(it.name.length >= 3 && it.name.length <= 6 && !/[a-zA-Z]/.test(it.name), id + ': 이름 3~6자 한글');
    check(S3D.indexOf('      ' + id + ': function ()') > 0, id + ': 장면 메시 (SB_MESH)');
    check(APPJS.indexOf('    ' + id + ": ['") > 0, id + ': 가구 줄 그림 (FURN_ICON)');
  });
  check(B.SETS.every(function (s) { return /^\d{4}-\d{2}-01$/.test(s.from) && s.items.some(function (x) { return x.flat; }); }), '세트마다 첫날 · 깔개 하나');
  var m = APPJS.match(/sb_[a-z]+: \[('[^']{17}', ){12}'[^']{17}'\]/g) || [];
  check(m.length === 6, '가구 줄 그림 6 개 모두 17×13');
});

section('5 글', function () {
  var all = JSON.stringify(B.TEXT) + B.ids().map(function (id) { return B.item(id).name; }).join(' ');
  check(!EMOJI.test(all), '이모지 없음');
  check(!/오늘만|한정|놓치|서둘|얼른|남은 날|일 남|마감|매일 와|연속|출석|확률|뽑기/.test(all), '재촉 · 한정 · 남은 날 · 뽑기 말 없음');
  check(!/좋아해|기뻐|행복|신나|슬퍼|사랑/.test(all), '문어 마음 말 없음');
  check(B.tookLine('눈사람 인형', 'out') === '눈사람 인형을 꺼내서 다락에 뒀어.', '꺼냄 + 다락 (을)');
  check(B.tookLine('호박 걸상', 'box') === '호박 걸상을 꺼냈어.', '2D: 꺼내기만');
  check(B.tookLine('낙엽 깔개', 'full').indexOf('낙엽 깔개를 꺼냈어. ') === 0 && B.tookLine('낙엽 깔개', 'full').indexOf('빈자리가 없어서') > 0, '빈 칸이 없으면 상자에 (를)');
  check(B.tookLine('도토리 쿠션', 'out', function (w, p) { return '[' + p + ']'; }).indexOf('도토리 쿠션[을]') === 0, '앱 조사 함수를 쓴다 (앱의 giftJosa 처럼 조사만 돌려준다)');
  check(B.tookLine('눈사람 인형', 'out', function (w, p) { return p === '을' ? '을' : p; }) === '눈사람 인형을 꺼내서 다락에 뒀어.', '조사만 주는 함수여도 이름이 빠지지 않는다 (12-11 스모크 SB)');
  check(B.TEXT.intro.indexOf('계속 네 거야') > 0, '꺼낸 건 계속 남는다고 말한다');
});

console.log((failures ? 'FAILED: ' : '') + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
