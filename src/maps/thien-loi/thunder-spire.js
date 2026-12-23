import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,wash} from '../tong-mon/inlay-art.js';
import {etch,jewel,mirrored,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

const ink='#10132d',gold='#efbb6a',ivory='#fff2b2',ice='#8efaff';
const slate=['#36476b','#627fa0','#202749','#60779b','#b6d6f2'];
const lapis=['#222c53','#3f5079','#16192e','#40587e','#97aacc'];
const metal=['#a26642','#ce9458','#6e3c38','#dea962','#ffecac'];
const band=(g,r,z,h,stone)=>stoneCourse(g,0,r,r*.94,r*.53,z,h,stone);
function grad(g,top,bottom,...colors){
  const f=g.createLinearGradient(0,top,0,bottom);
  colors.forEach((v,i)=>f.addColorStop(i/(colors.length-1),v));
  return f;
}
function cut(g,d,c,w=1){
  g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(d));
}
function plate(g,d,c,w=1.6){
  const p=new Path2D(d);
  g.fillStyle=c;g.fill(p);
  if(w){g.strokeStyle=ink;g.lineWidth=w;g.stroke(p);}
}

function pedestal(g){
  band(g,32,0,5,lapis);
  band(g,31,5,9,slate);
  band(g,27,9,23,lapis);
  mirrored(g,()=>{
    etch(g,[[3,-4],[7,-1],[11,-1],[11,-6],[7,-6],[7,-4]]);
    cut(g,'M14 -1L24 -6M15 -8L24 -12','#7587a8');
    diamond(g,19,-7,2.3,3.2,gold);
  });
  band(g,29,23,26,metal);
  band(g,30,26,30,slate);
  jewel(g,0,-3.5,4,5.2,'#96aaff');
  ellipse(g,'#14142dad',1,-29,25,11);
  band(g,23,30,36,lapis);
  band(g,21,36,39,metal);
}

const rune='M3 -83L-5 -63L.5 -64L-2 -49L6 -69L0 -68Z';
function column(g){
  band(g,17,39,105,lapis);
  // The flutes lie on the bevels, outside the inset on the front face.
  mirrored(g,s=>{
    plate(g,'M9 -31L9 -97L17 -102L14 -90L14 -45L20 -36Z',
      grad(g,-96,-32,ink,s<0?'#91a8c5':'#425783',s<0?'#4b618a':'#283358',ink),1);
    cut(g,'M10 -37L10 -94M16 -36L13 -43V-61',s<0?ivory:'#c88d53');
    cut(g,'M12 -86V-68',s<0?'#cbe8fc':'#6684b5');
  });
  plate(g,'M0 -96L8 -86V-47L0 -35L-8 -47V-86Z',grad(g,-90,-40,'#11152d','#243f68','#191536'));
  cut(g,'M0 -94L7 -85V-48L0 -37L-7 -48V-85Z',gold);
  plate(g,rune,ice,1);
  band(g,19,100,104,metal);
  band(g,22,104,110,lapis);
  band(g,26,110,114,slate);
  band(g,25,114,117,metal);
}

