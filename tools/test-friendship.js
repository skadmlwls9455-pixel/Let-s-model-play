/* tools/test-friendship.js — 이웃과의 사이 v0 (js/friendship.js) 검사. node tools/test-friendship.js
 * 대사 · 편지의 금지 낱말은 tools/test-brain.js 의 CLAIM_RX · TAP_BAN 을 글자 그대로 읽어 쓴다 (기준은 한 곳 — tools/test-npc.js 와 같다). */
'use strict';
var fs = require('fs'), path = require('path');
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
var PRESS_RX = /빨리|놓치|마지막|꼭 와|서둘|얼른|어서 가|다시 와|또 와|기다릴게|기다렸/;
var MODEL_RX = /모델|인공지능|AI|생각했|생각해|생각이|느꼈|느껴|느낌/;
var PLAIN_RX = /^[가-힣0-9 .,…·{}a-z]+$/;
var TODAY = '2026-12-12', NEXT = '2026-12-13', LATER = '2026-12-20';

/* ── 1. 명단 · 칸 ── */
ok(F.IDS.length === 8 && F.IDS.join() === 'clothes,goods,cafe,sleep-1,sleep-2,sleep-3,sleep-4,stylist', '여덟 이웃 (가게 셋 · 집 넷 · 미용사) — NPC 명단과 같은 차례');
ok(F.IDS.every(function (id) { return F.nameOf(id) === NPC.roster[id].name; }), '이름은 NPC 명단에서 (새 이름을 짓지 않는다)');
ok(F.STAGES.length === 5 && F.STAGES[0].at === 0 && F.STAGES.map(function (s) { return s.name; }).join() === '낯섦,인사하는 사이,아는 사이,단짝,오랜 이웃', '사이 다섯 칸');
ok(F.stageAt(0) === 0 && F.stageAt(2) === 0 && F.stageAt(3) === 1 && F.stageAt(9) === 2 && F.stageAt(18) === 3 && F.stageAt(30) === 4 && F.stageAt(999) === 4, '점수 → 칸');
var si = F.stageInfo(11); ok(si.idx === 2 && si.name === '아는 사이' && si.left === 7 && si.next === '단짝', '다음 칸까지 남은 점수');

/* ── 2. 저장 칸 ── */
var S0 = { user: { story: { intro: '2026-11-01', future: [1] } } };
var b0 = F.normalize(S0);
ok(b0 && S0.user.story.friends === b0 && b0.v === 1 && typeof b0.n === 'object' && Array.isArray(b0.let), '저장 칸은 S.user.story.friends (바이블의 자리 그대로)');
ok(S0.user.story.intro === '2026-11-01' && S0.user.story.future.length === 1, '모르는 칸은 그대로');
var empty = { user: {} }; ok(F.normalize(empty) !== null && empty.user.story && empty.user.story.friends, '빈 저장도 안전한 기본값');
var broken = { user: { story: { friends: { n: { clothes: { p: -4, talk: 3, shown: 'x' }, ghost: { p: 2 } }, let: [null, { id: 'nobody' }, { id: 'cafe', key: 'first' }], fav: { day: TODAY, id: 'nobody' }, act: 'x' } } } };
var bb = F.normalize(broken);
ok(bb.n.clothes.p === 0 && bb.n.clothes.talk === '' && typeof bb.n.clothes.shown === 'object', '깨진 칸은 기본값 (점수 음수 · 날짜 아닌 것 · shown)');
ok(bb.n.ghost && bb.n.ghost.p === 2, '모르는 이웃 칸은 지우지 않는다 (나중 빌드가 알 수도 있다)');
ok(bb.let.length === 1 && bb.let[0].id === 'cafe', '모르는 편지 줄은 덜어 낸다');
ok(bb.fav === null, '모르는 이웃의 부탁은 버린다');

/* ── 3. 말 걸기 ── */
var S = { user: {} };
ok(F.talk(S, 'cafe', TODAY).added === 1, '말 걸면 사이 +1');
var r2 = F.talk(S, 'cafe', TODAY);
ok(r2.already === true && r2.added === 0 && F.book(S).n.cafe.p === 1, '같은 날 두 번은 세지 않는다');
ok(F.talk(S, 'cafe', NEXT).added === 1 && F.book(S).n.cafe.p === 2, '다음 날은 다시 한 번');
ok(F.talk(S, 'ghost', TODAY) === null, '모르는 이웃은 null');
ok(F.have(S, 'talk', NEXT) === 1 && F.have(S, 'talk', TODAY) === 0, '오늘 장부는 날마다 새로 (그날 것만 센다)');

