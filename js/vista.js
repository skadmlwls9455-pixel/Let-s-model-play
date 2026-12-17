/* js/vista.js — 다락 밖 먼 풍경 (11-21 주인: "지금 화면이 비는 느낌이 최대 문제점"). 전역 VISTA. DOM 없음 (node 에서도 돈다 · tools/test-vista.js).
 *
 * 다락은 바닷가 마을 위 높은 곳에 있다. 방 둘레의 빈 화면 (허공) 에 이 그림 한 장이 보인다 (js/scene3d.js 후처리 셰이더가 실내의 빈 픽셀에만 깐다).
 *   위: 그 시각의 하늘 (낮 · 노을 · 밤의 별과 달 · 새벽) 과 계단 구름 몇 점
 *   지평선 (그림 높이의 horizon 자리 — 방 뒤에 숨는다) 아래로, 먼 것부터: 바다 (느린 계단 물결) · 모래톱과 물거품 · 마을 지붕 (밤엔 불 켜진 창 두셋) · 가까운 나무 꼭대기
 * 방이 주인공이라 잔잔하고 대비가 낮다. 색은 전부 Apollo 46 칸 (장면 팔레트 스냅을 지나도 안 바뀐다).
 *
 *   VISTA.paint(w, h, { hour, weather, season, seed, t, horizon }) → { w, h, d: Uint8ClampedArray (RGBA, 윗줄부터) }
 *     hour 0–24 · weather 'clear' | 'drizzle' | 'rain' | 'snow' · season 'spring' | 'summer' | 'autumn' | 'winter' · seed 아무 값 (같은 값 = 같은 그림)
 *     t = 초 (물결 · 물거품만 움직인다: 1 초에 3 칸. 모션 줄이기면 부르는 쪽이 0 을 준다) · horizon = 지평선 자리 (위에서부터 0–1, 기본 0.5)
 *   VISTA.phase(hour) → 'night' | 'dawn' | 'day' | 'dusk' · VISTA.frame(t) → 물결 칸 번호 (같은 번호 = 같은 그림) · VISTA.PALETTE = 쓰는 색 목록
 * 결정적: 시계 · Math.random 을 안 쓴다.
 */
