"""Copy each default costume sword from its front-facing idle cell without recoloring."""
from pathlib import Path

from PIL import Image, ImageDraw

# Masks trace the original weapon outlines, including the visible handle and guard.
SOURCES = {
    "female": ("nu-kiem-tu/mac-dinh.webp",
               [(54,101),(57,101),(57,105),(58,109),(57,111),(54,112),(53,114),
                (36,138),(34,140),(33,138),(34,134),(47,110),(47,106),(49,104),(52,104)]),
    "nguyet-hoa": ("nu-kiem-tu/nguyet-hoa.webp",
                  [(54,100),(56,100),(57,104),(59,109),(57,112),(54,112),(52,116),
                   (36,139),(33,140),(33,137),(35,132),(47,111),(48,109),(46,108),(46,105),(49,103),(52,104)]),
    "truc-anh": ("nu-kiem-tu/truc-anh.webp",
                [(43,98),(46,98),(47,101),(46,104),(44,106),(27,129),
                 (24,132),(21,133),(21,130),(25,125),(40,104),(41,101)]),
    "lam-phong": ("lam-phong/chuyen-dong.webp",
                 [(53,100),(55,100),(55,102),(56,103),(57,104),(57,107),(54,110),(51,114),
                  (48,118),(44,124),(35,135),(32,137),(31,135),(33,130),(40,120),
                  (44,113),(46,109),(47,107),(45,105),(45,102),(50,101)]),
}


def main():
    assets = Path(__file__).resolve().parents[1] / "assets" / "characters"
    output = assets / "costume-swords"
    output.mkdir(exist_ok=True)
    for name, (source, points) in SOURCES.items():
        with Image.open(assets / source) as atlas:
            frame = atlas.convert("RGBA").crop((0, 0, 144, 168))
        mask = Image.new("L", frame.size)
        ImageDraw.Draw(mask).polygon(points, fill=255)
        frame.putalpha(Image.composite(frame.getchannel("A"), Image.new("L", frame.size), mask))
        frame.save(output / f"{name}.png", optimize=True)


if __name__ == "__main__":
    main()
