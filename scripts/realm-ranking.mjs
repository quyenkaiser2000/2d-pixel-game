import {calculateCombatPower} from '../src/skills/combat-stats.js';
import {cultivationTiers,mortalTier} from '../src/characters/cultivation-tiers.js';
import {restorePlayer} from '../src/characters/player-save.js';

const tiers=[mortalTier,...cultivationTiers];
const q=(sql,...params)=>({sql,params});
export const rankingSchema=`
create table if not exists realm_rankings (
  account_id integer primary key references accounts(id) on delete cascade,
  power integer not null, stage integer not null
);
create index if not exists rankings_power on realm_rankings(power desc,stage desc,account_id);
create index if not exists rankings_stage on realm_rankings(stage desc,power desc,account_id);
`;

export function* saveRank(id,player,initial=false) {
  const stage=tiers.findIndex(t=>t.id===player.tier.id);
  const conflict=initial?'nothing':'update set power=excluded.power,stage=excluded.stage where realm_rankings.power<>excluded.power or realm_rankings.stage<>excluded.stage';
  yield q('insert into @realm_rankings(account_id,power,stage) values(?,?,?) on conflict(account_id) do '+conflict,
    id,calculateCombatPower(player.stats),stage);
}

export function* rankingQuery(id,{order,initial}) {
  if (initial) {
    for (const entry of initial) yield* saveRank(entry.id,restorePlayer(entry.progress).player,true);
    return;
  }
  const primary=order==='realm'?'stage desc,power desc':'power desc,stage desc';
  const rows=yield q(`select ranked.*,coalesce(c.name,a.username) as name from
    (select account_id,power,stage,row_number() over (order by ${primary},account_id) as position
    from @realm_rankings) ranked join @accounts a on a.id=ranked.account_id
    left join @character_appearances c on c.account_id=ranked.account_id
    where position<=50 or ranked.account_id=? order by position`,id);
  return rows.map(r=>({id:Number(r.account_id),name:r.name,power:Number(r.power),realm:tiers[r.stage].label,rank:Number(r.position)}));
}

// Populate old characters once, including offline accounts. A concurrent save always wins.
export function rankings(store) {
  let filling;
  async function fill() {
    for (;;) {
      const rows=await store.social(0,{op:'unranked'});
      if (!rows.length) return;
      const initial=[];
      for (const row of rows) {
        const id=Number(row.account_id);
        const saved=await store.socialAccount(id);
        if (saved?.progress) initial.push({id,progress:saved.progress});
      }
      if (!initial.length) return;
      await store.social(0,{op:'ranking',initial});
    }
  }
  return async (id,order)=>{
    filling??=fill().catch(error=>{filling=null;throw error;});
    await filling;
    return store.social(id,{op:'ranking',order});
  };
}
