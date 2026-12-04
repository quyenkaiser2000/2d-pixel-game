// Chép tài khoản + tiến độ từ SQLite trên máy sang Supabase.
// Cách chạy (PowerShell):  $env:DATABASE_URL="<chuỗi kết nối Supabase>"; node scripts/migrate-to-supabase.mjs
// Mặc định đọc ~/.luyen-kiem/game.sqlite; đổi bằng GAME_DB_FILE. Tài khoản đã có trên Supabase sẽ được bỏ qua.
import {homedir} from 'node:os';
import {resolve} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openAccountStore} from './account-store.mjs';
import {connectPostgres, openPostgresAccountStore} from './pg-account-store.mjs';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('Chưa đặt DATABASE_URL.');
const file = resolve(process.env.GAME_DB_FILE ?? resolve(homedir(), '.luyen-kiem', 'game.sqlite'));
const names = new DatabaseSync(file, {readOnly:true}).prepare('select username from accounts order by id').all();
const local = await openAccountStore(file);
const remote = openPostgresAccountStore(await connectPostgres(url));
let copied = 0;
for (const {username} of names) {
  const account = local.lookup(username);
  const {revision, progress, character} = local.publicAccount(account);
  if (await remote.importAccount({...account, revision, progress, character})) copied++;
}
console.log(`Đã chép ${copied}/${names.length} tài khoản từ ${file}.`);
local.close();
await remote.close();
