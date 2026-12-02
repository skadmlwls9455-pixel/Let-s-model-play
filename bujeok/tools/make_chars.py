#!/usr/bin/env python3
"""손그림 일주 캐릭터 만들기 — 파란 밑그림 12장 → 일주 60장.

밑그림: 흰 종이 · 먹색 펜선 · 파란(코발트) 크레용으로 칠한 동물 한 마리. 동물마다 한 장.
        <밑그림 폴더>/rat.png ox.png tiger.png rabbit.png dragon.png snake.png
                      horse.png sheep.png monkey.png rooster.png dog.png pig.png
이 도구가 하는 일
  1. 종이(바깥 흰 바탕)만 투명하게 — 얼굴 · 배처럼 그림 안쪽의 흰 곳은 그대로 둔다.
     펜선이 군데군데 끊겨 있어도 종이가 몸 안으로 새어 들지 않게 틈을 먼저 메운다.
  2. 파란 칠을 천간 색으로 바꾼다 (갑을 파랑 그대로 · 병정 빨강 · 무기 노랑 · 경신 흰색 · 임계 검정).
     칠을 '종이 + 칠 + 펜선'으로 풀었다가 새 색으로 다시 섞어서, 크레용 결(흰 점 · 줄)이 그대로 남는다.
     볼의 주황 같은 다른 색은 건드리지 않는다. 검은 몸에서는 몸 안쪽 선(줄무늬 · 팔 선)을 밝게 남긴다.
  3. img/chars/NN.webp (화면용 · NN = 일주 번호 00~59), img/chars/x/NN.webp (내보내기용 큰 그림),
     img/chars/t/NN.webp (표에 넣는 작은 그림) 으로 저장하고, js/chars-art.js 에 '그림이 있는 일주' 목록과
     빛살이 머리 · 귀를 긋지 않게 할 윤곽 거리(동물마다 7개)를 적는다.
     밑그림이 없는 동물은 건너뛴다 (사이트는 도형 캐릭터로 보여 준다).

쓰는 법 (bujeok 폴더에서):
    python3 tools/make_chars.py <밑그림 폴더> [동물 이름 …]
필요한 것: Pillow, numpy
"""
import colorsys
import os
import sys
from collections import deque

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, 'img', 'chars')
MANIFEST = os.path.join(ROOT, 'js', 'chars-art.js')

ANIMALS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'rooster', 'dog', 'pig']
ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water']     # 천간 두 개씩: 갑을 · 병정 · 무기 · 경신 · 임계
TARGETS = {                                                  # 칠 색 (None = 밑그림의 파랑 그대로)
    'wood': None,
    'fire': (226, 62, 36),
    'earth': (255, 224, 92),
    'metal': (255, 255, 255),
    'water': (40, 36, 36),
}
SCREEN, FULL, THUMB = 480, 880, 144                          # 긴 변 픽셀: 화면용 · 내보내기용 · 표
FIT = 0.9                                                    # 카드의 캐릭터 상자(236 x 250)에 넣을 때의 배율 — js/app.js 의 ART_FIT 과 같게
RAY_ANGLES = [3.14159265 * (1.2 + 0.6 * i / 6) for i in range(7)]   # js/card.js 의 빛살 각도와 같게

PAPER = np.array([255.0, 255.0, 255.0])
INK = np.array([34.0, 30.0, 30.0])
CREAM = np.array([242.0, 238.0, 230.0])


# ── 색 바꾸기 ──────────────────────────────────────────────

def hue_of(a):
    r, g, b = a[..., 0] / 255.0, a[..., 1] / 255.0, a[..., 2] / 255.0
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    d = mx - mn
    h = np.zeros_like(mx)
    m = d > 1e-6
    rm = m & (mx == r)
    gm = m & (mx == g) & ~rm
    bm = m & ~rm & ~gm
    h[rm] = ((g - b)[rm] / d[rm]) % 6
    h[gm] = (b - r)[gm] / d[gm] + 2
    h[bm] = (r - g)[bm] / d[bm] + 4
    return h * 60, np.where(mx > 0, d / np.maximum(mx, 1e-6), 0), mx


def paint_colour(a):
    """밑그림의 칠 색: 가장 짙은 파란 점들의 가운데 값."""
    r, g, b = a[..., 0] / 255.0, a[..., 1] / 255.0, a[..., 2] / 255.0
    mx, mn = a.max(axis=2) / 255.0, a.min(axis=2) / 255.0
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    blue = (b > r + 0.15) & (b > g + 0.05) & (sat > 0.5) & (mx > 0.4)
    if blue.sum() < 50:
        return None
    s = sat[blue]
    return np.median(a[blue][s >= np.quantile(s, 0.6)], axis=0)


def blur_frac(mask, radius):
    return np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(radius))).astype(float) / 255.0


