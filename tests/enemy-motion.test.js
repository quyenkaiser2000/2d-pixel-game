import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {enemyStrips} from '../src/characters/enemy-strips.js';
import {enemyPose,enemyRect,huntArtKey,huntPose} from '../src/characters/enemy-motion.js';
import {huntSpecies} from '../src/maps/regional-hunts.js';
import {beastKinds} from '../src/story/beast-battle.js';
import {roster} from '../src/maps/tran-uyen/enemies.js';

function dimensions(key){
  const data=readFileSync(new URL('../assets/enemies/'+key+'.webp',import.meta.url));
  assert.equal(data.toString('ascii',12,16),'VP8L',key);
  const header=data.readUInt32LE(21);
  return {naturalWidth:1+(header&16383),naturalHeight:1+((header>>>14)&16383)};
}

test('Each motion strip has separate movement, reaction, defeat and cast frames inside its file',()=>{
  for(const [key,skills] of Object.entries(enemyStrips)){
    const image=dimensions(key);
    const pose=(options,t=0)=>enemyPose(key,t,options);
    const idle=pose({}), walk=pose({moving:true});
    assert.notEqual(idle,walk,key);
    assert.notEqual(pose({moving:true},110),walk,key);
    assert.notEqual(pose({hit:30}),idle,key);
    assert.notEqual(pose({fallen:200}),pose({fallen:80}),key);
    assert.equal(pose({moving:true,reduced:true},200),idle,key);
    const frames=[0,1,2,3,4,5,idle,idle+1,idle+2,idle+3,idle+4,idle+5];
    const releases=new Set();
    for(const skill of skills.keys()){
      const wind=pose({skill,windup:.5}), impact=pose({skill,release:0});
      assert.notEqual(wind,impact,key);
      releases.add(impact);
      frames.push(wind,pose({skill,windup:.98}),impact,pose({skill,release:200}));
    }
    assert.equal(releases.size,skills.length,key);
    for(const i of frames){
      const [x,y,w,h]=enemyRect(image,i,100);
      assert.ok(x>=0&&y>=0&&x+w<=image.naturalWidth&&y+h<=image.naturalHeight,key+' '+i);
    }
  }
  const wing=dimensions('loi-long');
  assert.equal(wing.naturalWidth*3,wing.naturalHeight*4);
});

test('Hunt, encounter and event move lists are covered, including short overworld packets',()=>{
  const legacy=new Set(['han-nha-thu','tuyet-dinh-trung','suong-bi-tru','hau-tho-thach-quan',
    'dong-bang-mach-normal-0','dong-bang-mach-normal-2','dong-bang-mach-normal-3',
    'van-moc-boss-0','ma-vien','loi-long']);
  for(const m of huntSpecies.values()){
    const key=huntArtKey(m);
    if(legacy.has(key)) continue;
    assert.ok(enemyStrips[key]?.length>=m.attacks.length,m.name);
    m.attacks.forEach((move,index)=>{
      const hunt={hp:1,phase:'windup',attack:{index,remaining:move.windup/2}};
      assert.equal(huntPose(key,hunt,0,false,-1,move),enemyPose(key,0,{skill:index,windup:.5}),key);
      hunt.phase='recovery';
      hunt.attack.remaining=move.recovery;
      assert.equal(huntPose(key,hunt,0,false,-1,move),enemyPose(key,0,{skill:index,release:0}),key);
    });
  }
  for(const [key,m] of Object.entries(beastKinds))assert.ok(enemyStrips[key].length>=m.moves.length,key);
  for(const key of Object.keys(roster)){
    assert.equal(enemyStrips[key].length,2,key);
    const image=dimensions(key);
    assert.equal(image.naturalHeight*6,image.naturalWidth*7,key);
  }
});