var VISTA = (function () {
  'use strict';
  var APOLLO = ['#172038', '#253a5e', '#3c5e8b', '#4f8fba', '#73bed3', '#a4dddb', '#19332d', '#25562e', '#468232', '#75a743', '#a8ca58', '#d0da91', '#4d2b32', '#7a4841', '#ad7757', '#c09473', '#d7b594', '#e7d5b3',
    '#341c27', '#602c2c', '#884b2b', '#be772b', '#de9e41', '#e8c170', '#241527', '#411d31', '#752438', '#a53030', '#cf573c', '#da863e', '#1e1d39', '#402751', '#7a367b', '#a23e8c', '#c65197', '#df84a5',
    '#090a14', '#10141f', '#151d28', '#202e37', '#394a50', '#577277', '#819796', '#a8b5b2', '#c7cfcc', '#ebede9'];
  function hash(s) { s = String(s); var x = 2166136261; for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  function mkRng(a) { a = a >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function rgb(hex) { return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]; }
  var A_RGB = APOLLO.map(rgb);
  function idx(hex) { var i = APOLLO.indexOf(hex); if (i < 0) throw new Error('VISTA: 팔레트에 없는 색 ' + hex); return i; }

  function phase(h) { h = ((+h || 0) % 24 + 24) % 24; return h < 5.5 ? 'night' : h < 9 ? 'dawn' : h < 17 ? 'day' : h < 20 ? 'dusk' : 'night'; }
  var FPS = 3;
  function frame(t) { return Math.floor(Math.max(0, +t || 0) * FPS); }

  /* 하늘: 위 → 지평선 네 띠. 구름: 그늘 · 몸 · 윗테 */
  var SKY = {
    day:   { clear: ['#3c5e8b', '#4f8fba', '#4f8fba', '#73bed3'], wet: ['#394a50', '#577277', '#577277', '#819796'], cloud: ['#a8b5b2', '#c7cfcc', '#ebede9'], cloudWet: ['#577277', '#819796', '#a8b5b2'] },
    dawn:  { clear: ['#253a5e', '#3c5e8b', '#7a367b', '#df84a5'], wet: ['#202e37', '#394a50', '#577277', '#819796'], cloud: ['#7a367b', '#df84a5', '#e7d5b3'], cloudWet: ['#394a50', '#577277', '#819796'] },
    dusk:  { clear: ['#1e1d39', '#402751', '#7a367b', '#da863e'], wet: ['#151d28', '#202e37', '#394a50', '#577277'], cloud: ['#402751', '#7a367b', '#c65197'], cloudWet: ['#202e37', '#394a50', '#577277'] },
    night: { clear: ['#090a14', '#10141f', '#151d28', '#172038'], wet: ['#090a14', '#10141f', '#151d28', '#202e37'], cloud: ['#10141f', '#151d28', '#202e37'], cloudWet: ['#10141f', '#151d28', '#202e37'] }
  };
  /* 땅 · 바다: 시각대마다 손으로 고른 색 (자동으로 어둡게 하면 팔레트 칸이 엉뚱한 색으로 튄다). tree = [그늘, 몸, 빛] · roofs = 지붕 네 가지 */
  var LAND = {
    day:   { seaFar: '#4f8fba', seaNear: '#3c5e8b', seaHi: '#73bed3', haze: '#a4dddb', foam: '#ebede9', sand: '#d7b594', sandLo: '#c09473', grass: '#468232', grassLo: '#25562e', tree: ['#19332d', '#25562e', '#468232'],
      roofs: ['#a53030', '#7a4841', '#3c5e8b', '#be772b'], wall: '#e7d5b3', wallLo: '#c09473', win: '#4d2b32', warm: ['#602c2c', '#a53030', '#cf573c'], gold: ['#884b2b', '#be772b', '#de9e41'], pink: ['#c65197', '#df84a5', '#e7d5b3'],
      snow: '#ebede9', snowLo: '#c7cfcc', snowTree: ['#19332d', '#25562e', '#c7cfcc'], wetSea: ['#577277', '#394a50', '#819796', '#a8b5b2'] },
    dawn:  { seaFar: '#4f8fba', seaNear: '#3c5e8b', seaHi: '#a4dddb', haze: '#e7d5b3', foam: '#ebede9', sand: '#d7b594', sandLo: '#c09473', grass: '#25562e', grassLo: '#19332d', tree: ['#151d28', '#19332d', '#25562e'],
      roofs: ['#752438', '#7a4841', '#253a5e', '#884b2b'], wall: '#d7b594', wallLo: '#ad7757', win: '#4d2b32', warm: ['#341c27', '#602c2c', '#a53030'], gold: ['#4d2b32', '#884b2b', '#be772b'], pink: ['#a23e8c', '#c65197', '#df84a5'],
      snow: '#c7cfcc', snowLo: '#a8b5b2', snowTree: ['#151d28', '#19332d', '#a8b5b2'], wetSea: ['#394a50', '#202e37', '#577277', '#819796'] },
    dusk:  { seaFar: '#402751', seaNear: '#1e1d39', seaHi: '#7a367b', haze: '#da863e', foam: '#df84a5', sand: '#ad7757', sandLo: '#7a4841', grass: '#25562e', grassLo: '#19332d', tree: ['#10141f', '#19332d', '#25562e'],
      roofs: ['#752438', '#4d2b32', '#253a5e', '#884b2b'], wall: '#c09473', wallLo: '#7a4841', win: '#341c27', warm: ['#241527', '#602c2c', '#a53030'], gold: ['#341c27', '#884b2b', '#be772b'], pink: ['#7a367b', '#a23e8c', '#c65197'],
      snow: '#a8b5b2', snowLo: '#819796', snowTree: ['#10141f', '#19332d', '#819796'], wetSea: ['#394a50', '#202e37', '#577277', '#577277'] },
    night: { seaFar: '#172038', seaNear: '#10141f', seaHi: '#253a5e', haze: '#253a5e', foam: '#3c5e8b', sand: '#202e37', sandLo: '#151d28', grass: '#151d28', grassLo: '#10141f', tree: ['#090a14', '#10141f', '#19332d'],
      roofs: ['#241527', '#1e1d39', '#172038', '#341c27'], wall: '#394a50', wallLo: '#202e37', win: '#090a14', warm: ['#090a14', '#241527', '#341c27'], gold: ['#090a14', '#241527', '#4d2b32'], pink: ['#10141f', '#1e1d39', '#402751'],
      snow: '#577277', snowLo: '#394a50', snowTree: ['#090a14', '#10141f', '#394a50'], wetSea: ['#172038', '#10141f', '#253a5e', '#202e37'] }
  };
  var LIT = '#e8c170';
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function bayer(x, y) { return (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16; }

  /* 바뀌지 않는 층 (하늘 · 땅 · 물결 없는 바다) 을 팔레트 번호로 그린다 → { ix: Uint8Array, sea: { y0, y1, shore: Int16Array, hi, foam, sand }, dashes } */
  function layer(w, h, o) {
    var ph = phase(o.hour), wet = o.weather === 'rain' || o.weather === 'drizzle', snowy = o.weather === 'snow', season = o.season || 'summer', winter = season === 'winter' || snowy;
    var rnd = mkRng(hash('vista|' + o.seed + '|' + w + 'x' + h)), rndS = mkRng(hash('stars|' + o.seed + '|' + w + 'x' + h)), rndC = mkRng(hash('clouds|' + o.seed + '|' + w + 'x' + h)), ix = new Uint8Array(w * h), x, y, i;   /* 별은 제 난수 줄 (밤에도 마을 · 구름 자리는 낮과 같다) */
    function put(px, py, c) { if (px >= 0 && px < w && py >= 0 && py < h) ix[py * w + px] = c; }
    var BASE = LAND[ph], land = idx;
    if (wet || snowy) BASE = Object.assign({}, wet && ph === 'day' ? LAND.dawn : BASE, { seaFar: BASE.wetSea[0], seaNear: BASE.wetSea[1], seaHi: BASE.wetSea[2], haze: BASE.wetSea[3] });   /* 비 오는 낮: 땅도 한 톤 가라앉힌다 (새벽 표) */
    if (winter) BASE = Object.assign({}, BASE, { grass: BASE.snow, grassLo: BASE.snowLo });
    var H0 = Math.max(8, Math.min(h - 24, Math.round(h * (o.horizon > 0 && o.horizon < 1 ? o.horizon : 0.5)))), low = h - H0;

    /* 하늘 네 띠 — 띠 사이 두 줄은 정렬 디더 */
    var sk = (SKY[ph][wet || snowy ? 'wet' : 'clear']).map(idx), cuts = [Math.round(H0 * 0.42), Math.round(H0 * 0.74), Math.round(H0 * 0.92)];
    for (y = 0; y < H0; y++) for (x = 0; x < w; x++) {
      var b = y < cuts[0] ? 0 : y < cuts[1] ? 1 : y < cuts[2] ? 2 : 3, nb = b < 3 ? cuts[b] - y : 99;
      ix[y * w + x] = nb <= 2 && bayer(x, y) < (nb === 1 ? 0.5 : 0.25) ? sk[b + 1] : sk[b];
    }
    /* 밤 (맑음): 별과 달 */
    if (ph === 'night' && !wet && !snowy) {
      var star = idx('#c7cfcc'), starLo = idx('#577277'), ns = Math.round(w * H0 / 260);
      for (i = 0; i < ns; i++) { x = Math.floor(rndS() * w); y = Math.floor(rndS() * H0 * 0.9); put(x, y, rndS() < 0.3 ? star : starLo); }
      var mx = Math.round(w * 0.2), my = Math.max(8, Math.round(H0 * 0.2)), moon = idx('#e7d5b3'), moonLo = idx('#c09473');
      for (y = -3; y <= 3; y++) for (x = -3; x <= 3; x++) if (x * x + y * y <= 10) put(mx + x, my + y, (x + 1) * (x + 1) + (y + 1) * (y + 1) <= 3 ? moonLo : moon);
    }
    /* 계단 구름: 밑이 평평한 몽글 덩어리 (윗테 · 몸 · 그늘 줄) */
    var cl = (SKY[ph][wet || snowy ? 'cloudWet' : 'cloud']).map(idx), nc = Math.max(2, Math.round(w / 70)) + (wet || snowy ? 2 : 0);
    for (i = 0; i < nc; i++) {
      var cx = Math.floor(rndC() * w), cy = Math.round(H0 * (0.12 + 0.6 * rndC())), n = 3 + Math.floor(rndC() * 3), lumps = [], lx = 0;
      for (var j = 0; j < n; j++) { var r = 4 + Math.floor(rndC() * 5); lumps.push([lx, r]); lx += r + 1 + Math.floor(rndC() * 3); }
      for (y = -9; y <= 0; y++) for (x = -9; x <= lx + 9; x++) {
        var inside = false, above = false;
        for (j = 0; j < n; j++) { var dx = x - lumps[j][0], rr = lumps[j][1] * lumps[j][1]; if (dx * dx + y * y * 2.2 <= rr) inside = true; if (dx * dx + (y - 1) * (y - 1) * 2.2 <= rr) above = true; }
        if (inside && cy + y < H0 - 2) put(cx + x - (lx >> 1), cy + y, y >= -1 ? cl[0] : above ? cl[1] : cl[2]);
      }
    }
    /* 바다: 지평선 한 줄 안개빛 · 먼 물 · 가까운 물 */
    var seaH = Math.max(6, Math.round(low * 0.3)), y1 = H0 + seaH, far = land(BASE.seaFar), near = land(BASE.seaNear), split = H0 + Math.round(seaH * 0.45);
    for (y = H0; y < Math.min(h, y1 + 4); y++) for (x = 0; x < w; x++) ix[y * w + x] = y === H0 ? land(BASE.haze) : y < split || (y < split + 2 && bayer(x, y) < 0.5) ? far : near;
    /* 물가 선 (계단 곡선) · 모래톱 · 풀밭 */
    var p1 = rnd() * 6.28, p2 = rnd() * 6.28, shore = new Int16Array(w), sandH = Math.max(3, Math.round(low * 0.07)), sand = land(BASE.sand), sandLo = land(BASE.sandLo), grass = land(BASE.grass), grassLo = land(BASE.grassLo);
    for (x = 0; x < w; x++) {
      shore[x] = y1 + Math.round(1.6 * Math.sin(x / 23 + p1) + 1.1 * Math.sin(x / 9.7 + p2));
      var sb = shore[x] + sandH + Math.round(1.4 * Math.sin(x / 31 + p2));
      for (y = shore[x]; y < h; y++) ix[y * w + x] = y < sb ? (y === sb - 1 || (hash(x + ',' + y) % 11 === 0) ? sandLo : sand) : (y < sb + Math.round(low * 0.22) ? grass : grassLo);
    }
    /* 마을 · 나무: 먼 것 (위) 부터 차례로 덮어 그린다 */
    var things = [], vy0 = y1 + sandH + 4, vy1 = y1 + Math.round(low * 0.42), ty1 = h + 6;
    var nh = Math.max(3, Math.round(w / 26));
    for (i = 0; i < nh; i++) things.push({ k: 'house', x: Math.round((i + 0.2 + 0.6 * rnd()) * w / nh), y: Math.round(vy0 + 4 + rnd() * Math.max(1, vy1 - vy0 - 4)), ww: 7 + Math.floor(rnd() * 4), wh: 4 + Math.floor(rnd() * 2), roof: Math.floor(rnd() * BASE.roofs.length), n: i });
    var nt = Math.round(w / 9);
    for (i = 0; i < nt; i++) things.push({ k: 'tree', x: Math.floor(rnd() * w), y: Math.round(vy0 + 2 + rnd() * (vy1 - vy0 + 4)), r: 3 + Math.floor(rnd() * 2), v: rnd() });
    for (y = vy1 + 2; y < ty1; ) {   /* 가까운 숲: 줄마다 촘촘히, 아래로 갈수록 크게 */
      var k = (y - vy1) / Math.max(1, h - vy1), tr = Math.round(4 + 5 * k), stepx = Math.max(4, Math.round(tr * 1.35));
      for (x = -tr + Math.floor(rnd() * stepx); x < w + tr; x += stepx + Math.floor(rnd() * 3) - 1) things.push({ k: 'tree', x: x, y: y + Math.floor(rnd() * 3), r: tr + (rnd() < 0.3 ? 1 : 0), v: rnd(), near: true, deep: k });
      y += Math.max(3, Math.round(tr * 0.8));
    }
    things.sort(function (a, b) { return a.y - b.y || a.x - b.x; });
    var lit = [], litN = 0;
    things.forEach(function (o2) {
      if (o2.k === 'tree') {
        var v = o2.v, tint = o2.near ? 0.14 : 0.34, rampT = winter ? BASE.snowTree : season === 'autumn' && v < tint ? (v < tint / 2 ? BASE.warm : BASE.gold) : season === 'spring' && v < 0.2 ? BASE.pink : BASE.tree;
        var c0 = land(rampT[0]), c1 = land(rampT[1]), c2 = land(o2.near && rampT !== BASE.tree && !winter ? rampT[1] : rampT[2]), r = o2.r,
          deep = o2.near ? o2.deep : 0, dark = land(BASE.tree[0]), cyT = o2.y - r, hk = o2.near ? 0.3 : 0.55;   /* 가까운 숲은 빛 점을 작게 (잔잔하게) */
        for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy > r * r + 1) continue;
          var hi = (dx + 1) * (dx + 1) + (dy + 1) * (dy + 1) <= (r - 1) * (r - 1) * hk && dy < 0, lo = dx + dy > r * 0.7 || dy > r * 0.55;
          put(o2.x + dx, cyT + dy, deep > 0.82 ? dark : hi && deep < 0.5 ? c2 : lo ? c0 : c1);   /* 화면 맨 아래 (단추 · 발자국 손잡이 자리) 로 갈수록 빛 점이 없어지고 끝은 어두운 한 덩이 — 잔잔하게 */
        }
      } else {
        var ww = o2.ww, wh = o2.wh, x0 = o2.x - (ww >> 1), yb = o2.y, rh = (ww >> 1) + 1, roof = land(winter ? BASE.snow : BASE.roofs[o2.roof]), wall = land(BASE.wall), wallLo = land(BASE.wallLo);
        for (var yy = 0; yy < wh; yy++) for (var xx = 0; xx < ww; xx++) put(x0 + xx, yb - 1 - yy, xx >= ww - 2 ? wallLo : wall);
        for (yy = 0; yy < rh; yy++) for (xx = -1 - 0 + yy; xx <= ww - yy; xx++) put(x0 + xx, yb - wh - 1 - yy, yy === 0 ? land(BASE.win) : roof);   /* 박공지붕: 처마 한 줄은 어두운 선 */
        var wx = x0 + 1 + (o2.n % 2) * Math.max(1, ww - 5), wy = yb - wh + 1;
        if (ph === 'night' || ph === 'dusk') lit.push({ x: wx, y: wy, n: o2.n });
        put(wx, wy, land(BASE.win)); put(wx + 1, wy, land(BASE.win)); if (wh > 4) { put(wx, wy + 1, land(BASE.win)); put(wx + 1, wy + 1, land(BASE.win)); }
      }
    });
    /* 불 켜진 창: 밤 셋 · 노을 둘 (집이 나무에 가려도 창 두 칸은 다시 찍는다 — 멀리서 보이는 불빛) */
    var want = ph === 'night' ? 3 : 2, litC = idx(LIT);
    lit.sort(function (a, b) { return (hash('lit' + o.seed + a.n) % 97) - (hash('lit' + o.seed + b.n) % 97); });
    for (i = 0; i < lit.length && litN < want; i++, litN++) { put(lit[i].x, lit[i].y, litC); put(lit[i].x + 1, lit[i].y, litC); }
    /* 물결 줄 자리 (그릴 때마다 칸 번호로 옮긴다) */
    var dashes = [], nd = Math.round(w * seaH / 70);
    for (i = 0; i < nd; i++) { y = H0 + 2 + Math.floor(rnd() * Math.max(1, seaH - 3)); dashes.push([Math.floor(rnd() * w), y, 2 + Math.floor(rnd() * (y > split ? 4 : 2)), Math.floor(rnd() * 12)]); }
    return { ix: ix, w: w, h: h, H0: H0, shore: shore, hi: land(BASE.seaHi), foam: land(BASE.foam), dashes: dashes };
  }
  /* ── 부드러운 수채화/동화 원경 (Soft Toy 3D 전용 · 결정적 · DOM 없음) ── */
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) { var t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
  function mixRgb(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  var SOFT_PAL = {
    day:   { sky: [[102, 146, 186], [136, 178, 206], [186, 212, 222], [220, 228, 222]], wet: [[104, 122, 134], [132, 149, 158], [164, 176, 180], [188, 196, 196]],
      cloudHi: [244, 240, 232], cloudLo: [188, 204, 216], cloudWetHi: [204, 210, 214], cloudWetLo: [148, 160, 168],
      seaFar: [110, 156, 188], seaNear: [84, 128, 164], seaHi: [208, 228, 232], foam: [238, 235, 226], sand: [218, 194, 162],
      hillA: [122, 160, 108], hillB: [94, 134, 88], snowA: [224, 218, 208], snowB: [202, 196, 186], autA: [176, 152, 94], autB: [146, 114, 72],
      wall: [232, 218, 196], roofs: [[194, 106, 92], [168, 118, 92], [108, 142, 172], [202, 150, 90]], win: [88, 70, 68] },
    dawn:  { sky: [[92, 110, 150], [148, 132, 168], [216, 164, 176], [238, 208, 186]], wet: [[92, 108, 122], [118, 134, 146], [150, 162, 170], [178, 184, 188]],
      cloudHi: [246, 226, 212], cloudLo: [176, 146, 170], cloudWetHi: [188, 192, 198], cloudWetLo: [132, 144, 154],
      seaFar: [126, 146, 180], seaNear: [96, 118, 154], seaHi: [238, 206, 190], foam: [236, 226, 218], sand: [208, 182, 154],
      hillA: [108, 136, 104], hillB: [82, 108, 86], snowA: [212, 204, 202], snowB: [186, 178, 182], autA: [158, 128, 92], autB: [124, 94, 72],
      wall: [218, 198, 176], roofs: [[172, 92, 92], [148, 104, 88], [92, 118, 148], [176, 128, 84]], win: [76, 58, 62] },
    dusk:  { sky: [[56, 54, 92], [104, 76, 122], [172, 104, 122], [222, 154, 108]], wet: [[52, 64, 78], [76, 90, 104], [106, 118, 128], [134, 142, 148]],
      cloudHi: [236, 178, 138], cloudLo: [122, 86, 124], cloudWetHi: [148, 154, 162], cloudWetLo: [92, 104, 116],
      seaFar: [98, 82, 128], seaNear: [64, 62, 104], seaHi: [228, 168, 124], foam: [218, 174, 166], sand: [176, 136, 108],
      hillA: [82, 96, 84], hillB: [56, 72, 68], snowA: [182, 172, 176], snowB: [146, 140, 150], autA: [132, 96, 72], autB: [94, 68, 56],
      wall: [188, 158, 134], roofs: [[142, 72, 76], [116, 78, 68], [72, 88, 118], [148, 100, 64]], win: [60, 44, 52] },
    night: { sky: [[20, 26, 48], [28, 40, 68], [38, 54, 86], [50, 68, 102]], wet: [[18, 24, 38], [26, 36, 52], [36, 48, 66], [48, 62, 78]],
      cloudHi: [64, 82, 112], cloudLo: [34, 46, 72], cloudWetHi: [54, 66, 84], cloudWetLo: [30, 40, 56],
      seaFar: [34, 50, 82], seaNear: [24, 36, 62], seaHi: [88, 116, 152], foam: [84, 108, 138], sand: [52, 62, 76],
      hillA: [36, 52, 58], hillB: [24, 38, 46], snowA: [106, 122, 138], snowB: [76, 92, 110], autA: [54, 52, 54], autB: [38, 38, 44],
      wall: [74, 86, 98], roofs: [[64, 46, 58], [58, 50, 56], [46, 58, 82], [72, 58, 50]], win: [24, 28, 40] }
  };
  var softCache = { key: '', base: null, meta: null };
  function blendPx(d, w, h, x, y, col, a) {
    if (x < 0 || x >= w || y < 0 || y >= h || a <= 0.002) return;
    if (a > 1) a = 1;
    var q = (y * w + x) * 4, ia = 1 - a;
    d[q] = d[q] * ia + col[0] * a; d[q + 1] = d[q + 1] * ia + col[1] * a; d[q + 2] = d[q + 2] * ia + col[2] * a; d[q + 3] = 255;
  }
  function paintSoft(w, h, o) {
    var ph = phase(o.hour), wet = o.weather === 'rain' || o.weather === 'drizzle', snowy = o.weather === 'snow', season = o.season || 'summer', winter = season === 'winter' || snowy;
    var key = ['S', w, h, ph, wet ? 'w' : snowy ? 's' : 'c', season, o.seed || '', o.horizon || 0.5].join('|');
    var P = SOFT_PAL[ph], base, meta, x, y, i, q;
    if (softCache.key === key && softCache.base) {
      base = softCache.base; meta = softCache.meta;
    } else {
      var rnd = mkRng(hash('svista|' + o.seed + '|' + w + 'x' + h)), rndS = mkRng(hash('sstars|' + o.seed + '|' + w + 'x' + h)), rndC = mkRng(hash('sclouds|' + o.seed + '|' + w + 'x' + h));
      base = new Uint8ClampedArray(w * h * 4);
      var H0 = Math.max(12, Math.min(h - 32, Math.round(h * (o.horizon > 0 && o.horizon < 1 ? o.horizon : 0.5))));
      var low = h - H0, seaH = Math.max(10, Math.round(low * 0.30)), y1 = H0 + seaH;
      var sk = wet || snowy ? P.wet : P.sky;
      /* 1. 부드러운 하늘 4단 그라데이션 */
      for (y = 0; y < H0; y++) {
        var ty = y / Math.max(1, H0 - 1), c;
        if (ty < 0.40) c = mixRgb(sk[0], sk[1], ty / 0.40);
        else if (ty < 0.78) c = mixRgb(sk[1], sk[2], (ty - 0.40) / 0.38);
        else c = mixRgb(sk[2], sk[3], (ty - 0.78) / 0.22);
        var r0 = c[0] | 0, g0 = c[1] | 0, b0 = c[2] | 0;
        for (x = 0; x < w; x++) { q = (y * w + x) * 4; base[q] = r0; base[q + 1] = g0; base[q + 2] = b0; base[q + 3] = 255; }
      }
      /* 2. 밤하늘 별 & 부드러운 달 */
      if (ph === 'night' && !wet && !snowy) {
        var ns = Math.round(w * H0 / 700), stCol = [232, 236, 244];
        for (i = 0; i < ns; i++) {
          var sx = Math.floor(rndS() * w), sy = Math.floor(rndS() * H0 * 0.86), br = 0.25 + rndS() * 0.65;
          blendPx(base, w, h, sx, sy, stCol, br);
          if (br > 0.65) { blendPx(base, w, h, sx - 1, sy, stCol, br * 0.28); blendPx(base, w, h, sx + 1, sy, stCol, br * 0.28); blendPx(base, w, h, sx, sy - 1, stCol, br * 0.28); blendPx(base, w, h, sx, sy + 1, stCol, br * 0.28); }
        }
        var mx = Math.round(w * 0.19), my = Math.max(12, Math.round(H0 * 0.22)), mr = Math.max(5, Math.round(Math.min(w, h) * 0.028));
        for (var dy = -mr * 2; dy <= mr * 2; dy++) for (var dx = -mr * 2; dx <= mr * 2; dx++) {
          var dist = Math.hypot(dx, dy);
          if (dist < mr * 2) blendPx(base, w, h, mx + dx, my + dy, [242, 228, 194], Math.pow(1 - dist / (mr * 2), 2.4) * 0.26);
          if (dist <= mr + 0.8) {
            var cut = Math.hypot(dx - mr * 0.42, dy + mr * 0.16);
            var ma = (1 - smoothstep(mr - 0.8, mr + 0.8, dist)) * smoothstep(mr * 0.72, mr * 0.96, cut);
            blendPx(base, w, h, mx + dx, my + dy, [246, 234, 202], ma);
          }
        }
      }
      /* 3. 부드러운 수채화 몽글 구름 */
      var cHi = wet || snowy ? P.cloudWetHi : P.cloudHi, cLo = wet || snowy ? P.cloudWetLo : P.cloudLo;
      var nc = Math.max(3, Math.round(w / 85)) + (wet || snowy ? 2 : 0);
      var clSc = Math.min(2.2, Math.max(1, Math.min(w, h) / 300));
      for (i = 0; i < nc; i++) {
        var cx0 = Math.floor(rndC() * w), cy0 = Math.round(H0 * (0.14 + 0.56 * rndC())), np = 3 + Math.floor(rndC() * 3), puffs = [], span = 0;
        for (var j = 0; j < np; j++) { var pr = Math.max(6, Math.round((7 + rndC() * 8) * clSc)); puffs.push([span, pr]); span += Math.round(pr * (0.85 + rndC() * 0.35)); }
        var ox = cx0 - (span >> 1), maxR = Math.max.apply(null, puffs.map(function (p) { return p[1]; }));
        for (var cy2 = -maxR - 2; cy2 <= Math.round(maxR * 0.35); cy2++) for (var cx2 = -maxR - 2; cx2 <= span + maxR + 2; cx2++) {
          var den = 0;
          for (j = 0; j < np; j++) {
            var ddx = (cx2 - puffs[j][0]) / (puffs[j][1] * 1.25), ddy = (cy2 + puffs[j][1] * 0.15) / (puffs[j][1] * 0.72);
            var d2 = ddx * ddx + ddy * ddy;
            if (d2 < 1) den = Math.max(den, Math.pow(1 - d2, 1.35));
          }
          if (den > 0.02 && cy0 + cy2 < H0 - 2) {
            var flat = 1 - smoothstep(0, maxR * 0.34, cy2);
            var ca = smoothstep(0.08, 0.58, den) * flat * (wet || snowy ? 0.55 : 0.78);
            var shade = smoothstep(-maxR * 0.6, maxR * 0.22, cy2);
            blendPx(base, w, h, ox + cx2, cy0 + cy2, mixRgb(cHi, cLo, shade * 0.65), ca);
          }
        }
      }
      /* 4. 부드러운 바다 그라데이션 & 해안선 */
      var p1 = rnd() * 6.28, p2 = rnd() * 6.28, shore = new Float32Array(w), hill1 = new Float32Array(w), hill2 = new Float32Array(w);
      var sandH = Math.max(5, Math.round(low * 0.075));
      var hA = winter ? P.snowA : season === 'autumn' ? P.autA : P.hillA;
      var hB = winter ? P.snowB : season === 'autumn' ? P.autB : P.hillB;
      var farSea = wet || snowy ? mixRgb(P.seaFar, P.wet[1], 0.45) : P.seaFar;
      var nearSea = wet || snowy ? mixRgb(P.seaNear, P.wet[0], 0.45) : P.seaNear;
      for (x = 0; x < w; x++) {
        shore[x] = y1 + 2.4 * Math.sin(x / (w * 0.09) + p1) + 1.5 * Math.sin(x / (w * 0.04) + p2);
        hill1[x] = shore[x] + sandH + 2.2 * Math.sin(x / (w * 0.11) + p2);
        hill2[x] = hill1[x] + low * 0.24 + 5.0 * Math.sin(x / (w * 0.14) + p1 + 1.4);
      }
      for (y = H0; y < h; y++) {
        var sty = (y - H0) / Math.max(1, seaH);
        var sc = mixRgb(mixRgb(sk[3], farSea, 0.62), nearSea, Math.min(1, sty));
        for (x = 0; x < w; x++) {
          var sy0 = shore[x], sb = hill1[x], h2 = hill2[x], col;
          if (y < sy0 - 1) {
            col = sc;
          } else if (y < sb) {
            var tSand = smoothstep(sy0 - 1, sy0 + 1.5, y);
            col = mixRgb(sc, P.sand, tSand);
          } else if (y < h2) {
            var tH1 = smoothstep(sb - 1.2, sb + 1.5, y);
            var gGrad = Math.max(0, Math.min(1, (y - sb) / Math.max(1, h2 - sb)));
            col = mixRgb(P.sand, mixRgb(hA, hB, gGrad * 0.35), tH1);
          } else {
            var tH2 = smoothstep(h2 - 2, h2 + 2.5, y);
            var deepG = Math.max(0, Math.min(1, (y - h2) / Math.max(1, h - h2)));
            col = mixRgb(mixRgb(hA, hB, 0.35), mixRgb(hB, [Math.max(10, hB[0] - 26), Math.max(12, hB[1] - 24), Math.max(16, hB[2] - 22)], deepG * 0.72), tH2);
          }
          q = (y * w + x) * 4; base[q] = col[0] | 0; base[q + 1] = col[1] | 0; base[q + 2] = col[2] | 0; base[q + 3] = 255;
        }
      }
      /* 5. 입체적이고 자연스러운 먼 마을 지붕 & 층진 나무 실루엣 */
      var scF = Math.min(2.2, Math.max(1, Math.min(w, h) / 340)), vy0 = y1 + sandH + Math.round(5 * scF), vy1 = y1 + Math.round(low * 0.44);
      var nh = Math.max(4, Math.round(w / (36 * scF))), objs = [];
      for (i = 0; i < nh; i++) objs.push({ k: 'house', x: Math.round((i + 0.25 + 0.5 * rnd()) * w / nh), y: Math.round(vy0 + 4 * scF + rnd() * Math.max(2, vy1 - vy0 - 4 * scF)), ww: Math.round((8 + rnd() * 4) * scF), wh: Math.round((4.5 + rnd() * 2) * scF), roof: Math.floor(rnd() * P.roofs.length), n: i });
      var nt = Math.round(w / (11 * scF));
      for (i = 0; i < nt; i++) objs.push({ k: 'tree', x: Math.floor(rnd() * w), y: Math.round(vy0 + 2 * scF + rnd() * (vy1 - vy0 + 8 * scF)), r: Math.max(4, Math.round((3.8 + rnd() * 2.5) * scF)), v: rnd() });
      for (var ty = vy1 + Math.round(4 * scF); ty < h + Math.round(10 * scF); ) {
        var dk = (ty - vy1) / Math.max(1, h - vy1), tr = Math.round((5 + 6 * dk) * scF), stepx = Math.max(6, Math.round(tr * 1.45));
        for (x = -tr + Math.floor(rnd() * stepx); x < w + tr; x += stepx + Math.floor(rnd() * 5) - 2) {
          var jy = Math.round((rnd() - 0.5) * tr * 0.75), jr = Math.max(4, Math.round(tr * (0.78 + rnd() * 0.44)));
          objs.push({ k: 'tree', x: x + Math.round((rnd() - 0.5) * tr * 0.4), y: ty + jy, r: jr, v: rnd(), near: true, deep: dk });
        }
        ty += Math.max(5, Math.round(tr * 0.85));
      }
      objs.sort(function (a, b) { return a.y - b.y || a.x - b.x; });
      var litCol = [245, 208, 128];
      objs.forEach(function (ob) {
        if (ob.k === 'tree') {
          var r = ob.r, cyT = Math.round(ob.y - r * 0.85), oxT = Math.round(ob.x);
          var baseT = winter ? mixRgb(P.hillB, P.snowA, 0.24) : (season === 'autumn' && ob.v < 0.35 ? [184, 118, 66] : (season === 'spring' && ob.v < 0.22 ? [226, 168, 184] : P.hillB));
          if (ob.near && ob.deep > 0.55) baseT = mixRgb(baseT, [Math.max(12, hB[0] - 32), Math.max(14, hB[1] - 28), Math.max(18, hB[2] - 24)], ob.deep * 0.65);
          var tint = (ob.v - 0.5) * 18;
          baseT = [Math.max(12, Math.min(245, baseT[0] + tint * 0.6)), Math.max(12, Math.min(245, baseT[1] + tint)), Math.max(12, Math.min(245, baseT[2] + tint * 0.5))];
          var hiT = winter ? mixRgb(baseT, P.snowA, 0.32) : mixRgb(baseT, [242, 236, 212], 0.24);
          var loT = [baseT[0] * 0.68, baseT[1] * 0.71, baseT[2] * 0.75];
          var trW = Math.max(1, Math.round(r * 0.16)), trH = Math.max(2, Math.round(r * 0.32));
          for (var ty2 = 0; ty2 < trH; ty2++) for (var tx2 = -trW; tx2 <= trW; tx2++) blendPx(base, w, h, oxT + tx2, Math.round(ob.y) - ty2, P.win, 0.65);
          var rOut = r + 0.85, rOut2 = rOut * rOut, invR = 1 / Math.max(1, r);
          for (var dy = -r - 1; dy <= r + 1; dy++) {
            var pyT = cyT + dy; if (pyT < 0 || pyT >= h) continue;
            for (var dx = -r - 1; dx <= r + 1; dx++) {
              var pxT = oxT + dx; if (pxT < 0 || pxT >= w) continue;
              var d2 = dx * dx + dy * dy;
              if (d2 > rOut2) continue;
              var d = Math.sqrt(d2);
              var a = 1 - smoothstep(r - 0.7, r + 0.8, d);
              var lt = Math.max(0, Math.min(1, (-dx * 0.52 - dy * 0.72) * invR * 0.68 + 0.45));
              var tc = lt > 0.55 ? mixRgb(baseT, hiT, (lt - 0.55) * 1.35) : mixRgb(loT, baseT, lt / 0.55);
              blendPx(base, w, h, pxT, pyT, tc, a * 0.94);
            }
          }
        } else {
          var ww = ob.ww, wh = ob.wh, x0 = ob.x - (ww >> 1), yb = ob.y, rh = Math.max(3, Math.round(ww * 0.45));
          var rfC = winter ? P.snowA : P.roofs[ob.roof];
          for (var yy = 0; yy < wh; yy++) for (var xx = 0; xx < ww; xx++) blendPx(base, w, h, x0 + xx, yb - 1 - yy, xx > ww * 0.72 ? mixRgb(P.wall, P.win, 0.22) : P.wall, 0.94);
          for (var ry = 0; ry < rh; ry++) {
            var pad = (ry / rh) * (ww * 0.52);
            for (var rx = Math.floor(pad) - 1; rx <= Math.ceil(ww - pad); rx++) blendPx(base, w, h, x0 + rx, yb - wh - 1 - ry, ry === 0 ? P.win : rfC, 0.95);
          }
          var wx = x0 + Math.round(ww * 0.34), wy = yb - Math.round(wh * 0.65), isLit = (ph === 'night' || ph === 'dusk') && (hash('slit' + ob.n) % 3 !== 0);
          var wCol = isLit ? litCol : P.win;
          for (var wy2 = 0; wy2 < Math.max(2, Math.round(scF * 1.5)); wy2++) for (var wx2 = 0; wx2 < Math.max(2, Math.round(scF * 1.5)); wx2++) blendPx(base, w, h, wx + wx2, wy + wy2, wCol, 0.95);
        }
      });
      var dashes = [], nd = Math.round(w * seaH / (120 * scF));
      for (i = 0; i < nd; i++) dashes.push([rnd() * w, H0 + 2 + rnd() * Math.max(2, seaH - 4), (3 + rnd() * 5) * scF, rnd() * 6.28]);
      meta = { H0: H0, shore: shore, seaHi: P.seaHi, foam: P.foam, dashes: dashes };
      softCache.key = key; softCache.base = base; softCache.meta = meta;
    }
    var out = new Uint8ClampedArray(base), t = Math.max(0, +o.t || 0);
    /* 잔잔한 물결 반짝임 & 부드러운 파도 거품 */
    for (i = 0; i < meta.dashes.length; i++) {
      var d = meta.dashes[i], ph2 = Math.sin(t * 1.4 + d[3]);
      if (ph2 < -0.1) continue;
      var sx = d[0] + Math.sin(t * 0.8 + d[3]) * 2.5, py = Math.round(d[1]), len = d[2], al = (ph2 + 0.1) * 0.38;
      for (var dx = 0; dx < len; dx++) {
        var px = Math.round(sx + dx);
        if (px >= 0 && px < w && py < meta.shore[px] - 1.5) blendPx(out, w, h, px, py, meta.seaHi, al * Math.sin(Math.PI * (dx + 0.5) / len));
      }
    }
    for (x = 0; x < w; x++) {
      var fy = meta.shore[x] - 0.8 + Math.sin(t * 1.6 + x * 0.07) * 0.9;
      blendPx(out, w, h, x, Math.round(fy), meta.foam, 0.35 + 0.2 * Math.sin(t * 1.2 + x * 0.11));
    }
    return { w: w, h: h, d: out };
  }

  var cache = { key: '', L: null };
  function paint(w, h, o) {
    o = o || {}; w = Math.max(8, w | 0); h = Math.max(40, h | 0);
    if (o.soft) return paintSoft(w, h, o);
    var key = [w, h, phase(o.hour), o.weather || 'clear', o.season || 'summer', o.seed, o.horizon || 0.5].join('|'), L = cache.key === key ? cache.L : null;
    if (!L) { L = layer(w, h, o); cache.key = key; cache.L = L; }
    var ix = L.ix.slice(), k = frame(o.t), i, x;
    /* 느린 계단 물결: 짧은 밝은 줄이 칸마다 한 px 씩 흔들리고 가끔 쉰다 · 물거품 선은 두 칸에 한 번 한 px 밀려왔다 간다 */
    for (i = 0; i < L.dashes.length; i++) {
      var d = L.dashes[i], ph2 = (k + d[3]) % 12; if (ph2 >= 9) continue;
      var sx = d[0] + (ph2 % 3) - 1;
      for (x = 0; x < d[2]; x++) { var px = sx + x, py = d[1]; if (px >= 0 && px < w && py < L.shore[px] - 1) ix[py * w + px] = L.hi; }
    }
    for (x = 0; x < w; x++) { var fy = L.shore[x] - 1 + (((k >> 1) + (x >> 3)) % 2); if (fy > L.H0 && fy < h && hash('f' + (x >> 1)) % 5 !== 0) ix[fy * w + x] = L.foam; }
    var out = new Uint8ClampedArray(w * h * 4);
    for (i = 0; i < w * h; i++) { var c = A_RGB[ix[i]], q = i * 4; out[q] = c[0]; out[q + 1] = c[1]; out[q + 2] = c[2]; out[q + 3] = 255; }
    return { w: w, h: h, d: out };
  }
  return { paint: paint, phase: phase, frame: frame, FPS: FPS, PALETTE: APOLLO.slice() };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = VISTA;
