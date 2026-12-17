/* tools/test-cave.js — Phase 4 바닷가 해식동굴 탐험 엔진 단위 테스트 (Node 전용) */
'use strict';

const fs = require('fs');
const path = require('path');
const CAVE = require('../js/cave.js');
const GARDEN = require('../js/garden.js');

let pass = 0, fail = 0;
function ok(cond, msg) {
  if (cond) { pass++; }
  else { fail++; console.error('FAIL:', msg); }
}

/* 1. 하위 호환 초기화 & 시작 장비 */
{
  const S = { user: { shells: 5 } };
  const st = CAVE.state(S);
  ok(st.bestFloor === 1 && st.elevators.length === 1 && st.elevators[0] === 1, '초기 층/엘리베이터 1F');
  ok(st.equip.weapon === 'wood_sword' && st.equip.shield === 'wood_shield', '기본 검·방패 장착');
  ok((st.mats.bone | 0) >= 1 && (st.foods.spring_water | 0) >= 1, '초기 조합 재료·회복 샘물 지급');
  const hs = CAVE.heroStats(S);
  ok(hs.atk >= 10 && hs.def >= 5 && hs.maxHp >= 60, '초기 영웅 스탯 계산');
}

/* 2. 15층 3바이옴 & 5/10/15층 보스 · 미해금 층 점프 차단 */
{
  ok(CAVE.biomeOf(1).id === 'tide' && CAVE.biomeOf(5).id === 'tide', '1~5층 조개 해식동굴');
  ok(CAVE.biomeOf(6).id === 'coral' && CAVE.biomeOf(10).id === 'coral', '6~10층 산호 수정동굴');
  ok(CAVE.biomeOf(11).id === 'lantern' && CAVE.biomeOf(15).id === 'lantern', '11~15층 심해 등불유적');
  const S = { user: { shells: 0 } };
  const clamped = CAVE.startRun(S, 10);
  ok(clamped.floor === 1, '미해금 층(10F) 직접 진입 시 1F로 제한');
  const st = CAVE.state(S);
  [5, 10, 15].forEach(f => {
    st.bestFloor = f;
    const r = CAVE.startRun(S, f);
    ok(r.floor === f && r.nodes.length === 3 && r.nodes[1].kind === 'mine' && r.nodes[2].kind === 'boss' && r.nodes[2].enemy.boss === true, f + '층 보스·광맥 3노드 구성');
  });
}

/* 3. 전투 · 완벽 패링(강공격 막기) · 필살기 · 회복 */
{
  const S = { user: { shells: 0 } };
  const st = CAVE.state(S);
  st.bestFloor = 3;
  st.owned.crystal_shield = 1;
  CAVE.equip(S, 'crystal_shield');
  const run = CAVE.startRun(S, 1);
  const en = CAVE.curNode(run).enemy;
  const hp0 = en.hp;
  const atkRes = CAVE.actAttack(S, run);
  ok(atkRes && atkRes.dmg >= 2 && (en.hp < hp0 || atkRes.killed), '공격 시 적 체력 감소');

  /* 강공격(heavy) 예고 시 막기 → 완벽 패링: 피해 0 + 기절 + 반사 피해 + SP 대폭 증가 */
  const run2 = CAVE.startRun(S, 3);
  const en2 = CAVE.curNode(run2).enemy;
  en2.intent = 'heavy';
  const hpBefore = run2.hp;
  const spBefore = run2.sp;
  const pRes = CAVE.actGuard(S, run2);
  ok(pRes.parried === true && pRes.enemyDmg === 0 && run2.hp === hpBefore, '강공격 막기 → 완벽 패링(피해 0)');
  ok(en2.stun === 1 && run2.sp > spBefore && pRes.dmg === 6, '패링 시 적 기절 · SP 충전 · 수정방패 반사 피해');

  /* 필살기는 SP 100 미만이면 발동 불가, 100 이상이면 고화력 발동 + SP 초기화 */
  run2.sp = 50;
  ok(CAVE.actSkill(S, run2) === null, 'SP 부족 시 필살기 차단');
  run2.sp = 100;
  const skRes = CAVE.actSkill(S, run2);
  ok(skRes && skRes.type === 'skill' && skRes.dmg >= 12 && run2.sp === 0, 'SP 100 필살기 발동 및 소모');

  /* 회복 아이템 사용 */
  run2.hp = 10;
  const fBefore = st.foods.spring_water | 0;
  const hRes = CAVE.actUseFood(S, run2, 'spring_water');
  ok(hRes && hRes.heal > 0 && run2.hp > 10 && (st.foods.spring_water | 0) === fBefore - 1, '회복 샘물 사용 및 수량 차감');
}

