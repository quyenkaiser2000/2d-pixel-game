import {canvas, detailLine, ellipse, pixel, polygon, randomFrom} from '../engine/pixels.js';

const beds = [
  {shade:'#334c3e', sun:'#b4ba78', shrubs:'#5f8054',
    glades:[[.32,.30,.21,.22],[.64,.62,.27,.29]], bamboo:[[.19,.44,1],[.72,.21,.89],[.78,.80,.78]],
    flowers:[[.55,.65,23,10],[.21,.75,16,8],[.71,.31,19,12]], blooms:'#c7b484'},
  {shade:'#244f46', sun:'#a8b583', shrubs:'#507667',
    glades:[[.09,.28,.12,.22],[.82,.65,.15,.30]], bamboo:[[.08,.61,.84],[.59,.16,.77],[.88,.73,1.05]],
    flowers:[[.88,.31,24,10],[.65,.80,21,9]], blooms:'#d2ba98'},
  {shade:'#484b35', sun:'#b6ac73', shrubs:'#718451',
    glades:[[.48,.47,.33,.31],[.64,.79,.28,.14]], bamboo:[[.22,.63,.96],[.79,.41,.82]],
    flowers:[[.31,.24,25,12],[.67,.36,19,9],[.58,.78,23,7]], blooms:'#cd9b62'},
  {shade:'#304d3e', sun:'#bac18b', shrubs:'#5a7e5a',
    glades:[[.31,.65,.20,.28],[.67,.33,.21,.19]], bamboo:[[.18,.37,.99],[.69,.54,1.13],[.84,.80,.75]],
    flowers:[[.38,.37,22,9],[.72,.64,23,11]], blooms:'#ddc9a2'},
];

function bedRim(g, x, y, w, h) {
  const coping = ['#968f74','#978e73','#a0987e','#8b876f'];
  // The low stone coping follows the whole edge of each planted bed.
  pixel(g,x+4,y+h-4,w,8,'#293a2b32');
  pixel(g,x+w-2,y+3,5,h,'#293a2b25');
  pixel(g,x,y,w,5,'#747767');
  pixel(g,x,y+h-6,w,9,'#566054');
  pixel(g,x,y,6,h,'#757a65');
  pixel(g,x+w-6,y,6,h,'#606a59');
  pixel(g,x+1,y+1,4,h-6,'#a4a185');
  pixel(g,x+w-5,y+1,3,h-6,'#8d8d72');
  pixel(g,x+5,y+5,w-10,2,'#292f224a');
  for (let i=0;i<w;i+=15) {
    const width=Math.min(14,w-i);
    pixel(g,x+i,y,width,3,coping[(i/15)%4]);
    pixel(g,x+i,y+h-6,width,4,coping[(i/15+2)%4]);
    pixel(g,x+i+1,y,width-2,1,'#c7bfa3');
    pixel(g,x+i+1,y+h-6,width-2,1,'#c2b99a');
    pixel(g,x+i,y+h+1,width,2,'#464f4599');
  }
  for (let i=12;i<h-8;i+=14) {
    pixel(g,x,y+i,5,1,'#5d6756');
    pixel(g,x+w-5,y+i,5,1,'#515d51');
  }
  for (const [a,b] of [[x,y],[x+w-7,y],[x,y+h-7],[x+w-7,y+h-7]]) {
    pixel(g,a,b,7,7,'#878975');
    pixel(g,a+1,b+1,5,3,'#ada88a');
    pixel(g,a+2,b,5,1,'#c7bfa1');
  }
}

function tuft(g,x,y,scale,color,light,seed,flower) {
  const rnd = randomFrom(seed);
  ellipse(g,'#31493b5e',x+1,y+1,6*scale,2.2*scale);
  for (let i=0;i<7;i++) {
    const start=x+(rnd()-.5)*6*scale;
    const peakX=start+(i-3)*(1.1+rnd()*.66)*scale;
    const peakY=y-(3+rnd()*8)*scale;
    const fill=i<3?color:i<5?'#637d50':light;
    polygon(g,fill,[[start-1,y],[peakX,peakY],[(start+peakX)*.5+1,peakY+(y-peakY)*.62],[start+1,y]]);
    if (flower && i%3===0) {
      pixel(g,peakX-1,peakY-1,3,2,flower);
      pixel(g,peakX,peakY-2,1,1,'#eee4ad');
    }
  }
}

