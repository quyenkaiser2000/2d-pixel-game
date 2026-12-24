"""Vẽ lại Hậu Thổ Thạch Quân, boss Xích Phong Sa Mạc: python3 scripts/bake-stone-lord.py
Năm dải động tác, mỗi dải sáu khung 560x460, chân ở (280,420), quay sang trái."""
import math
from pathlib import Path

from PIL import Image
from pixel_kit import Art, along, bake, joint, ramp, strip, turn

OUT = Path(__file__).resolve().parents[1] / 'assets/maps/sa-mac/boss'
ROCK = ramp('2b1a1c 4b2f2a 71493a 9a6b4c c39465 e6c48c')
DEEP = ramp('1e1218 35211f 52352c 714c3a 90664a ab835b')
SAND = ramp('5a3a2a 8a5f3e b98a55 dcb475 f3dca2')
GOLD = ramp('3a2417 6b4322 a26f30 d0a048 f0d17c fff3bf')
CORE = ramp('8a3b10 d0741c ffb43a ffe58a fffbe0')
JADE = ramp('123229 1f5a45 35866a 63b78e a9e2b8')
W, H, FOOT = 280, 230, 210
SCALE = .86
ORIGIN = (140 - 140 * SCALE, 210 - 210 * SCALE)


def boulder(a, at, rx, ry, colors, seed, angle=0, sides=8, **kw):
    """Tảng đá góc cạnh: đa giác lệch quanh một hình bầu dục."""
    pts = []
    for i in range(sides):
        t = i / sides * math.tau + .3 * math.sin(seed * 5.1 + i * 2.7)
        r = 1 + .13 * math.sin(seed * 3.7 + i * 4.3)
        pts.append(turn((math.cos(t) * rx * r, math.sin(t) * ry * r), angle, at))
    a.plate(pts, colors, .5, max(3, min(rx, ry) * .42), lift=.36, grain=.24, seed=seed, slope=.16, **kw)
    return pts


def crack(a, points, glow):
    a.stroke(points, 1.6, (40, 20, 20))
    if glow > .15:
        a.stroke(points, .7 + glow * .5, CORE[1 if glow < .4 else 2 if glow < .85 else 3], glow=True)


