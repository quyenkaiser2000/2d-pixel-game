import {canvas,detailLine,pixel,polygon,randomFrom} from '../../engine/pixels.js';

const bark=['#334543','#566054','#8b8b69','#a29b74'];

export function pineSprite(seed,colors,highlight,mature) {
  const image=canvas(200,264),ctx=image.getContext('2d'),random=randomFrom(seed);
  ctx.scale(2,2);
  ctx.translate(50,126);
  const lean=(random()-.5)*21, breadth=.86+random()*.22;
  const height=(mature?90:105)+random()*14;
  const trunkX=(y)=>lean*y/height+Math.sin(y*.056+seed)*y*.034;
  const trunk=[[-10,2],[-6,-3],[-3,-22],[trunkX(40)-3,-40],
    [trunkX(65)-2,-65],[trunkX(height)-1,-height],[trunkX(height)+2,-height+4],
    [trunkX(65)+2,-65],[trunkX(40)+3,-40],[4,-21],[4,-7],[11,0],[4,3],[-1,0],[-6,3]];
  polygon(ctx,bark[0],trunk);
  polygon(ctx,bark[1],[[-7,-1],[-3,-9],[-1,-28],[trunkX(48)-1,-48],
    [trunkX(78),-78],[trunkX(48)+2,-48],[2,-28],[2,-6],[5,1]]);
  detailLine(ctx,-5,-2,-2,-17,bark[2]);
  detailLine(ctx,-2,-17,trunkX(39),-39,bark[2]);
  for(let i=0;i<24;i++) {
    const y=3+random()*33,x=trunkX(y)-2+random()*5;
    pixel(ctx,x,-y,1,1+random()*3,bark[i%4]);
  }

  function tuft(x,y,rx,h,sun) {
    const edge=[];
    for(let i=0;i<16;i++) {
      const theta=i*Math.PI/8, opacity=.77+random()*.24;
      const dy=Math.sin(theta);
      edge.push([x+Math.cos(theta)*rx*opacity,y+dy*h*(dy<0?.72:1.03)*opacity]);
    }
    polygon(ctx,colors[0],edge);
    const inner=edge.map(([a,b])=>[x+(a-x)*.89-1,y+(b-y)*.72-1.4]);
    polygon(ctx,colors[1],inner);
    polygon(ctx,sun?colors[2]:colors[1],[
      [x-rx*.86,y-.4],[x-rx*.60,y-h*.43],[x-rx*.23,y-h*.66],
      [x+rx*.21,y-h*.61],[x+rx*.54,y-h*.36],[x+rx*.73,y-h*.18],
      [x+rx*.4,y+h*.01],[x+rx*.10,y+h*.21],[x-rx*.26,y+h*.18],[x-rx*.61,y-.1]
    ]);
    const count=Math.ceil(rx*1.7);
    for(let i=0;i<count;i++){
      const xx=(random()-.5)*rx*1.52, yy=(random()-.53)*h*1.12;
      if((xx/rx)**2+(yy/h)**2>.71) continue;
      const paint=sun && yy<h*.03 ? (i%5?colors[3]:highlight) : colors[1+(i%2)];
      pixel(ctx,x+xx,y+yy,1+random()*2,1,paint);
      if(i%7===0) pixel(ctx,x+xx-1,y+yy+1,1,1,paint);
    }
  }
  function bough(y,side,length,front) {
    const x=trunkX(-y), elbow=x+side*length*.56, tip=x+side*length;
    detailLine(ctx,x,y+8,elbow,y+2,bark[0],front?3:2);
    detailLine(ctx,elbow,y+2,tip,y-4,bark[0],2);
    detailLine(ctx,x,y+7,elbow,y+1,bark[1]);
    detailLine(ctx,elbow,y+1,tip,y-5,bark[2]);
    const radius=Math.max(6,length*.33);
    tuft(tip-side*radius*.43,y-4,radius*(.81+random()*.19),5+random()*3,side<0);
    tuft(elbow,y-2,radius*(.78+random()*.24),6+random()*4,side<0 || front);
    tuft(x+side*length*.24,y-3,radius*.75,5+random()*3,front);
  }
  const levels=mature?6:8;
  for(let rank=0;rank<levels;rank++) {
    const t=rank/(levels-1);
    const y=-height*(.31+t*.61)+(random()-.5)*5;
    const span=(mature?36:29)*breadth*(1-t*.79);
    const reach=span*(.72+random()*.27);
    bough(y-3,1,reach,false);
    if(rank!==0 || random()>.3) bough(y,-1,span*(.78+random()*.24),true);
    if(rank%2===1) tuft(trunkX(-y)+4,y+4,Math.max(5,span*.27),5+random()*4,true);
  }
  const tip=trunkX(height);
  tuft(tip-2,-height+5,mature?10:6,7,true);
  tuft(tip+3,-height+13,mature?13:8,7,true);
  if(!mature) detailLine(ctx,tip,-height-10,tip,-height-1,colors[2],2);
  return image;
}
