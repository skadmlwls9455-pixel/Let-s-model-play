/* js/guide.js — 안내 요정 '윤슬' v0: 단추마다 처음 누를 때 한 번 (docs/TUTORIAL.md §3.6 · §5.1~5.5 · §5.7~5.9). 전역 GUIDE.
 * 규칙은 하나다: 등록한 단추를 처음 누르면 동작하지 않고 그 단추만 밝히고 윤슬 쪽지를 띄운다. 밝은 그 단추를 한 번 더 누르면 그때 동작한다.
 * 어두운 곳 · [알겠어] · Esc 는 쪽지만 닫는다 (그 누름은 아래로 가지 않는다). 단추마다 딱 한 번 (ppolppol_ui.tips 에 본 날짜).
 * 출발 · 귀가 연출 중엔 가로채지 않는다 (그때는 바로 동작하고, 안내는 다음에 처음 누를 때). 꺼져 있거나 숨은 단추엔 안 뜬다.
 * 저장 기록 S 에는 아무것도 적지 않는다 (어떤 쪽지를 봤는지는 보는 사람마다 다르다 — §5.8). 모델에게도 보내지 않는다 (§4-6).
 * 이미 이름이 있는 기록 (주인 포함): 한 번만 묻는다 "단추마다 처음 누를 때 / 한 줄씩 알려 줄까?" (OWNER_DECISIONS 5 — 추천대로).
 *   [괜찮아] 를 골라도 새 기능 (fresh) 은 처음 마주칠 때 한 번 뜬다 (§5.5). [안내 그만 볼래] 와 설정 › 안내 끔은 그것까지 끈다.
 * 설정 › 안내 두 줄: [처음 안내 다시 보기] = 둘러보기 (지금 보이는 단추를 차례로 밝힌다 · 눌러도 동작 안 함 · 저장 안 바뀜) · 버튼 안내 켬/끔 (켤 때 본 표시를 지운다).
 * 자동 테스트 (navigator.webdriver) 에선 꺼져 있다 — 첫 누름이 막히면 다른 스모크가 다 깨진다. ?guide=1 로 켠다 (tools/smoke.js 'GD').
 * v0 에 없는 것 (나중): 첫날 흐름 (js/tutorial.js — box · pet · pin) · 먼저 띄우는 줄 (§5.3) · 윤슬 그림 파일 · 종이 소리 · 대사 다시 보기 기록 · 같이 · 식탁 · 배지 칩 쪽지. */
