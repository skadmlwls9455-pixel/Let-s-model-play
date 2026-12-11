#!/usr/bin/env node
/* tools/test-badges.js - 배지 v0 장부 (js/badges.js) 시험. node 만, 의존성 없음. 실패하면 exit 1.
 *
 *   node tools/test-badges.js          (-v: 통과한 검사도 한 줄씩)
 *
 * docs/ACHIEVEMENTS.md §2 · §3 · §8.3 · §9.1:
 *    0 불러오기: module.exports + 전역 BADGES, DOM / Math.random 없음 · 문어 두뇌 쪽에 배지가 안 들어감
 *    1 카탈로그: 12개 · 그림 · 조개는 놀이 배지 셋 (합 25) · 문어 기록은 숨김 · 조개 없음 · 기한 · 연속 칸 없음 · 감정 말 · 기호 없음
 *    2 사실에서 세기: 이름 · 첫 산책 (집 · 빈 차례도) · 함께한 날 (띄엄띄엄) · 달리기 · 내 모습 · 가구 · 문어 기록 넷 · 오류 차례 빼기 · '내 손으로' 는 아직 꺼짐
 *    3 check: 처음 센 때만 retro · 같은 배지 두 번 안 적힘 · 문어 기록에 chosenBy
 *    4 알림: notice 글 · 문어 반응 여부 · pending / markSeen
 *    5 받기: 조개 배지만 · 두 번 눌러도 한 번
 *    6 normalize: 같은 id 는 이른 것 · 모르는 칸 · 모르는 id 지킴 · 깨진 값
 */
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var ROOT = path.resolve(__dirname, '..');
var VERBOSE = process.argv.indexOf('-v') >= 0;
var passes = 0, failures = 0;
function check(ok, label) { if (ok) { passes++; if (VERBOSE) console.log('  ok  ' + label); } else { failures++; console.log('  FAIL ' + label); } }
function section(name, fn) { console.log('== ' + name); try { fn(); } catch (e) { failures++; console.log('  FAIL (던짐) ' + (e && e.stack || e)); } }

var SRC = fs.readFileSync(path.join(ROOT, 'js', 'badges.js'), 'utf8');
var B = require(path.join(ROOT, 'js', 'badges.js'));
var WORLD = require(path.join(ROOT, 'js', 'world.js'));
var NODES = WORLD.nodes;
var DK = '2026-12-11';

function base() { return { octopus: { name: null, days: [], visits: {} }, room: {}, trips: [], settings: {} }; }
function trip(o) { return Object.assign({ status: 'done', by: 'demo-rules', kind: 'out', date: DK, endedAt: 1 }, o); }
function ext(o) { return Object.assign({ runs: 0, lookChanged: false, nodes: NODES }, o); }
function ids(list) { return list.map(function (x) { return x.id; }).sort(); }

section('0 불러오기', function () {
  var sb = { window: {}, console: console };
  vm.createContext(sb); vm.runInContext(SRC, sb);
  check(typeof sb.BADGES === 'object' && typeof sb.BADGES.check === 'function', '전역 BADGES');
  check(typeof B.evaluate === 'function', 'module.exports');
  check(!/Math\.random/.test(SRC), 'Math.random 없음');
  check(!/document\.|localStorage|window\./.test(SRC), 'DOM · 저장소 없음');
  check(!/badge/i.test(fs.readFileSync(path.join(ROOT, 'js', 'brain.js'), 'utf8')), '두뇌(js/brain.js) 에 배지 없음');
  var app = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8'), i = app.indexOf('function brainInput('), body = app.slice(i, app.indexOf('\n  }\n', i));
  check(i > 0 && !/badge|claim/i.test(body), '문어에게 묻는 입력 (brainInput) 에 배지 · 조개 받기 없음');
});