def lord(pose):
    p = dict(x=0, down=0, lean=0, head=0, core=.45, feet=((-38, 0), (33, 0)), near=(2.0, 2.0), far=(1.3, 1.9), stone=0, fall=0)
    p.update(pose)
    a = Art(W, H, SCALE, ORIGIN)
    base = 142 + p['x']
    hip = (base + 2, FOOT - 58 + p['down'])
    lean = p['lean'] - math.pi / 2
    body = lambda *pts: [turn(q, p['lean'], hip) for q in pts]
    glow = p['core']
    # Gai đá sau lưng.
    for k, (u, v, ang, size, wide) in enumerate(((26, -76, -1.02, 40, 21), (8, -88, -1.38, 46, 23), (38, -56, -.62, 34, 20), (-14, -86, -1.72, 36, 19))):
        root = body((u, v))[0]
        ang += p['lean']
        a.plate([turn(q, ang, root) for q in [(-8, -wide / 2), (size * .55, -wide * .36), (size, 0), (size * .5, wide * .42), (-8, wide / 2)]], DEEP if k % 2 else ROCK, .5, 5, grain=.2, seed=k + 60)

    def arm(root, angles, colors, seed, front):
        elbow = along(root, angles[0], 38)
        hand = along(elbow, angles[1], 38)
        a.limb(root, elbow, 14, 12, DEEP)
        a.limb(elbow, hand, 13, 12, DEEP)
        boulder(a, along(root, angles[0], 21), 17, 14.5, colors, seed, angles[0])
        boulder(a, along(elbow, angles[1], 18), 21, 18, colors, seed + 1, angles[1], 9)
        a.plate([turn(q, angles[1], elbow) for q in [(24, -19), (31, -18), (31, 18), (24, 19)]], GOLD, .55, 2.4)
        fist = along(elbow, angles[1], 45)
        boulder(a, fist, 20, 18, colors, seed + 2, angles[1], 9)
        for k in range(3):
            at = turn((13, -10 + k * 10), angles[1], fist)
            boulder(a, at, 7.5, 5.8, ROCK if front else DEEP, seed + 5 + k, angles[1], 6)
        crack(a, [turn(q, angles[1], elbow) for q in [(4, -5), (12, 2), (17, -3), (23, 5)]], glow)
        crack(a, [turn(q, angles[1], fist) for q in [(-14, 3), (-5, -3), (2, 4)]], glow)
        return fist

    shoulder_far, shoulder = body((31, -66))[0], body((-34, -64))[0]
    fist = arm(shoulder_far, p['far'], DEEP, 20, False)
    if p['stone']:
        boulder(a, (fist[0] - 4, fist[1] - 24), 25 * p['stone'], 22 * p['stone'], ROCK, 44, .3, 10)
    boulder(a, shoulder_far, 21, 18, DEEP, 31, .2)
    for side, colors in ((1, DEEP), (0, ROCK)):
        fx, fy = p['feet'][side]
        foot = (base + fx, FOOT - 9 + fy)
        top = (hip[0] + (-17 if side == 0 else 17), hip[1] + 1)
        knee = joint(top, foot, 29, 28, 1)
        a.limb(top, knee, 16, 15, DEEP)
        a.limb(knee, foot, 14, 13, DEEP)
        boulder(a, along(top, math.atan2(knee[1] - top[1], knee[0] - top[0]), 15), 18, 16, colors, 50 + side)
        boulder(a, ((knee[0] + foot[0]) / 2 - 1, (knee[1] + foot[1]) / 2 + 1), 18, 17, colors, 54 + side)
        a.plate([(foot[0] - 25, foot[1] + 9), (foot[0] - 24, foot[1] - 1), (foot[0] - 9, foot[1] - 9), (foot[0] + 13, foot[1] - 7), (foot[0] + 17, foot[1] + 9)], colors, .5, 4, grain=.2, seed=57 + side)
        crack(a, [(knee[0] - 8, knee[1] + 6), (knee[0] - 1, knee[1] + 11), (knee[0] - 4, knee[1] + 18)], glow)
    # Thân.
    a.plate(body((-26, 6), (-33, -14), (-45, -44), (-37, -72), (-12, -84), (18, -83), (40, -69), (45, -42), (33, -12), (26, 6)), ROCK, .45, 8, grain=.26, seed=3, slope=.26)
    for k, pts in enumerate(([(-41, -48), (-34, -70), (-13, -79), (-5, -58), (-13, -38), (-34, -36)], [(-2, -78), (17, -78), (37, -65), (40, -46), (26, -35), (4, -40), (-1, -58)],
                             [(-29, -32), (-12, -33), (-6, -15), (-17, -5), (-28, -13)], [(-3, -34), (23, -30), (30, -14), (14, -4), (-2, -13)])):
        a.plate(body(*pts), ROCK, .56 - .05 * (k % 2), 5, grain=.24, seed=k + 7)
    a.plate(body((-32, 9), (-31, -4), (0, -8), (31, -4), (32, 9), (13, 14), (-13, 14)), GOLD, .52, 3)
    a.plate(body((-11, 14), (-13, -6), (0, -11), (13, -6), (11, 14), (0, 21)), GOLD, .66, 3)
    a.plate(body((-6, 9), (-7, -2), (0, -5), (7, -2), (6, 9), (0, 13)), JADE, .6, 3)
    heart = body((-4, -52))[0]
    a.plate([turn((math.cos(i * math.tau / 8 + .39) * 14, math.sin(i * math.tau / 8 + .39) * 14), p['lean'], heart) for i in range(8)], GOLD, .55, 3.4)
    a.ellipse(*heart, 8.6, 8.6, CORE, gain=.55 + glow, glow=True)
    a.plate([turn(q, p['lean'], heart) for q in [(-4, 0), (0, -5), (4, 0), (0, 5)]], CORE, 1, 1, edge=False, glow=True)
    for pts in ([(-18, -58), (-26, -63), (-32, -57)], [(10, -48), (19, -52), (25, -45), (33, -48)], [(-6, -36), (-10, -27), (-4, -20), (-8, -12)], [(4, -66), (10, -73)]):
        crack(a, body(*pts), glow)
    # Đầu và mũ đá.
    skull = along(body((-10, -82))[0], lean + p['head'] - .35, 9)
    look = p['lean'] * .5 + p['head']
    face = lambda *pts: [turn(q, look, skull) for q in pts]
    a.plate(face((-20, 12), (-23, -2), (-16, -15), (2, -19), (16, -12), (18, 4), (11, 15), (-8, 19)), ROCK, .52, 6, grain=.2, seed=12)
    a.plate(face((-23, 2), (-20, -5), (-2, -4), (3, 2), (-3, 7), (-19, 7)), DEEP, .1, 2)
    a.ellipse(*face((-15, 1.5))[0], 4.6, 2.8, CORE, angle=look + .15, gain=.6 + glow, glow=True)
    a.ellipse(*face((-3.5, 2))[0], 3.2, 2.3, CORE, angle=look - .1, gain=.6 + glow, glow=True)
    a.plate(face((-21, 13), (-6, 11), (3, 14), (-1, 24), (-14, 26)), DEEP, .56, 4, grain=.2, seed=13)
    for x in (-15, -8):
        a.plate(face((x - 2, 12), (x + 2, 12), (x, 18)), SAND, .8, 1)
    a.plate(face((-25, -4), (-19, -14), (3, -17), (19, -9), (19, -3), (2, -9), (-17, -6)), GOLD, .58, 3)
    for k, (x, h) in enumerate(((-15, 14), (-4, 21), (8, 15))):
        a.plate(face((x - 5, -13), (x - 3, -13 - h * .6), (x, -14 - h), (x + 4, -13 - h * .5), (x + 6, -13)), GOLD if k != 1 else JADE, .6, 2.6)
    # Tay gần.
    arm(shoulder, p['near'], ROCK, 70, True)
    boulder(a, shoulder, 25, 21, ROCK, 81, -.2 + p['lean'], 9)
    a.plate([turn(q, p['lean'], shoulder) for q in [(-13, -2), (0, -13), (13, -3), (1, 9)]], GOLD, .5, 3)
    a.plate([turn(q, p['lean'], shoulder) for q in [(-6, -2), (0, -7), (6, -2), (1, 4)]], JADE, .6, 2)
    for k, (u, v, s) in enumerate(((-12, -16, 13), (4, -20, 16))):
        root = turn((u, v), p['lean'], shoulder)
        a.plate([(root[0] - 7, root[1] + 6), (root[0] - 3, root[1] - s * .6), (root[0] + 1, root[1] - s), (root[0] + 7, root[1] + 5)], ROCK, .55, 4, grain=.2, seed=k + 90)
    a.alpha[a.py > FOOT + 2] = False
    a.outline()
    return a.image(2)


