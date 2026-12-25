"""Vẽ Triều Tịch Xà Quân, Thủy Âm Xà, Hàn Nguyệt Trấn Linh và Tạ Hành: python3 scripts/bake-encounter-lords.py [thư mục xem thử]
Mọi hình quay sang trái. Thứ tự khung khớp với src/story/lord-art.js."""
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from pixel_kit import INK, LIGHT, Art, along, bake, joint, ramp, smooth_noise, strip, turn

ROOT = Path(__file__).resolve().parents[1]
SCALE = ramp('0a1a26 0f2f3f 175061 23787f 3fa39a 7fd0b8')
BELLY = ramp('4d5a4c 7f8a66 b3b483 dcd7a6 f5f0cf')
FIN = ramp('2a1430 5a1f45 93315a cc5668 f09a86')
HORN = ramp('3d2f2a 6e5642 a88a63 d9c193 f5e9c6')
MOUTH = ramp('3a0d18 6e1526 a92a37 d65a58')
FANG = ramp('a89f8c d9d2bd fffdf0')
EYE = ramp('b8480e ffb01f fff3a0')
ICE = ramp('1b3358 2f5b8c 5592bd 8ec6de c8ecf4 ffffff')
STONE = ramp('161a2c 272f49 404c6b 62718f 8f9fb6 c3cfda')
SILVER = ramp('3a3f5a 6b7391 a3adc4 d8dfea ffffff')
GOLD = ramp('4a3218 85602b c29645 ebcb7e fff3c4')
GLOW = ramp('4fb4ff a5e4ff f2fdff')
CLOTH = ramp('111b33 1d2f55 2f4a7c 4b6da3 7c9cc8')


def spline(points, steps=14):
    out = []
    pts = [points[0], *points, points[-1]]
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = (np.array(p, float) for p in pts[i - 1:i + 3])
        for k in range(steps):
            t = k / steps
            out.append(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    out.append(np.array(points[-1], float))
    return np.array(out)


def layer(base, art):
    art.outline()
    base.alpha_composite(art.image(1))


def snake_tube(size, points, radii, belly=1, scales=4.2, fins=0, seed=0):
    """Một khúc thân rắn. belly: phía bụng so với hướng đi (1 bên phải), fins: cao vây lưng."""
    a = Art(*size)
    line = spline(points)
    n = len(line)
    r = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(radii)), radii)
    step = np.gradient(line, axis=0)
    step /= np.maximum(1e-6, np.hypot(step[:, 0], step[:, 1]))[:, None]
    run = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line, axis=0).T))])
    if fins:
        along_run = 6.0
        while along_run < run[-1] - 5:
            i = int(np.searchsorted(run, along_run))
            nx, ny = step[i][1] * belly, -step[i][0] * belly
            c, tall = line[i], fins * (.75 + .35 * math.sin(along_run * 1.7 + seed)) * min(1, r[i] / 9)
            root = (c[0] + nx * r[i] * .7, c[1] + ny * r[i] * .7)
            tip = (c[0] + nx * (r[i] + tall) - step[i][0] * tall * .5, c[1] + ny * (r[i] + tall) - step[i][1] * tall * .5)
            a.plate([(root[0] - step[i][0] * 4, root[1] - step[i][1] * 4), tip, (root[0] + step[i][0] * 5, root[1] + step[i][1] * 5)], FIN, .6, 2)
            along_run += 7.5
    dx, dy = a.x[..., None] - line[:, 0], a.y[..., None] - line[:, 1]
    far = np.hypot(dx, dy) / r
    near = far.argmin(axis=2)
    d = np.take_along_axis(far, near[..., None], 2)[..., 0]
    ox = np.take_along_axis(dx, near[..., None], 2)[..., 0] / r[near]
    oy = np.take_along_axis(dy, near[..., None], 2)[..., 0] / r[near]
    v = (-ox * step[near][..., 1] + oy * step[near][..., 0]) * belly
    u = run[near]
    mask = d <= 1
    z = np.sqrt(np.clip(1 - d * d, 0, 1))
    tone = .4 + .52 * (ox * LIGHT[0] + oy * LIGHT[1] + z * LIGHT[2] - .1)
    width = v * r[near]
    cell = np.abs((u / scales + width / scales) % 1 - .5) + np.abs((u / scales - width / scales) % 1 - .5)
    back = tone + np.where(cell > .72, -.16, .06 * (cell < .3))
    a.put(mask, back, SCALE, dither=.03)
    plates = mask & (v > .3)
    a.put(plates, tone + .14 - .3 * ((u % 5.5) < 1.1), BELLY, edge=False, dither=.03)
    # Vằn sóng sáng chạy dọc sườn.
    band = mask & (np.abs(v - .02 - .16 * np.sin(u / 7)) < .09) & (v <= .3)
    a.put(band, tone + .3, ramp('1d6d78 45b8ab a9f0d2'), edge=False)
    return a


