import {canvas, detailLine, ellipse, pixel, polygon, randomFrom} from '../../engine/pixels.js';
import {cell, floorAt, rooms} from './layout.js';

const turn = 2*Math.PI;
const frames = 12;
const oreSprites=new Set(['oreIce','orePurple','oreGold']);
const lightSources = {
  fire:{color:'255,156,71',rx:126,ry:76,strength:.68},
  lantern:{color:'255,198,112',rx:74,ry:49,strength:.51},
  pillar:{color:'111,216,255',rx:99,ry:55,strength:.67,facet:[.02,.19]},
  crystals:{color:'83,199,255',rx:42,ry:23,strength:.38,facet:[.035,.29]},
  oreIce:{color:'105,209,255',rx:70,ry:32,strength:.43,facet:[.03,.24]},
  orePurple:{color:'189,119,255',rx:70,ry:32,strength:.45,facet:[.047,.32]},
  oreGold:{color:'255,193,77',rx:66,ry:30,strength:.43,facet:[.027,.35]}
};

function softSprite(color) {
  const art=canvas(96,96), g=art.getContext('2d');
  const light=g.createRadialGradient(48,48,1,48,48,48);
  light.addColorStop(0,`rgba(${color},.78)`);
  light.addColorStop(.26,`rgba(${color},.43)`);
  light.addColorStop(.64,`rgba(${color},.13)`);
  light.addColorStop(1,`rgba(${color},0)`);
  g.fillStyle=light;
  g.fillRect(0,0,96,96);
  return art;
}

const shadowCasters=new Set(['pillar','boulder','oreIce','orePurple','oreGold','crates','wall','lantern']);

function setOreIntoFloor(g,{x,y,w}) {
  const edge=[
    [-.55,-13],[-.42,-20],[.40,-20],[.55,-13],[.55,0],
    [.40,8],[-.38,8],[-.55,1]
  ].map(([u,dy])=>[x+w*u,y+dy]);
  ellipse(g,'#0d182b55',x+1,y-4,w*.59,16);
  polygon(g,'#313c54',edge);
  polygon(g,'#49576c',edge.map(([px,py])=>[x+(px-x)*.95,py-2]));
  detailLine(g,...edge[5],...edge[6],'#243147');
  detailLine(g,x-w*.53,y+1,x-w*.38,y+6,'#68768a');
  for(const [dx,dy,color] of [[-.49,0,'#8b9bab'],[-.42,3,'#6a7e94'],[.42,2,'#7c8b9f'],[.50,-3,'#72849a']]) {
    pixel(g,x+w*dx,y+dy,3,1,color);
  }
  // The near face of the ore stand covers the upper half of this shadow.
  ellipse(g,'#111b3099',x,y-3,w*.47,8);
  ellipse(g,'#10182cea',x,y-2,w*.34,4);
}

function projectShadow({sprite,x,y,w,h},source) {
  const camp=rooms.camp;
  const byFire=Math.hypot((x-camp.x)/camp.rx,(y-camp.y)/camp.ry)<.85;
  const slant=byFire?(x-camp.x)*.0022:.52;
  const depth=.28;
  const left=Math.floor(x-w/2+Math.min(0,slant*h)-2);
  const top=Math.floor(y-3);
  const art=canvas(Math.ceil(w+Math.abs(slant)*h)+6,Math.ceil(h*depth)+6);
  const g=art.getContext('2d');
  // Project the silhouette onto solid floor cells where the light can reach.
  g.beginPath();
  for(let py=Math.floor(top/cell)*cell;py<top+art.height;py+=cell) {
    for(let px=Math.floor(left/cell)*cell;px<left+art.width;px+=cell) {
      if (floorAt(px+cell/2,py+cell/2)) g.rect(px-left,py-top,cell,cell);
    }
  }
  g.clip();
  g.save();
  g.transform(1,0,-slant,-depth,x-left,y-top);
  g.drawImage(source,-w/2,-h,w,h);
  g.restore();
  g.globalCompositeOperation='source-in';
  const shade=g.createLinearGradient(0,0,0,art.height);
  shade.addColorStop(0,sprite==='pillar'?'#10254170':'#0b213c70');
  shade.addColorStop(.53,'#13284042');
  shade.addColorStop(1,'#13284009');
  g.fillStyle=shade;
  g.fillRect(0,0,art.width,art.height);
  return {art,left,top};
}

// Bend the upper artwork in strips. The lower rows, including the root or
// fire ring, stay pinned to their original world position.
function windFrames(image, {above, amplitude, twist}) {
  return Array.from({length:frames},(_,index)=>{
    const art=canvas(image.width,image.height), g=art.getContext('2d');
    g.imageSmoothingEnabled=false;
    const limit=Math.round(image.height*above);
    const phase=turn*index/frames;
    for(let row=0;row<limit;row+=2) {
      const lift=1-row/limit;
      const bend=Math.round(Math.sin(phase+lift*twist)*lift*lift*amplitude*image.width);
      const height=Math.min(2,limit-row);
      g.drawImage(image,0,row,image.width,height,bend,row,image.width,height);
    }
    g.drawImage(image,0,limit,image.width,image.height-limit,0,limit,image.width,image.height-limit);
    return art;
  });
}

