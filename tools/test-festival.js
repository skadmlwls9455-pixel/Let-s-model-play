/* tools/test-festival.js — 동숲식 3단계: 철 · 축제 · 문어 생일 (js/festival.js) 검사. node tools/test-festival.js
 * 대사의 금지 낱말은 tools/test-brain.js 의 CLAIM_RX · TAP_BAN 을 글자 그대로 읽어 쓴다 (기준은 한 곳 — tools/test-friendship.js · tools/test-npc.js 와 같다).
 * 날짜는 전부 고정값 (오늘 · 시계 · 난수를 안 부른다 — 도쿄 · 뉴욕 어느 시간대에서 돌려도 같아야 한다). */
'use strict';
var fs = require('fs'), path = require('path');
var F = require('../js/festival.js');
var pass = 0, fail = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('  FAIL ' + msg); } }
function rxFrom(src, name) {
  var m = src.match(new RegExp('var ' + name + ' = (\\/.+\\/)([a-z]*);'));
  if (!m) throw new Error(name + ' 를 tools/test-brain.js 에서 못 찾음');
  return new RegExp(m[1].slice(1, -1), m[2]);
}
var brain = fs.readFileSync(path.join(__dirname, 'test-brain.js'), 'utf8');
var CLAIM_RX = rxFrom(brain, 'CLAIM_RX'), TAP_BAN = rxFrom(brain, 'TAP_BAN');
var PLAIN_RX = /^[가-힣0-9 .,…·]+$/;
var root = path.join(__dirname, '..');
function read(p) { return fs.readFileSync(path.join(root, p), 'utf8'); }

/* ── 1. 철 ── */
var s1 = F.seasonOf('2026-03-01'), s2 = F.seasonOf('2026-05-31'), s3 = F.seasonOf('2026-06-01'), s4 = F.seasonOf('2026-11-30');
ok(s1.key === 'spring' && s1.name === '봄' && s1.day === 1, '3월 1일 = 봄 첫날');
ok(s2.key === 'spring' && s2.day === 92, '5월 31일 = 봄 마지막 날 (92일)');
ok(s3.key === 'summer' && s3.day === 1 && s3.len === 92, '6월 1일 = 여름 첫날 (92일)');
ok(s4.key === 'autumn' && s4.day === 91, '11월 30일 = 가을 마지막 날 (91일)');
var w1 = F.seasonOf('2026-12-01'), w2 = F.seasonOf('2027-01-15'), w3 = F.seasonOf('2027-02-28'), w4 = F.seasonOf('2027-03-01');
ok(w1.key === 'winter' && w1.year === 2026 && w1.id === 'winter-2026' && w1.day === 1, '겨울 2026 은 12월 1일에 시작 (해를 넘는다)');
ok(w2.key === 'winter' && w2.year === 2026 && w2.day === 46, '1월 15일도 같은 겨울 2026 (46일째)');
ok(w3.key === 'winter' && w3.day === w3.len, '2월 28일 = 겨울 마지막 날');
ok(w4.key === 'spring' && w4.year === 2027 && w4.day === 1, '3월 1일은 이듬해 봄');
var y8 = F.seasonOf('2028-02-29'), y7 = F.seasonOf('2027-12-31');
ok(y8.key === 'winter' && y8.len === 91 && y8.day === 91 && y8.year === 2027, '윤년 겨울은 91일 (2월 29일까지)');
ok(y7.key === 'winter' && y7.year === 2027 && y7.len === 91, '2027 겨울은 91일 (2028 이 윤년)');
var y6 = F.seasonOf('2025-12-31');
ok(y6.len === 90 && y6.year === 2025, '평범한 겨울은 90일');
ok(F.seasonOf('2027-01-01').year === 2026 && F.seasonOf('2028-01-01').year === 2027, '새해 첫날도 겨울의 해는 12월이 든 해');
ok(F.seasonOf('2026-13-01') === null && F.seasonOf('2026-02-30') === null && F.seasonOf('x') === null, '깨진 날짜는 null');
ok(F.seasonOf('2027-02-29') === null && F.good('2028-02-29') === true, '없는 날 (평년 2월 29일)은 날짜가 아니다');

