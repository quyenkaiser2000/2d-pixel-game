"""Vẽ lại hình của Kiếm Trủng: python3 scripts/bake-sword-tomb.py
Boss Vạn Kiếm Khôi (6 dải động tác), quái, ảnh nhỏ và tranh bìa bí cảnh."""
import math
from pathlib import Path

import numpy as np
from PIL import Image
from pixel_kit import Art, along, bake, ramp, smooth_noise, strip, turn
from sword_props import frames as prop_list
from sword_golem import CLOTH, CORE, GOLD, GRIP, OLD, PAPER, POSES, REST, STEEL, golem

ROOT = Path(__file__).resolve().parents[1] / 'assets'
RUST = ramp('1c1217 38211f 5c3529 844f33 a9713f c99a5c')
BONE = ramp('241d22 4a4038 7b6c56 aa9975 d3c59b f1e8c6')
VOID = ramp('0b0c17 15182a 232941 37405e 52607f 7c8ca3')
GHOST = ramp('0d3a4d 13707f 27b0b3 73e6d6 d3fff0')
BRONZE = ramp('1f1713 3b2a1c 5f452a 88683a b39050 dcc27c')
WINE = ramp('190f22 321a3d 53295c 7a3f79 a35f92 cf90b0')

KNIGHT = dict(swords=0, blade=78, wide=17, iron=RUST, dark=VOID, gold=GOLD, cloth=CLOTH, tag=False)
WARDEN = dict(swords=5, blade=92, wide=25, iron=BRONZE, dark=VOID, gold=GOLD, cloth=WINE, tag=True)


def wraith():
    """Tàn Kiếm Linh: kiếm gãy bay trong lửa hồn."""
    a = Art(96, 100)
    for k, (x, y, r) in enumerate([(50, 74, 13), (62, 80, 9), (72, 88, 6), (40, 80, 8), (31, 89, 5), (52, 60, 15), (47, 45, 11)]):
        a.ellipse(x, y, r, r * 1.15, GHOST, rough=.8, seed=k, gain=.8, edge=False)
    a.blade((49, 60), -math.pi / 2 - .16, 54, 15, STEEL, rust=.25, seed=4, tip=.12, chip=.7)
    for x, y, ang in ((33, 27, -2.2), (64, 20, -1.0), (25, 47, -2.7), (72, 40, -.5)):
        a.blade((x, y), ang, 13, 6, STEEL, seed=x, tip=.6, groove=False)
    a.plate([(26, 60), (34, 53), (49, 57), (64, 52), (73, 58), (66, 67), (49, 66), (32, 68)], GOLD, .55, 3)
    a.limb((50, 66), (55, 86), 4.2, 3.6, GRIP)
    a.ellipse(56, 90, 5, 5, GOLD)
    a.ellipse(41, 60.5, 5, 3.4, CORE, angle=.25, glow=True)
    a.ellipse(57, 60, 5, 3.4, CORE, angle=-.25, glow=True)
    a.ellipse(41, 60.8, 1.8, 2.2, VOID, edge=False)
    a.ellipse(57, 60.3, 1.8, 2.2, VOID, edge=False)
    a.outline()
    return a.image(2)


def husk():
    """Thiết Thi: xác giáp gỉ khom lưng kéo kiếm mẻ."""
    a = Art(104, 100)
    a.blade((70, 34), -.7, 34, 6, OLD, rust=.5, seed=2)
    a.blade((64, 30), -1.25, 30, 6, OLD, rust=.5, seed=3)
    a.limb((60, 66), (68, 80), 6, 5, BONE)
    a.limb((68, 80), (64, 95), 5, 4, BONE)
    a.limb((66, 38), (79, 54), 6.5, 5, RUST)
    a.limb((79, 54), (74, 70), 4.6, 4, BONE)
    a.plate([(54, 60), (73, 60), (77, 80), (70, 74), (65, 84), (59, 74), (52, 82)], CLOTH, .42, 2.4, grain=.3)
    a.limb((50, 66), (41, 79), 7, 5.6, RUST)
    a.limb((41, 79), (45, 95), 5.4, 4.4, BONE)
    a.plate([(37, 74), (46, 73), (48, 84), (43, 91), (37, 86)], RUST, .6, 2.4)
    for x in (43, 62):
        a.plate([(x - 11, 98), (x - 9, 93), (x + 3, 91), (x + 5, 98)], RUST, .5, 2)
    a.plate([(42, 34), (58, 25), (74, 31), (76, 50), (68, 66), (50, 67), (40, 54)], RUST, .5, 4.4, grain=.34, seed=5, slope=.2)
    for y in (45, 52, 59):
        a.stroke([(43, y), (54, y + 2), (66, y - 1)], .8, (28, 18, 23))
    a.ellipse(36, 32, 12, 13, BONE)
    a.plate([(24, 30), (29, 18), (41, 15), (49, 24), (49, 32), (38, 28)], RUST, .6, 3, grain=.2)
    a.blade((41, 17), -1.1, 16, 5, RUST, tip=.6)
    a.ellipse(29, 33, 3.6, 3, VOID, edge=False)
    a.ellipse(29, 33.4, 1.7, 1.6, GHOST, edge=False, glow=True)
    a.plate([(26, 40), (38, 41), (37, 47), (29, 46)], BONE, .45, 1.6)
    a.limb((45, 39), (32, 55), 7.5, 5.6, RUST)
    a.limb((32, 55), (20, 66), 5, 4, BONE)
    a.sword((18, 70), 2.42, 38, 9, OLD, RUST, GRIP, rust=.55, seed=9, chip=.8)
    a.ellipse(20, 66, 5, 4.6, BONE)
    a.outline()
    return a.image(2)


