import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';

const facetColors=['#555c68','#3c454f','#303843'];
const facetSeams=['#81838a','#646c79','#4d5562'];

function hexagon(x,y,rx,ry) {
  return [[x-rx,y],[x-rx*.51,y-ry],[x+rx*.52,y-ry],
    [x+rx,y],[x+rx*.50,y+ry],[x-rx*.50,y+ry]];
}

function paintShaft(g,{x,y,width,depth,height,lean},random,firelight) {
  const bottom=hexagon(x,y,width,depth);
  const cap=hexagon(x+lean,y-height,width*.93,depth*.94);
  for(const point of cap) point[1]=Math.round(point[1]+(random()-.5)*depth*.6);

  // The three exposed faces share their vertical joints. Their foot converges
  // into the stone rubble, while the chipped crown remains readable above it.
  [5,4,3].forEach((edge,index)=>{
    const next=(edge+1)%6;
    const a=cap[edge], b=cap[next], c=bottom[next], d=bottom[edge];
    polygon(g,'#252832',[a,b,c,d]);
    polygon(g,facetColors[index],[a,b,[c[0],c[1]-2],[d[0],d[1]-2]]);
    polygon(g,index===0?'#626878':'#454e5e',[
      a,b,[b[0],b[1]+height*.41],[a[0],a[1]+height*.34]
    ]);
    for(let split=0;split<2;split++) {
      const level=.28+split*.28+random()*.14, change=(random()-.48)*4;
      const left=[a[0]+(d[0]-a[0])*level,a[1]+(d[1]-a[1])*level];
      const right=[b[0]+(c[0]-b[0])*level,b[1]+(c[1]-b[1])*level];
      const middle=[(left[0]+right[0])*.5,(left[1]+right[1])*.5+change];
      detailLine(g,...left,...middle,'#20252d');
      detailLine(g,...middle,...right,'#262a32');
      detailLine(g,middle[0],middle[1]+1,right[0],right[1]+1,facetSeams[index]);
    }
    detailLine(g,...a,d[0],d[1]-2,facetSeams[index]);
    if(firelight && index===0) {
      const heel=[a[0]+(d[0]-a[0])*.65,a[1]+(d[1]-a[1])*.65];
      detailLine(g,...heel,d[0],d[1]-1,'#a57965');
    }
    for(let i=0;i<height*.37;i++) {
      const t=.10+random()*.76, side=.14+random()*.70;
      const upperX=a[0]+(b[0]-a[0])*side, lowerX=d[0]+(c[0]-d[0])*side;
      const upperY=a[1]+(b[1]-a[1])*side, lowerY=d[1]+(c[1]-d[1])*side;
      pixel(g,upperX+(lowerX-upperX)*t,upperY+(lowerY-upperY)*t,
        1,1+random()*2,i%3===0?'#8b8b8e72':'#232c377a');
    }
  });
  polygon(g,'#777975',cap);
  const top=[x+lean-width*.11,y-height-1];
  polygon(g,'#96938a',[cap[0],cap[1],cap[2],top]);
  polygon(g,'#646a6d',[cap[2],cap[3],cap[4],top]);
  polygon(g,'#81837e',[top,cap[4],cap[5],cap[0]]);
  detailLine(g,...cap[0],...cap[1],'#b1a897');
  detailLine(g,...cap[1],...cap[2],'#ada699');
  detailLine(g,...cap[5],...cap[4],'#bab098');
  const split=[top[0]+width*.24,top[1]+depth*.52];
  detailLine(g,...cap[2],...top,'#4b5056');
  detailLine(g,...top,...split,'#414851');
  detailLine(g,...split,...cap[4],'#505962');
  for(let i=0;i<width;i++) {
    pixel(g,top[0]+(random()-.42)*width*1.18,top[1]+(random()-.5)*depth,
      1+random(),1,i%3===0?'#c5b9a6':'#596266');
  }
}

function paintProp(g,{x,rx,ry,height,seed,feature}) {
  const random=randomFrom(seed);
  const width=Math.min(rx,36), depth=Math.min(ry,14);
  const shelves=[
    {x:-width*.25,y:-depth*.41,width:width*.24,depth:depth*.43,height:height*(feature?1:.85),lean:-2},
    {x:width*.26,y:-depth*.28,width:width*.25,depth:depth*.42,height:height*(feature?.77:1),lean:feature?2:0},
    {x:-width*.53,y:-depth*.02,width:width*.21,depth:depth*.37,height:height*(feature?.58:.57),lean:-1},
    {x:width*.41,y:depth*.24,width:width*.22,depth:depth*.36,height:height*(feature?.43:.52),lean:1},
    {x:-width*.08,y:depth*.30,width:width*.23,depth:depth*.37,height:height*(feature?.32:.34),lean:0}
  ];
  if(!feature) {
    for(const shaft of shelves) {
      shaft.height*=.78+random()*.22;
      shaft.lean+=(random()-.5)*3;
    }
  }
  polygon(g,'#292e36',hexagon(0,0,width*.88,depth*.80));
  for(const shaft of shelves) paintShaft(g,shaft,random,x<2000);
  for(let i=0;i<10;i++) {
    const angle=random()*Math.PI*2;
    const px=Math.cos(angle)*width*(.62+random()*.19);
    const py=Math.sin(angle)*depth*(.61+random()*.20), size=1+random()*2.1;
    polygon(g,i%3===0?'#919092':'#454d59',hexagon(px,py,size,size*.49));
  }
}

