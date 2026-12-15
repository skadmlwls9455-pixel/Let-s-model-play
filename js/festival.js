/* js/festival.js — 동숲·스타듀 밸리식 확장 3단계: 철(계절) · 철마다 한 번 오는 축제 · 문어 생일 (12-14, docs/FESTIVAL.md). 전역 FESTIVAL, DOM · 시계 · 난수 없음 (node 로 돈다 — tools/test-festival.js).
 *
 * 셋을 한 장부로 센다.
 *   ① 철: 달로만 가른다 — 봄 3~5 · 여름 6~8 · 가을 9~11 · 겨울 12~2. 겨울은 해를 넘으므로 '겨울 2026' = 2026-12-01 ~ 2027-02-28(29).
 *      철마다 다락 왼벽 창 위에 깃발 줄(가랜드)이 걸린다 — 색만 철마다 다르다.
 *   ② 축제: 철마다 하루. 봄 04-05 꽃 드는 날 · 여름 07-20 파도 드는 날 · 가을 10-10 거두는 날 · 겨울 12-21 등불 드는 날.
 *      그날은 다락 뒷벽에 천(현수막)과 등 둘, 바닥에 그 철의 소품 셋이 놓이고 문어가 한 줄 한다. 기념품 하나(기념 보상)를 준다.
 *      **놓쳐도 잃지 않는다** (계절 상자와 같은 규칙): 지난 축제의 기념품은 철이 지나도 살림 › 축제 칸에 남아 있어 아무 날이나 받는다.
 *   ③ 생일: 문어와 처음 만난 날(S.octopus.born)이 그 문어의 생일이다 — 해마다 같은 달·날. 2월 29일에 만났으면 윤년에만 29일, 다른 해엔 28일.
 *      그날은 케이크 상이놓이고, 생일 7일 안에 조개 3을 선물하면 엽서(기념품)를 받는다 (해마다 한 번).
 *
 * 규칙: 시계 · 난수 · DOM 을 부르지 않는다 (날짜 · 저장 · 조개 빼기는 밖에서 받는다 — js/friendship.js 와 같은 결).
 *   대사는 docs/NPC.md 규칙 그대로 — 풍선 하나 28자까지 · 마음 · 바람 · 몸 상태 낱말 없음 · 재촉 없음 · 이모지 · 물음표 · 느낌표 없음
 *   (tools/test-festival.js 가 tools/test-brain.js 의 CLAIM_RX · TAP_BAN 을 그대로 건다).
 *   대사는 코드가 정말 하는 일만 말한다 (그 소품을 놓는다 · 그 기념품을 준다).
 *
 * 저장: S.user.festival (추가만 · 모르는 칸은 그대로)
 *   { v, got: [{ id, on }], bd: { '2026': { on, from } }, seen: { day, kinds: [] } }
 *   got = 받은 축제 기념품 (id = '<축제>-<해>' — 한 번 받으면 다시 안 준다) · bd = 생일 선물을 준 해 · seen = 그날 이미 알린 것
 *   기념품 자체는 이 장부에만 있고 다른 칸(기념품 · 가구 · 조개)을 건드리지 않는다.
 */