function drawFire(g,item,time,smoke,phase) {
  const {x,y,h}=item;
  for(let i=0;i<4;i++) {
    const age=(time*.31+i*.25+phase)%1, rise=age*55;
    const size=10+age*21;
    g.globalAlpha=.25*Math.sin(age*Math.PI);
    g.drawImage(smoke,x-6+age*25+Math.sin(age*5+i)*3-size/2,y-h+8-rise-size/2,size,size);
  }
  for(let i=0;i<10;i++) {
    const age=(time*(.57+i*.026)+i*.397+phase)%1;
    const drift=age*(13+(i%5)*3)+Math.sin(age*6+i)*5;
    const px=x+(i%5-2)*3+drift, py=y-h*.66-age*(31+i*2);
    g.globalAlpha=Math.min(1,age*8)*(1-age)**1.4;
    pixel(g,px,py,i%4===0?2:1,age<.33?3:1,
      age<.30?'#fff2bb':age<.63?'#ffc17a':'#be683d');
  }
}

function drawFacet(g,item,light,time,phase) {
  const age=(time*.21+phase)%1;
  if (age<.12 || age>.29) return;
  const flash=Math.sin((age-.12)/.17*Math.PI)**2;
  const [u,v]=light.facet;
  const x=item.x+u*item.w, y=item.y-item.h*(1-v);
  g.globalAlpha=flash*.38;
  g.drawImage(light.halo,x-10,y-10,20,20);
  g.globalAlpha=flash*.60;
  pixel(g,x-1,y,4,1,'#d8f7ff');
  pixel(g,x,y-2,1,5,'#d8f7ff');
  g.globalAlpha=flash;
  pixel(g,x,y,1,1,'#ffffff');
}

function splitPillar(source) {
  const {width,height}=source;
  const base=canvas(width,height), crystal=canvas(width,height);
  const b=base.getContext('2d'), c=crystal.getContext('2d');
  // This contour follows the stone/crystal seam in pillar.webp (88 × 128).
  const cut=[[0,0],[88,0],[88,54],[61,54],[62,76],[65,81],[60,84],
    [53,86],[47,88],[37,88],[31,86],[24,82],[26,76],[26,54],[0,54]]
    .map(([x,y])=>[x*width/88,y*height/128]);
  b.drawImage(source,0,0);
  b.globalCompositeOperation='destination-out';
  polygon(b,'#000',cut);
  b.globalCompositeOperation='source-over';
  b.save();
  b.scale(width/88,height/128);
  polygon(b,'#101f40',[[26,55],[38,51],[51,51],[61,55],[62,76],[65,81],
    [59,85],[47,88],[37,88],[31,86],[24,82],[26,76]]);
  polygon(b,'#314f74',[[31,60],[42,55],[54,57],[59,65],[60,78],[56,83],[34,84],[29,79]]);
  polygon(b,'#122d4a',[[30,69],[34,63],[54,62],[59,69],[59,77],[54,81],[34,82],[29,77]]);
  detailLine(b,34,82,53,81,'#6bb2cb');
  detailLine(b,30,77,34,82,'#496685');
  b.restore();

  c.drawImage(source,0,0);
  c.globalCompositeOperation='destination-in';
  // Limit the shifted layer to the gem, leaving the pedestal shoulders crisp.
  polygon(c,'#000',[[0,0],[88,0],[88,51],[61,51],[61,73],[60,80],[55,84],
    [48,86],[40,88],[33,86],[28,81],[25,73],[25,51],[0,51]]
    .map(([x,y])=>[x*width/88,y*height/128]));
  return {base,crystal};
}

function drawPillar(g,item,art,light,time,phase) {
  const {x,y,w,h}=item;
  const top=y-h, socket=top+h*.57;
  const pulse=time*1.38+phase*turn;
  const lift=22+5*Math.sin(pulse);
  const centerY=top+h*.35-lift;
  const angle=time*1.45+phase*turn;
  g.save();
  g.drawImage(art.base,Math.round(x-w/2),Math.round(top),w,h);
  g.globalAlpha=.5+.10*Math.sin(pulse);
  g.drawImage(light.halo,x-27,socket-8,54,18);
  g.globalAlpha=.47+.09*Math.sin(pulse-.8);
  g.drawImage(light.halo,x-52,centerY-66,104,132);
  g.globalAlpha=.32+.07*Math.sin(pulse+.9);
  g.drawImage(light.halo,x-24,top-lift-25,48,62);

  // A pair of narrow streams corkscrew upward from the socket.
  for(const offset of [0,Math.PI]) {
    for(let i=0;i<33;i++) {
      const t=i/33, spin=angle+offset+t*turn*1.12;
      const radius=10+Math.sin(t*Math.PI)*21;
      const px=x+Math.sin(spin)*radius;
      const py=socket-t*104+Math.cos(spin)*3;
      g.globalAlpha=Math.sin(t*Math.PI)*(.24+.44*Math.max(0,Math.cos(spin)));
      pixel(g,px,py,i%4===0?3:2,2,i%4===0?'#c6f9ff':'#67d5ef');
    }
  }
  g.globalAlpha=1;
  // Keep the vertical motion continuous in world space. Only the moving gem is filtered.
  const smoothing=g.imageSmoothingEnabled;
  g.imageSmoothingEnabled=true;
  g.drawImage(art.crystal,Math.round(x-w/2),top-lift,w,h);
  g.imageSmoothingEnabled=smoothing;
  drawFacet(g,{x,y:y-lift,w,h},light,time,phase);

  for(let i=0;i<13;i++) {
    const age=(time*(.36+i*.011)+i*.131+phase)%1;
    const side=i%2===0?1:-1;
    const px=x+side*(9+age*(16+i%4*4))+Math.sin(age*7+i)*7;
    const py=socket-6-age*(91+i%4*13);
    g.globalAlpha=Math.sin(age*Math.PI)**2*(i%4===0?.94:.68);
    pixel(g,px,py,i%4===0?2:1,age<.64?2:1,i%3===0?'#dbfbff':'#83e1ff');
  }
  g.restore();
}