def beetle():
    """Kiếm Giáp Trùng: vỏ xếp lưỡi kiếm, sừng là mũi kiếm."""
    a = Art(116, 84)
    for k, x in enumerate((44, 62, 80)):
        a.limb((x, 56), (x - 7 + k * 5, 70), 3.8, 3, VOID)
        a.blade((x - 7 + k * 5, 69), 1.9 - k * .32, 13, 5, OLD, tip=.7, groove=False)
    a.ellipse(68, 47, 35, 23, VOID, seed=2)
    for k in range(6):
        ang = -2.5 + k * .33
        a.blade((66 + k * 4, 52 - abs(k - 2) * 1.4), ang, 38 - abs(k - 2.5) * 3.4, 13, STEEL if k % 2 else OLD, rust=.2, seed=k + 3, tip=.45, tone=-.04)
    a.plate([(48, 53), (64, 49), (92, 52), (101, 58), (88, 66), (60, 66)], VOID, .5, 3, grain=.2)
    a.ellipse(36, 53, 15, 13, VOID)
    a.plate([(23, 48), (33, 38), (47, 42), (49, 53), (35, 51)], GOLD, .58, 3)
    a.blade((29, 46), -2.62, 34, 11, STEEL, seed=12, tip=.5)
    a.blade((25, 58), 2.95, 20, 7, STEEL, seed=13, tip=.6)
    a.ellipse(28, 55, 3.6, 2.8, CORE, glow=True)
    a.outline()
    return a.image(2)


def crow():
    """Kiếm Vũ Nha: quạ có lông cánh là lưỡi kiếm."""
    a = Art(124, 96)
    for k in range(5):
        a.blade((72, 40), -.95 + k * .24, 44 - k * 3, 8.5, OLD, rust=.12, seed=k + 30, tip=.5, tone=-.1)
    for k in range(4):
        a.blade((78, 56), .1 + k * .2, 30 - k * 2, 7.5, OLD, seed=k + 40, tip=.5)
    for x in (58, 68):
        a.limb((x, 66), (x - 2, 79), 2.4, 2, GOLD)
        a.blade((x - 1, 79), 2.7, 9, 4, STEEL, tip=.8, groove=False)
    a.ellipse(64, 52, 21, 15, VOID, angle=.32)
    for k in range(6):
        a.blade((58 + k, 43), -2.35 + k * .27, 47 - abs(k - 1.5) * 4, 9.5, STEEL if k % 2 else VOID, seed=k + 50, tip=.5)
    a.ellipse(56, 45, 9, 8, VOID)
    a.ellipse(40, 44, 12.5, 11, VOID)
    for k in range(3):
        a.blade((44, 36 + k * 2), -.75 + k * .22, 17, 5, STEEL, tip=.7, groove=False)
    a.plate([(30, 42), (12, 49), (28, 52), (33, 48)], GOLD, .62, 2.6)
    a.ellipse(37, 42, 3.4, 3, CORE, glow=True)
    a.ellipse(36.4, 42, 1.2, 1.6, VOID, edge=False)
    a.outline()
    return a.image(2)


def knight():
    return golem(dict(REST, down=2, near=(2.3, 2.75), sword=-2.5, far=(1.0, 2.1)), KNIGHT, .62, (190, 170), (18, 28), 2)


def warden():
    return golem(dict(REST, near=(2.2, 2.55), sword=2.8, core=.8, halo=.2), WARDEN, .92, (300, 236), (24, 34), 2)