/* ── 4. 선물 ── */
var G = { user: {} };
var g1 = F.gift(G, 'cafe', 'seed', { name: '씨앗' }, TODAY);
ok(g1.ok && g1.added === 2 && g1.like === false && g1.giftLine.length >= 1, '씨앗 선물 +2 (느루는 씨앗을 좋아하지 않는다)');
ok(F.gift(G, 'cafe', 'seed', {}, TODAY).ok === false, '선물은 하루 한 번');
var gd = F.gift(G, 'cafe', 'dish', { name: '해초전' }, NEXT);
ok(gd.ok && gd.added === 4 && gd.like === true, '좋아하는 것 (요리) 은 +1 더 (한 번에 4 까지)');
ok(F.giftPoint('goods', 'souvenir') === 1 && F.giftPoint('goods', 'seed') === 3 && F.giftPoint('sleep-1', 'souvenir') === 2, '선물 점수 (기념품 1 · 좋아하는 것 +1)');
var SS = { user: {} };
ok(F.gift(SS, 'sleep-1', 'souvenir', { id: 'shell' }, TODAY).ok === true, '기념품 보여 주기');
ok(F.gift(SS, 'sleep-1', 'souvenir', { id: 'shell' }, NEXT).ok === false, '같은 기념품은 그 이웃에게 한 번만');
ok(F.gift(SS, 'sleep-1', 'ghost', {}, LATER).ok === false, '모르는 선물은 안 된다');
ok(F.book(SS).n['sleep-1'].p === 2, '기념품 사이 +2 (좋아하는 것)');
/* 가진 것 (giftList) — 밖에서 넘긴 것만 */
var inv = { shells: 5, seeds: 0, dyes: { red: 1 }, dyeNames: { red: '빨강' }, dish: { id: 'ck_1', name: '해초전' }, souvenirs: [{ id: 'shell', name: '조개껍질' }] };
var gl = F.giftList({ user: {} }, 'clothes', inv);
ok(gl.map(function (x) { return x.kind; }).sort().join() === 'dish,dye,shell,souvenir', '가진 것만 선물 칸에 (씨앗 0 은 뺀다)');
ok(!F.giftList({ user: {} }, 'sleep-1', { souvenirs: [] }).some(function (x) { return x.kind === 'souvenir'; }), '기념품이 없으면 기념품 칸도 없다');

/* ── 5. 편지 ── */
var L = { user: {} };
F.talk(L, 'clothes', TODAY);
ok(F.lettersOf(L, 'clothes').length === 0, '낯섦에는 편지가 없다');
var up = F.add(L, 'clothes', 9, NEXT);   /* 1 → 10 = 아는 사이 */
ok(up.stageUp.indexOf(2) >= 0 && up.letters.length === 1 && up.letters[0].id === 'clothes' && up.letters[0].read === false, '아는 사이에 첫 편지가 온다');
ok(up.line && up.line.length >= 1, '칸이 오르면 그 이웃의 씨앗 줄을 말한다');
ok(F.unread(L, 'clothes') === 1 && F.unreadAll(L) === 1, '새 편지 수');
var rd = F.read(L, 'clothes', 'first', LATER);
ok(rd && rd.lines.length >= 3 && F.unread(L, 'clothes') === 0, '편지를 읽으면 새 편지 수가 준다');
ok(F.read(L, 'clothes', 'nope', LATER) === null, '없는 편지는 null');
var up2 = F.add(L, 'clothes', 20, LATER);   /* 10 → 30 = 오랜 이웃 */
ok(up2.letters.length === 1 && up2.letters[0].key === 'close', '오랜 이웃에 둘째 편지');
ok(F.lettersOf(L, 'clothes').length === 2 && F.lettersOf(L, 'clothes')[1].n === 2, '편지함 차례 (1 · 2)');
F.add(L, 'clothes', 5, LATER);
ok(F.lettersOf(L, 'clothes').length === 2, '같은 편지를 두 번 넣지 않는다');
ok(F.LETTERS.clothes.every(function (x) { return x.at === 2 || x.at === 4; }), '편지 두 통 (아는 사이 · 오랜 이웃)');
ok(F.IDS.every(function (id) { return F.LETTERS[id] && F.LETTERS[id].length === 2; }), '여덟 모두 편지 두 통');
ok(F.IDS.every(function (id) { return F.SEEDS[id] && F.SEEDS[id][2] && F.SEEDS[id][3]; }), '여덟 모두 씨앗 줄 (아는 사이 · 단짝)');

