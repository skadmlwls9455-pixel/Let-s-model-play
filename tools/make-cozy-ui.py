#!/usr/bin/env python3
"""tools/make-cozy-ui.py — 100% 코드 기반 수공예 목공·양피지·황동 9-slice UI 아트 생성기

AI 생성형 이미지를 일절 사용하지 않고, 결정적 수학 함수(목재 나이테·가죽/종이 섬유 노이즈·
면취(chamfer) 베벨 법선·황동 구면 하이라이트·제비꼬리 리본 윤곽)만으로
부드러운 동화(toy) 모드 전용 2x 슈퍼샘플링 9-slice PNG 10종을 assets/ui/cozy/ 에 생성한다.

실행:
  python3 tools/make-cozy-ui.py
"""
import math
import os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, 'assets', 'ui', 'cozy')
os.makedirs(OUT_DIR, exist_ok=True)


# ── 결정적 해시 & 부드러운 2D 밸류 노이즈 (순수 파이썬 · 재현성 100%) ──
def h2(ix, iy, seed=0):
    n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFFFFFF) / 4294967296.0


def smooth_noise(x, y, seed=0):
    ix, iy = int(math.floor(x)), int(math.floor(y))
    fx, fy = x - ix, y - iy
    ux = fx * fx * (3.0 - 2.0 * fx)
    uy = fy * fy * (3.0 - 2.0 * fy)
    a = h2(ix, iy, seed)
    b = h2(ix + 1, iy, seed)
    c = h2(ix, iy + 1, seed)
    d = h2(ix + 1, iy + 1, seed)
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy


def fbm(x, y, seed=0, octaves=3):
    val, amp, freq, norm = 0.0, 0.5, 1.0, 0.0
    for o in range(octaves):
        val += amp * smooth_noise(x * freq, y * freq, seed + o * 31)
        norm += amp
        amp *= 0.5
        freq *= 2.05
    return val / norm


def clamp(v, lo=0, hi=255):
    return lo if v < lo else (hi if v > hi else int(v))


def lerp_rgb(c1, c2, t):
    t = 0.0 if t < 0.0 else (1.0 if t > 1.0 else t)
    return (
        int(c1[0] + (c2[0] - c1[0]) * t),
        int(c1[1] + (c2[1] - c1[1]) * t),
        int(c1[2] + (c2[2] - c1[2]) * t),
    )


def chamfer_poly(x0, y0, x1, y1, ch):
    """모서리가 깎인(octagonal woodcut chamfer) 비-직사각형 다각형."""
    return [
        (x0 + ch, y0), (x1 - ch, y0),
        (x1, y0 + ch), (x1, y1 - ch),
        (x1 - ch, y1), (x0 + ch, y1),
        (x0, y1 - ch), (x0, y0 + ch),
    ]


def notched_poly(x0, y0, x1, y1, n):
    """안쪽으로 파인(notched/ticket) 수공예 모서리 다각형."""
    return [
        (x0 + n, y0), (x1 - n, y0),
        (x1 - n, y0 + n), (x1, y0 + n),
        (x1, y1 - n), (x1 - n, y1 - n),
        (x1 - n, y1), (x0 + n, y1),
        (x0 + n, y1 - n), (x0, y1 - n),
        (x0, y0 + n), (x0 + n, y0 + n),
    ]


def make_wood_layer(w, h, base_hi, base_lo, seed=11, vertical=False):
    """삼나무/호두나무 수평·수직 결 텍스처 레이어."""
    im = Image.new('RGBA', (w, h))
    px = im.load()
    for y in range(h):
        for x in range(w):
            u = (y if vertical else x) * 0.018
            v = (x if vertical else y) * 0.12
            warp = fbm(u * 1.4, v * 0.25, seed, 2) * 3.8
            grain = 0.5 + 0.5 * math.sin((v + warp) * 1.45)
            fine = fbm(x * 0.09, y * 0.09, seed + 7, 2)
            t = 0.22 + 0.58 * grain + 0.20 * (fine - 0.5)
            r, g, b = lerp_rgb(base_lo, base_hi, t)
            px[x, y] = (r, g, b, 255)
    return im


