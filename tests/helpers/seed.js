import {createHash, randomBytes, scryptSync} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

/* Bản lưu của trình duyệt giờ bị máy chủ cắt phần không hợp lệ, nên bài kiểm tra muốn có sẵn tài sản
   phải nạp thẳng vào kho như lúc di chuyển dữ liệu cũ (không đi qua PUT /api/progress). */
export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return {salt, passwordHash:scryptSync(password, salt, 64).toString('hex')};
}

/** Ghi tệp tài khoản cũ có sẵn phiên đăng nhập; trả về đường dẫn tệp và cookie của từng tài khoản. */
export async function seedLegacyAccounts(folder, accounts) {
  const cookies = {};
  const records = accounts.map(({username, password = 'test-password-123', progress, revision = 1}) => {
    const token = randomBytes(32).toString('hex');
    cookies[username] = 'luyen_kiem_session=' + token;
    return {username, ...hashPassword(password), revision, progress,
      session:{hash:createHash('sha256').update(token).digest('hex'), expires:Date.now() + 3_600_000}};
  });
  const file = join(folder, 'accounts.json');
  await writeFile(file, JSON.stringify(records));
  return {file, cookies};
}