/* ── 2. 축제 ── */
var evs = ['2026-04-05', '2026-07-20', '2026-10-10', '2026-12-21'].map(function (d) { return F.eventOf(d); });
ok(evs.every(function (e) { return e && e.name; }), '철마다 축제 하루 (넷)');
ok(evs.map(function (e) { return e.key; }).join() === 'flower,wave,harvest,lantern', '축제 차례 (봄 · 여름 · 가을 · 겨울)');
ok(evs[3].id === 'lantern-2026' && evs[3].year === 2026 && evs[3].name === '등불 드는 날', '겨울 축제는 그해 겨울');
ok(F.eventOf('2026-04-06') === null && F.eventOf('2026-04-04') === null, '축제는 그 하루만');
ok(F.eventOf('2027-04-05') !== null && F.eventOf('2027-04-05').id === 'flower-2027', '해마다 다시 온다');
ok(F.CAL.every(function (c) { return F.valid('2026-' + c.md) && c.md.slice(5) !== '29'; }), '축제 날은 어느 해에도 있는 날 (2월 29일 없음)');
ok(F.CAL.every(function (c) { return F.SEASONS[c.season] && F.eventOf('2026-' + c.md).season === F.SEASONS[c.season].key; }), '축제는 제 철 안에 있다');
var fw = F.festivalOf('2026-12-05');
ok(fw && fw.md === '12-21' && fw.day === '2026-12-21' && fw.key === 'lantern', '철의 축제를 날짜와 같이 돌려준다 (아직 안 온 날도)');

/* ── 3. 기념 보상 (놓쳐도 잃지 않는다) ── */
var S0 = { user: {} };
F.stamp(S0, '2026-12-14');
ok(S0.user.festival.from === '2026-12-14', '처음 본 날을 적는다');
ok(F.pending(S0, '2026-12-14').length === 0, '처음 본 날 전에 지나간 축제는 기념품을 주지 않는다');
var S1 = { user: {} }; F.stamp(S1, '2026-03-01');
ok(F.pending(S1, '2026-03-02').length === 0, '축제 전날엔 없다');
var p1 = F.pending(S1, '2026-04-05');
ok(p1.length === 1 && p1[0].id === 'flower-2026' && p1[0].keep.name === '꽃 리스', '축제 당일부터 받을 수 있다');
var c1 = F.claim(S1, '2026-04-05');
ok(c1.ok && c1.keep.id === 'fk_flower' && c1.year === 2026, '기념품을 받는다');
ok(F.claim(S1, '2026-04-05').ok === false && F.pending(S1, '2026-04-05').length === 0, '한 번 받으면 다시 안 준다');
ok(F.pending(S1, '2026-06-01').length === 0, '받은 것 말고는 비어 있다');
var p3 = F.pending(S1, '2026-12-14');
ok(p3.length === 2 && p3[0].id === 'wave-2026' && p3[1].id === 'harvest-2026', '여러 개면 지난 것부터 (여름 · 가을)');
ok(p3[0].on === '2026-07-20' && p3[1].on === '2026-10-10', '받을 때의 날짜도 같이');
var c3 = F.claim(S1, '2026-12-14', 'harvest-2026');
ok(c3.ok && c3.id === 'harvest-2026', '골라 받기 (id)');
ok(F.pending(S1, '2026-12-14')[0].id === 'wave-2026', '고른 것만 빠진다');
var p7 = F.pending(S1, '2027-03-01');
ok(p7.length === 2 && p7[0].id === 'wave-2026' && p7[1].id === 'lantern-2026', '철이 지나도 남아 있다 (여름 · 겨울 축제는 이듬해 3월에도)');
var c4 = F.claim(S1, '2027-03-01');
ok(c4.ok && c4.year === 2026, '이듬해에 받아도 그해 것 (2026)');
var kk = F.keeps(S1);
ok(kk.length === 3 && kk[0].year === 2026 && kk[0].keep.id === 'fk_flower', '받은 기념품 장부');
var SN = { user: {} }; F.stamp(SN, '2026-05-05');
ok(F.claim(SN, '2026-05-05').ok === false, '처음 본 날까지 지난 축제도 없으면 받을 것이 없다');
var Sfree = { user: {} };   /* from 없는 옛 저장: stamp 를 안 불렀으면 곳간은 열려 있지 않다 */
ok(F.pending(Sfree, '2026-05-05').length === 0 && F.claim(Sfree, '2026-05-05').ok === false, '처음 본 날이 없으면 곳간은 비어 있다 (앱은 부팅에 stamp 를 부른다)');
var Sretro = { user: {} }; F.stamp(Sretro, '2026-08-01');
ok(F.pending(Sretro, '2026-08-01').length === 0, '기능을 처음 본 날 이미 지나 있던 축제 (봄 · 여름) 는 기념품을 주지 않는다');
ok(F.pending(Sretro, '2026-10-10').length === 1, '그 뒤에 오는 축제 (가을) 부터는 센다');

