import {relics} from '../src/maps/kiem-trung/wilderness.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createRegionalHunts} from '../scripts/regional-hunts.mjs';
import {createTrialRoom} from '../scripts/trial-room.mjs';
import {trialById,trialSpawns} from '../src/maps/trials.js';
import {huntCamps,huntSpecies} from '../src/maps/regional-hunts.js';
import {lootSources,foundationDrops} from '../src/characters/loot-catalog.js';
import {canWalk,encounters,landscape,markers,spawn,sealY,altar,throne,camps,mapWidth,mapHeight,fork,paths,flights,landing,roadRadius,sites,gates,plans,pool,bridge,dock,creekX,lakeDepth,footprints,cell,cols,onCourt} from '../src/maps/kiem-trung/layout.js';
import {frameOf,covers} from '../src/maps/kiem-trung/scenery.js';
import {frames} from '../src/maps/kiem-trung/atlas.js';
import {canWalk as desertWalk} from '../src/maps/sa-mac/layout.js';
import {describeItem} from '../src/ui/item-detail.js';

// Loang từ cổng vào, bước 8 px, trả về hàm hỏi "tới được không".
function reachable(open) {
  const seen=new Set(), queue=[spawn], key=(x,y)=>x*10000+y;
  seen.add(key(...spawn));
  for (let i=0;i<queue.length;i++) for (const [dx,dy] of [[8,0],[-8,0],[0,8],[0,-8]]) {
    const x=queue[i][0]+dx, y=queue[i][1]+dy;
    if (seen.has(key(x,y)) || !canWalk(x,y,open)) continue;
    seen.add(key(x,y)); queue.push([x,y]);
  }
  return (x,y)=>[-8,0,8].some(a=>[-8,0,8].some(b=>seen.has(key(Math.round((x-spawn[0])/8)*8+spawn[0]+a,Math.round((y-spawn[1])/8)*8+spawn[1]+b))));
}

test('Kiếm Trủng: đi được tới mọi khu và mọi quái, Vạn Kiếm Đài chỉ mở khi phá kết giới',()=>{
  const closed=reachable(false), open=reachable(true);
  for (const {name,x,y} of markers.slice(0,-1)) assert.ok(closed(x,y),name);
  assert.ok(!closed(altar.x,altar.y+200) && !closed(altar.x,sealY-60));
  assert.ok(open(altar.x,altar.y+200));
  for (const {rank,x,y} of encounters()) {
    assert.ok(canWalk(x,y,true),rank);
    assert.ok(rank==='boss'?open(x,y):closed(x,y),`${rank} ${x} ${y}`);
  }
  // Vừa vào không bị quái vây: trại gần nhất còn ngoài tầm nhìn thấy.
  assert.ok(camps.every(([,x,y])=>Math.hypot(x-spawn[0],y-spawn[1])>400));
  for (const kind of Object.keys(frames).filter(kind=>kind!=='cairn')) assert.ok(landscape().props.some(p=>p.kind===kind),kind);
  for (const art of ['co-vat','yeu-thu']) assert.ok(existsSync(new URL(`../assets/maps/kiem-trung/${art}.webp`,import.meta.url)));
});

test('Kiếm Trủng: nới khoảng cách, giữ nguyên cỡ đài và cổng, mở rộng hồ',()=>{
  assert.deepEqual([mapWidth,mapHeight,...spawn,sealY],[7200,5760,3600,5244,gates[1].y+4]);
  assert.deepEqual(altar,{x:3600,y:960,rx:470,ry:292});
  assert.deepEqual(pool,{x:5844,y:3984,rx:420,ry:230});
  assert.equal(sites.length,9);
  assert.equal(encounters().length,57);
  for(const [,x,y] of camps)assert.ok(canWalk(x,y,false),[x,y].join());
  const [,y,,h]=plans[1];
  // Include the stair run and the full raster bounds, even transparent pixels.
  assert.ok(gates[0].y-290-(y+h+64)>=160);
  assert.ok(gates[1].y-290*gates[1].size-(altar.y+360)>=160);
  for(const [,x,y] of sites){
    for(const [u,v,w,h] of [...plans,[altar.x,altar.y,565,360]]){
      if(Math.abs(u-x)<w&&Math.abs(v-y)<h)continue;
      // 640×360 logical pixels, minimum zoom .7, up to .43 camera lead.
      assert.ok(Math.abs(u-x)>w+64+320/.7||Math.abs(v-y)>h+64+360*.93/.7);
    }
  }
});

