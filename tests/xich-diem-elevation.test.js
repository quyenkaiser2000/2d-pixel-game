import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSwordsman} from '../src/characters/swordsman.js';
import {createSealClock} from '../src/maps/trial-seal.js';
import {mapWidth,mapHeight,sites,courts,bridges,falls,landscape,canWalk,LAVA} from '../src/maps/xich-diem/layout.js';
import {surfaceHeightAt,terrainHeightAt,project,groundPointAt,palaceView,rise,terrainRise,visiblePlan} from '../src/maps/xich-diem/elevation.js';
import {terraces,courtStep,courtLift,plinth} from '../src/maps/xich-diem/court-plan.js';
import {drawGroundTile,span} from '../src/maps/xich-diem/terrain.js';
import {stepLift} from '../src/maps/xich-diem/causeway.js';
import {obscures} from '../src/maps/xich-diem/scenery.js';
import {sealTiming} from '../src/maps/xich-diem/fire-art.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<.0001,`${a} != ${b}`);

test('Xích Diễm · sân và cầu nằm ngang trên từng tầng, không bước xuyên chân thác',()=>{
  assert.deepEqual(sites.map(([,x,y])=>terrainHeightAt(x,y)),[0,54,132,132,240,240,240,288,132]);
  assert.deepEqual(sites.map(([,x,y])=>surfaceHeightAt(x,y)),[23,77,132,132,263,263,263,311,132]);
  const decks=bridges.map(([x,y,w,h])=>[x,y,w/2,h/2]);
  for(const [x,y,w,h] of decks){
    const level=surfaceHeightAt(x,y);
    for(const dx of [-w,0,w])for(const dy of [-h,0,h])
      assert.equal(surfaceHeightAt(x+dx,y+dy),level);
  }
  for(const {x,y,w,h,cut,flush} of terraces){
    const level=terrainHeightAt(x,y)+(flush?0:plinth);
    for(const dx of [-w,cut-w,0,w-cut,w]){
      const edge=h-Math.max(0,Math.abs(dx)+cut-w)/2;
      for(const dy of [-edge,0,edge])assert.equal(surfaceHeightAt(x+dx,y+dy),level);
    }
  }
  const {at}=landscape();
  for(const [x,y,h] of falls){
    assert.equal(surfaceHeightAt(x,y+h),surfaceHeightAt(x,y));
    assert.equal(at(x,y+h),LAVA);
    for(const dy of [78,123,h])assert.equal(canWalk(x,y+dy),false);
    for(const dx of [-90,90])assert.equal(canWalk(x+dx,y+90),false);
  }
});

test('Các thềm · lên xuống cả 12 lối, chân chạm đúng sân và đường ở hai đầu',()=>{
  const flights=terraces.flatMap(p=>p.flights);
  assert.equal(flights.length,12);
  for(const f of flights){
    const {x,y,nx,ny,run,half}=f;
    const z=surfaceHeightAt(x,y);
    for(const side of [12-half,0,half-12]){
      for(let d=-6;d<=run+6;d++){
        const u=x+nx*d+ny*side,v=y+ny*d-nx*side;
        assert.ok(canWalk(u,v,true),[u,v].join());
        const [,py]=project(u,v);
        near(groundPointAt(u,py).y,v);
        if(d>=0&&d<=run)near(surfaceHeightAt(u,v),z-plinth*d/run);
      }
    }
    const hero={x:x+nx*run/8,y:y+ny*run/8,stride:1};
    near(courtStep(hero,{x:nx,y:ny}),2.1);
    near(courtStep(hero,{x:-nx,y:-ny}),2.1);
    near(courtStep(hero,{x:ny,y:-nx}),0);
    near(courtStep({...hero,mounted:true},{x:nx,y:ny}),0);
    near(courtStep({...hero,stride:0},{x:nx,y:ny}),0);
  }
});