def serpent_head(size, at, angle, jaw=0.0, scale=1.0, shut=False):
    """Đầu giao long nhìn nghiêng, mõm hướng theo angle. jaw: độ há."""
    a = Art(*size)
    # Trong hệ của đầu: mõm về -x. Lật trục để góc là hướng mõm.
    tilt = angle - math.pi
    q = lambda *pts: [turn((x * scale, y * scale), tilt, at) for x, y in pts]
    p = lambda x, y: q((x, y))[0]
    # Bờm vây sau gáy.
    for i, (ex, ey) in enumerate(((22, -20), (28, -8), (27, 6), (18, 17))):
        a.plate(q((4, -6 + i * 4), (ex, ey), (8, 1 + i * 4)), FIN, .62 - i * .05, 2.4)
        a.stroke(q((5, -3 + i * 4), (ex * .9, ey * .9)), .5, tuple(FIN[1]))
    # Hàm dưới.
    low = lambda *pts: [turn((x * scale, y * scale), tilt - jaw, p(6, 5)) for x, y in pts]
    if jaw > .1:
        a.plate([*q((4, 0), (-20, 1)), *low((-24, 1), (-8, 5), (2, 2))], MOUTH, .5, 2)
    a.plate(low((2, -3), (-12, -1), (-28, -2), (-30, 2), (-20, 7), (-4, 9), (6, 5)), BELLY, .55, 2.4)
    if jaw > .1:
        for x in (-26, -19):
            a.plate(low((x - 1.5, -1), (x + 1, -8), (x + 3, -1)), FANG, .8, 1)
    # Sọ và mõm.
    a.plate(q((12, -10), (2, -15), (-8, -13), (-17, -7), (-30, -6), (-35, -1), (-32, 4), (-16, 5), (0, 7), (12, 7), (15, 0)), SCALE, .58, 5, lift=.42, grain=.12, seed=3)
    a.plate(q((-14, -7), (-29, -5), (-33, -1), (-16, -1)), SCALE, .8, 2, edge=False)
    a.plate(q((-31, 1.6), (-16, 2.2), (0, 4), (0, 7), (-16, 5.4), (-32, 4.4)), BELLY, .6, 1.4, edge=False)
    a.ellipse(*p(-30, -2.6), 1.2 * scale, 1 * scale, MOUTH, edge=False)
    for x in (-28, -21, -14):
        a.plate(q((x - 1.6, 3.6), (x + .2, 9.5 if x == -28 else 7.6), (x + 2, 3.8)), FANG, .85, 1)
    # Gờ mày, mắt, sừng, râu.
    a.plate(q((-13, -9), (-3, -13), (3, -9), (-4, -7)), SCALE, .36, 1.5)
    if shut:
        a.stroke(q((-11, -4.4), (-7, -3), (-3, -4.6)), .9, INK)
    else:
        a.ellipse(*p(-7, -4.6), 4 * scale, 2.9 * scale, EYE, gain=1.3, glow=True)
        a.stroke(q((-7.4, -7), (-7.4, -2.2)), .8, INK)
    for lift, reach in ((0, 1), (4, .72)):
        horn = q((2, -12 + lift), (13 * reach, -21 + lift), (27 * reach, -23 + lift), (36 * reach, -29 + lift))
        for i in range(3):
            a.limb(horn[i], horn[i + 1], (3.4 - i) * scale, (2.4 - i) * scale + .3, HORN, edge=i == 0)
    whisk = spline(q((-29, 2), (-37, 9), (-34, 19), (-40, 27)), 6)
    for i in range(len(whisk) - 1):
        a.limb(whisk[i], whisk[i + 1], 1.1, .9, FIN, edge=False)
    return a


SERPENT = (208, 184)
FOOT = (112, 168)


