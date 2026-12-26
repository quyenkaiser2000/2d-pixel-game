import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {enemyStrips} from '../src/characters/enemy-strips.js';
import {enemyClips,enemyPose,enemyRect,huntArtKey,huntPose} from '../src/characters/enemy-motion.js';
import {huntSpecies} from '../src/maps/regional-hunts.js';
import {beastKinds} from '../src/story/beast-battle.js';
import {roster} from '../src/maps/tran-uyen/enemies.js';

function dimensions(key){
  const data=readFileSync(new URL('../assets/enemies/'+key+'.webp',import.meta.url));
  assert.equal(data.toString('ascii',12,16),'VP8L',key);
  const header=data.readUInt32LE(21);
  return {naturalWidth:1+(header&16383),naturalHeight:1+((header>>>14)&16383)};
}

test('Each sheet contains complete clips in bounds at every angle',()=>{
  for(const [key,skills] of Object.entries(enemyStrips)){
    const image=dimensions(key), clips=enemyClips[key];
    const cell=image.naturalWidth/6;
    assert.ok(Number.isInteger(cell),key);
    assert.equal(image.naturalHeight,cell*Math.ceil(clips.count/6),key);
    const {idle,walk,basic,fall,attacks,angles}=clips;
    const counts=[idle.length,walk.length,basic.length,fall.length];
    assert.ok(['4,6,6,4','4,8,6,6','6,8,8,6'].includes(counts.join()),key);
    if(roster[key])assert.equal(angles.length,4,key);
    const used=new Set();
    for(const seq of [idle,walk,fall,...attacks]){
      for(const frame of seq){
        assert.ok(!used.has(frame),key);
        used.add(frame);
      }
    }
    for(const [index,view] of [clips,...angles].entries()){
      const direction=index-1;
      const pose=(options,t=0)=>enemyPose(key,t,{direction,...options});
      const {walk, idle}=view;
      assert.equal(walk.length,clips.walk.length,key);
      assert.equal(idle.length,clips.idle.length,key);
      assert.equal(pose({moving:true,reduced:true},200),idle[0],key);
      assert.equal(pose({hit:30}),fall[0],key);
      assert.deepEqual(idle.map((_,i)=>pose({},i*210)),idle,key);
      assert.deepEqual(walk.map((_,i)=>pose({moving:true},i*92)),walk,key);
      assert.equal(pose({moving:true},walk.length*92),walk[0],key);
      assert.deepEqual(fall.map((_,i)=>pose({fallen:i*55})),fall,key);
      assert.equal(pose({fallen:1000}),fall.at(-1),key);
      const impacts=new Set();
      for(const skill of skills.keys()){
        const sequence=view.attacks[skills[skill]];
        const frames=new Set();
        for(let t=0;t<180;t+=5){
          frames.add(pose({skill,windup:t/180}));
        }
        for(let t=0;t<180;t+=5){
          frames.add(pose({skill,release:t,recovery:180}));
        }
        assert.deepEqual([...frames],sequence,key);
        assert.equal(sequence.length,skills[skill]?walk.length:basic.length,key);
        impacts.add(pose({skill,release:0}));
      }
      assert.equal(impacts.size,skills.length,key);
      for(const sequence of [walk,idle,...view.attacks,fall]){
        assert.equal(new Set(sequence).size,sequence.length,key);
        for(const frame of sequence){
          const [x,y,w,h]=enemyRect(image,frame,100);
          assert.ok(x>=0&&y>=0&&x+w<=image.naturalWidth&&y+h<=image.naturalHeight,key+' '+frame);
        }
      }
    }
  }
});

test('Hunt, encounter and event move lists are covered, including short overworld packets',()=>{
  const legacy=new Set(['han-nha-thu','tuyet-dinh-trung','suong-bi-tru','hau-tho-thach-quan',
    'dong-bang-mach-normal-0','dong-bang-mach-normal-2','dong-bang-mach-normal-3',
    'van-moc-boss-0','ma-vien']);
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
  }
});