function bamboo(x,y,scale,seed) {
  const w=Math.round(83*scale),h=Math.round(92*scale);
  const art=canvas(w,h),g=art.getContext('2d'),rnd=randomFrom(seed);
  g.scale(scale,scale);
  for(let i=0;i<9;i++) {
    const start=29+rnd()*26, end=22+rnd()*41, top=5+rnd()*35;
    const far=i<4;
    const dark=far?'#254e43':'#315f44', light=far?'#63865c':'#9cb470';
    detailLine(g,start,90,end,top,dark,2);
    detailLine(g,start+1,90,end+1,top,light);
    for(let t=.14;t<.92;t+=.15) {
      const stemX=start+(end-start)*t,y=90+(top-90)*t;
      pixel(g,stemX-1,y,3,1,'#486e52');
      if(t<.38 || rnd()<.28) continue;
      const side=rnd()<.5?-1:1;
      const length=8+rnd()*13;
      const bx=stemX+side*length,by=y-4-rnd()*8;
      detailLine(g,stemX,y,bx,by,dark);
      for(let j=0;j<5;j++) {
        const v=.2+j*.17,ax=stemX+(bx-stemX)*v,ay=y+(by-y)*v;
        const dx=(4+rnd()*8)*side,dy=(j%2?-1:1)*(3+rnd()*5);
        polygon(g,far?(j%2?'#476e51':'#355d4a'):(j%2?'#6e955e':'#55845a'),
          [[ax,ay],[ax+dx*.47,ay+dy*.85-1],[ax+dx*1.19,ay+dy],[ax+dx*.63,ay+dy*.35+2.6]]);
        if(!far&&j%2) pixel(g,ax+dx*.73,ay+dy*.62-1,2,1,'#a6b974');
      }
    }
    pixel(g,end,top,2,1,'#bad290');
  }
  return {type:'prop',x,y,w,h,art};
}

function flowerBed(g,x,y,rx,ry,style,seed) {
  const r=randomFrom(seed);
  for(let j=0;j<21;j++) {
    const a=r()*Math.PI*2,radius=Math.sqrt(r());
    const px=x+Math.cos(a)*rx*radius,py=y+Math.sin(a)*ry*radius;
    const height=2+r()*4;
    polygon(g,style.shrubs,[[px-1,py],[px-4,py-height-1],[px,py-height],[px+4,py-height-1],[px+2,py]]);
    pixel(g,px-2,py-height,3,1,style.sun);
    if(j%3!==0) {
      pixel(g,px-1,py-height-1,3,2,style.blooms);
      pixel(g,px,py-height-2,1,1,'#e8dab1');
    }
  }
}

function stonePagoda(x,y) {
  const w=39,h=48,art=canvas(w,h),g=art.getContext('2d');
  const center=Math.floor(w/2);
  pixel(g,5,43,29,4,'#565c50');
  pixel(g,6,43,27,1,'#a8a388');
  pixel(g,8,39,23,5,'#808271');
  pixel(g,9,39,21,1,'#b9b193');
  pixel(g,12,30,15,10,'#828675');
  pixel(g,12,33,2,6,'#a4a28a');
  pixel(g,23,33,3,6,'#596b60');
  for(const [top,span] of [[30,14],[22,11],[15,8]]) {
    polygon(g,'#4e5c55',[[center-span,top-1],[center-span+5,top-4],[center-3,top-7],[center+4,top-7],[center+span-4,top-4],[center+span,top-1],[center+span-3,top+2],[center-span+3,top+2]]);
    polygon(g,'#a6a48b',[[center-span+1,top-1],[center-span+5,top-4],[center-3,top-7],[center+4,top-7],[center+span-4,top-4],[center+span-1,top-1]]);
    detailLine(g,center-span+4,top-2,center-3,top-6,'#c6b898');
    pixel(g,center-span+3,top+1,span*2-6,1,'#6d7562');
    pixel(g,center-4,top-12,8,5,'#818574');
    pixel(g,center-2,top-11,4,3,'#464e47');
    pixel(g,center-5,top-12,10,1,'#aaa18a');
  }
  pixel(g,center-3,6,6,2,'#66725f');
  pixel(g,center-2,4,4,2,'#979b7d');
  pixel(g,center-1,1,2,3,'#b1ae8c');
  return {type:'prop',x,y,w,h,art};
}

