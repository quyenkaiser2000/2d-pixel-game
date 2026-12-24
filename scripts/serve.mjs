import { createReadStream, existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { extname, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { brotliCompress, constants as zlib, gzip } from 'node:zlib';
import { createAccountApi } from './accounts.mjs';
import { attachPresence } from './presence.mjs';
import { buildIdSource, bundledBuildId } from './build-id.mjs';
import { cacheControl, compressible, fileValidators, isUnchanged, preferredEncoding } from './static-cache.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
// Bản đã gói bằng "npm run build": dùng khi chạy thật (NODE_ENV=production) hoặc có cờ --dist.
// Còn lại, như "npm start" trên máy, thì chạy thẳng từ mã nguồn để sửa là thấy ngay.
const distFolder = resolve(root, 'dist');
const dist = process.argv.includes('--dist') ||
  process.env.NODE_ENV === 'production' && existsSync(resolve(distFolder, 'index.html')) ? distFolder : undefined;
const pageFile = resolve(dist ?? root, 'index.html');
const host = process.env.HOST ?? '127.0.0.1';
const localDungeonPreview = host === '127.0.0.1' && process.env.GAME_LOCAL_DUNGEON_PREVIEW === '1';
const dataDirectory = resolve(homedir(), '.luyen-kiem');
const legacyFile = resolve(process.env.GAME_DATA_FILE ?? resolve(dataDirectory, 'accounts.json'));
const defaultDatabase = process.env.GAME_DATA_FILE
  ? legacyFile.replace(/\.json$/i, '') + '.sqlite' : resolve(dataDirectory, 'game.sqlite');
const dataFile = resolve(process.env.GAME_DB_FILE ?? defaultDatabase);
if (dataFile === legacyFile) throw new Error('GAME_DB_FILE must differ from the legacy JSON file.');
const trialName=process.argv[2]==='--local-admin' ? process.argv[3] : undefined;
if (process.argv[2]==='--local-admin' && (!trialName || host!=='127.0.0.1' || process.env.DATABASE_URL)) {
  throw Error('Dùng node scripts/serve.mjs --local-admin "Tên nhân vật" với SQLite trên 127.0.0.1');
}
const currentBuild = dist ? await bundledBuildId(pageFile).then(id => () => id, () => {
  throw Error('Chưa có bản đóng gói trong dist/. Chạy "npm run build" trước.');
}) : buildIdSource(root);
const accounts = await createAccountApi(dataFile, legacyFile,{trialName});
const contentTypes = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.webmanifest', 'application/manifest+json; charset=utf-8'],
  ['.map', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
  ['.mp3', 'audio/mpeg'],
  ['.woff2', 'font/woff2']
]);

const compressors = {
  br: buffer => promisify(brotliCompress)(buffer, {params: {[zlib.BROTLI_PARAM_QUALITY]: 9}}),
  gzip: buffer => promisify(gzip)(buffer, {level: 9})
};
// Compressed copies of code files, kept until the file changes (a few MB in all).
const compressed = new Map();

async function compressedFile(filename, etag, encoding) {
  const key = `${encoding} ${filename}`;
  const cached = compressed.get(key);
  if (cached?.etag === etag) return cached.body;
  // Bản đóng gói có sẵn file nén bên cạnh. Mã nguồn thì nén ở lần gửi đầu tiên.
  const body = await readFile(filename + (encoding === 'br' ? '.br' : '.gz')).catch(() => undefined) ??
    await compressors[encoding](await readFile(filename));
  compressed.set(key, {etag, body});
  return body;
}

function respond(res, status) {
  res.writeHead(status);
  res.end();
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/build' && (req.method === 'GET' || req.method === 'HEAD')) {
      const body = Buffer.from(JSON.stringify({build: await currentBuild()}));
      res.writeHead(200, {'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store', 'Content-Length':body.length});
      return res.end(req.method === 'HEAD' ? undefined : body);
    }
    if (url.pathname.startsWith('/api/')) return await accounts(req, res, url.pathname);
    if (req.method !== 'GET' && req.method !== 'HEAD') return respond(res, 405);
    const path = decodeURIComponent(url.pathname);
    const homePage = path === '/' || path === '/index.html';
    const buildFile = Boolean(dist) && path.startsWith('/build/');
    const filename = homePage ? pageFile : resolve(buildFile ? dist : root, '.' + path);
    const type = contentTypes.get(extname(filename));
    const publicFile = homePage || (buildFile ? [resolve(dist, 'build')] : [resolve(root, 'src'), resolve(root, 'assets')])
      .some(folder => filename.startsWith(folder + sep));
    if (!publicFile || !type || filename === dataFile || filename === legacyFile) return respond(res, 404);
    const file = await stat(filename);
    if (!file.isFile()) return respond(res, 404);
    if (homePage && req.method === 'GET') {
      const html = await readFile(filename, 'utf8');
      const online = '<meta name="luyen-kiem-online" content="true">';
      const preview = localDungeonPreview ? '<meta name="luyen-kiem-dungeon-preview" content="true">' : '';
      const build = `<meta name="luyen-kiem-build" content="${await currentBuild()}">`;
      const page = Buffer.from(html.replace('<!-- ACCOUNT_SERVER -->', online + build + preview + (trialName ? '<meta name="local-admin-trial">' : '')));
      const encoding = preferredEncoding(req.headers['accept-encoding']);
      const body = encoding ? await compressors[encoding](page) : page;
      res.writeHead(200, {'Content-Type':type, 'Cache-Control':'no-cache', 'Vary':'Accept-Encoding',
        'Content-Length':body.length, ...(encoding ? {'Content-Encoding':encoding} : {})});
      return res.end(body);
    }
    const {etag, lastModified} = fileValidators(file);
    const validators = {'Cache-Control': cacheControl(url.pathname), 'ETag': etag, 'Last-Modified': lastModified};
    const textFile = compressible(type);
    if (textFile) validators.Vary = 'Accept-Encoding';
    if (isUnchanged(req.headers, {etag, lastModified})) {
      res.writeHead(304, validators);
      return res.end();
    }
    const encoding = textFile ? preferredEncoding(req.headers['accept-encoding']) : undefined;
    if (encoding) {
      const body = await compressedFile(filename, etag, encoding);
      res.writeHead(200, {'Content-Type': type, 'Content-Length': body.length, 'Content-Encoding': encoding, ...validators});
      return res.end(req.method === 'HEAD' ? undefined : body);
    }
    res.writeHead(200, {'Content-Type': type, 'Content-Length': file.size, ...validators});
    if (req.method === 'HEAD') return res.end();
    await pipeline(createReadStream(filename), res);
  } catch (error) {
    if (res.headersSent) return res.destroy();
    respond(res, error instanceof URIError ? 400 : error.code === 'ENOENT' ? 404 : 500);
  }
});
const presence = attachPresence(server, accounts.identify, {
  ranking:accounts.ranking, social:accounts.social, socialAccount:accounts.socialAccount,
  tower:accounts.tower,
  readHealth:accounts.readHealth,
  saveHealth:accounts.saveHealth,
  saveLocation:accounts.saveLocation,
  dungeonRun:accounts.dungeonRun,
  enterDungeonRun:accounts.enterDungeonRun,
  loadWorldBoss:accounts.loadWorldBoss,
  saveWorldBoss:accounts.saveWorldBoss,
  addWorldBossDamage:accounts.addWorldBossDamage,
  loadWorldBossResult:accounts.loadWorldBossResult,
  worldBossContributions:accounts.worldBossContributions,
  leaveDungeonRun:accounts.leaveDungeonRun,
  eliminateDungeonRun:accounts.eliminateDungeonRun,
  finishDungeonRun:accounts.finishDungeonRun,
  saveDungeonPosition:accounts.saveDungeonPosition,
  awardWolf:accounts.awardWolf,
  rewardHuntDefeat:accounts.rewardHuntDefeat,
  rewardTideScrolls:accounts.rewardTideScrolls,
  readCranePending:accounts.readCranePending,
  recordCraneLanding:accounts.recordCraneLanding,
  rewardPvpVictory:accounts.rewardPvpVictory,
  rewardBatDefeat:accounts.rewardBatDefeat,
  settleIceDungeon:accounts.settleIceDungeon,
  persistBossLoot:accounts.persistBossLoot,
  play:accounts.play
}, {localDungeonPreview});
const purgeLoot=()=>Promise.resolve().then(()=>accounts.purgeLoot(Date.now()))
  .catch(error=>console.error('Không dọn được biên nhận đồ rơi',error));
