import {test} from 'node:test';
import assert from 'node:assert/strict';
import {projectGroundTile} from '../src/engine/elevation.js';
import {createSwordsman} from '../src/characters/swordsman.js';
import {paths,canWalk,bridges,landscape,WATER,cell,sites} from '../src/maps/van-moc/layout.js';
import {spring,centre,lip,bank,crest,west as left,east as right} from '../src/maps/van-moc/spring.js';
import {wallSections} from '../src/maps/van-moc/gorge-wall.js';
import {cliffBounds} from '../src/maps/van-moc/gorge.js';
import {stepLift} from '../src/maps/van-moc/old-road.js';
import {drawGroundTile,span as tileSpan} from '../src/maps/van-moc/terrain.js';
import {elevation,project,groundPointAt,surfaceHeightAt,passView,rise} from '../src/maps/van-moc/elevation.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<.0001,`${a} != ${b}`);
const west=paths[0].slice(10,19);
const east=[[2236,2434],...paths[1].slice(5)];

test('Vạn Mộc · mép cỏ, gờ đá và chân vách khớp địa hình cả trên minimap và trong game',()=>{
  for(const heightAt of [surfaceHeightAt,()=>0]){
    const sections=wallSections(heightAt);
    const [cx,cy,w,h]=cliffBounds(heightAt(centre,lip));
    assert.equal(sections.length,right-left+1);
    for(const [i,s] of sections.entries()){
      const {x,back,top,lip:front,toe,foot,ledges}=s;
      assert.equal(x,left+i);
      near(top,crest(x)-heightAt(x,crest(x)));
      near(foot,bank(x)-heightAt(x,bank(x)));
      assert.ok(Math.abs(x-cx)<w&&back>cy-h&&foot<cy+h);
      assert.ok(back<=top&&top<=front&&front<toe&&toe<=foot);
      let last=front;
      for(const {y,width} of ledges){
        assert.ok(width>0&&y-width>=last&&y<=toe);
        last=y;
      }
      if(!s.taper)continue;
      for(let y=Math.ceil(crest(x));y<bank(x);y++){
        const projected=y-heightAt(x,y);
        if(projected>front&&projected<toe&&canWalk(x,y,true))
          assert.fail(`Có thể đi vào vách đá tại ${x}, ${y}`);
      }
    }
  }
});

test('Vạn Mộc · hai lối dốc đi được cả hai chiều, cùng cao độ ở cầu',()=>{
  for(const points of [west,east])for(const down of [false,true]){
    const [start,...route]=down?points.toReversed():points;
    const queue=route.map(([x,y])=>({x,y}));
    const run={
      target(hero){
        if(queue[0]?.x===hero.x&&queue[0]?.y===hero.y)queue.shift();
        return queue[0];
      },
      cancel(){assert.fail('Đường dốc bị chặn');}
    };
    const {hero,move}=createSwordsman(start,canWalk,()=>false,{axes:()=>({x:0,y:0})},undefined,undefined,undefined,run);
    let last=surfaceHeightAt(...start),maxStep=0;
    assert.equal(last,down?rise:0);
    for(let i=0;queue.length&&i<2000;i++){
      move(1/60);
      const {x,y}=hero,z=surfaceHeightAt(x,y);
      assert.ok(canWalk(x,y));
      assert.ok(down?z<=last:z>=last);
      assert.ok(Math.abs(z-last)<1);
      const lift=stepLift(hero);
      assert.ok(lift>=0&&lift<=2.6);
      maxStep=Math.max(maxStep,lift);
      near(groundPointAt(...project(x,y)).y,y);
      last=z;
    }
    assert.equal(queue.length,0);
    assert.ok(maxStep>1);
    assert.equal(stepLift({...hero,stride:0}),0);
    assert.equal(last,down?0:rise);
  }
  const [cx,cy,w,h]=bridges[0];
  for(let x=cx-w/2;x<=cx+w/2;x+=4)for(let y=cy-h/2;y<=cy+h/2;y+=4)
    assert.equal(surfaceHeightAt(x,y),rise);
});