def inner_ink(a, P, radius):
    """몸 안쪽 펜선(줄무늬 · 몸 위에 겹친 팔 선)의 무게 0..1 — 둘레에 칠이 많고 흰 종이가 거의 없는 곳.
    눈 · 코는 칠하지 않은 얼굴 위에 있어서 해당하지 않는다."""
    h, s, _ = hue_of(a)
    ph = colorsys.rgb_to_hsv(*(P / 255.0))[0] * 360
    dh = np.abs(((h - ph + 180) % 360) - 180)
    pf = blur_frac((dh < 40) & (s > 0.35), radius)
    wf = blur_frac(a.min(axis=2) >= 236, radius)
    return np.clip((pf - 0.40) / 0.15, 0, 1) * np.clip((0.24 - wf) / 0.10, 0, 1)


def recolor(a, P, target, light_inner=None):
    """a: HxWx3 (0..255, 흰 종이 위). 칠 색 P 를 target 으로. light_inner 가 있으면 그 무게만큼 몸 안쪽 선을 밝게."""
    h, s, v = hue_of(a)
    ph = colorsys.rgb_to_hsv(*(P / 255.0))[0] * 360
    dh = np.abs(((h - ph + 180) % 360) - 180)
    m = np.clip((50 - dh) / 22, 0, 1) * np.clip((s - 0.05) / 0.10, 0, 1)      # 칠 색 둘레의 색만
    pinv = np.linalg.pinv(np.stack([P - PAPER, INK - PAPER], axis=1))          # 점 = 종이 + ca·(칠-종이) + cb·(먹-종이)
    ab = (a - PAPER) @ pinv.T
    ca, cb = np.clip(ab[..., 0], 0, 1.15), np.clip(ab[..., 1], 0, 1.0)
    T = np.array(target, dtype=float)
    if light_inner is None:
        new = PAPER + ca[..., None] * (T - PAPER) + cb[..., None] * (INK - PAPER)
    else:
        dark = np.clip((0.55 - v) / 0.25, 0, 1) * light_inner
        ink = INK + dark[..., None] * (CREAM - INK)
        new = PAPER + ca[..., None] * (T - PAPER) + cb[..., None] * (ink - PAPER)
        m = np.maximum(m, dark)
    return np.clip(a * (1 - m[..., None]) + new * m[..., None], 0, 255)


# ── 종이 걷어 내기 ──────────────────────────────────────────

def flood(passable, seeds):
    h, w = passable.shape
    seen = np.zeros((h, w), dtype=bool)
    dq = deque()
    for y, x in seeds:
        if passable[y, x] and not seen[y, x]:
            seen[y, x] = True
            dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and passable[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True
                dq.append((ny, nx))
    return seen


def page_mask(a, gap, thr=236):
    """그림 바깥의 흰 종이 (가장자리에서 이어진 흰 곳). 펜선의 틈은 2·gap 픽셀까지 메우고 본다."""
    h, w, _ = a.shape
    white = a.min(axis=2) >= thr
    barrier = np.asarray(Image.fromarray(((~white) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * gap + 1))) > 0
    border = [(y, x) for x in range(w) for y in (0, h - 1)] + [(y, x) for y in range(h) for x in (0, w - 1)]
    bg = flood(white & ~barrier, border)
    grown = np.asarray(Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * (gap + 1) + 1))) > 0
    return grown & white


def drop_specks(bg, min_area):
    """동떨어진 작은 점(먼지 · 튄 자국)은 종이로 친다."""
    h, w = bg.shape
    fg = ~bg
    seen = np.zeros((h, w), dtype=bool)
    out = bg.copy()
    ys, xs = np.nonzero(fg)
    for y0, x0 in zip(ys, xs):
        if seen[y0, x0]:
            continue
        dq = deque([(y0, x0)])
        seen[y0, x0] = True
        pts = []
        while dq:
            y, x = dq.popleft()
            pts.append((y, x))
            for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= ny < h and 0 <= nx < w and fg[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    dq.append((ny, nx))
        if len(pts) < min_area:
            for y, x in pts:
                out[y, x] = True
    return out


def with_alpha(rgb, bg):
    """종이를 투명하게. 종이와 맞닿은 가는 띠는 '흰 정도'를 투명도로 바꿔 선 가장자리가 깨끗하게."""
    h, w, _ = rgb.shape
    minc = rgb.min(axis=2)
    band = (np.asarray(Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0) & ~bg
    soft = (((255 - minc).clip(0, 255) / 255.0) / 0.55).clip(0, 1)
    alpha = np.full((h, w), 255.0)
    alpha[bg] = 0
    alpha[band] = soft[band] * 255
    out = rgb.copy()
    sel = band & (soft > 0.02) & (soft < 1)
    out[sel] = (255 - (255 - out[sel]) / np.maximum(soft[sel][:, None], 0.05)).clip(0, 255)
    return np.dstack([out.clip(0, 255), alpha.clip(0, 255)]).astype(np.uint8)


# ── 만들기 ────────────────────────────────────────────────

def ilju_index(stem, branch):
    return (6 * stem - 5 * branch) % 60


def ray_profile(alpha):
    """빛살 가운데(캐릭터 기준 0, -22)에서 각 빛살 방향으로 그림 윤곽까지의 거리 (캐릭터 좌표).
    card.js 가 그림을 놓는 것과 같은 셈: 상자 236·FIT x 250·FIT, 왼쪽 위 (-bw/2, -0.56·bh), 가운데 맞춤."""
    import math
    h, w = alpha.shape
    bw, bh = 236 * FIT, 250 * FIT
    k = min(bw / w, bh / h)
    x0, y0 = -bw / 2 + (bw - w * k) / 2, -0.56 * bh + (bh - h * k) / 2
    out = []
    for a in RAY_ANGLES:
        edge = 0
        for r in range(170, 0, -1):
            px, py = (math.cos(a) * r - x0) / k, (-22 + math.sin(a) * r - y0) / k
            if 0 <= px < w and 0 <= py < h and alpha[int(py), int(px)] > 60:
                edge = r
                break
        out.append(edge)
    return out


def save_sized(img, path, size, quality):
    im = img
    k = size / max(img.size)
    if k < 1:
        im = img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), Image.LANCZOS)
    im.save(path, 'WEBP', quality=quality, method=6)


