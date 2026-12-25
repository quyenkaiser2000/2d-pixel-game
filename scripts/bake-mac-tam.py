"""Vẽ Mạc Tầm, đệ tử tuần tra mất tích: python3 scripts/bake-mac-tam.py [thư mục xem thử]
Bảng 6 cột ô 256x288, chân ở (128,276), quay sang trái: 0-1 bị rễ trói, 2-3 đứng chống gậy, 4 khuỵu gối, 6-11 đi khập khiễng."""
import math
import sys
from importlib import import_module
from pathlib import Path

from PIL import Image
from pixel_kit import Art, along, bake, joint, ramp, turn

ROOT = Path(__file__).resolve().parents[1]
lord = import_module('bake-vine-lord')
VINE, BARK = lord.VINE, lord.BARK
SKIN = ramp('6b3a28 a8694a d79b73 f0c49c ffe2c0')
HAIR = ramp('100c13 211922 382b33 5b484b')
CLOTH = ramp('13222d 21384a 335469 4c7488 799eab a8c4c8')
SHADE = ramp('0e1922 182a37 25404f 365968 557b88')
TRIM = ramp('4a3a22 7b6236 b0904f d9bf7c f3e3ae')
FUR = ramp('6f6e78 a2a2a8 cccdcc eae9e4 ffffff')
RED = ramp('43100f 7a211b ad3c2c d9694a f0a07a')
BOOT = ramp('1d130f 35231a 553a28 7b583c a17a55')
PANTS = ramp('15161f 252836 3a3f50 555c6e')
BAND = ramp('857a67 b3a78f dad1bb f7f2e4')
WOOD = ramp('2a1a10 4a2f1c 704a2b 99693d c2935c')
SHADOW = ramp('0b1a15 122a20 1c4030 2a5a40')
W, H, FOOT = 128, 144, 138


def tube(a, points, ra, rb, colors):
    line = lord.curve(points, 8)
    total = len(line) - 1
    for i in range(total):
        a.limb(line[i], line[i + 1], ra + (rb - ra) * i / total, ra + (rb - ra) * (i + 1) / total, colors, edge=i == 0)


