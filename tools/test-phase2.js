/* tools/test-phase2.js — Phase 2 (3D 초상 · 생활 대사 · 호감도 이벤트 · 비포식 선물 · 취향 수첩) 정직 검사.
 * node tools/test-phase2.js */
'use strict';
var fs = require('fs'), path = require('path');
global.NPC = require('../js/npc.js');
var F = require('../js/friendship.js');
var GATH = require('../js/gathering.js');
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
  '-지. (뱃고동)': ['sleep-4', function (s) { return sentences(s).some(function (q) { return /지\.$/.test(q) && !/(편지|소식지|쪽지|가지|먼지|까지)\.$/.test(q); }) || (/지,/.test(s) && /묶었지/.test(s)); }],
  '크기 견줌 (뱃고동)': ['sleep-4', function (s) { return /[가-힣]만 (한|하지|해서|하게)(?![가-힣])|만큼/.test(s); }],
  '끝. (소라)': ['stylist', function (s) { return sentences(s).some(function (q) { return /(^|, )끝\.$/.test(q); }); }],
  '시킴말 (소라)': ['stylist', function (s) { return sentences(s).some(function (q) { return /(^|\s)(앉아|가만|봐|들어)\.$/.test(q); }); }],
  '-ㄹ게 (소라)': ['stylist', function (s) { var m = s.match(/([가-힣])게\./g) || []; return m.some(function (z) { return lastJong(z[0]) === 8; }); }]
};

/* ── 1. 32종 3D 초상 PNG + UI3D 정적 등록 ── */
var EXPRS = ['base', 'happy', 'shy', 'wow'];
var portDir = path.join(__dirname, '..', 'assets', 'ui', 'cozy');
var ui3dSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui3d.js'), 'utf8');
F.IDS.forEach(function (id) {
  EXPRS.forEach(function (ex) {
    var rel = 'assets/ui/cozy/port_' + id + '_' + ex + '.png';
    var full = path.join(__dirname, '..', rel);
    ok(fs.existsSync(full) && fs.statSync(full).size > 2000, '3D 초상 파일 존재: ' + rel);
    ok(ui3dSrc.indexOf(rel) >= 0, 'ui3d.js 정적 등록: ' + rel);
  });
});

/* ── 2. 물고기 동족상잔 금지 · 비포식 취향 ── */
var fishIds = Object.keys(GATH.KIND_BY).filter(function (k) { return GATH.KIND_BY[k].act === 'fish'; });
ok(fishIds.length === 6, '채집 물고기 6종 확인 (' + fishIds.join() + ')');
F.IDS.forEach(function (id) {
  var favs = F.FAV_CATCH[id] || [];
  ok(favs.length >= 2, id + ' 아끼는 채집물 2종 이상');
  favs.forEach(function (cid) {
    var it = GATH.KIND_BY[cid];
    ok(!!it && it.act !== 'fish', id + ' 아끼는 채집물에 물고기 없음 (' + cid + ')');
  });
  fishIds.forEach(function (fid) {
    ok(F.isFavGift(id, 'catch', { id: fid, act: 'fish' }) === false, id + ' 물고기 ' + fid + ' 은 좋아하는 선물 아님');
    ok(F.isFishGift('catch', { id: fid, act: 'fish' }) === true, 'isFishGift 감지: ' + fid);
    ok(F.isFishGift('catch', { id: fid }) === true, 'act 없이도 FISH_IDS로 물고기 감지: ' + fid);
  });
  var S0 = { user: {} };
  var gFish = F.gift(S0, id, 'catch', { id: 'jeongeo', act: 'fish', name: '정어리' }, '2026-12-15');
  ok(gFish.ok && gFish.fish === true && gFish.like === false && gFish.expr === 'wow', id + ' 물고기 선물 → 관찰·놓아주기 (wow)');
  ok(gFish.giftLine.join(' / ') === F.FISH_RELEASE[id].join(' / '), id + ' 물고기 선물 대사 = FISH_RELEASE');
  var favCid = favs[0], favItem = GATH.KIND_BY[favCid];
  var gFav = F.gift(S0, id, 'catch', { id: favCid, act: favItem.act, name: favItem.name }, '2026-12-16');
  ok(gFav.ok && gFav.like === true && gFav.fish === false && gFav.expr === 'happy' && gFav.added === 3, id + ' 아끼는 열매/곤충(' + favCid + ') → +3 & happy');
  var known = F.knownOf(S0, id);
  ok(known.length === 2 && known[0].fish === true && known[1].like === true, id + ' 알아낸 것 기록 2건');
});

