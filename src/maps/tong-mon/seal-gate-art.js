import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {gameFont} from '../../engine/game-font.js';
import {beveled,diamond,outline} from './inlay-art.js';
import {sealGateFootprint,sealPlaza} from './island-layout.js';

const stone=['#242236','#3b354c','#534a65','#736984','#9d8eab','#bfadc0'];
const tiles=['#211e34','#342d4c','#423956','#514462','#66536e','#755a6f'];
const brass=['#624446','#89604b','#b68a62','#e4ba80'];
const P=(x,depth,height)=>[x,depth-height];

function stoneCourse(ctx,x,front,back,half,low,high,cap) {
  const rim=beveled(x,(front+back)/2,half,(front-back)/2,Math.min(5,(front-back)/3));
  const face=z=>rim.map(([px,y])=>P(px,y,z));
  const upper=face(high),lower=face(low);
  for(const [a,b,color] of [[2,3,stone[1]],[3,4,stone[2]],[4,5,stone[cap?3:2]],[5,6,stone[3]],[6,7,stone[2]]]) {
    polygon(ctx,color,[upper[a],upper[b],lower[b],lower[a]]);
  }
  polygon(ctx,stone[cap?4:3],upper);
  outline(ctx,upper.slice(3,7),stone[5],1.2,false);
  for(let i=1;i<=3;i++) {
    const px=x-half+i*half*.5;
    const y=front-high;
    detailLine(ctx,px,y+1,px+(i%2?-.6:1),front-low,stone[1]);
  }
}

function pillar(ctx,x,rng) {
  const {halfWidth,back,front}=sealGateFootprint;
  stoneCourse(ctx,x,front,back,halfWidth,0,7,false);
  stoneCourse(ctx,x,front-2,back+2,halfWidth-2,7,14,true);
  stoneCourse(ctx,x,front-4,back+4,halfWidth-5,14,19,false);
  const near=front-7,far=back+7,foot=19,top=111;
  const width=halfWidth-8;
  const shaft=beveled(x,(near+far)/2,width,(near-far)/2,4);
  const face=(a,b,c)=>polygon(ctx,c,[
    P(...shaft[a],top),P(...shaft[b],top),P(...shaft[b],foot),P(...shaft[a],foot)
  ]);
  face(2,3,stone[1]);
  face(3,4,stone[2]);
  face(4,5,stone[3]);
  face(5,6,stone[4]);
  face(6,7,stone[2]);
  const surface=near;
  for(let z=24;z<104;z+=16) {
    const y=surface-z;
    detailLine(ctx,x-width+4,y,x+width-4,y,stone[2]);
    detailLine(ctx,x-width+5,y+1,x+width-7,y+1,stone[4]);
  }
  for(let i=0;i<39;i++) {
    const dx=(rng()-.5)*(width-5)*2,z=23+rng()*83;
    pixel(ctx,x+dx,surface-z,1+rng()*3,1,i%3?stone[2]:stone[4]);
  }
  const panel=surface-76;
  const panelShape=beveled(x,panel,8.5,22,3);
  polygon(ctx,stone[1],panelShape);
  outline(ctx,panelShape,brass[1],1);
  outline(ctx,beveled(x,panel,6.5,20,2),stone[4],.65);
  const glyph=[[-1,-12],[3,-9],[-3,-5],[2,-4],[0,1],[-4,5],[4,7],[1,11],[1,14]];
  outline(ctx,glyph.map(([u,v])=>[x+u,panel+v]),'#df945f',1.4,false);
  diamond(ctx,x,panel,2.4,3.2,'#ffe2a3');
  for(const dy of [-17,17]) detailLine(ctx,x-3,panel+dy,x+3,panel+dy,brass[2]);
  stoneCourse(ctx,x,front-3,back+2,halfWidth-5,106,114,true);
  stoneCourse(ctx,x,front-1,back,halfWidth-2,114,119,false);
}

