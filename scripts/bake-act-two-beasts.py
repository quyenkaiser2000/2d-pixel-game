"""Yêu thú mới của Hồi II, mỗi loài một hình đứng quay sang phải: assets/npcs/regional-hunts/<loài>.png.
Chạy: python3 scripts/bake-act-two-beasts.py"""
import math
import os
import numpy as np
from pixel_kit import Art, INK, along, bake, ramp, smooth_noise

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'npcs', 'regional-hunts')
VINE = ramp('0f241c 1a3d2d 2a5e3e 448650 72b064 b2db88')
BELLY = ramp('4a4a22 7a7a3a a9a857 d3cf86 f0ecb8')
BARK = ramp('22150f 3e291b 62442a 89673c b08d57 d6bc85')
LOTUS = ramp('5a1f45 90386a c85f90 ef97b5 ffcfd8 fff3ee')
AMBER = ramp('7a1d12 d04a18 ff9a35 ffe08a fffbe0')
ICE = ramp('12305c 1f5288 3a80bd 6bb2e2 a8dcf6 e2f7ff ffffff')
FROST = ramp('1a2c55 2b4d83 4b7cb4 84b4dc c4e4f6 f4fcff')
MIST = ramp('16264a 24406f 3c659c 6796c6 a3c9e6')
STEEL = ramp('141c33 25345a 415a88 6d8cb5 a5c2dd dcedf8')
INKY = ramp('0c0a14 17131f 262032 3b3150 5a4b76')
PAPER = ramp('8a5f1c b98a2e dfb549 f5d676 fff0b4')
CYAN = (188, 250, 255)
SEAL = (182, 38, 30)


def shard(art, base, angle, length, width, colors=ICE, tone=.52):
    """Mũi băng hai mặt: nửa sáng nửa tối theo trục."""
    c, s = math.cos(angle), math.sin(angle)
    at = lambda u, v: (base[0] + c * u - s * v, base[1] + s * u + c * v)
    tip, left, right, foot = at(length, 0), at(length * .22, -width / 2), at(length * .22, width / 2), at(-length * .1, 0)
    up = -1 if math.cos(angle) >= 0 else 1
    art.plate([foot, left, tip, right], colors, tone, .8)
    lit, dim = (left, right) if up < 0 else (right, left)
    art.plate([foot, lit, tip], colors, tone + .3, .5, edge=False)
    art.plate([foot, tip, dim], colors, tone - .16, .5, edge=False)


def glow_eye(art, x, y, r, colors=None, core=CYAN):
    art.ellipse(x, y, r * 1.5, r * 1.25, INKY, edge=False)
    if colors is not None:
        art.ellipse(x, y, r, r * .9, colors, glow=True, edge=False)
    art.ellipse(x + r * .1, y, r * .62, r * .62, np.array([core, core], np.uint8), glow=True, edge=False)