def person(pose, size=(W, H), scale=1, origin=(0, 0)):
    p = dict(x=0, down=0, lean=0, head=0, near=(0, 0), far=(0, 0), hand=(-15, 20), grip=(20, 12), staff=True, bound=False, eyes=1, wave=0, kneel=False)
    p.update(pose)
    a = Art(*size, scale, origin)
    hip = (64 + p['x'], 95 + p['down'])
    body = lambda *pts: [turn(q, p['lean'], hip) for q in pts]
    at = lambda u, v: body((u, v))[0]
    shoulder, shoulder_far = at(-11, -31), at(13, -32)

    def leg(top, foot, colors, wrapped, bend):
        knee = joint(top, (foot[0], foot[1] - 6), 19, 19, bend)
        a.limb(top, knee, 7.4, 6.2, colors)
        a.limb(knee, (foot[0], foot[1] - 7), 6, 5, colors)
        if wrapped:
            for k in range(4):
                t = .12 + k * .2
                c = (knee[0] + (foot[0] - knee[0]) * t, knee[1] + (foot[1] - 7 - knee[1]) * t)
                a.plate([(c[0] - 6.4, c[1] - 1.8), (c[0] + 6.2, c[1] - 3), (c[0] + 6.2, c[1] + .6), (c[0] - 6.4, c[1] + 2)], BAND, .66, 1)
            a.stroke([(knee[0] - 2, knee[1] + 6), (knee[0] + 2, knee[1] + 9)], .9, tuple(RED[2]))
        # Ủng cổ lông.
        a.plate([(foot[0] - 12, foot[1]), (foot[0] - 12, foot[1] - 4), (foot[0] - 6, foot[1] - 8), (foot[0] - 5.5, foot[1] - 14), (foot[0] + 5.6, foot[1] - 14), (foot[0] + 6, foot[1])], BOOT, .55, 2.4)
        a.ellipse(foot[0], foot[1] - 14, 7, 2.6, FUR)

    def arm(root, hand, colors, bend, front):
        elbow = joint(root, hand, 16, 15, bend)
        a.limb(root, elbow, 6.6, 5.4, colors)
        a.limb(elbow, hand, 5.6, 4.6, colors)
        cuff = math.atan2(hand[1] - elbow[1], hand[0] - elbow[0])
        a.plate([turn(q, cuff, elbow) for q in [(5, -5.6), (13, -5), (13, 5), (5, 5.6)]], BOOT if front else SHADE, .5, 1.5)
        a.ellipse(*along(hand, cuff, 2.6), 4, 3.6, SKIN)

    # Hai rễ quấn xoắn quanh người. Đoạn vòng ra sau lưng vẽ trước thân, đoạn vắt ngang ngực vẽ sau.
    sway = math.sin(p['wave']) * .8
    coil = [((-22, 21), (22, 7)), ((-20, 0), (21, -11)), ((-20, -18), (19, -29))]
    if p['bound']:
        for k, (left, right) in enumerate(coil):
            before = (-31, 40) if k == 0 else coil[k - 1][1]
            tube(a, [at(*before), at((before[0] + left[0]) / 2 + (-4 if k == 0 else 0), (before[1] + left[1]) / 2 - 1), at(*left)], 4.8 - k * .5, 4.6 - k * .5, SHADOW)
        tube(a, [at(33, 42), at(29, 34), at(20, 29)], 4.4, 4.2, SHADOW)

    foot_near, foot_far = (55 + p['x'] + p['near'][0], FOOT + p['near'][1]), (75 + p['x'] + p['far'][0], FOOT - 1 + p['far'][1])
    grip = at(*[p['grip'][0], p['grip'][1] - 32]) if not p['bound'] else None
    if p['bound']:
        a.limb(shoulder_far, at(20, -14), 6, 5, SHADE)
    elif p['staff']:
        # Gậy là khúc cọc gãy vót tạm, đầu gậy buộc dải vải đỏ.
        top, end = (grip[0] + 3, grip[1] - 36), (grip[0] - 2 + p.get('plant', 0), FOOT + 1)
        a.limb(top, end, 2.6, 2.2, WOOD)
        a.plate([(top[0] - 3, top[1] + 9), (top[0] + 4, top[1] + 8), (top[0] + 5, top[1] + 13), (top[0] - 3, top[1] + 14)], RED, .6, 1)
        a.plate([(top[0] + 3, top[1] + 11), (top[0] + 13, top[1] + 15 + math.sin(p['wave']) * 2), (top[0] + 11, top[1] + 21), (top[0] + 3, top[1] + 15)], RED, .5, 1)
    leg((hip[0] + 6, hip[1] + 1), foot_far, PANTS, False, 1)
    leg((hip[0] - 5, hip[1] + 1), foot_near, PANTS, True, 1)
    if not p['bound']:
        arm(shoulder_far, grip, SHADE, -1, False)

    # Áo tuần: vạt dài tới gối, sờn và rách mép.
    hem = 24 if not p['kneel'] else 18
    s = math.sin(p['wave']) * 1.2
    a.plate(body((-15, -34), (-17, -14), (-15, -2), (-20 - s, hem - 5), (-15 - s, hem - 2), (-12, hem + 2), (-6, hem - 2), (-1, hem + 3), (5, hem - 1), (10, hem + 2), (16 + s, hem - 3), (21 + s, hem - 6), (15, -2), (17, -14), (17, -34), (8, -39), (-7, -39)), CLOTH, .52, 4.5, grain=.16, seed=4, slope=.24)
    a.plate(body((-3, -38), (8, -39), (6, -16), (5, 0), (8, hem), (-1, hem + 2), (-3, 0), (-6, -18)), SHADE, .56, 2.5, grain=.1, seed=8)
    a.stroke(body((-6, -36), (4, -18), (4, -4)), .8, tuple(TRIM[3]))
    a.stroke(body((-13, 4), (-15, hem - 6)), .6, tuple(CLOTH[1]))
    a.stroke(body((12, 4), (14, hem - 6)), .6, tuple(CLOTH[1]))
    # Đai da, túi và lệnh bài đội tuần.
    a.plate(body((-17, -6), (-16, 1), (0, 3), (16, 1), (17, -6), (0, -4)), BOOT, .5, 1.8)
    a.plate(body((-4, -6), (4, -6), (4, 3), (-4, 3)), TRIM, .66, 1.6)
    a.plate(body((-13, 0), (-6, 1), (-6, 10), (-10, 13), (-14, 9)), WOOD, .6, 1.8)
    a.stroke(body((-11.6, 5), (-8, 6)), .6, tuple(TRIM[3]))
    # Cổ lông và khăn đỏ.
    for k, (u, v, r) in enumerate(((-13, -36, 5.4), (-7, -39, 5.6), (0, -37, 5.4), (7, -39, 5.8), (14, -36, 5.6))):
        a.ellipse(*at(u, v), r, r * .78, FUR, rough=.5, seed=k)
    a.plate(body((-10, -40), (0, -36), (11, -41), (9, -34), (0, -30), (-9, -34)), RED, .58, 2)
    a.plate(body((-7, -35), (-2, -33), (-5, -20 + s), (-11, -22 + s)), RED, .56, 1.6)

    neck = at(0, -40)
    look = p['lean'] * .4 + p['head']
    skull = along(neck, -math.pi / 2 + look * .8 - .06, 13)
    face = lambda *pts: [turn(q, look, skull) for q in pts]
    a.limb(neck, skull, 5, 5, SKIN)
    # Tóc sau và búi.
    a.ellipse(*face((3, -3))[0], 14.5, 14, HAIR)
    a.ellipse(*face((5, -18))[0], 6, 5.4, HAIR)
    a.plate(face((1, -14.5), (10, -14), (9.4, -11.6), (1.4, -12)), RED, .6, 1)
    a.plate(face((11, -2), (17, 2), (15, 12), (10, 9)), HAIR, .5, 2)
    a.plate(face((-12, -4), (-12.4, 3), (-9, 10), (-3, 13), (4, 10.6), (8, 4), (8, -5), (0, -9), (-8, -9)), SKIN, .68, 3)
    a.ellipse(*face((8.6, 2))[0], 2.8, 3.4, SKIN)
    # Tóc mái và băng trán thấm máu.
    a.plate(face((-13, -5), (-13, -11), (-5, -16), (6, -15), (13, -9), (12, -4), (7, -8), (-3, -8.4)), HAIR, .56, 2)
    a.plate(face((-13, -7.6), (-12.8, -3.8), (8.6, -4.6), (12, -7.8)), BAND, .72, 1)
    a.stroke(face((-6, -6), (-3, -5.4)), 1.3, tuple(RED[2]))
    a.plate(face((-8, -9), (-4, -9), (-5.4, -1)), HAIR, .5, 1)
    ink = (34, 22, 30)
    if p['eyes'] > .5:
        for x in (-8.2, .6):
            a.ellipse(*face((x, .6))[0], 1.7, 2.2, ramp('1b1218 2c1d22 4b2f2b'), edge=False)
            a.stroke(face((x - .7, -.3), (x - .4, -.4)), .5, (255, 246, 230))
    else:
        for x in (-8.2, .6):
            a.stroke(face((x - 2, .8), (x, 1.8), (x + 2, .9)), .55, ink)
    a.stroke(face((-10.6, -2.8), (-6.2, -2.4)), .6, ink)
    a.stroke(face((-1.4, -2.4), (3.2, -3)), .6, ink)
    a.stroke(face((-4.6, 2.4), (-5.8, 4.8), (-4.4, 5)), .45, tuple(SKIN[1]))
    a.stroke(face((-6.4, 8), (-3.8, 7.4), (-1.4, 8)), .5, tuple(SKIN[0]))
    for x, y in ((-8.4, 8.4), (-6, 10.4), (-3, 11.2), (0, 10.4), (3, 8.6), (5, 6)):
        a.stroke(face((x, y), (x + .6, y + .4)), .5, (112, 78, 66))
    a.stroke(face((3.4, 2.6), (5.4, 5.2)), .6, tuple(RED[2]))

    if p['bound']:
        a.limb(shoulder, at(-19, -12), 6.4, 5.4, CLOTH)
        for k, (left, right) in enumerate(coil):
            mid = ((left[0] + right[0]) / 2 - 2, (left[1] + right[1]) / 2 + 3.4 + sway)
            r = 4.6 - k * .5
            tube(a, [at(*left), at(*mid), at(*right)], r, r - .3, VINE)
            for t, side in ((.22, -1), (.5, 1), (.8, -1)):
                u, v = left[0] + (right[0] - left[0]) * t, left[1] + (right[1] - left[1]) * t + 3 * math.sin(t * math.pi)
                a.plate([turn(q, side * 1.4 - .3, at(u, v + side * r * .7)) for q in [(-1, -1.7), (5.4, 0), (-1, 1.7)]], BARK, .85, 1)
        # Ngọn rễ thứ hai siết ngang ống chân.
        tube(a, [at(20, 29), at(2, 33 + sway), at(-20, 25)], 4.2, 3.2, BARK)
        tube(a, [at(19, -29), at(24, -36), at(21, -43 + sway), at(15, -43)], 3.2, 1.2, VINE)
    else:
        arm(shoulder, at(p['hand'][0], p['hand'][1] - 32), CLOTH, 1, True)
    a.alpha[a.y > FOOT + 2] = False
    a.outline()
    return a.image(2)


