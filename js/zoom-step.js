/* ============================================================
   뽈뽈 문어 — js/zoom-step.js (전역 ZOOMSTEP · DOM 없음)
   설정 › 화면의 [크게 보기] · [가운데로] 가 쓰는 셈 (§INTERIOR_MODE §3.5).

   - [크게 보기] 는 핀치를 못 하는 사람을 위한 길이다 (WCAG 2.5.1): 1× → 1.41× → 2× → 1× 로 돈다.
     1.41 은 장면이 실제로 멈추는 줌 칸 (2^(1/6) 의 3칸 = 1.41×) 이라 '보이는 배율' 과 '멈춘 배율' 이 같다.
   - 장면의 zoomTo(n) 는 배율이 아니라 아트px/m (N) 을 받는다. 지금 N 과 배율에서 1× 의 N 을 되돌려 (n / zoom)
     목표 배율의 N 을 만든다. 나눗셈이 이상하면 0 (아무 것도 안 함).
   ============================================================ */
var ZOOMSTEP = (function () {
  'use strict';

  var CHIP = [1, 1.41, 2];   /* 도는 셋 — 순서대로 */

  /* 지금 배율 → 다음 배율. 1.2 아래면 1.41 · 1.7 아래면 2 · 그 밖엔 1 (어중간한 값도 가장 가까운 다음 칸으로) */
  function next(f) {
    f = +f;
    if (!(f > 0)) f = 1;
    if (f < 1.2) return CHIP[1];
    if (f < 1.7) return CHIP[2];
    return CHIP[0];
  }

  /* 장면의 pan() ({ n, zoom }) 과 목표 배율 → zoomTo 에 넣을 N (아트px/m, 정수). 못 셈하면 0 */
  function targetN(pan, factor) {
    if (!pan || !(pan.n > 0) || !(pan.zoom > 0) || !(factor > 0)) return 0;
    var n = Math.round(pan.n / pan.zoom * factor);
    return n > 0 ? n : 0;
  }

  /* 지금 배율이 칸 위인가 (읽어 주기 · 시험용). 칸과 2 % 안이면 그 칸 */
  function at(f) {
    f = +f; if (!(f > 0)) return 0;
    for (var i = 0; i < CHIP.length; i++) { if (Math.abs(f - CHIP[i]) <= CHIP[i] * 0.02) return CHIP[i]; }
    return 0;
  }

  return { CHIP: CHIP, next: next, targetN: targetN, at: at };
})();
