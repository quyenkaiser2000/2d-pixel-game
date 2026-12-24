"""Khung xương người giáp ghép từ kiếm: Vạn Kiếm Khôi, Kiếm Nô và Thủ Mộ Tướng của Kiếm Trủng.
Vẽ lại tất cả bằng scripts/bake-sword-tomb.py. Khung 560x460, chân ở (280,420), quay sang trái."""
import math
from pixel_kit import Art, along, joint, ramp, turn

STEEL = ramp('1b2333 33435a 56708a 86a5b8 bcd6dd f1fbf6')
OLD = ramp('171a26 2b3040 454e61 687588 929ea9 c3cbc9')
IRON = ramp('12131f 20232f 333a4a 4b5566 6b7888 9aa7ad')
DARK = ramp('0d0e18 171a26 232836 323a4a 465162 5f6c7c')
GOLD = ramp('3a2417 6b4322 a26f30 d0a048 f0d17c fff3bf')
CLOTH = ramp('220d18 3f1522 662031 8c3140 b14d4e d27a63')
GRIP = ramp('1c1018 38202a 5a3438 7c4d45 9b6a55')
CORE = ramp('0f4a5c 1b8b98 45d3cf a6fbe9 f4fffa')
PAPER = ramp('6b5327 a78a45 dcc06c f6e6a4')
W, H, FOOT = 280, 230, 210
SCALE = .8
ORIGIN = (140 - 140 * SCALE + 3, 210 - 210 * SCALE)


BOSS = dict(swords=9, blade=84, wide=21, iron=IRON, dark=DARK, gold=GOLD, cloth=CLOTH, tag=True)