/* ── 6. 오늘의 부탁 ── */
var Q = { user: {} }, can = { talk: true, gift: true, run: true, water: true, beach: true, read: true, catch: true };
var f1 = F.fav(Q, TODAY, can);
ok(f1 && F.IDS.indexOf(f1.id) >= 0 && f1.need >= 1 && f1.done === false && f1.paid === false && f1.line.length >= 1, '오늘의 부탁 하나 (아직 안 함)');
ok(F.fav(Q, TODAY, can).id === f1.id, '같은 날은 같은 부탁 (무작위 없음)');
var days = {}, i;
for (i = 1; i <= 30; i++) { var d = '2026-12-' + (i < 10 ? '0' + i : i); var fv = F.fav({ user: {} }, d, can); days[fv.id] = 1; }
ok(Object.keys(days).length >= 6, '날이 바뀌면 부탁하는 이웃도 돈다 (' + Object.keys(days).length + '명)');
var noBeach = { talk: true, gift: true, run: true, water: true, beach: false, read: true, catch: true }, seenB = 0;
for (i = 1; i <= 40; i++) { var dd = '2026-11-' + (i < 10 ? '0' + i : i); var fv2 = F.fav({ user: {} }, dd, noBeach); if (fv2.act === 'beach') seenB++; }
ok(seenB === 0, '지금 할 수 없는 일 (바닷가) 은 부탁하지 않는다');
ok(F.fav({ user: {} }, TODAY, { talk: false, gift: false, run: false, water: false, beach: false, read: false, catch: false }) === null, '할 수 있는 부탁이 없으면 오늘은 없다');
/* 부탁 들어주기 → done → claim */
var R = { user: {} };
var fo = F.fav(R, TODAY, can), spec = F.FAV[fo.id];
var need = spec.need, act = spec.act, hit = null;
for (i = 0; i < need; i++) hit = F.mark(R, act, TODAY, 'clothes');
ok(hit.favors && hit.favors.id === fo.id && F.fav(R, TODAY, can).done === true, '부탁한 일을 하면 done');
ok(F.claim(R, TODAY).ok === true && F.claim(R, TODAY).ok === false, '답례는 한 번만');
ok(F.book(R).n[fo.id].p === (spec.p | 0), '답례로 사이가 오른다 (+' + (spec.p | 0) + ')');
var re = F.claim(R, TODAY);
ok(re.ok === false, '이미 받았으면 안 준다');
/* 말 걸기 · 선물도 부탁의 일로 센다 */
F.IDS.forEach(function (id) {
  var w = F.FAV[id]; if (!w) { fail++; console.log('  FAIL 부탁 없는 이웃 ' + id); return; }
  ok(F.ACTS.indexOf(w.act) >= 0 && w.need >= 1 && w.reward > 0 && w.line.length >= 1, id + ' 부탁 (일 · 수 · 답례 · 말)');
});
var T2 = { user: {} }, tf = null;
for (i = 0; i < 60; i++) { var t2 = '2026-10-' + (i % 28 + 1 < 10 ? '0' : '') + (i % 28 + 1); var fv3 = F.fav(T2, t2, can); if (fv3.act === 'talk') { tf = t2; break; } }
if (tf) {
  var before = F.fav(T2, tf, can), got = null;
  for (i = 0; i < before.need; i++) { var t3 = F.talk(T2, F.IDS[i + 1], tf); if (t3 && t3.favor) got = t3.favor; }
  ok(!!got, '말 걸기로 끝나는 부탁은 talk 가 알린다');
} else ok(true, '말 걸기 부탁이 그 달에 없음 (건너뜀)');

