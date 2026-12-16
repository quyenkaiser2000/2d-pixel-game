import {ellipse,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,wash} from './inlay-art.js';
import {swordRunoffX} from './island-layout.js';
import {swordPalette} from './van-kiem-palette.js';

const {ice}=swordPalette;
const phase=t=>t-Math.floor(t);
const rng=randomFrom(5091);
const foam=Array.from({length:17},(_,i)=>({
  offset:rng(),rate:1.6+rng()*.68,
  dx:(i%2?-1:1)*(5+rng()*7),dy:rng()*4-1,lift:2+rng()*4
}));
const currents=Array.from({length:18},()=>({
  offset:rng(),lane:rng()*7.4-3.7,speed:25+rng()*19,tail:1.6+rng()*4.4
}));

// The feeder curves across the hillside. Follow its centre at both ends
// of each streak so the pale threads stay inside the stone lining.
function runoff(g,source,t) {
  const start=source.pool.y+4,span=source.edge-start-1;
  const alpha=g.globalAlpha;
  for(const {offset,lane,speed,tail} of currents) {
    const age=phase(t*speed/span+offset);
    const y=start+span*age*(.75+.25*age);
    const y0=Math.max(start,y-tail*(.7+age*.6));
    const x=swordRunoffX(source,y)+lane;
    g.globalAlpha=alpha*Math.sin(Math.PI*age)*.84;
    g.beginPath();
    g.moveTo(swordRunoffX(source,y0)+lane,y0);
    g.lineTo(x,y);
    g.strokeStyle=offset<.4?'#73c4ff':'#bceeff';
    g.lineWidth=offset<.4?1.45:.8;
    g.stroke();
    g.fillStyle='#ecffff';
    g.fillRect(x-.6,y-1,1.2,1);
  }
  g.globalAlpha=alpha;
}

// A short free jet. The sheet contracts as it accelerates out of the
// carved mouth. Pressure changes displace only the middle of the column.
function jet(g,h,t) {
  const bend=.43*Math.sin(6.2*t)+.24*Math.sin(8.9*t);
  const neck=1.15+.4*Math.sin(t*8.3);
  g.beginPath();
  g.moveTo(-3.3,0);
  g.quadraticCurveTo(-neck+bend,h*.6,-2.7,h);
  g.lineTo(3.1,h);
  g.quadraticCurveTo(neck+bend,h*.45,3.2,0);
  g.fillStyle='#56a9dc';
  g.fill();
  g.beginPath();
  g.moveTo(-2.4,0);
  g.quadraticCurveTo(bend,h*.65,-1.8,h);
  g.strokeStyle='#b7f4ff';
  g.lineWidth=1.25;
  g.stroke();
  ellipse(g,'#e8ffff',0,.25,3.2,.85);
  const alpha=g.globalAlpha;
  for(let i=0;i<6;i++) {
    const age=phase(t*(2.9+i*.13)+i*.39);
    const y=h*age*(.36+.64*age),x=bend*age*(1-age)*2+(i%3-1)*1.6;
    g.globalAlpha=alpha*Math.sin(Math.PI*age);
    g.fillStyle=i%2?'#fbffff':ice;
    g.fillRect(x-.5,y,.95,1+age*2.8);
  }
  g.globalAlpha=alpha;
}

function spray(g,t) {
  const alpha=g.globalAlpha;
  for(let i=0;i<foam.length*graphics.particles/100;i++) {
    const {offset,rate,dx,dy,lift}=foam[i];
    const age=phase(t*rate+offset);
    if(age<.69) {
      const a=age/.69;
      g.globalAlpha=alpha*Math.min(1,a*6,(1-a)*7);
      g.fillStyle=i%3?'#eaffff':ice;
      g.fillRect(dx*a-.55,a*dy-4*lift*a*(1-a)-1,1.1,1+Math.abs(2*a-1)*.66);
    } else {
      const a=(age-.69)/.31;
      g.globalAlpha=alpha*Math.min(1,a*6)*(1-a);
      arc(g,dx,dy,.9+2.6*a,.45+a,.08,3.02,'#d5f8ff',.78);
      g.globalAlpha=alpha;
    }
  }
}

export function drawSwordSpout(g,{x,y,source},time,reduced) {
  const t=(reduced?0:time)+x*.037;
  const {pool}=source;
  const h=pool.y-y,alpha=g.globalAlpha;
  g.save();
  if(!reduced) runoff(g,source,t);
  g.translate(x,y);
  if(graphics.light) {
    wash(g,0,h-2,23,15,'#66d6ffa0');
    wash(g,0,h,13,5,'#a4fdffbc');
  }
  for(let i=0;i<3;i++) {
    const a=phase(t*.91+i/3),r=4+a*(pool.rx-6);
    g.globalAlpha=alpha*Math.sin(Math.PI*a);
    arc(g,0,h,r,r*.39,.12,3.04,'#aadfff',.83);
    arc(g,0,h,r,r*.39,3.42,5.77,'#66c0ff',.68);
  }
  g.globalAlpha=alpha;
  jet(g,h,t);
  for(let i=0;i<7;i++) {
    const a=phase(t*(2.2+.4*Math.cos(i))+i*.61);
    const u=Math.sin(i*9.3)*a*6.5,v=h-3*Math.sin(a*Math.PI);
    g.globalAlpha=alpha*Math.sin(Math.PI*a);
    ellipse(g,i%2?'#a7eeff':'#f8ffff',u,v,2-a,1.1+a*.5);
  }
  g.globalAlpha=alpha;
  const r=6+.42*Math.sin(11*t);
  ellipse(g,'#82dcff',0,h,r,2.2);
  ellipse(g,'#efffff',-.5,h-.6,r*.68,1.36);
  if(!reduced) {
    g.translate(0,h);
    spray(g,t);
  }
  g.restore();
}
