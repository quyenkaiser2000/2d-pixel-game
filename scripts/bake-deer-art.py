"""Pack the painted deer frames, stable saddle landmarks and ground effect artwork."""

import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from scipy.ndimage import binary_dilation, binary_erosion, find_objects, label

ART = Path("assets/mounts")
SOURCE = Path("art-source/mounts/deer-source")
STAGES = ("son-loc", "linh-loc", "bach-loc", "van-loc", "tien-loc")
HEIGHTS = (70, 77, 92, 98, 111)
REFERENCE_SADDLES = {
    "van-loc": (744, 564),
    "tien-loc": (608, 546),
}
DIAGONAL_SADDLES = {
    "van-loc": ((1007, 281), (382, 906), (1015, 907)),
    "tien-loc": ((940, 274), (315, 895), (929, 896)),
}
REAR_DIAGONAL_SADDLES = {
    "van-loc": ((418, 287), (1057, 287), (425, 908), (1052, 918)),
    "tien-loc": ((359, 247), (979, 247), (361, 869), (975, 880)),
}
# Painted saddle positions in the four keys of each front, diagonal, side and rear-diagonal view.
SEATS = (
    (((183,95),(479,94),(779,94),(1080,95)),((169,338),(466,335),(775,337),(1072,339)),
     ((170,571),(474,568),(782,573),(1086,572)),((183,812),(480,807),(785,802),(1093,812))),
    (((180,97),(474,97),(775,97),(1080,97)),((164,330),(458,330),(764,331),(1067,334)),
     ((170,563),(476,564),(784,565),(1090,565)),((181,806),(481,803),(788,801),(1095,807))),
    (((182,106),(470,107),(783,108),(1096,108)),((169,345),(461,343),(775,342),(1084,346)),
     ((176,566),(477,565),(785,565),(1102,566)),((182,806),(482,805),(793,804),(1106,805))),
    (((347,264),(971,266),(344,887),(973,892)),(),
     ((395,280),(1023,280),(394,911),(1024,914)),()),
    (((223,166),(585,166),(950,167),(1313,167)),(),
     ((218,503),(563,502),(931,498),(1290,510)),()),
)


def remove_key(image):
    rgb = np.array(image.convert("RGB"), dtype=np.int16)
    red, green, blue = np.moveaxis(rgb, -1, 0)
    neighbors = np.ones((3, 3))
    green_background = np.count_nonzero((green - red > 90) & (green - blue > 90)) > red.size / 3
    if green_background:
        key = (green > 185) & (green - red > 100) & (green - blue > 90)
        possible_matte = (green - red > 48) & (green - blue > 44) & (red + blue < 210)
    else:
        key = (red > 214) & (blue > 190) & (green < 115) & (red - green > 100)
        possible_matte = (red - green > 49) & (blue - green > 51) & (abs(red - blue) < 69)
    # Remove mixed matte pixels only beside the backdrop so the violet coat and jade survive.
    for _ in range(2):
        key |= binary_dilation(key, structure=neighbors) & possible_matte
    alpha = ~key
    edges = alpha & ~binary_erosion(alpha, structure=neighbors)
    if green_background:
        spill = edges & (green - np.maximum(red, blue) > 22)
        green[spill] = np.minimum(green[spill], np.maximum(red[spill], blue[spill]) + 23)
    else:
        spill = edges & (red - green > 22) & (blue - green > 26) & (abs(red - blue) < 72)
        red[spill] = np.minimum(red[spill], green[spill] + 17)
        blue[spill] = np.minimum(blue[spill], green[spill] + 29)
    rgb[key] = 0
    return np.dstack((rgb, alpha * 255)).astype(np.uint8)