section('1 카탈로그', function () {
  check(B.LIST.length === 12, '배지 12개');
  var man = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'manifest.json'), 'utf8'));
  B.LIST.forEach(function (b) {
    check(fs.existsSync(path.join(ROOT, 'assets', 'badges', b.id + '.png')), '그림 있음 ' + b.id);
    check(!!man['badge.' + b.id], 'manifest badge.' + b.id);
  });
  var sum = 0; B.LIST.forEach(function (b) { if (b.reward && b.reward.shells) sum += b.reward.shells; });
  check(sum === 25, '조개 합 25 (' + sum + ')');
  check(B.LIST.every(function (b) { return !(b.reward && b.reward.shells) || b.family === 'play'; }), '조개는 놀이 배지에만');
  check(['place_first', 'place_10'].every(function (id) { return !B.BY_ID[id].reward; }), '꾸미기 배지 조개 없음');
  check(B.LIST.filter(function (b) { return b.family === 'octo'; }).every(function (b) { return b.tier === 'hidden' && !b.reward; }), '문어 기록 = 숨김 · 보상 없음');
  check(B.LIST.filter(function (b) { return b.family === 'us'; }).every(function (b) { return !(b.reward && b.reward.shells); }), '우리 둘 조개 없음');
  check(!/expires|until|streak|deadline|daily/.test(SRC), '기한 · 연속 칸 없음');
  var words = [];
  B.LIST.forEach(function (b) { words.push(B.nameOf(b, '뽈뽈'), b.short, b.how); });
  Object.keys(B.TEXT).forEach(function (k) { var v = B.TEXT[k]; words.push(typeof v === 'function' ? v(3, '뽈뽈') : v); });
  var all = words.join('\n');
  check(!/연속|매일|한정|마감|놓치면|좋아|사랑|싫어|자랑|최고|잘했|멋져|기뻐|축하/.test(all), '감정 · 재촉 말 없음');
  check(!/[\u{1F300}-\u{1FAFF}☀-➿♪★☆♥]/u.test(all), '이모지 · 기호 없음');
  check(!/\d+\s*\/\s*\d+|%/.test(all), '전체 개수 · 완성률 없음');
});

section('2 사실에서 세기', function () {
  var S = base();
  check(B.evaluate(S, ext()).length === 0, '새 기록 = 없음');
  S.octopus.name = '뽈뽈';
  check(ids(B.evaluate(S, ext())).join() === 'hello', '이름 → 안녕');
  check(B.nameOf(B.BY_ID.hello, '뽈뽈') === '안녕, 뽈뽈', '이름이 든 배지 이름');
  S.trips = [trip({ kind: 'out', by: 'legacy' })];
  check(ids(B.evaluate(S, ext())).indexOf('send_off') < 0, '옛 포스터 차례는 안 셈');
  S.trips = [trip({ kind: 'home', date: '2026-12-09' })];
  var e = B.evaluate(S, ext()), so = e.filter(function (x) { return x.id === 'send_off'; })[0];
  check(!!so && so.on === '2026-12-09', '집에 있던 날도 첫 산책 · 날짜');
  S.trips = [trip({ kind: 'empty', fallback: true })];
  e = ids(B.evaluate(S, ext()));
  check(e.indexOf('send_off') >= 0 && e.indexOf('still_day') < 0, '오류로 비운 차례 = 산책은 물었지만 가만히 있던 날 아님');
  S.trips = [trip({ kind: 'empty' })];
  check(ids(B.evaluate(S, ext())).indexOf('still_day') >= 0, '진짜 빈 차례 → 가만히 있던 날');
  S.trips = [trip({ kind: 'empty', status: 'running' })];
  check(ids(B.evaluate(S, ext())).indexOf('still_day') < 0, '끝나지 않은 차례는 안 셈');

  S = base(); S.octopus.name = 'a';
  S.octopus.days = ['2026-01-01', '2026-03-01', '2026-05-01', '2026-06-01', '2026-08-01', '2026-10-01'];
  check(ids(B.evaluate(S, ext())).indexOf('days_7') < 0, '함께한 날 6일 = 아직');
  S.octopus.days.push('2026-02-01');
  e = B.evaluate(S, ext()).filter(function (x) { return x.id === 'days_7'; })[0];
  check(!!e && e.on === '2026-10-01', '띄엄띄엄 7일 → 일곱 날 친구 · 일곱째 날');

  S = base(); S.octopus.name = 'a';
  check(ids(B.evaluate(S, ext({ runs: 1 }))).indexOf('runner_first') >= 0, '달리기 1판');
  check(ids(B.evaluate(S, ext({ runs: 29 }))).indexOf('runner_30') < 0, '달리기 29판 = 아직');
  check(ids(B.evaluate(S, ext({ runs: 30 }))).indexOf('runner_30') >= 0, '달리기 30판');
  check(ids(B.evaluate(S, ext({ lookChanged: true }))).indexOf('my_look') >= 0, '내 모습');
  S.room.layout = { sb_snowman: [0.5, 0.9, 0, 1, 'auto'] };
  check(ids(B.evaluate(S, ext())).indexOf('place_first') < 0, '계절 상자가 처음 놓아 준 자리만 → 아직 (사람이 옮긴 게 아니다)');
  S.room.layout = { sofa: [0, 0, 0, 1] };
  check(ids(B.evaluate(S, ext())).indexOf('place_first') >= 0, '가구 하나 옮김 → 여기 어때?');
  var L = {}; for (var i = 0; i < 12; i++) L['f' + i] = [0, 0, 0, 1]; S.room.layout = L;
  check(ids(B.evaluate(S, ext())).indexOf('place_10') < 0, "'내 손으로' 는 아직 꺼짐 (later)");

  S = base(); S.octopus.name = 'a';
  var keys = Object.keys(NODES).slice(0, 10); keys.forEach(function (k) { S.octopus.visits[k] = 1; }); S.octopus.visits.door_out = 9;
  S.trips = [trip({ by: 'mcp' })];
  var f10 = B.evaluate(S, ext()).filter(function (x) { return x.id === 'first_10'; })[0];
  check(!!f10 && f10.by === 'model', '처음 가 본 곳 10곳 · 모델이 고름');
  delete S.octopus.visits[keys[0]];
  check(ids(B.evaluate(S, ext())).indexOf('first_10') < 0, '9곳 (door_out 빼고) = 아직');
  S.octopus.visits = { nope_room: 5 };
  check(ids(B.evaluate(S, ext())).indexOf('first_10') < 0, '모르는 방은 안 셈');

  S = base(); S.octopus.name = 'a';
  var byCorner = {}; Object.keys(NODES).forEach(function (k) { var c = NODES[k].corner; if (!byCorner[c]) byCorner[c] = k; });
  ['hands', 'sea', 'sky', 'signs', 'numbers', 'sounds', 'home'].forEach(function (c) { S.octopus.visits[byCorner[c]] = 1; });
  if (byCorner.wild) S.octopus.visits[byCorner.wild] = 1;
  S.trips = [trip({ by: 'demo-rules' }), trip({ by: 'mcp' })];
  check(ids(B.evaluate(S, ext())).indexOf('eight_ways') < 0, '일곱 코너 + 서가 = 아직');
  S.octopus.visits[byCorner.mind] = 1;
  var ew = B.evaluate(S, ext()).filter(function (x) { return x.id === 'eight_ways'; })[0];
  check(!!ew && ew.by === 'mixed', '여덟 코너 → 여덟 갈래 · 섞임');

  S = base(); S.octopus.name = 'a';
  S.trips = [trip({ kind: 'home', by: 'human', date: '2026-12-02', endedAt: 5 }), trip({ kind: 'home', by: 'demo-rules', date: '2026-12-01', endedAt: 2 })];
  var sh = B.evaluate(S, ext()).filter(function (x) { return x.id === 'stay_home'; })[0];
  check(!!sh && sh.by === 'demo-rules' && sh.on === '2026-12-01', '오늘은 집 = 처음 그날 · 고른 이');
});

