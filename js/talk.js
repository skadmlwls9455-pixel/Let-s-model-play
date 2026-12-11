/* js/talk.js — 돌아와서 대화 v0 (docs/DIALOGUE_UI.md §4.5 · 결정 18). 전역 TALK. DOM · 저장 · 난수 · 네트워크 없음.
 * 산책에서 돌아온 뒤 두 번 묻고 듣는다: 차례 1 [어디 갔어?] [어땠어?] [그만] → 차례 2 [뭐 봤어?] + 1에서 안 고른 것 + [그만].
 * 집에 있던 날은 [어디 갔어?] 대신 [뭐 했어?] (차례 2 에 [뭐 봤어?] 는 없다 — 본 곳이 없다).
 * 대답은 데모 규칙이 그 산책 기록의 사실만으로 짓는다. 느낌 말을 지어내지 않는다 ('어땠어?' 는 이미 고른 반응 낱말 하나).
 * v0 는 데모 규칙이 고른 차례만 (모델 · 사람이 고른 차례에 코드가 지은 말을 문어 입에 넣지 않는다 — 모델 결정 지점 'chat' 은 나중).
 * 기록: S.talk = [{ id, at, day, who: 'user'|'octopus', kind: 'chat', by, action?, q, text, tripId }] (§5.12 모양의 v1.1 몫). */