/* ── 3. 신규 대사 전수 검사 (FISH_RELEASE · WORLD_LINES · EVENTS) ── */
var WORLD_KEYS = ['spring', 'summer', 'autumn', 'winter', 'rain', 'snow', 'morning', 'evening'];
function newLinesOf(id) {
  var out = [];
  (F.FISH_RELEASE[id] || []).forEach(function (s) { out.push({ where: id + ' fishRelease', s: s }); });
  WORLD_KEYS.forEach(function (wk) {
    var arr = (F.WORLD_LINES[id] || {})[wk];
    ok(Array.isArray(arr) && arr.length >= 1 && arr.length <= 2, id + ' WORLD_LINES.' + wk + ' 풍선 1~2개');
    (arr || []).forEach(function (s) { out.push({ where: id + ' world.' + wk, s: s }); });
  });
  [2, 3, 4].forEach(function (st) {
    var ev = (F.EVENTS[id] || {})[st];
    ok(!!ev && typeof ev.title === 'string' && ev.title.length >= 2, id + ' EVENTS[' + st + '] 제목 존재');
    ok(ev && Array.isArray(ev.bubbles) && ev.bubbles.length === 3 && Array.isArray(ev.exprs) && ev.exprs.length === 3, id + ' EVENTS[' + st + '] 3컷 대사+표정');
    if (ev) {
      ev.exprs.forEach(function (ex) { ok(EXPRS.indexOf(ex) >= 0, id + ' EVENTS[' + st + '] 표정 유효: ' + ex); });
      ev.bubbles.forEach(function (s) { out.push({ where: id + ' event.' + st, s: s }); });
    }
  });
  return out;
}

var totalNew = 0;
F.IDS.forEach(function (id) {
  var rows = newLinesOf(id);
  var body = NPC.roster[id].body;
  rows.forEach(function (t) {
    var s = t.s, w = t.where; totalNew++;
    ok(PLAIN_RX.test(s), w + ' 이모지·기호 없음: ' + s);
    ok(!PRESS_RX.test(s), w + ' 재촉 없음: ' + s);
    ok(!MODEL_RX.test(s), w + ' 모델인 척 없음: ' + s);
    ok(!CLAIM_RX.test(s), w + ' 마음 낱말 없음 (CLAIM_RX): ' + s);
    ok(!TAP_BAN.test(s), w + ' 금지 낱말 없음 (TAP_BAN): ' + s);
    ok(!/다락/.test(s), w + ' 다락 문어 없음: ' + s);
    ok(!/(요|니다)[.!?…]*$/.test(s), w + ' 반말: ' + s);
    ok(Array.from(s).length <= 28, w + ' 28자 이내 (' + Array.from(s).length + '자): ' + s);
    if (/먹물|빨판/.test(s)) ok(/octopus|squid|cuttle|dumbo/.test(body), w + ' 먹물·빨판은 두족류만: ' + s);
    if (/집게/.test(s)) ok(/lobster|crab|hermit/.test(body), w + ' 집게는 집게 있는 종만: ' + s);
  });
});
ok(totalNew >= 210, '신규 Phase 2 대사 ' + totalNew + '줄 검사');

/* 말투 표지 누출 0건 검사 */
Object.keys(MARK).forEach(function (nm) {
  var own = MARK[nm][0], t = MARK[nm][1];
  F.IDS.forEach(function (id) {
    if (id === own) return;
    var leaks = newLinesOf(id).filter(function (x) { return t(x.s); });
    ok(leaks.length === 0, nm + ' 가 ' + F.nameOf(id) + ' 신규 줄에 샜다: ' + leaks.map(function (x) { return x.where + ':' + x.s; }).join(' | '));
  });
});

/* ── 4. 생활 대사 풀 · 호감도 이벤트 해금 · 표정 결정기 ── */
var wt = F.worldTalk('cafe', { season: 'spring', weather: 'rain', hour: 9 });
ok(wt.length === 3, '봄·비·아침 생활 대사 3묶음');
var wt2 = F.worldTalk('cafe', { season: 'winter', weather: 'clear', hour: 14 });
ok(wt2.length === 1, '겨울·맑음·낮 생활 대사 1묶음');

var SE = { user: {} };
var up2 = F.add(SE, 'clothes', 9, '2026-12-15');
ok(up2.event && up2.event.stage === 2 && up2.event.bubbles.length === 3, '2단계(아는 사이) 첫 도달 시 미니 이벤트 반환');
ok(F.eventsUnlocked(SE, 'clothes').length === 1 && F.eventsUnlocked(SE, 'clothes')[0].seen === true, '해금 이벤트 수첩 조회');
var up2b = F.add(SE, 'clothes', 1, '2026-12-16');
ok(up2b.event === null, '같은 단계 유지 시 이벤트 중복 없음');
var up4 = F.add(SE, 'clothes', 25, '2026-12-17');
ok(up4.event && up4.event.stage === 4, '4단계 도달 시 최상위 이벤트 반환');
ok(F.eventsUnlocked(SE, 'clothes').length === 3, '4단계에서는 2·3·4단계 추억 장면 모두 다시 보기 가능');

var vw = F.view(SE, '2026-12-17');
ok(vw[0].tasteHint === F.TASTE_HINT.clothes && vw[0].events.length === 3 && Array.isArray(vw[0].known), 'view()에 tasteHint · events · known 포함');
ok(vw[1].tasteHint === '', '낯섦(0단계) 이웃은 tasteHint 미공개');

ok(F.exprFor('clothes', 'friend.gift', { like: true }) === 'happy', 'exprFor 좋아하는 선물 = happy');
ok(F.exprFor('clothes', 'friend.gift', { fish: true }) === 'wow', 'exprFor 물고기 관찰 = wow');
ok(F.exprFor('clothes', 'friend.up', {}) === 'shy', 'exprFor 단계 상승 = shy');
ok(F.exprFor('clothes', 'talk', { stage: 0, seed: 1 }) === 'base', 'exprFor 낯섦 대화 = base');

console.log('test-phase2: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