(function (root) {
  'use strict';

  /* §3.6 표의 차례 그대로 (지금 화면에 있는 단추만). {이름:이} = 문어 이름 + 이/가 (받침대로). '뚜루' 자리 */
  var NOTES = [
    { id: 'go', sel: '#btn-go', when: function (el) { return !el.classList.contains('away'); },
      lines: ['{이름:을} 산책에 부르는 단추야.', '나갈지 집에 있을지는 {이름:이} 정해.'] },
    { id: 'skip', sel: '#btn-go', when: function (el) { return el.classList.contains('away') && !el.classList.contains('go-see'); },
      lines: ['누르면 {이름:이} 바로 돌아와.', '가져오는 건 같아.'] },
    { id: 'door', sel: '#btn-door', when: function (el) { return el.getAttribute('data-spot') !== 'edge'; },
      lines: ['놀이방이야.', '{이름:이} 나가 있어도 놀 수 있어.'] },
    { id: 'settings', sel: '#btn-settings', lines: ['색·소리·안내는', '여기서 바꿔.'] },
    { id: 'album', sel: '#btn-album', lines: ['{이름:이} 가져온 종이가 여기 모여.', '톡 하면 크게, 뒤집으면 그날 일기.'] },
    { id: 'decor', sel: '#btn-furn', fresh: true, lines: ['이 방 물건 자리를 바꿀 수 있어.'] },
    { id: 'photo', sel: '#btn-photo', fresh: true, lines: ['사진을 찍는 단추야.', '찍은 건 이 기기에만 남아.'] }
  ];
  var TEXT = {
    name: '윤슬', sr: '안내: ', ok: '알겠어', stop: '안내 그만 볼래', stopped: '안내는 설정에서 다시 켤 수 있어.',
    ask: ['단추마다 처음 누를 때', '한 줄씩 알려 줄까?'], yes: '응, 알려 줘', no: '괜찮아',
    touring: '둘러보는 중 · 눌러도 괜찮아', next: '다음', end: '끝', quit: '그만', none: '지금 보이는 단추가 없어.',
    secTitle: '안내', tour: '처음 안내 다시 보기', toggle: '버튼 안내', busy: '산책 끝나고 볼 수 있어',
    who: '윤슬은 게임이 정해 둔 말을 해. 문어(모델)와는 따로야.'
  };
  var SEEN_MS = 1500, WAKE_MS = 5000, TOUCH_MS = 2000, PAD = 6;

  /* ───── 계산 (DOM 없음 · tools/test-guide.js) ───── */
  function hasBatchim(word) {
    var s = String(word || '').replace(/[^0-9A-Za-z가-힣]+$/, ''), c = s.charAt(s.length - 1);
    if (!c) return false;
    var k = c.charCodeAt(0);
    if (k >= 0xAC00 && k <= 0xD7A3) return (k - 0xAC00) % 28 !== 0;
    if (/[0-9]/.test(c)) return '013678'.indexOf(c) >= 0;   /* 영 일 삼 육 칠 팔 = 받침 */
    return /[lmn]$/i.test(s) || /ng$/i.test(s);   /* 로마자: l · m · n · ng 끝 (MEAL.josa · giftJosa 와 같은 규칙) */
  }
  function josa(word, p) {
    var b = hasBatchim(word);
    if (p === '을') return b ? '을' : '를';
    if (p === '이') return b ? '이' : '가';
    if (p === '은') return b ? '은' : '는';
    return p;
  }
  function fill(line, name, jf) {
    var n = String(name || '').trim() || '문어', j = typeof jf === 'function' ? jf : null;
    return String(line).replace(/\{이름:(을|이|은)\}/g, function (m, p) {
      var got = j ? j(n, p) : null;   /* 앱의 giftJosa(이름, '이') — 숫자 · 로마자 규칙까지 같은 것 */
      return n + (typeof got === 'string' && got ? got : josa(n, p));
    });
  }
  function noteById(id) { for (var i = 0; i < NOTES.length; i++) if (NOTES[i].id === id) return NOTES[i]; return null; }
  function textOf(id, name, jf) { var n = noteById(id); return n ? n.lines.map(function (l) { return fill(l, name, jf); }) : []; }
  /* 지금 안내 상태 (ui = ppolppol_ui 객체): 'on' | 'off' | 'ask'. 처음이면 이름이 있는 기록은 'ask' (한 번 묻기), 새 사람은 'on' */
  function modeOf(ui, hasName) {
    var g = ui && ui.guide;
    if (g === 'on' || g === 'off' || g === 'ask') return g;
    return hasName ? 'ask' : 'on';
  }
  function seenMap(ui) { var t = ui && ui.tips; return t && typeof t === 'object' && !Array.isArray(t) ? t : {}; }
  /* 이 쪽지를 지금 띄워도 되나 (상태만): 켬이면 안 본 것 모두 · 끔/묻기 전이면 새 기능만 ([안내 그만 볼래] · 설정 끔은 guideNew false 로 그것까지 끈다) */
  function wants(id, ui, hasName) {
    var n = noteById(id); if (!n) return false;
    if (seenMap(ui)[id]) return false;
    var m = modeOf(ui, hasName);
    if (m === 'on') return true;
    if (!n.fresh) return false;
    return m === 'ask' || (ui && ui.guideNew === true);
  }
  /* 상태 바꾸기: 새 ui 객체를 돌려준다 (넘긴 것은 안 바꾼다) */
  function clone(ui) { var o = {}; if (ui && typeof ui === 'object') Object.keys(ui).forEach(function (k) { o[k] = ui[k]; }); return o; }
  function apply(ui, what, dateKey) {
    var o = clone(ui);
    if (what === 'yes' || what === 'on') { o.guide = 'on'; delete o.guideNew; if (what === 'on') o.tips = {}; }   /* 켤 때 본 표시를 지운다 (§5.4) */
    else if (what === 'no') { o.guide = 'off'; o.guideNew = true; }   /* [괜찮아]: 새 기능만 처음 한 번 */
    else if (what === 'stop' || what === 'off') { o.guide = 'off'; o.guideNew = false; }
    else if (what === 'init') o.guide = modeOf(ui, !!dateKey);   /* 셋째 값 = 이름이 있나 (처음 읽을 때 한 번만 정해 둔다) */
    return o;
  }
  function markSeen(ui, id, dateKey) { var o = clone(ui), t = clone(seenMap(ui)); t[id] = String(dateKey || ''); o.tips = t; return o; }
  /* 쪽지 자리: 대상 위아래 중 넓은 쪽 · 폭 280 · 좌우 16 안 · 꼬리 x (카드 왼쪽에서) */
  function place(r, vw, vh, cw, ch) {
    var W = Math.min(cw || 280, 280, Math.max(120, vw - 32)), H = ch || 96, gap = PAD + 8;
    var below = vh - (r.bottom + gap), above = r.top - gap, down = below >= above;
    var top = down ? r.bottom + gap : r.top - gap - H;
    top = Math.max(8, Math.min(top, vh - H - 8));
    var cx = r.left + r.width / 2, left = Math.round(Math.max(16, Math.min(cx - W / 2, vw - 16 - W)));
    return { left: left, top: Math.round(top), width: W, down: down, tail: Math.round(Math.max(12, Math.min(cx - left, W - 12))) };
  }

  /* ───── 화면 (브라우저에서 init 뒤) ───── */
  var O = null, live = false, cur = null, tourList = null, tourAt = 0, t0 = 0, lastTouch = 0, startAt = 0, askTimer = 0, raf = 0;
  function on() {
    if (typeof document === 'undefined') return false;
    var q = ''; try { q = new URLSearchParams(location.search).get('guide') || ''; } catch (e) { /* 옛 브라우저 */ }
    if (q === '0') return false;
    if (q === '1') return true;
    return !(typeof navigator !== 'undefined' && navigator.webdriver);
  }
  function ui() { try { var o = O.getUi(); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function setUi(o) { try { O.setUi(o); } catch (e) { /* 개인 정보 보호 창: 이 방문 안에서만 (memo) */ } memo = o; }
  var memo = null;
  function nowUi() { var u = ui(); if (memo && !(u && (u.guide || u.tips))) return memo; return u; }   /* 브라우저 칸을 못 쓰면 메모리에서 */
  function hasName() { try { return !!O.name(); } catch (e) { return false; } }
  function shown(el) {
    if (!el || el.hidden || el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
    var r = el.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false;
    var cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none';
  }
  function noteFor(el) {
    for (var i = 0; i < NOTES.length; i++) { var n = NOTES[i]; if (el.matches(n.sel) && (!n.when || n.when(el))) return n; }
    return null;
  }
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  /* 윤슬 얼굴 (임시 · 그림 부탁 §5.10 전까지): 16×16 물빛 반짝임, 은빛 흰색 · 물빛 파랑 (호박색 없음) */
  function face() {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('width', '32'); s.setAttribute('height', '32'); s.setAttribute('shape-rendering', 'crispEdges'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false'); s.setAttribute('class', 'gd-face');
    s.innerHTML = '<path fill="#4f8fba" d="M6 2h4v1H6zM4 3h2v1H4zM10 3h2v1h-2zM3 4h1v2H3zM12 4h1v2h-1zM2 6h1v4H2zM13 6h1v4h-1zM3 10h1v2H3zM12 10h1v2h-1zM4 12h2v1H4zM10 12h2v1h-2zM6 13h4v1H6z"/>' +
      '<path fill="#ebede9" d="M6 3h4v1H6zM4 4h8v2H4zM3 6h10v4H3zM4 10h8v2H4zM6 12h4v1H6z"/>' +
      '<path fill="#a4dddb" d="M5 4h2v1H5zM4 5h1v1H4z"/><path fill="#253a5e" d="M6 7h1v2H6zM9 7h1v2H9z"/><path fill="#73bed3" d="M7 10h2v1H7zM14 1h1v1h-1zM13 2h3v1h-3zM14 3h1v1h-1z"/>';
    return s;
  }
  function busyWord(add) {
    var r = document.documentElement, w = (r.getAttribute('data-ui-busy') || '').split(/\s+/).filter(function (x) { return x && x !== 'guide'; });
    if (add) w.push('guide');
    if (w.length) r.setAttribute('data-ui-busy', w.join(' ')); else r.removeAttribute('data-ui-busy');
  }
  function dlgHold(onOff) { var D = root.DLG; if (D && typeof D.hold === 'function') { try { D.hold(onOff); } catch (e) { /* noop */ } } }

  /* 덮개 + 구멍 + 테두리 + 쪽지 카드. kind: 'tip' (처음 누를 때) | 'tour' (둘러보기) | 'ask' (한 번 묻기 · 구멍 없음) */
  function open(kind, note, el) {
    close(null, true);
    var reduce = false; try { reduce = !!O.reduced(); } catch (e) { /* noop */ }
    var lay = h('div', { id: 'guide-layer', class: 'gd-layer gd-' + kind + (reduce ? ' gd-still' : '') });
    var hole = h('div', { class: 'gd-hole', 'aria-hidden': 'true' }), ring = h('div', { class: 'gd-ring', 'aria-hidden': 'true' });
    var blocks = ['t', 'b', 'l', 'r'].map(function (s) { return h('div', { class: 'gd-block gd-block-' + s, 'aria-hidden': 'true' }); });
    var lines = kind === 'ask' ? TEXT.ask : textOf(note.id, O.name(), O.josa);
    var txt = h('p', { id: 'gd-text', class: 'gd-text' }, [h('span', { class: 'sr-only', text: TEXT.sr })].concat(lines.map(function (l, i) { return h('span', { class: 'gd-line', text: (i ? ' ' : '') + l }); })));
    var card = h('div', { id: 'gd-card', class: 'gd-card', role: kind === 'ask' ? 'alertdialog' : 'group', 'aria-label': TEXT.name, 'aria-describedby': 'gd-text' });
    var acts = h('div', { class: 'gd-acts' }), b1, b2;
    if (kind === 'ask') {
      b1 = h('button', { type: 'button', class: 'btn primary pressable gd-ok', id: 'gd-yes', text: TEXT.yes });
      b2 = h('button', { type: 'button', class: 'btn pressable gd-ok', id: 'gd-no', text: TEXT.no });
    } else if (kind === 'tour') {
      var last = tourAt >= tourList.length - 1;
      b1 = h('button', { type: 'button', class: 'btn primary pressable gd-ok', id: 'gd-next', text: last ? TEXT.end : TEXT.next });
      b2 = h('button', { type: 'button', class: 'gd-stop', id: 'gd-quit', text: TEXT.quit });
      card.appendChild(h('p', { class: 'gd-touring', text: TEXT.touring }));
    } else {
      b1 = h('button', { type: 'button', class: 'btn primary pressable gd-ok', id: 'gd-ok', text: TEXT.ok });
      b2 = h('button', { type: 'button', class: 'gd-stop', id: 'gd-stop', text: TEXT.stop });
    }
    acts.appendChild(b1); acts.appendChild(b2);
    card.appendChild(h('div', { class: 'gd-body' }, [face(), txt])); card.appendChild(acts);
    [hole, ring].concat(blocks).forEach(function (n) { lay.appendChild(n); }); lay.appendChild(card);
    document.body.appendChild(lay);
    cur = { kind: kind, note: note, el: el, lay: lay, hole: hole, ring: ring, blocks: blocks, card: card, b1: b1, b2: b2, desc: el ? el.getAttribute('aria-describedby') : null };
    t0 = Date.now(); live = true; busyWord(true); dlgHold(true);
    b1.addEventListener('click', function (e) { e.stopPropagation(); if (kind === 'ask') answer('yes'); else if (kind === 'tour') tourStep(1); else close('ok'); });
    b2.addEventListener('click', function (e) { e.stopPropagation(); if (kind === 'ask') answer('no'); else if (kind === 'tour') close('quit'); else stop(); });
    blocks.forEach(function (n) { n.addEventListener('click', outside); });   /* 구멍은 손가락이 지나간다 (pointer-events: none) — 그 아래 단추 · 장면이 받는다 */
    if (el) {
      el.setAttribute('aria-describedby', ((cur.desc ? cur.desc + ' ' : '') + 'gd-text').trim());
      if (!shownInView(el)) { try { el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); } catch (e) { /* noop */ } }
      try { el.focus({ preventScroll: true }); } catch (e) { /* noop */ }
    } else { try { b1.focus({ preventScroll: true }); } catch (e) { /* noop */ } }
    track();
  }
  function shownInView(el) { var r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= (root.innerHeight || 0); }
  function outside(e) { e.preventDefault(); e.stopPropagation(); if (!cur) return; if (cur.kind === 'ask') answer('no'); else close(cur.kind === 'tour' ? 'quit' : 'outside'); }
  /* 구멍 · 테두리 · 카드 자리를 매 프레임 맞춘다 (장면 단추는 카메라 따라 움직인다). 대상이 숨거나 꺼지면 닫는다 */
  function track() {
    cancelAnimationFrame(raf);
    if (!cur) return;
    var vw = document.documentElement.clientWidth || root.innerWidth, vh = document.documentElement.clientHeight || root.innerHeight, r;
    if (cur.el) {
      if (!shown(cur.el) || document.hidden) { close('lost'); return; }
      var b = cur.el.getBoundingClientRect();
      r = { left: b.left - PAD, top: b.top - PAD, right: b.right + PAD, bottom: b.bottom + PAD }; r.width = r.right - r.left; r.height = r.bottom - r.top;
    } else r = { left: vw / 2, top: vh / 2, right: vw / 2, bottom: vh / 2, width: 0, height: 0 };
    var st = function (n, x, y, w, hh) { n.style.left = x + 'px'; n.style.top = y + 'px'; n.style.width = Math.max(0, w) + 'px'; n.style.height = Math.max(0, hh) + 'px'; };
    st(cur.hole, r.left, r.top, r.width, r.height); st(cur.ring, r.left, r.top, r.width, r.height);
    st(cur.blocks[0], 0, 0, vw, r.top); st(cur.blocks[1], 0, r.bottom, vw, vh - r.bottom);
    st(cur.blocks[2], 0, r.top, r.left, r.height); st(cur.blocks[3], r.right, r.top, vw - r.right, r.height);
    var c = cur.card, p;
    if (cur.el) { p = place(r, vw, vh, 280, c.offsetHeight); c.style.width = p.width + 'px'; c.style.left = p.left + 'px'; c.style.top = p.top + 'px'; c.style.setProperty('--gd-tail', p.tail + 'px'); c.classList.toggle('gd-down', p.down); c.classList.toggle('gd-up', !p.down); }
    else { var w = Math.min(280, vw - 32); c.style.width = w + 'px'; c.style.left = Math.round((vw - w) / 2) + 'px'; c.style.top = Math.round(Math.max(8, vh * 0.42 - c.offsetHeight / 2)) + 'px'; }
    if (cur.kind === 'tip' && Date.now() - t0 >= SEEN_MS && !cur.seen) { cur.seen = true; see(cur.note.id); }   /* '봤다' = 1.5 s 넘게 보였거나 사람이 닫았을 때 (§5.3) */
    raf = requestAnimationFrame(track);
  }
  function see(id) { var dk = ''; try { dk = O.today(); } catch (e) { /* noop */ } setUi(markSeen(nowUi(), id, dk)); }
  /* why: 'ok' · 'outside' · 'esc' · 'press' · 'stop' (사람이 닫음 = 봤다) · 'lost' (숨겨짐 — 1.5 s 안이면 안 본 것) · 'quit' (둘러보기 끝) */
  function close(why, silent) {
    cancelAnimationFrame(raf);
    if (!cur) return;
    var c = cur; cur = null; live = false;
    if (c.kind === 'tip' && why && why !== 'lost' && !c.seen) see(c.note.id);
    if (c.el) { if (c.desc) c.el.setAttribute('aria-describedby', c.desc); else c.el.removeAttribute('aria-describedby'); }
    if (c.lay.parentNode) c.lay.parentNode.removeChild(c.lay);
    if (c.kind === 'tour' && why !== 'next') tourList = null;
    if (!silent) { busyWord(false); dlgHold(false); }
    if (c.el && why && why !== 'press' && why !== 'lost' && document.contains(c.el)) { try { c.el.focus({ preventScroll: true }); } catch (e) { /* noop */ } }   /* 닫은 뒤 포커스는 그 단추에 그대로 (§5.9) */
  }
  function stop() { close('stop'); setUi(apply(nowUi(), 'stop')); try { O.toast(TEXT.stopped); } catch (e) { /* noop */ } }
  function answer(a) { close('ok'); setUi(apply(nowUi(), a === 'yes' ? 'yes' : 'no')); }

  /* 처음 누를 때 가로채기: 문서 캡처 단계 (단추 제 click 보다 먼저). 키보드 Enter · Space 도 click 이라 같다. 장면이 부르는 el.click() 도 지나간다 */
  function onClick(e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    if (cur && cur.el) {
      if (cur.el === t || cur.el.contains(t)) {
        if (cur.kind === 'tour') { e.preventDefault(); e.stopImmediatePropagation(); tourStep(1); return; }   /* 둘러보기: 밝힌 단추를 눌러도 동작하지 않고 다음으로 */
        close('press'); return;   /* 밝은 그 단추를 한 번 더 = 진짜로 눌린다 */
      }
      if (cur.lay.contains(t)) return;
      e.preventDefault(); e.stopImmediatePropagation(); outside(e); return;
    }
    if (cur) return;
    for (var i = 0; i < NOTES.length; i++) {
      var el = t.closest(NOTES[i].sel); if (!el) continue;
      var n = noteFor(el); if (!n || !wants(n.id, nowUi(), hasName())) return;
      var calm = true; try { calm = O.calm(); } catch (x) { /* noop */ }
      if (!calm || !shown(el)) return;   /* 출발 · 귀가 연출 중 · 숨은 단추: 바로 동작 */
      e.preventDefault(); e.stopImmediatePropagation();
      open('tip', n, el); return;
    }
  }
  /* 탭 키는 [밝힌 단추] → [알겠어] → [안내 그만 볼래] 셋 안에서만 · Esc 로 닫는다 (§5.9) */
  function onKey(e) {
    if (!cur) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (cur.kind === 'ask') answer('no'); else close(cur.kind === 'tour' ? 'quit' : 'esc'); return; }
    if (e.key !== 'Tab') return;
    var ring = [cur.el, cur.b1, cur.b2].filter(Boolean), i = ring.indexOf(document.activeElement);
    e.preventDefault();
    var n = i < 0 ? 0 : (i + (e.shiftKey ? ring.length - 1 : 1)) % ring.length;
    try { ring[n].focus({ preventScroll: true }); } catch (x) { /* noop */ }
  }
  function touch() { lastTouch = Date.now(); }

  /* 한 번 묻기: 이름이 있는 기록 · 아직 답이 없을 때 · 조용한 때 (연 지 5 s · 마지막 손댐 2 s · 창 없음 · 연출 없음) */
  function askTick() {
    if (cur || modeOf(nowUi(), hasName()) !== 'ask' || !hasName()) return;
    var now = Date.now(); if (now - startAt < WAKE_MS || now - lastTouch < TOUCH_MS) return;
    var q = false; try { q = O.quiet(); } catch (e) { /* noop */ }
    if (q) open('ask', null, null);
  }

  /* 둘러보기 (§5.4): 저장을 바꾸지 않는다. 지금 화면에 있는 단추만 §3.6 차례대로 */
  function tour() {
    if (!O) return false;
    close(null);
    var seen = {};
    tourList = [];
    NOTES.forEach(function (n) {
      var el = document.querySelector(n.sel);
      if (el && shown(el) && (!n.when || n.when(el)) && !seen[n.sel]) { seen[n.sel] = 1; tourList.push({ note: n, el: el }); }
    });
    if (!tourList.length) { tourList = null; try { O.toast(TEXT.none); } catch (e) { /* noop */ } return false; }
    tourAt = 0; open('tour', tourList[0].note, tourList[0].el);
    return true;
  }
  function tourStep(d) {
    if (!tourList) return;
    var list = tourList, at = tourAt + d;
    while (at < list.length && !shown(list[at].el)) at++;
    if (at >= list.length) { close('quit'); return; }
    close('next', true); tourList = list; tourAt = at; open('tour', list[at].note, list[at].el);
  }

  /* 설정 › 안내 (renderSettings 가 부른다 — audio.js 소리 칸처럼 이 파일이 줄을 붙인다) */
  function settingsRows(frag, opts) {
    if (!O || !frag) return;
    var busy = !!(opts && opts.busy);
    frag.appendChild(h('h3', { text: TEXT.secTitle }));
    var tb = h('button', { type: 'button', class: 'btn sm pressable', id: 'set-guide-tour', text: TEXT.tour });
    if (busy) { tb.disabled = true; tb.setAttribute('aria-describedby', 'set-guide-busy'); }
    tb.addEventListener('click', function () { try { O.closeSettings(); } catch (e) { /* noop */ } setTimeout(tour, 320); });
    var row = h('div', { class: 'set set-guide' }, [tb]);
    if (busy) row.appendChild(h('span', { class: 'help', id: 'set-guide-busy', text: TEXT.busy }));
    frag.appendChild(row);
    var cb = h('input', { type: 'checkbox', id: 'set-guide' }); cb.checked = modeOf(nowUi(), hasName()) === 'on';
    cb.addEventListener('change', function () { setUi(apply(nowUi(), cb.checked ? 'on' : 'off')); });
    frag.appendChild(h('label', { class: 'set' }, [h('span', { text: TEXT.toggle }), cb]));
  }

  /* opts: getUi() · setUi(o) · name() · josa(w, '이') · toast(msg) · calm() (출발 · 귀가 연출이 아니다) · quiet() (창 · 알림 · 연출 없음) ·
           reduced() · today() · closeSettings() */
  function init(opts) {
    if (O || !on()) return false;
    O = opts || {};
    var u = nowUi(); if (!(u.guide === 'on' || u.guide === 'off' || u.guide === 'ask')) setUi(apply(u, 'init', hasName() ? 'name' : ''));
    startAt = Date.now();
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', touch, true); document.addEventListener('keydown', touch, true);
    askTimer = setInterval(askTick, 1000);
    return true;
  }

  root.GUIDE = {
    NOTES: NOTES, TEXT: TEXT, SEEN_MS: SEEN_MS,
    josa: josa, fill: fill, textOf: textOf, modeOf: modeOf, wants: wants, apply: apply, markSeen: markSeen, place: place, noteById: noteById,
    init: init, active: function () { return !!O; }, up: function () { return live; }, now: function () { return cur ? { kind: cur.kind, id: cur.note ? cur.note.id : null } : null; },
    tour: tour, settingsRows: settingsRows, close: function () { close('ok'); }
  };
  if (typeof module === 'object' && module.exports) module.exports = root.GUIDE;
})(typeof window !== 'undefined' ? window : globalThis);
