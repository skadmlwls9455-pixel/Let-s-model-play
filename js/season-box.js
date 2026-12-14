/* 계절 상자 v0 (12-11, docs/OWNER_DECISIONS.md 11-08 '계절 상자' · docs/SEASON_BOX.md) — 전역 SEASON_BOX, DOM 없음 (node 로 시험: tools/test-season-box.js).
   · 주인 결정: 가구 세트가 계절마다 들어오고 안 사라진다 · 하루 하나 공짜 · 타이머 · 중복 · 한정 없음. 진짜 가챠 (확률 · 한정) 는 안 한다.
   · 들어오는 때는 달력 (PLAYER_PROGRESSION §4 '계절 물건'): 그 철이 시작한 날부터 상자에 있고 철이 지나도 남는다. 그 철에 안 열었어도 다음에 열면 있다.
   · 꺼내는 차례는 정해져 있다 (난수 없음): 지금 철 세트 먼저 → 지난 철 세트 (가까운 철부터). 세트 안은 목록 차례. 이미 가진 것은 다시 안 나온다.
   · 하루 하나: 그날 (todayKey) 이미 꺼냈으면 내일. 놓친 날은 쌓이지 않는다 (밀린 몫 · 연속 · 남은 날 표시 없음).
   · 저장은 추가만: S.user.seasonBox = { got: [{ id, on }], day, out: { id: true } }
       got = 꺼낸 가구 (모르는 id 도 그대로 둔다 — 나중 빌드의 가구) · day = 마지막으로 꺼낸 날 · out = 다락에 둔 가구 (없으면 상자 안)
   · 가구 자리 (x, z, 돌림, 크기) 는 다른 가구와 같이 S.room.layout[id] — 장면이 처음 둘 빈 칸을 고른다 (js/scene3d.js seasonFurn). */
