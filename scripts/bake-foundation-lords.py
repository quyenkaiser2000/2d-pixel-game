"""Vẽ Thủ Môn Kiếm Ý, Hỏa Quy Ngàn Năm, Hắc Giao và vật trong động phủ: python3 scripts/bake-foundation-lords.py [thư mục xem thử]
Mọi hình quay sang trái. Thứ tự khung khớp với src/story/lord-art.js."""
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from pixel_kit import INK, Art, along, bake, joint, layer, ramp, smooth_noise, snake_tube, spline, strip, turn

ROOT = Path(__file__).resolve().parents[1]
GOLD = ramp('4a3218 85602b c29645 ebcb7e fff3c4')
FANG = ramp('a89f8c d9d2bd fffdf0')

# ---- Thủ Môn Kiếm Ý: bóng kiếm tu ngưng từ kiếm quang, vạt áo tan thành tia sáng ----
IVORY = ramp('4f4a63 827c96 b9b3c4 e4dfe2 fffcf3')
CRIMSON = ramp('32081a 621329 9e2437 cf4c49 f0906c')
HAIR = ramp('0d0c19 1b1930 322e4d 57527c')
FACE = ramp('7d6470 bfa3a0 ead6c9 fff5ea')
LIGHT_BLADE = ramp('a45f1f e3a03c ffd98a fff8dc')
DIM_BLADE = ramp('3f3a52 6a6480 9a93ab c9c3cf')
STEEL = ramp('2c3550 5d6f93 9db3cd dcebf5 ffffff')
SPARK = ramp('ffc24d ffedb0 ffffff')
WILL = (232, 228)
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16


def dissolve(base, top, bottom, ink=(255, 226, 150)):
    """Phần dưới tan dần thành đốm sáng, điểm ảnh bật tắt theo lưới."""
    pixels = np.array(base)
    h, w = pixels.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    fade = np.clip((y - top) / (bottom - top), 0, 1)
    keep = BAYER[y % 4, x % 4] >= fade
    glow = (pixels[..., 3] > 0) & (fade > .3) & (BAYER[y % 4, x % 4] < fade + .2)
    pixels[glow, :3] = (pixels[glow, :3] * .35 + np.array(ink) * .65).astype(np.uint8)
    pixels[..., 3] = np.where(keep, pixels[..., 3], 0)
    return Image.fromarray(pixels, 'RGBA')


def ribbon(a, points, widths, colors, tone=.55, **kw):
    """Dải mềm: tóc, dải lụa. widths: bề ngang dọc theo dải."""
    line = spline(points, 8)
    n = len(line)
    wide = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(widths)), widths) / 2
    step = np.gradient(line, axis=0)
    step /= np.maximum(1e-6, np.hypot(step[:, 0], step[:, 1]))[:, None]
    side = np.stack([-step[:, 1], step[:, 0]], axis=1) * wide[:, None]
    a.plate([tuple(q) for q in line + side] + [tuple(q) for q in (line - side)[::-1]], colors, tone, 2.6, **kw)
    return line


