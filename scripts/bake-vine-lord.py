"""Vẽ Thanh Đằng Yêu Tướng, boss bãi rễ Liên Vụ Đàm: python3 scripts/bake-vine-lord.py [thư mục xem thử]
Năm dải động tác, mỗi dải sáu khung 600x480, chân ở (300,440), quay sang trái."""
import math
import sys
from multiprocessing import Pool
from pathlib import Path

from PIL import Image
from pixel_kit import Art, along, joint, ramp, smooth_noise, strip, turn

OUT = Path(__file__).resolve().parents[1] / 'assets/story/thanh-dang'
VINE = ramp('0f241c 1a3d2d 2a5e3e 448650 72b064 b2db88')
DEEP = ramp('0c1a17 142c26 1f4436 2f6146 467f55')
BARK = ramp('22150f 3e291b 62442a 89673c b08d57 d6bc85')
DUSK = ramp('190f0c 2d1d15 48321f 674a2c 87663d')
GOLD = ramp('33200f 5f3d1a 946429 c4913f e9c670 fff0b5')
LOTUS = ramp('5a1f45 90386a c85f90 ef97b5 ffcfd8 fff3ee')
EYE = ramp('7a1d12 d04a18 ff9a35 ffe08a fffbe0')
RED = ramp('3f0d14 71191f a8342c d8644a f6a57f')
W, H, FOOT = 300, 240, 220
SCALE = .9
ORIGIN = (150 - 150 * SCALE, 220 - 220 * SCALE)


def curve(points, n=9):
    """Đường cong Catmull-Rom đi qua các điểm."""
    pts = [points[0], *points, points[-1]]
    out = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1:i + 3]
        for k in range(n):
            t = k / n
            out.append(tuple(.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t
                                   + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t ** 3) for j in (0, 1)))
    return [*out, points[-1]]


def leaf(a, at, angle, size, colors=VINE):
    a.plate([turn(q, angle, at) for q in [(0, 0), (size * .38, -size * .3), (size, 0), (size * .42, size * .28)]], colors, .62, size * .16)
    a.stroke([turn(q, angle, at) for q in [(size * .1, 0), (size * .85, 0)]], .35, tuple(colors[1]))


def vine(a, points, ra, rb, colors, twist=0, leaves=0, thorns=0, seed=0, n=9):
    """Dây leo thon dần. twist: quấn thêm một sợi mảnh quanh thân dây."""
    line = curve(points, n)
    total = len(line) - 1
    radius = lambda i: ra + (rb - ra) * i / total
    for i in range(total):
        a.limb(line[i], line[i + 1], radius(i), radius(i + 1), colors, edge=i == 0)
    heading = lambda i: math.atan2(line[min(i + 1, total)][1] - line[max(0, i - 1)][1], line[min(i + 1, total)][0] - line[max(0, i - 1)][0])
    if twist:
        wrap = [turn((0, math.sin(i * twist + seed) * radius(i) * .8), heading(i), line[i]) for i in range(total + 1)]
        for i in range(total):
            if math.cos(i * twist + seed) > -.25:
                a.limb(wrap[i], wrap[i + 1], radius(i) * .38, radius(i + 1) * .38, VINE if colors is not VINE else DEEP, edge=False)
    for k in range(thorns):
        i = int((k + .7) / thorns * total)
        side = 1 if k % 2 else -1
        root = turn((0, side * radius(i) * .8), heading(i), line[i])
        a.plate([turn(q, heading(i) + side * 1.15, root) for q in [(-1, -2.2), (radius(i) * .5 + 4.5, 0), (-1, 2.2)]], BARK, .72, 1)
    for k in range(leaves):
        i = int((k + .5) / leaves * total)
        side = 1 if (k + seed) % 2 else -1
        root = turn((0, side * radius(i) * .7), heading(i), line[i])
        leaf(a, root, heading(i) + side * (.8 + .3 * math.sin(seed + k)), 8 + radius(i) * .75)
    return line


