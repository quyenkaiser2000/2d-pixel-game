"""Vẽ cảnh vật Hồi II (Rừng Tuyết và Liên Vụ Đàm): python3 scripts/bake-act-two.py
Mỗi ô 192x192, gốc vật ở (96,168). Một điểm bản đồ ứng với hai điểm ảnh."""
import math
from pathlib import Path

from PIL import Image
from pixel_kit import Art, along, bake, ramp, turn

OUT = Path(__file__).resolve().parents[1] / 'assets/story'
CELL, AX, AY = 192, 96, 168
WOOD = ramp('2a1813 47281b 6d4128 95623b be8a56 deb884')
OLD = ramp('241a18 3d2d27 5b463a 7d6450 a08669 c4ac8b')
SNOW = ramp('6f87a8 94abc7 bccfe2 dce8f2 f4f9fc ffffff')
SHADE = ramp('4d6484 6d86a6 8fa8c4 b1c5d9')
LEATHER = ramp('2b1712 4c281b 743f27 9c5e37 c48852')
BRASS = ramp('3b2514 6d4722 a87633 d8ad4c f6dd8e')
ROPE = ramp('3f2a1c 6b4a2d 97703f c49c61 e6c88f')
RED = ramp('4a1218 7d1f22 ad3530 d85a45')
SLATE = ramp('18232b 27363f 3a4c54 53686c 73898a 9aaea9')
MOSS = ramp('1d3324 2f4f30 4a713c 6f9650 9dbe6c')
BAMBOO = ramp('23351c 3d5a29 617f38 8ca350 b9c676 e2e2a8')
INKED = (24, 16, 20)


def cell():
    return Art(CELL, CELL, 1, (AX, AY))


def boot_trail():
    a = cell()
    # Hàng dấu ủng đi chếch xuống theo dòng suối. Chân trái bị kéo lê nên dài và sâu hơn.
    for k in range(8):
        drag = k % 2 == 1
        x, y = -52 + k * 14 + (-7 if drag else 7), -66 + k * 10 + (7 if drag else -6)
        if drag:
            a.ellipse(x - 9, y - 6, 15, 4.6, SHADE, angle=.62, gain=-.7, edge=False)
        a.ellipse(x, y, 7.4 if drag else 6.6, 4.8 if drag else 4.2, SHADE, angle=.62, gain=-1.1, edge=False)
        a.ellipse(x - 7, y - 5, 3.4, 3, SHADE, angle=.62, gain=-1, edge=False)
    for x, y in ((-30, -36), (-6, -18), (24, 2), (28, 6)):
        a.ellipse(x, y, 2, 1.5, RED, edge=False)
    return a.image()


def bark_marks():
    a = cell()
    # Mảng vỏ bị gọt, nằm ngang tầm vai trên thân tùng phía sau.
    a.plate([(-13, -62), (-5, -72), (9, -70), (14, -56), (12, -30), (3, -20), (-9, -24), (-14, -42)], WOOD, .78, 4, grain=.2, seed=4)
    for k, y in enumerate((-60, -48, -36)):
        a.stroke([(-8, y + 3), (9, y - 2)], 1.5, INKED)
        a.stroke([(-8, y + 5), (9, y)], .7, (238, 205, 150))
    a.stroke([(9, -38), (3, -45)], 1.5, INKED)
    a.stroke([(9, -38), (2, -32)], 1.5, INKED)
    a.outline((40, 24, 22))
    return a.image()


def warning_rope():
    a = cell()
    a.limb((-46, -44), (40, -58), 3.6, 2.2, OLD)
    a.limb((4, -52), (22, -72), 2.2, 1, OLD)
    a.limb((-24, -47), (-34, -62), 1.8, .9, OLD)
    last = (-20, -48)
    for p in ((-16, -36), (-6, -28), (6, -30), (16, -40), (18, -54)):
        a.limb(last, p, 2, 2, ROPE)
        last = p
    for p in ((-16, -36), (-1, -28), (14, -37)):
        a.ellipse(*p, 4.6, 4.2, ROPE)
        a.stroke([(p[0] - 3, p[1] - 2), (p[0] + 3, p[1] + 2)], .8, INKED)
    a.limb((18, -54), (28, -30), 1.6, 1.4, ROPE)
    a.plate([(24, -32), (33, -30), (31, -14), (27, -18), (22, -13)], RED, .6, 2)
    a.outline((30, 20, 22))
    return a.image()