(function (root) {
  'use strict';

  var TEXT = {
    chips: { where: '어디 갔어?', how: '어땠어?', saw: '뭐 봤어?', did: '뭐 했어?', stop: '그만' },
    group: '문어에게 묻기',
    and: ', ',
    went: '에 갔어.',
    simOnly: ' 안은 못 봤어.',
    sawRead: ' 글을 읽었어.',
    sawFieldRead: '들판에서 글 하나를 읽었어.',
    sawBuiltin: '책장 메모를 읽었어.',
    sawSim: '안은 못 봤어.',
    sawFailed: '닫혀 있었어.',
    quiet: '…',
    field: '들판',
    outside: '밖'
  };
  var REACT = { '폴짝': 1, '우쭐': 1, '덤덤': 1, '졸림': 1 };   /* 아는 반응 넷 — 화면엔 낱말만 (이모지 없음, 주인 11-07) */
  var MAX = 500;

  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function str(x) { return typeof x === 'string' ? x : ''; }

  /* 이 차례에 대화를 열 수 있나: 끝난 · 나감이나 집 · 데모 규칙이 고른 차례 */
  function canTalk(trip) {
    if (!isObj(trip) || trip.status !== 'done') return false;
    if (trip.kind !== 'out' && trip.kind !== 'home') return false;
    return trip.by === 'demo';   /* 톡 한 줄 (BRAIN.tapLine) 과 같다: 데모 두뇌가 고른 차례만 */
  }
  /* 칩 (id 목록). round 1 | 2, picked = 차례 1에서 고른 id */
  function menu(trip, round, picked) {
    var home = isObj(trip) && trip.kind === 'home', first = home ? 'did' : 'where';
    if (round !== 2) return [first, 'how', 'stop'];
    var rest = [first, 'how'].filter(function (id) { return id !== picked; });
    return home ? rest.concat('stop') : ['saw'].concat(rest).concat('stop');
  }
  function label(id) { return TEXT.chips[id] || ''; }

  function stops(trip) { return isObj(trip) && isObj(trip.receipt) && Array.isArray(trip.receipt.stops) ? trip.receipt.stops.filter(isObj) : []; }
  function placeWord(s) {   /* 방 = 방 이름 · 위키 · 모르는 곳 = 들판 · 바깥 주소 = 밖 (뽈뽈 제목줄과 같은 낱말) */
    if (s.wild || (!s.nodeId && !s.url)) return TEXT.field;
    if (s.nodeId === 'door_out' || s.url) return TEXT.outside;
    return str(s.name) || TEXT.field;
  }
  function where(trip) {
    var seen = [], sim = null;
    stops(trip).forEach(function (s) {
      var w = placeWord(s);
      if (seen.indexOf(w) < 0) seen.push(w);
      if (!sim && s.status === 'simulated' && w !== TEXT.field && w !== TEXT.outside) sim = w;   /* 바깥 주소는 늘 문 앞까지라 따로 말하지 않는다 */
    });
    if (!seen.length) return TEXT.quiet;
    var two = seen.slice(0, 2), out = two.join(TEXT.and) + TEXT.went;
    if (sim && two.indexOf(sim) >= 0) out += ' ' + sim + TEXT.simOnly;
    return out;
  }
  function saw(trip) {
    var st = stops(trip); if (!st.length) return TEXT.quiet;
    var i = isObj(trip.receipt) && typeof trip.receipt.rememberedIdx === 'number' ? trip.receipt.rememberedIdx : -1;
    var s = st[i] || st[0], w = placeWord(s);
    if (s.status === 'read') return w === TEXT.field ? TEXT.sawFieldRead : w === TEXT.outside ? TEXT.sawSim : w + TEXT.sawRead;
    if (s.status === 'builtin') return TEXT.sawBuiltin;
    if (s.status === 'simulated') return TEXT.sawSim;
    if (s.status === 'failed') return TEXT.sawFailed;
    return TEXT.quiet;
  }
  function reaction(trip) {
    var r = isObj(trip) && isObj(trip.receipt) ? trip.receipt.reaction : null;
    if (!r && isObj(trip) && Array.isArray(trip.events)) trip.events.forEach(function (e) { if (isObj(e) && e.type === 'wrap_up' && e.reaction) r = e.reaction; });
    return REACT[r] ? r : TEXT.quiet;
  }
  function did(trip, world) {
    var ev = isObj(trip) && Array.isArray(trip.events) ? trip.events.filter(function (e) { return isObj(e) && e.type === 'stay_home'; })[0] : null;
    if (!ev) return TEXT.quiet;
    var acts = isObj(world) && Array.isArray(world.homeActivities) ? world.homeActivities : [];
    var a = acts.filter(function (x) { return x && x.id === ev.activity; })[0];
    var m = a && str(a.memo);
    return m ? m + '.' : TEXT.quiet;
  }
  /* 칩 하나의 데모 대답 (그 산책의 사실만) */
  function answer(trip, id, world) {
    if (!canTalk(trip)) return null;
    if (id === 'where') return where(trip);
    if (id === 'saw') return saw(trip);
    if (id === 'how') return reaction(trip);
    if (id === 'did') return did(trip, world);
    return null;
  }

  /* ---------- 기록 ---------- */
  function okLine(x) {
    return isObj(x) && typeof x.id === 'string' && (x.who === 'user' || x.who === 'octopus' || x.who === 'house') && typeof x.kind === 'string' && (x.text == null || typeof x.text === 'string');
  }
  function trim(list) {   /* 500 넘치면 오래된 것부터 — 첫 인사와 모델이 쓴 줄은 남긴다 */
    var over = list.length - MAX;
    if (over <= 0) return list;
    return list.filter(function (x) { if (over > 0 && x.kind !== 'intro' && x.by !== 'model') { over--; return false; } return true; });
  }
  function normalize(S) {
    if (!isObj(S)) return S;
    var seen = {}, list = Array.isArray(S.talk) ? S.talk : [];
    S.talk = trim(list.filter(function (x) { if (!okLine(x) || seen[x.id]) return false; seen[x.id] = 1; return true; }));
    return S;
  }
  function talked(S, tripId) {
    return isObj(S) && Array.isArray(S.talk) && S.talk.some(function (x) { return x && x.kind === 'chat' && x.tripId === tripId; });
  }
  /* 한 번 묻고 들은 것 두 줄을 적는다 (너의 칩 · 문어 대답). now = 숫자 ms, day = 'YYYY-MM-DD' */
  function record(S, trip, id, text, now, day) {
    if (!isObj(S) || !canTalk(trip) || !TEXT.chips[id] || id === 'stop') return null;
    if (!Array.isArray(S.talk)) S.talk = [];
    var at = new Date(now).toISOString(), n = S.talk.length, q = label(id), base = 'tk_' + now.toString(36) + '_' + n.toString(36);
    var a = { id: base + 'u', at: at, day: day, who: 'user', kind: 'chat', by: 'user', q: q, text: q, tripId: trip.id };
    var b = { id: base + 'o', at: at, day: day, who: 'octopus', kind: 'chat', by: 'demo-rules', action: 'say', q: q, text: text == null ? null : String(text), tripId: trip.id };
    S.talk.push(a, b); S.talk = trim(S.talk);
    return [a, b];
  }

  var API = { TEXT: TEXT, canTalk: canTalk, menu: menu, label: label, answer: answer, normalize: normalize, talked: talked, record: record };
  root.TALK = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
