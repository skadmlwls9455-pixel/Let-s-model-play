/* 배지 v0 (12-11, docs/ACHIEVEMENTS.md §9.1 · 점검 J8 '사실만 세는 장부 + 살림 시트 아래 배지 칸') — 전역 BADGES, DOM 없음 (node 로 시험: tools/test-badges.js).
   · 배지 12개 가운데 11개가 지금 켜진다. '내 손으로'(place_10, 내가 자리 잡아 준 물건 10개)는 지금 옮길 수 있는 가구가 셋뿐이라 꺼 둔다 (later — 가구가 늘면 켠다).
   · 진행도는 저장하지 않는다. 이미 있는 사실 (S.octopus · S.trips · S.room.layout · 달리기 판 수 · 내 모습) 에서 매번 센다.
   · 저장은 추가만: S.user.badges = { got: [{ id, on, at, retro, chosenBy? }], seen: [{ id, on, by, glyph }], claimed: [{ id, on }], at }
       got = 모은 배지 · seen = 알아본 기록 (got 에 있고 seen 에 없으면 = 알림 대기) · claimed = 조개 받음 · at = 처음 센 때 (0 이면 아직 — 그때 찾은 건 retro).
   · 지킬 선 (§2): 조건은 사람이 한 일 · 이미 있는 사실만. 조개는 놀이 배지 셋 (23 · 24 · 26) 만, 합 25. 문어 기록(octo)은 숨김 · 조개 없음 · 누가 골랐는지 (chosenBy) 를 붙인다.
     연속 · 기한 · 남은 날 · 전체 개수 · 완성률 칸이 없다. 이름 · 설명에 감정 말 없음 (시험).
   · 문어 선택 쪽 (BRAIN 요청) 에는 아무것도 넘기지 않는다 — 이 파일은 S 를 읽고 S.user.badges 만 쓴다. */