def lotus(a, at, size, bloom, lean=0):
    """Hoa sen trước ngực, cũng là nơi giữ yêu lực. bloom 0-1: khép tới nở."""
    x, y = at
    for ring, (count, reach, tone) in enumerate(((7, 1.0, .5), (5, .72, .66))):
        for i in range(count):
            t = (i - (count - 1) / 2) / count * (1.5 + 1.5 * bloom) * 1.25 - math.pi / 2 + lean
            tip = along((x, y + size * .34), t, size * reach * (.82 + .3 * bloom))
            mid = along((x, y + size * .34), t, size * reach * .5)
            wide = size * (.2 + .05 * bloom)
            nx, ny = -math.sin(t) * wide, math.cos(t) * wide
            a.plate([(x, y + size * .4), (mid[0] - nx, mid[1] - ny), tip, (mid[0] + nx, mid[1] + ny)], LOTUS, tone, size * .13)
    a.ellipse(x, y + size * .1, size * .2 + .8, size * .16 + .8, EYE, gain=1.2, glow=True)


def lord(pose):
    p = dict(x=0, down=0, lean=0, head=0, glow=.5, bloom=.35, sway=0, claw=(2.2, 1.9), arm=(2.35, 1.75), whip=None, heap=0, wave=0, plunge=False)
    p.update(pose)
    a = Art(W, H, SCALE, ORIGIN)
    base = 152 + p['x']
    hip = (base, FOOT - 62 + p['down'])
    body = lambda *pts: [turn(q, p['lean'], hip) for q in pts]
    at = lambda u, v: body((u, v))[0]
    w = p['wave']

    # Cờ tướng sau lưng, vải là lá sen già.
    for k, (u, ang, size) in enumerate(((22, -1.02, 62), (12, -1.38, 74), (30, -.68, 50))):
        foot = at(u, -58)
        ang += p['lean'] + math.sin(w + k) * .03
        tip = along(foot, ang, size)
        a.limb(foot, tip, 2, 1.6, BARK)
        cloth = []
        for i in range(7):
            t = i / 6
            root = along(foot, ang, size * (.94 - .5 * t))
            cloth.append(root)
        flow = [along(q, ang + 1.35 + .1 * math.sin(w * 2 + i), (24 - 9 * abs(i / 6 - .3)) * (1 + .1 * math.sin(w * 1.7 + i * 1.3 + k))) for i, q in enumerate(cloth)]
        jag = [(q if i % 2 else along(q, ang + 1.35, -5)) for i, q in enumerate(flow)]
        colors = VINE if k != 1 else DEEP
        a.plate([*cloth, *reversed(jag)], colors, .52, 3, grain=.2, seed=k + 3)
        for t in (.88, .7, .52):
            a.stroke([along(foot, ang, size * t), along(along(foot, ang, size * t), ang + 1.35, 13)], .5, tuple(colors[0 if t != .7 else 4]))
        a.plate([turn(q, ang, tip) for q in [(-2, -3), (9, 0), (-2, 3)]], GOLD, .7, 1.4)

    # Rễ phía sau của phần thân dưới.
    heap = p['heap']
    spread = 1 + heap * .3
    for k, (dx, lift, r) in enumerate(((-44, 16, 9), (-20, 20, 10), (24, 20, 10), (52, 16, 9))):
        sway = math.sin(w + k * 1.7) * 2.4
        end = (base + dx * spread + sway, FOOT - 3)
        vine(a, [(hip[0] + dx * .22, hip[1] - 6), (hip[0] + dx * .8, hip[1] + 14 + heap * 10), (end[0] + (4 if dx > 0 else -4), end[1] - lift), end], r, 4.5, DUSK, seed=k)

    # Tay xa: vuốt rễ để đâm xuống nước.
    def claw(root, angles, front):
        elbow = along(root, angles[0], 34)
        hand = along(elbow, angles[1], 34)
        vine(a, [root, along(root, angles[0] - .12, 18), elbow, along(elbow, angles[1] + .1, 17), hand], 9.5, 6.5, DEEP if not front else VINE, twist=.9, seed=4)
        a.plate([turn(q, angles[1], elbow) for q in [(2, -9), (24, -8), (27, 0), (24, 8), (2, 9), (-3, 0)]], BARK if front else DUSK, .5, 3, grain=.2, seed=9)
        a.plate([turn(q, angles[1], elbow) for q in [(20, -8.5), (25, -8), (25, 8), (20, 8.5)]], GOLD, .6, 1.5)
        for k in range(4):
            spread = -.75 + k * .5
            tip = along(hand, angles[1] + spread, 20 - abs(k - 1.5) * 2)
            bend = along(hand, angles[1] + spread * 1.5, 10)
            vine(a, [hand, bend, tip], 4.2, 1, BARK if front else DUSK, seed=k, n=5)
        return hand

    if not p['plunge']:
        claw(at(26, -62), p['claw'], False)

    # Thân dây bện.
    for k in range(5):
        u = -18 + k * 9
        vine(a, [at(u * 1.05, 6), at(u * .82 + 3 * math.sin(k * 2.1), -18), at(u * 1.25, -44), at(u * 1.5, -66)], 8.5, 9.5, DEEP if k % 2 else VINE, twist=.75, seed=k * 1.3)
    # Giáp ngực bằng vỏ cây, xếp vảy.
    a.plate(body((-31, -72), (-34, -50), (-24, -26), (-8, -17), (8, -18), (24, -28), (32, -50), (30, -72), (12, -80), (-12, -80)), BARK, .5, 5, grain=.26, seed=21, slope=.2)
    for row in range(3):
        y = -40 + row * 10
        half = 23 - row * 5
        n = 5 - row
        for i in range(n):
            x = -half + (2 * half) * (i + .5) / n
            s = half / n * 1.12
            a.plate(body((x - s, y - 5), (x + s, y - 5), (x + s * .9, y + 4), (x, y + 8), (x - s * .9, y + 4)), DUSK if (i + row) % 2 else BARK, .56, 1.8, grain=.16, seed=i + row * 7)
    a.plate(body((-33, -74), (-28, -79), (-3, -62), (0, -56), (-4, -53), (-31, -68)), GOLD, .55, 1.8)
    a.plate(body((32, -74), (27, -79), (3, -62), (0, -56), (4, -53), (30, -68)), GOLD, .5, 1.8)
    # Dải dây quàng từ vai xuống hông.
    vine(a, [at(27, -76), at(12, -52), at(-6, -36), at(-24, -24)], 5, 4.4, VINE, twist=.8, leaves=5, seed=3)
    vine(a, [at(-29, -58), at(-12, -47), at(10, -38), at(26, -30)], 3.4, 2.8, DEEP, twist=.9, leaves=3, seed=6)
    lotus(a, at(-3, -53), 20, p['bloom'], p['lean'])
    # Đai và váy giáp.
    a.plate(body((-25, -21), (-26, -10), (0, -5), (25, -10), (24, -21), (0, -15)), GOLD, .5, 2.2)
    a.plate(body((-7, -20), (0, -23), (7, -20), (7, -7), (0, -2), (-7, -7)), GOLD, .68, 2)
    a.ellipse(*at(0, -13), 4, 4, LOTUS, gain=.9)
    for k, (u, ln, tilt) in enumerate(((-21, 30, .22), (-7, 36, .06), (8, 36, -.08), (21, 30, -.24))):
        top = at(u, -8)
        ang = math.pi / 2 + tilt + p['lean'] * .4 + math.sin(w + k) * .03
        wide = 7.6
        a.plate([turn(q, ang, top) for q in [(0, -wide), (ln * .72, -wide * 1.05), (ln, 0), (ln * .72, wide * 1.05), (0, wide)]], BARK if k % 2 else DUSK, .54, 2.2, grain=.22, seed=k + 40)
        a.stroke([turn(q, ang, top) for q in [(4, 0), (ln * .84, 0)]], .55, tuple(GOLD[3]))

    # Rễ phía trước, chỗ chạm nước.
    for k, (dx, bend, r) in enumerate(((-66, -14, 9.5), (-31, -9, 11.5), (4, 7, 12), (38, 12, 11), (70, 16, 9))):
        sway = math.sin(w * 1.1 + k * 2.1) * 3
        end = (base + dx * spread + sway, FOOT - 1 + (k % 2))
        vine(a, [(hip[0] + dx * .3, hip[1] + 6), (hip[0] + dx * .74 + bend * .4, hip[1] + 21 + heap * 12), (end[0] - bend * .5, FOOT - 15), end], r, 4, BARK if k % 2 else VINE, twist=.7 if k % 2 == 0 else 0, thorns=3, leaves=1 if k % 2 == 0 else 0, seed=k * 1.9)

    # Đầu: mặt nạ gỗ, sừng cành và ngù đỏ.
    neck = at(-3, -76)
    look = p['lean'] * .55 + p['head']
    skull = along(neck, -math.pi / 2 + look - .22, 19)
    vine(a, [at(0, -70), neck, skull], 9, 8, DEEP, n=5)
    face = lambda *pts: [turn(q, look, skull) for q in pts]
    # Ngù bay ra sau.
    plume = [face((4, -20))[0], face((16, -31))[0], face((32, -26 + 3 * math.sin(w)))[0], face((44, -10 + 5 * math.sin(w + .8)))[0]]
    vine(a, plume, 5.5, 1.4, RED, n=7)
    vine(a, [plume[0], face((13, -25))[0], face((27, -17 + 3 * math.sin(w + .5)))[0], face((35, -2 + 4 * math.sin(w + 1.4)))[0]], 4.4, 1.2, RED, n=7)
    for side, colors in ((1, DUSK), (-1, BARK)):
        r0 = face((7 * side + 2, -13))[0]
        tip = [r0, face((12 * side + 3, -26))[0], face((21 * side + 3, -35))[0], face((19 * side + 4, -50))[0]]
        vine(a, tip, 4.4, 1.1, colors, seed=side + 2, n=7)
        vine(a, [face((17 * side + 3, -33))[0], face((27 * side + 3, -38))[0], face((33 * side + 3, -47))[0]], 2.6, .9, colors, n=5)
    a.plate(face((-17, 8), (-19, -4), (-14, -16), (0, -21), (14, -16), (18, -3), (14, 11), (4, 18), (-9, 18)), BARK, .5, 4.5, grain=.24, seed=61)
    a.plate(face((-20, 1), (-15, -5), (-1, -3), (5, 2), (-1, 7), (-15, 6)), DUSK, .06, 1.4)
    glow = p['glow']
    eye = EYE if glow > .05 else EYE[:2]
    a.ellipse(*face((-12, .6))[0], 3.8, 2.3 + glow * .5, eye, angle=look + .22, gain=.6 + glow, glow=True)
    a.ellipse(*face((-.8, 1))[0], 3.3, 2 + glow * .5, eye, angle=look - .16, gain=.6 + glow, glow=True)
    a.plate(face((-14, 11), (-9, 9), (-1, 10), (4, 13), (-1, 21), (-9, 22)), DUSK, .3, 2)
    for x in (-10, -5, 0):
        a.plate(face((x - 1.6, 10.4), (x + 1.6, 10.4), (x, 16)), GOLD, .85, .6)
    a.plate(face((-21, -3), (-16, -15), (1, -22), (17, -15), (20, -2), (12, -8), (0, -11), (-13, -7)), GOLD, .55, 2.4)
    a.plate(face((-6, -13), (0, -28), (5, -13), (0, -8)), GOLD, .72, 1.8)
    a.ellipse(*face((-.4, -15))[0], 2.6, 3.2, LOTUS, gain=1)

    # Tay gần: tay roi.
    root = at(-27, -64)
    elbow = along(root, p['arm'][0], 33)
    hand = along(elbow, p['arm'][1], 32)
    vine(a, [root, along(root, p['arm'][0] - .12, 17), elbow, along(elbow, p['arm'][1] + .1, 16), hand], 10.5, 7.5, VINE, twist=.9, seed=2)
    a.plate([turn(q, p['arm'][1], elbow) for q in [(1, -9.5), (23, -8.5), (27, 0), (23, 8.5), (1, 9.5), (-4, 0)]], BARK, .55, 3, grain=.2, seed=19)
    a.plate([turn(q, p['arm'][1], elbow) for q in [(19, -9), (24, -8.4), (24, 8.4), (19, 9)]], GOLD, .6, 1.5)
    if p['whip']:
        line = [hand, *[(hand[0] + u, hand[1] + v) for u, v in p['whip']]]
        vine(a, line, 7, 2, VINE, twist=.8, leaves=max(3, len(line)), thorns=2 + len(line) * 2, seed=5, n=8)
    a.ellipse(*hand, 8.4, 7.6, BARK)
    for k in range(3):
        a.ellipse(*turn((3, -4.6 + k * 4.6), p['arm'][1], hand), 4, 2.6, BARK, angle=p['arm'][1], gain=1.1)
    if p['plunge']:
        claw(at(18, -62), p['claw'], True)
    # Giáp vai xếp lớp như cánh sen úp.
    for (u, v, sign) in ((29, -68, 1), (-30, -69, -1)):
        s = at(u, v)
        for k, size in enumerate((21, 16, 11)):
            colors = (DUSK if sign > 0 else BARK) if k != 1 else (DEEP if sign > 0 else VINE)
            ang = p['lean'] + sign * .22
            a.plate([turn(q, ang, (s[0], s[1] - k * 4.4)) for q in [(-size, 3), (-size * .72, -size * .5), (0, -size * .82), (size * .72, -size * .5), (size, 3), (size * .5, 9 - k * 2), (0, 12 - k * 2), (-size * .5, 9 - k * 2)]], colors, .55, 3, grain=.2, seed=k + 70 + u)
        a.ellipse(s[0], s[1] - 11, 4.2, 3.6, GOLD, gain=1)
        for k, (u2, v2, t) in enumerate(((-15, 4, 2.4), (-5, 9, 1.9), (6, 9, 1.3), (15, 4, .8))):
            leaf(a, turn((u2, v2), p['lean'], s), t + p['lean'], 13, VINE if sign < 0 else DEEP)
    a.alpha[a.py > FOOT + 2] = False
    a.outline()
    return a.image(2)