def will(pose):
    p = dict(x=0, bob=0, lean=0, head=0, sway=0, hand=(-31, -18), blade=math.radians(118), other=(-20, -46), seal=True, fan=.55, turn=0, bright=True, lost=0, eyes=True, tail=0, slash=None)
    p.update(pose)
    hip = (118 + p['x'], 148 + p['bob'])
    at = lambda u, v: turn((u, v), p['lean'], hip)
    body = lambda *pts: [at(u, v) for u, v in pts]
    s, t, bright = p['sway'], p['tail'], p['bright']
    base = Image.new('RGBA', WILL, (0, 0, 0, 0))

    # Kiếm luân: quạt bảy kiếm sau lưng, mũi hướng ra ngoài.
    core = at(6, -48)
    a = Art(*WILL)
    d, ang = np.hypot(a.x - core[0], a.y - core[1]), np.arctan2(a.y - core[1], a.x - core[0])
    if bright:
        for far in (27, 44):
            a.put(np.abs(d - far) < 1.1, .62 + .3 * np.cos(ang * 3 + p['turn'] * 8), LIGHT_BLADE, glow=True)
        base.alpha_composite(a.image(1))
    for i in (0, 6, 1, 5, 2, 4, 3):
        a = Art(*WILL)
        lost = i in (1, 4, 6, 2)[:p['lost']]
        dead = lost or not bright
        angle = -math.pi / 2 + (i - 3) * p['fan'] + p['turn'] - .1
        root = along(core, angle, 26)
        if lost:
            root, angle = (root[0], root[1] + 14), angle + .5
        a.sword(root, angle, 44 + (3 - abs(i - 3)) * 5, 7.4, DIM_BLADE if dead else LIGHT_BLADE, DIM_BLADE if dead else GOLD, DIM_BLADE if lost else GOLD, guard=.9, seed=i)
        layer(base, a)

    # Tóc dài và dải lụa bay ra sau.
    nape = at(2, -86)
    for dx, dy, wide, tone in ((40, 34, 10, .38), (33, 52, 11, .5), (22, 64, 9, .44)):
        a = Art(*WILL)
        ribbon(a, [nape, (nape[0] + dx * .55, nape[1] + dy * .28 + s), (nape[0] + dx * .8 + s * 2, nape[1] + dy * .7), (nape[0] + dx + s * 4 + t * .4, nape[1] + dy - s * 2)], [9, wide, wide * .8, 1], HAIR, tone, slope=-.2)
        layer(base, a)
    a = Art(*WILL)
    waist = at(10, -20)
    ribbon(a, [waist, (waist[0] + 26, waist[1] - 8 + s * 3), (waist[0] + 42 + t * .5, waist[1] + 14 - s * 4), (waist[0] + 62 + t * .8, waist[1] + 6 + s * 5)], [5, 8, 7, 2], CRIMSON, .58)
    layer(base, a)

    def sleeve(root, hand, bend, tone):
        """Tay áo rộng: cánh tay liền một khối, gấu tay rủ xuống theo trọng lực."""
        a = Art(*WILL)
        elbow = joint(root, hand, 23, 23, bend)
        way = math.atan2(hand[1] - elbow[1], hand[0] - elbow[0])
        a.ellipse(*along(hand, way, 2.6), 4.6, 4.2, FACE)
        wrist = [turn((-1, -5.4), way, hand), turn((-1, 5.4), way, hand)]
        high, low = sorted(wrist, key=lambda q: q[1])
        drop = (low[0] + 6 + s * 1.6, max(low[1], hand[1]) + 21)
        a.limb(root, elbow, 8, 7.4, IVORY)
        a.limb(elbow, along(hand, way, -3), 7.4, 6, IVORY, edge=False)
        a.plate([high, low, (low[0] - 1, low[1] + 9), drop, ((elbow[0] + drop[0]) / 2 + 3, max(elbow[1] + 11, (elbow[1] + drop[1]) / 2 + 5)), (elbow[0] + 4, elbow[1] + 8), elbow], IVORY, .55 + tone, 3, slope=.26, edge=False)
        a.plate([high, low, (low[0] - 1, low[1] + 9), drop, (drop[0] - 4, drop[1] - 5), (low[0] + 3, low[1] + 6), turn((-5, 0), way, hand)], CRIMSON, .56 + tone, 1.6)
        return a

    other = at(*p['other'])
    if not p['seal']:
        layer(base, sleeve(at(11, -65), other, -1, -.14))

    # Vạt áo dưới: xòe ra, chẻ thành dải rồi tan.
    for root, end, wide, tone in (((12, -6), (36 + t * 1.1, 52), 20, .36), ((-9, -6), (-25 + t * .7, 50), 19, .5), ((8, -6), (20 + t * 1.15, 66), 19, .46), ((-7, -6), (-11 + t * .9, 66), 19, .62), ((1, -6), (5 + t, 58), 15, .54)):
        a = Art(*WILL)
        ribbon(a, body(root, ((root[0] * .4 + end[0] * .6) + s * 2, end[1] * .45), end), [wide, wide * 1.12, wide * .62, 2], IVORY, tone, slope=.2, grain=.07, seed=int(end[0] + 60))
        layer(base, a)
    a = Art(*WILL)
    ribbon(a, body((-1, -8), (-4 + s, 22), (-2 + t * .8, 54)), [11, 13, 2], CRIMSON, .56, slope=.2)
    layer(base, a)

    # Thân.
    a = Art(*WILL)
    a.plate(body((-17, -67), (-18, -48), (-13, -27), (-19, 4), (-6, 9), (8, 8), (19, 3), (13, -26), (18, -49), (16, -69), (6, -75), (-8, -75)), IVORY, .6, 5, slope=.16, grain=.05)
    a.plate(body((-9, -74), (-1, -50), (5, -74)), CRIMSON, .6, 2)
    a.plate(body((-13, -73), (-7, -75), (3, -44), (0, -26), (-6, -26)), IVORY, .78, 2)
    a.plate(body((9, -73), (4, -75), (-6, -44), (-9, -26), (-2, -26)), IVORY, .46, 2)
    a.plate(body((-15, -29), (14, -29), (15, -15), (-1, -11), (-16, -15)), CRIMSON, .52, 2.4)
    a.plate(body((-7, -28), (2, -28), (1, -14), (-6, -14)), GOLD, .6, 2)
    a.ellipse(*at(-2.6, -21), 2.6, 2.6, SPARK, glow=True)
    # Kiếm quang chạy trên ngực áo.
    if bright:
        a.stroke(body((-14, -60), (-10, -50), (-12, -40)), .7, tuple(LIGHT_BLADE[2]), glow=True)
        a.stroke(body((13, -62), (9, -50), (12, -38)), .7, tuple(LIGHT_BLADE[2]), glow=True)
    layer(base, a)

    # Đầu.
    a = Art(*WILL)
    skull = at(-3, -88)
    look = p['lean'] * .6 + p['head']
    f = lambda *pts: [turn(q, look, skull) for q in pts]
    fp = lambda x, y: f((x, y))[0]
    a.limb(at(-1, -73), skull, 5, 5, FACE)
    a.ellipse(*fp(3, -3), 14, 14, HAIR)
    a.plate(f((-11, -9), (-12, 1), (-9, 8), (-3, 12), (3, 9), (7, 0), (6, -10)), FACE, .72, 3)
    a.plate(f((-14, -5), (-10, -14), (0, -18), (12, -14), (16, -2), (13, 12), (8, 16), (8, 0), (4, -9), (-3, -8), (-8, -4), (-9, -8), (-12, -2)), HAIR, .5, 3, grain=.12, seed=3)
    a.plate(f((-12, -3), (-14, 9), (-11, 17), (-9, 5)), HAIR, .6, 1.4)
    for x in (-8, -1.4):
        if p['eyes']:
            a.stroke(f((x - 2.2, 1.4), (x + 1.8, .6)), 1, tuple(SPARK[0]), glow=True)
            a.stroke(f((x - 1, 1.2), (x + .6, .8)), .6, tuple(SPARK[2]), glow=True)
            a.stroke(f((x - 2.6, -1), (x + 2.4, -2.4)), .6, tuple(HAIR[0]))
        else:
            a.stroke(f((x - 2.4, 1), (x, 2), (x + 2.2, .8)), .7, tuple(HAIR[0]))
    a.stroke(f((-7, 7), (-3.4, 6.8)), .5, tuple(FACE[0]))
    # Kiếm ấn giữa trán, búi tóc và trâm.
    a.stroke(f((-4.8, -6.4), (-4.8, -3)), .9, tuple(SPARK[0]), glow=True)
    a.ellipse(*fp(5, -20), 6.4, 6, HAIR)
    a.plate(f((-1, -17), (0, -22), (10, -23), (11, -17), (5, -15)), GOLD, .62, 1.6)
    a.limb(fp(-7, -22), fp(18, -18), 1.2, 1, GOLD)
    layer(base, a)

    if p['seal']:
        a = sleeve(at(12, -63), other, -1, -.06)
        for k in (0, 2.6):
            a.limb((other[0] - 2 + k, other[1] - 2), (other[0] - 3 + k, other[1] - 11), 1.6, 1.3, FACE)
        layer(base, a)
        if bright:
            a = Art(*WILL)
            tip = (other[0] - 2, other[1] - 16)
            a.plate([(tip[0] - 4, tip[1]), (tip[0], tip[1] - 9), (tip[0] + 4, tip[1]), (tip[0], tip[1] + 4)], SPARK, .7, 1.4, glow=True)
            layer(base, a)

    # Tay cầm kiếm.
    hand = at(*p['hand'])
    if p['slash']:
        # Vệt kiếm: vành cung sáng theo đường mũi kiếm vừa đi qua, dày nhất sát lưỡi kiếm.
        a = Art(*WILL)
        start, stop, far = p['slash']
        d, ang = np.hypot(a.x - hand[0], a.y - hand[1]), np.arctan2(a.y - hand[1], a.x - hand[0]) % math.tau
        u = (ang - start) / (stop - start)
        rim = far - 30 * np.clip(1 - u, 0, 1) ** 1.2
        a.put((u >= 0) & (u <= 1) & (d < far) & (d > rim), .95 - .6 * u + (d - far) / 60, LIGHT_BLADE, glow=True)
        layer(base, a)
    a = Art(*WILL)
    a.sword(hand, p['blade'], 74, 9, STEEL, GOLD, CRIMSON, guard=1.05, tone=.06)
    if bright:
        a.stroke([along(hand, p['blade'], 6), along(hand, p['blade'], 66)], .7, tuple(LIGHT_BLADE[3]), glow=True)
    layer(base, a)
    layer(base, sleeve(at(-13, -63), hand, 1, .06))
    base = dissolve(base, 186 + p['bob'] * .5, 222 + p['bob'] * .5)
    return base.resize((WILL[0] * 2, WILL[1] * 2), Image.Resampling.NEAREST)


def floating(i):
    t = i / 4 * math.tau
    return dict(bob=round(math.sin(t) * 3), sway=math.sin(t + .8), turn=.03 * math.sin(t), tail=3 * math.sin(t))


