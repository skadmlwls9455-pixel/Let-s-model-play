/* js/ui3d.js — Three.js 기반 3D 수공예 미니어처 모델러 & 마법 가방 3D 인터랙티브 스테이지 (v3 정밀 조각)
 *
 * 규칙:
 *  - AI 생성형 이미지 0장 · 100% 코드 기반 Three.js 3D 모델링(파라메트릭 곡면 · Lathe · Extrude · Tapered Tube) + 절차적 Canvas 텍스처
 *  - 비결정적 난수 절대 금지 (결정적 해시·LCG만 사용)
 *  - 평소 게임 중엔 WebGL 컨텍스트 1개 유지 (HUD 아이콘은 tools/bake-ui3d.py 사전 베이크 PNG 사용, 0ms 부팅)
 *  - 마법 가방(#knapsack-pop)이 열려 있을 때만(메인 장면 pause 상태) 라이브 3D 스테이지 렌더(이중 황금 빛줄기 셰이더 + 3D 입자 + 호버 턴테이블)
 */
var UI3D = (function () {
  'use strict';

  var CACHE = {};      /* 베이크된 PNG dataURL 캐시 { key: dataURL } */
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

  /* ── 절차적 텍스처 (깔끔하고 정돈된 닌텐도 토이 디오라마 톤 · 과한 노이즈 억제) ── */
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

  /* 부드럽게 태닝된 가죽 (과한 검정 잡티 제거, 정갈한 크림 박음질) */
  function texLeather(name, topCol, botCol, stitch) {
    return makeCanvasTex('leather3_' + name, 256, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, topCol); gr.addColorStop(0.6, botCol); gr.addColorStop(1, '#4a2410');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      var rg = g.createRadialGradient(w * 0.44, h * 0.36, w * 0.1, w * 0.5, h * 0.5, w * 0.74);
      rg.addColorStop(0, 'rgba(255,232,196,0.16)');
      rg.addColorStop(0.68, 'rgba(0,0,0,0)');
      rg.addColorStop(1, 'rgba(34,14,5,0.22)');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
      var rnd = mkRand(name.length * 911 + 29);
      for (var i = 0; i < 420; i++) {
        var x = rnd() * w, y = rnd() * h, r = 0.8 + rnd() * 1.8;
        g.fillStyle = rnd() > 0.5 ? 'rgba(255,236,204,0.045)' : 'rgba(38,16,6,0.05)';
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      if (stitch) {
        g.save();
        g.strokeStyle = 'rgba(38,16,6,0.28)'; g.lineWidth = 5; g.setLineDash([10, 8]);
        g.strokeRect(20, 20, w - 40, h - 40);
        g.strokeStyle = 'rgba(250,232,194,0.92)'; g.lineWidth = 3.2; g.setLineDash([9, 9]);
        g.strokeRect(19, 19, w - 38, h - 38);
        g.restore();
      }
    }, { repeat: !stitch });
  }

  function texLeatherBump(stitch) {
    return makeCanvasTex('leather3_bump_' + (stitch ? 's' : 'p'), 128, 128, function (g, w, h) {
      g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
      var rnd = mkRand(stitch ? 401 : 409);
      for (var i = 0; i < 360; i++) {
        var v = Math.floor(118 + rnd() * 22);
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 1.6, 0, Math.PI * 2); g.fill();
      }
      if (stitch) {
        g.strokeStyle = '#525252'; g.lineWidth = 2.4; g.setLineDash([5, 4]);
        g.strokeRect(10, 10, w - 20, h - 20);
      }
    }, { repeat: !stitch, linear: true });
  }

  /* 깨끗하고 매끈한 수공예 원목 결 (과한 줄무늬 없이 은은한 목재 광택) */
  function texWood(name, base, dark, hi) {
    return makeCanvasTex('wood3_' + name, 256, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, dark); gr.addColorStop(0.28, base); gr.addColorStop(0.56, hi || base); gr.addColorStop(1, dark);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      var rnd = mkRand(name.length * 577 + 53);
      for (var y = 0; y < h; y += 3) {
        g.strokeStyle = (y % 9 === 0) ? (hi || base) : dark;
        g.globalAlpha = 0.08 + rnd() * 0.12;
        g.lineWidth = 1.2 + rnd() * 1.4;
        g.beginPath(); g.moveTo(0, y);
        g.bezierCurveTo(w * 0.32, y + (rnd() - 0.5) * 6, w * 0.68, y + (rnd() - 0.5) * 6, w, y + (rnd() - 0.5) * 3);
        g.stroke();
      }
      g.globalAlpha = 1;
    }, { repeat: true });
  }

  function texWoodBump() {
    return makeCanvasTex('wood3_bump', 128, 128, function (g, w, h) {
      g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
      var rnd = mkRand(811);
      for (var y = 0; y < h; y += 3) {
        var v = Math.floor(118 + rnd() * 20);
        g.strokeStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (rnd() - 0.5) * 2); g.stroke();
      }
    }, { repeat: true, linear: true });
  }

  /* 포근한 크림-오트밀 파스텔 깅엄 리넨 (복주머니용 — 칙칙한 갈색 격자 제거) */
  function texPouchCloth() {
    return makeCanvasTex('pouch3_cloth', 256, 256, function (g, w, h) {
      g.fillStyle = '#f2e4c8'; g.fillRect(0, 0, w, h);
      /* 은은한 따뜻한 벌꿀-모래색 깅엄 직조 띠 */
      var step = 32;
      g.fillStyle = 'rgba(206, 168, 118, 0.24)';
      for (var x = 0; x < w; x += step) g.fillRect(x, 0, step * 0.44, h);
      for (var y = 0; y < h; y += step) g.fillRect(0, y, w, step * 0.44);
      /* 미세한 린넨 실결 */
      g.fillStyle = 'rgba(255, 250, 238, 0.26)';
      for (var i = 0; i < w; i += 6) {
        g.fillRect(i, 0, 1.5, h);
        g.fillRect(0, i, w, 1.5);
      }
    }, { repeat: true });
  }

  function texLinenBump() {
    return makeCanvasTex('linen3_bump', 96, 96, function (g, w, h) {
      g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 4) {
        for (var x = 0; x < w; x += 4) {
          var hi = (((x + y) / 4) % 2 === 0);
          g.fillStyle = hi ? '#929292' : '#6e6e6e';
          g.fillRect(x, y, 3, 2);
        }
      }
    }, { repeat: true, linear: true });
  }

  function texCork() {
    return makeCanvasTex('cork3_board', 128, 128, function (g, w, h) {
      g.fillStyle = '#c89966'; g.fillRect(0, 0, w, h);
      var rnd = mkRand(619);
      for (var i = 0; i < 380; i++) {
        var r = 1.2 + rnd() * 2.8;
        g.fillStyle = rnd() > 0.55 ? 'rgba(146,96,48,0.20)' : (rnd() > 0.28 ? 'rgba(238,204,154,0.22)' : 'rgba(112,72,36,0.18)');
        g.beginPath(); g.ellipse(rnd() * w, rnd() * h, r, r * 0.72, rnd() * Math.PI, 0, Math.PI * 2); g.fill();
      }
    }, { repeat: true });
  }

  /* 256×256 크라프트 씨앗 봉투 앞면 (정갈한 크림 라벨 프레임 + 테두리) */
  function texSeedPacket() {
    return makeCanvasTex('seed3_pkt', 256, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#e6c58d'); gr.addColorStop(1, '#c99e60');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      /* 중앙 크림 원형 배지 + 이중 초록 테두리 */
      g.fillStyle = '#f8efd8';
      g.beginPath(); g.roundRect ? g.roundRect(28, 42, w - 56, h - 76, 18) : g.rect(28, 42, w - 56, h - 76); g.fill();
      g.strokeStyle = '#5a8e4e'; g.lineWidth = 6;
      g.beginPath(); g.roundRect ? g.roundRect(38, 52, w - 76, h - 96, 12) : g.rect(38, 52, w - 76, h - 96); g.stroke();
      /* 작은 땅 언덕 장식 */
      g.fillStyle = '#a87d4a';
      g.beginPath(); g.ellipse(w * 0.5, h * 0.72, 46, 14, 0, 0, Math.PI * 2); g.fill();
    });
  }

  /* 256×256 탐험 일지 좌/우 페이지 (깔끔한 바닷가 지도 + 웃는 문어 스탬프) */
  function texJournalPage(side) {
    return makeCanvasTex('page3_j_' + side, 256, 256, function (g, w, h) {
      var gr = g.createLinearGradient(side === 'L' ? w : 0, 0, side === 'L' ? 0 : w, 0);
      gr.addColorStop(0, '#d2ba92');
      gr.addColorStop(0.14, '#f6ebd4');
      gr.addColorStop(0.90, '#fbf3e2');
      gr.addColorStop(1, '#e6d2ad');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(130,90,52,0.28)'; g.lineWidth = 3;
      g.strokeRect(18, 18, w - 36, h - 36);
      if (side === 'L') {
        g.fillStyle = 'rgba(122,190,204,0.42)';
        g.beginPath(); g.moveTo(28, 152); g.bezierCurveTo(86, 126, 158, 174, 228, 138); g.lineTo(228, 224); g.lineTo(28, 224); g.closePath(); g.fill();
        g.strokeStyle = '#488496'; g.lineWidth = 3.5;
        g.beginPath(); g.moveTo(28, 152); g.bezierCurveTo(86, 126, 158, 174, 228, 138); g.stroke();
        g.save(); g.strokeStyle = '#c4523a'; g.lineWidth = 3.5; g.setLineDash([7, 7]);
        g.beginPath(); g.moveTo(54, 108); g.quadraticCurveTo(126, 56, 198, 108); g.stroke();
        g.restore();
        g.fillStyle = '#e05846';
        g.beginPath(); g.arc(124, 86, 24, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#2a1a16';
        g.beginPath(); g.arc(115, 84, 3.8, 0, Math.PI * 2); g.arc(133, 84, 3.8, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#2a1a16'; g.lineWidth = 2.6; g.lineCap = 'round';
        g.beginPath(); g.arc(124, 91, 5, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
        g.fillStyle = '#e0a238';
        g.beginPath(); g.arc(198, 108, 9, 0, Math.PI * 2); g.fill();
      } else {
        g.fillStyle = '#c85a3a';
        g.beginPath(); g.roundRect ? g.roundRect(34, 38, 102, 11, 5) : g.rect(34, 38, 102, 11); g.fill();
        g.strokeStyle = 'rgba(92,62,38,0.58)'; g.lineWidth = 5; g.lineCap = 'round';
        for (var r = 0; r < 6; r++) {
          var yy = 78 + r * 24;
          g.beginPath(); g.moveTo(36, yy);
          g.lineTo(w - (r === 5 ? 96 : 38 + (r % 3) * 18), yy);
          g.stroke();
        }
      }
    });
  }

  /* 거북 등딱지 상감 육각 모자이크 (밝고 맑은 에메랄드-옥색) */
  function texTurtleShell() {
    return makeCanvasTex('turtle3_shell', 256, 256, function (g, w, h) {
      var gr = g.createRadialGradient(w * 0.44, h * 0.34, 10, w * 0.5, h * 0.5, w * 0.62);
      gr.addColorStop(0, '#88e0cf'); gr.addColorStop(0.55, '#46a899'); gr.addColorStop(1, '#266d66');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      function hex(cx, cy, rad) {
        g.beginPath();
        for (var i = 0; i < 6; i++) {
          var a = i * Math.PI / 3 - Math.PI / 6;
          var px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
        g.fillStyle = 'rgba(255,250,226,0.12)'; g.fill();
        g.strokeStyle = '#f5e4bc'; g.lineWidth = 6.5; g.stroke();
      }
      hex(128, 128, 44);
      for (var k = 0; k < 6; k++) {
        var a2 = k * Math.PI / 3;
        hex(128 + Math.cos(a2) * 82, 128 + Math.sin(a2) * 82, 40);
      }
    });
  }

  /* 티크+메이플 2톤 서프보드 덱 무늬 */
  function texSurfDeck() {
    return makeCanvasTex('surf3_deck', 256, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, '#9e6230'); gr.addColorStop(0.24, '#d99e5c'); gr.addColorStop(0.5, '#e8b674'); gr.addColorStop(0.76, '#d99e5c'); gr.addColorStop(1, '#9e6230');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      /* 중앙 크림 스트링거 라인 + 얇은 월넛 핀스트라이프 */
      g.fillStyle = '#f6ebd2'; g.fillRect(w * 0.47, 0, w * 0.06, h);
      g.fillStyle = '#6e3d1a'; g.fillRect(w * 0.455, 0, w * 0.015, h); g.fillRect(w * 0.53, 0, w * 0.015, h);
    });
  }

  /* 거울 유리 — 따뜻한 파스텔 하늘 반사광 */
  function texMirrorGlass() {
    return makeCanvasTex('mirror3_glass', 256, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, '#d8f1fb');
      gr.addColorStop(0.45, '#a8d9ee');
      gr.addColorStop(0.78, '#8ec2de');
      gr.addColorStop(1, '#c4e0ee');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      /* 사선 부드러운 유리 하이라이트 2줄 */
      g.save();
      g.translate(w * 0.5, h * 0.5); g.rotate(-0.62);
      g.fillStyle = 'rgba(255,255,255,0.44)';
      g.fillRect(-w, -46, w * 2, 26);
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.fillRect(-w, -8, w * 2, 10);
      g.restore();
    });
  }

  /* 256×256 항해 나침반 상아색 문자판 */
  function texCompassDial() {
    return makeCanvasTex('compass3_dial', 256, 256, function (g, w, h) {
      var cx = w / 2, cy = h / 2;
      var gr = g.createRadialGradient(cx, cy, 8, cx, cy, 122);
      gr.addColorStop(0, '#fff9ea'); gr.addColorStop(0.78, '#ecd9b2'); gr.addColorStop(1, '#bfa06a');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 124, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#684322'; g.lineWidth = 5;
      g.beginPath(); g.arc(cx, cy, 108, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = 'rgba(104,67,34,0.34)'; g.lineWidth = 2.5;
      g.beginPath(); g.arc(cx, cy, 88, 0, Math.PI * 2); g.stroke();
      for (var p = 0; p < 8; p++) {
        var pa = p * Math.PI / 4, big = (p % 2 === 0);
        var len = big ? 74 : 46, hw = big ? 13 : 8;
        g.save(); g.translate(cx, cy); g.rotate(pa);
        g.fillStyle = big ? '#7a4e26' : '#a87d48';
        g.beginPath(); g.moveTo(0, -len); g.lineTo(hw, 0); g.lineTo(0, 0); g.closePath(); g.fill();
        g.fillStyle = big ? '#e6c588' : '#d6b072';
        g.beginPath(); g.moveTo(0, -len); g.lineTo(-hw, 0); g.lineTo(0, 0); g.closePath(); g.fill();
        g.restore();
      }
      for (var i = 0; i < 32; i++) {
        var a = i * Math.PI / 16, maj = (i % 8 === 0), mid = (i % 4 === 0);
        g.strokeStyle = maj ? '#5c3618' : 'rgba(104,67,34,0.48)';
        g.lineWidth = maj ? 5 : (mid ? 3 : 1.6);
        var r0 = maj ? 82 : (mid ? 92 : 98);
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        g.lineTo(cx + Math.cos(a) * 108, cy + Math.sin(a) * 108);
        g.stroke();
      }
    });
  }

  function texPinNote() {
    return makeCanvasTex('pin3_note', 256, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, '#fcf3df'); gr.addColorStop(1, '#ead7b2');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(134,94,54,0.24)'; g.lineWidth = 4; g.strokeRect(12, 12, w - 24, h - 24);
      /* 작은 산호 체크 점 + 정갈한 3줄 */
      g.fillStyle = '#db6840';
      g.beginPath(); g.arc(54, 72, 15, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#684428'; g.lineWidth = 8.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(88, 72); g.lineTo(208, 72); g.stroke();
      g.strokeStyle = 'rgba(104,68,40,0.52)'; g.lineWidth = 7;
      g.beginPath(); g.moveTo(44, 124); g.lineTo(204, 124); g.stroke();
      g.beginPath(); g.moveTo(44, 166); g.lineTo(180, 166); g.stroke();
      g.beginPath(); g.moveTo(44, 206); g.lineTo(144, 206); g.stroke();
    });
  }

  function texPolaroid() {
    return makeCanvasTex('polaroid3_sea', 256, 256, function (g, w, h) {
      g.fillStyle = '#fbf4e4'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(116,88,62,0.18)'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
      var sky = g.createLinearGradient(20, 20, 20, 136);
      sky.addColorStop(0, '#6bb4cf'); sky.addColorStop(0.55, '#f6c894'); sky.addColorStop(1, '#ee9674');
      g.fillStyle = sky; g.fillRect(20, 20, w - 40, 114);
      g.fillStyle = '#fff5c8'; g.beginPath(); g.arc(172, 82, 24, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f8eedb'; g.fillRect(58, 66, 18, 56);
      g.fillStyle = '#d95544'; g.fillRect(58, 80, 18, 12); g.fillRect(54, 60, 26, 8);
      g.fillStyle = '#3c859e'; g.fillRect(20, 126, w - 40, 62);
      g.strokeStyle = 'rgba(255,248,226,0.62)'; g.lineWidth = 4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(132, 144); g.lineTo(202, 144); g.moveTo(148, 158); g.lineTo(190, 158); g.stroke();
      g.fillStyle = '#e05442'; g.beginPath(); g.arc(96, 154, 17, 0, Math.PI * 2); g.fill();
    });
  }

  function texPostcard() {
    return makeCanvasTex('postcard3_back', 256, 256, function (g, w, h) {
      g.fillStyle = '#f8efd9'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(130,96,60,0.22)'; g.lineWidth = 4; g.strokeRect(8, 8, w - 16, h - 16);
      /* 우표 (청록 바다 + 작은 해) */
      g.fillStyle = '#6db6c8'; g.fillRect(168, 26, 58, 66);
      g.strokeStyle = '#f8efd9'; g.lineWidth = 4; g.setLineDash([5, 4]); g.strokeRect(168, 26, 58, 66); g.setLineDash([]);
      g.fillStyle = '#fae09a'; g.beginPath(); g.arc(198, 50, 11, 0, Math.PI * 2); g.fill();
      /* 소인 물결선 */
      g.strokeStyle = 'rgba(136,84,56,0.42)'; g.lineWidth = 3;
      for (var i = 0; i < 3; i++) {
        g.beginPath(); g.moveTo(116, 44 + i * 14); g.quadraticCurveTo(136, 36 + i * 14, 156, 44 + i * 14); g.stroke();
      }
    });
  }

  function texStraw() {
    return makeCanvasTex('straw3_weave', 128, 128, function (g, w, h) {
      g.fillStyle = '#ecc574'; g.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 6) {
        g.fillStyle = (y % 12 === 0) ? 'rgba(164,114,46,0.20)' : 'rgba(255,244,206,0.24)';
        g.fillRect(0, y, w, 2.2);
        for (var x = (y % 12 === 0 ? 0 : 6); x < w; x += 12) {
          g.fillStyle = 'rgba(148,100,38,0.14)';
          g.fillRect(x, y, 5, 4);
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

  /* ── 부드러운 닌텐도 토이 디오라마 재질 (실제 bumpMap 지원 · 버텍스 컬러 AO 지원) ── */
  function matStd(color, opts) {
    var o = opts || {};
    var rough = o.rough != null ? o.rough : 0.58;
    var metal = o.metal != null ? o.metal : 0.04;
    if (o.clearcoat != null && rough > 0.22) rough = Math.max(0.14, rough - o.clearcoat * 0.16);
    var shiny = Math.round(Math.max(12, Math.min(120, (1 - rough) * (1 - rough) * 96 + metal * 34)));
    var specCol = o.specular != null ? o.specular : (
      metal > 0.55 ? 0xf2cb72 : (rough < 0.24 ? 0xd2ecfc : (rough < 0.52 ? 0x5c4230 : 0x2c2018))
    );
    var params = {
      color: color,
      specular: specCol,
      shininess: shiny,
      map: o.map || null,
      emissive: o.emissive || 0x000000,
      emissiveIntensity: o.emissiveIntensity || 0,
      side: o.side || THREE.FrontSide,
      transparent: !!o.transparent,
      opacity: o.opacity != null ? o.opacity : 1,
      vertexColors: !!o.vertexColors
    };
    if (o.bump) {
      params.bumpMap = o.bump;
      params.bumpScale = o.bumpScale != null ? o.bumpScale * 0.65 : 0.012;
    }
    return new THREE.MeshPhongMaterial(params);
  }

  /* ── 색조 조화 섬세 윤곽선 (두껍고 탁한 검은 블렌더 외곽선 대신, 재질별 따뜻한 톤의 가는 윤곽) ── */
  var INK_MAT_CACHE = {};
  function getInkMat(col) {
    var c = col != null ? col : 0x3b2114;
    if (!INK_MAT_CACHE[c]) INK_MAT_CACHE[c] = new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide });
    return INK_MAT_CACHE[c];
  }

  function addInkRim(mesh, thick, col) {
    if (!mesh || !mesh.geometry) return mesh;
    var g = mesh.geometry.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    var p = g.attributes.position, n = g.attributes.normal, cnt = p.count;
    var acc = new Map();
    var keys = new Array(cnt);
    for (var i = 0; i < cnt; i++) {
      var k = (Math.round(p.getX(i) * 200) + 512) + ((Math.round(p.getY(i) * 200) + 512) * 1024) + ((Math.round(p.getZ(i) * 200) + 512) * 1048576);
      keys[i] = k;
      var a = acc.get(k);
      if (!a) acc.set(k, [n.getX(i), n.getY(i), n.getZ(i)]);
      else { a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); }
    }
    /* 기존보다 섬세하고 균일하게 (0.68x 축소) */
    var t = (thick || 0.018) * 0.68;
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
    var rr = Math.min(r, w * 0.48, h * 0.48);
    s.moveTo(x + rr, y);
    s.lineTo(x + w - rr, y); s.quadraticCurveTo(x + w, y, x + w, y + rr);
    s.lineTo(x + w, y + h - rr); s.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    s.lineTo(x + rr, y + h); s.quadraticCurveTo(x, y + h, x, y + h - rr);
    s.lineTo(x, y + rr); s.quadraticCurveTo(x, y, x + rr, y);
    return s;
  }

  /* 고해상도 매끈한 쿠션 면취 블록 (각진 BoxGeometry 대체 · 0..1 UV 정규화로 가죽 박음질이 테두리에 정확히 맞음) */
  function makeRoundedBlock(w, h, d, r, mat, bevelSeg) {
    var g = new THREE.ExtrudeGeometry(roundedRectShape(w, h, r), {
      depth: d, curveSegments: 10, bevelEnabled: true,
      bevelThickness: r * 0.50, bevelSize: r * 0.46, bevelSegments: Math.max(3, bevelSeg || 4)
    });
    g.center();
    g.computeBoundingBox();
    var bb = g.boundingBox, sx = Math.max(1e-4, bb.max.x - bb.min.x), sy = Math.max(1e-4, bb.max.y - bb.min.y);
    var pa = g.attributes.position, uvs = new Float32Array(pa.count * 2);
    for (var i = 0; i < pa.count; i++) {
      uvs[i * 2] = (pa.getX(i) - bb.min.x) / sx;
      uvs[i * 2 + 1] = (pa.getY(i) - bb.min.y) / sy;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    return new THREE.Mesh(g, mat);
  }

  function makeBox(w, h, d, mat, pos, rot) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    return m;
  }

  /* 굵기가 매끄럽게 가늘어지는 유기적 3D 튜브 (문어 촉수 · 매듭 끈 · 리본 끝 — 파이프+구 이음새 제거) */
  function makeTaperedTube(curve, tubSegs, radSegs, rStart, rEnd, mat) {
    var frames = curve.computeFrenetFrames(tubSegs, false);
    var pos = [], idx = [];
    var P = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), V = new THREE.Vector3();
    var rings = tubSegs + 1;
    var ringCols = radSegs + 1;

    /* 시작 반구 캡 + 본체 + 끝 반구 캡을 하나의 연속 메시로 */
    var capSteps = 4;
    var totalRings = capSteps + rings + capSteps;
    function pushRing(center, norm, binorm, tang, rad, tangOff) {
      for (var j = 0; j <= radSegs; j++) {
        var phi = (j / radSegs) * Math.PI * 2;
        var cp = Math.cos(phi), sp = Math.sin(phi);
        V.copy(center)
          .addScaledVector(norm, cp * rad)
          .addScaledVector(binorm, sp * rad)
          .addScaledVector(tang, tangOff);
        pos.push(V.x, V.y, V.z);
      }
    }
    var p0 = curve.getPointAt(0);
    for (var cs = capSteps; cs >= 1; cs--) {
      var ang0 = (cs / capSteps) * (Math.PI * 0.5);
      pushRing(p0, frames.normals[0], frames.binormals[0], frames.tangents[0], rStart * Math.cos(ang0), -rStart * Math.sin(ang0));
    }
    for (var i = 0; i <= tubSegs; i++) {
      var u = i / tubSegs;
      var rad = rStart + (rEnd - rStart) * (u * u * (3 - 2 * u));
      curve.getPointAt(u, P);
      N.copy(frames.normals[i]);
      B.copy(frames.binormals[i]);
      pushRing(P, N, B, frames.tangents[i], rad, 0);
    }
    var p1 = curve.getPointAt(1);
    for (var ce = 1; ce <= capSteps; ce++) {
      var ang1 = (ce / capSteps) * (Math.PI * 0.5);
      pushRing(p1, frames.normals[tubSegs], frames.binormals[tubSegs], frames.tangents[tubSegs], rEnd * Math.cos(ang1), rEnd * Math.sin(ang1));
    }
    for (var r = 0; r < totalRings - 1; r++) {
      for (var c = 0; c < radSegs; c++) {
        var a = r * ringCols + c;
        var b = (r + 1) * ringCols + c;
        var c2 = (r + 1) * ringCols + (c + 1);
        var d2 = r * ringCols + (c + 1);
        idx.push(a, d2, b, b, d2, c2);
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  }

  /* 3D 황동 버클 프레임 (부드러운 둥근 모서리 + 핀) */
  function makeBrassBuckle(matBrass) {
    var g = new THREE.Group();
    var outer = roundedRectShape(0.16, 0.145, 0.040);
    var hole = new THREE.Path();
    hole.moveTo(-0.042, -0.034); hole.lineTo(0.042, -0.034);
    hole.lineTo(0.042, 0.034); hole.lineTo(-0.042, 0.034); hole.closePath();
    outer.holes.push(hole);
    var geo = new THREE.ExtrudeGeometry(outer, { depth: 0.022, curveSegments: 8, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.009, bevelSegments: 3 });
    geo.center();
    g.add(new THREE.Mesh(geo, matBrass));
    var prong = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.11, 10), matBrass);
    prong.position.set(0, 0.004, 0.013);
    g.add(prong);
    return g;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   *  핵심 조각: 진짜 이매패류 3D 가리비 조개 (buildScallop)
   *  - 평면 부채(Extrude) + 6각 막대(Cylinder) 완전 폐기!
   *  - 56×26 고해상도 연속 파라메트릭 양쪽 껍데기 곡면(BufferGeometry)으로
   *    9개 도톰한 방사형 볼록 골(rib), 물결 테두리, 통통한 돔 배, 귀여운 좌우 경첩 귀(auricle),
   *    진주빛 상아→산호복숭아 정점 색 그라데이션 + 틈새 크림빛 안쪽 진주광을 한 번에 조각!
   * ═══════════════════════════════════════════════════════════════════════════ */
  function buildScallop(scale, opts) {
    var o = opts || {};
    var g = new THREE.Group();
    var U = 54, V = 24;
    var ribs = 9;
    var monoBrass = !!o.brass;

    function buildValve(signZ) {
      var pos = [], col = [], idx = [];
      var cUmbo   = new THREE.Color(monoBrass ? 0xf7db86 : 0xfff0df);
      var cRidge  = new THREE.Color(monoBrass ? 0xf2c65e : 0xffbaa4);
      var cValley = new THREE.Color(monoBrass ? 0xae761e : 0xcc5042);
      var cTip    = new THREE.Color(monoBrass ? 0xe4ad42 : 0xe8705c);
      var tmpC = new THREE.Color();

      for (var iv = 0; iv <= V; iv++) {
        var v = iv / V; /* 0 = 꼭지(umbo), 1 = 물결 가장자리 */
        var domeProf = Math.sin(v * Math.PI);
        var bulge = Math.pow(Math.max(0, domeProf), 0.72) * (signZ > 0 ? 0.23 : 0.16);
        var ribGrow = Math.pow(v, 0.76) * Math.sin(Math.min(1, v * 1.08) * Math.PI * 0.92);
        var ringRipple = 0.006 * Math.sin(v * Math.PI * 10) * v;

        for (var iu = 0; iu <= U; iu++) {
          var u = (iu / U) * 2 - 1;
          var a = u * 1.18;

          var phase = (u + 1) * 0.5 * ribs * Math.PI;
          var waveRaw = Math.abs(Math.sin(phase));
          var lobe = Math.pow(waveRaw, 0.75);

          var edgeFade = 1 - 0.14 * u * u;
          var rOuter = (0.50 * edgeFade) + 0.056 * lobe * (0.45 + 0.55 * (1 - u * u));
          var r = 0.042 * (1 - v) + v * rOuter;

          var x = Math.sin(a) * r;
          var y = -0.26 + Math.cos(a) * r * 0.96 + (1 - Math.abs(u)) * 0.025 * v;

          var ribZ = 0.046 * ribGrow * (lobe - 0.35) * (1 - 0.25 * u * u);
          var z = signZ * (bulge * (1 - 0.28 * u * u) + ribZ + ringRipple);
          if (v > 0.90) {
            var rimT = (v - 0.90) / 0.10;
            z *= (1 - 0.78 * rimT * rimT);
          }

          pos.push(x, y, z);

          var ridgeMix = lobe;
          tmpC.copy(cValley).lerp(cRidge, ridgeMix * 0.86 + 0.08);
          tmpC.lerp(cTip, v * 0.34);
          tmpC.lerp(cUmbo, Math.pow(1 - v, 2.0) * 0.76);
          if (v > 0.86) tmpC.lerp(cUmbo, ((v - 0.86) / 0.14) * 0.20);
          col.push(tmpC.r, tmpC.g, tmpC.b);
        }
      }
      var row = U + 1;
      for (var r2 = 0; r2 < V; r2++) {
        for (var c2 = 0; c2 < U; c2++) {
          var a2 = r2 * row + c2;
          var b2 = (r2 + 1) * row + c2;
          var c3 = (r2 + 1) * row + (c2 + 1);
          var d3 = r2 * row + (c2 + 1);
          if (signZ > 0) idx.push(a2, d3, b2, b2, d3, c3);
          else idx.push(a2, b2, d3, b2, c3, d3);
        }
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return geo;
    }

    var matShell = matStd(0xffffff, {
      vertexColors: true,
      rough: monoBrass ? 0.24 : 0.32,
      metal: monoBrass ? 0.88 : 0.06,
      clearcoat: monoBrass ? 0.35 : 0.58,
      specular: monoBrass ? 0xffe296 : 0xffdfd4
    });
    var inkCol = monoBrass ? 0x6a4414 : 0x823228;

    var frontMesh = new THREE.Mesh(buildValve(1), matShell);
    addInkRim(frontMesh, 0.017, inkCol);
    g.add(frontMesh);

    var backMesh = new THREE.Mesh(buildValve(-1), matShell);
    addInkRim(backMesh, 0.015, inkCol);
    g.add(backMesh);

    /* 앙증맞게 꼭지 뒤로 감싸는 가리비 경첩 귀(Auricles) */
    var earMat = matStd(monoBrass ? 0xe4b248 : 0xea8b76, {
      rough: monoBrass ? 0.24 : 0.36,
      metal: monoBrass ? 0.88 : 0.05,
      clearcoat: 0.45
    });
    var earSh = new THREE.Shape();
    earSh.moveTo(-0.18, -0.025);
    earSh.quadraticCurveTo(-0.20, 0.055, -0.10, 0.075);
    earSh.lineTo(0.10, 0.075);
    earSh.quadraticCurveTo(0.20, 0.055, 0.18, -0.025);
    earSh.quadraticCurveTo(0, -0.065, -0.18, -0.025);
    var earGeo = new THREE.ExtrudeGeometry(earSh, { depth: 0.04, curveSegments: 10, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.018, bevelSegments: 4 });
    earGeo.center();
    var ears = new THREE.Mesh(earGeo, earMat);
    ears.position.set(0, -0.275, -0.035);
    addInkRim(ears, 0.012, inkCol);
    g.add(ears);

    /* 부드럽게 이어지는 꼭지 턱(Umbo) */
    var umbo = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 14), matStd(monoBrass ? 0xf4cf70 : 0xffdfd0, { rough: 0.30, metal: monoBrass ? 0.86 : 0.04, clearcoat: 0.52 }));
    umbo.scale.set(1.16, 0.88, 0.92);
    umbo.position.set(0, -0.25, 0.018);
    g.add(umbo);

    if (scale) g.scale.setScalar(scale);
    return g;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
   *  13종 정밀 수공예 3D 미니어처 모델
   * ═══════════════════════════════════════════════════════════════════════════ */

  /* 부드러운 사다리꼴 배가 통통한 가죽 가방 본체 단면 */
  function satchelBodyShape(wTop, wBot, h) {
    var s = new THREE.Shape();
    s.moveTo(-wBot * 0.42, -h * 0.5);
    s.quadraticCurveTo(0, -h * 0.56, wBot * 0.42, -h * 0.5);
    s.quadraticCurveTo(wBot * 0.54, -h * 0.45, wBot * 0.52, -h * 0.14);
    s.quadraticCurveTo(wTop * 0.52, h * 0.34, wTop * 0.44, h * 0.5);
    s.lineTo(-wTop * 0.44, h * 0.5);
    s.quadraticCurveTo(-wTop * 0.52, h * 0.34, -wBot * 0.52, -h * 0.14);
    s.quadraticCurveTo(-wBot * 0.54, -h * 0.45, -wBot * 0.42, -h * 0.5);
    return s;
  }

  /* 1. 닫힌 바닷가 가죽 가방 (상단 HUD #btn-bag) */
  function buildSatchelClosed() {
    var g = new THREE.Group();
    var bumpP = texLeatherBump(false), bumpS = texLeatherBump(true);
    var mBody = matStd(0xffffff, { map: texLeather('sat_body', '#b86c3d', '#7c401e', false), bump: bumpP, bumpScale: 0.018, rough: 0.54 });
    var mFlap = matStd(0xffffff, { map: texLeather('sat_flap', '#d48952', '#965429', false), bump: bumpP, bumpScale: 0.015, rough: 0.50 });
    var mPkt  = matStd(0xffffff, { map: texLeather('sat_pkt',  '#c97d48', '#894b24', true),  bump: bumpS, bumpScale: 0.020, rough: 0.52 });
    var mStrap = matStd(0x522a16, { bump: bumpP, bumpScale: 0.012, rough: 0.58 });
    var mBrass = matStd(0xf2cb68, { rough: 0.22, metal: 0.88, clearcoat: 0.38 });

    var bodyGeo = new THREE.ExtrudeGeometry(satchelBodyShape(1.04, 1.16, 0.88), {
      depth: 0.44, curveSegments: 14, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.10, bevelSegments: 5
    });
    bodyGeo.center();
    var body = new THREE.Mesh(bodyGeo, mBody);
    body.position.set(0, -0.07, 0);
    addInkRim(body, 0.022, 0x3b1d0e);
    g.add(body);

    /* 앞면 통통한 쿠션 포켓 (각진 박스 → 둥근 베벨 블록) */
    var pkt = makeRoundedBlock(0.70, 0.40, 0.13, 0.055, mPkt, 4);
    pkt.position.set(0, -0.22, 0.27);
    addInkRim(pkt, 0.014, 0x3b1d0e);
    g.add(pkt);

    /* 곡선으로 우아하게 꺾인 가죽 덮개 */
    var flapSh = new THREE.Shape();
    flapSh.moveTo(-0.56, 0.22); flapSh.lineTo(0.56, 0.22);
    flapSh.quadraticCurveTo(0.60, -0.08, 0.48, -0.22);
    flapSh.quadraticCurveTo(0, -0.33, -0.48, -0.22);
    flapSh.quadraticCurveTo(-0.60, -0.08, -0.56, 0.22);
    var flapGeo = new THREE.ExtrudeGeometry(flapSh, { depth: 0.08, curveSegments: 14, bevelEnabled: true, bevelThickness: 0.048, bevelSize: 0.042, bevelSegments: 5 });
    flapGeo.center();
    var flap = new THREE.Mesh(flapGeo, mFlap);
    flap.position.set(0, 0.21, 0.26);
    flap.rotation.x = -0.15;
    addInkRim(flap, 0.017, 0x3b1d0e);
    g.add(flap);

    /* 좌우 가죽 벨트 스트랩 + 3D 황동 버클 + 둥근 리벳 */
    [-0.31, 0.31].forEach(function (sx) {
      var st = makeRoundedBlock(0.11, 0.80, 0.048, 0.024, mStrap, 3);
      st.position.set(sx, 0.0, 0.34);
      g.add(st);
      var bk = makeBrassBuckle(mBrass);
      bk.position.set(sx, -0.05, 0.39);
      g.add(bk);
      var riv = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 10), mBrass);
      riv.position.set(sx, 0.32, 0.36);
      g.add(riv);
    });

    /* 중앙 황동 자물쇠 버튼 */
    var clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.055, 24), mBrass);
    clasp.rotation.x = Math.PI / 2; clasp.position.set(0, 0.03, 0.37);
    g.add(clasp);
    var claspDom = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), mBrass);
    claspDom.scale.set(1, 1, 0.45); claspDom.position.set(0, 0.03, 0.395);
    g.add(claspDom);

    /* 말린 가죽 손잡이 */
    var hCrv = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.26, 0.42, 0.02),
      new THREE.Vector3(-0.18, 0.68, 0.02),
      new THREE.Vector3(0.18, 0.68, 0.02),
      new THREE.Vector3(0.26, 0.42, 0.02)
    ]);
    var handle = new THREE.Mesh(new THREE.TubeGeometry(hCrv, 32, 0.055, 16, false), mStrap);
    addInkRim(handle, 0.014, 0x2c1409);
    g.add(handle);

    [-0.27, 0.27].forEach(function (rx) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.019, 14, 24), mBrass);
      ring.position.set(rx, 0.42, 0.03); ring.rotation.y = Math.PI / 2;
      g.add(ring);
    });

    /* 옆면 황동 D링 + 조각 3D 가리비 조개 참 */
    var sideRing = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.018, 12, 22), mBrass);
    sideRing.position.set(0.63, 0.14, 0.05); sideRing.rotation.y = Math.PI / 2;
    g.add(sideRing);
    var charm = buildScallop(0.46);
    charm.position.set(0.70, -0.09, 0.14);
    charm.rotation.set(0.10, 0.34, -0.22);
    g.add(charm);

    g.rotation.set(0.14, -0.32, 0.04);
    return g;
  }

  /* 2. 열린 마법 가죽 가방 (마법 가방 팝아웃 하단 중심) */
  function buildSatchelOpen() {
    var g = new THREE.Group();
    var bumpP = texLeatherBump(false), bumpS = texLeatherBump(true);
    var mBody = matStd(0xffffff, { map: texLeather('open_body3', '#ab6236', '#6c3618', false), bump: bumpP, bumpScale: 0.018, rough: 0.54 });
    var mFlap = matStd(0xffffff, { map: texLeather('open_flap3', '#cc804a', '#8c4e26', false), bump: bumpP, bumpScale: 0.015, rough: 0.50 });
    var mPkt  = matStd(0xffffff, { map: texLeather('open_pkt3',  '#c67b46', '#864923', true),  bump: bumpS, bumpScale: 0.020, rough: 0.52 });
    var mPiping = matStd(0x522a16, { rough: 0.58 });
    var mBrass = matStd(0xf4cd6c, { rough: 0.20, metal: 0.90, clearcoat: 0.40 });
    var mGlowCore = new THREE.MeshBasicMaterial({ color: 0xffefbc });
    var mGlowRim = matStd(0xffc056, { emissive: 0xffb03a, emissiveIntensity: 0.90, rough: 0.45 });

    var bodyGeo = new THREE.ExtrudeGeometry(satchelBodyShape(1.26, 1.36, 0.90), {
      depth: 0.50, curveSegments: 14, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.10, bevelSegments: 5
    });
    bodyGeo.center();
    var body = new THREE.Mesh(bodyGeo, mBody);
    body.position.set(0, -0.10, 0);
    addInkRim(body, 0.024, 0x3b1d0e);
    g.add(body);

    var fPanel = makeRoundedBlock(1.04, 0.68, 0.04, 0.05, mPkt, 3);
    fPanel.position.set(0, -0.11, 0.34);
    g.add(fPanel);
    var fPkt = makeRoundedBlock(0.76, 0.42, 0.13, 0.055, mPkt, 4);
    fPkt.position.set(0, -0.15, 0.40);
    addInkRim(fPkt, 0.014, 0x3b1d0e);
    g.add(fPkt);

    /* 입구 말린 가죽 파이핑 + 황금빛 안감 */
    var collarPts = [
      new THREE.Vector3(-0.56, 0.39, 0.24),
      new THREE.Vector3(0.56, 0.39, 0.24),
      new THREE.Vector3(0.58, 0.39, -0.22),
      new THREE.Vector3(-0.58, 0.39, -0.22)
    ];
    var collar = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(collarPts, true), 48, 0.052, 16, true), mPiping);
    addInkRim(collar, 0.013, 0x2c1409);
    g.add(collar);

    var mouthGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.42), mGlowCore);
    mouthGlow.rotation.x = -Math.PI / 2; mouthGlow.position.set(0, 0.395, 0.01);
    g.add(mouthGlow);
    var mouthWall = makeRoundedBlock(1.06, 0.10, 0.42, 0.03, mGlowRim, 2);
    mouthWall.position.set(0, 0.34, 0.01);
    g.add(mouthWall);

    /* 뒤로 젖혀진 부드러운 곡선 덮개 */
    var backFlap = makeRoundedBlock(1.20, 0.54, 0.08, 0.12, mFlap, 5);
    backFlap.position.set(0, 0.56, -0.34);
    backFlap.rotation.x = -0.62;
    addInkRim(backFlap, 0.019, 0x3b1d0e);
    g.add(backFlap);

    [-0.39, 0.39].forEach(function (sx) {
      var st = makeRoundedBlock(0.11, 0.70, 0.05, 0.024, mPiping, 3);
      st.position.set(sx, -0.08, 0.38);
      g.add(st);
      var bk = makeBrassBuckle(mBrass);
      bk.position.set(sx, 0.06, 0.44);
      g.add(bk);
      var riv = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 10), mBrass);
      riv.position.set(sx, -0.34, 0.42);
      g.add(riv);
    });
    var midClasp = makeBrassBuckle(mBrass);
    midClasp.scale.setScalar(1.08);
    midClasp.position.set(0, 0.05, 0.50);
    g.add(midClasp);

    [-0.72, 0.72].forEach(function (rx) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.022, 14, 24), mBrass);
      ring.position.set(rx, 0.24, 0.02); ring.rotation.y = Math.PI / 2;
      g.add(ring);
    });
    var charm = buildScallop(0.48);
    charm.position.set(0.82, -0.02, 0.14);
    charm.rotation.set(0.12, 0.36, -0.22);
    g.add(charm);

    g.rotation.set(0.24, 0.06, 0);
    return g;
  }

  /* 3. 살림 · 씨앗 (고해상도 주름 천 복주머니 + 꼰 산호 리본끈 + 물결 끝 씨앗봉투 + 정밀 조각 3D 가리비 조개!) */
  function buildPouch() {
    var g = new THREE.Group();
    var mCloth = matStd(0xffffff, { map: texPouchCloth(), bump: texLinenBump(), bumpScale: 0.016, rough: 0.78 });
    var mCord = matStd(0xd84b3e, { rough: 0.42, clearcoat: 0.22 });
    var mBead = matStd(0x9a582e, { rough: 0.34, clearcoat: 0.35 });
    var mKraft = matStd(0xffffff, { map: texSeedPacket(), rough: 0.72 });
    var mLeaf = matStd(0x52a84c, { rough: 0.36, clearcoat: 0.28 });
    var mStem = matStd(0x3b7a38, { rough: 0.46 });

    /* 56×36 부드러운 주름(pleats) 복주머니 — 각진 10점 Lathe 완전 대체! */
    var segR = 56, segH = 34;
    var prof = [
      [0.00, -0.52], [0.22, -0.51], [0.39, -0.45], [0.49, -0.32],
      [0.52, -0.14], [0.49, 0.04],  [0.39, 0.19],  [0.24, 0.30],
      [0.19, 0.36],  [0.22, 0.42],  [0.31, 0.51],  [0.33, 0.56],
      [0.27, 0.58],  [0.19, 0.49],  [0.12, 0.38],  [0.00, 0.35]
    ];
    /* 프로파일 스플라인 보간 */
    var pCurve = new THREE.SplineCurve(prof.map(function (pt) { return new THREE.Vector2(pt[0], pt[1]); }));
    var pPts = pCurve.getPoints(segH);
    var pos = [], uvs = [], idx = [];
    for (var ih = 0; ih <= segH; ih++) {
      var v = ih / segH;
      var rad0 = Math.max(0, pPts[ih].x);
      var yy = pPts[ih].y;
      /* 목 조임(y≈0.36)과 나팔 주름 입구(y>0.36)에 9개 자연스러운 천 주름(gather) */
      var pleatEnv = Math.exp(-Math.pow((yy - 0.34) / 0.24, 2)) * 0.036 + (yy > 0.36 ? (yy - 0.36) * 0.14 : 0);
      var topWave = yy > 0.44 ? (yy - 0.44) * 0.16 : 0;
      for (var ir = 0; ir <= segR; ir++) {
        var u = ir / segR;
        var th = u * Math.PI * 2;
        var gather = Math.sin(th * 9 + 0.4) * pleatEnv + Math.sin(th * 5 - 0.3) * pleatEnv * 0.35;
        var r = Math.max(0, rad0 + gather);
        var dy = Math.sin(th * 9 + 0.4) * topWave;
        pos.push(Math.cos(th) * r * 1.03, yy + dy, Math.sin(th) * r * 0.94);
        uvs.push(u * 2.2, v * 2.2);
      }
    }
    var stride = segR + 1;
    for (var a = 0; a < segH; a++) {
      for (var b = 0; b < segR; b++) {
        var p0 = a * stride + b, p1 = (a + 1) * stride + b;
        var p2 = (a + 1) * stride + (b + 1), p3 = a * stride + (b + 1);
        idx.push(p0, p1, p3, p1, p2, p3);
      }
    }
    var sackGeo = new THREE.BufferGeometry();
    sackGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    sackGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    sackGeo.setIndex(idx);
    sackGeo.computeVertexNormals();
    var sack = new THREE.Mesh(sackGeo, mCloth);
    sack.position.set(-0.18, -0.04, -0.04);
    addInkRim(sack, 0.019, 0x6b4a2e);
    g.add(sack);

    /* 산호빛 매듭 끈 + 부드러운 리본 고리 + 둥근 나무 구슬 */
    var tie = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.042, 16, 36), mCord);
    tie.rotation.x = Math.PI / 2; tie.position.set(-0.18, 0.325, -0.04);
    addInkRim(tie, 0.012, 0x6e201a);
    g.add(tie);
    var knot = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), mCord);
    knot.scale.set(1.15, 0.85, 0.95);
    knot.position.set(-0.18, 0.325, 0.165);
    g.add(knot);
    [-1, 1].forEach(function (dir) {
      var crv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.18, 0.32, 0.17),
        new THREE.Vector3(-0.18 + dir * 0.10, 0.19, 0.25),
        new THREE.Vector3(-0.18 + dir * 0.16, 0.03, 0.21)
      ]);
      g.add(makeTaperedTube(crv, 18, 12, 0.025, 0.020, mCord));
      var bead = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), mBead);
      bead.position.set(-0.18 + dir * 0.16, 0.01, 0.21);
      addInkRim(bead, 0.010, 0x4a2610);
      g.add(bead);
    });

    /* 지그재그 압착 테두리 씨앗 봉투 + 입체 3D 새싹 */
    var pktSh = new THREE.Shape();
    var pw = 0.24, ph = 0.31;
    pktSh.moveTo(-pw, -ph + 0.03);
    pktSh.quadraticCurveTo(-pw, -ph, -pw + 0.03, -ph);
    pktSh.lineTo(pw - 0.03, -ph);
    pktSh.quadraticCurveTo(pw, -ph, pw, -ph + 0.03);
    pktSh.lineTo(pw, ph - 0.025);
    /* 위쪽 귀여운 지그재그 톱니 압착 끝 */
    var zN = 8;
    for (var zi = 0; zi <= zN; zi++) {
      var zx = pw - (zi / zN) * (pw * 2);
      var zy = ph + (zi % 2 === 0 ? -0.022 : 0.014);
      pktSh.lineTo(zx, zy);
    }
    pktSh.closePath();
    var pktGeo = new THREE.ExtrudeGeometry(pktSh, { depth: 0.045, curveSegments: 8, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.014, bevelSegments: 3 });
    pktGeo.center();
    /* UV 0..1 정규화해서 texSeedPacket 깔끔하게 매핑 */
    var pAttr = pktGeo.attributes.position, uvArr = new Float32Array(pAttr.count * 2);
    for (var k = 0; k < pAttr.count; k++) {
      uvArr[k * 2] = (pAttr.getX(k) / (pw * 2.15)) + 0.5;
      uvArr[k * 2 + 1] = (pAttr.getY(k) / (ph * 2.15)) + 0.5;
    }
    pktGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    var pktG = new THREE.Group();
    var pkt = new THREE.Mesh(pktGeo, mKraft);
    addInkRim(pkt, 0.015, 0x5c3c1e);
    pktG.add(pkt);
    /* 봉투 위 입체 3D 쌍떡잎 새싹 */
    var stCrv = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.07, 0.045),
      new THREE.Vector3(0, 0.02, 0.058),
      new THREE.Vector3(0, 0.10, 0.055)
    ]);
    pktG.add(makeTaperedTube(stCrv, 10, 8, 0.016, 0.010, mStem));
    [-1, 1].forEach(function (ld) {
      var lf = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), mLeaf);
      lf.scale.set(1.38, 0.72, 0.36);
      lf.position.set(ld * 0.068, 0.11, 0.058);
      lf.rotation.set(0.08, ld * -0.20, ld * 0.42);
      pktG.add(lf);
    });
    pktG.position.set(0.32, 0.16, -0.18);
    pktG.rotation.set(-0.08, -0.24, -0.20);
    g.add(pktG);

    /* 앞면 주인공: 정밀 조각 3D 가리비 조개 (부채 느낌 0%!) */
    var shell = buildScallop(0.92);
    shell.position.set(0.24, -0.21, 0.32);
    shell.rotation.set(-0.16, -0.28, -0.10);
    g.add(shell);

    g.rotation.set(0.12, -0.20, 0.02);
    return g;
  }

  /* 4. 오늘의 산책 (진짜 아치형 두께 책장 + 둥근 황동 모서리 + 제비꼬리 진홍 책갈피) */
  function buildJournal() {
    var g = new THREE.Group();
    var mCover = matStd(0xffffff, { map: texLeather('book3_cov', '#7d4424', '#482310', false), bump: texLeatherBump(false), bumpScale: 0.018, rough: 0.52 });
    var mEdge = matStd(0xe8d5ae, { rough: 0.80 });
    var mPageL = matStd(0xffffff, { map: texJournalPage('L'), rough: 0.78 });
    var mPageR = matStd(0xffffff, { map: texJournalPage('R'), rough: 0.78 });
    var mRibbon = matStd(0xd4362e, { rough: 0.38, clearcoat: 0.25 });
    var mBrass = matStd(0xf2ca66, { rough: 0.22, metal: 0.88, clearcoat: 0.36 });

    /* 아치형으로 위·아래 모두 휘어진 두꺼운 책장 블록 */
    function buildCurvedPageBlock(dir, w, h, thick) {
      var geo = new THREE.BoxGeometry(w, h, thick, 18, 2, 1);
      var p = geo.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var px = p.getX(i), pz = p.getZ(i);
        var u = (px / w) + 0.5;
        var s = dir < 0 ? (1 - u) : u;
        var arch = Math.sin(s * Math.PI) * 0.072;
        /* 책등 쪽은 얇게, 바깥쪽은 볼록하게 */
        var zScale = pz > 0 ? 1 : 0.45;
        p.setZ(i, pz + arch * zScale);
      }
      geo.computeVertexNormals();
      return geo;
    }

    function buildHalf(dir, mPage) {
      var hg = new THREE.Group();
      var cov = makeRoundedBlock(0.68, 0.88, 0.048, 0.045, mCover, 4);
      cov.position.set(dir * 0.34, 0, -0.03);
      addInkRim(cov, 0.017, 0x34190a);
      hg.add(cov);

      /* 둥글게 면취된 황동 모서리 보호캡 */
      [0.39, -0.39].forEach(function (cy) {
        var cap = makeRoundedBlock(0.11, 0.11, 0.068, 0.032, mBrass, 3);
        cap.position.set(dir * 0.62, cy, -0.025);
        hg.add(cap);
      });

      var stack = new THREE.Mesh(buildCurvedPageBlock(dir, 0.60, 0.79, 0.088), mEdge);
      stack.position.set(dir * 0.31, 0, 0.042);
      hg.add(stack);

      var pGeo = new THREE.PlaneGeometry(0.58, 0.77, 18, 2);
      var pos = pGeo.attributes.position;
      for (var i = 0; i < pos.count; i++) {
        var px = pos.getX(i);
        var u = (px / 0.58) + 0.5;
        var arch = Math.sin((dir < 0 ? (1 - u) : u) * Math.PI) * 0.074;
        pos.setZ(i, arch);
      }
      pGeo.computeVertexNormals();
      var pg = new THREE.Mesh(pGeo, mPage);
      pg.position.set(dir * 0.31, 0, 0.089);
      hg.add(pg);

      hg.rotation.y = dir * -0.32;
      return hg;
    }

    g.add(buildHalf(-1, mPageL));
    g.add(buildHalf(1, mPageR));

    /* 둥근 가죽 책등 + 황동 띠 3줄 */
    var spine = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.90, 24), mCover);
    spine.position.set(0, 0, -0.06);
    g.add(spine);
    [-0.30, 0, 0.30].forEach(function (ry) {
      var band = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.017, 12, 24), mBrass);
      band.rotation.x = Math.PI / 2; band.position.set(0, ry, -0.06);
      g.add(band);
    });

    /* S자로 흐르는 진홍 실크 리본 책갈피 (부드러운 곡면 리본 + 제비꼬리 끝) */
    var ribCrv = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.24, 0.075),
      new THREE.Vector3(0.06, -0.14, 0.14),
      new THREE.Vector3(0.13, -0.44, 0.19),
      new THREE.Vector3(0.09, -0.66, 0.14)
    ]);
    var rib = makeTaperedTube(ribCrv, 24, 12, 0.036, 0.032, mRibbon);
    rib.scale.set(1.25, 1, 0.32);
    g.add(rib);

    g.rotation.set(0.28, -0.22, 0.08);
    return g;
  }

  /* 5. 이웃 수첩 (부드러운 면봉투 3장 + 우표 엽서 + 3D 리본 매듭 + 유기적 물결 밀랍 봉인) */
  function buildLetters() {
    var g = new THREE.Group();
    var mEnv1 = matStd(0xf4e8d0, { bump: texLinenBump(), bumpScale: 0.010, rough: 0.76 });
    var mEnv2 = matStd(0xe2ceaa, { rough: 0.80 });
    var mPost = matStd(0xffffff, { map: texPostcard(), rough: 0.56 });
    var mTwine = matStd(0x8e6036, { rough: 0.78 });
    var mWax = matStd(0xd8322c, { rough: 0.22, metal: 0.04, emissive: 0x4a0c0a, emissiveIntensity: 0.28, clearcoat: 0.78 });
    var mWaxIn = matStd(0xba2420, { rough: 0.28, clearcoat: 0.65 });

    var back1 = makeRoundedBlock(0.98, 0.66, 0.042, 0.040, mEnv2, 3);
    back1.position.set(-0.08, 0.09, -0.16); back1.rotation.z = 0.15;
    addInkRim(back1, 0.014, 0x6b4d32);
    g.add(back1);

    var post = makeRoundedBlock(0.76, 0.56, 0.036, 0.032, mPost, 3);
    post.position.set(0.24, 0.28, -0.09); post.rotation.set(0, 0, -0.22);
    addInkRim(post, 0.014, 0x5c422c);
    g.add(post);

    var env = makeRoundedBlock(1.08, 0.72, 0.10, 0.050, mEnv1, 4);
    env.position.set(0, -0.06, 0.04);
    addInkRim(env, 0.018, 0x6b4d32);
    g.add(env);

    /* 둥근 끝 삼각 봉투 덮개 */
    var tri = new THREE.Shape();
    tri.moveTo(-0.50, 0.31); tri.lineTo(0.50, 0.31);
    tri.quadraticCurveTo(0.53, 0.31, 0.49, 0.26);
    tri.lineTo(0.05, -0.06);
    tri.quadraticCurveTo(0, -0.09, -0.05, -0.06);
    tri.lineTo(-0.49, 0.26);
    tri.quadraticCurveTo(-0.53, 0.31, -0.50, 0.31);
    var triGeo = new THREE.ExtrudeGeometry(tri, { depth: 0.014, curveSegments: 10, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.008, bevelSegments: 3 });
    var flap = new THREE.Mesh(triGeo, mEnv2);
    flap.position.set(0, -0.06, 0.102);
    g.add(flap);

    /* 둥글게 감싼 가는 노끈 (앞면 중앙 제어점으로 스플라인이 밀랍 도장 앞으로 튀어나오지 않게 밀착) */
    var hLoop = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.57, -0.06, 0.118), new THREE.Vector3(0, -0.06, 0.122), new THREE.Vector3(0.57, -0.06, 0.118),
      new THREE.Vector3(0.57, -0.06, -0.045), new THREE.Vector3(0, -0.06, -0.048), new THREE.Vector3(-0.57, -0.06, -0.045)
    ], true);
    var vLoop = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.33, 0.118), new THREE.Vector3(0, -0.06, 0.122), new THREE.Vector3(0, -0.45, 0.118),
      new THREE.Vector3(0, -0.45, -0.045), new THREE.Vector3(0, -0.06, -0.048), new THREE.Vector3(0, 0.33, -0.045)
    ], true);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(hLoop, 36, 0.018, 12, true), mTwine));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(vLoop, 32, 0.018, 12, true), mTwine));

    /* 노끈 교차점 위에 도톰하게 눌러 찍은 유광 밀랍 도장 + 크림금 작은 하트 각인 */
    var waxPts = [
      new THREE.Vector2(0.0, 0.036), new THREE.Vector2(0.115, 0.036),
      new THREE.Vector2(0.155, 0.068), new THREE.Vector2(0.198, 0.060),
      new THREE.Vector2(0.220, 0.024), new THREE.Vector2(0.192, 0.0)
    ];
    var waxGeo = new THREE.LatheGeometry(waxPts, 40);
    var wp = waxGeo.attributes.position;
    for (var wi = 0; wi < wp.count; wi++) {
      var wx = wp.getX(wi), wz = wp.getZ(wi), rr = Math.hypot(wx, wz);
      if (rr > 0.12) {
        var ang = Math.atan2(wz, wx);
        var wobble = 1 + 0.060 * Math.sin(ang * 5 + 0.6) + 0.035 * Math.cos(ang * 3 - 0.5);
        wp.setX(wi, wx * wobble); wp.setZ(wi, wz * wobble);
      }
    }
    waxGeo.computeVertexNormals();
    var wax = new THREE.Mesh(waxGeo, mWax);
    wax.rotation.x = Math.PI / 2; wax.position.set(0, -0.055, 0.146);
    addInkRim(wax, 0.011, 0x6e1816);
    g.add(wax);
    var hSh = new THREE.Shape();
    hSh.moveTo(0, -0.068);
    hSh.bezierCurveTo(-0.088, -0.01, -0.092, 0.068, -0.042, 0.075);
    hSh.bezierCurveTo(-0.012, 0.078, 0, 0.050, 0, 0.036);
    hSh.bezierCurveTo(0, 0.050, 0.012, 0.078, 0.042, 0.075);
    hSh.bezierCurveTo(0.092, 0.068, 0.088, -0.01, 0, -0.068);
    var hGeo = new THREE.ExtrudeGeometry(hSh, { depth: 0.016, curveSegments: 12, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.008, bevelSegments: 3 });
    hGeo.center();
    var mGoldH = matStd(0xfbe0a2, { rough: 0.24, metal: 0.72, clearcoat: 0.45 });
    var heart = new THREE.Mesh(hGeo, mGoldH);
    heart.position.set(0, -0.055, 0.194);
    g.add(heart);

    g.rotation.set(0.14, -0.26, -0.06);
    return g;
  }

  /* 6. 빈티지 레인지파인더 카메라 / 추억 앨범 */
  function buildCamera(withPhoto) {
    var g = new THREE.Group();
    var mWood = matStd(0xffffff, { map: texWood('cam3_walnut', '#9e623a', '#5c3318', '#c28252'), bump: texWoodBump(), bumpScale: 0.014, rough: 0.44, clearcoat: 0.28 });
    var mWrap = matStd(0xffffff, { map: texLeather('cam3_crm', '#f2e4ca', '#d2bc96', false), bump: texLeatherBump(false), bumpScale: 0.014, rough: 0.60 });
    var mBrass = matStd(0xf2cb68, { rough: 0.20, metal: 0.90, clearcoat: 0.40 });
    var mDark = matStd(0x2d3544, { rough: 0.30, metal: 0.65 });
    var mGlass = matStd(0x30729c, { rough: 0.06, metal: 0.28, clearcoat: 1.0, emissive: 0x10344e, emissiveIntensity: 0.38 });
    var mRed = matStd(0xe04838, { rough: 0.26, metal: 0.20, clearcoat: 0.65 });

    var body = makeRoundedBlock(1.08, 0.68, 0.40, 0.095, mWood, 5);
    body.position.set(0, -0.04, 0);
    addInkRim(body, 0.020, 0x3b1e0e);
    g.add(body);
    var wrap = makeRoundedBlock(1.10, 0.40, 0.42, 0.055, mWrap, 4);
    wrap.position.set(0, -0.06, 0);
    g.add(wrap);
    var topDeck = makeRoundedBlock(1.04, 0.11, 0.39, 0.048, mBrass, 4);
    topDeck.position.set(0, 0.29, 0);
    g.add(topDeck);

    var prism = makeRoundedBlock(0.32, 0.15, 0.25, 0.05, mBrass, 4);
    prism.position.set(-0.04, 0.40, -0.02);
    g.add(prism);
    var dial = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.112, 0.09, 28), mBrass);
    dial.position.set(0.35, 0.38, 0.02);
    g.add(dial);
    var shut = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.08, 24), mRed);
    shut.position.set(-0.35, 0.38, 0.04);
    g.add(shut);
    var vf = makeRoundedBlock(0.20, 0.13, 0.048, 0.032, mBrass, 3);
    vf.position.set(0.34, 0.20, 0.235);
    g.add(vf);
    var vfG = makeRoundedBlock(0.13, 0.075, 0.03, 0.018, mGlass, 2);
    vfG.position.set(0.34, 0.20, 0.255);
    g.add(vfG);

    var barrelPts = [
      new THREE.Vector2(0.33, 0.00), new THREE.Vector2(0.32, 0.10),
      new THREE.Vector2(0.275, 0.12), new THREE.Vector2(0.275, 0.24),
      new THREE.Vector2(0.252, 0.25), new THREE.Vector2(0.252, 0.32),
      new THREE.Vector2(0.21, 0.32), new THREE.Vector2(0.19, 0.24)
    ];
    var barrel = new THREE.Mesh(new THREE.LatheGeometry(barrelPts, 44), mDark);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(-0.04, -0.06, 0.22);
    addInkRim(barrel, 0.015, 0x1b202a);
    g.add(barrel);

    var rBase = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.030, 14, 40), mBrass);
    rBase.position.set(-0.04, -0.06, 0.26); g.add(rBase);
    var rFront = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.025, 14, 40), mBrass);
    rFront.position.set(-0.04, -0.06, 0.54); g.add(rFront);

    var lens = new THREE.Mesh(new THREE.SphereGeometry(0.20, 28, 20), mGlass);
    lens.scale.set(1, 1, 0.42); lens.position.set(-0.04, -0.06, 0.49);
    g.add(lens);
    var glint = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint.position.set(-0.11, 0.02, 0.57); g.add(glint);
    var glint2 = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe4f6ff }));
    glint2.position.set(0.05, -0.11, 0.56); g.add(glint2);

    [-0.59, 0.59].forEach(function (lx) {
      var lug = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.016, 12, 22), mBrass);
      lug.position.set(lx, 0.16, 0); lug.rotation.y = Math.PI / 2;
      g.add(lug);
    });

    if (withPhoto) {
      /* 부드럽게 휘어진 폴라로이드 사진 카드 */
      var phGeo = new THREE.BoxGeometry(0.64, 0.74, 0.028, 10, 10, 1);
      var pp = phGeo.attributes.position;
      for (var pi = 0; pi < pp.count; pi++) {
        var py = pp.getY(pi), px = pp.getX(pi);
        pp.setZ(pi, pp.getZ(pi) + Math.pow(py / 0.37, 2) * 0.032 + Math.pow(px / 0.32, 2) * 0.016);
      }
      phGeo.computeVertexNormals();
      var ph = new THREE.Mesh(phGeo, matStd(0xffffff, { map: texPolaroid(), rough: 0.46, clearcoat: 0.25 }));
      ph.position.set(0.50, 0.20, -0.28);
      ph.rotation.set(0, -0.20, -0.24);
      addInkRim(ph, 0.014, 0x5c4632);
      g.add(ph);
    }

    g.rotation.set(0.16, -0.34, 0.04);
    return g;
  }

  /* 7. 바다거북 보드 (매끈한 투톤 티크 서프보드 + 귀여운 조각 바다거북 메달리온 — 달걀+흰막대 완전 제거!) */
  function buildBoard() {
    var g = new THREE.Group();
    var mDeck = matStd(0xffffff, { map: texSurfDeck(), bump: texWoodBump(), bumpScale: 0.012, rough: 0.36, clearcoat: 0.52 });
    var mShell = matStd(0xffffff, { map: texTurtleShell(), rough: 0.22, metal: 0.06, clearcoat: 0.85 });
    var mTurtle = matStd(0x56b29a, { rough: 0.38, clearcoat: 0.35 });
    var mEye = matStd(0x1a2626, { rough: 0.10, clearcoat: 1.0 });
    var mFin = matStd(0x2a6e68, { rough: 0.32, clearcoat: 0.45 });
    var mRope = matStd(0x9a6b3e, { rough: 0.78 });

    /* 진짜 서프보드 윤곽 + 살짝 휜 로커(rocker) 곡률 */
    var s = new THREE.Shape();
    s.moveTo(0, 0.82);
    s.bezierCurveTo(0.42, 0.72, 0.52, 0.18, 0.42, -0.46);
    s.bezierCurveTo(0.34, -0.76, 0.16, -0.82, 0, -0.82);
    s.bezierCurveTo(-0.16, -0.82, -0.34, -0.76, -0.42, -0.46);
    s.bezierCurveTo(-0.52, 0.18, -0.42, 0.72, 0, 0.82);
    var boardGeo = new THREE.ExtrudeGeometry(s, { depth: 0.075, curveSegments: 24, bevelEnabled: true, bevelThickness: 0.048, bevelSize: 0.036, bevelSegments: 6 });
    boardGeo.center();
    /* 서프보드 코·꼬리 쪽에 은은한 로커 곡면 + UV 정규화 */
    var bp = boardGeo.attributes.position, buv = new Float32Array(bp.count * 2);
    for (var i = 0; i < bp.count; i++) {
      var bx = bp.getX(i), by = bp.getY(i), bz = bp.getZ(i);
      bp.setZ(i, bz + Math.pow(by / 0.84, 2) * 0.065);
      buv[i * 2] = (bx / 1.04) + 0.5;
      buv[i * 2 + 1] = (by / 1.70) + 0.5;
    }
    boardGeo.setAttribute('uv', new THREE.BufferAttribute(buv, 2));
    boardGeo.computeVertexNormals();
    var deck = new THREE.Mesh(boardGeo, mDeck);
    addInkRim(deck, 0.019, 0x523016);
    g.add(deck);

    /* 중앙에 사랑스럽게 조각된 바다거북 릴리프 (등딱지 + 둥근 머리 + 4개 지느러미 발 — 보드 덱 표면 위로 온전히 드러남!) */
    var tG = new THREE.Group();
    tG.position.set(0, -0.02, 0.112);
    tG.scale.setScalar(1.14);
    var carapace = new THREE.Mesh(new THREE.SphereGeometry(0.28, 28, 20), mShell);
    carapace.scale.set(0.84, 1.10, 0.34);
    addInkRim(carapace, 0.013, 0x1b4c48);
    tG.add(carapace);
    /* 작은 거북 머리 + 귀여운 까만 눈 두 점 */
    var tHead = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 14), mTurtle);
    tHead.scale.set(0.95, 1.12, 0.56);
    tHead.position.set(0, 0.34, 0.015);
    addInkRim(tHead, 0.011, 0x1b4c48);
    tG.add(tHead);
    [-0.042, 0.042].forEach(function (ex) {
      var e = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), mEye);
      e.position.set(ex, 0.38, 0.068);
      tG.add(e);
    });
    /* 앞 지느러미 2개 + 뒷 지느러미 2개 */
    [-1, 1].forEach(function (dir) {
      var fFlip = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 12), mTurtle);
      fFlip.scale.set(1.42, 0.56, 0.30);
      fFlip.position.set(dir * 0.26, 0.15, 0.005);
      fFlip.rotation.z = dir * -0.48;
      addInkRim(fFlip, 0.010, 0x1b4c48);
      tG.add(fFlip);
      var bFlip = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), mTurtle);
      bFlip.scale.set(1.18, 0.54, 0.28);
      bFlip.position.set(dir * 0.20, -0.24, 0.005);
      bFlip.rotation.z = dir * 0.54;
      addInkRim(bFlip, 0.009, 0x1b4c48);
      tG.add(bFlip);
    });
    g.add(tG);

    /* 꼬리 뒤 살짝 보이는 청록 꼬리핀 + 매듭 줄 고리 */
    var finSh = new THREE.Shape();
    finSh.moveTo(0, 0.14); finSh.quadraticCurveTo(0.18, 0.02, 0.14, -0.14); finSh.lineTo(0, -0.08); finSh.closePath();
    var fin = new THREE.Mesh(new THREE.ExtrudeGeometry(finSh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }), mFin);
    fin.rotation.y = Math.PI / 2; fin.position.set(-0.01, -0.58, -0.12);
    g.add(fin);
    var loop = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.026, 14, 26), mRope);
    loop.position.set(0, -0.84, 0.04);
    g.add(loop);

    g.rotation.set(0.28, -0.36, -0.34);
    return g;
  }

  /* 8. 방 꾸미기 (선반 가공 통통 원목 망치 + 아기자기한 육각 노란 목공 연필 — 뭉툭 박스+정체불명 L자 막대 제거!) */
  function buildMallet() {
    var g = new THREE.Group();
    var mDark = matStd(0xffffff, { map: texWood('mal3_h', '#965832', '#582d14', '#b8764a'), bump: texWoodBump(), bumpScale: 0.015, rough: 0.44, clearcoat: 0.30 });
    var mLight = matStd(0xffffff, { map: texWood('mal3_s', '#e2b67a', '#a87842', '#f2cf96'), bump: texWoodBump(), bumpScale: 0.012, rough: 0.48 });
    var mBrass = matStd(0xf4cc68, { rough: 0.20, metal: 0.90, clearcoat: 0.40 });
    var mPen = matStd(0xf2be3c, { rough: 0.40, clearcoat: 0.25 });
    var mPink = matStd(0xee8a92, { rough: 0.56 });
    var mLead = matStd(0x2c2420, { rough: 0.32 });

    /* 인체공학 선반 가공 손잡이 (36각 부드러운 곡선) */
    var hPts = [
      new THREE.Vector2(0.0, -0.74), new THREE.Vector2(0.105, -0.70),
      new THREE.Vector2(0.118, -0.58), new THREE.Vector2(0.095, -0.40),
      new THREE.Vector2(0.072, -0.12), new THREE.Vector2(0.082, 0.22),
      new THREE.Vector2(0.088, 0.52), new THREE.Vector2(0.0, 0.52)
    ];
    var hnd = new THREE.Mesh(new THREE.LatheGeometry(hPts, 36), mLight);
    addInkRim(hnd, 0.016, 0x563218);
    g.add(hnd);

    /* 배가 살짝 볼록하게 선반 가공된 호두나무 통 망치 머리 (배럴 LatheGeometry!) */
    var bPts = [
      new THREE.Vector2(0.0, -0.44), new THREE.Vector2(0.155, -0.435),
      new THREE.Vector2(0.205, -0.39), new THREE.Vector2(0.225, -0.24),
      new THREE.Vector2(0.242, 0.0),   new THREE.Vector2(0.225, 0.24),
      new THREE.Vector2(0.205, 0.39),  new THREE.Vector2(0.155, 0.435),
      new THREE.Vector2(0.0, 0.44)
    ];
    var head = new THREE.Mesh(new THREE.LatheGeometry(bPts, 40), mDark);
    head.rotation.z = Math.PI / 2;
    head.position.set(0, 0.34, 0);
    addInkRim(head, 0.019, 0x3b1e0e);
    g.add(head);

    /* 망치 머리 양끝 황동 보강 링 */
    [-0.29, 0.29].forEach(function (bx) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.220, 0.032, 14, 36), mBrass);
      ring.rotation.y = Math.PI / 2; ring.position.set(bx, 0.34, 0);
      g.add(ring);
    });
    /* 손잡이 목 황동 칼라 */
    var neck = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.022, 12, 24), mBrass);
    neck.rotation.x = Math.PI / 2; neck.position.set(0, 0.08, 0);
    g.add(neck);

    /* 뒤로 귀엽게 교차된 목공 제도 연필 (정체불명 L자 막대 대신 한눈에 읽히는 공방 소품!) */
    var penG = new THREE.Group();
    var pShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.86, 6), mPen);
    addInkRim(pShaft, 0.013, 0x6b4810); penG.add(pShaft);
    var pFer = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.11, 20), mBrass);
    pFer.position.y = 0.48; penG.add(pFer);
    var pEra = new THREE.Mesh(new THREE.SphereGeometry(0.066, 18, 14), mPink);
    pEra.scale.set(1, 1.15, 1); pEra.position.y = 0.56;
    addInkRim(pEra, 0.011, 0x7a343c); penG.add(pEra);
    var pWood = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.20, 18), mLight);
    pWood.rotation.x = Math.PI; pWood.position.y = -0.53; penG.add(pWood);
    var pTip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.08, 14), mLead);
    pTip.rotation.x = Math.PI; pTip.position.y = -0.61; penG.add(pTip);
    penG.position.set(0.14, -0.06, -0.26);
    penG.rotation.set(0.06, 0.12, -0.82);
    g.add(penG);

    g.rotation.set(0.14, -0.22, -0.36);
    return g;
  }

  /* 9. 내 모습 (조각 원목·금테 타원 손거울 + 파스텔 하늘 유리 + 섬세한 황금 가리비 왕관) */
  function buildMirror() {
    var g = new THREE.Group();
    var mWood = matStd(0xffffff, { map: texWood('mir3_w', '#9c5c34', '#5c3016', '#c07e50'), bump: texWoodBump(), bumpScale: 0.014, rough: 0.42, clearcoat: 0.34 });
    var mBrass = matStd(0xeec058, { rough: 0.22, metal: 0.88, clearcoat: 0.38 });
    var mGlass = matStd(0xffffff, { map: texMirrorGlass(), rough: 0.10, metal: 0.12, clearcoat: 0.90 });

    var frame = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.086, 24, 56), mWood);
    frame.scale.set(0.84, 1.14, 0.78); frame.position.set(0, 0.18, 0);
    addInkRim(frame, 0.017, 0x3b1e0e);
    g.add(frame);

    var trim = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.028, 16, 52), mBrass);
    trim.scale.set(0.84, 1.14, 0.78); trim.position.set(0, 0.18, 0.056);
    g.add(trim);

    var glass = new THREE.Mesh(new THREE.CircleGeometry(0.365, 48), mGlass);
    glass.scale.set(0.84, 1.14, 1); glass.position.set(0, 0.18, 0.032);
    g.add(glass);

    /* 꼭대기 황금 조각 가리비 왕관 장식 + 작은 진주 */
    var crest = buildScallop(0.32, { brass: true });
    crest.position.set(0, 0.71, 0.03);
    g.add(crest);
    var pearl = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 12), matStd(0xfff6e8, { rough: 0.18, clearcoat: 0.85 }));
    pearl.position.set(0, 0.65, 0.088);
    g.add(pearl);

    var hPts = [
      new THREE.Vector2(0.0, -0.82), new THREE.Vector2(0.095, -0.76),
      new THREE.Vector2(0.056, -0.62), new THREE.Vector2(0.084, -0.46),
      new THREE.Vector2(0.068, -0.32), new THREE.Vector2(0.096, -0.28)
    ];
    var hnd = new THREE.Mesh(new THREE.LatheGeometry(hPts, 36), mWood);
    addInkRim(hnd, 0.016, 0x3b1e0e);
    g.add(hnd);
    var collar = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.024, 14, 28), mBrass);
    collar.rotation.x = Math.PI / 2; collar.position.set(0, -0.33, 0);
    g.add(collar);
    var knob = new THREE.Mesh(new THREE.SphereGeometry(0.096, 20, 16), mBrass);
    knob.position.set(0, -0.82, 0);
    g.add(knob);

    g.rotation.set(0.14, -0.28, -0.14);
    return g;
  }

  /* 통통하게 부푼 3D 쿠션 별 (닌텐도 파워스타 스타일 — 평면 뾰족 별 대체!) */
  function makePuffyStar(rOuter, rInner, thick, mat, inkCol) {
    var pos = [], idx = [];
    /* 앞 중심(0), 뒤 중심(1), 5꼭짓점 × 8세그 부드러운 윤곽(40점) + 중간 링(40점) */
    var N = 50;
    pos.push(0, 0, thick);  /* 0: 앞 중앙 정점 */
    pos.push(0, 0, -thick); /* 1: 뒤 중앙 정점 */
    function starRad(a) {
      var sector = ((a - Math.PI / 2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      var f = (sector / (Math.PI * 2)) * 5;
      var t = Math.abs((f - Math.floor(f)) * 2 - 1); /* 0 at valley, 1 at tip */
      var smooth = t * t * (3 - 2 * t);
      return rInner + (rOuter - rInner) * Math.pow(smooth, 0.92);
    }
    /* 중간 볼록 링(앞/뒤) + 외곽 테두리 (stride = 3) */
    for (var i = 0; i < N; i++) {
      var a = (i / N) * Math.PI * 2;
      var R = starRad(a);
      var ca = Math.cos(a), sa = Math.sin(a);
      pos.push(ca * R * 0.56, sa * R * 0.56, thick * 0.72);  /* 앞 중간 링: 2 + i*3 */
      pos.push(ca * R, sa * R, 0);                           /* 테두리:     2 + i*3 + 1 */
      pos.push(ca * R * 0.56, sa * R * 0.56, -thick * 0.72); /* 뒤 중간 링: 2 + i*3 + 2 */
    }
    for (var j = 0; j < N; j++) {
      var jn = (j + 1) % N;
      var mf0 = 2 + j * 3, mf1 = 2 + jn * 3;
      var ed0 = mf0 + 1, ed1 = mf1 + 1;
      var mb0 = mf0 + 2, mb1 = mf1 + 2;
      idx.push(0, mf0, mf1);
      idx.push(mf0, ed0, ed1, mf0, ed1, mf1);
      idx.push(ed0, mb0, mb1, ed0, mb1, ed1);
      idx.push(1, mb1, mb0);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    var m = new THREE.Mesh(geo, mat);
    if (inkCol) addInkRim(m, 0.013, inkCol);
    return m;
  }

  /* 10. 마을 일거리 (삼나무 원목 게시판 + 말린 양피지 메모 + 통통 쿠션 황금 별) */
  function buildPinboard() {
    var g = new THREE.Group();
    var mFrame = matStd(0xffffff, { map: texWood('pin3_w', '#8e542c', '#542c12', '#b07044'), bump: texWoodBump(), bumpScale: 0.015, rough: 0.48 });
    var mCork = matStd(0xffffff, { map: texCork(), bump: texLinenBump(), bumpScale: 0.016, rough: 0.84 });
    var mNote = matStd(0xffffff, { map: texPinNote(), rough: 0.78 });
    var mNote2 = matStd(0xf2e4c6, { rough: 0.82 });
    var mBrass = matStd(0xf6ca58, { rough: 0.20, metal: 0.88, clearcoat: 0.42 });
    var mStar = matStd(0xffd252, { rough: 0.24, metal: 0.55, clearcoat: 0.45, emissive: 0x523206, emissiveIntensity: 0.24 });
    var mPin = matStd(0xdc4234, { rough: 0.22, clearcoat: 0.72 });

    var fr = makeRoundedBlock(1.08, 0.88, 0.11, 0.065, mFrame, 4);
    addInkRim(fr, 0.018, 0x3b1e0e);
    g.add(fr);
    var cork = makeRoundedBlock(0.88, 0.70, 0.11, 0.025, mCork, 2);
    cork.position.set(0, 0, 0.022);
    g.add(cork);

    [[-0.48, 0.38], [0.48, 0.38], [-0.48, -0.38], [0.48, -0.38]].forEach(function (c) {
      var r = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10), mBrass);
      r.position.set(c[0], c[1], 0.088); g.add(r);
    });

    var backNote = makeRoundedBlock(0.45, 0.43, 0.018, 0.022, mNote2, 2);
    backNote.position.set(0.16, -0.10, 0.092); backNote.rotation.z = -0.14;
    g.add(backNote);

    var nGeo = new THREE.PlaneGeometry(0.58, 0.60, 8, 12);
    var np = nGeo.attributes.position;
    for (var vi = 0; vi < np.count; vi++) {
      var vy = np.getY(vi);
      if (vy < 0) np.setZ(vi, Math.pow(-vy / 0.30, 2) * 0.060);
    }
    nGeo.computeVertexNormals();
    var note = new THREE.Mesh(nGeo, mNote);
    note.position.set(-0.08, -0.02, 0.115); note.rotation.z = 0.08;
    g.add(note);

    /* 압정 머리 + 황동 목 */
    var pinStem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.05, 14), mBrass);
    pinStem.rotation.x = Math.PI / 2; pinStem.position.set(-0.06, 0.24, 0.13);
    g.add(pinStem);
    var pin = new THREE.Mesh(new THREE.SphereGeometry(0.072, 18, 14), mPin);
    pin.position.set(-0.06, 0.24, 0.155);
    addInkRim(pin, 0.010, 0x6e1a16);
    g.add(pin);

    var star = makePuffyStar(0.25, 0.125, 0.085, mStar, 0x704610);
    star.position.set(0.35, 0.27, 0.16); star.rotation.z = -0.18;
    g.add(star);

    g.rotation.set(0.14, -0.24, 0.03);
    return g;
  }

  /* 11. 설정 (정밀 황동 회중 나침반 — 각진 사각 톱니 대신 매끈한 둥근 베젤 돌기!) */
  function buildCompass() {
    var g = new THREE.Group();
    var mBrass = matStd(0xe8b64c, { rough: 0.22, metal: 0.88, clearcoat: 0.38 });
    var mDarkBrass = matStd(0x8e6224, { rough: 0.38, metal: 0.78 });
    var mDial = matStd(0xffffff, { map: texCompassDial(), rough: 0.44 });
    var mRuby = matStd(0xdc3c30, { rough: 0.20, metal: 0.18, clearcoat: 0.75 });
    var mSteel = matStd(0x3a5472, { rough: 0.20, metal: 0.85 });
    var mCrystal = matStd(0xecf8ff, { rough: 0.04, metal: 0.08, clearcoat: 1.0, transparent: true, opacity: 0.22 });

    var bezel = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.088, 22, 52), mBrass);
    addInkRim(bezel, 0.017, 0x5c3a12);
    g.add(bezel);
    var back = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.46, 0.14, 44), mDarkBrass);
    back.rotation.x = Math.PI / 2; back.position.z = -0.02;
    g.add(back);

    /* 12개 매끈하게 면취된 둥근 톱니 돌기 (makeBox 각진 블록 대체!) */
    for (var i = 0; i < 12; i++) {
      var a = i * Math.PI * 2 / 12;
      var lug = makeRoundedBlock(0.10, 0.14, 0.095, 0.038, mBrass, 3);
      lug.position.set(Math.cos(a) * 0.555, Math.sin(a) * 0.555, 0);
      lug.rotation.z = a;
      addInkRim(lug, 0.010, 0x5c3a12);
      g.add(lug);
    }

    var face = new THREE.Mesh(new THREE.CircleGeometry(0.43, 48), mDial);
    face.position.z = 0.056;
    g.add(face);

    var nNorth = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.30, 4), mRuby);
    nNorth.position.set(0.05, 0.12, 0.09); nNorth.rotation.z = -0.35;
    g.add(nNorth);
    var nSouth = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.30, 4), mSteel);
    nSouth.position.set(-0.05, -0.12, 0.09); nSouth.rotation.z = Math.PI - 0.35;
    g.add(nSouth);
    var pinCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 18, 14), mBrass);
    pinCap.position.set(0, 0, 0.11); g.add(pinCap);

    var dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.42), mCrystal);
    dome.rotation.x = Math.PI / 2; dome.scale.set(1, 1, 0.36); dome.position.z = 0.05;
    g.add(dome);

    var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 22), mBrass);
    stem.position.set(0, 0.59, 0); g.add(stem);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.028, 14, 28), mBrass);
    ring.position.set(0, 0.72, 0);
    addInkRim(ring, 0.011, 0x5c3a12);
    g.add(ring);

    g.rotation.set(0.16, -0.24, 0.05);
    return g;
  }

  /* 12. 산책 / 다락방으로 (클레이 조각 산호 문어 + 매끈한 테이퍼드 6촉수 + 살랑 물결 챙 밀짚모자) */
  function buildOctopusFigurine() {
    var g = new THREE.Group();
    var mOct = matStd(0xc62d24, { rough: 0.48, metal: 0.02, emissive: 0x360806, emissiveIntensity: 0.22, clearcoat: 0.22 });
    var mCheek = matStd(0xf46c60, { rough: 0.54, emissive: 0x42100e, emissiveIntensity: 0.14 });
    var mSucker = matStd(0xf6ca9c, { rough: 0.58 });
    var mEye = matStd(0x1a1214, { rough: 0.06, metal: 0.10, clearcoat: 1.0 });
    var mStraw = matStd(0xe6b858, { map: texStraw(), bump: texLinenBump(), bumpScale: 0.018, rough: 0.72 });
    var mBand = matStd(0x286a7e, { rough: 0.46 });

    /* 48각 매끈한 치비 서양배 클레이 머리 */
    var headProf = new THREE.SplineCurve([
      new THREE.Vector2(0.0, -0.34), new THREE.Vector2(0.36, -0.30),
      new THREE.Vector2(0.495, -0.10), new THREE.Vector2(0.485, 0.16),
      new THREE.Vector2(0.385, 0.38), new THREE.Vector2(0.20, 0.50), new THREE.Vector2(0.0, 0.53)
    ]).getPoints(24);
    var head = new THREE.Mesh(new THREE.LatheGeometry(headProf, 48), mOct);
    head.position.set(0, -0.02, 0);
    addInkRim(head, 0.019, 0x6b1a16);
    g.add(head);

    /* 몸통에서 자연스럽게 가늘어지며 끝이 둥글게 말린 6촉수 (파이프+구 이음새 제거!) */
    for (var i = 0; i < 6; i++) {
      var a = i * Math.PI / 3 + 0.32;
      var ca = Math.cos(a), sa = Math.sin(a);
      var tCrv = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.22, -0.25, sa * 0.22),
        new THREE.Vector3(ca * 0.44, -0.44, sa * 0.44),
        new THREE.Vector3(ca * 0.62, -0.40, sa * 0.62),
        new THREE.Vector3(ca * 0.66, -0.27, sa * 0.66)
      ]);
      var leg = makeTaperedTube(tCrv, 22, 16, 0.115, 0.068, mOct);
      addInkRim(leg, 0.014, 0x6b1a16);
      g.add(leg);
      var sck = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), mSucker);
      sck.position.set(ca * 0.54, -0.44, sa * 0.54);
      g.add(sck);
    }

    [-0.17, 0.17].forEach(function (ex) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.084, 20, 16), mEye);
      eye.position.set(ex, 0.04, 0.44);
      g.add(eye);
      var hi1 = new THREE.Mesh(new THREE.SphereGeometry(0.029, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      hi1.position.set(ex - 0.024, 0.072, 0.510); g.add(hi1);
      var hi2 = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      hi2.position.set(ex + 0.026, 0.015, 0.514); g.add(hi2);
      var ch = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), mCheek);
      ch.scale.set(1.28, 0.68, 0.44); ch.position.set(ex * 1.60, -0.07, 0.405);
      g.add(ch);
    });
    var smile = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.016, 12, 20, Math.PI), mEye);
    smile.rotation.z = Math.PI; smile.position.set(0, -0.04, 0.478);
    g.add(smile);

    /* 48각 살랑 물결 챙 밀짚모자 + 청록 리본 + 새 3D 가리비 조개 핀! */
    var hatG = new THREE.Group();
    var hatProf = new THREE.SplineCurve([
      new THREE.Vector2(0.56, -0.05), new THREE.Vector2(0.45, 0.005),
      new THREE.Vector2(0.32, 0.03),  new THREE.Vector2(0.285, 0.21),
      new THREE.Vector2(0.21, 0.285), new THREE.Vector2(0.0, 0.30)
    ]).getPoints(22);
    var hatGeo = new THREE.LatheGeometry(hatProf, 48);
    /* 모자 챙 바깥쪽에 살랑이는 4파동 물결 곡선 */
    var hp = hatGeo.attributes.position;
    for (var hi = 0; hi < hp.count; hi++) {
      var hx = hp.getX(hi), hz = hp.getZ(hi), hr = Math.hypot(hx, hz);
      if (hr > 0.33) {
        var hang = Math.atan2(hz, hx);
        var wf = Math.pow((hr - 0.33) / 0.23, 1.5);
        hp.setY(hi, hp.getY(hi) + Math.sin(hang * 3 + 0.5) * 0.028 * wf);
      }
    }
    hatGeo.computeVertexNormals();
    var hat = new THREE.Mesh(hatGeo, mStraw);
    addInkRim(hat, 0.015, 0x7a521e);
    hatG.add(hat);
    var band = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.318, 0.068, 36), mBand);
    band.position.set(0, 0.065, 0);
    hatG.add(band);
    var pinShell = buildScallop(0.24);
    pinShell.position.set(0.29, 0.09, 0.14); pinShell.rotation.set(0.05, 0.65, -0.1);
    hatG.add(pinShell);
    hatG.position.set(0.05, 0.45, -0.02); hatG.rotation.set(-0.08, 0, -0.14);
    g.add(hatG);

    g.rotation.set(0.10, -0.22, 0);
    return g;
  }

  /* ── 14. 해식동굴 탐험 엠블럼 (수정 검 + 나무 조개 방패 + 산호 수정 클러스터) ── */
  function buildCave() {
    var g = new THREE.Group();
    var mShield = matStd(0xb47c48, { rough: 0.56, map: texWood('cave_sh', '#b87f4b', '#7a4b26', '#d8a674') });
    var mBrass = matStd(0xe4b85c, { rough: 0.24, metal: 0.80 });
    var mBlade = matStd(0x6ad0e2, { rough: 0.20, metal: 0.26, emissive: 0x1a5c6c, emissiveIntensity: 0.22 });
    var mGrip = matStd(0x6b3b20, { rough: 0.68 });
    var mCrys = matStd(0xe87c94, { rough: 0.24, metal: 0.14, emissive: 0x622032, emissiveIntensity: 0.22 });

    /* 대각선 수정 검 (칼날은 우상단, 황동 손잡이는 좌하단으로 뚜렷이 교차!) */
    var sw = new THREE.Group();
    var bladeSh = new THREE.Shape();
    bladeSh.moveTo(0, 0.90);
    bladeSh.lineTo(0.125, 0.66);
    bladeSh.lineTo(0.10, -0.24);
    bladeSh.lineTo(-0.10, -0.24);
    bladeSh.lineTo(-0.125, 0.66);
    bladeSh.closePath();
    var bladeGeo = new THREE.ExtrudeGeometry(bladeSh, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.026, bevelSize: 0.018, bevelSegments: 3 });
    bladeGeo.center();
    var blade = new THREE.Mesh(bladeGeo, mBlade);
    blade.position.y = 0.28;
    addInkRim(blade, 0.016, 0x1d5462); sw.add(blade);
    var guard = makeRoundedBlock(0.46, 0.09, 0.095, 0.032, mBrass, 3);
    guard.position.y = -0.28; addInkRim(guard, 0.014, 0x6b4b12); sw.add(guard);
    var grip = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.30, 16), mGrip);
    grip.position.y = -0.46; addInkRim(grip, 0.012, 0x3b2112); sw.add(grip);
    var pom = new THREE.Mesh(new THREE.SphereGeometry(0.078, 18, 14), mBrass);
    pom.position.y = -0.62; addInkRim(pom, 0.012, 0x6b4b12); sw.add(pom);
    sw.position.set(0.04, 0.02, -0.10);
    sw.rotation.set(0.06, -0.06, -0.68);
    g.add(sw);

    /* 앞쪽 둥근 나무 방패 + 황동 테 + 중앙 가리비 장식 */
    var shG = new THREE.Group();
    var disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.40, 0.085, 36), mShield);
    disc.rotation.x = Math.PI / 2;
    addInkRim(disc, 0.017, 0x4b2a14); shG.add(disc);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.044, 14, 38), mBrass);
    rim.position.z = 0.02; addInkRim(rim, 0.013, 0x6b4b12); shG.add(rim);
    var boss = buildScallop(0.44);
    boss.position.set(0, -0.02, 0.062);
    shG.add(boss);
    shG.position.set(-0.04, -0.02, 0.14);
    shG.rotation.set(0.08, 0.18, 0.05);
    g.add(shG);

    /* 우측 하단 방패 테두리에 붙은 쌍 산호 수정 결정 */
    var cr1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.082, 0.28, 6), mCrys);
    cr1.position.set(0.32, -0.26, 0.16); cr1.rotation.set(0.14, 0.2, -0.42);
    addInkRim(cr1, 0.012, 0x6b2638); g.add(cr1);
    var cr2 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.058, 0.20, 6), mBlade);
    cr2.position.set(0.22, -0.34, 0.19); cr2.rotation.set(0.20, -0.1, -0.18);
    addInkRim(cr2, 0.011, 0x1d5462); g.add(cr2);

    g.scale.setScalar(1.02);
    g.rotation.set(0.06, -0.08, 0);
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
    walk: buildOctopusFigurine,
    cave: buildCave
  };

  function addStudioLights(sc) {
    /* 부드럽고 따뜻한 4점 토이 디오라마 스튜디오 조명 (거친 어둠·과노출 방지) */
    var hemi = new THREE.HemisphereLight(0xf6f0e4, 0x7c5434, 0.72);
    sc.add(hemi);
    var key = new THREE.DirectionalLight(0xfff0d4, 0.86);
    key.position.set(2.6, 3.6, 3.0);
    sc.add(key);
    var rim = new THREE.DirectionalLight(0xffd27a, 0.58);
    rim.position.set(-2.8, 2.2, -2.4);
    sc.add(rim);
    var fill = new THREE.DirectionalLight(0xa8d2ee, 0.34);
    fill.position.set(-2.4, -0.4, 2.4);
    sc.add(fill);
  }

  /* ── 1회 스튜디오 베이크 (기본 192px · bake-ui3d.py 에서 384px 2x 슈퍼샘플링 호출 지원) ── */
  function bakeAll(szOpt) {
    if (baked && !szOpt) return CACHE;
    if (baking || !hasTHREE()) return CACHE;
    baking = true;
    var ren = null;
    try {
      var SZ = szOpt || 192;
      ren = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
      ren.setPixelRatio(1);
      ren.setSize(SZ, SZ, false);
      if ('outputColorSpace' in ren && THREE.SRGBColorSpace) ren.outputColorSpace = THREE.SRGBColorSpace;
      else if ('outputEncoding' in ren && THREE.sRGBEncoding) ren.outputEncoding = THREE.sRGBEncoding;
      if (THREE.ACESFilmicToneMapping != null) {
        ren.toneMapping = THREE.ACESFilmicToneMapping;
        ren.toneMappingExposure = 0.92;
      }
      var sc = new THREE.Scene();
      addStudioLights(sc);
      var cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
      cam.position.set(0, 0.20, 3.72);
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
    walk:     'assets/ui/cozy/ico_walk.png',
    cave:     'assets/ui/cozy/ico_cave.png'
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

  var SLOTS = [
    { key: 'pouch',    act: 'bag',    x: -0.92, y:  1.66, z:  0.04, sc: 0.43, delay: 0.02 },
    { key: 'journal',  act: 'today',  x:  0.92, y:  1.66, z:  0.04, sc: 0.43, delay: 0.05 },
    { key: 'album',    act: 'album',  x: -0.92, y:  0.52, z:  0.08, sc: 0.43, delay: 0.08 },
    { key: 'letters',  act: 'friend', x:  0.92, y:  0.52, z:  0.08, sc: 0.43, delay: 0.11 },
    { key: 'pinboard', act: 'quest',  x: -0.92, y: -0.62, z:  0.06, sc: 0.42, delay: 0.14 },
    { key: 'board',    act: 'ctx',    x:  0.92, y: -0.62, z:  0.06, sc: 0.43, delay: 0.17 }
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
        '  float edge = pow(max(0.0, sin(vUv.y * 3.14159265)), ' + (isCore ? '2.2' : '3.0') + ');',
        '  float fadeTop = smoothstep(1.0, 0.18, vUv.x);',
        '  float fadeBot = smoothstep(0.0, 0.10, vUv.x);',
        '  float wave = 0.72 + 0.28 * sin(vUv.x * 10.0 - uTime * 1.8 + uSeed * 6.28);',
        '  vec3 col = mix(' + (isCore ? 'vec3(1.0, 0.94, 0.78), vec3(0.96, 0.78, 0.44)' : 'vec3(0.98, 0.84, 0.54), vec3(0.88, 0.62, 0.28)') + ', vUv.x);',
        '  float a = edge * fadeTop * fadeBot * wave * grow * ' + (isCore ? '0.24' : '0.11') + ';',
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
      ren.toneMappingExposure = 0.90;
    }

    var sc = new THREE.Scene();
    addStudioLights(sc);

    var bagLight = new THREE.PointLight(0xffd284, 0.75, 4.4, 1.6);
    bagLight.position.set(0, -1.60, 0.46);
    sc.add(bagLight);
    var hoverLight = new THREE.PointLight(0xffe6a6, 0, 2.6, 1.6);
    hoverLight.position.set(0, 0, 1.2);
    sc.add(hoverLight);

    var cam = new THREE.PerspectiveCamera(34, 340 / 480, 0.1, 30);
    cam.position.set(0, 0.06, 7.65);
    cam.lookAt(0, -0.08, 0);

    var bagWrap = new THREE.Group();
    var bagMesh = buildSatchelOpen();
    bagMesh.scale.setScalar(0.60);
    bagWrap.add(bagMesh);
    bagWrap.position.set(0, -1.96, 0.08);
    sc.add(bagWrap);

    var glowMat = new THREE.SpriteMaterial({
      map: texSpark(),
      color: 0xffdf96,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var glowSp = new THREE.Sprite(glowMat);
    glowSp.position.set(0, -1.64, 0.02);
    glowSp.scale.set(1.42, 0.82, 1);
    sc.add(glowSp);

    var curves = [
      [[0, -1.70, 0.02], [-0.14, -1.06, 0.0], [-0.48, -0.10, -0.06], [-0.72, 1.12, -0.10]],
      [[0, -1.70, 0.02], [ 0.14, -1.04, 0.0], [ 0.48, -0.06, -0.06], [ 0.72, 1.14, -0.10]],
      [[0, -1.70, 0.02], [-0.05, -0.88, 0.02], [ 0.06,  0.18, -0.04], [ 0.00, 1.38, -0.10]]
    ];
    var ribbons = [];
    for (var r = 0; r < curves.length; r++) {
      var pts = curves[r].map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
      var crv = new THREE.CatmullRomCurve3(pts);
      var coreMat = createRibbonMaterial(r * 0.27 + 0.07, true);
      var coreMesh = new THREE.Mesh(new THREE.TubeGeometry(crv, 36, r === 2 ? 0.015 : 0.011, 8, false), coreMat);
      sc.add(coreMesh);
      ribbons.push({ mesh: coreMesh, mat: coreMat });

      var haloMat = createRibbonMaterial(r * 0.27 + 0.07, false);
      var haloMesh = new THREE.Mesh(new THREE.TubeGeometry(crv, 28, r === 2 ? 0.042 : 0.032, 8, false), haloMat);
      sc.add(haloMesh);
      ribbons.push({ mesh: haloMesh, mat: haloMat });
    }

    var N = 24;
    var posArr = new Float32Array(N * 3);
    var dustMeta = [];
    for (var d = 0; d < N; d++) {
      var h1 = hash(d * 19 + 3), h2 = hash(d * 37 + 7), h3 = hash(d * 53 + 11), h4 = hash(d * 71 + 13);
      dustMeta.push({
        phase: h1,
        speed: 0.07 + h2 * 0.11,
        spread: 0.14 + h3 * 0.85,
        angle: h4 * Math.PI * 2,
        swirl: (h2 > 0.5 ? 1 : -1) * (0.25 + h3 * 0.45)
      });
    }
    var dGeo = new THREE.BufferGeometry();
    var dAttr = new THREE.BufferAttribute(posArr, 3);
    dGeo.setAttribute('position', dAttr);
    var dMat = new THREE.PointsMaterial({
      size: 0.10,
      map: texSpark(),
      color: 0xffe6aa,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var dust = new THREE.Points(dGeo, dMat);
    sc.add(dust);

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
    STAGE.glowMesh.material.opacity = (0.30 + 0.08 * Math.sin(elapsed * 2.0)) * Math.min(1, elapsed / 0.25);
    STAGE.bagLight.intensity = 0.72 + 0.14 * Math.sin(elapsed * 1.9);

    var arr = STAGE.dustAttr.array;
    for (var d = 0; d < STAGE.dustMeta.length; d++) {
      var m = STAGE.dustMeta[d];
      var u = (m.phase + elapsed * m.speed) % 1;
      var rad = (0.12 + u * m.spread) * Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5);
      var ang = m.angle + u * m.swirl * 2.2;
      arr[d * 3]     = Math.cos(ang) * rad;
      arr[d * 3 + 1] = -1.68 + u * 3.20;
      arr[d * 3 + 2] = 0.04 + Math.sin(ang) * rad * 0.36;
    }
    STAGE.dustAttr.needsUpdate = true;

    var hovTarget = null;
    for (var i = 0; i < STAGE.items.length; i++) {
      var it = STAGE.items[i], sl = it.slot;
      var p = Math.max(0, Math.min(1, (elapsed - sl.delay) / 0.40));
      var e = easeOutBack(p);
      var isHov = (STAGE.hovered === i);
      it.hoverAmt += ((isHov ? 1 : 0) - it.hoverAmt) * (STAGE.reduced ? 1 : 0.18);
      if (isHov && !STAGE.reduced) it.spin += 0.028;
      else it.spin *= 0.9;

      var bob = STAGE.reduced ? 0 : Math.sin(elapsed * 1.5 + i * 1.05) * 0.028;
      var sx = sl.x * e;
      var sy = -1.66 + (sl.y + 1.66) * e + bob + it.hoverAmt * 0.07;
      var sz = sl.z * e + it.hoverAmt * 0.20;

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
