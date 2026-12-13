/* tools/test-gathering.js — 채집 (js/gathering.js · 동숲식 2단계 v1) 검사. node tools/test-gathering.js
 * 대사 · 도감 한 줄의 금지 낱말은 tools/test-brain.js 의 CLAIM_RX · TAP_BAN 을 글자 그대로 읽어 쓴다 (기준은 한 곳 — tools/test-friendship.js 와 같다). */
'use strict';
var fs = require('fs'), path = require('path');
var G = require('../js/gathering.js');
global.NPC = require('../js/npc.js');
var F = require('../js/friendship.js');
var pass = 0, fail = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('  FAIL ' + msg); } }
function rxFrom(src, name) {
  var m = src.match(new RegExp('var ' + name + ' = (\\/.+\\/)([a-z]*);'));
  if (!m) throw new Error(name + ' 를 tools/test-brain.js 에서 못 찾음');
  return new RegExp(m[1].slice(1, -1), m[2]);
}
var brain = fs.readFileSync(path.join(__dirname, 'test-brain.js'), 'utf8');
var CLAIM_RX = rxFrom(brain, 'CLAIM_RX'), TAP_BAN = rxFrom(brain, 'TAP_BAN');
var DAY = '2026-12-14', NEXT = '2026-12-15';

/* ── 1. 놀이 셋 ── */
ok(G.IDS.join() === 'fish,bug,fruit', '놀이 셋 (낚시 · 곤충 채집 · 열매 따기)');
ok(G.ACT.fish.try === 3 && G.ACT.bug.try === 3 && G.ACT.fruit.try === 2, '하루 횟수 (낚시 3 · 곤충 3 · 열매 2)');
ok(G.ACT.fish.at === '부두' && G.ACT.bug.at === '숲길' && G.ACT.fruit.at === '광장 나무', '하는 자리 (부두 · 숲길 · 광장 나무)');
ok(G.ACT.fish.name === '낚시' && G.ACT.bug.name === '곤충 채집' && G.ACT.fruit.name === '열매 따기', '이름');

/* ── 2. 무엇이 나오나 ── */
var ids = G.KIND.map(function (k) { return k.id; });
ok(new Set(ids).size === ids.length, '것 이름 (id) 이 겹치지 않는다');
ok(G.KIND.length >= 15, '것 ' + G.KIND.length + '가지 (물고기 · 곤충 · 열매)');
ok(G.KIND.every(function (k) { return G.ACT[k.act]; }), '것마다 놀이가 있다');
ok(G.KIND.filter(function (k) { return k.act === 'fish'; }).length >= 5 && G.KIND.filter(function (k) { return k.act === 'bug'; }).length >= 5 && G.KIND.filter(function (k) { return k.act === 'fruit'; }).length >= 5, '놀이마다 다섯 가지 이상');
ok(G.KIND.every(function (k) { return !k.season || k.season.every(function (s) { return G.SEASONS.indexOf(s) >= 0; }); }), '철 이름이 맞다');
ok(G.KIND.every(function (k) { return ['day', 'night', 'any'].indexOf(k.when) >= 0; }), '때 이름이 맞다 (낮 · 밤 · 아무 때)');
ok(G.KIND.every(function (k) { return typeof k.say === 'string' && k.say.length > 0 && Array.from(k.say).length <= 40; }), '도감 한 줄 (40자까지)');
/* 도감 한 줄은 사실만 — 문어 · 사람의 마음 · 금지 낱말 없음 */
G.KIND.forEach(function (k) {
  ok(!CLAIM_RX.test(k.say), k.name + ' 한 줄에 마음 낱말 없음: ' + k.say);
  ok(!TAP_BAN.test(k.say), k.name + ' 한 줄에 금지 낱말 없음: ' + k.say);
  ok(!/(요|니다)[.!?…]*$/.test(k.say), k.name + ' 반말: ' + k.say);
  ok(!/모델|인공지능|AI/.test(k.say), k.name + ' 모델 이야기 없음');
});