/* 4. 광맥 3타 채굴 · 보스 격파 시 엘리베이터 6F/11F 해금 · 퇴각/패배 보상 정산 */
{
  const S = { user: { shells: 0 } };
  const st = CAVE.state(S);
  st.bestFloor = 5;
  st.owned.lantern_trident = 1;
  CAVE.equip(S, 'lantern_trident');
  const run5 = CAVE.startRun(S, 5);
  /* 노드 0 전투 격파 */
  for (let i = 0; i < 20 && run5.nodeIdx === 0 && run5.status === 'active'; i++) CAVE.actAttack(S, run5);
  ok(run5.nodeIdx === 1 && CAVE.curNode(run5).kind === 'mine', '노드 1 전투 격파 후 광맥 노드로 이동');
  /* 노드 1 광맥 3타 채굴 */
  CAVE.mineNode(S, run5);
  CAVE.mineNode(S, run5);
  const m3 = CAVE.mineNode(S, run5);
  ok(m3 && m3.cracked && m3.drops.length === 2 && run5.nodeIdx === 2, '광맥 3타 채굴 → 광물 2개 + 보스 노드로 이동');
  /* 노드 2 보스 격파 → 6F 엘리베이터 해금 + 전리품 은행 정산 */
  for (let i = 0; i < 30 && run5.status === 'active'; i++) CAVE.actAttack(S, run5);
  ok(run5.status === 'floor_clear', '5F 보스 격파로 층 클리어');
  ok(st.elevators.indexOf(6) >= 0 && st.bestFloor >= 6, '5F 보스 격파 시 6F 엘리베이터 해금');
  ok(S.user.shells > 0 && CAVE.totalMats(S) > 3, '클리어 시 조개·재료 자동 정산');

  /* 다음 층 내려가기 & 10F 보스 11F 해금 */
  CAVE.nextFloor(S, run5);
  ok(run5.floor === 6 && run5.status === 'active', '다음 층(6F) 진입');
  st.bestFloor = 10;
  const run10 = CAVE.startRun(S, 10);
  for (let i = 0; i < 80 && run10.status === 'active'; i++) {
    const cur = CAVE.curNode(run10);
    if (cur.kind === 'mine') CAVE.mineNode(S, run10);
    else CAVE.actAttack(S, run10);
  }
  ok(run10.status === 'floor_clear' && st.elevators.indexOf(11) >= 0, '10F 보스 격파 시 11F 엘리베이터 해금');

  /* 퇴각 정산 */
  const runRet = CAVE.startRun(S, 1);
  runRet.loot.coral = 3;
  const beforeCoral = st.mats.coral | 0;
  CAVE.retreat(S, runRet);
  ok(runRet.status === 'retreat' && (st.mats.coral | 0) === beforeCoral + 3, '퇴각 시 파밍 재료 100% 보존');
}

/* 5. 핀과 해골들식 2슬롯 조합 레시피 12종 (순서 무관 A+B === B+A) */
{
  const S = { user: { shells: 0 } };
  const st = CAVE.state(S);
  CAVE.RECIPES.forEach(r => {
    if (CAVE.MATERIALS[r.a]) st.mats[r.a] = 5; else st.foods[r.a] = 5;
    if (CAVE.MATERIALS[r.b]) st.mats[r.b] = 5; else st.foods[r.b] = 5;
    const kA = CAVE.MATERIALS[r.a] ? 'mat' : 'food';
    const kB = CAVE.MATERIALS[r.b] ? 'mat' : 'food';
    const p1 = CAVE.previewMix(S, { kind: kA, id: r.a }, { kind: kB, id: r.b });
    const p2 = CAVE.previewMix(S, { kind: kB, id: r.b }, { kind: kA, id: r.a });
    ok(p1.ok && p2.ok && p1.recipeId === r.id && p2.recipeId === r.id, '레시피 순서 무관 프리뷰: ' + r.id);
    const m = CAVE.mix(S, { kind: kB, id: r.b }, { kind: kA, id: r.a });
    ok(m.ok && m.mode === 'recipe' && st.recipes.indexOf(r.id) >= 0, '레시피 조합 성공 & 도감 해금: ' + r.id);
  });
  ok(st.recipes.length === 12, '전체 12종 레시피 도감 완성');
}