var BADGES = (function () {
  'use strict';

  var TIERS = { bronze: '동', silver: '은', gold: '금', hidden: '숨김' };
  var FAMILY = { us: '우리 둘', play: '내 놀이', octo: '문어 기록' };
  var BY_NAME = { 'demo-rules': '데모 규칙', model: '모델', user: '사람이 조작', mixed: '데모 규칙 + 모델' };
  var EIGHT = ['hands', 'sea', 'sky', 'signs', 'numbers', 'sounds', 'home', 'mind'];   /* 여덟 코너 (서가 'wild' 는 빼고 — §3.8 의 '들판') */

  /* 차례 (trip) 를 누가 골랐나 → 다섯 이름 중 셋으로. mcp · model = 모델, human = 사람이 조작, 그 밖 = 데모 규칙 */
  function byOf(t) { var b = t && t.by; return b === 'mcp' || b === 'model' ? 'model' : b === 'human' ? 'user' : 'demo-rules'; }
  function mix(list) { var u = []; list.forEach(function (b) { if (u.indexOf(b) < 0) u.push(b); }); return !u.length ? null : u.length === 1 ? u[0] : 'mixed'; }
  function done(S) { return (S && Array.isArray(S.trips) ? S.trips : []).filter(function (t) { return t && t.status === 'done' && t.by !== 'legacy'; }); }
  function firstDate(list) { var d = null; list.forEach(function (t) { if (typeof t.date === 'string' && (!d || t.date < d)) d = t.date; }); return d; }
  function visited(S, ext) {   /* 문어가 가 본 방 (door_out · 모르는 방 빼고) */
    var v = S && S.octopus && S.octopus.visits && typeof S.octopus.visits === 'object' ? S.octopus.visits : {}, nodes = (ext && ext.nodes) || {};
    return Object.keys(v).filter(function (k) { return k !== 'door_out' && v[k] > 0 && nodes[k]; });
  }

  /* 카탈로그 — 그림은 assets/badges/<id>.png (docs/BADGE_ART.md, id 가 같다). fact(S, ext) → { ok, on?, by? } */
  var LIST = [
    { id: 'hello', no: 1, name: function (nm) { return '안녕, ' + (nm || '문어'); }, short: '안녕', how: '문어 이름 짓기', family: 'us', tier: 'bronze', reward: null,
      fact: function (S) { return { ok: !!(S.octopus && S.octopus.name) }; } },
    { id: 'send_off', no: 2, name: '잘 다녀와', short: '다녀와', how: '처음으로 산책 물어보기', family: 'us', tier: 'bronze', reward: null,
      fact: function (S) { var d = done(S); return { ok: d.length > 0, on: firstDate(d) }; } },   /* 나가든 집에 있든 빈 차례든 같다 (사람이 물은 것만 센다) */
    { id: 'days_7', no: 5, name: '일곱 날 친구', short: '일곱 날', how: '함께한 날 7일', family: 'us', tier: 'silver', reward: null,
      fact: function (S) { var d = (S.octopus && Array.isArray(S.octopus.days) ? S.octopus.days : []).filter(function (x) { return typeof x === 'string'; }).slice().sort(); return { ok: d.length >= 7, on: d[6] || null }; } },   /* 함께한 날 = 텃밭 칸과 같은 S.octopus.days (연달아 올 필요 없음 · 막대 없이 그날 조용히 — 결정 11-07) */
    { id: 'runner_first', no: 23, name: '상자에 콩!', short: '콩!', how: '다락방 달리기 첫 판', family: 'play', tier: 'bronze', reward: { shells: 5 },
      fact: function (S, ext) { return { ok: (ext.runs | 0) >= 1 }; } },
    { id: 'runner_30', no: 24, name: '다락 단골', short: '단골', how: '다락방 달리기 30판', family: 'play', tier: 'silver', reward: { shells: 15 },
      fact: function (S, ext) { return { ok: (ext.runs | 0) >= 30 }; } },
    { id: 'my_look', no: 26, name: '내 모습', short: '내 모습', how: '처음 내 모습 바꾸기', family: 'play', tier: 'bronze', reward: { shells: 5 },
      fact: function (S, ext) { return { ok: !!ext.lookChanged }; } },
    { id: 'place_first', no: 27, name: '여기 어때?', short: '여기', how: '가구를 처음 옮겨 놓기', family: 'play', tier: 'bronze', reward: null,
      fact: function (S) { var l = S.room && S.room.layout && typeof S.room.layout === 'object' ? S.room.layout : {}; return { ok: Object.keys(l).filter(function (k) { return !(Array.isArray(l[k]) && l[k][4] === 'auto'); }).length >= 1 }; } },   /* 12-11: 계절 상자가 처음 놓아 준 자리 (다섯째 값 'auto') 는 사람이 옮긴 게 아니다 */   /* 꾸미기는 조개 없음 (INTERIOR_MODE · §3.7) */
    { id: 'place_10', no: 28, name: '내 손으로', short: '내 손으로', how: '내가 자리 잡아 준 물건 10개', family: 'play', tier: 'silver', reward: null, later: true,
      fact: function (S) { var l = S.room && S.room.layout && typeof S.room.layout === 'object' ? S.room.layout : {}; return { ok: Object.keys(l).length >= 10 }; } },
    { id: 'first_10', no: 32, name: '처음 가 본 곳 10곳', short: '열 곳', how: '문어가 처음 간 방이 10곳', family: 'octo', tier: 'hidden', reward: null,
      fact: function (S, ext) { var out = done(S).filter(function (t) { return t.kind === 'out'; }); return { ok: visited(S, ext).length >= 10, by: mix(out.map(byOf)) }; } },
    { id: 'stay_home', no: 33, name: '오늘은 집', short: '집', how: '문어가 처음으로 집에 있기를 고른 날', family: 'octo', tier: 'hidden', reward: null,
      fact: function (S) { var h = done(S).filter(function (t) { return t.kind === 'home'; }).sort(function (a, b) { return (a.endedAt || 0) - (b.endedAt || 0); }); return { ok: h.length > 0, on: h.length ? h[0].date : null, by: h.length ? byOf(h[0]) : null }; } },
    { id: 'still_day', no: 34, name: '가만히 있던 날', short: '가만히', how: '문어가 처음으로 아무것도 안 하기를 고른 차례', family: 'octo', tier: 'hidden', reward: null,
      fact: function (S) { var e = done(S).filter(function (t) { return t.kind === 'empty' && !t.fallback; }).sort(function (a, b) { return (a.endedAt || 0) - (b.endedAt || 0); }); return { ok: e.length > 0, on: e.length ? e[0].date : null, by: e.length ? byOf(e[0]) : null }; } },   /* 오류로 비운 차례 (fallback) 는 문어가 고른 일이 아니다 */
    { id: 'eight_ways', no: 35, name: '여덟 갈래', short: '여덟', how: '문어가 여덟 코너를 한 번씩 가 봄', family: 'octo', tier: 'hidden', reward: null,
      fact: function (S, ext) { var nodes = (ext && ext.nodes) || {}, c = {}; visited(S, ext).forEach(function (k) { c[nodes[k].corner] = 1; }); var out = done(S).filter(function (t) { return t.kind === 'out'; }); return { ok: EIGHT.every(function (k) { return c[k]; }), by: mix(out.map(byOf)) }; } }
  ];
  var BY_ID = {}; LIST.forEach(function (b) { BY_ID[b.id] = b; });

  var TEXT = {
    head: '배지',
    empty: '아직 모은 배지가 없어. 같이 놀다 보면 하나씩 생겨.',
    octoNote: '문어가 스스로 고른 일의 기록이야. 보상 없이 기록만 남겨.',
    chose: '고른 것: ',
    react: '문어 반응: 오! · 데모 규칙',
    got: ' 받음 · ',
    claim: function (n) { return '조개 ' + n + ' 받기'; },
    claimed: '조개 받음',
    claimedToast: function (n, now) { return '조개 ' + n + ' 받았어. 지금 ' + now + '.'; },
    count: function (n) { return '배지 ' + n + '개'; },
    one: function (nm) { return '배지 하나 · ' + nm; },
    many: function (n, nm) { return '배지 ' + n + '개 · ' + nm + ' 외'; },
    octo: function (nm, by) { return '문어 기록 하나 · ' + nm + (by && by !== 'model' ? ' · ' + (BY_NAME[by] || '') : ''); },
    retro: function (n) { return '지난 기록에서 배지 ' + n + '개를 찾았어'; },
    glyph: '오!'
  };

  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function nameOf(b, nm) { return typeof b.name === 'function' ? b.name(nm) : b.name; }
  function has(arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; }

  /* 저장 블록 고르기 — 추가만 하는 줄은 객체 · id 있는 것만, 같은 id 는 이른 것 하나. 모르는 id 는 지우지 않는다 (나중 빌드가 알 수도 있다) */
  function uniq(list, keyAt) {
    var out = [], seen = {};
    (Array.isArray(list) ? list : []).filter(function (x) { return isObj(x) && typeof x.id === 'string' && x.id; })
      .slice().sort(function (a, b) { return (a[keyAt] || '') < (b[keyAt] || '') ? -1 : (a[keyAt] || '') > (b[keyAt] || '') ? 1 : 0; })
      .forEach(function (x) { if (!seen[x.id]) { seen[x.id] = 1; out.push(x); } });
    return out;
  }
  /* 장부 자리는 S.user.badges (살림 칸 — 놀이방 · 달리기에서 생기는 배지가 문어 저장을 건드리지 않게. 조개 · 씨앗과 같은 칸).
     12-11 첫 판은 S.badges 에 두었다 — 있으면 한 번 옮기고 지운다 (같은 id 는 이른 것) */
  function book(S) { return S && isObj(S.user) && isObj(S.user.badges) ? S.user.badges : normalize(S); }
  function normalize(S) {
    if (!S) return null;
    if (!isObj(S.user)) S.user = {};
    var b = isObj(S.user.badges) ? S.user.badges : {}, old = isObj(S.badges) ? S.badges : null;
    if (old) { ['got', 'seen', 'claimed'].forEach(function (k) { b[k] = (Array.isArray(b[k]) ? b[k] : []).concat(Array.isArray(old[k]) ? old[k] : []); }); if (!(b.at > 0) && old.at > 0) b.at = old.at; Object.keys(old).forEach(function (k) { if (!(k in b)) b[k] = old[k]; }); delete S.badges; }
    var nb = { got: uniq(b.got, 'on'), seen: uniq(b.seen, 'on'), claimed: uniq(b.claimed, 'on'), at: typeof b.at === 'number' && isFinite(b.at) ? b.at : 0 };
    Object.keys(b).forEach(function (k) { if (!(k in nb)) nb[k] = b[k]; });   /* 모르는 칸은 그대로 */
    S.user.badges = nb;
    return nb;
  }

  /* 지금 켜진 배지 가운데 조건이 맞고 아직 없는 것 → [{ id, on, by }] (저장은 안 한다) */
  function evaluate(S, ext) {
    if (!S) return []; var bl = book(S), e = ext || {}, out = [];
    LIST.forEach(function (b) {
      if (b.later || has(bl.got, b.id)) return;
      var f = null; try { f = b.fact(S, e); } catch (err) { f = null; }
      if (f && f.ok) out.push({ id: b.id, on: f.on || null, by: f.by || null });
    });
    return out;
  }
  /* 새 배지를 got 에 적는다 → 새로 적은 줄들. 처음 센 때 (at 0) 찾은 것은 retro (옛 기록 — 알아보기 연출 없이 토스트 한 줄) */
  function check(S, ext, today, now) {
    var bl = normalize(S), found = evaluate(S, ext), retro = !bl.at, t = typeof now === 'number' ? now : Date.now(), add = [];
    found.forEach(function (f) {
      var b = BY_ID[f.id], g = { id: f.id, on: (retro && f.on) || today, at: t, retro: retro };
      if (b.family === 'octo') g.chosenBy = f.by || 'demo-rules';
      bl.got.push(g); add.push(g);
    });
    if (!bl.at) bl.at = t;
    return add;
  }
  function pending(S) { var bl = book(S); return bl.got.filter(function (g) { return BY_ID[g.id] && !has(bl.seen, g.id); }); }
  /* 알아봤다고 적는다 — by: 'demo-rules' (문어가 '오!') | null (토스트만) */
  function markSeen(S, ids, today, by) {
    var bl = normalize(S);
    ids.forEach(function (id) { if (!has(bl.seen, id)) bl.seen.push({ id: id, on: today, by: by || null, glyph: by ? TEXT.glyph : null }); });
  }
  /* 토스트 한 줄 (알림 대기 묶음) → 글 · 문어 반응을 해도 되는가 (문어 기록만이면 반응 없음 §3.8 · 옛 기록이면 없음) */
  function notice(S, list, nm) {
    if (!list || !list.length) return null;
    var retro = list.every(function (g) { return g.retro; });
    if (retro) return { text: TEXT.retro(list.length), react: false };
    var us = list.filter(function (g) { return BY_ID[g.id].family !== 'octo'; });
    if (!us.length) { var o = list[0]; return { text: list.length > 1 ? TEXT.many(list.length, nameOf(BY_ID[o.id], nm)) : TEXT.octo(nameOf(BY_ID[o.id], nm), o.chosenBy), react: false }; }
    var first = us[0];
    return { text: list.length > 1 ? TEXT.many(list.length, nameOf(BY_ID[first.id], nm)) : TEXT.one(nameOf(BY_ID[first.id], nm)), react: true };
  }
  function claimable(S) { var bl = book(S); return bl.got.filter(function (g) { var b = BY_ID[g.id]; return b && b.reward && b.reward.shells && !has(bl.claimed, g.id); }).map(function (g) { return g.id; }); }
  /* 조개 받기 → 준 수 (0 = 이미 받음 · 조개 없는 배지 · 없는 배지). 두 번 눌려도 한 줄 */
  function claim(S, id, today) {
    var bl = normalize(S), b = BY_ID[id]; if (!b || !b.reward || !b.reward.shells || !has(bl.got, id) || has(bl.claimed, id)) return 0;
    bl.claimed.push({ id: id, on: today }); return b.reward.shells | 0;
  }
  /* 살림 시트에 그릴 줄 (받은 것만 · 받은 차례) */
  function view(S, nm) {
    var bl = book(S);
    return bl.got.filter(function (g) { return BY_ID[g.id]; }).map(function (g) {
      var b = BY_ID[g.id], s = has(bl.seen, g.id), c = has(bl.claimed, g.id);
      return { id: g.id, name: nameOf(b, nm), short: b.short, how: b.how, on: g.on, family: b.family, familyName: FAMILY[b.family], tier: b.tier, tierName: TIERS[b.tier],
        shells: b.reward && b.reward.shells ? b.reward.shells : 0, claimed: !!c, chosenBy: g.chosenBy || null, chosenName: g.chosenBy ? BY_NAME[g.chosenBy] || '' : '', reacted: !!(s && s.by === 'demo-rules') };
    });
  }

  return { LIST: LIST, BY_ID: BY_ID, TEXT: TEXT, TIERS: TIERS, FAMILY: FAMILY, BY_NAME: BY_NAME, byOf: byOf, normalize: normalize, evaluate: evaluate, check: check, pending: pending, markSeen: markSeen, notice: notice, claimable: claimable, claim: claim, view: view, nameOf: nameOf };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = BADGES;
