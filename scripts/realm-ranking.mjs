import {groundBranches} from '../src/characters/mount-stable.js';
import {craneProfile,craneJourney,petEra} from '../src/characters/crane.js';
import {petStats} from '../src/characters/linh-thu.js';
import {totalCombatPower} from '../src/characters/character-power.js';
import {cultivationTiers,mortalTier} from '../src/characters/cultivation-tiers.js';
import {restorePlayer} from '../src/characters/player-save.js';

const tiers=[mortalTier,...cultivationTiers];
const q=(sql,...params)=>({sql,params});
export const rankingSchema=`
create table if not exists pet_rankings (
  account_id integer primary key references accounts(id) on delete cascade,
  power integer not null
);
create index if not exists rankings_pet on pet_rankings(power desc,account_id);
create table if not exists realm_rankings (
  account_id integer primary key references accounts(id) on delete cascade,
  power integer not null, stage integer not null
);
create index if not exists rankings_power on realm_rankings(power desc,stage desc,account_id);
create index if not exists rankings_stage on realm_rankings(stage desc,power desc,account_id);
`;

export function* saveRank(id,player,initial=false) {
  let best=0;
  for(const branch of [null,...groundBranches]){
    for(const a of player.journeys?.[branch?.journey??craneJourney]?.slots??[]){
      if(a) best=Math.max(best,petStats((branch?.profile??craneProfile)(player,a),branch?.kind??'crane').power);
    }
  }
  const total=totalCombatPower(player);
  // Backfill characters ranked before pets existed. Never overwrite a newer live save.
  if(initial && best) yield q('update @realm_rankings set power=? where account_id=? and not exists (select 1 from @pet_rankings where account_id=?)',total,id,id);
  yield q('insert into @pet_rankings(account_id,power) values(?,?) on conflict(account_id) do '+
    (initial?'nothing':'update set power=excluded.power where pet_rankings.power<>excluded.power'),id,best);
  const stage=tiers.findIndex(t=>t.id===player.tier.id);
  const conflict=initial?'nothing':'update set power=excluded.power,stage=excluded.stage where realm_rankings.power<>excluded.power or realm_rankings.stage<>excluded.stage';
  yield q('insert into @realm_rankings(account_id,power,stage) values(?,?,?) on conflict(account_id) do '+conflict,
    id,total,stage);
}

// Hạng tính từ linh thú trước đợt làm lại thì bỏ để tính lại, kể cả người chưa vào game từ hôm đó.
export function* dropOldPetRanks() {
  const stale=`select p.account_id from @pet_rankings p where p.power>0 and not exists
    (select 1 from @quest_progress q where q.account_id=p.account_id and q.objective like '%"era":${petEra}%')`;
  yield q(`delete from @realm_rankings where account_id in (${stale})`);
  yield q(`delete from @pet_rankings where account_id in (${stale})`);
}

export function* rankingQuery(id,{order,initial}) {
  if (initial) {
    for (const entry of initial) yield* saveRank(entry.id,restorePlayer(entry.progress).player,true);
    return;
  }
  if(order==='pet'){
    const rows=yield q(`select ranked.*,r.stage,r.power,coalesce(c.name,a.username) as name from
      (select account_id,power as pet,row_number() over (order by power desc,account_id) as position
       from @pet_rankings where power>0) ranked join @accounts a on a.id=ranked.account_id
       join @realm_rankings r on r.account_id=ranked.account_id
       left join @character_appearances c on c.account_id=ranked.account_id
       where position<=50 or ranked.account_id=? order by position`,id);
    return rows.map(r=>({id:Number(r.account_id),name:r.name,pet:Number(r.pet),realm:tiers[r.stage].label,power:Number(r.power),rank:Number(r.position)}));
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