test('Kiếm Trủng: chân vật chắn đường đúng vị trí, tim đường thông suốt',()=>{
  const {props,road}=landscape();
  for(const p of props){
    assert.ok(frameOf(p).every(Number.isFinite),p.kind);
    for(const [x,y,w] of footprints(p)){
      assert.equal(canWalk(x,y),false,p.kind);
      assert.ok(road[Math.round(y/cell)*cols+Math.round(x/cell)]>=w+roadRadius+40,p.kind);
      const courtLamp=p.kind==='lamp'&&[[6,198,-37],[3,218,123]].some(([i,dx,dy])=>
        Math.abs(p.x-plans[i][0])===dx&&p.y===plans[i][1]+dy);
      if(!courtLamp&&p.kind!=='gate'&&!(p.kind==='censer'&&p.y>spawn[1]))assert.ok(!onCourt(x,y),p.kind);
    }
  }
  for(const route of paths)for(let i=1;i<route.length;i++){
    const [x,y]=route[i-1],[u,v]=route[i],steps=Math.ceil(Math.hypot(u-x,v-y)/cell);
    for(let j=0;j<=steps;j++)assert.ok(canWalk(x+(u-x)*j/steps,y+(v-y)*j/steps));
  }
});

test('Kiếm Trủng: máy chủ mở phòng đủ quái, hạ hết quái và hộ pháp mới tới boss',()=>{
  const plan=trialById.get('kiem-trung'), spawns=trialSpawns(plan);
  assert.equal(plan.level,11);
  assert.deepEqual(['normal','elite','mini','boss'].map(rank=>spawns.filter(s=>s.rank===rank).length),[...plan.counts,1]);
  const room=createTrialRoom(plan,{preview:true,mode:0,expiresAt:9e9},1,()=>true,()=>1,()=>{}), home=spawns.at(-1);
  const [boss]=room.nearby(home), mob=boss.snapshot(1000);
  assert.equal(mob.species,'kiem-trung-boss-0');
  assert.equal(huntSpecies.get(mob.species).name,'Vạn Kiếm Khôi');
  assert.equal(boss.pull,undefined,'boss không bị chiêu nào kéo');
});

const lord=huntCamps.get('sa-mac').find(camp=>camp.id==='hau-tho-thach-quan');
const [home]=lord.points;
const hero=(id,x,y,realmId='truc-co')=>({accountId:id,realmId,map:'sa-mac',health:{hp:9000,deadUntil:0},state:{x,y,d:1},trail:[],
  stats:{attack:1,defense:20,maxHp:9000}});
function field({store=async()=>[],hitPlayer=()=>true}={}) {
  const hunts=createRegionalHunts(new Map([['sa-mac',desertWalk]]),{store,notify(){},hitPlayer});
  const find=()=>hunts.nearby('sa-mac',{x:home[0],y:home[1]}).find(hunt=>hunt.key.startsWith(lord.id));
  return {hunts,find};
}

test('Hậu Thổ Thạch Quân: đứng nơi rộng, không đánh khách qua đường, bị đánh mới đuổi',()=>{
  const {hunts,find}=field(), boss=find();
  for (let a=0;a<12;a++) assert.ok(desertWalk(home[0]+130*Math.cos(a*Math.PI/6),home[1]+110*Math.sin(a*Math.PI/6)),'góc '+a);
  for (const camp of huntCamps.get('sa-mac')) if (camp!==lord) for (const [x,y] of camp.points) assert.ok(Math.hypot(x-home[0],y-home[1])>300,camp.name);
  let now=1000;
  const run=(player,ms)=>{ const phases=new Set(); for (const end=now+ms;now<end;now+=100) { hunts.tick([player],now,.1); phases.add(boss.snapshot(now).phase); } return phases; };
  const passer=hero(1,home[0]+230,home[1]);
  assert.deepEqual([...run(passer,6000)],['idle']);
  assert.ok(hunts.snapshots('sa-mac',{x:home[0]+700,y:home[1]},now).some(mob=>mob.species===lord.id),'nhìn thấy từ xa');
  assert.ok(boss.hit(passer,1,now,{reflected:100}));
  assert.ok(run(passer,6000).has('windup'));
  // Chạy xa thì nó bỏ cuộc và hồi đầy máu.
  run(hero(1,home[0],home[1]+900),16000);
  assert.equal(boss.snapshot(now).hp,lord.hp);
});

