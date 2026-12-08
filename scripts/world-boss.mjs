// Trạng thái boss thế giới và sát thương từng người theo mỗi "đời" của boss.
// Một đời bắt đầu khi boss hồi đầy máu (hồi sinh hoặc reset) và kết thúc khi boss chết.
export const sqliteWorldBossSchema = `
  create table if not exists world_boss_state (
    boss_id text primary key,
    life_id text not null,
    hp real not null check (hp >= 0),
    respawn_at integer not null default 0,
    updated_at integer not null
  ) strict;
  create table if not exists world_boss_damage (
    boss_id text not null,
    life_id text not null,
    account_id integer not null references accounts(id) on delete cascade,
    damage real not null check (damage >= 0),
    primary key (boss_id, life_id, account_id)
  ) strict;
  create index if not exists world_boss_damage_account_idx on world_boss_damage(account_id);
`;

const query = (sql,...params) => ({sql,params});

export function* loadWorldBoss(bossId) {
  const [row]=yield query('select life_id, hp, respawn_at, updated_at from @world_boss_state where boss_id=?',bossId);
  if (row) return {lifeId:row.life_id,hp:Number(row.hp),respawnAt:Number(row.respawn_at),updatedAt:Number(row.updated_at)};
}

export function* saveWorldBoss(bossId,{lifeId,hp,respawnAt=0},now=Date.now()) {
  yield query(`insert into @world_boss_state (boss_id,life_id,hp,respawn_at,updated_at) values (?,?,?,?,?)
    on conflict (boss_id) do update set life_id=excluded.life_id, hp=excluded.hp,
      respawn_at=excluded.respawn_at, updated_at=excluded.updated_at`,bossId,lifeId,hp,Math.round(respawnAt),Math.round(now));
}

// entries: [{accountId, damage}] là phần sát thương mới cộng thêm.
export function* addWorldBossDamage(bossId,lifeId,entries) {
  for (const {accountId,damage} of entries) {
    if (!(damage>0)) continue;
    yield query(`insert into @world_boss_damage as d (boss_id,life_id,account_id,damage) values (?,?,?,?)
      on conflict (boss_id,life_id,account_id) do update set damage=d.damage+excluded.damage`,
      bossId,lifeId,accountId,damage);
  }
}

export function* worldBossContributions(bossId,lifeId) {
  const rows=yield query('select account_id, damage from @world_boss_damage where boss_id=? and life_id=? order by damage desc',bossId,lifeId);
  return rows.map(row=>({accountId:Number(row.account_id),damage:Number(row.damage)}));
}
