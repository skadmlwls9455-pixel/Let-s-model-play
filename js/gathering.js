/* js/gathering.js — 마을·바깥에서 하는 채집 (12-14 동숲식 2단계 v1). 전역 GATHERING, DOM 없음 · 시계 없음 · 난수 없음 (node 로 돈다 — tools/test-gathering.js).
 *
 * 세 가지 놀이: 부두에서 낚시 · 숲길에서 곤충 채집 · 광장 나무에서 열매 따기.
 *   - 하루에 할 수 있는 횟수가 정해져 있다 (낚시 3 · 곤충 3 · 열매 2). 날이 바뀌면 다시 찬다.
 *   - 무엇이 걸릴지는 날짜 · 놀이 · 몇 번째인지로 정해진다 (hash — 같은 날 같은 차례면 늘 같은 것). 철과 때 (낮 · 밤) 에 따라 나오는 것이 다르다.
 *   - 처음 잡은 것은 도감에 적고 조개 2 를 준다 (한 번만). 그 뒤에 잡은 것은 이웃에게 선물할 수 있다 (js/friendship.js 의 'catch').
 *   - 손맛은 입질 때 누르는 것이다 (화면 몫 — 이 파일은 잡았나 · 놓쳤나만 받는다: o.got).
 *
 * 지키는 것: 시계 · 난수 · DOM 을 부르지 않는다. 조개는 처음 잡은 것에만 (같은 것을 더 잡아도 조개는 안 는다 — 두 탭 · 두 번 세기 없음).
 * 저장: S.user.gather = { v, day, try: { 낚시: 수 … }, got: { id: 수 }, seen: { id: 날 } } (모르는 칸은 그대로 둔다).
 */