test('Hậu Thổ Thạch Quân: ai góp từ 10% máu đều có thưởng, mười phút sau mới sống lại',async ()=>{
  const saved=[];
  const {hunts,find}=field({store:async(source,event,ids)=>{ saved.push({source,ids}); return []; }}), boss=find();
  const [a,b,c]=[hero(1,home[0]+60,home[1]),hero(2,home[0],home[1]+60),hero(3,home[0]-60,home[1])];
  assert.ok(boss.hit(a,1,1000,{reflected:lord.hp*.5}));
  assert.ok(boss.hit(b,1,1100,{reflected:lord.hp*.05}));
  assert.ok(boss.hit(c,1,1200,{reflected:lord.hp}));
  await hunts.flush(1300);
  assert.equal(saved[0].source,lord.id);
  assert.deepEqual(saved[0].ids.sort(),[1,3]);
  hunts.tick([],1200+lord.respawn-1000,.1);
  assert.equal(boss.snapshot(1300).hp,0);
  hunts.tick([],1200+lord.respawn,.1);
  assert.equal(boss.snapshot(1300).hp,lord.hp);
});

// Hậu Thổ Thạch Quân là boss ngoài đồng, không chia độ khó nên chỉ có một mức tỷ lệ.
test('Mỗi loại Tinh có một nguồn chính, tỷ lệ và số lượng tăng theo độ khó, được ghi trong mô tả; cơ duyên chỉ thêm một ít',()=>{
  const chance={thuy:['hac-giao-do-kiep'],hoa:['hoa-quy-ngan-nam']};
  const from={kim:'kiem-trung',moc:'van-moc',thuy:'ice-boss',hoa:'xich-diem',tho:'hau-tho-thach-quan'};
  for (const [element,source] of Object.entries(from)) {
    const id='alchemy:tinh-'+element;
    assert.deepEqual(Object.entries(lootSources).filter(([,s])=>foundationDrops(s).some(({gift})=>gift.id===id)).map(([key])=>key).sort(),[source,...chance[element]??[]].sort());
    for (const place of chance[element]??[]) for (const {odds,counts} of foundationDrops(lootSources[place])) assert.ok(odds[0]<50 && counts[0]<=3,place);
    const {odds,counts}=lootSources[source].foundation;
    assert.deepEqual([odds,counts],element==='tho'?[[50],[3]]:[[50,65,80],[3,4,5]]);
    assert.ok(describeItem(id,{equipment:{inventory:[],materials:{},enhancements:{},equipped:{}},cultivation:{initiation:{}}}).sources.some(line=>line.includes((element==='tho'?'50%':'50/65/80%')+' · ×3'+(element==='tho'?'':'/4/5')+' khi đã Trúc Cơ')),id);
  }
  assert.deepEqual(lootSources['thien-loi'].foundation.counts,[4,6,9]);
  // Quặng Huyền cấp cũng tăng theo độ khó và không nằm trong phần ai cũng nhận.
  for (const [source,id] of [['thien-loi','loi-van-thiet'],['kiem-trung','tang-kiem-thiet']]) {
    const {odds,counts}=foundationDrops(lootSources[source]).find(({gift})=>gift.id===id);
    assert.deepEqual([odds,counts],[[50,65,80],[4,6,9]]);
    assert.ok(!lootSources[source].guaranteed.some(gift=>gift.id===id));
  }
});

