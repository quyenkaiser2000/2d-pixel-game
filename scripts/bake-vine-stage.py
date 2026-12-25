"""Vẽ rễ trói, cửa lạch và rễ lớn của bãi rễ Liên Vụ: python3 scripts/bake-vine-stage.py [thư mục xem thử]
Bảng 6 cột ô 192x192, hai điểm ảnh cho một điểm bản đồ, chân ở (96,160). Tên ô theo thứ tự CELLS."""
import math
import sys
from importlib import import_module
from pathlib import Path

from PIL import Image
from pixel_kit import Art, along, bake, ramp, turn

lord = import_module('bake-vine-lord')
vine, leaf = lord.vine, lord.leaf
VINE, DEEP, BARK, DUSK, EYE, GOLD = lord.VINE, lord.DEEP, lord.BARK, lord.DUSK, lord.EYE, lord.GOLD
WOOD = ramp('24160e 432a1a 6a4629 8f6539 b58850 d6b27a')
IRON = ramp('15191f 2b333c 4a5661 748391 a9b7be')
STONE = ramp('23302f 3b4b47 5c6d62 87957f b4bb9a')
SIZE, FOOT = 96, 80


def knob(a, at, angle, size, glow):
    """Đầu rễ phình ra, có hai mắt sáng."""
    x, y = at
    a.ellipse(x, y, size, size * .86, BARK, angle=angle, rough=.35, seed=int(size * 7))
    for k, (u, v) in enumerate(((-.9, -.5), (.1, -1.05), (.95, -.4))):
        root = turn((u * size * .8, v * size * .7), angle, at)
        a.plate([turn(q, angle + math.atan2(v, u), root) for q in [(-1.5, -2.4), (size * .62, 0), (-1.5, 2.4)]], BARK, .74, 1)
    for u in (-.42, .4):
        a.ellipse(*turn((u * size, size * .06), angle, at), size * .27 + .5, size * (.13 + .1 * glow) + .4, EYE, angle=angle + u * .5, gain=.7 + glow, glow=True)


def bulb(stage):
    # Rễ còn ở dưới nước, chỉ ló đầu: càng sắp trồi mắt càng sáng.
    a = Art(SIZE, SIZE)
    rise = (5, 11, 18)[stage]
    glow = (.25, .65, 1.1)[stage]
    x, y = 48, FOOT
    for dx, h, lean in ((-17, rise * .55, -3), (16, rise * .7, 4)):
        vine(a, [(x + dx, y), (x + dx + lean * .4, y - h * .6), (x + dx + lean, y - h)], 3.6, 1.3, DUSK, seed=dx, n=5)
    vine(a, [(x + 1, y + 1), (x - 1, y - rise * .5), (x, y - rise)], 6.5, 5.4, BARK, seed=1, n=5)
    knob(a, (x, y - rise - 3), .04, 7.2, glow)
    a.alpha[a.y > FOOT + 1] = False
    a.outline()
    return a.image(2)


def standing(i):
    s, c = math.sin(i / 3 * math.tau), math.cos(i / 3 * math.tau)
    a = Art(SIZE, SIZE)
    x, y = 48, FOOT
    vine(a, [(x + 19, y), (x + 24 + s, y - 14), (x + 17 + 2 * s, y - 28), (x + 24 + 3 * s, y - 38)], 4.8, 1.2, DUSK, twist=.9, thorns=3, seed=5, n=7)
    vine(a, [(x - 18, y), (x - 25 + c, y - 12), (x - 19 + 2 * c, y - 25), (x - 27 + 3 * c, y - 33)], 4.6, 1.2, VINE, twist=.9, thorns=3, leaves=2, seed=2, n=7)
    top = (x + 1 + 3 * s, y - 45 + 1.4 * c)
    vine(a, [(x, y + 1), (x + 6 - s, y - 15), (x - 5 + s, y - 30), top], 8.6, 6, BARK, twist=.75, thorns=4, leaves=2, seed=3, n=8)
    knob(a, (top[0] - 1, top[1] - 5), -.08 + .06 * s, 9.6, .8 + .2 * c)
    a.alpha[a.y > FOOT + 1] = False
    a.outline()
    return a.image(2)


