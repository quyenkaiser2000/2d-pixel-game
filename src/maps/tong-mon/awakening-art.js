import {clamp,polygon,randomFrom} from '../../engine/pixels.js';
import {fiveElements} from '../../skills/five-elements.js';
import {arc,contour,diamond,outline,TAU,wash} from './inlay-art.js';

export const awakeningReleaseAt=1.22;
export const awakeningDuration=2.75;
const settle=awakeningDuration-awakeningReleaseAt;

function ease(value) {
  const t=clamp(value,0,1);
  return t*t*(3-2*t);
}

// The profile is committed before age starts. Keep the five seals in balance
// during gathering, reveal the chosen root at release, then follow proximity.
export function ritualFrame(time,reduced,age,profile,distance) {
  const clock=reduced?0:time;
  const primary=profile?.awakened ? profile.primaryId ?? profile.rootIds?.[0] : undefined;
  const color=fiveElements.find(({id})=>id===primary)?.color ?? '#73ffda';
  const near=ease((93-distance)/55);
  const elapsed=(age??0)-awakeningReleaseAt;
  const windup=clamp((age??0)/awakeningReleaseAt,0,1);
  const charge=ease(windup)*(1-ease(elapsed/settle));
  const pulse=ease(elapsed/.16)*(1-ease((elapsed-.16)/1.04));
  const burst=ease(elapsed/.11)*(1-ease((elapsed-.11)/.43));
  // Integrate a linear increase in angular speed. The extra turns are
  // complete at impact and independent of the slower ground and halo rings.
  const spin=reduced?0:2*windup*windup;
  const vortex=reduced?0:ease((windup-.05)/.5)*(1-ease(elapsed/.48));
  const gather=reduced?0:ease((windup-.41)/.59)*(1-ease((elapsed-.68)/(settle-.68)));
  const reveal=age===undefined ? near : ease((elapsed+.46)/.46)*(1-(1-near)*ease((elapsed-.8)/.73));
  const resonance=primary?reveal:0;
  // Add a complete turn instead of multiplying the entire session clock by a changing speed.
  const turns=reduced?0:ease((age??0)/awakeningDuration);
  const lift=reduced?0:Math.sin(clock*1.48)*3.3-10*charge;
  return {clock,reduced,age,primary,color,near,resonance,charge,pulse,turns,lift,spin,vortex,gather,burst};
}

const random=randomFrom(85361);
const sparks=Array.from({length:36},(_,i)=>({
  phase:random()*TAU,delay:random()*.43,life:.44+random()*.58,
  spread:14+random()*63,rise:54+random()*207,hot:i%4===0
}));

// A pair of translucent whorls unfolds behind the stone, leaving the central
// facets and the player's silhouette in front of the brightest light.
function bloom(g,rite,elapsed) {
  const {color,pulse,reduced}=rite;
  const open=reduced?1:ease(elapsed/.45);
  g.save();
  g.globalAlpha=pulse*(reduced ? .27 : .88);
  // Keep the lower petals clear of the two northern seals.
  g.translate(0,-7);
  g.scale(1,.83);
  wash(g,0,0,109,100,'#0c2143b6');
  for(let row=0;row<2;row++) {
    const r=(row?71:91)*(.48+.52*open);
    g.rotate((row ? .5 : 0)*TAU/10+(reduced?0:elapsed*(row?-.48:.21)));
    for(let i=0;i<10;i++) {
      g.rotate(TAU/10);
      g.beginPath();
      g.moveTo(0,-13);
      g.bezierCurveTo(-27,-r*.63,-7,-r*.71,0,-r);
      g.bezierCurveTo(7,-r*.71,27,-r*.63,0,-13);
      g.fillStyle=row?color+'7a':'#22527789';
      g.fill();
      g.strokeStyle=color+'58';
      g.lineWidth=4;
      g.stroke();
      g.strokeStyle=row?'#fff6c0':color;
      g.lineWidth=row?1.25:1.6;
      g.stroke();
      diamond(g,0,6-r,2.1,4.6,'#fffbd0');
      if(!row) {
        diamond(g,0,14-r,3,8,color);
        diamond(g,0,17-r,1,5,'#fffee3');
      }
    }
  }
  g.restore();
}