REST = dict(arm=(2.15, 1.72), claw=(1.02, 1.5), whip=[(-5, 13), (-15, 27), (-31, 36), (-48, 33), (-60, 38)])


def still(i):
    s = math.sin(i / 6 * math.tau)
    c = math.cos(i / 6 * math.tau)
    return dict(REST, down=1.6 * s, wave=i / 6 * math.tau, lean=.012 * s, head=.03 * c, bloom=.35 + .08 * s, glow=.45 + .12 * c,
                arm=(2.15 + .04 * s, 1.72 + .05 * c), claw=(1.02 - .05 * s, 1.5 + .06 * c),
                whip=[(-5 + s, 13), (-15 + 2 * c, 27), (-31, 36 + 1.5 * s), (-48, 33 + 2 * c), (-60, 38 - 2 * s)])


def move(i):
    t = i / 6 * math.tau
    s, c = math.sin(t), math.cos(t)
    return dict(REST, down=2.4 * abs(s), wave=t * 1 + .4, lean=-.1 + .03 * s, head=.05 * c, glow=.55, x=2 * c,
                arm=(2.32 + .16 * s, 1.92 + .12 * s), claw=(1.0 - .16 * s, 1.55 - .1 * c),
                whip=[(-2 + 4 * s, 13), (6 + 6 * s, 25), (22 + 5 * s, 31), (39 + 4 * s, 28), (54, 32 + 3 * c)])


