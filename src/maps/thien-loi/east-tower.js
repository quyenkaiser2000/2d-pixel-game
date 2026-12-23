import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {etch,jewel,mirrored,scroll,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {east,strikeAge} from './hall-circuit.js';

const ink='#0d142e',ivory='#fff1bd',gold='#e2b878',ice='#89f7ff';
const slate=['#465880','#768eae','#263259','#738baa','#cbdef6'];
const lapis=['#233057','#404e7c','#151a3a','#3c4e75','#8baad0'];
const bronze=['#98633e','#cf9455','#603843','#c5915f','#ffecb7'];
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const drop=(p,d)=>p.map(([x,y])=>[x,y+d]);
const band=(g,w,d,b,h,stone)=>stoneCourse(g,0,w,d,d*.5,b,h,stone);
function tones(g,x,y,u,v,...colors){
  const f=g.createLinearGradient(x,y,u,v);
  colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));
  return f;
}
function cast(g,p,fill){
  polygon(g,fill,p);outline(g,p,ink,1.7);
}
function gilt(g,p,w=3){
  line(g,p,ink,w+2.4);line(g,p,'#94553d',w+1);
  line(g,drop(p,-w*.21),gold,w*.64);line(g,drop(p,-w*.44),ivory,.8);
}
function base(g,r,d){
  band(g,r,d,0,6,lapis);
  band(g,r-2,d-1,6,10,slate);
  band(g,r-7,d-6,10,24,lapis);
  const y=d*.5-20;
  mirrored(g,()=>{
    const end=r-8-d*.5;
    etch(g,[[3,y],[7,y+3],[end-3,y+3],[end,y],[end-3,y-3],[end-8,y-3],[end-8,y]]);
    for(let x=14;x<end-11;x+=10)diamond(g,x,y,3,1.8,'#96b9cc');
    const edge=r-7-(d-6)*.5;
    g.save();g.transform(1,-.5,0,1,edge,y);
    etch(g,[[1,0],[5,-3],[d*.5-8,-3],[d*.5-6,0],[d*.5-8,3],[5,3],[1,0]]);
    diamond(g,d*.25-2,0,2,1.6,ice);g.restore();
  });
  jewel(g,0,y,5,5,ice);
  band(g,r-5,d-3,24,27,bronze);
  band(g,r,d,27,32,slate);
}

// Each rib turns from the steep upper pitch into the fan above the eave.
// The two hip roofs recede up-screen and meet the central pitch at ±.62.
function canopy(g,y,w,h,neck){
  g.save();g.translate(0,y);
  const rand=randomFrom(w*719);
  const n=2*Math.round(w/6.7),rows=Math.round(h/8);
  function at(u,v){
    const span=w*(neck+(1-neck)*v**1.39),a=Math.abs(u);
    const lift=span*(.08*a**4+.66*Math.max(0,a-.62));
    return [u*span,-h*(1-v**.8)-lift];
  }
  const row=v=>Array.from({length:n+1},(_,i)=>at(2*i/n-1,v));
  const ridge=row(0),rim=row(1),beam=rim.map(([x,v])=>[x*.95,v+12]);
  cast(g,rim.concat(beam.slice().reverse()),'#202948');
  gilt(g,beam,2.1);
  for(let i=1;i<n;i++){
    const [u,v]=beam[i];
    line(g,[rim[i],[u,v-2]],i%2?'#a17451':'#4e6580',3.5);
    diamond(g,u,v-2.8,1.7,1.8,i%2?ivory:ice);
  }
  // The receding hip wraps round the back, behind the foremost gold seam.
  mirrored(g,()=>{
    const hip=Array.from({length:15},(_,i)=>at(1,i/14));
    const back=hip.map(([x,y],i)=>{
      const taper=Math.sin(i*Math.PI/14);
      return [x+.08*w*taper,y-15*taper];
    });
    cast(g,hip.concat(back.slice().reverse()),'#213150');
    for(let j=1;j<14;j++)line(g,[hip[j],back[j]],'#8196ae',.8);
    gilt(g,back,1.7);
  });
  const glaze=['#11213f','#182c52','#233e68','#295283','#376ca2','#598eb6','#7dabc5'];
  for(let i=0;i<n;i++){
    const u=2*i/n-1,du=2/n;
    const hip=Math.abs(u+du*.5)>.62;
    for(let j=0;j<rows;j++){
      const v=j/rows,end=(j+1)/rows;
      const tone=(hip?(u<0?2:0):1)+Math.round(2.5*Math.sin(Math.PI*v))+Number(rand()>.5);
      const tile=[at(u,v),at(u+du,v),at(u+du,end),at(u,end)];
      polygon(g,glaze[tone],tile);
      line(g,tile.slice(2),ink,1.4);
      line(g,[at(u+du*.22,v+.012),at(u+du*.22,end-.023)],'#cae9ff77',1.1);
    }
    const rib=Array.from({length:rows+1},(_,j)=>at(u,j/rows));
    line(g,rib,ink,2);line(g,rib.map(([x,y])=>[x-.9,y]),'#9dbbddb0',.75);
    const [x,v]=at(u+du*.5,1);
    ellipse(g,ink,x,v+2,3.5,2.8);
    arc(g,x,v+2,2.2,1.9,2.9,6.4,'#afcee4',1);
    diamond(g,x,v+2,1.25,1.25,gold);
  }
  gilt(g,ridge);gilt(g,rim,2.3);
  mirrored(g,()=>{
    for(const u of [.62,1]){
      const hip=Array.from({length:16},(_,i)=>at(u,i/15));
      gilt(g,hip,u===1?4:2);
      const [x,v]=hip.at(-1);
      g.save();g.translate(x,v);
      if(u===1){
        const hook=[[-21,11],[-11,5],[-5,-2],[-2,-12],[1,-17],[5,-21],[10,-21],[13,-17],[13,-13],[10,-11],[6,-12],[5,-15],[8,-16],[8,-17],[5,-16],[3,-10],[6,-11],[3,-4],[-3,3],[-10,9]];
        cast(g,hook,'#955940');
        line(g,hook.slice(0,12),gold,1.8);line(g,hook.slice(1,6),ivory,.9);
        line(g,hook.slice(13),'#ecbb84',1.5);
      }
      jewel(g,-5,2,3,5,ice);
      g.restore();
    }
    const wing=[[0,10],[19,7],[30,1],[34,-7],[24,-3],[20,-9],[14,-3],[0,-6]];
    cast(g,wing,lapis[0]);gilt(g,wing.slice(0,7),1.6);
    etch(g,[[7,4],[15,3],[22,0],[19,-2]]);
  });
  jewel(g,0,2,6,10,ice);
  g.restore();
}