/* ── 3. 철 · 때 ── */
ok(G.seasonOfMonth(3) === 'spring' && G.seasonOfMonth(6) === 'summer' && G.seasonOfMonth(9) === 'autumn' && G.seasonOfMonth(12) === 'winter' && G.seasonOfMonth(1) === 'winter' && G.seasonOfMonth(2) === 'winter', '철 나누기 (3~5 봄 · 6~8 여름 · 9~11 가을 · 12~2 겨울)');
ok(G.bandOfHour(6) === 'day' && G.bandOfHour(12) === 'day' && G.bandOfHour(17.9) === 'day' && G.bandOfHour(18) === 'night' && G.bandOfHour(23) === 'night' && G.bandOfHour(3) === 'night', '낮 · 밤 (6~18 낮)');
ok(G.bandOfHour(-1) === 'night' && G.bandOfHour(30) === 'day', '시가 넘쳐도 (음수 · 24 넘김) 맞는다');
/* 네 철 × 낮 · 밤 × 세 놀이 — 그 자리에 늘 뭔가 나온다 */
var empty = [];
G.SEASONS.forEach(function (s) { ['day', 'night'].forEach(function (h) { G.IDS.forEach(function (a) { if (!G.pool(a, s, h === 'day' ? 12 : 22).length) empty.push(a + '·' + s + '·' + h); }); }); });
ok(empty.length === 0, '모든 철 · 때에 그 놀이에서 나올 것이 있다 (' + empty.join(', ') + ')');
ok(G.pool('fish', 'winter', 12).indexOf('godeungeo') < 0 && G.pool('fish', 'summer', 12).indexOf('godeungeo') >= 0, '철에 맞는 것만 (고등어 = 여름 · 가을)');
ok(G.pool('bug', 'summer', 22).indexOf('bandi') >= 0 && G.pool('bug', 'summer', 12).indexOf('bandi') < 0, '밤에만 나오는 것 (반딧불이)');
ok(G.pool('fruit', 'winter', 12).indexOf('gyul') >= 0 && G.pool('fruit', 'winter', 12).indexOf('salgu') < 0, '겨울 열매 (감귤) · 봄 열매는 겨울에 없다');

/* ── 4. 저장 칸 ── */
var S0 = { user: { shells: 5, story: { intro: '2026-12-01' } } };
var g0 = G.normalize(S0);
ok(g0 && S0.user.gather === g0 && g0.v === 1 && g0.day === '' && typeof g0.try === 'object' && typeof g0.got === 'object' && typeof g0.seen === 'object', '저장 칸은 S.user.gather');
ok(S0.user.shells === 5 && S0.user.story.intro === '2026-12-01', '모르는 칸은 그대로');
ok(G.normalize({ user: {} }) !== null, '빈 저장도 안전한 기본값');
var broken = { user: { gather: { v: 'x', day: 3, try: { fish: -2, bug: 99, fruit: 1.7, ghost: 4 }, got: { jeongeo: 2, nobody: 5, bogeo: -1, godeungeo: 'x' }, seen: { jeongeo: '2026-12-01', nobody: '2026-12-01', gyul: 7 } } } };
var bb = G.normalize(broken);
ok(bb.v === 1 && bb.day === '', '깨진 머리 칸은 기본값');
ok(bb.try.fish === 0 && bb.try.bug === 3 && bb.try.fruit === 1 && bb.try.ghost === undefined, '횟수는 0 ~ 하루 몫 사이로 (모르는 놀이는 뺀다)');
ok(bb.got.jeongeo === 2 && bb.got.nobody === undefined && bb.got.bogeo === undefined && bb.got.godeungeo === undefined, '잡은 수 (모르는 것 · 0 · 글자는 뺀다)');
ok(bb.seen.jeongeo === '2026-12-01' && bb.seen.nobody === undefined && bb.seen.gyul === undefined, '처음 본 날 (모르는 것 · 날짜 아닌 것은 뺀다)');

/* ── 5. 하루 몫 ── */
var S = { user: {} };
ok(G.left(S, 'fish', DAY) === 3 && G.left(S, 'fruit', DAY) === 2, '처음엔 하루 몫 그대로');
ok(G.left(S, 'nope', DAY) === 0, '모르는 놀이는 0');
var r1 = G.took(S, 'fish', { day: DAY, season: 'winter', hour: 12, got: true });
ok(r1.ok && r1.left === 2, '한 번 하면 남은 횟수가 준다');
ok(G.left(S, 'fish', NEXT) === 3, '날이 바뀌면 다시 찬다');
ok(G.left(S, 'fish', DAY) === 2, '다른 날을 봐도 오늘 것은 그대로');