export function createPropEffects(objects,atlases) {
  const lights=Object.fromEntries(Object.entries(lightSources).map(([kind,light])=>
    [kind,{...light,halo:softSprite(light.color)}]));
  const smoke=softSprite('118,143,168');
  const pillar=atlases.pillar && splitPillar(atlases.pillar);
  const animated={};
  const shadows=objects.filter(item=>shadowCasters.has(item.sprite) && atlases[item.sprite])
    .map(item=>projectShadow(item,atlases[item.sprite]));
  if(atlases.fire) animated.fire=windFrames(atlases.fire,{above:.52,amplitude:.072,twist:3.4});
  if(atlases.herb) animated.herb=windFrames(atlases.herb,{above:.80,amplitude:.031,twist:1.25});
  const emitters=new Map(objects.flatMap(item=>{
    const light=lights[item.sprite];
    if(!light || !atlases[item.sprite]) return [];
    const random=randomFrom(item.x*137+item.y*559);
    return [[item,{light,phase:random()}]];
  }));

  function drawGround(g,{left,top,right,bottom},time) {
    g.save();
    g.imageSmoothingEnabled=true;
    for(const [{x,y,sprite},{light,phase}] of emitters) {
      const {rx,ry,halo,strength}=light;
      if(x+rx<left || x-rx>right || y+ry<top || y-ry>bottom) continue;
      // The reflected patch follows the flame with a small variation in
      // brightness, while mineral light is nearly constant.
      const beat=time*(sprite==='fire'?14:9)+phase*turn;
      const flicker=light.facet
        ? 1+.045*Math.sin(time*.83+phase*turn)
        : 1+.15*Math.sin(beat)+.07*Math.sin(beat*1.73);
      const ore=oreSprites.has(sprite);
      g.globalAlpha=strength*flicker;
      g.drawImage(halo,x-rx,y-ry-(ore?10:0),rx*2,ry*2);
      if (!ore) {
        g.globalAlpha=strength*.24*flicker;
        g.drawImage(halo,x-rx*.53,y-ry*.22+5,rx*1.06,ry*.44);
      }
    }
    g.globalAlpha=1;
    for(const {art,left:x,top:y} of shadows) {
      if(x+art.width>=left && x<=right && y+art.height>=top && y<=bottom) g.drawImage(art,x,y);
    }
    for(const item of emitters.keys()) {
      const {x,y,w,sprite}=item;
      if(oreSprites.has(sprite) && x+w>=left && x-w<=right && y+12>=top && y-23<=bottom) setOreIntoFloor(g,item);
    }
    g.restore();
  }

  function drawArtwork(g,item,time) {
    const {x,y,w,h,sprite}=item;
    if (sprite==='pillar' && pillar) {
      const {light,phase}=emitters.get(item);
      drawPillar(g,item,pillar,light,time,phase);
      return true;
    }
    const poses=animated[sprite];
    if(!poses) return false;
    const frame=(sprite==='fire'?time*12:(time*.68+x*.014+y*.026)*frames)%frames;
    g.drawImage(poses[Math.floor(frame)],Math.round(x-w/2),Math.round(y-h),w,h);
    return true;
  }

  function drawProp(g,item,time) {
    if (item.sprite==='pillar') return;
    const emitter=emitters.get(item);
    if(!emitter) return;
    const {light,phase}=emitter;
    g.save();
    if(item.sprite==='fire') {
      drawFire(g,item,time,smoke,phase);
    } else if(item.sprite==='lantern') {
      const flicker=.84+.14*Math.sin(time*9+phase*turn);
      g.globalAlpha=flicker*.46;
      g.drawImage(light.halo,item.x-23,item.y-item.h*.56-23,46,46);
    } else {
      drawFacet(g,item,light,time,phase);
    }
    g.restore();
  }

  return {drawGround,drawArtwork,drawProp};
}
