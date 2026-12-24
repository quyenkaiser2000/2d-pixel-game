import {graphics} from '../../engine/graphics.js';
import {clamp,polygon,randomFrom} from '../../engine/pixels.js';
import {TAU,outline,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {groundPalette} from './frost-bed.js';
import {paving} from './ice-paving.js';
import {bankField,beds,bridgeInfo,campFire,gardenBridges,gardenStreamAt,iceCrystal,
  iceGates,batGateX,mineRail,obstacles,projectY,rooms,scenery,shrineSite,spawn,temple,tentSites} from './layout.js';

const pitch=.64;
const smooth=x=>{const u=clamp(x,0,1);return u*u*(3-2*u);};

// Sample the actual paved route in ground space. The empty stretch between
// the two sills belongs to the suspended bridge, not the ice shelf.
function shelf(pools){
  scenery();
  // Group exclusions by cross-section once, not a full route and obstacle
  // scan for each new branch of the fracture.
  const rows=[];
  function exclude({x,y},w,h,round=false){
    const area={x,y,w,h,round};
    for(let i=(y-h)>>7;i<=(y+h)>>7;i++)(rows[i]??=[]).push(area);
  }
  exclude(temple,279,108);exclude({x:temple.x,y:temple.y+113},208,42);
  exclude({x:spawn[0],y:spawn[1]},133,82);exclude(shrineSite,193,124);
  exclude(iceCrystal,244,169);exclude(iceGates.mine,299,89);exclude(iceGates.bats,99,61);
  exclude(rooms.bats,133,85);exclude(rooms.camp,151,99);exclude(campFire,108,66);
  for(const p of tentSites)exclude(p,142,79);
  for(const p of beds)exclude(p,p.w/2+14,p.h/2+15);
  for(const p of gardenBridges)exclude(p,p.w/2+90,p.h/2+34);
  for(const p of pools)exclude(p,p.rx*1.2+9,p.ry*1.2+8);
  for(const p of obstacles)exclude(p,p.rx+10,p.ry+9);
  for(const p of paving)exclude({x:p.x,y:p.planY},114,114*pitch,true);
  for(const [x,y] of mineRail)exclude({x,y},70,55);
  return (x,y)=>{
    if(y<bridgeInfo.ay+132||bankField(x,y)<37||gardenStreamAt(x,y,91))return false;
    if(Math.abs(y-iceGates.bats.y)<iceGates.bats.dy+25&&Math.abs(x-batGateX(y))<47)return false;
    for(const p of rows[y>>7]??[]){
      const dx=p.x-x,dy=p.y-y;
      if(Math.abs(dx)<p.w&&Math.abs(dy)<p.h&&(!p.round||(dx/p.w)**2+(dy/p.h)**2<1))return false;
    }
    return true;
  };
}

// A fracture splits at a bend and inherits the distance already travelled
// from its parent, so a pulse reaches a fork before moving into either arm.
function fracture(x,y,angle,seed,canSplit){
  const rng=randomFrom(seed),py=projectY(x,y),segments=[];
  const root={x,y,py,d:0};
  function grow(a,heading,run,width,branch){
    const count=Math.ceil(run/11);
    let turn=heading;
    for(let j=0;j<count;j++){
      turn=turn*.59+heading*.41+(rng()-.5)*1.15;
      const len=(.61+rng()*.76)*run/count;
      const u=a.x+Math.cos(turn)*len,v=a.y+Math.sin(turn)*len*pitch;
      if(!canSplit(u,v))break;
      const b={x:u,y:v,py:projectY(u,v),d:a.d+len};
      const w=width*(1-j/count)**.72;
      segments.push({a,b,w});
      if(!branch&&j<count-1&&rng()<.42){
        const sign=rng()<.5?1:-1;
        grow(b,turn+sign*(.58+.79*rng()),15+35*rng(),w*.59,true);
      }
      a=b;
    }
  }
  grow(root,angle,66+44*rng(),2.6+rng(),false);
  grow(root,angle+Math.PI+(rng()-.5)*.93,42+33*rng(),2.15+rng(),false);
  if(segments.length<8)return;
  const {ore,herb,dusk}=groundPalette(y);
  const tint=ore>.5?'#c3a1ff':herb>.5?'#7effce':dusk>.45?'#889fff':'#5fe9ff';
  return {x,y,py,tint,segments,phase:rng()*TAU,speed:1.4+.46*rng()};
}

export function iceFissures(pools){
  const canSplit=shelf(pools),sites=[],rng=randomFrom(74615);
  function add(x,y,angle){
    if(!canSplit(x,y)||sites.some(p=>(x-p.x)**2+((y-p.y)/pitch)**2<207**2))return;
    const seam=fracture(x,y,angle,Math.floor(x*617+y*3157),canSplit);
    if(seam)sites.push(seam);
  }
  // Two different fractures just beyond the last steps, then scattered
  // shelf pockets alongside the road. Leave the causeway itself intact.
  add(spawn[0]-173,spawn[1]+54,2.59);
  add(spawn[0]+157,spawn[1]+20,1.09);
  for(let i=2;i<paving.length-1;i+=3+Math.floor(6*rng())){
    const {x,planY:y}=paving[i],next=paving[i+1];
    const t=Math.atan2((next.planY-y)/pitch,next.x-x);
    const side=rng()>.5?1:-1;
    for(const s of [side,-side]){
      const radius=(144+72*rng())*s;
      const n=sites.length;
      add(x-radius*Math.sin(t),y+pitch*radius*Math.cos(t),t+(rng()-.5)*1.46);
      if(sites.length>n)break;
    }
  }
  // Off the main path, some outcroppings show the vein feeding the crystal.
  for(const p of scenery()){
    if((p.sprite!=='ore'&&p.sprite!=='crystals')||rng()>.49)continue;
    const a=rng()*TAU;
    add(p.x+Math.cos(a)*86,p.y+Math.sin(a)*pitch*86,a);
  }
  return sites;
}

function carving({x,py,tint,segments}){
  const w=Math.ceil(Math.max(...segments.map(s=>Math.abs(s.b.x-x))))+9;
  const h=Math.ceil(Math.max(...segments.map(s=>Math.abs(s.b.py-py))))+9;
  return smallSprite(2*w,h,h,g=>{
    const rng=randomFrom(Math.round(x*11+py*23));
    g.lineCap='round';
    for(const {a,b,w} of segments){
      const u=a.x-x,v=a.py-py,k=b.x-x,l=b.py-py;
      outline(g,[[u,v+1],[k,l+1]],'#d1faff73',w+1,false);
      outline(g,[[u,v],[k,l]],'#0b213eaf',w+.7,false);
      outline(g,[[u,v],[k,l]],tint+'69',w*.52,false);
      // Strata chip away unevenly on the shadow side, with a broken
      // bevel catching the reflected light on the near side.
      if(w<1.6)continue;
      const len=Math.hypot(k-u,l-v);
      const nx=(v-l)/len,ny=(k-u)/len;
      const d=(ny>0?1:-1)*(.9+rng()*1.32)*w;
      const chip=[u*.63+k*.37+nx*d,v*.63+l*.37+ny*d*.64];
      polygon(g,tint+'54',[[u,v],[k,l],chip]);
      outline(g,[[u,v],chip],'#cbfbff6b',.72,false);
      if(rng()<.45)polygon(g,'#1947765c',[[u,v],[k,l],[k-nx*d*.87,l-ny*d*.65]]);
    }
  },{density:1.5,smooth:false});
}

const halos=new Map();
function bloom(color){
  if(!halos.has(color))halos.set(color,smallSprite(64,20,20,g=>{
    wash(g,0,0,32,20,color+'91');
    wash(g,0,0,17,10,color+'b1');
  },{density:1}));
  return halos.get(color);
}

function glow(g,seam,t,reduced){
  const {segments,tint,light,phase,speed,level}=seam;
  g.save();g.lineCap='round';
  const wave=t*speed+phase;
  // Soft light under the ice, then the much narrower clear upper edge.
  for(const {a,b,w} of segments){
    const crest=reduced?0:(.5+.5*Math.cos(wave-(a.d+b.d)*.028))**5;
    const energy=level*(.43+.57*crest);
    const u=(a.x+b.x)*.5,v=(a.py+b.py)*.5;
    g.globalAlpha=energy*w*.17;
    light(g,u,v);
    g.beginPath();g.moveTo(a.x,a.py);g.lineTo(b.x,b.py);
    g.globalAlpha=energy;g.strokeStyle=tint;g.lineWidth=w*.9;g.stroke();
    g.globalAlpha=energy*(.29+.71*crest);g.strokeStyle='#ecffff';g.lineWidth=w*.44;g.stroke();
    if(crest>.72&&w>1.6&&graphics.particles>0){
      // Specks of clear ice refract the travelling crest for an instant.
      g.globalAlpha=level*((crest-.72)/.28)**2;
      g.fillStyle='#efffff';g.fillRect(u-1,v-.7,2,1.4);
      if(w>2.4){g.fillRect(u-3,v-.35,6,.7);g.fillRect(u-.36,v-1.9,.72,3.8);}
    }
  }
  g.restore();
}

export function fissureLevel({x,y,level},{hero,dt,reduced}){
  if(!graphics.light)return 0;
  const distance=Math.hypot(hero.x-x,(hero.y-y)/pitch,hero.jumpHeight||hero.flightLift||0);
  const target=smooth((342-distance)/249);
  if(reduced)return target;
  const rate=target>level?6:2.35;
  return level+(target-level)*-Math.expm1(-rate*dt);
}

export function createIceFissures(pools){
  const sites=iceFissures(pools);
  for(const seam of sites){
    seam.paint=carving(seam);
    seam.light=bloom(seam.tint);
    seam.level=0;
  }
  return function drawFissures(g,env){
    const {bounds:b,time,reduced}=env;
    for(const seam of sites){
      const {x,y,py}=seam;
      if(x<b.left-200||x>b.right+200||py<b.top-163||py>b.bottom+163){
        seam.level=0;
        continue;
      }
      seam.paint(g,x,py);
      seam.level=fissureLevel(seam,env);
      if(seam.level>.008)glow(g,seam,time,reduced);
    }
  };
}