/* 6. 핀과 해골들식 장비 + 재료/강화물약 직접 주입 강화 (+1..+5 상한 · 속성 부여) */
{
  const S = { user: { shells: 0 } };
  const st = CAVE.state(S);
  st.mats.bone = 3;
  st.mats.flame_kelp = 2;
  st.foods.power_tonic = 2;
  const baseAtk = CAVE.gearStats(S, 'wood_sword').atk;

  const u1 = CAVE.mix(S, { kind: 'gear', id: 'wood_sword' }, { kind: 'mat', id: 'bone' });
  ok(u1.ok && u1.mode === 'infuse' && u1.nextLv === 1, '유목 검 + 유목뼈 → +1 강화');
  ok(CAVE.gearStats(S, 'wood_sword').atk === baseAtk + 2, '강화 공격력 +2 반영');

  const u2 = CAVE.mix(S, { kind: 'mat', id: 'flame_kelp' }, { kind: 'gear', id: 'wood_sword' });
  ok(u2.ok && u2.nextLv === 2 && CAVE.gearStats(S, 'wood_sword').elem === 'fire', '불꽃해초 주입 → 화염(fire) 속성 부여');

  const u3 = CAVE.mix(S, { kind: 'gear', id: 'wood_sword' }, { kind: 'food', id: 'power_tonic' });
  ok(u3.ok && u3.nextLv === 3 && CAVE.gearStats(S, 'wood_sword').atk === baseAtk + 9, '힘 물약 직접 주입 → 공격력 +5');

  CAVE.mix(S, { kind: 'gear', id: 'wood_sword' }, { kind: 'mat', id: 'bone' });
  CAVE.mix(S, { kind: 'gear', id: 'wood_sword' }, { kind: 'mat', id: 'bone' });
  const over = CAVE.previewMix(S, { kind: 'gear', id: 'wood_sword' }, { kind: 'mat', id: 'flame_kelp' });
  ok(!over.ok && over.why === 'max_lv', '+5 최대 강화 상한 차단');
}

/* 7. 마을 텃밭 작물 → 바닷가 파이(HP +90) 연계 */
{
  const S = { user: { shells: 0 } };
  GARDEN.harvestCrop(S, 'strawberry'); /* yield: 2 */
  const before = CAVE.state(S).foods.sea_pie | 0;
  const r = CAVE.bakeCropPie(S, GARDEN);
  ok(r.ok && (CAVE.state(S).foods.sea_pie | 0) === before + 1 && GARDEN.countCrop(S, 'strawberry') === 1, '텃밭 작물 1개 → 바닷가 파이 1개 변환');
}

/* 8. UI/엔진 코드에 원시 유니코드 이모지 0개 검증 */
{
  const emojiRx = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
  ['js/cave.js', 'js/cave-ui.js'].forEach(rel => {
    const src = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
    ok(!emojiRx.test(src), rel + ' 원시 이모지 0개');
  });
}

/* 9. 비폭력 수호자 톤 검증 */
{
  const S = { user: { shells: 0 } };
  const run = CAVE.startRun(S, 1);
  const nd = CAVE.curNode(run);
  ok(nd && nd.enemy && !/(괴물|사망|살해|시체)/.test(nd.enemy.name), '1F 적 이름 비폭력 톤: ' + (nd && nd.enemy && nd.enemy.name));
  [5, 10, 15].forEach(f => {
    ok(CAVE.BOSSES[f] && /수호/.test(CAVE.BOSSES[f].name), f + 'F 보스 수호자 명칭');
  });
}

