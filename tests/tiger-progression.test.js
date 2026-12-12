import assert from 'node:assert/strict';
import {test} from 'node:test';
import {questRows,readQuests} from '../scripts/account-store.mjs';
import {applyCraneAction} from '../scripts/crane-progress.mjs';
import {applyGroundAction} from '../scripts/ground-progress.mjs';
import {applyLoot} from '../scripts/loot-store.mjs';
import {createCraneCapture} from '../scripts/crane-capture.mjs';
import {guardProgress} from '../scripts/progress-guard.mjs';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {craneBait,craneCaptureMs,craneRespawnMs,craneXpThresholds} from '../src/characters/crane.js';
import {deerBait,deerBranch,deerProfile} from '../src/characters/deer.js';
import {mountStableSlots} from '../src/characters/mount-stable.js';
import {tigerBait,tigerBranch,tigerFood,tigerFiber,tigerProfile,tigerTrails,tigerMountIds,tigerSites,wildTigerSites} from '../src/characters/tiger.js';
import {tigerSpriteFrames} from '../src/characters/tiger-sprite-frames.js';
import {tigerSeats} from '../src/characters/tiger-rider.js';
import {drawTiger} from '../src/characters/tiger-art.js';
import {tigerAtlasNames} from '../src/characters/mounts.js';
import {huntCamps,huntLeash} from '../src/maps/regional-hunts.js';
import {kheTrucCanWalk} from '../src/maps/khe-truc-layout.js';

const captureProfile={trait:3,potential:[480,499,512,542]};
const live={mounted:false,map:'khe-truc'};
const newPlayer=()=>restorePlayer({tier:'truc-co-1'}).player;

test('Từng khung Hổ có vị trí yên riêng và nằm trọn trong khung xem trước',()=>{
  let width=0;
  assert.equal(tigerSeats.length,tigerMountIds.length);
  for (const [rank,views] of tigerSpriteFrames.entries()) {
    assert.equal(views.length,5);
    const side=views[2][0];
    assert.ok(side[2]*side[7]>width);
    width=side[2]*side[7];
    for (const [view,keys] of views.entries()) {
      assert.ok(keys.length>=4);
      assert.equal(tigerSeats[rank][view].length,keys.length);
      for (const [k,[x,y,w,h,left,top,seat,scale]] of keys.entries()) {
        const [dx,dy]=tigerSeats[rank][view][k];
        assert.ok(x>0 && y>0 && w*scale>0 && h*scale>0);
        assert.ok(left>=-158 && left+w*scale<=158 && top>=-212*.82);
        assert.ok(top <= seat+dy && seat+dy < 0 && dx>=left && dx<left+w*scale);
        assert.ok(seat+dy-46>=-212*.82);
      }
    }
  }
});

test('Bốn cá thể Hổ ngoài bãi, khóa riêng từng con, bị đánh thì hủy, bắt xong mới hồi sinh',async t=>{
  let now=100000;
  t.mock.method(Date,'now',()=>now);
  const field=createCraneCapture({includeDeer:true,includeTiger:true});
  const animals=()=>field.snapshot().birds.filter(b=>b.kind==='tiger');
  assert.equal(animals().length,4);
  for (const {x,y} of animals()) {
    assert.ok(kheTrucCanWalk(x,y));
    for (const camp of huntCamps.get('khe-truc')) {
      assert.ok(camp.points.every(([a,b])=>Math.hypot(x-a,y-b)>huntLeash));
    }
  }
  const site=wildTigerSites[0];
  const client=()=>({map:site.map,state:animals().find(b=>b.id===site.id),ws:{readyState:1,OPEN:1},
    health:{hurtAt:0,deadUntil:0},stunUntil:0,tigerCaptureReady:true});
  const p=client();
  const first=field.begin(p,site,now);
  assert.ok(field.begin(client(),site,now).error);
  p.health.hurtAt=++now;
  field.tick(now);
  assert.equal(await first.ready,false);
  first.release();
  const retry=field.begin(client(),site,now);
  assert.deepEqual(retry.profile,first.profile);
  now+=craneCaptureMs;
  field.tick(now);
  assert.ok(await retry.ready);
  assert.ok(retry.validate());
  retry.commit();
  retry.release();
  assert.equal(animals().length,3);
  assert.ok(field.snapshot().gone.includes(site.id));
  now+=craneRespawnMs;
  field.tick(now);
  assert.equal(animals().length,4);
});

