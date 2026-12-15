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

    var fr = u.friend && isObj(u.friend) ? u.friend : null;
    if (fr && isObj(fr.n)) {
      var fids = Object.keys(fr.n);
      for (var j = 0; j < fids.length; j++) {
        var fn = fr.n[fids[j]];
        if (!fn) continue;
        if (fn.talk || (fn.p | 0) >= 1) hits.meet = true;
        if (fn.gift || (fn.gk && String(fn.gk).length > 0)) hits.gift = true;
      }
      if (fr.fav && fr.fav.paid) hits.gift = true;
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

    if (!t.welcomeDone && IDS.every(function (id) { return !!t.done[id]; })) {
      t.welcomeDone = true;
      changed = true;
    }
    if (!reward.shells && !reward.seeds) reward = null;
    return { changed: changed, reward: reward, completedNow: completedNow };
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
    return { tasks: tasks, doneCount: doneCount, total: tasks.length, hasReady: favReady };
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
