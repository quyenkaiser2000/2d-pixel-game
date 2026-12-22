import {clamp,ellipse,polygon} from '../../engine/pixels.js';
import {gameFont} from '../../engine/game-font.js';
import {beveled,diamond,outline,TAU,wash} from './inlay-art.js';
import {sealPlaza,sealTerraceStair} from './island-layout.js';
import {sealFinials} from './tran-uyen-art.js';
import {carveStone,etch,jewel,scroll,stoneCourse,mirrored} from './seal-stone-art.js';

const ink='#1c1a30',brass='#c69664',gold='#f8dc9a';
const slate=['#38354c','#574e6a','#27233d','#655e7c','#9b91af'];
const line=(g,pts,color,w=1)=>outline(g,pts,color,w,false);
const {x:axis,bottom}=sealTerraceStair;
const assets={lamp:[34,44,11,lamp],standard:[40,72,8,standard],sign:[88,48,29,sign]};
export const wards=[
  {x:2748,y:1060,kind:'sign'},
  ...[[2596,1093],[2852,1020],[2727,1186],[2540,1347],
    [axis-67,bottom-5],[axis+67,bottom-5]].map(([x,y])=>({x,y,kind:'lamp'})),
  ...[-1,1].map(side=>({x:sealPlaza.x+side*176,y:sealPlaza.y+3,kind:'standard'}))
].map(site=>({...site,type:'seal-ward',footprint:{rx:assets[site.kind][2],ry:5}}));

function post(g) {
  stoneCourse(g,0,11,10,4,0,3,slate);
  stoneCourse(g,0,10,9,3,3,5);
  stoneCourse(g,0,8,7,3,5,7,slate);
  stoneCourse(g,0,6,6,2,7,17,slate);
  jewel(g,0,-9,1.4,2.1,'#8a7fa9');
  stoneCourse(g,0,9,8,3,16,19);
}

function lamp(g) {
  post(g);
  polygon(g,ink,beveled(0,-24,7,7,2));
  mirrored(g,()=>{
    line(g,[[6,-18],[8,-31]],brass,1.15);
    scroll(g,6,-31,.58);
  });
  jewel(g,0,-24,3.4,5,'#b6bfff');
  const cap=[[-11,-31],[-6,-34],[0,-39],[6,-34],[11,-31],[6,-29],[-6,-29]];
  polygon(g,'#453a58',cap);
  outline(g,cap,ink,2);
  polygon(g,'#87798c',[cap[0],cap[1],cap[2],cap[6]]);
  line(g,cap.slice(4).concat([cap[0]]),brass,1.2);
  diamond(g,0,-39,1.9,2.5,gold);
}

function sign(g) {
  mirrored(g,()=>{
    g.save();
    g.translate(21,0);
    post(g);
    g.restore();
  });
  const board=beveled(0,-23,37,10,4);
  polygon(g,'#272039',board);
  outline(g,board,ink,3);
  outline(g,board,brass,1.35);
  mirrored(g,()=>{
    etch(g,[[0,-34],[22,-34],[32,-36]]);
    scroll(g,28,-35,.7);
    jewel(g,32,-23,1.8,3.3,'#9bdcfb');
  });
  jewel(g,0,-36,3,4,'#83d7f1');
  g.font=gameFont(9);
  g.fillStyle='#ffebc3';
  g.textAlign='center';
  g.fillText('↓ Trấn Uyên',0,-20);
}

function standard(g) {
  stoneCourse(g,0,8,9,3,0,4,slate);
  stoneCourse(g,0,6,7,2,4,8);
  line(g,[[0,-7],[0,-65]],ink,4.6);
  line(g,[[-.8,-7],[-.8,-65]],brass,1);
  line(g,[[-16,-55],[16,-55]],ink,4);
  line(g,[[-16,-56],[16,-56]],gold,1.1);
  for(const x of [-15,15]) diamond(g,x,-55,2.4,3.5,brass);
  jewel(g,0,-62,2.7,5,'#81c0d7');
}

export function sealWardObjects(sites=wards) {
  const images={};
  return sites.map(site=>{
    const {kind}=site,[w,above,,paint]=assets[kind],anchor=7;
    images[kind]??=carveStone(w,above,anchor,1966,[],paint,4);
    return {...site,image:images[kind],w,h:above+anchor,anchor};
  });
}

function silk(g,phase,power) {
  const at=(x,t)=>[x+4*t*Math.sin(phase+t*3.2),-54+36*t+Math.sin(x*.29+phase)*t*1.35];
  const cloth=[at(-12,0),at(12,0),at(12,1),at(8,.87),at(5,.95),at(0,1.09),
    at(-6,.91),at(-7,1),at(-12,.96)];
  polygon(g,'#2c2040',cloth);
  outline(g,cloth,ink,1.3);
  for(let i=-2;i<=2;i++) {
    polygon(g,['#473259','#584265','#3e2b4f','#50385d','#362649'][i+2],
      [at(i*4-2,0),at(i*4+2,0),at(i*4+2,.9),at(i*4-2,.88)]);
  }
  for(const side of [-1,1]) {
    const col=side*10;
    line(g,[at(col,0),at(col,.79),at(0,1)],brass,.95);
    line(g,[at(col,.14),at(col*.65,.14),at(col*.65,.23)],gold,.8);
    line(g,[at(col,.7),at(col*.66,.7),at(0,.85)],gold,.85);
  }
  const rune=[at(0,.18),at(6,.46),at(0,.71),at(-6,.46),at(0,.18)];
  outline(g,rune,brass,1.25);
  diamond(g,...at(0,.46),2.2,4.4,gold);
  if(power) {
    g.globalCompositeOperation='lighter';
    g.globalAlpha*=power;
    outline(g,rune,'#58c6ff',1.35);
    wash(g,...at(0,.46),15,21,'#4888ff');
  }
}

export function drawSealWard(g,item,hero,state,time) {
  const {x,y,w,h,kind,anchor,image}=item;
  const depth=y-hero.y;
  const cover=depth>0?clamp((h-depth)/15,0,1)*clamp((w*.5+10-Math.abs(x-hero.x))/13,0,1):0;
  const phase=state.reduced?0:time*TAU/5+x;
  g.save();
  g.translate(x,y);
  g.globalAlpha*=1-.78*cover;
  ellipse(g,'#19152d99',1,1,w*.35,5);
  g.drawImage(image,-w/2,anchor-h,w,h);
  if(kind==='standard') silk(g,phase,.12*state.charge+.88*state.flare);
  if(kind==='lamp') {
    const pulse=state.reduced?.5:.5+.5*Math.sin(phase*2);
    g.globalCompositeOperation='lighter';
    g.globalAlpha*=.52+.16*pulse+.32*state.flare;
    wash(g,0,-24,23,24,'#4c71ff');
    wash(g,0,-24,10,14,'#43cfff');
    wash(g,0,0,22,8,'#5474ed77');
    diamond(g,0,-24,2,4,'#b8ffff');
  }
  g.restore();
}

export function drawWallLights(g,state,time) {
  const {flare,charge,release,reduced}=state;
  const echo=Math.sin(release*Math.PI);
  g.save();
  g.globalCompositeOperation='lighter';
  for(const [x,y] of sealFinials) {
    const pulse=reduced?.5:.5+.5*Math.sin(time*TAU*2/5+x*.03);
    g.globalAlpha=Math.min(1,.20+.09*pulse+.17*charge+.67*flare+.22*echo);
    wash(g,x,y,12+5*flare,16,'#397cee');
    diamond(g,x,y,1.5,2.7,flare>.6?'#e8ffff':'#7ccfff');
  }
  g.restore();
}