def frame_rows(path, rows, columns=4):
    pixels = remove_key(Image.open(path))
    groups, _ = label(pixels[:, :, 3] > 0, structure=np.ones((3, 3)))
    areas = np.bincount(groups.ravel())
    areas[0] = 0
    bounds = find_objects(groups)
    components = sorted(np.argsort(areas)[-rows * columns:],
                        key=lambda i: bounds[i - 1][0].start + bounds[i - 1][0].stop)
    if min(areas[i] for i in components) < 1200:
        raise ValueError(f"Expected {rows * columns} complete silhouettes in {path}")
    frames = []
    for row in range(rows):
        strip = sorted(components[row * columns:(row + 1) * columns],
                       key=lambda i: bounds[i - 1][1].start)
        poses = []
        for i in strip:
            yy, xx = bounds[i - 1]
            # A crown jewel may float in the gap between the antlers.
            sl = (slice(max(0, yy.start - 5), yy.stop), xx)
            art = pixels[sl].copy()
            labels = groups[sl]
            threshold = (labels == i) | ((areas[labels] > 12) & (areas[labels] < 1000))
            art[~threshold] = 0
            poses.append((Image.fromarray(art), xx.start, sl[0].start))
        frames.append(poses)
    return frames


def reference_pose(stage):
    image = Image.open(SOURCE / (stage + "-reference.webp")).convert("RGBA")
    alpha = image.getchannel("A").point(lambda value: value if value >= 24 else 0)
    image.putalpha(alpha)
    bounds = alpha.getbbox()
    return image.crop(bounds), bounds[0], bounds[1]