/* ── 7. 화면용 ── */
var V = { user: {} };
F.talk(V, 'goods', TODAY); F.gift(V, 'goods', 'seed', {}, TODAY);
var vw = F.view(V, TODAY);
ok(vw.length === 8 && vw[1].id === 'goods' && vw[1].p === 4 && vw[1].stageName === '인사하는 사이' && vw[1].talked === true && vw[1].gifted === true, '목록 (점수 · 칸 · 오늘 했나)');
ok(vw[0].talked === false && vw[0].gifted === false, '안 한 이웃은 false');
var sm = F.summary(V);
ok(sm.points === 4 && sm.deep === 0 && sm.unread === 0, '요약 (깊은 사이 수 · 새 편지)');

/* ── 8. 대사 · 편지의 규칙 ── */
function sentences(s) { return s.split(/(?<=[.…])\s+/).map(function (x) { return x.trim(); }).filter(Boolean); }
function lastJong(ch) { var c = ch.charCodeAt(0) - 0xAC00; return c >= 0 && c < 11172 ? c % 28 : -1; }
var COLOR_RX = /(회색|흰색|흰 돌|빨강|주황|노랑|초록|파랑|검정|줄무늬)/g;
var MARK = {   /* tools/test-npc.js 의 표 그대로 — 말투 표지는 제 이웃 줄에만 */
  '흠. (시침)': ['clothes', function (s) { return /흠\./.test(s); }],
  '한다체 -다. (시침)': ['clothes', function (s) { return sentences(s).some(function (q) { return /다\.$/.test(q); }); }],
  '되풀이 (모아)': ['goods', function (s) { return /(?<![가-힣])([가-힣]+(?: [가-힣]+)?)[.,]? \1(?![가-힣])/.test(s); }],
  '… (느루)': ['cafe', function (s) { return /…/.test(s); }],
  '-는데 · -고 끝 (느루)': ['cafe', function (s) { return sentences(s).some(function (q) { return /(는데|인데|은데|고)[.…,]$/.test(q); }) || /(는데|인데|고),$/.test(s); }],
  '있잖아 (토리)': ['sleep-1', function (s) { return /있잖아/.test(s); }],
  '-대 · -래 (토리)': ['sleep-1', function (s) { return sentences(s).some(function (q) { return /(대|(?<!고)래)\.$/.test(q); }); }],
  '툭 · 통 · 쿵 꼬리 (소금)': ['sleep-2', function (s) { return sentences(s).some(function (q) { return /^(툭|통|쿵)\.$/.test(q); }); }],
  '색 이름 (몽돌)': ['sleep-3', function (s) { return (s.match(COLOR_RX) || []).length >= 1; }],
  '어이 (뱃고동)': ['sleep-4', function (s) { return /어이/.test(s); }],
  '크기 견줌 (뱃고동)': ['sleep-4', function (s) { return /[가-힣]만 (한|하지|해서)(?![가-힣])|만큼/.test(s); }],
  '끝. (소라)': ['stylist', function (s) { return sentences(s).some(function (q) { return /(^|, )끝\.$/.test(q); }); }],
  '시킴말 (소라)': ['stylist', function (s) { return sentences(s).some(function (q) { return /(^|\s)(앉아|가만|봐|들어)\.$/.test(q); }); }],
  '-ㄹ게 (소라)': ['stylist', function (s) { var m = s.match(/([가-힣])게\./g) || []; return m.some(function (z) { return lastJong(z[0]) === 8; }); }]
};
function linesOf(id) {
  var out = [];
  (F.LETTERS[id] || []).forEach(function (L) { L.lines.forEach(function (s) { out.push({ where: id + ' letter ' + L.key, s: s }); }); });
  ['like', 'plain'].forEach(function (k) { F.GIFT_LINE[id][k].forEach(function (v) { v.forEach(function (s) { out.push({ where: id + ' gift ' + k, s: s }); }); }); });
  F.FAV[id].line.forEach(function (v) { v.forEach(function (s) { out.push({ where: id + ' fav', s: s }); }); });
  Object.keys(F.SEEDS[id]).forEach(function (k) { F.SEEDS[id][k].forEach(function (v) { v.forEach(function (s) { out.push({ where: id + ' seed' + k, s: s }); }); }); });
  return out;
}
var allCount = 0;
F.IDS.forEach(function (id) {
  var rows = linesOf(id), byWrap = {};
  rows.forEach(function (t) {
    var s = t.s, w = t.where; allCount++;
    ok(PLAIN_RX.test(s), w + ' 이모지 · 기호 없음: ' + s);
    ok(!PRESS_RX.test(s), w + ' 재촉 없음: ' + s);
    ok(!MODEL_RX.test(s), w + ' 모델인 척 없음: ' + s);
    ok(!CLAIM_RX.test(s), w + ' 마음 낱말 없음 (CLAIM_RX): ' + s);
    ok(!TAP_BAN.test(s), w + ' 금지 낱말 없음 (TAP_BAN): ' + s);
    ok(!/다락/.test(s), w + ' 다락 문어 이야기 없음: ' + s);
    ok(!/(요|니다)[.!?…]*$/.test(s), w + ' 반말: ' + s);
    ok(Array.from(s).length <= 28, w + ' 풍선 하나 28자까지: ' + s);
    (byWrap[w] = byWrap[w] || []).push(s);
  });
});
ok(allCount >= 120, '새 글 (씨앗 · 편지 · 선물 반응 · 부탁) ' + allCount + '줄');
Object.keys(MARK).forEach(function (nm) {
  var own = MARK[nm][0], t = MARK[nm][1];
  F.IDS.forEach(function (id) {
    var hits = linesOf(id).filter(function (x) { return t(x.s); }).length;
    if (id === own) ok(hits >= 2, nm + ' — 제 이웃 (' + id + ') 줄에 둘 이상 (지금 ' + hits + ')');
    else ok(hits === 0, nm + ' 가 ' + F.nameOf(id) + ' 줄에 샜다 (' + hits + ')');
  });
});
/* 같은 줄이 두 이웃 · 두 자리에 없음 */
var twice = {};
F.IDS.forEach(function (id) { linesOf(id).forEach(function (t) { ok(!twice[t.s] || twice[t.s] === id + t.where, '같은 줄이 두 번: ' + t.s); twice[t.s] = id + t.where; }); });