def snare(i):
    # Giơ vuốt rễ lên cao rồi cắm xuống nước.
    lift = [(-.35, -.9), (-.95, -1.35), (-1.2, -1.55), (-1.1, -1.4), (2.98, 2.2), (2.86, 2.06)][i]
    return dict(REST, claw=lift, lean=[.02, .07, .1, .09, -.16, -.14][i], head=[0, -.05, -.1, -.08, .1, .08][i], down=[0, -2, -4, -3, 7, 6][i],
                glow=[.6, .8, 1, 1, 1, .8][i], bloom=[.4, .6, .85, 1, .9, .6][i], wave=i * .5,
                arm=(2.3 + .05 * i, 1.8) if i < 4 else (.95, 1.25), whip=REST['whip'] if i < 4 else [(9, 9), (22, 17), (38, 18), (52, 22)], x=[0, 1, 2, 2, -3, -3][i], plunge=i > 3)


def sweep(i):
    # Dây co tròn ra sau lưng, rồi quật duỗi thẳng về trước.
    if i < 4:
        k = [.35, .7, 1, 1][i]
        shake = [0, 0, 0, 1.6][i]
        return dict(REST, lean=.05 + .12 * k, head=-.05 * k, down=1 + 2 * k, glow=.6 + .4 * k, bloom=.4 + .3 * k, wave=i * .5,
                    arm=(2.1 - 1.5 * k, 1.7 - 2.1 * k), claw=(1.05 + .25 * k, 1.6 + .3 * k),
                    whip=[(8 + 6 * k, -8 - shake), (24 + 6 * k, -4), (30 + 4 * k, 14), (18, 25), (4, 19), (3, 6), (15, 1 + shake), (22, 10)], x=3 * k)
    if i == 4:
        return dict(REST, lean=-.2, head=.08, down=5, glow=1, bloom=.8, wave=2.4, arm=(2.75, 2.95), claw=(.7, 1.0),
                    whip=[(-18, 4), (-38, 3), (-58, 8), (-76, 6)], x=-4)
    return dict(REST, lean=-.14, head=.05, down=4, glow=.8, bloom=.6, wave=2.8, arm=(2.55, 2.4), claw=(.85, 1.2),
                whip=[(-14, 12), (-32, 22), (-52, 26), (-68, 20), (-80, 24)], x=-3)


