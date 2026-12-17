import {ellipse,polygon} from '../../engine/pixels.js';
import {arc,diamond,outline,TAU,wash} from './inlay-art.js';

const ink='#101e3a',gold='#e3b977',pearl='#fff2ca',ice='#b8f4ff';

// The front of each capstone continues down the drum at the same azimuth.
// Only the near half exposes its vertical face at the island's camera angle.
function drum(g,p,rx,ry) {
  const shade=g.createLinearGradient(-rx,0,rx,0);
  for(const [t,c] of [[0,'#263d5b'],[.2,'#668199'],[.48,'#365377'],[.8,'#233a5b'],[1,ink]]) {
    shade.addColorStop(t,c);
  }
  wash(g,3,6,rx+15,ry+9,'#07152af5');
  ellipse(g,ink,0,6,rx,ry);
  ellipse(g,shade,0,5,rx,ry);
  arc(g,0,4.75,rx,ry,0,Math.PI,'#91b4c9',.85);
  arc(g,0,3.5,rx,ry,0,Math.PI,ink,1.1);
  arc(g,0,2.5,rx,ry,0,Math.PI,'#9e7955',.8);
  arc(g,0,1.5,rx,ry,0,Math.PI,ink,1.8);
  ellipse(g,ink,0,0,rx,ry);
  const segment=TAU/24;
  for(let i=0;i<24;i++) {
    const a=i*segment,b=a-segment*.5,c=a+segment*.5;
    if(b>0 && b<Math.PI) {
      const [x,y]=p(b,1);
      outline(g,[[x,y],[x,y+5.8]],ink,.9,false);
      outline(g,[[x+.65,y+2],[x+.65,y+4.6]],'#a4b8c9',.55,false);
    }
    const top=[p(b,.99),p(a,.99),p(c,.99),p(c,.875),p(a,.875),p(b,.875)];
    const lit=Math.cos(a+.95)<0;
    polygon(g,i%3===0?'#2f4867':lit?'#7790a8':'#506984',top);
    outline(g,top,ink,.8);
    outline(g,top.slice(0,3),lit?'#ddedec':'#96b5c4',.95,false);
    if(i%3===0) {
      const [u,v]=p(a,.93);
      diamond(g,u,v,5,2.8,ink);
      diamond(g,u,v,4.1,2.25,gold);
      diamond(g,u,v,2.75,1.52,'#2f81ae');
      diamond(g,u-.45,v-.31,1.6,.85,ice);
    } else {
      outline(g,[p(b+.04,.93),p(a,.93),p(c-.04,.93)],'#d0e4eb91',.8,false);
    }
  }
}

function crescent(g,x,y) {
  wash(g,x,y,12,6.5,'#368cca99');
  g.beginPath();
  g.moveTo(x-6,y-3);
  g.bezierCurveTo(x-11,y+4.8,x+11,y+4.8,x+6,y-3);
  g.bezierCurveTo(x+5,y+1.6,x-5,y+1.6,x-6,y-3);
  g.fillStyle=pearl;
  g.fill();
  diamond(g,x,y-2.1,2.2,1.6,ice);
}

export function drawAstrolabeInlay(ctx,{x,y,rx,ry}) {
  ctx.save();
  ctx.translate(x,y);
  ctx.lineJoin='round';
  const p=(a,r)=>[rx*r*Math.cos(a),ry*r*Math.sin(a)];
  drum(ctx,p,rx,ry);
  const enamel=ctx.createLinearGradient(-rx*.5,-ry,rx*.35,ry);
  enamel.addColorStop(0,'#476889');
  enamel.addColorStop(.42,'#142442');
  enamel.addColorStop(1,'#213d62');
  ellipse(ctx,enamel,0,0,rx*.875,ry*.875);
  for(const [r,tone,w] of [[.873,ink,2.4],[.863,gold,1.05],[.757,'#7096b0',.8],[.735,ink,1.3]]) {
    arc(ctx,0,0,rx*r,ry*r,0,TAU,tone,w);
  }
  for(let i=0;i<64;i++) {
    const a=i*TAU/64;
    if(i%8===0) continue;
    outline(ctx,[p(a,.838),p(a,i%2?.808:.775)],i%2?'#92b2cb':gold,.85,false);
  }
  // Eight nacre petals bridge the pedestal shadow and the lunar calendar.
  // Keep the four cardinal pockets open for the moons and the polar star.
  for(let i=0;i<8;i++) {
    const a=(i+.5)*TAU/8;
    const tip=p(a,.78),root=p(a,.29),ridge=p(a,.52);
    for(const s of [-1,1]) {
      const shoulder=p(a+s*.165,.53);
      polygon(ctx,s<0?'#48719b':'#284569',[root,shoulder,tip,ridge]);
      polygon(ctx,s<0?'#9dceda':'#6095ac',[ridge,p(a+s*.09,.58),tip]);
      outline(ctx,[root,shoulder,tip],s<0?pearl:gold,.78,false);
    }
    diamond(ctx,...p(a,.79),1.9,1.1,pearl);
    if(i%2===0) {
      const stars=[p(a+.24,.62),p(a+.35,.48),p(a+.48,.58),p(a+.55,.67)];
      outline(ctx,stars,'#7fc2de',.65,false);
      for(const [u,v] of stars) diamond(ctx,u,v,1.38,.85,ice);
    }
  }
  for(const s of [-1,1]) crescent(ctx,s*rx*.587,0);
  const south=ry*.565;
  wash(ctx,0,south,14,8,'#46bcff8a');
  diamond(ctx,0,south,8.8,1.45,gold);
  diamond(ctx,0,south,3.3,5.8,gold);
  diamond(ctx,0,south,2.35,4.1,ice);
  diamond(ctx,0,south,1.2,2.55,'#fffffc');
  ctx.restore();
}
