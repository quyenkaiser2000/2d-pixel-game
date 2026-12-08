"""Pack six complete, newly illustrated reaction sheets into the game atlas.

Pass a directory containing thanh-van.png, nu-kiem-tu.png, nguyet-hoa.png,
truc-anh.png, lam-phong.png and the-tu.png. Each image has six separate poses
on a magenta matte. Requires Pillow, NumPy and SciPy for this offline step.
"""
from argparse import ArgumentParser
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import find_objects, label

WIDTH, HEIGHT, DENSITY = 96, 64, 2
ANCHOR = (42, 55)
FILES = (
    ("thanh-van.png", 43),
    ("nu-kiem-tu.png", 40),
    ("nguyet-hoa.png", 40),
    ("truc-anh.png", 43),
    ("lam-phong.png", 43),
    ("the-tu.png", 41),
)
# Fractions of each complete sprite's width at the grounded foot or hip.
ROOTS = (.36, .33, .34, .56, .55, .50)


def figures(path):
    rgb = np.asarray(Image.open(path).convert("RGB")).astype(np.int16)
    red, green, blue = rgb.transpose(2, 0, 1)
    matte = (red > 145) & (green < 116) & (blue > 143) & ((red+blue)/2-green > 110)
    numbered, _ = label(~matte)
    areas = np.bincount(numbered.ravel())
    boxes = [(cell, i) for i, cell in enumerate(find_objects(numbered), 1)
             if areas[i] > rgb.shape[0]*rgb.shape[1]*.006]
    if len(boxes) != 6:
        raise ValueError(f"{path.name}: expected six complete sprites, found {len(boxes)}")
    # Row order remains stable even for the short, fully prone third drawing.
    rows = sorted(boxes, key=lambda pair: pair[0][0].start)
    for row in (rows[:3], rows[3:]):
        for bounds, index in sorted(row, key=lambda pair: pair[0][1].start):
            pixels = rgb[bounds].astype(np.uint8)
            alpha = np.where(numbered[bounds] == index, 255, 0).astype(np.uint8)
            yield Image.fromarray(np.dstack((pixels, alpha)), "RGBA")


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("art", type=Path)
    args = parser.parse_args()
    width, height = WIDTH*DENSITY, HEIGHT*DENSITY
    atlas = Image.new("RGBA", (width*len(ROOTS), height*len(FILES)))
    for row, (filename, base_height) in enumerate(FILES):
        frames = list(figures(args.art/filename))
        scale = base_height*DENSITY/frames[0].height
        for column, (frame, root) in enumerate(zip(frames, ROOTS, strict=True)):
            w,h = (round(dimension*scale) for dimension in frame.size)
            frame = frame.resize((w,h), Image.Resampling.LANCZOS)
            x,y = round(ANCHOR[0]*DENSITY-w*root), ANCHOR[1]*DENSITY-h+1
            if not (0 <= x and x+w <= width and 0 <= y and y+h <= height):
                raise ValueError(f"{filename}: pose {column+1} exceeds its cell")
            atlas.paste(frame, (column*width+x, row*height+y))
    assets = Path(__file__).resolve().parents[1]/"assets"/"characters"
    atlas.save(assets/"pvp-hit-poses.webp", lossless=True, method=6)


if __name__ == "__main__":
    main()
