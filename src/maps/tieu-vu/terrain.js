import {canvas, clamp, pixel, randomFrom} from '../../engine/pixels.js';
import {drawPondLily} from '../tong-mon/van-kiem-art.js';
import {center, mapHeight, mapWidth, paving, pool, radiusAt, spring} from './layout.js';

const step = 3;
const smooth = t => t*t*(3-2*t);
const blend = (a,b,t) => a+(b-a)*t;
const squared = (x,y) => x*x+y*y;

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
  const art=canvas(Math.ceil(mapWidth/step),Math.ceil(mapHeight/step)), g=art.getContext('2d');
  const image=g.createImageData(art.width,art.height), data=image.data;
  const sheen=canvas(art.width,art.height), layer=sheen.getContext('2d');
  const lightImage=layer.createImageData(art.width,art.height), lightData=lightImage.data;
  for(let row=0;row<art.height;row++) for(let col=0;col<art.width;col++) {
    const x=col*step, y=row*step;
    const slow=noise(x/165+21,y/115+8), broad=noise(x/367+27,y/267+12);
    const drift=noise(x/56+122,y/46+77);
    const fine=noise(x/23+6,y/29+452);
    const current=Math.sin(x*.0031-y*.009+slow*2.7)*.5+.5;
    const basin=squared((x-spring.x)/570,(y-spring.y)/450);
    const cloudX=(slow-.5)*72, cloudY=(broad-.5)*51;
    const westDepth=Math.exp(-squared((x-413+cloudX)/155,(y-452+cloudY)/122));
    const eastDepth=Math.exp(-squared((x-852+cloudX)/171,(y-566+cloudY)/128));
    const shallows=Math.exp(-squared((x-780+cloudX)/336,(y-396+cloudY)/141))*.11+
      Math.exp(-squared((x-552+cloudX)/196,(y-645+cloudY)/153))*.18;
    const upwelling=Math.exp(-squared((x-spring.x+cloudX*.46)/110,(y-spring.y+cloudY*.46)/70));
    const source=Math.exp(-squared((x-spring.x)/37,(y-spring.y)/20));
    const depth=smooth(clamp(.28+broad*.43+slow*.28+current*.17-basin*.18-
      westDepth*.26-eastDepth*.31+shallows,0,1));
    const edge=causticEdge(x/43+(drift-.5)*.78,y/29+(fine-.5)*.68);
    const edgeLight=Math.pow(Math.max(0,1-edge*5.8),2);
    const broken=smooth(clamp((noise(x/73+34,y/44+9)-.20)*1.42,0,1));
    const sheet=edgeLight*broken*(.4+.7*depth);
    const grain=(hash(col+429,row-71)-.5)*2;
    const light=depth*30+upwelling*15+grain;
    const i=(row*art.width+col)*4;
    data[i]=15+light+upwelling*12+source*14;
    data[i+1]=59+light*2.02+upwelling*20+source*18;
    data[i+2]=59+light*1.52+upwelling*21+source*16+current*3;
    data[i+3]=255;
    lightData[i]=136;
    lightData[i+1]=209;
    lightData[i+2]=178;
    lightData[i+3]=sheet*74;
  }
  g.putImageData(image,0,0);
  layer.putImageData(lightImage,0,0);
  return {art,sheen};
}

const stoneColors=[[180,181,161],[192,191,171],[175,181,165],[188,188,166],[183,185,173]];
const treadCuts=[1,1.068,1.137,1.206];
const treadColors=[[148,159,145],[165,172,157],[178,180,163]];
const tileCuts=[.83,.896,.966];
const tileCounts=[56,64];
const tau=Math.PI*2;

