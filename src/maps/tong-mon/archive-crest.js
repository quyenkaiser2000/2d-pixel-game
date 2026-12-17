import {graphics} from '../../engine/graphics.js';
import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {contour,diamond,outline,TAU,wash} from './inlay-art.js';

const ink='#201931',gold='#edbf7c',ivory='#fff2bf',amethyst='#cebaff';
const edge=(g,points,color,width)=>outline(g,points,color,width,false);

function scrollWing(g,side) {
  g.save();
  g.scale(side,1);
  // A curling sheet of hammered bronze, with a rolled outer edge. Keep
  // each contour on that sheet, including the lines of illuminated text.
  const at=(u,v)=>[2+u*35+v*u*3,-9-12*u-7*Math.sin(u*Math.PI)-v*(25+4*u)];
  const line=(v,start=0,end=1)=>Array.from({length:17},(_,i)=>at(start+(end-start)*i/16,v));
  const base=line(0),cover=[...base,...line(1).reverse()];
  const band=g.createLinearGradient(0,0,40,0);
  for(const [n,c] of [[0,'#1d1838'],[.25,'#422660'],[.53,'#92589e'],[.83,'#2b244d'],[1,'#785289']]) band.addColorStop(n,c);
  polygon(g,ink,[...base,...base.map(([x,y])=>[x,y+6]).reverse()]);
  edge(g,base.map(([x,y])=>[x,y+4]),gold,1.1);
  polygon(g,band,cover);
  outline(g,cover,ink,4);
  outline(g,cover,gold,2);
  edge(g,line(1),ivory,1.15);
  for(const h of [.11,.89]) edge(g,line(h),gold,.75);
  const rand=randomFrom(side<0?320:581);
  for(let i=0;i<5;i++) {
    const u=.133+i*.168,n=2+Math.floor(rand()*3);
    for(let j=0;j<n;j++) {
      const v=.79-j*.16;
      const mark=rand();
      const textColor=j===0?ivory:'#ffdeaa';
      edge(g,[at(u+.012,v-.01),at(u+.088,v)],textColor,.88);
      edge(g,[at(u+.062,v+.033),at(u+.042,v-.101)],textColor,.82);
      if(mark<.68) edge(g,[at(u,v-.068),at(u+.1,v-.043)],gold,.7);
      if(mark>.42) edge(g,[at(u+.10,v-.1),at(u+.088,v+.01)],gold,.7);
    }
  }
  const seal=[at(.73,.18),at(.84,.18),at(.84,.32),at(.73,.32)];
  polygon(g,'#a63842',seal);outline(g,seal,'#ffa677',.8);
  diamond(g,...at(.78,.25),1,1,ivory);
  const rod=[[36,-15],[40.6,-55]];
  for(const [tone,w] of [[ink,7],[gold,4.6],['#935337',2.4]]) edge(g,rod,tone,w);
  edge(g,[[35,-16],[39.6,-54]],ivory,1.1);
  for(const [x,y] of rod) {
    diamond(g,x,y,4.4,5.8,ink);
    diamond(g,x,y,3.4,4.8,gold);
    diamond(g,x,y,1.9,3.1,'#774193');
    diamond(g,x-.45,y-.7,1,1.95,amethyst);
  }
  // Cloud-shaped struts from the roof boss support the weight of the scroll.
  const curl=[[1,-3],[14,-4],[21,-10],[27,-11],[31,-7],[30,-3],[25,-2],[24,-6],[27,-7]];
  contour(g,curl);
  for(const [c,w] of [[ink,6],[gold,3.5],['#9a5a3a',1.3]]) {
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  g.restore();
}

function star(g,x,y,r) {
  diamond(g,x,y,r*.23,r,ivory);
  diamond(g,x,y,r*.8,r*.18,ivory);
  diamond(g,x,y,r*.37,r*.38,'#ffffff');
}

export function archiveCrest(g,x,y) {
  g.save();
  g.translate(x,y);
  for(const s of [-1,1]) scrollWing(g,s);
  // Upright calligraphy brush and its inlaid bronze socket.
  edge(g,[[0,0],[0,-48]],ink,9);
  edge(g,[[0,0],[0,-48]],'#9e5939',6);
  edge(g,[[-1.3,-4],[-1.3,-48]],gold,2);
  const tuft=[[-4,-46],[-8,-52],[-7,-59],[-2,-65],[0,-73],[4,-65],[8,-60],[8,-53],[4,-46]];
  contour(g,tuft,true,.29);
  g.strokeStyle=ink;g.lineWidth=4;g.stroke();
  g.strokeStyle=gold;g.lineWidth=2;g.stroke();
  const jade=g.createLinearGradient(-8,0,8,0);
  jade.addColorStop(0,'#673ea5');jade.addColorStop(.42,'#fff4fb');jade.addColorStop(1,'#7c65dd');
  g.fillStyle=jade;g.fill();
  polygon(g,'#8c5cc5',[[1,-47],[4,-57],[0,-67],[7,-59],[7,-53],[3,-47]]);
  polygon(g,'#fff8ed',[[-2,-47],[-6,-55],[0,-68],[-2,-57],[1,-51]]);
  for(const h of [-46,-42,-22,-18]) edge(g,[[-5,h],[5,h]],gold,2);
  for(const [w,h,c] of [[12,17,ink],[10.5,15,gold],[8,12,'#3e256b'],[5.5,9,'#a566cd'],[3.6,7,amethyst]])
    diamond(g,0,-27,w,h,c);
  star(g,0,-27,8);
  for(const [w,h,y,c] of [[16,6,0,ink],[14,5,-1,gold],[13,5,-3,'#37243d'],[11,4,-5,gold],[10,4,-6,'#453270'],[6,3,-8,'#eda453']])
    ellipse(g,c,0,y,w,h);
  edge(g,[[-4,-7],[0,-6],[5,-7]],ivory,1);
  g.restore();
}

const rand=randomFrom(26941);
const flecks=Array.from({length:16},(_,i)=>({s:i%2?1:-1,phase:rand(),x:8+rand()*31,life:3+rand()*3}));
export function animateCrest(g,x,y,t,reduced) {
  const alpha=g.globalAlpha;
  if(graphics.light) {
    const pulse=reduced?0:Math.sin(t*TAU/4.6);
    wash(g,x,y-36,51,44,'#a479ff52');
    wash(g,x,y-27,18+pulse*3,22+pulse*3,'#ffe68d9f');
    wash(g,x,y-60,23,23,'#c796ffcf');
    star(g,x,y-27,8+pulse*1.9);
    // Brush-light slips off the nib and traces one suspended stroke.
    // The tail follows the same closed orbit at earlier times.
    const spot=a=>[x+Math.cos(a)*29,y-55+Math.sin(a)*7-Math.cos(a)*9];
    const visible=a=>Math.min(1,Math.max(0,8*(Math.sin(a)+.96)));
    const angle=t*TAU/7.7;
    for(let i=0;i<16;i++) {
      const a=angle-i*.09;
      g.globalAlpha=alpha*visible(a)*(1-i/16)*(.68+.25*Math.sin(a));
      edge(g,[spot(a),spot(a-.093)],'#e8c5ff',1.3-i*.06);
    }
    g.globalAlpha=alpha*visible(angle);
    wash(g,...spot(angle),9,9,'#fff5aade');
    star(g,...spot(angle),3.8);
    g.globalAlpha=alpha;
  }
  if(reduced) return;
  const count=Math.round(flecks.length*graphics.particles/100);
  for(let i=0;i<count;i++) {
    const p=flecks[i],u=(p.phase+t/p.life)%1;
    const px=x+p.s*(p.x+Math.sin(u*5+p.phase*TAU)*6+10*u);
    const py=y-19-p.x*.54-u*40;
    g.globalAlpha=alpha*Math.sin(u*Math.PI)**2;
    if(i%4===0) star(g,px,py,3.2);
    else diamond(g,px,py,1.1,1.45,i%3?ivory:amethyst);
  }
  g.globalAlpha=alpha;
}
