/* tools/test-friendship-live.js — 이웃과의 사이 v0 를 브라우저에서 (12-12 · js/friendship.js + js/app.js [12-F]).
 *   NODE_PATH=/workspace/work/repo2/node_modules node tools/test-friendship-live.js
 * 360×740 (폰) 에서 살림 › 이웃 › [이웃 수첩] → 오늘의 부탁 · 이웃 여덟 · 선물 · 편지함. 화면을 tests/evidence/friendship/ 에 남긴다. */
'use strict';
var path = require('path'), fs = require('fs');
var chromium = require('playwright').chromium;
var URL = 'file://' + path.join(__dirname, '..', 'index.html');
var OUT = path.join(__dirname, '..', 'tests', 'evidence', 'friendship');
var DAY = '2026-12-12';
var pass = 0, fail = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('  FAIL ' + msg); } }

function save() {
  return {
    octopus: { name: '뽈뽈', born: '2026-11-01', days: ['2026-11-01', DAY], state: 'idle' },
    user: {
      shells: 12, seeds: 2, days: ['2026-11-01', DAY], earned: [], garden: [null, null, null],
      dyes: { red: 1 },
      story: {
        intro: '2026-11-01',
        friends: {
          v: 1, at: '2026-11-20',
          n: { cafe: { p: 11, talk: '2026-12-11', gift: '', gk: '', shown: {} } },
          let: [{ id: 'cafe', key: 'first', day: '2026-12-10', read: false }],
          fav: { day: DAY, id: 'goods', act: 'beach', need: 1, done: true, paid: false },
          act: { day: DAY, n: {}, who: { talk: [] } }
        }
      }
    }
  };
}
async function open(browser) {
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
  var ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 });
  var p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', function (e) { p.errs.push(e.message); });
  await p.addInitScript(function (s) { if (!localStorage.getItem('ppolppol_v2')) localStorage.setItem('ppolppol_v2', s); }, JSON.stringify(save()));
  await p.addInitScript({ content: 'window.__ppolTest = { today: "2026-12-12", hour: 12 };' });
  await p.goto(URL + '?intro=0');
  await p.waitForFunction(function () { return document.documentElement.classList.contains('booted'); });
  await p.waitForFunction(function () { return !document.getElementById('toast').classList.contains('show'); }, null, { timeout: 9000 }).catch(function () {});
  return p;
}
function over(p) {   /* 창이 화면 밖으로 넘치나 */
  return p.evaluate(function () {
    var d = document.getElementById('friend-sheet');
    if (!d || !d.open) return null;
    var r = d.getBoundingClientRect(), box = document.getElementById('friend-body');
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: innerWidth, h: innerHeight,
      scrollW: box.scrollWidth, clientW: box.clientWidth, rows: document.querySelectorAll('.friend-row').length };
  });
}