def golem(pose, kind=BOSS, scale=SCALE, size=(W, H), origin=ORIGIN, zoom=2):
    """pose: bộ góc và vị trí khớp. Góc 0 là sang phải, pi/2 là xuống. kind: màu giáp và số kiếm sau lưng."""
    IRON, DARK, GOLD, CLOTH = kind['iron'], kind['dark'], kind['gold'], kind['cloth']
    p = dict(x=0, down=0, lean=0, head=0, fan=1, halo=0, core=.5, feet=((-34, 0), (30, 0)),
             near=(2.2, 2.0), far=(2.2, 2.5), sword=2.75, claw=2.6, fall=0, spin=0, lift=0, reach=1)
    p.update(pose)
    a = Art(*size, scale, origin)
    base = 140 + p['x']
    hip = (base + 4, FOOT - 66 + p['down'] - p['lift'])
    lean = p['lean'] - math.pi / 2
    chest = along(hip, lean, 42)
    neck = along(hip, lean, 72)
    # Quạt kiếm sau lưng.
    back = along(hip, lean, 52)
    back = (back[0] + 12, back[1])
    count = kind['swords']
    order = sorted(range(count), key=lambda i: -abs(i - (count - 1) / 2))
    for i in order:
        spread = (i - (count - 1) / 2) / max(1, (count - 1) / 2)
        ang = lean + spread * (1.62 * p['fan'] + .12) + .1 + p['spin'] * (.06 if i % 2 else -.06)
        reach = 26 + 10 * p['halo'] + (0 if i % 2 else 5)
        root = along(back, ang, reach)
        size = 62 + 11 * (1 - abs(spread)) + (6 if i % 2 == 0 else 0)
        a.sword(root, ang, size, 9.5 if i % 2 == 0 else 8, OLD if i % 2 else STEEL, GOLD, GRIP, rust=.34 if i % 2 else .16, seed=i * 3 + 1, tone=-.1)
    shoulder_far = turn((25, -19), p['lean'], chest)
    shoulder = turn((-24, -17), p['lean'], chest)
    def pauldron(at, flip, first):
        for k in range(4):
            ang = p['lean'] - math.pi / 2 + flip * (.42 + k * .37)
            a.blade((at[0] - flip * 4, at[1] + 5), ang, 40 - k * 3, 12, OLD if k % 2 else STEEL, rust=.22, seed=first + k, tip=.4)

    # Tay xa: móng ghép từ lưỡi kiếm.
    pauldron(shoulder_far, 1, 90)
    elbow = along(shoulder_far, p['far'][0], 36)
    hand = along(elbow, p['far'][1], 33)
    a.limb(shoulder_far, elbow, 12, 9.5, DARK)
    a.limb(elbow, hand, 11, 8.5, IRON)
    for k, off in enumerate((-.52, -.18, .16, .5)):
        a.blade(along(hand, p['claw'] + off, 4), p['claw'] + off * 1.15, 30 - abs(k - 1.5) * 3, 7, OLD, rust=.2, seed=k + 20)
    a.ellipse(*hand, 10, 9.5, IRON)
    a.ellipse(*elbow, 9.5, 9.5, GOLD)
    a.ellipse(*shoulder_far, 14, 13, IRON)
    # Chân.
    for side, bend, colors, plate in ((1, 1, DARK, IRON), (0, 1, IRON, IRON)):
        fx, fy = p['feet'][side]
        foot = (base + fx, FOOT - 9 + fy)
        top = (hip[0] + (-13 if side == 0 else 14), hip[1] + 3)
        knee = joint(top, foot, 33, 34, bend)
        a.limb(top, knee, 14, 11.5, colors)
        a.limb(knee, foot, 12, 9, colors)
        shin = math.atan2(foot[1] - knee[1], foot[0] - knee[0])
        a.plate([turn(q, shin - math.pi / 2, knee) for q in [(-12, -9), (0, -14), (11, -8), (8, 22), (-1, 29), (-9, 22)]], plate, .55, 3.4, grain=.12, seed=side + 3)
        a.ellipse(*knee, 7.5, 7, GOLD)
        sole = [(foot[0] - 21, foot[1] + 9), (foot[0] - 19, foot[1] + 1), (foot[0] - 6, foot[1] - 7), (foot[0] + 9, foot[1] - 6), (foot[0] + 12, foot[1] + 9)]
        a.plate(sole, plate, .5, 3)
        a.blade((foot[0] - 14, foot[1] + 4), math.pi, 13, 7, STEEL, seed=side + 40)
    # Váy giáp: vải rách, phiến kiếm treo, lá bùa.
    sway = p['spin'] * 3
    a.plate([(hip[0] - 25, hip[1] - 6), (hip[0] + 27, hip[1] - 6), (hip[0] + 31 + sway, hip[1] + 34), (hip[0] + 21 + sway, hip[1] + 27),
             (hip[0] + 13 + sway, hip[1] + 41), (hip[0] + 3 + sway, hip[1] + 30), (hip[0] - 7 + sway, hip[1] + 44),
             (hip[0] - 16 + sway, hip[1] + 29), (hip[0] - 28 + sway, hip[1] + 37)], CLOTH, .45, 3, grain=.3, seed=9, slope=.25)
    for k, u in enumerate((-21, -7, 8, 21)):
        a.blade((hip[0] + u, hip[1] - 1), math.pi / 2 + .1 * (u / 21) - p['spin'] * .05, 29 - abs(k - 1.5) * 3, 9.5, OLD if k % 2 else IRON, rust=.35, seed=k + 60, tip=.32)
    # Thân.
    body = lambda *pts: [turn(q, p['lean'], hip) for q in pts]
    a.plate(body((-22, 2), (-29, -20), (-33, -48), (-20, -66), (2, -71), (25, -66), (35, -46), (29, -18), (22, 2)), IRON, .46, 6, grain=.16, seed=2, slope=.24)
    a.plate(body((-19, -4), (-24, -20), (-2, -15), (22, -20), (18, -4), (0, 3)), DARK, .5, 3)
    a.plate(body((-29, -47), (-20, -62), (-3, -58), (-5, -32), (-24, -27)), IRON, .6, 4, grain=.14, seed=5)
    a.plate(body((1, -58), (22, -62), (31, -45), (25, -27), (5, -32)), IRON, .46, 4, grain=.14, seed=6)
    a.plate(body((-25, 3), (-25, -5), (25, -5), (25, 3)), GOLD, .55, 2)
    a.ellipse(*body((-1, -1))[0], 6.5, 6.5, GOLD)
    # Tim kiếm phát sáng.
    heart = body((-2, -42))[0]
    a.ellipse(*heart, 12, 12.5, GOLD)
    a.ellipse(*heart, 8.6, 9.2, CORE, gain=.7 + p['core'], glow=True)
    a.blade(body((-2, -55))[0], p['lean'] + math.pi / 2, 27, 5, CORE, tone=.2, groove=False)
    for q in ([(-13, -39), (-21, -34), (-25, -38)], [(8, -38), (17, -33), (23, -36)], [(-6, -29), (-10, -22)]):
        a.stroke(body(*q), .8 + p['core'] * .5, CORE[3], glow=True)
    # Đầu.
    skull = along(neck, lean + p['head'] - .25, 9)
    look = p['lean'] * .6 + p['head']
    face = lambda *pts: [turn((q[0] * 1.24, q[1] * 1.24), look, skull) for q in pts]
    for k, (u, ang, size) in enumerate(((12, .95, 30), (-9, -.62, 27))):
        a.blade(face((u, -8))[0], look - math.pi / 2 + ang, size, 7.5, GOLD, seed=k + 75, tip=.5, groove=False)
    a.sword(face((7, -14))[0], look - math.pi / 2 + .5, 30, 7.5, STEEL, GOLD, GRIP, seed=70)
    a.plate(face((-15, 8), (-17, -4), (-11, -15), (2, -18), (13, -12), (15, 2), (10, 12), (-6, 14)), IRON, .55, 5, grain=.1, seed=11)
    a.plate(face((-19, 4), (-14, -3), (3, -3), (5, 6), (-6, 9)), DARK, .24, 2)
    a.plate(face((-20, -3), (-13, -11), (5, -10), (14, -4), (4, -4)), GOLD, .6, 2)
    a.ellipse(*face((-11, 2))[0], 5.2, 3, CORE, angle=look, gain=.6 + p['core'], glow=True)
    a.ellipse(*face((-1, 2.4))[0], 3.3, 2.4, CORE, angle=look, gain=.6 + p['core'], glow=True)
    a.plate(face((-14, 8), (-3, 9), (-4, 19), (-9, 23), (-13, 17)), STEEL, .55, 2)
    # Vai gần: từng lớp lưỡi kiếm.
    pauldron(shoulder, -1, 100)
    # Tay gần cầm cự kiếm.
    elbow = along(shoulder, p['near'][0], 36)
    hand = along(elbow, p['near'][1], 32)
    a.limb(shoulder, elbow, 13, 10, IRON)
    for k in range(2):
        a.blade(along(shoulder, p['near'][0], 6 + k * 11), p['near'][0] + 2.5, 15, 7, OLD, seed=k + 130)
    cap = p['near'][0] - math.pi / 2
    for k, wide in ((1, 13), (0, 16)):
        spot = along(shoulder, p['near'][0], 11 * k - 2)
        a.plate([turn(q, cap * .55 + p['lean'], spot) for q in [(-wide, 4), (-wide + 3, -8), (-3, -13), (wide - 4, -9), (wide, 3), (wide - 5, 11), (0, 8), (-wide + 5, 12)]], IRON, .55, 3.6, grain=.12, seed=30 + k)
    a.plate([turn(q, cap * .55 + p['lean'], along(shoulder, p['near'][0], -2)) for q in [(-7, 0), (0, -8), (7, 0), (0, 8)]], GOLD, .6, 2.4)
    grip = hand
    a.sword(along(grip, p['sword'], 9), p['sword'], kind['blade'] * p['reach'], kind['wide'], STEEL, GOLD, GRIP, rust=.12, seed=150, guard=.86, chip=.25)
    mid = [along(along(grip, p['sword'], 9), p['sword'], d) for d in (10, 54 * p['reach'])]
    a.stroke(mid, .9, CORE[2 if p['core'] < .7 else 3], glow=True)
    a.limb(elbow, hand, 12.5, 10, IRON)
    fore = p['near'][1]
    a.plate([turn(q, fore, elbow) for q in [(-2, -13), (18, -12), (27, -9), (27, 9), (16, 11), (-2, 11)]], IRON, .6, 3.4, grain=.12, seed=17)
    a.ellipse(*elbow, 9, 9, GOLD)
    a.ellipse(*hand, 10, 9.5, DARK)
    # Lá bùa phong ấn trên ngực.
    if kind['tag']:
        a.plate(body((14, -50), (22, -52), (25, -31), (17, -28)), PAPER, .75, 1.4)
        a.stroke(body((19, -46), (20, -36)), .7, (150, 32, 36))
    if p['fall']:
        cut = a.py > FOOT + 2
        a.alpha[cut] = False
    a.outline()
    return a.image(zoom)