def quadrant_poses(path):
    pixels = remove_key(Image.open(path))
    height, width = pixels.shape[:2]
    row = []
    for x, y in [(0, 0), (width // 2, 0), (0, height // 2), (width // 2, height // 2)]:
        image = Image.fromarray(pixels[y:y + height // 2, x:x + width // 2])
        bounds = image.getbbox()
        if bounds is None:
            raise ValueError(f"Missing gallop key in {path} at {x},{y}")
        row.append((image.crop(bounds), x + bounds[0], y + bounds[1]))
    return row


def reduce_pose(pose, saddle):
    image, x, y = pose
    reduced = ImageOps.contain(image, (640, 640), Image.Resampling.NEAREST)
    sx, sy = saddle
    return reduced, ((sx - x) * reduced.width / image.width, (sy - y) * reduced.height / image.height)


def rear_saddle(pose):
    image, x, y = pose
    data = np.asarray(image)
    row = round(image.height * .40)
    # The broad solid band at the upper back centers the rider between the two tracks.
    occupied = np.where(data[row, :, 3])[0]
    center = (occupied[0] + occupied[-1]) / 2 if len(occupied) else image.width / 2
    return x + center, y + row


def foreground(image, view, saddle_x, saddle_y):
    if view >= 3:
        return None
    pixels = np.array(image)
    yy, xx = np.indices(pixels.shape[:2])
    if view == 0:
        mask = ((abs(xx - saddle_x) <= image.width * .21) &
                (yy > image.height * .25) & (yy < saddle_y + image.height * .11))
    else:
        # Let the front of the neck pass in front of the rider, leaving the near boot visible.
        mask = (xx > saddle_x + image.height * (.13 if view == 1 else .15)) & (yy < saddle_y + image.height * .13)
    pixels[~mask] = 0
    result = Image.fromarray(pixels)
    bounds = result.getbbox()
    return (result.crop(bounds), bounds) if bounds else None


def pack_stage(rank, stage, back_row):
    if stage == "van-loc":
        # Both axes use turnarounds of the same reference as the diagonal and rear art.
        front, side = (
            [pose for row in frame_rows(SOURCE / (stage + suffix), 2, 2) for pose in row]
            for suffix in ("-front.webp", "-profile.webp")
        )
        poses = [front, [], side, [], back_row]
    elif stage == "tien-loc":
        front, side, _ = frame_rows(SOURCE / (stage + ".webp"), 3)
        poses = [front, [], side, [], back_row]
    else:
        poses = frame_rows(SOURCE / (stage + ".webp"), 5)
        if back_row is not None:
            poses[4] = back_row
    anchors = [list(row) for row in SEATS[rank]] + [[rear_saddle(pose) for pose in poses[4]]]
    if stage in REFERENCE_SADDLES:
        poses[1] = quadrant_poses(SOURCE / (stage + "-gallop.webp"))
        poses[1][0] = reference_pose(stage)
        anchors[1] = (REFERENCE_SADDLES[stage], *DIAGONAL_SADDLES[stage])
        poses[3] = quadrant_poses(SOURCE / (stage + "-rear-diagonal.webp"))
        anchors[3] = REAR_DIAGONAL_SADDLES[stage]
    parts = []
    frames = []
    next_y = 1
    for view, row in enumerate(poses):
        registered = [reduce_pose(pose, saddle) for pose, saddle in zip(row, anchors[view])]
        neutral, (_, neutral_saddle_y) = registered[0]
        neutral_scale = HEIGHTS[rank] / neutral.height
        near_y = next_y + max(art.height for art, _ in registered) + 1
        next_x = 1
        next_near_x = 1
        last_y = near_y
        packed = []
        for key, (art, (sx, sy)) in enumerate(registered):
            if not (0 <= sx < art.width and 0 <= sy < art.height):
                raise ValueError(f"Saddle outside painted frame {stage} {view} {key}")
            scale = neutral_scale
            if view == 1 and stage in REFERENCE_SADDLES:
                scale *= neutral_saddle_y / sy
            left = -sx * scale
            top = -art.height * scale - (0, 3, 6, 0)[key]
            seat_y = top + sy * scale
            parts.append((art, next_x, next_y))
            layer = foreground(art, view, sx, sy)
            near = None
            if layer:
                image, (dx, dy, _, _) = layer
                parts.append((image, next_near_x, near_y))
                near = [next_near_x, near_y, image.width, image.height,
                        round(left + dx * scale, 2), round(top + dy * scale, 2)]
                next_near_x += image.width + 1
                last_y = max(last_y, near_y + image.height + 1)
            body = [next_x, next_y, art.width, art.height, round(left, 2), round(top, 2)]
            next_x += art.width + 1
            packed.append([round(seat_y, 2), round(scale, 4), body, near])
        frames.append(packed)
        next_y = last_y
    atlas = Image.new("RGBA", (max(x + image.width + 1 for image, x, _ in parts), next_y))
    for image, x, y in parts:
        atlas.paste(image, (x, y))
    atlas.save(ART / (stage + "-body.webp"), lossless=True, method=5)
    # The mounted preview uses the atlas, and the portrait is the fallback and slot icon.
    portrait = poses[1][0][0]
    size = 512 if stage in REFERENCE_SADDLES else 320
    image = Image.new("RGBA", (size, size))
    portrait = ImageOps.contain(portrait, (size - 24, size - 16), Image.Resampling.NEAREST)
    image.paste(portrait, ((size - portrait.width) // 2, (size - portrait.height) // 2))
    image.save(ART / (stage + "-portrait.webp"), lossless=True)
    return frames


def bake_effects():
    image = Image.open(SOURCE / "footfalls.webp").convert("RGB")
    width, height = 160, 128
    atlas = Image.new("RGBA", (4 * width, 5 * height))
    for row in range(5):
        for key in range(4):
            effect = image.crop((round(key * image.width / 4), round(row * image.height / 5),
                                 round((key + 1) * image.width / 4), round((row + 1) * image.height / 5)))
            rgb = np.array(effect, dtype=np.float32)
            alpha = np.clip((rgb.max(axis=2) - 22) / 169, 0, 1)
            ink = np.clip(rgb / np.maximum(alpha[:, :, None], .44), 0, 255)
            ink[alpha == 0] = 0
            effect = Image.fromarray(np.dstack((ink, alpha * 255)).round().astype(np.uint8))
            effect = effect.resize((width, height), Image.Resampling.LANCZOS)
            atlas.paste(effect, (key * width, row * height))
    atlas.save(ART / "deer-effects.webp", lossless=True, method=5)


if __name__ == "__main__":
    rear = frame_rows(SOURCE / "rear-early.webp", 5)[:2] + [None] + frame_rows(SOURCE / "rear-advanced.webp", 2)
    frames = [pack_stage(i, name, rear[i]) for i, name in enumerate(STAGES)]
    with Path("src/characters/deer-sprite-frames.js").open("w") as file:
        file.write("// Generated by scripts/bake-deer-art.py. Each frame: seat Y, source scale, body, front layer.\n")
        file.write("export const deerSpriteFrames=[\n")
        for stage in frames:
            file.write("  " + json.dumps(stage, separators=(",", ":")) + ",\n")
        file.write("];\n")
    bake_effects()
