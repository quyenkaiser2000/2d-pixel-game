"""Bộ vẽ điểm ảnh dùng chung cho các hình dựng bằng code (boss, quái, tranh bìa).
Mỗi khối có mặt nạ, độ sáng 0-1 và một bảng màu tối đến sáng. Ánh sáng từ trên bên trái."""
import math
import numpy as np
from PIL import Image

INK = (13, 11, 24)
LIGHT = (-.52, -.66, .54)


def ramp(text):
    return np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in text.split()], dtype=np.uint8)


def noise(x, y, seed=0):
    v = np.sin(np.floor(x) * 127.1 + np.floor(y) * 311.7 + seed * 74.7) * 43758.5453
    return v - np.floor(v)


def smooth_noise(x, y, seed=0):
    ix, iy = np.floor(x), np.floor(y)
    fx, fy = x - ix, y - iy
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a = noise(ix, iy, seed) * (1 - fx) + noise(ix + 1, iy, seed) * fx
    b = noise(ix, iy + 1, seed) * (1 - fx) + noise(ix + 1, iy + 1, seed) * fx
    return a * (1 - fy) + b * fy


def grow(mask):
    out = mask.copy()
    out[1:] |= mask[:-1]
    out[:-1] |= mask[1:]
    out[:, 1:] |= mask[:, :-1]
    out[:, :-1] |= mask[:, 1:]
    return out


def turn(point, angle, origin=(0, 0)):
    c, s = math.cos(angle), math.sin(angle)
    x, y = point
    return origin[0] + x * c - y * s, origin[1] + x * s + y * c


def along(point, angle, length):
    return point[0] + math.cos(angle) * length, point[1] + math.sin(angle) * length


