import {clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {jewel,mirrored,etch,scroll} from '../tong-mon/seal-stone-art.js';
import {carve,course,ink,line,bronze,schist,marble,plinth,jade,gold,pearl,prism,shape,star,tint} from './halls-stone.js';
import {iceGates,iceCrystal,projectY,bridgeInfo,bridgeOffset,bridgeStation} from './layout.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {graphics} from '../../engine/graphics.js';
import {loop,spur,halfGauge,railHeight} from './mine-track.js';
import {bays} from './ground-bridge.js';

export function seal(tone,r,ry) {
  return carve(2*r+24,ry+16,ry+16,g=>{
    ellipse(g,'#10325a66',0,0,r,ry);
    for(const [k,w,c] of [[1,6,ink],[1,2,tone],[.972,1,gold],[.83,3,ink],[.83,1,tone],[.72,1,tone],[.38,2,tone],[.23,1,gold]]) {
      arc(g,0,0,k*r,k*ry,0,TAU,c,w);
    }
    for(let i=0;i<72;i++){
      const angle=i*TAU/72;
      const at=(u,offset=0)=>[r*u*Math.cos(angle+offset),ry*u*Math.sin(angle+offset)];
      if(i%6===0) {
        const p=[at(.38),at(.54,-.108),at(.8),at(.54,.108)];
        shape(g,p,'#27517a9b');outline(g,p,tone,1.2);
        line(g,[at(.43),at(.57,-.036),at(.7)],pearl);
        jewel(g,...at(.91),r*.041,ry*.048,tone);
      }else{
        line(g,[at(.85),at(i%3===0?.956:.91)],i%3===0?tone:gold,1.4);
      }
    }
    g.save();g.scale(1,ry/r);star(g,0,0,r*.33,tone);g.restore();
  },r<=130?2:1);
}

function spire(g) {
  plinth(g,34);
  course(g,20,28,33,marble);
  course(g,17,33,37,bronze);
  course(g,15,37,95,schist);
  mirrored(g,()=>{
    etch(g,[[2,-38],[5,-40],[5,-79],[2,-84]]);
    etch(g,[[7,-43],[10,-47],[10,-73]]);
  });
  jewel(g,0,-60,6,14,jade);
  course(g,18,90,93,bronze);
  course(g,23,93,99,marble);
  course(g,21,99,104,schist);
  course(g,17,104,106,bronze);
  mirrored(g,()=>{
    const support=[[0,-100],[23,-115],[31,-140],[16,-123],[3,-117]];
    shape(g,support,schist[0]);etch(g,support);
    scroll(g,20,-114,.67);
    line(g,[[12,-113],[21,-117],[26,-130]],pearl,1);
  });
  jewel(g,0,-106,6,9,jade);
}
const obelisk=carve(114,177,24,spire);
// The frozen surface scatters light. Fade the inverted spire before the
// lake rim and keep its contact shadow directly under the stone plinth.
export const spireReflection=carve(172,48,148,g=>{
  g.save();
  g.translate(0,14);
  g.scale(1.2,-.74);
  obelisk(g,0,0);
  prism(g,0,-135,12,27,.2);
  g.restore();
  g.globalCompositeOperation='destination-in';
  g.fillStyle=tint(g,0,4,0,134,'#fff8','#fff4','#fff2','#fff0');
  g.fillRect(-86,-48,172,196);
  g.globalCompositeOperation='source-over';
  wash(g,0,113,32,19,'#76fbff2d');
  wash(g,12,9,70,32,'#051e38dc');
  arc(g,0,1,47,23,.15,2.66,'#9ce4fc77',1.3);
});
export function obeliskAt(g,t,tone,charge=1,scale=1) {
  g.save();g.scale(scale,scale);
  wash(g,4,4,56,22,'#041530dd');
  obelisk(g,0,0);
  const y=-135+Math.sin(t*1.83)*3;
  wash(g,0,y,47,57,tone+'6c');
  prism(g,0,y,12,27,t,tone!==jade);
  g.globalCompositeOperation='lighter';
  g.globalAlpha*=charge;
  wash(g,0,y,32,35,tone+'68');
  wash(g,0,-57,16,55,tone+'8d');
  g.restore();
}

const mineSigil=seal('#ffc2ff',119,60);
const colors={mine:'#daabff',bats:jade};
export function crystal(g,{time,reduced,progress}) {
  const t=reduced?0:time;
  const active=progress?.crystal;
  const color=active?jade:colors.mine;
  const y=-92+Math.sin(t*2)*6;
  wash(g,0,0,143,68,'#3a104d77');
  mineSigil(g,0,0);
  ellipse(g,'#121d3d87',4,0,36,17);
  wash(g,0,0,80,29,color+'ab');
  polygon(g,tint(g,0,y,0,0,color+'05',color+'b0'),[[-18,y],[18,y],[5,0],[-5,0]]);
  wash(g,0,y,93,103,color+'8a');
  const orbit=front=>{
    for(let i=0;i<4;i++){
      const a=t*.8+i*TAU/4;
      if((Math.sin(a)>0)!==front) continue;
      const x=56*Math.cos(a),v=y+Math.sin(a)*22+Math.sin(3*a+1)*4;
      arc(g,0,y,56,22,a-.82,a,color+'7a',1.2);
      prism(g,x,v,5,10,t,!active);
    }
  };
  orbit(false);prism(g,0,y,28,62,t*.77,!active);orbit(true);
  if(!reduced)for(let i=0;i<17;i++){
    const u=(t*.25+i*.511)%1;
    diamond(g,Math.sin(i+t)*61,-12-u*143,2*Math.sin(u*Math.PI),3*Math.sin(u*Math.PI),pearl);
  }
}

function lock(g,progress,t,stage) {
  const n=stage==='mine'?1:3;
  const count=stage==='mine'?+!!progress?.crystal:progress?.bats??0;
  for(let i=0;i<n;i++){
    const u=(i-(n-1)/2)*43;
    const y=-72+4*Math.sin(t+i);
    ellipse(g,ink,u,y,19,19);
    arc(g,u,y,18,18,0,TAU,gold,2);
    star(g,u,y,13,i<count?jade:pearl);
    jewel(g,u,y,4,6,i<count?jade:colors.mine);
    wash(g,u,y,24,26,i<count?'#50eeff9c':'#c076d663');
  }
}

// Project the north-south screen strip explicitly. Scaling a horizontal door
// by 90 degrees would turn its vertical pillars flat against the ground.
function veil(g,stage,env,age) {
  const {progress,reduced,time}=env;
  const t=reduced?0:time;
  const tone=colors[stage],vertical=stage==='bats';
  const gate=iceGates[stage];
  const base=projectY(gate.x,gate.y);
  function at(s,h){
    return vertical?[0,projectY(gate.x,gate.y+s)-base-h]:[s,-h];
  }
  const f=clamp(age/1.15,0,1);
  if(f<1){
    const rand=randomFrom(718);
    for(const side of [-1,1]) {
      const inner=f*214,outer=216;
      const A=at(inner*side,0),B=at(outer*side,0);
      line(g,[A,B],tone+'4a',6);line(g,[A,B],tone,2);
      for(let i=0;i<29;i++){
        const u=(i+.5)*7.3;
        const r=rand(),phase=r*9+t*1.6,lean=rand(),k=rand();
        if(u<inner)continue;
        const [x,y]=at(u*side,0);
        const h=(vertical?33:61)+Math.sin(phase)*4+r*43+31*Math.cos(i*.125);
        const w=vertical?16+k*8:6+10*k;
        const tip=[x+(lean-.5)*33,y-h];
        const edge=[x-w*.77,y-h*(.68+lean*.14)];
        const other=[x+w*.72,y-h*(.63+r*.15)];
        polygon(g,tint(g,x,y,x,y-h,'#142544f0',tone+'86','#ebfffec5'),[[x-w,y+1],edge,tip,other,[x+w,y+2]]);
        polygon(g,'#292e655c',[tip,[x,y-h*.56],[x-4,y+2],[x+w,y+2],other]);
        line(g,[edge,tip,other],tone+'a8');
        line(g,[[x-w*.6,y-3],edge,tip],pearl+'5e');
      }
    }
    if(!age)lock(g,progress,t,stage);
  }
  if(!reduced&&age>0&&age<1.65){
    const rand=randomFrom(370);
    for(let i=0;i<140;i++){
      const s=rand()*414-207,r=rand(),p=(age-Math.abs(s)/204*.85)/.75;
      if(p<=0||p>=1)continue;
      const [x,y]=at(s,5+68*r+155*p*(1.3-p));
      diamond(g,x+(r-.5)*128*p,y,3*(1-p),8*(1-p),i%3?tone:pearl);
    }
  }
}

export function makeGate(stage,prop) {
  const {x,y}=iceGates[stage];
  const horizontal=stage==='mine';
  const span=horizontal?221:projectY(x,y+220)-projectY(x,y);
  const opened=progress=>horizontal?!!progress?.crystal:progress?.bats>=3;
  let opening,blocked;
  const posts=[-1,1].map(s=>prop(x+(horizontal?s*220:0),y+(horizontal?0:s*220),114,177,(g,{time,reduced,progress})=>{
    obeliskAt(g,reduced?0:time+s,opened(progress)?jade:colors[stage]);
  }));
  const door=prop(x,y,horizontal?464:165,160+(!horizontal?2*span:0),(g,env)=>{
    const clear=opened(env.progress);
    if(clear&&blocked)opening=env.time;
    blocked=!clear;
    if(clear&&env.reduced){opening=undefined;return;}
    const age=clear?env.time-(opening??-Infinity):0;
    if(age<1.65)veil(g,stage,env,age);
  });
  return [door,...posts];
}

// The same bay count as the floor renderer. Each gem lights just ahead of
// the player's feet, then fades as the party moves on to the next slab.
const {ax,ay,bx,by}=bridgeInfo;
const deckLength=Math.hypot(bx-ax,by-ay);
const gems=Array.from({length:bays},(_,i)=>{
  const u=(i+.5)/bays;
  const x=ax+(bx-ax)*u,y=ay+(by-ay)*u;
  return {x,y:projectY(x,y),s:u*deckLength};
});
function illuminateBridge(g,hero,t) {
  if(!hero||hero.y<by-160||hero.y>ay+160||Math.abs(bridgeOffset(hero.x,hero.y))>168)return;
  const current=bridgeStation(hero.x,hero.y);
  g.save();
  g.globalCompositeOperation='lighter';
  for(const {x,y,s} of gems){
    const u=1-Math.abs(s-current-31)/190;
    if(u<=0)continue;
    g.globalAlpha=u*(.74+.12*Math.sin(t*3.6));
    wash(g,x,y,53,41,'#33b6ffbd');
    diamond(g,x,y,3,8,'#b8ffff');
    diamond(g,x,y,8,3,'#dfffff');
  }
  g.restore();
}

// Phase is measured along the track, not by sample index. Six pulses
// fit the full circuit; the siding picks up the same phase at the switch.
const period=loop.at(-1).d/6;
const reflection=smallSprite(40,12,12,g=>wash(g,0,0,17,9,'#7cdfff99'),{density:1});
const channels=[loop,spur].map(track=>track.filter((_,i)=>i%3===0||i===track.length-1).map(p=>({
  d:p.d,fade:track===spur?clamp((p.d-80)/96,0,1):1,
  edges:[p.at(-halfGauge,railHeight),p.at(halfGauge,railHeight)]
})));
export function createMineCharge() {
  let activated,armed;
  return (g,env)=>{
    const {hero,progress,reduced,bounds:b,time}=env;
    if(b.bottom>projectY(bx,by)-180&&b.top<projectY(ax,ay)+180)illuminateBridge(g,hero,reduced?0:time);
    if(armed&&progress?.crystal)activated=time;
    armed=!progress?.crystal;
    const centerY=projectY(iceCrystal.x,iceCrystal.y);
    if(armed||reduced||b.top>centerY+580||b.bottom<centerY-580)return;
    const age=time-activated;
    if(age>0&&age<1.58){
      const p=age/1.58;
      g.save();g.translate(iceCrystal.x,projectY(iceCrystal.x,iceCrystal.y));
      g.globalAlpha=.8*Math.sin(Math.PI*p);
      for(let i=0;i<3;i++){
        const r=24+p*(520-57*i);
        arc(g,0,0,r,r*.55,0,TAU,i===1?pearl:jade,i===1?1.2:2.5);
      }
      g.restore();
    }
    if(!graphics.light)return;
    g.save();g.globalCompositeOperation='lighter';
    for(const track of channels)for(let i=1;i<track.length;i++){
      const {d,edges,fade}=track[i];
      const [x,y]=edges[0];
      if(x+76<b.left||x-76>b.right||y+76<b.top||y-76>b.bottom)continue;
      const phase=(time*.42+d/period)%1;
      if(phase>.31)continue;
      const bright=Math.sin(Math.PI*phase/.31)**2;
      for(let j=0;j<2;j++){
        const p=edges[j];
        g.globalAlpha=bright*fade*.61;
        line(g,[track[i-1].edges[j],p],jade,1.7);
        reflection(g,...p);
      }
    }
    g.restore();
  };
}