def worm(queen=False):
    """Trùng dây xanh: thân đốt bò uốn, gai lá trên lưng, hàm càng."""
    w, h, s = (232, 176, 1.72) if queen else (128, 88, 1)
    art = Art(w, h, s, (0, 0))
    count = 9
    spine = []
    for i in range(count):
        t = i / (count - 1)
        x = 14 + t * 80
        y = 68 - math.sin(t * math.pi * 1.55 + .25) * 9 - max(0, t - .62) * 62
        spine.append((x, y, 7.4 + math.sin(t * math.pi * .86 + .3) * 6.6))
    # Chân gai phía xa.
    for i, (x, y, r) in enumerate(spine[1:-2]):
        art.limb((x + 4, y + r * .4), (x + 7, y + r + 6), 2.1, 1, BARK)
    # Đuôi là một ngọn dây xoắn.
    tail = [(14, 66), (6, 60), (4, 51), (9, 46), (13, 50)]
    for k, (a, b) in enumerate(zip(tail, tail[1:])):
        art.limb(a, b, 4.4 - k * .9, 3.5 - k * .8, VINE)
    for i, (x, y, r) in enumerate(spine):
        art.ellipse(x, y, r * 1.02, r, VINE, rough=.16, seed=i, gain=1.08)
        art.ellipse(x + 1, y + r * .58, r * .74, r * .36, BELLY, edge=False, gain=.8)
        art.stroke([(x - r * .72, y - r * .5), (x - r * .92, y + r * .1), (x - r * .66, y + r * .6)], .7, (20, 58, 42))
        # Mạch sáng của rễ chạy dọc sườn.
        art.stroke([(x - r * .5, y - r * .08), (x + r * .1, y + r * .12), (x + r * .62, y - r * .06)], .55, (190, 232, 120), glow=True)
    for i, (x, y, r) in enumerate(spine[:-1]):
        lean = -1.9 - i * .035
        for side, size in ((0, 1), (.62, .72)):
            foot = (x - r * .25 + side * 6, y - r * .8)
            tip = along(foot, lean + side * .5, (10 + (i % 2) * 4) * size)
            a, b = along(foot, lean + 1.2, 3.1 * size), along(foot, lean - 1.7, 3.1 * size)
            mid = along(foot, lean, 6 * size)
            art.plate([a, (mid[0] + 2.4 * size, mid[1]), tip, (mid[0] - 2.4 * size, mid[1] + 1), b], VINE, .62 + side * .2, 1)
            art.stroke([foot, tip], .4, (212, 240, 158))
    for i, (x, y, r) in enumerate(spine[1:-2]):
        art.limb((x, y + r * .55), (x - 3 + i % 2, y + r + 6.4), 2.5, 1.1, BARK)
        art.limb((x - 3 + i % 2, y + r + 6), (x + 1 + i % 2, y + r + 8), 1.3, .7, BARK)
    # Đầu: giáp vỏ cây, hai càng, râu dây, bốn mắt hổ phách.
    hx, hy = 101, 36
    for bend, up in ((-.3, 0), (.18, 3)):
        a = (hx + 1, hy - 9 + up)
        b = along(a, -1.15 + bend, 13)
        c = along(b, -.45 + bend, 9)
        art.limb(a, b, 1.5, 1.1, VINE)
        art.limb(b, c, 1.1, .7, VINE)
        art.ellipse(*c, 2, 2, AMBER, glow=True)
    art.limb((hx + 6, hy + 8), (hx + 17, hy + 12), 3, 2, BARK)
    art.limb((hx + 17, hy + 12), (hx + 21, hy + 5), 2, .8, BARK)
    art.ellipse(hx, hy, 13.5, 12, VINE, rough=.12, seed=5, gain=1.12)
    art.plate([(hx - 12, hy - 3), (hx - 6, hy - 13), (hx + 5, hy - 13), (hx + 13, hy - 4), (hx + 6, hy - 2), (hx - 4, hy + 1)], BARK, .56, 2.2, grain=.3)
    for k in range(3):
        art.limb((hx - 7 + k * 5.4, hy - 11.5), along((hx - 7 + k * 5.4, hy - 11.5), -2 + k * .3, 8 - abs(k - 1) * 1.6), 2, .6, BARK)
    art.limb((hx + 2, hy + 9), (hx + 15, hy + 17), 3.4, 2.2, BARK)
    art.limb((hx + 15, hy + 17), (hx + 21, hy + 10), 2.2, .8, BARK)
    for x, y, r in ((hx + 7.4, hy + 1.4, 2.7), (hx + 1.2, hy + 3, 2), (hx + 10.6, hy + 5.6, 1.4)):
        glow_eye(art, x, y, r, AMBER, (255, 246, 196))
    if queen:
        # Đài sen úa mọc trên lưng, nơi trứng trùng nằm.
        cx, cy = 50, 37
        for ring, (n, reach, wide) in enumerate(((7, 19, 5.4), (6, 14, 4.8), (4, 9, 4))):
            for k in range(n):
                a = -math.pi + (k + .5) / n * math.pi
                foot = (cx + math.cos(a) * 3, cy + 6)
                tip = along(foot, a * .82 - .28, reach)
                nx, ny = -math.sin(a * .82 - .28), math.cos(a * .82 - .28)
                mid = along(foot, a * .82 - .28, reach * .55)
                art.plate([foot, (mid[0] + nx * wide, mid[1] + ny * wide), tip, (mid[0] - nx * wide, mid[1] - ny * wide)], LOTUS, .5 + ring * .14, 1.3)
        for dx, dy in ((-4, 3), (1, 1), (5, 4), (0, 6)):
            art.ellipse(cx + dx, cy + dy, 2.6, 2.6, AMBER, glow=True)
        # Bờm lá quanh gáy.
        for k in range(6):
            foot = (86 + k * 2.2, 47 - k * 4.4)
            a = -2.75 + k * .16
            tip = along(foot, a, 15 - abs(k - 2.5) * 1.4)
            nx, ny = -math.sin(a) * 3.2, math.cos(a) * 3.2
            mid = along(foot, a, 7)
            art.plate([foot, (mid[0] + nx, mid[1] + ny), tip, (mid[0] - nx, mid[1] - ny)], VINE, .58 + k % 2 * .14, 1.1)
    art.outline()
    return art


