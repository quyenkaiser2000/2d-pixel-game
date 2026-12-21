import {crossingRows,southRoad} from '../src/maps/tran-uyen/paving.js';
import {bridgeOffset} from '../src/maps/tong-mon/bridges.js';
import {flights,stepLift} from '../src/maps/tran-uyen/steps.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createIsland,snags,ruins,pyres,planting,towers,standards,lanes,rallyPoints,sites,approaches,trails,roads,world,core,gate,spawn,mapWidth,mapHeight} from '../src/maps/tran-uyen/layout.js';
import {runeLocations} from '../src/maps/tong-mon/layout.js';
import {sealPathRows} from '../src/maps/tong-mon/tran-uyen-ground.js';
import {sealPlaza} from '../src/maps/tong-mon/island-layout.js';

const {land,canWalk}=createIsland();

function clear(route,halfWidth){
  for(let i=1;i<route.length;i++){
    const [x,y]=route[i-1],dx=route[i][0]-x,dy=route[i][1]-y;
    const length=Math.hypot(dx,dy);
    for(let j=0;j<=Math.ceil(length);j++){
      const t=j/Math.ceil(length);
      for(const offset of [-halfWidth,0,halfWidth]){
        const u=x+dx*t-dy*offset/length,v=y+dy*t+dx*offset/length;
        assert.ok(canWalk(u,v),'Blocked at '+u+', '+v);
      }
    }
  }
}

test('Trấn Uyên · lối từ ấn môn qua ba cửa phía bắc về trận nhãn',()=>{
  assert.ok(canWalk(...gate));
  for(const lane of approaches){
    clear(lane,20);
    assert.ok(Math.hypot(lane.at(-1)[0]-core[0],lane.at(-1)[1]-core[1])<120);
  }
  assert.ok(!canWalk(...core));
  for(const point of [...runeLocations,...sealPlaza.braziers])assert.ok(!canWalk(...world(...point)));
});

test('Trấn Uyên · ba cầu nối đường chính, thông hai lối vòng và hai cầu thang',()=>{
  assert.equal(land.crossings.length,3);
  for(const bridge of land.crossings){
    const road=[];
    for(let d=bridge.start;d<=bridge.length;d+=2){
      const {x,y}=bridge.along(d),[u,v]=world(x,y);
      if(u>32&&v>32&&u<mapWidth-32&&v<mapHeight-32)road.push([u,v]);
    }
    assert.ok(road.length>30);
    clear(road,10);
  }
  for(const route of [...trails,...roads]){
    clear(sealPathRows(route,trails.includes(route)?15:17).map(row=>world(...row())),10);
  }
  clear([world(2845,1190),world(2845,1240),world(2845,1345)],20);
  clear([world(2845,1616),world(2845,1710)],20);
});

test('Trấn Uyên · nơi tập kết đi được tới mọi khu vực, không vượt vực',()=>{
  const step=16,cols=mapWidth/step,rows=mapHeight/step;
  const index=([x,y])=>Math.round(x/step)+Math.round(y/step)*cols;
  const seen=new Uint8Array(rows*cols),queue=[index(spawn)];
  seen[queue[0]]=1;
  for(const k of queue){
    for(const i of [k-1,k+1,k-cols,k+cols]){
      if(seen[i])continue;
      const ok=canWalk(i%cols*step,Math.floor(i/cols)*step);
      seen[i]=ok?1:2;
      if(ok)queue.push(i);
    }
  }
  for(const [name,x,y] of sites)assert.equal(seen[index([x,y])],1,name);
  for(const point of [[0,0],[mapWidth,mapHeight],world(2350,-30),world(2205,1400)])
    assert.ok(!canWalk(...point));
});

test('Ba tuyến tách biệt ở phía bắc, trụ và cây bám trên đất',()=>{
  for(const p of [...snags,...ruins,...pyres,...planting,...towers,...standards]){
    assert.ok(land.marginAt(p.x,p.y)>14);
    assert.ok(!canWalk(...world(p.x,p.y)));
  }
  assert.equal(approaches.length,3);
  for(const [i,lane] of approaches.entries()){
    assert.ok(lane[0][1]<rallyPoints[i][1]&&rallyPoints[i][1]<core[1]);
    assert.ok(canWalk(...rallyPoints[i]));
    if(i){
      assert.ok(lanes[i].x-lanes[i-1].x>=1000);
      assert.ok(!canWalk(...world(lanes[i].x-540,-790)));
    }
  }
});