function post(g,x,y,h,r){
  g.save();g.translate(x,y);
  band(g,r*1.6,r*1.25,0,6,slate);
  band(g,r*1.3,r,6,12,lapis);
  band(g,r*1.47,r,12,15,bronze);
  g.fillStyle=tones(g,-r,0,r,0,ink,'#688ab9','#a7cee8','#354b77','#151936','#455679');
  g.fillRect(-r,-h,r*2,h-15);
  for(const z of [18,h-16])band(g,r*1.15,r*.7,z,z+4,bronze);
  if(h>80){
    cast(g,[[0,-h+13],[6,-h+29],[4,-h*.5],[0,-17],[-4,-h*.5],[-6,-h+29]],lapis[0]);
    jewel(g,0,-h*.5,3.8,14,ice);
    line(g,[[0,-h+24],[0,-h*.5-14]],gold);
  }
  for(let i=0;i<3;i++)band(g,r*(1.25+i*.5),r*.8,h-11+i*5,h-6+i*5,i===1?bronze:lapis);
  g.restore();
}

function gallery(g,bottom,h,r){
  g.save();g.translate(0,bottom);
  band(g,r+5,19,0,6,slate);
  band(g,r+3,18,6,10,bronze);
  g.fillStyle=tones(g,0,-h,0,0,ink,'#31497d','#658599',ink);
  g.fillRect(-r,-h,r*2,h-2);
  mirrored(g,()=>{
    for(let x=3;x<r-11;x+=12){
      g.fillStyle=tones(g,0,-h,0,-4,ink,'#d09667',ivory,'#995b51');
      g.fillRect(x,-h,9,h-7);
      for(let y=-13;y>11-h;y-=11)line(g,[[x,y],[x+4.5,y-5],[x+9,y]],'#613e43',1.4);
      line(g,[[x+4.5,-4],[x+4.5,-h]],'#86554b');
    }
    for(const x of [r*.44,r-5])post(g,x,1,h+1,5.6);
    gilt(g,[[0,-5],[r,-5]],1.6);
  });
  g.fillStyle=tones(g,0,-h,0,26-h,'#060721ed','#06072100');
  g.fillRect(-r,-h,r*2,26);
  g.restore();
}

