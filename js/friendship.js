/* js/friendship.js — 마을 이웃과의 사이 (12-12 v0 · docs/FRIENDSHIP.md). 전역 FRIENDSHIP, DOM 없음 (node 로 돈다 — tools/test-friendship.js).
 *
 * 여덟 이웃 (가게 셋 · 집에 사는 넷 · 미용사) 과 쌓이는 '사이' 를 세는 장부다. 마음이 아니라 **한 일** 만 센다:
 *   말 걸기 (그 이웃에게, 하루 한 번 +1) · 선물 (하루 한 번, 무엇을 주었나로 +1~+4) · 오늘의 부탁 (들어주면 +2).
 *   사이는 다섯 칸: 낯섦 → 인사하는 사이 → 아는 사이 → 단짝 → 오랜 이웃.
 *   칸이 오르면 그 이웃이 docs/NPC_BIBLE.md 4절의 '친밀도 씨앗' 줄을 말하고 (아는 사이 · 단짝),
 *   아는 사이 · 오랜 이웃에서 편지 한 통씩을 보낸다 (편지함은 살림 › 이웃 수첩).
 * 씨앗 3 (고리) 은 다른 이웃의 장면 · 겉모습까지 바뀌는 물결이라 v0 에서는 넣지 않는다 (docs/FRIENDSHIP.md 2절).
 *
 * 규칙: 시계 · 난수 · DOM 을 부르지 않는다 (날짜 · 저장 · 지금 할 수 있는 일은 밖에서 받는다).
 *   대사 · 편지도 docs/NPC.md 의 규칙을 그대로 지킨다 — 풍선 하나 28자까지 · 마음 · 바람 · 몸 상태 낱말 없음 ·
 *   재촉 없음 · 이모지 · 물음표 · 느낌표 없음 (tools/test-friendship.js 가 tools/test-brain.js 의 CLAIM_RX · TAP_BAN 을 그대로 건다).
 *
 * 저장: S.user.story.friends (docs/NPC_BIBLE.md '저장은 S.user.story 아래' 그대로 · 모르는 칸은 그대로 둔다)
 *   { v, at, n: { 이웃 id: { p, talk, gift, gk, shown: { 기념품 id: 날 } } },
 *     let: [{ id, key, day, read }], fav: { day, id, got }, act: { day, n: { 말걸기: 수 }, who: { talk: [id…] } } }
 */