def holding(i):
    # Vòng quấn phía trước chân người bị trói, vẽ đè lên nhân vật.
    s = (-1, 1)[i]
    a = Art(SIZE, SIZE)
    x, y = 48, FOOT
    vine(a, [(x + 25, y), (x + 27, y - 16), (x + 21 + s, y - 34), (x + 14 + s, y - 46)], 6, 4.2, BARK, twist=.8, thorns=3, seed=4, n=8)
    knob(a, (x + 11 + s, y - 49), -.5, 7.6, 1.1)
    for k, (h, r) in enumerate(((6, 4.4), (17, 4), (28, 3.5))):
        w = 17 - k * 1.6
        vine(a, [(x + w + 5, y - h - 7), (x + w * .5, y - h + 1 + s * .4), (x - w * .4, y - h + 2), (x - w, y - h - 4)], r, r * .8, VINE if k % 2 else BARK, twist=.9 if k % 2 == 0 else 0, thorns=2, seed=k * 1.7, n=6)
    vine(a, [(x - 24, y), (x - 21, y - 8), (x - 14, y - 12)], 4.6, 2.4, DUSK, thorns=1, seed=8, n=6)
    a.alpha[a.y > FOOT + 1] = False
    a.outline()
    return a.image(2)


def stump(_):
    a = Art(SIZE, SIZE)
    x, y = 48, FOOT
    vine(a, [(x - 17, y), (x - 21, y - 7), (x - 27, y - 9)], 4, 1.6, VINE, seed=2, n=5)
    vine(a, [(x + 17, y), (x + 20, y - 8), (x + 26, y - 7)], 4, 1.6, DUSK, seed=5, n=5)
    vine(a, [(x, y + 1), (x + 3, y - 9), (x + 1, y - 17)], 8.4, 7.6, BARK, twist=.7, seed=3, n=6)
    a.ellipse(x + 1, y - 19, 7.6, 3.6, ramp('6a4629 b08d57 e2cf97 f6edc4'), angle=.12)
    a.ellipse(x + 1, y - 19, 3.6, 1.7, ramp('6a4629 8f6539 b58850'), angle=.12, edge=False)
    a.alpha[a.y > FOOT + 1] = False
    a.outline()
    return a.image(2)


def gate(left):
    """Cửa lạch: hai trụ gỗ đóng xuống lòng lạch, bốn then ngang gài ở giữa. left là số then còn lại."""
    a = Art(SIZE, SIZE)
    x, y = 48, FOOT
    for u, v, r in ((-37, 1, 7), (-30, 3, 5), (36, 1, 7), (29, 3, 5), (-41, -5, 5), (41, -5, 5)):
        a.ellipse(x + u, y + v - 3, r, r * .72, STONE, rough=.5, seed=u)
    for k in range(left):
        top = y - 7 - k * 8.4
        tilt = (.5, -.4, .3, -.6)[k]
        a.plate([(x - 27, top - 3.8 + tilt), (x + 27, top - 3.8 - tilt), (x + 27, top + 3.6 - tilt), (x - 27, top + 3.6 + tilt)], WOOD, .5 + .06 * (k % 2), 2, grain=.3, seed=k + 4)
        for u in (-20, 20):
            a.ellipse(x + u, top, 1.3, 1.2, IRON, gain=1.2)
        a.stroke([(x - 14, top - .6), (x - 2, top + .4)], .5, tuple(WOOD[1]))
        a.stroke([(x + 4, top + 1), (x + 15, top + .2)], .5, tuple(WOOD[1]))
    for side in (-1, 1):
        cx = x + side * 29
        a.plate([(cx - 5, y + 1), (cx - 5.4, y - 41), (cx, y - 46), (cx + 5.4, y - 41), (cx + 5, y + 1)], WOOD, .54, 3.4, grain=.3, seed=side + 11)
        a.plate([(cx - 6, y - 35), (cx + 6, y - 35), (cx + 6, y - 31), (cx - 6, y - 31)], IRON, .6, 1.4)
        a.plate([(cx - 6, y - 12), (cx + 6, y - 12), (cx + 6, y - 8), (cx - 6, y - 8)], IRON, .5, 1.4)
    # Dây buộc đỏ như ở cọc báo lũ, để nhận ra đồ của đội tuần.
    red = ramp('4d1613 84261f b43c30 da664f')
    a.plate([(x - 36, y - 28), (x - 22, y - 28.6), (x - 22, y - 24), (x - 36, y - 23.6)], red, .6, 1.2)
    a.plate([(x - 27, y - 25), (x - 23, y - 25), (x - 22, y - 15), (x - 25, y - 13), (x - 28, y - 16)], red, .5, 1.2)
    a.alpha[a.y > FOOT + 5] = False
    a.outline()
    return a.image(2)


