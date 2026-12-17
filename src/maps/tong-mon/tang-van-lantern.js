import {canvas,clamp,ellipse,polygon} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {diamond,outline,wash} from './inlay-art.js';
import {stoneCourse,jewel} from './seal-stone-art.js';

const basalt=['#393451','#625579','#29253f','#888299','#d4bfd3'];
const silver=['#837794','#b2a5c4','#514963','#c1b5c3','#fff0ca'];
const bronze=['#b07946','#facb7a','#804434','#ebad58','#fff1ae'];
const ink='#1c152f',gold='#edbc74';
const trace=(g,points,tone,w)=>outline(g,points,tone,w,false);
let lantern;

function model() {
  const art=canvas(96,216),g=art.getContext('2d');
  g.setTransform(3,0,0,3,48,192);
  g.lineJoin='round';
  for(const [r,d,lo,hi,p] of [[10,8,0,3,basalt],[9,7,3,5,silver],[7,6,5,8,basalt],
    [6.4,5,8,9,bronze],[5,4,9,24,basalt],[6,5,24,26,silver],[9,6,26,29,basalt],
    [9.6,7,29,30,bronze]]) stoneCourse(g,0,r,d,Math.min(d-1,3),lo,hi,p);
  trace(g,[[0,-9],[0,-22]],ink,4.8);
  jewel(g,0,-14.8,1.7,4.1,'#b287fa');

  // Translucent paper wraps the octagonal cage. The narrow returns sit
  // behind its front panel, with copper rails following the same footprint.
  const silk=g.createLinearGradient(-8,0,8,0);
  ['#753440','#f88b48','#ffe89b','#fffad0','#ffda75','#d87143','#6c2e39']
    .forEach((c,i)=>silk.addColorStop(i/6,c));
  const panel=stoneCourse(g,0,7.3,6,3.2,30,45,[silk,'#ef8a47','#b45538','#a8664c',gold]);
  for(const i of [2,3,4,5,6]) {
    const [u,v]=panel[i];
    trace(g,[[u,v],[u,v+14]],ink,1.8);
    trace(g,[[u-.3,v],[u-.3,v+14]],gold,.65);
  }
  for(const s of [-1,1]) trace(g,[[0,-41],[3*s,-36],[0,-29]],'#a943398a',.7);
  diamond(g,0,-35,1.8,4.2,'#fffadd');
  stoneCourse(g,0,9,7,3,45,47,bronze);

  // The upturned tips and the ridge share the same eave, no hanging seams.
  const rim=[[-14,-51],[-11,-47],[-6,-44],[6,-44],[11,-47],[14,-51]];
  polygon(g,'#342750',[[-4,-54],[4,-54],...rim.toReversed()]);
  for(const [i,c] of ['#a486bb','#66528c','#4d4174','#49375c','#2e254d'].entries()) {
    const ridge=j=>[-4+j*1.6,-54];
    polygon(g,c,[rim[i],rim[i+1],ridge(i+1),ridge(i)]);
    trace(g,[ridge(i),rim[i]],i===2||i===3?gold:'#231937',.7);
  }
  for(let j=-2;j<=2;j++) trace(g,[[j*.74,-54],[j*2,-44]],'#a899d9',.66);
  trace(g,rim,ink,3.2);
  trace(g,rim,gold,1.25);
  stoneCourse(g,0,5,4,2,53,55,bronze);
  jewel(g,0,-57,2,3.8,'#debaff');
  return art;
}

export function drawArchiveLantern(g,item,time,reduced,hero) {
  const {x,y,scale:s=1}=item;
  const t=reduced?0:time,beat=.5+.5*Math.sin(t*1.85+x);
  g.save();
  g.translate(x,y);
  g.scale(s,s);
  ellipse(g,'#17132c77',4,1,14,5);
  if(graphics.light) wash(g,0,0,32,14,'#ffa35f58');
  if(hero && hero.y<y && y-hero.y<66*s) g.globalAlpha*=1-.71*clamp((22-Math.abs(hero.x-x))/10,0,1);
  lantern??=model();
  g.imageSmoothingEnabled=g.getTransform().a<3;
  g.drawImage(lantern,-16,-64,32,72);
  if(graphics.light) {
    g.globalCompositeOperation='lighter';
    wash(g,0,-35,24+beat*3,26,'#ff792963');
    wash(g,0,-36,10,13+beat*2,'#ffdc7885');
    if(!reduced && graphics.particles) for(let i=0;i<Math.ceil(graphics.particles*.03);i++) {
      const age=(t*.23+i*.38+x*.133)%1;
      const k=Math.sin(age*Math.PI),a=age*3+x+i;
      diamond(g,(i%2?1:-1)*(8+4*Math.cos(a)), -33-age*24,k*.9,k*1.6,'#ffdf97');
    }
  }
  g.restore();
}
