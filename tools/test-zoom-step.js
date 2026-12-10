#!/usr/bin/env node
/* tools/test-zoom-step.js — [크게 보기] 셈 (js/zoom-step.js · 전역 ZOOMSTEP) 검사. node 만 쓴다 (의존성 없음). 실패하면 exit 1.
 *
 *   12-10: 설정 › 화면 › [크게 보기] 는 1× → 1.41× → 2× → 1× 로 돈다 (INTERIOR_MODE §3.5 · WCAG 2.5.1).
 *   장면의 zoomTo(n) 는 배율이 아니라 아트px/m (N) 을 받으므로, 지금 N · 배율에서 1× 의 N 을 되돌려 (n / zoom)
 *   목표 배율의 N 을 만드는 셈이 맞는지 본다.
 */
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');
var SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'zoom-step.js'), 'utf8');
var fails = 0, passes = 0;
function check(c, m) { if (c) passes++; else { fails++; console.error('  FAIL ' + m); } }

var ctx = {};
vm.createContext(ctx);
vm.runInContext(SRC + '\n;this.ZOOMSTEP = ZOOMSTEP;', ctx);
var Z = ctx.ZOOMSTEP;

/* 1. 칸 셋 */
check(Array.isArray(Z.CHIP) && Z.CHIP.length === 3, 'CHIP 은 셋');
check(Z.CHIP[0] === 1 && Z.CHIP[1] === 1.41 && Z.CHIP[2] === 2, 'CHIP = 1 · 1.41 · 2');

/* 2. 도는 차례 · 어중간한 값도 가장 가까운 다음 칸 */
check(Z.next(1) === 1.41, '1 → 1.41');
check(Z.next(1.41) === 2, '1.41 → 2');
check(Z.next(2) === 1, '2 → 1 (처음으로)');
check(Z.next(1.11) === 1.41, '1.11 → 1.41 (칸 사이)');
check(Z.next(1.26) === 2, '1.26 → 2 (1.2 넘으면 다음 칸)');
check(Z.next(1.78) === 1, '1.78 → 1 (1.7 넘으면 처음)');
check(Z.next(1.59) === 2, '1.59 → 2');
check(Z.next(0) === 1.41 && Z.next(NaN) === 1.41 && Z.next('') === 1.41, '모르는 배율은 1 로 보고 1.41');

/* 3. targetN: 1× 의 N 을 되돌려 목표 배율로 (정수) */
var pan1 = { n: 34, zoom: 1 };            /* 방 안 기본 (1× · 34 아트px/m) */
check(Z.targetN(pan1, 1.41) === Math.round(34 * 1.41), '1× 34 → 1.41× 는 48 (34 × 1.41)');
check(Z.targetN(pan1, 2) === 68, '1× 34 → 2× 는 68');
var pan2 = { n: 48, zoom: 1.41 };          /* 1.41× 에서 한 번 더 → 2× */
check(Z.targetN(pan2, 2) === 68, '1.41× 48 → 2× 는 68 (되돌린 1× = 34)');
var pan3 = { n: 54, zoom: 2 };             /* 2× 에서 처음으로 */
check(Z.targetN(pan3, 1) === 27, '2× 54 → 1× 는 27');
check(Z.targetN(pan2, 1) === 34, '1.41× 48 → 1× 는 34');

/* 4. 나눗셈이 이상하면 0 (아무 것도 안 함) */
check(Z.targetN(null, 1.41) === 0, 'pan 없음 → 0');
check(Z.targetN({ n: 0, zoom: 1 }, 1.41) === 0, 'N 0 → 0');
check(Z.targetN({ n: 34, zoom: 0 }, 1.41) === 0, '배율 0 → 0');
check(Z.targetN(pan1, 0) === 0, '목표 배율 0 → 0');
check(Z.targetN(pan1, -2) === 0, '음수 배율 → 0');

/* 5. at: 지금 배율이 칸 위인가 (읽어 주기 · 시험용, 2 % 안) */
check(Z.at(1) === 1 && Z.at(1.41) === 1.41 && Z.at(2) === 2, '칸 위');
check(Z.at(1.405) === 1.41, '2 % 안은 그 칸');
check(Z.at(1.6) === 0, '칸 사이는 0');

if (fails) { console.error('\ntest-zoom-step: ' + passes + ' passed, ' + fails + ' failed'); process.exit(1); }
console.log('test-zoom-step: ' + passes + ' passed, 0 failed');
