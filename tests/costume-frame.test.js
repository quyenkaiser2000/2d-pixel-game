import test from 'node:test';
import assert from 'node:assert/strict';
import {createHeroineArt} from '../src/characters/heroine-art.js';
import {drawCostumeFrame} from '../src/characters/costume-frame.js';

function context(a, b=0) {
  return {
    getTransform:()=>({a,b,c:0,d:Math.abs(a),e:1023.8,f:490.98}),
    setTransform(...args){ this.transform=args; },
    drawImage(...args){ this.draw=args; }
  };
}

test('Trúc Ảnh uses a shared reduced frame and a stable foot anchor at +25%',t=>{
  let reads=0;
  const buffer={
    drawImage(){},
    getImageData(x,y,w,h){reads++;return {data:new Uint8ClampedArray(w*h*4)};},
    putImageData(){}
  };
  globalThis.document={createElement:()=>({getContext:()=>buffer})};
  t.after(()=>{delete globalThis.document;});
  const sheet={};
  const draw=(a,sx=0)=>{
    const ctx=context(a);
    drawCostumeFrame(ctx,sheet,sx,0,144,168,-22.56,-46.06,45.12,52.64);
    return ctx;
  };
  const first=draw(2.455);
  assert.deepEqual(first.transform,[1,0,0,1,969,378]);
  assert.equal(first.draw[0].height,129);
  assert.equal(first.imageSmoothingEnabled,false);
  assert.equal(draw(2.455).draw[0],first.draw[0]);
  assert.equal(reads,1);
  assert.notEqual(draw(2.455,144).draw[0],first.draw[0]);
  assert.notEqual(draw(2.2).draw[0],first.draw[0]);
});

test('Mirrored attacks retain direction and enlarged pixel art bypasses resampling',()=>{
  const ctx=context(-4), sheet={};
  drawCostumeFrame(ctx,sheet,216,0,216,192,-36,-52,72,64);
  assert.deepEqual(ctx.transform,[-1,0,0,1,1168,283]);
  assert.deepEqual(ctx.draw,[sheet,216,0,216,192,0,0,288,256]);
  const tilted=context(2,.2);
  drawCostumeFrame(tilted,sheet,216,0,216,192,-36,-52,72,64);
  assert.equal(tilted.transform,undefined);
  assert.deepEqual(tilted.draw,[sheet,216,0,216,192,-36,-52,72,64]);
});

test('Lam Phong uses the 288px front idle with the same foot anchor as walking',()=>{
  const ctx={...context(6),save(){},restore(){},scale(){}};
  const azureMotion={naturalWidth:1152,naturalHeight:1680};
  const azureIdle={naturalWidth:288,naturalHeight:336};
  const art=createHeroineArt(ctx,{azureMotion,azureIdle},{appearance:'male',skin:'lam-phong'});
  art.drawWalkingHero(2,0);
  assert.deepEqual(ctx.draw,[azureIdle,0,0,288,336,0,0,288,336]);
  const anchor=ctx.transform;
  art.drawWalkingHero(2,7);
  assert.deepEqual(ctx.transform,anchor);
  assert.equal(ctx.draw[0],azureMotion);
  art.drawWalkingHero(3,0);
  assert.equal(ctx.draw[0],azureMotion);
});

test('Trúc Ảnh keeps the same front blade alignment while walking',()=>{
  const ctx={...context(7),save(){},restore(){},scale(){}};
  const heroineBamboo={naturalWidth:1152,naturalHeight:1680};
  const heroineBambooIdle={naturalWidth:288,naturalHeight:336};
  const player={appearance:'female',skin:'truc-anh'};
  let blade;
  const art=createHeroineArt(ctx,{heroineBamboo,heroineBambooIdle},player,
    (_,x,y,tx,ty)=>{blade=[x,y,tx,ty];});
  art.drawWalkingHero(2,0,'sword',1);
  assert.deepEqual(ctx.draw.slice(0,5),[heroineBambooIdle,0,0,288,336]);
  assert.deepEqual(blade,[-17,-29,-33,-8].map(v=>v*.47));
  const anchor=ctx.transform;
  art.drawWalkingHero(2,7,'sword',1);
  assert.deepEqual(ctx.transform,anchor);
  assert.equal(ctx.draw[0],heroineBamboo);
  assert.deepEqual(blade,[-17,-29,-33,-8].map(v=>v*.47));
  art.drawWalkingHero(-3,0);
  assert.equal(ctx.draw[0],heroineBamboo);
});