def arch(kind):
    """Rễ lớn nhô khỏi mặt nước, đặt quanh bãi."""
    a = Art(SIZE, SIZE)
    x, y = 48, FOOT
    if kind == 0:
        vine(a, [(x - 40, y), (x - 34, y - 26), (x - 10, y - 45), (x + 18, y - 34), (x + 35, y)], 8, 6, DUSK, twist=.6, thorns=6, leaves=3, seed=1, n=8)
        vine(a, [(x - 18, y), (x - 13, y - 17), (x + 5, y - 25), (x + 16, y - 12), (x + 18, y)], 6, 4.6, BARK, twist=.7, thorns=4, seed=4, n=8)
    elif kind == 1:
        vine(a, [(x + 38, y), (x + 30, y - 32), (x + 6, y - 55), (x - 14, y - 60), (x - 24, y - 51)], 8.6, 2.6, BARK, twist=.6, thorns=6, leaves=4, seed=2, n=8)
        vine(a, [(x + 18, y), (x + 8, y - 22), (x - 12, y - 29), (x - 29, y - 18), (x - 34, y)], 7, 5, DUSK, thorns=4, twist=.7, seed=6, n=8)
    else:
        vine(a, [(x - 35, y), (x - 25, y - 11), (x - 4, y - 16), (x + 17, y - 10), (x + 36, y)], 7.6, 5, BARK, twist=.6, thorns=5, leaves=2, seed=3, n=8)
        vine(a, [(x + 4, y), (x - 2, y - 19), (x + 8, y - 33), (x + 2, y - 43)], 6, 1.6, VINE, twist=.8, thorns=4, leaves=3, seed=7, n=8)
    a.alpha[a.y > FOOT + 1] = False
    a.outline()
    return a.image(2)


CELLS = [*[(bulb, i) for i in range(3)], *[(standing, i) for i in range(3)], *[(holding, i) for i in range(2)], (stump, 0),
         *[(gate, left) for left in (4, 3, 2, 1, 0)], *[(arch, i) for i in range(3)]]
COLUMNS = 6


def main():
    images = bake([(draw, (value,)) for draw, value in CELLS])
    cell = SIZE * 2
    sheet = Image.new('RGBA', (cell * COLUMNS, cell * math.ceil(len(images) / COLUMNS)))
    for i, image in enumerate(images):
        sheet.paste(image, (i % COLUMNS * cell, i // COLUMNS * cell))
    if len(sys.argv) > 1:
        back = Image.new('RGBA', sheet.size, (52, 104, 104, 255))
        back.alpha_composite(sheet)
        back.convert('RGB').save(Path(sys.argv[1]) / 'bai-re.png')
        return
    sheet.save(Path(__file__).resolve().parents[1] / 'assets/story/bai-re.webp', lossless=True, method=6)


if __name__ == '__main__':
    main()
