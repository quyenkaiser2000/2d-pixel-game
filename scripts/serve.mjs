import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const contentTypes = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp']
]);

function respond(res, status) {
  res.writeHead(status);
  res.end();
}

const server = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return respond(res, 405);
  try {
    const url = new URL(req.url, 'http://localhost');
    const filename = resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    const type = contentTypes.get(extname(filename));
    if (!filename.startsWith(root.endsWith(sep) ? root : root + sep) || !type) return respond(res, 404);
    const file = await stat(filename);
    if (!file.isFile()) return respond(res, 404);
    res.writeHead(200, {'Content-Type': type, 'Content-Length': file.size, 'Cache-Control': 'no-cache'});
    if (req.method === 'HEAD') return res.end();
    await pipeline(createReadStream(filename), res);
  } catch (error) {
    if (res.headersSent) return res.destroy();
    respond(res, error instanceof URIError ? 400 : error.code === 'ENOENT' ? 404 : 500);
  }
});

server.listen(Number(process.env.PORT ?? 8000), '127.0.0.1', () => {
  console.log(`http://127.0.0.1:${server.address().port}`);
});
