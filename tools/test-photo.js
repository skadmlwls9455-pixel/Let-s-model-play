#!/usr/bin/env node
/* tools/test-photo.js - 사진 모드 v0 (js/photo.js) 시험. node 만, 의존성 없음. 실패하면 exit 1.
 *
 *   node tools/test-photo.js          (-v: 통과한 검사도 한 줄씩)
 *
 *    0 불러오기: module.exports + 전역 PHOTO · DOM / Math.random / 네트워크 / 저장 기록(S) 손대지 않음 · 앱 연결 (index.html · app.js · scene3d snap)
 *    1 비율 · 자르기: 세 비율 차례 · 가운데 정수 사각형 · 장면 안
 *    2 내보낼 배수 · 파일 이름 (이름 없음) · 한 줄 설명
 *    3 기록: makeRec · validRec · normalize (엉터리 · 같은 id · 순서 · 100장 넘어도 안 지움)
 *    4 셔터 간격 · 옆으로 돌리기 15° · 사진첩 쪽지 (분모 없음)
 *    5 보관함: IndexedDB 없으면 메모리 (.mem) · 넣기 · 꺼내기 · 지우기 · 되돌리기
 *    6 글: 감정 말 · 이모지 · 기호 없음
 */
'use strict';
var fs = require('fs');
var path = require('path');

var ROOT = path.resolve(__dirname, '..');
var VERBOSE = process.argv.indexOf('-v') >= 0;
var passes = 0, failures = 0;
function check(ok, label) { if (ok) { passes++; if (VERBOSE) console.log('  ok  ' + label); } else { failures++; console.log('  FAIL ' + label); } }
async function section(name, fn) { console.log('== ' + name); try { await fn(); } catch (e) { failures++; console.log('  FAIL (던짐) ' + (e && e.stack || e)); } }

var SRC = fs.readFileSync(path.join(ROOT, 'js', 'photo.js'), 'utf8');
var P = require(path.join(ROOT, 'js', 'photo.js'));
var HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
var APPJS = fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8');
var SCENE = fs.readFileSync(path.join(ROOT, 'js', 'scene3d.js'), 'utf8');
var EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

