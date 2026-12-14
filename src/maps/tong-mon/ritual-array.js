import {clamp,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {awakeningReleaseAt} from './awakening-art.js';
import {jewel,stoneCourse} from './seal-stone-art.js';
import {arc,beveled,diamond,outline,path,TAU,wash} from './inlay-art.js';
import {fiveElements} from '../../skills/five-elements.js';
import {ritual} from './plaza-layout.js';

const {x,y}=ritual;
const centerY=y+5;
const plate=beveled(x,centerY,93,68,29);
const terrace=beveled(x,centerY,88,63,27);
const chamber=beveled(x,centerY,82,57,25);
const ringX=63,ringY=43;
const ink='#0c192e',gold='#e3ad60',jade='#8affe2',ivory='#fff4be';
const glyphs=[
  [[[-3,-2],[0,-4],[3,-2]],[[0,-4],[0,3],[-2,4]], [[-3,0],[3,0]]],
  [[[-3,-3],[3,-3],[3,-1]], [[-2,-1],[-2,3],[3,3]], [[0,-1],[1,1],[3,0]]],
  [[[0,-4],[-3,0],[0,4],[3,0],[0,-4]], [[0,-1],[0,1]]],
  [[[-3,-3],[3,-3]], [[0,-3],[0,3],[3,3]], [[-2,-1],[-3,2]]],
  [[[-3,1],[-1,-3],[2,-4]], [[-2,3],[3,2],[2,0],[0,0]]],
  [[[-3,3],[-3,-2],[2,-2]], [[2,-4],[2,3]], [[-1,1],[3,1]]],
  [[[-3,-3],[-1,-1],[2,-3]], [[-2,0],[2,0],[3,3],[-2,3]]],
  [[[-3,-2],[3,-2]], [[-1,-4],[-1,4]], [[1,0],[3,1],[2,4]]]
];

const onRing=(a,rx=ringX,ry=ringY)=>[x+Math.cos(a)*rx,centerY+Math.sin(a)*ry];
const stones=Array.from({length:8},(_,i)=>{
  const angle=TAU*i/8-Math.PI/2;
  return {angle,point:onRing(angle,76,52),glyph:glyphs[i]};
});
// The rim follows the generating cycle. Each chord joins a controlling pair.
const nodes=fiveElements.map(({id,color},i)=>{
  const angle=TAU*i/5-Math.PI*.3;
  return {id,color,angle,point:onRing(angle,49,31)};
});

function traceGlyph(ctx,[px,py],glyph,color) {
  for(const stroke of glyph) outline(ctx,stroke.map(([dx,dy])=>[px+dx,py+dy]),color,1,false);
}

function etch(ctx,points,metal,closed=true) {
  outline(ctx,points,'#141f28',3,closed);
  outline(ctx,points,metal,1,closed);
}

function glaze(g,top,bottom,...colors) {
  const shade=g.createLinearGradient(0,top,0,bottom);
  colors.forEach((color,i)=>shade.addColorStop(i/(colors.length-1),color));
  return shade;
}

export function elementMark(g,id,color) {
  g.beginPath();
  if(id==='moc') {
    g.moveTo(-4,4);
    g.bezierCurveTo(-7,-3,1,-3,5,-6);
    g.bezierCurveTo(6,2,1,6,-4,4);
  } else if(id==='hoa') {
    g.moveTo(0,6);
    g.bezierCurveTo(-7,5,-5,-1,-3,-3);
    g.quadraticCurveTo(-2,1,0,-6);
    g.quadraticCurveTo(8,3,0,6);
  } else if(id==='tho') {
    g.moveTo(-7,4);g.lineTo(-2,-5);g.lineTo(1,0);g.lineTo(3,-3);g.lineTo(7,4);
  } else if(id==='thuy') {
    g.moveTo(0,-6);
    g.bezierCurveTo(-15,9,15,9,0,-6);
  } else {
    g.moveTo(0,-6);g.lineTo(6,-1);g.lineTo(0,6);g.lineTo(-6,-1);
  }
  g.closePath();
  g.strokeStyle='#07132b';
  g.lineWidth=1.8;
  g.stroke();
  g.fillStyle=glaze(g,-6,5,'#fffde5',color,color);
  g.fill();
  if(id==='moc') outline(g,[[-5,5],[2,-1]],'#176459',1.5,false);
  if(id==='kim') diamond(g,0,0,2.7,3.6,'#a36a30');
  if(id==='tho') outline(g,[[-4,2],[-2,-1],[0,2]],'#763e26',1.2,false);
  if(id==='hoa') diamond(g,0,2,2,3.3,'#fff4a0');
  if(id==='thuy') arc(g,0,1,2.7,2.7,1.7,3.2,'#e5ffff',1.5);
}

function elementSeal(g,{id,color,point:[u,v]}) {
  g.save();
  g.translate(u,v);
  wash(g,0,0,22,18,color+'92');
  ellipse(g,'#030c21d9',0,2.4,13.4,11.4);
  ellipse(g,'#79422b',0,1.5,12,10.5);
  arc(g,0,1.5,12,10.5,.53,2.6,'#edac56',1);
  // A bright rolled lip, four claws and a deep socket for the coloured glass.
  const bronze=glaze(g,-11,11,'#ffea96','#bc7131','#ffe6a0','#885029','#f8be6c');
  ellipse(g,bronze,0,0,12,10.8);
  ellipse(g,ink,0,0,10,9);
  ellipse(g,glaze(g,-8,8,color+'89','#0b1529',color+'60'),0,0,9,8);
  arc(g,0,0,9,8,0,TAU,color,1.2);
  arc(g,0,0,8,7.4,3.61,4.29,'#fffff4',1.4);
  for(const d of [-1,1]) {
    diamond(g,d*11,0,3.6,2.8,'#82512e');
    diamond(g,d*11,-.7,3.4,2.4,'#ffdc88');
    diamond(g,d*11,-.7,1.5,1.2,ivory);
    diamond(g,0,d*10.5,2.6,2.2,bronze);
  }
  g.scale(1.08,1.08);
  elementMark(g,id,color);
  g.restore();
}

function lotus(g) {
  g.save();
  g.translate(x,centerY);
  g.scale(1,.63);
  ellipse(g,'#071529',0,3,26,25);
  arc(g,0,2,24,24,0,Math.PI,'#ac6d37',2);
  arc(g,0,1,24,24,.4,Math.PI-.4,ivory,1);
  wash(g,0,0,38,39,'#1ef8cda1');
  // Stagger the two whorls so the facets on each petal catch the central light.
  for(const inner of [false,true]) {
    if(inner) {
      g.rotate(TAU/20);
      g.scale(.69,.69);
    }
    const enamel=inner?'#69e9c3':'#2c917e';
    for(let i=0;i<10;i++) {
      g.rotate(TAU/10);
      g.beginPath();
      g.moveTo(0,6);
      g.bezierCurveTo(-10,13,-4,21,0,28);
      g.bezierCurveTo(4,21,10,13,0,6);
      g.fillStyle=inner?'#126472':'#10394d';
      g.fill();
      g.strokeStyle='#081c30';g.lineWidth=3.4;g.stroke();
      g.strokeStyle=inner?ivory:gold;g.lineWidth=1.45;g.stroke();
      polygon(g,enamel,[[0,9],[-4.8,16],[0,26],[4.8,16]]);
      polygon(g,inner?'#edffda':jade,[[0,11],[-4.5,16],[0,25]]);
      diamond(g,0,15,1.6,6,'#eaffdf');
    }
  }
  g.restore();
  jewel(g,x,centerY,8,6.5,'#33efc9');
  wash(g,x,centerY,12,9,'#81ffebc8');
  diamond(g,x,centerY,2.7,5,'#ffffee');
}

function plinth(g) {
  g.save();
  g.translate(x,centerY);
  stoneCourse(g,0,93,136,29,-6,0,['#354054','#485a67','#20263d','#496065','#ecce91'],58);
  outline(g,[[-64,71],[64,71]],'#15263a',2,false);
  for(const dx of [-56,-29,0,29,56]) diamond(g,dx,71,5,1.4,gold);
  g.restore();

  // Narrow sunlit facets edge the lower step. The second step is recessed jade.
  const sides=['#9bbcab','#6c8f94','#3a5564','#273a50','#476373','#557e7d','#739e99','#87c6b6'];
  for(let i=0;i<8;i++) {
    const j=(i+1)%8;
    polygon(g,sides[i],[plate[i],plate[j],terrace[j],terrace[i]]);
    polygon(g,i%2?'#386260':'#203749',[terrace[i],terrace[j],chamber[j],chamber[i]]);
    outline(g,[plate[i],chamber[i]],ink,1.6,false);
    outline(g,[terrace[i],chamber[i]],gold,1,false);
  }
  outline(g,plate,ink,1.5);
  outline(g,plate.slice(3,7),'#f6dda0',1,false);
  outline(g,terrace,'#142c3e',3);
  outline(g,terrace,'#b28b54',1.2);
  polygon(g,glaze(g,centerY-57,centerY+57,'#09192b','#1f5154','#102238'),chamber);
  etch(g,chamber,gold);
  // Weathering stays in the stone and off the polished figure work.
  g.save();
  path(g,plate);
  g.clip();
  const random=randomFrom(87593);
  for(let i=0;i<510;i++) {
    const px=x+random()*186-93,py=centerY+random()*136-68;
    pixel(g,px,py,1+random()*2,1,i%3?'#aaecd52b':'#07132570');
  }
  g.restore();
}

function cloudCorners(g) {
  for(const s of [-1,1]) for(const d of [-1,1]) {
    g.save();
    g.translate(x,centerY);
    g.scale(s,d);
    // Swept cloud wings carved into each chamfer. The lobes follow the rim.
    g.beginPath();
    g.moveTo(10,59);
    g.bezierCurveTo(38,62,40,45,56,45);
    g.bezierCurveTo(69,45,62,56,55,52);
    g.quadraticCurveTo(51,49,57,49);
    g.moveTo(39,59);
    g.bezierCurveTo(67,60,82,47,85,23);
    g.moveTo(78,8);
    g.bezierCurveTo(77,17,65,23,69,31);
    g.bezierCurveTo(74,39,81,27,74,27);
    g.moveTo(74,33);
    g.bezierCurveTo(81,36,69,46,63,44);
    for(const [width,color] of [[4.4,ink],[3,'#996035'],[1.45,'#ffda87']]) {
      g.strokeStyle=color;g.lineWidth=width;g.stroke();
    }
    jewel(g,32,60,5,2.7,jade);
    jewel(g,85,17,2.8,6,jade);
    g.translate(74,49);
    g.rotate(-Math.PI/4);
    jewel(g,0,0,7,3.8,jade);
    g.restore();
  }
}

function astrolabe(g) {
  const rim=glaze(g,centerY-49,centerY+50,'#fce3a6','#8b5129','#fcce73','#996534','#fff4af');
  ellipse(g,ink,x,centerY+2,72,51);
  arc(g,x,centerY+2,70,49,0,Math.PI,'#936239',2);
  ellipse(g,rim,x,centerY,71,49);
  ellipse(g,'#133849',x,centerY,68,46.5);
  arc(g,x,centerY,68,46.5,0,TAU,ink,1.5);
  ellipse(g,'#0b1e32',x,centerY,61,41);
  wash(g,x,centerY,65,44,'#2ea58fcc');
  arc(g,x,centerY,ringX,ringY,0,TAU,'#50d8be',1.2);
  arc(g,x,centerY,60,40,0,TAU,rim,1);
  arc(g,x,centerY,49,31,0,TAU,'#679c98',1.3);
  for(let i=0;i<56;i++) {
    const a=i*TAU/56;
    if(i%7===0) continue;
    outline(g,[onRing(a,67,45.5),onRing(a,64,43.5)],i%7===1||i%7===6?gold:'#85baac',1.2,false);
  }
  for(const {point:[px,py],glyph} of stones) {
    diamond(g,px,py+1,11.5,11,ink);
    diamond(g,px,py,10,9,glaze(g,py-9,py+9,ivory,gold,'#73462c','#ffcf79'));
    diamond(g,px,py,8,7.5,ink);
    diamond(g,px,py,6.8,6.5,glaze(g,py-5,py+6,'#2e7368','#0e3543'));
    traceGlyph(g,[px,py-1],glyph,jade);
  }
}

export function drawRitualPlatform(ctx) {
  ctx.save();
  ctx.lineJoin=ctx.lineCap='round';
  plinth(ctx);
  cloudCorners(ctx);
  astrolabe(ctx);
  etch(ctx,[0,2,4,1,3].map(i=>nodes[i].point),'#daa859');
  for(const node of nodes) {
    etch(ctx,[node.point,[x,centerY]],node.color,false);
    elementSeal(ctx,node);
  }
  lotus(ctx);
  ctx.restore();
}

function rimLights(g,{clock,charge,turns}) {
  const lead=clock*.49+turns*TAU;
  for(const {angle,color} of nodes) {
    const head=angle+lead,tail=head-.49-charge*.31;
    arc(g,x,centerY,ringX,ringY,tail,head,color+'66',3);
    arc(g,x,centerY,ringX,ringY,(tail+head)/2,head,color,1.6);
    const [px,py]=onRing(head);
    wash(g,px,py,8,6,color+'a8');
    diamond(g,px,py,1.8,1.4,'#fffde7');
  }
}

function lightSeal(g,{id,point:[px,py],color},i,rite) {
  const {clock,charge,pulse,age,turns,near,reduced,primary,resonance}=rite;
  const selected=id===primary?resonance:0;
  const breath=.5+.5*Math.sin(clock*1.78-i*1.21);
  // Ignite the five elements in order before the shared burst.
  const ignition=clamp(((age??0)-i*.135)/.27,0,1)*charge*(1-pulse*.64);
  const light=Math.min(1,.20+.25*breath+.14*near+.55*ignition+.48*selected);
  g.save();
  g.globalAlpha=light;
  g.globalCompositeOperation='lighter';
  wash(g,px,py,24,20,color+'84');
  arc(g,px,py,9,8,0,TAU,color,1.25);
  g.globalCompositeOperation='source-over';
  if(selected || ignition) {
    const power=Math.max(selected,ignition*.8);
    g.globalAlpha=power;
    if(selected) {
      g.globalAlpha=selected;
      wash(g,px,py,27,25,color+'86');
      g.globalCompositeOperation='lighter';
      arc(g,px,py,14.6,13.1,0,TAU,ivory,1);
      g.globalCompositeOperation='source-over';
      g.globalAlpha=power;
    }
    arc(g,px,py,13.7,12.3,0,TAU,color,1.45);
    for(const d of [-1,1]) {
      diamond(g,px+d*14,py,2.3,3.7,ivory);
      diamond(g,px,py+d*12,2.5,1.7,color);
    }
    const gradient=g.createLinearGradient(px,py,x,centerY);
    gradient.addColorStop(0,color);
    gradient.addColorStop(1,'#fff7c6');
    const line=[[px*.68+x*.32,py*.68+centerY*.32],[x,centerY]];
    outline(g,line,color+'7a',4.5,false);
    outline(g,line,gradient,1.45,false);
  }
  if(!reduced) {
    const a=clock*.85+i*TAU/5+turns*TAU;
    arc(g,px,py,11,9.8,a,a+.95,ivory,1.5);
    const t=(clock*.52+turns+i/5)%1;
    const u=px+(x-px)*(.32+.68*t),v=py+(centerY-py)*(.32+.68*t);
    g.globalAlpha=Math.sin(t*Math.PI)*(.74+.26*light);
    wash(g,u,v,9,7,color);
    diamond(g,u,v,2+charge,1.6+charge,'#fff9d8');
    // Each seal sends a wisp along the same axis as its carved channel.
    if(ignition>0) {
      const phase=(age-i*.135)*4;
      const bend=Math.sin(phase)*9;
      g.globalAlpha=ignition*(1-pulse*.78);
      g.beginPath();
      g.moveTo(px,py-6);
      g.bezierCurveTo(px+bend,py-25,x-bend,centerY-12,x,centerY);
      g.strokeStyle=color+'53';g.lineWidth=4;g.stroke();
      g.strokeStyle=color;g.lineWidth=1.25;g.stroke();
    }
  }
  // Relight the engraved face above the glow, so its silhouette survives
  // the brightest frame as well as the shaded patches of the courtyard.
  g.globalAlpha=.46+.54*light;
  g.translate(px,py);
  g.scale(1.08,1.08);
  elementMark(g,id,color);
  g.restore();
}

export function drawRitualArray(g,rite) {
  const {age,clock,reduced,charge,pulse,color,resonance}=rite;
  g.save();
  g.lineJoin=g.lineCap='round';
  if(charge) {
    g.globalAlpha=charge*(reduced ? .27 : .56);
    wash(g,x,centerY-51,225,216,'#06102e');
    g.globalAlpha=1;
  }
  if(!reduced) rimLights(g,rite);
  for(const [i,{angle,point:[px,py],glyph}] of stones.entries()) {
    const waking=clamp(((age??0)-i*.10)*2,0,1);
    const breathe=.22+.13*(1+Math.cos(clock*1.6-angle));
    g.globalAlpha=Math.min(1,breathe+waking*charge*.53+pulse*.27);
    wash(g,px,py-1,12+pulse*5,9+pulse*3,'#95e3c795');
    traceGlyph(g,[px,py-1],glyph,'#edffe0');
  }
  g.globalAlpha=1;
  for(const [i,node] of nodes.entries()) lightSeal(g,node,i,rite);
  wash(g,x,centerY,19+charge*12,14+charge*8,'#74ffdc85');
  if(resonance) {
    g.globalAlpha=resonance;
    wash(g,x,centerY,18,11,color+'90');
  }
  if(pulse && !reduced) {
    for(const delay of [0,.23]) {
      const t=(age-awakeningReleaseAt-delay)/.86;
      if(t<=0 || t>=1) continue;
      const r=22+79*(1-(1-t)**2);
      g.globalAlpha=Math.sin(t*Math.PI)*pulse;
      arc(g,x,centerY,r,r*.67,0,TAU,color+'86',4);
      arc(g,x,centerY,r,r*.67,0,TAU,ivory,1.2);
    }
  }
  g.restore();
}