test('Mồi và thuần Hổ phải đúng vị trí, đúng cá thể và được máy chủ xác nhận',()=>{
  const player=newPlayer();
  const call=(id,live,extra={})=>applyLoot(7,{revision:0,progress:snapshotPlayer(player)},
    {action:'tiger',revision:0,id,live,captureProfile,...extra},100).next().value;
  const site=tigerSites[0];
  assert.equal(call(site.id,{...site,x:0}).status,409);
  assert.equal(call(site.id,site,{getLive:()=>({...site,map:'tong-mon'})}).status,409);
  assert.equal(call(site.id,site).result.gifts[0].id,tigerBait);
  player.equipment.materials[tigerBait]=1;
  const id=wildTigerSites[0].id;
  assert.equal(call(id,live).status,409);
  let checks=0;
  assert.equal(call(id,live,{validateCapture:()=>++checks===1}).status,409);
  const result=call(id,live,{validateCapture:()=>true});
  assert.equal(result.status,200);
  const saved=restorePlayer(result.progress).player;
  assert.deepEqual(tigerProfile(saved).potential,captureProfile.potential);
  assert.ok(!saved.equipment.materials[tigerBait]);
});

test('Hạc, Lộc và Hổ dùng chung ô, thú mặc định và một lượt xuất chiến',()=>{
  const player=newPlayer();
  const stock=player.equipment.materials;
  stock[craneBait]=stock[deerBait]=1;
  stock[tigerBait]=3;
  const act=(id,targetId)=>applyGroundAction(tigerBranch,player,{id,live,captureProfile,targetId});
  assert.ok(applyCraneAction(player,{id:'hac-hoang-1',captureProfile}).message);
  assert.ok(act('ho-hoang-1').message);
  assert.ok(applyGroundAction(deerBranch,player,{id:'loc-hoang-1',captureProfile}).message);
  assert.ok(act('ho-hoang-2').message);
  assert.ok(act('ho-hoang-3').error);
  assert.equal(stock[tigerBait],1);
  const [,tiger,deer,second]=mountStableSlots(player);
  assert.equal(tigerProfile(player).id,tiger.id);
  assert.ok(act('deploy').error);
  tiger.tier=3;
  deer.tier=4;
  assert.ok(applyGroundAction(deerBranch,player,{id:'deploy',live}).message);
  assert.ok(act('deploy').message);
  assert.equal(deerProfile(player).deployed,false);
  assert.ok(act('default-tiger').message);
  const saved=restorePlayer(snapshotPlayer(player)).player;
  assert.equal(tigerProfile(saved).selected,true);
  assert.equal(tigerProfile(saved).deployed,true);
  assert.ok(act('release-tiger',tiger.id).error);
  assert.ok(act('select-tiger',second.id).message);
  assert.equal(tiger.deployed,true);
  assert.ok(act('release-tiger',tiger.id).error);
  assert.ok(act('recall',tiger.id).message);
  assert.ok(act('release-tiger',tiger.id).message);
  assert.ok(act('ho-hoang-3').message);
  assert.notEqual(mountStableSlots(player)[1].id,tiger.id);
  assert.equal(tigerProfile(player).id,second.id);
});

test('Hổ tiến hóa đủ 5 bậc, học kỹ năng, rèn đồ và giữ nguyên tiến độ trên máy chủ',()=>{
  const player=newPlayer();
  const stock=player.equipment.materials;
  const act=(id,live,targetId)=>{
    const r=applyGroundAction(tigerBranch,player,{id,live,captureProfile,targetId});
    for (const {id,count} of r.gifts??[]) stock[id]=(stock[id]??0)+count;
    return r;
  };
  stock[tigerBait]=1;
  stock[tigerFiber]=88;
  stock[tigerFood]=12;
  assert.ok(act('ho-hoang-1').message);
  assert.ok(act('rename',live,'Hổ Kim Nhật').message);
  assert.ok(act('ho-cham-soc').error);
  for (let i=0;i<5;i++) assert.ok(act('feed').message);
  assert.ok(act('ho-cham-soc').message);
  assert.ok(act('ho-cham-soc').error);
  assert.ok(act('ho-linh-dai').message);
  assert.equal(tigerProfile(player).skill,'ho-vo');
  assert.ok(act('learn:loi-anh').error);
  player.journeys.ho.slots[0].xp=craneXpThresholds[34];
  for (const {tier,points} of tigerTrails) {
    const riding={mountId:tigerMountIds[tier-1]};
    assert.ok(act('ho-linh-dai').error);
    assert.ok(act(points[0].id,{mountId:'bach-loc'}).error);
    assert.ok(act(points[1].id,riding).error);
    for (const {id} of points) {
      assert.ok(act(id,riding).message);
      assert.ok(act(id,riding).error);
    }
    assert.ok(act('ho-linh-dai').message);
    assert.equal(tigerProfile(player).tier,tier+1);
  }
  for (const id of ['learn:loi-anh','equip-skill:loi-anh','forge:yen','equip-gear:yen','refine:yen','talent-2','point:agility']) {
    assert.ok(act(id).message,id);
  }
  assert.ok(act('ho-linh-dai').error);
  const saved=snapshotPlayer(player);
  const rows=questRows(saved.journeys).map(([map,objective])=>({map,objective}));
  assert.deepEqual(tigerProfile(restorePlayer({...saved,journeys:readQuests(rows)}).player),tigerProfile(player));
  const forged=structuredClone(saved);
  forged.journeys.ho.slots[0].potential.fill(544);
  forged.journeys.ho.slots[0].gear.yen=4;
  assert.deepEqual(tigerProfile(restorePlayer(guardProgress(saved,forged).progress).player),tigerProfile(player));
});

