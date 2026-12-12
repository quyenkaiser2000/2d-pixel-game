import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {kunFiles} from '../src/characters/mounts.js';
import {kunFrames} from '../src/characters/kun-frames.js';
import {createKunMotion,kunAngles,kunCycles,kunGait} from '../src/characters/kun-motion.js';
import {directions} from '../src/characters/directions.js';

test('all four young Kun atlases have 8 views with 14 swim, 6 idle and 10 sprint cells each',()=>{
  assert.deepEqual(new Set(kunAngles),new Set(Object.keys(directions).map(Number)));
  assert.equal(kunFrames.length,4);
  for (const [rank,url] of Object.values(kunFiles).entries()) {
    const file=readFileSync(new URL(url));
    assert.equal(file.toString('ascii',12,16),'VP8L');
    const dims=file.readUInt32LE(21);
    const width=(dims&16383)+1,height=((dims>>>14)&16383)+1;
    const used=new Set();
    for (const direction of kunAngles) {
      for (const [mode,count] of [['swim',14],['rest',6],['sprint',10]]) {
        const actor={direction,stride:mode==='rest'?0:1,kunMode:mode};
        const animate=createKunMotion();
        for (let i=0;i<count;i++) {
          const time=(i+.5)/count*kunCycles[mode].period*(1+rank*.09);
          const {index,lean}=animate(actor,rank,time,false);
          const [x,y,w,h,left,top]=kunFrames[rank][index];
          assert.ok(x>=0 && y>=0 && w>0 && h>0 && x+w<=width && y+h<=height);
          assert.ok(left<0 && left+w>0 && top<0 && top+h>9);
          assert.ok(lean>=0 && lean<.15);
          used.add(x+','+y);
        }
      }
    }
    assert.equal(used.size,240);
  }
});

test('moving, boosting, stopping and reduced motion use the expected cycles',()=>{
  const actor={stride:1,direction:1};
  const animate=createKunMotion();
  assert.equal(kunGait(actor),'swim');
  const before=animate(actor,0,.39,false);
  assert.equal(before.index,7);
  actor.direction=-1;
  actor.lootSpeedBoost=true;
  assert.equal(animate(actor,0,.39,false).index,5*30+20+5);
  actor.stride=0;
  assert.equal(kunGait(actor),'rest');
  assert.deepEqual(animate(actor,0,3,true),animate(actor,0,5,true));
  for(const boost of ['craneRate','deerBoost','tigerBoost','kunChasing']) {
    assert.equal(kunGait({stride:1,[boost]:1.2}),'sprint');
  }
});

test('all young Kun use original rider skins in every direction and gait',async()=>{
  const {drawYoungKun}=await import('../src/characters/kun-art.js');
  const atlases={deerIdleRiders:{naturalWidth:576},craneRiders:{naturalWidth:1536}};
  const skins=['nu-kiem-tu','thanh-van','nguyet-hoa','truc-anh','lam-phong'];
  for (const [rank,id] of Object.keys(kunFiles).entries()) {
    atlases[id]={};
    for (const [skinIndex,skin] of skins.entries()) {
      for (const [row,direction] of [2,3,1,4,-2,-3,-1,-4].entries()) {
        for (const mode of Object.keys(kunCycles)) {
          const actor={direction,player:{skin},stride:mode==='rest'?0:1,kunMode:mode};
          const pose=createKunMotion()(actor,rank,.17,false);
          const calls=[],scales=[];
          const ctx={save(){},restore(){},translate(){},rotate(){},getTransform:()=>({a:1,b:0}),
            scale:x=>scales.push(x),drawImage:(...args)=>calls.push(args)};
          drawYoungKun(ctx,atlases,actor,rank+1,pose,true);
          const axial=row===0 || row===4;
          const column=axial?row:Math.min(row,8-row)-1;
          assert.equal(calls.length,2);
          assert.equal(calls[0][0],atlases[id]);
          assert.equal(calls[1][0],axial?atlases.craneRiders:atlases.deerIdleRiders);
          assert.deepEqual(calls[1].slice(1,5),[column*192,skinIndex*192,192,192]);
          assert.equal(scales[0]<0,row>4);
          calls.length=0;
          drawYoungKun(ctx,atlases,actor,rank+1,pose,false);
          assert.equal(calls.length,1);
          assert.equal(calls[0][0],atlases[id]);
        }
      }
    }
  }
});

test('each young Kun keeps one saddle rectangle and less than one pixel of lift through every gait',()=>{
  for (const [rank,frames] of kunFrames.entries()) {
    for (const direction of kunAngles) {
      const actor={direction};
      const animate=createKunMotion();
      let bounds;
      for (const [mode,cycle] of Object.entries(kunCycles)) {
        actor.stride=Number(mode!=='rest');
        actor.kunMode=mode;
        for(let i=0;i<cycle.count;i++) {
          const {index,lift}=animate(actor,rank,(i+.5)*cycle.period*(1+rank*.09)/cycle.count,false);
          bounds??=frames[index].slice(2);
          assert.deepEqual(frames[index].slice(2),bounds);
          assert.ok(Math.abs(lift)<1);
        }
      }
    }
  }
});