def veil(art, points, colors, seed):
    """Vạt sương: mép dưới rách, trong dần xuống dưới."""
    mask = art.inside(points)
    ys = [p[1] for p in points]
    fall = (art.y - min(ys)) / (max(ys) - min(ys))
    waves = .5 + .5 * np.sin(art.x * .55 + smooth_noise(art.x / 7, art.y / 11, seed) * 5)
    torn = mask & (fall < .72 + .28 * waves)
    art.put(torn, .86 - fall * .62 + waves * .16, colors)
    return torn


def frost_wisp():
    """Hàn linh: oan hồn khoác sương, mặt nạ băng, hai vuốt băng."""
    art = Art(112, 118, 1, (0, 0))
    for foot, angle, length, width in (((40, 50), -2.5, 26, 8), ((36, 60), 2.85, 22, 7), ((44, 42), -2.05, 24, 7)):
        shard(art, foot, angle, length, width, FROST, .4)
    veil(art, [(34, 48), (46, 34), (68, 34), (80, 50), (84, 72), (74, 96), (62, 114), (48, 108), (36, 112), (24, 100), (28, 74)], MIST, 3)
    veil(art, [(44, 50), (58, 44), (74, 52), (78, 74), (66, 96), (54, 106), (44, 92), (40, 70)], FROST, 8)
    # Tay sương kết thành vuốt băng.
    art.limb((72, 56), (88, 64), 6, 4, FROST)
    for k in range(4):
        shard(art, (89, 64), -.5 + k * .38, 17 - abs(k - 1.4) * 2, 5, ICE, .58)
    art.limb((40, 58), (30, 72), 5, 3.4, FROST)
    for k in range(3):
        shard(art, (30, 73), 1.2 + k * .5, 13, 4.4, ICE, .5)
    # Lõi khí lạnh trong ngực.
    art.ellipse(60, 66, 7, 8, ICE, glow=True, edge=False)
    art.ellipse(60, 65, 3.6, 4.4, np.array([CYAN, (255, 255, 255)], np.uint8), glow=True, edge=False)
    # Mũ sương và mặt nạ.
    art.ellipse(60, 32, 19, 18, MIST, gain=1.1)
    for x, a, n in ((46, -2.25, 19), (54, -1.85, 23), (63, -1.5, 26), (72, -1.12, 20)):
        shard(art, (x, 20), a, n, 7.5, ICE, .5)
    art.plate([(50, 24), (62, 19), (75, 25), (78, 35), (70, 48), (62, 51), (54, 42)], FROST, .74, 2.4)
    art.stroke([(62, 20), (64, 30), (61, 38), (64, 50)], .6, (92, 146, 196))
    for x, y in ((60, 34), (71, 34)):
        art.plate([(x - 5, y - 2.4), (x + 4, y - 1), (x + 3, y + 3), (x - 3, y + 2.6)], INKY, .1, .5)
        art.ellipse(x, y + .6, 2, 1.7, np.array([CYAN, (255, 255, 255)], np.uint8), glow=True, edge=False)
    art.outline((16, 28, 58))
    return art


def frost_orb():
    """Băng linh: chùm băng quay quanh một con mắt hàn khí."""
    art = Art(104, 112, 1, (0, 0))
    for k in range(9):
        a = -math.pi / 2 + k / 9 * math.pi * 2
        shard(art, (52 + math.cos(a) * 17, 54 + math.sin(a) * 17), a, 26 + (k % 3) * 5, 10, FROST, .36)
    for k in range(7):
        a = -math.pi / 2 + .3 + k / 7 * math.pi * 2
        shard(art, (52 + math.cos(a) * 14, 54 + math.sin(a) * 14), a, 20 + (k % 2) * 6, 9, ICE, .55)
    points = [(52 + math.cos(k / 8 * math.pi * 2 + .2) * 23, 54 + math.sin(k / 8 * math.pi * 2 + .2) * 22) for k in range(8)]
    art.plate(points, ICE, .5, 5, lift=.5, grain=.2, seed=4)
    for k in range(8):
        a = k / 8 * math.pi * 2 + .2
        art.stroke([(56 + math.cos(a) * 12, 54 + math.sin(a) * 11), (52 + math.cos(a) * 22, 54 + math.sin(a) * 21)], .6, (222, 246, 255))
    art.ellipse(57, 54, 13, 10.5, INKY)
    art.ellipse(58, 54, 9.4, 8.6, ICE, glow=True, edge=False)
    art.plate([(59, 45.6), (62, 54), (59, 62.4), (56, 54)], np.array([[8, 18, 44], [12, 26, 58]], np.uint8), .5, .5, edge=False)
    art.ellipse(55, 50.6, 2.3, 2, np.array([(255, 255, 255)] * 2, np.uint8), glow=True, edge=False)
    # Giọt băng rơi bên dưới.
    for x, y, n in ((44, 96, 9), (56, 100, 11), (66, 94, 7)):
        shard(art, (x, y), math.pi / 2, n, 4.4, ICE, .6)
    art.outline((16, 28, 58))
    return art