const shrine=smallSprite(360,500,33,g=>{
  g.lineJoin=g.lineCap='round';
  base(g,89,60);
  band(g,83,51,32,38,lapis);
  band(g,87,56,38,41,bronze);
  band(g,83,51,41,43,lapis);
  const vault=[[-81,-158],[81,-158],[81,-32],[53,-23],[-53,-23],[-81,-32]];
  cast(g,vault,tones(g,0,-142,0,-26,ink,'#173368','#275793',ink));
  for(const r of [53,48,39])arc(g,0,-81,r,r*.91,0,TAU,r===48?'#7290ba':'#a47e59',1.6);
  for(let i=0;i<16;i++){
    const a=i*TAU/16;
    diamond(g,44*Math.sin(a),-81+40*Math.cos(a),2,3,i%2?gold:ice);
  }
  mirrored(g,()=>{
    post(g,76,-39,120,8);
    post(g,54,-24,130,11);
    const brace=[[67,-108],[77,-117],[88,-120],[95,-134],[108,-137],[115,-151],[67,-156]];
    cast(g,brace,lapis[0]);gilt(g,brace.slice(0,6),2.5);
    etch(g,[[68,-117],[76,-123],[84,-123],[90,-134],[87,-137],[83,-136]]);
    for(let i=0;i<3;i++) {
      const x=57+i*10,v=-117-7*i;
      cast(g,[[x-18,v],[x+15,v],[x+18,v-7],[x-21,v-7]],i===1?bronze[0]:slate[0]);
      line(g,[[x-17,v-6],[x+15,v-6]],i===1?ivory:slate[4]);
      diamond(g,x,v-3,4,2.3,gold);
    }
    gilt(g,[[55,-106],[47,-118],[36,-121],[30,-132],[2,-135]],3);
    scroll(g,33,-116,.88);
  });
  band(g,37,22,32,38,lapis);
  band(g,31,18,38,42,bronze);
  ellipse(g,ink,0,-42,22,7);
  arc(g,0,-42,18,5,0,TAU,ice,1.5);
  mirrored(g,()=>etch(g,[[3,-24],[11,-21],[17,-21],[29,-24],[33,-23]]));
  jewel(g,0,-25,5,6,ice);
  jewel(g,0,-128,7,12,ice);
  canopy(g,-149,158,70,.49);
  gallery(g,-204,60,73);
  canopy(g,-259,128,64,.48);
  gallery(g,-307,53,55);
  canopy(g,-353,101,74,.16);
  band(g,21,15,422,427,lapis);
  band(g,18,12,427,432,bronze);
  mirrored(g,()=>{
    cast(g,[[0,-430],[14,-439],[26,-461],[25,-444],[14,-431],[6,-428]],lapis[0]);
    gilt(g,[[0,-430],[14,-439],[26,-461]],2.2);
    scroll(g,11,-434,.62);
  });
  jewel(g,0,-458,11,33,ice);
  diamond(g,0,-456,3.7,22,'#e4ffff');
},{density:2});

const chime=smallSprite(20,2,48,g=>{
  g.lineJoin='round';
  line(g,[[0,0],[0,40]],ink,3);
  line(g,[[0,0],[0,40]],gold);
  jewel(g,0,10,3,5,ice);
  cast(g,[[0,15],[5,19],[6,26],[9,29],[-9,29],[-6,26],[-5,19]],
    tones(g,-8,0,8,0,'#7c4541',ivory,gold,'#734340'));
  arc(g,0,29,8,2,0,TAU,ink,2);
  diamond(g,0,38,3.2,7,ice);
},{density:3});

// A six-sided quartz spins around the vertical axis. Project the upper ring
// behind the visible faces, retaining its top facets at the camera pitch.
function quartz(g,t,level){
  const y=-81+3*Math.sin(t*1.9);
  const top=[0,y-27],base=[0,y+27],a=t*.84;
  const rim=[];
  for(let i=0;i<6;i++){
    const angle=a+TAU*i/6;
    rim.push([18*Math.cos(angle),y-5+8*Math.sin(angle)]);
  }
  for(let i=0;i<6;i++){
    const p=rim[i],q=rim[(i+1)%6];
    if(p[0]<q[0])continue;
    const intensity=Math.max(0,Math.cos(a+(i+.5)*TAU/6-2.12))**6;
    polygon(g,'#397cbc',[p,q,base]);
    polygon(g,'#78ebff',[p,q,top]);
    polygon(g,`rgba(233,255,255,${.13+.76*intensity})`,[p,top,q,base]);
    outline(g,[p,top,q,base],'#c5ffff',1.1);
  }
  diamond(g,0,y,4,19,'#ecffff');
  if(!level)return;
  g.save();g.globalAlpha*=level;g.globalCompositeOperation='lighter';
  wash(g,0,y,72,81,'#2e8df9a0');
  for(const side of [-1,1]){
    const x=side*54,end=-89,points=[];
    for(let i=0;i<=12;i++){
      const f=i/12;
      points.push([x*f,y+(end-y)*f+Math.sin(Math.PI*f)*(5*Math.sin(21*i+t*12+side)+4*Math.cos(i*i+side*4+t*6))]);
    }
    line(g,points,'#248bfe77',4);line(g,points,'#90efff',1.3);
  }
  g.restore();
}

