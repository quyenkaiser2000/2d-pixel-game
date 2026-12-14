import {gameFont} from '../../engine/game-font.js';
import {ellipse,pixel,polygon} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,TAU,wash} from './inlay-art.js';
import {lotusWings} from './mountain-roof.js';
import {etch,jewel,mirrored,scroll} from './seal-stone-art.js';

const ink='#101d32',gold='#dca453',ivory='#fff0b0',jade='#7dffdb';
const stroke=(g,tone,width)=>{
  g.strokeStyle=tone;
  g.lineWidth=width;
  g.stroke();
};

function gilt(g) {
  stroke(g,ink,4.2);
  stroke(g,gold,2.35);
  stroke(g,ivory,.72);
}

function plume(g,x,y,tilt,s) {
  g.save();
  g.translate(x,y);
  g.rotate(tilt);
  g.scale(s,s);
  g.beginPath();
  g.moveTo(-4,2);
  g.bezierCurveTo(-16,-13,-4,-20,0,-35);
  g.bezierCurveTo(7,-18,16,-14,4,2);
  g.fillStyle='#265d61';
  g.fill();
  gilt(g);
  diamond(g,0,-13,4,12,'#193349');
  diamond(g,0,-13,2.3,9,jade);
  g.restore();
}

// Long leaf tips flow into shorter curls at the base of the ridge.
export function palaceCrown(g,y,s) {
  g.save();
  g.translate(0,y);
  g.scale(s,s);
  lotusWings(g,2,1.35);
  mirrored(g,()=>{
    plume(g,9,0,.65,1.13);
    plume(g,18,4,1.08,.92);
    g.beginPath();
    g.moveTo(18,-3);
    g.bezierCurveTo(26,-29,50,-8,64,-28);
    g.bezierCurveTo(66,-9,48,-1,39,-7);
    g.bezierCurveTo(31,-13,46,-17,45,-10);
    gilt(g);
    scroll(g,50,-6,.92);
    etch(g,[[20,4],[29,8],[46,6],[62,-2],[74,-1]]);
    jewel(g,57,-1,3.3,5.4,jade);
  });
  plume(g,0,-11,0,1.08);
  ellipse(g,ink,0,-4,21,21);
  for(const [r,c,w] of [[19,gold,2.8],[17,ivory,.9],[12.5,jade,1]]) arc(g,0,-4,r,r,0,TAU,c,w);
  for(let i=0;i<12;i++) {
    const a=i*TAU/12;
    diamond(g,15*Math.cos(a),-4+15*Math.sin(a),1.5,1.8,i%2?gold:ivory);
  }
  jewel(g,0,-4,8,14,jade);
  diamond(g,0,-5,2.8,8,'#f3fff3');
  wash(g,0,-4,30,34,'#47ffbd51');
  g.restore();
}

export function imperialBoard(g,title) {
  g.save();
  g.translate(0,-122);
  mirrored(g,()=>{
    g.beginPath();
    g.moveTo(66,-13);
    g.bezierCurveTo(109,-30,132,-12,152,-34);
    g.bezierCurveTo(145,-7,127,-3,116,-9);
    g.bezierCurveTo(111,-11,118,-19,126,-15);
    g.lineTo(112,11);
    g.bezierCurveTo(132,3,143,26,158,19);
    g.bezierCurveTo(143,36,128,16,86,18);
    g.fillStyle='#234453';
    g.fill();
    gilt(g);
    jewel(g,132,-10,4,8,jade);
    scroll(g,114,16,1.3);
  });
  const frame=beveled(0,0,118,21,7);
  const fill=g.createLinearGradient(0,-20,0,20);
  fill.addColorStop(0,'#112138');
  fill.addColorStop(.5,'#16424a');
  fill.addColorStop(1,'#122538');
  polygon(g,fill,frame);
  outline(g,frame,ink,8);
  outline(g,frame,'#92502b',5.6);
  outline(g,frame,'#f0bd69',3);
  outline(g,beveled(0,0,114,18,6),'#ffe3a2',1.1);
  mirrored(g,()=>{
    jewel(g,107,0,5.5,11,jade);
    for(const side of [-1,1]) {
      etch(g,[[80,side*21],[98,side*21],[112,side*25],[123,side*14],[124,side*7]]);
      diamond(g,100,side*11,2.7,2.4,gold);
    }
  });
  lotusWings(g,20,.75);
  jewel(g,0,21,5,7,jade);
  g.font=gameFont(24);
  g.textAlign='center';
  g.fillStyle='#0b152a';
  g.fillText(title,1,10,192);
  const lettering=g.createLinearGradient(0,-13,0,9);
  lettering.addColorStop(0,'#fff9dc');
  lettering.addColorStop(.54,'#ffeab0');
  lettering.addColorStop(1,'#f8c574');
  g.fillStyle=lettering;
  g.fillText(title,0,8,192);
  g.restore();
}

export function palaceLantern(g,x,y,s) {
  g.save();
  g.translate(x,y);
  g.scale(s,s);
  wash(g,0,0,32,39,'#ffad3a67');
  const silk=g.createLinearGradient(-10,0,10,0);
  for(const [p,c] of [[0,'#a6492a'],[.32,'#ffbd5f'],[.49,'#ffeb9f'],[.82,'#ff9a43'],[1,'#aa442b']])
    silk.addColorStop(p,c);
  const body=beveled(0,0,10,15,5);
  polygon(g,silk,body);
  outline(g,body,ink,2.4);
  outline(g,body,gold,1.1);
  for(const side of [-1,1]) {
    const u=6*side;
    outline(g,[[u*.63,-14],[u,-9],[u,9],[u*.63,14]],'#85432c',1.5,false);
    const v=side*14;
    pixel(g,-7,v-2,14,4,ink);
    pixel(g,-6,v-1,12,2,gold);
    diamond(g,0,v*1.32,3,5,gold);
  }
  diamond(g,0,0,3.4,7,'#fff9be');
  pixel(g,-1,20,2,7,'#d38f44');
  jewel(g,0,27,2,3.2,jade);
  g.restore();
}

export function windChime(g,x,y,length,phase,t) {
  g.save();
  g.translate(x,y);
  g.rotate(.072*Math.sin(t*1.6+phase)+.044*Math.sin(t*2.38-phase*.65));
  outline(g,[[0,0],[0,length]],ink,2.5,false);
  outline(g,[[0,0],[0,length]],gold,1,false);
  for(const v of [6,length-8]) diamond(g,0,v,2.8,3.5,gold);
  jewel(g,0,length,4.4,8.5,jade);
  diamond(g,0,length,1.4,4,ivory);
  wash(g,0,length,13,19,'#5dffd568');
  g.translate(0,length+9);
  g.rotate(.19*Math.sin(t*2.1+phase*1.7));
  pixel(g,-1,0,2,8,gold);
  diamond(g,0,9,1.8,3,ivory);
  g.restore();
}
