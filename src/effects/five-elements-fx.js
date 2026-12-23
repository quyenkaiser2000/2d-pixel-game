import {canvas,clamp} from '../engine/pixels.js';
import {convergence,fiveElements} from '../skills/five-elements.js';
import {playCombatCue} from './combat-sound.js';
import {drawSpiritSmoke,spiritSmokeTiles,spiritSmokeUrl} from './spirit-smoke.js';

const tau=Math.PI*2;
const assets=new Map();
const tinted=new Map();
// Kiếm, vòng xoáy từng góc, trận đồ và vòng xoáy giữa của Ngũ Hành kiếm trận.
const sheets=['kiem','xoay','tran','tam'];
const ready=image=>image?.complete && image.naturalWidth>0;
const strength=value=>clamp(value,0,1);

function sprite(name) {
  if (typeof Image==='undefined') return;
  if (!assets.has(name)) {
    const image=new Image();
    image.src=name==='spirit-smoke'?spiritSmokeUrl:(sheets.includes(name)?
      new URL(`../../assets/effects/ngu-hanh/ngu-hanh-${name}.webp`,import.meta.url):new URL(`../../assets/ui/ngu-hanh/${name}.webp`,import.meta.url)).href;
    assets.set(name,image);
  }
  return assets.get(name);
}

export function loadConvergenceArt() {
  for (const name of [...sheets,'spirit-smoke','ring','mote']) sprite(name);
}

function colored(name,color) {
  const key=name+color;
  if (tinted.has(key)) return tinted.get(key);
  const source=sprite(name);
  if (!ready(source)) return;
  const image=canvas(source.naturalWidth,source.naturalHeight), g=image.getContext('2d');
  g.drawImage(source,0,0);
  g.globalCompositeOperation='multiply';
  g.fillStyle=color;
  g.fillRect(0,0,image.width,image.height);
  g.globalCompositeOperation='destination-in';
  g.drawImage(source,0,0);
  tinted.set(key,image);
  return image;
}

function blit(g,image,x,y,w,h,opacity=1) {
  if (!image || (image instanceof Image && !ready(image))) return;
  g.globalAlpha=strength(opacity);
  g.drawImage(image,x,y,w,h);
}

export function syncFiveElements(hero,snapshot,now) {
  const count=snapshot?.ng ?? 0;
  if (count!==hero.ngCount) hero.ngCountAt=now;
  hero.ngCount=count;
  const burst=snapshot?.ngBurst;
  if (burst && burst[2]!==hero.ngBurstId) {
    hero.ngBurstId=burst[2];
    hero.ngBurst={x:burst[0],y:burst[1],at:now-burst[3]};
  }
}

// Convert remaining times from the simulation into local HUD deadlines once
// per snapshot. The world and the tower can both render a frame many times.
export function syncPlayerElements(hero,snapshot,now) {
  if (!hero.ngCount && (snapshot?.ng || (snapshot?.ngBurst && snapshot.ngBurst[2]!==hero.ngBurstId))) loadConvergenceArt();
  syncFiveElements(hero,snapshot,now);
  if (hero.ngTimerSnapshot===snapshot) return;
  hero.ngTimerSnapshot=snapshot;
  hero.ngCooldownUntil=now+(snapshot?.ngCooldown ?? 0);
  hero.ngEffectUntil=snapshot?.ngEffects?.map(ms=>now+ms);
}

const meditationOrbits=[
  {height:20,radius:24},
  {height:15,radius:28},
  {height:11,radius:30},
  {height:7,radius:31},
  {height:3,radius:28}
];

export function drawFiveElementsAura(g,hero,project,now,reduced,front=false) {
  if (hero.ko || hero.hp<=0) return;
  const roots=hero.meditating ? (hero.ngRoots ?? hero.player?.spiritRoots?.rootIds ?? []) : undefined;
  const count=roots?.length ?? hero.ngCount ?? 0;
  if (!count || (!roots && (front || count===5 && hero.ngBurst))) return;
  const [x,y]=project(hero.x,hero.y);
  const time=reduced?0:now;
  g.save();
  g.translate(x,y+2);
  g.imageSmoothingEnabled=true;
  if (!front && roots) blit(g,sprite('ring'),-33,-15,66,30,.83+.13*Math.sin(time*2.6));
  if (roots) {
    const smoke=sprite('spirit-smoke');
    for (const [index,{id}] of fiveElements.entries()) {
      if (!roots.includes(id)) continue;
      const {height,radius}=meditationOrbits[index];
      const angle=.58+time*(1.12+index*.015)+index*tau/5;
      g.save();
      g.translate(0,-height);
      g.beginPath();
      g.rect(-radius,front?0:-radius,radius*2,radius);
      g.clip();
      drawSpiritSmoke(g,smoke,spiritSmokeTiles[id],radius,.41,angle,front ? .82 : .64);
      g.restore();
    }
  } else {
    drawGathering(g,hero,now,reduced);
  }
  g.restore();
}

