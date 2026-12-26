import assert from 'node:assert/strict';
import {test} from 'node:test';
import {applyCraneAction} from '../scripts/crane-progress.mjs';
import {applyGroundAction} from '../scripts/ground-progress.mjs';
import {restorePlayer,snapshotPlayer} from '../src/characters/player-save.js';
import {deerBranch,deerProfile} from '../src/characters/deer.js';
import {mountStableSlots} from '../src/characters/mount-stable.js';
import {tigerBranch,tigerFood,tigerProfile,tigerMountIds} from '../src/characters/tiger.js';
import {tigerSpriteFrames} from '../src/characters/tiger-sprite-frames.js';
import {tigerSeats} from '../src/characters/tiger-rider.js';
import {drawTiger} from '../src/characters/tiger-art.js';
import {tigerAtlasNames} from '../src/characters/mounts.js';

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

test('Hạc, Lộc và Hổ dùng chung ô, thú mặc định và một lượt xuất chiến',()=>{
  const player=newPlayer();
  const stock=player.equipment.materials;
  Object.assign(stock,{[tigerFood]:3,'trung-ho':3,'trung-loc':1});
  const act=(id,targetId)=>applyGroundAction(tigerBranch,player,{id,live,captureProfile,targetId});
  assert.ok(applyCraneAction(player,{id:'hac-hoang-1',captureProfile}).message);
  assert.ok(act('hatch').message);
  assert.ok(applyGroundAction(deerBranch,player,{id:'hatch',captureProfile}).message);
  assert.ok(act('hatch').message);
  assert.ok(act('hatch').error);
  assert.deepEqual([stock[tigerFood],stock['trung-ho'],stock['trung-loc']],[3,1,0]);
  const [,tiger,deer,second]=mountStableSlots(player);
  assert.equal(tigerProfile(player).id,tiger.id);
  assert.ok(act('deploy').message);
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
  assert.ok(act('hatch').message);
  assert.notEqual(mountStableSlots(player)[1].id,tiger.id);
  assert.equal(tigerProfile(player).id,second.id);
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