void purgeLoot();
const lootMaintenance=setInterval(purgeLoot,60*60_000).unref();
server.on('close', () => { clearInterval(lootMaintenance);void presence.close().finally(accounts.close); });
// Lỗi nền không ai bắt chỉ ghi log. Lỗi lọt qua mọi lớp chặn thì lưu thưởng, vị trí và Máu rồi mới dừng, để Railway bật lại.
process.on('unhandledRejection',error=>console.error('Lỗi nền chưa được bắt',error));
process.once('uncaughtException',error=>{
  console.error('Lỗi nặng, máy chủ lưu dữ liệu rồi dừng',error);
  setTimeout(()=>process.exit(1),5000);
  void presence.close().finally(()=>process.exit(1));
});
for (const signal of ['SIGINT','SIGTERM']) {
  process.once(signal, () => {
    // Close WebSockets and start the final HP writes before the HTTP listener shuts down.
    void presence.close();
    server.close();
  });
}
accounts.onPlayRevoked = presence.revokePlay;
accounts.pendingRespawn = presence.pendingRespawn;
accounts.livePosition = presence.livePosition;
accounts.swordLocked = presence.swordLocked;
accounts.beginLootUse = presence.beginLootUse;
accounts.beginCraneCapture = presence.beginCraneCapture;
accounts.lootContext = presence.lootContext;
accounts.refreshCranePending = presence.refreshCranePending;
accounts.onProgressSaved = presence.updateStats;
accounts.onCharacterSaved = presence.updateCharacter;
accounts.onAchievementSaved = presence.updateAchievement;
accounts.partyChanged = presence.partyChanged;
accounts.onNews = presence.news;
accounts.onUpperGradeCrafted = presence.announceForge;

server.listen(Number(process.env.PORT ?? 8000), host, () => {
  console.log(`http://${host}:${server.address().port} (${dist ? 'bản đã gói' : 'mã nguồn'})`);
});
