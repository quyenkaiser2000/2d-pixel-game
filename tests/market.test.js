import {DatabaseSync} from 'node:sqlite';
import {pillGrades,pillRecipes,pillQualities} from '../src/characters/alchemy.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtemp,rm,readdir,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openAccountStore} from '../scripts/account-store.mjs';
import {openPostgresAccountStore} from '../scripts/pg-account-store.mjs';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {marketItem,marketStock,marketSlots,listingDuration,pastMarketItem} from '../src/characters/market.js';
import {equipmentItems} from '../src/characters/equipment.js';
const tab='a'.repeat(36);
async function fixture(t,postgres=false) {
  let store,db;
  if (postgres) {
    const {PGlite}=await import('@electric-sql/pglite');
    const pg=new PGlite();
    t.after(()=>pg.close());
    await pg.exec('create role anon;create role authenticated;');
    const dir=new URL('../supabase/migrations/',import.meta.url);
    for (const name of (await readdir(dir)).filter(n=>n.endsWith('.sql')).sort())
      await pg.exec(await readFile(new URL(name,dir),'utf8'));
    const query=db=>async (sql,params)=>(await db.query(sql,params)).rows;
    let chain=Promise.resolve();
    store=openPostgresAccountStore({query:query(pg),transaction:fn=>{
      const task=chain.then(()=>pg.transaction(tx=>fn(query(tx))));
      chain=task.catch(()=>{});
      return task;
    }});
  } else {
    const dir=await mkdtemp(join(tmpdir(),'market-'));
    store=await openAccountStore(join(dir,'game.sqlite'),join(dir,'legacy.json'));
    db=new DatabaseSync(join(dir,'game.sqlite'));
    t.after(async()=>{db.close();await store.close();await rm(dir,{recursive:true,force:true});});
  }
  async function user(name,level=5,setup=()=>{}) {
    const hash=name.padEnd(64,'a');
    const a=await store.openSession(name,{salt:'s',passwordHash:'p'},hash,Date.now()+5*listingDuration);
    await store.createCharacter(hash,{name,appearance:'male',skin:'default'});
    const {player}=restorePlayer({tier:'luyen-khi-'+level,spiritRoots:{awakened:true,rootIds:['kim']},journeys:{'tu-luyen':{learned:true,element:'kim'}}});
    player.equipment.materials.fang=10;
    player.currency.linhThach=500;
    setup(player);
    assert.equal((await store.save(hash,0,snapshotPlayer(player),undefined,{trusted:true})).status,200);
    assert.equal((await store.play(hash,tab,'claim')).status,200);
    const read=()=>store.publicAccount(a);
    const run=async(cmd,now)=>store.market(hash,tab,cmd&&{revision:(await read()).revision,...cmd},now);
    return {run,hash,read,view:async now=>(await run(undefined,now)).view};
  }
  return {user,store,db};
}
const sale={action:'sell',key:'fang',price:7,qty:5};
for (const pg of [false,true]) test('Phường Thị · mua lẻ, tranh lô cuối, thuế và nhận đúng một lần '+(pg?'Postgres':'SQLite'),async t=>{
  const {user,store}=await fixture(t,pg);
  const a=await user('alpha',7),b=await user('bravo',3),c=await user('charlie');
  const revision=(await a.read()).revision;
  assert.equal((await a.run(sale)).status,200);
  assert.equal((await a.run({...sale,revision})).status,409);
  assert.equal((await a.read()).progress.equipment.materials.fang,5);
  const lot=(await b.view()).lots[0].id;
  const buy={action:'buy',lot,qty:2,price:7};
  assert.equal((await a.run(buy)).status,409);
  assert.equal((await b.run({...buy,price:2})).status,409);
  assert.equal((await store.play(a.hash,tab,'release')).status,200);
  assert.equal((await b.run(buy)).status,200);
  const result=await Promise.all([b.run({...buy,qty:3}),c.run({...buy,qty:3})]);
  assert.deepEqual(result.map(r=>r.status).sort(),[200,409]);
  assert.equal((await b.read()).progress.equipment.materials.fang+(await c.read()).progress.equipment.materials.fang,25);
  await store.play(a.hash,tab,'claim');
  assert.equal((await store.market(a.hash,tab,'notice')).pending,1);
  assert.equal((await a.view()).payout,33);
  assert.equal((await a.run({action:'claim'})).status,200);
  assert.equal((await a.run({action:'claim'})).status,409);
  assert.equal((await a.view()).balance,533);
  assert.equal((await a.view()).history.filter(e=>e.action==='sold').length,2);
  assert.equal((await b.view()).balance+(await c.view()).balance,965);
});
test('Khóa +1 vĩnh viễn sau chuyển rèn, khóa trang bị đang mặc, trang bị trùng mã có ô riêng',async t=>{
  const {user,store}=await fixture(t);
  const item='hoang-ha-ring',second=item+'#2';
  const a=await user('alpha',6,p=>{
    p.equipment.inventory=[item,second,item+'#3',item+'#4'];
    p.equipment.enhancements[item]=2;
    p.equipment.equipped.ring=item+'#3';
    p.equipment.materials['an-chuyen-ren']=1;
  });
  const b=await user('beta',4,p=>p.equipment.inventory=[item]);
  const sell=key=>a.run({action:'sell',key,qty:1,price:25});
  assert.equal((await sell(item)).status,409);
  const move=await store.loot(a.hash,tab,{action:'transfer',id:item,targetId:second,revision:(await a.read()).revision});
  assert.equal(move.status,200);
  for (const id of [item,second,item+'#3']) assert.equal((await sell(id)).status,409);
  assert.deepEqual((await a.view()).bag.filter(m=>m.id.startsWith(item)).map(m=>m.id),[item+'#4']);
  assert.equal((await sell(item+'#4')).status,200);
  const lot=(await b.view()).lots[0].id;
  assert.equal((await b.run({action:'buy',qty:1,lot,price:25})).status,200);
  assert.deepEqual((await b.read()).progress.equipment.inventory,[item,second]);
});
test('Cảnh giới, giá, số ô, thu hồi, hết hạn, đăng lại, trả hàng và lọc lịch sử',async t=>{
  const {user}=await fixture(t);
  assert.deepEqual([3,5,7,9,10,11].map(marketSlots),[0,3,5,7,7,10]);
  assert.equal((await (await user('low',2)).run()).status,403);
  assert.equal((await (await user('viewer',3)).run(sale)).status,403);
  const a=await user('seller');
  for (const qty of [0,-1,1.5,11,'1']) assert.equal((await a.run({...sale,qty})).status,409);
  for (const price of [0,1,31,1.1]) assert.equal((await a.run({...sale,price})).status,409);
  const at=Date.now();
  for(let i=0;i<3;i++) assert.equal((await a.run({...sale,qty:1},at)).status,200);
  assert.equal((await a.run(sale)).status,409);
  const [one,two]=(await a.view()).lots;
  assert.equal((await a.run({action:'cancel',lot:one.id})).status,200);
  const later=at+listingDuration+1;
  assert.equal((await a.run({action:'relist',lot:two.id,price:8},later)).status,200);
  assert.equal((await a.run({action:'claim'},later)).status,200);
  assert.equal((await a.read()).progress.equipment.materials.fang,9);
  assert.equal((await a.view(later)).lots.length,1);
});
test('Không mất tiền khi túi đầy, không bán quà điểm danh',async t=>{
  const {user,store}=await fixture(t);
  const a=await user('alpha',5,p=>p.equipment.inventory=['hoang-ha-ring']);
  const b=await user('beta',5,p=>p.equipment.inventory=equipmentItems.slice(0,50).map(i=>i.id));
  await a.run({action:'sell',key:'hoang-ha-ring',price:20,qty:1});
  const lot=(await b.view()).lots[0].id;
  assert.equal((await b.run({action:'buy',qty:1,price:20,lot})).status,409);
  assert.equal((await b.view()).balance,500);
  for(let i=0;i<3;i++) {
    const revision=(await a.read()).revision;
    assert.equal((await store.daily(a.hash,tab,{action:'checkin',revision},Date.now()+i*listingDuration)).status,200);
  }
  assert.equal((await a.view()).bag.some(m=>m.id==='linh-thiet'),false);
  assert.equal((await a.run({action:'sell',key:'linh-thiet',qty:1,price:10})).status,409);
});
test('Hạn mức 3 = đang treo + đã bán, trả chỗ khi hủy, không trừ hai lần khi đăng lại',async t=>{
  const {user}=await fixture(t);
  const a=await user('alpha'), b=await user('beta');
  const midnight=(await a.view()).quota.reset;
  const before=midnight-5000,after=midnight+100;
  const sell=(qty,now)=>a.run({...sale,qty},now);
  assert.equal((await sell(4,before)).status,409);
  assert.equal((await sell(3,before)).status,200);
  const lot=(await a.view(before)).lots[0].id;
  assert.equal((await b.run({action:'buy',lot,qty:1,price:7},before)).status,200);
  let {quota}=await a.view(before);
  assert.deepEqual([quota.listed,quota.sold,quota.used],[2,1,3]);
  assert.equal((await sell(1,before)).status,409);
  await a.run({action:'cancel',lot},before);
  assert.equal((await a.view(before)).quota.used,1);
  assert.equal((await sell(3,before)).status,409);
  assert.equal((await a.run({action:'relist',lot,price:8},before)).status,200);
  assert.equal((await a.view(before)).quota.used,3);
  assert.equal((await a.view(after)).quota.used,2);
  assert.equal((await sell(1,after)).status,200);
  assert.equal((await a.view(after+listingDuration)).quota.used,0);
});
test('Linh thảo, đan dược và số dư được lưu sau nhận, từ chối sai phiên',async t=>{
  const {user,store}=await fixture(t);
  const a=await user('alpha',7,p=>{
    p.cultivation.initiation.learned=true; p.cultivation.initiation.element="kim";
    p.cultivation.initiation.alchemy.materials.herb=4;
    p.cultivation.initiation.alchemy.pills['trung-ky']=2;
  });
  const b=await user('beta');
  assert.equal((await store.market(a.hash,'b'.repeat(36))).status,423);
  for(const [key,price] of [['alchemy:herb',3],['pill:trung-ky',15]]) {
    assert.equal((await a.run({...sale,key,qty:2,price})).status,200);
    const lot=(await b.view()).lots[0].id;
    assert.equal((await b.run({action:'buy',lot,qty:2,price})).status,200);
  }
  const alchemy=restorePlayer((await b.read()).progress).player.cultivation.initiation.alchemy;
  assert.equal(alchemy.materials.herb,2);
  assert.equal(alchemy.pills['trung-ky'],2);
});
test('Hạn mức riêng của vật phẩm tính cả hàng đang treo và đã bán, kể cả khi chia lô',async t=>{
  const {user}=await fixture(t);
  const key='cuc-linh-tuy';
  const a=await user('alpha',7,p=>p.equipment.materials[key]=4), b=await user('beta');
  const at=Date.now();
  const sell=(qty,price=64)=>a.run({action:'sell',key,qty,price},at);
  assert.equal((await sell(1,15)).status,409);
  assert.equal((await sell(1,65)).status,409);
  assert.equal((await sell(3)).status,409);
  assert.equal((await sell(2)).status,200);
  const lot=(await b.view(at)).lots[0].id;
  const buy={action:'buy',lot,qty:1,price:64};
  assert.equal((await b.run(buy,at+listingDuration)).status,409);
  assert.equal((await b.run(buy,at)).status,200);
  assert.equal((await sell(1)).status,409);
  assert.equal((await a.run({action:'cancel',lot},at)).status,200);
  assert.equal((await sell(2)).status,409);
  assert.equal((await sell(1,16)).status,200);
  assert.equal((await a.view(at)).quota.items[key],2);
  assert.equal((await a.run({...sale,qty:3},at)).status,200);
});
for (const pg of [false,true]) test('Thư Phường Thị · riêng tư, đọc độc lập và không phát thưởng lần hai '+(pg?'Postgres':'SQLite'),async t=>{
  const {user,store}=await fixture(t,pg);
  const a=await user('seller',7), b=await user('buyer'), c=await user('other');
  const mail=(who,read,now)=>store.market(who.hash,tab,{action:'mail',read},now);
  const at=Date.now();
  await a.run(sale,at);
  const lot=(await b.view(at)).lots[0].id;
  const buy={action:'buy',qty:1,price:7,lot};
  assert.equal((await b.run({...buy,price:4},at)).status,409);
  assert.equal((await mail(a)).unread,0);
  for (let i=0;i<2;i++) assert.equal((await b.run(buy,at+i)).status,200);
  const rev=(await a.read()).revision;
  const inbox=await mail(a);
  assert.equal(inbox.unread,2);
  const receipt=inbox.messages[1];
  assert.deepEqual([receipt.sold,receipt.item,receipt.qty,receipt.total,receipt.tax],[true,'fang',1,7,1]);
  assert.equal(inbox.messages[0].tax,0);
  assert.deepEqual((await mail(c,receipt.id)).messages,[]);
  assert.equal((await store.market(a.hash,tab,'notice')).unread,2);
  assert.equal((await mail(a,receipt.id)).unread,1);
  assert.equal((await mail(a,receipt.id)).unread,1);
  assert.equal((await mail(a,'all')).unread,0);
  const buyer=await mail(b);
  assert.equal(buyer.unread,2);
  assert.equal(buyer.messages[1].sold,false);
  assert.equal(buyer.messages[1].tax,0);
  assert.equal((await a.read()).revision,rev);
  assert.equal((await a.view()).payout,13);
  assert.equal((await b.view()).balance,486);
  assert.equal((await a.run({action:'claim'})).status,200);
  assert.equal((await mail(a)).unread,0);
  assert.equal((await a.view()).balance,513);
});