def rubble():
    a = Art(W, H, SCALE, ORIGIN)
    for k, (x, y, rx, ry) in enumerate(((72, 200, 22, 15), (212, 201, 24, 14), (104, 190, 30, 24), (176, 188, 34, 27), (140, 180, 38, 34), (62, 206, 12, 8), (236, 206, 13, 8), (120, 203, 22, 12), (160, 205, 24, 11))):
        boulder(a, (x, y), rx, ry, ROCK if k % 2 else DEEP, k + 120, sides=9)
    a.plate([(126, 170), (133, 150), (143, 158), (150, 143), (159, 157), (170, 152), (170, 171)], GOLD, .55, 3)
    boulder(a, (146, 184), 20, 17, ROCK, 133)
    a.plate([(130, 184), (147, 182), (149, 188), (133, 190)], DEEP, .1, 1)
    a.plate([(92, 206), (100, 196), (112, 199), (110, 209)], GOLD, .5, 3)
    a.alpha[a.py > FOOT + 2] = False
    a.outline()
    return a.image(2)


REST = dict(near=(2.05, 1.85), far=(1.12, 1.72), core=.4)
idle = [dict(REST, down=d, head=h, core=c, near=(2.05 + .02 * d, 1.85), far=(1.12 - .02 * d, 1.72)) for d, h, c in ((0, 0, .35), (1.2, .02, .5), (2.6, .04, .75), (1.4, .02, .5))]