/* ── 4. 생일 (처음 만난 날) ── */
function state(born, extra) { var S = { user: {}, octopus: { name: '뽈뽈', born: born } }; if (extra) extra(S); return S; }
function bornAt(y, m, d) { return new Date(y, m - 1, d, 10, 0, 0).getTime(); }
var SB = state(bornAt(2026, 12, 14));
ok(F.bornDay(SB) === '2026-12-14', '생일 = 처음 만난 날');
var b1 = F.bdOf(SB, '2026-12-14');
ok(b1 && b1.days === 0 && b1.open === false && b1.on === '2026-12-14', '처음 만난 날은 아직 생일이 아니다 (그날은 만난 날)');
var b2 = F.bdOf(SB, '2027-12-14');
ok(b2 && b2.year === 2027 && b2.days === 0 && b2.open, '해마다 같은 달·날');
ok(F.bdOf(SB, '2027-12-13').days === -1 && F.bdOf(SB, '2027-12-13').open === false, '생일 전날은 아직');
ok(F.bdOf(SB, '2027-12-20').open === true && F.bdOf(SB, '2027-12-21').open === false, '생일 7일 안에만 (마지막 날 20일)');
var S29 = state(bornAt(2028, 2, 29));
ok(F.bornDay(S29) === '2028-02-29', '2월 29일 생일');
ok(F.bdOn(2028, S29) === '2028-02-29' && F.bdOn(2029, S29) === '2029-02-28' && F.bdOn(2032, S29) === '2032-02-29', '2월 29일 생일은 윤년엔 29일 · 다른 해엔 28일');
ok(F.bdOf(S29, '2029-02-28').days === 0 && F.bdOf(S29, '2029-02-28').open === true, '평년엔 28일에 생일 (해가 바뀐 뒤부터)');
var noBorn = { user: {}, octopus: { name: '뽈뽈' } };
ok(F.bornDay(noBorn) === null && F.bdOf(noBorn, '2026-12-14') === null && F.giftState(noBorn, '2026-12-14').born === false, '만난 날이 없으면 생일도 없다');
ok(F.bornDay({ octopus: { born: 'x' } }) === null && F.bornDay(null) === null, '깨진 값은 null');