def frost_general():
    """Hàn Linh Tướng: giáp băng rỗng, sừng băng, tay phải là đại đao băng."""
    art = Art(256, 224, 2, (0, 0))
    # Áo choàng sương phía sau.
    veil(art, [(26, 42), (44, 30), (70, 32), (84, 50), (88, 78), (78, 104), (60, 111), (44, 105), (30, 110), (14, 98), (18, 66)], MIST, 12)
    for foot, angle, length, width in (((36, 38), -2.35, 27, 9), ((31, 47), -2.75, 23, 8), ((42, 32), -1.98, 27, 8)):
        shard(art, foot, angle, length, width, FROST, .38)
    # Tay trái cầm khiên băng vỡ.
    art.limb((34, 46), (22, 60), 6.4, 5, STEEL)
    art.plate([(8, 52), (20, 46), (31, 54), (32, 72), (21, 88), (9, 74)], ICE, .5, 3, grain=.24, seed=2)
    art.plate([(13, 57), (20, 53), (26, 59), (26, 70), (20, 79), (14, 70)], FROST, .68, 1.8)
    art.stroke([(20, 53), (19, 64), (23, 70), (20, 79)], .7, (56, 110, 170))
    # Thân giáp.
    veil(art, [(38, 70), (72, 70), (80, 92), (70, 108), (60, 100), (50, 110), (40, 100), (32, 104)], FROST, 5)
    art.plate([(36, 38), (54, 32), (74, 38), (78, 56), (70, 74), (40, 74), (33, 56)], STEEL, .5, 3, grain=.14, seed=3)
    art.plate([(42, 43), (55, 38), (68, 43), (70, 56), (55, 68), (41, 56)], ICE, .56, 2.6)
    for y in (76, 83):
        art.plate([(38, y - 3), (72, y - 3), (74, y + 4), (55, y + 8), (36, y + 4)], STEEL, .46, 1.6)
    art.ellipse(56, 53, 5.6, 6, ICE, glow=True, edge=False)
    art.ellipse(56, 52.6, 3, 3.4, np.array([CYAN, (255, 255, 255)], np.uint8), glow=True, edge=False)
    # Vai gai băng.
    for x, a in ((35, -2.5), (31, -2.05), (39, -2.95)):
        shard(art, (x, 40), a, 17, 7, ICE, .56)
    art.ellipse(37, 42, 10, 8.6, STEEL)
    for x, a in ((78, -.62), (81, -1.05), (76, -.2)):
        shard(art, (x, 39), a, 16, 7, ICE, .6)
    art.ellipse(75, 42, 10, 8.6, STEEL, gain=1.2)
    # Tay phải và đại đao.
    art.limb((78, 46), (90, 60), 6.4, 5, STEEL)
    c, s = math.cos(-1.02), math.sin(-1.02)
    at = lambda u, v: (91 + c * u - s * v, 62 + s * u + c * v)
    art.limb(at(-16, 0), at(12, 0), 2.1, 2.1, INKY)
    art.plate([at(10, -5), at(18, -7), at(40, -8), at(61, 1), at(42, 6), at(18, 5), at(10, 4)], ICE, .56, 3, lift=.45)
    art.plate([at(17, -4.6), at(39, -5.4), at(56, .4), at(38, 1), at(17, .6)], ICE, .86, 1.2, edge=False)
    for u in (20, 28, 36):
        shard(art, at(u, -7), -1.02 - 1.35, 8, 4.6, ICE, .5)
    art.ellipse(*at(10, 0), 5, 5, FROST)
    art.ellipse(91, 62, 5.4, 5, STEEL, gain=1.2)
    # Mũ trụ sừng băng.
    for x, a, n in ((44, -2.45, 24), (67, -.72, 24)):
        b = along((x, 20), a, n * .55)
        art.limb((x, 20), b, 4.4, 3.4, ICE)
        shard(art, b, a * .62 - .6, n * .74, 6.4, ICE, .62)
    art.ellipse(55.5, 22, 15, 14, STEEL, gain=1.15)
    art.plate([(43, 18), (56, 11), (69, 18), (70, 28), (63, 38), (56, 41), (49, 37), (42, 28)], STEEL, .58, 2.4)
    art.plate([(46, 24), (56, 27), (68, 23), (66, 31), (57, 31.6), (48, 31)], INKY, .1, .6)
    for x, y in ((51.6, 28), (62.6, 27.6)):
        art.ellipse(x, y, 2.9, 1.7, np.array([CYAN, (255, 255, 255)], np.uint8), glow=True, edge=False)
    shard(art, (56, 14), -math.pi / 2, 19, 7, ICE, .62)
    art.stroke([(56, 32), (56, 40)], .8, (26, 40, 74))
    art.outline((14, 22, 48))
    return art