def patrol_box(stage):
    a = cell()
    for x, y, rx, ry in ((-34, 2, 20, 8), (36, 1, 22, 9)):
        a.ellipse(x, y, rx, ry, SNOW)
    if stage:
        a.ellipse(0, -2, 40, 11, SHADE, gain=-1.2)
        rise = -5 if stage == 1 else 0
        body = lambda *pts: [turn((u, v - rise), -.06) for u, v in pts]
        a.plate(body((-31, -4), (-31, -27), (31, -27), (31, -4)), LEATHER, .5, 4, grain=.18, seed=2)
        a.plate(body((-34, -25), (-30, -39), (27, -40), (34, -27)), LEATHER, .72, 4, grain=.14, seed=3)
        for x in (-21, 18):
            a.plate(body((x - 3.4, -4), (x - 3.4, -39), (x + 3.4, -39.4), (x + 3.4, -4)), BRASS, .56, 1.6)
        a.plate(body((-7, -17), (-7, -30), (7, -30), (7, -17), (0, -12)), BRASS, .7, 2)
        a.ellipse(*body((0, -22))[0], 2.2, 2.6, ramp('1a1014 2a1a1c'), edge=False)
        a.stroke(body((-28, -31), (29, -32)), .8, (236, 190, 130))
    front = {0: ((-18, 1, 24, 14), (12, -1, 30, 17), (0, 6, 40, 9)), 1: ((-20, 3, 22, 8), (18, 3, 24, 9)), 2: ((-32, 4, 15, 6), (34, 5, 16, 6))}[stage]
    for x, y, rx, ry in front:
        a.ellipse(x, y, rx, ry, SNOW, rough=.25, seed=x)
    if not stage:
        a.plate([(18, -8), (25, -18), (36, -13), (32, -3)], LEATHER, .55, 2)
        a.stroke([(21, -9), (29, -14)], 1.2, (222, 176, 84))
    for x, y in ((-48, 8), (-40, 12), (46, 11), (54, 7)):
        a.ellipse(x, y, 4, 2.4, SNOW)
    a.outline((58, 78, 108))
    return a.image()


def flood_post(marks, tilt=.0):
    a = cell()
    at = lambda u, v: turn((u, v), tilt)
    a.limb(at(0, 0), at(0, -122), 7.4, 6.2, OLD)
    # Vòng sơn đỏ trắng đo mực nước.
    for k, v in enumerate((-22, -40, -58)):
        a.plate([at(-7, v), at(7, v - 1), at(7, v - 9), at(-7, v - 8)], RED if k % 2 == 0 else SNOW, .62, 2)
    # Tấm gỗ khắc chữ.
    a.plate([at(-13, -70), at(13, -72), at(13, -98), at(-13, -96)], WOOD, .66, 3, grain=.16, seed=8)
    for k in range(marks):
        x = -6 + k * 7
        a.stroke([at(x, -92), at(x, -77)], 1.1, INKED)
        a.stroke([at(x - 3, -88), at(x + 3, -89)], 1, INKED)
    a.plate([at(-9, -118), at(9, -119), at(4, -131), at(-4, -131)], WOOD, .7, 3)
    # Tay treo chuông đồng.
    a.limb(at(4, -112), at(28, -116), 2.8, 2.2, OLD)
    a.stroke([at(25, -114), at(25, -106)], 1, INKED)
    a.plate([at(20, -92), at(21, -102), at(25, -107), at(29, -102), at(30, -92)], BRASS, .66, 2.4)
    a.ellipse(*at(25, -90), 1.8, 1.8, BRASS)
    # Rêu ngang mực nước cũ.
    for x, y in ((-6, -8), (0, -5), (6, -10), (5, -15)):
        a.ellipse(*at(x, y), 3.6, 2.6, MOSS)
    a.outline((22, 26, 30))
    return a.image()


