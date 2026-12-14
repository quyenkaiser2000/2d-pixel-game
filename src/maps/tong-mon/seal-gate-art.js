import {canvas,clamp,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {gameFont} from '../../engine/game-font.js';
import {beveled,diamond,outline,TAU,wash} from './inlay-art.js';
import {sealContact,sealGateFootprint} from './island-layout.js';
import {carveStone,etch,jewel,mirrored,runeGlyphs,scroll,stoneCourse} from './seal-stone-art.js';

// The entire silhouette fits on the south landing, below even the outer seal wave.
export const sealGateRise=126;
const ink='#17162e',gold='#c2925d',light='#ffe4ae',violet='#b79dd6';
const basalt=['#3a3754','#625e78','#25233c','#605e7e','#aba8c3'];
const brass=['#906247','#c69963','#513644','#bf9158','#ffe3af'];
const {offset,halfWidth,front,back}=sealGateFootprint;
const sigils=[[-offset,-53],[offset,-53],[0,-108]];
const rail=[[12,-99],[29,-94],[57,-94],[74,-95],[93,-99],[110,-105],[122,-112]];

function line(g,points,color,width=1) {
  outline(g,points,color,width,false);
}

function pier(g,x) {
  g.save();
  g.translate(x,(back+front)/2);
  const depth=front-back;
  stoneCourse(g,0,halfWidth,depth,7,0,5,basalt,11);
  stoneCourse(g,0,halfWidth-1,depth-2,6,5,10);
  stoneCourse(g,0,17,21,5,10,14,basalt);
  stoneCourse(g,0,18,23,6,14,16,brass);
  stoneCourse(g,0,16,19,5,16,20);
  stoneCourse(g,0,15,17,5,20,69,basalt);
  mirrored(g,side=>{
    const color=side<0?'#9694ae':'#504a69';
    line(g,[[12,-13],[12,-55]],ink,3);
    line(g,[[12,-13],[12,-55]],color,1.5);
    line(g,[[14,-19],[11,-22],[13,-25],[13,-31]],'#29233c',1);
    line(g,[[14,-20],[11.7,-22],[13.5,-25]],color,.65);
    line(g,[[14,5],[16,4],[19,2]],ink,.9);
    line(g,[[1,10],[8,10],[11,8],[14,8]],'#342c47',1.5);
  });
  stoneCourse(g,0,17,21,5,65,68,brass);
  stoneCourse(g,0,20,24,6,68,72);
  stoneCourse(g,0,22,26,6,72,76,basalt);
  g.restore();
}

function tablet(g,x) {
  g.save();
  g.translate(x,-53);
  // A deeply recessed tablet, flanked by bevels that catch the brazier light.
  const face=[[-11,-17],[11,-17],[11,10],[7,15],[0,19],[-7,15],[-11,10]];
  polygon(g,'#252140',face);
  outline(g,face,ink,3);
  outline(g,face,'#a48267',1.35);
  mirrored(g,()=>{
    line(g,[[0,-14],[6,-14],[8,-12],[8,8],[4,13],[0,15]],'#605474',1.3);
    etch(g,[[0,-18],[6,-15],[11,-15],[13,-12],[13,-9]]);
    etch(g,[[0,17],[9,11],[9,7],[12,5]]);
    line(g,[[4,17],[9,18],[11,21]],'#a09897',1);
  });
  jewel(g,0,17,3,4,'#715690');
  g.restore();
}

function brace(g) {
  const block=[[22,-80],[90,-88],[85,-74],[78,-70],[73,-62],
    [48,-54],[44,-54],[41,-60],[36,-61],[34,-65],[27,-67]];
  polygon(g,'#302743',block);
  outline(g,block,ink,1.8);
  line(g,[[25,-74],[31,-70],[38,-68],[40,-64],[47,-63],[48,-57]],'#83758a',3);
  etch(g,[[25,-75],[34,-71],[39,-71],[45,-67],[46,-61],[43,-63],[43,-65]]);
  etch(g,[[71,-67],[77,-74],[82,-75],[86,-82]]);
  // Bracket stacks step out from the capital to support the sweeping corners.
  for(let i=0;i<3;i++) {
    const x=69+i*5,y=-75-4*i;
    polygon(g,ink,beveled(x,y,15,3,1.5));
    polygon(g,i%2?'#544666':'#80605a',beveled(x,y-1,14,1.5,1));
    line(g,[[x+5,y-2],[x+12,y-2]],gold,.9);
  }
  jewel(g,41,-69,2.7,3.8,'#9f86b3');
  // A pendant drops from the end of the bronze tie, just clear of the flames.
  line(g,[[88,-83],[88,-41]],ink,2);
  line(g,[[88,-83],[88,-43]],gold,.85);
  for(const y of [-73,-68,-48]) diamond(g,88,y,1.8,1.8,'#ddad6c');
  const pendant=[[88,-68],[94,-60],[92,-55],[88,-50],[84,-55],[82,-60]];
  polygon(g,'#322a48',pendant);
  outline(g,pendant,ink,2);
  outline(g,pendant,gold,1);
  jewel(g,88,-59,3,5,violet);
}

function lintel(g,name) {
  polygon(g,ink,beveled(0,-82,88,9,4));
  polygon(g,'#4e425e',beveled(0,-83,85,7,3));
  for(const y of [-87,-76]) {
    line(g,[[-83,y],[83,y]],ink,3);
    line(g,[[-82,y],[82,y]],gold,1.2);
  }
  mirrored(g,()=>{
    for(let x=45;x<79;x+=8) {
      diamond(g,x,-81,3.9,3.3,ink);
      diamond(g,x,-81,2.3,1.9,'#ba905e');
    }
    etch(g,[[33,-77],[43,-77],[46,-81],[49,-77],[60,-77]]);
    jewel(g,62,-75,3,4,'#a296bb');
  });
  g.font=gameFont(11.5);
  g.textAlign='center';
  const half=Math.ceil(g.measureText(name).width/2)+10;
  const board=beveled(0,-80,half,10.5,4);
  polygon(g,'#281e32',board);
  outline(g,board,ink,3.5);
  outline(g,board,gold,1.5);
  outline(g,beveled(0,-80,half-2.5,8,2.8),'#71505a',1);
  for(const side of [-1,1]) jewel(g,side*(half-2),-80,2.3,3.1,'#9972b4');
  g.fillStyle=light;
  g.fillText(name,0,-76.2);
}

// Rows widen towards the viewer. The low ridge and the forward curl have
// different cross sections so that the caps follow the ends of the tile ribs.
function tile(u,v) {
  return [u*(79+45*v),-113+24*v**.89-(3+20*v)*u**6];
}

function roof(g) {
  const random=randomFrom(2130);
  const rows=5,cols=46;
  const glaze=['#232441','#363550','#414668','#565979'];
  const edge=v=>Array.from({length:cols+1},(_,i)=>tile(2*i/cols-1,v));
  const lip=edge(1);
  const fascia=lip.map(([x,y])=>[x*.955,y+6]);
  polygon(g,'#29233b',[...lip,...fascia.toReversed()]);
  line(g,fascia,ink,2.2);
  line(g,fascia.map(([x,y])=>[x,y-1.5]),gold,1);
  for(const [x,y] of fascia) {
    pixel(g,x-1.5,y-5,3,3,'#81504b');
    pixel(g,x-1,y-5,2,1,'#e5bc78');
  }
  polygon(g,ink,[...edge(0),...lip.toReversed()]);
  for(let i=0;i<cols;i++) {
    const u=2*i/cols-1,dx=2/cols;
    const rib=[];
    for(let j=0;j<rows;j++) {
      const v=j/rows,next=(j+1)/rows;
      const a=tile(u,v),b=tile(u+dx,v),c=tile(u+dx,next),d=tile(u,next);
      polygon(g,glaze[Math.floor(random()*2)+(j<2?1:0)+(i%5===0?1:0)],[a,b,c,d]);
      line(g,[d,c],ink,.7);
      rib.push(a);
      if(random()>.23) line(g,[tile(u+dx*.33,v+.03),tile(u+dx*.33,next-.04)],'#b2b6d65c',.75);
      if(j===rows-1) line(g,[d,c],'#c2b48e',1);
    }
    rib.push(tile(u,1));
    line(g,rib,'#18182e',1.8);
    line(g,rib.map(([x,y])=>[x-.65,y]),'#7b86a0',.7);
    const [x,y]=rib.at(-1);
    ellipse(g,'#101529',x,y,1.9,1.6);
    ellipse(g,'#ad9a88',x-.3,y-.4,1,.8);
  }
  const ridge=edge(0);
  line(g,ridge,ink,5);
  line(g,ridge,'#825438',3.3);
  line(g,ridge.map(([x,y])=>[x,y-1]),'#dfb675',1.3);
  mirrored(g,()=>{
    const hip=Array.from({length:11},(_,i)=>tile(1,i/10));
    line(g,hip,ink,5.4);
    line(g,hip,'#875d44',3.4);
    line(g,hip.map(([x,y])=>[x,y-.8]),'#e6c48d',1.2);
    // Paired bronze cloud hooks grow out of the ridge, not free-floating tips.
    scroll(g,73,-114,.74);
    const hook=[[91,-95],[109,-102],[121,-111],[126,-116],[125,-119],
      [122,-119],[121,-117],[118,-118],[121,-123],[127,-123],[130,-119],[129,-114],
      [133,-115],[121,-101],[104,-95]];
    polygon(g,'#86604d',hook);
    outline(g,hook,ink,1.4);
    line(g,hook.slice(0,11),'#ecc57e',1.3);
    line(g,[[101,-96],[116,-101],[126,-110],[119,-108]],'#e1b479',1.3);
    line(g,rail,ink,3.2);
    line(g,rail,'#98839a',1.15);
    jewel(g,81,-96,2.6,2.7,'#836696');
  });
}

function crest(g) {
  mirrored(g,()=>{
    const wing=[[5,-92],[18,-93],[31,-97],[41,-107],[31,-104],[20,-105],[11,-111]];
    polygon(g,'#51485f',wing);
    outline(g,wing,ink,2);
    etch(g,[[10,-95],[22,-97],[32,-101],[39,-106]]);
    scroll(g,12,-101,.95);
    jewel(g,27,-101,2,2.3,'#745d96');
  });
  const bezel=[[0,-125],[6,-120],[12,-117],[12,-105],[8,-98],[0,-91],
    [-8,-98],[-12,-105],[-12,-117],[-6,-120]];
  polygon(g,'#282641',bezel);
  outline(g,bezel,ink,2);
  outline(g,bezel,gold,1.2);
  outline(g,bezel.map(([x,y])=>[x*.78,(y+108)*.80-108]),'#777293',1);
  diamond(g,0,-92,3.5,3,light);
}

function glyph(g,i,color,width) {
  const [x,y]=sigils[i];
  for(const stroke of runeGlyphs[i]) line(g,stroke.map(([u,v])=>[x+u*1.2,y+v*1.15]),color,width);
}

export function sealGateSprite(item) {
  const w=item.width,anchor=6,h=sealGateRise+anchor;
  const seams=[[-71,-9],[-43,-5],[51,-12],[75,-77],[-67,-84],[49,-106],[-29,-91]];
  const image=carveStone(w,sealGateRise,anchor,5150,seams,g=>{
    for(const x of [-offset,offset]) pier(g,x);
    mirrored(g,()=>brace(g));
    for(const x of [-offset,offset]) tablet(g,x);
    roof(g);
    lintel(g,item.name);
    crest(g);
    for(let i=0;i<sigils.length;i++) {
      glyph(g,i,'#100f27',3.5);
      glyph(g,i,violet,1.5);
    }
  });
  return {image,w,h,anchor};
}

// Each tablet receives its own socket's arrival. A seal touch lights all three,
// including a later chapter's return to the gate without an initial trial.
export function gateRuneLight({runes,pulses,flare},i) {
  const flash=Math.max(pulses[i],flare);
  return {lit:Math.max(Math.min(1,runes[i]*2),flare),flash};
}

export function drawThresholdLight(g,{charge,flare,release}) {
  if(!charge && !flare) return;
  g.save();
  g.translate(sealContact.x,sealContact.y);
  g.globalCompositeOperation='lighter';
  g.globalAlpha*=Math.min(1,.27*charge+.73*flare+.25*Math.sin(Math.PI*release));
  wash(g,0,0,47,23,'#3478fb92');
  outline(g,beveled(0,0,22,10,7),'#67cdff',1.15);
  diamond(g,0,0,6,3,'#aeffff');
  for(const side of [-1,1]) {
    const x=side*(offset-halfWidth-5);
    line(g,[[22*side,0],[x,0]],'#5fb9ff',1);
    diamond(g,x,0,3,2,'#c3fcff');
    wash(g,x,0,14,8,'#537dff');
  }
  g.restore();
}

function resonance(g,state,time) {
  const phase=state.reduced?0:time%5/5*TAU;
  const {charge,flare,release}=state;
  const breath=state.reduced?.5:.5+.5*Math.sin(3*phase);
  g.save();
  g.globalCompositeOperation='lighter';
  g.lineCap='round';
  g.lineJoin='round';
  for(const [i,[x,y]] of sigils.entries()) {
    const {lit,flash}=gateRuneLight(state,i);
    g.save();
    g.globalAlpha*=.09+.04*breath+.28*lit+.59*flash;
    wash(g,x,y,20,i===2?17:26,lit?'#128fff':'#904cff');
    wash(g,x,y,10,15,lit?'#2eb6fb':'#b36eff');
    g.restore();
    if(!lit) continue;
    g.save();
    g.globalAlpha*=lit;
    g.globalCompositeOperation='source-over';
    glyph(g,i,'#2586c3',2.65);
    glyph(g,i,flash>.5?'#efffff':'#82f7ff',1.4+.5*flash);
    if(i<2) {
      for(const dy of [-22,17]) diamond(g,x,y+dy,2,3,'#76eaff');
      const pendantX=Math.sign(x)*88;
      diamond(g,pendantX,-59,2.1,3.8,'#83faff');
      g.globalCompositeOperation='lighter';
      wash(g,pendantX,-59,11,13,'#388bffaa');
      wash(g,x,-24,19,8,'#4d7eff6b');
    }
    g.restore();
  }
  const echo=Math.sin(Math.PI*release);
  if(charge || flare || echo) mirrored(g,()=>{
    g.globalAlpha*=Math.min(1,.21*charge+.79*flare+.38*echo);
    line(g,rail,'#3678ff81',4);
    line(g,rail,'#94faff',1.35);
    diamond(g,81,-96,2.3,2.5,'#ddfeff');
    wash(g,81,-96,19,13,'#486cfb');
    // The returning wave travels along the roof's carved channel to the tip.
    if(!release) return;
    const u=release*(rail.length-1),i=Math.floor(u);
    const [a,b]=rail[i],[c,d]=rail[i+1];
    const x=a+(c-a)*(u-i),y=b+(d-b)*(u-i);
    g.globalAlpha*=echo;
    wash(g,x,y,21,12,'#469cff');
    diamond(g,x,y,5,1.6,'#cffcff');
    diamond(g,x,y,1.3,5,'#ffffff');
  });
  g.restore();
}

function paintGate(g,item,state,time) {
  g.drawImage(item.image,-item.w/2,-sealGateRise,item.w,item.h);
  resonance(g,state,time);
}

let maskedGate;
export function drawSealGate(ctx,item,hero,state,time) {
  const {x,y,w,h,image}=item;
  const dx=hero.x-x,dy=hero.y-y-(hero.jumpHeight??0);
  const riding=hero.mounted;
  const radius=riding?50:29,height=riding?60:40;
  // Keep the opening clear at the touch point. Only mask masonry directly
  // over a passing actor, including the inscriptions on the two pillars.
  const clearance=riding?0:24*clamp((38-Math.abs(dx))/13,0,1);
  const cover=hero.y<y && Math.abs(dx)<w/2+radius && dy>-sealGateRise-height ?
    clamp((-dy-clearance)/8,0,1) : 0;
  ctx.save();
  ctx.translate(x,y);
  if(!cover) {
    paintGate(ctx,item,state,time);
  } else {
    maskedGate??=canvas(image.width,image.height);
    const g=maskedGate.getContext('2d');
    g.setTransform(2,0,0,2,w,2*sealGateRise);
    g.clearRect(-w/2,-sealGateRise,w,h);
    paintGate(g,item,state,time);
    g.save();
    g.translate(dx,dy-(riding?29:21));
    g.scale(radius,height);
    g.globalCompositeOperation='destination-out';
    g.globalAlpha=cover;
    const fade=g.createRadialGradient(0,0,.42,0,0,1);
    fade.addColorStop(0,'#000000f2');
    fade.addColorStop(.52,'#000000b8');
    fade.addColorStop(1,'#00000000');
    g.fillStyle=fade;
    g.fillRect(-1,-1,2,2);
    g.restore();
    ctx.drawImage(maskedGate,-w/2,-sealGateRise,w,h);
  }
  ctx.restore();
}