function paintCourtyard() {
  const tileWidth=62, tileHeight=25, tilesAcross=12, tilesDown=16;
  const art=canvas(tileWidth*tilesAcross,tileHeight*tilesDown), g=art.getContext('2d');
  const image=g.createImageData(art.width,art.height), data=image.data;
  for(let y=0;y<art.height;y++) for(let x=0;x<art.width;x++) {
    const row=Math.floor(y/tileHeight), py=y%tileHeight;
    const shifted=x+(row%2)*tileWidth/2;
    const col=Math.floor(shifted/tileWidth)%tilesAcross, px=shifted%tileWidth;
    const color=stoneColors[Math.floor(hash(col+42,row+48)*stoneColors.length)];
    let tone=(noise((col*47+px)*.10,(row*29+py)*.15)-.5)*14;
    const crack=hash(col+5,row+24)>.77 && px>3 && px<tileWidth-8 &&
      Math.abs(py-5-(px-21)*.24-noise(px*.15,col+row)*4)<.5;
    if(py===0 || px===0) tone-=47;
    else if(py===1 || px===1) tone+=21;
    else if(py===tileHeight-1 || px===tileWidth-1) tone-=17;
    if(crack) tone-=21;
    if(hash(px+col*62,py+row*25)>.991) tone-=15;
    const i=(y*art.width+x)*4;
    data[i]=color[0]+tone-4;
    data[i+1]=color[1]+tone-3;
    data[i+2]=color[2]+tone-4;
    data[i+3]=255;
  }
  g.putImageData(image,0,0);
  return art;
}

function paintPaving() {
  const art=canvas(mapWidth/2,mapHeight/2), g=art.getContext('2d');
  const image=g.createImageData(art.width,art.height), data=image.data;
  for(let row=0;row<art.height;row++) for(let col=0;col<art.width;col++) {
    const x=col*2+1, y=row*2+1;
    const depth=radiusAt(x,y,pool);
    if(depth<1) continue;
    const distance=radiusAt(x,y,paving);
    if(distance>1) continue;

    const angle=(Math.atan2((y-center.y)/paving.ry,(x-center.x)/paving.rx)+tau)/tau;
    const near=(y-center.y)/paving.ry;
    const speck=noise(x*.105+5,y*.118+17);
    const marks=hash(col+241,row+63);
    let color, tone;
    if(depth<treadCuts.at(-1)) {
      const tread=treadCuts.findIndex(limit=>depth<limit)-1;
      const inner=depth-treadCuts[tread], outer=treadCuts[tread+1]-depth;
      const position=angle*(53+tread*5)+tread*.5, fraction=position%1;
      const segment=Math.floor(position);
      const face=.011+Math.max(0,-near)*.023;
      color=treadColors[tread];
      tone=(speck-.5)*10+(hash(segment,44+tread)*10-5)+near*7;
      // The inside tread edges drop toward the water. More of each face is visible on the far side.
      if(tread===0 && inner<.014) tone-=40;
      else if(inner<.009) tone+=20;
      if(outer<face) tone-=26+22*(1-outer/face);
      else if(outer<face+.009) tone-=8;
      if(fraction<.033) tone-=22;
      else if(fraction<.063 && outer>=face) tone+=8;
    } else if(distance>.965) {
      const position=angle*88, fraction=position%1;
      color=stoneColors[Math.floor(hash(Math.floor(position),53)*stoneColors.length)];
      tone=distance>.995?-13:distance>.981?1:5;
      if(fraction<.051) tone-=10;
      tone-=near*4;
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
      tone-=near*4;
    }
    const i=(row*art.width+col)*4;
    data[i]=color[0]+tone;
    data[i+1]=color[1]+tone;
    data[i+2]=color[2]+tone;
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
  const stone=paintPaving(), courtyard=paintCourtyard();
  const patterns=new WeakMap();
  const plants=canvas(mapWidth,mapHeight), plantPaint=plants.getContext('2d');
  for (const [x,y,seed] of hornwort) drawHornwort(plantPaint,x,y,seed);
  const random=randomFrom(84127);
  const motes=Array.from({length:107},()=>({
    x:180+random()*924,y:170+random()*615,phase:random(),
    warm:random()<.28
  }));

  function drawWater(g) {
    g.drawImage(art,0,0,mapWidth,mapHeight);
    g.drawImage(plants,0,0);
    g.drawImage(sheen,0,0,mapWidth,mapHeight);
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
    if(!patterns.has(g)) patterns.set(g,g.createPattern(courtyard,'repeat'));
    g.fillStyle=patterns.get(g);
    g.fillRect(bounds.x-2,bounds.y-2,bounds.width+4,bounds.height+4);
    g.drawImage(stone,0,0,mapWidth,mapHeight);
  }

  return {drawWater,drawWaterLife,drawPaving};
}
