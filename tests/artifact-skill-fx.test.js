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
  const gradient={addColorStop(){}};
  for(const name of ['beginPath','moveTo','lineTo','bezierCurveTo','quadraticCurveTo','closePath',
    'scale','rotate','translate','fill','stroke','fillRect','strokeRect','ellipse','arc',
    'createLinearGradient','createRadialGradient']) {
    ctx[name]=(...args)=>{
      assert.ok(args.every((v,i)=>Number.isFinite(v) || (name==='arc' && i===5 && typeof v==='boolean')),name);
      assert.ok(ctx.globalAlpha>=0 && ctx.globalAlpha<=.8);
      ops.push([name,...args]);
      return gradient;
    };
  }
  drawArtifactSkill(ctx,event,reduced);
  assert.equal(stack.length,0);
  assert.equal(ctx.globalAlpha,.8);
  return ops;
}

const cast={x:10,y:30,tx:120,ty:75,level:maxArtifactLevel,age:.68};
test('Drawn artifact effects project to the owner or target, with stable reduced-motion poses',()=>{
  // Các món vẽ bằng hình có bài kiểm tra riêng.
  for(const {id} of artifacts.filter(({id})=>!['huyen-chung','loi-an','nhat-nguyet'].includes(id))) {
    const event={...cast,id};
    const self=id==='thanh-lien';
    const first=render(event);
    assert.deepEqual(first[0],['translate',...(self?[10,30]:[120,75])]);
    assert.deepEqual(first,render(event));
    assert.notDeepEqual(first,render({...event,level:1}));
    assert.notDeepEqual(first,render({...event,age:.96}));
    assert.deepEqual(render(event,true),render({...event,age:.96},true));
    for(const age of [0,.01,.28,.47,1.599]) render({...event,age,tx:cast.x,ty:cast.y});
  }
});

test('Unknown, off-timeline and invalid artifact effects do not touch the canvas',()=>{
  for(const patch of [{id:'unknown'},{age:1.6},{age:-.1},{age:NaN},{tx:Infinity}]) {
    assert.deepEqual(render({...cast,id:artifacts[0].id,...patch}),[]);
  }
});

test('Nhật Nguyệt Luân và Tử Lôi Ấn: trận đồ nằm dưới chân, phần còn lại ở trên, đúng chỗ mục tiêu',t=>{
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
    assert.ok(moves.every(([x,y])=>x===cast.tx && y===cast.ty));
    return [...seen].sort();
  };
  assert.deepEqual(sheets('nhat-nguyet','ground'),['nn-dat']);
  assert.deepEqual(sheets('nhat-nguyet','air'),['nn-cot','nn-nguyet','nn-nhat','nn-thuc']);
  assert.deepEqual(sheets('loi-an','ground'),['la-dau']);
  assert.deepEqual(sheets('loi-an','air'),['la-an','la-no','la-set']);
  assert.equal(sheets('loi-an').length,4);
  assert.deepEqual(sheets('xich-ho-lo','ground'),[]);
});