def walking(i):
    t = i / 6 * math.tau
    s, c = math.sin(t), math.cos(t)
    return dict(REST, down=1 + 2.6 * abs(c), lean=-.07 + .03 * s, feet=((-36 + 16 * s, -10 * max(0, c)), (31 - 16 * s, -10 * max(0, -c))), near=(2.05 + .3 * s, 1.85 + .24 * s), far=(1.12 - .28 * s, 1.72 - .22 * s))


POSES = {
    'dung': [*((lord, (q,)) for q in idle), (lord, (dict(REST, down=22, lean=-.3, head=-.4, core=.05, near=(2.2, 1.7), far=(1.5, 1.7), feet=((-46, 0), (38, 0))),)), (rubble, ())],
    'di': [(lord, (walking(i),)) for i in range(6)],
    'dam': [(lord, (dict(REST, **q),)) for q in (
        dict(down=3, lean=.08, near=(1.2, 1.9), core=.5),
        dict(down=5, lean=.18, near=(.4, 2.2), core=.7, x=6),
        dict(down=6, lean=.24, near=(.1, 2.5), core=1, x=10),
        dict(down=8, lean=-.3, near=(2.95, 3.1), core=1.15, x=2, feet=((-56, 0), (42, 0))),
        dict(down=8, lean=-.28, near=(2.9, 3.02), core=.85, x=1, feet=((-54, 0), (41, 0))),
        dict(down=4, lean=-.12, near=(2.4, 2.4), core=.55, feet=((-44, 0), (36, 0))))],
    'dap-dat': [(lord, (dict(REST, **q),)) for q in (
        dict(down=4, near=(2.7, -2.7), far=(.5, -.6)),
        dict(down=0, lean=.08, near=(-2.4, -1.8), far=(-.65, -1.25), core=.75),
        dict(down=-4, lean=.14, near=(-2.05, -1.5), far=(-.95, -1.5), core=1.05),
        dict(down=18, lean=-.24, near=(2.35, 1.62), far=(1.35, 1.6), core=1.25, feet=((-54, 0), (46, 0))),
        dict(down=19, lean=-.25, near=(2.35, 1.6), far=(1.35, 1.6), core=.9, feet=((-54, 0), (46, 0))),
        dict(down=9, lean=-.1, near=(2.2, 1.8), far=(1.25, 1.7), core=.55, feet=((-46, 0), (38, 0))))],
    'nem': [(lord, (dict(REST, **q),)) for q in (
        dict(down=8, lean=-.12, near=(2.2, 1.7), far=(1.3, 1.6), core=.5),
        dict(down=3, lean=.06, near=(2.3, 2.6), far=(-.2, -.9), core=.75, stone=.8),
        dict(down=-1, lean=.16, near=(2.5, 2.9), far=(-.75, -1.3), core=1.05, stone=1.05),
        dict(down=8, lean=-.26, near=(1.5, 1.2), far=(2.7, 2.9), core=1.2, x=4, feet=((-54, 0), (42, 0))),
        dict(down=8, lean=-.24, near=(1.5, 1.25), far=(2.6, 2.8), core=.85, x=4, feet=((-54, 0), (42, 0))),
        dict(down=4, lean=-.1, near=(1.9, 1.7), far=(1.6, 2.0), core=.55, feet=((-44, 0), (36, 0))))]
}

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    frames = bake([job for jobs in POSES.values() for job in jobs])
    for i, name in enumerate(POSES):
        strip(frames[i * 6:i * 6 + 6]).save(OUT / f'thach-quan-{name}.webp', lossless=True, quality=90, method=6)