ATLAS = [('tan-kiem-linh', wraith), ('thiet-thi', husk), ('kiem-giap-trung', beetle), ('kiem-vu-nha', crow), ('kiem-no', knight), ('thu-mo-tuong', warden)]


def scene():
    """Tranh bìa: đêm trăng trên bãi kiếm, Vạn Kiếm Khôi đứng bên phải."""
    w, h = 627, 208
    y, x = np.mgrid[0:h, 0:w].astype(float)
    sky = ramp('0c1024 141a38 20294f 32406b 4d6188 7a93a8 b4c9c4')
    moon = np.hypot(x - 262, (y - 62)) / 46
    tone = .1 + y / h * .5 + .42 * np.exp(-((moon - .4) / 1.7) ** 2) + .16 * (smooth_noise(x / 46, y / 13, 4) - .5) + np.where((x + y) % 2 == 0, .025, -.025)
    rgb = sky[np.clip((tone * 7), 0, 6).astype(int)]
    disc = moon < 1
    crater = smooth_noise(x / 9, y / 9, 7)
    rgb[disc] = ramp('8fb0b4 c9dccf eef4dd fffdee')[np.clip((.95 - moon * .3 - (crater > .66) * .3) * 4, 0, 3).astype(int)][disc]
    a = Art(w, h)
    a.rgb[:], a.alpha[:] = rgb, True
    for layer, (base, amp, wide, shade) in enumerate([(118, 58, 64, ramp('26335a 2f3e66')), (142, 44, 38, ramp('1b2546 222e52')), (160, 26, 24, ramp('131a34 18213f'))]):
        ridge = base - amp * (smooth_noise(x / wide, 0 * x, layer + 9) - .32) - 9 * smooth_noise(x / 9, 0 * x, layer + 20)
        mask = y > ridge
        a.rgb[mask] = shade[np.where((y - ridge < 5) | (smooth_noise(x / 5, y / 8, layer) > .66), 1, 0)][mask]
    # Cự kiếm cắm trên núi xa.
    for px, py, ang, size, wide in ((78, 176, -1.68, 128, 25), (196, 170, -1.45, 86, 17), (338, 172, -1.66, 104, 20), (20, 176, -1.42, 70, 15)):
        a.blade((px, py), ang, size, wide, ramp('1a2547 26345c 354a74 4d6890 7793b0 a9c6cf'), seed=px, tip=.001, chip=.3)
        top = along((px, py), ang, size)
        a.plate([turn(q, ang, top) for q in [(0, -wide * 1.1), (wide * .4, -wide * 1.1), (wide * .4, wide * 1.1), (0, wide * 1.1)]], ramp('3a2b35 5d4544 8c6a50 b9925e'), .6, 2)
        a.limb(along(top, ang, wide * .4), along(top, ang, wide * 1.7), wide * .22, wide * .2, ramp('1d1830 332a45 4d3d57'))
        a.ellipse(*along(top, ang, wide * 1.8), wide * .32, wide * .32, ramp('3a2b35 6d5148 b9925e'))
    ground = 168 + 9 * smooth_noise(x / 50, 0 * x, 31) + 4 * smooth_noise(x / 11, 0 * x, 32)
    mask = y > ground
    soil = ramp('100f1d 1a1a2b 272a3d 383e50 505a68')
    a.rgb[mask] = soil[np.clip((.62 - (y - ground) / 62 + .34 * (smooth_noise(x / 13, y / 4, 33) - .5)) * 5, 0, 4).astype(int)][mask]
    rng = np.random.default_rng(1201)
    spots = sorted((float(rng.uniform(172, 206)), float(rng.uniform(0, w))) for _ in range(64))
    for k, (py, px) in enumerate(spots):
        if 414 < px < 560 and py < 199:
            continue
        near = (py - 168) / 40
        size, wide = 19 + 34 * near, 3.6 + 4.6 * near
        ang = -math.pi / 2 + float(rng.uniform(-.38, .38))
        steel = STEEL if k % 3 else OLD
        a.blade((px, py), ang, size, wide, steel, rust=.35, seed=k, tip=.001, tone=-.16 + .14 * near)
        top = along((px, py), ang, size)
        a.plate([turn(q, ang, top) for q in [(0, -wide), (wide * .5, -wide), (wide * .5, wide), (0, wide)]], GOLD, .5, 1.4)
        a.limb(along(top, ang, wide * .4), along(top, ang, wide * 1.8), wide * .24, wide * .22, GRIP)
        a.ellipse(px, py + 1, wide * 1.4, wide * .5, soil, edge=False)
        if k % 7 == 0:
            tag = along(top, ang + math.pi, size * .3)
            a.plate([(tag[0] - 3, tag[1]), (tag[0] + 3, tag[1]), (tag[0] + 4, tag[1] + 12), (tag[0] - 2, tag[1] + 13)], PAPER, .7, 1)
    fog = np.clip(1 - np.abs(y - 176) / 20, 0, 1) * np.clip(smooth_noise(x / 58, y / 9, 41) - .42, 0, 1) * 1.1
    a.rgb[:] = (a.rgb * (1 - fog[..., None]) + np.array([126, 168, 178]) * fog[..., None]).astype(np.uint8)
    art = a.image()
    hero = golem(dict(POSES['chi'][3][1][0], x=0, sword=2.96), scale=.9, size=(330, 236), origin=(34, 26), zoom=1)
    art.paste(hero, (340, 208 - 222), hero)
    return art.resize((w * 2, h * 2), Image.Resampling.NEAREST).crop((0, 0, 1254, 415))