test('Sân quái thông giữa hai cầu thang, chỉ còn bốn lò lửa ở góc',()=>{
  for(const lane of approaches){
    const [x]=lane[0],y=world(0,-790)[1];
    clear([[x,y-340],[x,y+340]],55);
    for(const [rx,ry] of runeLocations){
      assert.equal(canWalk(x+(rx-sealPlaza.x)*2,y+(ry-sealPlaza.y)*2),true);
    }
    for(const [rx,ry] of sealPlaza.braziers){
      assert.equal(canWalk(x+(rx-sealPlaza.x)*2,y+(ry-sealPlaza.y)*2),false);
    }
    for(const s of [-1,1]){
      clear([[0,-164],[0,-127],[s*68,-65],[s*68,15],[s*32,98],[0,124],[0,171]]
        .map(([a,b])=>[x+2*a,y+2*b]),12);
    }
  }
});

test('Ma Môn · cầu thang thông, không đi xuyên hai mặt bệ',()=>{
  for(const lane of approaches){
    const [x,y]=lane[0];
    clear([[x,y],[x,y+230]],55);
    for(const s of [-1,1]){
      assert.ok(!canWalk(x+s*174,y+164));
      assert.ok(!canWalk(x+s*196,y+116));
    }
  }
});

test('Trấn Uyên lifts walking actors only across each painted stair flight',()=>{
  assert.equal(flights.length,17);
  for(const {x,top,bottom,width} of flights){
    const [u,v]=world(x,(top+bottom)/2);
    const hero={x:u,y:v,stride:1,direction:2};
    assert.ok(stepLift(hero)>0,JSON.stringify(hero));
    assert.equal(stepLift({...hero,moveDirection:-2}),stepLift(hero));
    assert.equal(stepLift({...hero,moveDirection:1}),0);
    assert.equal(stepLift({...hero,stride:0}),0);
    assert.equal(stepLift({...hero,mounted:true}),0);
    assert.equal(stepLift({...hero,x:world(x+width,top)[0]}),0);
  }
});

test('Trấn Uyên · bờ vực, lòng nước, dung nham và gốc cây dùng đúng vùng va chạm',()=>{
  for(const p of [...land.rocks,...land.trees,...ruins,...snags,...planting]){
    assert.ok(land.marginAt(p.x,p.y)>0);
    assert.ok(land.rifts.at(p.x,p.y)<0);
    if(p.type!=='shrub')assert.equal(canWalk(...world(p.x,p.y)),false);
  }
  assert.equal(land.rifts.falls.length,2);
  for(const {streams} of land.rifts.falls)for(const {x,y} of streams){
    assert.ok(land.marginAt(x,y+4)>0&&land.marginAt(x,y+5)<=0);
    for(let i=0;i<30;i++)assert.ok(land.rifts.at(x,y-i)>0);
  }
  for(const {x,y} of land.rifts.vents)assert.equal(canWalk(...world(x,y)),false);
});

test('Trấn Uyên · cả hai đội hình thử 120 người đều đứng trên nền hợp lệ',()=>{
  for(const split of [true,false])for(let i=0;i<120;i++){
    const [x,y]=rallyPoints[split?i%3:1],n=split?Math.floor(i/3):i;
    const r=Math.sqrt(n+1)*48,a=n*2.4;
    assert.ok(canWalk(x+r*Math.sin(a),y-182+r*.51*Math.cos(a)));
  }
});

test('Trấn Uyên · sáu đầu cầu trùng tim đường, hai mép lát khớp mặt cầu',()=>{
  for(const [i,bridge] of land.crossings.entries()){
    const lane=lanes[i],{rows,first,last}=crossingRows(bridge,lane);
    for(const [index,d] of [[first,bridge.start],[last,bridge.end]]){
      for(const s of [-1,0,1]){
        const [x,y]=rows[index](s),[a,b]=bridgeOffset(bridge.along(d),s*bridge.width/2);
        assert.ok(Math.hypot(x-a,y-b)<1e-6);
      }
    }
    for(const path of [rows,southRoad(lane)]){
      for(let j=1;j<path.length;j++){
        const a=path[j-1],b=path[j],[x,y]=a(0),[u,v]=b(0);
        for(const edge of [-1,1]){
          const [l,t]=a(edge),[r,h]=b(edge);
          assert.ok((r-l)*(u-x)+(h-t)*(v-y)>0,'Mép đường bị gập');
        }
        for(const s of [-.6,0,.6])assert.ok(canWalk(...world(...b(s))));
      }
    }
  }
});
