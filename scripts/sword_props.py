"""Cảnh vật Kiếm Trủng: kiếm cắm đất, cự kiếm, gò kiếm, bia mộ, đèn hồn, cổng, lò đúc và lăng.
scripts/bake-sword-tomb.py gọi tệp này. Chân mỗi vật ở giữa cạnh dưới."""
import math

import numpy as np
from pixel_kit import Art, along, ramp, smooth_noise, turn
from sword_golem import CLOTH, CORE, GOLD, GRIP, OLD, PAPER, STEEL

UP = -math.pi / 2
SOIL = ramp('15151f 20212c 2d303b 3b3f49 4c5057 62645f')
STONE = ramp('1b1d29 2b2f3d 3f4555 59616f 7a838c a5adae')
MOSS = ramp('20301f 33492c 516b3b 7b8f50')
RUST = ramp('1c1217 38211f 5c3529 844f33 a9713f c99a5c')
WOOD = ramp('1b1219 33202a 54333a 7a4c46 a0705a')
JADE = ramp('10322f 1b5650 2f8576 62b89d b0ead0')
GHOST = ramp('0d3a4d 13707f 27b0b3 73e6d6 d3fff0')
BLACK = ramp('0d0e18 171a26 232836 323a4a 465162 5f6c7c')
STEELS = [STEEL, OLD, OLD, RUST, STEEL, BLACK]
TRIMS = [GOLD, RUST, STONE, GOLD, JADE, STONE]


def pile(a, x, y, rx, ry, seed=0):
    """Ụ đất dưới chân kiếm."""
    a.ellipse(x, y, rx, ry, SOIL, rough=.6, seed=seed, gain=.7, edge=False)
    a.alpha[a.y > y + ry * .35] = False


def planted(a, x, y, ang, length, width, style, seed, rust=.4, extra=None, mound=True):
    """Kiếm cắm ngược: lưỡi chìm trong đất, chuôi hướng lên theo góc ang."""
    steel, trim = STEELS[style % 6], TRIMS[style % 6]
    if mound:
        pile(a, x, y + 1, width * 1.5 + 3, width * .5 + 2, seed)
    a.blade((x, y), ang, length, width, steel, rust=rust, seed=seed, tip=.001, chip=.22, groove=width >= 6)
    top = along((x, y), ang, length)
    w = width
    shapes = [
        [(0, -w * 1.05), (w * .42, -w * 1.15), (w * .5, 0), (w * .42, w * 1.15), (0, w * 1.05), (-w * .16, 0)],
        [(-w * .2, -w * .8), (w * .5, -w * .8), (w * .5, w * .8), (-w * .2, w * .8)],
        [(-w * .5, -w * 1.1), (w * .1, -w * .5), (w * .6, 0), (w * .1, w * .5), (-w * .5, w * 1.1), (0, 0)],
        [(w * .5, -w * 1.15), (0, -w * .6), (-w * .25, 0), (0, w * .6), (w * .5, w * 1.15), (w * .45, 0)],
    ]
    grip = along(top, ang, w * 2.1)
    a.limb(along(top, ang, w * .3), grip, w * .24 + .4, w * .22 + .4, GRIP)
    a.plate([turn(q, ang, top) for q in shapes[style % 4]], trim, .58, max(1.2, w * .16))
    a.ellipse(*grip, w * .36 + .5, w * .36 + .5, trim)
    if extra == 'tag':
        q = along(top, ang + math.pi, w * .2)
        a.plate([(q[0] - w * .45, q[1]), (q[0] + w * .4, q[1]), (q[0] + w * .5, q[1] + w * 2.1), (q[0] - w * .3, q[1] + w * 2.2)], PAPER, .72, 1)
        a.stroke([(q[0], q[1] + w * .5), (q[0] + w * .06, q[1] + w * 1.5)], .6, (150, 34, 36))
    if extra == 'cloth':
        q = along(top, ang, w * .8)
        a.plate([(q[0], q[1] - w * .4), (q[0] + w * 1.6, q[1] + w * .3), (q[0] + w * 2.1, q[1] + w * 2.2), (q[0] + w * 1.4, q[1] + w * 1.7), (q[0] + w * .8, q[1] + w * 2.5), (q[0] - w * .1, q[1] + w * .7)], CLOTH, .5, 1.4, grain=.3, seed=seed)


def finish(a):
    a.outline()
    return a.image(1)


def small(i):
    a = Art(110, 120)
    length, width = 30 + (i * 7) % 26, 5 + (i * 5) % 4 * .9
    planted(a, 55, 108, UP + ((i * 37) % 15 - 7) * .058, length, width, i, i + 3, .25 + .1 * (i % 4), {3: 'tag', 7: 'cloth', 10: 'tag', 14: 'cloth'}.get(i))
    if i % 5 == 4:
        planted(a, 70, 112, UP + .4, length * .7, width * .85, i + 2, i + 40)
    return finish(a)