test('Mỗi đan phương có bốn khung giá, chuyển đúng phẩm kể cả kho Trúc Cơ riêng',()=>{
  const {player}=restorePlayer({});
  const stock=marketStock(player);
  for (const recipe of pillRecipes.filter(r=>!r.tutorial)) {
    let min=0,max=0;
    for (const q of pillQualities) {
      const key='pill:'+recipe.id+(q.id==='ha'?'':':'+q.id);
      const item=marketItem(key);
      assert.equal(item.grade,q.label);
      assert.ok(item.min>min && item.max>max && item.max>=item.min && item.description);
      min=item.min;
      max=item.max;
      stock.get(key).count+=2;
    }
    stock.get('pill:'+recipe.id+':thuong').count--;
    assert.deepEqual(pillGrades(player,recipe.id),{ha:2,trung:2,thuong:1,cuc:2});
  }
  assert.equal(player.cultivation.breakthroughPills,7);
  assert.equal(marketItem('pill:nhap-mon'),undefined);
  assert.equal(marketItem('pill:truc-co:fake'),undefined);
});

for (const pg of [false,true]) test('Đan ký gửi · đúng phẩm khi mua lẻ, nhận thư, thu hồi và khóa bán lại '+(pg?'Postgres':'SQLite'),async t=>{
  const {user,store}=await fixture(t,pg);
  const a=await user('maker',9,p=>{
    const alchemy=p.cultivation.initiation.alchemy;
    alchemy.pills['thanh-tam']=4;
    alchemy.graded['thanh-tam']={cuc:2,thuong:1};
  });
  const b=await user('buyer',7);
  const key='pill:thanh-tam:cuc',cmd={action:'sell',key,price:70,qty:2};
  const grades=async u=>pillGrades(restorePlayer((await u.read()).progress).player,'thanh-tam');
  for (const change of [{price:57},{price:99},{qty:3},{key:'pill:thanh-tam:trung'}]) {
    assert.equal((await a.run({...cmd,...change})).status,409);
  }
  assert.equal((await a.run(cmd)).status,200);
  assert.deepEqual(await grades(a),{ha:1,trung:0,thuong:1,cuc:0});
  assert.equal((await a.run({...cmd,key:'pill:thanh-tam',price:20,qty:1})).status,409);
  const lot=(await b.view()).lots[0].id;
  assert.equal((await b.run({action:'buy',lot,price:70,qty:1})).status,200);
  assert.deepEqual(await grades(b),{ha:0,trung:0,thuong:0,cuc:1});
  assert.ok(!(await b.view()).bag.some(r=>r.id===key));
  assert.equal((await b.run({...cmd,qty:1})).status,409);
  for (const u of [a,b]) {
    const inbox=await store.market(u.hash,tab,{action:'mail',read:'all'});
    assert.equal(inbox.messages[0].item,key);
  }
  assert.equal((await a.run({action:'cancel',lot})).status,200);
  assert.equal((await a.view()).quota.items['pill:thanh-tam'],1);
  assert.equal((await a.run({action:'claim'})).status,200);
  assert.deepEqual(await grades(a),{ha:1,trung:0,thuong:1,cuc:1});
  assert.equal((await a.run({...cmd,qty:1})).status,200);
  assert.equal((await a.view()).quota.items['pill:thanh-tam'],2);
});