def make_parchment_layer(w, h, light_col, warm_col, edge_col, seed=23):
    """따뜻한 수제 양피지 종이 섬유 텍스처 + 은은한 가장자리 그을림."""
    im = Image.new('RGBA', (w, h))
    px = im.load()
    cx, cy = w * 0.5, h * 0.5
    for y in range(h):
        dy = (y - cy) / max(1.0, cy)
        for x in range(w):
            dx = (x - cx) / max(1.0, cx)
            rad = min(1.0, math.sqrt(dx * dx + dy * dy))
            n1 = fbm(x * 0.045, y * 0.045, seed, 3)
            n2 = h2(x, y, seed + 5)
            t = n1 * 0.72 + n2 * 0.14
            base = lerp_rgb(light_col, warm_col, t)
            vig = pow(rad, 2.2) * 0.34
            r, g, b = lerp_rgb(base, edge_col, vig)
            px[x, y] = (r, g, b, 255)
    return im


def draw_brass_rivet(img, cx, cy, r, dark_mode=False):
    """선반으로 깎은 입체 황동 리벳 (음영 홈 + 금속 그라데이션 + 반사광 점)."""
    px = img.load()
    w, h = img.size
    x0, x1 = max(0, int(cx - r - 4)), min(w - 1, int(cx + r + 4))
    y0, y1 = max(0, int(cy - r - 4)), min(h - 1, int(cy + r + 4))
    rim_col = (34, 20, 10) if not dark_mode else (18, 12, 8)
    gold_hi = (255, 238, 174)
    gold_mid = (218, 166, 72) if not dark_mode else (204, 152, 66)
    gold_lo = (122, 78, 26) if not dark_mode else (98, 62, 22)

    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            dx, dy = (x - cx) / r, (y - cy) / r
            d = math.sqrt(dx * dx + dy * dy)
            if d > 1.32:
                continue
            bg = px[x, y]
            if d > 1.0:
                # 바깥 어두운 리벳 홈 테두리
                a = max(0.0, 1.0 - (d - 1.0) / 0.32) * 0.72
                px[x, y] = (
                    clamp(bg[0] * (1 - a) + rim_col[0] * a),
                    clamp(bg[1] * (1 - a) + rim_col[1] * a),
                    clamp(bg[2] * (1 - a) + rim_col[2] * a),
                    bg[3],
                )
            else:
                # 3D 구면 셰이딩 (좌상단 광원)
                nz = math.sqrt(max(0.0, 1.0 - d * d))
                ndotl = max(0.0, (-dx * 0.58 - dy * 0.62 + nz * 0.54))
                c = lerp_rgb(gold_lo, gold_mid, min(1.0, ndotl * 1.15))
                # 스페큘러 하이라이트
                hx, hy = dx + 0.34, dy + 0.36
                spec = math.exp(-(hx * hx + hy * hy) * 9.0)
                c = lerp_rgb(c, gold_hi, min(1.0, spec * 0.92))
                # 가장자리 부드러운 블렌드
                edge_a = 1.0 if d < 0.86 else (1.0 - d) / 0.14
                px[x, y] = (
                    clamp(bg[0] * (1 - edge_a) + c[0] * edge_a),
                    clamp(bg[1] * (1 - edge_a) + c[1] * edge_a),
                    clamp(bg[2] * (1 - edge_a) + c[2] * edge_a),
                    max(bg[3], int(255 * edge_a)),
                )


def draw_dashed_poly(draw, pts, col, width=2, dash=10, gap=7):
    n = len(pts)
    for i in range(n):
        x0, y0 = pts[i]
        x1, y1 = pts[(i + 1) % n]
        dist = math.hypot(x1 - x0, y1 - y0)
        if dist < 1:
            continue
        ux, uy = (x1 - x0) / dist, (y1 - y0) / dist
        pos = 0.0
        while pos < dist:
            end = min(dist, pos + dash)
            draw.line((x0 + ux * pos, y0 + uy * pos, x0 + ux * end, y0 + uy * end), fill=col, width=width)
            pos += dash + gap


