/* tools/test-npc.js — 마을 문어 대본의 정직 검사 (11-21 7차 N 갈래). node tools/test-npc.js
 * 금지 낱말은 tools/test-brain.js 의 CLAIM_RX · TAP_BAN 을 글자 그대로 읽어 쓴다 (기준은 한 곳). */
'use strict';
var fs = require('fs'), path = require('path');
var NPC = require('../js/npc.js');
var pass = 0, fail = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('  FAIL ' + msg); } }
function rxFrom(src, name) {
  var m = src.match(new RegExp('var ' + name + ' = (\\/.+\\/)([a-z]*);'));
  if (!m) throw new Error(name + ' 를 tools/test-brain.js 에서 못 찾음');
  return new RegExp(m[1].slice(1, -1), m[2]);
}
var brain = fs.readFileSync(path.join(__dirname, 'test-brain.js'), 'utf8');
var CLAIM_RX = rxFrom(brain, 'CLAIM_RX'), TAP_BAN = rxFrom(brain, 'TAP_BAN');
ok(CLAIM_RX.test('좋아') && TAP_BAN.test('단골') && !CLAIM_RX.test('조개 받았어.'), '금지 낱말 식을 제대로 읽었다');

var PRESS_RX = /빨리|놓치|마지막|꼭 와|서둘|얼른|어서 가|다시 와|또 와|기다릴게|기다렸/;   /* 재촉 · 다시 오라는 말 */
var MODEL_RX = /모델|인공지능|AI|생각했|생각해|생각이|느꼈|느껴|느낌/;   /* 모델인 척 · '생각한다' */
var PLAIN_RX = /^[가-힣0-9 .,…·{}a-z]+$/;   /* 한글 · 숫자 · 마침표 · 쉼표 · 말줄임표 · 가운뎃점 (빈칸 {theme} 만 영문). 11-28: ? ! 도 없다 (docs/NPC_BIBLE.md 7절 메모 5) */
var C7 = { clothes: ['shop.hello', 'shop.thanks', 'shop.none', 'contest.open', 'contest.result', 'talk'],
  goods: ['shop.hello', 'shop.thanks', 'shop.none', 'contest.open', 'contest.result', 'talk'],
  cafe: ['cafe.hello', 'cafe.serve', 'cafe.gift', 'contest.open', 'contest.result', 'talk'] };
/* 11-21 밤: 걸어 들어가는 가게 · 무대의 박자 열쇠 (계약 C14) — 두 갈래 이상, 빈칸 없는 갈래가 하나 이상 */
var C14 = { clothes: ['shop.enter', 'shop.tryon', 'shop.mirror', 'shop.pay', 'shop.leave', 'contest.poster', 'contest.start', 'contest.judge', 'contest.podium'],
  goods: ['goods.enter', 'shop.pay', 'shop.leave', 'contest.poster', 'contest.start', 'contest.judge', 'contest.podium'],
  cafe: ['cafe.order', 'cafe.stamp', 'cafe.record', 'contest.poster', 'contest.start', 'contest.judge', 'contest.podium'] };
var HATS8 = ['none', 'beret', 'apron', 'cap', 'pencil', 'toque', 'rope', 'combs'];   /* 11-28: 장면 · 초상이 그리는 머리 여덟 (docs/NPC_BIBLE.md 6절) */
var ATTIC = ['#e8463c', '#f08a3c', '#9a5cc8', '#4a86d8', '#4fa868', '#f07aa8'];
function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
function dist(a, b) { a = rgb(a); b = rgb(b); return Math.sqrt(a.reduce(function (s, v, i) { return s + (v - b[i]) * (v - b[i]); }, 0)); }

