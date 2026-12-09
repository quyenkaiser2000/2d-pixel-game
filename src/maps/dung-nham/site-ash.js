import {canvas,clamp,detailLine,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {isInside} from './expedition-layout.js';

const tau=Math.PI*2;
const smooth=value=>value*value*(3-2*value);
const charcoal=['#211f27','#302f36','#414149','#515157','#636066','#77737a'];
const exhaustedAsh=['#aba298','#77757a','#969496','#4b484f'];

function edgeDistance(outline,x,y) {
  let nearest=Infinity;
  for (let i=0;i<outline.length;i++) {
    const [ax,ay]=outline[i], [bx,by]=outline[(i+1)%outline.length];
    const dx=bx-ax, dy=by-ay;
    const t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);
    nearest=Math.min(nearest,(x-ax-t*dx)**2+(y-ay-t*dy)**2);
  }
  return Math.sqrt(nearest);
}

function createAshBed(outline) {
  const xs=outline.map(([x])=>x), ys=outline.map(([,y])=>y);
  const left=Math.min(...xs), top=Math.min(...ys);
  const width=Math.max(...xs)-left, height=Math.max(...ys)-top;
  const ash=canvas(width,height), ctx=ash.getContext('2d');
  const wash=ctx.createImageData(width,height);
  const random=randomFrom(64271);
  const at=(x,y)=>4*(y*width+x);
  for (let row=0;row<height;row+=2) {
    for (let col=0;col<width;col+=2) {
      const x=left+col, y=top+row;
      if (!isInside(x+1,y+1,outline)) continue;
      const fade=smooth(clamp(edgeDistance(outline,x+1,y+1)/45,0,1));
      const deposits=.5+.27*Math.sin(y*.044+x*.018)+.16*Math.sin(y*.093-x*.015);
      const gray=Math.round(44+deposits*27+random()*8);
      const alpha=Math.round((66+deposits*49)*fade);
      for (let dy=0;dy<2 && row+dy<height;dy++) {
        for (let dx=0;dx<2 && col+dx<width;dx++) {
          const i=at(col+dx,row+dy);
          wash.data[i]=gray;
          wash.data[i+1]=gray+2;
          wash.data[i+2]=gray+10;
          wash.data[i+3]=alpha;
        }
      }
    }
  }
  ctx.putImageData(wash,0,0);

  // Soot settles in thin drifts across the existing cracked ground.
  for (let i=0;i<390;i++) {
    const x=Math.floor(random()*width), y=Math.floor(random()*height);
    if (wash.data[at(x,y)+3]<60) continue;
    const streak=i%9===0;
    ctx.globalAlpha=streak?.22:.12+random()*.13;
    const color=exhaustedAsh[i%exhaustedAsh.length];
    pixel(ctx,x,y,streak?3+random()*9:1+random()*1.5,1,color);
    if (streak) pixel(ctx,x+2,y+1,2+random()*5,1,charcoal[2]);
  }
  return {ash,left,top};
}

function createDrift() {
  const drift=canvas(88,22), ctx=drift.getContext('2d');
  const img=ctx.createImageData(drift.width,drift.height);
  const random=randomFrom(972);
  for (let y=0;y<drift.height;y++) {
    for (let x=0;x<drift.width;x++) {
      const t=x/(drift.width-1);
      const center=10+Math.sin(t*9-1.4)*1.9+Math.sin(t*16)*.9;
      const falloff=Math.max(0,1-Math.abs(y-center)/(4.2+t*5.4));
      const grain=random();
      const alpha=Math.sin(Math.PI*t)**1.5*falloff*falloff*(.56+grain*.44);
      const i=(y*drift.width+x)*4;
      img.data[i]=161+Math.round(grain*23);
      img.data[i+1]=157+Math.round(grain*21);
      img.data[i+2]=154+Math.round(grain*21);
      img.data[i+3]=Math.round(alpha*161);
    }
  }
  ctx.putImageData(img,0,0);
  return drift;
}