section('3 check', function () {
  var S = base(); S.octopus.name = '뽈뽈'; S.trips = [trip({ kind: 'home', date: '2026-12-01' })];
  var add = B.check(S, ext(), DK, 1000);
  check(add.length === 3 && add.every(function (g) { return g.retro; }), '처음 센 때 찾은 것 = retro (' + ids(add) + ')');
  check(add.filter(function (g) { return g.id === 'send_off'; })[0].on === '2026-12-01', 'retro 날짜 = 사실의 날짜');
  check(add.filter(function (g) { return g.id === 'hello'; })[0].on === DK, '날짜를 모르면 오늘');
  check(add.filter(function (g) { return g.id === 'stay_home'; })[0].chosenBy === 'demo-rules', '문어 기록에 chosenBy');
  check(!('chosenBy' in add.filter(function (g) { return g.id === 'hello'; })[0]), '다른 배지엔 chosenBy 없음');
  check(S.user.badges.at === 1000, 'at 적힘');
  check(B.check(S, ext(), DK, 2000).length === 0, '두 번 세도 같은 배지 안 적힘');
  var add2 = B.check(S, ext({ runs: 1 }), '2026-12-12', 3000);
  check(add2.length === 1 && add2[0].id === 'runner_first' && add2[0].retro === false && add2[0].on === '2026-12-12', '그 뒤 새 배지 = retro 아님 · 오늘');
  var F = base(); B.check(F, ext(), DK, 10); F.octopus.name = 'x';
  var a3 = B.check(F, ext(), DK, 20);
  check(a3.length === 1 && a3[0].retro === false, '새 게임: 이름 지은 뒤 배지는 retro 아님');
});

