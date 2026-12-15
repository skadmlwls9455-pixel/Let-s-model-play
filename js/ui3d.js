/* js/ui3d.js — Three.js 기반 3D 수공예 미니어처 모델러 & 마법 가방 3D 인터랙티브 스테이지
 *
 * 규칙:
 *  - AI 생성형 이미지 0장 · 100% 코드 기반 Three.js 3D 모델링 + 절차적 Canvas 텍스처
 *  - 비결정적 난수 절대 금지 (결정적 해시·LCG만 사용)
 *  - 평소 게임 중엔 WebGL 컨텍스트 1개 유지 (HUD 아이콘은 tools/bake-ui3d.py 사전 베이크 PNG 사용, 0ms 부팅)
 *  - 마법 가방(#knapsack-pop)이 열려 있을 때만(메인 장면 pause 상태) 라이브 3D 스테이지 렌더(이중 황금 빛줄기 셰이더 + 3D 입자 + 호버 턴테이블)
 */
var UI3D = (function () {
  'use strict';

  var CACHE = {};      /* 베이크된 256x256 PNG dataURL 캐시 { key: dataURL } */
  var TEX = {};        /* 절차적 캔버스 텍스처 캐시 */
  var baked = false;
  var baking = false;

  /* ── 결정적 해시 / 난수 ── */
  function hash(n) {
    var x = (n ^ 0x9e3779b9) >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }
  function mkRand(seed) {
    var s = (seed >>> 0) || 1;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }

  function hasTHREE() { return typeof THREE !== 'undefined' && THREE && typeof THREE.WebGLRenderer === 'function'; }

  /* ── 절차적 PBR 텍스처 (알베도 · 범프 · 러프니스) ── */
  function makeCanvasTex(key, w, h, drawFn, opts) {
    if (TEX[key]) return TEX[key];
    var o = opts || {};
    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d');
    if (ctx) drawFn(ctx, w, h);
    var t = new THREE.CanvasTexture(cv);
    if (!o.linear) {
      if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
      else if ('encoding' in t && THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    }
    if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    t.needsUpdate = true;
    TEX[key] = t;
    return t;
  }

  /* 가죽 알베도 + 자갈결 범프 (스티치 유무 분리) */
  function texLeather(name, topCol, botCol, stitch) {
    return makeCanvasTex('leather_' + name, 256, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, topCol); gr.addColorStop(0.55, botCol); gr.addColorStop(1, '#3b1c0c');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      /* 따뜻한 가장자리 태닝(burnish) 비네트 */
      var rg = g.createRadialGradient(w * 0.45, h * 0.4, w * 0.12, w * 0.5, h * 0.5, w * 0.72);
      rg.addColorStop(0, 'rgba(255,222,175,0.14)');
      rg.addColorStop(0.7, 'rgba(0,0,0,0)');
      rg.addColorStop(1, 'rgba(24,10,4,0.34)');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
      var rnd = mkRand(name.length * 911 + 29);
      for (var i = 0; i < 1100; i++) {
        var x = rnd() * w, y = rnd() * h, r = 0.9 + rnd() * 2.5;
        g.fillStyle = rnd() > 0.48 ? 'rgba(255,228,188,0.06)' : 'rgba(26,11,4,0.10)';
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      /* 미세 가죽 주름선 */
      g.strokeStyle = 'rgba(28,12,4,0.09)'; g.lineWidth = 1.2;
      for (var c = 0; c < 22; c++) {
        var sy = rnd() * h;
        g.beginPath(); g.moveTo(0, sy);
        g.bezierCurveTo(w * 0.35, sy + (rnd() - 0.5) * 16, w * 0.65, sy + (rnd() - 0.5) * 16, w, sy + (rnd() - 0.5) * 10);
        g.stroke();
      }
      if (stitch) {
        g.strokeStyle = 'rgba(22,10,4,0.34)'; g.lineWidth = 12; g.strokeRect(4, 4, w - 8, h - 8);
        /* 바늘구멍 음영 + 크림 린넨 실 박음질 */
        g.save();
        g.strokeStyle = 'rgba(20,8,3,0.48)'; g.lineWidth = 5; g.setLineDash([10, 8]);
        g.strokeRect(18, 18, w - 36, h - 36);
        g.strokeStyle = 'rgba(246,225,184,0.88)'; g.lineWidth = 3.2; g.setLineDash([9, 9]);
        g.strokeRect(17, 17, w - 34, h - 34);
        g.restore();
      }
    }, { repeat: !stitch });
  }

  function texLeatherBump(stitch) {
    return makeCanvasTex('leather_bump_' + (stitch ? 's' : 'p'), 128, 128, function (g, w, h) {
      g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
      var rnd = mkRand(stitch ? 401 : 409);
      for (var i = 0; i < 600; i++) {
        var v = Math.floor(105 + rnd() * 48);
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 2.2, 0, Math.PI * 2); g.fill();
      }
      if (stitch) {
        g.strokeStyle = '#383838'; g.lineWidth = 3; g.setLineDash([5, 4]);
        g.strokeRect(9, 9, w - 18, h - 18);
      }
    }, { repeat: !stitch, linear: true });
  }

  /* 원목 결 알베도 + 범프 */
  function texWood(name, base, dark, hi) {
    return makeCanvasTex('wood_' + name, 256, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, dark); gr.addColorStop(0.25, base); gr.addColorStop(0.55, hi || base); gr.addColorStop(1, dark);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      var rnd = mkRand(name.length * 577 + 53);
      for (var y = 0; y < h; y += 2) {
        g.strokeStyle = (y % 6 === 0) ? (hi || base) : dark;
        g.globalAlpha = 0.14 + rnd() * 0.22;
        g.lineWidth = 1.1 + rnd() * 1.8;
        g.beginPath(); g.moveTo(0, y);
        g.bezierCurveTo(w * 0.3, y + (rnd() - 0.5) * 9, w * 0.7, y + (rnd() - 0.5) * 9, w, y + (rnd() - 0.5) * 4);
        g.stroke();
      }
      /* 옹이(목재 나이테) 1~2개 */
      g.globalAlpha = 0.16; g.strokeStyle = dark; g.lineWidth = 1.8;
      for (var k = 0; k < 2; k++) {
        var kx = (0.28 + k * 0.45) * w, ky = (0.3 + rnd() * 0.45) * h;
        for (var r = 4; r <= 18; r += 4) {
          g.beginPath(); g.ellipse(kx, ky, r * 2.1, r * 0.65, 0.08, 0, Math.PI * 2); g.stroke();
        }
      }
      g.globalAlpha = 1;
    }, { repeat: true });
  }

  function texWoodBump() {
    return makeCanvasTex('wood_bump', 128, 128, function (g, w, h) {
      g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
      var rnd = mkRand(811);
      for (var y = 0; y < h; y += 2) {
        var v = Math.floor(104 + rnd() * 48);
        g.strokeStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (rnd() - 0.5) * 3); g.stroke();
      }
    }, { repeat: true, linear: true });
  }

  /* 황마 리넨 직조 알베도 + 범프 */
  function texLinen(name, base) {
    return makeCanvasTex('linen_' + name, 128, 128, function (g, w, h) {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      var rnd = mkRand(name.length * 313 + 7);
      for (var i = 0; i < w; i += 4) {
        g.fillStyle = (i % 8 === 0) ? 'rgba(84,54,28,0.22)' : 'rgba(255,245,224,0.12)';
        g.fillRect(i, 0, 1.8, h);
        g.fillRect(0, i, w, 1.8);
      }
      for (var d = 0; d < 240; d++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(255,244,220,0.08)' : 'rgba(72,46,22,0.10)';
        g.fillRect(rnd() * w, rnd() * h, 3, 2);
      }
    }, { repeat: true });
  }

  function texLinenBump() {
    return makeCanvasTex('linen_bump', 96, 96, function (g, w, h) {
      g.fillStyle = '#787878'; g.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 4) {
        for (var x = 0; x < w; x += 4) {
          var hi = (((x + y) / 4) % 2 === 0);
          g.fillStyle = hi ? '#a8a8a8' : '#585858';
          g.fillRect(x, y, 3, 2);
        }
      }
    }, { repeat: true, linear: true });
  }

  function texCork() {
    return makeCanvasTex('cork_board', 128, 128, function (g, w, h) {
      g.fillStyle = '#b98856'; g.fillRect(0, 0, w, h);
      var rnd = mkRand(619);
      for (var i = 0; i < 650; i++) {
        var r = 1.2 + rnd() * 3.4;
        g.fillStyle = rnd() > 0.55 ? 'rgba(130,84,42,0.32)' : (rnd() > 0.3 ? 'rgba(224,184,132,0.28)' : 'rgba(92,58,28,0.28)');
        g.beginPath(); g.ellipse(rnd() * w, rnd() * h, r, r * 0.72, rnd() * Math.PI, 0, Math.PI * 2); g.fill();
      }
    }, { repeat: true });
  }

  /* 256×256 탐험 일지 좌/우 페이지 (바닷가 지도 + 문어 스케치) */
  function texJournalPage(side) {
    return makeCanvasTex('page_j_' + side, 256, 256, function (g, w, h) {
      var gr = g.createLinearGradient(side === 'L' ? w : 0, 0, side === 'L' ? 0 : w, 0);
      gr.addColorStop(0, '#c6ab80');
      gr.addColorStop(0.14, '#efe0be');
      gr.addColorStop(0.88, '#f5ead1');
      gr.addColorStop(1, '#d9c194');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(104,70,40,0.34)'; g.lineWidth = 3;
      g.strokeRect(16, 16, w - 32, h - 32);
      if (side === 'L') {
        /* 왼쪽 페이지: 손그림 해안 지도 + 나침반 + 작은 빨간 문어 삽화 */
        g.fillStyle = 'rgba(116,174,186,0.34)';
        g.beginPath(); g.moveTo(28, 150); g.bezierCurveTo(90, 124, 155, 174, 228, 138); g.lineTo(228, 224); g.lineTo(28, 224); g.closePath(); g.fill();
        g.strokeStyle = '#3b6a7a'; g.lineWidth = 3.2;
        g.beginPath(); g.moveTo(28, 150); g.bezierCurveTo(90, 124, 155, 174, 228, 138); g.stroke();
        /* 점선 산책 경로 */
        g.save(); g.strokeStyle = '#9e3e2c'; g.lineWidth = 3.5; g.setLineDash([7, 7]);
        g.beginPath(); g.moveTo(56, 108); g.quadraticCurveTo(126, 56, 198, 108); g.stroke();
        g.restore();
        /* 작은 문어 스탬프 */
        g.fillStyle = '#cf4636';
        g.beginPath(); g.arc(124, 86, 22, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#251a18';
        g.beginPath(); g.arc(116, 86, 3.5, 0, Math.PI * 2); g.arc(132, 86, 3.5, 0, Math.PI * 2); g.fill();
        /* 지도 별표 */
        g.fillStyle = '#c48a2e';
        g.beginPath(); g.arc(198, 108, 8, 0, Math.PI * 2); g.fill();
      } else {
        /* 오른쪽 페이지: 정갈한 잉크 필기 줄 + 머리 장식 */
        g.fillStyle = '#9e452b';
        g.fillRect(34, 38, 92, 9);
        g.strokeStyle = 'rgba(72,46,26,0.68)'; g.lineWidth = 4.5; g.lineCap = 'round';
        for (var r = 0; r < 7; r++) {
          var yy = 72 + r * 22;
          g.beginPath(); g.moveTo(34, yy);
          g.lineTo(w - (r === 6 ? 94 : 38 + (r % 3) * 16), yy);
          g.stroke();
        }
      }
    });
  }

  /* 거북 등딱지 상감 육각 모자이크 */
  function texTurtleShell() {
    return makeCanvasTex('turtle_shell_hi', 256, 256, function (g, w, h) {
      var gr = g.createRadialGradient(w * 0.44, h * 0.36, 12, w * 0.5, h * 0.5, w * 0.6);
      gr.addColorStop(0, '#6bc9b8'); gr.addColorStop(0.55, '#358c7e'); gr.addColorStop(1, '#1b4f49');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      function hex(cx, cy, rad) {
        g.beginPath();
        for (var i = 0; i < 6; i++) {
          var a = i * Math.PI / 3 - Math.PI / 6;
          var px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
        g.fillStyle = 'rgba(255,244,210,0.08)'; g.fill();
        g.strokeStyle = '#ead4a2'; g.lineWidth = 7; g.stroke();
        g.strokeStyle = 'rgba(30,72,66,0.45)'; g.lineWidth = 2; g.stroke();
      }
      hex(128, 128, 46);
      for (var k = 0; k < 6; k++) {
        var a2 = k * Math.PI / 3;
        hex(128 + Math.cos(a2) * 84, 128 + Math.sin(a2) * 84, 42);
      }
    });
  }

  /* 256×256 항해 나침반 상아색 문자판 */
  function texCompassDial() {
    return makeCanvasTex('compass_dial_hi', 256, 256, function (g, w, h) {
      var cx = w / 2, cy = h / 2;
      var gr = g.createRadialGradient(cx, cy, 8, cx, cy, 122);
      gr.addColorStop(0, '#fcf3df'); gr.addColorStop(0.76, '#e2cb9f'); gr.addColorStop(1, '#a98752');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 124, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#533519'; g.lineWidth = 5;
      g.beginPath(); g.arc(cx, cy, 108, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = 'rgba(83,53,25,0.42)'; g.lineWidth = 2.5;
      g.beginPath(); g.arc(cx, cy, 88, 0, Math.PI * 2); g.stroke();
      /* 8방위 나침반 장미(Compass Rose) */
      for (var p = 0; p < 8; p++) {
        var pa = p * Math.PI / 4, big = (p % 2 === 0);
        var len = big ? 76 : 48, hw = big ? 13 : 8;
        g.save(); g.translate(cx, cy); g.rotate(pa);
        g.fillStyle = big ? '#6b4420' : '#966c3e';
        g.beginPath(); g.moveTo(0, -len); g.lineTo(hw, 0); g.lineTo(0, 0); g.closePath(); g.fill();
        g.fillStyle = big ? '#d8b476' : '#c69d60';
        g.beginPath(); g.moveTo(0, -len); g.lineTo(-hw, 0); g.lineTo(0, 0); g.closePath(); g.fill();
        g.restore();
      }
      for (var i = 0; i < 32; i++) {
        var a = i * Math.PI / 16, maj = (i % 8 === 0), mid = (i % 4 === 0);
        g.strokeStyle = maj ? '#4a2b12' : 'rgba(83,53,25,0.58)';
        g.lineWidth = maj ? 5 : (mid ? 3.2 : 1.8);
        var r0 = maj ? 82 : (mid ? 92 : 98);
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        g.lineTo(cx + Math.cos(a) * 108, cy + Math.sin(a) * 108);
        g.stroke();
      }
    });
  }

  function texPinNote() {
    return makeCanvasTex('pin_note_hi', 256, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, '#f7ebd1'); gr.addColorStop(1, '#dfc89e');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(116,80,44,0.3)'; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20);
      g.fillStyle = '#c86c28';
      g.beginPath(); g.arc(54, 62, 16, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#52341d'; g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(90, 62); g.lineTo(208, 62); g.stroke();
      g.strokeStyle = 'rgba(82,52,29,0.62)'; g.lineWidth = 6.5;
      g.beginPath(); g.moveTo(42, 114); g.lineTo(206, 114); g.stroke();
      g.beginPath(); g.moveTo(42, 154); g.lineTo(182, 154); g.stroke();
      g.beginPath(); g.moveTo(42, 194); g.lineTo(148, 194); g.stroke();
    });
  }

  function texPolaroid() {
    return makeCanvasTex('polaroid_sea_hi', 256, 256, function (g, w, h) {
      g.fillStyle = '#f5ebd8'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(92,68,46,0.22)'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
      var sky = g.createLinearGradient(20, 20, 20, 136);
      sky.addColorStop(0, '#5a9cb8'); sky.addColorStop(0.55, '#efb980'); sky.addColorStop(1, '#e38562');
      g.fillStyle = sky; g.fillRect(20, 20, w - 40, 116);
      g.fillStyle = '#fff0b8'; g.beginPath(); g.arc(170, 84, 24, 0, Math.PI * 2); g.fill();
      /* 바닷가 등대 실루엣 */
      g.fillStyle = '#f2e6d0'; g.fillRect(58, 66, 18, 56);
      g.fillStyle = '#c94b3b'; g.fillRect(58, 80, 18, 12); g.fillRect(54, 60, 26, 8);
      g.fillStyle = '#316e86'; g.fillRect(20, 126, w - 40, 64);
      g.strokeStyle = 'rgba(255,244,218,0.55)'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(134, 144); g.lineTo(204, 144); g.moveTo(148, 158); g.lineTo(192, 158); g.stroke();
      g.fillStyle = '#cf4636'; g.beginPath(); g.arc(96, 156, 18, 0, Math.PI * 2); g.fill();
    });
  }

  function texStraw() {
    return makeCanvasTex('straw_weave', 128, 128, function (g, w, h) {
      g.fillStyle = '#dfb568'; g.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 6) {
        g.fillStyle = (y % 12 === 0) ? 'rgba(138,94,34,0.28)' : 'rgba(255,240,192,0.22)';
        g.fillRect(0, y, w, 2.5);
        for (var x = (y % 12 === 0 ? 0 : 6); x < w; x += 12) {
          g.fillStyle = 'rgba(120,78,28,0.22)';
          g.fillRect(x, y, 5, 5);
        }
      }
    }, { repeat: true });
  }

  function texSpark() {
    return makeCanvasTex('spark_glow', 64, 64, function (g, w, h) {
      var gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,252,226,1)');
      gr.addColorStop(0.22, 'rgba(255,222,138,0.85)');
      gr.addColorStop(0.55, 'rgba(242,174,72,0.22)');
      gr.addColorStop(1, 'rgba(242,174,72,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
  }

  /* ── 초경량 스튜디오 수공예 재질 (풍부한 호두나무·황동·유리 광택 · 과노출 방지 캘리브레이션) ── */
  function matStd(color, opts) {
    var o = opts || {};
    var rough = o.rough != null ? o.rough : 0.62;
    var metal = o.metal != null ? o.metal : 0.04;
    if (o.clearcoat != null && rough > 0.24) rough = Math.max(0.16, rough - o.clearcoat * 0.16);
    var shiny = Math.round(Math.max(10, Math.min(110, (1 - rough) * (1 - rough) * 95 + metal * 32)));
    var specCol = metal > 0.55 ? 0xd9a84c : (rough < 0.22 ? 0x9ec4de : (rough < 0.52 ? 0x382414 : 0x18100a));
    return new THREE.MeshPhongMaterial({
      color: color,
      specular: specCol,
      shininess: shiny,
      map: o.map || null,
      emissive: o.emissive || 0x000000,
      emissiveIntensity: o.emissiveIntensity || 0,
      side: o.side || THREE.FrontSide,
      transparent: !!o.transparent,
      opacity: o.opacity != null ? o.opacity : 1
    });
  }

  var INK_MAT_CACHE = {};
  function getInkMat(col) {
    var c = col != null ? col : 0x26150b;
    if (!INK_MAT_CACHE[c]) INK_MAT_CACHE[c] = new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide });
    return INK_MAT_CACHE[c];
  }

  function addInkRim(mesh, thick, col) {
    if (!mesh || !mesh.geometry) return mesh;
    var g = mesh.geometry.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    var p = g.attributes.position, n = g.attributes.normal, cnt = p.count;
    /* 동일 좌표 정점의 노멀을 평균내 모서리 갈라짐 없이 깔끔한 외곽선 생성 (정수 버킷) */
    var acc = new Map();
    var keys = new Array(cnt);
    for (var i = 0; i < cnt; i++) {
      var k = (Math.round(p.getX(i) * 200) + 512) + ((Math.round(p.getY(i) * 200) + 512) * 1024) + ((Math.round(p.getZ(i) * 200) + 512) * 1048576);
      keys[i] = k;
      var a = acc.get(k);
      if (!a) acc.set(k, [n.getX(i), n.getY(i), n.getZ(i)]);
      else { a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); }
    }
    var t = thick || 0.022;
    for (var j = 0; j < cnt; j++) {
      var av = acc.get(keys[j]);
      var len = Math.sqrt(av[0] * av[0] + av[1] * av[1] + av[2] * av[2]) || 1;
      p.setXYZ(j, p.getX(j) + (av[0] / len) * t, p.getY(j) + (av[1] / len) * t, p.getZ(j) + (av[2] / len) * t);
    }
    p.needsUpdate = true;
    var rim = new THREE.Mesh(g, getInkMat(col));
    rim.userData.sharedMat = true;
    mesh.add(rim);
    return mesh;
  }

  function roundedRectShape(w, h, r) {
    var s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  /* 3D 황동 버클 프레임 (구멍 뚫린 ExtrudeGeometry + 핀) */
  function makeBrassBuckle(matBrass) {
    var g = new THREE.Group();
    var outer = roundedRectShape(0.16, 0.14, 0.032);
    var hole = new THREE.Path();
    hole.moveTo(-0.045, -0.036); hole.lineTo(0.045, -0.036);
    hole.lineTo(0.045, 0.036); hole.lineTo(-0.045, 0.036); hole.closePath();
    outer.holes.push(hole);
    var geo = new THREE.ExtrudeGeometry(outer, { depth: 0.022, curveSegments: 3, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 });
    geo.center();
    g.add(new THREE.Mesh(geo, matBrass));
    var prong = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.11, 6), matBrass);
    prong.position.set(0, 0.005, 0.012);
    g.add(prong);
    return g;
  }

  function makeBox(w, h, d, mat, pos, rot) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    return m;
  }

  function makeRoundedBlock(w, h, d, r, mat, bevelSeg) {
    var g = new THREE.ExtrudeGeometry(roundedRectShape(w, h, r), {
      depth: d, curveSegments: 4, bevelEnabled: true, bevelThickness: r * 0.48, bevelSize: r * 0.42, bevelSegments: Math.min(2, bevelSeg || 2)
    });
    g.center();
    return new THREE.Mesh(g, mat);
  }

  /* 조각된 3D 부채꼴 산호 가리비 조개 (가방 참 · 주머니 공용 — 7물결 부채 + 돌출 갈비뼈) */
  function buildScallop(scale) {
    var g = new THREE.Group();
    var mShell = matStd(0xd45b42, { rough: 0.48, metal: 0.04 });
    var mRib = matStd(0xf2b090, { rough: 0.42, metal: 0.05 });
    var mHinge = matStd(0x9e3e2c, { rough: 0.56 });

    /* 7개 부채 물결 윤곽 (18개 부드러운 점) */
    var sh = new THREE.Shape();
    sh.moveTo(-0.15, -0.32);
    sh.lineTo(-0.26, -0.22);
    var steps = 18;
    for (var i = 0; i <= steps; i++) {
      var u = i / steps;
      var a = Math.PI * (1.06 - u * 1.12);
      var wave = 0.036 * Math.sin(u * Math.PI * 7);
      var rad = 0.44 + Math.max(0, wave);
      sh.lineTo(Math.cos(a) * rad, 0.04 + Math.sin(a) * rad * 0.92);
    }
    sh.lineTo(0.26, -0.22);
    sh.lineTo(0.15, -0.32);
    sh.closePath();
    var bodyGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.07, curveSegments: 4, bevelEnabled: true, bevelThickness: 0.055, bevelSize: 0.035, bevelSegments: 2 });
    bodyGeo.center();
    var body = new THREE.Mesh(bodyGeo, mShell);
    addInkRim(body, 0.024);
    g.add(body);

    /* 앞면 베벨 바깥(z=0.095)으로 또렷하게 솟은 7가닥 부채살 */
    for (var r = -3; r <= 3; r++) {
      var ang = r * 0.22;
      var rib = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.015, 0.54, 6), mRib);
      rib.position.set(Math.sin(ang) * 0.19, 0.02 + Math.cos(ang) * 0.04, 0.095);
      rib.rotation.z = -ang * 0.92;
      rib.scale.set(1, 1, 0.55);
      g.add(rib);
    }
    g.add(makeBox(0.32, 0.11, 0.12, mHinge, [0, -0.28, 0]));
    if (scale) g.scale.setScalar(scale);
    return g;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   *  13종 AAA 수공예 3D 미니어처 모델 (Three.js Lathe · Extrude · Tube · PBR)
   * ═══════════════════════════════════════════════════════════════════════════ */

  /* 부드러운 사다리꼴 배가 볼록한 가죽 가방 본체 단면 */
  function satchelBodyShape(wTop, wBot, h) {
    var s = new THREE.Shape();
    s.moveTo(-wBot * 0.44, -h * 0.5);
    s.quadraticCurveTo(0, -h * 0.55, wBot * 0.44, -h * 0.5);
    s.quadraticCurveTo(wBot * 0.54, -h * 0.46, wBot * 0.52, -h * 0.16);
    s.quadraticCurveTo(wTop * 0.52, h * 0.34, wTop * 0.45, h * 0.5);
    s.lineTo(-wTop * 0.45, h * 0.5);
    s.quadraticCurveTo(-wTop * 0.52, h * 0.34, -wBot * 0.52, -h * 0.16);
    s.quadraticCurveTo(-wBot * 0.54, -h * 0.46, -wBot * 0.44, -h * 0.5);
    return s;
  }

  /* 1. 닫힌 바닷가 가죽 가방 (상단 HUD #btn-bag) */
  function buildSatchelClosed() {
    var g = new THREE.Group();
    var bumpP = texLeatherBump(false), bumpS = texLeatherBump(true);
    var mBody = matStd(0xffffff, { map: texLeather('sat_body', '#a85f34', '#6e3819', false), bump: bumpP, bumpScale: 0.024, rough: 0.58 });
    var mFlap = matStd(0xffffff, { map: texLeather('sat_flap', '#c87c48', '#8a4c24', false), bump: bumpP, bumpScale: 0.02, rough: 0.54 });
    var mPkt  = matStd(0xffffff, { map: texLeather('sat_pkt',  '#bf7442', '#7e4320', true),  bump: bumpS, bumpScale: 0.026, rough: 0.56 });
    var mStrap = matStd(0x472312, { bump: bumpP, bumpScale: 0.015, rough: 0.62 });
    var mBrass = matStd(0xebc05c, { rough: 0.22, metal: 0.88, clearcoat: 0.35 });

    var bodyGeo = new THREE.ExtrudeGeometry(satchelBodyShape(1.04, 1.16, 0.88), {
      depth: 0.44, curveSegments: 5, bevelEnabled: true, bevelThickness: 0.11, bevelSize: 0.09, bevelSegments: 2
    });
    bodyGeo.center();
    var body = new THREE.Mesh(bodyGeo, mBody);
    body.position.set(0, -0.07, 0);
    addInkRim(body, 0.028);
    g.add(body);

    /* 앞면 박음질 주머니 */
    var pkt = makeBox(0.72, 0.42, 0.16, mPkt, [0, -0.22, 0.27]);
    addInkRim(pkt, 0.018);
    g.add(pkt);

    /* 곡선으로 우아하게 꺾인 가죽 덮개 */
    var flapSh = new THREE.Shape();
    flapSh.moveTo(-0.56, 0.22); flapSh.lineTo(0.56, 0.22);
    flapSh.quadraticCurveTo(0.6, -0.08, 0.48, -0.22);
    flapSh.quadraticCurveTo(0, -0.32, -0.48, -0.22);
    flapSh.quadraticCurveTo(-0.6, -0.08, -0.56, 0.22);
    var flapGeo = new THREE.ExtrudeGeometry(flapSh, { depth: 0.09, curveSegments: 5, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.04, bevelSegments: 2 });
    flapGeo.center();
    var flap = new THREE.Mesh(flapGeo, mFlap);
    flap.position.set(0, 0.21, 0.26);
    flap.rotation.x = -0.16;
    addInkRim(flap, 0.022);
    g.add(flap);

    /* 좌우 가죽 벨트 스트랩 + 3D 황동 버클 + 리벳 */
    [-0.31, 0.31].forEach(function (sx) {
      var st = makeRoundedBlock(0.11, 0.82, 0.05, 0.02, mStrap, 2);
      st.position.set(sx, 0.0, 0.34);
      g.add(st);
      var bk = makeBrassBuckle(mBrass);
      bk.position.set(sx, -0.05, 0.39);
      g.add(bk);
      var riv = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mBrass);
      riv.position.set(sx, 0.32, 0.36);
      g.add(riv);
    });

    /* 중앙 황동 자물쇠 고리 */
    var clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.08, 0.06, 16), mBrass);
    clasp.rotation.x = Math.PI / 2; clasp.position.set(0, 0.03, 0.37);
    g.add(clasp);

    /* 말린 가죽 손잡이 (CatmullRom TubeGeometry) */
    var hCrv = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.26, 0.42, 0.02),
      new THREE.Vector3(-0.18, 0.68, 0.02),
      new THREE.Vector3(0.18, 0.68, 0.02),
      new THREE.Vector3(0.26, 0.42, 0.02)
    ]);
    var handle = new THREE.Mesh(new THREE.TubeGeometry(hCrv, 22, 0.055, 10, false), mStrap);
    addInkRim(handle, 0.018);
    g.add(handle);

    [-0.27, 0.27].forEach(function (rx) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.018, 10, 18), mBrass);
      ring.position.set(rx, 0.42, 0.03); ring.rotation.y = Math.PI / 2;
      g.add(ring);
    });

    /* 옆면 황동 D링 + 끈 + 3D 가리비 조개 참 */
    var sideRing = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 8, 16), mBrass);
    sideRing.position.set(0.62, 0.16, 0.05); sideRing.rotation.y = Math.PI / 2;
    g.add(sideRing);
    var charm = buildScallop(0.46);
    charm.position.set(0.68, -0.09, 0.12);
    charm.rotation.set(0.12, 0.32, -0.24);
    g.add(charm);

    g.rotation.set(0.14, -0.32, 0.04);
    return g;
  }

  /* 2. 열린 마법 가죽 가방 (마법 가방 팝아웃 하단 중심 — 레퍼런스 001 스타일) */
  function buildSatchelOpen() {
    var g = new THREE.Group();
    var bumpP = texLeatherBump(false), bumpS = texLeatherBump(true);
    var mBody = matStd(0xffffff, { map: texLeather('open_body2', '#9c562e', '#5e2f15', false), bump: bumpP, bumpScale: 0.026, rough: 0.58 });
    var mFlap = matStd(0xffffff, { map: texLeather('open_flap2', '#be7442', '#7e4420', false), bump: bumpP, bumpScale: 0.02, rough: 0.54 });
    var mPkt  = matStd(0xffffff, { map: texLeather('open_pkt2',  '#ba713f', '#7b421f', true),  bump: bumpS, bumpScale: 0.026, rough: 0.56 });
    var mPiping = matStd(0x4a2412, { rough: 0.62 });
    var mBrass = matStd(0xf0c662, { rough: 0.2, metal: 0.9, clearcoat: 0.4 });
    var mGlowCore = new THREE.MeshBasicMaterial({ color: 0xffe8a6 });
    var mGlowRim = matStd(0xffb648, { emissive: 0xffa832, emissiveIntensity: 0.95, rough: 0.5 });

    /* 배가 통통한 사다리꼴 가죽 본체 */
    var bodyGeo = new THREE.ExtrudeGeometry(satchelBodyShape(1.26, 1.36, 0.90), {
      depth: 0.50, curveSegments: 5, bevelEnabled: true, bevelThickness: 0.11, bevelSize: 0.09, bevelSegments: 2
    });
    bodyGeo.center();
    var body = new THREE.Mesh(bodyGeo, mBody);
    body.position.set(0, -0.1, 0);
    addInkRim(body, 0.03);
    g.add(body);

    /* 앞면 박음질 패널 & 입체 포켓 */
    g.add(makeBox(1.06, 0.72, 0.04, mPkt, [0, -0.11, 0.34]));
    var fPkt = makeBox(0.78, 0.44, 0.15, mPkt, [0, -0.15, 0.40]);
    addInkRim(fPkt, 0.018);
    g.add(fPkt);

    /* 입구 말린 가죽 테두리 (TubeGeometry) + 눈부신 황금 안감 */
    var collarPts = [
      new THREE.Vector3(-0.56, 0.39, 0.24),
      new THREE.Vector3(0.56, 0.39, 0.24),
      new THREE.Vector3(0.58, 0.39, -0.22),
      new THREE.Vector3(-0.58, 0.39, -0.22)
    ];
    var collar = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(collarPts, true), 36, 0.052, 10, true), mPiping);
    addInkRim(collar, 0.016);
    g.add(collar);

    var mouthGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.42), mGlowCore);
    mouthGlow.rotation.x = -Math.PI / 2; mouthGlow.position.set(0, 0.395, 0.01);
    g.add(mouthGlow);
    var mouthWall = makeBox(1.1, 0.12, 0.46, mGlowRim, [0, 0.34, 0.01]);
    g.add(mouthWall);

    /* 뒤로 시원하게 젖혀진 곡선 덮개 */
    var backFlap = makeRoundedBlock(1.22, 0.56, 0.09, 0.1, mFlap, 4);
    backFlap.position.set(0, 0.56, -0.34);
    backFlap.rotation.x = -0.62;
    addInkRim(backFlap, 0.024);
    g.add(backFlap);

    /* 앞면 쌍 스트랩 + 3D 황동 버클 + 중앙 잠금 버클 */
    [-0.39, 0.39].forEach(function (sx) {
      var st = makeRoundedBlock(0.11, 0.72, 0.055, 0.02, mPiping, 2);
      st.position.set(sx, -0.08, 0.38);
      g.add(st);
      var bk = makeBrassBuckle(mBrass);
      bk.position.set(sx, 0.06, 0.44);
      g.add(bk);
      var riv = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mBrass);
      riv.position.set(sx, -0.34, 0.42);
      g.add(riv);
    });
    var midClasp = makeBrassBuckle(mBrass);
    midClasp.scale.setScalar(1.08);
    midClasp.position.set(0, 0.05, 0.50);
    g.add(midClasp);

    /* 양옆 황동 D링 + 가죽 고리 + 산호 조개 참 */
    [-0.72, 0.72].forEach(function (rx) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.022, 10, 18), mBrass);
      ring.position.set(rx, 0.24, 0.02); ring.rotation.y = Math.PI / 2;
      g.add(ring);
    });
    var charm = buildScallop(0.48);
    charm.position.set(0.81, -0.02, 0.14);
    charm.rotation.set(0.14, 0.36, -0.22);
    g.add(charm);

    g.rotation.set(0.24, 0.06, 0);
    return g;
  }

  /* 3. 살림 · 씨앗 (LatheGeometry 황마 복주머니 + 꼰 산호 노끈 + 새싹 씨앗봉투 + 조개) */
  function buildPouch() {
    var g = new THREE.Group();
    var mLinen = matStd(0xffffff, { map: texLinen('pouch_w2', '#d2ae7c'), bump: texLinenBump(), bumpScale: 0.032, rough: 0.84 });
    var mCord = matStd(0xc43c2c, { rough: 0.5, clearcoat: 0.15 });
    var mBead = matStd(0x884c26, { rough: 0.42, clearcoat: 0.25 });
    var mKraft = matStd(0xffffff, { map: texWood('kraft_p', '#cca064', '#9c723e', '#dfb97e'), rough: 0.78 });
    var mLeaf = matStd(0x4a9148, { rough: 0.42, clearcoat: 0.22 });

    /* 진짜 복주머니 실루엣(LatheGeometry: 통통한 배 → 잘록한 목 → 주름진 나팔 입구) */
    var pts = [
      new THREE.Vector2(0.00, -0.52),
      new THREE.Vector2(0.28, -0.50),
      new THREE.Vector2(0.48, -0.34),
      new THREE.Vector2(0.51, -0.08),
      new THREE.Vector2(0.42, 0.16),
      new THREE.Vector2(0.21, 0.32),
      new THREE.Vector2(0.18, 0.39),
      new THREE.Vector2(0.32, 0.54),
      new THREE.Vector2(0.26, 0.56),
      new THREE.Vector2(0.12, 0.38)
    ];
    var sackGeo = new THREE.LatheGeometry(pts, 28);
    var sack = new THREE.Mesh(sackGeo, mLinen);
    sack.position.set(-0.15, -0.04, -0.04);
    sack.scale.set(1.04, 1.0, 0.94);
    addInkRim(sack, 0.026);
    g.add(sack);

    /* 산호빛 이중 매듭 끈 + 나무 구슬 장식 */
    var tie = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.045, 10, 24), mCord);
    tie.rotation.x = Math.PI / 2; tie.position.set(-0.15, 0.33, -0.04);
    g.add(tie);
    [[-1, -0.32], [1, 0.28]].forEach(function (c) {
      var crv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.15, 0.32, 0.16),
        new THREE.Vector3(-0.15 + c[0] * 0.1, 0.18, 0.24),
        new THREE.Vector3(-0.15 + c[0] * 0.18, 0.02, 0.20)
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(crv, 14, 0.026, 8, false), mCord));
      var bead = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), mBead);
      bead.position.set(-0.15 + c[0] * 0.18, 0.0, 0.20);
      g.add(bead);
    });

    /* 크라프트 씨앗 봉투 + 곡선 3D 쌍떡잎 새싹 */
    var pkt = makeRoundedBlock(0.50, 0.62, 0.06, 0.035, mKraft, 3);
    pkt.position.set(0.34, 0.14, -0.18);
    pkt.rotation.set(-0.08, -0.26, -0.22);
    addInkRim(pkt, 0.02);
    g.add(pkt);

    var leafSh = new THREE.Shape();
    leafSh.moveTo(0, 0);
    leafSh.quadraticCurveTo(0.11, 0.06, 0.16, 0.18);
    leafSh.quadraticCurveTo(0.04, 0.18, 0, 0);
    var leafGeo = new THREE.ExtrudeGeometry(leafSh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 2 });
    var l1 = new THREE.Mesh(leafGeo, mLeaf);
    l1.position.set(0.33, 0.08, -0.10); l1.rotation.set(0, -0.2, 0.25);
    g.add(l1);
    var l2 = new THREE.Mesh(leafGeo, mLeaf);
    l2.position.set(0.34, 0.08, -0.10); l2.scale.x = -1; l2.rotation.set(0, -0.2, -0.25);
    g.add(l2);

    var shell = buildScallop(0.86);
    shell.position.set(0.24, -0.20, 0.32);
    shell.rotation.set(-0.2, -0.34, -0.12);
    g.add(shell);

    g.rotation.set(0.12, -0.22, 0.02);
    return g;
  }

  /* 4. 오늘의 산책 (아치형 펼친 책장 + 황동 모서리 장식 + S곡선 진홍 책갈피) */
  function buildJournal() {
    var g = new THREE.Group();
    var mCover = matStd(0xffffff, { map: texLeather('book_cov2', '#703b1e', '#3e1e0c', false), bump: texLeatherBump(false), bumpScale: 0.024, rough: 0.56 });
    var mEdge = matStd(0xdec89c, { rough: 0.84 });
    var mPageL = matStd(0xffffff, { map: texJournalPage('L'), rough: 0.84 });
    var mPageR = matStd(0xffffff, { map: texJournalPage('R'), rough: 0.84 });
    var mRibbon = matStd(0xc22b26, { rough: 0.42, clearcoat: 0.2 });
    var mBrass = matStd(0xefc562, { rough: 0.22, metal: 0.88, clearcoat: 0.35 });

    /* 아치형으로 부드럽게 휘어진 책장 단면 (ExtrudeGeometry) */
    function buildHalf(dir, mPage) {
      var hg = new THREE.Group();
      var cov = makeRoundedBlock(0.68, 0.88, 0.05, 0.03, mCover, 3);
      cov.position.set(dir * 0.34, 0, -0.03);
      addInkRim(cov, 0.022);
      hg.add(cov);

      /* 모서리 황동 보강 캡 (위·아래) */
      [0.41, -0.41].forEach(function (cy) {
        var cap = makeBox(0.11, 0.11, 0.072, mBrass, [dir * 0.64, cy, -0.025]);
        hg.add(cap);
      });

      /* 두꺼운 종이 뭉치 + 곡선 아치 표면 */
      var stack = makeBox(0.60, 0.79, 0.085, mEdge, [dir * 0.31, 0, 0.038]);
      hg.add(stack);

      var pGeo = new THREE.PlaneGeometry(0.58, 0.77, 10, 2);
      var pos = pGeo.attributes.position;
      for (var i = 0; i < pos.count; i++) {
        var px = pos.getX(i);
        var u = (px / 0.58) + 0.5; /* 0..1 */
        var arch = Math.sin((dir < 0 ? (1 - u) : u) * Math.PI) * 0.065;
        pos.setZ(i, arch);
      }
      pGeo.computeVertexNormals();
      var pg = new THREE.Mesh(pGeo, mPage);
      pg.position.set(dir * 0.31, 0, 0.086);
      hg.add(pg);

      hg.rotation.y = dir * -0.32;
      return hg;
    }

    g.add(buildHalf(-1, mPageL));
    g.add(buildHalf(1, mPageR));

    /* 가죽 책등 + 돌출 띠(raised spine bands) */
    var spine = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.90, 14), mCover);
    spine.position.set(0, 0, -0.06);
    g.add(spine);
    [-0.32, 0, 0.32].forEach(function (ry) {
      var band = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.016, 8, 16), mBrass);
      band.rotation.x = Math.PI / 2; band.position.set(0, ry, -0.06);
      g.add(band);
    });

    /* S자로 부드럽게 흐르는 진홍 실크 리본 책갈피 */
    var ribCrv = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.24, 0.07),
      new THREE.Vector3(0.07, -0.14, 0.14),
      new THREE.Vector3(0.14, -0.44, 0.19),
      new THREE.Vector3(0.08, -0.66, 0.14)
    ]);
    var rib = new THREE.Mesh(new THREE.TubeGeometry(ribCrv, 20, 0.036, 8, false), mRibbon);
    rib.scale.set(1.3, 1, 0.35);
    g.add(rib);

    g.rotation.set(0.28, -0.22, 0.08);
    return g;
  }

  /* 5. 이웃 수첩 (부채꼴 양피지 편지 3장 + 해변 엽서 + 꼰 노끈 매듭 + Lathe 진홍 밀랍 도장) */
  function buildLetters() {
    var g = new THREE.Group();
    var mEnv1 = matStd(0xe8d5b0, { bump: texLinenBump(), bumpScale: 0.014, rough: 0.8 });
    var mEnv2 = matStd(0xcfb484, { rough: 0.85 });
    var mPost = matStd(0xffffff, { map: texPolaroid(), rough: 0.52, clearcoat: 0.18 });
    var mTwine = matStd(0x7c5028, { rough: 0.84 });
    var mWax = matStd(0xc91e1a, { rough: 0.22, metal: 0.04, emissive: 0x450806, emissiveIntensity: 0.42, clearcoat: 0.72, clearcoatRough: 0.14 });
    var mGold = matStd(0xf2c862, { rough: 0.22, metal: 0.88 });

    var back1 = makeRoundedBlock(1.0, 0.68, 0.05, 0.03, mEnv2, 2);
    back1.position.set(-0.08, 0.08, -0.16); back1.rotation.z = 0.16;
    addInkRim(back1, 0.018);
    g.add(back1);

    var post = makeRoundedBlock(0.78, 0.58, 0.04, 0.025, mPost, 2);
    post.position.set(0.20, 0.26, -0.09); post.rotation.set(0, 0, -0.22);
    addInkRim(post, 0.018);
    g.add(post);

    var env = makeRoundedBlock(1.10, 0.74, 0.11, 0.035, mEnv1, 3);
    env.position.set(0, -0.06, 0.04);
    addInkRim(env, 0.024);
    g.add(env);

    /* 진짜 삼각형 접힌 봉투 덮개(ExtrudeGeometry) */
    var tri = new THREE.Shape();
    tri.moveTo(-0.54, 0.30); tri.lineTo(0.54, 0.30); tri.lineTo(0, -0.06); tri.closePath();
    var triGeo = new THREE.ExtrudeGeometry(tri, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
    var flap = new THREE.Mesh(triGeo, mEnv2);
    flap.position.set(0, -0.06, 0.11);
    g.add(flap);

    /* 둥글게 묶인 노끈 (TubeGeometry) */
    var hLoop = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.58, -0.06, 0.13), new THREE.Vector3(0.58, -0.06, 0.13),
      new THREE.Vector3(0.58, -0.06, -0.05), new THREE.Vector3(-0.58, -0.06, -0.05)
    ], true);
    var vLoop = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.34, 0.13), new THREE.Vector3(0, -0.46, 0.13),
      new THREE.Vector3(0, -0.46, -0.05), new THREE.Vector3(0, 0.34, -0.05)
    ], true);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(hLoop, 28, 0.024, 8, true), mTwine));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(vLoop, 24, 0.024, 8, true), mTwine));

    /* 유광 진홍 밀랍 도장 (LatheGeometry: 볼록 솟은 테두리 + 오목한 중앙) */
    var waxPts = [
      new THREE.Vector2(0.0, 0.036), new THREE.Vector2(0.11, 0.036),
      new THREE.Vector2(0.15, 0.066), new THREE.Vector2(0.20, 0.056),
      new THREE.Vector2(0.22, 0.016), new THREE.Vector2(0.19, 0.0)
    ];
    var wax = new THREE.Mesh(new THREE.LatheGeometry(waxPts, 24), mWax);
    wax.rotation.x = Math.PI / 2; wax.position.set(0, -0.05, 0.135);
    addInkRim(wax, 0.014);
    g.add(wax);
    var emb = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 18), mGold);
    emb.position.set(0, -0.05, 0.185);
    g.add(emb);

    g.rotation.set(0.14, -0.26, -0.06);
    return g;
  }

  /* 6. 빈티지 레인지파인더 카메라 / 추억 앨범 (레퍼런스 001 CAMERA 수준 정밀 3D 모델링) */
  function buildCamera(withPhoto) {
    var g = new THREE.Group();
    var mWood = matStd(0xffffff, { map: texWood('cam_walnut', '#8d5630', '#4f2a12', '#b27446'), bump: texWoodBump(), bumpScale: 0.018, rough: 0.48, clearcoat: 0.25 });
    var mWrap = matStd(0xffffff, { map: texLeather('cam_crm', '#ebdcc0', '#c7b08a', false), bump: texLeatherBump(false), bumpScale: 0.022, rough: 0.64 });
    var mBrass = matStd(0xf0c762, { rough: 0.2, metal: 0.9, clearcoat: 0.4 });
    var mDark = matStd(0x262c38, { rough: 0.34, metal: 0.62 });
    var mGlass = matStd(0x265e84, { rough: 0.06, metal: 0.32, clearcoat: 1.0, clearcoatRough: 0.04, emissive: 0x0e2a40, emissiveIntensity: 0.35 });
    var mRed = matStd(0xd43b2c, { rough: 0.28, metal: 0.25, clearcoat: 0.65 });

    /* 원목 몸통 + 상하 브러시드 황동 플레이트 + 크림 가죽 그립 */
    var body = makeRoundedBlock(1.10, 0.70, 0.42, 0.08, mWood, 4);
    body.position.set(0, -0.04, 0);
    addInkRim(body, 0.026);
    g.add(body);
    var wrap = makeRoundedBlock(1.12, 0.42, 0.44, 0.04, mWrap, 3);
    wrap.position.set(0, -0.06, 0);
    g.add(wrap);
    var topDeck = makeRoundedBlock(1.08, 0.12, 0.42, 0.04, mBrass, 3);
    topDeck.position.set(0, 0.29, 0);
    g.add(topDeck);

    /* 뷰파인더 프리즘 + 다이얼 + 진홍 셔터 + 광학창 */
    var prism = makeRoundedBlock(0.34, 0.16, 0.26, 0.04, mBrass, 3);
    prism.position.set(-0.04, 0.40, -0.02);
    g.add(prism);
    var dial = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.115, 0.09, 20), mBrass);
    dial.position.set(0.35, 0.38, 0.02);
    g.add(dial);
    var shut = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.08, 16), mRed);
    shut.position.set(-0.35, 0.38, 0.04);
    g.add(shut);
    var vf = makeRoundedBlock(0.20, 0.13, 0.05, 0.02, mBrass, 2);
    vf.position.set(0.34, 0.20, 0.24);
    g.add(vf);
    g.add(makeBox(0.14, 0.08, 0.04, mGlass, [0.34, 0.20, 0.26]));

    /* 다단 LatheGeometry 정밀 망원 렌즈 경통 */
    var barrelPts = [
      new THREE.Vector2(0.33, 0.00), new THREE.Vector2(0.32, 0.10),
      new THREE.Vector2(0.27, 0.12), new THREE.Vector2(0.27, 0.24),
      new THREE.Vector2(0.25, 0.25), new THREE.Vector2(0.25, 0.32),
      new THREE.Vector2(0.21, 0.32), new THREE.Vector2(0.19, 0.24)
    ];
    var barrel = new THREE.Mesh(new THREE.LatheGeometry(barrelPts, 28), mDark);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(-0.04, -0.06, 0.22);
    addInkRim(barrel, 0.02);
    g.add(barrel);

    /* 황동 렌즈 테두리 링 2겹 */
    var rBase = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.032, 10, 28), mBrass);
    rBase.position.set(-0.04, -0.06, 0.26); g.add(rBase);
    var rFront = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.026, 10, 28), mBrass);
    rFront.position.set(-0.04, -0.06, 0.54); g.add(rFront);

    /* 다층 코팅 사파이어 유리 구면 렌즈 */
    var lens = new THREE.Mesh(new THREE.SphereGeometry(0.20, 20, 16), mGlass);
    lens.scale.set(1, 1, 0.42); lens.position.set(-0.04, -0.06, 0.49);
    g.add(lens);
    var glint = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint.position.set(-0.11, 0.02, 0.57); g.add(glint);

    /* 양옆 스트랩 황동 고리 */
    [-0.60, 0.60].forEach(function (lx) {
      var lug = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 14), mBrass);
      lug.position.set(lx, 0.16, 0); lug.rotation.y = Math.PI / 2;
      g.add(lug);
    });

    if (withPhoto) {
      var ph = makeRoundedBlock(0.66, 0.76, 0.04, 0.02, matStd(0xffffff, { map: texPolaroid(), rough: 0.48, clearcoat: 0.25 }), 2);
      ph.position.set(0.48, 0.20, -0.28);
      ph.rotation.set(0, -0.2, -0.24);
      addInkRim(ph, 0.018);
      g.add(ph);
    }

    g.rotation.set(0.16, -0.34, 0.04);
    return g;
  }

  /* 7. 바다거북 보드 (곡면 티크 서프보드 + 청록 유광 거북 등껍질 상감 + 꼬리핀) */
  function buildBoard() {
    var g = new THREE.Group();
    var mCedar = matStd(0xffffff, { map: texWood('board_t2', '#c88c4e', '#7e4c20', '#e0ab6c'), bump: texWoodBump(), bumpScale: 0.016, rough: 0.42, clearcoat: 0.45 });
    var mShell = matStd(0xffffff, { map: texTurtleShell(), rough: 0.24, metal: 0.08, clearcoat: 0.9, clearcoatRough: 0.1 });
    var mCream = matStd(0xf0e1c0, { rough: 0.48, clearcoat: 0.35 });
    var mRope = matStd(0x7d542e, { rough: 0.85 });

    var s = new THREE.Shape();
    s.moveTo(0, 0.78);
    s.bezierCurveTo(0.46, 0.72, 0.56, 0.16, 0.45, -0.46);
    s.bezierCurveTo(0.36, -0.76, 0.18, -0.80, 0, -0.80);
    s.bezierCurveTo(-0.18, -0.80, -0.36, -0.76, -0.45, -0.46);
    s.bezierCurveTo(-0.56, 0.16, -0.46, 0.72, 0, 0.78);
    var boardGeo = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.055, bevelSize: 0.04, bevelSegments: 5 });
    boardGeo.center();
    var deck = new THREE.Mesh(boardGeo, mCedar);
    addInkRim(deck, 0.024);
    g.add(deck);

    var carapace = new THREE.Mesh(new THREE.SphereGeometry(0.40, 22, 16), mShell);
    carapace.scale.set(0.82, 1.16, 0.30);
    carapace.position.set(0, -0.02, 0.08);
    addInkRim(carapace, 0.016);
    g.add(carapace);

    var str = makeRoundedBlock(0.08, 0.38, 0.03, 0.02, mCream, 2);
    str.position.set(0, 0.50, 0.085);
    g.add(str);
    var loop = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 10, 20), mRope);
    loop.position.set(0, -0.82, 0);
    g.add(loop);

    g.rotation.set(0.28, -0.38, -0.36);
    return g;
  }

  /* 8. 방 꾸미기 (선반 Lathe 물푸레 손잡이 호두나무 목공 망치 + 황동 ㄱ자 목공자) */
  function buildMallet() {
    var g = new THREE.Group();
    var mDark = matStd(0xffffff, { map: texWood('mal_h3', '#824b28', '#48240e', '#a4643a'), bump: texWoodBump(), bumpScale: 0.02, rough: 0.48, clearcoat: 0.25 });
    var mLight = matStd(0xffffff, { map: texWood('mal_s3', '#d4a468', '#966634', '#e8be84'), bump: texWoodBump(), bumpScale: 0.016, rough: 0.52 });
    var mBrass = matStd(0xf0c662, { rough: 0.2, metal: 0.9, clearcoat: 0.38 });

    /* 인체공학적으로 깎인 목공 망치 손잡이 (LatheGeometry) */
    var hPts = [
      new THREE.Vector2(0.0, -0.70), new THREE.Vector2(0.11, -0.66),
      new THREE.Vector2(0.095, -0.45), new THREE.Vector2(0.072, -0.15),
      new THREE.Vector2(0.082, 0.20), new THREE.Vector2(0.088, 0.52), new THREE.Vector2(0.0, 0.52)
    ];
    var hnd = new THREE.Mesh(new THREE.LatheGeometry(hPts, 18), mLight);
    addInkRim(hnd, 0.02);
    g.add(hnd);

    /* 면취된 팔각 호두나무 망치 머리 + 양끝 황동 밴드 */
    var head = makeRoundedBlock(0.78, 0.38, 0.38, 0.07, mDark, 4);
    head.position.set(0, 0.35, 0);
    addInkRim(head, 0.024);
    g.add(head);
    [-0.27, 0.27].forEach(function (bx) {
      var band = makeRoundedBlock(0.085, 0.41, 0.41, 0.03, mBrass, 2);
      band.position.set(bx, 0.35, 0);
      g.add(band);
    });

    /* 뒤로 교차된 목공 ㄱ자 연귀자(Try-Square) */
    var sqG = new THREE.Group();
    var blade = makeBox(1.10, 0.14, 0.03, mBrass, [0.1, 0, 0]);
    var stock = makeRoundedBlock(0.18, 0.56, 0.08, 0.03, mDark, 2);
    stock.position.set(-0.42, -0.18, 0);
    sqG.add(blade); sqG.add(stock);
    sqG.position.set(0.08, -0.08, -0.22);
    sqG.rotation.z = -0.74;
    g.add(sqG);

    g.rotation.set(0.14, -0.25, -0.42);
    return g;
  }

  /* 9. 내 모습 (화려한 조각 원목·금테 타원 손거울 + 조개 왕관 장식 — 레퍼런스 001 스타일) */
  function buildMirror() {
    var g = new THREE.Group();
    var mWood = matStd(0xffffff, { map: texWood('mir_w3', '#8c522c', '#502912', '#b07044'), bump: texWoodBump(), bumpScale: 0.018, rough: 0.46, clearcoat: 0.3 });
    var mBrass = matStd(0xdca846, { rough: 0.24, metal: 0.88, clearcoat: 0.35 });
    var mGlass = matStd(0x8ec0d8, { rough: 0.14, metal: 0.22, emissive: 0x1d4056, emissiveIntensity: 0.24 });

    var frame = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.085, 16, 32), mWood);
    frame.scale.set(0.84, 1.14, 0.78); frame.position.set(0, 0.18, 0);
    addInkRim(frame, 0.022);
    g.add(frame);

    var trim = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.03, 12, 32), mBrass);
    trim.scale.set(0.84, 1.14, 0.78); trim.position.set(0, 0.18, 0.055);
    g.add(trim);

    var glass = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.04, 32), mGlass);
    glass.rotation.x = Math.PI / 2; glass.scale.set(0.84, 1.14, 1); glass.position.set(0, 0.18, 0.01);
    g.add(glass);

    /* 꼭대기 황금 부채 왕관 장식 */
    var crest = buildScallop(0.32);
    crest.traverse(function (o) { if (o.isMesh && o.material && o.material.side !== THREE.BackSide) o.material = mBrass; });
    crest.position.set(0, 0.70, 0.03);
    g.add(crest);

    /* LatheGeometry 깎은 손잡이 + 황동 목링 + 끝구슬 */
    var hPts = [
      new THREE.Vector2(0.0, -0.82), new THREE.Vector2(0.095, -0.76),
      new THREE.Vector2(0.055, -0.62), new THREE.Vector2(0.082, -0.46),
      new THREE.Vector2(0.068, -0.32), new THREE.Vector2(0.095, -0.28)
    ];
    var hnd = new THREE.Mesh(new THREE.LatheGeometry(hPts, 18), mWood);
    addInkRim(hnd, 0.02);
    g.add(hnd);
    var collar = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.024, 10, 18), mBrass);
    collar.rotation.x = Math.PI / 2; collar.position.set(0, -0.33, 0);
    g.add(collar);
    var knob = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), mBrass);
    knob.position.set(0, -0.82, 0);
    g.add(knob);

    g.rotation.set(0.14, -0.28, -0.14);
    return g;
  }

  /* 10. 마을 일거리 (삼나무 원목 게시판 + 말린 양피지 메모 2장 + 법랑 압정 + 황동 별) */
  function buildPinboard() {
    var g = new THREE.Group();
    var mFrame = matStd(0xffffff, { map: texWood('pin_w3', '#7c4824', '#46230f', '#9e6238'), bump: texWoodBump(), bumpScale: 0.02, rough: 0.52 });
    var mCork = matStd(0xffffff, { map: texCork(), bump: texLinenBump(), bumpScale: 0.024, rough: 0.88 });
    var mNote = matStd(0xffffff, { map: texPinNote(), rough: 0.82 });
    var mNote2 = matStd(0xebdbb8, { rough: 0.86 });
    var mBrass = matStd(0xf2c258, { rough: 0.2, metal: 0.9, clearcoat: 0.38 });
    var mPin = matStd(0xcc3428, { rough: 0.24, clearcoat: 0.65 });

    var fr = makeRoundedBlock(1.10, 0.90, 0.12, 0.05, mFrame, 3);
    addInkRim(fr, 0.024);
    g.add(fr);
    g.add(makeBox(0.90, 0.72, 0.13, mCork, [0, 0, 0.015]));

    /* 네 모서리 황동 브래킷 리벳 */
    [[-0.49, 0.39], [0.49, 0.39], [-0.49, -0.39], [0.49, -0.39]].forEach(function (c) {
      var r = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), mBrass);
      r.position.set(c[0], c[1], 0.085); g.add(r);
    });

    /* 살짝 말려 올라간 아래쪽 메모지 + 위쪽 일거리 메모지 */
    g.add(makeBox(0.46, 0.44, 0.022, mNote2, [0.16, -0.10, 0.09], [0, 0, -0.14]));
    var nGeo = new THREE.PlaneGeometry(0.58, 0.60, 4, 8);
    var np = nGeo.attributes.position;
    for (var vi = 0; vi < np.count; vi++) {
      var vy = np.getY(vi);
      if (vy < 0) np.setZ(vi, Math.pow(-vy / 0.30, 2) * 0.055);
    }
    nGeo.computeVertexNormals();
    var note = new THREE.Mesh(nGeo, mNote);
    note.position.set(-0.08, -0.02, 0.11); note.rotation.z = 0.08;
    g.add(note);

    var pin = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), mPin);
    pin.position.set(-0.06, 0.24, 0.145);
    g.add(pin);

    var starSh = new THREE.Shape();
    for (var i = 0; i < 10; i++) {
      var r = (i % 2 === 0) ? 0.25 : 0.11;
      var a = i * Math.PI / 5 + Math.PI / 2;
      if (i === 0) starSh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else starSh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    starSh.closePath();
    var starGeo = new THREE.ExtrudeGeometry(starSh, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.026, bevelSize: 0.02, bevelSegments: 3 });
    starGeo.center();
    var star = new THREE.Mesh(starGeo, mBrass);
    star.position.set(0.34, 0.27, 0.145); star.rotation.z = -0.18;
    addInkRim(star, 0.015);
    g.add(star);

    g.rotation.set(0.14, -0.24, 0.03);
    return g;
  }

  /* 11. 설정 (정밀 황동 항해 회중 나침반 + 입체 루비 바늘 + 사파이어 돔 유리) */
  function buildCompass() {
    var g = new THREE.Group();
    var mBrass = matStd(0xd8a240, { rough: 0.24, metal: 0.88, clearcoat: 0.35 });
    var mDarkBrass = matStd(0x7d561c, { rough: 0.42, metal: 0.78 });
    var mDial = matStd(0xffffff, { map: texCompassDial(), rough: 0.48 });
    var mRuby = matStd(0xc93126, { rough: 0.24, metal: 0.2, clearcoat: 0.7 });
    var mSteel = matStd(0x364a62, { rough: 0.22, metal: 0.85 });
    var mCrystal = matStd(0xe8f6ff, { rough: 0.04, metal: 0.1, clearcoat: 1.0, transparent: true, opacity: 0.24 });

    var bezel = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.088, 14, 32), mBrass);
    addInkRim(bezel, 0.022);
    g.add(bezel);
    var back = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.46, 0.14, 28), mDarkBrass);
    back.rotation.x = Math.PI / 2; back.position.z = -0.02;
    g.add(back);

    for (var i = 0; i < 12; i++) {
      var a = i * Math.PI * 2 / 12;
      g.add(makeBox(0.11, 0.15, 0.11, mBrass, [Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0], [0, 0, a]));
    }

    var face = new THREE.Mesh(new THREE.CircleGeometry(0.43, 32), mDial);
    face.position.z = 0.056;
    g.add(face);

    /* 3D 입체 루비/청강 자침 */
    var nNorth = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.30, 4), mRuby);
    nNorth.position.set(0.05, 0.12, 0.09); nNorth.rotation.z = -0.35;
    g.add(nNorth);
    var nSouth = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.30, 4), mSteel);
    nSouth.position.set(-0.05, -0.12, 0.09); nSouth.rotation.z = Math.PI - 0.35;
    g.add(nSouth);
    var pinCap = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), mBrass);
    pinCap.position.set(0, 0, 0.11); g.add(pinCap);

    /* 돔형 사파이어 유리 덮개 */
    var dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), mCrystal);
    dome.rotation.x = Math.PI / 2; dome.scale.set(1, 1, 0.38); dome.position.z = 0.05;
    g.add(dome);

    /* 용두 & 고리 */
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 14), mBrass);
    stem.position.set(0, 0.59, 0); g.add(stem);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.028, 10, 18), mBrass);
    ring.position.set(0, 0.72, 0); g.add(ring);

    g.rotation.set(0.16, -0.24, 0.05);
    return g;
  }

  /* 12. 산책 / 다락방으로 (클레이 조각 빨간 문어 피규어 + 말린 6촉수 + 직조 밀짚모자) */
  function buildOctopusFigurine() {
    var g = new THREE.Group();
    var mOct = matStd(0xcc2c22, { rough: 0.56, metal: 0.02, emissive: 0x2e0806, emissiveIntensity: 0.24 });
    var mCheek = matStd(0xf06d5e, { rough: 0.58 });
    var mSucker = matStd(0xf2c28c, { rough: 0.64 });
    var mEye = matStd(0x181113, { rough: 0.08, metal: 0.12, clearcoat: 1.0, clearcoatRough: 0.04 });
    var mStraw = matStd(0xe4b85e, { map: texStraw(), bump: texLinenBump(), bumpScale: 0.026, rough: 0.78 });
    var mBand = matStd(0x235c6e, { rough: 0.48 });

    /* 배가 살짝 통통한 서양배 모양 클레이 문어 머리 (LatheGeometry) */
    var headPts = [
      new THREE.Vector2(0.0, -0.34), new THREE.Vector2(0.36, -0.30),
      new THREE.Vector2(0.49, -0.10), new THREE.Vector2(0.48, 0.16),
      new THREE.Vector2(0.38, 0.38), new THREE.Vector2(0.20, 0.50), new THREE.Vector2(0.0, 0.53)
    ];
    var head = new THREE.Mesh(new THREE.LatheGeometry(headPts, 26), mOct);
    head.position.set(0, -0.02, 0);
    addInkRim(head, 0.026);
    g.add(head);

    /* 부드럽게 바깥으로 말린 6개 촉수 (CatmullRomCurve3 + TubeGeometry + 빨판) */
    for (var i = 0; i < 6; i++) {
      var a = i * Math.PI / 3 + 0.32;
      var ca = Math.cos(a), sa = Math.sin(a);
      var tCrv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.24, -0.26, sa * 0.24),
        new THREE.Vector3(ca * 0.44, -0.44, sa * 0.44),
        new THREE.Vector3(ca * 0.62, -0.40, sa * 0.62),
        new THREE.Vector3(ca * 0.66, -0.28, sa * 0.66)
      ]);
      var leg = new THREE.Mesh(new THREE.TubeGeometry(tCrv, 14, 0.095, 10, false), mOct);
      addInkRim(leg, 0.02);
      g.add(leg);
      var tip = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), mOct);
      tip.position.set(ca * 0.66, -0.28, sa * 0.66);
      g.add(tip);
      var sck = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), mSucker);
      sck.position.set(ca * 0.56, -0.44, sa * 0.56);
      g.add(sck);
    }

    /* 유광 눈 + 2단 하이라이트 + 발그레 볼 + 작은 미소 */
    [-0.17, 0.17].forEach(function (ex) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), mEye);
      eye.position.set(ex, 0.04, 0.44);
      g.add(eye);
      var hi1 = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      hi1.position.set(ex - 0.024, 0.072, 0.508); g.add(hi1);
      var hi2 = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      hi2.position.set(ex + 0.026, 0.015, 0.512); g.add(hi2);
      var ch = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), mCheek);
      ch.scale.set(1.28, 0.68, 0.46); ch.position.set(ex * 1.62, -0.07, 0.40);
      g.add(ch);
    });
    var smile = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 14, Math.PI), mEye);
    smile.rotation.z = Math.PI; smile.position.set(0, -0.04, 0.475);
    g.add(smile);

    /* 챙이 자연스럽게 휘어진 밀짚모자 (LatheGeometry + 청록 리본) */
    var hatG = new THREE.Group();
    var hatPts = [
      new THREE.Vector2(0.56, -0.05), new THREE.Vector2(0.44, 0.01),
      new THREE.Vector2(0.32, 0.03), new THREE.Vector2(0.28, 0.22),
      new THREE.Vector2(0.21, 0.28), new THREE.Vector2(0.0, 0.29)
    ];
    var hat = new THREE.Mesh(new THREE.LatheGeometry(hatPts, 28), mStraw);
    addInkRim(hat, 0.02);
    hatG.add(hat);
    var band = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.318, 0.068, 24), mBand);
    band.position.set(0, 0.065, 0);
    hatG.add(band);
    var pinShell = buildScallop(0.24);
    pinShell.position.set(0.29, 0.08, 0.14); pinShell.rotation.y = 0.7;
    hatG.add(pinShell);
    hatG.position.set(0.05, 0.45, -0.02); hatG.rotation.set(-0.08, 0, -0.15);
    g.add(hatG);

    g.rotation.set(0.10, -0.22, 0);
    return g;
  }

  var BUILDERS = {
    satchel: buildSatchelClosed,
    satchelOpen: buildSatchelOpen,
    pouch: buildPouch,
    journal: buildJournal,
    letters: buildLetters,
    camera: function () { return buildCamera(false); },
    album: function () { return buildCamera(true); },
    board: buildBoard,
    mallet: buildMallet,
    mirror: buildMirror,
    pinboard: buildPinboard,
    compass: buildCompass,
    walk: buildOctopusFigurine
  };

  function addStudioLights(sc) {
    /* 깊이감 있는 4점 미니어처 디오라마 조명 (정면 백화 현상 제거) */
    var hemi = new THREE.HemisphereLight(0xd8eaf6, 0x5c3a20, 0.52);
    sc.add(hemi);
    var key = new THREE.DirectionalLight(0xffe4bc, 0.84);
    key.position.set(2.8, 3.6, 2.6);
    sc.add(key);
    var rim = new THREE.DirectionalLight(0xffc864, 0.64);
    rim.position.set(-2.8, 2.0, -2.4);
    sc.add(rim);
    var fill = new THREE.DirectionalLight(0x88bddc, 0.24);
    fill.position.set(-2.4, -0.8, 2.2);
    sc.add(fill);
  }

  /* ── 1회 스튜디오 베이크 (HUD용 192x192 슈퍼샘플링 투명 3D 아이콘) ── */
  function bakeAll() {
    if (baked || baking || !hasTHREE()) return CACHE;
    baking = true;
    var ren = null;
    try {
      var SZ = 192;
      ren = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
      ren.setPixelRatio(1);
      ren.setSize(SZ, SZ, false);
      if ('outputColorSpace' in ren && THREE.SRGBColorSpace) ren.outputColorSpace = THREE.SRGBColorSpace;
      else if ('outputEncoding' in ren && THREE.sRGBEncoding) ren.outputEncoding = THREE.sRGBEncoding;
      if (THREE.ACESFilmicToneMapping != null) {
        ren.toneMapping = THREE.ACESFilmicToneMapping;
        ren.toneMappingExposure = 0.84;
      }
      var sc = new THREE.Scene();
      addStudioLights(sc);
      var cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
      cam.position.set(0, 0.22, 3.72);
      cam.lookAt(0, 0, 0);

      var keys = Object.keys(BUILDERS);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var mesh = BUILDERS[k]();
        sc.add(mesh);
        ren.setClearColor(0x000000, 0);
        ren.clear();
        ren.render(sc, cam);
        CACHE[k] = ren.domElement.toDataURL('image/png');
        sc.remove(mesh);
        disposeGroup(mesh);
      }
      baked = true;
    } catch (e) {
      /* WebGL 불가 환경이면 조용히 폴백 */
    } finally {
      if (ren) { try { ren.dispose(); } catch (e2) {} }
      baking = false;
    }
    return CACHE;
  }

  function disposeGroup(g) {
    if (!g) return;
    g.traverse(function (o) {
      if (o.geometry) { try { o.geometry.dispose(); } catch (e) {} }
      if (o.material && !(o.userData && o.userData.sharedMat)) {
        var ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach(function (m) { try { m.dispose(); } catch (e) {} });
      }
    });
  }

  /* tools/bake-ui3d.py 가 이 파일의 Three.js 3D 모델 12종을 사전 베이크한 정적 192x192 투명 PNG */
  var STATIC_ICONS = {
    satchel:  'assets/ui/cozy/ico_satchel.png',
    pouch:    'assets/ui/cozy/ico_pouch.png',
    journal:  'assets/ui/cozy/ico_journal.png',
    letters:  'assets/ui/cozy/ico_letters.png',
    camera:   'assets/ui/cozy/ico_camera.png',
    album:    'assets/ui/cozy/ico_album.png',
    board:    'assets/ui/cozy/ico_board.png',
    mallet:   'assets/ui/cozy/ico_mallet.png',
    mirror:   'assets/ui/cozy/ico_mirror.png',
    pinboard: 'assets/ui/cozy/ico_pinboard.png',
    compass:  'assets/ui/cozy/ico_compass.png',
    walk:     'assets/ui/cozy/ico_walk.png'
  };

  /* tools/bake-portraits.py 가 tools/portraits3d.js 의 주민 8명 × 4표정 3D 흉상 32종을 사전 베이크한 투명 PNG */
  var STATIC_PORTRAITS = {
    'clothes:base':  'assets/ui/cozy/port_clothes_base.png',  'clothes:happy':  'assets/ui/cozy/port_clothes_happy.png',  'clothes:shy':  'assets/ui/cozy/port_clothes_shy.png',  'clothes:wow':  'assets/ui/cozy/port_clothes_wow.png',
    'goods:base':    'assets/ui/cozy/port_goods_base.png',    'goods:happy':    'assets/ui/cozy/port_goods_happy.png',    'goods:shy':    'assets/ui/cozy/port_goods_shy.png',    'goods:wow':    'assets/ui/cozy/port_goods_wow.png',
    'cafe:base':     'assets/ui/cozy/port_cafe_base.png',     'cafe:happy':     'assets/ui/cozy/port_cafe_happy.png',     'cafe:shy':     'assets/ui/cozy/port_cafe_shy.png',     'cafe:wow':     'assets/ui/cozy/port_cafe_wow.png',
    'sleep-1:base':  'assets/ui/cozy/port_sleep-1_base.png',  'sleep-1:happy':  'assets/ui/cozy/port_sleep-1_happy.png',  'sleep-1:shy':  'assets/ui/cozy/port_sleep-1_shy.png',  'sleep-1:wow':  'assets/ui/cozy/port_sleep-1_wow.png',
    'sleep-2:base':  'assets/ui/cozy/port_sleep-2_base.png',  'sleep-2:happy':  'assets/ui/cozy/port_sleep-2_happy.png',  'sleep-2:shy':  'assets/ui/cozy/port_sleep-2_shy.png',  'sleep-2:wow':  'assets/ui/cozy/port_sleep-2_wow.png',
    'sleep-3:base':  'assets/ui/cozy/port_sleep-3_base.png',  'sleep-3:happy':  'assets/ui/cozy/port_sleep-3_happy.png',  'sleep-3:shy':  'assets/ui/cozy/port_sleep-3_shy.png',  'sleep-3:wow':  'assets/ui/cozy/port_sleep-3_wow.png',
    'sleep-4:base':  'assets/ui/cozy/port_sleep-4_base.png',  'sleep-4:happy':  'assets/ui/cozy/port_sleep-4_happy.png',  'sleep-4:shy':  'assets/ui/cozy/port_sleep-4_shy.png',  'sleep-4:wow':  'assets/ui/cozy/port_sleep-4_wow.png',
    'stylist:base':  'assets/ui/cozy/port_stylist_base.png',  'stylist:happy':  'assets/ui/cozy/port_stylist_happy.png',  'stylist:shy':  'assets/ui/cozy/port_stylist_shy.png',  'stylist:wow':  'assets/ui/cozy/port_stylist_wow.png'
  };

  function portraitUrl(id, expr) {
    var ex = (expr === 'happy' || expr === 'shy' || expr === 'wow') ? expr : 'base';
    return STATIC_PORTRAITS[id + ':' + ex] || STATIC_PORTRAITS[id + ':base'] || '';
  }

  function iconUrl(key) {
    if (CACHE[key]) return CACHE[key];
    if (STATIC_ICONS[key]) return STATIC_ICONS[key];
    if (!baked) bakeAll();
    return CACHE[key] || '';
  }

  function hydrateIcons(root) {
    var host = root || document;
    var els = host.querySelectorAll('img[data-ui3d]');
    var n = 0;
    for (var i = 0; i < els.length; i++) {
      var img = els[i], k = img.getAttribute('data-ui3d'), u = CACHE[k] || STATIC_ICONS[k];
      if (u) {
        if (img.getAttribute('src') !== u) img.setAttribute('src', u);
        img.classList.add('ui3d-ready');
        n++;
      }
    }
    return n > 0;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   *  라이브 인터랙티브 3D 마법 가방 스테이지 (#knap-3d)
   * ═══════════════════════════════════════════════════════════════════════════ */
  var STAGE = {
    canvas: null, ren: null, sc: null, cam: null, envRT: null,
    bag: null, items: [], ribbons: [], dust: null, dustAttr: null, dustMeta: [],
    glowMesh: null, bagLight: null, hoverLight: null,
    raf: 0, openAt: 0, running: false, hovered: -1, ctxKind: 'board',
    reduced: false, w: 340, h: 420
  };

  /* 2열 × 3행 여유 있는 배치 — 가방 입구(y=-1.56)에서 황금 빛줄기가 6개 미니어처로 뻗어오름 */
  var SLOTS = [
    { key: 'pouch',    act: 'bag',    x: -0.84, y:  1.56, z:  0.04, sc: 0.60, delay: 0.02 },
    { key: 'journal',  act: 'today',  x:  0.84, y:  1.62, z:  0.04, sc: 0.60, delay: 0.06 },
    { key: 'album',    act: 'album',  x: -0.96, y:  0.64, z:  0.12, sc: 0.60, delay: 0.10 },
    { key: 'letters',  act: 'friend', x:  0.96, y:  0.68, z:  0.12, sc: 0.60, delay: 0.14 },
    { key: 'pinboard', act: 'quest',  x: -0.82, y: -0.26, z:  0.08, sc: 0.58, delay: 0.18 },
    { key: 'board',    act: 'ctx',    x:  0.84, y: -0.22, z:  0.08, sc: 0.60, delay: 0.22 }
  ];

  function createRibbonMaterial(seed, isCore) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uOpen: { value: 1 },
        uSeed: { value: seed }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'void main() {',
        '  vUv = uv;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime;',
        'uniform float uOpen;',
        'uniform float uSeed;',
        'varying vec2 vUv;',
        'void main() {',
        '  float grow = smoothstep(vUv.x - 0.16, vUv.x + 0.06, uOpen * 1.15);',
        '  float edge = pow(max(0.0, sin(vUv.y * 3.14159265)), ' + (isCore ? '1.8' : '2.8') + ');',
        '  float fadeTop = smoothstep(1.0, 0.12, vUv.x);',
        '  float fadeBot = smoothstep(0.0, 0.08, vUv.x);',
        '  float wave = 0.64 + 0.36 * sin(vUv.x * 14.0 - uTime * 2.4 + uSeed * 6.28);',
        '  vec3 col = mix(' + (isCore ? 'vec3(1.0, 0.96, 0.78), vec3(1.0, 0.76, 0.36)' : 'vec3(1.0, 0.84, 0.48), vec3(0.92, 0.58, 0.20)') + ', vUv.x);',
        '  float a = edge * fadeTop * fadeBot * wave * grow * ' + (isCore ? '0.58' : '0.26') + ';',
        '  gl_FragColor = vec4(col, a);',
        '}'
      ].join('\n')
    });
  }

  function buildStage(canvas) {
    if (!hasTHREE() || !canvas) return false;
    var ren;
    try {
      ren = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch (e) { return false; }

    if ('outputColorSpace' in ren && THREE.SRGBColorSpace) ren.outputColorSpace = THREE.SRGBColorSpace;
    else if ('outputEncoding' in ren && THREE.sRGBEncoding) ren.outputEncoding = THREE.sRGBEncoding;
    if (THREE.ACESFilmicToneMapping != null) {
      ren.toneMapping = THREE.ACESFilmicToneMapping;
      ren.toneMappingExposure = 0.84;
    }

    var sc = new THREE.Scene();
    addStudioLights(sc);

    /* 열린 가방 속에서 위로 번지는 따뜻한 황금 점광 + 호버 스포트라이트 */
    var bagLight = new THREE.PointLight(0xffcb66, 1.55, 5.4, 1.5);
    bagLight.position.set(0, -1.20, 0.46);
    sc.add(bagLight);
    var hoverLight = new THREE.PointLight(0xffe6a6, 0, 2.8, 1.6);
    hoverLight.position.set(0, 0, 1.2);
    sc.add(hoverLight);

    var cam = new THREE.PerspectiveCamera(35, 340 / 420, 0.1, 30);
    cam.position.set(0, 0.14, 6.9);
    cam.lookAt(0, -0.02, 0);

    var bagWrap = new THREE.Group();
    var bagMesh = buildSatchelOpen();
    bagMesh.scale.setScalar(0.76);
    bagWrap.add(bagMesh);
    bagWrap.position.set(0, -1.56, 0.12);
    sc.add(bagWrap);

    var glowMat = new THREE.SpriteMaterial({
      map: texSpark(),
      color: 0xffd980,
      transparent: true,
      opacity: 0.76,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var glowSp = new THREE.Sprite(glowMat);
    glowSp.position.set(0, -1.16, 0.05);
    glowSp.scale.set(1.96, 1.26, 1);
    sc.add(glowSp);

    /* 이중 레이어 6갈래 3D 황금 빛줄기 (선명한 백금 코어 + 부드러운 호박빛 외곽 안개) */
    var curves = [
      [[0, -1.30, 0.04], [-0.16, -0.74, 0.02], [-0.56,  0.02, -0.05], [-0.82, 1.32, -0.08]],
      [[0, -1.30, 0.04], [ 0.18, -0.70, 0.02], [ 0.58,  0.08, -0.05], [ 0.80, 1.38, -0.08]],
      [[0, -1.30, 0.04], [-0.09, -0.52, 0.05], [ 0.15,  0.40, -0.02], [-0.04, 1.64, -0.10]],
      [[0, -1.30, 0.04], [-0.28, -0.90, 0.06], [-0.74, -0.32,  0.02], [-0.94, 0.42, -0.06]],
      [[0, -1.30, 0.04], [ 0.28, -0.86, 0.06], [ 0.72, -0.28,  0.02], [ 0.94, 0.46, -0.06]],
      [[0, -1.30, 0.04], [ 0.04, -0.82, 0.08], [-0.12, -0.14,  0.04], [ 0.22, 0.96, -0.06]]
    ];
    var ribbons = [];
    for (var r = 0; r < curves.length; r++) {
      var pts = curves[r].map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
      var crv = new THREE.CatmullRomCurve3(pts);
      var coreMat = createRibbonMaterial(r * 0.19 + 0.07, true);
      var coreMesh = new THREE.Mesh(new THREE.TubeGeometry(crv, 44, r === 2 ? 0.022 : 0.014, 8, false), coreMat);
      sc.add(coreMesh);
      ribbons.push({ mesh: coreMesh, mat: coreMat });

      var haloMat = createRibbonMaterial(r * 0.19 + 0.07, false);
      var haloMesh = new THREE.Mesh(new THREE.TubeGeometry(crv, 36, r === 2 ? 0.062 : 0.044, 8, false), haloMat);
      sc.add(haloMesh);
      ribbons.push({ mesh: haloMesh, mat: haloMat });
    }

    var N = 80;
    var posArr = new Float32Array(N * 3);
    var dustMeta = [];
    for (var d = 0; d < N; d++) {
      var h1 = hash(d * 19 + 3), h2 = hash(d * 37 + 7), h3 = hash(d * 53 + 11), h4 = hash(d * 71 + 13);
      dustMeta.push({
        phase: h1,
        speed: 0.10 + h2 * 0.17,
        spread: 0.18 + h3 * 1.12,
        angle: h4 * Math.PI * 2,
        swirl: (h2 > 0.5 ? 1 : -1) * (0.35 + h3 * 0.65)
      });
    }
    var dGeo = new THREE.BufferGeometry();
    var dAttr = new THREE.BufferAttribute(posArr, 3);
    dGeo.setAttribute('position', dAttr);
    var dMat = new THREE.PointsMaterial({
      size: 0.16,
      map: texSpark(),
      color: 0xffe49e,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var dust = new THREE.Points(dGeo, dMat);
    sc.add(dust);

    /* 6개 3D 미니어처 슬롯 구성 */
    var items = SLOTS.map(function (sl, idx) {
      var wrap = new THREE.Group();
      var mesh = BUILDERS[sl.key]();
      wrap.add(mesh);
      wrap.position.set(sl.x, sl.y, sl.z);
      sc.add(wrap);
      return {
        slot: sl, idx: idx, wrap: wrap, mesh: mesh, key: sl.key,
        hoverAmt: 0, spin: 0
      };
    });

    STAGE.canvas = canvas; STAGE.ren = ren; STAGE.sc = sc; STAGE.cam = cam;
    STAGE.bag = bagWrap; STAGE.items = items; STAGE.ribbons = ribbons;
    STAGE.dust = dust; STAGE.dustAttr = dAttr; STAGE.dustMeta = dustMeta;
    STAGE.glowMesh = glowSp; STAGE.bagLight = bagLight; STAGE.hoverLight = hoverLight;
    return true;
  }

  function swapCtxModel(kind) {
    if (!STAGE.sc || !STAGE.items.length) return;
    var k = (kind === 'furn') ? 'mallet' : (kind === 'look') ? 'mirror' : 'board';
    var it = STAGE.items[5];
    if (!it || it.key === k) return;
    it.wrap.remove(it.mesh);
    disposeGroup(it.mesh);
    it.mesh = BUILDERS[k]();
    it.wrap.add(it.mesh);
    it.key = k;
    STAGE.ctxKind = k;
  }

  function resizeStage() {
    if (!STAGE.ren || !STAGE.canvas) return;
    var parent = STAGE.canvas.parentElement;
    var w = Math.max(260, Math.round((parent && parent.clientWidth) || 340));
    var h = Math.max(340, Math.round((parent && parent.clientHeight) || 420));
    if (w === STAGE.w && h === STAGE.h && STAGE.ren.domElement.width > 0) return;
    STAGE.w = w; STAGE.h = h;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    STAGE.ren.setPixelRatio(dpr);
    STAGE.ren.setSize(w, h, false);
    STAGE.cam.aspect = w / h;
    STAGE.cam.updateProjectionMatrix();
    syncHitboxes();
  }

  /* 3D 슬롯 좌표를 화면 % 좌표로 투영해 접근성 버튼(.knap-item)을 정확히 일치시킴 */
  var _proj = null;
  function syncHitboxes() {
    if (!STAGE.cam || !STAGE.canvas) return;
    if (!_proj) _proj = new THREE.Vector3();
    var parent = STAGE.canvas.parentElement;
    if (!parent) return;
    var btns = parent.querySelectorAll('.knap-item');
    for (var i = 0; i < SLOTS.length && i < btns.length; i++) {
      var sl = SLOTS[i];
      _proj.set(sl.x, sl.y, sl.z).project(STAGE.cam);
      var lx = (_proj.x * 0.5 + 0.5) * 100;
      var ty = (1 - (_proj.y * 0.5 + 0.5)) * 100;
      btns[i].style.left = lx.toFixed(2) + '%';
      btns[i].style.top = ty.toFixed(2) + '%';
    }
  }

  function easeOutBack(t) {
    var c1 = 1.45, c3 = c1 + 1, x = t - 1;
    return 1 + c3 * x * x * x + c1 * x * x;
  }

  function renderStageFrame(ts) {
    if (!STAGE.ren || !STAGE.sc) return;
    if (!STAGE.openAt) STAGE.openAt = ts;
    var elapsed = STAGE.reduced ? 2.0 : Math.max(0, (ts - STAGE.openAt) / 1000);

    var bagP = Math.min(1, elapsed / 0.32);
    var bagScale = 0.72 + 0.28 * easeOutBack(bagP);
    STAGE.bag.scale.setScalar(bagScale);
    STAGE.bag.rotation.y = Math.sin(elapsed * 0.85) * 0.08;

    var ribOpen = Math.min(1, elapsed / 0.48);
    for (var r = 0; r < STAGE.ribbons.length; r++) {
      STAGE.ribbons[r].mat.uniforms.uTime.value = elapsed;
      STAGE.ribbons[r].mat.uniforms.uOpen.value = ribOpen;
    }
    STAGE.glowMesh.material.opacity = (0.74 + 0.14 * Math.sin(elapsed * 2.3)) * Math.min(1, elapsed / 0.25);
    STAGE.bagLight.intensity = 1.65 + 0.35 * Math.sin(elapsed * 2.1);

    /* 3D 황금 먼지 입자 상승 */
    var arr = STAGE.dustAttr.array;
    for (var d = 0; d < STAGE.dustMeta.length; d++) {
      var m = STAGE.dustMeta[d];
      var u = (m.phase + elapsed * m.speed) % 1;
      var rad = (0.14 + u * m.spread) * Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5);
      var ang = m.angle + u * m.swirl * 2.6;
      arr[d * 3]     = Math.cos(ang) * rad;
      arr[d * 3 + 1] = -1.22 + u * 3.22;
      arr[d * 3 + 2] = 0.08 + Math.sin(ang) * rad * 0.42;
    }
    STAGE.dustAttr.needsUpdate = true;

    var hovTarget = null;
    for (var i = 0; i < STAGE.items.length; i++) {
      var it = STAGE.items[i], sl = it.slot;
      var p = Math.max(0, Math.min(1, (elapsed - sl.delay) / 0.42));
      var e = easeOutBack(p);
      var isHov = (STAGE.hovered === i);
      it.hoverAmt += ((isHov ? 1 : 0) - it.hoverAmt) * (STAGE.reduced ? 1 : 0.18);
      if (isHov && !STAGE.reduced) it.spin += 0.032;
      else it.spin *= 0.9;

      var bob = STAGE.reduced ? 0 : Math.sin(elapsed * 1.7 + i * 1.05) * 0.045;
      var sx = sl.x * e;
      var sy = -1.22 + (sl.y + 1.22) * e + bob + it.hoverAmt * 0.09;
      var sz = sl.z * e + it.hoverAmt * 0.26;

      it.wrap.position.set(sx, sy, sz);
      var sc = Math.max(0.01, sl.sc * (0.22 + 0.78 * Math.min(1.06, e)) * (1 + it.hoverAmt * 0.14));
      it.wrap.scale.setScalar(sc);
      it.wrap.rotation.y = (1 - Math.min(1, p)) * 1.1 + Math.sin(elapsed * 0.9 + i * 0.9) * 0.14 + it.spin;
      it.wrap.rotation.x = it.hoverAmt * -0.1;
      if (isHov) hovTarget = it;
    }

    if (STAGE.hoverLight) {
      if (hovTarget) {
        STAGE.hoverLight.position.set(hovTarget.wrap.position.x, hovTarget.wrap.position.y + 0.18, hovTarget.wrap.position.z + 1.0);
        STAGE.hoverLight.intensity += (1.1 - STAGE.hoverLight.intensity) * 0.2;
      } else {
        STAGE.hoverLight.intensity *= 0.85;
      }
    }

    STAGE.ren.setClearColor(0x000000, 0);
    STAGE.ren.clear();
    STAGE.ren.render(STAGE.sc, STAGE.cam);
  }

  function stageLoop(ts) {
    if (!STAGE.running) return;
    renderStageFrame(ts);
    if (!STAGE.reduced) STAGE.raf = requestAnimationFrame(stageLoop);
    else STAGE.raf = 0;
  }

  function openStage(canvas, opts) {
    if (!canvas || !hasTHREE()) return false;
    var o = opts || {};
    STAGE.reduced = !!o.reduced;
    if (!STAGE.ren) {
      if (!buildStage(canvas)) return false;
    }
    swapCtxModel(o.ctx || 'ride');
    STAGE.hovered = -1;
    STAGE.openAt = 0;
    STAGE.running = true;
    resizeStage();
    syncHitboxes();
    renderStageFrame(performance.now());
    if (STAGE.raf) cancelAnimationFrame(STAGE.raf);
    if (!STAGE.reduced) STAGE.raf = requestAnimationFrame(stageLoop);
    return true;
  }

  function closeStage() {
    STAGE.running = false;
    STAGE.hovered = -1;
    if (STAGE.raf) { cancelAnimationFrame(STAGE.raf); STAGE.raf = 0; }
  }

  function setHover(idx) {
    STAGE.hovered = (typeof idx === 'number') ? idx : -1;
    if (STAGE.running && STAGE.reduced) renderStageFrame(performance.now());
  }

  function isStageReady() { return !!STAGE.ren; }

  return {
    bakeAll: bakeAll,
    iconUrl: iconUrl,
    portraitUrl: portraitUrl,
    hydrateIcons: hydrateIcons,
    openStage: openStage,
    closeStage: closeStage,
    setHover: setHover,
    resizeStage: resizeStage,
    isStageReady: isStageReady
  };
})();