test('Tám hướng cưỡi dùng đúng trang phục, lớp người, chân xa và đầu Hổ',()=>{
  const atlases={tigerRiders:'rider',...Object.fromEntries(tigerAtlasNames.map(key=>[key,'body']))};
  const directions=[2,3,1,4,-2,-3,-1,-4];
  const skins=['nu-kiem-tu','thanh-van','nguyet-hoa','truc-anh','lam-phong'];
  const noop=()=>{};
  let depth=0;
  const draws=[];
  const ctx={
    save(){depth++;},restore(){depth--;},getTransform:()=>({a:2,b:0,c:0,d:2,e:0,f:0}),
    beginPath:noop,ellipse:noop,fill:noop,moveTo:noop,lineTo:noop,rect:noop,clip:noop,
    closePath:noop,bezierCurveTo:noop,quadraticCurveTo:noop,scale:noop,rotate:noop,
    translate:noop,setTransform:noop,drawImage:(...args)=>draws.push(args)
  };
  for (const [rank,mounted] of tigerMountIds.entries()) for (const [row,direction] of directions.entries()) {
    const view=Math.min(row,8-row);
    for (const [skinId,skin] of skins.entries()) {
      const hero={mounted,player:{skin},direction,stride:0};
      const frames=tigerSpriteFrames[rank][view];
      const steps=frames[4]?4:3;
      const keys=rank===4?frames.keys():[0,1];
      for (const key of keys) {
        hero.stride=key>0 && key<=steps?1:0;
        // Sample the middle of each stride. Let the idle clock reach the alert pose.
        if (key===5) {
          for (let i=0;i<10;i++) drawTiger(ctx,atlases,hero,4+i*.46,false);
        }
        draws.length=0;
        const time=key===5?4+10*.46:key>1?1+(key-.5)*.46/steps:key;
        drawTiger(ctx,atlases,hero,time,false);
        assert.equal(depth,0);
        assert.ok(draws.every(([, ...coords])=>coords.every(Number.isFinite)));
        const front=rank<2?['body','rider','body']:['rider','body'];
        const layers=view===0?front:view===1?['rider','body','rider']:['body','rider'];
        assert.deepEqual(draws.map(([art])=>art),layers);
        const [,x,y]=draws.find(([art])=>art==='rider');
        assert.equal(x,view*250);
        assert.equal(Math.round(y/250),skinId);
        const body=draws.find(([art])=>art==='body');
        assert.deepEqual(body.slice(1,5),tigerSpriteFrames[rank][view][key].slice(0,4));
      }
    }
  }
});

test('Thần Hổ chính diện giữ ảnh gốc nét và người ngồi sau vòng mặt trời suốt sải chạy',()=>{
  const frames=tigerSpriteFrames[4][0];
  // Vertical distance from the top of each painted frame to the tallest ray, in source pixels.
  const crest=[73,79,78,27];
  assert.equal(frames.length,crest.length);
  for (const [k,[,,w,h,,top,seat,scale]] of frames.entries()) {
    assert.ok(w>=550 && h>=375 && 3*scale<=1);
    const [dx,dy]=tigerSeats[4][0][k];
    const depth=seat+dy-(top+crest[k]*scale);
    assert.ok(Math.abs(dx)<=1 && depth>=21 && depth<=25);
  }
});

test('Thần Hổ nhìn ngang và chếch lên dùng đủ sáu tư thế và giữ yên ổn định khi ngẩng đầu',()=>{
  for (const view of [2,3]) {
    const frames=tigerSpriteFrames[4][view];
    assert.equal(frames.length,6);
    assert.equal(new Set(frames.map(([x,y])=>x+','+y)).size,6);
    const hips=frames.map((frame,k)=>frame[6]+tigerSeats[4][view][k][1]);
    assert.equal(hips[5],hips[0]);
    for (const k of [1,2,3,4]) {
      assert.ok(Math.abs(hips[k]-hips[0])<=11);
    }
    assert.ok(hips[2]<hips[3]);
  }
});