test('Both robes use 288 × 336 frames while on foot for every heading and attack phase',async()=>{
  const {costumeArtKeys}=await import('../src/characters/costume-art.js');
  const {drawTalismanPose}=await import('../src/characters/talisman-poses.js');
  const {createHitPoseRenderer}=await import('../src/characters/hit-poses.js');
  const directions=[2,3,1,4,-2,-3,-1,-4];
  const player={};
  const atlases={};
  let view,mirror,draws=0;
  const ctx={...context(8),save(){},restore(){},translate(){},rotate(){},
    scale(x){if (x<0) mirror=true;},
    drawImage(sheet,x,y,w,h){
      assert.ok(sheet?.name);
      assert.deepEqual([w,h],[288,336]);
      assert.equal(y,view*h);
      assert.equal(x%w,0);
      assert.ok(x>=0 && x+w<=sheet.naturalWidth);
      assert.equal(mirror, directions.indexOf(hero.direction)>4);
      mirror=false;
      draws++;
    }
  };
  const hero={player};
  const art=createHeroineArt(ctx,atlases,player);
  const hit=createHitPoseRenderer(ctx,null,hero,()=>assert.fail('unexpected legacy sword'),atlases);
  for (const [appearance,skin] of [['male','lam-phong'],['female','truc-anh']]) {
    Object.assign(player,{appearance,skin});
    for (const name of costumeArtKeys(player)) {
      atlases[name]={name,naturalWidth:name.endsWith('Idle')?288:name.endsWith("Attack")?1728:1152};
    }
    for (const [row,d] of directions.entries()) {
      hero.direction=d;
      view=Math.min(row,8-row);
      mirror=false;
      for (const stride of [0,1,7,14,21]) art.drawWalkingHero(d,stride);
      for (const progress of [.05,.4,.9]) {
        art.drawJumpPose(d,progress);
        art.drawDashPose(d,progress);
      }
      for (let phase=0;phase<4;phase++) {
        art.drawMeditation(d,phase);
        for (let combo=0;combo<3;combo++) art.drawAttackPose(d,combo,phase);
      }
      for (let pose=0;pose<8;pose++) drawTalismanPose(ctx,null,player,d,pose,atlases);
      for (const age of [0,50,100,180,225,270]) hit({down:300,axis:{x:1,y:0}},age,300-age,120,false);
    }
  }
  assert.equal(draws,2*8*41);
});

test('Both robes keep the upright seated pose from settling through both breath phases',async()=>{
  const {drawTalismanPose,talismanPose}=await import('../src/characters/talisman-poses.js');
  const ctx={...context(8),save(){},restore(){},scale(){}};
  for (const [appearance,skin,key] of [['male','lam-phong','azureExtra'],['female','truc-anh','heroineBambooExtra']]) {
    const player={appearance,skin};
    const atlases={azureMove:{},azureReaction:{},heroineBambooMove:{},heroineBambooReaction:{},[key]:{skin}};
    const art=createHeroineArt(ctx,atlases,player);
    for (const [row,d] of [2,3,1,4,-2,-3,-1,-4].entries()) {
      const expected=[atlases[key],0,Math.min(row,8-row)*336,288,336];
      for (const frame of [1,2,3]) {
        art.drawMeditation(d,frame);
        assert.deepEqual(ctx.draw.slice(0,5),expected);
      }
      drawTalismanPose(ctx,null,player,d,talismanPose.meditate,atlases);
      assert.deepEqual(ctx.draw.slice(0,5),expected);
    }
  }
});

test('Without loaded ride sheets, mounted robes fall back to the original artwork in all eight directions',async t=>{
  const {drawMountedRider}=await import('../src/characters/mounted-rider.js');
  const {drawTigerRider}=await import('../src/characters/tiger-rider.js');
  const atlases={azureExtra:{},heroineBambooExtra:{},craneRiders:{naturalWidth:1536},
    craneDiagonalRiders:{naturalWidth:512},deerIdleRiders:{naturalWidth:768}};
  const tiger={};
  const previous=globalThis.Path2D;
  globalThis.Path2D=class {rect(){} moveTo(){} lineTo(){} closePath(){}};
  t.after(()=>{if (previous) globalThis.Path2D=previous; else delete globalThis.Path2D;});
  for (const [skin,index] of [['lam-phong',4],['truc-anh',3]]) {
    for (let row=0;row<8;row++) {
      const view=Math.min(row,8-row);
      let mirrored=false;
      const ctx={...context(8),save(){},restore(){},translate(){},rotate(){},
        beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
        scale(x){if (x<0) mirrored=true;}};
      drawTigerRider(ctx,tiger,{skin},0,{row,view,frame:[0,0,0,0,0,0,0],key:0});
      assert.equal(ctx.draw[0],tiger);
      assert.deepEqual(ctx.draw.slice(1,3),[250*view,index===4?997:749]);
      assert.equal(mirrored,row>4);
      for (const [mount,lean] of [['deer',0],['deer',.05],['crane',.05],['kun',.05]]) {
        mirrored=false;
        ctx.draw=undefined;
        drawMountedRider(ctx,atlases,{skin},row,0,0,lean,1,mount);
        const seated=(mount==='kun'||!lean) && view>0 && view<4;
        const diagonal=!seated && view===1;
        const size=seated||diagonal?256:192;
        const col=seated?view-1:diagonal?Number(row===7):row;
        assert.equal(ctx.draw[0],seated?atlases.deerIdleRiders:diagonal?atlases.craneDiagonalRiders:atlases.craneRiders);
        assert.deepEqual(ctx.draw.slice(1,5),[size*col,size*index,size,size]);
        assert.equal(mirrored,seated && row>4);
      }
    }
  }
});

