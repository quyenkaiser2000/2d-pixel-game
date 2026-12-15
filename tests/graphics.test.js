import assert from 'node:assert/strict';
import test from 'node:test';
import {chooseProfile, createPaintGate, limits, migrateLegacy, profiles, profileName, renderSize, sanitizeGraphics} from '../src/engine/graphics.js';

test('Default graphics keep original quality. Invalid or stale preferences are ignored',()=>{
  assert.deepEqual(sanitizeGraphics(null), profiles.high);
  assert.deepEqual(sanitizeGraphics({fps:99,scale:-7,mist:'false',particles:200,skills:'bad',resolution:false}), profiles.high);
  for(const [name,value] of Object.entries(profiles)){
    assert.deepEqual(sanitizeGraphics(value),value);
    assert.equal(profileName({...value,meter:true}),name);
  }
  assert.equal(profileName({...profiles.balanced,shadows:false}),'custom');
});

test('Presets use full detail resolution and leave the player’s FPS choice and meter alone',()=>{
  for(const [name,preset] of Object.entries(profiles)){
    assert.equal(preset.fps,-1);
    assert.equal(preset.scale,100);
    assert.equal(preset.resolution,'fixed');
    for(const fps of limits){
      const changed=chooseProfile(name,{...profiles.performance,fps,meter:true,scale:60});
      assert.deepEqual(changed,{...preset,fps,meter:true});
      assert.equal(profileName(changed),name);
    }
  }
});

test('Old preset caps and compounded resolution are removed while preserving custom effects',()=>{
  for(const [id,scale,fps] of [['performance',75,30],['balanced',90,60]]){
    const old={...profiles[id],scale,fps,resolution:'dynamic',meter:true,water:true};
    assert.deepEqual(migrateLegacy(old),{...profiles[id],meter:true,water:true});
    assert.equal(migrateLegacy({...old,fps:45}).fps,45);
    assert.deepEqual(sanitizeGraphics(old),old); // v2 saves never undergo migration
  }
  const manual={...profiles.high,scale:85,fps:30};
  assert.deepEqual(migrateLegacy(manual),manual);
  assert.deepEqual(migrateLegacy({...profiles.high,resolution:'auto',fps:0}),profiles.high);
});

test('Only opt-in dynamic resolution reduces detail, with a floor even on slow frames',()=>{
  assert.deepEqual(renderSize(1920,1080,profiles.high,Infinity),{width:1920,height:1080,min:1920,max:1920});
  const small=renderSize(1080,1920,profiles.performance,Infinity);
  assert.equal(small.width,1080);
  assert.equal(small.height,1920);
  assert.equal(renderSize(1920,1080,profiles.balanced,500).width,1920);
  assert.equal(renderSize(1920,1080,profiles.ultra,500).width,1920);
  const dynamic={...profiles.performance,resolution:'dynamic'};
  assert.equal(renderSize(1920,1080,dynamic,500).width,1728);
  assert.equal(renderSize(1920,1080,{...dynamic,scale:90},500).width,1632);
  assert.equal(renderSize(1920,1080,{...dynamic,scale:75},500).width,1440);
});

test('Fractional frame pacing respects the cap and display refresh',()=>{
  for(const hz of [60,90,120,144,165,240]){
    for(const fps of limits){
      const due=createPaintGate();
      let count=0;
      for(let i=0;i<10*hz;i++) if(due(i*1000/hz,fps)) count++;
      assert.equal(count,10*(fps<=0?hz:Math.min(hz,fps)),hz+' Hz, cap '+fps);
    }
  }
});
test('Changing caps, resuming and long stalls do not leave a queue of old frames',()=>{
  const due=createPaintGate();
  assert.ok(due(0,30));
  assert.equal(due(12,30),false);
  assert.ok(due(13,60));
  assert.ok(due(14,60,true));
  assert.ok(due(2000,60));
  assert.equal(due(2005,60),false);
});
