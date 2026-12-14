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