test('Both new ride sheets cover four mount families and eight headings',async()=>{
  const {drawMountedRider}=await import('../src/characters/mounted-rider.js');
  const {drawTigerRider}=await import('../src/characters/tiger-rider.js');
  const atlases={azureRide:{},heroineBambooRide:{},azureExtra:{},heroineBambooExtra:{}};
  for (const [skin,key] of [['lam-phong','azureRide'],['truc-anh','heroineBambooRide']]) {
    for (const [family,mount] of ['tiger','deer','crane','kun'].entries()) {
      for (let row=0;row<8;row++) {
        const view=Math.min(row,8-row);
        let mirrored=false;
        const ctx={...context(8),save(){},restore(){},translate(){},rotate(){},
          beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
          scale(x){if (x<0) mirrored=true;}};
        if (mount==='tiger') drawTigerRider(ctx,{}, {skin},0,{row,view,frame:[0,0,0,0,0,0,0],key:0},false,atlases);
        else drawMountedRider(ctx,atlases,{skin},row,0,0,0,1,mount);
        assert.equal(ctx.draw[0],atlases[key]);
        assert.deepEqual(ctx.draw.slice(1,5),[view*288,family*336,288,336]);
        assert.equal(mirrored,row>4);
      }
    }
  }
});

test('Galloping deer use swept robes on both flanks and preserve the axial poses',async()=>{
  const {drawMountedRider}=await import('../src/characters/mounted-rider.js');
  for (const row of [0,1,2,3,4,5,6,7]) {
    const ctx={...context(8),save(){},restore(){},translate(){},rotate(){},scale(){},
      beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){}};
    drawMountedRider(ctx,{azureRide:{}},{skin:'lam-phong'},row,0,0,.085,.92,'deer');
    assert.equal(ctx.draw[2],row%4===0?336:672);
  }
});

test('Projected side boots sit below the saddle, with a separate forward seat on the diagonal deer',async()=>{
  const {drawRobeRider}=await import('../src/characters/ride-poses.js');
  const ctx={...context(8,1),beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){}};
  // Landmarks in the Lam Phong tiles, measured at the sole of the visible boot.
  for (const [mount,view,u,v] of [['tiger',2,176,309],['deer',2,163,308],
      ['deer',1,106,309],['crane',2,180,302],['kun',2,195,303]]) {
    drawRobeRider(ctx,{},view,mount);
    const [x,y,w,h]=ctx.draw.slice(5);
    const footX=x+u*w/288,footY=y+v*h/336;
    assert.ok(footY>=10 && footY<=18,mount+' sole height');
    assert.ok(view===1 ? Math.abs(footX)<2 : footX>0 && footX<11,mount+' stirrup');
  }
});

test('Thanh Vân, default heroine and Nguyệt Hoa keep their own frames in all eight directions',async()=>{
  const {costumeArtKeys,riderFiles}=await import('../src/characters/costume-art.js');
  const {riderSheet}=await import('../src/characters/ride-poses.js');
  const {robeSheets}=await import('../src/characters/robe-poses.js');
  const {drawTalismanPose}=await import('../src/characters/talisman-poses.js');
  const {createHitPoseRenderer}=await import('../src/characters/hit-poses.js');
  const atlases={},player={},hero={player};
  const ctx={...context(8),save(){},restore(){},translate(){},scale(){}};
  const art=createHeroineArt(ctx,atlases,player);
  for (const [appearance,skin,prefix] of [['male','default','cloud'],['female','default','jade'],['female','nguyet-hoa','moon']]) {
    Object.assign(player,{appearance,skin});
    for (const key of costumeArtKeys(player)) atlases[key]={name:key,naturalWidth:key.endsWith("Walk")?2880:undefined};
    assert.equal(riderSheet(atlases,player).name,prefix+'Ride');
    assert.deepEqual(Object.keys(riderFiles(player)),[prefix+'Ride']);
    const hit=createHitPoseRenderer(ctx,null,hero,()=>assert.fail('unexpected blade'),atlases);
    for (const [row,d] of [2,3,1,4,-2,-3,-1,-4].entries()) {
      hero.direction=d;
      const check=(key,col)=>{
        assert.equal(ctx.draw[0].name,prefix+key);
        assert.deepEqual(ctx.draw.slice(1,5),[288*col,336*Math.min(row,8-row),288,336]);
        ctx.draw=undefined;
      };
      art.drawWalkingHero(d,0); check('Walk',0);
      art.drawMeditation(d,2); check('Walk',9);
      drawTalismanPose(ctx,null,player,d,6,atlases); check('Walk',9);
      art.drawDashPose(d,.5); check('Action',1);
      art.drawJumpPose(d,.4); check('Action',2);
      for (let combo=0;combo<3;combo++) {
        art.drawAttackPose(d,combo,2); check('Fight',combo+1);
      }
      drawTalismanPose(ctx,null,player,d,1,atlases); check('Magic',1);
      drawTalismanPose(ctx,null,player,d,5,atlases); check('Action',3);
      hit({down:300,axis:{x:1,y:0}},100,200,120,false); check('Action',5);
    }
  }
  player.skin='thanh-lien';
  assert.equal(robeSheets(atlases,player),undefined);
  assert.equal(riderSheet(atlases,player),undefined);
  assert.deepEqual(riderFiles(player),{});
});