def serpent(neck, head, angle, jaw=0, shut=False, sway=0, tail=0):
    base = Image.new('RGBA', SERPENT, (0, 0, 0, 0))
    x, y = FOOT
    s = sway
    # Đuôi và ba vòng cuộn, vẽ từ sau ra trước.
    layer(base, snake_tube(SERPENT, [(x + 40, y - 12), (x + 66, y - 14 - tail), (x + 80, y - 32 - tail * 1.5), (x + 74, y - 48 - tail * 2)], [10, 7, 4, 1.5], belly=1, fins=6, seed=1))
    layer(base, snake_tube(SERPENT, [(x - 44, y - 30), (x - 20, y - 46), (x + 24, y - 47), (x + 50, y - 31)], [13, 14, 14, 12], belly=1, fins=6, seed=2))
    layer(base, snake_tube(SERPENT, [(x + 50, y - 30), (x + 34, y - 16), (x - 14, y - 14), (x - 45, y - 29)], [13, 15, 15, 13], belly=-1, seed=3))
    layer(base, snake_tube(SERPENT, neck, [15, 16, 15, 13, 11.5, 10], belly=-1, fins=9, seed=4 + s))
    layer(base, snake_tube(SERPENT, [(x - 55, y - 14), (x - 34, y - 2), (x + 26, y - 1), (x + 56, y - 15)], [11, 14, 14, 11], belly=1, seed=5))
    layer(base, serpent_head(SERPENT, head, angle, jaw, 1.12, shut))
    return base.resize((SERPENT[0] * 2, SERPENT[1] * 2), Image.Resampling.NEAREST)


def raised(i, phase=0.0):
    s = math.sin(phase)
    x, y = FOOT
    head = (x - 34 + s * 3, y - 124 + math.cos(phase) * 1.6)
    neck = [(x + 30, y - 30), (x + 34, y - 58), (x + 12 + s, y - 80), (x + 6 + s * 2, y - 106), (x - 12 + s * 3, y - 126), head]
    return dict(neck=neck, head=head, angle=math.pi - .12 - .05 * s, jaw=0, sway=i, tail=s * 3)


def serpent_frames():
    x, y = FOOT
    out = [raised(i, i / 4 * math.tau) for i in range(4)]
    # 4: rướn người lấy đà. 5: lao tới. 6: phun nước. 7: kiệt sức. 8: quật đuôi.
    out.append(dict(neck=[(x + 30, y - 30), (x + 42, y - 60), (x + 38, y - 92), (x + 26, y - 118), (x + 6, y - 130), (x - 10, y - 126)], head=(x - 10, y - 126), angle=math.pi + .22, jaw=.5, tail=4))
    out.append(dict(neck=[(x + 24, y - 30), (x + 20, y - 58), (x - 6, y - 72), (x - 30, y - 68), (x - 48, y - 58), (x - 60, y - 52)], head=(x - 60, y - 52), angle=math.pi - .16, jaw=.62, tail=8))
    out.append(dict(neck=[(x + 30, y - 30), (x + 34, y - 58), (x + 14, y - 78), (x, y - 96), (x - 18, y - 104), (x - 34, y - 100)], head=(x - 34, y - 100), angle=math.pi - .26, jaw=.72, tail=2))
    out.append(dict(neck=[(x + 28, y - 30), (x + 26, y - 50), (x + 2, y - 60), (x - 22, y - 50), (x - 40, y - 34), (x - 52, y - 22)], head=(x - 52, y - 20), angle=math.pi - .34, jaw=.16, shut=True, tail=-6))
    out.append(dict(raised(1, 2.4), jaw=.4, tail=17))
    return out


def snakelet(phase, bite):
    size = (64, 48)
    base = Image.new('RGBA', size, (0, 0, 0, 0))
    s = math.sin(phase)
    x, y = 34, 42
    layer(base, snake_tube(size, [(x + 26, y - 8 - s * 3), (x + 16, y - 4), (x + 4, y - 7 + s), (x - 8, y - 3)], [1.5, 4, 5, 5.2], belly=1, scales=3))
    neck = [(x - 8, y - 4), (x + 5, y - 9), (x + 3, y - 20), (x - 6 - bite * 9, y - 27 + bite * 7)]
    layer(base, snake_tube(size, neck, [5.4, 5.2, 4.6, 4], belly=-1, scales=3, fins=4))
    layer(base, serpent_head(size, (x - 8 - bite * 10, y - 27 + bite * 7), math.pi - .1 - bite * .2, bite * .7, .42))
    return base.resize((size[0] * 2, size[1] * 2), Image.Resampling.NEAREST)


