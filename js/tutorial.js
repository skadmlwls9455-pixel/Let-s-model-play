(function (root, factory) {
  var mod = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = mod;
  if (root) root.TUTORIAL = mod;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';

  var VERSION = 1;
  var IDS = ['pet', 'walk', 'yard', 'meet', 'gather', 'shop', 'gift'];

  var STEPS = [
    {
      id: 'pet',
      title: '다락 문어와 인사',
      pill: '1/7 · 문어 쓰다듬기',
      hint: '다락에 있는 문어를 톡 건드려 첫 인사를 나눠 보자. 오른쪽 위 가방에서 살림과 기록도 열 수 있어. 보상: 조개 2개',
      where: '다락방',
      targetNpc: null,
      btnId: null,
      action: 'attic',
      reward: { shells: 2, seeds: 0, msg: '첫 인사 선물로 조개 2개를 얻었어' }
    },
    {
      id: 'walk',
      title: '첫 바깥 산책',
      pill: '2/7 · 첫 산책 보내기',
      hint: '오른쪽 아래 산책 갈래 단추를 누르면 문어가 밖을 둘러보고 이야기를 가져와. 기록은 가방 안 산책 일기에 남아. 보상: 조개 2개',
      where: '다락방',
      targetNpc: null,
      btnId: 'btn-go',
      action: 'walk',
      reward: { shells: 2, seeds: 0, msg: '첫 산책을 다녀와서 조개 2개를 얻었어' }
    },
    {
      id: 'yard',
      title: '마당과 마을로 나가기',
      pill: '3/7 · 마당 문 나가기',
      hint: '다락 뒷벽의 마당으로 문을 누르면 텃밭과 마을 길로 나갈 수 있어. 바깥에선 보드 단추나 R 키로 미끄러지듯 다닐 수 있어. 보상: 조개 2개',
      where: '다락방 뒷문',
      targetNpc: null,
      btnId: 'btn-yard',
      action: 'yard',
      reward: { shells: 2, seeds: 0, msg: '마당으로 나와 조개 2개를 얻었어' }
    },
    {
      id: 'meet',
      title: '마을 이웃 만나기',
      pill: '4/7 · 이웃 만나기',
      hint: '돌길을 따라 내려가 해변의 뱃고동이나 마을 이웃을 톡 눌러 인사해 보자. 보상: 조개 3개',
      where: '해변과 마을',
      targetNpc: 'sleep-4',
      btnId: null,
      action: 'beach',
      reward: { shells: 3, seeds: 0, msg: '마을 이웃과 첫 인사를 나눠 조개 3개를 얻었어' }
    },
    {
      id: 'gather',
      title: '자연 재료 채집하기',
      pill: '5/7 · 자연 재료 채집',
      hint: '숲길, 광장, 부두에서 반짝이는 자리를 톡 눌러 자연 재료를 하나 모아 보자. 보상: 조개 3개 · 씨앗 1개',
      where: '숲길 · 광장 · 부두',
      targetNpc: null,
      btnId: null,
      action: 'plaza',
      reward: { shells: 3, seeds: 1, msg: '첫 채집 선물로 조개 3개와 씨앗 1개를 얻었어' }
    },
    {
      id: 'shop',
      title: '가게와 카페 들르기',
      pill: '6/7 · 마을 가게 구경',
      hint: '옷가게, 잡화점, 카페, 미용실 중 한 곳에 들어가 마을 가게를 둘러보자. 보상: 조개 3개',
      where: '마을 거리',
      targetNpc: 'clothes',
      btnId: null,
      action: 'plaza',
      reward: { shells: 3, seeds: 0, msg: '마을 가게를 둘러봐서 조개 3개를 얻었어' }
    },
    {
      id: 'gift',
      title: '이웃에게 작은 선물',
      pill: '7/7 · 이웃 선물 전하기',
      hint: '가방 아래 이웃 수첩에서 모은 재료나 요리를 이웃에게 전해 보자. 보상: 조개 5개 · 씨앗 1개',
      where: '이웃 수첩 · 마을',
      targetNpc: 'goods',
      btnId: null,
      action: 'friend',
      reward: { shells: 5, seeds: 1, msg: '환영 꾸러미로 조개 5개와 씨앗 1개를 얻었어' }
    }
  ];

  var STEP_MAP = {};
  STEPS.forEach(function (st, idx) { st.index = idx; STEP_MAP[st.id] = st; });

  /* 12-16 완료 연출 · 그 뒤의 길 (글만 여기 — 소리 · 진동 · 띠 반짝임은 js/app.js 가 맡는다)
     · 다섯째~일곱째 걸음 (채집 · 가게 · 선물) 을 마치면 sync 가 cheer 를 돌려준다. 일곱을 다 마친 순간엔 TEXT.allDone 한 줄을 더.
     · 첫 걸음을 다 뗀 뒤 하루 일거리 셋은 그대로 세고 (doneCount · total), 그 아래 '더 둘러볼 곳' 셋 (마당 텃밭 · 숲길 나무 베기 · 마을 달력) 을
       dailyPlan().more 로 잇는다 — 세지 않는다. 지금 형편은 ctx.more = { farm, wood, cal } 로 받는다 (없으면 소개 글). */
  var CHEER_IDS = ['gather', 'shop', 'gift'];
  var TEXT = {
    allDone: '첫 걸음 일곱을 다 뗐어 · 이제 위쪽 띠에서 하루 일거리를 볼 수 있어',
    moreTitle: '더 둘러볼 곳',
    look: '둘러보기',
    over: '마침',
    farmT: '마당 텃밭', farmGo: '텃밭 열기',
    woodT: '숲길 나무 베기', woodGo: '나무 베러 가기',
    calT: '마을 달력', calGo: '달력 펼치기',
    farmIntro: '씨앗을 심고 물을 주면 작물이 자라. 거둔 것은 팔거나 이웃에게 건넬 수 있어',
    woodIntro: '나이테에 맞춰 누르면 장작이 생겨. 장작은 텃밭을 넓히는 데 쓰여',
    calIntro: '이웃 생일과 철 축제, 일요일 장터 날짜가 적혀 있어'
  };
  function nat(v) { v = Math.floor(Number(v)); return isFinite(v) && v > 0 ? v : 0; }
  function word(v) { return typeof v === 'string' ? v.replace(/[^가-힣0-9 ·]/g, '').replace(/ +/g, ' ').trim().slice(0, 16).trim() : ''; }   /* 남이 넘긴 이름 (이웃 · 축제) 은 한글 · 숫자만 남긴다 */

  function hash(str) {
    str = String(str || '');
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

  function normalize(u) {
    if (!isObj(u)) return { v: VERSION, done: {}, welcomeDone: false, hidden: false };
    var raw = isObj(u.tutorial) ? u.tutorial : {};
    if (!isObj(raw.done)) raw.done = {};
    var cleanDone = {};
    Object.keys(raw.done).forEach(function (k) {
      if (typeof raw.done[k] === 'string' && raw.done[k]) cleanDone[k] = raw.done[k];
    });
    var merged = {};
    Object.keys(raw).forEach(function (k) { merged[k] = raw[k]; });
    merged.v = VERSION;
    merged.done = cleanDone;
    merged.welcomeDone = !!(raw.welcomeDone || IDS.every(function (id) { return !!cleanDone[id]; }));
    merged.hidden = !!raw.hidden;
    u.tutorial = merged;
    return merged;
  }

  function isEnabled(opt) {
    opt = opt || {};
    var search = opt.search != null ? String(opt.search) : (root.location ? String(root.location.search || '') : '');
    if (/[?&]tutorial=0(?:&|$)/.test(search)) return false;
    if (/[?&]tutorial=1(?:&|$)/.test(search)) return true;
    var forced = opt.forced != null ? !!opt.forced : !!root.__PPOL_TUTORIAL_ON;
    if (forced) return true;
    var wd = opt.webdriver != null ? !!opt.webdriver : !!(root.navigator && root.navigator.webdriver);
    return !wd;
  }

  function stateDetect(S, ctx) {
    ctx = ctx || {};
    var u = S && isObj(S.user) ? S.user : {};
    var hits = {};
    if (ctx.event) hits[ctx.event] = true;

    if (Array.isArray(S && S.trips)) {
      for (var i = 0; i < S.trips.length; i++) {
        var tr = S.trips[i];
        if (tr && (tr.status === 'done' || tr.status === 'running') && tr.by !== 'legacy') { hits.walk = true; break; }
      }
    }
    if (ctx.view === 'yard' || ctx.inRoom) hits.yard = true;
    if (ctx.inRoom && ctx.inRoom !== 'attic' && ctx.inRoom !== 'play' && ctx.inRoom !== 'loft') {
      hits.yard = true; hits.shop = true;
    }

    /* 이웃 장부는 S.user.story.friends 에 있다 (js/friendship.js). 12-16: 예전엔 S.user.friend 만 읽어서 진짜 저장에선 넷째 (이웃 만나기) · 일곱째 (선물) 걸음이
       끝나지 않았다 — 진짜 자리를 먼저 읽고, 옛 자리도 그대로 받는다 */
    var books = [isObj(u.story) ? u.story.friends : null, u.friend];
    for (var b = 0; b < books.length; b++) {
      var fr = isObj(books[b]) ? books[b] : null;
      if (!fr) continue;
      if (isObj(fr.n)) {
        var fids = Object.keys(fr.n);
        for (var j = 0; j < fids.length; j++) {
          var fn = fr.n[fids[j]];
          if (!isObj(fn)) continue;
          if (fn.talk || (fn.p | 0) >= 1) hits.meet = true;
          if (fn.gift || (fn.gk && String(fn.gk).length > 0)) hits.gift = true;
        }
      }
      if (isObj(fr.fav) && fr.fav.paid) hits.gift = true;
    }

    var g = u.gather && isObj(u.gather) ? u.gather : null;
    if (g) {
      var tries = g.try ? (g.try.fish | 0) + (g.try.bug | 0) + (g.try.fruit | 0) : 0;
      var gotCount = isObj(g.got) ? Object.keys(g.got).length : 0;
      if (tries > 0 || gotCount > 0) hits.gather = true;
    }
    return hits;
  }

  function currentStep(u) {
    var t = normalize(u);
    if (t.welcomeDone) return null;
    for (var i = 0; i < STEPS.length; i++) {
      if (!t.done[STEPS[i].id]) return STEPS[i];
    }
    t.welcomeDone = true;
    return null;
  }

  function targetNpc(S) {
    if (!S || !S.octopus || !S.octopus.name) return null;
    var u = isObj(S.user) ? S.user : null;
    if (!u) return null;
    var st = currentStep(u);
    return st ? st.targetNpc : null;
  }

  function sync(S, ctx) {
    if (!S || !S.octopus || !S.octopus.name) return { changed: false, reward: null, completedNow: null };
    var u = isObj(S.user) ? S.user : (S.user = {});
    var t = normalize(u);
    var day = (ctx && ctx.day) || '2026-01-01';
    if (t.welcomeDone) return { changed: false, reward: null, completedNow: null };

    var hits = stateDetect(S, ctx);
    var changed = false;
    var reward = { shells: 0, seeds: 0, msg: '' };
    var completedNow = [];

    for (var i = 0; i < STEPS.length; i++) {
      var st = STEPS[i];
      if (!t.done[st.id] && hits[st.id]) {
        /* 앞 단계를 건너뛰지 않고 현재/이전 열린 단계까지 순서대로 열거나, 이미 해둔 활동이면 함께 기록 */
        var prevDone = i === 0 || !!t.done[STEPS[i - 1].id];
        var auto = (st.id === 'walk' || st.id === 'yard' || st.id === 'meet' || st.id === 'gather' || st.id === 'shop' || st.id === 'gift');
        if (prevDone || (auto && ctx && ctx.event === st.id)) {
          t.done[st.id] = day;
          changed = true;
          completedNow.push(st.id);
          reward.shells += st.reward.shells;
          reward.seeds += st.reward.seeds;
          reward.msg = st.reward.msg;
        }
      }
    }

    var allNow = false;
    if (!t.welcomeDone && IDS.every(function (id) { return !!t.done[id]; })) {
      t.welcomeDone = true;
      changed = true;
      allNow = true;
    }
    if (!reward.shells && !reward.seeds) reward = null;
    /* 12-16: 다섯째~일곱째 걸음을 방금 마쳤으면 축하할 거리 (cheer) — steps = 방금 마친 그 걸음들, all = 일곱을 다 마친 순간, line = 그때 덧붙일 한 줄 */
    var cheerSteps = completedNow.filter(function (id) { return CHEER_IDS.indexOf(id) >= 0; });
    var cheer = (cheerSteps.length || allNow) ? { steps: cheerSteps, all: allNow, line: allNow ? TEXT.allDone : null } : null;
    return { changed: changed, reward: reward, completedNow: completedNow, cheer: cheer };
  }

  /* 하루 일거리 아래 '더 둘러볼 곳' 셋 — 세지 않는다 (doneCount · total 은 그대로). m = ctx.more:
     farm { ripe 거둘 칸, ripeCrop 그 가운데 작물 칸 (나머지는 꽃), dry 물 줄 칸, empty 빈 칸, seeds 씨앗, stock 거둬 둔 작물 } · wood { left 남은 도끼질, have 가진 장작 } ·
     cal { bday 생일인 이웃 이름, festival 축제 이름, market 일요일 장터 날인가, next { name, diff } 다가오는 날 } — 칸이 없으면 소개 글 */
  function morePlan(m) {
    m = isObj(m) ? m : {};
    var f = isObj(m.farm) ? m.farm : null, w = isObj(m.wood) ? m.wood : null, c = isObj(m.cal) ? m.cal : null;
    var farm = { id: 'farm', title: TEXT.farmT, tag: TEXT.look, desc: TEXT.farmIntro, action: 'farm', go: TEXT.farmGo, hot: false, done: false };
    if (f) {
      var ripe = nat(f.ripe), dry = nat(f.dry), empty = nat(f.empty), seeds = nat(f.seeds), stock = nat(f.stock);
      var crop = typeof f.ripeCrop === 'number' ? Math.min(ripe, nat(f.ripeCrop)) : ripe;   /* 다 자란 칸 가운데 작물 칸 — 안 주면 다 작물로 본다 */
      if (ripe) { farm.tag = '거둘 칸 ' + ripe; farm.desc = '텃밭 ' + ripe + '칸이 다 자랐어' + (stock ? '' : crop ? '. 거둔 것은 팔거나 이웃에게 건넬 수 있어' : '. 꽃은 거두면 염료가 돼'); farm.hot = true; }   /* 꽃만 자랐으면 파는 말은 뺀다 (염료는 못 판다) */
      else if (dry) { farm.tag = '물 줄 칸 ' + dry; farm.desc = '텃밭 ' + dry + '칸에 아직 물을 안 줬어'; }
      else if (empty && seeds) { farm.tag = '빈 칸 ' + empty; farm.desc = '씨앗 ' + Math.min(seeds, empty) + '개를 심을 자리가 있어'; }   /* 씨앗 하나가 한 칸 — 들어갈 만큼만 센다 */
      else if (empty) { farm.tag = '빈 칸 ' + empty; farm.desc = '씨앗은 텃밭에서 사거나 장작과 바꿀 수 있어'; }
      else { farm.tag = TEXT.over; farm.desc = '이번 하루 텃밭 물은 다 줬어' + (stock ? '' : '. 작물이 자라는 중이야'); farm.done = true; }
      if (stock) farm.desc += ' · 거둬 둔 작물 ' + stock + '개' + (c && c.market ? '는 장터 날이라 조개가 하나씩 더 붙어' : '');
      if (stock && c && c.market && farm.done) { farm.tag = '장터 날'; farm.hot = true; farm.done = false; }   /* 팔 것이 있는 장터 날은 마침이 아니다 */
    }
    var wood = { id: 'wood', title: TEXT.woodT, tag: TEXT.look, desc: TEXT.woodIntro, action: 'wood', go: TEXT.woodGo, hot: false, done: false };
    if (w) {
      var left = nat(w.left), have = nat(w.have);
      if (left) { wood.tag = left + '번 남음'; wood.desc = '나이테에 맞춰 누르면 장작이 생겨' + (have ? ' · 가진 장작 ' + have + '개' : ''); }
      else { wood.tag = TEXT.over; wood.desc = '이번 하루 도끼질은 다 했어' + (have ? ' · 가진 장작 ' + have + '개' : ''); wood.done = true; }
    }
    var cal = { id: 'cal', title: TEXT.calT, tag: TEXT.look, desc: TEXT.calIntro, action: 'cal', go: TEXT.calGo, hot: false, done: false };
    if (c) {
      var bday = word(c.bday), fest = word(c.festival), market = !!c.market, nx = isObj(c.next) ? c.next : null, nxName = nx ? word(nx.name) : '', nxDiff = nx ? nat(nx.diff) : 0;
      if (bday) { cal.tag = bday + ' 생일'; cal.desc = bday + '의 생일날이야. 선물을 건네면 사이가 더 올라' + (market ? ' · 일요일 장터도 서' : ''); cal.hot = true; }
      else if (fest) { cal.tag = '축제 날'; cal.desc = fest + (/날$/.test(fest) ? '이야' : ' 날이야') + (market ? ' · 일요일 장터도 서' : ''); cal.hot = true; }   /* 축제 이름은 '○○ 드는 날' — '날 날이야' 가 되지 않게 */
      else if (market) { cal.tag = '장터 날'; cal.desc = '일요일 바닷가 장터가 서는 날이야. 텃밭 작물을 내면 조개가 하나씩 더 붙어'; cal.hot = true; }
      else if (nxName && nxDiff) { cal.tag = nxDiff + '일 뒤'; cal.desc = '다가오는 날 · ' + nxName; }
    }
    return [farm, wood, cal];
  }

  function dailyPlan(S, ctx) {
    ctx = ctx || {};
    var u = S && isObj(S.user) ? S.user : {};
    var day = ctx.day || '';

    var g = u.gather && isObj(u.gather) ? u.gather : {};
    var sameGDay = g.day === day;
    var tr = g.try && isObj(g.try) ? g.try : {};
    var gCount = sameGDay ? ((tr.fish | 0) + (tr.bug | 0) + (tr.fruit | 0)) : 0;

    var fr = ctx.favor || {};
    var favDone = fr.state === 'done';
    var favReady = fr.state === 'pay';
    var favTitle = fr.whoName ? (fr.whoName + '의 하루 부탁') : '마을 이웃의 부탁';
    var favDesc = favDone
      ? '마을 이웃의 부탁을 마쳤어'
      : favReady
        ? (fr.whoName || '이웃') + '에게 다가가 답례 받기'
        : fr.state === 'progress'
          ? (fr.detail || '이웃이 알려 준 일을 살펴보자')
          : '노란 표시가 뜬 이웃에게 말을 걸어 보자';

    var walkedToday = false;
    if (Array.isArray(S && S.trips)) {
      for (var i = 0; i < S.trips.length; i++) {
        var tp = S.trips[i];
        if (tp && tp.date === day && (tp.status === 'done' || tp.status === 'running') && tp.by !== 'legacy') { walkedToday = true; break; }
      }
    }
    var wateredToday = Array.isArray(u.garden) && u.garden.some(function (p) { return p && p.wateredDay === day; });
    var careDone = walkedToday || wateredToday || !!ctx.mealToday;

    var tasks = [
      {
        id: 'favor',
        title: favTitle,
        desc: favDesc,
        done: favDone,
        ready: favReady,
        action: fr.targetAction || 'plaza'
      },
      {
        id: 'gather',
        title: '마을 채집 산책',
        desc: gCount > 0 ? ('이번 하루 ' + gCount + '곳에서 자연 재료를 모았어') : '숲길 · 광장 · 부두에서 1번 이상 채집해 보자',
        done: gCount > 0,
        ready: false,
        action: 'plaza'
      },
      {
        id: 'care',
        title: '다락과 텃밭 돌봄',
        desc: careDone ? '다락 돌봄을 하나 이상 마쳤어' : '문어 산책 · 마당 물주기 · 식사 중 하나를 해 보자',
        done: careDone,
        ready: false,
        action: 'attic'
      }
    ];

    var doneCount = 0;
    for (var k = 0; k < tasks.length; k++) if (tasks[k].done) doneCount++;
    return { tasks: tasks, doneCount: doneCount, total: tasks.length, hasReady: favReady, more: morePlan(ctx.more) };
  }

  function view(S, ctx) {
    ctx = ctx || {};
    var u = S && isObj(S.user) ? S.user : {};
    var tut = normalize(u);
    var cur = currentStep(u);
    var plan = dailyPlan(S, ctx);
    var doneN = 0;
    for (var i = 0; i < IDS.length; i++) if (tut.done[IDS[i]]) doneN++;

    if (cur) {
      return {
        mode: 'tutorial',
        hidden: !!tut.hidden,
        step: cur,
        doneCount: doneN,
        totalCount: IDS.length,
        pillText: cur.pill,
        ready: false,
        plan: plan,
        steps: STEPS.map(function (st) {
          return {
            id: st.id,
            title: st.title,
            hint: st.hint,
            where: st.where,
            done: !!tut.done[st.id],
            current: st.id === cur.id,
            action: st.action
          };
        })
      };
    }

    var readyLabel = plan.hasReady ? ' · 답례 도착' : '';
    return {
      mode: 'daily',
      hidden: !!tut.hidden,
      step: null,
      doneCount: doneN,
      totalCount: IDS.length,
      pillText: '하루 일거리 · ' + plan.doneCount + '/' + plan.total + readyLabel,
      ready: !!plan.hasReady,
      plan: plan,
      steps: []
    };
  }

  return {
    VERSION: VERSION,
    IDS: IDS,
    STEPS: STEPS,
    CHEER_IDS: CHEER_IDS,
    TEXT: TEXT,
    hash: hash,
    normalize: normalize,
    isEnabled: isEnabled,
    currentStep: currentStep,
    targetNpc: targetNpc,
    sync: sync,
    dailyPlan: dailyPlan,
    view: view
  };
});
