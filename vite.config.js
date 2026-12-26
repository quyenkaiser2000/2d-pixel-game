import {readFileSync} from 'node:fs';
import {readFile, writeFile} from 'node:fs/promises';
import {dirname, normalize, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {brotliCompress, constants as zlib, gzip} from 'node:zlib';
import {defineConfig} from 'vite';

// Gói code và CSS của game vào dist/. Ảnh, nhạc và phông chữ không gói: chúng vẫn nằm ở
// /assets như khi chạy từ mã nguồn, nên không bị chép thêm một bản mấy trăm MB.
// index.html ở gốc không đổi và vẫn chạy được mà không cần gói (npm start, GitHub Pages).
const root = fileURLToPath(new URL('.', import.meta.url));
const source = resolve(root, 'src') + sep;
const assets = resolve(root, 'assets');
const styleEntry = 'virtual:game-style.css';
const styleLinks = /(?:^[ \t]*<link rel="stylesheet" href="\.\/src\/[^>]+>\r?\n)+/gm;
const startScript = '<script src="./src/start.js"></script>';
// Vite bỏ qua địa chỉ có tên miền, nên ảnh trong CSS mượn tên miền này tới lúc ghi file.
const assetHost = 'https://game-assets.invalid/';

const readPage = () => readFileSync(resolve(root, 'index.html'), 'utf8');

function assetPath(file, url) {
  const path = relative(assets, resolve(dirname(file), url));
  if (path.startsWith('..')) throw new Error(`${relative(root, file)}: ${url} nằm ngoài assets/`);
  return path.split(sep).join('/');
}

// new URL('../../assets/x.png', import.meta.url) tính theo vị trí file nguồn. Sau khi gói, mọi
// file JS nằm trong dist/build, nên phần đầu luôn là ../assets/.
const assetUrl = /new URL\(\s*(['"`])((?:\.\.\/)+assets\/)/g;
const workerUrl = /new URL\(\s*'\.\/[\w-]+-worker\.js'\s*,\s*import\.meta\.url\s*\)/g;
const count = (code, pattern) => code.match(pattern)?.length ?? 0;

function assetUrls() {
  return {
    name: 'game-asset-urls',
    enforce: 'pre',
    transform(code, id) {
      // Vite uses forward slashes for module IDs on Windows too.
      const file = normalize(id.split('?')[0]);
      if (!file.startsWith(source) || !file.endsWith('.js') || !code.includes('import.meta.url')) return;
      // Mỗi import.meta.url phải thuộc một trong hai kiểu trên, nếu không ảnh sẽ lỗi lúc chơi.
      if (count(code, /import\.meta\.url/g) !== count(code, assetUrl) + count(code, workerUrl)) {
        this.error(`${relative(root, file)}: có import.meta.url mà vite.config.js chưa biết đổi.`);
      }
      return {
        code: code.replace(assetUrl, (match, quote, folder) => {
          assetPath(file, folder);
          return `new URL(/* @vite-ignore */ ${quote}../assets/`;
        }),
        map: null
      };
    }
  };
}

const cssAssetUrls = {
  postcssPlugin: 'game-css-asset-urls',
  Declaration(declaration) {
    if (!declaration.value.includes('/assets/')) return;
    const file = declaration.source.input.file;
    declaration.value = declaration.value.replace(/url\(\s*(['"]?)(\.\.?\/[^'")]+)\1\s*\)/g,
      (match, quote, url) => `url("${assetHost}${assetPath(file, url)}")`);
  }
};

// Dựng dist/index.html từ index.html: nhiều thẻ CSS thành một file, giữ đúng thứ tự và media.
function gamePage() {
  return {
    name: 'game-page',
    resolveId: id => id === styleEntry ? resolve(root, styleEntry.replace('virtual:', '')) : undefined,
    load(id) {
      if (id !== resolve(root, styleEntry.replace('virtual:', ''))) return;
      return [...readPage().matchAll(/<link rel="stylesheet" href="([^"]+)"(?: media="([^"]+)")?>/g)]
        .map(([, href, media = '']) => `@import "${href}" ${media};`).join('\n');
    },
    generateBundle(options, bundle) {
      const files = Object.values(bundle);
      for (const file of files) {
        if (file.fileName.endsWith('.css')) file.source = String(file.source).replaceAll(assetHost, '../assets/');
      }
      const style = files.filter(file => file.fileName.endsWith('.css'));
      const start = files.find(file => file.type === 'chunk' && file.isEntry && file.name === 'start');
      const main = files.find(file => file.type === 'chunk' && normalize(file.facadeModuleId ?? '') === resolve(root, 'src/main.js'));
      if (style.length !== 1 || !start || !main) this.error('Không tìm thấy đủ file CSS, start.js và main.js đã gói.');
      const preload = [main.fileName, ...main.imports]
        .map(name => `  <link rel="modulepreload" href="./${name}">\n`).join('');
      const page = readPage();
      if (page.match(styleLinks)?.length !== 1 || !page.includes(startScript)) {
        this.error('index.html đã đổi: các thẻ CSS phải liền nhau và có đúng một ' + startScript);
      }
      this.emitFile({type: 'asset', fileName: 'index.html', source: page
        .replace(styleLinks, () => `  <link rel="stylesheet" href="./${style[0].fileName}">\n${preload}`)
        .replace(startScript, () => `<script type="module" src="./${start.fileName}"></script>`)});
    }
  };
}

// Nén sẵn ở mức cao nhất. Máy chủ yếu chỉ việc gửi file, không phải nén lại mỗi lần khởi động.
function precompress() {
  const br = buffer => promisify(brotliCompress)(buffer, {params: {
    [zlib.BROTLI_PARAM_QUALITY]: 11, [zlib.BROTLI_PARAM_SIZE_HINT]: buffer.length
  }});
  const gz = buffer => promisify(gzip)(buffer, {level: 9});
  return {
    name: 'game-precompress',
    async writeBundle({dir}, bundle) {
      await Promise.all(Object.keys(bundle).filter(name => /\.(js|css)$/.test(name)).map(async name => {
        const file = resolve(dir, name), body = await readFile(file);
        await Promise.all([writeFile(file + '.br', await br(body)), writeFile(file + '.gz', await gz(body))]);
      }));
    }
  };
}

const output = {
  entryFileNames: 'build/[name]-[hash].js',
  chunkFileNames: 'build/[name]-[hash].js',
  assetFileNames: 'build/[name]-[hash][extname]'
};

export default defineConfig({
  root,
  base: './',
  publicDir: false,
  plugins: [assetUrls(), gamePage(), precompress()],
  css: {postcss: {plugins: [cssAssetUrls]}},
  worker: {format: 'es', plugins: () => [assetUrls()], rolldownOptions: {output}},
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
    // Không nâng yêu cầu trình duyệt. Bộ nén CSS đổi (max-width:…) thành (width<=…), iPhone trước
    // iOS 16.4 không hiểu và mất giao diện điện thoại, trong khi chỉ nhẹ hơn 12 KB.
    target: 'es2021',
    cssMinify: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 2500,
    rolldownOptions: {input: {start: resolve(root, 'src/start.js'), style: styleEntry}, output}
  }
});