function easeBloom(t) {
  const u=strength(t);
  return u*u*(3-2*u);
}

// Năm góc của trận đồ tính từ tâm, đúng thứ tự fiveElements: Mộc, Hỏa, Thổ, Kim, Thủy.
const corners=[[0,-165],[246,-50],[152,135],[-152,135],[-246,-50]];
// Ngôi sao vẽ một nét liền: Mộc, Thổ, Thủy, Hỏa, Kim rồi về Mộc. Mỗi nét mang màu của góc xuất phát.
const stroke=[0,2,4,1,3];
const tilt=.64, edge=tau/10;
const pale='#fff3cf';

function cell(g,name,column,row,w,h,x,y,dw,dh,opacity=1) {
  const image=sprite(name);
  if (!ready(image) || opacity<=0) return;
  g.globalAlpha=strength(opacity);
  g.drawImage(image,column*w,row*h,w,h,x,y,dw,dh);
}

// Quầng sáng và cột sáng dựng một lần cho mỗi màu rồi chỉ vẽ lại.
const lights=new Map();
function light(kind,color) {
  const key=kind+color;
  if (lights.has(key)) return lights.get(key);
  const image=kind==='glow' ? canvas(64,64) : canvas(32,128), g=image.getContext('2d');
  const fill=kind==='glow' ? g.createRadialGradient(32,32,0,32,32,32) : g.createLinearGradient(0,0,32,0);
  const stops=kind==='glow' ? [[0,'f0'],[.25,'88'],[.6,'26'],[1,'00']] : [[0,'00'],[.32,'50'],[.5,'ff'],[.68,'50'],[1,'00']];
  for (const [at,alpha] of stops) fill.addColorStop(at,color+alpha);
  g.fillStyle=fill;
  g.fillRect(0,0,image.width,image.height);
  if (kind==='beam') {
    const fade=g.createLinearGradient(0,0,0,128);
    fade.addColorStop(0,'#0000');
    fade.addColorStop(.55,'#000b');
    fade.addColorStop(1,'#000');
    g.globalCompositeOperation='destination-in';
    g.fillStyle=fade;
    g.fillRect(0,0,32,128);
  }
  lights.set(key,image);
  return image;
}
function shine(g,kind,color,x,y,w,h,opacity) {
  if (!(opacity>.01)) return;
  const smooth=g.imageSmoothingEnabled;
  g.imageSmoothingEnabled=true;
  blit(g,light(kind,color),x,y,w,h,opacity);
  g.imageSmoothingEnabled=smooth;
}
const glow=(g,color,x,y,w,h,opacity)=>shine(g,'glow',color,x-w/2,y-h/2,w,h,opacity);
const beam=(g,color,x,y,w,h,opacity)=>shine(g,'beam',color,x-w/2,y-h,w,h,opacity);
// Số giả ngẫu nhiên cố định theo thứ tự, để mọi máy thấy cùng những đốm sáng.
const scatter=(i,k)=>{ const v=Math.sin(i*127.1+k*311.7)*43758.5453; return v-Math.floor(v); };

/* Vẽ trận đồ như vẽ tranh. strokes[k]: nét sao thứ k đã đi được bao nhiêu (0..1); rims[k]: viền lan từ góc thứ k;
   details[k]: hoa văn bên trong điền theo sau viền. Hình vẽ tay giữ nguyên, ở đây chỉ mở phần bút đã đi qua. */