function defineUnderstory(g,layout,waterAt,props) {
  layout.beds.forEach(([x,y,w,h],i)=>{
    const style=beds[i],rng=randomFrom(6775+913*i);
    const safe=(a,b,pad=1)=>!waterAt(a,b,pad);
    g.save();
    g.beginPath();
    g.rect(x+6,y+7,w-12,h-14);
    g.clip();
    const lighting=g.createLinearGradient(x,y,x+w,y+h);
    lighting.addColorStop(0,style.shade+'75');
    lighting.addColorStop(.53,style.shade+'22');
    lighting.addColorStop(1,style.shade+'66');
    g.fillStyle=lighting;
    g.fillRect(x,y,w,h);
    for(const [a,b,rx,ry] of style.glades) {
      const gx=x+a*w,gy=y+b*h;
      const glade=g.createRadialGradient(gx,gy,0,gx,gy,rx*w);
      glade.addColorStop(0,style.sun+'70');
      glade.addColorStop(1,style.sun+'00');
      g.save();
      g.translate(gx,gy);
      g.scale(1,ry*h/(rx*w));
      g.translate(-gx,-gy);
      g.fillStyle=glade;
      g.fillRect(gx-rx*w,gy-rx*w,rx*w*2,rx*w*2);
      g.restore();
    }
    for(let j=0;j<440;j++) {
      const a=x+6+rng()*(w-12),b=y+7+rng()*(h-14);
      if(!safe(a,b,5)) continue;
      const mottled=Math.sin(a*.039+b*.097)+Math.cos(b*.055-a*.104);
      if(mottled<-.76 && j%4!==0) continue;
      const size=1+rng()*4, tint=(j%4?style.shrubs:style.sun)+((mottled>.4)?'9b':'50');
      pixel(g,a,b,size,1,tint);
      if(j%5===0) pixel(g,a+size*.4,b-2,1,1,style.shade+'80');
    }
    for(let j=0;j<54;j++) {
      const a=x+13+rng()*(w-26),b=y+14+rng()*(h-28);
      const grouped=Math.sin(a*.047+b*.127)+Math.cos(b*.072-a*.054);
      if(!safe(a,b,15) || grouped<.05) continue;
      tuft(g,a,b,.55+rng()*.49,style.shade,style.sun,8337+i*97+j,
        j%6===2 ? (i===2?'#cd9c58':'#bfa886') : null);
    }
    for(const [a,b,rx,ry] of style.flowers) {
      const px=x+w*a,py=y+h*b;
      if(safe(px,py,12)) flowerBed(g,px,py,rx,ry,style,Math.round(px*31+py));
    }
    for(const [a,b,s] of style.bamboo) {
      const px=x+w*a,py=y+h*b;
      if(!safe(px,py,1)) continue;
      ellipse(g,'#23392c39',px+10*s,py+1,29*s,7*s);
      ellipse(g,'#2d492d50',px,py,17*s,4*s);
      props.push(bamboo(px,py,s,Math.round(px*57+py)));
    }
    g.restore();
    bedRim(g,x,y,w,h);
  });
}

function lotus(g,x,y,scale,bloom) {
  const leaf=[[0,-2],[3,-4],[7,-3],[9,-1],[7,2],[1,3],[-3,1],[-3,-1]]
    .map(([a,b])=>[x+a*scale,y+b*scale]);
  polygon(g,'#335f50',leaf.map(([a,b])=>[a,b+1]));
  polygon(g,'#72955f',leaf);
  polygon(g,'#527a52',[[x+3*scale,y],[x+7*scale,y-.4*scale],[x+6*scale,y+2*scale],[x+.6*scale,y+2*scale]]);
  detailLine(g,x-1*scale,y-1*scale,x+4*scale,y-3*scale,'#a9b378');
  pixel(g,x+3*scale,y,2*scale,1,'#476c54');
  if(!bloom) return;
  const a=x+3*scale,b=y-4*scale;
  polygon(g,'#ac6f71',[[a-4*scale,b-2*scale],[a,b],[a+4*scale,b-2*scale],[a+2*scale,b+3*scale],[a-2*scale,b+3*scale]]);
  polygon(g,'#e3aaa0',[[a-4*scale,b-2*scale],[a-1*scale,b-1*scale],[a,b-4*scale],[a+2*scale,b-1*scale],[a+4*scale,b-2*scale],[a,b+2*scale]]);
  pixel(g,a,b-1*scale,1,1,'#f7d9ab');
}

