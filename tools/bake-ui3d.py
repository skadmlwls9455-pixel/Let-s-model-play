#!/usr/bin/env python3
"""tools/bake-ui3d.py — js/ui3d.js 의 Three.js 3D 모델 12종을 정적 192x192 투명 PNG 로 사전 베이크

왜:
  - 100% 코드 기반 Three.js 3D 모델링(AI 생성형 이미지 0장) 결과를 그대로 파일로 굳혀
    첫 부팅 시 두 번째 WebGL 컨텍스트 생성·셰이더 컴파일(소프트웨어 WebGL 10초+ 지연)을 0 ms 로 제거한다.
  - 마법 가방(#knapsack-pop)을 열었을 때는 js/ui3d.js 의 라이브 WebGL 3D 스테이지가 그대로 돌아간다.

실행:
  python3 tools/bake-ui3d.py
"""
import base64
import functools
import http.server
import os
import threading
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, 'assets', 'ui', 'cozy')
QA_OUT = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/637487e5-c7e1-449e-a56f-4e727628edcb/scratch/verify_3d_models_v2.png'
KEYS = ['satchel', 'pouch', 'journal', 'letters', 'camera', 'album',
        'board', 'mallet', 'mirror', 'pinboard', 'compass', 'walk', 'cave']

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
                headless=True,
                args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
            )
            pg = br.new_page(viewport={'width': 440, 'height': 440})
            pg.goto(f'http://127.0.0.1:{port}/credits.html', wait_until='domcontentloaded')
            pg.add_script_tag(url=f'http://127.0.0.1:{port}/vendor/three.min.js')
            pg.add_script_tag(url=f'http://127.0.0.1:{port}/js/ui3d.js')
            urls = pg.evaluate("""(keys) => {
              UI3D.bakeAll(384);
              const out = {};
              for (const k of keys) out[k] = UI3D.iconUrl(k);
              out.satchelOpen = UI3D.iconUrl('satchelOpen');
              return out;
            }""", KEYS)
            br.close()
    finally:
        srv.shutdown()

    from io import BytesIO
    for k in KEYS:
        u = urls.get(k) or ''
        assert u.startswith('data:image/png;base64,'), f'missing baked icon: {k}'
        raw = base64.b64decode(u[22:])
        im = Image.open(BytesIO(raw)).convert('RGBA').resize((192, 192), Image.LANCZOS)
        dest = os.path.join(OUT_DIR, f'ico_{k}.png')
        im.save(dest, 'PNG', optimize=True)
        print(f'  baked ico_{k}.png ({os.path.getsize(dest)} B)')

    # Visual QA contact sheet (including satchelOpen preview)
    if os.path.isdir(os.path.dirname(QA_OUT)):
        all_k = ['satchel', 'satchelOpen'] + KEYS[1:]
        cols, cell = 5, 196
        rows = (len(all_k) + cols - 1) // cols
        sheet = Image.new('RGB', (cols * cell, rows * cell), (28, 22, 18))
        d = ImageDraw.Draw(sheet)
        for idx, k in enumerate(all_k):
            r, c = divmod(idx, cols)
            x, y = c * cell, r * cell
            bg = (234, 226, 212) if (idx % 2 == 0) else (34, 30, 40)
            d.rectangle((x + 4, y + 4, x + cell - 5, y + cell - 5), fill=bg)
            u = urls.get(k) or ''
            if u.startswith('data:image/png;base64,'):
                from io import BytesIO
                im = Image.open(BytesIO(base64.b64decode(u[22:]))).convert('RGBA').resize((168, 168), Image.LANCZOS)
                sheet.paste(im, (x + 14, y + 8), im)
            fg = (42, 28, 18) if (idx % 2 == 0) else (246, 232, 200)
            d.text((x + 14, y + cell - 20), k, fill=fg)
        sheet.save(QA_OUT)
        print('Saved QA sheet:', QA_OUT)


if __name__ == '__main__':
    main()
