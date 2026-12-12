# 갈래 (12-12) 이동·카메라: probe 결과 → 흔들림 수치.  python3 stats.py trace-before.json trace-after.json ...
import json, sys

def stats(rows):
    mv = [i for i, r in enumerate(rows) if r['moving']]
    if not mv: return None
    a, b = mv[0], len(rows)
    pl = [[round(r['pl'][0]), round(r['pl'][1])] for r in rows[a:b]]
    cam = [r['cam'] for r in rows[a:b]]; pan = [r['pan'] for r in rows[a:b]]
    dpl = [(pl[i + 1][0] - pl[i][0], pl[i + 1][1] - pl[i][1]) for i in range(len(pl) - 1)]
    # 화면에서 캐릭터가 앞뒤로 떠는 횟수 (4 프레임 안에 방향이 뒤집힘)
    shake = 0
    for k in (0, 1):
        last, lf = 0, -99
        for i in range(1, len(pl)):
            d = pl[i][k] - pl[i - 1][k]; s = 1 if d > 0 else -1 if d < 0 else 0
            if not s: continue
            if last and s != last and i - lf <= 4: shake += 1
            last, lf = s, i
    # 배경(카메라) 흔들림: 카메라 속도 방향이 4 프레임 안에 뒤집힌 횟수 · 프레임당 최대 이동 · 2차 차분 최대
    gshake = 0
    for k in (0, 1):
        last, lf = 0, -99
        for i in range(1, len(cam)):
            d = cam[i][k] - cam[i - 1][k]; s = 1 if d > 0.2 else -1 if d < -0.2 else 0
            if not s: continue
            if last and s != last and i - lf <= 4: gshake += 1
            last, lf = s, i
    dc = [(cam[i + 1][0] - cam[i][0], cam[i + 1][1] - cam[i][1]) for i in range(len(cam) - 1)]
    dcam = [d for d in dc if d[0] or d[1]]
    acc = max([abs(pan[i + 1][k] - 2 * pan[i][k] + pan[i - 1][k]) for k in (0, 1) for i in range(1, len(pan) - 1)] or [0])
    big = max([max(abs(x), abs(y)) for x, y in dc] or [0])
    # 앞보기(밀었다 당김): 캐릭터의 화면 자리 폭 · 카메라가 같은 방향으로 간 최대 거리
    spread = [max(p[k] for p in pl) - min(p[k] for p in pl) for k in (0, 1)]
    return dict(frames=len(pl), charShake=shake, groundShake=gshake, charStepMax=max([max(abs(x), abs(y)) for x, y in dpl] or [0]),
                camStepMax=round(big, 2), camAccMax=round(acc, 2), camSpread=[round(x, 1) for x in spread], charSpread=[round(x, 1) for x in spread])

out = {}
for fn in sys.argv[1:]:
    d = json.load(open(fn)); out[fn] = {}
    for m, R in d['runs'].items():
        for k, rows in R.items():
            out[fn][m + ' ' + k] = stats(rows)
keys = list(out[sys.argv[1]].keys())
cols = ['charShake', 'groundShake', 'charStepMax', 'camStepMax', 'camAccMax', 'charSpread', 'camSpread']
print('%-26s %s' % ('scenario', '  '.join('%-11s' % f.split('/')[-1][:11] for f in sys.argv[1:])))
print('%-26s %s' % ('', '  '.join(' '.join('%-11s' % c[:11] for c in cols) for _ in sys.argv[1:])))
for k in keys:
    row = []
    for fn in sys.argv[1:]:
        s = out[fn].get(k)
        row.append(' '.join('%-11s' % ('-' if s is None else s[c]) for c in cols))
    print('%-26s %s' % (k, '  '.join(row)))