# 0-3 lơ lửng, 4 giơ kiếm, 5 chém xuống, 6 chỉ kiếm quyết phóng kiếm khí, 7 dang tay bày kiếm trận, 8 ngự kiếm lao, 9 phá thế, 10 thu kiếm bái.
WILLS = [*[floating(i) for i in range(4)],
         dict(hand=(20, -96), blade=math.radians(-38), other=(-34, -54), lean=.08, bob=-2, fan=.42, turn=.12, tail=-4),
         dict(x=18, hand=(-42, -36), blade=math.radians(152), other=(27, -42), seal=False, lean=-.24, bob=3, fan=.46, turn=-.16, tail=16, slash=(math.radians(150), math.radians(292), 80)),
         dict(hand=(30, -30), blade=math.radians(38), other=(-46, -68), lean=-.1, bob=-1, fan=.36, turn=-.42, tail=9),
         dict(hand=(-37, -78), blade=math.radians(-97), other=(34, -88), seal=False, bob=-4, fan=.86, sway=1.4),
         dict(x=24, hand=(-46, -58), blade=math.radians(176), other=(30, -46), seal=False, lean=-.62, bob=4, fan=.2, turn=.98, tail=26, sway=1.6, head=.3),
         dict(hand=(-32, -18), blade=math.radians(96), other=(24, -20), seal=False, lean=-.3, bob=15, head=-.24, fan=.6, turn=-.1, bright=False, lost=4, eyes=False, tail=6),
         dict(hand=(-26, -46), blade=math.radians(-92), other=(-17, -44), seal=False, lean=-.12, head=-.2, fan=.12, turn=.05, eyes=False, tail=2)]

# ---- Hỏa Quy Ngàn Năm: mai bazan chia phiến, khe nứt rực dung nham ----
BASALT = ramp('120f16 241e27 3d343d 5c505a 85767c b5a5a4')
MAGMA = ramp('5a0f0a a92a10 e8641c ffae3a ffe99a')
COLD = ramp('1d0c0e 3a1513 5a2217 7d3420')
HIDE = ramp('1f0d0e 3f1d1b 683428 935739 bf8653 e2b67c')
PLASTRON = ramp('4a2d22 7d5236 ad7e4e d8ad72 f2d7a2')
CLAW = ramp('2a2226 6d5f5c b3a596 efe5d0')
MAW = ramp('3a0d0a 7c1c10 d1481a ffb347')
TORTOISE = (264, 220)
VIEW = math.radians(25)


def carapace(a, mid, size, tilt=0, flip=False, spin=0, glow=1.0, vent=False):
    """Mai rùa: nửa elipxoit nhìn chếch từ trên, ba hàng phiến đá, khe hở là dung nham."""
    A, B, H = size
    cv, sv = math.cos(VIEW), math.sin(VIEW)
    up = -1 if flip else 1

    def unit(run, roll):
        flat = math.sqrt(max(0, 1 - run * run))
        x, y, z = run, flat * math.sin(roll), flat * math.cos(roll)
        return x * math.cos(spin) - y * math.sin(spin), x * math.sin(spin) + y * math.cos(spin), z

    def show(v):
        return turn((v[0] * A, -v[2] * H * cv * up + v[1] * B * sv), tilt, mid)

    hot = MAGMA if glow > .3 else COLD
    # Nền dung nham dưới các phiến.
    rim = [show((math.cos(t), math.sin(t), 0)) for t in np.linspace(0, math.tau, 40)[:-1]]
    a.plate(rim, BASALT, .16, 2)
    dome = [show((math.cos(t), 0, math.sin(t))) for t in np.linspace(0, math.pi, 30)]
    front = [show((math.cos(t), math.sin(t), 0)) for t in np.linspace(math.pi, 0, 30)]
    a.plate([*dome, *front], hot, .3 + .3 * glow, 1, glow=glow > .3, grain=.5, seed=4, edge=False)

    scutes = []
    r = math.radians
    neural = [-.93, -.62, -.21, .21, .62, .93]
    for i in range(5):
        lo, hi = neural[i], neural[i + 1]
        scutes.append((3, [(lo, r(-17)), ((lo + hi) / 2, r(-25)), (hi, r(-17)), (hi, r(17)), ((lo + hi) / 2, r(25)), (lo, r(17))]))
    costal = [-.95, -.42, 0, .42, .95]
    for side in (1, -1):
        for i in range(4):
            lo, hi = costal[i], costal[i + 1]
            scutes.append((2, [(lo, r(28 * side)), ((lo + hi) / 2, r(18 * side)), (hi, r(28 * side)), (hi, r(58 * side)), ((lo + hi) / 2, r(68 * side)), (lo, r(58 * side))]))
        edge = np.linspace(-.985, .985, 10)
        for i in range(9):
            scutes.append((1, [(edge[i], r(69 * side)), (edge[i + 1], r(69 * side)), (edge[i + 1], r(92 * side)), (edge[i], r(92 * side))]))
    drawn = []
    for row, corners in scutes:
        pts = [unit(*c) for c in corners]
        c = np.mean(pts, axis=0)
        n = np.array([c[0] / A, c[1] / B, c[2] * up / H])
        n = n / np.linalg.norm(n)
        facing = n[1] * cv + n[2] * sv
        if facing > .04 or row == 3 and not flip:
            drawn.append((facing if row != 3 else 2, row, pts, c, n))
    for facing, row, pts, c, n in sorted(drawn, key=lambda d: d[0]):
        center = np.array(show(c))
        shrink = {1: .86, 2: .9, 3: .88}[row]
        poly = [tuple(center + (np.array(show(q)) - center) * shrink) for q in pts]
        lit = -.34 * n[0] + .6 * n[2] + .22 * n[1]
        a.plate(poly, BASALT, .3 + .42 * lit, 4 if row > 1 else 2.4, lift=.3, grain=.26, seed=row * 7 + int(center[0]))
        if row == 1:
            continue
        # Vân tuổi trên phiến và gai đá mọc giữa phiến.
        inner = [tuple(center + (np.array(show(q)) - center) * .52) for q in pts]
        a.stroke([*inner, inner[0]], .5, tuple(BASALT[1]))
        out = np.array([n[0] * 1.1, -n[2] * cv + n[1] * sv])
        out = np.array(turn(out, tilt)) / max(.35, np.linalg.norm(out))
        tall, wide = (22, 9) if row == 3 else (16, 8)
        side = np.array([-out[1], out[0]])
        base, tip = center + out * 1, center + out * tall
        a.plate([tuple(base - side * wide), tuple(base - side * wide * .5 + out * tall * .55), tuple(tip), tuple(base + side * wide * .6 + out * tall * .5), tuple(base + side * wide), tuple(base - out * 3)], BASALT, .62, 3, lift=.42, grain=.16, seed=row)
        if glow > .3:
            a.stroke([tuple(base + out * 2), tuple(base + out * tall * .55 + side * 1.2), tuple(base + out * tall * .8)], .8 if row == 3 else .6, tuple(MAGMA[4 if vent else 3]), glow=True)
        if vent:
            for k in (-1, 0, 1):
                root = tip + side * k * 3 - out * 3
                a.plate([tuple(root - side * 3), tuple(root + out * (16 - abs(k) * 5) + side * k * 3), tuple(root + side * 3)], MAGMA, .72, 1.6, glow=True)
    return show


