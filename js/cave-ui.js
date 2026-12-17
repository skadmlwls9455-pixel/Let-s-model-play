/* js/cave-ui.js — 해식동굴 탐험 인터랙티브 UI & 절차적 전투/채굴 캔버스 + 공용 아이콘 SVG 라이브러리
 *
 * 규칙:
 *  - AI 생성 이미지 / 이모지 0개 — 모든 아이콘·무기·몬스터·광맥을 코드 기반 SVG/Canvas 로 직접 그림
 *  - 핀과 해골들(Finn & Bones)식 직관적 2슬롯 조합·직접 강화 + 스타듀 밸리 광산식 층 탐험/채굴
 *  - 글자 최소화 · 이미지와 아이콘 중심 UI
 */
var CAVE_UI = (function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  /* 공용 깔끔한 벡터 아이콘 (기존 HUD · 대화창 · 호감도 창 · 살림 · 해식동굴 공용, 이모지 0개) */
  var ICONS = {
    sword:   '<path d="M15.5 3.5L18.5 6.5L9 16L6 13L15.5 3.5Z" fill="#7cd2e4" stroke="#3b2618" stroke-width="1.6" stroke-linejoin="round"/><path d="M5 12L10 17" stroke="#c89238" stroke-width="2.2" stroke-linecap="round"/><path d="M6.5 15.5L4 18" stroke="#6b3e22" stroke-width="2.2" stroke-linecap="round"/>',
    shield:  '<path d="M11 3L18 5.5V11C18 15.2 14.8 18 11 19.5C7.2 18 4 15.2 4 11V5.5L11 3Z" fill="#d8a268" stroke="#3b2618" stroke-width="1.6" stroke-linejoin="round"/><circle cx="11" cy="11" r="2.6" fill="#f6e6c8" stroke="#8a5a30" stroke-width="1.2"/>',
    star:    '<path d="M11 2.6L13.4 8L19.2 8.6L14.8 12.5L16.1 18.2L11 15.1L5.9 18.2L7.2 12.5L2.8 8.6L8.6 8L11 2.6Z" fill="#f4c852" stroke="#5a3812" stroke-width="1.5" stroke-linejoin="round"/>',
    potion:  '<path d="M9 3H13V6.2L16.8 11.4C17.8 12.8 17.5 15 16 16.5C14.8 17.7 13 18.5 11 18.5C9 18.5 7.2 17.7 6 16.5C4.5 15 4.2 12.8 5.2 11.4L9 6.2V3Z" fill="#78ccf0" stroke="#3b2618" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 13.5C8.5 12.5 13.5 12.5 15 13.5" stroke="#fff8ea" stroke-width="1.4" stroke-linecap="round"/>',
    pick:    '<path d="M4.5 8.5C7.5 4.8 13 4.2 17.5 6.8L15.8 9.2C12.8 7.5 9.2 7.8 7 10.2L4.5 8.5Z" fill="#8ca2b4" stroke="#3b2618" stroke-width="1.5" stroke-linejoin="round"/><path d="M12.2 8L6.2 18.2" stroke="#8b5a34" stroke-width="2.4" stroke-linecap="round"/>',
    anvil:   '<path d="M4 9H18L16.5 13H13.5L15 17H7L8.5 13H5.5L4 9Z" fill="#7b8698" stroke="#2c2430" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 6.5H15V9H7Z" fill="#b4becb" stroke="#2c2430" stroke-width="1.4"/>',
    book:    '<path d="M4.5 4.5H10.5C11.4 4.5 12 5.2 12 6V17.5C11.2 16.9 10 16.6 8.8 16.6H4.5V4.5Z" fill="#f4e6c8" stroke="#4a2e1a" stroke-width="1.5" stroke-linejoin="round"/><path d="M17.5 4.5H11.5C10.6 4.5 10 5.2 10 6V17.5C10.8 16.9 12 16.6 13.2 16.6H17.5V4.5Z" fill="#ead8b6" stroke="#4a2e1a" stroke-width="1.5" stroke-linejoin="round"/>',
    heart:   '<path d="M11 18.2L4.6 12C2.8 10.2 2.8 7.2 4.8 5.4C6.5 4 9.1 4.4 11 6.4C12.9 4.4 15.5 4 17.2 5.4C19.2 7.2 19.2 10.2 17.4 12L11 18.2Z" fill="#df6952" stroke="#5e241a" stroke-width="1.5" stroke-linejoin="round"/>',
    gift:    '<rect x="4" y="9" width="14" height="9.5" rx="1.5" fill="#f4d8a4" stroke="#4e2e18" stroke-width="1.5"/><rect x="3" y="6.2" width="16" height="3.2" rx="1" fill="#e26e58" stroke="#4e2e18" stroke-width="1.5"/><path d="M11 6.2V18.5" stroke="#c84a36" stroke-width="2"/><path d="M11 6.2C9.5 3.6 7 3.8 7.4 5.5C7.6 6.2 9.4 6.2 11 6.2ZM11 6.2C12.5 3.6 15 3.8 14.6 5.5C14.4 6.2 12.6 6.2 11 6.2Z" fill="#f4a48e" stroke="#4e2e18" stroke-width="1.2"/>',
    chat:    '<path d="M4 5.5C4 4.4 4.9 3.5 6 3.5H16C17.1 3.5 18 4.4 18 5.5V12.5C18 13.6 17.1 14.5 16 14.5H9.5L5.5 18V14.5H6C4.9 14.5 4 13.6 4 12.5V5.5Z" fill="#f8ecd2" stroke="#4a2e1a" stroke-width="1.5" stroke-linejoin="round"/>',
    mail:    '<rect x="3.5" y="5.5" width="15" height="11" rx="1.5" fill="#f8f0dc" stroke="#4a2e1a" stroke-width="1.5"/><path d="M4 6.5L11 11.8L18 6.5" fill="none" stroke="#c85642" stroke-width="1.5" stroke-linejoin="round"/>',
    cake:    '<rect x="4.5" y="10" width="13" height="7.5" rx="1.5" fill="#f6d8b4" stroke="#4e2e18" stroke-width="1.5"/><path d="M4.5 12.2C6.5 13.8 8.5 11.2 11 12.6C13.5 14 15.5 11.4 17.5 12.4" fill="none" stroke="#e4726a" stroke-width="1.8"/><path d="M11 5.5V10" stroke="#e4726a" stroke-width="2" stroke-linecap="round"/><circle cx="11" cy="4.2" r="1.4" fill="#f8c848"/>',
    shell:   '<path d="M11 17.5C6.8 17.5 4 14 4 10.2C4 6.8 7 4.2 11 4.2C15 4.2 18 6.8 18 10.2C18 14 15.2 17.5 11 17.5Z" fill="#f6dfd4" stroke="#6a3a30" stroke-width="1.5"/><path d="M11 17V5M11 17L7 6.5M11 17L15 6.5" stroke="#d89b8c" stroke-width="1.2"/>',
    seed:    '<path d="M11 18V11" stroke="#4c7a38" stroke-width="1.8" stroke-linecap="round"/><path d="M11 12C7.4 11.8 5.2 9.4 5.5 6.4C8.4 6.2 10.8 8.4 11 12Z" fill="#82c25c" stroke="#365a24" stroke-width="1.3"/><path d="M11 11C14.4 10.8 16.5 8.6 16.2 5.8C13.5 5.6 11.2 7.6 11 11Z" fill="#9cd472" stroke="#365a24" stroke-width="1.3"/>',
    wood:    '<rect x="3.5" y="8" width="15" height="6.5" rx="3" fill="#a86d42" stroke="#422614" stroke-width="1.5"/><ellipse cx="16.2" cy="11.2" rx="2.2" ry="3.1" fill="#e6c89e" stroke="#422614" stroke-width="1.3"/>',
    crystal: '<path d="M11 3L16 8.5L13.5 18.5H8.5L6 8.5L11 3Z" fill="#72d2e2" stroke="#244a58" stroke-width="1.5" stroke-linejoin="round"/><path d="M11 3V18.5" stroke="#d4f6fc" stroke-width="1.2"/>',
    lantern: '<rect x="7" y="6.5" width="8" height="10" rx="2" fill="#f8cf68" stroke="#4a2e16" stroke-width="1.5"/><path d="M6 6.5H16M6.5 16.5H15.5M9 4.5C9.5 3.5 12.5 3.5 13 4.5" stroke="#4a2e16" stroke-width="1.6" stroke-linecap="round"/>',
    skull:   '<path d="M5.5 10.5C5.5 6.6 8 4.2 11 4.2C14 4.2 16.5 6.6 16.5 10.5C16.5 12.6 15.5 14 14.5 14.6V17H7.5V14.6C6.5 14 5.5 12.6 5.5 10.5Z" fill="#f4ead6" stroke="#3b281c" stroke-width="1.5"/><circle cx="8.8" cy="10.4" r="1.4" fill="#3b281c"/><circle cx="13.2" cy="10.4" r="1.4" fill="#3b281c"/>',
    crown:   '<path d="M3.5 16L5 7.5L9 11L11 5.5L13 11L17 7.5L18.5 16H3.5Z" fill="#f4c44e" stroke="#5a3812" stroke-width="1.5" stroke-linejoin="round"/>',
    flame:   '<path d="M11.5 3.2C14.8 6.4 16.5 9.2 16.5 12.4C16.5 15.6 14 18.2 11 18.2C8 18.2 5.5 15.8 5.5 12.6C5.5 10.2 6.8 8.2 8.2 6.8C8.3 8.4 9.1 9.4 10 9.4C10 6.8 10.4 4.8 11.5 3.2Z" fill="#ec6e48" stroke="#622012" stroke-width="1.5" stroke-linejoin="round"/>',
    lock:    '<rect x="5" y="10" width="12" height="8.5" rx="2" fill="#9a8b7a" stroke="#3b281c" stroke-width="1.5"/><path d="M7.5 10V7.5C7.5 5.4 9 4 11 4C13 4 14.5 5.4 14.5 7.5V10" fill="none" stroke="#3b281c" stroke-width="1.6"/>'
  };

  function svgEl(name, cls, sz) {
    var s = document.createElementNS(SVG_NS, 'svg');
    s.setAttribute('viewBox', '0 0 22 22');
    s.setAttribute('width', String(sz || 18));
    s.setAttribute('height', String(sz || 18));
    s.setAttribute('aria-hidden', 'true');
    if (cls) s.setAttribute('class', cls);
    s.innerHTML = ICONS[name] || ICONS.star;
    return s;
  }

  /* 개별 동굴 재료·장비·음식별 직관적 색상 아이콘 배지 SVG */
  function itemIcon(kind, id, sz) {
    var C = window.CAVE;
    var s = document.createElementNS(SVG_NS, 'svg');
    s.setAttribute('viewBox', '0 0 28 28');
    s.setAttribute('width', String(sz || 28));
    s.setAttribute('height', String(sz || 28));
    s.setAttribute('aria-hidden', 'true');
    var obj = kind === 'gear' ? (C && C.GEAR[id]) : (kind === 'food' ? (C && C.FOODS[id]) : (C && C.MATERIALS[id]));
    var col = (obj && obj.color) || '#d8c4a0';
    var acc = (obj && obj.accent) || '#fff4dc';
    var body = '';
    if (kind === 'gear' && obj) {
      if (obj.slot === 'weapon') {
        body = '<path d="M20 5L23 8L11.5 19.5L8.5 16.5L20 5Z" fill="' + col + '" stroke="#352014" stroke-width="1.8" stroke-linejoin="round"/>'
          + '<path d="M18 7.5L11.5 14" stroke="' + acc + '" stroke-width="1.6" stroke-linecap="round"/>'
          + '<path d="M7 15L13 21" stroke="#c89238" stroke-width="2.6" stroke-linecap="round"/>'
          + '<path d="M8.5 19.5L5.5 22.5" stroke="#5e361c" stroke-width="2.6" stroke-linecap="round"/>';
      } else if (obj.slot === 'shield') {
        body = '<path d="M14 4L22.5 7.2V14C22.5 19.2 18.8 22.6 14 24.4C9.2 22.6 5.5 19.2 5.5 14V7.2L14 4Z" fill="' + col + '" stroke="#352014" stroke-width="1.8" stroke-linejoin="round"/>'
          + '<circle cx="14" cy="14" r="3.6" fill="' + acc + '" stroke="#5c3820" stroke-width="1.4"/>';
      } else {
        body = '<circle cx="14" cy="14.5" r="8" fill="' + col + '" stroke="#352014" stroke-width="1.8"/>'
          + '<path d="M14 9L16 13L20 14.5L16 16L14 20L12 16L8 14.5L12 13Z" fill="' + acc + '"/>';
      }
    } else if (kind === 'food') {
      if (id === 'sea_pie') {
        body = '<ellipse cx="14" cy="17.5" rx="9" ry="5" fill="' + col + '" stroke="#422614" stroke-width="1.7"/>'
          + '<path d="M6.5 15.5C8.5 10.5 19.5 10.5 21.5 15.5" fill="' + acc + '" stroke="#422614" stroke-width="1.7"/>'
          + '<path d="M10 13.5L18 13.5M14 11.5V15.5" stroke="#b66c32" stroke-width="1.3"/>';
      } else {
        body = '<path d="M11.5 4.5H16.5V8.5L21 15C22.2 16.8 21.8 19.8 19.8 21.5C18.2 22.8 16.2 23.5 14 23.5C11.8 23.5 9.8 22.8 8.2 21.5C6.2 19.8 5.8 16.8 7 15L11.5 8.5V4.5Z" fill="' + col + '" stroke="#352014" stroke-width="1.7" stroke-linejoin="round"/>'
          + '<path d="M9.5 17.2C11.5 15.8 16.5 15.8 18.5 17.2" stroke="' + acc + '" stroke-width="1.8" stroke-linecap="round"/>';
      }
    } else {
      /* 재료별 실루엣 */
      if (id === 'bone') {
        body = '<path d="M9 9L19 19" stroke="' + col + '" stroke-width="5.2" stroke-linecap="round"/>'
          + '<circle cx="8" cy="10.5" r="3" fill="' + col + '" stroke="#4a3824" stroke-width="1.4"/>'
          + '<circle cx="10.5" cy="8" r="3" fill="' + col + '" stroke="#4a3824" stroke-width="1.4"/>'
          + '<circle cx="17.5" cy="20" r="3" fill="' + col + '" stroke="#4a3824" stroke-width="1.4"/>'
          + '<circle cx="20" cy="17.5" r="3" fill="' + col + '" stroke="#4a3824" stroke-width="1.4"/>';
      } else if (id === 'coral' || id === 'flame_kelp') {
        body = '<path d="M14 23V12M14 16L8.5 10.5M14 14.5L19.5 9.5M11 13L11 7.5M17 12L17.5 6.5" stroke="' + col + '" stroke-width="3.6" stroke-linecap="round"/>'
          + '<circle cx="14" cy="7" r="2.2" fill="' + acc + '"/>';
      } else if (id === 'crystal' || id === 'ice_shard' || id === 'obsidian') {
        body = '<path d="M14 4L20.5 11.5L17.2 23H10.8L7.5 11.5L14 4Z" fill="' + col + '" stroke="#2c2438" stroke-width="1.7" stroke-linejoin="round"/>'
          + '<path d="M14 4V23M7.5 11.5H20.5" stroke="' + acc + '" stroke-width="1.2" opacity="0.8"/>';
      } else if (id === 'pearl_core') {
        body = '<circle cx="14" cy="14" r="8.5" fill="' + col + '" stroke="#6b4648" stroke-width="1.7"/>'
          + '<circle cx="11.2" cy="10.8" r="2.6" fill="#ffffff" opacity="0.85"/>'
          + '<circle cx="16.5" cy="16.8" r="1.4" fill="' + acc + '"/>';
      } else {
        body = '<path d="M7.5 18.5C5.5 15 7.5 9.5 12.5 7.5C17.5 5.5 22 9.5 21.5 15C21 20 15.5 22.5 11 21.5C9.2 21 8.2 19.8 7.5 18.5Z" fill="' + col + '" stroke="#3d2c1e" stroke-width="1.7"/>'
          + '<circle cx="12" cy="12" r="2.2" fill="' + acc + '" opacity="0.75"/>';
      }
    }
    s.innerHTML = body;
    return s;
  }

  /* ── 해식동굴 인터랙티브 모달 상태 ── */
  var UI = {
    getState: null,
    onSave: null,
    onToast: null,
    tab: 'play',   /* 'play' | 'forge' | 'book' */
    run: null,
    slotA: null,
    slotB: null,
    fx: { shake: 0, heroLunge: 0, enemyHit: 0, heroHit: 0, floats: [], t: 0 },
    raf: 0,
    canvas: null
  };

  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') el.textContent = attrs[k];
      else if (k === 'class') el.className = attrs[k];
      else el.setAttribute(k, attrs[k]);
    });
    if (kids) kids.forEach(function (c) { if (c) el.appendChild(c); });
    return el;
  }

  function addFloat(txt, x, y, col) {
    UI.fx.floats.push({ txt: txt, x: x, y: y, col: col || '#fff4d4', life: 1.0 });
  }

  /* ── 절차적 2D 전투/광맥 아레나 렌더러 (AI 이미지 0장 · 100% 코드 아트) ── */
  function drawArena() {
    var cv = UI.canvas, run = UI.run, C = window.CAVE;
    if (!cv || !run || !C) return;
    var g = cv.getContext('2d');
    var W = 320, H = 164;
    if (cv.width !== W * 2) { cv.width = W * 2; cv.height = H * 2; }
    g.save();
    g.scale(2, 2);

    var t = UI.fx.t;
    var sx = UI.fx.shake > 0 ? Math.sin(t * 58) * UI.fx.shake * 5 : 0;
    var sy = UI.fx.shake > 0 ? Math.cos(t * 46) * UI.fx.shake * 3 : 0;
    g.translate(sx, sy);

    /* 동굴 배경 (층역별 3색상 팔레트 + 빛나는 수정 기둥 + 물결 반사) */
    var bio = run.biome || C.BIOMES[0];
    var gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, bio.bg); gr.addColorStop(0.68, bio.bg2); gr.addColorStop(1, '#18141c');
    g.fillStyle = gr; g.fillRect(-10, -10, W + 20, H + 20);

    /* 동굴 천장 종유석 & 수정 */
    g.fillStyle = bio.rock;
    for (var i = 0; i < 7; i++) {
      var rx = 18 + i * 48, rh = 18 + ((i * 19) % 16);
      g.beginPath(); g.moveTo(rx - 18, 0); g.lineTo(rx, rh); g.lineTo(rx + 18, 0); g.closePath(); g.fill();
    }
    /* 빛나는 벽 수정 */
    g.fillStyle = bio.crystal;
    g.globalAlpha = 0.28 + 0.12 * Math.sin(t * 2.4);
    [[42, 44, 14], [160, 34, 10], [278, 48, 16]].forEach(function (c) {
      g.beginPath(); g.arc(c[0], c[1], c[2], 0, Math.PI * 2); g.fill();
    });
    g.globalAlpha = 1;

    /* 동굴 바닥 */
    g.fillStyle = '#2c252c';
    g.beginPath(); g.ellipse(W / 2, H + 8, W * 0.64, 46, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255, 240, 206, 0.14)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(20, 128); g.lineTo(W - 20, 128); g.stroke();

    var S = UI.getState ? UI.getState() : {};
    var hs = C.heroStats(S);
    var node = C.curNode(run);

    /* 좌측 플레이어(부두 + 장착 검·방패 반영!) */
    var hx = 78 + UI.fx.heroLunge * 48;
    var hy = 104 + Math.sin(t * 3.6) * 2.5;
    g.save();
    g.translate(hx, hy);
    /* 그림자 */
    g.fillStyle = 'rgba(0,0,0,0.32)';
    g.beginPath(); g.ellipse(0, 28, 22, 6, 0, 0, Math.PI * 2); g.fill();
    /* 장착 검 (공격 시 휘두름) */
    g.save();
    g.translate(18, -2);
    g.rotate(-0.45 + UI.fx.heroLunge * 1.15);
    g.fillStyle = hs.weapon.color;
    g.strokeStyle = '#2c1a10'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(0, -30); g.lineTo(5.5, -20); g.lineTo(4.5, 4); g.lineTo(-4.5, 4); g.lineTo(-5.5, -20); g.closePath(); g.fill(); g.stroke();
    if (hs.weapon.elem) {
      g.strokeStyle = hs.weapon.elem === 'fire' ? '#ffb84d' : (hs.weapon.elem === 'ice' ? '#a6ecff' : '#ffe896');
      g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -24); g.lineTo(0, -2); g.stroke();
    }
    g.fillStyle = '#d8a64c'; g.fillRect(-8, 2, 16, 4.5); g.strokeRect(-8, 2, 16, 4.5);
    g.restore();

    /* 몸통(아늑한 꼬마 모험가) */
    g.fillStyle = UI.fx.heroHit > 0 ? '#fff2e8' : '#3d5678';
    g.strokeStyle = '#261812'; g.lineWidth = 1.8;
    g.beginPath(); g.roundRect(-13, 0, 26, 22, 8); g.fill(); g.stroke();
    /* 얼굴 */
    g.fillStyle = '#f8dcb8';
    g.beginPath(); g.arc(0, -10, 15, 0, Math.PI * 2); g.fill(); g.stroke();
    /* 금발 머리 */
    g.fillStyle = '#dfa84a';
    g.beginPath(); g.arc(0, -14, 15.5, Math.PI, Math.PI * 2); g.lineTo(15, -6); g.quadraticCurveTo(6, -11, 0, -9); g.quadraticCurveTo(-8, -11, -15, -6); g.closePath(); g.fill(); g.stroke();
    /* 눈 */
    g.fillStyle = '#241816';
    g.beginPath(); g.arc(4, -9, 2.2, 0, Math.PI * 2); g.arc(10, -9, 2.2, 0, Math.PI * 2); g.fill();
    /* 장착 방패 */
    g.save();
    g.translate(-14, 6);
    g.fillStyle = hs.shield.color; g.strokeStyle = '#2c1a10'; g.lineWidth = 1.6;
    g.beginPath(); g.arc(0, 0, 12, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = hs.shield.accent;
    g.beginPath(); g.arc(0, 0, 4.5, 0, Math.PI * 2); g.fill();
    g.restore();
    g.restore();

    /* 우측: 광맥 채굴 노드 OR 몬스터 */
    if (node && node.kind === 'mine') {
      var mx = 228, my = 104;
      g.save(); g.translate(mx, my);
      g.fillStyle = 'rgba(0,0,0,0.34)';
      g.beginPath(); g.ellipse(0, 26, 28, 8, 0, 0, Math.PI * 2); g.fill();
      /* 바위 덩어리 + 반짝이는 수정 기둥 */
      g.fillStyle = UI.fx.enemyHit > 0 ? '#fff6e0' : '#6b7788';
      g.strokeStyle = '#241e28'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(-28, 22); g.lineTo(-22, -6); g.lineTo(-4, -18); g.lineTo(18, -10); g.lineTo(28, 22); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = bio.crystal;
      [[-10, -14, -0.3, 18], [4, -22, 0.1, 24], [14, -12, 0.35, 16]].forEach(function (c) {
        g.save(); g.translate(c[0], c[1]); g.rotate(c[2]);
        g.beginPath(); g.moveTo(0, -c[3]); g.lineTo(6, -4); g.lineTo(4, 8); g.lineTo(-4, 8); g.lineTo(-6, -4); g.closePath(); g.fill(); g.stroke();
        g.restore();
      });
      /* 금 간 횟수 표시 점 */
      for (var k = 0; k < node.maxHits; k++) {
        g.fillStyle = k < node.hitsLeft ? '#ffe28a' : 'rgba(255,255,255,0.22)';
        g.beginPath(); g.arc(-12 + k * 12, -46, 4.2, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    } else if (node && node.enemy && run.status === 'active') {
      var en = node.enemy;
      var ex = 232, ey = (en.shape === 'jelly' ? 92 : 104) + Math.sin(t * 3.1 + 1) * 3.2;
      var esc = en.boss ? 1.24 : 1.0;
      g.save(); g.translate(ex, ey); g.scale(esc, esc);
      g.fillStyle = 'rgba(0,0,0,0.34)';
      g.beginPath(); g.ellipse(0, 26, 24, 6.5, 0, 0, Math.PI * 2); g.fill();

      var flash = UI.fx.enemyHit > 0.55;
      g.fillStyle = flash ? '#fff4e6' : en.color;
      g.strokeStyle = '#261816'; g.lineWidth = 1.9;
      if (en.shape === 'crab') {
        g.beginPath(); g.ellipse(0, 4, 24, 17, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        /* 귀여운 집게발 + 해골 눈 */
        g.fillStyle = flash ? '#ffe8d6' : en.accent;
        g.beginPath(); g.arc(-24, -4, 8, 0, Math.PI * 2); g.arc(24, -4, 8, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#241818';
        g.beginPath(); g.arc(-8, 0, 3.4, 0, Math.PI * 2); g.arc(6, 0, 3.4, 0, Math.PI * 2); g.fill();
      } else if (en.shape === 'jelly') {
        g.beginPath(); g.arc(0, -6, 20, Math.PI, Math.PI * 2); g.lineTo(20, 8); g.quadraticCurveTo(0, 14, -20, 8); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = en.accent; g.lineWidth = 3;
        [-10, 0, 10].forEach(function (tx) { g.beginPath(); g.moveTo(tx, 10); g.quadraticCurveTo(tx + Math.sin(t * 5 + tx) * 4, 18, tx, 26); g.stroke(); });
        g.fillStyle = '#241818'; g.beginPath(); g.arc(-6, -2, 2.8, 0, Math.PI * 2); g.arc(6, -2, 2.8, 0, Math.PI * 2); g.fill();
      } else if (en.shape === 'urchin') {
        /* 뾰족 가시 성게 */
        g.fillStyle = flash ? '#ffe8f8' : en.accent;
        for (var sp = 0; sp < 10; sp++) {
          var a = (sp / 10) * Math.PI * 2 + Math.sin(t * 2) * 0.08;
          g.beginPath();
          g.moveTo(Math.cos(a - 0.22) * 14, 2 + Math.sin(a - 0.22) * 14);
          g.lineTo(Math.cos(a) * 26, 2 + Math.sin(a) * 26);
          g.lineTo(Math.cos(a + 0.22) * 14, 2 + Math.sin(a + 0.22) * 14);
          g.closePath(); g.fill(); g.stroke();
        }
        g.fillStyle = flash ? '#fff4e6' : en.color;
        g.beginPath(); g.arc(0, 2, 17, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#fff6ea'; g.beginPath(); g.arc(-6, 0, 4.2, 0, Math.PI * 2); g.arc(6, 0, 4.2, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#241818'; g.beginPath(); g.arc(-5.5, 0.5, 2.2, 0, Math.PI * 2); g.arc(5.5, 0.5, 2.2, 0, Math.PI * 2); g.fill();
      } else if (en.shape === 'shell') {
        /* 소라 미믹 */
        g.beginPath(); g.ellipse(0, 2, 22, 18, -0.15, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = flash ? '#fff6e8' : en.accent;
        g.beginPath(); g.arc(6, -2, 11, 0, Math.PI * 2); g.fill(); g.stroke();
        g.strokeStyle = '#6a3e34'; g.lineWidth = 1.6;
        g.beginPath(); g.arc(6, -2, 6, 0, Math.PI * 1.45); g.stroke();
        g.fillStyle = '#241818'; g.beginPath(); g.arc(-10, 2, 3, 0, Math.PI * 2); g.arc(-3, 2, 3, 0, Math.PI * 2); g.fill();
      } else if (en.shape === 'kraken') {
        g.beginPath(); g.ellipse(0, -4, 24, 26, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = en.accent;
        g.beginPath(); g.moveTo(-14, -22); g.lineTo(-8, -32); g.lineTo(0, -24); g.lineTo(8, -32); g.lineTo(14, -22); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#ffe878'; g.beginPath(); g.arc(-9, -4, 4.5, 0, Math.PI * 2); g.arc(9, -4, 4.5, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#241818'; g.fillRect(-12, -5.2, 6, 2.4); g.fillRect(6, -5.2, 6, 2.4);
      } else {
        /* 산호 골렘 / 유목기사 */
        g.beginPath(); g.roundRect(-24, -4, 10, 20, 4); g.roundRect(14, -4, 10, 20, 4); g.fill(); g.stroke();
        g.beginPath(); g.roundRect(-18, -18, 36, 38, 10); g.fill(); g.stroke();
        g.fillStyle = flash ? '#fff6e8' : en.accent;
        g.beginPath(); g.moveTo(-12, -18); g.lineTo(-7, -28); g.lineTo(-2, -18); g.moveTo(2, -18); g.lineTo(8, -29); g.lineTo(13, -18); g.fill(); g.stroke();
        g.fillStyle = '#241818'; g.beginPath(); g.arc(-7, -3, 3.2, 0, Math.PI * 2); g.arc(7, -3, 3.2, 0, Math.PI * 2); g.fill();
      }

      /* 적 머리 위 행동 예고 배지 (글자 없이 아이콘·색으로 즉시 예고!) */
      var iy = -40;
      var intent = en.stun > 0 ? 'stun' : en.intent;
      var icBg = intent === 'heavy' ? '#d44838' : (intent === 'guard' ? '#4a7ea8' : (intent === 'stun' ? '#c8a034' : '#584038'));
      g.fillStyle = icBg; g.strokeStyle = '#fff3d6'; g.lineWidth = 1.6;
      g.beginPath(); g.roundRect(-17, iy - 10, 34, 18, 5); g.fill(); g.stroke();
      g.fillStyle = '#fff8ea'; g.font = 'bold 10.5px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      var icTxt = intent === 'heavy' ? '!!' : (intent === 'guard' ? 'DEF' : (intent === 'stun' ? 'ZZ' : 'ATK'));
      g.fillText(icTxt, 0, iy - 1);
      g.restore();
    }

    /* 데미지·패링·회복 팝업 숫자 */
    UI.fx.floats = UI.fx.floats.filter(function (f) { return f.life > 0; });
    UI.fx.floats.forEach(function (f) {
      g.save();
      g.globalAlpha = Math.max(0, Math.min(1, f.life * 1.4));
      g.font = '800 15px Pretendard, sans-serif';
      g.textAlign = 'center';
      g.strokeStyle = '#24140a'; g.lineWidth = 3.5;
      g.strokeText(f.txt, f.x, f.y);
      g.fillStyle = f.col;
      g.fillText(f.txt, f.x, f.y);
      g.restore();
      f.y -= 0.7;
      f.life -= 0.025;
    });

    g.restore();
  }

  function animLoop() {
    if (!UI.canvas || !document.getElementById('cave-sheet') || !document.getElementById('cave-sheet').open) {
      UI.raf = 0; return;
    }
    UI.fx.t += 0.04;
    UI.fx.shake *= 0.84; if (UI.fx.shake < 0.04) UI.fx.shake = 0;
    UI.fx.heroLunge *= 0.80; if (UI.fx.heroLunge < 0.02) UI.fx.heroLunge = 0;
    UI.fx.enemyHit = Math.max(0, UI.fx.enemyHit - 0.14);
    UI.fx.heroHit = Math.max(0, UI.fx.heroHit - 0.14);
    drawArena();
    UI.raf = requestAnimationFrame(animLoop);
  }

  function startAnim() {
    if (!UI.raf) UI.raf = requestAnimationFrame(animLoop);
  }

  function triggerFx(res) {
    if (!res) return;
    if (res.type === 'attack' || res.type === 'skill') {
      UI.fx.heroLunge = 1.0;
      UI.fx.enemyHit = 1.0;
      UI.fx.shake = res.crit ? 1.0 : 0.45;
      addFloat((res.crit ? 'CRIT -' : '-') + res.dmg, 186, 76, res.crit ? '#ffe26a' : '#fff6e4');
      if (res.heal > 0) addFloat('+' + res.heal, 56, 62, '#8cf0a8');
    } else if (res.type === 'guard') {
      if (res.parried) {
        UI.fx.shake = 0.85;
        addFloat('PARRY!', 155, 58, '#8ef4e0');
        if (res.dmg > 0) addFloat('-' + res.dmg, 186, 82, '#9ce8ff');
      } else {
        addFloat('GUARD', 62, 62, '#b8dcff');
      }
    } else if (res.type === 'food') {
      addFloat('+' + res.heal, 62, 62, '#8cf0a8');
    } else if (res.type === 'mine') {
      UI.fx.heroLunge = 0.7;
      UI.fx.enemyHit = 0.8;
      UI.fx.shake = res.cracked ? 0.8 : 0.35;
      addFloat(res.cracked ? '+' + res.drops.length : 'HIT', 186, 74, '#96f2e8');
    }
    if (res.enemyDmg > 0) {
      UI.fx.heroHit = 1.0;
      UI.fx.shake = Math.max(UI.fx.shake, 0.55);
      addFloat('-' + res.enemyDmg, 56, 80, '#ff8e7c');
    }
  }

  /* ── 탭 1: 탐험(전투 · 광맥 채굴 · 엘리베이터) 렌더 ── */
  function renderPlayTab(wrap, S) {
    var C = window.CAVE, st = C.state(S), hs = C.heroStats(S);
    if (!UI.run) UI.run = C.startRun(S, st.elevators[st.elevators.length - 1] || 1);
    var run = UI.run, node = C.curNode(run);

    /* 상단: 엘리베이터 층 버튼 + 노드 진행 바 */
    var top = h('div', { class: 'cv-top-bar' });
    var elev = h('div', { class: 'cv-elev' });
    C.ELEVATORS.forEach(function (fl) {
      var unlocked = st.elevators.indexOf(fl) >= 0;
      var active = run.floor >= fl && run.floor < fl + 5;
      var b = h('button', {
        type: 'button',
        class: 'cv-elev-btn pressable' + (active ? ' on' : '') + (unlocked ? '' : ' locked'),
        'aria-label': fl + '층'
      }, [
        unlocked ? null : svgEl('lock', 'cv-i', 12),
        h('span', { text: fl + 'F' })
      ]);
      if (!unlocked) b.disabled = true;
      else b.addEventListener('click', function () {
        C.retreat(S, run);
        UI.run = C.startRun(S, fl);
        if (UI.onSave) UI.onSave();
        render();
      });
      elev.appendChild(b);
    });
    top.appendChild(elev);

    /* 현재 층 + 3노드 시각 지도 */
    var nodesBar = h('div', { class: 'cv-nodes', 'aria-label': run.floor + '층 진행' });
    nodesBar.appendChild(h('span', { class: 'cv-fl-tag', text: run.floor + 'F' }));
    run.nodes.forEach(function (nd, idx) {
      var ic = nd.kind === 'mine' ? 'pick' : (nd.kind === 'boss' ? 'crown' : 'skull');
      var cls = 'cv-nd' + (nd.done ? ' done' : '') + (idx === run.nodeIdx && run.status === 'active' ? ' cur' : '');
      nodesBar.appendChild(h('span', { class: cls }, [svgEl(ic, 'cv-i', 14)]));
    });
    top.appendChild(nodesBar);
    wrap.appendChild(top);

    /* 절차적 애니메이션 전투/광맥 캔버스 */
    var cvWrap = h('div', { class: 'cv-arena-wrap' });
    var cv = h('canvas', { class: 'cv-arena', width: '640', height: '328' });
    UI.canvas = cv;
    cvWrap.appendChild(cv);
    if (node && node.kind === 'mine' && run.status === 'active') {
      cv.classList.add('clickable');
      cv.addEventListener('click', function () {
        var r = C.mineNode(S, run);
        triggerFx(r);
        if (UI.onSave) UI.onSave();
        render();
      });
    }
    wrap.appendChild(cvWrap);

    /* 시각 게이지 바 (HP · 필살 · 적 HP — 글자 최소, 아이콘 + 숫자) */
    var bars = h('div', { class: 'cv-bars' });
    var hpPct = Math.round((run.hp / Math.max(1, run.maxHp)) * 100);
    var spPct = Math.min(100, run.sp | 0);
    var heroCol = h('div', { class: 'cv-bar-col' }, [
      h('div', { class: 'cv-bar-row' }, [
        svgEl('heart', 'cv-i', 14),
        h('div', { class: 'cv-track hp' }, [h('span', { class: 'cv-fill', style: 'width:' + hpPct + '%' })]),
        h('span', { class: 'cv-num', text: run.hp + '/' + run.maxHp })
      ]),
      h('div', { class: 'cv-bar-row' }, [
        svgEl('star', 'cv-i', 14),
        h('div', { class: 'cv-track sp' }, [h('span', { class: 'cv-fill', style: 'width:' + spPct + '%' })]),
        h('span', { class: 'cv-num', text: spPct + '%' })
      ])
    ]);
    bars.appendChild(heroCol);

    var enemyCol = h('div', { class: 'cv-bar-col right' });
    if (node && node.enemy && run.status === 'active') {
      var ePct = Math.round((node.enemy.hp / Math.max(1, node.enemy.maxHp)) * 100);
      enemyCol.appendChild(h('div', { class: 'cv-en-name', text: node.enemy.name }));
      enemyCol.appendChild(h('div', { class: 'cv-bar-row' }, [
        h('div', { class: 'cv-track en' }, [h('span', { class: 'cv-fill', style: 'width:' + ePct + '%' })]),
        h('span', { class: 'cv-num', text: node.enemy.hp + '/' + node.enemy.maxHp })
      ]));
    } else if (node && node.kind === 'mine' && run.status === 'active') {
      enemyCol.appendChild(h('div', { class: 'cv-en-name', text: '바다수정 광맥' }));
      enemyCol.appendChild(h('div', { class: 'cv-bar-row' }, [
        svgEl('pick', 'cv-i', 14),
        h('span', { class: 'cv-num', text: node.hitsLeft + '/' + node.maxHits })
      ]));
    } else {
      enemyCol.appendChild(h('div', { class: 'cv-en-name', text: run.status === 'floor_clear' ? run.floor + 'F 완료' : '귀환 준비' }));
    }
    bars.appendChild(enemyCol);
    wrap.appendChild(bars);

    /* 액션 영역 (핀과 해골들식 큰 아이콘 버튼 4종) */
    if (run.status === 'active') {
      if (node && node.kind === 'mine') {
        var mineBtn = h('button', { type: 'button', class: 'btn primary wide pressable cv-mine-btn' }, [
          svgEl('pick', 'cv-i', 20),
          h('span', { text: '광맥 캐기 (' + node.hitsLeft + ')' })
        ]);
        mineBtn.addEventListener('click', function () {
          var r = C.mineNode(S, run);
          triggerFx(r);
          if (UI.onSave) UI.onSave();
          render();
        });
        wrap.appendChild(mineBtn);
      } else {
        var heavyWarn = node && node.enemy && node.enemy.intent === 'heavy' && !node.enemy.stun;
        var acts = h('div', { class: 'cv-acts' });
        var bAtk = h('button', { type: 'button', class: 'cv-act atk pressable', id: 'cv-act-atk' }, [
          svgEl('sword', 'cv-act-ico', 24),
          h('span', { text: '공격' })
        ]);
        bAtk.addEventListener('click', function () {
          var r = C.actAttack(S, run);
          triggerFx(r);
          if (UI.onSave) UI.onSave();
          render();
        });

        var bGrd = h('button', { type: 'button', class: 'cv-act grd pressable' + (heavyWarn ? ' pulse' : ''), id: 'cv-act-grd' }, [
          svgEl('shield', 'cv-act-ico', 24),
          h('span', { text: heavyWarn ? '패링!' : '막기' })
        ]);
        bGrd.addEventListener('click', function () {
          var r = C.actGuard(S, run);
          triggerFx(r);
          if (UI.onSave) UI.onSave();
          render();
        });

        var bSkl = h('button', { type: 'button', class: 'cv-act skl pressable' + (run.sp >= 100 ? ' ready' : ''), id: 'cv-act-skl' }, [
          svgEl('star', 'cv-act-ico', 24),
          h('span', { text: '필살' })
        ]);
        if (run.sp < 100) bSkl.disabled = true;
        bSkl.addEventListener('click', function () {
          var r = C.actSkill(S, run);
          triggerFx(r);
          if (UI.onSave) UI.onSave();
          render();
        });

        var bestFood = st.foods.sea_pie ? 'sea_pie' : (st.foods.spring_water ? 'spring_water' : (st.foods.guard_tonic ? 'guard_tonic' : (st.foods.power_tonic ? 'power_tonic' : null)));
        var fCnt = bestFood ? (st.foods[bestFood] | 0) : 0;
        var bHeal = h('button', { type: 'button', class: 'cv-act heal pressable', id: 'cv-act-heal' }, [
          svgEl('potion', 'cv-act-ico', 24),
          h('span', { text: fCnt ? '회복 ×' + fCnt : '회복 0' })
        ]);
        if (!bestFood || run.hp >= run.maxHp) bHeal.disabled = true;
        bHeal.addEventListener('click', function () {
          var r = C.actUseFood(S, run, bestFood);
          triggerFx(r);
          if (UI.onSave) UI.onSave();
          render();
        });

        acts.appendChild(bAtk); acts.appendChild(bGrd); acts.appendChild(bSkl); acts.appendChild(bHeal);
        wrap.appendChild(acts);
      }
    } else if (run.status === 'floor_clear') {
      var clr = h('div', { class: 'cv-clear-row' });
      if (run.floor < C.MAX_FLOOR) {
        var bNext = h('button', { type: 'button', class: 'btn primary pressable', id: 'cv-next-fl' }, [
          svgEl('sword', 'cv-i', 16),
          h('span', { text: (run.floor + 1) + 'F 내려가기' })
        ]);
        bNext.addEventListener('click', function () {
          C.nextFloor(S, run);
          if (UI.onSave) UI.onSave();
          render();
        });
        clr.appendChild(bNext);
      }
      var bForge = h('button', { type: 'button', class: 'btn pressable' }, [
        svgEl('anvil', 'cv-i', 16),
        h('span', { text: '조합 · 강화' })
      ]);
      bForge.addEventListener('click', function () { UI.tab = 'forge'; render(); });
      clr.appendChild(bForge);
      wrap.appendChild(clr);
    } else {
      var retry = h('div', { class: 'cv-clear-row' });
      var bRe = h('button', { type: 'button', class: 'btn primary pressable' }, [
        svgEl('sword', 'cv-i', 16),
        h('span', { text: '다시 탐험' })
      ]);
      bRe.addEventListener('click', function () {
        UI.run = C.startRun(S, st.elevators[st.elevators.length - 1] || 1);
        render();
      });
      var bFg = h('button', { type: 'button', class: 'btn pressable' }, [
        svgEl('anvil', 'cv-i', 16),
        h('span', { text: '무기 강화' })
      ]);
      bFg.addEventListener('click', function () { UI.tab = 'forge'; render(); });
      retry.appendChild(bRe); retry.appendChild(bFg);
      wrap.appendChild(retry);
    }

    /* 하단 스탯 칩 (글자 없이 아이콘 + 숫자만) */
    var stats = h('div', { class: 'cv-stat-strip' }, [
      h('span', { class: 'cv-chip' }, [svgEl('crown', 'cv-i', 13), h('span', { text: 'Lv.' + hs.lv })]),
      h('span', { class: 'cv-chip' }, [svgEl('sword', 'cv-i', 13), h('span', { text: String(hs.atk) })]),
      h('span', { class: 'cv-chip' }, [svgEl('shield', 'cv-i', 13), h('span', { text: String(hs.def) })]),
      h('span', { class: 'cv-chip' }, [svgEl('star', 'cv-i', 13), h('span', { text: hs.luck + '%' })]),
      h('span', { class: 'cv-chip' }, [svgEl('shell', 'cv-i', 13), h('span', { text: String((S && S.user && S.user.shells) || 0) })])
    ]);
    wrap.appendChild(stats);

    drawArena();
    startAnim();
  }

  /* ── 탭 2: 핀과 해골들식 2슬롯 조합 · 직접 장비 강화대 ── */
  function renderForgeTab(wrap, S) {
    var C = window.CAVE, st = C.state(S), hs = C.heroStats(S);

    /* 장착 중인 3슬롯 요약 (검 · 방패 · 부적) */
    var eqBar = h('div', { class: 'cv-eq-bar' });
    [['weapon', hs.weapon, 'sword'], ['shield', hs.shield, 'shield'], ['charm', hs.charm, 'star']].forEach(function (row) {
      var g = row[1];
      var card = h('div', { class: 'cv-eq-slot' + (g ? '' : ' empty') }, [
        g ? itemIcon('gear', g.id, 28) : svgEl(row[2], 'cv-i dim', 22),
        h('span', { class: 'cv-eq-nm', text: g ? (g.name + (g.lv ? ' +' + g.lv : '')) : '빈 칸' })
      ]);
      if (g) {
        card.addEventListener('click', function () { pickForgeSlot({ kind: 'gear', id: g.id }); });
      }
      eqBar.appendChild(card);
    });
    wrap.appendChild(eqBar);

    /* 핀과 해골들 2슬롯 믹싱 벤치: [A] + [B] → [결과] */
    var bench = h('div', { class: 'cv-bench' });
    function mkSlotBox(ref, which) {
      var b = h('button', { type: 'button', class: 'cv-slot-box pressable' + (ref ? ' filled' : '') });
      if (ref) {
        b.appendChild(itemIcon(ref.kind, ref.id, 30));
        var nm = ref.kind === 'gear' ? C.GEAR[ref.id].name : (ref.kind === 'food' ? C.FOODS[ref.id].name : C.MATERIALS[ref.id].name);
        b.appendChild(h('span', { class: 'cv-slot-nm', text: nm }));
        b.addEventListener('click', function () {
          if (which === 'a') UI.slotA = null; else UI.slotB = null;
          render();
        });
      } else {
        b.appendChild(h('span', { class: 'cv-slot-ph', text: which === 'a' ? '슬롯 1' : '슬롯 2' }));
      }
      return b;
    }

    var prev = C.previewMix(S, UI.slotA, UI.slotB);
    var resBox = h('div', { class: 'cv-slot-box res' + (prev.ok ? ' ok' : '') });
    if (prev.ok) {
      if (prev.mode === 'recipe') {
        resBox.appendChild(itemIcon(prev.outKind, prev.outId, 30));
        resBox.appendChild(h('span', { class: 'cv-slot-nm', text: prev.name }));
      } else {
        resBox.appendChild(itemIcon('gear', prev.gearId, 30));
        resBox.appendChild(h('span', { class: 'cv-slot-nm', text: prev.name }));
        resBox.appendChild(h('span', { class: 'cv-slot-sub', text: prev.stat.toUpperCase() + ' +' + prev.val }));
      }
    } else {
      resBox.appendChild(h('span', { class: 'cv-slot-ph', text: '?' }));
    }

    var mixBtn = h('button', { type: 'button', class: 'btn primary pressable cv-mix-go', id: 'cv-mix-go' }, [
      svgEl('anvil', 'cv-i', 16),
      h('span', { text: prev.ok && prev.mode === 'infuse' ? '강화' : '조합' })
    ]);
    if (!prev.ok) mixBtn.disabled = true;
    mixBtn.addEventListener('click', function () {
      var r = C.mix(S, UI.slotA, UI.slotB);
      if (r && r.ok) {
        if (r.mode === 'recipe') { UI.slotA = null; UI.slotB = null; }
        else { UI.slotB = null; }
        if (UI.onSave) UI.onSave();
        if (UI.onToast) UI.onToast(r.name + (r.mode === 'infuse' ? ' 강화 완료' : ' 완성'));
        render();
      }
    });

    bench.appendChild(mkSlotBox(UI.slotA, 'a'));
    bench.appendChild(h('span', { class: 'cv-op', text: '+' }));
    bench.appendChild(mkSlotBox(UI.slotB, 'b'));
    bench.appendChild(h('span', { class: 'cv-op', text: '=' }));
    bench.appendChild(resBox);
    wrap.appendChild(bench);
    wrap.appendChild(mixBtn);

    /* 텃밭 작물 → 바닷가 파이 1탭 변환 (마을 농사와 자연 연결) */
    if (window.GARDEN && typeof GARDEN.pantry === 'function') {
      var crops = GARDEN.pantry(S);
      var cropTotal = crops.reduce(function (acc, it) { return acc + (it.n | 0); }, 0);
      if (cropTotal > 0) {
        var pieBtn = h('button', { type: 'button', class: 'btn sm pressable cv-pie-btn' }, [
          itemIcon('food', 'sea_pie', 18),
          h('span', { text: '텃밭 작물 → 바닷가 파이 (보유 ' + cropTotal + ')' })
        ]);
        pieBtn.addEventListener('click', function () {
          var r = C.bakeCropPie(S, GARDEN);
          if (r && r.ok) {
            if (UI.onSave) UI.onSave();
            if (UI.onToast) UI.onToast('바닷가 파이 +1 (HP +90)');
            render();
          }
        });
        wrap.appendChild(pieBtn);
      }
    }

    /* 보유 아이콘 그리드 (장비 · 재료 · 음식/물약) */
    var grid = h('div', { class: 'cv-inv-grid' });
    Object.keys(st.owned).forEach(function (gid) {
      var gs = C.gearStats(S, gid);
      if (!gs) return;
      var eq = st.equip[gs.slot] === gid;
      var sel = (UI.slotA && UI.slotA.kind === 'gear' && UI.slotA.id === gid) || (UI.slotB && UI.slotB.kind === 'gear' && UI.slotB.id === gid);
      var tile = h('button', { type: 'button', class: 'cv-tile gear pressable' + (eq ? ' eq' : '') + (sel ? ' sel' : '') }, [
        itemIcon('gear', gid, 28),
        h('span', { class: 'cv-t-nm', text: gs.name }),
        h('span', { class: 'cv-t-b', text: gs.lv ? '+' + gs.lv : (eq ? 'E' : '') })
      ]);
      tile.addEventListener('click', function () {
        if (!eq && !UI.slotA) { C.equip(S, gid); if (UI.onSave) UI.onSave(); }
        pickForgeSlot({ kind: 'gear', id: gid });
      });
      grid.appendChild(tile);
    });

    Object.keys(C.MATERIALS).forEach(function (mid) {
      var cnt = st.mats[mid] | 0;
      if (cnt <= 0) return;
      var sel = (UI.slotA && UI.slotA.kind === 'mat' && UI.slotA.id === mid) || (UI.slotB && UI.slotB.kind === 'mat' && UI.slotB.id === mid);
      var tile = h('button', { type: 'button', class: 'cv-tile mat pressable' + (sel ? ' sel' : '') }, [
        itemIcon('mat', mid, 26),
        h('span', { class: 'cv-t-nm', text: C.MATERIALS[mid].name }),
        h('span', { class: 'cv-t-b', text: '×' + cnt })
      ]);
      tile.addEventListener('click', function () { pickForgeSlot({ kind: 'mat', id: mid }); });
      grid.appendChild(tile);
    });

    Object.keys(C.FOODS).forEach(function (fid) {
      var cnt = st.foods[fid] | 0;
      if (cnt <= 0) return;
      var sel = (UI.slotA && UI.slotA.kind === 'food' && UI.slotA.id === fid) || (UI.slotB && UI.slotB.kind === 'food' && UI.slotB.id === fid);
      var tile = h('button', { type: 'button', class: 'cv-tile food pressable' + (sel ? ' sel' : '') }, [
        itemIcon('food', fid, 26),
        h('span', { class: 'cv-t-nm', text: C.FOODS[fid].name }),
        h('span', { class: 'cv-t-b', text: '×' + cnt })
      ]);
      tile.addEventListener('click', function () { pickForgeSlot({ kind: 'food', id: fid }); });
      grid.appendChild(tile);
    });
    wrap.appendChild(grid);
  }

  function pickForgeSlot(ref) {
    if (!UI.slotA) UI.slotA = ref;
    else if (!UI.slotB) UI.slotB = ref;
    else { UI.slotA = UI.slotB; UI.slotB = ref; }
    render();
  }

  /* ── 탭 3: 핀과 해골들식 시각 조합 도감 ── */
  function renderBookTab(wrap, S) {
    var C = window.CAVE, st = C.state(S);
    var list = h('div', { class: 'cv-book-grid' });
    C.RECIPES.forEach(function (r) {
      var known = st.recipes.indexOf(r.id) >= 0;
      var kA = C.MATERIALS[r.a] ? 'mat' : 'food';
      var kB = C.MATERIALS[r.b] ? 'mat' : 'food';
      var out = r.outKind === 'gear' ? C.GEAR[r.outId] : C.FOODS[r.outId];
      var row = h('button', { type: 'button', class: 'cv-rec-card pressable' + (known ? ' known' : '') }, [
        itemIcon(kA, r.a, 24),
        h('span', { class: 'cv-op sm', text: '+' }),
        itemIcon(kB, r.b, 24),
        h('span', { class: 'cv-op sm', text: '=' }),
        known ? itemIcon(r.outKind, r.outId, 26) : h('span', { class: 'cv-unk', text: '?' }),
        h('span', { class: 'cv-rec-nm', text: known && out ? out.name : '미발견' })
      ]);
      row.addEventListener('click', function () {
        UI.slotA = { kind: kA, id: r.a };
        UI.slotB = { kind: kB, id: r.b };
        UI.tab = 'forge';
        render();
      });
      list.appendChild(row);
    });
    wrap.appendChild(list);
  }

  function render() {
    var body = document.getElementById('cave-body');
    if (!body || !window.CAVE || !UI.getState) return;
    var S = UI.getState();
    var frag = document.createDocumentFragment();

    /* 상단 3탭 (아이콘 + 짧은 2글자) */
    var tabs = h('div', { class: 'cv-tabs', role: 'tablist' });
    [['play', 'sword', '탐험'], ['forge', 'anvil', '조합'], ['book', 'book', '도감']].forEach(function (t) {
      var b = h('button', {
        type: 'button',
        class: 'cv-tab pressable' + (UI.tab === t[0] ? ' on' : ''),
        role: 'tab',
        'aria-selected': UI.tab === t[0] ? 'true' : 'false'
      }, [svgEl(t[1], 'cv-i', 16), h('span', { text: t[2] })]);
      b.addEventListener('click', function () { UI.tab = t[0]; render(); });
      tabs.appendChild(b);
    });
    frag.appendChild(tabs);

    var panel = h('div', { class: 'cv-panel' });
    if (UI.tab === 'play') renderPlayTab(panel, S);
    else if (UI.tab === 'forge') renderForgeTab(panel, S);
    else renderBookTab(panel, S);
    frag.appendChild(panel);

    body.textContent = '';
    body.appendChild(frag);
  }

  function open(opts) {
    if (opts) {
      if (opts.getState) UI.getState = opts.getState;
      if (opts.onSave) UI.onSave = opts.onSave;
      if (opts.onToast) UI.onToast = opts.onToast;
      if (opts.tab) UI.tab = opts.tab;
    }
    var sh = document.getElementById('cave-sheet');
    if (!sh) return false;
    render();
    return true;
  }

  function close() {
    if (UI.raf) { cancelAnimationFrame(UI.raf); UI.raf = 0; }
    if (UI.run && UI.run.status === 'active' && UI.getState && window.CAVE) {
      CAVE.retreat(UI.getState(), UI.run);
      UI.run = null;
      if (UI.onSave) UI.onSave();
    }
  }

  return {
    svg: svgEl,
    itemIcon: itemIcon,
    open: open,
    close: close,
    render: render
  };
})();
