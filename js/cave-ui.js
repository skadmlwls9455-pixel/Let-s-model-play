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
    lamp:    '<rect x="6.5" y="7" width="9" height="9.5" rx="2.5" fill="#fae290" stroke="#4a2e16" stroke-width="1.5"/><path d="M5.5 7H16.5M6.5 16.5H15.5M11 4V7" stroke="#4a2e16" stroke-width="1.6" stroke-linecap="round"/><circle cx="11" cy="11.8" r="2.2" fill="#fff8d6"/>',
    card:    '<rect x="5" y="3.5" width="12" height="15" rx="2" fill="#fff4d8" stroke="#4a2e16" stroke-width="1.5"/><rect x="7" y="5.5" width="8" height="7" rx="1" fill="#82cfe0" stroke="#2d5564" stroke-width="1.2"/><path d="M11 7.2L11.8 8.8L13.5 9L12.2 10.1L12.5 11.8L11 10.9L9.5 11.8L9.8 10.1L8.5 9L10.2 8.8Z" fill="#f8d264"/><path d="M7.5 15H14.5" stroke="#6c4628" stroke-width="1.5" stroke-linecap="round"/>',
    album:   '<rect x="3.5" y="5" width="15" height="12" rx="1.8" fill="#f8ecd2" stroke="#4a2e1a" stroke-width="1.5"/><path d="M5.5 14.5l3.5-3.5 3 2.5 2.5-1.8 2 2.8" fill="none" stroke="#c87852" stroke-width="1.4" stroke-linejoin="round"/><circle cx="14.5" cy="8.5" r="1.2" fill="#e8b24c"/>',
    skull:   '<path d="M5.5 10.5C5.5 6.6 8 4.2 11 4.2C14 4.2 16.5 6.6 16.5 10.5C16.5 12.6 15.5 14 14.5 14.6V17H7.5V14.6C6.5 14 5.5 12.6 5.5 10.5Z" fill="#f4ead6" stroke="#3b281c" stroke-width="1.5"/><circle cx="8.8" cy="10.4" r="1.4" fill="#3b281c"/><circle cx="13.2" cy="10.4" r="1.4" fill="#3b281c"/>',
    crown:   '<path d="M3.5 16L5 7.5L9 11L11 5.5L13 11L17 7.5L18.5 16H3.5Z" fill="#f4c44e" stroke="#5a3812" stroke-width="1.5" stroke-linejoin="round"/>',
    flame:   '<path d="M11.5 3.2C14.8 6.4 16.5 9.2 16.5 12.4C16.5 15.6 14 18.2 11 18.2C8 18.2 5.5 15.8 5.5 12.6C5.5 10.2 6.8 8.2 8.2 6.8C8.3 8.4 9.1 9.4 10 9.4C10 6.8 10.4 4.8 11.5 3.2Z" fill="#ec6e48" stroke="#622012" stroke-width="1.5" stroke-linejoin="round"/>',
    lock:    '<rect x="5" y="10" width="12" height="8.5" rx="2" fill="#9a8b7a" stroke="#3b281c" stroke-width="1.5"/><path d="M7.5 10V7.5C7.5 5.4 9 4 11 4C13 4 14.5 5.4 14.5 7.5V10" fill="none" stroke="#3b281c" stroke-width="1.6"/>',
    ladder:  '<path d="M7 3V19M15 3V19" stroke="#8b5a34" stroke-width="2.2" stroke-linecap="round"/><path d="M7 6.5H15M7 10.5H15M7 14.5H15" stroke="#e0b47a" stroke-width="1.9" stroke-linecap="round"/><path d="M7 3V19M15 3V19" stroke="#3b2618" stroke-width=".6" stroke-linecap="round" opacity=".6"/>'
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

  function compAvatarSvg(comp, sz) {
    var s = document.createElementNS(SVG_NS, 'svg');
    s.setAttribute('viewBox', '0 0 28 28');
    s.setAttribute('width', String(sz || 28));
    s.setAttribute('height', String(sz || 28));
    s.setAttribute('aria-hidden', 'true');
    var col = (comp && comp.color) || '#e8463c';
    var acc = (comp && comp.accent) || '#f6c28c';
    s.innerHTML = '<circle cx="14" cy="13" r="9" fill="' + col + '" stroke="#3b2214" stroke-width="1.7"/>'
      + '<ellipse cx="10" cy="8.5" rx="3.2" ry="1.8" transform="rotate(-24 10 8.5)" fill="' + acc + '" opacity="0.85"/>'
      + '<path d="M7.5 19.5C7 22.5 9.5 23.5 10.5 20.5M12.5 20.5C12.5 23.8 15.5 23.8 15.5 20.5M17.5 20.5C18.5 23.5 21 22.5 20.5 19.5" fill="none" stroke="' + col + '" stroke-width="2.6" stroke-linecap="round"/>'
      + '<circle cx="11" cy="13.5" r="2" fill="#fff8ea"/><circle cx="17" cy="13.5" r="2" fill="#fff8ea"/>'
      + '<circle cx="11.2" cy="13.7" r="1.1" fill="#241612"/><circle cx="17.2" cy="13.7" r="1.1" fill="#241612"/>';
    return s;
  }

  /* 개별 동굴 재료·장비·음식·다락 소품별 직관적 색상 아이콘 배지 SVG */
  function itemIcon(kind, id, sz) {
    var C = window.CAVE;
    var s = document.createElementNS(SVG_NS, 'svg');
    s.setAttribute('viewBox', '0 0 28 28');
    s.setAttribute('width', String(sz || 28));
    s.setAttribute('height', String(sz || 28));
    s.setAttribute('aria-hidden', 'true');
    var obj = kind === 'gear' ? (C && C.GEAR[id]) : (kind === 'food' ? (C && C.FOODS[id]) : (kind === 'curio' ? (C && C.CURIOS && C.CURIOS[id]) : (C && C.MATERIALS[id])));
    var col = (obj && obj.color) || '#d8c4a0';
    var acc = (obj && obj.accent) || '#fff4dc';
    var body = '';
    if (kind === 'curio' && obj) {
      if (id === 'coral_orgel') {
        body = '<rect x="6" y="15" width="16" height="8" rx="2" fill="#b47848" stroke="#3b2214" stroke-width="1.6"/>'
          + '<path d="M14 15V7M14 11L9 7.5M14 10.5L19 7" stroke="' + col + '" stroke-width="3.2" stroke-linecap="round"/>'
          + '<circle cx="22.5" cy="19" r="2" fill="' + acc + '" stroke="#3b2214" stroke-width="1.2"/>';
      } else if (id === 'star_lantern') {
        body = '<path d="M8 13C8 8.5 20 8.5 20 13V19H8V13Z" fill="' + col + '" stroke="#284252" stroke-width="1.6"/>'
          + '<circle cx="14" cy="13.5" r="3" fill="' + acc + '"/>'
          + '<path d="M14 5V9M10 19V23M14 19V23.5M18 19V23" stroke="#64b8d0" stroke-width="1.6" stroke-linecap="round"/>';
      } else {
        body = '<path d="M9 7H19L21 13V22H7V13L9 7Z" fill="#d8f2f4" stroke="#2c4a46" stroke-width="1.6" stroke-linejoin="round"/>'
          + '<path d="M14 18L11 11L17 12Z" fill="' + col + '"/>'
          + '<path d="M14 10L17 15L14 20L11 15Z" fill="' + acc + '" stroke="#285848" stroke-width="1.2"/>';
      }
    } else if (kind === 'gear' && obj) {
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
    onOpenDrawer: null,
    onCloseDrawer: null,
    onExit: null,
    inWorld: false,
    hudOpen: false,
    tab: 'play',   /* 'play' | 'ally' | 'forge' | 'book' */
    run: null,
    slotA: null,
    slotB: null,
    fx: { shake: 0, heroLunge: 0, compCast: 0, enemyHit: 0, heroHit: 0, floats: [], t: 0 },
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
    var fh = document.getElementById('ch-floats');
    if (fh) {
      var sp = h('span', { class: 'ch-float', style: 'color:' + (col || '#fff4d4'), text: String(txt) });
      fh.appendChild(sp);
      setTimeout(function () { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 980);
    }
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

    /* 좌측 동료 (문어 또는 8인 이웃 카드 동행!) */
    var compId = run.companion || (S && S.user && S.user.cave && S.user.cave.companion) || 'octopus';
    var compTpl = (C.COMPANIONS && C.COMPANIONS[compId]) || { color: '#e8463c', accent: '#f6c28c' };
    var compCol = (compId === 'octopus' && S && S.octopus && S.octopus.color) ? S.octopus.color : compTpl.color;
    var cx = 34 + UI.fx.compCast * 14;
    var cy = 109 + Math.sin(t * 4.2 + 1.2) * 2.8 - UI.fx.compCast * 10;
    g.save();
    g.translate(cx, cy);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.beginPath(); g.ellipse(0, 21, 14, 4.5, 0, 0, Math.PI * 2); g.fill();
    if (UI.fx.compCast > 0.05) {
      g.strokeStyle = 'rgba(255, 232, 130, ' + (UI.fx.compCast * 0.85).toFixed(2) + ')';
      g.lineWidth = 2.4;
      g.beginPath(); g.arc(0, 0, 17 + (1 - UI.fx.compCast) * 10, 0, Math.PI * 2); g.stroke();
    }
    g.fillStyle = compCol;
    g.strokeStyle = '#261812'; g.lineWidth = 1.5;
    [-7, 0, 7].forEach(function (tx) {
      g.beginPath();
      g.moveTo(tx - 2.5, 9);
      g.quadraticCurveTo(tx + Math.sin(t * 6 + tx) * 2.5, 16, tx, 19);
      g.quadraticCurveTo(tx + 3, 16, tx + 2.5, 9);
      g.closePath(); g.fill(); g.stroke();
    });
    g.beginPath(); g.arc(0, 0, 12.5, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = compTpl.accent;
    g.globalAlpha = 0.72;
    g.beginPath(); g.ellipse(-4.5, -5.5, 3.6, 2, -0.4, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
    g.fillStyle = '#fff8ea';
    g.beginPath(); g.arc(-3.5, 1, 2.5, 0, Math.PI * 2); g.arc(4.5, 1, 2.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#241816';
    g.beginPath(); g.arc(-3, 1.3, 1.35, 0, Math.PI * 2); g.arc(5, 1.3, 1.35, 0, Math.PI * 2); g.fill();
    g.restore();

    /* 좌측 플레이어(모험가 + 장착 검·방패 반영!) */
    var hx = 86 + UI.fx.heroLunge * 44;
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
      var icTxt = intent === 'heavy' ? '!!' : (intent === 'guard' ? 'DEF' : (intent === 'stun' ? 'ZZ' : 'WAVE'));
      g.fillText(icTxt, 0, iy - 1);
      g.restore();
    }

    /* 공명·합 맞춤·회복 팝업 숫자 */
    UI.fx.floats = UI.fx.floats.filter(function (f) { return f.life > 0; });
    UI.fx.floats.forEach(function (f) {
      g.save();
      g.globalAlpha = Math.max(0, Math.min(1, f.life * 1.4));
      g.font = '800 14px Pretendard, sans-serif';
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

  function syncScene3D(act, opts) {
    var sc = window.APP && window.APP.scene;
    var S = UI.getState ? UI.getState() : null;
    var C = window.CAVE;
    if (!sc || !S || !C) return;
    var st = C.state(S);
    var comps = C.companionList ? C.companionList(S) : [];
    var cid = (UI.run && UI.run.companion) || st.companion;
    var curComp = comps.filter(function (x) { return x.id === cid; })[0] || comps[0] || null;
    var node = UI.run ? C.curNode(UI.run) : null;
    var activeRun = !!(UI.run && UI.run.status === 'active');
    var kind = UI.tab === 'forge' ? 'forge' : (!activeRun || !node ? 'portal' : (node.kind === 'mine' ? 'crystal' : (node.kind === 'boss' ? 'boss' : 'enemy')));
    if (typeof sc.setCaveScene === 'function') {
      sc.setCaveScene(Object.assign({
        open: true,
        tab: UI.tab,
        floor: UI.run ? UI.run.floor : 1,
        active: activeRun,
        kind: kind,
        hp: node && node.enemy ? node.enemy.hp : 0,
        maxHp: node && node.enemy ? node.enemy.maxHp : 0,
        allyId: curComp ? curComp.id : '',
        allyColor: curComp ? curComp.color : '#e86a4c',
        allyHat: curComp ? (curComp.hat || 'none') : 'none',
        allyBody: curComp ? (curComp.body || 'basic') : 'basic',
        allyName: curComp ? curComp.name : ''
      }, opts || {}));
    }
    if (UI.mineMode) return;   /* 실시간 광산: 주인공은 플레이어가 직접 걷는다 */
    var inCave = sc.inRoom && sc.inRoom() === 'cave';
    if (opts && opts.walk && inCave) {
      if (UI.tab === 'forge') {
        if (sc.playerWalkTo) sc.playerWalkTo(-0.85, 0.45, Math.atan2(-0.80, 0));
        if (sc.roomFocus) sc.roomFocus(-1.3, 0.2, 0.55);
      } else if (UI.tab === 'play') {
        if (sc.playerWalkTo) sc.playerWalkTo(0.45, -0.35, Math.atan2(0.50, -0.60));
        if (sc.roomFocus) sc.roomFocus(0.2, -0.4, 0.55);
      }
    }
    if (act && typeof sc.setPlayerAction === 'function') {
      var nextIdle = (UI.tab === 'play' && activeRun && node && node.kind !== 'mine') ? 'sword_idle' : null;
      var yaw = UI.tab === 'forge' ? Math.atan2(-0.80, 0) : Math.atan2(0.50, -0.60);
      sc.setPlayerAction(act, { next: nextIdle, face: yaw });
    }
  }

  function animLoop() {
    if (!UI.canvas || !document.getElementById('cave-sheet') || !document.getElementById('cave-sheet').open) {
      UI.raf = 0; return;
    }
    UI.fx.t += 0.04;
    UI.fx.shake *= 0.84; if (UI.fx.shake < 0.04) UI.fx.shake = 0;
    UI.fx.heroLunge *= 0.80; if (UI.fx.heroLunge < 0.02) UI.fx.heroLunge = 0;
    UI.fx.compCast *= 0.84; if (UI.fx.compCast < 0.02) UI.fx.compCast = 0;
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
      addFloat((res.crit ? '공명 -' : '-') + res.dmg, 214, 76, res.crit ? '#ffe26a' : '#fff6e4');
      if (res.heal > 0) addFloat('+' + res.heal, 78, 62, '#8cf0a8');
      if (res.killed) addFloat('등불 깨어남!', 214, 52, '#fde896');
      syncScene3D(res.type === 'skill' ? 'skill_slam' : 'sword_slash', { hitT: 1, atkT: res.enemyDmg > 0 ? 1 : 0 });
    } else if (res.type === 'guard') {
      if (res.parried) {
        UI.fx.shake = 0.85;
        addFloat('합 맞춤!', 155, 58, '#8ef4e0');
        if (res.dmg > 0) addFloat('-' + res.dmg, 214, 82, '#9ce8ff');
      } else {
        addFloat('방어', 78, 62, '#b8dcff');
      }
      syncScene3D('shield', { hitT: res.parried ? 1 : 0, atkT: res.enemyDmg > 0 ? 1 : 0 });
    } else if (res.type === 'companion') {
      UI.fx.compCast = 1.0;
      UI.fx.shake = 0.45;
      addFloat(res.cardName || '동료 응원!', 48, 68, '#ffe694');
      if (res.dmg > 0) {
        UI.fx.enemyHit = 0.9;
        addFloat('-' + res.dmg, 214, 76, '#ffe26a');
      }
      if (res.heal > 0) addFloat('+' + res.heal, 84, 58, '#8cf0a8');
      if (res.stunned) addFloat('잠잠!', 214, 54, '#a6e8ff');
      if (res.bonusMat && window.CAVE && CAVE.MATERIALS[res.bonusMat]) {
        addFloat('+' + CAVE.MATERIALS[res.bonusMat].name, 140, 44, '#96f2e8');
      }
      if (res.killed) addFloat('등불 깨어남!', 214, 38, '#fde896');
      syncScene3D('companion', { allyFxT: 1, hitT: res.dmg > 0 ? 1 : 0, atkT: res.enemyDmg > 0 ? 1 : 0 });
    } else if (res.type === 'food') {
      addFloat('+' + res.heal, 78, 62, '#8cf0a8');
      syncScene3D('heal_sip', { atkT: res.enemyDmg > 0 ? 1 : 0 });
    } else if (res.type === 'mine') {
      UI.fx.heroLunge = 0.7;
      UI.fx.enemyHit = 0.8;
      UI.fx.shake = res.cracked ? 0.8 : 0.35;
      addFloat(res.cracked ? '+' + res.drops.length : '채굴', 214, 74, '#96f2e8');
      syncScene3D('pick_mine', { mineT: 1 });
    }
    if (res.enemyDmg > 0) {
      UI.fx.heroHit = 1.0;
      UI.fx.shake = Math.max(UI.fx.shake, 0.55);
      addFloat('-' + res.enemyDmg, 78, 82, '#ff8e7c');
    }
  }

  /* ── 탭 1: 탐험(수호 인형 대련 · 광맥 채굴 · 동료 카드 · 엘리베이터) 렌더 ── */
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
        var ndE = C.curNode(UI.run);
        syncScene3D(ndE && ndE.kind !== 'mine' ? 'sword_idle' : null, { walk: true });
      });
      elev.appendChild(b);
    });
    top.appendChild(elev);

    /* 현재 층 + 3노드 시각 지도 */
    var nodesBar = h('div', { class: 'cv-nodes', 'aria-label': run.floor + '층 진행' });
    nodesBar.appendChild(h('span', { class: 'cv-fl-tag', text: run.floor + 'F' }));
    run.nodes.forEach(function (nd, idx) {
      var ic = nd.kind === 'mine' ? 'pick' : (nd.kind === 'boss' ? 'crown' : 'lamp');
      var cls = 'cv-nd' + (nd.done ? ' done' : '') + (idx === run.nodeIdx && run.status === 'active' ? ' cur' : '');
      nodesBar.appendChild(h('span', { class: cls }, [svgEl(ic, 'cv-i', 14)]));
    });
    top.appendChild(nodesBar);
    wrap.appendChild(top);

    /* 동행 중인 동료 상태 띠 */
    var comps = C.companionList ? C.companionList(S) : [];
    var curComp = comps.filter(function (x) { return x.id === (run.companion || st.companion); })[0] || comps[0];
    if (curComp) {
      var cbar = h('div', { class: 'cv-comp-strip' }, [
        compAvatarSvg(curComp, 22),
        h('span', { class: 'cv-comp-who', text: curComp.name + ' · ' + curComp.cardName }),
        h('span', { class: 'cv-comp-lv', text: '유대 Lv.' + curComp.bond }),
        h('button', { type: 'button', class: 'cv-comp-sw pressable', id: 'cv-comp-switch', text: '교체' })
      ]);
      cbar.querySelector('#cv-comp-switch').addEventListener('click', function () { UI.tab = 'ally'; render(); });
      wrap.appendChild(cbar);
    }

    /* 절차적 애니메이션 대련/광맥 캔버스 */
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

    /* 시각 게이지 바 (체력 · 공명 · 수호 인형) */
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
      enemyCol.appendChild(h('div', { class: 'cv-en-name', text: run.status === 'floor_clear' ? run.floor + 'F 등불 점화' : '귀환 준비' }));
    }
    bars.appendChild(enemyCol);
    wrap.appendChild(bars);

    /* 액션 영역 (비폭력 수호 인형 대련 4버튼 + 동료 카드 버튼) */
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
          h('span', { text: '울림' })
        ]);
        bAtk.addEventListener('click', function () {
          var r = C.actAttack(S, run);
          triggerFx(r);
          if (UI.onSave) UI.onSave();
          render();
        });

        var bGrd = h('button', { type: 'button', class: 'cv-act grd pressable' + (heavyWarn ? ' pulse' : ''), id: 'cv-act-grd' }, [
          svgEl('shield', 'cv-act-ico', 24),
          h('span', { text: heavyWarn ? '합 맞춤!' : '막기' })
        ]);
        bGrd.addEventListener('click', function () {
          var r = C.actGuard(S, run);
          triggerFx(r);
          if (UI.onSave) UI.onSave();
          render();
        });

        var bSkl = h('button', { type: 'button', class: 'cv-act skl pressable' + (run.sp >= 100 ? ' ready' : ''), id: 'cv-act-skl' }, [
          svgEl('lamp', 'cv-act-ico', 24),
          h('span', { text: '등불 공명' })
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

      /* 동료 카드 1회 발동 바 (문어 · 8인 이웃의 고유 도움 카드) */
      if (curComp && typeof C.actCompanion === 'function') {
        var cardLeft = run.cardUses | 0;
        var bComp = h('button', {
          type: 'button',
          class: 'cv-comp-btn pressable' + (cardLeft > 0 ? ' ready' : ''),
          id: 'cv-act-comp'
        }, [
          svgEl('card', 'cv-i', 20),
          h('span', { class: 'cv-comp-bt', text: curComp.name + ' · ' + curComp.cardName }),
          h('span', { class: 'cv-comp-bcnt', text: '×' + cardLeft })
        ]);
        if (cardLeft <= 0) bComp.disabled = true;
        bComp.addEventListener('click', function () {
          var r = C.actCompanion(S, run);
          triggerFx(r);
          if (UI.onSave) UI.onSave();
          if (UI.onToast && r) UI.onToast(r.compName + ' · ' + r.cardName + ' (유대 Lv.' + r.bond + ')');
          render();
        });
        wrap.appendChild(bComp);
      }
    } else if (run.status === 'floor_clear') {
      var clr = h('div', { class: 'cv-clear-row' });
      if (run.floor < C.MAX_FLOOR) {
        var bNext = h('button', { type: 'button', class: 'btn primary pressable', id: 'cv-next-fl' }, [
          svgEl('lamp', 'cv-i', 16),
          h('span', { text: (run.floor + 1) + 'F 내려가기' })
        ]);
        bNext.addEventListener('click', function () {
          C.nextFloor(S, run);
          if (UI.onSave) UI.onSave();
          render();
          var ndN = C.curNode(run);
          syncScene3D(ndN && ndN.kind !== 'mine' ? 'sword_idle' : null, { walk: true });
        });
        clr.appendChild(bNext);
      }
      var bForge = h('button', { type: 'button', class: 'btn pressable' }, [
        svgEl('anvil', 'cv-i', 16),
        h('span', { text: '조합 · 공방' })
      ]);
      bForge.addEventListener('click', function () { UI.tab = 'forge'; render(); syncScene3D(null, { walk: true }); });
      clr.appendChild(bForge);
      wrap.appendChild(clr);
    } else {
      var retry = h('div', { class: 'cv-clear-row' });
      var bRe = h('button', { type: 'button', class: 'btn primary pressable' }, [
        svgEl('lamp', 'cv-i', 16),
        h('span', { text: '다시 탐험' })
      ]);
      bRe.addEventListener('click', function () {
        UI.run = C.startRun(S, st.elevators[st.elevators.length - 1] || 1);
        render();
        var ndR = C.curNode(UI.run);
        syncScene3D(ndR && ndR.kind !== 'mine' ? 'sword_idle' : null, { walk: true });
      });
      var bFg = h('button', { type: 'button', class: 'btn pressable' }, [
        svgEl('anvil', 'cv-i', 16),
        h('span', { text: '무기 강화' })
      ]);
      bFg.addEventListener('click', function () { UI.tab = 'forge'; render(); syncScene3D(null, { walk: true }); });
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

  /* ── 탭 2: 문어 & 8인 이웃 동료 카드 선택 ── */
  function renderAllyTab(wrap, S) {
    var C = window.CAVE;
    var list = C.companionList ? C.companionList(S) : [];
    wrap.appendChild(h('p', { class: 'cv-ally-note', text: '다락 문어나 마을에서 인사한 이웃을 동료로 데려가면 고유 카드와 능력치 보너스를 보태 줘.' }));
    var grid = h('div', { class: 'cv-ally-list' });
    list.forEach(function (cp) {
      var stLine = [];
      if (cp.atk) stLine.push('공격 +' + cp.atk);
      if (cp.def) stLine.push('방어 +' + cp.def);
      if (cp.luck) stLine.push('행운 +' + cp.luck + '%');
      if (cp.hp) stLine.push('체력 +' + cp.hp);
      var card = h('div', { class: 'cv-ally-card' + (cp.selected ? ' on' : '') + (cp.unlocked ? '' : ' locked') }, [
        h('div', { class: 'cv-ally-top' }, [
          compAvatarSvg(cp, 32),
          h('div', { class: 'cv-ally-meta' }, [
            h('div', { class: 'cv-ally-name' }, [
              h('span', { text: cp.name }),
              h('small', { text: cp.role })
            ]),
            h('div', { class: 'cv-ally-stats', text: stLine.join(' · ') + (cp.unlocked ? ' · 유대 Lv.' + cp.bond : '') })
          ])
        ]),
        h('div', { class: 'cv-ally-skill' }, [
          svgEl('card', 'cv-i', 15),
          h('span', { class: 'cv-ally-sn', text: cp.cardName }),
          h('span', { class: 'cv-ally-sd', text: cp.desc })
        ])
      ]);
      if (cp.unlocked) {
        var btn = h('button', {
          type: 'button',
          class: 'btn sm pressable ' + (cp.selected ? 'primary' : ''),
          text: cp.selected ? '함께 가는 중' : '함께 가기'
        });
        if (cp.selected) btn.disabled = true;
        btn.addEventListener('click', function () {
          if (C.selectCompanion(S, cp.id)) {
            if (UI.run && UI.run.status === 'active') UI.run.companion = cp.id;
            if (UI.onSave) UI.onSave();
            if (UI.onToast) UI.onToast(cp.name + '와 동굴에 함께 가기');
            render();
            syncScene3D('companion', { allyFxT: 1 });
          }
        });
        card.appendChild(btn);
      } else {
        card.appendChild(h('span', { class: 'cv-ally-lock' }, [svgEl('lock', 'cv-i', 13), h('span', { text: '마을에서 첫 인사 후 해금' })]));
      }
      grid.appendChild(card);
    });
    wrap.appendChild(grid);
  }

  /* ── 탭 3: 핀과 해골들식 2슬롯 조합 · 직접 장비 강화대 · 다락방 바다 수정 공방 ── */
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
      if (prev.mode === 'recipe' || prev.mode === 'curio') {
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
        if (r.mode === 'recipe' || r.mode === 'curio') { UI.slotA = null; UI.slotB = null; }
        else { UI.slotB = null; }
        if (UI.onSave) UI.onSave();
        if (UI.onToast) UI.onToast(r.name + (r.mode === 'infuse' ? ' 강화 완료' : ' 완성'));
        render();
        syncScene3D('forge_hammer', { forgeT: 1, walk: true });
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
            syncScene3D('forge_hammer', { forgeT: 1, walk: true });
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

    /* 다락방 '바다 수정 공방' 소품 3종 & 문어의 관찰 일기 */
    if (C.CURIOS && C.CURIO_ORDER && typeof C.craftCurio === 'function') {
      var cSec = h('div', { class: 'cv-curio-sec' });
      cSec.appendChild(h('h3', { class: 'cv-curio-h', text: '다락방 바다 수정 공방 · 문어 관찰 소품' }));
      C.CURIO_ORDER.forEach(function (cid) {
        var cr = C.CURIOS[cid];
        var cnt = (st.curios && st.curios[cid]) | 0;
        var canMake = (st.mats[cr.a] | 0) >= 1 && (st.mats[cr.b] | 0) >= 1;
        var mA = C.MATERIALS[cr.a] ? C.MATERIALS[cr.a].name : cr.a;
        var mB = C.MATERIALS[cr.b] ? C.MATERIALS[cr.b].name : cr.b;
        var row = h('div', { class: 'cv-curio-card' + (cnt > 0 ? ' made' : '') }, [
          h('div', { class: 'cv-curio-top' }, [
            itemIcon('curio', cr.id, 30),
            h('div', { class: 'cv-curio-meta' }, [
              h('div', { class: 'cv-curio-ti', text: cr.name + (cnt > 0 ? ' · 보유 ' + cnt : '') }),
              h('div', { class: 'cv-curio-req', text: mA + ' 1 + ' + mB + ' 1' })
            ]),
            h('button', { type: 'button', class: 'btn sm pressable ' + (canMake ? 'primary' : ''), text: canMake ? '만들기' : '재료 부족' })
          ])
        ]);
        var mkBtn = row.querySelector('button');
        if (!canMake) mkBtn.disabled = true;
        mkBtn.addEventListener('click', function () {
          var r = C.craftCurio(S, cr.id);
          if (r && r.ok) {
            if (UI.onSave) UI.onSave();
            if (UI.onToast) UI.onToast(cr.name + ' 완성 · 다락방 문어가 다가와 살펴봐');
            render();
            syncScene3D('forge_hammer', { forgeT: 1, walk: true });
          }
        });
        if (cnt > 0) {
          row.appendChild(h('p', { class: 'cv-curio-note', text: '관찰 기록 · ' + cr.note }));
        }
        cSec.appendChild(row);
      });
      wrap.appendChild(cSec);
    }
  }

  function pickForgeSlot(ref) {
    if (!UI.slotA) UI.slotA = ref;
    else if (!UI.slotB) UI.slotB = ref;
    else { UI.slotA = UI.slotB; UI.slotB = ref; }
    render();
  }

  /* ── 탭 4: 핀과 해골들식 시각 조합 도감 ── */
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

  /* ── 스토리 진행 자동 포토앨범 (폴라로이드 캔버스 + 추억 다시보기) ── */
  function drawPolaroid(cv, snap, S) {
    if (!cv || !snap) return;
    var g = cv.getContext('2d');
    var W = 200, H = 132;
    cv.width = W * 2; cv.height = H * 2;
    g.save();
    g.scale(2, 2);

    var sc = snap.scene || 'attic';
    var skyTop = sc === 'cave' ? '#1e2c44' : (sc === 'walk' ? '#82b8e2' : (sc === 'curio' ? '#4a3832' : '#7cb8dc'));
    var skyBot = sc === 'cave' ? '#364d68' : (sc === 'walk' ? '#e8d8b0' : (sc === 'curio' ? '#7a5c46' : '#f2e8cc'));
    var gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, skyTop); gr.addColorStop(0.65, skyBot); gr.addColorStop(1, sc === 'cave' ? '#24202a' : '#d6b488');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);

    /* 배경 소품 */
    if (sc === 'attic' || sc === 'curio') {
      g.fillStyle = '#c89e72'; g.fillRect(0, 92, W, 40);
      g.fillStyle = '#a87d52'; g.fillRect(0, 92, W, 3);
      /* 창문 */
      g.fillStyle = '#a8d8f0'; g.fillRect(130, 18, 44, 48);
      g.strokeStyle = '#5a3a22'; g.lineWidth = 3; g.strokeRect(130, 18, 44, 48);
      g.beginPath(); g.moveTo(152, 18); g.lineTo(152, 66); g.moveTo(130, 42); g.lineTo(174, 42); g.stroke();
      /* 등불 */
      g.fillStyle = '#f8d264'; g.beginPath(); g.arc(46, 36, 12, 0, Math.PI * 2); g.fill();
    } else if (sc === 'cave') {
      g.fillStyle = '#62d0de';
      [[30, 26, 10], [170, 32, 14], [100, 22, 8]].forEach(function (c) {
        g.beginPath(); g.arc(c[0], c[1], c[2], 0, Math.PI * 2); g.fill();
      });
      g.fillStyle = '#332e3c'; g.fillRect(0, 94, W, 38);
    } else {
      /* 바닷가/마을 */
      g.fillStyle = '#6cb6d8'; g.fillRect(0, 68, W, 28);
      g.fillStyle = '#ecd8a8'; g.fillRect(0, 94, W, 38);
      g.fillStyle = '#fff8dc'; g.beginPath(); g.arc(160, 28, 13, 0, Math.PI * 2); g.fill();
    }

    /* 중심 문어/이웃 캐릭터 */
    var whoCol = snap.color || (S && S.octopus && S.octopus.color) || '#e8463c';
    g.save();
    g.translate(100, 82);
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.beginPath(); g.ellipse(0, 18, 22, 6, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = whoCol; g.strokeStyle = '#2c1812'; g.lineWidth = 2;
    [-10, 0, 10].forEach(function (tx) {
      g.beginPath(); g.arc(tx, 14, 5.5, 0, Math.PI * 2); g.fill(); g.stroke();
    });
    g.beginPath(); g.arc(0, 0, 19, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#fff8ea';
    g.beginPath(); g.arc(-6, 1, 3.6, 0, Math.PI * 2); g.arc(6, 1, 3.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#241612';
    g.beginPath(); g.arc(-5.2, 1.4, 2, 0, Math.PI * 2); g.arc(6.8, 1.4, 2, 0, Math.PI * 2); g.fill();
    g.restore();

    /* 오른쪽 하단 작은 별빛 마크 */
    g.fillStyle = '#ffe896';
    g.beginPath(); g.arc(178, 112, 4, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  function renderStoryPolaroids(host, S) {
    if (!host || !window.CAVE || typeof CAVE.storySnaps !== 'function') return;
    var snaps = CAVE.storySnaps(S);
    host.textContent = '';
    if (!snaps.length) return;

    var sec = h('div', { class: 'pa-story-box' });
    sec.appendChild(h('div', { class: 'pa-story-head' }, [
      svgEl('album', 'cv-i', 16),
      h('span', { class: 'pa-story-ti', text: '스토리 추억 사진첩 · ' + snaps.length + '장' })
    ]));

    var replayBox = h('div', { class: 'pa-replay', hidden: 'true' });
    var grid = h('div', { class: 'pa-story-grid' });

    function showReplay(sn) {
      replayBox.textContent = '';
      replayBox.hidden = false;
      var cv = h('canvas', { class: 'pa-replay-cv', width: '400', height: '264' });
      drawPolaroid(cv, sn, S);
      replayBox.appendChild(cv);
      replayBox.appendChild(h('div', { class: 'pa-replay-ti', text: sn.title }));
      replayBox.appendChild(h('div', { class: 'pa-replay-sub', text: (sn.day ? sn.day + ' · ' : '') + sn.sub }));
      (sn.lines || []).forEach(function (ln) {
        replayBox.appendChild(h('p', { class: 'pa-replay-ln', text: ln }));
      });
      var clsBtn = h('button', { type: 'button', class: 'btn sm pressable', text: '다시보기 닫기' });
      clsBtn.addEventListener('click', function () { replayBox.hidden = true; });
      replayBox.appendChild(clsBtn);
    }

    snaps.slice().reverse().forEach(function (sn) {
      var card = h('button', { type: 'button', class: 'pa-pol pressable' });
      var cv = h('canvas', { class: 'pa-pol-cv', width: '400', height: '264' });
      drawPolaroid(cv, sn, S);
      card.appendChild(cv);
      card.appendChild(h('span', { class: 'pa-pol-ti', text: sn.title }));
      card.appendChild(h('span', { class: 'pa-pol-sub', text: sn.day || sn.sub }));
      card.addEventListener('click', function () { showReplay(sn); });
      grid.appendChild(card);
    });

    sec.appendChild(replayBox);
    sec.appendChild(grid);
    host.appendChild(sec);
  }

  function render() {
    var body = document.getElementById('cave-body');
    if (!body || !window.CAVE || !UI.getState) return;
    var S = UI.getState();
    var frag = document.createDocumentFragment();

    /* 상단 4탭 (탐험 · 동료 · 조합 · 도감) */
    var tabs = h('div', { class: 'cv-tabs', role: 'tablist' });
    [['play', 'sword', '탐험'], ['ally', 'heart', '동료'], ['forge', 'anvil', '조합'], ['book', 'book', '도감']].forEach(function (t) {
      var b = h('button', {
        type: 'button',
        class: 'cv-tab pressable' + (UI.tab === t[0] ? ' on' : ''),
        role: 'tab',
        'aria-selected': UI.tab === t[0] ? 'true' : 'false'
      }, [svgEl(t[1], 'cv-i', 16), h('span', { text: t[2] })]);
      b.addEventListener('click', function () {
        UI.tab = t[0];
        if (UI.inWorld && UI.tab === 'play' && UI.onCloseDrawer) {
          UI.onCloseDrawer();
          renderHud();
          var ndPlay = UI.run && window.CAVE ? CAVE.curNode(UI.run) : null;
          syncScene3D(UI.run && UI.run.status === 'active' && ndPlay && ndPlay.kind !== 'mine' ? 'sword_idle' : null, { walk: true });
          return;
        }
        render();
        var ndTab = UI.run && window.CAVE ? CAVE.curNode(UI.run) : null;
        syncScene3D(UI.tab === 'play' && UI.run && UI.run.status === 'active' && ndTab && ndTab.kind !== 'mine' ? 'sword_idle' : null, { walk: true });
      });
      tabs.appendChild(b);
    });
    frag.appendChild(tabs);

    var panel = h('div', { class: 'cv-panel' });
    if (UI.tab === 'play') renderPlayTab(panel, S);
    else if (UI.tab === 'ally') renderAllyTab(panel, S);
    else if (UI.tab === 'forge') renderForgeTab(panel, S);
    else renderBookTab(panel, S);
    frag.appendChild(panel);

    body.textContent = '';
    body.appendChild(frag);
    var sh = document.getElementById('cave-sheet');
    if (sh) sh.classList.toggle('cv-3d', !!(window.APP && window.APP.scene && typeof window.APP.scene.setCaveScene === 'function'));
    if (UI.hudOpen) renderHud();
    syncScene3D();
  }

  function openDrawerTab(tab) {
    UI.tab = tab;
    render();
    if (UI.onOpenDrawer) UI.onOpenDrawer();
    if (UI.mineMode) {
      var msc = mineScene();
      if (msc && msc.minePause) msc.minePause(true);
      renderMineHud();
      return;
    }
    syncScene3D(null, { walk: true });
  }

  function renderHud() {
    if (UI.mineMode) { renderMineHud(); return; }
    var hud = document.getElementById('cave-hud');
    var C = window.CAVE;
    if (!hud || !C || !UI.getState || !UI.hudOpen) return;
    var S = UI.getState(), st = C.state(S);
    if (!UI.run) UI.run = C.startRun(S, st.elevators[st.elevators.length - 1] || 1);
    var run = UI.run, node = C.curNode(run);
    var comps = C.companionList ? C.companionList(S) : [];
    var curComp = comps.filter(function (x) { return x.id === (run.companion || st.companion); })[0] || comps[0];
    var sh = document.getElementById('cave-sheet');
    var drawerOpen = !!(sh && sh.open);

    var frag = document.createDocumentFragment();
    var top = h('div', { class: 'ch-top' });
    var row1 = h('div', { class: 'ch-row' });

    /* 좌상단: 층 엘리베이터 + 3노드 진행 */
    var flPill = h('div', { class: 'ch-pill' });
    flPill.appendChild(h('span', { class: 'ch-fl', text: run.floor + 'F' }));
    C.ELEVATORS.forEach(function (fl) {
      var unlocked = st.elevators.indexOf(fl) >= 0;
      var active = run.floor >= fl && run.floor < fl + 5;
      var eb = h('button', { type: 'button', class: 'ch-elev-chip pressable' + (active ? ' on' : ''), text: fl + 'F' });
      if (!unlocked) eb.disabled = true;
      else eb.addEventListener('click', function () {
        C.retreat(S, run);
        UI.run = C.startRun(S, fl);
        if (UI.onSave) UI.onSave();
        renderHud();
        var ndE = C.curNode(UI.run);
        syncScene3D(ndE && ndE.kind !== 'mine' ? 'sword_idle' : null, { walk: true });
      });
      flPill.appendChild(eb);
    });
    row1.appendChild(flPill);

    /* 우상단: 동료 · 공방 · 도감 · 동굴 밖으로 */
    var utilPill = h('div', { class: 'ch-pill' });
    [['ally', '동료'], ['forge', '공방'], ['book', '도감']].forEach(function (u) {
      var ub = h('button', { type: 'button', class: 'gh-mini-btn pressable', id: 'cv-hud-' + u[0], text: u[1] });
      ub.addEventListener('click', function () { openDrawerTab(u[0]); });
      utilPill.appendChild(ub);
    });
    var exBtn = h('button', { type: 'button', class: 'gh-mini-btn exit pressable', id: 'cv-hud-exit', text: '밖으로' });
    exBtn.addEventListener('click', function () { closeHud(false); });
    utilPill.appendChild(exBtn);
    row1.appendChild(utilPill);
    top.appendChild(row1);

    /* 2줄: 내 체력/공명 게이지 & 앞의 3D 대상(수호 인형/광맥) 게이지 */
    var row2 = h('div', { class: 'ch-bars-row' });
    var hpPct = Math.round((run.hp / Math.max(1, run.maxHp)) * 100);
    var spPct = Math.min(100, run.sp | 0);
    var meCard = h('div', { class: 'ch-unit' }, [
      h('div', { class: 'ch-uname' }, [
        h('span', { text: curComp ? ('나 · ' + curComp.name) : '나' }),
        h('span', { text: 'HP ' + run.hp + '/' + run.maxHp })
      ]),
      h('div', { class: 'ch-meter hp' }, [h('span', { style: 'width:' + hpPct + '%' })]),
      h('div', { class: 'ch-meter sp' }, [h('span', { style: 'width:' + spPct + '%' })])
    ]);
    row2.appendChild(meCard);

    if (node && run.status === 'active') {
      var tgtCard = h('div', { class: 'ch-unit tgt' });
      if (node.enemy) {
        var ePct = Math.round((node.enemy.hp / Math.max(1, node.enemy.maxHp)) * 100);
        var heavy = node.enemy.intent === 'heavy' && !node.enemy.stun;
        tgtCard.appendChild(h('div', { class: 'ch-uname' }, [
          h('span', { text: node.enemy.name }),
          heavy ? h('span', { class: 'ch-warn', text: '강공격!' }) : h('span', { text: node.enemy.hp + '/' + node.enemy.maxHp })
        ]));
        tgtCard.appendChild(h('div', { class: 'ch-meter ehp' }, [h('span', { style: 'width:' + ePct + '%' })]));
      } else if (node.kind === 'mine') {
        tgtCard.appendChild(h('div', { class: 'ch-uname' }, [
          h('span', { text: '바다결정 광맥' }),
          h('span', { text: '남은 ' + node.hitsLeft + '회' })
        ]));
        var mPct = Math.round((node.hitsLeft / Math.max(1, node.maxHits || 3)) * 100);
        tgtCard.appendChild(h('div', { class: 'ch-meter sp' }, [h('span', { style: 'width:' + mPct + '%' })]));
      }
      row2.appendChild(tgtCard);
    }
    top.appendChild(row2);
    frag.appendChild(top);

    /* 3D 장면 위 떠오르는 대미지/공명 텍스트 */
    var oldFloats = document.getElementById('ch-floats');
    var floatsHost = oldFloats || h('div', { class: 'ch-floats', id: 'ch-floats', 'aria-hidden': 'true' });
    frag.appendChild(floatsHost);

    /* 하단 컴팩트 RPG 액션 바 (보조 드로어가 열려 있을 땐 숨김) */
    if (!drawerOpen) {
      var bot = h('div', { class: 'ch-bottom', id: 'ch-bottom' });
      if (run.status === 'active') {
        if (node && node.kind === 'mine') {
          var mineBtn = h('button', { type: 'button', class: 'ch-comp pressable', id: 'cv-hud-mine' }, [
            svgEl('pick', 'cv-i', 18),
            h('span', { text: '곡괭이로 광맥 캐기 (남은 ' + node.hitsLeft + '회)' }),
            h('span', { text: '채굴' })
          ]);
          mineBtn.addEventListener('click', function () {
            var r = C.mineNode(S, run);
            triggerFx(r);
            if (UI.onSave) UI.onSave();
            renderHud();
          });
          bot.appendChild(mineBtn);
        } else {
          var heavyWarn = node && node.enemy && node.enemy.intent === 'heavy' && !node.enemy.stun;
          var acts = h('div', { class: 'ch-acts' });
          var bAtk = h('button', { type: 'button', class: 'ch-act atk pressable', id: 'cv-hud-atk' }, [
            svgEl('sword', 'cv-i', 20), h('span', { text: '울림' })
          ]);
          bAtk.addEventListener('click', function () {
            var r = C.actAttack(S, run);
            triggerFx(r);
            if (UI.onSave) UI.onSave();
            renderHud();
          });
          var bGrd = h('button', { type: 'button', class: 'ch-act grd pressable' + (heavyWarn ? ' pulse' : ''), id: 'cv-hud-grd' }, [
            svgEl('shield', 'cv-i', 20), h('span', { text: heavyWarn ? '합 맞춤!' : '막기' })
          ]);
          bGrd.addEventListener('click', function () {
            var r = C.actGuard(S, run);
            triggerFx(r);
            if (UI.onSave) UI.onSave();
            renderHud();
          });
          var bSkl = h('button', { type: 'button', class: 'ch-act skl pressable' + (run.sp >= 100 ? ' ready' : ''), id: 'cv-hud-skl' }, [
            svgEl('lamp', 'cv-i', 20), h('span', { text: '등불 공명' })
          ]);
          if (run.sp < 100) bSkl.disabled = true;
          bSkl.addEventListener('click', function () {
            var r = C.actSkill(S, run);
            triggerFx(r);
            if (UI.onSave) UI.onSave();
            renderHud();
          });
          var bestFood = st.foods.sea_pie ? 'sea_pie' : (st.foods.spring_water ? 'spring_water' : (st.foods.guard_tonic ? 'guard_tonic' : (st.foods.power_tonic ? 'power_tonic' : null)));
          var fCnt = bestFood ? (st.foods[bestFood] | 0) : 0;
          var bHeal = h('button', { type: 'button', class: 'ch-act heal pressable', id: 'cv-hud-heal' }, [
            svgEl('potion', 'cv-i', 20), h('span', { text: fCnt ? '회복 ×' + fCnt : '회복 0' })
          ]);
          if (!bestFood || run.hp >= run.maxHp) bHeal.disabled = true;
          bHeal.addEventListener('click', function () {
            var r = C.actUseFood(S, run, bestFood);
            triggerFx(r);
            if (UI.onSave) UI.onSave();
            renderHud();
          });
          acts.appendChild(bAtk); acts.appendChild(bGrd); acts.appendChild(bSkl); acts.appendChild(bHeal);
          bot.appendChild(acts);
        }
        if (curComp && typeof C.actCompanion === 'function') {
          var cardLeft = run.cardUses | 0;
          var bComp = h('button', { type: 'button', class: 'ch-comp pressable', id: 'cv-hud-comp' }, [
            svgEl('card', 'cv-i', 18),
            h('span', { text: curComp.name + ' · ' + curComp.cardName + ' (유대 Lv.' + curComp.bond + ')' }),
            h('span', { text: '×' + cardLeft })
          ]);
          if (cardLeft <= 0) bComp.disabled = true;
          bComp.addEventListener('click', function () {
            var r = C.actCompanion(S, run);
            triggerFx(r);
            if (UI.onSave) UI.onSave();
            if (UI.onToast && r) UI.onToast(r.compName + ' · ' + r.cardName + ' (유대 Lv.' + r.bond + ')');
            renderHud();
          });
          bot.appendChild(bComp);
        }
      } else if (run.status === 'floor_clear') {
        var clr = h('div', { class: 'gh-res-acts' });
        if (run.floor < C.MAX_FLOOR) {
          var bNext = h('button', { type: 'button', class: 'pri pressable', id: 'cv-hud-next', text: (run.floor + 1) + 'F 내려가기' });
          bNext.addEventListener('click', function () {
            C.nextFloor(S, run);
            if (UI.onSave) UI.onSave();
            renderHud();
            var ndN = C.curNode(run);
            syncScene3D(ndN && ndN.kind !== 'mine' ? 'sword_idle' : null, { walk: true });
          });
          clr.appendChild(bNext);
        }
        var bFg = h('button', { type: 'button', class: 'pressable', id: 'cv-hud-forge2', text: '모루 공방' });
        bFg.addEventListener('click', function () { openDrawerTab('forge'); });
        clr.appendChild(bFg);
        bot.appendChild(clr);
      } else {
        var ret = h('div', { class: 'gh-res-acts' });
        var bRe = h('button', { type: 'button', class: 'pri pressable', id: 'cv-hud-retry', text: '다시 탐험하기' });
        bRe.addEventListener('click', function () {
          UI.run = C.startRun(S, st.elevators[st.elevators.length - 1] || 1);
          renderHud();
          var ndR = C.curNode(UI.run);
          syncScene3D(ndR && ndR.kind !== 'mine' ? 'sword_idle' : null, { walk: true });
        });
        var bFg2 = h('button', { type: 'button', class: 'pressable', text: '모루 공방' });
        bFg2.addEventListener('click', function () { openDrawerTab('forge'); });
        ret.appendChild(bRe); ret.appendChild(bFg2);
        bot.appendChild(ret);
      }
      frag.appendChild(bot);
    }
    hud.textContent = ''; hud.appendChild(frag);
    hud.hidden = false;
    document.documentElement.classList.add('cave-live');
    syncScene3D();
  }

  function closeHud(fromRoomLeave) {
    var wasOpen = UI.hudOpen;
    if (UI.mineMode) {
      UI.mineMode = false;
      var msc = mineScene();
      if (msc) msc.mineStop();
      document.documentElement.classList.remove('mine-live');
      if (UI.mineSaveT) { clearTimeout(UI.mineSaveT); UI.mineSaveT = 0; }
      if (UI.onSave) UI.onSave();
    }
    UI.hudOpen = false;
    UI.inWorld = false;
    var hud = document.getElementById('cave-hud');
    if (hud) { hud.hidden = true; hud.textContent = ''; }
    document.documentElement.classList.remove('cave-live');
    var sh = document.getElementById('cave-sheet');
    if (sh && sh.open) sh.close();
    if (UI.raf) { cancelAnimationFrame(UI.raf); UI.raf = 0; }
    if (window.APP && window.APP.scene) {
      if (typeof window.APP.scene.setPlayerAction === 'function') window.APP.scene.setPlayerAction(null);
      if (typeof window.APP.scene.setCaveScene === 'function') window.APP.scene.setCaveScene({ open: false, active: false, kind: 'portal', tab: 'play' });
    }
    if (UI.run && UI.run.status === 'active' && UI.getState && window.CAVE) {
      CAVE.retreat(UI.getState(), UI.run);
      UI.run = null;
      if (UI.onSave) UI.onSave();
    }
    if (wasOpen && !fromRoomLeave && UI.onExit) UI.onExit();
  }

  function open(opts) {
    if (opts) {
      if (opts.getState) UI.getState = opts.getState;
      if (opts.onSave) UI.onSave = opts.onSave;
      if (opts.onToast) UI.onToast = opts.onToast;
      if (opts.onOpenDrawer) UI.onOpenDrawer = opts.onOpenDrawer;
      if (opts.onCloseDrawer) UI.onCloseDrawer = opts.onCloseDrawer;
      if (opts.onExit) UI.onExit = opts.onExit;
      if (opts.tab) UI.tab = opts.tab;
      UI.inWorld = !!opts.inWorld;
    }
    var sh = document.getElementById('cave-sheet');
    if (!sh) return false;
    if (UI.inWorld) {
      UI.hudOpen = true;
      renderHud();
      if (UI.tab !== 'play') render();
    } else {
      UI.hudOpen = false;
      render();
    }
    var nd = UI.run && window.CAVE ? CAVE.curNode(UI.run) : null;
    syncScene3D(UI.tab === 'play' && UI.run && UI.run.status === 'active' && nd && nd.kind !== 'mine' ? 'sword_idle' : null, { walk: true });
    return true;
  }

  function close() {
    if (UI.raf) { cancelAnimationFrame(UI.raf); UI.raf = 0; }
    if (UI.inWorld && UI.hudOpen) {
      UI.tab = 'play';
      renderHud();
      var ndBack = UI.run && window.CAVE ? CAVE.curNode(UI.run) : null;
      syncScene3D(UI.run && UI.run.status === 'active' && ndBack && ndBack.kind !== 'mine' ? 'sword_idle' : null, { walk: true });
      return;
    }
    if (window.APP && window.APP.scene) {
      if (typeof window.APP.scene.setPlayerAction === 'function') window.APP.scene.setPlayerAction(null);
      if (typeof window.APP.scene.setCaveScene === 'function') window.APP.scene.setCaveScene({ open: false, active: false, kind: 'portal', tab: 'play' });
    }
    if (UI.run && UI.run.status === 'active' && UI.getState && window.CAVE) {
      CAVE.retreat(UI.getState(), UI.run);
      UI.run = null;
      if (UI.onSave) UI.onSave();
    }
  }

  /* ── 실시간 광산 모드 ──
   * 3D 동굴 안을 조이스틱으로 직접 걷고, 큰 단추 하나로 검(몹) · 곡괭이(바위) · 내려가기(사다리)를 한다.
   * 규칙은 js/mine.js (전역 MINE), 그림은 js/scene3d.js (mineStart · mineSwing · mineHeal), 이 파일은 HUD 와 저장만. */
  var MINE_FOODS = ['sea_pie', 'spring_water', 'guard_tonic', 'power_tonic'];
  var MINE_ACT = { down: ['ladder', '내려가기'], sword: ['sword', '검'], pick: ['pick', '곡괭이'] };

  function mineScene() {
    var sc = window.APP && window.APP.scene;
    return sc && typeof sc.mineStart === 'function' ? sc : null;
  }
  function canMine() { return !!(mineScene() && typeof window.MINE !== 'undefined'); }
  function josa(word, a, b) {
    var c = String(word || '').charCodeAt(String(word || '').length - 1) - 0xAC00;
    return (c >= 0 && c <= 11171 && c % 28 !== 0) ? a : b;
  }
  function mineSaveSoon() {
    if (UI.mineSaveT) return;
    UI.mineSaveT = setTimeout(function () { UI.mineSaveT = 0; if (UI.onSave) UI.onSave(); }, 700);
  }
  function mineBestFood(st) {
    for (var i = 0; i < MINE_FOODS.length; i++) if ((st.foods[MINE_FOODS[i]] | 0) > 0) return MINE_FOODS[i];
    return null;
  }
  function mineToast(msg) { if (UI.onToast) UI.onToast(msg); }

  function mineGo(floor, keepHp) {
    var sc = mineScene(), C = window.CAVE, S = UI.getState ? UI.getState() : null;
    if (!sc || !C || !S) return;
    var hs = C.heroStats(S);
    UI.mine.floor = floor;
    UI.mine.maxHp = hs.maxHp;
    UI.mine.hp = keepHp ? Math.max(1, Math.min(hs.maxHp, UI.mine.hp | 0)) : hs.maxHp;
    UI.mine.target = null;
    UI.mine.boss = null;
    var p = sc.mineStart(floor, { hs: hs, hp: UI.mine.hp });
    renderMineHud();
    if (p && p.then) p.then(function (info) {
      if (!UI.mineMode || !info || info.floor !== UI.mine.floor) return;
      UI.mine.boss = info.boss && info.boss.alive ? info.boss : null;
      UI.mine.hp = info.hp; UI.mine.maxHp = info.maxHp;
      renderMineHud();
    });
  }

  function openMine(opts) {
    opts = opts || {};
    ['getState', 'onSave', 'onToast', 'onOpenDrawer', 'onCloseDrawer', 'onExit'].forEach(function (k) { if (opts[k]) UI[k] = opts[k]; });
    if (!canMine() || !UI.getState || !window.CAVE) return false;
    var S = UI.getState(), st = CAVE.state(S);
    UI.tab = 'play';
    UI.inWorld = true;
    UI.hudOpen = true;
    UI.mineMode = true;
    UI.run = null;
    UI.mine = { floor: 1, hp: 0, maxHp: 0, target: null, boss: null, shells: 0, mats: 0 };
    var fl = (opts.floor && st.elevators.indexOf(opts.floor) >= 0) ? opts.floor : (st.elevators[st.elevators.length - 1] || 1);
    st.runs = (st.runs | 0) + 1;
    document.documentElement.classList.add('mine-live');
    syncScene3D();   /* 동료 문어 모습만 맞춘다 */
    mineGo(fl, false);
    if (!UI.mineKey) {
      UI.mineKey = function (e) {
        if (!UI.mineMode || e.repeat) return;
        var tg = e.target && e.target.tagName;
        if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
        var sh = document.getElementById('cave-sheet');
        if (sh && sh.open) return;
        if (e.code === 'KeyJ' || e.code === 'KeyK') { e.preventDefault(); mineAct(); }
        else if (e.code === 'KeyH') { e.preventDefault(); mineHealAct(); }
      };
      document.addEventListener('keydown', UI.mineKey);
    }
    return true;
  }

  function mineAct() {
    var sc = mineScene();
    if (!sc || !UI.mineMode) return;
    sc.mineSwing();
  }

  function mineHealAct() {
    var sc = mineScene(), C = window.CAVE;
    if (!sc || !UI.mineMode || !C || !UI.getState) return;
    var S = UI.getState(), st = C.state(S), id = mineBestFood(st);
    if (!id || UI.mine.hp >= UI.mine.maxHp) return;
    var got = sc.mineHeal(C.FOODS[id].heal);
    if (got > 0) {
      st.foods[id] = (st.foods[id] | 0) - 1;
      if (st.foods[id] <= 0) delete st.foods[id];
      addFloat('+' + got, 0, 0, '#8cf0a8');
      if (UI.onSave) UI.onSave();
      renderMineHud();
    }
  }

  function mineDescend(fl) {
    var C = window.CAVE;
    if (!UI.mineMode || !C || !UI.getState) return;
    if (fl > C.MAX_FLOOR) return;
    var S = UI.getState(), st = C.state(S);
    if (fl > st.bestFloor) st.bestFloor = fl;
    if (C.ELEVATORS.indexOf(fl) >= 0 && st.elevators.indexOf(fl) < 0) {
      st.elevators.push(fl);
      st.elevators.sort(function (a, b) { return a - b; });
      mineToast(fl + 'F 승강기가 열렸어. 다음엔 여기서 바로 시작할 수 있어');
    } else if (MINE.BOSS_FLOORS[fl]) {
      mineToast(fl + 'F · 커다란 친구가 기다리고 있어');
    }
    if (UI.onSave) UI.onSave();
    mineGo(fl, true);
  }

  function mineFaint() {
    if (!UI.mineMode) return;
    mineToast('기운이 다 빠졌어. 동굴 입구에서 정신을 차렸어. 주운 건 그대로야');
    closeHud(false);
  }

  function mineLevelUp(S) {
    var hs = CAVE.heroStats(S);
    mineToast('레벨이 올랐어! Lv.' + hs.lv);
    UI.mine.maxHp = hs.maxHp;
  }

  function onMine(ev) {
    if (!UI.mineMode || !ev || !UI.getState || !window.CAVE) return;
    var C = window.CAVE, S = UI.getState(), st = C.state(S);
    switch (ev.type) {
      case 'target':
        UI.mine.target = ev.target || null;
        mineUpdateAct();
        break;
      case 'hp':
      case 'hurt':
        UI.mine.hp = ev.hp; UI.mine.maxHp = Math.max(UI.mine.maxHp, ev.maxHp | 0);
        if (ev.type === 'hurt') addFloat('-' + ev.dmg, 0, 0, '#ff9c8a');
        mineUpdateHp();
        break;
      case 'hit':
        if (ev.boss) { UI.mine.boss = { name: ev.name, hp: ev.hp, maxHp: ev.maxHp, alive: ev.hp > 0 }; mineUpdateBoss(); }
        addFloat((ev.crit ? '공명 -' : '-') + ev.dmg, 0, 0, ev.crit ? '#ffe26a' : '#fff6e4');
        break;
      case 'whiff':
        break;
      case 'calm':
        st.kills = (st.kills | 0) + 1;
        addFloat(ev.name + ' 진정', 0, 0, '#fde896');
        if (C.grantXp(S, ev.xp | 0)) mineLevelUp(S);
        if (ev.boss) {
          UI.mine.boss = null;
          mineToast(ev.name + josa(ev.name, '이', '가') + ' 얌전해졌어. 선물을 두고 갔어');
          renderMineHud();
        }
        mineSaveSoon();
        break;
      case 'rock':
        if (ev.xp && C.grantXp(S, ev.xp)) mineLevelUp(S);
        mineSaveSoon();
        break;
      case 'pickup':
        if (ev.kind === 'mat') { st.mats[ev.id] = (st.mats[ev.id] | 0) + (ev.n | 0); UI.mine.mats += ev.n | 0; }
        else if (ev.kind === 'shell') { S.user.shells = (S.user.shells | 0) + (ev.n | 0); UI.mine.shells += ev.n | 0; }
        else if (ev.kind === 'food') st.foods[ev.id] = (st.foods[ev.id] | 0) + (ev.n | 0);
        var nm = ev.kind === 'mat' ? (C.MATERIALS[ev.id] && C.MATERIALS[ev.id].name) : (ev.kind === 'food' ? (C.FOODS[ev.id] && C.FOODS[ev.id].name) : '조개');
        addFloat('+' + (nm || '') + (ev.n > 1 ? ' ' + ev.n : ''), 0, 0, ev.kind === 'shell' ? '#ffd6c8' : '#bff4d2');
        mineUpdateLoot();
        mineSaveSoon();
        break;
      case 'ladder':
        addFloat('사다리를 찾았어', 0, 0, '#a8f0ff');
        break;
      case 'descend':
        setTimeout(function () { mineDescend(ev.floor); }, 0);
        break;
      case 'bottom':
        st.bestFloor = C.MAX_FLOOR;
        mineToast('동굴 맨 아래에 닿았어. 보물상자가 나타났어');
        mineSaveSoon();
        break;
      case 'faint':
        setTimeout(mineFaint, 700);
        break;
    }
  }

  function mineUpdateHp() {
    var f = document.getElementById('mh-hp-fill'), t = document.getElementById('mh-hp-txt');
    var pct = Math.round((Math.max(0, UI.mine.hp) / Math.max(1, UI.mine.maxHp)) * 100);
    if (f) { f.style.width = pct + '%'; f.parentNode.classList.toggle('low', pct <= 30); }
    if (t) t.textContent = 'HP ' + Math.max(0, UI.mine.hp | 0) + '/' + UI.mine.maxHp;
    var hb = document.getElementById('mh-heal');
    if (hb) hb.disabled = !!hb.dataset.none || UI.mine.hp >= UI.mine.maxHp;
  }
  function mineUpdateBoss() {
    var b = UI.mine.boss, f = document.getElementById('mh-boss-fill'), t = document.getElementById('mh-boss-txt');
    if (!b) return;
    if (!f) { renderMineHud(); return; }
    f.style.width = Math.round((Math.max(0, b.hp) / Math.max(1, b.maxHp)) * 100) + '%';
    if (t) t.textContent = Math.max(0, b.hp) + '/' + b.maxHp;
  }
  function mineUpdateLoot() {
    var el = document.getElementById('mh-loot');
    if (el) el.textContent = '조개 +' + UI.mine.shells + ' · 재료 +' + UI.mine.mats;
  }
  function mineUpdateAct() {
    var b = document.getElementById('mh-act');
    if (!b) return;
    var a = MINE_ACT[UI.mine.target] || ['sword', '휘두르기'];
    b.className = 'mh-act pressable' + (UI.mine.target ? ' ' + UI.mine.target : '');
    b.textContent = '';
    b.appendChild(svgEl(a[0], 'cv-i', 30));
    b.appendChild(h('span', { text: a[1] }));
    b.setAttribute('aria-label', a[1]);
  }

  function renderMineHud() {
    var hud = document.getElementById('cave-hud');
    var C = window.CAVE;
    if (!hud || !C || !UI.getState || !UI.hudOpen || !UI.mineMode) return;
    var S = UI.getState(), st = C.state(S), hs = C.heroStats(S);
    var sh = document.getElementById('cave-sheet');
    var drawerOpen = !!(sh && sh.open);
    var sc = mineScene();
    if (!drawerOpen && sc && sc.minePause) sc.minePause(false);
    var fl = UI.mine.floor;
    var bio = C.biomeOf(fl);
    var comps = C.companionList ? C.companionList(S) : [];
    var curComp = comps.filter(function (x) { return x.id === st.companion; })[0] || comps[0];

    var frag = document.createDocumentFragment();
    var top = h('div', { class: 'ch-top mh-top' });
    var row1 = h('div', { class: 'ch-row' });

    /* 좌상단: 지금 층 · 동굴 이름 · 승강기 */
    var flPill = h('div', { class: 'ch-pill mh-fl' });
    flPill.appendChild(h('span', { class: 'ch-fl', text: fl + 'F' }));
    flPill.appendChild(h('span', { class: 'mh-bio', text: bio ? bio.name : '' }));
    if (st.elevators.length > 1) C.ELEVATORS.forEach(function (ef) {   /* 승강기가 둘 이상 열렸을 때만 */
      if (st.elevators.indexOf(ef) < 0) return;
      var eb = h('button', { type: 'button', class: 'ch-elev-chip pressable' + (fl === ef ? ' on' : ''), text: ef + 'F', 'aria-label': ef + '층 승강기' });
      eb.addEventListener('click', function () { if (UI.mine.floor !== ef) mineGo(ef, true); });
      flPill.appendChild(eb);
    });
    row1.appendChild(flPill);

    /* 우상단: 동료 · 공방 · 도감 · 밖으로 */
    var utilPill = h('div', { class: 'ch-pill' });
    [['ally', '동료'], ['forge', '공방'], ['book', '도감']].forEach(function (u) {
      var ub = h('button', { type: 'button', class: 'gh-mini-btn pressable', id: 'cv-hud-' + u[0], text: u[1] });
      ub.addEventListener('click', function () { openDrawerTab(u[0]); });
      utilPill.appendChild(ub);
    });
    var exBtn = h('button', { type: 'button', class: 'gh-mini-btn exit pressable', id: 'cv-hud-exit', text: '밖으로' });
    exBtn.addEventListener('click', function () { closeHud(false); });
    utilPill.appendChild(exBtn);
    row1.appendChild(utilPill);
    top.appendChild(row1);

    /* 2줄: 내 체력 · (보스 층이면) 보스 체력 */
    var row2 = h('div', { class: 'ch-bars-row' });
    var hpPct = Math.round((Math.max(0, UI.mine.hp) / Math.max(1, UI.mine.maxHp)) * 100);
    row2.appendChild(h('div', { class: 'ch-unit' }, [
      h('div', { class: 'ch-uname' }, [
        h('span', { text: 'Lv.' + hs.lv + (curComp ? ' · ' + curComp.name + josa(curComp.name, '과', '와') + ' 함께' : '') }),
        h('span', { id: 'mh-hp-txt', text: 'HP ' + Math.max(0, UI.mine.hp | 0) + '/' + UI.mine.maxHp })
      ]),
      h('div', { class: 'ch-meter hp' + (hpPct <= 30 ? ' low' : '') }, [h('span', { id: 'mh-hp-fill', style: 'width:' + hpPct + '%' })]),
      h('div', { class: 'mh-loot', id: 'mh-loot', text: '조개 +' + UI.mine.shells + ' · 재료 +' + UI.mine.mats })
    ]));
    var b = UI.mine.boss;
    if (b && b.alive !== false && b.hp > 0) {
      row2.appendChild(h('div', { class: 'ch-unit tgt' }, [
        h('div', { class: 'ch-uname' }, [h('span', { text: b.name }), h('span', { id: 'mh-boss-txt', text: Math.max(0, b.hp) + '/' + b.maxHp })]),
        h('div', { class: 'ch-meter ehp' }, [h('span', { id: 'mh-boss-fill', style: 'width:' + Math.round((Math.max(0, b.hp) / Math.max(1, b.maxHp)) * 100) + '%' })])
      ]));
    }
    top.appendChild(row2);
    frag.appendChild(top);

    var oldFloats = document.getElementById('ch-floats');
    frag.appendChild(oldFloats || h('div', { class: 'ch-floats mh-floats', id: 'ch-floats', 'aria-hidden': 'true' }));

    /* 오른쪽 아래: 큰 행동 단추 하나 + 회복 (왼쪽 아래는 조이스틱 자리) */
    if (!drawerOpen) {
      var bot = h('div', { class: 'mh-bottom', id: 'ch-bottom' });
      var food = mineBestFood(st), fCnt = food ? (st.foods[food] | 0) : 0;
      var bHeal = h('button', { type: 'button', class: 'mh-heal pressable', id: 'mh-heal', 'aria-label': '회복' }, [
        svgEl('potion', 'cv-i', 22), h('span', { text: '×' + fCnt })
      ]);
      if (!food) bHeal.dataset.none = '1';
      bHeal.disabled = !food || UI.mine.hp >= UI.mine.maxHp;
      bHeal.addEventListener('click', mineHealAct);
      var bAct = h('button', { type: 'button', class: 'mh-act pressable', id: 'mh-act' });
      bAct.addEventListener('pointerdown', function (e) { e.preventDefault(); mineAct(); });
      bAct.addEventListener('click', function (e) { if (e.detail === 0) mineAct(); });   /* 키보드 Enter */
      bot.appendChild(bHeal);
      bot.appendChild(bAct);
      frag.appendChild(bot);
    }
    hud.textContent = ''; hud.appendChild(frag);
    hud.hidden = false;
    mineUpdateAct();
  }

  return {
    svg: svgEl,
    itemIcon: itemIcon,
    open: open,
    openMine: openMine,
    openTab: openDrawerTab,
    mining: function () { return !!UI.mineMode; },
    canMine: canMine,
    onMine: onMine,
    close: close,
    render: render,
    renderHud: renderHud,
    closeHud: closeHud,
    drawPolaroid: drawPolaroid,
    renderStoryPolaroids: renderStoryPolaroids
  };
})();
