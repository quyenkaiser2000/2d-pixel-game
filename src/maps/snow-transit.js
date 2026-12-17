import {ellipse,polygon,randomFrom} from '../engine/pixels.js';
import {graphics} from '../engine/graphics.js';
import {arc,diamond,outline,TAU,wash} from './tong-mon/inlay-art.js';
import {smallSprite} from './tong-mon/static-sprite.js';
import {etch,jewel} from './tong-mon/seal-stone-art.js';
import {createTransitLight} from './transit-light.js';
import {arrivalCourt} from './snow-expansion.js';

const {x,y,rise}=arrivalCourt;
const {sin,cos,PI}=Math;
const pitch=.55,radius=96,sector=TAU/8;
const ink='#102435',gold='#ddb072',pearl='#ffedba',frost='#adfff9';
const at=(r,a)=>[r*cos(a),r*sin(a)];
const ring=(g,r,c,w=1)=>arc(g,0,0,r,r,0,TAU,c,w);
const line=(g,p,c,w)=>outline(g,p,c,w,false);

// The eight tablets and their inlaid trigrams are fixed in the pavement.
// Only light travels around them, so the marks stay legible in motion.
function tablets(g) {
  const rand=randomFrom(4294);
  ellipse(g,ink,0,0,radius,radius);
  for(let i=0;i<16;i++) {
    const a=i*sector/2;
    g.beginPath();
    g.moveTo(0,0);
    g.arc(0,0,94,a+.009,a+sector/2-.009);
    g.fillStyle=['#305366','#315367','#29485f','#2c495b'][i%4];
    g.fill();
    arc(g,0,0,94,94,a+.015,a+sector/2-.015,i%2?gold:pearl,1.6);
    arc(g,0,0,90,90,a+.018,a+sector/2-.018,'#84adb0',1.2);
    line(g,[at(70,a+.016),at(92,a+.016)],'#89a4a4',.9);
  }
  for(let i=0;i<144;i++) {
    const a=i*TAU/144;
    line(g,[at(88,a),at(i%3?90:92.5,a)],i%3?gold:ink,i%3?.8:1.6);
  }
  ellipse(g,'#0e273b',0,0,69,69);
  wash(g,0,0,71,71,'#1c93a9');
  for(let i=0;i<820;i++) {
    const [u,v]=at(93*Math.sqrt(rand()),TAU*rand());
    g.fillStyle=i%3?'#0915274d':'#cafbff35';
    g.fillRect(u,v,.4+rand()*1.6,.7+rand()*.6);
  }
  for(const [r,c,w] of [[87,ink,3],[87,gold,1.2],[69,ink,5],[69,gold,1.5],[66,'#4f9aa9',1],[59,'#549baa',1]]) ring(g,r,c,w);
  const trigrams=[7,6,2,4,0,1,5,3];
  g.save();
  g.rotate(-PI/2);
  for(const pattern of trigrams) {
    for(let k=0;k<3;k++) {
      const r=73+k*5;
      const bars=pattern&(1<<k)?[[-9,9]]:[[-9,-2.2],[2.2,9]];
      for(const [u,v] of bars) {
        const pts=[[r,u],[r,v]];
        line(g,pts,ink,4.3);
        line(g,pts,gold,2.6);
        line(g,[[r-.7,u],[r-.7,v]],pearl,.88);
      }
    }
    for(const s of [-1,1]) {
      etch(g,[[71,s*16],[76,s*12],[81,s*12],[84,s*16]]);
      diamond(g,78,s*16,1.8,1.8,frost);
    }
    g.rotate(sector/2);
    const socket=[[62,0],[76,-11],[86,-8],[99,0],[86,8],[76,11]];
    polygon(g,ink,socket);
    outline(g,socket,ink,3.4);
    outline(g,socket,gold,1.45);
    jewel(g,79,0,10,7.2,'#32cde4');
    diamond(g,79,0,4.8,2.4,frost);
    diamond(g,92,0,2,1.5,pearl);
    g.rotate(sector/2);
  }
  g.restore();
}