test('Giới hạn mua cùng người bán cộng dồn nhiều loại đan và nhiều lô',async t=>{
  const {user}=await fixture(t);
  const a=await user('seller',9,p=>Object.assign(p.cultivation.initiation.alchemy.pills,{'so-ky':4,'tu-khi':2}));
  const b=await user('buyer',7);
  for (const key of ['pill:so-ky','pill:tu-khi']) assert.equal((await a.run({...sale,key,qty:2})).status,200);
  const [first,second]=(await b.view()).lots;
  const buy=(lot,qty)=>b.run({action:'buy',lot:lot.id,qty,price:7});
  assert.equal((await buy(first,2)).status,200);
  assert.equal((await b.view()).lots.find(l=>l.id===second.id).buyLeft,1);
  assert.equal((await buy(second,2)).status,409);
  assert.equal((await buy(second,1)).status,200);
  assert.equal((await buy(second,1)).status,409);
  assert.equal((await b.view()).balance,479);
});

test('Món đã bỏ khỏi game tự rời sạp, người bán vẫn nhận tiền phần đã bán, bảng và lịch sử vẫn mở được',async t=>{
  const {user,db}=await fixture(t);
  const a=await user('cusap',9),b=await user('khach');
  assert.equal((await a.run({...sale,qty:3})).status,200);
  assert.equal((await a.run({...sale,qty:2})).status,200);
  const [one,two]=(await b.view()).lots.map(({id})=>id);
  assert.equal((await b.run({action:'buy',lot:one,qty:1,price:7})).status,200);
  db.exec("update market_lots set item='long-hac-rung';update market_log set item='long-hac-rung'");
  assert.equal((await b.run({action:'buy',lot:two,qty:1,price:7})).status,409);
  const seen=await b.view();
  assert.deepEqual(seen.lots,[]);
  assert.equal(pastMarketItem(seen.history[0].item).name,'Vật phẩm đã gỡ bỏ');
  const mine=await a.view();
  assert.ok(mine.payout>0);
  assert.equal((await a.run({action:'claim'})).status,200);
  assert.equal((await a.view()).payout,0);
  assert.equal(db.prepare('select count(*) as n from market_lots').get().n,0);
});

test('Trứng linh thú bán được, người mua mở ra linh thú, Thú Linh Thạch thì không',async t=>{
  const {user,store}=await fixture(t);
  const a=await user('bantrung',5,p=>Object.assign(p.equipment.materials,{'trung-ho':1,'thu-linh-thach':5}));
  const b=await user('muatrung',4);
  const sell={action:'sell',key:'trung-ho',price:150,qty:1};
  assert.equal((await a.run({...sale,key:'thu-linh-thach',qty:1})).status,409);
  assert.equal((await a.run({...sell,price:149})).status,409);
  assert.equal((await a.run(sell)).status,200);
  const lot=(await b.view()).lots[0].id;
  assert.equal((await b.run({action:'buy',lot,qty:1,price:150})).status,200);
  const bought=await b.read();
  assert.equal(bought.progress.equipment.materials['trung-ho'],1);
  const hatched=await store.loot(b.hash,tab,{action:'tiger',id:'hatch',revision:bought.revision});
  assert.equal(hatched.status,200);
  assert.ok((await b.read()).progress.journeys.ho.slots.some(Boolean));
  assert.ok(!(await a.read()).progress.equipment.materials['trung-ho']);
});