def ruin(step):
    """Hai khung ngã: thân sụp, kiếm rơi quanh."""
    if step == 0:
        return golem(dict(down=26, lean=-.34, head=-.5, fan=.62, core=.05, feet=((-44, 0), (36, 0)), near=(1.9, 2.3), far=(1.3, 1.7), sword=2.95, claw=1.8))
    a = Art(W, H, SCALE, ORIGIN)
    for k, (x, y, ang, size, wide) in enumerate([(64, 196, 2.9, 40, 8), (214, 198, .25, 42, 8), (188, 178, -.9, 48, 9), (98, 176, -2.3, 46, 9), (232, 205, .05, 28, 7), (128, 160, -1.75, 52, 9), (160, 164, -1.3, 44, 8)]):
        a.sword((x, y), ang, size, wide, OLD if k % 2 else STEEL, GOLD, GRIP, rust=.4, seed=k + 200)
    a.plate([(92, 210), (86, 190), (104, 172), (138, 165), (172, 172), (192, 190), (190, 210)], IRON, .45, 5, grain=.2, seed=3)
    a.plate([(112, 208), (108, 190), (128, 178), (146, 184), (148, 208)], IRON, .58, 4, grain=.2, seed=5)
    a.ellipse(140, 192, 11, 11, GOLD)
    a.ellipse(140, 192, 7.5, 7.5, DARK)
    a.plate([(56, 210), (54, 194), (68, 186), (84, 190), (88, 204), (82, 210)], IRON, .55, 4, seed=8)
    a.plate([(54, 200), (66, 196), (80, 198), (74, 205), (60, 206)], DARK, .3, 2)
    a.sword((112, 206), math.pi - .06, 88, 19, STEEL, GOLD, GRIP, rust=.2, seed=150, chip=.25)
    a.plate([(176, 210), (182, 192), (204, 194), (212, 210)], CLOTH, .45, 3, grain=.3)
    a.alpha[a.py > FOOT + 2] = False
    a.outline()
    return a.image(2)


