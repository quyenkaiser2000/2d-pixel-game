import test from 'node:test';
import assert from 'node:assert/strict';
import {artifacts,maxArtifactLevel} from '../src/characters/artifact-catalog.js';
import {drawArtifactSkill} from '../src/effects/artifact-skill-fx.js';

function render(event,reduced=false) {
  const ops=[], stack=[];
  const ctx={
    globalAlpha:.8,
    save(){stack.push(this.globalAlpha);},
    restore(){
      assert.ok(stack.length);
      this.globalAlpha=stack.pop();
    }
  };
  for(const name of ['scale','rotate','translate','drawImage']) ctx[name]=(...args)=>{ops.push([name,...args]);};
  drawArtifactSkill(ctx,event,reduced);
  assert.equal(stack.length,0);
  assert.equal(ctx.globalAlpha,.8);
  return ops;
}

const cast={x:10,y:30,tx:120,ty:75,level:maxArtifactLevel,age:.68};
test('Unknown, off-timeline and invalid artifact effects do not touch the canvas',()=>{
  for(const patch of [{id:'unknown'},{age:1.6},{age:-.1},{age:NaN},{tx:Infinity}]) {
    assert.deepEqual(render({...cast,id:artifacts[0].id,...patch}),[]);
  }
});

test('Pháp bảo vẽ bằng hình: phần sau lưng và dưới chân vẽ trước, phần còn lại vẽ sau, đúng chỗ',t=>{
  const before=globalThis.Image;
  globalThis.Image=class { complete=true; naturalWidth=1; };
  t.after(()=>{globalThis.Image=before;});
  const sheets=(id,layer,reduced=false)=>{
    const seen=new Set(), moves=[];
    const g=new Proxy({globalAlpha:1},{get:(target,key)=>key in target ? target[key] : (...args)=>{
      if (key==='drawImage') {
        assert.ok(args.slice(1).every(Number.isFinite));
        seen.add(args[0].src.match(/([\w-]+)\.webp/)[1]);
      }
      if (key==='translate') moves.push(args);
    }});
    for (let age=0;age<1.6;age+=.02) drawArtifactSkill(g,{...cast,id,age},reduced,layer);
    assert.deepEqual(moves[0],id==='thanh-lien' ? [cast.x,cast.y] : [cast.tx,cast.ty]);
    assert.ok(moves.flat().every(Number.isFinite));
    return [...seen].sort();
  };
  assert.deepEqual(sheets('nhat-nguyet','ground'),['nn-dat']);
  assert.deepEqual(sheets('nhat-nguyet','air'),['nn-cot','nn-nguyet','nn-nhat','nn-thuc']);
  assert.deepEqual(sheets('loi-an','ground'),['la-dau']);
  assert.deepEqual(sheets('loi-an','air'),['la-an','la-no','la-set']);
  assert.equal(sheets('loi-an').length,4);
  assert.deepEqual(sheets('thanh-lien','ground'),['tl-bau','tl-phep']);
  assert.deepEqual(sheets('thanh-lien','air'),[]);
  assert.deepEqual(sheets('xich-ho-lo','ground'),['hl-quan']);
  assert.deepEqual(sheets('xich-ho-lo','air'),['hl-bau','hl-bay','hl-quan']);
  assert.deepEqual(sheets('bang-kinh','ground'),['bk-phep']);
  assert.deepEqual(sheets('bang-kinh','air'),['bk-guong','bk-vo']);
  // Giảm chuyển động: vẫn thấy hình chính, đứng yên.
  assert.deepEqual(sheets('thanh-lien',undefined,true),['tl-phep']);
  assert.deepEqual(sheets('xich-ho-lo',undefined,true),['hl-quan']);
  assert.deepEqual(sheets('bang-kinh',undefined,true),['bk-phep']);
  assert.deepEqual(sheets('loi-an',undefined,true),['la-dau','la-set']);
});

test('Tử Lôi Ấn nhấc trước khi sét đánh, dấu và sét nằm trọn trong Xem chiêu ở cả 5 tầng',t=>{
  const before=globalThis.Image;
  globalThis.Image=class { complete=true; naturalWidth=1; };
  t.after(()=>{globalThis.Image=before;});
  function frame(level,age) {
    const seen=[];
    let x=0,y=0,k=1;
    const ctx={
      globalAlpha:1,save(){},restore(){},
      translate(dx,dy){x+=dx*k;y+=dy*k;},
      scale(s){k*=s;},
      drawImage(image,sx,sy,sw,sh,dx,dy,w,h) {
        const name=image.src.split('/').pop();
        seen.push(name);
        if (name==='la-set.webp' || name==='la-dau.webp') {
          assert.ok(x+k*dx>=0 && x+k*(dx+w)<=240,name);
          assert.ok(y+k*dy>=0 && y+k*(dy+h)<=200,name);
        }
      }
    };
    drawArtifactSkill(ctx,{id:'loi-an',x:120,y:156,level,age,alone:true});
    return seen;
  }
  for (let level=1;level<=maxArtifactLevel;level++) {
    assert.ok(frame(level,.25).includes('la-an.webp'));
    const peak=frame(level,.61);
    assert.ok(peak.includes('la-set.webp') && peak.includes('la-no.webp'));
    assert.ok(!peak.includes('la-an.webp'));
    assert.deepEqual(frame(level,1.2),['la-dau.webp']);
  }
});
