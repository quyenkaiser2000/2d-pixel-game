import {canvas, clamp, ellipse, pixel, polygon, randomFrom} from '../../engine/pixels.js';
import {drawPondLily} from '../tong-mon/van-kiem-art.js';
import {center, mapHeight, mapWidth, paving, pool, radiusAt, spring} from './layout.js';

const step = 3;
const smooth = t => t*t*(3-2*t);
const blend = (a,b,t) => a+(b-a)*t;
const squared = (x,y) => x*x+y*y;
const waterLeft=center.x-pool.rx-step, waterTop=center.y-pool.ry-step;

function hash(x,y) {
  const n=Math.imul(x,374761393)+Math.imul(y,668265263);
  const mixed=Math.imul(n^(n>>>13),1274126177);
  return ((mixed^(mixed>>>16))>>>0)/4294967296;
}

function noise(x,y) {
  const ix=Math.floor(x), iy=Math.floor(y);
  const u=smooth(x-ix), v=smooth(y-iy);
  return blend(blend(hash(ix,iy),hash(ix+1,iy),u),blend(hash(ix,iy+1),hash(ix+1,iy+1),u),v);
}

function causticEdge(x,y) {
  const ix=Math.floor(x), iy=Math.floor(y);
  let nearest=Infinity, next=Infinity;
  for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) {
    const ax=ix+dx, ay=iy+dy;
    const px=ax+.17+hash(ax,ay)*.66, py=ay+.17+hash(ax+51,ay-13)*.66;
    const distance=squared(px-x,py-y);
    if(distance<nearest) {
      next=nearest;
      nearest=distance;
    } else if(distance<next) next=distance;
  }
  return Math.sqrt(next)-Math.sqrt(nearest);
}

function paintWater() {
  const art=canvas(Math.ceil(pool.rx*2/step)+2,Math.ceil(pool.ry*2/step)+2), g=art.getContext('2d');
  const image=g.createImageData(art.width,art.height), data=image.data;
  const sheen=canvas(art.width,art.height), layer=sheen.getContext('2d');
  const lightImage=layer.createImageData(art.width,art.height), lightData=lightImage.data;
  for(let row=0;row<art.height;row++) for(let col=0;col<art.width;col++) {
    const x=waterLeft+col*step, y=waterTop+row*step;
    const u=(x-center.x)/pool.rx, v=(y-center.y)/pool.ry;
    const radius=Math.hypot(u,v);
    const slow=noise(x/165+21,y/115+8), broad=noise(x/367+27,y/267+12);
    const drift=noise(x/56+122,y/46+77);
    const fine=noise(x/23+6,y/29+452);
    const current=Math.sin(x*.0031-y*.009+slow*2.7)*.5+.5;
    const cloudX=(slow-.5)*72, cloudY=(broad-.5)*51;
    const shelf=smooth(clamp((radius-.43+(slow-.5)*.29)/.54,0,1));
    const shaft=Math.exp(-squared((x-540+cloudX-(y-399)*.67)/108,(y-399+cloudY)/198));
    const upwelling=Math.exp(-squared((x-spring.x+cloudX*.46)/110,(y-spring.y+cloudY*.46)/70));
    const source=Math.exp(-squared((x-spring.x)/37,(y-spring.y)/20));
    // The north-west lip blocks the light in a narrow band directly beneath the stairs.
    const lipShade=clamp((radius-.89)/.11,0,1)*clamp(.55-u*.44-v*.61,0,1);
    const bankDistance=(1-radius)*pool.ry;
    const waterline=Math.exp(-bankDistance*bankDistance/10)*(.4+drift*.6);
    const edge=causticEdge(x/43+(drift-.5)*.78,y/29+(fine-.5)*.68);
    const edgeLight=Math.pow(Math.max(0,1-edge*5.8),2);
    const broken=smooth(clamp((noise(x/73+34,y/44+9)-.20)*1.42,0,1));
    const sheet=edgeLight*broken*(.22+shelf*.86+shaft*.36)*(1-lipShade*.78);
    const grain=(hash(col+429,row-71)-.5)*2;
    const texture=(slow-.5)*14+(broad-.5)*13+(current-.5)*8+grain;
    const i=(row*art.width+col)*4;
    data[i]=13+shelf*36+shaft*14+texture*.47+upwelling*13+source*26-lipShade*19+waterline*42;
    data[i+1]=69+shelf*76+shaft*29+texture+upwelling*23+source*27-lipShade*43+waterline*36;
    data[i+2]=83+shelf*45+shaft*18+texture*.86+upwelling*19+source*17-lipShade*32+waterline*30;
    data[i+3]=255;
    lightData[i]=163;
    lightData[i+1]=235;
    lightData[i+2]=204;
    lightData[i+3]=sheet*91;
  }
  g.putImageData(image,0,0);
  layer.putImageData(lightImage,0,0);
  return {art,sheen};
}

