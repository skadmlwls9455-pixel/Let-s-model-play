#!/usr/bin/env node
'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');

var TUT = require('../js/tutorial.js');

var passed = 0, failed = 0;
function ok(cond, msg) {
  if (cond) passed++;
  else { failed++; console.error('FAIL:', msg); }
}

/* 1. normalize preserves unknown fields & defaults cleanly */
var u1 = { tutorial: { v: 1, done: { pet: '2026-12-15' }, customFutureKey: 'keep-me' } };
var n1 = TUT.normalize(u1);
ok(n1.done.pet === '2026-12-15', 'normalize keeps valid done entry');
ok(n1.customFutureKey === 'keep-me', 'normalize preserves unknown future fields');
ok(n1.welcomeDone === false && n1.hidden === false, 'normalize sets boolean defaults');

/* 2. isEnabled flags */
ok(TUT.isEnabled({ webdriver: true, search: '' }) === false, 'dormant on webdriver without ?tutorial=1');
ok(TUT.isEnabled({ webdriver: true, search: '?tutorial=1' }) === true, 'enabled on webdriver with ?tutorial=1');
ok(TUT.isEnabled({ webdriver: false, search: '' }) === true, 'enabled for real users by default');
ok(TUT.isEnabled({ webdriver: false, search: '?tutorial=0' }) === false, 'disabled when ?tutorial=0');

/* 3. full 7-step Day-1 progression with reward idempotency */
var S = { octopus: { name: '뚜루', days: ['2026-12-15'] }, user: { shells: 3, seeds: 1 }, trips: [] };
TUT.normalize(S.user);
ok(TUT.currentStep(S.user).id === 'pet', 'starts on step pet');
ok(TUT.targetNpc(S) === null, 'pet step has no outdoor targetNpc');

var rPet = TUT.sync(S, { event: 'pet', day: '2026-12-15' });
ok(rPet.changed && rPet.reward.shells === 2, 'pet completes and awards 2 shells');
var rPetDup = TUT.sync(S, { event: 'pet', day: '2026-12-15' });
ok(!rPetDup.changed && !rPetDup.reward, 'repeat pet sync gives zero duplicate reward');
ok(TUT.currentStep(S.user).id === 'walk', 'advances to step walk');

S.trips.push({ status: 'done', date: '2026-12-15' });
var rWalk = TUT.sync(S, { event: 'walk', day: '2026-12-15' });
ok(rWalk.changed && rWalk.reward.shells === 2, 'walk step completes from trip state');
ok(TUT.currentStep(S.user).id === 'yard', 'advances to step yard');

var rYard = TUT.sync(S, { event: 'yard', day: '2026-12-15', view: 'yard' });
ok(rYard.changed && rYard.reward.shells === 2, 'yard step completes');
ok(TUT.targetNpc(S) === 'sleep-4', 'meet step targets sleep-4');

S.user.friend = { v: 1, n: { 'sleep-4': { p: 1, talk: '2026-12-15' } } };
var rMeet = TUT.sync(S, { day: '2026-12-15', view: 'yard' });
ok(rMeet.changed && rMeet.reward.shells === 3, 'meet completes via friend talk state');

S.user.gather = { v: 1, day: '2026-12-15', try: { fish: 1, bug: 0, fruit: 0 }, got: { kelp_fish: 1 } };
var rGather = TUT.sync(S, { day: '2026-12-15', view: 'yard' });
ok(rGather.changed && rGather.reward.shells === 3 && rGather.reward.seeds === 1, 'gather completes via gather state');
ok(TUT.targetNpc(S) === 'clothes', 'shop step targets clothes shopkeeper');

var rShop = TUT.sync(S, { event: 'shop', day: '2026-12-15', inRoom: 'clothes' });
ok(rShop.changed && rShop.reward.shells === 3, 'shop completes when entering village room');