(async function () {
  var browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  try {
    var p = await open(browser);
    ok(await p.evaluate(function () { return !!window.FRIENDSHIP && !!APP.friend; }), 'FRIENDSHIP · APP.friend 가 있다');
    var st = await p.evaluate(function () { return APP.friend; });
    ok(st.view.length === 8, '이웃 여덟');
    ok(st.fav && st.fav.id === 'goods' && st.fav.done === true && st.fav.paid === false, '오늘의 부탁 (저장한 그대로 · 들어준 상태)');
    ok(st.view[2].id === 'cafe' && st.view[2].stageName === '아는 사이' && st.view[2].unread === 1, '카페 — 아는 사이 · 새 편지 1통');

    /* 살림 시트 › 이웃 칸 */
    await p.click('#btn-bag');
    await p.waitForSelector('#bag-sheet[open]');
    var bagHas = await p.evaluate(function () {
      var n = document.getElementById('bag-friend-n'), f = document.getElementById('bag-friend-fav'), o = document.getElementById('friend-open');
      return { n: n ? n.textContent : '', f: f ? f.textContent : '', open: !!o, txt: o ? o.textContent : '' };
    });
    ok(bagHas.open && bagHas.txt === '이웃 수첩', '살림 시트에 [이웃 수첩]');
    ok(/새 편지 1통/.test(bagHas.n) && /아는 사이부터 1명/.test(bagHas.n), '살림 시트 요약 (새 편지 · 깊은 사이)');
    ok(/모아의 부탁을 들어줬어/.test(bagHas.f), '살림 시트에 받을 답례 한 줄');
    await p.evaluate(function () { var h = document.getElementById('bag-friend-h'); if (h) h.scrollIntoView({ block: 'center' }); });
    await p.waitForFunction(function () { return !document.getElementById('toast').classList.contains('show'); }, null, { timeout: 6000 }).catch(function () {});
    await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(OUT, 'friend-bag.png') });   /* 살림 시트의 이웃 칸 */

    /* 이웃 수첩 열기 */
    await p.click('#friend-open');
    await p.waitForSelector('#friend-sheet[open]');
    var o1 = await over(p);
    ok(o1 && o1.rows === 8 && o1.left >= 0 && o1.right <= o1.w + 0.5, '이웃 수첩 — 여덟 줄 · 화면 안');
    ok(!(await p.evaluate(function () { return document.getElementById('bag-sheet').open; })), '살림 시트는 닫힌다 (창을 겹치지 않게)');
    await p.screenshot({ path: path.join(OUT, 'friend-list.png') });

    /* 오늘의 부탁 — 받기 */
    var favTxt = await p.evaluate(function () { return (document.getElementById('fr-fav-h') || {}).textContent + '|' + (document.querySelector('.friend-fav-line') || {}).textContent; });
    ok(/오늘의 부탁/.test(favTxt) && /조개 하나, 하나/.test(favTxt), '오늘의 부탁 줄이 보인다');
    var shells0 = await p.evaluate(function () { return JSON.parse(localStorage.getItem('ppolppol_v2')).user.shells; });
    await p.click('#fr-claim');
    await p.waitForFunction(function () { return !document.getElementById('fr-claim'); });
    var after = await p.evaluate(function () { var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user; return { shells: u.shells, fav: APP.friend.fav, p: APP.friend.view.filter(function (x) { return x.id === 'goods'; })[0].p }; });
    ok(after.shells === shells0 + 2, '답례 조개 2 (12 → ' + after.shells + ')');
    ok(after.fav.paid === true && after.p === 2, '부탁 답례 — 사이 +2 · 다시 받을 수 없다');
    await p.screenshot({ path: path.join(OUT, 'friend-fav.png') });

    /* 이웃 한 줄 — 선물 · 편지함 */
    await p.evaluate(function () { document.querySelectorAll('.friend-row')[2].querySelector('.friend-head').click(); });
    await p.waitForSelector('#fr-d-cafe');
    var det = await p.evaluate(function () { return { gifts: document.querySelectorAll('#fr-d-cafe .fr-gift').length, letters: document.querySelectorAll('#fr-d-cafe .fr-letter').length }; });
    ok(det.gifts >= 2, '선물 칸 (씨앗 · 염료 · 조개 …) ' + det.gifts + '개');
    ok(det.letters === 1, '편지함 — 온 편지 하나');
    await p.evaluate(function () { document.querySelectorAll('.friend-row')[2].querySelector('.friend-head').scrollIntoView({ block: 'center' }); });   /* 시트 안에서 카페 줄을 가운데로 */
    await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(OUT, 'friend-row.png') });

    /* 선물 — 고르고 묻고 주기 */
    var before2 = await p.evaluate(function () { var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user; return { shells: u.shells, seeds: u.seeds, p: APP.friend.view.filter(function (x) { return x.id === 'cafe'; })[0].p }; });
    var chips = await p.evaluate(function () { return [].map.call(document.querySelectorAll('#fr-d-cafe .fr-gift'), function (b) { return b.textContent; }); });
    console.log('    chips: ' + chips.join(' | '));
    await p.evaluate(function () { document.querySelectorAll('#fr-d-cafe .fr-gift')[0].click(); });
    await p.waitForSelector('.fr-ask');
    var ask = await p.evaluate(function () { return document.querySelector('.fr-ask-line').textContent; });
    ok(/느루에게 .* 선물할까/.test(ask), '주기 전에 한 번 묻는다: ' + ask);
    await p.screenshot({ path: path.join(OUT, 'friend-gift.png') });
    await p.click('.fr-yes');
    await p.waitForFunction(function () { return !document.querySelector('.fr-ask'); });
    var after2 = await p.evaluate(function () { var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user; return { shells: u.shells, seeds: u.seeds, dyes: u.dyes, p: APP.friend.view.filter(function (x) { return x.id === 'cafe'; })[0].p, gifts: u.story.friends.n.cafe.gift, gk: u.story.friends.n.cafe.gk }; });
    console.log('    after gift: ' + JSON.stringify(after2) + ' / before ' + JSON.stringify(before2));
    ok(after2.p > before2.p, '선물하면 사이가 오른다 (' + before2.p + ' → ' + after2.p + ')');
    ok(after2.gifts === DAY, '오늘 선물했다고 적는다');
    ok(after2.seeds === before2.seeds - 1 && after2.dyes.red === 1, '가진 것이 줄었다 (씨앗 ' + before2.seeds + ' → ' + after2.seeds + ')');

    /* 편지 읽기 */
    var p0 = await p.evaluate(function () { return APP.friend.unread; });
    await p.evaluate(function () { document.querySelectorAll('#fr-d-cafe .fr-letter')[0].click(); });
    await p.waitForSelector('.fr-letter-body');
    var body = await p.evaluate(function () { return { n: document.querySelectorAll('.fr-letter-body p').length, txt: document.querySelector('.fr-letter-body').textContent, unread: APP.friend.unread }; });
    ok(body.n >= 3 && /한 철에 반 장/.test(body.txt), '편지 본문 — 느루의 글 (첫 편지)');
    ok(body.unread === p0 - 1, '읽으면 새 편지 수가 준다');
    await p.evaluate(function () { document.querySelector('.fr-letter-body').scrollIntoView({ block: 'center' }); });
    await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(OUT, 'friend-letter.png') });

    /* 말 걸기 — 대사창이 뜨면 사이 +1 (하루 한 번) */
    await p.evaluate(function () { document.getElementById('friend-close').click(); });
    await p.waitForFunction(function () { return !document.getElementById('friend-sheet').open; });
    await p.evaluate(function () { window.__ppolTest.npcHold = true; APP.npcSay('clothes', 'talk'); });
    await p.waitForSelector('#npc-box:not([hidden])');
    var talkRes = await p.evaluate(function () { var u = JSON.parse(localStorage.getItem('ppolppol_v2')).user; return { p: u.story.friends.n.clothes.p, view: APP.friend.view.filter(function (x) { return x.id === 'clothes'; })[0] }; });
    ok(talkRes.p === 1 && talkRes.view.talked === true, '말 걸면 사이 +1 (시침 1)');
    await p.evaluate(function () { document.getElementById('npc-next').click(); });
    await p.waitForFunction(function () { return !APP.npc; });

    /* 새로고침해도 그대로 */
    await p.reload();
    await p.waitForFunction(function () { return document.documentElement.classList.contains('booted'); });
    var keep = await p.evaluate(function () { var f = JSON.parse(localStorage.getItem('ppolppol_v2')).user.story.friends; return { p: f.n.cafe.p, fav: f.fav, letters: f.let.length, read: f.let[0].read }; });
    ok(keep.p === after2.p && keep.fav.paid === true && keep.letters === 1 && keep.read === true, '새로고침해도 사이 · 편지가 그대로');

    ok(p.errs.length === 0, '페이지 오류 없음: ' + p.errs.join(' | '));
    await p.context().close();
  } finally { await browser.close(); }
  console.log('test-friendship-live: ' + pass + ' passed, ' + fail + ' failed · shots ' + path.relative(path.join(__dirname, '..'), OUT));
  process.exit(fail ? 1 : 0);
})();