const stoneColors=[[180,184,169],[195,195,176],[168,180,169],[189,191,171],[172,182,178]];
const treadCuts=[1,1.068,1.137,1.206];
const treadColors=[[128,157,147],[158,176,161],[182,188,169]];
const tileCuts=[.83,.896,.966];
const tileCounts=[56,64];
const tau=Math.PI*2;

function paintGardenFloor() {
  const art=canvas(320,256), g=art.getContext('2d');
  const image=g.createImageData(art.width,art.height), data=image.data;
  // Wrap the noise lattice so the garden floor also continues beyond the camera limits.
  for(let y=0;y<art.height;y++) for(let x=0;x<art.width;x++) {
    const u=x/32, v=y/32, ix=Math.floor(u), iy=Math.floor(v);
    const tx=smooth(u-ix), ty=smooth(v-iy);
    const patch=blend(blend(hash(ix,iy),hash((ix+1)%10,iy),tx),
      blend(hash(ix,(iy+1)%8),hash((ix+1)%10,(iy+1)%8),tx),ty);
    const grain=(hash(x,y)-.5)*10, i=(y*art.width+x)*4;
    data[i]=72+patch*32+grain;
    data[i+1]=99+patch*29+grain;
    data[i+2]=86+patch*15+grain*.8;
    data[i+3]=255;
  }
  g.putImageData(image,0,0);
  const random=randomFrom(73615);
  for(let i=0;i<180;i++) {
    const x=4+random()*(art.width-8), y=5+random()*(art.height-10);
    const shade=random()>.55?'#667f68':'#587563';
    pixel(g,x,y,4,1,shade);
    if(i%3===0) {
      pixel(g,x,y-2,1,2,shade);
      pixel(g,x+2,y-3,1,3,'#839973');
    } else pixel(g,x+1,y-1,2,1,'#85947a');
  }
  return art;
}