test('Kiếm Trủng: cây có đất dưới chân, cự kiếm nằm trọn bên vách',()=>{
  const {props,margin,solid}=landscape();
  for(const p of props.filter(p=>p.w)){
    assert.ok(margin[Math.round(p.y/cell)*cols+Math.round(p.x/cell)]>=6,p.kind);
  }
  assert.ok(relics.length>=5&&relics.length<=7);
  for(const [x,y,angle,height,width,reach] of relics){
    for(let j=-15;j<height+10;j+=2){
      const radius=j<16?width+16:Math.abs(j-height+80)<44?reach+2:width+5;
      for(let i=-radius;i<=radius;i+=2){
        const u=x+i*Math.cos(angle)+j*Math.sin(angle),v=y+i*Math.sin(angle)-j*Math.cos(angle);
        const k=Math.round(v/cell)*cols+Math.round(u/cell);
        assert.ok(solid[k]&&margin[k]<6,`${x},${y}`);
      }
    }
  }
});

test('Kiếm Trủng: tim đường vuông góc bậc và đủ rộng suốt tuyến',()=>{
  assert.equal(roadRadius,48);
  for(const [index,plan] of plans.entries())for(const side of plan[8]){
    const [x,y]=landing(index,side);
    const ends=paths.flatMap(p=>[[p[0],p[1]],[p.at(-1),p.at(-2)]]);
    const matches=ends.filter(([[u,v]])=>Math.hypot(x-u,y-v)<=4);
    assert.equal(matches.length,1,plan.join()+side);
    const [[,[u,v]]]=matches;
    const [dx,dy]={e:[1,0],w:[-1,0],n:[0,-1],s:[0,1]}[side];
    assert.equal(Math.abs((u-x)*dy-(v-y)*dx),0);
    assert.ok((u-x)*dx+(v-y)*dy>=90);
  }
  for(const path of paths)for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1],[u,v]=path[i],len=Math.hypot(u-x,v-y);
    for(let d=0;d<len;d+=2)for(let w=-roadRadius;w<=roadRadius;w+=4){
      assert.ok(canWalk(x+((u-x)*d-(v-y)*w)/len,y+((v-y)*d+(u-x)*w)/len));
    }
  }
});

test('Kiếm Trủng: quét tám cạnh mỗi sân, chỉ mở ở bậc',()=>{
  plans.forEach(([x,y,w,h,c],index)=>{
    const corners=[[-w+c,-h],[w-c,-h],[w,-h+c/2],[w,h-c/2],
      [w-c,h],[-w+c,h],[-w,h-c/2],[-w,-h+c/2]];
    corners.forEach(([u,v],i)=>{
      const [a,b]=corners[(i+1)%8],steps=Math.ceil(Math.hypot(a-u,b-v));
      for(let j=0;j<steps;j++){
        const px=x+u+(a-u)*j/steps,py=y+v+(b-v)*j/steps;
        const mouth=flights[index].some(f=>Math.abs((px-f.x)*f.dx+(py-f.y)*f.dy)<=22
          &&Math.abs((px-f.x)*f.dy-(py-f.y)*f.dx)<=f.half);
        if(!mouth)assert.ok(!canWalk(px,py),[index,px,py].join());
      }
    });
    for(const f of flights[index])for(let d=-32;d<=f.run+8;d++){
      assert.ok(canWalk(f.x+d*f.dx,f.y+d*f.dy),[index,f.side,d].join());
    }
  });
  const signs=landscape().props.filter(p=>p.kind==='marker');
  assert.equal(signs.length,4);
  for(const p of signs)assert.ok(!onCourt(p.x,p.y)&&!canWalk(p.x,p.y));
});