// Six split crystal ridges grow through the curved petals of a snow lotus.
// The half-petals share the same root, with cool shadow on the return face.
function snowLotus(g) {
  g.save();
  for(let k=0;k<6;k++) {
    g.rotate(PI/3);
    for(const s of [-1,1]) {
      g.save();
      g.scale(1,s);
      g.beginPath();
      g.moveTo(13,0);
      g.bezierCurveTo(34,1,38,13,51,0);
      g.bezierCurveTo(41,20,29,13,13,0);
      g.fillStyle=s>0?'#267380':'#54b7b1';
      g.fill();
      g.strokeStyle=ink;g.lineWidth=3.6;g.stroke();
      g.strokeStyle=s>0?gold:pearl;g.lineWidth=1.1;g.stroke();
      g.beginPath();
      g.moveTo(29,15);
      g.bezierCurveTo(40,20,48,11,46,8);
      g.bezierCurveTo(44,5,40,11,44,11);
      g.strokeStyle=gold;g.lineWidth=1.3;g.stroke();
      g.restore();
    }
    g.rotate(PI/6);
    const spine=[[15,0],[35,-8],[58,0],[35,8]];
    polygon(g,'#238ea5',spine);
    polygon(g,'#8ef6f1',[[15,0],[35,-8],[58,0],[35,2]]);
    outline(g,spine,ink,3);
    outline(g,spine,pearl,1.1);
    diamond(g,35,0,14,4,'#13526a');
    diamond(g,35,0,10,2.4,frost);
    for(const s of [-1,1]) {
      line(g,[[31,s*5],[47,s*12],[52,s*11]],ink,3.6);
      line(g,[[31,s*5],[47,s*12],[52,s*11]],'#80e7e9',1.6);
    }
    g.rotate(-PI/6);
  }
  g.restore();
  ellipse(g,ink,0,0,21,21);
  ring(g,21,gold,1.6);ring(g,17,'#6ef0ef',1.5);
  for(let k=0;k<2;k++) {
    g.rotate(PI);
    g.beginPath();
    g.arc(0,0,14,0,PI);
    g.arc(-7,0,7,PI,0);
    g.arc(7,0,7,PI,0,true);
    g.fillStyle=k?'#9dece3':'#175674';
    g.fill();
    ellipse(g,k?ink:pearl,-7,0,2.7,2.7);
  }
}

export const drawFrostSeal=smallSprite(222,64,66,g=>{
  wash(g,0,2,111,63,'#082136c9');
  ellipse(g,ink,0,2,radius+1,radius*pitch+1);
  arc(g,0,2,radius,radius*pitch,.06,PI-.06,'#957b5a',1.3);
  g.save();
  g.scale(1,pitch);
  g.lineJoin='round';
  tablets(g);
  g.lineCap='round';
  snowLotus(g);
  g.restore();
});

// Bake the soft refraction around the six blades once. With lighting off
// the stone and the gold lines above remain fully readable.
const frostLight=smallSprite(172,51,51,g=>{
  g.save();
  g.scale(1,pitch);
  for(let i=0;i<6;i++) {
    g.save();
    g.rotate((i+.5)*TAU/6);
    wash(g,40,0,35,17,'#10ceffbf');
    diamond(g,35,0,10,2.4,'#97feff');
    g.restore();
  }
  ring(g,60,'#29ddff48',5);
  ring(g,59,'#92fff1',1.2);
  ring(g,17,'#85ffed',2);
  g.restore();
});

function current(g,r,angle,strength,reverse=false) {
  for(let i=0;i<3;i++) {
    const a=angle+i*TAU/3;
    for(let j=0;j<6;j++) {
      const b=a+(reverse?j+1:-j)*.115;
      g.globalAlpha=strength*(1-j/6);
      arc(g,0,0,r,r*pitch,b-.118,b,j<2?frost:'#45ddee',1.35-j*.13);
    }
    const u=r*cos(a),v=r*pitch*sin(a);
    g.globalAlpha=strength;
    wash(g,u,v,10,6,'#41d6ffb7');
    diamond(g,u,v,2.3,1.3,pearl);
  }
}

export function createSnowTransit() {
  const light=createTransitLight(x,y,radius,pitch,rise);
  function draw(g,view,time,reduced,layers) {
    if(!graphics.light || x+110<view.x || x-110>view.x+view.width ||
        y-rise+64<view.y || y-rise-250>view.y+view.height) return;
    const t=reduced?0:time,p=reduced?1:light.progress(time);
    const power=p<1?sin(p*PI)**2:0;
    g.save();
    g.translate(x,y-rise);
    g.globalCompositeOperation='lighter';
    g.globalAlpha=.35+.13*cos(t*1.8)+power*.22;
    frostLight(g,0,0);
    wash(g,0,0,65,36,'#119fbd83');
    for(let i=0;i<8;i++) {
      const a=(i+.5)*sector,u=79*cos(a),v=79*pitch*sin(a);
      const pulse=(1+sin(t*1.65-a))*.5;
      g.globalAlpha=.32+.46*pulse+.22*power;
      wash(g,u,v,17,12,'#23cdf7ec');
      diamond(g,u,v,3.2,1.8,frost);
      if(reduced || (i*5%8)>=8*graphics.particles/100) continue;
      const age=(t*(.28+i%3*.051)+i*.618)%1;
      const dx=sin(age*5+i)*5*age,dy=age*(19+i%3*4);
      g.globalAlpha=.86*sin(PI*age);
      wash(g,u+dx,v-dy,4,7,'#35bcffa2');
      diamond(g,u+dx,v-dy,1.25,2.7,i%3?frost:pearl);
    }
    if(!reduced) {
      current(g,62,t*.58,.66+.32*power);
      current(g,23,-t*.83,.48+.4*power,true);
      light.drawRipple(g,p);
      if(p>0 && p<1) layers.push({y:y-radius*pitch-1,draw:()=>light.drawAir(g,time,reduced)});
    }
    g.restore();
  }
  return {start:(hero,direction)=>graphics.light && light.start(hero,direction),draw};
}
