# 12-12 — 이동·카메라·조작감: 뛸 때 화면 덜컹 · 앞보기 출렁

갈래 `fix/camera-run-smooth-and-controls` (바탕 = #44~#47 머지 뒤 `claude/game-launch-completion-hwvre5`). 주인 제보 "뛸 때 화면 흔들림 · 앞보기 출렁임 · 뛰기 시작이 늦다".

## 잰 방법

`probe.js` — 12 가지 뛰기 자리를 1/60 s 프레임으로 민다 (마당 · 마을 길 · 다락, 각각 60 fps / 30 fps / 0.1 s 버벅임 / 2× 화면 / 방향 전환 / 서기). 프레임마다 `APP.scene.camTrace()` (그려진 카메라 · 반올림 전 밀기 · 캐릭터의 화면 자리) 를 적고, `stats.py` 가 센다.

    node wip/round8/cam-smooth/probe.js . wip/round8/cam-smooth/before.json before
    node wip/round8/cam-smooth/probe.js . wip/round8/cam-smooth/after.json  after
    python3 wip/round8/cam-smooth/stats.py wip/round8/cam-smooth/before.json wip/round8/cam-smooth/after.json

- `charShake` — 캐릭터가 화면에서 한 칸 갔다가 4 프레임 안에 거꾸로 오는 횟수 (떨림)
- `groundShake` — 카메라(땅)가 같은 잣대로 떠는 횟수
- `charStepMax` / `camStepMax` — 프레임당 최대 이동 (아트px)
- `camAccMax` — 밀기 속도의 프레임 사이 변화 (아트px / 1/60 s)
- `charSpread` — 뛰는 동안 캐릭터가 화면에서 움직인 폭 = 앞보기 밀었다 당김 + 따라가기 띠

## 결과 (요약)

| 자리 | 캐릭터 떨림 | 캐릭터가 화면에서 움직인 폭 |
|---|---|---|
| 마당 60 fps | 0 → 0 | 33 → 20 |
| 마당 30 fps | 1 → 0 | 11 → 11 |
| 마당 2× | 1 → 0 | 66 → 38 |
| 마당 2× · 30 fps | 1 → 0 | 23 → 23 |
| 마당 방향 전환 2× | 1 → 0 | 85 → 85 |
| 마을 60 fps | 0 → 0 | 19 → 19 |
| 마을 방향 전환 | 3 → 0 | 40 → 41 |
| 다락 방향 전환 2× | 4 → 0 | 97 → 95 |

12 자리 캐릭터 떨림 합계 **16 → 1**. 땅 떨림은 어느 자리에서도 0. 전체 표는 `stats.txt`.

## 고친 자리 (`js/scene3d.js`)

1. `camLock` — "매끄러운 카메라 자리에서 1 아트px 안" 이던 잠금 여유를 **한 프레임에 움직인 만큼** (`1 + min(3, |v| * 0.5)`, 걷는 동안만) 으로. 넘으면 가장 가까운 칸으로 툭 가지 않고 한 칸씩 따라붙는다. 잠금이 풀리는 프레임의 밀기 옮김은 따라가기(`PAN.mode 'follow'`) 중에도 한다.
2. `WSTATE.la` (앞보기) — 상한 `0.9 → 0.55 m`, 옮기는 시간 `0.6 → 0.9 s`, 속도 계수 `0.3 → 0.22 s`.
3. `PL_DASH_HOLD` — `0.6 → 0.45 s`, 뛰기 속도는 `0.16 s` 램프 (`PL.dashK`).

## 시험

`tools/test-light.js` L12 에 `yardZoom` (2× · 30 fps 로 뛰기) 을 더했다. 기존 L12 셋 (마당 · 마을 · 다락) 과 같은 잣대 (떨림 ≤ 2 · 땅 떨림 ≤ 2 · 가속 ≤ 1.5 · 서고 나서 ≤ 2).

이 환경에서 끝까지 돌린 것: `npm test` exit 0 · `test-npc-live` 104 · `test-village-live` 435 · `subset-fonts.py --check` stale 없음. `test-light` 의 L8 (넓은 바탕) · L10 (빠른 이동 창) 9 건은 손대기 전 코드에서도 똑같이 실패한다 (이 환경의 넓은 바탕 그리기 몫 — 대조 확인).
