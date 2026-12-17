/* js/friendship.js — 마을 이웃과의 사이 (12-12 v0 · docs/FRIENDSHIP.md). 전역 FRIENDSHIP, DOM 없음 (node 로 돈다 — tools/test-friendship.js).
 *
 * 여덟 이웃 (가게 셋 · 집에 사는 넷 · 미용사) 과 쌓이는 '사이' 를 세는 장부다. 마음이 아니라 **한 일** 만 센다:
 *   말 걸기 (그 이웃에게, 하루 한 번 +1) · 선물 (하루 한 번, 무엇을 주었나로 +1~+4) · 오늘의 부탁 (들어주면 +2).
 *   사이는 다섯 칸: 낯섦 → 인사하는 사이 → 아는 사이 → 단짝 → 오랜 이웃.
 *   칸이 오르면 그 이웃이 docs/NPC_BIBLE.md 4절의 '친밀도 씨앗' 줄을 말하고 (아는 사이 · 단짝),
 *   아는 사이 · 오랜 이웃에서 편지 한 통씩을 보낸다 (편지함은 살림 › 이웃 수첩).
 * 씨앗 3 (고리) 은 다른 이웃의 장면 · 겉모습까지 바뀌는 물결이라 v0 에서는 넣지 않는다 (docs/FRIENDSHIP.md 2절).
 *
 * 규칙: 시계 · 난수 · DOM 을 부르지 않는다 (날짜 · 저장 · 지금 할 수 있는 일은 밖에서 받는다).
 *   대사 · 편지도 docs/NPC.md 의 규칙을 그대로 지킨다 — 풍선 하나 28자까지 · 마음 · 바람 · 몸 상태 낱말 없음 ·
 *   재촉 없음 · 이모지 · 물음표 · 느낌표 없음 (tools/test-friendship.js 가 tools/test-brain.js 의 CLAIM_RX · TAP_BAN 을 그대로 건다).
 *
 * 저장: S.user.story.friends (docs/NPC_BIBLE.md '저장은 S.user.story 아래' 그대로 · 모르는 칸은 그대로 둔다)
 *   { v, at, n: { 이웃 id: { p, talk, gift, gk, shown: { 기념품 id: 날 } } },
 *     let: [{ id, key, day, read }], fav: { day, id, got }, act: { day, n: { 말걸기: 수 }, who: { talk: [id…] } } }
 */
