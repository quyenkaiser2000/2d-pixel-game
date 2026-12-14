import {canvas,clamp,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {towerBosses} from './enemies.js';
import {cobraBattleScale} from './cobra-art.js';
export {drawTowerThreats} from './threat-art.js';

const ink='#14182a',gold='#d89b49',sun='#ffea9f',bronze='#74462c';
const ivory='#fff6d6',red='#d53a36',jade='#63ffc5';
const tau=Math.PI*2;
const coats={
  wolf:['#192734','#27444a','#46736a','#79a274','#b5d999',jade],
  cub:['#241931','#5d2733','#9d3838','#db6840','#fac586','#ff923f'],
  alpha:['#2c1c30','#61233a','#ab3443','#e95437','#fbb36d','#ffdf68'],
  panther:['#151a31','#282645','#394473','#6b76a3','#9eabd1','#92fcff'],
  rhino:['#1b2035','#36415a','#536181','#8196a1','#bdcbbf','#fbc865'],
  cobra:['#112638','#184848','#27846a','#75be67','#e5ed95','#9ff565'],
  jade:['#112638','#184848','#27846a','#75be67','#e5ed95','#fc6740'],
  ivory:['#1b2e4c','#436289','#84a9c8','#c0e4e1','#f7ffdf','#70eeff'],
  ape:['#30253b','#665269','#9e8992','#d6ccc0','#fff7de','#ffb868'],
  bear:['#1b1827','#403448','#675465','#a08078','#d3b185','#fff198']
};

function stroke(g,color,width,points) {
  g.beginPath();
  for(const [x,y] of points) g.lineTo(x,y);
  g.lineWidth=width;
  g.strokeStyle=color;
  g.stroke();
}

function gem(g,x,y,r,color=jade) {
  const shape=size=>[[x,y-size*1.38],[x+size,y],[x,y+size*1.38],[x-size,y]];
  polygon(g,ink,shape(r+2));
  polygon(g,gold,shape(r+1));
  polygon(g,color,shape(r));
  pixel(g,x-1,y-r*.75,1,Math.ceil(r),ivory);
}

function paw(g,x,y,w,c) {
  ellipse(g,ink,x,y-w*.42,w+1,w*.6+1);
  ellipse(g,c,x,y-w*.5,w,w*.5);
  for(let i=0;i<3;i++) {
    const tip=x+(i-1)*w*.57;
    polygon(g,ivory,[[tip-2,y-3],[tip,y-3],[tip+1,y]]);
  }
}

function beast(g,kind,c,sway,step,ready) {
  const rhino=kind==='rhino',cat=kind==='panther',alpha=kind==='alpha';
  const rise=rhino?28:cat?21:25;
  const y=-rise+sway+ready*4;
  const width=rhino?35:29;
  const tail=[[-21,y],[-36,y-2],[-45,y-10+sway],[-47,y-21+step*3],[-42,y-25+step*4]];
  if(cat || rhino) {
    stroke(g,ink,6,tail);
    stroke(g,c[2],3,tail);
    ellipse(g,c[5],tail[4][0],tail[4][1],3,3);
  } else {
    polygon(g,ink,[[-20,y+3],[-37,y+1],[-51,y-7],[-49,y-12],[-58,y-20+sway],
      [-53,y-18],[-53,y-30+sway*2],[-43,y-23],[-43,y-26],[-32,y-13],[-21,y-9]]);
    polygon(g,c[2],[[-24,y-1],[-38,y-3],[-48,y-9],[-52,y-25+sway*2],[-41,y-16],[-42,y-22],[-29,y-9]]);
    polygon(g,c[4],[[-41,y-12],[-50,y-17],[-52,y-25+sway*2],[-42,y-18],[-46,y-19]]);
  }
  function legs(far) {
    for(const side of [-1,1]) {
      const stride=step*(far?-1:1)*side;
      const hip=side*(width-10)+(far?4:-2),foot=hip+side*4+stride*5;
      const toe=far?-4:0;
      const points=[[hip,y],[hip-side*4,y+10],[foot,-8+toe],[foot,toe-4]];
      const w=rhino?13:8;
      stroke(g,ink,w+3,points);
      stroke(g,far?c[0]:c[2],w,points);
      if(!far) {
        stroke(g,c[3],3,points.slice(0,2));
        pixel(g,foot-w*.56,-10,w+1,4,bronze);
        pixel(g,foot-w*.56,-10,w+1,2,gold);
      }
      paw(g,foot+1,toe,rhino?8:6,far?c[1]:c[2]);
    }
  }
  legs(true);
  ellipse(g,ink,0,y-3,width+2,rhino?20:14);
  ellipse(g,c[1],0,y-3,width,rhino?18:12);
  ellipse(g,c[2],-4,y-6,width-5,rhino?15:10);
  ellipse(g,c[3],-6,y-11,width-9,rhino?7:4);
  legs(false);
  if(rhino) {
    for(let i=0;i<4;i++) {
      const x=-29+i*13;
      const top=y-22+(i===0?4:0);
      polygon(g,ink,[[x-5,y],[x,top],[x+10,top-3],[x+12,y+6],[x+5,y+10]]);
      polygon(g,c[2],[[x-3,y],[x+1,top+1],[x+9,top],[x+9,y+5],[x+5,y+7]]);
      stroke(g,c[4],2,[[x-2,y-3],[x+1,top+1],[x+9,top]]);
      gem(g,x+4,y-5,2,gold);
    }
  } else if(cat) {
    for(let i=0;i<13;i++) {
      ellipse(g,c[0],-23+i*3,y-6+Math.sin(i*3.8)*5,2,1.8);
    }
  }
  g.save();
  g.translate(width-8+ready*5,y-(rhino?2:cat?6:14));
  if(!rhino && !cat) {
    for(let i=0;i<7;i++) {
      const x=-6+Math.cos(i*.8)*9,top=-13+i*4,len=alpha?26:18;
      polygon(g,ink,[[x+6,top],[x-len,top-9],[x-12,top+5],[x-15,top+9],[x+2,top+10]]);
      polygon(g,c[3-i%2],[[x+5,top+1],[x-len+4,top-6],[x-8,top+6],[x+3,top+9]]);
      stroke(g,c[4],1,[[x-len+4,top-6],[x-8,top-2]]);
    }
  }
  for(const x of [-8,8]) {
    polygon(g,ink,[[x-6,-9],[x-6,cat?-18:-23],[x+6,-10]]);
    polygon(g,cat?c[4]:c[3],[[x-4,-10],[x-4,cat?-16:-18],[x+3,-10]]);
  }
  ellipse(g,ink,3,0,18,16);
  ellipse(g,c[2],3,0,16,14);
  polygon(g,c[3],[[-10,-7],[1,-14],[16,-9],[18,-4],[5,-3]]);
  polygon(g,ink,[[5,2],[26,3],[22,14],[9,16],[-3,11]]);
  polygon(g,c[4],[[5,3],[23,4],[19,10],[7,12],[-3,8]]);
  polygon(g,c[1],[[2,10],[21,10],[20,13],[9,14]]);
  pixel(g,20,3,6,4,ink);
  for(const x of [11,16]) polygon(g,ivory,[[x,9],[x+3,9],[x+1,14+ready*3]]);
  polygon(g,ink,[[-4,-4],[11,-1],[14,-3],[10,4],[4,4]]);
  pixel(g,6,0,5,2,c[5]);
  pixel(g,9,0,2,2,ivory);
  if(rhino) {
    polygon(g,ink,[[12,4],[22,-7],[30,-30],[33,-18],[30,-4],[23,6]]);
    polygon(g,c[4],[[15,3],[23,-6],[30,-24],[30,-13],[27,-3],[22,4]]);
    polygon(g,sun,[[16,2],[23,-6],[30,-24],[25,-4]]);
  }
  stroke(g,bronze,5,[[-9,7],[-5,16],[2,19]]);
  stroke(g,sun,2,[[-9,6],[-5,15],[2,18]]);
  gem(g,-4,17,3,c[5]);
  if(alpha) {
    stroke(g,bronze,5,[[-3,-8],[-7,-19],[-15,-27]]);
    stroke(g,sun,2,[[-3,-8],[-7,-19],[-15,-27]]);
    gem(g,4,-10,4,red);
  }
  g.restore();
}

function snake(g,c,sway,step,ready) {
  const top=-53+sway*2+ready*8,neck=9+step*4+ready*9;
  stroke(g,ink,11,[[-6,-12],[-31,-6],[-41,-14],[-37,-25+step*3]]);
  stroke(g,c[3],7,[[-6,-12],[-31,-6],[-41,-14],[-37,-25+step*3]]);
  for(let i=0;i<3;i++) {
    const x=i===1?6:0,y=-9-i*6,w=30-i*4;
    ellipse(g,ink,x,y,w+1,10);
    ellipse(g,c[1],x,y-1,w,8);
    ellipse(g,c[2],x,y-3,w-3,6);
    for(let j=-2;j<=2;j++) {
      const px=x+j*8;
      polygon(g,c[3],[[px-4,y],[px+1,y-3],[px+3,y],[px,y+4]]);
      pixel(g,px,y-2,2,1,c[4]);
    }
  }
  const spine=[[13,-14],[-7,-29],[neck,top+1]];
  stroke(g,ink,21,spine);
  stroke(g,c[2],18,spine);
  stroke(g,c[4],10,spine.map(([x,y])=>[x+3,y]));
  for(let i=0;i<5;i++) pixel(g,-4+i*3,-27-i*4,10,1,c[1]);
  g.save();
  g.translate(neck,top);
  for(const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    const fan=[[1,-7],[17,-17],[25,-13],[29,-4],[25,10],[8,24],[5,18]];
    polygon(g,ink,fan);
    polygon(g,c[1],fan.map(([x,y])=>[x*.92,y*.86]));
    for(let i=0;i<5;i++) {
      const x=18+Math.sin(i*.8)*8;
      stroke(g,c[3],2,[[7,12],[x,-12+i*6]]);
    }
    gem(g,18,0,4,c[5]);
    g.restore();
  }
  ellipse(g,ink,2,1,15,13);
  ellipse(g,c[2],2,1,13,11);
  polygon(g,c[3],[[-10,-4],[1,-10],[13,-4],[10,5],[5,7],[-3,4]]);
  polygon(g,ink,[[-9,-1],[3,3],[12,-1],[10,9],[4,12],[-4,8]]);
  for(const x of [-5,7]) {
    pixel(g,x,2,4,2,c[5]);
    polygon(g,ivory,[[x+1,7],[x+4,7],[x+2,14]]);
  }
  stroke(g,red,1,[[4,10],[10,15],[18+step*4,14]]);
  polygon(g,gold,[[-10,-10],[-13,-21],[-3,-14],[2,-25],[7,-14],[15,-21],[11,-9]]);
  gem(g,2,-10,4,c[5]);
  g.restore();
}

function brute(g,c,ape,sway,step,ready) {
  const y=(ape?-46:-40)+sway+ready*3;
  for(const side of [-1,1]) {
    const x=side*14;
    stroke(g,ink,20,[[x,y+14],[x,-9]]);
    stroke(g,c[1],16,[[x,y+14],[x,-9]]);
    paw(g,x,-1,10,c[2]);
  }
  ellipse(g,ink,0,y+5,25,29);
  ellipse(g,c[2],0,y+5,23,27);
  ellipse(g,c[3],0,y+8,17,21);
  for(let i=0;i<5;i++) {
    const x=-16+i*8;
    polygon(g,c[4],[[x-5,y+1],[x+5,y+1],[x,y+16-Math.abs(x)*.35]]);
  }
  stroke(g,bronze,6,[[-21,y+19],[0,y+23],[21,y+19]]);
  gem(g,0,y+23,4,red);
  for(const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    const handY=-10+side*step*3-ready*49;
    const arm=[[18,y],[34,y+8-ready*17],[36,handY]];
    stroke(g,ink,23,arm);
    stroke(g,c[2],19,arm);
    stroke(g,c[3],12,arm);
    ellipse(g,ink,24,y-4,14,13);
    ellipse(g,ape?gold:'#657793',24,y-5,13,11);
    ellipse(g,ape?bronze:'#384762',24,y-2,12,8);
    for(let i=0;i<3;i++) {
      pixel(g,16+i*6,y-6,3,3,sun);
      if(!ape) polygon(g,ivory,[[17+i*7,y-13],[20+i*7,y-22],[23+i*7,y-13]]);
    }
    paw(g,37,handY+7,12,c[1]);
    pixel(g,26,handY-8,21,5,bronze);
    pixel(g,26,handY-8,21,2,sun);
    g.restore();
  }
  g.save();
  g.translate(3,y-15);
  for(const side of [-1,1]) {
    ellipse(g,ink,side*14,-7,6,6);
    ellipse(g,c[1],side*14,-7,4,4);
  }
  if(ape) for(let i=-2;i<=2;i++) polygon(g,c[4],[[i*5-6,-7],[i*5-3,-27+Math.abs(i)*5],[i*5+6,-9]]);
  ellipse(g,ink,0,1,17,17);
  ellipse(g,c[3],0,0,15,15);
  ellipse(g,ape?'#994d42':c[1],1,0,12,12);
  for(const side of [-1,1]) {
    stroke(g,ink,5,[[side*11,-3],[side*3,1]]);
    pixel(g,side*6-1,0,4,2,c[5]);
    stroke(g,c[4],3,[[side*13,-7],[side*3,-3]]);
  }
  ellipse(g,c[4],2,8,9,6);
  ellipse(g,ink,2,6,5,3);
  polygon(g,ink,[[-4,10],[8,10],[5,14],[-1,14]]);
  if(ape) {
    stroke(g,gold,3,[[-14,-10],[0,-7],[14,-10]]);
    gem(g,0,-10,3,red);
    polygon(g,ivory,[[-10,11],[1,24],[11,11],[4,16]]);
  }
  g.restore();
}

function branch(g,points,width) {
  stroke(g,ink,width+2,points);
  stroke(g,'#613e35',width,points);
  stroke(g,'#986140',Math.max(1,width*.52),points.map(([x,y])=>[x-1,y-1]));
  stroke(g,'#dbad6b',1,points.map(([x,y])=>[x-2,y-1]));
}

function canopy(g,x,y,width,autumn=false) {
  const rng=randomFrom(7311+Math.ceil(x)*33);
  const palette=autumn?['#592139','#a43131','#ef6635','#ffbd57','#fff897']:
    ['#193746','#1b6457','#268852','#74b858','#deef7d'];
  for(let i=0;i<20;i++) {
    const dx=(rng()-.5)*width*1.55,dy=rng()*width*.31;
    const px=x+dx,py=y-dy+Math.abs(dx)*.26;
    ellipse(g,palette[0],px,py,7,5);
    ellipse(g,palette[1+i%2],px,py-2,7,4);
    ellipse(g,palette[2+i%2],px-1,py-4,5,3);
    pixel(g,px-3,py-7,3,2,palette[4]);
  }
}

function spirit(g,kind,phase,sway,step,ready) {
  const king=kind==='king',sapling=kind==='sapling',autumn=phase>=4;
  const aura=autumn?'#ff8263':jade;
  const y=(king?-49:-39)+sway;
  for(const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    for(let i=0;i<3;i++) {
      const x=9+i*10;
      branch(g,[[5,y+7],[8+i*4,-16],[x,-7],[x+6,-3-i]],9-i*2);
    }
    if(king) {
      for(let i=0;i<2;i++) {
        const cloth=[[16,y-9],[39,y+i*11],[52,y+16+step*6+i*12],[64,y+10+step*8+i*15]];
        stroke(g,ink,10,cloth);
        stroke(g,autumn?'#bc4141':'#0a9388',7,cloth);
        stroke(g,gold,1,cloth.map(([px,py])=>[px,py-3]));
      }
    }
    branch(g,[[8,y+14],[19,y-8],[17,y-23],[28,y-33],[32,y-42]],7);
    branch(g,[[18,y-10],[38,y-16],[46,y-32+sway]],5);
    branch(g,[[34,y-15],[49,y-14],[55,y-21+step]],3);
    canopy(g,36,y-26+sway,25,autumn);
    if(!king) canopy(g,12,y-38+sway,19);
    if(!sapling) {
      const hand=y+19-ready*36+side*step*2;
      branch(g,[[15,y+7],[37,y+3],[44,hand]],15);
      for(let i=0;i<3;i++) branch(g,[[39+i*5,hand],[40+i*6,hand+11],[38+i*5,hand+15]],4);
      if(king) {
        const top=y-10;
        polygon(g,ink,[[13,top],[30,top-7],[47,top+3],[38,top+23],[20,top+17]]);
        polygon(g,gold,[[16,top],[30,top-5],[45,top+3],[37,top+20],[21,top+16]]);
        polygon(g,'#234757',[[18,top+3],[30,top-1],[41,top+4],[36,top+17],[22,top+13]]);
        gem(g,30,top+8,5,aura);
      }
      gem(g,43,hand,4,aura);
    }
    g.restore();
  }
  g.save();
  g.translate(0,y);
  branch(g,[[-3,23],[4,10],[-4,-8],[0,-18]],27);
  if(king) {
    for(let i=0;i<3;i++) {
      const h=6+i*8;
      polygon(g,gold,[[-17,h],[0,h+4],[17,h],[21,h+8],[0,h+17],[-21,h+8]]);
      polygon(g,'#175063',[[-15,h],[0,h+6],[15,h],[18,h+7],[0,h+14],[-18,h+7]]);
    }
    for(const side of [-1,1]) {
      g.save();
      g.scale(side,1);
      const horn=[[9,-16],[21,-28],[20,-44],[27,-56]];
      stroke(g,ink,7,horn);
      stroke(g,gold,5,horn);
      stroke(g,sun,2,horn);
      stroke(g,gold,3,[[21,-32],[31,-39],[34,-51]]);
      stroke(g,sun,2,[[21,-42],[15,-47],[15,-53]]);
      g.restore();
    }
    polygon(g,gold,[[-12,-23],[-16,-44],[-5,-35],[0,-55],[5,-35],[16,-44],[12,-23]]);
    gem(g,0,-37,5,aura);
  }
  polygon(g,ink,[[-22,-23],[0,-30],[22,-23],[15,0],[0,11],[-15,0]]);
  polygon(g,king?'#c3a05c':'#bc8052',[[-19,-21],[0,-27],[19,-21],[13,-1],[0,8],[-13,-1]]);
  polygon(g,'#322338',[[-17,-16],[0,-12],[17,-16],[10,-2],[0,6],[-10,-2]]);
  for(const side of [-1,1]) {
    const s=side;
    polygon(g,aura,[[s*14,-12],[s*3,-9],[s*6,-5],[s*10,-6]]);
    stroke(g,sun,2,[[s*3,-13],[s*13,-19],[s*22,-17]]);
    polygon(g,ivory,[[s*11,-2],[s*6,1],[s*9,9]]);
  }
  gem(g,0,-20,3,aura);
  gem(g,0,16,6,aura);
  g.restore();
}

// Animate joints before rasterization, then reuse small pixel frames across
// previews, the arena and summons. No per-update canvas allocation.
const frames=new Map();
function picture(kind,phase,frame,pose) {
  const key=kind+'-'+phase+'-'+frame+'-'+pose;
  if(frames.has(key)) return frames.get(key);
  const img=canvas(152,120),g=img.getContext('2d');
  g.translate(76,118);
  g.lineJoin='round';
  g.lineCap='round';
  const t=tau*frame/16;
  const sway=Math.sin(t)*1.45;
  const step=Math.cos(t)*(pose==='walk'?1:.47);
  const ready=pose==='cast'?1:0;
  const coat=coats[kind];
  if(!coat) spirit(g,kind,phase,sway,step,ready);
  else if(kind==='jade' || kind==='ivory' || kind==='cobra') snake(g,coat,sway,step,ready);
  else if(kind==='ape' || kind==='bear') brute(g,coat,kind==='ape',sway,step,ready);
  else beast(g,kind,coat,sway,step,ready);
  if(frames.size>=220) frames.delete(frames.keys().next().value);
  frames.set(key,img);
  return img;
}

function drawActor(ctx,enemy,time,reduced=false,cobra) {
  const {kind,phase=1,hidden,facing=1,windup=0,hurt=0,lift=0,moving,shield}=enemy;
  const pose=windup>.4?'cast':moving?'walk':'idle';
  const frame=reduced?0:Math.floor(time*(moving?20:9))%16;
  const serpent=kind==='cobra' && !!cobra;
  const img=serpent?cobra(reduced?0:time,reduced?0:windup):picture(kind,phase,frame,pose);
  const size=kind==='sapling'?.5:kind==='cub'?.58:phase>=3?1.15:1;
  const tint=phase>=4?'#fb5436':coats[kind]?.[5]??jade;
  ctx.save();
  ctx.scale(size,size);
  if(hidden) ctx.globalAlpha*=.16;
  ellipse(ctx,'#08101f6e',0,0,serpent?61:36,serpent?11:9);
  ellipse(ctx,'#1413277a',0,-2,serpent?50:28,serpent?8:6);
  ctx.translate(0,-lift);
  if(shield || phase>=3 || windup>.4) {
    const pulse=reduced?0:Math.sin(time*5)*3;
    const glow=ctx.createRadialGradient(0,-35,12,0,-35,70+pulse);
    glow.addColorStop(0,tint+'92');
    glow.addColorStop(1,tint+'00');
    ctx.fillStyle=glow;
    ctx.fillRect(-74,-111,148,148);
    if(shield) {
      ctx.beginPath();
      ctx.ellipse(0,-48,62+pulse,59+pulse,0,0,tau);
      ctx.lineWidth=1.8;
      ctx.strokeStyle=tint;
      ctx.stroke();
    }
  }
  ctx.scale(facing<0?-1:1,1);
  ctx.imageSmoothingEnabled=serpent;
  ctx.translate(-76-(reduced?0:hurt*18),serpent?-116.5:-118);
  ctx.drawImage(img,0,0,152,120);
  if(!reduced && hurt>0) {
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha*=clamp(hurt*3,0,.5);
    ctx.drawImage(img,0,0,152,120);
  }
  ctx.restore();
}

export function drawTowerEnemy(ctx,enemy,time,reduced=false,cobra) {
  if(enemy.hp<=0) return;
  ctx.save();
  ctx.translate(enemy.x,enemy.y);
  if(enemy.kind==='cobra') ctx.imageSmoothingQuality='medium';
  const scale=enemy.kind==='king'?.86:enemy.kind==='cobra'?cobraBattleScale:.76;
  ctx.scale(scale,scale);
  drawActor(ctx,enemy,time,reduced,cobra);
  ctx.restore();
}

export function drawBossPreview(ctx,floor,x,y,scale=1,time=0,cobra) {
  const boss=towerBosses[floor-1];
  if(!boss) return;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  if(boss.kind==='twins') {
    ctx.scale(.82,.82);
    ctx.translate(-40,-11);
    drawActor(ctx,{kind:'jade'},time);
    ctx.translate(80,11);
    drawActor(ctx,{kind:'ivory',facing:-1},time+.7);
  } else drawActor(ctx,boss,time,false,cobra);
  ctx.restore();
}
