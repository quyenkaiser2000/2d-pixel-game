export const viewWidth = 640;
export const viewHeight = 360;
export const renderScale = 3;

export function canvasViewport(ctx) {
  const scale = ctx.getTransform().a;
  return {width: ctx.canvas.width / scale, height: ctx.canvas.height / scale};
}

export function canvas(w, h) {
  const element = document.createElement('canvas');
  element.width = w;
  element.height = h;
  return element;
}

export function randomFrom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const pixel = (g, x, y, w, h, color) => {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

export function polygon(g, color, points) {
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = color;
  g.fill();
}

export function ellipse(g, color, x, y, rx, ry) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
}

export function detailLine(g, x0, y0, x1, y1, color, size = 1) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1-x0, y1-y0)));
  for (let i = 0; i <= steps; i++) pixel(g, x0+(x1-x0)*i/steps, y0+(y1-y0)*i/steps, size, size, color);
}