def great(i):
    a = Art(200, 320)
    length, width = 172 + (i * 23) % 44, 27 + (i * 5) % 9
    planted(a, 100, 296, UP + (-.09, .12, -.16, .06, .2, -.05)[i], length, width, (0, 4, 1, 3, 2, 5)[i], i + 60, .3, (None, 'cloth', 'tag', None, 'cloth', 'tag')[i])
    for k in range(5):
        a.plate([(66 + k * 16, 304), (68 + k * 16, 290 - (k * 7) % 9), (78 + k * 16, 287 - (k * 5) % 8), (86 + k * 16, 304)], STONE, .42, 3, grain=.2, seed=k + i)
    # Rêu bám gốc và phù văn trên lưỡi.
    moss = a.alpha & (a.y > 262 + 20 * smooth_noise(a.x / 5, a.y * 0, i)) & (smooth_noise(a.x / 4, a.y / 4, i + 9) > .52)
    a.rgb[moss] = MOSS[np.where(a.x < 98, 2, 1)][moss]
    if i in (0, 4):
        ang = UP + (-.09, .12, -.16, .06, .2, -.05)[i]
        for k in range(4):
            at = along((100, 296), ang, 58 + k * 26)
            a.stroke([(at[0] - 4, at[1] - 5), (at[0] + 3, at[1] - 1), (at[0] - 3, at[1] + 4), (at[0] + 4, at[1] + 7)], .9, GHOST[3], glow=True)
    return finish(a)


def cairn(i):
    a = Art(200, 170)
    rng = np.random.default_rng(300 + i)
    for ring, (count, base, spread, size) in enumerate(((6, 134, 46, 62), (7, 144, 58, 50), (6, 152, 66, 40))):
        for k in range(count):
            u = (k + .5) / count * 2 - 1 + float(rng.uniform(-.08, .08))
            planted(a, 100 + u * spread, base - (1 - u * u) * 16, UP + u * .62 + float(rng.uniform(-.14, .14)), size + float(rng.uniform(-8, 8)), 7 + float(rng.uniform(0, 2.6)),
                    int(rng.integers(0, 6)), ring * 10 + k, .4, 'tag' if (ring, k) == (1, 2 + i % 3) else None, False)
        a.ellipse(100, base + 8, spread + 14, 15 + ring * 2, SOIL, rough=.7, seed=ring + i, gain=.75)
    a.alpha[a.y > 160] = False
    return finish(a)


def stele(i):
    a = Art(110, 130)
    lean = (-.05, .07, 0, -.1, .03)[i]
    T = lambda *pts: [turn(q, lean, (55, 118)) for q in pts]
    a.plate(T((-27, 2), (-26, -9), (26, -9), (27, 2)), STONE, .46, 3, grain=.2, seed=i)
    h = 58 + (i * 9) % 16
    top = [[(-18, -h + 9), (-10, -h), (10, -h), (18, -h + 9)], [(-18, -h), (0, -h - 9), (18, -h)], [(-17, -h + 12), (-6, -h + 4), (4, -h + 15), (18, -h + 24)]][i % 3]
    a.plate(T((-18, -8), *top, (18, -8)), STONE, .5, 4, grain=.26, seed=i + 5, slope=.16)
    a.plate(T((-12, -13), (-12, -h + 15 + 9 * (i % 3 == 2)), (12, -h + 15 + 13 * (i % 3 == 2)), (12, -13)), STONE, .3, 2, lift=-.3, grain=.12, seed=i)
    # Hình kiếm khắc chìm.
    a.blade(T((0, -h + 30))[0], lean - UP, h - 46, 5, GHOST if i in (1, 4) else BLACK, tip=.4, groove=False)
    a.stroke(T((-6, -h + 29), (6, -h + 29)), 1.1, tuple(int(v) for v in (GHOST[2] if i in (1, 4) else BLACK[1])))
    a.stroke(T((0, -h + 28), (0, -h + 22)), 1, tuple(int(v) for v in (GHOST[1] if i in (1, 4) else BLACK[1])))
    if i in (0, 3):
        q = T((6, -h + 18))[0]
        a.plate([(q[0], q[1]), (q[0] + 9, q[1] + 1), (q[0] + 8, q[1] + 23), (q[0] - 1, q[1] + 21)], PAPER, .72, 1)
        a.stroke([(q[0] + 4, q[1] + 5), (q[0] + 4, q[1] + 16)], .6, (150, 34, 36))
    moss = a.alpha & (a.y > 96) & (smooth_noise(a.x / 4, a.y / 4, i + 19) > .56)
    a.rgb[moss] = MOSS[np.where(a.x < 52, 2, 1)][moss]
    if i % 2:
        planted(a, 86, 119, UP + .22, 36, 6, i, i + 80)
    pile(a, 55, 121, 32, 5, i)
    return finish(a)


