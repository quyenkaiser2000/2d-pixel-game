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

export async function loadAtlases(files) {
  const loaded = await Promise.all(Object.entries(files).map(async ([name, url]) =>
    [name, await loadImage(url)]));
  return Object.fromEntries(loaded);
}