function paintGardenPixel(data,i,x,y,distance) {
  const broad=noise(x/193+8,y/143+21), fleck=noise(x/22+18,y/19+35);
  const grain=hash(x,y)-.5;
  const bank=(distance-1)*paving.ry;
  const boundary=Math.min(x,y,mapWidth-x,mapHeight-y);
  const edgeFade=smooth(clamp(boundary/48,0,1));
  // The wide south approach and the narrow side alleys flare out at the pool.
  const shoulder=12*Math.max(0,1-bank/64);
  const walkX=Math.abs(x-center.x-Math.sin((y-center.y)*.006)*8);
  const walkY=Math.abs(y-center.y-Math.sin((x-center.x)*.009)*13);
  const path=Math.min(walkX-(y>center.y?48:34),walkY-19)-shoulder;
  const gravelEdge=14+(fleck-.5)*16+(broad-.5)*25;
  const lawn=Math.min(bank,path)-gravelEdge;
  if(path<-.8+(fleck-.5)*3) {
    const row=Math.floor(y/18), py=y%18;
    const shifted=x+(row%2)*21, col=Math.floor(shifted/42), px=shifted%42;
    const color=stoneColors[Math.floor(hash(col+11,row+87)*stoneColors.length)];
    const seam=px<2 || py<2;
    let tone=(fleck-.5)*13+(broad-.5)*16+grain*6;
    if(seam) tone-=41;
    else if(px<4 || py<4) tone+=15;
    else if(px>38 || py>15) tone-=12;
    if(path>-4) tone-=12;
    data[i]=color[0]+tone-7;
    data[i+1]=color[1]+tone-5;
    data[i+2]=color[2]+tone-6;
    // Terminate in irregular flagstones at the edge of the playable garden.
    data[i+3]=255*clamp((boundary-4-hash(col,row)*18)/14,0,1);
  } else if(lawn<7) {
    const wet=clamp(1-bank/6,0,1);
    const tone=(fleck-.5)*23+grain*24+(broad-.5)*16-wet*34;
    data[i]=158+tone;
    data[i+1]=163+tone;
    data[i+2]=137+tone;
    data[i+3]=235*smooth(clamp((7-lawn)/12,0,1))*edgeFade;
  } else {
    const sun=broad*.75+noise(x/78-y/157+67,y/65+4)*.25;
    const lit=sun>.50;
    data[i]=lit?189:32;
    data[i+1]=lit?182:66;
    data[i+2]=lit?121:64;
    data[i+3]=Math.abs(sun-.5)*235*edgeFade*smooth(clamp((lawn-7)/18,0,1));
  }
}

function paintPaving() {
  const art=canvas(mapWidth/2,mapHeight/2), g=art.getContext('2d');
  const image=g.createImageData(art.width,art.height), data=image.data;
  for(let row=0;row<art.height;row++) for(let col=0;col<art.width;col++) {
    const x=col*2+1, y=row*2+1;
    const depth=radiusAt(x,y,pool);
    if(depth<1) continue;
    const distance=radiusAt(x,y,paving);
    if(distance>1) {
      paintGardenPixel(data,(row*art.width+col)*4,x,y,distance);
      continue;
    }

    const angle=(Math.atan2((y-center.y)/paving.ry,(x-center.x)/paving.rx)+tau)/tau;
    const near=(y-center.y)/paving.ry;
    const sunlight=-(x-center.x)/paving.rx*.48-near*.64;
    const speck=noise(x*.105+5,y*.118+17);
    const marks=hash(col+241,row+63);
    let color, tone, moss=0;
    if(depth<treadCuts.at(-1)) {
      const tread=treadCuts.findIndex(limit=>depth<limit)-1;
      const inner=depth-treadCuts[tread], outer=treadCuts[tread+1]-depth;
      const position=angle*(53+tread*5)+tread*.5, fraction=position%1;
      const segment=Math.floor(position);
      const face=.011+Math.max(0,-near)*.023;
      color=treadColors[tread];
      tone=(speck-.5)*10+(hash(segment,44+tread)*10-5)+sunlight*6;
      // The inside tread edges drop toward the water. More of each face is visible on the far side.
      if(tread===0 && inner<.014) tone-=40;
      else if(inner<.009) tone+=20;
      if(outer<face) tone-=30+23*(1-outer/face)+sunlight*10;
      else if(outer<face+.009) tone-=8;
      if(fraction<.033) tone-=22;
      else if(fraction<.063 && outer>=face) tone+=8;
      if(tread<2 && (inner<.013 || Math.min(fraction,1-fraction)<.14)) {
        const damp=noise(x*.063+8,y*.085+30);
        moss=clamp((damp+speck*.45-.7)*2.8,0,.68)*(1-tread*.4);
      }
    } else if(distance>.965) {
      const position=angle*88, fraction=position%1;
      color=stoneColors[Math.floor(hash(Math.floor(position),53)*stoneColors.length)];
      tone=distance>.994?-21:distance>.987?10:3;
      if(fraction<.051) tone-=10;
      // Two thin brass rails surround a chain of worn jade and ochre lozenges.
      const across=(distance-.965)/.035;
      const lozenge=Math.abs(fraction-.5)*2+Math.abs(across-.5)*1.8;
      if(Math.abs(across-.19)<.054 || Math.abs(across-.80)<.054) {
        color=[165,145,100];
        tone+=speck*9;
      } else if(lozenge<.43) {
        color=lozenge<.28?[91,130,116]:[184,161,108];
      }
      tone+=sunlight*9;
    } else if(depth<1.225) {
      const position=angle*110;
      color=[151,142,113];
      tone=(speck-.5)*9+(position%1<.055?-17:5);
      if(depth<1.212) tone+=15;
    } else {
      const course=distance<tileCuts[1]?0:1;
      const count=tileCounts[course];
      const position=angle*count+course*.5, tile=Math.floor(position), fraction=position-tile;
      const seam=Math.min(distance-tileCuts[course],tileCuts[course+1]-distance);
      color=stoneColors[Math.floor(hash(tile+17,course+43)*stoneColors.length)];
      tone=(speck-.5)*13+(noise(x*.027,y*.041)-.5)*10+marks*3;
      if(seam<.003 || fraction<.034) tone-=50;
      else if((distance-tileCuts[course])<.008 || fraction<.061) tone+=17;
      else if(seam<.008 || fraction>.965) tone-=19;
      if(marks>.985 && seam>.011) tone-=23;
      tone+=sunlight*7;
    }
    const i=(row*art.width+col)*4;
    data[i]=blend(color[0]+tone+sunlight*3,83+speck*24,moss);
    data[i+1]=blend(color[1]+tone,113+speck*30,moss);
    data[i+2]=blend(color[2]+tone-sunlight*4,87+speck*21,moss);
    data[i+3]=255;
  }
  g.putImageData(image,0,0);
  return art;
}