def blend(a, b, t):
    if isinstance(a, (tuple, list)):
        return tuple(blend(u, v, t) for u, v in zip(a, b))
    return a + (b - a) * t


REST = dict(near=(2.05, 2.35), far=(1.15, 2.2), sword=2.62, claw=2.35, core=.45)
idle = [dict(REST, down=d, head=h, halo=o, spin=s, core=c, near=(2.05 + .03 * d, 2.35 + .02 * d)) for d, h, o, s, c in
        ((0, 0, 0, 0, .4), (1, .02, .15, .4, .55), (2.4, .04, .3, .7, .75), (1.2, .02, .15, .3, .55))]


def walking(i):
    t = i / 6 * math.tau
    swing = math.sin(t)
    lift = lambda s: -max(0, s) * 9
    return dict(REST, down=1.5 + 1.8 * abs(math.cos(t)), lean=-.1, spin=swing, feet=((-32 + 17 * swing, lift(math.cos(t))), (30 - 17 * swing, lift(-math.cos(t)))),
                near=(2.05 + .16 * swing, 2.35 + .16 * swing), far=(1.2 - .24 * swing, 2.2 - .2 * swing), sword=2.62 + .06 * swing, halo=.1 + .1 * abs(swing))


POSES = {
    'dung': [*((golem, (q,)) for q in idle), (ruin, (0,)), (ruin, (1,))],
    'di': [(golem, (walking(i),)) for i in range(6)],
    # Chém ngang: vác kiếm ra sau rồi quật tới trước.
    'chem': [(golem, (dict(REST, **q),)) for q in (
        dict(down=3, lean=.1, near=(1.5, 1.0), sword=.2, core=.5, spin=.4),
        dict(down=5, lean=.2, near=(.6, -.5), sword=-.9, core=.65, x=5, spin=.9),
        dict(down=6, lean=.26, near=(-.35, -1.35), sword=-1.35, reach=.8, core=.9, x=8, halo=.3, spin=1.2),
        dict(down=9, lean=-.34, near=(2.55, 2.95), sword=3.12, core=1.1, x=7, feet=((-52, 0), (36, 0)), spin=-1.6),
        dict(down=10, lean=-.38, near=(2.35, 2.6), sword=2.72, core=.8, x=5, feet=((-52, 0), (36, 0)), spin=-1),
        dict(down=5, lean=-.16, near=(2.1, 2.4), sword=2.6, core=.55, x=2, feet=((-42, 0), (32, 0))))],
    # Giơ hai tay rồi cắm kiếm xuống đất.
    'dam-dat': [(golem, (dict(REST, **q),)) for q in (
        dict(down=3, lean=.05, near=(2.7, -2.4), far=(.4, -1.0), sword=2.2, claw=-1.2),
        dict(down=1, lean=.12, near=(-2.4, -1.75), far=(-.6, -1.35), sword=1.75, claw=-1.4, core=.75, halo=.3),
        dict(down=-2, lean=.16, near=(-2.0, -1.5), far=(-.9, -1.5), sword=1.62, claw=-1.5, core=1, halo=.55, spin=.6),
        dict(down=16, lean=-.26, near=(2.5, 1.5), far=(1.7, 1.9), sword=1.78, reach=.8, claw=1.9, core=1.2, fan=1.12, halo=.9, feet=((-50, 0), (40, 0)), fall=1),
        dict(down=18, lean=-.28, near=(2.5, 1.55), far=(1.75, 1.95), sword=1.8, claw=1.9, core=.9, fan=1.08, halo=.6, feet=((-50, 0), (40, 0)), fall=1),
        dict(down=8, lean=-.12, near=(2.3, 1.9), far=(1.4, 2.0), sword=2.2, claw=2.1, core=.6, halo=.2, feet=((-42, 0), (34, 0)), fall=1))],
    # Chỉ kiếm: phi kiếm bay ra.
    'chi': [(golem, (dict(REST, **q),)) for q in (
        dict(down=2, lean=.04, near=(2.0, 1.7), sword=1.9),
        dict(down=3, lean=.12, near=(1.6, .9), sword=.6, far=(2.3, 2.9), claw=3.0, core=.7, halo=.35),
        dict(down=4, lean=.17, near=(1.4, .5), sword=.1, far=(2.7, 3.15), claw=3.2, core=1, halo=.7, spin=.8),
        dict(down=6, lean=-.22, near=(2.95, 3.12), sword=3.14, far=(1.1, 1.7), claw=1.9, core=1.15, halo=1.25, fan=1.1, x=9, feet=((-46, 0), (35, 0))),
        dict(down=6, lean=-.2, near=(2.9, 3.05), sword=3.06, far=(1.1, 1.7), claw=1.9, core=.85, halo=.8, x=9, feet=((-46, 0), (35, 0))),
        dict(down=3, lean=-.08, near=(2.4, 2.6), sword=2.8, core=.6, halo=.3))],
    # Giơ kiếm lên trời gọi vạn kiếm.
    'gio': [(golem, (dict(REST, **q),)) for q in (
        dict(down=5, near=(2.2, 2.0), sword=2.1, far=(1.6, 1.9)),
        dict(down=3, lean=.03, near=(2.9, -2.7), sword=-2.2, far=(2.1, 2.7), core=.8, halo=.4, spin=.5),
        dict(down=0, lean=.06, near=(-2.45, -1.85), sword=-1.75, reach=.74, far=(2.5, 3.0), core=1, halo=.9, spin=.9),
        dict(down=-3, lean=.02, near=(-2.15, -1.62), sword=-1.57, reach=.74, far=(-.35, -.9), claw=-1.0, core=1.3, halo=1.6, fan=1.2, spin=1.4),
        dict(down=-2, lean=.02, near=(-2.15, -1.62), sword=-1.57, reach=.74, far=(-.3, -.85), claw=-.95, core=1, halo=1.3, fan=1.16, spin=.6),
        dict(down=3, near=(2.7, -2.9), sword=-2.7, far=(.6, 1.0), claw=1.3, core=.6, halo=.4))]
}