def lamp(_):
    a = Art(60, 100)
    a.plate([(18, 94), (20, 87), (40, 87), (42, 94)], STONE, .5, 2.4, grain=.2)
    a.blade((30, 88), UP, 38, 9, OLD, rust=.3, seed=6, tip=.001)
    a.plate([(18, 51), (24, 46), (36, 46), (42, 51), (36, 54), (24, 54)], GOLD, .56, 2)
    a.plate([(21, 47), (20, 31), (40, 31), (39, 47)], BLACK, .4, 2)
    a.ellipse(30, 39, 6.4, 7.4, CORE, glow=True)
    for x in (21, 30, 39):
        a.stroke([(x, 32), (x, 46)], .8, tuple(int(v) for v in BLACK[1]))
    a.plate([(14, 32), (21, 24), (30, 17), (39, 24), (46, 32), (38, 30), (22, 30)], GOLD, .5, 2.4)
    a.ellipse(30, 15, 2.8, 3.4, GOLD)
    return finish(a)


def gate(_):
    """Hai cự kiếm bắt chéo trên hai trụ đá, giữa treo biển."""
    a = Art(440, 330)
    for s in (-1, 1):
        x = 220 + s * 150
        planted(a, x + s * 20, 292, UP + s * .1, 128, 17, 3, 7 + s, .4, 'cloth' if s < 0 else 'tag')
        a.plate([(x - 27, 312), (x - 25, 176), (x - 17, 166), (x + 17, 166), (x + 25, 176), (x + 27, 312)], STONE, .47, 5, grain=.24, seed=s + 4, slope=.1)
        for y in (196, 236, 276):
            a.stroke([(x - 24, y), (x + 24, y + 2)], 1, tuple(int(v) for v in STONE[1]))
        a.blade((x, 190), -UP, 92, 12, GHOST, tip=.3, tone=-.1, groove=False)
        a.plate([(x - 13, 188), (x + 13, 188), (x + 9, 195), (x - 9, 195)], GOLD, .56, 2)
        a.plate([(x - 38, 314), (x - 35, 299), (x + 35, 299), (x + 38, 314)], STONE, .52, 4, grain=.2, seed=s + 8)
        a.plate([(x - 33, 170), (x - 29, 158), (x + 29, 158), (x + 33, 170)], GOLD, .5, 3)
    for s in (1, -1):
        hilt = (220 - s * 166, 142)
        ang = math.atan2(52 - 142, s * 330)
        a.sword(hilt, ang, 318, 31, STEEL if s > 0 else OLD, GOLD, GRIP, rust=.22, seed=s + 30, chip=.2)
    a.plate([(158, 74), (164, 66), (276, 66), (282, 74), (282, 112), (276, 120), (164, 120), (158, 112)], GOLD, .5, 3)
    a.plate([(163, 78), (168, 72), (272, 72), (277, 78), (277, 108), (272, 114), (168, 114), (163, 108)], WOOD, .3, 2, grain=.2)
    a.ellipse(220, 60, 11, 11, GOLD)
    a.ellipse(220, 60, 6.5, 6.5, CORE, glow=True)
    for x in (178, 262):
        a.plate([(x - 5, 118), (x + 5, 118), (x + 6, 146), (x, 152), (x - 6, 146)], CLOTH, .5, 1.6, grain=.2, seed=x)
    return finish(a)