/* ── 6. 무엇이 걸리나 — 날짜로 정해진다 ── */
var a = G.roll(DAY, 'fish', 1, 'winter', 12), b = G.roll(DAY, 'fish', 1, 'winter', 12);
ok(a && a === b, '같은 날 · 같은 차례면 같은 것이 걸린다 (난수 없음)');
var c = G.roll(DAY, 'fish', 2, 'winter', 12);
ok(G.KIND_BY[a] && G.KIND_BY[a].act === 'fish', '걸린 것은 그 놀이의 것');
ok(G.pool('fish', 'winter', 12).indexOf(a) >= 0, '그 철 · 때에 나오는 것만');
var other = 0; for (var i = 1; i <= 12; i++) { var q = G.roll('2026-12-' + (i < 10 ? '0' + i : i), 'fish', 1, 'winter', 12); if (q !== a) other++; }
ok(other > 0, '날이 바뀌면 걸리는 것도 바뀐다 (' + other + '/12)');
ok(c !== null && G.pool('fish', 'winter', 12).indexOf(c) >= 0, '둘째 차례도 그 철 것');

/* ── 7. 잡기 ── */
var K = { user: {} };
var t1 = G.took(K, 'fish', { day: DAY, season: 'winter', hour: 12, got: true });
ok(t1.ok && t1.first === true && t1.shells === G.FIRST_SHELLS && t1.n === 1, '처음 잡으면 도감에 적고 조개 2');
ok(G.count(K, t1.id) === 1 && G.KIND_BY[t1.id].name === t1.name, '잡은 수 · 이름');
var t2 = G.took(K, 'fish', { day: DAY, season: 'winter', hour: 12, got: true });
ok(t2.ok && t2.shells === (t2.first ? G.FIRST_SHELLS : 0), '조개는 처음 잡은 것에만 (' + t2.name + (t2.first ? ' · 처음' : ' · 또') + ')');
/* 같은 것을 다시 잡는 날을 찾아 — 그때는 조개가 안 는다 */
var same = null, dn = 0;
for (var di = 0; di < 60 && !same; di++) { var dstr = '2026-11-' + (di % 28 + 1 < 10 ? '0' : '') + (di % 28 + 1); if (G.roll(dstr, 'fish', 1, 'winter', 12) === t1.id) { same = dstr; } }
if (same) {
  var K3 = { user: { gather: { v: 1, day: same, try: { fish: 0 }, got: {}, seen: {} } } };
  G.normalize(K3); K3.user.gather.got[t1.id] = 1; K3.user.gather.seen[t1.id] = DAY;
  var again = G.took(K3, 'fish', { day: same, season: 'winter', hour: 12, got: true });
  ok(again.ok && again.id === t1.id && again.first === false && again.shells === 0, '같은 것을 또 잡아도 조개는 안 는다');
} else ok(false, '같은 것이 걸리는 날을 못 찾음');
var t3 = G.took(K, 'fish', { day: DAY, season: 'winter', hour: 12, got: false });
ok(t3.ok === false && t3.miss === true && t3.left === 0, '놓치면 한 번은 쓴 것 (남은 횟수 0)');
var t4 = G.took(K, 'fish', { day: DAY, season: 'winter', hour: 12, got: true });
ok(t4.ok === false && t4.why === 'day', '오늘 몫을 다 쓰면 더 못 한다');
ok(G.summary(K).all === 2, '놓친 것은 잡은 수에 안 들어간다 (' + G.summary(K).all + ')');
var K2 = { user: {} };
G.took(K2, 'bug', { day: DAY, season: 'summer', hour: 22, got: true });
ok(G.summary(K2).seen === 1 && G.summary(K2).all === 1, '도감 처음 본 것 수 · 잡은 것 수');
var cdx = G.codex(K2);
ok(cdx.length === G.KIND.length && cdx.filter(function (x) { return x.seen; }).length === 1, '도감은 모든 것을 (본 것 · 못 본 것)');
var firstRow = cdx.filter(function (x) { return x.seen; })[0];
ok(firstRow.first === DAY && firstRow.n === 1 && firstRow.actName === '곤충 채집', '도감 줄 — 처음 본 날 · 수 · 놀이');
var cdW = G.codex({ user: { gather: { day: DAY, try: {}, got: { gam: 3 }, seen: {} } } }).filter(function (x) { return x.id === 'gam'; })[0];
ok(cdW.seen && cdW.first === '' && cdW.n === 3, '날을 모르는 옛 기록도 도감에 있다');

