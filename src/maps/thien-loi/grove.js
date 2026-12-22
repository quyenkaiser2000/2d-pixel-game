import {graphics} from '../../engine/graphics.js';
import {clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {dab,wood} from '../tong-mon/grove-tree-art.js';
import {outline,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {fieldNode} from '../tong-mon/terrain-field.js';
import {buildSnag} from './snags.js';
import {discharge} from './discharge.js';
import {drawQuartz} from './grove-quartz.js';

const {cos,sin,PI}=Math;
const bark=['#0f1326','#202239','#373044','#573f50','#976c65','#dab28b'];
const pine=['#0a1428','#0e2334','#123243','#15434e','#1e5960','#367678','#539491','#89c3b1','#c2efda'];
const lilac=['#231935','#382544','#533561','#734780','#915fa1','#b681c8','#dcaee7','#edd7ff','#fff7fc'];
const silver=['#232343','#333460','#474776','#625f98','#867fb7','#969cde','#bfc7ee','#dae8ff','#f4ffff'];
const stroke=(g,p,c,w)=>outline(g,p,c,w,false);

// Local height is positive above the root collar. Branches emerge from the
// indexed trunk joint, reach out to an elbow, then fork towards the light.
const forms=[
  {stem:[[0,0,16],[7,18,12],[3,37,10],[-15,52,9],[-14,69,8],[5,82,7],[22,89,6],[21,107,5],[8,119,4],[16,132,3],[41,145,1]],
    rear:[[2,25,47,51,54,22],[4,-39,82,-50,101,19],[6,48,98,61,112,19],[8,-12,128,-36,136,22]],
    front:[[3,-43,54,-60,68,25],[4,3,64,40,75,26],[5,-9,95,-36,91,26],[7,0,104,-19,114,25],[8,29,126,50,133,22]]},
  {stem:[[0,0,17],[-8,19,13],[-9,36,12],[9,48,9],[26,59,8],[21,76,7.6],[5,90,6],[-1,104,5],[12,121,4],[32,131,2],[43,145,.5]],
    rear:[[2,-30,42,-42,61,22],[4,45,58,61,69,21],[6,30,106,58,109,23],[8,-12,135,-32,142,19]],
    front:[[3,27,42,56,52,23],[3,-21,64,-52,83,24],[5,39,82,53,92,27],[6,-23,96,-50,112,25],[8,24,115,39,126,26]]},
  {stem:[[0,0,18],[-12,17,14],[-17,36,11],[-5,50,10],[13,56,9],[18,71,8],[13,86,7],[22,99,6],[41,109,4],[47,126,2],[36,143,.6]],
    rear:[[2,-40,43,-64,63,20],[4,42,58,52,76,22],[6,-7,93,-28,100,24],[8,23,121,1,126,23]],
    front:[[3,-23,67,-49,75,24],[5,37,74,63,89,26],[6,-6,80,-21,88,21],[7,6,110,-25,117,25],[8,55,109,66,119,17]]}
];

// Needles gather in flat fans on the windward edge. Flowering trees keep a
// deeper shaded skirt with short clusters of five-pointed, lit leaves.
function canopy(colors,seed,rear){
  const needles=colors===pine;
  return smallSprite(86,40,40,g=>{
    const rand=randomFrom(seed*37219+438);
    const tilt=(rand()-.5)*.26;
    for(let i=0;i<14;i++){
      const tier=Math.floor(i/5),u=i%5*.5-1;
      const x=u*(24-tier*4)+6*rand()-2;
      const y=tilt*x+(tier*.6-.65-u*u*.41+rand()*.38)*(needles?8:14);
      const w=7+4*rand(),h=(.78+rand()*.52)*(needles?4:8);
      const tone=1+tier+(rear?0:1)+(u<0&&rand()>.4?1:0);
      ellipse(g,colors[0],x,y-1,w+1,h+.8);
      ellipse(g,colors[tone-1],x,y,w,h);
      ellipse(g,colors[tone],x-1,y+1,w*.88,h*.87);
      for(let j=0;j<23;j++){
        const r=Math.sqrt(j/22),dx=cos(j*2.4)*r,dy=sin(j*2.4)*r;
        const a=x+dx*w,b=y+dy*h,s=dx+u*.21<0?-1:1;
        const key=clamp(tone+Math.floor(dy*1.7-dx*.66+rand()*2.34),1,7);
        const length=1.5+2.9*rand();
        dab(g,a-1.5,b-1,length+1,1.6,colors[key-1]);
        dab(g,a-1,b,length,1.5,colors[key]);
        dab(g,a-.5,b+1,length*.53,.9,colors[key+1]);
        if(needles){
          const y1=b+1+dy*2;
          polygon(g,colors[key],[[a,b-1],[a+s*length*1.6,y1],[a+s,b+1]]);
          if(j%2===0)stroke(g,[[a,b],[a+s*length,y1+1.4]],colors[key+1],.8);
        }else if(j%3===0){
          polygon(g,colors[key],[[a,b-2],[a+2*s,b],[a+4*s,b+3],[a+1.5*s,b+2],[a,b+4],[a-s,b+1],[a-3.5*s,b+1],[a-s,b-.2]]);
          dab(g,a-.5,b+1,1,2,colors[key+1]);
        }
      }
    }
  },{density:2});
}

const sprays=new Map([pine,lilac,silver].map(c=>[c,Array.from({length:10},(_,i)=>canopy(c,i,i<5))]));
const models=new Map();

function buildTree(form,seed,side,colors){
  const rand=randomFrom(seed*509+223);
  const reach=colors===pine?1:.9,rise=colors===pine?.94:1.06;
  const point=(x,y)=>[(x*reach+rand()*6-3)*side,rise*y+rand()*6-3];
  const stem=form.stem.map(([x,y,r])=>y?[...point(x,y),r]:[0,0,r]);
  const limbs=[],pads=[];
  const tuft=(x,y,r,rear)=>{
    pads.push({x,y,r,rear,draw:sprays.get(colors)[Math.floor(rand()*5)+(rear?0:5)],phase:rand()*PI*2});
  };
  for(const rear of [true,false]){
    for(const [i,ex,ey,tx,ty,r] of rear?form.rear:form.front){
      const [x,y,width]=stem[i],[px,py]=stem[i-1];
      const [u,v]=point(ex,ey),[a,b]=point(tx,ty);
      const dir=Math.sign(a-x),d=width*(rear?.67:.8),lift=colors===pine?-6:2;
      const bend=[u+(a-u)*.68,v+(b-v)*.44+lift,d*.37];
      const limb=[[px*.44+x*.56,py*.44+y*.56,.45],[x+dir*d*.4,y,d],
        [x+(u-x)*.5,y+(v-y)*.28+lift*.6,d*.81],[u,v,d*.56],bend,[a,b,.7]];
      const end=[u+dir*(rand()*12-6),v+9+rand()*10,.25];
      const spur=[a+dir*(4+rand()*6),b+rand()*13-8,.28];
      const fork=[[u,v,d*.49],[u-dir*2,v+6,d*.28],end];
      const twig=[bend,[a-dir*3,b-3,1],spur];
      limbs.push({rear,limb,fork,twig,dir});
      tuft(a,b,r,rear);tuft(end[0],end[1],r*.62,rear);
    }
  }
  const [x,y]=stem.at(-1);
  tuft(x,y,28,false);tuft(x-side*21,y-2,20,false);
  function branches(g,rear){
    for(const limb of limbs)if(limb.rear===rear){
      for(const path of [limb.limb,limb.fork,limb.twig])wood(g,path,rear,bark);
      const [x,y]=limb.limb[2],s=limb.dir;
      stroke(g,[[x,y],[x+s*5,y+5],[x+s*3,y+9],[x+s*7,y+16]],bark[1],1.4);
      stroke(g,[[x+s*5,y+5],[x+s*11,y+6],[x+s*15,y+10]],bark[0],.85);
    }
  }
  const rear=smallSprite(210,12,202,g=>branches(g,true),{density:2});
  const body=smallSprite(210,24,202,g=>{
    wood(g,stem,false,bark);
    branches(g,false);
    // Splintered roots grip the shelf. Each starts inside the lower trunk.
    for(const [u,v,w] of [[39,1,6],[-41,-2,6],[22,-8,7],[-23,-10,8],[6,-13,6]]){
      wood(g,[[stem[1][0]*.86,16,.4],[u*.17+stem[1][0]*.36,8,w],[u*.43,v*.26+4,w*.64],
        [u*.63,v*.73,w*.43],[u*.87,v+2,w*.2],[u,v,.2]],false,bark);
    }
    const grain=randomFrom(seed*1319+381);
    for(let i=0;i<75;i++){
      const x=grain()*90-45,y=grain()*15-11;
      if(Math.abs(x)<18&&y>0)continue;
      dab(g,x,y,1+grain()*3,1+grain(),i%4?'#141d31':colors[3]);
      if(i%5===0)dab(g,x-1,y+1,2,1,colors[5]);
    }
  },{density:2});
  const shadow=smallSprite(216,33,79,g=>{
    wash(g,3,0,61,19,'#090e21ed');
    ellipse(g,'#0f112099',0,0,36,7);
    for(const {x,y,r} of pads)ellipse(g,'#11162c38',x*.75+y*.21,y*.27,r*.84,r*.31);
  },{density:1});
  return {body,rear,pads,shadow};
}

function leaves(g,pads,rear,time,wind){
  for(const p of pads)if(p.rear===rear){
    const phase=time*1.86+p.y*.024-p.x*.018;
    const sway=wind*(sin(phase)+.37*sin(phase*1.62+p.phase));
    g.save();g.translate(p.x+sway*p.y*.013,p.y+sway*.52);
    g.rotate(.047*sway);g.scale(p.r/32,p.r/32);
    p.draw(g,0,0);g.restore();
  }
}

function tree(g,p,t,reduced,seed){
  const dead=p.kind==='dead';
  const form=dead?Math.floor(fieldNode(p.x,p.planY,101)*5):seed%forms.length;
  const silverLeaves=p.kind==='maple'&&seed%5<2;
  const colors=p.kind==='maple'?(silverLeaves?silver:lilac):pine;
  const key=p.kind+form+(p.flip?'L':'R')+(silverLeaves?'S':'');
  if(!models.has(key)){
    const side=p.flip?-1:1;
    models.set(key,dead?buildSnag(form,side):buildTree(forms[form],form,side,colors));
  }
  const {shadow,rear,body,pads,branches}=models.get(key);
  const time=t-p.x*.004+(p.planY??p.y)*.001;
  const wind=reduced||!graphics.foliage?0:.81+.32*sin(time*.78)+.16*cos(time*1.37);
  if(graphics.shadows){
    g.save();g.transform(1,-(p.plane?.dx??0),0,p.plane?.dy??1,0,0);
    shadow(g,0,0);g.restore();
  }
  if(dead){
    body(g,0,0);
    discharge(g,p.charge,branches,t,reduced);
    return;
  }
  rear(g,0,0);leaves(g,pads,true,time,wind);
  body(g,0,0);leaves(g,pads,false,time,wind);
  const alpha=g.globalAlpha;
  if(p.kind==='maple'&&wind){
    for(let i=0;i<4*graphics.particles/100;i++){
      const pad=pads[(seed+7*i)%pads.length];
      const cycle=t*(.16+.025*sin(i+seed))+seed*.127+i*.37;
      const age=cycle-Math.floor(cycle),spin=pad.phase+age*11;
      g.globalAlpha=alpha*Math.min(1,sin(age*PI)*4);
      const u=pad.x+32*age+sin(spin)*9,v=pad.y*(1-age)+3*cos(spin*2);
      g.save();g.translate(u,v);g.rotate(spin);g.scale(1,.22+.78*Math.abs(cos(spin)));
      polygon(g,colors[6],[[-3,0],[0,2],[3,0],[0,-2]]);dab(g,-1,0,2,1,colors[8]);g.restore();
    }
  }
  g.globalAlpha=alpha;
}

export function drawGrove(g,p,t,reduced){
  const seed=(Math.imul(p.x,317)+Math.imul(p.planY??p.y,137)+p.w*13)%997;
  g.save();g.translate(p.x,p.y);g.scale(p.w/180,-p.w/180);
  if(p.kind==='peak'||p.kind==='gem')drawQuartz(g,p,reduced?0:t,reduced,seed);
  else tree(g,p,reduced?0:t,reduced,seed);
  g.restore();
}