def tortoise_head(at, angle, jaw=0.0, shut=False, hot=1.0, scale=1.0):
    """Đầu rùa rồng, mõm hướng theo angle. jaw: độ há."""
    a = Art(*TORTOISE)
    tilt = angle - math.pi
    q = lambda *pts: [turn((x * scale, y * scale), tilt, at) for x, y in pts]
    p = lambda x, y: q((x, y))[0]
    low = lambda *pts: [turn((x * scale, y * scale), tilt - jaw, p(8, 6)) for x, y in pts]
    # Gai sau gáy.
    for i, (ex, ey) in enumerate(((27, -17), (32, -4), (28, 10))):
        a.plate(q((8, -9 + i * 7), (ex, ey), (12, -1 + i * 7)), BASALT, .66 - i * .06, 2.4)
    if jaw > .1:
        a.plate([*q((6, 0), (-22, 1)), *low((-22, 1), (-8, 6), (4, 3))], MAW, .4 + .4 * hot, 2, glow=hot > .5)
    a.plate(low((4, -4), (-10, -1), (-24, -3), (-28, 1), (-19, 9), (-4, 12), (8, 7)), HIDE, .5, 3, grain=.14)
    a.plate(low((-24, 1), (-17, 8), (-4, 11), (4, 8), (-6, 6)), PLASTRON, .5, 1.6, edge=False)
    if jaw > .1:
        for x in (-23, -15):
            a.plate(low((x - 2, -1), (x + .6, -8), (x + 3, -1)), FANG, .8, 1)
    # Sọ: trán cao, mỏ khoằm.
    a.plate(q((16, -13), (6, -19), (-6, -18), (-15, -11), (-26, -9), (-33, -3), (-34, 4), (-30, 8), (-27, 3), (-14, 5), (2, 8), (14, 9), (18, -1)), HIDE, .56, 5, lift=.42, grain=.16, seed=3)
    a.plate(q((-16, -10), (-27, -8), (-33, -2), (-18, -3)), HIDE, .82, 2, edge=False)
    a.plate(q((-27, -4), (-33.6, -1), (-34, 4), (-30, 8), (-27.6, 3)), CLAW, .6, 1.4)
    for x in (-23, -15, -7):
        a.plate(q((x - 2, 3.4), (x + .4, 9.4 if x == -23 else 8), (x + 2.4, 3.8)), FANG, .85, 1)
    a.ellipse(*p(-28.4, -5.4), 1.3 * scale, 1 * scale, MAW, edge=False, glow=hot > .5)
    # Mày đá, mắt, sừng.
    if shut:
        a.stroke(q((-13, -6), (-8, -4), (-3, -6)), 1, INK)
    else:
        a.ellipse(*p(-8, -6), 4.4 * scale, 3.2 * scale, SPARK, gain=1.3, glow=True)
        a.stroke(q((-8.6, -8.6), (-8.6, -3.4)), .9, INK)
    a.plate(q((-16, -11), (-5, -17), (4, -12), (-3, -8.4)), BASALT, .5, 1.8)
    for lift, reach in ((0, 1), (6, .7)):
        horn = q((5, -15 + lift), (17 * reach, -24 + lift), (30 * reach, -25 + lift), (38 * reach, -33 + lift))
        for i in range(3):
            a.limb(horn[i], horn[i + 1], (4.6 - i * 1.2) * scale, (3.4 - i * 1.2) * scale + .3, CLAW, edge=i == 0)
    # Râu lửa dưới cằm.
    for x, long in ((-16, 12), (-9, 16), (-2, 13)):
        root = low((x, 8))[0]
        a.plate([(root[0] - 3, root[1] - 1), (root[0] + 2, root[1] + long), (root[0] + 4, root[1] - 1)], MAGMA if hot > .5 else HIDE, .6, 1.4, glow=hot > .5)
    return a


def tortoise(pose):
    p = dict(tilt=0, lift=0, head=(-88, -44), angle=math.pi - .08, jaw=0, shut=False, near=((0, 0), (0, 0)), far=((0, 0), (0, 0)), tail=0, glow=1.0, hidden=False, spin=0, vent=False)
    p.update(pose)
    foot, cx = 204, 142
    mid = (cx, foot - 55 - p['lift'])
    at = lambda u, v: turn((u, v), p['tilt'], mid)
    base = Image.new('RGBA', TORTOISE, (0, 0, 0, 0))

    def leg(root, tip, tone):
        a = Art(*TORTOISE)
        root, tip = at(*root), (cx + tip[0], foot + tip[1])
        a.limb(root, (tip[0], tip[1] - 9), 16, 12.5, HIDE)
        for v in (.34, .62):
            c = (root[0] + (tip[0] - root[0]) * v, root[1] + (tip[1] - 9 - root[1]) * v)
            a.plate([(c[0] - 11, c[1] - 5), (c[0], c[1] - 8), (c[0] + 9, c[1] - 4), (c[0] + 7, c[1] + 4), (c[0] - 2, c[1] + 7), (c[0] - 10, c[1] + 3)], BASALT, .52 + tone, 2.4, grain=.14)
        a.plate([(tip[0] - 18, tip[1]), (tip[0] - 15, tip[1] - 11), (tip[0] - 2, tip[1] - 15), (tip[0] + 11, tip[1] - 11), (tip[0] + 13, tip[1])], HIDE, .5 + tone, 4, grain=.2, seed=int(tip[0]))
        for k in (0, 1, 2):
            x = tip[0] - 16 + k * 8
            a.plate([(x - 5, tip[1] + 1), (x - 2, tip[1] - 6), (x + 4, tip[1] - 4), (x + 3, tip[1] + 1)], CLAW, .66 + tone, 1.6)
        layer(base, a)

    if p['hidden']:
        # Rụt hết vào mai, viền lửa cuốn quanh.
        a = Art(*TORTOISE)
        u, v = (a.x - cx) / 94, (a.y - mid[1] - 8) / 38
        far, ang = np.hypot(u, v), np.arctan2(v, u)
        swirl = np.sin(ang * 7 - far * 16 + p['spin'] * 5)
        a.put((far > .8) & (far < 1.2) & (swirl > .15 + (far - .8) * 1.6), 1 - (far - .8) * 1.9, MAGMA, glow=True)
        layer(base, a)
    else:
        # Đuôi có gai và chóp lửa.
        a = Art(*TORTOISE)
        root = at(66, 10)
        w = p['tail']
        line = spline([root, (root[0] + 18, root[1] + 14), (root[0] + 34, root[1] + 12 - w), (root[0] + 46, root[1] - 6 - w * 2)], 5)
        for i in range(len(line) - 1):
            t = i / (len(line) - 1)
            a.limb(line[i], line[i + 1], 11 - 8 * t, 10.5 - 8 * t, HIDE, edge=False)
        for i in (3, 7, 11):
            c, tall = line[i], 9 - i * .3
            a.plate([(c[0] - 4, c[1] - 6 + i * .4), (c[0] + 3, c[1] - 7 - tall), (c[0] + 5, c[1] - 4 + i * .3)], BASALT, .6, 2)
        tip = line[-1]
        if p['glow'] > .3:
            for k, (dx, dy) in enumerate(((-7, -17), (1, -24), (8, -15))):
                a.plate([(tip[0] - 5 + k * 2, tip[1] + 2), (tip[0] + dx, tip[1] + dy), (tip[0] + 2 + k * 2, tip[1] + 2)], MAGMA, .6 + k * .1, 2, glow=True)
        layer(base, a)
        (fx, fy), (bx, by) = p['far']
        leg((-44, 12), (-50 + fx, -8 + fy), -.14)
        leg((48, 12), (56 + bx, -8 + by), -.14)

    # Bụng dưới mai.
    a = Art(*TORTOISE)
    a.ellipse(*at(0, 17), 74, 17, PLASTRON, angle=p['tilt'], gain=.6)
    for u in range(-60, 61, 15):
        a.stroke([at(u, 8), at(u + 2, 34)], .7, tuple(PLASTRON[0]))
    layer(base, a)

    # Chân gần: gốc nằm dưới vành mai.
    (fx, fy), (bx, by) = p['near']
    if not p['hidden']:
        leg((48, 20), (54 + bx, by), 0)
        leg((-44, 20), (-46 + fx, fy), 0)
    a = Art(*TORTOISE)
    carapace(a, at(0, 4), (88, 62, 78), p['tilt'], spin=p['spin'], glow=p['glow'], vent=p['vent'])
    layer(base, a)

    if not p['hidden']:
        # Cổ có gấp da và đầu.
        head = (cx + p['head'][0], foot - 55 + p['head'][1] - p['lift'] * .4)
        a = Art(*TORTOISE)
        root = at(-64, 8)
        neck = spline([root, (root[0] - 12, (root[1] * 2 + head[1]) / 3 + 5), (head[0] + 18, head[1] + 12), (head[0] + 7, head[1] + 1)], 5)
        for i in range(len(neck) - 1):
            t = i / (len(neck) - 1)
            a.limb(neck[i], neck[i + 1], 17 - 4 * t, 16.6 - 4 * t, HIDE, edge=False)
        for i in range(2, len(neck) - 2, 2):
            step = neck[i + 1] - neck[i - 1]
            way = math.atan2(step[1], step[0]) + math.pi / 2
            a.stroke([along(neck[i], way, -14), along(neck[i], way, 14)], .6, tuple(HIDE[1]))
        layer(base, a)
        layer(base, tortoise_head(head, p['angle'], p['jaw'], p['shut'], p['glow'], 1.06))
    return base.resize((TORTOISE[0] * 2, TORTOISE[1] * 2), Image.Resampling.NEAREST)