var SEASON_BOX = (function () {
  'use strict';

  var SEASON_KO = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
  /* 세트: from = 이 날부터 상자에 있다 (YYYY-MM-DD, 그 철 첫날). 출시 (12월) 에는 가을 · 겨울 두 세트가 이미 들어와 있다.
     다음 철 (봄 2027-03-01 · 여름 2027-06-01) 세트는 그 그림이 생기면 여기 한 줄씩 더한다 — 빈 세트를 미리 보여 주지 않는다 */
  var SETS = [
    { key: 'winter-2026', season: 'winter', from: '2026-12-01', items: [
      { id: 'sb_snowman', name: '눈사람 인형', w: 0.2, d: 0.2, h: 0.78 },
      { id: 'sb_logs', name: '장작 바구니', w: 0.28, d: 0.2, h: 0.46 },
      { id: 'sb_snowrug', name: '눈꽃 깔개', w: 0.5, d: 0.4, h: 0.05, flat: true }
    ] },
    { key: 'autumn-2026', season: 'autumn', from: '2026-09-01', items: [
      { id: 'sb_pumpkin', name: '호박 걸상', w: 0.24, d: 0.24, h: 0.44 },
      { id: 'sb_acorn', name: '도토리 쿠션', w: 0.2, d: 0.2, h: 0.32 },
      { id: 'sb_leafrug', name: '낙엽 깔개', w: 0.5, d: 0.4, h: 0.05, flat: true }
    ] }
  ];
  var BY_ID = {};
  SETS.forEach(function (s) { s.items.forEach(function (it) { it.set = s.key; it.season = s.season; BY_ID[it.id] = it; }); });

  var TEXT = {
    head: '계절 상자',
    intro: '철마다 새 가구가 들어와. 하루에 하나씩 꺼낼 수 있고, 꺼낸 건 계속 네 거야.',
    open: '상자 열기',
    ready: '오늘 하나 꺼낼 수 있어.',
    took: '오늘 몫은 꺼냈어. 다음 것은 내일 꺼낼 수 있어.',
    all: '들어온 가구는 다 꺼냈어. 새 철이 오면 새 가구가 들어와.',
    none: '아직 꺼낸 가구가 없어.',
    only3d: '다락에 두기는 3D 장면에서 돼.',
    noSpot: '다락에 빈자리가 없어서 상자에 그대로 뒀어. 가구를 옮기면 자리가 생겨.',
    how: '체크하면 다락에 놓여. 옮기기 · 돌리기는 가구 단추에서 해.'
  };

  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function validDay(d) { return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d); }

  /* 한국어 받침 조사 (앱의 josa 와 같은 규칙 — 앱에서 넘겨 주면 그걸 쓴다) */
  function josa(word, pair) {
    var w = String(word || ''), c = w.charCodeAt(w.length - 1), has = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 > 0 : false;
    var p = pair === '을' ? ['을', '를'] : pair === '이' ? ['이', '가'] : ['은', '는'];
    return w + (has ? p[0] : p[1]);
  }

  function normalize(S) {
    if (!S || typeof S !== 'object') return S;
    if (!isObj(S.user)) S.user = {};
    var b = S.user.seasonBox;
    if (!isObj(b)) b = S.user.seasonBox = { got: [], day: null, out: {} };
    var seen = {};
    b.got = (Array.isArray(b.got) ? b.got : []).filter(function (g) {   /* 깨진 줄 · 겹친 줄만 뺀다 (모르는 id 는 둔다) */
      if (!isObj(g) || typeof g.id !== 'string' || !g.id || seen[g.id]) return false;
      seen[g.id] = 1; if (!validDay(g.on)) g.on = null; return true;
    });
    if (!validDay(b.day)) b.day = null;
    var out = isObj(b.out) ? b.out : {}, clean = {};
    Object.keys(out).forEach(function (id) { if (out[id] === true && seen[id]) clean[id] = true; });   /* 안 가진 가구는 다락에 둘 수 없다 */
    b.out = clean;
    return S;
  }
  function box(S) { normalize(S); return S.user.seasonBox; }
  function has(S, id) { return box(S).got.some(function (g) { return g.id === id; }); }

  function seasonOf(dk) {   /* 장면과 같은 규칙 (DESIGN §15.3): 3~5 봄 · 6~8 여름 · 9~11 가을 · 12~2 겨울 */
    var m = validDay(dk) ? +dk.slice(5, 7) : 1;
    return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
  }
  function arrived(dk) {   /* 들어온 세트, 새 것부터 */
    if (!validDay(dk)) return [];
    return SETS.filter(function (s) { return s.from <= dk; }).sort(function (a, b) { return a.from < b.from ? 1 : a.from > b.from ? -1 : 0; });
  }
  function order(dk) {   /* 꺼내는 차례: 지금 철 세트 먼저 (같은 철 가운데 새 것) → 나머지는 새 것부터 */
    var list = arrived(dk), cur = seasonOf(dk);
    var now = list.filter(function (s) { return s.season === cur; }), rest = list.filter(function (s) { return s.season !== cur; });
    var out = []; now.concat(rest).forEach(function (s) { s.items.forEach(function (it) { out.push(it); }); });
    return out;
  }
  function next(S, dk) { var o = order(dk); for (var i = 0; i < o.length; i++) if (!has(S, o[i].id)) return o[i]; return null; }
  function tookToday(S, dk) { return box(S).day === dk; }
  /* 'ready' = 오늘 하나 꺼낼 수 있다 · 'took' = 오늘 몫은 꺼냈다 (아직 남은 게 있다) · 'all' = 들어온 건 다 가졌다 */
  function status(S, dk) { if (!next(S, dk)) return 'all'; return tookToday(S, dk) ? 'took' : 'ready'; }
  function open(S, dk) {   /* → 꺼낸 가구 (사본) | null. 하루 하나 · 차례대로 · 중복 없음 */
    if (!validDay(dk) || status(S, dk) !== 'ready') return null;
    var it = next(S, dk), b = box(S);
    b.got.push({ id: it.id, on: dk }); b.day = dk;
    return item(it.id);
  }
  function item(id) { var it = BY_ID[id]; return it ? { id: it.id, name: it.name, w: it.w, d: it.d, h: it.h, flat: !!it.flat, set: it.set, season: it.season, seasonName: SEASON_KO[it.season] } : null; }
  function setOut(S, id, on) { var b = box(S); if (!has(S, id) || !BY_ID[id]) return false; if (on) b.out[id] = true; else delete b.out[id]; return true; }
  function isOut(S, id) { return box(S).out[id] === true; }
  function view(S) {   /* 살림 칸에 보일 것: 아는 가구만, 꺼낸 차례대로 */
    return box(S).got.filter(function (g) { return BY_ID[g.id]; }).map(function (g) { var x = item(g.id); x.on = g.on; x.out = isOut(S, g.id); return x; });
  }
  function sceneList(S) { return view(S).map(function (x) { return { id: x.id, out: x.out }; }); }   /* 장면에 넘길 것 (js/scene3d.js seasonFurn) */
  function tookLine(name, placed, jf) {
    var j = typeof jf === 'function' ? String(name || '') + jf(name, '을') : josa(name, '을');   /* 앱의 giftJosa 는 조사만 돌려준다 (이름은 여기서 붙인다 — 12-11 스모크 SB: '을 꺼내서…' 로 이름이 빠졌다) */
    return placed === 'out' ? j + ' 꺼내서 다락에 뒀어.' : placed === 'full' ? j + ' 꺼냈어. ' + TEXT.noSpot : j + ' 꺼냈어.';
  }

  var api = {
    SETS: SETS, TEXT: TEXT, SEASON_KO: SEASON_KO,
    normalize: normalize, has: has, seasonOf: seasonOf, arrived: arrived, order: order, next: next, status: status, open: open,
    item: item, setOut: setOut, isOut: isOut, view: view, sceneList: sceneList, tookLine: tookLine, josa: josa,
    ids: function () { return Object.keys(BY_ID); }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  return api;
})();