function beam(ctx,half,front,back,low,high,dark,frontColor,topColor) {
  polygon(ctx,topColor,[P(-half,back,high),P(half,back,high),P(half,front,high),P(-half,front,high)]);
  polygon(ctx,frontColor,[P(-half,front,high),P(half,front,high),P(half,front,low),P(-half,front,low)]);
  const lip=front-low;
  detailLine(ctx,-half,front-high,half,front-high,topColor,2);
  detailLine(ctx,-half,lip-1,half,lip-1,dark,2);
  for(let x=-half+6;x<half-3;x+=11) {
    pixel(ctx,x,lip-4,4,2,dark);
    pixel(ctx,x,lip-5,3,1,topColor);
  }
}

function roof(ctx,{eave,ridge,ridgeDepth,far,near,lift},rng) {
  const rowCount=7,columnCount=Math.round(eave/4.7);
  const at=(u,v,depth)=>{
    const bend=Math.abs(u)**6;
    const half=ridge+(eave-ridge)*v;
    return P(u*half,ridgeDepth+(depth-ridgeDepth)*v,
      lift+23*(1-v)**1.16+bend*(4+13*v));
  };
  for(const depth of [far,near]) {
    const lit=depth===near;
    for(let row=0;row<rowCount;row++) {
      const v0=row/rowCount,v1=(row+1)/rowCount;
      for(let col=0;col<columnCount;col++) {
        const u0=-1+2*col/columnCount,u1=-1+2*(col+1)/columnCount;
        const a=at(u0,v0,depth),b=at(u1,v0,depth),c=at(u1,v1,depth),d=at(u0,v1,depth);
        const shade=(lit?2:3)+Math.floor(rng()*2)+(row===0?1:0);
        polygon(ctx,tiles[shade],[a,b,c,d]);
        outline(ctx,[d,c,b],tiles[lit?0:1],.78,false);
        const um=u0+(u1-u0)*.36;
        if((row+col)%7!==0) {
          const head=at(um,v0+.023,depth),foot=at(um,v1-.018,depth);
          detailLine(ctx,...head,...foot,tiles[lit?4:5]);
        }
      }
    }
    const lip=Array.from({length:35},(_,i)=>at(i/17-1,1,depth));
    outline(ctx,lip,tiles[0],4,false);
    outline(ctx,lip.map(([x,y])=>[x,y-1]),brass[1],1.35,false);
    for(const side of [-1,1]) {
      const [x,y]=at(side,1,depth);
      polygon(ctx,tiles[0],[[x-9*side,y+2],[x,y],[x+7*side,y-5],[x+10*side,y-15],
        [x+3*side,y-10],[x+1*side,y-4]]);
      detailLine(ctx,x-2*side,y,x+7*side,y-11,brass[2]);
    }
  }
  const crest=Array.from({length:33},(_,i)=>at(i/16-1,0,near));
  outline(ctx,crest.map(([x,y])=>[x,y-2]),tiles[0],7,false);
  outline(ctx,crest.map(([x,y])=>[x,y-4]),brass[2],2,false);
  for(const side of [-1,1]) {
    const [x,y]=at(side,0,near);
    polygon(ctx,tiles[1],[[x-10*side,y],[x,y],[x+5*side,y-7],[x+3*side,y-16],
      [x-4*side,y-19],[x-9*side,y-13],[x-6*side,y-8]]);
    outline(ctx,[[x-10*side,y-1],[x+2*side,y-8],[x+2*side,y-15],[x-4*side,y-16]],brass[2],1.5,false);
    diamond(ctx,x-4*side,y-12,1.5,1.5,'#f1cd87');
  }
}