RAYS = {}


def build(base_dir, only=None):
    for d in ('t', 'x'):
        os.makedirs(os.path.join(OUT, d), exist_ok=True)
    for b, animal in enumerate(ANIMALS):
        if only and animal not in only:
            continue
        src = os.path.join(base_dir, animal + '.png')
        if not os.path.exists(src):
            print('%-8s 밑그림 없음 — 건너뜀' % animal)
            continue
        a = np.asarray(Image.open(src).convert('RGB')).astype(float)
        scale = a.shape[0] / 1024.0
        bg = drop_specks(page_mask(a, max(2, int(round(6 * scale)))), int(40 * scale * scale))
        ys, xs = np.nonzero(~bg)
        pad = int(8 * scale)
        y0, y1 = max(0, ys.min() - pad), min(a.shape[0], ys.max() + 1 + pad)
        x0, x1 = max(0, xs.min() - pad), min(a.shape[1], xs.max() + 1 + pad)
        P = paint_colour(a)
        for stem in range(10):
            if stem % 2 != b % 2:
                continue
            el = ELEMENTS[stem // 2]
            t = TARGETS[el]
            if t is None or P is None:
                var = a
            elif el == 'water':
                var = recolor(a, P, t, inner_ink(a, P, max(6, int(round(16 * scale)))))
            else:
                var = recolor(a, P, t)
            rgba = with_alpha(var, bg)[y0:y1, x0:x1]
            img = Image.fromarray(rgba, 'RGBA')
            idx = ilju_index(stem, b)
            save_sized(img, os.path.join(OUT, '%02d.webp' % idx), SCREEN, 82)
            save_sized(img, os.path.join(OUT, 'x', '%02d.webp' % idx), FULL, 86)
            save_sized(img, os.path.join(OUT, 't', '%02d.webp' % idx), THUMB, 80)
            RAYS[b] = ray_profile(rgba[..., 3])
        print('%-8s 다섯 색 완료 (칠 색 %s, 빛살 %s)' % (animal, None if P is None else [int(v) for v in P], RAYS.get(b)))


def write_manifest():
    import json
    import re
    have = sorted(int(f[:2]) for f in os.listdir(OUT) if f.endswith('.webp') and f[:2].isdigit())
    rays = {}
    if os.path.exists(MANIFEST):      # 이번에 만들지 않은 동물의 윤곽 거리는 그대로 둔다
        m = re.search(r'rays: (\{.*?\})', open(MANIFEST, encoding='utf-8').read())
        if m:
            rays = {int(k): v for k, v in json.loads(m.group(1)).items()}
    rays.update(RAYS)
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        f.write("/* 손그림 캐릭터 목록. tools/make_chars.py 가 만든다 — 손으로 고치지 않는다.\n")
        f.write("   have: 그림이 있는 일주 번호 (0 = 갑자) · rays: 지지(동물) 번호마다 빛살 7개가 닿는 그림 윤곽까지의 거리 */\n")
        f.write("(window.BJ = window.BJ || {}).charArt = { dir: 'img/chars/', full: 'img/chars/x/', thumb: 'img/chars/t/', ext: '.webp', type: 'image/webp', fit: %s,\n" % FIT)
        f.write("  have: %s,\n" % json.dumps(have))
        f.write("  rays: %s };\n" % json.dumps({str(k): rays[k] for k in sorted(rays)}))
    print('목록: %d개 → %s' % (len(have), os.path.relpath(MANIFEST, ROOT)))


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    build(sys.argv[1], set(sys.argv[2:]) or None)
    write_manifest()