GUARD = (208, 212)


def spirit(pose):
    p = dict(lean=0, down=0, near=(0, 0), far=(0, 0), hand=(-39, -7), other=(35, -9), halo=.5, eyes=1, frost=1, head=0, turn=0)
    p.update(pose)
    W, H = GUARD
    cx, foot = 106, 200
    hip = (cx, 152 + p['down'])
    base = Image.new('RGBA', GUARD, (0, 0, 0, 0))
    at = lambda u, v: turn((u, v), p['lean'], hip)
    body = lambda *pts: [at(u, v) for u, v in pts]

    # Nguyệt luân sau lưng: vành bạc khuyết, tám khía và cung sáng.
    a = Art(*GUARD)
    c = at(6, -76)
    d, ang = np.hypot(a.x - c[0], a.y - c[1]), np.arctan2(a.y - c[1], a.x - c[0])
    gap = np.abs(np.angle(np.exp(1j * (ang + .7 + p['turn'])))) > .42
    a.put((d < 61) & (d > 49) & gap, .5 + .3 * np.cos(ang + 2.2) + .12 * (np.abs(d - 55) < 1.4), SILVER)
    for i in range(12):
        t = i / 12 * math.tau + p['turn']
        if abs(math.atan2(math.sin(t + .7), math.cos(t + .7))) < .5:
            continue
        a.plate([along(c, t - .06, 60), along(c, t, 69 if i % 3 else 75), along(c, t + .06, 60)], ICE, .72, 1.6)
    a.put((np.abs(d - 55) < .4 + p['halo'] * 1.7) & gap, np.full(d.shape, .4 + p['halo'] * .5), GLOW, edge=False, glow=True)
    layer(base, a)

    def leg(side, root, tip, dark):
        a = Art(*GUARD)
        knee = joint(root, (tip[0], tip[1] - 9), 21, 21, 1)
        tone = -.12 if dark else 0
        a.limb(root, knee, 11, 9.5, STONE)
        a.limb(knee, (tip[0], tip[1] - 8), 10, 11, STONE)
        a.plate([(knee[0] - 10, knee[1] - 7), (knee[0], knee[1] - 12), (knee[0] + 9, knee[1] - 6), (knee[0] + 6, knee[1] + 7), (knee[0] - 7, knee[1] + 7)], SILVER, .5 + tone, 3)
        a.plate([(tip[0] - 17, tip[1]), (tip[0] - 14, tip[1] - 9), (tip[0] - 4, tip[1] - 14), (tip[0] + 9, tip[1] - 13), (tip[0] + 13, tip[1])], STONE, .52 + tone, 4, grain=.2, seed=side)
        a.plate([(tip[0] - 13, tip[1] - 9), (tip[0] - 4, tip[1] - 14), (tip[0] + 1, tip[1] - 9), (tip[0] - 8, tip[1] - 5)], ICE, .7 + tone, 1.6)
        layer(base, a)

    def arm(root, hand, bend, dark):
        a = Art(*GUARD)
        elbow = joint(root, hand, 27, 27, bend)
        a.limb(root, elbow, 9.5, 8.4, STONE)
        a.limb(elbow, hand, 10.5, 13, STONE)
        way = math.atan2(hand[1] - elbow[1], hand[0] - elbow[0])
        plate = [turn(q, way, elbow) for q in [(4, -12), (20, -14), (24, -4), (24, 8), (18, 13), (4, 10)]]
        a.plate(plate, SILVER, .4 if dark else .54, 3.4, grain=.1)
        for k in (0, 1, 2):
            a.plate([turn(q, way, elbow) for q in [(6 + k * 6, -11), (3 + k * 6, -19 - k * 2 * p['frost']), (11 + k * 6, -12)]], ICE, .74, 1.6)
        a.ellipse(*along(hand, way, 7), 12.5, 11.5, STONE, rough=.25, seed=5)
        for k in (-1, 0, 1):
            knuckle = turn((14, k * 6.5), way, hand)
            a.ellipse(*knuckle, 5, 4.4, ICE if p['frost'] else STONE)
        layer(base, a)

    arm(at(24, -58), at(*p['other']), -1, True)
    leg(1, (hip[0] + 12, hip[1] + 2), (cx + 20 + p['far'][0], foot - 2 + p['far'][1]), True)
    leg(2, (hip[0] - 10, hip[1] + 2), (cx - 15 + p['near'][0], foot + p['near'][1]), False)

    a = Art(*GUARD)
    # Vạt áo tế rách, đông cứng thành băng ở gấu.
    a.plate(body((-22, -8), (-26, 16), (-17, 28), (-10, 20), (-3, 32), (5, 20), (13, 29), (24, 14), (20, -8)), CLOTH, .5, 4, grain=.14, seed=2, slope=.2)
    a.plate(body((-5, -8), (-7, 22), (-1, 36), (6, 22), (5, -8)), SILVER, .55, 2)
    for u, v in ((-17, 24), (13, 25), (-1, 32)):
        a.plate(body((u - 4, v - 5), (u, v + 9), (u + 4, v - 5)), ICE, .75, 1.4)
    # Thân đá.
    a.plate(body((-29, -66), (-31, -44), (-20, -18), (-20, -4), (20, -4), (22, -20), (32, -44), (29, -66), (12, -75), (-12, -75)), STONE, .5, 7, lift=.4, grain=.22, seed=7, slope=.2)
    a.plate(body((-22, -62), (-23, -46), (-3, -34), (-2, -60)), STONE, .68, 4, grain=.12, seed=4)
    a.plate(body((3, -60), (4, -34), (24, -46), (23, -62)), STONE, .56, 4, grain=.12, seed=6)
    a.plate(body((-20, -13), (20, -13), (21, -3), (0, 2), (-21, -3)), GOLD, .5, 2.6)
    # Nguyệt ấn giữa ngực.
    heart = at(-1, -47)
    a.ellipse(*heart, 10.5, 10.5, GOLD)
    a.ellipse(*heart, 7.6, 7.6, GLOW, gain=1.2, glow=True)
    a.ellipse(heart[0] + 3, heart[1] - 1.6, 5.6, 5.8, STONE, edge=False)
    for pts in (((-9, -38), (-15, -30), (-12, -24), (-17, -17)), ((8, -38), (15, -33), (13, -25)), ((9, -54), (16, -58), (22, -56))):
        a.stroke(body(*pts), .7, tuple(GLOW[1]), glow=True)
    layer(base, a)

    a = Art(*GUARD)
    # Đầu: mặt nạ đá, mũ miện trăng khuyết, râu băng.
    skull = at(-4, -86)
    look = p['lean'] * .5 + p['head']
    f = lambda *pts: [turn(q, look, skull) for q in pts]
    fp = lambda x, y: f((x, y))[0]
    a.limb(at(-1, -72), skull, 9, 9, STONE)
    a.plate(f((13, -9), (17, 6), (13, 22), (5, 12)), CLOTH, .5, 2.6)
    a.plate(f((-13, -9), (-14, 4), (-10, 13), (-2, 16), (8, 12), (13, 2), (12, -10), (0, -14)), STONE, .66, 4, grain=.12, seed=9)
    a.plate(f((-14, -6), (-15, -1), (-6, 0), (-2, -4), (2, 0), (10, -2), (11, -7), (-2, -9)), SILVER, .52, 1.8)
    if p['eyes']:
        for x in (-9, 3):
            a.plate(f((x - 3.6, 1), (x + 3, .2), (x + 2.4, 3.8), (x - 2.6, 4)), GLOW, .8, 1, glow=True)
    else:
        for x in (-9, 3):
            a.stroke(f((x - 3, 2.6), (x, 3.8), (x + 3, 2.4)), .8, INK)
    a.stroke(f((-6, 5), (-7, 8), (-4.6, 8.4)), .6, tuple(STONE[1]))
    if p['frost']:
        for x, long in ((-10, 9), (-6, 15), (-1, 19), (4, 14), (8, 8)):
            a.plate(f((x - 2.6, 10), (x, 11 + long), (x + 2.8, 10)), ICE, .72, 1.3)
    a.plate(f((-15, -9), (-13, -16), (0, -19), (13, -16), (14, -9), (0, -12)), GOLD, .56, 2)
    moon = fp(-1, -27)
    dm = np.hypot(a.x - moon[0], a.y - moon[1])
    cut = np.hypot(a.x - moon[0], a.y - moon[1] + 6.5)
    a.put((dm < 13) & (cut > 11.4), .62 - (a.x - moon[0]) / 40, SILVER)
    a.ellipse(*fp(-1, -15), 3, 3, GLOW, glow=True)
    layer(base, a)

    arm(at(-26, -58), at(*p['hand']), 1, False)
    a = Art(*GUARD)
    # Giáp vai phủ băng.
    for u, side in ((27, 1), (-27, -1)):
        tone = .4 if side > 0 else .56
        a.plate(body((u - 15, -56), (u - 13, -70), (u - 2, -77), (u + 11, -72), (u + 15, -58), (u + 4, -50)), SILVER, tone, 4, grain=.1, seed=u)
        if p['frost']:
            for k in range(4):
                a.plate(body((u - 12 + k * 6, -70), (u - 11 + k * 7 + side * 3, -84 - (k % 2) * 8), (u - 6 + k * 6, -70)), ICE, .72, 1.8)
    layer(base, a)
    return base.resize((W * 2, H * 2), Image.Resampling.NEAREST)


