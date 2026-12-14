#!/usr/bin/env node
/* tools/test-talk.js - 돌아와서 대화 v0 (js/talk.js) 시험. node 만, 의존성 없음. 실패하면 exit 1.
 *
 *   node tools/test-talk.js          (-v: 통과한 검사도 한 줄씩)
 *
 * docs/DIALOGUE_UI.md §4.5 · §5.12:
 *    0 불러오기: module.exports + 전역 TALK, DOM / Math.random / 네트워크 없음 · 문어 두뇌 쪽에 대화가 안 들어감 · 앱 연결
 *    1 열 수 있는 차례: 데모 두뇌의 나감 · 집만 (빈 차례 · 모델 · 사람 · 옛 기록 · 덜 끝남은 아님)
 *    2 칩: 차례 1 · 차례 2 (안 고른 것 · 뭐 봤어?) · 집 · 그만은 늘 끝
 *    3 대답: 사실만 (방 이름 둘까지 · 들판 · 밖 · 모의 방문 · 기억한 곳의 상태 · 반응 낱말 · 집 활동) · 감정 말 · 기호 · 이모지 없음
 *    4 기록: 칩 + 대답 두 줄 · 원문 그대로 · talked · [그만] 은 안 적음 · 모델 차례엔 안 적음
 *    5 normalize: 배열 아님 · 엉터리 줄 · 같은 id · 500 줄 (첫 인사 · 모델 줄은 남김) · 두 번 해도 같음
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

var SRC = fs.readFileSync(path.join(ROOT, 'js', 'talk.js'), 'utf8');
var T = require(path.join(ROOT, 'js', 'talk.js'));
var W = require(path.join(ROOT, 'js', 'world.js')); W = W.WORLD || W;
var DK = '2026-12-11';

function out(o) {
  return Object.assign({ id: 'trip_o', status: 'done', kind: 'out', by: 'demo', date: DK, events: [{ type: 'wrap_up', reaction: '폴짝' }],
    receipt: { rememberedIdx: 1, reaction: '폴짝', stops: [{ nodeId: 'hat', name: '모자', status: 'builtin' }, { nodeId: 'lock', name: '자물쇠', status: 'read' }, { nodeId: 'key', name: '열쇠', status: 'builtin' }] } }, o);
}
function home(o) {
  return Object.assign({ id: 'trip_h', status: 'done', kind: 'home', by: 'demo', date: DK,
    events: [{ type: 'stay_home', activity: 'nap', line: '담요 속에서 낮잠 잤어' }, { type: 'wrap_up', reaction: '졸림' }], receipt: { stops: [], reaction: '졸림' } }, o);
}
var EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

section('0 불러오기', function () {
  var sb = { window: {}, console: console };
  vm.createContext(sb); vm.runInContext(SRC, sb);
  var G = sb.window.TALK || sb.TALK; check(typeof G === 'object' && typeof G.answer === 'function', '전역 TALK');
  check(!/document\.|Math\.random|fetch\(|XMLHttpRequest|localStorage/.test(SRC), 'DOM · 난수 · 네트워크 · 저장 없음');
  var brain = fs.readFileSync(path.join(ROOT, 'js', 'brain.js'), 'utf8');
  check(!/TALK\.|S\.talk|어땠어/.test(brain), '문어 두뇌 쪽에 대화가 안 들어감 (두뇌 입력이 그대로)');
  var html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), app = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8');
  check(html.indexOf('<script src="js/talk.js"') > 0 && html.indexOf('<script src="js/talk.js"') < html.indexOf('<script src="js/app.js"'), 'index.html 이 app.js 보다 먼저 싣는다');
  check(/id="talk-chips"/.test(html) && /TALK\.normalize\(s\)/.test(app) && /\[12-T\]/.test(app), '칩 자리 · normalize 연결 · 앱 절');
});

section('1 열 수 있는 차례', function () {
  check(T.canTalk(out()) && T.canTalk(home()), '데모 두뇌의 나감 · 집');
  check(!T.canTalk(out({ kind: 'empty' })), '빈 차례는 없음 (설계: 빈 차례엔 대화 없음)');
  check(!T.canTalk(out({ by: 'mcp' })) && !T.canTalk(out({ by: 'human' })) && !T.canTalk(out({ by: 'legacy' })), '모델 · 사람 · 옛 기록 차례는 v0 에서 안 연다 (코드가 지은 말을 문어 입에 넣지 않게)');
  check(!T.canTalk(out({ status: 'running' })) && !T.canTalk(null) && !T.canTalk({}), '덜 끝남 · 빈 값');
  check(T.answer(out({ by: 'mcp' }), 'where', W) === null, '모델 차례엔 대답도 없다');
});

section('2 칩', function () {
  var o = out(), h = home();
  check(T.menu(o, 1).join() === 'where,how,stop', '차례 1: 어디 갔어? · 어땠어? · 그만');
  check(T.menu(o, 2, 'where').join() === 'saw,how,stop' && T.menu(o, 2, 'how').join() === 'saw,where,stop', '차례 2: 뭐 봤어? + 1에서 안 고른 것 + 그만');
  check(T.menu(h, 1).join() === 'did,how,stop', '집: 어디 갔어? 대신 뭐 했어?');
  check(T.menu(h, 2, 'did').join() === 'how,stop' && T.menu(h, 2, 'how').join() === 'did,stop', '집 차례 2: 안 고른 것 + 그만 (본 곳이 없어 뭐 봤어? 는 없다)');
  check(['where', 'how', 'saw', 'did', 'stop'].map(T.label).join('|') === '어디 갔어?|어땠어?|뭐 봤어?|뭐 했어?|그만', '칩 글');
  check(['where', 'how', 'saw', 'did', 'stop'].every(function (id) { return Array.from(T.label(id)).length <= 6; }), '칩 글 6자 안팎');
  check(T.answer(o, 'stop', W) === null && T.answer(o, 'nope', W) === null, '그만 · 모르는 칩엔 대답 없음');
});

section('3 대답 (사실만)', function () {
  var o = out(), h = home();
  check(T.answer(o, 'where', W) === '모자, 자물쇠에 갔어.', "어디 갔어? → 방 이름 둘까지 ('모자, 자물쇠에 갔어.')");
  check(T.answer(out({ receipt: { stops: [{ nodeId: 'hat', name: '모자', status: 'builtin' }, { nodeId: 'hat', name: '모자', status: 'builtin' }] } }), 'where', W) === '모자에 갔어.', '같은 방 두 번은 한 번');
  check(T.answer(out({ receipt: { stops: [{ wild: true, title: 'Quokka', status: 'read' }, { nodeId: 'door_out', url: 'https://a.example', name: 'a', status: 'simulated' }] } }), 'where', W) === '들판, 밖에 갔어.', '위키 · 모르는 곳 = 들판 · 바깥 주소 = 밖 (바깥 글 제목을 문어 말로 옮기지 않는다)');
  check(T.answer(out({ receipt: { stops: [{ nodeId: 'hat', name: '모자', status: 'simulated' }] } }), 'where', W) === '모자에 갔어. 모자 안은 못 봤어.', '모의 방문이면 그 사실 한 줄 더');
  check(T.answer(out({ receipt: { stops: [] } }), 'where', W) === '…', '들른 곳이 없으면 …');
  check(T.answer(o, 'saw', W) === '자물쇠 글을 읽었어.', '뭐 봤어? → 기억한 곳이 읽음이면 그 방 글');
  function sawOf(st) { return T.answer(out({ receipt: { rememberedIdx: 0, stops: [st] } }), 'saw', W); }
  check(sawOf({ nodeId: 'hat', name: '모자', status: 'builtin' }) === '책장 메모를 읽었어.', '책장 메모');
  check(sawOf({ nodeId: 'hat', name: '모자', status: 'simulated' }) === '안은 못 봤어.', '모의 방문');
  check(sawOf({ nodeId: 'hat', name: '모자', status: 'failed' }) === '닫혀 있었어.', '못 읽음');
  check(sawOf({ wild: true, title: 'X', status: 'read' }) === '들판에서 글 하나를 읽었어.', '들판에서 읽음 (제목을 옮기지 않는다)');
  check(T.answer(out({ receipt: { rememberedIdx: -1, stops: [{ nodeId: 'hat', name: '모자', status: 'failed' }] } }), 'saw', W) === '닫혀 있었어.', '기억한 곳이 없으면 첫 곳');
  check(T.answer(o, 'how', W) === '폴짝', '어땠어? → 이미 고른 반응 낱말 하나 (문장 · 느낌 말을 짓지 않는다)');
  check(T.answer(out({ receipt: { stops: [], reaction: null }, events: [] }), 'how', W) === '…', '반응이 없으면 …');
  check(T.answer(out({ receipt: { stops: [], reaction: '😀' } }), 'how', W) === '…', '모르는 반응 (이모지 등) 은 …');
  check(T.answer(h, 'did', W) === '담요 속에서 낮잠 잤어.', '뭐 했어? → 집 활동의 한 줄 (world 메모)');
  check(T.answer(home({ events: [{ type: 'stay_home', activity: 'nope' }] }), 'did', W) === '…', '모르는 활동은 …');
  check(T.answer(h, 'how', W) === '졸림', '집 · 어땠어? → 반응 낱말');
  var all = [];
  W.homeActivities.forEach(function (a) { all.push(T.answer(home({ events: [{ type: 'stay_home', activity: a.id }] }), 'did', W)); });
  Object.keys(W.nodes).forEach(function (k) { var n = W.nodes[k]; all.push(T.answer(out({ receipt: { rememberedIdx: 0, stops: [{ nodeId: k, name: n.name, status: 'read' }, { nodeId: k, name: n.name, status: 'simulated' }] } }), 'where', W)); });
  check(all.every(function (x) { return typeof x === 'string' && x.length && !EMOJI.test(x); }), '모든 방 · 집 활동의 대답에 이모지 없음 (' + all.length + ')');
  check(all.every(function (x) { return !/좋았|행복|슬펐|기뻤|재밌|신났/.test(x); }), '감정 말 없음');
});

section('4 기록', function () {
  var S = { talk: [] }, o = out();
  var r = T.record(S, o, 'where', '모자, 자물쇠에 갔어.', Date.UTC(2026, 11, 11, 3, 0, 0), DK);
  check(r && S.talk.length === 2, '두 줄 (너의 칩 · 문어 대답)');
  check(S.talk[0].who === 'user' && S.talk[0].by === 'user' && S.talk[0].text === '어디 갔어?' && S.talk[0].kind === 'chat', '칩 줄: who user · by user · 칩 글');
  check(S.talk[1].who === 'octopus' && S.talk[1].by === 'demo-rules' && S.talk[1].action === 'say' && S.talk[1].q === '어디 갔어?' && S.talk[1].text === '모자, 자물쇠에 갔어.', '대답 줄: 데모 규칙 · say · 받은 질문 · 원문');
  check(S.talk[1].tripId === 'trip_o' && S.talk[1].day === DK && S.talk[1].at === '2026-12-11T03:00:00.000Z', 'tripId · 날 · 시각');
  check(S.talk[0].id !== S.talk[1].id, 'id 가 다르다');
  check(T.talked(S, 'trip_o') && !T.talked(S, 'trip_h'), 'talked');
  check(T.record(S, o, 'stop', null, 1, DK) === null && S.talk.length === 2, '[그만] 은 적지 않는다');
  check(T.record(S, out({ by: 'mcp' }), 'where', 'x', 1, DK) === null && S.talk.length === 2, '모델 차례엔 적지 않는다');
  var S2 = {}; T.record(S2, home(), 'did', '담요 속에서 낮잠 잤어.', 5, DK);
  check(Array.isArray(S2.talk) && S2.talk.length === 2, 'S.talk 이 없으면 만든다');
  T.record(S, o, 'how', '폴짝', Date.UTC(2026, 11, 11, 3, 0, 5), DK);
  var ids = S.talk.map(function (x) { return x.id; });
  check(ids.length === 4 && ids.filter(function (x, i) { return ids.indexOf(x) === i; }).length === 4, '차례 2 도 새 id');
});

section('5 normalize', function () {
  var S = { talk: 'x' }; T.normalize(S);
  check(Array.isArray(S.talk) && S.talk.length === 0, '배열이 아니면 빈 배열');
  S = { talk: [null, 3, { id: 'a', who: 'octopus', kind: 'chat', text: 'hi' }, { id: 'a', who: 'octopus', kind: 'chat', text: 'dup' }, { id: 'b', who: 'nobody', kind: 'chat' }, { id: 'c', who: 'user', kind: 'chat', text: 5 }, { id: 'd', who: 'house', kind: 'tip', text: null, extra: 1 }] };
  T.normalize(S);
  check(S.talk.map(function (x) { return x.id; }).join() === 'a,d' && S.talk[0].text === 'hi', '엉터리 줄 거르기 · 같은 id 는 앞의 것');
  check(S.talk[1].extra === 1, '모르는 칸은 그대로');
  var big = [{ id: 'i0', who: 'octopus', kind: 'intro', by: 'demo-rules', text: '안녕' }, { id: 'm0', who: 'octopus', kind: 'chat', by: 'model', text: '모델 말' }];
  for (var i = 0; i < 520; i++) big.push({ id: 'k' + i, who: 'octopus', kind: 'chat', by: 'demo-rules', text: 't' + i });
  S = { talk: big }; T.normalize(S);
  check(S.talk.length === 500, '500 줄 (' + S.talk.length + ')');
  check(S.talk[0].id === 'i0' && S.talk[1].id === 'm0', '첫 인사 · 모델이 쓴 줄은 남긴다');
  check(S.talk[2].id === 'k22' && S.talk[499].id === 'k519', '오래된 것부터 지운다');
  var before = JSON.stringify(S); T.normalize(S);
  check(JSON.stringify(S) === before, '두 번 해도 같다');
  check(T.normalize(null) === null, 'null 은 그대로');
});

console.log((failures ? 'FAILED: ' : '') + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