def limp(i):
    # Chân trái đau: bước ngắn, dồn sức vào gậy rồi mới kéo chân theo.
    t = i / 6 * math.tau
    s, c = math.sin(t), math.cos(t)
    return dict(near=(-7 * c, -max(0, 2.4 * s)), far=(8 * c, -max(0, -5 * s)), down=1.2 + 1.6 * max(0, s), lean=-.1 - .05 * max(0, s),
                head=.05, hand=(-14 + 2 * c, 25), grip=(17 - 3 * c, 11 + s), plant=-5 * c, wave=t, x=0)


POSES = [
    dict(bound=True, eyes=0, head=-.24, lean=-.06, down=2, wave=0), dict(bound=True, eyes=0, head=-.18, lean=-.05, down=1.4, wave=1.4),
    dict(hand=(-9, 29), lean=-.04, wave=.3), dict(hand=(-9, 29.6), lean=-.05, down=.8, wave=1.2, head=.02),
    dict(kneel=True, down=16, near=(-8, 0), far=(10, 0), lean=-.2, head=-.12, eyes=0, hand=(-12, 30), grip=(15, 2), wave=.6), None,
    *[limp(i) for i in range(6)]
]


def portrait():
    # Chân dung hội thoại: cùng nét vẽ, phóng lớn phần đầu và vai.
    zoom = 2.05
    return person(dict(hand=(-6, 40), staff=True, wave=.4, head=.03), (112, 112), zoom, (56 - 62 * zoom, 60 - 48 * zoom))


def main():
    images = bake([*[(person, (pose or POSES[2],)) for pose in POSES], (portrait, ())])
    bust = images.pop()
    sheet = Image.new('RGBA', (256 * 6, 288 * 2))
    for i, image in enumerate(images):
        if POSES[i]:
            sheet.paste(image, (i % 6 * 256, i // 6 * 288))
    if len(sys.argv) > 1:
        back = Image.new('RGBA', sheet.size, (60, 104, 102, 255))
        back.alpha_composite(sheet)
        back.alpha_composite(bust, (1290, 30))
        back.convert('RGB').save(Path(sys.argv[1]) / 'mac-tam.png')
        return
    sheet.save(ROOT / 'assets/story/mac-tam.webp', lossless=True, method=6)
    bust.save(ROOT / 'assets/ui/npc-dialogue/patrol.webp', lossless=True, method=6)


if __name__ == '__main__':
    main()