// Record the cutouts active when the near rider is painted. Drawing the body
// before the rider is insufficient: the feathers must stay in front of them.
function wingCoverage(rank,direction,key) {
  const zoom=2.75,period=rank===3?.42:.46;
  const noop=()=>{};
  const art={tigerRiders:'rider',[tigerAtlasNames[rank]]:'body'};
  let paths,clip,painted,sign=1;
  const stack=[];
  const ctx={
    save(){stack.push({clip,sign});},restore(){({clip,sign}=stack.pop());},
    scale(x){sign*=Math.sign(x);},
    getTransform:()=>({a:sign*zoom,d:zoom,b:0,c:0,e:0,f:0}),
    setTransform:noop,translate:noop,rotate:noop,ellipse:noop,fill:noop,rect:noop,
    beginPath(){paths=[];},moveTo(x,y){paths.push([[sign*x,y]]);},
    lineTo(x,y){paths.at(-1).push([sign*x,y]);},closePath:noop,
    clip(rule){
      assert.equal(rule,'evenodd');
      // The near boot also has a separate, later clip in the approaching view.
      clip??=paths;
    },
    drawImage(name){
      if (name==='body') assert.equal(clip,undefined);
      if (name==='rider') painted=clip;
    }
  };
  const hero={mounted:tigerMountIds[rank],player:{skin:'nguyet-hoa'},direction,stride:key>0&&key<5?1:0};
  const draw=t=>drawTiger(ctx,art,hero,t,false);
  for (let i=0;i<(key===5?10:1);i++) draw(period*i);
  painted=undefined;
  draw(period*(key===5?10:key===0?0:(key-.5)/4));
  assert.equal(stack.length,0);
  assert.ok(painted?.length);
  // Count crossings of a ray inside the outer rectangle of the even-odd clip.
  return (x,y)=>painted.some(path=>{
    let inside=false;
    for (let i=0,j=path.length-1;i<path.length;j=i++) {
      const [ax,ay]=path[i],[bx,by]=path[j];
      if ((ay>y)!==(by>y) && x<ax+(y-ay)*(bx-ax)/(by-ay)) inside=!inside;
    }
    return inside;
  });
}

test('Bốn góc Thần Hổ che người sau cánh gần và để lộ ủng bên dưới từng lớp lông',()=>{
  for (const direction of [1,-1,4,-3]) {
    const view=Math.abs(direction)===1?2:3;
    const mirror=Math.sign(direction);
    for (const [key,frame] of tigerSpriteFrames[4][view].entries()) {
      const covered=wingCoverage(4,direction,key);
      const seat=frame[6];
      assert.ok(covered(mirror*2,seat-18),'cánh gần che phần thân');
      assert.ok(covered(-mirror*4,seat-27),'cánh gần che phần đầu');
      assert.ok(!covered(mirror*3,seat+12),'ủng ở dưới cánh');
      assert.ok(!covered(-mirror*15,seat+7),'tà áo phủ yên');
      if (view===3) assert.ok(!covered(-mirror*26,seat-17),'tóc ở trước cánh xa');
    }
  }
});

test('Cánh Bạch Hổ che tà áo ở từng tư thế, giữ đầu người và khoảng giữa hai cánh',()=>{
  // Reference points on the inside feathers in each original atlas frame.
  const anchors=[
    null,
    [[149,27],[151,28],[167,32],[155,32],[159,33],[104,62]],
    [[203,28],[198,31],[217,34],[194,31],[216,32],[174,60]],
    [[192,27],[180,30],[209,33],[185,30],[182,50],[144,41]],
    [[60,37],[67,39],[77,35],[62,40],[50,40],[89,54]]
  ];
  for (const [view,dirs] of [[1,[3,-4]],[2,[1,-1]],[3,[4,-3]],[4,[-2]]]) {
    for (const direction of dirs) {
      const mirror=direction===-2?1:Math.sign(direction);
      for (const [key,[,,w,h,dx,dy,seat,s]] of tigerSpriteFrames[3][view].entries()) {
        const covered=wingCoverage(3,direction,key);
        const [x,y]=anchors[view][key];
        assert.ok(x<w && y<h);
        const id=direction+'/'+key;
        assert.ok(covered(mirror*(dx+x*s),dy+y*s),'gốc cánh '+id);
        assert.ok(!covered(0,seat-33),'đỉnh đầu '+id);
        if (view===4) {
          assert.ok(covered(-(dx+x*s),dy+y*s),'cánh đối diện '+id);
          assert.ok(!covered(0,seat),'giữa hai cánh '+id);
        }
        if (view===3 && key>=4) assert.ok(!covered(-mirror*16,seat-12),'phía trước cánh xa '+id);
      }
    }
  }
});