test('Kiếm Trủng: cụm kiếm, bia và cây chừa bãi giao chiến',()=>{
  const {props,margin}=landscape();
  const of=kind=>props.filter(p=>p.kind===kind);
  const inside=(p,[,x,y,w,h])=>Math.hypot((p.x-x)/w,(p.y-y)/h)<=1;
  assert.equal(of('great').length,10);
  assert.ok(of('great').every(p=>inside(p,sites[8])));
  assert.ok(relics.length<=6);
  for(const p of of('stele'))assert.ok(inside(p,sites[4])||inside(p,sites[6]));
  const groups=new Map();
  for(const p of of('sword')){
    assert.ok(Number.isFinite(p.cluster));
    if(!groups.has(p.cluster))groups.set(p.cluster,[]);
    groups.get(p.cluster).push(p);
  }
  for(const group of groups.values()){
    assert.ok(group.length>=8&&group.length<=20);
    assert.ok(group.every(p=>p.flip===group[0].flip));
  }
  for(const p of props.filter(p=>p.w)){
    assert.ok(!inside(p,sites[8]));
    assert.ok(margin[Math.round(p.y/cell)*cols+Math.round(p.x/cell)]<100);
  }
  for(const [name,x,y,w,h] of sites){
    let total=0,free=0;
    for(let u=x-w;u<=x+w;u+=cell)for(let v=y-h;v<=y+h;v+=cell){
      if(Math.hypot((u-x)/w,(v-y)/h)>1)continue;
      total++;
      if(canWalk(u,v))free++;
    }
    assert.ok(free>=total/2,name);
  }
});

test('Kiếm Trủng Khẩu: chỉ qua cổng bắc, cặp lư hương và kỳ lân đối xứng',()=>{
  const [x,y,w,h]=plans[0],gate=gates[0];
  assert.deepEqual(flights[0].map(f=>f.side),['n']);
  for(let u=-w+90;u<=w-90;u+=cell)assert.ok(!canWalk(x+u,y+h));
  for(let u=0;u<=mapWidth;u+=cell)if(canWalk(u,gate.y))assert.ok(Math.abs(u-x)<115);
  for(let v=gate.y-80;v<=spawn[1];v++)assert.ok(canWalk(x,v));
  const objects=landscape().props.filter(p=>Math.abs(p.y-spawn[1])<300);
  for(const kind of ['guardian','censer']){
    const pair=objects.filter(p=>p.kind===kind);
    assert.equal(pair.length,2);
    assert.equal(pair[0].x+pair[1].x,2*x);
    assert.equal(pair[0].y,pair[1].y);
    for(const p of pair){
      assert.equal(onCourt(p.x,p.y),kind==='censer');
      if(kind==='guardian')assert.ok(Math.abs(p.x-x)-footprints(p)[0][2]-186>=40);
    }
  }
  const trees=objects.filter(p=>p.kind==='ember');
  assert.equal(trees.length,4);
  assert.ok(trees.every(p=>Math.abs(p.x-x)>275+p.w*.7));
  assert.ok(!objects.some(p=>['cairn','sword','great'].includes(p.kind)));
});

test('Đoạn Kiếm Lộ có một kiếm gãy, hai đèn hướng bắc và lối nam trống',()=>{
  const [,x,y]=sites[1];
  const nearby=landscape().props.filter(p=>Math.abs(p.x-x)<420 && Math.abs(p.y-y)<240);
  const parts=nearby.filter(p=>['tip','hilt'].includes(p.kind));
  assert.equal(parts.length,2);
  for(const [kind,side] of [['tip',-1],['hilt',1]]){
    const part=parts.find(p=>p.kind===kind);
    assert.ok(part && part.y<y && (part.x-x)*side>0);
    assert.ok(!canWalk(part.x,part.y,true));
  }
  const lamps=nearby.filter(p=>p.kind==='lamp');
  assert.equal(lamps.length,2);
  assert.equal(lamps[0].x+lamps[1].x,2*x);
  assert.equal(lamps[0].y,lamps[1].y);
  assert.ok(lamps[0].y<y);
  assert.ok(!landscape().props.some(p=>Math.abs(p.x-x)<246 && p.y>y+137 && p.y<gates[0].y));
});

test('Táng Kiếm Cốc có bốn hàng mộ, hai cửa rộng và vòng hoa trống',()=>{
  const [x,y]=plans[2],{props,margin}=landscape();
  const graves=props.filter(p=>p.kind==='grave');
  assert.ok(graves.length>=38&&graves.length<=42);
  assert.equal(new Set(graves.map(p=>p.row)).size,4);
  for(const p of graves){
    assert.ok(margin[Math.round(p.y/cell)*cols+Math.round(p.x/cell)]>=46);
    assert.ok(Math.hypot((p.x-x)/309,(p.y-y)/239)>.99);
  }
  for(const f of flights[2])for(let i=-70;i<=70;i++)for(let d=-16;d<=f.run;d++){
    assert.ok(canWalk(f.x+d*f.dx-i*f.dy,f.y+d*f.dy+i*f.dx));
  }
  const local=props.filter(p=>Math.abs(p.x-x)<900&&Math.abs(p.y-y)<500);
  for(const [kind,count] of [['dead',5],['lamp',2],['censer',2],['cairn',0],['ember',0]]){
    assert.equal(local.filter(p=>p.kind===kind).length,count,kind);
  }
});