test('Thềm và góc vát · không xuyên mặt tường hoặc đặt chân trên phần dốc giả ngoài cầu thang',()=>{
  for(const [x,y] of [[4050,4861],[4100,1113],[4020,5631]])assert.equal(canWalk(x,y),false);
  for(const p of terraces){
    for(let x=p.x-p.w-44;x<=p.x+p.w+44;x+=4){
      for(let y=p.y-p.h-44;y<=p.y+p.h+44;y+=4){
        const lift=courtLift(x,y);
        if(!lift||lift===plinth||!canWalk(x,y))continue;
        assert.ok(p.flights.some(f=>{
          const a=x-f.x,b=y-f.y,d=a*f.nx+b*f.ny;
          return d>=0&&d<=f.run&&Math.abs(a*f.ny-b*f.nx)<f.half;
        }),[p.seal,x,y].join());
      }
    }
  }
});

test('Đi bộ · không khựng hoặc trượt ngược ở hai đầu bậc khi thay đổi tốc độ khung hình',()=>{
  for(const {flights} of terraces)for(const {x,y,nx,ny,run} of flights){
    for(const hz of [20,60,144])for(const sign of [-1,1]){
      const start=sign===1?-8:run+8;
      const axes=()=>({x:nx*sign,y:ny*sign});
      const {hero,move}=createSwordsman([x+nx*start,y+ny*start],canWalk,()=>false,{axes});
      let remaining=run+14;
      for(let i=0;i<2*hz&&remaining>0;i++){
        const [u,v]=project(hero.x,hero.y);
        move(1/hz);
        const [a,b]=project(hero.x,hero.y);
        assert.ok(((a-u)*nx+(b-v)*ny)*sign>0,[x,y,hz,sign].join());
        const t=(hero.x-x)*nx+(hero.y-y)*ny;
        remaining=sign===1?run+6-t:t+6;
      }
      assert.ok(remaining<=0);
    }
  }
});

test('Xích Diễm · nhấp trên dốc trả về đúng tọa độ mặt đất, chiêu thức lấy chân làm mốc',()=>{
  for(let x=0;x<mapWidth;x+=127){
    let last=-rise-1;
    for(let y=0;y<mapHeight;y+=12){
      const [u,v]=project(x,y);
      assert.ok(v>last);
      const ground=groundPointAt(u,v);
      near(ground.x,x);
      near(ground.y,y);
      last=v;
    }
  }
  const [x,y]=[3900,1200];
  assert.deepEqual(project(x+5,y-30,27,x,y),[x+5,y-57-surfaceHeightAt(x,y)]);
});

test('Xích Diễm · mép ô nền liền nhau cả khi camera zoom lẻ trên dốc',()=>{
  for(let y=span;y<mapHeight;y+=span){
    const z=terrainHeightAt(0,y);
    for(let x=0;x<mapWidth;x+=43)assert.equal(terrainHeightAt(x,y),z);
    for(const scale of [.723,1.117,1.491,2.263,3.873]){
      const snap=v=>Math.round(v*scale)/scale,rows=[];
      const ctx={drawImage(img,left,top,w,h){rows.push([top,top+h]);}};
      for(const v of [y-span,y])drawGroundTile(ctx,null,3840,v,snap);
      near(rows[0][1],snap(y-z));
      near(rows[0][1],rows[1][0]);
    }
  }
});

test('Xích Diễm · vùng tải nền bao trọn hai mép nhìn trên đường cong và thu gọn ở sân bằng',()=>{
  for(let y=-terrainRise;y<mapHeight-380;y+=17){
    const b=visiblePlan({x:0,y,width:mapWidth,height:380});
    for(let x=0;x<mapWidth;x+=119){
      assert.ok(b.y<=groundPointAt(x,y).y+.0001);
      assert.ok(b.y+b.height>=groundPointAt(x,y+380).y-.0001);
    }
  }
  assert.deepEqual(visiblePlan({x:3400,y:180,width:960,height:620}),{x:3400,y:468,width:960,height:620+plinth});
  assert.deepEqual(visiblePlan({x:200,y:180,width:960,height:620}),{x:200,y:468,width:960,height:620});
});