var GATHERING = (function () {
  'use strict';

  /* 놀이 셋 — try = 하루에 할 수 있는 횟수 · at = 하는 자리 (화면에 쓰는 이름) */
  var ACT = {
    fish: { name: '낚시', verb: '던지기', at: '부두', try: 3, wait: '물결을 본다.', unit: '마리' },
    bug: { name: '곤충 채집', verb: '살피기', at: '숲길', try: 3, wait: '풀숲을 본다.', unit: '마리' },
    fruit: { name: '열매 따기', verb: '따기', at: '광장 나무', try: 2, wait: '가지를 본다.', unit: '알' }
  };
  var IDS = ['fish', 'bug', 'fruit'];
  var SEASONS = ['spring', 'summer', 'autumn', 'winter'];
  var SEASON_NAME = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };

  /* 무엇이 나오나 — season = 나오는 철 (없으면 사철) · when = 'day' | 'night' | 'any' · say = 도감 한 줄 (사실만) */
  var KIND = [
    { id: 'jeongeo', act: 'fish', name: '정어리', season: null, when: 'any', say: '떼로 다녀. 물이 반짝이면 그 밑이야.' },
    { id: 'godeungeo', act: 'fish', name: '고등어', season: ['summer', 'autumn'], when: 'any', say: '등에 줄무늬가 있어. 손이 미끄러워.' },
    { id: 'nongeo', act: 'fish', name: '농어', season: ['spring', 'autumn'], when: 'night', say: '밤에 부두 밑을 지나. 소리가 크다.' },
    { id: 'bogeo', act: 'fish', name: '복어', season: ['winter', 'spring'], when: 'any', say: '건드리면 부풀어. 놓아주는 게 나아.' },
    { id: 'gwangae', act: 'fish', name: '광어', season: ['autumn', 'winter'], when: 'any', say: '모래에 붙어 있어. 눈이 한쪽에 모여.' },
    { id: 'dodari', act: 'fish', name: '도다리', season: ['winter'], when: 'any', say: '얼룩이 모래와 같아. 잘 안 보여.' },
    { id: 'gaemi', act: 'bug', name: '개미', season: null, when: 'any', say: '줄을 서서 다녀. 앞의 것을 따라가.' },
    { id: 'nabi', act: 'bug', name: '나비', season: ['spring', 'summer'], when: 'day', say: '꽃 사이를 옮겨 다녀. 앉으면 잠깐이야.' },
    { id: 'jamjari', act: 'bug', name: '잠자리', season: ['summer'], when: 'day', say: '물가를 오가. 날개가 투명해.' },
    { id: 'maemi', act: 'bug', name: '매미', season: ['summer'], when: 'day', say: '나무에 붙어 울어. 소리가 길어.' },
    { id: 'mudang', act: 'bug', name: '무당벌레', season: ['spring', 'summer'], when: 'any', say: '빨간 등에 점이 있어. 손에 놓으면 날아.' },
    { id: 'gwi', act: 'bug', name: '귀뚜라미', season: ['autumn'], when: 'night', say: '풀 아래에서 울어. 밤이 길어지면 더.' },
    { id: 'bandi', act: 'bug', name: '반딧불이', season: ['summer'], when: 'night', say: '풀숲에서 한 점씩 켜. 켜고 또 켜.' },
    { id: 'salgu', act: 'fruit', name: '살구', season: ['spring'], when: 'any', say: '노란 살이 부드러워. 씨가 크다.' },
    { id: 'aengdu', act: 'fruit', name: '앵두', season: ['spring', 'summer'], when: 'any', say: '작고 빨개. 한 번에 둘씩 따.' },
    { id: 'jadu', act: 'fruit', name: '자두', season: ['summer'], when: 'any', say: '보랏빛이 돌면 익은 거야. 신맛이 있어.' },
    { id: 'bam', act: 'fruit', name: '밤', season: ['autumn'], when: 'any', say: '가시가 있어. 발로 굴려서 벗겨.' },
    { id: 'gam', act: 'fruit', name: '감', season: ['autumn'], when: 'any', say: '단단할 때 따. 무르면 떨어져.' },
    { id: 'gyul', act: 'fruit', name: '감귤', season: ['winter'], when: 'any', say: '겨울 나무에 남아. 껍질이 두꺼워.' },
    { id: 'yuja', act: 'fruit', name: '유자', season: ['winter'], when: 'any', say: '향이 멀리 가. 껍질을 벗기면 손이 노래.' }
  ];
  var KIND_BY = {};
  KIND.forEach(function (k) { KIND_BY[k.id] = k; });
  var FIRST_SHELLS = 2;   /* 처음 잡은 것 하나에 조개 2 (한 번만) */

  var TEXT = {
    head: '채집',
    open: '채집',
    note: '부두에서 낚시, 숲길에서 곤충, 광장 나무에서 열매. 하루에 몇 번씩.',
    left: function (n) { return n > 0 ? '오늘 ' + n + '번 남았어' : '오늘은 그만. 내일 다시.'; },
    cast: '던지기', tap: '잡기', again: '한 번 더', stop: '그만',
    nothing: '아무것도 안 걸렸어.', missed: '놓쳤어. 다시 해 볼까.',
    first: function (shells) { return '도감에 적었어 · 조개 ' + shells; },
    codex: '도감', codexOpen: '도감 보기', codexClose: '채집으로',
    codexQuiet: '아직 처음 본 것이 없어. 한 번 잡으면 도감에 적혀.',
    caught: function (n, unit) { return n + (unit || '마리'); },
    unseen: '아직 못 봤어',
    gift: '이웃에게 선물할 수 있어'
  };

  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function clamp(n, a, b) { return n < a ? a : n > b ? b : n; }

  /* 철 (1~12 월 → spring …) · 때 (시 → day · night). scene3d 의 것과 같은 값 (SEASON.cur · 시각) */
  function seasonOfMonth(m) { m = ((m | 0) - 1) % 12; if (m < 0) m += 12; return m < 2 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : m < 11 ? 'autumn' : 'winter'; }
  function bandOfHour(h) { h = ((+h % 24) + 24) % 24; return h >= 6 && h < 18 ? 'day' : 'night'; }

  var WOOD = { name: '나무 베기', verb: '베기', at: '숲길 나무', try: 3, unit: '개', wait: '나이테에 맞춰 누른다.' };
  var WOOD_LOGS = [
    { id: 'log_pine', name: '소나무 장작', say: '송진 향이 은은하게 배어 있어.' },
    { id: 'log_oak', name: '참나무 장작', say: '결이 촘촘해서 단단해.' },
    { id: 'log_drift', name: '바다 유목', say: '파도에 깎여서 모서리가 둥글어.' }
  ];

  /* ── 저장 ── */
  function normalize(S) {
    if (!S) return null;
    if (!isObj(S.user)) S.user = {};
    var g = isObj(S.user.gather) ? S.user.gather : (S.user.gather = {});
    if (typeof g.v !== 'number') g.v = 1;
    if (typeof g.day !== 'string') g.day = '';
    if (!isObj(g.try)) g.try = {};
    IDS.forEach(function (a) { var n = g.try[a]; g.try[a] = typeof n === 'number' && isFinite(n) ? clamp(Math.floor(n), 0, ACT[a].try) : 0; });
    Object.keys(g.try).forEach(function (a) { if (IDS.indexOf(a) < 0) delete g.try[a]; });   /* 모르는 놀이 칸은 지운다 (이 표가 정한다) */
    if (!isObj(g.got)) g.got = {};
    Object.keys(g.got).forEach(function (id) { var n = g.got[id]; if (KIND_BY[id] && typeof n === 'number' && isFinite(n) && n > 0) g.got[id] = Math.floor(n); else delete g.got[id]; });
    if (!isObj(g.seen)) g.seen = {};
    Object.keys(g.seen).forEach(function (id) { if (!KIND_BY[id] || typeof g.seen[id] !== 'string' || !g.seen[id]) delete g.seen[id]; });
    Object.keys(g.got).forEach(function (id) { if (!g.seen[id]) g.seen[id] = ''; });   /* 잡았는데 날이 없으면 빈 날로 (도감에는 있다) */
    g.wood = typeof g.wood === 'number' && isFinite(g.wood) && g.wood > 0 ? Math.floor(g.wood) : 0;
    if (typeof g.woodDay !== 'string') g.woodDay = '';
    g.woodTry = typeof g.woodTry === 'number' && isFinite(g.woodTry) ? clamp(Math.floor(g.woodTry), 0, WOOD.try) : 0;
    return g;
  }
  function book(S) { return normalize(S); }
  /* 날이 바뀌면 그날 횟수를 0 으로 — 잡은 것 · 본 것은 그대로 */
  function turn(S, day) {
    var g = book(S);
    if (g.day !== day) { g.day = day; IDS.forEach(function (a) { g.try[a] = 0; }); }
    return g;
  }

  function left(S, act, day) {
    if (!ACT[act]) return 0;
    var g = book(S); if (g.day !== day) return ACT[act].try;   /* 아직 오늘 것을 안 썼다 */
    return Math.max(0, ACT[act].try - ((g.try[act] | 0)));
  }

  /* 숲길 나무 베기 — 장작을 모아 마당 밭을 넓히거나 씨앗·조개로 바꿀 수 있다 */
  function woodLeft(S, day) {
    var g = book(S);
    if (g.woodDay !== day) return WOOD.try;
    return Math.max(0, WOOD.try - (g.woodTry | 0));
  }
  function woodCount(S) { return book(S).wood | 0; }
  function woodUse(S, n) {
    var g = book(S), k = Math.max(0, n | 0);
    if (k <= 0 || g.wood < k) return -1;
    g.wood -= k;
    return g.wood;
  }
  function chop(S, o) {
    o = isObj(o) ? o : {};
    var day = typeof o.day === 'string' ? o.day : '', g = book(S);
    if (g.woodDay !== day) { g.woodDay = day; g.woodTry = 0; }
    if (g.woodTry >= WOOD.try) return { ok: false, why: 'day', left: 0, wood: g.wood };
    var idx = g.woodTry;
    g.woodTry += 1;
    if (o.got === false) return { ok: false, miss: true, left: woodLeft(S, day), wood: g.wood };
    var perfect = !!o.perfect;
    var gain = perfect ? 2 : 1;
    g.wood += gain;
    var log = WOOD_LOGS[hash('wood|' + day + '|' + idx) % WOOD_LOGS.length];
    var bonusSeed = (perfect && idx === 0) ? 1 : 0;
    var bonusShells = (perfect && !bonusSeed) ? 1 : 0;
    return {
      ok: true, perfect: perfect, gain: gain, wood: g.wood, left: woodLeft(S, day),
      name: log.name, say: log.say, bonusSeed: bonusSeed, bonusShells: bonusShells
    };
  }

  /* 오늘 그 자리에서 나올 수 있는 것 (철 · 때로 거른다). 철에 맞는 것이 없으면 사철 것만 */
  function pool(act, season, hour) {
    var band = bandOfHour(hour);
    var all = KIND.filter(function (k) { return k.act === act; });
    var hit = all.filter(function (k) { return (!k.season || k.season.indexOf(season) >= 0) && (k.when === 'any' || k.when === band); });
    return (hit.length ? hit : all.filter(function (k) { return !k.season; })).map(function (k) { return k.id; });
  }
  /* 몇 번째 차례에 무엇이 걸리나 — 날짜 · 놀이 · 차례로 정해진다 (난수 없음) */
  function roll(day, act, n, season, hour) {
    var p = pool(act, season, hour);
    if (!p.length) return null;
    return p[hash('gather|' + day + '|' + act + '|' + (n | 0)) % p.length];
  }

  /* 한 번 해 본다. o = { day, season, hour, got, perfect } (got = 입질 때 눌렀나, perfect = 중심 타이밍) → { ok, miss, id, name, say, first, shells, bonusShells, perfect, released, left } */
  function took(S, act, o) {
    o = isObj(o) ? o : {};
    if (!ACT[act]) return { ok: false, why: 'act' };
    var day = typeof o.day === 'string' ? o.day : '', g = turn(S, day), had = g.try[act] | 0;
    if (had >= ACT[act].try) return { ok: false, why: 'day', miss: false, left: 0 };   /* 오늘 것은 다 썼다 */
    var id = roll(day, act, had + 1, o.season, o.hour);
    g.try[act] = had + 1;
    if (!o.got || !id) return { ok: false, miss: true, id: null, name: '', left: left(S, act, day) };   /* 놓쳤어도 한 번은 쓴 것 */
    var first = !g.seen[id] && !(g.got[id] | 0);
    g.got[id] = (g.got[id] | 0) + 1;
    if (first) g.seen[id] = day;
    var k = KIND_BY[id];
    var perfect = !!o.perfect;
    var bonusShells = perfect ? 1 : 0;
    return {
      ok: true, miss: false, id: id, act: act, name: k.name, say: k.say,
      first: first, shells: first ? FIRST_SHELLS : 0, bonusShells: bonusShells,
      perfect: perfect, released: act === 'fish', n: g.got[id], left: left(S, act, day)
    };
  }

  /* 선물: 가진 것 (한 번이라도 잡은 것) 가운데 아직 남은 것 */
  function giftables(S, act) {
    var g = book(S), out = [];
    KIND.forEach(function (k) {
      if (act && k.act !== act) return;
      var n = g.got[k.id] | 0; if (n > 0) out.push({ id: k.id, act: k.act, name: k.name, n: n });
    });
    return out;
  }
  function count(S, id) { var g = book(S); return KIND_BY[id] ? (g.got[id] | 0) : 0; }
  /* 선물로 하나 준다 → 남은 수 (없으면 -1: 부르는 쪽이 주지 않는다) */
  function give(S, id) {
    var g = book(S); if (!KIND_BY[id] || (g.got[id] | 0) < 1) return -1;
    g.got[id] = (g.got[id] | 0) - 1; return g.got[id];
  }

  /* 도감 — 처음 본 날 · 잡은 수. seen 이 '' 면 잡았지만 날을 모른다 (옛 저장) */
  function codex(S) {
    var g = book(S);
    return KIND.map(function (k) { return { id: k.id, act: k.act, actName: ACT[k.act].name, name: k.name, say: k.say, first: g.seen[k.id] || '', n: g.got[k.id] | 0, seen: !!g.seen[k.id] || (g.got[k.id] | 0) > 0 }; });
  }
  function summary(S) {
    var g = book(S), n = 0, all = 0;
    KIND.forEach(function (k) { var c = g.got[k.id] | 0; all += c; if (g.seen[k.id] || c) n++; });
    return { seen: n, total: KIND.length, all: all, wood: g.wood | 0 };
  }
  /* 화면용: 놀이마다 남은 횟수 · 오늘 잡은 것 */
  function view(S, day) {
    var g = book(S), out = {};
    IDS.forEach(function (a) { out[a] = { act: a, name: ACT[a].name, at: ACT[a].at, left: left(S, a, day), try: ACT[a].try }; });
    out.wood = { act: 'wood', name: WOOD.name, at: WOOD.at, left: woodLeft(S, day), try: WOOD.try, have: g.wood | 0 };
    return out;
  }

  return {
    ACT: ACT, WOOD: WOOD, WOOD_LOGS: WOOD_LOGS, IDS: IDS, KIND: KIND, KIND_BY: KIND_BY, SEASONS: SEASONS, SEASON_NAME: SEASON_NAME, TEXT: TEXT, FIRST_SHELLS: FIRST_SHELLS,
    normalize: normalize, book: book, turn: turn, left: left, pool: pool, roll: roll, took: took,
    woodLeft: woodLeft, woodCount: woodCount, woodUse: woodUse, chop: chop,
    giftables: giftables, count: count, give: give, codex: codex, summary: summary, view: view,
    seasonOfMonth: seasonOfMonth, bandOfHour: bandOfHour, hash: hash
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = GATHERING;
