/* js/photo.js — 사진 모드 v0 (docs/PHOTO_AND_FURNITURE.md §1 · DESIGN §16.4). 전역 PHOTO. DOM · 저장(S) · 난수 · 네트워크 없음.
 * 사진은 내가 찍는다 (문어 몫이 아니다 — PLAYER_PROGRESSION 원칙 9). 그래서 저장 기록 S 에는 아무것도 적지 않고,
 * 이 브라우저의 IndexedDB 'ppolppol_photos' 에만 둔다 (우리 서버로 올리지 않는다 · 계정 없음 · 파일 이름에 이름 없음).
 * v0 에 있는 것: 비율 세 가지 (4:5 · 1:1 · 16:9) · 옆으로 돌리기 · 가까이 · 처음 · 셔터 · 공유 · 저장 · 내 사진첩 100장.
 * v0 에 없는 것 (나중): 위아래 각도 · 포즈 · 필터 · 액자 · 구도 프리셋 · 셔터 소리.
 * 여기 있는 건 계산과 사진첩 보관함뿐이다. 화면은 app.js [12-P], 장면 한 장은 scene3d snap(). */
(function (root) {
  'use strict';

  var RATIOS = [{ id: '4:5', w: 4, h: 5 }, { id: '1:1', w: 1, h: 1 }, { id: '16:9', w: 16, h: 9 }];
  var MAX = 100, WARN = 90, YAW_STEP = 15, LONG = 1080, MIN_K = 4, GAP_MS = 400;
  var DB = 'ppolppol_photos', STORE = 'photos';
  var PLACES = { attic: '다락', loft: '위층', play: '놀이방', yard: '마당', exterior: '바깥' };

  var TEXT = {
    open: '사진 찍기', exit: '나가기', shutter: '찍기', ratio: '비율',
    left: '왼쪽', right: '오른쪽', near: '가까이', far: '멀리', reset: '처음',
    share: '공유', saveFile: '저장', close: '닫기', again: '다시 찍기', album: '내 사진첩', del: '지우기', undo: '되돌리기',
    took: '찍었어. 사진첩에 넣었어.', tookFull: '사진첩이 꽉 찼어. 공유나 저장은 돼.', tookMem: '이 브라우저는 사진첩을 못 남겨. 공유나 저장은 돼.',
    saved: '저장했어.', deleted: '지웠어', empty: '아직 찍은 사진이 없어.', fail: '이번 장면은 사진으로 못 남겼어.',
    pressHold: '사진을 꾹 눌러 저장해 줘.', title: '뽈뽈 문어'
  };

  function ratioOf(id) { for (var i = 0; i < RATIOS.length; i++) if (RATIOS[i].id === id) return RATIOS[i]; return RATIOS[0]; }
  function nextRatio(id) { for (var i = 0; i < RATIOS.length; i++) if (RATIOS[i].id === id) return RATIOS[(i + 1) % RATIOS.length].id; return RATIOS[0].id; }

  /* 장면 아트 해상도 rw × rh 안에서 비율 id 에 맞는 가장 큰 사각형, 가운데 (정수 아트 px) */
  function crop(rw, rh, id) {
    rw = Math.max(1, rw | 0); rh = Math.max(1, rh | 0);
    var r = ratioOf(id), w = rw, h = Math.floor(rw * r.h / r.w);
    if (h > rh) { h = rh; w = Math.floor(rh * r.w / r.h); }
    w = Math.max(1, w); h = Math.max(1, h);
    return { x: Math.floor((rw - w) / 2), y: Math.floor((rh - h) / 2), w: w, h: h };
  }
  /* 내보낼 정수 배 (§1.7): 긴 변이 1080 px 를 넘지 않는 가장 큰 배, 그래도 4 배는 지킨다 */
  function exportK(w, h) { var l = Math.max(1, w | 0, h | 0); return Math.max(MIN_K, Math.floor(LONG / l)); }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(at) { var d = new Date(at); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  /* 파일 이름: ppolppol_2026-12-11_3.png (내 이름 · 문어 이름 없음) */
  function fileName(day, n) { return 'ppolppol_' + (/^\d{4}-\d\d-\d\d$/.test(day) ? day : 'photo') + '_' + Math.max(1, n | 0) + '.png'; }
  function timeWord(h) { h = h | 0; return h < 6 ? '새벽' : h < 11 ? '아침' : h < 17 ? '낮' : h < 20 ? '저녁' : '밤'; }
  /* 크게 볼 때 한 줄: "12월 11일 밤 · 다락" */
  function caption(rec) {
    if (!rec || !(rec.at > 0)) return '';
    var d = new Date(rec.at), s = (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + timeWord(d.getHours());
    var p = PLACES[rec.place]; return p ? s + ' · ' + p : s;
  }
  function placeName(id) { return PLACES[id] || ''; }

  /* 한 장의 기록 (그림은 따로 Blob). 모르는 칸은 버리지 않는다 */
  function validRec(r) { return !!(r && typeof r === 'object' && typeof r.id === 'string' && /^ph_[\w-]{1,40}$/.test(r.id) && r.at > 0 && r.w > 0 && r.h > 0); }
  function makeRec(o) {
    o = o || {};
    var at = o.at > 0 ? o.at : Date.now(), r = ratioOf(o.ratio);
    return { id: 'ph_' + (o.id || at.toString(36)), at: at, day: dayKey(at), ratio: r.id, w: o.w | 0, h: o.h | 0, k: o.k | 0, place: PLACES[o.place] ? o.place : '', by: 'user' };
  }
  /* 사진첩 목록: 엉터리 · 같은 id 는 빼고, 찍은 순서 (오래된 것 먼저). 저절로 지우지 않는다 — 100 장이 넘게 들어 있어도 그대로 둔다 */
  function normalize(list) {
    var seen = {}, out = [];
    (Array.isArray(list) ? list : []).forEach(function (r) { if (validRec(r) && !seen[r.id]) { seen[r.id] = 1; out.push(r); } });
    out.sort(function (a, b) { return a.at - b.at || (a.id < b.id ? -1 : 1); });
    return out;
  }
  function canStore(n) { return (n | 0) < MAX; }
  /* 사진첩 쪽지 (90 장부터 · 꽉 참) — 분모 없이 */
  function roomNote(n) { n = n | 0; if (n >= MAX) return TEXT.tookFull; if (n >= WARN) return '사진첩 자리 ' + (MAX - n) + '장 남았어'; return ''; }
  function countText(n) { return '사진 ' + Math.max(0, n | 0) + '장'; }
  /* 셔터 연달아 누름 (§1.6): 400 ms 안의 두 번째는 무시 — 1 초에 2.5 번까지만 번쩍 */
  function shutterOk(last, now) { return !(last > 0) || now - last >= GAP_MS; }
  /* 옆으로 돌리기 단추: 15° 계단으로 한 칸 (장면 setYaw 는 끝이 없다 — 감지 않아야 이징이 한 바퀴 빙 돌지 않는다) */
  function yawStep(cur, dir) { return Math.round(((+cur || 0) + (dir < 0 ? -YAW_STEP : YAW_STEP)) / YAW_STEP) * YAW_STEP; }

  /* ── 사진첩 보관함: IndexedDB (안 되면 이번에만 메모리) ── */
  function memStore() {
    var m = {};
    return {
      mem: true,
      all: function () { return Promise.resolve(normalize(Object.keys(m).map(function (k) { return m[k].rec; }))); },
      get: function (id) { return Promise.resolve(m[id] ? m[id].blob : null); },
      put: function (rec, blob) { m[rec.id] = { rec: rec, blob: blob }; return Promise.resolve(true); },
      del: function (id) { delete m[id]; return Promise.resolve(true); }
    };
  }
  function idbStore(idb) {
    var opened = null;
    function open() {
      if (opened) return opened;
      opened = new Promise(function (res, rej) {
        var q; try { q = idb.open(DB, 1); } catch (e) { rej(e); return; }
        q.onupgradeneeded = function () { var d = q.result; if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: 'id' }); };
        q.onsuccess = function () { res(q.result); };
        q.onerror = function () { rej(q.error); };
        q.onblocked = function () { rej(new Error('blocked')); };
      });
      return opened;
    }
    function tx(mode, fn) {
      return open().then(function (d) {
        return new Promise(function (res, rej) {
          var t = d.transaction(STORE, mode), s = t.objectStore(STORE), out;
          out = fn(s);
          t.oncomplete = function () { res(out && 'result' in out ? out.result : true); };
          t.onerror = t.onabort = function () { rej(t.error); };
        });
      });
    }
    return {
      mem: false,
      all: function () { return tx('readonly', function (s) { return s.getAll(); }).then(function (rows) { return normalize((rows || []).map(function (r) { return r && r.rec; })); }); },
      get: function (id) { return tx('readonly', function (s) { return s.get(id); }).then(function (r) { return r ? r.blob : null; }); },
      put: function (rec, blob) { return tx('readwrite', function (s) { s.put({ id: rec.id, rec: rec, blob: blob }); return null; }); },
      del: function (id) { return tx('readwrite', function (s) { s.delete(id); return null; }); }
    };
  }
  /* store(idb?) → 보관함. 처음 한 번 열어 보고 안 되면 (사생활 창 등) 메모리로 바꾼다 — 바뀐 뒤엔 .mem = true */
  function store(idb) {
    if (!idb) return memStore();
    var real = idbStore(idb), mem = null, api = { mem: false };
    function use(name) {
      return function () {
        var a = arguments;
        if (mem) return mem[name].apply(mem, a);
        return real[name].apply(real, a).catch(function () { if (!mem) { mem = memStore(); api.mem = true; } return mem[name].apply(mem, a); });
      };
    }
    ['all', 'get', 'put', 'del'].forEach(function (k) { api[k] = use(k); });
    return api;
  }

  var API = { TEXT: TEXT, RATIOS: RATIOS, MAX: MAX, WARN: WARN, YAW_STEP: YAW_STEP, GAP_MS: GAP_MS, DB: DB,
    ratioOf: ratioOf, nextRatio: nextRatio, crop: crop, exportK: exportK, dayKey: dayKey, fileName: fileName, timeWord: timeWord, caption: caption, placeName: placeName,
    makeRec: makeRec, validRec: validRec, normalize: normalize, canStore: canStore, roomNote: roomNote, countText: countText, shutterOk: shutterOk, yawStep: yawStep, store: store };
  root.PHOTO = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