(async function () {
  await section('0 불러오기', function () {
    check(P && typeof P.crop === 'function' && typeof P.store === 'function', 'module.exports 로 불러진다');
    var code = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    check(!/document\.|Math\.random|fetch\(|XMLHttpRequest|localStorage/.test(code), 'DOM · 난수 · 네트워크 · localStorage 없음');
    check(/root\.PHOTO = API/.test(SRC), '전역 PHOTO');
    var si = HTML.indexOf('src="js/photo.js"'), ai = HTML.indexOf('src="js/app.js"');
    check(si > 0 && si < ai, 'index.html: photo.js 가 app.js 앞에');
    ['btn-photo', 'photo-ui', 'photo-frame', 'photo-flash', 'photo-x', 'photo-ratio', 'photo-angle', 'photo-just', 'photo-thumb', 'photo-share', 'photo-save', 'photo-again', 'photo-album-btn', 'photo-shutter',
      'photo-album', 'pa-count', 'pa-grid', 'pa-view', 'pa-img', 'pa-cap', 'pa-share', 'pa-save', 'pa-del', 'pa-back', 'pa-close', 'pa-note', 'pa-undo'].forEach(function (id) {
      check(HTML.indexOf('id="' + id + '"') > 0, 'index.html 에 #' + id);
    });
    ['left', 'right', 'near', 'far', 'reset'].forEach(function (a) { check(HTML.indexOf('data-act="' + a + '"') > 0, '각도 단추 ' + a); });
    check(/<button[^>]*id="btn-photo"[^>]*hidden/.test(HTML), '사진기 단추는 처음엔 숨김 (3D · 이름 뒤에만)');
    check(/snap: function \(\)/.test(SCENE), 'scene3d 에 snap()');
    check(/photoOpen: photoOpen/.test(APPJS) && /photoShoot: photoShoot/.test(APPJS), 'APP 에 사진 모드 시험 문');
    check(!/S\.photos|S\.user\.photos/.test(APPJS), '저장 기록 S 에 사진을 적지 않는다');
  });

  await section('1 비율 · 자르기', function () {
    check(P.RATIOS.map(function (r) { return r.id; }).join() === '4:5,1:1,16:9', '비율 세 가지');
    check(P.nextRatio('4:5') === '1:1' && P.nextRatio('1:1') === '16:9' && P.nextRatio('16:9') === '4:5' && P.nextRatio('x') === '4:5', '비율 차례 (돌아온다)');
    [[320, 240], [240, 320], [427, 240], [180, 390], [1, 1]].forEach(function (s) {
      P.RATIOS.forEach(function (r) {
        var c = P.crop(s[0], s[1], r.id), ok = c.x >= 0 && c.y >= 0 && c.x + c.w <= s[0] && c.y + c.h <= s[1] && c.w >= 1 && c.h >= 1 && [c.x, c.y, c.w, c.h].every(Number.isInteger);
        var near = Math.abs(c.w / c.h - r.w / r.h) <= (1 / c.h + 1 / c.w) * (r.w / r.h) + 0.02 || s[0] < 4;
        var full = c.w === s[0] || c.h === s[1];
        check(ok && near && full, '자르기 ' + s.join('×') + ' ' + r.id + ' → ' + [c.x, c.y, c.w, c.h].join(','));
      });
    });
    var c = P.crop(320, 240, '1:1'); check(c.x === 40 && c.y === 0 && c.w === 240, '가운데');
  });

  await section('2 배수 · 파일 이름 · 한 줄', function () {
    check(P.exportK(240, 300) === 4 && P.exportK(192, 240) === 4, '긴 변 240 이상: 4 배는 지킨다');
    check(P.exportK(100, 125) === 8 && P.exportK(160, 90) === 6, '긴 변 1080 을 넘지 않는 정수 배');
    check(P.fileName('2026-12-11', 3) === 'ppolppol_2026-12-11_3.png' && P.fileName('엉터리', 0) === 'ppolppol_photo_1.png', '파일 이름 (이름 · 문어 이름 없음)');
    var at = new Date(2026, 11, 11, 21, 5).getTime();
    check(P.caption({ at: at, place: 'attic' }) === '12월 11일 밤 · 다락' && P.caption({ at: at, place: '?' }) === '12월 11일 밤' && P.caption(null) === '', '한 줄: 날짜 · 때 · 곳');
    check(P.timeWord(5) === '새벽' && P.timeWord(8) === '아침' && P.timeWord(13) === '낮' && P.timeWord(18) === '저녁' && P.timeWord(23) === '밤', '때 낱말');
  });

  await section('3 기록', function () {
    var at = new Date(2026, 11, 11, 9).getTime(), r = P.makeRec({ at: at, ratio: '1:1', w: 240, h: 240, k: 4, place: 'loft' });
    check(P.validRec(r) && r.day === '2026-12-11' && r.ratio === '1:1' && r.place === 'loft' && r.by === 'user', 'makeRec');
    check(P.makeRec({ at: at, ratio: 'x', place: 'nope' }).ratio === '4:5' && P.makeRec({ at: at, place: 'nope' }).place === '', '모르는 비율 · 곳은 기본값');
    check(!P.validRec({ id: 'x1', at: 1, w: 1, h: 1 }) && !P.validRec({ id: 'ph_a', at: 0, w: 1, h: 1 }) && !P.validRec(null), '엉터리 기록은 아님');
    var a = P.makeRec({ id: 'a', at: 3, w: 1, h: 1 }), b = P.makeRec({ id: 'b', at: 1, w: 1, h: 1 }), b2 = Object.assign({}, b, { at: 2 });
    var n = P.normalize([a, null, { id: 'bad' }, b, b2]);
    check(n.map(function (x) { return x.id; }).join() === 'ph_b,ph_a', 'normalize: 엉터리 · 같은 id 빼고 찍은 순서');
    var many = []; for (var i = 0; i < 130; i++) many.push(P.makeRec({ id: 'm' + i, at: 10 + i, w: 1, h: 1 }));
    check(P.normalize(many).length === 130, '100 장이 넘어도 저절로 지우지 않는다');
    check(P.normalize('x').length === 0, '배열 아님 → 빈 목록');
  });

  await section('4 셔터 · 돌리기 · 쪽지', function () {
    check(P.shutterOk(0, 1000) && !P.shutterOk(1000, 1399) && P.shutterOk(1000, 1400), '셔터: 400 ms 안의 두 번째는 무시');
    check(P.yawStep(0, 1) === 15 && P.yawStep(0, -1) === -15 && P.yawStep(350, 1) === 360 && P.yawStep(7, 1) === 15, '옆으로 15° 계단 (감지 않음)');
    check(P.canStore(99) && !P.canStore(100), '100 장까지');
    check(P.roomNote(10) === '' && P.roomNote(95) === '사진첩 자리 5장 남았어' && P.roomNote(100) === P.TEXT.tookFull, '쪽지: 90 장부터');
    check(!/\d+\s*\/\s*\d+|%/.test(P.roomNote(95) + P.countText(42)), '분모 · % 없음');
  });

  await section('5 보관함 (메모리)', async function () {
    var s = P.store(null);
    check(s.mem === true, 'IndexedDB 없으면 메모리');
    var r1 = P.makeRec({ id: 'x1', at: 5, w: 4, h: 5 }), r2 = P.makeRec({ id: 'x2', at: 9, w: 4, h: 5 });
    await s.put(r2, 'B2'); await s.put(r1, 'B1');
    var all = await s.all();
    check(all.map(function (r) { return r.id; }).join() === 'ph_x1,ph_x2', '넣기 · 찍은 순서로 꺼내기');
    check(await s.get('ph_x1') === 'B1' && await s.get('ph_zz') === null, '그림 꺼내기');
    await s.del('ph_x1');
    check((await s.all()).length === 1 && await s.get('ph_x1') === null, '지우기');
    await s.put(r1, 'B1');
    check((await s.all()).length === 2, '되돌리기 (다시 넣기)');
    var broken = { open: function () { throw new Error('no'); } }, s2 = P.store(broken);
    await s2.put(r1, 'B1');
    check(s2.mem === true && (await s2.all()).length === 1, 'IndexedDB 가 안 열리면 메모리로 바꾼다 (.mem)');
  });

  await section('6 글', function () {
    var txt = Object.keys(P.TEXT).map(function (k) { return P.TEXT[k]; }).join(' ');
    check(!EMOJI.test(txt) && !/[★♥♡✓✔→←]/.test(txt), '이모지 · 기호 없음');
    check(!/기뻐|행복|슬퍼|좋아해|사랑/.test(txt), '문어 감정 말 없음');
  });

  console.log((failures ? 'FAILED: ' : '') + passes + ' passed, ' + failures + ' failed');
  process.exit(failures ? 1 : 0);
})();