var FRIENDSHIP = (function () {
  'use strict';

  var IDS = ['clothes', 'goods', 'cafe', 'sleep-1', 'sleep-2', 'sleep-3', 'sleep-4', 'stylist'];
  /* 사이의 다섯 칸 (점수 문턱). 점수는 줄지 않는다 */
  var STAGES = [
    { at: 0, name: '낯섦' },
    { at: 3, name: '인사하는 사이' },
    { at: 9, name: '아는 사이' },
    { at: 18, name: '단짝' },
    { at: 30, name: '오랜 이웃' }
  ];
  /* 선물: 무엇을 주나 (need = 드는 수) · 사이 (p) · 좋아하는 것 하나는 +1 (한 번에 4 까지) */
  var GIFT = {
    seed: { name: '씨앗', need: 1, p: 2 },
    dye: { name: '염료', need: 1, p: 2 },
    shell: { name: '조개', need: 3, p: 2 },
    dish: { name: '요리', need: 1, p: 3 },
    souvenir: { name: '기념품', need: 1, p: 1 },
    catch: { name: '잡은 것', need: 1, p: 2 }   /* 12-14 동숲식 2단계: 낚시 · 곤충 · 열매 (js/gathering.js) */
  };
  /* 성격마다 받는 것 하나 (docs/NPC_BIBLE.md 4절의 일 · 버릇에서) */
  var LIKE = { clothes: 'dye', goods: 'seed', cafe: 'dish', 'sleep-1': 'souvenir', 'sleep-2': 'shell', 'sleep-3': 'dye', 'sleep-4': 'dish', stylist: 'dye' };
  var POINT_MAX = 4;   /* 선물 한 번에 오르는 사이 (좋아하는 것 +1 포함) */
  var ACTS = ['talk', 'gift', 'run', 'water', 'beach', 'read', 'catch'];   /* 12-14: catch = 채집 (잡은 것) — 오늘의 부탁 하나가 이것을 부른다 */

  /* 오늘의 부탁 — 이웃마다 제 일 하나 (하루에 한 이웃만 부탁한다: 날짜로 차례가 돈다). 지금 할 수 있는 일만 골라 준다.
     line = 이웃이 하는 말 (부탁). reward = 받는 조개. p = 오르는 사이 */
  var FAV = {
    clothes: { act: 'gift', need: 1, reward: 2, p: 2, line: [['흠. 이웃에게 줄 것을 하나 골라라.', '값은 내가 매긴다.']] },
    goods: { act: 'catch', need: 1, reward: 2, p: 2, line: [['잡은 것 하나, 하나.', '물고기든 벌레든, 세어서 들고 와.']] },   /* 12-14: 채집한 것 하나 (부두 · 숲길 · 광장) */
    cafe: { act: 'water', need: 1, reward: 2, p: 2, line: [['밭에 물 한 번…', '잔 데우듯 부어도 되고.']] },
    'sleep-1': { act: 'read', need: 1, reward: 2, p: 2, line: [['있잖아, 편지 한 통 읽어 줘.', '날라 온 편지래.']] },
    'sleep-2': { act: 'run', need: 1, reward: 2, p: 2, line: [['달리기 한 판 해 줘.', '발소리로 알 수 있어. 툭.']] },
    'sleep-3': { act: 'beach', need: 1, reward: 2, p: 2, line: [['바닷가. 돌 하나.', '흰색, 회색.']] },
    'sleep-4': { act: 'talk', need: 2, reward: 2, p: 2, line: [['어이. 이웃 둘에게 말 걸어 둬.', '목소리 크기는 나만 하지.']] },
    stylist: { act: 'talk', need: 2, reward: 2, p: 2, line: [['이웃 둘에게 말 걸고 와.', '듣고, 세고, 끝.']] }
  };
  /* 칸이 오를 때 하는 말 — docs/NPC_BIBLE.md 4절 '친밀도 씨앗' 1 · 2 그대로 (지어내지 않는다) */
  var SEEDS = {
    clothes: {
      2: [['치수는 다리로 잰다.', '왼쪽 앞다리가 한 푼 정확하다.']],
      3: [['내 머리 둘레는 못 잰다.', '둥글어서 줄자가 미끄러진다.'], ['실 색은 골라 놨다.', '치수 한 칸만 비었다.']]
    },
    goods: {
      2: [['문어 심장은 셋.', '세어 봤어. 셋 맞아 맞아.']],
      3: [['밤엔 지붕에서 별을 세.', '그땐 말도 한 번씩.'], ['하늘을 스물네 칸으로 나눴어.', '열한 칸 셌어 셌어.']]
    },
    cafe: {
      2: [['맛은 빨판으로 보는데…', '국자는 벽에 걸어만 두고.']],
      3: [['잔걸이 끝 고리는 늘 비었는데…'], ['새벽엔… 마을에서 내가 제일 먼저 깨고.']]
    },
    'sleep-1': {
      2: [['있잖아, 시침이 드문 말을 했대.', '손댈 데가 없다, 그랬대.']],
      3: [['내 앞으로 온 편지는 아직 없대.', '우체통은 문 옆에 달았어.'], ['있잖아, 마을 길은 내가 다 날랐대.', '남의 집 문은 아직도 연대.']]
    },
    'sleep-2': {
      2: [['두드렸어. 빈 데는 통. 찬 데는 툭.']],
      3: [['토리 벤치 셋째 판자, 밤에 갈았어.', '토리한텐 말 안 했어. 툭.'], ['모서리 열여섯. 아직 안 둥글어. 쿵.']]
    },
    'sleep-3': {
      2: [['회색, 줄무늬. 콩알 크기.']],
      3: [['이 돌, 물에 넣으면 줄이 떠.', '바다가 백 년쯤 굴린 결이야.'], ['소라네 병 이름. 내 돌 이름.']]
    },
    'sleep-4': {
      2: [['어이. 내 피는 파랗지.', '바다만큼 파랗지.']],
      3: [['사실 이 만 밖으론 안 나가 봤지.', '얘기는 배 묶으며 들은 거지.'], ['새벽마다 기둥 옆에 데운 잔이 있지.', '내 매듭 보러 온 손님 거지.']]
    },
    stylist: {
      2: [['다리 끝 봐. 새 병 열고, 칠하고, 끝.']],
      3: [['빗 꽂는 차례는 날마다 바꿔.', '뽑고, 꽂고, 또 뽑아. 끝이 안 나.'], ['빗마다 이름 있어. 이건 번개.', '한 번 빗고, 끝.']]
    }
  };
  /* 문어가 보내는 편지 — 아는 사이 (at 2) 에 첫 통, 오랜 이웃 (at 4) 에 둘째 통. 말투는 그 이웃의 것 그대로 */
  var LETTERS = {
    clothes: [
      { key: 'first', at: 2, lines: ['흠. 편지라니 이 가게에 처음 온 종이다.', '네 옷 치수는 표에 적어 두었다.', '어깨 한 자, 소매 아홉 치다.', '재단은 두 번 잰다. 손님이 아니라도 잰다.'] },
      { key: 'close', at: 4, lines: ['밤에 혼자 실밥을 뗐다.', '네가 입어 본 옷은 다 마네킹에 돌려입혔다.', '베레는 아직 시침질이다.', '치수 한 칸은 아직 비어 있다.'] }
    ],
    goods: [
      { key: 'first', at: 2, lines: ['장부에 한 줄 적었어 적었어.', '네가 온 날, 손님 하나.', '동그라미 하나, 하나.', '연필은 머리 위에 있어 있어.'] },
      { key: 'close', at: 4, lines: ['스물네 칸, 다 셌어 다 셌어.', '맨 끝 칸은 네 이름 칸이야.', '이름은 두 번 적었어.', '안 적는 잔이 하나 있어.', '그것만 안 적어 안 적어.'] }
    ],
    cafe: [
      { key: 'first', at: 2, lines: ['편지를 썼는데… 한 철에 반 장 걸렸고.', '네 잔은 데워 뒀어.', '식으면 다시 데우면 되고.', '구름 공책 서른두 쪽은… 네가 앉은 날 구름이고.'] },
      { key: 'close', at: 4, lines: ['잔걸이 끝 고리… 이제 안 비었어.', '소금이 깎은 잔인데, 네모고.', '김은 잘 나고.', '새벽에 부두 기둥 옆에 두고 왔어…', '누구 건지는 말 안 해.'] }
    ],
    'sleep-1': [
      { key: 'first', at: 2, lines: ['있잖아, 내 우체통에 한 통 있었대.', '아, 그건 네 편지야.', '읽고 또 읽었대.', '소식지 다음 장에 네 이름 쓸 거래.', '그건 내 얘기야.'] },
      { key: 'close', at: 4, lines: ['있잖아, 문 옆 우체통이 이제 안 비었대.', '마을 길은 다 날랐대.', '남의 집 문은 아직도 열어 둬.', '네 소식은 내가 제일 먼저 맞을 거래.'] }
    ],
    'sleep-2': [
      { key: 'first', at: 2, lines: ['우체통 고쳤어. 문 옆 거. 툭.', '경첩에 기름 쳤어. 소리 안 나. 통.', '네 이름은 판자에 못 박았어. 툭.'] },
      { key: 'close', at: 4, lines: ['식탁 모서리 여덟에서 멈췄어. 쿵.', '몽돌 돌을 대고 그렸어. 아직 안 둥글어.', '네가 앉을 자리는 깎아 뒀어. 툭.'] }
    ],
    'sleep-3': [
      { key: 'first', at: 2, lines: ['창턱. 돌 한 줄.', '회색, 흰색, 줄무늬. 네 자리, 맨 끝.', '발. 네 발. 이제 알아.'] },
      { key: 'close', at: 4, lines: ['파랑 자리. 아직 빈칸.', '그물에 걸린 유리. 맨 앞에 설 거야.', '너. 흰 돌. 하나 줄 거야. 손 펴.'] }
    ],
    'sleep-4': [
      { key: 'first', at: 2, lines: ['어이. 이 편지, 산만 한 배로 날랐지.', '매듭은 다 짓지. 리본만 못 묶지.', '네 가방끈은 내가 묶었지. 안 풀리지.'] },
      { key: 'close', at: 4, lines: ['어이. 만 밖으론 안 나가 봤지.', '그 얘기는 배 묶으며 들은 거지.', '광장만 한 그물, 절반 넘었지.', '네 몫 매듭 하나 남겨 뒀지.'] }
    ],
    stylist: [
      { key: 'first', at: 2, lines: ['편지. 한 번 읽고, 접고, 끝.', '네 머리 색, 병에 적어 뒀어.', '빗 셋 차례, 아직 못 정했어. 끝.'] },
      { key: 'close', at: 4, lines: ['빗 차례, 정했어. 넷째. 끝.', '미역 땋아서 머리에 둘렀어.', '문어 머리 첫 작품. 끝.', '네 머리도 땋을게. 앉아. 가만.'] }
    ]
  };
  /* 선물 반응 — 그 이웃의 말투 (like = 좋아하는 것 · plain = 그 밖) */
  var GIFT_LINE = {
    clothes: { like: [['흠. 색이 반 푼 안 틀린다.', '받았다. 실에 감는다.']], plain: [['흠. 받았다. 선반에 놓는다.', '자리는 정해 뒀다.']] },
    goods: { like: [['씨앗 하나, 하나.', '받았어 받았어. 장부에 한 줄.']], plain: [['받았어 받았어.', '세어서 넣어 뒀어. 하나.']] },
    cafe: { like: [['이걸… 잔 옆에 놓아도 되고.']], plain: [['받았어…', '자리는 여기, 창가 쪽이고.']] },
    'sleep-1': { like: [['있잖아, 먼 데서 온 거래.', '내 우체통에 넣어도 돼.']], plain: [['있잖아, 받았대.', '아, 내가 받은 거야.']] },
    'sleep-2': { like: [['조개 받았어.', '판자에 붙일 수 있어. 툭.']], plain: [['받았어. 자리에 놓았어. 툭.']] },
    'sleep-3': { like: [['색. 새 색.', '창턱 맨 끝.']], plain: [['받았어. 돌 옆. 새 자리.']] },
    'sleep-4': { like: [['어이, 이건 산만 한 접시지.', '다 먹을 수 있지.']], plain: [['어이. 받았지.', '밧줄 옆에 두지.']] },
    stylist: { like: [['색. 병에 붙일게.', '이름은 몽돌 거로. 끝.']], plain: [['받았어. 선반에 둘게. 끝.']] }
  };

  var TEXT = {
    head: '이웃',
    open: '이웃 수첩',
    note: '말을 걸고 선물을 나누면 사이가 깊어져. 하루에 한 번씩.',
    quiet: '아직 인사만 하는 사이야.',
    favHead: '오늘의 부탁',
    favDone: '부탁을 들어줬어',
    favReward: function (n) { return '조개 ' + n + ' 받기'; },
    favClaim: '답례 받기',
    favWhy: '부탁은 이웃이 하나씩 돌아가며 해.',
    points: function (p, next) { return next == null ? '사이 ' + p : '사이 ' + p + ' · 다음 칸까지 ' + next; },
    talked: '말 걸었어',
    talkNone: '말 안 걸었어',
    giftDone: '선물했어',
    giftNone: '선물 전',
    giftHead: '선물',
    giftAsk: function (nm, what) { return nm + '에게 ' + what + ' 선물할까?'; },
    giftYes: '선물하기',
    giftNo: '그만',
    giftNoneHave: '선물할 것이 없어. 씨앗 · 염료 · 조개 · 식탁 요리 · 기념품이 있어야 해.',
    lettersHead: '편지',
    letterNone: '아직 온 편지가 없어.',
    letterNew: '새 편지',
    unread: function (n) { return '새 편지 ' + n + '통'; }
  };

  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function day(x) { return typeof x === 'string' ? x : ''; }

  function stageAt(p) {   /* p 점 → 칸 (idx) */
    var p0 = Math.max(0, p | 0), i = STAGES.length - 1;
    for (; i > 0; i--) if (p0 >= STAGES[i].at) return i;
    return 0;
  }
  function stageInfo(p) {
    var i = stageAt(p), next = i + 1 < STAGES.length ? STAGES[i + 1] : null;
    return { idx: i, name: STAGES[i].name, at: STAGES[i].at, nextAt: next ? next.at : null, next: next ? next.name : null, left: next ? next.at - Math.max(0, p | 0) : 0 };
  }
  /* 이름표는 NPC 명단에서 (없으면 id) — 화면에 '이름' 만 쓴다 */
  function who(id) {
    var N = typeof NPC !== 'undefined' ? NPC : (typeof global !== 'undefined' ? global.NPC : null);
    if (N && N.roster && N.roster[id]) return N.roster[id];
    return null;
  }
  function nameOf(id) { var r = who(id); return r ? r.name : id; }
  function tagOf(id) { return nameOf(id) + ' · 대본'; }

  /* ── 저장 ── */
  /* 제자리에서 채운다 (이웃 칸은 같은 객체를 고쳐 쓴다 — 부르는 쪽이 쥔 칸이 사라지지 않게). 모르는 칸은 그대로 */
  function normalize(S) {
    if (!S) return null;
    if (!isObj(S.user)) S.user = {};
    if (!isObj(S.user.story)) S.user.story = {};
    var st = S.user.story, f = isObj(st.friends) ? st.friends : (st.friends = {});
    if (typeof f.v !== 'number') f.v = 1;
    if (typeof f.at !== 'string') f.at = '';
    if (!isObj(f.n)) f.n = {};
    if (!Array.isArray(f.let)) f.let = [];
    f.let = f.let.filter(function (x) { return isObj(x) && typeof x.id === 'string' && IDS.indexOf(x.id) >= 0 && typeof x.key === 'string' && !!x.key; });
    IDS.forEach(function (id) {
      var r = isObj(f.n[id]) ? f.n[id] : (f.n[id] = {});
      r.p = Math.max(0, r.p | 0);
      if (typeof r.talk !== 'string') r.talk = '';
      if (typeof r.gift !== 'string') r.gift = '';
      if (typeof r.gk !== 'string') r.gk = '';
      if (!isObj(r.shown)) r.shown = {};
    });
    Object.keys(f.n).forEach(function (id) { if (IDS.indexOf(id) < 0 && !isObj(f.n[id])) delete f.n[id]; });   /* 모르는 이웃 칸은 두되 깨진 것만 지운다 */
    if (f.fav !== null && f.fav !== undefined && (!isObj(f.fav) || IDS.indexOf(f.fav.id) < 0 || ACTS.indexOf(f.fav.act) < 0)) f.fav = null;
    if (f.fav === undefined) f.fav = null;
    if (f.act !== null && f.act !== undefined && !isObj(f.act)) f.act = null;
    if (isObj(f.act)) { if (!isObj(f.act.n)) f.act.n = {}; if (!isObj(f.act.who)) f.act.who = {}; }
    return f;
  }
  function book(S) { return normalize(S); }
  function rec(S, id) { var b = book(S); return b.n[id] || (b.n[id] = { p: 0, talk: '', gift: '', gk: '', shown: {} }); }

  /* 하루 칸 (act) — 날이 바뀌면 비운다 */
  function acts(S, today) {
    var b = book(S);
    if (!b.act || b.act.day !== today) b.act = { day: today, n: {}, who: { talk: [] } };
    if (!isObj(b.act.n)) b.act.n = {};
    if (!isObj(b.act.who)) b.act.who = {};
    if (!Array.isArray(b.act.who.talk)) b.act.who.talk = [];
    return b.act;
  }
  function have(S, act, today) {
    var b = book(S), a = b.act && b.act.day === today ? b.act : null;
    if (!a) return 0;
    if (act === 'talk') return Array.isArray(a.who.talk) ? a.who.talk.length : 0;
    return a.n[act] | 0;
  }

  /* ── 사이 오르기 ── */
  function lettersAt(id, stage) {   /* 그 칸에서 보내는 편지 (없으면 null) */
    var list = LETTERS[id] || [], out = null;
    list.forEach(function (L) { if (L.at === stage) out = L; });
    return out;
  }
  function hasLetter(b, id, key) {
    return b.let.some(function (x) { return x.id === id && x.key === key; });
  }
  function deliver(b, id, stage, today) {   /* 그 칸의 편지를 아직 안 받았으면 더한다 */
    var L = lettersAt(id, stage); if (!L || hasLetter(b, id, L.key)) return null;
    var row = { id: id, key: L.key, day: today, read: false };
    b.let.push(row); return row;
  }
  /* 점수 더하기 → { p, stageUp: [칸…], line: [풍선…] | null, letters: [편지…] } */
  function add(S, id, n, today) {
    var b = book(S), r = rec(S, id), before = stageAt(r.p);
    r.p = Math.max(0, r.p | 0) + Math.max(0, n | 0);
    var after = stageAt(r.p), ups = [], lines = [], letters = [], i;
    for (i = before + 1; i <= after; i++) ups.push(i);
    /* 한 번에 두 칸 넘게 올라도 말은 마지막 칸 것 하나만 (목소리가 겹치지 않게) */
    if (ups.length) {
      var top = ups[ups.length - 1], seed = (SEEDS[id] || {})[top];
      if (seed && seed[0]) lines = seed[(hash(today + id + top) % seed.length)].slice();
    }
    ups.forEach(function (st) { var L = deliver(b, id, st, today); if (L) letters.push(L); });
    if (!b.at) b.at = today;
    return { id: id, p: r.p, added: Math.max(0, n | 0), from: before, to: after, stageUp: ups, line: lines.length ? lines : null, letters: letters };
  }

  /* 말 걸기 — 그 이웃에게 하루 한 번 +1. NPC.gate 에 막혀 아무 말도 안 나온 줄은 부르지 않는다 (부르는 쪽이 지킨다) */
  function talk(S, id, today) {
    if (IDS.indexOf(id) < 0) return null;
    var b = book(S), r = rec(S, id), a = acts(S, today);
    if (r.talk === today) return { id: id, already: true, added: 0, line: null, letters: [], stageUp: [], favor: null };
    r.talk = today;
    if (a.who.talk.indexOf(id) < 0) a.who.talk.push(id);
    var res = add(S, id, 1, today);
    res.already = false;
    res.favor = favCheck(S, 'talk', today);
    return res;
  }

  /* 선물: 무엇을 주나 · 그 이웃이 좋아하나 → 점수. 가진 것 빼기는 부르는 쪽 (이 파일은 세기만 한다) */
  function giftPoint(id, kind) {
    var g = GIFT[kind]; if (!g) return 0;
    var like = LIKE[id] === kind;
    return Math.min(POINT_MAX, g.p + (like ? 1 : 0));
  }
  function gift(S, id, kind, info, today) {
    if (IDS.indexOf(id) < 0 || !GIFT[kind]) return { ok: false, why: 'kind' };
    info = isObj(info) ? info : {};
    var b = book(S), r = rec(S, id);
    if (r.gift === today) return { ok: false, why: 'day' };
    if (kind === 'souvenir' && info.id && r.shown[info.id]) return { ok: false, why: 'shown' };
    r.gift = today; r.gk = kind;
    if (kind === 'souvenir' && info.id && typeof info.id === 'string') r.shown[info.id] = today;
    acts(S, today).n.gift = (acts(S, today).n.gift | 0) + 1;
    var like = LIKE[id] === kind, line = like ? GIFT_LINE[id].like[0] : GIFT_LINE[id].plain[0];
    var res = add(S, id, giftPoint(id, kind), today);
    res.ok = true; res.like = like; res.giftLine = line.slice(); res.what = info.name || GIFT[kind].name;
    res.favor = favCheck(S, 'gift', today);
    return res;
  }

  /* ── 오늘의 부탁 ── */
  function favCan(id, can) {
    var f = FAV[id]; if (!f) return false;
    return !can || can[f.act] !== false;
  }
  /* 오늘의 부탁 (하루 하나 · 할 수 있는 이웃 가운데서 날짜로 돈다). 오늘 것이 이미 있으면 그대로 — 보상은 [받기] (claim) */
  function fav(S, today, can) {
    var b = book(S);
    if (b.fav && b.fav.day === today && IDS.indexOf(b.fav.id) >= 0) return favView(S, b.fav, today);
    var pool = IDS.filter(function (id) { return favCan(id, can); });
    if (!pool.length) { b.fav = null; return null; }
    var pick = pool[hash('fav|' + today) % pool.length], f = FAV[pick];
    b.fav = { day: today, id: pick, act: f.act, need: f.need, paid: false };
    return favView(S, b.fav, today);
  }
  function favView(S, f, today) {
    var spec = FAV[f.id] || {}, have0 = have(S, f.act, today), need = f.need || spec.need || 1;
    return { id: f.id, name: nameOf(f.id), act: f.act || spec.act, need: need, have: Math.min(have0, need), done: !!f.done || have0 >= need, paid: !!f.paid, reward: spec.reward | 0, p: spec.p | 0, line: (spec.line && spec.line[0] ? spec.line[0] : []) };
  }
  /* 한 일을 오늘 장부에 적고, 부탁이 방금 끝났으면 done (보상은 claim) */
  function favCheck(S, act, today) {
    var b = book(S), f = b.fav;
    if (!f || f.day !== today || f.paid) return null;
    var spec = FAV[f.id]; if (!spec || f.act !== act) return null;
    if (have(S, act, today) < (f.need || spec.need || 1)) return null;
    if (f.done) return null;
    f.done = true;
    return { id: f.id, name: nameOf(f.id), reward: spec.reward | 0, p: spec.p | 0 };
  }
  /* 부탁의 답례 — 조개 · 사이 · 그 이웃의 말 · 편지. 두 번 눌러도 한 번 */
  function claim(S, today) {
    var b = book(S), f = b.fav;
    if (!f || f.day !== today || f.paid || !f.done) return { ok: false };
    var spec = FAV[f.id]; if (!spec) return { ok: false };
    f.paid = true;
    var r = add(S, f.id, spec.p || 2, today);
    return { ok: true, id: f.id, name: nameOf(f.id), shells: spec.reward | 0, p: r.added, line: r.line, letters: r.letters };
  }
  /* 한 일 하나를 적는다 (말 걸기 · 선물은 talk · gift 가 스스로 적는다 — 달리기 · 물 주기 · 조개 줍기 · 편지 읽기) */
  function mark(S, act, today, id) {
    if (ACTS.indexOf(act) < 0) return { favors: null };
    var a = acts(S, today);
    if (act === 'talk') { if (id && a.who.talk.indexOf(id) < 0) a.who.talk.push(id); }
    else a.n[act] = (a.n[act] | 0) + 1;
    return { favors: favCheck(S, act, today) };
  }

  /* ── 편지 ── */
  function lettersOf(S, id) {
    var b = book(S), list = LETTERS[id] || [], out = [];
    list.forEach(function (L) {
      var got = null;
      b.let.forEach(function (x) { if (x.id === id && x.key === L.key) got = x; });
      if (got) out.push({ id: id, key: L.key, day: got.day, read: !!got.read, lines: L.lines.slice(), n: out.length + 1 });
    });
    return out;
  }
  function unread(S, id) {
    var all = lettersOf(S, id), n = 0;
    all.forEach(function (x) { if (!x.read) n++; });
    return n;
  }
  function unreadAll(S) { var n = 0; IDS.forEach(function (id) { n += unread(S, id); }); return n; }
  function read(S, id, key, today) {
    var b = book(S), row = null;
    b.let.forEach(function (x) { if (x.id === id && x.key === key) row = x; });
    if (!row) return null;
    row.read = true;
    var L = null; (LETTERS[id] || []).forEach(function (x) { if (x.key === key) L = x; });
    if (!L) return null;
    return { id: id, key: key, day: row.day, read: true, lines: L.lines.slice() };
  }

  /* ── 화면용 ── */
  function view(S, today) {
    var b = book(S), out = [];
    IDS.forEach(function (id) {
      var r = b.n[id] || { p: 0 }, st = stageInfo(r.p);
      out.push({ id: id, name: nameOf(id), p: r.p, stage: st.idx, stageName: st.name, next: st.next, left: st.left, nextAt: st.nextAt,
        talked: r.talk === today, gifted: r.gift === today, unread: unread(S, id), like: LIKE[id], likeName: GIFT[LIKE[id]].name });
    });
    return out;
  }
  function summary(S) {
    var b = book(S), deep = 0, p = 0;
    IDS.forEach(function (id) { var r = b.n[id] || {}; if ((r.p | 0) >= STAGES[2].at) deep++; p += Math.max(0, r.p | 0); });
    return { deep: deep, unread: unreadAll(S), points: p };
  }
  function giftList(S, id, inv) {   /* 지금 이 이웃에게 줄 수 있는 것 (가진 것을 밖에서 받는다: shells · seeds · dyes · dish · souvenirs) */
    inv = isObj(inv) ? inv : {};
    var r = rec(S, id), out = [];
    if ((inv.seeds | 0) > 0) out.push({ kind: 'seed', label: '씨앗 1', have: inv.seeds | 0, p: giftPoint(id, 'seed') });
    var dyes = isObj(inv.dyes) ? inv.dyes : {};
    Object.keys(dyes).forEach(function (c) { if ((dyes[c] | 0) > 0) out.push({ kind: 'dye', color: c, name: (inv.dyeNames && inv.dyeNames[c]) || c, label: ((inv.dyeNames && inv.dyeNames[c]) || c) + ' 염료 1', have: dyes[c] | 0, p: giftPoint(id, 'dye') }); });
    if ((inv.shells | 0) >= GIFT.shell.need) out.push({ kind: 'shell', label: '조개 3', have: inv.shells | 0, p: giftPoint(id, 'shell') });
    (Array.isArray(inv.catches) ? inv.catches : []).forEach(function (c) {   /* 12-14: 채집한 것 (물고기 · 곤충 · 열매) — 하나씩 */
      if (!c || !c.id || !(c.n | 0)) return;
      out.push({ kind: 'catch', id: c.id, name: c.name || c.id, label: (c.name || c.id) + ' 1', have: c.n | 0, p: giftPoint(id, 'catch') });
    });
    if (inv.dish && inv.dish.name) out.push({ kind: 'dish', label: inv.dish.name, have: 1, p: giftPoint(id, 'dish'), id: inv.dish.id });
    (Array.isArray(inv.souvenirs) ? inv.souvenirs : []).forEach(function (s) {
      if (!s || !s.id || r.shown[s.id]) return;
      out.push({ kind: 'souvenir', id: s.id, name: s.name || s.id, label: (s.name || s.id) + ' 보여 주기', have: 1, p: giftPoint(id, 'souvenir') });
    });
    return out;
  }
  function giftCap(S, id) { return rec(S, id).gk || ''; }
  /* 12-13 (트랙2): 사이가 깊어지면 말 걸기에 그 이웃의 '친밀도 씨앗' 줄이 섞인다 — 지금 칸까지 열린 씨앗 줄 전부.
     씨앗 줄은 docs/NPC_BIBLE.md 4절 그대로라 지어낸 말이 아니고, 칸이 오를 때 한 번만 말하던 걸 말 걸기에서 다시 말할 수 있게 한다 (말풀이 5줄 → 8줄) */
  function seedsFor(id, stage) {
    var out = [], s = SEEDS[id];
    if (!s) return out;
    var st = typeof stage === 'number' ? stage : 0;
    [2, 3].forEach(function (k) { if (st >= k && Array.isArray(s[k])) s[k].forEach(function (v) { out.push(v.slice()); }); });
    return out;
  }
  /* 12-13 (트랙2): 오늘의 부탁을 말 걸기에서 — 그 이웃이 오늘 부탁한 이웃이고 아직 답례 전이면 부탁을 꺼낸다.
     { kind: 'ask', line } = 아직 안 함 (이웃이 부탁하는 말 그대로) · { kind: 'pay' } = 다 함 (받기는 claim — 앱이 부른다) · null = 할 말 없음 */
  function favTalk(S, id, today, can) {
    if (IDS.indexOf(id) < 0) return null;
    var f = fav(S, today, can);
    if (!f || f.id !== id || f.paid) return null;
    if (f.done) return { kind: 'pay', id: id, name: f.name, act: f.act, need: f.need, have: f.have, shells: f.reward | 0, p: f.p | 0 };
    return { kind: 'ask', id: id, name: f.name, act: f.act, need: f.need, have: f.have, shells: f.reward | 0, p: f.p | 0, line: f.line };
  }

  return {
    IDS: IDS, STAGES: STAGES, GIFT: GIFT, LIKE: LIKE, FAV: FAV, SEEDS: SEEDS, LETTERS: LETTERS, GIFT_LINE: GIFT_LINE, TEXT: TEXT, POINT_MAX: POINT_MAX, ACTS: ACTS,
    normalize: normalize, book: book, stageAt: stageAt, stageInfo: stageInfo, nameOf: nameOf, tagOf: tagOf, hash: hash,
    talk: talk, gift: gift, giftPoint: giftPoint, giftList: giftList, giftCap: giftCap,
    fav: fav, claim: claim, mark: mark, have: have, acts: acts, favTalk: favTalk, seedsFor: seedsFor,
    lettersOf: lettersOf, unread: unread, unreadAll: unreadAll, read: read,
    view: view, summary: summary, add: add
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FRIENDSHIP;