def boulder(a, at, rx, ry, seed, colors=SLATE, sides=9):
    pts = []
    for i in range(sides):
        t = i / sides * math.tau + .3 * math.sin(seed * 5.1 + i * 2.7)
        r = 1 + .14 * math.sin(seed * 3.7 + i * 4.3)
        pts.append((at[0] + math.cos(t) * rx * r, at[1] + math.sin(t) * ry * r))
    a.plate(pts, colors, .5, max(3, min(rx, ry) * .42), lift=.36, grain=.24, seed=seed, slope=.2)


def rock(seed, tall):
    a = cell()
    boulder(a, (-15, -13), 24, 19, seed + 1)
    boulder(a, (14, -10), 21, 15, seed + 2)
    boulder(a, (0, -tall * .5), 21, tall * .58, seed, sides=8)
    for k, (x, y, r) in enumerate(((-10, -tall * .86, 9), (3, -tall * .98, 8), (-21, -27, 8), (20, -21, 7))):
        a.ellipse(x, y, r, r * .5, MOSS, rough=.4, seed=seed + k)
    a.alpha[a.y > 6] = False
    a.outline((14, 24, 30))
    return a.image()


def broken_post(tube):
    a = cell()
    at = lambda u, v: turn((u, v), .16)
    a.limb(at(0, 2), at(0, -40), 7.6, 6.6, OLD)
    a.plate([at(-7, -36), at(-6, -50), at(-2, -43), at(1, -58), at(4, -45), at(7, -49), at(7, -36)], WOOD, .66, 2)
    a.plate([at(-7, -20), at(7, -21), at(7, -29), at(-7, -28)], RED, .62, 2)
    if tube:
        a.limb(at(-13, 0), at(-10, -38), 5.6, 5.4, BAMBOO)
        for v in (-8, -22, -36):
            a.stroke([at(-18, v), at(-5, v - 1)], 1, (44, 62, 30))
        a.ellipse(*at(-10, -39), 5.2, 2.6, BAMBOO)
        for v in (-14, -29):
            a.limb(at(-16, v + 2), at(9, v - 2), 1.6, 1.6, ROPE)
    for x, y in ((-4, -4), (5, -7)):
        a.ellipse(*at(x, y), 3.6, 2.4, MOSS)
    a.outline((22, 26, 30))
    return a.image()


def stump():
    a = cell()
    a.plate([(-26, 3), (-20, -22), (-23, -38), (-10, -33), (0, -44), (9, -34), (22, -37), (20, -18), (28, 3)], OLD, .46, 7, grain=.3, seed=9, slope=.2)
    a.ellipse(-1, -36, 17, 6, WOOD, gain=.5)
    for r in (11, 6):
        a.stroke([(-1 + math.cos(t / 9 * math.tau) * r, -36 + math.sin(t / 9 * math.tau) * r * .34) for t in range(10)], .7, (74, 44, 30))
    a.limb((14, -28), (32, -44), 4, 1.4, OLD)
    for x, y, r in ((-18, -12, 8), (13, -6, 9), (-4, -20, 6)):
        a.ellipse(x, y, r, r * .55, MOSS, rough=.4, seed=x)
    a.outline((20, 24, 26))
    return a.image()


# Thứ tự ô khớp với src/maps/story-props.js, chỉ nối thêm ở cuối.
PROPS = [(boot_trail, ()), (bark_marks, ()), (warning_rope, ()), (patrol_box, (0,)), (patrol_box, (1,)), (patrol_box, (2,)),
         (flood_post, (1,)), (flood_post, (2, -.05)), (rock, (3, 54)), (rock, (11, 40)), (rock, (23, 66)), (broken_post, (True,)),
         (broken_post, (False,)), (stump, ())]
COLUMNS = 6

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    frames = bake(PROPS)
    rows = math.ceil(len(frames) / COLUMNS)
    sheet = Image.new('RGBA', (CELL * COLUMNS, CELL * rows))
    for i, frame in enumerate(frames):
        sheet.paste(frame, (i % COLUMNS * CELL, i // COLUMNS * CELL))
    sheet.save(OUT / 'props.webp', lossless=True, quality=90, method=6)
    print(sheet.size, (OUT / 'props.webp').stat().st_size)
