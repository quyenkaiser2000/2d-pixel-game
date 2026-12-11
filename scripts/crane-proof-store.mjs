import {craneRouteById,legacyCraneId} from '../src/characters/crane.js';

const prefix='crane-proof:';
const scope=birdId=>birdId===legacyCraneId?'hac':'hac:'+birdId;
const query=(sql,...params)=>({sql,params});

export function isCraneProof(id) {
  return id==='train' || id==='hac-tran-gio' || id==='hac-bao-ve-bai-dap' ||
    id.startsWith('land-') && Boolean(craneRouteById(id.slice(5)));
}

// An empty receipt is private to the Hạc progression and never appears as dropped loot.
function* putCraneProof(accountId,birdId,id,now,key=id) {
  const event=prefix+(birdId===legacyCraneId?'':birdId+':')+key;
  yield query(`insert into @loot_receipts(account_id,event_id,source,window_key,rolled_at,claimed_at,gifts)
    values (?,?,?,?,?,null,'[]') on conflict(account_id,event_id) do nothing`,
  accountId,event,prefix+id,scope(birdId),now);
}

export function* recordCraneLanding(accountId,route,now,birdId=legacyCraneId) {
  if (craneRouteById(route)) yield* putCraneProof(accountId,birdId,'land-'+route,now);
}

export function* recordCraneHunt({accountId,trial,birdId=legacyCraneId},huntEvent,now) {
  yield* putCraneProof(accountId,birdId,'train',now,'train:'+huntEvent);
  if (trial==='hac-tran-gio' || trial==='hac-bao-ve-bai-dap') {
    yield* putCraneProof(accountId,birdId,trial,now);
  }
}

export function* readCranePending(accountId,birdId=legacyCraneId) {
  const pending={craneLandings:[],craneTraining:0,craneElite:false,craneEscort:false};
  const rows=yield query(`select source,count(*) as total from @loot_receipts
    where account_id=? and window_key=? and claimed_at is null and source like 'crane-proof:%'
    group by source order by source`,accountId,scope(birdId));
  for (const {source,total} of rows) {
    const id=source.slice(prefix.length);
    if (id==='train') pending.craneTraining=Number(total);
    else if (id==='hac-tran-gio') pending.craneElite=true;
    else if (id==='hac-bao-ve-bai-dap') pending.craneEscort=true;
    else if (id.startsWith('land-')) pending.craneLandings.push(id.slice(5));
  }
  return pending;
}

export function* findCraneProof(accountId,id,birdId=legacyCraneId) {
  const rows=yield query(`select event_id from @loot_receipts where account_id=? and source=? and window_key=? and claimed_at is null
    order by rolled_at,event_id limit 100`,accountId,prefix+id,scope(birdId));
  const events=rows.map(row=>row.event_id);
  const proof={
    craneTraining:id==='train'?events.length:0,
    craneElite:id==='hac-tran-gio' && events.length>0,
    craneEscort:id==='hac-bao-ve-bai-dap' && events.length>0,
    craneLandings:id.startsWith('land-') && events.length?[id.slice(5)]:[]
  };
  return {events,proof};
}

export function* retireCraneProofs(accountId,birdId,now) {
  yield query(`update @loot_receipts set claimed_at=? where account_id=? and window_key=?
    and source like 'crane-proof:%' and claimed_at is null`,now,accountId,scope(birdId));
}