test('Tẩy Kiếm Trì: đường lùi khỏi bờ, bến và cầu thông, suối chắn hai bên cầu',()=>{
  const {road,margin,props}=landscape();
  for(let x=pool.x-480;x<pool.x+480;x+=4)for(let y=pool.y-280;y<pool.y+280;y+=4){
    if(lakeDepth(x,y)<0)continue;
    assert.ok(road[Math.round(y/cell)*cols+Math.round(x/cell)]>=roadRadius+60);
  }
  for(let d=-90;d<=90;d++)assert.ok(canWalk(bridge.x+d,bridge.y));
  for(let v=180;v<520;v+=4){
    if(Math.abs(pool.y+v-bridge.y)>bridge.half+4)assert.ok(!canWalk(pool.x+creekX(v),pool.y+v));
  }
  for(let y=dock.y+32;y<=bridge.y;y++)assert.ok(canWalk(dock.x,y));
  assert.equal(props.filter(p=>p.kind==='rack').length,1);
  for(const dx of [-119,151])for(let v=222;v<442;v+=cell)
    assert.ok(margin[Math.round((pool.y-v)/cell)*cols+Math.round((pool.x+dx)/cell)]<6);
});

test('Vạn Kiếm Bi Lâm có bốn cụm bia, dây buộc bên hông và bốn lối 150 px',()=>{
  const [x,y]=plans[3],{props}=landscape();
  const tablets=props.filter(p=>p.kind==='tablet');
  assert.equal(tablets.length,44);
  for(const d of [-1,1])for(const s of [-1,1]){
    const group=tablets.filter(p=>(p.x-x)*d>0&&(p.y-y)*s>0);
    assert.equal(group.length,11);
    assert.deepEqual([...new Set(group.map(p=>p.height))].sort((a,b)=>a-b),[60,95,130,170]);
    assert.equal(group.filter(p=>p.fallen).length,1);
    for(const p of group){
      assert.ok(!canWalk(p.x,p.y));
      assert.ok(covers(p,p.x,p.y-(p.fallen?8:p.height/2)));
      assert.ok(!covers(p,p.x,p.y+5));
    }
  }
  const cords=props.filter(p=>p.kind==='cord');
  assert.equal(cords.length,2);
  for(const p of cords)for(const d of [-1,1]){
    assert.ok(tablets.some(t=>t.x===p.x+d*80&&t.y===p.y-1&&t.height===170));
  }
  for(const f of flights[3])for(let i=-75;i<=75;i++)for(let d=-16;d<=230;d++){
    assert.ok(canWalk(f.x+d*f.dx-i*f.dy,f.y+d*f.dy+i*f.dx));
  }
});

test('Tây Kiếm Lư giữ lối đông thông và đồ nghề theo cặp sát sân',()=>{
  const [x,y]=plans[4];
  const near=landscape().props.filter(p=>Math.abs(p.x-x)<620&&Math.abs(p.y-y)<410);
  assert.ok(!near.some(p=>['lamp','censer','cairn','great','sword'].includes(p.kind)));
  for(const kinds of [['brazier'],['ember'],['weaponStand'],['anvil'],['trough','coal']]){
    const pair=near.filter(p=>kinds.includes(p.kind));
    assert.equal(pair.length,2);
    assert.equal(new Set(pair.map(p=>p.kind)).size,kinds.length);
    assert.equal(pair[0].x+pair[1].x,2*x);
    assert.equal(pair[0].y,pair[1].y);
    for(const p of pair)for(const [u,v] of footprints(p))assert.ok(!canWalk(u,v));
  }
  const [u,v]=landing(4,'e');
  assert.deepEqual(paths[3][0],[u,v]);
  for(let d=0;d<=90;d++)assert.ok(canWalk(u+d,v));
});

