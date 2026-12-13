import assert from 'node:assert/strict';
import test from 'node:test';
import {appendRemoteCast,createSwordCrowdFx} from '../src/effects/sword-crowd-fx.js';
import {createSwordDomainCast,swordDomainTiming} from '../src/skills/sword-domain.js';
import {getHeavenSwordProfile} from '../src/skills/heaven-sword.js';
import {createFlyingSwordCast,flyingSwordEffect} from '../src/skills/flying-sword.js';
import {swordArts} from '../src/skills/sword-arts.js';

const project=(x,y,z=0)=>[x,y-z];
const groups=casts=>({flying:[],domain:[],heaven:[],cleave:[],moon:[],guardian:[],guard:[],wolves:[],arts:[],...casts});
const domain=(x=100)=>createSwordDomainCast({x,y:80,owner:'remote'});

function recordingCanvas(t,legacy=false) {
  const previous={OffscreenCanvas:globalThis.OffscreenCanvas,ImageData:globalThis.ImageData,document:globalThis.document};
  t.after(()=>{
    for (const [key,value] of Object.entries(previous)) {
      if (value===undefined) delete globalThis[key];
      else globalThis[key]=value;
    }
  });
  class Canvas {
    constructor(width,height) {
      this.width=width;
      this.height=height;
      this.ctx={
        canvas:this,images:[],globalAlpha:1,
        drawImage(...args){ this.images.push(args); },
        putImageData(){},setTransform(){},fillRect(){},clearRect(){ this.images=[]; },
        save(){},restore(){},rotate(){},translate(){},
        getTransform(){ return {a:1,b:0,c:0,d:1,e:0,f:0}; }
      };
    }
    getContext(){ return this.ctx; }
  }
  globalThis.ImageData=class {};
  if (legacy) {
    delete globalThis.OffscreenCanvas;
    globalThis.document={createElement:()=>new Canvas()};
  } else globalThis.OffscreenCanvas=Canvas;
  return new Canvas(480,240).ctx;
}

test('a flood of remote casts never evicts either kind of local simulation',()=>{
  const own=[{owner:'local'},{local:true}];
  const casts=[own[0]];
  for (let i=0;i<50;i++) {
    if (i===25) casts.push(own[1]);
    appendRemoteCast(casts,{id:i,owner:'remote'});
  }
  assert.deepEqual(casts.filter(c=>c.owner!=='remote'),own);
  assert.deepEqual(casts.filter(c=>c.owner==='remote').map(c=>c.id),Array.from({length:32},(_,i)=>i+18));
});

test('visible load controls remote detail, preserving local casts and avoiding replay after a crowd clears',t=>{
  const ctx=recordingCanvas(t), draw=createSwordCrowdFx();
  const remote=domain(), distant=domain(3000);
  const one=groups({domain:[remote,distant]});
  assert.deepEqual(draw(ctx,project,'back',one,false).domain,[remote]);
  assert.equal(ctx.images.length,0);
  const own=createSwordDomainCast({x:30,y:30});
  const self={owner:{x:10,y:10},blades:[]};
  const casts=groups({domain:[own,remote,distant],guardian:[self],localGuardian:self,guard:[{x:50,y:30,local:true}]});
  const rich=draw(ctx,project,'back',casts,false);
  assert.deepEqual(rich.domain,[own]);
  assert.deepEqual(rich.guardian,[self]);
  assert.deepEqual(rich.guard,casts.guard);
  assert.equal(ctx.images.length,1);
  assert.deepEqual(draw(ctx,project,'front',one,false).domain,[]);
  assert.equal(ctx.images.length,2);
  assert.equal(draw(ctx,project,'back',groups({domain:[domain(20)]}),false).domain.length,1);
});

test('compact Kiếm Vực warns at the same radius before first pulse and final explosion',t=>{
  const ctx=recordingCanvas(t), draw=createSwordCrowdFx(), cast=domain();
  function boundary(time) {
    cast.t=time;
    draw(ctx,project,'back',groups({domain:[cast]}),true);
    const surface=ctx.images.at(-1)[0];
    return surface.ctx.images[0];
  }
  const opening=boundary(0);
  assert.notEqual(boundary(swordDomainTiming.firstPulse)[0],opening[0]);
  assert.deepEqual(boundary(swordDomainTiming.explosion-.1),opening);
  assert.notEqual(boundary(swordDomainTiming.explosion)[0],opening[0]);
});

test('Tuyệt kỹ giữ hiệu ứng của mình, thu gọn chiêu người khác và bỏ qua vùng ngoài màn hình',t=>{
  const ctx=recordingCanvas(t),draw=createSwordCrowdFx();
  const peers=Object.keys(swordArts).map(action=>({action,x:110,y:110,origin:{x:80,y:110},age:.55}));
  const mine={...peers[0],local:true},distant={...mine,x:2200,origin:{x:2100,y:110}};
  const casts=groups({arts:[mine,...peers,distant]});
  for (const layer of ['back','front']) {
    const rich=draw(ctx,project,layer,casts,true);
    assert.deepEqual(rich.arts,[mine]);
    assert.ok(ctx.images.at(-1)[0].ctx.images.length>=peers.length);
  }
});

test('a falling sword below camera keeps its aerial cue and skips blank foreground before release',t=>{
  const ctx=recordingCanvas(t), draw=createSwordCrowdFx();
  const profile=getHeavenSwordProfile();
  const cast={x:200,y:420,age:0,profile};
  const casts=groups({heaven:[cast],domain:[domain()]});
  assert.deepEqual(draw(ctx,project,'front',casts,true).heaven,[]);
  // Only the other spell is visible in the foreground at this point.
  assert.equal(ctx.images[0][0].ctx.images.length,1);
  draw(ctx,project,'front',groups({heaven:[cast]}),true);
  assert.equal(ctx.images.length,1);
  cast.age=profile.fallAt;
  draw(ctx,project,'front',groups({heaven:[cast]}),true);
  assert.equal(ctx.images.length,2);
});

test('ordinary browser canvas keeps local telegraphs when OffscreenCanvas is unavailable',t=>{
  const ctx=recordingCanvas(t,true);
  const cast=createSwordDomainCast({x:100,y:80});
  const rich=createSwordCrowdFx()(ctx,project,'back',groups({domain:[cast]}),false);
  assert.deepEqual(rich.domain,[]);
  assert.equal(ctx.images[0][0].ctx.images.length,1);
});

test('a remote blade keeps its locked landing cue when the caster is off screen and the target moves',t=>{
  const ctx=recordingCanvas(t), draw=createSwordCrowdFx();
  const goal={x:30,y:94};
  const cast=createFlyingSwordCast({x:-70,y:90,axis:{x:1,y:0},owner:'remote',target:()=>goal});
  cast.update(flyingSwordEffect.summon);
  goal.x=60;
  const casts=groups({flying:[cast],domain:[domain()]});
  draw(ctx,project,'back',casts,true);
  const cues=ctx.images[0][0].ctx.images;
  const radius=flyingSwordEffect.hitRadius+2;
  assert.ok(cues.some(([,x,y,w])=>x+radius===30 && y+radius===94 && w===radius*2));
});