/* 10. 내 문어 & 주민 동료 선택 · 카드 발동 · 유대 성장 */
{
  const S = { octopus: { name: '보라' }, user: { shells: 20, story: { friends: { n: { goods: { p: 3, met: true } } } } } };
  const list = CAVE.companionList(S);
  ok(list.length === 9 && list[0].id === 'octopus' && list[0].unlocked, '동료 목록 9종 & 내 문어 기본 합류');
  ok(CAVE.isCompanionUnlocked(S, 'goods'), '이웃 친밀도 보유 시 잡화점 주민 동료 해금');
  ok(CAVE.selectCompanion(S, 'goods') && CAVE.state(S).companion === 'goods', '잡화점 주민 동료 선택');
  const run = CAVE.startRun(S, 1);
  const uses0 = run.cardUses | 0;
  const res = CAVE.actCompanion(S, run);
  ok(uses0 >= 1 && res && res.type === 'companion' && res.companion === 'goods' && res.bond === 2, '동료 카드 발동 및 유대 +1 성장');
  ok((run.cardUses | 0) === uses0 - 1, '동료 카드 발동 후 사용 횟수 차감');
}

/* 11. 다락방 해수결정 공방 장식품 3종 & 12개 조합식 보존 */
{
  ok(Object.keys(CAVE.RECIPES).length === 12, '장비 조합식 12개 보존');
  const S = { octopus: { name: '보라' }, user: { shells: 10 } };
  const st = CAVE.state(S);
  st.mats.coral = 1; st.mats.brass = 1; st.mats.ice_shard = 1; st.mats.pearl_core = 1;
  const pv = CAVE.previewMix(S, { kind: 'mat', id: 'coral' }, { kind: 'mat', id: 'brass' });
  ok(pv.ok && pv.mode === 'curio' && pv.curioId === 'coral_orgel', '산호+황동 다락방 오르골 조합 미리보기');
  const mx = CAVE.mix(S, { kind: 'mat', id: 'coral' }, { kind: 'mat', id: 'brass' });
  ok(mx.ok && mx.outKind === 'curio' && (st.curios.coral_orgel | 0) === 1, '2칸 조합으로 다락방 장식품 제작');
  const cc = CAVE.craftCurio(S, 'star_lantern');
  ok(cc.ok && (st.curios.star_lantern | 0) === 1, 'craftCurio 직접 제작 성공');
  const empty = CAVE.craftCurio(S, 'star_lantern');
  ok(!empty.ok && empty.why === 'missing', '재료 소진 후 추가 제작 시 missing 반환');
}

/* 12. 동굴 광물 주민 선물 연계 (friendship.js) */
{
  const prevNpc = global.NPC;
  global.NPC = require('../js/npc.js');
  const FS = require('../js/friendship.js');
  const S = { octopus: { name: '보라' }, user: { shells: 5 } };
  const st = CAVE.state(S);
  st.mats.crystal = 3;
  const glist = FS.giftList(S, 'goods', { minerals: CAVE.giftables(S) });
  const mItem = glist.find(x => x.kind === 'mineral' && x.id === 'crystal');
  ok(!!mItem && mItem.p === 3, '잡화점 주민 선물 목록에 바다수정(+3 아끼는 선물) 노출');
  const gr = FS.gift(S, 'goods', 'mineral', mItem, '2026-12-17');
  ok(gr.ok && gr.like && gr.added === 3, '광물 선물 성공 및 호감도 +3 반영');
  const taken = CAVE.takeMat(S, 'crystal', 1);
  ok(taken.ok && CAVE.countMat(S, 'crystal') === 2, '선물 후 광물 재고 1개 차감');
  if (prevNpc === undefined) delete global.NPC; else global.NPC = prevNpc;
}

/* 13. 스토리 폴라로이드 자동 앨범(storySnaps) 생성 */
{
  const S = { octopus: { name: '보라' }, user: { shells: 5, days: ['2026-12-15'], story: { friends: { n: { goods: { p: 18, met: true } } } } } };
  const st = CAVE.state(S);
  st.mats.coral = 1; st.mats.brass = 1;
  CAVE.craftCurio(S, 'coral_orgel');
  const run = CAVE.startRun(S, 1);
  CAVE.actCompanion(S, run);
  const snaps = CAVE.storySnaps(S);
  ok(snaps.some(x => x.id === 'meet_oct') && snaps.some(x => /^cave_comp_/.test(x.id)) && snaps.some(x => x.id === 'curio_coral_orgel'), '이름·동료·다락방 장식품 추억 카드 자동 생성');
  ok(snaps.every(x => !!(x.title && x.sub && x.scene && Array.isArray(x.lines) && x.lines.length)), '모든 추억 카드 제목·부제·대사·장면키 구비');
  ok(!S.photos && !S.user.photos, 'storySnaps가 S.photos를 변경하지 않음');
}

console.log(`test-cave: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
