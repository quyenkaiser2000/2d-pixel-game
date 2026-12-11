import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {outline,path} from './inlay-art.js';
import {citadelFlights,citadelGroundY,citadelLandings,citadelPlatform,citadelStairCheek,citadelView,
  courtAxis} from './plaza-layout.js';
import {drawApproach} from './van-kiem-architecture.js';

const stairStone={
  wall:['#42464a','#76776c','#686b62','#b3b19c','#a09f8d','#dfd2b0','#777a70','#979989','#666d66','#c1bda3'],
  finial:['#565951','#a5a38c','#c4bf9d','#d6caa5','#6e5743','#c49b53','#fae2a1'],
  tread:['#bab8a2','#c2bda5','#b1b29e'],riser:['#626a63','#70746a'],nose:'#e4d8b8',
  shadow:'#4e5752',joint:'#8d9182',riserJoint:'#575e55',fleck:'#767d6a50',
  landing:['#b3b39f','#94998b','#8b9080','#656c63','#d9bb79'],groundShadow:'#353e426c'
};
const rockTones=['#687374','#546366','#4d5d61','#5d6b6e','#45565b','#586666'];
const widthAtTop=citadelFlights[0].topWidth/2;
const terraceLift=citadelGroundY(0)-citadelView.doorY;
const rimHeights=[.36,.23,.23,.36,.55,.74,.83,.88,.94,1.13,1.13,.94,.88,.83,.74,.55];
const rim=citadelPlatform.map(([x,y],i)=>[x+(courtAxis-x)*.029,
  y-terraceLift*rimHeights[i]]);

function mountain(ctx) {
  const random=randomFrom(25184);
  polygon(ctx,'#293a476c',citadelPlatform.map(([x,y])=>[x+7,y+7]));
  polygon(ctx,'#414f57',citadelPlatform);
  polygon(ctx,'#6a7676',rim);
  for(let i=3;i<rim.length;i++) {
    const next=(i+1)%rim.length, a=rim[i],b=rim[next],c=citadelPlatform[next],d=citadelPlatform[i];
    const face=[a,b,c,d];
    polygon(ctx,rockTones[(i-3)%rockTones.length],face);
    ctx.save();
    path(ctx,face);
    ctx.clip();
    const left=Math.min(a[0],b[0],c[0],d[0]),right=Math.max(a[0],b[0],c[0],d[0]);
    const top=Math.min(a[1],b[1]),bottom=Math.max(c[1],d[1]);
    for(let x=left-10;x<right+10;) {
      const w=13+random()*32,y=top+random()*19,drift=random()*26-12,foot=bottom+8;
      const shoulder=[x+w*.66,y+23+random()*23],toe=[x+drift+w*.65,foot];
      const split=[x+drift*.55,y+(foot-y)*.58];
      polygon(ctx,i<9?'#31474e80':'#394d547e',[[x,y-18],[x+w,y+3],shoulder,toe,split]);
      polygon(ctx,'#a0ada344',[[x-1,y-15],[x+7,y-4],split,toe,[x+drift-7,foot-2],[x-7,y+31]]);
      outline(ctx,[shoulder,[shoulder[0]-w*.23,shoulder[1]+9],split], '#455254',1.1,false);
      for(let j=0;j<4;j++) {
        const px=x+random()*w,py=y+15+random()*(foot-y);
        outline(ctx,[[px-1,py],[px+5,py+2],[px+9+random()*9,py+1]],'#b0b2a23d',1,false);
      }
      x+=w;
    }
    ctx.restore();
    outline(ctx,[a,b],'#a7afa485',1.1,false);
  }
}

