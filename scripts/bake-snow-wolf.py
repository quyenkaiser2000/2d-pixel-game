"""Tuyết Lang Vương (Hồi II): đổi sắc bộ hình Huyết Nha Lang Vương của tháp sang lông trắng, bờm băng, mắt lam.
Chạy: python3 scripts/bake-snow-wolf.py"""
from pathlib import Path
import colorsys
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'assets/tower/huyet-nha-lang-vuong'
TARGET = ROOT / 'assets/story/tuyet-lang-vuong'
SHEETS = ['guardian', 'directions', 'stride', 'idle', 'attacks', 'pack']
FUR = np.array([[14, 24, 44], [36, 60, 92], [84, 122, 160], [148, 184, 212], [206, 228, 240], [250, 254, 255]], float)
GLOW = np.array([[8, 40, 84], [18, 100, 168], [52, 172, 232], [150, 226, 255], [240, 255, 255]], float)


def ramp(colors, tone):
    at = np.clip(tone, 0, 1) * (len(colors) - 1)
    low = np.floor(at).astype(int)
    high = np.minimum(low + 1, len(colors) - 1)
    part = (at - low)[..., None]
    return colors[low] * (1 - part) + colors[high] * part


def recolor(path):
    image = np.asarray(Image.open(path).convert('RGBA')).astype(float)
    rgb, alpha = image[..., :3], image[..., 3:]
    light = rgb @ np.array([.3, .59, .11]) / 255
    top, low = rgb.max(-1), rgb.min(-1)
    strength = np.where(top > 0, (top - low) / np.maximum(top, 1), 0)
    # Vết máu, mắt và vân đỏ rực thành băng lam; phần lông xám đen nâng sáng thành lông tuyết.
    red = np.clip((rgb[..., 0] - np.maximum(rgb[..., 1], rgb[..., 2])) / 90, 0, 1) * np.clip(strength * 1.6 - .5, 0, 1)
    fur = ramp(FUR, np.clip(light * 1.55 + .06, 0, 1) ** .82)
    glow = ramp(GLOW, np.clip(light * 1.7 + .12, 0, 1))
    mixed = fur * (1 - red[..., None]) + glow * red[..., None]
    return Image.fromarray(np.concatenate([mixed, alpha], -1).round().astype(np.uint8), 'RGBA')


TARGET.mkdir(parents=True, exist_ok=True)
for name in SHEETS:
    recolor(SOURCE / f'{name}.webp').save(TARGET / f'{name}.webp', quality=86, alpha_quality=90, method=6)
    print(name, (TARGET / f'{name}.webp').stat().st_size)
# Hai dáng thu mình cho con sói nằm giữ hộp trên bản đồ chung: hàng thứ hai của tấm dáng đứng.
idle = Image.open(TARGET / 'idle.webp')
idle.crop((0, 256, 512, 512)).save(TARGET / 'canh-giu.webp', quality=88, alpha_quality=92, method=6)
print('canh-giu', (TARGET / 'canh-giu.webp').stat().st_size)
