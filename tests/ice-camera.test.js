import assert from 'node:assert/strict';
import test from 'node:test';
import {createIceCamera} from '../src/maps/dong-bang-mach/ice-camera.js';
import {createIceHalls} from '../src/maps/dong-bang-mach/ice-halls.js';
import {batGatePosts,batGateStop,canCrossIce,iceCrystal,iceGates,rooms,projectY,spawn,temple} from '../src/maps/dong-bang-mach/layout.js';
import {veilPoint} from '../src/maps/dong-bang-mach/bat-veil.js';
import {crystalPads} from '../src/maps/dong-bang-mach/crystal-pads.js';
import {crystalFacets} from '../src/maps/dong-bang-mach/crystal-spire.js';
import {iceMarkers} from '../src/maps/dong-bang-mach/ice-overview.js';

test('Linh thạch nối kín sáu cạnh và giữ các mặt chóp còn thấy khi thân xoay khuất',()=>{
  for(let i=0;i<6;i++){
    // At this angle two corners project to the same X but different Y.
    const crossing=(i+.5)*Math.PI/3;
    for(const delta of [-1/240,0,1/240]){
      const mesh=crystalFacets(crossing+delta);
      assert.equal(mesh.length,6);
      const visible=part=>mesh.filter(f=>f[part]>0).length;
      assert.deepEqual(['upper','side','lower'].map(visible),[4,2,2]);
      for(const [j,face] of mesh.entries()){
        const next=mesh[(j+1)%6];
        assert.deepEqual(face.b,next.a);
        assert.deepEqual(face.d,next.c);
      }
    }
  }
});

test('Tinh Trụ có chân đế đặc, camera mặc định bao trọn lõi, bệ và chỉ dẫn khi truyền lực',()=>{
  const {x,y}=iceCrystal;
  assert.equal(canCrossIce(x,y,{}),false);
  const py=projectY(x,y);
  for(const width of [480,640,840])for(const required of [1,2,3]){
    const pads=crystalPads(required);
    for(const actor of pads){
      const {bounds:b}=createIceCamera()(actor,{width,height:360},width*2,1,0,false);
      assert.ok(b.top<py-240 && b.bottom>py+204);
      assert.ok(b.left<x-110 && b.right>x+110);
      for(const p of pads){
        assert.ok(p.x-53>b.left && p.x+53<b.right);
        assert.ok(canCrossIce(p.x,p.y,{}));
      }
    }
  }
});

test('Chọn Mỏ Hàn Tinh trên bản đồ dẫn đến bệ còn trống, sau khai mạch trở về đường chính',()=>{
  for(const required of [1,2,3]){
    const pads=crystalPads(required);
    for(let i=0;i<required;i++){
      const mask=(1<<required)-1-(1<<i);
      const marker=iceMarkers({ritual:{mask,required}})[2];
      assert.deepEqual(marker.target,pads[i]);
      assert.ok(marker.siteName.includes((required-1)+'/'+required));
    }
  }
  const {x,y}=rooms.mine;
  assert.deepEqual(iceMarkers({crystal:true})[2].target,{x,y});
});

test('Cửa Động giữ trọn đỉnh sen, đài đón và khoảng trống dưới chân ở độ phân giải game',()=>{
  const hero={x:spawn[0],y:spawn[1]};
  for(const width of [480,640,840]){
    for(const dpr of [1,2,3]){
      const camera=createIceCamera();
      const view={width,height:360};
      const {bounds,foot}=camera(hero,view,width*dpr,1,0,false);
      const {left,top,right,bottom}=bounds;
      assert.ok(top<projectY(temple.x,temple.y)-456);
      assert.ok(left<temple.x-360&&right>temple.x+360);
      assert.ok((foot-top)/(bottom-top)<.76);
      const zoom=camera(hero,view,width*dpr,1.55,.1,true);
      assert.ok(zoom.density>width*dpr/(right-left));
    }
  }
});

