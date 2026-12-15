/* tools/test-phase3.js — Phase 3 (타이밍 채집·벌목 · 계절 마당 텃밭 · 이웃 생일·마을 달력) 정직 검사.
 * node tools/test-phase3.js */
'use strict';
var fs = require('fs'), path = require('path');
global.NPC = require('../js/npc.js');
var G = require('../js/gathering.js');
var GD = require('../js/garden.js');
var FV = require('../js/festival.js');
var FS = require('../js/friendship.js');
var pass = 0, fail = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('  FAIL ' + msg); } }

/* ── 1. 타이밍 채집 · 관찰 후 놓아주기 · 숲길 나무 베기 ── */
var S1 = { user: {} };
var tf = G.took(S1, 'fish', { day: '2026-04-12', season: 'spring', hour: 10, got: true, perfect: true });
ok(tf.ok && tf.perfect === true && tf.bonusShells === 1 && tf.released === true, '낚시 완벽 타이밍 → 바다유리 보너스 +1 & 바다로 놓아줌');
var tb = G.took(S1, 'bug', { day: '2026-04-12', season: 'spring', hour: 10, got: true, perfect: false });
ok(tb.ok && tb.perfect === false && tb.bonusShells === 0 && tb.released === false, '일반 타이밍 곤충 채집 → 보너스 0');

ok(G.woodLeft(S1, '2026-04-12') === 3 && G.woodCount(S1) === 0, '나무 베기 하루 3회 · 초기 장작 0');
var w1 = G.chop(S1, { day: '2026-04-12', perfect: true });
ok(w1.ok && w1.gain === 2 && w1.wood === 2 && w1.bonusSeed === 1 && w1.left === 2, '첫 나무 베기 완벽 → 장작 +2 & 보너스 씨앗 1');
var w2 = G.chop(S1, { day: '2026-04-12', perfect: true });
ok(w2.ok && w2.gain === 2 && w2.wood === 4 && w2.bonusSeed === 0 && w2.bonusShells === 1, '둘째 완벽 → 장작 +2 & 보너스 조개 1');
var w3 = G.chop(S1, { day: '2026-04-12', perfect: false });
ok(w3.ok && w3.gain === 1 && w3.wood === 5 && w3.left === 0, '셋째 일반 → 장작 +1 · 남은 0');
ok(G.chop(S1, { day: '2026-04-12', perfect: true }).ok === false, '하루 3회 초과 불가');
ok(G.woodUse(S1, 3) === 2 && G.woodUse(S1, 5) === -1, '장작 소비 정상 (부족 시 -1)');
ok(G.woodLeft(S1, '2026-04-13') === 3, '다음 날 나무 베기 횟수 복구');

