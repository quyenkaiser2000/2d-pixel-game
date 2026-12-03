const pendingImages = new Map();

function loadImage(url) {
  if (!pendingImages.has(url)) {
    const image = new Image();
    image.src = url;
    const loading = image.decode().then(() => image).catch(error => {
      pendingImages.delete(url);
      throw new Error(`Không tải được ảnh ${url}`, {cause: error});
    });
    pendingImages.set(url, loading);
  }
  return pendingImages.get(url);
}

export async function loadAtlases(files, onImageReady) {
  const loaded = await Promise.all(Object.entries(files).map(async ([name, url]) => {
    const image = await loadImage(url);
    onImageReady?.();
    return [name, image];
  }));
  return Object.fromEntries(loaded);
}
