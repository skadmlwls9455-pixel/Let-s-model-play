/* ============================================================
   뽈뽈 문어 — js/app.js (전역 APP)
   DESIGN.md §2 §3 §4 §6 §7 §8 §12.3
   섹션: util · state · migrate · assets · scene(SCENE3D|SCENE2D 브리지) · salon(미용실 시트 · 묻기 · 연출) · octopus ·
         invite/reveal · log · posters · album(요즘 · 메모 · 일기) · dialogs(포스터 · 설정 · 이름) · rooms(문어 방 ↔ 놀이방) · tip · demo · boot
   7물결 (주인 11-07): '방 보기' 는 없앴다 → ⚙ 설정 시트 (문어 색 · 내 모습 · 소리 · 모션 · 글꼴 · 기록) · 앨범 (문어의 요즘 · 다음 산책에 가는 메모 · 일기 탭).
   건너뛰기는 큰 버튼에 합쳤다 (나가 있는 동안 #btn-go = "다녀오는 중…" 글자만, 누르면 skip).
   8물결: 다락 안 진짜 문(#btn-door, 3D 문 위 투명 단추) → goRoom('play') → 진짜 놀이방 (오락기 → 다락방 달리기 · 문 → 문어 방). 자세한 규칙은 rooms 섹션
   플레이어가 보는 버튼 · 탭 · 시트 제목에는 글자나 픽셀 그림만 (이모지 · 유니코드 기호 없음 — 주인 11-07 '실제 사용자에게 바로 나간다고 생각해')
   로드 순서: three.min.js → world.js → brain.js → salon.js → scene3d.js → scene2d.js → app.js (type="module" 금지)
   장면: SCENE = SCENE3D.supported() ? SCENE3D : SCENE2D (§13.1). APP 은 그 API 하나만 본다.
   미용실 (주인 11-08 밤, docs/SALON.md): 몸 색은 사람이 처음 한 번만 고른다 (이름 창). 그 뒤로는 미용실에서 사람이 색을 내밀고 묻고, 바꿀지는 문어가 정한다.
   색의 출처는 S.octopus.color 하나 (settings.octColor 는 옛 코드용 사본) · 바꾸는 길은 setOctColor(hex, meta) 하나 · 장면은 applyLook 이 따라간다 (미용실 연출 중엔 미룸)
   ============================================================ */
/* global WORLD, BRAIN, SALON, SCENE3D, SCENE2D */
var APP = (function () {
  'use strict';

  /* ───────────────────────── util ───────────────────────── */
  var W = (typeof WORLD !== 'undefined') ? WORLD : null;
  var B = (typeof BRAIN !== 'undefined') ? BRAIN : null;
  var SAL = (typeof SALON !== 'undefined') ? SALON : null;   /* 미용실 규칙 (js/salon.js — DOM 없음). 없으면 몸 색은 예전처럼 빨강 기본값 하나로만 */
  var DEFAULT_COLOR = (SAL && SAL.DEFAULT_COLOR) || '#e8463c';   /* 첫 실행 창에서 처음 눌려 있는 색 (빨강) */
  var STR = (W && W.strings) || {};
  var MEMO_STR = (W && W.memoTemplates) || {};
  var STATUS_LABEL = { read: '읽음', builtin: '책장 메모', simulated: '모의 방문', failed: '못 읽음', none: '앉아만 있었음' };
  var MISS_WORD = { simulated: '모의', failed: '못 읽음' };   /* 들른 곳 사슬에서 이름 뒤 짧은 낱말 */
  var FOLLOW_LABEL = { followed: '따라감', ignored: '무시함', left: '도중에 벗어남', none: '없음' };
  var BY_LABEL = { demo: '데모 두뇌(규칙)', human: '사람이 조작', mcp: '모델(MCP)', legacy: '복원된 기록' };
  var LOG_LABEL = { depart: '출발', peek: '기웃', 'return': '귀가', remember: '기억', hang_poster: '포스터', wrap_up: '마무리', stay_home: '집', empty_turn: '…' };
  var VOICE_LABELS = ['귀가', '기억', '마무리', '집', '인사', '혼잣말', '어제 메모', '지난 메모', '대답'];   /* '방'(등불 소품 줄)은 11-08 부터 집 목소리 사실 문장 (DIALOGUE_UI §4.3) */   /* 문어 목소리 행 → 픽셀 테마에서 호박색 탭 + 초상 대화창 (§15.2) · '대답' = 미용실 행 2 (고른 이의 말, docs/SALON.md §3.7 — '미용실' · '몸 색' 행은 집 목소리) */
  /* 문어 목소리 행의 표정 (DESIGN §15.2) — 11-15 (주인 C6 b): 코드가 쓴 줄은 모두 평소 얼굴 idle (귀가 · 기억 · 집 활동 · 빈 차례 · 인사 · 어제 메모 · 혼잣말 · 말풍선 …). 잠은 상태라 그대로 (집 낮잠 sleep · 자는 중 인사 sleep).
     마무리는 모델 · 사람이 고른 반응일 때만 REACT_EXPR (폴짝/우쭐 happy, 졸림 sleepy, 덤덤 calm) · 데모 규칙이 고른 반응은 idle (reactFace). 쓰다듬기 '…' 는 11-14 부터 idle (주인 O2 c) */
  var REACT_EXPR = { '폴짝': 'happy', '우쭐': 'happy', '덤덤': 'calm', '졸림': 'sleepy' };
  var STATE_EXPR = { happy: 'happy', pet: 'pet', sleep: 'sleep' };   /* 11-15 (주인 C6 b · 검증): 출발 움츠림 anticipate 도 평소 얼굴 (예전 반눈 calm — 집에 남는 차례에도 보여 시무룩하게 읽혔다) */   /* 상태의 기본 표정 (SCENE.md 초상·표정) — 대화창 표정은 4 s 뒤 여기로 돌아온다 */
  /* 자는 문어를 누르면 · 깨어 있는 문어를 톡 누르면 (말풍선만 — 로그 · 저장에 안 남는다, 11-08). 소리(js/audio.js)는 글자가 아니라 kind('sleep' · 'curious' · 'say')로 고른다.
     깨어 있으면 '응?' 대신 그날 마지막으로 끝낸 차례에 대한 한 줄 (BRAIN.tapLine · 주인 11-08) — 없으면 '응?' */
  var SLEEP_SAY = '쿨쿨…', TAP_SAY = '응?', SLEEP_DOWN_SAY = '지금은 아래층에서 자고 있어.', DOWN_SAY = '깨어 있을 때 같이 올라오면 물어볼 수 있어.', AWAY_SAY = '지금은 산책 나가 있어.';
  var TAP_CLIP = 24;   /* 모델 · 사람이 쓴 톡 한 줄: 화면엔 24글자 + '…' (원문은 기록 그대로) */
  /* 돌아온 뒤 담요에서 깨어 있는 틈 (주인 11-08 '자동으로 쉬는 느낌'): 보이는 다락에서 90 s → 그다음 낮잠. 탭을 떠났거나 · 놀이방 · 창이 열렸거나 · 장면을 아래로 내려 둔 동안은 세지 않고,
     돌아오면 적어도 15 s 는 깨어 있다. 게임 기록엔 저장하지 않는다 (이 탭의 새로고침만 남은 틈을 sessionStorage 로 이어 받는다 — 없으면 차례가 끝난 시각부터 센다).
     졸림으로 마무리한 차례는 틈이 짧다 (25 s): 졸린 채 잠깐 있다가 잔다 — 그래도 '돌아와서 톡 · 읽고 · 한 번 더 톡' 은 된다 */
  var AWAKE_MS = 90000, AWAKE_SLEEPY = 25000, AWAKE_SEEN = 15000, REST_KEY = 'ppolppol_rest';
  /* 화면에 줄일 때 글자 = 사람이 보는 한 글자 (이모지 묶음을 쪼개지 않는다). Intl.Segmenter 가 없으면 코드 포인트 */
  var GSEG = null; try { GSEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ko', { granularity: 'grapheme' }) : null; } catch (e) { GSEG = null; }
  function clipG(s, n) { s = String(s == null ? '' : s); var a = GSEG ? Array.from(GSEG.segment(s), function (x) { return x.segment; }) : Array.from(s); return a.length > n ? a.slice(0, n).join('') + '…' : s; }
  var REACT_WORDS = { '폴짝': 1, '우쭐': 1, '덤덤': 1, '졸림': 1 };   /* 아는 반응 넷 — 화면엔 단어만 (예전 이모지는 뺐다, 주인 11-07) */
  /* 화면에 줄여 보일 때: n 글자(코드 포인트) 넘으면 n 글자 + '…'. 원문은 기록에 그대로 (MODEL_VOICE §3) */
  function clip(s, n) { s = String(s == null ? '' : s); var a = Array.from(s); return a.length > n ? a.slice(0, n).join('') + '…' : s; }
  /* 반응 (MODEL_VOICE §2·§3 · 계약 R1): 모델(by mcp)·사람(데모 조작)이 준 반응은 두뇌가 거르지 않고 넘긴다 → 화면도 그대로.
     네 가지(폴짝·우쭐·덤덤·졸림)면 r, 그 밖의 말이면 raw(화면은 40자 + '…'). 반응이 없으면 둘 다 null → 반응 자리에 아무것도 없다 (지어내지 않는다).
     줄: 모델·사람 차례는 그들이 쓴 줄(trip.reactionLine)만. 코드가 고른 줄(receipt.reactionLine)은 데모 규칙 차례에만 쓴다 */
  var REACT_RAW_SHOW = 40;
  function reactionOf(trip, ev) {
    trip = trip || {};
    var rec = trip.receipt || {}, by = trip.reactionBy || ({ mcp: 'model', human: 'human', demo: 'demo-rules' })[trip.by] || null;
    var given = by === 'model' || by === 'human';
    var r = trip.reaction !== undefined ? trip.reaction : rec.reaction !== undefined ? rec.reaction : (ev ? ev.reaction : null);
    var raw = typeof trip.reactionRaw === 'string' && trip.reactionRaw.trim() ? trip.reactionRaw : null;
    if (!REACT_WORDS[r]) { if (!raw && typeof r === 'string' && r.trim()) raw = r; r = null; }
    var line = given ? (typeof trip.reactionLine === 'string' && trip.reactionLine.trim() ? trip.reactionLine : null)
      : (trip.reactionLine || rec.reactionLine || null);
    if (!given && line && /힌트/.test(line) && !hintShown(trip)) line = null;   /* 11-15: 옛 힌트를 따라간 날 데모 규칙이 고른 줄 ('네가 흘린 힌트, …') 도 힌트 줄과 같이 숨긴다 (hintShown) */
    /* 11-15 (주인 Q4 b): 데모 규칙이 고른 '우쭐' · '덤덤' 은 화면 어디에도 쓰지 않는다 (마음을 말하는 낱말이라) — 저장 · 계약의 값은 그대로 (r).
       '폴짝'(몸짓) · '졸림'(실제로 더 일찍 잔다) 은 그대로. 모델 · 사람이 고른 반응은 준 그대로 */
    var word = r || (raw ? clip(raw, REACT_RAW_SHOW) : '');
    if (by === 'demo-rules' && (r === '우쭐' || r === '덤덤')) word = '';
    return { r: r, raw: raw, word: word, line: line, by: by, given: given };
  }
  /* 11-15 (주인 C6 b): 반응의 얼굴은 모델 · 사람이 고른 넷 가운데 하나일 때만 (REACT_EXPR). 데모 규칙이 고른 반응 · 네 가지 밖의 말은 평소 얼굴 (idle) */
  function reactFace(rx) { return rx && rx.given && REACT_EXPR[rx.r] ? REACT_EXPR[rx.r] : 'idle'; }
  function givenTrip(trip) { return !!trip && (trip.by === 'mcp' || trip.by === 'human'); }   /* 모델·사람이 고른 차례: 코드가 지은 말을 문어의 반응처럼 보이지 않는다 */
  var KEY = 'ppolppol_v2', KEY_V1 = 'ppolppol_v1', KEY_V1_BAK = 'ppolppol_v1_backup';

  function $(id) { return document.getElementById(id); }
  function h(tag, attrs, children) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') { if (attrs[k] != null) el.className = attrs[k]; }   /* null 이면 class 를 달지 않는다 (예전엔 class="null") */
      else if (k === 'text') el.textContent = attrs[k];
      else if (k === 'html') el.innerHTML = attrs[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null) el.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c != null) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* 그림 글자: 플레이어 화면엔 이모지·장식 기호를 쓰지 않는다 (주인 11-07 '실 사용자한테 바로 배포할 거라고 생각하고 이런 건 다 빼').
     자리에는 픽셀 아이콘 (assets/icons/<path>.png 16×16 — 픽셀 테마 32px · 시스템 테마 16px, js/ui-art.js icon/iconHTML 이 주소를 고른다: 단일 파일 번들이면 data URI).
     장식이라 alt="" · aria-hidden, 옆 글자(상태 단어 · 방 이름)는 그대로. 그림이 안 오면 지운다 (이모지로 되돌리지 않는다). UIART 가 없으면 그림 없이 글자만 */
  function ico(path, cls) { return window.UIART && UIART.icon ? UIART.icon(path, 'ua-both' + (cls ? ' ' + cls : '')) : null; }
  /* 11-15 (주인 답: 살림 · 재봉틀 · 설정 '전부 그림으로', 크기는 그대로): 게임 12×12 격자로 직접 그린 작은 그림 (24 CSS px, 글자색). 글자 대신 보이고, 읽어 주기 글은 옆 sr-only 에 */
  var PX_ICO = {
    check: 'M10 2h1v1H10zM9 3h2v1H9zM8 4h2v1H8zM1 5h1v1H1zM7 5h2v1H7zM1 6h2v1H1zM6 6h2v1H6zM2 7h2v1H2zM5 7h2v1H5zM3 8h3v1H3zM4 9h1v1H4z',
    box: 'M2 2h8v1H2zM2 3h1v6H2zM9 3h1v6H9zM2 9h8v1H2z',
    swap: 'M8 1h1v1H8zM9 2h1v1H9zM1 3h10v1H1zM9 4h1v1H9zM8 5h1v1H8zM3 6h1v1H3zM2 7h1v1H2zM1 8h10v1H1zM2 9h1v1H2zM3 10h1v1H3z'
  };
  function pxIco(k, cls) {
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    svg.setAttribute('viewBox', '0 0 12 12'); svg.setAttribute('width', '24'); svg.setAttribute('height', '24'); svg.setAttribute('fill', 'currentColor'); svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('class', 'px-ico' + (cls ? ' ' + cls : '')); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    p.setAttribute('d', PX_ICO[k] || ''); svg.appendChild(p); return svg;
  }
  /* 조개 그림 (게임의 조개 기념품 그림) + 수 — 읽어 주기는 '조개 N' 그대로 (그림이 안 오면 수만 남는다) */
  function shellAmt(n, cls) { return h('span', { class: 'shell-amt' + (cls ? ' ' + cls : '') }, [ico('souvenir/shell', 'shell-ico'), h('span', { class: 'sr-only', text: '조개 ' }), h('span', { class: 'shell-n', text: String(n) })].filter(Boolean)); }
  function icoH(path, cls) { return window.UIART && UIART.iconHTML ? UIART.iconHTML(path, 'ua-both' + (cls ? ' ' + cls : '')) : ''; }
  /* 기억 코너 아이콘 (icon.memory.<코너>): 방 정류장은 그 방의 코너, 바깥 주소(url)는 문 그림, 그 밖(위키 · 모르는 곳)은 들판 */
  var CORNER_ICONS = { hands: 1, sea: 1, sky: 1, signs: 1, numbers: 1, sounds: 1, home: 1, mind: 1, wild: 1 };
  /* 정류장 한 줄의 그림: 그 방의 픽셀 그림(js/poster-art.js, 32px 그대로)이 있으면 그것, 없으면 예전처럼 주제 아이콘 (주소 문 · 도서관 밖 글).
     방 그림은 32px 원본이라 글꼴 모드와 상관없이 32px 로 둔다 (시스템 글꼴 모드의 16px 로 줄이면 칸이 빠진다) — 줄 높이를 안 밀게 위아래 여백을 뺀다 */
  function stopIcoH(s) {
    var a = (s && s.nodeId !== 'door_out' && window.POSTER_ART && POSTER_ART.forStop) ? POSTER_ART.forStop(s) : null;
    if (a && a.kind === 'room') return '<img class="ua-ico ua-both ua-mem ua-art" src="' + a.src + '" alt="" aria-hidden="true" width="32" height="32" draggable="false" style="width:32px;height:32px;margin:-6px 4px -6px 0;vertical-align:-9px">';
    return icoH(cornerIcon(s && s.corner, s && s.nodeId === 'door_out' ? 'url' : null), 'ua-mem');
  }
  function cornerIcon(corner, kind) { return kind === 'url' ? 'ctl/door' : 'memory/' + (CORNER_ICONS[corner] ? corner : 'wild'); }
  function souvenirIcon(id) { return W && W.souvenirs && W.souvenirs[id] ? 'souvenir/' + id : null; }
  /* 남이 쓴 글 표시 (data-raw): 모델이 쓴 말(MCP) · 사람(데모 조작)이 쓴 말 · 위키백과 글 · 플레이어가 쓴 글은 바이트 그대로 보인다 (docs/MODEL_VOICE.md — 이모지가 있어도 고치지 않는다).
     그 칸에 data-raw="model|human|wiki|player" 를 단다 — 화면 글자 지킴이(tools/smoke.js U)는 이 칸만 빼고 검사한다. 속성만 남의 글이면 data-raw-attr="aria-label" */
  function rawBy(trip) { return trip && trip.by === 'mcp' ? 'model' : trip && trip.by === 'human' ? 'human' : null; }
  function rawSpan(text, by, cls) { return by ? h('span', { 'data-raw': by, class: cls || null, text: text }) : (cls ? h('span', { class: cls, text: text }) : document.createTextNode(String(text == null ? '' : text))); }
  function rawH(text, by) { return by ? '<span data-raw="' + by + '">' + esc(text) + '</span>' : esc(text); }
  /* 우리 문구 안에 끼운 남의 글 (예: "지난번 메모: '…'"): 그 부분만 표시. 못 찾으면 통째로 */
  function withRaw(full, part, by) {
    full = String(full == null ? '' : full);
    var i = by && part ? full.indexOf(part) : -1;
    if (!by) return [document.createTextNode(full)];
    if (i < 0) return [h('span', { 'data-raw': by, text: full })];
    return [document.createTextNode(full.slice(0, i)), h('span', { 'data-raw': by, text: part }), document.createTextNode(full.slice(i + part.length))].filter(function (n) { return n.nodeType !== 3 || n.nodeValue; });
  }
  /* 우리 문구 속에 든 남의 글 조각(위키 문서 제목 · 모델이 준 정류장 이름 — 예: 데모 포스터 한 줄 '설형문자에 오래 있었어')만 표시. 나올 때마다 모두.
     withRaw 와 달리 못 찾으면 표시 없이 우리 글 그대로 (우리 문구를 통째로 남의 글로 보지 않는다) */
  function partRaw(full, part, by) {
    full = String(full == null ? '' : full);
    if (!by || !part || full.indexOf(part) < 0) return [document.createTextNode(full)];
    var out = [], p = 0, i;
    while ((i = full.indexOf(part, p)) >= 0) { if (i > p) out.push(document.createTextNode(full.slice(p, i))); out.push(h('span', { 'data-raw': by, text: part })); p = i + part.length; }
    if (p < full.length) out.push(document.createTextNode(full.slice(p)));
    return out;
  }
  function partRawH(full, part, by) {
    full = String(full == null ? '' : full);
    if (!by || !part || full.indexOf(part) < 0) return esc(full);
    return full.split(part).map(esc).join(rawH(part, by));
  }
  function appendAll(el, nodes) { nodes.forEach(function (n) { el.appendChild(n); }); return el; }
  /* 정류장 이름이 우리 세계 데이터(방 이름)가 아니면 남의 글: 위키 문서 제목 · 모델이 준 제목 · 주소 */
  /* kind 'url' = 로그 행의 바깥 주소(호스트 이름 — 건넨 이의 글). 영수증 · 포스터의 바깥 주소 정류장 이름은 세계 데이터 '밖의 문' 이라 우리 글 */
  function stopRawBy(trip, nodeId, kind) { return kind === 'url' ? (rawBy(trip) || 'player') : (kind === 'room' || (nodeId && nodeOf(nodeId))) ? null : (rawBy(trip) || 'wiki'); }
  /* 고른 칩(앨범 필터 · 팔레트 · 계절 · 색 프리셋): 보이는 .on 과 읽히는 aria-pressed 를 같이 */
  function chipOn(b, on) { b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  /* 방 이름: 등불 칸수에 따라 (CG R17) */
  /* 등불 0칸에도 등불 안에 작은 불씨가 켜져 있다 (밤에도 다락이 깜깜하지 않게, 결정 14) → 처음 단계 이름도 '어두운' 이 아니다 */
  /* 등불 칸이 켜질 때 집 목소리 사실 한 줄 (WORLD.roomLevels 순서 · DIALOGUE_UI §4.3): 문어 초상 없이. 코드가 지은 기분('따뜻해졌어' · '진짜 내 다락') ·
     낮에 틀린 말('별도 보여')은 뺐다 — 데려오기 · 모션 줄이기에서도 이 행이 보이게 된 11-08 부터 */
  var ITEM_LINE = { 1: '창턱에 이끼 화분이 놓였어', 2: '낡은 나무 상자가 책상이 됐어', 3: '구석에 양초가 켜졌어', 4: '담요 한 장이 깔렸어',
    5: '벽에 포스터 판이 걸렸어', 6: '비가 잦아들었어', 7: '선반이 생겼어. 창밖이 맑아', 8: '커튼이 걸렸어' };
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  /* 테스트 훅: window.__ppolTest.today = 'YYYY-MM-DD' 가 있을 때만 '오늘'을 그 날짜로 (tools/smoke.js 둘째 날). js/runner.js · js/audio.js 도 같은 규칙 */
  function hookHint() { var t = window.__ppolTest; if (!(t && typeof t === 'object' && typeof t.hint === 'string')) return ''; var h = t.hint.trim(); delete t.hint; return h; }   /* 테스트 훅: 한 번 쓰고 지운다 (예전 입력 칸이 초대 뒤 비워지던 것과 같게) ·  (플레이어 · 개발 화면 어디에도 입력 칸 없음) */
  function hookToday() { var t = window.__ppolTest; return (t && typeof t === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(t.today || '')) ? t.today : null; }
  function todayKey() { return hookToday() || dateKey(); }
  function keyAdd(key, n) { var p = String(key).split('-'); return dateKey(new Date(+p[0], +p[1] - 1, +p[2] + n)); }
  function fmtDate(key, dots) { var p = String(key || '').split('-'); return dots ? p.join('.') : (p[1] | 0) + '.' + (p[2] | 0); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, Math.max(0, ms)); }); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(s) { return B ? B.hashSeed(String(s)) : (function (str) { var x = 2166136261; for (var i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; })(String(s)); }
  function mkRng(seed) { return B ? B.rng(seed) : (function (a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })(seed >>> 0); }
  var uiRng = mkRng((Date.now() & 0xffffffff) >>> 0);   /* 꾸밈용(산책 시간·시선). 결정은 전부 BRAIN 의 PRNG */
  function reduced() {
    var m = (S && S.settings && S.settings.motion) || 'auto';
    if (m === 'reduce') return true;
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function speed() { var v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--speed')); return v > 0 ? v : 1; }
  function nodeOf(id) { return (W && W.nodes && W.nodes[id]) || null; }
  function cornerName(c) { return (W && W.corners && W.corners[c] && W.corners[c].name) || c; }
  function greetingByHour(hr) { return hr < 6 ? '밤이 깊었네' : hr < 9 ? '좋은 아침' : hr < 17 ? '좋은 오후' : hr < 19 ? '노을이 지네' : '밤이네'; }
  var toastTimer = null, toastRow = false;   /* toastRow: 지금 떠 있는 게 '새 줄 알림'(rowToast)인가 */
  function toast(msg, raw, top) {   /* top (11-24): 문어 이야기 알림은 화면 위에 (octToast — 주인). <output aria-live=polite> 하나, 한 번에 하나, 2.5초 (UI R21). raw = { part, by }: 그 안의 남의 글(위키 제목 등)만 data-raw. 11-15 (검증 U-4): msg 가 배열이면 글 · 노드 그대로 (조개 그림 + 수) */
    var t = $('toast'); if (!t) return;
    clearTimeout(rowTimer); rowWait = null; toastRow = false; t.classList.remove('row'); t.classList.toggle('top', !!top); annMark(false);   /* 보통 알림이 새 줄 알림을 밀어낸다 (거꾸로는 아니다 — rowToast) · [7-U] 이건 스스로 뜬 알림이 아니다 (announce) */
    var moved = raiseToast(t);
    if (moved && !t.classList.contains('show')) void t.offsetWidth;   /* 옮긴 직후에도 나타나는 전환이 돌게 */
    t.textContent = ''; (Array.isArray(msg) ? msg : partRaw(msg, raw && raw.part, raw && raw.by)).forEach(function (n) { if (n != null) t.appendChild(typeof n === 'string' ? document.createTextNode(n) : n); }); toastPlace(t); t.classList.add('show'); toastSnap(t);   /* 11-15 (UI 점검): 글 시작을 기기 px 에 */
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); toastTopOff(t); annGone(); }, toastMs(t));   /* [7-U] 11-28 P0: 13자까지 2.5 s · 넘으면 1 s + 글자 수 / 9 s (toastMs) · 붙잡아 둔 알림은 그 뒤에 */
  }
  /* 알림 글 시작을 기기 px 에 (UIART.snapLeft) — 11-18: 글 뒤에 오는 조개 그림 + 수 (.shell-amt) 도 따로 맞춘다. 앞 글 ('오늘 선물: ') 의 폭이 기기 px 정수가 아닌 환경
     (글자 폭을 CSS px 로 반올림하는 곳 — CI 기계가 그렇다: 100 CSS px = 262.5 기기 px @2.625) 에선 그림과 수가 반 px 에 걸려 흐렸다. 그림 32 + 여백 4 + 틈 4 = 40 CSS px 라 묶음의 시작만 맞추면 수도 맞는다 */
  function toastSnap(t) {
    if (!window.UIART || !UIART.snapLeft) return;
    UIART.snapLeft(t); [].forEach.call(t.querySelectorAll('.shell-amt'), function (a) { UIART.snapLeft(a); });
  }
  /* 모달 <dialog> 가 열려 있으면 그 밖은 inert 라 토스트가 대화상자 밑에 깔리고 화면 낭독기에도 안 읽힌다 (복사·저장·불러오기 결과).
     → 열린 대화상자 안으로 옮기고 popover(최상층)로 띄운다. popover 가 없는 브라우저는 대화상자 안(최상층)이라 그대로 위에 보인다. 닫히면 body 로 (bindDialogs) → 옮겼으면 true */
  function openDialog() { var ds = document.querySelectorAll('dialog[open]'); return ds.length ? ds[ds.length - 1] : null; }
  function raiseToast(t) {
    var host = openDialog() || document.body, moved = t.parentNode !== host;
    if (host !== document.body && annHide(t)) return false;   /* [7-U] 11-28 P0-3: 스스로 뜬 알림 (announce) 은 창 안으로 올라가지 않고 걷는다 */
    if (moved) host.appendChild(t);   /* 옮기면 열려 있던 popover 는 저절로 닫힌다 */
    if (host !== document.body && typeof t.showPopover === 'function') { try { if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); } catch (e) { /* popover 속성 없음 등: 대화상자 안이라 그대로 보인다 */ } }
    if (moved && t.classList.contains('show')) toastSnap(t);   /* 11-18: 떠 있는 채로 옮겼으면 글 시작을 옮긴 자리에서 다시 기기 px 에 (옮기기 전에 잰 몫이 그대로 남았다) */
    return moved;
  }
  /* ── 저장소: localStorage 감지 → 없으면 메모리 (조용히 한 줄). QuotaExceeded 는 오래된 여행의 이벤트를 뺀 저장용 사본으로 다시 시도 — 메모리의 기록은 그대로 (R2–R5) ── */
  var mem = {};
  var storeOK = (function () { try { var k = 'ppolppol_probe'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch (e) { return false; } })();
  var store = {
    get: function (k) { if (storeOK) { try { return localStorage.getItem(k); } catch (e) { /* 아래 */ } } return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
    set: function (k, v) { mem[k] = v; if (!storeOK) return false; localStorage.setItem(k, v); return true; },
    remove: function (k) { delete mem[k]; if (storeOK) { try { localStorage.removeItem(k); } catch (e) { /* noop */ } } }
  };
  /* ── 같은 탭 미러 (window.name, §8): 새로고침 직후 브라우저가 이 원점의 localStorage 스냅숏을 통째로 비워서 주는 경우가 있다
     (크로미움 DOMStorage 경합 — tools/test-resume.js 의 'empty-snapshot'). 그때 load() 가 "새 설치" 로 오해하고 저장하면 기록이 통째로 덮인다.
     window.name 은 탭과 함께 이동해 그 경합이 없으므로 save() 마다 같은 JSON 을 적어 두고, load() 는 둘 중 lastSeen 이 큰 쪽을 쓴다.
     탭 안에서만 살고(다른 탭·다음 방문은 localStorage), 다른 사이트로 가면 브라우저가 지운다 ── */
  var MIRROR_PREFIX = KEY + ':';
  function mirrorSet(json) { try { if (json.length < 2000000) window.name = MIRROR_PREFIX + json; } catch (e) { /* noop */ } }
  function mirrorGet() { try { var n = window.name; return (typeof n === 'string' && n.indexOf(MIRROR_PREFIX) === 0) ? n.slice(MIRROR_PREFIX.length) : null; } catch (e) { return null; } }
  function parseState(raw) { if (!raw) return null; try { var o = JSON.parse(raw); return (o && typeof o === 'object') ? o : null; } catch (e) { return null; } }
  function seenOf(o) { return (o && o.settings && typeof o.settings.lastSeen === 'number') ? o.settings.lastSeen : 0; }
  function isQuota(e) { return !!e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014); }
  function quietWarn(text) { var w = $('save-warn'); if (!w) return; if (w.textContent === text && !w.hidden) return; w.textContent = text; w.hidden = false; warnFit(); if (window.AUDIO) AUDIO.on('toast'); }   /* 12-10: 저장이 안 됐을 때만 알림 소리 한 번 (toast 그룹 · 500 ms 간격) */

  /* ───────────────────────── state ───────────────────────── */
  /* 스냅 팔레트 (룩 패스 3, settings.palette): 즉흥 램프 또는 js/palettes.js 의 검증 팔레트. 기본값은 SCENE3D.PAL_DEFAULT (docs/LOOK_LOG.md 3행) */
  var PALETTES_UI = [['ramps', '즉흥'], ['apollo', 'Apollo'], ['endesga64', 'Endesga'], ['resurrect64', 'Resurrect']];
  function paletteDefault() { return (typeof SCENE3D !== 'undefined' && SCENE3D.PAL_DEFAULT) || 'ramps'; }
  /* 내 모습 (내 캐릭터 파츠 — docs/PLAYER_PARTS.md §3): 목록·기본값은 장면(SCENE3D.PLAYER_PARTS · PLAYER_DEFAULT)이 주인. 장면 빌드에 아직 없으면 같은 id 의 비상 목록.
     옷방(왼쪽 문)이 생기기 전까지는 설정 시트 '내 모습' 섹션에서 고른다 (PLAYER_PROGRESSION 11-08 메모). 저장은 settings.player = { hair, hairColor, eyes, eyeColor, nose, mouth, cheek, outfit, shoes, acc } (id). 코 · 입 · 볼은 11-09 에 생겼다 — 옛 기록엔 없어 normalizePlayer 가 기본(세모코 · 미소 · 볼 없음)으로 채운다. 볼터치('blush')는 11-10 에 뺐다 — 저장돼 있던 값은 모르는 id 라 '없음' 이 된다 */
  var PLAYER_CATS = [['hair', '머리'], ['bangs', '앞머리'], ['hairColor', '머리 색'], ['skin', '피부색'], ['eyes', '눈'], ['eyeColor', '눈 색'], ['nose', '코'], ['mouth', '입'], ['cheek', '볼'], ['outfit', '옷'], ['shoes', '신발'], ['acc', '악세사리'], ['brow', '눈썹'], ['body', '몸']];   /* 11-21: 눈썹 · 몸은 뒤에 덧붙인다 (저장 열쇠 차례의 앞 열둘은 그대로) */
  var PLAYER_FALLBACK = {
    hair: [['bob', '단발'], ['short', '숏컷'], ['long', '긴생머리'], ['twin', '양갈래'], ['pony', '포니테일'], ['wave', '웨이브'], ['crop', '크롭컷'], ['dandy', '댄디컷'], ['tousle', '부스스'], ['part', '중단발'], ['curl', '곱슬'], ['twoblock', '투블럭'], ['lowtail', '꽁지머리']],
    bangs: [['spiky', '삐죽'], ['full', '일자'], ['side', '옆가르마'], ['center', '가운데'], ['see', '시스루']],
    hairColor: [['blonde', '금발', '#ffc16a'], ['brown', '밤갈색', '#9a5a3a'], ['ink', '먹남색', '#1e2a44'], ['silver', '은빛', '#cfc9c0'], ['pink', '분홍', '#de8fa9'], ['lime', '연두', '#a0d070'],
      ['scarlet', '다홍', '#d8503a', 8], ['tangerine', '귤빛', '#e27a34', 8], ['sky', '하늘빛', '#6fb8d8', 10], ['violet', '보랏빛', '#8a4a9a', 10], ['pine', '솔잎색', '#4a8a3a', 10], ['plum', '자두빛', '#7a2440', 12]],   /* 11-28: 뒤의 여섯은 미용실에서만 파는 색 (넷째 = 조개 값, 장면 목록과 같은 값) */
    eyes: [['round', '동그란'], ['sparkle', '반짝'], ['sleepy', '졸린'], ['almond', '또렷'], ['smile', '웃는'], ['dot', '점'], ['calm', '차분'], ['upturn', '날렵'], ['droop', '순한'], ['narrow', '눈웃음']],
    brow: [['none', '없음'], ['soft', '둥근'], ['flat', '일자'], ['bold', '짙은']],
    body: [['a', '동글'], ['b', '반듯']],
    eyeColor: [['dark', '흑갈색', '#6a3a30'], ['hazel', '호두색', '#884b2b'], ['sea', '바다색', '#3c5e8b'], ['leaf', '잎새색', '#468232'], ['honey', '꿀색', '#be772b'], ['violet', '제비꽃', '#7a367b']],
    nose: [['none', '없음'], ['dot', '콩코'], ['tri', '세모코']],
    mouth: [['none', '없음'], ['smile', '미소'], ['line', '새침'], ['pout', '뾰로통'], ['open', '활짝'], ['o', '오']],
    cheek: [['none', '없음'], ['freckle', '주근깨']],
    skin: [['peach', '살구', '#ffd096'], ['fair', '밝은', '#ffe2c4'], ['honey', '꿀빛', '#e9b27c'], ['chestnut', '밤빛', '#c48a5c'], ['cocoa', '카카오', '#8f5d3e']],
    outfit: [['dress', '원피스'], ['knit', '니트'], ['hoodie', '후드'], ['overall', '멜빵'], ['raincoat', '비옷'], ['hanbok', '한복'], ['uniform', '교복'], ['varsity', '야구점퍼'], ['flannel', '체크셔츠'], ['octee', '문어 티'], ['shirt', '셔츠'], ['jersey', '운동복'], ['sailor', '세일러', null, 24], ['fisher', '어부 니트', null, 22], ['windbreak', '바람막이', null, 20], ['cardigan', '가디건', null, 18], ['suit', '정장', null, 36]],   /* 넷째 값 = 가게 값 (조개) — 장면 목록의 shop 과 같게 */
    shoes: [['flat', '단화'], ['boot', '부츠'], ['sneaker', '운동화'], ['loafer', '로퍼'], ['hightop', '하이탑', null, 14], ['sandal', '샌들']],
    acc: [['none', '없음'], ['ribbon', '리본'], ['beret', '베레모'], ['glasses', '동글안경'], ['catears', '고양이귀'], ['strawhat', '밀짚모자'], ['cap', '야구모자', null, 4], ['bandana', '두건'], ['headphones', '헤드폰', null, 20], ['scarf', '목도리', null, 5], ['sqglasses', '네모안경'], ['bag', '작은 가방', null, 16]]
  };
  /* 11-21: 새로 시작하는 사람의 모습 (DEFAULT) 과 이번 판 전의 기본 (LEGACY — 이미 있던 모습의 빈 칸 · 모르는 id 는 이쪽으로: 저장된 모습이 그대로 보인다). 장면의 PLAYER_DEFAULT · PLAYER_LEGACY 와 같은 값 */
  var PLAYER_FALLBACK_DEFAULT = { hair: 'tousle', bangs: 'spiky', hairColor: 'brown', skin: 'peach', eyes: 'round', eyeColor: 'dark', nose: 'tri', mouth: 'smile', cheek: 'none', outfit: 'octee', shoes: 'sneaker', acc: 'none', brow: 'soft', body: 'a' };
  var PLAYER_FALLBACK_LEGACY = { hair: 'bob', bangs: 'spiky', hairColor: 'blonde', skin: 'peach', eyes: 'round', eyeColor: 'dark', nose: 'tri', mouth: 'smile', cheek: 'none', outfit: 'dress', shoes: 'flat', acc: 'ribbon', brow: 'none', body: 'a' };
  function playerLegacy() { return (typeof SCENE3D !== 'undefined' && isObj(SCENE3D.PLAYER_LEGACY)) ? SCENE3D.PLAYER_LEGACY : PLAYER_FALLBACK_LEGACY; }
  function playerParts() {   /* → { hair: [{id, name}], hairColor: [{id, name, hex}], … } 범주마다 1개 이상 */
    var P = (typeof SCENE3D !== 'undefined' && isObj(SCENE3D.PLAYER_PARTS)) ? SCENE3D.PLAYER_PARTS : null, out = {};
    PLAYER_CATS.forEach(function (c) {
      var k = c[0], list = P && Array.isArray(P[k]) ? P[k].filter(function (x) { return isObj(x) && typeof x.id === 'string'; }) : [];
      out[k] = list.length ? list : PLAYER_FALLBACK[k].map(function (x) { return { id: x[0], name: x[1], hex: x[2] || undefined, tags: [], shop: x[3] ? { price: x[3] } : null }; });
    });
    return out;
  }
  function normalizePlayer(cfg) {   /* 아는 범주만 · 모르는 id 는 기본값으로 (장면의 setPlayer 와 같은 규칙) */
    var P = playerParts(), D = (typeof SCENE3D !== 'undefined' && isObj(SCENE3D.PLAYER_DEFAULT)) ? SCENE3D.PLAYER_DEFAULT : PLAYER_FALLBACK_DEFAULT, out = {};
    cfg = isObj(cfg) ? cfg : {};
    if (Object.keys(cfg).length) D = playerLegacy();   /* 11-21: 이미 있는 모습의 빈 칸은 예전 기본으로 (빈 것 = 새 사람만 새 기본) */
    PLAYER_CATS.forEach(function (c) {
      var k = c[0], ids = P[k].map(function (x) { return x.id; }), v = cfg[k], d = ids.indexOf(D[k]) >= 0 ? D[k] : ids[0];
      out[k] = (typeof v === 'string' && ids.indexOf(v) >= 0) ? v : d;
    });
    return out;
  }
  function playerDefault() { return normalizePlayer(null); }
  function defaults() {
    return {
      v: 2,
      /* color = 지금 몸 색 (읽는 곳은 이것 하나) · colors = 바뀐 기록 [{ at, date, color, how: first|salon|dev, by, ask? }] 오래된 것부터.
         새 기록은 colors 가 비어 있고 첫 실행 창(이름 저장)이 첫 줄을 넣는다 (docs/SALON.md §7) */
      octopus: { name: null, born: null, trips: 0, invites: 0, days: [], affinity: {}, visits: {}, state: 'idle', color: DEFAULT_COLOR, colors: [] },
      room: { lantern: 0, souvenirs: [], posterOrder: [] },
      trips: [],
      notes: {},   /* §17.1 방마다 최근 메모 1개: { nodeId: { text, tripId, date } } */
      curiosityNotes: [],   /* 호기심 메모 (docs/CURIOSITY_NOTES.md): [{ id:'cn_…', text, about, by, model?, session(여행 id), at, status:'active'|'set_down', setDownAt }] — 오래된 것부터 */
      salon: { asks: [] },   /* 미용실 물음 (js/salon.js 머리말의 모양) — 하루 한 번, 오래된 것부터 */
      /* octColor 는 octopus.color 의 사본 (옛 코드 · 낡은 탭이 없는 값을 빨강으로 읽어 모두의 문어를 몰래 빨갛게 만들지 않게). 앱은 읽지 않는다 */
      settings: { motion: 'auto', thumbs: true, lastSeen: null, octColor: DEFAULT_COLOR, flipped: false, palette: paletteDefault(), style: 'toy', shader: 'warm', pixelFont: false, albumSeen: 0, player: playerDefault() }   /* 기본: 부드러운 동화 3D + 둥근 UI */
    };
  }
  var S = defaults();
  var warned = false, lastSaved = null;
  /* 쿼터 초과 때 쓰는 저장용 사본: 최근 keep 개를 뺀 끝난 여행의 events 만 비운다 (영수증·포스터·요약은 남김). 메모리의 S 는 건드리지 않는다. 비울 게 없으면 null.
     그 여행의 noteOut 도 이미 호기심 메모(S.curiosityNotes, 같은 session)로 옮겨 적혔으면 사본에서 뺀다 — 모델이 쓴 글은 메모 쪽에 원문 그대로 한 벌 남는다
     (noteOut 은 반영할 때 한 번만 읽힌다: applyNotes). 메모 자체는 줄이지도 지우지도 않는다 (원문 보존 · 앨범은 전부 — CURIOSITY_NOTES 원칙 4) */
  var SLIM_KEEP = [100, 30, 10, 1];   /* 점점 작게 — 가장 최근 여행(방금 반영한 것)의 이벤트는 끝까지 남긴다 */
  function slimJSON(keep) {
    var n = S.trips.length, cut = 0, noted = {};
    S.curiosityNotes.forEach(function (x) { noted[x.session] = 1; });
    var trips = S.trips.map(function (t, i) {
      if (i >= n - keep || t.status !== 'done') return t;
      var ev = !!(t.events && t.events.length), no = t.noteOut != null && !!noted[t.id];
      if (!ev && !no) return t;
      cut++; var c = Object.assign({}, t); if (ev) c.events = []; if (no) delete c.noteOut; return c;
    });
    var o = { trips: trips }, salon = slimAsks(), meals = slimMeals();
    if (salon) { cut++; o.salon = salon; }
    if (meals) { cut++; o.user = meals; }   /* 11-18 식탁 기록도 같은 규칙 (MEAL.slim — 말은 안 뺀다) */
    return cut ? JSON.stringify(Object.assign({}, S, o)) : null;
  }
  /* 미용실 물음 (docs/SALON.md §7.6): 저장 사본에서만 1년 넘은 물음의 seed · raw 를 뺀다. 고른 이의 말(line)은 절대 안 뺀다. 뺄 게 없으면 null */
  function slimAsks() {
    var asks = S.salon && Array.isArray(S.salon.asks) ? S.salon.asks : [], old = keyAdd(todayKey(), -365), n = 0;
    var out = asks.map(function (a) {
      if (!a || typeof a.date !== 'string' || !(a.date < old) || (a.seed == null && a.raw == null)) return a;
      n++; var c = Object.assign({}, a); delete c.seed; delete c.raw; return c;
    });
    return n ? Object.assign({}, S.salon, { asks: out }) : null;
  }
  var trial = false;   /* 11-13 (재검증 C4): 불러오기의 '먼저 그려 보기' 동안은 쓰지 않는다 (renderAll → weekState 가 저장했다 — 검사 · lastSeen 자르기 전에 파일이 저장소 · 다른 탭으로) */
  /* 12-11 기록 지키기 (js/keep-save.js · 점검 rel-02): 이름이 생긴 기록을 처음 저장할 때 한 번 브라우저에 '지우지 말아 줘' 를 부탁한다 (묻는 창 없는 브라우저만) */
  var keepAsked = false;
  function keepAsk() { if (keepAsked || !storeOK || !S || !S.octopus || !S.octopus.name || !window.KEEPSAVE) return; keepAsked = true; try { KEEPSAVE.ask(navigator); } catch (e) { /* 없어도 그대로 */ } }
  function keepEnv() { return { ios: KEEPSAVE.isIOS(navigator), standalone: KEEPSAVE.isStandalone(window), kept: KEEPSAVE.kept() }; }
  function keepLine() { return window.KEEPSAVE ? KEEPSAVE.line(keepEnv()) : ''; }
  /* 아이폰 사파리에서만 한 번 (기기마다 · ppolppol_ui 'keepTip'): 함께한 날이 쌓이고 아직 지켜지지 않은 기록이면 내보내기를 알려 준다. 부탁 결과가 아직이면 다음 부팅에 */
  function keepTip() {
    if (!window.KEEPSAVE || KEEPSAVE.state() === 'asking' || KEEPSAVE.state() === 'unknown') return;
    var o = keepEnv(); o.days = (S.octopus.days || []).length; o.shown = !!uiPref().keepTip;
    if (!KEEPSAVE.tipDue(o)) return;
    setUiPref('keepTip', 1); toast(KEEPSAVE.TEXT.tip);
  }
  function save() {
    if (trial) return false;
    dyeMirror();   /* 11-18: 예전 칸 dye 를 지금 입은 옷의 색으로 (옛 빌드 탭이 읽는다 · dyeAdopt 의 기준) */
    /* 12-11: 다른 탭이 방금 다른 문어의 기록 (전체 초기화 · 불러오기 — born 이 다름) 을 썼는데 그 storage 알림이 아직 이 탭에 안 왔으면, 여기서 옛 문어를 덮어쓰면
       지운 기록이 되살아난다 (탭 A 의 저장 → 저장소엔 옛 기록 · A 는 뒤늦게 새 기록을 받음: walk-free §7 '초기화한 기록에 옛 산책'). 쓰기 전에 한 번 보고, 그렇다면 쓰지 않고 그쪽을 받는다.
       같은 문어의 다른 탭 저장은 그대로 둔다 (그건 storage 알림에서 여행을 다시 얹는 규칙이 맡는다) */
    if (storeOK && lastSaved) {
      var cur = store.get(KEY);
      if (cur && cur !== lastSaved) { var co = parseState(cur), lo = parseState(lastSaved), mineB = S.octopus.born || 0;   /* 이 탭이 스스로 문어를 바꾼 저장 (이 탭의 초기화 · 불러오기) 은 막지 않는다: 지난 저장과 같은 문어일 때만 본다 */
        if (co && co.octopus && lo && lo.octopus && (lo.octopus.born || 0) === mineB && (co.octopus.born || 0) !== mineB && seenOf(co) > seenOf(lo) && !leftOct(co)) { takeRemote(cur, co); return false; } }   /* 그쪽이 더 나중에 쓴 것일 때만 (불러오기 직후 늦게 온 옛 기록은 storage 알림 규칙처럼 받지 않는다) */
    }
    S.settings.lastSeen = Math.max(Date.now(), seenOf(S) + 1);   /* 단조 증가: 같은 ms 안의 연속 저장도 순서가 남는다 */
    var json = JSON.stringify(S);
    mirrorSet(json);
    if (!storeOK) { mem[KEY] = json; if (!warned) { warned = true; quietWarn('이 브라우저에선 벽이 오늘만 남아'); } return false; }
    try { localStorage.setItem(KEY, json); lastSaved = json; keepAsk(); return true; }
    catch (e) {
      if (isQuota(e)) {
        for (var k = 0, prev = null; k < SLIM_KEEP.length; k++) {
          var slim = slimJSON(SLIM_KEEP[k]); if (!slim || slim === prev) continue; prev = slim;
          try { localStorage.setItem(KEY, slim); lastSaved = slim; return true; } catch (e2) { if (!isQuota(e2)) break; }
        }
      }
      mem[KEY] = json;
      if (!warned) { warned = true; quietWarn('기록을 저장하지 못했어. 새로고침하면 사라질 수 있어.'); }
      return false;
    }
  }
  /* 읽을 수 없는(JSON 이 아닌) 기록은 덮어쓰기 전에 ppolppol_v2_corrupt_<시각> 으로 옮겨 둔다 (원래 키는 비움 → 다음 부팅에 또 복사·경고하지 않고, 꽉 찬 저장소에서도 자리가 난다).
     옮기지 못했으면 제자리에 되돌린다 */
  function setAsideBroken(raw) {
    store.remove(KEY);
    try { if (store.set(KEY + '_corrupt_' + Date.now(), raw)) return true; } catch (e) { /* 아래 */ }
    try { store.set(KEY, raw); } catch (e) { /* noop */ }
    return false;
  }
  function load() {
    var raw = store.get(KEY), stored = parseState(raw), mirrored = parseState(mirrorGet());
    var broken = !!raw && !stored, kept = broken && setAsideBroken(raw);
    /* 같은 탭 미러가 더 새롭다(= 새로고침 직후 스냅숏이 비었거나 뒤처졌다) → 미러로 복구하고 localStorage 에 다시 적는다 */
    if (mirrored && (!stored || seenOf(mirrored) > seenOf(stored))) { S = normalize(mirrored); dyeAdopt(); save(); return S; }   /* 11-18 (검증): 받아들이기 (dyeAdopt) 가 저장 (dyeMirror) 보다 먼저 — 거꾸로면 옛 빌드 탭이 물들인 색이 이 길에서 지워졌다 */
    if (stored) { S = normalize(stored); lastSaved = raw; return S; }
    if (broken) quietWarn(kept ? '기록을 읽지 못했어. 원본은 따로 남겨 뒀어.' : '기록을 읽지 못했어. 새로 시작할게.');
    var v1 = store.get(KEY_V1);
    if (v1) { S = normalize(migrateV1(v1)); save(); return S; }   /* 옮긴 결과도 normalize 를 지난다 (몸 색 '처음' 줄 · 미용실 칸 — docs/SALON.md §1.4) */
    S = defaults();
    return S;
  }
  /* 개발 모드: 데모 조작 패널(#demo)과 그 안 룩 설정은 플레이어에게 보이지 않는다. ?dev=1 (이 탭 동안 sessionStorage 에 기억) · localhost/127.0.0.1 · file:// 에서만 */
  var DEV_KEY = 'ppolppol_dev';
  var DEV = (function () {
    var q = null; try { q = new URLSearchParams(location.search).get('dev'); } catch (e) { /* 옛 브라우저 */ }
    try { if (q === '1') sessionStorage.setItem(DEV_KEY, '1'); else if (q === '0') sessionStorage.removeItem(DEV_KEY); } catch (e) { /* 저장소 없음: 이 페이지만 */ }
    if (q === '1') return true;
    if (q === '0') return false;
    if (location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return true;
    try { return sessionStorage.getItem(DEV_KEY) === '1'; } catch (e) { return false; }
  })();
  /* 드러내 놓은 개발 모드: 이 탭에 ?dev=1 을 직접 붙였을 때만 (같은 탭 sessionStorage 기억 포함, ?dev=0 이면 끔). file:// · localhost 의 자동 DEV 로는 안 켜진다 —
     README 가 file:// 와 dist/ppolppol.html 을 노는 방법으로 안내하기 때문 (docs/SALON.md §1.2). 미용실이 더하는 개발용 칸(몸 색 바로 바꾸기 · 다음 미용실 대답)만 이걸 본다.
     #demo 패널 · 힌트 칸은 예전 규칙(DEV) 그대로 */
  var DEV_EXPLICIT = (function () {
    var q = null; try { q = new URLSearchParams(location.search).get('dev'); } catch (e) { /* 옛 브라우저 */ }
    if (q === '1') return true;
    if (q === '0') return false;
    try { return sessionStorage.getItem(DEV_KEY) === '1'; } catch (e) { return false; }   /* DEV 가 위에서 ?dev=1 을 이 탭에 적어 둔다 */
  })();
  /* 작은 UI 기억 (데모 펼침 등) — 뷰어별, 기록과 분리 */
  var UI_KEY = 'ppolppol_ui';
  function uiPref() { try { var o = JSON.parse(store.get(UI_KEY) || 'null'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; } }
  function setUiPref(k, v) { var o = uiPref(); o[k] = v; try { store.set(UI_KEY, JSON.stringify(o)); } catch (e) { /* noop */ } }
  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  /* 붙은 포스터(끝난 여행) 가운데 가장 늦은 endedAt — 앨범 점 기준 (settings.albumSeen) 과 비교한다 */
  function postersEnd(trips) { return (trips || []).reduce(function (m, t) { return t && t.poster && t.status === 'done' ? Math.max(m, t.endedAt || 0) : m; }, 0); }
  function normalize(s) {
    var d = defaults();
    s = s || {};
    var seen0 = isObj(s.settings) ? s.settings.albumSeen : undefined;   /* 합치기 전에: 기본값(0)이 '처음 읽는 옛 기록' 판단을 가리지 않게 */
    var pl0 = isObj(s.settings) ? s.settings.player : undefined;   /* 11-21: 합치기 전의 내 모습 (없으면 아래에서 예전 기본으로 — 새 기본 모습이 옛 기록의 캐릭터를 바꾸지 않게) */
    var color0 = isObj(s.octopus) ? s.octopus.color : undefined;   /* 같은 까닭: 기본 몸 색(빨강)이 옛 기록의 settings.octColor (미용실 전 설정에서 고른 색)를 가리지 않게 */
    s.v = 2;
    s.octopus = Object.assign(d.octopus, s.octopus || {});
    if (!/^#[0-9a-f]{6}$/i.test(color0 || '')) delete s.octopus.color;   /* 없거나 깨졌으면 SALON.normalize 가 colors 마지막 → 사본 → 빨강 순으로 정한다 */
    s.room = Object.assign(d.room, s.room || {});
    s.settings = Object.assign(d.settings, s.settings || {});
    /* 손으로 고친·반쯤 깨진 기록: 객체가 아닌 여행·이벤트·정류장·기념품은 버린다 (그리다 멈추지 않게) */
    s.trips = Array.isArray(s.trips) ? s.trips.filter(isObj) : [];
    s.trips.forEach(function (t) {
      t.events = Array.isArray(t.events) ? t.events.filter(isObj) : [];
      if (!isObj(t.hint)) t.hint = { raw: '' };
      if (t.receipt != null && !isObj(t.receipt)) t.receipt = null;
      if (t.receipt && t.receipt.stops != null) t.receipt.stops = Array.isArray(t.receipt.stops) ? t.receipt.stops.filter(isObj) : [];
    });
    if (!isObj(s.notes)) s.notes = {};
    s.curiosityNotes = Array.isArray(s.curiosityNotes) ? s.curiosityNotes.filter(function (n) { return isObj(n) && typeof n.id === 'string' && typeof n.text === 'string' && n.text.trim(); }) : [];
    s.curiosityNotes.forEach(function (n) { if (n.status !== 'set_down') { n.status = 'active'; n.setDownAt = null; } if (!isObj(n.about)) n.about = null; });
    /* 앨범 점 기준 (마지막으로 앨범을 연 때까지 붙은 포스터의 endedAt): 처음 읽는 옛 기록은 이미 있는 포스터를 '본 것'으로 → 업데이트만으로 점이 뜨지 않게 */
    /* (새 기록은 defaults() 에서 0 으로 시작해 첫 저장에 같이 적힌다 → 새로고침해도 아직 안 본 포스터의 점이 그대로) */
    if (typeof seen0 !== 'number' || !isFinite(seen0)) s.settings.albumSeen = postersEnd(s.trips);
    if (!Array.isArray(s.octopus.days)) s.octopus.days = [];
    s.room.souvenirs = Array.isArray(s.room.souvenirs) ? s.room.souvenirs.filter(isObj) : [];
    if (!Array.isArray(s.room.posterOrder)) s.room.posterOrder = [];
    if (!isObj(s.octopus.affinity)) s.octopus.affinity = {};
    if (!isObj(s.octopus.visits)) s.octopus.visits = {};
    s.room.lantern = clamp(s.room.lantern | 0, 0, 8);
    if (s.settings.claudeRoom != null && !(isObj(s.settings.claudeRoom) && /^[A-Za-z0-9_-]{32,64}$/.test(s.settings.claudeRoom.key || '') && /^https:\/\/[^\s"<>]+\/api\/mcp\/[A-Za-z0-9_-]{32,64}$/.test(s.settings.claudeRoom.mcp || ''))) s.settings.claudeRoom = null;
    if (PALETTES_UI.map(function (p) { return p[0]; }).indexOf(s.settings.palette) < 0) s.settings.palette = paletteDefault();
    if (['warm', 'sunset', 'vivid', 'clean'].indexOf(s.settings.shader) < 0) s.settings.shader = 'warm';
    /* 몸 색 · 미용실 (docs/SALON.md §7.2): colors 걸러 내기 · 지금 색(octopus.color, 사본 settings.octColor 도 맞춤) · 이미 놀던 기록은 지금 색 그대로 '처음' 줄 (by migrated) ·
       깨진 물음 버리기 · 오늘보다 앞선 기다림은 대답 없음으로 닫기 · 같은 날 물음이 둘이면 이른 것. 모델 말은 한 글자도 안 바꾼다 */
    if (SAL) SAL.normalize(s, { todayKey: todayKey });
    else {   /* js/salon.js 가 없을 때 (옛 번들 등): 예전 규칙 — 색 하나만 맞춘다 */
      s.octopus.color = /^#[0-9a-f]{6}$/i.test(s.octopus.color || '') ? s.octopus.color.toLowerCase() : /^#[0-9a-f]{6}$/i.test(s.settings.octColor || '') ? s.settings.octColor.toLowerCase() : DEFAULT_COLOR;
      s.settings.octColor = s.octopus.color;
      if (!Array.isArray(s.octopus.colors)) s.octopus.colors = [];
      if (!isObj(s.salon) || !Array.isArray(s.salon.asks)) s.salon = { asks: [] };
    }
    s.settings.player = normalizePlayer(isObj(pl0) ? pl0 : s.octopus.born ? playerLegacy() : null);   /* 옛 기록(player 없음) · 손으로 고친 id 는 기본값으로 */
    if (window.SEASON_BOX) SEASON_BOX.normalize(s);   /* 12-11 계절 상자: S.user.seasonBox (추가만 하는 줄 · 모르는 가구 id 는 그대로 — js/season-box.js) */
    if (window.FESTIVAL) FESTIVAL.normalize(s);   /* 12-14 철 · 축제 · 생일: S.user.festival (추가만 하는 줄 — js/festival.js) */
    if (window.BADGES) BADGES.normalize(s);   /* 12-11 배지 v0: S.user.badges (살림 칸 · 추가만 하는 줄 · 모르는 칸은 그대로 — js/badges.js) */
    if (window.FRIENDSHIP) FRIENDSHIP.normalize(s);   /* 12-12 이웃과의 사이 v0: S.user.story.friends (제자리에서 채운다 · 모르는 칸은 그대로 — js/friendship.js) */
    if (window.GATHERING) GATHERING.normalize(s);   /* 12-14 동숲식 2단계 채집: S.user.gather (하루 횟수 · 잡은 것 · 처음 본 날 — js/gathering.js) */
    if (window.GARDEN) GARDEN.normalize(s);   /* Phase 3 마당 텃밭: S.user.farm (계절 작물 수확 바구니 · 조기 밭 확장 — js/garden.js) */
    if (window.TALK) TALK.normalize(s);   /* 12-11 돌아와서 대화: S.talk (엉터리 줄 거르기 · 500 줄) */
    return s;
  }

  /* ───────────────────────── migrate v1 → v2 (§8) ───────────────────────── */
  function migrateV1(raw) {
    var d = defaults(), old = null;
    try { old = JSON.parse(raw); } catch (e) { old = null; }
    if (!old) return d;
    var oc = old.octopus || {}, room = old.room || {}, cur = old.currency || {};
    d.octopus.name = oc.name || null;
    d.octopus.born = Date.now();
    d.octopus.trips = oc.total_trips | 0;
    d.octopus.invites = cur.hearts | 0;
    d.room.lantern = clamp(room.light_level | 0, 0, 8);
    (old.posters || []).forEach(function (p, i) {
      var ts = p.ts || Date.now();
      var id = 'trip_legacy_' + (p.id || i);
      d.trips.push({
        id: id, date: dateKey(new Date(ts)), seq: i + 1, seed: hash(id), kind: 'out', by: 'legacy',
        hint: { raw: '', match: { kind: 'none' }, followed: 'none' }, status: 'done', startedAt: ts, endedAt: ts,
        events: [], receipt: null,
        poster: { type: 'poster', title: p.title || '옛 포스터', line: '(복원된 포스터 · 기록 없음)', sticker: null, scene: 'home',
          stickerPos: { x: 70, y: 28, rot: -6 }, thumb: null, paper: 0 }
      });
      d.room.posterOrder.push(id);
    });
    try { store.set(KEY_V1_BAK, raw); store.remove(KEY_V1); } catch (e) { /* 이름 바꾸기 실패해도 진행 */ }
    d.settings.albumSeen = postersEnd(d.trips);   /* 옮겨 온 옛 포스터는 이미 본 것 (업데이트만으로 앨범 점이 뜨지 않게 — normalize 와 같은 규칙) */
    return d;
  }

  /* ───────────────────────── assets (manifest + 인라인 플레이스홀더) ───────────────────────── */
  var DEFAULT_MANIFEST = {
    'bg.room': 'assets/bg/room.svg',
    'window.rain': 'assets/window/rain.svg', 'window.drizzle': 'assets/window/drizzle.svg', 'window.stars': 'assets/window/stars.svg',
    'item.moss': 'assets/items/moss.svg', 'item.crate': 'assets/items/crate.svg', 'item.candle': 'assets/items/candle.svg',
    'item.blanket': 'assets/items/blanket.svg', 'item.board': 'assets/items/board.svg', 'item.shelf': 'assets/items/shelf.svg', 'item.curtain': 'assets/items/curtain.svg'
  };
  for (var li = 0; li <= 8; li++) DEFAULT_MANIFEST['light.lantern' + li] = 'assets/light/lantern' + li + '.svg';
  DEFAULT_MANIFEST['lantern.off'] = 'assets/lantern/off.svg'; DEFAULT_MANIFEST['lantern.on'] = 'assets/lantern/on.svg';
  ['hands', 'sea', 'sky', 'signs', 'numbers', 'sounds', 'home', 'mind', 'wild'].forEach(function (sc) { DEFAULT_MANIFEST['scene.' + sc] = 'assets/scenes/' + sc + '.svg'; });
  if (W && W.souvenirs) Object.keys(W.souvenirs).forEach(function (id) { DEFAULT_MANIFEST['souvenir.' + id] = 'assets/souvenirs/' + id + '.svg'; });
  /* tools/bundle.js 가 만든 단일 파일에서는 window.ASSETS_INLINE (key → {src:'data:…'}) 이 먼저 정의된다 → fetch 없이 그걸 쓴다 */
  window.ASSETS = window.ASSETS || Object.assign({}, DEFAULT_MANIFEST, (window.ASSETS_INLINE && typeof window.ASSETS_INLINE === 'object') ? window.ASSETS_INLINE : {});
  function assetPath(key) {
    var v = window.ASSETS && window.ASSETS[key];
    if (!v) return null;
    if (typeof v === 'string') return v;
    return v.src || v.path || v.file || v.url || null;
  }
  function loadManifest() {
    if (window.ASSETS_INLINE) return Promise.resolve(false);   /* 번들: 이미 인라인됨 */
    if (typeof fetch !== 'function' || location.protocol === 'file:') return Promise.resolve(false);   /* file:// 에서는 내장 기본 매니페스트만 */
    return fetch('assets/manifest.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('manifest'); return r.json(); })
      .then(function (m) {
        var map = (m && m.assets) ? m.assets : m;
        if (!map || typeof map !== 'object') return false;
        Object.keys(map).forEach(function (k) {
          var v = map[k];
          if (typeof v === 'string') window.ASSETS[k] = v;
          else if (v && typeof v === 'object') window.ASSETS[k] = v.src || v.path || v.file || v.url || window.ASSETS[k];
        });
        return true;
      }).catch(function () { return false; });
  }
  var PH = (typeof SCENE2D !== 'undefined' && SCENE2D.PH) || {};   /* 2D 플레이스홀더 SVG 는 js/scene2d.js 로 옮겼다 */

  /* ───────────────────────── scene (SCENE3D | SCENE2D 브리지, §7.0 §13) ───────────────────────── */
  var scene = null, sceneMode = '2d';
  /* salon = 미용실 거울 코너 (docs/SALON.md §2.1): 상자와 같은 날 (두 번째로 초대한 날) 귀가 연출의 소품 순간에 말없이 나타난다 (거울이 생긴 날 문어 줄은 없다 — 복지 MUST 7) */
  var ITEM_LEVEL = { moss: 1, crate: 2, candle: 3, blanket: 4, board: 5, shelf: 7, curtain: 8, salon: (SAL && SAL.MIRROR_LEVEL) || 2 };
  var LOOK_KEY = 'ppolppol_look';
  function itemsFor(lv) { return Object.keys(ITEM_LEVEL).filter(function (k) { return lv >= ITEM_LEVEL[k]; }); }
  /* 날씨: 등불 아크(6 가는 비, 7 맑음) → 8칸 뒤에는 날짜 시드 (1~2월엔 눈) */
  /* 테스트 훅 (tools/look-shots.js): window.__ppolLook = { hour, lantern, weather, octState, anchor, palette, key, fill } — 있을 때만 시각·날씨·등불·초기 자세·팔레트·키/필 비율을 고정 */
  function lookHook() { var h = window.__ppolLook; return (h && typeof h === 'object') ? h : null; }
  /* 12-11 (트랙 C 정리): 여기 있던 `lookNow` (저장된 룩 + 훅의 key/fill) 는 11-14 부터 모습 시트 쪽의 같은 이름 함수가 이겨 닿지 않았다 → 지웠다
     (동작 그대로: 장면 옵션 · 데브 슬라이더도 그 이름으로는 시트 짝이 불린다). 저장된 룩 · __ppolLook.key/fill 을 장면에 넣을 일이 생기면
     sceneOpts 의 look 에 readLook() · lookHook() 을 직접 넘긴다 (지금은 장면이 LIGHTS.day 기본값으로 시작한다 · loadLook 은 DEV 에서만 값을 낸다) */
  function weatherFor(lv) {
    var hk = lookHook(); if (hk && hk.weather) return hk.weather;
    if (lv < 6) return 'rain';
    if (lv < 7) return 'drizzle';
    if (lv < 8) return 'clear';
    var r = mkRng(hash('wx|' + todayKey()))(), m = new Date().getMonth();
    if ((m === 0 || m === 1) && r < 0.35) return 'snow';
    return r < 0.4 ? 'rain' : r < 0.65 ? 'drizzle' : 'clear';
  }
  function hourNow() { var hk = lookHook(); if (hk && typeof hk.hour === 'number') return hk.hour; var d = new Date(); return d.getHours() + d.getMinutes() / 60; }
  function paletteNow() { var hk = lookHook(); return (hk && typeof hk.palette === 'string') ? hk.palette : S.settings.palette; }   /* __ppolLook.palette 는 저장하지 않고 장면에만 */
  function setPalette(name) {
    if (PALETTES_UI.map(function (p) { return p[0]; }).indexOf(name) < 0) return;
    S.settings.palette = name; save(); if (scene) { scene.setPalette(name); refreshPortraits(); }
    document.querySelectorAll('[data-pal]').forEach(function (b) { chipOn(b, b.dataset.pal === name); });
    renderSwatch();
  }
  /* 4갈래 칩 줄 (즉흥 / Apollo / Endesga / Resurrect): 설정 시트(개발 모드에서만) + 데모 패널 공용 */
  function paletteChips(id) {
    var row = h('div', { class: 'filters', role: 'group', 'aria-label': '팔레트', id: id });
    PALETTES_UI.forEach(function (p) {
      var b = h('button', { type: 'button', class: 'fchip' + (S.settings.palette === p[0] ? ' on' : ''), 'aria-pressed': String(S.settings.palette === p[0]), 'data-pal': p[0], text: p[1] });
      b.addEventListener('click', function () { setPalette(p[0]); });
      row.appendChild(b);
    });
    return row;
  }
  function readLook() { try { var o = JSON.parse(store.get(LOOK_KEY) || 'null'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; } }
  /* 룩 설정(픽셀·디더·시점·광·계절 지정)은 데모 패널(개발용)에서만 만든다 → 개발 모드에서만 따른다. 플레이어 화면은 늘 기본값 (저장해 둔 값은 지우지 않는다) */
  function loadLook() { return DEV ? readLook() : {}; }
  function saveLook(o) { try { store.set(LOOK_KEY, JSON.stringify(o)); } catch (e) { /* noop */ } }
  /* 계절 (DESIGN §15.3): 기본 = 실제 날짜(월). 데모 패널 칩으로 지정하면 룩 설정(ppolppol_look.season)에 남는다. 테스트 훅 __ppolLook.season 이 있으면 그게 먼저 (저장 X) */
  var SEASONS_UI = [['auto', '자동'], ['spring', '봄'], ['summer', '여름'], ['autumn', '가을'], ['winter', '겨울']];
  var SEASON_KO = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
  function validSeason(x) { return ['spring', 'summer', 'autumn', 'winter'].indexOf(x) >= 0 ? x : null; }
  function seasonPref() { var hk = lookHook(); return validSeason(hk && hk.season) || validSeason(loadLook().season) || undefined; }   /* undefined = 자동 (장면이 월로 정한다) */
  function seasonMode() { return (scene && typeof scene.seasonMode === 'function') ? scene.seasonMode() : (seasonPref() || 'auto'); }
  function seasonLine() {
    var cur = (scene && typeof scene.season === 'function') ? scene.season() : null, mode = seasonMode();
    return '계절: ' + (SEASON_KO[cur] || '?') + ' (' + (mode === 'auto' ? '실제 날짜' : '지정') + ')';
  }
  function setSeasonPref(x) {
    var v = validSeason(x) || 'auto', o = readLook();
    if (v === 'auto') delete o.season; else o.season = v;
    saveLook(o);
    if (scene && typeof scene.setSeason === 'function') scene.setSeason(v);
    document.querySelectorAll('[data-season]').forEach(function (b) { chipOn(b, b.dataset.season === v); });
    var ln = $('dv-season-line'); if (ln) ln.textContent = seasonLine();   /* 데모 패널의 계절 한 줄 (예전 방 보기에 있던 것) */
  }
  function seasonChips(id) {   /* 자동 / 봄 / 여름 / 가을 / 겨울 — 데모 패널 (개발용 지정) */
    var row = h('div', { class: 'filters', role: 'group', 'aria-label': '계절', id: id }), cur = seasonMode();
    SEASONS_UI.forEach(function (p) {
      var b = h('button', { type: 'button', class: 'fchip' + (cur === p[0] ? ' on' : ''), 'aria-pressed': String(cur === p[0]), 'data-season': p[0], text: p[1] });
      b.addEventListener('click', function () { setSeasonPref(p[0]); });
      row.appendChild(b);
    });
    return row;
  }
  function sceneOpts() {
    return {
      pixelSize: 3, color: S.octopus.color, lantern: S.room.lantern, items: itemsFor(S.room.lantern), weather: weatherFor(S.room.lantern), hour: hourNow(),
      posters: [], souvenirs: [], reducedMotion: reduced(), speed: speed(), assetPath: assetPath, octEl: $('oct'), look: lookNow(), palette: paletteNow(), season: seasonPref(), player: S.settings.player,
      on: {
        posterTap: function (id) { openPoster(id); },
        mine: function (ev) { if (window.CAVE_UI && CAVE_UI.onMine) CAVE_UI.onMine(ev); },   /* 실시간 광산 이벤트 (js/scene3d.js MINE3D → js/cave-ui.js) */
        souvenirTap: function (sv) { if (sv.tripId && tripById(sv.tripId)) { if (!salonActive) say((sv.name || sv.id) + ' — 이거 가져온 날', 'idle', 1800, { icon: souvenirIcon(sv.id) }); openPoster(sv.tripId, true); } },   /* 이름 + 말풍선에 기념품 픽셀 그림 (미용실 연출 중엔 말풍선 없이 — 문어가 고른 대답을 덮지 않는다) */
        albumTap: function () { openAlbum(); },   /* 2D 벽의 '+N' (앨범으로) */
        pet: pet,
        tap: tapOct,   /* 글자만 (예전 '…zZ' · '?' 는 기호로 읽혀 뺐다 — 주인 11-07). 깨어 있으면 그날 마지막 차례 한 줄 (11-08) */
        windowTap: function () {
          if (oct.busy || salonActive || octAtTable()) return;   /* 미용실 연출 중엔 창문으로 걷지 않는다 · 11-18 식탁에 앉아 있어도 */
          if (window.AUDIO) AUDIO.on('window_tap');   /* 12-10: 창문 톡 (audio/manifest.json interaction.window_tap) — 자는 중에도 톡은 났다 */
          if (oct.state === 'sleep') { bubble(SLEEP_SAY, 1500, 'sleep'); return; }   /* 자는 중엔 깨우지 않는다 (쓰다듬기·탭과 같은 말 · 말풍선만) */
          walkTo('window').then(function () { if (!oct.busy) { octState('idle'); var w = weatherFor(S.room.lantern), hr = new Date().getHours(); say(w === 'clear' ? (hr >= 19 || hr < 6 ? '별이 보여' : '맑네') : w === 'snow' ? '눈이 와' : '비가 와', 'idle', 2000);   /* 11-15 (주인 C6 b): 평소 얼굴 (예전 calm) */ } });
        },
        anchorReached: function () { /* moveTo 의 Promise 로 받는다 */ },
        octUp: function (up, an) { if (!up && an) { oct.anchor = an; if (an !== 'blanket' && restPhase() !== 'up') octPlace('blanket'); } updateSceneDesc(); },   /* 11-12: 위층 ↔ 다락으로 옮겨진 문어 — 다락에 놓인 자리를 앱 자리로 · 장면 설명 다시. 11-13 주인 (OW-3 b): 쉬는 차례면 담요로 (위층에 남아 있던 틈 — 내려가는 전환에 가려 보이지 않는다) */
        octResting: function () { return restPhase() === 'awake'; },   /* 11-12 주인 (검증 W3 (b)): 차례 뒤 깨어 있는 틈 (눕으러 가는 중 포함) 엔 위층에 따라 오르지 않는다 — 잠과 같이. 장면이 오르는 순간에 묻는다 (새로고침 · 다른 탭의 차례도 restPhase 가 안다) */
        place: function () { updateSceneDesc(); },   /* 3D: 의식이 다락 ↔ 집 바깥을 바꾼 순간 (2D 는 runCeremony 의 250 ms 틱이 따라간다). 놀이방에 있는 동안에도 온다 (이야기 장소만 바뀜) */
        door: function (ev) { if (window.AUDIO && ev) AUDIO.on('door', { act: ev.act, room: ev.room }); },   /* 8물결: 방 문이 열리고 닫힐 때 끼익 (장면은 AUDIO 를 부르지 않는다) */
        view: function (v) { syncRoomUI(v); if (v === 'loft') questMark('loft'); else if (v === 'play') questMark('kitchen'); },   /* 8물결: 보이는 장소(다락 · 바깥 · 놀이방)가 바뀐 프레임 */
        playerInput: function (allowed) { stickShow(allowed); },
        /* 11-10 인테리어 v0: 가구를 꾹 눌러 옮기면 자리를 저장 (S.room.layout) · 소파 위 노란 점 = 앉기 */
        furnEdit: function (stt) { furnUI(stt); },   /* 11-15 가구 모드: 열림 · 고름 · 끌기 · 바뀜 · 끝(null) */
        furnSave: function (d) { furnSaved(d); },   /* 저장하기로 닫힘 — 바뀐 가구만 적는다 (11-12 검증 C12: 그대로면 '옮겨 놓기' 가 아니다) */
        tableSpot: function (p) { mealSpots(p); },   /* 11-18 식탁: 내 자리 점 · 문어 자리 위 (부르기 칩) · 요리 (장면 CSS px) */
        sofaSpot: function (p) { var b = $('btn-sofa'); if (!b) return; if (!p) { b.hidden = true; return; } b.style.left = (p.x - 22) + 'px'; b.style.top = (p.y - 22) + 'px'; b.hidden = false; },
        playerDoor: function (to) { if (!roomJob && !busyRoomWalk()) goRoom(to === 'attic' ? 'attic' : to === 'loft' ? 'loft' : to === 'yard' ? 'yard' : 'play', $(to === 'attic' ? (roomNow() === 'loft' ? 'btn-loft-stair' : roomNow() === 'yard' ? 'btn-yard-door' : 'btn-play-door') : to === 'loft' ? 'btn-stair' : to === 'yard' ? 'btn-yard' : 'btn-door'), false); },   /* 문에 닿은 채 걸어 들어감 (장면이 한 번만 쏜다) */   /* 11-08 움직이기: 내 캐릭터를 움직일 수 있는 때가 바뀐 프레임 (바뀔 때만 온다) → 발자국 손잡이 hidden */
        playerStep: function () { if (window.AUDIO) AUDIO.on('step', { who: 'player' }); }   /* 내 캐릭터 한 걸음 (장면은 AUDIO 를 부르지 않는다) — js/audio.js 에 'step' 갈래가 생기면 발소리 step_* (지금은 조용히) */
      }
    };
  }
  var timeTimer = 0;
  function initScene(force2d) {   /* force2d = 3D 를 버리고 2D 로 (sceneLost) */
    var host = $('scene'), opts = sceneOpts();
    if (!force2d && typeof SCENE3D !== 'undefined' && SCENE3D.supported()) {
      opts.onLost = sceneLost;
      /* 3D 칸은 숨은 채로 온다 (index.html 의 hidden). 장면을 만들기 *전에* 먼저 드러낸다 (11-11): 숨은 칸은 0×0 으로 재어져 장면이 320×240 어림 크기로 시작하고,
         진짜 크기는 이 작업이 끝난 뒤 ResizeObserver 로 온다 — 그 사이에 boot 가 시작하는 입장 연출이 어림 크기로 하늘을 지었다. 같은 작업 안이라 그 사이에 그려지는 것은 없다.
         init 이 실패하면 바로 도로 숨기고(2D 가 재기 전에), 끝에서 sceneMode 로 한 번 더 맞춘다 */
      var box3 = $('scene3d'); box3.hidden = false;
      opts.look = Object.assign({}, opts.look || {}, { style: lookStyle(), shader: lookShader() });
      try { scene = SCENE3D.init(box3, opts); sceneMode = '3d'; }
      catch (e) { console.warn('[app] scene3d init 실패 → 2D 폴백', e); scene = null; box3.hidden = true; }
      try { if (scene && typeof scene.setOctWear === 'function' && isObj(S.settings.octWear)) scene.setOctWear(S.settings.octWear); } catch (e) { console.warn('[app] setOctWear', e); }   /* 문어가 쓰기로 한 것 */
      try { if (scene && typeof scene.setLayout === 'function' && isObj(S.room.layout)) scene.setLayout(S.room.layout); } catch (e) { console.warn('[app] setLayout', e); }   /* 저장된 가구 자리 */
      try { if (scene) sbSync(); } catch (e) { console.warn('[app] seasonFurn', e); }   /* 12-11 계절 상자에서 꺼내 다락에 둔 가구 */
    }
    if (!scene) { document.documentElement.removeAttribute('data-layout'); scene = SCENE2D.init(host, opts); sceneMode = '2d'; }   /* 2D 는 쌓는 배치 크기로 재야 한다 → 그리기 전에 뗀다 */
    host.classList.toggle('mode-3d', sceneMode === '3d');
    $('scene3d').hidden = sceneMode !== '3d';
    layoutSync();
    salonSpotOn = null;   /* 새 장면: 미용실 단추 허락을 다시 준다 (bindSpots → syncSalonSpot) */
    bindSpots();   /* 방 문 · 오락기 · 미용실 거울 단추를 장면에 넘긴다 (자리 · hidden 은 장면이) */
    stickSync();   /* 발자국 손잡이: 지금 장면이 움직이기를 허락하는가 (2D · API 없음 = 숨김) */
    if (!timeTimer) timeTimer = setInterval(function () { scene.setTime(hourNow()); updateSceneDesc(); checkDay(); mealApply(); }, 60000);   /* 1분마다: 시각 · 자정이 지나면 오늘 칸 넘기기 */
  }
  /* WebGL 컨텍스트를 잃고 3 s 안에 돌아오지 않음 (scene3d 의 opts.onLost, docs/research/a11y-and-mobile-perf.md 3): 검게 멈춘 3D 를 버리고 같은 initScene 경로로 2D 폴백.
     돌아오면 scene3d 가 부르지 않는다 → 3D 그대로. 지금 앱 상태(등불·소품·날씨·벽·선반·문어 자리와 상태)를 새 장면에 다시 그린다. 걸린 의식은 runCeremony 가 새 장면의 빈 이름을 보고 푼다 */
  function sceneLost() {
    if (sceneMode !== '3d' || !scene) return;
    console.warn('[app] WebGL 컨텍스트가 돌아오지 않음 → 2D 폴백');
    if (window.INTRO && ['sky', 'title'].indexOf(INTRO.phase) >= 0) { try { INTRO.dismiss(); } catch (e) { /* 입장 레이어 없음 */ } }   /* 멈춘 하늘에 갇히지 않게 */
    salonFinish();   /* 미용실 연출 중이었으면 끝 상태로 먼저 (기록은 이미 저장 — 새 2D 장면은 새 색 · 행 셋으로 연다) */
    var ssh = $('salon-sheet'); if (ssh && ssh.open) ssh.close();   /* 고르던 병은 옛 장면에만 나와 있었다 — 시트는 닫는다 (기록 0) */
    var old = scene; scene = null;
    try { if (typeof old.hotspots === 'function') old.hotspots({}); } catch (e) { /* 단추 묶음 풀기 실패 — 아래에서 손으로 */ }
    try { old.destroy(); } catch (e) { console.warn('[app] scene3d destroy', e); }   /* 돌던 문 작업은 destroy 가 끝낸다 (goRoom 의 Promise 도 풀린다) */
    resetRoomUI();   /* 놀이방에 있었어도 2D 는 다락에서 다시 시작 (쪽지 · 단추 · data-view) */
    var el = $('oct'), stage = $('stage');   /* destroy 가 중간에 멈췄어도 문어 DOM 은 2D 무대로 */
    if (el && stage && el.parentNode !== stage) stage.appendChild(el);
    if (el) { el.classList.remove('overlay3d'); el.style.transform = ''; el.style.display = ''; }   /* 놀이방에서 잃었으면 장면이 숨겨 둔 문어 (display:none) 도 다시 */
    initScene(true);   /* 새 2D 장면은 sceneOpts().color = 기록의 몸 색으로 시작 (renderScene 끝의 applyLook 이 한 번 더 맞춘다) */
    renderScene(); renderSouvenirs(); renderWall();
    scene.jumpTo(oct.anchor); scene.setOctState(oct.state === 'carry' ? 'walk' : oct.state);   /* 들고 오던 포스터 그림은 3D 쪽에만 있었다 → 걷는 자세로 */
    PORT.cache = {}; refreshPortraits();   /* 로그 초상도 2D 얼굴로 (한 로그 안에서 섞이지 않게) */
    var pal = $('dv-pal'), sw = $('dv-swatch'), msg = $('dv-msg');
    if (pal) pal.remove();
    if (sw) sw.innerHTML = '';
    if (msg) msg.textContent = '지금은 2D 장면이라 이 슬라이더는 적용 안 돼 (3D 그림이 멈춰서 바꿨어)';
    updateSceneDesc();
    var ld = $('look-sheet'); if (ld && ld.open) renderLook();   /* 옷장도: 그림 타일 → 글자 타일 */
    var sd = $('settings-sheet'); if (sd && sd.open) renderSettings();   /* 열려 있던 설정 시트도 2D 모양으로 (3D 미리보기 캔버스 대신 안내 한 줄 — 안 그리면 옛 초상이 남고 칩을 누를 때 조용히 사라진다) */
    toast('3D 그림이 멈춰서 2D로 바꿨어');
  }
  /* ───────────────────────── 한 화면 배치 (주인 11-08) ─────────────────────────
     3D 일 때만 <html data-layout="one">: 장면이 화면을 다 쓰고 상태 쪽지 · 큰 버튼 · 대사 · 알림이 그 위에 얹힌다 (css/style.css 맨 아래 묶음).
     오늘의 산책 목록(#log)은 그때 #log-sheet 안에 산다 — 닫힌 시트 안이라 새 줄은 화면에 안 보이고, 대신 '오늘' 단추의 점 + 한 줄 알림으로 알린다.
     2D 폴백 · 컨텍스트를 잃은 뒤에는 속성을 떼고 목록을 #log-sec 로 돌려놓는다 (예전 쌓는 배치 그대로) */
  function layoutOne() { return document.documentElement.getAttribute('data-layout') === 'one'; }
  function layoutSync() {
    var root = document.documentElement, one = sceneMode === '3d', log = $('log'), home = $(one ? 'log-slot' : 'log-sec'), b = $('btn-today'), d = $('log-sheet');
    if (one) root.setAttribute('data-layout', 'one'); else root.removeAttribute('data-layout');
    if (log && home && log.parentNode !== home) home.appendChild(log);   /* 노드를 그대로 옮긴다 (행 · 스크롤 리스너 · UIART 의 지켜보기가 따라온다) */
    var shelf = $('shelf-today');
    if (shelf && home && shelf.parentNode !== home) home.appendChild(shelf);   /* '오늘의 서가' 도 목록을 따라간다 — 한 화면 배치에선 #log-sec 가 숨어서 서가가 안 보였다 */
    if (b) b.hidden = !one;
    if (!one) { if (d && d.open) d.close(); todayDot(false); dlgShow(false); }
    warnFit();
  }
  /* 저장 경고 띠(#save-warn)가 뜨면 그 높이만큼 장면 틀(#shell)을 줄인다 — 띠 + 100dvh 로 본문이 넘쳐 스크롤이 생기지 않게 */
  function warnFit() {
    var w = $('save-warn'), root = document.documentElement, hh = w && !w.hidden ? Math.ceil(w.getBoundingClientRect().height) : 0;
    if (hh) root.style.setProperty('--warn-h', hh + 'px'); else root.style.removeProperty('--warn-h');
  }
  function logOpen() { var d = $('log-sheet'); return !!(d && d.open); }
  function todayDot(on) {   /* 앨범 단추의 '새 것' 점과 같은 규칙: 숫자 없이 점 하나 + 화면 낭독기용 한마디 */
    var b = $('btn-today'), dot = b && b.querySelector('.ib-dot'), sr = $('today-new');
    if (dot) dot.hidden = !on;
    if (sr) sr.textContent = on ? '새 줄이 있어' : '';
    syncKnapsack();
  }
  function openLog() {
    var d = $('log-sheet'), log = $('log'), t = $('toast'); if (!d || !layoutOne()) return;
    clearTimeout(rowTimer); rowWait = null;
    if (t && toastRow) { clearTimeout(toastTimer); t.classList.remove('show'); toastRow = false; toastTopOff(t); }   /* 방금 알린 줄은 이제 목록에서 읽는다 */
    if (!d.open) {
      sheetDragReset(d); d._openedAt = performance.now();
      if (log) [].forEach.call(log.querySelectorAll('.lrow.in'), function (r) { r.classList.remove('in'); });   /* 닫힌 사이에 붙은 행들이 열 때 한꺼번에 등장 애니메이션을 다시 돌지 않게 */
    }
    showDialog(d); todayDot(false); logJump();
  }
  function logJump() {   /* 시트를 열면 가장 새 줄부터 (닫힌 동안엔 display:none 이라 scrollLog 가 잴 게 없었다) */
    var log = $('log'); if (!log) return;
    logStick = true; clearTimeout(logSettle);
    if (window.UIART && UIART.syncLog) UIART.syncLog();
    var top = logSnapTop(log);
    progScrollUntil = Date.now() + 80; logTarget = -1; log.scrollTop = top; logLastY = log.scrollTop;
  }
  /* 새 줄 알림: 시트가 닫혀 있을 때 붙은 행을 한 줄(오늘 그림 + 라벨 · 글, 넘치면 말줄임)로 2.5 s. 한꺼번에 쏟아지면 마지막 줄만 (120 ms 모음).
     혼잣말(say)은 방금 말풍선으로 보였으니 알림도 점도 없이 낭독기용 한 줄(#say-live)만 — 닫힌 시트 안의 #log(role=log)는 읽히지 않는다 */
  var rowTimer = 0, rowWait = null;
  function rowNote(row) {
    if (!layoutOne() || logOpen()) return;
    if (row.dataset.say) { var sl = $('say-live'); if (sl) sl.textContent = '혼잣말 · ' + row.dataset.say; return; }
    todayDot(true);
    if (rowTale(row)) return;   /* [7-U] 11-28 P0-3 (나): 산책 이야기 줄 ('기웃' · '기억' · '포스터' · '마무리' · '…' · '요약') 은 알림 없이 점 + 낭독기 한 줄 */
    rowWait = row; clearTimeout(rowTimer); rowTimer = setTimeout(rowToast, 120);
  }
  function rowLine(src, out) {   /* 행의 글을 한 줄로: 곁줄(.sub) · 그림은 빼고, 남의 글 표시(data-raw)는 그대로 옮긴다 */
    [].forEach.call(src.childNodes, function (n) {
      if (n.nodeType === 3) { out.appendChild(document.createTextNode(n.nodeValue)); return; }
      if (n.nodeType !== 1 || n.hidden || n.classList.contains('sub') || n.classList.contains('sr-only')) return;
      if (n.hasAttribute('data-raw')) { var sp = document.createElement('span'); sp.setAttribute('data-raw', n.getAttribute('data-raw')); sp.textContent = n.textContent; out.appendChild(sp); return; }
      rowLine(n, out);
    });
  }
  function rowToast() {
    var row = rowWait, t = $('toast'); rowWait = null;
    if (!row || !t || !document.body.contains(row) || !layoutOne() || logOpen()) return;
    announce(rowKind(row), row);   /* [7-U] 11-28 P0: 스스로 뜨는 것의 문 하나 — 보통 알림(저장 · 복사 …)은 밀어내지 않는다 · 열린 창 (11-24 C: 부엌 — 글자 0) 위에는 안 뜬다 (점은 이미 켜져 있다) */
  }
  function rowShow(row) {   /* 새 줄 알림을 띄운다 (announce 만 부른다) */
    var t = $('toast'), lab = row.querySelector('.ltool'), txt = row.querySelector('.ltext'), src = document.querySelector('#btn-today .snd-box svg'), body = h('span', { class: 't-txt' });
    if (!txt) return;
    if (lab && lab.textContent) body.appendChild(document.createTextNode(lab.textContent + ' · '));
    rowLine(txt, body);
    var moved = raiseToast(t); if (moved && !t.classList.contains('show')) void t.offsetWidth;
    t.textContent = ''; t.classList.add('row'); t.classList.add('top');   /* 11-24 (주인: 뚜루 관련 메세지는 위에): 산책 행 알림은 화면 위 */
    if (src) { var ic = src.cloneNode(true); ic.setAttribute('class', 't-ico'); ic.setAttribute('width', '16'); ic.setAttribute('height', '16'); ic.setAttribute('aria-hidden', 'true'); t.appendChild(ic); }
    t.appendChild(body); toastRow = true; toastPlace(t); t.classList.add('show'); toastSnap(t);   /* 11-15 (UI 점검): 글 시작을 기기 px 에 */
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); toastRow = false; toastTopOff(t); annGone(); }, toastMs(t));
  }
  /* 알림 자리 (아래 알림): 기본은 바닥 줄 바로 위(--stack-b). 떠 있는 대사 · (2D 배치의) '돌아왔어' 쪽지와 겹치면 그 위로 올린다 (--toast-b). 11-24: 문어 이야기 알림은 위 (.top — toastTopPlace), 한 화면 배치의 쪽지도 장면 왼쪽 위 (noteTopPlace).
     등장 애니메이션(transform)에 속지 않게 자리는 offset 으로 잰다. 시트 안으로 옮겨 간 알림은 건드리지 않는다 */
  function restRect(el) {
    var x = 0, y = 0, n = el;
    while (n) { x += n.offsetLeft; y += n.offsetTop; var p = n.offsetParent; if (p) { x += p.clientLeft; y += p.clientTop; } n = p; }
    x -= window.pageXOffset; y -= window.pageYOffset;
    return { left: x, top: y, right: x + el.offsetWidth, bottom: y + el.offsetHeight };
  }
  function toastPlace(t) {
    if (t.classList.contains('top')) { t.style.removeProperty('--toast-b'); toastTopPlace(t); return; }   /* 11-24: 위 알림은 위 띠 밑에 */
    t.style.removeProperty('--toast-b');
    if (!layoutOne()) return;
    var vw = window.innerWidth, vh = window.innerHeight, w = t.offsetWidth, hh = t.offsetHeight, i, pass;
    /* 12-13: 시트 (설정 · 살림 · 앨범 · 오늘 · 옷장 · 미용실) 가 열려 있으면 시트 위쪽 끝 바로 위로 — 시트 바닥에 두면 닫기 단추를 덮었다 (390×844 설정: 알림이 '닫기' 위에 앉았다).
       시트 안으로 옮겨 간 알림 (raiseToast) 도 같은 자리 — fixed 라 시트 바깥 좌표도 그대로 먹는다 */
    var sh = topSheet();
    if (sh) { var sr = sh.getBoundingClientRect(); if (sr.top > hh + 16) { t.style.setProperty('--toast-b', Math.round(vh - sr.top + 8) + 'px'); return; } }
    if (t.parentNode !== document.body) return;
    var obs = [$('dlg-host'), $('back-note')].filter(function (el) { return el && !el.hidden && (el.id !== 'dlg-host' || el.classList.contains('show')); }).map(restRect);
    /* 12-13: 아래 줄 (오늘의 산책 · 살림) 도 비킨다 — 알림이 두 단추를 덮어 톡이 막혔다 */
    ['btn-today', 'btn-bag'].forEach(function (id) { var e = $(id); if (e && !e.hidden && e.offsetWidth && !e.closest('[hidden]')) obs.push(e.getBoundingClientRect()); });
    for (pass = 0; pass < 2; pass++) {
      var b = parseFloat(getComputedStyle(t).bottom) || 0, top = vh - b - hh, left = (vw - w) / 2, up = 0;
      for (i = 0; i < obs.length; i++) if (obs[i].right > left && obs[i].left < left + w && obs[i].bottom > top - 4 && obs[i].top < vh - b + 4) up = Math.max(up, vh - obs[i].top + 8);
      if (!up) break;
      t.style.setProperty('--toast-b', Math.round(up) + 'px');
    }
  }
  function toastRefit() { var t = $('toast'); if (t && t.classList.contains('show')) toastPlace(t); }
  function topSheet() {   /* 열려 있는 시트 중 맨 위 (마지막에 연 것) — 없으면 null */
    var l = document.querySelectorAll('dialog.sheet[open]'); return l.length ? l[l.length - 1] : null;
  }
  /* 대사 자리 (이번 물결은 자리만 — 실제 대사 흐름은 대사창 v1 물결에서 붙인다. docs/DIALOGUE_UI.md §3.2).
     스텁(js/dialogue-stub.js)은 처음 쓸 때 만든다. APP.dlgDemo 는 개발 모드에서만: 증거 사진 · 자리 점검용 */
  var dlgN = 0, dlgReady = false;
  function dlgHost() {
    var hst = $('dlg-host'); if (!hst || !window.DLG) return null;
    if (!dlgReady) { DLG.init(hst, { name: function () { return S.octopus.name || ''; } }); dlgReady = true; }
    return hst;
  }
  function dlgShow(on) {
    var hst = $('dlg-host'), root = document.documentElement; if (!hst) return;
    hst.classList.toggle('show', !!on); root.classList.toggle('dlg-on', !!on);
    if (on) root.style.setProperty('--dlg-h', Math.ceil(hst.offsetHeight) + 'px'); else root.style.removeProperty('--dlg-h');
    toastRefit();
  }
  function dlgDemo(text, pace) {
    if (!DEV) return null;
    var hst = dlgHost(); if (!hst) return null;
    dlgN++;
    var p = DLG.say({ voice: 'octopus', by: 'demo-rules', text: String(text == null ? '' : text), pace: pace === 'wait' ? 'wait' : 'flow' });
    dlgShow(true);
    return p.then(function () { dlgN = Math.max(0, dlgN - 1); if (!dlgN) dlgShow(false); });
  }
  /* part: 'lantern' 등불만 · 'items' 소품·날씨만 · 생략하면 전부 (귀가 연출에서 둘을 200ms 띄운다) */
  function renderScene(part) {
    var lv = S.room.lantern;
    if (part !== 'items') scene.setLantern(lv);
    if (part !== 'lantern') { scene.setItems(itemsFor(lv)); scene.setWeather(weatherFor(lv)); }
    document.title = (S.octopus.name ? S.octopus.name + ' · ' : '') + '뽈뽈 문어';   /* 11-21: 방 제목은 뺐다 (주인) */
    updateSceneDesc();
    applyLook({ still: true });   /* 장면 몸색이 기록과 다르면 맞춘다 (불러오기 · 초기화 · 다른 탭 · 2D 폴백 · 이름 저장 — 이 길들이 다 여기를 지난다) */
    syncSalonSpot();   /* 거울이 막 생겼으면 (등불 2칸) 미용실 단추를 허락한다 */
  }

  /* ── 몸 색 (docs/SALON.md §1.3): 바꾸는 길은 setOctColor 하나, 장면은 applyLook 이 기록(S.octopus.color)을 따라간다 ──
     meta = { how: 'first'|'salon'|'dev', by, ask?, at? } — 없으면 개발용 기록 { how: 'dev', by: 'dev' } (APP.setOctColor(hex) 한 인자 = 시험 · 개발용).
     first 의 by: player(색을 누름) | default(안 누름) — migrated 는 normalize 만 쓴다. salon 의 by: demo-rules | model | human (미용실 물음은 SALON.commit 이 물음 줄과 함께 한 번에 쓴다).
     모르는 by 는 'unknown' (진짜 고른 이로 올려 주지 않는다) */
  var COLOR_BY = { first: ['player', 'default', 'migrated'], salon: ['demo-rules', 'model', 'human'], dev: ['dev'] };
  function normHex(x) { return typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x) ? x.toLowerCase() : null; }
  function setOctColor(hex, meta) {
    hex = normHex(hex); if (!hex) return false;
    meta = isObj(meta) ? meta : {};
    var how = COLOR_BY[meta.how] ? meta.how : 'dev', by = COLOR_BY[how].indexOf(meta.by) >= 0 ? meta.by : how === 'dev' ? 'dev' : 'unknown';
    var line = { at: typeof meta.at === 'number' && isFinite(meta.at) ? meta.at : Date.now(), date: todayKey(), color: hex, how: how, by: by };
    if (typeof meta.ask === 'string') line.ask = meta.ask;
    if (!Array.isArray(S.octopus.colors)) S.octopus.colors = [];
    S.octopus.colors.push(line);
    S.octopus.color = hex; S.settings.octColor = hex;   /* 사본도 같이 (옛 코드가 읽는 자리) */
    save();
    applyLook({ still: how !== 'salon' });   /* 흔드는 건 미용실 연출뿐 */
    return true;
  }
  /* 처음 색을 이미 골랐나 (colors 에 'first' 줄). 새 기록 · 전체 초기화 뒤엔 없다 → 첫 실행 창이 색 줄을 보이고 이름 저장 때 한 줄 넣는다 */
  function hasFirstColor() { return (S.octopus.colors || []).some(function (c) { return c && c.how === 'first'; }); }
  /* 미용실 연출 중 (BUILD B: salonStage 가 setSalonActive(true) → 끝에 false). 그동안 장면 몸색은 옛 색 그대로 두고(applyLook 을 미룸 — 기록은 [물어보기] 순간 이미 새 색),
     돌아다니기 · 생각 말풍선 · 쓰다듬기 · 톡 한 줄 · 창문 걷기 · 낮잠 들기를 멈춘다. oct.busy 는 setBusy 가 덮어쓰므로 쓰지 않는다 (docs/SALON.md §3.3) */
  var salonActive = false, lookLater = null;
  function applyLook(opts) {   /* → 장면을 바꿨으면 true */
    if (!scene) return false;
    if (salonActive) { lookLater = Object.assign(lookLater || {}, opts || {}); return false; }   /* 연출이 끝나면 (setSalonActive(false)) 한 번 */
    var want = normHex(S.octopus.color), have = typeof scene.color === 'function' ? normHex(scene.color()) : null;
    if (!want || want === have) return false;
    scene.setColor(want, Object.assign({ still: true }, opts));
    refreshPortraits();
    return true;
  }
  function setSalonActive(on) {
    salonActive = !!on;
    var sc = $('scene'); if (sc) sc.classList.toggle('salon-on', salonActive);   /* 연출 중엔 놀이방 문 단추를 숨긴다 (css · 기술 SHOULD 8) — 거울 단추는 syncSalonSpot 이 */
    syncSalonSpot();
    if (salonActive) {   /* 깨어 있는 틈이 끝나 담요로 눕으러 가던 중이면 그만둔다 (연출이 끝나면 lieDown 이 다시 — 그동안 눕지 않는다) */
      if (rest && rest.lying) { rest.lying = false; clearTimeout(restTimer); restTimer = setTimeout(lieDown, 700); }
      return;
    }
    var o = lookLater; lookLater = null;
    applyLook(o || { still: true });   /* 연출 중에 미룬 것 (다른 탭 · 불러오기) — 연출이 이미 새 색을 칠했으면 할 일 없음 */
  }
  /* 거울 코너가 있나 (등불 SALON.MIRROR_LEVEL 칸부터 — 장면 ITEM_LEVEL.salon 과 같다) */
  function mirrorUp() { return S.room.lantern >= ((SAL && SAL.MIRROR_LEVEL) || 2); }
  /* 이 탭이 쓴 미용실 물음 [{ ask, at }] (SALON.MINE_MS 동안) — 다른 탭이 그걸 받기 전에 만든 저장이 오면 adoptRemote 가 SALON.merge 로 다시 얹는다 (산책의 mine 과 같은 생각).
     [물어보기] 로 물음을 저장한 뒤 rememberAsk(ask) (salonAsk) */
  var mineAsks = [];
  function rememberAsk(ask) { if (isObj(ask) && typeof ask.id === 'string') mineAsks.push({ ask: ask, at: Date.now() }); }

  /* ───────────────────────── salon: 미용실 (docs/SALON.md §3 · 주인 11-08 밤 "대신 이 색으로 염색해볼까? 이런 식으로 미용실") ─────────────────────────
     다락 뒷벽 거울 코너(등불 2칸부터)를 누르면 #salon-sheet: 병 6 (+ 처음 색 1) 가운데 하나를 골라 [물어보기] → 바꿀지는 문어가 정한다 (지금은 데모 규칙 · 나중엔 모델).
     답은 누른 순간 정해 save() 한 번에 쓴다 (SALON.makeAsk · commit). 장면만 연출(salonStage)이 끝날 때까지 옛 색이다 (salonActive 동안 applyLook 을 미룸).
     연출은 결정을 다시 보여 주는 재생일 뿐 — 새로고침 · 다른 탭 · 앨범은 다시 고르지 않고 기록의 행 셋을 그린다. 물음은 하루 한 번 (대답이 무엇이든), '그대로' 한 색은 며칠 쉰다 (SALON).
     마음 바꾸기를 꾸며 내지 않는다: 숨 고르기 · 움츠림은 두 답이 같고, 다가가기는 '바꾸기' 를 고른 뒤뿐. '그대로' 는 담담하게 (시무룩 · 징글 없음). 미용실은 아무것도 주지 않는다 */
  var salonPickHex = null;   /* 시트에서 고른 병 (고를 수 있는 병만 · 없으면 null) */
  var salonRun = null;       /* 지금 연출 중인 물음 { ask, st(SALON.staging), n(보인 행 번호까지), face, t0, expect, iv, wakers, focus, ring, resolve } — 없으면 null */
  var salonNext = null;      /* 개발용 '다음 미용실 대답' (?dev=1 을 직접 붙인 탭만): null = 규칙대로 · 'dye' · 'keep' · 'none' — 한 번 쓰면 규칙대로 */
  var salonSpotOn = null;    /* 장면에 마지막으로 준 setSalonOpen 값 (같으면 다시 부르지 않는다 · 새 장면이면 null) */
  /* 소리 훅 (docs/SALON.md §3.9): pick { color } · ask · answer { action, by, joy } · tub { on } · splash · done { color, joy } · drain. 짝은 소리 세션 몫 (audio.js 는 모르는 이름을 넘긴다) */
  function salonSound(act, extra) { if (window.AUDIO && AUDIO.on) AUDIO.on('salon', Object.assign({ act: act }, extra || {})); }
  function salonAsks() { return S.salon && Array.isArray(S.salon.asks) ? S.salon.asks : []; }
  function asksOn(key) { return salonAsks().filter(function (a) { return a && a.date === key && a.status !== 'dropped'; }); }   /* 그 날의 물음 (다른 탭에 밀린 dropped 는 그리지 않는다 — 내보낸 기록엔 남는다) */
  /* 문어 쪽 상태 (SALON.canAsk): 자는 중 = 장면이 자고 있을 때 (돌아온 뒤 깨어 있는 틈은 깨어 있다) · 나감 · 바쁨 = 산책 중이거나 연출 중 */
  function salonOct() { return { mirror: mirrorUp(), away: oct.state === 'away' || sceneCeremony() === 'depart', busy: busy || !!salonRun, asleep: oct.state === 'sleep' }; }
  /* 거울 단추 허락 (docs/SALON.md §3.1): 거울이 있고 · 산책 중이 아니고 · 문어가 나가 있지 않고 · 연출 중이 아닐 때. 다락이 안 보이는 때(바깥 · 놀이방 · 전환 · 문 · 의식 · 입장)는 장면이 숨긴다.
     자는 중 · 오늘 이미 물었어도 보인다 (누르면 '쿨쿨…' · 토스트) */
  function syncSalonSpot(force) {
    if (!scene || typeof scene.setSalonOpen !== 'function') return;
    var on = !!SAL && mirrorUp() && !busy && !salonRun && !salonActive && oct.state !== 'away' && !furnMode;   /* 가구 배치 중엔 숨긴다 (가구를 들고 있는 손 · 장면 톡은 가구 몫 — 11-10 배치 모드) */
    if (on === salonSpotOn && !force) return;
    try { scene.setSalonOpen(on); salonSpotOn = on; }   /* 장면이 받은 뒤에 적는다: 던졌으면 다음 맞춤 때 다시 준다 (예전엔 먼저 적어서 거울 단추가 새로고침까지 숨었다 — 검증 11-10 E4) */
    catch (e) { console.warn('[app] setSalonOpen', e); }
  }
  function salonRefusal(reason) {   /* 물을 수 없는 까닭 → 말풍선 · 토스트 (기록 0). 거울 없음 · 나감 · 바쁨은 단추가 숨어 있어야 하는 때라 아무 말 없다 */
    if (reason === 'asleep') { bubble(SLEEP_SAY, 1500, 'sleep'); tapSR(SLEEP_SAY); }   /* 깨우지 않는다 · 시트 없음 */
    else if (reason === 'asked_today') octToast(SAL.TEXT.askedToday);   /* 11-24: 문어 이야기 알림은 위 */
    else if (reason === 'waiting') octToast(SAL.TEXT.waiting);
  }
  /* 거울 단추 (#btn-salon) → 시트. 문어는 하던 대로 있는다 (걷는 건 '바꾸기' 를 고른 뒤뿐) */
  function openSalon() {
    var d = $('salon-sheet');
    /* 11-11 미용실은 위층: 3D 에서는 문어가 위층에 따라 올라와 있을 때만 연다. 다락(거울 없음)에서는 열리지 않고, 위층인데 문어가 아래층에서 자고 있으면 한 줄만 (깨우지 않는다 · 기록 0) */
    if (sceneMode === '3d' && !octWithMe()) { if (SAL && scene && d && roomNow() === 'loft' && !salonRun && !busy && !roomJob) octToast(oct.state === 'sleep' ? SLEEP_DOWN_SAY : oct.state === 'away' ? AWAY_SAY : DOWN_SAY); return false; }   /* 11-12 (검증): 깨어서 아래층에 있을 때도 한 줄 (혼자 올라오게 하지는 않는다) */
    if (!SAL || !scene || !d || salonRun || busy || (inPlay() && !octWithMe()) || roomJob || introUp() || furnMode) return false;   /* 방(놀이방 · 위층)에서는 문어가 따라 올라와 있을 때만 (11-11 미용실은 위층) · furnMode = 가구 배치 중 */
    if (d.open) return true;
    syncFromStore();   /* 다른 탭이 오늘 이미 물었으면 시트 대신 토스트 */
    var r = SAL.canAsk(S, todayKey(), salonOct());
    if (!r.ok) { salonRefusal(r.reason); return false; }
    salonPickHex = null;
    if (typeof scene.salonOffer === 'function') scene.salonOffer(null);
    var nm = $('salon-name'); if (nm) nm.textContent = '';
    renderSalonSheet();
    sheetDragReset(d); d._openedAt = performance.now();
    var sc = $('scene'), top = sc ? Math.floor(sc.getBoundingClientRect().top) : 0;
    if (top < 0) window.scrollBy(0, top);   /* 장면 위쪽이 화면 밖으로 굴러가 있으면 다 보이게 — 시트는 뒤 막 없이 아래에서 올라오고, 거울 · 문어가 그 위에 보여야 한다 */
    showDialog(d);   /* 포커스는 맨 위 제목 (.dlg-top) */
    salonFrame(d);
    return true;
  }
  /* 한 화면 배치 (11-10): 장면이 화면을 다 쓰고 시트는 그 아래쪽을 덮는다. 기본 구도에선 거울 · 거울 옆 문어가 시트 위에 보이지만 (스모크 Y 가 잰다),
     손으로 밀어 둔 화면이면 거울 코너가 시트에 가리거나 위쪽 바 밑에 들어가 있을 수 있다 → 그때만 기본 구도로 되돌린다 (scene.recenter, 0.3 s). 확대는 그대로 둔다.
     48 px × 배율 = 거울 상자 아래로 거울 옆에 선 문어가 더 내려오는 만큼 */
  function salonFrame(d) {
    if (!scene || typeof scene.pan !== 'function' || typeof scene.recenter !== 'function' || typeof scene.spotRect !== 'function') return false;
    var pn = scene.pan(), sp = scene.spotRect('salon'), c = sp && sp.client;
    if (!pn || !(pn.x || pn.y) || !c) return false;
    var bar = layoutOne() ? $('status') : null, lo = bar ? bar.getBoundingClientRect().bottom : 0, hi = d.getBoundingClientRect().top;
    if (c.y >= lo && c.y + c.h + 48 * (pn.zoom || 1) <= hi) return false;
    scene.recenter();
    return true;
  }
  /* 시트를 연 톡에 딸린 click 인가 (바깥 톡으로 치지 않는다): 연 바로 그 톡의 click (시각이 연 때보다 앞) 과, 거울을 두 번 톡 한 둘째 (연 뒤 SHEET_SETTLE 안) —
     예전엔 둘째 톡이 방금 연 시트를 닫았다 (검증 11-10 P6 = E12). 잰 것은 click 의 시각 (= 손가락이 떨어진 때 — 느린 기기에서 click 이 늦게 처리돼도 맞는다 · tapTime).
     시각 기준이 다른 옛 브라우저만 처리하는 지금으로 잰다. 그 뒤의 바깥 톡은 그만두기 그대로. 브라우저가 스스로 하는 바깥 톡 닫기는 이 시트에선 끈다 (bind) */
  function salonOpeningTap(d, e) {
    var at = d._openedAt || 0;
    return !!at && tapTime(e) - at < SHEET_SETTLE;
  }
  /* 병 그림 16×16 (×2 = 32 px, 보이는 칸 36 px 안): 코르크 · 목 · 둥근 몸 · 물약(currentColor = 그 병의 색) · 반짝 한 줄. 글자 없음 (낭독은 aria-label) */
  var BOTTLE_SVG = (function () {
    var R = { ink: [[6, 0, 4, 1], [5, 1, 1, 2], [10, 1, 1, 2], [5, 3, 6, 1], [5, 4, 1, 2], [10, 4, 1, 2], [3, 6, 3, 1], [10, 6, 3, 1], [2, 7, 1, 7], [13, 7, 1, 7], [3, 14, 1, 1], [12, 14, 1, 1], [4, 15, 8, 1]],
      cork: [[6, 1, 4, 2]], glass: [[6, 4, 4, 3], [3, 7, 10, 1]], potion: [[3, 8, 10, 6], [4, 14, 8, 1]], hi: [[4, 9, 1, 2]] };
    var s = '<svg class="bt-art" viewBox="0 0 16 16" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true" focusable="false">';
    Object.keys(R).forEach(function (k) { R[k].forEach(function (q) { s += '<rect class="bt-' + k + '" x="' + q[0] + '" y="' + q[1] + '" width="' + q[2] + '" height="' + q[3] + '"/>'; }); });
    return s + '</svg>';
  })();
  /* 시트 그리기: 병 목록은 SALON.bottles (지금 색 · 쉬는 색 · 처음 색 병 — 7개를 넘지 않는다). 다른 탭이 바꿔 고른 병을 더는 고를 수 없으면 놓는다 */
  function renderSalonSheet() {
    var box = $('salon-bottles'); if (!box || !SAL) return;
    var list = SAL.bottles(S, todayKey()), nm = $('salon-name');
    if (salonPickHex && !list.some(function (b) { return b.hex === salonPickHex && b.selectable; })) { salonPickHex = null; if (nm) nm.textContent = ''; if (scene && typeof scene.salonOffer === 'function') scene.salonOffer(null); }
    box.innerHTML = ''; box.setAttribute('data-n', String(list.length));
    list.forEach(function (b) {
      var btn = h('button', { type: 'button', class: 'bottle', 'data-hex': b.hex, 'data-kind': b.kind, 'aria-pressed': String(b.hex === salonPickHex), 'aria-label': b.aria, 'aria-disabled': b.selectable ? null : 'true', html: BOTTLE_SVG });
      btn.style.color = b.hex;   /* 물약 칸 = currentColor */
      btn.addEventListener('click', function () { salonPick(b.hex); });
      box.appendChild(h('div', { class: 'bcell' + (b.current ? ' now' : '') + (b.resting ? ' rest' : '') }, [btn, h('span', { class: 'bplank', 'aria-hidden': 'true' }), h('span', { class: 'bnote', 'aria-hidden': 'true', text: b.note || '' })]));   /* 병 아래 나무 판 · 작은 글 ('지금' · '처음' — 낭독은 aria-label 이 한다) */
    });
    salonAskState();
  }
  function salonAskState() { var a = $('salon-ask'); if (a) a.setAttribute('aria-disabled', salonPickHex ? 'false' : 'true'); }   /* 고를 수 있는 병을 고르기 전엔 aria-disabled (흐린 글자) */
  /* 병 누르기: 고를 수 있으면 aria-pressed · 이름 줄 '파란색' · 장면에서 그 병이 앞으로 (눈이 따라간다). 지금 색 · 쉬는 색이면 고른 것을 놓고 이름 줄에 그 사실 한 줄 */
  function salonPick(hex) {
    if (!SAL || salonRun) return false;
    var b = SAL.bottles(S, todayKey()).filter(function (x) { return x.hex === SAL.normHex(hex); })[0], nm = $('salon-name');
    if (!b) return false;
    salonPickHex = b.selectable ? b.hex : null;
    /* 시트를 열어 둔 채 날이 바뀌어 병의 쉼이 풀렸으면 (또는 생겼으면) 병을 다시 그린다 — 예전엔 고른 병이 aria-disabled · '며칠 뒤에 …' 라벨 그대로였다 (검증 11-10 E11). 누른 병의 포커스는 새 단추로 */
    var bq = '#salon-bottles .bottle[data-hex="' + b.hex + '"]', be = document.querySelector(bq);
    if (be && ((be.getAttribute('aria-disabled') === 'true') === b.selectable || be.getAttribute('aria-label') !== b.aria)) {
      var hadFocus = document.activeElement === be;
      renderSalonSheet();
      if (hadFocus && (be = document.querySelector(bq))) { try { be.focus({ preventScroll: true }); } catch (e) { be.focus(); } }
    }
    [].forEach.call(document.querySelectorAll('#salon-bottles .bottle'), function (x) { x.setAttribute('aria-pressed', String(x.dataset.hex === salonPickHex)); });
    if (nm) nm.textContent = b.say;   /* role=status: 파란색 · 지금 이 색이야. · 이 색은 며칠 뒤에 물어볼 수 있어. · 처음 색 */
    if (scene && typeof scene.salonOffer === 'function') scene.salonOffer(salonPickHex);
    salonAskState();
    if (b.selectable) salonSound('pick', { color: b.hex });
    return b.selectable;
  }
  /* [물어보기]: 저장소를 다시 읽어 합친 뒤 (두 탭 · 자정 넘김) SALON.canAsk → 답을 정하고 바로 저장 (save 한 번) → 시트를 닫고 연출. 새로고침으로 물음을 무를 수 없다.
     개발용 '다음 대답' 이 걸려 있으면 그 답 (by 'human' — 결정만, 말 · 얼굴 · 기쁨 없음). ring = 키보드로 눌렀다 (연출이 끝나면 거울 단추로 포커스 링과 함께) */
  function salonAsk(ring) {
    var d = $('salon-sheet');
    if (!SAL || !d || !d.open || salonRun || !salonPickHex) return false;
    var hex = salonPickHex, opener = d._opener;
    syncFromStore();
    var today = todayKey(), r = SAL.canAsk(S, today, salonOct());
    if (!r.ok) { d.close(); salonRefusal(r.reason); return false; }
    if (!SAL.canOffer(S, today, hex).ok) {   /* 그새 지금 색 · 쉬는 색이 됐다 (다른 탭) — 고른 것을 놓고 그 사실 한 줄 (다시 고르게) */
      var was = SAL.bottles(S, today).filter(function (x) { return x.hex === hex; })[0];
      renderSalonSheet(); var nm = $('salon-name'); if (nm && was) nm.textContent = was.say;
      return false;
    }
    var dev = DEV_EXPLICIT && salonNext ? SAL.humanAnswer(salonNext === 'none' ? null : salonNext) : undefined;
    var ask = SAL.makeAsk(S, { at: Date.now(), today: today, offer: hex, answer: dev });
    if (!ask) { d.close(); return false; }
    if (dev) { salonNext = null; paintSalonNext(); }
    setSalonActive(true);   /* 저장보다 먼저: 다른 탭 · 다시 그리기가 연출 전에 장면 몸색을 바꾸지 않게 (applyLook 을 미룬다) */
    /* 묻는 그 순간 쓰다듬기 뒤끝을 걷는다 (검증 11-10 E2): 2 s 뒤의 '…' 예약 (pet — 11-13 전엔 '…좋아') 을 지우고, 떠 있던 혼잣말 · 톡 한 줄 · 생각 말풍선을 내린다.
       예전엔 시트가 닫히는 0.25 s 뒤 (salonSettle) 에야 지워서, 물음 바로 뒤에 코드가 쓴 그 말풍선이 뜨고 곧이어 '안 바꿀래.' 가 나올 수 있었다 — 마음을 바꾼 것처럼 읽힌다. 대답 말풍선은 이 뒤에 뜬다 */
    clearTimeout(petTimer); if (oct.state === 'pet') octState('idle');
    var ob = $('oct-bubble'); if (ob && !ob.hidden) bubble('', 0);
    SAL.commit(S, ask); save(); rememberAsk(ask);   /* 물음 한 줄 + ('바꾸기' 면) colors 한 줄 + octopus.color + 사본 — 한 번에 */
    salonSound('ask');
    salonStage(ask, { focus: opener === $('btn-salon'), ring: !!ring });
    d.close();   /* 연출 중이라 내민 병은 그대로 앞에 있다 (close 처리가 salonOffer(null) 을 하지 않는다) */
    return true;
  }
  /* 연출 기다림: ms 뒤 (끝으로 감으면 바로) */
  function stageWait(my, ms) {
    if (salonRun !== my) return Promise.resolve();
    return new Promise(function (res) {
      var t = 0;
      function done() { clearTimeout(t); var i = my.wakers.indexOf(done); if (i >= 0) my.wakers.splice(i, 1); res(); }
      t = setTimeout(done, Math.max(0, ms));
      my.wakers.push(done);
    });
  }
  /* 연출 중 고른 이의 얼굴 (상태가 바뀌어 장면이 기본 얼굴로 돌려도 다시) */
  function stageFace() { if (salonRun && salonRun.face && scene) scene.setExpression(salonRun.face); }
  function relaxFace(ms) { clearTimeout(exprTimer); exprTimer = setTimeout(function () { if (scene && !salonRun && oct.state !== 'sleep') scene.setExpression(STATE_EXPR[oct.state] || 'idle'); }, Math.max(0, ms)); }
  /* 물음 행 DOM (SALON.rows → 집 · 문어 목소리 행). 행 3 꼬리 span.lby = 누가 정했나 (데모 규칙 · 모델 · 사람이 정함 — 아무도 안 골랐으면 없음) */
  function salonRowDOM(ask, r) {
    var row;
    if (r.voice === 'octopus') row = logRow(r.label, rawSpan(r.text, r.raw ? 'model' : null), 'c-amber', false, r.expr || 'idle');   /* 고른 이의 말 원문 (모델 말은 data-raw — 한 글자도 안 바꾼다) */
    else {
      var fr = document.createDocumentFragment(); fr.appendChild(document.createTextNode(r.text));
      if (r.tail) { fr.appendChild(document.createTextNode(' ')); fr.appendChild(h('span', { class: 'lby', text: r.tail })); }   /* 사이 한 칸: 한 줄 알림(rowToast) · 낭독이 '…그대로야.데모 규칙' 으로 붙지 않게 */
      row = logRow(r.label, fr, 'c-amber', false, null);
    }
    row.setAttribute('data-salon', ask.id); row.setAttribute('data-n', String(r.n));
    return row;
  }
  /* 물음 하나의 행들 (upto 번 행까지 — 없으면 연출 중인 물음은 지금 박자까지, 아니면 전부). 두 번 그리지 않는다 */
  function salonRowsDOM(ask, upto) {
    if (!SAL || !ask) return [];
    var lim = upto != null ? upto : (salonRun && salonRun.ask.id === ask.id ? salonRun.n : 3);
    return SAL.rows(ask, S.octopus.name).filter(function (r) { return r.n <= lim; }).map(function (r) { return salonRowDOM(ask, r); });
  }
  function askById(id) { var a = salonAsks(); for (var i = 0; i < a.length; i++) if (a[i] && a[i].id === id) return a[i]; return null; }
  /* 연출 박자에 맞춰 오늘 로그에 행을 붙인다 (upto 번 행까지). 다른 탭이 같은 날 먼저 물어 이 물음이 밀렸으면(dropped) 더 그리지 않는다 */
  function stageRows(my, upto) {
    var a = askById(my.ask.id) || my.ask;
    if (a.status === 'dropped') { my.n = 3; return false; }
    var rows = SAL.rows(a, S.octopus.name).filter(function (r) { return r.n > my.n && r.n <= upto; });
    my.n = Math.max(my.n, upto);
    if (!rows.length) return true;
    var log = $('log'), sec = log && log.querySelector('[data-day="' + a.date + '"]');
    if (!sec && a.date === todayKey()) sec = ensureTodaySection();
    if (sec) rows.forEach(function (r) { appendLogRow(sec, salonRowDOM(a, r)); });
    return true;
  }
  /* 연출 (docs/SALON.md §3.3 · §3.4): 시트 닫힘 → 행 1 → (걷던 걸음 도착 · 쓰다듬기 끝) → 숨 고르기 1.0 s → 움츠림 0.5 s (두 답이 같다) → 대답
     (얼굴 = 고른 이의 expr · 말이 있으면 말풍선 + 행 2) → '바꾸기': 거울 옆으로 → 대야 · 붓기 · 첨벙(새 색) · 털기 · (기쁨) · (거울 보기) · 치움 / '그대로': 병이 제자리로 · 몸을 앞으로
     / 대답 없음: 가만히 · 병이 제자리로 → 행 3. 지킴이: 250 ms 마다 — 탭이 숨으면 · 예상 길이 × 속도 + 4 s 를 넘기면 끝으로 감는다 (salonFinish). → Promise */
  function salonStage(ask, o) {
    o = o || {};
    if (salonRun) salonFinish();
    var st = (SAL && SAL.staging(ask)) || { action: null, color: null, expr: 'idle', joy: false, look: false, bubble: null }, sp = speed(), red = reduced();
    var dye = st.action === 'dye' && !!st.color;
    var my = salonRun = { ask: ask, st: st, n: 0, face: null, t0: Date.now(), wakers: [], iv: 0, focus: !!o.focus, ring: !!o.ring, resolve: null };
    my.expect = 250 + 4000 + 1500 + (dye ? 400 + 7000 + 6500 : 2600);   /* ms (× 속도) — 넘으면 지킴이가 감는다 */
    var done = my.done = new Promise(function (res) { my.resolve = res; });
    setSalonActive(true);   /* 돌아다니기 · 생각 말풍선 · 쓰다듬기 · 톡 한 줄 · 창문 걷기 · 낮잠 들기를 멈춘다 · 거울 단추 · 놀이방 문 숨김 */
    my.iv = setInterval(function () { if (salonRun !== my) { clearInterval(my.iv); return; } if (document.hidden || Date.now() - my.t0 > my.expect * speed() + 4000) salonFinish(); }, 250);
    function live() { return salonRun === my && !!scene; }
    function wait(ms) { return stageWait(my, ms * sp); }
    function beat(ev) {   /* 장면 박자 (salonDye onBeat): 소리 훅 · 반짝 · 새 색이면 로그 초상과 장면 설명도 */
      if (!ev) return;
      if (ev.act === 'done') { refreshPortraits(); updateSceneDesc(); if (ev.skipped) return; }
      if (ev.act === 'joy' && window.UIART && UIART.fx) UIART.fx('sparkle');
      if (ev.act === 'tub') salonSound('tub', { on: !!ev.on });
      else if (ev.act === 'splash' || ev.act === 'drain') salonSound(ev.act);
      else if (ev.act === 'done') salonSound('done', { color: ev.color, joy: !!ev.joy });
    }
    function answer() {   /* 대답을 보이는 순간: 얼굴 = 고른 이의 expr (데모 '바꾸기' happy · '그대로' idle · 사람 · 아무도 = idle). happy 면 장면의 기본 폴짝 2번 */
      my.face = st.expr || 'idle';
      scene.setExpression(my.face);
      if (st.bubble) {   /* 말이 있을 때만 말풍선 (앞 24자 + '…') + 행 2 (전문). 말이 없으면 둘 다 없다 — 데모 문구로 채우지 않는다 */
        var given = ask.by === 'model';
        bubble(st.bubble, clamp(2000 + 90 * Array.from(st.bubble).length, 2600, 4600), 'say', given ? { raw: 'model', rawText: st.bubble, tap: true } : null);
        if (given) { tapGivenBy = 'model'; renderBrainTag(); clearTimeout(tapTagTimer); tapTagTimer = setTimeout(function () { tapGivenBy = null; renderBrainTag(); }, 4700); }   /* 모델 말이 떠 있는 동안 '데모' 꼬리표를 숨긴다 (톡 한 줄과 같은 규칙) */
      }
      stageRows(my, 2);
      salonSound('answer', { action: st.action, by: ask.by, joy: !!st.joy });
    }
    function runDye() {
      if (!live() || typeof scene.salonDye !== 'function') return;
      var p = Promise.resolve(scene.salonDye(st.color, { joy: !!st.joy, look: !!st.look, id: ask.id, onBeat: beat }));
      /* 모션 줄이기: 움직임 없는 칸들이라 (약 1.4 s) 느린 기기에서 프레임이 늦어도 1.6 s 가 지나면 끝 칸으로 (새 색 · 대야 치움) — 리듬은 남기고 기다림은 늘리지 않는다 */
      if (red) p = Promise.race([p, stageWait(my, 1600 * sp)]).then(function () { var m = live() && typeof scene.motion === 'function' ? scene.motion().salon : null; if (m && m.active === 'dye' && typeof scene.salonFinish === 'function') scene.salonFinish(); });
      return p.then(function () { stageFace(); });
    }
    function toMirror() {   /* '바꾸기' 를 고른 뒤에만 거울 옆으로 (말풍선 0.4 s 뒤). 이미 거기면 말풍선 1.6 s 를 기다린다 · 모션 줄이기면 바로 그 자리 (말풍선은 그대로 떠 있다) */
      var there = oct.anchor === 'salon' && oct.state !== 'walk';
      if (red) { if (!there) { octPlace('salon'); octState('idle'); stageFace(); } return Promise.resolve(); }
      if (there) return wait(1600);
      return wait(400).then(function () {
        if (!live()) return;
        var w = walkTo('salon'); stageFace();
        return Promise.race([w, stageWait(my, 7000 * sp)]).then(function () {
          if (!live()) return;
          if (oct.state === 'walk' && typeof scene.finishWalk === 'function') scene.finishWalk();   /* 7 s 안에 못 가면 그 자리로 */
          octState('idle'); stageFace();
        });
      });
    }
    Promise.resolve()
      .then(function () { return wait(red ? 0 : 250); })   /* 시트가 닫힌다 */
      .then(function () { if (!live()) return; stageRows(my, 1); return salonSettle(my); })   /* 행 1 (집 목소리: '파란색 어때? 하고 물어봤어.') · 걷던 걸음은 도착을 기다리고 (4 s) 쓰다듬기는 끝낸다 */
      .then(function () { if (live() && typeof scene.salonClearView === 'function') scene.salonClearView(); return wait(1000); })   /* 숨 고르기 (모션 줄이기에도 리듬은 남긴다) · 11-12 (검증): 내 캐릭터가 문어 · 거울 앞을 가리고 있으면 지금 비켜선다 (두 답이 같다 — 대답이 보이기 전에) */
      .then(function () { if (!live()) return; scene.setOctState('ponder'); return wait(red ? 150 : 500); })   /* 움츠림 (얼굴 idle · 먹물 · 소리 없음 — 두 답이 같다 · 모션 줄이기면 움직임 없이 0.15 s 멈춤만) */
      .then(function () {
        if (!live()) return;
        octState('idle'); answer();
        if (dye) return toMirror().then(runDye);
        if (st.action === 'keep') return wait(st.bubble ? 1600 : 600).then(function () { if (live() && typeof scene.salonKeep === 'function') return scene.salonKeep(); });   /* 병이 제자리로 · 몸을 앞으로 (얼굴은 고른 이의 것 그대로) */
        return wait(st.bubble ? 1600 : 600).then(function () { if (live() && typeof scene.salonOffer === 'function') scene.salonOffer(null); return wait(300); });   /* 대답 없음 · 메뉴 밖: 가만히 · 병만 제자리로 */
      })
      .then(function () { if (live()) stageEnd(my, false); }, function (e) { console.warn('[app] salon stage', e); stageEnd(my, true); });
    return done;
  }
  /* 연출 앞: 쓰다듬는 중이면 끝내고, 걷는 중이면 도착을 기다린다 (최대 4 s, 넘으면 그 자리로 건너뜀) */
  function salonSettle(my) {
    if (oct.state === 'pet') { clearTimeout(petTimer); octState('idle'); }
    if (oct.state !== 'walk') return Promise.resolve();
    return Promise.race([oct.walkP || Promise.resolve(), stageWait(my, 4000 * speed())]).then(function () {
      if (salonRun !== my || !scene) return;
      if (oct.state === 'walk') { if (typeof scene.finishWalk === 'function') scene.finishWalk(); octState('idle'); }
    });
  }
  /* 연출 끝 (fast = 감기: 주 버튼 · 숨은 탭 · 시간 넘김 · 불러오기 · 초기화 · 2D 폴백 — 남은 연출을 한 번에: 새 색 · 대야 치움 · 병 제자리 · 남은 행) */
  function stageEnd(my, fast) {
    if (!my || salonRun !== my) return false;
    salonRun = null; clearInterval(my.iv);
    my.wakers.splice(0).forEach(function (f) { f(); });   /* 기다리던 박자는 풀리고 (뒤 박자는 salonRun 이 바뀐 걸 보고 멈춘다) */
    if (fast && scene) {
      try {
        if (typeof scene.salonFinish === 'function') scene.salonFinish();
        if (oct.state === 'walk' && typeof scene.finishWalk === 'function') scene.finishWalk();
        if (oct.state !== 'sleep' && oct.state !== 'away') octState('idle');
      } catch (e) { console.warn('[app] salonFinish', e); }
    }
    /* 먼저 푼다, 그다음 행 (검증 11-10 E4): 예전엔 행 3 을 붙이다 (행 DOM · UIART.syncLog · 알림) 오류가 나면 salonActive 가 켜진 채 남았다 — salonRun 은 이미 null 이라 다시 감을 길도 없어
       새로고침 전까지 거울 · 문 단추가 숨고 톡 · 쓰다듬기 · 돌아다니기 · 낮잠이 멈췄다. 이제 어느 칸이 실패해도 나머지는 그대로 하고 약속(done)도 푼다 */
    try { setSalonActive(false); }   /* 미룬 몸색 맞춤 (감았으면 여기서 새 색 · 연출이 이미 칠했으면 할 일 없음) · 거울 단추 · 놀이방 문 */
    catch (e) { salonActive = false; console.warn('[app] salon release', e); }
    try { stageRows(my, 3); }   /* 남은 행 (두 번 그리지 않는다) */
    catch (e) { console.warn('[app] salon rows', e); }
    try {
      relaxFace(fast ? 0 : 3000);
      if (my.focus && (!document.activeElement || document.activeElement === document.body)) { var b = $('btn-salon'); if (b && !b.hidden) focusRoomBtn(b, my.ring); }   /* 키보드로 물었으면 거울 단추로 돌아온다 (연출 중엔 숨어 있었다) */
      updateSceneDesc();
    } catch (e) { console.warn('[app] salon end', e); }
    /* 다음 돌아다니기는 대답 뒤 20–40 s (검증 11-10 W10 = P8 의 때 쪽): 연출 중엔 예약이 미뤄지기만 해서 끝나자마자 (1 s 안에) 걸어 나갈 수 있었다 — '안 바꿀래.' 바로 뒤면 돌아서 가 버리는 것처럼 읽힌다.
       두 답 모두 · 예약이 있던 때만 다시 건다 (산책 중 · 고정 앵글엔 예약이 없다) */
    if (oct.wanderTimer) scheduleWander();
    my.resolve({ id: my.ask.id, fast: !!fast });
    return true;
  }
  function salonFinish() { return stageEnd(salonRun, true); }
  /* 개발용 '다음 미용실 대답' (데모 패널 · ?dev=1 을 직접 붙인 탭만 — docs/SALON.md §1.2): 규칙대로 · 바꾸기 · 그대로 · 대답 없음. 고른 답은 by 'human' (사람이 정함) 으로 적힌다 */
  var SALON_NEXT = [['', '규칙대로'], ['dye', '바꾸기'], ['keep', '그대로'], ['none', '대답 없음']];
  function paintSalonNext() { document.querySelectorAll('[data-salon-next]').forEach(function (b) { chipOn(b, (b.dataset.salonNext || null) === salonNext); }); }
  function bindSalonDev() {
    var demoEl = $('demo'), at = $('dev-look');
    if (!DEV_EXPLICIT || !demoEl || !SAL || $('dv-salon')) return;
    var row = h('div', { class: 'filters', role: 'group', 'aria-label': '다음 미용실 대답' });
    SALON_NEXT.forEach(function (p) {
      var b = h('button', { type: 'button', class: 'fchip', 'data-salon-next': p[0], 'aria-pressed': 'false', text: p[1] });
      b.addEventListener('click', function () { salonNext = p[0] || null; paintSalonNext(); });
      row.appendChild(b);
    });
    var box = h('div', { class: 'dv dv-salon', id: 'dv-salon' }, [h('span', { text: '다음 미용실 대답' }), row]);
    if (at && at.parentNode === demoEl) demoEl.insertBefore(box, at); else demoEl.appendChild(box);
    paintSalonNext();
  }
  /* 장면에 보이는 모습(문어 색 · 내 모습)을 S.settings 에 맞춘다 — 불러오기 · 전체 초기화 · 다른 탭의 저장을 받은 뒤 (renderAll 은 장면을 안 건드려 설정 칩은 새 값인데 3D 캐릭터·미리보기는 옛 모습이던 결함, 리뷰 11-08).
     내 모습은 장면의 look 과 다를 때만 다시 만든다(지오메트리 7개 교체) · 문어 색은 setColor 가 싸서 그냥 다시 */
  function syncSceneLook() {
    if (!scene) return;
    try {
      if (typeof scene.setLook === 'function') scene.setLook({ style: lookStyle(), shader: lookShader() });
      if (typeof applyLook === 'function') applyLook({ still: true });   /* 몸 색은 미용실 쪽 applyLook 이 (S.octopus.color) */
      var have = (typeof scene.player === 'function' && scene.player()) ? JSON.stringify(scene.player().look) : null;
      if (typeof scene.setPlayer === 'function' && have !== JSON.stringify(lookNowWorn())) scene.setPlayer(lookNowWorn());   /* 11-21: 입어 보는 중인 것 (저장 안 함) 을 얹은 모습 */
    } catch (e) { console.warn('[app] syncSceneLook', e); }
  }
  /* 내 모습 한 칸 바꾸기 (설정 시트 칩): 저장 → 장면이 setPlayer 를 알면 메시 다시 → true. 장면 API 는 이 빌드에 없을 수 있어 typeof 로 지킨다 (2D 는 아무것도 안 그리지만 저장은 된다) */
  function setPlayerPart(cat, id) {
    var P = playerParts();
    if (!P[cat] || !P[cat].some(function (x) { return x.id === id; })) return false;
    if (!isOwned(cat, id)) return false;   /* 11-21: 가게 물건은 가진 것만 입는다 */
    var next = Object.assign({}, S.settings.player); next[cat] = id;
    S.settings.player = normalizePlayer(next);
    save();
    if (TRY && TRY[cat]) delete TRY[cat];   /* 11-21: 고른 갈래는 입어 보기가 끝난다 */
    if (scene && typeof scene.setPlayer === 'function') { try { scene.setPlayer(lookNowWorn()); } catch (e) { console.warn('[app] setPlayer', e); } }
    return true;
  }

  /* ───────────────────────── octopus (§7.1 상태 기계 — 그림은 scene 이 그린다) ───────────────────────── */
  var ANCHORS = { door: 1, window: 1, crate: 1, board: 1, blanket: 1, center: 1, salon: 1 };   /* salon = 미용실 거울 옆 (장면 ANCHORS.salon — 거울이 없으면 'center') */
  var oct = { state: 'idle', anchor: 'center', wanderTimer: null, busy: false, walkP: null };
  function anchorName(name) { if (name === 'blanket' && S.room.lantern < 4) return 'center'; if (name === 'salon' && !mirrorUp()) return 'center'; return ANCHORS[name] ? name : 'center'; }
  /* 돌아다니는 곳: 거울이 있으면 거울 옆도 (가끔 지나가면 거울 속 문어가 보인다 — 거울을 찾게 하는 꾸밈일 뿐 결정이 아니다, 기록 없음) */
  function allowedIdleAnchors() {
    var a = ['window', 'center'];
    if (S.room.lantern >= 2) a.push('crate');
    if (S.room.lantern >= 4) a.push('blanket');
    if (S.room.posterOrder.length) a.push('board');
    /* 11-11: 거울은 위층으로 이사했다 — 다락의 빈 벽 앞에 서성이지 않는다 (예전: if (mirrorUp()) a.push('salon')) */
    return a;
  }
  function octPlace(anchor) { oct.anchor = anchorName(anchor); scene.jumpTo(oct.anchor); updateSceneDesc(); }
  function octState(st, extra, quiet) {
    scene.setOctState(st, extra);
    octMirror(st, quiet);
  }
  /* 화면 낭독기용 장면 설명 한 줄 (#scene-desc, docs/research/a11y-and-mobile-perf.md 4): 3D 캔버스는 aria-hidden 이라 장면 칸이 비어 읽힌다.
     장소 · 등불 · 날씨 · 시각대 · 문어 자리와 상태를 지금 값 그대로. 라이브 영역 아님 (사건은 #log 가 읽어 준다). 글자가 바뀔 때만 쓴다 */
  var WX_DESC = { rain: '비 오는', drizzle: '가랑비 오는', clear: '맑은', snow: '눈 오는' };
  var SPOT_DESC = { window: '창가', center: '방 가운데', crate: '나무 상자 옆', blanket: '담요 위', board: '포스터 판 앞', door: '문 앞', salon: (SAL && SAL.TEXT.spot) || '거울 옆' };
  var DOING_DESC = { idle: '쉬고 있어', stay: '쉬고 있어', sleep: '자고 있어', pet: '쓰다듬받고 있어', happy: '통통 뛰고 있어', anticipate: '나갈 채비 중이야', hang: '포스터를 붙이고 있어', carry: '포스터를 들고 있어' };
  function partOfDay(hr) { return hr < 5 ? '밤' : hr < 9 ? '아침' : hr < 17 ? '낮' : hr < 19 ? '저녁' : '밤'; }
  var HOME_DESC = '문어는 산책에서 돌아왔어. 다락에 가면 귀가를 볼 수 있어.';   /* 11-24 (검토): 귀가 장면을 기다리는 동안 (homeWait) — 쪽지 · 알림과 같은 사실 */
  function octOutDesc() { return homeWaitOn ? HOME_DESC : oct.state === 'away' || sceneCeremony() === 'depart' ? '문어는 산책 나갔어.' : '문어는 다락방에 있어.'; }
  function sceneDescText() {
    if (sceneView() === 'yard')   /* 11-15 마당: 문어는 따라 나오지 않는다 */
      return '마당, ' + (WX_DESC[weatherFor(S.room.lantern)] ? WX_DESC[weatherFor(S.room.lantern)] + ' ' : '') + partOfDay(hourNow()) + '. 집 앞에 텃밭 ' + gardenOpen() + '칸이 있어. ' + octOutDesc();
    if (sceneView() === 'play') {   /* 놀이방 (8물결): 문어는 다락(또는 산책). 11-18: 식탁에 불렀으면 맞은편 · 식탁의 요리 · 따라다니는 효과 (3D 만 — 2D 엔 식탁이 없다) */
      var atT = octAtTable(), md = sceneMode === '3d' && MEALR ? MEALR.sceneDesc(S, todayKey(), S.octopus.name, atT) : '';
      return '놀이방, ' + partOfDay(hourNow()) + '. 다락방 달리기 오락기랑 작은 부엌이 있어. ' + (md ? md + (atT ? '' : ' ') : '') + (atT ? '' : octOutDesc());
    }
    var lv = S.room.lantern, outside = sceneMode === '3d' && !!scene && typeof scene.place === 'function' && scene.place() === 'exterior';   /* 2D 무대는 바깥을 그리지 않는다 (장소 값만 기억) → 늘 다락 */
    var loft = !outside && sceneView() === 'loft', up = loft && octWithMe();   /* 11-12 (검증): 위층에서도 다락 · 다락 자리를 읽었다 — 위층이면 위층, 문어가 따라 올라와 있으면 '위층', 아래층에 있으면 '아래층' */
    var where = outside ? '집 바깥' : loft ? '위층 다락 옷방' : lv ? '등불 ' + lv + '칸 켜진 다락' : '불씨 하나 켜진 다락';   /* 0칸이어도 등불 속 불씨는 켜져 있다 */
    var wx = WX_DESC[weatherFor(lv)], st = oct.state, cname = sceneCeremony();
    /* 출발·귀가 의식은 장면이 스스로 걷고 장소를 바꾼다 (APP 의 oct.state 는 의식이 끝나야 바뀐다) → 의식 이름대로 */
    var who = cname === 'depart' ? '문어는 나가는 중이야.' : cname === 'return' ? '문어는 돌아오는 중이야.'
      : st === 'away' ? (homeWaitOn ? HOME_DESC : '문어는 산책 나갔어.') : st === 'walk' ? (loft && !up ? '문어는 아래층에서 걸어가는 중이야.' : '문어는 걸어가는 중이야.')   /* 11-12 (검증): 위층에서 들으면 아래층에서 걷는 줄 몰랐다 */
      : '문어는 ' + (up ? (oct.anchor === 'salon' ? '위층 ' + SPOT_DESC.salon : '위층') : (loft ? '아래층 ' : '') + (SPOT_DESC[oct.anchor] || '방 가운데')) + '에서 ' + (DOING_DESC[st] || '쉬고 있어') + '.';
    /* 몸 색 한 마디 (docs/SALON.md §3.8 — 색이 문어의 일이 됐으니 못 보는 사람도 안다): 집에 있을 때만 · 지금 장면에 보이는 색 (미용실 연출 중엔 첨벙 전까지 옛 색) */
    var home = !cname && st !== 'away', hex = home && SAL ? (scene && typeof scene.color === 'function' ? scene.color() : S.octopus.color) : null, cn = hex ? SAL.colorName(hex) : null;
    return where + ', ' + (wx ? wx + ' ' : '') + partOfDay(hourNow()) + '. ' + who + (cn ? ' ' + SAL.TEXT.desc.replace('{color}', cn) : '');
  }
  function updateSceneDesc() { var el = $('scene-desc'); if (!el) return; var t = sceneDescText(); if (el.textContent !== t) el.textContent = t; }
  /* APP 쪽 상태만 (라벨 · UI 아트). 의식 중엔 장면이 스스로 setOctState 하므로 이것만 부른다. quiet = UIART 훅 생략 (먹물을 이미 문 앞에서 뿌렸을 때) */
  function octMirror(st, quiet) {
    oct.state = st;
    updateSceneDesc();
    var lbl = $('oct-label');
    if (lbl) { lbl.textContent = st === 'sleep' ? SLEEP_LABEL : st === 'away' ? '' : st === 'anticipate' ? '출발 중…' : '';   /* 이름표는 글자만 (예전 💤 는 뺐다) */
      if (lbl.textContent && window.UIART && UIART.snapLeft) UIART.snapLeft(lbl); }
    if (st === 'sleep') scheduleDreamLabel();
    if (!quiet && window.UIART) UIART.onState(st);   /* zzz · 출발 먹물 (js/ui-art.js) */
    /* 소리: 움츠림·나감·잠 (js/audio.js). 잠들 때는 방금 끝낸 차례의 반응을 같이 (D-1: 자장가는 밤이거나 '졸림' 일 때만 — 고르는 건 audio.js).
       반응이 없는 차례 · 산책 뒤가 아닌 잠(부팅 · 2D 전환)은 null */
    if (window.AUDIO) { var ad = { state: st, skip: skipFlag }; if (st === 'sleep') { ad.reaction = sleepReaction; sleepReaction = null; } AUDIO.on('state', ad); }
    syncSalonSpot();   /* 문어가 나가 있으면 (2D 포함) 거울 단추를 숨긴다 */
  }
  var sleepReaction = null;   /* finalPose 가 잠재우기 직전에 넣는다 → 다음 'sleep' 상태 훅 한 번만 */
  var SLEEP_LABEL = '자는 중';   /* 11-13 (금지선 1): 예전엔 '꿈꾸는 중' 과 번갈았다 — 문어 속 경험을 지어내는 말이라 뺐다 */

  /* ── 출발·귀가 의식 (DESIGN §15.3 · SCENE.md "바깥·계절·전환"): 다락 문 → 전환 → 현관 → 계단 → 길 → 화면 밖 / 그 거꾸로.
     장면이 dt 로 돌리는 작업 큐라 끝날 때까지 moveTo/setOctState 를 부르지 않는다. 건너뛰기 = 남은 의식을 한 번에 감아 끝낸다(jumpCeremony).
     탭이 숨어 rAF 가 멈추거나 30 s 를 넘기면 역시 감는다 → 바깥에 멈춘 채 남지 않는다. 2D 폴백은 장소 값만 기억하고 다음 틱에 끝난다 ── */
  var cer = { kind: '', seq: 0, ink: false, raf: 0, stop: null };
  function hasCeremony() { return !!scene && typeof scene.departCeremony === 'function' && typeof scene.returnCeremony === 'function'; }
  function sceneCeremony() { return (scene && typeof scene.ceremony === 'function') ? scene.ceremony() : ''; }
  function ensureAttic() {   /* 의식이 없는데 바깥이면 즉시 다락으로 (집에 있는 동안 바깥이 보이는 일은 없다) */
    if (!scene || typeof scene.setPlace !== 'function' || sceneCeremony()) return;
    if (typeof scene.place === 'function' && scene.place() !== 'attic') { scene.setPlace('attic', { instant: true }); updateSceneDesc(); }
  }
  function jumpCeremony() {   /* → true 면 의식이 끝났다 (프레임이 못 도는 동안엔 false — 컨텍스트 잃음 등) */
    if (!sceneCeremony()) return true;
    if (typeof scene.debugStep !== 'function') return false;
    /* 모션 감소 동안 새로 시작하는 마디는 0 s → 지금 마디만 0.1 s 스텝으로 마저 감으면 남은 큐가 한 프레임에 끝난다 (onDone 은 그 안에서 불린다) */
    scene.setReducedMotion(true);
    for (var n = 0; sceneCeremony() && n < 120; n++) scene.debugStep(0.1);
    scene.setReducedMotion(reduced());
    if (typeof scene.resume === 'function') scene.resume();
    return !sceneCeremony();
  }
  function letGoCeremony() { if (cer.stop) cer.stop(); }   /* 지금 기다리는 의식을 감지 않고 놓는다 (sceneFor 안에선 cer 가 wrap_up 의 지역 변수라 이걸 부른다) */
  function abandonCeremony() {   /* 감아도 안 끝나면 장면 의식을 버리고 다락으로 — 흐름은 멈추지 않는다 */
    if (scene && typeof scene.cancelCeremony === 'function') scene.cancelCeremony();
    else if (scene && typeof scene.setPlace === 'function') scene.setPlace('attic', { instant: true });
  }
  /* 먹물은 문어가 실제로 현관문을 나설 때 (바깥으로 바뀐 뒤 문어가 다시 보이는 첫 프레임) — 문어 발밑 */
  function watchDoorExit(my) {
    cancelAnimationFrame(cer.raf);
    if (typeof scene.motion !== 'function') return;
    (function tick() {
      if (cer.seq !== my || cer.ink || typeof scene.motion !== 'function') return;   /* 도중에 2D 폴백으로 바뀌면 (sceneLost) 그만 */
      var m = scene.motion();
      if (m.ceremony === 'depart' && m.place === 'exterior' && m.octVisible && !m.trans) { cer.ink = true; if (window.UIART) UIART.fx('ink'); return; }
      if (m.ceremony === 'depart') cer.raf = requestAnimationFrame(tick);
    })();
  }
  /* kind: depart · return · peek(arg = peekOutside 인자) · leave → Promise<{ ink, cancelled }>. cancelled = 다른 의식이 덮어 조용히 취소됨 (데모 조작).
     기웃·퇴장은 앞 의식 뒤에 줄을 서므로(장면 이름이 아직 앞 것) 자기 이름을 한 번 본 뒤에 이름이 바뀌어야 '덮였다' 로 본다. 모션 감소는 장면이 처리(한 프레임 / 기웃 0.4 s) */
  var CER_FN = { depart: 'departCeremony', 'return': 'returnCeremony', peek: 'peekOutside', leave: 'leaveOutside' };
  function runCeremony(kind, arg) {
    if (!hasCeremony() || typeof scene[CER_FN[kind]] !== 'function') return Promise.resolve({ ink: false, cancelled: false });
    var my = ++cer.seq, t0 = Date.now();
    /* quick = 데려온 귀가 (큰 버튼, 11-08): 길·계단은 건너뛰고 다락 문으로 짧게 들어온다 (장면이 0.3 s 전환 + 2배 걸음). 건너뛰기여도 감지 않는다 */
    var quick = kind === 'return' && !!(arg && arg.quick);
    cer.kind = kind; cer.ink = false;
    if (window.AUDIO) AUDIO.on('ceremony', { kind: kind, skip: skipFlag });   /* 소리: 출발·귀가 징글 (js/audio.js) */
    var p = kind === 'peek' ? scene.peekOutside(arg) : quick ? scene.returnCeremony(null, { quick: true }) : scene[CER_FN[kind]]();
    if (kind === 'depart' && sceneMode === '3d') watchDoorExit(my);
    if (skipFlag && !quick) jumpCeremony();
    return new Promise(function (resolve) {
      var done = false, iv = null, seen = sceneCeremony() === kind, blank = 0, stuck = 0;
      function fin(cancelled) {
        if (done) return; done = true; clearInterval(iv);
        if (cer.stop === stop) cer.stop = null;
        var ink = cer.seq === my && cer.ink;
        if (cer.seq === my) { cancelAnimationFrame(cer.raf); cer.kind = ''; }
        updateSceneDesc();
        resolve({ ink: ink, cancelled: !!cancelled });
      }
      function stop() { fin(true); }   /* 걸어서 오던 귀가를 짧은 귀가로 바꿀 때 (sceneFor 'return'): 이 의식은 감지 않고 놓는다 — 장면은 새 의식이 덮는다 */
      cer.stop = stop;
      Promise.resolve(p).then(function () { fin(false); }, function () { fin(false); });
      updateSceneDesc();
      iv = setInterval(function () {
        updateSceneDesc();   /* 의식 중 장소(다락 ↔ 집 바깥)는 장면이 바꾼다 → 250 ms 마다 따라간다 (글자가 바뀔 때만 쓴다) */
        var name = sceneCeremony();
        if (name === kind) { seen = true; blank = 0; }
        else if (name && seen) { fin(true); return; }        /* 끝났으면 p 가 먼저 풀렸다 → 여기 오면 다른 의식이 덮은 것 */
        else if (!name && ++blank > 2) { fin(false); return; }   /* 장면이 조용히 끝냈는데 Promise 를 못 받음 — 흐름은 멈추지 않는다 */
        /* 건너뛰기면 감는다 — 짧은 귀가(quick) · 데려온 귀가가 이미 다락에 들어와 마저 걷는 중(homing)은 빼고 (끝까지 보인다) */
        if (document.hidden || (skipFlag && !quick && !(revealing && revealing.homing)) || Date.now() - t0 > 30000 * speed()) {
          if (jumpCeremony()) stuck = 0;
          else if (++stuck > 3) { abandonCeremony(); fin(false); }   /* 1 s 동안 감아도 그대로 */
        }
      }, 250);
    });
  }
  /* ── 바깥 기웃 (뽈뽈 중 "찾았다!"는 다락이 아니라 바깥에서, SCENE.md "바깥 기웃"): 출발 의식 뒤 기웃마다 peekOutside → 자세를 잡는 순간
     말풍선 + 그 기웃의 로그 행을 같이. 말풍선은 상태대로 정직하게 (읽음/처음 = 외침 · 책장 = 생각 · 모의 = 속삭임 · 실패 = 말). #oct 오버레이는
     나가 있는 동안 .st-away 로 숨으므로 말풍선이 떠 있는 동안만 인라인으로 들어 올린다 (3D 는 #oct-inner 가 없어 말풍선만 보인다) ── */
  var liftTimer = null;
  function liftOverlay(ms) { var el = $('oct'); if (!el) return; el.style.visibility = 'visible'; el.style.opacity = '1'; el.style.transition = 'none'; clearTimeout(liftTimer); liftTimer = setTimeout(dropOverlay, ms + 200); }
  function dropOverlay() { clearTimeout(liftTimer); var el = $('oct'); if (el) { el.style.visibility = ''; el.style.opacity = ''; el.style.transition = ''; } }
  function peekStatus(ev) { return STATUS_LABEL[ev.status] ? ev.status : 'failed'; }   /* 로그 행과 같은 규칙 (모르는 상태 = 못 읽음) */
  function peekBubble(ev, firstN, trip) {
    var ic = stopIcon(ev), st = peekStatus(ev), id = ev.target && ev.target.id;   /* 말 뒤에 그곳의 코너 그림 하나 (예전 이모지 자리 — 말에는 글자만) */
    /* 모델·사람이 고른 산책: '찾았다!' · '처음 와 봤어!' 같은 외침(기쁨)은 코드가 지은 마음이라 쓰지 않는다 — 그 자리에서 남긴 한마디(aside)가 있으면 그것,
       없으면 상태 사실만 담담하게 (로그 행의 상태 글자와 같은 말, 외침·속삭임 모양 없이) */
    if (givenTrip(trip)) {
      if (ev.aside) return { text: clip(ev.aside, REACT_RAW_SHOW), kind: 'say', raw: rawBy(trip) };   /* 그들이 쓴 말 그대로 (40자) */
      var bookT = st === 'builtin' && ev.book && ev.book.title ? (ev.book.card ? '카드 「' : '책 「') + clip(String(ev.book.title), 14) + '」' : null;   /* 뽈뽈 도서관의 책 · 서가 카드를 읽은 곳 */
      var fact = id === 'letter_room' ? '아직 비어 있었어' : st === 'failed' ? '닫혀 있었어' : st === 'simulated' ? '문 앞까지만' : st === 'none' ? '…' : (ev.first ? '처음 온 곳 · ' : '') + (bookT || STATUS_LABEL[st] || '읽음');
      return { text: fact, kind: 'say', icon: st === 'read' || st === 'builtin' ? ic : null };
    }
    if (id === 'letter_room') return { text: '아직 비어 있었어', kind: 'say' };
    if (st === 'failed') return { text: '닫혀 있었어', kind: 'say' };
    if (st === 'simulated') return { text: '문 앞까지만', kind: 'whisper' };
    if (st === 'none') return { text: '…', kind: 'whisper' };
    if (ev.first && (st !== 'read' || firstN % 2 === 0)) return { text: '처음 와 봤어!', kind: 'shout', icon: ic };   /* 처음 온 곳: 읽음이면 '찾았다!' 와 번갈아 */
    if (st === 'read') return { text: '찾았다!', kind: 'shout', icon: ic };
    return { text: '음…', kind: 'think', icon: ic };
  }
  function peeksOutside() { return sceneMode === '3d' && !skipFlag && oct.state === 'away' && typeof scene.peekOutside === 'function' && typeof scene.place === 'function' && scene.place() === 'exterior'; }
  function peekOut(ev, show) {
    var tg = ev.target || {}, nd = tg.id ? nodeOf(tg.id) : null;
    var st = peekStatus(ev);
    var arg = { corner: (nd && nd.corner) || 'wild', roomId: tg.id || null, status: st, first: !!ev.first && (st === 'read' || st === 'builtin') };   /* 처음이어도 실패·빈 방·모의면 기뻐하는 자세 없음 */
    var b = peekBubble(ev, revealing.firstN, revealing.trip); if (ev.first) revealing.firstN++;
    revealing.outside = true;
    var shown = false, raf = 0, sawOff = false;
    function hold() {
      if (shown) return; shown = true; cancelAnimationFrame(raf);
      show();
      if (window.AUDIO) AUDIO.on('peek', { status: st, corner: arg.corner, roomId: arg.roomId, url: tg.kind === 'url', first: arg.first, skip: skipFlag });   /* 소리: 기웃 결과(상태 그대로) + 장소 테마 */
      if (skipFlag || inPlay()) return;   /* 건너뛰면 · 놀이방에 있으면 말풍선 없이 행만 (문어는 놀이방에 오지 않는다 — 8물결) */
      var ms = reduced() ? 900 : 1700;
      liftOverlay(ms); bubble(b.text, ms, b.kind, { raw: b.raw, icon: b.icon });
    }
    if (typeof scene.peek === 'function') (function tick() {   /* 자세를 잡는 첫 프레임 (앞 기웃의 hold 가 남아 있을 수 있어 꺼진 걸 한 번 본 뒤) */
      if (shown) return;
      var pk = scene.peek();
      if (!pk.hold) sawOff = true; else if (sawOff) { hold(); return; }
      raf = requestAnimationFrame(tick);
    })();
    return runCeremony('peek', arg).then(hold);   /* 끝까지 못 봤으면(탭 숨김·건너뛰기) 지금 */
  }

  /* 나가기: 의식 → 'away'. 건너뛰기면 의식 없이 바로 'away' (귀가에서 다락으로 즉시 돌아온다) */
  function departOut() {
    tutSync('walk');
    if (skipFlag || !hasCeremony()) { octState('away'); return Promise.resolve(); }
    /* 3D: 장면이 의식 첫 마디에서 스스로 walk → 다락 문까지 걷는다. 2D 폴백: 의식은 값만 바꾸므로 문까지는 여기서 걷는다 */
    var toDoor = sceneMode === '3d' ? Promise.resolve(octMirror('walk', false)) : walkTo('door');
    return toDoor.then(function () { return runCeremony('depart'); }).then(function (r) {
      if (r.cancelled) return;
      if (sceneMode === '3d') octMirror('away', true);   /* 장면이 이미 away (먹물은 문 앞에서 뿌렸다) */
      else octState('away');
    });
  }
  /* 낮잠 (DESIGN §5.9): 산책·집에 있던 날 뒤 담요에서 잠들고, 마지막으로 끝낸 차례(빈 차례 제외)에서 20분이 지나거나 그 뒤 날짜가 바뀌면 스스로 깬다.
     문어 자신의 상태일 뿐 — 타이머·연속 기록·보상 없음. 다음 초대도 깨운다(wakeUp) */
  var NAP_MS = 20 * 60 * 1000;
  /* 쉬게 하는 차례 = 마지막으로 끝낸 빈 차례 아닌 차례 (옛 기록 제외 · 끝난 시각 순, 같으면 뒤의 것) */
  function lastRestTrip() {
    var l = null;
    S.trips.forEach(function (t) { if (t && t.status === 'done' && t.kind !== 'empty' && t.by !== 'legacy' && (!l || (t.endedAt || 0) >= (l.endedAt || 0))) l = t; });
    return l;
  }
  function napOver() {
    var l = lastRestTrip();
    if (!l || !l.endedAt) return true;
    var endDay = hookToday() ? l.date : dateKey(new Date(l.endedAt));   /* 끝난 날 (날짜 훅이 있으면 훅이 정한 그 여행의 날) */
    return endDay !== todayKey() || Date.now() - l.endedAt > NAP_MS;
  }
  /* ── 깨어 있는 틈 (주인 11-08): 돌아오면 (데려왔든 아니든) 담요에서 잠깐 깨어 있다가 눕는다 — 그동안 톡 하면 그 차례 한 줄.
     S.octopus.state 'sleep' = 쉬는 중 (깨어 있는 틈 + 낮잠, 차례를 반영할 때 저장 — 예전 그대로). 틈은 이 탭에서만 센다 (rest — 게임 기록엔 없음, 새로고침만 sessionStorage 로 이어 받는다):
     보이는 다락에서만 줄어들고 (탭을 떠남 · 놀이방 · 창이 열림 · 입장 연출 · 장면을 반 넘게 아래로 내려 둠이면 멈춤) 다시 보이면 적어도 AWAKE_SEEN 은 남긴다.
     눕는 순간 상태 훅 'sleep' 한 번 (그 차례의 반응과 함께 — 자장가 규칙 D-1 그대로). 낮잠 끝(차례 끝 + 20분 · 새 날)은 예전 그대로 ── */
  var rest = null, restTimer = 0, restSeen = null, scrollRest = 0;
  function awakeMs() { var v = window.__ppolAwakeMs; return typeof v === 'number' && v >= 0 && isFinite(v) ? v : AWAKE_MS; }   /* 테스트 훅 (플레이어는 쓰지 않는다) */
  /* 이 차례 뒤 깨어 있는 틈 (ms): 빈 차례 0 · 졸림으로 마무리했으면 (데모 규칙이든 모델 · 사람이 골랐든) 짧게 · 테스트 훅이 더 짧으면 그것 */
  function awakeFor(t) { if (!t || t.kind === 'empty') return 0; var ms = awakeMs(); return reactionOf(t).r === '졸림' ? Math.min(ms, AWAKE_SLEEPY) : ms; }
  function seenMin(t) { return Math.min(AWAKE_SEEN, awakeFor(t)); }
  function wantsAwake(t) { return awakeFor(t) > 0; }
  /* 새로고침 · 다른 탭: 차례가 끝난 지 틈보다 덜 지났으면 깨어 있다 */
  function awakeByClock(t) { return wantsAwake(t) && !napOver() && Date.now() - (t.endedAt || 0) < awakeFor(t); }
  /* 장면이 화면에 반 넘게 보이는가 (로그를 읽으려고 아래로 내려 두면 틈을 세지 않는다). 화면보다 큰 장면이면 화면 높이의 반 */
  function sceneSeen() {
    var sc = $('scene'); if (!sc) return true;
    var r = sc.getBoundingClientRect(), vh = window.innerHeight || document.documentElement.clientHeight || 0;
    if (!r.height || !vh) return true;
    return Math.min(r.bottom, vh) - Math.max(r.top, 0) >= Math.min(r.height, vh) / 2;
  }
  function watching() { return !document.hidden && !inPlay() && !introUp() && !document.querySelector('dialog[open]') && sceneSeen(); }
  /* 이 탭의 새로고침에만 남은 틈을 넘긴다 (sessionStorage — 게임 기록 아님, 다른 탭 · 다른 기기에 안 간다). 읽으면 지운다 */
  function restKeep() {
    if (!rest || rest.lying) return;
    restTick(); if (!rest) return;
    try { sessionStorage.setItem(REST_KEY, JSON.stringify({ id: rest.id, left: Math.max(0, Math.round(rest.left)) })); } catch (e) { /* noop */ }
  }
  function restKept(t) {
    var o = null; try { o = JSON.parse(sessionStorage.getItem(REST_KEY) || 'null'); sessionStorage.removeItem(REST_KEY); } catch (e) { o = null; }
    return o && t && o.id === t.id && typeof o.left === 'number' && o.left > 0 ? Math.min(o.left, awakeFor(t)) : 0;
  }
  function restPhase() {
    var t = lastRestTrip();
    if (S.octopus.state !== 'sleep' || !t || napOver()) return 'up';
    return (rest && rest.id === t.id) || (!rest && oct.state !== 'sleep' && awakeByClock(t)) ? 'awake' : 'nap';
  }
  function clearRest() { clearTimeout(restTimer); restTimer = 0; if (rest) { try { sessionStorage.removeItem(REST_KEY); } catch (e) { /* noop */ } } rest = null; }
  function armRest(t, left) {   /* left 0 = 틈 없이 바로 눕는다 (테스트 훅 0 · 틈이 끝난 뒤 다른 탭) — 그때는 말풍선을 기다리지 않는다 (예전처럼) */
    clearRest(); restSeen = t.id;
    rest = { id: t.id, left: Math.max(0, left), last: Date.now(), away: !watching(), wait: 0, now: !(left > 0), min: seenMin(t) };
    restTick();
  }
  function restTick() {
    clearTimeout(restTimer); restTimer = 0;
    if (!rest) return;
    var now = Date.now(), w = watching();
    if (w) { if (rest.away) { if (!rest.now) rest.left = Math.max(rest.left, rest.min); rest.away = false; } else rest.left -= now - rest.last; }
    else rest.away = true;
    rest.last = now;
    if (rest.left <= 0) { lieDown(); return; }
    restTimer = setTimeout(restTick, w ? Math.max(30, Math.min(1000, rest.left + 20)) : 1000);
  }
  /* 눕기: 다른 차례 · 다녀오는 중이면 버림. 낮잠 시간이 이미 지났으면(오래 떠나 있었음) 깬 채로. 쓰다듬는 중 · 걷는 중 · 말풍선이 떠 있으면 조금 뒤 (최대 8 s).
     담요 자리가 아니면 걸어가서 (6 s 안에 못 가면 그 자리에 놓고) 잠든다 */
  function lieDown() {
    if (!rest) return;
    var t = lastRestTrip(), my = rest.id;
    var other = S.trips.some(function (x) { return x.status === 'running' && x.id !== my; });   /* 새 차례가 시작됐다 (초대는 wakeUp 이 먼저 걷는다) */
    if (!t || t.id !== my || other || oct.state === 'away') { clearRest(); return; }
    if (S.octopus.state !== 'sleep' || napOver()) { clearRest(); if (S.octopus.state === 'sleep') { S.octopus.state = 'idle'; save(); } return; }
    var b = $('oct-bubble');
    if (salonActive || octAtTable()) { clearTimeout(restTimer); restTimer = setTimeout(lieDown, 700); return; }   /* 11-18: 식탁에서도 눕지 않는다 (놀이방 안에서 담요 자리로 뛰지 않게 — 떠난 뒤 곧) */   /* 미용실 연출 중엔 눕지 않는다 (끝나면 곧 — 8 s 한도와 따로) */
    if (!rest.now && (oct.state === 'pet' || (b && !b.hidden && b.textContent)) && rest.wait < 8000 && watching()) { rest.wait += 700; clearTimeout(restTimer); restTimer = setTimeout(lieDown, 700); return; }
    if (rest.lying) return;
    rest.lying = true;
    if (!watching()) { sleepNow(t, true); return; }   /* 보는 사람이 없다: 걷지 않고 담요에서 */
    var wp = walkTo('blanket'), eta = scene && typeof scene.walkEta === 'function' ? scene.walkEta() : 0;   /* [7-W] 다섯째 바퀴: 문어 길이 가구를 돌아가면 6 s 를 넘을 수 있다 → 남은 걸음 + 1 s 까지 기다린다 (지킴이가 먼저 터져 담요로 순간 이동하지 않게) */
    var guard = setTimeout(function () { if (rest && rest.id === my && rest.lying) sleepNow(t, true); }, Math.max(6000, eta * 1000 + 1000));
    wp.then(function () { clearTimeout(guard); if (rest && rest.id === my && rest.lying) sleepNow(t); });   /* lying 이 풀렸으면 (미용실 연출이 끼어듦) 눕지 않는다 */
  }
  function sleepNow(t, place) {
    if (octAtTable()) { setTimeout(function () { sleepNow(t, place); }, 700); return; }   /* 11-18: 식탁에서 잠들지 않는다 (지킴이 6 s 가 여기로 와도) */
    clearRest(); restSeen = t ? t.id : restSeen;
    if (place || octWithMe()) { if (scene && typeof scene.finishWalk === 'function') scene.finishWalk(); restDown(); octPlace('blanket'); }   /* 11-13: 자는 문어는 늘 다락 담요 (위층에서 잠들지 않는다). octWithMe: 틈이 끝나 담요로 걷는 몇 초 사이 날이 바뀌면 (낮잠도 끝 — 쉬는 차례가 아니다) 내가 오를 때 따라 오고, 그 걸음이 위층에서 끝나 place 없이 여기 온다 (재검 RC3-1) */
    if (oct.state === 'sleep') return;
    var rx = t && t.events ? reactionOf(t) : null;
    sleepReaction = rx ? (rx.r || rx.raw || null) : null;   /* 소리(D-1): 이 차례의 반응을 잠드는 훅에 (네 가지면 그 말, 아니면 받은 말 그대로, 없으면 null) */
    octState('sleep'); sleepReaction = null;
    if (S.octopus.state !== 'sleep') { S.octopus.state = 'sleep'; save(); }
    updateSceneDesc();
  }
  /* 11-12 주인 (검증 W3 (b)): 쉬는 문어 (차례 뒤 깨어 있는 틈 · 낮잠) 는 위층에 따라 오르지 않는다 — 잠과 같이.
     11-13 주인 (OW-3 b): 위층에 따라 와 있던 채 차례가 끝나면 (차례 동안 올라옴 · 다른 탭의 차례) 깨어 있는 틈 동안은 그 자리에 둔다 (눈앞에서 사라지지 않게) — 내가 내려가면 담요 (on.octUp).
     잠들 때만 여기서 다락으로 (걸음 · 소리 · 행 없이) */
  function restDown() { if (octWithMe() && typeof scene.octDown === 'function') { scene.octDown(); octPlace('blanket'); } }
  /* 다른 탭이 차례를 끝냈거나 · 이 탭이 다시 보일 때: 쉬는 차례가 바뀌었으면 맞춘다 (틈 안이면 깨어 있게, 지났으면 담요에서 잔다, 날이 바뀌었으면 그대로) */
  function syncRest() {
    if (busy || oct.busy || salonActive || lookHook() || octAtTable() || S.trips.some(function (t) { return t.status === 'running'; })) return;   /* 11-18: 식탁에 앉아 있으면 집에 온 뒤 (mealLeave 가 다시 부른다) */
    var t = lastRestTrip();
    if (rest && (!t || rest.id !== t.id || S.octopus.state !== 'sleep')) clearRest();
    if (rest) { restTick(); return; }
    if (S.octopus.state !== 'sleep' && oct.state === 'sleep') { octState('idle'); return; }   /* 다른 탭에서 깼다 (초대 뒤 빈 차례 · 스스로 깸 · 낮잠 끝): 이 탭 문어도 담요에서 조용히 깬다 */
    if (!t || S.octopus.state !== 'sleep' || napOver() || (t.id === restSeen && oct.state === 'sleep')) return;   /* 11-14 (C-a): 본 차례여도 이 탭 문어가 깨어 있으면 맞춘다 — 다른 탭이 그 차례 뒤 낮잠 기록을 불러왔다 (예전엔 기록은 잠인데 깬 채 · 위층에서도) */
    restSeen = t.id;   /* 11-13: 위층에 따라 와 있으면 틈 안엔 그대로 · 틈이 지났으면 아래 armRest(t, 0) 이 눕히며 담요로 (sleepNow) */
    var byClock = awakeByClock(t);
    if (oct.state === 'sleep') { if (!byClock) return; octPlace('blanket'); octState('idle'); }   /* 이 탭 문어는 앞 낮잠에 자고 있었는데 다른 탭이 새 차례를 막 끝냈다 → 담요에서 깨어 그 틈을 같이 */
    armRest(t, byClock ? Math.max(awakeFor(t) - (Date.now() - (t.endedAt || 0)), seenMin(t)) : 0);
  }
  /* 스스로 깸: 작은 혼잣말 '…응?' 은 말풍선만 (로그에 남기지 않는다). 말풍선은 졸린 귓속말 모양, 얼굴은 눈을 뜬 curious —
     반쯤 감은 calm·sleepy 는 주인이 '-_-^'(화남)로 읽었다 (DIALOGUE_UI: '…응?' + 눈 뜨기) */
  function selfWake() {
    octState('idle'); S.octopus.state = 'idle'; save();
    bubble('…응?', 1600, 'sleepy'); expressRow('idle');   /* 11-15 (주인 C6 b): 눈 뜬 평소 얼굴 (예전 curious) */
  }
  var dreamTimer = null;
  /* 자는 동안 9–15 s 마다 스스로 깨어날 때인지 본다. 11-13: 이름표는 '자는 중' 그대로 (번갈아 쓰던 '꿈꾸는 중' 은 뺐다 — 이름만 옛날 것) */
  function scheduleDreamLabel() {
    clearTimeout(dreamTimer);
    dreamTimer = setTimeout(function () {
      if (oct.state !== 'sleep') return;
      if (!oct.busy && !salonActive && !document.hidden && !lookHook() && !octAtTable() && napOver()) { selfWake(); return; }   /* 11-18: 식탁에 있으면 미룬다 */   /* 숨은 탭에선 기다렸다가 돌아와서 (깨는 걸 볼 수 있게) */
      scheduleDreamLabel();
    }, 9000 + uiRng() * 6000);
  }
  function walkTo(anchor, mode) {
    oct.anchor = anchorName(anchor);
    octState(mode || 'walk');
    return (oct.walkP = scene.moveTo(oct.anchor));   /* 지금 걸음 (미용실 연출이 도착을 기다린다 — salonSettle) */
  }
  function stopWander() { clearTimeout(oct.wanderTimer); oct.wanderTimer = null; }
  function scheduleWander() {
    stopWander();
    oct.wanderTimer = setTimeout(function () {
      if (oct.busy || salonActive || oct.state !== 'idle' || document.hidden || rest || octWithMe() || furnMode || octAtTable()) { scheduleWander(); return; }   /* 11-18: 식탁에 앉아 있는 동안엔 미룬다 (돌아오면 다시) */   /* 11-15: 가구 모드 중엔 (안 보이는) 문어가 제자리에 있는다 — 옮기는 가구와 엇갈리지 않게 */   /* 11-12: 위층에 따라 올라와 있는 동안엔 온 자리에 있는다 (돌아다닐 자리는 다락 것뿐) */   /* 깨어 있는 틈엔 담요에 있는다 · 미용실 연출 중엔 그 자리 */
      var opts = allowedIdleAnchors().filter(function (a) { return a !== oct.anchor; });
      var next = opts[Math.floor(uiRng() * opts.length)] || 'center';
      scheduleWander();   /* 다음 산책은 지금 예약: 걷기가 다른 이동에 끊기면 그 Promise 는 풀리지 않는다 → .then 에서 걸면 산책이 영영 멈춘다 */
      walkTo(next).then(function () { if (!oct.busy) octState('idle'); });
    }, (20 + uiRng() * 20) * 1000);
  }
  /* §17.1 대기 중 생각 말풍선: 20–40 s 마다, 집에서 idle 일 때만, 최근 방 메모 중 하나 ("{note} 생각 중"). 메모가 없으면 아무 말도 안 한다 (지어내지 않음). 말풍선만 — 로그엔 남기지 않는다 */
  var thinkTimer = null;
  function recentNotes() {
    return Object.keys(S.notes || {}).map(function (k) { return S.notes[k]; }).filter(function (n) { return n && typeof n.text === 'string' && n.text; })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }).slice(0, 6);
  }
  function thinkLine() {   /* → { text, note } — note = 그때 남긴 메모 (24글자 넘으면 + '…' · 원문은 S.notes 그대로, 말풍선에서 그 부분만 남의 글 표시) */
    var pool = recentNotes(); if (!pool.length) return null;
    var n = pool[Math.floor(uiRng() * pool.length)], note = clipG(n.text, 24);   /* 긴 메모가 말풍선을 여러 줄로 키워 문어를 덮지 않게 (11-08) */
    return { text: typeof MEMO_STR.thinking === 'function' ? MEMO_STR.thinking(note) : note + ' 생각 중', note: note, by: rawBy(tripById(n.tripId)) };
  }
  function scheduleThink() {
    clearTimeout(thinkTimer);
    thinkTimer = setTimeout(function () {
      var dlgOpen = !!document.querySelector('dialog[open]');
      if (!oct.busy && !salonActive && oct.state === 'idle' && !document.hidden && !dlgOpen && !lookHook() && !rest && !octAtTable()) {   /* 11-18: 식탁에선 생각 말풍선 없음 */   /* 깨어 있는 틈 · 미용실 연출 중엔 생각 말풍선 없음 (톡 한 줄 · 대답 말풍선을 덮지 않게) */
        var t = thinkLine(); if (t) { bubble(t.text, 3600, 'think', { raw: t.by, rawText: t.note }); expressRow('idle'); }   /* 11-15 (주인 C6 b): 예전 curious */
      }
      scheduleThink();
    }, (20 + uiRng() * 20) * 1000);
  }
  /* kind → 말풍선 모양 (js/ui-art.js) · 말풍선 목소리 (js/audio.js). opt: { icon: 'memory/sea' (말 뒤 픽셀 그림), raw: 'model'|… (남이 쓴 말), rawText: 그중 남의 글 부분 (없으면 전부) } */
  /* opt.silent = 소리 없이 (같은 톡 한 줄을 또 누름) · opt.tap = 톡 한 줄 (말풍선에 표시를 남겨 다음 톡이 알아본다) */
  function bubble(text, ms, kind, opt) {
    if (text && inPlay() && !octWithMe() && !octAtTable()) return;   /* 11-18: 식탁에 앉은 문어는 놀이방에 있다 — 그 말풍선은 띄운다 */   /* 놀이방에 있는 동안 문어의 말풍선은 띄우지 않는다 (문어는 다락에 · 말풍선 소리도 없이). 로그 행은 그대로 (say) */
    if (tapGivenBy && !(opt && opt.tap)) { tapGivenBy = null; clearTimeout(tapTagTimer); renderBrainTag(); }   /* 모델의 톡 한 줄이 내려가면 '데모' 꼬리표도 돌아온다 */
    scene.bubble(text, ms);
    var b = $('oct-bubble');
    if (b) { if (text && opt && opt.tap) b.setAttribute('data-tap', '1'); else b.removeAttribute('data-tap'); }
    if (b && text && !b.hidden && opt) {   /* 장면은 글자만 넣는다 (textContent) → 남의 글 표시 · 그림은 여기서 덧붙인다 (재는 건 그 뒤 UIART.onBubble) */
      if (opt.raw) { b.textContent = ''; withRaw(text, opt.rawText || text, opt.raw).forEach(function (n) { b.appendChild(n); }); }
      var im = opt.icon ? ico(opt.icon, 'ua-bub') : null; if (im) b.appendChild(im);
    }
    if (window.UIART) UIART.onBubble(text, kind); if (window.AUDIO && !(opt && opt.silent)) AUDIO.on('bubble', { text: text, kind: kind }); keepBubble2D();
  }
  /* ── 톡 한 줄 (주인 11-08 "눌렀을 때 응? 대신 직전에 다녀온 뽈뽈에 대한 짧은 대사 하나") ──
     그날 마지막으로 끝낸 차례(빈 차례 포함 · 옛 기록 제외)의 BRAIN.tapLine. 말풍선만 — 로그 행 · 저장 · 앨범에 안 남고, 난수도 두뇌 입력도 건드리지 않는다.
     규칙이 지은 줄은 '데모' 꼬리표가 보일 때만 · 모델 · 사람이 쓴 줄은 그대로 (24글자 넘으면 + '…') 이고 모델이 쓴 줄이 떠 있는 동안 '데모' 꼬리표를 숨긴다 (모델 재생과 같은 규칙 — 사람 차례는 재생 때처럼 그대로).
     얼굴은 늘 idle (반응을 다시 짓지 않는다). 같은 줄이 떠 있으면 소리 · 얼굴 없이 다시 세우고, 20 s 안에 같은 줄이면 소리 없이. 깨어 있는 톡마다 몸이 2px 톡 (모션 줄이기면 눈 깜빡) */
  var tapShown = null, tapGivenBy = null, tapTagTimer = 0, nudgeTimer = 0, TAP_VOICE_MS = 20000;
  function lastTurn() {
    var best = null;
    S.trips.forEach(function (t) { if (t && t.status === 'done' && t.by !== 'legacy' && (!best || (t.endedAt || 0) >= (best.endedAt || 0))) best = t; });
    if (!best) return null;
    var endDay = hookToday() ? best.date : dateKey(new Date(best.endedAt || 0));   /* 끝난 날 (napOver 와 같은 규칙) */
    return endDay === todayKey() ? best : null;
  }
  function demoTagShown() { var tg = $('brain-tag'); return !!tg && !tg.hidden && /^데모/.test((tg.textContent || '').trim()); }
  /* 12-13 (트랙2 · 주인 "반복 대사 줄이고 교류 재밌게"): 톡을 여러 번 하면 그 차례의 다른 사실 줄로 넘어간다 (BRAIN.tapLine 의 nth).
     tapSeq = { id: 그 차례, n: 다음 톡이 말할 자리, shown: 지금 말풍선에 떠 있는 자리 }. 새 차례가 오면 처음으로 돌아간다.
     읽기 (APP.tapLine — 시험 · 스모크) 는 자리를 옮기지 않는다: 떠 있는 줄이 있으면 그 줄, 없으면 다음 톡이 말할 줄을 돌려준다 (그래서 톡 뒤에 불러도 같은 줄이다) */
  var tapSeq = { id: '', n: 0, shown: null };
  function tapSeqOf(t) { var id = (t && t.id) || ''; if (tapSeq.id !== id) tapSeq = { id: id, n: 0, shown: null }; return tapSeq; }
  function tapLineAt(t, nth) {
    if (!t || !B || typeof B.tapLine !== 'function') return null;
    var r = null; try { r = B.tapLine(t, nth || 0); } catch (e) { r = null; }
    if (!r || typeof r.text !== 'string' || !r.text.trim()) return null;
    if (r.by === 'demo-rules') { if (!demoTagShown()) return null; }   /* 규칙이 지은 말은 '데모' 꼬리표 아래에서만 */
    else if (r.by !== 'model' && r.by !== 'human') return null;
    var given = r.by !== 'demo-rules';
    return { trip: t, text: given ? clipG(r.text, TAP_CLIP) : r.text, full: r.text, by: r.by, part: given ? null : (r.part || null), src: r.src || '', nth: nth || 0 };
  }
  function tapLineNow() {   /* 읽기만: 자리를 옮기지 않는다 */
    var t = lastTurn(); if (!t) return null;
    var seq = tapSeqOf(t);
    return tapLineAt(t, seq.shown == null ? seq.n : seq.shown);
  }
  function tapNudge() {   /* 톡 받았다는 작은 몸짓: 3D 2px 톡 · 2D 2px · 모션 줄이기면 눈만 한 번 깜빡 (얼굴은 곧 돌아온다) */
    if (!scene) return;
    if (reduced()) {
      var prev = typeof scene.expression === 'function' ? scene.expression() : 'idle';
      if (prev === 'blink' || prev === 'sleep') return;
      scene.setExpression('blink'); clearTimeout(nudgeTimer);
      nudgeTimer = setTimeout(function () { if (scene && typeof scene.expression === 'function' && scene.expression() === 'blink') scene.setExpression(prev); }, 160);
      return;
    }
    if (sceneMode === '3d') { if (typeof scene.nudge === 'function') scene.nudge(); return; }
    var el = $('oct'); if (!el) return;
    el.classList.remove('nudge'); void el.offsetWidth; el.classList.add('nudge');
    clearTimeout(nudgeTimer); nudgeTimer = setTimeout(function () { el.classList.remove('nudge'); }, 260);
  }
  /* 화면 낭독기: 톡 말풍선은 라이브 영역이 아니다 (예전 '응?' 은 로그 행으로 읽혔다) → 같은 말을 보이지 않는 칸(role=status) 하나에 (로그 행 · 저장 없음).
     남이 쓴 말 · 위키 제목은 그 칸에서도 data-raw. 비웠다가 다시 써야 같은 말도 다시 읽는다 */
  var srTimer = 0;
  function tapSR(text, raw, part) {
    var el = $('oct-say');
    if (!el) { el = h('p', { id: 'oct-say', class: 'sr-only', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(el); }
    el.textContent = ''; clearTimeout(srTimer);
    if (!text) return;
    srTimer = setTimeout(function () {
      appendAll(el, raw === 'wiki' ? partRaw(text, part, 'wiki') : raw ? [h('span', { 'data-raw': raw, text: text })] : [document.createTextNode(text)]);
    }, 40);
  }
  function tapOct() {
    if (salonActive) return;   /* 미용실 연출 중: 톡 한 줄 · 몸짓 없음 (문어가 고른 대답을 보이는 중 — 말풍선을 덮지 않는다) */
    if (oct.state === 'sleep') { bubble(SLEEP_SAY, 1500, 'sleep'); tapSR(SLEEP_SAY); return; }   /* 자는 중엔 깨우지 않는다 */
    if (oct.busy || oct.state === 'pet' || oct.state === 'away') return;
    tutSync('pet');
    var t0 = lastTurn(), seq0 = t0 ? tapSeqOf(t0) : null;
    var L = t0 ? tapLineAt(t0, seq0.n) : null;   /* 12-13: 이번 톡의 자리 (n) — 말한 뒤에 다음 자리로 */
    if (!L) { bubble(TAP_SAY, 1600, 'curious'); tapSR(TAP_SAY); expressRow('idle'); tapNudge(); return; }   /* 11-15 (주인 C6 b): 얼굴은 평소 (말풍선 모양 · 소리 kind 는 그대로) */
    var b = $('oct-bubble'), up = !!(b && !b.hidden && b.getAttribute('data-tap') === '1' && tapShown && tapShown.text === L.text);
    var ms = clamp(2000 + 90 * Array.from(L.text).length, 2600, 4600);   /* 읽는 시간 (--speed 와 상관없이) */
    var again = !!(tapShown && tapShown.text === L.text && Date.now() - tapShown.at < TAP_VOICE_MS);
    if (!again) tapShown = { text: L.text, at: Date.now() };
    var given = L.by === 'model' ? 'model' : L.by === 'human' ? 'human' : null;
    bubble(L.text, ms, 'say', { tap: true, silent: up || again, raw: given || (L.part ? 'wiki' : null), rawText: given ? L.text : L.part });
    if (!up) tapSR(L.text, given || (L.part ? 'wiki' : null), L.part);
    /* '데모' 꼬리표는 모델이 쓴 줄이 떠 있는 동안만 숨긴다 (꼬리표가 숨는 건 늘 '모델이 고른 것' 이란 뜻 — 사람(개발용 데모 조작) 차례는 그 재생 때처럼 꼬리표 그대로) */
    if (given === 'model') { tapGivenBy = given; renderBrainTag(); clearTimeout(tapTagTimer); tapTagTimer = setTimeout(function () { tapGivenBy = null; renderBrainTag(); }, ms + 60); }
    if (!up) expressRow('idle');
    tapNudge();
    if (L.by === 'demo-rules' && seq0 && tapSeq === seq0) { seq0.shown = seq0.n; seq0.n = seq0.n + 1; }   /* 다음 톡은 그 차례의 다른 사실 줄 (예전엔 몇 번을 톡해도 같은 줄) */
  }
  /* 2D 무대: 문 앞(무대 오른쪽 끝)에서 말풍선(최대 150px)이 장면 밖으로 잘리지 않게 옆으로 민다 (--bub-dx → css #oct-bubble left, 무대 px).
     보이는 동안 문어가 걸어가도 5 Hz 로 따라간다. 3D 픽셀 말풍선은 js/ui-art.js keepInside 가 맡는다 */
  var bubFit = null;
  function keepBubble2D() {
    clearInterval(bubFit); bubFit = null;
    var b = $('oct-bubble'), sc = $('scene'); if (!b || !sc) return;
    function fit() {
      var UA = window.UIART && UIART.avoidCtl && UIART.ctlYield ? UIART : null;
      if (b.hidden || sceneMode !== '2d') { clearInterval(bubFit); bubFit = null; b.style.removeProperty('--bub-dx'); if (sceneMode === '2d') b.style.removeProperty('--bub-dy'); if (UA && sceneMode === '2d') UA.ctlYield(false); return; }
      var px = parseFloat(getComputedStyle(sc).getPropertyValue('--px')) || 1, cur = parseFloat(b.style.getPropertyValue('--bub-dx')) || 0, curY = parseFloat(b.style.getPropertyValue('--bub-dy')) || 0;
      var s = sc.getBoundingClientRect(), r = b.getBoundingClientRect(), pad = 4, l = r.left - cur * px, rt = r.right - cur * px, dx = 0;
      var lift = UA && UA.liftY ? UA.liftY(b) * px : 0, top0 = r.top - curY * px - lift, bot0 = r.bottom - curY * px - lift, need = s.top + pad - top0, dy = need > 0 ? Math.ceil(need / px) : 0;   /* 위쪽에 잘리면 그만큼 아래로 (무대 px — 3D 는 js/ui-art.js keepInside, 11-08). 등장 애니메이션 도중이어도 끝난 자리로 잰다 (아이콘 피하기도) */
      if (dy !== curY) { if (dy) b.style.setProperty('--bub-dy', dy + 'px'); else b.style.removeProperty('--bub-dy'); }
      if (rt > s.right - pad) dx = (s.right - pad - rt) / px; else if (l < s.left + pad) dx = (s.left + pad - l) / px;
      /* 장면 위 버튼(오른쪽 위 묶음: 앨범 · ⚙ — 2D 엔 바깥 집 단추가 없다)과 겹치면 그 왼쪽으로 (풍선이 문어 위를 벗어나지 않는 만큼까지 · 왼쪽 가장자리 안) — js/ui-art.js avoidCtl 과 3D 규칙이 같다 */
      var cs = UA ? UA.avoidCtl({ left: l, right: rt, top: top0, bottom: bot0 }, pad) : 0;
      if (cs < 0) dx = Math.min(dx, Math.max(cs, s.left + pad - l, -Math.max(0, r.width / 2 - 28)) / px);
      dx = Math.round(dx);
      if (UA) UA.ctlYield({ left: l + dx * px, right: rt + dx * px, top: top0 + dy * px, bottom: bot0 + dy * px });   /* 그래도 겹치는 버튼만 말풍선이 보이는 동안 숨김 (3D 와 같다) */
      if (dx !== cur) { if (dx) b.style.setProperty('--bub-dx', dx + 'px'); else b.style.removeProperty('--bub-dx'); }
    }
    fit();
    if (!b.hidden && sceneMode === '2d') bubFit = setInterval(fit, 200);
  }
  /* 말풍선 + 로그 대화창 행 (§15.2 "?" · "비가 와" · "…"): 장면 위 말풍선과 같은 말을 초상과 함께 오늘 칸에 남긴다 (저장 X — 새로고침하면 사라지는 혼잣말). 바로 앞 행과 같은 말이면 행은 생략.
     opt = bubble 의 opt (그림은 말풍선에만) */
  function say(text, expr, ms, opt) {
    bubble(text, ms, expr, opt);
    var today = ensureTodaySection(), last = today.lastElementChild;
    if (last && last.classList.contains('lrow') && last.dataset.say === text) { expressRow(expr); return; }
    var row = logRow('혼잣말', text, 'c-amber', true, expr); row.dataset.say = text;
    appendLogRow(today, row);
  }
  function octInitial() {
    var hk = lookHook();
    if (hk) { octPlace(hk.anchor || 'center'); octState(hk.octState || 'idle'); return; }   /* 고정 앵글: 산책 없음 */
    if (S.octopus.state === 'sleep') {
      octPlace('blanket');
      var t = lastRestTrip(), kept = restKept(t);
      if (t && kept > 0) { octState('idle'); armRest(t, Math.max(kept, seenMin(t))); }   /* 이 탭에서 깨어 있던 틈에 새로고침: 남은 만큼 (창 · 놀이방에서 멈춘 시간은 그대로 멈춘 채) */
      else if (t && awakeByClock(t)) { octState('idle'); armRest(t, Math.max(awakeFor(t) - (Date.now() - (t.endedAt || 0)), seenMin(t))); }   /* 깨어 있는 틈 안에 다시 열었다 */
      else { if (t) restSeen = t.id; octState('sleep'); }
    }
    else { octPlace('window'); octState('idle'); }
    scheduleWander();
  }
  /* 다음 초대가 깨운다 — 깨어 있는 틈이었어도 쉬는 표시를 걷는다 (빈 차례가 끝나며 다시 재우지 않게) */
  function wakeUp() {
    clearRest();
    if (oct.state === 'sleep' || S.octopus.state === 'sleep') { if (oct.state === 'sleep') octState('idle'); S.octopus.state = 'idle'; save(); }
  }
  var petTimer = null;
  function pet() {
    if (oct.busy || salonActive || oct.state === 'away' || octAtTable()) return;   /* 11-18: 식탁의 문어는 쓰다듬는 곳이 아니다 */
    if (oct.state === 'sleep') { bubble(SLEEP_SAY, 1500, 'sleep'); tapSR(SLEEP_SAY); return; }   /* 말풍선만 (11-08) — 낭독기엔 보이지 않는 칸으로 */
    octState('pet');
    if (window.UIART) UIART.fx('heart');
    if (window.AUDIO) AUDIO.on('pet');   /* 소리: 쓰다듬기 */
    tutSync('pet');
    clearTimeout(petTimer);
    petTimer = setTimeout(function () {
      if (oct.state !== 'pet') return;
      if (uiRng() < 0.7) { octState('idle'); say('…', 'idle', 1800); }   /* 말 없이 '…' 만 (예전 하트 기호는 뺐다 — 하트는 픽셀 테마 파티클이 띄운다). 11-13 (금지선 1): '…좋아' 는 코드가 문어 목소리로 좋다고 말한 것이라 뺐다.
         11-14 (주인 O2 c): 그 행 · 초상 · 장면 얼굴은 idle — 예전 'pet' 표정이 손을 뗀 뒤 4 s 더 웃는 눈 · 홍조 · 눌림으로 남았다 (하트 파티클은 사람이 한 일이라 그대로) */
      else if (rest) octState('idle');   /* 깨어 있는 틈: 담요에서 말없이 그대로 (뽑기는 그대로 — '…' 가 더 잦아지지 않게) */
      else { var opts = allowedIdleAnchors().filter(function (a) { return a !== oct.anchor; }); walkTo(opts[Math.floor(uiRng() * opts.length)] || 'center').then(function () { if (!oct.busy) octState('idle'); }); }
    }, 2000);
  }

  /* ───────────────────────── invite / reveal / commit (§3) ───────────────────────── */
  var busy = false, skipFlag = false, revealing = null;
  var flying = null, remoteDirty = false;   /* 이 탭에서 지금 다녀오는 여행 · 그동안 다른 탭 저장을 받아 다시 그려야 하는지 (bind 의 storage) */
  /* 이 탭이 반영한 여행 [{ trip, at }] — 다른 탭이 그걸 받기 전에 만든 저장이 오면(그쪽에 없음·아직 running) 다시 얹는다 (adoptRemote).
     탭이 셋 이상이면 한 탭이 받았다고 다른 탭의 늦은 저장이 안 오는 게 아니라서, 받았는지 대신 시간(MINE_MS)으로 놓는다 */
  var mine = [], MINE_MS = 60000;
  /* 큰 버튼 하나 (주인 11-07 · 건너뛰기 합침): 나가 있는 동안 #btn-go = "다녀오는 중…" (글자만 · 기호 없음 · 꺼지지 않는다), 누르면 skip.
     막 누른 뒤 SKIP_GUARD 동안은 건너뛰지 않는다 (다녀와를 두 번 톡 → 바로 건너뛰기가 되지 않게). 누를 수 있게 되면 .can-skip (보이는 건 그대로 — 테스트·도구가 기다리는 신호).
     집에 있을 땐 "뽈뽈 다녀와" 글자만 (예전 비구름 이모지는 뺐다) */
  var SKIP_GUARD = 600, skipReady = 0, skipTimer = 0;
  /* 데려온 차례가 막 끝난 뒤의 누름은 새 산책으로 받지 않는다 (검증 11-08: 모션 줄이기면 귀가가 한 프레임이라 두 번 톡의 둘째가 · 귀가 내내 두드리던 손이 새 산책을 냈다):
     끝나고 GO_SETTLE 안 (SKIP_GUARD 의 거울 — 버튼이 '뽈뽈 다녀와' 로 바뀐 걸 보고 누르기엔 너무 이르다) · 그 뒤로도 앞 누름에서 GO_REST 안에 또 누르는 동안 (끝나고 GO_CAP 까지만 — 계속 두드려도 그 뒤엔 받는다).
     귀가를 지켜본 뒤 한 번 누르면 그대로 '뽈뽈 다녀와'. 글자 · 확인 창 없음 (주인 11-08: 말은 적게) */
  var GO_SETTLE = 600, GO_REST = 900, GO_CAP = 2500, lastGo = 0, backAt = 0, broughtBack = false;
  function goRapid(now) { var since = now - backAt; return !busy && broughtBack && since < GO_CAP && (since < GO_SETTLE || now - lastGo < GO_REST); }
  /* 시트(대화상자)가 막 닫힌 뒤의 누름도 받지 않는다 (검증 11-10 E1 = P1): 한 화면 배치에선 큰 버튼이 시트의 [닫기] · [물어보기] 바로 밑이라, 두 번 톡의 둘째가 시트가 사라진 자리의 큰 버튼에 떨어졌다
     — [닫기] 뒤엔 청하지 않은 산책이 나가고, [물어보기] 뒤엔 대답 연출이 한 번에 감겼다. 닫힌 때(sheetShutAt)는 bindDialogs 가 어느 대화상자든 적는다 (설정 · 앨범 · 로그 · 살림 · 포스터 · 달리기 창).
     누른 때는 click 의 시각 (= 손가락이 떨어진 때 — 느린 기기에서 click 이 늦게 처리돼도 맞는다 · 시각 기준이 다른 옛 브라우저는 처리하는 지금). SHEET_SETTLE 뒤의 누름은 평소대로 */
  var SHEET_SETTLE = 600, sheetShutAt = -1e9;
  function tapTime(e) { var now = performance.now(), ts = e && e.timeStamp; return typeof ts === 'number' && ts > 0 && ts <= now + 40 ? ts : now; }
  function afterSheet(e) { return tapTime(e) - sheetShutAt < SHEET_SETTLE; }
  function setBusy(on) {
    if (on && salonRun) salonFinish();   /* 미용실 연출 중에 산책이 시작되면 (데모 조작 · 이벤트 재생) 남은 연출을 끝 상태로 먼저 */
    busy = on; oct.busy = on;
    if (!on) { flying = null; foreignTrip = null; if (remoteDirty) { remoteDirty = false; renderAll(); applyMotion(); applyFont(); syncSceneLook(); } }
    var go = $('btn-go');
    clearTimeout(skipTimer); skipReady = on ? Date.now() + SKIP_GUARD : 0;
    if (go) {
      go.disabled = false; go.classList.toggle('away', on); go.classList.remove('can-skip');
      if (go.parentNode) go.parentNode.classList.toggle('away', on);
      go.innerHTML = '<span class="go-txt">' + (on ? '다녀오는 중…' : esc(STR.goButton || '산책 갈래?')) + '</span>';
      if (on) { go.setAttribute('aria-label', '다녀오는 중. 누르면 바로 돌아오게'); skipTimer = setTimeout(function () { if (busy) go.classList.add('can-skip'); }, SKIP_GUARD); }
      else go.removeAttribute('aria-label');
    }
    if (on) stopWander(); else { ensureAttic(); scheduleWander(); }
    renderBrainTag();
    syncSalonSpot();   /* 산책 중엔 거울 단추를 숨긴다 */
    tutRender();
    if (window.AUDIO) AUDIO.on('busy', { on: on });   /* 소리: 건너뛰기 표시 정리 */
  }
  /* #btn-go: 집에 있으면 초대, 나가 있으면 (막 누른 직후가 아니면) 바로 데려오기 */
  function goTap(e) {
    if (afterSheet(e)) return;   /* 시트가 닫힌 바로 뒤 (두 번 톡의 둘째): 초대 · 데려오기 · 연출 감기 어느 것도 하지 않는다 */
    salonFinish();   /* 미용실 연출 중이면 남은 연출을 한 번에 감고 (새 색 · 대야 치움 · 남은 행) 초대는 평소대로 */
    var now = Date.now(), rapid = goRapid(now), quick = now - lastGo < SKIP_GUARD; lastGo = now;   /* 11-24 quick: 앞 누름에서 SKIP_GUARD 안 — 모션 줄이기면 출발이 한 프레임이라 두 번 톡의 둘째가 skipReady 를 지나 산책을 바로 끝냈다 */
    if (quick) return;   /* 11-24: 앞 톡에서 600 ms 안의 톡은 무엇도 하지 않는다 — 출발이 늦게 켜지는 기기에선 둘째 톡이 아직 '집에 있음' 을 보고 초대를 또 불러 산책이 바로 끝났다 (점검: 412 · 모션 줄이기 · 19.5시) */
    if (homeWaitOn) { if (inPlay() || roomJob) backToOctRoom(); return; }   /* 11-24: 문어는 이미 돌아와 귀가 장면을 기다린다 — 다락으로만 (거기서 귀가 장면 전부. 데려오기로 줄이지 않는다). 막 다락에 들어선 0.25 초 안의 톡도 데려오기가 되지 않게 */
    if (inPlay() || roomJob) {   /* 놀이방이면 먼저 문으로 문어 방에 돌아와서 (8물결). 누른 *그때* 의 뜻대로: 다녀오는 중이었으면 데려오기(건너뛰기)만 — 문을 지나는 사이 산책이 끝났으면 아무것도 안 한다 (새 산책이 되지 않게) */
      var wasBusy = busy;
      backToOctRoom().then(function (ok) {
        if (!ok) return;
        if (wasBusy) { if (busy && !quick && Date.now() >= skipReady) skip(); }
        else if (!busy && !rapid) invite();
      });
      return;
    }
    if (!busy) { if (!rapid) invite(); return; }
    if (quick || Date.now() < skipReady) return;
    skip();
  }
  /* 상태 줄 이름 옆 '데모' 표시 (정직 표기, index.html #brain-tag): 데모 두뇌(규칙)가 고르는 동안 늘. 모델(MCP)이 고른 여행을 재생하는 동안만 숨긴다 */
  /* 모델이 쓴 톡 한 줄이 떠 있는 동안도 숨긴다 (그 말을 '규칙이 골라' 아래 두지 않게 — 11-08. 사람(개발용 데모 조작) 차례는 재생 때처럼 꼬리표 그대로) */
  function renderBrainTag() { var tg = $('brain-tag'); if (tg) tg.hidden = !!(flying && flying.by === 'mcp') || !!tapGivenBy; }
  function tripsOn(key) { return S.trips.filter(function (t) { return t.date === key; }); }
  function newTripId(seed) {
    var base = 'trip_' + (seed >>> 0).toString(36).slice(-4);
    var id = base, n = 2;
    while (S.trips.some(function (t) { return t.id === id; })) id = base + n++;
    return id;
  }
  function brainInput(trip) {
    var recent = S.trips.filter(function (t) { return t.status === 'done' && t.kind; }).slice(-2).map(function (t) { return { kind: t.kind, nStops: (t.receipt && t.receipt.stops && t.receipt.stops.length) || 0 }; });
    var todayOut = tripsOn(trip.date).filter(function (t) { return t.kind === 'out' && t.status === 'done'; }).length;
    return {
      seed: trip.seed, dateKey: trip.date, seq: trip.seq, hint: trip.hint.raw, name: S.octopus.name || '', id: trip.id,
      state: withNotes({ visits: S.octopus.visits, affinity: S.octopus.affinity, lantern: S.room.lantern, lanternLeft: lanternLeft(trip.date), owned: ownedSouvenirs(), recent: recent, todayOut: todayOut, lastVisit: lastVisitMap(trip), posters: wallPosters() }),
      now: new Date(), online: navigator.onLine !== false, by: 'demo',
      shelf: (typeof SHELF !== 'undefined' && SHELF.today && B) ? SHELF.today(trip.date, B, 8) : undefined   /* 큰 도서관 '오늘의 서가' — 데모 문어도 그날 서가에서 걷는다 */
    };
  }
  /* 호기심 메모 넘기기 (계약 R2 · CURIOSITY_NOTES "다음 모델에게 전달하는 모양"): 내려놓지 않은(active) 메모 최근 3개, 새것부터. 내려놓은 메모는 넣지 않고 개수도 알리지 않는다.
     메모가 없으면 필드째 빼서 두뇌 입력이 예전과 똑같다 */
  var NOTES_PASS = 3, NOTE_SHOW = 60;
  function activeNotes(n) { var a = S.curiosityNotes.filter(function (x) { return x.status === 'active'; }); return (n ? a.slice(-n) : a).reverse(); }
  function notesForBrain() {
    return activeNotes(NOTES_PASS).map(function (x) { var o = { id: x.id, text: x.text, about: x.about || null, by: x.by, session: x.session, at: x.at }; if (x.model) o.model = x.model; return o; });
  }
  function withNotes(st) { var nn = notesForBrain(); if (nn.length) st.notes = nn; return st; }
  /* 등불은 초대한 날마다 1칸 (DESIGN §4): 이 여행이 끝나면 칸이 켜지는가 = 아직 8칸이 아니고 그날 끝낸 여행이 없다.
     두뇌는 이걸 '등불 +1' 말에만 쓴다 (난수 순서 그대로). 빈 차례·집에 있는 날도 그날 첫 차례면 켜진다 (§5.2 아무것도 안 해도 된다) */
  function lanternLeft(date) { return S.room.lantern < 8 && S.octopus.days.indexOf(date) < 0; }
  /* 이미 선반·창턱에 있는 기념품 id (중복 없이) → 두뇌는 이번 산책에 들른 방 중 아직 없는 기념품만 후보로 본다 */
  function ownedSouvenirs() { var out = []; S.room.souvenirs.forEach(function (sv) { if (sv && sv.id && out.indexOf(sv.id) < 0) out.push(sv.id); }); return out; }
  /* 두뇌 재생(데모 조작 · 이벤트 JSON)에 넘기는 상태 — 계획과 같은 사실만 */
  function replayState(dk) { return withNotes({ visits: S.octopus.visits, affinity: S.octopus.affinity, lantern: S.room.lantern, lanternLeft: lanternLeft(dk), owned: ownedSouvenirs(), recent: [], todayOut: 0, posters: wallPosters() }); }
  /* 지금 벽에 붙어 있는 포스터 수 (renderWall 과 같은 목록) → 두뇌가 포스터 활동(다시 읽기·자리 바꾸기)을 거른다. 계획·재생 모두 */
  function wallPosters() { return posterTrips().length; }
  /* 방마다 마지막으로 다녀온 날 (저장된 여행의 날짜에서만) → 두뇌의 재방문 판단 (§17.1) */
  function lastVisitMap(except) {
    var m = {};
    S.trips.forEach(function (t) { if (t === except || t.status !== 'done' || !t.receipt || !t.receipt.stops) return; t.receipt.stops.forEach(function (st) { if (st.nodeId && st.nodeId !== 'door_out') m[st.nodeId] = t.date; }); });
    return m;
  }
  /* 재방문 기웃 행에 붙일 기록: 그 방의 최근 메모 + 그때 날씨 (그 여행이 날씨를 저장했을 때만). 이번 여행에 고정 저장 → 다시 그려도 같은 말 */
  function buildRecall(trip) {
    var rc = {};
    (trip.events || []).forEach(function (ev) {
      var tg = ev && ev.type === 'peek' && ev.target; if (!tg || !tg.id || tg.id === 'door_out' || rc[tg.id]) return;
      var prior = null;
      S.trips.forEach(function (t) { if (t !== trip && t.status === 'done' && t.receipt && t.receipt.stops && t.receipt.stops.some(function (st) { return st.nodeId === tg.id; })) prior = t; });
      var n = S.notes[tg.id];
      var o = {};
      if (n && n.text && n.tripId !== trip.id) { o.note = n.text; o.date = n.date; }
      if (prior && prior.weather) { o.weather = prior.weather; o.date = o.date || prior.date; }
      if (o.note || o.weather) rc[tg.id] = o;
    });
    if (Object.keys(rc).length) trip.recall = rc; else delete trip.recall;
  }
  function mergePlan(trip, planned) {
    ['kind', 'by', 'hint', 'events', 'receipt', 'poster', 'visitsDelta', 'affinityDelta', 'affinityDecay', 'reaction', 'reactionRaw', 'reactionBy', 'reactionLine', 'memo', 'revisit', 'noteOut', 'setDown', 'posterHung'].forEach(function (k) { if (planned[k] !== undefined) trip[k] = planned[k]; });
    if (trip.receipt && trip.receipt.stops) trip.receipt.stops.forEach(function (s) { if (s.source && s.source.extract) s.source.extract = String(s.source.extract).slice(0, 160); });
    if (trip.events && trip.events[0] && trip.events[0].type === 'depart') delete trip.events[0].match;
    if (!trip.memo) delete trip.memo;
    if (!trip.revisit) delete trip.revisit;
    ['reactionRaw', 'reactionLine', 'noteOut', 'setDown'].forEach(function (k) { if (trip[k] == null) delete trip[k]; });   /* 없는 건 저장하지 않는다 (옛 기록과 같은 모양) */
    if (trip.posterHung !== false) delete trip.posterHung;   /* false = 모델이 hang_poster 를 내지 않았다 → 벽에 붙이지 않는다 (앨범·일기에는 남는다) */
    buildRecall(trip);
  }
  function invite() {
    if (busy) return Promise.resolve(null);
    salonFinish();   /* 미용실 연출 중이면 끝 상태로 먼저 (주 버튼 · APP.invite) */
    if (inPlay() || roomJob) return backToOctRoom().then(function (ok) { return ok ? invite() : null; });   /* 출발은 문어 방에서 본다: 놀이방이면 문을 지나 돌아온 뒤 (8물결) */
    hideBackNote();
    if (!S.octopus.name) { openNameDialog(); return Promise.resolve(null); }
    checkDay(true);   /* 자정을 넘겨 다시 부르면 어제 로그는 앨범 일기로, 오늘 칸부터 새로 */
    if (!B || typeof B.plan !== 'function') { toast('두뇌(brain.js)가 아직 없어'); return Promise.resolve(null); }
    /* 힌트 칸은 개발 모드에만 있다 (결정 18): 플레이어 산책은 늘 빈 힌트. 두뇌의 힌트 이해는 그대로 둔다 (개발·테스트·MCP 이벤트) */
    var hint = hookHint();   /* 힌트 칸은 없앴다 (주인 11-10) — 사람이 주제를 건넬 길은 없다. 스모크만 테스트 훅으로 두뇌의 옛 길을 탄다 */
    var dk = todayKey(), seq = tripsOn(dk).length + 1;
    var seed = B.hashSeed(dk, hint, seq, S.octopus.name);
    var trip = { id: newTripId(seed), date: dk, seq: seq, seed: seed, kind: null, by: 'demo', hint: { raw: hint, match: null, followed: null },
      status: 'running', startedAt: Date.now(), endedAt: null, events: [], receipt: null, poster: null, weather: weatherFor(S.room.lantern) };
    S.trips.push(trip); save();
    setBusy(true); skipFlag = false; flying = trip; broughtBack = false;
    tutSync('walk');
    var woke = oct.state === 'sleep';   /* 낮잠 자는 문어를 깨운 누름 (11-12 주인: 할 일로 세지 않는다 — 아래 questMark) */
    wakeUp();
    bubble('', 0);
    /* 누른 지 400ms 안에 로그에 첫 반응 (UI R19): 움츠리는 동안 '…' 자리표시 */
    var pre = logRow('…', '…', 'typing pre', false); ensureTodaySection().appendChild(pre); scrollLog();
    octState('anticipate');
    /* 예비 동작: 600ms 움츠림 + 200ms 멈춤 → 나간다. 집에 있는 날엔 같은 움츠림이 풀리며 자리에 앉는다 (GF R8) */
    var fast = reduced();
    var windup = sleep(fast ? 50 : 600 * speed()).then(function () { return sleep(fast ? 0 : 200 * speed()); });
    var planP = B.plan(brainInput(trip)).catch(function (e) { console.warn('plan failed', e); return null; });
    return Promise.all([planP, windup]).then(function (res) {
      var planned = res[0];
      if (!planned) {
        S.trips = S.trips.filter(function (t) { return t !== trip; }); save();
        pre.remove(); setBusy(false); settleOct(); octToast('두뇌가 잠깐 멈췄어. 다시 불러 줘');
        return null;
      }
      if (!woke && trip !== foreignTrip) questMark('ask');   /* 이번 주 할 일: 묻는 것만 센다 (나갈지는 문어가 정한다). 11-12 (검증 F10): 차례가 정해진 뒤에 — 두뇌가 멈춰 없던 일이 된 물음은 세지 않는다. 11-12 주인 (검증 W5 (b)): 자는 문어를 깨운 누름은 세지 않는다 (그 차례 동안 다시 눌러도 초대가 아니다 — busy) */
      if (trip.status !== 'done') mergePlan(trip, planned);   /* done = 그사이 다른 탭이 데려왔다 (adoptRemote) → 그 기록 그대로 보여 준다 */
      save();
      /* 외출: 움츠림 뒤 출발 의식(다락 문 → 바깥 → 화면 밖) → 끝나면 로그 공개. 바깥은 나가 있는 동안 그대로 (계절 입자). 집·빈 차례는 의식 없음 */
      var lead = trip.kind === 'out' ? departOut() : !fast ? settleOct() : Promise.resolve();
      return lead.then(function () { return reveal(trip); }).then(function () { broughtBack = skipFlag; backAt = Date.now(); setBusy(false); return trip; });
    });
  }
  /* 건너뛰기 (큰 버튼 · 나가 있는 동안): 걷던 길은 그 자리에서 도착 (2D·3D 장면의 finishWalk — moveTo 의 Promise 도 지금 풀린다) · 의식은 감고 · 틈은 깨운다 */
  /* 데려오기는 보여 주는 속도만 바꾼다: 산책은 출발 전에 두뇌가 다 정했고 (plan), 반영은 한 번 (commitTrip) — 기록은 안 데려온 것과 같다.
     귀가가 시작되면(homing) 다시 눌러도 그대로 둔다 → 짧은 귀가(문 · 포스터 · 토스트 · 등불, 2초 안)는 끝까지 보인다 (주인 11-08).
     걸어서 오는 중(바깥 퇴장 · 길 · 계단 — R.back)에 누르면 남은 길을 감지 않고 짧은 귀가로 바꾼다 (다락 문으로 들어온다). 다락에 들어온 뒤(R.home: 포스터 들고 걷기 · 걸기 · 마무리 ·
     집에 있는 날)엔 기다림만 없앤다 — 걷던 걸음은 마저 걷는다 (순간이동 없음) */
  function skip() {
    var R = revealing;
    if (R && R.homing) return;
    if (R && R.back) { R.back(); return; }
    skipFlag = true;
    if (R && R.home) { if (R.wake) R.wake(); return; }
    if (scene && typeof scene.finishWalk === 'function') scene.finishWalk();
    if (cer.kind) jumpCeremony();
    if (R && R.wake) R.wake();
  }
  /* 움츠림 → 1.03 overshoot 로 풀기 (2D 는 CSS, 3D 는 idle 복귀). 끝나면 idle */
  function settleOct() {
    var el = $('oct'); octState('idle');
    if (reduced() || !el) return Promise.resolve();
    el.classList.add('settle');
    return sleep(500 * speed()).then(function () { el.classList.remove('settle'); });
  }
  function gapWait(ms) {
    if (skipFlag) return Promise.resolve();
    return new Promise(function (resolve) {
      var t = setTimeout(done, ms);
      function done() { clearTimeout(t); revealing.wake = null; resolve(); }
      revealing.wake = done;
    });
  }
  function reveal(trip) {
    revealing = { trip: trip, wake: null, deferred: null, ceremony: null, outside: false, firstN: 0 };
    var rng = mkRng((trip.seed ^ 0x9e3779b9) >>> 0);
    var evs = trip.events || [];
    var today = ensureTodaySection();
    today.querySelectorAll('.lrow.typing.pre').forEach(function (r) { r.remove(); });
    var typing = null;
    function showTyping() { if (skipFlag) return; typing = logRow('…', '…', 'typing', false); today.appendChild(typing); scrollLog(); }
    function hideTyping() { if (typing) { typing.remove(); typing = null; } }
    var chain = Promise.resolve();
    evs.forEach(function (ev, i) {
      var out = false;
      chain = chain.then(function () {
        out = ev.type === 'peek' && peeksOutside();   /* 바깥 기웃: 걸어가는 시간만큼 틈은 짧게, '…' 는 자세를 잡을 때까지 */
        if (i > 0) { showTyping(); return gapWait((out ? 1100 + rng() * 1300 : 2200 + rng() * 2300) * speed()).then(function () { if (!out || skipFlag) hideTyping(); }); }
      }).then(function () {
        var row = eventRow(trip, ev);
        if (window.AUDIO) AUDIO.on('row', { ev: ev, trip: trip, outside: out && !skipFlag, skip: skipFlag, later: ev.type === 'return' && homeLater() && !reduced() });   /* later (11-24): 귀가 장면을 미룬다 → 귀가 소리는 그 장면 (귀가 의식) 에서 한 번. 움직임 줄이기면 미룬 장면에 귀가 의식이 없으니 지금 낸다 */   /* 소리: 공개되는 이벤트마다 (바깥 기웃은 peek 훅) */
        if (out && !skipFlag) return peekOut(ev, function () { hideTyping(); if (row) appendLogRow(today, row); });
        if (row) appendLogRow(today, row);
        return sceneFor(trip, ev);
      });
    });
    return chain.then(function () {
      hideTyping();
      if (trip.status !== 'done') commitTrip(trip);
      return startCeremony();
    }).then(function () {
      var sr = summaryRow(trip); if (sr) appendLogRow(today, sr);
      walkNotice(trip);   /* [7-U] 12-01 (주인): 산책 한 번의 알림은 둘 — 출발 줄 + 이 귀가 요약 한 장 (귀가 · 방 줄 · 새 포스터를 합친 것) */
      revealing = null;
      finalPose(trip);
      hintsAfterWalk(trip);   /* 11-18 첫 손 힌트 (점검 J2) */
    });
  }
  /* 귀가 연출 (UI R25 · GF R15/R18): 로그 끝 → 포스터 올라옴 → 토스트 → 등불 칸 → 200ms 뒤 소품 + 집 한 줄.
     데려왔으면 같은 순서를 반 박자로 (≈ 0.9 s · 11-08), 모션 줄이기면 기다림 없이 한꺼번에 (토스트 · 등불 칸 · 소품 줄은 그대로 보인다) */
  function startCeremony() {
    if (!revealing) return Promise.resolve();
    if (revealing.ceremony) return revealing.ceremony;
    var d = revealing.deferred, trip = revealing.trip;
    if (!d) { revealing.ceremony = Promise.resolve(); return revealing.ceremony; }
    revealing.deferred = null;
    var k = reduced() ? 0 : skipFlag ? 0.5 : 1, lit = S.room.lantern > d.prevL, lv = S.room.lantern;
    function wait(ms) { return k ? sleep(ms * k * speed()) : Promise.resolve(); }
    revealing.ceremony = Promise.resolve().then(function () {
      renderAlbum();                                   /* 포스터(정점): 앨범 아이콘으로 날아간다 (앨범을 열면 새 카드만 올라온다) */
      if (!trip.poster) return;
      flyToAlbum(trip);
      return wait(650).then(function () { return wait(400); });   /* [7-U] 12-01 (주인): 새 포스터 · 쪽지 알림은 따로 띄우지 않는다 — 귀가 요약 한 장 ('뚜루가 돌아왔어 · 등불 +1 · 포스터 1', walkNotice) 에 합쳤다. 박자는 그대로 */
    }).then(function () {
      renderStatus(lit);                               /* 등불 칸 (8번째는 800ms 블룸) */
      renderScene('lantern');
      return wait(lit && lv >= 8 ? 800 : 500);
    }).then(function () {
      return wait(200);                                /* follow-through: 소품은 칸 뒤 200ms */
    }).then(function () {
      renderScene('items');
      if (lit && window.AUDIO) AUDIO.on('lantern_prop');   /* 12-10: 새 등불 소품이 나타나는 순간 (audio/manifest.json events.lantern_prop) — 칸 200 ms 뒤 */
      if (lit && ITEM_LINE[lv]) appendLogRow(ensureTodaySection(), logRow('방', ITEM_LINE[lv], 'c-amber', true, null));   /* 집 목소리 (문어 초상 없음) */
    });
    return revealing.ceremony;
  }
  /* 귀가 장면 (sceneFor 'return' 에서 기록을 남긴 뒤): 다락 문으로 들어와 보드까지 · 포스터. 11-24 에 미룰 수 있게 함수로 뺐다 (안은 그대로) */
  function returnScene(trip) {
        var fast = skipFlag || reduced();
        /* 들고 오는 포스터 = 이 여행의 것 (id: 장면이 걸 때 그 포스터의 벽 칸으로 날린다 — 건너뛰기·데모 재생처럼 벽에 먼저 붙었어도) */
        var mode = trip.poster ? 'carry' : 'walk', carryX = trip.poster ? { svg: posterSVG(trip, 48, 64, { mini: true, noExternal: true }), id: trip.id } : null;
        var wasOut = !!(revealing && revealing.outside);
        /* 큰 버튼으로 데려왔다 (11-08): 귀가를 자르지 않고 짧게 — 바깥에 남은 것(기웃 · 퇴장)은 감고, 다락 문으로 들어와(0.3 s 전환 + 문간에서 나타나 2배로 걸어 나옴) 문 앞에.
           포스터는 머리 위에서 앨범으로 날아간다 (들고 오는 그림 대신). 모션 줄이기면 장면이 한 프레임에 끝낸다. 2D 는 문 앞에서 .settle 한 번 */
        var R = revealing && revealing.trip === trip ? revealing : null;
        var homing = skipFlag && !!R;
        if (homing) R.homing = true;
        var quickHome = function () {   /* 짧은 귀가: 다락 문으로 들어와 문 앞에 선다 (포스터는 머리 위에서 앨범으로 — startCeremony) */
          return runCeremony('return', { quick: true }).then(function () {
            ensureAttic(); octPlace('door'); noteBack(); octState('idle');
            if (sceneMode === '2d') settleOct();
          });
        };
        if (homing && oct.state === 'away' && hasCeremony()) {
          bubble('', 0); dropOverlay(); jumpCeremony();   /* 남은 기웃 · 퇴장 (이 함수 안의 cer 는 wrap_up 의 지역 변수라 쓰지 않는다) */
          return quickHome();
        }
        if (fast) { if (wasOut && typeof scene.leaveOutside === 'function') scene.leaveOutside(); if (!jumpCeremony()) abandonCeremony(); bubble('', 0); dropOverlay(); ensureAttic(); octPlace('board'); octState(mode, carryX); noteBack(); return Promise.resolve(); }
        /* 다락 문으로 들어온 뒤: 보드까지 걸어가 포스터 걸기 (데려왔으면 문 앞에서 그대로 — 짧은 귀가와 같은 끝) */
        var atHome = function () {
          ensureAttic(); octPlace('door');
          noteBack();   /* 놀이방에 있으면 구석 쪽지 "뚜루가 돌아왔어." (문어가 다락 문으로 막 들어온 때 — 8물결) */
          if (R && R.homing) { octState('idle'); if (sceneMode === '2d') settleOct(); return Promise.resolve(); }
          if (R) R.home = true;
          if (skipFlag) { octPlace('board'); octState(mode, carryX); return Promise.resolve(); }
          octState(mode, carryX);
          return walkTo('board', mode).then(function () { octState(mode, carryX); });
        };
        if (!(hasCeremony() && oct.state === 'away')) return Promise.resolve().then(atHome);
        /* (바깥 기웃을 했으면 같은 출구로 퇴장) → 귀가 의식(길 → 계단 → 현관 → 다락 문) → atHome.
           그사이 큰 버튼을 누르면(skip → R.back) 남은 길을 감지 않고 짧은 귀가로 바꾼다 — 바깥 문어는 숨고 0.3 s 전환 뒤 다락 문간에서 나온다.
           이미 다락 문간을 걸어 나오는 중이면 그 걸음을 마저 걷는다 (다시 문간으로 되감지 않는다) */
        return new Promise(function (resolve) {
          var over = false;
          function hurry() {
            if (R) { R.back = null; R.homing = true; }
            skipFlag = true;
            var m = scene && typeof scene.motion === 'function' ? scene.motion() : null;
            if (sceneCeremony() === 'return' && m && m.place === 'attic' && !m.trans) return;   /* 다락 문간에서 걸어 나오는 중: 그대로 (귀가 끝 → atHome 이 데려온 끝으로) */
            over = true;
            letGoCeremony();
            bubble('', 0); dropOverlay();
            quickHome().then(resolve);
          }
          if (R) R.back = hurry;
          (wasOut ? runCeremony('leave') : Promise.resolve()).then(function () {
            if (over) return;
            dropOverlay();
            return (homeLater() ? homeWait() : Promise.resolve()).then(function () {   /* 11-24 (검토): 퇴장 의식 동안 마당으로 나갔으면 귀가 의식은 다락에 들어설 때 (마당에 갇히지 않게) */
              if (over) return;
              return runCeremony('return').then(function () {
                if (over) return;
                over = true; if (R) R.back = null;
                atHome().then(resolve);
              });
            });
          });
        });
  }
  /* 11-24 (주인: "문어 산책 보낸 뒤에 방에만 있지 않고 캐릭터는 캐릭터대로 할 일 할 수 있도록"): 문어가 돌아왔을 때 캐릭터가 다락 밖 (마당 · 마을 · 가게 · 카페 · 바닷가 · 놀이방 · 위층) 이면
     귀가 장면은 미루고 한 줄만 ('…돌아왔어.' — 놀이방과 바깥 (마당 · 길 · 마을 · 광장 · 바닷가: 장면 보기 'yard') 은 구석 쪽지, 걸어 들어간 방 (가게 · 카페 · 공연장 · 문어 집 · 미용실) 과 위층은 위 알림). 캐릭터가 다락 (이야기 장소) 으로 돌아오면 그때 귀가 장면 · 포스터.
     큰 버튼 ('보러 갈래?') 은 캐릭터를 다락으로 데려가고, 거기서 귀가 장면 전부 (데려오기로 줄이지 않는다). 기록은 이미 저장했다 — 미루는 것은 장면뿐 (새로 고치면 문어는 집에서 연다: 문어의 '나가 있음' 은 저장하지 않는다).
     바깥 기웃 자리에 서 있던 문어는 기다림이 시작될 때 (캐릭터가 안 보는 동안) 물러난다 — 다락에 들어서면 '돌아왔어' 다음에 멀어지는 걸음 없이 귀가 길만 (검토 11-24) */
  var homeWaitOn = false;
  var foreignTrip = null;   /* 11-24 (검토): 다른 탭이 다른 기록으로 바꾼 뒤에도 이 탭에서 이어지던 산책 — 남은 장면은 빨리 감고, 반영 · 저장은 하지 않는다 (commitTrip · finalPose) */
  function tripAway(T) {
    foreignTrip = T; hideBackNote();   /* 떠 있던 '돌아왔어' 쪽지도 옛 기록의 것 */
    if (revealing && revealing.trip === T) revealing.deferred = null;   /* 귀가 연출 (포스터 날리기 · 등불 칸) 도 옛 기록의 것이라 하지 않는다 */
    setTimeout(function () { if (busy && flying === T) skip(); }, 0);   /* 기다림 (homeWait) 도 여기서 끝난다 — skipFlag */
  }
  function homeLater() { return !skipFlag && sceneMode === '3d' && hasCeremony() && oct.state === 'away' && inPlay(); }
  function homeLine() { var nm = S.octopus.name || ''; return typeof STR.backNote === 'function' ? STR.backNote(nm) : (nm || '문어') + ' 돌아왔어.'; }
  function homeGo(waiting) {   /* 기다리는 동안 큰 버튼: '보러 갈래?' (누르면 다락으로 — 거기서 귀가 장면). 끝나면 '다녀오는 중…' 으로 (귀가 장면이 도는 동안) */
    var go = $('btn-go'); if (!go || !busy) return;
    go.innerHTML = '<span class="go-txt">' + (waiting ? '보러 갈래?' : '다녀오는 중…') + '</span>'; go.classList.toggle('go-see', !!waiting);   /* [7-U] 12-01: 집 밖의 작은 얼굴 단추는 글이 없어 기다림을 색으로 (css) */
    go.setAttribute('aria-label', waiting ? '보러 갈래? ' + homeLine() + ' 누르면 다락으로' : '다녀오는 중. 누르면 바로 돌아오게');   /* 보이는 글이 이름 맨 앞에 (음성 조작 · 화면 낭독기가 같은 말을 듣게) */
  }
  function homeWait() {
    homeWaitOn = true; homeGo(true); updateSceneDesc();
    var v = sceneView(); if (v === 'play' || v === 'yard') noteBack(); else walkNotice(revealing && revealing.trip) || octToast(homeLine());   /* [7-U] 12-01: 집 밖이면 귀가 요약 한 장이 그 알림 (다락에서 귀가 장면이 끝나도 다시 안 띄운다) */
    return new Promise(function (res) {
      var t = setInterval(function () {
        if (!skipFlag && inPlay()) {   /* 쪽지는 놀이방 · 마당에서 늘 (가게 · 카페에 들어갔다 나와도 다시) */
          var n = $('back-note'), w = sceneView(); if ((w === 'play' || w === 'yard') && !roomJob && n && n.hidden) noteBack();
          else if (w !== 'play' && w !== 'yard') walkNotice(revealing && revealing.trip);   /* [7-U] 12-01: 쪽지가 없는 곳 (가게 · 카페 안) 으로 들어가면 귀가 요약 한 장 (한 번만) */
          return;
        }
        clearInterval(t); homeWaitOn = false; homeGo(false); updateSceneDesc(); res();
      }, 250);
    });
  }
  function homeAway() {   /* 기다림이 시작될 때: 바깥 기웃 자리의 문어는 지금 물러난다 (안 보는 동안 — 다락에 들어서면 귀가 길만) */
    if (!(revealing && revealing.outside)) return Promise.resolve();
    revealing.outside = false;
    return runCeremony('leave');
  }
  /* 이벤트별 장면 연출. skipFlag 면 즉시 */
  function sceneFor(trip, ev) {
    var fast = skipFlag || reduced();
    switch (ev.type) {
      case 'depart':
        if (oct.state === 'away') return Promise.resolve();   /* 초대: 의식은 공개 전에 끝났다 */
        if (fast) { octState('away'); return Promise.resolve(); }
        return departOut().then(function () { return sleep(400 * speed()); });   /* 이벤트 JSON 재생 등 */
      case 'return':
        commitTrip(trip);   /* 기록은 돌아온 그 시각에 (장면을 미뤄도) */
        if (homeLater()) return Promise.all([homeAway(), homeWait()]).then(function () { return returnScene(trip); });   /* 11-24: 캐릭터가 집 (다락) 밖이면 귀가 장면은 다락에 들어설 때 */
        return returnScene(trip);
      case 'hang_poster':
        if (!trip.poster) return Promise.resolve();
        if (revealing && revealing.homing) { renderWall(); return Promise.resolve(); }   /* 데려온 귀가: 문 앞에서 벽에 바로 (보드까지 걸어가 붙이지 않는다) */
        octState('hang');
        return sleep(fast ? 0 : 520 * speed()).then(function () { renderWall(); });
      case 'wrap_up':
        /* 반응이 있을 때만 말풍선 (없으면 말 없이 담담하게 — 반응을 지어내지 않는다). 모델·사람이 쓴 줄은 40자 + '…' 까지 (전체는 로그·일기에) */
        var rx = reactionOf(trip, ev), say1 = rx.line ? (rx.given ? clip(rx.line, REACT_RAW_SHOW) : rx.line) : rx.word;
        if (say1 && trip !== foreignTrip) bubble(say1, 3000, rx.given && REACT_EXPR[rx.r] ? REACT_EXPR[rx.r] : 'say', { raw: rx.line ? (rx.given ? rawBy(trip) : null) : (rx.raw ? (rawBy(trip) || 'model') : null) });   /* 반응은 단어만 (예전 이모지 머리는 뺐다) · 그들이 쓴 줄 · 네 가지 밖의 반응은 그대로 (reactionSayHTML 과 같은 규칙) */
        octState(reactFace(rx) === 'happy' ? 'happy' : 'idle');   /* 11-15 (주인 C6 b): 웃는 장면 얼굴은 모델 · 사람이 폴짝 · 우쭐을 골랐을 때만 */
        if (trip.status !== 'done') commitTrip(trip);
        var cer = startCeremony();                      /* 로그가 끝났으니 연출 시작 — 문어가 담요로 가는 동안 같이 */
        if (fast) return cer;
        return Promise.all([cer, sleep(900 * speed()).then(function () { if (skipFlag) return; return walkTo('blanket'); })]);   /* 그사이 건너뛰면 걷지 않는다 (finalPose 가 담요에 놓는다) */
      case 'stay_home':
        commitTrip(trip);
        if (revealing && revealing.trip === trip) revealing.home = true;   /* 집에 있는 날: 큰 버튼은 기다림만 없앤다 (자리로 걷던 걸음은 마저 — skip) */
        var anchor = ev.anchor || (trip.receipt && trip.receipt.activity && trip.receipt.activity.anchor) || 'window';
        if (!ANCHORS[anchor]) anchor = 'window';
        if (anchor === 'board' && !S.room.posterOrder.length) anchor = 'crate';
        if (anchor === 'crate' && S.room.lantern < 2) anchor = 'window';
        var go = fast ? (function () { octPlace(anchor); return Promise.resolve(); })() : walkTo(anchor);
        return go.then(function () { octState('stay'); if (trip.poster) return sleep(fast ? 0 : 300 * speed()).then(renderWall); });
      case 'empty_turn':
        commitTrip(trip);
        return Promise.resolve();
      default:
        return Promise.resolve();
    }
  }
  /* 차례가 끝난 자세: 빈 차례는 그대로. 아니면 담요로 — 깨어 있는 틈(AWAKE_MS, 졸림이 아니면)을 주고 그 뒤 눕는다 (lieDown). 틈이 없으면 담요에 닿는 대로 잔다.
     trip 이 기록이 아니면(복구 resumeRunning 의 { kind }) 마지막 쉬는 차례로 */
  function finalPose(trip) {
    ensureAttic(); dropOverlay();
    if (trip === foreignTrip) { octState(S.octopus.state === 'sleep' ? 'sleep' : 'idle'); return; }   /* 11-24: 옛 산책의 끝 — 받은 기록의 문어 상태를 바꾸거나 저장하지 않는다 */
    if (trip.kind === 'empty') { octState(S.octopus.state === 'sleep' ? 'sleep' : 'idle'); return; }
    var t = trip.events ? trip : (lastRestTrip() || trip);
    S.octopus.state = 'sleep'; save();   /* 쉬는 중 (깨어 있는 틈이든 낮잠이든) — 지금 새로고침해도 담요에서 */
    stopWander();
    if (!t.id) { sleepNow(t, true); return; }
    if (!wantsAwake(t)) { armRest(t, 0); return; }   /* 틈이 없다 (테스트 훅 0): 담요에 닿는 대로 잔다 (위층이면 sleepNow 가 다락으로) */
    armRest(t, awakeFor(t));   /* 졸림이면 짧게 */
    var my = t.id;
    walkTo('blanket').then(function () { if (rest && rest.id === my && oct.state === 'walk') octState('idle'); });   /* 이미 담요면 바로 (걸어온 귀가) · 데려왔으면 문에서 걸어간다. 11-13 주인 (OW-3 b): 위층에 따라 와 있으면 장면은 걷지 않는다 (moveTo) — 그 자리에서 틈 · 내려가면 담요 (on.octUp) */
  }
  /* 상태 반영: 등불 · 방문 · 취향 · 기념품 · 함께한 날 (한 번만) */
  function commitTrip(trip) {
    if (trip.status === 'done' || trip === foreignTrip) return;   /* 11-24: 다른 탭이 바꾼 기록에는 옛 산책을 반영하지 않는다 (tripAway) */
    var prevL = applyTrip(trip);
    lastNewPoster = trip.poster ? trip.id : null;
    save(); mine.push({ trip: trip, at: Date.now() });
    renderSouvenirs();
    var live = revealing && revealing.trip === trip;   /* 데려와도 · 모션 줄이기여도 귀가 연출은 한다 (11-08: 박자만 짧게 · 없이 — startCeremony) */
    if (live) revealing.deferred = { prevL: prevL };   /* 상태는 지금 저장, 보이는 건 로그가 끝난 뒤 순서대로 (startCeremony) */
    else { renderStatus(S.room.lantern > prevL); renderScene(); renderAlbum(); }   /* 공개 없이 반영 (새로고침 복구 · 다른 탭) */
    /* 포스터는 hang_poster 연출 뒤에 벽에 붙는다 (공개 중이 아니면 바로) */
    var pendingHang = live && trip.poster && (trip.events || []).some(function (e) { return e.type === 'hang_poster'; });
    if (!pendingHang) renderWall();
    applyGarden(); weekTell();   /* 11-15: 함께한 날이 늘어 밭이 새로 생겼으면 그리고 한 줄 (볼 수 있을 때) */
  }
  /* commitTrip 의 상태 부분만 (그리기·저장 없음) → 반영 전 등불 칸. 다른 탭 저장을 받아들일 때 그쪽에 빠진 이 탭의 여행을 다시 얹는 데도 쓴다 */
  function applyTrip(trip) {
    var o = S.octopus, prevL = S.room.lantern;
    var decay = typeof trip.affinityDecay === 'number' ? trip.affinityDecay : 0.9;
    /* §17.3 귀가 요약: 반영 전에 '처음 온 방' 수를 센다 (방 = 세계의 방, 밖의 문 제외) */
    var newRooms = Object.keys(trip.visitsDelta || {}).filter(function (k) { return k !== 'door_out' && nodeOf(k) && !(o.visits[k] > 0); }).length;
    Object.keys(o.affinity).forEach(function (k) { o.affinity[k] = Math.round(o.affinity[k] * decay * 1000) / 1000; if (o.affinity[k] < 0.01) delete o.affinity[k]; });
    Object.keys(trip.affinityDelta || {}).forEach(function (k) { o.affinity[k] = (o.affinity[k] || 0) + trip.affinityDelta[k]; });
    Object.keys(trip.visitsDelta || {}).forEach(function (k) { o.visits[k] = (o.visits[k] || 0) + trip.visitsDelta[k]; });
    o.invites++;
    if (trip.kind === 'out') o.trips++;
    /* 등불: 초대한 날마다 1칸 — 그날 처음 끝낸 차례(외출·집·빈 차례 모두)만. 포스터·기념품·메모·방문은 차례마다 그대로 쌓인다. 이미 켜진 칸은 줄이지 않는다 */
    if (o.days.indexOf(trip.date) < 0) { o.days.push(trip.date); S.room.lantern = Math.min(8, S.room.lantern + 1); }
    /* 쪽지 뒷면의 '등불 +1' 은 두뇌가 계획 때(lanternLeft) 쓴 말 — 두 탭이 같은 날 첫 차례를 함께 계획해 다른 탭이 먼저 켰으면 여기선 안 켜졌으니 저장 기록에서도 지운다 */
    if (!(S.room.lantern > prevL) && trip.poster && typeof trip.poster.back === 'string') trip.poster.back = trip.poster.back.replace(/\. 등불 \+1$/, '');
    /* 기념품: 이미 있는 것이면 선반에 하나 더 놓지 않는다 (두 탭이 같은 걸 계획한 경우 등). 일기에는 가져온 그대로 남는다 */
    var sv = trip.receipt && trip.receipt.souvenir, svNew = !!sv && ownedSouvenirs().indexOf(sv) < 0;
    if (svNew) S.room.souvenirs.push({ id: sv, tripId: trip.id, at: Date.now() });
    if (trip.poster && trip.posterHung !== false && S.room.posterOrder.indexOf(trip.id) < 0) S.room.posterOrder.push(trip.id);   /* 고른 이가 붙이지 않은 포스터는 벽에 올리지 않는다 (게임이 대신 붙이지 않는다) */
    if (trip.kind === 'home' && trip.receipt && trip.receipt.activity && trip.receipt.activity.id === 'rearrange' && S.room.posterOrder.length > 1) {
      var po = S.room.posterOrder, a = po.length - 1, b2 = po.length - 2; var tmp = po[a]; po[a] = po[b2]; po[b2] = tmp;
    }
    if (trip.kind !== 'empty') {
      var note = trip.poster && trip.poster.type === 'note';
      trip.summary = { lantern: S.room.lantern > prevL ? 1 : 0, rooms: trip.kind === 'out' ? newRooms : 0, souvenir: svNew ? 1 : 0, poster: trip.poster && !note ? 1 : 0, note: note ? 1 : 0 };
    }
    /* §17.1 방마다 최근 메모 1개 (그때 남긴 것 그대로) */
    if (trip.memo && trip.memo.notes) Object.keys(trip.memo.notes).forEach(function (k) { var tx = trip.memo.notes[k]; if (typeof tx === 'string' && tx) S.notes[k] = { text: tx, tripId: trip.id, date: trip.date }; });
    applyNotes(trip);
    trip.status = 'done'; trip.endedAt = Date.now();
    if (trip.kind !== 'empty') S.octopus.state = 'sleep';   /* 화면은 귀가 연출이 끝나야 잠들지만(finalPose), 지금 새로고침해도 담요에서 자고 있게 (낮잠은 20분쯤 · napOver) */
    capTrips();
    return prevL;
  }
  /* 호기심 메모 반영 (계약 R3 · CURIOSITY_NOTES): 이 차례가 남긴 메모(trip.noteOut — 데모 두뇌는 by 'demo-rules', 불러온 모델 이벤트는 wrap_up.note 그대로)를 새 메모로,
     모델이 내려놓은 메모(trip.setDown — 모델 차례만, 있는 id 만)는 set_down 으로. 글자는 받은 그대로 저장한다 (줄여 보이는 건 화면 몫). 같은 차례를 두 번 반영해도 한 번만 (adoptRemote 의 carry) */
  function cleanAbout(a) { return isObj(a) && (a.kind === 'node' || a.kind === 'object') && typeof a.id === 'string' && /^[\w-]{1,64}$/.test(a.id) ? { kind: a.kind, id: a.id } : null; }
  function noteModel(trip) {
    var no = trip.noteOut, wu = (trip.events || []).filter(function (e) { return e.type === 'wrap_up'; })[0];
    var m = (isObj(no) && no.model) || (wu && wu.model);
    return typeof m === 'string' && m.trim() ? m.trim().slice(0, 80) : null;
  }
  function applyNotes(trip) {
    var no = trip.noteOut, at = new Date().toISOString();
    var text = typeof no === 'string' ? no : (isObj(no) && typeof no.text === 'string' ? no.text : '');
    if (text.trim() && !S.curiosityNotes.some(function (x) { return x.session === trip.id; })) {
      var by = trip.by === 'mcp' ? 'model' : trip.by === 'human' ? 'human' : 'demo-rules';
      var base = 'cn_' + String(trip.id).replace(/^trip_/, ''), id = base, k = 2;
      while (S.curiosityNotes.some(function (x) { return x.id === id; })) id = base + '_' + k++;
      var n = { id: id, text: text, about: cleanAbout(isObj(no) ? no.about : null), by: by, session: trip.id, at: at, status: 'active', setDownAt: null };
      var model = by === 'model' ? noteModel(trip) : null; if (model) n.model = model;   /* 모델 이름은 불러온 기록이 알려 줄 때만 */
      S.curiosityNotes.push(n);
    }
    if (trip.by === 'mcp' && Array.isArray(trip.setDown)) trip.setDown.forEach(function (id) {
      if (typeof id !== 'string') return;
      S.curiosityNotes.forEach(function (x) { if (x.id === id && x.status === 'active' && x.session !== trip.id) { x.status = 'set_down'; x.setDownAt = at; } });
    });
  }
  /* 다른 탭이 저장한 기록을 받아들인다 (R5). 이 탭에서 다녀오는 중인 여행(flying)이 있으면 그 객체를 그대로 끼워 넣어 이 탭의 공개·반영이 이어지게 하고,
     그쪽 기록에 이 탭이 반영한 여행(flying · mine)이 빠져 있으면(그 탭이 이걸 받기 전 사본으로 저장) 여기서 다시 얹어 저장한다 → 어느 탭이 늦게 저장해도 다른 탭의 여행·등불이 지워지지 않는다.
     다른 문어의 기록(born 이 다름 = 다른 탭에서 초기화·불러오기)이면 mine 은 버린다 (지운 기록을 되살리지 않게) */
  function adoptRemote(raw, obj) {
    var R; try { R = normalize(obj || JSON.parse(raw)); } catch (err) { return false; }   /* obj = storage 이벤트가 이미 읽은 것 (11-13 C6) */
    var F = busy && flying && flying !== foreignTrip ? flying : null, same = (S.octopus.born || 0) === (R.octopus.born || 0), now = Date.now(), T = null;
    /* 미용실 물음 (docs/SALON.md §7.5): 이 탭이 쓴 물음(mineAsks, 60 s)이 받은 기록에 빠졌으면 colors 줄과 함께 다시 얹고, 같은 날 물음이 둘이면 이른 것이 정한다 (늦은 것은 dropped).
       다른 문어(born 이 다름)면 SALON.merge 가 mine 을 버린다 */
    var sm = SAL ? SAL.merge(S, R, mineAsks, now) : null;
    if (sm) { R = sm.state; mineAsks = sm.mine; }
    var mm = MEALR ? MEALR.merge(S, R, mineMeals, now) : null;   /* 11-18 식탁 (docs/MEAL.md): 기록은 id 로 합치고, 이 탭이 막 놓은 요리는 더 새로우면 남긴다 */
    if (mm) { R = mm.state; mineMeals = mm.mine; }
    if (same) ownedMerge(S, R);   /* 11-21: 산 옷은 두 탭의 합집합 (줄지 않는다) */
    if (same) recipesAdopt(S, R);   /* 11-21 7차: 선물 받은 레시피 · 센 수를 옛 저장이 덮지 않게 (RECIPES.merge) */
    if (!same) leaveOct(S.octopus.born || 0);   /* 12-11: 떠나는 문어 — 늦게 오는 그 문어의 기록은 잠깐 받지 않는다 (leftOct) */
    if (same) cafeAdopt(S, R);   /* [7-C] 11-21 7차: 이 탭이 센 카페 기록 (먹은 수 · 선물 · 튼 레코드) 을 다른 탭의 저장이 덮지 않게 (CAFE.adopt) */
    S = R; lastSaved = raw;
    var dyeIn = dyeAdopt();   /* 옛 빌드 탭이 물들인 색 (dye 만 바뀜) 을 받아들인다 */
    /* 11-24 (검토): 다녀오는 중인 여행 (flying) 은 같은 문어의 기록에만 얹는다. 이미 돌아와 기록된 여행 (귀가 장면을 기다리는 동안 — homeWait, 몇 시간일 수도 있다) 은
       그쪽 기록에도 있거나, 없더라도 돌아온 지 MINE_MS (mine 과 같은 60 초) 안일 때만 — 그 뒤에 그 여행이 빠진 기록이 오면 일부러 바꾼 기록 (다른 탭의 옛 파일 불러오기) 이다.
       얹지 않을 때 (다른 문어 = 다른 탭의 초기화 · 다른 문어 불러오기 포함) 는 이 탭에 남은 장면만 빨리 감는다 (tripAway — 기록에는 아무것도 쓰지 않는다).
       예전엔 늘 얹어, 새로 시작한 기록에 옛 문어의 산책 · 등불 · 포스터가 들어갔다 (기다림이 길어지며 쉽게 닿게 됨) */
    if (F) { if (same && (F.status !== 'done' || !!tripById(F.id) || now - (F.endedAt || 0) <= MINE_MS)) T = F; else tripAway(F); }
    var redo = !!T && carry(T);
    mine = !same ? [] : mine.filter(function (m) {
      if (now - m.at > MINE_MS || m.trip === foreignTrip) return false;   /* 11-24: 얹지 않기로 한 여행 (tripAway) 은 mine 으로도 얹지 않는다 (60 초 경계에서 두 규칙이 엇갈리지 않게) */
      if (T && m.trip.id === T.id) return true;
      var theirs = tripById(m.trip.id);
      if (!(theirs && theirs.status === 'done') && carry(m.trip)) redo = true;   /* 그쪽도 반영했으면 그쪽 것 그대로 */
      return true;
    });
    if (redo || (sm && sm.changed) || (mm && mm.changed)) save();
    applyLook({ still: true });   /* 다른 탭이 바꾼 몸 색을 따라간다 (산책 중에도 — 다시 그리기는 끝난 뒤지만 몸색은 바로. 미용실 연출 중이면 끝난 뒤) */
    if (dyeIn && !(redo || (sm && sm.changed) || (mm && mm.changed))) save();   /* 11-18: 옛 빌드 탭의 색을 받아들였으면 적어 둔다 (위 저장 줄이 이미 저장했으면 또 하지 않는다) */
    return true;
  }
  /* 다른 탭의 기록을 받아 다시 그린다 (storage 이벤트) → 받았으면 true */
  function takeRemote(raw, obj) {
    if (!adoptRemote(raw, obj)) return false;
    weekTell();   /* 11-11 (검증 W1): 다른 탭이 주를 넘기며 지난주 선물을 넣었고 아직 알리지 못했으면 (그 탭이 가려져 있다) 보이는 이 탭이 알린다 */
    if (busy) { remoteDirty = true; applyGarden(); renderBagChip(); applyMotion(); applyFont(); syncSceneLook(); return true; }   /* 11-24 (검토): 조개 · 옷 · 움직임 · 글꼴은 지금 (산책 중에도 캐릭터는 가게 · 마당에 있다). 로그 · 벽 · 등불은 끝날 때 한 번 */   /* 공개 중엔 로그·등불을 다시 그리지 않는다 → 끝날 때 한 번 (setBusy). 11-13: 바깥 밭 (단추 이름 · 심은 것) 만은 지금 — 산책 중에만 떠 있고, 이름만 바꾸면 거둔 꽃이 그대로 그려져 이름과 그림이 엇갈렸다 */
    /* 이 탭이 연출 중인 물음이 방금 밀렸다 (두 탭이 서로 보기 전에 물었고 그쪽이 일렀다 — dropped): 남은 연출을 여기서 접는다 (검증 11-10 E10).
       예전엔 밀린 색으로 걷기 · 대야를 끝까지 한 뒤 몸이 그쪽 색으로 툭 바뀌었다. 감기는 행을 붙이지 않고 (stageRows) 장면 몸색은 기록 (그쪽 답) 으로 맞춘다 */
    if (salonRun) { var mineNow = askById(salonRun.ask.id); if (mineNow && mineNow.status === 'dropped') salonFinish(); }
    renderAll(); applyMotion(); applyFont(); syncSceneLook(); syncRest();   /* 다른 탭이 차례를 끝냈으면 이 탭 문어도 (깨어 있는 틈 · 낮잠) */
    var ss = $('salon-sheet'); if (ss && ss.open && !salonRun) renderSalonSheet();   /* 미용실 시트가 열려 있으면 병을 다시 (다른 탭이 몸 색을 바꿨거나 '그대로' 쉼이 생김) */
    return true;
  }
  /* 저장소를 지금 다시 읽어 다른 탭의 기록을 합친다 (storage 이벤트가 아직 안 왔을 수 있을 때 — 미용실 [물어보기] 순간: 두 탭 · 자정 넘김, docs/SALON.md §7.5).
     이 탭이 마지막으로 쓴 것과 같으면 할 일 없음 → 받았으면 true. 저장소가 없는 브라우저(메모리)는 다른 탭이 없다 */
  function syncFromStore() {
    if (!storeOK) return false;
    var raw = store.get(KEY);
    return !!raw && raw !== lastSaved && takeRemote(raw);
  }
  /* 이 탭의 여행 P 를 방금 받은 기록(S)에 끼운다 → 그쪽에 반영이 없어 여기서 다시 얹었으면 true */
  function carry(P) {
    var at = -1;
    S.trips.forEach(function (t, i) { if (t.id === P.id) at = i; });
    var theirsDone = at >= 0 && S.trips[at].status === 'done';
    if (theirsDone && P.status !== 'done') Object.assign(P, S.trips[at]);   /* 새로 연 탭이 이 여행을 먼저 데려왔다(즉시 귀가) → 그쪽 기록·반영을 따른다 (두 번 반영하지 않게) */
    var redo = P.status === 'done' && !theirsDone;
    if (at >= 0) S.trips[at] = P; else S.trips.push(P);
    if (redo) { var end = P.endedAt; P.status = 'running'; applyTrip(P); if (end) P.endedAt = end; }
    return redo;
  }
  /* 최근 200개를 뺀 여행의 events 를 비운다 (영수증·포스터·요약은 남김). 방금 반영한 여행은 늘 최근 200 안이라 그대로 */
  function capTrips() {
    for (var i = 0; i < S.trips.length - 200; i++) { if (S.trips[i].events && S.trips[i].events.length) S.trips[i].events = []; }
  }
  /* 열었을 때 running 이 남아 있으면 즉시 귀가 (§3-6) → 실제로 한 일의 종류 ('out' | 'home' | 'empty') 또는 false.
     복구 한 줄도 그대로: 나갔다 왔으면 '다녀왔어', 집에만 있었으면 '집에 있었어', 빈 차례뿐이면 말하지 않는다 */
  /* 12-11: 복구 한 줄 ('네가 없는 동안 …') — 그날 · 그 문어 · 그 뒤 새 차례가 없는 동안 (마지막 차례가 그대로) renderLog 가 오늘 칸 끝에 다시 짓는다 */
  var backNote = null;
  function backNoteRow(today) {
    var n = backNote;
    if (!n || n.day !== today || n.born !== (S.octopus.born || 0)) return null;
    var lt = S.trips[S.trips.length - 1]; if ((lt ? lt.id : '') !== n.last) return null;   /* 그 뒤 새 차례가 있으면 (시각이 아니라 마지막 차례로 — 다른 탭 · 파일의 시계가 달라도) */
    var first = !n.shown; n.shown = true;   /* 처음 그릴 때만 등장 움직임 */
    return n.kind === 'out' ? logRow('귀가', '네가 없는 동안 다녀왔어', 'c-teal', first, 'idle')   /* 11-15 (주인 C6 b): 예전 calm */
      : logRow('집', '네가 없는 동안 집에 있었어', 'c-amber', first, 'idle');
  }
  function resumeRunning() {
    var run = S.trips.filter(function (t) { return t.status === 'running'; });
    if (!run.length) return Promise.resolve(false);
    if (scene && typeof scene.setPlace === 'function') scene.setPlace('attic', { instant: true });   /* 나가 있던 중이었어도 다락에서 연다 (바깥에 멈춰 두지 않는다) */
    var chain = Promise.resolve();
    run.forEach(function (trip) {
      chain = chain.then(function () {
        if (trip.events && trip.events.length && trip.kind) return;
        if (!B) return;
        return B.plan(Object.assign(brainInput(trip), { online: false })).then(function (p) { mergePlan(trip, p); }).catch(function () { trip.kind = 'empty'; trip.fallback = true; trip.events = [{ type: 'empty_turn', t: 0 }]; });   /* 12-11: fallback = 오류로 비운 차례 (배지 '가만히 있던 날' 이 문어가 고른 일로 세지 않게 — ACHIEVEMENTS §3.8) */
      }).then(function () { commitTrip(trip); });
    });
    return chain.then(function () {
      var kind = run.some(function (t) { return t.kind === 'out'; }) ? 'out' : run.some(function (t) { return t.kind === 'home'; }) ? 'home' : 'empty';
      var lt = S.trips[S.trips.length - 1]; backNote = kind === 'empty' ? null : { kind: kind, day: todayKey(), born: S.octopus.born || 0, last: lt ? lt.id : '' };
      renderLog();   /* 12-11: 복구 한 줄은 backNote 로 renderLog 가 짓는다 — 예전엔 그린 뒤 덧붙여서, 곧이어 다른 탭 저장 (배지) 을 받아 다시 그리면 사라졌다 (스모크 Z 5-12) */
      return kind;
    });
  }

  /* ───────────────────────── log (§7.4) · 초상 대화창 (§15.2) ───────────────────────── */
  /* 초상 캐시: 표정별 64×64 캔버스 하나 (scene.portrait 는 3D 에서 ≈5–10 ms/장, 첫 장 ≈240 ms). 행마다 복사해 붙인다.
     행이 만들어질 때 캔버스만 만들고(지연), 부팅 두 프레임 뒤부터 rAF 한 번에 모아 그린다. setColor/setPalette 는 캐시를 비우고 보이는 초상을 다시 그린다 */
  var PORT = { cache: {}, queue: [], ready: false, raf: 0, refresh: null, bg: 'navy' };
  function portraitFor(expr) {   /* → 캐시된 64×64 캔버스 (복사하지 말고 drawImage 원본으로만 쓸 것) */
    expr = (scene && scene.EXPRESSIONS && scene.EXPRESSIONS.indexOf(expr) >= 0) ? expr : 'idle';
    var cv = PORT.cache[expr];
    if (!cv) { cv = PORT.cache[expr] = scene.portrait(expr, { bg: PORT.bg }); }
    return cv;
  }
  function drawPortrait(cv) {
    try { var src = portraitFor(cv.dataset.expr), cx = cv.getContext('2d'); cx.clearRect(0, 0, 64, 64); cx.drawImage(src, 0, 0); cv.dataset.drawn = '1'; }
    catch (e) { console.warn('[app] portrait', e); }
  }
  function flushPortraits() {
    PORT.raf = 0;
    var q = PORT.queue; PORT.queue = [];
    q.forEach(function (cv) { if (document.body.contains(cv)) drawPortrait(cv); });
  }
  function schedulePortraits() { if (!PORT.ready || PORT.raf) return; PORT.raf = requestAnimationFrame(flushPortraits); }
  function portraitCanvas(expr) {
    var cv = h('canvas', { class: 'lport-cv', width: '64', height: '64', 'aria-hidden': 'true', 'data-expr': expr });
    PORT.queue.push(cv); schedulePortraits();
    return cv;
  }
  function refreshPortraits() {   /* 몸색·팔레트가 바뀌면 (슬라이더는 연속 입력이라 150 ms 모아서) */
    clearTimeout(PORT.refresh);
    PORT.refresh = setTimeout(function () {
      PORT.cache = {};
      document.querySelectorAll('#log canvas.lport-cv, #album-diary canvas.lport-cv').forEach(function (cv) { PORT.queue.push(cv); });
      schedulePortraits(); goFace();   /* [7-U] 12-01: 집 밖 작은 단추의 얼굴도 새 몸 색으로 */
    }, 150);
  }
  /* 대화창 행이 나타나면 장면 얼굴도 같은 표정 → 4 s 뒤 상태의 기본 표정으로 (자는 중이면 그대로) */
  var exprTimer = null;
  function expressRow(expr) {
    if (!scene || !expr) return;
    scene.setExpression(expr);
    clearTimeout(exprTimer);
    exprTimer = setTimeout(function () { if (oct.state !== 'sleep') scene.setExpression(salonRun && salonRun.face ? salonRun.face : STATE_EXPR[oct.state] || 'idle'); }, 4000);   /* 미용실 연출 중엔 고른 이의 얼굴로 (연출이 끝나면 relaxFace) */
  }
  /* expr 가 있으면 대화창 행: 왼쪽 초상(64→96 px, 남색 바탕 이중 틀) + 오른쪽 라벨·말. 없으면 도구 라벨 행 (시스템 행) */
  function logRow(label, text, cls, animate, expr) {
    var row = h('div', { class: 'lrow' + (cls ? ' ' + cls : '') + (VOICE_LABELS.indexOf(label) >= 0 ? ' voice' : '') + (expr ? ' dialog' : '') + (animate ? ' in' : '') });
    var tx = h('span', { class: 'ltext' });
    if (typeof text === 'string') tx.textContent = text; else tx.appendChild(text);
    if (expr) {
      row.dataset.expr = expr;
      row.appendChild(h('span', { class: 'lport', 'aria-hidden': 'true' }, [portraitCanvas(expr)]));
      row.appendChild(h('span', { class: 'lbody' }, [h('span', { class: 'ltool', text: label }), tx]));
    } else {
      row.appendChild(h('span', { class: 'ltool', text: label }));
      row.appendChild(tx);
    }
    return row;
  }
  /* 행 추가 + 250ms 등장. 한꺼번에 쏟아질 때(건너뛰기·귀가 복구)만 60ms 스태거, 최대 6행 (GF R11). 대화창 행이면 장면 표정도 맞춘다 */
  var burst = { at: 0, n: 0 };
  function appendLogRow(parent, row) {
    var now = Date.now();
    burst.n = (now - burst.at < 400) ? Math.min(burst.n + 1, 5) : 0; burst.at = now;
    row.classList.add('in'); row.style.setProperty('--i', String(burst.n));
    var empty = $('log') && $('log').querySelector('.lempty'); if (empty) empty.remove();   /* 첫 행이 들어오면 '아직 아무 데도…' 는 뺀다 */
    parent.appendChild(row); scrollLog(); rowNote(row);
    if (row.dataset.expr) expressRow(row.dataset.expr);
  }
  function secs(ms) { return ms ? Math.round(ms / 1000) + '초' : ''; }
  /* 집에 있던 날 '등불 +1' 은 칸이 실제로 켜졌을 때만: 반영된 여행은 저장된 요약 그대로, 반영 전(공개 중)이면 끝나면 켜지는지(lanternLeft — 그날 첫 차례 · 8칸 전).
     요약 없는 옛 기록(초대마다 1칸이던 때 반영)은 지금 8칸이 아니면 그때도 켜졌다 (칸은 줄지 않는다), 8칸이면 모르니 말하지 않는다 */
  function homeLit(trip) {
    if (trip && trip.summary) return trip.summary.lantern > 0;
    if (trip && trip.status !== 'done') return lanternLeft(trip.date);
    return S.room.lantern < 8;
  }
  /* 출발 행 (힌트 없을 때): 집 목소리 '뚜루가 산책 나갔어' (조사를 붙여 문어를 가리킨다 — 플레이어를 부르는 말로 읽히지 않게) */
  function departLine() { var n = S.octopus.name; return typeof STR.departLine === 'function' ? STR.departLine(n) : (n ? n + ' ' : '') + '산책 나갔어'; }
  function stopName(ev) { var tg = ev.target || {}; return tg.title || (tg.url ? tg.url.replace(/^https?:\/\//, '').split('/')[0] : '어딘가'); }
  function stopIcon(ev) { var tg = ev.target || {}, n = tg.id && nodeOf(tg.id); return cornerIcon(n ? n.corner : 'wild', tg.kind); }
  /* 읽기 상태 칸: 픽셀 그림(icon.log.<상태>) + 단어 (예전 ✅ 📚 🧪 ❌ ◌ 는 뺐다 — 단어가 뜻을 말한다) */
  function statusChip(st, tail) {
    var sp = h('span', { class: 'st' }), im = ico('log/' + (STATUS_LABEL[st] ? st : 'failed'), 'ua-status');
    if (im) { sp.classList.add('ua-st'); sp.appendChild(im); }
    sp.appendChild(document.createTextNode((STATUS_LABEL[st] || '못 읽음') + (tail || '')));
    return sp;
  }
  /* 가져온 것 한 줄: 기념품 픽셀 그림 + 이름 */
  function souvenirSub(id) {
    var sv = W && W.souvenirs && W.souvenirs[id], sp = h('span', { class: 'sub' }, ['가져온 것: ']), im = sv ? ico('souvenir/' + id, 'ua-souv') : null;
    if (im) { sp.classList.add('ua-ico-line'); sp.appendChild(h('span', { class: 'ua-iw' }, [im, sv.name])); }   /* 그림 + 이름 한 덩이 */
    else sp.appendChild(document.createTextNode(sv ? sv.name : id));
    return sp;
  }
  /* 지난 메모를 남긴 이: 그 방 메모를 남긴 여행이 모델·사람 차례였으면 그들의 글 */
  function noteAuthor(nodeId, text) {
    var by = null;
    S.trips.forEach(function (t) { if (t.memo && t.memo.notes && t.memo.notes[nodeId] === text) by = rawBy(t); });
    return by;
  }
  /* 11-15 (주인 정직 기본값 · 결정 18): 힌트 칸이 없어진 뒤 (11-10) 옛 산책의 '힌트: …' 줄은 보이지 않는다 — 출발 행 · 일기 · 앨범. 저장된 힌트는 그대로 (trip.hint · 이벤트).
     따라감 · 무시함 표기도 같이 뺀다 (무엇을 따랐는지 없이 남으면 뜻이 없다). 힌트 아래 붙던 데모 규칙의 한마디 (hint.note) 도.
     모델 · 사람이 준 힌트 (그들의 글) 와 드러내 놓은 개발 모드 (?dev=1, 옛 규칙을 시험하는 곳) 는 그대로 */
  function hintShown(trip) { return givenTrip(trip) || DEV_EXPLICIT; }
  function eventRow(trip, ev) {
    var frag = document.createDocumentFragment(), cls = '', expr = null, given = rawBy(trip);
    switch (ev.type) {
      case 'depart':
        cls = 'c-amber';
        if (ev.hint && hintShown(trip)) { frag.appendChild(document.createTextNode('힌트: ')); frag.appendChild(rawSpan(ev.hint, given || 'player')); }   /* 힌트는 건넨 사람의 글 그대로 */
        else frag.appendChild(document.createTextNode(departLine()));   /* 빈 힌트: 집 목소리 사실 한 줄 — 플레이어가 한 말도, 누가 골랐다는 말도 아니다 (고른 이는 '데모' 꼬리표·일기가 말한다) */
        if (trip.hint && trip.hint.note && hintShown(trip)) frag.appendChild(h('span', { class: 'sub', text: trip.hint.note }));
        break;
      case 'peek': {
        var st = ev.status || 'failed', tg = ev.target || {};
        cls = st === 'read' ? 'c-teal' : (st === 'failed' || st === 'simulated') ? 'c-mute' : '';   /* 실패·모의: 같은 모션, 자기 그림, 빨강 없음 */
        var ci = ico(stopIcon(ev), 'ua-mem'), nm = rawSpan(stopName(ev), stopRawBy(trip, tg.id, tg.kind));   /* 그곳의 코너 그림 (예전 방 이모지 자리) + 이름 한 덩이 */
        frag.appendChild(ci ? h('span', { class: 'ua-iwb' }, [ci, nm]) : nm); frag.appendChild(document.createTextNode(' '));
        frag.appendChild(statusChip(st, ev.ms ? ' · ' + secs(ev.ms) : ''));
        if (ev.aside) frag.appendChild(rawSpan(ev.aside, given, 'sub aside'));   /* 모델·사람이 그 자리에서 남긴 한마디는 그대로 · 데모 규칙의 재방문 한마디는 우리 글 */
        if (ev.first) frag.appendChild(h('span', { class: 'sub first', text: '처음 온 곳이야' }));
        if (ev.bridge) frag.appendChild(rawSpan(ev.bridge, given, 'sub'));   /* 모델·사람 재생의 다리 글은 그들이 이벤트에 쓴 것 */
        if (ev.note && ev.noteBy) frag.appendChild(h('span', { class: 'sub' }, [rawSpan(ev.note, ev.noteBy === 'model' ? 'model' : 'human'), ' · ' + (ev.noteBy === 'model' ? '모델' : '사람') + '이 쓴 메모']));   /* 그들의 말은 따옴표 없이 (위키 인용처럼 보이지 않게) */
        else if (ev.note && st !== 'read') frag.appendChild(h('span', { class: 'sub', text: ev.note }));
        else if (ev.note && st === 'read') frag.appendChild(h('span', { class: 'sub' }, ['“', rawSpan(ev.note, 'wiki'), '”']));   /* 위키백과 요약 그대로 */
        recallSubs(trip, ev).forEach(function (t) { frag.appendChild(h('span', { class: 'sub recall' }, withRaw(t.text, t.raw, t.by))); });
        break;
      }
      case 'return': {
        cls = 'c-teal'; expr = 'idle';   /* 11-15 (주인 C6 b): 코드가 쓴 줄은 평소 얼굴 (예전 calm) */
        var rr = !givenTrip(trip) && STR.returnReasons ? STR.returnReasons[ev.reason] || '' : '';   /* 11-15 (검증 V3 M1): 모델 · 사람 차례엔 코드가 지은 이유 꼬리를 안 붙인다 (모델은 열거값만 줬다 — 그걸 말로 바꾸면 모델이 한 말처럼 보인다) */
        frag.appendChild(document.createTextNode('돌아왔어' + (rr ? '. ' + rr : '')));
        if (trip.receipt && trip.receipt.souvenir) frag.appendChild(souvenirSub(trip.receipt.souvenir));
        break;
      }
      case 'remember': {
        cls = 'c-amber'; expr = 'idle';   /* 11-15 (주인 C6 b): 예전 curious */
        var rl = ev.line || (trip.poster && trip.poster.line) || '', rp = remPart(trip, ev.stopIdx);
        if (given && ev.line) frag.appendChild(rawSpan(rl, given));   /* 그들이 쓴 줄은 통째로 */
        else appendAll(frag, partRaw(rl, rp.part, rp.by));            /* 두뇌가 지은 줄: 그 속 정류장 이름(위키 제목 · 모델이 준 제목)만 */
        break;
      }
      case 'hang_poster': if (trip.poster) { frag.appendChild(document.createTextNode('벽에 붙였어 · ')); frag.appendChild(rawSpan(trip.poster.title || '', posterTitleRaw(trip))); } break;
      case 'wrap_up': {
        /* 반응도 줄도 없으면 마무리 행을 만들지 않는다 (코드가 반응을 지어내지 않는다). 모델·사람이 쓴 줄은 그대로. 반응은 단어만 (예전 이모지 머리는 뺐다) */
        var rx = reactionOf(trip, ev);
        if (!rx.word && !rx.line) return null;
        expr = reactFace(rx);   /* 11-15 (주인 C6 b): 예전 REACT_EXPR[r] || 'calm' — 데모 규칙 반응은 평소 얼굴 */
        if (rx.word) frag.appendChild(rawSpan(rx.word, rx.raw ? (given || 'model') : null));
        if (rx.line) { if (rx.word) frag.appendChild(document.createTextNode(' · ')); frag.appendChild(rawSpan(rx.line, rx.given ? given : null)); }
        break;
      }
      case 'stay_home':
        cls = 'c-amber'; expr = ((ev.activity === 'nap') || (trip.receipt && trip.receipt.activity && trip.receipt.activity.id === 'nap')) ? 'sleep' : 'idle';   /* 11-15 (주인 C6 b): 낮잠은 잠 (상태), 그 밖엔 평소 얼굴 (예전 calm) */
        frag.appendChild(ev.line ? rawSpan(ev.line, given) : document.createTextNode(givenTrip(trip) ? '…' : (STR.homeStay || '오늘은 집에 있을래.')));   /* 모델·사람이 줄 없이 집을 골랐으면 말 없이 (코드가 대신 말하지 않는다). 데모 줄은 world 의 homeStay — 11-14 (주인 O1 b): 예전 '오늘은 집에 있을래' (바람 말) */
        if (trip.receipt && trip.receipt.activity && trip.receipt.activity.detail) frag.appendChild(rawSpan(trip.receipt.activity.detail.split('\n')[0], given, 'sub'));   /* 모델·사람 차례의 뒷면 글은 그들이 쓴 것 (두뇌가 그것만 둔다) */
        frag.appendChild(h('span', { class: 'sub', text: '오늘은 집' + (homeLit(trip) ? '. 등불 +1' : '') }));
        break;
      case 'empty_turn': expr = 'idle'; frag.appendChild(document.createTextNode('…')); break;
      default: return null;
    }
    var row = logRow(LOG_LABEL[ev.type] || ev.type, frag, cls, false, expr);
    if (window.UIART) UIART.onRow(row, ev, trip);   /* UI 아트: 도구 라벨 아이콘 · 대화창 틀 (js/ui-art.js) */
    return row;
  }
  /* 포스터 제목 = 기억으로 고른 곳의 이름 → 그곳이 세계의 방이 아니면(위키 문서 · 모델이 준 곳) 남의 글 */
  function posterTitleRaw(trip) {
    if (trip && trip.by === 'legacy') return 'player';   /* 옛 기록(v1)에서 옮긴 제목: 플레이어의 옛 저장 그대로 (그때 무엇이 지었는지 모른다 — 고치지 않는다) */
    var r = trip && trip.receipt, s = r && r.stops && r.stops[r.rememberedIdx];
    return s ? stopRawBy(trip, s.nodeId, null) : rawBy(trip);
  }
  /* 기억한 정류장 (remember 이벤트의 stopIdx · 없으면 영수증의 rememberedIdx) → { part: 이름, by: 남의 글이면 누구 } */
  function remPart(trip, idx) {
    var r = trip && trip.receipt, i = typeof idx === 'number' && idx >= 0 ? idx : r ? r.rememberedIdx : -1, st = r && r.stops && i >= 0 ? r.stops[i] : null;
    return st ? { part: st.name || st.title || '', by: stopRawBy(trip, st.nodeId, null) } : { part: '', by: null };
  }
  /* 포스터 한 줄을 모델·사람이 직접 썼나: 그 줄을 실은 이벤트(remember · stay_home)에 그들이 준 줄이 있고 포스터 줄이 그것일 때만.
     안 썼으면 두뇌가 지은 줄(데모 문구 · 활동 목록의 말)이라 우리 글 — 그 안의 정류장 이름만 남의 글 */
  function lineBy(trip) {
    var by = rawBy(trip), p = trip && trip.poster; if (!by || !p) return null;
    return (trip.events || []).some(function (e) { return (e.type === 'remember' || e.type === 'stay_home') && typeof e.line === 'string' && e.line === p.line; }) ? by : null;
  }
  /* 재방문 기웃: "지난번 메모: '…'" · "지난번엔 비가 왔는데" — trip.recall(계획 때 고정)에서만. 없으면 말하지 않는다. → [{ text, raw(남의 글 부분), by }] */
  function recallSubs(trip, ev) {
    var tg = ev.target || {}, rc = trip && trip.recall && tg.id && trip.recall[tg.id];
    if (!rc) return [];
    var out = [];
    if (rc.note && rc.note !== ev.note) out.push({ text: typeof MEMO_STR.lastNote === 'function' ? MEMO_STR.lastNote(rc.note) : "지난번 메모: '" + rc.note + "'", raw: rc.note, by: noteAuthor(tg.id, rc.note) });
    if (rc.weather) {
      var same = trip.weather && trip.weather === rc.weather, tbl = same ? MEMO_STR.sameWeather : MEMO_STR.lastWeather;
      var w = tbl && tbl[rc.weather];
      if (w) out.push({ text: w, raw: null, by: null });
    }
    return out;
  }
  /* §17.3 귀가 요약 한 줄: 해당 없는 항목은 생략. 저장된 trip.summary 에서만 (옛 기록엔 없음) */
  function summaryText(trip) {
    var sm = trip && trip.summary; if (!sm) return '';
    var P = MEMO_STR.summaryParts || {}, parts = [];
    function f(fn, n, alt) { return typeof fn === 'function' ? fn(n) : alt; }
    if (sm.lantern) parts.push(P.lantern || '등불 +1');
    if (sm.rooms) parts.push(f(P.rooms, sm.rooms, '새 방 ' + sm.rooms + '곳'));
    if (sm.souvenir) parts.push(f(P.souvenir, sm.souvenir, '기념품 ' + sm.souvenir));
    if (sm.poster) parts.push(f(P.poster, sm.poster, '포스터 ' + sm.poster));
    if (sm.note) parts.push(f(P.note, sm.note, '쪽지 ' + sm.note));
    if (!parts.length) return '';
    return [MEMO_STR.summaryHead || '오늘 바뀐 것'].concat(parts).join(' · ');
  }
  function summaryRow(trip) { var t = summaryText(trip); if (!t) return null; var r = logRow('요약', t, 'c-mute summary', false); return r; }
  function ensureTodaySection() {
    var log = $('log'), today = log.querySelector('[data-day="' + todayKey() + '"]');
    if (!today) { var e = log.querySelector('.lempty'); if (e) e.remove(); today = h('div', { class: 'lday', 'data-day': todayKey() }); log.appendChild(today); }
    return today;
  }
  /* 자동 스크롤은 읽는 사람이 40px 넘게 위로 올려 두지 않았을 때만 (GF R13) */
  /* 우리가 굴리는 스크롤: logFrom → logTarget. 그 사이를 지나는 스크롤 사건은 우리 것 (바쁜 탭에서 부드러운 스크롤이 길어져도 '손으로 올렸다'로 보지 않게).
     부드러운 스크롤이 도중에 멈췄으면(장면이 바빠서 · 레이아웃이 바뀌어서) 조금 뒤 제자리로 바로 놓는다 */
  /* 우리 스크롤로 보는 건 '아직 가는 중' 일 때만: 길(logFrom..logTo) 위에서 목표 쪽으로만 움직이는 사건. 목표에 닿으면(±2px) 끝 (logTarget = -1) —
     그 뒤 위로 조금(한 행보다 덜) 올린 것도 읽는 사람의 손이다 (예전엔 지난 길 안이라 우리 것으로 보고 다음 행에서 끌어내렸다). 거꾸로 가는 사건도 손 */
  var logStick = true, progScrollUntil = 0, logGap = 0, logTarget = -1, logFrom = 0, logTo = 0, logSettle = 0, logLastY = 0;
  function scrollLog() {
    var log = $('log'); if (!log || !logStick) return;
    var smooth = !reduced() && !(burst.n > 0 && Date.now() - burst.at < 400);   /* 한꺼번에 쏟아질 땐 바로 */
    if (window.UIART && UIART.syncLog) UIART.syncLog();   /* 목소리 행의 대화창 틀(높이가 바뀐다)을 재기 전에 지금 붙인다 (원래는 다음 프레임) */
    var y0 = log.scrollTop; log.style.paddingBottom = '';   /* 지난번 아래 빈칸을 거두면 스크롤이 줄어든 끝으로 붙을 수 있다 → 그 자리도 '우리 길' */
    logLastY = log.scrollTop; logFrom = Math.min(y0, logLastY);
    var top = logTarget = logSnapTop(log);
    logFrom = Math.min(logFrom, top); logTo = Math.max(y0, log.scrollTop, top);
    progScrollUntil = smooth ? 0 : Date.now() + 80;   /* 바로 놓는 스크롤만 잠깐 (부드러운 스크롤은 아래 '가는 중' 규칙으로 가린다) */
    if (log.scrollTo) log.scrollTo({ top: top, behavior: smooth ? 'smooth' : 'auto' }); else log.scrollTop = top;
    clearTimeout(logSettle);
    /* 부드러운 스크롤이 도중에 멈췄으면 제자리로. 그사이 손으로 굴렸으면(logTarget = -1 · logStick false) 건드리지 않는다 */
    logSettle = setTimeout(function () {
      if (logStick && logTarget >= 0 && Math.abs(log.scrollTop - logTarget) > 2) { progScrollUntil = Date.now() + 80; logLastY = log.scrollTop; log.scrollTop = logTarget; }
      else logTarget = -1;
    }, smooth ? 1000 : 120);
  }
  /* 맨 아래(가장 새 행)로 굴릴 자리 — 단, 로그 위 가장자리가 행(특히 초상 대화창)을 가운데서 자르지 않게 (7물결 점검 c: 나가 있는 동안 지난 산책의 대화창이 위에서 반쯤 잘려 보였다).
     위 가장자리에 걸린 행이 있으면: 가장 새 행이 그대로 다 보이는 한 그 행 머리로 올린다. 그래도 안 되면 아래 빈칸을 그만큼 늘려 다음 행 머리에 맞춘다 (잘린 상자 대신 아래 여백).
     행 자리는 offsetTop (#log 가 기준 — 등장 애니메이션의 transform 과 상관없이). logGap = 맨 아래에서 올린 만큼 (손으로 굴렸는지 볼 때 같이 뺀다) */
  function logSnapTop(log) {
    if (FF.on) ffFix(log);   /* 11-24: 기본 글꼴의 글자 바닥을 재기 전에 (그린 뒤에 커지면 맞춘 자리가 어긋났다) */
    log.style.paddingBottom = '';
    var max = log.scrollHeight - log.clientHeight, view = log.clientHeight, GAP = 2;
    logGap = 0;
    if (max <= 0) return 0;
    var rows = log.querySelectorAll('.lrow'); if (!rows.length) return max;
    var newest = rows[rows.length - 1], nb = newest.offsetTop + newest.offsetHeight;
    for (var i = 0; i < rows.length; i++) {
      var t = rows[i].offsetTop, b = t + rows[i].offsetHeight;
      if (b <= max + 1) continue;          /* 창 위로 다 지나간 행 */
      if (t >= max - 1) return max;        /* 위 가장자리에 걸린 행 없음 */
      var up = Math.max(0, t - GAP);
      if (nb - up <= view || rows[i] === newest) { logGap = max - up; return up; }   /* 걸린 행 머리로 (가장 새 행이 화면보다 크면 그 머리부터) */
      var down = rows[i + 1].offsetTop - GAP, extra = Math.ceil(down - max);
      log.style.paddingBottom = (parseFloat(getComputedStyle(log).paddingBottom) || 0) + extra + 'px';
      return Math.min(down, log.scrollHeight - log.clientHeight);
    }
    return max;
  }
  function watchLogScroll() {
    var log = $('log'); if (!log) return;
    log.addEventListener('scroll', function () {
      var y = log.scrollTop;
      if (Date.now() < progScrollUntil) { if (logTarget >= 0 && Math.abs(y - logTarget) <= 2) logTarget = -1; logLastY = y; return; }   /* 우리가 바로 놓은 스크롤 */
      if (logTarget >= 0) {
        var dir = logTarget >= logLastY ? 1 : -1;
        if (y >= logFrom - 2 && y <= logTo + 2 && (y - logLastY) * dir >= -2) {   /* 아직 우리 스크롤이 목표 쪽으로 가는 중 (늦게 끝나는 부드러운 스크롤) */
          logLastY = y;
          if (Math.abs(y - logTarget) <= 2) logTarget = -1;   /* 닿았다 → 여기서부터는 손 */
          return;
        }
      }
      logTarget = -1;
      logStick = (log.scrollHeight - log.scrollTop - log.clientHeight) <= 40 + logGap;
    }, { passive: true });
  }
  var greetingRow = null;
  /* 한 날의 여행들 (+ 그 날의 미용실 물음) → 로그 행 (오늘 칸 · 앨범 일기 공용). 다시 그려도 같은 말 (저장된 기록에서만).
     물음 행 셋은 여행 차례 사이에 시각(at) 순으로 끼운다 (여행 순서는 그대로 — 물음은 산책 중엔 생기지 않는다). 연출 중인 물음은 지금 박자까지만 */
  function dayRows(list, asks, meals) {   /* 11-18: meals = 그날 먹은 식탁 기록 — 미용실 물음처럼 먹은 시각(ate.at) 순으로 끼운다 */
    var rows = [], q = (asks || []).map(function (a) { return { at: a.at, rows: function () { return salonRowsDOM(a); } }; })
      .concat((meals || []).map(function (m) { return { at: m.ate && m.ate.at, rows: function () { return mealRowsDOM(m); } }; }))
      .map(function (a, i) { return [a, i]; }).sort(function (x, y) {
        var p = typeof x[0].at === 'number' ? x[0].at : Infinity, r = typeof y[0].at === 'number' ? y[0].at : Infinity;
        return p !== r ? (p < r ? -1 : 1) : x[1] - y[1];
      }).map(function (x) { return x[0]; });
    function flush(before) { while (q.length && (before == null || (typeof q[0].at === 'number' && q[0].at < before))) q.shift().rows().forEach(function (r) { rows.push(r); }); }
    list.forEach(function (t) {
      if (typeof t.startedAt === 'number') flush(t.startedAt);
      if (t.by === 'legacy') { var lt = (t.poster && t.poster.title) || ''; rows.push(logRow('포스터', appendAll(document.createDocumentFragment(), [document.createTextNode('옛 기록에서 복원된 포스터 · ')].concat(partRaw(lt, lt, 'player'))), '', false)); return; }   /* 옛 제목은 옛 저장 그대로 */
      if (t.status !== 'done') return;
      (t.events || []).forEach(function (ev) { var r = eventRow(t, ev); if (r) rows.push(r); });
      if (!(t.events || []).length && t.poster) rows.push(logRow('포스터', t.poster.line || '', '', false));
      var sr = summaryRow(t); if (sr) rows.push(sr);
    });
    flush(null);   /* 마지막 차례 뒤 (또는 물음만 있는 날) */
    ctDayRows(list, asks, meals).forEach(function (r) { rows.push(r); });   /* 11-21 주말 콘테스트: 그날 나간 결과 한 줄 ([7-F]) */
    return rows;
  }
  /* 아래 '오늘의 산책' 은 오늘 칸만 (주인 11-07). 지난 날은 앨범 › 일기 (renderDiary). 자정이 지나면 checkDay 가 넘긴다 */
  var logDay = null;
  function renderLog() {
    var log = $('log'); if (!log) return;
    if (window.__logTrace) window.__logTrace.push(String(new Error().stack || '').split('\n').slice(2, 6).map(function (x) { return x.trim().replace(/\(.*\//, '('); }).join(' < '));   /* 12-11: 스모크 Z 진단 — 시험이 켤 때만, 누가 기록 줄을 다시 그렸나 */
    log.innerHTML = '';
    var today = todayKey();
    /* 다른 길(다른 탭 저장 · 산책이 끝날 때 밀린 다시 그리기 · 복구 · 불러오기)로 그리다 자정을 넘겼으면 인사 · 어제 메모부터 새 날로 — 안 그러면 logDay 만 넘어가
       checkDay 가 다시는 안 넘기고 어제 인사가 남는다. 1분 틱의 '방금 끝난 산책 2분' 기다림은 checkDay 쪽 그대로 */
    if (logDay && logDay !== today && S.octopus.name) setDayGreeting();
    logDay = today;
    var sec = h('div', { class: 'lday', 'data-day': today });
    greetRows().forEach(function (g) { sec.appendChild(g); });
    dayRows(tripsOn(today), asksOn(today), mealsOn(today)).forEach(function (r) { sec.appendChild(r); });   /* 11-18: 식탁 행도 (먹은 기록만 — 연출 중인 식사는 지금 박자까지) */   /* 미용실 물음 행도 (연출 중인 물음은 지금 박자까지 — 두 번 그리지 않는다) */
    var bn = backNoteRow(today); if (bn) sec.appendChild(bn);
    log.appendChild(sec);
    if (!log.querySelector('.lrow')) log.appendChild(h('div', { class: 'lempty', text: S.octopus.name ? "아직 아무 데도 안 갔어. '" + (STR.goButton || '산책 갈래?') + "'를 눌러 봐." : '문어 이름부터 지어 주자.' }));
    logStick = true; scrollLog();
  }
  /* 날이 바뀌었으면 (자정 · 날짜 훅) 오늘 칸을 새로: 인사 · 어제 메모를 다시 짓고 지난 날은 앨범 일기로. 다녀오는 중엔 기다린다.
     soon = 지금 넘겨도 된다 (새로 초대할 때). 아니면 (1분 틱) 방금 끝난 산책은 2분 동안 그대로 보이게 둔다 → 넘겼으면 true */
  function checkDay(soon) {
    if (busy || !logDay || todayKey() === logDay) return false;
    if (!soon) { var last = null; S.trips.forEach(function (t) { if (t.status === 'done' && (!last || (t.endedAt || 0) > (last.endedAt || 0))) last = t; }); if (last && Date.now() - Math.max(last.endedAt || 0, backAt) < 120000) return false; }   /* 11-24 (검토): 미룬 귀가 장면이 끝난 때 (backAt) 부터도 2분 — 방금 본 행이 바로 앨범으로 넘어가지 않게 */
    setDayGreeting(); renderLog(); renderAlbum(); renderShelf();
    renderBagChip();   /* 11-11 (검증 W1): 주가 바뀐 날이면 여기서 새 주로 (열어 둔 탭 — 안 받은 지난주 선물 넣기 · 꼬리표 점 다시) */
    /* 12-10 (주인 '다 들어가도록'): 새 날을 알아챈 그 자리에서 그날 선물까지 같은 저장에 넣는다 — 열어 둔 탭도 그날 처음 연 탭이 서는 수 (지난주 선물 12 · 2 + 그날 선물 3 · 1 = 조개 35 · 씨앗 4) 로
       바로 서고, 꼬리표가 32 로 한 번 그려졌다가 35 로 뛰는 찰나가 없다. dailyGift 는 그날 한 번만 주므로 여기서 불러도 두 번 들어가지 않고 (그 안의 checkDay(true) 는 위에서 logDay 가 오늘로 바뀌어 그대로 돌아온다),
       가려진 탭은 예전처럼 주지 않는다 (보이게 된 뒤 1분 틱 · 탭으로 돌아온 신호가 준다) */
    if (!greetT) giftWait = false;   /* 12-11: 부팅 2.5 s 기다림은 부팅한 날의 선물 몫 — 열어 둔 탭이 새 날을 알아챈 순간의 알림은 붙잡지 않는다 (예전: 부팅 직후 돌아오면 알림이 늦게 · 가려진 뒤에 떴다, 스모크 Q §10) */
    if (!document.hidden) dailyGift();
    return true;
  }
  /* 인사 초상 (이름을 지은 직후의 자기소개 — 깨어 있다): 평소 얼굴 (11-15 주인 C6 b: 예전 웃는 얼굴 — 코드가 쓴 인사에 기쁨 얼굴을 붙이지 않는다. 반쯤 감은 calm 은 화난 '-_-^' 로 읽힌다) */
  function setGreeting(text, expr) { greetingRow = logRow('인사', text, 'c-amber', true, expr || 'idle'); }
  var memoRow = null;
  function greetRows() { return [greetingRow, memoRow].filter(Boolean); }
  /* 오늘 칸 머리의 인사 + 어제 메모를 지금 S 의 문어로 다시 (부팅 · 기록 불러오기 · 초기화). 이름이 없으면 둘 다 없음 */
  function setDayGreeting() {
    greetingRow = memoRow = null;
    if (!S.octopus.name) return;
    var t = lastRestTrip(), asleep = S.octopus.state === 'sleep' && !(rest || (oct.state !== 'sleep' && t && awakeByClock(t)));   /* 깨어 있는 틈이면 '…는 다락방에 있어' */
    /* 집 목소리 줄 (문어 초상 없음): '좋은 아침. 뚜루는 다락방에 있어.' / '… 뚜루는 아직 자고 있어.' — 문어가 자기 이름을 부르는 꼴이 되지 않게 (DIALOGUE_UI §3 표) */
    var hello = greetingByHour(new Date().getHours());
    greetingRow = logRow('오늘', typeof STR.dayGreeting === 'function' ? STR.dayGreeting(hello, S.octopus.name, asleep) : hello + '. ' + S.octopus.name + (asleep ? '은 아직 자고 있어.' : '은 다락방에 있어.'), '', true, null);
    setMemoGreeting();
  }
  /* §17.1 새 날의 첫 인사 = 마지막 산책이 남긴 memo.tomorrow 그대로 (다시 짓지 않는다). 오늘 산책이 아직 없을 때만. 메모 없는 옛 기록이면 말하지 않는다 */
  function setMemoGreeting() {
    memoRow = null;
    var today = todayKey(), last = null;
    if (tripsOn(today).length) return;
    S.trips.forEach(function (t) { if (t.status === 'done' && t.by !== 'legacy') last = t; });
    if (!last || !(last.date < today)) return;
    var text = last.memo && typeof last.memo.tomorrow === 'string' && last.memo.tomorrow ? last.memo.tomorrow : null, by = rawBy(last);
    /* memo.tomorrow 가 없으면 그 차례가 남긴 호기심 메모(내려놓지 않은 것)를 그대로 (모델이 wrap_up.note 만 쓴 경우) — 없으면 말하지 않는다 */
    if (!text) { var cn = S.curiosityNotes.filter(function (x) { return x.session === last.id && x.status === 'active'; })[0]; if (cn) { text = clip(cn.text, NOTE_SHOW); by = NOTE_RAW[cn.by] || by; } }
    if (!text) return;
    memoRow = logRow(last.date === keyAdd(today, -1) ? '어제 메모' : '지난 메모', rawSpan(text, by), 'c-amber memo', true, 'idle');   /* 모델·사람이 쓴 메모는 그대로 (data-raw) */
  }

  /* ───────────────────────── posters (§6) ───────────────────────── */
  var PAPER = [['#f3ead6', '#e6d9bd'], ['#e9ecdc', '#d7dcc3'], ['#f0e2e4', '#dfc9cd']];
  var NOTE_PAPER = [['#fbf3c9', '#eadf9e'], ['#dfeee2', '#c3d9c8'], ['#eae4f3', '#d2c8e3']];
  function tripOrdinal(trip) {
    if (trip.kind !== 'out') return null;
    var n = 0;
    for (var i = 0; i < S.trips.length; i++) { if (S.trips[i].kind === 'out') n++; if (S.trips[i] === trip) break; }
    return n;
  }
  /* 한글 한 줄 → 최대 3줄. 공백 우선, 없으면 글자 단위. 마지막 줄만 … */
  function wrapLine(text, maxChars, maxLines) {
    text = String(text || '').trim(); if (!text) return [];
    maxLines = maxLines || 3;
    var out = [], rest = text;
    while (rest.length && out.length < maxLines) {
      if (rest.length <= maxChars || out.length === maxLines - 1) {
        out.push(rest.length > maxChars ? rest.slice(0, maxChars - 1) + '…' : rest); rest = ''; break;
      }
      var cut = rest.lastIndexOf(' ', maxChars);
      if (cut < maxChars * 0.4) cut = maxChars;
      out.push(rest.slice(0, cut).trim()); rest = rest.slice(cut).trim();
    }
    return out;
  }
  function sceneGradient(scene, seed, id) {
    var hue = (hash(scene + '|' + seed) % 360), hue2 = (hue + 28) % 360;
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(' + hue + ',30%,42%)"/><stop offset="1" stop-color="hsl(' + hue2 + ',26%,28%)"/></linearGradient>';
  }
  function sceneShapes(seed, x, y, w, hgt) {
    var r = mkRng(seed >>> 0), s = '';
    for (var i = 0; i < 3; i++) {
      var cx = x + r() * w, cy = y + hgt * (0.35 + r() * 0.5), rr = w * (0.08 + r() * 0.18);
      s += i % 2 ? '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + rr.toFixed(1) + '" fill="#fff" opacity=".12"/>'
                 : '<rect x="' + (cx - rr).toFixed(1) + '" y="' + (cy - rr * .4).toFixed(1) + '" width="' + (rr * 2).toFixed(1) + '" height="' + (rr * .8).toFixed(1) + '" fill="#000" opacity=".14"/>';
    }
    return s;
  }
  function scenePath(scene) { return assetPath('scene.' + (scene || 'home')) || ('assets/scenes/' + encodeURIComponent(scene || 'home') + '.svg'); }
  /* 앞면 SVG. 저장된 데이터만 사용. opts: { mini, inlineScene, inlineThumb } (export 때 data URI 로 치환) */
  function posterSVG(trip, w, hgt, opts) {
    opts = opts || {}; w = w || 300; hgt = hgt || Math.round(w * 4 / 3);
    var p = trip.poster || {}, note = p.type === 'note', uid = 'p' + (trip.seed >>> 0).toString(36) + (opts.mini ? 'm' : '') + w;
    var pal = (note ? NOTE_PAPER : PAPER)[clamp(p.paper | 0, 0, 2)];
    var m = w * 0.06, sx = m, sy = m * 1.3, sw = w - m * 2, sh = hgt * (note ? 0.42 : 0.56);
    var s = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ' + w + ' ' + hgt + '" width="' + w + '" height="' + hgt + '">';
    s += '<defs>' + sceneGradient(p.scene || 'home', trip.seed, uid) + '<clipPath id="' + uid + 'c"><rect x="' + sx + '" y="' + sy + '" width="' + sw + '" height="' + sh + '" rx="' + (w * 0.02) + '"/></clipPath>';
    s += '<clipPath id="' + uid + 't"><rect x="' + (sx + sw * 0.08) + '" y="' + (sy + sh * 0.12) + '" width="' + (sw * 0.5) + '" height="' + (sh * 0.62) + '" rx="' + (w * 0.03) + '"/></clipPath></defs>';
    s += '<rect width="' + w + '" height="' + hgt + '" rx="' + Math.max(1, w * 0.01) + '" fill="' + pal[0] + '"/>';
    s += '<rect x="0.5" y="0.5" width="' + (w - 1) + '" height="' + (hgt - 1) + '" rx="' + Math.max(1, w * 0.01) + '" fill="none" stroke="' + pal[1] + '"/>';
    /* 장면 */
    /* 주제의 픽셀 배경 (js/poster-art.js, data URI) — 있으면 임시 벡터 장면 대신. 작은 포스터(mini: 벽 · 들고 오는 · 날아가는)에도 넣는다 (부드럽게 줄여서) */
    var bg = (window.POSTER_ART && POSTER_ART.sceneSvg) ? POSTER_ART.sceneSvg(p.scene || 'home', sx, sy, sw, sh, !!opts.mini) : '';
    s += '<g clip-path="url(#' + uid + 'c)"><rect x="' + sx + '" y="' + sy + '" width="' + sw + '" height="' + sh + '" fill="url(#' + uid + ')"/>' + (bg || sceneShapes(trip.seed, sx, sy, sw, sh));
    var sceneHref = bg ? null : opts.inlineScene || (opts.noExternal ? null : scenePath(p.scene));
    if (sceneHref) s += '<image href="' + esc(sceneHref) + '" x="' + sx + '" y="' + sy + '" width="' + sw + '" height="' + sh + '" preserveAspectRatio="xMidYMid slice"/>';
    /* 그 방의 픽셀 그림 (js/poster-art.js) — 있으면 위키 사진 대신 이것을 붙인다 (사진은 장면과 따로 놀았다, 주인 11-10). 출처·사진 출처는 일기에 그대로 */
    var art = (!opts.mini && window.POSTER_ART) ? (note ? POSTER_ART.svg(trip, sx + sw * 0.25, sy + sh * 0.08, sw * 0.5, sh * 0.84, W) : POSTER_ART.svg(trip, sx + sw * 0.08, sy + sh * 0.12, sw * 0.5, sh * 0.62, W)) : '';   /* 쪽지 = 그날 집 활동 그림 (가운데) */
    var miniArt = (opts.mini && window.POSTER_ART && POSTER_ART.miniSvg) ? POSTER_ART.miniSvg(trip, sx, sy, sw, sh, W) : '';   /* 작은 포스터: 그 방 그림을 장면 가운데에 (벽에서 포스터끼리 구분되게) */
    if (art || miniArt) s += art || miniArt;
    else if (!opts.mini && p.thumb && p.thumb.url && S.settings.thumbs !== false && !note) {
      var th = opts.inlineThumb || (opts.noExternal ? null : p.thumb.url);
      if (th) s += '<g clip-path="url(#' + uid + 't)"><image href="' + esc(th) + '" x="' + (sx + sw * 0.08) + '" y="' + (sy + sh * 0.12) + '" width="' + (sw * 0.5) + '" height="' + (sh * 0.62) + '" preserveAspectRatio="xMidYMid slice"/></g>';
    }
    s += '</g>';
    if (!art && !opts.mini && p.thumb && p.thumb.url && S.settings.thumbs !== false && !note) s += '<text x="' + (sx + 2) + '" y="' + (sy + sh - 3) + '" font-size="' + (w * 0.028) + '" fill="#fff" opacity=".75" font-family="Noto Sans KR, sans-serif">사진: 위키미디어 공용</text>';
    /* 스티커 하나 = 픽셀 아이콘 (예전 이모지 글자 대신 — 주인 11-07): 외출은 기억한 곳의 코너 그림, 집에 있던 날 쪽지는 집, 복원된 옛 포스터는 포스터 그림.
       주소는 iconSrc (단일 파일 번들 = data URI). 16px 원본을 정수 배(16·32·64…)로, 픽셀 그대로. 자리·기울기는 예전 그대로 (stickerPos).
       밖의 파일을 못 읽는 그림(벽 텍스처 · 날아가는 포스터 · PNG 저장)은 data URI 일 때만 (opts.inlineSticker 로 넘겨받거나 번들) */
    var pos = p.stickerPos || { x: 70, y: 28, rot: 0 };
    var stx = sx + sw * (pos.x / 100), sty = sy + sh * (pos.y / 100), want = w * (note ? 0.18 : 0.2), ss = want >= 12 ? 16 * Math.max(1, Math.round(want / 16)) : want >= 6 ? 8 : want;   /* 정수 배 (작은 벽 텍스처는 8px = 반) */
    /* 방 그림(art)이 붙은 포스터: 주제 스티커가 그림과 겹치고 기울어 계단이 졌다 (주인 11-10) → 오른쪽 가장자리 세로 띠에만 놓고 (그림 칸 밖),
       반 크기 정수 배 (300px 포스터 = 32px) · 기울기 0 (픽셀 그대로). 높이는 저장된 stickerPos.y 그대로라 포스터마다 다르다. 저장 데이터는 안 바꾼다 */
    if (art) { ss = 16 * Math.max(1, Math.round(w * 0.107 / 16)); stx = sx + sw * ((81 + (Math.abs(pos.x | 0) % 7)) / 100); sty = sy + sh * (Math.max(14, Math.min(84, pos.y)) / 100); pos = { x: pos.x, y: pos.y, rot: 0 }; }
    /* 11-21 (주인: "지금은 너무 작아서 안 보여"): 스티커를 키운다 — 앨범 카드 32 CSS px · 크게 보기 앞면 · 저장 그림은 1.5배 (posterStickerSize). 제 칸 안에만: 방 그림이 있으면 그 오른쪽 띠, 없으면 장면 칸 —
       안 들어가면 들어가는 크기까지만 (좁은 쪽지 카드의 띠는 18px 라 예전 크기 그대로). 작은 포스터 (벽 · 들고 오는) 는 그대로 */
    var ss0 = ss, sdpr = window.devicePixelRatio || 1, sstep = opts.card ? 16 / sdpr : 16; ss = posterStickerSize(ss, opts);
    if (ss !== ss0) {
      var sx0 = art ? sx + sw * (note ? 0.75 : 0.58) : sx, sx1 = sx + sw;
      while (ss > ss0 && (ss > sx1 - sx0 || ss > sh)) ss -= sstep;
      if (ss <= ss0) ss = ss0;
      else {
        stx = clamp(stx, sx0 + ss / 2, sx1 - ss / 2); sty = clamp(sty, sy + ss / 2, sy + sh - ss / 2);
        if (opts.card && !pos.rot) { stx = Math.round((stx - ss / 2) * sdpr) / sdpr + ss / 2; sty = Math.round((sty - ss / 2) * sdpr) / sdpr + ss / 2; }   /* 카드는 1단위 = 1 CSS px → 기기 px 격자에 */
      }
    }
    var stHref = opts.inlineSticker || stickerSrc(trip);
    if (stHref && !/^data:/.test(stHref) && window.UIART && UIART.iconBad && UIART.iconBad(stHref)) stHref = null;   /* 한 번 안 온 그림은 넣지 않는다 (깨진 그림 표시 대신 스티커 없이) */
    if (miniArt) stHref = null;   /* 작은 포스터에 방 그림이 있으면 주제 스티커는 뺀다 (둘이 겹쳐 뭉개진다) */
    if (stHref && (!opts.noExternal || /^data:/.test(stHref))) {
      /* 기울기는 <image> 에 (바깥 g.stk 는 새 카드 등장 애니메이션 scale/fade 가 transform 을 덮어쓴다 — 거기 두면 기울기 · 자리가 풀린다) */
      s += '<g class="stk"><image href="' + esc(stHref) + '" x="' + +(stx - ss / 2).toFixed(3) + '" y="' + +(sty - ss / 2).toFixed(3) + '" width="' + +ss.toFixed(3) + '" height="' + +ss.toFixed(3) + '" data-cx="' + +stx.toFixed(3) + '" data-cy="' + +sty.toFixed(3) + '" data-ss="' + +ss.toFixed(3) + '" transform="rotate(' + (pos.rot || 0) + ' ' + +stx.toFixed(3) + ' ' + +sty.toFixed(3) + ')" image-rendering="optimizeSpeed" style="image-rendering:pixelated"/></g>';
    }
    if (opts.mini) {
      s += '<rect x="' + sx + '" y="' + (sy + sh + hgt * 0.08) + '" width="' + (sw * 0.8) + '" height="' + (hgt * 0.05) + '" fill="#5f5849" opacity=".5"/>';
      s += '<rect x="' + sx + '" y="' + (sy + sh + hgt * 0.17) + '" width="' + (sw * 0.55) + '" height="' + (hgt * 0.05) + '" fill="#5f5849" opacity=".5"/></svg>';
      return s;
    }
    /* 11-15 (주인 답 a): opts.noText = 한 줄 · 날짜 글을 그리지 않는다 (크게 보기 앞면 · 앨범 작은 카드 — 아래 큰 글이 원문 그대로 있어 같은 줄이 두 번 나왔고, 작은 카드 글은 못 읽을 만큼 작았다). 자리 계산은 그대로라 들른 곳 줄은 같은 자리. 저장 PNG · 벽 포스터는 글 그대로 */
    /* 한 줄 (Noto Serif KR 600, ≤2줄) — 픽셀 테마에서도 세리프: 카드 크기에 따라 w×0.058 로 비례하는 글자라 픽셀 글꼴은 정수 배가 안 된다 (손글씨 느낌 유지) */
    var lf = w * (note ? 0.062 : 0.058), lines = wrapLine(p.line || '', Math.floor(sw / (lf * 0.95)), 3);
    if (lines.length === 3) { lf *= 0.9; lines = wrapLine(p.line || '', Math.floor(sw / (lf * 0.95)), 3); }
    var ly = sy + sh + lf * 1.6;
    /* 모델·사람이 쓴 한 줄은 줄째 그대로 · 두뇌가 지은 줄은 그 속 정류장 이름(위키 제목 · 모델이 준 제목)만 <tspan data-raw> */
    var lb = lineBy(trip), rp = lb ? { part: '', by: null } : remPart(trip), lineRaw = lb ? ' data-raw="' + lb + '"' : '', lineH = svgLinesH(p.line || '', lines, rp.part, rp.by);
    if (!opts.noText) lines.forEach(function (ln, i) { s += '<text x="' + (w / 2) + '" y="' + (ly + i * lf * 1.5).toFixed(1) + '" text-anchor="middle" font-family="Noto Serif KR, serif" font-weight="600" font-size="' + lf.toFixed(1) + '" fill="#2a2620"' + lineRaw + '>' + (lb ? esc(ln) : lineH[i]) + '</text>'; });
    /* 들른 곳 줄: 한 줄 글과 날짜 사이 빈 곳에 그날 들른 정류장 그림을 순서대로 (일기의 정류장 그대로, js/poster-art.js) */
    if (window.POSTER_ART && POSTER_ART.trailSvg) { var tTop = ly + Math.max(0, lines.length - 1) * lf * 1.5 + lf * 0.4, tBot = hgt - m * 1.1 - w * 0.04;
      if (opts.noText) { var hb = tBot - tTop; tTop = Math.max(sy + sh, (sy + sh + hgt - m - hb) / 2); tBot = tTop + hb; }   /* 11-15 (검증 U-6): 글을 뺀 앞면 · 앨범 카드 — 들른 곳 줄을 그림 밑 남은 칸 가운데로 (글 자리를 비워 둔 띠가 빠진 설명처럼 보였다). 줄 높이는 글 있을 때 그대로라 그림 크기 · 그림 자리는 예전과 같다 */
      s += POSTER_ART.trailSvg(trip, sx, tTop, sw, tBot - tTop); }
    /* 날짜 · N번째 */
    var ord = tripOrdinal(trip), meta = fmtDate(trip.date, true) + (ord ? ' · ' + ord + '번째 뽈뽈' : note ? ' · 오늘은 집' : '');
    if (!opts.noText) s += '<text x="' + (w / 2) + '" y="' + (hgt - m * 1.1).toFixed(1) + '" text-anchor="middle" font-family="Noto Sans KR, sans-serif" font-size="' + (w * 0.036).toFixed(1) + '" fill="#5f5849">' + esc(meta) + '</text>';
    /* 테이프 / 핀 */
    if (S.room.lantern >= 5) s += '<circle cx="' + (w / 2) + '" cy="' + (m * 0.7) + '" r="' + (w * 0.022) + '" fill="#b8402c"/><circle cx="' + (w / 2 - w * 0.006) + '" cy="' + (m * 0.7 - w * 0.006) + '" r="' + (w * 0.008) + '" fill="#fff" opacity=".7"/>';
    else s += '<rect x="' + (w / 2 - w * 0.09) + '" y="' + (-m * 0.1) + '" width="' + (w * 0.18) + '" height="' + (m * 0.75) + '" fill="#fff" opacity=".45" transform="rotate(-4 ' + (w / 2) + ' ' + (m * 0.3) + ')"/>';
    s += '</svg>';
    return s;
  }
  /* wrapLine 이 나눈 줄마다: 원문 속 그 줄의 자리를 찾아 남의 글 조각(part 가 나오는 곳 — 줄을 넘어가면 줄마다 그 조각)만 <tspan data-raw>. 못 찾는 줄은 글자 그대로 */
  function svgLinesH(full, lines, part, by) {
    var runs = [], cur = 0, i;
    if (by && part) { i = full.indexOf(part); while (i >= 0) { runs.push([i, i + part.length]); i = full.indexOf(part, i + part.length); } }
    return lines.map(function (ln) {
      if (!runs.length) return esc(ln);
      var body = ln, ell = '', at = full.indexOf(body, cur);
      if (at < 0 && ln.slice(-1) === '…') { body = ln.slice(0, -1); ell = '…'; at = full.indexOf(body, cur); }   /* 마지막 줄을 줄였으면 */
      if (at < 0) return esc(ln);
      cur = at + body.length;
      var out = '', q = 0;
      runs.forEach(function (r) { var a = Math.max(r[0], at) - at, b = Math.min(r[1], at + body.length) - at; if (b <= a) return; out += esc(body.slice(q, a)) + '<tspan data-raw="' + by + '">' + esc(body.slice(a, b)) + '</tspan>'; q = b; });
      return out + esc(body.slice(q)) + ell;
    });
  }
  /* 포스터 스티커 그림 주소: 외출 = 스티커 방(없으면 기억한 곳)의 코너, 집에 있던 날 쪽지 = 집, 옛 기록에서 복원 = 포스터 */
  function stickerIcon(trip) {
    var p = trip.poster || {};
    if (trip.by === 'legacy') return 'log/poster';
    if (p.type === 'note') return 'memory/home';
    var nd = p.sticker && nodeOf(p.sticker), r = trip.receipt, rem = r && r.stops && r.stops[r.rememberedIdx];
    return 'memory/' + (CORNER_ICONS[nd && nd.corner] ? nd.corner : CORNER_ICONS[rem && rem.corner] ? rem.corner : 'wild');
  }
  function stickerSrc(trip) { var k = stickerIcon(trip); return STICKER_DATA[k] || (STICKER_BAD[k] ? null : window.UIART && UIART.iconSrc ? UIART.iconSrc(k) : null); }
  /* 스티커 그림을 data URI 로 미리 받아 둔다 (http(s) 에서만 — file:// 은 fetch 가 막히고, 단일 파일 번들은 이미 data URI).
     그림으로 굽는 SVG(3D 벽 텍스처 · 날아가는 포스터)는 밖의 파일을 못 읽어서. 받으면 벽 텍스처를 한 번 다시 굽는다 (boot) */
  var STICKER_KEYS = ['hands', 'sea', 'sky', 'signs', 'numbers', 'sounds', 'home', 'mind', 'wild'].map(function (c) { return 'memory/' + c; }).concat(['log/poster']), STICKER_DATA = {}, STICKER_BAD = {}, stickerWarm = null;
  function warmStickers() {
    if (stickerWarm) return stickerWarm;
    if (!window.UIART || !UIART.iconSrc || !/^https?:$/.test(location.protocol) || typeof fetch !== 'function') return (stickerWarm = Promise.resolve(false));
    stickerWarm = Promise.all(STICKER_KEYS.map(function (k) {
      var src = UIART.iconSrc(k); if (/^data:/.test(src)) return null;
      return fetchAsDataURL(src).then(function (d) { STICKER_DATA[k] = d; }, function () { STICKER_BAD[k] = 1; });   /* 못 받으면 그 스티커는 어디에도 넣지 않는다 (깨진 그림 표시 대신 스티커 없이) */
    })).then(function () { return Object.keys(STICKER_DATA).length > 0; });
    return stickerWarm;
  }
  /* 공유용 한 줄 (CG R14 · 스포일러 없음 · 힌트 · URL · 제목 없음 — 이모지 사슬은 뺐다, 주인 11-07): 들른 곳은 이름이 아니라 그곳의 갈래 낱말만.
     `뽈뽈 #3 · 비 오는 날 · 손 · 바다 · 들판 · 밖` (방 = 코너 낱말, 위키 · 모르는 곳 = 들판, 바깥 주소 = 밖). 날씨는 '… 날' 로 (방 '비' 와 헷갈리지 않게). 집에 있던 날 `뽈뽈 · 오늘은 집` */
  var WX_WORD = { rain: '비 오는 날', drizzle: '가랑비 오는 날', clear: '맑은 날', snow: '눈 오는 날' };
  var CORNER_WORD = { hands: '손', sea: '바다', sky: '하늘', signs: '기호', numbers: '수', sounds: '소리', home: '집', mind: '생각', wild: '서가' };
  function shareLine(trip) {
    if (trip.kind === 'home') return '뽈뽈 · 오늘은 집';
    var ord = tripOrdinal(trip), stops = (trip.receipt && trip.receipt.stops) || [];
    var words = stops.map(function (s) { return s.nodeId === 'door_out' ? '밖' : CORNER_WORD[s.corner] || '서가'; })
      .filter(function (w, i, a) { return i === 0 || w !== a[i - 1]; });   /* 같은 갈래가 잇달아 오면 한 번만 ('손 · 손' 이 틀린 것처럼 읽혀서) */
    return ['뽈뽈 #' + (ord || '?'), WX_WORD[weatherFor(S.room.lantern)] || WX_WORD.rain].concat(words).join(' · ');
  }
  function shareHTML(trip) {
    var line = shareLine(trip);
    return '<div class="share"><code>' + esc(line) + '</code><button type="button" class="copy pressable" data-share="' + esc(line) + '" aria-label="한 줄 복사">복사</button></div>';
  }
  function copyText(text) {
    var done = function () { toast('복사했어'); }, fail = function () { toast('복사가 안 됐어. 길게 눌러 골라 줘'); };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text) ? done() : fail(); });
    legacyCopy(text) ? done() : fail(); return Promise.resolve();
  }
  function legacyCopy(text) {
    try { var ta = h('textarea', { 'aria-hidden': 'true' }); ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand && document.execCommand('copy'); ta.remove(); return !!ok; } catch (e) { return false; }
  }
  /* 읽기 상태 수 한 줄: 낱말과 수 사이는 줄바꿈 없는 칸 (320px 에서 '못' / '읽음 0' 으로 갈라지지 않게) */
  function countsLine(c) {
    function kv(k, n) { return k.replace(/ /g, '\u00a0') + '\u00a0' + n; }
    var out = [kv('읽음', c.read | 0)];   /* '읽음' 은 0 이어도 늘 (못 읽은 날을 숨기지 않게) · 나머지는 있을 때만 — 글을 줄이고 320px 에서 한 줄에 */
    [['책장', c.builtin], ['모의', c.simulated], ['못 읽음', c.failed], ['앉아만', c.none]].forEach(function (p) { if (p[1] | 0) out.push(kv(p[0], p[1] | 0)); });
    return out.join(' · ');
  }
  /* 그림 + 낱말은 한 덩이 (320px 에서 그림만 줄 끝에 남지 않게): 짧은 말(기념품 이름 · 상태 낱말)은 ua-iw(줄바꿈 없음), 길 수 있는 말(정류장 이름)은 ua-iwb(덩이째 다음 줄로, 그래도 길면 안에서) */
  function iwH(iconHTML, textHTML, long) { return iconHTML ? '<span class="' + (long ? 'ua-iwb' : 'ua-iw') + '">' + iconHTML + textHTML + '</span>' : textHTML; }
  /* 열람 기록 3~5줄 (§15.1) — 픽셀 게임 아이템 설명처럼. 강조는 색만: 기억 장소 .kw(--accent), 처음 온 곳 .first(--teal) */
  function inspectHTML(trip) {
    var r = trip.receipt, p = trip.poster || {}, lines = [], given = rawBy(trip), lb = lineBy(trip), rp = lb ? null : remPart(trip);
    var lead = '<p class="lead"' + (lb ? ' data-raw="' + lb + '"' : '') + '>' + (lb ? esc(p.line || '') : partRawH(p.line || '', rp.part, rp.by)) + '</p>';   /* 모델·사람이 쓴 한 줄은 그대로 · 두뇌가 지은 줄은 그 속 정류장 이름만 */
    if (trip.by === 'legacy') return lead + '<p class="meta">옛 기록에서 복원된 포스터야. 들른 곳 기록은 남아 있지 않아.</p>';
    if (trip.kind === 'home') {
      var act = (r && r.activity) || {};
      var hi = icoH('log/home', 'ua-log');
      lines.push('<p class="meta' + (hi ? ' ua-ico-line' : '') + '">' + hi + '오늘은 집' + (homeLit(trip) ? ' · 등불 +1' : '') + '</p>');
      if (act.detail || p.detail) lines.push('<p' + (given ? ' data-raw="' + given + '"' : '') + '>' + esc((act.detail || p.detail || '').split('\n')[0]) + '</p>');   /* 모델·사람 차례의 뒷면 글은 그들이 쓴 것 */
      lines.push(reactionSayHTML(trip));
      return lead + lines.join('');
    }
    var stops = (r && r.stops) || [], remIdx = r && r.rememberedIdx >= 0 ? r.rememberedIdx : -1;
    if (stops.length) {
      /* 들른 곳: [코너 그림]이름 · [코너 그림]이름 … (예전 이모지 · ✕ · → 는 뺐다). 못 읽음 · 모의는 이름 뒤 상태 그림 + 짧은 낱말 (보이는 글자 — 그림만으로 두지 않는다).
         정류장마다 한 덩이(.stop): 시스템 테마는 글처럼 흐르고(사이 ' · '), 픽셀 테마는 32px 그림이라 한 줄에 하나씩 (사이 점 .sep 은 숨김 — 줄 끝에 '·' 만 남지 않게, css/ui-art.css) */
      var chain = stops.map(function (s, i) {
        var st = s.status || 'failed', cls = i === remIdx ? 'kw' : s.first ? 'first' : '';
        var name = stopIcoH(s) + rawH(s.name || s.title || '', stopRawBy(trip, s.nodeId, null));
        return '<span class="stop">' + (cls ? '<span class="' + cls + '">' + name + '</span>' : name) +
          (s.first && i !== remIdx ? '<span class="first-chip">처음</span>' : '') +
          (st === 'failed' || st === 'simulated' ? '<span class="miss">' + iwH(icoH('log/' + st, 'ua-status'), esc(MISS_WORD[st])) + '</span>' : '') + '</span>';
      });
      lines.push('<p class="ua-chain">들른 곳: ' + chain.join('<span class="sep"> · </span>') + '</p>');
    }
    var c = (r && r.counts) || {};
    lines.push('<p class="meta">' + countsLine(c) + '</p>');
    lines.push(reactionSayHTML(trip));
    var sv = r && r.souvenir && W && W.souvenirs && W.souvenirs[r.souvenir];
    if (sv || (r && r.souvenir)) { var si = sv ? icoH('souvenir/' + r.souvenir, 'ua-souv') : ''; lines.push('<p class="meta' + (si ? ' ua-ico-line' : '') + '">가져온 것: ' + iwH(si, esc(sv ? sv.name : r.souvenir)) + '</p>'); }
    return lead + lines.join('');
  }
  /* 반응 한 줄 (열람 기록) · 반응 칸 (일기): reactionOf 그대로. 반응도 줄도 없으면 빈 문자열 — 반응 자리를 비워 둔다 */
  function reactionSayHTML(trip) {
    var rx = reactionOf(trip); if (!rx.word && !rx.line) return '';
    var by = rx.line ? (rx.given ? rawBy(trip) : null) : (rx.raw ? (rawBy(trip) || 'model') : null);   /* 그들이 쓴 줄 · 네 가지 밖의 반응은 그대로 */
    return '<p class="say voice"' + (by ? ' data-raw="' + by + '"' : '') + '>' + esc(rx.line || rx.word) + '</p>';
  }
  function reactionKV(trip, withLine) {
    var rx = reactionOf(trip), out = '';
    var rb = rx.raw ? (rawBy(trip) || 'model') : null, lb = rx.given ? rawBy(trip) : null;   /* 네 가지 밖의 반응(원문은 title) · 그들이 쓴 줄은 그대로 */
    if (rx.word) out += '<div class="kv"><span>반응</span><b' + (rb ? ' data-raw="' + rb + '"' : '') + (rx.raw && rx.word !== rx.raw ? ' title="' + esc(rx.raw) + '"' : '') + '>' + esc(rx.word) + '</b></div>';
    if (withLine && rx.line) out += '<p class="dim"' + (lb ? ' data-raw="' + lb + '"' : '') + '>' + esc(rx.line) + '</p>';
    return out;
  }
  /* 뒷면 영수증 HTML (§6.2) — 링크 클릭 가능. 출처 링크는 위키백과(한국어) 주소일 때만 (두뇌도 거르지만 옛 기록·불러온 기록까지) */
  var WIKI_SRC = /^https:\/\/(ko|en|ja|de|fr|es|it|pt|id|hi)\.wikipedia\.org\//;   /* 방의 언어 · 먼 바다 문 (MCP: mcp/i18n.js LANGS 와 같게) */
  function receiptHTML(trip) {
    var r = trip.receipt, p = trip.poster || {}, out = '<div class="receipt">';
    out += '<h3>일기' + (trip.date ? ' · ' + esc(fmtDate(trip.date, true)) : '') + '</h3>';   /* 화면 말은 '일기' (코드 이름 receipt* 는 그대로). 여행 id 는 보이지 않는다 */
    if (trip.by === 'legacy') {
      out += '<p>옛 기록에서 복원된 포스터야. 들른 곳 기록은 남아 있지 않아.</p><div class="hr"></div><p class="by">고른 이: ' + BY_LABEL.legacy + '</p></div>';
      return out;
    }
    if (trip.kind === 'home') {
      var act = (r && r.activity) || {};
      out += '<p class="big-line"' + (lineBy(trip) ? ' data-raw="' + lineBy(trip) + '"' : '') + '>' + esc(p.line || act.line || '') + '</p>';   /* 그들이 쓴 줄일 때만 (고른 활동의 말은 활동 목록 글) */
      out += '<p>오늘은 집' + (homeLit(trip) ? '. 등불 +1' : '') + '</p>';
      if (act.detail) out += '<p' + (rawBy(trip) ? ' data-raw="' + rawBy(trip) + '"' : '') + '>' + esc(act.detail).replace(/\n/g, '<br>') + '</p>';   /* 모델·사람 차례의 뒷면 글은 그들이 쓴 것 */
      if (act.by === 'fallback') out += '<p class="dim">고른 활동은 이 방에서 못 해서 빼고 적었어</p>';   /* 두뇌가 바꾼 것 (MODEL_VOICE §2) */
      out += '<div class="hr"></div>';
      out += reactionKV(trip, givenTrip(trip));   /* 집: 데모 규칙의 줄은 위 열람 기록에만 (예전 그대로), 모델·사람이 쓴 줄은 여기에도 */
      out += shareHTML(trip);
      out += '<p class="by">고른 이: ' + esc(BY_LABEL[trip.by] || trip.by) + '</p></div>';
      return out;
    }
    var hint = trip.hint || {};
    if (hint.raw && hintShown(trip)) out += '<div class="kv"><span>힌트</span><b>' + rawH(hint.raw, rawBy(trip) || 'player') + ' · ' + esc(FOLLOW_LABEL[hint.followed] || hint.followed || '') + '</b></div><div class="hr"></div>';   /* 힌트가 없으면 줄째 뺀다 (플레이어 산책은 늘 빈 힌트, 결정 18) */
    if (r && r.stops) r.stops.forEach(function (s, i) {
      var st = s.status || 'failed';
      var sti = icoH('log/' + (STATUS_LABEL[st] ? st : 'failed'), 'ua-status');   /* 코너 그림 + 이름 + [상태 그림] 상태 단어 (예전 이모지는 뺐다) */
      out += '<div class="row"><span class="n">' + (i + 1) + '</span><span>' + iwH(stopIcoH(s), rawH(s.name || s.title || '', stopRawBy(trip, s.nodeId, null)), true) +
        ' <span class="st' + (sti ? ' ua-st' : '') + '">' + iwH(sti, esc((st === 'builtin' && s.book) ? (s.book.card ? '서가 카드' : '책장의 책') : (STATUS_LABEL[st] || st)) + (s.ms ? '\u00a0·\u00a0' + secs(s.ms) : '')) + '</span>' + (s.first ? ' <span class="first-tag">처음 온 곳</span>' : '');   /* 처음 온 곳은 점 없이 따로 — 줄이 바뀌어도 '·' 가 줄 끝·줄 앞에 홀로 남지 않게 */
      if (s.bridge) out += '<span class="bridge">' + esc(s.bridge) + '</span>';
      /* 모델·사람이 쓴 메모(noteBy)는 따옴표 없이, 누가 썼는지 붙여서 — 따옴표는 위키백과 요약에만 (모델 말이 인용문처럼 보이지 않게, MODEL_VOICE) */
      var wikiSrc = st === 'read' && s.source && WIKI_SRC.test(s.source.url || '');
      if (s.note && s.noteBy) out += '<span class="note">' + rawH(s.note, s.noteBy === 'model' ? 'model' : 'human') + ' <span class="dim">· ' + (s.noteBy === 'model' ? '모델' : '사람') + '이 쓴 메모</span></span>';
      else if (s.note) out += '<span class="note">' + (st === 'read' ? '“' + rawH(s.note, 'wiki') + '”' : esc(s.note)) + '</span>';   /* 위키백과 요약 그대로 */
      if (s.noteBy && wikiSrc && s.source.extract) out += '<span class="note">“' + rawH(s.source.extract, 'wiki') + '”</span>';
      if (st === 'builtin' && s.book) out += '<span class="note dim">「' + esc(s.book.title) + '」 · ' + esc(s.book.by) + ' 씀</span>';   /* 뽈뽈 도서관 — 누가 쓴 자료인지 화면에도 */
      if (wikiSrc) out += '<a href="' + esc(s.source.url) + '" target="_blank" rel="noopener">출처: ' + esc('Wikipedia (' + WIKI_SRC.exec(s.source.url)[1] + ')') + ' · <span class="ua-iw">' + esc(s.source.license || 'CC BY-SA') + '</span></a>';   /* 예전 ↗ 는 뺐다 — 링크는 새 창. 출처 이름은 저장된 attribution 이 아니라 위 검사 (wikiSrc) 를 통과한 주소의 언어로 만든다 — 옛 기록에는 어느 위키를 읽었든 'Wikipedia (ko)' 가 적혀 있다. 라이선스는 두뇌의 상수. 둘 다 우리 글이라 data-raw 를 달지 않는다 (지킴이가 본다) */
      out += '</span></div>';
    });
    out += '<div class="hr"></div>';
    var c = (r && r.counts) || {};
    var sv = r && r.souvenir && W && W.souvenirs && W.souvenirs[r.souvenir];
    var svi = sv ? icoH('souvenir/' + r.souvenir, 'ua-souv') : '';
    out += '<p>' + countsLine(c) + '</p><p' + (svi ? ' class="ua-ico-line"' : '') + '>가져온 것: ' + iwH(svi, sv ? esc(sv.name) : r && r.souvenir ? esc(r.souvenir) : '없음') + '</p>';
    if (r && r.rememberedIdx >= 0 && r.stops[r.rememberedIdx]) {
      /* 고른 이(모델·사람)가 기억할 곳을 안 골랐으면 두뇌가 마지막 곳을 대신 뒀다 (rememberedBy 'fallback') → 고른 것처럼 적지 않는다 (MODEL_VOICE §2) */
      var rs = r.stops[r.rememberedIdx], rsH = rawH(rs.name || '', stopRawBy(trip, rs.nodeId, null));   /* 위키 제목 · 모델이 준 이름은 그대로 */
      if (r.rememberedBy === 'fallback') out += '<div class="kv"><span>포스터에 쓴 곳</span><b>' + rsH + '</b></div><p class="dim">기억할 곳을 안 골라서 마지막 곳으로 뒀어</p>';
      else out += '<div class="kv"><span>기억으로 고른 곳</span><b>' + rsH + '</b></div>';
    }
    out += reactionKV(trip, true);
    out += shareHTML(trip);
    out += '<p class="by">고른 이: ' + esc(BY_LABEL[trip.by] || trip.by) + '</p></div>';
    return out;
  }

  /* ───────────────────────── render: status · wall · album · souvenirs ───────────────────────── */
  function renderStatus(bloom) {
    var n = S.room.lantern;
    $('oct-name').textContent = S.octopus.name || '이름 없는 문어';
    /* 등불: `등불 [8칸] n/8` 한 줄 (칸은 CSS 로 그린 점·네모) (단추 — aria-label 만 읽힌다, 누르면 "초대한 날마다 한 칸 켜져"). 산책·함께한 날 수는 설정 › 기록 한 줄 */
    var pips = $('pips'); pips.setAttribute('aria-label', '등불 ' + n + '/8');
    var row = pips.querySelector('.pip-row'), cnt = pips.querySelector('.pips-n');
    if (!row) { pips.innerHTML = ''; pips.appendChild(h('span', { class: 'pips-lbl', 'aria-hidden': 'true', text: '등불' })); row = pips.appendChild(h('span', { class: 'pip-row', 'aria-hidden': 'true' })); cnt = pips.appendChild(h('span', { class: 'pips-n', 'aria-hidden': 'true' })); }
    if (row.children.length !== 8) { row.innerHTML = ''; for (var i = 0; i < 8; i++) row.appendChild(h('span', { class: 'pip', 'aria-hidden': 'true' })); }   /* 칸은 CSS 로 그린다 (글자 없음 — 예전 ○ ● 는 뺐다) */
    Array.prototype.forEach.call(row.children, function (p, i) {
      var on = i < n, was = p.classList.contains('on');
      p.classList.toggle('on', on); if (p.firstChild) p.textContent = '';   /* 옛 DOM 의 ○ ● 글자가 남아 있으면 비운다 */
      if (on && !was && bloom) { p.classList.add('bloom'); p.classList.toggle('last', i === 7); setTimeout(function () { p.classList.remove('bloom', 'last'); }, 1000 * speed()); }
    });
    if (cnt) cnt.textContent = n + '/8';
    renderDayN();   /* 11-21: 방 제목 자리에 'D+N' (주인) */
    if (bloom && window.AUDIO) AUDIO.on('lantern', { n: n });   /* 소리: 등불 칸이 켜지는 순간 (8칸 = 방 완성) */
  }
  function tripById(id) { for (var i = 0; i < S.trips.length; i++) if (S.trips[i].id === id) return S.trips[i]; return null; }
  function posterTrips() { return S.room.posterOrder.map(tripById).filter(function (t) { return t && t.poster && t.status === 'done'; }); }
  function renderWall() {
    scene.setPosters(posterTrips().map(function (t) {
      return { id: t.id, title: t.poster.title || '포스터', titleRaw: t.poster.title ? posterTitleRaw(t) : null, svg: posterSVG(t, 14, 19, { mini: true }), tex: sceneMode === '3d' ? posterSVG(t, 48, 64, { mini: true, noExternal: true }) : null };
    }));
  }
  var albumFilter = 'all', albumFresh = {};
  function renderAlbum() {
    var al = $('album'); if (!al) return;
    al.innerHTML = '';
    var all = S.trips.filter(function (t) { return t.poster && t.status === 'done'; });
    renderAlbumBtn();   /* 첫 포스터(또는 메모 · 지난 날 일기)가 생기기 전엔 앨범 아이콘 자체를 보이지 않는다 (CG R18) */
    renderAlbumRecent(); renderAlbumNotes(); renderDiary();
    al.hidden = albumFilter === 'diary';   /* 일기 탭: 카드 줄 대신 지난 날 로그 */
    var alSheet = $('album-sheet'), stHost = $('al-story-snaps');
    if (isCozyUi() && window.CAVE_UI && typeof CAVE_UI.renderStoryPolaroids === 'function' && alSheet) {
      if (!stHost) {
        stHost = h('div', { id: 'al-story-snaps' });
        var cl = $('al-close');
        if (cl && cl.parentNode === alSheet) alSheet.insertBefore(stHost, cl); else alSheet.appendChild(stHost);
      }
      stHost.hidden = albumFilter !== 'all';
      if (!stHost.hidden) CAVE_UI.renderStoryPolaroids(stHost, S);
    } else if (stHost) stHost.hidden = true;
    if (albumFilter === 'diary') return;
    var trips = all.filter(function (t) { return albumFilter === 'all' || t.poster.type === albumFilter; });
    /* 11-15: 쪽지 빈 칸은 집 목소리 사실 (예전 '…집에 있는 날 하나 써 둘게' 는 코드가 문어 대신 한 약속 — 이어진 모델은 안 쓸 수도 있다). 집에 있던 차례마다 쪽지가 한 장 (BRAIN homeTrip) */
    if (!trips.length) { al.appendChild(h('div', { class: 'lempty', text: albumFilter === 'note' ? '아직 쪽지는 없어. 집에 있던 날마다 한 장씩 생겨.' : "아직 붙인 포스터가 없어. '산책 갈래?'를 눌러 봐." })); return; }
    var newest = null; all.forEach(function (t) { if (t.date === todayKey() && (!newest || (t.endedAt || 0) >= (newest.endedAt || 0))) newest = t; });
    var byDay = {}, days = [];
    trips.forEach(function (t) { if (!byDay[t.date]) { byDay[t.date] = []; days.push(t.date); } byDay[t.date].push(t); });
    days.forEach(function (d) {
      var g = h('div', { class: 'aday' }, [h('span', { class: 'adate', text: fmtDate(d) })]);
      byDay[d].forEach(function (t) {
        var note = t.poster.type === 'note', isNew = !!albumFresh[t.id] || (t.id === lastNewPoster && albumOpen());   /* 올라오는 카드: 앨범을 열 때 지난번 뒤로 붙은 것 · 열려 있는 동안 막 붙은 것 */
        var c = h('button', { type: 'button', class: 'pcard' + (note ? ' note' : '') + (isNew ? ' in' : '') + (newest && t.id === newest.id ? ' newest' : ''), 'data-trip': t.id, 'aria-label': (t.poster.title || '포스터') + ' · ' + (t.poster.line || ''), 'data-raw-attr': rawBy(t) || posterTitleRaw(t) ? 'aria-label' : null, html: note ? posterSVG(t, 84, 112, { noText: true, card: true }) : posterSVG(t, 108, 144, { noText: true, card: true }) });   /* 이름표에 모델·사람이 쓴 한 줄 (그대로) */
        if (isNew) c.style.setProperty('--rot', ((mkRng(t.seed >>> 0)() * 6) - 3).toFixed(1) + 'deg');   /* 최종 각도 ±3° (GF R15) */
        c.addEventListener('click', function () { openPoster(t.id); });
        g.appendChild(c);
      });
      al.appendChild(g);
    });
    lastNewPoster = null; albumFresh = {};   /* 새 포스터는 한 번만 올라온다. 저장된 건 즉시 (GF R17) */
    al.scrollLeft = al.scrollWidth;
  }
  /* ── 추억 앨범 시트 · 장면 오른쪽 위 앨범 아이콘 (DESIGN §6.3 · §7.2) ──
     점: 지난번에 앨범을 연 뒤(settings.albumSeen = 그때까지 붙은 포스터의 마지막 endedAt) 포스터가 붙었으면 작은 점 하나. 숫자 없음, 열면(닫을 때도) 사라진다.
     화면 낭독기는 이름 '추억 앨범' 그대로, 설명(aria-describedby)으로 '새로 붙은 포스터가 있어' */
  function albumOpen() { var d = $('album-sheet'); return !!(d && d.open); }
  function posterEnds() { return postersEnd(S.trips); }
  function albumNew() { var seen = S.settings.albumSeen || 0; return S.trips.some(function (t) { return t.poster && t.status === 'done' && (t.endedAt || 0) > seen; }); }
  var flyingPoster = 0;
  function renderAlbumBtn() {
    var b = $('btn-album'); if (!b) return;
    b.hidden = !(S.trips.some(function (t) { return t.poster && t.status === 'done'; }) || S.curiosityNotes.length || hasDiary());
    var on = !flyingPoster && !albumOpen() && albumNew(), dot = b.querySelector('.ib-dot'), d = $('album-new');
    if (dot) dot.hidden = !on;
    if (d) d.textContent = on ? '새로 붙은 포스터가 있어' : '';
    syncKnapsack();
  }
  function markAlbumSeen() { var m = posterEnds(); if (m > (S.settings.albumSeen || 0)) { S.settings.albumSeen = m; save(); } renderAlbumBtn(); }
  function openAlbum() {
    var d = $('album-sheet'); if (!d) return;
    if (!d.open) {
      sheetDragReset(d); d._openedAt = performance.now();
      var seen = S.settings.albumSeen || 0;
      albumFresh = {}; S.trips.forEach(function (t) { if (t.poster && t.status === 'done' && (t.endedAt || 0) > seen) albumFresh[t.id] = 1; });
    }
    showDialog(d);
    renderAlbum(); markAlbumSeen();
  }
  /* 새 포스터가 앨범 아이콘으로 날아간다: 문어 머리 위(없으면 장면 가운데)에서 아이콘까지 작은 포스터 하나, 6칸 계단(80 ms × 6 = 480 ms, ≤ 0.6 s).
     칸마다 정수 px(픽셀 테마는 2px 격자)에 서고 사이 값은 없다. 모션 줄이기면 날지 않고 점만. 닿으면 점이 켜진다.
     창(앨범 · 설정 · 포스터 · 놀이방)이 열려 있으면 날지 않는다 — 막 뒤에서 보이지 않게 지나가기만 하니까. 앨범이 열려 있으면 카드가 시트 안에서 올라오고, 다른 창이면 닫았을 때 점이 있다 */
  function flyToAlbum(trip) {
    var b = $('btn-album'), sc = $('scene');
    renderAlbumBtn();
    if (!b || !sc || b.hidden || reduced() || typeof sc.animate !== 'function' || document.querySelector('dialog[open]') || inPlay()) return Promise.resolve();   /* 놀이방에선 날지 않는다 (점만) */
    var box = b.querySelector('.snd-box') || b, sr = sc.getBoundingClientRect(), br = box.getBoundingClientRect();
    if (!sr.width || !br.width) return Promise.resolve();
    var W2 = 16, H2 = 21, g = pixelFont() ? 2 : 1, N = 6, kf = [], pos = null;
    try { pos = scene && typeof scene.octScreenPos === 'function' ? scene.octScreenPos() : null; } catch (e) { pos = null; }
    var x0 = pos && isFinite(pos.x) ? pos.x - sr.left - W2 / 2 : sr.width / 2 - W2 / 2, y0 = pos && isFinite(pos.y) ? pos.y - sr.top - H2 : sr.height * 0.4;
    x0 = clamp(x0, 0, sr.width - W2); y0 = clamp(y0, 0, sr.height - H2);
    var x1 = br.left - sr.left + (br.width - W2) / 2, y1 = br.top - sr.top + (br.height - H2) / 2;
    for (var i = 0; i <= N; i++) {
      var t = i / N, e = 1 - (1 - t) * (1 - t), x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e - 16 * Math.sin(Math.PI * t);
      kf.push({ transform: 'translate(' + Math.round(x / g) * g + 'px, ' + Math.round(y / g) * g + 'px)', offset: t, easing: 'steps(1, end)' });
    }
    var el = h('div', { class: 'album-fly', 'aria-hidden': 'true', html: posterSVG(trip, W2, H2, { mini: true, noExternal: true }) });
    sc.appendChild(el); flyingPoster++; renderAlbumBtn();
    var ms = 480 * speed();
    return new Promise(function (res) {
      var fin = false;
      function done() { if (fin) return; fin = true; el.remove(); flyingPoster = Math.max(0, flyingPoster - 1); renderAlbumBtn(); res(); }
      try { var a = el.animate(kf, { duration: ms, fill: 'forwards' }); a.onfinish = done; a.oncancel = done; } catch (e2) { done(); return; }
      setTimeout(done, ms + 400);   /* 탭이 숨어 애니메이션이 멈춰도 점은 켜진다 */
    });
  }
  /* 호기심 메모 한 줄 (앨범 '남긴 메모'): “남긴 말 그대로” (60자 넘으면 … — 누르면 전체 · 다시 누르면 접기) + 누가 남겼나 · 날짜 · 어느 산책.
     내려놓은 메모는 '내려놓은 메모', 다음 산책 두뇌 입력에 같이 가는 메모(active 최근 3개, notesForBrain 과 같은 목록)는 '다음 산책에 같이 가' 표시를 단다 */
  var NOTE_BY = { model: '문어(모델)가 남김', 'demo-rules': '데모 규칙', human: '사람이 조작' };
  var NOTE_RAW = { model: 'model', human: 'human' };   /* 남의 글 표시 (data-raw) — 데모 규칙 메모는 우리 글이라 검사 대상 */
  function noteWhen(n) {
    var t = tripById(n.session), dk = t ? t.date : (n.at ? dateKey(new Date(n.at)) : ''), ord = t ? tripOrdinal(t) : null;
    return [dk ? fmtDate(dk) : '', ord ? ord + '번째 뽈뽈' : t && t.kind === 'home' ? '집에 있던 날' : ''].filter(Boolean).join(' · ');
  }
  function noteItem(n, next) {
    var full = n.text, short = clip(full, NOTE_SHOW), cut = short !== full, tx, by = NOTE_RAW[n.by] || null;
    function body(t) { return ['“', rawSpan(t, by), '”']; }   /* 남긴 말 그대로 — 모델·사람 메모는 data-raw */
    if (cut) {
      tx = h('button', { type: 'button', class: 'cn-text', 'aria-expanded': 'false' }, body(short));
      tx.addEventListener('click', function () { var on = tx.getAttribute('aria-expanded') !== 'true'; tx.setAttribute('aria-expanded', String(on)); tx.textContent = ''; body(on ? full : short).forEach(function (x) { tx.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); }); });
    } else tx = h('span', { class: 'cn-text' }, body(full));
    var meta = [(NOTE_BY[n.by] || NOTE_BY['demo-rules']) + (n.by === 'model' && n.model ? ' (' + n.model + ')' : ''), noteWhen(n)].filter(Boolean).join(' · ');
    var li = h('li', { class: 'cnote' + (n.status === 'set_down' ? ' down' : ''), 'data-note': n.id }, [tx, h('span', { class: 'cn-meta', text: meta })]);
    if (n.status === 'set_down') li.insertBefore(h('span', { class: 'cn-tag', text: '내려놓은 메모' }), tx);
    else if (next) li.insertBefore(h('span', { class: 'cn-tag next', text: '다음 산책에 같이 가' }), tx);
    return li;
  }
  /* 앨범 '남긴 메모': 메모 전부, 새것부터 (내려놓은 것도 그대로 — 원칙 4). 다음 산책에 같이 가는 것엔 표시 (내려놓기 버튼은 없다 — 내려놓는 건 문어 자신만). 전체 보기에서만 */
  function renderAlbumNotes() {
    var box = $('album-notes'); if (!box) return;
    box.innerHTML = '';
    var all = S.curiosityNotes.slice().reverse();
    if (!all.length || albumFilter !== 'all') return;
    var next = {}; activeNotes(NOTES_PASS).forEach(function (x) { next[x.id] = 1; });
    var ul = h('ul', { class: 'cnote-list' });
    all.forEach(function (n) { ul.appendChild(noteItem(n, !!next[n.id])); });
    box.appendChild(h('h3', { text: '남긴 메모' })); box.appendChild(ul);
  }
  /* 앨범 맨 위 '문어의 요즘' (예전 방 보기에서): 자꾸 가는 코너 · 여러 번 간 방, 많아야 두 줄. 줄마다 그 코너(data-corner) → 픽셀 테마에선 기억 아이콘 (js/ui-art.js) */
  function recentLines() {
    var out = [], tc = topCorners(), tv = topVisited();
    tc.slice(0, tv ? 1 : 2).forEach(function (c) { out.push({ corner: c, text: typeof STR.affinityCorner === 'function' ? STR.affinityCorner(cornerName(c)) : '요즘 ' + cornerName(c) + ' 방을 자꾸 가네' }); });   /* 자꾸 가는 코너 하나 + 여러 번 간 방 하나 (방이 없으면 코너 둘) */
    /* 방 이름을 문장에 넣을 땐 world 의 규칙으로: '느린 글의 방은' ('방 방은' 안 되게) · 숫자 이름 '0' → '0이라는 방은' */
    if (tv) { var nd = nodeOf(tv.id), nm = nd ? nd.name : tv.id; out.push({ corner: nd && nd.corner, text: typeof STR.affinityNode === 'function' ? STR.affinityNode(nm, tv.n) : (/방$/.test(nm) ? nm + '은 ' : nm + ' 방은 ') + tv.n + '번 왔어' }); }
    return out.slice(0, 2);
  }
  function renderAlbumRecent() {
    var box = $('al-recent'); if (!box) return;
    box.innerHTML = '';
    var lines = recentLines();
    box.appendChild(h('h3', { text: '문어의 요즘' }));
    if (!lines.length) box.appendChild(h('p', { class: 'dim', text: STR.affinityNone || '아직 여러 번 가 본 곳이 없어' }));   /* 11-14 (주인 O1 b): 사실만 — 예전 '아직 어디가 좋은지 몰라' (취향 말) */
    lines.forEach(function (l) { box.appendChild(h('p', { 'data-corner': l.corner || null, text: l.text })); });
  }
  /* 앨범 › 일기: 지난 날 로그 (오늘 칸은 아래 '오늘의 산책'). 날마다 접힘, 새 날이 위 · 가장 새 날만 펼쳐 둔다 (나머지 행은 펼칠 때 만든다). 읽기만 */
  /* 지난 날: 산책 날짜와 미용실 물음 날짜를 합친다 (물음만 있는 날도 일기에 — docs/SALON.md §3.7) */
  function diaryDays() {
    var today = todayKey(), byDay = {}, asks = {}, meals = {}, seen = {};
    S.trips.forEach(function (t) { if (t.date === today || !(t.status === 'done' || t.by === 'legacy')) return; (byDay[t.date] = byDay[t.date] || []).push(t); seen[t.date] = 1; });
    salonAsks().forEach(function (a) { if (!a || a.date === today || a.status === 'dropped' || typeof a.date !== 'string') return; (asks[a.date] = asks[a.date] || []).push(a); seen[a.date] = 1; });
    mealsAll().forEach(function (m) { var d = isObj(m) && isObj(m.ate) ? m.ate.date : null; if (typeof d !== 'string' || d === today || !mealRowsDOM(m).length) return; (meals[d] = meals[d] || []).push(m); seen[d] = 1; });   /* 11-18: 지난 날 먹은 식탁 기록 (그릴 행이 있는 것만) */
    return { byDay: byDay, asks: asks, meals: meals, days: Object.keys(seen).sort().reverse() };
  }
  function hasDiary() { var today = todayKey(); return S.trips.some(function (t) { return t.date !== today && (t.status === 'done' || t.by === 'legacy'); }) || salonAsks().some(function (a) { return a && a.date !== today && a.status !== 'dropped'; }) || mealsAll().some(function (m) { return isObj(m) && isObj(m.ate) && typeof m.ate.date === 'string' && m.ate.date !== today && mealRowsDOM(m).length > 0; }); }
  function renderDiary() {
    var box = $('album-diary'); if (!box) return;
    box.innerHTML = ''; box.hidden = albumFilter !== 'diary';
    if (box.hidden) return;
    var D = diaryDays(), yest = keyAdd(todayKey(), -1);
    if (!D.days.length) { box.appendChild(h('div', { class: 'lempty', text: '아직 지난 날이 없어' })); return; }
    D.days.forEach(function (d, i) {
      var trips = D.byDay[d] || [], asks = D.asks[d] || [], meals = D.meals[d] || [];   /* 날 머리 '· N건' = 산책 + 물음 + 식사 */
      var det = h('details', { class: 'dday', 'data-day': d }, [h('summary', { text: (d === yest ? '어제' : fmtDate(d)) + ' · ' + (trips.length + asks.length + meals.length) + '건' })]), filled = false;
      function fill() { if (filled) return; filled = true; var body = h('div', { class: 'dday-rows' }); dayRows(trips, asks, meals).forEach(function (r) { body.appendChild(r); }); det.appendChild(body); }
      det.addEventListener('toggle', function () { if (det.open) fill(); });
      if (i === 0) { fill(); det.open = true; }
      box.appendChild(det);
    });
  }
  var lastNewPoster = null;
  /* 앨범 카드 누름 모양 (docs/research/polish-from-starred-repos.md 2 · 수치는 material-web ripple: TOUCH_DELAY_MS 150 · MINIMUM_PRESS_MS 225).
     #album 은 가로 스크롤이라, 엄지로 훑을 때 지나가는 카드마다 눌림이 번쩍이지 않게 :active 대신 .down 을 쓴다 (모양은 css/style.css .pcard.down).
     터치: 150ms 뒤에 붙인다. 그 전에 pointercancel · 스크롤 · 8px 넘는 움직임이 있으면 안 붙인다. 150ms 전에 떼면 뗄 때 붙인다.
     마우스·펜: 바로 붙인다. Space 를 누르는 동안도 (예전 :active 와 같게). 붙으면 최소 225ms 유지하고 뗀다.
     클릭(포스터 열기)·키보드 Enter/Space 는 손대지 않는다 — 모양만 바꾼다. #btn-go 같은 다른 버튼은 그대로 :active */
  var PRESS_DELAY = 150, PRESS_MIN = 225, PRESS_SLOP = 8;
  function bindAlbumPress() {
    var al = $('album'); if (!al) return;
    var p = null;   /* 지금 누르는 카드: { id(포인터 · 'key'), card, x, y, timer, at(.down 붙인 때) } */
    function on(q) { if (!q.at) { q.at = q.card._downAt = performance.now(); q.card.classList.add('down'); } }
    /* 최소 225ms 를 채운 뒤 뗀다 (타이머가 조금 일찍 깨면 남은 만큼 더). 그새 같은 카드를 다시 눌렀으면 그 누름이 뗀다 */
    function off(c, at) {
      if (c._downAt !== at) return;
      var left = PRESS_MIN - (performance.now() - at);
      if (left > 0) setTimeout(function () { off(c, at); }, Math.ceil(left));
      else { c._downAt = 0; c.classList.remove('down'); }
    }
    function end(lift) {
      var q = p; if (!q) return;
      p = null; clearTimeout(q.timer);
      if (lift) on(q);   /* 150ms 전에 뗀 탭도 눌림이 보이게 */
      if (q.at) off(q.card, q.at);
    }
    al.addEventListener('pointerdown', function (e) {
      var card = e.target.closest ? e.target.closest('.pcard') : null;
      end(false);
      if (!card || !al.contains(card) || !e.isPrimary || e.button !== 0) return;
      var q = p = { id: e.pointerId, card: card, x: e.clientX, y: e.clientY, timer: 0, at: 0 };
      if (e.pointerType === 'touch') q.timer = setTimeout(function () { if (p === q) on(q); }, PRESS_DELAY);
      else on(q);
    });
    document.addEventListener('pointermove', function (e) {
      if (p && e.pointerId === p.id && !p.at && Math.hypot(e.clientX - p.x, e.clientY - p.y) > PRESS_SLOP) end(false);
    }, true);
    document.addEventListener('pointerup', function (e) { if (p && e.pointerId === p.id) end(true); }, true);
    document.addEventListener('pointercancel', function (e) { if (p && e.pointerId === p.id) end(false); }, true);
    /* 스크롤: 앨범 자신이나 페이지가 굴러가면 (다른 곳 — 로그 자동 스크롤 같은 — 은 상관없다) */
    document.addEventListener('scroll', function (e) { if (p && p.id !== 'key' && (e.target === document || (e.target.contains && e.target.contains(p.card)))) end(false); }, true);
    al.addEventListener('keydown', function (e) {
      if ((e.key === ' ' || e.key === 'Spacebar') && !e.repeat && e.target.classList && e.target.classList.contains('pcard')) { end(false); p = { id: 'key', card: e.target, timer: 0, at: 0 }; on(p); }
    });
    al.addEventListener('keyup', function (e) { if (p && p.id === 'key' && (e.key === ' ' || e.key === 'Spacebar')) end(false); });
    al.addEventListener('focusout', function () { if (p && p.id === 'key') end(false); });
  }
  function renderSouvenirs() {
    scene.setSouvenirs(S.room.souvenirs.slice(-8).map(function (sv) {
      var def = W && W.souvenirs && W.souvenirs[sv.id];
      return { id: sv.id, tripId: sv.tripId, name: def ? def.name : sv.id, img: assetPath('souvenir.' + sv.id), icon: window.UIART && UIART.iconSrc && def ? UIART.iconSrc('souvenir/' + sv.id) : null };   /* 그림이 안 오면 16×16 기념품 아이콘 (2D 선반 · js/scene2d.js) — 이모지는 쓰지 않는다 */
    }));
  }
  function renderAll() { mealRefresh(); renderStatus(false); renderScene(); renderSouvenirs(); renderWall(); renderAlbum(); renderLog(); renderShelf(); renderBagChip(); applyGarden(); applyDye(); var bs = $('bag-sheet'); if (bs && bs.open) renderBag(); var sw = $('sew-sheet'); if (sw && sw.open) renderSew(); }   /* 살림(조개 꼬리표 · 바깥 텃밭 · 옷 색)도 — 초기화 · 불러오기 · 다른 탭 뒤 (11-12 검증) · 열린 재봉틀 시트도 (11-11) */
  /* 큰 도서관 '오늘의 서가' — 날짜로 정해지는 8편 (js/shelf.js, MCP 서버와 같은 뽑기). 고른 이가 없는 무작위라 문어 마음을 대신 말하지 않는다 */
  function renderShelf() {
    var box = $('shelf-today'), ul = $('shelf-list'); if (!box || !ul) return;
    if (typeof SHELF === 'undefined' || !SHELF.pool || !SHELF.pool.length || !B) { box.hidden = true; return; }
    ul.innerHTML = SHELF.today(todayKey(), B, 8).map(function (t) {
      return '<li><a href="https://ko.wikipedia.org/wiki/' + encodeURIComponent(t.replace(/ /g, '_')) + '" target="_blank" rel="noopener">' + rawH(t, 'wiki') + '</a></li>';   /* 위키백과 제목 그대로 (남의 글) */
    }).join('');
    box.hidden = false;
  }

  /* ───────────────────────── dialogs: poster · settings · name ───────────────────────── */
  var openTripId = null, flippedOnce = {};
  function openPoster(tripId, back) {
    var t = tripById(tripId); if (!t || !t.poster) return;
    openTripId = tripId;
    var dlg = $('poster-dialog'), fl = $('flipper');
    $('pd-front').innerHTML = posterSVG(t, 300, 400, { noText: true });   /* 11-15: 포스터 위 글은 빼고 아래 큰 글 (.lead, 원문 그대로) 만 */
    $('pd-text').innerHTML = inspectHTML(t);
    $('pd-back').innerHTML = receiptHTML(t);
    fl.classList.toggle('note', t.poster.type === 'note');
    fl.classList.toggle('again', !!flippedOnce[tripId]);   /* 같은 포스터 두 번째 펼침은 300ms (GF R6) */
    setReceiptOpen(!!back);
    if (back) flippedOnce[tripId] = true;
    $('pd-save').hidden = false;
    var hd = $('pd-h'), tb = t.poster.title ? posterTitleRaw(t) : null;
    if (hd) { hd.textContent = t.poster.title || (t.poster.type === 'note' ? '쪽지' : '포스터'); if (tb) hd.setAttribute('data-raw', tb); else hd.removeAttribute('data-raw'); }   /* 화면 낭독기가 처음 읽는 제목 (보이지 않음) · 위키 제목 · 모델이 준 이름 · 옛 제목은 그대로 */
    if (window.UIART) UIART.onInspect(t);
    dlg.scrollTop = 0;
    showDialog(dlg);
    snapPosterBtns(); requestAnimationFrame(snapPosterBtns); if (document.fonts && document.fonts.ready) document.fonts.ready.then(snapPosterBtns);   /* 12-01: 글꼴이 늦게 와도 */
  }
  /* 12-01 (P0-12 검토): 픽셀 글꼴에선 단추 넷이 줄을 나눠 가지며 (늘어난 단추 가운데) 글 시작이 기기 px 사이에 떨어져 Galmuri 점이 번졌다 (2.625 · 3 배율).
     → 단추마다 글 시작의 기기 px 끝수만큼 왼쪽 여백을 줄이고 오른쪽 여백에 더한다 (단추 크기 · 자리는 그대로). 시스템 글꼴 · 닫힌 창은 손대지 않는다 */
  function snapPosterBtns() {
    var dlg = $('poster-dialog'); if (!dlg) return;
    var bs = [].slice.call(dlg.querySelectorAll('.btn-row .btn'));
    bs.forEach(function (b) { b.style.removeProperty('padding-left'); b.style.removeProperty('padding-right'); });
    if (!dlg.open || document.documentElement.getAttribute('data-font') !== 'pixel') return;
    var d = window.devicePixelRatio || 1;
    bs.forEach(function (b) {
      if (b.hidden || !b.firstChild) return;
      var rg = document.createRange(); rg.selectNodeContents(b);
      var L = rg.getBoundingClientRect().left * d, f = L - Math.round(L); if (Math.abs(f) < 0.01) return;
      var cs = getComputedStyle(b); b.style.paddingLeft = ((parseFloat(cs.paddingLeft) || 0) - f / d) + 'px'; b.style.paddingRight = ((parseFloat(cs.paddingRight) || 0) + f / d) + 'px';
    });
  }
  /* 일기 전체 보기: .flip = 두 칸 아래로 뒷면 일기(코드 이름 receipt, 링크 포함)를 펼친 상태 */
  function setReceiptOpen(on) {
    var fl = $('flipper'), b = $('pd-flip');
    fl.classList.toggle('flip', on); if (on) questMark('diary');
    b.setAttribute('aria-expanded', on ? 'true' : 'false'); b.textContent = on ? '접기' : '일기'; b.setAttribute('aria-label', on ? '일기 접기' : '일기 전체 보기');   /* 12-01 (P0-12): 단추 넷이 한 줄에 들게 글은 짧게 · 긴 이름은 낭독기에 (보이는 글을 품은 이름) */
    snapPosterBtns();
  }
  function flipPoster() {
    var fl = $('flipper'), on = !fl.classList.contains('flip');
    setReceiptOpen(on);
    if (openTripId) { flippedOnce[openTripId] = true; }
    setTimeout(function () { fl.classList.add('again'); }, 600 * speed());   /* 이번 펼침이 끝난 뒤부터 짧게 */
    if (!S.settings.flipped) { S.settings.flipped = true; save(); }
    if (on) setTimeout(function () { var bk = $('pd-back'); if (bk && bk.scrollIntoView) bk.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); }, 30);
  }
  /* <dialog> 열기: 연 요소를 기억해 닫힐 때 포커스를 돌려준다. closedby="any" 는 지원 브라우저에서만 */
  function showDialog(dlg) {
    if (!dlg) return;
    dlg._opener = document.activeElement;
    if (!dlg.open) {
      dlg.showModal();
      /* showModal 의 첫 포커스는 첫 버튼 — 픽셀 테마 폰에선 그게 대화상자 아래쪽이라 상자를 끝까지 굴려 놓고, 맨 위로 되돌리면 포커스가 화면 밖에 남는다.
         → 맨 위 제목(.dlg-top, tabindex=-1)에 포커스를 두고 맨 위에서 연다. 화면 낭독기는 제목부터 읽고, 첫 Tab 이 첫 버튼으로 간다 */
      var top = dlg.querySelector('.dlg-top');
      if (top) { try { top.focus({ preventScroll: true }); } catch (e) { top.focus(); } }
      dlg.scrollTop = 0;
    }
    var t = $('toast'); if (t && t.classList.contains('show')) { raiseToast(t); toastRefit(); }   /* 떠 있던 토스트는 새 대화상자 위로 (12-13: 시트 뚜껑 위로 자리도 다시) */
  }
  /* 대화상자 바깥(백드롭) 클릭만 닫기: 대화상자 자신의 안쪽 여백을 눌러도 target 이 dialog 라 → 좌표가 상자 밖일 때만 */
  function clickedOutside(d, e) {
    if (e.target !== d) return false;
    var r = d.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  }
  function bindDialogs() {
    var supportsClosedBy = (typeof HTMLDialogElement !== 'undefined') && ('closedBy' in HTMLDialogElement.prototype);
    ['poster-dialog', 'settings-sheet', 'album-sheet', 'look-sheet', 'log-sheet', 'salon-sheet', 'name-dialog'].forEach(function (id) {
      var d = $(id); if (!d) return;
      if (supportsClosedBy && id !== 'name-dialog') d.setAttribute('closedby', 'any');
      d.addEventListener('close', function () {
        var o = d._opener; d._opener = null;
        /* 연 요소가 그사이 다시 그려져 사라졌으면 (앨범을 열어 둔 채 산책이 끝나 카드가 새로 그려짐) 같은 여행의 새 카드로, 그것도 없으면 아직 열린 창의 제목으로 — 포커스가 body 로 빠지지 않게 */
        if (o && !document.contains(o)) {
          var tid = o.getAttribute ? o.getAttribute('data-trip') : null, alt = null;
          if (tid) alt = [].filter.call(document.querySelectorAll('#album .pcard'), function (c) { return c.getAttribute('data-trip') === tid; })[0] || null;
          if (!alt) { var still = [].filter.call(document.querySelectorAll('dialog[open]'), function (x) { return x !== d; }).pop(); alt = still ? still.querySelector('.dlg-top') : null; }
          o = alt;
        }
        if (o && o.focus && document.contains(o) && o !== document.body) { try { o.focus({ preventScroll: true }); } catch (e) { o.focus(); } }
      });
    });
    /* 어느 대화상자든(js/runner.js 의 달리기 창 포함) 닫힐 때 토스트가 그 안에 있었으면 꺼낸다 → body, 다른 대화상자가 아직 열려 있으면 그리로.
       close 는 버블링하지 않아서 document 의 캡처 단계에서 받는다 (닫힌 대화상자 안에 남으면 다음 토스트가 안 보인다) */
    document.addEventListener('close', function (e) {
      var t = $('toast'), d = e.target;
      if (t && d && d.tagName === 'DIALOG' && d.contains(t)) raiseToast(t);
      if (!window.MutationObserver && d && d.tagName === 'DIALOG') sheetShutAt = performance.now();
      if (d && d.tagName === 'DIALOG') { annClosed(); setTimeout(toastRefit, 0); }   /* 12-13: 시트가 닫히면 알림도 바닥으로 돌아온다 (열려 있는 동안은 시트 위) */
    }, true);
    /* 대화상자가 닫힌 때를 적는다 (큰 버튼의 SHEET_SETTLE — goTap). close 이벤트는 닫힌 뒤 따로 오는 일(task)이라 바쁜 기기에선 둘째 톡의 click 보다 늦을 수 있다
       → open 속성이 빠지는 것을 지켜본다 (닫은 그 일이 끝나자마자 · 닫기 단추 · 바깥 톡 · Esc · 끌어 닫기 · 코드가 닫음 모두). 나중에 생기는 대화상자(달리기 창)도 본다 */
    if (window.MutationObserver) new MutationObserver(function (recs) {
      var shut = false, opened = false;
      for (var i = 0; i < recs.length; i++) { var x = recs[i].target; if (x && x.tagName === 'DIALOG') { if (x.open) opened = true; else shut = true; } }
      if (shut) sheetShutAt = performance.now();
      /* 창이 열리면 누르고 있던 걷기 키도 놓는다 (창을 떠날 때의 blur 와 같다): stickKeyIgnored 는 창이 열린 뒤의 새 누름만 막아서, 방향키를 누른 채 거울을 누르면 내 캐릭터가 열린 시트 뒤에서 계속 걸었다 (검증 11-10 E9) */
      if (opened && Object.keys(stk.keys).length) { stk.keys = {}; stickRelease(); }
    }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['open'] });
    /* 토스트를 app 의 toast() 를 거치지 않고 띄우는 곳(js/audio.js 의 소리 안내)도: 지금 열린 대화상자(없으면 body)가 아닌 곳에 있으면 옮긴다 */
    var t = $('toast');
    if (t && window.MutationObserver) {
      var lift = function () {
        if (t.classList.contains('row') && !t.querySelector('.t-txt')) { t.classList.remove('row'); t.classList.remove('top'); toastRow = false; }   /* 다른 곳(audio.js)이 글을 바꿔 썼으면 한 줄 알림 모양 · 위 자리를 벗긴다 */
        var ck = $('cook-overlay'); if (ck && ck.open && toastRow && t.classList.contains('show')) { clearTimeout(toastTimer); t.classList.remove('show'); toastRow = false; toastTopOff(t); return; }   /* 11-24: 부엌이 열리면 떠 있던 산책 행 알림은 걷는다 (부엌 위엔 글자 없음 — rowToast 와 같은 규칙. 오늘 단추의 점은 그대로) */
        if (t.classList.contains('show') && t.parentNode !== (openDialog() || document.body)) raiseToast(t);
      };
      new MutationObserver(lift).observe(t, { attributes: true, attributeFilter: ['class'] });
      /* 대화상자가 새로 열릴 때도: js/runner.js 는 showDialog 를 거치지 않고 showModal 을 바로 부른다 → 떠 있던 토스트가 그 밑에 깔리지 않게 새 대화상자 위로 */
      new MutationObserver(function (ms) { if (ms.some(function (m) { return m.target.tagName === 'DIALOG'; })) lift(); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
    }
  }
  function svgToDataURI(svg) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
  function fetchAsDataURL(url) {
    return fetch(url, { mode: 'cors' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(function (b) { return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = rej; fr.readAsDataURL(b); }); });
  }
  function savePNG() {
    var t = tripById(openTripId); if (!t) return Promise.resolve();
    var btn = $('pd-save'); btn.disabled = true;
    var p = t.poster || {};
    var stk = stickerSrc(t);
    var jobs = [
      (/^data:/.test(scenePath(p.scene)) ? Promise.resolve(scenePath(p.scene)) : fetchAsDataURL(scenePath(p.scene)).catch(function () { return null; })),
      (p.thumb && p.thumb.url && S.settings.thumbs !== false) ? fetchAsDataURL(p.thumb.url).catch(function () { return null; }) : Promise.resolve(null),
      (!stk || /^data:/.test(stk)) ? Promise.resolve(stk) : fetchAsDataURL(stk).catch(function () { return null; })   /* 스티커 픽셀 그림 (그림으로 굽는 SVG 는 밖의 파일을 못 읽는다) */
    ];
    return Promise.all([document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(), jobs[0], jobs[1], jobs[2]]).then(function (res) {
      var svg = posterSVG(t, 600, 800, { inlineScene: res[1], inlineThumb: res[2], inlineSticker: res[3], noExternal: true });
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () {
          var cv = document.createElement('canvas'); cv.width = 600; cv.height = 800;
          cv.getContext('2d').drawImage(img, 0, 0);
          cv.toBlob(function (blob) {
            if (!blob) { resolve(false); return; }
            var url = URL.createObjectURL(blob), a = h('a', { href: url, download: 'ppolppol_' + t.id + '.png' });
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
            resolve(true);
          }, 'image/png');
        };
        img.onerror = function () { resolve(false); };
        img.src = svgToDataURI(svg);
      });
    }).then(function (ok) { btn.disabled = false; toast(ok ? '이미지로 저장했어' : '이미지 저장이 안 됐어'); return ok; });
  }
  function topCorners() {
    var a = S.octopus.affinity || {};
    return Object.keys(a).filter(function (k) { return k !== 'wild' && a[k] > 0.3; }).sort(function (x, y) { return a[y] - a[x]; }).slice(0, 2);
  }
  function topVisited() {
    var v = S.octopus.visits || {}, best = null;
    Object.keys(v).forEach(function (k) { if (k !== 'door_out' && (!best || v[k] > v[best])) best = k; });
    return best && v[best] >= 2 ? { id: best, n: v[best] } : null;
  }
  /* ⚙ 설정 시트 (주인 11-07: 방 보기를 없애고 고르는 것만 여기로). 위에서부터 문어 색(거울이 생긴 뒤 안내 한 줄 — 주인 11-08 밤: 색은 처음 한 번만) · 소리(켜기 · 음악 · 효과음 — js/audio.js 가 room_sheet 훅으로 붙인다. 주인 11-08: 장면 위 스피커를 여기로) · 모션 · 픽셀 글꼴 · 포스터 썸네일 ·
     기록(작은 한 줄 + 내보내기 · 불러오기 · 전체 초기화 2단계) · 누가 고르나(한 줄) · 팔레트(개발 모드만). 글은 짧게 — 사람들은 읽는 걸 싫어한다 */
  /* 몸 색 프리셋 6 (순서 · 값은 js/salon.js PRESETS 하나 — 첫 실행 창 · 개발용 칸 · 미용실 병이 같이 쓴다). short = 단추 · aria 이름, name = 문장 속 이름 */
  var COLOR_PRESETS = (SAL && SAL.PRESETS) || [{ hex: '#e8463c', short: '빨강', name: '빨간색' }, { hex: '#f08a3c', short: '주황', name: '주황색' }, { hex: '#9a5cc8', short: '보라', name: '보라색' },
    { hex: '#4a86d8', short: '파랑', name: '파란색' }, { hex: '#4fa868', short: '초록', name: '초록색' }, { hex: '#f07aa8', short: '분홍', name: '분홍색' }];
  /* 누가 고르나 (정직 표기): 앞 문장은 '데모' 말풍선과 같은 말. '고른 이:' 줄은 포스터·쪽지를 뒤집은 면(일기)과 미용실 로그 줄(꼬리 '데모 규칙' 등)에 있다 — 앨범의 '일기' 탭(지난 날 로그)과 헷갈리지 않게 자리를 말한다 */
  var WHO_LINE = '지금은 모델이 아니라 미리 만든 규칙이 골라. 고른 이는 포스터와 쪽지 뒷면, 미용실 · 식탁 줄에 적혀.';   /* 11-18: 식탁 줄 (먹기 · 보기만 — docs/MEAL.md) */
  /* 설정 › 문어 색 (docs/SALON.md §1.2). 플레이어: 거울 전(등불 0–1칸)엔 칸 자체가 없고, 거울 뒤엔 제목 + 안내 한 줄뿐 (누르는 것 없음 — 색은 처음 한 번만 고르고, 그 뒤엔 미용실에서 문어에게 묻는다).
     ?dev=1 을 직접 붙인 탭(DEV_EXPLICIT)엔 그 아래 '개발용 · 바로 바꾸기' + 옛 슬라이더 + 프리셋 6: 슬라이더 input 은 장면만 미리 보이고(저장 없음),
     change(놓을 때) · 프리셋 누름이 setOctColor(hex, { how: 'dev', by: 'dev' }) 한 번 = 기록 한 줄. 시트를 닫으면 장면은 기록 색으로 (applyLook) */
  function colorRows(frag) {
    var mirror = mirrorUp(), T = SAL ? SAL.TEXT : null;
    if (!mirror && !DEV_EXPLICIT) return;
    frag.appendChild(h('h3', { id: 'set-color-h', text: T ? T.settingsHead : '문어 색' }));
    if (mirror && T) { var nm = S.octopus.name || T.octopus; frag.appendChild(h('p', { class: 'set-color', id: 'set-color', text: T.settings.replace('{name}', function () { return nm; }) })); }   /* 이름은 플레이어 글 그대로 ('$&' 같은 글자도 바꾸지 않게 함수로) */
    if (!DEV_EXPLICIT) return;
    function hueHex() { return hslHex(+hueIn.value, 0.76, 0.57); }
    function swatchOn(cur) { sw.querySelectorAll('.preset').forEach(function (b) { chipOn(b, b.dataset.hex === cur); }); }
    var hueIn = h('input', { type: 'range', id: 'set-hue', min: '0', max: '360', step: '1', 'aria-label': '문어 색상 (개발용)' });
    hueIn.value = String(hexHue(S.octopus.color));
    hueIn.addEventListener('input', function () { if (scene && !salonActive) { scene.setColor(hueHex(), { still: true }); refreshPortraits(); } swatchOn(null); });   /* 미리 보기만 (기록 · 저장 없음 · 미용실 연출 중엔 장면을 건드리지 않는다) */
    hueIn.addEventListener('change', function () { setOctColor(hueHex(), { how: 'dev', by: 'dev' }); swatchOn(S.octopus.color); });   /* 놓을 때 한 번 = 개발용 기록 한 줄 */
    var sw = h('div', { class: 'presets', role: 'group', 'aria-label': '색 프리셋 (개발용)' });
    COLOR_PRESETS.forEach(function (p) {
      var b = h('button', { type: 'button', class: 'preset', 'data-hex': p.hex, title: p.short, 'aria-label': p.short });
      b.style.background = p.hex;
      b.addEventListener('click', function () { setOctColor(p.hex, { how: 'dev', by: 'dev' }); hueIn.value = String(hexHue(p.hex)); swatchOn(S.octopus.color); });
      sw.appendChild(b);
    });
    swatchOn(S.octopus.color);
    frag.appendChild(h('p', { class: 'help set-dev', id: 'set-color-dev', text: '개발용 · 바로 바꾸기' }));
    frag.appendChild(h('div', { class: 'set hue-row' }, [hueIn]));
    frag.appendChild(sw);
  }
  function statsLine() {
    var reads = S.trips.reduce(function (n, t) { return n + ((t.receipt && t.receipt.counts && t.receipt.counts.read) | 0); }, 0);
    return '산책 ' + S.octopus.trips + ' · 함께한 날 ' + S.octopus.days.length + ' · 읽음 ' + reads;
  }
  /* ───── 내 Claude 와 연결 (원격 뽈뽈 방 · mcp/http.js) ─────
     방 열쇠는 서버가 만든다 (/api/room). 사람은 주소를 claude.ai 커넥터에 붙여 넣고, 문어가 대화에서 다녀온 산책은 /api/walks 로 가져와 재생한다 (고른 이: 모델).
     열쇠는 이 기기 기록 (settings.claudeRoom) 에만. 연결 끊기는 이 기기에서 잊는 것이다 (서버의 방은 그대로 — 그렇다고 적는다) */
  var CLAUDE_KEY_RE = /^[A-Za-z0-9_-]{32,64}$/;
  function claudeRoom() { var r = S.settings.claudeRoom; return r && CLAUDE_KEY_RE.test(r.key || '') ? r : null; }
  function claudeSection(frag) {
    frag.appendChild(h('h3', { text: '내 Claude 와 연결' }));
    var r = claudeRoom();
    if (!r) {
      frag.appendChild(h('p', { class: 'set-note', text: 'claude.ai 의 내 Claude 가 이 문어가 되어 산책해. 다녀온 산책은 여기서 재생돼.' }));
      var mk = h('button', { type: 'button', class: 'btn sm pressable', id: 'set-claude-make', text: '연결할 방 만들기' });
      mk.addEventListener('click', function () {
        mk.disabled = true;
        fetch('/api/room', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: S.octopus.name || '', lang: String(navigator.language || '') }) })   /* lang: 기기 언어 → 방의 언어 (문어가 그 언어로 쓴다) */
          .then(function (res) { return res.ok ? res.json() : null; })
          .then(function (j) {
            if (!j || !j.ok || !CLAUDE_KEY_RE.test(j.key || '')) { toast('지금은 방을 못 만들어. 조금 뒤에 다시 해 봐'); mk.disabled = false; return; }
            S.settings.claudeRoom = { key: j.key, mcp: String(j.mcp || ''), last: null }; save(); renderSettings();
          }).catch(function () { toast('지금은 방을 만들 수 없어 (연결 안 됨)'); mk.disabled = false; });
      });
      frag.appendChild(h('div', { class: 'btn-row' }, [mk]));
      return;
    }
    var url = h('input', { type: 'text', id: 'set-claude-url', readonly: 'readonly', 'aria-label': '커넥터 주소' }); url.value = r.mcp;
    var cp = h('button', { type: 'button', class: 'btn sm pressable', text: '주소 복사' });
    cp.addEventListener('click', function () { copyText(r.mcp); });
    frag.appendChild(h('p', { class: 'set-note', text: '커넥터 주소' }));
    frag.appendChild(url);
    frag.appendChild(h('p', { class: 'set-note', text: 'claude.ai › 설정 › 커넥터 › 커스텀 커넥터 추가에 이 주소를 넣어. 웹에서 한 번 넣으면 앱에서도 써.' }));
    frag.appendChild(h('p', { class: 'set-note', text: '주소를 아는 사람은 이 방에 들어올 수 있어. 남에게 보여 주지 마. 방엔 산책 기록과 메모만 있어.' }));
    /* 방의 언어 — 문어가 남기는 글의 언어. 자동이면 Claude 와 나누는 대화의 언어를 따라간다 (모델이 look_room 의 lang 으로 알려 준다). 고르면 고정 (/api/lang, 모델은 못 바꾼다) */
    var LANG_NAMES = { ko: '한국어', en: 'English', ja: '日本語', de: 'Deutsch', fr: 'Français', es: 'Español', it: 'Italiano', pt: 'Português', id: 'Bahasa Indonesia', hi: 'हिन्दी' }, cur = LANG_NAMES[r.lang] ? r.lang : null;
    /* 첫 칸은 짧게: select 는 가장 긴 option 만큼 넓어져서, '자동 · Claude 대화를 따라감 (지금 한국어)' 는 360 px 폰에서 시트보다 114 px 넓었다. 자동이 무엇인지는 화면에서 이 select 바로 위의 한 줄이 말한다 ('자동이면 Claude 와 나누는 대화의 언어를 따라가') */
    var sel = h('select', { id: 'set-claude-lang', 'aria-label': '방의 언어' }, [h('option', { value: 'auto', text: '자동' + (cur && !r.pin ? ' (지금 ' + LANG_NAMES[cur] + ')' : '') })].concat(Object.keys(LANG_NAMES).map(function (k) { return h('option', { value: k, text: LANG_NAMES[k] }); })));
    sel.value = r.pin && cur ? cur : 'auto';
    sel.addEventListener('change', function () {
      var v = sel.value; sel.disabled = true;
      fetch('/api/lang/' + encodeURIComponent(r.key), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang: v }) })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (j) { if (!j || !j.ok) { toast('지금은 언어를 바꿀 수 없어'); return; } r.lang = LANG_NAMES[j.lang] ? j.lang : null; r.pin = !!j.pin; save(); toast(j.pin ? '방의 언어를 정했어: ' + LANG_NAMES[j.lang] : '이제 Claude 대화의 언어를 따라가'); })
        .catch(function () { toast('지금은 언어를 바꿀 수 없어 (연결 안 됨)'); })
        .then(function () { sel.disabled = false; renderSettings(); });
    });
    frag.appendChild(h('p', { class: 'set-note', text: '방의 언어 — 문어가 남기는 글의 언어야. 자동이면 Claude 대화의 언어를 따라가.' }));
    frag.appendChild(sel);
    var sy = h('button', { type: 'button', class: 'btn sm pressable', text: '다녀온 산책 가져오기' });
    sy.addEventListener('click', function () { claudeSync(true); });
    var off = h('button', { type: 'button', class: 'btn sm pressable', text: '이 기기에서 연결 끊기' });
    off.addEventListener('click', function () {
      if (off.dataset.armed !== '1') { off.dataset.armed = '1'; off.textContent = '한 번 더 누르면 끊겨 (서버의 방은 남아)'; return; }
      S.settings.claudeRoom = null; save(); renderSettings();
    });
    frag.appendChild(h('div', { class: 'btn-row' }, [cp, sy, off]));
  }
  /* 먼 바다 문: 문어가 제안했으면 사람에게 한 번 (이 탭에서 한 번). 대답은 /api/far 로 — 모델은 이 대답을 대신할 수 없다 */
  var farPending = null, farShown = false;
  function farAsk() {
    var r = claudeRoom(), d = $('far-dialog'); if (!r || !farPending || farShown || !d) return;
    if (busy) return setTimeout(farAsk, 800);
    farShown = true;
    var ln = $('far-line');
    if (farPending.line) { ln.textContent = ''; ln.appendChild(h('span', { 'data-raw': 'model' }, [document.createTextNode(String(farPending.line).slice(0, 200))])); ln.appendChild(document.createTextNode(' · 문어가 쓴 말')); ln.hidden = false; } else ln.hidden = true;
    function answer(open) {
      $('far-open').disabled = $('far-keep').disabled = true;
      fetch('/api/far/' + encodeURIComponent(r.key), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ open: open }) })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (j) { d.close(); farPending = null; toast(j && j.ok ? (open ? '먼 바다 문을 열었어' : '알았어. 그대로 둘게') : '지금은 대답을 전하지 못했어. 다음에 다시 물을게'); if (!(j && j.ok)) farShown = false; })
        .catch(function () { d.close(); farShown = false; toast('지금은 대답을 전하지 못했어 (연결 안 됨)'); })
        .then(function () { $('far-open').disabled = $('far-keep').disabled = false; });
    }
    $('far-open').onclick = function () { answer(true); };
    $('far-keep').onclick = function () { answer(false); };
    showDialog(d);
  }
  /* 가져오기: 새 산책을 한 개씩 재생한다 (APP.importEvents 와 같은 길 · 고른 이: 모델). 바쁘면 기다린다 */
  var claudeSyncing = false;
  /* 11-18 (검증): 저장소의 자리 last 가 file 과 같거나 뒤인가 — 서버 (api/walks/[key].js 의 order) 와 같은 차례: 날짜 → 번호. 모양을 모르면 false (예전처럼 꼬리표로만 본다) */
  var WALK_FILE_RE = /^(\d{4}-\d{2}-\d{2})-(\d+)\.json$/;
  function walkDone(file, last) { var x = WALK_FILE_RE.exec(file || ''), y = WALK_FILE_RE.exec(last || ''); return !!x && !!y && (y[1] > x[1] || (y[1] === x[1] && +y[2] >= +x[2])); }
  function claudeSync(manual) {
    var r = claudeRoom(); if (!r || claudeSyncing) { if (r && manual && homeWaitOn) octToast(homeLine() + ' 다락에서 귀가를 본 뒤에 이어서 가져올게'); return; }   /* 11-24 (검토): 기다리는 동안 누르면 말없이 지나가지 않게 */
    claudeSyncing = true;
    var sent = WALK_FILE_RE.test(r.last || '') ? r.last : null;   /* 11-24 (둘째 검토): 이 줄이 아는 자리 — 받기 시작한 자리 → 이 줄이 적은 마지막 자리 (모양을 아는 것만 견준다) */
    var q = r.last ? '?after=' + encodeURIComponent(r.last) : '';
    fetch('/api/walks/' + encodeURIComponent(r.key) + q, { cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (j) {
        if (!j || !j.ok) { claudeSyncing = false; if (manual) toast('지금은 가져올 수 없어'); return; }
        if (j.far && j.far.state === 'proposed') farPending = j.far;   /* 먼 바다 문 제안 — 산책 재생이 끝난 뒤 한 번 묻는다 */
        syncFromStore();   /* 11-18 (검증): storage 이벤트를 아직 못 받은 탭 (막 보이게 된 탭) 은 낡은 S 로 같은 산책을 또 들이고 그 저장이 다른 탭의 기록을 덮었다 → 저장소의 지금 기록부터 받는다 */
        var r0 = claudeRoom();   /* 11-18: 받아 오는 사이 다른 탭이 저장하면 S 가 통째로 바뀐다 (adoptRemote) — 처음 잡은 r 은 버려진 객체일 수 있으니 늘 지금의 방에 적는다 */
        if (!r0 || r0.key !== r.key) { claudeSyncing = false; return; }
        if (typeof j.lang === 'string' || j.lang === null) { r0.lang = typeof j.lang === 'string' ? j.lang : null; r0.pin = !!j.pin; save(); }   /* 방의 언어 (설정 화면이 보여 준다) */
        var list = (j.walks || []).filter(function (w) { return w && typeof w.file === 'string' && Array.isArray(w.events) && w.events.length; });
        if (!list.length) { claudeSyncing = false; if (manual && !farPending) toast('새로 다녀온 산책이 없어'); farAsk(); return; }
        var waitTold = false;
        (function next() {
          var w = list.shift();
          if (!w) { claudeSyncing = false; if (j.more) setTimeout(function () { claudeSync(false); }, 800); else farAsk(); return; }
          (function tryImport() {
            if (busy) { if (manual && homeWaitOn && !waitTold) { waitTold = true; octToast(homeLine() + ' 다락에서 귀가를 본 뒤에 이어서 가져올게'); } return setTimeout(tryImport, 700); }
            /* 11-18 (주인: "새 주제인데 이전 포스터랑 그대로 … 저장되는 경우"): 게임이 탭 둘 (탭 + 설치한 앱) 에 열려 있으면 여기까지 온 사이 S 가 바뀌어, 예전 코드는 버려진 객체에 '어디까지 받았나' 를 적었다
               → 다음에 같은 산책을 또 받아 같은 포스터가 새 차례로 한 번 더 저장됐다. ① 지금의 방 객체에 적고 ② 이미 들어온 산책 파일은 다시 재생하지 않는다 (여행에 walk 꼬리표) */
            syncFromStore();   /* 재생을 기다린 사이 (busy) 다른 탭이 같은 산책을 들였을 수 있다 — 꼬리표를 보기 전에 저장소의 지금 기록을 받는다 */
            var cur = claudeRoom(); if (!cur || cur.key !== r.key) { claudeSyncing = false; return; }
            /* 기다린 사이 기록이 더 옛 자리의 것으로 바뀌었다 (다른 탭의 옛 파일 불러오기 — 기다리던 산책을 얹지 않은 때, adoptRemote): 남은 목록을 이으면 자리가 그 사이 산책을 건너뛴다
               → 그 기록의 자리부터 다시 받는다 (이미 들어온 산책은 꼬리표가 막는다) */
            if (sent && !walkDone(sent, cur.last)) { claudeSyncing = false; setTimeout(function () { claudeSync(false); }, 0); return; }
            var tag = (B && B.hashSeed ? B.hashSeed('walk', cur.key).toString(36) : 'w') + ':' + w.file;
            /* 11-18 (검증): 다른 탭 · 설치한 앱이 옛 빌드면 여행에 꼬리표를 안 적는다 — 그 탭이 먼저 들인 산책을 꼬리표만으로는 못 알아봐 한 번 더 들였고 (같은 포스터가 또 저장됨), 자리도 목록의 앞 파일로 되돌려 저장했다
               → 방금 받은 저장소의 자리가 이 파일과 같거나 뒤면 이미 받은 산책이다: 건너뛰고 자리는 그대로 둔다 */
            if (walkDone(w.file, cur.last)) return next();
            cur.last = w.file; if (WALK_FILE_RE.test(w.file)) sent = w.file;   /* 자리와 꼬리표는 그 여행의 첫 저장 (importEvents 안) 에 같이 나간다 — 예전엔 첫 저장 뒤에 붙여, 그 사이 탭이 닫히면 꼬리표 없는 여행이 남았다 */
            var ok = !S.trips.some(function (t) { return t && t.walk === tag; }) && importEvents(w.events, { walk: tag });
            save();   /* 재생에 실패한 기록 · 이미 들어온 기록도 다시 잡지 않게 자리를 넘긴다 (그대로 서버에 남아 있다) */
            if (!ok) return next();
            (function waitDone() { if (busy) return setTimeout(waitDone, 700); next(); })();
          })();
        })();
      }).catch(function () { claudeSyncing = false; if (manual) toast('지금은 가져올 수 없어 (연결 안 됨)'); });
  }
  /* ── 문어 선물 상자 (11-10 주인: "선물 상자 화면 · 내밀었을 때 문어의 선택 연출", docs/MINIGAMES.md §6·§7) ──
     사람은 **내밀기만** 한다. 쓸지 말지는 문어가 정한다 — 지금은 데모 규칙(시드: 날짜 · 코스튬 · 몇 번째 내밀기 · 이름)이 고르고, 그 사실을 그대로 적는다 ('데모 규칙이 고름').
     안 써도 시무룩한 연출 · 다시 조르는 문구 없음. 상으로 받은 것(종이 왕관 · 황제 망토)은 다락방 달리기 주간 상을 받았을 때만 상자에 들어온다 */
  var giftPick = null, giftBusy = false;
  function giftAwards() { try { var r = JSON.parse(localStorage.getItem('ppolppol_runner') || '{}'), a = (r.net && r.net.awards) || {}; return { paper_crown: !!(a.paper_crown && a.paper_crown.length), emperor_cape: !!(a.emperor_cape && a.emperor_cape.length) }; } catch (e) { return {}; } }
  function giftList() { var C = (typeof SCENE3D !== 'undefined' && Array.isArray(SCENE3D.COSTUMES)) ? SCENE3D.COSTUMES : [], aw = giftAwards(); return C.filter(function (c) { return !c.award || aw[c.id]; }); }
  function giftJosa(w, p) {   /* 받침대로 은/는 · 이/가 · 을/를 — world.js nameJosa 와 같은 규칙 (MEAL.josa: 숫자는 읽는 소리 · 로마자는 l · m · n · ng · 끝의 부호는 안 본다). 11-24 (둘째 검토): 'Tom가' 가 아니라 'Tom이' ('돌아왔어' 줄과 같게) */
    var s = String(w == null ? '' : w), M = window.MEAL;
    if (M && typeof M.josa === 'function' && (p === '은' || p === '이' || p === '을')) return M.josa(s, p).slice(s.length);
    var c = s.charCodeAt(s.length - 1), j = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 : 0, P = { '은': ['은', '는'], '이': ['이', '가'], '을': ['을', '를'] }[p]; return P ? (j ? P[0] : P[1]) : p;
  }
  function giftWear() { return isObj(S.settings.octWear) ? S.settings.octWear : {}; }
  function giftOffer(id) {   /* id = 코스튬 | null('맨머리도 괜찮아' — 벗어도 된다고 알려 주기) */
    if (giftBusy) return;
    var name = S.octopus.name || '문어', list = giftList(), c = null; list.forEach(function (x) { if (x.id === id) c = x; });
    if (sceneMode !== '3d' || !scene || typeof scene.setOctWear !== 'function') { toast('지금 화면에서는 내밀 수 없어'); return; }
    if (homeWaitOn) { octToast(homeLine() + ' 다락에서 귀가를 본 뒤에 내밀어 줘'); return; }   /* 11-24 (검토): 기다리는 동안 '나가 있어' 와 '돌아왔어' 가 엇갈리지 않게 */
    if (oct.state === 'away' || busy) { octToast(name + giftJosa(name, '이') + ' 나가 있어'); return; }   /* 조사는 이름 받침대로 (말랑이 · 뚜루가) */
    if (oct.state === 'sleep') { octToast(name + giftJosa(name, '이') + ' 자고 있어'); return; }
    var wear = Object.assign({}, giftWear());
    if (!c && !wear.head && !wear.back) { octToast(name + giftJosa(name, '은') + ' 아무것도 안 쓰고 있어'); return; }
    var sh = $('settings-sheet'); if (sh && sh.open) sh.close();
    /* 11-11: 문어의 대답은 그날 하루 그대로 선다 — 같은 것을 같은 날 다시 내밀어도 주사위를 새로 굴리지 않는다 (예전엔 내밀 때마다 새 주사위라, 거절해도 몇 번 누르면 '쓰기로 했어' 가 나왔다 = 문어의 선택이 아니었다).
       다른 것은 그날에도 내밀 수 있다. 시드에서 '몇 번째 누름' 을 빼서 같은 날 · 같은 물건이면 답이 같다 */
    var gk = c ? c.id : 'off', ga = isObj(S.settings.giftAsked) && S.settings.giftAsked.day === todayKey() && isObj(S.settings.giftAsked.ids) ? S.settings.giftAsked : (S.settings.giftAsked = { day: todayKey(), ids: {} });   /* ids 없는 기록(손으로 고친 · 남의 빌드) = 오늘 아무것도 안 물어봄 (11-12 검증 C16) */
    if (ga.ids[gk]) { octToast('오늘은 이미 물어봤어. 내일 또 물어볼 수 있어'); return; }
    ga.ids[gk] = 1;
    /* 11-12 (검증 F16): 답은 누른 순간에 정해 물어봤다는 표시와 같은 저장에 (쓰기로 했으면 쓰는 것까지) — 1.3 s 틈에 새로고침해도 물음만 쓰이고 답이 없는 일이 없게. 틈 뒤엔 보여 주기만 */
    var rng = mkRng(B ? B.hashSeed('gift', todayKey(), gk, name) : hash('gift|' + todayKey() + '|' + gk + '|' + name)), yes = rng() < (c ? 0.65 : 0.8), line;
    /* 11-24 (주인: "문어가 아니라 플레이어 캐릭터가 안 두르기로 했다고 잘못 출력돼"): 줄의 주어가 이름 하나뿐이고 조사도 고정 ('말랑는') 이라, 장면에 서 있는 내 캐릭터의 일로 읽혔다
       → 주어를 '문어 <이름>' 으로, 조사는 받침대로, 알림에도 '(데모 규칙이 고름)' — 누가 정했는지 (문어 · 데모 규칙) 가 줄마다 보이게 */
    var who = '문어 ' + name, wE = who + giftJosa(name, '은'), wI = who + giftJosa(name, '이'), obj = c ? c.name + giftJosa(c.name, '을') : '';
    if (c) {
      if (yes) { wear[c.slot] = c.id; line = wI + ' ' + obj + (c.slot === 'back' ? ' 두르기로 했어.' : ' 쓰기로 했어.'); }
      else line = wE + ' ' + obj + (c.slot === 'back' ? ' 안 두르기로 했어.' : ' 안 쓰기로 했어.');
    } else {
      if (yes) { wear = {}; line = wI + ' 옷장에 넣어 두기로 했어.'; } else line = wE + ' 그대로 쓰고 있기로 했어.';
    }
    if (yes) S.settings.octWear = wear;
    giftBusy = true; S.settings.giftN = (S.settings.giftN | 0) + 1; save();   /* 11-12 (검증 OW-6): questMark('gift') 는 뺐다 — '선물' 은 이번 주 할 일이 아니다 (66c8110). 11-11 (검증 W12): 물어본 것은 바로 저장 — 1.3 s 틈의 새로고침 · 다른 탭이 같은 물음을 또 연출하지 않게 */
    expressRow('idle'); bubble('…', 1200, 'think');   /* 11-15 (주인 C6 b): 평소 얼굴 (예전 curious). 들여다보는 틈 1.3 s — 고르는 과정을 보여 준다 */
    setTimeout(function () {
      giftBusy = false;
      if (yes) { scene.setOctWear(wear); refreshPortraits(); } expressRow('idle');   /* 11-15 (주인 C6 b): 데모 규칙이 고른 답이라 쓰기로 해도 평소 얼굴 (예전 happy) */   /* 11-11 (검증 W2): 안 쓴다는 답은 보통 얼굴로 (반눈 calm 은 시무룩해 보인다 — 미용실 '그대로' 와 같게, docs/SALON.md §3.4) */
      appendLogRow(ensureTodaySection(), logRow('선물', line + ' (데모 규칙이 고름)', 'c-amber', true));
      var mine = c && c.award && partOf('acc', c.id) ? (awardWardrobe(), isOwned('acc', c.id)) : false;   /* 11-24: 상은 내 옷장에도 (문어의 답과 따로) */
      if (mine) appendLogRow(ensureTodaySection(), logRow('옷장', c.name + giftJosa(c.name, '은') + ' 내 옷장에도 있어. 나도 입어 볼 수 있어.', 'c-amber', true));
      octToast(line + ' (데모 규칙이 고름)' + (mine && !yes ? ' 내 옷장엔 있어.' : ''));
    }, 1300);
  }
  function renderGift(frag) {
    var list = giftList(), wear = giftWear();
    frag.appendChild(h('h3', { text: '문어 선물 상자' }));
    frag.appendChild(h('p', { class: 'set-note', text: '내밀기만 할 수 있어. 쓸지는 문어가 정해.' }));
    var row = h('div', { class: 'filters gift-chips', role: 'group', 'aria-label': '선물 상자' });
    list.forEach(function (c) {
      var b = h('button', { type: 'button', class: 'fchip', text: c.name + (wear[c.slot] === c.id ? ' · 쓰는 중' : '') });
      chipOn(b, giftPick === c.id);
      b.addEventListener('click', function () { giftPick = giftPick === c.id ? null : c.id; row.querySelectorAll('.fchip').forEach(function (x, i) { chipOn(x, list[i].id === giftPick); }); go.disabled = !giftPick; });
      row.appendChild(b);
    });
    frag.appendChild(row);
    var go = h('button', { type: 'button', class: 'btn sm pressable', id: 'gift-go', text: '내밀기' }); go.disabled = !giftPick;
    go.addEventListener('click', function () { if (giftPick) giftOffer(giftPick); });
    var off = h('button', { type: 'button', class: 'btn sm pressable', id: 'gift-off', text: '옷장에 넣어둘까?' });   /* 11-10 주인: '벗어 볼래? 권하기' 는 어감이 어색 — 주인이 고른 말 '옷장에 넣어둘까?' (벗으라고 시키는 말이 아니라 묻는 말) */
    off.addEventListener('click', function () { giftOffer(null); });
    frag.appendChild(h('div', { class: 'btn-row' }, [go, off]));
  }
  /* [크게 보기] (12-10): 1× → 1.41× → 2× → 1×. 셈은 js/zoom-step.js (전역 ZOOMSTEP), 장면은 zoomTo(N) 을 받는다.
     빠르게 연달아 눌러도 차례가 이어진다 — 이징이 끝나기 전엔 pan().zoom 이 아직 앞 칸이라 지난 목표 (zoomGoal) 에서 센다.
     돌려준 = 새 배율 (못 바꿨으면 0) */
  var zoomGoal = 0;
  function zoomCycle() {
    if (sceneMode !== '3d' || !scene || typeof scene.zoomTo !== 'function' || typeof scene.pan !== 'function') return 0;
    if (!window.ZOOMSTEP) return 0;
    var pan = scene.pan(), cur = pan && pan.zoom;
    var from = (zoomGoal && Math.abs(zoomGoal - cur) > 0.03) ? zoomGoal : cur;
    var f = ZOOMSTEP.next(from);
    var n = ZOOMSTEP.targetN(pan, f);
    if (!n) return 0;
    zoomGoal = f;
    scene.zoomTo(n);
    return f;
  }
  function renderSettings() {
    var body = $('set-body'); if (!body) return;
    setSecRead(body);   /* 11-21: 접힌 · 펼친 구역을 그대로 (다시 그리기 전에 읽는다 — toggle 은 늦게 온다) */
    var frag = document.createDocumentFragment();
    renderGift(frag);   /* 문어 선물 상자 (맨 위) */
    colorRows(frag);   /* 맨 위 문어 색 (거울 전엔 없음) */
    renderPlayerParts(frag);   /* 내 모습 — 문어 색 바로 아래 */
    if (window.AUDIO) AUDIO.on('room_sheet', { frag: frag });   /* 소리: '켜기' 체크 칸 + 음악·효과음 크기 (js/audio.js — 훅 이름은 예전 그대로) */
    frag.appendChild(h('h3', { text: '화면' }));
    var sel = h('select', { id: 'set-motion' }, [h('option', { value: 'auto', text: '기기 설정 따르기' }), h('option', { value: 'reduce', text: '모션 줄이기' })]);
    sel.value = S.settings.motion || 'auto';
    sel.addEventListener('change', function () { S.settings.motion = sel.value; save(); applyMotion(); });
    frag.appendChild(h('label', { class: 'set' }, [h('span', { text: '모션' }), sel]));
    if (window.HAPTICS && HAPTICS.supported()) {   /* 11-15 5차 (주인: 진동 기본 켬 · 설정에서 끄기). 웹 진동이 안 되는 기기 (아이폰 사파리) 엔 칸을 두지 않는다 — 눌러도 아무 일 없는 칸이라 */
      var hp = h('input', { type: 'checkbox', id: 'set-haptics' }); hp.checked = HAPTICS.on();
      hp.addEventListener('change', function () { HAPTICS.set(hp.checked); if (hp.checked) HAPTICS.buzz('tick'); });
      frag.appendChild(h('label', { class: 'set' }, [h('span', { text: '진동' }), hp]));
    }
    if (sceneMode === '3d' && scene && typeof scene.setLook === 'function') {
      var stSel = h('select', { id: 'set-style' }, [
        h('option', { value: 'toy', text: '부드러운 동화' }),
        h('option', { value: 'pixel', text: '레트로 도트' })
      ]);
      stSel.value = lookStyle();
      var shSel = h('select', { id: 'set-shader' }, SHADERS_UI.map(function (it) { return h('option', { value: it[0], text: it[1] }); }));
      shSel.value = lookShader();
      shSel.disabled = (lookStyle() === 'pixel');
      shSel.addEventListener('change', function () { setLookShader(shSel.value); });
      stSel.addEventListener('change', function () { setLookStyle(stSel.value); var pfEl = $('set-pixel'); if (pfEl) pfEl.checked = pixelFont(); shSel.disabled = (lookStyle() === 'pixel'); });
      frag.appendChild(h('label', { class: 'set' }, [h('span', { text: '화면 스타일' }), stSel]));
      frag.appendChild(h('label', { class: 'set' }, [h('span', { text: '분위기 필터 (셰이더)' }), shSel]));
    }
    var pf = h('input', { type: 'checkbox', id: 'set-pixel' }); pf.checked = pixelFont();
    pf.addEventListener('change', function () { S.settings.pixelFont = pf.checked; S.settings._pfSet = true; save(); applyFont(); });
    frag.appendChild(h('label', { class: 'set' }, [h('span', { text: '픽셀 글꼴' }), pf]));
    var cb = h('input', { type: 'checkbox', id: 'set-thumbs' }); cb.checked = S.settings.thumbs !== false;
    cb.addEventListener('change', function () { S.settings.thumbs = cb.checked; save(); renderWall(); renderAlbum(); });
    frag.appendChild(h('label', { class: 'set' }, [h('span', { text: '포스터 썸네일' }), cb]));
    /* 12-10: [크게 보기] · [가운데로] — 핀치 · 두 손가락 밀기를 못 하는 사람을 위한 길 (WCAG 2.5.1 · INTERIOR_MODE §3.5).
       설정 시트는 장면 위에 걸치므로 누르는 즉시 뒤 장면이 바뀌는 것이 보인다. 3D 장면일 때만 (2D 는 줌이 없다) */
    if (sceneMode === '3d' && scene && typeof scene.zoomTo === 'function' && typeof scene.pan === 'function') {
      var zBtn = h('button', { type: 'button', class: 'btn sm pressable', id: 'set-zoom', text: '크게 보기' });
      zBtn.addEventListener('click', function () { zoomCycle(); });
      var cBtn = h('button', { type: 'button', class: 'btn sm pressable', id: 'set-center', text: '가운데로' });
      cBtn.addEventListener('click', function () { if (scene && typeof scene.recenter === 'function') scene.recenter(); });
      frag.appendChild(h('div', { class: 'set set-screen', role: 'group', 'aria-label': '장면 화면' }, [h('span', { text: '장면' }), zBtn, cBtn]));
    }
    if (window.GUIDE && GUIDE.active()) GUIDE.settingsRows(frag, { busy: busy });   /* 12-11 설정 › 안내 두 줄 (js/guide.js 가 붙인다): [처음 안내 다시 보기] · 버튼 안내 켬/끔 */
    claudeSection(frag);   /* 내 Claude 와 연결 (원격 뽈뽈 방) */
    frag.appendChild(h('h3', { text: '기록' }));
    frag.appendChild(h('p', { class: 'set-stats', id: 'set-stats', text: statsLine() }));
    var keepL = keepLine(); if (keepL) frag.appendChild(h('p', { class: 'help set-keep', id: 'set-keep', text: keepL }));   /* 12-11: 아이폰에서만 (js/keep-save.js) */
    var file = h('input', { type: 'file', accept: 'application/json,.json', id: 'set-import' });
    file.addEventListener('change', function () { var f = file.files && file.files[0]; if (!f) return; var fr = new FileReader(); fr.onload = function () { importJSON(fr.result); }; fr.readAsText(f); });
    var resetBtn = h('button', { type: 'button', class: 'btn sm danger', id: 'set-reset', text: '전체 초기화' });
    var armed = false, armTimer = null;
    resetBtn.addEventListener('click', function () {
      if (!armed) { armed = true; resetBtn.textContent = '정말? 다시 누르면 지워져'; armTimer = setTimeout(function () { armed = false; resetBtn.textContent = '전체 초기화'; }, 4000); return; }
      clearTimeout(armTimer); resetAll();
    });
    /* 불러오기: 브라우저 글자('파일 선택') 대신 옆 '내보내기'와 같은 버튼. 입력은 그대로(Tab · Space/Enter · change), 링은 라벨에 (css) */
    frag.appendChild(h('div', { class: 'set-data' }, [h('button', { type: 'button', class: 'btn sm', id: 'set-export', text: '내보내기', onclick: exportJSON }), h('label', { class: 'btn sm file-btn' }, ['불러오기', file]), resetBtn]));
    frag.appendChild(h('h3', { text: '누가 고르나', id: 'set-who-h' }));
    frag.appendChild(h('p', { class: 'set-who', id: 'set-who', text: WHO_LINE }));
    if (window.GUIDE && GUIDE.active()) frag.appendChild(h('p', { class: 'set-who', id: 'set-who-guide', text: GUIDE.TEXT.who }));   /* TUTORIAL §5.1: 안내 NPC 줄은 하나 */
    /* 팔레트(즉흥·Apollo·Endesga·Resurrect)는 장면 색 실험용 — 플레이어에겐 뜻이 없다 (주인 11-07: '무슨 버튼인지 모르겠어'). 개발 모드에서만 */
    if (DEV) {
      frag.appendChild(h('h3', { text: '팔레트' }));
      frag.appendChild(h('p', { class: 'help', text: sceneMode === '3d' ? '개발용 · 장면 색 팔레트' : '2D 장면에서는 적용 안 돼.' }));
      frag.appendChild(paletteChips('set-pal'));
    }
    /* 맨 아래 조용한 글자 링크 하나: 만든 것들 (credits.html — 부엌 소리 CC BY 크레딧 · CC0 녹음 · 글꼴 · three.js). 글자는 작아도 누르는 곳 44px */
    frag.appendChild(h('p', { class: 'help set-credits' }, [h('a', { href: 'credits.html', id: 'set-credits', text: '만든 것들', style: 'display:inline-block;padding:12px 4px;margin:-6px 0 -12px' })]));
    body.innerHTML = ''; body.appendChild(setSecFold(frag));
  }
  /* 설정 › 내 모습 (docs/PLAYER_PARTS.md §3): 제목 옆 초상(3D 장면이 playerPortrait 를 주면 64×64 캔버스를 96px 로 · 2D 면 한 줄 안내) + 한 줄 = 지금 모습 한마디 · '모습 바꾸기'.
     고르는 건 옷장(#look-sheet · 아래 renderLook)에서 — 11-09 주인 "외관도 이런 느낌 ui로 각 항목별로 고를 수 있게 카테고리 나눠도 좋을 듯". 글자에 이모지·기호 없음 */
  function renderPlayerParts(frag) {
    var head = h('div', { class: 'set-parts-h' }, [h('h3', { text: '내 모습' })]);
    var port = null;
    if (sceneMode === '3d' && scene && typeof scene.playerPortrait === 'function') { port = h('canvas', { class: 'pl-port', id: 'set-pl-port', width: '64', height: '64', role: 'img', 'aria-label': '내 모습 미리보기' }); head.appendChild(port); }
    frag.appendChild(head);
    if (sceneMode !== '3d') frag.appendChild(h('p', { class: 'help set-parts-note', id: 'set-parts-note', text: '2D 장면엔 미리보기가 없어. 고른 건 저장돼.' }));
    var sum = h('span', { id: 'set-look-sum', class: 'sr-only' }), open = h('button', { type: 'button', class: 'btn sm pressable', id: 'set-look-open', 'aria-haspopup': 'dialog', text: '모습 바꾸기' });
    open.addEventListener('click', lookFromSettings);
    frag.appendChild(h('div', { class: 'set set-look' }, [sum, open]));
    function drawPort() {   /* 장면 초상은 캐시라 첫 장만 느리다 (≈ 문어 portrait). 못 그리면 캔버스를 치운다 (빈 네모를 두지 않는다) */
      if (!port) return;
      requestAnimationFrame(function () {
        if (!port) return;
        try { var src = scene.playerPortrait({ bg: PORT.bg }), cx = port.getContext('2d'); cx.clearRect(0, 0, 64, 64); if (src) cx.drawImage(src, 0, 0); else throw new Error('빈 초상'); }
        catch (e) { console.warn('[app] playerPortrait', e); if (port.parentNode) port.remove(); port = null; }
      });
    }
    LOOK.onChange = function () { var t = lookSummary(); sum.textContent = t; if (port) port.setAttribute('aria-label', '내 모습 미리보기' + (t ? ': ' + t : '')); drawPort(); };   /* 11-15 (주인 답): 보이는 한마디 '단발 · 원피스 · 리본' 은 뺐다 (초상이 보여 준다) — 읽어 주기에는 남김 */   /* 옷장이 닫힐 때도 부른다 (bind 의 close) */
    LOOK.onChange();
  }
  /* 내 모습 옷장 (#look-sheet · docs/PLAYER_PARTS.md §3): 왼쪽 갈래 탭 여섯(tablist — 화살표 · Home · End, 고르면 바로 바뀐다) · 가운데 물건 타일(tabpanel) · 오른쪽 전신 미리보기(앞 · 뒤).
     타일 그림 = 지금 모습에서 그 한 가지만 바꿔 입은 내 캐릭터 (scene.playerShot — 갈래마다 구도가 다르다: secs 의 셋째 값). 그래서 하나 고르면 보이는 타일을 다시 그린다 (장면 쪽 캐시라 본 건 바로).
     한 프레임에 6ms 어치만 그려 손가락을 막지 않는다. 색은 .preset 동그라미. 2D 장면이면 그림 없이 글자 타일 + 안내 한 줄 (고른 건 저장된다).
     고른 표시: .on + aria-pressed (chipOn). 타일을 누르면 setPlayerPart → 방의 캐릭터도 바로 바뀐다 */
  var LOOK_TABS = [
    { id: 'hair', name: '머리', icon: 'look/hair', secs: [['hair', '모양', 'hair'], ['bangs', '앞머리', 'head'], ['hairColor', '색']] },
    { id: 'eyes', name: '눈', icon: 'look/eyes', secs: [['eyes', '모양', 'face'], ['eyeColor', '색'], ['brow', '눈썹', 'face']] },
    { id: 'face', name: '얼굴', icon: 'look/face', secs: [['skin', '피부색'], ['nose', '코', 'face'], ['mouth', '입', 'face'], ['cheek', '볼', 'face']] },
    { id: 'outfit', name: '옷', icon: 'look/outfit', secs: [['body', '몸', 'body'], ['outfit', '옷', 'body']] },
    { id: 'shoes', name: '신발', icon: 'look/shoes', secs: [['shoes', '신발', 'feet']] },
    { id: 'acc', name: '장식', icon: 'look/acc', secs: [['acc', '장식', 'head']] }
  ];
  var LOOK = { tab: 'hair', back: false, raf: 0, queue: [], onChange: null, ro: null };
  function lookCanShot() { return sceneMode === '3d' && !!scene && typeof scene.playerShot === 'function'; }
  function lookNarrow() { return !!(window.matchMedia && window.matchMedia('(max-width: 359px)').matches); }   /* css: 이 폭부터 탭이 위 가로 줄 */
  function lookTab(id) { for (var i = 0; i < LOOK_TABS.length; i++) if (LOOK_TABS[i].id === id) return LOOK_TABS[i]; return LOOK_TABS[0]; }
  function lookCatName(cat) { for (var i = 0; i < PLAYER_CATS.length; i++) if (PLAYER_CATS[i][0] === cat) return PLAYER_CATS[i][1]; return cat; }
  function lookPartName(cat, id) { var l = playerParts()[cat] || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i].name; return ''; }
  function lookSummary() {   /* 설정 줄의 한마디: 머리 · 옷 · 장식 (없음은 뺀다) */
    var c = S.settings.player, out = [];
    ['hair', 'outfit', 'acc'].forEach(function (k) { var n = c[k] === 'none' ? '' : lookPartName(k, c[k]); if (n) out.push(n); });
    return out.join(' · ');
  }
  function lookEyeNote() { var n = $('look-eye-note'), c = S.settings.player, bn = $('look-brow-note'); if (bn) { bn.textContent = c.bangs === 'full' ? '일자 앞머리는 눈썹을 가려' : ''; bn.hidden = c.bangs !== 'full'; }   /* 11-21 (검증): 일자 앞머리 밑에선 눈썹 넷이 같은 그림이다 — 까닭을 한 줄로 */
    if (n) n.textContent = (c.eyes === 'smile' || c.eyes === 'dot') ? '이 눈 모양은 눈 색이 안 보여' : '눈 색은 크게 봐야 잘 보여'; }
  function lookNow() {   /* 미리보기 그림 이름 = 앞 · 뒤 + 이 갈래에서 지금 고른 것들. 11-15 (검증 T-6): 그림 밑 한 줄 ('단발 · 삐죽 ·' / '금발' 로 점이 매달렸다) 은 뺐다 — 그림이 보여 준다, 읽어 주기에는 남김 */
    var cv = $('look-stage-cv'); if (!cv) return;
    var c = S.settings.player, t = lookTab(LOOK.tab).secs.map(function (sec) { return c[sec[0]] === 'none' ? sec[1] + ' 없음' : lookPartName(sec[0], c[sec[0]]); }).join(' · ');
    cv.setAttribute('aria-label', (LOOK.back ? '내 모습 뒷모습' : '내 모습 앞모습') + (t ? ': ' + t : ''));
  }
  var LOOK_WBR = { '긴생머리': 2, '포니테일': 2, '옆가르마': 1, '야구점퍼': 2, '체크셔츠': 2, '동글안경': 2, '고양이귀': 3, '밀짚모자': 2, '고깔모자': 2, '꽁지머리': 2, '바람막이': 2, '야구모자': 2, '네모안경': 2 };   /* 11-15 (검증 T-3): 넉 자 이름은 좁은 타일에서 잘리지 않고 낱말 마디에서 두 줄로 (마디 없는 이름이 생기면 여기에 — 아니면 글자 중간에서 끊긴다) */
  function lookNameNodes(n) { var i = LOOK_WBR[n]; return i ? [n.slice(0, i), h('wbr'), n.slice(i)] : [n]; }
  function lookDrawStage() {
    var cv = $('look-stage-cv'); if (!cv || !lookCanShot()) return;
    lookNow();
    try { var src = scene.playerShot({ frame: LOOK.back ? 'back' : 'full', shared: true }), cx = cv.getContext('2d'); if (!src) throw new Error('빈 전신'); cx.clearRect(0, 0, 64, 96); cx.drawImage(src, 0, 0); }
    catch (e) { console.warn('[app] playerShot', e); }
  }
  function lookThumbStep() {
    LOOK.raf = 0;
    var d = $('look-sheet'), t0 = performance.now();
    if (!d || !d.open || !lookCanShot()) { LOOK.queue = []; return; }
    while (LOOK.queue.length && performance.now() - t0 < 6) {
      var b = LOOK.queue.shift(), cv = b.querySelector('.look-thumb');
      if (!cv || !document.contains(b)) continue;
      try {
        var look = {}; look[b.dataset.part] = b.dataset.id;
        var src = scene.playerShot({ look: look, frame: b._frame || 'head', shared: true });
        if (!src) throw new Error('빈 그림');
        var cx = cv.getContext('2d'); cx.clearRect(0, 0, 32, 32); cx.drawImage(src, 0, 0); cv.dataset.drawn = '1';
      } catch (e) { console.warn('[app] playerShot', e); cv.remove(); }
    }
    if (LOOK.queue.length) LOOK.raf = requestAnimationFrame(lookThumbStep);
  }
  function lookQueueThumbs() {
    var box = $('look-items');
    LOOK.queue = (box && lookCanShot()) ? [].slice.call(box.querySelectorAll('.look-tile')) : [];
    if (LOOK.queue.length && !LOOK.raf) LOOK.raf = requestAnimationFrame(lookThumbStep);
  }
  function lookMoreSync() {   /* 고를 것 칸 아래에 굴릴 것이 남았으면 #look-body.more (css: 아래 가장자리 띠 + 화살) — 굴림 막대를 숨겼으니 '더 있다' 를 이걸로 알린다.
                                 칸 크기가 바뀔 때마다 불리니 탭 줄의 방향(aria-orientation — 좁은 폭에선 가로 줄)도 여기서 맞춘다 */
    var body = $('look-body'), it = $('look-items'), rail = $('look-rail'); if (!body || !it) return;
    if (rail) rail.setAttribute('aria-orientation', lookNarrow() ? 'horizontal' : 'vertical');
    body.classList.toggle('more', it.scrollHeight - it.clientHeight - it.scrollTop > 4);
  }
  function lookPick(cat, id) {
    if (WARD_CATS.some(function (k) { return k[0] === cat; }) && partOf(cat, id) && !isOwned(cat, id)) { var px = partOf(cat, id); toast(px.award ? '다락방 달리기 주간 상으로 받아.' : '마을 옷가게에서 팔아.'); return; }   /* 11-24: 옷장에서는 가진 것만 — 입어 보기는 옷가게에서 */
    var was = normalizePlayer(S.settings.player)[cat];
    if (!setPlayerPart(cat, id)) return;
    var box = $('look-items'), c = S.settings.player;
    if (box) box.querySelectorAll('[data-part="' + cat + '"][data-id]:not(.locked)').forEach(function (q) { chipOn(q, q.dataset.id === c[cat]); });   /* 잠긴 칸은 고를 수 없어 눌림 표시도 없다 (11-28 검토: 고를 때마다 잠긴 칸에 aria-pressed false 가 붙었다) */
    lookEyeNote(); lookNow(); lookDrawStage(); lookQueueThumbs();
    var got = /^(outfit|shoes|acc)$/.test(cat) && c[cat] !== was ? setsCheck() : ''; if (got) toast('세트 도감에 적었어: ' + got);   /* 11-12 (검증 C14): 세트는 옷 · 신발 · 장식이 바뀌었을 때만 본다 (기본 옷이 곧 '다락방 차림' 이라 머리만 바꿔도 적혔다) */
  }
  function lookRenderItems() {
    var box = $('look-items'); if (!box) return;
    var t = lookTab(LOOK.tab), P = playerParts(), c = S.settings.player, shot = lookCanShot(), multi = t.secs.length > 1, frag = document.createDocumentFragment();
    box.setAttribute('aria-labelledby', 'look-tab-' + t.id);
    if (!shot) frag.appendChild(h('p', { class: 'help look-note', id: 'look-note', text: '2D 장면엔 미리보기가 없어. 고른 건 저장돼.' }));
    t.secs.forEach(function (sec) {
      var cat = sec[0], isColor = cat === 'hairColor' || cat === 'eyeColor';
      if (multi) frag.appendChild(h('h3', { class: 'look-sec', text: sec[1] }));
      var grp = h('div', { class: isColor ? 'look-colors' : 'look-tiles', role: 'group', 'aria-label': multi ? lookCatName(cat) : t.name, 'data-part': cat });
      var list = P[cat], lockBox = null;
      if (isColor) list = list.filter(function (x) { return isOwned(cat, x.id); }).concat(list.filter(function (x) { return !isOwned(cat, x.id); }));   /* 11-28: 가진 색 동그라미가 먼저, 아직 없는 미용실 색은 그 아래 줄 */
      list.forEach(function (x) {
        var b;
        if (isColor && !isOwned(cat, x.id)) {   /* 11-28 미용실에서만 파는 색 (주인: "미리 보여주지 말고 이름만"): 색 동그라미 없이 이름 + 자물쇠 — 색 값은 마디 어디에도 두지 않는다. 누르면 어디서 구하는지 한 줄 */
          if (!lockBox) lockBox = h('div', { class: 'look-tiles look-hc-locks', 'data-part': cat });   /* 색 동그라미 묶음 바로 아래의 타일 격자 (다른 잠긴 칸과 같은 두 줄 맞춤) — 묶음 (role=group) 은 가진 색만 */
          b = h('button', { type: 'button', class: 'look-tile locked', 'data-part': cat, 'data-id': x.id }, [h('span', { class: 'look-name' }, lookNameNodes(x.name)), h('span', { class: 'look-lock' }, [h('span', { class: 'sr-only', text: '잠김' })])]);
          b.addEventListener('click', function () { toast('마을 미용실에서 팔아.'); }); lockBox.appendChild(b); return;
        }
        if (isColor) { b = h('button', { type: 'button', class: 'preset pl-color', 'data-part': cat, 'data-id': x.id, 'data-hex': x.hex || null, title: x.name, 'aria-label': x.name }); b.style.background = x.hex || 'var(--panel2)'; }
        else {
          var lock = !isOwned(cat, x.id);   /* 아직 없는 물건 = 잠긴 칸 — 11-24 (주인: "옷가게에서 파는 것들은 미리 보여주지 말고 이름만 보여주고 사고 입어보는 건 옷가게에서"): 그림 · 값 없이 이름 + 자물쇠. 누르면 어디서 구하는지 한 줄 */
          b = h('button', { type: 'button', class: 'look-tile' + (lock ? ' locked' : ''), 'data-part': cat, 'data-id': x.id }, [shot && !lock ? h('canvas', { class: 'look-thumb', width: '32', height: '32', 'aria-hidden': 'true' }) : null, h('span', { class: 'look-name' }, lookNameNodes(x.name)),
            lock ? h('span', { class: 'look-lock' }, [h('span', { class: 'sr-only', text: '잠김' })]) : null]);
          b._frame = LOOK_FRAME[cat + ':' + x.id] || sec[2];
          if (lock) { b.addEventListener('click', function () { toast(x.award ? '다락방 달리기 주간 상으로 받아.' : '마을 옷가게에서 팔아.'); }); grp.appendChild(b); return; }
        }
        chipOn(b, c[cat] === x.id);
        b.addEventListener('click', function () { lookPick(cat, x.id); });
        grp.appendChild(b);
      });
      frag.appendChild(grp); if (lockBox) frag.appendChild(lockBox);
      if (cat === 'eyeColor') frag.appendChild(h('p', { class: 'help look-eye-note', id: 'look-eye-note' }));
      if (cat === 'brow') frag.appendChild(h('p', { class: 'help look-eye-note', id: 'look-brow-note', hidden: 'hidden' }));
    });
    box.innerHTML = ''; box.appendChild(frag); box.scrollTop = 0;
    lookEyeNote(); lookNow(); lookQueueThumbs(); lookMoreSync();
  }
  function lookSelectTab(id, focus) {
    var rail = $('look-rail'); if (!rail) return;
    LOOK.tab = lookTab(id).id;
    rail.querySelectorAll('.look-tab').forEach(function (b) {
      var on = b.dataset.tab === LOOK.tab;
      b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    lookRenderItems();
  }
  function lookRailKey(e) {   /* tablist: 화살표(세로 · 가로 둘 다) · Home · End — 포커스가 가면 바로 고른다 */
    var n = LOOK_TABS.length, i = LOOK_TABS.indexOf(lookTab(LOOK.tab)), j;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') j = (i + 1) % n;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') j = (i + n - 1) % n;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = n - 1;
    else return;
    e.preventDefault(); e.stopPropagation();
    lookSelectTab(LOOK_TABS[j].id, true);
  }
  function renderLook() {
    var body = $('look-body'); if (!body) return;
    var shot = lookCanShot(), frag = document.createDocumentFragment();
    body.classList.toggle('no-shot', !shot);
    var rail = h('div', { class: 'look-rail', id: 'look-rail', role: 'tablist', 'aria-label': '고를 갈래', 'aria-orientation': lookNarrow() ? 'horizontal' : 'vertical' });
    LOOK_TABS.forEach(function (t) {
      var b = h('button', { type: 'button', class: 'look-tab', id: 'look-tab-' + t.id, role: 'tab', 'data-tab': t.id, 'aria-selected': 'false', 'aria-controls': 'look-items', tabindex: '-1' }, [ico(t.icon, 'look-tab-ico'), h('span', { class: 'look-tab-lbl', text: t.name })]);
      b.addEventListener('click', function () { lookSelectTab(t.id, false); });
      rail.appendChild(b);
    });
    rail.addEventListener('keydown', lookRailKey);
    frag.appendChild(rail);
    var items = h('div', { class: 'look-items', id: 'look-items', role: 'tabpanel' });
    items.addEventListener('scroll', lookMoreSync, { passive: true });
    frag.appendChild(items);
    frag.appendChild(h('div', { class: 'look-more', 'aria-hidden': 'true' }));
    if (LOOK.ro) LOOK.ro.disconnect();
    if (window.ResizeObserver) { LOOK.ro = LOOK.ro || new ResizeObserver(lookMoreSync); LOOK.ro.observe(items); }   /* 시트가 열리며 칸 크기가 정해질 때 · 화면을 돌릴 때 */
    if (shot) {
      var turn = h('button', { type: 'button', class: 'btn sm pressable', id: 'look-turn', text: LOOK.back ? '앞 보기' : '뒤 보기' });
      turn.addEventListener('click', function () { LOOK.back = !LOOK.back; turn.textContent = LOOK.back ? '앞 보기' : '뒤 보기'; lookDrawStage(); });
      frag.appendChild(h('div', { class: 'look-stage' }, [h('canvas', { class: 'look-stage-cv', id: 'look-stage-cv', width: '64', height: '96', role: 'img', 'aria-label': '내 모습 앞모습' }), turn]));
    }
    body.innerHTML = ''; body.appendChild(frag);
    lookSelectTab(LOOK.tab, false);
    lookDrawStage();
  }
  function openLook() {
    var d = $('look-sheet'); if (!d) return;
    if (!d.open) { sheetDragReset(d); d._openedAt = performance.now(); LOOK.back = false; questMark('look'); }   /* 열 때마다 제자리 · 앞모습부터 (갈래는 마지막에 보던 대로) */
    awardWardrobe();   /* 11-24: 받은 주간 상은 내 옷장에 (열 때마다 본다 — 달리기는 다른 화면에서 끝난다) */
    renderLook();
    showDialog(d);
    lookMoreSync();
  }
  function lookFromSettings() {   /* 12-01 (P0-7 · 판 두 겹 줄이기): 설정의 '모습 바꾸기' 는 설정을 먼저 닫고 옷장을 연다. 옷장이 닫히면 설정으로 돌아가지 않고 장면으로 · 포커스는 설정 단추 (선물 내밀기 giftOffer 와 같은 틀) */
    var sh = $('settings-sheet'), b = $('btn-settings');
    if (sh && sh.open) { sh._opener = null; sh.close(); }   /* 설정의 닫힘이 늦게 와서 포커스를 옮기지 않게 */
    openLook();
    var d = $('look-sheet'); if (d && d.open && b && !b.hidden) d._opener = b;
  }
  function openSettings() {
    var d = $('settings-sheet'); if (!d) return;
    if (!d.open) { sheetDragReset(d); d._openedAt = performance.now(); }   /* 열 때마다 제자리에서 (끌어 닫은 뒤에도) */
    renderSettings();
    showDialog(d);
  }
  /* 설정 · 앨범 시트: 손잡이를 아래로 끌어 닫기 (docs/research/polish-from-starred-repos.md 7 · 수치는 vaul constants: 25% · 0.4px/ms · 500ms cubic-bezier(.32,.72,0,1)).
     잡는 곳은 손잡이와 시트 머리 띠뿐이다 (손잡이 ::before 가 시트 맨 위 폭 전체를 덮는다, css/style.css 끝 블록). 굴러가는 본문은 잡지 않는다.
     아래로는 손가락을 1:1 로 따라오고(픽셀 테마는 2px 격자로), 위로는 고무줄처럼 최대 8px 만 간다.
     놓을 때 시트 높이의 25% 이상 끌었거나 아래로 0.4px/ms 넘게 튕겼으면 close(). 아니면 500ms 에 제자리로 (모션 감소면 바로).
     연 뒤 500ms 동안과, 본문이 굴러가 있을 때(scrollTop !== 0)는 무시한다. 닫기 버튼 · Esc · 바깥 탭(clickedOutside · closedby)은 그대로 */
  var SHEET_CLOSE = 0.25, SHEET_FLICK = 0.4, SHEET_LOCK = 500, SHEET_BACK = 500, SHEET_EASE = 'cubic-bezier(.32,.72,0,1)', SHEET_UP = 8;
  var linearEase = null;
  /* cubic-bezier(.32,.72,0,1) 의 값 (시간 x → 진행 y). x 쪽 둘째 점이 0 이라 그 항은 빠진다 */
  function sheetCurve(x) {
    var lo = 0, hi = 1, s = x, u;
    for (var i = 0; i < 30; i++) { u = 1 - s; var xs = 3 * u * u * s * 0.32 + s * s * s; if (Math.abs(xs - x) < 1e-7) break; if (xs < x) lo = s; else hi = s; s = (lo + hi) / 2; }
    u = 1 - s; return 3 * u * u * s * 0.72 + 3 * u * s * s + s * s * s;
  }
  /* 픽셀 테마의 제자리 돌아가기: 같은 500ms 곡선을 한 프레임(16ms)마다 재서 2px 격자로 반올림한 계단 linear().
     돌아가는 동안에도 시트가 격자 밖에 서지 않는다 (--ease-px 와 같은 생각). linear() 가 없으면 2px 씩 고른 steps() */
  function sheetPxEase(from, ms) {
    if (linearEase === null) linearEase = !!(window.CSS && CSS.supports && CSS.supports('transition-timing-function', 'linear(0, 1)'));
    if (!linearEase) return 'steps(' + Math.max(1, Math.round(Math.abs(from) / 2)) + ', jump-end)';
    var n = Math.max(2, Math.round(ms / 16)), out = [], prev = null, t0 = 0;
    for (var k = 1; k <= n; k++) {
      var y = Math.round(from * (1 - sheetCurve(k / n)) / 2) * 2, p = y === 0 ? 1 : 1 - y / from;   /* 칸의 끝에서 잰 값 → 놓자마자 움직인다 */
      if (prev !== null && p !== prev) { out.push(prev + ' ' + (t0 * 100 / n).toFixed(3) + '% ' + ((k - 1) * 100 / n).toFixed(3) + '%'); t0 = k - 1; }
      prev = p;
    }
    out.push(prev + ' ' + (t0 * 100 / n).toFixed(3) + '% 100%');
    return 'linear(' + out.join(', ') + ')';
  }
  function sheetDragReset(d) {
    d.classList.remove('dragging');
    ['transform', 'transition', 'animation'].forEach(function (k) { d.style.removeProperty(k); });
  }
  function bindSheetDrag(id) {   /* 설정 · 추억 앨범 시트 (열 때 d._openedAt) */
    var d = $(id), hd = d && d.querySelector('.handle'); if (!hd) return;
    var g = null, backTimer = 0, eatClickUntil = 0;
    /* 이벤트가 실제로 난 때 — 메인 스레드가 밀려 이벤트가 몰려 와도 속도는 손가락 그대로 */
    function stamp(e) { var t = e.timeStamp; return t > 0 && t < 1e11 ? t : performance.now(); }
    function nowY() { var m = getComputedStyle(d).transform; try { return m && m !== 'none' && typeof DOMMatrix === 'function' ? new DOMMatrix(m).m42 : 0; } catch (err) { return 0; } }
    function place(off) {
      var y = off >= 0 ? off : -SHEET_UP * (1 - 1 / (1 + -off / 40));   /* 위로는 고무줄 */
      y = pixelFont() ? Math.round(y / 2) * 2 : Math.round(y);           /* 픽셀 테마: 2px 격자 */
      d.style.transform = y ? 'translateY(' + y + 'px)' : 'none';
    }
    function settle() { d.style.removeProperty('transition'); d.style.removeProperty('transform'); }
    function track(q, e) {
      var t = stamp(e);
      q.off = q.base + e.clientY - q.y0; q.s.push({ t: t, y: e.clientY });
      while (q.s.length > 2 && t - q.s[0].t > 100) q.s.shift();   /* 속도는 마지막 100ms 로 */
    }
    hd.addEventListener('pointerdown', function (e) {
      if (!d.open || !e.isPrimary || e.button !== 0) return;
      if (g) release({ pointerId: g.id }, true);   /* 떼는 소식을 못 받은 지난 끌기(창 전환 등)는 제자리로 돌리고 새로 */
      if (stamp(e) - (d._openedAt || 0) < SHEET_LOCK || d.scrollTop !== 0) return;   /* 막 열렸거나(손가락이 닿은 때 기준) 본문이 굴러가 있으면 스크롤이 먼저 */
      clearTimeout(backTimer);
      var base = Math.max(0, nowY());   /* 돌아가는 도중에 다시 잡으면 그 자리에서 */
      g = { id: e.pointerId, y0: e.clientY, base: base, off: base, s: [{ t: stamp(e), y: e.clientY }] };
      try { hd.setPointerCapture(e.pointerId); } catch (err) { /* 이미 끝난 포인터 */ }
      /* 여는 애니메이션(sheet-in · dlg-in, fill both)이 transform 을 붙잡고 있어 끈다. 다 끝난 뒤라 모양은 같고, 닫힐 때(sheetDragReset) 되돌린다 */
      d.style.animation = 'none'; d.style.transition = 'none';
      place(base);
      d.classList.add('dragging');
      if (e.pointerType === 'mouse') e.preventDefault();   /* 마우스로 끌 때 글자 선택 없이 */
    });
    hd.addEventListener('pointermove', function (e) { if (g && e.pointerId === g.id) { track(g, e); place(g.off); } });
    function release(e, cancelled) {
      if (!g || e.pointerId !== g.id) return;
      var q = g; g = null;
      if (!cancelled) track(q, e);
      try { if (hd.hasPointerCapture(q.id)) hd.releasePointerCapture(q.id); } catch (err) { /* 없음 */ }
      d.classList.remove('dragging');
      if (Math.abs(q.off - q.base) > 2) eatClickUntil = performance.now() + 400;   /* 끈 뒤 따라오는 click 이 바깥 탭 닫기로 한 번 더 가지 않게 */
      var a = q.s[0], b = q.s[q.s.length - 1], v = b.t > a.t ? (b.y - a.y) / (b.t - a.t) : 0;
      if (!cancelled && q.off > 0 && (q.off >= SHEET_CLOSE * d.offsetHeight || v > SHEET_FLICK)) { d.close(); sheetDragReset(d); return; }
      var ms = reduced() ? 0 : Math.round(SHEET_BACK * speed()), from = nowY();
      if (!ms || !from) { d.style.transition = 'none'; place(0); void d.offsetWidth; settle(); return; }   /* 모션 감소: 바로 제자리 */
      d.style.transition = 'transform ' + ms + 'ms ' + (pixelFont() ? sheetPxEase(from, ms) : SHEET_EASE);
      place(0);
      backTimer = setTimeout(function () { if (!g) settle(); }, ms + 50);
    }
    hd.addEventListener('pointerup', function (e) { release(e, false); });
    hd.addEventListener('pointercancel', function (e) { release(e, true); });
    hd.addEventListener('lostpointercapture', function (e) { release(e, true); });   /* pointerup 뒤에 오면 이미 끝난 끌기라 아무 일 없다 */
    d.addEventListener('close', function () { g = null; clearTimeout(backTimer); sheetDragReset(d); });
    window.addEventListener('click', function (e) {
      if (performance.now() > eatClickUntil || (e.target !== d && e.target !== hd)) return;
      eatClickUntil = 0; e.stopPropagation(); e.preventDefault();
    }, true);
    /* 끈 뒤 따라오는 click 은 다음 누르기보다 먼저 온다. 손가락 끌기는 click 이 안 따라오니, 다음 누르기(바깥 탭 포함)에서 지워 그 탭은 먹지 않는다 */
    window.addEventListener('pointerdown', function () { eatClickUntil = 0; }, true);
  }
  /* ── 이름 창 = 첫 실행 (docs/SALON.md §1.1): 제목 → 한 줄 → 초상 → 몸 색 6칸 → 이름 칸 → [이름 저장] → 정직 줄.
     색 칸을 누르면 창 안 초상만 그 색으로 다시 찍는다 (표정 · 폴짝 없음). 장면 문어는 [이름 저장] 때 한 번 바뀐다 (그 전에 톡톡 갈아 보는 모습이 주인이 말한 '슥슥').
     안 누르고 저장하면 빨강 by 'default', 누르면 by 'player'. 처음 색을 이미 고른 기록(전체 초기화 전)이면 색 줄은 숨는다 (처음 한 번만).
     포커스: 손가락 기기면 제목 (자판이 색 줄을 가리지 않게) · 마우스(pointer: fine)면 예전처럼 이름 칸 */
  var namePick = null;   /* 이 창에서 누른 색 (안 눌렀으면 null = 기본 빨강) */
  function nameColorsEl() { return $('name-colors'); }
  function buildNameColors() {
    var row = nameColorsEl(); if (!row || row.childElementCount) return;
    COLOR_PRESETS.forEach(function (p) {
      var b = h('button', { type: 'button', class: 'preset', 'data-hex': p.hex, 'aria-label': p.short, 'aria-pressed': 'false' });   /* type=button: 아니면 폼이 제출되어 이름 필수 검사가 뜬다 */
      b.style.background = p.hex;
      b.addEventListener('click', function () { namePick = p.hex; markNameColor(p.hex); drawNamePortrait(p.hex); });
      row.appendChild(b);
    });
  }
  function markNameColor(hex) { var row = nameColorsEl(); if (row) row.querySelectorAll('.preset').forEach(function (b) { chipOn(b, b.dataset.hex === hex); }); }
  /* 창 안 초상 (64×64, 평소 얼굴 (11-15 주인 C6 b — 예전 웃는 얼굴) · 투명 바탕 · 그 색으로). 장면 몸색은 그대로. 못 그리면(컨텍스트 잃음 · 빈 그림) 예전 작은 픽셀 문어 그림이 대신 남는다 */
  function drawNamePortrait(hex) {
    var cv = $('name-port'), img = document.querySelector('#name-dialog img.oct-pic'), ok = false;
    if (cv) {
      try {
        if (scene && typeof scene.portrait === 'function') {
          var src = scene.portrait('idle', { bg: 'transparent', color: hex }), cx = cv.getContext('2d');
          cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(src, 0, 0, cv.width, cv.height);
          var px = cx.getImageData(0, 0, cv.width, cv.height).data;
          for (var i = 3; i < px.length && !ok; i += 4) if (px[i]) ok = true;   /* 빈 초상 (3D 컨텍스트를 잃었을 때 장면이 주는 빈 캔버스) 이면 대체 그림 */
        }
      } catch (e) { ok = false; }
      cv.hidden = !ok;
    }
    if (img) img.hidden = ok;
  }
  function openNameDialog() {
    var d = $('name-dialog'), row = nameColorsEl(), pick = !hasFirstColor();
    buildNameColors();
    namePick = null;
    if (row) { row.hidden = !pick; markNameColor(pick ? DEFAULT_COLOR : null); }
    drawNamePortrait(pick ? DEFAULT_COLOR : S.octopus.color);
    showDialog(d);   /* 포커스는 맨 위 제목 (.dlg-top) */
    if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) setTimeout(function () { if (d.open) $('name-in').focus(); }, 50);   /* 마우스 · 트랙패드: 바로 칠 수 있게 이름 칸 */
  }
  function lookStyle() {
    var qs = ''; try { qs = location.search || ''; } catch (e) { qs = ''; }
    if (/[?&]style=pixel(&|$)/.test(qs)) return 'pixel';
    if (/[?&]style=toy(&|$)/.test(qs)) return 'toy';
    return (S && S.settings && S.settings.style === 'pixel') ? 'pixel' : 'toy';
  }
  function pixelFont() {
    var st = lookStyle();
    if (S && S.settings && S.settings._pfSet && typeof S.settings.pixelFont === 'boolean') return S.settings.pixelFont;
    if (st === 'pixel') return !(S && S.settings && S.settings.style === 'pixel' && S.settings.pixelFont === false);
    return false;
  }
  function applyFont() {
    var root = document.documentElement, st = lookStyle();
    root.setAttribute('data-style', st);
    root.setAttribute('data-font', pixelFont() ? 'pixel' : 'system');
    if (st !== 'pixel' && window.UI3D && typeof UI3D.hydrateIcons === 'function') UI3D.hydrateIcons();
  }
  function applyMotion() { document.documentElement.setAttribute('data-motion', S.settings.motion || 'auto'); if (scene) scene.setReducedMotion(reduced()); cookMotionSend(); }
  function hexHue(hex) {
    var n = parseInt(String(hex).slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return 0;
    var hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return Math.round(((hh * 60) + 360) % 360);
  }
  function hslHex(hh, s, l) {
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((hh / 60) % 2 - 1)), m = l - c / 2, rgb = hh < 60 ? [c, x, 0] : hh < 120 ? [x, c, 0] : hh < 180 ? [0, c, x] : hh < 240 ? [0, x, c] : hh < 300 ? [x, 0, c] : [c, 0, x];
    return '#' + rgb.map(function (v) { return ('0' + Math.round((v + m) * 255).toString(16)).slice(-2); }).join('');
  }
  function exportJSON() {
    var blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob), a = h('a', { href: url, download: 'ppolppol_' + todayKey() + '.json' });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    return JSON.stringify(S);
  }
  /* 불러오기: 먼저 그려 보고(검사), 되면 그때 저장. 안 되면 원래 기록·화면으로 되돌린다 — 저장된 기록은 건드리지 않는다 */
  /* 12-11: 방금 떠난 문어 (이 탭의 전체 초기화 · 다른 탭의 다른 문어 기록을 받음). 탭 사이 알림은 늦게 오므로, 떠나기 직전에 다른 탭이 쓴 옛 문어 기록이 그 뒤에 도착할 수 있다 —
     그걸 받으면 지운 기록이 되살아난다 (walk-free §7). LEFT_MS 안에 떠난 문어의 기록이 오면 받지 않고 지금 기록을 다시 쓴다 */
  var leftBorn = 0, leftAt = -1e9, LEFT_MS = 15000;
  function leaveOct(b) { if (b) { leftBorn = b; leftAt = performance.now(); } }
  function leftOct(o) { return !!leftBorn && !!(o && o.octopus) && o.octopus.born === leftBorn && (S.octopus.born || 0) !== leftBorn && performance.now() - leftAt < LEFT_MS; }
  var importSeen = 0, importAt = -1e9, IMPORT_HOLD = 1000;   /* 11-13 (재검증 C2): 지키는 건 불러온 뒤 1 s 만 (performance.now — 기기 시계가 뒤로 가도 그대로). 늘 지키면 시계가 뒤로 간 뒤 다른 탭의 초기화를 버리고 옛 기록을 되썼다.
                           11-13: 불러온 순간 (그 기록의 lastSeen, 지금보다 크면 지금) — 불러오기 전에 쓰인 다른 탭 기록의 storage 이벤트가 늦게 와도 불러온 것을 되돌리지 않게 (닫힌 탭의 마지막 저장이 몇 ms 뒤에 와서 옛 밭 · 조개가 돌아왔다).
                           지금으로 자르는 까닭: 시계가 앞선 기기의 파일이면 lastSeen 이 미래라, 그 뒤 다른 탭의 초기화 · 저장을 버리고 이 탭이 옛 기록을 되썼다 */
  function importJSON(text) {
    if (busy) { octToast(homeWaitOn ? homeLine() + ' 다락에서 귀가를 본 뒤에 불러와 줘' : '다녀오는 중이라 못 불러와. 끝나고 해 줘'); return false; }   /* 11-24: 기다림은 다락에 가야 끝난다 — 그 길을 말한다 */
    salonFinish();   /* 미용실 연출 중이면 끝 상태로 먼저 (그 물음은 이미 저장돼 있다) */
    var ssh = $('salon-sheet'); if (ssh && ssh.open) ssh.close();
    var prev = { S: S, g: greetingRow, m: memoRow };
    try {
      var obj = typeof text === 'string' ? JSON.parse(text) : text;
      if (!isObj(obj) || obj.v !== 2 || !isObj(obj.octopus)) throw new Error('format');
      S = normalize(obj); dyeAdopt();
      /* 같은 문어(born 이 같다)의 기록이면 이 기기에서 이미 한 미용실 물음은 남긴다 (검증 11-10 W1): 예전엔 묻기 전에 내보낸 파일을 다시 불러오면 그 물음이 사라졌다 —
         '그대로' 와 그 색의 7일 쉼이 없어지고, 맨 처음 물음 전의 파일이면 '맨 처음은 꼭 바꾸기' 가 다시 살아났다 (문어의 대답을 되감는 길).
         두 탭 합치기와 같은 규칙 (SALON.merge — 시간 제한 없이): 파일에 없는 물음은 colors 줄과 함께 다시 얹고, 같은 날 둘이면 이른 것이 정한다. 다른 문어의 파일은 그대로 들어온다 (merge 가 물음을 버린다) */
      if (SAL) S = SAL.merge(prev.S, S, ((prev.S.salon || {}).asks || []).slice()).state;
      if (S.octopus.state === 'sleep' && napOver()) S.octopus.state = 'idle';   /* 부팅과 같은 낮잠 규칙 */
      trial = true; try { setDayGreeting(); renderAll(); } finally { trial = false; }   /* 11-13 (C4): 그려 보는 동안 저장 없음 — 저장은 아래 검사 뒤 한 번 */
    } catch (e) {
      S = prev.S; greetingRow = prev.g; memoRow = prev.m;
      try { renderAll(); } catch (e2) { /* 원래 기록은 저장된 그대로 */ }
      toast('이 파일은 뽈뽈 기록이 아닌 것 같아'); return false;
    }
    mine = []; mineAsks = []; mineMeals = [];   /* 바꾼 기록에 예전 여행 · 미용실 물음 · 식탁 기록을 다시 얹지 않게 */
    S.settings.lastSeen = Math.min(seenOf(S), Date.now());   /* 11-13 (재검): 불러온 기록의 lastSeen 도 지금으로 — 미래면 이 탭 미러(window.name)가 그 뒤 다른 탭의 초기화보다 '새것' 으로 남아, 새로고침 때 옛 기록이 돌아와 저장소에 되써졌다 */
    save(); importSeen = Math.min(seenOf(S), Date.now()); importAt = performance.now(); applyMotion(); applyFont(); syncSceneLook();
    var ot = null, kr = null;   /* 11-14 (P-2): 같은 문어의 같은 차례 (끝난 시각까지 같다 — 방금 내보낸 내 파일) 면 이 탭의 틈을 넘긴다. 새로고침처럼 남은 만큼 (octInitial 의 restKept) — 위층에서 멈춘 시간을 시계로 다시 세지 않게. 다른 기록 · 다른 차례의 틈은 예전처럼 버린다 (C-2) */
    if (rest && !rest.lying && S.octopus.state === 'sleep' && (prev.S.octopus.born || 0) === (S.octopus.born || 0)) prev.S.trips.forEach(function (x) { if (x.id === rest.id) ot = x; });
    var nt = ot && lastRestTrip(); if (nt && nt.id === ot.id && nt.endedAt === ot.endedAt) kr = { id: ot.id, left: Math.round(rest.left - (rest.away ? 0 : Date.now() - rest.last)) };
    clearRest();   /* 11-13 (마지막 검증 C-2): 이 탭의 깨어 있는 틈은 불러온 기록의 것이 아니다 (octInitial 이 시계로 다시 잡는다) */
    if (kr && kr.left > 0) { try { sessionStorage.setItem(REST_KEY, JSON.stringify(kr)); } catch (e) { /* noop */ } }
    if (octWithMe() && S.octopus.state !== 'sleep') { octState('idle'); scheduleWander(); }   /* 11-14 (게이트 Y): 위층에 따라 와 있고 불러온 문어가 깨어 있으면 내 곁 그 자리에 그대로 — 다락 창가 좌표로 위층 방 안에 서지도 (예전) 다락으로 내려가지도 (e8bad0f: 거울이 '지금은 아래층에 있어.' 만 했다) 않는다 */
    else { mealDrop(); if (octWithMe() && typeof scene.octDown === 'function') scene.octDown(); octInitial(); }   /* 11-18: 식탁에 앉아 있던 문어는 먼저 다락으로 (식탁에서 잠들거나 놀이방 안 다락 자리로 뛰지 않게) */   /* 11-13 (C-1): 낮잠 기록이면 위층에 따라 와 있던 문어는 다락으로 먼저 내려 담요에서 — 자는 문어는 늘 다락 담요 (아니면 다락 자리 좌표로 위층 방 안에서 잤다) */
    resumeRunning().then(function (k) { if (k) finalPose({ kind: k }); });   /* 11-14 (C-b): 다녀오는 중에 내보낸 파일이면 부팅처럼 지금 데려온다 (같은 규칙 · 같은 한 줄 '네가 없는 동안 …'). 예전엔 running 으로 남아 다음 차례 뒤 눕지 못했다 (lieDown · syncRest) */
    applyLook({ still: true });   /* 불러온 몸 색 (renderAll 의 renderScene 이 이미 맞췄으면 할 일 없음) */
    var d = $('settings-sheet'); if (d && d.open) d.close();
    toast('기록을 불러왔어'); return true;
  }
  function resetAll() {
    if (busy) { octToast(homeWaitOn ? homeLine() + ' 다락에서 귀가를 본 뒤에 지워 줘' : '다녀오는 중이라 못 지워. 끝나고 해 줘'); return false; }   /* 문어 산책 이야기라 위 알림 (octToast) */
    salonFinish();   /* 미용실 연출 중이면 끝 상태로 먼저 */
    var ssh = $('salon-sheet'); if (ssh && ssh.open) ssh.close();
    leaveOct(S.octopus.born || 0);   /* 12-11: 지운 문어 — 그 뒤 늦게 오는 다른 탭의 옛 저장은 받지 않고 새 기록을 다시 쓴다 */
    store.remove(KEY); clearRest();   /* 11-13 (재검증 S4): 앞 문어의 깨어 있는 틈도 */
    S = defaults(); mine = []; mineAsks = []; mineMeals = []; save(); setDayGreeting(); renderAll(); syncSceneLook();   /* renderAll → renderScene → applyLook: 장면 문어도 기본 빨강. 몸 색은 이름 창에서 다시 고른다 */
    mealDrop(); if (octWithMe() && typeof scene.octDown === 'function') scene.octDown(); octInitial();   /* 11-18: 식탁의 문어도 먼저 다락으로 · 11-14: 위층에 따라 와 있던 문어였으면 다락으로 먼저 (불러오기 C-1 과 같은 까닭 — 다락 창가 좌표로 위층 방 안에 서지 않게). 새 문어는 나를 따라 온 적이 없다: 부팅처럼 다락 창가에서 처음 만난다 */
    var d = $('settings-sheet'); if (d && d.open) d.close();
    openNameDialog();
  }

  /* ───────────────────────── rooms: 문어 방 ↔ 놀이방 (8물결 · 카드 18) ───────────────────────── */
  /* 주인 11-07: "방 클릭하면 캐릭터가 그 방문 앞으로 가면 끼익 열리면서 다른 방으로 넘어가는 류". 세 방 = 왼쪽 옷방(나중) · 가운데 문어 방(다락) · 오른쪽 놀이방.
     다락 오른쪽 바닥 끝에 선 진짜 문(#btn-door — 장면이 3D 문 위에 투명 단추로 맞춘다, aria-label '놀이방') → goRoom('play') → 문이 끼익 열림 → 가로 0.6 s → 놀이방.
     놀이방: 왼쪽 벽 문(#btn-play-door '문어 방') → goRoom('attic') · 뒷벽 오락기(#btn-machine '다락방 달리기') → RUNNER.open (닫으면 오락기로 포커스 · 놀이방 그대로).
     화살표 · 밀어서 넘기기 · 문 앞 질문은 없다. 문어는 놀이방에 오지 않는다 (문어의 방은 다락). 놀이방에서 하는 일은 산책 · 두뇌 · 저장(S)에 닿지 않는다 (0 바이트).
     산책 중(바깥이 보이는 동안)엔 #btn-door 가 장면 왼쪽 아래 픽셀 집 단추(data-spot="edge", 주인 11-08 밤)라 기다리는 동안 놀이방에 갈 수 있다. 산책은 놀이방에서도 그대로 흐르고(로그 행이 쌓인다),
     장면은 놀이방에 있는 동안 의식이 장소를 바꿔도 화면을 끌고 가지 않는다 (scene3d setPlaceNow). 문어가 돌아오면 구석 쪽지 "뚜루가 돌아왔어." + 보러 가기.
     큰 버튼(뽈뽈 다녀와 · 다녀오는 중…)은 문어 방의 일 → 놀이방이면 먼저 문으로 돌아와서 한다. 새로고침은 늘 문어 방 (지금 방은 저장하지 않는다).
     내 캐릭터 (SCENE.md '내 캐릭터'): walkFirst — 장면의 playerWalkTo(문 앞 앵커 atticPlayDoor · playAtticDoor)가 문 앞까지 걸어가서 풀리면 그때 문이 열린다 (2D 폴백엔 캐릭터가 없어 바로 풀린다) */
  var ROOM_SPOT = { atticPlay: 'btn-door', playAttic: 'btn-play-door', machine: 'btn-machine', salon: 'btn-salon', atticStair: 'btn-stair', loftStair: 'btn-loft-stair', sew: 'btn-sew', plot0: 'btn-plot0', plot1: 'btn-plot1', plot2: 'btn-plot2', plot3: 'btn-plot3', plot4: 'btn-plot4', plot5: 'btn-plot5', atticYard: 'btn-yard', yardAttic: 'btn-yard-door', counter: 'btn-cook', table: 'btn-table' };   /* 11-15: 밭 여섯 칸은 마당에 · 마당 문 (다락 뒷벽 문간 ↔ 마당 현관) */   /* salon = 다락 거울 코너 (#btn-salon → 미용실 시트 — 방이 아니라 다락 한 구석, docs/SALON.md §2) */
  var ROOM_BACK = { play: 'btn-play-door', attic: 'btn-door', loft: 'btn-loft-stair', yard: 'btn-yard-door' };   /* 도착한 방에서 포커스를 받을 단추 (들어온 문의 맞은편) */
  var furnHinted = false;   /* 첫 안내 한 줄은 이 창에서 처음 연 모드에만 (고르거나 끌면 걷힌다) */
  ROOM_SPOT.sewDoll = 'btn-sew-doll';   /* 11-18 위층 마네킹 (원피스) = 재봉틀과 같은 창. 위 ROOM_SPOT 줄을 고치지 않고 여기서 덧붙인다 (다른 가지가 그 줄에 제 단추를 넣는다) */
  /* 11-15 가구 모드 (주인: "아예 가구 모드로 들어가서 문어나 캐릭터 없애고 가구만 딱딱 바꿀 수 있게"): 망치 단추 → 장면 furnMode. 문어 · 캐릭터 · 스틱 · 큰 버튼 · 방 단추가 숨고,
     위 양쪽 구석에 그림 단추 X (취소) · 체크 (저장하기), 아래 한 판에 돌리기 · 작게 · 크기 눈금 · 크게 + 가구 줄 (톡 = 고르기 — 다른 가구 밑에 깔린 담요 · 키보드용).
     저장하기 = 바뀐 가구만 S.room.layout[id] = [x, z, rot, scale] (예전과 같은 모양 · 안 건드린 가구의 저장값은 그대로). 다락에서만 · 모드 중엔 방을 못 옮긴다 */
  var furnMode = false;
  function furnOpen(on) {   /* 망치 단추: 열기 · (열려 있으면) 저장하고 닫기 → 지금 모드인가 */
    if (!scene || typeof scene.furnMode !== 'function' || sceneMode !== '3d') return false;
    if (!on) { if (furnMode && scene.furnSave) scene.furnSave(); return furnMode; }
    if (furnMode) return true;
    var ok = !inPlay() && !roomJob && !introUp() && !salonActive && !salonRun && !photoOn && scene.furnMode(true, furnInsets());   /* 12-11: 사진 모드 중엔 가구 모드 안 됨 */
    if (!ok) furnShake($('btn-furn'));
    else furnHand();   /* 다락이 아니거나 연출 중: 글 없이 살짝 흔들림 */
    return !!ok;
  }
  function furnInsets() {   /* 11-15 (UI 점검): 위 단추 · 아래 한 판이 덮는 장면 높이 (CSS px) — 장면이 다락 바닥을 그 사이 가운데에 맞춘다 (furnFit). 판을 안 보이게 펴서 잰다 */
    var ui = $('furn-ui'), sc = $('scene'), top = $('furn-top'), bot = $('furn-bottom'); if (!ui || !sc || !top || !bot) return undefined;
    var was = ui.hidden, root = document.documentElement, had = root.classList.contains('furn-on');
    if (scene && scene.furnItems) furnTiles(scene.furnItems(), null);   /* 가구 줄 높이까지 재려고 칸을 미리 채운다 */
    ui.style.visibility = 'hidden'; ui.hidden = false; root.classList.add('furn-on');
    var sr = sc.getBoundingClientRect(), out = { top: Math.round(top.getBoundingClientRect().bottom - sr.top + 8), bottom: Math.round(sr.bottom - bot.getBoundingClientRect().top + 8) };
    ui.hidden = was; ui.style.visibility = ''; if (!had) root.classList.remove('furn-on');
    return out;
  }
  var furnHandT = 0;
  function furnHand() {   /* 11-15 (주인 답): 처음 한 번 안내 '가구를 끌어서 옮겨' 대신 손 그림이 소파 위에서 누르고 오른쪽으로 끈다 (2 s · 읽어 주기 글은 sr-only 그대로) */
    var h = $('furn-hand'), ui = $('furn-ui'); if (!h || !ui) return;
    clearTimeout(furnHandT); h.hidden = true;
    if (furnHinted || !scene || !scene.furnRectOf) return;
    var r = scene.furnRectOf('sofa') || scene.furnRectOf('crate'); if (!r) return;
    var cv = document.querySelector('#scene3d canvas'), cr = cv ? cv.getBoundingClientRect() : null, ur = ui.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    var ox = cr ? cr.left - ur.left : 0, oy = cr ? cr.top - ur.top : 0;
    var x = ox + (r.l + r.r) / 2 - 16, y = oy + (r.t + r.b) / 2 - 4;
    h.style.left = Math.round(x * d) / d + 'px'; h.style.top = Math.round(y * d) / d + 'px';   /* 기기 px 에 맞춰 (그림 점이 번지지 않게) */
    h.hidden = false; h.style.animation = 'none'; void h.offsetWidth; h.style.animation = '';
    furnHandT = setTimeout(function () { h.hidden = true; }, 2000);
  }
  function furnTiles(items, selId) {   /* 아래 가구 줄 칸 (그림만 · 이름은 aria-label) */
    var box = $('furn-items'); if (!box) return; box.textContent = '';
    (items || []).forEach(function (it) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'furn-tile pressable' + (it.id === selId ? ' on' : ''); b.setAttribute('aria-pressed', it.id === selId ? 'true' : 'false');
      b.setAttribute('aria-label', it.name);   /* 11-15 5차: 글자 없이 그림만 — 이름은 읽어 주기로 */
      var ico = furnIcon(it.id);
      if (ico) b.appendChild(ico);
      else { var nm = document.createElement('span'); nm.className = 'furn-nm'; nm.textContent = it.name; b.appendChild(nm); }   /* 그림이 없는 새 가구만 이름 글자 */
      b.addEventListener('click', function () { if (scene && scene.furnSelect) scene.furnSelect(it.id); });
      box.appendChild(b);
    });
  }
  function furnShake(b) { if (!b) return; b.classList.remove('furn-no'); void b.offsetWidth; b.classList.add('furn-no'); setTimeout(function () { b.classList.remove('furn-no'); }, 320); }
  /* 11-15 5차 (주인: "소파 상자 담요 구체적으로 아이콘 그려서 글자 없이도 알아볼 수 있게 해주고 글자 지워줘"): 가구 줄 그림 17×13 아트 px.
     방에 놓인 그 가구와 같은 색 · 모양 — 주황 소파 (앞에서) · 양초를 얹은 나무 상자 · 바닥에 깔린 장밋빛 담요 (방에서 보이는 비스듬한 모양).
     글자는 없고 이름은 aria-label 로만 (화면 낭독기). 글자 하나 = 색 하나, '.' = 빈칸 */
  var FURN_ICON = {
    pal: { '#': '#2b1d22', l: '#de9e41', o: '#be772b', s: '#884b2b', d: '#4d2b32', w: '#7a4841', k: '#4d2b32', h: '#ad7757', b: '#c09473', c: '#ebede9', C: '#c7cfcc', f: '#de9e41', F: '#f6e6a5', r: '#9a5058', R: '#b86a6f', S: '#6e3a42', p: '#f0d9b5', g: '#4d6b3a', B: '#73bed3', L: '#f08a45', P: '#e8702a', Q: '#c2551e', Y: '#de9e41' },
    sofa: ['.................', '...###########...', '..#lllllllllll#..', '..#ooooooooooo#..', '###ooooooooooo###', '#l#sssssssssss#l#', '#o#lllllslllll#o#', '#o#ooooosooooo#o#', '#o#ooooosooooo#o#', '#s#sssssssssss#s#', '#sssssssssssssss#', '#################', '.dd...........dd.'],
    crate: ['........f........', '.......fFf.......', '.......#c##......', '......#cCC#......', '......#cCC#......', '......#cCC#......', '#################', '#hhhhhhhbhhhhhhh#', '#wwwwwwwbwwwwwww#', '#bbbbbbbbbbbbbbb#', '#wwwwwwwbwwwwwww#', '#kkkkkkkbkkkkkkk#', '#################'],
    blanket: ['.................', '......##.........', '....##RR##.......', '..##RRRprr##.....', '##RRRprrrrrr##...', 'SS##rrrrrrrrrr##.', '..SS##rrrrrrRRrr#', '....SS##rrRRrr##S', '......SS##rr##SS.', '........SS##SS...', '..........SS.....', '.................', '.................'],
    /* 12-11 계절 상자 가구 (js/season-box.js): 같은 17×13 · 방에 놓인 모양 그대로 — 눈사람 인형 · 장작 바구니 · 눈꽃 깔개 · 호박 걸상 · 도토리 쿠션 · 낙엽 깔개 */
    sb_snowman: ['......#####......', '.....#ckckc#.....', '.....#ccfcc#.....', '....#RRRRRRR#....', '....#ccckccc#....', '....#ccckccc#....', '...#ccccccccc#...', '...#Cccccccccc#..', '...#CCcccccCC#...', '...#CCCCCCCCC#...', '....#########....', '.................', '.................'],
    sb_logs: ['.................', '....###...###....', '...#ppp#.#ppp#...', '...#php#.#php#...', '...#ppp###ppp#...', '....###ppp###....', '..#############..', '..#ooooooooooo#..', '..#sosososososs#.', '..#sssssssssss#..', '..#sosososososs#.', '..#############..', '.................'],
    sb_snowrug: ['.................', '.................', '......#####......', '....##BBBBB##....', '..##BBBcBcBBB##..', '##BBBBBBcBBBBBB##', '#BcBcccccccccBcB#', '##BBBBBBcBBBBBB##', '..##BBBcBcBBB##..', '....##BBBBB##....', '......#####......', '.................', '.................'],
    sb_pumpkin: ['.................', '.......#g#.......', '......##g##......', '....##LLLLL##....', '...#PQPQQQPQP#...', '..#PPQPQQQPQPP#..', '..#PPQPQQQPQPP#..', '..#PPQPQQQPQPP#..', '..#PPQPQQQPQPP#..', '...#PPQPQPQPP#...', '....#########....', '.................', '.................'],
    sb_acorn: ['.................', '.................', '........#........', '.....#######.....', '....#sSsSsSs#....', '...#sSsSsSsSs#...', '...###########...', '....#lllllll#....', '....#bbbbbbl#....', '....#bbbbbbl#....', '.....#bbbbb#.....', '......#####......', '.................'],
    sb_leafrug: ['.................', '.................', '......#####......', '....##ooooo##....', '..##ooYoooRoo##..', '##ooYYYoooRRRoo##', '#ooooYoooRRRooooo', '##ooooooooRoooo##', '..##oooYYoooo##..', '....##ooYoo##....', '......#####......', '.................', '.................']
  };
  function furnIcon(id) {   /* → <svg> (색마다 path 하나, 줄마다 같은 색이 이어진 칸을 한 조각으로) | null (그림 없는 가구) */
    var g = FURN_ICON[id]; if (!g || id === 'pal') return null;
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), by = {};
    svg.setAttribute('viewBox', '0 0 17 13'); svg.setAttribute('class', 'furn-ico'); svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    g.forEach(function (row, y) {
      for (var x = 0; x < row.length;) {
        var ch = row[x], n = 1; while (x + n < row.length && row[x + n] === ch) n++;
        if (ch !== '.' && FURN_ICON.pal[ch]) by[ch] = (by[ch] || '') + 'M' + x + ' ' + y + 'h' + n + 'v1H' + x + 'z';
        x += n;
      }
    });
    Object.keys(by).forEach(function (ch) { var p = document.createElementNS(NS, 'path'); p.setAttribute('fill', FURN_ICON.pal[ch]); p.setAttribute('d', by[ch]); svg.appendChild(p); });
    return svg;
  }
  function furnUI(stt) {   /* stt = 장면 furnEditing() ({ id, name, rot, scale, items, dragging, bad }) | null (모드 끝) */
    var ui = $('furn-ui'); if (!ui) return;
    furnMode = !!stt;
    var on = furnMode && sceneMode === '3d';
    document.documentElement.classList.toggle('furn-on', on);
    syncSalonSpot();   /* 미용실 거울 단추: 가구 모드 중엔 숨김 · 끝나면 다시 */
    ui.hidden = !on; var fb = $('btn-furn'); if (fb) fb.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (!on) { var hh = $('furn-hand'); if (hh) hh.hidden = true; clearTimeout(furnHandT); return; }
    var hint = $('furn-hint');
    if (stt.id || stt.dragging) { furnHinted = true; var hd = $('furn-hand'); if (hd) hd.hidden = true; }
    if (hint) hint.hidden = furnHinted;
    furnTiles(stt.items, stt.id);
    /* 11-15 (주인 답 a): 아래 한 판 — 고른 것이 없으면 단추 셋 꺼짐 · 눈금 빈 칸 (줄은 그대로라 방이 안 들썩인다). 고르면 끝 칸에서 작게 · 크게 꺼짐 · 눈금은 지금 단계까지 */
    var sel = !!stt.id, sc = +stt.scale || 1, step = sel ? Math.max(0, Math.min(8, Math.round((sc - 0.7) * 10))) : -1;
    var tb = $('furn-turn'), sm = $('furn-small'), bg = $('furn-big'), mt = $('furn-meter'), bar = $('furn-bar');
    if (tb) tb.disabled = !sel;
    if (sm) sm.disabled = !sel || sc <= 0.7 + 1e-6;
    if (bg) bg.disabled = !sel || sc >= 1.5 - 1e-6;
    if (mt) { Array.prototype.forEach.call(mt.children, function (i, k) { i.classList.toggle('on', k <= step); }); mt.setAttribute('aria-label', sel ? '크기 9단계 중 ' + (step + 1) : '크기'); mt.setAttribute('data-step', sel ? String(step + 1) : '0'); }
    if (bar) bar.setAttribute('aria-label', sel ? stt.name + ' 바꾸기' : '가구 바꾸기');
  }
  function furnSaved(d) {   /* 장면이 저장하기로 닫힘 (단추 · 망치 · 문어 출발/귀가) → 바뀐 가구만 적는다 */
    if (!d || !d.layout) return;
    var from = d.from || {}, any = false;
    Object.keys(d.layout).forEach(function (id) {
      var v = d.layout[id], a = from[id];
      if (Array.isArray(a) && v.every(function (x, k) { return Math.abs((+x || 0) - (+a[k] || 0)) <= 0.001; })) return;   /* 안 건드린 가구: 저장값(옛 15° · 0.85 그대로) 둔다 */
      if (!isObj(S.room.layout)) S.room.layout = {};
      S.room.layout[id] = [v[0], v[1], v[2] | 0, +v[3] || 1]; any = true;
    });
    if (any) { save(); questMark('furn'); }
  }
  function furnAct(what) {   /* '돌리기' · '작게' · '크게' (단추 · R · + · −): 겹치거나 끝이면 안 바뀌고 단추가 살짝 흔들린다 */
    if (!furnMode || !scene) return;
    var ok = what === 'turn' ? scene.furnRotate() : scene.furnScale(what === 'big' ? 1 : -1);
    if (!ok) furnShake($(what === 'turn' ? 'furn-turn' : what === 'big' ? 'furn-big' : 'furn-small'));
  }
  function bindFurn() {
    var fb = $('btn-furn'); if (fb) fb.addEventListener('click', function () { furnOpen(!furnMode); });
    var ok = $('furn-ok'); if (ok) ok.addEventListener('click', function () { if (scene && scene.furnSave) scene.furnSave(); });
    var no = $('furn-x'); if (no) no.addEventListener('click', function () { if (scene && scene.furnCancel) scene.furnCancel(); });
    [['furn-turn', 'turn'], ['furn-small', 'small'], ['furn-big', 'big']].forEach(function (p) { var b = $(p[0]); if (b) b.addEventListener('click', function () { furnAct(p[1]); }); });
    document.addEventListener('keydown', function (e) {   /* 방향키 = 한 칸 · R = 돌리기 · + / − = 크기 · Esc = 취소 (창 · 글자 입력 중엔 안 받는다) */
      if (!furnMode || !scene || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      var ae = document.activeElement; if (ae && (/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) || ae.isContentEditable)) return;
      var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (d) { e.preventDefault(); if (scene.furnNudge) scene.furnNudge(d[0], d[1]); return; }
      if (e.key === 'r' || e.key === 'R') { e.preventDefault(); furnAct('turn'); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); furnAct('big'); }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); furnAct('small'); }
      else if (e.key === 'Escape') { e.preventDefault(); if (scene.furnCancel) scene.furnCancel(); }
    });
  }
  var roomJob = null;   /* 지금 도는 문 작업 (Promise) — 끝날 때까지 두 번째 문은 열지 않는다 */
  function sceneView() { return scene && typeof scene.view === 'function' ? scene.view() : (scene && typeof scene.place === 'function' ? scene.place() : 'attic'); }
  function roomNow() { return scene && typeof scene.room === 'function' ? scene.room() || null : null; }
  function inPlay() { return !!roomNow(); }
  function octWithMe() { return !!(scene && typeof scene.octUp === 'function' && scene.octUp()); }   /* 위층에 문어가 따라 올라와 있다 (미용실) */   /* 문어가 없는 '내 방'(놀이방 · 위층 다락)에 있는가 */
  function introUp() { return !!(window.INTRO && ['sky', 'title'].indexOf(INTRO.phase) >= 0); }
  function bindSpots() {
    var map = {};
    Object.keys(ROOM_SPOT).forEach(function (k) { var el = $(ROOM_SPOT[k]); if (el) map[k] = el; });
    if (scene && typeof scene.hotspots === 'function') scene.hotspots(map);
    syncSalonSpot(true);   /* 거울 단추는 앱이 허락할 때만 'over' (setSalonOpen) */
    syncRoomUI();
  }
  /* 보이는 장소 → #scene[data-view] (css: 놀이방이면 문어 머리 위 것 · 2D 다락 그림을 숨긴다) · 장면 이름(aria-label) · 장면 설명. 놀이방을 벗어나면 쪽지는 걷는다 */
  function syncRoomUI(v) {
    v = v || sceneView();
    var sc = $('scene'); if (!sc) return;
    zoneSync(v);   /* [7-U] 11-28 P0-1: html[data-zone] — 장소 따라 윗줄 */
    if (sc.getAttribute('data-view') !== v) sc.setAttribute('data-view', v);
    var lbl = v === 'play' ? '놀이방' : v === 'loft' ? '위층 다락 옷방' : v === 'yard' ? '마당' : '문어의 다락방';
    if (sc.getAttribute('aria-label') !== lbl) sc.setAttribute('aria-label', lbl);
    if (v !== 'play' && v !== 'yard') hideBackNote();   /* 11-15: 마당도 놀이방처럼 (문어가 돌아오면 구석 쪽지) */
    updateSceneDesc();
    mealRoom(v);   /* 11-18 식탁: 놀이방에 들어오면 요리를 놓고 · 나가면 앉아 있던 문어는 바로 다락으로 */
    stickSync();   /* 보이는 장소가 바뀌면 발자국 손잡이도 다시 (장면의 on.playerInput 이 먼저지만, 같은 답을 한 번 더 묻는 건 싸다) */
    tutRender();
    syncRideUI();
  }
  var SHADERS_UI = [['warm', '따스한 동화 (기본)'], ['sunset', '황금 노을빛'], ['vivid', '선명한 디오라마'], ['clean', '원본 (필터 없음)']];
  function validShader(v) { return ['warm', 'sunset', 'vivid', 'clean'].indexOf(v) >= 0 ? v : 'warm'; }
  function lookShader() {
    var hk = lookHook();
    if (hk && typeof hk.shader === 'string') return validShader(hk.shader);
    return validShader(S && S.settings && S.settings.shader);
  }
  function setLookShader(val) {
    var nv = validShader(val);
    if (S && S.settings) { S.settings.shader = nv; save(); }
    if (scene && typeof scene.setLook === 'function') scene.setLook({ shader: nv });
    var shEl = $('set-shader'); if (shEl && shEl.value !== nv) shEl.value = nv;
    return nv;
  }
  function setLookStyle(val) {
    var ns = val === 'pixel' ? 'pixel' : 'toy';
    if (S && S.settings) { S.settings.style = ns; S.settings.pixelFont = (ns === 'pixel'); S.settings._pfSet = false; save(); }
    applyFont();
    if (scene && typeof scene.setLook === 'function') scene.setLook({ style: ns, shader: lookShader() });
    if (ns === 'pixel') closeKnapsack();
    syncKnapsack();
    return ns;
  }
  var rideBound = false;
  function rideBindUI() {
    if (rideBound) return; rideBound = true;
    var rb = $('btn-ride');
    if (rb) rb.addEventListener('click', function () { toggleRide(); });
    document.addEventListener('keydown', function (e) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (String(e.key || '').toLowerCase() !== 'r') return;
      var ae = document.activeElement;
      if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return;
      if (document.querySelector('dialog[open]') || furnMode || introUp()) return;
      if (sceneView() !== 'yard' || insideNow()) return;
      e.preventDefault();
      toggleRide();
    });
  }
  function syncRideUI() {
    rideBindUI();
    var rb = $('btn-ride'), tx = $('ride-txt');
    if (!rb) return;
    var ok = !!(sceneMode === '3d' && scene && typeof scene.setRide === 'function' && S && S.octopus && S.octopus.name && !introUp() && sceneView() === 'yard' && !insideNow());
    rb.hidden = !ok;
    var on = ok && typeof scene.ride === 'function' && !!scene.ride();
    rb.setAttribute('aria-pressed', on ? 'true' : 'false');
    rb.setAttribute('aria-label', on ? '바다거북 보드 내리기' : '바다거북 보드 타기');
    if (tx) tx.textContent = on ? '내리기' : '보드';
  }
  function toggleRide(force) {
    if (!scene || typeof scene.setRide !== 'function' || sceneView() !== 'yard' || insideNow()) return false;
    var next = typeof force === 'boolean' ? force : !scene.ride();
    var res = scene.setRide(next);
    syncRideUI();
    return res;
  }
  function resetRoomUI() {   /* 장면을 바꿀 때 (sceneLost): 단추는 새 장면이 다시 맡는다 · 그 전까지 놀이방 단추는 숨김 */
    roomJob = null; hideBackNote(); if (furnMode) furnUI(null);   /* 11-15: 가구 모드는 장면과 같이 끝 (저장 안 한 것은 장면과 같이 사라진다) */
    ['btn-play-door', 'btn-machine', 'btn-salon', 'btn-stair', 'btn-loft-stair', 'btn-sew', 'btn-plot0', 'btn-plot1', 'btn-plot2', 'btn-plot3', 'btn-plot4', 'btn-plot5', 'btn-yard', 'btn-yard-door', 'btn-cook', 'btn-table', 'btn-seat', 'btn-call'].forEach(function (id) { var b = $(id); if (b) b.hidden = true; });
    var d = $('btn-door'); if (d) { d.hidden = false; d.removeAttribute('data-spot'); ['left', 'top', 'width', 'height', 'right', 'bottom'].forEach(function (k) { d.style[k] = ''; }); }
    var sc = $('scene'); if (sc) { sc.setAttribute('data-view', 'attic'); sc.setAttribute('aria-label', '문어의 다락방'); }
    zoneSync('attic');   /* [7-U] 11-28 P0-1 */
    var sd = $('btn-sew-doll'); if (sd) sd.hidden = true;   /* 11-18 위층 마네킹 단추 (위 목록 줄을 고치지 않고 따로) */
    wideUIReset();   /* 11-21 7차: 표지판 · 조개 단추 · 빠른 이동 창 */
  }
  function goRoom(name, opener, kbd) {   /* → Promise<{ ok, reason?, view, room, place }> (예전 7물결엔 bool). kbd = 키보드 · 화면 낭독기로 눌렀다 (도착한 쪽 단추에 포커스 링) */
    var to = name === 'play' ? 'play' : name === 'loft' ? 'loft' : name === 'yard' ? 'yard' : name === 'attic' || name === 'back' ? 'attic' : null;
    function no(why) { return Promise.resolve({ ok: false, reason: why, view: sceneView(), room: roomNow() }); }
    if (!to) return no('unknown');
    if (!scene || typeof scene.goRoom !== 'function') return no('scene');
    if (to === 'yard' && sceneMode !== '3d') return no('scene');   /* 11-15: 2D 폴백엔 마당 장면이 없다 (밭은 살림 시트에) */
    if (introUp()) return no('intro');
    if (salonActive) return no('salon');   /* 미용실 연출 중엔 놀이방 문을 열지 않는다 (단추도 숨는다 — 기술 SHOULD 8) */
    if (roomJob) return no('busy');
    var ae = document.activeElement, keep = !ae || ae === document.body || ae === opener || isRoomButton(ae);
    hideTip();
    if (to === 'attic') hideBackNote();
    if (furnMode) return no('furn');   /* 11-15: 가구 모드 중엔 방을 옮기지 않는다 (먼저 '저장하기' · '취소') */
    var fromRoom = roomNow();
    var job = roomJob = Promise.resolve(scene.goRoom(to, { walkFirst: true })).then(fin, function (e) { console.warn('[app] goRoom', e); return fin({ ok: false, reason: 'error' }); });
    function fin(r) {
      if (roomJob === job) roomJob = null;
      r = r || { ok: false };
      syncRoomUI();
      noteAgain();   /* 12-09 (점검 C2 검토): 문을 지나는 사이 요약이 사라졌으면 쪽지는 지금 (놀이방 · 마당일 때만) */
      if (r.ok) {   /* 들어온 문의 맞은편 단추로 포커스 (누른 단추는 숨어서 포커스가 body 로 떨어진다) — 그사이 다른 곳(설정 등)으로 옮겼으면 두고 */
        var cur = document.activeElement, b = $(to === 'attic' && fromRoom === 'yard' ? 'btn-yard' : ROOM_BACK[to]);   /* 11-15: 마당에서 돌아오면 마당 문 단추로 */
        if (b && !b.hidden && (keep || !cur || cur === document.body) && (!cur || cur === document.body || isRoomButton(cur))) focusRoomBtn(b, !!kbd);
      }
      tutSync(r.ok && to === 'yard' ? 'yard' : null);
      return r;
    }
    return job;
  }
  /* 도착한 방의 단추로 포커스: 키보드로 왔으면 링, 손가락 · 마우스로 왔으면 링 없이 (장면이 그림 위 톡을 단추 click() 으로 넘기므로 브라우저의 :focus-visible 짐작이 '키보드' 로 기울 수 있다).
     focusVisible 옵션을 모르는 브라우저는 .ring-off (css) — 키를 누르거나 포커스가 떠나면 걷힌다 */
  function focusRoomBtn(b, ring) {
    if (!ring) b.classList.add('ring-off'); else b.classList.remove('ring-off');
    try { b.focus(ring ? { preventScroll: true } : { preventScroll: true, focusVisible: false }); } catch (e) { b.focus(); }
  }
  function kbdClick(e) { return !!e && e.isTrusted && e.detail === 0; }   /* Enter · Space · 화면 낭독기 = 진짜(isTrusted) click 인데 detail 0 — 마우스는 detail ≥ 1, 장면이 대신 누른 톡은 isTrusted false */
  function isRoomButton(el) { return !!el && !!el.id && (el.id === 'btn-back-see' || Object.keys(ROOM_SPOT).some(function (k) { return ROOM_SPOT[k] === el.id; })); }
  /* 놀이방이면 문으로 문어 방(또는 문어가 나가 있으면 바깥)에 돌아온다 → Promise<bool> 이제 놀이방 밖이다. 문이 도는 중이면 끝나길 기다린다 */
  function backToOctRoom() {
    return (roomJob || Promise.resolve()).then(function () {
      if (!inPlay()) return !roomJob;
      return goRoom('attic').then(function () { return !inPlay() && !roomJob; });
    });
  }
  function openMachine(opener, kbd) {   /* 오락기 → 다락방 달리기 창 (js/runner.js 그대로). 닫으면 runner 가 opener(오락기 단추)로 포커스를 돌려준다 · 놀이방은 그대로 */
    if (typeof mealBusy === 'function' && mealBusy()) return false;   /* 11-18: 식탁 연출 중엔 오락기가 아무것도 안 한다 (스펙 R19) */
    if (!inPlay() || roomJob) return false;
    if (!window.RUNNER || typeof RUNNER.open !== 'function') return false;
    hideTip();   /* 구석 쪽지는 그대로 (달리기 창은 모달 — 닫으면 다시 보인다) */
    opener = opener || $('btn-machine');
    if (opener && document.activeElement !== opener && !opener.hidden) focusRoomBtn(opener, !!kbd);   /* 장면이 대신 누른 톡이면 포커스가 오락기에 없다 → 먼저 옮겨 둔다 (창을 닫을 때 브라우저가 돌려주는 자리 = 오락기) */
    RUNNER.open({ opener: opener });
    return true;
  }
  /* 11-15 (주인: "놀이방 주방 조리대: 톡하면 요리(COOK)가 바로 열리게"): 부엌은 따로 쪽(cook.html)이라 그대로 두고, 화면 가득한 대화상자 안 iframe 으로 연다 (처음 열 때 만든다).
     cook.html?embed=1 은 자기 머리 · 링크를 숨기고 부엌을 바로 열며, 부엌이 닫히면 (닫기 · Esc · 뒤로) postMessage 'cook-close' 로 알린다 → 이 대화상자를 닫는다 · 놀이방은 그대로.
     다시 열면 같은 iframe 에 'cook-open'. 부엌의 저장(냄비 · 수첩 · 스티커)은 cook.html 과 같은 열쇠 (ppolppol_cook_v0) · 소리는 같은 설정 (기본 꺼짐) */
  var cookFrame = null, cookReady = false;
  var cookOpener = null, cookKbd = false;   /* 11-15 (검증 V2-1): 부엌을 연 단추 · 키보드로 닫았나 */
  /* 11-15 5차 (가까이 보기 §12): iframe 안의 env(safe-area-inset-*) 는 0 일 수 있어서 (아이폰 노치 · 홈 막대) 이쪽에서 재어 보낸다.
     보이지 않는 고정 상자 하나의 padding 이 env() — 그 계산값 (CSS px) 을 {ppolCook:'safe', t, r, b, l} 로. 준비됐을 때 · 열기 바로 전 ·
     크기 · 방향이 바뀌면 (100 ms 모아서). 부엌은 그것을 --ck-safe-* 로 받아 상단 줄 · 칩을 맞춘다 */
  var cookSafeProbe = null, cookSafeT = 0;
  function cookSafePx(v) { v = parseFloat(v); return isFinite(v) ? Math.max(0, Math.min(200, v)) : 0; }
  function cookSafe() {
    try {
      if (!cookSafeProbe) {
        cookSafeProbe = document.createElement('div');
        cookSafeProbe.className = 'cook-safe-probe'; cookSafeProbe.setAttribute('aria-hidden', 'true');
        cookSafeProbe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
          'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
        document.body.appendChild(cookSafeProbe);
      }
      var cs = getComputedStyle(cookSafeProbe);
      return { ppolCook: 'safe', t: cookSafePx(cs.paddingTop), r: cookSafePx(cs.paddingRight), b: cookSafePx(cs.paddingBottom), l: cookSafePx(cs.paddingLeft) };
    } catch (e) { return { ppolCook: 'safe', t: 0, r: 0, b: 0, l: 0 }; }
  }
  function cookSafeSend() {
    if (!cookFrame || !cookReady) return;
    try { cookFrame.contentWindow.postMessage(cookSafe(), '*'); } catch (e) { /* 닫힌 부엌 */ }
  }
  function cookSafeSoon() { clearTimeout(cookSafeT); cookSafeT = setTimeout(cookSafeSend, 100); }
  /* 5차 검증 K-5: 게임의 모션 줄이기는 이 쪽 <html> 에만 있다 → 부엌 iframe 에도 알린다 (처음엔 주소 &reduced=1, 그 뒤엔 'open' 바로 전 · 설정이 바뀔 때 {ppolCook:'motion', reduce}).
     K-11: 키로 열었는지도 (&kbd=1 · 'open' 의 kbd) — 부엌 안의 마지막 입력 (닫을 때의 Esc) 이 아니라 여는 손으로 칩 포커스를 정하게 */
  function cookSrc(kbd, recipe) { return 'cook.html?embed=1' + (reduced() ? '&reduced=1' : '') + (kbd ? '&kbd=1' : '') + (cookRecipeOK(recipe) ? '&recipe=' + recipe : '') + '&ctx=' + encodeURIComponent(JSON.stringify(cookCtx())); }   /* 11-21 7차: 쟁반은 없다 — 부엌의 레시피 북에 문어를 부를 수 있는지 · 열린 레시피를 준다 (ctx) */
  function cookMotionSend() {
    if (!cookFrame || !cookReady) return;
    try { cookFrame.contentWindow.postMessage({ ppolCook: 'motion', reduce: reduced() }, '*'); } catch (e) { /* 닫힌 부엌 */ }
  }
  function cookMsg(e) {
    if (!cookFrame || e.source !== cookFrame.contentWindow) return;
    if (e.origin !== 'null' && e.origin !== location.origin) return;
    var d = e.data; if (!d || typeof d !== 'object') return;
    var ov = $('cook-overlay');
    if (d.ppolCook === 'ready') { cookReady = true; cookWaitEnd(); cookSafeSend(); cookMotionSend(); }   /* 11-18 (점검 rel-01): 기다림 그림 · 닫기 · 6초 시계를 걷는다 */
    else if (d.ppolCook === 'close' && ov && ov.open) { cookKbd = !!d.kbd; ov.close(); }
    else if (d.ppolCook === 'result') { if (typeof mealDish === 'function') mealDish(d); cookCtxSend(); }   /* 11-18 6차: 다 만든 요리 → 식탁 (M 의 mealDish 가 확인 · 저장) · 11-21: 끝 단추가 볼 지금 사정을 답한다 */
    else if (d.ppolCook === 'serve') cookServeMsg(d);   /* 11-21 7차: 끝 단추 (문어 부르기 · 식탁에 두기) — 덮개가 닫히면 들고 간다 */
  }
  function openCook(opener, kbd, recipe) {
    if (typeof mealBusy === 'function' && mealBusy()) return false;   /* 11-18 6차 R19: 문어를 부르는 동안 조리대는 아무것도 안 한다 */
    var ov = $('cook-overlay'); if (!ov || ov.open || !inPlay() || roomJob) return false;
    if (!cookRecipeOK(recipe)) recipe = '';   /* 11-21 7차: 요리 쟁반은 없다 — 레시피 북은 부엌 안에 있고, 하던 냄비를 이을지도 부엌이 정한다 */
    cookServed = null;
    hideTip();
    opener = opener || $('btn-cook'); cookOpener = opener; cookKbd = false;
    if (opener && document.activeElement !== opener && !opener.hidden) focusRoomBtn(opener, !!kbd);   /* 닫으면 브라우저가 포커스를 조리대 단추로 돌려준다 */
    if (!cookFrame) {
      window.addEventListener('message', cookMsg);
      window.addEventListener('resize', cookSafeSoon); window.addEventListener('orientationchange', cookSafeSoon);
      cookFrame = document.createElement('iframe');
      cookFrame.className = 'cook-frame'; cookFrame.title = '부엌';
      cookFrame.src = cookSrc(kbd, recipe);
      ov.appendChild(cookFrame);
      var cc = $('cook-close'); if (cc) cc.addEventListener('click', function (e) { cookKbd = kbdClick(e); cookWaitEnd(); ov.close(); });   /* 11-22: 그림은 누르는 순간 걷는다 (대화상자의 close 사건은 한 박자 늦게 온다) */   /* 11-18 (rel-01): 못 열린 부엌에서 나가는 문 */
      ov.addEventListener('close', function () {
        if (!cookReady) cookAbort();   /* 11-18 (rel-01): 안 열린 부엌은 멈춘다 (늦게 열려 냄비를 만들지 않게) · 다음엔 새로 불러온다 */
        cookWaitEnd();
        try { cookFrame.contentWindow.postMessage({ ppolCook: 'close' }, '*'); } catch (e) { /* 닫힌 부엌 */ }   /* 이쪽 Esc 로 닫혀도 부엌은 냄비를 저장하고 조용히 */
        var b = cookOpener; if (b && !cookKbd && !b.hidden && document.activeElement === b) focusRoomBtn(b, false);   /* 11-15 (검증 V2-1): 손가락으로 닫았으면 조리대 단추에 링 없이 (iframe 으로 포커스가 갈 때 ring-off 가 지워져 노란 테가 남았다) */
        cookKbd = false;
      });
      ov.addEventListener('cancel', function () { cookKbd = true; });   /* Esc = 키보드 → 링 그대로 */
    } else if (cookReady) { cookSafeSend(); cookMotionSend(); try { cookFrame.contentWindow.postMessage({ ppolCook: 'open', kbd: !!kbd, recipe: recipe || undefined, ctx: cookCtx() }, '*'); } catch (e) { /* 다시 불러온다 */ cookFrame.src = cookSrc(kbd, recipe); } }
    else cookFrame.src = cookSrc(kbd, recipe);   /* 11-18 (rel-01): 'ready' 를 한 번도 못 보낸 부엌 → 새로 불러온다 (보여 주기만 하면 영영 빈 화면) */
    showDialog(ov);
    if (!cookReady) cookWaitStart();
    try { cookFrame.focus(); } catch (e) { /* 포커스는 부엌이 연 뒤 스스로 */ }
    return true;
  }
  /* ── 11-18 6차: 못 열린 부엌 (점검 rel-01) ── 'ready' 를 기다리는 동안 300 ms 가 지나면 기어가는 문어 그림 + 게임 쪽 닫기 단추 (그림뿐 ·
     aria-label 만). 6 초 안에 'ready' 가 없으면 덮개를 닫고 토스트 한 줄. 닫히면 iframe 을 멈춘다 (늦게 열려 냄비를 만들지 않게) → 다음 열기는 새로 불러온다 */
  var cookWaitT = 0, cookFailT = 0;
  function cookWaitStart() {
    cookWaitEnd();
    cookWaitT = setTimeout(function () { var w = $('cook-wait'); if (!w || cookReady) return; cookWaitFit(); w.hidden = false; }, 300);
    cookFailT = setTimeout(function () {
      var ov = $('cook-overlay'); if (cookReady || !ov || !ov.open) return;
      ov.close(); toast('부엌을 못 열었어. 다시 눌러 줘.');
    }, 6000);
  }
  function cookWaitEnd() { clearTimeout(cookWaitT); clearTimeout(cookFailT); var w = $('cook-wait'); if (w) w.hidden = true; }
  function cookAbort() { cookReady = false; try { cookFrame.src = 'about:blank'; } catch (e) { /* 다음 열기가 새로 */ } }
  function cookWaitFit() {   /* 문어 그림 (로딩 그림 한 칸 56×39) 은 round(2·dpr) 기기 px 배 · 가운데 · 닫기는 오른쪽 위 안전 여백 안 — 전부 기기 px 위에 */
    var w = $('cook-wait'); if (!w) return;
    var dpr = window.devicePixelRatio || 1, dev = function (v) { return Math.round(v * dpr) / dpr; }, n = Math.max(1, Math.round(2 * dpr)), sf = cookSafe();
    var ow = 56 * n / dpr, oh = 39 * n / dpr, vw = window.innerWidth, vh = window.innerHeight, n2 = Math.max(1, Math.floor(2 * dpr + 1e-6)), ic = 16 * n2 / dpr, box = dev(48);
    w.style.setProperty('--cw-ow', ow + 'px'); w.style.setProperty('--cw-oh', oh + 'px'); w.style.setProperty('--cw-sheet', (448 * n / dpr) + 'px');
    w.style.setProperty('--cw-ox', dev((vw - ow) / 2) + 'px'); w.style.setProperty('--cw-oy', dev((vh - oh) / 2) + 'px');
    w.style.setProperty('--cw-box', box + 'px'); w.style.setProperty('--cw-ic', ic + 'px'); w.style.setProperty('--cw-icp', (Math.round((box - ic) / 2 * dpr) / dpr) + 'px');
    w.style.setProperty('--cw-cx', dev(vw - Math.max(8, sf.r + 8) - 48) + 'px'); w.style.setProperty('--cw-cy', dev(Math.max(8, sf.t + 8)) + 'px');
    w.style.setProperty('--cw-b', dev(2) + 'px');
  }

  /* 구석 쪽지: 놀이방에 있는 동안 문어가 산책에서 돌아오면 (sceneFor 'return'). 이름 + 조사 (WORLD.strings.backNote) · 보러 가기 = 문으로 다락에.
     놀이방을 벗어나면(어느 길로든) 걷는다. 글은 보인 뒤에 넣는다 (role=status 가 읽어 준다) */
  var noteTimer = 0;
  /* 12-09 (점검 C2): 귀가 요약 한 장 (위 알림 — walkNotice) 과 이 쪽지는 같이 뜨지 않는다 — 둘 다 '<이름>가 돌아왔어' 로 시작한다.
     요약이 떠 있으면 쪽지는 요약이 사라진 뒤에 (카페에서 요약을 받고 바로 마을로 나오면 0.4 초 뒤 쪽지가 같이 떠서 3 초 동안 '돌아왔어' 가 둘 · 처음 0.3 초는 겹쳤다가 알림이 밑으로 튀었다).
     쪽지가 떠 있는데 요약이 오면 (미루지 않은 귀가 — 문어가 다락 문으로 들어온 때 놀이방 · 마당이었다) 쪽지를 걷었다가 요약 뒤에 다시. 쪽지에 포커스가 있으면 걷지 않는다.
     요약이 사라지는 0.15 초 (#toast 나가는 전환) 도 떠 있는 것으로 본다. 창이 열려 있으면 닫을 때 (annClosed), 방을 옮기는 중이면 옮긴 뒤 (goRoom) 에 다시 본다 — 창 밑의 쪽지는 낭독기가 못 읽는다.
     쪽지를 걷으면 (놀이방 · 마당을 떠남 · 다른 탭의 기록) 다시 띄울 것도 잊는다 (hideBackNote) */
  var noteLater = false;
  function walkFade() { return 160 * speed(); }
  function walkUp() { var t = $('toast'); return !!(ANN.walk && t && t.classList.contains('show')) || performance.now() - ANN.walkOff < walkFade(); }
  function noteYield() { var n = $('back-note'); if (n && !n.hidden && !n.contains(document.activeElement)) { hideBackNote(); noteLater = true; } }
  function noteAgain() {
    if (!noteLater || annBlocks() || roomJob) return;
    noteLater = false; var w = sceneView(); if (w === 'play' || w === 'yard') noteBack();
  }
  function noteBack() {
    if (!inPlay() || foreignTrip) return;   /* 11-24 (둘째 검토): 다른 탭이 기록을 바꾼 뒤 빨리 감는 옛 산책 (tripAway) 은 쪽지를 띄우지 않는다 — returnScene 의 세 자리와 homeWait 의 0.25 초 틱 모두 */
    var n = $('back-note'), t = $('back-note-txt'); if (!n || !t) return;
    var nm = S.octopus.name || '', txt = typeof STR.backNote === 'function' ? STR.backNote(nm) : (nm || '문어') + ' 돌아왔어.';
    if (!n.hidden && t.textContent === txt) return;
    if (walkUp()) { noteLater = true; return; }   /* 12-09 (점검 C2): 요약이 사라지면 (annGone → noteAgain) */
    clearTimeout(noteTimer); t.textContent = ''; n.hidden = false; noteTopPlace(); toastRefit();
    noteTimer = setTimeout(function () {   /* 이름은 따로 (긴 이름은 css 가 줄임표로 — 쪽지가 두 줄을 넘지 않게). 읽어 주는 글은 온전한 문장 그대로 */
      if (n.hidden) return;
      var who = nm || '문어';
      if (txt.indexOf(who) !== 0) { t.textContent = txt; return; }
      var a = document.createElement('span'), b = document.createElement('span');
      a.className = 'bn-name'; a.textContent = who; b.className = 'bn-rest'; b.textContent = txt.slice(who.length);
      t.appendChild(a); t.appendChild(b);
    }, 60);
  }
  function hideBackNote() {
    clearTimeout(noteTimer); noteLater = false;   /* 12-09 (점검 C2 검토): 걷으면 요약 뒤에 다시 띄울 것도 잊는다 (다락에 다녀온 뒤 끝난 귀가의 쪽지가 다시 뜨지 않게) */
    var n = $('back-note'), t = $('back-note-txt');
    if (n && !n.hidden) { if (n.contains(document.activeElement)) { var d = $('btn-play-door'); if (d && !d.hidden) d.focus({ preventScroll: true }); } n.hidden = true; }
    if (t) t.textContent = '';
  }
  function bindRooms() {
    function on(id, fn) {
      var b = $(id); if (!b) return;
      b.addEventListener('click', function (e) { fn(e.currentTarget, kbdClick(e)); });
      b.addEventListener('blur', function () { b.classList.remove('ring-off'); });
      b.addEventListener('keydown', function (e) { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); });   /* Enter 를 누르고 있으면: 도착한 방의 맞은편 문으로 포커스가 옮겨 가 자동 반복이 그 문을 또 연다 → 반복 키는 삼킨다 */
    }
    on('btn-door', function (b, k) { goRoom('play', b, k); });
    on('btn-yard', function (b, k) { goRoom('yard', b, k); });   /* 11-15 마당으로 (다락 뒷벽 문간 · 산책 중엔 가장자리 단추) */
    on('btn-yard-door', function (b, k) { goRoom('attic', b, k); });   /* 마당 현관 → 집 */
    on('btn-play-door', function (b, k) { goRoom('attic', b, k); });
    on('btn-machine', function (b, k) { openMachine(b, k); });
    on('btn-stair', function (b, k) { goRoom('loft', b, k); });
    on('btn-loft-stair', function (b, k) { goRoom('attic', b, k); });
    on('btn-sew', function () { openSew(); });
    on('btn-sew-doll', function () { openSew(); });   /* 11-18: 원피스 입은 마네킹 */
    on('btn-cook', function (b, k) { openCook(b, k); });   /* 11-15: 놀이방 조리대 → 부엌 */
    on('btn-table', function (b, k) { mealTableTap(b, k); });   /* 11-18 식탁: 앉기 · 앉아 있으면 먹기 */
    on('btn-seat', function (b, k) { mealTableTap(b, k); });    /* 11-18 식탁 노란 점: 앉기 */
    on('btn-call', function (b, k) { mealCall(b, k); });        /* 11-18 문어 부르기 칩 */
    [0, 1, 2, 3, 4, 5].forEach(function (i) { on('btn-plot' + i, function () { gardenAct(i); }); var b = $('btn-plot' + i); if (b) b.addEventListener('focus', plotLabels); });   /* 마당 텃밭 칸 (11-15: 마당이 보일 때 연 칸만 장면이 단추를 올린다) · 포커스 때 이름을 다시 (11-11: 씨앗 수 · 날짜가 바뀌었을 수 있다) */
    on('btn-salon', function () { openSalon(); });   /* 미용실 거울 (그림 위 투명 단추 — 톡은 장면이 그린 순서대로 넘긴다: 문어가 거울 옆이면 문어가 먼저) */
    on('btn-back-see', function (b, k) { goRoom('attic', b, k); });
    document.addEventListener('keydown', function () { var r = document.querySelectorAll('.ring-off'); for (var i = 0; i < r.length; i++) r[i].classList.remove('ring-off'); }, true);   /* 키를 누르면 링은 다시 (키보드로 이어 가는 사람) */
  }

  /* ───────────────────────── meal: 식탁 (docs/MEAL.md · 주인 11-18 "문어와 같이 먹기 — 문어가 그때 고른다 · 효과는 그날 하루") ─────────────────────────
     부엌에서 다 만든 요리 (K2 의 result 글 → cookMsg → mealDish) 가 놀이방 식탁에 하나 기다린다 (S.user.table). 식탁 · 노란 점을 누르면 내 캐릭터가 앉고,
     앉아서 식탁을 또 누르면 혼자 먹는다. 문어 부르기 칩 (#btn-call) 을 누르면: 저장소 다시 읽기 → MEAL.canCall → 장면 octCanCome → 대답을 그 자리에서 저장 →
     문어가 와서 앉고 → 생각 '…' (소리 없음) → 움츠림 → 누가 정했는지 알림 → 먹기 · 보기만 → 식사를 저장 (먹기 시작하는 순간) → 한 입씩 → 효과.
     연출은 저장된 사실을 다시 보여 줄 뿐이다 (새로고침 · 다른 탭 · 앨범은 기록의 행을 그린다). 얼굴은 늘 idle · 소리 · 진동 없음 (스펙 R17).
     장면 API (lane D, wip/round6/eat-spec.md §10.3) 는 하나하나 있는지 보고 부른다 — 2D 폴백 · 옛 장면엔 식탁이 없다 (요리만 기다린다). 식탁 자리 숫자는 쓰지 않는다 */
  var MEALR = window.MEAL || null;
  var mineMeals = [];          /* 이 탭이 쓴 식탁 기록 [{ table | entry, at }] (MEAL.MINE_MS 동안) — 다른 탭의 옛 저장이 와도 MEAL.merge 가 다시 얹는다 */
  var mealRun = null;          /* 지금 연출 { stage: serving (11-21: 요리를 들고 식탁으로) · coming · thinking · answer · eating, dish(요리 id), n(보인 행), busy, scene, t0, wakers, focus, ring } — 없으면 null */
  var mealSpot = { seat: null, call: null, dish: null };   /* 장면 on.tableSpot (장면 CSS px) */
  var mealDishKey;             /* 장면에 마지막으로 준 식탁 요리 id (undefined = 아직 안 줌) */
  var mealAppear = false;      /* 부엌이 열려 있는 동안 요리가 왔다 → 부엌이 닫히면 나타나기 박자 */
  var mealAura = { me: undefined, oct: undefined };       /* 장면에 마지막으로 준 효과 */
  var mealLeaving = false, mealNext = null, mealIv = 0;   /* mealNext = 개발용 '다음 식탁 대답' (?dev=1 을 직접 붙인 탭만): null · 'eat' · 'watch' · 'stop' · 'none' */
  function mealApi(fn) { return sceneMode === '3d' && !!scene && typeof scene[fn] === 'function'; }
  function octAtTable() { if (!mealApi('octAtTable')) return false; try { return !!scene.octAtTable(); } catch (e) { return false; } }
  function mealBusy() { return !!(mealRun && mealRun.busy); }   /* 부름을 누른 때부터 마지막 한 입까지 (K2 openCook · openMachine 이 먼저 본다) */
  function mealInfo() { if (!mealApi('tableInfo')) return null; try { return scene.tableInfo() || null; } catch (e) { return null; } }
  function mealSeated() { var i = mealInfo(); return !!i && i.me === 'seated'; }
  function mealTable() { var u = S.user; return isObj(u) && isObj(u.table) && typeof u.table.id === 'string' ? u.table : null; }   /* 읽기만 (지킴이가 자주 부른다 — userState 의 옮기기를 매번 돌리지 않는다) */
  /* 부엌 result 글 (K2 cookMsg 가 부른다): 검사 → 식탁에 하나 (기다리던 것은 바뀐다 — 부엌 수첩엔 남아 있다) → save 한 번 */
  function mealDish(d) {
    if (!MEALR) return false;
    var n = MEALR.normDish(d); if (!n) return false;
    var u = userState(), at = Date.now();
    n.at = at; u.table = n;
    save(); mineMeals.push({ table: n, at: at });
    var ov = $('cook-overlay');
    if (ov && ov.open) mealAppear = true; else mealTableSync(inPlay());
    mealUI(); updateSceneDesc();
    return true;
  }
  window.mealDish = mealDish; window.mealBusy = mealBusy;   /* 계약 (스펙 §10.2): 전역 이름 — 다른 갈래는 typeof 로 보고 부른다 */
  function mealTableSync(appear) {   /* 장면 식탁의 요리를 기록에 맞춘다 (같으면 그대로). 먹은 빈 접시는 장면이 내가 일어날 때까지 둔다 */
    if (!mealApi('setTableDish')) return;
    var t = mealTable(), key = t ? t.id : null;
    if (key === mealDishKey) return;
    try { scene.setTableDish(t ? { id: t.id, recipe: t.recipe, look: t.look, seed: t.seed, pic: MEALR ? MEALR.pic(t.recipe, t.look) : null } : null, { appear: !!appear && !!t }); mealDishKey = key; }
    catch (e) { console.warn('[app] setTableDish', e); }
  }
  /* 오늘의 효과 (MEAL.active — 기록에서 끌어낸다): 부팅 · 저장 뒤 · 다른 탭 · 1분 틱 · 다시 보일 때. 날이 바뀌면 둘 다 null. 먹는 연출 중엔 마지막 한 입 뒤 (피어나기) */
  function mealApply() {
    if (!MEALR || !mealApi('setAura')) return;
    if (mealRun && mealRun.stage === 'eating') return;
    var a = MEALR.active(S, todayKey());
    ['me', 'oct'].forEach(function (w) {
      if (mealAura[w] === a[w]) return;
      try { scene.setAura(w, a[w], { bloom: false }); mealAura[w] = a[w]; } catch (e) { console.warn('[app] setAura', e); }
    });
    updateSceneDesc();
  }
  function mealRefresh() { mealTableSync(false); mealApply(); mealUI(); }   /* 다시 그릴 때 (초기화 · 불러오기 · 다른 탭) */
  /* 문어 쪽 (MEAL.canCall): 돌아온 뒤 깨어 있는 틈은 깨어 있다 · 자는 중은 안 깨운다 · 산책 · 의식 · 미용실 · 다른 식사 연출 중은 바쁨 */
  function mealOct() {
    var c = sceneCeremony();
    return { seated: mealSeated(), away: oct.state === 'away' || c === 'depart', asleep: oct.state === 'sleep', busy: busy || !!c || !!salonRun || salonActive || mealBusy() || furnMode };
  }
  function mealCallOK() {
    if (!MEALR || mealBusy() || !mealSpot.call || !mealApi('octCanCome') || !inPlay()) return false;
    if (!MEALR.canCall(S, todayKey(), mealOct()).ok) return false;
    try { return !!scene.octCanCome(); } catch (e) { return false; }
  }
  /* 문어 부르기 칩 그림 16×16 (×floor(2·dpr) 기기 px): 지금 몸 색 머리 · 먹물 눈 · 호박색 부름 호 둘. 글자 없음 (이름은 aria-label) */
  var CALL_SVG = (function () {
    var R = { ink: [[5, 3, 6, 1], [4, 4, 1, 1], [11, 4, 1, 1], [3, 5, 1, 1], [12, 5, 1, 1], [2, 6, 1, 7], [13, 6, 1, 7], [2, 13, 1, 1], [5, 13, 1, 1], [10, 13, 1, 1], [13, 13, 1, 1], [3, 14, 2, 1], [6, 14, 4, 1], [11, 14, 2, 1]],
      body: [[5, 4, 6, 1], [4, 5, 8, 1], [3, 6, 10, 7], [3, 13, 2, 1], [6, 13, 4, 1], [11, 13, 2, 1]],
      eye: [[5, 8, 1, 2], [10, 8, 1, 2]], hi: [[5, 5, 2, 1]], arc: [[1, 1, 1, 1], [0, 2, 1, 2], [1, 4, 1, 1], [14, 1, 1, 1], [15, 2, 1, 2], [14, 4, 1, 1]] };
    var s = '<svg class="call-art" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true" focusable="false">';
    Object.keys(R).forEach(function (k) { R[k].forEach(function (q) { s += '<rect class="ca-' + k + '" x="' + q[0] + '" y="' + q[1] + '" width="' + q[2] + '" height="' + q[3] + '"/>'; }); });
    return '<span class="call-paper" aria-hidden="true"></span>' + s + '</svg>';   /* 그림은 종이의 형제 — 단추 기준 자리 하나만 (반올림이 쌓이지 않게) */
  })();
  function devPx(v, dpr) { return Math.round(v * dpr) / dpr; }
  /* 식탁 단추들: 노란 점 (내가 앉기 전) · 칩 (부를 수 있을 때만) · 식탁 단추 이름 · #scene 의 oct-table / meal-busy 표시. 연출 중엔 칩 · 점 · 식탁 단추가 숨는다 */
  function mealUI() {
    var sc = $('scene'), on3 = sceneMode === '3d', at = on3 && octAtTable(), bz = mealBusy();
    if (sc) { sc.classList.toggle('oct-table', at); sc.classList.toggle('meal-busy', bz); }
    var dpr = window.devicePixelRatio || 1, seat = $('btn-seat'), call = $('btn-call'), tb = $('btn-table');
    if (seat) {
      var p = on3 && !bz && inPlay() ? mealSpot.seat : null;
      if (!p) seat.hidden = true;
      else { var r0 = sc ? sc.getBoundingClientRect() : { left: 0, top: 0 }, ox = r0.left + (sc ? sc.clientLeft : 0), oy = r0.top + (sc ? sc.clientTop : 0); seat.style.left = (devPx(ox + p.x - 22, dpr) - ox) + 'px'; seat.style.top = (devPx(oy + p.y - 22, dpr) - oy) + 'px'; seat.hidden = false; }
    }
    if (call) {
      if (!(on3 && mealCallOK())) call.hidden = true;
      else {
        if (!call.firstChild) call.innerHTML = CALL_SVG;
        var q = mealSpot.call, W = sc ? sc.clientWidth : 0, H = sc ? sc.clientHeight : 0, lo = 8;
        if (layoutOne() && sc) { var st = $('status'); if (st && !st.hidden) lo = Math.max(lo, Math.ceil(st.getBoundingClientRect().bottom - sc.getBoundingClientRect().top) + 4); }   /* 위쪽 바 밑으로 들어가지 않게 */
        var x = clamp(q.x - 22, 8, Math.max(8, W - 52)), y = clamp(q.y - 48, lo, Math.max(lo, H - 52));   /* 44 px 누르는 곳 · 장면 안쪽 8 px · 문어 머리 위 */
        var col = (scene && typeof scene.color === 'function' && scene.color()) || S.octopus.color || '#e8463c', sr = sc ? sc.getBoundingClientRect() : { left: 0, top: 0 }, bx = sr.left + (sc ? sc.clientLeft : 0), by = sr.top + (sc ? sc.clientTop : 0), key = [x, y, bx, by, dpr, col].join('|');
        if (call._mk !== key) {   /* 바뀔 때만 쓴다 (지킴이가 300 ms 마다 부른다) */
          call._mk = key;
          call.style.left = (devPx(bx + x, dpr) - bx) + 'px'; call.style.top = (devPx(by + y, dpr) - by) + 'px';   /* 화면 기준 기기 px (장면 테두리 2 px 가 2.625 에선 5.25 기기 px) */
          var n = Math.max(1, Math.floor(2 * dpr)), paper = devPx(40, dpr), art = 16 * n / dpr;
          call.style.setProperty('--cp-o', devPx(2, dpr) + 'px'); call.style.setProperty('--cp-s', paper + 'px'); call.style.setProperty('--cp-b', (n / dpr) + 'px');
          call.style.setProperty('--cp-a', art + 'px'); call.style.setProperty('--cp-ao', (Math.round(2 * dpr) + Math.round((paper * dpr - 16 * n) / 2)) / dpr + 'px');
          call.style.color = col;
        }
        var cl = MEALR.aria('call', { name: S.octopus.name }); if (call.getAttribute('aria-label') !== cl) call.setAttribute('aria-label', cl);
        call.hidden = false;
      }
    }
    if (tb && MEALR) { var t = mealTable(), lbl = MEALR.aria('table', { recipe: t && t.recipe, seated: on3 && mealSeated() }); if (tb.getAttribute('aria-label') !== lbl) tb.setAttribute('aria-label', lbl); }
  }
  function mealSpots(p) {   /* 장면 on.tableSpot({ seat, call, dish }) — 바뀔 때만 온다 */
    p = isObj(p) ? p : {};
    function pt(v) { return isObj(v) && isFinite(v.x) && isFinite(v.y) ? { x: +v.x, y: +v.y } : null; }
    mealSpot = { seat: pt(p.seat), call: pt(p.call), dish: pt(p.dish) };
    mealUI();
  }
  /* 식탁 · 노란 점: 앉기 전이면 앉으러 간다. 앉아서 요리가 있으면 묻지 않고 먹는다 (문어가 앞 식사에서 아직 앉아 있으면 ate.oct false — 효과 없음).
     다만 문어가 앉아 있고 이 요리에 이미 적힌 대답이 있으면 그 대답을 다시 보여 준다 (지어낸 행이 생기지 않게) */
  function mealTableTap(b, kbd) {
    if (!MEALR || mealBusy() || !mealApi('playerSitTable') || !inPlay() || roomJob || furnMode) return false;
    if (!mealSeated()) { Promise.resolve(scene.playerSitTable()).then(function () { mealUI(); updateSceneDesc(); }, function (e) { console.warn('[app] playerSitTable', e); }); return true; }
    var t = mealTable(); if (!t) return false;
    var had = MEALR.entryFor(S, t.id);
    if (octAtTable() && had && isObj(had.ask)) { mealStage(had, { focus: b, ring: kbd }); return true; }
    var my = mealRun = mealNewRun('eating', t.id, b, kbd);
    mealUI();
    mealEatRun(my, octAtTable() ? false : null);
    return true;
  }
  function mealNewRun(stage, dishId, focus, ring) { return { stage: stage, dish: dishId, n: 0, busy: true, scene: scene, t0: Date.now(), wakers: [], focus: focus || null, ring: !!ring }; }
  /* 문어 부르기 (한 처리기 안에서): 저장소 다시 읽기 → 규칙 · 장면이 둘 다 된다고 할 때만 대답을 저장 (요리 하나에 대답 하나 — 이미 있으면 그대로) → 연출 */
  function mealCall(b, kbd) {
    if (!MEALR || mealBusy() || !mealApi('octToTable') || !mealApi('octCanCome')) return false;
    var call = $('btn-call'); if (call) call.hidden = true;
    syncFromStore();
    var today = todayKey();
    if (!MEALR.canCall(S, today, mealOct()).ok) { mealUI(); return false; }
    var can = false; try { can = !!scene.octCanCome(); } catch (e) { can = false; }
    if (!can) { mealUI(); return false; }
    var t = mealTable(), had = MEALR.entryFor(S, t.id), fresh = !(had && isObj(had.ask));
    var dev = fresh && DEV_EXPLICIT && mealNext ? MEALR.humanAnswer(mealNext === 'none' ? null : mealNext) : undefined;
    var e = MEALR.makeAsk(S, { at: Date.now(), today: today, dish: t, answer: dev });
    if (!e || !isObj(e.ask)) { mealUI(); return false; }
    if (fresh) { if (dev) mealNext = null; save(); mineMeals.push({ entry: e, at: Date.now() }); }
    mealStage(e, { focus: b, ring: kbd });
    return true;
  }
  function mealWait(my, ms) {
    if (mealRun !== my) return Promise.resolve();
    return new Promise(function (res) {
      var t = 0;
      function done() { clearTimeout(t); var i = my.wakers.indexOf(done); if (i >= 0) my.wakers.splice(i, 1); res(); }
      t = setTimeout(done, Math.max(0, ms));
      my.wakers.push(done);
    });
  }
  function mealBeat(my, name, ms) {   /* 장면 박자 (octTableBeat) — 장면이 늦거나 없어도 ms 뒤엔 다음으로 */
    var p = Promise.resolve();
    if (mealApi('octTableBeat')) { try { p = Promise.resolve(scene.octTableBeat(name)); } catch (e) { console.warn('[app] octTableBeat', e); } }
    return Promise.race([p, mealWait(my, (ms + 600) * speed())]);
  }
  /* 연출 (스펙 §4.3): 오기 → 생각 1.0 s ('…' 1.2 s, 소리 없음) → 움츠림 → 알림 (누가 정했나) → 먹기 · 보기만 → 0.5 s → 식사. 이미 앉아 있으면 걸어오지 않는다 */
  function mealStage(e, o) {
    o = o || {};
    if (mealRun) return false;
    var my = mealRun = mealNewRun('coming', e.dish, o.focus, o.ring), red = reduced();
    my.oct = true;   /* 11-24 (둘째 검토): 문어가 끼는 연출 — 산책이 시작되면 (출발 의식이 문어를 식탁에서 먼저 내려놓아도) 끊는다 (mealTick) */
    mealUI();
    function live() { return mealRun === my && scene === my.scene; }
    var come;
    try { come = Promise.resolve(scene.octToTable({ instant: red })); } catch (err) { come = Promise.resolve(false); }
    Promise.race([come, mealWait(my, 12000 * speed())]).then(function (ok) {
      if (!live()) return;
      if (ok !== true && !octAtTable()) { mealAbort(my, false); return; }   /* 장면이 못 온다고 했다 (그새 잠듦 · 의식): 대답은 그 요리에 남고 행은 없다 */
      my.stage = 'thinking'; mealUI(); updateSceneDesc();
      bubble('…', 1200, 'think', { silent: true });   /* 생각 말풍선 (스펙 R17: 식탁엔 소리가 없다) */
      return mealBeat(my, 'think', 1000).then(function () {
        if (!live()) return;
        my.stage = 'answer';
        return mealBeat(my, 'ponder', 120);
      }).then(function () {
        if (!live()) return;
        var cur = MEALR.entryFor(S, my.dish) || e, a = cur.ask || {}, tp = MEALR.toastParts(cur, S.octopus.name);
        if (tp) octToast(tp.tail ? [tp.text, ' ', h('span', { class: 'lby', text: tp.tail })] : [tp.text]);
        if (a.action === 'stop') { mealAbort(my, false); return; }   /* 다락으로 돌아가기로 함 (개발용 · 나중 모델 길): 먹지 않고 나간다 */
        var together = a.action === 'eat';
        return mealBeat(my, together ? 'eat' : 'watch', 120).then(function () { return mealWait(my, 500 * speed()); }).then(function () {
          if (!live()) return;
          if (!octAtTable()) { mealAbort(my, true); return; }   /* 문어가 식탁에 없으면 (그새 산책 · 잠) 같이 먹은 · 지켜본 식사로 적지 않는다 — 요리와 대답은 그대로 */
          return mealEatRun(my, together);
        });
      });
    }).catch(function (err) { console.warn('[app] meal stage', err); if (mealRun === my) { if (my.stage === 'eating') mealFinish(my); else mealAbort(my, true); } });
    return true;
  }
  /* 식사: 먼저 저장 (스펙 R9 — 기록 · 식탁 비우기 한 번에) → 대답 행 (문어가 앉아 있던 식사만) → 한 입씩 (같이: 나 · 문어 · 나 · 문어 / 아니면 나 넷) → 효과 피어나기 → 식사 행 */
  function mealEatRun(my, octVal) {
    var tl = mealTable(); my.look = tl && tl.id === my.dish ? tl.look : null;   /* 11-21: 큰 그림의 구운 정도 (식사를 저장하면 식탁 칸이 빈다) */
    var e = MEALR.eat(S, { at: Date.now(), today: todayKey(), oct: octVal, dish: my.dish });
    if (!e || !isObj(e.ate)) { mealEnd(my); return; }
    my.stage = 'eating';
    if (!mealTable()) mealDishKey = null;   /* 빈 접시는 장면이 내가 일어날 때까지 둔다 (setTableDish(null) 을 부르지 않는다) */
    save(); mineMeals.push({ entry: e, at: Date.now() });
    mealUI(); mealRows(my, 1); updateSceneDesc();
    mealCloseOpen(my, e);   /* 11-21 7차: 먹는 동안 큰 요리 그림 (첫 입부터 마지막 입까지) */
    var red = reduced(), who = e.ate.oct === true ? ['me', 'oct', 'me', 'oct'] : ['me', 'me', 'me', 'me'];
    function live() { return mealRun === my && scene === my.scene && my.stage === 'eating'; }
    var p = mealWait(my, (red ? 0 : 250) * speed());
    who.forEach(function (w, wi) {
      p = p.then(function () {
        if (!live()) return;
        mealCloseBite(my, wi, w, red);
        var b = Promise.resolve();
        if (mealApi('mealBite')) { try { b = Promise.resolve(scene.mealBite(w)); } catch (err) { console.warn('[app] mealBite', err); } }
        return Promise.race([b, mealWait(my, 1500 * speed())]);
      });
    });
    return p.then(function () { if (live()) mealFinish(my, true); }, function (err) { console.warn('[app] meal bites', err); if (mealRun === my) mealFinish(my); });
  }
  /* 식사 끝 (bloom = 정상으로 끝남: 효과가 피어난다. 아니면 감기 — 남은 조각은 치우고 효과는 그냥 켠다) */
  function mealFinish(my, bloom) {
    if (!my || mealRun !== my) return false;
    var e = MEALR.entryFor(S, my.dish), a = MEALR.active(S, todayKey());
    if (!bloom && mealApi('setTableDish')) { try { scene.setTableDish(null, { appear: false }); } catch (err) { /* 장면 없음 */ } mealDishKey = undefined; }
    if (mealApi('setAura')) ['me', 'oct'].forEach(function (w) {
      try { scene.setAura(w, a[w], { bloom: !!bloom && !!a[w] && (w === 'me' || (e && e.ate && e.ate.oct === true)) }); mealAura[w] = a[w]; } catch (err) { console.warn('[app] setAura', err); }
    });
    mealRows(my, 2);
    mealEnd(my);
    return true;
  }
  /* 식사 전 멈춤 (일어남 · 방을 나감 · 산책 초대 · 숨은 탭 · 장면 잃음 · 장면이 거절): 문어는 나간다 (방이 바뀌었거나 숨었으면 바로). 요리는 남고, 적힌 대답은 그 요리에 그대로 */
  function mealAbort(my, instant) {
    if (!mealEnd(my)) return false;
    var i = mealInfo();
    if (i && i.oct && i.oct !== 'none' && i.oct !== 'leaving') mealLeave(instant);
    return true;
  }
  function mealEnd(my) {
    if (!my || mealRun !== my) return false;
    mealRun = null; mealCloseHide();
    my.wakers.splice(0).forEach(function (f) { f(); });
    try { mealTableSync(false); mealUI(); updateSceneDesc(); }
    catch (e) { console.warn('[app] meal end', e); }
    if (my.focus && (!document.activeElement || document.activeElement === document.body)) {   /* 키보드로 불렀으면 (칩은 연출 중 숨었다) 식탁 단추로 돌아온다 */
      var b = $('btn-call'); if (!b || b.hidden) b = $('btn-table');
      if (b && !b.hidden) focusRoomBtn(b, my.ring);
    }
    return true;
  }
  /* 불러오기 · 초기화: 연출을 접고 식탁의 문어를 바로 다락으로 (그 뒤 octInitial 이 다락 자리에 놓는다) */
  function mealDrop() {
    if (mealRun) { var my = mealRun; if (my.stage === 'eating') mealFinish(my, false); else if (my.stage === 'serving') mealServeCut(my); else mealEnd(my); }
    if (octAtTable() && mealApi('octLeaveTable')) { try { scene.octLeaveTable({ instant: true }); } catch (e) { console.warn('[app] octLeaveTable', e); } }
  }
  function mealLeave(instant) {   /* 문어가 식탁을 떠난다 (일어남 · 방을 나감) → 다 떠나면 미뤄 둔 것 (쉬기 · 돌아다니기) */
    if (mealLeaving || !mealApi('octLeaveTable')) return;
    mealLeaving = true;
    var p; try { p = Promise.resolve(scene.octLeaveTable({ instant: !!instant })); } catch (e) { p = Promise.resolve(); }
    Promise.race([p, new Promise(function (r) { setTimeout(r, 8000); })]).then(function () {
      mealLeaving = false; mealUI(); updateSceneDesc();
      if (!octAtTable()) { syncRest(); if (rest) restTick(); }
    });
  }
  /* 지킴이 (300 ms · 다시 보일 때): 연출 중 — 장면이 바뀜 · 놀이방을 나감 · 산책 초대 · 숨은 탭이면 바로, 일어났으면 걸어서, 너무 길면 감기.
     연출 밖 — 식탁에 앉은 문어는 내가 일어나면 걸어 나가고, 방이 바뀌면 바로 */
  function mealTick() {
    if (!MEALR) return;
    var my = mealRun;
    if (my) {
      var gone = scene !== my.scene || sceneMode !== '3d', away = gone || roomNow() !== 'play' || (busy && (my.oct || octAtTable())) || document.hidden;   /* 11-24 (검토): 산책 중 (귀가 기다림 포함) 혼자 먹기 · 들고 가기는 끊지 않는다 — 문어가 끼는 연출 (my.oct: 부르기) 이거나 문어가 식탁에 있을 때만 */
      var stood = !away && my.stage !== 'coming' && my.stage !== 'serving' && !mealSeated(), late = Date.now() - my.t0 > 30000 * speed();
      if (away || stood || late) { if (my.stage === 'eating') mealFinish(my, false); else if (my.stage === 'serving') mealServeCut(my); else mealAbort(my, away); }   /* 11-21: 들고 가는 중이면 끝 상태로 (요리는 식탁에 · 부르지 않는다) */
    } else if (octAtTable() && !mealLeaving) {
      if (roomNow() !== 'play' || busy) mealLeave(true);
      else if (!mealSeated()) mealLeave(false);
    }
    if (inPlay() || octAtTable()) mealUI();
    else { var sc = $('scene'); if (sc && (sc.classList.contains('oct-table') || sc.classList.contains('meal-busy'))) mealUI(); }
  }
  function mealRoom(v) {   /* 보이는 장소가 바뀜 (syncRoomUI): 놀이방에 들어오면 요리를 (나타나기 없이) 놓고, 나가면 단추를 숨긴다 */
    if (v === 'play') mealTableSync(false);
    mealTick();
    if (v !== 'play') { ['btn-seat', 'btn-call'].forEach(function (id) { var b = $(id); if (b) b.hidden = true; }); }
  }
  /* 식탁 기록 행 DOM (MEAL.rows → 집 목소리 '식탁' 행 + 누가 정했나 꼬리 span.lby). 모델 말은 data-raw — 한 글자도 안 바꾼다 */
  function mealRowDOM(e, r) {
    var row;
    if (r.voice === 'octopus') row = logRow(r.label, rawSpan(r.text, r.raw ? 'model' : null), 'c-amber', false, r.expr || 'idle');
    else row = logRow(r.label, document.createTextNode(r.text), 'c-amber', false, null);
    if (r.tail) { var tx = row.querySelector('.ltext'); if (tx) { tx.appendChild(document.createTextNode(' ')); tx.appendChild(h('span', { class: 'lby', text: r.tail })); } }
    row.setAttribute('data-meal', String(e.id)); row.setAttribute('data-n', String(r.n));
    return row;
  }
  function mealRowsDOM(e) {   /* 먹은 기록의 행 (연출 중인 식사는 지금 박자까지 — 두 번 그리지 않는다) */
    if (!MEALR || !isObj(e)) return [];
    var lim = mealRun && mealRun.dish === e.dish ? mealRun.n : 2;
    return MEALR.rows(e, S.octopus.name, todayKey()).filter(function (r) { return r.n <= lim; }).map(function (r) { return mealRowDOM(e, r); });
  }
  function mealRows(my, upto) {   /* 연출 박자에 맞춰 오늘 칸에 붙인다 */
    var e = MEALR.entryFor(S, my.dish);
    var rows = e ? MEALR.rows(e, S.octopus.name, todayKey()).filter(function (r) { return r.n > my.n && r.n <= upto; }) : [];
    my.n = Math.max(my.n, upto);
    if (!rows.length || !$('log')) return;
    var sec = ensureTodaySection();
    rows.forEach(function (r) { appendLogRow(sec, mealRowDOM(e, r)); });
  }
  function mealsAll() { return S.user && Array.isArray(S.user.meals) ? S.user.meals : []; }
  function mealsOn(key) { return mealsAll().filter(function (m) { return isObj(m) && isObj(m.ate) && m.ate.date === key; }); }   /* 그날 먹은 기록 (행은 먹은 날에) */
  /* 저장 사본에서만 1년 넘은 식탁 기록의 seed · raw 를 뺀다 (slimAsks 와 같다 — line 은 안 뺀다). 뺄 게 없으면 null */
  function slimMeals() {
    var m = MEALR && S.user && Array.isArray(S.user.meals) ? MEALR.slim(S.user.meals, todayKey()) : null;
    return m ? Object.assign({}, S.user, { meals: m }) : null;
  }
  function mealInit() {
    var ov = $('cook-overlay');
    if (ov) ov.addEventListener('close', function () { if (homeWaitOn && inPlay()) { hideBackNote(); noteBack(); }   /* [7-C] 11-24: 부엌에 있는 동안 문어가 돌아왔으면 쪽지 글을 다시 쓴다 — 부엌이 열려 있는 동안엔 화면 낭독기가 못 읽었다 (role=status) */
      if (mealServeOnClose()) return; if (!mealAppear) return; mealAppear = false; if (inPlay()) mealTableSync(true); mealUI(); updateSceneDesc(); });   /* 부엌이 닫히면 방금 온 요리가 식탁에 나타난다 */
    document.addEventListener('visibilitychange', function () { mealTick(); if (!document.hidden) mealApply(); });
    if (!mealIv) mealIv = setInterval(mealTick, 300);
    mealRefresh();
  }

  /* ───────────────────────── stick: 내 캐릭터 움직이기 — 발자국 손잡이(가상 스틱) + 방향키 (주인 11-08) ───────────────────────── */
  /* 주인 11-08: 모바일 게임의 왼쪽 아래 흐린 동그라미 + 발자국 아이콘을 보고 "바닥 톡보다 훨씬 자연스럽다" → 1차 조작 = 장면(#scene) 왼쪽 아래 발자국 손잡이(#stick), 보조 = 방향키 · WASD (데스크톱).
     바닥 톡으로 걷기 · 가상 D패드는 만들지 않는다 (docs/OWNER_DECISIONS.md 11-08). 장면 계약은 docs/SCENE.md '내 캐릭터 › 움직이기': setPlayerInput({ x, y } | null) · playerInputAllowed() · on.playerInput(allowed) · on.playerStep().
     스틱 위에서 시작한 포인터는 스틱만 잡는다 (setPointerCapture — 문어 쪽 손가락 문법(밀기 · 핀치 · 돌려 보기 · 톡)과 안 겹친다, 캔버스로 안 간다). 중심에서의 벡터를 반지름 22px 로 나눠 0..1 로 자르고, 데드존 0.15 안이면 { 0, 0 } (잡고만 있음),
     밖이면 데드존을 뺀 비율 → scene.setPlayerInput({ x, y }) (화면 위 = +y) · 손을 떼면 null (장면이 멈추고 도착 눌림 한 번). 손잡이(와 발자국 그림)는 벡터만큼 (최대 22px, --kx · --ky). 잡고 있는 동안 .on (또렷).
     키보드: 눌린 키 집합 → 합성 벡터(대각선 정규화) → 같은 API, 다 떼면 null. 열린 <dialog> 가 있거나 포커스가 글자 입력 · select · 슬라이더 · 장면 밖 스크롤 영역(#log) 이면 무시 (그땐 preventDefault 도 안 한다 — 시트 안 조작 · 글자 입력 · 로그 굴리기 그대로); 단추 포커스는 무시하지 않는다 (문을 지나면 포커스가 문 단추에 있다). 처리할 땐 preventDefault (페이지 스크롤 방지).
     WASD 는 e.code 로 본다 (한글 자판에서 ㅈㅁㄴㅇ 를 눌러도 같은 자리). 두 입력이 겹치면 스틱이 이긴다 (스틱을 잡은 동안 키는 쌓이기만 하고, 놓으면 키 쪽으로).
     보이기: 장면이 on.playerInput(allowed) 를 바뀔 때만 보낸다 (다락 · 놀이방이 보일 때만 — 바깥 · 입장 연출 · 문 작업 · 전환 · 놀이 kit 중엔 false) → hidden 과 #scene.stick-on (구석 쪽지가 위로 비킨다).
     2D 폴백 · 장면에 API 가 없으면 늘 숨김. 숨을 땐 잡고 있던 손가락 · 키도 놓는다 (멈춤). 설정의 모션 줄이기와 무관하게 쓸 수 있다.
     소리: 장면이 on.playerStep() 을 쏘면 AUDIO.on('step') — js/audio.js 엔 아직 'step' 갈래가 없어 조용하다 (발소리 step_1~4 는 소리 한 벌에 있다 · 소리 세션 몫, BACKLOG '안 불리는 소리 연결') */
  var STICK_R = 22, STICK_DEAD = 0.15, STICK_FULL = 0.5;
  var STICK_KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, 1], KeyS: [0, -1] };
  var stk = { allowed: false, pid: null, keys: {}, vec: null, sent: 0, ox: 0, oy: 0 };
  function stickApi() { return !!scene && sceneMode === '3d' && typeof scene.setPlayerInput === 'function'; }
  function stickSend(v) {   /* 장면에 입력 벡터 (같은 값은 다시 안 보낸다 — 키 자동 반복 · 데드존 안 움직임) */
    var nv = v ? { x: +v.x || 0, y: +v.y || 0 } : null;
    var same = (!nv && !stk.vec) || (!!nv && !!stk.vec && nv.x === stk.vec.x && nv.y === stk.vec.y);
    stk.vec = nv;
    if (same || !stickApi()) return;
    stk.sent++;
    try { scene.setPlayerInput(nv ? { x: nv.x, y: nv.y } : null); } catch (e) { console.warn('[app] setPlayerInput', e); }
  }
  function stickKnob(dx, dy) {   /* 손잡이 + 발자국 그림을 벡터만큼 (정수 px, 최대 반지름) */
    var el = $('stick'); if (!el) return;
    if (!dx && !dy) { el.style.removeProperty('--kx'); el.style.removeProperty('--ky'); return; }
    el.style.setProperty('--kx', Math.round(dx) + 'px'); el.style.setProperty('--ky', Math.round(dy) + 'px');
  }
  function stickFromPointer(el, e) {
    var dx = e.clientX - stk.ox, dy = e.clientY - stk.oy, len = Math.hypot(dx, dy);   /* 가운데 = 처음 누른 자리 (떠다니는 스틱) */
    var k = Math.min(1, len / STICK_R);   /* 0..1 */
    stickKnob(len ? dx / len * k * STICK_R : 0, len ? dy / len * k * STICK_R : 0);
    if (!len || k < STICK_DEAD) { stickSend({ x: 0, y: 0 }); return; }   /* 데드존: 잡고만 있다 (멈춤 · 도착 눌림은 놓을 때 한 번) */
    var m = Math.min(1, (k - STICK_DEAD) / (STICK_FULL - STICK_DEAD));   /* 반쯤만 밀어도 제 속도 — 22px 손잡이에서 끝까지 밀어야 빨라지면 답답하다 (주인 11-10) */
    stickSend({ x: dx / len * m, y: -dy / len * m });   /* 화면 위 = +y */
  }
  function busyRoomWalk() { return !!document.querySelector('dialog[open]'); }
  function stickKeyVec() {   /* 눌린 키들의 합성 벡터 (없으면 null · 서로 상쇄면 { 0, 0 }) */
    var x = 0, y = 0, any = false;
    Object.keys(stk.keys).forEach(function (k) { var d = STICK_KEYS[k]; if (d) { x += d[0]; y += d[1]; any = true; } });
    if (!any) return null;
    var l = Math.hypot(x, y); return l ? { x: x / l, y: y / l } : { x: 0, y: 0 };
  }
  function stickRelease(el) {   /* 손을 뗌 (또는 숨김 · 탭을 떠남): 멈춤 · 손잡이 가운데로 · 키가 남아 있으면 그쪽으로 */
    el = el || $('stick');
    if (stk.pid != null) { var pid = stk.pid; stk.pid = null; if (el) { try { el.releasePointerCapture(pid); } catch (e) { /* 이미 풀림 */ } } }
    if (el) { el.classList.remove('on'); stickKnob(0, 0); el.style.removeProperty('left'); el.style.removeProperty('top'); el.style.removeProperty('bottom'); }   /* 제자리(왼쪽 아래)로 */
    stickSend(stickKeyVec());
  }
  function stickKeyIgnored() {   /* 열린 창 · 글자 입력(input · textarea · select · contenteditable · 슬라이더) · 장면 밖 스크롤 영역(#log 등 role=log) 에 포커스가 있으면 방향키를 그대로 둔다 (시트 안 조작 · 로그 굴리기와 안 섞이게).
                                    단추 포커스는 무시하지 않는다 — 방을 옮기면 focusRoomBtn 이 도착한 문 단추에, 시트를 닫으면 브라우저가 연 단추에 포커스를 두므로 단추를 뺐다간 문을 지난 뒤 · 설정을 닫은 뒤 방향키가 아무 일도 안 했다 (리뷰 11-09, 단추는 방향키를 안 쓴다) */
    if (!stk.allowed || !stickApi()) return true;
    if (document.querySelector('dialog[open]')) return true;
    var ae = document.activeElement;
    if (!ae || ae === document.body || ae === document.documentElement) return false;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) || ae.isContentEditable || ae.getAttribute('role') === 'slider') return true;
    var sc = $('scene');
    return !!(ae.closest && (ae.closest('[role="log"]') || (ae.scrollHeight > ae.clientHeight + 1 && !(sc && sc.contains(ae)))));
  }
  function stickKey(e, down) {
    if (!e) return;
    var k = /^Key[WASD]$/.test(e.code || '') ? e.code : e.key;
    if (!STICK_KEYS[k]) return;
    if (down) {
      if (e.ctrlKey || e.metaKey || e.altKey) { if (!stk.keys[k]) return; delete stk.keys[k]; }   /* 수정키 조합(브라우저 단축키)은 새 누름이 아니다 — 이미 눌린 키면 놓은 것으로 (keyup 은 수정키와 상관없이 지운다: 방향키를 누른 채 Ctrl/Cmd 를 누르고 떼면 keyup 이 버려져 손을 뗀 뒤에도 걸었다, 리뷰 11-09) */
      else { if (stickKeyIgnored()) return; if (e.repeat) { if (stk.keys[k]) e.preventDefault(); return; }   /* 자동 반복은 이미 눌린 키만 유지하고 새로 등록하지 않는다 (창이 열린 채 누르고 있던 키가 창이 닫히는 순간 걷게 하지 않게) */
        stk.keys[k] = 1; e.preventDefault();
        var fa = document.activeElement; if (fa && fa.blur && fa.closest && fa.closest('.scene-spot, .scene-door')) fa.blur(); }   /* 걷기 키를 누르면 방 단추(오락기 · 문)의 포커스를 놓는다 — 브라우저가 키 입력에 :focus-visible 노란 테두리를 켰다 (주인 11-10). Tab 으로 옮겨 온 링은 걷기 전까지 그대로 */
    }
    else { if (!stk.keys[k]) return; delete stk.keys[k]; }
    if (stk.pid != null) return;   /* 스틱을 잡고 있으면 스틱이 이긴다 */
    stickSend(stickKeyVec());
  }
  function stickShow(allowed) {   /* 장면의 on.playerInput(allowed) · stickSync: hidden 과 #scene.stick-on. 숨길 땐 다 놓는다 */
    var el = $('stick'), sc = $('scene'), zn = $('stick-zone');
    allowed = !!allowed && stickApi();
    /* 11-18 (주인: "따로 뚝 끊기는 게 핵심"): 내가 방을 옮기는 동안 (문까지 걷기 · 문 작업 · 전환 — scene.playerInputPause) 은 쥐고 있던 손가락 · 키를 놓지 않는다.
       스틱 그림만 숨기고 누르는 구역은 남겨 손가락을 계속 잡고 있다가, 도착하면 쥐고 있던 쪽으로 이어 걷는다. 그 밖의 막힘 (창 · 가구 모드 · 바깥 · 연출) 은 예전처럼 다 놓는다 */
    var pass = !allowed && stickApi() && typeof scene.playerInputPause === 'function' && !!scene.playerInputPause() && (stk.pid != null || !!stickKeyVec());
    if (!allowed && !pass) { stk.keys = {}; stickRelease(el); }
    var was = stk.allowed; stk.allowed = allowed;
    if (el && el.hidden !== !allowed) el.hidden = !allowed;
    var zh = !allowed && !(pass && stk.pid != null); if (zn && zn.hidden !== zh) { zn.hidden = zh; var nb = $('npc-box'); if (npcNow && nb && !nb.hidden) npcPlace(nb); }   /* 12-12: 스틱 칸이 나타나거나 숨을 때 대사창 자리를 다시 (칸이 나타난 뒤에 예전 자리에 남아 걷기를 덮지 않게) */
    if (sc && sc.classList.contains('stick-on') !== allowed) sc.classList.toggle('stick-on', allowed);
    if (allowed && !was) {   /* 다시 받는다: 쥐고 있던 값을 새로 보낸다 (장면은 막힌 동안 입력을 지웠다) */
      if (busyRoomWalk()) { stk.keys = {}; stickRelease(el); }   /* 그사이 창 (살림 등) 이 열렸으면 놓는다 — 창 뒤에서 걷지 않게 (검증 11-18) */
      else { var keep = stk.pid != null ? stk.vec : stickKeyVec(); stk.vec = null; stickSend(keep); }
    }
  }
  function stickSync() { stickShow(stickApi() && typeof scene.playerInputAllowed === 'function' ? !!scene.playerInputAllowed() : false); }
  function bindStick() {
    var el = $('stick'); if (!el) return;
    var zone = $('stick-zone') || el;   /* 누르는 곳은 구역, 보이는 것은 #stick (pointer-events 없음) */
    zone.addEventListener('pointerdown', function (e) {
      if (!stk.allowed || !stickApi() || el.hidden) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (stk.pid != null) return;   /* 두 번째 손가락은 무시 */
      e.preventDefault(); e.stopPropagation();
      stk.pid = e.pointerId;
      try { zone.setPointerCapture(e.pointerId); } catch (err) { /* 캡처 못 함: 그래도 구역 위에서의 move 는 받는다 */ }
      /* 스틱 가운데를 누른 자리로 (장면 안쪽으로 반 칸 여유) */
      var host = el.offsetParent || document.body, hr = host.getBoundingClientRect(), half = el.offsetWidth / 2;
      var cx = Math.max(hr.left + half + 4, Math.min(hr.right - half - 4, e.clientX)), cy = Math.max(hr.top + half + 4, Math.min(hr.bottom - half - 4, e.clientY));
      stk.ox = e.clientX; stk.oy = e.clientY;   /* 11-24 (갈래 P · 검증): 벡터는 진짜 누른 자리에서 잰다 — 그림만 장면 안쪽으로 당긴다. 당긴 자리에서 재면 왼쪽 · 아래 가장자리 40 px 안을 누르기만 해도 (끌지 않아도) 끝까지 민 것이 되어, 90 ms 톡이 문으로 걸어 들어가 되돌아갔다 */
      el.style.left = Math.round(cx - hr.left - half) + 'px'; el.style.top = Math.round(cy - hr.top - half) + 'px'; el.style.bottom = 'auto';
      el.classList.add('on');
      stickFromPointer(el, e);
      stk.tap = scene && typeof scene.pickAt === 'function' ? (function () { var pk = scene.pickAt(e.clientX, e.clientY); return pk && pk.kind === 'spot' ? { x: e.clientX, y: e.clientY, t: Date.now(), far: false } : null; })() : null;   /* 11-22 (검증): 스틱 칸 밑의 그려진 자리 (공연장 '밖으로' · 표지판) — 짧게 톡하면 그 자리를 누른다 (끌면 예전처럼 스틱) */
    });
    zone.addEventListener('pointermove', function (e) { if (stk.pid == null || stk.pid !== e.pointerId) return; e.preventDefault(); e.stopPropagation(); if (stk.tap && Math.hypot(e.clientX - stk.tap.x, e.clientY - stk.tap.y) > 10) stk.tap.far = true; stickFromPointer(el, e); });
    function up(e) { if (stk.pid == null || stk.pid !== e.pointerId) return; e.stopPropagation(); var tp = stk.tap; stk.tap = null; stickRelease(el); if (tp && !tp.far && e.type === 'pointerup' && Date.now() - tp.t < 400 && scene && typeof scene.spotTapAt === 'function') scene.spotTapAt(tp.x, tp.y); if (!stk.allowed && zone !== el && !zone.hidden) zone.hidden = true; }   /* 방을 옮기는 사이 손을 떼면 그때 놓는다 (구역도 숨는다) */
    zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up); zone.addEventListener('lostpointercapture', up);
    zone.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });   /* 길게 누르고 있어도 메뉴가 뜨지 않게 */
    document.addEventListener('keydown', function (e) { stickKey(e, true); });
    document.addEventListener('keyup', function (e) { stickKey(e, false); });
    window.addEventListener('blur', function () { stk.keys = {}; stickRelease(el); });   /* 탭 · 창을 떠나면 다 놓는다 (keyup 을 못 받는다) */
    document.addEventListener('visibilitychange', function () { if (document.hidden) { stk.keys = {}; stickRelease(el); } });
  }

  /* ───────────────────────── tip: 상태 줄의 작은 말풍선 ───────────────────────── */
  /* '데모'·등불을 누르면 그 아래 짧은 한 줄 (#tip, role=status · polite). 2.5 s 뒤 사라지고, 같은 것을 다시 누르거나 다른 곳을 누르면 바로 닫힌다.
     모양 전환은 css (모션 줄이기면 그냥 나타난다). 자리: 누른 것 아래 가운데, 상태 줄 안쪽 16px 안 (정수 px).
     말풍선은 큰 버튼(#btn-go) 위에 겹쳐 뜬다 → 떠 있는 동안 말풍선을 누르면 말풍선만 닫히고 아래 버튼은 눌리지 않는다 (css .tip.show 가 탭을 받는다 · bindTip).
     head = 첫 줄 (등불: 폰 폭에서 상태 줄에 안 보이는 방 제목) */
  var TIP_MS = 2500, tipTimer = 0, tipFor = null, tipVW = 0;
  function tip(anchor, text, head) {
    var t = $('tip'), host = $('status'); if (!t || !host || !anchor) return;
    if (tipFor === anchor && t.classList.contains('show')) { hideTip(); return; }
    clearTimeout(tipTimer); tipFor = anchor; tipVW = window.innerWidth;
    t.textContent = '';
    if (head) t.appendChild(h('span', { class: 'tip-head', text: head }));
    t.appendChild(h('span', { class: 'tip-line', text: text }));
    var hr = host.getBoundingClientRect(), ar = anchor.getBoundingClientRect(), w = Math.ceil(t.getBoundingClientRect().width), cx = ar.left + ar.width / 2 - hr.left;
    var sh = layoutOne() && $('shell') ? $('shell').getBoundingClientRect() : hr, lo = sh.left + 16 - hr.left, hi = sh.right - 16 - w - hr.left;   /* 한 화면 배치에선 상태 줄이 좁은 쪽지라 화면(#shell) 폭 안에서 맞춘다 */
    var left = Math.round(clamp(cx - w / 2, lo, Math.max(lo, hi)));   /* 상태 줄 바깥 상자 기준 (테두리 포함) */
    t.style.left = (left - host.clientLeft) + 'px'; t.style.setProperty('--tip-x', Math.round(clamp(cx - left, 10, Math.max(10, w - 10))) + 'px');   /* left 는 테두리 안쪽(패딩 상자) 기준이라 테두리 폭만큼 뺀다 */
    /* 좁은 폰에선 '데모' 꼬리표가 바 아래에 매달려 있다 — 쪽지가 그 꼬리표 (정직 표시 · 늘 보여야 한다) 와 누른 단추를 덮지 않게 둘 다의 밑으로 (보통은 css 의 바 밑 4px) — 11-15 (UI 점검): 등불 쪽지가 '데모' 를 덮었다 */
    var bt = $('brain-tag'), bb = bt && !bt.hidden ? bt.getBoundingClientRect() : null, below = Math.max(ar.bottom, bb && bb.height && bb.top >= hr.bottom - 1 ? bb.bottom : 0);
    t.style.top = below > hr.bottom ? Math.round(below - hr.top - host.clientTop + 8) + 'px' : '';
    t.classList.add('show'); if (window.UIART && UIART.snapLeft) UIART.snapLeft(t); anchor.setAttribute('aria-expanded', 'true');
    tipTimer = setTimeout(hideTip, TIP_MS);   /* 읽는 시간이라 --speed(개발용 느리게)와 상관없이 2.5 s */
  }
  /* 닫을 때 자리도 비운다: 가로 화면에서 정한 left 가 남으면 세로로 돌렸을 때 빈 말풍선이 화면 밖으로 나가 옆으로 밀린다 */
  function hideTip() {
    clearTimeout(tipTimer);
    var t = $('tip'); if (t) { t.classList.remove('show'); t.textContent = ''; t.style.left = ''; t.style.top = ''; t.style.removeProperty('--tip-x'); }
    if (tipFor) tipFor.setAttribute('aria-expanded', 'false');
    tipFor = null;
  }
  /* ───────────────────────── 11-18 첫 손 힌트 (점검 J2): 첫 산책이 다 끝나 집에 온 뒤, 조용한 때마다 손 그림이 다락 단추 하나씩을 두 번 톡 ─────────────────────────
     놀이방 문 → 마당 문 → 위층 계단 (각 1.6 s). 글자 없음 (단추마다 이미 aria 이름 · 손은 aria-hidden) · 진동 · 소리 없음. 손은 달리기 안내의 12×12 손 (RUNNER.pix('hand')).
     지금 숨은 단추는 건너뛰고 다음 조용한 때 다시. 아무 데나 누르면 이번 차례는 끝 (누른 단추는 제 할 일을 한다). 기기마다 한 번 (ppolppol_ui 'hints' — 문어 기록엔 안 쓴다).
     처음 집에 온 산책이 첫 산책일 때만 켠다 (집에 있던 차례는 안 셈) → 이미 여러 번 다녀온 기록은 보지 않는다. 안내 요정 (윤슬 · 다음 차례) 이 오기 전까지 잇는 다리 */
  var HINT_SPOTS = [['atticPlay', 'btn-door'], ['atticYard', 'btn-yard']], HINT_MS = 1600;   /* 11-21: 계단은 뺐다 (가장자리 계단 단추를 없앴다 — 주인) */
  var hintPoll = 0, hintRun = null, greetT = 0, hintCalm = 0;   /* hintCalm = 누름으로 끝낸 뒤 다음 조용한 때까지 (그동안 다음 손은 안 뜬다) */   /* greetT = 첫 인사 말풍선 (이름 지은 직후 · 이름 창 처리) 동안 선물 알림을 붙잡는 타이머 */
  function hintSeen() { var o = uiPref().hints; return (o && typeof o === 'object') ? o : {}; }
  function hintLeft() { var seen = hintSeen(); return HINT_SPOTS.filter(function (sp) { return !seen[sp[0]]; }); }
  function hintsAfterWalk(trip) {   /* 귀가가 다 끝난 자리 (reveal 끝) 에서 한 번 부른다 */
    if (!trip || trip.kind !== 'out') return;
    var n = S.trips.filter(function (t) { return t && t.status === 'done' && t.kind === 'out'; }).length;
    if (n !== 1 || !hintLeft().length || uiPref().hintsArm) return;
    setUiPref('hintsArm', 1); hintStart();
  }
  function hintStart() { if (!hintPoll && uiPref().hintsArm && hintLeft().length) hintPoll = setInterval(hintTick, 700); }
  function hintQuiet() {
    var t = $('toast'), inAttic = sceneMode === '3d' ? (typeof scene.view !== 'function' || scene.view() === 'attic') && !(typeof scene.room === 'function' && scene.room()) : true;
    return !!S.octopus.name && !document.hidden && !document.querySelector('dialog[open]') && !(t && t.classList.contains('show')) && !revealing && !cer.kind && !introUp() && !furnMode && !inPlay() && inAttic && !tipFor && !(window.GUIDE && GUIDE.up());
  }
  /* 12-11 윤슬 안내 (js/guide.js · docs/TUTORIAL.md §3.6 · §5): 로직은 그 파일에, 여기는 연결만. 본 표시 · 켬/끔은 ppolppol_ui (기록 S 에 안 씀).
     calm = 출발 · 귀가 연출이 아니다 (그때 첫 누름은 바로 동작). quiet = 한 번 묻기 카드를 띄워도 되는 때 (창 · 알림 · 연출 · 손 힌트 · 사진 모드 없음) */
  function guideInit() {
    if (!window.GUIDE || typeof GUIDE.init !== 'function') return;
    GUIDE.init({
      getUi: uiPref,
      setUi: function (o) { try { store.set(UI_KEY, JSON.stringify(o)); } catch (e) { /* noop */ } },
      name: function () { return S.octopus.name || ''; },
      josa: giftJosa,
      toast: function (m) { toast(m); },
      calm: function () { return !cer.kind && !revealing; },
      quiet: function () { var t = $('toast'); return !!S.octopus.name && !document.hidden && !document.querySelector('dialog[open]') && !(t && t.classList.contains('show')) && !revealing && !cer.kind && !introUp() && !furnMode && !photoOn && !hintRun && !tipFor; },
      reduced: reduced,
      today: todayKey,
      closeSettings: function () { var d = $('settings-sheet'); if (d && d.open) d.close(); }
    });
  }
  function hintBtn(id) { var b = $(id); if (!b || b.hidden) return null; var r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(b).visibility !== 'hidden' ? r : null; }
  function hintTick() {
    if (hintRun || Date.now() < hintCalm) return;
    var left = hintLeft(); if (!left.length) { clearInterval(hintPoll); hintPoll = 0; return; }
    if (!hintQuiet()) return;
    var at = null; for (var i = 0; i < left.length && !at; i++) { var r = hintBtn(left[i][1]); if (r) at = { spot: left[i][0], r: r }; }
    if (at) hintShow(at.spot, at.r);
  }
  function hintEnd(e) {
    if (!hintRun) return;
    if (e && e.type) hintCalm = Date.now() + 8000;   /* 누름 · 크기 바뀜 = 이번 차례 끝 — 남은 손은 한참 뒤 조용한 때에 (바로 다음 단추로 옮겨 가 조르지 않게) */
    clearTimeout(hintRun.t); document.removeEventListener('pointerdown', hintEnd, true); window.removeEventListener('resize', hintEnd);
    if (hintRun.el) hintRun.el.hidden = true;
    hintRun = null;
  }
  function hintShow(spot, r) {
    var el = $('hint-hand');
    if (!el) { el = h('span', { id: 'hint-hand', class: 'hint-hand', 'aria-hidden': 'true' }); el.innerHTML = window.RUNNER && RUNNER.pix ? RUNNER.pix('hand') : ''; document.body.appendChild(el); }
    if (!el.innerHTML) return;
    var d = window.devicePixelRatio || 1, U = Math.max(1, Math.round(2 * d)), u = U / d;   /* 그림 1 점 = 기기 px 정수 */
    var vw = document.documentElement.clientWidth || window.innerWidth, flip = r.left + r.width / 2 + 12 * u > vw - 4;   /* 오른쪽 끝 단추는 손을 좌우로 뒤집어 왼쪽에서 (그림 밖으로 잘리지 않게 · 뒤집기는 점을 다시 찍지 않는다) */
    var x = r.left + r.width / 2 - (flip ? 12 * u : 0), y = r.top + r.height / 2 - 3.5 * u;   /* 손가락 끝 (그림 왼쪽 · 4 번째 줄, 뒤집으면 오른쪽) 이 단추 가운데 */
    el.classList.toggle('flip', flip); el.style.setProperty('--hint-u', u + 'px'); el.style.left = Math.round(x * d) / d + 'px'; el.style.top = Math.round(y * d) / d + 'px';
    var seen = hintSeen(); seen[spot] = 1; setUiPref('hints', seen);
    el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    hintRun = { spot: spot, el: el, t: setTimeout(function () { hintEnd(); hintTick(); }, HINT_MS) };
    document.addEventListener('pointerdown', hintEnd, true); window.addEventListener('resize', hintEnd);
  }
  setTimeout(function () {   /* 새로 열었을 때: 켜 둔 힌트가 남았으면 이어서 (조용한 때에). 첫 산책이 새로고침 · 닫힘으로 공개 없이 끝났어도 (resumeRunning) 다 끝난 첫 산책 하나뿐이면 켠다 */
    var n = S.trips.filter(function (t) { return t && t.status === 'done' && t.kind === 'out'; }).length, p = uiPref();
    if (!p.hintsArm && n === 1 && !Object.keys(hintSeen()).length && !S.trips.some(function (t) { return t && t.status === 'running'; })) setUiPref('hintsArm', 1);
    hintStart();
  }, 3000);
  /* 등불 설명의 첫 줄 = 상태 줄에서 숨긴 것: (좁은 폰의 한 화면 배치에서) 등불 숫자. 11-21: 방 제목은 뺐다 (주인) */
  function pipsHead() {
    var n = document.querySelector('#pips .pips-n');
    return n && n.textContent && getComputedStyle(n).display === 'none' ? '등불 ' + n.textContent : '';
  }
  function bindTip() {
    $('pips').addEventListener('click', function (e) { tip(e.currentTarget, LANTERN_TIP, pipsHead()); });
    $('brain-tag').addEventListener('click', function (e) { tip(e.currentTarget, BRAIN_TIP); });
    var t = $('tip');
    /* 말풍선을 누르면 말풍선만 닫는다 — 아래 큰 버튼으로 새지 않게 click 을 여기서 멈춘다. 누르는 동안엔 저절로 닫히지 않는다 (닫히면 손을 뗄 때 아래 버튼이 눌린다) */
    t.addEventListener('pointerdown', function () { clearTimeout(tipTimer); });
    ['pointerup', 'pointercancel'].forEach(function (n) { t.addEventListener(n, function () { clearTimeout(tipTimer); if (tipFor) tipTimer = setTimeout(hideTip, TIP_MS); }); });   /* 길게 누르기 · 끌기로 click 이 안 오면 다시 2.5 s */
    t.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); hideTip(); });
    /* 말풍선 밖을 누르면 닫는다 (같은 단추를 다시 누르는 건 tip 이 · 말풍선 자신은 위 click 이 닫는다) */
    document.addEventListener('pointerdown', function (e) { if (tipFor && !(e.target.closest && e.target.closest('#pips, #brain-tag, #tip'))) hideTip(); }, true);
    /* 화면 폭이 바뀌면(기기 돌리기) 닫는다 — 정해 둔 자리가 새 폭에 맞지 않는다 */
    window.addEventListener('resize', function () { if (tipFor && window.innerWidth !== tipVW) hideTip(); });
  }
  var BRAIN_TIP = '지금은 모델이 아니라 미리 만든 규칙이 골라', LANTERN_TIP = '초대한 날마다 한 칸 켜져';

  /* ───────────────────────── demo controls (§7.6) ───────────────────────── */
  var demo = { phase: 'start', events: [], t0: 0, hint: '', hung: false, wrapped: false };
  function demoSet(phase) {
    demo.phase = phase;
    var on = { start: ['d-depart', 'd-stay'], out: ['d-peek', 'd-return'], back: ['d-poster', 'd-wrap'] }[phase] || [];
    ['d-depart', 'd-stay', 'd-peek', 'd-return', 'd-poster', 'd-wrap'].forEach(function (id) { var b = $(id); if (b) b.disabled = on.indexOf(id) < 0 || busy; });
    if ($('d-import')) $('d-import').disabled = busy || phase !== 'start';
  }
  function demoMsg(t) { var m = $('d-msg'); if (m) m.textContent = t || ''; }
  function demoT() { return Date.now() - demo.t0; }
  function demoFinish(byKind) {
    if (!B || typeof B.replay !== 'function') { demoMsg('두뇌(brain.js)가 없어 재생할 수 없어'); return; }
    var dk = todayKey(), seq = tripsOn(dk).length + 1;
    var meta = { by: byKind || 'human', dateKey: dk, seq: seq, name: S.octopus.name || '', now: new Date(), seed: B.hashSeed(dk, demo.hint, seq, 'human', String(demo.events.length)),
      state: replayState(dk) };
    var planned;
    try { planned = B.replay(demo.events, meta); } catch (e) { demoMsg('재생 실패: ' + e.message); return; }
    var trip = { id: newTripId(meta.seed), date: dk, seq: seq, seed: meta.seed, kind: null, by: meta.by, hint: { raw: demo.hint }, status: 'running', startedAt: demo.t0 || Date.now(), endedAt: null, events: [], receipt: null, poster: null };
    trip.weather = weatherFor(S.room.lantern);
    mergePlan(trip, planned); trip.by = meta.by;   /* events = 두뇌가 정리한 것 (mergePlan) — 로그·영수증이 같은 말을 한다 (§5.4.1) */
    S.trips.push(trip); save();
    skipFlag = true; jumpCeremony(); setBusy(true); flying = trip;
    var today = ensureTodaySection(); today.querySelectorAll('.lrow.demo-live').forEach(function (r) { r.remove(); });
    reveal(trip).then(function () { setBusy(false); demo = { phase: 'start', events: [], t0: 0, hint: '', hung: false, wrapped: false }; demoSet('start'); demoMsg('사람이 조작한 산책이 저장됐어 (고른 이: 사람이 조작)'); renderLog(); });
  }
  function demoLive(ev) { var row = eventRow({ hint: {}, receipt: null, poster: null }, ev); if (row) { row.classList.add('demo-live'); appendLogRow(ensureTodaySection(), row); } }
  function bindDemo() {
    demoSet('start');
    $('d-depart').addEventListener('click', function () {
      if (busy) return;
      skipFlag = false;   /* 앞선 건너뛰기·데모 저장이 남긴 표시 — 이번 출발 의식은 처음부터 */
      wakeUp(); demo.t0 = Date.now(); demo.hint = ''; demo.events = [{ type: 'depart', t: 0, hint: '', followHint: false }];
      demoLive(demo.events[0]); oct.busy = true; stopWander(); demoSet('out');
      if (!hasCeremony()) { walkTo('door').then(function () { octState('away'); }); return; }
      departOut();
    });
    $('d-stay').addEventListener('click', function () {
      if (busy) return;
      demo.t0 = Date.now(); demo.hint = '';
      demo.events = [{ type: 'stay_home', t: 0, activity: 'window_watch', line: '창밖을 그냥 봤어', anchor: 'window' }, { type: 'wrap_up', t: 1500, reaction: '졸림' }];
      demoFinish('human');
    });
    $('d-peek').addEventListener('click', function () {
      var raw = ($('d-peek-in').value || '').trim(); if (!raw) { demoMsg('기웃거릴 곳을 적어 줘'); return; }
      var m = B && B.matchHint ? B.matchHint(raw) : { kind: 'wiki', query: raw }, ev = { type: 'peek', t: demoT(), ms: 3000 + Math.floor(uiRng() * 6000), first: false, viaTangent: demo.events.filter(function (e) { return e.type === 'peek'; }).length > 0 };
      if (m.kind === 'node') { var nd = nodeOf(m.nodeId); ev.target = { kind: 'room', id: m.nodeId, title: nd ? nd.name : m.nodeId, wiki: nd ? nd.wiki : null }; ev.status = nd && (nd.linger || m.nodeId === 'letter_room') ? 'none' : nd && nd.clue ? 'builtin' : 'failed'; ev.note = ev.status === 'builtin' ? nd.clue : ''; ev.first = !(S.octopus.visits[m.nodeId] > 0); }
      else if (m.kind === 'url') { ev.target = { kind: 'url', url: m.url }; ev.status = 'simulated'; ev.note = '정적 페이지라 바깥은 못 읽어. 문 앞까지만 갔다 왔어'; }
      else { ev.target = { kind: 'wild', title: raw }; ev.status = 'simulated'; ev.note = '사람이 고른 곳이라 내용은 읽지 않았어'; }
      demo.events.push(ev); demoLive(ev); $('d-peek-in').value = '';
    });
    $('d-return').addEventListener('click', function () {
      if (!demo.events.some(function (e) { return e.type === 'peek'; })) { demoMsg('한 곳은 기웃거리고 돌아오자'); return; }
      var ev = { type: 'return', t: demoT(), reason: 'enough' }; demo.events.push(ev); demoLive(ev);
      demoSet('back');
      (hasCeremony() ? runCeremony('return') : Promise.resolve()).then(function (r) {
        if (r && r.cancelled) return;
        ensureAttic(); octPlace('door'); walkTo('board', 'carry').then(function () { octState('idle'); });
      });
    });
    $('d-poster').addEventListener('click', function () {
      if (demo.hung) return; demo.hung = true;
      var peeks = demo.events.filter(function (e) { return e.type === 'peek'; }), idx = peeks.length - 1, last = peeks[idx] || {};
      var nd = last.target && last.target.id ? nodeOf(last.target.id) : null;
      demo.events.push({ type: 'remember', t: demoT(), stopIdx: idx, sticker: nd ? (nd.sticker || nd.id) : 'wild', line: '사람이 골라 준 길을 걸었어. ' + (last.target ? (last.target.title || '') : '') });
      demo.events.push({ type: 'hang_poster', t: demoT(), posterId: null });
      $('d-poster').disabled = true; if (demo.wrapped) demoFinish('human');
    });
    $('d-wrap').addEventListener('click', function () {
      if (demo.wrapped) return; demo.wrapped = true;
      demo.events.push({ type: 'wrap_up', t: demoT(), reaction: '덤덤' });
      $('d-wrap').disabled = true; if (demo.hung) demoFinish('human'); else demoMsg('포스터도 누르면 저장돼. 포스터 없이 끝내려면 다시 마무리를 눌러 줘');
      if (!demo.hung) { $('d-wrap').disabled = false; $('d-wrap').onclick = function () { if (demo.wrapped && !demo.hung) { demoFinish('human'); $('d-wrap').onclick = null; } }; }
    });
    $('d-import').addEventListener('click', function () { importEvents($('d-json').value); });
  }
  function importEvents(json, o) {   /* o.walk = 모델 산책 파일의 꼬리표 (claudeSync) — 여행을 처음 저장할 때 같이 적는다 */
    if (busy) return false;
    checkDay(true);   /* 날이 바뀌었으면 오늘 칸부터 (invite 와 같다) */
    var evs;
    try { evs = typeof json === 'string' ? JSON.parse(json) : json; } catch (e) { demoMsg('JSON 을 읽을 수 없어: ' + e.message); return false; }
    if (!Array.isArray(evs) || !evs.length) { demoMsg('이벤트 배열이 비어 있어'); return false; }
    if (!B || typeof B.replay !== 'function') { demoMsg('두뇌(brain.js)가 없어'); return false; }
    var dk = todayKey(), seq = tripsOn(dk).length + 1;
    var dep = evs.filter(function (e) { return e && e.type === 'depart'; })[0];
    var meta = { by: 'mcp', dateKey: dk, seq: seq, name: S.octopus.name || '', now: new Date(), seed: B.hashSeed('mcp', dk, seq, JSON.stringify(evs)),
      state: replayState(dk) };
    var planned;
    try { planned = B.replay(evs, meta); } catch (e) { demoMsg('재생 실패: ' + e.message); return false; }
    var trip = { id: newTripId(meta.seed), date: dk, seq: seq, seed: meta.seed, kind: null, by: 'mcp', hint: { raw: dep ? (dep.hint || '') : '' }, status: 'running', startedAt: Date.now(), endedAt: null, events: [], receipt: null, poster: null };
    trip.weather = weatherFor(S.room.lantern);
    mergePlan(trip, planned); trip.by = 'mcp';   /* events = 두뇌가 정리한 것 (입력의 '읽음'·출처를 그대로 보여 주지 않게) */
    if (o && typeof o.walk === 'string' && o.walk) trip.walk = o.walk;
    S.trips.push(trip); save();
    $('d-json').value = ''; demoMsg('모델(MCP) 이벤트를 재생 중…');
    wakeUp(); setBusy(true); skipFlag = false; flying = trip; broughtBack = false; renderBrainTag(); demoSet('start');
    reveal(trip).then(function () { broughtBack = skipFlag; backAt = Date.now(); setBusy(false); demoSet('start'); demoMsg('재생 끝 (고른 이: 모델(MCP))'); });
    return true;
  }

  /* ───────────────────────── boot ───────────────────────── */
  function bind() {
    $('btn-go').addEventListener('click', goTap);
    bindFurn();
    if ($('btn-sofa')) $('btn-sofa').addEventListener('click', function () { if (scene && typeof scene.playerSit === 'function') scene.playerSit(); });
    $('btn-settings').addEventListener('click', openSettings);
    $('set-close').addEventListener('click', function () { $('settings-sheet').close(); });
    $('settings-sheet').addEventListener('close', function () { applyLook({ still: true }); });   /* 개발용 슬라이더로 미리 보기만 하고 닫았으면 장면은 기록 색으로 */
    buildNameColors();   /* 첫 실행 창의 몸 색 6칸 (js/salon.js PRESETS) */
    bindRooms();   /* 방 문 · 오락기 · 구석 쪽지 (8물결) */
    bindStick();   /* 발자국 손잡이 · 방향키 (11-08 움직이기) */
    bindTip();   /* '데모' · 등불 → 작은 말풍선 */
    $('pd-flip').addEventListener('click', flipPoster);
    window.addEventListener('resize', function () { var d = $('poster-dialog'); if (d && d.open) snapPosterBtns(); });   /* 12-01: 폭 · 배율이 바뀌면 단추 글 시작을 다시 기기 px 에 */
    $('pd-front').addEventListener('click', flipPoster);
    $('pd-close').addEventListener('click', function () { $('poster-dialog').close(); });
    $('pd-save').addEventListener('click', function () { savePNG(); });
    $('pd-copy').addEventListener('click', function () { var t = tripById(openTripId); if (t) copyText(shareLine(t)); });
    $('poster-dialog').addEventListener('click', function (e) { if (clickedOutside(e.currentTarget, e)) e.currentTarget.close(); });
    $('pd-back').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.copy[data-share]'); if (b) { e.stopPropagation(); copyText(b.getAttribute('data-share')); } });
    $('settings-sheet').addEventListener('click', function (e) { if (clickedOutside(e.currentTarget, e)) e.currentTarget.close(); });
    $('look-close').addEventListener('click', function () { $('look-sheet').close(); });
    $('look-sheet').addEventListener('click', function (e) { if (clickedOutside(e.currentTarget, e)) e.currentTarget.close(); });
    $('look-sheet').addEventListener('close', function () { LOOK.queue = []; if (LOOK.onChange) LOOK.onChange(); });   /* 설정 줄의 한마디 · 초상을 새 모습으로 */
    $('btn-album').addEventListener('click', openAlbum);
    $('al-close').addEventListener('click', function () { $('album-sheet').close(); });
    $('album-sheet').addEventListener('click', function (e) { if (clickedOutside(e.currentTarget, e)) e.currentTarget.close(); });
    $('album-sheet').addEventListener('close', markAlbumSeen);   /* 열어 둔 사이에 붙은 포스터도 본 것으로 */
    $('btn-today').addEventListener('click', openLog);
    $('log-close').addEventListener('click', function () { $('log-sheet').close(); });
    $('log-sheet').addEventListener('click', function (e) { if (clickedOutside(e.currentTarget, e)) e.currentTarget.close(); });
    window.addEventListener('resize', function () { warnFit(); toastRefit(); });
    /* 미용실 시트 (docs/SALON.md §3.2): [물어보기] · [닫기] · 바깥 톡 · Esc · 손잡이 끌기. 그만두는 길은 모두 기록 0 · 병은 제자리로 (salonOffer(null)) */
    var ssh = $('salon-sheet');
    if (ssh) {
      $('salon-ask').addEventListener('click', function (e) { salonAsk(kbdClick(e)); });
      $('salon-close').addEventListener('click', function () { ssh.close(); });
      /* 바깥 톡 = 그만두기. 단, 시트를 연 바로 그 톡의 뒤따르는 click 은 빼고: 손가락으로 거울을 누르면 장면이 pointerup 에서 단추를 눌러 시트가 열리고,
         브라우저가 같은 톡의 click 을 한 번 더 보낸다 — 시트가 낮아 거울 자리는 '바깥' 이라 열리자마자 닫혔다 (폰에서 시트가 안 열리던 결함, 검증 11-10). 마우스는 그 click 이 캔버스로 간다 */
      ssh.addEventListener('click', function (e) { if (clickedOutside(e.currentTarget, e) && !salonOpeningTap(e.currentTarget, e)) e.currentTarget.close(); });
    }
    bindDialogs(); watchLogScroll(); bindAlbumPress(); bindSheetDrag('settings-sheet'); bindSheetDrag('album-sheet'); bindSheetDrag('look-sheet'); bindSheetDrag('log-sheet'); bindSheetDrag('salon-sheet');
    /* 미용실 시트의 바깥 톡 닫기는 위의 click 처리 하나만 쓴다: 브라우저가 스스로 하는 것 (closedby="any" — bindDialogs) 은 톡의 시각을 보지 않아, 거울을 두 번 톡 한 둘째 톡에 방금 연 시트를 닫았다 (검증 11-10 P6 = E12).
       연 뒤 잠깐만 꺼 두는 타이머는 프레임이 밀리는 기기에서 둘째 톡보다 먼저 풀렸다 → 이 시트는 늘 'closerequest' (Esc · 뒤로 가기는 그대로 닫는다 · closedby 를 모르는 브라우저는 원래 click 처리뿐) */
    if (ssh && ssh.getAttribute('closedby') != null) ssh.setAttribute('closedby', 'closerequest');
    if (ssh) ssh.addEventListener('close', function () {   /* bindDialogs 의 포커스 돌려주기 뒤 */
      if (!salonRun && scene && typeof scene.salonOffer === 'function') scene.salonOffer(null);   /* 물어보기로 닫은 게 아니면 병은 제자리로 (연출 중엔 내민 병이 연출의 첫 자리) */
      salonPickHex = null; var nm = $('salon-name'); if (nm) nm.textContent = '';
    });
    document.addEventListener('touchstart', function () { /* 빈 리스너: iOS Safari 는 터치 리스너가 있어야 :active(눌림) 모양을 그린다 */ }, { passive: true });
    /* 데모 <details>: 개발 모드에서만 보인다 (index.html 에선 hidden 으로 시작). 접힌 채 시작, 뷰어별로 펼침 기억 (UI R2) */
    var demoEl = $('demo');
    if (demoEl) {
      demoEl.hidden = !DEV;
      if (DEV) { if (uiPref().demoOpen) demoEl.open = true; demoEl.addEventListener('toggle', function () { setUiPref('demoOpen', demoEl.open); }); }
    }
    /* 탭을 떠날 때 저장 · 다른 탭이 저장하면 다시 그린다 (R4, R5) */
    document.addEventListener('visibilitychange', function () { if (document.hidden && S.octopus.name) save(); else if (!document.hidden) { checkDay(); syncRest(); claudeSync(false); } if (rest) restTick(); });   /* 깨어 있는 틈은 보이는 동안만 센다 · Claude 에서 다녀온 산책 */
    setTimeout(function () { claudeSync(false); }, 2500);   /* 열 때 한 번: Claude 에서 다녀온 산책 (연결했을 때만) */
    setTimeout(function () { if (S.octopus.name) awardWardrobe(); }, 0);   /* 11-24: 이미 받은 주간 상 (예전에 문어가 안 쓰기로 한 것 포함) 을 내 옷장에 */
    window.addEventListener('pagehide', restKeep);   /* 새로고침: 남은 틈을 이 탭에 넘긴다 (octInitial 이 읽고 지운다) */
    window.addEventListener('pageshow', function (e) { if (e.persisted) { try { sessionStorage.removeItem(REST_KEY); } catch (err) { /* noop */ } } });   /* 뒤로 가기 캐시에서 돌아왔으면 넘길 것 없음 (틈은 그대로 이어진다) */
    window.addEventListener('scroll', function () { if (rest && !rest.lying) { clearTimeout(scrollRest); scrollRest = setTimeout(restTick, 120); } }, { passive: true });   /* 장면을 다시 올려 보면 곧바로 이어 센다 */
    window.addEventListener('storage', function (e) {
      if (e.key !== KEY || !e.newValue || e.newValue === lastSaved) return;
      var o = parseState(e.newValue);   /* 11-13 (C6): 한 번만 읽어 그대로 넘긴다 */
      if (performance.now() - importAt < IMPORT_HOLD && seenOf(o) < importSeen) return;   /* 11-13: 불러오기 전에 쓰인 기록 (importSeen) — 불러온 직후만 (C2) */
      if (leftOct(o)) { save(); return; }   /* 12-11: 방금 떠난 문어의 늦은 저장 (초기화 직전에 다른 탭이 쓴 것) → 받지 않고 지금 기록으로 다시 덮는다 */
      takeRemote(e.newValue, o);
    });
    $('name-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = ($('name-in').value || '').trim(); if (!v) { $('name-in').focus(); return; }
      var first = !S.octopus.name;
      S.octopus.name = v; if (!S.octopus.born) S.octopus.born = Date.now();
      /* 몸 색은 처음 한 번 (docs/SALON.md §1.1): 이름과 같은 저장 한 번에 — octopus.color · colors 첫 줄 { how: 'first', by } · 사본. 장면 문어는 여기서 한 번 (흔들기 없이) */
      if (!hasFirstColor()) setOctColor(namePick || DEFAULT_COLOR, { how: 'first', by: namePick ? 'player' : 'default' });
      else save();
      $('name-dialog').close(); renderStatus(false); renderScene();
      if (first) {
        checkDay(true);   /* 앱을 연 채로 자정을 넘겨 이름을 지었으면 먼저 새 날로 넘긴다 (아래 renderLog 가 넘기며 자기소개를 날 인사로 덮지 않게) */
        var hello = typeof STR.firstGreeting === 'function' ? STR.firstGreeting(v) : '안녕, 나는 ' + v + '야. 비 오는 다락방에 온 걸 환영해.';
        setGreeting(hello);   /* 문어의 자기소개 (11-15 주인 C6 b: 평소 얼굴 — 예전 웃는 얼굴) · 행은 온 문장 그대로 */
        renderLog();
        /* 11-18 (점검 J1): 자기소개 첫 문장을 문어 말풍선으로 (예전엔 닫힌 '오늘의 산책' 행에만 있었다) · 얼굴은 평소 (말풍선은 얼굴을 안 바꾼다) · 입력은 막지 않는다.
           첫날 선물 알림은 말풍선이 내려간 뒤 (giftWait 동안 알림 줄은 기다린다) */
        var cut = hello.indexOf('. ', hello.indexOf(v) + v.length), hi = cut > 0 ? hello.slice(0, cut + 1) : hello;
        giftWait = true; bubble(hi, 2600, 'say');
        greetT = setTimeout(function () { greetT = 0; giftWait = false; renderBagChip(); dailyGift(); }, 2800);   /* 첫날도 선물 */
      }
    });
    $('name-dialog').addEventListener('cancel', function (e) { if (!S.octopus.name) e.preventDefault(); });
    document.querySelectorAll('.fchip[data-f]').forEach(function (b) { b.addEventListener('click', function () { albumFilter = b.dataset.f; document.querySelectorAll('.fchip[data-f]').forEach(function (x) { chipOn(x, x === b); }); renderAlbum(); }); });
    /* 문어·창문·포스터·기념품 입력은 scene 이 받아 on.* 콜백으로 준다 (§13.1) */
    if (DEV) bindLook();   /* 룩 슬라이더는 개발 모드의 데모 패널 안에만 */
    if (window.matchMedia) { var mq = window.matchMedia('(prefers-reduced-motion: reduce)'); if (mq.addEventListener) mq.addEventListener('change', applyMotion); }
    bindDemo();
    if (DEV) bindSalonDev();   /* '다음 미용실 대답' 은 ?dev=1 을 직접 붙인 탭에서만 (DEV_EXPLICIT — 안에서 본다) */
  }
  /* 데모 <details> 안 룩 슬라이더 (3D 전용, localStorage 'ppolppol_look'). 키/필 = 낮 태양 세기(0.5~4, 기본 3.0)·낮 헤미+필 세기(0~1, 기본 0.36 = 헤미; 필 방향광도 같은 비율) — 다른 시각대엔 비율로 적용 (룩 패스 4) */
  function bindLook() {
    var px = $('dv-px'), di = $('dv-dither'), ol = $('dv-outline'), yw = $('dv-yaw'), ky = $('dv-key'), fl = $('dv-fill'), sw = $('dv-swatch'), msg = $('dv-msg');
    if (!px) return;
    var L = (typeof SCENE3D !== 'undefined' && SCENE3D.LIGHTS) ? SCENE3D.LIGHTS.day : { sunI: 3, hemiI: 0.36 };
    var look = Object.assign({ pixelSize: 3, dither: 0.25, outline: true, yaw: 0, key: L.sunI, fill: L.hemiI }, lookNow());
    px.value = look.pixelSize; di.value = look.dither; ol.checked = look.outline !== false; yw.value = look.yaw; ky.value = look.key; fl.value = look.fill;
    function show() { $('dv-px-v').textContent = px.value; $('dv-dither-v').textContent = (+di.value).toFixed(2); $('dv-yaw-v').textContent = yw.value + '°'; $('dv-key-v').textContent = (+ky.value).toFixed(1); $('dv-fill-v').textContent = (+fl.value).toFixed(2) + ' (키/필 ' + (+fl.value > 0 ? (+ky.value / +fl.value).toFixed(1) : '∞') + ')'; }
    function apply() {
      look = { pixelSize: +px.value, dither: +di.value, outline: ol.checked, yaw: +yw.value, key: +ky.value, fill: +fl.value };
      saveLook(Object.assign(readLook(), look)); show();   /* 같은 키에 있는 계절 지정은 남긴다 */
      if (sceneMode === '3d') scene.setLook(look);
    }
    [px, di, ol, yw, ky, fl].forEach(function (el) { el.addEventListener('input', apply); el.addEventListener('change', apply); });
    show();
    msg.parentNode.insertBefore(h('div', { class: 'dv dv-season' }, [h('span', { text: '계절 (바깥)' }), seasonChips('dv-season')]), msg);   /* 2D 에서도 값은 기억한다 */
    msg.parentNode.insertBefore(h('p', { class: 'help', id: 'dv-season-line', text: seasonLine() }), msg);   /* 지금 계절 (실제 날짜 / 지정) */
    if (sceneMode !== '3d') { msg.textContent = '지금은 2D 장면이라 이 슬라이더는 적용 안 돼 (WebGL 없음 또는 ?scene=2d)'; return; }
    msg.textContent = '3D 룩 조정 (저장됨). 팔레트:';
    sw.parentNode.insertBefore(paletteChips('dv-pal'), sw);
    renderSwatch();
  }
  function renderSwatch() {
    var sw = $('dv-swatch'); if (!sw || sceneMode !== '3d' || !DEV) return;
    sw.innerHTML = '';
    scene.palette().forEach(function (r) {
      var row = h('div', { class: 'swrow', title: r.name });
      r.colors.forEach(function (c) { var d = h('span', { class: 'sw', title: c }); d.style.background = c; row.appendChild(d); });
      sw.appendChild(row);
    });
    var st = scene.stats(); $('dv-msg').textContent = '3D 룩 조정 (저장됨). 팔레트 ' + st.paletteName + ' ' + st.palette + '색 · 칸 간격 ' + st.step + ' · 디더 ' + st.dither + ':';
  }
  /* index.html 의 그림 자리 (img[data-asset]): manifest 키 → 주소 (단일 파일 번들 = data URI, file:// 은 기본 경로). 안 오면 지운다 — 이모지로 되돌리지 않는다 */
  var ASSET_FALLBACK = { 'oct.happy': 'assets/oct/happy.svg' };
  function fillAssetImgs() {
    [].forEach.call(document.querySelectorAll('img[data-asset]'), function (img) {
      if (img.getAttribute('src')) return;
      var k = img.getAttribute('data-asset'), src = assetPath(k) || ASSET_FALLBACK[k];
      if (!src) { img.remove(); return; }
      img.onerror = function () { img.remove(); };
      img.src = src;
    });
  }
  /* ───────────────────────── 살림: 조개 · 들어온 날 선물 · 텃밭 · 염료 (11-10 주인) ─────────────────────────
     · 조개는 내 놀이에서만 (다락방 달리기 한 판 → 2~8개). 문어 산책은 조개를 낳지 않는다.
     · 들어온 날 선물: 그날 처음 열면 조개 3 + 씨앗 1. **연속 출석이 아니라 들어온 날 수만 센다** — 며칠을 쉬어도 끊기는 것 · 잃는 것 없음. 다섯 번째 날마다 조개 10 을 더.
       ("게임 할 시간 없거나 잘 못하는 사람도 재화 일부는 챙기게")
     · 텃밭 (11-15: 마당에 여섯 칸, 아래 GARDEN_AT): 씨앗 심기 → 물 두 번(칸마다 하루 한 번) → 꽃 → 거두면 그 색 염료 1. 물을 안 줘도 시들지 않는다 (멈춰 있을 뿐). 꽃 색은 시드 (심은 날 · 칸 · 몇 번째).
     · 염료는 꽃을 거둬 얻거나 재봉틀에서 조개 6 개로 산다 (11-18 주인: 확인하고 사고, 물들일 것은 나중에 고른다). 물들이기에 1 개 쓴다 (옷 · 신발 · 악세사리 — 물건마다 색이 남는다 · 원래 색으로 돌리기는 공짜).
     저장: S.user = { shells, seeds, dyes: { 색: n }, days: [날짜…], giftDay, giftTell: { day, shells, n } (아직 못 알린 오늘 선물 줄 — 11-12), garden: [{ color, water, wateredDay } | null × 6 (11-15: 3 → 6)], plotTold: 알린 밭 칸 수 (11-15), dye: hex | null, earned: [놀이 판 id…(최근 50)] } */
  /* 11-15 마당 텃밭 (주인: "여섯칸 · 같이 지낸 날짜에 따라서 해금 · 느린 컨텐츠"): 처음 세 칸, 함께한 날(S.octopus.days) 7 · 15 · 30 일에 한 칸씩. 잠긴 칸은 어디에도 보이지 않는다 (남은 날 · 자물쇠 없음).
     열리는 날 한 줄만 (weekTell — 다른 알림처럼 볼 수 있을 때 한 번, user.plotTold 에 적는다). 밭은 마당에서만 (3D) · 2D 폴백엔 마당이 없어 살림 시트에 단추가 남는다 */
  var GARDEN_N = 6, GARDEN_AT = [0, 0, 0, 7, 15, 30], GD = window.GARDEN || null, farmSeed = 'flower';
  function gardenOpen() { var d = Array.isArray(S.octopus.days) ? S.octopus.days.length : 0, n = 0; GARDEN_AT.forEach(function (a) { if (d >= a) n++; }); return GD ? GD.openPlots(S, n) : n; }
  function gardenHere() { return sceneMode !== '3d'; }   /* 살림 시트에 밭 단추를 두나 (마당 장면이 없는 2D 폴백만) */
  var DYES = [['red', '빨강', '#c8323a'], ['yellow', '노랑', '#e8a93a'], ['green', '초록', '#4fa868'], ['blue', '파랑', '#4a86d8'], ['purple', '보라', '#9a5cc8'], ['pink', '분홍', '#f07aa8']];
  function dyeOf(id) { for (var i = 0; i < DYES.length; i++) if (DYES[i][0] === id) return DYES[i]; return null; }
  var DYE_CATS = ['outfit', 'shoes', 'acc'];   /* 11-18: 물들일 수 있는 갈래 (옷 · 신발 · 악세사리) */
  function userState() {
    var u = isObj(S.user) ? S.user : (S.user = {});
    u.shells = Math.max(0, u.shells | 0); u.seeds = Math.max(0, u.seeds | 0);
    if (!isObj(u.dyes)) u.dyes = {}; if (!Array.isArray(u.days)) u.days = []; if (!Array.isArray(u.earned)) u.earned = [];
    /* 11-18: 물건마다 물들인 색 — dyed = { outfit: { 옷 id: '#hex' }, shoes: {…}, acc: {…} }. 예전 칸 dye (색 하나 = 그때 입은 옷) 는 처음 한 번 그 옷의 색으로 옮긴다 (dye 는 지우지 않고 '지금 입은 옷의 색' 으로 맞춰 둔다 — applyDye) */
    if (!isObj(u.dyed)) { u.dyed = {}; var o0 = wornOf('outfit'); if (typeof u.dye === 'string' && /^#[0-9a-f]{6}$/i.test(u.dye) && o0) u.dyed.outfit = {}, u.dyed.outfit[o0] = u.dye; }
    DYE_CATS.forEach(function (c) { if (!isObj(u.dyed[c])) u.dyed[c] = {}; });
    if (!Array.isArray(u.garden)) u.garden = [null, null, null]; while (u.garden.length < GARDEN_N) u.garden.push(null);   /* 11-15: 세 칸 → 여섯 칸 (뒤에 빈 칸만 덧붙인다 — 있던 세 칸은 자리 · 내용 그대로) */
    if (typeof u.plotTold !== 'number' || !(u.plotTold >= 3)) u.plotTold = 3;
    if (window.MEAL) MEAL.normalize(u);   /* 11-18 식탁: table · meals (모르는 값은 그대로 — js/meal.js) */   /* 11-15: 새로 생긴 밭을 알린 칸 수 (처음 세 칸은 늘 있다) */
    if (window.TUTORIAL) TUTORIAL.normalize(u);   /* 12-15 첫날 안내 · 하루 마을 일거리 */
    for (var gi = 0; gi < u.garden.length; gi++) if (u.garden[gi] != null && !(isObj(u.garden[gi]) && typeof u.garden[gi].color === 'string' && u.garden[gi].color)) u.garden[gi] = null;   /* 11-11: 객체가 아닌 칸만 빈 칸으로 (모르는 색은 그대로 둔다 — 나중 빌드가 알 수도 있다). 11-13: 색 글자가 없는 칸도 (심을 때 늘 색을 넣는다 — 거두면 염료 'undefined' 가 생겼다) */
    return u;
  }
  function earnFromPlay(r, o) {   /* 놀이 한 판 → 조개 (같은 판 id 는 한 번만). 11-15 5차: o.quiet = 알림 없이 (달리기 결과 판이 조개 그림 + n 으로 보여 준다) — 준 수를 돌려준다 */
    if (!r || !r.id) return 0; var u = userState(); if (u.earned.indexOf(r.id) >= 0) return 0;
    var n = clamp(2 + Math.floor((r.score | 0) / 150), 2, 8);
    u.earned.push(r.id); if (u.earned.length > 50) u.earned.splice(0, u.earned.length - 50);
    u.shells += n; save(); renderBagChip(); if (!(o && o.quiet)) toast('조개 ' + n + '개 · 이제 ' + u.shells + '개'); questMark('run'); friendMark('run');
    return n;
  }
  function dailyGift() {   /* 그날 처음 열었을 때 한 번. 11-12 (검증 F19): 선물은 바로, 알림 줄은 볼 수 있을 때 (weekTell — 입장 연출 밑에 깔리거나 다른 알림을 밀어내지 않게, 새로고침해도 이어서) */
    if (!S.octopus.name) return; var u = userState(), dk = todayKey(); if (u.giftDay === dk) return;
    u.giftDay = dk; if (u.days.indexOf(dk) < 0) u.days.push(dk);
    var n = u.days.length, extra = n % 5 === 0 ? 10 : 0;
    u.shells += 3 + extra; u.seeds += 1; u.giftTell = { day: dk, shells: 3 + extra, n: n };
    checkDay(true);   /* 11-13 (재검증 P4): 열어 둔 채 자정을 넘겼으면 '오늘의 산책' 도 같은 때 새 날로 (방금 끝난 산책 2분 기다림보다 선물이 먼저 왔다) */
    weekTell(); save(); renderBagChip(); renderDayN();   /* 바로 띄울 수 있으면 알린 뒤의 기록 한 번만 쓴다 (보이는 다른 탭이 같은 줄을 또 띄우지 않게) */
  }
  /* ───────────────────────── 이번 주 할 일 (11-10 주인: "일주일 단위 퀘스트 · 하루 시간 제한은 촉박 · 문어한테 산책 갈지 묻기 · 하나하나 새로고침 3번") ─────────────────────────
     · 주마다(월요일부터) 일곱 가지가 시드로 정해진다. 그중 **다섯 가지**를 하면 주간 선물 (조개 12 + 씨앗 2). 일곱을 다 할 필요 없음.
     · 칸마다 '바꾸기' 3번 (마음에 안 들거나 지금 못 하는 일은 다른 일로 — 진행은 0 부터).
     · 못 해도 잃는 것 없음 · 이어 하기(연속) 없음 · 알림 · 재촉 없음. 주가 바뀌면 새 일곱 가지로 조용히 바뀐다.
     · '문어한테 산책 갈지 묻기' 는 묻는 것만 센다 — 나갈지 집에 있을지는 문어가 정한다. 낮잠 자는 문어를 깨운 누름은 세지 않는다 (주인 11-12, 검증 W5 (b) — 깨어 있는 틈의 문어는 깨어 있다: 센다).
     · 들어온 날만 세는 일 ('이번 주에 사흘 들어오기') 은 뺐다 (주인 11-12, 검증 W4 (b) — 출석 숙제. 들어온 날 기록 user.days · 오늘 선물의 '들어온 날 N일째' 는 그대로). 그 일이 든 옛 주는 모르는 칸처럼 그 칸만 다른 일로 (weekState) — 그 주에 이미 사흘 들어왔으면 한 일 하나로 남긴다 (kept, 검증 OW-1: 받을 선물이 사라지지 않게).
     저장: S.user.week = { key: 그 주 월요일, q: [{ id, n, rr }] × 7, claimed, kept?, keptIds? (11-13: 센 뺀 일 — kept 는 그 수) } */
  var QUESTS = [['ask', '문어한테 산책 묻기', 2], ['run', '다락방 달리기 한 판', 1], ['water', '텃밭에 물 주기', 2], ['plant', '씨앗 심기', 1], ['harvest', '꽃 거두기', 1], ['furn', '가구 하나 옮기기', 1],
    ['loft', '위층 옷방 가 보기', 1], ['kitchen', '놀이방 들르기', 1], ['look', '내 모습 열어 보기', 1], ['diary', '포스터 일기 보기', 1]];   /* 11-12 (검증 F11): '부엌 방' → 문에 적힌 이름 '놀이방'. 11-12: '선물 상자에서 하나 내밀기' 는 뺐다 — 선물을 내미는 게 조개 벌이가 되면 문어에게 부담 (주인 11-11 '문어가 부담 가질 수도 있으니까') */
  var WEEK_NEED = 5, WEEK_REROLL = 3, WEEK_GIFT = { shells: 12, seeds: 2 };
  function questOf(id) { for (var i = 0; i < QUESTS.length; i++) if (QUESTS[i][0] === id) return QUESTS[i]; return null; }
  function weekKeyOf(dk) { var p = String(dk).split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return dateKey(d); }   /* 그 주 월요일 */
  /* 11-12 (검증 W13 · C19): 지금 할 수 없는 일은 새로 나눠 주지 않는다 — 포스터가 없으면 '포스터 일기', 2D 장면이면 '위층 옷방' · '가구'. 이미 나눠 준 목록은 그대로 */
  function questCan(id) { return id === 'diary' ? S.trips.some(function (t) { return t.poster && t.status === 'done'; }) : id === 'loft' || id === 'furn' ? sceneMode !== '2d' : true; }
  /* taken = 뺄 일 (지금 목록 · 그 칸이 이번 주에 보여 준 일 · 다 한 일). 낼 일이 없으면 '' (그 칸의 바꾸기 단추를 숨긴다) */
  function weekPick(key, slot, rr, taken) {
    var pool = QUESTS.filter(function (q) { return taken.indexOf(q[0]) < 0 && questCan(q[0]); }), rng = mkRng(hash(['week', key, slot, rr, S.octopus.name || ''].join('|')));
    return pool.length ? pool[Math.floor(rng() * pool.length)][0] : '';
  }
  /* 11-11 (검증 W1 · C4): 주가 바뀔 때 다섯 가지를 하고도 안 받은 선물은 버리지 않고 넣어 준다 (새 주와 같은 저장 한 번 — 새로고침 · 두 번 부름 · 다른 탭에도 한 번만: 옛 주가 기록에서 사라지는 것이 곧 넣었다는 표시).
     같은 주면 통째로 새로 만들지 않는다: 받은 표시 · 멀쩡한 칸(진행 · 바꾼 횟수)은 그대로, 모르는 일 · 깨진 칸만 다른 일로 (나중에 일 하나를 빼거나 이름을 바꿔도 그 주가 날아가지 않게).
     저장: week.prev = { shells, seeds, told, from (11-13: 넣어 준 주) } — 지난주 선물을 넣었다는 표시 (그 주 동안 살림에 한 줄 · 알림은 한 번) */
  function weekOk(x) { return isObj(x) && !!questOf(x.id); }
  /* 11-12 (검증 OW-1): 뺀 '사흘 들어오기' 를 그 주에 이미 했으면 (그 주에 들어온 날 셋) 그 하나는 잃지 않는다 — 칸은 다른 일로 바뀌어도 한 일 하나로 센다 (w.kept · 그 줄은 없다).
     11-13 (재검증 C1 · S1 · V1): 뺀 '선물 상자에서 하나 내밀기' (예전 목표 1) 도 같다 — production 기록의 다 한 칸이 점수를 잃었다 */
  var GONE = {
    days: function (w) {   /* 오늘도 들어온 날 (부팅 때 고치면 오늘 선물이 아직 user.days 에 오늘을 안 적었다 — 예전 칸은 그 뒤에 셋을 채웠다) */
      var end = new Date(String(w.key).replace(/-/g, '/')), ds = userState().days, dk = todayKey(); end.setDate(end.getDate() + 6); var ek = dateKey(end);
      return (ds.indexOf(dk) < 0 ? ds.concat(dk) : ds).filter(function (d) { return d >= w.key && d <= ek; }).length >= 3;
    },
    gift: function (w, x) { return (x.n | 0) >= 1; }
  };
  function oldDone(w, x) { return isObj(x) && !weekOk(x) && Object.prototype.hasOwnProperty.call(GONE, x.id) && GONE[x.id](w, x); }
  /* 11-13 (재검증 S2): 뺀 일은 한 주에 한 번만 센다 — 센 일의 이름을 남긴다 (w.keptIds). 옛 탭이 같은 칸을 다시 나눠 줘도 또 세지 않는다.
     keptIds 가 없는 숫자 kept 는 시험 빌드의 기록 — 그 빌드는 '사흘 들어오기' 만 셌다 → ['days'] (S2 로 2 가 됐어도 하나). kept 숫자는 늘 이름 수 (그 빌드 · 옛 검사가 읽는다) */
  function keptOf(w) {
    if (Array.isArray(w.keptIds)) return w.keptIds.filter(function (id, i, a) { return Object.prototype.hasOwnProperty.call(GONE, id) && a.indexOf(id) === i; });
    return (w.kept | 0) > 0 ? ['days'] : [];
  }
  function keptWith(w) { var k = keptOf(w); w.q.forEach(function (x) { if (oldDone(w, x) && k.indexOf(x.id) < 0) k.push(x.id); }); return k; }   /* + 지금 칸에 든 뺀 일로 다 한 것 */
  function weekState() {
    var u = userState(), key = weekKeyOf(todayKey()), w = u.week, taken, i, id, k;
    if (isObj(w) && w.key === key && Array.isArray(w.q)) {
      if (w.q.length !== 7 || !w.q.every(weekOk)) {
        w.q = w.q.slice(0, 7); taken = w.q.filter(weekOk).map(function (x) { return x.id; }); k = keptWith(w); if (k.length) { w.keptIds = k; w.kept = k.length; }
        for (i = 0; i < 7; i++) if (!weekOk(w.q[i])) { id = weekPick(key, i, 0, taken) || QUESTS.filter(function (q) { return taken.indexOf(q[0]) < 0; })[0][0]; taken.push(id); w.q[i] = { id: id, n: 0, rr: 0 }; }
        save();   /* 11-12: 바꾼 칸도 바로 저장 (새 주처럼 — 다음에 열 때 장면이나 포스터가 달라져도 같은 칸) */
      }
      return w;
    }
    var due = isObj(w) && Array.isArray(w.q) && !w.claimed && /^\d{4}-\d{2}-\d{2}$/.test(w.key) && w.q.filter(function (x) { return weekOk(x) && questDone(x); }).length + keptWith(w).length >= WEEK_NEED;   /* 11-12 (OW-1): 바꾸기 전에 주가 지나간 옛 주의 뺀 일도 (11-13: 한 번씩만) */
    var from = due ? w.key : '';
    taken = []; w = u.week = { key: key, q: [], claimed: false };
    for (i = 0; i < 7; i++) { id = i === 0 ? 'ask' : weekPick(key, i, 0, taken) || QUESTS.filter(function (q) { return taken.indexOf(q[0]) < 0; })[0][0]; taken.push(id); w.q.push({ id: id, n: 0, rr: 0 }); }   /* 첫 칸은 늘 '문어한테 산책 갈지 묻기' (바꿀 수는 있다). 11-12: 지킴 — 지금은 닿지 않는다 (2D · 포스터 없음 = 딱 일곱, 검사 없음). 일을 더 빼서 할 수 있는 일이 일곱이 안 되면 빈 칸 대신 남은 일로 */
    if (due) { u.shells += WEEK_GIFT.shells; u.seeds += WEEK_GIFT.seeds; w.prev = { shells: WEEK_GIFT.shells, seeds: WEEK_GIFT.seeds, from: from }; setTimeout(weekTell, 600); }   /* 알림은 조금 뒤에 (살림을 여는 톡이 넘긴 주면 시트가 뜬 다음). 11-13 (C5): from = 넣어 준 그 주 */
    save();   /* 11-12: 나눠 준 목록은 바로 저장 — 다음에 열 때 장면(2D)이나 포스터가 달라져도 같은 목록 */
    return w;
  }
  /* 선물 알림: 볼 수 있을 때 한 번 — 입장 연출 · 가려진 탭 · 떠 있는 다른 알림 · 부팅 2.5 s 뒤의 오늘 선물(giftWait)이 지나간 뒤. 오늘 선물 줄(user.giftTell) 먼저, 그다음 지난주 선물 줄(week.prev).
     띄우면 기록에서 지운다 · told 를 저장한다 (새로고침 · 다른 탭에도 한 번). 지난 날의 오늘 선물 줄은 버린다 (선물은 이미 들어가 있다) */
  var weekTellT = 0, giftWait = false;
  function weekTell() {
    clearTimeout(weekTellT);
    var u = isObj(S.user) ? S.user : {}, w = u.week, p = isObj(w) && isObj(w.prev) && !w.prev.told ? w.prev : null, g = isObj(u.giftTell) ? u.giftTell : null, t = $('toast');
    if (g && g.day !== todayKey()) { delete u.giftTell; g = null; }
    var pn = typeof u.plotTold === 'number' ? gardenOpen() - u.plotTold : 0;   /* 11-15: 새로 생긴 밭 칸 수 (알린 뒤로) */
    if ((!p && !g && !(pn > 0)) || !S.octopus.name) return;
    if (giftWait || document.hidden || (window.INTRO && ['sky', 'title', 'out'].indexOf(INTRO.phase) >= 0) || (t && t.classList.contains('show')) || document.querySelector('#runner-dlg[open], #cook-overlay[open]')) { weekTellT = setTimeout(weekTell, 1000); return; }   /* 11-15 합침 (검증 V4 S5): 달리기 · 부엌 화면 가득 창이 열려 있으면 닫힌 뒤에 (아래 동그라미 · 부엌 위에 2.5 초 겹쳤다) */
    if (g) { delete u.giftTell; save(); toast(['오늘 선물: ', shellAmt(g.shells | 0), ' · 씨앗 1 (들어온 날 ' + (g.n | 0) + '일째)']); if (p || pn > 0) weekTellT = setTimeout(weekTell, 1000); return; }
    if (pn > 0) { if (revealing && !homeWaitOn) { weekTellT = setTimeout(weekTell, 1000); return; }   /* 귀가 공개가 끝난 뒤에 (11-24: 귀가 장면을 기다리는 동안은 기록이 이미 끝났으니 지금) */
      u.plotTold = gardenOpen(); save(); applyGarden(); toast(pn > 1 ? '마당에 밭 ' + pn + '칸이 새로 생겼어' : '마당에 밭 한 칸이 새로 생겼어'); if (p) weekTellT = setTimeout(weekTell, 1000); return; }
    p.told = 1; save(); toast([prevWord(w) + ' 살림에 넣어 뒀어. ', shellAmt(p.shells | 0), ' · 씨앗 ' + (p.seeds | 0)]);   /* 11-15 (검증 U-4 · O-3): 선물 알림의 '조개 N' 도 조개 그림 + 수 (읽어 주기는 sr-only '조개 ' 로 예전 글 그대로) */
  }
  function prevWord(w) { var f = w.prev.from; return typeof f === 'string' && f && f !== keyAdd(w.key, -7) ? '전에 안 받은 주간 선물은' : '지난주 선물은'; }   /* 11-13 (C5): 몇 주 만에 왔으면 '지난주' 가 아니다 (from 없는 기록 = 시험 빌드: 예전 말 그대로) */
  function questN(x) { return x.n | 0; }
  function questDone(x) { return questN(x) >= questOf(x.id)[2]; }
  function weekDoneN(w) { return w.q.filter(function (x) { return questDone(x); }).length + keptOf(w).length; }   /* + 뺀 일로 이미 한 것 (OW-1) */
  function questMark(id) {   /* 한 일 하나를 적는다 (이번 주 일곱 가지에 있을 때만). 조용히 — 토스트 · 알림 없음, 살림 꼬리표에 작은 점만 */
    if (!S.octopus.name) return;
    var w = weekState(), hit = false;
    w.q.forEach(function (x) { if (x.id === id && !questDone(x)) { x.n = (x.n | 0) + 1; hit = true; } });
    if (hit) { save(); renderBagChip(); if ($('bag-sheet') && $('bag-sheet').open) renderBag(); }
  }
  /* 바꾸기로 나올 일 | '' — 목록에 있는 일 · 그 칸이 이번 주에 보여 준 일(x.seen — 옛 기록엔 없다)은 빼고 (11-12 검증 C11 · F8) */
  function weekSwapTo(w, i) {
    var x = w.q[i], no = w.q.map(function (y) { return y.id; }).concat(Array.isArray(x.seen) ? x.seen : []);
    return weekPick(w.key, i, (x.rr | 0) + 1, no);
  }
  function weekReroll(i) {
    var w = weekState(), x = w.q[i]; if (!x || w.claimed || questDone(x) || (x.rr | 0) >= WEEK_REROLL) return;
    var id = weekSwapTo(w, i); if (!id) return;
    w.q[i] = { id: id, n: 0, rr: (x.rr | 0) + 1, seen: (Array.isArray(x.seen) ? x.seen : []).concat(x.id) }; save(); renderBag();
    focusIn('#bag-body .week-list', i);
  }
  function weekClaim() {
    var w = weekState(), u = userState(); if (w.claimed || weekDoneN(w) < WEEK_NEED) return;
    w.claimed = true; u.shells += WEEK_GIFT.shells; u.seeds += WEEK_GIFT.seeds; save(); renderBag(); renderBagChip();
    var g = $('week-got'); if (g) g.focus();   /* 11-12 (검증 F6): 누른 단추가 사라진 자리 = '받았어' 줄로 */
    toast(['주간 선물: ', shellAmt(WEEK_GIFT.shells), ' · 씨앗 ' + WEEK_GIFT.seeds]);
  }
  /* 시트를 다시 그린 뒤 키보드 자리 (11-12 검증 F6): 목록 i 번째 줄의 단추, 단추가 없어졌으면 그 줄의 글 (tabindex -1) — body 로 떨어지지 않게 */
  function focusIn(sel, i) { var li = document.querySelectorAll(sel + ' > li')[i], el = li && (li.querySelector('button') || li.querySelector('.week-txt')); if (el) el.focus(); }
  function renderWeek(frag) {
    var w = weekState(), done = weekDoneN(w);
    frag.appendChild(h('h3', { text: '이번 주 할 일' }));
    var dn = Math.min(done, WEEK_NEED), pips = h('span', { class: 'week-pips', 'aria-hidden': 'true' });   /* 11-15 (주인 답): 긴 쪽지 → '다섯 개 하면 선물' + 다섯 칸 (등불 칸 모양) · 읽어 주기는 옆 sr-only 글 (일곱 가지 중 n/5) */
    for (var pi = 0; pi < WEEK_NEED; pi++) pips.appendChild(h('i', { class: pi < dn ? 'on' : '' }));
    frag.appendChild(h('p', { class: 'set-note week-goal' }, [h('span', { text: '다섯 개 하면 선물' }), h('span', { class: 'sr-only', text: ', 일곱 가지 중 (' + dn + '/' + WEEK_NEED + ')' }), pips]));
    /* 11-12 (검증 F5 · F20): 받기 단추는 쪽지 바로 아래 (목록 뒤면 360x740 에서 화면 밖이었다) — 받은 뒤엔 '받았어' 줄이 그 자리. 수량은 한 덩어리로 (320 px 에서 '(조개 / 12' 로 끊기지 않게) */
    if (w.claimed) frag.appendChild(h('p', { class: 'set-note', id: 'week-got', tabindex: '-1', text: '이번 주 선물은 받았어.' }));
    else if (done >= WEEK_NEED) { var c = h('button', { type: 'button', class: 'btn wide pressable', id: 'week-claim' }, ['주간 선물 받기 ', h('span', { class: 'nobr' }, [h('span', { text: '(' }), shellAmt(WEEK_GIFT.shells), h('span', { text: ' · 씨앗 ' + WEEK_GIFT.seeds + ')' })])]); c.addEventListener('click', weekClaim); frag.appendChild(c); }
    if (keptOf(w).length) frag.appendChild(h('p', { class: 'set-note', id: 'week-kept', text: '목록에서 빠진 일도 이번 주엔 한 걸로 셌어.' }));   /* 11-12 (OW-1): 다 한 줄이 넷인데 (5/5) 인 까닭. 11-13: 뺀 일이 둘 (사흘 · 선물 상자) — 어느 쪽이든 맞는 말 */
    if (isObj(w.prev)) frag.appendChild(h('p', { class: 'set-note', id: 'week-prev' }, [prevWord(w) + ' 살림에 넣어 뒀어 ', h('span', { class: 'nobr' }, [h('span', { text: '(' }), shellAmt(w.prev.shells | 0), h('span', { text: ' · 씨앗 ' + (w.prev.seeds | 0) + ').' })])]));   /* 11-11 (검증 W1): 주가 바뀔 때 넣어 준 선물 — 그 주 동안. 11-15 (검증 U-4): '조개 N' → 조개 그림 + 수 (받기 단추와 같게) */
    var list = h('ul', { class: 'week-list' });
    w.q.forEach(function (x, i) {
      var q = questOf(x.id), n = Math.min(questN(x), q[2]), ok = n >= q[2], left = WEEK_REROLL - (x.rr | 0);
      /* 11-15 (주인 답): 다 함 = 체크 그림 (읽어 주기 '했어') · 한 번짜리 아직 = 빈 네모 (읽어 주기 '0/1') · 여러 번짜리는 숫자 그대로 · '바꾸기 n' = 바꾸기 그림 + n */
      var wn = ok ? h('span', { class: 'week-n week-ico' }, [pxIco('check'), h('span', { class: 'sr-only', text: '했어' })]) : q[2] === 1 ? h('span', { class: 'week-n week-ico' }, [pxIco('box'), h('span', { class: 'sr-only', text: n + '/' + q[2] })]) : h('span', { class: 'week-n', text: n + '/' + q[2] });
      var li = h('li', { class: 'week-row' + (ok ? ' done' : '') }, [h('span', { class: 'week-txt', tabindex: '-1', text: q[1] }), wn]);
      if (!ok && !w.claimed && left > 0 && weekSwapTo(w, i)) { var b = h('button', { type: 'button', class: 'fchip week-rr', 'aria-label': q[1] + ' 다른 일로 바꾸기 (' + left + '번 남음)' }, [pxIco('swap'), h('span', { class: 'week-rr-n', text: String(left) })]); b.addEventListener('click', function () { weekReroll(i); }); li.appendChild(b); }
      list.appendChild(li);
    });
    frag.appendChild(list);
  }
  function renderBagChip() {   /* 주 먼저 (11-11): 주가 바뀌며 넣은 지난주 선물이 조개 수에 바로 보이게. 11-12 (검증 W8 · F5): 받을 선물이 있으면 이름에도 (점은 눈에만 보인다) */
    var b = $('btn-bag'); if (!b) return; var u = userState(), w = S.octopus.name ? weekState() : null, gift = !!w && !w.claimed && weekDoneN(w) >= WEEK_NEED, bc = badgeClaimN(); b.hidden = !S.octopus.name; var t = $('bag-n'); if (t) t.textContent = String(u.shells); snapBagN();   /* 11-15 (주인 답): 조개 그림 (index.html) + 수 */
    if (w) b.classList.toggle('has-gift', gift || bc > 0); b.setAttribute('aria-label', '살림, 조개 ' + u.shells + (gift ? ', 주간 선물이 있어' : '') + (bc ? ', 배지 조개를 받을 수 있어' : ''));   /* 12-11: 배지 조개도 같은 금빛 점 (움직임 · 숫자 없음) */
    plotLabels();   /* 11-13: 바깥 밭 단추 이름도 — 씨앗 · 밭 · 날이 바뀌는 길(오늘 선물 · 주간 선물 · 다른 탭 · 불러오기 · 초기화)이 다 여기를 지난다 (포커스 없이 훑는 화면 낭독기) */
    tutSync();
    syncKnapsack();
  }
  /* 12-16 마을 살이 소리 · 진동 (js/audio.js 'village' — 여기서 만드는 소리 · js/haptics.js): 채집 · 벌목 · 텃밭 · 장터 · 이웃 생일 · 첫 걸음.
     소리는 꺼져 있으면 아무 일도 없고 (기본 끔), 진동은 되는 기기에서 설정이 켜져 있을 때만. 둘 다 던지지 않는다 */
  function villFx(act, kind, buzz) {
    if (window.AUDIO) AUDIO.on('village', { act: act, kind: kind || '' });
    if (buzz && window.HAPTICS) HAPTICS.buzz(buzz);
  }
  /* ── [12-T] 첫날 안내 · 하루 마을 일거리 (js/tutorial.js) ── */
  var TUT_ACT_LABEL = { beach: '바닷가 조개 줍기', catch: '자연 채집하기', water: '텃밭 물주기', walk: '산책 1번', run: '달리기 한 판', cafe: '카페 들르기', cook: '요리 만들기' };
  var tutSyncLock = false, tutBound = false;
  function tutFavorCtx() {
    if (!FS || trial || typeof frCan !== 'function') return {};
    try {
      var fv = FS.fav(S, frDay(), frCan());
      if (!fv || !fv.id) return {};
      var who = NPCR && NPCR.who ? NPCR.who(fv.id) : null;
      var ft = typeof FS.favTalk === 'function' ? FS.favTalk(S, fv.id, frDay(), frCan()) : null;
      var st2 = fv.paid ? 'done' : (fv.done || (ft && ft.kind === 'pay')) ? 'pay' : (ft && ft.kind === 'ask') ? 'ask' : 'progress';
      var actTxt = TUT_ACT_LABEL[fv.act] || '이웃 부탁 살피기';
      return {
        id: fv.id,
        whoName: who && who.name ? who.name : '이웃',
        state: st2,
        detail: actTxt + ' (' + Math.min(fv.have | 0, fv.need | 0) + '/' + Math.max(1, fv.need | 0) + ')',
        targetAction: fv.id === 'cafe' ? 'cafe' : fv.id === 'sleep-3' || fv.id === 'sleep-4' ? 'beach' : 'plaza'
      };
    } catch (e) { return {}; }
  }
  function tutCtx(ev, more) {
    return { event: ev || null, day: todayKey(), view: sceneView(), inRoom: insideNow(), favor: tutFavorCtx(), mealToday: !!(S.user && S.user.mealDay === todayKey()), more: more ? tutMoreCtx() : null };
  }
  /* 12-16 하루 일거리 아래 '더 둘러볼 곳' (js/tutorial.js morePlan) 에 넘길 지금 형편 — 세기만 한다 (시트를 그릴 때만 부른다) */
  function tutMoreCtx() {
    var o = {};
    try {
      var u = userState(), dk = todayKey(), n = gardenOpen(), f = { ripe: 0, ripeCrop: 0, dry: 0, empty: 0, seeds: u.seeds | 0, stock: GD ? GD.summary(S).total : 0 };
      for (var i = 0; i < n; i++) { var v = plotView(u.garden[i], dk); if (!v) f.empty++; else if (v.ready) { f.ripe++; if (v.kind === 'crop') f.ripeCrop++; } else if (!v.today) f.dry++; }   /* 꽃은 거두면 염료 (팔 수 없다) — 작물 칸을 따로 센다 */
      o.farm = f;
    } catch (e) { /* 텃밭을 못 읽으면 소개 글 */ }
    try { if (GA) o.wood = { left: GA.woodLeft(S, gDay()), have: GA.woodCount(S) }; } catch (e2) { /* 소개 글 */ }
    try {
      var cal = FV && typeof FV.calendarFor === 'function' ? FV.calendarFor(S, festDay()) : null;
      if (cal) {
        var nx = null; (cal.items || []).forEach(function (it) { if (!nx && it && it.diff > 0 && it.kind !== 'market') nx = { name: it.name, diff: it.diff }; });
        o.cal = { bday: cal.todayNpcBday ? cal.todayNpcBday.name : '', festival: cal.todayFestival ? cal.todayFestival.name : '', market: !!cal.todayMarket, next: nx };
      }
    } catch (e3) { /* 소개 글 */ }
    return o;
  }
  function tutRunAction(act) {
    var d = $('quest-sheet');
    if (d && d.open) d.close();
    if (act === 'yard') {
      if (sceneView() === 'attic') goRoom('yard');
    } else if (act === 'friend') {
      openFriend();
    } else if (act === 'farm') {
      openFarm();
    } else if (act === 'gather') {
      openGather(gAct, 'main');
    } else if (act === 'wood') {
      openGather('wood', 'main');
    } else if (act === 'cal') {
      openCal();
    } else if (act === 'walk') {
      var gb = $('btn-go'); if (gb && !gb.hidden) gb.focus();
    } else if (act === 'beach' || act === 'plaza' || act === 'cafe') {
      var placeTarget = (act === 'cafe' || act === 'plaza') ? 'village' : act;
      var jump = function () { if (scene && typeof scene.goPlace === 'function') scene.goPlace(placeTarget); };
      var curView = sceneView();
      if (curView === 'attic') {
        goRoom('yard').then(function (r) { if (r && r.ok) jump(); });
      } else if (curView === 'play' || curView === 'loft') {
        goRoom('attic').then(function (r) { if (r && r.ok) goRoom('yard').then(function (r2) { if (r2 && r2.ok) jump(); }); });
      } else if (insideNow()) {
        goOutside().then(function (ok) { if (ok) jump(); });
      } else {
        jump();
      }
    }
  }
  function tutBindUI() {
    if (tutBound) return; tutBound = true;
    var p = $('quest-pill'), d = $('quest-sheet'), cl = $('quest-close'), hd = $('quest-hide');
    if (p) p.addEventListener('click', function () { openQuestSheet(p); });
    if (cl && d) cl.addEventListener('click', function () { d.close(); });
    if (hd) hd.addEventListener('click', function () {
      if (!window.TUTORIAL || !S || !S.user) return;
      var t = TUTORIAL.normalize(S.user);
      t.hidden = !t.hidden;
      save(); tutRender();
      if (d && d.open) d.close();
    });
    if (d) d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
  }
  function tutRender() {
    tutBindUI();
    var p = $('quest-pill'), txt = $('quest-pill-txt'), yb = $('btn-yard'), gb = $('btn-go');
    var ok = !!(window.TUTORIAL && S && S.octopus && S.octopus.name && !trial && !introUp() && TUTORIAL.isEnabled());
    if (!ok) {
      if (p) p.hidden = true;
      if (yb) yb.classList.remove('tut-pulse');
      if (gb) gb.classList.remove('tut-pulse');
      if (introUp()) tutIntroWatch();   /* 12-16: 입장 화면 탓에 숨겼으면 걷힐 때 다시 그린다 */
      return;
    }
    var v = TUTORIAL.view(S, tutCtx(null));
    if (p) {
      p.hidden = false;
      p.classList.toggle('is-ready', !!(v.ready || v.mode === 'tutorial'));
      if (txt) txt.textContent = v.hidden ? '일거리' : v.pillText;
    }
    var cur = v.step;
    if (yb) yb.classList.toggle('tut-pulse', !!(cur && cur.btnId === 'btn-yard' && sceneView() === 'attic' && !busy));
    if (gb) gb.classList.toggle('tut-pulse', !!(cur && cur.btnId === 'btn-go' && sceneView() === 'attic' && !busy));
    var d = $('quest-sheet');
    if (d && d.open) tutFillSheet(TUTORIAL.view(S, tutCtx(null, true)));   /* 12-16: 열려 있는 시트는 '더 둘러볼 곳' 의 지금 형편까지 다시 */
  }
  function tutFillSheet(v) {
    var sub = $('quest-sub'), list = $('quest-list'), goRow = $('quest-go-row'), hd = $('quest-hide');
    if (!list || !sub || !goRow) return;
    if (hd) hd.textContent = v.hidden ? '목표 띠 펼치기' : '표시 접어 두기';
    list.textContent = '';
    goRow.textContent = '';
    if (v.mode === 'tutorial') {
      sub.textContent = '다락에서 마을까지 차례대로 둘러보자 (' + v.doneCount + '/' + v.totalCount + ')';
      v.steps.forEach(function (st2) {
        var li = document.createElement('li');
        li.className = 'quest-card' + (st2.current ? ' is-cur' : '') + (st2.done ? ' is-done' : '');
        var top = document.createElement('div'); top.className = 'quest-card-top';
        var tt = document.createElement('span'); tt.className = 'quest-card-t'; tt.textContent = st2.title;
        var tg = document.createElement('span'); tg.className = 'quest-card-tag'; tg.textContent = st2.done ? '마침' : st2.current ? st2.where : '예정';
        top.appendChild(tt); top.appendChild(tg);
        li.appendChild(top);
        if (st2.current) {
          var ds = document.createElement('p'); ds.className = 'quest-card-d'; ds.textContent = st2.hint;
          li.appendChild(ds);
        }
        list.appendChild(li);
      });
    } else {
      sub.textContent = '서두르지 말고 마음에 드는 마을 일부터 살펴보자';
      v.plan.tasks.forEach(function (tk) {
        var li = document.createElement('li');
        li.className = 'quest-card' + (tk.ready ? ' is-cur is-ready' : '') + (tk.done ? ' is-done' : '');
        var top = document.createElement('div'); top.className = 'quest-card-top';
        var tt = document.createElement('span'); tt.className = 'quest-card-t'; tt.textContent = tk.title;
        var tg = document.createElement('span'); tg.className = 'quest-card-tag'; tg.textContent = tk.done ? '마침' : tk.ready ? '답례 가능' : '진행 중';
        top.appendChild(tt); top.appendChild(tg);
        var ds = document.createElement('p'); ds.className = 'quest-card-d'; ds.textContent = tk.desc;
        li.appendChild(top); li.appendChild(ds);
        list.appendChild(li);
      });
    }
    tutFillMore(v, list);
    var btns = [];
    if (sceneView() === 'attic') btns.push({ label: '마당으로 나가기', act: 'yard' });
    btns.push({ label: '마을 광장', act: 'plaza' }, { label: '마당 텃밭', act: 'farm' }, { label: '채집 · 벌목', act: 'gather' }, { label: '이웃 수첩', act: 'friend' }, { label: '마을 달력', act: 'cal' });
    btns.forEach(function (binfo) {
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'btn pressable'; btn.textContent = binfo.label;
      btn.addEventListener('click', function () { tutRunAction(binfo.act); });
      goRow.appendChild(btn);
    });
  }
  /* 12-16 '더 둘러볼 곳' — 하루 일거리 셋 아래에 마당 텃밭 · 숲길 나무 베기 · 마을 달력의 지금 형편과 바로 가는 단추. 세지 않는 칸이라 제 목록 (#quest-more) 에 따로 둔다.
     첫 걸음 (튜토리얼) 중엔 없다 */
  function tutFillMore(v, list) {
    var box = $('quest-more'), more = v.mode === 'daily' && v.plan && Array.isArray(v.plan.more) ? v.plan.more : [];
    if (!more.length) { if (box) box.hidden = true; return; }
    if (!box) { box = h('div', { id: 'quest-more' }); if (list.parentNode) list.parentNode.insertBefore(box, list.nextSibling); }
    box.textContent = ''; box.hidden = false;
    box.appendChild(h('p', { class: 'quest-sub', id: 'quest-more-h', text: TUTORIAL.TEXT.moreTitle }));
    var ul = h('ul', { class: 'quest-list', 'aria-labelledby': 'quest-more-h' });
    more.forEach(function (mk) {
      var go = h('button', { type: 'button', class: 'btn sm pressable', style: 'margin-top:8px', text: mk.go });
      go.addEventListener('click', function () { tutRunAction(mk.action); });
      ul.appendChild(h('li', { class: 'quest-card' + (mk.hot ? ' is-cur' : '') }, [   /* 마친 칸 (딱지 '마침') 도 흐리게 하지 않는다 — 단추가 살아 있다 (팔기 · 씨앗 사기 · 장작 바꾸기) */
        h('div', { class: 'quest-card-top' }, [h('span', { class: 'quest-card-t', text: mk.title }), h('span', { class: 'quest-card-tag', text: mk.tag })]),
        h('p', { class: 'quest-card-d', text: mk.desc }), go
      ]));
    });
    box.appendChild(ul);
  }
  /* 입장 화면 (js/intro.js) 이 아직 다 안 걷혔다 — 뜨기 직전 (boot 가 INTRO.start 를 부르기 전) · 하늘 · 타이틀 · 걷히는 중. 그동안 #toast 는 inert 라 읽히지 않고 위쪽 띠는 숨어 있다 */
  function tutIntroWait() {
    var I = window.INTRO, ph = I ? I.phase : '';
    return ph === 'sky' || ph === 'title' || ph === 'out' || (ph === 'off' && !!I.enabled && document.documentElement.classList.contains('intro-on'));
  }
  /* 입장 화면을 지켜보다가 — 걷히기 시작하면 위쪽 띠를 다시 그리고 (다른 단추들이 나타날 때 함께), 다 걷히면 미뤄 둔 알림 · 연출을 낸다.
     12-16: 전엔 아무도 다시 그리지 않아서, 입장한 뒤 다른 일 (방 옮기기 · 살림이 바뀜) 이 생길 때까지 띠가 숨어 있었다 (tutRender 가 입장 중에 숨긴 그대로) */
  var tutHeld = [], tutHeldT = 0;
  function tutIntroWatch() {
    if (tutHeldT) return;
    tutHeldT = setInterval(function () {
      if (introUp()) return;                          /* 하늘 · 타이틀 */
      if (tutIntroWait()) { tutRender(); return; }    /* 걷히는 중: 띠만 */
      clearInterval(tutHeldT); tutHeldT = 0;
      var q = tutHeld; tutHeld = [];
      tutRender(); q.forEach(tutFanfare);
    }, 400);
  }
  /* 걸음을 마친 알림 (보상 줄) 과 연출. 옛 기록은 켜자마자 걸음을 마치기도 한다 (이미 한 일을 장부에서 읽는다) — 그때는 입장 화면이 걷힌 뒤에 한다 (지난주 선물 알림과 같은 규칙) */
  function tutFanfare(res) {
    if (tutIntroWait()) { tutHeld.push(res); tutIntroWatch(); return; }
    if (res.reward && res.reward.msg) octToast(res.reward.msg);
    tutCheer(res);   /* 12-16: 다섯째~일곱째 걸음 · 일곱을 다 마친 순간의 연출 */
  }
  /* 12-16 다섯째~일곱째 걸음 (채집 · 가게 · 선물) 을 마친 연출 — 소리 · 진동 · 위쪽 띠가 한 번 통. 보상 줄은 그 일의 알림 ('잡았어' · 선물 알림) 이 같은 순간에 덮어 버리니
     그 알림이 지난 뒤에 다시 띄우고, 일곱을 다 마쳤으면 하루 일거리로 잇는 한 줄을 그 뒤에 (res.cheer — js/tutorial.js sync) */
  var tutCheerQ = [], tutCheerT = 0;
  function tutCheer(res) {
    var c = res && res.cheer; if (!c) return;
    villFx(c.all ? 'welcome' : 'cheer', '', c.all ? 'party' : 'done');
    var p = $('quest-pill');
    if (p && !p.hidden && !reduced() && typeof p.animate === 'function') {
      try { p.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 420, iterations: c.all ? 2 : 1, easing: 'ease-out' }); } catch (e) { /* 움직임 없이 계속 */ }
    }
    var fresh = res.reward && res.reward.msg ? res.reward.msg : '', tries = 0;
    if (fresh) tutCheerQ.push(fresh);
    if (c.line) tutCheerQ.push(c.line);
    clearTimeout(tutCheerT);
    (function say(wait) {
      if (!tutCheerQ.length) return;
      tutCheerT = setTimeout(function () {
        var t = $('toast'), up = !!(t && t.classList.contains('show'));
        if (fresh) { var k = tutCheerQ.indexOf(fresh); if (up && t.textContent === fresh && k >= 0) tutCheerQ.splice(k, 1); fresh = ''; }   /* 보상 줄이 덮이지 않고 그대로 떠 있으면 다시 띄우지 않는다 */
        if (up && ++tries < 40) { say(400); return; }   /* 다른 알림이 떠 있으면 그 뒤에 (많아야 16초 기다린다) */
        if (tutCheerQ.length) { octToast(tutCheerQ.shift()); tries = 0; }   /* 다음 줄도 제 차례를 처음부터 기다린다 */
        say(600);
      }, wait);
    })(600);
  }
  function openQuestSheet(opener) {
    tutBindUI();
    var d = $('quest-sheet'); if (!d || !window.TUTORIAL) return false;
    var v = TUTORIAL.view(S, tutCtx(null, true));
    tutFillSheet(v);
    if (!d.open) d.showModal();
    return true;
  }
  function tutSync(ev) {
    if (tutSyncLock || !window.TUTORIAL || !S || !S.octopus || !S.octopus.name || trial || !TUTORIAL.isEnabled()) {
      tutRender(); return false;
    }
    tutSyncLock = true;
    try {
      var res = TUTORIAL.sync(S, tutCtx(ev));
      if (res && res.changed) {
        var u = userState();
        if (res.reward) {
          u.shells = (u.shells | 0) + (res.reward.shells | 0);
          u.seeds = (u.seeds | 0) + (res.reward.seeds | 0);
        }
        save();
        renderBagChip();
        npcSyncMarks();
        tutFanfare(res);   /* 보상 알림 · (12-16) 다섯째~일곱째 걸음과 일곱을 다 마친 순간의 연출 — 입장 화면이 떠 있으면 걷힌 뒤에 */
      }
      tutRender();
      return !!(res && res.changed);
    } finally { tutSyncLock = false; }
  }
  /* 11-11 · Phase 3: 텃밭 칸 하나를 읽는다 — 꽃 씨앗과 계절 작물(js/garden.js)을 한 길로 처리 */
  var FL_UNKNOWN = '#787279';
  function plotView(g, dk) {
    if (!g) return null;
    if (GD) return GD.plotInfo(g, dk, dyeOf);
    var d = dyeOf(g.color), w = Math.max(0, Math.min(2, g.water | 0));
    return { kind: 'flower', w: w, need: 2, ready: w >= 2, name: d ? d[1] : '', hex: d ? d[2] : FL_UNKNOWN, today: g.wateredDay === dk, st: w >= 2 ? (d ? d[1] + ' 꽃' : '꽃') : w === 1 ? '새싹' : '씨앗', sceneWater: w };
  }
  var PLOT_NTH = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째'];
  function plotLabel(i, u, dk) {   /* 칸 · 든 것 · 누르면 할 일 (11-11 — 바깥 단추 · 살림 시트 단추가 같은 말) */
    var v = plotView(u.garden[i], dk);
    return '텃밭 ' + PLOT_NTH[i] + ' 칸, ' + (!v ? '빈 칸, ' + (u.seeds > 0 ? '씨앗 심기' : '씨앗이 없어') : v.st + ', ' + (v.ready ? '거두기' : v.today ? '오늘은 물을 줬어' : '물 주기'));
  }
  function plotLabels() { var u = userState(), dk = todayKey(); for (var i = 0; i < GARDEN_N; i++) { var b = $('btn-plot' + i); if (b) b.setAttribute('aria-label', plotLabel(i, u, dk)); } }
  function applyGarden() {
    plotLabels();
    if (scene && typeof scene.setGarden === 'function') {
      try {
        var dk = todayKey();
        scene.setGarden(userState().garden.slice(0, gardenOpen()).map(function (g) {
          var v = plotView(g, dk);
          return v ? { color: v.hex, water: v.sceneWater != null ? v.sceneWater : v.w, crop: v.kind === 'crop' } : null;
        }));
      } catch (e) { console.warn('[app] setGarden', e); }
    }
    var fs = $('farm-sheet'); if (fs && fs.open) renderFarm();
  }
  function travelToFarm3D(plotIdx, actionKind) {
    if (!scene) return;
    var goFarm = function () {
      if (scene.view && scene.view() !== 'yard' && scene.goRoom) scene.goRoom('yard', { instant: true });
      var xs = [0.75, 1.95, 3.15], zs = [1.45, 3.05];
      var px = plotIdx != null && plotIdx >= 0 ? xs[plotIdx % 3] : 1.95;
      var pz = plotIdx != null && plotIdx >= 0 ? (zs[Math.floor(plotIdx / 3)] + 0.55) : 2.25;
      if (scene.debugPlayerAt) scene.debugPlayerAt(px, pz);
      if (scene.zoomStep) scene.zoomStep(2);
      if (scene.wideFocus) scene.wideFocus();
      if (scene.roomFocus) scene.roomFocus(1.95, 2.1, 0.25);
      if (typeof scene.setPlayerAction === 'function') {
        scene.setPlayerAction(actionKind || 'farm_idle', { face: Math.PI });
      }
    };
    if (scene.inRoom && scene.inRoom() && scene.leaveRoom) {
      Promise.resolve(scene.leaveRoom()).then(goFarm);
    } else {
      goFarm();
    }
  }
  function gardenAct(i, seedOpt) {
    if (!(i >= 0 && i < gardenOpen())) return;   /* 11-15: 아직 안 생긴 칸은 없다 */
    var u = userState(), g = u.garden[i], dk = todayKey(), v = plotView(g, dk);
    if (!g) {
      if (u.seeds < 1) { toast('씨앗이 없어. 마당 텃밭에서 사거나 주간 선물로 생겨'); return; }
      u.seeds--;
      var chosen = typeof seedOpt === 'string' ? seedOpt : (farmSeed && farmSeed !== 'flower' ? farmSeed : 'flower');
      if (GD && chosen !== 'flower' && GD.cropById(chosen)) {
        u.garden[i] = GD.makeCropPlot(chosen);
        toast(GD.cropById(chosen).name + ' 씨앗을 심었어');
      } else {
        var rng = mkRng(B ? B.hashSeed('seed', dk, i, u.days.length, u.seeds) : Date.now());
        u.garden[i] = { color: DYES[Math.floor(rng() * DYES.length)][0], water: 0, wateredDay: '' };
        toast('씨앗을 심었어');
      }
      questMark('plant'); villFx('plant', '', 'tick'); travelToFarm3D(i, 'farm_plant');
    } else if (v.ready) {
      if (v.kind === 'crop' && GD) {
        var hr = GD.harvestCrop(S, g.crop);
        u.garden[i] = null;
        toast(hr.ok ? hr.name + ' ' + hr.gain + '개를 거뒀어 · 텃밭에서 팔거나 선물해 봐' : '작물을 거뒀어');
      } else {
        u.dyes[g.color] = (u.dyes[g.color] | 0) + 1;
        u.garden[i] = null;
        toast(v.name ? v.name + ' 염료 1개를 얻었어' : '꽃을 거뒀어');
      }
      questMark('harvest'); villFx('harvest', '', 'harvest'); travelToFarm3D(i, 'farm_harvest');
    } else if (g.wateredDay === dk) {
      toast('오늘은 물을 줬어. 내일 또 줄 수 있어'); return;
    } else {
      g.water = v.w + 1; g.wateredDay = dk;
      var doneNow = g.water >= (v.need || 2);
      toast(doneNow ? (v.kind === 'crop' ? v.name + ' 수확할 때가 됐어!' : '꽃이 피었어') : '물을 줬어');
      questMark('water'); friendMark('water'); villFx('water', '', 'water'); travelToFarm3D(i, 'farm_water');
    }
    save(); renderBag(); applyGarden(); renderFarmHud();
  }
  function farmWaterAll() {
    var u = userState(), dk = todayKey(), n = gardenOpen(), count = 0, readyN = 0;
    for (var i = 0; i < n; i++) {
      var g = u.garden[i], v = plotView(g, dk);
      if (g && v && !v.ready && !v.today) {
        g.water = v.w + 1; g.wateredDay = dk; count++;
        if (g.water >= (v.need || 2)) readyN++;
        questMark('water'); friendMark('water');
      }
    }
    if (!count) { toast('오늘 물 줄 칸이 없어'); return 0; }
    save(); renderBag(); applyGarden();
    toast('텃밭 ' + count + '칸에 물을 줬어' + (readyN ? ' · ' + readyN + '칸 수확 가능!' : ''));
    villFx('water', '', 'water'); travelToFarm3D(0, 'farm_water');
    return count;
  }
  function farmHarvestAll() {
    var u = userState(), dk = todayKey(), n = gardenOpen(), count = 0;
    for (var i = 0; i < n; i++) {
      var g = u.garden[i], v = plotView(g, dk);
      if (g && v && v.ready) {
        if (v.kind === 'crop' && GD) GD.harvestCrop(S, g.crop);
        else u.dyes[g.color] = (u.dyes[g.color] | 0) + 1;
        u.garden[i] = null; count++; questMark('harvest');
      }
    }
    if (!count) { toast('아직 거둘 작물이 없어'); return 0; }
    save(); renderBag(); applyGarden();
    toast('텃밭 ' + count + '칸을 한꺼번에 거뒀어');
    villFx('harvest', '', 'harvest'); travelToFarm3D(0, 'farm_harvest');
    return count;
  }
  function closeFarmHud() {
    var hud = $('farm-hud');
    if (hud) { hud.hidden = true; hud.textContent = ''; }
    document.documentElement.classList.remove('farm-live');
    if (scene && typeof scene.setPlayerAction === 'function') scene.setPlayerAction(null);
    if (scene && typeof scene.roomHome === 'function') scene.roomHome();
  }
  function renderFarmHud() {
    var hud = $('farm-hud'); if (!hud || hud.hidden || !GD) return;
    var u = userState(), sea = gSeason(), sCrops = GD.cropsForSeason(sea);
    if (farmSeed !== 'flower' && !sCrops.some(function (c) { return c.id === farmSeed; })) farmSeed = sCrops[0].id;
    var bar = h('div', { class: 'fh-bar' });
    var top = h('div', { class: 'fh-row' });
    var seeds = h('div', { class: 'fh-seeds', role: 'group', 'aria-label': '심을 씨앗' });
    [{ id: 'flower', name: '꽃 씨앗' }].concat(sCrops.map(function (c) { return { id: c.id, name: c.name }; })).forEach(function (opt) {
      var b = h('button', { type: 'button', class: 'fh-chip pressable' + (farmSeed === opt.id ? ' on' : ''), text: opt.name });
      b.addEventListener('click', function () { farmSeed = opt.id; renderFarmHud(); });
      seeds.appendChild(b);
    });
    top.appendChild(seeds);
    top.appendChild(h('span', { class: 'fh-tip', text: '씨앗 ' + (u.seeds | 0) + ' · 조개 ' + (u.shells | 0) }));
    bar.appendChild(top);
    var bot = h('div', { class: 'fh-row' });
    var bW = h('button', { type: 'button', class: 'fh-act pri pressable', id: 'fh-water-all', text: '전체 물주기' });
    bW.addEventListener('click', function () { farmWaterAll(); renderFarmHud(); });
    var bH = h('button', { type: 'button', class: 'fh-act gold pressable', id: 'fh-harvest-all', text: '전체 수확' });
    bH.addEventListener('click', function () { farmHarvestAll(); renderFarmHud(); });
    var bSh = h('button', { type: 'button', class: 'fh-act pressable', id: 'fh-shop', text: '상점·확장' });
    bSh.addEventListener('click', function () { openFarm(true); });
    var bEx = h('button', { type: 'button', class: 'fh-act exit pressable', id: 'fh-exit', text: '나가기' });
    bEx.addEventListener('click', closeFarmHud);
    bot.appendChild(bW); bot.appendChild(bH); bot.appendChild(bSh); bot.appendChild(bEx);
    bar.appendChild(bot);
    bar.appendChild(h('p', { class: 'fh-tip', text: '바닥의 텃밭 칸을 직접 눌러 심고 물을 줄 수 있어.' }));
    hud.textContent = ''; hud.appendChild(bar);
  }
  function openFarm(forceSheet) {
    if (!GD || !S.octopus.name) return false;
    var sh = $('farm-sheet'); if (!sh) return false;
    npcEnd(false);
    if (typeof closeKnapsack === 'function') closeKnapsack(false);
    if (typeof closeGatherHud === 'function') closeGatherHud();
    if (window.CAVE_UI && typeof CAVE_UI.closeHud === 'function') CAVE_UI.closeHud();
    [$('bag-sheet'), $('friend-sheet'), $('gather-sheet'), $('cal-sheet'), $('cave-sheet')].forEach(function (d) { if (d && d.open) d.close(); });
    travelToFarm3D(null, 'farm_idle');
    if (sceneMode === '3d' && scene && !forceSheet) {
      if (sh.open) sh.close();
      var hud = $('farm-hud');
      if (hud) {
        hud.hidden = false;
        document.documentElement.classList.add('farm-live');
        renderFarmHud();
        return true;
      }
    }
    renderFarm(); showDialog(sh); return true;
  }
  function renderFarm() {
    var body = $('farm-body'); if (!body || !GD) return;
    var u = userState(), dk = todayKey(), sea = gSeason(), seaNm = (GA && GA.SEASON_NAME[sea]) || sea;
    var openN = gardenOpen(), woodN = GA ? GA.woodCount(S) : 0;
    var mkt = FV && typeof FV.sundayMarket === 'function' ? FV.sundayMarket(festDay()) : null;
    var frag = document.createDocumentFragment();
    frag.appendChild(h('div', { class: 'farm-stat' }, [
      h('span', { class: 'farm-pill', text: seaNm + ' 텃밭 (' + openN + '/6칸)' }),
      h('span', { class: 'farm-pill', text: '씨앗 ' + (u.seeds | 0) }),
      h('span', { class: 'farm-pill', text: '장작 ' + woodN }),
      h('span', { class: 'farm-pill', text: '조개 ' + (u.shells | 0) })
    ]));
    if (mkt) frag.appendChild(h('p', { class: 'fr-hint farm-mkt', text: mkt.name + ' · 오늘 수확 작물 출하 시 조개 +1 보너스!' }));
    var sCrops = GD.cropsForSeason(sea);
    if (farmSeed !== 'flower' && !sCrops.some(function (c) { return c.id === farmSeed; })) farmSeed = sCrops[0].id;
    frag.appendChild(h('h3', { text: '심을 씨앗 고르기' }));
    var seedRow = h('div', { class: 'farm-seeds', role: 'group', 'aria-label': '심을 씨앗' });
    [{ id: 'flower', name: '염료 꽃', sub: '2일 · 염료 1', hex: '#d87a8c' }].concat(sCrops.map(function (c) {
      return { id: c.id, name: c.name, sub: c.need + '일 · 조개 ' + c.sell, hex: c.hex };
    })).forEach(function (opt) {
      var on = farmSeed === opt.id;
      var sb = h('button', { type: 'button', class: 'fchip farm-seed-btn pressable' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false' }, [
        h('span', { class: 'farm-dot', style: 'background:' + opt.hex, 'aria-hidden': 'true' }),
        h('span', { class: 'farm-sn', text: opt.name }),
        h('span', { class: 'farm-ss', text: opt.sub })
      ]);
      sb.addEventListener('click', function () { farmSeed = opt.id; renderFarm(); });
      seedRow.appendChild(sb);
    });
    frag.appendChild(seedRow);
    var tools = h('div', { class: 'farm-tools' });
    var bWater = h('button', { type: 'button', class: 'btn sm pressable', id: 'farm-water-all', text: GD.TEXT.waterAll });
    bWater.addEventListener('click', farmWaterAll);
    var bHarv = h('button', { type: 'button', class: 'btn sm pressable', id: 'farm-harvest-all', text: GD.TEXT.harvestAll });
    bHarv.addEventListener('click', farmHarvestAll);
    var bBuy = h('button', { type: 'button', class: 'btn sm pressable', id: 'farm-buy-seed', text: GD.TEXT.buySeed });
    if ((u.shells | 0) < 2) bBuy.disabled = true;
    bBuy.addEventListener('click', function () {
      if ((u.shells | 0) < 2) { toast('조개가 모자라'); return; }
      u.shells -= 2; u.seeds = (u.seeds | 0) + 1;
      save(); renderBagChip(); renderFarm(); toast('씨앗 1개를 샀어');
    });
    tools.appendChild(bWater); tools.appendChild(bHarv); tools.appendChild(bBuy);
    if (GA && woodN >= 2) {
      var bWood = h('button', { type: 'button', class: 'btn sm pressable', id: 'farm-wood-seed', text: GD.TEXT.tradeWood });
      bWood.addEventListener('click', function () {
        if (GA.woodUse(S, 2) < 0) return;
        u.seeds = (u.seeds | 0) + 1;
        save(); renderFarm(); toast('장작 2개로 씨앗 1개를 바꿨어');
      });
      tools.appendChild(bWood);
    }
    frag.appendChild(tools);
    frag.appendChild(h('h3', { text: '텃밭 칸' }));
    var grid = h('div', { class: 'farm-grid', role: 'group', 'aria-label': '마당 텃밭 6칸' });
    var nextCost = GD.unlockCost(openN);
    for (var i = 0; i < GARDEN_N; i++) {
      (function (idx) {
        if (idx < openN) {
          var g = u.garden[idx], v = plotView(g, dk);
          var cls = 'farm-cell pressable' + (!v ? ' empty' : v.ready ? ' ready' : v.today ? ' watered' : ' grow');
          var badge = !v ? '빈 밭 · 심기' : v.ready ? '거두기!' : v.today ? '오늘 물 줌' : '물 주기';
          var title = !v ? PLOT_NTH[idx] + ' 칸' : v.st;
          var pips = h('span', { class: 'farm-pips', 'aria-hidden': 'true' });
          if (v) { for (var pi = 0; pi < (v.need || 2); pi++) pips.appendChild(h('i', { class: pi < v.w ? 'on' : '' })); }
          var cell = h('button', { type: 'button', class: cls, 'data-plot': String(idx) }, [
            h('span', { class: 'farm-swatch', style: v ? ('background:' + v.hex) : '', 'aria-hidden': 'true' }),
            h('span', { class: 'farm-cn', text: title }),
            v ? pips : null,
            h('span', { class: 'farm-ca', text: badge })
          ]);
          cell.addEventListener('click', function () { gardenAct(idx, farmSeed); });
          grid.appendChild(cell);
        } else if (idx === openN && nextCost) {
          var canUnlock = woodN >= nextCost.wood && (u.shells | 0) >= nextCost.shells;
          var ubtn = h('button', { type: 'button', class: 'farm-cell locked pressable' + (canUnlock ? ' can' : ''), id: 'farm-expand' }, [
            h('span', { class: 'farm-cn', text: GD.TEXT.expand }),
            h('span', { class: 'farm-ca', text: '장작 ' + nextCost.wood + ' · 조개 ' + nextCost.shells })
          ]);
          ubtn.addEventListener('click', function () {
            if (!GA || GA.woodCount(S) < nextCost.wood || (u.shells | 0) < nextCost.shells) {
              toast('장작 ' + nextCost.wood + '개와 조개 ' + nextCost.shells + '개가 필요해'); return;
            }
            GA.woodUse(S, nextCost.wood);
            u.shells -= nextCost.shells;
            GD.unlockPlot(S, openN);
            u.plotTold = gardenOpen();
            save(); renderBagChip(); applyGarden();
            toast('마당 텃밭 ' + gardenOpen() + '번째 칸이 열렸어!');
          });
          grid.appendChild(ubtn);
        } else {
          grid.appendChild(h('div', { class: 'farm-cell sealed', 'aria-hidden': 'true' }, [
            h('span', { class: 'farm-cn', text: PLOT_NTH[idx] + ' 칸' }),
            h('span', { class: 'farm-ca', text: '차례로 열림' })
          ]));
        }
      })(i);
    }
    frag.appendChild(grid);
    frag.appendChild(h('h3', { text: GD.TEXT.pantryHead }));
    var pan = GD.pantry(S);
    if (!pan.length) {
      frag.appendChild(h('p', { class: 'set-note', text: GD.TEXT.pantryEmpty }));
    } else {
      var plist = h('ul', { class: 'farm-pantry' });
      pan.forEach(function (cp) {
        var price = cp.sell + (mkt ? mkt.bonusShell : 0);
        var li = h('li', { class: 'farm-prow' }, [
          h('span', { class: 'farm-dot', style: 'background:' + cp.hex, 'aria-hidden': 'true' }),
          h('span', { class: 'farm-pname', text: cp.name + ' ×' + cp.n })
        ]);
        var acts = h('div', { class: 'farm-pacts' });
        var bSell = h('button', { type: 'button', class: 'fchip pressable farm-sell', text: GD.TEXT.sell + ' · 조개 ' + price });
        bSell.addEventListener('click', function () {
          var sr = GD.sellCrop(S, cp.id);
          if (!sr.ok) return;
          var gotS = sr.shells + (mkt ? mkt.bonusShell : 0);
          u.shells = (u.shells | 0) + gotS;
          save(); renderBagChip(); renderFarm();
          toast(sr.name + ' 출하 · 조개 +' + gotS);
          villFx(mkt ? 'market' : 'ship', '', 'ship');   /* 일요일 장터 날엔 손종이 딸린다 */
        });
        var bSnack = h('button', { type: 'button', class: 'fchip pressable farm-snack', text: GD.TEXT.snack });
        bSnack.addEventListener('click', function () {
          var tr = GD.takeCrop(S, cp.id);
          if (!tr.ok) return;
          save(); renderFarm();
          toast((S.octopus.name || '문어') + '와 ' + tr.name + ' 새참을 나눠 먹었어!');
          if (demoTagShown() && !busy && !oct.busy) bubble(tr.name + ' 새참, 아삭해.', 2600);
        });
        acts.appendChild(bSell); acts.appendChild(bSnack);
        li.appendChild(acts);
        plist.appendChild(li);
      });
      frag.appendChild(plist);
      frag.appendChild(h('p', { class: 'set-note', text: '거둔 작물은 마을 이웃과 대화할 때 바로 선물할 수도 있어.' }));
    }
    body.textContent = ''; body.appendChild(frag);
  }
  function farmInit() {
    var sh = $('farm-sheet'); if (!sh) return;
    var cl = $('farm-close'); if (cl) cl.addEventListener('click', function () { sh.close(); });
    sh.addEventListener('click', function (e) { if (clickedOutside(e.currentTarget, e)) e.currentTarget.close(); });
    sh.addEventListener('close', function () { if (scene && typeof scene.setPlayerAction === 'function') scene.setPlayerAction(null); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', farmInit); else farmInit();
  function wornOf(cat) { var c = S.settings && S.settings.player; return (isObj(c) && typeof c[cat] === 'string' && c[cat]) || (cat === 'outfit' ? 'dress' : null); }   /* 지금 입은 것 (옷은 기본 원피스) */
  /* 11-18 (검증): 배포 전부터 열려 있던 옛 빌드 탭 (설치한 앱) 은 물들이면 예전 칸 dye 만 바꾼다 — 이 빌드가 그 기록을 받으면 dyed 가 이미 있어 그 색을 버렸다 (조개 6 은 나가고 색은 사라짐).
     ① dyeMirror (저장 직전마다): dye = 지금 입은 옷의 색 · dyeFor = 그 옷 (색이 있을 때만 적는다) → 이 빌드가 쓴 기록은 늘 dye === dyed.outfit[dyeFor].
     ② dyeAdopt (기록을 읽은 직후 — 부팅 · 다른 탭 · 가져오기): 받은 dye 가 그 값과 다르면 옛 빌드가 물들였거나 되돌린 것 → 지금 입은 옷의 색으로 받아들인다. 옷만 갈아입은 것 (dye 그대로) 은 건드리지 않는다 */
  function dyeMirror() {
    var u = S.user; if (!isObj(u) || !isObj(u.dyed) || !isObj(u.dyed.outfit)) return;
    var w = wornOf('outfit'), c = u.dyed.outfit[w] || null;
    if ((u.dye || null) !== c) u.dye = c;
    if (c) { if (u.dyeFor !== w) u.dyeFor = w; } else if (u.dyeFor !== undefined) delete u.dyeFor;
  }
  function dyeAdopt() {
    var u = S.user; if (!isObj(u) || !isObj(u.dyed) || !isObj(u.dyed.outfit)) return false;
    if (typeof u.dye === 'string' && !/^#[0-9a-f]{6}$/i.test(u.dye)) return false;   /* 11-18 (검증): 이 빌드가 모르는 꼴 (나중 빌드 · 손으로 고친 기록) 은 옛 빌드의 물들임이 아니다 — 건드리지 않는다 (옛 빌드는 #rrggbb 나 null 만 적는다) */
    var w = wornOf('outfit'), was = typeof u.dyeFor === 'string' ? (u.dyed.outfit[u.dyeFor] || null) : null, now = typeof u.dye === 'string' ? u.dye : null;
    if (!w || String(now).toLowerCase() === String(was).toLowerCase()) return false;
    if (now) u.dyed.outfit[w] = now; else delete u.dyed.outfit[w];
    return true;
  }
  function applyDye() {   /* 장면에 물건별 색을 넘긴다 · 예전 칸 dye 는 '지금 입은 옷의 색' 으로 맞춘다 (옛 빌드 · 시험이 읽는다) */
    var u = userState(), cur = u.dyed.outfit[wornOf('outfit')] || null;
    if ((u.dye || null) !== cur) u.dye = cur;
    if (!scene) return;
    try { if (typeof scene.setPlayerDyes === 'function') scene.setPlayerDyes(u.dyed); else if (typeof scene.setPlayerDye === 'function') scene.setPlayerDye(cur); } catch (e) { console.warn('[app] setPlayerDyes', e); }
  }
  /* 위층 옷방 재봉틀 (11-10 주인: "여기서 사용자가 재화 써서 옷 색도 바꿀 수 있게"): 기른 염료가 있으면 그걸 1 개 쓰고, 없으면 조개 DYE_COST 개로 그 색 옷감을 산다. 원래 색으로 돌리기는 공짜 */
  /* 세트 도감 (11-10 주인 "세트 도감은 완전 찬성"): 옷 · 신발 · 장식 셋을 맞춰 입으면 그 세트가 도감에 적힌다 (뽑기 없음 · 값 없음 — 가진 옷으로 스스로 찾아내는 수집).
     아직 못 찾은 세트는 옷 이름만 보이고 나머지는 '?' (힌트). 찾은 세트는 '다시 입기'. 다 모아도 보상은 없다 (재촉하지 않는다) — 도감이 채워지는 것뿐.
     저장: S.user.sets = { 세트 id: 처음 맞춰 입은 날 } (코드는 '입었다' 는 사실만 적는다) */
  var LOOK_SETS = [['newyear', '설날 나들이', 'hanbok', 'flat', 'ribbon'], ['school', '등굣길', 'uniform', 'loafer', 'glasses'], ['ballgame', '경기 보는 날', 'varsity', 'sneaker', 'beret'],
    ['cabin', '오두막 주말', 'flannel', 'boot', 'strawhat'], ['rainy', '비 오는 날', 'raincoat', 'boot', 'none'], ['attic', '다락방 차림', 'dress', 'flat', 'ribbon'],
    ['garden', '텃밭지기', 'overall', 'boot', 'strawhat'], ['library', '도서관 가는 날', 'knit', 'loafer', 'glasses'], ['sunday', '늦잠 일요일', 'hoodie', 'sneaker', 'catears']];
  function setsFound() { var u = userState(); if (!isObj(u.sets)) u.sets = {}; return u.sets; }
  function setsCheck() {   /* 지금 차림이 어느 세트와 맞으면 적는다 → 새로 찾은 세트 이름 | '' */
    var c = S.settings.player, f = setsFound(), got = ''; if (!isObj(c) || !S.octopus.name) return '';
    LOOK_SETS.forEach(function (q) { if (!f[q[0]] && c.outfit === q[2] && c.shoes === q[3] && c.acc === q[4]) { f[q[0]] = todayKey(); got = q[1]; } });
    if (got) save();
    return got;
  }
  function partName(cat, id) { var P = playerParts(), n = ''; (P[cat] || []).forEach(function (x) { if (x.id === id) n = x.name; }); return n || id; }
  function setWord(q) { return /차림$/.test(q[1]) ? q[1] : q[1] + ' 차림'; }   /* 11-12 (검증 F12): '다락방 차림 차림' 이 되지 않게 */
  function setWear(q) { setPlayerPart('outfit', q[2]); setPlayerPart('shoes', q[3]); setPlayerPart('acc', q[4]); renderSew(); focusIn('#sew-body .week-list', LOOK_SETS.indexOf(q)); toast(setWord(q) + '으로 입었어'); }
  var sewSetsOpen = false;   /* 11-15: 세트 도감은 시트 안에 접혀 있다 (연 채로 다시 입기 → 다시 그려도 펼친 채) · 시트를 새로 열면 접힌다 */
  function renderSets(frag) {
    var f = setsFound(), n = LOOK_SETS.filter(function (q) { return f[q[0]]; }).length;   /* 11-12 (검증 C14): 여기서는 적지 않는다 — 옷 · 신발 · 장식을 바꿨을 때만 (lookPick) */
    var box = h('details', { class: 'sew-sets' }); if (sewSetsOpen) box.open = true;
    box.addEventListener('toggle', function () { sewSetsOpen = box.open; });
    box.appendChild(h('summary', { text: '세트 도감 ' + n + '/' + LOOK_SETS.length }));
    frag.appendChild(box); frag = box;
    frag.appendChild(h('p', { class: 'set-note', text: '옷 · 신발 · 장식을 맞춰 입으면 여기 적혀. 내 모습에서 입어 보며 찾아봐.' }));
    var list = h('ul', { class: 'week-list' });
    LOOK_SETS.forEach(function (q) {
      var ok = !!f[q[0]], li = h('li', { class: 'week-row' + (ok ? '' : ' done') }, [h('span', { class: 'week-txt' }, [h('b', { text: ok ? q[1] : '아직 못 찾은 차림' }), h('br'), h('span', { class: 'week-n', text: partName('outfit', q[2]) + ' · ' + (ok ? partName('shoes', q[3]) + ' · ' + (q[4] === 'none' ? '장식 없음' : partName('acc', q[4])) : '? · ?') })])]);
      if (ok) { var b = h('button', { type: 'button', class: 'fchip week-rr', text: '다시 입기', 'aria-label': setWord(q) + ' 다시 입기' }); b.addEventListener('click', function () { setWear(q); }); li.appendChild(b); }
      list.appendChild(li);
    });
    frag.appendChild(list);
  }
  /* 11-18 (주인: "조개 살 때 염색할 옷을 나중에 고르는 걸로 … 구매 하시겠습니까? 같은 버튼 없어서 조개 다 날린 데다가 염료 적용할 옷도 현재 옷으로 자동 설정되어버려서" · "헤어 악세사리나 신발 등도 염색 가능하면"):
     ① 조개로는 염료를 **산다** — 확인 한 번 ('살래' / '그만'), 사자마자 물들이지 않는다 (염료 +1)
     ② 물들이기는 **물들일 것을 먼저 고르고** (옷 · 신발 · 악세사리 — 입고 있지 않은 것도) 색을 누른 뒤 확인 한 번
     ③ 색은 물건마다 따로 남는다 (S.user.dyed) · 원래 색으로 돌리기도 확인 한 번 (쓴 염료는 돌아오지 않는다)
     확인 줄은 색 칸 위에 뜬다 (누른 자리 밑이 아니라 — 두 번 톡이 '살래' 로 들어가지 않게) · 묻는 동안 색 칸은 쉰다 */
  var DYE_COST = 6, sewPick = null, sewAsk = null, sewPicking = false, sewAskAt = -1e9;   /* sewPick = 고른 물들일 것 { cat, id } · sewAsk = 묻는 중 { kind: 'buy' | 'dye' | 'undo', color } · sewPicking = 물들일 것을 고르는 화면 */
  function sewFocus(sel, i) { var el = document.querySelectorAll(sel + ' button')[i]; if (el && !el.disabled) el.focus(); }
  function eulReul(w) { var c = String(w).charCodeAt(String(w).length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? '을' : '를'; }
  function euro(w) { var c = String(w).charCodeAt(String(w).length - 1), j = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 : 0; return j && j !== 8 ? '으로' : '로'; }   /* 받침이 있고 ㄹ 이 아니면 '으로' (빨강으로 · 보라로) */
  function dyeItems(cat) {   /* 그 갈래에서 물들일 수 있는 것 (장면이 아는 것만 — 2D 면 '없음' 만 뺀다) */
    var P = playerParts(), ok = scene && typeof scene.dyeable === 'function' ? function (id) { return scene.dyeable(cat, id); } : function (id) { return id !== 'none'; };
    return (P[cat] || []).filter(function (x) { return ok(x.id) && isOwned(cat, x.id); });   /* 11-21: 가진 것만 */
  }
  function sewTarget() {   /* 고른 것이 없거나 없어졌으면 지금 입은 옷 */
    if (sewPick && dyeItems(sewPick.cat).some(function (x) { return x.id === sewPick.id; })) return sewPick;
    var o = wornOf('outfit'), list = dyeItems('outfit');
    return (sewPick = { cat: 'outfit', id: list.some(function (x) { return x.id === o; }) ? o : (list[0] ? list[0].id : 'dress') });
  }
  function sewDo(ask) {   /* 확인 ('살래' · '물들일래' · '돌릴래') 을 누른 뒤에만 */
    var u = userState(), t = sewTarget(), d = ask.color ? dyeOf(ask.color) : null, nm = partName(t.cat, t.id);
    if (ask.kind === 'buy') {
      if (!d || u.shells < DYE_COST) { renderSew(); return; }
      u.shells -= DYE_COST; u.dyes[d[0]] = (u.dyes[d[0]] | 0) + 1; save(); renderSew(); renderBagChip(); toast(d[1] + ' 염료 1개를 샀어');
    } else if (ask.kind === 'dye') {
      if (!d || (u.dyes[d[0]] | 0) < 1) { renderSew(); return; }
      u.dyes[d[0]]--; u.dyed[t.cat][t.id] = d[2]; save(); applyDye(); renderSew(); toast(nm + eulReul(nm) + ' ' + d[1] + euro(d[1]) + ' 물들였어' + (wornOf(t.cat) === t.id ? '' : '. 입으면 보여'));
    } else if (ask.kind === 'undo') {
      if (!u.dyed[t.cat][t.id]) { renderSew(); return; }
      delete u.dyed[t.cat][t.id]; save(); applyDye(); renderSew(); toast(nm + eulReul(nm) + ' 원래 색으로 돌렸어');
    }
    sewFocus('#sew-body .sew-grid', 0);
  }
  function sewDye(id, btn) {   /* 색 칸을 눌렀다: 염료가 있으면 '물들일까?' · 없으면 '살까?' (조개가 모자라면 값 그림이 흔들린다) — 여기서는 아무것도 쓰지 않는다 */
    var u = userState(), d = dyeOf(id); if (!d || sewAsk) return;
    if ((u.dyes[id] | 0) > 0) sewAsk = { kind: 'dye', color: id };
    else if (u.shells >= DYE_COST) sewAsk = { kind: 'buy', color: id };
    else { var miss = DYE_COST - u.shells; furnShake(btn && btn.querySelector('.sew-cost')); toast([h('span', { 'aria-hidden': 'true' }, [shellAmt(miss), ' 모자라']), h('span', { class: 'sr-only', text: '조개가 ' + miss + '개 모자라. 다락방 달리기나 들어온 날 선물로 생겨' })]); return; }   /* 11-15 (검증 O-3): 긴 안내 글 대신 그림 */
    sewAskAt = performance.now(); renderSew(); sewFocus('#sew-body .sew-ask', 0);
  }
  function renderSew() {
    var body = $('sew-body'); if (!body) return; var u = userState(), frag = document.createDocumentFragment(), tg = sewTarget(), nm = partName(tg.cat, tg.id), has = u.dyed[tg.cat][tg.id] || null;
    var d0 = body.querySelector('details.sew-sets'); if (d0) sewSetsOpen = d0.open;   /* 11-15: 펼친 채 다시 그리기 (toggle 은 늦게 온다) */
    /* 맨 윗줄: 물들일 것 단추 (누르면 고르는 화면) + 조개. 시트는 화면 반을 넘지 않는다 (물들인 내 모습이 뒤에 보여야 한다) → 줄을 늘리지 않고 한 줄에 */
    var tb = h('button', { type: 'button', class: 'fchip sew-target' + (sewPicking ? ' on' : ''), 'aria-pressed': String(!!sewPicking), 'aria-label': '물들일 것: ' + nm + '. 바꾸기' }, [h('span', { text: nm }), h('span', { class: 'sew-change', text: ' · 바꾸기' })]);
    tb.addEventListener('click', function () { sewPicking = !sewPicking; sewAsk = null; renderSew(); sewFocus('#sew-body ' + (sewPicking ? '.sew-cats' : '.sew-top'), 0); });
    frag.appendChild(h('div', { class: 'sew-top' }, [tb, h('p', { class: 'bag-line' }, [shellAmt(u.shells)])]));   /* 11-15 (주인 답): 조개 그림 + 수 */
    if (sewPicking) {
      /* 물들일 것 고르기: 갈래 (옷 · 신발 · 악세사리) → 그 갈래의 물건 (입는 중 · 물들인 색 점). 고르면 색 칸으로 돌아간다 */
      var cats = h('div', { class: 'filters sew-cats', role: 'group', 'aria-label': '갈래' });
      DYE_CATS.forEach(function (cat) {
        var list = dyeItems(cat); if (!list.length) return;
        var on = tg.cat === cat, b = h('button', { type: 'button', class: 'fchip' + (on ? ' on' : ''), 'aria-pressed': String(on), text: lookCatName(cat) });
        b.addEventListener('click', function () { var w = wornOf(cat); sewPick = { cat: cat, id: list.some(function (x) { return x.id === w; }) ? w : list[0].id }; renderSew(); sewFocus('#sew-body .sew-cats', DYE_CATS.indexOf(cat)); });
        cats.appendChild(b);
      });
      frag.appendChild(cats);
      var items = h('div', { class: 'filters sew-items', role: 'group', 'aria-label': lookCatName(tg.cat) });
      dyeItems(tg.cat).forEach(function (x) {
        var on = tg.id === x.id, worn = wornOf(tg.cat) === x.id, col = u.dyed[tg.cat][x.id] || null, kids = [];
        if (col) { var dot = h('span', { class: 'sew-dot', 'aria-hidden': 'true' }); dot.style.background = col; kids.push(dot); }
        kids.push(h('span', { text: x.name })); if (worn) kids.push(h('span', { class: 'sew-worn', text: '입는 중' }));
        var b = h('button', { type: 'button', class: 'fchip sew-item' + (on ? ' on' : ''), 'aria-pressed': String(on) }, kids);
        b.addEventListener('click', function () { sewPick = { cat: tg.cat, id: x.id }; sewPicking = false; renderSew(); sewFocus('#sew-body .sew-top', 0); });
        items.appendChild(b);
      });
      frag.appendChild(items);
      body.textContent = ''; body.appendChild(frag); return;
    }
    if (sewAsk) {   /* 확인 줄 — 색 칸 자리에 (누른 칸 밑이 아니라 · 묻는 동안 색 칸은 없다 — 두 번 톡이 '살래' 로 들어가지 않게) */
      var ad = sewAsk.color ? dyeOf(sewAsk.color) : null, line, yes, sw = null;
      if (sewAsk.kind === 'buy') { line = [h('span', { text: ad[1] + ' 염료 1개 · ' }), shellAmt(DYE_COST), h('span', { text: ' 살까?' })]; yes = '살래'; }
      else if (sewAsk.kind === 'dye') { line = [h('span', { text: nm + eulReul(nm) + ' ' + ad[1] + euro(ad[1]) + ' 물들일까? ' + ad[1] + ' 염료 1개를 써' })]; yes = '물들일래'; }
      else { line = [h('span', { text: nm + eulReul(nm) + ' 원래 색으로 돌릴까? 쓴 염료는 돌아오지 않아' })]; yes = '돌릴래'; }
      if (ad) { sw = h('span', { class: 'sew-sw sew-ask-sw', 'aria-hidden': 'true' }); sw.style.background = ad[2]; }
      var by = h('button', { type: 'button', class: 'btn sm pressable sew-yes', text: yes }), bn = h('button', { type: 'button', class: 'btn sm pressable sew-no', text: '그만' });
      /* 11-18 (검증): 확인 줄은 색 칸 자리에 뜬다 → 색 칸을 빠르게 두 번 톡하면 둘째가 그 자리에 놓인 '살래' · '물들일래' 에 떨어져 확인 없이 조개 · 염료가 나갔다.
         확인 줄이 뜬 뒤 SHEET_SETTLE (0.6 s) 안의 누름은 '살래' 도 '그만' 도 받지 않는다 (시트가 닫힌 직후의 큰 버튼과 같은 규칙 — afterSheet). 키보드 (Enter) 는 포커스가 '그만' 에 먼저 간다 */
      /* (검증 11-18) 0.6 s 규칙은 손가락 · 마우스의 '같은 자리 두 번 누름' 을 막는 것 — 키보드 (Enter · Space: 진짜 누름이고 detail 0) 는 포커스가 '그만' 에 먼저 가 두 번 누름이 '살래' 에 닿지 않으니 빼 준다 (Enter → Tab → Enter 가 아무 표시 없이 무시됐다) */
      var sewEarly = function (e) { return !(e && e.isTrusted && e.detail === 0) && tapTime(e) - sewAskAt < SHEET_SETTLE; };
      by.addEventListener('click', function (e) { if (sewEarly(e)) return; var a = sewAsk; sewAsk = null; if (a) sewDo(a); });
      bn.addEventListener('click', function (e) { if (sewEarly(e)) return; sewAsk = null; renderSew(); sewFocus('#sew-body .sew-grid', 0); });
      by.setAttribute('aria-describedby', 'sew-ask-line'); bn.setAttribute('aria-describedby', 'sew-ask-line');   /* 포커스가 단추에 가면 물음 글 (무엇을 · 얼마에) 도 읽힌다 */
      frag.appendChild(h('div', { class: 'sew-ask', role: 'group', 'aria-labelledby': 'sew-ask-line' }, [h('p', { class: 'sew-ask-line', id: 'sew-ask-line' }, (sw ? [sw] : []).concat(line)), h('div', { class: 'btn-row sew-ask-btns' }, [bn, by])]));
    } else {
      var row = h('div', { class: 'sew-grid', role: 'group', 'aria-label': nm + ' 색' });
      DYES.forEach(function (d) {
        var own = u.dyes[d[0]] | 0, cur = has === d[2];
        /* 11-15 (주인 답): 칸 = 색 덩어리 (칸 폭 · 40px) + 색 이름. 덩어리 위 표: 고른 것의 지금 색 = 체크 · 염료가 있으면 그 수 · 없으면 조개 그림 + 6 */
        var badge = cur ? [pxIco('check'), h('span', { class: 'sr-only', text: '지금 색' })] : own ? [h('span', { class: 'sr-only', text: '염료 ' }), h('span', { text: String(own) })] : [shellAmt(DYE_COST)];
        var b = h('button', { type: 'button', class: 'sew-chip pressable' + (cur ? ' on' : ''), 'aria-pressed': cur ? 'true' : 'false' }, [h('span', { class: 'sew-sw' }, [h('span', { class: 'sew-cost' + (own && !cur ? ' own' : '') }, badge)]), h('span', { class: 'sew-name', text: d[1] })]);
        b.querySelector('.sew-sw').style.background = d[2];
        if (!cur) b.addEventListener('click', function () { sewDye(d[0], b); });
        row.appendChild(b);
      });
      frag.appendChild(row);
      if (has) { var off = h('button', { type: 'button', class: 'btn sm pressable sew-off', text: '원래 색으로' }); off.addEventListener('click', function () { sewAsk = { kind: 'undo' }; sewAskAt = performance.now(); renderSew(); sewFocus('#sew-body .sew-ask', 0); }); frag.appendChild(off); }
    }
    renderSets(frag);
    body.textContent = ''; body.appendChild(frag);
  }
  /* 11-11 (검증 P4): 위층에서 미용실 시트가 열려 있는 동안 시트가 덮은 높이를 장면에 알려 준다 → 장면이 거울 · 문어를 시트 위로 올린다 (scene.setSheetInset). 시트 크기가 바뀌거나(이름 줄이 두 줄) 닫히면 다시 */
  function salonLiftInit() {
    var d = $('salon-sheet'); if (!d) return;
    function sync() {
      if (!scene || typeof scene.setSheetInset !== 'function') return;
      var sc = $('scene'), inset = d.open && sc && roomNow() === 'loft' ? Math.max(0, sc.getBoundingClientRect().bottom - (window.innerHeight - d.offsetHeight)) : 0;
      try { scene.setSheetInset(inset); } catch (e) { console.warn('[app] setSheetInset', e); }
    }
    if (window.ResizeObserver) new ResizeObserver(sync).observe(d);
    if (window.MutationObserver) new MutationObserver(sync).observe(d, { attributes: true, attributeFilter: ['open'] });
    d.addEventListener('close', sync); window.addEventListener('resize', sync);
  }
  function openSew() { var sh = $('sew-sheet'); if (!sh) return; var d0 = sh.querySelector('details.sew-sets'); if (d0) d0.open = false; sewSetsOpen = false; sewAsk = null; sewPick = null; sewPicking = false; renderSew(); showDialog(sh); }   /* 11-18: 새로 열면 묻던 것 없이 · 물들일 것은 지금 입은 옷부터 */
  var bagCat = 'all';
  function renderBag() {
    var body = $('bag-body'); if (!body) return; var u = userState(), frag = document.createDocumentFragment(), dk = todayKey();
    var bs = $('bag-sheet'); if (!bs || !bs.open) bagCat = 'all';
    weekState();   /* 11-11 (검증 W1): 주 먼저 — 이 톡이 주를 넘기며 지난주 선물을 넣으면 바로 아랫줄 조개 · 씨앗 수에 들어가 있게 */
    function bagMark(startIdx, cat) {
      for (var k = startIdx; k < frag.childNodes.length; k++) {
        var nd = frag.childNodes[k];
        if (nd && nd.nodeType === 1) nd.setAttribute('data-bag-cat', cat);
      }
    }
    if (isCozyUi() && window.CAVE_UI && typeof CAVE_UI.svg === 'function') {
      var woodCnt = GA ? GA.woodCount(S) : 0;
      var caveMats = window.CAVE ? CAVE.totalMats(S) : 0;
      var vgrid = h('div', { class: 'bag-vgrid', 'aria-label': '가진 살림' });
      [
        ['shell', '조개', u.shells | 0],
        ['seed', '씨앗', u.seeds | 0],
        ['wood', '장작', woodCnt],
        ['crystal', '광물', caveMats]
      ].forEach(function (t) {
        vgrid.appendChild(h('div', { class: 'bag-vtile' }, [
          CAVE_UI.svg(t[0], 'bag-vico', 22),
          h('b', { class: 'bag-vcnt', text: '×' + t[2] }),
          h('span', { class: 'bag-vlbl', text: t[1] })
        ]));
      });
      frag.appendChild(vgrid);
      if (window.CAVE && S.octopus && S.octopus.name) {
        var cvSt = CAVE.state(S);
        var cvBtn = h('button', { type: 'button', class: 'bag-cave-btn pressable', id: 'bag-cave-open' }, [
          h('img', { class: 'bag-cave-ico', src: 'assets/ui/cozy/ico_cave.png', alt: '', 'aria-hidden': 'true', draggable: 'false' }),
          h('span', { class: 'bag-cave-ti', text: '해식동굴 탐험' }),
          h('span', { class: 'bag-cave-fl', text: cvSt.bestFloor + 'F' })
        ]);
        cvBtn.addEventListener('click', function () { openCave('play'); });
        frag.appendChild(cvBtn);
      }
      var tabs = h('div', { class: 'bag-tabs', role: 'group', 'aria-label': '살림 분류' });
      [['all', '전체'], ['farm', '농사·자원'], ['cave', '채집·동굴'], ['fest', '축제·배지']].forEach(function (tb) {
        var b = h('button', { type: 'button', class: 'bag-tab pressable' + (bagCat === tb[0] ? ' on' : ''), 'data-bag-tab': tb[0], 'aria-pressed': String(bagCat === tb[0]), text: tb[1] });
        b.addEventListener('click', function () {
          bagCat = tb[0];
          Array.prototype.forEach.call(tabs.querySelectorAll('.bag-tab'), function (x) {
            var on = x.getAttribute('data-bag-tab') === bagCat;
            x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on));
          });
          Array.prototype.forEach.call(body.children, function (el) {
            var c = el.getAttribute('data-bag-cat');
            if (c) el.hidden = (bagCat !== 'all' && c !== bagCat);
          });
        });
        tabs.appendChild(b);
      });
      frag.appendChild(tabs);
    }
    /* 12-01 (UI 피로 P0-11): 들어온 날은 윗줄 D+N 이 이미 보인다 — 머리 줄은 조개 · 씨앗만. 조개가 어디서 생기는지는 늘 한 줄 (가게에서 '모자라' 를 만난 사람이 다시 볼 곳 · 2D 엔 바깥이 없어 바닷가를 빼고),
       '쉬어도 잃는 건 없어.' 는 들어온 날 2일까지만 (새 저장 칸 없이 들어온 날 수로) */
    var iFarm0 = frag.childNodes.length;
    frag.appendChild(h('p', { class: 'bag-line' }, [shellAmt(u.shells), h('span', { text: ' · 씨앗 ' + u.seeds })]));
    frag.appendChild(h('p', { class: 'set-note', id: 'bag-earn', text: (gardenHere() ? '조개는 달리기 · 선물에서.' : '조개는 바닷가 · 달리기 · 선물에서.') + (u.days.length <= 2 ? ' 쉬어도 잃는 건 없어.' : '') }));
    renderWeek(frag);
    bagMark(iFarm0, 'farm');
    var iFriend = frag.childNodes.length;
    friendSection(frag);   /* 12-12 이웃과의 사이 v0 (아래 [12-F]) — 이번 주 할 일 바로 아래 */
    bagMark(iFriend, 'fest');
    /* 12-01 (P0-11): 3D 엔 밭이 마당에만 있어 '텃밭' 소제목째 뺀다 — 씨앗이 있는데 열린 칸에 심은 게 없을 때만 어디로 가는지 한 줄. 2D 폴백은 소제목 + 밭 단추 그대로 */
    var iFarm1 = frag.childNodes.length;
    if (gardenHere()) frag.appendChild(h('h3', { text: '텃밭' }));
    else if (u.seeds > 0 && u.garden.slice(0, gardenOpen()).every(function (g) { return !g; })) frag.appendChild(h('p', { class: 'set-note', id: 'bag-plant', text: '씨앗은 마당 밭에 심어.' }));
    var plots = h('div', { class: 'bag-plots', role: 'group', 'aria-label': '텃밭' });
    if (gardenHere()) u.garden.slice(0, gardenOpen()).forEach(function (g, i) {   /* 2D 폴백: 마당 장면이 없어 열린 칸을 여기서 */
      var v = plotView(g, dk), st = !v ? '빈 칸' : v.st, act = !v ? '심기' : v.w >= 2 ? '거두기' : v.today ? '내일' : '물 주기';
      var b = h('button', { type: 'button', class: 'bag-plot pressable', 'aria-label': plotLabel(i, u, dk) }, [h('span', { class: 'bag-pot' + (v ? ' st' + v.w : ''), 'aria-hidden': 'true' }), h('span', { class: 'bag-st', text: st }), h('span', { class: 'bag-act', text: act })]);
      if (v && v.w >= 2 && v.hex) b.querySelector('.bag-pot').style.setProperty('--fl', v.hex);
      b.addEventListener('click', function () { gardenAct(i); });
      plots.appendChild(b);
    });
    if (gardenHere()) frag.appendChild(plots);
    if (GD && isCozyUi() && S.octopus.name) {
      var fSum = GD.summary(S);
      var fBtn = h('button', { type: 'button', class: 'btn sm pressable farm-open-btn', id: 'bag-farm-open', text: GD.TEXT.head + ' (' + gardenOpen() + '/6칸' + (fSum.total ? ' · 수확 ' + fSum.total : '') + ')' });
      fBtn.addEventListener('click', function () { openFarm(); });
      frag.appendChild(h('div', { class: 'btn-row farm-bag-row' }, [fBtn]));
    }
    frag.appendChild(h('h3', { text: '염료' }));
    var have = DYES.filter(function (d) { return (u.dyes[d[0]] | 0) > 0; });
    frag.appendChild(h('p', { class: 'set-note', text: (have.length ? have.map(function (d) { return d[1] + ' ' + (u.dyes[d[0]] | 0); }).join(' · ') + '. ' : '아직 없어. 꽃을 길러 거두면 생겨. ') + '물들이기는 위층 재봉틀에서 해.' }));
    bagMark(iFarm1, 'farm');
    var iFest1 = frag.childNodes.length;
    festSection(frag);   /* 12-14 철 · 축제 · 생일 (아래 [12-FS]) */
    bagMark(iFest1, 'fest');
    var iCave = frag.childNodes.length;
    gatherSection(frag);   /* 12-14 동숲식 2단계 채집 (아래 [12-G]) — 염료 아래, 계절 상자 · 배지보다 위 */
    if (isCozyUi() && window.CAVE && typeof CAVE.giftables === 'function') {
      var mats = CAVE.giftables(S);
      if (mats.length) frag.appendChild(h('p', { class: 'set-note bag-cave-mats', text: '동굴 광물: ' + mats.map(function (m) { return m.name + ' ' + m.n; }).join(' · ') }));
    }
    bagMark(iCave, 'cave');
    var iEnd = frag.childNodes.length;
    sbSection(frag);   /* 12-11 계절 상자 (아래 [12-S]) */
    badgeSection(frag);   /* 12-11 배지 v0 (아래 [12-B]) */
    bagMark(iEnd, 'fest');
    if (isCozyUi() && bagCat !== 'all') {
      Array.prototype.forEach.call(frag.childNodes, function (el) {
        if (el && el.nodeType === 1) {
          var c = el.getAttribute('data-bag-cat');
          if (c) el.hidden = (c !== bagCat);
        }
      });
    }
    body.textContent = ''; body.appendChild(frag); renderBagChip();
  }
  function snapBagN() { var n = $('bag-n'); if (n && window.UIART && UIART.snapLeft) UIART.snapLeft(n); }   /* 11-15 (검증 T-5): 꼬리표 수의 시작을 기기 px 에 (오른쪽에 붙은 꼬리표라 2.625 배율에서 0.2px 어긋나 번졌다) */
  var knapBound = false;
  function openBagDirect() {
    var sh = $('bag-sheet'); if (!sh) return;
    renderBag(); showDialog(sh);
    var c = $('week-claim'); if (!c) return;
    var over = c.getBoundingClientRect().bottom + 8 - (sh.getBoundingClientRect().top + sh.clientTop + sh.clientHeight);
    if (over > 0) sh.scrollTop += over;
  }
  function syncKnapsack() {
    var pop = $('knapsack-pop'), b = $('btn-bag');
    if (!pop) return;
    var u = S && S.user ? userState() : { shells: 0 };
    var w = S && S.octopus && S.octopus.name ? weekState() : null;
    var gift = !!w && !w.claimed && weekDoneN(w) >= WEEK_NEED;
    var bc = typeof badgeClaimN === 'function' ? badgeClaimN() : 0;
    var tDot = $('btn-today') && $('btn-today').querySelector('.ib-dot') && !$('btn-today').querySelector('.ib-dot').hidden;
    var aDot = $('btn-album') && $('btn-album').querySelector('.ib-dot') && !$('btn-album').querySelector('.ib-dot').hidden;
    var fCtx = typeof tutFavorCtx === 'function' ? tutFavorCtx() : {};
    var fDot = fCtx && (fCtx.state === 'pay' || fCtx.state === 'ask');
    var sn = $('knap-shell-n'), bb = $('knap-bag-b'), bd = $('knap-bag-dot'), tn = $('knap-today-new'), an = $('knap-album-new'), fd = $('knap-friend-dot'), qb = $('knap-quest-b'), cf = $('knap-cave-fl');
    if (sn) sn.textContent = String(u.shells);
    if (bb) bb.textContent = String(u.shells);
    if (bd) bd.hidden = !(gift || bc > 0);
    if (tn) tn.hidden = !tDot;
    if (an) an.hidden = !aDot;
    if (fd) fd.hidden = !fDot;
    if (cf) cf.textContent = (window.CAVE && S ? CAVE.state(S).bestFloor : 1) + 'F';
    if (qb) {
      if (window.TUTORIAL && S && S.octopus && S.octopus.name && !trial) {
        var tv = TUTORIAL.view(S, tutCtx(null));
        qb.textContent = tv.mode === 'tutorial' ? (tv.doneCount + '/' + tv.totalCount) : (tv.plan ? tv.plan.doneCount + '/' + tv.plan.total : '');
        qb.hidden = !qb.textContent;
      } else qb.hidden = true;
    }
    var ctxBtn = $('knap-ctx-btn'), ctxLbl = $('knap-ctx-lbl'), ctxImg = $('knap-ctx-img');
    var ctxAct = 'ride';
    if (ctxBtn && ctxLbl) {
      var v = sceneView(), inR = insideNow(), outOk = (v === 'yard' && !inR);
      if (outOk) {
        var riding = !!(scene && typeof scene.ride === 'function' && scene.ride());
        ctxAct = 'ride';
        ctxBtn.setAttribute('data-knap', 'ride');
        ctxLbl.textContent = riding ? '보드 내리기' : '바다거북 보드';
        if (ctxImg) ctxImg.setAttribute('data-ui3d', 'board');
      } else if (v === 'attic') {
        ctxAct = 'furn';
        ctxBtn.setAttribute('data-knap', 'furn');
        ctxLbl.textContent = '방 꾸미기';
        if (ctxImg) ctxImg.setAttribute('data-ui3d', 'mallet');
      } else {
        ctxAct = 'look';
        ctxBtn.setAttribute('data-knap', 'look');
        ctxLbl.textContent = '내 모습';
        if (ctxImg) ctxImg.setAttribute('data-ui3d', 'mirror');
      }
      if (ctxImg && window.UI3D && typeof UI3D.hydrateIcons === 'function') UI3D.hydrateIcons(ctxBtn);
    }
    if (b && lookStyle() !== 'pixel') {
      b.classList.toggle('has-gift', !!(gift || bc > 0 || tDot || aDot || fDot));
    }
    return ctxAct;
  }
  var knapPaused = false, knapRaf = 0;
  function closeKnapsack(retFocus) {
    var pop = $('knapsack-pop');
    if (knapRaf) { cancelAnimationFrame(knapRaf); knapRaf = 0; }
    if (window.UI3D && typeof UI3D.closeStage === 'function') UI3D.closeStage();
    if (!pop || pop.hidden) return;
    pop.classList.remove('open');
    document.documentElement.classList.remove('knap-on');
    if (knapPaused) { knapPaused = false; if (scene && typeof scene.resume === 'function') scene.resume(); }
    setTimeout(function () { if (!pop.classList.contains('open')) pop.hidden = true; }, reduced() ? 0 : 180);
    if (retFocus) { var b = $('btn-bag'); if (b && !b.hidden) b.focus(); }
  }
  function openKnapsack() {
    var pop = $('knapsack-pop');
    if (!pop) { openBagDirect(); return; }
    knapBind();
    var ctxAct = syncKnapsack() || 'ride';
    if (!knapPaused && scene && typeof scene.pause === 'function') { scene.pause(); knapPaused = true; }
    pop.hidden = false;
    document.documentElement.classList.add('knap-on');
    void pop.offsetWidth;
    pop.classList.add('open');
    var ok3d = false;
    if (window.UI3D && typeof UI3D.openStage === 'function') {
      ok3d = !!UI3D.openStage($('knap-3d'), { ctx: ctxAct, reduced: reduced() });
      if (!ok3d && typeof UI3D.hydrateIcons === 'function') UI3D.hydrateIcons(pop);
    }
    pop.classList.toggle('has-3d', ok3d);
    if (!ok3d && !reduced()) {
      if (knapRaf) cancelAnimationFrame(knapRaf);
      var t0 = 0;
      var tick = function (ts) {
        if (!t0) t0 = ts;
        if (!pop.hidden && pop.classList.contains('open') && ts - t0 < 620) knapRaf = requestAnimationFrame(tick);
        else knapRaf = 0;
      };
      knapRaf = requestAnimationFrame(tick);
    }
    var cl = $('knap-close'); if (cl) setTimeout(function () { if (!pop.hidden) cl.focus(); }, 40);
  }
  function knapBind() {
    if (knapBound) return; knapBound = true;
    var pop = $('knapsack-pop'); if (!pop) return;
    var cl = $('knap-close'); if (cl) cl.addEventListener('click', function () { closeKnapsack(true); });
    var cbtn = $('knap-cave-btn'); if (cbtn) cbtn.addEventListener('click', function () { closeKnapsack(false); openCave('play'); });
    pop.addEventListener('click', function (e) {
      if (e.target && e.target.hasAttribute('data-knap-close')) { closeKnapsack(true); return; }
      var btn = e.target && e.target.closest ? e.target.closest('.knap-item') : null;
      if (!btn) return;
      var act = btn.getAttribute('data-knap');
      closeKnapsack(false);
      if (act === 'bag') openBagDirect();
      else if (act === 'today') openLog();
      else if (act === 'friend') openFriend($('btn-bag'));
      else if (act === 'album') openAlbum();
      else if (act === 'ride') toggleRide();
      else if (act === 'furn') furnOpen(!furnMode);
      else if (act === 'look') openLook();
      else if (act === 'quest') openQuestSheet($('btn-bag'));
    });
    var items = pop.querySelectorAll('.knap-item');
    for (var i = 0; i < items.length; i++) {
      (function (el) {
        var idx = parseInt(el.getAttribute('data-knap-idx'), 10);
        if (isNaN(idx)) return;
        var enter = function () { if (window.UI3D && typeof UI3D.setHover === 'function') UI3D.setHover(idx); };
        var leave = function () { if (window.UI3D && typeof UI3D.setHover === 'function') UI3D.setHover(-1); };
        el.addEventListener('pointerenter', enter);
        el.addEventListener('pointerleave', leave);
        el.addEventListener('focus', enter);
        el.addEventListener('blur', leave);
      })(items[i]);
    }
    window.addEventListener('resize', function () {
      if (pop && !pop.hidden && window.UI3D && typeof UI3D.resizeStage === 'function') UI3D.resizeStage();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && pop && !pop.hidden) { e.preventDefault(); closeKnapsack(true); }
    });
  }
  function bagInit() {
    userState(); renderBagChip(); applyDye(); applyGarden(); knapBind(); syncKnapsack();
    if (lookStyle() !== 'pixel' && window.UI3D && typeof UI3D.hydrateIcons === 'function') UI3D.hydrateIcons();
    var b = $('btn-bag'), sh = $('bag-sheet'); if (!b || !sh) return;
    if (window.ResizeObserver) new ResizeObserver(snapBagN).observe(b); window.addEventListener('resize', snapBagN);   /* 꼬리표 폭 (늦게 온 글꼴 · 자릿수 · 글자 크기) 이나 화면 폭이 바뀌면 다시 */
    b.addEventListener('click', function () {
      if (lookStyle() !== 'pixel' && $('knapsack-pop')) openKnapsack();
      else openBagDirect();
    });
    $('bag-close').addEventListener('click', function () { sh.close(); });
    sh.addEventListener('click', function (e) { if (clickedOutside(e.currentTarget, e)) e.currentTarget.close(); });
    var sw = $('sew-sheet'); if (sw) { $('sew-close').addEventListener('click', function () { sw.close(); }); sw.addEventListener('click', function (e) { if (clickedOutside(e.currentTarget, e)) e.currentTarget.close(); }); }
    salonLiftInit();
    giftWait = true; setTimeout(function () { if (greetT) return; giftWait = false; dailyGift(); }, 2500);   /* 11-18: 첫 인사 말풍선이 떠 있으면 그쪽 타이머가 푼다 */
    weekTell();   /* 11-11 (검증 W1): 지난주 선물 알림을 못 띄운 채 새로고침했으면 이어서 (오늘 선물 알림 뒤에) */
    setInterval(function () { if (!document.hidden) dailyGift(); }, 60000);   /* 11-12 (검증): 열어 둔 채 자정을 넘기면 그날 선물 · 들어온 날이 안 올라갔다 — 1분마다 (그날 한 번만 준다) */
    document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(dailyGift, 400); });
  }
  function boot() {
    var q = new URLSearchParams(location.search), slow = parseFloat(q.get('slow'));
    fillAssetImgs();
    if (slow > 0) document.documentElement.style.setProperty('--speed', String(slow));
    load(); dyeAdopt(); var hk = lookHook(); if (hk && hk.lantern != null) S.room.lantern = clamp(hk.lantern | 0, 0, 8);
    if (S.octopus.state === 'sleep' && napOver()) S.octopus.state = 'idle';   /* 낮잠이 끝났으면(20분 · 날짜가 바뀜) 깬 채로 연다 → 인사 '기다리고 있었어', 창가에서 */
    applyMotion(); applyFont(); initScene(); applyMotion();
    if (typeof scene.setPlace === 'function') scene.setPlace('attic', { instant: true });   /* 늘 다락에서 연다 (running 여행이 남아 있어도 — resumeRunning) */
    renderStatus(false); renderScene(); renderSouvenirs(); renderWall(); renderAlbum(); renderShelf();
    bind(); bagInit();   /* 살림: 조개 · 선물 · 텃밭 · 염료 */
    if (window.AUDIO) AUDIO.init({ hour: hourNow, weather: function () { return weatherFor(S.room.lantern); }, lantern: function () { return S.room.lantern; }, season: function () { return (scene && typeof scene.season === 'function') ? scene.season() : null; } });   /* 소리 (js/audio.js) — 꺼진 채로 시작 */
    if (!storeOK) quietWarn('이 브라우저에선 벽이 오늘만 남아');
    setDayGreeting();
    renderLog();
    octInitial();
    mealInit();   /* 11-18 식탁: 기다리는 요리를 장면에 (나타나기 없이) · 오늘의 효과 · 부엌 닫힘 · 지킴이 */
    scheduleThink();
    /* 초상은 장면이 두 프레임 그린 뒤부터 (3D 는 2번째 프레임에 idle 을 미리 찍어 셰이더를 데운다) */
    requestAnimationFrame(function () { requestAnimationFrame(function () { PORT.ready = true; flushPortraits(); document.documentElement.classList.add('booted'); }); });   /* 11-15: 장면이 두 프레임 그렸다 → 로딩 문어 (index.html #boot) 를 걷는다 */
    /* 입장 레이어 (js/intro.js): 하늘에서 내려오는 카메라 + 장면 위 타이틀. 타이틀을 누르면 걷히고 바로 게임 — 첫 실행의 이름 짓기는 그다음 */
    keepAsk();   /* 12-11: 이름 있는 기록이면 부팅 때 바로 부탁 (결과는 아래 keepTip 이 본다) */
    guideInit();   /* 12-11 윤슬 안내 (js/guide.js): 단추마다 처음 누를 때 한 번 */
    var afterIntro = function () { if (!S.octopus.name && !$('name-dialog').open) openNameDialog(); else setTimeout(keepTip, 6000); };
    if (window.INTRO && INTRO.start(scene, { mode: sceneMode, reduced: reduced(), host: $('scene') })) INTRO.onDone(afterIntro); else afterIntro();
    loadManifest().then(function (ok) { if (ok) { scene.refresh(); renderSouvenirs(); } });
    warmStickers().then(function (got) { if (got && sceneMode === '3d' && S.room.posterOrder.length) { scene.setPosters([]); renderWall(); } });   /* 벽 텍스처를 스티커 그림과 함께 다시 굽는다 (한 번) */
    resumeRunning().then(function (kind) { if (kind) finalPose({ kind: kind }); });   /* 빈 차례뿐이면 재우지 않는다 (commitTrip 과 같은 규칙) · 아니면 마지막 쉬는 차례로 (깨어 있는 틈부터) */
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  /* ───────────────────────── 7차 갈래 자리 (11-21) ─────────────────────────
     갈래마다 제 표시 줄 바로 아래에만 새 코드를 쓴다. 표시 줄과 그 사이 빈 줄은 건드리지 않는다 (합칠 때 부딪히지 않게). */
  /* [7-U] 화면 고침 · 빈 화면 */
  /* 11-21 날 수 (주인: "D-14 처럼"): 상태 줄의 방 제목 자리에 'D+N' — N 은 오늘 선물 줄의 '들어온 날 N일째' 와 같은 수 (연 날의 수. 쉬어도 줄지 않는다).
     첫 날을 세기 전(이름 짓기 전 · 첫 선물 전)엔 아무것도 안 보인다. 읽기만 한다 (S.user 를 여기서 만들지 않는다) */
  /* 11-21 설정 구역 접기 (주인: 선물 상자 · 내 모습만 펼쳐 두고 나머지는 접어 줘): 구역마다 details.set-sec — 제목 (h3 · 내 모습은 초상이 든 .set-parts-h) 이 summary.
     제목 차례 · id · 안쪽 칸은 그대로다 (지은 조각을 제목마다 묶기만 한다). 펼침 상태는 쪽이 사는 동안 기억 (시트는 열 때마다 새로 그린다). 맨 아래 '만든 것들' 링크는 구역 밖 */
  var SET_SEC = { '문어 선물 상자': 'gift', '내 모습': 'look', '소리': 'sound', '화면': 'screen', '안내': 'guide', '내 Claude 와 연결': 'claude', '기록': 'data', '누가 고르나': 'who', '팔레트': 'pal' };
  var setSecOpen = { gift: true, look: true };
  function setSecRead(body) { Array.prototype.forEach.call(body.querySelectorAll('details.set-sec'), function (d) { setSecOpen[d.getAttribute('data-sec')] = d.open; }); }
  function setSecFold(frag) {
    var out = document.createDocumentFragment(), cur = null;
    Array.prototype.slice.call(frag.childNodes).forEach(function (n) {
      var el = n.nodeType === 1, h3 = !el ? null : n.tagName === 'H3' ? n : n.classList.contains('set-parts-h') ? n.querySelector('h3') : null;
      if (h3) {
        var key = h3.id === 'set-color-h' ? 'color' : SET_SEC[h3.textContent] || h3.textContent;
        cur = h('details', { class: 'set-sec', 'data-sec': key }, [h('summary', null, [n])]); if (setSecOpen[key]) cur.open = true;
        (function (d, k) { d.addEventListener('toggle', function () { setSecOpen[k] = d.open; }); })(cur, key);
        out.appendChild(cur);
      } else if (el && n.classList.contains('set-credits')) { cur = null; out.appendChild(n); }
      else (cur || out).appendChild(n);
    });
    return out;
  }
  /* 11-21 포스터 스티커 크기 (SVG 단위): 앨범 카드 (opts.card — 1단위 = 1 CSS px) 는 32 CSS px 에 가장 가까운 '아트 1px = 기기 px 정수' 크기 (배율 2 → 32 · 2.625 → 30.48 = 80 기기 px),
     그 밖 (크게 보기 앞면 300 · 저장 그림 600) 은 예전의 1.5배를 16의 배수로 (32 → 48 · 64 → 96). 작은 포스터 (mini) 는 그대로. 앞면은 CSS 가 늘이고 줄여 그리므로 열린 뒤 fitFrontSticker 가 기기 px 에 맞춘다 */
  function posterStickerSize(ss, opts) {
    if (opts.mini || ss < 16) return ss;
    if (opts.card) { var d = window.devicePixelRatio || 1; return 16 * Math.max(1, Math.round(32 * d / 16)) / d; }
    return 16 * Math.max(1, Math.round(ss * 1.5 / 16));
  }
  /* 크게 보기 앞면: 그려진 폭 (CSS 가 정한다 — 360 폭 0.97배 · 412 폭 1.15배) 과 기기 배율로 스티커를 '아트 1px = 기기 px 정수' 크기 · 자리로 다시 놓는다. 가운데는 그대로 (기운 스티커는 크기만) */
  function fitFrontSticker() {
    var sv = document.querySelector('#pd-front svg'), im = sv && sv.querySelector('.stk image'); if (!im || !im.getAttribute('data-ss')) return;
    var r = sv.getBoundingClientRect(), vb = sv.viewBox.baseVal, k = vb.width && vb.height ? Math.min(r.width / vb.width, r.height / vb.height) : 0, d = window.devicePixelRatio || 1; if (!(k > 0)) return;
    var ox = r.left + (r.width - vb.width * k) / 2, oy = r.top + (r.height - vb.height * k) / 2;   /* 그림은 칸 가운데에 맞춰 그려진다 (preserveAspectRatio 기본값) */
    var cx = +im.getAttribute('data-cx'), cy = +im.getAttribute('data-cy'), n = Math.max(1, Math.round(+im.getAttribute('data-ss') * k * d / 16)), ss = 16 * n / (d * k), x = cx - ss / 2, y = cy - ss / 2;
    if (/rotate\(0 /.test(im.getAttribute('transform') || '')) { x = (Math.round((ox + x * k) * d) / d - ox) / k; y = (Math.round((oy + y * k) * d) / d - oy) / k; }
    im.setAttribute('x', x.toFixed(4)); im.setAttribute('y', y.toFixed(4)); im.setAttribute('width', ss.toFixed(4)); im.setAttribute('height', ss.toFixed(4));
  }
  (function () {
    var pf = $('pd-front'), t1 = 0; if (!pf || !window.MutationObserver) return;
    function soon() { requestAnimationFrame(fitFrontSticker); clearTimeout(t1); t1 = setTimeout(function () { fitFrontSticker(); t1 = setTimeout(fitFrontSticker, 700); }, 450); }   /* 두 번 더: 여는 움직임이 끝난 뒤의 폭 · 자리로 */
    new MutationObserver(soon).observe(pf, { childList: true });
    window.addEventListener('resize', soon);
  })();
  /* 11-21 전체 화면 놀이 (부엌 #cook-overlay · 달리기 #runner-dlg) 가 열린 동안 3D 장면을 그리지 않는다 (배터리 · 열) — 닫히면 그 자리에서 잇는다 (js/scene3d.js setCovered).
     두 창의 open 속성만 본다 (달리기 창은 처음 열 때 생긴다 → body 아래 전부를 본다. 여닫는 코드는 건드리지 않는다) */
  function sceneCoverSync() { if (scene && typeof scene.setCovered === 'function') scene.setCovered(!!document.querySelector('#runner-dlg[open], #cook-overlay[open]')); }
  if (window.MutationObserver && document.body) new MutationObserver(sceneCoverSync).observe(document.body, { attributes: true, attributeFilter: ['open'], subtree: true });
  /* 11-24 글자 바닥 (점검: 픽셀 글꼴을 끄면 (data-font=system) 13 · 12 · 11 px 글자가 HUD · 설정 · 앨범 · 일기 · 가방 · 옷장 곳곳에 남았다 — 보이는 글자는 늘 16 px 이상):
     기본 글꼴 모드에서만, 글자를 직접 품은 요소의 계산된 크기가 16 px 밑이면 그 요소만 16 px 로 올린다 (줄 높이가 모자라면 함께). 새로 그려지는 시트 · 줄도 따라 맞춘다 (MutationObserver).
     픽셀 글꼴로 돌아가면 올린 것을 다 거둔다. SVG 글 (포스터 그림 속) · 화면 낭독기 전용 글 (.sr-only) 은 건드리지 않는다 */
  var FF = { on: false, mo: null, q: [], raf: 0, moved: false };
  function ffText(el) { for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && /\S/.test(c.nodeValue)) return true; return false; }
  function ffOne(el) {
    if (el.nodeType !== 1 || el.namespaceURI !== 'http://www.w3.org/1999/xhtml' || el.closest('svg, .sr-only, [data-ff-skip]') || !ffText(el)) return;
    var cs = getComputedStyle(el), f = parseFloat(cs.fontSize); if (!(f > 0) || f >= 15.99) return;
    el.style.setProperty('font-size', '16px'); el.setAttribute('data-ff', '1'); FF.moved = true;
    var lh = parseFloat(cs.lineHeight); if (lh > 0 && lh < 20) el.style.setProperty('line-height', '20px');
  }
  function ffFix(root) { if (!root || root.nodeType !== 1) return; ffOne(root); var all = root.getElementsByTagName('*'); for (var i = 0; i < all.length; i++) ffOne(all[i]); }
  function ffFlush() { FF.raf = 0; var q = FF.q, t0 = performance.now(), n = 0; FF.q = []; if (FF.on) for (var i = 0; i < q.length; i++) if (q[i].isConnected && !(i && q[i] === q[i - 1])) { ffFix(q[i]); n++; } FF.cost = { ms: +(performance.now() - t0).toFixed(2), roots: n }; ffAfter(); }
  function ffSnapLog() { var log = $('log'); if (!log || !logStick) return; var top = logSnapTop(log); progScrollUntil = Date.now() + 80; logTarget = -1; log.scrollTop = top; logLastY = log.scrollTop; }
  function ffAfter() { if (!FF.moved) return; FF.moved = false; try { ffSnapLog(); requestAnimationFrame(function () { try { ffSnapLog(); } catch (e) {} }); } catch (e) { /* 부팅 중: 로그가 아직 없다 */ } }   /* 바로 놓고 (부드러운 스크롤이 크기 바뀜과 엉키지 않게) 다음 프레임에 한 번 더 */   /* 크기가 바뀌면 오늘의 산책 로그의 맨 위 행 맞춤을 다시 (붙여 둔 채일 때만 — scrollLog 가 본다) */
  function ffSync() {
    var on = document.documentElement.getAttribute('data-font') === 'system';
    if (on === FF.on) return; FF.on = on;
    if (on) {
      ffFix(document.body);
      FF.mo = FF.mo || new MutationObserver(function (ms) { ms.forEach(function (m) { for (var i = 0; i < m.addedNodes.length; i++) { var n = m.addedNodes[i]; FF.q.push(n.nodeType === 1 ? n : m.target); } }); if (!FF.raf) FF.raf = requestAnimationFrame(ffFlush); });   /* 한 프레임에 한 번 묶어서 (로그는 재기 직전에 logSnapTop 이 먼저 적용한다) */
      FF.mo.observe(document.body, { childList: true, subtree: true });
    } else {
      if (FF.mo) FF.mo.disconnect();
      Array.prototype.forEach.call(document.querySelectorAll('[data-ff]'), function (el) { el.style.removeProperty('font-size'); el.style.removeProperty('line-height'); el.removeAttribute('data-ff'); FF.moved = true; });
    }
    ffAfter();
  }
  if (window.MutationObserver && document.body) { new MutationObserver(ffSync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-font'] }); ffSync(); }
  /* 11-24 (스모크 U · 320px · 기본 글꼴): 맞춘 뒤에 로그 상자 크기가 바뀌면 (시트 머리 · 글꼴이 늦게 들어오거나 바뀜) 5 px 모자란 자리에 멈춰 위 행이 반쯤 잘렸다
     → 맨 아래를 따라가는 동안 (logStick) 로그 상자 크기가 바뀌거나 글꼴이 다 들어오면 다음 프레임에 다시 맞춘다. 손으로 굴려 읽는 중이면 건드리지 않는다 */
  (function () {
    var log = $('log'); if (!log) return;
    var pend = 0, again = function () { pend = 0; try { if (logStick && Date.now() >= progScrollUntil) ffSnapLog(); } catch (e) { /* 부팅 중: 로그가 아직 비었다 */ } };
    var soon = function () { if (!pend) pend = requestAnimationFrame(again); };
    if (window.ResizeObserver) new ResizeObserver(soon).observe(log);
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', soon);
  })();
  /* 11-24 폰 (꼬리표를 바 아래에 매다는 폭): 'D+N' 은 '데모' 꼬리표의 실제 오른쪽 끝에서 4 px — 글자 크기가 배율마다 달라 (16 · 18 · 20.6 px) 고정 자리는 겹치거나 벌어졌다 */
  function placeDayN() {
    var el = $('day-n'), tg = $('brain-tag'); if (!el || !tg) return;
    if (getComputedStyle(el).position !== 'absolute' || tg.hidden || getComputedStyle(tg).position !== 'absolute') { el.style.removeProperty('left'); return; }
    el.style.left = (tg.offsetLeft + tg.offsetWidth + 4) + 'px';
  }
  if (window.ResizeObserver) { var dnRO = new ResizeObserver(function () { placeDayN(); }); ['brain-tag', 'day-n'].forEach(function (id) { var e = $(id); if (e) dnRO.observe(e); }); }
  window.addEventListener('resize', function () { placeDayN(); });
  function dayCount() { return isObj(S.user) && Array.isArray(S.user.days) ? S.user.days.length : 0; }
  function renderDayN() {
    var el = $('day-n'), n = dayCount(); if (!el) return;
    el.hidden = n < 1; el.textContent = n < 1 ? '' : 'D+' + n;
    if (n < 1) el.removeAttribute('aria-label'); else el.setAttribute('aria-label', '들어온 지 ' + n + '일째');
    placeDayN();
  }
  /* ── 11-28 다섯째 바퀴 UI (주인 11-24: "글이랑 그림이 빼곡하고 ui 가 피곤한 게 최대 단점") — wip/round7/r5/ui/P0.md 갈래 U.
     더하지 않는다, 빼고 합친다: 장소 따라 윗줄 · 판이 뜨면 큰 단추가 물러남 · 스스로 뜨는 알림의 문 하나 · 알림 길이 ── */
  /* P0-1 장소 따라 윗줄: html[data-zone] = attic (다락) · home (놀이방 · 위층) · yard (집 마당 · 마당 길) · out (마을 · 광장 · 바닷가) · in (가게 · 카페 · 공연장 · 집 안 방)
     · away (문어를 배웅하는 바깥 화면). css 가 다락 밖에서 망치를 (맨 왼쪽이라 옆 아이콘 자리가 안 튄다), out · in 에서 등불 칸을 뺀다. index.html 의 <html> 이 attic 으로 시작 (첫 syncRoomUI 전 깜빡임 없음).
     12-01 (주인): 집 밖 (out · in) 에선 큰 주황 단추 대신 글 없는 작은 문어 얼굴 종이 단추 — 같은 #btn-go 를 css 로 줄인다 (누름 · 상태 글 · 판이 뜨면 물러남 그대로, 글은 낭독기 이름으로).
     마당 장면은 한 장이라 캐릭터가 마을 쪽으로 걸어가면 (scene.area) 바뀐다 — 마당 장면에 있는 동안만 0.3 s 마다 본다 */
  var ZONE = { iv: 0, face: '' };
  function zoneOf(v) {
    if (v === 'inside' || roomNow() === 'inside') return 'in';
    if (v === 'yard') { var ar = null; try { ar = scene && typeof scene.area === 'function' ? scene.area() : null; } catch (e) { ar = null; } return ar === 'village' || ar === 'plaza' || ar === 'beach' ? 'out' : 'yard'; }
    return v === 'play' || v === 'loft' ? 'home' : v === 'exterior' ? 'away' : 'attic';
  }
  function zoneSync(v) {
    v = v || sceneView();
    var z = zoneOf(v), root = document.documentElement;
    if (root.getAttribute('data-zone') !== z) { root.setAttribute('data-zone', z); if (z === 'out' || z === 'in') goFace(); }
    if (v === 'yard' && !ZONE.iv) ZONE.iv = setInterval(function () { if (sceneView() !== 'yard') { clearInterval(ZONE.iv); ZONE.iv = 0; } zoneSync(); }, 300);
  }
  function goFace(force) {   /* 작은 단추의 얼굴: 문어 평소 얼굴 (장면의 초상 — 지금 몸 색, 바탕 없음). 몸 색이 바뀌면 다시 (refreshPortraits) */
    var go = $('btn-go'); if (!go || !scene || typeof scene.portraitURL !== 'function') return;
    var u = ''; try { u = scene.portraitURL('idle', { bg: 'transparent' }); } catch (e) { u = ''; }
    if (u && (force || u !== ZONE.face)) { ZONE.face = u; go.style.setProperty('--go-face', 'url("' + u + '")'); }
  }
  /* P0-2 판이 뜨면 큰 단추가 물러남: 가게 카드 · 계산대 목록 (#shop-card) · 카페 카드 · 콘테스트 카드 · 쇼 띠 · 마을 문어 대사창이 떠 있는 동안 html.card-up — #btn-go 는 visibility: hidden
     (판이 닫히면 포커스 차례에 그대로 돌아온다). 카드가 조개 수를 보이면 (.ls-purse · .cafe-purse) html.card-purse — 윗줄 조개 꼬리표도 그동안 숨는다.
     travel-picking 과 같은 꼴 (:has 아님): 카드가 붙고 떨어지는 곳을 지켜보다 (MutationObserver) 한 번에 고친다. 자리 함수들은 goRect() 로 잰다 — 숨은 큰 단추는 비키지 않는다 */
  var CARDUP = { on: false, purse: false, q: false, mo: null, ct: null };
  function cardOn(el) { return !!(el && !el.hidden && el.isConnected); }
  function cardUpSync() {
    CARDUP.q = false;
    var root = document.documentElement, sc = $('shop-card'), cc = $('cafe-card'), ct = $('ct-world');
    if (CARDUP.mo && ct && CARDUP.ct !== ct) { CARDUP.ct = ct; CARDUP.mo.observe(ct, { childList: true }); }   /* 콘테스트 판은 처음 쓸 때 장면에 붙는다 */
    var on = cardOn(sc) || cardOn(cc) || cardOn($('npc-box')) || !!(ct && ct.querySelector('.ct-wcard, .ct-whud'));
    var purse = on && ((cardOn(sc) && !!sc.querySelector('.ls-purse')) || (cardOn(cc) && !!cc.querySelector('.cafe-purse')));
    if (on !== CARDUP.on) { CARDUP.on = on; root.classList.toggle('card-up', on); }
    if (purse !== CARDUP.purse) { CARDUP.purse = purse; root.classList.toggle('card-purse', purse); }
    return on;
  }
  function cardUpSoon() { if (CARDUP.q) return; CARDUP.q = true; Promise.resolve().then(cardUpSync); }
  function cardUpWatch() {
    if (CARDUP.mo || typeof MutationObserver !== 'function') return;
    var mo = CARDUP.mo = new MutationObserver(cardUpSoon), sc = $('scene'), cc = $('cafe-card'), nb = $('npc-box');
    if (sc) mo.observe(sc, { childList: true });   /* #shop-card · #ct-world 는 장면에 붙었다 떨어진다 */
    if (cc) mo.observe(cc, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true });   /* 칠판 (조개 주머니 있음) ↔ 도장 카드 */
    if (nb) mo.observe(nb, { attributes: true, attributeFilter: ['hidden'] });
    cardUpSync();
  }
  function goRect() {   /* 카드 · 대사창이 비킬 큰 단추 상자 — 숨어 있으면 (판이 뜬 동안 · 산책 고르는 동안) null */
    cardUpSync();
    var go = $('btn-go'); if (!go || !go.offsetParent) return null;
    return getComputedStyle(go).visibility === 'hidden' ? null : go.getBoundingClientRect();
  }
  /* P0-3 · 스스로 뜨는 것의 문 하나 (반박 4절): 새 줄 알림 (rowToast) · 산책의 귀가 요약 한 장 (walkNotice — 12-01 부터 귀가 · 방 줄 · 새 포스터 · 쪽지를 합친 것) 은 announce(kind, node) 를 지난다.
     한 번에 하나 · 사이 4 s — 그 안에 온 같거나 낮은 것은 버린다 (기록 · #say-live 엔 남는다). 높은 것은 낮은 것을 밀어낸다.
     차례: answer 3 = 누가 골랐나 꼬리 (.lby) 가 든 줄 (미용실 결과 · 식탁) > state 2 = 상태가 바뀐 것 (귀가 · 새 포스터 · 방 · 선물 · 옷장 · 몸 색) > story 1 = 그 밖 (출발 · 집 · 물음 · 대답 …).
     열린 창 (모달) 이 있으면 띄우지 않는다 — 줄은 점 + 창을 닫을 때 낭독기 한 줄 ('뚜루가 돌아왔어.' 꼴), 귀가 요약은 창을 닫을 때로 미룬다 (#say-live 는 모달이 열린 동안 inert).
     플레이어가 방금 누른 것의 대답 (복사 · 저장 · '조개가 모자라' · '오늘은 이미 물어봤어' — toast() 를 바로 부른 것) 은 이 문을 지나지 않는다: 지금처럼 바로, 열린 창 안에 */
  var ANN = { on: false, at: -1e9, until: -1e9, rank: 0, gap: 4000, held: null, ht: 0, miss: null, home: false, n: 0, walk: false, walkOff: -1e9 };   /* walk = 지금 떠 있는 것이 귀가 요약 한 장 · walkOff = 그것이 걷힌 때 (12-09 점검 C2 — 쪽지와 같이 뜨지 않게) */
  var ANN_RANK = { answer: 3, state: 2, story: 1 };
  var ANN_STATE = ['귀가', '방', '선물', '옷장', '몸 색'];
  var WALK_TALE = ['기웃', '기억', '포스터', '마무리', '…', '요약'];   /* P0-3 (나) 검은 목록: 산책 이야기 줄. 미용실 · 식탁 · 선물 · 방 줄은 여기 없다 — 그 꼬리 ('데모 규칙') 가 화면에 나오는 길이다 */
  function annMark(on) { if (ANN) { ANN.on = !!on; if (!on && ANN.walk) { ANN.walk = false; ANN.walkOff = performance.now(); } } }
  function rowLab(row) { var l = row && row.querySelector('.ltool'); return l ? l.textContent : ''; }
  function rowKind(row) { return row.querySelector('.lby') ? 'answer' : ANN_STATE.indexOf(rowLab(row)) >= 0 ? 'state' : 'story'; }
  function rowSay(row) {   /* 낭독기 한 줄 (노드): 남의 글 표시 (data-raw — 모델이 쓴 말 · 위키 제목) 는 그대로 옮긴다. 12-01: 평문으로 펴면 모델 말의 이모지가 표시 없이 #say-live 에 들어갔다 (스모크 U) */
    var txt = row.querySelector('.ltext'), out = document.createElement('span'), lab = rowLab(row);
    if (lab) out.appendChild(document.createTextNode(lab + ' · '));
    if (txt) rowLine(txt, out);
    [].forEach.call(out.childNodes, function (n) { if (n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/\s+/g, ' '); });
    return out;
  }
  function liveSet(v) {   /* #say-live 에 한 줄 — 글이면 그대로, 노드면 (data-raw 칸째) 복사해 넣는다 */
    var sl = $('say-live'); if (!sl || !v) return;
    if (typeof v === 'string') { sl.textContent = v; return; }
    sl.textContent = ''; sl.appendChild(v.cloneNode(true));
  }
  function annPlain(node) { var m = node && node.msg; return Array.isArray(m) ? m.map(function (x) { return typeof x === 'string' ? x : x && x.textContent || ''; }).join('') : String(m || ''); }
  function annSay(text) {   /* 낭독기 한 줄 — 창이 열린 동안엔 닫을 때 (annClosed) */
    if (!text) return;
    if (openDialog()) { ANN.miss = text; return; }
    liveSet(text);
  }
  function rowTale(row) {   /* 12-01: 산책을 공개하는 동안의 귀가 · 방 · 요약 줄도 — 귀가 요약 한 장 (walkNotice) 에 든다. 그 셋은 낭독기에도 요약 한 번만 (같은 말을 두 번 읽지 않게) */
    var lab = rowLab(row), sum = !!revealing && (lab === '귀가' || lab === '방' || lab === '요약');
    if (WALK_TALE.indexOf(lab) < 0 && !sum) return false;
    if (lab === '귀가' && annBlocks()) ANN.home = true;
    if (!sum) annSay(rowSay(row));
    return true;
  }
  /* 12-01 (주인): 산책 한 번의 알림은 둘 — 출발 + 귀가 요약 한 장 ('뚜루가 돌아왔어 · 등불 +1 · 포스터 1' — summaryText 를 그대로 쓴다). 집에 있던 차례는 '오늘 바뀐 것 · …' 그대로.
     한 산책에 한 번 (집 밖에서 귀가를 기다리게 되면 그때 — 다락에서 귀가 장면이 끝나도 다시 안 띄운다). 다른 탭의 기록이 된 산책은 알리지 않는다 */
  var walkTold = null;
  function walkSumText(trip) {
    var t = summaryText(trip), head = MEMO_STR.summaryHead || '오늘 바뀐 것';
    if (!trip || trip.kind !== 'out') return t;
    var rest = t.indexOf(head + ' · ') === 0 ? t.slice(head.length + 3) : '';
    return homeLine().replace(/\.$/, '') + (rest ? ' · ' + rest : '');
  }
  function walkNotice(trip) {
    if (!trip || trip === foreignTrip) return false;
    if (walkTold === trip.id) return true;
    var text = walkSumText(trip); if (!text) return false;
    walkTold = trip.id; announce('state', { msg: text, top: true, trip: trip.id }); return true;
  }
  function annBlocks() { var d = openDialog(); return !!d && d.id !== 'runner-dlg'; }   /* 열린 창 (모달). 달리기 창은 빼고 — 갈래 C: 문어 알림은 달리기 점수 띠 밑에 뜬다 (C-r5.md 3절 · tools/test-top-notice-live.js) */
  function announce(kind, node, again) {   /* again: 붙잡아 둔 것을 다시 (사이 4 s 는 이미 지났다) */
    var t = $('toast'), isRow = !!(node && node.nodeType === 1), r = ANN_RANK[kind] || 1;
    if (!t || (isRow && !node.querySelector('.ltext'))) return false;
    var line = isRow ? rowSay(node) : annPlain(node), must = !isRow || r >= 3;   /* 귀가 요약 · 누가 골랐나 꼬리 든 대답 줄 ('… 데모 규칙') 은 놓치지 않는다 — 막히면 하나만 붙잡아 두었다가 띄운다 */
    if (annBlocks()) {   /* (가) 창 안으로 올라가지 않는다 */
      if (must) annHold(kind, node);
      if (isRow && rowLab(node) === '귀가') ANN.home = true;
      ANN.miss = line; return false;
    }
    var now = performance.now(), wait = t.classList.contains('show') && !ANN.on;   /* 플레이어가 누른 것의 대답이 떠 있으면 밀어내지 않는다 */
    if (!wait && !again && now < ANN.until && r <= ANN.rank) wait = true;   /* 한 번에 하나 · 사이 4 s (긴 알림은 떠 있는 동안 내내) — 높은 것만 밀어낸다 */
    if (wait) { if (!isRow) annHold(kind, node); else annSay(line); return false; }
    ANN.at = now; ANN.rank = r; ANN.n++;
    var walk = !isRow && !!(node && node.trip); if (walk) noteYield();   /* 12-09 (점검 C2): 귀가 요약 한 장이 뜨면 떠 있던 '돌아왔어' 쪽지는 요약 뒤로 (자리를 재기 전에 걷는다 — 아니면 알림이 쪽지 밑에 놓였다가 0.25 초 뒤 위로 튄다) */
    if (isRow) rowShow(node); else toast(node.msg, node.raw, node.top);
    ANN.until = now + Math.max(ANN.gap, toastMs(t));
    annMark(true); ANN.walk = walk;
    return true;
  }
  function annHold(kind, node) {
    var h0 = ANN.held; if (!h0 || (ANN_RANK[kind] || 1) >= (ANN_RANK[h0.kind] || 1)) ANN.held = { kind: kind, node: node };
    clearTimeout(ANN.ht); ANN.ht = setTimeout(annFlush, Math.max(300, ANN.until - performance.now() + 50));
  }
  function annFlush() {   /* 붙잡아 둔 것: 창이 닫히고 · 떠 있던 알림이 사라진 뒤 */
    var h0 = ANN.held, t = $('toast'); if (!h0 || annBlocks()) return;
    if (t && t.classList.contains('show')) { clearTimeout(ANN.ht); ANN.ht = setTimeout(annFlush, 600); return; }
    ANN.held = null;
    var row = h0.node && h0.node.nodeType === 1;
    if (row ? !document.body.contains(h0.node) : !!(h0.node.trip && !S.trips.some(function (x) { return x.id === h0.node.trip; }))) return;   /* 그새 지워진 줄 · 바뀐 기록 (전체 초기화 · 불러오기) 의 요약은 버린다 */
    announce(h0.kind, h0.node, true);
  }
  function annGone() { annMark(false); if (ANN && ANN.held) { clearTimeout(ANN.ht); ANN.ht = setTimeout(annFlush, 350); } setTimeout(noteAgain, walkFade() + 20); }   /* 알림이 사라질 때 (스스로 뜬 것 표시도 같이 내린다) */
  function annHide(t) {   /* 창이 열릴 때 떠 있던 스스로 뜬 알림은 걷는다 (창 안의 알림은 플레이어가 누른 것의 대답만 — 달리기 창은 빼고) */
    if (!ANN || !ANN.on || !t.classList.contains('show') || !annBlocks()) return false;
    clearTimeout(toastTimer); t.classList.remove('show'); toastRow = false; toastTopOff(t); annMark(false); return true;
  }
  function annClosed() {   /* 창이 닫힌 뒤: 붙잡아 둔 것 (귀가 요약 · 대답 줄) 은 문으로 — 그 글이 낭독기에 읽힌다 · 없으면 그 사이 못 읽힌 것 낭독기 한 줄 ('뚜루가 돌아왔어.' 꼴) */
    if (annBlocks()) return;
    var line = ANN.home ? homeLine() : ANN.miss;
    ANN.home = false; ANN.miss = null;
    if (ANN.held) annFlush(); else if (line) liveSet(line);
    noteAgain();   /* 12-09 (점검 C2 검토): 창이 열린 동안 미룬 '돌아왔어' 쪽지 (붙잡아 둔 귀가 요약이 방금 떴으면 noteBack 이 또 미룬다) */
  }
  /* 알림 길이: 13자까지 2.5 s, 넘으면 1 s + 글자 수 / 9 s (선물 대답 40자가 2.5 s 에 사라지고 정직 꼬리가 맨 끝이던 것). 낭독기 전용 글 (sr-only) 은 세지 않는다 */
  function toastMs(t) {
    var s = '', w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { var p = w.currentNode.parentNode; if (p && p.closest && p.closest('.sr-only')) continue; s += w.currentNode.nodeValue; }
    var n = Array.from(s.replace(/\s+/g, ' ').trim()).length;
    return n <= 13 ? 2500 : Math.round(1000 + n * 1000 / 9);
  }
  cardUpWatch();   /* 장면 · 카페 카드 · 대사창 자리는 index.html 에 이미 있다 (가게 카드 · 콘테스트 판은 붙을 때 본다) */


  /* [7-T] 요리 → 식탁 잇기 · 레시피 */
  var RECR = window.RECIPES || null;
  var cookServed = null;       /* 부엌이 보낸 끝 단추 { id, mode: 'call' | 'table' } — 덮개가 닫힐 때 한 번 쓰고 비운다 */
  function cookRecipeOK(r) { return typeof r === 'string' && /^[a-z][a-z0-9]{0,15}$/.test(r); }
  /* ── 레시피 (js/recipes.js · S.user.recipes): 처음부터 셋, 카페에서 같은 것을 세 번 먹으면 선물 (갈래 C 가 recipeEat 을 부른다), 이번 판 전에 부엌 수첩에 줄이 있던 사람은 과일 꼬치도.
     부엌 수첩 (ppolppol_cook_v0) 은 읽기만 한다. 옛 줄을 한 번 보면 recipes.kkochi2.old 로 적어 둔다 (수첩은 300 줄만 남는다 — 나중에 밀려나도 만들던 요리를 잃지 않게) ── */
  function recipesRead() { var u = S.user; return RECR ? RECR.normalize(isObj(u) ? u.recipes : null) : {}; }
  function cookBookOld() { try { return !!RECR && RECR.hadNotebook(JSON.parse(localStorage.getItem('ppolppol_cook_v0') || 'null')); } catch (e) { return false; } }
  function recipesUnlocked() {
    if (!RECR) return ['jeon2', 'gyeran', 'jumeokbap2'];
    var st = recipesRead(), old = !!(st.kkochi2 && st.kkochi2.old === true);
    if (!old && cookBookOld()) {
      old = true;
      try { if (!st.kkochi2) st.kkochi2 = { n: 0, got: null }; st.kkochi2.old = true; userState().recipes = st; save(); } catch (e) { console.warn('[app] recipes', e); }
    }
    return RECR.unlocked(st, old);
  }
  function recipeEat(id) {   /* 카페에서 한 번 먹음 → { n, gift } (gift 는 그 레시피가 잠겨 있다가 세 번째에 딱 한 번) */
    if (!RECR) return { n: 0, gift: false };
    recipesUnlocked();   /* 옛 수첩 표시를 먼저 (이미 만들던 요리를 선물로 다시 주지 않는다) */
    var r = RECR.eat(recipesRead(), String(id), todayKey());
    if (r.n > 0) { userState().recipes = r.state; save(); }
    return { n: r.n, gift: r.gift };
  }
  function recipesAdopt(mineS, R) {   /* adoptRemote: 이 탭 것과 받은 것을 합친다 (큰 수 · 이른 선물 날). 받은 쪽이 모자랐으면 다음 틱에 저장 */
    if (!RECR || !isObj(R)) return;
    var a = isObj(mineS) && isObj(mineS.user) ? mineS.user.recipes : null, b = isObj(R.user) ? R.user.recipes : null;
    if (!isObj(a)) return;
    var m = RECR.merge(a, b);
    if (RECR.same(m, b)) return;
    if (!isObj(R.user)) R.user = {};
    R.user.recipes = m;
    setTimeout(function () { try { save(); } catch (e) { console.warn('[app] recipes save', e); } }, 0);
  }
  /* ── 부엌에 주는 사정 (계약 C2 ctx): canCall = 지금 부르기 칩을 누르면 문어가 오나 (칩과 같은 조건 — 요리 · 앉기만 빼고). 열 때와 result 마다 다시 답한다.
     부엌이 보는 것은 그때의 값일 뿐이라, 끝 단추를 누른 뒤엔 mealCall 이 저장소부터 다시 본다 ── */
  function mealCanCallNow() {
    if (!MEALR || mealBusy() || !inPlay() || roomJob || furnMode) return false;
    if (!mealApi('playerSitTable') || !mealApi('octToTable') || !mealApi('octCanCome')) return false;
    var o = mealOct(); if (o.away || o.asleep || o.busy) return false;
    try { return !!scene.octCanCome(); } catch (e) { return false; }
  }
  function cookCtx() { return { canCall: mealCanCallNow(), unlocked: recipesUnlocked() }; }
  function cookCtxSend() {
    if (!cookFrame || !cookReady) return;
    try { cookFrame.contentWindow.postMessage({ ppolCook: 'ctx', canCall: mealCanCallNow() }, '*'); } catch (e) { /* 닫힌 부엌 */ }
  }
  function cookServeMsg(d) { if (typeof d.id === 'string' && (d.mode === 'call' || d.mode === 'table')) cookServed = { id: d.id, mode: d.mode }; }
  /* ── 들고 가기 (주인 11-21: "요리 → 식탁 → 먹기가 이어지게"): 부엌이 닫히면 내 캐릭터가 조리대 앞에서 요리를 들고 식탁까지 걸어가 내려놓는다.
     'call' 이면 앉고, 이미 있는 부르기 길 (mealCall — 저장소 다시 읽기 · 대답 저장 · 누가 정했나) 로 이어진다. 'table' 이면 식탁 옆에 선다.
     요리는 result 때 이미 저장됐다 (S.user.table) — 걸음은 보여 주기일 뿐이다. 무엇이 끊든 (스틱 · 방 옮김 · 초대 · 숨은 탭 · 장면 거절 · 30 s) 끝 상태로: 요리는 식탁에, 부르지 않는다.
     모션 줄이기 = 걸음 없이 바로 그 끝 ('call' 이면 앉아서 부른다). 2D · 들고 가기를 모르는 장면 = 예전처럼 식탁에 나타난다. 그동안 mealBusy() 가 조리대 · 오락기 · 식탁 단추를 막는다 ── */
  function mealServeOnClose() {
    var sv = cookServed; cookServed = null;
    if (!sv) return false;
    var t = mealTable(); if (!t || t.id !== sv.id) return false;   /* 그새 다른 요리 · 다른 탭이 먹음 → 예전 길 */
    mealAppear = false;
    if (!mealServe(t, sv.mode)) { if (inPlay()) mealTableSync(true); }
    mealUI(); updateSceneDesc();
    return true;
  }
  function mealServe(t, mode) {
    if (!MEALR || mealRun || !inPlay() || roomJob || furnMode || document.hidden || !mealApi('playerCarryDish')) return false;   /* 11-24 (검토): 산책 중에도 들고 간다 (부르기는 mealCall 이 문어 사정을 본다) */
    var my = mealRun = mealNewRun('serving', t.id, null, false), p;
    my.mode = mode;
    try { p = Promise.resolve(scene.playerCarryDish({ id: t.id, recipe: t.recipe, look: t.look, seed: t.seed, pic: MEALR.pic(t.recipe, t.look) }, { sit: mode === 'call', instant: reduced() })); }
    catch (e) { console.warn('[app] playerCarryDish', e); p = Promise.resolve('no'); }
    Promise.race([p, mealWait(my, 30000 * speed()).then(function () { return 'late'; })])   /* 느린 기기에서도 걸음이 끝날 만큼 (보통 2.3 s) */.then(function (r) {
      if (mealRun !== my) return;   /* 지킴이가 이미 접었다 (mealServeCut) */
      if (r === 'late') { mealServeCut(my); return; }
      if (r === 'no') mealTableSync(true); else mealDishKey = t.id;   /* 장면이 거절 = 아무것도 안 했다 → 예전처럼 나타난다 */
      mealEnd(my);
      if (r === 'seated' && mode === 'call') mealCall(null, false);   /* 못 오는 사정이면 아무 일도 없다 (칩은 예전 규칙대로) */
    }, function (e) { console.warn('[app] serve', e); mealServeCut(my); });
    return true;
  }
  function mealServeCut(my) {
    if (!my || mealRun !== my) return false;
    if (mealApi('playerCarryCut')) { try { scene.playerCarryCut(); } catch (e) { console.warn('[app] playerCarryCut', e); } }
    var i = mealInfo(), t = mealTable();
    if (i && i.dish && t && i.dish.id === t.id) mealDishKey = t.id;   /* 장면이 이미 식탁에 놓았다 */
    mealEnd(my);
    return true;
  }
  function cookServeTest(mode) {   /* 시험 · 도구: 부엌의 끝 단추처럼 — 기다리는 요리를 들고 간다 (부엌이 열려 있으면 닫는다) */
    var t = mealTable(); if (!t || (mode !== 'call' && mode !== 'table')) return false;
    cookServed = { id: t.id, mode: mode };
    var ov = $('cook-overlay');
    if (ov && ov.open) { ov.close(); return true; }
    return mealServeOnClose();
  }
  /* ── 먹는 동안의 큰 그림 (#meal-close): 부엌의 다 된 요리 그림 (COOK_SPR 'dish.…' 80×56) 을 종이 칸에 — 한 칸 = floor(2·dpr) 기기 px, 글자 없음.
     장면 위쪽 가운데 (식탁의 두 캐릭터를 가리지 않게 — 문어 머리 위 칩 자리보다 위) · 한 입마다 그림의 한쪽이 베어 물린 꼴로 사라진다 (나 = 오른쪽부터 · 문어 = 왼쪽부터).
     그림이 없으면 (옛 요리 · 그림 파일 없음) 칸도 없다 ── */
  var mealClose = null;   /* { dish, spr, eaten: [0..3], line } */
  function mealCloseSprite(t) {
    var CS = window.COOK_SPR, pic = MEALR && t ? MEALR.pic(t.recipe, t.look) : null;
    if (!pic || !CS || typeof CS.get !== 'function') return null;
    try { var s = CS.get('dish.' + pic.id, pic.frame); return s && s.w > 0 && s.h > 0 && s.d && s.d.length >= s.w * s.h * 4 ? s : null; } catch (e) { return null; }
  }
  function mealCloseOpen(my, e) {
    var el = $('meal-close'); if (!el || sceneMode !== '3d' || !inPlay()) return;
    var spr = mealCloseSprite({ recipe: e.recipe, look: my.look }); if (!spr) return;
    var pc = MEALR.pic(e.recipe, my.look); mealClose = { dish: my.dish, spr: spr, eaten: [], line: MEALR.biteLine(spr), pic: pc ? pc.id : null };
    mealCloseDraw(); el.hidden = false;
    noteTopPlace(); toastRefit();   /* [7-C] 11-24: 그림이 뜨는 순간 '돌아왔어' 쪽지 · 위 알림을 그 밑으로 (0.25 초 틱을 기다리지 않게) */
  }
  function mealCloseBite(my, i, who, red) {
    var c = mealClose; if (!c || c.dish !== my.dish) return;
    setTimeout(function () {
      if (mealClose !== c) return;
      var free = [0, 1, 2, 3].filter(function (q) { return c.eaten.indexOf(q) < 0; }); if (!free.length) return;
      c.eaten.push(who === 'oct' ? free[0] : free[free.length - 1]);
      mealCloseDraw();
    }, (red ? 0 : 170) * speed());   /* 장면의 한입 칸 (2/12 s) 과 같이 */
  }
  function mealCloseHide() { mealClose = null; var el = $('meal-close'), was = !!el && !el.hidden; if (el) el.hidden = true; if (was) { noteTopPlace(); toastRefit(); } }   /* [7-C] 그림이 걷히면 쪽지 · 위 알림은 바로 제자리로 */
  function mealCloseDraw() {
    var c = mealClose, el = $('meal-close'), cv = el && el.querySelector('canvas'), sc = $('scene'); if (!c || !cv || !sc) return;
    var dpr = window.devicePixelRatio || 1, n = Math.max(1, Math.floor(2 * dpr + 1e-6)), s = c.spr, w = s.w, hh = s.h;
    var r0 = sc.getBoundingClientRect(), lo = 8, tb = $('btn-table'), lim = sc.clientHeight;
    if (layoutOne()) { var st = $('status'); if (st && !st.hidden) lo = Math.max(lo, Math.ceil(st.getBoundingClientRect().bottom - r0.top) + 6); }
    if (tb && !tb.hidden) { var tr = tb.getBoundingClientRect(); if (tr.height > 0) lim = tr.top - r0.top - 8; }   /* 식탁 자리 (두 캐릭터) 위 8 px 까지만 */
    while (n > 1 && ((w * n / dpr + 24) > sc.clientWidth - 16 || lo + (hh + 8) * n / dpr > lim || (w + 8) * n / dpr > sc.clientWidth * 0.5)) n--;   /* 작은 화면: 한 칸씩 줄인다 (늘 정수 기기 px) — 위쪽 조개 칸과도 안 닿게 폭은 장면의 반까지 */
    var CSe = window.COOK_SPR, emp = null; try { emp = c.pic && CSe && CSe.get('empty.' + c.pic, 0); } catch (x) { emp = null; }   /* 갈래 A 의 '다 먹은 그릇' 그림이 있으면 그 위에서 한 입씩 */
    var img = (MEALR.biteFood ? MEALR.biteFood(s, c.eaten, c.pic, 2, emp) : MEALR.biteMask(s, c.eaten, c.line, 2)); if (!img) return;   /* 11-22: 음식만 줄인다 */
    if (cv.width !== w * n || cv.height !== hh * n) { cv.width = w * n; cv.height = hh * n; }
    var g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
    /* 11-21 (UI 2차 · 규칙 3): 빈 종이 칸이 아니라 식탁 위 — 그릇 줄 아래로 나무 상판 (밝은 앞 모서리 한 줄 · 나뭇결 두 줄) 과 그릇 밑 그림자 */
    var ty = Math.max(0, Math.min(hh - 6, c.line - 6)), cx0 = w >> 1, shY = Math.min(hh - 2, c.line + 9);
    function band(y0, y1, col) { g.fillStyle = col; g.fillRect(0, y0 * n, w * n, (y1 - y0) * n); }
    band(ty, hh, '#a05b53'); band(ty, ty + 1, '#c09473'); band(ty + 1, ty + 2, '#ad7757'); band(hh - 2, hh, '#7a4841');
    g.fillStyle = '#8a4f4b'; [[6, ty + 7, 22], [44, ty + 11, 26], [16, hh - 6, 30]].forEach(function (q) { if (q[1] < hh - 2) g.fillRect(q[0] * n, q[1] * n, q[2] * n, n); });
    g.fillStyle = '#7a4841'; for (var sy = -3; sy <= 3; sy++) { var sw = Math.round(30 * Math.sqrt(1 - sy * sy / 16)); if (shY + sy > ty + 2 && shY + sy < hh - 2) g.fillRect((cx0 - sw) * n, (shY + sy) * n, sw * 2 * n, n); }
    for (var y = 0; y < hh; y++) for (var x = 0; x < w; x++) {
      var k = (y * w + x) * 4; if (img[k + 3] < 128) continue;
      g.fillStyle = 'rgb(' + img[k] + ',' + img[k + 1] + ',' + img[k + 2] + ')'; g.fillRect(x * n, y * n, n, n);
    }
    var b = n / dpr, pad = 4 * b, cw = w * n / dpr, ch = hh * n / dpr, bw = cw + 2 * pad, ox = r0.left + sc.clientLeft, oy = r0.top + sc.clientTop;
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    el.style.setProperty('--mc-b', b + 'px'); el.style.setProperty('--mc-p', pad + 'px');
    el.style.left = (devPx(ox + (sc.clientWidth - bw) / 2, dpr) - ox) + 'px'; el.style.top = (devPx(oy + lo, dpr) - oy) + 'px';
  }


  /* [7-P] 내 캐릭터 · 뛰기 */
  /* 11-21 옷장 목록 (가게 · 콘테스트 갈래와의 약속 C4): 물건의 tags · shop 은 장면 목록 (SCENE3D.PLAYER_PARTS) 이 주인.
     가진 것 = shop 이 없는 물건 전부 (이번 판 전부터 있던 것 포함) + S.user.owned['갈래:id'] (산 날). 적는 곳은 ownItem 하나. 입고 있는가와는 따로다 (옛 빌드 탭이 모습을 기본으로 되돌려도 가진 것은 남는다) */
  var WARD_CATS = [['hair', '머리', 'hair'], ['outfit', '옷', 'body'], ['shoes', '신발', 'feet'], ['acc', '장식', 'head']];
  var LOOK_FRAME = { 'acc:scarf': 'body', 'acc:bag': 'body', 'acc:emperor_cape': 'body' };   /* 몸에 걸치는 장식은 몸 구도로 찍는다 */
  var HAIR_FAMILY = { blonde: 'c-yellow', brown: 'c-brown', ink: 'c-black', silver: 'c-white', pink: 'c-pink', lime: 'c-green', scarlet: 'c-red', tangerine: 'c-orange', sky: 'c-blue', violet: 'c-purple', pine: 'c-green', plum: 'c-red' };
  function hairFamily(id) {   /* 머리 색의 색 갈래: 장면 목록의 꼬리표 (c-…) 가 주인 · 2D 목록엔 꼬리표가 없어 위 표로 */
    var x = partOf('hairColor', id), t = x && Array.isArray(x.tags) ? x.tags.filter(function (q) { return q.indexOf('c-') === 0; })[0] : null;
    return t || HAIR_FAMILY[id] || null;
  }
  function partOf(cat, id) { var l = playerParts()[cat] || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function ownedMap() { return isObj(S.user) && isObj(S.user.owned) ? S.user.owned : {}; }
  function isOwned(cat, id) { var x = partOf(cat, id); if (!x) return false; if (x.award) return !!ownedMap()[cat + ':' + id]; return !isObj(x.shop) || !!ownedMap()[cat + ':' + id]; }   /* 11-24: 상 (award) 은 받아야 가진다 — 가게 값이 없어도 */
  /* 11-24 (주인: "황제 망토 같은 경우에는 문어가 안 입어도 캐릭터 옷장에는 넣어줘서 캐릭터는 입을 수 있게 해줘"): 다락방 달리기 주간 상 (종이 왕관 · 황제 망토) 을
     받았으면 내 옷장에도 하나 — 문어가 쓰든 안 쓰든 (문어의 답이 내가 입어 볼 길을 막지 않게). 받은 날 = 옷장에 들어온 날. 새로 넣었으면 그 물건 이름들 */
  function awardWardrobe() {
    var aw = giftAwards(), got = [];
    Object.keys(aw).forEach(function (id) {
      if (!aw[id]) return; var x = partOf('acc', id); if (!x || !x.award || ownedMap()['acc:' + id]) return;
      var u = userState(); if (!isObj(u.owned)) u.owned = {};
      u.owned['acc:' + id] = todayKey(); got.push(x.name);
    });
    if (got.length) { save(); var d = $('look-sheet'); if (d && d.open) lookRenderItems(); }
    return got;
  }
  function ownItem(cat, id) {   /* 가게가 값을 받은 뒤 부른다 → 가졌으면 true (모르는 물건 false). 이미 가진 것 · 파는 물건이 아닌 것은 그대로 true */
    var x = partOf(cat, id); if (!x) return false;
    if (isOwned(cat, id)) return true;
    var u = userState(); if (!isObj(u.owned)) u.owned = {};
    u.owned[cat + ':' + id] = todayKey(); save();
    var d = $('look-sheet'); if (d && d.open) lookRenderItems();
    return true;
  }
  function ownedMerge(A, R) {   /* 두 탭 (같은 문어) 의 가진 것 합치기: A 에만 있는 열쇠를 R 에 더한다. 모르는 열쇠도 그대로 둔다 */
    var a = isObj(A.user) && isObj(A.user.owned) ? A.user.owned : null; if (!a) return R;
    if (!isObj(R.user)) R.user = {}; if (!isObj(R.user.owned)) R.user.owned = {};
    var added = false;
    Object.keys(a).forEach(function (k) { if (!R.user.owned[k]) { R.user.owned[k] = a[k]; added = true; } });
    if (added) setTimeout(function () { save(); }, 0);   /* 합친 것을 바로 적어 둔다 (검증 11-21: 다음 저장 전에 탭이 죽으면 산 옷이 빠진 기록만 남았다) */
    return R;
  }
  function itemTagsNow(cat, x) {   /* 11-24 (검토): 꼬리표의 색 갈래는 지금 모습에서 그려지는 색 (밤갈색 머리의 베레모 = 초록) — 장면이 없으면 (2D) 목록 그대로 */
    try { if (sceneMode === '3d' && scene && typeof scene.itemTags === 'function') { var t = scene.itemTags(cat, x.id, S.settings.player); if (Array.isArray(t)) return t; } } catch (e) { console.warn('[app] itemTags', e); }
    return Array.isArray(x.tags) ? x.tags.slice() : [];
  }
  function wardItem(cat, x) { return { id: x.id, name: x.name, tags: itemTagsNow(cat, x), shop: isObj(x.shop) ? { price: x.shop.price | 0 } : null, award: !!x.award, owned: isOwned(cat, x.id), worn: S.settings.player[cat] === x.id }; }
  function wardrobe() { var P = playerParts(); return { cats: WARD_CATS.map(function (k) { return { key: k[0], name: k[1], items: P[k[0]].map(function (x) { return wardItem(k[0], x); }) }; }) }; }
  function wearing() {   /* 지금 입은 것 [{ cat, id, name, tags }] (머리 · 옷 · 신발 · 장식). 물들인 물건은 색 낱말이 물든 색으로, 머리는 머리 색의 낱말이 붙는다 */
    var c = S.settings.player, dy = isObj(S.user) && isObj(S.user.dyed) ? S.user.dyed : {};
    return WARD_CATS.map(function (k) {
      var cat = k[0], x = partOf(cat, c[cat]); if (!x) return null;
      var tags = itemTagsNow(cat, x), hex = isObj(dy[cat]) ? dy[cat][x.id] : null, fam = null;
      if (typeof hex === 'string') DYES.forEach(function (d) { if (d[2] === hex.toLowerCase()) fam = 'c-' + d[0]; });
      if (cat === 'hair') fam = hairFamily(c.hairColor);
      if (fam) tags = tags.filter(function (t) { return t.indexOf('c-') !== 0; }).concat([fam]);
      return { cat: cat, id: x.id, name: x.name, tags: tags };
    }).filter(Boolean);
  }
  /* 11-21 C11 입어 보기 (가게 갈래): 내 캐릭터가 바로 입고 걸어 다니지만 아무것도 저장하지 않는다 (S.settings.player 그대로). 방을 나오면 (ppol:room 이 null) 다 벗는다 — 산 것은 wear 로 저장된 뒤라 남는다.
     tryOn(cat, id) → true | false (모르는 물건 · 2D 도 저장 없이 true) · tryOff(cat) (없으면 전부) · trying() → { cat: id } · wear(cat, id) = 가진 것을 입고 저장 (입어 보기는 그 갈래에서 끝) */
  var TRY = TRY || {};   /* 부팅 중 (이 줄 전) 에 불려도 안전하게 — 위의 쓰는 곳은 TRY 가 없으면 건너뛴다 */
  function lookNowWorn() { var c = Object.assign({}, S.settings.player); Object.keys(TRY || {}).forEach(function (k) { c[k] = TRY[k]; }); return normalizePlayer(c); }
  function tryApply() { if (scene && typeof scene.setPlayer === 'function') { try { scene.setPlayer(lookNowWorn()); } catch (e) { console.warn('[app] tryOn', e); } } }
  function tryOn(cat, id) {
    if (!partOf(cat, id) || ['outfit', 'shoes', 'acc', 'hair', 'hairColor', 'bangs'].indexOf(cat) < 0) return false;   /* 11-28: 미용실 의자에서 머리 색 · 앞머리도 미리 */
    if (S.settings.player[cat] === id) { delete TRY[cat]; tryApply(); return true; }
    TRY[cat] = id; tryApply(); return true;
  }
  function tryOff(cat) { if (cat == null) TRY = {}; else delete TRY[cat]; tryApply(); return true; }
  function trying() { return Object.assign({}, TRY); }
  function wear(cat, id) { var ok = setPlayerPart(cat, id); if (ok) { delete TRY[cat]; tryApply(); } return ok; }
  document.addEventListener('ppol:room', function (e) { if (!(e && e.detail && e.detail.key) && Object.keys(TRY).length) tryOff(); });
  /* 11-28 마을 미용실 (주인 결정 '마을에 미용실, 조개로' · 가게 갈래와의 약속): 미용실 목록이 읽는 것과 값을 받은 뒤 부르는 것.
     salonCatalogue() → { styles: [{ id, name, price, owned }], colors: [{ id, name, hex, price, owned }] } — 목록 차례 그대로 (처음부터 가진 것이 앞). price = 조개 값 (처음부터 가진 것은 0).
     salonBuy(kind, id) → true | false: kind = 'hairColor' | 'hair'. '가짐' 에만 적는다 (S.user.owned['갈래:id'] = 산 날, 옷과 같은 자리) — 조개를 빼고 입히는 것은 부른 쪽. 이미 가진 것은 그대로 true · 모르는 것은 false.
     한 번 산 색은 옷장 (머리 → 색) 에서도 고른다. 아직 없는 색은 옷장에 이름과 자물쇠만 — 입어 보기 (tryOn('hairColor', id)) 와 사기는 미용실에서 */
  var SALON_CATS = { hair: 'styles', hairColor: 'colors' };
  function salonCatalogue() {
    var P = playerParts(), out = {};
    Object.keys(SALON_CATS).forEach(function (cat) {
      out[SALON_CATS[cat]] = (P[cat] || []).filter(function (x) { return !x.award; }).map(function (x) {
        var o = { id: x.id, name: x.name, price: isObj(x.shop) ? Math.max(0, x.shop.price | 0) : 0, owned: isOwned(cat, x.id) };
        if (cat === 'hairColor') o.hex = x.hex || null;
        return o;
      });
    });
    return out;
  }
  function salonBuy(kind, id) { return Object.prototype.hasOwnProperty.call(SALON_CATS, kind) && typeof id === 'string' ? ownItem(kind, id) : false; }
  document.addEventListener('ppol:salon-seat', function (e) { if (!(e && e.detail && e.detail.on)) ['hairColor', 'hair', 'bangs'].forEach(function (c) { if (TRY[c]) tryOff(c); }); });   /* 의자에서 일어나면 입혀 본 머리는 벗는다 (검증: 목록을 바깥 톡 · Esc 로 닫으면 목록의 닫힘 처리가 안 불려, 안 산 색이 방을 나갈 때까지 남았다) */
  function itemThumb(cat, id, sizePx) {   /* 그 물건 하나만 바꿔 입은 내 캐릭터 그림 (새 canvas · 32 px 의 정수 배) | null (2D 장면 · 모르는 물건) */
    if (!partOf(cat, id) || !lookCanShot()) return null;
    var fr = LOOK_FRAME[cat + ':' + id], k = Math.max(1, Math.round((+sizePx || 32) / 32)), look = {};
    WARD_CATS.forEach(function (w) { if (w[0] === cat && !fr) fr = w[2]; });
    look[cat] = id;
    try {
      var src = scene.playerShot({ look: look, frame: fr || 'head', shared: true }); if (!src) return null;
      var cv = document.createElement('canvas'), cx; cv.width = cv.height = 32 * k; cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false; cx.drawImage(src, 0, 0, 32 * k, 32 * k);
      return cv;
    } catch (e) { console.warn('[app] itemThumb', e); return null; }
  }


  /* [7-W] 바깥 한 장 · 해안가 · 이동 */
  /* 11-21 7차 바깥 한 장 (갈래 W): 표지판 → 빠른 이동 창 (#travel-pick, 그림 칩 — 보이는 글자 0) → APP.goPlace · 해변 조개 단추는 멀면 먼저 걸어간다.
     칩 그림은 16×16 을 여기서 캔버스에 찍는다 (그림 파일 · 목록을 늘리지 않는다): 집 · 마을 문 · 파도 */
  var TRAVEL_PAL = { o: '#341c27', r: '#b04a3c', R: '#7a2c2c', w: '#efe3c8', b: '#6fa8c8', d: '#8a5a3c', g: '#7aa04c', p: '#8a5a3c', t: '#a8a29a', f: '#fbf6ea', B: '#3a6f9a', s: '#c8ac7c' };
  var TRAVEL_ART = { home: ['................', '.......oo.......', '......orro......', '.....orrrro.....', '....orrrrrro....', '...orrrrrrrro...', '..orrrrrrrrrro..', '.oRRRRRRRRRRRRo.', '..owwwwwwwwwwo..', '..owbbwwwdddwo..', '..owbbwwwdddwo..', '..owwwwwwdddwo..', '..owwwwwwdddwo..', '..oooooooooooo..', '.gggggggggggggg.', '................'], village: ['................', '................', '....oo..........', '...orro...oo....', '..orrrro.obbo...', '.oRRRRRRobbbbo..', '..owwwwooBBBBBo.', '..owbbwo.owwwwo.', '..owbbwo.owbwwo.', '..owwwwo.owwwdo.', '..owddwo.owwwdo.', '..owddwo.owwwdo.', '..ooooooooooooo.', '.tttttttttttttt.', '.gggggggggggggg.', '................'], beach: ['................', '................', '......oooo......', '....oofffoo.....', '...offbbbbfo....', '..ofbbbbfbbfo...', '..ofbbfoofbbo...', '..ofbfo.ofbbfo..', '...oo...ofbbbfo.', '........ofbbbbo.', 'oo.....offbbbbfo', 'bfoo.oofbbbbbbbb', 'bbffofbbbbbbbbbb', 'BBBBBBBBBBBBBBBB', 'ssssssssssssssss', '................'] };
  var TRAVEL_SIGN = ['home', 'village', 'beach'], travelBound = false, travelOpener = null, travelKbd = false, travelPicked = false, travelJob = null, travelTap = null;   /* travelTap = 손가락이 마지막으로 떨어진 자리 (터치 보정이 click 의 자리를 옮겨 놓아 따로 기억한다) */
  function goPlace(place, kbd) {   /* 'home' | 'village' | 'beach' → Promise<boolean>: 마당 (바깥) 에 있을 때만 · 화면을 잠깐 덮고 그곳의 표지판 곁에 선다 */
    if (!scene || sceneMode !== '3d' || typeof scene.goPlace !== 'function' || TRAVEL_SIGN.indexOf(place) < 0 || roomNow() !== 'yard' || roomJob || travelJob || furnMode) return Promise.resolve(false);
    hideTip();
    var done = function (ok) {
      if (travelJob === job) travelJob = null; updateSceneDesc();
      if (ok) requestAnimationFrame(function () { requestAnimationFrame(function () { var b = $('btn-sign-' + TRAVEL_SIGN.indexOf(place)), cur = document.activeElement; if (b && !b.hidden && (!cur || cur === document.body || /^btn-sign-/.test(cur.id || ''))) focusRoomBtn(b, !!kbd); }); });
      return !!ok;
    };
    var job = travelJob = Promise.resolve(scene.goPlace(place)).then(done, function (e) { console.warn('[app] goPlace', e); return done(false); });
    return job;
  }
  function travelDraw(d) {
    Array.prototype.forEach.call(d.querySelectorAll('button[data-place]'), function (b) {
      var cv = b.querySelector('canvas'), art = TRAVEL_ART[b.getAttribute('data-place')]; if (!cv || !art || cv.getAttribute('data-drawn')) return;
      var c = cv.getContext('2d'); if (!c) return; cv.setAttribute('data-drawn', '1');
      for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) { var col = TRAVEL_PAL[art[y].charAt(x)]; if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); } }
    });
  }
  function travelFit() {   /* 요리 쟁반과 같은 셈 (칩 64 · 틈 16 · 그림 16 px × floor(3·dpr) 기기 px) — 보이는 칩만 가운데로 */
    var d = $('travel-pick'); if (!d) return;
    var dpr = window.devicePixelRatio || 1, dev = function (v) { return Math.round(v * dpr) / dpr; }, n = Math.max(1, Math.floor(3 * dpr + 1e-6)), ic = 16 * n / dpr;
    var chip = dev(64), gap = dev(16), sf = cookSafe(), vw = window.innerWidth, vh = window.innerHeight, st = d.style, k = 0;
    var chips = Array.prototype.filter.call(d.querySelectorAll('button[data-place]'), function (b) { return !b.hidden; });
    st.setProperty('--dp-chip', chip + 'px'); st.setProperty('--dp-gap', gap + 'px'); st.setProperty('--dp-ic', ic + 'px');
    st.setProperty('--dp-icp', (Math.round((chip - ic) / 2 * dpr) / dpr) + 'px'); st.setProperty('--dp-b', dev(2) + 'px');
    st.setProperty('--dp-x', dev((vw - (chips.length * chip + (chips.length - 1) * gap)) / 2) + 'px'); st.setProperty('--dp-y', dev(vh - Math.max(16, sf.b + 16) - chip) + 'px');
    chips.forEach(function (b) { b.style.setProperty('--tp-x', dev(k * (chip + gap)) + 'px'); k++; });
  }
  function travelOpen(i, opener, kbd) {
    var d = $('travel-pick'); if (!d || d.open || roomNow() !== 'yard' || roomJob || travelJob) return false;
    hideTip();
    if (!travelBound) {
      travelBound = true;
      d.addEventListener('click', function (e) {
        /* 12-11 (트랙 C, 6차 점검의 '칩 사이 틈을 손가락으로 톡 하면 옆 칩이 열린다'): 크롬 터치 보정은 칩 사이 16 px 틈에 떨어진 톡을
           가까운 칩으로 옮겨 붙인다 — click 의 e.target 뿐 아니라 clientX · clientY 까지 그 칩 안으로 옮긴다 (pointerup 은 손가락 자리 그대로:
           틈 180 px → click 189 px). 그래서 칩은 click 의 자리가 아니라 방금 떨어진 손가락 자리로 고른다.
           키보드 · 화면 낭독기 (detail 0) 는 손가락 자리가 없으니 e.target 그대로 */
        var k = kbdClick(e), pt = (!k && travelTap && performance.now() - travelTap.t < 1500) ? travelTap : null;
        travelTap = null;
        var b = pt ? null : (e.target && e.target.closest ? e.target.closest('button[data-place]') : null);
        if (pt) {
          var chips = d.querySelectorAll('button[data-place]');
          for (var i = 0; i < chips.length; i++) {
            var q = chips[i]; if (q.hidden) continue;
            var qr = q.getBoundingClientRect();
            if (pt.x >= qr.left && pt.x <= qr.right && pt.y >= qr.top && pt.y <= qr.bottom) { b = q; break; }
          }
        }
        if (!b) {   /* 칩 밖 톡 (틈 포함) = 닫기 (표지판 자리의 톡은 두 번 누른 둘째 톡이라 닫지 않는다) */
          var op = travelOpener, orc = op && !op.hidden ? op.getBoundingClientRect() : null, px = pt ? pt.x : e.clientX, py = pt ? pt.y : e.clientY;
          if (orc && px >= orc.left && px <= orc.right && py >= orc.top && py <= orc.bottom) return;
          travelKbd = false; d.close(); return;
        }
        travelKbd = k; travelPicked = true; d.close();
        goPlace(b.getAttribute('data-place'), k);
      });
      /* 손가락이 떨어진 자리 (터치 보정 뒤에도 그대로) — click 보다 먼저 온다 */
      d.addEventListener('pointerup', function (e) { travelTap = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
      d.addEventListener('pointercancel', function () { travelTap = null; }, true);
      d.addEventListener('cancel', function () { travelKbd = true; });
      d.addEventListener('close', function () {
        var op = travelOpener; window.removeEventListener('resize', travelFit);
        document.documentElement.classList.remove('travel-picking');
        if (!travelPicked && op && !op.hidden) focusRoomBtn(op, travelKbd);
      });
    }
    travelOpener = opener; travelKbd = !!kbd; travelPicked = false;
    var ar = scene && typeof scene.area === 'function' ? scene.area() : null, here = ar === 'yard' || ar === 'road' ? 'home' : ar === 'village' || ar === 'plaza' ? 'village' : ar === 'beach' ? 'beach' : TRAVEL_SIGN[i];   /* 숨기는 칩 = 내 캐릭터가 선 곳 (멀리 보이는 표지판을 눌러도 — 독립 검증) */
    Array.prototype.forEach.call(d.querySelectorAll('button[data-place]'), function (b) { b.hidden = b.getAttribute('data-place') === here; });
    travelDraw(d);
    document.documentElement.classList.add('travel-picking');   /* 열린 동안 '산책 갈래?' 단추 · 발자국 손잡이는 숨긴다 */
    d.showModal(); travelFit(); window.addEventListener('resize', travelFit);
    var first = d.querySelector('button[data-place]:not([hidden])');
    try { if (kbd && first) first.focus({ preventScroll: true }); else d.focus({ preventScroll: true }); } catch (e) { /* 포커스는 그대로 */ }
    return true;
  }
  /* 11-22 계약 C9: 걸어 들어가는 방 (옷가게 · 잡화점 · 카페). 장면이 문 밖까지 걷고 화면을 덮은 뒤 방을 보여 준다. 2D · 장면 함수가 없으면 false (예전 시트가 열린다 — 부르는 쪽이 정한다) */
  var insideJob = null;
  function goInside(key) {   /* → Promise<boolean> */
    if (!scene || sceneMode !== '3d' || typeof scene.enterRoom !== 'function' || roomJob || travelJob || insideJob || furnMode) return Promise.resolve(false);
    hideTip();
    var job = insideJob = Promise.resolve(scene.enterRoom(key)).then(function (r) { if (insideJob === job) insideJob = null; syncRoomUI(); tutSync(r && r.ok ? 'shop' : null); return !!(r && r.ok); }, function (e) { console.warn('[app] goInside', e); if (insideJob === job) insideJob = null; return false; });
    return job;
  }
  function goOutside() {   /* → Promise<boolean> */
    if (!scene || typeof scene.leaveRoom !== 'function' || insideJob) return Promise.resolve(false);
    if (typeof ctLiveCancel === 'function') ctLiveCancel('leave');   /* 12-12: 콘테스트 쇼 중에 '밖으로' — 쇼를 먼저 끊어야 걷기가 안 끊긴다 */
    var job = insideJob = Promise.resolve(scene.leaveRoom()).then(function (r) { if (insideJob === job) insideJob = null; syncRoomUI(); return !!(r && r.ok); }, function (e) { console.warn('[app] goOutside', e); if (insideJob === job) insideJob = null; return false; });
    return job;
  }
  var INSIDE_NAME = { clothes: '옷가게', goods: '잡화점', cafe: '카페', hall: '공연장', cave: '해식동굴 안' }, insideWalkT = 0;
  document.addEventListener('ppol:room', function (e) {
    var k = e && e.detail ? e.detail.key : null, sc = $('scene');
    syncRoomUI();
    if (sc && k) sc.setAttribute('aria-label', INSIDE_NAME[k] || '가게 안');
    if (k !== 'cave' && window.CAVE_UI && typeof CAVE_UI.closeHud === 'function') CAVE_UI.closeHud(true);
    if (!k && scene) {
      if (typeof scene.setPlayerAction === 'function') scene.setPlayerAction(null);
      if (typeof scene.setCaveScene === 'function') scene.setCaveScene({ open: false });
    }
  });
  document.addEventListener('click', function (e) {   /* 방 안의 단추를 바로 누른 때 (키보드 · 화면 낭독기): 설 자리에서 멀면 누름을 삼키고 걸어간 뒤 장면이 다시 누른다. 장면이 보낸 누름 (isTrusted false) 은 그대로 */
    var t = e.target; if (!e.isTrusted || !t || !t.id || !scene || typeof scene.roomSpotGo !== 'function' || !insideNow() || !t.classList || !t.classList.contains('scene-spot')) return;
    if (Date.now() - insideWalkT < 300) return;
    if (scene.roomSpotGo(t.id)) { insideWalkT = Date.now(); e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  (function () { var b = $('btn-room-exit'); if (b) b.addEventListener('click', function () { goOutside(); }); })();   /* 11-22 (검증 MUST): 방 '밖으로' 단추 — 그림 위 톡은 장면이 문 자리로 걸어간 뒤 누르고, 누르면 어느 방이든 밖으로 */
  function insideNow() { return scene && typeof scene.inRoom === 'function' ? scene.inRoom() : null; }
  function wideUIReset() { for (var i = 0; i < 5; i++) { var a = $('btn-sign-' + i), b = $('btn-beach-shell-' + i); if (a) a.hidden = true; if (b) b.hidden = true; } var d = $('travel-pick'); if (d && d.open) d.close(); }   /* 장면을 잃었을 때 (resetRoomUI) */
  [0, 1, 2].forEach(function (i) { var b = $('btn-sign-' + i); if (b) b.addEventListener('click', function (e) { travelOpen(i, b, kbdClick(e)); }); });
  document.addEventListener('click', function (e) {   /* 조개: 1.5 m 보다 멀면 누름을 삼키고 곁까지 걸어간 뒤 다시 누른다 (그림 위 톡 · 키보드 둘 다 — 무엇을 주는지는 갈래 S 의 click) */
    var t = e.target, m = t && t.id ? /^btn-beach-shell-(\d)$/.exec(t.id) : null; if (!m || !scene || typeof scene.beachShellNear !== 'function' || typeof scene.beachShellGo !== 'function') return;
    var i = +m[1]; if (scene.beachShellNear(i)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    Promise.resolve(scene.beachShellGo(i)).then(function (near) { if (near && !t.hidden) t.click(); });
  }, true);


  /* [7-V] 마을 건물 · NPC 그리기 */
  /* 11-21 마을 단추 (docs/VILLAGE.md): 먼 데서 누르면 (1.5 m 밖) 내 캐릭터가 그 앞까지 걸어간 뒤에 눌린다. 단추의 일 (가게 창 · 대화 · 카페) 은 다른 갈래가 단추에 직접 건다 —
     여기선 document 캡처 단계에서 click 을 먼저 잡아, 멀면 막고 걷게 한 뒤 같은 단추를 다시 누른다 (다시 누른 click 은 _vilGo 표시로 그대로 통과). 2D 장면엔 마을이 없어 아무 일도 없다 */
  var VIL_BTNS = ['btn-shop-clothes', 'btn-shop-goods', 'btn-cafe-counter', 'btn-cafe-seat', 'btn-cafe-lp', 'btn-plaza-stage', 'btn-plaza-board', 'btn-npc-clothes', 'btn-npc-goods', 'btn-npc-cafe', 'btn-in-clothes', 'btn-in-goods', 'btn-in-cafe', 'btn-in-hall', 'btn-in-home-1', 'btn-in-home-2', 'btn-in-home-3', 'btn-in-home-4', 'btn-in-salon', 'btn-npc-sleep-1', 'btn-npc-sleep-2', 'btn-npc-sleep-3', 'btn-npc-sleep-4', 'btn-gather-fish', 'btn-gather-bug', 'btn-gather-fruit', 'btn-cave-arch', 'btn-sunday-stall'];   /* 11-24 집 문어 넷도 가게 문어처럼 (N 의 물음) — 방 안에선 villageNear 가 true 라 W 의 roomSpotGo 가 걷는다 · 12-14 채집 자리 셋 · 해식동굴 · 장터 */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button.scene-spot') : null;
    if (!b || VIL_BTNS.indexOf(b.id) < 0 || !scene || typeof scene.villageGo !== 'function' || typeof scene.villageNear !== 'function') return;
    if (b._vilGo) { b._vilGo = false; return; }
    if (b.id === 'btn-in-hall' || b.id === 'btn-plaza-stage') {   /* 11-24 F: 콘테스트가 닫힌 날엔 걷지 않고 F 의 한 줄만 (APP.contestOpen · contestNotOpenNote — 없으면 CONTEST.week 로 보고 F 의 click 처리기에 넘긴다) */
      var A = window.APP;
      if (A && typeof A.contestOpen === 'function') { if (!A.contestOpen()) { e.stopImmediatePropagation(); e.preventDefault(); if (typeof A.contestNotOpenNote === 'function') A.contestNotOpenNote(); return; } }
      else if (window.CONTEST && typeof CONTEST.week === 'function') { var wk = CONTEST.week(todayKey()); if (!wk || !wk.open) return; }
    }
    if (scene.villageNear(b.id)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    var was = b.hidden;
    scene.villageGo(b.id).then(function (ok) {
      if (!ok || (b.hidden && !was)) return;   /* 걷는 사이에 숨겨진 단추 (그 문어가 집에 들어갔다 — 17 시 · 목록이 바뀜) 는 누르지 않는다. 11-28 재검토: 없는 문어의 말 상자가 뜨고 첫 만남 줄을 썼다 */
      b._vilGo = true; b.click(); b._vilGo = false;
    });
  }, true);
  /* 11-24 문어 집 넷 · 미용실 (주인 결정): 문 단추는 V 가 단다. 그 집 문어가 집에 있으면 (저녁 · 밤) 들어가고, 없으면 잠김 — 사실 한 줄 ('문이 잠겨 있어. 지금은 ○○에 있어.' — VILLAGE.lockedLine).
     미용 의자 (방 안) 는 앉기 / 일어나기 — 앉으면 장면이 'ppol:salon-seat' 을 보낸다 (목록은 S · 색은 P) */
  if (window.VILLAGE && VILLAGE.ROOMS) Object.keys(VILLAGE.ROOMS).forEach(function (k) { if (!INSIDE_NAME[k] && VILLAGE.ROOMS[k].name) INSIDE_NAME[k] = VILLAGE.ROOMS[k].name; });   /* 방 안의 #scene 이름 (화면 낭독기): 집 넷 · 미용실도 제 이름으로 — 없으면 '가게 안' 으로 읽혔다 (11-28 검토) */
  var VIL_HOME_DOORS = { 'btn-in-home-1': 'home1', 'btn-in-home-2': 'home2', 'btn-in-home-3': 'home3', 'btn-in-home-4': 'home4', 'btn-in-salon': 'salon' };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button.scene-spot') : null; if (!b || !scene) return;
    var room = VIL_HOME_DOORS[b.id];
    if (room && typeof scene.enterRoom === 'function' && typeof scene.homeOpen === 'function') {
      var h = scene.homeOpen(room);
      if (!h.open) { toast(h.line); return; }
      scene.enterRoom(room); return;
    }
    if (b.id === 'btn-salon-chair' && typeof scene.salonSit === 'function') scene.salonSit(!scene.salonSeated());
  });
  /* 11-24 (S · 리드): 미용실을 나갈 때 미용사 소라의 salon.leave — 문 쪽으로 걷기 시작할 때 (장면의 'ppol:room-leaving') 또는 문 단추를 바로 누른 때 (키보드 · 앉은 채 — 장면의 roomLeaving 은 들어온 동안 한 번만 보낸다) */
  var VIL_LEAVE_SAY = { salon: ['stylist', 'salon.leave'] };
  document.addEventListener('ppol:room-leaving', function (e) {
    var k = e && e.detail ? e.detail.key : null, q = VIL_LEAVE_SAY[k], A = window.APP; if (!q || !A || typeof A.npcSay !== 'function') return;
    try { var p = A.npcSay(q[0], q[1]); if (p && typeof p.catch === 'function') p.catch(function () { /* noop */ }); } catch (er) { console.warn('[village] leave line', er); }
  });
  window.addEventListener('click', function (e) {   /* 문 단추 누름이 W 의 '먼저 걸어가기' 보다 먼저 (window 캡처) — 걸어가는 길이면 장면이 이미 보냈고 (들어온 동안 한 번), 앉은 채 · 키보드면 여기서 */
    var b = e.target && e.target.closest ? e.target.closest('#btn-room-exit') : null; if (!b || !scene || typeof scene.inRoom !== 'function' || typeof scene.roomLeaving !== 'function') return;
    var k = scene.inRoom(); if (k && VIL_LEAVE_SAY[k]) scene.roomLeaving(k);
  }, true);


  /* [7-S] 가게 (옷가게 · 잡화점 · 바닷가 조개) */
  /* 11-21 가게 (주인: "옷가게, 상점 … 거기서 옷을 살 수 있게 · 매일 아이템이 달라지는 식으로"). 규칙은 js/shop.js (SHOP — 날짜만으로 정한다), 여기는 시트와 저장.
     · 시트 하나 (#shop-sheet) 를 옷가게 · 잡화점이 같이 쓴다. 마을 단추 (#btn-shop-clothes · #btn-shop-goods — 건물 갈래) 가 없어도 APP.openShop(kind) 로 열린다.
     · 사기는 재봉틀과 같은 확인 한 번 ('그만' / '살래' · 뜬 뒤 0.6 s 안의 누름은 안 받는다 · 모자라면 값이 흔들린다). 옷은 누르면 먼저 내 캐릭터에 입혀 보여 준다 (장면 playerShot — 아직 사지도 입지도 않는다).
     · 옷 목록 · 그림 · 가짐은 캐릭터 갈래의 APP.wardrobe / itemThumb / ownItem (계약 C4) — 없으면 옷가게는 열리지 않는다 (없는 선반을 있는 척하지 않는다).
     · 저장: S.user.shop = { got: { '갈래:id': 산 날 }, day: { key, seeds } } · S.user.beach = { day, picked: [자리] } (SHOP.normalize — 모르는 칸은 그대로).
     · 두 탭: 이 탭이 막 산 것 · 주운 것 (shopMine, 60 s) 이 다른 탭의 저장에 덮였으면 다시 얹고 (SHOP.merge), 영수증 (got) 에 있는데 옷장에 없는 옷은 다시 넣는다. 조개 수는 지금까지의 두 탭 규칙 그대로.
     · 시계 · 기한 · 남은 수 표시 없음. 놓친 옷은 다음 바퀴에 다시 온다. */
  var shopKind = 'goods', shopDay = '', shopMine = [], beachSent = null;
  function shopU() { var u = userState(); if (window.SHOP) SHOP.normalize(u); return u; }
  function shopApi() { var A = window.APP; return A && typeof A.wardrobe === 'function' && typeof A.ownItem === 'function' ? A : null; }
  function shopCat() { var A = shopApi(), w = null; if (!A) return null; try { w = A.wardrobe(); } catch (e) { console.warn('[app] wardrobe', e); } return isObj(w) && Array.isArray(w.cats) ? w : null; }
  function shopOwned(u, w) {   /* '갈래:id' → 가진 날. 가졌는지는 옷장 (user.owned · wardrobe 의 owned) 만 본다 — 내 shop.got 은 '언제 샀나' 기록일 뿐 */
    var o = {}, k;
    if (isObj(u.owned)) for (k in u.owned) if (u.owned[k]) o[k] = typeof u.owned[k] === 'string' ? u.owned[k] : '0000-00-00';
    if (w) w.cats.forEach(function (c) { if (isObj(c) && Array.isArray(c.items)) c.items.forEach(function (x) { if (isObj(x) && x.owned && isObj(x.shop) && !o[c.key + ':' + x.id]) o[c.key + ':' + x.id] = '0000-00-00'; }); });
    return o;
  }
  function shopStock(kind) {
    if (!window.SHOP) return { kind: kind, items: [] };
    var u = shopU(), dk = todayKey();
    if (kind === 'goods') return SHOP.stock('goods', dk, { dyes: DYES.map(function (d) { return { id: d[0], name: d[1], hex: d[2] }; }), dyeCost: DYE_COST }, u.shop);
    var w = shopCat(); return SHOP.stock('clothes', dk, w, shopOwned(u, w));
  }
  function shopMineAdd(m) { m.at = Date.now(); m.pt = performance.now(); m.born = S.octopus.born || 0; shopMine.push(m); }   /* m.d = 조개 수의 변화 (산 것 −값 · 주운 것 +1): 다시 얹을 때 조개도 함께 (산 것만 남고 값은 빠지는 일이 없게) */
  function shopSync(remote) {   /* remote = 다른 탭의 저장을 받은 뒤: 내 것 다시 얹기 (불러오기 · 초기화 뒤에는 얹지 않는다 — 시트를 열 때는 영수증대로 옷장 고치기만) */
    if (!window.SHOP) return; var u = shopU(), now = Date.now(), born = S.octopus.born || 0, dk = todayKey(), mine = { shop: { got: {} }, beach: { day: dk, picked: [] } };
    shopMine = shopMine.filter(function (m) { return now - m.at < 60000 && m.born === born && !(m.pt <= importAt); });   /* 불러오기 앞의 것은 버린다 (불러온 기록에 얹지 않게) */   /* 11-28 (검토): 시트를 열 때 · 옷가게에 들어갈 때 (remote 아님) 도 비우지 않는다 — 비우면 미용실에서 산 뒤 60 s 안에 옷가게에 들르기만 해도 다른 탭의 늦은 저장이 그 산 것을 공짜로 만들었다. 얹기 · 합치기는 remote 일 때만 */
    var sh0 = u.shells, sd0 = u.seeds;
    if (remote) shopMine.forEach(function (m) {   /* 다른 탭의 기록이 이 탭의 사기 · 줍기를 모르면: 그것과 함께 조개 (와 씨앗) 도 다시. 조개가 모자라면 그 산 것은 버린다 */
      var miss = m.t === 'got' ? typeof u.shop.got[m.key] !== 'string' : m.day !== dk ? false : m.t === 'pick' ? !(u.beach.day === dk && Array.isArray(u.beach.picked) && u.beach.picked.indexOf(m.i) >= 0) : m.t === 'seed' ? !(isObj(u.shop.day) && u.shop.day.key === dk && (u.shop.day.seeds | 0) >= m.n) : false;
      m.drop = false; m.miss = miss; if (!miss) return; var d = m.d | 0;
      if (u.shells + d < 0) { if (m.t === 'got' && isObj(u.owned) && u.owned[m.key]) { u.shells = 0; return; } m.drop = true; return; }   /* 11-28 (검토): 산 옷 · 색이 두 탭 합치기 (ownedMerge — 줄지 않는다) 로 이미 내 것이면 버리지 않고 남은 조개를 다 낸다 (버리면 값 없이 가진 채 남았다). 아직 안 가졌으면 예전대로 버린다 */
      u.shells += d; if (m.t === 'seed') u.seeds += 1;
    });
    if (remote) shopMine.forEach(function (m) {
      if (m.drop) return;
      if (m.t === 'got') mine.shop.got[m.key] = m.day;
      else if (m.t === 'seed' && m.day === dk) mine.shop.day = { key: dk, seeds: Math.max(m.n, mine.shop.day ? mine.shop.day.seeds : 0) };
      else if (m.t === 'pick' && m.day === dk && mine.beach.picked.indexOf(m.i) < 0) mine.beach.picked.push(m.i);
    });
    var was = JSON.stringify([u.shop, u.beach]), mg = remote && shopMine.length ? SHOP.merge({ shop: u.shop, beach: u.beach }, mine) : null, ch = false;
    if (mg && JSON.stringify([mg.shop, mg.beach]) !== was) { u.shop = mg.shop; u.beach = mg.beach; ch = true; }
    if (u.shells !== sh0 || u.seeds !== sd0) ch = true;
    var A = shopApi(), w = A && Object.keys(u.shop.got).length ? shopCat() : null;
    if (w) w.cats.forEach(function (c) { if (isObj(c) && Array.isArray(c.items)) c.items.forEach(function (x) { if (isObj(x) && !x.owned && isObj(x.shop) && typeof u.shop.got[c.key + ':' + x.id] === 'string') { try { A.ownItem(c.key, x.id); } catch (e) { console.warn('[app] ownItem', e); } } }); });
    var SB = window.APP && typeof window.APP.salonBuy === 'function' ? window.APP.salonBuy : null;   /* 미용실 새 색: 다른 탭의 기록이 영수증을 몰랐으면 '가짐' 도 다시 (캐릭터 갈래의 salonBuy — 이미 가졌으면 그대로 true) */
    if (remote && SB) shopMine.forEach(function (m) { if (m.salon && m.miss && !m.drop) { try { SB(m.salon[0], m.salon[1]); } catch (e) { console.warn('[app] salonBuy', e); } } });
    if (ch) { save(); renderBagChip(); }
    var sh = $('shop-sheet'); if (sh && sh.open) { if (LST && !LST.card) listRender(); else renderShop(); }   /* 다른 탭의 기록: 담은 것은 두고 조개 · 가짐만 새로 */
    if (LST && LST.card) listRender();
    beachSync();
  }
  function shopSay(key) { var A = window.APP; if (A && typeof A.npcSay === 'function') { try { var p = A.npcSay(shopKind, key); if (p && typeof p.catch === 'function') p.catch(function () { /* noop */ }); } catch (e) { console.warn('[app] npcSay', e); } } }   /* 가게 주인의 대본 줄 (NPC 갈래 — 시트 위에 뜬다). 없으면 아무 말도 없다 */
  function shopShort(miss, el) {   /* 재봉틀과 같은 모자람 알림: 값 그림이 흔들리고 모자란 수 */
    furnShake(el); toast([h('span', { 'aria-hidden': 'true' }, [shellAmt(miss), ' 모자라']), h('span', { class: 'sr-only', text: '조개가 ' + miss + '개 모자라. 다락방 달리기나 들어온 날 선물로 생겨' })]);
  }
  function shopSnap(el, art, want) { var dpr = window.devicePixelRatio || 1, k = Math.max(1, Math.floor(want * dpr / art + 1e-6)); el.style.width = (art * k / dpr) + 'px'; el.style.height = ((el.height || art) * k / dpr) + 'px'; return el; }   /* 그림 한 점 = 기기 px 의 정수배 (2.625 배율에서 64px 는 5.25 배라 번진다 → 5 배) */
  function shopThumb(it, px) {   /* 옷 그림: 캐릭터 갈래의 itemThumb (캔버스 | 그림 주소) → 없으면 그 옷만 바꿔 입은 내 얼굴 샷 → 그것도 없으면 그림 없이 */
    var A = window.APP, t = null, box = h('span', { class: 'shop-pic', 'aria-hidden': 'true' });
    try { t = A && typeof A.itemThumb === 'function' ? A.itemThumb(it.cat, it.id, px) : null; } catch (e) { console.warn('[app] itemThumb', e); }
    if (typeof t === 'string' && t) t = h('img', { src: t, alt: '', width: String(px), height: String(px), draggable: 'false' });
    else if (!(t && t.nodeType === 1) && lookCanShot()) { try { var look = {}; look[it.cat] = it.id; var src = scene.playerShot({ look: look, frame: it.cat === 'shoes' ? 'feet' : /^(hair|acc|eyes|face)/.test(it.cat) ? 'head' : 'body', shared: true }); if (src) { t = h('canvas', { width: String(src.width), height: String(src.height) }); t.getContext('2d').drawImage(src, 0, 0); } } catch (e2) { console.warn('[app] playerShot', e2); t = null; } }
    if (t && t.nodeType === 1) { t.classList.add('shop-thumb'); if (t.width > 0 && t.width === t.height) shopSnap(t, t.width, px); box.appendChild(t); }
    return box;
  }
  var SHOP_SEED = ['................', '...oooooooooo...', '...occcccccco...', '...oooooooooo...', '...occcccccco...', '...ocggccggco...', '...occggggcco...', '...occcggccco...', '...occcggccco...', '...occbbbbcco...', '...occcccccco...', '...oooooooooo...', '................', '.....b....b.....', '........b.......', '................'];
  function shopSeedPic() {   /* 씨앗 봉투: 그림 갈래의 것 (goods.seed) 이 있으면 그것, 없으면 여기서 찍은 16×16 */
    var sp = shopSpr('goods.seed', 0, 48); if (sp) { sp.classList.add('shop-seed'); return sp; }
    var cv = h('canvas', { class: 'shop-seed', width: '16', height: '16' }), cx = cv.getContext('2d'), col = { o: '#5a3422', c: '#f3e3c0', g: '#4fa868', b: '#7a4a30' };
    SHOP_SEED.forEach(function (row, y) { for (var x = 0; x < 16; x++) if (col[row[x]]) { cx.fillStyle = col[row[x]]; cx.fillRect(x, y, 1, 1); } });
    return shopSnap(cv, 16, 64);
  }
  var SHOP_JAR = ['................', '................', '................', '.....oooooo.....', '.....ollllo.....', '....oooooooo....', '....owwwwwwo....', '...occcccccco...', '...ochcccccco...', '...ochcccccco...', '...occcccccco...', '...occcccccco...', '...occcccccco...', '...occccccddo...', '....occcdddo....', '....oooooooo....'];
  var SHOP_DYE_FR = ['red', 'blue', 'green', 'yellow', 'purple', 'pink'];   /* 그림 갈래의 goods.dye 프레임 차례 — 여섯 색이 다 있을 때만 쓴다 (선반에 두 가지 그림체가 섞이지 않게) */
  function shopJarPic(hex, id) {   /* 염료 병 (16×16): 뚜껑 · 유리 · 그 색 물 */
    var inf = null; try { inf = window.COOK_SPR && COOK_SPR.info ? COOK_SPR.info('goods.dye') : null; } catch (e) { inf = null; }
    if (inf && inf.frames >= 6 && SHOP_DYE_FR.indexOf(id) >= 0) { var sp = shopSpr('goods.dye', SHOP_DYE_FR.indexOf(id), 48); if (sp) { sp.classList.add('shop-dye'); return sp; } }
    var cv = h('canvas', { class: 'shop-dye', width: '16', height: '16' }), cx = cv.getContext('2d'), col = { o: '#3a2a20', l: '#b98a5a', w: '#eef3ee', c: hex || '#888888', h: 'rgba(255,255,255,.6)', d: 'rgba(0,0,0,.22)' };
    SHOP_JAR.forEach(function (row, y) { for (var x = 0; x < 16; x++) { var ch = row[x]; if (ch === '.') continue; if (ch === 'h' || ch === 'd') { cx.fillStyle = col.c; cx.fillRect(x, y, 1, 1); } cx.fillStyle = col[ch]; cx.fillRect(x, y, 1, 1); } });
    return shopSnap(cv, 16, 64);
  }
  function shopSpr(id, frame, want) {   /* 그림 갈래의 그림 (COOK_SPR) → 캔버스 (기기 px 정수배). 없으면 null → 부르는 쪽이 제 그림을 쓴다 */
    var C = window.COOK_SPR, g = null; try { g = C && typeof C.get === 'function' ? C.get(id, frame | 0) : null; } catch (e) { g = null; }
    if (!g || !g.w || !g.h || !g.d) return null;
    var cv = h('canvas', { class: 'shop-spr', width: String(g.w), height: String(g.h), 'aria-hidden': 'true' }), cx = cv.getContext('2d'), im = cx.createImageData(g.w, g.h); im.data.set(g.d); cx.putImageData(im, 0, 0);
    return shopSnap(cv, g.w, want);
  }
  function shopTagSkin(el, sold) {   /* 값표에 종이 꼬리표 그림을 깔고 (자리: 그림의 x 13..36 · y 6..17), 팔린 것 · 다 팔린 것엔 붉은 도장을 얹는다 */
    var bg = shopSpr('ui.tag', 0, 120); if (!bg) return el;
    el.classList.add('spr'); bg.classList.add('shop-tag-bg'); el.insertBefore(bg, el.firstChild); el.style.width = bg.style.width; el.style.height = bg.style.height;
    var st = sold ? shopSpr('ui.sold', 0, 96) : null; if (st) { st.classList.add('shop-tag-sold'); el.appendChild(st); el.classList.add('sold'); }
    return el;
  }
  function shopBand(u, goods, slim, noPurse) {   /* 11-21 UI 2차 (주인: "ui가 너무 조잡"): 시트 맨 위 그림 띠 — 선반 벽 · 계산대 뒤의 가게 주인 (NPC 갈래의 초상, 없으면 빈 계산대) · 오른쪽에 조개 주머니 */
    var kids = [], who = typeof NPCR !== 'undefined' && NPCR && typeof NPCR.who === 'function' ? NPCR.who(shopKind) : null;
    if (!slim && who && typeof npcFace === 'function') { try { var kc = h('canvas', { class: 'shop-keeper', 'aria-hidden': 'true' }); npcFace(kc, who); kids.push(kc); } catch (e) { console.warn('[app] npcFace', e); } }
    if (!slim) kids.push(h('span', { class: 'shop-counter', 'aria-hidden': 'true' }));
    if (!noPurse) kids.push(h('p', { class: 'bag-line shop-purse' }, [shellAmt(u.shells), goods ? h('span', { class: 'shop-seeds', text: ' · 씨앗 ' + u.seeds }) : null]));   /* 목록이 제 머리에 조개를 보인다 (11-24) */
    return h('div', { class: 'shop-band' + (goods ? ' goods' : ' clothes') + (slim ? ' slim' : '') }, kids);
  }
  function shopCount(from, to, el) {   /* 조개 수가 줄어드는 것을 잠깐 세어 내린다 (움직임 줄이기면 바로) */
    var n = el || document.querySelector('#shop-body .shop-purse .shell-n'), red = document.documentElement.getAttribute('data-motion') === 'reduce' || (document.documentElement.getAttribute('data-motion') !== 'full' && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!n || red || !(from > to)) return; var cur = from, step = Math.max(1, Math.ceil((from - to) / 8)); n.textContent = String(cur);
    var t = setInterval(function () { cur = Math.max(to, cur - step); if (!document.contains(n)) { clearInterval(t); return; } n.textContent = String(cur); if (cur <= to) clearInterval(t); }, 40);
  }
  function renderShop() {   /* 2D 폴백 (방이 없음) 의 시트: 그림 띠 + 같은 계산대 목록 (11-24: 시트에서도 사는 건 목록에서만) */
    var body = $('shop-body'), hd = $('shop-h'); if (!body) return; var goods = shopKind === 'goods';
    if (hd) hd.textContent = goods ? '잡화점' : '옷가게';
    if (LST && !LST.card) LST = null;
    body.textContent = ''; body.appendChild(shopBand(shopU(), goods, false, true));
    var box = h('div', { class: 'shop-sheet-list' }); body.appendChild(box);
    shopListOpen(shopKind, box);
  }
  function openShop(kind) {   /* 마을 단추와 같은 길 (테스트 · 도구도). 옷장이 없으면 옷가게는 안 연다 */
    var sh = $('shop-sheet'); if (!sh || !window.SHOP || !S.octopus.name) return false;
    kind = kind === 'clothes' ? 'clothes' : 'goods'; if (kind === 'clothes' && !shopCat()) return false;
    shopKind = kind; shopDay = todayKey(); shopSync(); renderShop(); showDialog(sh);
    shopSay(shopStock(kind).items.length ? 'shop.hello' : 'shop.none'); return true;
  }
  /* 바닷가 조개: 그날의 세 자리 (SHOP.shells) 중 아직 안 주운 것만 장면에 알린다. 주우면 조개 +1 · 그 자리는 내일까지 쉰다. 화면에 남은 수 · 세는 글 없음 */
  function beachLeft() { return window.SHOP ? SHOP.shellsLeft(todayKey(), shopU().beach) : []; }
  function beachSync(force) {
    if (!scene || typeof scene.beachShells !== 'function' || !window.SHOP) return;
    var list = S.octopus.name ? beachLeft() : [], sig = todayKey() + '|' + list.join();
    if (!force && sig === beachSent) return;
    try { scene.beachShells(list); beachSent = sig; } catch (e) { console.warn('[app] beachShells', e); }
  }
  function beachPick(i) {
    if (!window.SHOP || !S.octopus.name) return false; var u = shopU(), dk = todayKey(), r = SHOP.pick(u.beach, i, dk);
    if (!r.ok) { beachSync(true); return false; }
    u.beach = r.beach; u.shells += 1; shopMineAdd({ t: 'pick', i: i, day: dk, d: 1 }); save(); renderBagChip(); beachSync(true);
    friendMark('beach');
    toast('조개 1개를 주웠어'); return true;
  }
  function beachTap(i) {   /* 조개 단추: 멀리서 눌렀으면 먼저 걸어가고 (바깥 갈래의 beachShellNear · beachShellGo — 있을 때만), 닿으면 줍는다 */
    var near = scene && typeof scene.beachShellNear === 'function' ? function () { try { return !!scene.beachShellNear(i); } catch (e) { return true; } } : null;
    if (!near || near() || typeof scene.beachShellGo !== 'function') return beachPick(i);
    try { var p = scene.beachShellGo(i); if (p && typeof p.then === 'function') p.then(function (ok) { if (ok !== false && near()) beachPick(i); }, function () { /* noop */ }); } catch (e) { console.warn('[app] beachShellGo', e); }
    return false;
  }
  function shopTick() {   /* 열어 둔 채 날이 바뀌면: 묻던 것은 접고 새 선반 · 새 조개 자리 */
    var dk = todayKey(); if (dk === shopDay) { beachSync(); return; }
    shopDay = dk; var sh = $('shop-sheet'); if (sh && sh.open) renderShop(); beachSync(true);
    goodsShelfSync();
    if (room.key) { roomCardClose(); for (var k in room.basket) if (room.basket[k].tried) roomTryOff(room.basket[k]); room.basket = {}; roomDress(); }   /* 방 안에서 날이 바뀌면: 입어 보던 것은 벗고 마네킹은 새 옷으로 */
  }
  function shopInit() {
    shopRoomInit();
    var sh = $('shop-sheet'); if (!sh) return;
    $('shop-close').addEventListener('click', function () { sh.close(); });
    sh.addEventListener('click', function (e) { if (clickedOutside(e.currentTarget, e) && !(LST && tapTime(e) - LST.at < SHEET_SETTLE)) e.currentTarget.close(); });   /* 칸을 두 번 톡했을 때 둘째가 (줄어든 시트의) 바깥에 떨어져 닫히지 않게 */
    sh.addEventListener('close', function () { if (LST && !LST.card && !sh.open) listClose(); });   /* 시트를 닫으면 담은 것은 버린다 (close 는 늦게 온다 — 그 사이 다시 열렸으면 새 목록은 그대로) */
    /* 가게 문 · 진열대 단추: 방이 있으면 걸어 들어가고 (바깥 갈래의 APP.goInside), 못 들어가면 (2D · 방 없음 → false) 예전 시트 */
    [['btn-shop-clothes', 'clothes'], ['btn-shop-goods', 'goods'], ['btn-in-clothes', 'clothes'], ['btn-in-goods', 'goods']].forEach(function (p) { var b = $(p[0]); if (b) b.addEventListener('click', function () { shopGo(p[1]); }); });
    for (var i = 0; i < 5; i++) (function (n) { var b = $('btn-beach-shell-' + n); if (b) b.addEventListener('click', function () { beachTap(n); }); })(i);
    shopDay = todayKey();
    window.addEventListener('storage', function (e) { if (e.key !== KEY) return; setTimeout(function () { shopSync(true); }, 0); setTimeout(function () { shopSync(true); }, 800); });   /* 앱이 다른 탭의 저장을 받아들인 뒤에 */
    setInterval(function () { if (!document.hidden) shopTick(); }, 30000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(shopTick, 500); });
    beachSync(true); setTimeout(function () { beachSync(true); }, 1500); setTimeout(function () { beachSync(true); }, 5000);   /* 바깥이 늦게 지어져도 */
  }
  /* 11-21 밤 가게 방 (주인: "기능들을 단순히 탭같은 느낌으로 축약하지 말고 … 옷가게 맵을 아예 따로 만들고 마네킹에 입혀진 거를 입어보고 살 수 있는 그런 느낌으로"):
     가게는 걸어 들어가는 방이다 (방 · 단추 · 마네킹 · 입어 보기는 바깥 · 건물 · 캐릭터 갈래 — 계약 C9~C11, 전부 있을 때만 부른다). 위의 시트는 방이 없을 때의 뒷길로 남는다.
     옷가게: 들어가면 마네킹 넷이 오늘의 네 벌 (규칙은 그대로 SHOP.stock) → 마네킹 톡: 그 위에 꼬리표 카드 ('입어 보기' / '살래') → 입어 보면 내가 그 자리에서 갈아입고 마네킹은 민몸
       → 거울: 가까이 + 자세 → 계산대: 영수증 카드 (고른 것 · 합계 · 기존 확인 규칙) → 사면 조개가 줄고 내 것 · 입은 채 · 마네킹엔 팔림 표 (내일까지) → 안 사고 나가면 제자리로.
     잡화점: 선반 톡 → 꼬리표 카드 → '살래' → 가방으로.
     카드는 dialog 가 아니라 #scene 안의 평범한 요소 (그 단추의 화면 자리 바로 위). 입어 보기는 아무것도 저장하지 않는다. */
  var room = { key: null, basket: {}, card: null, at: -1e9, busy: false };
  function roomScene(fn) { return !!scene && typeof scene[fn] === 'function'; }
  function roomApi(fn) { var A = window.APP; return A && typeof A[fn] === 'function' ? A[fn] : null; }
  function roomWait(p, ms) { return new Promise(function (res) { var done = false, fin = function () { if (!done) { done = true; res(); } }; setTimeout(fin, ms || 3000); try { if (p && typeof p.then === 'function') p.then(fin, fin); else fin(); } catch (e) { fin(); } }); }   /* 장면의 약속을 기다리되 3 s 뒤엔 그냥 간다 */
  function roomPose(name) { if (!roomScene('playerPose')) return Promise.resolve(); try { return roomWait(scene.playerPose(name)); } catch (e) { return Promise.resolve(); } }
  function roomSayAs(who, key, vars) { var f = roomApi('npcSay'); if (f) { try { var p = f(who, key, vars || {}); if (p && typeof p.catch === 'function') p.catch(function () { /* noop */ }); } catch (e) { console.warn('[app] npcSay', e); } } }
  function roomItems() { return room.key === 'clothes' ? shopStock('clothes').items : room.key === 'goods' ? shopStock('goods').items : []; }
  function roomDress() {   /* 마네킹 넷: 오늘의 네 벌. 내가 입어 보는 것 · 팔린 것은 민몸, 팔린 것엔 표 */
    if (room.key !== 'clothes' || !roomScene('mannequins')) return;
    var list = shopStock('clothes').items.map(function (x, i) { var b = room.basket[x.key], bare = x.owned || !!(b && b.tried), parts = null; if (!bare) { parts = {}; parts[x.cat] = x.id; } return { slot: 'mq' + i, parts: parts, sold: !!x.owned }; });
    for (var i = list.length; i < 4; i++) list.push({ slot: 'mq' + i, parts: null, sold: false });
    try { var R = roomScene('roomSlots') ? scene.roomSlots('clothes') : null; list.forEach(function (m) { var sl = R && R.slots && R.slots[m.slot]; if (Array.isArray(sl)) m.pos = sl.slice(0, 4); }); } catch (e) { /* noop */ }   /* 자리도 함께 넘긴다 (마네킹 쪽이 방 칸을 못 읽어도 서게 — 계약 C11 의 pos) */
    try { scene.mannequins('clothes', list); } catch (e) { console.warn('[app] mannequins', e); }
  }
  function roomCardClose(byTap) { if (LST && LST.card && LST.card === room.card) { listClose(byTap); return; } if (room.card) { var cr = room.card.getBoundingClientRect(); room.shutRect = { l: cr.left - 12, r: cr.right + 12, t: cr.top - 12, b: cr.bottom + 12 }; room.card.remove(); room.card = null; if (byTap) room.shutAt = performance.now(); if (room.key && roomScene('roomHome')) { try { scene.roomHome(); } catch (e) { console.warn('[app] roomHome', e); } } } }   /* 카드를 띄울 때 roomFocus 로 옮긴 화면을 내 캐릭터 쪽으로 되돌린다 (바깥 갈래 — 있을 때만) */   /* byTap: 카드 안 단추로 닫혔다 → 0.6 s 동안 장면 누름은 쉰다 (빠른 두 번 톡이 밑의 다른 마네킹 · 선반에 떨어지지 않게) */   /* 11-28 (검토): 목록 카드는 listClose 로 — 카드 밖 톡 · Esc · 앉은 채 일어나기 · 방 바뀜 어느 길로 접어도 onClose (미용실 미리 보기 벗기) 와 포커스 돌려주기가 돈다 (예전엔 LST 만 비워 미리 입혀 본 것이 남았다) */
  function roomCardPlace() {   /* 그 단추 (마네킹 · 계산대 · 선반 위에 놓인) 의 화면 자리 바로 위, 장면 안쪽 8px, 기기 px 에 맞춰 */
    var c = room.card, sc = $('scene'); if (!c || !sc) return; var a = $(c.dataset.anchor || ''), dpr = window.devicePixelRatio || 1, sr = sc.getBoundingClientRect(), ar = a && !a.hidden ? a.getBoundingClientRect() : null, w = c.offsetWidth, hh = c.offsetHeight;
    /* 세로 자리는 장면 안에서도 위 상태 줄 아래 · 큰 단추 위 칸만 (장면이 화면을 다 채워 그 둘 밑으로 깔린다 — 이름이 잘리고 위 단추를 덮었다) */
    var st = $('status'), str = st && st.offsetParent ? st.getBoundingClientRect() : null, gor = goRect();   /* [7-U] 11-28 P0-2: 카드가 뜬 동안 숨은 큰 단추는 비키지 않는다 */
    var sb = str && str.top <= sr.top + 8 && str.bottom > sr.top ? str.bottom : sr.top, gt = gor && gor.top > sr.top && gor.top < sr.bottom ? gor.top : sr.bottom;   /* 장면 위에 겹쳐 있을 때만 (2D 처럼 장면 밖에 있으면 상관없다) */
    var top = Math.max(sr.top, sb) - sr.top + 8, bot = Math.min(sr.bottom, gt > sb + hh ? gt : sr.bottom) - sr.top - 8;
    var X0 = 8, X1 = Math.max(8, sr.width - w - 8), Y1 = Math.max(top, bot - hh), cx = clamp((ar ? ar.left + ar.width / 2 - sr.left : sr.width / 2) - w / 2, X0, X1);
    /* 내 캐릭터의 화면 상자 (장면의 player · project — 있을 때만): 카드가 몸을 덮지 않게 */
    var pb = null;
    try { if (roomScene('player') && roomScene('project')) { var pi = scene.player(), ph = pi && pi.height || 1.5, f = pi && pi.at ? scene.project(pi.at[0], 0, pi.at[2]) : null, hd = f ? scene.project(pi.at[0], ph, pi.at[2]) : null;
      if (f && hd && isFinite(f.x) && isFinite(hd.y)) { var half = Math.max(24, (f.y - hd.y) * 0.45); pb = { l: f.x - half, r: f.x + half, t: hd.y - 8, b: f.y + 4 }; } } } catch (e) { pb = null; }
    var seeMe = !!pb && c.classList.contains('see-me'), up = pb ? pb.t - 8 - top : 0, dn = pb ? bot - (pb.b + 8) : 0, mode = '', sideL = 0, sideR = 0, sw = 0;   /* see-me (미용실 목록): 앉은 내 캐릭터가 보여야 미리 입혀 보기가 보인다 — 몸 위 · 아래 중 넓은 쪽 높이까지 줄인다 (줄은 카드 안에서 굴러감) */
    if (seeMe && Math.max(up, dn) >= 196) mode = 'v';   /* 196px = 머리 · 단추 줄 · 줄 하나 (11-28: 220 이면 320×568 폰에서 카드가 캐릭터를 덮었다) */
    else if (seeMe) { sideL = pb.l - 16; sideR = sr.width - pb.r - 16; sw = Math.floor(Math.min(340, Math.max(sideL, sideR))); if (sw >= 280 && bot - top >= 196) mode = 'side'; }   /* 11-28 (검토): 가로 화면 — 위 · 아래 칸이 모자라면 몸 옆에 (카드를 좁혀서). 예전엔 칸을 다 채워 캐릭터를 덮었다 */
    if (seeMe) { var sww = mode === 'side' ? sw + 'px' : ''; if (c.style.width !== sww) { c.style.width = sww; w = c.offsetWidth; X1 = Math.max(8, sr.width - w - 8); cx = clamp((ar ? ar.left + ar.width / 2 - sr.left : sr.width / 2) - w / 2, X0, X1); } }
    if (mode) { c.style.maxHeight = Math.floor(mode === 'v' ? Math.max(up, dn) : bot - top) + 'px'; hh = c.offsetHeight; Y1 = Math.max(top, bot - hh); } else seeMe = false;
    var keep = pb ? [pb] : [];   /* 덮지 않을 것: 내 캐릭터 · 조개 칩 · '밖으로' 자리 */
    ['btn-bag', 'btn-room-exit'].forEach(function (id) { var e = $(id); if (!e || e.hidden || !e.offsetParent) return; var q = e.getBoundingClientRect(); if (q.width) keep.push({ l: q.left - sr.left - 2, r: q.right - sr.left + 2, t: q.top - sr.top - 2, b: q.bottom - sr.top + 2 }); });
    var hit = function (x, y) { return keep.some(function (k) { return x < k.r && x + w > k.l && y < k.b && y + hh > k.t; }); };
    var cands = [];
    if (ar) { cands.push([cx, ar.top - sr.top - hh - 8], [cx, ar.bottom - sr.top + 8]); } else cands.push([cx, (top + bot - hh) / 2]);
    keep.slice(pb ? 1 : 0).forEach(function (k) { cands.push([cx, k.b + 8], [cx, k.t - hh - 8]); });
    if (pb) { cands.push([cx, pb.t - hh - 8], [cx, pb.b + 8], [pb.l - w - 8, (top + bot - hh) / 2], [pb.r + 8, (top + bot - hh) / 2], [pb.l - w - 8, top], [pb.r + 8, top]); }   /* 위 · 아래가 안 되면 옆 */
    var x = cands[0][0], y = cands[0][1], ok = false;
    for (var ci = 0; ci < cands.length && !ok; ci++) { var tx = cands[ci][0], ty = cands[ci][1]; if (tx < X0 - 0.5 || tx > X1 + 0.5 || ty < top - 0.5 || ty > Y1 + 0.5 || hit(tx, ty)) continue; x = tx; y = ty; ok = true; }
    if (!ok && mode === 'v') { x = clamp(x, X0, X1); y = clamp(dn >= up ? pb.b + 8 : pb.t - hh - 8, top, Y1); }   /* see-me: 조개 칩 · '밖으로' 자리를 덮더라도 내 캐릭터는 덮지 않는다 (넓은 쪽) */
    else if (!ok && mode === 'side') { x = clamp(sideL >= sideR ? pb.l - w - 8 : pb.r + 8, X0, X1); y = top; }
    else if (!ok) { x = clamp(x, X0, X1); y = clamp(ar && ar.top - sr.top - hh - 8 >= top ? ar.top - sr.top - hh - 8 : ar ? ar.bottom - sr.top + 8 : y, top, Y1); }   /* 자리가 어디에도 없으면 예전대로 (대상 위 · 아래) */
    if (!seeMe) c.style.maxHeight = Math.max(160, bot - top) + 'px';   /* 상태 줄 아래 · 큰 단추 위 칸보다 크지 않게 (목록은 줄만 굴러간다 — 가로 화면) */
    var line = false;   /* 11-28 (검토): 대사창 (NPC 갈래 npcPlace — 가운데 · 위아래로만 비켜 선다) 이 이 카드 반대쪽에 설 자리가 있나. 없으면 (가로 화면 · 몸 옆 · 칸을 다 채움) 목록이 떠 있는 동안 미용사는 말하지 않는다 — 대사창이 바꾸기 · 닫기를 가렸다 */
    if (mode === 'v') {
      var fl = 36; ['status', 'brain-tag', 'btn-bag', 'scene-ctl'].forEach(function (id) { var e = $(id); if (!e || e.hidden || !e.offsetWidth) return; var q = e.getBoundingClientRect(); if (q.bottom > 0 && q.bottom < window.innerHeight / 2) fl = Math.max(fl, q.bottom + 32); });   /* 대사창이 올라설 수 있는 가장 위 (그쪽과 같은 셈) */
      line = y >= pb.b ? sr.top + y - fl >= 112 : bot - (y + hh) - 28 >= 112;   /* 112 = 대사창 높이 (얼굴 · 두 줄) */
    }
    room.lineOk = line;
    c.style.left = Math.round(x * dpr) / dpr + 'px'; c.style.top = Math.round(y * dpr) / dpr + 'px';
  }
  var ROOM_SLOT = { 'btn-mq-0': 'mq0', 'btn-mq-1': 'mq1', 'btn-mq-2': 'mq2', 'btn-mq-3': 'mq3', 'btn-room-counter': 'counter', 'btn-shelf-0': 'shelf0', 'btn-shelf-1': 'shelf1', 'btn-shelf-2': 'shelf2', 'btn-shelf-3': 'shelf3', 'btn-shelf-4': 'shelf4', 'btn-shelf-5': 'shelf5' };
  function roomFocusOn(anchor) {   /* 카드를 띄우기 전에 그 물건 (마네킹 · 계산대 · 선반) 을 화면에 들인다 (바깥 갈래의 scene.roomFocus — 있을 때만) */
    if (!room.key || !roomScene('roomFocus') || !roomScene('roomSlots')) return;
    try { var R = scene.roomSlots(room.key), sl = R && R.slots && R.slots[ROOM_SLOT[anchor]]; if (Array.isArray(sl)) scene.roomFocus(sl[0], sl[2], sl[1]); } catch (e) { console.warn('[app] roomFocus', e); }
  }
  function roomFollow() {   /* 화면이 캐릭터를 따라 움직이니 카드가 떠 있는 동안 자리를 다시 잰다 */
    if (!room.card) return; roomCardPlace(); requestAnimationFrame(roomFollow);
  }
  function roomCard(anchor, cls, label, kids) {
    roomCardClose(); var sc = $('scene'); if (!sc) return null; roomFocusOn(anchor);
    var c = h('div', { id: 'shop-card', class: 'shop-card ' + cls, role: 'group', 'aria-label': label, 'data-anchor': anchor, 'data-npc-avoid': '' }, kids);   /* data-npc-avoid: 대사창이 이 카드를 피해 뜬다 (NPC 갈래) */
    sc.appendChild(c); room.card = c; room.at = performance.now(); roomCardPlace(); requestAnimationFrame(roomFollow); return c;
  }
  function roomEarly(e) { return !(e && e.isTrusted && e.detail === 0) && tapTime(e) - room.at < SHEET_SETTLE; }   /* 카드가 뜬 뒤 0.6 s 안의 누름은 안 받는다 (같은 자리 두 번 톡) */
  function roomBtn(text, cls, fn) { var b = h('button', { type: 'button', class: 'btn sm pressable ' + cls, text: text }); b.addEventListener('click', function (e) { e.stopPropagation(); if (roomEarly(e)) return; var was = room.card, wr = was ? was.getBoundingClientRect() : null; room.tapAt = tapTime(e); fn(b); if (room.card !== was && wr) { room.shutAt = performance.now(); room.shutRect = { l: wr.left - 12, r: wr.right + 12, t: wr.top - 12, b: wr.bottom + 12 }; } }); return b; }   /* 카드가 닫혔거나 다른 카드 (영수증) 로 바뀌었다 → 그 자리의 0.6 s 쉼 */
  function roomTagEl(x, out) { return shopTagSkin(x.owned ? h('span', { class: 'sew-cost own' }, [pxIco('check'), h('span', { class: 'sr-only', text: '가지고 있어' })]) : out ? h('span', { class: 'sew-cost own' }, [h('span', { class: 'shop-tag-txt', text: '내일' })]) : h('span', { class: 'sew-cost' }, [shellAmt(x.price)]), x.owned); }
  function roomTryOff(x) { var f = roomApi('tryOff'), k; if (!f) return false; try { f(x.cat); } catch (e) { console.warn('[app] tryOff', e); return false; } for (k in room.basket) if (room.basket[k].cat === x.cat) delete room.basket[k]; return true; }   /* 벗기가 된 때에만 바구니에서 뺀다 */
  function roomTry(x) {   /* 입어 보기: 같은 갈래에 입어 보던 것은 마네킹으로 돌아간다. 저장 없음 */
    var f = roomApi('tryOn'), k; if (!f) return;
    for (k in room.basket) if (room.basket[k].cat === x.cat && k !== x.key) delete room.basket[k];
    try { f(x.cat, x.id); } catch (e) { console.warn('[app] tryOn', e); return; }
    room.basket[x.key] = { cat: x.cat, id: x.id, tried: true }; roomCardClose(); roomDress(); roomPose('twirl'); roomSayAs('clothes', 'shop.tryon', { item: x.name });
  }
  function roomWear(x) { var f = roomApi('wear'), ok = false; try { ok = f ? f(x.cat, x.id) !== false : setPlayerPart(x.cat, x.id); } catch (e) { console.warn('[app] wear', e); } return ok; }
  function roomTag(i) {   /* 마네킹의 꼬리표 카드: 입어 보기 · 벗기 · (가진 것) 입기. 11-24: 사는 건 계산대 목록에서만 */
    var x = shopStock('clothes').items[i]; if (!x) return;
    var b = room.basket[x.key], tried = !!(b && b.tried), btns = [];
    var other = false, tk; for (tk in room.basket) if (room.basket[tk].tried && room.basket[tk].cat === x.cat && tk !== x.key) other = true;
    if (x.owned) { if (wornOf(x.cat) === x.id && !other) btns.push(h('p', { class: 'shop-card-note', text: '입고 있어' })); else btns.push(roomBtn('입을래', 'sew-yes', function () { roomCardClose(); if (roomWear(x)) { toast(x.name + eulReul(x.name) + ' 입었어'); roomPose('twirl'); } })); }
    else {
      if (tried) btns.push(roomBtn('벗을래', 'sew-no', function () { roomCardClose(); if (roomTryOff(x)) roomDress(); }));
      else if (roomApi('tryOn') && roomApi('tryOff')) btns.push(roomBtn('입어 보기', 'sew-yes', function () { roomTry(x); }));
      btns.push(h('p', { class: 'shop-card-note', text: '계산대에서 살 수 있어' }));
    }
    roomCard('btn-mq-' + i, 'tag', x.name, [shopThumb(x, 64), h('p', { class: 'shop-card-name', text: x.name }), roomTagEl(x), h('div', { class: 'btn-row shop-card-btns' }, btns)]);
  }
  function shopApply(u, r, it, dk) {   /* SHOP.buy 가 돌려준 상태를 저장 칸에 (조개 · 씨앗 · 염료 · 기록) + 이 탭이 막 산 것 표시 */
    u.shells = r.state.shells; u.seeds = r.state.seeds; u.dyes = r.state.dyes; u.shop = r.state.shop;
    shopMineAdd(r.own ? { t: 'got', key: r.own, day: dk, d: -it.price } : it.type === 'seed' ? { t: 'seed', day: dk, n: u.shop.day ? u.shop.day.seeds : 1, d: -it.price } : { t: 'dye' });
  }
  function roomMirror() {   /* 거울: 가까이 들어가 자세 한 번 → 돌아온다 (도중에 방을 나가면 남은 박자는 건너뛴다) */
    if (room.busy) return; room.busy = true; roomCardClose(); var tok = room.gen, here = function () { return tok === room.gen && room.key === 'clothes'; };
    var close = function (on) { if (!roomScene('playerCloseup')) return Promise.resolve(); try { return roomWait(scene.playerCloseup(on)); } catch (e) { return Promise.resolve(); } };
    var free = function () { if (tok === room.gen) room.busy = false; };
    close(true).then(function () { if (!here()) return; return roomPose('pose'); })   /* 12-01 P0-6: 거울 앞 자세가 대답 — 시침의 shop.mirror 줄은 부르지 않는다 (대본은 둔다) */.then(function () { return close(false); }).then(free, free);
  }
  function roomHop(from) {   /* 산 물건이 가방 (조개 꼬리표) 으로 폴짝 — 움직임 줄이기면 없음 */
    var bag = $('btn-bag'), mo = document.documentElement.getAttribute('data-motion');
    if (!from || !bag || bag.hidden || getComputedStyle(bag).visibility === 'hidden' || mo === 'reduce' || (mo !== 'full' && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    var a = from.getBoundingClientRect(), b = bag.getBoundingClientRect(), g = from.cloneNode(true); if (from.getContext && g.getContext) g.getContext('2d').drawImage(from, 0, 0);
    g.classList.add('shop-hop'); g.style.left = a.left + 'px'; g.style.top = a.top + 'px'; document.body.appendChild(g);
    requestAnimationFrame(function () { g.style.transform = 'translate(' + Math.round(b.left + b.width / 2 - a.left - a.width / 2) + 'px,' + Math.round(b.top + b.height / 2 - a.top - a.height / 2) + 'px)'; g.style.opacity = '0.2'; });
    setTimeout(function () { g.remove(); }, 420);
  }
  function roomShelfItem(i) { return shopStock('goods').items[i] || null; }   /* 11-24: 선반은 그날 진열 차례대로 (건물 갈래의 goodsShelf) — 넷째 · 다섯째 선반은 빈 자리 */
  function goodsShelfSync() {   /* 잡화점 선반 그림 = 그날 파는 것 (씨앗은 남은 수만큼 · 다 팔면 빈 선반). 건물 갈래의 scene.goodsShelf — 있을 때만 */
    if (!roomScene('goodsShelf') || !window.SHOP || !S.octopus.name) return;
    try { scene.goodsShelf(shopStock('goods').items.map(function (x) { return x.type === 'seed' ? { type: 'seed', left: x.left } : { type: x.type, hex: x.hex || null, id: x.id }; })); } catch (e) { console.warn('[app] goodsShelf', e); }
  }   /* 건물 갈래의 선반: 짝수 칸 = 씨앗 봉투, 홀수 칸 (1 · 3 · 5) = 그날의 염료 셋 */
  function roomShelf(i) {   /* 잡화점 선반: 그 물건 이름 · 값 · '계산대에서 살 수 있어' (11-24: 사는 건 계산대 목록에서만) */
    var x = roomShelfItem(i); if (!x) return;
    var out = x.type === 'seed' && x.left < 1, nm = x.type === 'dye' ? x.name + ' 염료' : x.name, pic = h('span', { class: 'shop-pic', 'aria-hidden': 'true' }, [x.type === 'seed' ? shopSeedPic() : shopJarPic(x.hex, x.id)]);
    roomCard('btn-shelf-' + i, 'tag', nm, [pic, h('p', { class: 'shop-card-name', text: nm }), roomTagEl(x, out), h('p', { class: 'shop-card-note', text: out ? '오늘은 이게 다야' : '계산대에서 살 수 있어' })]);
  }
  function roomSet(key) {   /* 방이 바뀌었다 (ppol:room). 나갈 때: 안 산 옷은 마네킹으로, 내 옷은 제자리로 */
    key = key === 'clothes' || key === 'goods' ? key : null; if (key === room.key) return;
    var was = room.key, left = 0, k, f = roomApi('tryOff');
    roomCardClose();
    if (was === 'clothes') { for (k in room.basket) if (room.basket[k].tried) { left++; if (f) { try { f(room.basket[k].cat); } catch (e) { console.warn('[app] tryOff', e); } } } if (left) setTimeout(function () { roomSayAs('clothes', 'shop.leave'); }, 0); }
    room.key = key; room.basket = {}; room.busy = false; room.gen = (room.gen | 0) + 1; shopGoing = false;
    if (key === 'clothes') { shopSync(); roomDress(); }
    if (key === 'goods') goodsShelfSync();
    if (key) setTimeout(function () { if (room.key === key) roomSayAs(key, key === 'clothes' ? 'shop.enter' : 'goods.enter'); }, 0);   /* 대사 갈래가 방이 바뀔 때 떠 있던 줄을 접은 다음에 */
  }
  var shopGoing = false;
  function shopGo(kind) {   /* 문 · 진열대: 걸어 들어가기 (바깥 갈래의 APP.goInside). 방 없음 · 못 들어감 · 8 s 안에 답이 없음 → 예전 시트 */
    var go = roomApi('goInside'); if (!go) { openShop(kind); return; }   /* 11-24: 움직임 줄이기여도 방으로 (카페 · 공연장처럼) — 시트는 방이 없을 때 (2D · goInside 가 false) 만 */
    if (shopGoing) return; shopGoing = true;
    var fin = false, done = function (ok) { if (fin) return; fin = true; clearTimeout(tm); shopGoing = false; if (!(ok === true || (ok && ok.ok === true)) && !room.key) setTimeout(function () { if (!room.key) openShop(kind); }, 0); };
    var tm = setTimeout(function () { done(false); }, 8000);
    try { var p = go(kind); if (p && typeof p.then === 'function') p.then(done, function () { done(false); }); else done(p); } catch (e) { console.warn('[app] goInside', e); done(false); }
  }
  function shopRoomInit() {
    document.addEventListener('ppol:room', function (e) { roomSet(e && e.detail ? e.detail.key : null); });
    document.addEventListener('click', function (e) {   /* 방 안 단추 (건물 갈래의 것 — 멀면 그쪽 캡처 처리기가 먼저 걸어가게 하고 닿아서 다시 누른다) */
      var b = e.target && e.target.closest ? e.target.closest('button[id]') : null, m; if (!b || !room.key || !S.octopus.name) return;
      if (room.key === 'clothes') {
        if ((m = /^btn-mq-(\d)$/.exec(b.id))) roomTag(+m[1]);
        else if (b.id === 'btn-room-mirror') roomMirror();
      } else if ((m = /^btn-shelf-(\d)$/.exec(b.id))) roomShelf(+m[1]);
      if (b.id === 'btn-room-counter' || b.id === 'btn-npc-' + room.key) shopListOpen(room.key, 'card');   /* 11-24: 계산대 · 가게 문어 → 목록 (걸어가기는 건물 갈래가 먼저) */
    });
    document.addEventListener('pointerdown', function (e) { var t = e.target; if (room.card && !room.card.contains(t) && !(t && t.closest && t.closest('#npc-box'))) roomCardClose(); }, true);   /* 대사창 (NPC 갈래 — body 에 뜬다) 톡은 말 넘기기라 카드를 접지 않는다 (미용실: 소라가 말하는 동안 대사창을 누르면 목록이 접혔다) */
    document.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !room.card || document.querySelector('dialog[open]')) return; var ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return; roomCardClose(); e.preventDefault(); });   /* 열린 창 · 글 칸이 있으면 그쪽 Esc 가 먼저 */   /* Esc 로도 카드를 접는다 */
    /* 카드 안 단추로 카드가 닫힌 직후 0.6 s: 장면 안 누름 (마네킹 · 선반 단추 · 그림 위 톡) 은 받지 않는다 — 창 (window) 의 잡기 단계라 건물 · 바깥 갈래의 처리보다 먼저 */
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click'].forEach(function (ev) {
      window.addEventListener(ev, function (e) {
        if (!room.key || !(room.shutAt > 0) || (e.isTrusted && e.detail === 0 && ev === 'click')) return;
        var t = e.target, sc = $('scene'); if (!sc || !t || !sc.contains(t) || (room.card && room.card.contains(t))) return;
        var pt = e.changedTouches && e.changedTouches[0] || e.touches && e.touches[0] || e, q = room.shutRect;   /* 닫힌 카드가 있던 자리만 (걷기 손잡이 · 조개 칩 · 밖으로 · 위 단추는 그대로) */
        if (!q || !(pt.clientX >= q.l && pt.clientX <= q.r && pt.clientY >= q.t && pt.clientY <= q.b)) return;
        if (tapTime(e) - room.shutAt < SHEET_SETTLE) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); }
      }, { capture: true, passive: false });
    });   /* 카드 밖을 누르면 접는다 */
    window.addEventListener('resize', roomCardPlace);
    goodsShelfSync(); setTimeout(goodsShelfSync, 1500);   /* 방이 아직 없어도 장면이 기억해 뒀다가 그린다 */
    if (roomScene('inRoom')) { try { roomSet(scene.inRoom()); } catch (e) { /* noop */ } }
  }
  /* 11-24 다섯째 바퀴 · 계산대 목록 (주인: "npc 상점 직원을 두고 계산대로 가면 리스트업된 게 쭈르르 떠서 그걸 담는 걸로 하자 … 조개 얼마 남았는지도 띄워주고". 결정: 두 가게 다 · 사는 건 계산대 목록에서만 · 마네킹 입어 보기는 그대로).
     흐름만 (목록 → 담기 → 한 번에 계산), 생김새는 우리 카드 규칙. 부품 하나 (listOpen) 를 가게 둘이 쓰고, 미용실도 같은 것을 쓴다.
     o = { id: 가게 문어 id, title, host: 'card' (장면 안 카드, anchor 단추 위) | 요소 (시트 몸통), anchor, items() → [{ key, name, price, pic(), max, mark: 'owned' | 'sold' | null, note }],
           buy(lines: [{ x, n }]) → { got: [{ x, n }], paid } (값 · 조개 · 가짐을 그 자리에서 다시 본다), onDone(res) }
     담기는 아무것도 쓰지 않는다. '사기' 를 누른 뒤에만 쓴다 (열린 뒤 0.6 s 안의 누름은 받지 않는다). 닫기 · Esc · 카드 밖 · 방 나가기 = 담은 것은 버린다 */
  var LST = null;
  function listClamp() {   /* 담은 수를 지금의 물건 · 남은 수에 맞춘다 (다른 탭 · 날 바뀜 뒤 — 오늘 남은 것보다 많이 담겨 있지 않게) */
    if (!LST) return; var seen = {};
    LST.o.items().forEach(function (x) { seen[x.key] = 1; var n = LST.cart[x.key] | 0; if (!n) return; var mx = Math.max(0, x.max | 0); if (x.mark || mx < 1) delete LST.cart[x.key]; else if (n > mx) LST.cart[x.key] = mx; });
    Object.keys(LST.cart).forEach(function (k) { if (!seen[k]) delete LST.cart[k]; });
  }
  function listLines() { if (!LST) return []; var out = []; LST.o.items().forEach(function (x) { var n = LST.cart[x.key] | 0; if (n > 0 && !x.mark) out.push({ x: x, n: Math.min(n, Math.max(1, x.max | 0)) }); }); return out; }
  function listTotal() { var t = 0; listLines().forEach(function (l) { t += l.n * l.x.price; }); return t; }
  function listEarly(e) { return !LST || (!(e && e.isTrusted && e.detail === 0) && tapTime(e) - LST.at < SHEET_SETTLE); }
  function listBtn(text, cls, label, fn) { var b = h('button', { type: 'button', class: 'btn sm pressable ' + cls, text: text }); if (label) b.setAttribute('aria-label', label); b.addEventListener('click', function (e) { e.stopPropagation(); if (listEarly(e)) return; fn(b, e); }); return b; }
  function listSay(msg) { if (!LST) return; LST.msg = msg || ''; if (LST.msgEl) { LST.msgEl.textContent = ''; if (msg) setTimeout(function () { if (LST && LST.msgEl && LST.msg === msg) LST.msgEl.textContent = msg; }, 30); } }   /* 알림 줄은 늘 같은 자리 (aria-live) — 같은 말도 다시 읽히게 비웠다 채운다 */
  function listAdd(x, d, el) {   /* 담기 · 빼기. 담으면 조개가 모자라는 것은 안 담고 (값이 흔들리고) 한 줄 */
    if (!LST || x.mark) return; listClamp(); var n = LST.cart[x.key] | 0, max = Math.max(1, x.max | 0), nx = clamp(n + d, 0, max);
    if (nx === n) { if (d > 0 && n >= max) listSay(max === 1 && !x.qty ? '' : '오늘은 이게 다야'); return; }
    if (nx > n) { var swap = 0; if (x.group) listLines().forEach(function (l) { if (l.x.group === x.group && l.x.key !== x.key) swap += l.n * l.x.price; });   /* 갈래마다 하나: 이걸 담으면 빠질 같은 갈래 것은 빼고 센다 (값 있는 새 색 A 를 담은 채 B 로 바꿀 때 A 값까지 더해 '모자라' 던 것) */
      var need = listTotal() - swap + (nx - n) * x.price, have = shopU().shells; if (need > have) { listSay('조개가 ' + (need - have) + '개 모자라'); var t = document.querySelector('#shop-list [data-key="' + x.key + '"] .ls-price'); furnShake(t || el); listHook('onShort', x, need - have); return; } }
    if (nx && x.group) LST.o.items().forEach(function (y) { if (y.group === x.group && y.key !== x.key) delete LST.cart[y.key]; });   /* 갈래마다 하나 (머리 모양 · 색) */
    LST.cart[x.key] = nx; if (!nx) delete LST.cart[x.key]; listSay(''); listHook('onChange'); listRender();   /* 12-01 (캐릭터 갈래 검토): 미리 입혀 본 (onChange — 미용실) 뒤에 줄을 그린다 — 머리 모양 줄 그림 (itemThumb) 이 지금 입어 보는 색으로 (예전엔 한 번 늦게: 하늘빛을 골라도 모양 그림은 금발) */
    if (nx > n) listHook('onPick', x);
  }
  function listHook(name, a, b) { var f = LST && LST.o[name]; if (typeof f === 'function') { try { f(a, b); } catch (e) { console.warn('[app] list ' + name, e); } } }   /* 목록을 쓰는 쪽의 고리 (onChange · onPick 담은 것 · onShort 모자란 것 · 모자란 수) */
  function listHead() {   /* 머리: 가게 문어 얼굴 · 제목 · 조개 (늘 같은 마디 — 바뀌는 글만 바꾼다) */
    var o = LST.o, who = typeof NPCR !== 'undefined' && NPCR && typeof NPCR.who === 'function' ? NPCR.who(o.id) : null, face = null;
    if (who && typeof npcFace === 'function') { try { face = h('canvas', { class: 'ls-face', 'aria-hidden': 'true' }); npcFace(face, who); } catch (e) { face = null; } }
    LST.purseEl = h('p', { class: 'bag-line shop-purse ls-purse', 'aria-live': 'polite' });
    return h('div', { class: 'ls-head' }, [face, h('p', { class: 'ls-title', text: o.title }), LST.purseEl]);
  }
  function listPurse() {   /* 조개 · 담으면 남는 수: 바뀐 때만 글을 바꾼다 (낭독기가 한 번 읽는다) */
    if (!LST || !LST.purseEl) return; var u = shopU(), total = listTotal(), key = u.shells + '|' + total;
    if (LST.purseKey === key) return; LST.purseKey = key; var el = LST.purseEl; el.textContent = '';
    el.appendChild(shellAmt(u.shells)); if (total) el.appendChild(h('span', { class: 'ls-left', text: ' · 담으면 ' + Math.max(0, u.shells - total) + ' 남아' }));
  }
  function listBody() {   /* 바뀌는 몸: 줄 · 단추 */
    var o = LST.o, total = listTotal(), lines = listLines(), items = o.items(), kids = [];
    var ul = h('ul', { class: 'ls-list', 'aria-label': o.title });
    if (!items.length) ul.appendChild(h('li', { class: 'ls-empty', text: '오늘은 이게 다야' }));
    items.forEach(function (x) {
      var n = Math.min(LST.cart[x.key] | 0, Math.max(1, x.max | 0)), multi = !!x.qty || (x.max | 0) > 1, pic = h('span', { class: 'ls-pic', 'aria-hidden': 'true' }, [x.pic ? x.pic() : null]);
      var tag = x.mark === 'owned' ? h('span', { class: 'ls-price stamp' }, [pxIco('check'), h('span', { class: 'sr-only', text: '가지고 있어' })]) : x.mark === 'sold' ? h('span', { class: 'ls-price stamp', text: '내일' }) : !x.price ? null : h('span', { class: 'ls-price' }, [shellAmt(x.price)]);   /* 값 없는 것은 값표 없이 */
      var name = h('span', { class: 'ls-name' }, [h('span', { text: x.name }), x.note ? h('span', { class: 'ls-note', text: x.note }) : null]), li;
      if (multi && !x.mark) {
        var cnt = ' (지금 ' + n + '개)', mi = listBtn('−', 'ls-minus', x.name + ' 하나 빼기' + cnt, function () { listAdd(x, -1); }), pl = listBtn('+', 'ls-plus', x.name + ' 하나 더' + cnt, function (b) { listAdd(x, 1, b); });
        if (!n) mi.disabled = true;
        li = h('li', { class: 'ls-item qty' + (n ? ' on' : ''), 'data-key': x.key }, [pic, name, tag, h('span', { class: 'ls-qty' }, [mi, h('span', { class: 'ls-n', 'aria-hidden': 'true', text: String(n) }), pl])]);
      } else {
        var row = h('button', { type: 'button', class: 'ls-row pressable', 'aria-pressed': String(!!n) }, [pic, name, tag, h('span', { class: 'ls-check', 'aria-hidden': 'true' }, n ? [pxIco('check')] : [])]);
        if (x.mark) { row.setAttribute('aria-disabled', 'true'); row.classList.add('off'); }
        row.addEventListener('click', function (e) { if (listEarly(e)) return; if (x.mark) { listSay(x.mark === 'owned' ? (x.group ? '지금 이거야' : '이미 가지고 있어') : '오늘은 이게 다야'); return; } listAdd(x, n ? -1 : 1, row); });
        li = h('li', { class: 'ls-item' + (n ? ' on' : '') + (x.mark ? ' off' : ''), 'data-key': x.key }, [row]);
      }
      ul.appendChild(li);
    });
    kids.push(ul);
    var bt = o.buyText || '사기', buy = listBtn(bt, 'sew-yes ls-buy', null, function () { listBuy(); });
    if (!total && lines.length) buy.disabled = false;   /* 값이 없는 것 (지금 가진 머리 모양 · 색 바꾸기) */
    else if (total) { buy.textContent = ''; buy.appendChild(h('span', { text: bt + ' ' })); buy.appendChild(shellAmt(total)); buy.setAttribute('aria-label', bt + ' 조개 ' + total + '개 · ' + lines.map(function (l) { return l.x.name + (l.n > 1 ? ' ' + l.n + '개' : ''); }).join(' · ')); } else buy.disabled = true;
    kids.push(h('div', { class: 'btn-row shop-card-btns ls-btns' }, [listBtn('닫기', 'sew-no ls-close', null, function () { if (LST && !LST.card) { var sh = $('shop-sheet'); if (sh && sh.open) { sh.close(); return; } } listClose(true); }), buy]));   /* 시트에선 '닫기' = 시트를 닫는다 */
    return kids;
  }
  function listRender(first) {   /* 줄 · 단추만 다시 그린다 (머리 · 알림 줄은 그대로 — 낭독기가 바뀐 글만 읽게). 포커스는 같은 단추로 돌아간다. 영수증 중이면 그리지 않는다 */
    if (!LST || LST.done) return; listClamp();
    var host = LST.host, ae = document.activeElement, fk = null, fc = null;
    if (ae && host.contains(ae)) { var li = ae.closest('[data-key]'); fk = li ? li.dataset.key : null; fc = ['ls-row', 'ls-plus', 'ls-minus', 'ls-buy', 'ls-close'].filter(function (c) { return ae.classList.contains(c); })[0] || null; }
    if (!LST.bodyEl) { host.textContent = ''; host.appendChild(listHead()); LST.bodyEl = h('div', { class: 'ls-body' }); host.appendChild(LST.bodyEl); LST.msgEl = h('p', { class: 'ls-msg', role: 'status', 'aria-live': 'polite' }); host.appendChild(LST.msgEl); LST.btnsEl = h('div', { class: 'ls-foot' }); host.appendChild(LST.btnsEl); }
    var sc = LST.bodyEl.querySelector('.ls-list'), top = sc ? sc.scrollTop : 0, kids = listBody();
    LST.bodyEl.textContent = ''; LST.bodyEl.appendChild(kids[0]); LST.btnsEl.textContent = ''; LST.btnsEl.appendChild(kids[1]);
    var sc2 = LST.bodyEl.querySelector('.ls-list'); if (sc2) sc2.scrollTop = top;
    listPurse();
    if (LST.card) roomCardPlace();
    var f = null;
    if (fc) { f = fk ? host.querySelector('[data-key="' + fk + '"] .' + fc) : host.querySelector('.' + fc); if (f && f.disabled && fc === 'ls-minus') f = host.querySelector('[data-key="' + fk + '"] .ls-plus'); if (f && f.disabled) f = host.querySelector('.ls-close'); }
    if (first) f = host.querySelector('.ls-row:not(.off), .ls-plus');
    if (f) f.focus({ preventScroll: true });
  }
  function listOpen(o) {
    listClose(); var box;
    if (o.host === 'card' && o.anchor === 'btn-room-counter' && npcNow) npcEnd(false);   /* 12-02 (점검 S1) — 가게 계산대만 (미용실은 앉으며 하는 말이 목록과 같이 간다 — 갈래 S 의 lineOk): 계산대 톡이 플레이어의 다음 일 — 들어올 때의 직원 말이 남아 아래 대사창으로 밀려 목록의 닫기 · 사기 줄을 덮고, 사기 톡이 말 넘기기로 먹히던 것. 목록의 말은 NPC.gate 그대로 */
    if (o.host === 'card') { box = roomCard(o.anchor, 'list' + (o.seeMe ? ' see-me' : ''), o.title, []); if (!box) return null; }
    else { box = o.host; if (!box) return null; }
    box.id = o.host === 'card' ? 'shop-card' : box.id; var inner = h('div', { id: 'shop-list', class: 'shop-list' }); box.appendChild(inner);
    LST = { o: o, cart: {}, at: performance.now(), msg: '', host: inner, card: o.host === 'card' ? box : null };
    listRender(true); return inner;
  }
  function listClose(byTap) {   /* 담은 것은 버린다 (조개는 그대로). 장면 카드였으면 포커스는 그 단추 (계산대 · 의자) 로 */
    if (!LST) return; var L = LST; LST = null; clearTimeout(L.rcT);
    var back = L.card && document.activeElement && L.card.contains(document.activeElement) ? $(L.o.anchor) : null;
    if (L.card && room.card === L.card) roomCardClose(byTap); else if (L.card && L.card.parentNode) L.card.remove(); else if (L.host && L.host.parentNode) L.host.remove();
    if (back && !back.hidden && back.offsetParent) back.focus({ preventScroll: true });
    if (L.o.onClose && !L.done) { try { L.o.onClose(); } catch (e) { console.warn('[app] list close', e); } }
  }
  function listBuy() {   /* '사기': 담은 것을 한 번에. 값 · 조개 · 가짐은 buy 가 다시 본다. 같은 카드가 영수증으로 1.5 s */
    if (!LST || LST.done) return; var L = LST; listClamp(); var lines = listLines(), total = listTotal(), u = shopU();
    if (!lines.length) return;
    if (total > u.shells) { listSay('조개가 ' + (total - u.shells) + '개 모자라'); furnShake(L.host.querySelector('.ls-buy')); listHook('onShort', null, total - u.shells); return; }
    var had = u.shells, res = null; try { res = L.o.buy(lines); } catch (e) { console.warn('[app] list buy', e); }
    if (!res || !res.got || !res.got.length) { listSay('못 샀어'); listRender(); return; }
    L.cart = {}; L.done = true; u = shopU();
    var paid = had - u.shells, rows = res.got.map(function (g) { return h('li', {}, [h('span', { class: 'shop-rc-name', text: g.x.name + (g.n > 1 ? ' ' + g.n + '개' : '') }), g.x.price ? shellAmt(g.n * g.x.price) : null]); });
    var names = res.got.map(function (g) { return g.x.name + (g.n > 1 ? ' ' + g.n + '개' : ''); }).join(' · ');
    var sum = h('p', { class: 'shop-rc-sum', tabindex: '-1' }, [h('span', { class: 'sr-only', text: names + ' · ' })].concat(paid > 0 ? [shellAmt(paid), h('span', { text: ' 냈어' })] : [h('span', { text: '바꿨어' })]));   /* 12-01 (UI 피로 P0-5): 낭독기는 이 합계 줄 (포커스) 로 읽는다 — 산 물건 이름도 함께 (눈에는 위 영수증 줄이 보임) */
    L.host.textContent = ''; L.bodyEl = L.msgEl = L.btnsEl = L.purseEl = null;
    [h('div', { class: 'shop-rc-top' }, [shopSpr('ui.receipt', 0, 32), h('p', { class: 'bag-line shop-purse ls-purse' }, [shellAmt(u.shells)])]), h('ul', { class: 'shop-rc-list' }, rows), sum].forEach(function (k) { L.host.appendChild(k); });   /* 영수증의 조개 수는 세어 내리지만 낭독기에는 한 번만 (live 아님 — 합계 줄로 포커스) */
    if (L.card) { L.card.classList.add('receipt'); roomCardPlace(); }
    sum.focus({ preventScroll: true });
    var n = L.host.querySelector('.shop-purse .shell-n'); if (n) shopCount(had, u.shells, n);
    /* 12-01 (UI 피로 P0-5): '… 샀어 / 바꿨어' 알림은 지웠다 — 같은 자리의 영수증 카드와 직원 대본 한 줄이 이미 말한다 (값 낸 순간 셋 → 둘) */
    if (L.o.onDone) { try { L.o.onDone(res, paid); } catch (e) { console.warn('[app] list done', e); } }
    L.rcT = setTimeout(function () { if (LST !== L) return; var back = L.card ? $(L.o.anchor) : null; listClose(); if (back && !back.hidden && back.offsetParent) back.focus({ preventScroll: true }); if (L.o.after) L.o.after(); }, 1500);   /* 가게 주인이 말하는 동안 보이게 */
  }
  /* 가게 둘의 목록 */
  function shopListItems(kind) {
    var st = shopStock(kind).items, tried = {};
    if (kind === 'clothes') { for (var k in room.basket) if (room.basket[k].tried) tried[k] = 1; }
    return st.map(function (x) {
      if (kind === 'clothes') return { key: x.key, name: x.name, price: x.price, max: 1, mark: x.owned ? 'owned' : null, note: tried[x.key] ? '입어 보는 중' : '', cat: x.cat, id: x.id, pic: function () { return shopThumb(x, 48); } };
      return { key: x.key, name: x.type === 'dye' ? x.name + ' 염료' : x.name, price: x.price, max: x.type === 'seed' ? x.left : 9, qty: true,   /* 잡화는 늘 − + (남은 수가 하나여도) */ mark: x.type === 'seed' && x.left < 1 ? 'sold' : null, type: x.type, id: x.id, hex: x.hex, pic: function () { return x.type === 'seed' ? shopSeedPic() : shopJarPic(x.hex, x.id); } };
    });
  }
  function shopListBuy(kind, lines) {
    var u = shopU(), dk = todayKey(), got = [], paid0 = u.shells;
    lines.forEach(function (l) {
      var x = null, done = 0; shopStock(kind).items.forEach(function (s) { if (s.key === l.x.key) x = s; }); if (!x) return;
      for (var i = 0; i < l.n; i++) {
        var r = SHOP.buy(kind === 'clothes' ? { shells: u.shells, seeds: u.seeds, dyes: u.dyes, shop: u.shop, owned: shopOwned(u, shopCat()) } : { shells: u.shells, seeds: u.seeds, dyes: u.dyes, shop: u.shop }, kind, x, dk);
        if (!r.ok) break;
        if (r.own) { var A = shopApi(); try { if (!A || A.ownItem(x.cat, x.id) === false) break; } catch (e) { console.warn('[app] ownItem', e); break; } u = shopU(); }
        shopApply(u, r, x, dk); done++;
      }
      if (done) got.push({ x: l.x, n: done });
    });
    if (got.length) { save(); renderBagChip(); }
    return { got: got, paid: paid0 - u.shells };
  }
  function shopListOpen(kind, host) {   /* host: 'card' (방 안 계산대) | 시트 몸통 */
    var who = typeof NPCR !== 'undefined' && NPCR && NPCR.who ? NPCR.who(kind) : null;
    return listOpen({ id: kind, title: who && who.name ? who.name + '의 계산대' : '계산대', host: host, anchor: 'btn-room-counter',
      items: function () { return shopListItems(kind); },
      buy: function (lines) { return shopListBuy(kind, lines); },
      onDone: function (res, paid) {
        if (kind === 'clothes') { res.got.forEach(function (g) { var b = room.basket[g.x.key]; if (b && b.tried) { roomWear(g.x); delete room.basket[g.x.key]; } }); roomDress(); if (room.key) roomPose('pose'); }
        else { if (room.key) { var p = LST && LST.host.querySelector('.shop-rc-top canvas'); roomHop(p); } goodsShelfSync(); }
        if (room.key) roomSayAs(kind, 'shop.pay'); else shopSay('shop.thanks');   /* 12-01 (P0-5): 조개 수 ({shells}) 는 안 넘긴다 — 영수증이 같은 수를 이미 보인다 (값을 안 넘기면 값 없는 줄) */
      },
      after: function () { if (host !== 'card') renderShop(); else { var cb = $('btn-room-counter'); if (cb && !cb.hidden) cb.focus({ preventScroll: true }); } } });
  }
  /* 11-24 마을 미용실 (주인 결정: 미용사 문어 · 의자 · 거울, 앉으면 머리 모양 · 색 목록, 조개로 바꿈, 새 색은 미용실에서만 팔고 한 번 산 색은 옷장에서도 바꿈).
     의자 · 방은 건물 갈래 (앉으면 document 'ppol:salon-seat' { on }), 새 색의 값 · 가진 색 기록은 캐릭터 갈래 (APP.salonCatalogue · APP.salonBuy — 아직 없으면 지금 있는 모양 · 색만, 바꾸기는 공짜).
     같은 계산대 목록 부품. 고르면 앉은 채로 미리 입혀 보고 (캐릭터 갈래의 tryOn — 받는 갈래만), '바꾸기' 를 누르기 전엔 아무것도 쓰지 않는다. 일어나면 목록과 미리 보기는 접는다.
     미용사 소라의 대본 (NPC 갈래의 열쇠, docs/NPC.md): 앉을 때 salon.sit · 색을 고를 때 salon.pick { color } · 색이 모자랄 때 salon.short { need } · 색을 바꾼 뒤 salon.after.
     색 이야기 (병 · 칠) 라 머리 모양만 고르거나 바꿀 때는 말하지 않는다. salon.leave (나갈 때) 는 방을 나가는 쪽이 부른다 */
  var SALON_KINDS = [['hairColor', '머리 색'], ['hair', '머리 모양']];   /* 색이 먼저 (미용실에서만 파는 새 색 · 미용사 대본도 색 이야기 — 카드가 줄어도 처음 보이게) */
  function salonItems() {
    var A = window.APP, cat = null, P = playerParts(), out = [], cur = S.settings.player || {};
    try { cat = A && typeof A.salonCatalogue === 'function' ? A.salonCatalogue() : null; } catch (e) { cat = null; }
    SALON_KINDS.forEach(function (k) {
      var list = cat && Array.isArray(cat[k[0] === 'hair' ? 'styles' : 'colors']) ? cat[k[0] === 'hair' ? 'styles' : 'colors'] : (P[k[0]] || []).map(function (x) { return { id: x.id, name: x.name, hex: x.hex, price: 0, owned: true }; });
      list.forEach(function (x) {
        if (!x || typeof x.id !== 'string') return;
        var price = x.owned ? 0 : Math.max(0, x.price | 0), worn = cur[k[0]] === x.id;
        out.push({ key: k[0] + ':' + x.id, group: k[0], id: x.id, name: x.name || x.id, price: price, max: 1, mark: worn ? 'owned' : null, note: worn ? '지금' : (price ? '' : k[1]), hex: x.hex,
          pic: function () { if (k[0] === 'hairColor' && x.hex) { var sw = h('span', { class: 'sew-sw ls-swatch' }); sw.style.background = x.hex; return sw; } return lookCanShot() ? shopThumb({ cat: k[0], id: x.id }, 48).firstChild || null : null; } });
      });
    });
    return out;
  }
  function salonPreview() {   /* 담은 것 (갈래마다 하나) 을 앉은 채로 미리 — 받는 갈래만 */
    var on = roomApi('tryOn'), off = roomApi('tryOff'); if (!on || !off || !LST || LST.o.id !== 'stylist') return;
    var want = {}; listLines().forEach(function (l) { want[l.x.group] = l.x.id; });
    SALON_KINDS.forEach(function (k) { try { if (want[k[0]]) on(k[0], want[k[0]]); else off(k[0]); } catch (e) { /* 그 갈래는 미리 보기를 안 받는다 */ } });
  }
  function salonUnpreview() { var off = roomApi('tryOff'); if (off) SALON_KINDS.forEach(function (k) { try { off(k[0]); } catch (e) { /* noop */ } }); }
  function salonBuyLines(lines) {
    var u = shopU(), A = window.APP, got = [], paid0 = u.shells;
    lines.forEach(function (l) {
      var x = l.x;
      if (x.price > 0) {   /* 새 색: 캐릭터 갈래가 값을 받아 '가짐' 에 적는다 (그 함수가 없으면 · 입을 수 없는 것이면 팔지 않는다) */
        if (!(A && typeof A.salonBuy === 'function') || u.shells < x.price || !(playerParts()[x.group] || []).some(function (q) { return q.id === x.id; })) return;
        var ok = false; try { ok = A.salonBuy(x.group, x.id) !== false; } catch (e) { console.warn('[app] salonBuy', e); }
        if (!ok) return; u = shopU(); u.shells = Math.max(0, u.shells - x.price);
        var dk = todayKey(); u.shop.got[x.key] = dk;   /* 영수증 ('hairColor:id' → 산 날, 옷과 같은 칸): 다른 탭의 저장이 이것을 모르면 값과 함께 다시 얹는다 (shopSync) */
        shopMineAdd({ t: 'got', key: x.key, day: dk, d: -x.price, salon: [x.group, x.id] });
        setPlayerPart(x.group, x.id); got.push({ x: x, n: 1 }); return;   /* 값을 냈으면 산 것 (입히기가 안 돼도 영수증에 — 가진 색은 옷장에서도 바꾼다) */
      }
      if (setPlayerPart(x.group, x.id)) got.push({ x: x, n: 1 });
    });
    if (got.length) { save(); renderBagChip(); }
    return { got: got, paid: paid0 - u.shells };
  }
  function salonOpen() {
    var who = typeof NPCR !== 'undefined' && NPCR && NPCR.who ? NPCR.who('stylist') : null;
    listOpen({ id: 'stylist', title: (who && who.name ? who.name + ' · ' : '') + '머리 색 · 모양', host: 'card', anchor: 'btn-salon-chair', buyText: '바꾸기', seeMe: true,
      items: salonItems, buy: salonBuyLines,
      onChange: salonPreview,
      onPick: function (x) { if (x.group === 'hairColor') salonSay('salon.pick', { color: x.name }); },
      onShort: function (x, need) { if (x ? x.group === 'hairColor' : listLines().some(function (l) { return l.x.group === 'hairColor' && l.x.price > 0; })) salonSay('salon.short', { need: need }); },
      onDone: function (res, paid) { salonUnpreview(); roomPose('pose'); if (res.got.some(function (g) { return g.x.group === 'hairColor'; })) roomSayAs('stylist', 'salon.after', { shells: paid }); },
      onClose: salonUnpreview });
  }
  function salonSay(key, vars) { if (LST && LST.o.id === 'stylist' && LST.card && !LST.done && !room.lineOk) return; roomSayAs('stylist', key, vars); }   /* 목록이 떠 있는 동안: 대사창이 카드 반대쪽에 설 자리가 없으면 말하지 않는다 (roomCardPlace 가 잰다 — 가로 화면 · 아주 작은 폰). 영수증 (done) 뒤의 말은 그대로 */
  function salonSaySettled(key) {   /* 카드가 자리를 잡은 뒤에 말한다 — 앉는 폴짝 동안 카드가 내 캐릭터를 따라 옮겨 가서, 그 전에 뜬 대사창이 처음 자리 (카드 위) 에 남았다. 세 프레임 그대로면 (길어야 1.5 s). 그 사이 목록을 접었으면 말하지 않는다 */
    var L = LST, last = '', same = 0, t0 = performance.now();
    (function tick() {
      if (!L || LST !== L || L.done || Object.keys(L.cart).length || L.msg) return;   /* 그 사이 벌써 골랐거나 (담기 · 모자람 한 줄) 했으면 인사는 건너뛴다 — 늦은 인사가 고른 색 줄 (salon.pick · short) 을 접었다 */
      var r = L.card ? L.card.getBoundingClientRect() : null, k = r ? [Math.round(r.left), Math.round(r.top), Math.round(r.height)].join() : '';
      same = k === last ? same + 1 : 0; last = k;
      if ((same >= 3 && room.lineOk) || performance.now() - t0 > 1500) { salonSay(key); return; }   /* 자리를 잡았는데 대사창 자리가 아직 없으면 (폴짝 앞 자리 · 화면이 아직 돌아가는 중) 1.5 s 까지 더 기다린다 — 그때도 없으면 salonSay 가 건너뛴다 */
      requestAnimationFrame(tick);
    })();
  }
  document.addEventListener('ppol:salon-seat', function (e) { var on = !!(e && e.detail && e.detail.on); if (on) { salonOpen(); salonSaySettled('salon.sit'); } else if (LST && LST.o.id === 'stylist') listClose(); else salonUnpreview(); });   /* 목록이 먼저 자리를 잡은 뒤에 말한다 (대사창이 카드를 비켜 선다) */   /* 일어나면: 목록이 이미 접혔어도 (영수증 뒤 · 다른 길) 미리 보기는 벗긴다 (안 산 색이 남지 않게 — 두 번 벗겨도 그대로) */
  ['ppol:room', 'ppol:room-leaving'].forEach(function (ev) { document.addEventListener(ev, function () { if (LST && LST.o.id === 'stylist') listClose(); }); });   /* 앉은 채 '밖으로' (키보드 — 장면이 일어남을 보내지 않는다): 방을 나서면 목록 · 미리 보기를 접는다 (마당 위에 카드가 남아 '바꾸기' 가 되던 것) */
  window.addEventListener('click', function (e) { var t = e.target; if (LST && LST.o.id === 'stylist' && t && t.closest && t.closest('#btn-room-exit')) listClose(); }, true);   /* 키보드로 '밖으로' (누름 없이 click 만): 걸어 나가는 동안에도 카드가 남지 않게 (장면의 room-leaving 은 들어온 동안 한 번뿐) */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(shopInit, 0); }); else setTimeout(shopInit, 0);


  /* [7-C] 카페 (메뉴 · 레코드 · 레시피 선물) */
  /* 11-24 (주인: "뚜루 관련 메세지도 아래에 띄우면 사용자가 보는 화면에 거슬리는 거 같아서 (게임 할 때는 자꾸 아래에 글자가 떠서 신경쓰였음) 위에 띄우도록"):
     문어 이야기 알림 (산책 행 알림 · 산책을 맺는 한 줄 · 문어 상태와 대답 알림 · '돌아왔어' 쪽지) 은 화면 위 — 위 띠 (상태 줄 · 아이콘 · 데모 · D+N · 조개) 밑, 그 밖의 위 물건 (달리기 점수 띠 · NPC 대사 · 쪽지) 과 안 겹치게.
     다른 알림 (가게 · 카페 · 밭) 은 예전처럼 아래 */
  function octToast(msg, raw) { toast(msg, raw, true); }
  function toastTopOff(t) { setTimeout(function () { if (!t.classList.contains('show')) t.classList.remove('top'); }, 400); }   /* 사라지는 동안 자리가 튀지 않게 조금 뒤에 */
  /* 자리 규칙 (갈래 U 에 넘김 — wip/round7/reports/C-r5.md '위 알림 자리'):
     ① 화면 맨 위 (8px + 안전 영역) 에서 시작해 위 띠 (상태 줄 · 오른쪽 위 단추 묶음 · '데모' 꼬리표 · D+N · 조개 칩 · 저장 경고 · 떠 있는 '데모' 설명 말풍선 #tip) 밑 8px 로.
     ② 그 아래 움직이는 것 — 먹는 동안의 큰 요리 그림 (#meal-close), N 의 마을 문어 말상자 (#npc-box), 장면 안 카드 (data-npc-avoid: S 의 계산대 목록 · 꼬리표 · 영수증 카드, F 의 콘테스트 카드 · 쇼 띠 — 공연장에선 위쪽), F 의 심사 점수 카드 (.ct-wplac), '돌아왔어' 쪽지 —
        와 8px 띄워 겹치지 않는 가장 위 틈. 틈이 없으면 그것들 밑. 화면 밖으로는 안 나간다.
     ③ 화면을 다 덮는 창 (달리기 · 좁은 화면의 콘테스트 시트) 안이면 그 창의 위 띠 (.rn-top · .ct-band) 와 그 안의 말상자만 본다. 비치는 창 (표지판 고르기) 은 뒤의 위 띠를 그대로 본다.
     ④ 떠 있는 동안 0.25 초마다 다시 잰다 (topWatch) — 뒤에 뜬 말상자 · 카드도 피한다 */
  function topSafe() { try { return cookSafe().t || 0; } catch (e) { return 0; } }   /* 화면 위 안전 영역 (노치 · 섬) */
  function topClear(left, right, skip, page, hh) {   /* [left, right] 가로 칸에 높이 hh 가 들어갈 가장 위 y (뷰포트 px). page = 열린 창은 보지 않는다 (장면 안 쪽지 — 창 밑에 있다) */
    var vh = window.innerHeight, vw = window.innerWidth, host = page ? null : openDialog(), hr = host ? host.getBoundingClientRect() : null;
    var full = !!hr && hr.top <= 1 && hr.left <= 1 && hr.bottom >= vh - 1 && hr.right >= vw - 1;   /* 화면을 다 덮는 창 (달리기 · 좁은 화면의 콘테스트 시트): 그 뒤의 위 띠는 안 보이니 창의 위 띠만 */
    if (full && /^(transparent|rgba\(0, 0, 0, 0\))$/.test(getComputedStyle(host).backgroundColor)) full = false;   /* 비치는 창 (표지판 고르기 #travel-pick) 은 뒤의 위 띠가 그대로 보인다 */
    var shown = function (e) {
      if (!e || e === skip || e.hidden || (skip && skip.contains && skip.contains(e))) return null;
      var r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return null;
      var cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) return null;
      return r.right > left - 4 && r.left < right + 4 ? r : null;   /* 가로로 겹치는 것만 */
    };
    var els = full ? [] : ['status', 'scene-ctl', 'brain-tag', 'day-n', 'btn-bag', 'quest-pill', 'save-warn', 'meal-close'].map(function (id) { return $(id); });   /* meal-close = 먹는 동안의 큰 요리 그림 (장면 위쪽 가운데) */
    var tip = $('tip'); if (!full && tip && tip.classList.contains('show')) els.push(tip);   /* '데모' · 등불 설명 말풍선 (떠 있을 때만) */
    if (host) [].push.apply(els, host.querySelectorAll('.rn-top, .ct-band'));   /* 창의 위 띠: 달리기 점수 띠 · 콘테스트 간판 띠 */
    var band = els.slice();   /* 12-02 (점검 C1): 위 띠만 — 아래 칸이 막혔을 때 돌아갈 자리 */
    var talk = ['npc-box', 'npc-tag', 'back-note'].map(function (id) { return $(id); }).filter(function (e) { return e && (!full || host.contains(e)); });
    [].push.apply(els, talk);   /* 12-09 (점검 N2): 말상자 위의 이름표 ('이름 · 대본' — 상자 밖 26px) 도. 말상자는 위 알림을 피하지 않는다 (npcPlace · npcBubble) — 피하는 쪽은 이쪽 하나 */
    if (!full) [].push.apply(els, document.querySelectorAll('#scene [data-npc-avoid], #ct-world .ct-wplac'));
    /* 12-09 (점검 N2): 말하는 마을 문어의 몸 둘레도 (npcPlace 의 '머리 둘레' 와 같은 칸, 머리 위 끝까지) — 말풍선 밑으로 비킨 알림이 말하는 문어를 가리지 않게 */
    var spk = null;
    if (!full && npcNow && npcNow.ln) { var me = npcWhere(npcNow.ln.id); if (me) spk = { left: me.sx - 40, right: me.sx + 40, top: Math.min(me.hy, me.sy - 50), bottom: me.sy + 40 }; }
    var h = Math.max(0, hh || 0);
    var slot = function (list) {   /* 가장 위 틈: 겹치는 것이 있으면 그 밑으로 내려 다시 본다 (위 띠도 같은 식 — 쌓인 2D 배치처럼 위 띠가 화면 위에 없으면 화면 맨 위에) */
      var rs = list.map(shown).filter(Boolean), y = 8 + topSafe(), moved = true, guard = 0;
      if (list === els && spk && spk.right > left - 4 && spk.left < right + 4) rs.push(spk);
      while (moved && guard++ < 32) {
        moved = false;
        rs.forEach(function (r) { if (r.bottom + 8 > y && r.top - 8 < y + h) { y = r.bottom + 8; moved = true; } });
      }
      return y;
    };
    var y = slot(els);
    /* 12-02 (점검 C1 — 주인 11-24 '문어 알림은 위에'): 긴 카드 (가게 · 미용실 목록) 가 위 띠부터 큰 단추 위까지 차면 카드 밑 틈이 화면 아래 — 알림이 큰 단추 · 스틱을 덮었다.
       그 자리가 아래 조작 (보이는 #stick · #btn-go) 에 닿으면 위 띠 바로 밑으로 돌아간다 (카드 머리 줄을 2.5 초 덮는다 — 알림은 누름을 받지 않는다) */
    if (!full) {
      var low = ['stick', 'btn-go'].map(function (id) { return shown($(id)); }).filter(Boolean);
      if (y > vh * 0.6 || low.some(function (r) { return y + h + 8 > r.top; })) y = slot(band.concat(talk));   /* 12-09 (점검 N2 검토): 위 띠 + 말상자 · 이름표 · 쪽지 — 위로 비킨 말상자를 덮지 않게 (말하는 문어 몸 둘레는 빼서 다시 아래로 떨어지지 않게) */   /* 화면 아래쪽 (60 % 밑) 도 — 큰 단추가 카드 동안 숨어 있어도 (U card-up) 알림은 위에 */
    }
    return Math.max(8, Math.min(y, vh - h - 8));
  }
  var topTick = 0;
  function topWatch() {   /* 위 알림 · 쪽지가 떠 있는 동안만 돈다 (0.25 초) */
    if (topTick) return;
    topTick = setInterval(function () {
      var t = $('toast'), n = $('back-note'), on = false;
      if (t && t.classList.contains('show') && t.classList.contains('top')) { toastTopPlace(t, true); on = true; }
      if (n && !n.hidden && layoutOne()) { noteTopPlace(true); on = true; }
      if (!on) { clearInterval(topTick); topTick = 0; }
    }, 250);
  }
  function toastTopPlace(t, tick) {
    var vw = window.innerWidth, w = t.offsetWidth, left = (vw - w) / 2, dpr = window.devicePixelRatio || 1;
    var v = Math.round(topClear(left, left + w, t, false, t.offsetHeight) * dpr) / dpr + 'px';
    if (t.style.getPropertyValue('--toast-t') !== v) t.style.setProperty('--toast-t', v);
    if (!tick && !t.classList.contains('show')) { t.style.transition = 'none'; void t.offsetWidth; t.style.transition = ''; }   /* 위에서 내려오며 나타나게: 숨은 자리를 한 번에 위쪽 (css #toast.top) 으로 — 아니면 아래 알림의 숨은 자리 (아래쪽) 에서 전환이 이어져 밑에서 올라왔다 */
    if (!tick) topWatch();
  }
  function noteTopPlace(tick) {   /* '돌아왔어' 쪽지: 장면 왼쪽 위 (위 띠 밑) */
    var n = $('back-note'), sc = $('scene'); if (!n || n.hidden || !sc) return;
    if (!layoutOne()) { n.style.removeProperty('--note-t'); return; }   /* 쌓인 2D 배치: 쪽지는 예전 자리 (장면 아래 왼쪽 — css). 위 자리는 한 화면 배치에서만 */
    var sr = sc.getBoundingClientRect(), r = n.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    var v = Math.round(Math.max(8, topClear(r.left, r.right, n, true, n.offsetHeight) - sr.top) * dpr) / dpr + 'px';
    if (n.style.getPropertyValue('--note-t') !== v) n.style.setProperty('--note-t', v);
    if (!tick) topWatch();
  }
  window.addEventListener('resize', function () { noteTopPlace(); toastRefit(); });
  (function () { var bn = document.getElementById('back-note'); if (bn && window.ResizeObserver) new ResizeObserver(function () { noteTopPlace(); toastRefit(); }).observe(bn); })();   /* 쪽지 글은 조금 뒤에 채워진다 (noteBack) — 폭이 바뀌면 다시 (조개 칩 밑으로) */
  /* 11-21 카페 (docs/CAFE.md): 규칙은 js/cafe.js (CAFE), 음악은 js/cafe-music.js (CAFE_MUSIC). 여기는 화면만.
     - 카운터 단추 (#btn-cafe-counter, 갈래 V — 없을 수 있다) → 메뉴 시트 → 물음 ('시킬래') 뒤에만 조개가 나간다 (재봉틀과 같은 확인 줄 · 같은 0.6초 규칙).
     - 시킨 것은 화면 아래 쟁반 (#cafe-tray) 에 그림으로 나온다. 케이크 · 꼬치는 세 번 톡으로 먹는다. 다 먹으면 갈래 T 의 APP.recipeEat (없으면 세기만 한다 — 없는 레시피를 받았다고 말하지 않는다).
     - 지킴이의 말은 갈래 N 의 APP.npcSay 만 (없으면 아무 말도 대신 지어내지 않는다).
     - 레코드 (#btn-cafe-lp → #lp-sheet): 재킷을 누르면 판이 돈다. 소리는 '소리 켜기' 가 켜져 있을 때만 — 꺼져 있으면 판만 돌고 스피커 그림 단추가 켜기를 권한다 (누르는 것은 플레이어).
       카페 (마을) 를 벗어나거나, 부엌 · 달리기를 열거나, 탭을 숨기면 멈춘다. */
  var cafeNew = null;   /* 방금 도장이 찍힌 메뉴 (다음에 메뉴를 열 때 그 도장만 반짝) */
  var cafeAsk = null, cafeAskAt = 0, cafeSeated = false, cafeWatch = 0, cafeLp = { id: null, sound: false, room: false, ang: 0, arm: 0, spin: 0, watch: 0, vol: -1 };
  function cafeState() { var u = userState(); u.cafe = CAFE.normalize(u.cafe); return u.cafe; }
  function cafeAdopt(mineS, R) {   /* adoptRemote: 이 탭 것과 받은 것을 합친다 (큰 수 · 선물 합집합 · 쟁반은 받은 쪽). 받은 쪽이 모자랐으면 다음 틱에 저장 */
    if (!window.CAFE || !isObj(R)) return;
    var a = isObj(mineS) && isObj(mineS.user) ? mineS.user.cafe : null, b = isObj(R.user) ? R.user.cafe : null;
    if (!isObj(a)) return;
    var m = CAFE.adopt(a, b), changed = !isObj(b) || JSON.stringify(m) !== JSON.stringify(CAFE.normalize(JSON.parse(JSON.stringify(b))));
    if (!isObj(R.user)) R.user = {};
    R.user.cafe = m;
    setTimeout(function () { try { if (changed) save(); if (cafeSeated) renderCafeTray(); } catch (e) { console.warn('[app] cafe save', e); } }, 0);
  }
  function cafeApi(name) { return window.APP && typeof window.APP[name] === 'function' ? window.APP[name] : null; }
  function cafeSay(key, vars) { var f = cafeApi('npcSay'); if (f) { try { var p = f('cafe', key, vars || {}); if (p && typeof p.catch === 'function') p.catch(function () {}); } catch (e) { console.warn('[cafe] npcSay', e); } } }
  function cafeScene(name, arg) { if (scene && typeof scene[name] === 'function') { try { var p = scene[name](arg); if (p && typeof p.catch === 'function') p.catch(function () {}); return true; } catch (e) { console.warn('[cafe] ' + name, e); } } return false; }
  function cafeUnit(k) { var d = window.devicePixelRatio || 1; return Math.max(1, Math.round(k * d)) / d; }   /* 그림 1px = 기기 px 의 정수 배 */
  /* 그림 한 장 → canvas (그림 px 그대로, CSS 크기는 정수 배). cols = 왼쪽부터 남길 열 수 (먹은 만큼 오른쪽이 사라진다) */
  function cafeCanvas(spr, want, cols) {
    var c = document.createElement('canvas'), k = cafeUnit(Math.max(1, Math.floor(want / spr.w)));
    c.width = spr.w; c.height = spr.h; c.className = 'cafe-pic'; c.setAttribute('aria-hidden', 'true');
    c.style.width = (spr.w * k) + 'px'; c.style.height = (spr.h * k) + 'px';
    var g = c.getContext('2d'), im = g.createImageData(spr.w, spr.h); im.data.set(spr.d);
    if (cols != null && cols < spr.w) for (var y = 0; y < spr.h; y++) for (var x = Math.max(0, cols); x < spr.w; x++) im.data[(y * spr.w + x) * 4 + 3] = 0;
    g.putImageData(im, 0, 0);
    return c;
  }
  function cafeSpr(sprId, artId) { var s = null; try { s = window.COOK_SPR && typeof COOK_SPR.get === 'function' ? COOK_SPR.get(sprId, 0) : null; } catch (e) { s = null; } return s || CAFE.art(artId); }
  /* 11-21 콘텐츠 다듬기 (주인: "탭같은 느낌으로 축약하지 말고 … 개별 콘텐츠 같은 느낌"; wip/round7/briefs/CONTENT.md): 카페 방 (갈래 W 의 방 · V 의 가구) 안에서는 창이 아니라 방에서 일이 벌어진다.
     칠판 (#btn-cafe-menu) → 칠판 확대 카드 = 메뉴 → 시키기 → 지킴이가 잠깐 일하고 (김) 받는 자리에 쟁반 → 카운터 단추로 집어 든다 → 내 자리까지 들고 가 내려놓고 앉는다 → 식탁 위 접시를 누를 때마다 한 입 →
     다 먹으면 도장 카드에 도장 · 세 번째에 레시피 → 레코드 구석 (#btn-cafe-lp): 선반 확대 카드에서 재킷을 고르면 방의 판이 돈다 → 일어나기 · 문으로 끝. 먹다 만 접시는 식탁에서 기다린다.
     카드는 #scene 안의 보통 요소 (#cafe-card — dialog 가 아니다). 방이 없으면 (2D · 방 함수 없음) 예전 시트 · 쟁반이 그대로 열린다. 규칙 (값 · 세기 · 선물 · 두 탭 · 음악) 은 그대로.
     무엇이 끊어도 (걸어 나감 · 문 · 숨은 탭) 저장된 사실만 남는다: 값을 낸 음식은 기록의 쟁반에 있고, 다음에 방에 들어오면 식탁에 놓여 있다 */
  var cafeRoom = { stage: null, t: 0, plateT: 0, card: null, opener: null, cardT: 0 };   /* stage: null | 'brew' | 'ready' | 'carry' | 'eat' · card: null | 'menu' | 'lp' | 'stamp' */
  function cafeIn() { try { return !!scene && typeof scene.inRoom === 'function' && scene.inRoom() === 'cafe'; } catch (e) { return false; } }
  function cafeRoomOK() { return cafeIn() && typeof scene.project === 'function' && typeof scene.spriteProp === 'function' && !!$('cafe-card'); }   /* 방 안의 연출을 다 할 수 있는가 (하나라도 없으면 예전 쟁반) */
  function cafeSlot(key) {
    try { var s = scene.roomSlots('cafe'), q = s && ((s.slots && s.slots[key]) || (s.spots && s.spots[key]) || s[key]); if (Array.isArray(q))   /* 갈래 W: { slots: { 열쇠: [x, y, z, face] }, spots: { 열쇠: { x, y, z } } } — 옛 꼴 (열쇠가 바로) 도 받는다 */ return { x: +q[0] || 0, y: +q[1] || 0, z: +q[2] || 0 }; if (q && typeof q.x === 'number') return { x: q.x, y: +q.y || 0, z: +q.z || 0 }; } catch (e) { /* 자리 없음 */ }
    return null;
  }
  function cafeFocus(key) { if (!scene || typeof scene.roomFocus !== 'function') return; var q = cafeSlot(key); if (q) { try { scene.roomFocus(q.x, q.z, q.y); } catch (e) { console.warn('[cafe] roomFocus', e); } } }
  function cafeProp(name, key, id, frame) { if (!scene || typeof scene.spriteProp !== 'function') return; try { scene.spriteProp(name, key ? cafeSlot(key) : null, id || null, frame | 0); } catch (e) { console.warn('[cafe] spriteProp', e); } }
  function cafeCarryPic(id) { if (scene && typeof scene.playerCarry === 'function') { try { scene.playerCarry(id, 0); } catch (e) { console.warn('[cafe] playerCarry', e); } } }
  function cafeHas(id) { try { return !!(window.COOK_SPR && COOK_SPR.info && COOK_SPR.info(id)); } catch (e) { return false; } }
  function cafePlateId(it) { var a = it.drink ? 'cafe.cup' : 'table.' + it.id; return cafeHas(a) ? a : it.spr; }   /* 먹는 단계 그림 (갈래 A — 프레임 0..3) 이 있으면 그것, 없으면 메뉴 그림 */
  function cafePlate() {   /* 식탁 위 접시를 기록대로 (없으면 치운다) */
    var c = cafeState(), tr = c.tray, it = tr && CAFE.item(tr.id);
    if (!it || !cafeIn()) { cafeProp('cafe-plate', null); cafePlateBtn(false); return; }
    cafeProp('cafe-plate', 'table', cafePlateId(it), it.bites - tr.left);
    cafePlateBtn(tr.left > 0, it);
  }
  function cafePlateBtn(on, it) {   /* 접시를 누르는 단추: 장면 위에 식탁 자리를 따라다닌다 (scene.project) */
    var b = $('btn-cafe-plate'); if (!b) return;
    if (!on) { b.hidden = true; if (cafeRoom.plateT) { clearInterval(cafeRoom.plateT); cafeRoom.plateT = 0; } return; }
    b.setAttribute('aria-label', it.name + (it.drink ? ' 마시기' : ' 먹기'));
    var place = function () {
      var q = cafeSlot('table'), xy = null; try { xy = q && scene.project(q.x, q.y, q.z); } catch (e) { xy = null; }
      if (!xy || !cafeIn()) { b.hidden = true; return; }
      b.style.transform = 'translate(' + Math.round(xy.x - 28) + 'px,' + Math.round(xy.y - 44) + 'px)'; b.hidden = false;
    };
    place(); if (!cafeRoom.plateT) cafeRoom.plateT = setInterval(place, 100);
  }
  function cafePuff(key, n) {   /* 김 · 부스러기 몇 알 (꾸밈): 방 자리 위에 */
    var sc = $('scene'), q = cafeSlot(key), xy = null; if (!sc || !q || reduced()) return;
    try { xy = scene.project(q.x, q.y, q.z); } catch (e) { xy = null; } if (!xy) return;
    for (var i = 0; i < n; i++) {
      var el = h('i', { class: 'cafe-crumb' + (key === 'keeper' ? ' steam' : ''), 'aria-hidden': 'true' });
      el.style.left = Math.round(xy.x + (i - (n - 1) / 2) * 6) + 'px'; el.style.top = Math.round(xy.y - (key === 'keeper' ? 30 : 12)) + 'px';
      el.style.setProperty('--dx', ((i - (n - 1) / 2) * (key === 'keeper' ? 3 : 9)) + 'px'); el.style.setProperty('--dy', (-12 - (i % 3) * 8) + 'px'); el.style.animationDelay = (key === 'keeper' ? i * 180 : 0) + 'ms';
      sc.appendChild(el); (function (x) { setTimeout(function () { if (x.parentNode) x.parentNode.removeChild(x); }, 1400); })(el);
    }
  }
  function cafeBrew() {   /* 시킨 뒤: 지킴이가 잠깐 일한다 → 받는 자리에 쟁반 */
    var c = cafeState(), it = c.tray && CAFE.item(c.tray.id); if (!it) return;
    cafeRoom.stage = 'brew'; cafeSay('cafe.order', { dish: it.name }); cafePuff('keeper', 5);
    clearTimeout(cafeRoom.t);
    cafeRoom.t = setTimeout(function () {
      if (cafeRoom.stage !== 'brew' || !cafeIn()) return;
      cafeRoom.stage = 'ready'; cafeProp('cafe-tray', 'pickup', cafePlateId(it), 0);   /* 11-24 (검증): 받는 자리에는 시킨 음식 · 잔 그대로 (작다) — 쟁반 그림은 장면에서 세워진 빈 판자로 보여 지킴이를 가렸다 */
      var cb = $('btn-cafe-counter'); if (cb) { if (cb._name == null) cb._name = cb.getAttribute('aria-label') || ''; cb.setAttribute('aria-label', '쟁반 가져가기'); }
      cafeSay('cafe.serve', { dish: it.name });
    }, reduced() ? 300 : 1500);
  }
  function cafeCounterName() { var cb = $('btn-cafe-counter'); if (cb && cb._name != null) { cb.setAttribute('aria-label', cb._name); cb._name = null; } }
  /* 11-22 (검증): 걷기가 막히면 (가구에 걸림 · 길 없음) cafeSit 이 false 로 끝나거나 끝나지 않는다 → 12초 뒤에는 못 앉은 것으로 본다.
     못 앉으면 서서 먹는다 (sitFail): 값을 낸 음식은 언제나 먹을 수 있어야 한다 */
  var CAFE_SIT_MS = 12000;
  function cafeCupWhenSeated() {   /* 장면이 앉힌 뒤 (폴짝이 끝난 뒤) 에 잔을 놓는다 — 마시는 중일 때만. 6초 안에 앉지 않으면 그만 */
    var n = 0; clearInterval(cafeRoom.cupT);
    cafeRoom.cupT = setInterval(function () {
      if (++n > 30 || !cafeIn() || !cafeSeated) { clearInterval(cafeRoom.cupT); return; }
      if (!cafeSceneSeated()) return;
      clearInterval(cafeRoom.cupT); var c0 = cafeState(), it0 = c0.tray && CAFE.item(c0.tray.id); if (it0 && it0.drink && CAFE.pending(c0)) cafeScene('cafeCup', true);
    }, 200);
  }
  function cafeSceneSeated() { try { return !!(scene && typeof scene.cafeSeated === 'function' && scene.cafeSeated()); } catch (e) { return false; } }
  function cafeTrySit(cb) {
    var done = false, fin = function (ok) { if (done) return; done = true; clearTimeout(tm); if (!ok) cafeRoom.sitFail = true; cb(!!ok); }, tm = setTimeout(function () { fin(cafeSceneSeated()); }, CAFE_SIT_MS), s = null;   /* 11-22 (검증 둘째): 한도가 와도 장면이 이미 앉혔으면 앉은 것 — 느린 화면에서 걷기 · 폴짝이 한도를 넘어도 상태와 그림이 같게 */
    if (!scene || typeof scene.cafeSit !== 'function') { fin(false); return; }
    try { s = scene.cafeSit(true); } catch (e) { s = null; }
    if (s && typeof s.then === 'function') s.then(function (ok) { fin(ok); }, function () { fin(false); }); else fin(false);
  }
  function cafeCarry() {   /* 쟁반을 집어 들고 내 자리로: 앉으면 내려놓는다. 걷다 끊겨도 음식은 식탁에 놓인다 (값을 낸 것이 사라지지 않게) */
    var c = cafeState(), it = c.tray && CAFE.item(c.tray.id); if (!it) { cafeRoom.stage = null; return; }
    cafeRoom.stage = 'carry'; cafeCounterName(); cafeProp('cafe-tray', null); cafeCarryPic(cafePlateId(it));
    cafeRoom.sitFail = false;
    var down = function (ok) {
      if (cafeRoom.stage !== 'carry') return;
      cafeCarryPic(null); cafeRoom.stage = 'eat'; cafeSeated = (!!ok || cafeSceneSeated()) && cafeIn(); if (cafeSeated) cafeRoom.sitFail = false;
      cafePlate(); if (cafeSeated && it.drink) cafeCupWhenSeated();
      if (cafeSeated) cafeFocus('table');   /* 11-24 (검증): 앉은 뒤 화면을 내 자리로 (줄인 움직임에서는 걷기 · 앉기가 한 번에 끝나 화면이 칠판에 머물러 접시가 잘렸다) */
      if (!cafeWatch) cafeWatch = setInterval(cafeTick, 400);
    };
    cafeTrySit(down);
  }
  function cafeCounterTap() {   /* 카운터 단추: 쟁반이 나와 있으면 집어 든다 · 만드는 중이면 기다린다 · 아니면 메뉴 */
    if (cafeRoomOK()) { if (cafeRoom.stage === 'ready') { cafeCarry(); return; } if (cafeRoom.stage === 'brew' || cafeRoom.stage === 'carry') return; }
    openCafe();
  }
  function cafePlateTap() {   /* 접시: 앉아 있으면 한 입, 서 있으면 먼저 앉는다 */
    if (!cafeRoomOK()) return;
    if (!cafeSeated && !cafeRoom.sitFail) { cafeSeatTap(); return; }   /* 서 있으면 먼저 앉는다 — 앉기가 막혔으면 (sitFail) 서서 먹는다 */
    cafeBite();
  }
  /* 카드 (#cafe-card): 방 안 물건의 확대 — 칠판 (menu) · 레코드 선반 (lp) · 도장 카드 (stamp, 잠깐 떴다 사라진다) */
  function cafeCardOpen(mode, opener) {
    var card = $('cafe-card'), body = $('cafe-card-body'); if (!card || !body) return false;
    var sb = $('cafe-body'), lb = $('lp-body'); if (sb) sb.textContent = ''; if (lb) lb.textContent = '';   /* 같은 id 가 두 군데 생기지 않게 시트 쪽은 비운다 */
    clearTimeout(cafeRoom.cardT);
    cafeRoom.card = mode; cafeRoom.opener = opener || document.activeElement; card.setAttribute('data-mode', mode); card.setAttribute('aria-label', mode === 'lp' ? '레코드 선반' : mode === 'stamp' ? '도장 카드' : '메뉴 칠판');
    var cl = $('cafe-card-close'); if (cl) cl.hidden = mode === 'stamp';
    /* 갈래 W 의 roomFocus (있으면): 카드가 뜨기 전에 그 물건 (칠판 · 레코드 선반) 을 화면 위쪽으로 민다 — 카드 위로 대상이 보이게 */
    if (mode !== 'stamp' && scene && typeof scene.roomFocus === 'function') { var fq = cafeSlot(mode === 'lp' ? 'lp' : 'menu'); if (fq) { try { scene.roomFocus(fq.x, fq.z, fq.y); } catch (e) { console.warn('[cafe] roomFocus', e); } } }
    if (mode === 'menu') { cafeAsk = null; renderCafe(); } else if (mode === 'lp') renderLp(); else cafeStampCard();
    var sc = $('scene'), go = $('btn-go'), sr = sc && sc.getBoundingClientRect(), gr = go && go.getBoundingClientRect();
    card.style.bottom = 'auto';   /* 도장 카드는 작게 위쪽에 (아래 변을 잡으면 세로로 늘어난다) */
    card.hidden = false; cafeCardPlace(); cafeCardFollow();
    if (mode !== 'stamp') { var f = body.querySelector('button'); if (f) { try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } } }
    return true;
  }
  /* 11-24 (검증): 카드는 내 캐릭터의 화면 상자를 덮지 않는 첫 자리에 (가게 카드 roomCardPlace 와 같은 차례: 대상 위 → 아래 → 캐릭터 위 → 아래 → 옆), 상태 줄 아래 · 큰 단추 위 칸 안에서.
     화면이 캐릭터를 따라 움직이니 열려 있는 동안 매 프레임 다시 잰다 */
  function cafeCardPlace() {
    var c = $('cafe-card'), sc = $('scene'); if (!c || c.hidden || !sc) return;
    var dpr = window.devicePixelRatio || 1, sr = sc.getBoundingClientRect(), w = c.offsetWidth, hh = c.offsetHeight;
    var a = cafeRoom.card === 'lp' ? $('btn-cafe-lp') : cafeRoom.card === 'menu' ? $('btn-cafe-menu') : null, ar = a && !a.hidden ? a.getBoundingClientRect() : null;
    if (ar && !(ar.width > 0)) ar = null;
    var stE = $('status'), str = stE && stE.offsetParent ? stE.getBoundingClientRect() : null, gor = goRect();   /* [7-U] 11-28 P0-2 */
    var sb = str && str.top <= sr.top + 8 && str.bottom > sr.top ? str.bottom : sr.top, gt = gor && gor.height > 0 && gor.top > sr.top && gor.top < sr.bottom ? gor.top : sr.bottom;
    var top = sb - sr.top + 8, bot = gt - sr.top - 8, X0 = 8, X1 = Math.max(8, sr.width - w - 8), Y1 = Math.max(top, bot - hh), cx = clamp((ar ? ar.left + ar.width / 2 - sr.left : sr.width / 2) - w / 2, X0, X1);
    var pb = null;
    try { if (scene && typeof scene.player === 'function' && typeof scene.project === 'function') { var pi = scene.player(), ph = pi && pi.height || 1.5, f = pi && pi.at ? scene.project(pi.at[0], 0, pi.at[2]) : null, hd = f ? scene.project(pi.at[0], ph, pi.at[2]) : null;
      if (f && hd && isFinite(f.x) && isFinite(hd.y)) { var half = Math.max(24, (f.y - hd.y) * 0.45); pb = { l: f.x - half, r: f.x + half, t: hd.y - 8, b: f.y + 4 }; } } } catch (e) { pb = null; }
    var hit = function (x, y) { return pb && x < pb.r && x + w > pb.l && y < pb.b && y + hh > pb.t; };
    var cands = [];
    if (cafeRoom.card === 'stamp') cands.push([cx, top]);
    if (ar) cands.push([cx, ar.top - sr.top - hh - 8], [cx, ar.bottom - sr.top + 8]);
    if (pb) cands.push([cx, pb.t - hh - 8], [cx, pb.b + 8], [pb.l - w - 8, (top + bot - hh) / 2], [pb.r + 8, (top + bot - hh) / 2]);
    cands.push([cx, Y1], [cx, top]);
    var x = cx, y = Y1, ok = false;
    for (var i = 0; i < cands.length && !ok; i++) { var tx = cands[i][0], ty = cands[i][1]; if (tx < X0 - 0.5 || tx > X1 + 0.5 || ty < top - 0.5 || ty > Y1 + 0.5 || hit(tx, ty)) continue; x = tx; y = ty; ok = true; }
    if (!ok && pb) { var above = pb.t - top, below = bot - pb.b; y = above > below ? top : Y1; }   /* 어디에도 다 들어가지 않으면 더 넓은 쪽 끝에 (조금이라도 덜 가리게) */
    c.style.left = Math.round(x * dpr) / dpr + 'px'; c.style.top = Math.round(y * dpr) / dpr + 'px';
    c.setAttribute('data-clear', ok ? '1' : '0');
  }
  function cafeCardFollow() { if (cafeRoom.followR) return; var step = function () { cafeRoom.followR = 0; var c = $('cafe-card'); if (!c || c.hidden) return; cafeCardPlace(); cafeRoom.followR = requestAnimationFrame(step); }; cafeRoom.followR = requestAnimationFrame(step); }
  function cafeCardClose(quiet) {
    var card = $('cafe-card'), body = $('cafe-card-body'); if (!card || card.hidden) { cafeRoom.card = null; return; }
    clearTimeout(cafeRoom.cardT); card.hidden = true; if (body) body.textContent = ''; cafeAsk = null;
    var op = cafeRoom.opener; cafeRoom.card = null; cafeRoom.opener = null;
    if (!quiet && op && op.focus && document.contains(op) && !op.hidden) { try { op.focus({ preventScroll: true }); } catch (e) { op.focus(); } }
  }
  function cafeStampCard() {   /* 다 먹은 뒤: 도장 카드가 잠깐 뜬다 (도장 셋 + 레시피 카드 그림 — 글자 없음) */
    var body = $('cafe-card-body'); if (!body) return; var c = cafeState(), id = cafeNew, it = id && CAFE.item(id), n = it ? CAFE.dots(c, id) : -1; if (n < 0) return;
    var dots = h('span', { class: 'cafe-dots big', 'aria-hidden': 'true' });
    for (var i = 0; i < CAFE.GIFT_AT; i++) dots.appendChild(h('i', { class: (i < n ? 'on' : '') + (i === n - 1 ? ' new' : '') || null }));
    dots.appendChild(cafeCanvas(cafeSpr('cafe.card', 'card'), 32));
    var eatId = 'eat.' + it.id, big = null; try { big = cafeHas(eatId) ? COOK_SPR.get(eatId, 3) : null; } catch (e) { big = null; }   /* 빈 접시 큰 그림 (갈래 A) 이 있으면 그것 */
    body.textContent = ''; body.appendChild(h('div', { class: 'cafe-stampcard' }, [cafeCanvas(big || cafeSpr(it.spr, it.id), 64), dots, h('span', { class: 'sr-only', text: it.name + ', 세 번 가운데 ' + n + '번 먹었어' })]));
    cafeNew = null;
  }
  function cafeRoomEnter() {   /* 방에 들어왔다: 먹다 만 접시가 식탁에서 기다린다 */
    var c = cafeState(); cafeRoom.stage = null; cafeRoom.sitFail = false;
    if (CAFE.pending(c) && cafeRoomOK()) { cafeRoom.stage = 'eat'; cafePlate(); }
  }
  function cafeRoomLeave() {   /* 방을 나갔다 (문 · 빠른 이동 · 무엇이든): 연출을 걷고 자리를 끝낸다. 기록은 그대로 */
    clearTimeout(cafeRoom.t); cafeRoom.stage = null; cafeCounterName(); cafeCardClose(true);
    cafeProp('cafe-tray', null); cafeProp('cafe-plate', null); cafePlateBtn(false); cafeCarryPic(null);
    if (cafeLp.id && cafeLp.room) lpStop();
    if (cafeSeated) cafeStand(); else { var c = cafeState(); CAFE.leave(c); }
  }

  /* 11-21 UI 둘째 다듬기 (주인: "ui가 너무 조잡한데"): 시트 맨 위는 그곳의 그림 띠 (벽 · 선반 · 카운터) — 지킴이 초상 (갈래 N 의 npcFace, 없으면 비움) 이 왼쪽, 오른쪽은 kind 에 따라 조개 주머니.
     그림은 그림 px 2 = 화면 px (기기 px 정수 배). kind: 'menu' 선반에 잔 · 병, 'lp' 선반에 레코드 등 */
  function cafeBand(kind, right) {
    var u = cafeUnit(2), W = Math.ceil(Math.min(600, window.innerWidth) / u), H = 48, d = new Uint8ClampedArray(W * H * 4), x, y, i;
    function px(x0, y0, c) { if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H) return; var k = (y0 * W + x0) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; }
    function box(x0, y0, w, hh, c) { for (var yy = y0; yy < y0 + hh; yy++) for (var xx = x0; xx < x0 + w; xx++) px(xx, yy, c); }
    var WALL = [233, 210, 168], WALL2 = [220, 194, 148], WOOD = [138, 90, 58], WOODL = [185, 138, 90], WOODD = [96, 58, 38], INK = [59, 42, 38];
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) px(x, y, x % 14 === 0 ? WALL2 : WALL);
    box(0, 0, W, 2, WOODD);                                             /* 천장 몰딩 */
    var sx = Math.round(W * 0.56), sw = W - sx - 6;                      /* 선반: 오른쪽 벽 (판자 4 + 그림자 2) */
    box(sx, 20, sw, 2, WOODL); box(sx, 22, sw, 2, WOOD); box(sx, 24, sw, 1, WALL2);
    var COL = [[214, 69, 80], [244, 234, 216], [120, 180, 90], [96, 150, 180], [246, 214, 120], [86, 84, 100], [232, 190, 170]];
    for (i = 0, x = sx + 3; x < sx + sw - 6; i++) {
      var c = COL[i % COL.length];
      if (kind === 'lp') { var w1 = 2 + (i % 2); box(x, 9, w1, 11, c); px(x, 9, INK); x += w1 + 1; if (i % 5 === 4) x += 2; }   /* 꽂힌 레코드 등 */
      else if (i % 3 === 2) { box(x, 12, 5, 8, c); box(x + 1, 10, 3, 2, INK); x += 9; }                                        /* 병 */
      else { box(x, 15, 6, 5, [244, 234, 216]); box(x, 15, 6, 1, c); px(x + 6, 17, [244, 234, 216]); x += 10; }                 /* 잔 */
    }
    box(Math.round(W * 0.3), 2, 1, 8, INK); box(Math.round(W * 0.3) - 3, 10, 7, 3, [246, 214, 120]); box(Math.round(W * 0.3) - 4, 13, 9, 1, WOODD);   /* 등 */
    box(0, 38, W, 2, WOODL); box(0, 40, W, 1, WOOD); box(0, 41, W, 7, WOODD);                                                  /* 카운터: 윗판 + 앞판 */
    for (x = 6; x < W; x += 18) box(x, 42, 1, 6, WOOD);
    var cv = cafeCanvas({ w: W, h: H, d: d }, W * 2); cv.classList.add('cafe-band-pic');
    var kids = [cv];
    if (typeof npcFace === 'function' && NPCR && typeof NPCR.who === 'function') {
      try { var who = NPCR.who('cafe'); if (who) { var face = h('canvas', { class: 'cafe-keeper', 'aria-hidden': 'true' }); npcFace(face, who); kids.push(face); } } catch (e) { console.warn('[cafe] keeper', e); }
    }
    if (right) kids.push(right);
    return h('div', { class: 'cafe-band' }, kids);
  }
  function cafeTag(price) { return h('span', { class: 'cafe-cost cafe-tag' }, [shellAmt(price)]); }   /* 가격표: 구멍 난 꼬리표 */
  function renderCafe() {
    var inCard = cafeRoom.card === 'menu', sel = inCard ? '#cafe-card-body' : '#cafe-body', body = document.querySelector(sel); if (!body) return; var u = userState(), c = cafeState(), frag = document.createDocumentFragment();
    var purse = inCard ? h('p', { class: 'bag-line cafe-purse in-card' }, [shellAmt(u.shells)]) : null;   /* 방 안에서는 지킴이 · 카운터가 방에 서 있다 — 카드는 칠판과 (맨 아래 줄의) 조개 주머니만 */
    if (!inCard) frag.appendChild(cafeBand('menu', h('p', { class: 'bag-line cafe-purse' }, [shellAmt(u.shells)])));
    if (cafeAsk) {
      var it = CAFE.item(cafeAsk), early = function (e) { return !(e && e.isTrusted && e.detail === 0) && tapTime(e) - cafeAskAt < SHEET_SETTLE; };
      var by = h('button', { type: 'button', class: 'btn sm pressable sew-yes', text: '시킬래', 'aria-describedby': 'cafe-ask-line' }), bn = h('button', { type: 'button', class: 'btn sm pressable sew-no', text: '그만', 'aria-describedby': 'cafe-ask-line' });
      by.addEventListener('click', function (e) { if (early(e)) return; var id = cafeAsk; cafeAsk = null; if (id) cafeBuy(id); });
      bn.addEventListener('click', function (e) { if (early(e)) return; cafeAsk = null; renderCafe(); sewFocus(sel + ' .cafe-menu', 0); });
      /* 물음 = 칠판 위 주문 쪽지: 접시 그림 + 한 줄 + 단추 둘 */
      frag.appendChild(h('div', { class: 'cafe-board' }, [h('div', { class: 'sew-ask cafe-slip', role: 'group', 'aria-labelledby': 'cafe-ask-line' }, [
        h('span', { class: 'cafe-slip-pic' }, [cafeCanvas(cafeSpr(it.spr, it.id), 64)]),
        h('p', { class: 'sew-ask-line', id: 'cafe-ask-line' }, [h('span', { text: it.name + ' · ' }), shellAmt(it.price), h('span', { text: ' 시킬까?' })]), h('div', { class: 'btn-row sew-ask-btns' }, [bn, by])])]));
    } else {
      /* 칠판 (분필 테두리) 에 이름과 가격표, 그 아래 카운터에 접시 셋, 카운터 앞판에 도장 카드 (도장 셋 + 레시피 카드 — 글자 없음) */
      var row = h('div', { class: 'cafe-menu cafe-board', role: 'group', 'aria-label': '메뉴' });
      CAFE.MENU.forEach(function (it, idx) {
        var n = CAFE.dots(c, it.id), kids = [h('span', { class: 'cafe-name', text: it.name }), cafeTag(it.price), h('span', { class: 'cafe-plate' }, [cafeCanvas(cafeSpr(it.spr, it.id), 64)])];
        if (n >= 0) {
          var dots = h('span', { class: 'cafe-dots', 'aria-hidden': 'true' });
          for (var i = 0; i < CAFE.GIFT_AT; i++) dots.appendChild(h('i', { class: (i < n ? 'on' : '') + (cafeNew === it.id && i === n - 1 ? ' new' : '') || null }));
          dots.appendChild(cafeCanvas(cafeSpr('cafe.card', 'card'), 16));
          kids.push(dots); kids.push(h('span', { class: 'sr-only', text: ', 세 번 가운데 ' + n + '번 먹었어' }));
        } else kids.push(h('span', { class: 'cafe-dots none', 'aria-hidden': 'true' }));
        var b = h('button', { type: 'button', class: 'cafe-item pressable' }, kids);
        b.style.setProperty('--i', String(idx));
        b.addEventListener('click', function () { cafePick(it.id, b); });
        row.appendChild(b);
      });
      frag.appendChild(row); cafeNew = null;
    }
    if (purse) frag.appendChild(purse);
    body.textContent = ''; body.appendChild(frag);
  }
  function cafePick(id, btn) {   /* 메뉴 칸을 눌렀다 — 여기서는 아무것도 쓰지 않는다 */
    var u = userState(), it = CAFE.item(id); if (!it || cafeAsk) return;
    if (u.shells < it.price) { var miss = it.price - u.shells; furnShake(btn && btn.querySelector('.cafe-cost')); toast([h('span', { 'aria-hidden': 'true' }, [shellAmt(miss), ' 모자라']), h('span', { class: 'sr-only', text: '조개가 ' + miss + '개 모자라' })]); return; }
    cafeAsk = id; cafeAskAt = performance.now(); renderCafe(); sewFocus((cafeRoom.card === 'menu' ? '#cafe-card-body' : '#cafe-body') + ' .sew-ask', 0);
  }
  function cafeBuy(id) {   /* '시킬래' 를 누른 뒤에만: 조개를 다시 확인하고 쓴다 */
    var u = userState(), c = cafeState(), r = CAFE.order(c, id, u.shells, todayKey());
    if (!r.ok) { renderCafe(); return; }
    u.shells -= r.cost; save(); renderBagChip();
    var sh = $('cafe-sheet'); if (sh && sh.open) sh.close();
    if (cafeRoom.card === 'menu' && cafeRoomOK()) { cafeCardClose(); cafeBrew(); return; }   /* 방 안: 지킴이가 만들고 쟁반이 나온다 */
    cafeCardClose(true);
    cafeServe(true);
  }
  function cafeServe(fresh) {   /* 자리에 앉고 쟁반을 낸다 */
    var c = cafeState(), it = c.tray && CAFE.item(c.tray.id);
    cafeSeated = true;
    /* 갈래 V 의 자리: 걸상까지 걸어가 앉은 뒤에야 잔이 보인다 (cafeCup 은 앉아 있을 때만 켜진다) → 앉기가 끝난 뒤에 잔을 놓는다. 앉지 못해도 쟁반은 그대로 */
    var sat = null; if (scene && typeof scene.cafeSit === 'function') { try { sat = scene.cafeSit(true); } catch (e) { console.warn('[cafe] cafeSit', e); } }
    var cup = function () { var c2 = cafeState(); if (cafeSeated && c2.tray && CAFE.item(c2.tray.id)) cafeScene('cafeCup', true); };
    if (sat && typeof sat.then === 'function') sat.then(cup, function () {}); else cup();
    renderCafeTray();
    if (fresh && it) cafeSay('cafe.serve', { dish: it.name });
    if (!cafeWatch) cafeWatch = setInterval(cafeTick, 400);
  }
  function renderCafeTray() {
    var tr = $('cafe-tray'); if (!tr) return;
    if (!cafeSeated || cafeRoomOK()) { tr.hidden = true; tr.textContent = ''; return; }   /* 방 안에서는 식탁 위 접시가 쟁반 노릇을 한다 */
    var c = cafeState(), t = c.tray, it = t && CAFE.item(t.id), kids = [];
    if (it) {
      var spr = cafeSpr(it.spr, it.id), cols = it.bites ? Math.ceil(spr.w * t.left / it.bites) : spr.w, pic = cafeCanvas(spr, 64, cols);
      if (it.bites && t.left > 0) {
        var eat = h('button', { type: 'button', id: 'cafe-eat', class: 'cafe-eat pressable', 'aria-label': it.name + (it.drink ? ' 마시기' : ' 먹기') }, [pic]);
        eat.addEventListener('click', cafeBite); kids.push(eat);
      } else if (!it.bites) kids.push(h('div', { id: 'cafe-eat', class: 'cafe-eat', role: 'img', 'aria-label': it.name }, [pic]));   /* 커피는 잔만 놓인다 · 다 먹은 접시는 그림 없이 */
    }
    var up = h('button', { type: 'button', id: 'cafe-stand', class: 'btn sm pressable', text: '일어나기' });
    up.addEventListener('click', function () { cafeStand(); });
    kids.push(up);
    tr.textContent = ''; kids.forEach(function (k) { tr.appendChild(k); }); tr.hidden = false;
    /* 11-21 (검증): 3D 폰 화면에서는 큰 단추 (#btn-go) 가 장면 아랫단에 있다 — 쟁반을 그 위로 올린다 (일어나기가 가려져 눌리지 않았다) */
    var sc = $('scene'), sr = sc && sc.getBoundingClientRect(), gr = goRect();   /* [7-U] 11-28 P0-2 */
    tr.style.bottom = (sr && gr && gr.height > 0 && gr.top < sr.bottom && gr.bottom > sr.top ? Math.max(8, Math.round(sr.bottom - gr.top) + 8) : 8) + 'px';
  }
  function cafeCrumbs(from) {   /* 부스러기 몇 알 (꾸밈 — 줄인 움직임에서는 없다) */
    var tr = $('cafe-tray'); if (!tr || !from || reduced()) return;
    var a = from.getBoundingClientRect(), b = tr.getBoundingClientRect();
    for (var i = 0; i < 6; i++) {
      var p = h('i', { class: 'cafe-crumb', 'aria-hidden': 'true' });
      p.style.left = Math.round(a.left - b.left + a.width * (0.35 + 0.3 * (i % 3) / 2)) + 'px'; p.style.top = Math.round(a.top - b.top + a.height * 0.45) + 'px';
      p.style.setProperty('--dx', ((i - 2.5) * 9) + 'px'); p.style.setProperty('--dy', (-10 - (i % 3) * 8) + 'px');
      tr.appendChild(p); (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 520); })(p);
    }
  }
  function cafeBite() {
    var c = cafeState(), r = CAFE.bite(c); if (!r.ok) return;
    var inRoom = cafeRoomOK();
    save(); var from = inRoom ? $('btn-cafe-plate') : $('cafe-eat'), box = from && from.getBoundingClientRect();
    if (inRoom) { cafePlate(); if (!r.item.drink) cafePuff('table', 6); if (r.done && r.item.drink) cafeScene('cafeCup', false); }
    else { renderCafeTray(); cafeCrumbs($('cafe-eat') || from); }
    if (!r.done) { var nx = inRoom ? $('btn-cafe-plate') : $('cafe-eat'); if (nx && nx.focus && !nx.hidden) nx.focus(); return; }
    var st = inRoom ? $('btn-cafe-seat') : $('cafe-stand'); if (st && !st.hidden) st.focus();
    if (r.item.recipe) cafeNew = r.item.id;
    if (inRoom && r.item.recipe) { cafeSay('cafe.stamp', { dish: r.item.name, n: Math.min(CAFE.GIFT_AT, r.n) }); if (cafeCardOpen('stamp', st)) cafeRoom.cardT = setTimeout(function () { if (cafeRoom.card === 'stamp') cafeCardClose(true); }, 2200); }   /* 도장이 카드에 찍힌다 */
    var eatFn = cafeApi('recipeEat'), res = null;
    if (eatFn && r.item.recipe) { try { res = eatFn(r.item.recipe); } catch (e) { console.warn('[cafe] recipeEat', e); } }
    if (res && res.gift === true) {
      CAFE.giftMark(c, r.item.id, todayKey()); save();
      cafeSay('cafe.gift', { dish: r.item.name });
      toast(r.item.name + ' 레시피를 받았어. 집 조리대의 책에 생겼어.');
      cafeFly(box);
    }
  }
  function cafeFly(box) {   /* 레시피 카드가 살림 꼬리표로 날아간다 (꾸밈) */
    var bag = $('btn-bag'); if (!box || !bag || bag.hidden || reduced()) return;
    var to = bag.getBoundingClientRect(), cv = cafeCanvas(cafeSpr('cafe.card', 'card'), 36), x0 = Math.round(box.left + box.width / 2 - 18), y0 = Math.round(box.top);
    cv.classList.add('cafe-fly'); cv.style.left = x0 + 'px'; cv.style.top = y0 + 'px';
    var host = document.querySelector('dialog[open]') || document.body; host.appendChild(cv);   /* position: fixed — 방 안에서는 body 에 */
    requestAnimationFrame(function () { requestAnimationFrame(function () { cv.style.transform = 'translate(' + Math.round(to.left + to.width / 2 - 18 - x0) + 'px,' + Math.round(to.top - y0) + 'px)'; cv.style.opacity = '0.2'; }); });
    setTimeout(function () { if (cv.parentNode) cv.parentNode.removeChild(cv); }, 900);
  }
  function cafeStand() {
    if (!cafeSeated) return;
    var c = cafeState(); CAFE.leave(c); save();
    cafeSeated = false; cafeScene('cafeCup', false); cafeScene('cafeSit', false);
    renderCafeTray();
    if (cafeIn()) { cafePlate(); cafeRoom.stage = CAFE.pending(c) ? 'eat' : (cafeRoom.stage === 'eat' ? null : cafeRoom.stage); }   /* 방 안: 먹다 만 접시는 식탁에 남고, 빈 접시는 치운다 */
    if (cafeWatch) { clearInterval(cafeWatch); cafeWatch = 0; }
  }
  function cafeAway() { if (cafeIn()) return false; return scene && typeof scene.area === 'function' ? scene.area() !== 'village' : false; }   /* 카페 방 안이면 안 벗어났다 · 바깥 지도가 있을 때만 '카페를 벗어남' 을 안다 */
  function cafeTick() { if (cafeSeated && (cafeAway() || (stk.vec && (stk.vec.x || stk.vec.y)))) cafeStand(); }   /* 걸어 나가면 자리가 끝난다 */
  function openCafe() {
    if (!window.CAFE || !$('cafe-sheet')) return false;
    var c = cafeState();
    if (cafeRoomOK()) {   /* 방 안: 먹던 것이 있으면 식탁에 있다 (새로 시키지 않는다 — 자리로 간다), 아니면 칠판 확대 */
      if (cafeRoom.stage === 'brew' || cafeRoom.stage === 'ready' || cafeRoom.stage === 'carry') return true;
      if (CAFE.pending(c)) { cafeRoom.stage = 'eat'; cafePlate(); if (!cafeSeated) cafeSeatTap(); return true; }
      var opened = cafeCardOpen('menu', document.activeElement); cafeSay('cafe.hello'); return opened;   /* 카드가 먼저 뜬 뒤에 말한다 — 대사창이 카드를 비켜 선다 (data-npc-avoid) */
    }
    if (CAFE.pending(c)) { cafeServe(false); return true; }   /* 먹다 만 것이 있으면 그것부터 다시 낸다 (값은 이미 냈다) */
    cafeCardClose(true); cafeAsk = null; renderCafe(); cafeSay('cafe.hello'); showDialog($('cafe-sheet'));
    return true;
  }
  function cafeSeatTap() {
    if (!window.CAFE) return;
    if (cafeSeated) { cafeStand(); return; }
    if (cafeRoomOK()) { var c = cafeState(), it = c.tray && CAFE.item(c.tray.id);   /* 방 안: 앉기만 (접시는 식탁에 있다). 앉음은 ppol:cafe-seat 가 알린다 */
      cafeTrySit(function (ok) { if (ok) { cafeRoom.sitFail = false; cafeFocus('table'); if (it && it.drink && CAFE.pending(cafeState())) cafeCupWhenSeated(); } }); return; }
    cafeServe(false);
  }

  /* 레코드 */
  function lpSoundOn() { return !!(window.AUDIO && typeof AUDIO.enabled === 'function' && AUDIO.enabled()); }
  function lpMusicVol() { try { var s = window.AUDIO && AUDIO.state(); return s && typeof s.music === 'number' ? s.music : 0.8; } catch (e) { return 0.8; } }
  function lpHome(quiet) { if (window.AUDIO && typeof AUDIO.setVolume === 'function') AUDIO.setVolume('bgm', quiet ? 0 : lpMusicVol()); }   /* 레코드가 도는 동안 집 음악 버스만 0 (저장하지 않는 값) — 끝나면 음악 크기로 되돌린다 */
  function lpDeck() {   /* 턴테이블 그림 40×32: 판 (도는 표시 둘) + 가운데 딱지 + 팔 */
    var w = 40, hh = 32, d = new Uint8ClampedArray(w * hh * 4), on = !!cafeLp.id, idx = on ? CAFE_MUSIC.list().map(function (t) { return t.id; }).indexOf(cafeLp.id) : -1;
    var lab = idx >= 0 ? CAFE.sleeve(idx).d.slice(21 * 4, 21 * 4 + 3) : [120, 110, 100];
    function put(x, y, r, g, b) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= hh) return; var k = (y * w + x) * 4; d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = 255; }
    var x, y;
    for (y = 1; y < hh; y++) for (x = 0; x < w; x++) { var edge = x === 0 || x === w - 1 || y === 1 || y === hh - 1; put(x, y, edge ? 59 : 150, edge ? 42 : 110, edge ? 38 : 70); }
    for (y = 2; y < hh - 1; y++) for (x = 1; x < 30; x++) {
      var dx = x - 15, dy = y - 16, r2 = dx * dx + dy * dy;
      if (r2 <= 169) { var rr = Math.round(Math.sqrt(r2)); if (on && r2 <= 16) put(x, y, lab[0], lab[1], lab[2]); else if (!on) put(x, y, 96, 90, 104); else put(x, y, rr % 3 === 0 ? 62 : 40, rr % 3 === 0 ? 56 : 34, rr % 3 === 0 ? 70 : 44); }
    }
    if (on) { var a = cafeLp.ang * Math.PI / 180; [7, 10].forEach(function (r) { put(15 + Math.cos(a) * r, 16 + Math.sin(a) * r, 200, 196, 210); put(15 - Math.cos(a) * r, 16 - Math.sin(a) * r, 120, 116, 130); }); }
    put(15, 16, 232, 224, 212);
    var ar = on ? Math.max(0, Math.min(1, cafeLp.arm)) : 0, tx = Math.round(33 - 9 * ar), ty = Math.round(24 - 4 * ar);   /* 팔: 축 (35, 5) → 바늘. arm 0 = 쉬는 자리, 1 = 판 위 (올릴 때 몇 걸음에 걸쳐 내려온다) */
    for (var i = 0; i <= 20; i++) put(35 + (tx - 35) * i / 20, 5 + (ty - 5) * i / 20, 232, 224, 212);
    for (y = 3; y <= 7; y++) for (x = 33; x <= 37; x++) put(x, y, 59, 42, 38);
    put(tx, ty, 59, 42, 38); put(tx, ty + 1, 59, 42, 38);
    return { w: w, h: hh, d: d };
  }
  function lpDraw() { var host = $('lp-deck'); if (!host) return; var cv = cafeCanvas(lpDeck(), window.innerWidth < 350 ? 160 : 200); cv.id = 'lp-disc'; host.textContent = ''; host.appendChild(cv); }
  function lpSleeve(i) { var s = null; try { s = cafeHas('rec.sleeve') ? COOK_SPR.get('rec.sleeve', i) : null; } catch (e) { s = null; } return s || CAFE.sleeve(i); }   /* 재킷 그림: 갈래 A 의 것 (24px, 여덟 장) 이 있으면 그것 */
  function lpLean(spr) {   /* 재킷을 기대 세운다: 줄마다 옆으로 민 평행사변형 (그림 px 그대로 — 돌리지 않는다) + 뒤에서 삐져나온 판 */
    var lean = 3, W = spr.w + lean + 3, H = spr.h, d = new Uint8ClampedArray(W * H * 4), x, y;
    for (y = 0; y < H; y++) {
      var off = Math.floor((H - 1 - y) * lean / (H - 1));
      for (x = 0; x < 3; x++) { var k0 = (y * W + off + spr.w + x) * 4, dy = y - H / 2, inside = dy * dy + (x + 6) * (x + 6) <= 81; if (inside && y > 1 && y < H - 2) { d[k0] = 40; d[k0 + 1] = 34; d[k0 + 2] = 44; d[k0 + 3] = 255; } }
      for (x = 0; x < spr.w; x++) { var s = (y * spr.w + x) * 4, k = (y * W + off + x) * 4; d[k] = spr.d[s]; d[k + 1] = spr.d[s + 1]; d[k + 2] = spr.d[s + 2]; d[k + 3] = spr.d[s + 3]; }
    }
    return { w: W, h: H, d: d };
  }
  function renderLp() {
    var inCard = cafeRoom.card === 'lp', sel = inCard ? '#cafe-card-body' : '#lp-body', body = document.querySelector(sel); if (!body || !window.CAFE_MUSIC) return; var frag = document.createDocumentFragment(), tunes = CAFE_MUSIC.list(), now = cafeLp.id ? CAFE_MUSIC.tune(cafeLp.id) : null;
    if (!inCard) frag.appendChild(cafeBand('lp', null));
    /* 턴테이블 (크게) 과 그 옆 스피커: 소리가 꺼져 있으면 스피커가 '소리 켜기' 단추, 켜져 있으면 그림만 */
    var top = h('div', { class: 'lp-top' }, inCard ? [] : [h('div', { id: 'lp-deck', class: 'lp-deck', role: 'img', 'aria-label': now ? '도는 레코드' : '빈 턴테이블' })]);   /* 방 안에서는 판이 방의 턴테이블에서 돈다 (scene.cafeRecord) — 카드에는 선반과 스피커만 */
    if (!lpSoundOn()) {
      var sp = h('button', { type: 'button', id: 'lp-sound', class: 'lp-sound lp-spk pressable', 'aria-label': '소리 켜기' }, [cafeCanvas(CAFE.art('mute'), 48)]);
      sp.addEventListener('click', function () { if (window.AUDIO && typeof AUDIO.setEnabled === 'function') AUDIO.setEnabled(true); if (cafeLp.id) lpSound(); renderLp(); var f = document.querySelector(sel + ' .lp-sleeve[aria-pressed="true"]') || document.querySelector(sel + ' .lp-sleeve'); if (f) f.focus(); });
      top.appendChild(sp);
    } else top.appendChild(h('div', { class: 'lp-spk' + (cafeLp.sound ? ' live' : ''), 'aria-hidden': 'true' }, [cafeCanvas(CAFE.art('speaker'), 48)]));
    frag.appendChild(top);
    frag.appendChild(h('p', { class: 'lp-now', id: 'lp-now', text: now ? now.name + ' · ' + now.by : '' }));
    var shelf = h('div', { class: 'lp-shelf', role: 'group', 'aria-label': '레코드' });   /* 나무 선반 두 단: 단마다 판자 + 그림자 */
    tunes.forEach(function (t, i) {
      var on = cafeLp.id === t.id, b = h('button', { type: 'button', class: 'lp-sleeve pressable' + (on ? ' on' : ''), 'aria-pressed': String(on), 'aria-label': t.name + ', ' + t.by, 'data-tune': t.id }, [cafeCanvas(lpLean(lpSleeve(i)), 78)]);
      b.style.setProperty('--i', String(i));
      b.addEventListener('click', function () { lpTap(t.id); var f = document.querySelector(sel + ' .lp-sleeve[data-tune="' + t.id + '"]'); if (f) f.focus(); });
      shelf.appendChild(b);
    });
    frag.appendChild(shelf);
    body.textContent = ''; body.appendChild(frag); lpDraw();
  }
  function lpSound() {   /* 지금 올린 판을 소리로 — 소리 설정이 켜져 있을 때만 (사용자의 누름 안에서만 불린다) */
    if (!cafeLp.id || !lpSoundOn()) { cafeLp.sound = false; return; }
    var r = CAFE_MUSIC.play(cafeLp.id, { enabled: true, volume: lpMusicVol() });
    cafeLp.sound = r === 'playing'; cafeLp.vol = lpMusicVol(); if (cafeLp.sound) lpHome(true);
  }
  function lpTap(id) {
    if (cafeLp.id === id) { lpStop(); renderLp(); return; }   /* 같은 재킷을 다시 누르면 멈춘다 */
    if (cafeLp.sound) { CAFE_MUSIC.stop(); cafeLp.sound = false; }
    cafeLp.id = id; cafeLp.ang = 0; cafeLp.arm = reduced() ? 1 : 0; cafeLp.room = cafeIn();
    if (cafeLp.room) { lpRoomDisc(true, id); var tn = CAFE_MUSIC.tune(id); cafeSay('cafe.record', { title: tn ? tn.name : '' }); }
    var c = cafeState(); CAFE.played(c, id); save();
    lpSound(); renderLp();
    if (!cafeLp.spin && !reduced()) cafeLp.spin = setInterval(function () { cafeLp.ang = (cafeLp.ang + 30) % 360; if (cafeLp.arm < 1) cafeLp.arm = Math.min(1, cafeLp.arm + 0.25); var s = $('lp-sheet'); if (s && s.open) lpDraw(); }, 150);
    if (!cafeLp.watch) cafeLp.watch = setInterval(lpTick, 400);
  }
  function lpRoomDisc(on, id) {   /* 방의 턴테이블 (갈래 V): 판이 돌고 음표가 떠다닌다. 색 = 그 재킷의 바탕색 */
    if (!scene || typeof scene.cafeRecord !== 'function') return;
    var col = null; if (on) { var i = CAFE_MUSIC.list().map(function (x) { return x.id; }).indexOf(id), d = CAFE.sleeve(Math.max(0, i)).d; col = '#' + [d[84], d[85], d[86]].map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
    try { scene.cafeRecord(!!on, col); } catch (e) { console.warn('[cafe] cafeRecord', e); }
  }
  function lpStop() {
    var had = cafeLp.sound;
    if (cafeLp.room) lpRoomDisc(false);
    if (window.CAFE_MUSIC) CAFE_MUSIC.stop();
    cafeLp.id = null; cafeLp.sound = false; cafeLp.room = false;
    if (cafeLp.spin) { clearInterval(cafeLp.spin); cafeLp.spin = 0; }
    if (cafeLp.watch) { clearInterval(cafeLp.watch); cafeLp.watch = 0; }
    if (had) lpHome(false);
  }
  function lpBlocked() { var ck = $('cook-overlay'), rn = $('runner-dlg'); return document.hidden || !!(ck && ck.open) || !!(rn && rn.open) || (cafeLp.room ? !cafeIn() : cafeAway()); }   /* 방에서 튼 판은 방을 나가면 멈춘다 */
  function lpTick() {
    if (!cafeLp.id) return;
    var s = $('lp-sheet'), open = !!(s && s.open) || cafeRoom.card === 'lp';
    if (lpBlocked() || (!cafeLp.room && typeof scene.area !== 'function' && !open)) { lpStop(); if (open) renderLp(); return; }   /* 바깥 지도가 없으면 (2D · 시험) 시트가 곧 카페다 */
    if (cafeLp.sound && !lpSoundOn()) { CAFE_MUSIC.stop(); cafeLp.sound = false; lpHome(false); if (open) renderLp(); return; }   /* 설정에서 소리를 껐다: 판만 돈다 */
    if (cafeLp.sound) { var v = lpMusicVol(); if (v !== cafeLp.vol) { cafeLp.vol = v; CAFE_MUSIC.setVolume(v); lpHome(true); } }   /* 음악 크기 막대를 따라간다 */
  }
  function openRecords() {
    if (!window.CAFE || !window.CAFE_MUSIC || !$('lp-sheet')) return false;
    if (cafeRoomOK()) return cafeCardOpen('lp', document.activeElement);   /* 방 안: 선반 확대 카드 */
    cafeCardClose(true); renderLp(); showDialog($('lp-sheet')); return true;
  }
  function cafeInit() {
    if (!window.CAFE) return;
    var pairs = [['btn-cafe-counter', cafeCounterTap], ['btn-cafe-menu', function () { openCafe(); }], ['btn-cafe-plate', cafePlateTap], ['btn-cafe-seat', cafeSeatTap], ['btn-cafe-lp', function () { openRecords(); }], ['cafe-card-close', function () { cafeCardClose(); }]];
    pairs.forEach(function (p) { var b = $(p[0]); if (b) b.addEventListener('click', p[1]); });
    ['cafe', 'lp'].forEach(function (k) {
      var sh = $(k + '-sheet'), cl = $(k + '-close'); if (!sh) return;
      if (cl) cl.addEventListener('click', function () { sh.close(); });
      sh.addEventListener('click', function (e) { if (clickedOutside(e.currentTarget, e)) e.currentTarget.close(); });
    });
    /* 테라스의 카페 문 (#btn-in-cafe, 갈래 V — 멀면 먼저 걸어간다): 눌리면 방으로 (APP.goInside, 갈래 W). 이미 방 안이거나 함수가 없으면 아무 일도 없다 */
    var door = $('btn-in-cafe'); if (door) door.addEventListener('click', function () { var go = cafeApi('goInside'); if (go && !(scene && typeof scene.inRoom === 'function' && scene.inRoom())) { try { var pr = go('cafe'); if (pr && typeof pr.catch === 'function') pr.catch(function () {}); } catch (e) { console.warn('[cafe] goInside', e); } } });
    /* 11-22 (검증 둘째): 앉아 있을 때 자리 단추는 그 자리에서 일어나기만 한다 — 갈래 V 의 '멀면 먼저 걷기' (document 캡처) 보다 먼저 (window 캡처) 받는다.
       안 그러면 걷기가 일으켜 세우고, 다시 보낸 누름이 도로 앉혔다 */
    window.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('#btn-cafe-seat') : null;
      if (!b || b._vilGo || !cafeSeated) return;
      e.stopImmediatePropagation(); e.preventDefault(); cafeStand();
    }, true);
    var cd = $('cafe-card'); if (cd) cd.addEventListener('keydown', function (e) { if (e.key === 'Escape' && cafeRoom.card && cafeRoom.card !== 'stamp') { e.stopPropagation(); cafeCardClose(); } });
    /* 갈래 W 가 알리는 방 드나듦: 카페 방에 들어오면 먹다 만 접시를 식탁에, 나가면 자리 · 연출 · 판을 끝낸다 */
    document.addEventListener('ppol:room', function (e) { var key = e && e.detail ? e.detail.key : null; if (key === 'cafe') cafeRoomEnter(); else cafeRoomLeave(); });
    var ls = $('lp-sheet'); if (ls) ls.addEventListener('close', function () { if (cafeLp.id && typeof scene.area !== 'function') lpStop(); });
    /* 갈래 V 가 알리는 앉음 · 일어남 (발자국 손잡이로 일어난 것도): 일어나면 자리가 끝나고, 앉으면 쟁반이 나온다 */
    document.addEventListener('ppol:cafe-seat', function (e) {   /* 장면 (갈래 V) 이 알리는 앉음 · 일어남 — 상태를 늘 장면에 맞춘다 */
      var on = !!(e && e.detail && e.detail.on);
      if (!on) { if (cafeRoom.stage === 'carry') return; cafeStand(); return; }   /* 들고 가는 중의 '일어남' 은 내려놓기 (down) 가 맡는다 */
      if (cafeSeated) return;
      if (cafeRoom.stage === 'carry') return;   /* 들고 가는 중의 '앉음' 은 down 이 받는다 (sat 이 풀리거나 한도에서 장면을 다시 본다) */
      cafeSeated = true; cafeRoom.sitFail = false; renderCafeTray(); if (!cafeWatch) cafeWatch = setInterval(cafeTick, 400);
      /* 11-24 (검증): 잔은 앉기가 끝난 뒤에 — 이 알림은 갈래 V 가 폴짝 뛰기를 놓기 바로 전에 보낸다. 여기서 바로 cafeCup 을 부르면 장면의 맞춤 (vilSeatSync) 이 '앉지도 뛰지도 않음' 으로 보고 자리를 거둔다 (앉은 그림인데 상태는 선 채).
         그래서 장면이 정말 앉혔을 때 (cafeSeated) 잔을 놓는다 — 한도 뒤에 늦게 앉은 경우도 이 길 */
      if (cafeIn()) cafeCupWhenSeated();
    });
    var lpHide = function () { if (!cafeLp.id) return; lpStop(); var s = $('lp-sheet'); if ((s && s.open) || cafeRoom.card === 'lp') renderLp(); };   /* 11-21 (검증): 멈췄으면 시트의 판 · 곡 이름도 내린다 */
    document.addEventListener('visibilitychange', function () { if (document.hidden) lpHide(); });
    window.addEventListener('pagehide', lpHide);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cafeInit); else cafeInit();


  /* [7-N] NPC 문어 · 세계관 */
  /* 11-21 7차 N 갈래 (docs/NPC.md · docs/STORY.md): 마을 문어는 대본을 읽는 인물이다. 다락 문어(모델 · 데모 규칙)와 섞이지 않게 이름표에 늘 '이름 · 대본' 을 붙이고,
     말은 js/npc.js 에 써 둔 줄만 그대로 보인다 (코드가 고르는 것은 갈래 번호뿐). 바깥이 없는 2D 에선 아무것도 하지 않는다.
     대사창 #npc-box: 장면 아래쪽 종이 상자 (모달이 열려 있으면 그 안으로 옮겨 그 위쪽에 — 토스트와 같은 길). 누르면 다음 · Esc 닫기 · 읽을 시간이 지나면 저절로 넘어간다
     (발자국 손잡이를 줄보다 오래 가리지 않게). 포커스는 옮기지 않는다 (가두지 않는다) — 읽기는 aria-live polite. */
  var NPCR = window.NPC || null;
  var npcNow = null, npcCount = {}, npcDay = null, npcTimer = null;
  var NPC_ART = ['................', '.....bbbbbb.....', '...bbbbbbbbbb...', '..bbbbbbbbbbbb..', '..bbbbbbbbbbbb..', '.bbbbbbbbbbbbbb.', '.bbbdbbbbbbdbbb.', '.bbbdbbbbbbdbbb.',
    '.bbbbbbbbbbbbbb.', '.bbbbbbbbbbbbbb.', '..ssssssssssss..', '..bb.bb..bb.bb..', '.bb..bb..bb..bb.', '.s...s....s...s.', '................', '................'];
  var NPC_HAT = {   /* 초상의 모자 (장면의 npcSet 모자 이름과 같다): [색, x, y, w, h]… (그림 px). 11-24: 색을 장면 (V 의 vilOctGeo) 과 맞춤 — 베레 남색 · 캡 빨강 + 짙은 챙 · 앞치마 크림 */
    beret: [['#2a3f6a', 4, 0, 9, 1], ['#2a3f6a', 2, 1, 12, 2], ['#1f2f50', 2, 3, 12, 1], ['#2a3f6a', 8, -1, 1, 1]],
    apron: [['#efe3c8', 5, 10, 6, 3], ['#c5bda8', 7, 11, 2, 1]],
    cap: [['#b04a3c', 3, 1, 10, 2], ['#b04a3c', 5, 0, 6, 1], ['#6a2c2c', 3, 3, 13, 1]],
    /* 11-28 새 머리 넷 (docs/NPC_BIBLE.md 6절 — 장면은 V): 모아 연필 (머리 오른쪽 옆 노랑 넷 + 분홍 지우개) · 느루 구름 모자 (흰 띠 + 둥근 덩이 두 줄) ·
       뱃고동 밧줄 머리띠 (이마에 밀짚색 줄 · 어두운 점 번갈아 + 왼쪽 매듭 2×2) · 소라 빗 셋 (머리 위로 솟은 세로 막대 셋, 크림 · 하늘 · 민트) */
    pencil: [['#7a5a20', 11, 5, 5, 1], ['#e8b04a', 11, 4, 4, 1], ['#e88a9a', 15, 4, 1, 1]],   /* 몸 색 (겨자) 위에서도 연필이 읽히게 밑에 짙은 그림자 한 줄 */
    toque: [['#f7f2e6', 4, 1, 8, 1], ['#efe3c8', 4, 0, 8, 1], ['#efe3c8', 5, -1, 6, 1], ['#fbf8f0', 6, -1, 2, 1]],
    rope: [['#dcb878', 2, 4, 12, 1], ['#9a7a48', 3, 4, 1, 1], ['#9a7a48', 5, 4, 1, 1], ['#9a7a48', 7, 4, 1, 1], ['#9a7a48', 9, 4, 1, 1], ['#9a7a48', 11, 4, 1, 1], ['#9a7a48', 13, 4, 1, 1], ['#c9a45e', 0, 4, 2, 2]],
    combs: [['#efe3c8', 6, -1, 1, 3], ['#9fc7e8', 8, -1, 1, 3], ['#9fe0c4', 10, -1, 1, 3]]
  };
  function npcShade(hex, k) { var n = parseInt(hex.slice(1), 16), r = Math.round((n >> 16) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k); return 'rgb(' + r + ',' + g + ',' + b + ')'; }
  /* 12-01 (주인: "애들이 생김새 다 똑같고 … 두족류를 섞어서" — 몸 틀은 V 의 vilOctGeo · docs/VILLAGE.md): 초상도 몸 틀마다 따로 그린다.
     12-01 둘째 (주인: "너무 심각하게 못생긴 거 같은데다가 약간 형태가 어떤 느낌인지 감이 안 오는데 조금 더 동글동글하고 친숙한 느낌으로"):
     24×24 로 다시 그렸다 — 1px 외곽선 (몸 색의 짙은 색) · 왼쪽 위에서 오는 빛 · 큰 눈과 흰 반짝임 · 종마다 알아보는 꼴 한둘을 크게 (docs/NPC_BIBLE.md 6절 표).
     얼굴은 뜬 눈뿐 (입 · 눈썹 · 볼 없음 — 기분 표정 없음). 몸 색은 명단 색에서 나온다: npcPal 의 글자 b 몸 · l 밝은 쪽 · h 반짝 · s 그늘 · t 짙은 그늘 · k 외곽선.
     그 밖의 글자는 NPC_FIX (d 눈동자 · w 흰 반짝 · o 호박 · g 금 · c x y 크림 껍데기 · p q 분홍 · 큰 글자와 숫자는 머리 색 — 장면 V 의 머리 색과 맞춤).
     몸 틀의 pal 은 그 몸에만 더한 색이다 (갑오징어 지느러미 · 앵무조개 껍데기 · 연필 쇠붙이). 블라인드로 "무슨 동물이야?" 를 세 번 물어 고쳤다 (wip/round7/reports/N-r5.md 넷째).
     hat = 그 몸의 머리 (그 사람의 머리가 몸의 머리와 같을 때만 그린다). 몸 틀이 없으면 예전 16×16 문어 (NPC_ART · NPC_HAT) */
  var NPC_FIX = {
    '1': '#efe3c8', '2': '#9fc7e8', '3': '#9fe0c4', '4': '#b9ad92', '5': '#6f9cc0', '6': '#6fb898', d: '#2a2620', w: '#fbf6ea', o: '#e8a93a',
    g: '#d8b040', c: '#efe3c8', x: '#d2c19e', y: '#9a8566', p: '#e88a9a', q: '#c0647a', N: '#2a3f6a', M: '#1f2f50', n: '#4a6294',
    R: '#b04a3c', T: '#6a2c2c', r: '#cf6a5a', S: '#e39a8c', Y: '#e8b04a', Z: '#7a5a20', E: '#e88a9a', V: '#e6c79a', F: '#f7f2e6',
    G: '#efe3c8', H: '#fbf8f0', I: '#d8ccb4', O: '#c9a152', D: '#9e7838', J: '#dcb878'
  };
  function npcPal(hex, extra) {   /* 몸 색 → 글자 여섯 (밝게 · 반짝 · 그늘 · 짙은 그늘 · 외곽선) + 고정 글자 */
    var n = parseInt(hex.slice(1), 16), C = [n >> 16, (n >> 8) & 255, n & 255], P = {}, i;
    function hx(a) { return '#' + a.map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
    function mix(a, b, t) { return a.map(function (v, j) { return Math.round(v + (b[j] - v) * t); }); }
    function mul(a, k) { return a.map(function (v) { return Math.round(v * k); }); }
    for (i in NPC_FIX) P[i] = NPC_FIX[i];
    for (i in extra || {}) if ('blhstk'.indexOf(i) < 0) P[i] = extra[i];
    P.b = hx(C); P.l = hx(mix(C, [255, 238, 196], 0.3)); P.h = hx(mix(C, [255, 249, 230], 0.62));   /* 밝은 쪽은 따뜻하게 */
    P.s = hx(mix(mul(C, 0.84), [72, 58, 112], 0.14)); P.t = hx(mix(mul(C, 0.68), [58, 42, 96], 0.22)); P.k = hx(mix(mul(C, 0.42), [46, 32, 50], 0.42));   /* 그늘은 조금 보랏빛 */
    return P;
  }
  var NPC_BODY = {
    cuttle: { art: ['', '', '', '', '', '.......kkkkkkkkkk', '.....kkllllbbbbbbkk', '....klhhlllbbbbbbbbk', '..kkslhllllbbbbbbbstkk', '.kaasllllbbbbbbbbbsteek', 'kaasllbbbbbbbbbbbbbsteek', 'kaaslbbbbbbbbbbbbbbsteek', '.keslbbddbbbbbbddbbstsk', 'kaasbbdwddbbbbdwddbsteek', 'kaasbbddddbbbbddddbsteek', '.kesbbbddbbbbbbddbbstsk', '..kaasbbbbbbbbbbbbseek', '...kklbbbbbbbbbbbbbsk', '....klbbbbbbbbbbbbbsk', '....klbbkbbbsbbbkbbsk', '.....kkk.kbskbsk.kkk', '..........kk.kk'],
      hat: ['', '............kk', '..........kknnkkk', '.........knnnNNNNkk', '........knnNNNNNNNNk', '........kNNNNNNNNNNk', '.........kkMMMMMMMMk', '...........kkkkkkkk'],
      pal: {'a':'#a9d6cc','e':'#82b6ae'} },
    lobster: { art: ['t', '.tt....dd......dd', '...t..dwdd....dwdd', '....t.dddd....dddd', '....t..dd......dd', '.....kkbbkkkkkkbbkk', '.....klllbbbbbbbbsk', '.....klhhlbbbbbbbbsk', '....kllhlbbbbbbbbbsk', '....klllbbbbbbbbbbsk', '....kllbbbbbbbbbbbsk', '.kk..kkbbbbbbbbbbkk..kk', 'klbkkbbkbbbbbbbskbbkkbbk', 'klbbsbskbbbbbbsskbbsbbsk', 'kbbbbbskbssssssskbbbbbsk', 'kbbbbbsklbbbbbbskbbbbbsk', '.kbbbsk.klbbbbsk.kbbbsk', '..kkkk..kssssssk..kkkk', '........kbbbbbsk', '.......klbbbbbbsk', '......klbkbbbbkbsk', '.......kk.kkkk.kk'],
      hat: ['.....................kk', '....................kEEk', '....................kEEk', '...................kuUk', '...................kYZk', '...................kYZk', '...................YZk', '....................k'],
      pal: {'U':'#a9a59d','u':'#d4d0c8'} },
    nautilus: { art: ['', '', '........kkkkkkkk', '.....kkBBBBBBBBBBkk', '...kkccBBBBBBBBBBAAk', '..kBBBbbBBBBBBBBssAAk', '.kbbbBBbBBBBBBBBsAAAk', '.kbBBBBBBBttttttBBAAk', '.kBBBBBBttBBBBBBttAsk', '.kbbbBBtBBBssBBBAAtsk', '.kbBBBBtBBBssBAAAAtCk', '.kBBBBBtBBtAAAAACCtCk', '.kbbBBBBBBAAAAAACCCtkkk', '.kbBBBbbbbbbbbbbbbAACCk', '.kBBBbbddbbbbbbddbbACCk', '..kBBbdwddbbbbdwddbACk', '...kkbddddbbbbddddbkk', '....kbbddbbbbbbddbbk', '...kkbbbbbbbbbbbbbbkk', '..kxxcccxxccccxxcccxxk', '..kxxccxxxcccxxxccxxxk', '...kkcxxkkccxxkkcxxkk', '.....kkk..kkkk..kkk'],
      hat: ['.........kk..kk', '.......kkHHkkHIkk', '......kHHHHHHHIIIk', '......kHHHHHHHIIIk', '.......kFFFFFFFFk', '........kkkkkkkk'],
      pal: {'A':'#cbb095','B':'#ddcab4','C':'#ab927e'} },
    squid: { art: ['', '', '..........kkkk', '.........kllbsk', '........kllhbbsk', '.......klhhlbbbsk', '.....kkllhlbbbbbskk', '....klslhbbbbbbbstbk', '...kllsllbbbbbbbstbbk', '..kllbslbbbbbbbbstbbbk', '.klbbbslbbbbbbbbstbbbsk', '.kbbbsslbbbbbbbbstssssk', '..kkslbbbbbbbbbbbbstkk', '....klbddbbbbbbddbsk', '....kldwddbbbbdwddbk', '....klddddbbbbddddbk', '....klbddbbbbbbddbsk', '...kklbbbbbbbbbbbbskk', '..kbsklbbbbbbbbbbskbsk', '.kbsk.kbsbbsbbsbsk.kbsk', 'kccsk..kkbbsbbskk..kscck', 'kcxk....kbskkbsk....kcxk', '.kk......kk..kk......kk'],
      hat: ['...........kk', '.........kkcxkk', '........krrRRRRk', '........krRRRRTk', '........kTTTTTTk'] },
    crab: { art: ['', '.......dd......dd', '......dwdd....dwdd', '......dddd....dddd', '.......dd......dd', '.kk...kbbk....kbbk...kk', 'kllk...kbsk..kbsk...kbsk', 'klltkk.kbskkkkbsk.kktbsk', 'klbtlbklhhllbbbbskbbtbsk', 'kllsbbtllllbbbbbstbbsbsk', 'klbbbbtlbbbbbbbbstbbbssk', '.kbbbstbbbbbbbbbstbbssk', '..kbstbbbbbbbbbbbstbsk', '..kbbbbbbbbbbbbbbbsssk', '.kkbbbbbbbbbbbbbbbssskk', 'klbtbbbbbbbbbbbbbbsstbsk', 'kbbtsssssssssssssssstbsk', 'kbskkkkkkkkkkkkkkkkkkbsk', 'kbskkbbk........kbstkbsk', '....kbsk........kbsk.kk', '....kbsk........kbsk', '.....kk'],
      hat: ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '.kk..kk', 'kSSqqSSkSSSSSSSSSSSSk', 'kSSSSSSk.kccccccccxxk', 'kSSqqSSk.kSSkcccccxxk', '.kk..kk..kqqkcccccxxk', '.........kccccccccxxk', '..........kkkkkkkkkk'] },
    dumbo: { art: ['', '', '.........kkkkkk', '.kk....kkllllbbkk....kk', 'kllk..kllhhllbbbsk..kbbk', 'klllk.klhhlllbbbsk.kbbbk', 'klllbkklllllbbbbskkbbbsk', '.kllbbkllllbbbbbskbbbsk', '.klbbbkllbbbbbbbskbbssk', '..kbbklbbbbbbbbbbskssk', '...kklbbbbbbbbbbbbskk', '....klbddbbbbbbddbsk', '....kldwddbbbbdwddbk', '....klddddbbbbddddbk', '...klbbddbbbbbbddbbsk', '...klbbbbbbbbbbbbbbsk', '...klbbbbbbbbbbbbbssk', '...klbbbbbbbbbbbbbssk', '..klbbbbbbbbbbbbbbbssk', '..klbbsbbbbssbbbbsbssk', '..kbbsksbbskksbbsksssk', '..klbk.kbbk..kbbk.kbsk', '...kk...kk....kk...kk'],
      hat: [] },
    octopus: { art: ['', '.........kkkkkk', '.......kklllbbbkk', '......kllhhlbbbbsk', '.....klhhlllbbbbbsk', '.....kllllllbbbbbsk', '....kllllbbbbbbbbbsk', '....klllbbbbbbbbbbsk', '....klbbbbbbbbbbbbsk', '....kbbbbbbbsssssssk', '....kbbbbbbbbbbbbbsk', '....kbbddbbbbbbddbsk', '....kbdwddbbbbdwddbk', '....kbddddbbbbddddbk', '....kbbddbbbbbbddbsk', '.kk..kbbbbbbbbbbbbk..kk', 'kbbk.kbbbbbbbbbbbsk.kbsk', 'kbbk.kbbbbbbbbbbbsk.kbsk', 'kbbbkbbbbbbbbbbbbbskbssk', 'kbbbbbbbbbsbbsbbbbbbbssk', '.kkkkbbbbskbskbbbsskkkk', '...kbbbbsk.kk.kbbbssk', '....kkkkk......kkkkk'],
      hat: ['', '', '', '', '', '.kkk', 'kJJOk', 'kJOOkOODOODOODOODOODk', 'kODDkODOODOODOODOODOk', '.kDO', '.kOD', '..kk'] },
    hermit: { art: ['', '', '', '', '', '.....kkkk', '....kpppqk', '...kcccccxk..dd.....dd', '..kwcppppxk.dwdd...dwdd', '.kcpppcccxk.dddd...dddd', 'kcppcccccxk..dd.....dd', 'kpcccccpppk.kbbk...kbbk', 'kcccppppxxk.kbsk...kbsk', 'kcpppccxtttklbbbkkkbbsk', 'kppcccxttttllllbbbbbbsk', 'kpcccxxtttttbbbbbbbbssk', 'kccccxtllsbbsbbbbbbslbsk', '.kccxxtlbsbssbbbbbssbssk', '..kxxxtbbbbssbbbbsssskk', '...kxxtbbssskkkbstbsk', '....kkkkkkkk..kbskbsk', '...............kk.kk'],
      hat: ['......kk', '.....k25k', '.kk..k25k..kk', 'k14k.k25k.k36k', 'k14k.k25k.k36k', '.k14k....k36k', '..kk......kk'] }
  };
  var NPC_BODY_HAT = { cuttle: 'beret', lobster: 'pencil', nautilus: 'toque', squid: 'cap', crab: 'apron', dumbo: 'none', octopus: 'rope', hermit: 'combs' };   /* 몸 틀마다 그려 둔 머리 (그 사람의 머리) */
  function npcFace(cv, who) {   /* 그림 24×24 px (몸 틀이 없으면 예전 16×16), 그림 px 하나 = 기기 px 정수 (또렷하게) · 56px 쯤 */
    var dpr = window.devicePixelRatio || 1, c = cv.getContext('2d'), bd = who.body && NPC_BODY[who.body], x, y, ch, k, L;
    if (!bd) {
      var COL = { b: who.color, s: npcShade(who.color, 0.78), k: npcShade(who.color, 0.55), d: '#2a2620' };
      k = Math.max(1, Math.round(3.5 * dpr)); cv.width = cv.height = 16 * k; cv.style.width = cv.style.height = (16 * k / dpr) + 'px';
      c.imageSmoothingEnabled = false; c.clearRect(0, 0, cv.width, cv.height);
      for (y = 0; y < NPC_ART.length; y++) for (x = 0; x < 16; x++) { ch = NPC_ART[y].charAt(x); if (ch === '.') continue; c.fillStyle = COL[ch] || '#2a2620'; c.fillRect(x * k, (y + 1) * k, k, k); }
      (NPC_HAT[who.hat] || []).forEach(function (r) { c.fillStyle = r[0]; c.fillRect(r[1] * k, (r[2] + 1) * k, r[3] * k, r[4] * k); });
      return;
    }
    var P = npcPal(who.color, bd.pal); L = [bd.art]; if (who.hat === NPC_BODY_HAT[who.body]) L.push(bd.hat);
    k = Math.max(1, Math.round(56 * dpr / 24)); cv.width = cv.height = 24 * k; cv.style.width = cv.style.height = (24 * k / dpr) + 'px';
    c.imageSmoothingEnabled = false; c.clearRect(0, 0, cv.width, cv.height);
    L.forEach(function (rows) { for (y = 0; y < rows.length; y++) for (x = 0; x < rows[y].length; x++) { ch = rows[y].charAt(x); if (ch === '.' || !P[ch]) continue; c.fillStyle = P[ch]; c.fillRect(x * k, y * k, k, k); } });
  }
  /* 12-12 (마감): 발자국 손잡이의 '누르는 곳' — 보이는 그림 (#stick · 72px) 이 아니라 장면 왼쪽 아래를 넓게 덮는 #stick-zone (가로 62 % · 세로 30 %) 이 진짜 손가락 대상이다.
     예전엔 #stick 만 비켰다: 대사창이 그 둘레를 덮어도 겹친 것으로 안 셌고, 공연장에서 심사 문어가 말할 때 대사창이 스틱 칸 위에 앉아 걷기 끌기가 말 넘기기로 먹혔다 (11-23 점검 ③).
     구역이 숨었으면 (걷기 막힘) 그림으로, 둘 다 없으면 null */
  function stickArea() {
    var st = $('stick');
    if (!st || st.hidden || !st.offsetWidth || st.closest('[hidden]') || getComputedStyle(st).display === 'none') return null;
    var z = $('stick-zone'), e = z && !z.hidden && z.offsetWidth ? z : st;
    if (!e || e.hidden || !e.offsetWidth || e.closest('[hidden]')) return null;
    var r = e.getBoundingClientRect(); return r && r.height ? r : null;
  }
  function isCozyUi() {
    return lookStyle() !== 'pixel' && document.documentElement.getAttribute('data-font') !== 'pixel';
  }
  function npcPlace(box) {   /* 장면 아래 가장자리 안쪽 8px · 모달 안이면 그 창 바로 위 (자리가 없으면 화면 위쪽). 기기 px 에 맞춘다 */
    var dpr = window.devicePixelRatio || 1, vw = window.innerWidth, vh = window.innerHeight, sc = $('scene'), r = sc ? sc.getBoundingClientRect() : { left: 0, right: vw, bottom: vh };
    var inDlg = box.parentNode !== document.body, w, left, top, hh;
    if (inDlg) { r = { left: 0, right: vw, bottom: vh }; box.classList.remove('bubble'); box.style.removeProperty('--tail-x'); }   /* 12-02 (점검 N7): 열린 창 안으로 옮긴 줄은 대사창 꼴로 (말풍선 꼴이 남아 꼬리 · 초상 없음이던 것) */
    var maxW = isCozyUi() ? 472 : 420;
    w = Math.min(maxW, Math.max(200, Math.min(vw, r.right) - Math.max(0, r.left) - 16));
    box.style.width = w + 'px'; hh = box.offsetHeight;
    left = (Math.max(0, r.left) + Math.min(vw, r.right) - w) / 2;
    /* 11-22 (점검): 위로 올라갈 때도 상태 줄 아래 (이름표 자리 30px 더) 에서 멈춘다 */
    /* 11-22 (둘째 점검): 상태 줄 칸 전부 — 한 화면 배치에선 장면 위에 얹힌 '데모 D+N' 꼬리표 · 조개 칩 · 오른쪽 위 단추 묶음도 — 의 아래 끝 */
    var floor = 36;
    ['status', 'brain-tag', 'btn-bag', 'scene-ctl'].forEach(function (id) {
      var e = $(id); if (!e || e.hidden || !e.offsetWidth) return;
      var rr = e.getBoundingClientRect(); if (rr.bottom > 0 && rr.bottom < vh / 2) floor = Math.max(floor, rr.bottom + 32);
    });
    if (inDlg) {   /* 창 바로 위에 자리가 없으면: 창의 머리 (제목) 아래, 창의 단추 줄 위 */
      var dlgEl = box.parentNode, dr = dlgEl.getBoundingClientRect();
      if (dr.top - hh - 8 >= floor) top = dr.top - hh - 8;
      else {
        var head = dlgEl.querySelector('.dlg-top, h2, h3'), hb = head ? head.getBoundingClientRect().bottom : dr.top;
        var btns = [].filter.call(dlgEl.querySelectorAll('button.btn, .btn'), function (x) { return x.offsetWidth > 0; }).map(function (x) { return x.getBoundingClientRect().top; }).filter(function (t) { return t > hb; });
        var lim = btns.length ? Math.min.apply(null, btns) - 8 : vh - 8;
        top = Math.max(floor, hb + 32);
        if (top + hh > lim) top = Math.max(floor, lim - hh);
      }
    }
    else if (npcBubble(box, floor, dpr)) return;   /* 12-01 (주인): 말하는 문어가 화면에 보이면 머리 위 말풍선 — 아니면 아래 대사창 */
    else {
      box.style.width = w + 'px'; hh = box.offsetHeight;   /* 12-02 (점검 N4): 말풍선을 재 보다 물러선 대사창은 너비를 잃었다 (가운데에서 비켜 · 화면 끝까지) — 다시 맞추고 높이도 다시 잰다 */
      top = Math.max(floor, Math.min(vh, r.bottom) - hh - 12);
      /* 11-24 (넷째 점검): 발자국 손잡이 · 큰 단추 (#btn-go) 를 덮지 않는다 — 덮으면 그 위로 (엄지 끌기가 말 닫기로 먹히던 것)
         12-12: 손잡이는 누르는 곳 (#stick-zone — 그림보다 훨씬 넓다) 으로 잰다 (stickArea) */
      var sa = stickArea();
      if (sa && sa.right > left && sa.left < left + w && sa.bottom > top - 28 && sa.top < top + hh && sa.top - hh - 8 >= floor) top = sa.top - hh - 8;
      (function () {
        var e = $('btn-go'); if (!e || e.hidden || !e.offsetWidth || e.closest('[hidden]') || !goRect()) return;   /* [7-U] 11-28 P0-2: 대사창이 뜬 동안 숨은 큰 단추는 비키지 않는다 */
        var k = e.getBoundingClientRect(); if (!k.height || !(k.right > left && k.left < left + w && k.bottom > top - 28 && k.top < top + hh)) return;
        if (k.top - hh - 8 >= floor) top = k.top - hh - 8;
      })();
      /* 12-13: 자주 누르는 줄 (오늘의 산책 · 살림) 도 덮지 않는다 — 큰 단추와 같이 그 위로 (그 줄은 장면 위 z 10 이라 대사창 글자 위에 앉았다) */
      (function () {
        ['btn-today', 'btn-bag'].forEach(function (id) {
          var e = $(id); if (!e || e.hidden || !e.offsetWidth || e.closest('[hidden]')) return;
          var k = e.getBoundingClientRect(); if (!k.height || !(k.right > left && k.left < left + w && k.bottom > top - 28 && k.top < top + hh)) return;
          if (k.top - hh - 8 >= floor) top = k.top - hh - 8;
        });
      })();
      /* 떠 있는 알림과 겹치면 그 위로 — 아래 알림만. 12-09 (점검 N2): 위 알림 (.top — 문어 이야기) 은 말상자를 피해 제가 비킨다 (topClear).
         말상자도 위 알림을 피하면 둘이 서로 밀었다 (0.25 s 마다 말풍선 ↔ 대사창 · 알림 위 ↔ 아래). 피하는 쪽은 위 알림 하나 */
      var t = $('toast'), tr = t && t.classList.contains('show') && !t.classList.contains('top') && t.parentNode === document.body ? t.getBoundingClientRect() : null;
      if (tr && tr.height && tr.top < top + hh && tr.bottom > top) top = Math.max(floor, tr.top - hh - 16);
      /* 11-21 밤: 장면 안 카드 (꼬리표 · 영수증 — data-npc-avoid 를 단 것) 를 가리지 않는다. 아래 자리가 겹치면 장면 위쪽으로, 거기도 겹치면 아래 그대로 */
      var cards = [].filter.call(document.querySelectorAll('#scene [data-npc-avoid], #ct-world .ct-wplac'), function (c) { return !c.hidden && c.offsetWidth > 0; }).map(function (c) { return c.getBoundingClientRect(); });   /* 12-09 (점검 N3): 심사 팻말 (점수판 — 심사 문어 머리 위) 도 */
      /* 11-24 (다섯째 바퀴): 말하는 문어 자리 (머리 둘레) 도 피한다 — 말상자가 그 문어를 가리지 않게 */
      if (npcNow) { var me = npcWhere(npcNow.ln.id); if (me) cards.push({ left: me.sx - 40, right: me.sx + 40, top: me.sy - 50, bottom: me.sy + 40 }); }
      /* 11-24 (넷째 점검): 공연장에선 단상 위 (1 · 2 · 3 등 자리의 머리 둘레) 도 피한다 — 결과 때 내 캐릭터를 덮지 않게 */
      if (scene && typeof scene.inRoom === 'function' && typeof scene.stage === 'function' && typeof scene.project === 'function') {
        try {
          if (scene.inRoom() === 'hall') {
            var sg = scene.stage(), srect = sc ? sc.getBoundingClientRect() : { left: 0, top: 0 };
            (sg && Array.isArray(sg.podium) ? sg.podium.slice(0, 3) : []).forEach(function (pd) {
              var q = scene.project(pd[0], (pd[2] || 0) + 0.8, pd[1]); if (!q || !isFinite(q.x) || !isFinite(q.y)) return;
              var x = srect.left + q.x, y = srect.top + q.y; cards.push({ left: x - 36, right: x + 36, top: y - 70, bottom: y + 30 });
            });
          }
        } catch (e) { /* 장면 쪽 문제: 단상은 피하지 못해도 말은 보인다 */ }
      }
      var hit = function (y) { return cards.some(function (c) { return c.right > left && c.left < left + w && c.bottom > y - 28 && c.top < y + hh; }); };
      var up = Math.max(floor, (sc ? sc.getBoundingClientRect().top : 0) + 36);
      if (cards.length && hit(top)) {   /* 아래 → 위 → 그 사이 (8px 씩) 에서 처음으로 안 겹치는 자리. 다 겹치면 아래 그대로 */
        if (!hit(up)) top = up;
        else for (var yy = up + 8; yy < top; yy += 8) if (!hit(yy)) { top = yy; break; }
      }
      /* 12-01 (갈래 S 넘겨받음): 위아래 어디도 비지 않으면 (가로 화면에서 미용실 목록 같은 카드가 세로를 다 채울 때) 카드 옆으로 비켜 선다 — 좁혀서 (180px 까지) 왼쪽 · 오른쪽 넓은 쪽부터 */
      if (cards.length && hit(top)) {
        var keep = [w, left, hh, top], L0 = Math.max(0, r.left) + 8, R0 = Math.min(vw, r.right) - 8, near = cards.filter(function (c) { return c.right > keep[1] && c.left < keep[1] + keep[0]; });
        var blk = cards.slice(), sa2 = stickArea(), gb = $('btn-go'); if (sa2) blk.push(sa2); if (gb && !gb.hidden && gb.offsetWidth && !gb.closest('[hidden]') && goRect()) blk.push(gb.getBoundingClientRect());   /* [7-U] 숨은 큰 단추는 비키지 않는다 · 손잡이는 누르는 곳으로 (12-12) */
        var bl = Math.min.apply(null, near.map(function (c) { return c.left; })), br = Math.max.apply(null, near.map(function (c) { return c.right; }));
        var sides = [[L0, bl - 8], [br + 8, R0]].filter(function (q) { return q[1] - q[0] >= 180; }).sort(function (a, b2) { return (b2[1] - b2[0]) - (a[1] - a[0]); }), placed = false;
        sides.some(function (q) {
          w = Math.min(maxW, q[1] - q[0]); box.style.width = w + 'px'; hh = box.offsetHeight; left = q[0] + (q[1] - q[0] - w) / 2;
          var clear = function (y) { return !blk.some(function (c) { return c.right > left && c.left < left + w && c.bottom > y - 28 && c.top < y + hh; }); };
          for (var y2 = Math.max(floor, Math.min(vh, r.bottom) - hh - 12); y2 >= floor; y2 -= 8) if (clear(y2)) { top = y2; placed = true; return true; }
          return false;
        });
        if (!placed) { w = keep[0]; left = keep[1]; hh = keep[2]; top = keep[3]; box.style.width = w + 'px'; }
      }
    }
    box.style.left = (Math.round(left * dpr) / dpr) + 'px'; box.style.top = (Math.round(top * dpr) / dpr) + 'px';
  }
  /* 12-01 (주인: "말하는 문어가 화면에 보이면 머리 위 말풍선, 안 보이거나 가려지면 지금 대사창"). 같은 #npc-box 를 말풍선 꼴 (.bubble) 로 — 이름표 '이름 · 대본' ·
     읽기 (aria-live) · 누르면 다음 · Esc 는 그대로. 한 줄 14자쯤 두 줄 (풍선 하나 28자 — docs/NPC.md). 이럴 때만 말풍선: 그 문어가 지금 보이는 장소에 그려져 있고,
     머리가 장면 안 · 상태 줄 칸 아래에 있고, 말풍선 (이름표 포함) 이 화면 안이며 카드 (data-npc-avoid) · 발자국 손잡이 · 큰 단추 · 알림을 덮지 않고, 그 문어도 카드에 가려 있지 않을 때.
     창 (시트) 이 열려 있으면 늘 대사창. 말풍선은 문어를 따라간다 (npcFollow — 걷기 · 화면 밀기) */
  function npcBubble(box, floor, dpr) {
    var run = npcNow; if (!run || box.parentNode !== document.body) { box.classList.remove('bubble'); return false; }
    /* 동화 UI 에선 3D 초상 · 호감도 · 선물 칩이 함께 보이는 하단 스토리북 대화창을 쓴다 (레트로 도트는 기존 말풍선 그대로) */
    if (isCozyUi()) { box.classList.remove('bubble'); box.style.removeProperty('--tail-x'); return false; }
    var me = npcWhere(run.ln.id), vw = window.innerWidth, vh = window.innerHeight;
    var no = function () { box.classList.remove('bubble'); box.style.removeProperty('--tail-x'); return false; };
    if (!me) return no();
    var sr = me.sr, sL = Math.max(0, sr.left), sR = Math.min(vw, sr.right), sB = Math.min(vh, sr.bottom);
    if (me.hx < sL + 4 || me.hx > sR - 4 || me.sy < floor || me.sy > sB - 8) return no();   /* 머리가 장면 밖 · 상태 줄 칸 위 */
    box.classList.add('bubble'); box.style.width = '';
    var bw = box.offsetWidth, bh = box.offsetHeight, left = Math.min(Math.max(me.hx - bw / 2, sL + 8), sR - 8 - bw), top = me.hy - bh - 12;
    if (left < sL + 4 || top - 26 < floor - 28 || top + bh > vh - 4) return no();   /* floor 는 상태 줄 칸 아래 + 대사창 이름표 자리 (32) — 말풍선은 이름표 (26) 가 상태 줄 칸 4px 아래까지 */
    var rects = [].filter.call(document.querySelectorAll('#scene [data-npc-avoid]'), function (c) { return !c.hidden && c.offsetWidth > 0; }).map(function (c) { return c.getBoundingClientRect(); });
    var covered = rects.some(function (c) { return me.sx > c.left && me.sx < c.right && me.sy > c.top && me.sy < c.bottom; });   /* 문어가 카드에 가려 있다 */
    /* 12-09 (점검 N3): 공연장 심사 팻말 (점수판 · .ct-wplac) 은 심사 문어 머리 위에 선다 — 말풍선이 그 자리에 뜨면 팻말을 가렸다. 팻말에 닿으면 대사창으로 (대사창도 팻말을 피한다) */
    [].forEach.call(document.querySelectorAll('#ct-world .ct-wplac'), function (c) { if (!c.hidden && c.offsetWidth > 0) rects.push(c.getBoundingClientRect()); });
    var sa3 = stickArea(), gb3 = $('btn-go'); if (sa3) rects.push(sa3); if (gb3 && !gb3.hidden && gb3.offsetWidth && !gb3.closest('[hidden]') && goRect()) rects.push(gb3.getBoundingClientRect());   /* [7-U] 숨은 큰 단추는 비키지 않는다 · 손잡이는 누르는 곳으로 (12-12) */
    var t = $('toast'); if (t && t.classList.contains('show') && !t.classList.contains('top') && t.parentNode === document.body) rects.push(t.getBoundingClientRect());   /* 아래 알림만 — 위 알림은 말풍선을 피해 제가 비킨다 (12-09 점검 N2, npcPlace 와 같은 규칙) */
    var hitAny = rects.some(function (c) { return c.width && c.right > left && c.left < left + bw && c.bottom > top - 28 && c.top < top + bh + 10; });
    if (covered || hitAny) return no();
    box.style.setProperty('--tail-x', Math.round(Math.min(Math.max(me.hx - left, 14), bw - 14)) + 'px');
    box.style.left = (Math.round(left * dpr) / dpr) + 'px'; box.style.top = (Math.round(top * dpr) / dpr) + 'px';
    return true;
  }
  var npcFollowRaf = 0;
  function npcFollow(run) {   /* 말이 떠 있는 동안 말풍선이 문어를 따라간다 (대사창일 땐 열 장에 한 번 — 문어가 화면에 들어오면 말풍선으로) */
    cancelAnimationFrame(npcFollowRaf); var n = 0;
    (function step() {
      var box = $('npc-box'); if (npcNow !== run || !box || box.hidden) return;
      if (box.parentNode === document.body && (box.classList.contains('bubble') || ++n % 10 === 0)) npcPlace(box);
      npcFollowRaf = requestAnimationFrame(step);
    })();
  }
  var npcMarkMemo = Object.create(null);
  function npcMarkSet(id, on) { npcMarkMemo[id] = !!on; if (scene && typeof scene.npcMark === 'function') { try { scene.npcMark(id, on); } catch (e) { /* 장면 쪽 문제는 말을 막지 않는다 */ } } }
  function npcReactSet(id) { if (scene && typeof scene.npcReact === 'function') { try { scene.npcReact(id); } catch (e) { /* noop */ } } }
  function npcSyncMarks(skipId) {
    if (!scene || typeof scene.npcMark !== 'function' || !NPCR) return;
    var dk = todayKey(), tutWho = null;
    if (typeof window.TUTORIAL === 'object' && window.TUTORIAL && typeof window.TUTORIAL.targetNpc === 'function') {
      try { tutWho = window.TUTORIAL.targetNpc(S); } catch (e) { tutWho = null; }
    }
    var speaking = npcNow && npcNow.ln ? npcNow.ln.id : null;
    var list = NPCR.list ? NPCR.list(dk, hourNow()) : [];
    list.forEach(function (w) {
      if (skipId && w.id === skipId) return;
      var fav = false;
      if (FS && !trial) {
        try { var ft = FS.favTalk(S, w.id, frDay(), frCan()); if (ft && (ft.kind === 'pay' || ft.kind === 'ask')) fav = true; } catch (e) { /* noop */ }
      }
      var want = !!(w.id === speaking || w.id === tutWho || fav);
      if (npcMarkMemo[w.id] !== want) npcMarkSet(w.id, want);
    });
  }
  function npcSchedule(run, text) {
    clearTimeout(npcTimer);
    if (!run || run.giftOpen) return;
    var th = window.__ppolTest; if (th && typeof th === 'object' && th.npcHold) return;   /* 11-22 테스트 훅: 읽을 시간이 지나도 저절로 넘기지 않는다 */
    var baseMin = run.ln && run.ln.key === 'friend.event' ? 4600 : 3500;
    npcTimer = setTimeout(function () { if (npcNow === run && !run.giftOpen) npcNext(); }, Math.min(8500, Math.max(baseMin, (1500 + 65 * Array.from(text || '').length) * 1.5)) * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--speed')) || 1));
  }
  function npcRenderActs(run) {
    var box = $('npc-box'), acts = $('npc-acts'), tray = $('npc-gift-tray');
    if (!box || !acts || !tray) return;
    acts.textContent = ''; tray.textContent = '';
    var id = run && run.ln ? run.ln.id : '';
    var allow = isCozyUi() && FS && !trial && S.octopus && S.octopus.name
      && FS.IDS.indexOf(id) >= 0 && box.parentNode === document.body
      && run.ln.key !== 'friend.event' && !/^contest\./.test(run.ln.key || '');
    if (!allow) { acts.hidden = true; tray.hidden = true; return; }
    var stop = function (e) { e.stopPropagation(); };
    var dk = frDay(), b = FS.book(S), rec = (b && b.n && b.n[id]) || {};
    var ft = null; try { ft = FS.favTalk(S, id, dk, frCan()); } catch (e) { ft = null; }
    var mkIco = function (nm, sz) { return (window.CAVE_UI && typeof CAVE_UI.svg === 'function') ? CAVE_UI.svg(nm, 'act-svg', sz || 14) : null; };
    if (ft && ft.kind === 'pay') {
      var payBtn = h('button', { type: 'button', class: 'npc-act-btn pay pressable' }, [mkIco('shell', 14), h('span', { text: '답례 · ' + ft.shells })]);
      payBtn.addEventListener('pointerdown', stop);
      payBtn.addEventListener('click', function (e) { e.stopPropagation(); run.giftOpen = false; frClaim(); });
      acts.appendChild(payBtn);
    }
    var glist = FS.giftList(S, id, frInv());
    if (rec.gift === dk) {
      acts.appendChild(h('span', { class: 'npc-act-done' }, [mkIco('gift', 13), h('span', { text: '선물 완료' })]));
      run.giftOpen = false;
    } else if (glist.length) {
      var gBtn = h('button', { type: 'button', class: 'npc-act-btn gift pressable' + (run.giftOpen ? ' on' : ''), 'aria-expanded': run.giftOpen ? 'true' : 'false' }, [mkIco('gift', 14), h('span', { text: run.giftOpen ? '선물 닫기' : '선물' })]);
      gBtn.addEventListener('pointerdown', stop);
      gBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        run.giftOpen = !run.giftOpen;
        npcRenderActs(run);
        npcPlace(box);
        if (run.giftOpen) clearTimeout(npcTimer);
        else npcSchedule(run, run.ln.bubbles[run.i]);
      });
      acts.appendChild(gBtn);
    }
    var bookBtn = h('button', { type: 'button', class: 'npc-act-btn sub pressable' }, [mkIco('heart', 14), h('span', { text: '호감도' })]);
    bookBtn.addEventListener('pointerdown', stop);
    bookBtn.addEventListener('click', function (e) { e.stopPropagation(); npcEnd(false); openFriend(id); });
    acts.appendChild(bookBtn);
    acts.hidden = !acts.childNodes.length;

    if (run.giftOpen && glist.length) {
      glist.forEach(function (it) {
        var lbl = it.label + (it.knownLike ? ' · 아낌' : (it.fish ? ' · 관찰' : ''));
        var chip = h('button', { type: 'button', class: 'npc-gift-chip pressable' + (it.knownLike ? ' fav' : (it.fish ? ' fish' : '')), text: lbl });
        chip.addEventListener('pointerdown', stop);
        chip.addEventListener('click', function (e) {
          e.stopPropagation();
          run.giftOpen = false;
          frGive(id, it.kind, it);
        });
        tray.appendChild(chip);
      });
      tray.hidden = false;
    } else {
      tray.hidden = true;
    }
  }
  function npcShow() {
    var box = $('npc-box'), run = npcNow; if (!box || !run) return;
    var host = openDialog() || document.body, text = run.ln.bubbles[run.i], id = run.ln.id;
    if (box.parentNode !== host) host.appendChild(box);
    box.hidden = false;
    if (host !== document.body && typeof box.showPopover === 'function') { try { box.setAttribute('popover', 'manual'); if (!box.matches(':popover-open')) box.showPopover(); } catch (e) { /* popover 없음: 창 안이라 그대로 보인다 */ } }
    npcFace($('npc-face'), NPCR.who(id));
    var stIdx = 0;
    if (FS && S && S.user && FS.IDS.indexOf(id) >= 0) {
      try { var fb = FS.book(S); stIdx = FS.stageInfo((fb && fb.n && fb.n[id] && fb.n[id].p) || 0).idx; } catch (e) { stIdx = 0; }
    }
    var expr = (Array.isArray(run.ln.exprs) && run.ln.exprs[run.i])
      || run.ln.expr
      || (FS && typeof FS.exprFor === 'function' ? FS.exprFor(id, run.ln.key, { like: run.ln.like, fish: run.ln.fish, stage: stIdx, seed: run.ln.n || 0 }) : 'base');
    var f3 = $('npc-face-3d');
    if (f3 && window.UI3D && typeof window.UI3D.portraitUrl === 'function') {
      var src = window.UI3D.portraitUrl(id, expr);
      var prevExpr = f3.getAttribute('data-expr'), prevNpc = f3.getAttribute('data-npc-id');
      if (src && f3.getAttribute('src') !== src) f3.setAttribute('src', src);
      f3.setAttribute('data-expr', expr);
      f3.setAttribute('data-npc-id', id);
      if (prevNpc === id && prevExpr && prevExpr !== expr) {
        f3.classList.remove('pop');
        void f3.offsetWidth;
        f3.classList.add('pop');
      }
    }
    box.setAttribute('data-expr', expr);
    var meta = $('npc-meta'), hearts = $('npc-hearts'), stageEl = $('npc-stage'), evEl = $('npc-ev-title');
    if (meta && hearts && stageEl && evEl) {
      /* 호감도는 주민 대화 옆에 바로 띄우지 않고 전용 '이웃 호감도' 창(#friend-sheet)에서 확인한다. 대화창엔 추억 장면·생일 배지만 노출 */
      hearts.textContent = ''; hearts.hidden = true;
      stageEl.textContent = ''; stageEl.hidden = true;
      if (isCozyUi() && FS && FS.IDS.indexOf(id) >= 0) {
        if (run.ln.evTitle) { evEl.textContent = '추억 · ' + run.ln.evTitle; evEl.hidden = false; evEl.classList.remove('bday'); meta.hidden = false; }
        else if (npcIsBday(id)) { evEl.textContent = '오늘 생일 · 선물 보너스'; evEl.hidden = false; evEl.classList.add('bday'); meta.hidden = false; }
        else { evEl.textContent = ''; evEl.hidden = true; evEl.classList.remove('bday'); meta.hidden = true; }
      } else {
        evEl.textContent = ''; evEl.hidden = true; evEl.classList.remove('bday'); meta.hidden = true;
      }
    }
    $('npc-tag').textContent = run.ln.tag; $('npc-text').textContent = text;
    $('npc-next').setAttribute('aria-label', run.i < run.ln.bubbles.length - 1 ? '다음 말' : '말 닫기');
    box.setAttribute('data-npc', id); box.setAttribute('data-more', run.i < run.ln.bubbles.length - 1 ? '1' : '0');
    box.classList.toggle('is-event', run.ln.key === 'friend.event');
    npcRenderActs(run);
    npcPlace(box); npcFollow(run);
    if (host !== document.body) [200, 420].forEach(function (ms) { setTimeout(function () { if (npcNow === run && box.parentNode === host) npcPlace(box); }, ms); });   /* 11-24: 시트가 다 올라온 뒤 다시 잰다 (올라오는 동안 재면 8~24px 낮게 놓였다) */
    npcSchedule(run, text);
  }
  function npcNext() { if (!npcNow) return; if (npcNow.i < npcNow.ln.bubbles.length - 1) { npcNow.i++; npcShow(); } else npcEnd(true); }
  function npcEnd(done) {
    var run = npcNow, box = $('npc-box'); if (!run) return;
    npcNow = null; clearTimeout(npcTimer); npcLookBack();
    if (box) {
      var had = box.contains(document.activeElement);
      try { if (box.matches(':popover-open')) box.hidePopover(); } catch (e) { /* popover 없음 */ }
      box.removeAttribute('popover'); box.hidden = true; box.classList.remove('bubble', 'is-event');
      $('npc-tag').textContent = ''; $('npc-text').textContent = '';
      var acts = $('npc-acts'), tray = $('npc-gift-tray'), meta = $('npc-meta'), evEl = $('npc-ev-title');
      if (acts) { acts.textContent = ''; acts.hidden = true; }
      if (tray) { tray.textContent = ''; tray.hidden = true; }
      if (meta) meta.hidden = true;
      if (evEl) { evEl.textContent = ''; evEl.hidden = true; }
      cancelAnimationFrame(npcFollowRaf);
      if (box.parentNode !== document.body) document.body.appendChild(box);
      if (had && run.opener && run.opener.focus && document.contains(run.opener)) { try { run.opener.focus({ preventScroll: true }); } catch (e) { run.opener.focus(); } }
    }
    npcSyncMarks(run.ln.id);
    npcMarkSet(run.ln.id, false);
    run.res(!!done);
    /* 12-12 · Phase 2: 칸이 올라 이어 말할 줄이나 호감도 추억 장면이 있으면 다 읽은 뒤에 이어 띄운다 */
    if (done && run.up) {
      var up = run.up, upId = run.ln.id;
      if (Array.isArray(up) && up.length) {
        setTimeout(function () { friendSpeak(upId, 'friend.seed', up, null, { expr: 'shy' }); }, 280);
      } else if (up && up.event && Array.isArray(up.event.bubbles) && up.event.bubbles.length) {
        var ev = up.event;
        setTimeout(function () {
          if (FS) toast(FS.nameOf(upId) + ' · 추억 장면: ' + ev.title);
          friendSpeak(upId, 'friend.event', ev.bubbles, null, { exprs: ev.exprs, evTitle: ev.title });
        }, 280);
      }
    }
  }
  /* 계약 C7: APP.npcSay(id, key, vars) → Promise<boolean> (줄을 끝까지 봤으면 true · 접혔거나 보일 수 없으면 false). 갈래는 차례로 돈다 (같은 줄이 연달아 안 나오게 — 난수 없음) */
  var npcGateSt = { visit: {}, day: '', daySaid: {} };   /* 12-01 P0-6: 직원 말 줄이기 (NPC.gate) — 방에 들고 나면 visit 을 비운다 */
  /* 12-09 (점검 N5): '그날 한 번' 줄 (cafe.hello) 은 저장 칸 S.user.story.daySaid = { day, said } 에도 둔다 — 새로고침해도 그날은 한 번.
     덧붙이기만: 옛 저장엔 칸이 없다 = 오늘 아직 안 함. 날이 바뀌면 NPC.gate 가 비우고, 여기서 새 날로 다시 적는다. 들름마다 한 번 (visit) 은 저장하지 않는다 */
  function npcGatePass(id, key) {
    var day = todayKey(), sv = storyState(), sd = sv.daySaid;
    if (npcGateSt.day !== day && sd && sd.day === day && sd.said && typeof sd.said === 'object') { npcGateSt.day = day; npcGateSt.daySaid = Object.assign({}, sd.said); }
    var before = npcGateSt.day + '|' + Object.keys(npcGateSt.daySaid || {}).join(',');
    if (!NPCR.gate(npcGateSt, id, key, day)) return false;
    if (npcGateSt.day + '|' + Object.keys(npcGateSt.daySaid || {}).join(',') !== before) { sv.daySaid = { day: npcGateSt.day, said: Object.assign({}, npcGateSt.daySaid) }; save(); }
    return true;
  }
  /* 문어 한 줄을 띄운다 (12-12: 대본 줄 · 이웃의 새 말 모두 이 길로 — up = 이 줄을 다 읽은 뒤에 이어 말할 풍선들 또는 추억 장면) */
  function npcRun(ln, up) {
    npcEnd(false);   /* 앞의 말은 접는다 (한 번에 하나) */
    return new Promise(function (res) { npcNow = { ln: ln, i: 0, res: res, opener: document.activeElement, at: performance.now(), up: up || null, giftOpen: false }; npcReactSet(ln.id); npcMarkSet(ln.id, true); tutSync('meet'); npcShow(); npcLook(npcNow); });
  }
  function npcSay(id, key, vars) {
    if (!NPCR || sceneMode !== '3d' || !$('npc-box')) return Promise.resolve(false);
    if (typeof NPCR.gate === 'function' && !npcGatePass(id, key)) return Promise.resolve(false);
    var k = id + ' ' + key, n = npcCount[k] = npcCount[k] == null ? NPCR.hash(todayKey() + k) % 60 : npcCount[k] + 1;
    var ln = NPCR.line(id, key, vars, n, key === 'talk' ? npcMore(id) : null); if (!ln) return Promise.resolve(false);
    return npcRun(ln, friendTalk(id));   /* 12-12: 말을 걸면 사이 +1 (하루 한 번). 칸이 오르면 그 줄/추억을 이어 말한다 */
  }
  /* 11-24 (다섯째 바퀴 · 주인 "문어 npc들은 안 보이고 창으로만 뜨는데"): 말하는 문어가 화면에 보이게.
     · npcWhere(id): 장면이 그 문어를 지금 보이는 장소에 그려 두었으면 그 자리 (scene.npcWhere — [7-N] 장면 블록). 공연장의 심사 문어는 judge0..2 (콘테스트 갈래의 순서 clothes · goods · cafe).
     · npcLook: 그 문어가 화면 가운데 띠 (가로 20~80 % · 상태 줄 칸 아래 ~ 말상자 위) 밖이면 화면을 그 문어 쪽으로 민다 (scene.roomFocus — 위에서 3분의 1). 다른 갈래가 카드 (data-npc-avoid) 를
       띄워 화면을 맞추고 있거나 공연장 쇼 중이면 그쪽이 화면을 쥔다 (밀지 않는다). 말이 끝나고 다음 말이 0.5 s 안에 안 오면 화면을 내 캐릭터 쪽으로 되돌린다 (scene.roomHome).
     · 말상자는 그 문어 자리를 피해 놓는다 (npcPlace) */
  var NPC_JUDGE = { clothes: 'judge0', goods: 'judge1', cafe: 'judge2' }, npcLooked = false, npcHomeT = 0;
  function npcWhere(id) {
    if (!scene || typeof scene.npcWhere !== 'function' || typeof scene.project !== 'function') return null;
    var w = null;
    try {
      var hall = typeof scene.inRoom === 'function' && scene.inRoom() === 'hall';
      w = (hall && NPC_JUDGE[id] ? scene.npcWhere(NPC_JUDGE[id]) : null) || scene.npcWhere(id);
      if (!w) return null;
      var q = scene.project(w.x, w.y + 0.35, w.z), sr = $('scene').getBoundingClientRect(), hq = scene.project(w.x, w.y + 1.15, w.z);   /* hq: 머리 위 (12-01 말풍선 꼬리 끝) */
      if (!q || !isFinite(q.x) || !isFinite(q.y)) return null;
      if (!hq || !isFinite(hq.x) || !isFinite(hq.y)) hq = { x: q.x, y: q.y - 40 };
      return { x: w.x, y: w.y, z: w.z, sx: sr.left + q.x, sy: sr.top + q.y, hx: sr.left + hq.x, hy: sr.top + hq.y, hall: hall, sr: sr };
    } catch (e) { return null; }
  }
  function npcLook(run, again) {   /* again: 0.45 s 뒤 한 번 더 본다 (그 사이 화면이 되돌아가는 중이었으면 — 앞 말의 roomHome — 처음 잰 자리는 가는 길의 자리다) */
    clearTimeout(npcHomeT);
    var w = npcWhere(run.ln.id); if (!w || typeof scene.roomFocus !== 'function') return false;
    if (w.hall || document.querySelector('#scene [data-npc-avoid]:not([hidden])')) return false;
    var box = $('npc-box'), br = box && !box.hidden ? box.getBoundingClientRect() : null, vw = window.innerWidth, vh = window.innerHeight, top = 0;
    ['status', 'brain-tag', 'btn-bag', 'scene-ctl'].forEach(function (id) { var e = $(id); if (e && !e.hidden && e.offsetWidth) { var r = e.getBoundingClientRect(); if (r.bottom < vh / 2) top = Math.max(top, r.bottom); } });
    var low = br && br.top > vh / 2 && !box.classList.contains('bubble') ? br.top - 28 : vh, ROOM = 124;   /* ROOM: 머리 위 말풍선 (이름표 26 · 두 줄 76 · 꼬리 12 · 틈) 자리 — 12-01 */
    if (w.sx >= vw * 0.2 && w.sx <= vw * 0.8 && w.hy >= top + ROOM && w.sy <= low - 24) {   /* 이미 잘 보인다 (머리 위에 말풍선 자리까지) */
      if (!again) setTimeout(function () { if (npcNow === run) { npcLook(run, true); if (box && !box.hidden) npcPlace(box); } }, 450);
      return false;
    }
    /* 그 문어를 위에서 3분의 1 쯤에 — 단 머리 위에 말풍선 자리가 남게 (가로 화면처럼 낮은 화면에선 맞출 점을 머리보다 위로 잡아 문어가 그만큼 내려앉게) */
    var pxm = (w.sy - w.hy) / 0.8, yT = w.sr.top + w.sr.height / 3, lift = pxm > 5 ? Math.max(0, (top + ROOM - yT) / pxm) : 0;
    var ok = false; try { ok = !!scene.roomFocus(w.x, w.z, lift > 0 ? w.y + 1.15 + lift : w.y + 0.4); } catch (e) { ok = false; }
    if (ok) { npcLooked = true; [320, 700].forEach(function (ms) { setTimeout(function () { if (npcNow === run && box && !box.hidden) npcPlace(box); }, ms); }); }
    return ok;
  }
  function npcLookBack() {   /* 말이 끝났다: 다음 말이 곧 오지 않으면 화면을 내 캐릭터 쪽으로 */
    if (!npcLooked) return; clearTimeout(npcHomeT);
    npcHomeT = setTimeout(function () { if (npcNow || !npcLooked) return; npcLooked = false; if (scene && typeof scene.roomHome === 'function') { try { scene.roomHome(); } catch (e) { /* 장면 쪽 문제 */ } } }, 500);
  }
  /* 장면에 오늘의 문어들 (V 갈래의 scene.npcSet 이 있을 때만). 가게 문어를 가게 앞과 방 안 keeper 칸 어디에 그릴지는 장면이 정한다 (계약 C14) */
  function npcResident(id) {   /* → 한 일 ('say' | 'sleep' | 'null') */
    if (!NPCR || sceneMode !== '3d') return null;
    if (npcNow && npcNow.ln.id === id) { npcNext(); return 'say'; }
    var key = NPCR.residentKey(userState(), id, todayKey(), hourNow());
    if (!key) { toast(NPCR.SLEEP_SAY); return 'sleep'; }
    if (key === 'home.first') { save(); npcSay(id, key); return 'say'; }   /* 12-13: 처음 만나는 인사는 부탁보다 먼저 (한 번뿐인 순간) */
    if (npcBirthday(id)) { save(); return 'say'; }   /* 12-16: 생일인 이웃은 그날 처음 누를 때 생일 한마디가 먼저 (그날 한 번 — 부탁 · 평소 말은 다음에 누를 때 그대로) */
    if (npcFavor(id)) return 'say';   /* 12-13: 깨어 있는 이웃이면 오늘의 부탁 · 답례가 먼저 (밤에 잠든 이웃은 위에서 걸린다) */
    save(); npcSay(id, key); return 'say';
  }
  /* 12-13 · Phase 2: 계절 · 날씨 · 시간대 생활 대사 + 사이가 깊을 때의 친밀도 씨앗 줄을 말풀에 자연스럽게 더한다 */
  function npcMore(id) {
    if (!FS || trial) return null;
    try {
      var b = FS.book(S), p = b && b.n && b.n[id] ? (b.n[id].p | 0) : 0, st = FS.stageInfo(p).idx;
      var more = [];
      if (st >= 2) FS.seedsFor(id, st).forEach(function (v) { more.push(v); });
      if (typeof FS.worldTalk === 'function') {
        var sea = (scene && typeof scene.season === 'function' ? scene.season() : null) || (GA ? GA.seasonOfMonth(new Date().getMonth() + 1) : 'spring');
        var wx = weatherFor(S.room.lantern);
        FS.worldTalk(id, { season: sea, weather: wx, hour: hourNow() }).forEach(function (v) { more.push(v); });
      }
      more = more.filter(function (v) { return Array.isArray(v) && v.length && v.every(function (s) { return typeof s === 'string' && s.trim() && Array.from(s).length <= 28; }); });
      return more.length ? { more: more } : null;
    } catch (e) { return null; }
  }
  /* 이웃을 눌렀다 (12-13 · 트랙2): 한 길로 모은다.
     · 오늘의 부탁을 한 이웃이면 — 아직 안 했으면 그 부탁을 꺼내고 (그 말을 읽은 뒤 말 걸기 +1 · 칸이 오르면 그 줄도), 다 했으면 그 자리에서 답례를 받는다 (조개 · 사이 — 살림을 열지 않아도 된다).
     · 그 밖엔 대본 talk (사이는 npcMore 가 말풀을 늘린다) */
  function npcTap(id) {
    if (!NPCR || sceneMode !== '3d') return null;
    if (npcNow && npcNow.ln.id === id) { npcNext(); return 'next'; }
    if (npcBirthday(id)) return 'say';   /* 12-16: 생일 한마디가 먼저 (그날 한 번) */
    if (npcFavor(id)) return 'say';
    save(); npcSay(id, 'talk'); return 'say';
  }
  /* 12-16 (출시 손질): 생일인 이웃을 그날 처음 누르면 생일 한마디 (js/npc.js 의 BDAY — 대본 그대로) + 짧은 생일 가락 · 진동.
     그날 한 번: NPC.gate 의 '그날 한 번' 칸 (S.user.story.daySaid — 새로고침해도 한 번). 말 걸기 +1 (friendTalk · 하루 한 번) 은 이 한마디가 받는다 — 칸이 오르면 그 줄 · 추억 장면이 이어진다.
     말할 수 없는 때 (2D · 말상자 없음 · 그려 보기) 엔 칸을 쓰지 않고 넘긴다 → 평소 길 (부탁 · talk) 그대로. 한 일이 있으면 true.
     제 가게 안의 가게 문어 (room.key === id) 도 넘긴다 — 거기선 그 톡이 계산대 목록을 열고 (shopRoomInit), 목록이 뜨면서 하던 말을 접는다 (listOpen). 생일 한마디는 가게 앞에서 듣는다 */
  function npcBirthday(id) {
    if (!NPCR || typeof NPCR.birthday !== 'function' || trial || sceneMode !== '3d' || !$('npc-box') || room.key === id || !npcIsBday(id)) return false;
    var ln = NPCR.birthday(id, NPCR.hash(todayKey() + id) % 60); if (!ln) return false;
    if (!npcGatePass(id, 'birthday')) return false;
    if (!friendSpeak(id, 'birthday', ln.bubbles, friendTalk(id), { expr: 'happy' })) return false;
    villFx('birthday', '', 'party');
    return true;
  }
  /* 오늘의 부탁이 이 이웃 것이면: 다 했으면 그 자리에서 답례 (frClaim) · 아직이면 부탁하는 말 (그 뒤 말 걸기 +1). 했으면 'say', 아니면 null */
  function npcFavor(id) {
    if (!FS || trial) return null;
    var ft = null; try { ft = FS.favTalk(S, id, frDay(), frCan()); } catch (e) { ft = null; }
    if (!ft) return null;
    if (ft.kind === 'pay') { frClaim(); return 'say'; }
    if (ft.kind === 'ask' && ft.line && ft.line.length && friendSpeak(id, 'friend.fav', ft.line, friendTalk(id))) return 'say';
    return null;
  }
  function npcSync(force) {   /* force: 같은 날이어도 다시 넘긴다 (시험 · 장면이 다시 지어졌을 때) */
    if (!NPCR || !scene || typeof scene.npcSet !== 'function') return false;
    var dk = todayKey(), h = hourNow(), stamp = dk + '|' + NPCR.phase(h); if (npcDay === stamp && !force) return false;   /* 11-24: 시간 칸 (낮 · 저녁 · 밤) 이 바뀌어도 다시 — 집에 사는 넷이 밤엔 잔다 */
    try { scene.npcSet(NPCR.list(dk, h)); npcDay = stamp; npcSyncMarks(); return true; } catch (e) { return false; }
  }
  /* 게시판 (#btn-plaza-board → #story-sheet): 낡은 쪽지 넷을 그림 + 한 줄로. 본 쪽지는 S.user.story.notices 에 날짜로 (계약 C8) */
  function storyState() { var u = userState(); if (NPCR) NPCR.normalize(u); return u.story; }
  var STORY_PAL = { k: '#3b2a20', s: '#b9a98a', w: '#7fa3b0', o: '#2f6f7a', p: '#c98a2b', r: '#a8573f', m: '#f3ead6' };
  var STORY_PIC = {   /* 그림 40×24 px: [색 열쇠, x, y, w, h]… · 'O' = 작은 문어 (x, y, 자는가) */
    help: [['s', 0, 20, 40, 1], ['p', 4, 12, 8, 8], ['k', 4, 15, 8, 1], ['p', 13, 14, 6, 6], ['k', 13, 16, 6, 1], ['p', 6, 6, 6, 6], ['k', 6, 8, 6, 1], ['O', 24, 11, 0], ['p', 33, 9, 4, 3], ['k', 34, 12, 1, 4]],
    'catch': [['w', 0, 19, 40, 2], ['r', 6, 14, 22, 4], ['k', 8, 18, 18, 1], ['k', 16, 3, 1, 11], ['m', 17, 4, 7, 6], ['s', 9, 11, 3, 2], ['s', 12, 10, 3, 3], ['s', 20, 11, 4, 2], ['w', 23, 9, 3, 2], ['O', 29, 8, 0]],
    quiet: [['w', 0, 20, 40, 2], ['p', 2, 16, 30, 2], ['k', 5, 18, 2, 5], ['k', 17, 18, 2, 5], ['k', 28, 18, 2, 5], ['O', 9, 7, 1], ['m', 31, 2, 5, 5], ['s', 33, 2, 3, 3], ['k', 24, 8, 3, 1], ['k', 26, 9, 1, 1], ['k', 24, 10, 3, 1]],
    leave: [['w', 0, 18, 40, 4], ['m', 0, 19, 6, 1], ['m', 12, 20, 6, 1], ['m', 28, 19, 6, 1], ['r', 22, 13, 12, 4], ['k', 28, 5, 1, 8], ['m', 29, 6, 5, 5], ['s', 2, 8, 10, 10], ['r', 1, 5, 12, 3], ['k', 5, 11, 4, 4], ['p', 5, 12, 4, 1], ['p', 5, 14, 4, 1]]
  };
  function storyPic(cv, name) {
    var dpr = window.devicePixelRatio || 1, k = Math.max(1, Math.round(3 * dpr)), c = cv.getContext('2d');
    cv.width = 40 * k; cv.height = 24 * k; cv.style.width = (40 * k / dpr) + 'px'; cv.style.height = (24 * k / dpr) + 'px';
    c.imageSmoothingEnabled = false; c.clearRect(0, 0, cv.width, cv.height);
    function R(col, x, y, w, h) { c.fillStyle = col; c.fillRect(x * k, y * k, w * k, h * k); }
    (STORY_PIC[name] || []).forEach(function (r) {
      if (r[0] !== 'O') { R(STORY_PAL[r[0]], r[1], r[2], r[3], r[4]); return; }
      var x = r[1], y = r[2];   /* 작은 문어 8×9 */
      R(STORY_PAL.o, x + 1, y, 6, 1); R(STORY_PAL.o, x, y + 1, 8, 5); R(STORY_PAL.o, x, y + 6, 2, 2); R(STORY_PAL.o, x + 3, y + 6, 2, 2); R(STORY_PAL.o, x + 6, y + 6, 2, 2);
      if (r[3]) { R(STORY_PAL.k, x + 1, y + 3, 2, 1); R(STORY_PAL.k, x + 5, y + 3, 2, 1); } else { R(STORY_PAL.k, x + 2, y + 2, 1, 2); R(STORY_PAL.k, x + 5, y + 2, 1, 2); }
    });
  }
  /* 11-21 UI 둘째: 처음 세 줄의 그림 (한 줄에 한 장, 그림 80×60 px): 도시의 사무실 · 바다로 가는 길 · 다락 창. [색, x, y, w, h]… · 'O' = 작은 문어 (x, y, 색, 눈 감음) */
  var VIG = [
    [['#1b2444', 0, 0, 80, 60], ['#24305a', 4, 4, 72, 30], ['#141a33', 8, 14, 10, 20], ['#141a33', 20, 8, 8, 26], ['#141a33', 30, 18, 12, 16], ['#141a33', 44, 10, 9, 24], ['#141a33', 55, 16, 8, 18], ['#141a33', 65, 12, 9, 22],
      ['#e8c46a', 10, 17, 2, 2], ['#e8c46a', 14, 23, 2, 2], ['#e8c46a', 22, 11, 2, 2], ['#e8c46a', 24, 19, 2, 2], ['#e8c46a', 33, 22, 2, 2], ['#e8c46a', 38, 27, 2, 2], ['#e8c46a', 46, 14, 2, 2], ['#e8c46a', 49, 22, 2, 2], ['#e8c46a', 57, 20, 2, 2], ['#e8c46a', 67, 16, 2, 2], ['#e8c46a', 70, 25, 2, 2],
      ['#0f1428', 39, 4, 2, 30], ['#0f1428', 4, 34, 72, 2], ['#2a2f4a', 0, 36, 80, 24],
      ['O', 3, 36, '#4a86d8'], ['O', 19, 36, '#9a5cc8'], ['O', 35, 36, '#4fa868'], ['O', 51, 36, '#f08a3c'],
      ['#e8c9a0', 67, 38, 6, 6], ['#5a3b28', 66, 36, 8, 3], ['#5a3b28', 66, 39, 1, 3], ['#2a1d16', 68, 40, 1, 2], ['#2a1d16', 71, 40, 1, 2],
      ['#5a4636', 0, 44, 80, 3], ['#3b2a20', 0, 47, 80, 13], ['#4a352a', 0, 52, 80, 1],
      ['#0f1428', 12, 37, 5, 7], ['#9fd0e0', 12, 38, 1, 5], ['#0f1428', 28, 37, 5, 7], ['#9fd0e0', 28, 38, 1, 5], ['#0f1428', 44, 37, 5, 7], ['#9fd0e0', 44, 38, 1, 5], ['#0f1428', 60, 37, 5, 7], ['#9fd0e0', 60, 38, 1, 5], ['#0f1428', 75, 38, 4, 6], ['#9fd0e0', 75, 39, 1, 4],
      ['#f3ead6', 6, 48, 4, 3], ['#f3ead6', 7, 47, 4, 1], ['#f3ead6', 22, 47, 5, 4], ['#f3ead6', 38, 48, 4, 3], ['#f3ead6', 53, 47, 5, 2], ['#f3ead6', 54, 49, 5, 2], ['#f3ead6', 56, 46, 4, 1]],
    [['#f6c9a0', 0, 0, 80, 10], ['#f8dcb4', 0, 10, 80, 8], ['#fbecc8', 0, 18, 80, 6], ['#fff6dc', 34, 14, 12, 10], ['#5f9fb8', 0, 24, 80, 4], ['#7fb8c8', 0, 28, 80, 3], ['#f3ead6', 30, 25, 20, 1],
      ['#6f9a5a', 0, 31, 80, 29], ['#5a8548', 0, 28, 26, 6], ['#5a8548', 56, 27, 24, 7], ['#4a7440', 0, 34, 14, 26], ['#4a7440', 68, 36, 12, 24],
      ['#a8573f', 46, 26, 5, 2], ['#f3ead6', 46, 28, 5, 3], ['#a8573f', 53, 27, 4, 2], ['#f3ead6', 53, 29, 4, 2], ['#a8573f', 28, 27, 4, 2], ['#f3ead6', 28, 29, 4, 2],
      ['#e8d2a0', 38, 31, 4, 4], ['#e8d2a0', 37, 35, 7, 5], ['#e8d2a0', 34, 40, 11, 6], ['#e8d2a0', 30, 46, 16, 7], ['#e8d2a0', 25, 53, 24, 7],
      ['#5a3b28', 58, 38, 1, 10], ['#c98a2b', 55, 38, 7, 3],
      ['#5a3b28', 34, 44, 6, 3], ['#e8c9a0', 35, 46, 4, 3], ['#3f5f8a', 34, 49, 6, 6], ['#2a1d16', 34, 55, 2, 3], ['#2a1d16', 38, 55, 2, 3], ['#a8573f', 40, 49, 3, 5],
      ['#3f6a38', 8, 38, 6, 8], ['#3f6a38', 6, 41, 10, 4], ['#5a3b28', 10, 46, 2, 4], ['#3f6a38', 70, 42, 6, 8], ['#3f6a38', 68, 45, 10, 4], ['#5a3b28', 72, 50, 2, 4]],
    [['#3b2a20', 0, 0, 80, 60], ['#4a352a', 0, 9, 80, 1], ['#4a352a', 0, 19, 80, 1], ['#4a352a', 0, 29, 80, 1], ['#4a352a', 0, 39, 80, 1], ['#2a1d16', 0, 0, 80, 3],
      ['#2a1d16', 24, 6, 32, 30], ['#24305a', 26, 8, 28, 26], ['#33406e', 26, 22, 28, 12], ['#fff6dc', 43, 11, 6, 6], ['#24305a', 46, 11, 3, 3], ['#f3ead6', 30, 12, 1, 1], ['#f3ead6', 36, 17, 1, 1], ['#f3ead6', 50, 20, 1, 1], ['#f3ead6', 33, 26, 1, 1],
      ['#2a1d16', 39, 8, 2, 26], ['#2a1d16', 26, 20, 28, 2], ['#5a4636', 22, 36, 36, 3],
      ['#4a5584', 20, 39, 40, 2], ['#3f4870', 16, 41, 48, 3], ['#5a4636', 0, 44, 80, 16], ['#4a352a', 0, 44, 80, 1], ['#4a352a', 0, 52, 80, 1], ['#6a5a52', 18, 44, 44, 8],
      ['O', 36, 37, '#2a1d16'], ['#f3ead6', 38, 39, 1, 2], ['#f3ead6', 41, 39, 1, 2],
      ['#c98a2b', 66, 28, 6, 8], ['#f6d98a', 67, 30, 4, 4], ['#2a1d16', 68, 26, 2, 2], ['#5a3b28', 10, 30, 10, 14], ['#4a352a', 10, 36, 10, 1]]
  ];
  function storyVig(cv, n) {   /* 화면 폭 (세로는 절반 아래) 에 들어가는 가장 큰 정수 배율 */
    var dpr = window.devicePixelRatio || 1, k = Math.max(1, Math.floor(Math.min(window.innerWidth * dpr / 80, window.innerHeight * 0.5 * dpr / 60))), c = cv.getContext('2d');
    cv.width = 80 * k; cv.height = 60 * k; cv.style.width = (80 * k / dpr) + 'px'; cv.style.height = (60 * k / dpr) + 'px';
    c.imageSmoothingEnabled = false; c.clearRect(0, 0, cv.width, cv.height);
    function R(col, x, y, w, h) { c.fillStyle = col; c.fillRect(x * k, y * k, w * k, h * k); }
    (VIG[n] || []).forEach(function (r) {
      if (r[0] !== 'O') { R(r[0], r[1], r[2], r[3], r[4]); return; }
      var x = r[1], y = r[2], col = r[3];
      R(col, x + 1, y, 6, 1); R(col, x, y + 1, 8, 5); R(col, x, y + 6, 2, 2); R(col, x + 3, y + 6, 2, 2); R(col, x + 6, y + 6, 2, 2);
      if (col !== '#2a1d16') { R('#2a1d16', x + 2, y + 2, 1, 2); R('#2a1d16', x + 5, y + 2, 1, 2); }
    });
  }
  function openStory() {
    var d = $('story-sheet'), ol = $('story-notes'); if (!NPCR || !d || !ol || sceneMode !== '3d') return false;
    if (!ol.childElementCount) NPCR.notices.forEach(function (n) {
      var li = document.createElement('li'), cv = document.createElement('canvas'), p = document.createElement('p');
      li.className = 'story-note'; cv.className = 'story-pic'; cv.setAttribute('aria-hidden', 'true'); p.textContent = n.text; storyPic(cv, n.pic);
      li.appendChild(cv); li.appendChild(p); ol.appendChild(li);
    });
    storyState(); if (NPCR.seeNotices(S.user, todayKey())) save();
    showDialog(d); return true;
  }
  /* 처음 한 번 보는 세 줄 (js/intro.js 의 go 가 타이틀을 누른 직후 부른다 — 이름 짓기 앞). 하늘 위에 한 줄씩, 글자가 차례로 찍힌다. 본 날짜는 S.user.story.intro 에
     (이름을 저장할 때 함께 남는다). 이름이 이미 있거나 본 적이 있으면 바로 done. 자동화 브라우저는 ?story=1 일 때만 (입장 연출과 같은 규칙 — 기존 검사는 그대로).
     12-15 (주인: "다음 보려다가 건너뛰기가 되어버려 … 건너뛰기 대신에 꾹 눌러서 2배속 … 꾹 누르는 동안에는 >> x 2"): 건너뛰기 단추를 없앴다.
       · 짧게 누르면 (화면 어디든 · Enter · Space): 찍는 중이면 그 줄을 마저 보이고, 다 보였으면 다음 줄 (셋째 줄 뒤엔 이름 짓기)
       · 꾹 누르면 (0.25초 넘게): 누르는 동안 2배속 — 글자가 두 배로 찍히고, 줄이 끝나면 잠깐 쉬었다 스스로 다음 줄로. #story-fast (>> x 2) 가 뜬다. 떼면 그 자리에서 다시 기다린다 (뗀 손가락의 click 은 '다음' 이 아니다)
       · Esc 는 자판으로 나가는 길 (화면에 단추는 없다)
     줄 글자는 처음부터 다 들어 있고 (낭독은 한 번 · 줄바꿈이 찍는 동안 안 흔들린다) 글자마다 span.on 으로 보이기만 한다. 모션 감소면 줄이 한꺼번에 나타난다.
     검사용 표시: #story-intro 의 data-state (typing | rest) · data-fast */
  function storyIntro(done) {
    var el = $('story-intro'), force = /[?&]story=1(&|$)/.test(location.search);
    if (typeof done !== 'function') done = function () {};
    if (!NPCR || !el || S.octopus.name || storyState().intro || (navigator.webdriver && !force) || !el.hidden) { done(); return false; }
    var p = $('story-line'), nx = $('story-next'), ff = $('story-fast'), i = 0, over = false, t0 = Date.now(), armed = false;   /* 타이틀을 누른 그 손가락의 click 이 첫 줄을 넘기지 않게: 이 화면을 새로 누른 것이거나 (armed) 0.4초가 지난 뒤에만 받는다 */
    var CH = 55, HOLD = 250, REST = 900;   /* 한 글자 (ms) · 이만큼 누르고 있으면 '꾹' · 다 찍힌 줄에서 쉬는 시간 (2배속이라 실제로는 절반) */
    var chars = [], n = 0, acc = 0, rest = 0, last = 0, raf = 0, fast = false, held = false, holdT = 0, ateAt = 0, kHeld = null, kOff = 0;
    function mark() { el.setAttribute('data-state', n < chars.length ? 'typing' : 'rest'); }
    function reveal(k) { for (; n < k && n < chars.length; n++) chars[n].className = 'on'; mark(); }
    function cost(j) {   /* j 째 글자가 찍히기까지 (ms): 빈칸은 시간을 안 쓴다, 쉼표 · 마침표 뒤엔 숨 한 번 */
      if (chars[j].textContent === ' ') return 0;
      var q = j - 1; while (q >= 0 && chars[q].textContent === ' ') q--;
      var prev = q >= 0 ? chars[q].textContent : '';
      return CH + (prev === '.' ? 260 : prev === ',' ? 160 : 0);
    }
    function show() {
      var line = NPCR.intro[i], fr = document.createDocumentFragment(), j, sp;
      p.textContent = ''; chars = []; n = 0; acc = 0; rest = 0;
      for (j = 0; j < line.length; j++) { sp = document.createElement('span'); sp.textContent = line.charAt(j); fr.appendChild(sp); chars.push(sp); }
      p.appendChild(fr);
      el.setAttribute('data-n', String(i + 1));
      if (reduced()) reveal(chars.length); else mark();
      var vg = $('story-vig'); if (vg) { storyVig(vg, i); vg.classList.remove('in'); void vg.offsetWidth; vg.classList.add('in'); }
    }
    function setFast(on) { fast = !!on; rest = 0; if (ff) ff.hidden = !fast; if (fast) el.setAttribute('data-fast', '1'); else el.removeAttribute('data-fast'); }
    function press() { held = true; clearTimeout(holdT); holdT = setTimeout(function () { if (held && !over) setFast(true); }, HOLD); }
    function release() { var was = fast; held = false; clearTimeout(holdT); if (fast) setFast(false); return was; }   /* true = 꾹 누르던 것을 뗐다 (다음으로 치지 않는다) */
    function unkey() { clearTimeout(kOff); document.removeEventListener('keydown', key, true); document.removeEventListener('keyup', keyUp, true); window.removeEventListener('blur', onBlur); }
    function end() {
      if (over) return; over = true;
      cancelAnimationFrame(raf); release();
      if (kHeld === null) unkey(); else kOff = setTimeout(unkey, 10000);   /* Enter 를 누른 채 끝났으면: 손을 뗄 때까지 되풀이 keydown 을 여기서 먹는다 (바로 뜨는 이름 창이 그 Enter 로 닫히지 않게) */
      storyState().intro = todayKey();
      el.classList.add('leaving');
      setTimeout(function () { el.hidden = true; el.classList.remove('leaving'); p.textContent = ''; el.removeAttribute('data-state'); }, reduced() ? 0 : 260);
      done();
    }
    function advance() { if (i < NPCR.intro.length - 1) { i++; show(); } else end(); }
    function tap() { if (over || (!armed && Date.now() - t0 < 400)) return; if (n < chars.length) reveal(chars.length); else advance(); }
    function tick(now) {
      if (over) return;
      var dt = last ? Math.min(100, now - last) : 0, c; last = now;
      if (n < chars.length) { acc += dt * (fast ? 2 : 1); while (n < chars.length && acc >= (c = cost(n))) { acc -= c; reveal(n + 1); } }
      else if (fast) { rest += dt * 2; if (rest >= REST) { rest = 0; advance(); } }
      if (!over) raf = requestAnimationFrame(tick);
    }
    function key(e) {
      var go = e.key === 'Enter' || e.key === ' ';
      if (over) { if (go && kHeld !== null) { e.preventDefault(); e.stopPropagation(); } return; }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); }
      else if (go) { e.preventDefault(); e.stopPropagation(); if (e.repeat) return; armed = true; kHeld = e.key; press(); }   /* 입장 레이어가 Enter · Space 의 기본 동작을 막는다 → 여기서 받는다. 뗄 때 (keyUp) 짧게 눌렀으면 다음 */
    }
    function keyUp(e) {
      if (kHeld === null || e.key !== kHeld) return;
      kHeld = null; e.preventDefault(); e.stopPropagation();
      if (over) { unkey(); return; }
      if (!release()) tap();
    }
    function onBlur() { release(); kHeld = null; if (over) unkey(); }   /* 창을 벗어나면 뗀 것으로 (keyup · pointerup 이 안 올 수 있다) */
    nx.onpointerdown = function (e) { if (over) return; armed = true; press(); try { nx.setPointerCapture(e.pointerId); } catch (er) { /* 잡기 없음 */ } };
    nx.onpointerup = nx.onpointercancel = nx.onlostpointercapture = function () { if (release()) ateAt = Date.now(); };
    nx.onclick = function () { if (ateAt && Date.now() - ateAt < 350) { ateAt = 0; return; } ateAt = 0; tap(); };
    nx.oncontextmenu = function (e) { e.preventDefault(); };   /* 꾹 누르기가 길게 누르기 메뉴를 부르지 않게 */
    document.addEventListener('keydown', key, true); document.addEventListener('keyup', keyUp, true); window.addEventListener('blur', onBlur);
    el.inert = false;   /* 입장 연출은 제 레이어 밖을 inert 로 묶는다 — 이 줄들은 눌려야 한다 */
    setFast(false); el.hidden = false; show();
    raf = requestAnimationFrame(tick);
    try { nx.focus({ preventScroll: true }); } catch (e) { /* 포커스 없음 */ }
    return true;
  }
  function npcInit() {
    npcSync();
    ['clothes', 'goods', 'cafe', 'stylist'].forEach(function (id) {   /* 가게 문어 · 미용사 (11-24) 를 누르면 한마디 (V 갈래의 단추 — 없으면 건너뛴다). 말하는 중에 다시 누르면 다음으로 */
      var b = $('btn-npc-' + id); if (b) { b.addEventListener('click', function () { npcTap(id); }); if (NPCR && NPCR.who(id)) b.setAttribute('aria-label', NPCR.who(id).name); }   /* 12-01: 단추 이름은 그 사람의 이름. 12-13 (트랙2): npcTap — 오늘의 부탁 · 답례 · 대본을 한 길로 */
    });
    [1, 2, 3, 4].forEach(function (i) {   /* 11-24: 집에 사는 문어 넷 — 낮 · 저녁엔 대본 한마디 (처음 · 그날 처음 · 집 안), 밤엔 자고 있다 (말하지 않는다 — 집 목소리 한 줄) */
      var id = 'sleep-' + i, b = $('btn-npc-' + id); if (b && NPCR) { b.addEventListener('click', function () { npcResident(id); }); if (NPCR.who(id)) b.setAttribute('aria-label', NPCR.who(id).name); }   /* 11-24: 단추 이름을 그 문어의 이름으로 (넷 모두 '집 문어' 였다) */
    });
    var nx = $('npc-next'); if (nx) nx.addEventListener('click', npcNext);
    /* 말이 떠 있는 동안 모달 창이 열리면 그 창 위로 옮긴다 (밑에 깔려 안 보이고 안 눌리지 않게) */
    if (typeof MutationObserver === 'function') new MutationObserver(function (ms) {
      var box = $('npc-box'); if (!npcNow || !box) return;
      if (ms.some(function (m) { return m.target.tagName === 'DIALOG' && m.target.open; }) && box.parentNode !== (openDialog() || document.body)) npcShow();
    }).observe(document.body, { attributes: true, attributeFilter: ['open'], subtree: true });
    var tt = $('toast'); if (tt && typeof MutationObserver === 'function') new MutationObserver(function () { var box = $('npc-box'); if (npcNow && box) npcPlace(box); }).observe(tt, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && npcNow) { e.preventDefault(); e.stopPropagation(); npcEnd(false); } }, true);
    document.addEventListener('close', function () { if (npcNow) npcEnd(false); }, true);   /* 말이 떠 있던 창이 닫히면 말도 접는다 */
    window.addEventListener('resize', function () { var box = $('npc-box'); if (npcNow && box) npcPlace(box); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) npcSync(); });
    window.addEventListener('ppol:room', function () { npcGateSt.visit = {}; }, true);   /* 12-01: 들름이 바뀌면 같은 열쇠를 다시 센다 — 창의 붙잡기 단계라 다른 갈래의 들어올 때 말 (shop.enter …) 보다 먼저 비운다 */
    document.addEventListener('ppol:room', function (e) { if (npcNow && !(npcNow.at >= e.timeStamp)) npcEnd(false); });   /* 방에 들어가거나 나왔다 (W): 그 전부터 떠 있던 말만 접는다 — 같은 방 바뀜에 다른 갈래가 부른 들어올 때 · 나갈 때 말은 (듣는 순서와 상관없이) 살린다 */
    setInterval(npcSync, 60000);   /* 열어 둔 채 날이 바뀌면 */
    var bd = $('btn-plaza-board'); if (bd) bd.addEventListener('click', openStory);
    var sd = $('story-sheet');
    if (sd) {
      if (typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype) sd.setAttribute('closedby', 'any');
      sd.addEventListener('click', function (e) { if (clickedOutside(sd, e)) sd.close(); });
      sd.addEventListener('close', function () { var o = sd._opener; sd._opener = null; if (o && o.focus && document.contains(o) && o !== document.body) { try { o.focus({ preventScroll: true }); } catch (e) { o.focus(); } } });
      $('story-close').addEventListener('click', function () { sd.close(); });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(npcInit, 0); }); else setTimeout(npcInit, 0);   /* boot 뒤에 (장면이 선 다음) */


  /* [7-F] 주말 콘테스트 */
  /* 11-21 주말 콘테스트 (주인: "주말마다 콘테스트 … 주제랑 요소에 맞게 점수 받아서 … 조개"). 규칙은 js/contest.js (전역 CONTEST), 여기는 화면 · 저장 · 조개.
     - 옷 목록 (APP.wardrobe — P 갈래) 이 없거나 2D 장면이면 아무것도 열지 않는다. 무대 단추 (#btn-plaza-stage — V 갈래) 는 없을 수 있다.
     - 채점은 규칙이다: 결과에 '채점 규칙' 꼬리표. 심사 문어는 그림 카드만 든다 (말 · 마음 없음).
     - 조개는 나가는 순간 한 번 (기록의 paid). 주기 전에 저장소를 다시 읽어 다른 탭이 먼저 나갔으면 그 결과를 그대로 보여 준다.
     - 그날 다시 열면 적힌 결과 그대로 (다시 뽑지 않는다). 쇼는 넘길 수 있고, 움직임 줄이기면 바로 결과 */
  var CT = window.CONTEST || null, ctRun = null, ctMine = [], ctTell = null, ctOpenTold = null, ctOpenedAt = -1e9;
  var CT_STEPS = [['walk', 1, 650], ['walk', 2, 650], ['walk', 3, 650], ['walk', 4, 900], ['judge', 1, 1200], ['judge', 2, 1200], ['judge', 3, 1400], ['count', 0, 2300], ['podium', 0, 2400]];   /* [단계, 몇 번째, ms] — 모두 약 12초 */
  var CT_JUDGES = ['clothes', 'goods', 'cafe'];
  var CT_RIVAL_END = [[-0.95, -0.15], [0, 0], [0.95, -0.15]];   /* 12-11: 경쟁 문어가 길 끝에서 비켜 서는 자리 (길 끝에 더하는 x · z) — 셋이 겹치지 않고, 단상 가까이에서 기다린다 (예전엔 쉬는 줄로 돌아가느라 무대를 가로질러 걸었다) */
  function ctApi() { var A = window.APP; return CT && sceneMode === '3d' && A && typeof A.wardrobe === 'function' ? A : null; }
  function ctCats() {   /* 꼬리표가 달린 입는 칸만 */
    var A = ctApi(), w = null; try { w = A && A.wardrobe(); } catch (e) { console.warn('[contest] wardrobe', e); }
    return (w && Array.isArray(w.cats) ? w.cats : []).filter(function (c) { return isObj(c) && Array.isArray(c.items) && c.items.some(function (it) { return isObj(it) && Array.isArray(it.tags) && it.tags.length; }); });
  }
  function ctDye(cat, id) {   /* 물들인 색 → 색 꼬리표 (염료 여섯 가지만) */
    var u = userState(), hex = isObj(u.dyed) && isObj(u.dyed[cat]) ? u.dyed[cat][id] : null; if (typeof hex !== 'string') return null;
    for (var i = 0; i < DYES.length; i++) if (DYES[i][2] === hex.toLowerCase()) return 'c-' + DYES[i][0];
    return null;
  }
  function ctWorn() {   /* 입은 것: wearing() (P 갈래 — 물들인 색 · 머리 색이 꼬리표에 들어 있다) 에 목록의 본디 꼬리표를 합친다 (물들여서 잃는 것이 없게). wearing 이 없으면 목록의 worn 표시 */
    var cats = ctCats(), A = ctApi(), w = null, out = [];
    function base(cat, id) { var t = []; cats.forEach(function (c) { if (c.key === cat) c.items.forEach(function (it) { if (isObj(it) && it.id === id && Array.isArray(it.tags)) t = it.tags; }); }); return t; }
    try { w = A && typeof A.wearing === 'function' ? A.wearing() : null; } catch (e) { w = null; }
    (Array.isArray(w) ? w : isObj(w) ? Object.keys(w).map(function (k) { return isObj(w[k]) ? { cat: w[k].cat || k, id: w[k].id, tags: w[k].tags } : { cat: k, id: w[k] }; }) : []).forEach(function (p) {
      if (!isObj(p) || p.id == null) return;
      var tags = (Array.isArray(p.tags) ? p.tags : []).slice();
      base(p.cat, p.id).forEach(function (t) { if (tags.indexOf(t) < 0) tags.push(t); });
      if (tags.length) out.push({ cat: p.cat, id: p.id, tags: tags, dye: ctDye(p.cat, p.id) });
    });
    if (out.length) return out;
    cats.forEach(function (c) { c.items.forEach(function (it) { if (isObj(it) && it.worn && it.id != null && Array.isArray(it.tags) && it.tags.length) out.push({ cat: c.key, id: it.id, tags: it.tags, dye: ctDye(c.key, it.id) }); }); });
    return out;
  }
  /* 픽셀 그림: 아트 1px = 기기 픽셀 정수 배 (k = 바라는 CSS 배율) */
  function ctSnap(cv, w, hh, k) { var dpr = window.devicePixelRatio || 1, n = Math.max(1, Math.round(k * dpr)); cv.style.width = (w * n / dpr) + 'px'; cv.style.height = (hh * n / dpr) + 'px'; return n; }
  function ctMix(a, b, t) {   /* '#rrggbb' 둘을 섞는다 (문어 테두리 · 윤기 색) */
    var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), o = 0;
    for (var sft = 16; sft >= 0; sft -= 8) o |= Math.round(((x >> sft) & 255) * (1 - t) + ((y >> sft) & 255) * t) << sft;
    return '#' + ('000000' + o.toString(16)).slice(-6);
  }
  function ctArt(kind, id, k, tint, label) {
    var a = CT.art(kind, id, tint); if (!a) return null;
    var cv = h('canvas', label ? { class: 'ct-art', role: 'img', 'aria-label': label } : { class: 'ct-art', 'aria-hidden': 'true' }), n = ctSnap(cv, a.w, a.h, k);
    cv.width = a.w * n; cv.height = a.h * n;
    var cx = cv.getContext('2d'), dark = a.tint ? ctMix(a.tint, '#2a2438', 0.42) : null, lite = a.tint ? ctMix(a.tint, '#fff6e0', 0.5) : null;
    a.rows.forEach(function (row, j) { for (var i = 0; i < row.length; i++) { var ch = row.charAt(i); if (ch === '.') continue; cx.fillStyle = ch === 'x' ? a.tint : ch === 'X' && dark ? dark : ch === 'h' && lite ? lite : a.pal[ch]; cx.fillRect(i * n, j * n, n, n); } });
    return cv;
  }
  function ctMe(frame, k, label) {   /* 내 캐릭터 (지금 차림) — 장면의 전신 · 얼굴 사진 */
    if (!lookCanShot()) return null;
    try {
      var src = scene.playerShot({ frame: frame, shared: true }); if (!src || !src.width) return null;
      var cv = h('canvas', label ? { class: 'ct-art ct-me', role: 'img', 'aria-label': label } : { class: 'ct-art ct-me', 'aria-hidden': 'true' });
      cv.width = src.width; cv.height = src.height; ctSnap(cv, src.width, src.height, k); cv.getContext('2d').drawImage(src, 0, 0);
      return cv;
    } catch (e) { console.warn('[contest] playerShot', e); return null; }
  }
  function ctNpc(id) {   /* 심사 문어의 이름 · 색 (N 갈래의 명단 — 없으면 이름 없는 그림자) */
    var N = window.NPC, r = N && N.roster, f = null;
    if (Array.isArray(r)) r.forEach(function (x) { if (isObj(x) && x.id === id) f = x; }); else if (isObj(r) && isObj(r[id])) f = r[id];
    return f ? { name: typeof f.name === 'string' ? f.name : '', color: typeof f.color === 'string' && /^#[0-9a-f]{6}$/i.test(f.color) ? f.color : null } : null;
  }
  function ctEntry() { var u = userState(); return CT.today(u, todayKey()); }
  function ctStars(n, k) { var b = h('span', { class: 'ct-stars' }, [h('span', { class: 'sr-only', text: CT.fill(CT.TEXT.ariaStars, { n: n }) })]); for (var i = 0; i < n; i++) b.appendChild(ctArt('star', null, k || 2)); return b; }
  function ctCards(e, th, cls) {   /* 심사 셋: 문어 + 든 카드 (그림 + 별) */
    var names = { theme: CT.TEXT.partTheme, color: CT.TEXT.partColor, match: CT.TEXT.partMatch };
    return h('div', { class: 'ct-judges' + (cls ? ' ' + cls : '') }, CT.cards(e, th).map(function (c, i) {
      var who = ctNpc(CT_JUDGES[i]);
      return h('div', { class: 'ct-judge', 'data-at': String(5 + i), role: 'group', 'aria-label': (who && who.name ? who.name : CT.fill(CT.TEXT.ariaJudge, { n: i + 1 })) + ' · ' + names[c.what] }, [
        h('div', { class: 'ct-card' }, [ctArt('tag', c.icon, 3), ctStars(c.stars)]),
        h('span', { class: 'ct-stick', 'aria-hidden': 'true' }),
        ctArt('oct', null, 2, (who && who.color) || '#8a8494'),
        who && who.name ? h('span', { class: 'ct-jname', 'aria-hidden': 'true', text: who.name }) : null
      ]);
    }));
  }
  function ctFigure(e, who, k) {   /* 참가자 그림: 나 = 내 캐릭터 얼굴, 그 밖 = 문어 그림자 */
    if (who === 'me') return ctMe('head', k, CT.TEXT.me) || ctArt('oct', 'star', 3, '#8a8494', CT.TEXT.me);
    var r = e.rivals[who] || {};
    return ctArt('oct', CT.RIVAL_HATS[who] || null, 3, typeof r.color === 'string' ? r.color : '#8a8494', CT.fill(CT.TEXT.ariaRival, { n: who + 1 }));
  }
  function ctPodium(e, cls) {   /* 단상: 2 · 1 · 3등 순으로 서고 4등은 옆 바닥 */
    var bd = CT.board(e), order = [1, 0, 2, 3];
    return h('div', { class: 'ct-podium ct-stage' + (cls ? ' ' + cls : ''), 'data-at': '9' }, order.map(function (i) {
      var b = bd[i]; if (!b) return null;
      return h('div', { class: 'ct-pod r' + b.rank + (b.who === 'me' ? ' me' : '') }, [ctFigure(e, b.who, 1.5), h('div', { class: 'ct-block' }, [h('span', { class: 'ct-rank', text: CT.fill(CT.TEXT.rank, { n: b.rank }) }), h('span', { class: 'ct-pts', text: CT.fill(CT.TEXT.ariaTotal, { n: b.total }) })])]);
    }));
  }
  function ctThemeHead(th, big) {
    var want = h('div', { class: 'ct-want', role: 'group', 'aria-label': CT.TEXT.ariaWant }, th.tags.concat([th.color]).map(function (t) { return h('span', { class: 'ct-chip' }, [ctArt('tag', t, 3, null, CT.TAG_NAME[t] || t)]); }));
    return h('div', { class: 'ct-theme' + (big ? ' big' : '') }, [h('span', { class: 'ct-poster' }, [ctArt('theme', th.id, big ? 6 : 3)]), h('div', { class: 'ct-theme-txt' }, [h('p', { class: 'ct-title', text: th.title }), want])]);
  }
  function ctResult(e, fresh) {   /* 결과: 등수 + 조개 + '채점 규칙' · 단상 · 심사 카드 */
    var th = CT.themeById(e.theme) || CT.week(todayKey()).theme;
    return h('div', { class: 'ct-result', id: 'ct-result' }, [
      h('p', { class: 'ct-line', id: 'ct-line', tabindex: '-1' }, [h('span', { class: 'ct-place', text: CT.fill(CT.TEXT.rank, { n: e.rank }) }), shellAmt(CT.shellsOf(e)), h('span', { class: 'ct-rule', text: CT.TEXT.rule })]),
      ctPodium(e, 'on'), ctCards(e, th, 'on')
    ]);
  }
  function ctBand() {   /* 시트 머리: 막 그림 띠 — 왼쪽에 옷가게 문어 (N 의 명단이 있으면 그 색 · 베레모), 가운데 간판, 오른쪽에 조개 지갑 */
    var kp = $('ct-keeper'), pu = $('ct-purse'), who = ctNpc('clothes');
    if (kp) { kp.textContent = ''; var o = ctArt('oct', who ? 'beret' : null, 3, (who && who.color) || '#8a8494', who && who.name ? who.name : CT.fill(CT.TEXT.ariaJudge, { n: 1 })); if (o) kp.appendChild(o); }
    if (pu) { pu.textContent = ''; pu.appendChild(shellAmt(userState().shells)); }
  }
  function ctRender() {
    var body = $('contest-body'); if (!body || !CT) return;
    ctBand();
    var wk = CT.week(todayKey()); if (!wk) return;
    var e = ctEntry(), frag = document.createDocumentFragment();
    if (ctRun) return;   /* 쇼 중엔 쇼가 그린다 */
    frag.appendChild(ctThemeHead(wk.theme, true));
    var me = e ? null : ctMe('full', 2, CT.TEXT.ariaMe), chg = h('button', { type: 'button', class: 'btn sm pressable', id: 'ct-change', text: CT.TEXT.change });
    chg.addEventListener('click', function () { openLook(); });
    if (e) frag.appendChild(ctResult(e));   /* 나간 날은 결과만 (그날은 옷을 바꿔도 결과가 그대로라 옷 갈아입기를 두지 않는다) */
    else frag.appendChild(h('div', { class: 'ct-mine' }, [h('div', { class: 'ct-stage ct-solo' }, [me]), chg]));
    if (e) { /* 결과가 다 한다 */ } else if (wk.open) { var go = h('button', { type: 'button', class: 'btn wide primary pressable ct-go', id: 'ct-go', text: CT.TEXT.enter }); go.addEventListener('click', ctEnter); frag.appendChild(go); }
    else frag.appendChild(h('p', { class: 'ct-closed', id: 'ct-closed', text: CT.TEXT.closed }));
    body.textContent = ''; body.appendChild(frag); body.dataset.view = e ? 'result' : wk.open ? 'open' : 'closed';
  }
  function ctHeal() {   /* 이 탭이 나간 기록이 다른 탭의 옛 저장에 덮였으면 (그 저장엔 그 기록도 그때 받은 조개도 없다) 기록과 조개를 함께 다시 얹는다. 그날 기록이 있으면 건드리지 않는다 */
    var born = S.octopus.born || 0;
    ctMine = ctMine.filter(function (m) { return m.born === born && m.t > importAt; });   /* 다른 문어 (초기화) 의 것 · 기록을 불러오기 전의 것은 버린다 (불러온 기록을 바꾸지 않게) */
    if (!CT || !ctMine.length) return false;
    var u = userState(), lost = ctMine.filter(function (m) { return !CT.today(u, m.dk); });
    if (!lost.length) {   /* 이 탭엔 남아 있는데 저장소에서만 빠졌으면 (그 저장을 이 탭이 받아들이지 않은 때) 다시 적어 둔다 */
      try { var st = storeOK ? JSON.parse(localStorage.getItem(KEY) || 'null') : null; if (st && ctMine.some(function (m) { return !CT.today(st.user, m.dk); })) save(); } catch (e) { /* noop */ }
      return false;
    }
    var mine = { v: 1, weeks: {} };
    lost.forEach(function (m) { var wk = CT.week(m.dk); if (!mine.weeks[wk.key]) mine.weeks[wk.key] = { theme: wk.theme.id, days: {} }; mine.weeks[wk.key].days[m.dk] = m.entry; u.shells += CT.shellsOf(m.entry); });
    u.contest = CT.merge(mine, u.contest); save(); return true;
  }
  function ctEnterCore() {   /* 나가기의 속 (시트 · 장면 공통): 저장소를 다시 읽고 · 채점하고 · 조개를 한 번 준다 → { entry, replay } | null */
    if (!ctApi() || !ctCats().length) return null;
    try { var raw = storeOK ? localStorage.getItem(KEY) : null; if (raw && raw !== lastSaved) takeRemote(raw); } catch (e) { /* noop */ }   /* 다른 탭이 방금 나갔을 수 있다 — 그 저장부터 받는다 */
    var dk = todayKey(), u = userState(); CT.normalize(u);
    var res = CT.enter(u, dk, ctWorn(), { catalog: ctCats(), salt: S.octopus.born || 0, at: Date.now() });
    if (!res) return null;
    var e = res.entry;
    if (!e.paid) { e.paid = true; u.shells += CT.shellsOf(e); ctMine.push({ dk: dk, entry: e, born: S.octopus.born || 0, t: performance.now() }); save(); ctTell = e; }   /* 조개는 여기 한 번만 (주간 선물과 같은 방식). 보이는 수 · 기록 줄은 결과가 보일 때 (ctTold) — 쇼 전에 조개 칩이 먼저 뛰지 않게 */
    return { entry: e, replay: res.replay };
  }
  function ctEnter(ev) {
    if (ev && ev.isTrusted && ev.detail !== 0 && tapTime(ev) - ctOpenedAt < SHEET_SETTLE) return;   /* 시트를 연 손가락이 그대로 누르는 것 */
    if (!ctApi() || ctRun || ctL || !ctCats().length) return;
    var res = ctEnterCore();
    if (!res) { ctRender(); return; }
    if (res.replay || reduced()) { ctRender(); ctFocusLine(); ctTold(); return; }
    ctShow(res.entry);
  }
  function ctSay(key, vars) { var A = window.APP; if (A && typeof A.npcSay === 'function') { try { A.npcSay('clothes', key, vars); } catch (e) { console.warn('[contest] npcSay', e); } } }   /* 옷가게 문어의 대본 한 줄 (N 갈래의 말상자 · '대본' 표시 — 없으면 아무것도 안 띄운다) */
  function ctTold() { renderBagChip(); ctBand(); ctLogSync(); var t = ctTell; ctTell = null; if (t) ctSay('contest.result', { rank: t.rank, shells: CT.shellsOf(t) }); }   /* 결과가 보일 때: 조개 칩 · 지갑 · 기록 줄을 새로 · 대본 한 번 */   /* 결과가 보일 때 한 번 */
  function ctFocusLine() { var l = $('ct-line'); if (l) { try { l.focus({ preventScroll: true }); } catch (e) { l.focus(); } } }
  /* 쇼: 참가자 넷이 차례로 → 심사 카드 셋 → 점수 오름 → 단상 → 결과. 넘기기는 언제나 */
  function ctShow(e) {
    var body = $('contest-body'), th = CT.themeById(e.theme) || CT.week(todayKey()).theme; if (!body) return;
    var line = h('div', { class: 'ct-lineup ct-stage' }, [0, 1, 2, 'me'].map(function (who, i) {
      var fig = who === 'me' ? (ctMe('full', 1.5, CT.TEXT.me) || ctFigure(e, 'me', 1)) : ctFigure(e, who, 1), r = who === 'me' ? null : e.rivals[who];
      return h('div', { class: 'ct-slot' + (who === 'me' ? ' me' : ''), 'data-at': String(i + 1) }, [h('span', { class: 'ct-total', 'data-total': String(who === 'me' ? e.total : (r && r.total) | 0), text: '0' }), fig]);
    }));
    var skip = h('button', { type: 'button', class: 'btn sm pressable', id: 'ct-skip', text: CT.TEXT.skip });
    skip.addEventListener('click', function () { ctEnd(); });
    var box = h('div', { class: 'ct-show', id: 'ct-show' }, [ctThemeHead(th, false), line, ctPodium(e), ctCards(e, th), h('div', { class: 'btn-row ct-skip-row' }, [h('span', { class: 'ct-rule', text: CT.TEXT.rule }), skip])]);
    body.textContent = ''; body.appendChild(box); body.dataset.view = 'show';
    ctRun = { entry: e, i: -1, timer: 0, raf: 0, box: box };
    var cl = $('contest-close'); if (cl) cl.hidden = true;
    ctStep();
  }
  function ctStep() {
    if (!ctRun) return;
    var R = ctRun; R.i++;
    if (R.i >= CT_STEPS.length) { ctEnd(); return; }
    var st = CT_STEPS[R.i], at = R.i + 1;
    R.box.dataset.stage = st[0]; R.box.dataset.n = String(st[1]);
    Array.prototype.forEach.call(R.box.querySelectorAll('[data-at]'), function (el) { if (+el.dataset.at <= at) el.classList.add('on'); });
    if (st[0] === 'count') {   /* 점수가 같이 오른다 */
      var t0 = performance.now(), els = R.box.querySelectorAll('.ct-total'), dur = st[2] - 600;
      R.box.classList.add('counting');
      var tick = function (now) { if (ctRun !== R) return; var p = clamp((now - t0) / dur, 0, 1); Array.prototype.forEach.call(els, function (el) { el.textContent = String(Math.round(+el.dataset.total * p)); }); if (p < 1) R.raf = requestAnimationFrame(tick); };
      R.raf = requestAnimationFrame(tick);
    }
    if (st[0] === 'podium') { R.box.classList.add('podium'); Array.prototype.forEach.call(R.box.querySelectorAll('.ct-total'), function (el) { el.textContent = el.dataset.total; }); }
    R.timer = setTimeout(ctStep, st[2]);
  }
  function ctEnd() {   /* 쇼 끝 (다 봤거나 넘겼거나 시트를 닫았거나) → 결과 */
    if (!ctRun) return;
    clearTimeout(ctRun.timer); cancelAnimationFrame(ctRun.raf); ctRun = null;
    var cl = $('contest-close'); if (cl) cl.hidden = false;
    ctRender(); var d = $('contest-sheet'); if (d && d.open) ctFocusLine();
    ctTold();
  }
  /* 그날 기록 칸의 한 줄 ('콘테스트 2등 · 조개 8'). dayRows 가 부른다 — 날짜는 그날의 차례 · 물음 · 식사에서 읽고, 셋 다 없으면 오늘 (지난 날 칸은 비어 있으면 안 그려진다) */
  function ctDayRows(list, asks, meals) {
    if (!CT || !isObj(S.user)) return [];
    var dk = (list && list[0] && list[0].date) || (asks && asks[0] && asks[0].date) || (meals && meals[0] && isObj(meals[0].ate) && meals[0].ate.date) || todayKey();
    var e = CT.today(S.user, dk);
    return e ? [logRow(CT.TEXT.label, CT.logLine(e), 'ct-row', false)] : [];
  }
  function ctLogSync() {
    if (!busy) { renderLog(); return; }
    /* 11-24 (검토 · 둘째 검토): 공개 중 (산책 · 귀가 기다림) 엔 로그를 다시 짓지 않고 콘테스트 한 줄만 맞춘다 — 다시 지으면 아직 안 보인 귀가 행이 먼저 나오고,
       끝난 뒤 통째로 지으면 방금 본 줄이 사라지거나 자정 넘김이 지킴 (checkDay 의 2분) 없이 일어난다. 다음에 다시 지을 때 제자리 (맨 끝) 로 간다 */
    var sec = ensureTodaySection(); if (!sec) return;
    [].forEach.call(sec.querySelectorAll('.lrow.ct-row'), function (r) { r.remove(); });
    ctDayRows(tripsOn(todayKey())).forEach(function (r) { sec.appendChild(r); });
    scrollLog();
  }
  function openContest() {
    var d = $('contest-sheet'); if (!d || !ctApi() || !ctCats().length) return false;   /* 꼬리표 달린 옷 목록이 없으면 (P 갈래 없음 · 깨짐) 열지 않는다 */
    var fresh = !d.open; if (fresh) ctOpenedAt = performance.now();
    ctRender(); showDialog(d);
    var dk = todayKey(), wk = CT.week(dk);
    if (fresh && wk && wk.open && !ctEntry() && ctOpenTold !== dk) { ctOpenTold = dk; ctSay('contest.open', { theme: wk.theme.title }); }   /* 열린 날 처음 열 때 한 번 */
    return true;
  }
  /* ── 11-22 장면 안의 콘테스트 (주인: "기능들을 탭같은 느낌으로 축약하지 말고 … 개별 콘텐츠 같은 느낌"; wip/round7/briefs/CONTENT.md) ──
     무대 (V: scene.stage · stageDress · npcSet · npcPlace · npcPose) 와 화면 좌표 (W: scene.project) 가 있으면 쇼가 장면에서 벌어진다:
     무대 톡 → 대기 자리로 걸어감 → 참가 카드 → 경쟁자 셋이 길을 지남 → 내 캐릭터가 걷고 돌고 섬 (P: playerWalkPath · playerPose) → 심사 팻말 셋 → 단상 → 결과 카드.
     카드는 dialog 가 아니라 #scene 안의 요소 (#ct-world). 규칙 · 저장 · 조개는 시트와 같은 길 (ctEnter). 하나라도 없거나 움직임 줄이기 · 2D 면 시트가 열린다 */
  var ctL = null, ctWorld = null, ctAnch = [], ctAnchRaf = 0, ctSceneKey = null, ctPosterEl = null;
  function ctStageInfo() {
    if (!scene || sceneMode !== '3d' || typeof scene.stage !== 'function' || typeof scene.project !== 'function') return null;
    try { var s = scene.stage(); return isObj(s) && Array.isArray(s.path) && s.path.length && Array.isArray(s.judges) && s.judges.length >= 3 && Array.isArray(s.podium) && s.podium.length >= 4 ? s : null; } catch (e) { return null; }
  }
  function ctInHall() { try { return typeof scene.inRoom === 'function' && scene.inRoom() === 'hall'; } catch (e) { return false; } }
  function ctHallMode() { return !!(scene && scene.roomReg && scene.roomReg.hall); }   /* 공연장 방이 있다 (주인 11-22: "콘테스트도 아예 맵을 따로") — 쇼는 그 안에서만, 무대 좌표는 방 안 기준 */
  function ctAtStage() {   /* 무대가 보이는 곳인가 (공연장 안 · 또는 공연장이 없을 때의 광장) */
    if (ctInHall()) return true;
    if (ctHallMode()) return false;
    try { return typeof scene.inRoom === 'function' && scene.inRoom() ? false : typeof scene.area === 'function' ? /^(plaza|village)$/.test(scene.area() || '') : false; } catch (e) { return false; }   /* 무대 단추는 가까이 걸어간 뒤에 눌린다 (V) — 마을 길에서도 무대가 보인다 */
  }
  function ctLiveOk() { return !!ctApi() && ctCats().length > 0 && !reduced() && !!ctStageInfo(); }
  function ctHost() {
    if (ctWorld && document.contains(ctWorld)) return ctWorld;
    var sc = $('scene'); if (!sc) return null;
    ctWorld = h('div', { id: 'ct-world', class: 'ct-world' }); sc.appendChild(ctWorld); return ctWorld;
  }
  function ctSceneCall(fn) { if (scene && typeof scene[fn] === 'function') { try { return scene[fn].apply(scene, Array.prototype.slice.call(arguments, 1)); } catch (e) { console.warn('[contest] ' + fn, e); } } return undefined; }
  function ctWaitMs(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
  function ctWithin(p, ms) { return Promise.race([Promise.resolve(p).catch(function () { /* noop */ }), ctWaitMs(ms)]); }   /* 다른 갈래의 Promise 가 안 끝나도 쇼는 간다 */
  function ctWalk(points, ms) { return typeof scene.playerWalkPath === 'function' ? ctWithin(ctSceneCall('playerWalkPath', points, { speed: 1.6 }), ms || 6000) : ctWaitMs(500); }
  function ctPose(name, ms) { return typeof scene.playerPose === 'function' ? ctWithin(ctSceneCall('playerPose', name), ms || 1600) : ctWaitMs(600); }
  /* 장면 좌표에 붙는 요소 (포스터 · 팻말): 프레임마다 scene.project 로 자리를 맞춘다 (기기 픽셀에 맞춰) */
  function ctAnchor(el, x, y, z) { el._pt = [x, y, z]; if (ctAnch.indexOf(el) < 0) ctAnch.push(el); if (!ctAnchRaf) ctAnchRaf = requestAnimationFrame(ctAnchTick); }
  function ctAnchTick() {
    ctAnchRaf = 0; ctAnch = ctAnch.filter(function (el) { return document.contains(el); });
    if (!ctAnch.length) return;
    var dpr = window.devicePixelRatio || 1, on = ctAtStage();
    ctAnch.forEach(function (el) {
      var p = (el._when ? el._when() : on) ? ctSceneCall('project', el._pt[0], el._pt[1], el._pt[2]) : null;
      if (!p || !isFinite(p.x) || !isFinite(p.y)) { el.style.visibility = 'hidden'; return; }
      el.style.visibility = ''; el.style.transform = 'translate(' + (Math.round((p.x - el.offsetWidth / 2) * dpr) / dpr) + 'px,' + (Math.round((p.y - el.offsetHeight) * dpr) / dpr) + 'px)';
    });
    ctAnchRaf = requestAnimationFrame(ctAnchTick);
  }
  function ctRivalsNow(e) {   /* 이번 주 경쟁자 셋 (나간 날은 적힌 것) */
    if (e && Array.isArray(e.rivals) && e.rivals.length >= 3) return e.rivals;
    var wk = CT.week(todayKey()); return wk ? CT.rivals(wk.key, ctCats(), wk.theme, S.octopus.born || 0) : [];
  }
  function ctJudgeId(i) { return ctInHall() ? 'judge' + i : CT_JUDGES[i]; }   /* 공연장 안: 심사 자리의 문어 (가게 문어의 색) · 광장: 가게 문어가 직접 와 앉는다 */
  /* 무대 차림: 주말엔 꾸미고 심사 셋이 앉고 경쟁자가 선다. 그날 나갔으면 단상에 등수대로. 평일엔 걷는다 */
  function ctSceneSync(force) {
    var st = ctStageInfo(); if (!st || !CT) return;
    var dk = todayKey(), wk = CT.week(dk), at = ctAtStage(), e = S.user ? CT.today(S.user, dk) : null, hall = ctInHall();
    var key = [dk, at, hall, !!e, wk && wk.open, ctL ? 1 : 0].join('|');
    if (!force && key === ctSceneKey) return; ctSceneKey = key;
    ctPoster(st, wk);
    if (!at || ctL) return;   /* 무대 꾸밈 · 문어 세우기는 무대가 보이는 곳에서만 */
    var open = !!(wk && wk.open) && !!ctApi() && ctCats().length > 0;
    ctSceneCall('stageDress', open);
    if (typeof scene.npcSet !== 'function') return;
    var base = !hall && window.NPC && typeof NPC.list === 'function' ? (NPC.list(dk) || []).filter(function (n) { return isObj(n) && !/^(judge|rival)\d$/.test(n.id); }) : [];
    if (!open) { if (hall) ctSceneCall('npcSet', [], { extras: true });   /* V (b769635): 빈 목록만으로는 심사 · 경쟁 문어가 안 지워진다 · 11-28 (V 재검토): all 은 마을 문어까지 지워, 공연장 안에서 날이 넘어가면 마을이 다음 시간 칸까지 비었다 → 콘테스트 여섯만 */ else { CT_JUDGES.forEach(function (id) { ctSceneCall('npcPlace', id, null); }); } return; }
    var rv = ctRivalsNow(e), list = base.slice();
    if (hall) CT_JUDGES.forEach(function (id, i) { var who = ctNpc(id), ro = window.NPC && isObj(NPC.roster) && isObj(NPC.roster[id]) ? NPC.roster[id] : null; list.push({ id: 'judge' + i, color: (who && who.color) || '#8a8494', hat: (ro && ro.hat) || 'none', pose: 'stand' }); });
    rv.forEach(function (r, k) { list.push({ id: 'rival' + k, color: typeof r.color === 'string' ? r.color : '#8a8494', hat: 'none', pose: 'stand' }); });
    ctSceneCall('npcSet', list);
    st.judges.slice(0, 3).forEach(function (j, i) { ctSceneCall('npcPlace', ctJudgeId(i), j[0], j[1], j[2]); ctSceneCall('npcPose', ctJudgeId(i), 'sit'); });
    if (e) ctPodiumPlace(st, e, !hall);   /* 공연장이 없을 때 (광장 무대) 는 전처럼 단상에 */
  }
  function ctPodiumPlace(st, e, me) {   /* 등수대로 단상에. 내 캐릭터 (me 일 때 · 자리를 옮기는 함수가 있을 때만) 는 쇼의 단상 박자 · 끝에서만 — 공연장 안에서는 결과를 닫으면 대기 자리로 내려오므로 (ctBack), 1초마다 · 방에 들어설 때 다시 맞추면서 도로 올리지 않는다 */
    CT.board(e).forEach(function (b) {
      var p = st.podium[b.rank - 1]; if (!p) return;
      if (b.who === 'me') { if (me && typeof scene.playerPlace === 'function') ctSceneCall('playerPlace', p[0], p[1], p[2]); }
      else ctSceneCall('npcPlace', 'rival' + b.who, p[0], p[1], 0);
    });
  }
  function ctPosterPt(st) {   /* 포스터 판 자리: 공연장이 있으면 광장의 판 (VILLAGE.PLAZA_SHOW · s, t → 마당 좌표), 아니면 무대 정보의 poster */
    var V = window.VILLAGE, p = V && V.PLAZA_SHOW && V.PLAZA_SHOW.poster;
    if (ctHallMode() && Array.isArray(p)) return [(p[0] + p[1]) * Math.SQRT1_2, 0.62, (p[0] - p[1]) * Math.SQRT1_2, 'plaza'];
    return Array.isArray(st.poster) ? [st.poster[0], (st.y || 0) + 1.5, st.poster[1], 'stage'] : null;
  }
  function ctOnPlaza() { try { return !(typeof scene.inRoom === 'function' && scene.inRoom()) && typeof scene.area === 'function' && /^(plaza|village)$/.test(scene.area() || ''); } catch (e) { return false; } }
  function ctPoster(st, wk) {   /* 무대 옆 포스터 판에 이번 주 주제 그림 (일주일 내내). 톡 = 무대 톡과 같다 */
    var host = ctHost(), pt = ctPosterPt(st); if (!host || !wk || !pt) return;
    if (ctPosterEl && ctPosterEl.dataset.theme === wk.theme.id && document.contains(ctPosterEl)) return;
    if (ctPosterEl) ctPosterEl.remove();
    ctPosterEl = h('button', { type: 'button', class: 'ct-wposter', id: 'ct-wposter', 'data-theme': wk.theme.id, 'aria-label': CT.TEXT.title + ' · ' + wk.theme.title }, [ctArt('theme', wk.theme.id, 2)]);
    ctPosterEl.addEventListener('click', function () { ctStageTap(); });
    if (pt[3] === 'plaza') ctPosterEl._when = ctOnPlaza;
    host.appendChild(ctPosterEl); ctAnchor(ctPosterEl, pt[0], pt[1], pt[2]);
  }
  function ctDock(el) {   /* 장면 아래쪽 카드: 큰 단추 ('산책 갈래?') 가 장면 아래를 덮는 배치면 그 위로 올린다 */
    var sc = $('scene'); if (!el || !sc) return;
    var sr = sc.getBoundingClientRect(), gr = goRect();   /* [7-U] 11-28 P0-2 */
    el.style.bottom = (gr && gr.top < sr.bottom && gr.bottom > sr.top ? Math.round(sr.bottom - gr.top) + 10 : 10) + 'px';
    ctDockExit(el);
  }
  function ctDockExit(el) {   /* 공연장 안: 카드는 늘 장면 위쪽 (상태 줄 아래). 아래쪽의 '밖으로' 자리와 단상 위 내 캐릭터를 덮지 않고, 대사창은 카드를 피해 아래로 간다 (등수와 상관없이) */
    if (!el || !ctInHall()) return;
    var sc = $('scene'), top = 10; if (!sc) return;
    var sr = sc.getBoundingClientRect();
    ['status', 'brain-tag', 'btn-bag'].forEach(function (id) { var o = $(id); if (!o || o.hidden || !o.offsetParent) return; var q = o.getBoundingClientRect(); if (q.bottom > sr.top && q.top < sr.top + sr.height / 3) top = Math.max(top, Math.round(q.bottom - sr.top) + 8); });   /* 장면 위에 얹힌 상태 줄 · '데모' 표시 · 조개 칩 아래로 */
    el.style.bottom = 'auto'; el.style.top = top + 'px'; el.classList.add('top');
  }
  function ctCardClear() { var host = ctHost(); if (host) Array.prototype.slice.call(host.querySelectorAll('.ct-wcard, .ct-whud')).forEach(function (el) { el.remove(); }); ctHudMark(); }
  function ctHudMark() {   /* 12-01 P0-8: 쇼 띠 (.ct-whud) 가 뜬 동안만 html.contest-live — 윗줄 오늘 · 앨범 · 망치 · 등불을 숨긴다 (CSS · visibility). 띠를 붙이는 곳 · 지우는 곳 (ctCardClear) 에서 부른다 */
    var w = ctWorld; document.documentElement.classList.toggle('contest-live', !!(w && document.contains(w) && w.querySelector('.ct-whud')));
  }
  function ctPlacClear() { var host = ctHost(); if (host) Array.prototype.slice.call(host.querySelectorAll('.ct-wplac')).forEach(function (el) { el.remove(); }); }
  function ctWorldCard(kind, kids) {   /* 장면 아래쪽에 놓이는 종이 카드 (대사창은 이 카드를 피해 위로 뜬다 — data-npc-avoid) */
    var host = ctHost(); if (!host) return null;
    ctCardClear();
    var card = h('div', { class: 'ct-wcard ct-w' + kind, id: 'ct-wcard', role: 'group', 'aria-label': CT.TEXT.title, 'data-npc-avoid': '', 'data-kind': kind }, kids);
    host.appendChild(card); ctDock(card); return card;
  }
  function ctWBtn(id, text, cls, fn) { var b = h('button', { type: 'button', class: 'btn sm pressable' + (cls ? ' ' + cls : ''), id: id, text: text }); b.addEventListener('click', fn); return b; }
  function ctEntryCard() {   /* 참가 카드: 주제 · 바라는 것 · 옷 갈아입기 · 나가기 (평일엔 '주말에 열려.') */
    var wk = CT.week(todayKey()); if (!wk) return;
    var e = ctEntry(); if (e) { ctResultCard(e); return; }
    var row = [ctWBtn('ct-w-change', CT.TEXT.change, '', function () { openLook(); })];
    if (wk.open) row.push(ctWBtn('ct-w-go', CT.TEXT.enter, 'primary', function (ev) { ctLiveEnter(ev); }));
    row.push(ctWBtn('ct-w-close', CT.TEXT.close, '', function () { ctCardClear(); }));
    var card = ctWorldCard('entry', [ctThemeHead(wk.theme, false), wk.open ? null : h('p', { class: 'ct-closed', id: 'ct-w-closed', text: CT.TEXT.closed }), h('div', { class: 'btn-row ct-wrow' }, row)]);
    ctOpenedAt = performance.now();
    if (card && wk.open && ctOpenTold !== todayKey()) { ctOpenTold = todayKey(); ctSay('contest.open', { theme: wk.theme.title }); }
  }
  function ctResultCard(e) {   /* 작은 결과 카드: 리본 (등수 · 조개 · '채점 규칙') · 닫기. 단상과 팻말은 장면에 있다 */
    var line = h('p', { class: 'ct-line', id: 'ct-w-line', tabindex: '-1' }, [h('span', { class: 'ct-place', text: CT.fill(CT.TEXT.rank, { n: e.rank }) }), shellAmt(CT.shellsOf(e)), h('span', { class: 'ct-rule', text: CT.TEXT.rule })]);
    ctWorldCard('result', [line, ctWBtn('ct-w-close', CT.TEXT.close, '', function () { ctCardClear(); ctBack(); })]);   /* 리본과 닫기를 한 줄에 (무대를 덜 가리게) */
    var st = ctStageInfo(); if (st) ctPlacards(st, e, 3);
    var d = $('contest-sheet'); if (d && d.open && !ctRun) ctRender();   /* 뒷길 시트가 열려 있었으면 그것도 결과로 */
  }
  function ctPlacards(st, e, n) {   /* 심사 팻말 (그림 + 별) 을 심사 문어 머리 위에 — n 번째까지 */
    var host = ctHost(), th = CT.themeById(e.theme) || CT.week(todayKey()).theme; if (!host) return;
    var names = { theme: CT.TEXT.partTheme, color: CT.TEXT.partColor, match: CT.TEXT.partMatch };
    CT.cards(e, th).forEach(function (c, i) {
      if (i >= n || host.querySelector('.ct-wplac[data-i="' + i + '"]')) return;
      var who = ctNpc(CT_JUDGES[i]), j = st.judges[i];
      var el = h('div', { class: 'ct-wplac', 'data-i': String(i), role: 'img', 'aria-label': (who && who.name ? who.name : CT.fill(CT.TEXT.ariaJudge, { n: i + 1 })) + ' · ' + names[c.what] + ' · ' + CT.fill(CT.TEXT.ariaStars, { n: c.stars }) }, [h('div', { class: 'ct-card' }, [ctArt('tag', c.icon, 2), ctStars(c.stars, 1)]), h('span', { class: 'ct-stick', 'aria-hidden': 'true' })]);
      host.appendChild(el); ctAnchor(el, j[0], (st.y || 0) + 1.1 + (i === 1 ? 0.45 : 0), j[1]);   /* 가운데 팻말은 높이 들어 셋이 안 겹치게 */
    });
  }
  function ctJudgeN(e, i) {   /* 심사 문어가 센 수 (사실만): 맞은 주제 꼬리표 · 주제 색인 것 · 같은 느낌으로 모인 수 */
    var c = isObj(e) && isObj(e.counts) ? e.counts : null;
    if (c) return i === 0 ? (c.theme | 0) : i === 1 ? (c.color | 0) : (c.match | 0);   /* 12-11: 적힌 수 그대로 (점수 칸의 상한과 상관없이 — 주제 색 넷을 입으면 3 이 아니라 4) */
    var ps = {}; (e.parts || []).forEach(function (p) { if (p) ps[p.what] = p; });   /* 옛 기록 (수 없이 적힌 것): 점수에서 되추린다 */
    if (i === 0) return ps.theme ? Math.round(ps.theme.points / CT.PTS.tag) : 0;
    if (i === 1) return ps.color ? Math.round(ps.color.points / CT.PTS.color) : 0;
    return ps.match ? (ps.match.points >= CT.PTS.match3 ? 3 : ps.match.points >= CT.PTS.match2 ? 2 : 0) : 0;
  }
  function ctSayAs(id, key, vars) { var A = window.APP; if (A && typeof A.npcSay === 'function') { try { A.npcSay(id, key, vars); } catch (e) { console.warn('[contest] npcSay', e); } } }
  function ctStageTap() {   /* 무대 · 포스터 톡 */
    if (ctL || ctRun) return false;
    if (!ctLiveOk()) return openContest();
    if (!ctAtStage()) return ctGoHall() || openContest();   /* 밖이면 공연장 안으로 (W 의 길) — 없으면 시트 */
    var st = ctStageInfo(); ctSceneSync(true);
    var L = ctL = { stage: 'go', n: 0, skip: false, done: false, entry: null };
    var near = !ctInHall() && typeof scene.villageGo === 'function' ? ctWithin(ctSceneCall('villageGo', 'plazaStage'), 9000) : Promise.resolve();   /* 광장: 먼저 무대 앞까지 (V 의 마을 걷기 — 이미 가까우면 바로 풀린다) */
    near.then(function () { return ctL === L ? ctWalk([st.wait], 5000) : null; }).then(function () { if (ctL === L) { ctL = null; ctEntryCard(); } });
    return true;
  }
  var ctNoteAt = -1e9;
  function ctOpenNow() { var wk = CT ? CT.week(todayKey()) : null; return !!(wk && wk.open); }   /* 오늘 콘테스트가 열리는 날인가 (토 · 일, 기기 달력) — V 의 문 단추가 걷기 전에 묻는다 */
  function ctNotOpenNote() { if (performance.now() - ctNoteAt > 1200) { ctNoteAt = performance.now(); toast(CT.TEXT.notNow); } return true; }   /* 닫힌 날의 한 줄 (1.2 s 안에 다시 눌러도 한 번) */
  function ctGoHall() {   /* 공연장 문 (#btn-in-hall · 광장 무대 #btn-plaza-stage · 포스터) → 방 안으로. 안에서 무대를 톡하면 쇼가 시작된다 */
    var A = window.APP; if (!ctHallMode() || !A || typeof A.goInside !== 'function') return false;
    if (!ctOpenNow()) {   /* 11-24 주인: "콘테스트도 안 하는 때에는 맵에 굳이 안 들어가게 해도 될 거 같음. 하는 시간이 아냐." — 닫힌 날엔 들어가지 않고 한 줄만 (언제 열리는지 사실로) */
      ctNotOpenNote();
      return true;
    }
    Promise.resolve(A.goInside('hall')).then(function (ok) { if (ok) ctSceneSync(true); });
    return true;
  }
  function ctBack() {   /* 결과 카드를 닫으면 쇼 전으로: 내 캐릭터는 단상에서 대기 자리로 내려오고 화면도 거기로 (자리 단추가 다시 보이게). 경쟁자 · 팻말은 그날 단상에 남는다 */
    var st = ctStageInfo(); if (!st || !ctInHall() || !Array.isArray(st.wait)) return;
    if (typeof scene.playerPlace === 'function') ctSceneCall('playerPlace', st.wait[0], st.wait[1], 0);
    if (typeof scene.roomHome === 'function') ctSceneCall('roomHome'); else ctFocus(st.wait[0], st.wait[1], 1.0);   /* W: 화면을 내 캐릭터 쪽으로 · 자리 단추가 다시 보인다 */
  }
  function ctFocus(x, z, y) { if (ctInHall()) ctSceneCall('roomFocus', x, z, y); }   /* W: 그 자리를 화면 위쪽 3분의 1 에 (팻말 · 단상을 보여 줄 때) */
  function ctLiveEnter(ev) {
    if (ev && ev.isTrusted && ev.detail !== 0 && tapTime(ev) - ctOpenedAt < SHEET_SETTLE) return;
    if (ctL || ctRun) return;
    if (!ctAtStage()) { ctCardClear(); openContest(); return; }   /* 무대가 안 보이는 곳 (공연장 밖) 에서는 쇼를 하지 않는다 — 시트로 */
    var e = ctEnterCore(); if (!e) { ctEntryCard(); return; }
    if (e.replay || !ctLiveOk()) { ctResultCard(e.entry); ctTold(); return; }
    ctLiveShow(e.entry);
  }
  function ctLiveSet(L, stage, n) { L.stage = stage; L.n = n; var host = ctHost(); if (host) { host.dataset.stage = stage; host.dataset.n = String(n); } }
  function ctLiveShow(e) {
    var st = ctStageInfo(), host = ctHost(); if (!st || !host) { ctResultCard(e); ctTold(); return; }
    ctCardClear(); ctPlacClear();
    var L = ctL = { stage: 'start', n: 0, skip: false, done: false, entry: e }, live = function () { return ctL === L && !L.skip; };
    ctSceneKey = null; ctSceneCall('stageDress', true); ctLock(true);   /* 12-12 (주인: "콘테스트에서 캐릭터 조종을 안 막아둬서 … 조작 당하면 자유 상태로 풀려나"): 쇼동안 스틱 · 방향키 · 탭 잠금 */
    var hud = h('div', { class: 'ct-whud', 'data-npc-avoid': '' }, [h('span', { class: 'ct-rule', text: CT.TEXT.rule }), ctWBtn('ct-w-skip', CT.TEXT.skip, '', function () { ctLiveEnd(L); })]);
    host.appendChild(hud); ctDock(hud); ctHudMark();
    ctSayAs(CT_JUDGES[0], 'contest.start');
    (function run() {
      var seq = Promise.resolve().then(function () { return ctWaitMs(700); });
      var endOf = function (k) { var p = st.path[st.path.length - 1] || [0, 0], o = CT_RIVAL_END[k] || [0, 0]; return [p[0] + o[0], p[1] + o[1]]; };   /* 길 끝에서 비켜 설 자리 */
      [0, 1, 2].forEach(function (k) {   /* 경쟁자 셋이 차례로 길을 지난다 */
        if (typeof scene.npcWalk === 'function') { var pts = st.path.slice(0, -1).concat([endOf(k)]); seq = seq.then(function () { if (!live()) return; ctLiveSet(L, 'walk', k + 1); return ctWithin(ctSceneCall('npcWalk', 'rival' + k, pts), 8000); }); }   /* V: 걸음으로 길을 지난다 (셋째 값은 방향 — 안 넘기면 걸어온 쪽) · 12-11: 마지막 점은 비켜 설 자리 */
        else st.path.forEach(function (pt, pi) { seq = seq.then(function () { if (!live()) return; ctLiveSet(L, 'walk', k + 1); var nx = st.path[pi + 1] || st.path[pi - 1] || pt; ctSceneCall('npcPlace', 'rival' + k, pt[0], pt[1], Math.atan2(nx[0] - pt[0], nx[1] - pt[1])); return ctWaitMs(260); }); });
        seq = seq.then(function () { if (!live()) return; var e2 = endOf(k); if (typeof scene.npcWalk !== 'function') ctSceneCall('npcPlace', 'rival' + k, e2[0], e2[1], Math.PI); return ctWaitMs(120); });   /* 12-11: 쉬는 줄로 돌려보내지 않는다 — 지나온 무대 끝에서 비켜 선 채 다음 차례를 기다린다 (무대를 가로질러 되돌아 걷던 것) */
      });
      seq = seq.then(function () { if (!live()) return; ctLiveSet(L, 'walk', 4); return ctWalk(st.path, 7000); })   /* 내 차례: 걷고 · 돌고 · 선다 */
        .then(function () { if (!live()) return; ctLiveSet(L, 'pose', 0); return ctPose('twirl'); })
        .then(function () { if (!live()) return; return ctPose('pose'); });
      [0, 1, 2].forEach(function (i) {   /* 심사 팻말 하나씩 + 센 수를 말하는 대본 */
        seq = seq.then(function () { if (!live()) return; ctLiveSet(L, 'judge', i + 1); if (i === 0) ctFocus(st.judges[1][0], st.judges[1][1], 2.2);   /* 맞춘 점을 머리 위로 올려 잡아 팻말이 위쪽 대사창 아래에 오게 */ ctPlacards(st, e, i + 1); ctSayAs(CT_JUDGES[i], 'contest.judge', { n: ctJudgeN(e, i) }); return ctWaitMs(1500); });
      });
      seq.then(function () { if (!live()) return; ctLiveSet(L, 'podium', 0); ctFocus(st.podium[0][0], st.podium[0][1], 2.4); ctPodiumPlace(st, e, true);   /* 단상 위 캐릭터가 대사창 아래에 보이게 */ ctSayAs(CT_JUDGES[0], 'contest.podium'); return ctPose('cheer', 1200); })
        .then(function () { if (ctL === L) ctLiveEnd(L); });
    })();
  }
  function ctLiveEnd(L) {   /* 쇼 끝 (다 봤거나 넘겼거나): 단상 · 팻말 · 결과 카드 */
    if (!L || ctL !== L) return;
    L.skip = true; L.done = true; ctL = null;
    ctLock(false);
    var st = ctStageInfo(), host = ctHost(); if (host) { delete host.dataset.stage; delete host.dataset.n; }
    if (st) ctPodiumPlace(st, L.entry, true);   /* 경쟁자는 무대 끝에서 단상으로 (쉬는 줄로 돌아가지 않는다) */
    ctResultCard(L.entry); ctSceneKey = null; ctTold();
    ctStepDown();   /* 결과 카드가 떠 있어도 공연장의 단추가 보이게: 단상에서 대기 자리로 내려온다 */
    var l = $('ct-w-line'); if (l) { try { l.focus({ preventScroll: true }); } catch (e) { l.focus(); } }
  }
  function ctLock(on) {   /* 쇼 동안 내 캐릭터 조종 잠금 (장면의 playerLock — 없으면 아무것도 안 한다: 2D · 옛 장면) */
    if (!scene || typeof scene.playerLock !== 'function') return false;
    try { return !!scene.playerLock(!!on); } catch (e) { console.warn('[contest] playerLock', e); return false; }
  }
  function ctLiveCancel(why) {   /* 쇼 도중에 나가려 했거나 방을 옮겼다: 시상 콜백 · 타이머를 끊고 (순간이동 없이) 결과 카드만 보여 준다.
       예전엔 쇼가 그대로 돌아서, 공연장을 나가려 해도 걷기가 끊겨 못 나갔고 30~40 초 뒤 단상으로 순간이동해 시상을 다시 보여 줬다 (주인 제보 '1분 쯤 후에 갑자기 순간이동') */
    var L = ctL; if (!L) return false;
    L.skip = true; L.done = true; ctL = null;
    ctLock(false);
    var host = ctHost(); if (host) { delete host.dataset.stage; delete host.dataset.n; }
    ctCardClear(); ctPlacClear(); ctSceneKey = null;
    if (L.entry) {   /* 나가려 했어도 결과 (등수 · 조개) 는 바로 알린다 */
      if (why === 'leave' || why === 'room') { ctTold(); toast(CT.logLine(L.entry, true)); }   /* 방을 떠나면 카드는 방과 함께 사라진다 — 한 줄로 */
      else { ctResultCard(L.entry); ctTold(); }
    }
    if (why !== 'leave') ctSceneSync(true);
    return true;
  }
  function ctStepDown() {   /* 12-11: 쇼가 끝나면 내 캐릭터가 단상에서 대기 자리로 내려오고 화면도 그쪽으로 돌아온다.
       화면이 단상에 머물면 공연장의 무대 · 결과판 · 밖으로 단추가 다 화면 밖이라 결과 카드를 닫을 때까지 숨는다 (마지막 점검: '쇼 뒤 무대 · 게시판 단추가 나갈 때까지 숨음') */
    if (!ctInHall()) return;
    var st = ctStageInfo(); if (!st || !Array.isArray(st.wait)) return;
    var there = function () {
      if (!ctInHall() || ctL) return;   /* 그새 다시 무대를 눌렀으면 그 쪽이 이긴다 */
      if (typeof scene.playerPlace === 'function') ctSceneCall('playerPlace', st.wait[0], st.wait[1], 0);
      if (typeof scene.roomHome === 'function') ctSceneCall('roomHome'); else ctFocus(st.wait[0], st.wait[1], 1.0);
    };
    if (typeof scene.playerWalkPath !== 'function') { there(); return; }
    ctWalk([st.wait], 3500).then(there, there);
  }
  function ctLiveInit() {
    var hs = $('btn-hall-stage'); if (hs) hs.addEventListener('click', function () { ctStageTap(); });
    ['btn-in-hall', 'btn-plaza-stage'].forEach(function (id) { var b = $(id); if (b) b.addEventListener('click', function () { if (ctHallMode()) { ctGoHall(); return; } if (id === 'btn-plaza-stage') ctStageTap(); }); });   /* 리드 결정: 공연장 문은 F 가 묶는다 */
    var rk = $('btn-hall-rack'); if (rk) rk.addEventListener('click', function () { openLook(); });
    var bd = $('btn-hall-board'); if (bd) bd.addEventListener('click', function () { var e = ctEntry(); if (e && ctLiveOk()) ctResultCard(e); else openContest(); });
    document.addEventListener('ppol:room', function () { ctLiveCancel('room'); ctCardClear(); ctPlacClear(); ctTold(); ctSceneKey = null; setTimeout(function () { ctSceneSync(true); }, 0); setTimeout(function () { ctSceneKey = null; ctSceneSync(true); }, 700); });   /* N 이 방을 바꿀 때 마을 문어를 다시 세우므로 한 번 더 */
    document.addEventListener('ppol:room-leaving', function () { ctLiveCancel('leave'); });   /* 12-12: 쇼 중에 문 쪽으로 걷기 시작하면 쇼를 먼저 끊는다 (안 그러면 걷기가 끊겨 나가지도 못하고 40 초 뒤 단상으로 끌려간다) */
    setInterval(function () { if (!document.hidden && !ctL) ctSceneSync(false); }, 1000);   /* 광장에 들어섬 · 날이 바뀜 · 다른 탭이 나감 */
    setTimeout(function () { ctSceneSync(true); }, 0);
  }
  function ctInit() {
    var d = $('contest-sheet'); if (!d || !CT) return;
    var h2 = $('contest-h'); if (h2) h2.textContent = CT.TEXT.title;
    var cl = $('contest-close'); if (cl) { cl.textContent = CT.TEXT.close; cl.addEventListener('click', function () { d.close(); }); }
    d.addEventListener('click', function (e) { if (!ctRun && clickedOutside(d, e)) d.close(); });
    d.addEventListener('cancel', function (e) { if (ctRun) { e.preventDefault(); ctEnd(); } });   /* Esc: 쇼 중이면 넘기기 */
    d.addEventListener('close', function () {
      if (ctRun) ctEnd();
    });
    ctLiveInit();   /* 무대 단추 (#btn-hall-stage · #btn-plaza-stage) — 장면 안의 쇼, 안 되면 시트 */
    var lk = $('look-sheet'); if (lk) lk.addEventListener('close', function () { if (d.open && !ctRun) ctRender(); });   /* 갈아입고 돌아오면 내 모습을 다시 */
    window.addEventListener('storage', function (e) { if (e.key !== KEY) return; setTimeout(function () { var healed = ctHeal(); if (healed) { renderBagChip(); ctLogSync(); } if (d.open && !ctRun) ctRender(); }, 0); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ctInit); else ctInit();



  /* [12-S] 계절 상자 v0 (12-11 — js/season-box.js · docs/SEASON_BOX.md · 주인 11-08 '가구 세트가 계절마다 들어오고 안 사라짐, 하루 하나 공짜 선물, 타이머·중복·한정 없음')
     · 살림 시트 '계절 상자' 칸: [상자 열기] (그날 하나 — 차례대로, 난수 없음) · 꺼낸 가구마다 '다락에 두기' 체크 칸 (끄면 상자로 — 잃지 않는다).
     · 꺼내면 3D 장면이면 바로 다락의 빈 칸에 둔다 (자리는 S.room.layout — 옮기기 · 돌리기 · 크기는 가구 단추에서 다른 가구와 같게). 빈 칸이 없으면 상자에 둔다.
     · 알림 점 · 남은 날 · '오늘만' 없음. 2D 장면에선 꺼내기만 되고 다락에 두기는 3D 에서. */
  var SB = window.SEASON_BOX || null;
  function sbCat() { var o = {}; if (SB) SB.ids().forEach(function (id) { o[id] = SB.item(id); }); return o; }
  function sbCan3d() { return !!(scene && typeof scene.seasonFurn === 'function' && sceneMode === '3d'); }
  function sbSync() {   /* 저장 → 장면. 처음 자리 잡은 가구는 그 자리를 적고, 빈 칸이 없던 가구는 상자로 되돌린다 → { placed, full } */
    if (!SB || !sbCan3d()) return { placed: {}, full: [] };
    var r = scene.seasonFurn(SB.sceneList(S), isObj(S.room.layout) ? S.room.layout : {}, sbCat()) || { placed: {}, full: [] }, dirty = false;
    Object.keys(r.placed || {}).forEach(function (id) { if (!isObj(S.room.layout)) S.room.layout = {}; S.room.layout[id] = r.placed[id]; dirty = true; });
    (r.full || []).forEach(function (id) { SB.setOut(S, id, false); dirty = true; });
    if (dirty) save();
    return r;
  }
  function sbOpen() {
    if (!SB || trial || !S.octopus.name) return null;
    var it = SB.open(S, todayKey()); if (!it) return null;
    var how = 'box';
    if (sbCan3d()) { SB.setOut(S, it.id, true); var r = sbSync(); how = (r.full || []).indexOf(it.id) >= 0 ? 'full' : 'out'; }
    save(); toast(SB.tookLine(it.name, how, giftJosa));
    var bs = $('bag-sheet'); if (bs && bs.open) { renderBag(); var f = $('sb-' + it.id) || $('bag-sb-st'); if (f && f.focus) f.focus(); }
    return { id: it.id, how: how };
  }
  function sbPlace(id, on) {   /* 체크 칸: 다락에 두기 / 상자에 넣기 → 지금 다락에 있나 */
    if (!SB || !sbCan3d() || !SB.has(S, id)) return false;
    SB.setOut(S, id, !!on); var r = sbSync(); save();
    if (on && (r.full || []).indexOf(id) >= 0) toast(SB.TEXT.noSpot);
    return SB.isOut(S, id);
  }
  function sbSection(frag) {
    if (!SB || !S.octopus.name) return;
    var T = SB.TEXT, dk = todayKey(), st = SB.status(S, dk), v = SB.view(S), can = sbCan3d();
    frag.appendChild(h('h3', { id: 'bag-sb-h', text: T.head }));
    if (!v.length) frag.appendChild(h('p', { class: 'set-note', id: 'bag-sb-intro', text: T.intro }));
    frag.appendChild(h('p', { class: 'set-note', id: 'bag-sb-st', tabindex: '-1', text: st === 'ready' ? T.ready : st === 'took' ? T.took : T.all }));
    if (st === 'ready' && !trial) {
      var ob = h('button', { type: 'button', class: 'btn wide pressable', id: 'sb-open', text: T.open });
      ob.addEventListener('click', function () { sbOpen(); });
      frag.appendChild(ob);
    }
    if (!v.length) return;
    var grp = h('div', { class: 'sb-list', role: 'group', 'aria-labelledby': 'bag-sb-h' });
    v.forEach(function (x) {
      var cb = h('input', { type: 'checkbox', id: 'sb-' + x.id, 'aria-describedby': can ? 'bag-sb-how' : 'bag-sb-2d' }); cb.checked = !!x.out; cb.disabled = !can;
      cb.addEventListener('change', function () { var on = sbPlace(x.id, cb.checked); cb.checked = on; });
      grp.appendChild(h('label', { class: 'set sb-row' }, [h('span', { text: x.name + ' · ' + x.seasonName }), cb]));
    });
    frag.appendChild(grp);
    frag.appendChild(can ? h('p', { class: 'set-note', id: 'bag-sb-how', text: T.how }) : h('p', { class: 'set-note', id: 'bag-sb-2d', text: T.only3d }));
  }

  /* [12-FS] 철 · 축제 · 문어 생일 (12-14 — js/festival.js · docs/FESTIVAL.md)
     · 철 (봄 3~5 · 여름 6~8 · 가을 9~11 · 겨울 12~2): 다락을 가로지르는 깃발 줄 — 색만 철마다 다르다 (벽에 붙이면 벽 외곽선 · 잘린 벽에 가려 허공에 건다 — 360×740 실측).
     · 축제 (철마다 하루: 04-05 꽃 드는 날 · 07-20 파도 드는 날 · 10-10 거두는 날 · 12-21 등불 드는 날): 깃발 줄 가운데 천 · 양 끝 등 둘 · 바닥 소품 셋.
       기념 보상 = 그 축제의 기념품. **놓쳐도 잃지 않는다** (계절 상자와 같은 규칙) — 지난 축제 것은 아무 날이나 받는다. 받을 것이 있으면 살림 › 축제 에 단추.
     · 생일 = 문어와 처음 만난 날 (S.octopus.born), 해마다 같은 달·날 (2월 29일 생은 윤년에만 29일 · 처음 만난 해는 아직 생일이 아니다). 그날은 케이크 상이 놓이고,
       생일 7일 안에 조개 3을 선물하면 엽서를 받는다 (해마다 한 번). 조개 빼기는 이 칸이 한다 (js/festival.js 는 세기만).
     · 알림은 그날 한 번뿐 (화면이 조용할 때) — 토스트 한 줄 + 데모 꼬리표가 보일 때만 문어 말풍선 (코드가 지은 줄 — 배지와 같은 규칙).
     · 저장: S.user.festival — 채우는 것은 js/festival.js, 이 칸은 그리고 부르기만 한다. 두 탭 합치기는 v0 에 없다 (마지막에 쓴 쪽). */
  var FV = window.FESTIVAL || null;
  function festDay() { return FV ? FV.now(todayKey()) || todayKey() : todayKey(); }   /* FV.setToday 는 시험 · 개발용 오버라이드 */
  function festSync() {
    if (!FV || !S.octopus.name || !scene || typeof scene.festivalSet !== 'function') return null;
    var v = FV.scene(S, festDay());
    try { scene.festivalSet(v); } catch (e) { console.warn('[app] festivalSet', e); return null; }
    return v;
  }
  function festClaim() {
    if (!FV || trial || !S.octopus.name) return null;
    var r = FV.claim(S, festDay());
    if (!r || !r.ok) return null;
    save(); toast(r.keep.name + ' ' + FV.TEXT.got); renderBag();
    var f = $('fest-claim') || $('bag-fest-h'); if (f && f.focus) f.focus();
    return r;
  }
  function festGift() {
    if (!FV || trial || !S.octopus.name) return null;
    var dk = festDay(), st = FV.giftState(S, dk);
    if (!st.born || !st.open || st.gave) return null;
    var u = userState();
    if ((u.shells | 0) < st.cost) { toast(FV.TEXT.bdNeed); return null; }
    var r = FV.gift(S, dk);
    if (!r || !r.ok) return null;
    u.shells = Math.max(0, (u.shells | 0) - r.cost);
    save(); renderBagChip(); renderBag();
    toast(r.keeps.name + ' ' + FV.TEXT.got);
    if (demoTagShown() && !busy && !oct.busy) bubble(r.line[0], 2800);
    var f = $('bag-fest-h'); if (f && f.focus) f.focus();
    return r;
  }
  function npcIsBday(id) {
    if (!FV || typeof FV.npcBirthdayOf !== 'function' || !id) return false;
    var b = FV.npcBirthdayOf(festDay());
    return !!(b && b.id === id);
  }
  function openCal() {
    if (!FV || !S.octopus.name) return false;
    var sh = $('cal-sheet'); if (!sh) return false;
    npcEnd(false);
    [$('bag-sheet'), $('friend-sheet'), $('gather-sheet'), $('farm-sheet'), $('cave-sheet')].forEach(function (d) { if (d && d.open) d.close(); });
    renderCal(); showDialog(sh); return true;
  }
  function renderCal() {
    var body = $('cal-body'); if (!body || !FV) return;
    var dk = festDay(), cal = typeof FV.calendarFor === 'function' ? FV.calendarFor(S, dk) : null;
    if (!cal) return;
    var T = FV.TEXT, pend = FV.pending(S, dk), keeps = FV.keeps(S), frag = document.createDocumentFragment();
    var mdLabel = (+dk.slice(5, 7)) + '월 ' + (+dk.slice(8, 10)) + '일';
    frag.appendChild(h('div', { class: 'cal-head-bar' }, [
      h('span', { class: 'cal-sea', text: cal.season.name + ' · ' + cal.season.day + '일째' }),
      h('span', { class: 'cal-today', text: '오늘 ' + mdLabel })
    ]));
    /* 오늘의 특별한 일 배너 */
    var banners = [];
    if (cal.todayFestival) banners.push({ cls: 'fest', title: cal.todayFestival.name, sub: cal.todayFestival.line.join(' ') });
    if (cal.todayNpcBday) banners.push({ cls: 'bday', id: cal.todayNpcBday.id, title: cal.todayNpcBday.name + '의 생일이야!', sub: '선물을 건네면 사이 보너스가 붙어 · ' + cal.todayNpcBday.note });
    if (cal.todayMarket) banners.push({ cls: 'mkt', title: cal.todayMarket.name, sub: cal.todayMarket.note });
    if (cal.todayOctBday) banners.push({ cls: 'bday', title: (S.octopus.name || '문어') + '의 생일 주간', sub: '살림 › 축제에서 조개 3개로 생일 엽서를 남길 수 있어.' });
    banners.forEach(function (bn) {
      var box = h('div', { class: 'cal-banner ' + bn.cls });
      if (bn.id && typeof frFace === 'function') box.appendChild(frFace(bn.id, 'sm', 'happy'));
      var txt = h('div', { class: 'cal-btxt' }, [
        h('p', { class: 'cal-bt', text: bn.title }),
        h('p', { class: 'cal-bs', text: bn.sub })
      ]);
      box.appendChild(txt);
      if (bn.id) {
        var gb = h('button', { type: 'button', class: 'fchip pressable', text: '수첩 열기' });
        gb.addEventListener('click', function () { openFriend(bn.id); });
        box.appendChild(gb);
      }
      frag.appendChild(box);
    });
    if (pend.length) {
      var cb = h('button', { type: 'button', class: 'btn wide pressable cal-claim', id: 'cal-claim', text: pend[0].name + ' · ' + pend[0].keep.name + ' 받기' });
      cb.addEventListener('click', function () { festClaim(); renderCal(); });
      frag.appendChild(cb);
    }
    /* 이번 철 일정표 */
    frag.appendChild(h('h3', { text: cal.season.name + ' 마을 일정' }));
    var ul = h('ul', { class: 'cal-list' });
    cal.items.forEach(function (it) {
      var dStr = (+it.md.slice(0, 2)) + '/' + (+it.md.slice(3, 5));
      var badge = it.diff === 0 ? '오늘' : it.diff > 0 ? ('D-' + it.diff) : '지남';
      var li = h('li', { class: 'cal-row ' + it.kind + (it.diff === 0 ? ' is-today' : it.diff < 0 ? ' is-past' : '') });
      if (it.kind === 'npc_bday' && it.id && typeof frFace === 'function') {
        li.appendChild(frFace(it.id, 'sm', it.diff === 0 ? 'happy' : 'base'));
      } else {
        li.appendChild(h('span', { class: 'cal-ico ' + it.kind, 'aria-hidden': 'true', text: dStr }));
      }
      li.appendChild(h('div', { class: 'cal-info' }, [
        h('p', { class: 'cal-name', text: it.name + (it.kind === 'npc_bday' ? ' (' + dStr + ')' : '') }),
        h('p', { class: 'cal-sub', text: it.sub })
      ]));
      li.appendChild(h('span', { class: 'cal-badge' + (it.diff === 0 ? ' on' : ''), text: badge }));
      ul.appendChild(li);
    });
    frag.appendChild(ul);
    /* 사계절 축제 & 받은 기념품 */
    frag.appendChild(h('h3', { text: '사계절 축제 기념품' }));
    var shelf = h('div', { class: 'cal-keeps' });
    FV.CAL.forEach(function (c) {
      var has = keeps.some(function (k) { return k.key === c.key; });
      shelf.appendChild(h('div', { class: 'cal-keep' + (has ? ' got' : '') }, [
        h('span', { class: 'cal-km', text: (+c.md.slice(0, 2)) + '/' + (+c.md.slice(3, 5)) }),
        h('span', { class: 'cal-kn', text: c.name }),
        h('span', { class: 'cal-ks', text: has ? (c.keep.name + ' · 보유') : c.keep.name })
      ]));
    });
    frag.appendChild(shelf);
    body.textContent = ''; body.appendChild(frag);
  }
  function calInit() {
    var sh = $('cal-sheet'); if (!sh) return;
    var cl = $('cal-close'); if (cl) cl.addEventListener('click', function () { sh.close(); });
    sh.addEventListener('click', function (e) { if (clickedOutside(e.currentTarget, e)) e.currentTarget.close(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', calInit); else calInit();

  function festSection(frag) {
    if (!FV || !S.octopus.name) return;
    var dk = festDay(), T = FV.TEXT, s = FV.seasonOf(dk);
    if (!s) return;
    var ev = FV.eventOf(dk), bd = FV.bdOf(S, dk), st = FV.giftState(S, dk), pend = FV.pending(S, dk), keep = FV.keeps(S);
    var nb = typeof FV.npcBirthdayOf === 'function' ? FV.npcBirthdayOf(dk) : null;
    frag.appendChild(h('h3', { id: 'bag-fest-h', text: T.head }));
    frag.appendChild(h('p', { class: 'set-note', id: 'bag-fest-season', text: T.season(s.name) + (ev ? ' · ' + T.festivalToday(ev.name) : '') + (nb ? ' · ' + nb.name + ' 생일' : '') }));
    if (bd && bd.open) {
      frag.appendChild(h('p', { class: 'set-note', id: 'bag-fest-bd', text: bd.days === 0 ? T.bdToday : T.bdWeek }));
      if (st.gave) frag.appendChild(h('p', { class: 'set-note', id: 'bag-fest-gave', text: T.bdGave }));
      else {
        var gb = h('button', { type: 'button', class: 'btn wide pressable', id: 'fest-gift', text: T.bdGift });
        if ((userState().shells | 0) < st.cost) { gb.disabled = true; gb.setAttribute('aria-describedby', 'bag-fest-need'); }
        gb.addEventListener('click', function () { festGift(); });
        frag.appendChild(gb);
        if ((userState().shells | 0) < st.cost) frag.appendChild(h('p', { class: 'set-note', id: 'bag-fest-need', text: T.bdNeed }));
      }
    }
    if (pend.length) {
      frag.appendChild(h('p', { class: 'set-note', id: 'bag-fest-kept', text: T.kept + ' · ' + pend[0].name }));
      var cb = h('button', { type: 'button', class: 'btn wide pressable', id: 'fest-claim', text: T.claim });
      cb.addEventListener('click', function () { festClaim(); });
      frag.appendChild(cb);
      if (pend.length > 1) frag.appendChild(h('p', { class: 'set-note', id: 'bag-fest-more', text: T.claimMore(pend.length - 1) }));
    } else if (keep.length) frag.appendChild(h('p', { class: 'set-note', id: 'bag-fest-none', text: T.none }));
    if (keep.length) {
      frag.appendChild(h('p', { class: 'set-note', id: 'bag-fest-keeps', text: T.keepsHead + ' · ' + keep.map(function (k) { return k.keep.name; }).join(' · ') + ' (' + keep.length + ')' }));
    }
    var calBtn = h('button', { type: 'button', class: 'btn sm pressable', id: 'cal-open', text: '마을 달력 보기' });
    calBtn.addEventListener('click', function () { openCal(); });
    frag.appendChild(h('div', { class: 'btn-row' }, [calBtn]));
  }
  var festN = 0;
  function festQuiet() {   /* 화면이 조용할 때만 (열린 창 · 놀이방 · 입장 · 가구 모드 · 사진 모드 · 윤슬 쪽지 · 다른 일 없음) */
    return !document.hidden && !document.querySelector('dialog[open]') && !inPlay() && !introUp() && !furnMode && !photoOn && !busy && !(window.GUIDE && GUIDE.up());
  }
  function festTick() {
    if (!FV || trial || !S.octopus.name) return false;
    if (!festQuiet()) return false;
    var list = FV.announce(S, festDay());
    if (!list.length) return false;
    save();
    var octQuiet = function () { return !busy && !oct.busy; };
    list.forEach(function (it, i) {
      var show = function () {
        if (i && !festQuiet()) return;
        toast(it.text);
        if (demoTagShown() && octQuiet()) bubble(it.line[0], 2800);
      };
      if (i) setTimeout(show, 3200); else show();
    });
    return true;
  }
  function festInit() {
    if (!FV) return;
    var had = FV.book(S).from;
    FV.stamp(S, festDay());
    if (!had) save();   /* 처음 보는 기록에 '이 날부터' 를 적는다 (그 전에 지나간 축제는 기념품을 주지 않는다) */
    setTimeout(festSync, 0); setTimeout(festSync, 800);
    setTimeout(festTick, 9000);   /* 첫 인사 · 오늘 선물 뒤에 (다른 알림을 밀지 않게) */
    setInterval(function () { if (document.hidden) return; festSync(); if (++festN % 3 === 0) festTick(); }, 20000);
    document.addEventListener('visibilitychange', function () { if (document.hidden) return; setTimeout(festSync, 400); });
    document.addEventListener('ppol:room', function () { setTimeout(festSync, 0); });
    window.addEventListener('storage', function (e) { if (e.key !== KEY) return; setTimeout(festSync, 0); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', festInit); else festInit();

  /* [12-B] 배지 v0 (12-11 — js/badges.js · docs/ACHIEVEMENTS.md §9.1 · 점검 J8: 사실만 세는 장부 + 살림 시트 아래 배지 칸)
     · 세기: 1 초마다 (탭이 보일 때) 사실에서 다시 센다 — 이름 짓기 · 산책 · 달리기 · 내 모습 · 가구 옮기기 어디서 생겨도 같은 길. 새 배지는 got 에 적고 저장.
     · 알리기: 화면이 조용할 때 (열린 창 · 놀이방 · 입장 · 가구 모드 없음) 토스트 한 줄. 문어도 조용하면 (깨어 있고 쉬는 중 · 산책 · 식탁 · 미용실 아님) 데모 규칙일 때만 '오!' 말풍선 —
       '데모' 꼬리표가 보일 때만이고 얼굴은 평소 그대로 (주인 C6 b). 모델이 붙어 있으면 반응을 지어내지 않는다 (토스트만). 문어 기록 배지 · 옛 기록에서 찾은 배지는 토스트만 (§3.8 · §7.5).
       문어가 1 분 안에 조용해지지 않으면 (잠 · 산책) 토스트만 낸다.
     · 보기: 살림 시트 맨 아래 '배지' — 받은 것만 (빈칸 · 전체 개수 · 완성률 없음). 칸을 누르면 아래에 자세히 · 조개 배지는 [조개 N 받기]. 받을 조개가 있으면 살림 꼬리표에 금빛 점.
     · 아직 안 한 것 (v0.5 ~): 장면 [배지] 칩 · 대표 배지 · 도전 카드 · 배지 소품 (배웅 종 · 조약돌 병) 놓기 · 모델 알아보기 차례 · 두 탭 합집합 (지금은 다른 탭 기록을 통째로 받는다) */
  var BG = window.BADGES || null, badgeOpen = null, badgeQ = 0, badgeQ2 = 0, badgeN = 0, badgeHold = 0;
  var BADGE_WAKE = 8000, BADGE_AFTER = 3000;   /* 12-11: 배지 알림은 가장 낮은 알림 — 켠 뒤 · 탭으로 돌아온 뒤 8 초, 다른 알림이 걷힌 뒤 3 초는 비켜 준다 (오늘 선물 · 귀가 요약이 먼저) */
  function badgeRuns() { try { var r = JSON.parse(localStorage.getItem('ppolppol_runner') || 'null'); return r && typeof r === 'object' ? r.runs | 0 : 0; } catch (e) { return 0; } }
  function badgeExt() {
    var d = playerDefault(), l = normalizePlayer(playerLegacy()), c = isObj(S.settings.player) ? S.settings.player : d;
    function same(x) { return Object.keys(x).every(function (k) { return c[k] === x[k]; }); }
    return { runs: badgeRuns(), lookChanged: !same(d) && !same(l), nodes: (W && W.nodes) || {} };   /* 새 기본 · 옛 기본 (player 없던 옛 기록이 받는 모습) 둘 다와 다를 때만 — 손대지 않은 사람에게 '내 모습' 을 주지 않는다 (CI BDG 12-11) */
  }
  function badgeClaimN() { return BG && S.octopus.name ? BG.claimable(S).length : 0; }
  function badgeCheck() {
    if (!BG || trial) return [];
    var add = BG.check(S, badgeExt(), todayKey(), Date.now());
    if (add.length) { save(); renderBagChip(); var bs = $('bag-sheet'); if (bs && bs.open) renderBag(); }
    return add;
  }
  function badgeScreenQuiet(going) {   /* going = 이미 하는 중인 대화가 계속해도 되나 (제 대답 말풍선 · 알림은 비킬 까닭이 아니다) */
    var t = $('toast'), now = Date.now();
    var bb = $('oct-bubble');
    if (!going && ((t && t.classList.contains('show')) || (bb && !bb.hidden))) badgeHold = Math.max(badgeHold, now + BADGE_AFTER);   /* 문어 말풍선 (첫 자기소개 등) 도 다른 알림처럼 비켜 준다 */
    if (going) now = Infinity;   /* 12-11: 대화 중엔 '말풍선 뒤 3 초' 를 안 본다 — 보면 문어가 대답하는 동안 talkTick 이 대화를 끊어 둘째 차례 칩이 안 떴다 (스모크 TLK) */
    return now >= badgeHold && !document.hidden && !document.querySelector('dialog[open]') && !inPlay() && !introUp() && !furnMode && !photoOn && !(window.GUIDE && GUIDE.up()) && !!S.octopus.name && !busy;   /* 12-11 사진 모드 · 윤슬 쪽지 중엔 배지 · 대화가 안 뜬다 */
  }   /* 12-11: 산책 중 · 다른 알림이 떠 있는 동안은 기다린다 (알림은 한 번에 하나라 귀가 요약을 밀어냈다) */
  function badgeOctQuiet() { return !busy && !oct.busy && !salonActive && oct.state === 'idle' && !lookHook() && !rest && !octAtTable(); }
  function badgeTick() {
    if (!BG || trial) return false;
    var list = BG.pending(S); if (!list.length || !badgeScreenQuiet()) { badgeQ = badgeQ2 = 0; return false; }
    var t = Date.now(), oq = badgeOctQuiet() && !talkOn, nt = BG.notice(S, list, S.octopus.name);
    if (!badgeQ) badgeQ = t; if (oq) { if (!badgeQ2) badgeQ2 = t; } else badgeQ2 = 0;
    var ready = nt.react ? (badgeQ2 && t - badgeQ2 >= 1200) || t - badgeQ >= 60000 : t - badgeQ >= 1200;
    if (!ready) return false;
    var react = nt.react && oq && demoTagShown();
    toast(nt.text);
    if (react) { expressRow('idle'); bubble(BG.TEXT.glyph, 1400, 'shout'); }   /* '오!' = 알아봤다 (칭찬 · 감정 말 아님). 대사 기록에 남기지 않는다 (§7.3) */
    BG.markSeen(S, list.map(function (g) { return g.id; }), todayKey(), react ? 'demo-rules' : null);
    badgeQ = badgeQ2 = 0; save();
    return true;
  }
  function badgeImg(id) {
    var a = window.ASSETS_INLINE && window.ASSETS_INLINE['badge.' + id], i = document.createElement('img');
    i.className = 'bdg-img'; i.src = (a && (typeof a === 'string' ? a : a.src)) || 'assets/badges/' + id + '.png';
    i.alt = ''; i.setAttribute('aria-hidden', 'true'); i.width = 48; i.height = 48; i.draggable = false; i.decoding = 'async';
    i.addEventListener('error', function () { i.remove(); });   /* 그림이 안 오면 이름만 (이모지로 되돌리지 않는다) */
    return i;
  }
  function badgeSection(frag) {
    if (!BG || !S.octopus.name) return;
    var v = BG.view(S, S.octopus.name), T = BG.TEXT;
    frag.appendChild(h('h3', { id: 'bag-badge-h', text: T.head }));
    if (!v.length) { frag.appendChild(h('p', { class: 'set-note', id: 'bag-badge-empty', text: T.empty })); return; }
    frag.appendChild(h('p', { class: 'set-note', id: 'bag-badge-n', text: T.count(v.length) }));   /* 가진 수만 (전체 몇 개 중 · % 없음) */
    var grid = h('div', { class: 'bdg-grid', role: 'group', 'aria-labelledby': 'bag-badge-h' }), open = null;
    v.forEach(function (x) {
      var due = x.shells && !x.claimed, on = badgeOpen === x.id;
      var b = h('button', { type: 'button', class: 'bdg-cell pressable' + (on ? ' on' : '') + (due ? ' due' : ''), 'aria-expanded': on ? 'true' : 'false', 'aria-controls': 'bdg-detail', 'aria-label': x.name + (due ? ', 조개를 받을 수 있어' : '') }, [badgeImg(x.id), h('span', { class: 'bdg-name', 'aria-hidden': 'true', text: x.short })]);
      b.addEventListener('click', function () { badgeOpen = badgeOpen === x.id ? null : x.id; renderBag(); var nb = document.querySelector('.bdg-cell[aria-expanded="true"]') || $('bag-badge-h'); if (nb && nb.focus) nb.focus(); });
      grid.appendChild(b); if (on) open = x;
    });
    frag.appendChild(grid);
    if (!open) return;
    var d = h('div', { class: 'bdg-detail', id: 'bdg-detail' });
    d.appendChild(h('p', { class: 'bdg-d-name', id: 'bdg-d-name', tabindex: '-1' }, [h('span', { text: open.name }), h('span', { class: 'bdg-d-fam', text: ' · ' + open.familyName })]));
    d.appendChild(h('p', { class: 'set-note', text: fmtDate(open.on) + T.got + open.how }));   /* 사실만 */
    if (open.family === 'octo') { d.appendChild(h('p', { class: 'set-note', text: T.octoNote })); if (open.chosenName) d.appendChild(h('p', { class: 'set-note', text: T.chose + open.chosenName })); }
    if (open.reacted) d.appendChild(h('p', { class: 'set-note', text: T.react }));
    if (open.shells) {
      if (open.claimed) d.appendChild(h('p', { class: 'set-note', text: T.claimed }));
      else { var c = h('button', { type: 'button', class: 'btn wide pressable', id: 'bdg-claim' }, [h('span', { text: '조개 ' }), shellAmt(open.shells), h('span', { text: ' 받기' })]); c.setAttribute('aria-label', T.claim(open.shells)); c.addEventListener('click', function () { badgeClaim(open.id); }); d.appendChild(c); }
    }
    frag.appendChild(d);
  }
  function badgeClaim(id) {
    if (!BG) return 0; var n = BG.claim(S, id, todayKey()); if (!n) return 0;
    var u = userState(); u.shells += n; save(); renderBag(); renderBagChip();
    toast(BG.TEXT.claimedToast(n, u.shells));
    var f = $('bdg-d-name'); if (f) f.focus();   /* 받기 단추가 사라지면 그 배지 이름으로 */
    return n;
  }
  function badgeInit() {
    if (!BG) return;
    badgeCheck(); badgeHold = Date.now() + BADGE_WAKE;
    document.addEventListener('visibilitychange', function () { if (!document.hidden) badgeHold = Math.max(badgeHold, Date.now() + BADGE_WAKE); });
    setInterval(function () { if (document.hidden) return; if (++badgeN % 2 === 0) badgeCheck(); badgeTick(); }, 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', badgeInit); else badgeInit();

  /* ───────────────────────── [12-F] 이웃과의 사이 v0 (12-12 · js/friendship.js · docs/FRIENDSHIP.md) ─────────────────────────
     · 무엇을 세나: 말 걸기 (그 이웃에게, 하루 한 번 +1) · 선물 (하루 한 번, 무엇을 주었나로 +1~+4) · 오늘의 부탁 답례 (+2).
       사이는 다섯 칸 (낯섦 → 인사하는 사이 → 아는 사이 → 단짝 → 오랜 이웃). 마음이 아니라 한 일만 센다.
     · 칸이 오르면 그 이웃이 바이블의 '친밀도 씨앗' 줄을 말하고 (아는 사이 · 단짝), 아는 사이 · 오랜 이웃에 편지가 온다.
       편지는 이웃 수첩 안의 편지함에 쌓인다 (읽으면 표시).
     · 오늘의 부탁: 하루에 이웃 하나가 제 일 하나를 부탁한다 (지금 할 수 있는 일만 — 달리기 · 물 주기 · 조개 줍기 · 편지 읽기 · 말 걸기 · 선물).
       들어주면 사이 +2 · 조개 2 를 [받기] 로 받는다 (받을 것이 생기면 살림 시트 이웃 칸에 한 줄).
     · 보기: 살림 시트 › 이웃 (요약 + [이웃 수첩] → #friend-sheet). 말 걸기는 마을에서 그 이웃을 눌러 (npcSay 가 부른다).
     · 저장: S.user.story.friends — 채우는 것은 js/friendship.js, 이 칸은 그리고 부르기만 한다.
     · v0 에서 안 하는 것: 씨앗 3 (고리 — 다른 이웃의 장면 · 겉모습까지 바뀌는 물결), 사이에 따른 문어 표정 · 소품 변화, 두 탭 합치기. */
  var FS = window.FRIENDSHIP || null, frOpen = null, frGift = null, frLetter = null;
  var GA = window.GATHERING || null;   /* 12-14 채집 (아래 [12-G]) — 선물 칸도 잡은 것을 본다 */
  function frDay() { return todayKey(); }
  /* 선물 칸에 필요한 가진 것 (조개 · 씨앗 · 염료 · 식탁 요리 · 기념품) */
  function frInv() {
    var u = userState(), t = mealTable(), names = {}, souv = [];
    DYES.forEach(function (d) { names[d[0]] = d[1]; });
    (ownedSouvenirs() || []).forEach(function (id) { var d = W && W.souvenirs && W.souvenirs[id]; souv.push({ id: id, name: d ? d.name : id }); });
    return {
      shells: u.shells | 0, seeds: u.seeds | 0, dyes: isObj(u.dyes) ? u.dyes : {}, dyeNames: names,
      dish: t ? { id: t.id, name: MEALR && MEALR.dishName ? MEALR.dishName(t.recipe) : '요리' } : null,
      catches: GA ? GA.giftables(S) : [],
      crops: GD ? GD.pantry(S) : [],
      wood: GA ? GA.woodCount(S) : 0,
      minerals: window.CAVE && CAVE.giftables ? CAVE.giftables(S) : [],
      souvenirs: souv
    };
  }
  /* 지금 할 수 있는 일 (오늘의 부탁을 고를 때 — 할 수 없는 부탁은 내주지 않는다) */
  function frCan() {
    var u = userState(), dk = frDay(), inv = frInv();
    var water = false;
    if (Array.isArray(u.garden)) { var n = gardenOpen(); for (var i = 0; i < n; i++) { var g = u.garden[i]; if (g && (g.water | 0) < (g.need || 2) && g.wateredDay !== dk) { water = true; break; } } }
    return {
      talk: true,
      gift: (inv.seeds > 0 || inv.shells >= 3 || inv.dish || inv.souvenirs.length > 0 || (inv.catches && inv.catches.length > 0) || (inv.crops && inv.crops.length > 0) || inv.wood > 0 || (inv.minerals && inv.minerals.length > 0) || Object.keys(inv.dyes).some(function (c) { return (inv.dyes[c] | 0) > 0; })),
      run: true,
      water: water,
      beach: sceneMode === '3d',
      catch: sceneMode === '3d' && !!window.GATHERING,
      read: !!(FS && FS.unreadAll(S) > 0)
    };
  }
  function frFav() { return FS ? FS.fav(S, frDay(), frCan()) : null; }
  function frBagRefresh() { var bs = $('bag-sheet'); if (bs && bs.open) renderBag(); }
  function frFriendRefresh() { var fs = $('friend-sheet'); if (fs && fs.open) renderFriend(); }
  function frFavorToast(f) { if (f) toast(f.name + '의 부탁을 들어줬어 · 이웃에게 말 걸면 답례'); }   /* 12-13 (트랙2): 부탁을 꿐낸 그 이웃을 누르면 그 자리에서 답례 (살림을 안 열어도 된다 — 수첩도 그대로) */
  function frLetterToast(rows) {
    if (!rows || !rows.length) return;
    var one = rows[0], nm = FS.nameOf(one.id);
    toast(nm + '에게서 편지가 왔어 · 살림 › 이웃');
  }
  /* 말 걸기 (npcSay 가 부른다) → 이어 말할 추억 장면 또는 씨앗 줄 */
  function friendTalk(id) {
    if (!FS || trial || !S.octopus.name) return null;
    var r = FS.talk(S, id, frDay());
    if (!r || r.already) return null;
    save(); frBagRefresh();
    frLetterToast(r.letters); frFavorToast(r.favor);
    tutSync();   /* 12-16: 첫 걸음 넷째 (이웃 만나기) 가 말을 건 그 자리에서 넘어가게 — 장부는 js/tutorial.js 가 읽는다 */
    if (r.event) return { event: r.event };
    return r.line ? r.line.slice() : null;
  }
  /* 한 일을 오늘 장부에 (달리기 · 물 주기 · 조개 줍기 · 편지 읽기). 부탁이 끝났으면 알린다 */
  function friendMark(act) {
    if (!FS || trial) return null;
    var m = FS.mark(S, act, frDay());
    if (!m) return null;
    save();
    if (m.favors) { frFavorToast(m.favors); frBagRefresh(); }
    return m.favors;
  }
  /* 그 이웃이 한 줄 말한다 (선물 반응 · 씨앗 줄 · 추억 장면). 열린 창 위에 — 대사창과 같은 길 (npcRun) */
  function friendSpeak(id, key, bubbles, up, opts) {
    if (!NPCR || sceneMode !== '3d' || !$('npc-box') || !bubbles || !bubbles.length) return false;
    var who = NPCR.who(id); if (!who) return false;
    opts = isObj(opts) ? opts : {};
    var ln = {
      id: id, key: key, name: who.name, tag: NPCR.tag(id), by: 'script', n: 0, bubbles: bubbles.slice(),
      expr: opts.expr || null, exprs: Array.isArray(opts.exprs) ? opts.exprs.slice() : null,
      like: !!opts.like, fish: !!opts.fish, evTitle: opts.evTitle || ''
    };
    var nextUp = Array.isArray(up) ? (up.length ? up.slice() : null) : (up && up.event ? up : null);
    var p = npcRun(ln, nextUp);
    if (p && typeof p.catch === 'function') p.catch(function () { /* 접혀도 그만 */ });
    return true;
  }
  /* 선물하기 — 가진 것을 빼고 장부에 적는다. r = 장부 결과 | null (못 하면 null) */
  function frGive(id, kind, info) {
    if (!FS || !S.octopus.name) return null;
    var u = userState(), it = info || {}, c = it.color;
    /* 가진 것을 먼저 보고 (없으면 장부에도 안 적는다) */
    if (kind === 'seed' && (u.seeds | 0) < 1) return null;
    if (kind === 'catch' && (!GA || GA.count(S, it.id) < 1)) return null;
    if (kind === 'crop' && (!GD || GD.countCrop(S, it.id) < 1)) return null;
    if (kind === 'wood' && (!GA || GA.woodCount(S) < 1)) return null;
    if (kind === 'mineral' && (!window.CAVE || !CAVE.countMat || CAVE.countMat(S, it.id) < 1)) return null;
    if (kind === 'dye' && (!isObj(u.dyes) || (u.dyes[c] | 0) < 1)) return null;
    if (kind === 'shell' && (u.shells | 0) < 3) return null;
    if (kind === 'dish' && !mealTable()) return null;
    var giftArg = Object.assign({}, it, { birthday: npcIsBday(id) });
    var r = FS.gift(S, id, kind, giftArg, frDay());
    if (!r.ok) { toast(kind === 'souvenir' && r.why === 'shown' ? '이 기념품은 이미 보여 줬어' : r.why === 'day' ? '선물은 하루에 한 번이야' : '그건 선물할 수 없어'); return null; }
    if (kind === 'seed') u.seeds -= 1;
    else if (kind === 'catch') { if (GA) GA.give(S, it.id); }
    else if (kind === 'crop') { if (GD) GD.takeCrop(S, it.id); }
    else if (kind === 'wood') { if (GA) GA.woodUse(S, 1); }
    else if (kind === 'mineral') { if (window.CAVE && CAVE.takeMat) CAVE.takeMat(S, it.id, 1); }
    else if (kind === 'dye') u.dyes[c] = (u.dyes[c] | 0) - 1;
    else if (kind === 'shell') u.shells -= 3;
    else if (kind === 'dish') { u.table = null; try { mealRefresh(); } catch (e) { console.warn('[app] mealRefresh', e); } }
    save(); renderBagChip(); frBagRefresh(); frFriendRefresh();
    var farmSh = $('farm-sheet'); if (farmSh && farmSh.open) renderFarm();
    var msg = r.birthday
      ? FS.nameOf(id) + ' 생일 축하 선물! · ' + (r.what || '선물') + ' · 사이 +' + r.added
      : FS.nameOf(id) + '에게 ' + (r.what || '선물') + (r.like ? ' · 아주 아끼는 것!' : (r.fish ? ' · 바다로 놓아줌' : '')) + ' · 사이 +' + r.added;
    toast(msg);
    friendSpeak(id, 'friend.gift', r.giftLine, r.event ? { event: r.event } : r.line, { expr: r.expr, like: r.like, fish: r.fish });
    frLetterToast(r.letters); frFavorToast(r.favor);
    return r;
  }
  /* 부탁의 답례 받기 */
  function frClaim() {
    if (!FS) return null;
    var r = FS.claim(S, frDay());
    if (!r.ok) return null;
    var u = userState(); u.shells += r.shells; save(); renderBagChip(); frBagRefresh(); frFriendRefresh();
    toast(r.name + '의 답례 · 조개 ' + r.shells + ' · 사이 +' + r.p);
    if (r.event) {
      toast(r.name + ' · 추억 장면: ' + r.event.title);
      friendSpeak(r.id, 'friend.event', r.event.bubbles, null, { exprs: r.event.exprs, evTitle: r.event.title });
    } else if (r.line) {
      friendSpeak(r.id, 'friend.seed', r.line, null, { expr: 'happy' });
    }
    frLetterToast(r.letters);
    return r;
  }
  /* 편지 읽기 — 처음 읽을 때만 '읽기' 일로 센다 */
  function frRead(id, key) {
    if (!FS) return null;
    var was = false;
    FS.lettersOf(S, id).forEach(function (x) { if (x.key === key) was = !!x.read; });
    var r = FS.read(S, id, key, frDay());
    if (!r) return null;
    save();
    if (!was) { var m = FS.mark(S, 'read', frDay()); if (m && m.favors) { frFavorToast(m.favors); } save(); }
    frFriendRefresh(); frBagRefresh();
    return r;
  }
  function frGiftKey(it) { return it.kind + ':' + (it.color || it.id || ''); }
  function frPips(stage) {
    var w = h('span', { class: 'friend-pips', 'aria-hidden': 'true' });
    for (var i = 0; i < FS.STAGES.length; i++) w.appendChild(h('i', { class: i <= stage ? 'on' : '' }));
    return w;
  }
  function frFace(id, cls, expr) {
    var wrap = h('span', { class: 'fr-avatar' + (cls ? ' ' + cls : ''), 'data-npc': id, 'aria-hidden': 'true' });
    var cv = h('canvas', { class: 'friend-face ico-px' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' });
    try { if (NPCR && typeof npcFace === 'function') npcFace(cv, NPCR.who(id)); } catch (e) { console.warn('[app] npcFace', e); }
    wrap.appendChild(cv);
    var src = window.UI3D && typeof window.UI3D.portraitUrl === 'function' ? window.UI3D.portraitUrl(id, expr || 'base') : '';
    if (src) wrap.appendChild(h('img', { class: 'friend-face-3d ico-3d' + (cls ? ' ' + cls : ''), src: src, alt: '', draggable: 'false' }));
    return wrap;
  }
  /* 이웃 한 줄 — 누르면 아래에 사이 · 알아낸 것 · 선물 · 추억 장면 · 편지 */
  function frRow(x) {
    var T = FS.TEXT, on = frOpen === x.id, isBday = npcIsBday(x.id), li = h('li', { class: 'friend-row' + (on ? ' on' : '') + (isBday ? ' is-bday' : '') });
    var faceExpr = isBday ? 'happy' : (x.stage >= 3 ? 'happy' : (x.gifted ? 'happy' : 'base'));
    var hasSvg = isCozyUi() && window.CAVE_UI && typeof CAVE_UI.svg === 'function';
    var statusIcons = hasSvg ? h('span', { class: 'fr-icons', 'aria-hidden': 'true' }, [
      CAVE_UI.svg('chat', 'fr-si' + (x.talked ? ' on' : ''), 14),
      CAVE_UI.svg('gift', 'fr-si' + (x.gifted ? ' on' : ''), 14),
      x.unread ? CAVE_UI.svg('mail', 'fr-si on mail', 14) : null,
      isBday ? CAVE_UI.svg('cake', 'fr-si on bday', 14) : null
    ]) : null;
    var head = h('button', { type: 'button', class: 'friend-head pressable', 'aria-expanded': on ? 'true' : 'false', 'aria-controls': 'fr-d-' + x.id }, [
      frFace(x.id, 'sm', faceExpr),
      h('span', { class: 'friend-id' }, [
        h('span', { class: 'friend-name' }, [
          h('span', { text: x.name }),
          isBday ? h('span', { class: 'fr-bday-tag', text: '오늘 생일' }) : null,
          x.unread ? h('span', { class: 'friend-new', text: ' · ' + T.letterNew }) : null
        ]),
        h('span', { class: 'friend-stage', text: x.stageName })
      ]),
      statusIcons,
      frPips(x.stage)
    ]);
    head.addEventListener('click', function () { frOpen = on ? null : x.id; frGift = null; frLetter = null; renderFriend(); var b = document.querySelector('.friend-head[aria-expanded="true"]') || $('friend-sheet').querySelector('.dlg-top'); if (b && b.focus) b.focus(); });
    li.appendChild(head);
    if (!on) return li;
    var d = h('div', { class: 'friend-detail', id: 'fr-d-' + x.id });
    if (isBday) d.appendChild(h('p', { class: 'fr-bday-note', text: '오늘은 ' + x.name + '의 생일이야! 선물을 건네면 호감도가 +2 더 올라.' }));
    var maxP = FS.STAGES[FS.STAGES.length - 1].at || 30;
    var pct = Math.max(4, Math.min(100, Math.round((x.p / maxP) * 100)));
    d.appendChild(h('div', { class: 'fr-meter', 'aria-hidden': 'true' }, [
      h('span', { class: 'fr-meter-bar', style: 'width:' + pct + '%' })
    ]));
    d.appendChild(h('p', { class: 'set-note fr-line', text: T.points(x.p, x.nextAt == null ? null : x.left) }));
    if (hasSvg) {
      d.appendChild(h('div', { class: 'fr-today-chips' }, [
        h('span', { class: 'fr-tchip' + (x.talked ? ' on' : '') }, [CAVE_UI.svg('chat', 'fr-ci', 13), h('span', { text: x.talked ? '대화 완료' : '대화 전' })]),
        h('span', { class: 'fr-tchip' + (x.gifted ? ' on' : '') }, [CAVE_UI.svg('gift', 'fr-ci', 13), h('span', { text: x.gifted ? '선물 완료' : '선물 전' })])
      ]));
    } else {
      d.appendChild(h('p', { class: 'set-note fr-today', text: (x.talked ? T.talked : T.talkNone) + ' · ' + (x.gifted ? T.giftDone : T.giftNone) }));
    }
    if (x.tasteHint) d.appendChild(h('p', { class: 'fr-hint', text: '아끼는 편 · ' + x.tasteHint }));
    /* 알아낸 것 (취향 기록) */
    d.appendChild(h('h4', { text: T.knownHead }));
    var known = Array.isArray(x.known) ? x.known : [];
    if (!known.length) d.appendChild(h('p', { class: 'set-note', text: T.knownNone }));
    else {
      var krow = h('div', { class: 'fr-known' });
      known.forEach(function (k) {
        var tagTxt = k.name + (k.like ? ' · 아낌' : (k.fish ? ' · 놓아줌' : ''));
        krow.appendChild(h('span', { class: 'fr-ktag' + (k.like ? ' fav' : (k.fish ? ' fish' : '')), text: tagTxt }));
      });
      d.appendChild(krow);
    }
    /* 선물 */
    d.appendChild(h('h4', { text: T.giftHead }));
    var list = FS.giftList(S, x.id, frInv());
    if (!list.length) d.appendChild(h('p', { class: 'set-note', text: T.giftNoneHave }));
    else {
      var grid = h('div', { class: 'fr-gifts', role: 'group', 'aria-label': x.name + ' ' + T.giftHead });
      list.forEach(function (it) {
        var sel = frGift && frGift.id === x.id && frGift.key === frGiftKey(it);
        var lbl = it.label + (it.knownLike ? ' · 아낌' : (it.fish ? ' · 관찰' : ''));
        var b = h('button', { type: 'button', class: 'fchip fr-gift pressable' + (sel ? ' on' : '') + (it.knownLike ? ' fav' : ''), 'aria-pressed': sel ? 'true' : 'false', text: lbl });
        b.addEventListener('click', function () { frGift = sel ? null : { id: x.id, key: frGiftKey(it), item: it }; renderFriend(); var nb = document.querySelector('.fr-gift[aria-pressed="true"]') || $('fr-d-' + x.id).querySelector('h4'); if (nb && nb.focus) { nb.setAttribute('tabindex', '-1'); nb.focus(); } });
        grid.appendChild(b);
      });
      d.appendChild(grid);
    }
    if (frGift && frGift.id === x.id) {
      var it = frGift.item, what = it.kind === 'souvenir' ? it.label.replace(' 보여 주기', '') : it.label;
      var yes = h('button', { type: 'button', class: 'btn sm pressable fr-yes', text: T.giftYes }), no = h('button', { type: 'button', class: 'btn sm pressable fr-no', text: T.giftNo });
      yes.addEventListener('click', function () { var g = frGift; frGift = null; frGive(g.id, g.item.kind, g.item); renderFriend(); });
      no.addEventListener('click', function () { frGift = null; renderFriend(); });
      d.appendChild(h('div', { class: 'fr-ask', role: 'group', 'aria-label': T.giftAsk(x.name, what) }, [h('p', { class: 'fr-ask-line', text: T.giftAsk(x.name, what) }), h('div', { class: 'btn-row' }, [no, yes])]));
    }
    /* 추억 장면 (호감도 단계 이벤트 다시 보기) */
    var evs = Array.isArray(x.events) ? x.events : [];
    if (evs.length) {
      d.appendChild(h('h4', { text: T.eventsHead }));
      var evWrap = h('div', { class: 'fr-events' });
      evs.forEach(function (ev) {
        var eb = h('button', { type: 'button', class: 'fchip fr-event pressable' }, [
          h('span', { class: 'fr-ev-st', text: ev.stageName }),
          h('span', { class: 'fr-ev-ti', text: ev.title }),
          h('span', { class: 'fr-ev-go', text: T.eventReplay })
        ]);
        eb.addEventListener('click', function () {
          var sh = $('friend-sheet'); if (sh && sh.open) sh.close();
          friendSpeak(x.id, 'friend.event', ev.bubbles, null, { exprs: ev.exprs, evTitle: ev.title });
        });
        evWrap.appendChild(eb);
      });
      d.appendChild(evWrap);
    }
    /* 편지함 */
    d.appendChild(h('h4', { text: T.lettersHead }));
    var ls = FS.lettersOf(S, x.id);
    if (!ls.length) d.appendChild(h('p', { class: 'set-note', text: T.letterNone }));
    ls.forEach(function (L) {
      var openL = frLetter && frLetter.id === x.id && frLetter.key === L.key;
      var b = h('button', { type: 'button', class: 'fchip fr-letter pressable' + (openL ? ' on' : ''), 'aria-expanded': openL ? 'true' : 'false' }, [
        h('span', { text: (L.read ? '' : '새 ') + (L.n === 1 ? '첫 편지' : '둘째 편지') }),
        h('span', { class: 'fr-letter-day', text: ' · ' + fmtDate(L.day) })
      ]);
      b.addEventListener('click', function () { frLetter = openL ? null : { id: x.id, key: L.key }; if (!openL && !L.read) frRead(x.id, L.key); else renderFriend(); });
      d.appendChild(b);
      if (openL) {
        var box = h('div', { class: 'fr-letter-body' });
        L.lines.forEach(function (s) { box.appendChild(h('p', { text: s })); });
        d.appendChild(box);
      }
    });
    li.appendChild(d);
    return li;
  }
  function renderFriend() {
    var body = $('friend-body'); if (!body || !FS) return;
    var T = FS.TEXT, today = frDay(), frag = document.createDocumentFragment();
    var fav = FS.fav(S, today, frCan());
    if (fav) {
      frag.appendChild(h('h3', { id: 'fr-fav-h', text: T.favHead }));
      var row = h('div', { class: 'friend-fav' }, [frFace(fav.id, 'lg', fav.done ? 'happy' : 'base')]);
      var info = h('div', { class: 'friend-fav-txt' });
      info.appendChild(h('p', { class: 'friend-fav-name', text: fav.name }));
      info.appendChild(h('p', { class: 'friend-fav-line', text: fav.line.join(' ') }));
      if (fav.paid) { info.appendChild(h('p', { class: 'set-note', text: T.favDone })); info.appendChild(h('p', { class: 'set-note', text: '조개 ' + fav.reward + ' 받았어' })); }
      else if (fav.done) info.appendChild(h('p', { class: 'set-note', text: T.favDone }));
      else info.appendChild(h('p', { class: 'set-note' }, [h('span', { class: 'fr-nobr', text: fav.have + '/' + fav.need }), h('span', { text: ' · ' }), h('span', { class: 'fr-nobr', text: '조개 ' + fav.reward }), h('span', { text: ' · 사이 +' + fav.p })]));
      row.appendChild(info);
      frag.appendChild(row);
      if (fav.done && !fav.paid) {
        var cb = h('button', { type: 'button', class: 'btn wide pressable fr-claim', id: 'fr-claim' }, [h('span', { text: T.favClaim + ' · ' }), shellAmt(fav.reward)]);
        cb.setAttribute('aria-label', fav.name + ' 부탁 들어줌 · ' + T.favReward(fav.reward));
        cb.addEventListener('click', function () { frClaim(); });
        frag.appendChild(cb);
      }
    }
    var headBar = h('div', { class: 'fr-head-bar' }, [h('h3', { id: 'fr-list-h', text: T.head })]);
    if (FV && typeof FV.calendarFor === 'function') {
      var calJump = h('button', { type: 'button', class: 'fchip pressable fr-cal-jump', id: 'fr-cal-open', text: '마을 달력 · 생일' });
      calJump.addEventListener('click', function () { openCal(); });
      headBar.appendChild(calJump);
    }
    frag.appendChild(headBar);
    frag.appendChild(h('p', { class: 'set-note friend-note', text: T.note + (fav ? '' : ' ' + T.favWhy) }));
    var list = h('ul', { class: 'friend-list', 'aria-labelledby': 'fr-list-h' });
    FS.view(S, today).forEach(function (x) { list.appendChild(frRow(x)); });
    frag.appendChild(list);
    body.textContent = ''; body.appendChild(frag);
  }
  function openFriend(focusId) {
    if (!FS || !S.octopus.name) return false;
    var sh = $('friend-sheet'); if (!sh) return false;
    npcEnd(false);
    [$('bag-sheet'), $('cave-sheet')].forEach(function (d) { if (d && d.open) d.close(); });   /* 창을 겹치지 않게 (포커스 · 팝오버) */
    frOpen = (typeof focusId === 'string' && FS.IDS.indexOf(focusId) >= 0) ? focusId : null;
    frGift = null; frLetter = null;
    renderFriend(); showDialog(sh);
    if (frOpen) {
      var onRow = sh.querySelector('.friend-row.on');
      if (onRow && onRow.scrollIntoView) onRow.scrollIntoView({ block: 'nearest' });
    }
    return true;
  }
  /* 살림 시트의 이웃 칸 (요약 + [이웃 수첩]) */
  function friendSection(frag) {
    if (!FS || !S.octopus.name) return;
    var T = FS.TEXT, sum = FS.summary(S), fav = frFav(), bits = [];
    frag.appendChild(h('h3', { id: 'bag-friend-h', text: T.head }));
    if (sum.deep) bits.push('아는 사이부터 ' + sum.deep + '명');
    if (sum.unread) bits.push(T.unread(sum.unread));
    frag.appendChild(h('p', { class: 'set-note', id: 'bag-friend-n', text: bits.length ? bits.join(' · ') : T.quiet }));
    if (fav && !fav.paid && fav.done) frag.appendChild(h('p', { class: 'set-note', id: 'bag-friend-fav' }, [h('span', { text: fav.name + '의 부탁을 들어줬어' }), h('br'), h('span', { text: T.favReward(fav.reward) })]));
    else if (fav && !fav.paid) frag.appendChild(h('p', { class: 'set-note', id: 'bag-friend-fav', text: T.favHead + ' · ' + fav.name + ' · ' + fav.have + '/' + fav.need }));
    var b = h('button', { type: 'button', class: 'btn wide pressable', id: 'friend-open', text: T.open });
    b.addEventListener('click', function () { openFriend(); });
    frag.appendChild(b);
  }
  function friendInit() {
    if (!FS) return;
    var sh = $('friend-sheet'); if (!sh) return;
    var cl = $('friend-close'); if (cl) cl.addEventListener('click', function () { sh.close(); });
    sh.addEventListener('click', function (e) { if (clickedOutside(e.currentTarget, e)) e.currentTarget.close(); });
    sh.addEventListener('close', function () { frOpen = null; frGift = null; frLetter = null; });
    if (S.octopus.name) FS.fav(S, frDay(), frCan());   /* 오늘의 부탁을 부팅 때 정해 둔다 (그 뒤의 일이 그 부탁으로 세어지게) */
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', friendInit); else friendInit();

  /* ───────────────────────── [Phase 4] 바닷가 해식동굴 탐험 (js/cave.js · js/cave-ui.js) ───────────────────────── */
  function travelToCave3D(tab) {
    if (!scene || typeof scene.enterRoom !== 'function') return;
    var walkAndPose = function (freshEnter) {
      var toForge = tab === 'forge';
      var wx = toForge ? -0.85 : -0.18, wz = toForge ? 0.45 : 0.52;
      var yaw = toForge ? Math.atan2(-0.80, 0) : Math.atan2(0.95 - wx, -0.95 - wz);
      if (freshEnter && typeof scene.debugPlayerAt === 'function') {
        scene.debugPlayerAt(wx, wz);
        if (typeof scene.debugPlayerYaw === 'function') scene.debugPlayerYaw(yaw * 180 / Math.PI);
      } else if (typeof scene.playerWalkTo === 'function') {
        scene.playerWalkTo(wx, wz, yaw);
      }
      if (typeof scene.roomFocus === 'function') scene.roomFocus(toForge ? -1.05 : 0.12, toForge ? 0.15 : -0.25, 0.45);
      if (window.CAVE_UI && typeof CAVE_UI.render === 'function' && $('cave-sheet') && $('cave-sheet').open) {
        CAVE_UI.render();
      }
      if (window.CAVE_UI && typeof CAVE_UI.renderHud === 'function') {
        CAVE_UI.renderHud();
      }
      if (typeof scene.setPlayerAction === 'function') {
        if (toForge) scene.setPlayerAction(null);
        else scene.setPlayerAction('sword_idle', { face: yaw });
      }
    };
    if (scene.inRoom && scene.inRoom() === 'cave') {
      walkAndPose(false);
      return;
    }
    var enterNow = function () {
      if (scene.place && scene.place() !== 'yard' && scene.goRoom) scene.goRoom('yard', { instant: true });
      if (typeof scene.debugPlayerAt === 'function') {
        var x = (52.2 - 9.8) * Math.SQRT1_2, z = (52.2 + 9.8) * Math.SQRT1_2;
        scene.debugPlayerAt(x, z, Math.PI / 4);
      }
      Promise.resolve(scene.enterRoom('cave')).then(function () { walkAndPose(true); });
    };
    if (scene.inRoom && scene.inRoom() && scene.leaveRoom) {
      Promise.resolve(scene.leaveRoom()).then(enterNow);
    } else {
      enterNow();
    }
  }
  function openCave(tab) {
    if (!window.CAVE || !window.CAVE_UI || !S.octopus.name) return false;
    var sh = $('cave-sheet'); if (!sh) return false;
    var wantTab = tab || 'play';
    npcEnd(false);
    if (typeof closeKnapsack === 'function') closeKnapsack(false);
    if (typeof closeGatherHud === 'function') closeGatherHud();
    if (typeof closeFarmHud === 'function') closeFarmHud();
    [$('bag-sheet'), $('friend-sheet'), $('gather-sheet'), $('farm-sheet'), $('cal-sheet')].forEach(function (d) { if (d && d.open) d.close(); });
    var caveCbs = {
      getState: function () { return S; },
      onSave: function () { save(); renderBagChip(); syncKnapsack(); },
      onToast: toast,
      onOpenDrawer: function () { if (!sh.open) showDialog(sh); },
      onCloseDrawer: function () { if (sh.open) sh.close(); },
      onExit: function () { goOutside(); }
    };
    /* 실시간 광산 (3D): 층을 먼저 만들고 (방 문 = 그 층 입구 사다리) 걸어 들어간다 */
    if (sceneMode === '3d' && scene && typeof CAVE_UI.canMine === 'function' && CAVE_UI.canMine()) {
      if (CAVE_UI.mining && CAVE_UI.mining()) {
        if (wantTab !== 'play' && CAVE_UI.openTab) CAVE_UI.openTab(wantTab);
        return true;
      }
      if (wantTab !== 'play') {   /* 공방 · 도감만 보려면 시트로 */
        CAVE_UI.open(Object.assign({ tab: wantTab, inWorld: false }, caveCbs));
        if (!sh.open) showDialog(sh);
        return true;
      }
      if (sh.open) sh.close();
      var goMine = function () {
        if (!CAVE_UI.openMine(caveCbs)) return;
        if (scene.inRoom && scene.inRoom() === 'cave') return;
        if (scene.place && scene.place() !== 'yard' && scene.goRoom) scene.goRoom('yard', { instant: true });
        if (typeof scene.debugPlayerAt === 'function') {
          var mx = (52.2 - 9.8) * Math.SQRT1_2, mz = (52.2 + 9.8) * Math.SQRT1_2;
          scene.debugPlayerAt(mx, mz, Math.PI / 4);
        }
        scene.enterRoom('cave');
      };
      if (scene.inRoom && scene.inRoom() && scene.inRoom() !== 'cave' && scene.leaveRoom) Promise.resolve(scene.leaveRoom()).then(goMine);
      else goMine();
      return true;
    }
    travelToCave3D(wantTab);
    var inWorld = sceneMode === '3d' && !!scene && typeof scene.setCaveScene === 'function';
    CAVE_UI.open({
      getState: function () { return S; },
      onSave: function () { save(); renderBagChip(); syncKnapsack(); },
      onToast: toast,
      onOpenDrawer: function () { if (!sh.open) showDialog(sh); },
      onCloseDrawer: function () { if (sh.open) sh.close(); },
      onExit: function () { goOutside(); },
      tab: wantTab,
      inWorld: inWorld
    });
    if (!inWorld || wantTab !== 'play') {
      if (!sh.open) showDialog(sh);
    } else if (sh.open) {
      sh.close();
    }
    return true;
  }
  function caveInit() {
    var ca = $('btn-cave-arch'); if (ca) ca.addEventListener('click', function () { openCave('play'); });
    var cf = $('btn-cave-forge'); if (cf) cf.addEventListener('click', function () { openCave('forge'); });
    var ci = $('btn-cave-interact'); if (ci) ci.addEventListener('click', function () { openCave('play'); });
    var ss = $('btn-sunday-stall'); if (ss) ss.addEventListener('click', openCal);
    var sc = $('story-cal-open'); if (sc) sc.addEventListener('click', function () { var st = $('story-sheet'); if (st && st.open) st.close(); openCal(); });
    var sh = $('cave-sheet'); if (!sh) return;
    var cl = $('cave-close'); if (cl) cl.addEventListener('click', function () { sh.close(); });
    sh.addEventListener('click', function (e) { if (clickedOutside(e.currentTarget, e)) e.currentTarget.close(); });
    sh.addEventListener('close', function () { if (window.CAVE_UI) CAVE_UI.close(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', caveInit); else caveInit();

  /* ───────────────────────── [12-G] 동숲식 2단계 채집 v1 (12-14 · js/gathering.js) ─────────────────────────
     · 무엇: 마을 세 자리에서 하는 놀이 — 부두 낚시 · 숲길 곤충 채집 · 광장 열매 따기. 하루에 몇 번씩 (낚시 3 · 곤충 3 · 열매 2).
       무엇이 걸릴지는 날짜로 정해진다 (js/gathering.js — 난수 없음 · 철과 때로 나오는 것이 다르다). 입질 때 [잡기]를 누르면 잡고, 놓치면 놓친다 (잡은 것으로 치지 않는다).
     · 처음 잡은 것은 도감에 적고 조개 2 (한 번만). 그 뒤에 잡은 것은 이웃에게 선물할 수 있다 (이웃 수첩의 선물 칸 — friendship 의 'catch').
     · 잡으면 오늘 장부에 'catch' 가 적힌다 (모아의 부탁 '잡은 것 하나, 하나' 가 이것을 센다).
     · 저장: S.user.gather — 채우는 것은 js/gathering.js, 이 칸은 그리고 부르기만 한다.
     · 그림: 부두 · 숲길 · 광장의 보이는 것 (js/scene3d.js vilGatherParts) 을 누른다. 살림 시트에도 남은 횟수 · 도감 칸. */
  var gAct = 'fish', gStep = 'main', gRes = null, gTimer = 0, gHoldWin = 0;
  var gAutoFrom = null, gPrevZoom = null;
  var GATHER_3D_SPOT = {
    fish: [64.35, 7.0, Math.PI / 4],
    bug: [9.3, -1.9, -2.02],
    fruit: [40.2, -5.8, -2.18],
    wood: [12.0, -2.5, -1.75]
  };
  function useGatherHud() {
    return sceneMode === '3d' && !!scene && !gFast && gStep !== 'codex';
  }
  function travelToGather3D(act) {
    if (!scene || gFast) return;
    var goSpot = function () {
      if (scene.place && scene.place() !== 'yard' && scene.goRoom) scene.goRoom('yard', { instant: true });
      var pt = GATHER_3D_SPOT[act] || GATHER_3D_SPOT.fish;
      var x = (pt[0] + pt[1]) * Math.SQRT1_2, z = (pt[0] - pt[1]) * Math.SQRT1_2;
      if (gPrevZoom == null && scene.pan) {
        var pInfo = scene.pan();
        if (pInfo && typeof pInfo.k === 'number') gPrevZoom = pInfo.k;
      }
      if (scene.debugPlayerAt) scene.debugPlayerAt(x, z);
      if (scene.debugPlayerYaw) scene.debugPlayerYaw(pt[2] * 180 / Math.PI);
      if (scene.wideFocus) scene.wideFocus();
      if (scene.zoomStep) scene.zoomStep(3);
      var fx = x + (act === 'fish' ? 1.05 : 0.25), fz = z + (act === 'fish' ? 1.05 : 0.25);
      if (scene.roomFocus) scene.roomFocus(fx, fz, 0.35);
      gSyncScene();
    };
    if (scene.inRoom && scene.inRoom() && scene.leaveRoom) {
      Promise.resolve(scene.leaveRoom()).then(goSpot);
    } else {
      goSpot();
    }
  }
  var gBarRaf = 0, gBarPos = 14, gBarDir = 1, gBarAt = 0, gBarSweet = [32, 68];
  var gFishRaf = 0, gFishAt = 0, gFishHolding = false, gFishCharging = false, gChargeRaf = 0, gChargeAt = 0;
  var gFishPower = 0.72, gFishBarY = 26, gFishBarV = 0, gFishBarH = 34, gFishY = 48, gFishTarget = 64, gFishSwitchT = 0.7, gFishProg = 34, gFishHitT = 0, gFishAllT = 0;
  function gatherHold(ms) { gHoldWin = Math.max(0, ms | 0); return gHoldWin; }   /* 시험 · 도구: 다음 한 번의 입질 창을 길게 (그림을 찍는 사이에 지나지 않게) */
  var gFast = /[?&]gather=fast(?:&|$)/.test(String((typeof location !== 'undefined' && location.search) || ''));   /* 시험 · 느린 기계: 기다림을 줄인다 */
  function gDay() { return todayKey(); }
  function gSeason() { try { if (scene && typeof scene.season === 'function') { var s = scene.season(); if (s) return s; } } catch (e) { console.warn('[app] season', e); } return GA ? GA.seasonOfMonth(new Date().getMonth() + 1) : 'winter'; }
  function gFastOn() { return gFast || reduced(); }
  var gStageRaf = 0, gStepAt = 0, gDialogOpen = false;
  var G_HAIR_HEX = { blonde: '#e6ae42', brown: '#7a4b32', ink: '#1e2030', silver: '#cfcac2', pink: '#e89bb4', lime: '#98c456', scarlet: '#c84840', tangerine: '#e47a38', sky: '#5ca4dc', violet: '#8c60b8', pine: '#366e4c', plum: '#7a3c68' };
  var G_SKIN_HEX = { peach: '#ffd096', fair: '#ffe2c2', tan: '#e2a874', deep: '#b67a4e', rose: '#f7c5b4' };
  var G_OUTFIT_HEX = { octee: '#f1ede2', dress: '#26385a', knit: '#c04040', hoodie: '#7d8896', overall: '#4a78b0', raincoat: '#e89030', hanbok: '#d8425a', uniform: '#243456', varsity: '#b8322e', flannel: '#b4423a', shirt: '#8fb8de', jersey: '#3f9a6c', sailor: '#f1ede2', fisher: '#ece4d0', windbreak: '#e8b23a', cardigan: '#d684b0', suit: '#343a48' };
  function gPlColors() {
    var pl = (S && S.settings && S.settings.player) || {};
    var u = userState();
    var outId = pl.outfit || 'octee';
    var dyed = u && u.dyed && u.dyed.outfit && u.dyed.outfit[outId];
    return {
      hair: G_HAIR_HEX[pl.hairColor] || '#7a4b32',
      skin: G_SKIN_HEX[pl.skin] || '#ffd096',
      outfit: dyed || G_OUTFIT_HEX[outId] || '#f1ede2'
    };
  }
  function gSyncScene() {
    try {
      if (!scene || gFast) return;
      if (!gDialogOpen || gStep === 'codex') {
        if (typeof scene.setFishing === 'function') scene.setFishing(null);
        if (typeof scene.setPlayerAction === 'function') scene.setPlayerAction(null);
        return;
      }
      if (gAct === 'fish') {
        if (typeof scene.setPlayerAction === 'function') scene.setPlayerAction(null);
        if (typeof scene.setFishing === 'function') {
          if (gFishCharging && gStep === 'main') scene.setFishing('charge');
          else if (gStep === 'cast') scene.setFishing('cast');
          else if (gStep === 'bite') scene.setFishing('bite');
          else if (gStep === 'result') scene.setFishing(gRes && gRes.ok ? 'catch' : 'miss');
          else scene.setFishing('ready');
        }
        if (typeof scene.setFishingLive === 'function') {
          scene.setFishingLive({ power: gFishPower, progress: gFishProg / 100, reeling: gFishHolding });
        }
      } else {
        if (typeof scene.setFishing === 'function') scene.setFishing(null);
        if (typeof scene.setPlayerAction === 'function') {
          var pt = GATHER_3D_SPOT[gAct];
          var mode = gStep === 'cast' ? 'wait' : (gStep === 'bite' ? 'bite' : (gStep === 'result' ? (gAct === 'bug' ? 'pull' : (gAct === 'fruit' ? 'shake' : 'chop')) : 'wait'));
          if (gStep === 'result' && !(gRes && gRes.ok)) scene.setPlayerAction(null);
          else scene.setPlayerAction(gAct + '_' + mode, pt ? { face: pt[2] } : undefined);
        }
      }
    } catch (e) {}
  }
  function gStageStop() { if (gStageRaf) { cancelAnimationFrame(gStageRaf); gStageRaf = 0; } }
  function gDrawChibi(g, cx, gy, cols, tilt, hopY, armL, armR) {
    g.save();
    g.fillStyle = 'rgba(28, 32, 46, 0.22)';
    g.beginPath(); g.ellipse(cx, gy + 1, 10, 3, 0, 0, Math.PI * 2); g.fill();
    g.translate(cx, gy + (hopY || 0));
    g.rotate(tilt || 0);
    /* legs */
    g.fillStyle = '#334668';
    g.fillRect(-5, -8, 4, 8); g.fillRect(1, -8, 4, 8);
    g.fillStyle = '#1f2330';
    g.fillRect(-6, -3, 5, 3); g.fillRect(1, -3, 6, 3);
    /* torso */
    g.fillStyle = cols.outfit;
    g.beginPath(); g.roundRect(-7, -20, 14, 13, 3); g.fill();
    g.strokeStyle = '#241812'; g.lineWidth = 1.2; g.stroke();
    /* left arm (back) */
    g.save(); g.translate(-7, -18); g.rotate(armL || 0.25);
    g.fillStyle = cols.outfit; g.fillRect(-2, 0, 4, 7);
    g.fillStyle = cols.skin; g.beginPath(); g.arc(0, 8, 2.3, 0, Math.PI * 2); g.fill();
    g.restore();
    /* head + hair */
    g.fillStyle = cols.skin;
    g.beginPath(); g.arc(0, -28, 9.5, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#241812'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = cols.hair;
    g.beginPath(); g.arc(0, -29.5, 10.2, Math.PI * 0.92, Math.PI * 2.08); g.lineTo(7, -25); g.lineTo(2, -28); g.lineTo(-2, -25); g.lineTo(-8, -28); g.closePath(); g.fill();
    g.beginPath(); g.arc(-8.5, -26, 3.2, 0, Math.PI * 2); g.fill();
    /* eye & blush */
    g.fillStyle = '#1f1b24';
    g.fillRect(3, -29, 2, 2.4);
    g.fillStyle = 'rgba(232, 120, 128, 0.55)';
    g.fillRect(1, -25.5, 3, 1.5);
    /* right arm (holding rod/tool) */
    g.save(); g.translate(6, -18); g.rotate(armR || -0.7);
    g.fillStyle = cols.outfit; g.fillRect(-2, 0, 4, 7);
    g.fillStyle = cols.skin; g.beginPath(); g.arc(0, 8, 2.3, 0, Math.PI * 2); g.fill();
    g.restore();
    g.restore();
  }
  function gStageDraw(now) {
    var cv = $('gather-cv');
    if (!cv || !gDialogOpen || gStep === 'codex') { gStageRaf = 0; return; }
    var g = cv.getContext && cv.getContext('2d');
    if (!g) return;
    var W = cv.width, H = cv.height, t = now / 1000, dt = Math.max(0, (now - (gStepAt || now)) / 1000);
    var cols = gPlColors();
    g.clearRect(0, 0, W, H);
    if (gAct === 'fish') {
      var sky = g.createLinearGradient(0, 0, 0, 62);
      sky.addColorStop(0, '#cfe8f6'); sky.addColorStop(1, '#eaf6fb');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      /* clouds */
      g.fillStyle = 'rgba(255, 255, 255, 0.85)';
      [0, 1].forEach(function (i) {
        var cx = ((i * 155 + 60 + t * 6) % (W + 60)) - 30, cy = 16 + i * 11;
        g.beginPath(); g.arc(cx, cy, 9, 0, Math.PI * 2); g.arc(cx + 9, cy + 1, 7, 0, Math.PI * 2); g.arc(cx - 9, cy + 2, 6, 0, Math.PI * 2); g.fill();
      });
      /* sea */
      var sea = g.createLinearGradient(0, 56, 0, H);
      sea.addColorStop(0, '#5ea4cf'); sea.addColorStop(1, '#3b739c');
      g.fillStyle = sea; g.fillRect(68, 58, W - 68, H - 58);
      g.strokeStyle = 'rgba(255, 255, 255, 0.55)'; g.lineWidth = 1.4;
      for (var w = 0; w < 5; w++) {
        var wx = 104 + w * 46 + Math.sin(t * 2 + w) * 6, wy = 68 + (w % 2) * 10;
        g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + 9, wy - 3, wx + 18, wy); g.stroke();
      }
      /* pier */
      g.fillStyle = '#6c4226';
      g.fillRect(18, 58, 7, H - 58); g.fillRect(68, 58, 7, H - 58);
      g.fillStyle = '#9c6844'; g.fillRect(0, 52, 86, 8);
      g.fillStyle = '#c48f62'; g.fillRect(0, 52, 86, 3);
      g.strokeStyle = '#3b2416'; g.lineWidth = 1.2; g.strokeRect(-1, 52, 87, 8);
      /* motion variables */
      var tilt = 0, hopY = 0, armR = -0.78, armL = 0.25;
      var bx = 94, by = 44, tipX = 94, tipY = 26, ctrlX = 78, ctrlY = 22, showSplash = 0, showAlert = false, showFish = null;
      if (gStep === 'main') {
        armR = -0.82 - Math.sin(t * 2.2) * 0.04;
        var hpx = 50 + 6, hpy = 52 - 18;
        tipX = hpx + Math.cos(armR + 0.15) * 38; tipY = hpy - Math.sin(-armR - 0.15) * 28;
        ctrlX = (hpx + tipX) / 2; ctrlY = (hpy + tipY) / 2 - 4;
        bx = tipX; by = tipY + 14 + Math.sin(t * 2.5) * 1.5;
      } else if (gStep === 'cast') {
        if (dt < 0.18) {
          var p0 = dt / 0.18;
          tilt = -0.26 * p0; armR = -0.82 - 1.55 * p0; armL = -0.2 * p0;
          tipX = 48 - p0 * 24; tipY = 28 - p0 * 14; ctrlX = 52; ctrlY = 24;
          bx = tipX - 4; by = tipY + 11;
        } else if (dt < 0.40) {
          var p1 = (dt - 0.18) / 0.22, e1 = 1 - Math.pow(1 - p1, 2);
          tilt = -0.26 + 0.50 * e1; armR = -2.37 + 1.55 * e1; armL = -0.2 + 0.45 * e1;
          tipX = 24 + e1 * 72; tipY = 14 + e1 * 18; ctrlX = (54 + tipX) / 2; ctrlY = Math.min(20, tipY - 6);
          bx = 78 + e1 * 150; by = 22 + e1 * 42 - Math.sin(e1 * Math.PI) * 24;
          /* white cast arc streak */
          g.strokeStyle = 'rgba(255, 255, 255, 0.72)'; g.lineWidth = 2;
          g.beginPath(); g.arc(54, 34, 34, -Math.PI * 0.85, -Math.PI * 0.15); g.stroke();
        } else {
          tilt = 0.08; armR = -0.92 - Math.sin(t * 2.5) * 0.03;
          tipX = 96; tipY = 30 + Math.sin(t * 2.5) * 1.2; ctrlX = 76; ctrlY = 24;
          bx = 228; by = 64 + Math.sin(t * 4) * 2.4;
          if (dt < 0.82) showSplash = (dt - 0.40) / 0.42;
          /* approaching fish shadow under waves */
          var swim = Math.min(1, (dt - 0.35) / 0.75);
          showFish = { x: 290 - swim * 48, y: 76 + Math.sin(t * 3) * 1.5, silhouette: true };
        }
      } else if (gStep === 'bite') {
        var vib = Math.sin(t * 26);
        tilt = -0.24 + vib * 0.04; hopY = -1; armR = -1.45 + Math.sin(t * 22) * 0.15; armL = -0.95;
        tipX = 112 + vib * 3; tipY = 44 + Math.sin(t * 20) * 3;
        ctrlX = 82; ctrlY = 12;
        bx = 228 + vib * 2.5; by = 72 + Math.abs(Math.sin(t * 18)) * 4;
        showSplash = ((t * 2.4) % 1);
        showAlert = true;
        showFish = { x: 228, y: 78 + vib * 1.2, silhouette: true };
      } else if (gStep === 'result') {
        if (gRes && gRes.ok) {
          var rk = Math.min(1, dt * 2.2);
          hopY = -Math.sin(Math.min(1, dt * 2.5) * Math.PI) * 9;
          tilt = -0.18; armR = -1.85; armL = -1.55;
          tipX = 78; tipY = 14; ctrlX = 64; ctrlY = 16;
          bx = 228 * (1 - rk) + 114 * rk;
          by = 66 * (1 - rk) + 28 * rk - Math.sin(rk * Math.PI) * 26;
          showFish = { x: bx, y: by + 4, silhouette: false };
          /* celebratory sparkles */
          for (var sp = 0; sp < 4; sp++) {
            var sx = bx + Math.cos(t * 5 + sp * 1.6) * 14, sy = by + Math.sin(t * 5 + sp * 1.6) * 10;
            g.fillStyle = sp % 2 ? '#fff4b8' : '#73bed3';
            g.fillRect(sx - 1.5, sy - 1.5, 3, 3);
          }
        } else {
          tilt = 0.16; armR = -0.58;
          tipX = 92; tipY = 38; ctrlX = 74; ctrlY = 32;
          bx = 96; by = 52;
          var away = Math.min(1, dt * 1.8);
          showFish = { x: 240 + away * 95, y: 78, silhouette: true };
        }
      }
      gDrawChibi(g, 48, 52, cols, tilt, hopY, armL, armR);
      /* rod curved from hand to tip */
      var handX = 48 + Math.cos(tilt) * 7 + Math.sin(tilt) * 10, handY = 52 + (hopY || 0) - 10;
      g.strokeStyle = '#7c4e2d'; g.lineWidth = 2.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(handX, handY); g.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY); g.stroke();
      /* fishing line */
      g.strokeStyle = 'rgba(255, 252, 244, 0.85)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(tipX, tipY); g.lineTo(bx, by); g.stroke();
      /* underwater / caught fish */
      if (showFish) {
        g.save(); g.translate(showFish.x, showFish.y);
        g.fillStyle = showFish.silhouette ? 'rgba(24, 46, 70, 0.65)' : '#5ba4d6';
        g.beginPath(); g.ellipse(0, 0, 10, 5.5, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.moveTo(8, 0); g.lineTo(15, -5); g.lineTo(15, 5); g.closePath(); g.fill();
        if (!showFish.silhouette) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-5, -1, 1.5, 0, Math.PI * 2); g.fill(); }
        g.restore();
      }
      /* bobber (hidden once caught fish arcs up) */
      if (!(gStep === 'result' && gRes && gRes.ok)) {
        g.fillStyle = '#d44238';
        g.beginPath(); g.arc(bx, by, 4, Math.PI, 0); g.fill();
        g.fillStyle = '#fbf6ea';
        g.beginPath(); g.arc(bx, by, 4, 0, Math.PI); g.fill();
        g.strokeStyle = '#2c1d18'; g.lineWidth = 1;
        g.beginPath(); g.arc(bx, by, 4, 0, Math.PI * 2); g.stroke();
      }
      /* splash ripples & droplets */
      if (showSplash > 0) {
        g.strokeStyle = 'rgba(255, 255, 255, ' + (1 - showSplash * 0.7).toFixed(2) + ')'; g.lineWidth = 1.4;
        g.beginPath(); g.ellipse(228, 66, 7 + showSplash * 18, 2.5 + showSplash * 5, 0, 0, Math.PI * 2); g.stroke();
        g.fillStyle = '#e6f6ff';
        for (var dr = -2; dr <= 2; dr++) {
          if (dr === 0) continue;
          var dx = 228 + dr * (4 + showSplash * 8), dy = 63 - Math.sin(showSplash * Math.PI) * (10 + Math.abs(dr) * 3);
          g.beginPath(); g.arc(dx, dy, 1.8, 0, Math.PI * 2); g.fill();
        }
      }
      if (showAlert) {
        g.fillStyle = '#d8453a';
        g.beginPath(); g.roundRect(218, 24, 20, 20, 6); g.fill();
        g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.stroke();
        g.fillStyle = '#ffffff';
        g.fillRect(226.8, 28, 2.6, 8);
        g.fillRect(226.8, 38, 2.6, 2.6);
      }
    } else if (gAct === 'bug') {
      g.fillStyle = '#dfefd2'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#90be6d'; g.fillRect(0, 56, W, H - 56);
      var sway = gStep === 'cast' ? Math.sin(t * 9) * 3 : (gStep === 'bite' ? Math.sin(t * 24) * 4 : Math.sin(t * 2) * 1.5);
      for (var fl = 0; fl < 5; fl++) {
        var fx = 160 + fl * 28, fy = 62 + (fl % 2) * 8;
        g.strokeStyle = '#538234'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(fx, fy + 16); g.lineTo(fx + sway * 0.5, fy); g.stroke();
        g.fillStyle = fl % 2 ? '#f4a2b8' : '#ffd166';
        g.beginPath(); g.arc(fx + sway * 0.5, fy, 4.5, 0, Math.PI * 2); g.fill();
      }
      var cX = gStep === 'cast' ? 70 + Math.min(1, dt) * 42 : (gStep === 'bite' || gStep === 'result' ? 118 : 66);
      var netAng = gStep === 'bite' ? -0.25 : (gStep === 'result' && gRes && gRes.ok ? 0.42 : -1.0);
      gDrawChibi(g, cX, 66, cols, gStep === 'cast' ? 0.14 : 0, gStep === 'result' && gRes && gRes.ok ? -5 : 0, 0.25, netAng);
      var nx = cX + 28, ny = gStep === 'result' && gRes && gRes.ok ? 46 : 30;
      g.strokeStyle = '#7c4e2d'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(cX + 6, 48); g.lineTo(nx, ny); g.stroke();
      g.strokeStyle = '#b88a58'; g.lineWidth = 2; g.beginPath(); g.ellipse(nx + 6, ny - 4, 8, 5, -0.3, 0, Math.PI * 2); g.stroke();
      var bfx = gStep === 'result' && gRes && gRes.ok ? nx + 6 : 210 + Math.sin(t * 3.5) * 16;
      var bfy = gStep === 'result' && gRes && gRes.ok ? ny - 4 : (gStep === 'result' ? 14 : 36 + Math.cos(t * 4.5) * 7);
      g.fillStyle = '#e8a93a';
      g.beginPath(); g.ellipse(bfx - 4, bfy, 4.5, 3, -0.4, 0, Math.PI * 2); g.ellipse(bfx + 4, bfy, 4.5, 3, 0.4, 0, Math.PI * 2); g.fill();
      if (gStep === 'bite') { g.fillStyle = '#d8453a'; g.fillRect(209, 14, 3, 9); g.fillRect(209, 25, 3, 3); }
    } else if (gAct === 'fruit') {
      g.fillStyle = '#f8ecd4'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#9cc069'; g.fillRect(0, 62, W, H - 62);
      var trSh = gStep === 'cast' ? Math.sin(t * 16) * 2.5 : (gStep === 'bite' ? Math.sin(t * 28) * 3.5 : 0);
      g.fillStyle = '#784c2e'; g.fillRect(202 + trSh * 0.4, 36, 18, 42);
      g.fillStyle = '#5a8f3d';
      g.beginPath(); g.arc(211 + trSh, 28, 28, 0, Math.PI * 2); g.arc(185 + trSh, 34, 18, 0, Math.PI * 2); g.arc(238 + trSh, 34, 18, 0, Math.PI * 2); g.fill();
      gDrawChibi(g, gStep === 'cast' || gStep === 'bite' ? 170 : 122, 68, cols, gStep === 'cast' ? 0.14 : 0, 0, 0.2, gStep === 'cast' || gStep === 'bite' ? -1.4 : -0.4);
      /* basket */
      g.fillStyle = '#a87c4f'; g.fillRect(142, 60, 26, 12); g.strokeStyle = '#4e331a'; g.lineWidth = 1.2; g.strokeRect(142, 60, 26, 12);
      var fy = gStep === 'result' && gRes && gRes.ok ? Math.min(60, 32 + dt * 90) : 30 + (gStep === 'bite' ? Math.sin(t * 30) * 2 : 0);
      g.fillStyle = '#d84a36'; g.beginPath(); g.arc(gStep === 'result' && gRes && gRes.ok ? 155 : 204 + trSh, fy, 5, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(224 + trSh, 24, 5, 0, Math.PI * 2); g.fill();
      if (gStep === 'bite') { g.fillStyle = '#d8453a'; g.fillRect(178, 8, 3, 9); g.fillRect(178, 19, 3, 3); }
    } else {
      g.fillStyle = '#efe0ca'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#88aa58'; g.fillRect(0, 62, W, H - 62);
      g.fillStyle = '#7a4d2c'; g.fillRect(204, 52, 32, 22);
      g.fillStyle = '#e0be8e'; g.beginPath(); g.ellipse(220, 52, 16, 5, 0, 0, Math.PI * 2); g.fill();
      var axAng = gStep === 'cast' ? -1.9 : (gStep === 'bite' ? -2.2 + Math.sin(t * 24) * 0.1 : -0.35);
      gDrawChibi(g, 174, 68, cols, gStep === 'result' && gRes && gRes.ok ? 0.18 : 0, 0, 0.25, axAng);
      g.strokeStyle = '#6c4226'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(180, 52); g.lineTo(gStep === 'result' ? 210 : 162, gStep === 'result' ? 50 : 28); g.stroke();
      if (gStep === 'bite') { g.fillStyle = '#d8453a'; g.fillRect(218, 22, 3, 9); g.fillRect(218, 33, 3, 3); }
    }
    if (gDialogOpen && gStep !== 'codex' && !reduced() && !gFast) gStageRaf = requestAnimationFrame(gStageDraw);
  }
  function gStageStart() {
    gStageStop();
    gStageDraw((typeof performance !== 'undefined' && performance.now) ? performance.now() : 0);
  }
  function gClearTimer() { if (gTimer) { clearTimeout(gTimer); gTimer = 0; } }
  function gBarStop() { if (gBarRaf) { cancelAnimationFrame(gBarRaf); gBarRaf = 0; } }
  function gFishStop() {
    if (gFishRaf) { cancelAnimationFrame(gFishRaf); gFishRaf = 0; }
    gFishHolding = false;
  }
  function gChargeStop() {
    if (gChargeRaf) { cancelAnimationFrame(gChargeRaf); gChargeRaf = 0; }
    gFishCharging = false;
  }
  function gFishSvg() {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', '24'); svg.setAttribute('height', '24'); svg.setAttribute('aria-hidden', 'true');
    var p1 = document.createElementNS(ns, 'path');
    p1.setAttribute('d', 'M4 12C6 7.5 12 6.5 16.5 10.5L21 7.5V16.5L16.5 13.5C12 17.5 6 16.5 4 12Z');
    p1.setAttribute('fill', '#ffe278'); p1.setAttribute('stroke', '#1d2b3a'); p1.setAttribute('stroke-width', '1.6'); p1.setAttribute('stroke-linejoin', 'round');
    var c1 = document.createElementNS(ns, 'circle');
    c1.setAttribute('cx', '8.5'); c1.setAttribute('cy', '11'); c1.setAttribute('r', '1.4'); c1.setAttribute('fill', '#1d2b3a');
    svg.appendChild(p1); svg.appendChild(c1);
    return svg;
  }
  function gFishStart() {
    gFishStop();
    gFishBarH = reduced() ? 46 : 34;
    gFishBarY = 26; gFishBarV = 0;
    gFishY = 46; gFishTarget = 66; gFishSwitchT = 0.7;
    gFishProg = 34; gFishHitT = 0; gFishAllT = 0;
    gFishAt = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0;
    function step(now) {
      if (!gDialogOpen || gStep !== 'bite' || gAct !== 'fish' || !useGatherHud()) { gFishRaf = 0; return; }
      var dt = Math.min(0.05, Math.max(0.004, (now - gFishAt) / 1000));
      gFishAt = now;
      var acc = gFishHolding ? 205 : -152;
      gFishBarV = Math.max(-95, Math.min(108, gFishBarV + acc * dt));
      gFishBarY += gFishBarV * dt;
      var maxY = 100 - gFishBarH;
      if (gFishBarY <= 0) { gFishBarY = 0; gFishBarV = Math.abs(gFishBarV) * 0.24; }
      else if (gFishBarY >= maxY) { gFishBarY = maxY; gFishBarV = Math.min(0, gFishBarV); }
      gFishSwitchT -= dt;
      if (gFishSwitchT <= 0) {
        gFishSwitchT = (reduced() ? 1.15 : 0.75) + ((GA ? GA.hash('ft|' + gDay() + '|' + Math.floor(now / 130)) : 40) % 60) / 100;
        gFishTarget = 12 + ((GA ? GA.hash('fy|' + gDay() + '|' + Math.floor(now / 170)) : 50) % 74);
      }
      var fSpd = reduced() ? 2.1 : 3.2;
      gFishY += (gFishTarget - gFishY) * Math.min(1, dt * fSpd) + Math.sin(now * 0.005) * (reduced() ? 4 : 9) * dt;
      gFishY = Math.max(6, Math.min(92, gFishY));
      var hit = gFishY >= gFishBarY - 3 && gFishY <= gFishBarY + gFishBarH + 3;
      gFishAllT += dt;
      if (hit) { gFishProg = Math.min(100, gFishProg + (reduced() ? 38 : 31) * dt); gFishHitT += dt; }
      else { gFishProg = Math.max(0, gFishProg - (reduced() ? 9 : 15) * dt); }
      var zEl = $('gh-zone'), fEl = $('gh-fish-ico'), pEl = $('gh-prog-fill'), rBtn = $('gh-reel-btn');
      if (zEl) { zEl.style.bottom = gFishBarY.toFixed(1) + '%'; zEl.style.height = gFishBarH + '%'; zEl.classList.toggle('hit', hit); }
      if (fEl) fEl.style.bottom = gFishY.toFixed(1) + '%';
      if (pEl) { pEl.style.height = gFishProg.toFixed(1) + '%'; pEl.classList.toggle('hit', hit); }
      if (rBtn) rBtn.classList.toggle('holding', gFishHolding);
      if (scene && typeof scene.setFishingLive === 'function') {
        scene.setFishingLive({ reeling: gFishHolding, hit: hit, progress: gFishProg / 100, tension: gFishHolding ? (hit ? 0.92 : 0.68) : 0.22, power: gFishPower });
      }
      if (gFishProg >= 100) {
        gFishStop();
        gBarPos = (gFishHitT / Math.max(0.1, gFishAllT)) >= 0.7 ? 50 : 12;
        gatherTake(true);
        return;
      }
      if (gFishProg <= 0) {
        gFishStop();
        gatherTake(false);
        return;
      }
      gFishRaf = requestAnimationFrame(step);
    }
    gFishRaf = requestAnimationFrame(step);
  }
  function gChargeStart() {
    if (gStep !== 'main' || gAct !== 'fish' || gActLeft('fish') <= 0 || gFishCharging) return;
    gFishCharging = true; gFishPower = 0.36;
    gChargeAt = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0;
    if (scene && typeof scene.setFishing === 'function') scene.setFishing('charge');
    function cStep(now) {
      if (!gFishCharging || gStep !== 'main') { gChargeRaf = 0; return; }
      var dt = Math.min(0.05, Math.max(0.004, (now - gChargeAt) / 1000));
      gChargeAt = now;
      gFishPower = Math.min(1, gFishPower + dt * 0.85);
      var pf = $('gh-power-fill'); if (pf) pf.style.height = Math.round(gFishPower * 100) + '%';
      if (scene && typeof scene.setFishingLive === 'function') scene.setFishingLive({ power: gFishPower });
      gChargeRaf = requestAnimationFrame(cStep);
    }
    gChargeRaf = requestAnimationFrame(cStep);
  }
  function gChargeRelease() {
    if (!gFishCharging) return;
    gChargeStop();
    gatherCast();
  }
  function closeGatherHud() {
    gDialogOpen = false; gClearTimer(); gBarStop(); gFishStop(); gChargeStop(); gStageStop();
    gStep = 'main'; gRes = null;
    var hud = $('gather-hud');
    if (hud) { hud.hidden = true; hud.textContent = ''; }
    document.documentElement.classList.remove('gather-live');
    if (scene) {
      if (typeof scene.setFishing === 'function') scene.setFishing(null);
      if (typeof scene.setPlayerAction === 'function') scene.setPlayerAction(null);
      if (typeof scene.roomHome === 'function') scene.roomHome();
      if (gPrevZoom != null && typeof scene.zoomStep === 'function') scene.zoomStep(gPrevZoom);
    }
    gPrevZoom = null; gAutoFrom = null;
  }
  function renderGatherHud() {
    var hud = $('gather-hud'); if (!hud || !GA) return;
    var T = GA.TEXT, info = gActInfo(gAct), left = gActLeft(gAct);
    var frag = document.createDocumentFragment();
    /* 상단 플로팅 띠: 놀이 전환 · 남은 횟수 · 도감 · 나가기 */
    var top = h('div', { class: 'gh-top' });
    var tabs = h('div', { class: 'gh-tabs', role: 'group', 'aria-label': T.head });
    var actList = GA.IDS.concat(GA.WOOD ? ['wood'] : []);
    actList.forEach(function (a) {
      var nm = a === 'wood' ? GA.WOOD.name : GA.ACT[a].name;
      var b = h('button', { type: 'button', class: 'gh-tab pressable' + (a === gAct ? ' on' : ''), text: nm });
      if (gStep === 'cast' || gStep === 'bite') b.disabled = true;
      b.addEventListener('click', function () {
        gAct = a; gRes = null; gStep = 'main'; gClearTimer(); gBarStop(); gFishStop(); gChargeStop();
        travelToGather3D(gAct); renderGather();
      });
      tabs.appendChild(b);
    });
    var meta = h('div', { class: 'gh-meta' });
    meta.appendChild(h('span', { class: 'gh-left', text: GA.TEXT.left(left) }));
    var bCdx = h('button', { type: 'button', class: 'gh-mini-btn pressable', id: 'gh-codex', text: '도감' });
    if (gStep === 'cast' || gStep === 'bite') bCdx.disabled = true;
    bCdx.addEventListener('click', function () {
      gStep = 'codex'; gRes = null; gClearTimer(); gBarStop(); gFishStop(); gChargeStop();
      var sh = $('gather-sheet');
      if (hud) hud.hidden = true;
      document.documentElement.classList.remove('gather-live');
      renderGather();
      if (sh && !sh.open) showDialog(sh);
    });
    var bEx = h('button', { type: 'button', class: 'gh-mini-btn exit pressable', id: 'gh-exit', text: '나가기' });
    bEx.addEventListener('click', closeGatherHud);
    meta.appendChild(bCdx); meta.appendChild(bEx);
    top.appendChild(tabs); top.appendChild(meta);
    frag.appendChild(top);

    /* 오른쪽 세로형 낚시 / 채집 조작 HUD */
    if (gStep !== 'result') {
      var side = h('div', { class: 'gh-side', id: 'gh-side', 'data-act': gAct, 'data-step': gStep });
      if (gAct === 'fish') {
        if (gStep === 'main') {
          side.appendChild(h('span', { class: 'gh-side-lbl', text: '찌 힘 조절' }));
          var pWrap = h('div', { class: 'gh-power' }, [h('div', { class: 'gh-power-fill', id: 'gh-power-fill', style: 'height:' + Math.round(gFishPower * 100) + '%' })]);
          side.appendChild(pWrap);
          var castBtn = h('button', { type: 'button', class: 'gh-btn pressable', id: 'gh-cast-btn', text: left > 0 ? '던지기' : '다 씀' });
          if (left <= 0) castBtn.disabled = true;
          castBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); gChargeStart(); });
          castBtn.addEventListener('pointerup', function (e) { e.preventDefault(); gChargeRelease(); });
          castBtn.addEventListener('pointercancel', function () { gChargeRelease(); });
          castBtn.addEventListener('click', function () { if (!gFishCharging && gStep === 'main') gatherCast(); });
          side.appendChild(castBtn);
          side.appendChild(h('span', { class: 'gh-hint', text: '길게 눌러\n멀리 던지기' }));
        } else if (gStep === 'cast') {
          side.appendChild(h('span', { class: 'gh-side-lbl', text: '입질 대기' }));
          side.appendChild(h('div', { class: 'gh-wave-box' }, [h('div', { class: 'gh-bob-dot' }), h('span', { class: 'gh-hint', text: '물결 보는 중' })]));
          var cancelBtn = h('button', { type: 'button', class: 'gh-mini-btn pressable', id: 'gh-cancel-btn', text: '걷어들이기' });
          cancelBtn.addEventListener('click', function () { gClearTimer(); gStep = 'main'; renderGather(); });
          side.appendChild(cancelBtn);
        } else if (gStep === 'bite') {
          side.appendChild(h('span', { class: 'gh-alert', text: '! 입질' }));
          var rig = h('div', { class: 'gh-fish-rig', id: 'gh-fish-rig' });
          var wCol = h('div', { class: 'gh-water-col', id: 'gh-water-col' });
          var zEl = h('div', { class: 'gh-zone', id: 'gh-zone', style: 'bottom:' + gFishBarY + '%;height:' + gFishBarH + '%' });
          var fEl = h('div', { class: 'gh-fish-ico', id: 'gh-fish-ico', style: 'bottom:' + gFishY + '%' }, [gFishSvg()]);
          wCol.appendChild(zEl); wCol.appendChild(fEl);
          var pCol = h('div', { class: 'gh-prog-col' }, [h('div', { class: 'gh-prog-fill', id: 'gh-prog-fill', style: 'height:' + gFishProg + '%' })]);
          rig.appendChild(wCol); rig.appendChild(pCol);
          side.appendChild(rig);
          var reelBtn = h('button', { type: 'button', class: 'gh-btn reel pressable', id: 'gh-reel-btn', text: '감기' });
          function bindHold(el) {
            el.addEventListener('pointerdown', function (e) { e.preventDefault(); gFishHolding = true; reelBtn.classList.add('holding'); });
            el.addEventListener('pointerup', function () { gFishHolding = false; reelBtn.classList.remove('holding'); });
            el.addEventListener('pointercancel', function () { gFishHolding = false; reelBtn.classList.remove('holding'); });
            el.addEventListener('pointerleave', function () { gFishHolding = false; reelBtn.classList.remove('holding'); });
          }
          bindHold(reelBtn); bindHold(wCol);
          side.appendChild(reelBtn);
          side.appendChild(h('span', { class: 'gh-hint', text: '눌러서 올리고\n떼서 내리기' }));
        }
      } else {
        if (gStep === 'main') {
          side.appendChild(h('span', { class: 'gh-side-lbl', text: info.name }));
          var goBtn = h('button', { type: 'button', class: 'gh-btn pressable', id: 'gh-cast-btn', text: left > 0 ? (info.verb || '시작') : '다 씀' });
          if (left <= 0) goBtn.disabled = true;
          goBtn.addEventListener('click', function () { gatherCast(); });
          side.appendChild(goBtn);
          side.appendChild(h('span', { class: 'gh-hint', text: info.at }));
        } else if (gStep === 'cast') {
          side.appendChild(h('span', { class: 'gh-side-lbl', text: '신호 대기' }));
          side.appendChild(h('div', { class: 'gh-wave-box' }, [h('span', { class: 'gh-hint', text: info.wait })]));
        } else if (gStep === 'bite') {
          side.appendChild(h('span', { class: 'gh-alert', text: gAct === 'wood' ? '찍어!' : '지금!' }));
          var vt = h('div', { class: 'gh-vtiming', id: 'gh-vtiming' }, [
            h('div', { class: 'gh-vsweet', style: 'bottom:' + gBarSweet[0] + '%;height:' + (gBarSweet[1] - gBarSweet[0]) + '%' }),
            h('div', { class: 'gh-vpin', id: 'gh-vpin', style: 'bottom:' + gBarPos.toFixed(1) + '%' })
          ]);
          side.appendChild(vt);
          var tapBtn = h('button', { type: 'button', class: 'gh-btn reel pressable', id: 'gh-tap-btn', text: gAct === 'wood' ? '찍기!' : T.tap });
          tapBtn.addEventListener('click', function () { gatherTake(true); });
          side.appendChild(tapBtn);
          side.appendChild(h('span', { class: 'gh-hint', text: '금빛 칸에\n맞춰 누르기' }));
        }
      }
      frag.appendChild(side);
    } else {
      var r = gRes || {};
      var resCard = h('div', { class: 'gh-result', id: 'gh-result' });
      var headTxt = r.ok ? (gAct === 'wood' ? r.name + ' ×' + r.gain : r.name) : (r.miss ? T.missed : T.nothing);
      resCard.appendChild(h('div', { class: 'gh-res-head' }, [gatherArt(gAct), h('span', { text: headTxt })]));
      if (r.ok && r.perfect) {
        resCard.appendChild(h('p', { class: 'gh-res-tag', text: gAct === 'wood' ? ('완벽한 도끼질! 장작 ×' + r.gain) : (r.released ? '완벽한 손맛! · 바다유리 조개 +1' : '완벽한 타이밍! · 보너스 조개 +1') }));
      }
      if (r.ok && r.released) {
        resCard.appendChild(h('p', { class: 'gh-res-sub', text: '도감에 기록하고 물고기는 바다로 살며시 놓아줬어.' }));
      } else if (r.ok && r.say) {
        resCard.appendChild(h('p', { class: 'gh-res-sub', text: r.say }));
      } else if (r.miss) {
        resCard.appendChild(h('p', { class: 'gh-res-sub', text: T.left(r.left) }));
      }
      var acts = h('div', { class: 'gh-res-acts' });
      if (r.left > 0) {
        var ag = h('button', { type: 'button', class: 'pri pressable', id: 'gh-again', text: gAct === 'fish' ? '다시 던지기' : T.again });
        ag.addEventListener('click', function () { gStep = 'main'; gRes = null; renderGather(); });
        acts.appendChild(ag);
      }
      var dn = h('button', { type: 'button', class: 'pressable', id: 'gh-done', text: '끝내기' });
      dn.addEventListener('click', closeGatherHud);
      acts.appendChild(dn);
      resCard.appendChild(acts);
      frag.appendChild(resCard);
    }
    hud.textContent = ''; hud.appendChild(frag);
    hud.hidden = false;
    document.documentElement.classList.add('gather-live');
  }
  function gActInfo(act) { return act === 'wood' ? (GA && GA.WOOD) : (GA && GA.ACT[act]); }
  function gActLeft(act) { return !GA ? 0 : (act === 'wood' ? GA.woodLeft(S, gDay()) : GA.left(S, act, gDay())); }
  function gBarStart() {
    gBarStop();
    gBarAt = performance.now();
    var speed = reduced() ? 42 : (gAct === 'wood' ? 84 : 74);
    function tick(now) {
      if (gStep !== 'bite') { gBarRaf = 0; return; }
      var dt = Math.min(0.08, Math.max(0, (now - gBarAt) / 1000));
      gBarAt = now;
      gBarPos += gBarDir * speed * dt;
      if (gBarPos >= 96) { gBarPos = 96; gBarDir = -1; }
      else if (gBarPos <= 4) { gBarPos = 4; gBarDir = 1; }
      var inSweet = gBarPos >= gBarSweet[0] && gBarPos <= gBarSweet[1];
      var pin = $('gather-pin');
      if (pin) {
        pin.style.left = gBarPos.toFixed(1) + '%';
        pin.classList.toggle('in-sweet', inSweet);
        var wrap = $('gather-bar-wrap');
        if (wrap) wrap.classList.toggle('in-sweet', inSweet);
      }
      var vpin = $('gh-vpin');
      if (vpin) {
        vpin.style.bottom = gBarPos.toFixed(1) + '%';
        vpin.classList.toggle('in-sweet', inSweet);
      }
      if (!gFast) gBarRaf = requestAnimationFrame(tick);
    }
    if (gFast) tick(gBarAt); else gBarRaf = requestAnimationFrame(tick);
  }
  function gatherArt(act) {   /* 16×16 픽셀 그림 (이모지 · 기호 없이) — 낚시 · 곤충 · 열매 · 나무 */
    var cv = h('canvas', { class: 'gather-cv', width: 16, height: 16, 'aria-hidden': 'true' });
    var g = cv.getContext && cv.getContext('2d'); if (!g) return cv;
    function px(x, y, w, hh, c) { g.fillStyle = c; g.fillRect(x, y, w, hh); }
    if (act === 'fish') { px(1, 8, 2, 2, '#6f93b4'); px(3, 7, 8, 4, '#6f93b4'); px(11, 5, 3, 3, '#6f93b4'); px(11, 10, 3, 3, '#6f93b4'); px(14, 7, 2, 4, '#5c7d9c'); px(4, 7, 1, 1, '#f2f4f6'); px(8, 6, 2, 1, '#8fb0cc'); }
    else if (act === 'bug') { px(6, 4, 4, 2, '#e8a93a'); px(4, 5, 3, 2, '#e8a93a'); px(9, 5, 3, 2, '#e8a93a'); px(6, 6, 4, 7, '#3c3340'); px(7, 7, 2, 1, '#d8552e'); px(7, 9, 2, 1, '#d8552e'); px(6, 13, 1, 2, '#3c3340'); px(9, 13, 1, 2, '#3c3340'); }
    else if (act === 'wood') { px(3, 6, 10, 7, '#8d5d38'); px(4, 5, 8, 2, '#c89b6a'); px(5, 6, 6, 1, '#e6c598'); px(4, 8, 2, 4, '#6c4224'); px(10, 8, 2, 4, '#6c4224'); px(7, 3, 2, 2, '#629444'); px(9, 2, 2, 2, '#7db157'); }
    else { px(5, 6, 7, 7, '#d8552e'); px(7, 4, 3, 2, '#5f8a3a'); px(6, 7, 2, 2, '#f2b0a0'); px(10, 8, 1, 1, '#f8d0c0'); }
    return cv;
  }
  function openGather(act, step) {
    if (!GA || !S.octopus.name) return false;
    var sh = $('gather-sheet'); if (!sh) return false;
    if (!gDialogOpen) gAutoFrom = (scene && scene.inRoom && scene.inRoom()) ? 'inside:' + scene.inRoom() : (scene && scene.place ? scene.place() : 'attic');
    if (act === 'wood' || (act && GA.ACT[act])) gAct = act;
    gStep = step === 'codex' ? 'codex' : 'main'; gRes = null; gDialogOpen = true;
    gClearTimer(); gBarStop(); gFishStop(); gChargeStop();
    if (typeof closeKnapsack === 'function') closeKnapsack(false);
    if (typeof closeFarmHud === 'function') closeFarmHud();
    if (window.CAVE_UI && typeof CAVE_UI.closeHud === 'function') CAVE_UI.closeHud();
    var bag = $('bag-sheet'), fr = $('friend-sheet'), fm = $('farm-sheet'), cs = $('cal-sheet'), cv = $('cave-sheet');
    if (bag && bag.open) bag.close();
    if (fr && fr.open) fr.close();
    if (fm && fm.open) fm.close();
    if (cs && cs.open) cs.close();
    if (cv && cv.open) cv.close();
    if (useGatherHud()) {
      if (sh.open) sh.close();
      gDialogOpen = true;
      travelToGather3D(gAct);
      renderGather();
      return true;
    }
    var hud = $('gather-hud');
    if (hud) { hud.hidden = true; hud.textContent = ''; }
    document.documentElement.classList.remove('gather-live');
    if (gStep !== 'codex') travelToGather3D(gAct);
    renderGather(); showDialog(sh); return true;
  }
  function gatherCast() {
    if (!GA || gStep !== 'main' || gActLeft(gAct) <= 0) return false;
    gStep = 'cast'; gRes = null; gClearTimer(); gBarStop(); gFishStop(); gChargeStop(); renderGather();
    var wait = gFastOn() ? 40 : (gAct === 'wood' ? 520 + (GA.hash('wood|' + gDay() + '|' + gActLeft('wood')) % 280) : 880 + (GA.hash('cast|' + gDay() + '|' + gAct) % 520));
    gTimer = setTimeout(function () { gTimer = 0; gatherBite(); }, wait);
    return true;
  }
  function gatherBite() {
    if (gStep !== 'cast') return false;
    gStep = 'bite';
    gBarSweet = reduced() ? [22, 78] : [32, 68];
    gBarPos = 14;
    gBarDir = 1;
    renderGather();
    if (useGatherHud() && gAct === 'fish') {
      gFishStart();
      var rb = $('gh-reel-btn'); if (rb && rb.focus) rb.focus();
    } else {
      gBarStart();
      var win = gHoldWin || (gFast ? 3600 : useGatherHud() ? 4600 : reduced() ? 3400 : 2500);
      gHoldWin = 0;
      gTimer = setTimeout(function () { gTimer = 0; if (gStep === 'bite') gatherTake(false); }, win);
      var b = useGatherHud() ? $('gh-tap-btn') : $('gather-tap'); if (b && b.focus) b.focus();
    }
    villFx('bite', gAct, 'bite');   /* 12-16 입질 — 낚시 뽀글 · 숲길 톡톡 · 그 밖 바스락 */
    return true;
  }
  function gatherTake(got) {
    if (!GA || gStep !== 'bite') return false;
    gClearTimer(); gBarStop(); gFishStop(); gChargeStop();
    var isPerfect = !!got && !gFast && gBarPos >= gBarSweet[0] && gBarPos <= gBarSweet[1];
    if (gAct === 'wood') {
      gRes = GA.chop(S, { day: gDay(), got: !!got, perfect: isPerfect });
      if (gRes && gRes.ok) {
        var uw = userState();
        if (gRes.bonusSeed) uw.seeds += gRes.bonusSeed;
        if (gRes.bonusShells) uw.shells += gRes.bonusShells;
        save(); renderBagChip();
        var fmSh = $('farm-sheet'); if (fmSh && fmSh.open) renderFarm();
        toast(gRes.perfect ? '완벽한 도끼질! ' + gRes.name + ' ×' + gRes.gain + (gRes.bonusSeed ? ' · 씨앗 +1' : ' · 조개 +1') : gRes.name + ' ×' + gRes.gain + ' 얻었어');
        villFx(gRes.perfect ? 'chop_perfect' : 'chop', 'wood', gRes.perfect ? 'chime' : 'chop');   /* 12-16 도끼질 · 완벽하면 목금 */
      } else if (gRes && gRes.miss) { save(); villFx('miss', 'wood'); }
      gStep = 'result'; renderGather(); return true;
    }
    gRes = GA.took(S, gAct, { day: gDay(), season: gSeason(), hour: hourNow(), got: !!got, perfect: isPerfect });
    if (gRes && gRes.ok) {
      var u = userState();
      var totalSh = (gRes.shells || 0) + (gRes.bonusShells || 0);
      if (totalSh) u.shells += totalSh;
      save(); renderBagChip(); friendMark('catch');   /* 오늘 장부 — 모아의 부탁이 이것을 센다 */
      if (gRes.first) toast('새로 도감에 적었어 · ' + gRes.name + (gRes.perfect ? ' · 완벽 타이밍!' : ''));
      else if (gRes.released) toast(gRes.name + ' 관찰하고 바다로 놓아줬어' + (gRes.perfect ? ' · 바다유리 조개 +1' : ''));
      else toast(gRes.name + ' 잡았어' + (gRes.perfect ? ' · 완벽 타이밍 조개 +1' : ''));
      villFx(gRes.perfect ? 'perfect' : 'catch', gAct, gRes.perfect ? 'chime' : 'pick');   /* 12-16 낚시는 놓아주는 퐁 · 완벽하면 방생 차임 */
    } else if (gRes && gRes.miss) { save(); villFx('miss', gAct); }   /* 놓친 것은 창이 말한다 (따로 토스트하지 않는다) */
    gStep = 'result'; renderGather(); return true;
  }
  function gRow(act) {   /* 놀이 한 줄 — 그림 · 이름 · 하는 자리 · 오늘 남은 횟수 */
    var info = gActInfo(act), left = gActLeft(act);
    var extra = act === 'wood' ? (' · 보유 장작 ' + GA.woodCount(S) + '개') : '';
    return h('p', { class: 'gather-at' }, [gatherArt(act), h('span', { class: 'gather-at-t', text: info.at + ' · ' + GA.TEXT.left(left) + extra })]);
  }
  function renderCodex(frag) {   /* 도감 — 처음 본 날 · 잡은 수. 모르는 것은 이름을 지어내지 않는다 */
    var T = GA.TEXT, cd = GA.codex(S), sum = GA.summary(S);
    frag.appendChild(h('p', { class: 'set-note gather-sum', id: 'gather-sum', text: sum.seen ? '처음 본 것 ' + sum.seen + '가지 · 잡은 것 ' + sum.all + '개' : T.codexQuiet }));
    GA.IDS.forEach(function (a) {
      frag.appendChild(h('h4', { class: 'gather-kind-h', text: GA.ACT[a].name }));
      var ul = h('ul', { class: 'gather-codex' });
      cd.filter(function (x) { return x.act === a; }).forEach(function (x) {
        var li = h('li', { class: 'gather-row' + (x.seen ? ' seen' : '') }, [
          gatherArt(a),
          h('span', { class: 'gather-name', text: x.seen ? x.name : '?' }),
          h('span', { class: 'gather-meta', text: x.seen ? (x.n + GA.ACT[a].unit + (x.first ? ' · ' + fmtDate(x.first) : '')) : T.unseen })
        ]);
        if (x.seen && x.say) li.appendChild(h('p', { class: 'gather-fact', text: x.say }));
        ul.appendChild(li);
      });
      frag.appendChild(ul);
    });
  }
  function renderGatherWoodBox(frag) {
    if (!GA || gAct !== 'wood') return;
    var wHave = GA.woodCount(S);
    var box = h('div', { class: 'g-wood-box', id: 'gather-wood-box' });
    box.appendChild(h('p', { class: 'g-wood-h', text: '숲길 장작 주머니 · ' + wHave + '개' }));
    box.appendChild(h('p', { class: 'set-note', text: '마당 텃밭을 넓히거나, 씨앗·조개로 바꾸고, 소금(목수 게)에게 선물할 수 있어.' }));
    var row = h('div', { class: 'g-wood-acts' });
    var bSeed = h('button', { type: 'button', class: 'btn sm pressable', id: 'wood-to-seed', text: '장작 2 → 씨앗 1' });
    if (wHave < 2) bSeed.disabled = true;
    bSeed.addEventListener('click', function () {
      if (GA.woodUse(S, 2) < 0) return;
      userState().seeds += 1; save(); renderBagChip(); renderGather(); toast('장작 2개로 씨앗 1개를 바꿨어');
    });
    var bShell = h('button', { type: 'button', class: 'btn sm pressable', id: 'wood-to-shell', text: '장작 3 → 조개 4' });
    if (wHave < 3) bShell.disabled = true;
    bShell.addEventListener('click', function () {
      if (GA.woodUse(S, 3) < 0) return;
      userState().shells += 4; save(); renderBagChip(); renderGather(); toast('장작 3개로 조개 4개를 바꿨어');
    });
    var bFarm = h('button', { type: 'button', class: 'btn sm pressable', id: 'wood-to-farm', text: '마당 텃밭 열기' });
    bFarm.addEventListener('click', function () { openFarm(); });
    row.appendChild(bSeed); row.appendChild(bShell); row.appendChild(bFarm);
    box.appendChild(row);
    frag.appendChild(box);
  }
  function renderGather() {
    if (!GA) return;
    if (useGatherHud()) {
      var shHud = $('gather-sheet');
      if (shHud && shHud.open) shHud.close();
      gStageStop();
      renderGatherHud();
      gSyncScene();
      gLive(gSay());
      return;
    }
    var body = $('gather-body'); if (!body) return;
    var T = GA.TEXT, frag = document.createDocumentFragment(), info = gActInfo(gAct), left = gActLeft(gAct);
    gStepAt = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0;
    var tabs = h('div', { class: 'gather-tabs', role: 'group', 'aria-label': T.head });
    GA.IDS.forEach(function (a) {
      var on = a === gAct, b = h('button', { type: 'button', class: 'fchip gather-tab pressable' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', text: GA.ACT[a].name });
      if (gStep === 'cast' || gStep === 'bite') b.disabled = true;   /* 기다리는 동안 놀이를 바꾸지 않는다 */
      b.addEventListener('click', function () { gAct = a; gRes = null; gStep = gStep === 'codex' ? 'codex' : 'main'; gClearTimer(); gBarStop(); if (gStep !== 'codex') travelToGather3D(gAct); renderGather(); });
      tabs.appendChild(b);
    });
    /* 4번째 탭: 숲길 나무 베기 (기존 .gather-tab 셋 계약을 지키기 위해 .gather-wood-tab 사용) */
    if (GA.WOOD) {
      var wOn = gAct === 'wood', wb = h('button', { type: 'button', class: 'fchip gather-wood-tab pressable' + (wOn ? ' on' : ''), id: 'gather-tab-wood', 'aria-pressed': wOn ? 'true' : 'false', text: GA.WOOD.name });
      if (gStep === 'cast' || gStep === 'bite') wb.disabled = true;
      wb.addEventListener('click', function () { gAct = 'wood'; gRes = null; gStep = 'main'; gClearTimer(); gBarStop(); travelToGather3D('wood'); renderGather(); });
      tabs.appendChild(wb);
    }
    frag.appendChild(tabs);
    if (gStep === 'codex') {
      gStageStop(); gSyncScene();
      renderCodex(frag);
      var back = h('button', { type: 'button', class: 'btn wide pressable', id: 'gather-back', text: T.codexClose });
      back.addEventListener('click', function () {
        if (sceneMode === '3d' && scene && !gFast) { openGather(gAct, 'main'); return; }
        gStep = 'main'; gRes = null; travelToGather3D(gAct); renderGather();
      });
      frag.appendChild(back);
      body.textContent = ''; body.appendChild(frag); return;
    }
    frag.appendChild(gRow(gAct));
    var stage = h('div', { class: 'g-stage', id: 'gather-stage', 'data-act': gAct, 'data-step': gStep });
    stage.appendChild(h('canvas', { class: 'g-act-cv', id: 'gather-cv', width: 320, height: 96, 'aria-hidden': 'true' }));
    if (gStep === 'main') {
      stage.appendChild(h('p', { class: 'g-stage-cue', text: gAct === 'fish' ? '물결을 지켜보다가 중심 칸에 맞춰 잡자. 잡은 물고기는 관찰하고 놓아줘.' : (gAct === 'bug' ? '풀숲이 흔들릴 때 금빛 칸에 맞춰 살며시 잡자.' : (gAct === 'wood' ? '나이테 중심 금빛 칸에 맞춰 찍으면 장작 2개와 보너스가 나와.' : '가지가 흔들릴 때 금빛 칸에 맞춰 따면 보너스 조개를 얻어.')) }));
      var go = h('button', { type: 'button', class: 'btn wide pressable gather-go', id: 'gather-go', text: (info.verb || T.cast) });
      if (left <= 0) { go.disabled = true; go.setAttribute('aria-disabled', 'true'); }
      go.addEventListener('click', function () { gatherCast(); });
      stage.appendChild(go);
      stage.appendChild(h('p', { class: 'set-note', id: 'gather-note', text: left > 0 ? info.wait + (gAct === 'wood' ? ' 신호가 오면 [찍기!]를 눌러.' : ' 입질이 오면 [잡기]를 눌러.') : T.left(0) + (gAct === 'wood' ? '' : ' ' + T.gift + '.') }));
    } else if (gStep === 'cast') {
      stage.appendChild(h('p', { class: 'gather-say', id: 'gather-say', text: info.wait }));
      stage.appendChild(h('p', { class: 'set-note', text: '신호가 올 때까지 잠깐 기다려.' }));
    } else if (gStep === 'bite') {
      stage.appendChild(h('p', { class: 'gather-say on', id: 'gather-say', text: gAct === 'wood' ? '지금 찍어!' : '입질이 왔어!' }));
      var barWrap = h('div', { class: 'g-bar-wrap', id: 'gather-bar-wrap' }, [
        h('div', { class: 'g-track', id: 'gather-bar' }, [
          h('div', { class: 'g-sweet', style: 'left:' + gBarSweet[0] + '%;width:' + (gBarSweet[1] - gBarSweet[0]) + '%' }),
          h('div', { class: 'g-pin', id: 'gather-pin', style: 'left:' + gBarPos.toFixed(1) + '%' })
        ]),
        h('p', { class: 'g-bar-hint', text: '금빛 가운데 칸에 맞춰 누르면 보너스! (Space / Enter)' })
      ]);
      stage.appendChild(barWrap);
      var tap = h('button', { type: 'button', class: 'btn wide pressable gather-bite', id: 'gather-tap', text: gAct === 'wood' ? '찍기!' : T.tap });
      tap.addEventListener('click', function () { gatherTake(true); });
      stage.appendChild(tap);
    } else if (gStep === 'result') {
      var r = gRes || {};
      var resHead = r.ok ? (gAct === 'wood' ? r.name + ' ×' + r.gain : r.name) : (r.miss ? T.missed : T.nothing);
      stage.appendChild(h('p', { class: 'gather-say' + (r.ok ? ' on g-shake' : ''), id: 'gather-say', text: resHead }));
      if (r.ok) {
        if (r.perfect) {
          var pTxt = gAct === 'wood'
            ? ('완벽한 도끼질! · 장작 ×' + r.gain + (r.bonusSeed ? ' · 씨앗 +1' : ' · 조개 +1'))
            : (r.released ? '완벽한 타이밍! · 바다유리 조개 +1' : '완벽한 타이밍! · 보너스 조개 +1');
          stage.appendChild(h('p', { class: 'g-perfect-tag', id: 'gather-perfect', text: pTxt }));
        }
        if (r.released) {
          stage.appendChild(h('p', { class: 'g-release-tag', id: 'gather-release', text: '도감에 기록하고 물고기는 바다로 살며시 놓아줬어.' }));
        }
        if (gAct !== 'wood') {
          stage.appendChild(h('p', { class: 'set-note', id: 'gather-first', text: r.first ? T.first(r.shells) : '' }));
        }
        stage.appendChild(h('p', { class: 'set-note', id: 'gather-fact', text: r.say || '' }));
        stage.appendChild(h('p', { class: 'set-note', text: T.left(r.left) + (gAct === 'wood' ? ' · 보유 장작 ' + r.wood + '개' : ' · ' + T.gift + '.') }));
      } else if (r.miss) stage.appendChild(h('p', { class: 'set-note', text: T.left(r.left) }));
      var actRow = h('div', { class: 'btn-row g-res-row' });
      if (r.left > 0) {
        var again = h('button', { type: 'button', class: 'btn wide pressable gather-go', id: 'gather-again', text: T.again });
        again.addEventListener('click', function () { gStep = 'main'; gRes = null; renderGather(); gatherCast(); });
        actRow.appendChild(again);
      }
      var stop = h('button', { type: 'button', class: 'btn wide pressable', id: 'gather-stop', text: T.stop });
      stop.addEventListener('click', function () { gStep = 'main'; gRes = null; renderGather(); });
      actRow.appendChild(stop);
      stage.appendChild(actRow);
    }
    frag.appendChild(stage);
    if (gAct === 'wood' && (gStep === 'main' || gStep === 'result')) renderGatherWoodBox(frag);
    var cb = h('button', { type: 'button', class: 'btn wide pressable gather-codex-btn', id: 'gather-codex', text: T.codexOpen });
    cb.addEventListener('click', function () { gStep = 'codex'; gRes = null; gClearTimer(); gBarStop(); renderGather(); });
    if (gStep !== 'cast' && gStep !== 'bite') frag.appendChild(cb);
    body.textContent = ''; body.appendChild(frag);
    gSyncScene();
    gStageStart();
    gLive(gSay());
  }
  function gSay() {   /* 화면 낭독기가 읽을 한 줄 (창 안의 live 영역은 지우지 않고 글자만 바뀐다) */
    var info = gActInfo(gAct) || GA.ACT.fish;
    if (gStep === 'cast') return info.wait;
    if (gStep === 'bite') return gAct === 'wood' ? '지금 찍어' : '입질이 왔어';
    if (gStep === 'result') {
      var r = gRes || {};
      if (gAct === 'wood') return r.ok ? r.name + ' ' + r.gain + '개 얻었어' : (r.miss ? GA.TEXT.missed : GA.TEXT.nothing);
      return r.ok ? r.name + ' 잡았어' + (r.first ? ' · 도감에 적었어' : '') : (r.miss ? GA.TEXT.missed : GA.TEXT.nothing);
    }
    if (gStep === 'codex') return GA.TEXT.codex;
    return info.name + ' · ' + GA.TEXT.left(gActLeft(gAct));
  }
  function gLive(t) { var el = $('gather-live'); if (el) el.textContent = t; }
  /* 살림 시트의 채집 칸 (남은 횟수 · 도감 · 장작) */
  function gatherSection(frag) {
    if (!GA || !S.octopus.name) return;
    var T = GA.TEXT, v = GA.view(S, gDay()), sum = GA.summary(S), bits = [];
    GA.IDS.forEach(function (a) { bits.push(GA.ACT[a].name + ' ' + v[a].left + '번'); });
    if (v.wood) bits.push('나무 ' + v.wood.left + '번');
    frag.appendChild(h('h3', { id: 'bag-gather-h', text: T.head }));
    frag.appendChild(h('p', { class: 'set-note', id: 'bag-gather-n', text: bits.join(' · ') + (sum.seen ? ' · 처음 본 것 ' + sum.seen + '가지' : '') + (sum.wood ? ' · 장작 ' + sum.wood + '개' : '') }));
    var row = h('div', { class: 'btn-row' });
    var b1 = h('button', { type: 'button', class: 'btn sm pressable', id: 'gather-open', text: T.open });
    b1.addEventListener('click', function () { openGather(gAct, 'main'); });
    var b2 = h('button', { type: 'button', class: 'btn sm pressable', id: 'codex-open', text: T.codexOpen });
    b2.addEventListener('click', function () { openGather(gAct, 'codex'); });
    row.appendChild(b1); row.appendChild(b2); frag.appendChild(row);
  }
  function gatherInit() {
    if (!GA) return;
    var sh = $('gather-sheet'); if (!sh) return;
    var cl = $('gather-close'); if (cl) cl.addEventListener('click', function () { sh.close(); });
    sh.addEventListener('click', function (e) { if (clickedOutside(e.currentTarget, e)) e.currentTarget.close(); });
    sh.addEventListener('keydown', function (e) {
      if ((e.key === ' ' || e.key === 'Enter') && gStep === 'bite' && document.activeElement !== $('gather-tap')) {
        e.preventDefault(); gatherTake(true);
      }
    });
    sh.addEventListener('close', function () {
      if (document.documentElement.classList.contains('gather-live')) return;
      gDialogOpen = false; gClearTimer(); gBarStop(); gFishStop(); gChargeStop(); gStageStop(); gSyncScene(); gStep = 'main'; gRes = null;
      if (scene && typeof scene.setPlayerAction === 'function') scene.setPlayerAction(null);
      if (gFast && gAutoFrom === 'attic' && scene && typeof scene.goRoom === 'function' && (!scene.place || scene.place() !== 'attic')) {
        scene.goRoom('attic', { instant: true });
      }
      gAutoFrom = null;
    });
    document.addEventListener('keydown', function (e) {
      if (!document.documentElement.classList.contains('gather-live')) return;
      if (e.key === 'Escape') { e.preventDefault(); closeGatherHud(); return; }
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        if (gAct === 'fish' && gStep === 'bite') {
          e.preventDefault(); gFishHolding = true;
        } else if (gAct === 'fish' && gStep === 'main' && !e.repeat) {
          e.preventDefault(); gChargeStart();
        } else if (gAct !== 'fish' && gStep === 'bite' && !e.repeat) {
          e.preventDefault(); gatherTake(true);
        } else if (gAct !== 'fish' && gStep === 'main' && !e.repeat) {
          e.preventDefault(); gatherCast();
        }
      } else if (e.key === 'Enter' && gStep === 'bite' && gAct !== 'fish') {
        e.preventDefault(); gatherTake(true);
      }
    });
    document.addEventListener('keyup', function (e) {
      if (!document.documentElement.classList.contains('gather-live')) return;
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        if (gFishHolding) gFishHolding = false;
        if (gFishCharging) gChargeRelease();
      }
    });
    [['btn-gather-fish', 'fish'], ['btn-gather-bug', 'bug'], ['btn-gather-fruit', 'fruit']].forEach(function (q) {
      var b = $(q[0]); if (b) b.addEventListener('click', function () { openGather(q[1], 'main'); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', gatherInit); else gatherInit();

  /* ───────────────────────── [12-T] 돌아와서 대화 v0 (docs/DIALOGUE_UI.md §4.5 · 결정 18) ─────────────────────────
     산책에서 돌아온 뒤 (이 탭에서 끝난 그 차례만 — 새로고침한 옛 차례엔 다시 묻지 않는다) 문어가 다락에서 한가해지면 큰 단추 위에 칩 셋.
     칩 → 문어 말풍선 (데모 규칙 · 그 산책의 사실만 · 얼굴은 평소 C6 b) → 차례 2 → 끝. [그만] · Esc · 다른 일 (창 · 방 옮기기 · 산책 · 가구) 이면 조용히 끝. 다시 묻지 않는다. 시간 제한 없음.
     데모 규칙이 고른 차례만 ('데모' 꼬리표가 보일 때). 고른 칩과 대답은 S.talk 에 (kind 'chat' — 다시 만들 수 없는 말이라 저장) */
  var TK = window.TALK || null, talkOn = null, talkDone = {}, talkBoot = Date.now(), talkQ = 0, talkTimer = 0;
  function talkBase(going) { return badgeScreenQuiet(going) && sceneView() === 'attic' && !busy && !document.documentElement.classList.contains('card-up') && oct.state !== 'sleep' && oct.state !== 'away' && !rest; }
  function talkTrip() {
    var t = lastTurn();
    if (!TK || !t || !TK.canTalk(t) || talkDone[t.id] || (t.endedAt || 0) < talkBoot || TK.talked(S, t.id)) return null;
    return t;
  }
  function talkChips(on) { var c = $('talk-chips'); if (!c) return null; c.hidden = !on; if (!on) c.textContent = ''; toastRefit(); return c; }
  function talkOpen(trip, round, picked) {
    var c = talkChips(true); if (!c) return false;
    var hadFocus = talkOn && talkOn.kbd;
    talkOn = { trip: trip, round: round, picked: picked || null, wait: false, kbd: !!hadFocus };
    TK.menu(trip, round, picked).forEach(function (id) {
      var b = h('button', { type: 'button', class: 'btn sm pressable talk-chip', 'data-talk': id, text: TK.label(id) });
      b.addEventListener('click', function (e) { talkPick(id, kbdClick(e)); });
      c.appendChild(b);
    });
    if (hadFocus) { var f = c.querySelector('button'); if (f) f.focus({ preventScroll: true }); }
    return true;
  }
  function talkEnd() {
    clearTimeout(talkTimer);
    var c = $('talk-chips'), back = !!(c && c.contains(document.activeElement));
    if (talkOn) talkDone[talkOn.trip.id] = 1;
    talkOn = null; talkQ = 0; talkChips(false);
    if (back) { var g = $('btn-go'); if (g) g.focus({ preventScroll: true }); }   /* 칩이 사라지면 큰 단추로 */
  }
  function talkPick(id, kbd) {
    if (!talkOn || talkOn.wait) return false;
    if (id === 'stop') { talkEnd(); return true; }
    var on = talkOn, trip = on.trip, text = TK.answer(trip, id, window.WORLD);
    if (!text) { talkEnd(); return false; }
    on.wait = true; on.kbd = !!kbd || on.kbd;
    talkChips(false);   /* 대답이 떠 있는 동안 칩은 걷는다 (키보드로 골랐으면 다음 차례 첫 칩으로 포커스 — talkOpen) */
    TK.record(S, trip, id, text, Date.now(), todayKey()); save();
    var ms = clamp(2000 + 90 * Array.from(text).length, 2200, 4600);
    bubble(text, ms, 'say'); tapSR(text); expressRow('idle');
    talkTimer = setTimeout(function () {
      if (talkOn !== on) return;
      if (on.round === 1 && talkBase(true)) talkOpen(trip, 2, id); else talkEnd();
    }, ms + 300);
    return true;
  }
  function talkTick() {
    if (!TK || trial) return;
    if (talkOn) { if (!talkBase(true)) talkEnd(); return; }
    var t = talkTrip();
    if (t && talkBase() && badgeOctQuiet() && demoTagShown() && $('oct-bubble') && $('oct-bubble').hidden) { if (++talkQ >= 2) talkOpen(t, 1); }
    else talkQ = 0;
  }
  function talkInit() {
    if (!TK) return;
    setInterval(talkTick, 1000);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && talkOn && !document.querySelector('dialog[open]')) talkEnd(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', talkInit); else talkInit();

  /* ───────────────────────── [12-P] 사진 모드 v0 (docs/PHOTO_AND_FURNITURE.md §1 · DESIGN §16.4) ─────────────────────────
     장면 오른쪽 위 사진기 단추 (#btn-photo, 3D 장면에서만) → 사진 모드: 다른 단추 · 큰 단추 · 문어 말풍선이 숨고, 고른 비율의 테두리 밖이 어두워진다.
     위: [나가기] · 비율 칩 (4:5 → 1:1 → 16:9). 아래: [왼쪽] [오른쪽] [가까이] [멀리] [처음] · [내 사진첩] · 셔터.
     셔터 = 장면 snap() 한 장 (아트 해상도) → 비율대로 자르기 → 정수 배로 키운 PNG → 이 브라우저의 사진첩 (IndexedDB, 저장 기록 S 와 따로 · 100 장).
     방금 찍은 줄: 작은 사진 · [공유] (폰 공유 창 · 안 되면 내려받기) · [저장] (내려받기) · [다시 찍기]. 나가면 들어오기 전 각도 · 줌으로.
     사진은 내 몫이라 문어 기록 · 두뇌 · 저장 S 에 아무것도 남기지 않는다. 포즈 · 필터 · 액자 · 위아래 각도는 나중 */
  var PH = window.PHOTO || null, photoOn = false, photoRatio = '4:5', photoBack = null, photoLast = 0, photoStore = null, photoList = [], photoJustOne = null, photoView = null, photoUndo = null, photoUndoT = 0;
  function photoDb() { if (!photoStore && PH) { var idb = null; try { idb = window.indexedDB || null; } catch (e) { idb = null; } photoStore = PH.store(idb); } return photoStore; }
  function photoCanOpen() { return !!(PH && scene && sceneMode === '3d' && typeof scene.snap === 'function' && !furnMode && !roomJob && !introUp() && !salonActive && !salonRun && !document.querySelector('dialog[open]')); }
  function photoSync() {   /* 사진기 단추: 3D 장면 · 이름을 지은 뒤 · 입장 연출이 아닐 때 */
    var b = $('btn-photo'); if (!b) return;
    var show = !!(PH && sceneMode === '3d' && scene && typeof scene.snap === 'function' && S.octopus.name && !introUp());
    if (b.hidden === show) b.hidden = !show;
    if (photoOn && sceneMode !== '3d') photoClose();
  }
  function photoFrame() {   /* 비율 테두리를 장면 캔버스 위 그 자리에 (아트 px → CSS px) */
    var f = $('photo-frame'), host = $('scene'); if (!f || !host || !scene || !scene.renderer) return;
    var cv = scene.renderer.domElement, st = scene.stats ? scene.stats() : null; if (!cv || !st || !st.target) return;
    var cr = cv.getBoundingClientRect(), hr = host.getBoundingClientRect(), rw = st.target[0], rh = st.target[1], c = PH.crop(rw, rh, photoRatio), sx = cr.width / rw, sy = cr.height / rh;
    f.style.left = Math.round(cr.left - hr.left + c.x * sx) + 'px'; f.style.top = Math.round(cr.top - hr.top + c.y * sy) + 'px';
    f.style.width = Math.round(c.w * sx) + 'px'; f.style.height = Math.round(c.h * sy) + 'px';
    var r = $('photo-ratio'); if (r) { r.textContent = photoRatio; r.setAttribute('aria-label', PH.TEXT.ratio + ' ' + photoRatio); }
  }
  function photoOpen() {
    if (photoOn) return true;
    if (!photoCanOpen()) { furnShake($('btn-photo')); return false; }
    if (talkOn) talkEnd();
    photoBack = { yaw: scene.yaw ? scene.yaw() : 0, k: scene.pan ? scene.pan().k : 0 };
    photoOn = true; document.documentElement.classList.add('photo-on');
    var ui = $('photo-ui'); if (ui) ui.hidden = false;
    var b = $('btn-photo'); if (b) b.setAttribute('aria-pressed', 'true');
    photoJust(null); photoFrame(); photoRefresh();
    var sh = $('photo-shutter'); if (sh) { try { sh.focus({ preventScroll: true }); } catch (e) { sh.focus(); } }
    return true;
  }
  function photoClose() {
    if (!photoOn) return;
    photoOn = false; document.documentElement.classList.remove('photo-on');
    var ui = $('photo-ui'); if (ui) ui.hidden = true;
    if (photoBack && scene) { if (scene.setYaw) scene.setYaw(photoBack.yaw); if (scene.zoomStep) scene.zoomStep(photoBack.k); }
    photoBack = null; photoJust(null);
    var b = $('btn-photo'); if (b) { b.setAttribute('aria-pressed', 'false'); if (!b.hidden) { try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); } } }
  }
  function photoAct(a) {   /* 각도 단추 · 키보드 */
    if (!photoOn || !scene) return;
    var k = scene.pan ? scene.pan().k : 0;
    if (a === 'left' || a === 'right') { if (scene.setYaw) scene.setYaw(PH.yawStep(scene.yaw ? scene.yaw() : 0, a === 'left' ? -1 : 1)); }
    else if (a === 'near' || a === 'far') { if (scene.zoomStep) scene.zoomStep(clamp(k + (a === 'near' ? 2 : -2), 0, 6)); }
    else if (a === 'reset') { if (scene.setYaw) scene.setYaw(0); if (scene.zoomStep) scene.zoomStep(0); }
  }
  function photoRefresh() {   /* 사진첩 목록을 다시 읽어 [내 사진첩] 단추 · 사진첩 창을 맞춘다 */
    var db = photoDb(); if (!db) return Promise.resolve([]);
    return db.all().then(function (list) {
      photoList = list;
      var b = $('photo-album-btn'); if (b) b.setAttribute('aria-label', PH.TEXT.album + ' · ' + PH.countText(list.length));
      if ($('photo-album') && $('photo-album').open) photoGrid();
      return list;
    }).catch(function () { return photoList; });
  }
  function photoN(rec) { var n = photoList.filter(function (r) { return r.day === rec.day && r.at <= rec.at; }).length; return n || 1; }
  function photoFlash() {
    var f = $('photo-flash'); if (!f) return;
    f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
    setTimeout(function () { f.classList.remove('on'); }, 260);
  }
  function photoShoot() {
    if (!photoOn || !scene || typeof scene.snap !== 'function') return false;
    var now = Date.now(); if (!PH.shutterOk(photoLast, now)) return false; photoLast = now;
    var sn = scene.snap(); if (!sn || !sn.canvas) { toast(PH.TEXT.fail); return false; }
    var c = PH.crop(sn.w, sn.h, photoRatio), k = PH.exportK(c.w, c.h), out = document.createElement('canvas');
    out.width = c.w * k; out.height = c.h * k;
    var x = out.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(sn.canvas, c.x, c.y, c.w, c.h, 0, 0, c.w * k, c.h * k);
    photoFlash();
    var rec = PH.makeRec({ at: now, ratio: photoRatio, w: c.w, h: c.h, k: k, place: sceneView() });
    try {
      out.toBlob(function (blob) {   /* PNG 는 찍자마자 만든다 — [공유] 를 누른 바로 그 순간 navigator.share 를 부를 수 있게 (사파리는 늦으면 막는다) */
        if (!blob) { toast(PH.TEXT.fail); return; }
        photoJust({ rec: rec, blob: blob });
        photoKeep(rec, blob);
      }, 'image/png');
    } catch (e) { toast(PH.TEXT.fail); return false; }   /* 남의 그림이 섞여 캔버스가 막힌 경우 */
    return true;
  }
  function photoKeep(rec, blob) {
    var db = photoDb(); if (!db) return;
    db.all().then(function (list) {
      if (!PH.canStore(list.length)) { toast(PH.TEXT.tookFull); return; }
      return db.put(rec, blob).then(function () { return photoRefresh(); }).then(function (l2) {
        toast(db.mem ? PH.TEXT.tookMem : (PH.roomNote(l2.length) || PH.TEXT.took));
      });
    }).catch(function () { toast(PH.TEXT.tookMem); });
  }
  function photoJust(one) {   /* 방금 찍은 줄 (시간 제한 없음 — 다시 찍기 · 나가기 · 새로 찍으면 바뀐다) */
    if (photoJustOne && photoJustOne.url) URL.revokeObjectURL(photoJustOne.url);
    photoJustOne = one; if (one) one.url = URL.createObjectURL(one.blob);
    var row = $('photo-just'), ang = $('photo-angle'), im = $('photo-thumb');
    if (row) row.hidden = !one; if (ang) ang.hidden = !!one;
    if (im) { if (one) im.src = one.url; else im.removeAttribute('src'); }
  }
  function photoFile(rec, blob) { try { return new File([blob], PH.fileName(rec.day, photoN(rec)), { type: 'image/png' }); } catch (e) { return null; } }
  function photoDownload(rec, blob) {
    var url = URL.createObjectURL(blob), a = h('a', { href: url, download: PH.fileName(rec.day, photoN(rec)) });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast(PH.TEXT.saved);
  }
  function photoShare(rec, blob) {   /* §1.7: 공유 창 (글 · 주소 없이 그림만) → 사람이 닫으면 아무 말 없음 → 못 하면 내려받기 */
    if (!rec || !blob) return;
    var f = photoFile(rec, blob);
    if (f && navigator.share && navigator.canShare && navigator.canShare({ files: [f] })) {
      navigator.share({ files: [f], title: PH.TEXT.title }).catch(function (e) { if (e && e.name === 'AbortError') return; photoDownload(rec, blob); });
      return;
    }
    photoDownload(rec, blob);
  }
  /* 내 사진첩 (문어의 추억 앨범과 따로 — 사진은 내 몫) */
  function photoAlbumOpen() {
    var d = $('photo-album'); if (!d) return;
    photoView = null; photoShowView(null);
    photoRefresh().then(function () { photoGrid(); });
    showDialog(d);
  }
  function photoGrid() {
    var g = $('pa-grid'), n = $('pa-count'); if (!g) return;
    Array.prototype.forEach.call(g.querySelectorAll('img[data-url]'), function (i) { URL.revokeObjectURL(i.getAttribute('data-url')); });
    g.textContent = '';
    if (n) n.textContent = photoList.length ? PH.countText(photoList.length) + (PH.roomNote(photoList.length) && photoList.length < PH.MAX ? ' · ' + PH.roomNote(photoList.length) : '') : PH.TEXT.empty;
    var db = photoDb();
    photoList.slice().reverse().forEach(function (rec) {
      var im = h('img', { alt: PH.caption(rec), width: String(Math.min(160, rec.w)), height: String(Math.round(Math.min(160, rec.w) * rec.h / rec.w)) });
      var b = h('button', { type: 'button', class: 'pa-cell pressable', role: 'listitem' }, [im]);
      b.addEventListener('click', function () { photoOpenOne(rec); });
      g.appendChild(b);
      db.get(rec.id).then(function (blob) { if (!blob || !im.isConnected) return; var u = URL.createObjectURL(blob); im.src = u; im.setAttribute('data-url', u); }).catch(function () {});
    });
    var st = $('pa-story-snaps');
    if (isCozyUi() && window.CAVE_UI && typeof CAVE_UI.renderStoryPolaroids === 'function' && g.parentNode) {
      if (!st) { st = h('div', { id: 'pa-story-snaps' }); g.parentNode.insertBefore(st, g.nextSibling); }
      st.hidden = !!photoView;
      CAVE_UI.renderStoryPolaroids(st, S);
    } else if (st) st.hidden = true;
  }
  function photoOpenOne(rec) {
    var db = photoDb(); if (!db) return;
    db.get(rec.id).then(function (blob) { if (!blob) return; photoView = { rec: rec, blob: blob }; photoShowView(photoView); }).catch(function () {});
  }
  function photoShowView(v) {
    var box = $('pa-view'), g = $('pa-grid'), im = $('pa-img'), cap = $('pa-cap'), st = $('pa-story-snaps'); if (!box) return;
    if (im && im.getAttribute('data-url')) { URL.revokeObjectURL(im.getAttribute('data-url')); im.removeAttribute('data-url'); im.removeAttribute('src'); }
    box.hidden = !v; if (g) g.hidden = !!v; if (st) st.hidden = !!v;
    if (!v) return;
    var u = URL.createObjectURL(v.blob); if (im) { im.src = u; im.setAttribute('data-url', u); im.alt = PH.caption(v.rec); }
    if (cap) cap.textContent = PH.caption(v.rec);
    var b = $('pa-back'); if (b) { try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); } }
  }
  function photoDelete() {   /* 확인 창 없이 지우고 4 초 동안 [되돌리기] (§1.9) */
    var v = photoView, db = photoDb(); if (!v || !db) return;
    clearTimeout(photoUndoT); photoUndo = v;
    db.del(v.rec.id).then(function () { photoView = null; photoShowView(null); return photoRefresh(); }).then(function () {
      var nt = $('pa-note'); if (!nt) return;
      nt.hidden = false;
      photoUndoT = setTimeout(function () { photoUndo = null; nt.hidden = true; }, 4000);
      var ub = $('pa-undo'); if (ub) { try { ub.focus({ preventScroll: true }); } catch (e) { ub.focus(); } }
    }).catch(function () {});
  }
  function photoRestore() {
    var u = photoUndo, db = photoDb(); if (!u || !db) return;
    clearTimeout(photoUndoT); photoUndo = null;
    var nt = $('pa-note'); if (nt) nt.hidden = true;
    db.put(u.rec, u.blob).then(function () { return photoRefresh(); }).catch(function () {});
  }
  function photoInit() {
    if (!PH) return;
    var on = function (id, fn) { var b = $(id); if (b) b.addEventListener('click', fn); };
    on('btn-photo', function () { if (photoOn) photoClose(); else photoOpen(); });
    on('photo-x', photoClose);
    on('photo-ratio', function () { photoRatio = PH.nextRatio(photoRatio); photoFrame(); });
    on('photo-shutter', photoShoot);
    on('photo-share', function () { if (photoJustOne) photoShare(photoJustOne.rec, photoJustOne.blob); });
    on('photo-save', function () { if (photoJustOne) photoDownload(photoJustOne.rec, photoJustOne.blob); });
    on('photo-again', function () { photoJust(null); var s = $('photo-shutter'); if (s) s.focus(); });
    on('photo-album-btn', photoAlbumOpen);
    on('pa-share', function () { if (photoView) photoShare(photoView.rec, photoView.blob); });
    on('pa-save', function () { if (photoView) photoDownload(photoView.rec, photoView.blob); });
    on('pa-del', photoDelete);
    on('pa-undo', photoRestore);
    on('pa-back', function () { photoView = null; photoShowView(null); });
    on('pa-close', function () { var d = $('photo-album'); if (d && d.open) d.close(); });
    Array.prototype.forEach.call(document.querySelectorAll('#photo-angle [data-act]'), function (b) { b.addEventListener('click', function () { photoAct(b.getAttribute('data-act')); }); });
    window.addEventListener('keydown', function (e) {   /* 사진 모드: Esc 나가기 · ←→ 옆으로 (내 캐릭터 걷기 대신 — 캡처 단계에서 먼저 받는다) */
      if (!photoOn || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      var a = e.key === 'Escape' ? 'exit' : e.key === 'ArrowLeft' ? 'left' : e.key === 'ArrowRight' ? 'right' : '';
      if (!a) return;
      e.preventDefault(); e.stopPropagation();
      if (a === 'exit') photoClose(); else photoAct(a);
    }, true);
    window.addEventListener('resize', function () { if (photoOn) setTimeout(photoFrame, 60); });
    setInterval(function () { photoSync(); if (photoOn) photoFrame(); }, 1000);
    photoSync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', photoInit); else photoInit();

  /* ───────────────────────── 공개 (§12.3) ───────────────────────── */
  return {
    get state() { return S; },
    save: save, load: load, invite: invite, skip: skip, reveal: reveal,
    renderAll: renderAll, renderStatus: renderStatus, renderScene: renderScene, renderLog: renderLog, renderWall: renderWall, renderAlbum: renderAlbum, renderSouvenirs: renderSouvenirs,
    posterSVG: posterSVG, receiptHTML: receiptHTML, inspectHTML: inspectHTML, openPoster: openPoster, openSettings: openSettings, openLook: openLook, openAlbum: openAlbum, openLog: openLog, dlgDemo: dlgDemo, goRoom: goRoom,
    importEvents: importEvents, exportJSON: exportJSON, importJSON: importJSON,
    oct: oct, walkTo: walkTo, octState: octState, anchors: ANCHORS, placeholders: PH, commitTrip: commitTrip,
    get scene() { return scene; }, dayDiag: function () { return { giftWait: giftWait, logDay: logDay, today: todayKey(), busy: !!busy, tell: !!weekTellT, toast: ($('toast') || {}).className || '' }; },   /* 12-11: 스모크 Q 가 그날 선물 알림이 늦을 때 무엇이 막았는지 적는다 (읽기만) */ get sceneMode() { return sceneMode; }, earnFromPlay: earnFromPlay, dailyGift: dailyGift, setOctColor: setOctColor, setPlayerPart: setPlayerPart, playerParts: playerParts, setPalette: setPalette, weatherFor: weatherFor, itemsFor: itemsFor,
    zoomCycle: zoomCycle,
    sbOpen: sbOpen, sbPlace: sbPlace, sbSync: sbSync,   /* 12-11 계절 상자 — 시험 · 도구 */
    badgeCheck: badgeCheck, badgeTick: badgeTick, badgeClaim: badgeClaim, badgeOpen: function (id) { badgeOpen = id || null; }, talkTick: talkTick, talkPick: talkPick, talkEnd: talkEnd, talkNow: function () { return talkOn ? { trip: talkOn.trip.id, round: talkOn.round, wait: talkOn.wait } : null; }, photoOpen: photoOpen, photoClose: photoClose, photoShoot: photoShoot, photoAct: photoAct, photoNow: function () { return { on: photoOn, ratio: photoRatio, n: photoList.length, just: !!photoJustOne, mem: !!(photoStore && photoStore.mem) }; }, photoRefresh: photoRefresh,   /* 12-11 돌아와서 대화 v0 — 시험 · 도구 */   /* 12-11 배지 v0 — 시험 · 도구 */   /* 12-10: [크게 보기] 한 번 (1× → 1.41× → 2× → 1×) — 설정의 단추 · 시험 · 도구 */
    portraitFor: portraitFor, say: say, get portraitCache() { return Object.keys(PORT.cache); },
    setSeason: setSeasonPref, get ceremony() { return cer.kind; },
    get room() { return roomNow(); }, openMachine: openMachine,   /* 8물결: 놀이방에 있는가 · 오락기 (테스트·도구) */
    get stick() { return { allowed: stk.allowed, input: stk.vec ? { x: stk.vec.x, y: stk.vec.y } : null, pointer: stk.pid != null, keys: Object.keys(stk.keys), sent: stk.sent }; },   /* 11-08 움직이기 (테스트·도구): 발자국 손잡이 상태 — 보이는가 · 지금 장면에 보낸 벡터 · 손가락 · 눌린 키 */
    /* 11-08 톡 한 줄 · 깨어 있는 틈 (테스트·도구 — 화면엔 안 나온다): 지금 톡 하면 나올 줄 · 장면의 톡 처리 그대로 · 쉬는 단계 ('up' | 'awake' | 'nap') */
    tapLine: function () { var L = tapLineNow(); return L ? { text: L.text, full: L.full, by: L.by, part: L.part, src: L.src, trip: L.trip.id } : null; },
    get goResting() { return goRapid(Date.now()) || afterSheet(); },   /* 지금 큰 버튼을 누르면 '연달아 누름' 으로 받지 않는가 (테스트 · 도구가 다음 초대 전에 기다린다) */
    tapOct: tapOct, restPhase: restPhase, get rest() { return rest ? { id: rest.id, left: Math.max(0, Math.round(rest.left)), away: rest.away } : null; },
    /* 몸 색 · 미용실 (docs/SALON.md — 테스트 · 도구, 화면엔 안 나온다): 장면 몸색을 기록에 맞춤 · 미용실 연출 중 표시 (켜면 돌아다니기 · 톡 한 줄 · 쓰다듬기 · 낮잠 들기를 멈추고 몸색 맞춤을 미룸) ·
       ?dev=1 을 직접 붙인 탭인가 */
    applyLook: applyLook, setSalonActive: setSalonActive, get salonActive() { return salonActive; }, get devExplicit() { return DEV_EXPLICIT; },
    /* 미용실 (테스트 · 도구): 거울 단추와 같은 길로 시트 열기 · 병 고르기 · [물어보기] · 남은 연출 감기 · 지금 연출 중인 물음 { id, n(보인 행), face } | null · 행 DOM */
    /* 11-18 식탁 (테스트 · 도구): 단추와 같은 길 · 부엌 result 를 대신 받기 · 지금 연출 { stage, dish, n } | null · 개발용 다음 대답 (?dev=1 을 직접 붙인 탭만) */
    mealDish: mealDish, mealBusy: mealBusy, mealTableTap: mealTableTap, mealCall: mealCall, mealApply: mealApply, octAtTable: octAtTable,
    get meal() { return mealRun ? { stage: mealRun.stage, dish: mealRun.dish, n: mealRun.n } : null; },
    mealNext: function (a) { if (!DEV_EXPLICIT) return false; mealNext = a === 'eat' || a === 'watch' || a === 'stop' || a === 'none' ? a : null; return true; },
    openSalon: openSalon, salonPick: salonPick, salonAsk: salonAsk, salonFinish: salonFinish, renderSalonSheet: renderSalonSheet, salonRowsDOM: salonRowsDOM,
    get salonStage() { return salonRun ? { id: salonRun.ask.id, n: salonRun.n, face: salonRun.face, action: salonRun.st.action, done: salonRun.done } : null; },
    /* 7차 갈래가 밖에 내놓는 것 (테스트 · 도구): 제 표시 줄 바로 아래에 '이름: 값,' 줄로 (쉼표까지) */
    /* [7-U] */
    get dayCount() { return dayCount(); },
    get fontFloor() { return { on: FF.on, cost: FF.cost || null, raised: document.querySelectorAll('[data-ff]').length }; },
    get calm() { return { zone: document.documentElement.getAttribute('data-zone'), cardUp: cardUpSync(), purse: CARDUP.purse, goRect: goRect(), shown: ANN.n, held: !!ANN.held }; }, toast: toast,   /* 11-28 P0 (tools/test-ui-calm-live.js) */

    /* [7-T] */
    recipeEat: recipeEat, recipesUnlocked: recipesUnlocked, cookServe: cookServeTest, cookCtx: cookCtx,
    cookMsgTest: function (d) { if (!isObj(d)) return false; if (d.ppolCook === 'serve') cookServeMsg(d); else if (d.ppolCook === 'result') mealDish(d); else return false; return true; },
    get mealClose() { return mealClose ? { dish: mealClose.dish, eaten: mealClose.eaten.slice(), line: mealClose.line } : null; },

    /* [7-P] */
    wardrobe: wardrobe, wearing: wearing, itemThumb: itemThumb, ownItem: ownItem, isOwned: isOwned, tryOn: tryOn, tryOff: tryOff, trying: trying, wear: wear, salonCatalogue: salonCatalogue, salonBuy: salonBuy,

    /* [7-W] */
    goPlace: goPlace, travelOpen: travelOpen,
    goInside: goInside, goOutside: goOutside, get inside() { return insideNow(); },

    /* [7-V] */

    /* [7-S] */
    openShop: openShop, shopGo: shopGo, shopStock: shopStock, shopSync: shopSync, beachPick: beachPick, beachSync: beachSync, get beachLeft() { return beachLeft(); }, salonOpen: salonOpen, get shopList() { return LST ? { id: LST.o.id, card: !!LST.card, cart: Object.assign({}, LST.cart), total: listTotal(), msg: LST.msg, done: !!LST.done } : null; }, shopListOpen: shopListOpen, listOpen: listOpen, listClose: listClose,
    get shopRoom() { return { key: room.key, basket: Object.keys(room.basket), tried: Object.keys(room.basket).filter(function (k) { return room.basket[k].tried; }), card: room.card ? room.card.className : null }; },

    /* [7-C] */
    get homeWaiting() { return homeWaitOn; },   /* 11-24 (테스트 · 도구): 캐릭터가 밖이라 귀가 장면을 미루는 중인가 */
    openCafe: openCafe, openRecords: openRecords, cafeStand: cafeStand, cafeSeatTap: cafeSeatTap, cafeCounterTap: cafeCounterTap, cafePlateTap: cafePlateTap,
    get cafe() { return { seated: cafeSeated, ask: cafeAsk, stage: cafeRoom.stage, card: cafeRoom.card, lp: cafeLp.id, sound: cafeLp.sound, music: window.CAFE_MUSIC ? CAFE_MUSIC.state() : null }; },   /* 카페 (테스트 · 도구): 앉았는가 · 묻는 메뉴 · 올린 판 · 소리가 나는가 */

    /* [7-N] */
    npcSay: npcSay, npcSync: npcSync, npcResident: npcResident, npcTap: npcTap, openStory: openStory, storyIntro: storyIntro,
    get npc() { return npcNow ? { id: npcNow.ln.id, key: npcNow.ln.key, n: npcNow.ln.n, i: npcNow.i, tag: npcNow.ln.tag, text: npcNow.ln.bubbles[npcNow.i] } : null; },   /* 지금 떠 있는 마을 문어의 말 (테스트 · 도구) */

    /* [12-F] 이웃과의 사이 (12-12) */
    friendOpen: openFriend, friendRender: renderFriend, friendCan: frCan, friendGive: frGive, friendClaim: frClaim, friendRead: frRead,
    get friend() { return FS ? { fav: FS.fav(S, todayKey(), frCan()), view: FS.view(S, todayKey()), unread: FS.unreadAll(S), summary: FS.summary(S) } : null; },

    /* [12-G] 채집 · 텃밭 · 달력 (12-14 · Phase 3) */
    gatherOpen: openGather, gatherCast: gatherCast, gatherTake: gatherTake, gatherRender: renderGather, gatherHold: gatherHold,
    gatherBarPos: function () { return gBarPos; },
    gatherSetPin: function (p) { if (typeof p === 'number' && isFinite(p)) { gBarPos = clamp(p, 0, 100); var pin = $('gather-pin'); if (pin) pin.style.left = gBarPos.toFixed(1) + '%'; } return gBarPos; },
    farmOpen: openFarm, farmRender: renderFarm, calOpen: openCal, calRender: renderCal,
    villageGo: function (k) { return scene && typeof scene.villageGo === 'function' ? Promise.resolve(scene.villageGo(k)) : Promise.resolve(false); },   /* 시험 · 도구: 채집 자리까지 걷기 (없으면 false) */
    get gather() { return GA ? { act: gAct, step: gStep, res: gRes, view: GA.view(S, todayKey()), summary: GA.summary(S), codex: GA.codex(S) } : null; },
    questOpen: openQuestSheet, tutSync: tutSync, toggleRide: toggleRide, setLookStyle: setLookStyle, openKnapsack: openKnapsack, closeKnapsack: closeKnapsack, openBag: openBagDirect, openCave: openCave,

    /* [7-F] */
    contestOpen: function () { return ctOpenNow(); }, contestNotOpenNote: function () { return ctNotOpenNote(); },   /* 11-24: V 의 공연장 문이 닫힌 날엔 걷지 않고 바로 한 줄을 띄우게 */
    openContest: openContest, contestEnter: function () { ctEnter(null); }, contestSkip: ctEnd, contestStageTap: function () { return ctStageTap(); }, contestLiveEnter: function () { ctLiveEnter(null); }, contestLiveSkip: function () { if (ctL) ctLiveEnd(ctL); }, get contestLive() { return ctL ? { stage: ctL.stage, n: ctL.n } : null; },
    get contestStage() { return ctRun ? { stage: CT_STEPS[ctRun.i] ? CT_STEPS[ctRun.i][0] : null, n: CT_STEPS[ctRun.i] ? CT_STEPS[ctRun.i][1] : 0, i: ctRun.i } : null; },   /* 11-21 주말 콘테스트 (테스트 · 도구): 무대 단추와 같은 길 · 나가기 · 쇼 넘기기 · 지금 쇼 단계 */

    r7: true
  };
})();