def toppled(kick):
    """Lật ngửa: mai úp xuống đất, bụng phơi lên, bốn chân quờ quạng."""
    cx, foot = 142, 204
    mid = (cx, foot - 60)
    base = Image.new('RGBA', TORTOISE, (0, 0, 0, 0))

    def limb_up(root, tip, tone):
        a = Art(*TORTOISE)
        a.limb(root, tip, 13, 10.5, HIDE)
        way = math.atan2(tip[1] - root[1], tip[0] - root[0])
        a.ellipse(*tip, 11.5, 10.5, HIDE, edge=False)
        for k in (-1, 0, 1):
            a.plate([turn(q, way + k * .5, tip) for q in [(7, -4), (17, 0), (7, 4)]], CLAW, .66 + tone, 1.4)
        layer(base, a)

    limb_up((cx - 38, mid[1] - 10), (cx - 56 - kick, mid[1] - 42), -.12)
    limb_up((cx + 44, mid[1] - 10), (cx + 62, mid[1] - 40 - kick), -.12)
    a = Art(*TORTOISE)
    carapace(a, mid, (88, 62, 64), .05, flip=True, glow=.6)
    layer(base, a)
    a = Art(*TORTOISE)
    a.ellipse(cx, mid[1], 76, 22, PLASTRON, angle=.05, gain=.8)
    a.stroke([(cx - 74, mid[1] - 3), (cx + 74, mid[1] + 4)], .9, tuple(PLASTRON[0]))
    for u in (-46, -16, 16, 46):
        a.stroke([(cx + u, mid[1] - 20), (cx + u + 2, mid[1] + 22)], .9, tuple(PLASTRON[0]))
    for pts in (((-50, 6), (-30, 10), (-20, 6)), ((8, -9), (24, -4), (38, -8))):
        a.stroke([(cx + x, mid[1] + y) for x, y in pts], .9, tuple(MAGMA[3]), glow=True)
    layer(base, a)
    a = Art(*TORTOISE)
    neck = spline([(cx - 68, mid[1] + 2), (cx - 88, mid[1] + 8), (cx - 96, mid[1] + 24)], 5)
    for i in range(len(neck) - 1):
        a.limb(neck[i], neck[i + 1], 14, 13, HIDE, edge=False)
    layer(base, a)
    head = tortoise_head((TORTOISE[0] - (cx - 98), TORTOISE[1] - (mid[1] + 36)), math.pi + .25, .3, True, 0, 1.0)
    head.outline()
    base.alpha_composite(head.image(1).transpose(Image.Transpose.ROTATE_180))
    limb_up((cx - 26, mid[1] + 12), (cx - 40 + kick, mid[1] - 24), .04)
    limb_up((cx + 36, mid[1] + 12), (cx + 50 - kick, mid[1] - 22), .04)
    return base.resize((TORTOISE[0] * 2, TORTOISE[1] * 2), Image.Resampling.NEAREST)


def plod(i):
    t = i / 4 * math.tau
    s, c = math.sin(t), math.cos(t)
    step = lambda k: (-9 * math.cos(t + k), -max(0, 9 * math.sin(t + k)))
    return dict(near=(step(0), step(math.pi)), far=(step(math.pi), step(0)), lift=abs(s) * 2, tilt=.02 * s, head=(-88 + 2 * c, -44 + 2 * s), tail=3 * c)


# 0-1 đứng thở, 2-5 bước, 6 chồm lên, 7 giậm xuống, 8 lấy hơi, 9 phun, 10-11 xoay trong mai, 12 lật ngửa, 13 ngủ, 14 mai phun lửa.
TORTOISES = [dict(), dict(head=(-88, -41), lift=1, tail=3, angle=math.pi - .12), *[plod(i) for i in range(4)],
             dict(tilt=.24, lift=10, head=(-76, -84), angle=math.pi + .3, jaw=.35, near=((-6, -36), (0, 0)), far=((-10, -30), (0, 0)), tail=-6),
             dict(tilt=-.1, lift=-12, head=(-98, -20), angle=math.pi - .24, jaw=.5, near=((-14, 0), (5, 0)), far=((-14, 0), (5, 0)), tail=10),
             dict(head=(-68, -70), angle=math.pi + .3, jaw=.16, lift=2, tilt=.05, tail=5),
             dict(head=(-98, -44), angle=math.pi - .06, jaw=.72, lift=-2, tilt=-.04, tail=9),
             dict(hidden=True, lift=-25, spin=.6), dict(hidden=True, lift=-23, spin=1.5), None,
             dict(lift=-28, head=(-94, 24), angle=math.pi - .06, shut=True, glow=.2, near=((-12, 1), (8, 1)), far=((-12, 1), (8, 1)), tail=-9),
             dict(head=(-72, -80), angle=math.pi + .62, jaw=.6, lift=3, tilt=.04, vent=True, tail=9)]