S.user.friend.n.goods = { p: 2, gift: '2026-12-15' };
var rGift = TUT.sync(S, { day: '2026-12-15' });
ok(rGift.changed && rGift.reward.shells === 5 && rGift.reward.seeds === 1, 'gift completes Day-1 tutorial');
ok(S.user.tutorial.welcomeDone === true, 'welcomeDone flips true after step 7');
ok(TUT.currentStep(S.user) === null, 'no active tutorial step after welcomeDone');

/* 4. post-tutorial daily loop view */
var v1 = TUT.view(S, { day: '2026-12-15', favor: { whoName: '소금', state: 'pay', targetAction: 'plaza' }, mealToday: true });
ok(v1.mode === 'daily' && v1.ready === true && v1.plan.doneCount === 2, 'daily view reflects ready favor + gather + care counts');
var v2 = TUT.view(S, { day: '2026-12-15', favor: { whoName: '소금', state: 'done', targetAction: 'plaza' }, mealToday: true });
ok(v2.plan.doneCount === 3 && !v2.ready, 'daily view marks 3/3 done when favor paid');

/* 5. zero Math.random & zero banned words / glyph issues in tutorial.js */
var src = fs.readFileSync(path.join(__dirname, '..', 'js', 'tutorial.js'), 'utf8');
ok(!/Math\.random/.test(src), 'tutorial.js uses zero Math.random');

var CLAIM_RX = /좋아|좋았|좋은|제일 좋|그냥 그런|재밌|재미|싶|궁금|끌렸|끌려|꽂혔|(그걸로|그거면|이만하면|이걸로) 됐|됐다 싶|어도 됐|충분|설레|신나|신났|기뻐|기쁘|기뻤|행복|편안|편해|포근|반가|반갑|심심|외로|그리워|그립|신기|놀랐|맛있|즐거|즐겁|맘대로|마음대로|잘한 것|들썩|일 것 같|설렜|아쉬|아쉽|뿌듯|두근|편했|마음에 들|맘에 들|반했|반하|사랑|그리웠|무서|무섭|싫|슬프|슬펐|슬퍼|부끄|지루|귀찮|고마|고맙|기대돼|기대된|흥미|미안|속상|서운|섭섭|실망|짜증|화났|화가 나|감동|좋겠|원해|바랐|바래|즐겼|신이 나|든든|후련|개운|상쾌|기분|(어|아|여)야 해|(어|아|여)야지|좋|만족|다행|흐뭇|아늑|들떴|들뜬|들뜨|즐기|안심|설렘|외롭|그리움|쓸쓸|짜릿|부러워|부럽|부러웠|(?<!해)바라(?!보|봤|봐|본|볼)|다리가 무거|무거워졌|피곤|지쳤|지쳐|기억나|기억났/;
var TAP_BAN = /좋아|좋았|사랑|싫어|싫었|미워|최애|취향|즐겨|반했|단골|그리워|설레|맛있|재밌|재미있|신나|신났|행복|즐거|기뻐|기뻤|슬퍼|아쉬|미안|외로|심심|내일|여기까지|기다렸|보고 싶|오늘|아까|방금/;
var PRESS_RX = /빨리|놓치|마지막|꼭 와|서둘|얼른|어서 가|다시 와|또 와|기다릴게|기다렸/;
var BAD_GLYPH = /[*><^=_|\[\]{}@$&`\\]/;

var texts = [];
TUT.STEPS.forEach(function (st) { texts.push(st.title, st.pill, st.hint, st.where, st.reward.msg); });
[v1, v2].forEach(function (vw) {
  texts.push(vw.pillText);
  vw.plan.tasks.forEach(function (tk) { texts.push(tk.title, tk.desc); });
});

texts.forEach(function (txt) {
  ok(!CLAIM_RX.test(txt), 'no CLAIM_RX in: ' + txt);
  ok(!TAP_BAN.test(txt), 'no TAP_BAN in: ' + txt);
  ok(!PRESS_RX.test(txt), 'no PRESS_RX in: ' + txt);
  ok(!BAD_GLYPH.test(txt), 'no disallowed ASCII glyphs in: ' + txt);
});

assert.strictEqual(failed, 0, failed + ' test(s) failed');
console.log('test-tutorial: ' + passed + ' passed, ' + failed + ' failed');
