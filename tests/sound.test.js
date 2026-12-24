import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile,stat} from 'node:fs/promises';
import {readAudioSettings} from '../src/engine/audio.js';
import {chooseTrack,mapTracks} from '../src/engine/music.js';
import {cues,playCombatCue} from '../src/effects/combat-sound.js';
import {soundBank} from '../src/effects/sound-bank.js';
import {createWorldSound} from '../src/effects/world-sound.js';
import {maps} from '../src/maps/index.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {artifacts} from '../src/characters/artifact-catalog.js';

test('Mỗi bản đồ có nhạc riêng, mỗi tiếng khai báo đều có mẫu',async()=>{
  assert.deepEqual([...maps.keys()].filter(id=>!mapTracks.includes(id==='tran-uyen-thu-trieu' ? 'tran-uyen' : id)),[]);
  for (const track of [...mapTracks,'chien-boss','giao-dau','thap']) assert.ok((await stat(new URL(`../assets/audio/nhac/${track}.mp3`,import.meta.url))).size>300_000,track);
  const samples={...soundBank.chieu,...soundBank.quai};
  for (const [name,cue] of Object.entries(cues)) for (const sample of cue.samples) assert.ok(samples[sample],name+' thiếu '+sample);
  for (const {id} of artifacts) assert.ok(cues['bao-'+id],id);
});

test('Mọi chiêu chủ động đều có tiếng',()=>{
  const silent=getSkillCatalog('kiem-tu').filter(skill=>skill.kind==='active' && skill.path!=='can-co' && skill.action!=='basic-attack')
    .filter(skill=>!cues[skill.id] && !cues[skill.action] && skill.action!=='sword-guard' && skill.action!=='pha-phong');
  assert.deepEqual(silent.map(skill=>skill.name),[]);
});

test('Nhạc theo cảnh: Tháp, boss, giao đấu rồi về bản đồ',()=>{
  const scene={map:'sa-mac'};
  assert.equal(chooseTrack(scene,1000),'sa-mac');
  assert.equal(chooseTrack({...scene,duelUntil:2000},1000),'giao-dau');
  assert.equal(chooseTrack({...scene,duelUntil:2000,bossUntil:2000},1000),'chien-boss');
  assert.equal(chooseTrack({...scene,bossUntil:2000,tower:true},1000),'thap');
  assert.equal(chooseTrack({...scene,duelUntil:900},1000),'sa-mac');
  assert.equal(chooseTrack({map:'tran-uyen-thu-trieu',duelUntil:2000},1000),'tran-uyen');
  assert.equal(chooseTrack({},1000),undefined);
});

test('Cài đặt hỏng hoặc lạ thì về mức mặc định, không có âm thanh thì game vẫn chạy',()=>{
  assert.deepEqual(readAudioSettings({muted:'x',music:9,effects:-1,master:'to'}),{muted:false,master:.8,music:1,effects:0});
  assert.equal(readAudioSettings(null).muted,false);
  assert.equal(playCombatCue('sword-hit'),false);
  assert.equal(playCombatCue('khong-co'),false);
});

test('Nghe trận: quái mất máu, vận đòn, chết; boss gầm và đổi nhạc; mình trúng đòn',()=>{
  const played=[], calls={boss:0}; let clock=0, heard=false;
  const sound=createWorldSound({play:name=>{ played.push(name); },heard:()=>heard,music:{boss(){ calls.boss++; }},now:()=>clock});
  const hero={x:0,y:0,hp:1000,player:{stats:{maxHp:1000}}};
  const see=(hunts,{hp=hero.hp,...more}={})=>{ played.length=0; clock+=66; hero.hp=hp; sound.observe({map:'van-moc',hero,hunts,...more}); return [...played]; };
  const mob={id:'a',species:'vu-lan-ngu',x:30,y:0,hp:100,maxHp:100,phase:'chase'};
  assert.deepEqual(see([mob]),[]);
  assert.deepEqual(see([{...mob,hp:95}]),['sword-hit']);
  assert.deepEqual(see([{...mob,hp:60}]),['sword-heavy']);
  heard=true;
  assert.deepEqual(see([{...mob,hp:50}]),[]);
  heard=false;
  assert.deepEqual(see([{...mob,hp:50,phase:'windup',attack:{index:0}}]),['mob-growl']);
  assert.deepEqual(see([{...mob,hp:50,phase:'recovery',attack:{index:0}}]),['mob-strike']);
  assert.deepEqual(see([{...mob,hp:0}]),['mob-die']);
  assert.deepEqual(see([{...mob,hp:0,x:9000}]),[]);
  const boss={id:'b',species:'van-moc-boss-0',x:100,y:0,hp:16000,maxHp:16000,phase:'chase'};
  see([boss]);
  assert.ok(calls.boss>0);
  clock+=9000;
  assert.deepEqual(see([{...boss,phase:'windup',attack:{index:0}}]),['boss-charge','roar-tree']);
  assert.deepEqual(see([{...boss,phase:'recovery',attack:{index:0}}]),['boss-slam','boss-poison']);
  assert.deepEqual(see([{...boss,hp:0}]),['boss-die']);
  assert.deepEqual(see([],{hp:995}),[]);
  assert.deepEqual(see([],{hp:900}),['hurt']);
  calls.boss=0;
  see([],{map:'dong-bang-mach',worldBoss:{x:50,y:0,hp:10,maxHp:10,phase:'chase'}});
  assert.equal(calls.boss,1);
});

test('Bấm nút, mở bảng và đi lại không phát tiếng',()=>{
  for (const name of ['tap','open','close','step','step-snow']) assert.equal(cues[name],undefined,name);
});

test('Tổng dung lượng âm thanh tải lúc vào game dưới 3 MB',async()=>{
  const size=async path=>(await stat(new URL('../assets/audio/'+path,import.meta.url))).size;
  assert.ok(await size('chieu.mp3')+await size('nhac/tong-mon.mp3')<3_100_000);
  assert.match(await readFile(new URL('../assets/audio/NGUON.md',import.meta.url),'utf8'),/CC0[\s\S]*MIT/);
});