def stride(i):
    t = i / 4 * math.tau
    s, c = math.sin(t), math.cos(t)
    return dict(near=(-13 * c, -max(0, 8 * s)), far=(13 * c, -max(0, -8 * s)), down=1 + 2 * abs(c), lean=-.05, hand=(-39 + 8 * c, -9), other=(33 + 8 * c, -10), turn=.03 * i)


# 0-1 đứng, 2-5 bước, 6 vung hai tay, 7 nện, 8 vận nguyệt luân, 9 lao, 10 khuỵu gối, 11 tan băng ngồi nghỉ.
SPIRITS = [dict(), dict(down=1.6, halo=.8, hand=(-40, -5.5), other=(36, -7.5)), *[stride(i) for i in range(4)],
           dict(hand=(-26, -106), other=(22, -108), lean=.07, halo=.9), dict(hand=(-48, 14), other=(-8, 18), lean=-.32, down=7, near=(-12, 0), far=(8, 0), halo=1, head=.1),
           dict(hand=(-50, -52), other=(48, -54), lean=.02, halo=1, turn=.5), dict(lean=-.42, down=5, near=(-18, -2), far=(18, 0), hand=(-48, -30), other=(40, -14), halo=.8, head=.2),
           dict(down=21, near=(-18, 0), far=(16, 0), lean=-.26, head=-.2, hand=(-34, 8), other=(28, 0), halo=0, eyes=0),
           dict(down=21, near=(-18, 0), far=(16, 0), lean=-.08, head=-.14, hand=(-26, -4), other=(26, -2), halo=.25, eyes=0, frost=0)]