test('Đôi hồ ly và chân cổng có va chạm riêng, năm bậc chính để thông lối',()=>{
  const {objects}=createIceHalls();
  const {x,y}=temple;
  for(const s of [-1,1]){
    for(const [u,v] of [[x+s*159,y+115],[x+s*195,y]]){
      assert.ok(objects.some(p=>p.x===u&&p.y===v));
      assert.ok(!canCrossIce(u,v,{}));
    }
  }
  for(let v=y-120;v<=spawn[1];v+=4){
    for(let u=x-84;u<=x+84;u+=4)assert.ok(canCrossIce(u,v,{}));
  }
});

test('Màn Hàn Dực dựng đứng trên đường chéo, chân bám dốc và đỉnh nối thẳng hai tinh thạch',()=>{
  const {x,y,dx,dy}=iceGates.bats;
  const center=projectY(x,y);
  const [far,near]=batGatePosts;
  assert.ok(far.x>near.x && far.y<near.y && dx>dy);
  for(let i=-10;i<=10;i++){
    const s=i/10;
    const [bottomX,bottomY]=veilPoint(s,0),[topX,topY]=veilPoint(s,1);
    const roadY=y+s*dy;
    assert.ok(Math.abs(bottomX+s*dx)<1e-6);
    assert.ok(Math.abs(bottomY+center-projectY(x+bottomX,roadY))<1e-6);
    const crest=((1-s)*projectY(far.x,far.y)+(1+s)*projectY(near.x,near.y))/2-137;
    assert.ok(Math.abs(topY+center-crest)<1e-6);
    assert.equal(topX,bottomX);
    assert.equal(veilPoint(s,.5)[0],bottomX);
    if(Math.abs(s)<=.6){
      const edge=batGateStop(roadY);
      assert.ok(edge>x+bottomX && edge<x+bottomX+16);
      assert.ok(canCrossIce(edge,roadY,{crystal:true,bats:2}));
      assert.ok(!canCrossIce(edge-1,roadY,{crystal:true,bats:2}));
      for(let u=110;u>=-110;u-=2)assert.ok(canCrossIce(x+bottomX+u,roadY,{crystal:true,bats:3}));
    }
  }
});

test('Kết giới Hang Dơi nằm trọn trong góc nhìn mặc định và mở đúng giữa hai chân trụ',()=>{
  const {x,y,dx,dy}=iceGates.bats;
  const near=projectY(x-dx,y+dy),far=projectY(x+dx,y-dy);
  for(const width of [480,640,840]){
    const camera=createIceCamera(),view={width,height:360};
    const hero={x:x+130,y};
    const {bounds,density}=camera(hero,view,width*2,1,0,false);
    assert.ok(bounds.top<far-170 && bounds.bottom>near+18);
    assert.ok(bounds.left<x-dx-40 && bounds.right>x+dx+40);
    assert.ok(camera(hero,view,width*2,1.55,.1,true).density>density);
  }
  const {objects}=createIceHalls();
  const open={crystal:true,bats:3};
  for(const {x:px,y:py} of batGatePosts){
    assert.ok(objects.some(p=>p.x===px && p.y===py));
    assert.ok(!canCrossIce(px,py,open));
  }
  for(let offset=-50;offset<=50;offset+=10){
    const u=x-dx*offset/dy;
    assert.ok(!canCrossIce(u,y+offset,{crystal:true,bats:2}));
    assert.ok(canCrossIce(u,y+offset,open));
  }
});

test('Khi lên Hồ Lõi, camera để lộ đầu Huyền Thú và giữ nhân vật trên màn hình',()=>{
  const {x,y}=rooms.lake;
  const camera=createIceCamera(),view={width:640,height:360};
  const {foot,bounds}=camera({x,y:y+540},view,1920,1,0,false);
  assert.ok(bounds.top<projectY(x,y)-149);
  assert.ok(foot<bounds.bottom-135);
  const centre=camera({x,y},view,1920,1,.1,false);
  assert.ok(Math.abs((centre.bounds.top+centre.bounds.bottom)/2-centre.foot)<1);
});