function paintLotuses() {
  const random=randomFrom(211038);
  const groups=[
    [496,312,7],[726,277,8],[427,427,8],[810,391,7],
    [535,561,6],[713,604,8],[857,503,5]
  ];
  return groups.map(([x,y,count], groupIndex)=>{
    const art=canvas(102,70), g=art.getContext('2d');
    const pads=Array.from({length:count},(_,i)=>{
      const phase=random()*Math.PI*2, distance=6+random()*35;
      return {
        x:51+Math.cos(phase)*distance,y:35+Math.sin(phase)*distance*.59,
        size:3.2+random()*4,flower:i<2||i===5&&groupIndex%2===0
      };
    }).sort((a,b)=>a.y-b.y);
    for(const pad of pads) {
      g.save();
      g.translate(Math.round(pad.x),Math.round(pad.y));
      g.scale(1.32,1.32);
      drawPondLily(g,0,0,pad.size,pad.flower,random);
      g.restore();
    }
    return {x,y,art};
  });
}

function paintMist() {
  const mist=canvas(144,44), g=mist.getContext('2d');
  const image=g.createImageData(mist.width,mist.height), data=image.data;
  for(let y=0;y<mist.height;y++) for(let x=0;x<mist.width;x++) {
    const u=(x+.5)/mist.width;
    const drift=Math.sin(u*7)*4+(noise(u*6+9,2)-.5)*7;
    const distance=(y-22-drift)/13;
    const falloff=smooth(clamp(1-Math.abs(2*u-1),0,1));
    const texture=.54+noise(u*8+9,y*.12+5)*.46;
    const distanceSquared=distance*distance;
    const ribbon=Math.exp(-distanceSquared*3);
    const halo=Math.exp(-distanceSquared*1.25);
    const fadedEdge=smooth(Math.min(1,y/8,(mist.height-1-y)/8));
    const i=(y*mist.width+x)*4;
    data[i]=214;
    data[i+1]=243;
    data[i+2]=234;
    data[i+3]=(ribbon*86+halo*55)*texture*falloff*fadedEdge;
  }
  g.putImageData(image,0,0);
  return mist;
}