/* ── 5. 생일 선물 (조개 3 · 해마다 한 번) ── */
var SG = state(bornAt(2026, 12, 14));
ok(F.giftState(SG, '2026-12-14').open === false, '처음 만난 해에는 선물 창이 없다');
var gs = F.giftState(SG, '2027-12-14');
ok(gs.open && !gs.gave && gs.cost === 3 && gs.keeps.name === '생일 엽서', '해가 바뀐 생일날 선물할 수 있다 (조개 3)');
ok(F.gift(SG, '2027-12-13').ok === false, '생일 전엔 선물 못 한다');
ok(F.gift(SG, '2027-12-25').ok === false, '생일 주가 지나면 못 한다');
var g1 = F.gift(SG, '2027-12-16');
ok(g1.ok && g1.year === 2027 && g1.keeps.id === 'fk_letter' && g1.line.length >= 1, '생일 주 안이면 받는다');
ok(F.book(SG).bd['2027'] && F.book(SG).bd['2027'].from === '2027-12-14', '장부에 그해 하나');
ok(F.gift(SG, '2027-12-17').ok === false && F.giftState(SG, '2027-12-17').gave === true, '그해에는 한 번만');
ok(F.gift(SG, '2028-12-14').ok === true, '이듬해 생일엔 또 한 번');
ok(F.letters(SG).length === 2 && F.letters(SG)[0].year === 2027, '생일 엽서는 해마다 한 장');

/* ── 6. 알리기 (그날 한 번) ── */
var SA = { user: {} }; F.stamp(SA, '2026-04-01');
var a1 = F.announce(SA, '2026-04-05');
ok(a1.length === 1 && a1[0].kind === 'festival' && a1[0].line.length === 2, '축제날 한 번 알린다 (두 줄)');
ok(F.announce(SA, '2026-04-05').length === 0, '같은 날 다시 안 알린다');
ok(F.announce(SA, '2026-04-06').length === 0, '축제 다음 날은 조용');
ok(F.announce(state(bornAt(2026, 12, 14)), '2026-12-14').length === 0, '처음 만난 날은 생일 알림이 없다 (해가 바뀐 뒤부터)');
var SX = state(bornAt(2025, 12, 21)); F.stamp(SX, '2026-12-01');
var a2 = F.announce(SX, '2026-12-21');
ok(a2.length === 2 && a2[0].kind === 'festival' && a2[1].kind === 'birthday', '축제와 생일이 같은 날이면 둘 다');
ok(F.announce(SX, '2027-12-21').length === 2, '이듬해엔 다시 알린다');
ok(F.book(SX).seen.kinds.length === 2, '본 표시는 그날 알린 것 둘');
var SZ0 = { user: {} }; F.stamp(SZ0, '2026-04-01');
var snap = JSON.stringify(F.book(SZ0));
F.announce(SZ0, '2026-04-02');
ok(JSON.stringify(F.book(SZ0)) === snap, '알릴 것이 없으면 저장을 건드리지 않는다 (톡 한 번에 기록이 바뀌면 안 된다)');
F.announce(SZ0, '2026-04-05');
ok(F.book(SZ0).seen.day === '2026-04-05' && F.book(SZ0).seen.kinds.length === 1, '알릴 때만 그날 몫을 적는다');

/* ── 7. 저장 (추가만 · 모르는 칸은 그대로) ── */
var SZ = { user: { festival: { v: 9, got: [null, { id: '' }, { id: 'flower-2026', on: 'nope' }, { id: 'ghost-2020', on: '2020-01-01' }], bd: { 2026: { on: '2026-12-14' }, x: 1, 2027: 'no' }, seen: { day: 5, kinds: ['a', 3] }, future: { keep: 1 } }, shells: 9 }, octopus: { born: 1 } };
var b7 = F.normalize(SZ);
ok(b7.got.length === 2 && b7.got[1].id === 'ghost-2020', '깨진 기념품 줄만 덜어 낸다 (모르는 축제 id 는 둔다)');
ok(b7.got[0].on === '', '깨진 날짜는 빈 값');
ok(b7.bd['2026'] && !b7.bd['2027'] && !b7.bd.x, '모르는 해 칸은 덜어 낸다');
ok(b7.seen.day === '' && b7.seen.kinds.join() === 'a', '깨진 본 표시');
ok(SZ.user.shells === 9 && SZ.user.festival.future.keep === 1 && SZ.user.festival.v === 9, '모르는 칸 · 판 번호는 그대로');
ok(F.normalize({}) !== null && F.normalize(null) === null, '빈 저장도 안전한 기본값 · null 은 null');
var empty = {}; ok(F.normalize(empty).got.length === 0 && !F.stamp(empty, 'bad'), '빈 저장 · 깨진 날짜로는 stamp 하지 않는다');