def apply_bevel(base_img, mask_img, hi_col, lo_col, thickness=4, strength=0.42):
    """마스크 윤곽을 따라 좌상단 햇살 하이라이트·우하단 깊이 그림자 베벨 적용."""
    w, h = base_img.size
    mpx = mask_img.load()
    bpx = base_img.load()
    for y in range(h):
        for x in range(w):
            a = mpx[x, y]
            if a < 10:
                continue
            # 위·왼쪽 밖이 투명하면 햇살 닿는 윗베벨
            a_up = mpx[x, max(0, y - thickness)]
            a_lt = mpx[max(0, x - thickness), y]
            a_dn = mpx[x, min(h - 1, y + thickness)]
            a_rt = mpx[min(w - 1, x + thickness), y]
            hi = max(0.0, (a - min(a_up, a_lt)) / 255.0)
            lo = max(0.0, (a - min(a_dn, a_rt)) / 255.0)
            r, g, b, al = bpx[x, y]
            if hi > 0.05:
                t = hi * strength
                r, g, b = lerp_rgb((r, g, b), hi_col, t)
            if lo > 0.05:
                t = lo * (strength * 1.15)
                r, g, b = lerp_rgb((r, g, b), lo_col, t)
            bpx[x, y] = (r, g, b, al)


def save_supersampled(img2x, name):
    w, h = img2x.size
    out = img2x.resize((w // 2, h // 2), Image.LANCZOS)
    path = os.path.join(OUT_DIR, name)
    out.save(path, 'PNG', optimize=True)
    print(f'  wrote {name} ({out.size[0]}x{out.size[1]}, {os.path.getsize(path)} B)')


def make_mitred_wood_frame(w, h, base_hi, base_lo, seed=19):
    """진짜 목공 액자처럼 위·아래 변은 가로 나뭇결, 좌·우 변은 세로 나뭇결을 45° 연귀맞춤(mitre) 합성."""
    wh = make_wood_layer(w, h, base_hi, base_lo, seed=seed, vertical=False)
    wv = make_wood_layer(w, h, base_hi, base_lo, seed=seed + 17, vertical=True)
    mask_v = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(mask_v)
    # 왼쪽·오른쪽 45° 연귀 영역 (좌·우 변)
    cy = h / 2.0
    m = min(w, h) / 2.0
    d.polygon([(0, 0), (m, cy), (0, h)], fill=255)
    d.polygon([(w, 0), (w - m, cy), (w, h)], fill=255)
    wh.paste(wv, (0, 0), mask_v)
    return wh


# ── 1. 조각 삼나무 & 황동 리벳 9-slice 시트 패널 (라이트 / 다크) ──
def build_panel(name, dark=False):
    S = 384  # 2x → 192x192 (slice 48px)
    ch = 26
    pad = 8
    rim = 30

    canvas = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    outer_pts = chamfer_poly(pad, pad, S - pad - 1, S - pad - 1, ch)
    mask_outer = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask_outer).polygon(outer_pts, fill=255)

    # 바깥쪽 어두운 잉크 테두리 & 연귀맞춤 원목 프레임
    if not dark:
        wood = make_mitred_wood_frame(S, S, (176, 114, 64), (112, 66, 32), seed=19)
        hi_c, lo_c = (242, 198, 138), (54, 28, 12)
        ink_c = (54, 30, 14, 255)
        groove_c = (72, 42, 20, 255)
        paper = make_parchment_layer(S, S, (250, 241, 224), (236, 222, 196), (206, 182, 146), seed=31)
        stitch_c = (146, 108, 70, 155)
        inner_hi = (255, 250, 240, 175)
    else:
        wood = make_mitred_wood_frame(S, S, (88, 66, 50), (46, 33, 24), seed=29)
        hi_c, lo_c = (158, 126, 94), (16, 10, 8)
        ink_c = (20, 14, 10, 255)
        groove_c = (24, 16, 12, 255)
        paper = make_parchment_layer(S, S, (46, 40, 34), (36, 31, 26), (22, 18, 15), seed=41)
        stitch_c = (196, 162, 110, 125)
        inner_hi = (168, 136, 96, 80)

    apply_bevel(wood, mask_outer, hi_c, lo_c, thickness=8, strength=0.45)
    canvas.paste(wood, (0, 0), mask_outer)

    d = ImageDraw.Draw(canvas)
    d.polygon(outer_pts, outline=ink_c, width=4)

    # 안쪽 파인 홈 + 양피지 내면
    in0, in1 = pad + rim, S - pad - rim - 1
    inner_pts = chamfer_poly(in0, in0, in1, in1, 14)
    mask_in = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask_in).polygon(inner_pts, fill=255)

    # 홈 그림자
    groove_pts = chamfer_poly(in0 - 4, in0 - 4, in1 + 4, in1 + 4, 16)
    d.polygon(groove_pts, fill=groove_c)
    canvas.paste(paper, (0, 0), mask_in)
    d.polygon(inner_pts, outline=inner_hi, width=3)

    # 양피지 안쪽 섬세한 박음질/선 장식
    st_pts = chamfer_poly(in0 + 12, in0 + 12, in1 - 12, in1 - 12, 10)
    draw_dashed_poly(d, st_pts, stitch_c, width=2, dash=10, gap=8)

    # 네 모서리 선반 가공 황동 리벳
    rv_off = pad + rim // 2 + 10
    for rx, ry in [(rv_off, rv_off), (S - rv_off, rv_off), (rv_off, S - rv_off), (S - rv_off, S - rv_off)]:
        draw_brass_rivet(canvas, rx, ry, 10.5, dark_mode=dark)

    save_supersampled(canvas, name)