export function drawAwakeningSky(g,x,y,rite) {
  const {age,color,lift,pulse,reduced}=rite;
  if(!pulse) return;
  const elapsed=age-awakeningReleaseAt;
  const height=reduced?208:35+500*(1-(1-clamp(elapsed/.55,0,1))**3);
  const width=6+13*pulse;
  g.save();
  g.translate(x,y-74+lift);
  g.lineJoin=g.lineCap='round';
  g.globalAlpha=pulse*(reduced ? .36 : 1);
  const light=g.createLinearGradient(-64,0,64,0);
  for(const [t,a] of [[0,'00'],[.30,'32'],[.5,'dd'],[.70,'32'],[1,'00']]) light.addColorStop(t,color+a);
  g.fillStyle=light;
  g.fillRect(-64,-height,128,height);
  for(const [w,c] of [[1.35,color+'80'],[.76,color],[.38,'#fff8d6'],[.15,'#fff']]) {
    const r=w*width;
    polygon(g,c,[[-r,0],[-r*.45,-height],[r*.45,-height],[r,0]]);
  }
  if(!reduced) {
    // Once the five streams merge the column carries only the chosen root.
    for(let i=0;i<fiveElements.length;i++) {
      const points=[];
      for(let dy=0;dy<height;dy+=7) {
        const angle=dy*.046-elapsed*10+i*TAU/5;
        points.push([Math.sin(angle)*(width*1.5+dy*.033),-dy]);
      }
      contour(g,points);
      g.strokeStyle=color+'4a';
      g.lineWidth=4.5;
      g.stroke();
      g.strokeStyle=i%2 ? '#fffde4ce' : color;
      g.lineWidth=1.5;
      g.stroke();
    }
    for(let i=0;i<3;i++) {
      const t=(elapsed-.12*i)/.75;
      if(t<=0 || t>=1) continue;
      const r=25+42*t;
      g.globalAlpha=Math.sin(t*Math.PI)*pulse;
      arc(g,0,-height*t,r,r*.22,0,TAU,color,2.5);
      arc(g,0,-height*t-1,r,r*.22,0,Math.PI,'#fffce1',1.1);
    }
    g.globalAlpha=pulse;
    wash(g,0,-height,64,32,color+'c0');
    diamond(g,0,-height,48,3,'#fffbdf');
    diamond(g,0,-height,6,24,'#fff');
  }
  bloom(g,rite,elapsed);
  if(!reduced) for(const s of sparks) {
    const t=(elapsed-s.delay)/s.life;
    if(t<=0 || t>=1) continue;
    const u=s.spread*Math.sin(s.phase+t*2)*(.65+.35*t);
    const v=8-s.rise*t*(.36+.64*t);
    g.globalAlpha=Math.sin(t*Math.PI);
    diamond(g,u,v,1.7,2+t*3,s.hot?'#fffce4':color);
    diamond(g,u,v,.7,1.9,'#fff');
  }
  g.restore();
}

// The last motes break into the same shapes as the selected seal. Leaves
// flutter, sparks climb, and the heavier earth fragments settle again.
function rootMotes(g,{primary,color},x,y,t) {
  for(let i=0;i<12;i++) {
    const a=i*TAU/12,side=Math.cos(a),lift=23+9*(i%3);
    let rise=lift*t,drift=0,angle=a;
    if(primary==='tho') rise*=3.5*(1-t);
    if(primary==='moc') drift=5*Math.sin(7*t+a);
    if(primary==='hoa') {rise*=1.6;angle=.3*Math.sin(a+t*6);}
    if(primary==='thuy') {rise*=2*(1-t*.75);angle=side*(1-t);}
    g.save();
    g.translate(x+side*(14+17*t)+drift,y+Math.sin(a)*9-rise);
    g.rotate(angle);
    if(primary==='moc') {
      g.rotate(t*3);
      g.beginPath();
      g.moveTo(-1,4);
      g.bezierCurveTo(-5,-1,1,-2,2,-5);
      g.bezierCurveTo(4,0,3,3,-1,4);
      g.fillStyle=color;g.fill();
      outline(g,[[-1,4],[1,-2]],'#fffdd3',.8,false);
    } else if(primary==='tho') {
      polygon(g,color,[[-3,2],[-2,-3],[1,-4],[3,0],[1,3]]);
      polygon(g,'#ffedac',[[-3,2],[-2,-3],[1,-4],[0,0]]);
    } else if(primary==='kim') {
      diamond(g,0,0,4,1,color);
      diamond(g,0,0,1,5,'#fffde8');
    } else if(primary==='hoa') {
      g.beginPath();
      g.moveTo(0,-6);
      g.bezierCurveTo(3,0,2,3,0,3);
      g.bezierCurveTo(-4,3,-3,-1,-2,-2);
      g.quadraticCurveTo(-1,2,0,-6);
      g.fillStyle=color;g.fill();
      diamond(g,0,1,1.15,2.5,'#fff9a2');
    } else {
      g.beginPath();
      g.moveTo(0,-6);
      g.bezierCurveTo(-3.7,3,3.7,3,0,-6);
      g.fillStyle=color;g.fill();
      diamond(g,0,-1,.85,1.8,'#fffdd6');
    }
    g.restore();
  }
}

// The last spark comes back down from the heart of the stone to the character.
export function drawAwakeningReturn(g,x,y,hero,rite) {
  const {age,lift,reduced,color}=rite;
  const t=(age-awakeningReleaseAt-.43)/(settle-.43);
  if(t<=0 || t>=1) return;
  const u=hero.x,v=hero.y-(hero.jumpHeight??0);
  g.save();
  if(!reduced) {
    const end=ease(t/.72);
    const sourceY=y-74+lift;
    const point=p=>[x+(u-x)*p+32*Math.sin(p*Math.PI),sourceY+(v-22-sourceY)*p];
    const trail=[];
    for(let i=0;i<=12;i++) trail.push(point(Math.max(0,end-(12-i)*.03)));
    g.globalAlpha=ease(t/.16)*(1-ease((t-.52)/.24));
    g.lineCap='round';
    contour(g,trail);
    g.strokeStyle=color+'93';g.lineWidth=4;g.stroke();
    g.strokeStyle='#fffedf';g.lineWidth=1.15;g.stroke();
    const [px,py]=point(end);
    wash(g,px,py,17,17,color);
    diamond(g,px,py,3.5,6,'#fffadf');
  }
  const arrived=ease((t-.51)/.18)*(1-ease((t-.71)/.29));
  if(arrived>0) {
    g.globalAlpha=arrived*(reduced ? .46 : .92);
    const r=reduced?22:10+25*ease((t-.51)/.49);
    g.globalCompositeOperation='lighter';
    wash(g,u,v-20,29,34,color+'74');
    g.globalCompositeOperation='source-over';
    arc(g,u,v,r,r*.39,0,Math.PI,color,1.7);
    arc(g,u,v,r-3,r*.39-1.5,0,Math.PI,'#fffde4',.8);
    if(!reduced) rootMotes(g,rite,u,v,(t-.51)/.49);
  }
  g.restore();
}