test('Xích Diễm · chân nhấc theo cổ bậc khi lên xuống, dừng và cưỡi giữ yên',()=>{
  const hero={x:3900,y:0,direction:-2,stride:10};
  let peak=0;
  for(let y=1136;y<1280;y++){
    hero.y=y;
    assert.ok(canWalk(hero.x,hero.y,true));
    const lift=stepLift(hero);
    near(lift,stepLift({...hero,direction:2}));
    assert.ok(lift>=0&&lift<=2.6);
    assert.equal(stepLift({...hero,stride:0}),0);
    assert.equal(stepLift({...hero,mounted:true}),0);
    peak=Math.max(peak,lift);
  }
  assert.ok(peak>1);
  assert.equal(stepLift({...hero,y:3352}),0);
});

test('Xích Diễm · camera theo dốc êm và đặt lại sau dịch chuyển hoặc giảm chuyển động',()=>{
  const follow=palaceView(),step=(y,reduced=false)=>follow({x:3900,y},1/60,reduced);
  const first=step(1210),next=step(1206);
  near(first.y,project(3900,1210)[1]);
  assert.ok(next.y>project(3900,1206)[1]&&next.y<first.y-4);
  near(step(1202,true).y,project(3900,1202)[1]);
  near(step(5496).y,5496-plinth);
  near(step(840).y,840-rise);
});

test('Phong ấn · nội suy khi chờ gói tin, không phát lại hiệu ứng khi vào lại',()=>{
  const elapsed=createSealClock(sealTiming.duration),open={open:true,openedAge:32};
  assert.equal(elapsed(open,false,400),32);
  assert.equal(elapsed(open,false,421),53);
  assert.equal(elapsed({...open,openedAge:1600},false,2000),Infinity);
  assert.equal(elapsed(open,false,2001),Infinity);
  assert.equal(elapsed({open:false},false,2020),0);
  assert.equal(elapsed(open,false,2040),32);
  assert.equal(elapsed(open,true,2060),Infinity);
});

test('Xích Diễm · va chạm gốc cây tách khỏi tán, mờ đúng phía khuất của thân và mái',()=>{
  const {props}=landscape();
  const trees=props.filter(p=>p.kind==='tree');
  assert.ok(trees.length>0);
  for(const p of trees){
    assert.equal(canWalk(p.x,p.y),false);
    const tree={...p,y:project(p.x,p.y)[1]};
    assert.equal(obscures(tree,p.x,tree.y+1),0);
    assert.equal(obscures(tree,p.x+p.size,tree.y-10),0);
    assert.ok(obscures(tree,p.x,tree.y-5)>.95);
    for(let h=0;h<p.size*1.2;h+=3){
      const amount=obscures(tree,p.x+p.size*.19,tree.y-h);
      assert.ok(amount>=0&&amount<=1);
    }
  }
  for(const gate of props.filter(p=>p.kind==='gate')){
    assert.equal(obscures(gate,gate.x,gate.y-8),0);
    assert.equal(obscures(gate,gate.x,gate.y-gate.size*.55),1);
  }
});

test('Cổ Thành · hai cánh sân có lối ra khỏi bậc, trụ và tán cây không chắn đường',()=>{
  const [, [x,y,w]]=courts;
  const props=landscape().props.filter(p=>p.kind==='tree'||p.kind==='spire');
  for(const s of [-1,1]){
    const v=y+(s<0?-55:-61);
    for(let u=w-25;u<w+90;u+=4){
      const px=x+s*u;
      for(const dy of [-16,0,16]){
        assert.ok(canWalk(px,v+dy));
        for(const p of props)assert.equal(obscures(p,px,v+dy),0);
      }
    }
  }
});