export function drawEastTower(g,p,t,reduced,open,hero,age,power=1){
  g.save();g.translate(p.x,p.y);
  if(reduced)t=0;
  if(graphics.shadows)wash(g,6,1,132,32,'#080c22ef');
  shrine(g,0,0);
  const level=graphics.light?power*(.67+.19*Math.sin(2*t)):0;
  const strike=strikeAge(east,t);
  const pulse=delay=>Math.exp(-Math.abs(strike-delay)*12);
  quartz(g,t,level*(1+.75*pulse(.38)));
  for(const s of [-1,1]){
    g.save();g.translate(s*143,-182);
    if(!reduced)g.rotate(.07*Math.sin(1.64*t+s)+.024*Math.sin(3.1*t+s));
    chime(g,0,0);g.restore();
  }
  if(level){
    g.globalAlpha*=level;g.globalCompositeOperation='lighter';
    wash(g,0,-456,49,44,'#48c9ffb3');
    for(const y of [-149,-259,-353]){
      const r=pulse((456+y)/1110);
      wash(g,0,y,36+r*76,19+r*26,'#43affaa1');
      if(r>.06)diamond(g,0,y,45*r,1.2,'#c3ffff');
    }
    diamond(g,0,-457,18,1.3,'#dcffff');
  }
  g.restore();
}

const tilt=-.108;
const lance=smallSprite(124,244,22,g=>{
  g.lineJoin=g.lineCap='round';
  base(g,54,36);
  band(g,38,24,32,37,lapis);
  band(g,29,23,37,42,bronze);
  band(g,22,18,42,48,slate);
  ellipse(g,ink,0,-48,15,6);
  arc(g,0,-48,13,4,0,TAU,ice,1.2);
  g.translate(0,-48);g.rotate(tilt);
  g.fillStyle=tones(g,-7,0,7,0,ink,'#8eafcf','#455976','#17203b',ink);
  g.fillRect(-7,-98,14,99);
  for(let i=0;i<10;i++)line(g,[[-6,-23-4*i],[6,-18-4*i]],i%2?'#4b6490':ink,2.5);
  for(const h of [8,14,19,59,64,78,85])band(g,9,7,h,h+3,bronze);
  g.translate(0,-86);
  // A cold steel edge, a recessed groove and two sharply swept quillons.
  mirrored(g,s=>{
    const side=[[0,-104],[12,-47],[22,-32],[12,-17],[0,0]];
    cast(g,side,tones(g,0,-96,0,-4,'#bbf4ff','#6a89bc',s<0?'#d6eafb':'#6288b4','#1d2452'));
    line(g,side.slice(0,4),s<0?'#f5ffff':'#97c4e9',1.7);
    polygon(g,lapis[0],[[0,-93],[9,-41],[15,-32],[6,-20],[0,-4]]);
    line(g,[[1,-83],[6,-38],[9,-32],[4,-23]],ice,1.7);
    const hook=[[3,2],[15,-13],[27,-15],[26,-23],[36,-39],[34,-16],[30,-9],[20,-6],[23,-2],[10,5]];
    cast(g,hook,tones(g,0,-37,0,4,ivory,gold,'#84513a',gold,'#5b3540'));
    line(g,hook.slice(0,5),ivory,1.1);
    line(g,[[12,0],[22,-10],[29,-12],[34,-33]],ink,1.5);
    scroll(g,11,6,.8);
  });
  jewel(g,0,-35,6,30,ice);
  jewel(g,0,1,9,15,ice);
  diamond(g,0,-35,1.9,16,'#fbffff');
},{density:2.5});

export function drawEastSpear(g,p,t,reduced,open,hero,age,power=1){
  g.save();g.translate(p.x,p.y);
  if(graphics.shadows)wash(g,4,2,70,22,'#080c22ef');
  if(p.flip)g.scale(-1,1);
  lance(g,0,0);
  if(graphics.light&&power){
    if(reduced)t=0;
    const pulse=Math.exp(-Math.abs(strikeAge(east,t)-.52)*9);
    g.globalCompositeOperation='lighter';
    g.globalAlpha*=power*(.56+.13*Math.sin(t*1.9+p.x)+.28*pulse);
    wash(g,0,-48,43,15,'#41c7ff99');
    g.translate(0,-48);g.rotate(tilt);
    wash(g,0,-125,45,70,'#219dfeac');
    diamond(g,0,-121,16+21*pulse,1.4,'#e1ffff');
    if(pulse>.05){
      for(const s of [-1,1]){
        const arc=[];
        for(let i=0;i<=10;i++){
          const f=i/10;
          arc.push([s*36*f+Math.sin(Math.PI*f)*6*Math.sin(i*8+t*17),-190+65*f]);
        }
        line(g,arc,'#248eff8d',4);
        line(g,arc,'#baffff',1.6);
      }
    }
  }
  g.restore();
}
