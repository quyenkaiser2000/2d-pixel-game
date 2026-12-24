// Static files used to go out with no-cache and no validator, so the browser
// downloaded every image again on each visit. They keep no-cache (a new deploy
// shows at once), but now carry an ETag and Last-Modified: the browser asks
// "has it changed?" and an unchanged file costs a 304 with no body.
export function fileValidators(file) {
  return {
    etag: `W/"${file.size.toString(16)}-${Math.floor(file.mtimeMs).toString(16)}"`,
    lastModified: new Date(Math.floor(file.mtimeMs / 1000) * 1000).toUTCString()
  };
}

export function isUnchanged(headers, {etag, lastModified}) {
  const match = headers['if-none-match'];
  if (typeof match === 'string') {
    // If-None-Match wins over If-Modified-Since; compare weakly.
    const weak = tag => tag.trim().replace(/^W\//, '');
    return match.trim() === '*' || match.split(',').some(tag => weak(tag) === weak(etag));
  }
  const since = Date.parse(headers['if-modified-since'] ?? '');
  return Number.isFinite(since) && Date.parse(lastModified) <= since;
}

// Media and fonts change rarely and are large, so the browser keeps them for a
// day without asking again. A changed image shows at once when its URL gets a new
// ?v= (as the mount sheets already do); otherwise within a day. Code and the
// page itself stay no-cache so a deploy shows at once.
const assetMaxAge = 24 * 60 * 60;
const longLived = new Set(['.png', '.webp', '.woff2', '.mp3']);

// Tên file trong /build có mã theo nội dung: nội dung đổi thì tên đổi, nên giữ được lâu dài.
const buildMaxAge = 365 * 24 * 60 * 60;

export function cacheControl(pathname) {
  if (pathname.startsWith('/build/')) return `public, max-age=${buildMaxAge}, immutable`;
  const extension = pathname.slice(pathname.lastIndexOf('.')).toLowerCase();
  return pathname.startsWith('/assets/') && longLived.has(extension)
    ? `public, max-age=${assetMaxAge}` : 'no-cache';
}

// Text files (code, styles, manifest) shrink to about a third when compressed.
// Images are already compressed.
export function compressible(type) {
  return /^(text\/|application\/(manifest\+)?json)/.test(type);
}

export function preferredEncoding(acceptEncoding = '') {
  const accepted = new Map();
  for (const part of String(acceptEncoding).split(',')) {
    const [name, ...params] = part.trim().toLowerCase().split(';');
    if (!name) continue;
    const q = params.map(p => p.trim()).find(p => p.startsWith('q='));
    accepted.set(name, q ? Number(q.slice(2)) : 1);
  }
  for (const encoding of ['br', 'gzip']) {
    const q = accepted.get(encoding) ?? accepted.get('*');
    if (q > 0) return encoding;
  }
  return undefined;
}