def pack(sprites, width):
    """Xếp các hình vào một tấm. Trả về tấm ảnh và [x, y, rộng, cao] của từng hình."""
    order = sorted(range(len(sprites)), key=lambda i: -sprites[i].height)
    spots, x, y, row = [None] * len(sprites), 0, 0, 0
    for i in order:
        w, h = sprites[i].size
        if x + w > width:
            x, y, row = 0, y + row + 2, 0
        spots[i] = [x, y, w, h]
        x, row = x + w + 2, max(row, h)
    sheet = Image.new('RGBA', (width, y + row))
    for sprite, (u, v, _, _) in zip(sprites, spots):
        sheet.paste(sprite, (u, v))
    return sheet, spots


def props():
    """Cảnh vật: một tấm ảnh và bảng khung để src/maps/kiem-trung/scenery.js cắt."""
    jobs = [(draw, (i,)) for _, count, draw in prop_list() for i in range(count)]
    names = [name for name, count, _ in prop_list() for _ in range(count)]
    art, table = [], {}
    for name, image in zip(names, bake(jobs)):
        left, top, right, bottom = image.getbbox()
        art.append((name, image.crop((left, top, right, bottom)), image.width // 2 - left))
    sheet, spots = pack([image for _, image, _ in art], 1024)
    for (name, _, foot), spot in zip(art, spots):
        table.setdefault(name, []).append([*spot, foot])
    save(sheet, ROOT / 'maps/kiem-trung/co-vat.webp')
    lines = ',\n'.join(f"  {name}:{str(rows).replace(' ', '')}" for name, rows in table.items())
    (ROOT.parent / 'src/maps/kiem-trung/atlas.js').write_text(
        '// scripts/bake-sword-tomb.py ghi tệp này. Mỗi khung: x, y, rộng, cao, vị trí chân tính từ mép trái.\n'
        f'export const frames={{\n{lines}\n}};\n')


def save(image, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, lossless=True, quality=90, method=6)


if __name__ == '__main__':
    props()
    jobs = [job for frames in POSES.values() for job in frames]
    art = bake(jobs + [(draw, ()) for _, draw in ATLAS] + [(scene, ())])
    tomb = ROOT / 'maps/kiem-trung'
    for i, name in enumerate(POSES):
        save(strip(art[i * 6:i * 6 + 6]), tomb / f'boss/kiem-khoi-{name}.webp')
    mobs, frames, x = art[len(jobs):-1], {}, 0
    # Quái thường quay sang phải trong game, boss quay sang trái.
    mobs = [m.crop(m.getbbox()).transpose(Image.Transpose.FLIP_LEFT_RIGHT) for m in mobs]
    sheet = Image.new('RGBA', (sum(m.width + 4 for m in mobs), max(m.height for m in mobs)))
    for (name, _), mob in zip(ATLAS, mobs):
        sheet.paste(mob, (x, 0))
        frames[name] = [x, 0, mob.width, mob.height]
        x += mob.width + 4
    save(sheet, tomb / 'yeu-thu.webp')
    print('Khung quái, chép vào tombFrames của render-regional-hunts.js:', frames)
    # Ba dáng nhỏ dùng cho ảnh bí cảnh và khi dải động tác chưa tải xong.
    for i, (name, column) in enumerate((('dung', 0), ('gio', 2), ('chem', 3))):
        pose = art[list(POSES).index(name) * 6 + column]
        save(pose.crop(pose.getbbox()), ROOT / f'maps/trials/kiem-trung-{i}.webp')
    save(art[-1], ROOT / 'ui/dungeons/kiem-trung.webp')