function paintFormation(g,image,strokes,rims,details,heads) {
  g.save();
  g.beginPath();
  const sector=(angle,spread,outer,inner)=>{
    if (!(spread>0)) return;
    g.moveTo(Math.cos(angle-spread)*outer,Math.sin(angle-spread)*outer*tilt);
    g.ellipse(0,0,outer,outer*tilt,0,angle-spread,angle+spread);
    g.ellipse(0,0,inner,inner*tilt,0,angle+spread,angle-spread,true);
    g.closePath();
  };
  for (const [k,from] of stroke.entries()) {
    const [ax,ay]=corners[from], [bx,by]=corners[stroke[(k+1)%5]], along=strokes[k];
    if (!(along>=0)) continue;
    const node=36*strength(.35+along*4);
    g.moveTo(ax+node,ay);
    g.arc(ax,ay,node,0,tau);
    const x=ax+(bx-ax)*along, y=ay+(by-ay)*along, length=Math.hypot(bx-ax,by-ay);
    const nx=(by-ay)/length*5, ny=-(bx-ax)/length*5;
    g.moveTo(ax+nx,ay+ny);
    g.lineTo(x+nx,y+ny);
    g.lineTo(x-nx,y-ny);
    g.lineTo(ax-nx,ay-ny);
    g.closePath();
    const angle=from*tau/5-tau/4;
    sector(angle,rims[k]*edge*1.01,326,297);
    sector(angle,details[k]*edge*1.01,298,222);
  }
  g.clip();
  image();
  g.restore();
  // Nét vừa vẽ còn nóng sáng, đầu bút là đốm sáng lớn kéo đuôi.
  g.globalCompositeOperation='lighter';
  g.lineCap='round';
  for (const [k,from] of stroke.entries()) {
    const along=strokes[k];
    if (!(along>0)) continue;
    const {color}=fiveElements[from], [ax,ay]=corners[from], [bx,by]=corners[stroke[(k+1)%5]];
    const x=ax+(bx-ax)*along, y=ay+(by-ay)*along;
    g.strokeStyle=color;
    for (const [width,opacity] of [[13,.13],[5,.3]]) {
      g.globalAlpha=opacity*heads.heat;
      g.lineWidth=width;
      g.beginPath();
      g.moveTo(ax,ay);
      g.lineTo(x,y);
      g.stroke();
    }
    if (along<1) {
      const mote=colored('mote',color), reach=Math.min(1,along*3);
      for (let i=1;i<9;i++) {
        const u=i*.038*reach, size=heads.size*(1-i*.095);
        glow(g,color,x+(ax-x)*u,y+(ay-y)*u,size,size*.7,.5-i*.05);
      }
      glow(g,'#ffffff',x,y,heads.size*1.2,heads.size,.9);
      blit(g,mote,x-heads.size*.8,y-heads.size*.8,heads.size*1.6,heads.size*1.6);
    }
    const rim=rims[k];
    if (rim>0 && rim<1) for (const side of [-1,1]) {
      const angle=from*tau/5-tau/4+side*rim*edge, rx=Math.cos(angle)*308, ry=Math.sin(angle)*308*tilt;
      glow(g,color,rx,ry,heads.size*.9,heads.size*.7,.8);
      blit(g,colored('mote',color),rx-heads.size*.45,ry-heads.size*.45,heads.size*.9,heads.size*.9);
    }
  }
  g.globalCompositeOperation='source-over';
}

const paintMs=620;
/* Trong lúc giao chiến: mỗi hành tích được là một nét vẽ thêm vào trận pháp nhỏ dưới chân. */
function drawGathering(g,hero,now,reduced) {
  const count=Math.min(hero.ngCount,5), fresh=reduced ? 1 : strength((now*1000-(hero.ngCountAt??0))/paintMs);
  const strokes=[],rims=[],details=[];
  for (let k=0;k<count;k++) {
    const p=k===count-1 ? fresh : 1;
    strokes[k]=easeBloom(p/.7);
    rims[k]=easeBloom((p-.15)/.7);
    details[k]=easeBloom((p-.4)/.6);
  }
  const beat=reduced ? 0 : Math.floor(now*9);
  g.scale(.27,.27);
  g.imageSmoothingEnabled=true;
  paintFormation(g,()=>cell(g,'tran',beat%4,(beat>>2)%2,640,410,-320,-205,640,410,.95),strokes,rims,details,{size:92,heat:1.6});
}

// Nhịp của chiêu, tính theo phần đã trôi của lúc tụ lực.
const landing=k=>.10+.125*k, closing=.74, plunge=.86;

/* Ngũ Hành Quy Nguyên: năm hành hợp về một. Năm kiếm cắm xuống theo nhịp, bút sáng lao từ kiếm này sang kiếm kia vẽ
   thành sao; sao khép thì năm luồng khí bốc lên, gom thành cự kiếm giáng xuống giữa trận đúng lúc nổ.
   Mọi khung hình tính từ tuổi của chiêu, nên người vào xem giữa chừng vẫn thấy đúng nhịp. */