def fall(i):
    k = [.1, .3, .55, .8, .95, 1][i]
    return dict(REST, lean=.08 - .5 * k, head=.35 * k, down=4 + 38 * k, heap=k, glow=max(0, .7 - k * .9), bloom=max(0, .5 - k * .6), wave=i * .6,
                arm=(2.2 + .25 * k, 1.7 + .1 * k), claw=(1.05 - .3 * k, 1.5 + .2 * k), x=-6 * k,
                whip=[(-8, 10 * (1 - k) + 2), (-20, 18 * (1 - k) + 3), (-34, 22 * (1 - k) + 1), (-46, 20 * (1 - k) + 3)])


STRIPS = {'dung':still, 'di':move, 'troi':snare, 'quat':sweep, 'nga':fall}


def frame(job):
    name, i = job
    return name, i, lord(STRIPS[name](i))


def main():
    # Xem thử chỉ vẽ ba khung mỗi dải cho nhanh.
    look = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    picked = (0, 2, 4) if look else range(6)
    jobs = [(name, i) for name in STRIPS for i in picked]
    with Pool(4) as pool:
        done = {(name, i):image for name, i, image in pool.map(frame, jobs)}
    if look:
        rows = [strip([done[name, i] for i in picked]) for name in STRIPS]
        sheet = Image.new('RGBA', (rows[0].width, sum(row.height for row in rows)), (44, 98, 100, 255))
        y = 0
        for row in rows:
            sheet.alpha_composite(row, (0, y))
            y += row.height
        sheet.convert('RGB').save(look / 'thanh-dang.png')
        return
    OUT.mkdir(parents=True, exist_ok=True)
    for name in STRIPS:
        strip([done[name, i] for i in range(6)]).save(OUT / f'{name}.webp', lossless=True, method=6)


if __name__ == '__main__':
    main()
