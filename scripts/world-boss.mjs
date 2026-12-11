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
  create table if not exists world_boss_results (
    boss_id text primary key,
    life_id text not null,
    defeated_at integer not null,
    entries text not null
  ) strict;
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

export function* worldBossContributions(bossId,lifeId,{names=false}={}) {
  const rows=yield names ? query(`select d.account_id, d.damage, coalesce(c.name,a.username) as name
    from @world_boss_damage d join @accounts a on a.id=d.account_id
    left join @character_appearances c on c.account_id=d.account_id
    where d.boss_id=? and d.life_id=? order by d.damage desc, d.account_id`,bossId,lifeId) :
    query('select account_id, damage from @world_boss_damage where boss_id=? and life_id=? order by damage desc, account_id',bossId,lifeId);
  return rows.map(row=>({accountId:Number(row.account_id),damage:Number(row.damage),...(names && {name:row.name})}));
}

export function rankWorldBossDamage(entries) {
  const positions=new Map();
  const sorted=[...entries].filter(({damage})=>damage>0)
    .sort((a,b)=>b.damage-a.damage || a.accountId-b.accountId);
  let previousDamage, rank;
  const rows=sorted.map(({accountId,damage,name},index)=>{
    if (damage!==previousDamage) rank=index+1;
    previousDamage=damage;
    positions.set(accountId,index);
    return {rank,name,damage};
  });
  return {positions,rows};
}

export function* loadWorldBossResult(bossId) {
  const [row]=yield query('select life_id, defeated_at, entries from @world_boss_results where boss_id=?',bossId);
  if (row) return {lifeId:row.life_id,at:Number(row.defeated_at),entries:JSON.parse(row.entries)};
}

export function* saveWorldBossResult(bossId,{lifeId,at,entries}) {
  yield query(`insert into @world_boss_results as r (boss_id,life_id,defeated_at,entries) values (?,?,?,?)
    on conflict (boss_id) do update set life_id=excluded.life_id, defeated_at=excluded.defeated_at, entries=excluded.entries
    where r.defeated_at<excluded.defeated_at`,bossId,lifeId,at,JSON.stringify(entries));
}
