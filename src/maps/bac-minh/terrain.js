import {canvas, clamp, pixel, polygon, randomFrom} from '../../engine/pixels.js';
import {mapHeight, mapWidth, shoreX, spawn, waterAt} from './layout.js';

const sampleStep=3;
const tau=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=value=>{
  const t=clamp(value,0,1);
  return t*t*(3-2*t);
};

function hash(x,y) {
  let h=Math.imul(x,374761393)+Math.imul(y,668265263);
  h=Math.imul(h^(h>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967296;
}

function noise(x,y) {
  const ix=Math.floor(x), iy=Math.floor(y);
  const u=smooth(x-ix), v=smooth(y-iy);
  return mix(mix(hash(ix,iy),hash(ix+1,iy),u),mix(hash(ix,iy+1),hash(ix+1,iy+1),u),v);
}

const cellCount=128;
const cells=Array.from({length:cellCount},(_,y)=>Array.from({length:cellCount},(_,x)=>[
  .18+hash(x,y)*.64,.18+hash(x+63,y-35)*.64
]));

function caustic(x,y) {
  const ix=Math.floor(x), iy=Math.floor(y);
  let nearest=Infinity, second=Infinity;
  for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++) {
    const [u,v]=cells[(iy+dy)&(cellCount-1)][(ix+dx)&(cellCount-1)];
    const d=(ix+dx+u-x)**2+(iy+dy+v-y)**2;
    if (d<nearest) {
      second=nearest;
      nearest=d;
    } else if (d<second) second=d;
  }
  return Math.max(0,1-(Math.sqrt(second)-Math.sqrt(nearest))*7.9)**2;
}

const drySand=[220,195,149], wetSand=[132,138,99], bluff=[83,113,80];
const shoreLight=[112,202,168], reefGreen=[34,156,136], shelfBlue=[18,101,120], deepBlue=[9,57,83];
const shelfStone=[124,133,119];

function landPixel(distance,x,y,noiseLarge,noiseSmall,grain) {
  const damp=1-smooth((-distance-4)/39);
  const grass=smooth((-distance-105+(noiseLarge-.5)*132)/156);
  const tone=(noiseLarge-.5)*44+(noiseSmall-.5)*27+grain*19;
  // Exposed shelves follow headlands. Their seams continue into the sand.
  const breakup=noise(x/43+y/128+9,y/38+41);
  const headland=noise(y/133+18,37);
  const outcrop=smooth((headland-.40)*3.6)*smooth((breakup-.32)*2.7)
    *smooth((-distance-17)/42)*(1-smooth((-distance-109)/248));
  const line=(x*.23+y*.44+(breakup-.5)*12+noiseLarge*9)%13;
  const bevel=line<1.6?14:line>11.7?-17:0;
  const rockTone=bevel+(breakup-.5)*36+grain*15;
  const pathY=spawn[1]+12+32*Math.sin(Math.max(0,425-x)*.007);
  const tread=Math.abs(y-pathY);
  const path=x<440?smooth((51-tread+(breakup-.5)*21)/24):0;
  const gravel=[177,161,113];
  return drySand.map((channel,i)=>{
    const ground=mix(mix(channel,wetSand[i],damp),bluff[i],grass)+tone;
    const bank=mix(ground,shelfStone[i]+rockTone,outcrop*.86);
    return mix(bank,gravel[i]+tone,path*.87);
  });
}

function lightShaft(distance,y,offset,center) {
  const u=(distance-offset-(y-center)*.67)/89, v=(y-center)/376;
  return Math.exp(-(u*u+v*v));
}

function seaPixel(distance,x,y,broad,fine,grain) {
  const edge=distance+(broad-.5)*160;
  const near=smooth(edge/164), shelf=smooth((edge-95)/620), deep=smooth((edge-580)/1470);
  const wave=Math.sin(y*.036+x*.009+fine*4.2)*.55+Math.sin(y*.018-x*.007+broad*3.3)*.45;
  const sunlight=distance<1100?(lightShaft(distance,y,120,790)*.55+
    lightShaft(distance,y,365,1060)*.86+lightShaft(distance,y,275,1650)*.56)*(1-shelf*.46):0;
  const tone=(broad-.5)*45+(fine-.5)*13+wave*(3.5+7*near)+grain*6;
  const warp=distance<1050?noise(x/34+3,y/40+18):.5;
  const pattern=distance<1050
    ? caustic(x/39+(fine-.5)*.89+(warp-.5)*.28,y/25+(broad-.5)*.86+(warp-.5)*.38)
      *(1-deep)*(1-shelf*.94)*(.19+1.12*fine)
    : 0;
  const rim=distance<35?Math.exp(-(((distance-3)/9)**2))*(.21+fine*.59):0;
  return shoreLight.map((channel,i)=>
    mix(mix(mix(channel,reefGreen[i],near),shelfBlue[i],shelf),deepBlue[i],deep)+tone
    +sunlight*[36,36,9][i]+pattern*[72,83,39][i]+rim*[44,53,32][i]);
}

function paintCoast() {
  const art=canvas(Math.ceil(mapWidth/sampleStep),Math.ceil(mapHeight/sampleStep));
  const g=art.getContext('2d');
  const image=g.createImageData(art.width,art.height);
  for (let row=0;row<art.height;row++) {
    const y=row*sampleStep;
    const shore=shoreX(y);
    for (let col=0;col<art.width;col++) {
      const x=col*sampleStep, distance=x-shore;
      const broad=noise(x/315+11,y/225+79)*.65+noise(x/512+8,y/460+1)*.35;
      const fine=noise(x/77+31,y/53+12);
      const grain=hash(col+69,row+41)-.5;
      const color=distance<=0?landPixel(distance,x,y,broad,fine,grain):seaPixel(distance,x,y,broad,fine,grain);
      if (distance>0 && distance<10) {
        const sand=landPixel(0,x,y,broad,fine,grain);
        const wetEdge=smooth(distance/10);
        for (let channel=0;channel<3;channel++) color[channel]=mix(sand[channel],color[channel],wetEdge);
      }
      const i=(row*art.width+col)*4;
      image.data[i]=color[0];
      image.data[i+1]=color[1];
      image.data[i+2]=color[2];
      image.data[i+3]=255;
    }
  }
  g.putImageData(image,0,0);
  return art;
}

function drawReefStone(g,x,y,w,h,shade) {
  polygon(g,'#063d4867',[[x-w*.83,y+h*.31],[x-w*.52,y-h*.23],[x+w*.74,y-h*.27],
    [x+w*1.15,y+h*.16],[x+w*.76,y+h*.78],[x-w*.37,y+h*.67]]);
  polygon(g,'#164f597c',[[x-w,y],[x-w*.63,y-h*.82],[x+w*.18,y-h],
    [x+w*.91,y-h*.48],[x+w,y+h*.14],[x+w*.47,y+h*.54],[x-w*.64,y+h*.23]]);
  polygon(g,shade,[[x-w,y-h*.1],[x-w*.63,y-h*.82],[x+w*.18,y-h],
    [x+w*.91,y-h*.48],[x+w*.29,y-h*.24],[x-w*.42,y-h*.23]]);
  polygon(g,'#a6d5ae44',[[x-w*.81,y-h*.30],[x-w*.63,y-h*.82],[x+w*.18,y-h],
    [x+w*.57,y-h*.71],[x-w*.21,y-h*.67]]);
  pixel(g,x-w*.52,y-h*.63,w*.52,Math.max(1,h*.10),'#c4e4a741');
}

function paintReef() {
  const reef=canvas(1670,mapHeight), g=reef.getContext('2d'), random=randomFrom(50482);
  for (let cluster=0;cluster<90;cluster++) {
    const y=random()*mapHeight, depth=60+random()**1.6*720, x=shoreX(y)+depth;
    g.globalAlpha=mix(.87,.13,smooth(depth/780));
    for (let j=0;j<8;j++) {
      const px=x+(random()-.5)*126, py=y+(random()-.5)*58;
      if (!waterAt(px-25,py)) continue;
      const w=4+random()**1.6*32, h=w*(.46+random()*.37);
      drawReefStone(g,px,py,w,h,j%3===0?'#4c9b888c':'#74b3a075');
    }
    if (depth>480) continue;
    for (let stem=0;stem<10;stem++) {
      const px=x+18+(random()-.5)*58, py=y+9+(random()-.5)*15;
      if (!waterAt(px-14,py)) continue;
      const height=7+random()*28, lean=(random()-.28)*24;
      polygon(g,stem%3===0?'#93c07870':'#246c697a',
        [[px,py],[px-2,py-height*.36],[px+lean-3,py-height],
         [px+lean,py-height*.84],[px+2,py-height*.28],[px+2,py]]);
    }
  }
  g.globalAlpha=1;
  return reef;
}

function paintDunes() {
  const art=canvas(930,mapHeight), g=art.getContext('2d');
  const random=randomFrom(17691);
  for (let i=0;i<1100;i++) {
    const y=random()*mapHeight, distance=18+random()**1.5*560, x=shoreX(y)-distance;
    const speck=random();
    if (distance<104 || speck<.44) {
      pixel(g,x,y,1+random()*3,1,speck<.2?'#f0dca787':'#897c4e57');
      continue;
    }
    if (noise(x/38,y/47)<.43) continue;
    pixel(g,x,y,5,1,'#485f516f');
    pixel(g,x+1,y-3,1,3,'#9cad6b72');
    pixel(g,x+4,y-5,1,4,'#81985490');
    if (speck>.91) pixel(g,x+4,y-6,2,1,'#e9daabac');
  }
  for (let i=0;i<55;i++) {
    const x=166+random()*440,y=spawn[1]-258+random()*530;
    const d=x-shoreX(y);
    if (d>-28 || d<-440 || Math.hypot((x-spawn[0])/148,(y-spawn[1])/80)<1.14) continue;
    const w=2+random()**2*7, h=1+w*.38;
    polygon(g,'#55645373',[[x-w,y],[x-w*.41,y-h],[x+w*.63,y-h*.63],
      [x+w,y+h*.31],[x+w*.15,y+h*.61]]);
    pixel(g,x-w*.42,y-h,Math.max(1,w*.65),1,'#bcb28d9a');
  }
  return art;
}

export function createSeaTerrain() {
  const coast=paintCoast(), reef=paintReef(), dunes=paintDunes();
  const random=randomFrom(17206);
  const swells=Array.from({length:670},()=>({
    x:750+random()*(mapWidth-750),y:random()*mapHeight,span:24+random()*106,phase:random()
  }));
  const patches=Array.from({length:23},(_,i)=>{
    const y=65+i*100+random()*38;
    return {x:shoreX(y)+90+random()*290,y,w:45+random()*120,phase:random()};
  });

  function drawGround(g,bounds) {
    const left=Math.max(0,Math.floor(bounds.x/sampleStep)), top=Math.max(0,Math.floor(bounds.y/sampleStep));
    const right=Math.min(coast.width,Math.ceil((bounds.x+bounds.width)/sampleStep));
    const bottom=Math.min(coast.height,Math.ceil((bounds.y+bounds.height)/sampleStep));
    g.drawImage(coast,left,top,right-left,bottom-top,
      left*sampleStep,top*sampleStep,(right-left)*sampleStep,(bottom-top)*sampleStep);
    if (bounds.x<dunes.width) g.drawImage(dunes,0,0);
    if (bounds.x<reef.width) g.drawImage(reef,0,0);
  }

  function drawWater(g,bounds,time) {
    const bottom=bounds.y+bounds.height, right=bounds.x+bounds.width;
    g.save();
    if (bounds.x<1040) {
      const start=Math.max(0,Math.floor(bounds.y/4)*4);
      for (let y=start;y<bottom+3;y+=4) {
        const waterline=shoreX(y);
        for (let band=0;band<3;band++) {
          const phase=((time*.185+band/3+y*.0007+Math.sin(y*.009)*.026)%1+1)%1;
          const chop=Math.sin(y*.061+time*.8+band)*2.9+Math.sin(y*.022+band)*5;
          const x=waterline+4+76*(1-phase)**1.7+chop;
          if (x<bounds.x-6 || x>right || hash(y>>2,band+40)<.19+phase*.13) continue;
          const crest=Math.sin(phase*Math.PI)*(.72+.28*Math.sin(y*.054+band));
          g.globalAlpha=crest*(band===0?.87:.62);
          pixel(g,x,y,2+5*crest,4,band===0?'#ecfae3':'#c9efdc');
          if (crest>.53 && hash(y>>2,band)>.55)
            pixel(g,x+7+hash(y,band)*6,y+2,2,1,'#edf7e5');
        }
      }
    }
    for (const {x,y,span,phase} of swells) {
      if (y<bounds.y-16 || y>bottom+6 || x+span<bounds.x-12 || x>right+12 || x-shoreX(y)<310) continue;
      const age=(time*.105+phase)%1, shift=age*11;
      g.globalAlpha=Math.sin(age*Math.PI)**2*(phase>.88?.49:.27);
      for (let j=0;j<span;j+=7) {
        if (hash(Math.floor(x)+j,Math.floor(y))<.29) continue;
        pixel(g,x+j-shift,y+shift+4*Math.sin(j/span*Math.PI),5+(j%5),1+Number(phase>.82),'#a3e1da');
      }
    }
    for (const {x,y,w,phase} of patches) {
      if (x+w<bounds.x || x-w>right || y<bounds.y-36 || y>bottom+20) continue;
      g.globalAlpha=.19+.105*Math.sin(time*.9+tau*phase);
      for (let i=0;i<9;i++) {
        const dx=(hash(i,Math.floor(x))-.5)*w;
        const dy=(hash(i,Math.floor(y))-.5)*50;
        const px=x+dx+2.4*Math.sin(time*.6+i+phase);
        if (waterAt(px,y+dy)) pixel(g,px,y+dy,2+i%3,1,'#def4c4');
      }
    }
    g.restore();
  }
  return {drawGround,drawWater};
}