function retainingWall(ctx,side) {
  const x=offset=>courtAxis+side*offset;
  const left=x(side<0?450:48);
  const edge=[[widthAtTop,434],[226,434],[249,415],[354,415],[386,398],[444,398]];
  const front=[[439,440],[390,465],[351,495],[255,510],[232,505],[104,516]];
  const wall=[...edge,...front].map(([u,v])=>[x(u),v]);
  polygon(ctx,'#6b7068',wall);
  ctx.save();
  path(ctx,wall);
  ctx.clip();
  for(let y=399,row=0;y<516;y+=9,row++) {
    pixel(ctx,left,y,402,8,row%3===0?'#949385':row%3===1?'#81857a':'#777c74');
    pixel(ctx,left,y+1,402,1,'#b9b5a077');
    for(let u=59+row%2*17;u<449;u+=32) pixel(ctx,x(u),y,1,8,'#596260');
  }
  ctx.restore();
  outline(ctx,edge.map(([u,v])=>[x(u),v]),'#4c5757',7,false);
  outline(ctx,edge.map(([u,v])=>[x(u),v-2]),'#c3bfab',2.4,false);
  for(const [u,y,w] of [[165,453,84],[298,432,83],[414,412,34]]) {
    const mid=x(u),half=w/2;
    pixel(ctx,mid-half,y,w,11,'#606864');
    pixel(ctx,mid-half+2,y+1,w-4,9,'#999b8b');
    for(let dx=-half+9;dx<half-6;dx+=8) {
      outline(ctx,[[mid+dx-3,y+6],[mid+dx,y+3],[mid+dx+3,y+6],[mid+dx,y+8]],'#c4b58c',.9);
    }
  }
  for(const [u,v,depth] of [[110,434,75],[224,433,72],[351,414,70],[416,398,53]]) {
    const a=x(u)-7;
    polygon(ctx,'#565f5c',[[a,v],[a+14,v],[a+17,v+depth],[a-2,v+depth]]);
    polygon(ctx,'#999b8c',[[a+1,v],[a+10,v],[a+12,v+depth-3],[a-1,v+depth-3]]);
    pixel(ctx,a-3,v+depth-6,21,5,'#777b6f');
    pixel(ctx,a-3,v+depth-6,21,1,'#b4b29d');
  }
}

function balustrade(ctx,a,b,y) {
  pixel(ctx,a,y-13,b-a,12,'#414a4b');
  pixel(ctx,a,y-3,b-a,3,'#aaa996');
  for(let x=a+5;x<b;x+=6) {
    pixel(ctx,x,y-12,2,9,'#b7b5a0');
    pixel(ctx,x+2,y-12,1,9,'#747d75');
  }
  pixel(ctx,a,y-15,b-a,3,'#9da194');
  pixel(ctx,a,y-16,b-a,1,'#d5cbb1');
  for(let x=a;x<=b;x+=(b-a)/4) {
    pixel(ctx,x-2,y-20,5,19,'#bcb9a3');
    pixel(ctx,x+2,y-19,1,18,'#717972');
    ellipse(ctx,'#d8c494',x+.4,y-21,2.9,2);
  }
}

export function drawCitadelGround(ctx) {
  mountain(ctx);
  for(const side of [-1,1]) retainingWall(ctx,side);
  const x=courtAxis,door=citadelView.doorY;
  polygon(ctx,'#aca995',[[x-61,door-4],[x+61,door-4],[x+widthAtTop,door],[x-widthAtTop,door]]);
  drawApproach(ctx,citadelFlights,citadelLandings,citadelStairCheek,stairStone,71831,(g,x,top,bottom,ink,trim)=>{
    const y=(top+bottom)/2;
    const mark=[[x-15,y],[x-8,y-5],[x+8,y-5],[x+15,y],[x+8,y+5],[x-8,y+5]];
    polygon(g,ink,mark);
    outline(g,mark,trim,1.2);
    outline(g,[[x-6,y+2],[x-4,y-2],[x+4,y-2],[x+6,y+2]],trim,1,false);
  });
}

export function drawCitadelRails(ctx) {
  const x=courtAxis;
  for(const [left,right,y] of [[-442,-388,398],[-355,-249,415],[-225,-70,434],
    [70,225,434],[249,355,415],[388,442,398]]) balustrade(ctx,x+left,x+right,y);
}