export function drawConvergence(g,hero,project,now,reduced,onImpact) {
  const effect=hero.ngBurst;
  if (!effect) return;
  const elapsed=now*1000-effect.at;
  if (elapsed>=convergence.lifeMs) { hero.ngBurst=undefined; return; }
  const p=strength(elapsed/convergence.windupMs);
  const after=(elapsed-convergence.windupMs)/1000, struck=after>=0;
  if (struck && !effect.played) {
    effect.played=true;
    if (onImpact) {
      playCombatCue('convergence');
      onImpact();
    }
  }
  const [x,y]=project(effect.x,effect.y);
  const beat=reduced ? 0 : Math.max(0,Math.floor(elapsed/70));
  const formation=opacity=>cell(g,'tran',beat%4,(beat>>2)%2,640,410,-320,-205,640,410,opacity);
  g.save();
  g.translate(x,y);
  g.imageSmoothingEnabled=false;

  // Mặt đất tối lại để ánh sáng nổi lên.
  if (!reduced) {
    const dark=struck ? 1-easeBloom((after-.15)/.55) : easeBloom(p/.35);
    glow(g,'#04101c',0,0,1120,1120*tilt,dark*.62);
  }

  // Trận đồ: vẽ từng nét, nổ thì bừng lên và một bản lan rộng ra ngoài.
  if (!struck && !reduced) {
    const strokes=[],rims=[],details=[];
    for (let k=0;k<5;k++) {
      const start=landing(k);
      strokes[k]=p<start ? -1 : easeBloom((p-start)/.135);
      rims[k]=easeBloom((p-start-.03)/.2);
      details[k]=easeBloom((p-start-.1)/.24);
    }
    paintFormation(g,()=>formation(1),strokes,rims,details,{size:46,heat:1+1.2*easeBloom((p-closing)/.2)});
  } else {
    formation(struck ? 1-easeBloom((after-.45)/.5) : easeBloom(p/.3));
    if (struck && !reduced && after<.42) {
      const grow=1+.42*(1-(1-after/.42)**3);
      g.save();
      g.globalCompositeOperation='lighter';
      g.scale(grow,grow);
      formation((1-after/.42)*.75);
      g.restore();
    }
  }

  // Kiếm và vụ nổ ở năm góc, góc xa vẽ trước.
  for (const index of [0,1,4,2,3]) {
    const {color}=fiveElements[index], [cx,cy]=corners[index], start=landing(stroke.indexOf(index));
    const fall=strength((p-start+.13)/.13)**2, since=(p-start)*convergence.windupMs/1000;
    if (since>=0 && !reduced) {
      g.globalCompositeOperation='lighter';
      const flash=struck ? Math.max(0,1-after/.34) : .32+.68*Math.max(0,1-since/.16);
      beam(g,color,cx,cy+8,34+26*flash,250+60*flash,flash*.85);
      glow(g,color,cx,cy,130+70*flash,(130+70*flash)*tilt,struck ? .85*flash : .35+.5*flash);
      g.globalCompositeOperation='source-over';
    }
    // Kiếm vừa cắm thì gợn một vòng nhỏ; lúc nổ, kiếm tan thành vòng xoáy nằm sát đất.
    if (struck) {
      const frame=after<.3 ? Math.floor(after/.05) : 6+Math.floor((after-.3)/.08);
      if (frame<12) cell(g,'xoay',frame,index,224,144,cx-112,cy-72,224,144,reduced ? .75 : 1);
    } else if (since>=0 && since<.2 && !reduced) {
      cell(g,'xoay',Math.floor(since/.04),index,224,144,cx-78,cy-50,157,101,1-since/.24);
    }
    if (struck && !reduced && after<.42) {
      // Khí của năm góc cuốn về giữa.
      g.globalCompositeOperation='lighter';
      for (let i=0;i<9;i++) {
        const u=strength(after/.34-i*.045);
        if (u<=0 || u>=1) continue;
        const curl=Math.sin(u*Math.PI)*52, length=Math.hypot(cx,cy);
        glow(g,color,cx*(1-u)-cy/length*curl,(cy*(1-u)+cx/length*curl*tilt),50-i*4,36-i*3,.9-i*.08);
      }
      g.globalCompositeOperation='source-over';
    }
    const show=struck ? 1-easeBloom((after-.03)/.2) : fall;
    if (show>0) {
      const lift=struck ? 0 : 300*(1-fall);
      g.imageSmoothingEnabled=true;
      if (!struck && !reduced && fall>0 && fall<1) for (const [step,opacity] of [[52,.22],[26,.42]]) {
        cell(g,'kiem',beat%8,index,96,192,cx-34,cy-lift-step-131,68,136,show*opacity);
      }
      cell(g,'kiem',(beat+index)%8,index,96,192,cx-34,cy-lift-131,68,136,show);
      g.imageSmoothingEnabled=false;
    }
  }

  if (!reduced && !struck && p>closing-.12) {
    // Năm luồng khí rời năm kiếm, xoắn lên điểm tụ phía trên tâm trận.
    g.globalCompositeOperation='lighter';
    const rise=(p-closing+.12)/(plunge-closing+.12);
    for (const [index,{color}] of fiveElements.entries()) {
      const [cx,cy]=corners[index];
      for (let i=0;i<14;i++) {
        const u=strength(rise*1.5-i*.04);
        if (u<=0 || u>=1) continue;
        const w=u*u, twist=Math.sin(u*Math.PI)*46, angle=u*5+index*tau/5;
        glow(g,color,cx*(1-w)+Math.cos(angle)*twist,cy*(1-w)-330*w+Math.sin(angle)*twist*.5,34-i*1.6,34-i*1.6,.85-i*.05);
      }
    }
    glow(g,pale,0,-330,240*strength(rise),240*strength(rise),strength(rise)*.9);
    g.globalCompositeOperation='source-over';
  }

  // Cự kiếm: năm hành hợp một, giáng xuống tâm trận.
  const summon=easeBloom((p-closing)/(plunge-closing)), dive=strength((p-plunge)/(1-plunge))**2;
  if (!reduced && summon>0) {
    const height=struck ? 0 : 330*(1-dive), gone=struck ? easeBloom((after-.42)/.36) : 0;
    g.globalCompositeOperation='lighter';
    if (struck) {
      const burst=Math.max(0,1-after/.5);
      beam(g,pale,0,14,90+150*burst,620,.35*(1-gone)+.65*burst);
      for (const [index,{color}] of fiveElements.entries()) beam(g,color,(index-2)*(16+44*(1-burst)),14,46,470,burst*.7);
      glow(g,pale,0,0,560*(1.15-burst*.4),560*tilt*(1.15-burst*.4),burst);
    } else {
      beam(g,pale,0,14,26+30*dive,560,summon*.5);
      glow(g,pale,0,-height-150,170,330,summon*.7);
    }
    g.globalCompositeOperation='source-over';
    if (gone<1) {
      if (!struck && dive>0) for (const [step,opacity] of [[120,.2],[60,.4]]) {
        cell(g,'kiem',beat%8,3,96,192,-96,-height-step-368,192,384,opacity);
      }
      cell(g,'kiem',beat%8,3,96,192,-96,-height-368,192,384,summon*(1-gone));
    }
  }

  if (struck) {
    const frame=after<.25 ? Math.floor(after/.05) : 5+Math.floor((after-.25)/.09);
    if (frame<12) cell(g,'tam',frame,0,448,320,-224*1.15,-200*1.15,448*1.15,320*1.15,reduced ? .6 : .95);
    if (!reduced) {
      if (after<.07) glow(g,'#ffffff',0,-20,900,900*tilt,.85*(1-after/.07));
      // Kiếm vỡ thành đốm sáng năm màu bay lên, tan dần.
      g.globalCompositeOperation='lighter';
      for (let i=0;i<46;i++) {
        const t=(after-.05-scatter(i,1)*.32)/(.75+scatter(i,2)*.4);
        if (t<=0 || t>=1) continue;
        const angle=scatter(i,3)*tau, reach=(40+250*scatter(i,4))*(.55+.45*easeBloom(t*2)), size=9+13*scatter(i,5);
        const mx=Math.cos(angle)*reach+Math.sin(t*6+i)*7, my=Math.sin(angle)*reach*tilt-(70+150*scatter(i,6))*t;
        blit(g,colored('mote',fiveElements[i%5].color),mx-size/2,my-size/2,size,size,Math.sin(t*Math.PI));
      }
      g.globalCompositeOperation='source-over';
    }
  }
  g.restore();
}
