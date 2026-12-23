import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {etch,jewel,mirrored,scroll,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {sockets,tipHeight} from './arena-plan.js';

const ink='#0d1129',gold='#e0ab62',ivory='#ffe9b4',ice='#aeceff';
const slate=['#3a476c','#6d7fa2','#222744','#6d7ca0','#c2d3e6'];
const granite=['#21284a','#445484','#151733','#404975','#9ba8ca'];
const brass=['#a46541','#dca864','#663c39','#dfab61','#ffe6aa'];
const {cos,sin,PI}=Math;
const band=(g,r,z,h,m)=>stoneCourse(g,0,r,r*62/66,r*31/66,z,h,m);
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
function tint(g,x,y,u,v,...stops){
  const gradient=g.createLinearGradient(x,y,u,v);
  stops.forEach((c,i)=>gradient.addColorStop(i/(stops.length-1),c));
  return gradient;
}
function relief(g,d,c,w=1.8){
  const p=new Path2D(d);
  g.fillStyle=c;g.fill(p);
  if(w){g.strokeStyle=ink;g.lineWidth=w;g.stroke(p);}
}
function incise(g,d,c,w=1){
  g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(d));
}

function footing(g){
  band(g,66,0,7,granite);
  band(g,64,7,12,slate);
  band(g,59,12,28,granite);
  mirrored(g,()=>{
    etch(g,[[4,7],[12,3],[25,3],[28,7],[25,11],[21,11],[21,8]]);
    etch(g,[[10,8],[15,11],[18,11]]);
    g.save();g.transform(1,-.5,0,1,32,7);
    etch(g,[[0,0],[4,-4],[21,-4],[24,0],[21,4],[4,4],[0,0]]);
    for(const x of [5,12,19])diamond(g,x,0,2.4,1.7,x===12?ice:gold);
    g.restore();
  });
  jewel(g,0,7,6,7,'#a791ff');
  band(g,61,28,31,brass);
  band(g,62,31,36,slate);
  ellipse(g,'#10142ca3',3,-33,50,25);
  band(g,47,36,42,granite);
  band(g,44,42,46,brass);
  band(g,39,46,50,slate);
}

// A helical bronze casting. The back halves disappear inside the stone,
// and the exposed belly of each turn moves down under foreshortening.
function coil(g,start,end){
  function at(f,edge){
    const a=PI*f,r=39+2*f;
    const width=6+3*sin(a);
    return [-cos(a)*r,start+(end-start)*f+19*sin(a)+edge*width];
  }
  function strip(a,b,c){
    const seq=Array.from({length:49},(_,i)=>i/48);
    polygon(g,c,seq.map(f=>at(f,a)).concat(seq.reverse().map(f=>at(f,b))));
  }
  for(let i=1;i<13;i++){
    const f=i/14;
    const crest=[at(f-.035,-.62),at(f-.025,-1.7),at(f+.045,-.54)];
    polygon(g,gold,crest);outline(g,crest,ink,1.2);
  }
  strip(-1.2,1.25,ink);
  strip(-.91,1.02,'#805237');
  strip(-.91,.65,tint(g,-42,0,42,0,'#845438','#ffdd87','#b67c3c','#653839','#eeb971'));
  strip(-.85,-.69,ivory);
  strip(.19,.83,'#f7ce86');
  strip(.15,.29,'#46273e');
  for(let i=1;i<21;i++){
    const f=i/21;
    line(g,[at(f,-.68),at(f-.017,-.27),at(f,.2)],'#593449',1.25);
    line(g,[at(f,.23),at(f+.011,.84)],'#915a41',1.4);
  }
}

// The carved neck emerges from behind the top band and looks inwards.
function dragon(g){
  const lacquer=tint(g,-40,-31,8,15,'#604236','#f8cb75','#9b6141','#f7c873');
  for(const strand of [
    'M-6 -13Q-26 -23 -49 -12L-38 -11L-54 -3Q-32 -10 -22 1L-4 4Z',
    'M-7 -6Q-23 -12 -43 0L-31 2L-41 13Q-26 4 -14 10L2 3Z',
    'M-10 0Q-24 2 -32 20L-20 13L-22 23L2 7Z'
  ])relief(g,strand,lacquer);
  relief(g,'M-1 -7L-20 -23L-35 -27L-43 -38L-30 -31L-17 -30L-25 -43L-10 -30L6 -13Z',lacquer);
  incise(g,'M-42 -37L-31 -31L-16 -30L-3 -17',ivory,1.8);
  relief(g,'M-10 5Q-25 -3 -27 -18L-16 -11L-13 -20L-5 -14L8 -21L6 -14L15 -15L13 -10L25 -4L33 -5L38 0L34 7L22 5L10 2L17 9L31 12L35 9L33 16L20 17L10 14L-1 24L0 14L-14 21L-7 10Z',
    tint(g,0,-17,0,19,ivory,'#b67838','#fed589','#9a4f38'),2.3);
  incise(g,'M-24 -14L-16 -7L-9 -10L0 -7L14 -12L11 -8L25 -2L33 -3',ivory,1.5);
  relief(g,'M11 4L25 7L29 4L27 12L19 9Z',ivory,.8);
  relief(g,'M-7 -7L12 -3L9 2L1 2Z',ink);
  incise(g,'M-3 -5L4 -2H8','#b7faff',2.4);
  incise(g,'M30 0L34 1M-12 5L-2 3L-5 11L9 5','#783c39',1.7);
  const beard='M30 3C47 5 39 22 25 27S7 39 16 44Q24 47 24 41';
  incise(g,beard,ink,4);incise(g,beard,gold,1.7);
}