function rockOutline(g,x,y,rx,height,colors,random) {
  const panel=[[-.93,-.13],[-.99,-.30],[-.69,-.69],[-.39,-.73],[-.21,-.89],
    [.15,-1],[.60,-.68],[.79,-.65],[.78,-.42],[1,-.17],[.87,-.05],[.15,.03],[-.53,.03]];
  const pt=([u,v])=>[Math.round(x+u*rx),Math.round(y+v*height)];
  const face=(color,points)=>polygon(g,color,points.map(pt));
  const seam=(points,color)=>{
    for (let i=1;i<points.length;i++) detailLine(g,...pt(points[i-1]),...pt(points[i]),color);
  };
  face(colors[0],panel);
  face(colors[3],[[-.98,-.30],[-.69,-.69],[-.39,-.73],[-.21,-.89],[.15,-1],
    [.34,-.71],[.09,-.51],[-.29,-.52],[-.40,-.36]]);
  face(colors[4],[[-.69,-.69],[-.39,-.73],[-.21,-.89],[.15,-1],[.01,-.82],[-.32,-.71],[-.47,-.60]]);
  face(colors[5],[[-.21,-.89],[.15,-1],[.32,-.86],[.07,-.88]]);
  face(colors[2],[[-.98,-.30],[-.40,-.36],[-.29,-.52],[.09,-.51],[.31,-.24],[.10,.02],[-.53,.03],[-.93,-.13]]);
  face(colors[1],[[.15,-1],[.60,-.68],[.79,-.65],[.78,-.42],[1,-.17],[.87,-.05],[.10,.02],[.31,-.24],[.09,-.51],[.34,-.71]]);
  seam([[-.70,-.69],[-.39,-.73],[-.21,-.89],[.12,-.99]],colors[4]);
  seam([[-.72,-.45],[-.42,-.46],[-.37,-.54],[-.12,-.60],[.07,-.61]],'#2a282f');
  seam([[-.47,-.25],[-.32,-.27],[-.27,-.33],[.11,-.37],[.21,-.31]],'#6e697248');
  seam([[.36,-.66],[.48,-.54],[.43,-.41],[.59,-.3],[.55,-.18]],'#201e26');

  g.save();
  g.beginPath();
  for (const point of panel) g.lineTo(...pt(point));
  g.closePath();
  g.clip();
  for (let i=0;i<65;i++) {
    const u=random()*1.9-.95, v=-random();
    const [px,py]=pt([u,v]);
    pixel(g,px,py,1+(i%7===0?2:0),1,i%3===0?'#aaa3a732':'#15141c45');
  }
  g.restore();
}

function drawPetrifiedSnag(g,rx,height) {
  const point=([x,y])=>[x*rx,y*height];
  const face=(color,points)=>polygon(g,color,points.map(point));
  face('#252329',[
    [-.73,-.04],[-.36,-.12],[-.21,-.42],[-.30,-.52],[-.57,-.63],[-.76,-.82],[-.87,-.86],
    [-.63,-.82],[-.52,-.70],[-.28,-.66],[-.27,-.83],[-.11,-.98],[.09,-1],[.08,-.90],
    [-.02,-.79],[.07,-.68],[.31,-.74],[.47,-.90],[.63,-.94],[.60,-.81],[.47,-.63],
    [.21,-.51],[.13,-.37],[.33,-.16],[.70,-.04],[.31,.01],[-.25,.02]
  ]);
  face('#535157',[
    [-.37,-.09],[-.21,-.42],[-.30,-.52],[-.57,-.63],[-.76,-.82],[-.87,-.86],[-.63,-.82],
    [-.52,-.70],[-.28,-.66],[-.27,-.83],[-.11,-.98],[.08,-.99],[-.13,-.80],[-.06,-.64],
    [-.12,-.45],[-.01,-.21],[-.07,-.08]
  ]);
  face('#777178',[
    [-.76,-.82],[-.63,-.82],[-.52,-.70],[-.28,-.66],[-.27,-.83],[-.11,-.98],[.08,-.99],
    [-.18,-.88],[-.23,-.76],[-.18,-.64],[-.37,-.66],[-.54,-.68]
  ]);
  face('#625d63',[
    [.02,-.54],[.17,-.58],[.35,-.72],[.47,-.90],[.63,-.94],[.52,-.84],[.43,-.66],[.22,-.54],[.09,-.49]
  ]);
  face('#4d484d',[
    [-.11,-.52],[-.18,-.62],[-.24,-.67],[-.41,-.77],[-.35,-.77],[-.29,-.72],
    [-.20,-.70],[-.07,-.59],[-.04,-.53]
  ]);
  for (const [a,b,color] of [
    [[-.31,-.12],[-.11,-.40],'#928a89'],[[-.10,-.48],[-.06,-.62],'#8a8487'],
    [[-.04,-.37],[.13,-.24],'#17161b'],[[.05,-.21],[.25,-.12],'#68646a'],
    [[-.12,-.83],[.08,-.99],'#aaa0a080'],[[.35,-.72],[.54,-.90],'#a69c9b72']
  ]) detailLine(g,...point(a),...point(b),color);
}