def paper_shade():
    """Phù ảnh: bóng mực đội lá bùa giả đóng dấu son."""
    art = Art(112, 112, 1, (0, 0))
    veil(art, [(30, 46), (44, 28), (68, 26), (82, 44), (90, 70), (84, 96), (70, 110), (56, 102), (42, 111), (26, 100), (20, 76)], INKY, 6)
    for a, b, c in (((74, 56), (92, 62), (103, 54)), ((36, 58), (20, 68), (12, 62))):
        art.limb(a, b, 6.4, 4, INKY)
        art.limb(b, c, 4, 1.6, INKY)
        for k in range(3):
            tip = along(c, math.atan2(c[1] - b[1], c[0] - b[0]) - .6 + k * .6, 8)
            art.limb(c, tip, 1.7, .5, INKY)
    art.ellipse(56, 34, 19, 18, INKY, rough=.2, seed=2, gain=1.3)
    for x, a, n in ((42, -2.3, 13), (50, -1.9, 16), (62, -1.35, 15), (70, -.9, 12)):
        art.limb((x, 22), along((x, 22), a, n), 3.4, .6, INKY)
    # Lá bùa dán trước mặt.
    sheet = [(48, 20), (72, 22), (71, 44), (70, 66), (60, 63), (47, 66), (47, 42)]
    art.plate(sheet, PAPER, .72, 1.4, grain=.26, seed=9)
    art.stroke([(51, 25), (69, 26.4)], .8, SEAL)
    art.stroke([(60, 28), (59.6, 60)], 1, SEAL)
    for y, n in ((33, 7), (50, 6), (56, 4.4)):
        art.stroke([(60 - n, y), (60 + n, y + .8)], .9, SEAL)
    art.stroke([(53, 38), (56, 45), (64, 45), (67, 38)], .9, SEAL)
    for x in (54.6, 66):
        art.ellipse(x, 39.6, 3.3, 2.5, INKY, edge=False)
        art.ellipse(x + .4, 39.6, 1.7, 1.5, np.array([(255, 92, 60), (255, 214, 160)], np.uint8), glow=True, edge=False)
    # Mảnh giấy rách bay quanh.
    for x, y, r in ((18, 40, .4), (95, 84, -.5), (30, 22, -.3), (92, 34, .7)):
        c, s = math.cos(r), math.sin(r)
        art.plate([(x + c * u - s * v, y + s * u + c * v) for u, v in ((-3.4, -4.4), (3, -4), (3.4, 4), (-2.6, 4.6))], PAPER, .66, 1)
        art.stroke([(x - s * -2.6, y - 2.6 * c), (x - s * 2.6, y + 2.6 * c)], .6, SEAL)
    art.outline()
    return art


JOBS = {'thanh-dang-trung': (worm, ()), 'trung-chua': (worm, (True,)), 'han-linh': (frost_wisp, ()), 'bang-linh': (frost_orb, ()),
        'han-linh-tuong': (frost_general, ()), 'phu-anh': (paper_shade, ())}

if __name__ == '__main__':
    for name, art in zip(JOBS, bake(list(JOBS.values()))):
        image = art.image()
        image = image.crop(image.getbbox())
        image.save(os.path.join(OUT, name + '.png'), optimize=True)
        print(name, image.size)