# ── 2. 모서리 깎인 수공예 양피지 메모 카드 (라이트 / 다크) ──
def build_card(name, dark=False):
    S = 256  # 2x → 128x128 (slice 28px)
    pad = 6
    n = 16
    canvas = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    pts = notched_poly(pad, pad, S - pad - 1, S - pad - 1, n)
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).polygon(pts, fill=255)

    if not dark:
        paper = make_parchment_layer(S, S, (252, 245, 232), (240, 227, 204), (212, 188, 152), seed=53)
        hi_c, lo_c = (255, 253, 246), (146, 110, 72)
        ink_c = (112, 78, 46, 235)
        st_c = (158, 120, 80, 130)
    else:
        paper = make_parchment_layer(S, S, (54, 47, 40), (42, 36, 30), (26, 22, 18), seed=61)
        hi_c, lo_c = (120, 98, 72), (16, 12, 10)
        ink_c = (182, 148, 104, 150)
        st_c = (182, 148, 104, 90)

    apply_bevel(paper, mask, hi_c, lo_c, thickness=6, strength=0.35)
    canvas.paste(paper, (0, 0), mask)
    d = ImageDraw.Draw(canvas)
    d.polygon(pts, outline=ink_c, width=3)
    in_pts = chamfer_poly(pad + 14, pad + 14, S - pad - 15, S - pad - 15, 8)
    draw_dashed_poly(d, in_pts, st_c, width=2, dash=8, gap=7)
    save_supersampled(canvas, name)


# ── 3. 손깎기 원목 단추 & 산호 옻칠 금테 단추 (9-slice) ──
def build_button(name, coral=False):
    W, H = 320, 128  # 2x → 160x64 (slice 22 28)
    pad = 6
    ch = 20
    canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    pts = chamfer_poly(pad, pad, W - pad - 1, H - pad - 9, ch)
    lip_pts = chamfer_poly(pad, pad + 7, W - pad - 1, H - pad - 1, ch)

    # 두꺼운 입체 밑판(물리적 나무 두께)
    d = ImageDraw.Draw(canvas)
    lip_col = (84, 30, 16, 255) if coral else (88, 56, 30, 255)
    d.polygon(lip_pts, fill=lip_col)

    mask = Image.new('L', (W, H), 0)
    ImageDraw.Draw(mask).polygon(pts, fill=255)

    if coral:
        body = make_wood_layer(W, H, (204, 96, 62), (144, 56, 32), seed=73)
        hi_c, lo_c = (255, 198, 156), (72, 24, 14)
        ink_c = (78, 28, 16, 255)
        trim_c = (244, 206, 134, 180)
    else:
        body = make_wood_layer(W, H, (238, 218, 184), (206, 178, 136), seed=83)
        hi_c, lo_c = (255, 248, 232), (118, 82, 48)
        ink_c = (94, 62, 34, 245)
        trim_c = (158, 114, 72, 135)

    apply_bevel(body, mask, hi_c, lo_c, thickness=8, strength=0.45)
    canvas.paste(body, (0, 0), mask)

    d = ImageDraw.Draw(canvas)
    d.polygon(pts, outline=ink_c, width=4)
    in_pts = chamfer_poly(pad + 12, pad + 10, W - pad - 13, H - pad - 19, 12)
    d.polygon(in_pts, outline=trim_c, width=2)

    # 4개 9-slice 비신축 모서리에 배치한 작은 황동 못(stud) — 버튼 높이가 커져도 늘어나지 않음
    for rx, ry in [(32, 24), (W - 32, 24), (32, H - 33), (W - 32, H - 33)]:
        draw_brass_rivet(canvas, rx, ry, 4.4, dark_mode=False)
    save_supersampled(canvas, name)


