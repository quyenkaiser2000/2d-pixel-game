import {canvas,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {fiveElements} from '../../skills/five-elements.js';
import {arc,diamond,outline,path,TAU,wash} from './inlay-art.js';
import {jewel} from './seal-stone-art.js';
import {elementMark} from './ritual-array.js';

const mint='#80ffda',ivory='#fff6c4',ink='#09243b';
const tip=[0,-52],foot=[0,50];
const random=randomFrom(14077);
const dust=Array.from({length:19},()=>({
  side:random()<.5?-1:1,reach:19+random()*40,phase:random(),rate:.13+.18*random()
}));

// Backlit quartz cut along a long axis. Narrow edge facets catch the sky;
// the central faces are darker so the spirit mark is legible at low zoom.
function crystal(g) {
  const shell=[tip,[18,-26],[23,3],[15,24],foot,[-15,24],[-23,3],[-18,-26]];
  const glass=g.createLinearGradient(0,-52,0,50);
  for(const [t,c] of [[0,'#f2ffdb'],[.22,'#68ffd0'],[.48,'#1ba99e'],[.69,'#1f7896'],[.9,'#48efd1'],[1,'#faffdf']])
    glass.addColorStop(t,c);
  outline(g,shell,'#123441',3);
  polygon(g,glass,shell);
  for(const s of [-1,1]) {
    g.save();
    g.scale(s,1);
    const lit=s===-1;
    const shoulder=[18,-26],wide=[23,3],base=[15,24],ridge=[10,-18],belt=[14,5],low=[8,25];
    polygon(g,lit?'#caffe9':'#4adac1',[tip,shoulder,ridge]);
    polygon(g,lit?'#2bd6b6':'#107b8d',[ridge,shoulder,wide]);
    polygon(g,lit?'#cbffe9':'#58ffe1',[ridge,wide,belt]);
    polygon(g,lit?'#30aace':'#19629a',[belt,wide,base]);
    polygon(g,lit?'#46c7de':'#52f7dc',[belt,base,low]);
    polygon(g,lit?'#92ffdf':'#149ba9',[low,base,foot]);
    polygon(g,lit?'#fffeb376':'#06546f77',[tip,ridge,[0,-5]]);
    polygon(g,lit?'#4efbdd59':'#06295452',[ridge,belt,[0,1]]);
    polygon(g,lit?'#022b5959':'#41fbbda0',[belt,low,[0,34]]);
    polygon(g,lit?'#5cfbdf':'#2c92bb',[low,foot,[0,33]]);
    outline(g,[tip,ridge,belt,low,foot],lit?'#e3fff3':'#80ffef',.85,false);
    outline(g,[shoulder,ridge,wide,base,foot],'#ebffd8aa',.9,false);
    outline(g,[tip,shoulder,wide,base,foot],lit?'#ffffe9':'#c0fff7',1.6,false);
    polygon(g,'#f9fff8b9',[[3,-46],[15,-28],[15,-23]]);
    polygon(g,'#c1fff378',[[20,-11],[21,2],[16,12]]);
    g.restore();
  }
  // Minute inclusions follow the long cleavages, confined to the glass.
  g.save();
  path(g,shell);
  g.clip();
  for(let i=0;i<230;i++) {
    const x=random()*46-23,y=random()*102-52;
    const l=random()**4*8+1;
    polygon(g,i%3?'#e3fff735':'#04436347',[[x,y],[x+1.4,y+.7],[x+.55*l*Math.sign(x),y+(y>0?-l:l)]]);
  }
  for(const side of [-1,1]) {
    g.scale(side,1);
    polygon(g,'#f1ffdb6e',[[0,-42],[12,-24],[7,-29],[4,-20]]);
    polygon(g,'#e4fffc61',[[20,-22],[14,-2],[6,4],[12,-7]]);
    polygon(g,'#0542625c',[[20,-22],[14,-2],[23,-7]]);
    polygon(g,'#80ffddab',[[8,23],[15,8],[21,5],[14,17]]);
    polygon(g,'#ffffff9a',[[4,39],[14,21],[8,36]]);
    g.scale(side,1);
  }
  g.restore();
  outline(g,[tip,[0,-25]],'#ffffd4',1,false);
  wash(g,0,0,14,24,'#06193690');
  // Gilt cloud prongs cup the lower facets without crossing the core.
  const metal=g.createLinearGradient(0,1,0,42);
  for(const [t,c] of [[0,'#ffffcc'],[.43,'#e6a448'],[.57,'#fff6b6'],[.8,'#ba702f'],[1,'#ffe7a1']])
    metal.addColorStop(t,c);
  for(const s of [-1,1]) {
    g.save();
    g.scale(s,1);
    g.beginPath();
    g.moveTo(0,39);
    g.bezierCurveTo(5,24,26,24,26,2);
    g.bezierCurveTo(30,10,27,18,22,22);
    g.bezierCurveTo(18,26,10,26,0,39);
    g.fillStyle='#103049';g.fill();
    g.beginPath();
    g.moveTo(0,39);
    g.bezierCurveTo(7,24,26,24,26,2);
    g.bezierCurveTo(33,25,12,27,0,39);
    g.moveTo(4,32);
    g.bezierCurveTo(10,23,6,14,13,14);
    g.bezierCurveTo(19,14,16,21,13,18);
    for(const [w,c] of [[3.3,ink],[1.6,metal]]) {
      g.strokeStyle=c;g.lineWidth=w;g.stroke();
    }
    jewel(g,19,22,2.6,3.7,mint);
    g.restore();
  }
  jewel(g,0,36,3.4,5.6,mint);
  for(const [w,h,c] of [[11,24,ink],[9.5,21.5,metal],[8.5,19,'#0d505b'],[6.8,15,'#092541']])
    diamond(g,0,-1,w,h,c);
  diamond(g,0,-23,1.6,3.3,ivory);
}

// Fixed carving and glass are painted once, at the game's high pixel density.
let cutGlass;
function glassSprite() {
  if(!cutGlass) {
    cutGlass=canvas(192,336);
    const g=cutGlass.getContext('2d');
    g.setTransform(3,0,0,3,96,168);
    g.lineJoin=g.lineCap='round';
    crystal(g);
  }
  return cutGlass;
}

function star(g,x,y,size,color) {
  diamond(g,x,y,size,.78,color);
  diamond(g,x,y,.85,size*1.45,color);
  diamond(g,x,y,1.35,1.6,'#fff');
}

function nimbus(g,{clock,near,charge,pulse,turns,reduced}) {
  g.save();
  // Keep the glow close to the quartz and the five orbit paths in contrast.
  wash(g,0,0,69,63,'#08173288');
  g.globalCompositeOperation='lighter';
  g.globalAlpha=(.67+.06*Math.sin(clock*1.9)+near*.04)*(1-pulse*.6);
  wash(g,0,-2,57,68,'#36f6d56b');
  wash(g,0,-3,38,63,'#52ffdcb0');
  wash(g,0,-40,15,32,'#a2ffda79');
  g.restore();
  const radius=43+(reduced?0:charge*5+pulse*6);
  g.save();
  g.rotate(clock*.105-TAU*turns);
  g.globalAlpha=.54+near*.11+charge*.18;
  for(let i=0;i<8;i++) {
    g.rotate(TAU/8);
    arc(g,0,0,radius,radius,.07,.71,ink,2.5);
    arc(g,0,0,radius,radius,.07,.71,'#ffea9f',1.3);
    arc(g,0,0,radius-4,radius-4,.14,.64,'#b3ffe9',1.1);
    for(let k=1;k<=3;k++) {
      const a=k*TAU/32,c=Math.cos(a),s=Math.sin(a);
      outline(g,[[radius*c,radius*s],[(radius+(k===2?3:1.6))*c,(radius+(k===2?3:1.6))*s]],ivory,.95,false);
    }
    diamond(g,radius,0,4.6,2.6,'#ffe4a2');
    diamond(g,radius,0,2.9,1.5,'#157a78');
    diamond(g,radius,0,1.6,.92,'#fffddb');
  }
  g.restore();
}

function heart(g,rite) {
  const {color,clock,charge,pulse,resonance,primary}=rite;
  const beat=.5+.5*Math.sin(clock*2.1);
  g.drawImage(glassSprite(),-32,-56,64,112);
  g.save();
  // Screen preserves the differences between the palest facets at full charge.
  g.globalCompositeOperation='screen';
  g.globalAlpha=.46+.12*beat+.17*charge;
  wash(g,0,-45,15,23,'#baffdfc8');
  wash(g,-7,-26,18,23,'#6affbdac');
  wash(g,8,22,18,22,'#43ede694');
  wash(g,0,43,13,19,'#77ffddc4');
  g.globalCompositeOperation='source-over';
  g.globalAlpha=1;
  const size=5+.5*beat+charge*1.4;
  diamond(g,0,-1,size,13,mint);
  diamond(g,0,-1,2.8,8,'#ffffea');
  g.globalCompositeOperation='lighter';
  wash(g,0,-1,13,24,'#7bffcb7d');
  wash(g,-13,-15,10,15,'#43ffb352');
  wash(g,12,15,8,16,'#31feb071');
  if(pulse) {
    g.globalAlpha=pulse;
    wash(g,0,-1,34,58,color+'af');
    g.globalAlpha=1;
  }
  star(g,0,-1,8+pulse*11,'#ffffde');
  star(g,0,-52,2.5+beat,ivory);
  for(const [i,[x,y]] of [[-15,-28],[10,-17],[0,-52],[18,22],[-11,6]].entries()) {
    const gleam=(.5+.5*Math.sin(clock*2.3+i*2.6))**6;
    if(gleam<.05) continue;
    g.globalAlpha=gleam;
    star(g,x,y,3+gleam*2,'#ffffef');
  }
  if(resonance) {
    g.globalCompositeOperation='source-over';
    g.globalAlpha=resonance;
    wash(g,0,-1,26,38,color+'43');
    diamond(g,0,-1,11,21,ink);
    diamond(g,0,-1,10,19,color);
    diamond(g,0,-1,8.5,16,ink);
    wash(g,0,-1,8,14,color+'85');
    g.translate(0,-1);
    g.scale(1.02,1.14);
    elementMark(g,primary,color);
  }
  g.restore();
}

// Each stream has a coloured core and a deeper outer edge. Their projections
// leave a gap across the centre of the crystal for the selected root mark.
const streams={
  moc: {radius:43,y:-34,depth:10,tilt:-.20,rate:1.16,core:'#59ff99',edge:'#029979'},
  hoa: {radius:52,y:-26,depth:12,tilt: .18,rate:1.02,core:'#ff5344',edge:'#cb1958'},
  tho: {radius:57,y: -2,depth:16,tilt:-.22,rate:1.11,core:'#ffab46',edge:'#b65a27'},
  kim: {radius:51,y:  8,depth:15,tilt: .16,rate: .98,core:'#fff299',edge:'#f3b947'},
  thuy:{radius:43,y: 19,depth:12,tilt:-.13,rate:1.06,core:'#49cfff',edge:'#3953ed'}
};

// Trace both edges along the projected normals. Width and colour follow
// distance from the head, even where the trail turns back on itself.
function ribbon(g,samples,width,offset,color) {
  g.beginPath();
  for(const sign of [1,-1]) {
    let lastX,lastY;
    for(let k=0;k<samples.length;k++) {
      const p=samples[sign>0?k:samples.length-1-k];
      const d=p.curl*offset+sign*width*p.width;
      const x=p.x+p.nx*d,y=p.y+p.ny*d;
      if(k===0) g.lineTo(x,y);
      else g.quadraticCurveTo(lastX,lastY,(lastX+x)/2,(lastY+y)/2);
      lastX=x;lastY=y;
    }
    g.lineTo(lastX,lastY);
  }
  g.closePath();
  g.fillStyle=color;
  g.fill();
}

function orbits(g,rite,front) {
  const {clock,spin,charge,pulse,reduced,resonance,primary,gather,vortex}=rite;
  if(gather===1) return;
  // Tilt the five paths into a common plane before they fold in. On the
  // return the streams form again on their original paths, without rewinding.
  const plane=1-vortex;
  const inward=vortex>0?gather:0;
  const strength=reduced ? 1-.78*pulse : plane===1 ? 1-gather : 1;
  const scale=Math.sqrt(1-inward*inward);
  // Let the tail lag behind the head. Both radii reach zero together,
  // keeping all five coloured trails legible until the last tight turn.
  const inner=54*vortex*(1-inward)*(1-.84*inward);
  const sweep=68*vortex*(1-inward**3)-inner;
  for(const [i,{id,color}] of fiveElements.entries()) {
    const {radius,y,depth,tilt,rate,core,edge}=streams[id];
    const selected=id===primary?resonance:0;
    const phase=clock*rate+i*2.37;
    const head=(clock*1.06+i*TAU/5+spin*TAU+.55+.22*plane*Math.sin(phase*.77+i))%TAU;
    const length=2.18+.08*Math.cos(phase)+vortex*.57;
    // The trail spans less than half a turn, so it crosses the depth plane
    // at most once. Both halves share the exact position at that crossing.
    const headInFront=plane===0 || head<Math.PI;
    const split=plane===0?1:Math.min(1,(head%Math.PI)/length);
    const start=front===headInFront?0:split,end=front===headInFront?split:1;
    if(start===1) continue;
    const rx=radius*plane,ry=depth*plane;
    const point=t=>{
      const a=head-length*t,c=Math.cos(a),s=Math.sin(a);
      const r=inner+sweep*t;
      // Compress the strands at the turns, where the ellipse curves more
      // tightly than the width of the plume. Fan out again over the faces.
      const drift=vortex*sweep/(length*(r+1));
      const nx=(.42*plane+vortex)*c-drift*s,ny=s+drift*c;
      const n=Math.hypot(nx+.08*plane*c,ny);
      const wave=phase*1.9+7*t;
      return {
        x:(rx+r)*c, y:(ry+r)*s+plane*(1.6*Math.sin(phase+2*a)+t*2*s*s*Math.sin(wave)),
        nx:nx/n,ny:ny/n,
        width:(1-t)*(.93+.15*Math.sin(wave)),
        curl:scale*Math.sin(t*Math.PI)*(2.3+1.9*Math.sin(wave))*(.38+.62*s*s)
      };
    };
    g.save();
    g.globalAlpha*=strength;
    g.translate(0,(y+1.8*Math.sin(phase*.87))*plane-vortex);
    g.rotate((tilt+.07*Math.sin(clock*.51+i))*plane);
    const width=(1+selected*.20+charge*.12)*scale;
    const samples=[point(start)];
    if(end>start) {
      for(let k=Math.floor(start*28)+1;k<end*28;k++) samples.push(point(k/28));
      samples.push(point(end));
      ribbon(g,samples,5.6*width,0,core+'46');
      ribbon(g,samples,2.95*width,0,edge+'d0');
      ribbon(g,samples,2.28*width,0,core+'ea');
      ribbon(g,samples,.81*width,.23,'#fffcebdb');
      ribbon(g,samples,.91*width,-1.23,color+'cc');
      ribbon(g,samples,.69*width,1.46,core+'da');
    }
    for(let j=0;j<5;j++) {
      const t=((clock*.69+j/5+i*.37)%1)*.88;
      if(t<start || t>=end) continue;
      const p=point(t);
      const side=j%2?1:-1;
      const drift=side*(2+t*(8+j))*scale;
      const size=(1.45-.1*j)*Math.sin(t*Math.PI/.88)*scale;
      diamond(g,p.x+p.nx*drift,p.y+p.ny*drift,size,size*1.55,j%2?color:core);
    }
    if(front===headInFront) {
      const {x:u,y:v}=samples[0];
      const size=(2.4+selected*.65+charge*.45+.19*Math.sin(phase*2.6))*scale;
      wash(g,u,v,15*scale,13*scale,core);
      g.translate(u,v);
      g.rotate(Math.atan2((ry+inner)*Math.cos(head)+plane*3.2*Math.cos(phase+2*head)-sweep*Math.sin(head)/length,
        -(rx+inner)*Math.sin(head)-sweep*Math.cos(head)/length));
      ellipse(g,edge,0,0,size*1.8,size*1.51);
      ellipse(g,core,0,0,size*1.55,size*1.27);
      ellipse(g,'#fffde5',.5,0,size*.92,size*.62);
      if(scale>.3) star(g,.5,0,size*(1.13+.36*Math.cos(phase*3)),'#fff9d6');
    }
    g.restore();
  }
}

function releaseLight(g,{color,primary,gather,vortex,burst,pulse,reduced}) {
  const focus=gather*vortex;
  if(!focus && !burst) return;
  const {core,edge}=streams[primary]??{core:color,edge:color};
  g.save();
  g.translate(0,-1);
  if(reduced) {
    g.globalAlpha=burst*.42;
    wash(g,0,0,33,47,core);
    g.restore();
    return;
  }
  // Compress the last of the five colours into a pinpoint before the
  // selected colour travels across the facets and into the sky.
  const heat=focus**8*(1-pulse);
  g.globalAlpha=heat;
  wash(g,0,0,20,20,color);
  star(g,0,0,5+heat*5,'#ffffe8');
  if(burst) {
    const radius=13+67*(1-vortex);
    g.globalAlpha=burst;
    wash(g,0,0,69,70,edge);
    wash(g,0,0,45,53,core);
    arc(g,0,0,radius,radius,0,TAU,core+'70',4.5);
    arc(g,0,0,radius,radius,0,TAU,color,1.2);
    g.save();
    g.rotate((1-vortex)*1.4);
    for(let i=0;i<5;i++) {
      g.rotate(TAU/5);
      arc(g,0,0,radius,radius,-.48,0,'#fffad9',1.4);
      diamond(g,radius,0,3.2,5.5,'#fffde2');
      wash(g,radius,0,11,12,core+'cc');
    }
    g.restore();
    g.globalCompositeOperation='screen';
    wash(g,0,0,52,54,core);
    wash(g,0,0,19,19,'#fffff2');
    diamond(g,0,0,69*burst,2.2,'#fffee5');
    diamond(g,0,0,2,41*burst,'#fffee5');
  }
  g.restore();
}

function suspension(g,rite) {
  const {lift,clock,charge,pulse,color,resonance}=rite;
  const top=-24+lift,mid=(top+5)*.5;
  wash(g,0,mid,11+charge*6,8-mid,'#54ffca98');
  diamond(g,0,mid,1+charge*1.8,5-mid,'#e4fff7');
  for(const side of [-1,1]) {
    const bend=side*(5+charge*4);
    g.beginPath();
    g.moveTo(0,5);
    g.bezierCurveTo(bend,0,bend,mid,0,top);
    g.strokeStyle='#a6ffdaac';g.lineWidth=1;g.stroke();
  }
  for(let i=0;i<3;i++) {
    const t=(clock*.63+i/3)%1;
    diamond(g,0,5+(top-5)*t,2.4*Math.sin(t*Math.PI),2.2,'#ffffe9');
  }
  wash(g,0,top,9,8,'#adffdcbb');
  if(resonance) {
    g.save();
    g.globalAlpha=resonance;
    wash(g,0,mid,8+9*pulse,7-mid,color+'c7');
    g.restore();
  }
}

function paintStone(g,x,y,rite) {
  const {clock,lift,charge,reduced,vortex}=rite;
  g.save();
  g.translate(x,y);
  g.imageSmoothingEnabled=true;
  g.lineJoin=g.lineCap='round';
  suspension(g,rite);
  g.translate(0,-74+lift);
  nimbus(g,rite);
  // As the orbital planes turn towards the viewer, bring their far halves
  // in front of the glass before the spiral becomes smaller than the stone.
  const forward=Math.max(0,(vortex-.65)/.35);
  if(forward<1) {
    g.globalAlpha=1-forward;
    orbits(g,rite,false);
    g.globalAlpha=1;
  }
  heart(g,rite);
  if(charge) {
    g.globalCompositeOperation='screen';
    g.globalAlpha=charge*(reduced ? .25 : .52);
    wash(g,0,-43,23,34,'#8bffe8');
    wash(g,0,36,25,22,rite.color);
    g.globalCompositeOperation='source-over';
    g.globalAlpha=1;
  }
  if(forward>0 && forward<1) {
    g.globalAlpha=forward;
    orbits(g,rite,false);
    g.globalAlpha=1;
  }
  orbits(g,rite,true);
  releaseLight(g,rite);
  if(!reduced) for(const {phase,side,reach,rate} of dust) {
    const life=(clock*rate+phase)%1;
    const u=side*(reach+6*Math.sin(life*TAU+phase)),v=56-114*life;
    g.globalAlpha=Math.sin(life*Math.PI)**2;
    diamond(g,u,v,1,1.4+charge*1.3,phase>.45?mint:ivory);
  }
  g.restore();
}

// Flatten the light, trails and quartz together only while the hero is behind
// them. Fading each overlapping facet separately would still hide the player.
let veil;
export function drawSpiritStone(g,x,y,rite,cover=0) {
  if(!cover) return paintStone(g,x,y,rite);
  veil??=canvas(384,384);
  const layer=veil.getContext('2d');
  layer.setTransform(2,0,0,2,192,336);
  layer.clearRect(-96,-168,192,192);
  paintStone(layer,0,0,rite);
  g.save();
  g.globalAlpha*=1-cover*.73;
  g.imageSmoothingEnabled=true;
  g.drawImage(veil,x-96,y-168,192,192);
  g.restore();
}
