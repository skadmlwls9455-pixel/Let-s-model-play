/* ============================================================
   뽈뽈 문어 — js/keep-save.js (전역 KEEPSAVE · DOM 없음)
   기록 지키기 (12-11 · 점검 rel-02).

   - 아이폰 사파리는 한동안 안 연 사이트의 기록 (localStorage) 을 지울 수 있다.
     홈 화면에 올린 앱은 사파리와 기록이 따로라 처음엔 새 문어로 시작한다.
   - ask(): 브라우저에 '이 기록은 지우지 말아 줘' 를 한 번 부탁한다 (navigator.storage.persist).
     크롬 · 사파리는 묻는 창 없이 스스로 정한다. 파이어폭스는 묻는 창을 띄우므로 부탁하지 않는다.
   - line(): 설정 › 기록 아래 한 줄 (아이폰에서만). tipDue(): 한 번만 띄우는 알림을 띄울 때인가.
   부르는 쪽은 js/app.js (save · 설정 시트 · boot). 실패해도 게임은 그대로 — 절대 throw 하지 않는다.
   ============================================================ */
var KEEPSAVE = (function () {
  'use strict';

  var TEXT = {
    safari: '아이폰 사파리는 한동안 안 열면 기록을 지울 수 있어. 가끔 내보내기를 해 두면 안전해.',
    home: '홈 화면 앱은 사파리와 기록이 따로야. 사파리에서 키우던 문어는 사파리에서 내보낸 파일을 여기서 불러오면 돼.',
    tip: '아이폰은 한동안 안 열면 기록이 지워질 수 있어. 설정 › 기록에서 내보내기를 해 두면 안전해.'
  };
  var TIP_DAYS = 2;   /* 함께한 날이 이만큼 쌓인 뒤에 한 번 (첫날엔 안 띄운다 — 이름 짓기 · 첫 산책 알림과 겹치지 않게) */

  function ua(nav) { return String((nav && nav.userAgent) || ''); }
  /* 아이폰 · 아이패드 (아이패드 사파리는 맥처럼 보이므로 터치 점 수로 가른다). 아이폰의 다른 브라우저도 같은 엔진이라 같다 */
  function isIOS(nav) {
    if (!nav) return false;
    if (/iPhone|iPad|iPod/.test(ua(nav))) return true;
    return nav.platform === 'MacIntel' && (nav.maxTouchPoints | 0) > 1;
  }
  /* 홈 화면에서 연 앱인가 */
  function isStandalone(win) {
    if (!win) return false;
    if (win.navigator && win.navigator.standalone === true) return true;
    try { return !!(win.matchMedia && win.matchMedia('(display-mode: standalone)').matches); } catch (e) { return false; }
  }
  /* persist() 가 사람에게 묻는 창을 띄우는 브라우저 (파이어폭스 — 아이폰의 파이어폭스는 'FxiOS' 라 여기 안 걸린다) */
  function prompts(nav) { return /Firefox\//.test(ua(nav)) && !isIOS(nav); }

  var state = 'unknown';   /* unknown · asking · granted · denied · unsupported · skipped */

  /* 한 번만 부탁한다. 결과는 state 에 → Promise<state> */
  function ask(nav) {
    if (state !== 'unknown') return Promise.resolve(state);
    var st = nav && nav.storage;
    if (!st || typeof st.persist !== 'function') { state = 'unsupported'; return Promise.resolve(state); }
    if (prompts(nav)) { state = 'skipped'; return Promise.resolve(state); }
    state = 'asking';
    var already = typeof st.persisted === 'function' ? st.persisted() : Promise.resolve(false);
    return Promise.resolve(already).then(function (on) { return on ? true : st.persist(); })
      .then(function (on) { state = on ? 'granted' : 'denied'; return state; }, function () { state = 'denied'; return state; });
  }
  function kept() { return state === 'granted'; }

  /* 설정 › 기록 아래 한 줄. o = { ios, standalone, kept } → 글 또는 '' */
  function line(o) {
    o = o || {};
    if (!o.ios) return '';
    if (o.standalone) return TEXT.home;
    return o.kept ? '' : TEXT.safari;
  }
  /* 한 번만 뜨는 알림을 띄울 때인가. o = { ios, standalone, kept, days, shown } */
  function tipDue(o) {
    o = o || {};
    return !!o.ios && !o.standalone && !o.kept && !o.shown && (o.days | 0) >= TIP_DAYS;
  }

  function reset() { state = 'unknown'; }   /* 시험용 */

  return { TEXT: TEXT, TIP_DAYS: TIP_DAYS, isIOS: isIOS, isStandalone: isStandalone, prompts: prompts, ask: ask, kept: kept, state: function () { return state; }, line: line, tipDue: tipDue, reset: reset };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = KEEPSAVE;