function shaft(g,front,side){
  const top=front?91:197;
  band(g,32,50,top,granite);
  const y=13-top;
  mirrored(g,s=>{
    g.fillStyle=tint(g,17,0,32,0,ink,s===1?'#485177':'#8798bf',ink);
    polygon(g,g.fillStyle,[[17,-36],[17,y],[32,y-8],[32,-44]]);
    etch(g,[[23,-44],[20,-54],[20,y+11],[25,y-1],[28,y+12],[28,-49]]);
    line(g,[[16,-37],[16,y]],s<0?ivory:gold,1.4);
  });
  if(front){
    jewel(g,0,-54,10,18,ice);
  }else{
    g.fillStyle=tint(g,-16,0,16,0,'#1b2140','#0a1230','#242950');
    g.fillRect(-14,y,28,-35-y);
    for(const z of [52,91,130,169]){
      g.save();g.translate(0,-z);
      incise(g,'M0 14V6L-8 1V-7L0 -2L8 -7V-1L0 5V-15','#9e8bba',1.8);
      diamond(g,0,-7,2,4,ice);g.restore();
    }
    g.save();g.scale(side,1);
    coil(g,-55,-98);coil(g,-136,-179);
    g.restore();
  }
  band(g,37,top-8,top-2,brass);
  band(g,43,top-2,top+5,granite);
  band(g,49,top+5,top+14,slate);
  band(g,51,top+14,top+18,brass);
  band(g,52,top+18,top+24,granite);
  band(g,50,top+24,top+28,slate);
  g.save();
  g.translate(side*(front?3:8),front?-63:-145);
  g.scale(front?side*.68:side*1.04,front?.68:1.04);
  dragon(g);
  g.restore();
}

// The tall armature behind the stone and the short front claws share
// a socket but must be drawn on opposite sides of the floating quartz.
function calyx(g){
  ellipse(g,ink,0,0,44,20);
  arc(g,0,0,40,18,0,TAU,gold,2);
  ellipse(g,'#3f4989',0,0,35,15);
  for(let i=0;i<20;i++){
    const a=i*TAU/20;
    diamond(g,36*cos(a),16*sin(a),2,1,ivory);
  }
  mirrored(g,()=>{
    relief(g,'M10 -10Q24 -42 21 -81L31 -65L30 -51L36 -55Q39 -33 23 -7Z',
      tint(g,18,-78,18,-7,'#b0cbf4','#343876','#191d3d'));
    incise(g,'M12 -13Q24 -43 22 -78L30 -65',ice,1.5);
    relief(g,'M26 -2Q42 -33 41 -59L57 -79L53 -53L46 -45L54 -48Q52 -26 35 0Z',
      tint(g,39,-74,39,2,ivory,'#b87739','#633442','#fdcc74','#825237'),2.5);
    incise(g,'M26 -3Q42 -35 42 -58L56 -77',ivory,2);
    incise(g,'M36 -12L46 -36L41 -32L49 -61',ink,2);
    jewel(g,42,-24,3.4,8,ice);
  });
}

function lip(g){
  mirrored(g,()=>{
    relief(g,'M0 27Q14 23 24 7L33 -7L44 -11L49 -26L46 1L38 7L43 7L23 21L13 28Z',
      tint(g,0,-21,0,29,'#bedbff','#4866a7',ink,'#696f9e'));
    incise(g,'M5 25Q17 17 21 10L33 -7L44 -11L49 -24',ivory,1.7);
    incise(g,'M14 25L35 11L28 12L42 -4',gold,1.8);
    scroll(g,33,7,.74);
    etch(g,[[4,28],[11,28],[16,23],[24,23]]);
  });
  relief(g,'M0 2L14 22L0 39L-14 22Z',tint(g,0,3,0,37,ivory,gold,'#583349'),2);
  jewel(g,0,21,8,12,ice);
}

