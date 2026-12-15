#!/usr/bin/env python3
"""tools/bake-portraits.py — tools/portraits3d.js 의 Three.js 주민 8명 × 4표정(32종) 3D 흉상을
256x256 슈퍼샘플링 → 144x144 투명 PNG(assets/ui/cozy/port_<id>_<expr>.png)로 사전 베이크.

AI 생성형 이미지 0장 · 100% 코드 기반 Three.js 3D 모델링.
"""
import base64
import functools
import http.server
import os
import threading
from io import BytesIO
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, 'assets', 'ui', 'cozy')
QA_OUT = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/637487e5-c7e1-449e-a56f-4e727628edcb/scratch/verify_3d_portraits.png'
IDS = ['clothes', 'goods', 'cafe', 'sleep-1', 'sleep-2', 'sleep-3', 'sleep-4', 'stylist']
NAMES = {
    'clothes': 'clothes (Sichim)', 'goods': 'goods (Moa)', 'cafe': 'cafe (Neuru)',
    'sleep-1': 'sleep-1 (Tori)', 'sleep-2': 'sleep-2 (Sogeum)', 'sleep-3': 'sleep-3 (Mongdol)',
    'sleep-4': 'sleep-4 (Baetgodong)', 'stylist': 'stylist (Sora)'
}
EXPRS = ['base', 'happy', 'shy', 'wow']

os.makedirs(OUT_DIR, exist_ok=True)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


def main():
    handler = functools.partial(QuietHandler, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()

    try:
        with sync_playwright() as p:
            br = p.chromium.launch(
                executable_path='/usr/bin/google-chrome',
                headless=True,
                args=['--use-gl=angle', '--use-angle=swiftshader']
            )
            pg = br.new_page(viewport={'width': 320, 'height': 320})
            pg.goto(f'http://127.0.0.1:{port}/credits.html', wait_until='domcontentloaded')
            pg.add_script_tag(url=f'http://127.0.0.1:{port}/vendor/three.min.js')
            pg.add_script_tag(url=f'http://127.0.0.1:{port}/tools/portraits3d.js')
            data = pg.evaluate('() => PORTRAITS3D.bakeAll()')
            br.close()
    finally:
        srv.shutdown()

    total_bytes = 0
    baked_imgs = {}
    for vid in IDS:
        for ex in EXPRS:
            u = data[vid][ex]
            assert u.startswith('data:image/png;base64,'), f'missing {vid}/{ex}'
            raw256 = base64.b64decode(u[22:])
            im = Image.open(BytesIO(raw256)).convert('RGBA').resize((144, 144), Image.LANCZOS)
            dest = os.path.join(OUT_DIR, f'port_{vid}_{ex}.png')
            im.save(dest, 'PNG', optimize=True)
            sz = os.path.getsize(dest)
            total_bytes += sz
            baked_imgs[(vid, ex)] = im
    print(f'Baked 32 Three.js 3D villager portraits -> {OUT_DIR} ({total_bytes // 1024} KB total)')

    # 8 rows x 4 columns visual QA contact sheet
    if os.path.isdir(os.path.dirname(QA_OUT)):
        cw, ch = 176, 176
        sheet = Image.new('RGB', (4 * cw + 180, 8 * ch + 36), (34, 24, 18))
        d = ImageDraw.Draw(sheet)
        for ci, ex in enumerate(EXPRS):
            d.text((180 + ci * cw + 64, 10), ex.upper(), fill=(246, 224, 180))
        bgs = [(232, 214, 198), (218, 228, 214), (216, 222, 232), (226, 232, 216),
               (234, 226, 208), (214, 222, 234), (236, 216, 214), (238, 216, 224)]
        for ri, vid in enumerate(IDS):
            y0 = 32 + ri * ch
            d.text((12, y0 + 76), NAMES[vid], fill=(248, 234, 206))
            for ci, ex in enumerate(EXPRS):
                x0 = 180 + ci * cw
                d.rounded_rectangle((x0 + 8, y0 + 6, x0 + cw - 8, y0 + ch - 6), radius=10, fill=bgs[ri], outline=(112, 74, 42), width=3)
                im = baked_imgs[(vid, ex)]
                sheet.paste(im, (x0 + 16, y0 + 16), im)
        sheet.save(QA_OUT)
        print('Saved 32-portrait QA contact sheet:', QA_OUT)


if __name__ == '__main__':
    main()