// Rear fins rise from the far lip. The two broad horns hook back around
// the quartz, leaving the centre of its upper facet exposed to the bolt.
function crown(g){
  ellipse(g,ink,0,-117,21,9);
  mirrored(g,()=>{
    plate(g,'M7 -120Q10 -143 22 -159L20 -137L14 -120Z','#435881');
    cut(g,'M10 -127L21 -156L18 -137','#9dddff',1.3);
  });
  arc(g,0,-117,19,7,0,Math.PI,ice,1.5);
  plate(g,'M0 -180L12 -156L14 -141L6 -119L0 -115L-6 -119L-14 -141L-12 -156Z',
    grad(g,-180,-115,'#fcfffd','#66e8ff','#4075ce','#6d44ba'),2.5);
  polygon(g,'#b9f9ff',[[-12,-156],[0,-180],[-5,-153],[0,-121],[-13,-141]]);
  polygon(g,'#6166ce',[[0,-180],[12,-156],[14,-141],[7,-150]]);
  polygon(g,'#8d82ff',[[7,-150],[14,-141],[0,-118]]);
  polygon(g,'#efffff',[[0,-178],[5,-151],[0,-128],[-4,-152]]);
  cut(g,'M0 -179L-12 -156L-14 -141L-6 -120M0 -179L12 -156L14 -141','#c0ffff',1.3);
  mirrored(g,s=>{
    plate(g,'M2 -111Q23 -126 26 -157L34 -166L31 -145L27 -139L33 -141Q26 -119 12 -111Z',
      grad(g,-163,-111,'#f3d193','#b6794a','#704039','#efb960','#523144'),2);
    cut(g,'M3 -112Q23 -126 26 -157L33 -164',ivory,1.8);
    cut(g,'M14 -116Q23 -123 29 -137L23 -134L30 -151',ink,2.2);
    cut(g,'M24 -137L30 -152L32 -161M18 -118L27 -131',s<0?ivory:gold);
    plate(g,'M1 -110Q11 -118 18 -137L19 -123L14 -115L22 -119Q16 -110 7 -107Z',
      grad(g,-133,-108,'#b0eaff','#4666a8','#1e2648'));
    cut(g,'M4 -111Q13 -119 18 -135M8 -109L19 -116','#f1d49b',1.3);
    etch(g,[[5,-101],[12,-101],[16,-105],[19,-105],[21,-108]]);
  });
  plate(g,'M0 -125L9 -108L0 -94L-9 -108Z',grad(g,-125,-94,ivory,gold,'#72423b'));
  jewel(g,0,-108,6,11,'#bcadff');
}

const carving=smallSprite(76,184,18,g=>{
  g.lineJoin='round';g.lineCap='round';
  pedestal(g);column(g);crown(g);
  const random=randomFrom(781);
  g.globalCompositeOperation='source-atop';
  for(let i=0;i<490;i++){
    g.fillStyle=i%3?'#090e2147':'#d5e6ff52';
    g.fillRect(random()*64-32,random()*178-165,random()*2+.5,.7);
  }
},{density:3});
const shadow=smallSprite(116,25,28,g=>{
  wash(g,5,2,52,25,'#090d25ed');
  ellipse(g,'#0b102878',3,3,35,15);
},{density:1});
const gleam=smallSprite(132,226,24,g=>{
  wash(g,0,-160,65,65,'#6865ffc2');
  wash(g,0,-149,37,48,'#51cdffe0');
  wash(g,0,-108,20,20,'#ad87ffbd');
  wash(g,0,-66,14,40,'#6cbbffbf');
  wash(g,0,-4,42,19,'#697bff86');
  plate(g,rune,'#a7ffff',0);
  mirrored(g,()=>cut(g,'M4 -112Q23 -126 26 -157L33 -164M11 -86V-47','#7defff',1.6));
},{density:1.5});

export function drawSpire(g,energy,t,active=true){
  if(graphics.shadows)shadow(g,0,0);
  carving(g,0,0);
  if(!graphics.light||!active)return;
  g.save();g.globalCompositeOperation='lighter';
  g.globalAlpha*=.18+.74*energy;
  gleam(g,0,0);
  if(energy>.4){
    g.globalAlpha*=(energy-.4)/.6;
    diamond(g,0,-164,25,1.4,'#d5ecff');
    diamond(g,0,-164,2,23,'#c6ffff');
    for(const side of [-1,1]){
      g.beginPath();g.moveTo(0,-170);
      for(let j=1;j<=9;j++){
        const f=j/9,drift=Math.sin(f*Math.PI);
        g.lineTo(side*(33*f+2.4*drift*Math.sin(j*4+t*31)),
          -170+6*f+drift*(8*Math.cos(j*7+t*15+side)-6));
      }
      g.strokeStyle='#92ceffaf';g.lineWidth=1.3;g.stroke();
    }
  }
  g.restore();
}