# ---- Tạ Hành ----
SKIN = ramp('5a3324 95593f c98a62 e9bd92 fbe0be')
ROBE = ramp('171c22 2a333c 44525c 667782 94a5ab c6d0cc')
INNER = ramp('6f6a5c a39c86 d5ceb6 f6f1df')
STRAW = ramp('4d3a1c 80622f b48f4a d9ba74 f2dfa6')
BEARD = ramp('4a4a55 85858e bdbdc0 eeeeea')
SASH = ramp('0f2a3d 1c4b66 337a96 6fb4c4')
STEEL = ramp('2b3340 58667a 93a4b8 d3dee8 ffffff')
WOOD = ramp('1c120d 38241a 5e3f2a 8c6442')


def hermit(sway=0.0, size=(128, 144), zoom=1, origin=(0, 0)):
    a = Art(*size, zoom, origin)
    foot, s = 138, math.sin(sway)
    # Kiếm đeo chéo lưng.
    a.limb((94, 52), (40, 122), 3.4, 2.6, WOOD)
    a.sword((95, 50), math.radians(128), 4, 7, STEEL, HORN, WOOD)
    for x, y in ((55, foot), (74, foot - 1)):
        a.limb((x + 2, 112), (x, y - 6), 6, 5, ROBE)
        a.plate([(x - 11, y), (x - 9, y - 5), (x, y - 9), (x + 6, y - 8), (x + 7, y)], WOOD, .55, 2)
    a.limb((79, 66), (85, 88), 7.4, 8, ROBE)
    hem = [(47, 64), (45, 90), (42 - s, 126), (50, 130), (57, 126), (65, 132), (73, 127), (84 + s, 129), (88 + s, 123), (82, 90), (81, 64), (70, 58), (56, 58)]
    a.plate(hem, ROBE, .54, 5, grain=.14, seed=2, slope=.26)
    a.plate([(56, 59), (69, 59), (66, 84), (59, 84)], INNER, .66, 2)
    a.plate([(54, 58), (60, 60), (66, 88), (58, 88), (50, 66)], ROBE, .7, 2)
    a.plate([(72, 58), (78, 64), (68, 88), (60, 88)], ROBE, .44, 2)
    for x, tip in ((56, 120), (64, 126), (74, 122)):
        a.stroke([(x, 98), (x - 1.4, tip)], .7, tuple(ROBE[1]))
    a.plate([(46, 85), (82, 85), (82, 93), (64, 96), (46, 93)], SASH, .58, 2)
    a.plate([(56, 92), (62, 93), (60 + s, 114), (54 + s, 112)], SASH, .5, 1.6)
    # Tay trước buông, cầm bầu trà nhỏ.
    a.limb((49, 66), (43, 82), 7.6, 7.8, ROBE)
    a.plate([(37, 78), (50, 79), (51, 93), (44, 99), (35, 95)], ROBE, .6, 3)
    a.ellipse(41, 98, 4, 4, SKIN)
    a.ellipse(39, 106, 5, 5.6, HORN)
    a.ellipse(39, 100, 3, 3, HORN)
    # Đầu, râu bạc, nón lá.
    a.limb((63, 60), (62, 50), 5, 5, SKIN)
    a.ellipse(67, 42, 13, 13, BEARD)
    a.plate([(49, 36), (49, 46), (53, 54), (60, 57), (68, 53), (71, 44), (70, 34)], SKIN, .64, 3)
    for x in (52.6, 61.4):
        a.stroke([(x - 2.4, 43.4), (x, 44.2), (x + 2.2, 43.2)], .8, (30, 22, 30))
        a.stroke([(x - 3, 40.4), (x + 2.6, 39.8)], .9, tuple(BEARD[2]))
    a.stroke([(56.4, 44), (55, 48), (57, 48.4)], .6, tuple(SKIN[1]))
    a.plate([(50, 49.4), (57, 48.8), (66, 49.6), (71, 44), (72, 54), (66, 66), (59 + s, 74), (53, 62), (49, 54)], BEARD, .66, 2.4)
    a.stroke([(54, 51.6), (60, 51.4)], .7, tuple(SKIN[0]))
    for x in (56, 61, 66):
        a.stroke([(x, 55), (x + (58 - x) * .3 + s, 66)], .5, tuple(BEARD[1]))
    a.plate([(34, 38), (46, 27), (61, 16), (66, 15), (80, 27), (95, 40), (82, 41), (64, 38), (48, 41)], STRAW, .58, 3, grain=.1)
    for x in (42, 50, 58, 70, 78, 87):
        a.stroke([(64, 17), (x, 39)], .5, tuple(STRAW[1]))
    a.stroke([(36, 37.6), (64, 35.6), (92, 38.8)], .7, tuple(STRAW[3]))
    a.outline()
    return a.image(2)