const heights=sockets.map((_,i)=>tipHeight(i));
const seats=[225,225,119,119];
const stones=heights.map((h,i)=>smallSprite(142,h+6,35,g=>{
  g.lineJoin=g.lineCap='round';
  footing(g);shaft(g,i>=2,i%2?-1:1);
  g.save();g.translate(0,-seats[i]);
  if(i>=2)g.scale(1,.68);
  calyx(g);g.restore();
  const rand=randomFrom(738+i);
  g.globalCompositeOperation='source-atop';
  for(let j=0;j<h*6;j++){
    g.fillStyle=j%3?'#080b223f':'#f8f6ff42';
    g.fillRect(rand()*132-66,rand()*h-h+28,.6+rand()*2.2,.5+rand()*.6);
  }
},{density:2}));
const claws=smallSprite(112,32,43,g=>{
  g.lineJoin=g.lineCap='round';lip(g);
},{density:2.5});
const contact=smallSprite(218,53,64,g=>{
  wash(g,8,5,98,53,'#080d2bf7');
  ellipse(g,'#080c23a8',10,10,70,31);
},{density:1});

// Quartz and corona have a common origin at the bowl. Keeping the crown
// separate lets the forward talons occlude the bottom of the crystal.
const quartz=['#444e80','#6452dd','#ce603e'].map((base,i)=>smallSprite(60,110,9,g=>{
  const rim=['#8e9dc2','#b7f8ff','#ffe9a2'][i];
  const refract=['#687ea5','#51bffb','#ffb155'][i];
  const shade=['#282749','#39277f','#942943'][i];
  const core=['#a7b2ca','#f3ffff','#fff8da'][i];
  relief(g,'M0 -105L23 -55L16 -22L0 0L-16 -22L-23 -55Z',
    tint(g,0,-105,0,0,core,refract,base,shade),3.5);
  polygon(g,rim,[[0,-105],[-23,-55],[-9,-49]]);
  polygon(g,shade,[[0,-105],[23,-55],[7,-61]]);
  polygon(g,refract,[[7,-61],[23,-55],[16,-22]]);
  polygon(g,base,[[-23,-55],[-9,-49],[0,0],[-16,-22]]);
  polygon(g,rim,[[-23,-55],[-16,-22],[0,0],[-13,-25]]);
  polygon(g,core,[[0,-92],[6,-61],[0,-21],[-6,-49]]);
  line(g,[[-23,-55],[0,-105],[23,-55],[16,-22],[0,0]],rim,1.6);
  line(g,[[-23,-55],[-9,-49],[7,-61],[23,-55]],rim,1.2);
  line(g,[[0,-105],[-9,-49],[0,0],[7,-61]],core,1);
},{density:2.5}));

const halo=[false,true].map(hot=>smallSprite(202,153,47,g=>{
  wash(g,0,-53,99,99,hot?'#fa773eaf':'#735affcc');
  wash(g,0,-53,46,77,hot?'#ffa840bb':'#5edaffcc');
  wash(g,0,0,50,16,hot?'#ff9d56ba':'#9679ffbf');
  wash(g,0,21,15,20,hot?'#e88845b7':'#6389ffb5');
  mirrored(g,()=>incise(g,'M27 -4Q42 -34 42 -58L56 -76',hot?ivory:ice,1.7));
},{density:1}));

function fork(g,side,t,tone){
  g.beginPath();g.moveTo(0,-105);
  for(let j=1;j<=14;j++){
    const f=j/14,k=sin(f*PI);
    g.lineTo(side*(56*f+5*k*cos(j*54+t*23)),-105+28*f+k*(12*sin(j*86+t*35)-8));
  }
  g.strokeStyle=tone;g.lineWidth=4;g.stroke();
  g.strokeStyle='#fffcf9';g.lineWidth=1.2;g.stroke();
}

export function drawArenaSpire(g,p,t,state,reduced){
  const i=p.socket,seat=seats[i],hot=state.rage>.5;
  const k=(heights[i]-seat)/105;
  const time=reduced?0:t;
  const charge=reduced?0:state.energy[i];
  const fade=state.power*(1-.74*state.focus);
  const glow=fade*Math.min(1,.28+.06*sin(time*2+i)+.7*charge+.24*state.awakening);
  g.save();g.translate(p.x,p.y);
  if(graphics.shadows)contact(g,0,0);
  stones[i](g,0,0);
  if(graphics.light&&glow){
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=glow;
    wash(g,0,4,69,27,hot?'#fd9e5685':'#9076ffa4');
    wash(g,i%2?-11:11,i<2?-147:-65,16,12,hot?'#ffc549':'#86f9ff');
    g.restore();
  }
  g.translate(0,-seat);g.scale(1,k);
  quartz[0](g,0,0);
  if(state.power){
    g.save();g.globalAlpha*=state.power;
    quartz[hot?2:1](g,0,0);g.restore();
  }
  claws(g,0,0);
  if(graphics.light&&glow){
    g.globalCompositeOperation='lighter';
    g.globalAlpha*=glow;halo[Number(hot)](g,0,0);
    if(charge>.36){
      g.globalAlpha*=(charge-.36)/.64;
      diamond(g,0,-105,37,1.9,'#d2eaff');
      diamond(g,0,-105,2.6,32,'#f0ffff');
      for(const s of [-1,1])fork(g,s,time+i,hot?'#ff9a4199':'#657eff99');
    }
  }
  g.restore();
}