# ── 4. 제비꼬리 바닷가 두루마리 퀘스트 리본 (왼쪽 원목 봉 + 오른쪽 V컷 제비꼬리) ──
def build_quest_ribbon(name, dark=False):
    W, H = 640, 160  # 2x → 320x80
    canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    rod_x = 34
    top_y, bot_y = 22, H - 22
    mid_y = H // 2
    notch_depth = 34

    # 제비꼬리 리본 본체 윤곽 (오른쪽 끝 V 노치)
    rib_pts = [
        (rod_x, top_y),
        (W - 14, top_y),
        (W - 14 - notch_depth, mid_y),
        (W - 14, bot_y),
        (rod_x, bot_y),
    ]
    mask = Image.new('L', (W, H), 0)
    ImageDraw.Draw(mask).polygon(rib_pts, fill=255)

    if not dark:
        paper = make_parchment_layer(W, H, (250, 239, 214), (233, 214, 178), (192, 162, 118), seed=97)
        hi_c, lo_c = (255, 252, 240), (126, 88, 50)
        ink_c = (92, 60, 34, 240)
        rule_c = (156, 108, 60, 150)
        rod_hi, rod_lo = (182, 116, 62), (96, 54, 24)
    else:
        paper = make_parchment_layer(W, H, (56, 46, 36), (40, 32, 26), (24, 18, 14), seed=107)
        hi_c, lo_c = (138, 108, 76), (14, 10, 8)
        ink_c = (196, 160, 108, 175)
        rule_c = (212, 172, 110, 115)
        rod_hi, rod_lo = (126, 86, 52), (56, 36, 20)

    apply_bevel(paper, mask, hi_c, lo_c, thickness=6, strength=0.38)
    canvas.paste(paper, (0, 0), mask)

    d = ImageDraw.Draw(canvas)
    d.polygon(rib_pts, outline=ink_c, width=4)
    # 위아래 장식 잉크 줄
    d.line((rod_x + 12, top_y + 12, W - 36, top_y + 12), fill=rule_c, width=2)
    d.line((rod_x + 12, bot_y - 12, W - 36, bot_y - 12), fill=rule_c, width=2)

    # 왼쪽 세로 원목 두루마리 축 봉 + 위아래 황동 캡
    rod_w = 24
    rod_x0, rod_x1 = rod_x - rod_w // 2, rod_x + rod_w // 2
    rod_mask = Image.new('L', (W, H), 0)
    ImageDraw.Draw(rod_mask).rounded_rectangle((rod_x0, 14, rod_x1, H - 14), radius=10, fill=255)
    rod_tex = make_wood_layer(W, H, rod_hi, rod_lo, seed=113, vertical=True)
    apply_bevel(rod_tex, rod_mask, (242, 198, 142), (42, 22, 10), thickness=6, strength=0.45)
    canvas.paste(rod_tex, (0, 0), rod_mask)
    d.rounded_rectangle((rod_x0, 14, rod_x1, H - 14), radius=10, outline=ink_c, width=3)

    # 봉 위아래 황동 구슬 마개
    draw_brass_rivet(canvas, rod_x, 16, 11.5, dark_mode=dark)
    draw_brass_rivet(canvas, rod_x, H - 16, 11.5, dark_mode=dark)
    save_supersampled(canvas, name)