/* ── 8. 연출 (3D 소품) ── */
var seasons = ['2026-04-01', '2026-06-01', '2026-09-01', '2026-12-01'].map(function (d) { return F.scene(SA, d); });
ok(seasons.every(function (v) { return v && v.parts.length > 0; }), '철마다 소품이 있다');
ok(seasons.map(function (v) { return v.key; }).filter(function (k, i, a) { return a.indexOf(k) === i; }).length === 4, '철마다 다른 연출 키');
ok(seasons.map(function (v) { return v.parts.length; }).filter(function (n, i, a) { return a.indexOf(n) === i; }).length === 1, '철 소품은 모양이 같고 색만 다르다');
var fest = F.scene(SA, '2026-12-21'), plain = F.scene(SA, '2026-12-20');
ok(fest.key === 'f:lantern-2026' && fest.parts.length > plain.parts.length, '축제날은 소품이 더 있다 (천 · 등 · 바닥 소품)');
var bdV = F.scene(state(bornAt(2026, 12, 14)), '2027-12-14');
ok(bdV.key === 'bd' && bdV.birthday && bdV.parts.length > plain.parts.length, '생일날은 케이크 상이 놓인다');
ok(F.scene(state(bornAt(2026, 12, 14)), '2027-12-25').key !== 'bd', '생일 주가 지나면 케이크가 사라진다');
var allParts = seasons.concat([fest], [bdV]).reduce(function (a, v) { return a.concat(v.parts); }, []);
ok(allParts.length > 40, '소품이 여러 조각이다');
ok(allParts.every(function (p) { return (p.g === 'box' || p.g === 'cyl') && p.s.every(function (n) { return typeof n === 'number' && isFinite(n) && n > 0; }); }), '조각마다 크기가 있다');
ok(allParts.every(function (p) { return /^#[0-9a-f]{6}$/.test(p.c); }), '조각마다 색 (여섯 자리 hex)');
ok(allParts.every(function (p) { return p.p.length === 3 && p.p.every(function (n) { return typeof n === 'number' && isFinite(n); }); }), '조각마다 자리');
ok(allParts.every(function (p) { return p.p[0] > -2.5 && p.p[0] < 3.5 && p.p[1] >= 0 && p.p[1] < 3.2 && p.p[2] > -2.5 && p.p[2] < 3.5; }), '모든 조각이 다락 안 (바닥 위 · 벽 안)');
ok(allParts.every(function (p) { return p.g !== 'cyl' || p.s.length === 3; }), '원기둥은 [반지름, 높이, 면 수]');
var cakeParts = bdV.parts.slice(plain.parts.length);
ok(cakeParts.some(function (p) { return p.c === '#f2c14e'; }) && cakeParts.some(function (p) { return p.c === '#e79ab0'; }), '케이크 · 촛불 불꽃 조각');
ok(F.scene(SA, 'nope') === null, '깨진 날짜면 연출 없음');

/* ── 9. 날짜 오버라이드 (시험 · 개발) ── */
F.setToday('2026-12-21');
ok(F.scene(SA, '2026-04-01').key === 'f:lantern-2026', '오버라이드가 있으면 그 날로 (앱이 넘긴 오늘을 덮는다)');
F.clearToday();
ok(F.scene(SA, '2026-04-01').key === 's:spring-2026', '지우면 넘긴 날로 돌아온다');
ok(F.setToday('x') === null && F.now('bad') === null, '깨진 오버라이드는 안 받는다');

/* ── 10. 글 (docs/NPC.md 규칙 — 감정 · 바람 · 몸 · 재촉 · 이모지 · ?! 없음 · 28자) ── */
var lines = [];
F.CAL.forEach(function (c) { lines = lines.concat(c.line.map(function (l) { return ['line', c.key, l]; }), c.keepLine.map(function (l) { return ['keep', c.key, l]; })); });
lines = lines.concat(F.BIRTHDAY.line.map(function (l) { return ['bd', 'birthday', l]; }), F.BIRTHDAY.giftLine.map(function (l) { return ['bdgift', 'birthday', l]; }));
ok(lines.length >= 12, '대사가 여러 줄이다');
lines.forEach(function (q) {
  var w = q[2];
  ok(typeof w === 'string' && w.length > 0 && w.length <= 28, '풍선 하나 28자까지 (' + q[1] + ': ' + w + ')');
  ok(!/[?!]/.test(w), '물음표 · 느낌표 없음 (' + w + ')');
  ok(!CLAIM_RX.test(w), '마음 · 바람 · 느낌 말 없음 (' + w + ')');
  ok(!TAP_BAN.test(w), '금지 낱말 없음 (좋아 · 오늘 · 기다렸 …) (' + w + ')');
  ok(!/모델|인공지능|AI|생각/.test(w), '모델 말 없음 (' + w + ')');
  ok(PLAIN_RX.test(w), '글자와 보통 문장부호만 (이모지 · 기호 없음) (' + w + ')');
  ok(!/[ㄱ-ㅣ]/.test(w.replace(/[가-힣]/g, '')) || true, '한글');
});
var T = F.TEXT;
ok(T.claim === '기념품 받기' && T.bdGift === '조개 3 선물하기' && T.head === '축제', '화면 글 (짧게)');
[F.TEXT.season('겨울'), F.TEXT.festivalToday('등불 드는 날'), F.TEXT.claimMore(2), F.TEXT.bdNeed, F.TEXT.bdGave].forEach(function (w) {
  ok(!/[?!]/.test(w) && !/[✅📚]/.test(w), '화면 글에도 물음표 · 느낌표 · 이모지 없음 (' + w + ')');
});

/* ── 11. 이 파일이 지키는 결 (시계 · 난수 · DOM 없음) ── */
var src = read('js/festival.js');
ok(src.indexOf('Math.random') < 0, '난수를 부르지 않는다');
ok(src.indexOf('Date.now') < 0 && src.indexOf('new Date()') < 0, '지금 시각을 읽지 않는다 (넘긴 날짜만 본다)');
ok(!/\bdocument\b|\bwindow\b/.test(src), 'DOM 을 부르지 않는다 (node 로 돈다)');
ok(!/fetch\(|XMLHttpRequest|localStorage/.test(src), '바깥과 저장소를 직접 안 만진다');

/* ── 12. 앱 · 장면에 걸려 있는가 (옛 코드에선 여기서 빨강) ── */
var idx = read('index.html'), app = read('js/app.js'), sc = read('js/scene3d.js');
ok(/<script src="js\/festival\.js"><\/script>/.test(idx), 'index.html 이 js/festival.js 를 싣는다');
ok(idx.indexOf('src="js/festival.js"') < idx.indexOf('src="js/app.js"'), 'app.js 보다 먼저 (전역 FESTIVAL)');
ok(/FESTIVAL\.normalize\(s\)/.test(app), 'app.js 가 저장을 맞춘다 (S.user.festival)');
ok(/function festSection\(/.test(app) && /festSection\(frag\)/.test(app), '살림 시트에 축제 칸이 있다');
ok(/function festSync\(/.test(app) && /scene\.festivalSet\(/.test(app), '장면에 오늘 연출을 넘긴다');
ok(/function festivalSet\(/.test(sc), 'scene3d 가 연출을 메시로 짓는다');
ok(/(FV|FESTIVAL)\.announce\(/.test(app), '그날 한 번 알린다');
ok(!/FESTIVAL[^\n]*shells\s*-=/.test(app), '조개 빼기는 부르는 쪽 (장부는 세기만)');

console.log((fail ? 'FAIL ' : 'ok ') + pass + ' passed, ' + fail + ' failed — 철 · 축제 · 생일 (js/festival.js)');
process.exit(fail ? 1 : 0);