const mistBanks=[
  [499,340,1.02,.2],[735,382,1.05,1.4],[563,468,1.18,2.7],
  [784,518,.94,.8],[550,583,.99,1.2]
];

function drawHornwort(g,x,y,seed) {
  const random=randomFrom(seed);
  g.save();
  g.globalAlpha=.66;
  for(let i=0;i<6;i++) {
    const bottom=x+(i-2.5)*2.8;
    const height=21+random()*15, bend=(random()-.45)*24;
    const stem=i%2===0?'#498976':'#277260', leaflet=i%3===0?'#70ad87':'#52977e';
    const stemX=t=>bottom+bend*t*t+Math.sin(t*4+i)*2;
    for(let row=0;row<=height;row++) {
      const t=row/height, px=stemX(t), py=y-row;
      pixel(g,px,py,1,1,stem);
      if(row<5 || row%4!==0) continue;
      const spread=2+Math.sin(t*Math.PI)*6;
      for(const side of [-1,1]) for(let n=1;n<=spread;n++) {
        const stepY=n*(.4+t*.48);
        pixel(g,px+side*n,py-stepY,1,1,leaflet);
        if(n%2===0 && n<spread-1) pixel(g,px+side*n,py-stepY+2,1,1,stem);
      }
    }
    const tip=stemX(1);
    pixel(g,tip,y-height-1,1,3,leaflet);
  }
  g.restore();
}

const hornwort=[
  [536,354,13],[448,485,74],[460,491,62],[770,333,46],[837,461,72],
  [814,553,21],[575,604,11],[589,609,58],[683,517,10]
];

function paintSubmergedStones(g) {
  const random=randomFrom(50914);
  for(let cluster=0;cluster<33;cluster++) {
    const angle=(cluster+random()*.72)*tau/33;
    const radius=.68+random()*.22;
    const x=center.x+Math.cos(angle)*pool.rx*radius;
    const y=center.y+Math.sin(angle)*pool.ry*radius;
    const count=3+Math.floor(random()*5);
    for(let i=0;i<count;i++) {
      const px=Math.round(x+(random()-.5)*35), py=Math.round(y+(random()-.5)*15);
      const w=1.8+random()**2*7, h=w*(.35+random()*.24);
      // The offset shadow and broken upper face remain visible through the shallow water.
      ellipse(g,'rgba(10,61,67,.28)',px+2,py+2,w*1.16,h*.91);
      polygon(g,'rgba(53,106,100,.65)',[
        [px-w,py],[px-w*.49,py-h],[px+w*.37,py-h*1.14],
        [px+w,py-h*.31],[px+w*.67,py+h*.63],[px-w*.48,py+h*.48]
      ]);
      polygon(g,'rgba(157,187,146,.48)',[
        [px-w,py],[px-w*.49,py-h],[px+w*.37,py-h*1.14],
        [px+w*.56,py-h*.61],[px-w*.41,py-h*.21]
      ]);
    }
  }
}

export function drawWaterRing(g,x,y,rx,ry,start,end,color) {
  const angleStep=Math.min(.15,1.6/Math.max(rx,1));
  for(let a=start;a<end;a+=angleStep) {
    const facet=Math.cos(a*5)*.7+Math.sin(a*2.5)*.55;
    pixel(g,x+Math.cos(a)*(rx+facet),y+Math.sin(a)*(ry+facet*.3),2,1,color);
  }
}