var FRIENDSHIP = (function () {
  'use strict';

  var IDS = ['clothes', 'goods', 'cafe', 'sleep-1', 'sleep-2', 'sleep-3', 'sleep-4', 'stylist'];
  /* 사이의 다섯 칸 (점수 문턱). 점수는 줄지 않는다 */
  var STAGES = [
    { at: 0, name: '낯섦' },
    { at: 3, name: '인사하는 사이' },
    { at: 9, name: '아는 사이' },
    { at: 18, name: '단짝' },
    { at: 30, name: '오랜 이웃' }
  ];
  /* 선물: 무엇을 주나 (need = 드는 수) · 사이 (p) · 좋아하는 것 하나는 +1 (한 번에 4 까지) */
  var GIFT = {
    seed: { name: '씨앗', need: 1, p: 2 },
    dye: { name: '염료', need: 1, p: 2 },
    shell: { name: '조개', need: 3, p: 2 },
    dish: { name: '요리', need: 1, p: 3 },
    souvenir: { name: '기념품', need: 1, p: 1 },
    catch: { name: '잡은 것', need: 1, p: 2 },   /* 12-14 동숲식 2단계: 낚시 · 곤충 · 열매 (js/gathering.js) */
    crop: { name: '텃밭 작물', need: 1, p: 3 },  /* Phase 3: 마당에서 직접 기른 계절 작물 (js/garden.js) */
    wood: { name: '장작', need: 1, p: 2 },       /* Phase 3: 숲길 나무 베기 통나무 (소금이 특히 아낌) */
    mineral: { name: '동굴 광물', need: 1, p: 2 } /* Phase 4: 해식동굴 광물 · 수정 선물 */
  };
  /* 성격마다 받는 것 하나 (docs/NPC_BIBLE.md 4절의 일 · 버릇에서) — 해양 생물 동족상잔(물고기 먹기) 없음 */
  var LIKE = { clothes: 'dye', goods: 'seed', cafe: 'dish', 'sleep-1': 'souvenir', 'sleep-2': 'shell', 'sleep-3': 'dye', 'sleep-4': 'dish', stylist: 'dye' };
  /* 채집물 중 아끼는 것 (열매 · 곤충만 — 물고기 0종, 해양 생물 동족상잔 방지) */
  var FAV_CATCH = {
    clothes: ['gyul', 'yuja'],
    goods: ['bam', 'mudang'],
    cafe: ['salgu', 'yuja'],
    'sleep-1': ['nabi', 'bandi'],
    'sleep-2': ['bam', 'gam'],
    'sleep-3': ['gam', 'aengdu'],
    'sleep-4': ['jadu', 'gyul'],
    stylist: ['aengdu', 'jadu']
  };
  var FISH_IDS = { jeongeo: 1, godeungeo: 1, nongeo: 1, bogeo: 1, gwangae: 1, dodari: 1 };
  /* 이웃 수첩에 표시할 힌트 (인사하는 사이 이상부터 공개 · 사실만) */
  var TASTE_HINT = {
    clothes: '천연 염료 · 감귤과 유자 빛깔',
    goods: '씨앗 · 밤과 무당벌레 세기',
    cafe: '따뜻한 요리 · 살구와 유자 차',
    'sleep-1': '먼 길 기념품 · 나비와 반딧불이',
    'sleep-2': '바닷가 조개 · 단단한 밤과 감',
    'sleep-3': '선명한 염료 · 붉은 감과 앵두',
    'sleep-4': '부두 새참 요리 · 자두와 감귤',
    stylist: '새 머리 염료 · 앵두와 자두 빛'
  };
  var POINT_MAX = 4;   /* 선물 한 번에 오르는 사이 (좋아하는 것 +1 포함) */
  var ACTS = ['talk', 'gift', 'run', 'water', 'beach', 'read', 'catch'];   /* 12-14: catch = 채집 (잡은 것) — 오늘의 부탁 하나가 이것을 부른다 */

  /* 오늘의 부탁 — 이웃마다 제 일 하나 (하루에 한 이웃만 부탁한다: 날짜로 차례가 돈다). 지금 할 수 있는 일만 골라 준다.
     line = 이웃이 하는 말 (부탁). reward = 받는 조개. p = 오르는 사이 */
  var FAV = {
    clothes: { act: 'gift', need: 1, reward: 2, p: 2, line: [['흠. 이웃에게 줄 것을 하나 골라라.', '값은 내가 매긴다.']] },
    goods: { act: 'catch', need: 1, reward: 2, p: 2, line: [['채집한 것 하나, 하나.', '열매든 벌레든, 세어서 들고 와.']] },
    cafe: { act: 'water', need: 1, reward: 2, p: 2, line: [['밭에 물 한 번…', '잔 데우듯 부어도 되고.']] },
    'sleep-1': { act: 'read', need: 1, reward: 2, p: 2, line: [['있잖아, 편지 한 통 읽어 줘.', '날라 온 편지래.']] },
    'sleep-2': { act: 'run', need: 1, reward: 2, p: 2, line: [['달리기 한 판 해 줘.', '발소리로 알 수 있어. 툭.']] },
    'sleep-3': { act: 'beach', need: 1, reward: 2, p: 2, line: [['바닷가. 돌 하나.', '흰색, 회색.']] },
    'sleep-4': { act: 'talk', need: 2, reward: 2, p: 2, line: [['어이. 이웃 둘에게 말 걸어 둬.', '목소리 크기는 나만 하지.']] },
    stylist: { act: 'talk', need: 2, reward: 2, p: 2, line: [['이웃 둘에게 말 걸고 와.', '듣고, 세고, 끝.']] }
  };
  /* 칸이 오를 때 하는 말 — docs/NPC_BIBLE.md 4절 '친밀도 씨앗' 1 · 2 그대로 (지어내지 않는다) */
  var SEEDS = {
    clothes: {
      2: [['치수는 다리로 잰다.', '왼쪽 앞다리가 한 푼 정확하다.']],
      3: [['내 머리 둘레는 못 잰다.', '둥글어서 줄자가 미끄러진다.'], ['실 색은 골라 놨다.', '치수 한 칸만 비었다.']]
    },
    goods: {
      2: [['문어 심장은 셋.', '세어 봤어. 셋 맞아 맞아.']],
      3: [['밤엔 지붕에서 별을 세.', '그땐 말도 한 번씩.'], ['하늘을 스물네 칸으로 나눴어.', '열한 칸 셌어 셌어.']]
    },
    cafe: {
      2: [['맛은 빨판으로 보는데…', '국자는 벽에 걸어만 두고.']],
      3: [['잔걸이 끝 고리는 늘 비었는데…'], ['새벽엔… 마을에서 내가 제일 먼저 깨고.']]
    },
    'sleep-1': {
      2: [['있잖아, 시침이 드문 말을 했대.', '손댈 데가 없다, 그랬대.']],
      3: [['내 앞으로 온 편지는 아직 없대.', '우체통은 문 옆에 달았어.'], ['있잖아, 마을 길은 내가 다 날랐대.', '남의 집 문은 아직도 연대.']]
    },
    'sleep-2': {
      2: [['두드렸어. 빈 데는 통. 찬 데는 툭.']],
      3: [['토리 벤치 셋째 판자, 밤에 갈았어.', '토리한텐 말 안 했어. 툭.'], ['모서리 열여섯. 아직 안 둥글어. 쿵.']]
    },
    'sleep-3': {
      2: [['회색, 줄무늬. 콩알 크기.']],
      3: [['이 돌, 물에 넣으면 줄이 떠.', '바다가 백 년쯤 굴린 결이야.'], ['소라네 병 이름. 내 돌 이름.']]
    },
    'sleep-4': {
      2: [['어이. 내 피는 파랗지.', '바다만큼 파랗지.']],
      3: [['사실 이 만 밖으론 안 나가 봤지.', '얘기는 배 묶으며 들은 거지.'], ['새벽마다 기둥 옆에 데운 잔이 있지.', '내 매듭 보러 온 손님 거지.']]
    },
    stylist: {
      2: [['다리 끝 봐. 새 병 열고, 칠하고, 끝.']],
      3: [['빗 꽂는 차례는 날마다 바꿔.', '뽑고, 꽂고, 또 뽑아. 끝이 안 나.'], ['빗마다 이름 있어. 이건 번개.', '한 번 빗고, 끝.']]
    }
  };
  /* 문어가 보내는 편지 — 아는 사이 (at 2) 에 첫 통, 오랜 이웃 (at 4) 에 둘째 통. 말투는 그 이웃의 것 그대로 */
  var LETTERS = {
    clothes: [
      { key: 'first', at: 2, lines: ['흠. 편지라니 이 가게에 처음 온 종이다.', '네 옷 치수는 표에 적어 두었다.', '어깨 한 자, 소매 아홉 치다.', '재단은 두 번 잰다. 손님이 아니라도 잰다.'] },
      { key: 'close', at: 4, lines: ['밤에 혼자 실밥을 뗐다.', '네가 입어 본 옷은 다 마네킹에 돌려입혔다.', '베레는 아직 시침질이다.', '치수 한 칸은 아직 비어 있다.'] }
    ],
    goods: [
      { key: 'first', at: 2, lines: ['장부에 한 줄 적었어 적었어.', '네가 온 날, 손님 하나.', '동그라미 하나, 하나.', '연필은 머리 위에 있어 있어.'] },
      { key: 'close', at: 4, lines: ['스물네 칸, 다 셌어 다 셌어.', '맨 끝 칸은 네 이름 칸이야.', '이름은 두 번 적었어.', '안 적는 잔이 하나 있어.', '그것만 안 적어 안 적어.'] }
    ],
    cafe: [
      { key: 'first', at: 2, lines: ['편지를 썼는데… 한 철에 반 장 걸렸고.', '네 잔은 데워 뒀어.', '식으면 다시 데우면 되고.', '구름 공책 서른두 쪽은… 네가 앉은 날 구름이고.'] },
      { key: 'close', at: 4, lines: ['잔걸이 끝 고리… 이제 안 비었어.', '소금이 깎은 잔인데, 네모고.', '김은 잘 나고.', '새벽에 부두 기둥 옆에 두고 왔어…', '누구 건지는 말 안 해.'] }
    ],
    'sleep-1': [
      { key: 'first', at: 2, lines: ['있잖아, 내 우체통에 한 통 있었대.', '아, 그건 네 편지야.', '읽고 또 읽었대.', '소식지 다음 장에 네 이름 쓸 거래.', '그건 내 얘기야.'] },
      { key: 'close', at: 4, lines: ['있잖아, 문 옆 우체통이 이제 안 비었대.', '마을 길은 다 날랐대.', '남의 집 문은 아직도 열어 둬.', '네 소식은 내가 제일 먼저 맞을 거래.'] }
    ],
    'sleep-2': [
      { key: 'first', at: 2, lines: ['우체통 고쳤어. 문 옆 거. 툭.', '경첩에 기름 쳤어. 소리 안 나. 통.', '네 이름은 판자에 못 박았어. 툭.'] },
      { key: 'close', at: 4, lines: ['식탁 모서리 여덟에서 멈췄어. 쿵.', '몽돌 돌을 대고 그렸어. 아직 안 둥글어.', '네가 앉을 자리는 깎아 뒀어. 툭.'] }
    ],
    'sleep-3': [
      { key: 'first', at: 2, lines: ['창턱. 돌 한 줄.', '회색, 흰색, 줄무늬. 네 자리, 맨 끝.', '발. 네 발. 이제 알아.'] },
      { key: 'close', at: 4, lines: ['파랑 자리. 아직 빈칸.', '그물에 걸린 유리. 맨 앞에 설 거야.', '너. 흰 돌. 하나 줄 거야. 손 펴.'] }
    ],
    'sleep-4': [
      { key: 'first', at: 2, lines: ['어이. 이 편지, 산만 한 배로 날랐지.', '매듭은 다 짓지. 리본만 못 묶지.', '네 가방끈은 내가 묶었지. 안 풀리지.'] },
      { key: 'close', at: 4, lines: ['어이. 만 밖으론 안 나가 봤지.', '그 얘기는 배 묶으며 들은 거지.', '광장만 한 그물, 절반 넘었지.', '네 몫 매듭 하나 남겨 뒀지.'] }
    ],
    stylist: [
      { key: 'first', at: 2, lines: ['편지. 한 번 읽고, 접고, 끝.', '네 머리 색, 병에 적어 뒀어.', '빗 셋 차례, 아직 못 정했어. 끝.'] },
      { key: 'close', at: 4, lines: ['빗 차례, 정했어. 넷째. 끝.', '미역 땋아서 머리에 둘렀어.', '문어 머리 첫 작품. 끝.', '네 머리도 땋을게. 앉아. 가만.'] }
    ]
  };
  /* 선물 반응 — 그 이웃의 말투 (like = 좋아하는 것 · plain = 그 밖) */
  var GIFT_LINE = {
    clothes: { like: [['흠. 색이 반 푼 안 틀린다.', '받았다. 실에 감는다.']], plain: [['흠. 받았다. 선반에 놓는다.', '자리는 정해 뒀다.']] },
    goods: { like: [['씨앗 하나, 하나.', '받았어 받았어. 장부에 한 줄.']], plain: [['받았어 받았어.', '세어서 넣어 뒀어. 하나.']] },
    cafe: { like: [['이걸… 잔 옆에 놓아도 되고.']], plain: [['받았어…', '자리는 여기, 창가 쪽이고.']] },
    'sleep-1': { like: [['있잖아, 먼 데서 온 거래.', '내 우체통에 넣어도 돼.']], plain: [['있잖아, 받았대.', '아, 내가 받은 거야.']] },
    'sleep-2': { like: [['조개 받았어.', '판자에 붙일 수 있어. 툭.']], plain: [['받았어. 자리에 놓았어. 툭.']] },
    'sleep-3': { like: [['색. 새 색.', '창턱 맨 끝.']], plain: [['받았어. 돌 옆. 새 자리.']] },
    'sleep-4': { like: [['어이, 이건 산만 한 접시지.', '다 먹을 수 있지.']], plain: [['어이. 받았지.', '밧줄 옆에 두지.']] },
    stylist: { like: [['색. 병에 붙일게.', '이름은 몽돌 거로. 끝.']], plain: [['받았어. 선반에 둘게. 끝.']] }
  };

  /* 물고기 선물 시 관찰 후 바다로 놓아주는 대사 (해양 생물 동족상잔 방지) */
  var FISH_RELEASE = {
    clothes: ['흠. 비늘 결만 눈에 담는다.', '바다로 돌려보냈다.'],
    goods: ['지느러미 넷, 넷. 다 셌어.', '바다로 돌려보냈어 보냈어.'],
    cafe: ['은빛 비늘을 잠깐 봤는데…', '파도 쪽으로 놓아 줬고.'],
    'sleep-1': ['있잖아, 반짝이는 물고기래.', '부두에서 놓아 줬대. 나야.'],
    'sleep-2': ['지느러미만 잠깐 봤어.', '물가로 돌려보냈어. 툭.'],
    'sleep-3': ['은빛, 회색. 비늘 한 점.', '파도 앞. 돌아간 자리.'],
    'sleep-4': ['어이. 팔뚝만 한 물고기지.', '부두 끝에서 놓아 줬지.'],
    stylist: ['비늘 빛깔만 메모할게.', '물가로 돌려보냈어. 끝.']
  };

  /* 계절 · 날씨 · 시간대 생활 대사 (이웃 8명 × 8상황 = 64줄 · 말투 표지 · 28자 · 사실 원칙 준수) */
  var WORLD_LINES = {
    clothes: {
      spring: ['흠. 봄바람엔 얇은 천이다.', '소매를 반 치 줄인다.'],
      summer: ['여름엔 마 천을 걸어 둔다.', '바람이 솔기 사이로 돈다.'],
      autumn: ['흠. 단풍 빛 실을 감는다.', '소매 끝을 한 푼 늘린다.'],
      winter: ['겨울 외투는 깃부터 잰다.', '안감을 두 겹 댄다.'],
      rain: ['흠. 빗물이 옷자락에 튄다.', '다림질은 그친 뒤에 한다.'],
      snow: ['눈이 창턱에 두 치 쌓였다.', '모직 베레를 꺼내 쓴다.'],
      morning: ['아침 해에 실 색을 맞춘다.', '흠. 이 빛이 가장 바르다.'],
      evening: ['저녁 등불을 켜고 접는다.', '마네킹 넷 옷깃을 세운다.']
    },
    goods: {
      spring: ['봄 씨앗 열둘, 열둘.', '서랍 첫 칸에 채웠어 채웠어.'],
      summer: ['선반에 유리병 여덟, 여덟.', '햇볕에 반짝반짝 세어 봤어.'],
      autumn: ['가을 밤 열여섯, 열여섯.', '저울 눈금 딱 맞아 딱 맞아.'],
      winter: ['겨울 양초 스물, 스물.', '창고에서 꺼내 놨어 놨어.'],
      rain: ['빗방울 소리 하나, 둘, 셋.', '장부 귀퉁이에 적어 뒀어.'],
      snow: ['눈 발자국 넷, 넷.', '가게 앞 쓸어 놨어 놨어.'],
      morning: ['문 종 한 번, 한 번.', '아침 장부 펼쳤어 펼쳤어.'],
      evening: ['저녁 마감 셈, 세 번 셌어.', '연필은 어디 갔어 갔어.']
    },
    cafe: {
      spring: ['꽃잎이 찻잔 옆에 앉았는데…', '천천히 우려 마셔도 되고.'],
      summer: ['얼음 넣은 보리차인데…', '그늘에 앉아 쉬어도 되고.'],
      autumn: ['유자 껍질을 얇게 썰었는데…', '향이 창가까지 퍼지고.'],
      winter: ['겨울엔 주전자를 먼저 데우고.', '김이 창문에 서리는데…'],
      rain: ['빗소리 들으며 판을 올렸고.', '우산은 문 옆에 둬도 되고.'],
      snow: ['눈송이가 구름에서 내려오고.', '따뜻한 컵을 쥐어도 되고.'],
      morning: ['새벽 물부터 끓여 뒀는데…', '아침 안개가 부두에 남고.'],
      evening: ['해 질 녘 구름은 복숭아 같고.', '저녁엔 차를 연하게 우리고.']
    },
    'sleep-1': {
      spring: ['있잖아, 숲길에 새싹이 텄대.', '편지 가방이 가벼워졌대.'],
      summer: ['있잖아, 바닷바람이 짠맛이래.', '아, 내 모자가 날아갈 뻔했어.'],
      autumn: ['있잖아, 광장 나무에 열매래.', '주워 온 건 다 내 주머니야.'],
      winter: ['있잖아, 발자국이 눈길에 남대.', '길 잃을 일은 줄었대.'],
      rain: ['있잖아, 비 오는 날 편지래.', '기름종이에 두 겹 쌌대.'],
      snow: ['있잖아, 눈사람이 생겼대.', '아, 사실 내가 굴린 거야.'],
      morning: ['있잖아, 첫 편지 배달이래.', '문 앞에서 두 번 돌았대.'],
      evening: ['있잖아, 저녁 노을이 길대.', '소식지 잉크를 갈아 뒀대.']
    },
    'sleep-2': {
      spring: ['봄이라 문틀이 조금 불었어.', '대패로 한 겹 밀었어. 툭.'],
      summer: ['여름 햇볕에 판자를 말렸어.', '소리가 단단해졌어. 통.'],
      autumn: ['가을 바람에 울타리를 봤어.', '못 둘 새로 박았어. 쿵.'],
      winter: ['겨울 창틀 틈을 막았어.', '바람 안 들어와. 툭.'],
      rain: ['비 새는 처마를 살폈어.', '판자 하나 덧댔어. 쿵.'],
      snow: ['지붕 눈을 쓸어 내렸어.', '서까래는 멀쩡해. 통.'],
      morning: ['아침에 톱날을 갈아 뒀어.', '결대로 자르면 깔끔해. 툭.'],
      evening: ['저녁엔 연장을 닦아 걸어.', '망치 자루에 기름 칠했어.']
    },
    'sleep-3': {
      spring: ['봄 바닷가. 연초록 이끼.', '흰 돌, 세 알.'],
      summer: ['뜨거운 자갈. 파랑 물결.', '젖은 검정 돌, 맨 앞줄.'],
      autumn: ['가을 잎. 주황, 노랑, 빨강.', '돌 옆에 나란히.'],
      winter: ['겨울 바닷가. 하얀 서리.', '회색 돌, 줄무늬 둘.'],
      rain: ['빗방울. 돌마다 젖은 색.', '회색이 검정으로.'],
      snow: ['흰 눈. 흰 돌. 같은 색.', '발자국 옆, 빈칸.'],
      morning: ['아침 썰물. 새 돌 자리.', '줄무늬 하나, 앞줄.'],
      evening: ['저녁 물빛. 주황, 파랑.', '창턱 돌, 다시 줄.']
    },
    'sleep-4': {
      spring: ['어이. 봄바람이 돛을 밀지.', '부두 밧줄을 새로 감았지.'],
      summer: ['어이. 여름 파도는 집채만 하지.', '내 매듭은 끄떡없지.'],
      autumn: ['어이. 가을 하늘이 바다만 하지.', '그물 코를 열 줄 짰지.'],
      winter: ['어이. 겨울 바람이 쌩쌩 불지.', '말뚝마다 두 번 묶었지.'],
      rain: ['어이. 비를 맞으면 밧줄이', '더 단단하게 조여지지.'],
      snow: ['어이. 눈이 산만 하게 쌓였지.', '부두 길은 내가 치웠지.'],
      morning: ['어이. 아침 해가 부두에 뜨지.', '매듭 점검부터 시작하지.'],
      evening: ['어이. 등대 불이 켜졌지.', '저녁엔 리본 연습을 하지.']
    },
    stylist: {
      spring: ['봄빛 물감 뚜껑 열었어.', '빗질 한 번, 끝.'],
      summer: ['여름엔 시원하게 올려 빗을게.', '고개 들어. 가만.'],
      autumn: ['가을 색 병을 앞줄에 둘게.', '거울 봐. 끝.'],
      winter: ['겨울엔 윤기 기름을 바를게.', '앉아. 가만.'],
      rain: ['비 오면 머리가 부풀어.', '빗 셋으로 눌러 줄게. 끝.'],
      snow: ['눈빛처럼 밝은 병 꺼냈어.', '집게 끝에 먼저 칠할게.'],
      morning: ['아침에 거울부터 닦았어.', '빗 차례 바꿨어. 끝.'],
      evening: ['저녁 정리 중이야.', '병 뚜껑 다 닫고, 끝.']
    }
  };

  /* 호감도 단계별 미니 이벤트 (2: 아는 사이 · 3: 단짝 · 4: 오랜 이웃 · 3컷 대사 + 컷별 3D 표정) */
  var EVENTS = {
    clothes: {
      2: { title: '한 푼의 눈대중', exprs: ['base', 'shy', 'happy'], bubbles: ['흠. 줄자를 서랍에 넣었다.', '네 어깨선은 이제 눈으로 잰다.', '옷깃 한 치, 정확하다.'] },
      3: { title: '시침질의 비밀', exprs: ['shy', 'base', 'happy'], bubbles: ['내 베레는 시침질 그대로다.', '완성하지 않은 옷이 딱 하나다.', '네 치수 표를 옆에 끼웠다.'] },
      4: { title: '마네킹 옆 빈자리', exprs: ['base', 'shy', 'happy'], bubbles: ['흠. 새 원단을 한 필 떼었다.', '재단 가위는 두 번 안 든다.', '네 몫 옷깃을 미리 재 둔다.'] }
    },
    goods: {
      2: { title: '장부의 첫 동그라미', exprs: ['wow', 'base', 'happy'], bubbles: ['장부 첫 쪽, 첫 쪽 열어 봤어.', '네가 들른 날 동그라미 셋.', '맞아 맞아. 딱 세 개야 세 개.'] },
      3: { title: '지붕 위의 별 세기', exprs: ['shy', 'base', 'happy'], bubbles: ['밤엔 지붕에서 별을 세.', '그땐 말을 한 번씩만 해.', '네 자리도 옆에 뒀어 뒀어.'] },
      4: { title: '스물네 번째 서랍', exprs: ['wow', 'shy', 'happy'], bubbles: ['서랍 스물넷, 스물넷 다 찼어.', '맨 끝 서랍엔 네 이름표야.', '연필로 꼭꼭 적었어 적었어.'] }
    },
    cafe: {
      2: { title: '서른두 번째 구름', exprs: ['base', 'shy', 'happy'], bubbles: ['구름 공책 서른두 쪽인데…', '네가 온 날 구름을 그렸고.', '이름은 같이 지어도 되고.'] },
      3: { title: '새벽의 데운 잔', exprs: ['shy', 'base', 'happy'], bubbles: ['새벽엔 내가 제일 먼저 깨는데…', '주전자 물이 끓으면 두 잔이고.', '한 잔은 창가에 둬도 되고.'] },
      4: { title: '빈 고리의 주인', exprs: ['base', 'shy', 'happy'], bubbles: ['잔걸이 끝 고리가 비었었는데…', '네모난 나무 잔을 걸어 뒀고.', '언제든 꺼내 마셔도 되고.'] }
    },
    'sleep-1': {
      2: { title: '우체통의 첫 편지', exprs: ['wow', 'shy', 'happy'], bubbles: ['있잖아, 내 우체통에 편지래.', '남의 것만 나르다 처음이래.', '아, 네가 보내 준 소식이야.'] },
      3: { title: '마을 지도 그리기', exprs: ['base', 'shy', 'happy'], bubbles: ['있잖아, 내가 길치라는 소문이래.', '사실 지도를 세 장이나 그렸대.', '아, 네 집 표시가 제일 커.'] },
      4: { title: '특별호 마을 소식지', exprs: ['wow', 'shy', 'happy'], bubbles: ['있잖아, 소식지 특별호래.', '첫 줄에 네 이름이 실렸대.', '아, 내가 밤새 꾹꾹 썼어.'] }
    },
    'sleep-2': {
      2: { title: '소리 없는 경첩', exprs: ['base', 'shy', 'happy'], bubbles: ['네 집 문 경첩을 봤어.', '기름 한 방울 쳤어. 툭.', '이제 소리 안 나.'] },
      3: { title: '밤의 목공 작업', exprs: ['shy', 'base', 'happy'], bubbles: ['광장 벤치 판자를 갈았어.', '아무도 못 보게 밤에 했어. 쿵.', '네 발소리는 금방 알아.'] },
      4: { title: '여덟 모서리 식탁', exprs: ['base', 'shy', 'happy'], bubbles: ['네모만 깎다 팔각을 깎았어.', '네가 앉을 자리부터 닦았어. 툭.', '안 흔들려. 튼튼해. 통.'] }
    },
    'sleep-3': {
      2: { title: '창턱의 새 자리', exprs: ['base', 'shy', 'happy'], bubbles: ['회색, 흰색, 줄무늬 돌.', '맨 끝 빈칸. 네 발자국.', '이제 아는 발.'] },
      3: { title: '백 년 구른 결', exprs: ['shy', 'base', 'happy'], bubbles: ['물에 젖은 줄무늬 돌.', '파랑, 회색, 검정 결.', '손에 얹어. 차가운 돌.'] },
      4: { title: '파랑 자리의 바다유리', exprs: ['wow', 'shy', 'happy'], bubbles: ['빨강, 주황, 노랑, 초록.', '파랑 자리. 바다유리 한 알.', '네 몫 흰 돌, 맨 앞줄.'] }
    },
    'sleep-4': {
      2: { title: '풀리지 않는 가방끈', exprs: ['wow', 'base', 'happy'], bubbles: ['어이. 네 가방끈을 봤지.', '고래가 당겨도 안 풀리게', '단단하게 다시 묶어 뒀지.'] },
      3: { title: '부두 기둥의 찻잔', exprs: ['shy', 'base', 'happy'], bubbles: ['사실 만 밖은 안 나가 봤지.', '부두에서 배 묶으며 들었지.', '너에겐 처음 털어놓는 얘기지.'] },
      4: { title: '처음 묶은 리본', exprs: ['wow', 'shy', 'happy'], bubbles: ['어이. 밤새 연습한 리본이지.', '옭매듭 말고 진짜 리본이지.', '산만 한 밧줄 끝에 달았지.'] }
    },
    stylist: {
      2: { title: '집게 끝의 색 견본', exprs: ['base', 'shy', 'happy'], bubbles: ['내 집게 끝 봐.', '네 머리 빛깔 먼저 칠해 봤어.', '병에 이름 붙였어. 끝.'] },
      3: { title: '빗 셋의 이름', exprs: ['shy', 'base', 'happy'], bubbles: ['머리 위 빗 셋, 이름 있어.', '번개, 파도, 소라. 다 외울게.', '네 차례엔 셋 다 쓸게. 끝.'] },
      4: { title: '첫 번째 땋기 작품', exprs: ['wow', 'shy', 'happy'], bubbles: ['앉아. 가만.', '미역 땋기 연습 다 마쳤어.', '네 머리부터 묶어 줄게. 끝.'] }
    }
  };

  var TEXT = {
    head: '이웃',
    open: '이웃 수첩',
    note: '말을 걸고 선물을 나누면 사이가 깊어져. 하루에 한 번씩.',
    quiet: '아직 인사만 하는 사이야.',
    favHead: '오늘의 부탁',
    favDone: '부탁을 들어줬어',
    favReward: function (n) { return '조개 ' + n + ' 받기'; },
    favClaim: '답례 받기',
    favWhy: '부탁은 이웃이 하나씩 돌아가며 해.',
    points: function (p, next) { return next == null ? '사이 ' + p : '사이 ' + p + ' · 다음 칸까지 ' + next; },
    talked: '말 걸었어',
    talkNone: '말 안 걸었어',
    giftDone: '선물했어',
    giftNone: '선물 전',
    giftHead: '선물',
    giftAsk: function (nm, what) { return nm + '에게 ' + what + ' 선물할까?'; },
    giftYes: '선물하기',
    giftNo: '그만',
    giftNoneHave: '선물할 것이 없어. 씨앗 · 염료 · 조개 · 식탁 요리 · 기념품이 있어야 해.',
    knownHead: '알아낸 것',
    knownNone: '선물을 건네 보면 아끼는 것이 여기에 적혀.',
    eventsHead: '추억 장면',
    eventReplay: '다시 보기',
    lettersHead: '편지',
    letterNone: '아직 온 편지가 없어.',
    letterNew: '새 편지',
    unread: function (n) { return '새 편지 ' + n + '통'; }
  };

  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function day(x) { return typeof x === 'string' ? x : ''; }

  function stageAt(p) {   /* p 점 → 칸 (idx) */
    var p0 = Math.max(0, p | 0), i = STAGES.length - 1;
    for (; i > 0; i--) if (p0 >= STAGES[i].at) return i;
    return 0;
  }
  function stageInfo(p) {
    var i = stageAt(p), next = i + 1 < STAGES.length ? STAGES[i + 1] : null;
    return { idx: i, name: STAGES[i].name, at: STAGES[i].at, nextAt: next ? next.at : null, next: next ? next.name : null, left: next ? next.at - Math.max(0, p | 0) : 0 };
  }
  /* 이름표는 NPC 명단에서 (없으면 id) — 화면에 '이름' 만 쓴다 */
  function who(id) {
    var N = typeof NPC !== 'undefined' ? NPC : (typeof global !== 'undefined' ? global.NPC : null);
    if (N && N.roster && N.roster[id]) return N.roster[id];
    return null;
  }
  function nameOf(id) { var r = who(id); return r ? r.name : id; }
  function tagOf(id) { return nameOf(id) + ' · 대본'; }

  /* ── 저장 ── */
  /* 제자리에서 채운다 (이웃 칸은 같은 객체를 고쳐 쓴다 — 부르는 쪽이 쥔 칸이 사라지지 않게). 모르는 칸은 그대로 */
  function normalize(S) {
    if (!S) return null;
    if (!isObj(S.user)) S.user = {};
    if (!isObj(S.user.story)) S.user.story = {};
    var st = S.user.story, f = isObj(st.friends) ? st.friends : (st.friends = {});
    if (typeof f.v !== 'number') f.v = 1;
    if (typeof f.at !== 'string') f.at = '';
    if (!isObj(f.n)) f.n = {};
    if (!Array.isArray(f.let)) f.let = [];
    f.let = f.let.filter(function (x) { return isObj(x) && typeof x.id === 'string' && IDS.indexOf(x.id) >= 0 && typeof x.key === 'string' && !!x.key; });
    IDS.forEach(function (id) {
      var r = isObj(f.n[id]) ? f.n[id] : (f.n[id] = {});
      r.p = Math.max(0, r.p | 0);
      if (typeof r.talk !== 'string') r.talk = '';
      if (typeof r.gift !== 'string') r.gift = '';
      if (typeof r.gk !== 'string') r.gk = '';
      if (!isObj(r.shown)) r.shown = {};
      if (!Array.isArray(r.known)) r.known = [];
      else {
        var seenK = {}, cleanK = [];
        r.known.forEach(function (x) {
          if (!isObj(x) || typeof x.key !== 'string' || !x.key || seenK[x.key]) return;
          seenK[x.key] = 1;
          cleanK.push({ key: x.key, name: typeof x.name === 'string' && x.name ? x.name : x.key, like: !!x.like, fish: !!x.fish });
        });
        r.known = cleanK.slice(-16);
      }
      if (!isObj(r.seenEv)) r.seenEv = {};
    });
    Object.keys(f.n).forEach(function (id) { if (IDS.indexOf(id) < 0 && !isObj(f.n[id])) delete f.n[id]; });   /* 모르는 이웃 칸은 두되 깨진 것만 지운다 */
    if (f.fav !== null && f.fav !== undefined && (!isObj(f.fav) || IDS.indexOf(f.fav.id) < 0 || ACTS.indexOf(f.fav.act) < 0)) f.fav = null;
    if (f.fav === undefined) f.fav = null;
    if (f.act !== null && f.act !== undefined && !isObj(f.act)) f.act = null;
    if (isObj(f.act)) { if (!isObj(f.act.n)) f.act.n = {}; if (!isObj(f.act.who)) f.act.who = {}; }
    return f;
  }
  function book(S) { return normalize(S); }
  function rec(S, id) { var b = book(S); return b.n[id] || (b.n[id] = { p: 0, talk: '', gift: '', gk: '', shown: {}, known: [], seenEv: {} }); }

  /* 하루 칸 (act) — 날이 바뀌면 비운다 */
  function acts(S, today) {
    var b = book(S);
    if (!b.act || b.act.day !== today) b.act = { day: today, n: {}, who: { talk: [] } };
    if (!isObj(b.act.n)) b.act.n = {};
    if (!isObj(b.act.who)) b.act.who = {};
    if (!Array.isArray(b.act.who.talk)) b.act.who.talk = [];
    return b.act;
  }
  function have(S, act, today) {
    var b = book(S), a = b.act && b.act.day === today ? b.act : null;
    if (!a) return 0;
    if (act === 'talk') return Array.isArray(a.who.talk) ? a.who.talk.length : 0;
    return a.n[act] | 0;
  }

  /* ── 사이 오르기 ── */
  function lettersAt(id, stage) {   /* 그 칸에서 보내는 편지 (없으면 null) */
    var list = LETTERS[id] || [], out = null;
    list.forEach(function (L) { if (L.at === stage) out = L; });
    return out;
  }
  function hasLetter(b, id, key) {
    return b.let.some(function (x) { return x.id === id && x.key === key; });
  }
  function deliver(b, id, stage, today) {   /* 그 칸의 편지를 아직 안 받았으면 더한다 */
    var L = lettersAt(id, stage); if (!L || hasLetter(b, id, L.key)) return null;
    var row = { id: id, key: L.key, day: today, read: false };
    b.let.push(row); return row;
  }
  function eventFor(id, stage) {
    var ev = (EVENTS[id] || {})[stage];
    if (!ev) return null;
    return {
      id: id,
      stage: stage,
      stageName: (STAGES[stage] && STAGES[stage].name) || '',
      title: ev.title,
      exprs: ev.exprs.slice(),
      bubbles: ev.bubbles.slice()
    };
  }
  function eventsUnlocked(S, id) {
    var r = rec(S, id), st = stageAt(r.p), out = [];
    [2, 3, 4].forEach(function (k) {
      if (st >= k && EVENTS[id] && EVENTS[id][k]) {
        var ev = eventFor(id, k);
        ev.seen = !!(r.seenEv && r.seenEv[k]);
        out.push(ev);
      }
    });
    return out;
  }
  /* 점수 더하기 → { p, stageUp: [칸…], line: [풍선…] | null, letters: [편지…], event: {…} | null } */
  function add(S, id, n, today) {
    var b = book(S), r = rec(S, id), before = stageAt(r.p);
    r.p = Math.max(0, r.p | 0) + Math.max(0, n | 0);
    var after = stageAt(r.p), ups = [], lines = [], letters = [], ev = null, i;
    for (i = before + 1; i <= after; i++) ups.push(i);
    /* 한 번에 두 칸 넘게 올라도 말은 마지막 칸 것 하나만 (목소리가 겹치지 않게) */
    if (ups.length) {
      var top = ups[ups.length - 1], seed = (SEEDS[id] || {})[top];
      if (seed && seed[0]) lines = seed[(hash(today + id + top) % seed.length)].slice();
      if (EVENTS[id] && EVENTS[id][top] && !(r.seenEv && r.seenEv[top])) {
        if (!isObj(r.seenEv)) r.seenEv = {};
        r.seenEv[top] = today || '1';
        ev = eventFor(id, top);
      }
    }
    ups.forEach(function (st) { var L = deliver(b, id, st, today); if (L) letters.push(L); });
    if (!b.at) b.at = today;
    return { id: id, p: r.p, added: Math.max(0, n | 0), from: before, to: after, stageUp: ups, line: lines.length ? lines : null, letters: letters, event: ev };
  }

  /* 말 걸기 — 그 이웃에게 하루 한 번 +1. NPC.gate 에 막혀 아무 말도 안 나온 줄은 부르지 않는다 (부르는 쪽이 지킨다) */
  function talk(S, id, today) {
    if (IDS.indexOf(id) < 0) return null;
    var b = book(S), r = rec(S, id), a = acts(S, today);
    if (r.talk === today) return { id: id, already: true, added: 0, line: null, letters: [], stageUp: [], favor: null, event: null };
    r.talk = today;
    if (a.who.talk.indexOf(id) < 0) a.who.talk.push(id);
    var res = add(S, id, 1, today);
    res.already = false;
    res.favor = favCheck(S, 'talk', today);
    return res;
  }

  /* 선물: 무엇을 주나 · 그 이웃이 아끼나 → 점수. 물고기 선물은 관찰 후 놓아주기 (동족상잔 없음) */
  function isFishGift(kind, info) {
    if (kind !== 'catch' || !isObj(info)) return false;
    return info.act === 'fish' || !!(info.id && FISH_IDS[info.id]);
  }
  var FAV_CROP_IDS = { cafe: 1, goods: 1, 'sleep-4': 1 };
  var FAV_MINERAL_IDS = { goods: 1, stylist: 1, clothes: 1, 'sleep-3': 1 };
  function isFavGift(id, kind, info) {
    if (IDS.indexOf(id) < 0 || !GIFT[kind]) return false;
    if (isFishGift(kind, info)) return false;
    if (LIKE[id] === kind) return true;
    if (kind === 'wood' && id === 'sleep-2') return true;
    if (kind === 'crop' && FAV_CROP_IDS[id]) return true;
    if (kind === 'mineral' && FAV_MINERAL_IDS[id]) return true;
    if (kind === 'catch' && isObj(info) && info.id && Array.isArray(FAV_CATCH[id])) {
      return FAV_CATCH[id].indexOf(info.id) >= 0;
    }
    return false;
  }
  function giftPoint(id, kind, info) {
    var g = GIFT[kind]; if (!g) return 0;
    var like = isFavGift(id, kind, info);
    var base = Math.min(POINT_MAX, g.p + (like ? 1 : 0));
    if (isObj(info) && info.birthday) return Math.min(6, base + 2);
    return base;
  }
  function knownOf(S, id) {
    var r = rec(S, id);
    return Array.isArray(r.known) ? r.known.map(function (x) {
      return { key: x.key, name: x.name, like: !!x.like, fish: !!x.fish };
    }) : [];
  }
  function gift(S, id, kind, info, today) {
    if (IDS.indexOf(id) < 0 || !GIFT[kind]) return { ok: false, why: 'kind' };
    info = isObj(info) ? info : {};
    var b = book(S), r = rec(S, id);
    if (r.gift === today) return { ok: false, why: 'day' };
    if (kind === 'souvenir' && info.id && r.shown[info.id]) return { ok: false, why: 'shown' };
    r.gift = today; r.gk = kind;
    if (kind === 'souvenir' && info.id && typeof info.id === 'string') r.shown[info.id] = today;
    acts(S, today).n.gift = (acts(S, today).n.gift | 0) + 1;
    var fish = isFishGift(kind, info);
    var like = isFavGift(id, kind, info);
    var bday = !!info.birthday;
    var line = fish && FISH_RELEASE[id] ? FISH_RELEASE[id] : ((like || bday) ? GIFT_LINE[id].like[0] : GIFT_LINE[id].plain[0]);
    var what = info.name || GIFT[kind].name;
    var kkey = kind + (info.id ? ':' + info.id : (info.color ? ':' + info.color : ''));
    if (!Array.isArray(r.known)) r.known = [];
    var kFound = false;
    for (var ki = 0; ki < r.known.length; ki++) {
      if (r.known[ki].key === kkey) {
        r.known[ki].name = what; r.known[ki].like = like; r.known[ki].fish = fish;
        kFound = true; break;
      }
    }
    if (!kFound) {
      r.known.push({ key: kkey, name: what, like: like, fish: fish });
      if (r.known.length > 16) r.known.shift();
    }
    var res = add(S, id, giftPoint(id, kind, info), today);
    res.ok = true; res.like = like; res.fish = fish; res.birthday = bday;
    res.expr = (like || bday) ? 'happy' : (fish ? 'wow' : 'base');
    res.giftLine = line.slice(); res.what = what;
    res.favor = favCheck(S, 'gift', today);
    return res;
  }

  /* ── 오늘의 부탁 ── */
  function favCan(id, can) {
    var f = FAV[id]; if (!f) return false;
    return !can || can[f.act] !== false;
  }
  /* 오늘의 부탁 (하루 하나 · 할 수 있는 이웃 가운데서 날짜로 돈다). 오늘 것이 이미 있으면 그대로 — 보상은 [받기] (claim) */
  function fav(S, today, can) {
    var b = book(S);
    if (b.fav && b.fav.day === today && IDS.indexOf(b.fav.id) >= 0) return favView(S, b.fav, today);
    var pool = IDS.filter(function (id) { return favCan(id, can); });
    if (!pool.length) { b.fav = null; return null; }
    var pick = pool[hash('fav|' + today) % pool.length], f = FAV[pick];
    b.fav = { day: today, id: pick, act: f.act, need: f.need, paid: false };
    return favView(S, b.fav, today);
  }
  function favView(S, f, today) {
    var spec = FAV[f.id] || {}, have0 = have(S, f.act, today), need = f.need || spec.need || 1;
    return { id: f.id, name: nameOf(f.id), act: f.act || spec.act, need: need, have: Math.min(have0, need), done: !!f.done || have0 >= need, paid: !!f.paid, reward: spec.reward | 0, p: spec.p | 0, line: (spec.line && spec.line[0] ? spec.line[0] : []) };
  }
  /* 한 일을 오늘 장부에 적고, 부탁이 방금 끝났으면 done (보상은 claim) */
  function favCheck(S, act, today) {
    var b = book(S), f = b.fav;
    if (!f || f.day !== today || f.paid) return null;
    var spec = FAV[f.id]; if (!spec || f.act !== act) return null;
    if (have(S, act, today) < (f.need || spec.need || 1)) return null;
    if (f.done) return null;
    f.done = true;
    return { id: f.id, name: nameOf(f.id), reward: spec.reward | 0, p: spec.p | 0 };
  }
  /* 부탁의 답례 — 조개 · 사이 · 그 이웃의 말 · 편지. 두 번 눌러도 한 번 */
  function claim(S, today) {
    var b = book(S), f = b.fav;
    if (!f || f.day !== today || f.paid || !f.done) return { ok: false };
    var spec = FAV[f.id]; if (!spec) return { ok: false };
    f.paid = true;
    var r = add(S, f.id, spec.p || 2, today);
    return { ok: true, id: f.id, name: nameOf(f.id), shells: spec.reward | 0, p: r.added, line: r.line, letters: r.letters, event: r.event };
  }
  /* 한 일 하나를 적는다 (말 걸기 · 선물은 talk · gift 가 스스로 적는다 — 달리기 · 물 주기 · 조개 줍기 · 편지 읽기) */
  function mark(S, act, today, id) {
    if (ACTS.indexOf(act) < 0) return { favors: null };
    var a = acts(S, today);
    if (act === 'talk') { if (id && a.who.talk.indexOf(id) < 0) a.who.talk.push(id); }
    else a.n[act] = (a.n[act] | 0) + 1;
    return { favors: favCheck(S, act, today) };
  }

  /* ── 편지 ── */
  function lettersOf(S, id) {
    var b = book(S), list = LETTERS[id] || [], out = [];
    list.forEach(function (L) {
      var got = null;
      b.let.forEach(function (x) { if (x.id === id && x.key === L.key) got = x; });
      if (got) out.push({ id: id, key: L.key, day: got.day, read: !!got.read, lines: L.lines.slice(), n: out.length + 1 });
    });
    return out;
  }
  function unread(S, id) {
    var all = lettersOf(S, id), n = 0;
    all.forEach(function (x) { if (!x.read) n++; });
    return n;
  }
  function unreadAll(S) { var n = 0; IDS.forEach(function (id) { n += unread(S, id); }); return n; }
  function read(S, id, key, today) {
    var b = book(S), row = null;
    b.let.forEach(function (x) { if (x.id === id && x.key === key) row = x; });
    if (!row) return null;
    row.read = true;
    var L = null; (LETTERS[id] || []).forEach(function (x) { if (x.key === key) L = x; });
    if (!L) return null;
    return { id: id, key: key, day: row.day, read: true, lines: L.lines.slice() };
  }

  /* ── 화면용 ── */
  function view(S, today) {
    var b = book(S), out = [];
    IDS.forEach(function (id) {
      var r = b.n[id] || { p: 0 }, st = stageInfo(r.p);
      out.push({
        id: id, name: nameOf(id), p: r.p, stage: st.idx, stageName: st.name, next: st.next, left: st.left, nextAt: st.nextAt,
        talked: r.talk === today, gifted: r.gift === today, unread: unread(S, id), like: LIKE[id], likeName: GIFT[LIKE[id]].name,
        known: knownOf(S, id), tasteHint: st.idx >= 1 ? (TASTE_HINT[id] || '') : '', events: eventsUnlocked(S, id)
      });
    });
    return out;
  }
  function summary(S) {
    var b = book(S), deep = 0, p = 0;
    IDS.forEach(function (id) { var r = b.n[id] || {}; if ((r.p | 0) >= STAGES[2].at) deep++; p += Math.max(0, r.p | 0); });
    return { deep: deep, unread: unreadAll(S), points: p };
  }
  function giftList(S, id, inv) {   /* 지금 이 이웃에게 줄 수 있는 것 (가진 것을 밖에서 받는다: shells · seeds · dyes · dish · souvenirs) */
    inv = isObj(inv) ? inv : {};
    var r = rec(S, id), out = [];
    var knownMap = {};
    (Array.isArray(r.known) ? r.known : []).forEach(function (k) { knownMap[k.key] = k; });
    function markKnown(item, kkey) {
      var k = knownMap[kkey];
      if (k) { item.knownLike = !!k.like; item.knownFish = !!k.fish; }
      return item;
    }
    if ((inv.seeds | 0) > 0) out.push(markKnown({ kind: 'seed', label: '씨앗 1', have: inv.seeds | 0, p: giftPoint(id, 'seed') }, 'seed'));
    var dyes = isObj(inv.dyes) ? inv.dyes : {};
    Object.keys(dyes).forEach(function (c) {
      if ((dyes[c] | 0) > 0) {
        out.push(markKnown({ kind: 'dye', color: c, name: (inv.dyeNames && inv.dyeNames[c]) || c, label: ((inv.dyeNames && inv.dyeNames[c]) || c) + ' 염료 1', have: dyes[c] | 0, p: giftPoint(id, 'dye') }, 'dye:' + c));
      }
    });
    if ((inv.shells | 0) >= GIFT.shell.need) out.push(markKnown({ kind: 'shell', label: '조개 3', have: inv.shells | 0, p: giftPoint(id, 'shell') }, 'shell'));
    (Array.isArray(inv.catches) ? inv.catches : []).forEach(function (c) {   /* 12-14: 채집한 것 (물고기 · 곤충 · 열매) — 하나씩 */
      if (!c || !c.id || !(c.n | 0)) return;
      out.push(markKnown({ kind: 'catch', id: c.id, act: c.act || '', name: c.name || c.id, label: (c.name || c.id) + ' 1', have: c.n | 0, p: giftPoint(id, 'catch', c), fish: isFishGift('catch', c) }, 'catch:' + c.id));
    });
    (Array.isArray(inv.crops) ? inv.crops : []).forEach(function (cp) {
      if (!cp || !cp.id || !(cp.n | 0)) return;
      out.push(markKnown({ kind: 'crop', id: cp.id, name: cp.name || cp.id, label: (cp.name || cp.id) + ' 1', have: cp.n | 0, p: giftPoint(id, 'crop', cp) }, 'crop:' + cp.id));
    });
    (Array.isArray(inv.minerals) ? inv.minerals : []).forEach(function (mn) {
      if (!mn || !mn.id || !(mn.n | 0)) return;
      out.push(markKnown({ kind: 'mineral', id: mn.id, name: mn.name || mn.id, label: (mn.name || mn.id) + ' 1', have: mn.n | 0, p: giftPoint(id, 'mineral', mn) }, 'mineral:' + mn.id));
    });
    if ((inv.wood | 0) > 0) out.push(markKnown({ kind: 'wood', name: '장작', label: '장작 1', have: inv.wood | 0, p: giftPoint(id, 'wood') }, 'wood'));
    if (inv.dish && inv.dish.name) out.push(markKnown({ kind: 'dish', label: inv.dish.name, name: inv.dish.name, have: 1, p: giftPoint(id, 'dish'), id: inv.dish.id }, 'dish' + (inv.dish.id ? ':' + inv.dish.id : '')));
    (Array.isArray(inv.souvenirs) ? inv.souvenirs : []).forEach(function (s) {
      if (!s || !s.id || r.shown[s.id]) return;
      out.push(markKnown({ kind: 'souvenir', id: s.id, name: s.name || s.id, label: (s.name || s.id) + ' 보여 주기', have: 1, p: giftPoint(id, 'souvenir') }, 'souvenir:' + s.id));
    });
    return out;
  }
  function giftCap(S, id) { return rec(S, id).gk || ''; }
  /* 12-13 (트랙2): 사이가 깊어지면 말 걸기에 그 이웃의 '친밀도 씨앗' 줄이 섞인다 — 지금 칸까지 열린 씨앗 줄 전부.
     씨앗 줄은 docs/NPC_BIBLE.md 4절 그대로라 지어낸 말이 아니고, 칸이 오를 때 한 번만 말하던 걸 말 걸기에서 다시 말할 수 있게 한다 (말풀이 5줄 → 8줄) */
  function seedsFor(id, stage) {
    var out = [], s = SEEDS[id];
    if (!s) return out;
    var st = typeof stage === 'number' ? stage : 0;
    [2, 3].forEach(function (k) { if (st >= k && Array.isArray(s[k])) s[k].forEach(function (v) { out.push(v.slice()); }); });
    return out;
  }
  /* 계절 · 날씨 · 시간대에 맞는 생활 대사 묶음 (NPC.line extra.more 에 더해 쓰인다) */
  function worldTalk(id, ctx) {
    var w = WORLD_LINES[id], out = [];
    if (!w || !isObj(ctx)) return out;
    if (ctx.season && Array.isArray(w[ctx.season])) out.push(w[ctx.season].slice());
    if ((ctx.weather === 'rain' || ctx.weather === 'snow') && Array.isArray(w[ctx.weather])) out.push(w[ctx.weather].slice());
    if (typeof ctx.hour === 'number') {
      if (ctx.hour < 11 && Array.isArray(w.morning)) out.push(w.morning.slice());
      else if (ctx.hour >= 17 && Array.isArray(w.evening)) out.push(w.evening.slice());
    }
    return out;
  }
  /* 3D 초상 표정 결정기 ('base' | 'happy' | 'shy' | 'wow') — 난수 없음, 상황/단계별 일관 표정 */
  var EXPRS = { base: 1, happy: 1, shy: 1, wow: 1 };
  function exprFor(id, key, opts) {
    opts = isObj(opts) ? opts : {};
    if (opts.expr && EXPRS[opts.expr]) return opts.expr;
    var k = String(key || '');
    if (k === 'friend.gift') return opts.like ? 'happy' : (opts.fish ? 'wow' : 'base');
    if (k === 'friend.up' || k === 'friend.event') return 'shy';
    if (k === 'friend.claim' || k === 'shop.thanks' || k === 'shop.pay' || k === 'cafe.serve' || k === 'cafe.gift' || k === 'salon.after' || k === 'contest.podium') return 'happy';
    if (k === 'shop.none' || k === 'salon.short') return 'shy';
    if (k === 'home.first' || k === 'contest.open' || k === 'contest.start' || k === 'contest.result') return 'wow';
    if (k === 'talk' || k === 'home.again' || k === 'home.in') {
      var st = opts.stage | 0;
      var h = hash(String(id || '') + '|' + k + '|' + String(opts.seed || 0));
      if (st >= 3) return ['happy', 'base', 'shy'][h % 3];
      if (st >= 1) return ['base', 'happy', 'base'][h % 3];
      return 'base';
    }
    return 'base';
  }
  /* 12-13 (트랙2): 오늘의 부탁을 말 걸기에서 — 그 이웃이 오늘 부탁한 이웃이고 아직 답례 전이면 부탁을 꺼낸다.
     { kind: 'ask', line } = 아직 안 함 (이웃이 부탁하는 말 그대로) · { kind: 'pay' } = 다 함 (받기는 claim — 앱이 부른다) · null = 할 말 없음 */
  function favTalk(S, id, today, can) {
    if (IDS.indexOf(id) < 0) return null;
    var f = fav(S, today, can);
    if (!f || f.id !== id || f.paid) return null;
    if (f.done) return { kind: 'pay', id: id, name: f.name, act: f.act, need: f.need, have: f.have, shells: f.reward | 0, p: f.p | 0 };
    return { kind: 'ask', id: id, name: f.name, act: f.act, need: f.need, have: f.have, shells: f.reward | 0, p: f.p | 0, line: f.line };
  }

  return {
    IDS: IDS, STAGES: STAGES, GIFT: GIFT, LIKE: LIKE, FAV_CATCH: FAV_CATCH, FISH_IDS: FISH_IDS, TASTE_HINT: TASTE_HINT,
    FAV: FAV, SEEDS: SEEDS, LETTERS: LETTERS, GIFT_LINE: GIFT_LINE, FISH_RELEASE: FISH_RELEASE, WORLD_LINES: WORLD_LINES, EVENTS: EVENTS,
    TEXT: TEXT, POINT_MAX: POINT_MAX, ACTS: ACTS,
    normalize: normalize, book: book, stageAt: stageAt, stageInfo: stageInfo, nameOf: nameOf, tagOf: tagOf, hash: hash,
    talk: talk, gift: gift, giftPoint: giftPoint, isFavGift: isFavGift, isFishGift: isFishGift, giftList: giftList, giftCap: giftCap, knownOf: knownOf,
    fav: fav, claim: claim, mark: mark, have: have, acts: acts, favTalk: favTalk, seedsFor: seedsFor, worldTalk: worldTalk,
    eventFor: eventFor, eventsUnlocked: eventsUnlocked, exprFor: exprFor,
    lettersOf: lettersOf, unread: unread, unreadAll: unreadAll, read: read,
    view: view, summary: summary, add: add
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FRIENDSHIP;
