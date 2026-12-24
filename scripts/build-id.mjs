import {createHash} from 'node:crypto';
import {readFile, readdir, stat} from 'node:fs/promises';
import {join, relative} from 'node:path';

// Dấu của bản code đang chạy: đổi khi bất kỳ file nào trong src/ hay index.html đổi.
// Trang ghi dấu này lúc mở; trước khi vào bản đồ nó hỏi lại để biết game vừa cập nhật.
async function files(directory) {
  const out = [];
  for (const entry of await readdir(directory, {withFileTypes: true})) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) out.push(...await files(path));
    else if (entry.isFile()) out.push(path);
  }
  return out;
}

export async function computeBuildId(root) {
  const paths = [...await files(join(root, 'src')), join(root, 'index.html')].sort();
  const hash = createHash('sha1');
  for (const path of paths) {
    const info = await stat(path);
    hash.update(`${relative(root, path)}\0${info.size}\0${Math.floor(info.mtimeMs)}\n`);
  }
  return hash.digest('hex').slice(0, 16);
}

// Bản đã gói: trang chứa tên các file có mã theo nội dung, nên code đổi thì trang cũng đổi.
export async function bundledBuildId(page) {
  return createHash('sha1').update(await readFile(page)).digest('hex').slice(0, 16);
}

// Tính lại tối đa mỗi vài giây: đủ nhanh khi sửa file lúc máy chủ cục bộ đang chạy.
export function buildIdSource(root, {maxAge = 3000, now = () => Date.now()} = {}) {
  let cached, pending;
  return async () => {
    if (cached && now() - cached.at < maxAge) return cached.id;
    pending ??= computeBuildId(root).then(id => {
      cached = {id, at: now()};
      return id;
    }).finally(() => { pending = undefined; });
    return pending;
  };
}
