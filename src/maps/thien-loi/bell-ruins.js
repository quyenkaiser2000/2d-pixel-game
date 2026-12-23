import {polygon,ellipse,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,wash} from '../tong-mon/inlay-art.js';
import {stoneCourse,jewel,etch} from '../tong-mon/seal-stone-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {skyStrike} from './thunderstroke.js';
import {bell,remnants} from './eastern-plan.js';

const {cos,sin,PI,exp}=Math;
const basalt=['#3b4161','#58627b','#1e253e','#758297','#a3afbf'];
const bronze=['#987344','#d2b163','#574239','#c69956','#eed79d'];
const ink='#11172f';
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);

// Shear off the column along a different fault at each corner. The light
// plane at the break is the upper surface seen from the player camera.
const pillars=remnants.map(([dx,,h],i)=>smallSprite(114,h+30,40,g=>{
  g.lineJoin='round';
  const rng=randomFrom(i*3579+328);
  const course=(r,b,z,m)=>stoneCourse(g,0,r,r*.94,r*.49,b,z,m);
  if(dx>0)g.scale(-1,1);
  course(32,0,6,basalt);course(30,6,9,bronze);course(28,9,22,basalt);
  course(30,22,26,basalt);course(25,26,30,bronze);
  etch(g,[[-12,0],[-8,-4],[-4,-4],[0,-1],[5,-5],[9,-5],[13,-1]]);
  const xs=[-20,-16,-11,-7,-2,1,6,10,14,20];
  const top=xs.map((x,k)=>[x,-h+Math.abs(k-5)*1.5+rng()*13]);
  const back=xs.map((x,k)=>[x*.89+2,top[k][1]-9-rng()*10]);
  const body=[...top,[20,-29],[11,-21],[-11,-21],[-20,-29]];
  polygon(g,ink,body);
  const tones=['#727c99','#535f79','#292e4d','#394464','#323858','#2a3353','#303754','#282e4a','#191e37'];
  const foot=x=>[x,-23-Math.max(0,Math.abs(x)-10)*.6];
  for(let j=0;j<9;j++){
    polygon(g,tones[j],[top[j],top[j+1],foot(xs[j+1]),foot(xs[j])]);
    if(j===2||j===7)line(g,[top[j],foot(xs[j])],'#ae9359',2);
  }
  polygon(g,'#747e98',[...top,...back.slice().reverse()]);
  for(let j=1;j<top.length;j++){
    polygon(g,rng()>.46?'#515f7e':'#94a1b3',[back[j-1],back[j],top[j]]);
    line(g,[back[j-1],back[j]],'#c6cad4',1.3);
  }
  outline(g,body,ink,1.4);line(g,top,'#abbad2',1.2);
  line(g,[top[6],[3,-h+18],[-4,-h+23],[2,-h+26],[-2,-h+33]],ink,2);
  if(h>96){
    for(const z of [38,h-44]){
      g.save();
      g.beginPath();g.rect(-27,-z-25,54,46);g.rect(-19,-z-25,38,19);g.clip('evenodd');
      course(22,z,z+4,bronze);course(23,z+4,z+11,basalt);
      course(22,z+11,z+13,bronze);
      g.restore();
      line(g,[[-20,-z-7],[-11,-z-3],[11,-z-3],[20,-z-7]],'#d8b573',2.6);
      jewel(g,0,-z+2,4,5,'#a992ed');
    }
    const y=-(h/2+1);
    const size=(h-98)*.35;
    etch(g,[[0,y-size],[7,y],[0,y+size],[-7,y],[0,y-size]]);
    jewel(g,0,y,4,Math.min(11,size*.6),'#83abc7');
    // Loose chain with alternating broadside and edge-on links.
    for(let j=0;j<(h>140?16:9);j++){
      const u=18+9*(1-exp(-j*.75)),v=-h+38+j*6.35;
      arc(g,u,v,j%2?1.9:3.6,4.8,0,PI*2,ink,3.8);
      arc(g,u,v,j%2?1.9:3.6,4.8,0,PI*2,'#645766',1.9);
      arc(g,u,v,j%2?1.9:3.6,4.8,3.3,5.1,'#cbc1aa',1.4);
    }
  }
  for(let j=0;j<20;j++){
    const x=rng()*51-26,y=10+rng()*9-Math.abs(x)*.18;
    const r=1+rng()*3;
    polygon(g,'#10182c',[[x-r,y],[x,y-r],[x+r,y+1],[x,y+2]]);
    line(g,[[x-r,y],[x,y-r],[x+r,y]],'#748292');
  }
},{density:2}));

export function drawRemnant(g,p,t,reduced,pulse){
  const i=p.fragment,h=remnants[i][2];
  g.save();g.translate(p.x,p.y);
  if(graphics.shadows){
    wash(g,4,3,54,22,'#060922de');
    ellipse(g,'#101327a0',5,5,33,13);
  }
  pillars[i](g,0,0);
  if(graphics.light&&pulse>.01&&!reduced){
    g.globalCompositeOperation='lighter';g.globalAlpha*=pulse;
    wash(g,0,-h,42,30,'#8264f5d2');
    diamond(g,0,-h+3,1.7,4,'#c6f6ff');
  }
  g.restore();
}

const interval=10.24;
export function bellEcho(t,reduced){
  if(reduced||!graphics.light)return 0;
  const age=(t+2.24)%interval;
  return Math.max(exp(-age*3.2),.58*exp(-Math.abs(age-.23)*9),.29*exp(-Math.abs(age-.85)*4));
}
export function createBellStrike(){
  const cache={};
  return (g,p,t,reduced)=>{
    if(!graphics.light||reduced)return;
    const n=Math.floor((t+2.39)/interval),age=t+2.24-n*interval;
    if(age>1.92)return;
    if(age<.9)skyStrike(g,p.x,p.y-bell.tip,age,n+4726,cache,true);
    if(age<=0||!graphics.particles)return;
    g.save();g.translate(p.x,p.y);
    g.globalCompositeOperation='lighter';
    // Dust lifted by the resonance radiates along the ground. Leave gaps
    // between the bands so they cannot be mistaken for an attack marker.
    for(let j=0;j<graphics.particles*.65;j++){
      const f=age/(1.12+.8*(.5+.5*sin(134*j)));
      if(f>=1)continue;
      const a=j*2.4,r=85+(1-(1-f)**3)*(123+66*cos(j*29));
      const u=r*cos(a),v=r*.49*sin(a)-f*(22+17*sin(j));
      g.globalAlpha=.78*(1-f)*sin(f*PI);
      diamond(g,u,v,1.3,2.5,j%3?'#87adff':'#ffda87');
    }
    g.restore();
  };
}