/* ── 2. 스타듀식 마당 텃밭 (js/garden.js) ── */
ok(GD.CROPS.length === 8, '사계절 작물 8종');
['spring', 'summer', 'autumn', 'winter'].forEach(function (sea) {
  var list = GD.cropsForSeason(sea);
  ok(list.length === 2, sea + ' 계절 작물 2종');
  list.forEach(function (c) {
    ok(/^#[0-9a-f]{6}$/.test(c.hex) && c.need >= 2 && c.need <= 3 && c.sell >= 3, c.id + ' 작물 스펙 유효');
  });
});
var S2 = { user: {} };
GD.normalize(S2);
ok(GD.openPlots(S2, 3) === 3, '기본 3칸 해금');
ok(GD.unlockCost(3).wood === 3 && GD.unlockCost(3).shells === 4, '4번째 밭 해금 비용');
ok(GD.unlockPlot(S2, 3).open === 4 && GD.openPlots(S2, 3) === 4, '장작·조개로 4번째 밭 조기 해금');
ok(GD.unlockPlot(S2, 3).open === 5 && GD.unlockPlot(S2, 3).open === 6, '최대 6칸까지 확장');
ok(GD.unlockCost(6) === null && GD.unlockPlot(S2, 3).ok === false, '6칸 이후 더 열리지 않음');

var pCrop = GD.makeCropPlot('strawberry');
ok(pCrop && pCrop.crop === 'strawberry' && pCrop.color === '#df4d5e' && pCrop.need === 3, '딸기 작물 밭 객체 생성 (옛 color 규격 호환)');
var pi0 = GD.plotInfo(pCrop, '2026-04-12');
ok(pi0.kind === 'crop' && pi0.w === 0 && !pi0.ready && pi0.sceneWater === 0, '0단계 씨앗');
pCrop.water = 3; pCrop.wateredDay = '2026-04-12';
var pi3 = GD.plotInfo(pCrop, '2026-04-12');
ok(pi3.ready === true && pi3.sceneWater === 3 && pi3.today === true, '3단계 수확 가능');
var h1 = GD.harvestCrop(S2, 'strawberry');
ok(h1.ok && h1.gain === 2 && GD.countCrop(S2, 'strawberry') === 2, '딸기 수확 +2');
var sl = GD.sellCrop(S2, 'strawberry');
ok(sl.ok && sl.shells === 4 && GD.countCrop(S2, 'strawberry') === 1, '딸기 출하 +4 조개');
var tk = GD.takeCrop(S2, 'strawberry');
ok(tk.ok && tk.left === 0 && GD.pantry(S2).length === 0, '딸기 1개 소비 후 바구니 비움');

/* 기존 꽃 밭 호환 검사 */
var pFlow = { color: 'red', water: 2, wateredDay: '2026-04-12' };
var pf = GD.plotInfo(pFlow, '2026-04-12', function (id) { return id === 'red' ? ['red', '빨강', '#c8323a'] : null; });
ok(pf.kind === 'flower' && pf.ready === true && pf.hex === '#c8323a' && pf.name === '빨강', '기존 염료 꽃 밭 호환');

/* ── 3. 작물·장작·생일 선물 (js/friendship.js) ── */
var S3 = { user: {} };
var gw = FS.gift(S3, 'sleep-2', 'wood', { name: '장작' }, '2026-04-12');
ok(gw.ok && gw.like === true && gw.added === 3 && gw.expr === 'happy', '소금에게 장작 선물 → 아끼는 선물 (+3, happy)');
var gc = FS.gift(S3, 'cafe', 'crop', { id: 'strawberry', name: '봄 딸기' }, '2026-04-12');
ok(gc.ok && gc.like === true && gc.added === 4 && gc.expr === 'happy', '느루에게 텃밭 딸기 선물 → 아끼는 선물 (+4, happy)');
var gb = FS.gift(S3, 'cafe', 'crop', { id: 'strawberry', name: '봄 딸기', birthday: true }, '2026-12-16');
ok(gb.ok && gb.birthday === true && gb.added === 6 && gb.expr === 'happy', '생일 당일 선물 보너스 (+6, happy)');
var gl3 = FS.giftList(S3, 'sleep-2', { wood: 2, crops: [{ id: 'strawberry', name: '봄 딸기', n: 1 }] });
ok(gl3.some(function (x) { return x.kind === 'wood'; }) && gl3.some(function (x) { return x.kind === 'crop' && x.id === 'strawberry'; }), 'giftList에 장작 · 텃밭 작물 포함');

/* ── 4. 이웃 8명 생일 · 일요일 바닷가 장터 · 마을 달력 (js/festival.js) ── */
ok(FV.NPC_BDAYS.length === 8, '이웃 여덟 생일 등록');
var bdIds = FV.NPC_BDAYS.map(function (b) { return b.id; });
ok(FS.IDS.every(function (id) { return bdIds.indexOf(id) >= 0; }), '이웃 8명 전원 생일 존재');
ok(FV.npcBirthdayOf('2026-12-16').id === 'cafe', '12월 16일 = 느루 생일');
ok(FV.npcBirthdayOf('2026-03-18').id === 'clothes', '3월 18일 = 시침 생일');
ok(FV.npcBirthdayOf('2026-04-01') === null, '생일 없는 날 = null');
ok(FV.weekdayOf('2026-12-13') === 0 && FV.sundayMarket('2026-12-13') !== null, '2026-12-13 일요일 = 바닷가 장터');
ok(FV.weekdayOf('2026-12-15') === 2 && FV.sundayMarket('2026-12-15') === null, '화요일 = 장터 없음');
var cal = FV.calendarFor({ user: {}, octopus: { born: new Date(2025, 11, 15, 10, 0, 0).getTime() } }, '2026-12-16');
ok(cal && cal.season.key === 'winter' && cal.todayNpcBday && cal.todayNpcBday.id === 'cafe', '12월 16일 달력에 느루 오늘 생일 표시');
ok(cal.items.some(function (x) { return x.kind === 'festival' && x.key === 'lantern'; }), '겨울 달력에 등불 드는 날 포함');
ok(cal.items.some(function (x) { return x.kind === 'market'; }), '달력에 다가오는 일요일 장터 포함');

/* ── 5. 순수 모듈 규칙 (시계 · 난수 · DOM 없음) ── */
var gdSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'garden.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
ok(!/Math\.random|Date\.now|new Date|document\.|window\./.test(gdSrc), 'garden.js 안에 시계 · 난수 · DOM 없음');

console.log('test-phase3: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