export function sealGateSprite(item) {
  const w=item.width+28,h=282,anchor=9,density=2;
  const base=canvas(w*density,h*density),upper=canvas(w*density,h*density);
  const back=base.getContext('2d'),roofCtx=upper.getContext('2d');
  for(const ctx of [back,roofCtx]) ctx.setTransform(density,0,0,density,w*density/2,(h-anchor)*density);

  const rng=randomFrom(5150);
  for(const side of [-1,1]) pillar(back,side*sealGateFootprint.offset,rng);
  beam(roofCtx,99,0,-33,97,112,stone[1],'#64516a','#9b8493');
  beam(roofCtx,110,3,-39,109,119,stone[0],'#4c3e55','#79677c');
  for(const side of [-1,1]) {
    const x=side*88;
    detailLine(roofCtx,x,-105,x,-92,brass[2]);
    polygon(roofCtx,stone[0],beveled(x,-85,5,8,2));
    polygon(roofCtx,'#9d603d',beveled(x,-85,3.6,5.7,1.5));
    diamond(roofCtx,x,-84,2,3.8,'#ffc680');
    detailLine(roofCtx,x,-78,x,-73,'#82433e');
  }
  roof(roofCtx,{eave:127,ridge:78,ridgeDepth:-17,far:-58,near:14,lift:129},rng);

  beam(roofCtx,76,-5,-31,145,158,tiles[0],'#5d485e','#8a6c7b');
  roof(roofCtx,{eave:102,ridge:65,ridgeDepth:-18,far:-57,near:4,lift:170},rng);

  polygon(roofCtx,stone[0],beveled(0,-104,38,9,3));
  polygon(roofCtx,'#473243',beveled(0,-104,35,7,2));
  outline(roofCtx,beveled(0,-104,36,7.5,2.5),brass[2],1.5);
  roofCtx.fillStyle='#f4d4a2';
  roofCtx.textAlign='center';
  roofCtx.textBaseline='middle';
  roofCtx.font=gameFont(10);
  roofCtx.fillText(item.name,0,-103.5);
  const crestY=-18-193;
  diamond(roofCtx,0,crestY-6,6,10,brass[0]);
  diamond(roofCtx,0,crestY-8,4,6,brass[3]);
  ellipse(roofCtx,'#c99b77',0,crestY-8,1.5,2);

  const image=canvas(base.width,base.height);
  const ctx=image.getContext('2d');
  ctx.drawImage(base,0,0);
  ctx.drawImage(upper,0,0);
  return {image,w,h,anchor,entranceLayers:{base,upper}};
}

let fadedRoof;
export function drawSealGateRoof(ctx,item,hero,cover,courtReveal) {
  const {x,y,w,h,anchor,entranceLayers:{upper}}=item;
  const left=x-w/2,top=y+anchor-h;
  const dx=hero.x-left,dy=hero.y-top-28-(hero.jumpHeight??0);
  fadedRoof??=canvas(upper.width,upper.height);
  const layer=fadedRoof.getContext('2d'),density=upper.width/w;
  layer.clearRect(0,0,upper.width,upper.height);
  layer.drawImage(upper,0,0);
  if(courtReveal>0) {
    const courtEdge=sealPlaza.y+sealPlaza.ry-top;
    const fade=layer.createLinearGradient(0,(courtEdge-38)*density,0,(courtEdge+7)*density);
    fade.addColorStop(0,'#000000f5');
    fade.addColorStop(1,'#00000000');
    layer.save();
    layer.globalCompositeOperation='destination-out';
    layer.globalAlpha=courtReveal;
    layer.fillStyle=fade;
    layer.fillRect(0,0,upper.width,(courtEdge+7)*density);
    layer.restore();
  }
  if(cover<=0) {
    ctx.drawImage(fadedRoof,left,top,w,h);
    return;
  }
  layer.save();
  layer.translate(dx*density,dy*density);
  layer.scale(33*density,51*density);
  layer.globalCompositeOperation='destination-out';
  layer.globalAlpha=cover;
  const fade=layer.createRadialGradient(0,0,.31,0,0,1);
  fade.addColorStop(0,'#000000ed');
  fade.addColorStop(.64,'#000000af');
  fade.addColorStop(1,'#00000000');
  layer.fillStyle=fade;
  layer.fillRect(-1,-1,2,2);
  layer.restore();
  ctx.drawImage(fadedRoof,left,top,w,h);
}