function fish(g,x,y,angle,size,color) {
  g.save();
  g.translate(x,y);
  g.rotate(angle);
  g.scale(size,size);
  polygon(g,'#213d3b58',[[-8,0],[-3,-2],[4,-2],[8,0],[4,2],[-3,2]]);
  polygon(g,color,[[-6,0],[-3,-1],[0,-2.3],[5,-1.5],[6,0],[4,1.6],[-1,1.6],[-3,1]]);
  polygon(g,'#adc19d88',[[-5,0],[-8,-2],[-8,2],[-6,1]]);
  pixel(g,2,-1,2,1,'#e2cca28f');
  pixel(g,0,1,3,1,'#7e745c90');
  g.restore();
}

function drawPond(g,p,waterAt) {
  const r=randomFrom(29415);
  for(let j=0;j<360;j++) {
    const a=r()*Math.PI*2, radius=.26+r()*.77;
    const x=p.x+Math.cos(a)*p.rx*radius,y=p.y+Math.sin(a)*p.ry*radius;
    if(!waterAt(x,y,-3)) continue;
    const weave=Math.sin(x*.132+y*.31)+Math.sin(y*.42-x*.053);
    if(weave<.16) continue;
    const width=(weave>.95?5:2)+r()*7;
    pixel(g,x,y,width,1,radius>.83?'#a9cc9963':weave>.95?'#9fd2ad57':'#78af9e43');
    if(weave>1.46) pixel(g,x+2,y+2,width*.57,1,'#b9dfad3d');
  }
  for(let j=0;j<78;j++) {
    const a=j*Math.PI*2/78;
    const x=p.x+Math.cos(a)*(p.rx+2),y=p.y+Math.sin(a)*(p.ry+2);
    if(waterAt(x,y)) continue;
    const scale=.75+r()*.65;
    polygon(g,'#3a564b9e',[[x-4*scale,y],[x-2*scale,y-2*scale],[x+3*scale,y-2*scale],[x+5*scale,y+1],[x+2*scale,y+3*scale],[x-3*scale,y+2*scale]]);
    polygon(g,j%4?'#7f9380':'#a4aa8a',[[x-4*scale,y],[x-2*scale,y-2*scale],[x+3*scale,y-2*scale],[x+4*scale,y],[x+1*scale,y+2*scale],[x-3*scale,y+1]]);
    pixel(g,x-2*scale,y-2*scale,2*scale,1,'#b8bd9d');
  }
  for(const [dx,dy,angle,size,tint] of [[-17,19,-.71,1.1,'#ba8b64bc'],[-3,11,-.65,.9,'#d3aa7bac'],[28,-13,2.4,.8,'#adc8a39b']]) {
    fish(g,p.x+dx,p.y+dy,angle,size,tint);
  }
  for(const [dx,dy,scale,bloom] of [[-58,-16,.82,true],[-51,-9,.59,false],[-59,-2,.71,false],[-46,-21,.67,false],
    [49,34,.94,true],[40,39,.72,false],[58,28,.69,false],[54,40,.65,false],[-21,-42,.79,true],[-29,-36,.73,false]]) {
    lotus(g,p.x+dx,p.y+dy,scale,bloom);
  }
  for(const [dx,dy,a,b] of [[-34,0,15,5],[37,-7,18,6],[1,38,13,4]]) {
    const x=p.x+dx,y=p.y+dy;
    for(const [start,end] of [[.18,.67],[2.7,3.2],[4.05,4.59]]) {
      let px,py;
      for(let t=start;t<end;t+=.13) {
        const ax=x+Math.cos(t)*a,ay=y+Math.sin(t)*b;
        if(px!==undefined) detailLine(g,px,py,ax,ay,'#bbe2bc58');
        px=ax; py=ay;
      }
    }
  }
}

export function drawKheTrucGardens(land,layout,waterAt) {
  const props=[];
  // Garden lighting is clipped to the planting beds and away from the water.
  land.save();
  const {pond:{x,y,rx,ry}}=layout;
  land.beginPath();
  land.rect(0,0,land.canvas.width,land.canvas.height);
  land.moveTo(x+rx+2,y);
  land.ellipse(x,y,rx+2,ry+2,0,0,Math.PI*2);
  land.clip('evenodd');
  defineUnderstory(land,layout,waterAt,props);
  land.restore();
  drawPond(land,layout.pond,waterAt);
  for(const [x,y] of [[271,484],[1111,385]]) {
    ellipse(land,'#253e3150',x+4,y,18,5);
    props.push(stonePagoda(x,y));
  }
  return props;
}