def basalt_beast(pose):
    return tortoise(pose) if pose is not None else toppled(3)

# ---- Hắc Giao: giao long đen tím, gạc hươu, bờm và vân sét ----
INKSCALE = ramp('06060d 0f0e1c 1b1931 2b284b 423d6b 6d679e')
PALE = ramp('1f1c33 3d3858 625c80 8f89a9 c0bbd0')
STORM = ramp('10264a 1d5288 2f8fc8 72d0f2 d6f8ff')
ANTLER = ramp('2f2a38 5b5262 93899a cbc3cd f6f1f4')
VOLT = ramp('5f8cff a9dcff f4fdff')
GIAO = (INKSCALE, PALE, STORM, ramp('2f5bea 5f9dff b9e6ff'))
FLOOD = (272, 252)


def crackle(a, start, end, seed, wide=1.0):
    """Tia sét nhỏ gấp khúc giữa hai điểm."""
    n = 6
    pts = [start]
    for i in range(1, n):
        t = i / n
        off = (math.sin(seed * 12.9 + i * 78.2) * 43758.5 % 1 - .5) * 15
        dx, dy = end[0] - start[0], end[1] - start[1]
        far = max(1, math.hypot(dx, dy))
        pts.append((start[0] + dx * t - dy / far * off, start[1] + dy * t + dx / far * off))
    pts.append(end)
    for i in range(n):
        a.limb(pts[i], pts[i + 1], wide * (1.5 - i * .15), wide * (1.35 - i * .15), VOLT, edge=False, glow=True)


def giao_head(at, angle, jaw=0.0, shut=False, sway=0.0, scale=1.1):
    """Đầu giao long: mõm dài, gạc hươu, bờm bay ra sau. angle: hướng mõm."""
    tilt = angle - math.pi
    q = lambda *pts: [turn((x * scale, y * scale), tilt, at) for x, y in pts]
    p = lambda x, y: q((x, y))[0]
    low = lambda *pts: [turn((x * scale, y * scale), tilt - jaw, p(8, 6)) for x, y in pts]
    back = Art(*FLOOD)
    # Bờm: các dải nhọn xòe sau gáy.
    for i, (ex, ey, wide) in enumerate(((44, -34, 11), (58, -20, 13), (60, 0, 13), (52, 22, 12), (34, 38, 10))):
        ribbon(back, q((4, -7 + i * 4), (ex * .5, ey * .55 - 3), (ex * .8, ey * .72 + sway * 2), (ex + sway * 2, ey - 4 - sway * 2)), [wide * .7, wide, wide * .6, .8], STORM, .62 - i * .05)
    # Gạc xa.
    for pts in ([(6, -13), (15, -27), (30, -36), (38, -50)], [(19, -30), (22, -42), (20, -50)]):
        horn = q(*pts)
        for i in range(len(horn) - 1):
            back.limb(horn[i], horn[i + 1], (3.2 - i) * scale, (2.4 - i * .8) * scale, ANTLER, edge=i == 0)
    a = Art(*FLOOD)
    if jaw > .1:
        a.plate([*q((6, 0), (-28, 1)), *low((-30, 1), (-10, 6), (4, 3))], ramp('2a0a24 63184a b03a72'), .5, 2)
        tongue = spline([low((-4, 3))[0], low((-16, -2))[0], low((-29, -4))[0], low((-37, -9))[0]], 5)
        for i in range(len(tongue) - 1):
            a.limb(tongue[i], tongue[i + 1], 2.2 - i * .1, 2.1 - i * .1, ramp('63184a c4527e f09ab0'), edge=False)
    a.plate(low((4, -3), (-12, -1), (-32, -3), (-37, 1), (-32, 6), (-14, 8), (4, 9), (10, 5)), PALE, .52, 2.6)
    for x, long in ((-24, 9), (-15, 12), (-6, 11)):
        r = low((x, 6))[0]
        a.plate([(r[0] - 3, r[1] - 1), (r[0] + 5, r[1] + long), (r[0] + 3, r[1] - 1)], STORM, .6, 1.2)
    if jaw > .1:
        for x in (-32, -24, -16):
            a.plate(low((x - 1.6, -1), (x + .8, -8 if x == -32 else -6), (x + 2.6, -1)), FANG, .8, 1)
    # Sọ và mõm có gờ mũi.
    a.plate(q((16, -11), (6, -17), (-5, -15), (-14, -9), (-26, -8), (-33, -11), (-40, -8), (-43, -2), (-40, 4), (-20, 5), (0, 8), (14, 8), (19, -1)), INKSCALE, .58, 5, lift=.44, grain=.12, seed=3)
    a.plate(q((-14, -8), (-27, -7), (-34, -9), (-40, -5), (-18, -2)), INKSCALE, .86, 2, edge=False)
    a.plate(q((-41, 1.6), (-20, 2.4), (0, 4.6), (0, 8), (-20, 5.6), (-40, 4.6)), PALE, .6, 1.4, edge=False)
    a.ellipse(*p(-37.5, -5), 1.6 * scale, 1.2 * scale, STORM, edge=False)
    for x in (-38, -30, -22, -14):
        a.plate(q((x - 1.7, 3.6), (x + .3, 11 if x == -38 else 8), (x + 2.2, 3.8)), FANG, .85, 1)
    a.plate(q((-17, -9), (-5, -16), (4, -11), (-4, -7.4)), STORM, .5, 1.6)
    if shut:
        a.stroke(q((-13, -4.6), (-8, -3), (-3, -5)), 1, tuple(PALE[3]))
    else:
        a.ellipse(*p(-8, -4.8), 4.6 * scale, 3.1 * scale, VOLT, gain=1.3, glow=True)
        a.stroke(q((-8.6, -7.4), (-8.6, -2.2)), .9, INK)
    # Gạc gần: thân chính và hai nhánh.
    for pts in ([(2, -14), (9, -28), (22, -39), (28, -55)], [(11, -30), (6, -42), (8, -51)], [(20, -38), (33, -44), (42, -43)]):
        horn = q(*pts)
        for i in range(len(horn) - 1):
            a.limb(horn[i], horn[i + 1], (3.8 - i * 1.1) * scale, (2.9 - i * .9) * scale, ANTLER, edge=i == 0)
    for pts in ([(-38, 1), (-50, 6), (-54, 18), (-64, 25)], [(-36, 3), (-44, 14), (-42, 28), (-49, 38)]):
        whisk = spline(q(*pts), 6)
        for i in range(len(whisk) - 1):
            a.limb(whisk[i], whisk[i + 1], 1.2, 1, STORM, edge=False)
    return back, a