function paintProp(g,{rx,ry,height,seed,feature}) {
  const random=randomFrom(seed);
  const stoneHeight=feature?height*.42:height*(.84+random()*.16);
  if (feature) drawPetrifiedSnag(g,rx,height);
  g.save();
  g.scale(seed%2?1:-1,1);
  rockOutline(g,-rx*.48,ry*.35,rx*.43,stoneHeight*(.38+random()*.18),charcoal,random);
  rockOutline(g,rx*.05,ry*.26,rx*.77,stoneHeight,charcoal,random);
  rockOutline(g,rx*.55,ry*.62,rx*.39,stoneHeight*(.32+random()*.23),charcoal,random);
  for (let i=0;i<7;i++) {
    const x=(random()-.5)*rx*1.5, y=ry*(.54+random()*.31);
    pixel(g,x-2,y,4,1,'#252330');
    pixel(g,x-2,y-1,3,1,'#706973');
  }
  g.restore();
}

export function createAshSite(site) {
  const {polygon:outline}=site;
  const bed=createAshBed(outline);
  const haze=createDrift();
  const drifts=[
    [132,450,141,18,97,.09],[157,495,172,22,127,.08],[175,549,194,21,134,.076],
    [114,571,147,27,120,.082],[191,613,152,17,141,.069],[257,427,136,21,107,.081],
    [242,508,158,24,119,.079],[161,637,116,13,84,.074]
  ];
  const random=randomFrom(1633);
  const dust=Array.from({length:29},()=>({
    x:128+random()*230,y:426+random()*215,shift:40+random()*80,
    phase:random(),speed:.12+random()*.19,size:random()<.22?2:1
  }));

  function drawFloor(g,time,reduced) {
    g.drawImage(bed.ash,bed.left,bed.top);
    if (reduced) return;
    g.save();
    const opacity=g.globalAlpha;
    for (const [i,[x,y,travel,cross,width,rate]] of drifts.entries()) {
      const phase=(time*rate+i*.277)%1;
      const fade=Math.sin(Math.PI*phase);
      const left=Math.round(x+travel*phase-width*.5);
      const top=Math.round(y+cross*phase+Math.sin(phase*tau+i)*4);
      g.globalAlpha=opacity*fade*(i%3===0?.76:.57);
      g.drawImage(haze,left,top,Math.round(width*(.8+phase*.35)),13+i%4*2);
    }
    for (const mote of dust) {
      const phase=(time*mote.speed+mote.phase)%1;
      const x=mote.x+mote.shift*phase;
      const y=mote.y+phase*12+Math.sin(phase*tau+mote.phase*9)*4;
      g.globalAlpha=opacity*Math.sin(Math.PI*phase)*.46;
      pixel(g,x,y,mote.size,1,'#bcb4a7');
    }
    g.restore();
  }

  return {drawFloor,paintProp};
}