function drawSpring(g,time) {
  const {x,y}=spring;
  for(let i=0;i<3;i++) {
    const wave=(time*.40+i/3+.11)%1, radius=9+wave*63;
    g.globalAlpha=Math.sin(wave*Math.PI)*(.58-wave*.31);
    drawWaterRing(g,x+i*2,y-i,radius,radius*.41,i*.97,3.3+i*.91,'#b9e8d3');
    drawWaterRing(g,x+i*2,y-i,radius-3,radius*.41-1,4.45+i*.2,6.1+i*.37,'#91d4bd');
  }
  for(let i=0;i<7;i++) {
    const surge=(time*.67+i*.285)%1;
    const offset=(i*7)%15-7;
    g.globalAlpha=Math.sin(surge*Math.PI)*.70;
    pixel(g,x+offset+(surge-.5)*6,y-surge*10+(i%3)*2,2+i%4,1,'#e5f4d9');
  }
  for(let i=0;i<19;i++) {
    const age=(time*(.36+(i%5)*.029)+i*.137)%1;
    const drift=(i*13)%29-14, rise=10+(i*7)%23;
    const spread=(age+.42)*drift;
    g.globalAlpha=Math.sin(age*Math.PI)*.76;
    pixel(g,x+spread,y-age*rise+(i%4)*2-2,1+i%3,i%4===0?2:1,i%3===0?'#e1f8d9':'#96e6d5');
  }
  g.globalAlpha=1;
}

export function createTerrain() {
  const {art,sheen}=paintWater(), lotus=paintLotuses(), mist=paintMist();
  const stone=paintPaving(), garden=paintGardenFloor();
  const patterns=new WeakMap();
  const bed=canvas(art.width*step,art.height*step), bedPaint=bed.getContext('2d');
  bedPaint.imageSmoothingEnabled=false;
  bedPaint.drawImage(art,0,0,bed.width,bed.height);
  bedPaint.save();
  bedPaint.translate(-waterLeft,-waterTop);
  paintSubmergedStones(bedPaint);
  for (const [x,y,seed] of hornwort) drawHornwort(bedPaint,x,y,seed);
  bedPaint.restore();
  bedPaint.drawImage(sheen,0,0,bed.width,bed.height);
  const random=randomFrom(84127);
  const motes=Array.from({length:107},()=>({
    x:180+random()*924,y:170+random()*615,phase:random(),
    warm:random()<.28
  }));

  function drawWater(g) {
    g.drawImage(bed,waterLeft,waterTop);
  }

  function drawWaterLife(g,time) {
    for(const {x,y,art:group} of lotus) {
      const drift=Math.sin(time*.37+x*.1)*1.6;
      g.drawImage(group,Math.round(x-group.width/2+drift),Math.round(y-group.height/2-drift*.5));
    }
    for(const {x,y,phase,warm} of motes) {
      g.globalAlpha=Math.sin(((time*(.15+phase*.12)+phase)%1)*Math.PI)**3*.51;
      pixel(g,x+Math.sin(time*.4+phase*7)*3,y,warm?2:1,1,warm?'#eadba4':'#baece0');
    }
    g.globalAlpha=1;
    g.save();
    g.imageSmoothingEnabled=true;
    for(const [x,y,scale,phase] of mistBanks) {
      const shift=Math.sin(time*.17+phase)*41;
      const lift=Math.sin(time*.13+phase)*9;
      const width=mist.width*scale*3.05, height=mist.height*scale*2.75;
      g.globalAlpha=.86+Math.sin(time*.22+phase)*.12;
      g.drawImage(mist,x+shift-width/2,y+lift-height/2,width,height);
    }
    g.restore();
    drawSpring(g,time);
  }

  function drawPaving(g, bounds) {
    if(!patterns.has(g)) patterns.set(g,g.createPattern(garden,'repeat'));
    g.fillStyle=patterns.get(g);
    g.fillRect(bounds.x-2,bounds.y-2,bounds.width+4,bounds.height+4);
    g.drawImage(stone,0,0,mapWidth,mapHeight);
  }

  return {drawWater,drawWaterLife,drawPaving};
}