/* ── 9. 이 파일은 시계 · 난수 · DOM 을 부르지 않는다 ── */
var src = fs.readFileSync(path.join(__dirname, '..', 'js', 'friendship.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
ok(!/Math\.random|Date\.now|new Date|document\.|window\./.test(src), 'friendship.js 안에 시계 · 난수 · DOM 없음');

/* ── 10. 앱 · 쪽이 이어져 있나 ── */
var app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
var html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
var css = fs.readFileSync(path.join(__dirname, '..', 'css', 'style.css'), 'utf8');
ok(/<script src="js\/friendship.js"><\/script>/.test(html), 'index.html 이 friendship.js 를 싣는다');
ok(/id="friend-sheet"/.test(html) && /id="friend-body"/.test(html) && /id="friend-close"/.test(html), '이웃 수첩 창 (#friend-sheet · #friend-body · #friend-close)');
ok(/FRIENDSHIP\.normalize\(s\)/.test(app), '기록을 읽을 때 사이 칸도 맞춘다 (load 의 normalize)');
ok(/friendSection\(/.test(app) && /renderBag\(/.test(app), '살림 시트에 이웃 칸 (friendSection)');
ok(/friendMark\(/.test(app) && /friendMark\('run'\)/.test(app) && /friendMark\('water'\)/.test(app) && /friendMark\('beach'\)/.test(app), '달리기 · 물 주기 · 조개 줍기가 오늘 장부에 들어간다');
ok(/friendTalk\(/.test(app), '말 걸면 사이가 오른다 (npcSay)');
ok(/FS\.gift\(/.test(app) && /FS\.claim\(/.test(app) && /FS\.read\(/.test(app), '선물 · 부탁 답례 · 편지 읽기 길');
ok(/\.friend-list|\.friend-row|\.friend-fav/.test(css), '이웃 수첩 모양 (css)');

/* ── 11. 말 걸기에서 부탁 · 답례 · 사이가 깊을 때의 줄 (12-13 트랙2) ──
   오늘의 부탁을 한 이웃을 그 자리에서 누르면 부탁을 꺼내고 (다 하면 그 자리에서 답례) · 사이가 깊으면 그 칸까지 열린 씨앗 줄이 말풀에 섞인다 */
(function () {
  /* 오늘이 부탁하는 이웃을 찾는다 (날짜로 차례가 도는 규칙 그대로) */
  var day = TODAY, can = { talk: true, gift: true, run: true, water: true, beach: true, read: true };
  var S1 = { user: {} }, fv = F.fav(S1, day, can);
  ok(!!fv && F.IDS.indexOf(fv.id) >= 0, '오늘의 부탁이 한 이웃에게 (기존 규칙 그대로)');
  var t0 = F.favTalk(S1, fv.id, day, can);
  ok(t0 && t0.kind === 'ask' && t0.id === fv.id && Array.isArray(t0.line) && t0.line.length && t0.shells === 2, '그 이웃을 누르면 부탁하는 말 (아직 안 했으면 ask · 답례 조개 2)');
  var others = F.IDS.filter(function (id) { return id !== fv.id; });
  ok(others.every(function (id) { return F.favTalk(S1, id, day, can) === null; }), '다른 이웃을 누르면 부탁을 꺼내지 않는다 (null)');
  ok(F.favTalk(S1, 'ghost', day, can) === null, '모르는 이웃은 null');
  /* 부탁을 들어준 뒤 → pay */
  F.mark(S1, F.FAV[fv.id].act, day);
  var t1 = F.favTalk(S1, fv.id, day, can);
  ok(t1 && t1.kind === 'pay' && t1.shells === 2, '다 하고 누르면 그 자리에서 답례 (pay)');
  var c1 = F.claim(S1, day);
  ok(c1.ok && c1.shells === 2 && F.favTalk(S1, fv.id, day, can) === null, '답례를 받은 뒤엔 같은 이웃이 다시 꺼내지 않는다');
  /* 씨앗 줄: 칸이 차면 열리고, 그 칸 미만은 빈 배열 */
  ok(F.seedsFor('clothes', 0).length === 0 && F.seedsFor('clothes', 1).length === 0, '낯섦 · 인사하는 사이엔 씨앗 줄 없음');
  ok(F.seedsFor('clothes', 2).length === F.SEEDS.clothes[2].length, '아는 사이엔 2칸 씨앗 줄');
  ok(F.seedsFor('clothes', 3).length === F.SEEDS.clothes[2].length + F.SEEDS.clothes[3].length, '단짝엔 3칸 씨앗 줄까지');
  ok(F.seedsFor('clothes', 4).length === F.seedsFor('clothes', 3).length, '오랜 이웃은 단짝과 같다 (더 지어내지 않는다)');
  ok(F.IDS.every(function (id) { return F.seedsFor(id, 4).length >= 3 && F.seedsFor(id, 4).every(function (v) { return v.every(function (s) { return Array.from(s).length <= 28 && PLAIN_RX.test(s) && !PRESS_RX.test(s) && !CLAIM_RX.test(s) && !TAP_BAN.test(s) && !MODEL_RX.test(s); }); }); }), '여덟 이웃의 씨앗 줄 전부 — 28자 · 금지 낱말 없음 (말풀에 그대로 들어간다)');
  /* NPC.line 에 더한 줄이 실제로 선택된다 (호감도가 말풀을 늘린다) */
  var id0 = 'clothes', seen = {};
  for (var n = 0; n < 40; n++) { var ln = NPC.line(id0, 'talk', {}, n, { more: F.seedsFor(id0, 4) }); if (ln) seen[ln.bubbles.join(' / ')] = 1; }
  ok(Object.keys(seen).length >= 7, '사이가 깊으면 대본 5줄 + 씨앗 줄까지 돈다 (지금 ' + Object.keys(seen).length + '줄)');
  var plain = {}; for (var m = 0; m < 40; m++) { var lp = NPC.line(id0, 'talk', {}, m); if (lp) plain[lp.bubbles.join(' / ')] = 1; }
  ok(Object.keys(plain).length === 5, '예전에는 5줄만 돌았다 (그대로 — extra 없으면 같은 줄)');
})();

console.log('test-friendship: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
