import {canvas,clamp,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {playCombatCue} from '../../effects/combat-sound.js';

const tau=Math.PI*2;
const smooth=x=>x*x*(3-2*x);

function hash(x,y) {
  let v=Math.imul(x+181,1597334677)^Math.imul(y+517,3812015801);
  v=Math.imul(v^(v>>>16),0x45d9f3b);
  return ((v^(v>>>16))>>>0)/4294967295;
}

function noise(x,y,mask) {
  const ax=Math.floor(x), ay=Math.floor(y);
  const u=smooth(x-ax), v=smooth(y-ay);
  const a=hash(ax&mask,ay&mask)*(1-u)+hash((ax+1)&mask,ay&mask)*u;
  const b=hash(ax&mask,(ay+1)&mask)*(1-u)+hash((ax+1)&mask,(ay+1)&mask)*u;
  return a+(b-a)*v;
}

function prepareChannel({points,width,speed,heat=1}) {
  let length=0;
  const segments=points.slice(1).map(([ex,ey],i)=>{
    const [x,y]=points[i], dx=ex-x, dy=ey-y;
    const size=Math.hypot(dx,dy), tx=dx/size, ty=dy/size;
    const segment={x,y,tx,ty,size,start:length};
    length+=size;
    return segment;
  });
  const xs=points.map(([x])=>x), ys=points.map(([,y])=>y);
  const spread=width*4;
  return {width,speed,heat,segments,length,
    left:Math.min(...xs)-spread,right:Math.max(...xs)+spread,
    top:Math.min(...ys)-spread,bottom:Math.max(...ys)+spread,
    coreFalloff:1/(width*.36)**2,ambientFalloff:1/(width*.64)**2};
}

function positionAlong({segments,length},distance,offset=0) {
  const d=clamp(distance,0,length);
  const i=segments.findIndex(({start,size})=>d<=start+size);
  const segment=segments[i];
  const s=d-segment.start;
  const nearStart=1-smooth(clamp(s/24,0,1));
  const nearEnd=1-smooth(clamp((segment.size-s)/24,0,1));
  const previous=segments[i-1]??segment, next=segments[i+1]??segment;
  const tx=segment.tx+(previous.tx-segment.tx)*nearStart*.5+(next.tx-segment.tx)*nearEnd*.5;
  const ty=segment.ty+(previous.ty-segment.ty)*nearStart*.5+(next.ty-segment.ty)*nearEnd*.5;
  return {x:segment.x+segment.tx*s-ty*offset,y:segment.y+segment.ty*s+tx*offset};
}

function nearestOn(channel,x,y) {
  let closest=Infinity, tx=0, ty=0;
  for (const segment of channel.segments) {
    const dx=x-segment.x, dy=y-segment.y;
    const s=clamp(dx*segment.tx+dy*segment.ty,0,segment.size);
    const distance=(dx-segment.tx*s)**2+(dy-segment.ty*s)**2;
    if (distance<closest) {
      closest=distance;
      tx=segment.tx;
      ty=segment.ty;
    }
  }
  return {distance:closest,tx,ty};
}

const textureSize=256;
const textureMask=textureSize-1;
const colorStops=[
  [31,15,21],[54,21,25],[80,28,27],[109,33,27],[139,39,26],[167,46,24],
  [193,55,23],[216,66,22],[235,83,25],[249,104,29],[255,127,37],
  [255,156,51],[255,183,68],[255,208,98],[255,228,141]
];
const shades=Array.from({length:256},(_,i)=>{
  const at=i/255*(colorStops.length-1), cell=Math.min(colorStops.length-2,Math.floor(at));
  return colorStops[cell].map((v,k)=>Math.round(v+(colorStops[cell+1][k]-v)*(at-cell)));
});

export const lavaTemperatureColor=heat=>shades[clamp(Math.round(heat),0,255)];
let crust;
const lavaCrust=()=>crust ??= createCrustTexture();

function createCrustTexture() {
  const cells=16, cellSize=textureSize/cells, mask=cells-1;
  const colors=new Uint8Array(textureSize*textureSize);
  const seams=new Uint8Array(colors.length);
  for (let y=0;y<textureSize;y++) for (let x=0;x<textureSize;x++) {
    const broad=noise(x/32,y/32,7);
    const fine=noise(x/8,y/8,31);
    const xx=x/cellSize+(fine-.5)*.40+(noise(x/16+4,y/16+1,15)-.5)*.34;
    const yy=y/cellSize+(noise(x/8+17,y/8+35,31)-.5)*.40+(noise(x/16+7,y/16+2,15)-.5)*.34;
    const cx=Math.floor(xx), cy=Math.floor(yy);
    let first=Infinity, second=Infinity, tone=0;
    for (let v=cy-1;v<=cy+1;v++) for (let u=cx-1;u<=cx+1;u++) {
      const rx=xx-u-.18-hash(u&mask,v&mask)*.64;
      const ry=yy-v-.18-hash((u+7)&mask,(v+3)&mask)*.64;
      const distance=rx*rx+ry*ry;
      if (distance<first) {
        second=first;
        first=distance;
        tone=hash((u+11)&mask,(v+5)&mask);
      } else if (distance<second) {
        second=distance;
      }
    }
    const cellEdge=Math.sqrt(second)-Math.sqrt(first);
    const seam=1-smooth(clamp(cellEdge/(.095+fine*.13),0,1));
    const opening=clamp((broad+fine*.47-.43)*2.35,.15,1);
    const pores=noise(x/2+22,y/2+9,127);
    const fold=noise(x/4+(broad-.5)*1.6,y/9+14,63);
    const hairline=(1-smooth(clamp(Math.abs(fold-.52)/.085,0,1)))*fine**1.45;
    const cooled=smooth(clamp((.64-broad)*2.25,0,1))*(1-seam);
    const i=y*textureSize+x;
    colors[i]=clamp(14+tone*49+broad*29+fine*25+pores*27+(hash(x,y)-.5)*13-cooled*16,0,255);
    seams[i]=clamp((seam*(.53+.47*seam)*235+hairline*(1-seam)*133)*opening,0,255);
  }
  return {colors,seams};
}

function sampleTexture(texture,x0,x1,y0,y1,u,v) {
  const a=texture[y0+x0], b=texture[y1+x0];
  const top=a+(texture[y0+x1]-a)*u, bottom=b+(texture[y1+x1]-b)*u;
  return top+(bottom-top)*v;
}

export function createLavaCrustSampler() {
  const {colors,seams}=lavaCrust();
  return (x,y)=>{
    const ix=Math.floor(x), iy=Math.floor(y);
    const x0=ix&textureMask, x1=(ix+1)&textureMask;
    const y0=(iy&textureMask)*textureSize, y1=((iy+1)&textureMask)*textureSize;
    const u=x-ix, v=y-iy;
    return sampleTexture(colors,x0,x1,y0,y1,u,v)*.54+sampleTexture(seams,x0,x1,y0,y1,u,v)*.64;
  };
}

function createSurface(channels,{x:originX,y:originY,width,height},highDetail) {
  const scale=highDetail?1.5:5, framesPerSecond=highDetail?24:17;
  const art=canvas(Math.ceil(width/scale),Math.ceil(height/scale)), ctx=art.getContext('2d');
  const img=ctx.createImageData(art.width,art.height), data=img.data;
  const {colors,seams}=lavaCrust();
  const count=art.width*art.height;
  const u=new Float32Array(count), v=new Float32Array(count);
  const dx=new Float32Array(count), dy=new Float32Array(count);
  const base=new Float32Array(count), radiance=new Float32Array(count), swirl=new Float32Array(count);
  for (let row=0;row<art.height;row++) {
    const y=originY+(row+.5)*height/art.height;
    const nearby=channels.filter(channel=>y>=channel.top && y<=channel.bottom);
    for (let col=0;col<art.width;col++) {
      const i=row*art.width+col;
      const x=originX+(col+.5)*width/art.width;
      let best=0, hottest=0, vx=0, vy=0, total=0;
      for (const channel of nearby) {
        if (x<channel.left || x>channel.right) continue;
        const {distance,tx,ty}=nearestOn(channel,x,y);
        const proximity=1/(1+distance*channel.ambientFalloff);
        const distanceFromCore=distance*channel.coreFalloff;
        const core=1/(1+distanceFromCore);
        const warm=(.35+channel.speed*.010)*channel.heat;
        const weight=proximity**3;
        best=Math.max(best,proximity);
        hottest=Math.max(hottest,warm*(core*.78+proximity*.22));
        vx+=weight*tx*channel.speed;
        vy+=weight*ty*channel.speed;
        total+=weight;
      }
      const local=noise(x/108+3,y/150+1,63);
      const coldTongue=smooth(clamp((noise(x/141+35,y/59+11,63)-.28)*2.2,0,1));
      const tileX=4.2, tileY=4.7;
      // Lava away from defined channels circulates more slowly through broad red pools.
      const basin=noise(x/281+20,y/238+9,63);
      const direction=.96+(noise(x/287+6,y/246+37,63)-.46)*4.8;
      const drift=(1-best)*(12+17*basin);
      const pressure=(1-best)*(.06+coldTongue*.19);
      const temp=clamp(.29+basin*.29+local*.12+hottest*.83-pressure,.24,1.29);
      const channelVelocity=(.13+best*.74)/Math.max(.025,total);
      dx[i]=(vx*channelVelocity+Math.cos(direction)*drift)/tileX;
      dy[i]=(vy*channelVelocity+Math.sin(direction)*drift)/tileY;
      base[i]=12+temp*92;
      radiance[i]=.12+temp*.58;
      u[i]=x/tileX+(noise(x/63,y/63,63)-.5)*8;
      v[i]=y/tileY+(noise(x/70+24,y/70+20,63)-.5)*9;
      swirl[i]=(noise(x/76,y/76,63)-.5)*.34;
      data[i*4+3]=255;
    }
  }
  const sx=art.width/width, sy=art.height/height;
  let frame, rendered;
  return (g,t,bounds)=>{
    const update=Math.floor(t*framesPerSecond);
    // Render only the visible surface, with enough padding to reuse the patch while the camera moves.
    const left=bounds?clamp(Math.floor((bounds.x-originX)*sx)-2,0,art.width):0;
    const top=bounds?clamp(Math.floor((bounds.y-originY)*sy)-2,0,art.height):0;
    const right=bounds?clamp(Math.ceil((bounds.x+bounds.width-originX)*sx)+2,0,art.width):art.width;
    const bottom=bounds?clamp(Math.ceil((bounds.y+bounds.height-originY)*sy)+2,0,art.height):art.height;
    if (left>=right || top>=bottom) return;
    if (frame!==update || left<rendered.x || top<rendered.y || right>rendered.right || bottom>rendered.bottom) {
      frame=update;
      const x=Math.max(0,left-12), y=Math.max(0,top-12);
      const endX=Math.min(art.width,right+12), endY=Math.min(art.height,bottom+12);
      rendered={x,y,right:endX,bottom:endY};
      const at=update/framesPerSecond;
      // Two staggered advection samples cross-fade when one reaches the end of its local displacement.
      const a=(at*.46)%1;
      for (let row=y;row<endY;row++) {
        const start=row*art.width;
        for (let i=start+x;i<start+endX;i++) {
          const phase=a+swirl[i];
          const phaseA=phase<0?phase+1:phase>=1?phase-1:phase;
          const phaseB=phaseA<.5?phaseA+.5:phaseA-.5;
          const fade=smooth(Math.abs(phaseA*2-1));
          const ax=u[i]-dx[i]*phaseA*1.65, ay=v[i]-dy[i]*phaseA*1.65;
          const bx=u[i]-dx[i]*phaseB*1.65, by=v[i]-dy[i]*phaseB*1.65;
          const axFloor=Math.floor(ax), ayFloor=Math.floor(ay);
          const bxFloor=Math.floor(bx), byFloor=Math.floor(by);
          const ax0=axFloor&textureMask, ax1=(axFloor+1)&textureMask;
          const bx0=bxFloor&textureMask, bx1=(bxFloor+1)&textureMask;
          const ay0=(ayFloor&textureMask)*textureSize, ay1=((ayFloor+1)&textureMask)*textureSize;
          const by0=(byFloor&textureMask)*textureSize, by1=((byFloor+1)&textureMask)*textureSize;
          const sampleAU=ax-axFloor, sampleAV=ay-ayFloor, sampleBU=bx-bxFloor, sampleBV=by-byFloor;
          const grainA=sampleTexture(colors,ax0,ax1,ay0,ay1,sampleAU,sampleAV);
          const grainB=sampleTexture(colors,bx0,bx1,by0,by1,sampleBU,sampleBV);
          const brightA=sampleTexture(seams,ax0,ax1,ay0,ay1,sampleAU,sampleAV);
          const brightB=sampleTexture(seams,bx0,bx1,by0,by1,sampleBU,sampleBV);
          const grain=grainA+(grainB-grainA)*fade;
          const bright=brightA+(brightB-brightA)*fade;
          // A darker crust and a tight luminous core stay distinct when viewed up close.
          const molten=base[i]+grain*.57+bright*(.53+bright/255)*radiance[i];
          const c=shades[clamp(Math.round(molten),0,255)];
          const n=i*4;
          data[n]=c[0]; data[n+1]=c[1]; data[n+2]=c[2];
        }
      }
      ctx.putImageData(img,0,0,x,y,endX-x,endY-y);
    }
    g.save();
    g.imageSmoothingEnabled=!highDetail;
    g.drawImage(art,originX,originY,width,height);
    g.restore();
  };
}

function nearView(bounds,x,y,pad) {
  return !bounds || x>=bounds.x-pad && x<=bounds.x+bounds.width+pad &&
    y>=bounds.y-pad && y<=bounds.y+bounds.height+pad;
}

function createStreams(channels) {
  const random=randomFrom(29531);
  const filaments=channels.flatMap(channel=>Array.from({length:Math.round(channel.length/35)},()=>{
    return {channel,offset:(random()-.5)*channel.width*1.32,shift:random()*channel.length,
      speed:channel.speed*(.70+random()*.46),length:14+random()*(channel.speed>45?53:30),
      phase:random()*tau,bright:random()<.37};
  }));
  const crust=channels.flatMap(channel=>Array.from({length:Math.max(1,Math.round(channel.length/200))},()=>{
    const offset=(random()-.5)*channel.width*.92;
    return {channel,offset,shift:random()*channel.length,speed:Math.max(5,channel.speed*.46),
      size:4+random()*10,phase:random()*tau};
  }));
  return (g,t,bounds)=>{
    for (const {channel,offset,shift,speed,length,phase,bright} of filaments) {
      const at=(shift+t*speed)%channel.length;
      if (bounds) {
        const front=positionAlong(channel,at,offset);
        if (!nearView(bounds,front.x,front.y,length+16)) continue;
      }
      const edge=clamp(Math.min(at,channel.length-at)/55,0,1);
      const flicker=.71+Math.sin(t*1.6+phase)*.20;
      for (let d=0;d<length&&d<at;d+=3) {
        if (d>length*.43 && d<length*.53) continue;
        const distance=at-d, sway=Math.sin(distance*.043+phase)*6+Math.sin(distance*.091-phase)*2;
        const {x,y}=positionAlong(channel,distance,offset+sway);
        g.globalAlpha=edge*flicker*(1-d/length)*(bright?.81:.43);
        pixel(g,x,y,bright&&d<8?3:2,d<7?2:1,bright?'#ffb656':'#ff6f2c');
        if (bright && d<5) pixel(g,x,y-1,2,1,'#ffd78a');
      }
    }
    for (const {channel,offset,shift,speed,size,phase} of crust) {
      const at=(shift+t*speed)%channel.length, sway=Math.sin(at*.047+phase)*3;
      const {x,y}=positionAlong(channel,at,offset+sway);
      if (!nearView(bounds,x,y,size+2)) continue;
      const angle=Math.sin(at*.032+phase)*.45, c=Math.cos(angle), s=Math.sin(angle);
      const flat=[[-1,-.08],[-.49,-.49],[.40,-.52],[.91,-.06],[.65,.44],[-.34,.40]];
      const rafts=flat.map(([u,v])=>[Math.round(x+(u*c-v*s)*size),Math.round(y+(u*s+v*c)*size)]);
      g.globalAlpha=clamp(Math.min(at,channel.length-at)/45,0,.86);
      polygon(g,'#36141a',rafts);
      pixel(g,x-size*.28,y-size*.16,size*.52,1.4,'#733323');
      pixel(g,x+size*.22,y+size*.20,size*.49,1.5,'#f28b38');
    }
    g.globalAlpha=1;
  };
}

function ripple(g,x,y,rx,ry,seed,color,alpha) {
  g.globalAlpha=alpha;
  for (let i=0;i<34;i++) {
    if ((i+seed)%8===4 || (i+seed)%13===7) continue;
    const a=i*tau/34, drift=1+Math.sin(a*3+seed)*.09+Math.sin(a*7-seed)*.035;
    pixel(g,x+Math.cos(a)*rx*drift,y+Math.sin(a)*ry*drift,Math.max(1,rx*.089),1.4,color);
  }
  g.globalAlpha=1;
}

function drawDome(g,bubble,progress) {
  const {x,y,r,seed}=bubble;
  const growth=.21+.79*smooth(progress);
  const width=r*growth, height=width*(.3+.53*progress);
  const tension=Math.sin(progress*14+seed)*(.10+progress*.24);
  ripple(g,x,y,width*1.35,width*.41,seed,'#f98138',.35+progress*.28);
  ellipse(g,'#78232a',x+1,y+2,width*1.08,width*.31);
  const outline=[];
  for (let i=0;i<13;i++) {
    const a=i*tau/13, wobble=1+Math.sin(a*3+seed)*.06;
    const lift=Math.sin(a)<0?height:width*.29;
    outline.push([Math.round(x+Math.cos(a)*width*wobble),Math.round(y+Math.sin(a)*lift+tension)]);
  }
  polygon(g,'#a73a28',outline);
  ellipse(g,'#d85a2f',x-width*.11,y-height*.30,width*.77,Math.max(1,height*.62));
  ellipse(g,'#f48239',x-width*.2,y-height*.50,width*.58,Math.max(1,height*.35));
  ellipse(g,'#ffa74d',x-width*.27,y-height*.65,width*.40,Math.max(1,height*.19));
  pixel(g,x-width*.40,y-height*.77,Math.max(1,width*.28),1.6,'#ffd18a');
  if (progress>.79) {
    const quiver=Math.sin(progress*48)*.9;
    pixel(g,x+width*.15+quiver,y-height*.87,Math.max(1,width*.24),1,'#fa9c50');
  }
}

function drawBurst(g,bubble,age,reduced) {
  const {x,y,r,sparks,seed}=bubble;
  if (age<.65) {
    const wave=1+age*3.1;
    ripple(g,x+age*5,y+age*3,r*wave,r*wave*.34,seed,'#ff9b47',(1-age/.65)*.70);
    if (age>.12) ripple(g,x,y,r*(wave-.39),r*(wave-.39)*.31,seed+7,'#e16d35',(1-age/.65)*.37);
  }
  if (age<.17) {
    g.globalAlpha=(1-age/.17)*.82;
    ellipse(g,'#ffd476',x,y,r*.90,r*.21);
    pixel(g,x-r*.45,y-1,r*.72,2,'#ffe8aa');
  }
  for (const [i,spark] of sparks.entries()) {
    if (reduced && i%2) continue;
    const p=age/spark.duration;
    if (p>=1) continue;
    const arc=4*p*(1-p)*spark.height;
    const px=x+spark.x*p, py=y+spark.y*p-arc;
    g.globalAlpha=(1-p)*.81+.19;
    pixel(g,px,py,spark.size+1,spark.size+1,spark.bright?'#ffd486':'#f78b43');
    if (p<.46) pixel(g,px+1,py,1,1,'#fff2bc');
    g.globalAlpha*=.43;
    pixel(g,px-spark.x*.028,py+Math.max(2,(1-2*p)*5),1,4,'#fb7d36');
  }
  g.globalAlpha=1;
}

function createBubbles(sites,isLiquid) {
  const random=randomFrom(7128);
  const bubbles=sites.filter(([x,y])=>!isLiquid || isLiquid(x,y)).map(([x,y,r],seed)=>{
    const period=3.6+random()*4.6, swell=.73+random()*.55;
    const count=r>15?10:7;
    return {x,y,r,period,swell,seed,offset:random()*period,last:undefined,
      sparks:Array.from({length:count},(_,i)=>{
        const a=i*tau/count+random()*.78;
        return {x:Math.cos(a)*(18+random()*r*3),y:Math.sin(a)*(9+random()*r*1.35),
          height:9+r*(1.3+random()),duration:.32+random()*.3,
          size:1+random()*(r>15?2.3:1.4),bright:i%3!==0};
      })};
  });
  return (g,t,player,reduced,sound,bounds)=>{
    let loudest=0;
    for (const bubble of bubbles) {
      const {x,y,r,period,swell,offset}=bubble;
      const age=(t+offset)%period;
      if (nearView(bounds,x,y,r*4+26)) {
        if (age<swell) drawDome(g,bubble,age/swell);
        else if (age<swell+.65) drawBurst(g,bubble,age-swell,reduced);
      }
      if (sound && player && bubble.last!==undefined && bubble.last<swell && age>=swell && age<swell+.16 &&
          Math.hypot(x-player.x,y-player.y)<230) loudest=Math.max(loudest,r);
      if (sound) bubble.last=age;
    }
    if (loudest) playCombatCue(loudest>=16?'lava-burst':'lava-crackle');
  };
}

export function createLava({width,height,channels,bubbleSites,isLiquid,surfaceBounds}) {
  const prepared=channels.map(prepareChannel);
  return {
    surface:createSurface(prepared,surfaceBounds??{x:0,y:0,width,height},Boolean(surfaceBounds)),
    streams:createStreams(prepared),
    bubbles:createBubbles(bubbleSites,isLiquid)
  };
}