def flood_dragon(pose):
    X, Y = 150, 232
    p = dict(neck=None, head=(-52, -158), angle=math.pi - .06, jaw=0, shut=False, sway=0, tail=0, near=(-34, -78), far=(-4, -98), charge=0, reach=(34, 32))
    p.update(pose)
    s = p['sway']
    at = lambda pts: [(X + x, Y + y) for x, y in pts]
    base = Image.new('RGBA', FLOOD, (0, 0, 0, 0))

    # Khúc đuôi trồi khỏi mặt nước, chóp đuôi có vây.
    t = p['tail']
    layer(base, snake_tube(FLOOD, at([(42, -4), (56, -34 - t * .4), (82, -36 - t * .6), (94, -4)]), [13, 14, 12, 9], GIAO, belly=1, fins=9, seed=1))
    tip = at([(78, -2), (102, -22 - t), (110, -52 - t * 1.6), (100, -72 - t * 2)])
    a = Art(*FLOOD)
    end = tip[-1]
    for dx, dy in ((-20, -16), (-9, -27), (6, -27), (16, -13)):
        a.plate([(end[0] - 4, end[1] + 6), (end[0] + dx, end[1] + dy), (end[0] + 4, end[1] + 5)], STORM, .62, 2.4)
    layer(base, a)
    layer(base, snake_tube(FLOOD, tip, [8, 7, 5, 3], GIAO, belly=1, fins=7, seed=2))
    layer(base, snake_tube(FLOOD, at([(-74, -2), (-60, -24), (-28, -27), (-8, -4)]), [10, 13, 13, 11], GIAO, belly=1, fins=8, seed=3))

    neck = at(p['neck'] or [(26, -2), (46 + s, -40), (36, -80), (6 - s, -100), (0 + s * 2, -130), (-22 + s * 3, -154), p['head']])
    head = (X + p['head'][0], Y + p['head'][1])
    back, face = giao_head(head, p['angle'], p['jaw'], p['shut'], s)

    def claw(hand, tone):
        """Chân trước: khuỷu gập, bốn vuốt."""
        a = Art(*FLOOD)
        line = spline(neck, 14)
        root = tuple(line[int(len(line) * .36)])
        hand = (X + hand[0], Y + hand[1])
        elbow = joint(root, hand, p['reach'][0], p['reach'][1], -1)
        a.limb(root, elbow, 11, 7.6, INKSCALE)
        a.limb(elbow, hand, 7.4, 5.6, INKSCALE, edge=False)
        way = math.atan2(hand[1] - elbow[1], hand[0] - elbow[0])
        a.plate([turn(q, way, elbow) for q in [(-7, -4), (-15, -13), (1, -7), (14, -7), (3, -14), (18, -6), (6, 3)]], STORM, .56 + tone, 1.6)
        a.ellipse(*hand, 7.4, 6.6, INKSCALE)
        for k in (-1.1, -.4, .3, 1):
            root2 = along(hand, way + k * .8, 5)
            mid2 = along(root2, way + k * .8, 6)
            tip2 = along(mid2, way + k * .8 + .7, 9)
            a.limb(root2, mid2, 2.8, 2.5, INKSCALE)
            a.limb(mid2, tip2, 2.5, .6, FANG)
        layer(base, a)

    claw(p['far'], -.1)
    layer(base, snake_tube(FLOOD, neck, [17, 18, 17.5, 16, 14, 12, 10.5], GIAO, belly=-1, fins=15, seed=4 + s))
    layer(base, back)
    claw(p['near'], .04)
    layer(base, face)
    if p['charge']:
        a = Art(*FLOOD)
        horn = lambda x, y: turn((x * 1.1, y * 1.1), p['angle'] - math.pi, head)
        for i, (u, v) in enumerate(((horn(28, -55), horn(8, -51)), (horn(42, -43), horn(28, -55)), (horn(8, -51), horn(-12, -66)), (horn(28, -55), horn(44, -72)))[:p['charge'] + 1]):
            crackle(a, u, v, i + 3)
        base.alpha_composite(a.image(1))
    # Nước ôm quanh chân: phần sát mặt nước tan dần.
    base = dissolve(base, Y - 5, Y + 11, (150, 214, 236))
    return base.resize((FLOOD[0] * 2, FLOOD[1] * 2), Image.Resampling.NEAREST)


def looming(i):
    t = i / 4 * math.tau
    s = math.sin(t)
    return dict(sway=s, tail=4 * math.cos(t), head=(-50 + 3 * s, -158 + 2 * math.cos(t)), near=(-26 + 2 * s, -84 + 2 * math.cos(t)), far=(-8 + 2 * s, -104), charge=1 if i % 2 else 0)


# 0-3 lượn mình, 4 rướn lên, 5 bổ tới, 6 phun hắc thủy, 7 kiệt sức, 8 quật đuôi, 9 gầm gọi sét.
GIAOS = [*[looming(i) for i in range(4)],
         dict(neck=[(26, -2), (56, -44), (58, -92), (38, -128), (16, -150), (2, -166), (-10, -168)], head=(-16, -168), angle=math.pi + .24, jaw=.45, near=(-6, -128), far=(16, -146), tail=8, charge=2, sway=.6),
         dict(neck=[(30, -2), (44, -40), (22, -74), (-14, -84), (-44, -78), (-66, -66), (-80, -58)], head=(-80, -58), angle=math.pi - .2, jaw=.62, near=(-72, -22), far=(-46, -26), tail=12, sway=-.6),
         dict(neck=[(26, -2), (48, -42), (40, -82), (12, -106), (-10, -122), (-36, -130), (-56, -124)], head=(-56, -124), angle=math.pi - .24, jaw=.74, near=(-24, -66), far=(0, -84), tail=4, charge=1),
         dict(neck=[(30, -2), (42, -34), (24, -58), (-8, -60), (-36, -46), (-58, -30), (-72, -20)], head=(-74, -20), angle=math.pi - .16, jaw=.14, shut=True, near=(-34, -8), far=(-2, -12), tail=-14),
         dict(neck=[(26, -2), (44, -38), (32, -76), (4, -94), (-4, -122), (-24, -142), (-46, -142)], head=(-48, -142), angle=math.pi - .16, jaw=.4, near=(-30, -62), far=(-2, -82), tail=30, sway=.4),
         dict(neck=[(26, -2), (48, -40), (44, -82), (18, -112), (8, -140), (-6, -162), (-22, -170)], head=(-24, -170), angle=math.pi + .66, jaw=.66, near=(-26, -104), far=(4, -126), tail=6, charge=3, sway=.8)]

# ---- Vật trong động phủ: đài tọa hóa và kiếm cắm đất ----
SLABS = ramp('2a2329 453a3d 675855 8d7b70 b5a28f d8c8b0')
SHROUD = ramp('352f38 57505a 81797c aaa199 cfc6b6')
SILVERHAIR = ramp('6a6872 a09da3 d2cfd0 f6f3ee')
BONE = ramp('5c4a42 94796a c6ab93 e8d5bb')
RUST = ramp('33251f 5a4133 86654c b08d6a d4b58e')
SAND = ramp('7a5a34 a17c48 c9a468 e6c98e f6e3b4')
RELIC = (132, 136)


