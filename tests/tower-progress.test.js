import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {openAccountStore} from '../scripts/account-store.mjs';
import {openPostgresAccountStore} from '../scripts/pg-account-store.mjs';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {applyTower,canAttempt,getTower,weeklyChallenge,weekKey} from '../src/tower/progress.js';

const monday=Date.parse('2026-12-13T17:00:00Z');
const clear=(floor,ms=45_000,weekly=false)=>({type:'clear',floor,ms,weekly});

test('Thanh Mộc Cảnh limits admission, resets weekly stock at midnight UTC+7 and grants floors once',()=>{
  const {player}=restorePlayer({tier:'luyen-khi-3'});
  assert.equal(canAttempt(restorePlayer({tier:'luyen-khi-2'}).player,1),false);
  assert.equal(weekKey(monday-1),'2026-12-07');
  assert.equal(weekKey(monday),'2026-12-14');
  assert.notDeepEqual(weeklyChallenge(monday-1).order,weeklyChallenge(monday).order);
  const play=command=>applyTower(player,command,monday-1);
  for(const invalid of [clear(0),clear(2),clear(1,180001),clear(1,-1),clear(1,NaN)]) assert.ok(!play(invalid).ok);
  for(let floor=1;floor<=10;floor++) assert.ok(play(clear(floor)).rewards.length>0);
  assert.ok(!play(clear(11)).ok);
  assert.equal(play(clear(10,44000)).rewards.length,0);
  assert.equal(play(clear(10,46000)).tower.times[10],44000);
  assert.ok(play(clear(1,30100,true)).rewards.length>0);
  const buy={type:'buy',id:'cuc-linh-tuy'};
  assert.ok(play(buy).ok);
  assert.ok(!play(buy).ok);
  assert.ok(play({type:'buy',id:'truc-diep'}).ok);
  assert.ok(!play({type:'equip',slot:'title',id:'truc-diep'}).ok);
  assert.ok(play({type:'equip',slot:'look',id:'truc-diep'}).ok);
  const loaded=restorePlayer(snapshotPlayer(player)).player;
  const tower=getTower(loaded,monday);
  assert.equal(tower.weekly.highest,0);
  assert.equal(tower.highest,10);
  assert.deepEqual(tower.weekly.purchases,{});
  assert.equal(tower.equipped.look,'truc-diep');
  assert.ok(!tower.cosmetics.includes('de-nhat'));
  assert.ok(!applyTower(loaded,{...clear(1,1500,true),week:weekKey(monday-1)},monday).ok);
  assert.deepEqual(loaded.equipment.inventory,[]);
});

async function exerciseStore(store) {
  async function seed(name) {
    const account=await store.openSession(name,{salt:'s',passwordHash:'h'},name,Date.now()+60_000);
    await store.createCharacter(name,{name,appearance:'male',skin:'default'});
    const progress={tier:'truc-co-1',spiritRoots:{awakened:true,rootIds:['kim']},
      cultivation:{initiation:{learned:true,element:'kim'}}};
    assert.equal((await store.save(name,0,progress,undefined,{trusted:true})).status,200);
    return command=>store.tower(account.id,command,monday);
  }
  const a=await seed('Lâm'),b=await seed('Vũ');
  const first=await a(clear(1));
  assert.ok(first.record);
  assert.equal((await b(clear(1,35000))).board.permanent[0].name,'Vũ');
  assert.equal((await a(clear(1,41000))).record,false);
  for(let floor=2;floor<=10;floor++) await a(clear(floor));
  const claim={type:'claim',floor:5};
  const chest=await a(claim);
  assert.ok(chest.ok);
  assert.equal((await a(claim)).ok,false);
  assert.ok((await a({type:'claim',floor:10})).tower.cosmetics.includes('so-nhap'));
  for(let floor=2;floor<=10;floor++) await b(clear(floor,15000));
  const {tower,board,progress,revision}=await a({type:'view'});
  assert.equal(board.first.name,'Lâm');
  assert.equal(board.permanent[0].name,'Vũ');
  assert.ok(board.permanent[1].mine);
  assert.equal(progress.journeys['tu-luyen'].alchemy.materials.core,2);
  assert.equal(progress.equipment.materials['tan-trang-kiem-pho'],3);
  const tampered={...progress,tower:{...tower,points:99999,claimed:[]}};
  assert.equal((await store.save('Lâm',revision,tampered)).status,200);
  assert.deepEqual((await a({type:'view'})).tower,tower);
  const buy={type:'buy',id:'linh-thiet',revision:revision+1};
  assert.ok((await a(buy)).ok);
  assert.ok(!(await a(buy)).ok);
  await a(clear(1,40000,true));
  const equip={type:'equip',slot:'title',id:'de-nhat'};
  assert.ok((await a(equip)).ok);
  await b(clear(1,39000,true));
  assert.ok(!(await a(equip)).ok);
  assert.equal((await a({type:'view'})).tower.equipped.title,undefined);
}

test('SQLite protects tower rewards, records the first clear and ranks by best time',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'tower-store-'));
  const store=await openAccountStore(join(dir,'game.sqlite'));
  t.after(async()=>{store.close();await rm(dir,{recursive:true,force:true});});
  await exerciseStore(store);
});

let PGlite;
try { ({PGlite}=await import('@electric-sql/pglite')); } catch {}
test('Postgres applies the same tower transactions as SQLite',{skip:!PGlite},async t=>{
  const pg=new PGlite();
  t.after(()=>pg.close());
  await pg.exec('create role anon; create role authenticated;');
  const migrations=new URL('../supabase/migrations/',import.meta.url);
  for(const file of (await readdir(migrations)).filter(name=>name.endsWith('.sql')).sort()) {
    await pg.exec(await readFile(new URL(file,migrations),'utf8'));
  }
  const query=db=>async(sql,params)=>(await db.query(sql,params)).rows;
  await exerciseStore(openPostgresAccountStore({query:query(pg),transaction:fn=>pg.transaction(tx=>fn(query(tx)))}));
});