test('Đông Kiếm Mộ có thần đạo thẳng, hai hàng tượng và lan can sân vuông góc',()=>{
  const [x,y,w,h,cut]=plans[5];
  assert.equal(cut,0);
  assert.ok(h>plans[4][3]);
  const local=landscape().props.filter(p=>Math.abs(p.x-x)<630&&Math.abs(p.y-y)<900);
  for(const [kind,count] of [['dead',5],['lamp',2],['censer',2],['stele',6],['sentinel',8]]){
    const group=local.filter(p=>p.kind===kind);
    assert.equal(group.length,count,kind);
    if(kind==='dead')assert.ok(group.every(p=>p.white));
    else for(const p of group)assert.ok(group.some(q=>p.x+q.x===2*x&&p.y===q.y));
  }
  const row=local.filter(p=>p.kind==='sentinel'&&p.x<x);
  const step=row[1].y-row[0].y;
  assert.ok(step>=140);
  row.forEach((p,i)=>assert.equal(p.y,row[0].y+i*step));
  for(let v=y+h;v<=row.at(-1).y;v+=4)for(let u=-48;u<=48;u+=4)assert.ok(canWalk(x+u,v));
  assert.ok(!canWalk(x,y-460));
});

test('Khóa Kiếm Môn chỉ mở giữa hai trụ, bảy kiếm rời theo cặp trong 1500 ms',async()=>{
  const {release}=await import('../src/maps/kiem-trung/map.js');
  const {x,y}=gates[1],{props}=landscape();
  for(let u=0;u<=mapWidth;u++){
    if(canWalk(u,sealY,true))assert.ok(Math.abs(u-x)<=145);
    assert.ok(!canWalk(u,sealY-1,false));
  }
  for(let v=altar.y+350;v<=plans[6][1];v+=2)assert.ok(canWalk(x,v,true));
  const area=props.filter(p=>Math.abs(p.x-x)<510&&p.y>=y&&p.y<y+405);
  assert.equal(area.filter(p=>p.kind==='lamp').length,2);
  assert.ok(area.every(p=>['lamp','gate'].includes(p.kind)));
  for(let i=0;i<=3;i++){
    assert.equal(release(170*i,i),0);
    assert.ok(release(170*i+1,i)>0);
    assert.equal(release(810,i),release(810,-i));
    assert.equal(release(1500,i),1);
  }
  assert.ok(release(1499,3)<1);
});

test('Vạn Kiếm Đài có năm cặp kiếm cách chân bậc 30 px và lối nam thoáng',()=>{
  const {props}=landscape(), swords=props.filter(p=>p.kind==='great');
  assert.equal(swords.length,10);
  assert.equal(props.filter(p=>p.pillar).length,4);
  const boss=encounters().find(p=>p.rank==='boss');
  assert.equal(boss.x,throne.x);
  assert.ok(boss.y>throne.y+throne.depth && boss.y<altar.y);
  assert.ok(canWalk(boss.x,boss.y,true));
  assert.ok(!canWalk(throne.x,throne.y,true));
  for(const p of swords){
    assert.ok(swords.some(q=>q!==p&&q.x+p.x===2*altar.x&&q.y===p.y));
    const [[cx,cy,w,h,cut]]=footprints(p);
    const x=Math.abs(cx-altar.x), y=cy-altar.y;
    assert.ok(y<=0||x>altar.rx);
    // Project the chamfered base onto the normals of the outermost stair faces.
    const gaps=[-90,-60,-30,0,30,60,90].map(deg=>{
      const a=deg*Math.PI/180, u=Math.cos(a), v=Math.sin(a)*altar.rx/altar.ry;
      const edge=524*Math.cos(Math.PI/12)+(deg<0?36:45)*Math.sin(a);
      const support=w*u+h*Math.abs(v)-cut*Math.min(u,Math.abs(v)/2);
      return (x*u+y*v-edge-support)/Math.hypot(u,v);
    });
    assert.ok(Math.abs(Math.max(...gaps)-30)<1,JSON.stringify([x,y,Math.max(...gaps)]));
  }
});

