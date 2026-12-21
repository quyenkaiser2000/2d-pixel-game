// Khi game được cập nhật lúc trang đang mở, trang vẫn chạy code cũ và giữ các module cũ
// đã tải. Bản đồ mở sau đó lại tải file mới, nên hai bản trộn vào nhau và lỗi
// (vd. "does not provide an export named 'fieldNode'"). Code cũ và code mới không chạy chung
// được, nên trước khi vào bản đồ ta hỏi máy chủ bản đang chạy; nếu đã có bản mới, trang tự
// tải lại rồi đi thẳng vào bản đồ đó, người chơi không phải bấm gì.
const resumeKey = 'luyen-kiem-resume';
const reloadKey = 'luyen-kiem-auto-reload';
const resumeWindow = 2 * 60 * 1000;
const loopWindow = 60 * 1000;

function storage() {
  try { return globalThis.sessionStorage; } catch { return undefined; }
}

function readJson(key) {
  try { return JSON.parse(storage()?.getItem(key) ?? 'null'); } catch { return null; }
}

export function pageBuild(doc = globalThis.document) {
  return doc?.querySelector?.('meta[name="luyen-kiem-build"]')?.content || undefined;
}

// Không bao giờ ném lỗi: mạng chậm hay máy chủ cũ thì coi như chưa có bản mới.
export async function newerBuildAvailable({build = pageBuild(), fetcher = globalThis.fetch, timeout = 2500} = {}) {
  if (!build || typeof fetcher !== 'function') return false;
  const controller = typeof AbortController === 'function' ? new AbortController() : undefined;
  const timer = setTimeout(() => controller?.abort(), timeout);
  try {
    const response = await fetcher('/api/build', {cache: 'no-store', signal: controller?.signal});
    if (!response.ok) return false;
    const {build: current} = await response.json();
    return typeof current === 'string' && current !== '' && current !== build;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

// Vừa tự tải lại để vào bản đồ này mà vẫn lỗi thì thôi, tránh tải lại mãi.
export function canAutoReload(map, now = Date.now()) {
  const last = readJson(reloadKey);
  return !(last?.map === map && now - last.at < loopWindow);
}

export function rememberResume(map, returnMap, now = Date.now()) {
  const store = storage();
  if (!store) return false;
  try {
    store.setItem(resumeKey, JSON.stringify({map, returnMap, at: now}));
    store.setItem(reloadKey, JSON.stringify({map, at: now}));
    return true;
  } catch { return false; }
}

// Đọc một lần rồi xóa, để lần tải lại sau không đưa người chơi về bản đồ cũ.
export function takeResume(now = Date.now()) {
  const resume = readJson(resumeKey);
  try { storage()?.removeItem(resumeKey); } catch {}
  if (typeof resume?.map !== 'string' || !(now - resume.at >= 0 && now - resume.at < resumeWindow)) return undefined;
  return {map: resume.map, returnMap: typeof resume.returnMap === 'string' ? resume.returnMap : undefined};
}

export function reloadInto(map, returnMap, location = globalThis.location) {
  if (!rememberResume(map, returnMap)) return false;
  location.reload();
  return true;
}