test('Vạn Mộc · suối và hồ nằm ngang ở hai cao độ, cảnh ngoài khu vực giữ nguyên',()=>{
  const {at}=landscape();
  for(const [x,y] of spring)assert.equal(surfaceHeightAt(x,y),rise);
  assert.equal(surfaceHeightAt(centre,lip),rise);
  assert.equal(surfaceHeightAt(centre,bank(centre)),0);
  for(let y=1248;y<2450;y+=cell)for(let x=960;x<3720;x+=cell){
    if(at(x,y)!==WATER)continue;
    const level=y<2108?rise:0;
    for(const dx of [-3,3])for(const dy of [-3,3])
      assert.equal(surfaceHeightAt(x+dx,y+dy),level,`water at ${x},${y}`);
  }
  for(const [,x,y] of sites.slice(0,-1))assert.deepEqual(project(x,y),[x,y]);
});

test('Vạn Mộc · phép chiếu một-một cả ở vách đứng, chiêu thức lấy chân làm mốc',()=>{
  for(let x=725;x<3800;x+=37){
    let last=-1;
    for(let y=0;y<2510;y+=7){
      const [u,v]=project(x,y);
      assert.ok(v>last);
      const ground=groundPointAt(u,v);
      near(ground.x,x);
      near(ground.y,y);
      last=v;
    }
  }
  const [x,y]=west[2],h=surfaceHeightAt(x,y);
  assert.deepEqual(project(x+5,y-21,36,x,y),[x+5,y-21-h-36]);
});

test('Vạn Mộc · camera bám dốc êm và đặt lại tức thì khi dịch chuyển',()=>{
  const follow=passView(),step=(x,y,reduced=false)=>follow({x,y},1/60,reduced);
  assert.deepEqual(step(910,2450),{z:0,y:2450,look:0,pullback:0});
  const a=step(943,2130);
  near(a.y,2130-a.z);
  const b=step(943,2126);
  assert.ok(b.y>2126-b.z&&b.y<2126-a.z);
  const c=step(943,2122,true);
  near(c.y,2122-c.z);
  const view=step(1580,2028);
  near(view.y,2028-rise);
  assert.ok(view.look>0&&view.look<.3);
  assert.equal(step(3600,4840).y,4840);
});

test('Vạn Mộc · ô nền ghép kín và khớp với độ cao tại mép ô',()=>{
  function surface(width,height){
    const data=new Uint8ClampedArray(width*height*4);
    return {width,height,data,getContext:()=>({
      getImageData:()=>({data}),createImageData:()=>({data}),putImageData(){}
    })};
  }
  const span=32,raw=surface(span*2,span*2);
  raw.data.fill(255);
  for(const [x,y] of [[944,2112],[1520,2144],[2250,2080],[3050,210],[1160,2192]]){
    const top=projectGroundTile(raw,x,y,span,surface,elevation);
    const bottom=projectGroundTile(raw,x,y+span,span,surface,elevation);
    for(let i=0;i<raw.width;i++){
      const seam=Math.round(2*(rise+span-surfaceHeightAt(x+(i+.5)/2,y+span)));
      for(let j=seam-2;j<=seam+2;j++){
        const alpha=(tile,row)=>tile.data[(row*tile.width+i)*4+3]??0;
        assert.ok(alpha(top,j)||alpha(bottom,j-raw.width));
      }
    }
  }
});

test('Vạn Mộc · hai ô nền dùng cùng hàng ảnh ở mọi cao độ khi zoom lẻ',()=>{
  const width=2*tileSpan,image={width,height:width+2*rise};
  // At the tree on the west rim the last opaque row used to miss the next
  // tile by 0.56 screen pixels, leaving a line through both grass and water.
  const rim=passView()({x:1264,y:1875},1/60,false);
  for(const scale of [1.89*(.8-rim.pullback),.723,1.117,1.491,2.263,3.873]){
    const pixel=v=>Math.round(v*scale),snap=v=>pixel(v)/scale;
    const seam=1920;
    function samples(y){
      const rows=new Map();
      const g={drawImage(img,sx,sy,sw,sh,x,top,w,h){
        const count=pixel(h);
        for(let j=0;j<count;j++)
          rows.set(pixel(top)+j,sy+Math.floor((j+.5)*sh/count));
      }};
      drawGroundTile(g,image,1280,y,snap);
      return rows;
    }
    const above=samples(seam-tileSpan),below=samples(seam);
    for(let j=pixel(seam-rise);j<pixel(seam);j++){
      assert.equal(above.get(j)-width,below.get(j),`zoom ${scale}, row ${j}`);
    }
  }
});