for (const [appearance,skin,key] of [
  ['male','lam-phong','azure'],['male','default','cloud'],['female','default','jade'],
  ['female','truc-anh','heroineBamboo'],['female','nguyet-hoa','moon']
]) test(`${key} uses the unarmed flight sheet and mirrors the three westward views`,async()=>{
  const {drawRobe,robeSheets}=await import('../src/characters/robe-poses.js');
  const flight={}, art=robeSheets({[key+'Flight']:flight,[key+'Walk']:{}},{appearance,skin});
  for (const [i,d] of [2,3,1,4,-2,-3,-1,-4].entries()) {
    let mirrored=false;
    const ctx={...context(8),save(){},restore(){},scale(x){ mirrored=x<0; }};
    drawRobe(ctx,art,d,'flight',0);
    assert.equal(ctx.draw[0],flight);
    assert.deepEqual(ctx.draw.slice(1,5),[0,336*Math.min(i,8-i),288,336]);
    assert.equal(mirrored,i>4);
  }
});

test('Phi Đài has separate seated art for all five outfits and eight directions',async()=>{
  const {drawRobe,robeSheets}=await import('../src/characters/robe-poses.js');
  const {costumeArtFiles}=await import('../src/characters/atlas.js');
  const {existsSync}=await import('node:fs');
  const files=new Set();
  for(const [appearance,skin] of [['male','default'],['male','lam-phong'],['female','default'],['female','truc-anh'],['female','nguyet-hoa']]) {
    const art=robeSheets(costumeArtFiles,{appearance,skin});
    assert.ok(existsSync(new URL(art.seat)));
    assert.notEqual(art.seat,art.flight);
    files.add(art.seat);
    for(const [i,d] of [2,3,1,4,-2,-3,-1,-4].entries()) {
      let mirrored=false;
      const ctx={...context(8),save(){},restore(){},scale(x){ mirrored=x<0; }};
      drawRobe(ctx,art,d,'seat',0);
      assert.deepEqual(ctx.draw.slice(0,5),[art.seat,0,336*Math.min(i,8-i),288,336]);
      assert.equal(mirrored,i>4);
    }
  }
  assert.equal(files.size,5);
  assert.equal(robeSheets(costumeArtFiles,{appearance:'female',skin:'thanh-lien'}),undefined);
});

for (const [appearance,skin,key,columns] of [
  ['male','lam-phong','azureMotion',9],
  ['male','default','cloudWalk',10],
  ['female','default','jadeWalk',10],
  ['female','nguyet-hoa','moonWalk',10],
  ['female','truc-anh','heroineBamboo',9]
]) test(`${key} walks through eight poses per heading and resets on stop`,()=>{
  const sheet={naturalWidth:columns*288,naturalHeight:1680};
  for (const [row,headings] of [[2],[3,-4],[1,-1],[4,-3],[-2]].entries()) {
    for (const direction of headings) {
      let mirrored;
      const ctx={...context(8),save(){mirrored=false;},restore(){},scale(x){mirrored=x<0;}};
      const art=createHeroineArt(ctx,{[key]:sheet},{appearance,skin});
      for (let i=0;i<=8;i++) {
        art.drawWalkingHero(direction,8*i+7.99);
        assert.equal(ctx.draw[0],sheet);
        assert.deepEqual(ctx.draw.slice(1,5),[288*(1+i%8),336*row,288,336]);
        assert.equal(mirrored,direction<0 && direction!==-2);
      }
      if (row) {
        art.drawWalkingHero(direction,0);
        assert.equal(ctx.draw[1],0);
      }
    }
  }
});
