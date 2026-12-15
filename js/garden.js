/* js/garden.js — 스타듀 밸리식 마당 텃밭 확장 (Phase 3 · 계절 작물 · 4단계 성장 · 수확 바구니 · 밭 확장).
 * 전역 GARDEN, DOM · 시계 · 난수 없음 (node 로 돈다 — tools/test-phase3.js).
 *
 * 기존 꽃 텃밭 (S.user.garden[0..5] = { color, water, wateredDay }) 과 100% 호환된다:
 *   - 꽃 씨앗 칸은 기존 모양 그대로 (water 0..2 → 염료 1).
 *   - 계절 작물 칸은 { color: hex, crop: id, water: 0..need, need: 2|3, wateredDay } (color 가 비어 있지 않아 옛 normalize 와 호환).
 *   - 수확한 작물과 장작으로 미리 넓힌 밭 수는 S.user.farm 에 추가 저장한다 (모르는 칸 보존).
 */
var GARDEN = (function () {
  'use strict';

  var MAX_PLOTS = 6;
  var CROPS = [
    { id: 'strawberry', season: 'spring', name: '봄 딸기', hex: '#df4d5e', need: 3, yield: 2, sell: 4, say: '아침 이슬을 머금어 붉게 익었어.' },
    { id: 'radish', season: 'spring', name: '알타리무', hex: '#e68868', need: 2, yield: 2, sell: 3, say: '잎이 빳빳하고 뿌리가 둥글어.' },
    { id: 'melon', season: 'summer', name: '노란 참외', hex: '#ebb93e', need: 3, yield: 2, sell: 5, say: '흰 줄무늬가 선명하게 올라왔어.' },
    { id: 'tomato', season: 'summer', name: '방울토마토', hex: '#dc4e38', need: 2, yield: 2, sell: 3, say: '가지마다 작은 알이 주렁주렁 달렸어.' },
    { id: 'pumpkin', season: 'autumn', name: '단호박', hex: '#de7f2e', need: 3, yield: 2, sell: 5, say: '껍질이 단단하고 속이 꽉 찼어.' },
    { id: 'sweetpotato', season: 'autumn', name: '자색 고구마', hex: '#9c4e72', need: 2, yield: 2, sell: 3, say: '흙을 털면 자주빛 껍질이 나와.' },
    { id: 'turnip', season: 'winter', name: '겨울 순무', hex: '#9478c4', need: 2, yield: 2, sell: 3, say: '찬 바람을 맞아 뿌리가 단단해.' },
    { id: 'winterherb', season: 'winter', name: '겨울 허브', hex: '#529b76', need: 3, yield: 2, sell: 5, say: '서리 속에서도 잎 향이 진하게 남아.' }
  ];
  var CROP_BY = {};
  CROPS.forEach(function (c) { CROP_BY[c.id] = c; });

  var UNLOCK_COSTS = [
    null, null, null,
    { wood: 3, shells: 4 },
    { wood: 4, shells: 6 },
    { wood: 5, shells: 8 }
  ];

  var TEXT = {
    head: '마당 텃밭',
    open: '텃밭 관리',
    flowerSeed: '염료 꽃 씨앗',
    waterAll: '한 번에 물 주기',
    harvestAll: '한 번에 거두기',
    buySeed: '씨앗 사기 · 조개 2',
    tradeWood: '장작 2 → 씨앗 1',
    expand: '밭 한 칸 넓히기',
    pantryHead: '수확 바구니',
    pantryEmpty: '아직 거둔 계절 작물이 없어. 텃밭에 계절 씨앗을 심어 봐.',
    sell: '팔기',
    snack: '문어 새참'
  };

  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function clamp(n, a, b) { return n < a ? a : n > b ? b : n; }

  function normalize(S) {
    if (!S) return null;
    if (!isObj(S.user)) S.user = {};
    var fm = isObj(S.user.farm) ? S.user.farm : (S.user.farm = {});
    if (typeof fm.v !== 'number') fm.v = 1;
    if (!isObj(fm.crops)) fm.crops = {};
    Object.keys(fm.crops).forEach(function (k) {
      var n = fm.crops[k];
      if (CROP_BY[k] && typeof n === 'number' && isFinite(n) && n > 0) fm.crops[k] = Math.floor(n);
      else delete fm.crops[k];
    });
    fm.extraPlots = typeof fm.extraPlots === 'number' && isFinite(fm.extraPlots) ? clamp(Math.floor(fm.extraPlots), 0, 3) : 0;
    fm.harvested = typeof fm.harvested === 'number' && isFinite(fm.harvested) && fm.harvested > 0 ? Math.floor(fm.harvested) : 0;
    return fm;
  }
  function book(S) { return normalize(S); }

  function cropById(id) { return (typeof id === 'string' && CROP_BY[id]) || null; }
  function cropsForSeason(season) {
    var list = CROPS.filter(function (c) { return c.season === season; });
    return list.length ? list : CROPS.slice(0, 2);
  }
  function openPlots(S, baseOpen) {
    var fm = book(S), b = clamp(baseOpen | 0, 3, MAX_PLOTS);
    return clamp(Math.max(b, 3 + (fm ? fm.extraPlots | 0 : 0)), 3, MAX_PLOTS);
  }
  function unlockCost(curOpen) {
    var idx = curOpen | 0;
    if (idx < 3 || idx >= MAX_PLOTS) return null;
    return UNLOCK_COSTS[idx] ? { wood: UNLOCK_COSTS[idx].wood, shells: UNLOCK_COSTS[idx].shells } : null;
  }
  function unlockPlot(S, baseOpen) {
    var fm = book(S), cur = openPlots(S, baseOpen);
    if (!fm || cur >= MAX_PLOTS) return { ok: false, why: 'max', open: cur };
    var nextOpen = cur + 1;
    fm.extraPlots = clamp(nextOpen - 3, 0, 3);
    return { ok: true, open: openPlots(S, baseOpen) };
  }

  /* 칸 상태 요약 — 꽃 씨앗과 계절 작물 둘 다 일관된 모양으로 */
  function plotInfo(g, dk, dyeFn) {
    if (!g) return null;
    if (g.crop && CROP_BY[g.crop]) {
      var c = CROP_BY[g.crop];
      var need = c.need || 3;
      var w = clamp(g.water | 0, 0, need);
      var ready = w >= need;
      var st = ready ? c.name + ' 수확' : w === 0 ? c.name + ' 씨앗' : w === 1 ? c.name + ' 새싹' : c.name + ' 자람';
      return {
        kind: 'crop', id: c.id, name: c.name, hex: c.hex,
        w: w, need: need, ready: ready, today: g.wateredDay === dk, st: st,
        sceneWater: ready ? 3 : (need === 2 && w === 1 ? 2 : w)
      };
    }
    var d = typeof dyeFn === 'function' ? dyeFn(g.color) : null;
    var wf = clamp(g.water | 0, 0, 2);
    var readyF = wf >= 2;
    return {
      kind: 'flower', id: g.color, name: d ? d[1] : '', hex: d ? d[2] : '#787279',
      w: wf, need: 2, ready: readyF, today: g.wateredDay === dk,
      st: readyF ? (d ? d[1] + ' 꽃' : '꽃') : wf === 1 ? '새싹' : '씨앗',
      sceneWater: wf
    };
  }

  function makeCropPlot(cropId) {
    var c = cropById(cropId);
    if (!c) return null;
    return { color: c.hex, crop: c.id, water: 0, need: c.need, wateredDay: '' };
  }

  function harvestCrop(S, cropId) {
    var fm = book(S), c = cropById(cropId);
    if (!fm || !c) return { ok: false };
    var gain = c.yield || 2;
    fm.crops[c.id] = (fm.crops[c.id] | 0) + gain;
    fm.harvested += gain;
    return { ok: true, id: c.id, name: c.name, gain: gain, total: fm.crops[c.id], sell: c.sell };
  }
  function sellCrop(S, cropId) {
    var fm = book(S), c = cropById(cropId);
    if (!fm || !c || (fm.crops[c.id] | 0) < 1) return { ok: false };
    fm.crops[c.id] -= 1;
    if (fm.crops[c.id] <= 0) delete fm.crops[c.id];
    return { ok: true, id: c.id, name: c.name, shells: c.sell, left: fm.crops[c.id] | 0 };
  }
  function takeCrop(S, cropId) {
    var fm = book(S), c = cropById(cropId);
    if (!fm || !c || (fm.crops[c.id] | 0) < 1) return { ok: false };
    fm.crops[c.id] -= 1;
    if (fm.crops[c.id] <= 0) delete fm.crops[c.id];
    return { ok: true, id: c.id, name: c.name, left: fm.crops[c.id] | 0, say: c.say };
  }
  function countCrop(S, cropId) {
    var fm = book(S);
    return (fm && CROP_BY[cropId]) ? (fm.crops[cropId] | 0) : 0;
  }
  function pantry(S) {
    var fm = book(S), out = [];
    if (!fm) return out;
    CROPS.forEach(function (c) {
      var n = fm.crops[c.id] | 0;
      if (n > 0) out.push({ id: c.id, name: c.name, hex: c.hex, sell: c.sell, season: c.season, n: n });
    });
    return out;
  }
  function summary(S) {
    var fm = book(S), total = 0, kinds = 0;
    if (fm) CROPS.forEach(function (c) { var n = fm.crops[c.id] | 0; if (n > 0) { total += n; kinds++; } });
    return { total: total, kinds: kinds, harvested: fm ? fm.harvested : 0, extraPlots: fm ? fm.extraPlots : 0 };
  }

  return {
    MAX_PLOTS: MAX_PLOTS, CROPS: CROPS, CROP_BY: CROP_BY, TEXT: TEXT,
    normalize: normalize, book: book, cropById: cropById, cropsForSeason: cropsForSeason,
    openPlots: openPlots, unlockCost: unlockCost, unlockPlot: unlockPlot,
    plotInfo: plotInfo, makeCropPlot: makeCropPlot,
    harvestCrop: harvestCrop, sellCrop: sellCrop, takeCrop: takeCrop, countCrop: countCrop,
    pantry: pantry, summary: summary
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = GARDEN;