test('Kiếm Tọa chỉ tích lửa khi Vạn Kiếm Khôi còn sống và máu từ 50% trở xuống',async()=>{
  const {bossCharge}=await import('../src/maps/kiem-trung/map.js');
  const boss={species:'kiem-trung-boss-0',maxHp:100,hp:50};
  for(const hp of [100,51,50,1,0])
    assert.equal(bossCharge({open:true},[{...boss,hp}]),+(hp>0&&hp<=50));
  assert.equal(bossCharge({open:true,cleared:true},[boss]),0);
  assert.equal(bossCharge({open:true},[]),0);
});

test('Nghiệm thu: toàn bộ chân vật chắn trên lưới, không lấn đường hay bậc',()=>{
  const {props,road,margin}=landscape();
  const stairs=flights.flat();
  for(const p of props){
    const bases=footprints(p);
    if(p.kind!=='cord')assert.ok(bases.length,p.kind);
    for(const [x,y,w,h,cut] of bases){
      const check=(u,v)=>{
        const k=Math.round(v/cell)*cols+Math.round(u/cell), label=[p.kind,u,v].join();
        assert.ok(!canWalk(u,v,true),label);
        assert.ok(road[k]>roadRadius && Math.hypot(u-fork[0],v-fork[1])>fork[2],label);
        if(p.w)assert.ok(margin[k]>=0,label);
        for(const f of stairs){
          const along=(u-f.x)*f.dx+(v-f.y)*f.dy;
          const across=Math.abs((u-f.x)*f.dy-(v-f.y)*f.dx);
          assert.ok(along<0||along>f.run||across>f.half+10,label);
        }
      };
      check(x,y);
      for(let u=Math.ceil((x-w)/cell)*cell;u<=x+w;u+=cell)
        for(let v=Math.ceil((y-h)/cell)*cell;v<=y+h;v+=cell){
          const a=Math.abs(u-x),b=Math.abs(v-y);
          if(cut?a+2*b<=w+2*h-cut:Math.hypot(a/w,b/h)<=1)check(u,v);
        }
    }
  }
});

test('Nghiệm thu: hai đầu mỗi tuyến khớp bậc, nút giao hoặc bến trong 4 px',()=>{
  const ends=flights.flat().map(f=>[f.x+f.dx*f.run,f.y+f.dy*f.run]);
  ends.push(fork,[dock.x,pool.y+380],[altar.x,altar.y+altar.ry]);
  for(const path of paths)for(const [x,y] of [path[0],path.at(-1)])
    assert.ok(ends.some(([a,b])=>Math.hypot(x-a,y-b)<=4),[x,y].join());
});

test('Nghiệm thu: đỉnh Khóa Kiếm Môn cách mép dưới bậc cuối ít nhất 160 px',()=>{
  const gate=landscape().props.find(p=>p.kind==='gate'&&p.sealed);
  const top=gate.y-frameOf(gate)[1]*gate.size;
  const bottom=altar.y+(524*Math.cos(Math.PI/12)+45)*altar.ry/altar.rx;
  assert.ok(top-bottom>=160);
});

test('Nghiệm thu: mọi ô chạm đĩa 110 px quanh trại và hộ pháp đều thông',()=>{
  const minis=encounters().filter(p=>p.rank==='mini');
  assert.equal(minis.length,2);
  assert.equal(camps.length,23);
  for(const [x,y] of [...camps.map(([,x,y])=>[x,y]),...minis.map(p=>[p.x,p.y])]){
    const r=110+cell/2;
    for(let u=Math.ceil((x-r)/cell)*cell;u<=x+r;u+=cell)
      for(let v=Math.ceil((y-r)/cell)*cell;v<=y+r;v+=cell){
        const dx=Math.max(0,Math.abs(u-x)-cell/2),dy=Math.max(0,Math.abs(v-y)-cell/2);
        if(dx*dx+dy*dy<=110**2)assert.ok(canWalk(u,v,false),[x,y,u,v].join());
      }
  }
  for(const p of encounters())assert.ok(canWalk(p.x,p.y,p.rank==='boss'),p.rank);
});