section('4 알림', function () {
  var S = base(); S.octopus.name = '뽈뽈'; B.check(S, ext(), DK, 1);
  var p = B.pending(S); check(p.length === 1, 'pending 1');
  var n = B.notice(S, p, '뽈뽈'); check(n.text === '지난 기록에서 배지 1개를 찾았어' && n.react === false, '옛 기록: 토스트만 (' + n.text + ')');
  B.markSeen(S, ['hello'], DK, null); check(B.pending(S).length === 0, 'markSeen');
  B.check(S, ext({ runs: 1, lookChanged: true }), DK, 2);
  p = B.pending(S); n = B.notice(S, p, '뽈뽈');
  check(n.text === '배지 2개 · 상자에 콩! 외' && n.react === true, '여럿: ' + n.text);
  B.markSeen(S, p.map(function (g) { return g.id; }), DK, 'demo-rules');
  check(S.user.badges.seen.filter(function (x) { return x.by === 'demo-rules' && x.glyph === '오!'; }).length === 2, "seen 에 by demo-rules · '오!'");
  S.trips = [trip({ kind: 'home' })]; B.check(S, ext({ runs: 1, lookChanged: true }), DK, 3);
  p = B.pending(S).filter(function (g) { return g.id === 'stay_home'; });
  n = B.notice(S, p, '뽈뽈');
  check(n.text === '문어 기록 하나 · 오늘은 집 · 데모 규칙' && n.react === false, '문어 기록: 반응 없음 · 데모 규칙 (' + n.text + ')');
  var M = base(); M.octopus.name = 'a'; M.trips = [trip({ kind: 'home', by: 'mcp' })]; M.badges = { at: 1 };
  B.check(M, ext(), DK, 5); n = B.notice(M, B.pending(M).filter(function (g) { return g.id === 'stay_home'; }), 'a');
  check(n.text === '문어 기록 하나 · 오늘은 집', '모델이 고른 길이면 끝말 없음');
  check(B.view(S, '뽈뽈').filter(function (v) { return v.id === 'runner_first'; })[0].reacted === true, 'view: 문어 반응 줄');
});

section('5 받기', function () {
  var S = base(); S.octopus.name = 'a'; S.badges = { at: 1 };
  check(B.claim(S, 'runner_first', DK) === 0, '받기 전 = 0');
  B.check(S, ext({ runs: 30, lookChanged: true }), DK, 2);
  check(B.claimable(S).sort().join() === 'my_look,runner_30,runner_first', 'claimable');
  check(B.claim(S, 'runner_30', DK) === 15, '조개 15');
  check(B.claim(S, 'runner_30', DK) === 0, '두 번째 = 0');
  check(S.user.badges.claimed.filter(function (c) { return c.id === 'runner_30'; }).length === 1, '장부 한 줄');
  check(B.claim(S, 'hello', DK) === 0, '조개 없는 배지 = 0');
  check(B.claim(S, 'nope', DK) === 0, '없는 배지 = 0');
  var v = B.view(S, 'a').filter(function (x) { return x.id === 'runner_30'; })[0];
  check(v.claimed && v.shells === 15, 'view: 받음');
});

section('6 normalize', function () {
  var S = base();
  S.badges = { got: [{ id: 'hello', on: '2026-12-05' }, { id: 'hello', on: '2026-12-01' }, 'junk', { id: 'future_badge', on: '2026-12-02' }, { on: 'x' }], seen: null, claimed: [{ id: 'runner_first', on: DK }], featured: 'hello', extra: 7 };
  B.normalize(S);
  check(S.user.badges.got.length === 2, '같은 id 하나 · 깨진 줄 버림');
  check(S.user.badges.got.filter(function (g) { return g.id === 'hello'; })[0].on === '2026-12-01', '이른 것을 남김');
  check(S.user.badges.got.some(function (g) { return g.id === 'future_badge'; }), '모르는 id 지킴');
  check(Array.isArray(S.user.badges.seen) && S.user.badges.seen.length === 0, '깨진 seen → []');
  check(S.user.badges.extra === 7 && S.user.badges.featured === 'hello', '모르는 칸 지킴');
  check(S.user.badges.at === 0, 'at 없음 → 0');
  var once = JSON.stringify(S.user.badges); B.normalize(S);
  check(JSON.stringify(S.user.badges) === once, '멱등');
  check(B.view(S, 'a').every(function (v) { return v.id !== 'future_badge'; }), '모르는 id 는 숨김');
  var G = { badges: 'garbage' }; B.normalize(G); check(Array.isArray(G.user.badges.got), '문자열 → 빈 블록');
  var Mg = { user: { shells: 3, badges: { got: [{ id: 'hello', on: '2026-12-03' }], at: 0 } }, badges: { got: [{ id: 'hello', on: '2026-12-01' }, { id: 'send_off', on: '2026-12-02' }], seen: [{ id: 'hello', on: '2026-12-01' }], at: 5, odd: 1 } };
  B.normalize(Mg);
  check(!('badges' in Mg) && Mg.user.shells === 3, '12-11 첫 판 자리 (S.badges) 는 살림 칸으로 옮기고 지운다 · 다른 살림 칸 그대로');
  check(Mg.user.badges.got.map(function (g) { return g.id + '@' + g.on; }).join() === 'hello@2026-12-01,send_off@2026-12-02' && Mg.user.badges.seen.length === 1 && Mg.user.badges.at === 5 && Mg.user.badges.odd === 1, '옮길 때 합침 (같은 id 는 이른 것 · at · 모르는 칸)');
});

console.log('\n' + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