# ── 5. 동화책 유목 대화창 프레임 (9-slice) ──
def build_dialog_frame(name):
    W, H = 448, 224  # 2x → 224x112 (slice 36)
    pad = 8
    ch = 24
    rim = 18
    canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    outer = chamfer_poly(pad, pad, W - pad - 1, H - pad - 1, ch)
    m_out = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m_out).polygon(outer, fill=255)

    wood = make_mitred_wood_frame(W, H, (164, 106, 60), (96, 56, 26), seed=127)
    apply_bevel(wood, m_out, (238, 194, 134), (48, 26, 12), thickness=7, strength=0.44)
    canvas.paste(wood, (0, 0), m_out)
    d = ImageDraw.Draw(canvas)
    d.polygon(outer, outline=(52, 28, 14, 255), width=4)

    in_pts = chamfer_poly(pad + rim, pad + rim, W - pad - rim - 1, H - pad - rim - 1, 14)
    m_in = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m_in).polygon(in_pts, fill=255)
    paper = make_parchment_layer(W, H, (253, 246, 232), (242, 229, 204), (214, 190, 154), seed=131)
    canvas.paste(paper, (0, 0), m_in)
    d.polygon(in_pts, outline=(120, 82, 46, 210), width=3)
    st = chamfer_poly(pad + rim + 10, pad + rim + 10, W - pad - rim - 11, H - pad - rim - 11, 10)
    draw_dashed_poly(d, st, (156, 118, 78, 145), width=2, dash=9, gap=7)

    rv = pad + rim // 2 + 10
    for rx, ry in [(rv, rv), (W - rv, rv), (rv, H - rv), (W - rv, H - rv)]:
        draw_brass_rivet(canvas, rx, ry, 8.2, dark_mode=False)
    save_supersampled(canvas, name)


# ── 6. 뾰족한 호두나무 간판 명패 (화자 이름표 · 9-slice) ──
def build_nameplate(name):
    W, H = 320, 96  # 2x → 160x48 (slice 14 26)
    pad = 6
    tip = 26
    mid = H // 2
    pts = [
        (pad + tip, pad), (W - pad - tip, pad),
        (W - pad, mid),
        (W - pad - tip, H - pad - 1), (pad + tip, H - pad - 1),
        (pad, mid),
    ]
    canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    mask = Image.new('L', (W, H), 0)
    ImageDraw.Draw(mask).polygon(pts, fill=255)
    wood = make_wood_layer(W, H, (124, 72, 38), (74, 40, 18), seed=139)
    apply_bevel(wood, mask, (214, 158, 98), (32, 16, 8), thickness=7, strength=0.45)
    canvas.paste(wood, (0, 0), mask)
    d = ImageDraw.Draw(canvas)
    d.polygon(pts, outline=(42, 22, 10, 255), width=4)
    in_pts = [
        (pad + tip + 6, pad + 8), (W - pad - tip - 6, pad + 8),
        (W - pad - 10, mid),
        (W - pad - tip - 6, H - pad - 9), (pad + tip + 6, H - pad - 9),
        (pad + 10, mid),
    ]
    d.polygon(in_pts, outline=(232, 192, 118, 175), width=2)
    draw_brass_rivet(canvas, pad + tip + 12, mid, 5.5, dark_mode=False)
    draw_brass_rivet(canvas, W - pad - tip - 12, mid, 5.5, dark_mode=False)
    save_supersampled(canvas, name)


def main():
    print('Generating 100% code-crafted cozy UI 9-slice assets →', OUT_DIR)
    build_panel('frame_panel.png', dark=False)
    build_panel('frame_panel_dark.png', dark=True)
    build_card('frame_card.png', dark=False)
    build_card('frame_card_dark.png', dark=True)
    build_button('btn_wood.png', coral=False)
    build_button('btn_coral.png', coral=True)
    build_quest_ribbon('quest_ribbon.png', dark=False)
    build_quest_ribbon('quest_ribbon_dark.png', dark=True)
    build_dialog_frame('frame_dlg.png')
    build_nameplate('nameplate.png')
    print('Done! 10 procedural UI chrome assets built cleanly.')


if __name__ == '__main__':
    main()