/* 1. 명단 */
ok(NPC.keepers.join() === 'clothes,goods,cafe', '가게 문어 셋의 id');
var names = {}, colors = {};
NPC.keepers.forEach(function (id) {
  var r = NPC.roster[id];
  ok(/^[가-힣]{1,4}$/.test(r.name), id + ' 이름은 짧은 한글');
  ok(!names[r.name], id + ' 이름이 겹치지 않는다'); names[r.name] = 1;
  ok(/^#[0-9a-f]{6}$/.test(r.color) && !colors[r.color], id + ' 색'); colors[r.color] = 1;
  ok(ATTIC.every(function (a) { return dist(a, r.color) >= 50; }), id + ' 색이 다락 문어 여섯 색과 뚜렷이 다르다');
  ok(HATS8.indexOf(r.hat) >= 0 && r.hat !== 'none', id + ' 모자');
  ok(NPC.tag(id) === r.name + ' · 대본', id + ' 이름표에 대본');
});
ok(NPC.sleepers.length === 4 && NPC.sleepers.every(function (s, i) { return s.id === 'sleep-' + (i + 1) && /^#[0-9a-f]{6}$/.test(s.color) && !colors[s.color]; }), '자던 문어 넷 (색은 그대로)');
/* 11-24: 집에 사는 넷 · 미용사 — 이름 · 색 · 모자 · 이름표 */
ok(NPC.residents.join() === 'sleep-1,sleep-2,sleep-3,sleep-4', '집에 사는 넷의 id 는 예전 그대로');
NPC.residents.concat(['stylist']).forEach(function (id, i) {
  var r = NPC.roster[id];
  ok(!!r && /^[가-힣]{1,4}$/.test(r.name) && !names[r.name], id + ' 이름 (짧은 한글 · 겹치지 않음)'); names[r.name] = 1;
  ok(/^#[0-9a-f]{6}$/.test(r.color) && !colors[r.color], id + ' 색'); colors[r.color] = 1;
  if (i < 4) ok(r.color === NPC.sleepers[i].color, id + ' 몸 색은 자던 때 그대로');
  else ok(ATTIC.every(function (a) { return dist(a, r.color) >= 50; }), '미용사 색이 다락 문어 여섯 색과 뚜렷이 다르다');
  ok(HATS8.indexOf(r.hat) >= 0 && NPC.tag(id) === r.name + ' · 대본', id + ' 모자 · 이름표');
});
var L = NPC.list('2026-11-21', 12), LN = NPC.list('2026-11-21', 23);
ok(L.length === 8 && L.every(function (x) { return x.id && /^#[0-9a-f]{6}$/.test(x.color) && HATS8.indexOf(x.hat) >= 0 && ['stand', 'sleep'].indexOf(x.pose) >= 0; }), 'list 는 계약 C6 모양 (셋 · 넷 · 미용사)');
ok(L.every(function (x) { return x.pose === 'stand' && !x.room && !x.slot; }), '낮엔 다 서 있고 자리는 장면의 시간표 (room · slot 없음)');
ok(LN.every(function (x) { return x.pose === 'stand'; }), '밤에도 목록은 stand — 저녁 식탁 · 밤 침대 자세는 장면의 시간표가 정한다 (12-01: 07:00 에 누운 채 남던 것)');
/* 12-01 P0-6: 직원 말 줄이기 — 같은 문어 · 같은 열쇠는 들름마다 한 번 · 정보 줄과 누른 한마디는 세지 않음 · cafe.hello 는 그날 한 번 */
var gs = {};
ok(NPC.gate(gs, 'clothes', 'shop.tryon', 'd1') === true && NPC.gate(gs, 'clothes', 'shop.tryon', 'd1') === false, '입어 보기 줄은 들름마다 첫 번만');
ok(NPC.gate(gs, 'clothes', 'shop.none', 'd1') && NPC.gate(gs, 'clothes', 'shop.none', 'd1') && NPC.gate(gs, 'cafe', 'cafe.gift', 'd1') && NPC.gate(gs, 'cafe', 'cafe.gift', 'd1') && NPC.gate(gs, 'stylist', 'salon.short', 'd1') && NPC.gate(gs, 'stylist', 'salon.short', 'd1'), '정보가 든 줄은 세지 않는다');
ok(NPC.gate(gs, 'clothes', 'talk', 'd1') && NPC.gate(gs, 'clothes', 'talk', 'd1') && NPC.gate(gs, 'sleep-1', 'home.again', 'd1') && NPC.gate(gs, 'sleep-1', 'home.again', 'd1'), '누른 문어의 한마디는 세지 않는다');
ok(NPC.gate(gs, 'goods', 'shop.tryon', 'd1') === true, '다른 문어의 같은 열쇠는 따로 센다');
gs.visit = {};
ok(NPC.gate(gs, 'clothes', 'shop.tryon', 'd1') === true, '다시 들르면 다시 한 번');
ok(NPC.gate(gs, 'cafe', 'cafe.hello', 'd1') === true && (gs.visit = {}, NPC.gate(gs, 'cafe', 'cafe.hello', 'd1')) === false && NPC.gate(gs, 'cafe', 'cafe.hello', 'd2') === true, 'cafe.hello 는 그날 처음 한 번만 (다시 들러도) · 다음 날 다시');
ok(NPC.gate(null, 'clothes', 'shop.tryon', 'd1') === true, '상태가 없으면 막지 않는다');
ok(NPC.phase(7) === 'day' && NPC.phase(16.9) === 'day' && NPC.phase(17) === 'evening' && NPC.phase(20.9) === 'evening' && NPC.phase(21) === 'night' && NPC.phase(3) === 'night' && NPC.phase() === 'day', '시간 칸 (V 의 시간표와 같은 경계)');
ok(JSON.stringify(NPC.list('2026-11-21', 12)) === JSON.stringify(NPC.list('2026-11-21', 12)), 'list 는 같은 날 같은 값');
/* 집에 사는 문어의 열쇠: 처음 → 그날 처음 → 그다음 · 저녁 · 밤 */
var uu = { story: { future: 1 } };
ok(NPC.residentKey(uu, 'sleep-3', '2026-11-24', 10) === 'home.first' && NPC.residentKey(uu, 'sleep-3', '2026-11-24', 11) === 'talk' && NPC.residentKey(uu, 'sleep-3', '2026-11-25', 10) === 'home.again' && NPC.residentKey(uu, 'sleep-3', '2026-11-25', 18) === 'home.in' && NPC.residentKey(uu, 'sleep-3', '2026-11-25', 22) === null, '처음 만남 · 다시 만남 · 낮 · 저녁 집 안 · 밤엔 잔다');
ok(uu.story.future === 1 && uu.story.met['sleep-3'] === '2026-11-24', '만난 날 저장 · 모르는 값은 그대로');
ok(NPC.residentKey(uu, 'clothes', '2026-11-25', 10) === null, '가게 문어는 이 길로 오지 않는다');

/* 11-24: 집에 사는 넷 · 미용사의 열쇠 */
var C15 = { 'sleep-1': ['talk', 'home.first', 'home.again', 'home.in'], 'sleep-2': ['talk', 'home.first', 'home.again', 'home.in'], 'sleep-3': ['talk', 'home.first', 'home.again', 'home.in'], 'sleep-4': ['talk', 'home.first', 'home.again', 'home.in'],
  stylist: ['talk', 'salon.sit', 'salon.pick', 'salon.after', 'salon.short', 'salon.leave'] };
Object.keys(C15).forEach(function (id) {
  ok(NPC.keys(id).slice().sort().join() === C15[id].slice().sort().join(), id + ' 열쇠가 딱 그만큼');
  C15[id].forEach(function (k) {
    var vs = NPC.variants(id, k), plain = vs.filter(function (v) { return !/\{/.test(v.join('')); });
    ok(vs.length >= 2 && vs.length <= 5 && plain.length >= 2, id + ' ' + k + ' 갈래 2~5 · 빈칸 없는 갈래 둘 이상');
    vs.forEach(function (v, i) { ok(v.length >= 1 && v.length <= 2, id + ' ' + k + ' ' + i + ' 풍선 1~2개'); });
  });
});
ok(/3개/.test(NPC.line('stylist', 'salon.short', { need: 3 }, 2).bubbles.join('')) || [0, 1, 2, 3, 4, 5].some(function (i) { return /3개/.test(NPC.line('stylist', 'salon.short', { need: 3 }, i).bubbles.join('')); }), '미용사: 모자란 조개 수를 말하는 갈래');

/* 2. 대사: 열쇠마다 세 갈래 이상 · 길이 · 금지 낱말 */
Object.keys(C7).forEach(function (id) {
  C7[id].forEach(function (k) {
    var vs = NPC.variants(id, k), plain = vs.filter(function (v) { return !/\{/.test(v.join('')); });
    ok(vs.length >= 3 && vs.length <= 5, id + ' ' + k + ' 갈래 3~5 (지금 ' + vs.length + ')');
    ok(plain.length >= 3, id + ' ' + k + ' 빈칸 없는 갈래가 셋 이상 (값 없이 불러도 된다)');
    vs.forEach(function (v, i) { ok(v.length >= 1 && v.length <= 2, id + ' ' + k + ' ' + i + ' 풍선 1~2개'); });
  });
  C14[id].forEach(function (k) {
    var vs = NPC.variants(id, k), plain = vs.filter(function (v) { return !/\{/.test(v.join('')); });
    ok(vs.length >= 2 && vs.length <= 5, id + ' ' + k + ' 갈래 2~5 (지금 ' + vs.length + ')');
    ok(plain.length >= 1, id + ' ' + k + ' 빈칸 없는 갈래가 하나 이상');
    vs.forEach(function (v, i) { ok(v.length >= 1 && v.length <= 2, id + ' ' + k + ' ' + i + ' 풍선 1~2개'); });
    ok(!!NPC.line(id, k, null, 0) && !/\{/.test(NPC.line(id, k, null, 3).bubbles.join('')), id + ' ' + k + ' 값 없이 불러도 줄이 나온다');
  });
  ok(/3개/.test(NPC.line(id, 'contest.judge', { n: 3 }, 0).bubbles.join('')) && /0개/.test(NPC.line(id, 'contest.judge', { n: 0 }, 1).bubbles.join('')), id + ' 심사 줄은 맞은 꼬리표 수를 말한다 (0 도)');
  ok(NPC.keys(id).slice().sort().join() === C7[id].concat(C14[id]).sort().join(), id + ' 열쇠가 딱 그만큼');
});
ok(NPC.line('cafe', 'shop.hello') === null && NPC.line('clothes', 'cafe.serve') === null && NPC.line('nobody', 'talk') === null && NPC.line('sleep-1', 'shop.hello') === null, '없는 문어 · 제 것이 아닌 열쇠는 null');
NPC.allText().forEach(function (t) {
  var s = t.text;
  ok(PLAIN_RX.test(s), t.where + ' 이모지 · 기호 없음: ' + s);
  ok(!PRESS_RX.test(s), t.where + ' 재촉 · 다시 오라는 말 없음: ' + s);
  ok(!MODEL_RX.test(s), t.where + ' 모델인 척 없음: ' + s);
  if (t.npc) {
    ok(Array.from(s.replace(/\{\w+\}/g, '가나다라')).length <= 28, t.where + ' 28자까지: ' + s);
    ok(!CLAIM_RX.test(s), t.where + ' 마음 낱말 없음 (CLAIM_RX): ' + s);
    ok(!TAP_BAN.test(s), t.where + ' 금지 낱말 없음 (TAP_BAN): ' + s);
    ok(!/다락/.test(s), t.where + ' 다락 문어 이야기를 하지 않는다: ' + s);
    ok(!/(요|니다)[.!?…]*$/.test(s), t.where + ' 반말: ' + s);
  } else if (/^notice|^sleeper/.test(t.where)) {
    ok(!CLAIM_RX.test(s) && !TAP_BAN.test(s), t.where + ' 마음 낱말 없음: ' + s);
  }
});
/* 11-28 (docs/NPC_BIBLE.md 9절 · 메모 6): 말투 표지는 제 문어 줄에만 — 다른 문어 줄로 새면 목소리가 다시 섞인다. 표는 바이블 검사 (wip/round7/r5/npc-bible/check.js) 그대로 */
function sentences(s) { return s.split(/(?<=[.…])\s+/).map(function (x) { return x.trim(); }).filter(Boolean); }
function lastJong(ch) { var c = ch.charCodeAt(0) - 0xAC00; return c >= 0 && c < 11172 ? c % 28 : -1; }
var COLOR_RX = /(회색|흰색|흰 돌|빨강|주황|노랑|초록|파랑|검정|줄무늬)/g;
var MARK = {
  '흠. (시침)': ['clothes', function (s) { return /흠\./.test(s); }],
  '자, (시침 무대)': ['clothes', function (s) { return /^자, /.test(s); }],
  '한다체 -다. (시침)': ['clothes', function (s) { return sentences(s).some(function (q) { return /다\.$/.test(q); }); }],
  '되풀이 (모아)': ['goods', function (s) { return /(?<![가-힣])([가-힣]+(?: [가-힣]+)?)[.,]? \1(?![가-힣])/.test(s); }],
  '… (느루)': ['cafe', function (s) { return /…/.test(s); }],
  '-는데 · -고 끝 (느루)': ['cafe', function (s) { return sentences(s).some(function (q) { return /(는데|인데|은데|고)[.…,]$/.test(q); }) || /(는데|인데|고),$/.test(s); }],
  '-해도 되 (느루)': ['cafe', function (s) { return /도 되/.test(s); }],
  '있잖아 (토리)': ['sleep-1', function (s) { return /있잖아/.test(s); }],
  '아, 로 받기 (토리)': ['sleep-1', function (s) { return /(^|[.…] )아, /.test(s); }],
  '-대 · -래 (토리)': ['sleep-1', function (s) { return sentences(s).some(function (q) { return /(대|(?<!고)래)\.$/.test(q); }); }],
  '툭 · 통 · 쿵 꼬리 (소금)': ['sleep-2', function (s) { return sentences(s).some(function (q) { return /^(툭|통|쿵)\.$/.test(q); }); }],
  '색 이름 (몽돌)': ['sleep-3', function (s) { return (s.match(COLOR_RX) || []).length >= 1; }],
  '어이 (뱃고동)': ['sleep-4', function (s) { return /어이/.test(s); }],
  '-지. (뱃고동)': ['sleep-4', function (s) { return sentences(s).some(function (q) { return /지\.$/.test(q) && !/(편지|소식지|쪽지|가지|먼지|까지)\.$/.test(q); }) || /지,/.test(s) && /묶었지/.test(s); }],
  '크기 견줌 (뱃고동)': ['sleep-4', function (s) { return /[가-힣]만 (한|하지|해서)(?![가-힣])|만큼/.test(s); }],
  '끝. (소라)': ['stylist', function (s) { return sentences(s).some(function (q) { return /(^|, )끝\.$/.test(q); }); }],
  '시킴말 (소라)': ['stylist', function (s) { return sentences(s).some(function (q) { return /(^|\s)(앉아|가만|봐|들어)\.$/.test(q); }); }],
  '-ㄹ게 (소라)': ['stylist', function (s) { var m = s.match(/([가-힣])게\./g) || []; return m.some(function (z) { return lastJong(z[0]) === 8; }); }]
};
var EIGHT = NPC.keepers.concat(NPC.residents, ['stylist']);
Object.keys(MARK).forEach(function (name) {
  var own = MARK[name][0], t = MARK[name][1];
  EIGHT.forEach(function (id) {
    var hits = []; NPC.keys(id).forEach(function (k) { NPC.variants(id, k).forEach(function (v) { if (v.some(t)) hits.push(v.join(' / ')); }); });
    if (id === own) ok(hits.length >= 2, name + ' — 제 문어 줄에 둘 이상 (지금 ' + hits.length + ')');
    else ok(hits.length === 0, name + ' 가 ' + NPC.roster[id].name + ' 줄에 샜다: ' + hits.join(' | '));
  });
});
/* 처음 만남 줄은 갈래마다 제 이름을 댄다 · 같은 줄이 두 문어에 없다 */
NPC.residents.forEach(function (id) { NPC.variants(id, 'home.first').forEach(function (v, i) { ok(v.join(' ').indexOf(NPC.roster[id].name) >= 0, id + ' home.first ' + i + ' 제 이름을 댄다: ' + v.join(' / ')); }); });
var twice = {}; EIGHT.forEach(function (id) { NPC.keys(id).forEach(function (k) { NPC.variants(id, k).forEach(function (v) { var w = v.join(' / '); ok(!twice[w] || twice[w] === id + k, '같은 줄이 두 번: ' + w); twice[w] = id + k; }); }); });
ok(EIGHT.map(function (id) { return NPC.roster[id].hat; }).join() === 'beret,pencil,toque,cap,apron,none,rope,combs', '머리 여덟이 다 다르다 (시침 · 모아 · 느루 · 토리 · 소금 · 몽돌 · 뱃고동 · 소라)');
/* 12-01 (주인): 마을 사람 여덟은 종부터 다르다 — 몸 틀 · 종 이름 · 겉모습 글 */
var BODIES8 = 'cuttle,lobster,nautilus,squid,crab,dumbo,octopus,hermit';
ok(EIGHT.map(function (id) { return NPC.roster[id].body; }).join() === BODIES8, '몸 틀 여덟 (시침 갑오징어 · 모아 랍스터 · 느루 앵무조개 · 토리 오징어 · 소금 게 · 몽돌 덤보문어 · 뱃고동 문어 · 소라 소라게)');
ok(EIGHT.every(function (id) { var r = NPC.roster[id]; return /^[가-힣]+$/.test(r.kind) && r.look && r.look.length > 10; }), '종 이름 · 겉모습 글');
try { var VIL = require('../js/village.js'); if (VIL && VIL.BODY) ok(EIGHT.every(function (id) { return VIL.BODY[id] === NPC.roster[id].body; }), '몸 틀이 장면 (VILLAGE.BODY) 과 같다'); } catch (e) { /* 장면 표가 아직 없다 */ }
/* 12-01 둘째 (주인: 동글동글 · 친숙하게): 대사창 초상 (js/app.js NPC_BODY) — 몸 틀 여덟 · 24×24 · 아는 글자만 · 외곽선 · 눈동자 · 흰 반짝 · 몸 글자는 명단 색에서만 · 몽돌은 맨머리 */
(function () {
  var app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  var m = app.match(/var NPC_FIX = (\{[\s\S]*?\});/), b = app.match(/var NPC_BODY = (\{[\s\S]*?\n  \});/);
  ok(!!m && !!b, '초상 표 (NPC_FIX · NPC_BODY) 를 찾는다');
  if (!m || !b) return;
  var FIX = Function('return ' + m[1])(), BODY = Function('return ' + b[1])();
  ok(Object.keys(BODY).join() === BODIES8, '초상 몸 틀 여덟 (명단 차례)');
  Object.keys(BODY).forEach(function (k) {
    var bd = BODY[k], letters = 'blhstk' + Object.keys(FIX).join('') + Object.keys(bd.pal || {}).join(''), art = bd.art.join('');
    var rows = bd.art.concat(bd.hat || []);
    ok(bd.art.length <= 24 && (bd.hat || []).length <= 24 && rows.every(function (r) { return r.length <= 24 && r.split('').every(function (c) { return c === '.' || letters.indexOf(c) >= 0; }); }), k + ' 초상 24×24 · 아는 글자만');
    ok(/k/.test(art) && /d/.test(art) && /w/.test(art), k + ' 초상에 외곽선 · 눈동자 · 흰 반짝');
    ok(Object.keys(bd.pal || {}).every(function (c) { return 'blhstk'.indexOf(c) < 0 && !/^#(000000|ffffff)$/i.test(bd.pal[c]); }), k + ' 몸 글자는 명단 색에서만 · 순수 검정 · 흰색 없음');
  });
  ok((BODY.dumbo.hat || []).join('').replace(/\./g, '') === '', '몽돌 (덤보문어) 초상은 맨머리');
  ok(Object.keys(FIX).every(function (c) { return !/^#(000000|ffffff)$/i.test(FIX[c]); }), '초상 고정 색에 순수 검정 · 흰색 없음');
})();
/* 몸을 말하는 줄은 그 종에 맞게 — 먹물 · 빨판은 문어 · 오징어 · 갑오징어 줄에만, 집게는 집게 있는 셋 (랍스터 · 게 · 소라게) 에만 */
EIGHT.forEach(function (id) {
  var b = NPC.roster[id].body, all = []; NPC.keys(id).forEach(function (k) { NPC.variants(id, k).forEach(function (v) { all.push(v.join(' / ')); }); });
  all.forEach(function (t) {
    if (/먹물|빨판/.test(t)) ok(/octopus|squid|cuttle|dumbo/.test(b), id + ' 먹물 · 빨판은 두족류만: ' + t);
    if (/집게/.test(t)) ok(/lobster|crab|hermit/.test(b), id + ' 집게는 집게 있는 몸만: ' + t);
  });
});
ok(NPC.roster['sleep-3'].name === '몽돌' && NPC.roster['sleep-4'].name === '뱃고동', '이름 둘 (11-28 주인): sleep-3 몽돌 · sleep-4 뱃고동');

/* 처음 세 줄: 다락 문어에 대해서는 사실 한 가지만 (깨어 있었다) */
ok(NPC.intro.length === 3 && NPC.intro.every(function (s) { return Array.from(s).length <= 48; }), '처음 세 줄 · 짧다');
ok(NPC.intro.filter(function (s) { return /다락/.test(s); }).every(function (s) { return !CLAIM_RX.test(s) && !TAP_BAN.test(s); }), '다락 문어가 나오는 줄에 마음 낱말 없음');
ok(NPC.notices.length === 4 && NPC.notices.map(function (n) { return n.id; }).join() === 'help,catch,quiet,leave', '쪽지 넷, 이야기 차례대로');

/* 3. line: 씨앗 · 빈칸 · 이름표 */
Object.keys(C7).forEach(function (id) {
  C7[id].forEach(function (k) {
    var seen = {}, n = NPC.variants(id, k).filter(function (v) { return !/\{/.test(v.join('')); }).length;
    for (var s = 0; s < 12; s++) {
      var ln = NPC.line(id, k, null, s);
      ok(!!ln && ln.tag === NPC.roster[id].name + ' · 대본' && ln.by === 'script' && ln.bubbles.length >= 1 && !/\{/.test(ln.bubbles.join('')), id + ' ' + k + ' 씨앗 ' + s);
      if (ln) seen[ln.n] = 1;
    }
    ok(Object.keys(seen).length === n, id + ' ' + k + ' 씨앗이 돌면 빈칸 없는 갈래가 다 나온다');
    ok(JSON.stringify(NPC.line(id, k, null, 5)) === JSON.stringify(NPC.line(id, k, null, 5)), id + ' ' + k + ' 같은 씨앗 같은 줄');
  });
});
function some(id, k, v, rx) { for (var i = 0; i < 8; i++) { var l = NPC.line(id, k, v, i); if (l && rx.test(l.bubbles.join(''))) return true; } return false; }
function rotates(id, k, v) { var seen = {}; for (var i = 0; i < 8; i++) seen[NPC.line(id, k, v, i).n] = 1; return Object.keys(seen).length; }
ok(some('clothes', 'contest.open', { theme: '바다' }, /바다/), '주제를 넘기면 주제를 말하는 갈래도 나온다');
ok(rotates('clothes', 'contest.open', { theme: '바다' }) >= 3 && rotates('cafe', 'cafe.stamp', { n: 2 }) >= 3, '값을 넘겨도 같은 줄만 되풀이하지 않는다');
var t2 = NPC.line('goods', 'contest.result', { shells: 7 }, 3);
ok(t2 && /7개/.test(t2.bubbles.join('')), '조개 수를 넘기면 그 수를 말한다');
/* 11-24: 심사 문어마다 제가 센 것을 이름으로 말한다 (시침 = 주제 꼬리표 · 모아 = 주제 색 · 느루 = 같은 결) */
[['clothes', /주제 꼬리표/], ['goods', /주제 색/], ['cafe', /결/]].forEach(function (j) {
  for (var i = 0; i < 6; i++) { var l = NPC.line(j[0], 'contest.judge', { n: 2 }, i); ok(j[1].test(l.bubbles.join('')) && /2개/.test(l.bubbles.join('')), j[0] + ' 심사 줄은 제가 센 것을 이름으로: ' + l.bubbles.join(' ')); }
});
ok(some('cafe', 'cafe.gift', { dish: '딸기 케이크' }, /딸기 케이크/), '요리 이름');
ok(!/\{|undefined|null/.test(NPC.line('cafe', 'cafe.gift', { dish: '' }, 1).bubbles.join('')), '빈 값이면 빈칸 갈래를 안 고른다');

/* 4. 저장 칸: 모르는 값은 그대로 */
var u = { shells: 3, story: { intro: '2026-11-01', notices: { help: '2026-11-02', later: 'x' }, future: [1, 2] } };
NPC.normalize(u);
ok(u.shells === 3 && u.story.intro === '2026-11-01' && u.story.notices.later === 'x' && u.story.future.length === 2, 'normalize 가 아는 값 · 모르는 값을 그대로 둔다');
ok(NPC.seeNotices(u, '2026-11-21') === 3 && u.story.notices.help === '2026-11-02' && u.story.notices.leave === '2026-11-21', '처음 본 쪽지에만 날짜');
ok(NPC.seeNotices(u, '2026-11-22') === 0, '다시 열면 새로 본 것 없음');
var u2 = {}; NPC.normalize(u2); ok(u2.story.intro === null && Object.keys(u2.story.notices).length === 0, '없던 칸은 안전한 기본값');
var u3 = { story: 'broken' }; NPC.normalize(u3); ok(u3.story.intro === null, '깨진 칸은 기본값으로');

/* 12-01 P0-6: 시침의 거울 줄은 부르지 않는다 (거울 앞 자세가 대답 — 대본 줄은 둔다) */
ok(!/roomSayAs\('clothes', 'shop\.mirror'\)/.test(fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8')) && NPC.variants('clothes', 'shop.mirror').length >= 2, 'shop.mirror 는 부르지 않고 대본은 둔다');

/* 5. 규칙 파일은 시계 · 난수 · DOM 을 부르지 않는다 */
var src = fs.readFileSync(path.join(__dirname, '..', 'js', 'npc.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
ok(!/Math\.random|Date\.now|new Date|document\.|window\./.test(src), 'npc.js 안에 시계 · 난수 · DOM 없음');

console.log('test-npc: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