def seated():
    """Kiếm tu ngồi tọa hóa trên đài, kiếm đặt ngang gối."""
    cx, foot = 66, 126
    base = Image.new('RGBA', RELIC, (0, 0, 0, 0))
    a = Art(*RELIC)
    for half, y, tall, tone in ((60, foot, 13, .42), (50, foot - 12, 12, .52), (42, foot - 23, 8, .62)):
        a.plate([(cx - half, y), (cx - half + 3, y - tall), (cx + half - 3, y - tall), (cx + half, y)], SLABS, tone, 3, grain=.2, seed=half)
        a.plate([(cx - half + 3, y - tall), (cx - half + 9, y - tall - 4), (cx + half - 9, y - tall - 4), (cx + half - 3, y - tall)], SLABS, tone + .22, 1.6, grain=.12, seed=half + 1)
    for i in range(7):
        x = cx - 42 + i * 14
        a.plate([(x - 6, foot - 13), (x, foot - 22), (x + 6, foot - 13), (x, foot - 11)], SLABS, .74, 1.8)
    layer(base, a)
    seat = foot - 36
    a = Art(*RELIC)
    # Hai gối xếp bằng, thân áo rủ, tay đặt lên kiếm.
    a.plate([(cx - 39, seat + 1), (cx - 34, seat - 11), (cx - 16, seat - 17), (cx + 16, seat - 17), (cx + 34, seat - 11), (cx + 39, seat + 1), (cx + 20, seat + 7), (cx, seat + 4), (cx - 20, seat + 7)], SHROUD, .5, 4, grain=.18, seed=2, slope=.2)
    a.plate([(cx - 18, seat - 48), (cx - 22, seat - 30), (cx - 17, seat - 8), (cx + 17, seat - 8), (cx + 22, seat - 30), (cx + 18, seat - 48), (cx + 7, seat - 55), (cx - 7, seat - 55)], SHROUD, .56, 5, grain=.16, seed=5, slope=.14)
    a.plate([(cx - 9, seat - 54), (cx - 1, seat - 26), (cx + 7, seat - 54)], CRIMSON, .4, 2)
    for side in (-1, 1):
        a.plate([(cx + side * 16, seat - 47), (cx + side * 27, seat - 28), (cx + side * 22, seat - 12), (cx + side * 9, seat - 13), (cx + side * 14, seat - 28)], SHROUD, .62 if side < 0 else .42, 3, grain=.12, seed=side + 4)
        a.stroke([(cx + side * 24, seat - 4), (cx + side * 8, seat - 10)], .7, tuple(SHROUD[0]))
    layer(base, a)
    a = Art(*RELIC)
    a.sword((cx + 26, seat - 13), math.radians(183), 66, 6.5, STEEL, GOLD, CRIMSON, rust=.2, seed=3)
    for side in (-1, 1):
        a.ellipse(cx + side * 10, seat - 12, 4.6, 3.6, BONE)
    layer(base, a)
    a = Art(*RELIC)
    # Đầu cúi, tóc bạc xõa.
    a.plate([(cx - 13, seat - 66), (cx - 17, seat - 44), (cx - 12, seat - 26), (cx - 7, seat - 44)], SILVERHAIR, .56, 2)
    a.plate([(cx + 13, seat - 66), (cx + 17, seat - 44), (cx + 13, seat - 24), (cx + 7, seat - 44)], SILVERHAIR, .42, 2)
    a.ellipse(cx, seat - 64, 13, 13.5, SILVERHAIR)
    a.plate([(cx - 8, seat - 63), (cx - 8, seat - 55), (cx - 3, seat - 49), (cx + 3, seat - 49), (cx + 7, seat - 55), (cx + 7, seat - 63)], BONE, .52, 2.4)
    for x in (-4, 3):
        a.stroke([(cx + x - 2.4, seat - 57), (cx + x, seat - 56), (cx + x + 2.2, seat - 57.2)], .8, INK)
    a.plate([(cx - 11, seat - 62), (cx - 6, seat - 70), (cx + 6, seat - 70), (cx + 11, seat - 62), (cx + 2, seat - 65)], SILVERHAIR, .7, 2)
    a.ellipse(cx, seat - 78, 5.4, 5, SILVERHAIR)
    a.limb((cx - 11, seat - 78), (cx + 11, seat - 76), 1.1, 1, GOLD)
    layer(base, a)
    return base.resize((RELIC[0] * 2, RELIC[1] * 2), Image.Resampling.NEAREST)


def planted(angle, length, width, colors, trim, rust, seed):
    """Kiếm cắm xuống nền, gốc phủ một gò cát nhỏ."""
    cx, foot = 66, 126
    base = Image.new('RGBA', RELIC, (0, 0, 0, 0))
    a = Art(*RELIC)
    way = math.radians(angle)
    hilt = along((cx, foot - 1), way + math.pi, length)
    a.sword(hilt, way, length * 1.3, width, colors, trim, CRIMSON, rust=rust, seed=seed, chip=.2)
    under = a.y > foot - 2
    a.alpha[under] = False
    layer(base, a)
    a = Art(*RELIC)
    a.plate([(cx - 16, foot + 3), (cx - 9, foot - 3), (cx - 1, foot - 6), (cx + 8, foot - 3), (cx + 15, foot + 3)], SAND, .6, 2, grain=.2, seed=seed)
    layer(base, a)
    return base.resize((RELIC[0] * 2, RELIC[1] * 2), Image.Resampling.NEAREST)


# 0 đài tọa hóa, 1-4 kiếm cắm đất.
RELICS = [(seated, ()), (planted, (84, 62, 8, STEEL, GOLD, .15, 2)), (planted, (101, 54, 10, RUST, RUST, .5, 5)), (planted, (93, 74, 7, STEEL, RUST, .4, 8)), (planted, (76, 46, 12, DIM_BLADE, GOLD, .3, 11))]


def main():
    sheets = {'kiem-y': [(will, (pose,)) for pose in WILLS], 'hoa-quy': [(basalt_beast, (pose,)) for pose in TORTOISES],
              'hac-giao': [(flood_dragon, (pose,)) for pose in GIAOS], 'dong-phu': RELICS,
              # Riêng dáng ngủ, để bản đồ Dung Nham khỏi phải tải cả bộ hình của trận.
              'hoa-quy-ngu': [(basalt_beast, (TORTOISES[13],))]}
    jobs = [job for frames in sheets.values() for job in frames]
    images = bake(jobs)
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    for name, frames in sheets.items():
        sheet, images = strip(images[:len(frames)]), images[len(frames):]
        if not out:
            sheet.save(ROOT / f'assets/story/{name}.webp', lossless=True, method=6)
            continue
        back = Image.new('RGBA', sheet.size, (74, 98, 112, 255))
        back.alpha_composite(sheet)
        back.convert('RGB').save(out / f'{name}.png')


if __name__ == '__main__':
    main()
