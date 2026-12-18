# Follow source rectangles through the renderer's offscreen sharpening cache.
# Observe only final draws on the world canvas, including mirrored cache hits.
TRACK_FRAMES = """() => {
  const sources = new WeakMap();
  const draw = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
    if (image.src?.includes('/assets/characters/') && args.length === 8 && !this.canvas.id)
      sources.set(this.canvas, [image, args]);
    return draw.call(this, image, ...args);
  };
  window.sourceFrame = (image, args) => sources.get(image) ?? [image, args];
}"""
