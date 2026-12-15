const pendingImages = new Map();
const batchSize = 6;
let imageRetry = 0;

async function decodeImage(url) {
  const image = new Image();
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error('Trình duyệt không đọc được ảnh.'));
    image.src = url;
  });
  try {
    await image.decode?.();
  } catch (error) {
    // Some embedded browsers reject explicit decoding after loading a drawable image.
    if (!image.complete || !image.naturalWidth) throw error;
  }
  return image;
}

function loadImage(url) {
  if (!pendingImages.has(url)) {
    const source = new URL(url);
    const loading = decodeImage(url).catch(() => {
      source.searchParams.set('atlas-retry', String(++imageRetry));
      return decodeImage(source.href);
    }).catch(error => {
      pendingImages.delete(url);
      throw new Error(`Không tải được ảnh ${source.pathname.split('/').pop()}`, {cause: error});
    });
    pendingImages.set(url, loading);
  }
  return pendingImages.get(url);
}

// Forget images the cache no longer needs, such as the last map's own sheets.
// A decoded image is kept alive by any reference, so a module that still holds
// one keeps it; once nothing does, the browser can free its memory.
export function releaseImages(urls) {
  for (const url of urls) pendingImages.delete(url);
}

// Keep six downloads going at once. The old loader waited for a whole group of
// six (often one big sheet) before starting the next group.
export async function loadAtlases(files, onImageReady) {
  const entries = Object.entries(files);
  const atlases = {};
  let next = 0;
  async function worker() {
    while (next < entries.length) {
      const [name, url] = entries[next++];
      atlases[name] = await loadImage(url);
      onImageReady?.();
    }
  }
  await Promise.all(Array.from({length: Math.min(batchSize, entries.length)}, worker));
  return atlases;
}