def main():
    poses = serpent_frames()
    jobs = [(run_serpent, (pose,)) for pose in poses] + [(snakelet, (i / 4 * math.tau, 0)) for i in range(4)] + [(snakelet, (1, 1))]
    jobs += [(spirit, (pose,)) for pose in SPIRITS] + [(hermit, (0,)), (hermit, (1.6,)), (hermit, (.4, (112, 112), 2.05, (56 - 60 * 2.05, 62 - 45 * 2.05)))]
    images = bake(jobs)
    n = len(poses)
    sheets = {'xa-quan': images[:n], 'thuy-am-xa': images[n:n + 5], 'tran-linh': images[n + 5:n + 5 + len(SPIRITS)], 'ta-hanh': images[-3:-1]}
    if len(sys.argv) > 1:
        for name, frames in sheets.items():
            sheet = strip(frames)
            back = Image.new('RGBA', sheet.size, (74, 98, 112, 255))
            back.alpha_composite(sheet)
            back.convert('RGB').save(Path(sys.argv[1]) / f'{name}.png')
        images[-1].save(Path(sys.argv[1]) / 'ta-hanh-mat.png')
        return
    for name, frames in sheets.items():
        strip(frames).save(ROOT / f'assets/story/{name}.webp', lossless=True, method=6)
    images[-1].save(ROOT / 'assets/ui/npc-dialogue/ta-hanh.webp', lossless=True, method=6)


def run_serpent(pose):
    return serpent(**pose)


if __name__ == '__main__':
    main()