function floorSlab(g,x,y,rx,ry,index) {
  const random=randomFrom(Math.round(x)*521+Math.round(y)*193+index);
  const top=hexagon(x,y,rx,ry).map(([px,py])=>[
    px+(random()-.5)*rx*.22,py+(random()-.5)*ry*.28
  ]);
  polygon(g,'#29283177',top.map(([px,py])=>[px+1,py+1.5]));
  polygon(g,['#5c657888','#535868a2','#66657686'][index%3],top);
  const shoulder=[x+rx*(random()-.5)*.55,y-ry*.22];
  polygon(g,'#3a414e87',[top[0],shoulder,top[2],top[3],top[4],top[5]]);
  if(rx>=4) {
    polygon(g,'#a4a9b342',[top[0],top[1],shoulder,[x-rx*.72,y+ry*.14]]);
    polygon(g,'#2d364477',[shoulder,top[2],top[3],[x+rx*.22,y+ry*.24]]);
    polygon(g,'#747b8f59',[top[5],[x-rx*.14,y+ry*.15],top[4]]);
    for(let i=0;i<rx*1.5;i++) {
      g.fillStyle=i%4===0?'#b6b9c264':'#252a3772';
      g.fillRect(x+(random()-.5)*rx*1.19,y+(random()-.5)*ry*1.19,.5+random()*1.1,.5);
    }
  }
  g.beginPath();
  g.moveTo(...top[0]);
  g.lineTo(...top[1]);
  g.lineTo(...top[2]);
  g.lineWidth=.6;
  g.strokeStyle='#969bab86';
  g.stroke();
  if(index%3 && rx>=3) {
    g.beginPath();
    g.moveTo(...shoulder);
    g.lineTo(x+rx*.08,y+ry*.23);
    g.lineTo(...top[4]);
    g.strokeStyle='#252c38a2';
    g.stroke();
  }
}

export function createBasaltSite(site,props) {
  const random=randomFrom(48127);
  const [x,y]=site.center;
  const floorWidth=504, floorHeight=382;
  const floor=canvas(floorWidth*2,floorHeight*2), floorCtx=floor.getContext('2d');
  const left=x-floorWidth/2, top=y-floorHeight/2;
  floorCtx.scale(2,2);
  floorCtx.translate(-left,-top);
  floorCtx.save();
  floorCtx.translate(x,y);
  floorCtx.scale(1,.75);
  const wash=floorCtx.createRadialGradient(0,-13,16,0,-13,243);
  wash.addColorStop(0,'#53607952');
  wash.addColorStop(.65,'#4d56656a');
  wash.addColorStop(1,'#454b5c00');
  ellipse(floorCtx,wash,0,-13,243,243);
  floorCtx.restore();

  // Broken pavement accumulates at column feet. The open interior keeps
  // its original ground texture and a sparse scattering of flat fragments.
  for(const {x:px,y:py} of props) {
    for(let i=0;i<29;i++) {
      const angle=random()*Math.PI*2, distance=12+random()*55;
      const sx=px+Math.cos(angle)*distance, sy=py+Math.sin(angle)*distance*.56;
      const width=2+random()*11;
      floorSlab(floorCtx,sx,sy,width,Math.max(1,width*.38),i);
    }
  }
  for(let i=0;i<45;i++) {
    const sx=x+(random()-.5)*304, sy=y+(random()-.5)*220;
    const width=1+random()*3;
    floorSlab(floorCtx,sx,sy,width,Math.max(1,width*.46),i);
  }

  const stoneFlakes=props.flatMap(prop=>Array.from({length:4},(_,i)=>{
    const side=i%2===0?-1:1;
    return {x:prop.x+side*prop.rx*.83,y:prop.y,height:prop.height*(.43+random()*.4),
      shift:side*(10+random()*16),phase:random(),rate:.15+random()*.15,size:i===0?2:1};
  }));
  function drawFloor(g,time,reduced) {
    g.drawImage(floor,left,top,floorWidth,floorHeight);
    if(reduced) return;
    g.save();
    const opacity=g.globalAlpha;
    for(const flake of stoneFlakes) {
      const age=(time*flake.rate+flake.phase)%1;
      if(age>.48) continue;
      const progress=age/.48;
      const x=flake.x+flake.shift*progress;
      const y=flake.y-flake.height*(1-progress**1.6)+Math.sin(progress*5)*2;
      g.globalAlpha=opacity*Math.sin(progress*Math.PI)*.68;
      pixel(g,x,y,flake.size,flake.size,'#afb1ad');
      if(flake.size===2) pixel(g,x+1,y+1,1,1,'#62676f');
    }
    g.restore();
  }
  return {drawFloor,paintProp};
}