def forge(_):
    """Tây Kiếm Lư: lò đúc nguội lạnh, lửa hồn còn cháy trong miệng lò."""
    a = Art(340, 280)
    a.plate([(26, 262), (30, 236), (310, 236), (314, 262)], STONE, .46, 5, grain=.24, seed=1)
    for k, x in enumerate((44, 78, 270, 304)):
        planted(a, x, 240 - (k % 2) * 4, UP + (-.2, .1, -.12, .22)[k], 68 + 12 * (k % 2), 12, k, k + 4, .4, 'tag' if k == 2 else None, False)
    a.plate([(92, 240), (84, 168), (98, 122), (130, 96), (210, 96), (242, 122), (256, 168), (248, 240)], BLACK, .5, 8, grain=.24, seed=3, slope=.2)
    for y in (140, 190):
        a.stroke([(80, y), (170, y + 8), (260, y)], 2.2, tuple(int(v) for v in GOLD[2]))
        a.stroke([(80, y - 2), (170, y + 6), (260, y - 2)], .9, tuple(int(v) for v in GOLD[4]))
    a.plate([(124, 98), (118, 80), (222, 80), (216, 98)], GOLD, .5, 4)
    a.plate([(136, 82), (142, 34), (198, 34), (204, 82)], STONE, .46, 5, grain=.24, seed=7)
    a.plate([(130, 38), (134, 24), (206, 24), (210, 38)], GOLD, .52, 3)
    a.ellipse(170, 198, 38, 36, GOLD)
    a.ellipse(170, 199, 31, 30, ramp('05060c 0b0d18 121627'), gain=.4)
    for k, (x, r) in enumerate(((152, 13), (170, 18), (187, 12))):
        a.ellipse(x, 212, r * .72, r * 1.15, GHOST, rough=.7, seed=k, edge=False, glow=True)
    a.blade((170, 226), UP, 64, 13, STEEL, seed=3, tip=.3, tone=.06)
    a.alpha[a.y > 264] = False
    for s in (-1, 1):
        x = 170 + s * 104
        a.plate([(x - 20, 240), (x - 15, 214), (x + 15, 214), (x + 20, 240)], RUST, .5, 3, grain=.24, seed=s)
        a.plate([(x - 25, 216), (x - 20, 204), (x + 26, 204), (x + 21, 216)], BLACK, .6, 3)
    return finish(a)


def tomb(_):
    """Đông Kiếm Mộ: lăng đá mái cong, cửa niêm phù."""
    a = Art(340, 290)
    a.plate([(20, 272), (26, 246), (314, 246), (320, 272)], STONE, .46, 5, grain=.24, seed=2)
    a.plate([(46, 248), (50, 134), (290, 134), (294, 248)], STONE, .42, 7, grain=.26, seed=4, slope=.12)
    for x in (66, 114, 226, 274):
        a.plate([(x - 11, 248), (x - 9, 134), (x + 9, 134), (x + 11, 248)], STONE, .56, 4, grain=.18, seed=x)
        a.plate([(x - 14, 144), (x - 12, 132), (x + 12, 132), (x + 14, 144)], GOLD, .5, 2.4)
    a.plate([(134, 248), (134, 172), (150, 156), (190, 156), (206, 172), (206, 248)], GOLD, .5, 4)
    a.plate([(140, 248), (140, 175), (153, 162), (187, 162), (200, 175), (200, 248)], BLACK, .32, 3, grain=.16)
    a.stroke([(170, 164), (170, 246)], 1, (10, 11, 20))
    a.blade((170, 178), -UP, 62, 10, GHOST, tip=.3, groove=False)
    for s in (-1, 1):
        a.plate([(170 + s * 15 - 6, 182), (170 + s * 15 + 6, 182), (170 + s * 15 + 7, 214), (170 + s * 15 - 5, 215)], PAPER, .72, 1.4)
        a.stroke([(170 + s * 15, 188), (170 + s * 15, 206)], .8, (150, 34, 36))
    roof = ramp('141626 1f2438 2e3650 43506c 63748d 8fa3b0')
    a.plate([(6, 140), (22, 124), (74, 100), (266, 100), (318, 124), (334, 140), (300, 137), (170, 143), (40, 137)], roof, .5, 5, grain=.12, seed=6)
    for k in range(17):
        x = 38 + k * 16.5
        a.stroke([(170 + (x - 170) * .72, 103), (x, 136)], .8, tuple(int(v) for v in roof[1]))
    a.stroke([(8, 139), (40, 136), (170, 142), (300, 136), (332, 139)], 1.5, tuple(int(v) for v in GOLD[3]))
    a.plate([(98, 102), (102, 74), (238, 74), (242, 102)], STONE, .4, 4, grain=.2, seed=8)
    a.plate([(58, 80), (72, 66), (112, 44), (228, 44), (268, 66), (282, 80), (250, 77), (170, 82), (90, 77)], roof, .54, 5, grain=.12, seed=9)
    a.stroke([(60, 79), (90, 76), (170, 81), (250, 76), (280, 79)], 1.4, tuple(int(v) for v in GOLD[3]))
    a.sword((170, 26), -UP, 50, 11, STEEL, GOLD, GRIP, seed=5)
    a.plate([(148, 50), (152, 42), (188, 42), (192, 50)], GOLD, .56, 3)
    return finish(a)


def frames():
    """(tên, số biến thể, hàm vẽ)"""
    return [('sword', 16, small), ('great', 6, great), ('cairn', 4, cairn), ('stele', 5, stele), ('lamp', 1, lamp), ('gate', 1, gate), ('forge', 1, forge), ('tomb', 1, tomb)]