/* ── 8. 선물 ── */
var P = { user: {} };
G.took(P, 'fish', { day: DAY, season: 'winter', hour: 12, got: true });
var gl = G.giftables(P);
ok(gl.length === 1 && gl[0].n === 1 && gl[0].act === 'fish', '선물할 수 있는 것 (잡은 것)');
ok(G.give(P, gl[0].id) === 0 && G.count(P, gl[0].id) === 0 && G.giftables(P).length === 0, '선물하면 하나 줄고 다 주면 목록에서 빠진다');
ok(G.give(P, gl[0].id) === -1, '없는 것은 줄 수 없다');
ok(G.give(P, 'nobody') === -1, '모르는 것은 줄 수 없다');
/* friendship 쪽 — 선물 종류 'catch' 가 있고, 목록에 잡은 것이 뜬다 */
ok(!!F.GIFT.catch && F.GIFT.catch.p >= 1, "이웃 선물에 'catch' (잡은 것) 종류가 있다");
var fgl = F.giftList({ user: {} }, 'cafe', { shells: 0, seeds: 0, catches: [{ id: 'jeongeo', name: '정어리', n: 1 }] });
ok(fgl.some(function (x) { return x.kind === 'catch' && x.label === '정어리 1'; }), '이웃 수첩 선물 칸에 잡은 것');
ok(F.FAV.goods.act === 'catch', '오늘의 부탁 가운데 하나는 채집 (잡은 것)');

/* ── 9. 이 파일은 시계 · 난수 · DOM 을 부르지 않는다 ── */
var src = fs.readFileSync(path.join(__dirname, '..', 'js', 'gathering.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
ok(!/Math\.random|Date\.now|new Date|document\.|window\./.test(src), 'gathering.js 안에 시계 · 난수 · DOM 없음');

/* ── 10. 앱 · 쪽이 이어져 있나 ── */
var app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
var html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
var css = fs.readFileSync(path.join(__dirname, '..', 'css', 'style.css'), 'utf8');
var vil = fs.readFileSync(path.join(__dirname, '..', 'js', 'village.js'), 'utf8');
var scn = fs.readFileSync(path.join(__dirname, '..', 'js', 'scene3d.js'), 'utf8');
ok(/<script src="js\/gathering.js"><\/script>/.test(html), 'index.html 이 gathering.js 를 싣는다');
ok(/id="gather-sheet"/.test(html) && /id="gather-body"/.test(html) && /id="gather-close"/.test(html), '채집 창 (#gather-sheet · #gather-body · #gather-close)');
ok(/id="btn-gather-fish"/.test(html) && /id="btn-gather-bug"/.test(html) && /id="btn-gather-fruit"/.test(html), '마을의 채집 단추 셋');
ok(/key: 'gatherFish'/.test(vil) && /key: 'gatherBug'/.test(vil) && /key: 'gatherFruit'/.test(vil), '마을 표에 채집 자리 셋 (걸어가서 누른다)');
ok(/vilGatherParts/.test(scn), '장면이 채집 자리의 그림 (낚싯대 · 그물 · 열매나무) 을 짓는다');
ok(/GATHERING\.normalize\(s\)/.test(app), '기록을 읽을 때 채집 칸도 맞춘다 (load 의 normalize)');
ok(/function openGather\(/.test(app) && /gatherSection\(/.test(app), '채집 창을 열고 (openGather) 살림 시트에 채집 칸 (gatherSection)');
ok(/'btn-gather-fish'/.test(app) && /VIL_BTNS/.test(app), '채집 단추도 걸어가서 눌린다 (VIL_BTNS)');
ok(/\.gather-|\.gather\b/.test(css), '채집 창 모양 (css)');
ok(/friendMark\('catch'\)/.test(app) && /kind === 'catch'/.test(app), '잡으면 이웃 장부에 세고, 잡은 것을 선물한다');

console.log('test-gathering: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
