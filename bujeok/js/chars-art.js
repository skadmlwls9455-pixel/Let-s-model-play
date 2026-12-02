/* 손그림 캐릭터 목록. tools/make_chars.py 가 만든다 — 손으로 고치지 않는다.
   have: 그림이 있는 일주 번호 (0 = 갑자) · rays: 지지(동물) 번호마다 빛살 7개가 닿는 그림 윤곽까지의 거리 */
(window.BJ = window.BJ || {}).charArt = { dir: 'img/chars/', full: 'img/chars/x/', thumb: 'img/chars/t/', ext: '.webp', type: 'image/webp', fit: 0.9,
  have: [0, 1, 2, 12, 13, 14, 24, 25, 26, 36, 37, 38, 48, 49, 50],
  rays: {"0": [113, 116, 101, 59, 75, 102, 106], "1": [112, 100, 105, 85, 97, 79, 97], "2": [91, 114, 97, 85, 82, 103, 98]} };