var FESTIVAL = (function () {
  'use strict';

  var SEASONS = [
    { key: 'spring', name: '봄', months: [3, 4, 5], from: '03-01', guard: '05-31' },
    { key: 'summer', name: '여름', months: [6, 7, 8], from: '06-01', guard: '08-31' },
    { key: 'autumn', name: '가을', months: [9, 10, 11], from: '09-01', guard: '11-30' },
    { key: 'winter', name: '겨울', months: [12, 1, 2], from: '12-01', guard: '02-28' }
  ];
  var SEASON_BY_MONTH = {};   /* 1~12 → 그 달이 속한 철 (index) */
  SEASONS.forEach(function (s, i) { s.months.forEach(function (m) { SEASON_BY_MONTH[m] = i; }); });
  var SEASON_BY_KEY = {}; SEASONS.forEach(function (s, i) { SEASON_BY_KEY[s.key] = i; });

  /* 철마다 축제 하루 — 달·날은 어느 해에도 있는 날로만 고른다 (2월 29일 없음) */
  var CAL = [
    { key: 'flower', season: 0, md: '04-05', name: '꽃 드는 날', keep: { id: 'fk_flower', name: '꽃 리스' },
      line: ['벽에 천을 걸고 꽃병 셋을 놓았어.', '창가에 리스도 걸었어.'],
      keepLine: ['꽃 리스야, 올해 것.', '창가에 걸어 둬.'] },
    { key: 'wave', season: 1, md: '07-20', name: '파도 드는 날', keep: { id: 'fk_wave', name: '조개 방울' },
      line: ['벽에 천을 걸고 조개 바구니를 놓았어.', '창가에 조개 줄을 매달았어.'],
      keepLine: ['조개 방울이야, 올해 것.', '조개 셋을 달아 묶었어.'] },
    { key: 'harvest', season: 2, md: '10-10', name: '거두는 날', keep: { id: 'fk_harvest', name: '곡식 묶음' },
      line: ['벽에 천을 걸고 곡식 단을 세웠어.', '바닥에 낟알 한 접시도 놓았어.'],
      keepLine: ['곡식 묶음이야, 올해 것.', '노끈으로 두 번 묶었어.'] },
    { key: 'lantern', season: 3, md: '12-21', name: '등불 드는 날', keep: { id: 'fk_lantern', name: '작은 등불' },
      line: ['벽에 등을 매달았어.', '바닥에도 등 석 개를 놓았어.'],
      keepLine: ['작은 등불이야, 올해 것.', '불씨는 안 옮겨. 등만 줄게.'] }
  ];
  var CAL_BY_SEASON = {}; CAL.forEach(function (c) { CAL_BY_SEASON[c.season] = c; });

  /* 축제 오늘의 연출 — 바닥 소품 (다락 가운데 오른쪽 빈 바닥) */
  var FLOOR_AT = [0.95, 0, 1.85];   /* 다락 가운데 앞 — 화면에 잘 드는 빈 바닥 (실측: 담요 · 소파 · 내 캐릭터 자리를 피한다) */
  var COLOR = {
    spring: { a: '#e79ab0', b: '#f4d7ad', c: '#8fae6a' },
    summer: { a: '#7cc3d6', b: '#f2e3a6', c: '#4f8fba' },
    autumn: { a: '#e0862f', b: '#be5a32', c: '#8a6b32' },
    winter: { a: '#dbe7ee', b: '#7fa9c9', c: '#f0d9b5' }
  };

  var BIRTHDAY = {
    md: '02-29',   /* 2월 29일 생일만 이 값을 쓴다 (다른 해엔 28일) */
    days: 7,       /* 생일 7일 안에 선물할 수 있다 */
    cost: 3,       /* 조개 3 */
    keeps: { id: 'fk_letter', name: '생일 엽서' },
    line: ['우리가 처음 만난 날이야.', '케이크에 촛불 셋을 세웠어.'],
    giftLine: ['조개 셋, 받았어.', '생일 엽서에 그날을 적어 두었어.']
  };

  var TEXT = {
    head: '축제',
    season: function (name) { return '지금은 ' + name; },
    festivalToday: function (name) { return name + '이야'; },
    kept: '지난 축제 기념품',
    claim: '기념품 받기',
    claimMore: function (n) { return '기념품 ' + n + '개 더'; },
    none: '지난 축제 기념품은 다 받았어.',
    keepsHead: '받은 기념품',
    bdToday: '생일이야',
    bdWeek: '생일 주',
    bdGift: '조개 3 선물하기',
    bdGave: '올해 생일 선물은 보냈어',
    bdNeed: '조개가 모자라',
    bdNone: '생일 선물을 보낸 해가 아직 없어',
    got: '받았어',
    now: '오늘'
  };

  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function valid(d) { return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function leap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function mk(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(d); }
  function ymd(d) { return [+d.slice(0, 4), +d.slice(5, 7), +d.slice(8, 10)]; }
  function dim(y, m) { return [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; }
  function good(d) {   /* 꼴뿐 아니라 달 · 날도 맞는 날짜 (2026-13-01 · 2027-02-29 는 false) */
    if (!valid(d)) return false;
    var p = ymd(d);
    return p[1] >= 1 && p[1] <= 12 && p[2] >= 1 && p[2] <= dim(p[0], p[1]);
  }
  /* 날짜 → 날 수 (UTC 로 세되 시계는 안 본다) */
  function dayNo(d) { var p = ymd(d); return Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000); }
  function shift(d, n) { var t = new Date(Date.UTC(ymd(d)[0], ymd(d)[1] - 1, ymd(d)[2] + n)); return mk(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
  function mdOf(d) { return d.slice(5); }
  function yearOf(d) { return +d.slice(0, 4); }

  /* ── 철 ── */
  function seasonOf(day) {
    if (!good(day)) return null;
    var p = ymd(day), si = SEASON_BY_MONTH[p[1]], S = SEASONS[si];
    var sy = si === 3 ? (p[1] === 12 ? p[0] : p[0] - 1) : p[0];   /* 겨울의 해 = 12월이 든 해 */
    var first = si === 3 ? mk(sy, 12, 1) : mk(sy, +S.from.slice(0, 2), +S.from.slice(3));
    var last = si === 3 ? mk(sy + 1, 2, leap(sy + 1) ? 29 : 28) : mk(sy, +S.guard.slice(0, 2), +S.guard.slice(3));
    return { key: S.key, name: S.name, idx: si, year: sy, id: S.key + '-' + sy,
      first: first, last: last, day: dayNo(day) - dayNo(first) + 1, len: dayNo(last) - dayNo(first) + 1 };
  }

  /* ── 축제 ── */
  function eventOf(day) {
    var s = seasonOf(day); if (!s) return null;
    var c = CAL_BY_SEASON[s.idx]; if (!c || mdOf(day) !== c.md) return null;
    return { key: c.key, name: c.name, season: s.key, seasonName: s.name, year: s.year, id: c.key + '-' + s.year, day: day, keep: c.keep, line: c.line };
  }
  /* 그날이 속한 철의 축제 (오늘이 축제일인지와 상관없이) */
  function festivalOf(day) {
    var s = seasonOf(day); if (!s) return null;
    var c = CAL_BY_SEASON[s.idx]; if (!c) return null;
    return { key: c.key, name: c.name, season: s.key, seasonName: s.name, year: s.year, id: c.key + '-' + s.year, day: mk(s.year, +c.md.slice(0, 2), +c.md.slice(3)), md: c.md, keep: c.keep, line: c.line, keepLine: c.keepLine };
  }

  /* ── 생일 ── */
  function bornDay(S) {
    var b = S && S.octopus ? S.octopus.born : null;
    if (typeof b !== 'number' || !isFinite(b) || b <= 0) return null;
    var t = new Date(b);
    return mk(t.getFullYear(), t.getMonth() + 1, t.getDate());
  }
  /* 그해의 생일 날 (2월 29일 생일은 윤년에만 29일, 다른 해엔 28일) */
  function bdOn(year, S) {
    var b = bornDay(S); if (!b) return null;
    var p = ymd(b);
    if (p[1] === 2 && p[2] === 29) return mk(year, 2, leap(year) ? 29 : 28);
    return mk(year, p[1], p[2]);
  }
  function bdOf(S, day) {   /* { year, on, met, days (오늘이 생일에서 며칠째), open } | null */
    var met = bornDay(S); if (!met || !good(day)) return null;
    var y = yearOf(day), on = bdOn(y, S), n = dayNo(day) - dayNo(on);
    /* 처음 만난 해에는 생일이 아니다 — 그날은 '만난 날'이고, 해가 바뀐 뒤부터 해마다 지킨다
       (새 문어를 그날 만들었다고 그날 케이크가 뜨면 안 된다 — 스모크가 새 기록을 오늘 born 으로 만든다) */
    return { year: y, on: on, met: met, days: n, open: n >= 0 && n < BIRTHDAY.days && y > yearOf(met) };
  }

  /* ── 저장 ── */
  function normalize(S) {
    if (!S) return null;
    if (!isObj(S.user)) S.user = {};
    var f = isObj(S.user.festival) ? S.user.festival : (S.user.festival = {});
    if (typeof f.v !== 'number') f.v = 1;
    f.got = (Array.isArray(f.got) ? f.got : []).filter(function (g) { return isObj(g) && typeof g.id === 'string' && !!g.id; });
    f.got.forEach(function (g) { if (!valid(g.on)) g.on = ''; });
    if (!isObj(f.bd)) f.bd = {};
    Object.keys(f.bd).forEach(function (k) { if (!/^\d{4}$/.test(k) || !isObj(f.bd[k])) { delete f.bd[k]; return; } if (!valid(f.bd[k].on)) f.bd[k].on = ''; });
    if (!valid(f.from)) f.from = '';
    if (!isObj(f.seen)) f.seen = { day: '', kinds: [] };
    if (!valid(f.seen.day)) f.seen.day = '';
    if (!Array.isArray(f.seen.kinds)) f.seen.kinds = [];
    f.seen.kinds = f.seen.kinds.filter(function (k) { return typeof k === 'string' && !!k; });
    return f;
  }
  function book(S) { return normalize(S); }
  function got(b, id) { return b.got.some(function (g) { return g.id === id; }); }
  /* 이 기능을 처음 본 날 — 그 전에 지나간 축제는 기념품을 주지 않는다 (오래된 저장에 기념품 더미가 쌓이지 않게) */
  function stamp(S, today) {
    var b = book(S); if (!b) return null;
    if (!b.from && valid(today)) b.from = today;
    return b.from || null;
  }

  /* ── 기념 보상 (축제) ── */
  /* 지난 축제 (오늘 이미 지난 것) 가운데 아직 안 받은 기념품 — 놓쳐도 잃지 않는다 (철이 지나도 남는다) */
  function pending(S, today) {
    var b = book(S); if (!b || !good(today) || !b.from) return [];   /* 처음 본 날이 없으면(옛 저장) 곳간은 비어 있다 — 앱이 부팅에 stamp 를 부른다 */
    var out = [], y = yearOf(today), y0 = y - 3, floor = b.from ? dayNo(b.from) : -Infinity;   /* 3년치만 — 그 전 기록은 아주 오래된 저장 */
    for (var yr = y0; yr <= y; yr++) {
      CAL.forEach(function (c) {
        var on = mk(yr, +c.md.slice(0, 2), +c.md.slice(3)), id = c.key + '-' + yr;
        if (dayNo(on) > dayNo(today) || dayNo(on) < floor || got(b, id)) return;
        out.push({ id: id, key: c.key, year: yr, on: on, name: c.name, keep: c.keep, line: c.keepLine, season: SEASONS[c.season].name });
      });
    }
    out.sort(function (a, b2) { return dayNo(a.on) - dayNo(b2.on); });
    return out;
  }
  function claim(S, today, id) {
    var b = book(S); if (!b || !valid(today)) return { ok: false, why: 'day' };
    var list = pending(S, today), pick = null;
    if (id) list.forEach(function (x) { if (x.id === id) pick = x; });
    else pick = list[0];
    if (!pick) return { ok: false, why: 'none' };
    b.got.push({ id: pick.id, on: today });
    return { ok: true, id: pick.id, year: pick.year, name: pick.name, keep: pick.keep, line: pick.line };
  }
  function keeps(S) {
    var b = book(S), out = [];
    b.got.forEach(function (g) {
      var key = String(g.id).split('-')[0], yr = +String(g.id).split('-')[1];
      var c = null; CAL.forEach(function (cc) { if (cc.key === key) c = cc; });
      if (!c) return;   /* 모르는 줄은 두되 화면엔 안 그린다 */
      out.push({ id: g.id, key: key, year: yr, on: g.on, name: c.name, keep: c.keep });
    });
    return out;
  }

  /* ── 생일 선물 ── */
  function giftState(S, today) {
    var b = book(S), bd = bdOf(S, today);
    if (!bd) return { born: false, open: false, gave: false, year: 0, on: null, cost: BIRTHDAY.cost, keeps: BIRTHDAY.keeps };
    return { born: true, open: !!bd.open, gave: !!b.bd[bd.year], year: bd.year, on: bd.on, days: bd.days, cost: BIRTHDAY.cost, keeps: BIRTHDAY.keeps };
  }
  /* 조개 빼기는 부르는 쪽 (app.js) — 여기선 장부에 적기만 한다. 해마다 한 번 */
  function gift(S, today) {
    var b = book(S), st = giftState(S, today);
    if (!st.born) return { ok: false, why: 'born' };
    if (!st.open) return { ok: false, why: 'day', on: st.on };
    if (st.gave) return { ok: false, why: 'gave', on: st.on };
    b.bd[st.year] = { on: today, from: st.on };
    return { ok: true, year: st.year, on: st.on, cost: st.cost, keeps: BIRTHDAY.keeps, line: BIRTHDAY.giftLine };
  }
  function letters(S) {   /* 생일 엽서 (해마다 한 장) */
    var b = book(S), out = [];
    Object.keys(b.bd).sort().forEach(function (y) { out.push({ year: +y, on: b.bd[y].on, name: BIRTHDAY.keeps.name, key: 'fk_letter' }); });
    return out;
  }

  /* ── 알리기 (그날 한 번) ── */
  /* 알릴 것이 없으면 **저장을 건드리지 않는다** (톡 한 번에 기록이 바뀌면 안 된다 — 스모크 T 가 잰다).
     날이 바뀌었으면 그날 몫으로 비운 뒤, 알릴 것이 있을 때만 seen 을 적는다 */
  function announce(S, today) {
    var b = book(S); if (!b || !good(today)) return [];
    var kinds = b.seen.day === today ? b.seen.kinds.slice() : [];
    var out = [], ev = eventOf(today), bd = bdOf(S, today);
    if (ev && kinds.indexOf('festival:' + ev.id) < 0) {
      kinds.push('festival:' + ev.id);
      out.push({ kind: 'festival', id: ev.id, text: ev.name + '이야', line: ev.line });
    }
    if (bd && bd.days === 0 && bd.open && kinds.indexOf('birthday:' + bd.year) < 0) {
      kinds.push('birthday:' + bd.year);
      out.push({ kind: 'birthday', id: 'birthday-' + bd.year, text: TEXT.bdToday, line: BIRTHDAY.line });
    }
    if (!out.length) return out;
    b.seen.day = today; b.seen.kinds = kinds;
    return out;
  }

  /* ── 날짜 오버라이드 (시험 · 개발용 — 앱은 todayKey() 를 넘긴다) ── */
  var OVER = null;
  function setToday(d) { OVER = valid(d) ? d : null; return OVER; }
  function clearToday() { OVER = null; }
  function now(fallback) { return OVER || (valid(fallback) ? fallback : null); }

  /* ── 연출 (3D 소품) — { key, parts } · parts 는 순수한 값 (js/scene3d.js 가 메시로 짓는다) ── */
  function bx(s, p, c, r) { return { g: 'box', s: s, p: p, c: c, r: r || null }; }
  function cy(s, p, c, r) { return { g: 'cyl', s: s, p: p, c: c, r: r || null }; }   /* s = [반지름, 높이, 면 수] */
  /* 방을 가로지르는 깃발 줄 — 철마다 색만 다르다 (벽에 붙이면 벽 외곽선 · 잘린 벽에 가려 안 보여,
     허공에 걸어야 화면 위쪽 어두운 곳에서도 읽힌다 — 360×740 실측) */
  function garland(colors) {
    var P = [], x0 = -2.25, x1 = 2.4, y = 2.1, z = -1.05, n = 7, i, x;
    P.push(bx([x1 - x0, 0.03, 0.03], [(x0 + x1) / 2, y, z], '#6b4a34'));
    P.push(bx([0.04, 0.1, 0.04], [x0, y + 0.04, z], '#6b4a34'));
    P.push(bx([0.04, 0.1, 0.04], [x1, y + 0.04, z], '#6b4a34'));
    for (i = 0; i < n; i++) {
      x = x0 + (i + 0.5) * (x1 - x0) / n;
      P.push(bx([0.2, 0.3, 0.035], [x, y - 0.19, z], i % 2 ? colors.a : colors.b));
      P.push(bx([0.09, 0.09, 0.035], [x, y - 0.4, z], colors.c));
    }
    return P;
  }
  /* 축제날: 깃발 줄 가운데에 매단 천(현수막) + 양 끝 등 둘 */
  function banner(colors) {
    var P = [], y = 2.16, z = -1.05;
    P.push(bx([1.6, 0.035, 0.035], [0.15, y, z], '#6b4a34'));
    P.push(bx([1.46, 0.5, 0.04], [0.15, y - 0.3, z], colors.a));
    for (var k = 0; k < 5; k++) P.push(bx([0.15, 0.5, 0.041], [-0.5 + k * 0.31, y - 0.3, z - 0.004], colors.b));
    P.push(bx([1.5, 0.06, 0.041], [0.15, y - 0.57, z], colors.c));
    [[-0.72], [1.02]].forEach(function (q) {
      P.push(bx([0.025, 0.12, 0.025], [q[0], y - 0.09, z], '#6b4a34'));
      P.push(bx([0.2, 0.24, 0.2], [q[0], y - 0.27, z], colors.c));
      P.push(bx([0.1, 0.1, 0.1], [q[0], y - 0.42, z], '#f2d68a'));
    });
    return P;
  }
  /* 바닥 소품은 작아 화면에서 잘 안 읽힌다 — 한 번에 키운다 (자리는 FLOOR_AT 그대로) */
  function grow(parts, k) {
    var x0 = FLOOR_AT[0], z0 = FLOOR_AT[2];
    return parts.map(function (q) {
      return { g: q.g, s: q.s.map(function (n) { return +(n * k).toFixed(3); }),
        p: [+(x0 + (q.p[0] - x0) * k).toFixed(3), +(q.p[1] * k).toFixed(3), +(z0 + (q.p[2] - z0) * k).toFixed(3)],
        c: q.c, r: q.r || null };
    });
  }
  var FLOOR_K = 1.4;
  /* 바닥 소품 — 축제마다 다르다 (FLOOR_AT 자리) */
  function floorProp(key, colors) {
    var x = FLOOR_AT[0], z = FLOOR_AT[2], P = [];
    if (key === 'flower') {
      P.push(cy([0.2, 0.03, 8], [x, 0.015, z], '#8a5b3a'));
      [[-0.13, -0.05], [0.13, -0.04], [0, 0.14]].forEach(function (q, i) {
        P.push(cy([0.07, 0.14, 6], [x + q[0], 0.1, z + q[1]], '#b07a4a'));
        P.push(bx([0.03, 0.18, 0.03], [x + q[0], 0.26, z + q[1]], '#5f8046'));
        P.push(bx([0.1, 0.08, 0.1], [x + q[0], 0.38, z + q[1]], i % 2 ? colors.a : colors.b));
      });
    } else if (key === 'wave') {
      P.push(cy([0.22, 0.14, 8], [x, 0.07, z], '#a98552'));
      P.push(cy([0.19, 0.02, 8], [x, 0.145, z], '#8a6a3e'));
      [[-0.06, 0.03, 0], [0.06, -0.05, 1], [0.02, 0.08, 2]].forEach(function (q) {
        P.push(bx([0.11, 0.05, 0.09], [x + q[0], 0.18, z + q[1]], q[2] === 1 ? '#e6d6c2' : '#d8b9a0'));
      });
      P.push(bx([0.02, 0.28, 0.02], [x + 0.2, 0.14, z - 0.16], '#6b4a34'));
    } else if (key === 'harvest') {
      P.push(cy([0.15, 0.04, 8], [x, 0.02, z], '#8a6a3e'));
      for (var i = 0; i < 5; i++) {
        var a = (i - 2) * 0.16;
        P.push(cy([0.03, 0.5, 4], [x + Math.sin(a) * 0.1, 0.27, z + Math.cos(a) * 0.02], i % 2 ? '#d8a94f' : '#c1902f', [0, 0, a]));
      }
      P.push(bx([0.26, 0.05, 0.26], [x, 0.24, z], '#b8562f'));
      P.push(cy([0.14, 0.03, 8], [x + 0.34, 0.015, z + 0.16], '#e6d6c2'));
    } else {   /* lantern */
      [[-0.16, 0.1], [0.16, 0.06], [0, -0.14]].forEach(function (q, i) {
        P.push(bx([0.14, 0.2, 0.14], [x + q[0], 0.16 + i * 0.02, z + q[1]], '#f2d68a'));
        P.push(bx([0.06, 0.05, 0.06], [x + q[0], 0.285 + i * 0.02, z + q[1]], '#c98f3c'));
      });
      P.push(cy([0.26, 0.03, 10], [x, 0.015, z], '#6b4a34'));
    }
    return P;
  }
  /* 생일 케이크 상 — 생일날 (같은 바닥 자리) */
  function cake(colors) {
    var x = FLOOR_AT[0], z = FLOOR_AT[2], P = [];
    P.push(cy([0.26, 0.3, 8], [x, 0.15, z], '#a98552'));
    P.push(cy([0.28, 0.03, 8], [x, 0.315, z], '#e6d6c2'));
    P.push(cy([0.18, 0.05, 10], [x, 0.35, z], '#d8b9a0'));
    P.push(cy([0.16, 0.12, 10], [x, 0.41, z], '#f0dcc0'));
    P.push(cy([0.16, 0.03, 10], [x, 0.475, z], '#e79ab0'));
    [[-0.08, -0.03], [0.08, -0.02], [0, 0.07]].forEach(function (q) {
      P.push(bx([0.03, 0.12, 0.03], [x + q[0], 0.55, z + q[1]], '#f4f0e6'));
      P.push(bx([0.035, 0.035, 0.035], [x + q[0], 0.63, z + q[1]], '#f2c14e'));
    });
    P.push(bx([0.22, 0.16, 0.22], [x + 0.42, 0.08, z + 0.1], colors.a));
    P.push(bx([0.14, 0.1, 0.14], [x + 0.46, 0.05, z - 0.22], colors.b));
    return P;
  }

  /* ── 여덟 마을 이웃의 생일 (철마다 두 명 · 2월 29일 없음 · 해마다 반복) ── */
  var NPC_BDAYS = [
    { id: 'clothes', name: '시침', md: '03-18', season: 'spring', note: '새 원단 재단하는 날' },
    { id: 'sleep-1', name: '토리', md: '05-09', season: 'spring', note: '우체통에 꽃이 꽂히는 날' },
    { id: 'stylist', name: '소라', md: '06-22', season: 'summer', note: '새 물감 병을 여는 날' },
    { id: 'sleep-4', name: '뱃고동', md: '08-14', season: 'summer', note: '부두에 새 밧줄 감는 날' },
    { id: 'goods', name: '모아', md: '09-24', season: 'autumn', note: '장부에 별표를 적는 날' },
    { id: 'sleep-2', name: '소금', md: '11-08', season: 'autumn', note: '공방에 나무 향이 도는 날' },
    { id: 'cafe', name: '느루', md: '12-16', season: 'winter', note: '창가 찻잔이 먼저 데워지는 날' },
    { id: 'sleep-3', name: '몽돌', md: '01-27', season: 'winter', note: '바닷가 흰 돌을 모으는 날' }
  ];
  var MARKET = {
    name: '일요일 바닷가 장터',
    note: '매주 일요일 · 텃밭 작물 출하 시 조개 +1 보너스'
  };

  function npcBirthdayOf(day) {
    if (!good(day)) return null;
    var md = mdOf(day), hit = null;
    NPC_BDAYS.forEach(function (b) { if (b.md === md) hit = b; });
    return hit ? { id: hit.id, name: hit.name, md: hit.md, season: hit.season, note: hit.note, day: day } : null;
  }
  /* 1970-01-01 = 목요일(4). ((dayNo + 4) % 7 + 7) % 7 === 0 이면 일요일 */
  function weekdayOf(day) {
    if (!good(day)) return -1;
    return (((dayNo(day) + 4) % 7) + 7) % 7;
  }
  function sundayMarket(day) {
    if (!good(day)) return null;
    if (weekdayOf(day) !== 0) return null;
    return { day: day, name: MARKET.name, note: MARKET.note, bonusShell: 1 };
  }
  /* 지금 철의 마을 달력 (축제 · 이웃 생일 · 문어 생일 · 다음 일요일 장터 — 날짜순 정렬) */
  function calendarFor(S, day) {
    var d = now(day), s = seasonOf(d);
    if (!s) return null;
    var todayN = dayNo(d), items = [];
    /* 1. 이번 철 축제 */
    var f = festivalOf(d);
    if (f) {
      var fd = dayNo(f.day) - todayN;
      items.push({ kind: 'festival', key: f.key, day: f.day, md: f.md, diff: fd, name: f.name, sub: f.keep.name + ' 기념품' });
    }
    /* 2. 이번 철 이웃 생일 */
    NPC_BDAYS.forEach(function (b) {
      if (b.season !== s.key) return;
      var m = +b.md.slice(0, 2), dd = +b.md.slice(3);
      var yr = s.key === 'winter' ? (m === 12 ? s.year : s.year + 1) : s.year;
      var full = mk(yr, m, dd);
      items.push({ kind: 'npc_bday', id: b.id, day: full, md: b.md, diff: dayNo(full) - todayN, name: b.name + ' 생일', sub: b.note });
    });
    /* 3. 문어 생일 (이번 철 안에 있으면 포함) */
    var bd = bdOf(S, d);
    if (bd && bd.on) {
      var bdS = seasonOf(bd.on);
      if (bdS && bdS.key === s.key) {
        items.push({ kind: 'oct_bday', day: bd.on, md: mdOf(bd.on), diff: dayNo(bd.on) - todayN, name: '문어 생일', sub: '케이크와 생일 엽서' });
      }
    }
    /* 4. 가장 가까운 일요일 장터 (오늘이 일요일이면 오늘, 아니면 다가오는 일요일) */
    var wd = weekdayOf(d);
    var toSun = wd === 0 ? 0 : (7 - wd);
    var sunDay = shift(d, toSun);
    items.push({ kind: 'market', day: sunDay, md: mdOf(sunDay), diff: toSun, name: MARKET.name, sub: MARKET.note });

    items.sort(function (a, b2) { return dayNo(a.day) - dayNo(b2.day); });
    return {
      day: d, season: s,
      todayFestival: eventOf(d),
      todayNpcBday: npcBirthdayOf(d),
      todayMarket: sundayMarket(d),
      todayOctBday: bd && bd.open ? bd : null,
      items: items
    };
  }

  /* 그날의 연출 — { key, season, festival, birthday, parts } */
  function scene(S, today) {
    var d = now(today), s = seasonOf(d); if (!s) return null;
    var ev = eventOf(d), bd = bdOf(S, d), colors = COLOR[s.key];
    var key = bd && bd.days >= 0 && bd.days < BIRTHDAY.days ? 'bd' : ev ? 'f:' + ev.id : 's:' + s.id;
    var parts = garland(colors);
    if (ev) { parts = parts.concat(banner(colors), grow(floorProp(ev.key, colors), FLOOR_K)); }
    else if (bd && bd.days >= 0 && bd.days < BIRTHDAY.days) parts = parts.concat(grow(cake(colors), FLOOR_K));
    return { key: key, season: s, festival: ev, birthday: bd, colors: colors, parts: parts, at: FLOOR_AT };
  }

  return {
    SEASONS: SEASONS, CAL: CAL, COLOR: COLOR, TEXT: TEXT, BIRTHDAY: BIRTHDAY, FLOOR_AT: FLOOR_AT,
    NPC_BDAYS: NPC_BDAYS, MARKET: MARKET,
    leap: leap, valid: valid, good: good, dayNo: dayNo, shift: shift, mdOf: mdOf, weekdayOf: weekdayOf,
    seasonOf: seasonOf, eventOf: eventOf, festivalOf: festivalOf,
    npcBirthdayOf: npcBirthdayOf, sundayMarket: sundayMarket, calendarFor: calendarFor,
    bornDay: bornDay, bdOn: bdOn, bdOf: bdOf,
    normalize: normalize, book: book, stamp: stamp,
    pending: pending, claim: claim, keeps: keeps,
    giftState: giftState, gift: gift, letters: letters,
    announce: announce, scene: scene,
    setToday: setToday, clearToday: clearToday, now: now
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FESTIVAL;