def joint(a, b, upper, lower, bend):
    """Khớp giữa của tay chân hai đốt nối a với b. bend: 1 hoặc -1, phía gập."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    gap = max(1e-6, min(math.hypot(dx, dy), upper + lower - .01))
    reach = (upper ** 2 - lower ** 2 + gap ** 2) / (2 * gap)
    side = math.sqrt(max(0, upper ** 2 - reach ** 2)) * bend
    ux, uy = dx / math.hypot(dx, dy), dy / math.hypot(dx, dy)
    return a[0] + ux * reach - uy * side, a[1] + uy * reach + ux * side


class Art:
    def __init__(self, w, h, scale=1, origin=(0, 0)):
        """scale: cỡ hình vẽ trên khung, origin: điểm trên khung ứng với gốc tọa độ."""
        self.w, self.h = w, h
        self.rgb = np.zeros((h, w, 3), np.uint8)
        self.alpha = np.zeros((h, w), bool)
        self.lit = np.zeros((h, w), bool)
        self.py, self.px = np.mgrid[0:h, 0:w]
        self.y, self.x = (self.py - origin[1]) / scale, (self.px - origin[0]) / scale

    def put(self, mask, tone, colors, edge=True, dither=.05, glow=False):
        """Dán một khối. edge: viền tối tách khối này với phần đã vẽ bên dưới."""
        if edge:
            rim = grow(mask) & ~mask & self.alpha
            self.rgb[rim] = (np.array(INK) * .55 + colors[0] * .45).astype(np.uint8)
            self.lit[rim] = False
        checker = np.where((self.px + self.py) % 2 == 0, dither, -dither)
        index = np.clip(np.floor((tone + checker) * len(colors)), 0, len(colors) - 1).astype(int)
        self.rgb[mask] = colors[index][mask]
        self.alpha |= mask
        self.lit[mask] = glow

    def ellipse(self, cx, cy, rx, ry, colors, angle=0, rough=0, seed=0, gain=1, **kw):
        c, s = math.cos(angle), math.sin(angle)
        u = ((self.x - cx) * c + (self.y - cy) * s) / rx
        v = (-(self.x - cx) * s + (self.y - cy) * c) / ry
        d = u * u + v * v
        if rough:
            d = d + rough * (smooth_noise(self.x / 5, self.y / 5, seed) - .5)
        z = np.sqrt(np.clip(1 - d, 0, 1))
        nx, ny = u * c - v * s, u * s + v * c
        tone = .42 + .5 * gain * (nx * LIGHT[0] + ny * LIGHT[1] + z * LIGHT[2] - .12)
        self.put(d <= 1, tone, colors, **kw)
        return d <= 1

    def limb(self, a, b, ra, rb, colors, **kw):
        """Đốt tay chân thon dần từ a tới b."""
        dx, dy = b[0] - a[0], b[1] - a[1]
        length = max(1e-6, math.hypot(dx, dy))
        ux, uy = dx / length, dy / length
        t = np.clip(((self.x - a[0]) * ux + (self.y - a[1]) * uy) / length, 0, 1)
        r = ra + (rb - ra) * t
        ox, oy = self.x - a[0] - ux * t * length, self.y - a[1] - uy * t * length
        d = np.hypot(ox, oy) / r
        z = np.sqrt(np.clip(1 - d * d, 0, 1))
        tone = .42 + .5 * (ox / r * LIGHT[0] + oy / r * LIGHT[1] + z * LIGHT[2] - .12)
        self.put(d <= 1, tone, colors, **kw)

    def inside(self, points):
        mask = np.zeros((self.h, self.w), bool)
        n = len(points)
        for i in range(n):
            (x1, y1), (x2, y2) = points[i], points[(i + 1) % n]
            if y1 == y2:
                continue
            cross = (y1 > self.y) != (y2 > self.y)
            mask ^= cross & (self.x < (x2 - x1) * (self.y - y1) / (y2 - y1) + x1)
        return mask

    def plate(self, points, colors, tone=.5, bevel=3, lift=.34, grain=0, seed=0, slope=0, **kw):
        """Tấm giáp hoặc phiến đá: mặt phẳng, mép vát bắt sáng theo hướng."""
        mask = self.inside(points)
        near = np.full((self.h, self.w), 1e9)
        shade = np.zeros((self.h, self.w))
        area = sum(points[i][0] * points[(i + 1) % len(points)][1] - points[(i + 1) % len(points)][0] * points[i][1]
                   for i in range(len(points)))
        flip = 1 if area > 0 else -1
        for i, (x1, y1) in enumerate(points):
            x2, y2 = points[(i + 1) % len(points)]
            dx, dy = x2 - x1, y2 - y1
            length = math.hypot(dx, dy)
            if length < 1e-6:
                continue
            t = np.clip(((self.x - x1) * dx + (self.y - y1) * dy) / length ** 2, 0, 1)
            d = np.hypot(self.x - x1 - t * dx, self.y - y1 - t * dy)
            nx, ny = dy / length * flip, -dx / length * flip
            closer = d < near
            near = np.where(closer, d, near)
            shade = np.where(closer, nx * LIGHT[0] + ny * LIGHT[1], shade)
        value = tone + np.where(near < bevel, shade * lift * (1 - near / bevel * .45), 0)
        if slope:
            ys = [p[1] for p in points]
            value = value - slope * ((self.y - min(ys)) / max(1, max(ys) - min(ys)) - .5)
        if grain:
            value = value + grain * (smooth_noise(self.x / 3.2, self.y / 3.2, seed) - .5)
        self.put(mask, value, colors, **kw)
        return mask

    def stroke(self, points, width, color, glow=False):
        """Nét mảnh trên khối đã vẽ, không lan ra ngoài."""
        for (x1, y1), (x2, y2) in zip(points, points[1:]):
            dx, dy = x2 - x1, y2 - y1
            t = np.clip(((self.x - x1) * dx + (self.y - y1) * dy) / max(1e-6, dx * dx + dy * dy), 0, 1)
            mask = (np.hypot(self.x - x1 - t * dx, self.y - y1 - t * dy) <= width) & self.alpha
            self.rgb[mask] = color
            self.lit[mask] = glow

    def blade(self, hilt, angle, length, width, steel, rust=0, seed=0, tip=.2, chip=0, tone=0, groove=True):
        """Lưỡi kiếm hai mặt vát, mặt trên bắt sáng, có rãnh giữa."""
        c, s = math.cos(angle), math.sin(angle)
        t = ((self.x - hilt[0]) * c + (self.y - hilt[1]) * s) / length
        v = -(self.x - hilt[0]) * s + (self.y - hilt[1]) * c
        half = width / 2 * np.where(t > 1 - tip, np.clip((1 - t) / tip, 0, 1) ** .75, 1 - .1 * t)
        if chip:
            half = half - chip * width * np.clip(smooth_noise(t * length / 4, np.sign(v) + 3, seed) - .6, 0, 1) * 2
        mask = (t >= 0) & (t <= 1) & (np.abs(v) <= np.maximum(half, .35))
        up = v * (1 if c >= 0 else -1) < 0
        value = np.where(up, .74, .4) + tone + .09 * np.sin(t * 9 + seed)
        value = np.where(np.abs(v) > half - max(1, width * .13), value + np.where(up, .24, -.16), value)
        if groove and width >= 6:
            value = np.where((np.abs(v) < width * .07 + .3) & (t < .72), .2, value)
        colors = steel
        self.put(mask, value, colors, dither=.02)
        if rust:
            spots = mask & (smooth_noise(self.x / 3.1, self.y / 3.1, seed + 5) + rust * (1 - np.clip(t, 0, 1)) > 1.02)
            tint = np.where(value > .55, 1, 0)
            self.rgb[spots] = np.array([[92, 50, 38], [150, 86, 52]], np.uint8)[tint][spots]

    def sword(self, tip_from, angle, length, width, steel, trim, grip, rust=0, seed=0, guard=1.0, chip=0, tone=0):
        """Thanh kiếm đủ chuôi. tip_from: chỗ chắn tay, angle: hướng mũi kiếm."""
        self.blade(tip_from, angle, length, width, steel, rust, seed, chip=chip, tone=tone)
        end = along(tip_from, angle + math.pi, width * 1.9)
        self.limb(tip_from, end, width * .22, width * .2, grip)
        self.ellipse(*end, width * .36, width * .36, trim)
        half = width * .95 * guard
        q = [turn((u * width * .3, v * half), angle, tip_from) for u, v in [(-.9, -1), (.5, -1.08), (1, 0), (.5, 1.08), (-.9, 1), (-.5, 0)]]
        self.plate(q, trim, .58, 1.6)

    def outline(self, color=INK):
        rim = grow(self.alpha) & ~self.alpha
        self.rgb[rim] = color
        self.alpha |= rim

    def image(self, zoom=1):
        out = np.dstack([self.rgb, np.where(self.alpha, 255, 0).astype(np.uint8)])
        img = Image.fromarray(out, 'RGBA')
        return img.resize((self.w * zoom, self.h * zoom), Image.Resampling.NEAREST) if zoom > 1 else img


def spline(points, steps=14):
    out = []
    pts = [points[0], *points, points[-1]]
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = (np.array(p, float) for p in pts[i - 1:i + 3])
        for k in range(steps):
            t = k / steps
            out.append(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    out.append(np.array(points[-1], float))
    return np.array(out)


def layer(base, art):
    art.outline()
    base.alpha_composite(art.image(1))


def snake_tube(size, points, radii, skin, belly=1, scales=4.2, fins=0, seed=0):
    """Một khúc thân rắn. skin: bảng màu (vảy, bụng, vây, vằn), belly: phía bụng so với hướng đi (1 bên phải), fins: cao vây lưng."""
    scale, under, fin, streak = skin
    a = Art(*size)
    line = spline(points)
    n = len(line)
    r = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(radii)), radii)
    step = np.gradient(line, axis=0)
    step /= np.maximum(1e-6, np.hypot(step[:, 0], step[:, 1]))[:, None]
    run = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line, axis=0).T))])
    if fins:
        along_run = 6.0
        while along_run < run[-1] - 5:
            i = int(np.searchsorted(run, along_run))
            nx, ny = step[i][1] * belly, -step[i][0] * belly
            c, tall = line[i], fins * (.75 + .35 * math.sin(along_run * 1.7 + seed)) * min(1, r[i] / 9)
            root = (c[0] + nx * r[i] * .7, c[1] + ny * r[i] * .7)
            tip = (c[0] + nx * (r[i] + tall) - step[i][0] * tall * .5, c[1] + ny * (r[i] + tall) - step[i][1] * tall * .5)
            a.plate([(root[0] - step[i][0] * 4, root[1] - step[i][1] * 4), tip, (root[0] + step[i][0] * 5, root[1] + step[i][1] * 5)], fin, .6, 2)
            along_run += 7.5
    dx, dy = a.x[..., None] - line[:, 0], a.y[..., None] - line[:, 1]
    far = np.hypot(dx, dy) / r
    near = far.argmin(axis=2)
    d = np.take_along_axis(far, near[..., None], 2)[..., 0]
    ox = np.take_along_axis(dx, near[..., None], 2)[..., 0] / r[near]
    oy = np.take_along_axis(dy, near[..., None], 2)[..., 0] / r[near]
    v = (-ox * step[near][..., 1] + oy * step[near][..., 0]) * belly
    u = run[near]
    mask = d <= 1
    z = np.sqrt(np.clip(1 - d * d, 0, 1))
    tone = .4 + .52 * (ox * LIGHT[0] + oy * LIGHT[1] + z * LIGHT[2] - .1)
    width = v * r[near]
    cell = np.abs((u / scales + width / scales) % 1 - .5) + np.abs((u / scales - width / scales) % 1 - .5)
    back = tone + np.where(cell > .72, -.16, .06 * (cell < .3))
    a.put(mask, back, scale, dither=.03)
    plates = mask & (v > .3)
    a.put(plates, tone + .14 - .3 * ((u % 5.5) < 1.1), under, edge=False, dither=.03)
    # Vằn sóng sáng chạy dọc sườn.
    band = mask & (np.abs(v - .02 - .16 * np.sin(u / 7)) < .09) & (v <= .3)
    a.put(band, tone + .3, streak, edge=False)
    return a


def strip(frames):
    w, h = frames[0].size
    sheet = Image.new('RGBA', (w * len(frames), h))
    for i, frame in enumerate(frames):
        sheet.paste(frame, (i * w, 0))
    return sheet


def bake(jobs):
    """Vẽ nhiều khung cùng lúc. jobs: danh sách (hàm, tham số)."""
    from multiprocessing import get_context
    with get_context('fork').Pool(4) as pool:
        return [task.get() for task in [pool.apply_async(draw, args) for draw, args in jobs]]
