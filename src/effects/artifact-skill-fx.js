import {getArtifact,maxArtifactLevel} from '../characters/artifact-catalog.js';

const {sin,cos,PI}=Math;
const turn=PI*2;
const gold='#ffcb6b', pearl='#fff6ca', white='#fffff2';
const span=(t,start,end)=>Math.min(1,Math.max(0,(t-start)/(end-start)));
const out=t=>1-(1-t)**3;

function paint(g,color,width=0,opacity=1) {
  const a=g.globalAlpha;
  g.globalAlpha=a*opacity;
  if (width) {g.lineWidth=width; g.strokeStyle=color; g.stroke();}
  else {g.fillStyle=color; g.fill();}
  g.globalAlpha=a;
}

function path(g,points) {
  g.beginPath();
  g.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2) g.lineTo(points[i],points[i+1]);
}

function glow(g,x,y,r,color,opacity) {
  const light=g.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);
  light.addColorStop(1,color+'00');
  const a=g.globalAlpha;
  g.globalAlpha*=opacity;
  g.fillStyle=light;
  g.fillRect(x-r,y-r,r*2,r*2);
  g.globalAlpha=a;
}

function spark(g,x,y,r,color) {
  path(g,[x-r,y,x-.2*r,y-.2*r,x,y-r*1.5,x+.2*r,y-.2*r,
    x+r,y,x+.2*r,y+.2*r,x,y+r*1.5,x-.2*r,y+.2*r]);
  paint(g,color);
  g.fillStyle=white;
  g.fillRect(Math.round(x),Math.round(y),1,1);
}

function ring(g,x,y,r,h,color,width,opacity=1,angle=0) {
  g.beginPath();
  g.ellipse(x,y,r,h,angle,0,turn);
  paint(g,color,width,opacity);
}

// A pair of ripples sweep out from the impact. Keep their centres transparent
// so the actor's stance and the ground under them remain readable.
function seal(g,t,r,color,light,level,reduced) {
  const radius=r*(.28+.72*out(span(t,0,.69)));
  const wave=span(t,.25,1.32);
  const ripple=radius*(.55+.74*out(wave));
  if (!reduced) ring(g,0,0,ripple,ripple*.34,light,1.6,1-wave);
  ring(g,0,0,radius,radius*.34,color,3,.44);
  ring(g,0,0,radius,radius*.34,light,1.05);
  ring(g,0,0,radius*.82,radius*.275,color,1,.85);
  const count=level>=3?12:8;
  for(let i=0;i<count;i++) {
    const a=i*turn/count+t*.85;
    const x=cos(a)*radius*.91, y=sin(a)*radius*.305;
    path(g,[x-3,y,x,y-1.8,x+3,y,x,y+1.8]);
    paint(g,i%2?light:gold);
  }
}

function sparks(g,t,r,h,color,level,reduced) {
  const n=reduced?4:8+level*3;
  for(let i=0;i<n;i++) {
    const a=2.4*i+t, rise=(i*.732+t*(.53+.05*(i%5)))%1;
    const x=r*cos(a)*(.44+rise*.62), y=-h*rise+sin(a)*r*.3;
    const size=sin(PI*rise);
    if (i%4===0) spark(g,x,y,3.5*size,color);
    else {
      g.fillStyle=i%3?color:white;
      g.fillRect(Math.round(x),Math.round(y),1+size*.5,1+2*size);
    }
  }
}

function lotus(g,t,{color,light,level,reduced}) {
  const bloom=out(span(t,.12,.82));
  seal(g,t,38,color,light,level,reduced);
  glow(g,0,0,41,color,.47);
  for(let side=-1;side<=1;side+=2) {
    g.save();
    g.scale(side,1);
    for(let i=0;i<5;i++) {
      g.save();
      g.translate(7+i*.85,-4+i*3);
      g.rotate(.14+bloom*(.18+i*.36));
      const l=(.12+.88*bloom)*(33-i*.65);
      g.beginPath();
      g.moveTo(0,0);
      g.bezierCurveTo(-10,-l*.34,-3,-l*.68,0,-l);
      g.bezierCurveTo(6,-l*.62,12,-l*.36,0,0);
      paint(g,'#00675c',0,.78);
      paint(g,light,1.35);
      g.quadraticCurveTo(4,-l*.54,0,-l);
      paint(g,color,0,.72);
      path(g,[0,-l,2,-l*.48,0,0,-3,-l*.35]);
      paint(g,light,0,.74);
      g.restore();
    }
    g.beginPath();
    g.moveTo(15,5);
    g.bezierCurveTo(49,-19,12,-24,29,-53*bloom);
    paint(g,color,3,.38);
    paint(g,light,1);
    spark(g,29,-53*bloom,3,pearl);
    g.restore();
  }
  g.beginPath();
  g.moveTo(-20,8);
  g.quadraticCurveTo(-9,14,0,6);
  g.quadraticCurveTo(9,14,20,8);
  paint(g,light,1.25);
  if (level>=3) spark(g,0,8,6,pearl);
  for(let i=0;i<3;i++) {
    const p=(i/3+t*.63)%1;
    const x=Math.round((i===1?-1:1)*(15+sin(p*turn+i)*4)), y=Math.round(-14-46*p);
    g.fillStyle='#90ffbf';
    g.fillRect(x-3,y-1,7,2);
    g.fillRect(x-1,y-3,2,7);
  }
  sparks(g,t,36,62,light,level,reduced);
}

function bell(g,t,{color,light,level,reduced}) {
  const open=out(span(t,0,.49));
  const chime=sin(15*t)*(1-span(t,.5,1.3));
  seal(g,t,49,color,light,level,reduced);
  g.save();
  g.translate(0,-22*(1-open)-4);
  g.scale(.45+.55*open,1.08);
  const shell=g.createLinearGradient(-32,0,32,0);
  for (const [p,c] of [[0,'#fff19bd9'],[.13,'#e7892a74'],[.35,'#ffbc420d'],
    [.65,'#ffbc420d'],[.87,'#e7892a74'],[1,'#fff19bd9']]) shell.addColorStop(p,c);
  g.beginPath();
  g.moveTo(-33,1);
  g.bezierCurveTo(-18,-12,-34,-55,0,-55);
  g.bezierCurveTo(34,-55,18,-12,33,1);
  g.closePath();
  paint(g,shell);
  paint(g,color,5,.45);
  paint(g,light,1.4);
  ring(g,0,-60,5,6,gold,2.5);
  glow(g,0,-61,17,gold,.7);
  spark(g,0,-61,7,light);
  for(const [y,r] of [[-52,13],[-47,20],[-44,21],[-5,30],[0,34]]) {
    ring(g,0,y,r,r*.15,'#bb6a16',3.4,.75);
    ring(g,0,y,r,r*.15,light,1.3);
  }
  for(const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    path(g,[21,-41,26,-29,21,-15,16,-29,21,-41]);
    paint(g,'#a55513',0,.81);
    paint(g,gold,1.4);
    spark(g,21,-29,4,pearl);
    const x=35+chime*3;
    path(g,[20,-44,32,-35,x,-16]);
    paint(g,gold,1.3);
    ring(g,x,-16,3,4,gold,0);
    spark(g,x,-16,3,white);
    if(level>=3) {
      path(g,[x,-12,x+chime-3,-2,x,-5,x+chime+3,-2]);
      paint(g,'#ff993d');
    }
    g.restore();
  }
  g.restore();
  sparks(g,t,51,70,light,level,reduced);
}

function dragonHead(g) {
  // Raised antlers, a streaming mane, an open jaw and a pair of silk whiskers.
  path(g,[-10,3,-21,-5,-13,-5,-24,-18,-8,-10,-13,-21,0,-12,4,-7,
    10,-5,11,-2,19,-3,21,1,18,5,5,3,10,7,17,6,13,10,4,10,-3,6,-12,12]);
  paint(g,'#b62119');
  g.closePath();
  paint(g,'#ff9328',2.4);
  path(g,[-17,-13,-4,-6,-8,-14,5,-6,1,-2,-6,0]);
  paint(g,gold);
  path(g,[-18,-21,-14,-15,-3,-10,-9,-18,-4,-16,-6,-22,0,-10,3,-7]);
  paint(g,pearl,1.6);
  path(g,[-1,-6,6,-3,4,-1,-1,-3]);
  paint(g,white);
  path(g,[12,-2,18,-2,19,0,10,1]);
  paint(g,lightFire);
  path(g,[12,3,15,3,13,6]);
  paint(g,white);
  path(g,[-2,4,-15,9,-4,1,4,3,12,8,6,8]);
  paint(g,'#ff952b');
  for(const i of [-1,1]) {
    g.beginPath();
    g.moveTo(15,1);
    g.bezierCurveTo(29,6*i,9,20*i,-7,16*i);
    paint(g,pearl,1);
  }
}
const lightFire='#fff79d';

function dragon(g,t,{color,light,level,reduced,sx,sy}) {
  const forward=sx>0?-1:1;
  const progress=span(t,.04,1.3);
  const lift=out(span(t,.1,.44));
  const theta=1.36*sin((progress-.415)*PI*1.36);
  seal(g,t,46,color,light,level,reduced);
  g.save();
  g.scale(forward,1);
  // The breath flows from the owner's shoulder into a helix at the victim.
  function coil(u) {
    const a=theta-u*6.5, join=span(t-u*.25,.04,.39);
    const x=sin(a)*(38+14*u), y=-80+u*78-9*cos(a)+6*sin(a*.8)+14*sin(u*PI)+18*u**5-17*span(t,.76,1.32);
    return [(1-join)*(sx*forward+10)+join*x,(1-join)*(sy-28)+join*y-24*sin(join*PI)];
  }
  const body=[], fins=[];
  const steps=48;
  for(let i=0;i<=steps;i++) {
    const u=i/steps;
    const [x,y]=coil(u), [nx,ny]=coil(u+.01);
    const tangent=Math.atan2(ny-y,nx-x);
    const width=(1-u)**.85;
    body.push(x,y);
    fins.push([-sin(tangent)*width,cos(tangent)*width]);
    if(i%2 && !reduced) {
      const f=sin(i*2-t*17)*6;
      path(g,[x-5*width,y,x+f-6*width,y-13*width,x+f*1.3-3,y-(23+f)*width,x+4*width,y-9*width,x+5*width,y]);
      paint(g,'#ff711b',0,.9);
      path(g,[x-3*width,y,x+f-2,y-14*width,x+2*width,y]);
      paint(g,'#ffe376');
    }
  }
  for(const [size,c,a] of [[11,'#ff3923',.36],[7,'#ed4715',.96],[4.5,'#ff9820',1],[1.6,lightFire,1]]) {
    g.beginPath();
    for(const side of [1,-1]) {
      for(let i=0;i<=steps;i++) {
        const j=side===1?i:steps-i;
        const [dx,dy]=fins[j];
        g.lineTo(body[2*j]+dx*size*side,body[2*j+1]+dy*size*side);
      }
    }
    paint(g,c,0,a);
  }
  g.translate(body[0],body[1]);
  g.rotate(Math.atan2(body[1]-body[5],body[0]-body[4])*lift);
  glow(g,0,0,36,color,.72);
  g.scale(.35+.65*lift,.35+.65*lift);
  dragonHead(g);
  g.restore();
  sparks(g,t,52,80,light,level,reduced);
}

function mirror(g,t,{color,light,level,reduced}) {
  const growth=out(span(t,.05,.66));
  seal(g,t,54,color,light,level,reduced);
  g.save();
  g.translate(0,-73-6*growth);
  g.scale(growth,growth);
  glow(g,0,0,44,color,.78);
  ring(g,0,0,18,18,'#1749a4',0,.73);
  ring(g,0,0,19,19,'#c8faff',1.4);
  g.rotate(t*.92);
  for(let i=0;i<6;i++) {
    g.rotate(turn/6);
    path(g,[0,-12,-6,-20,0,-30,6,-20,0,-12]);
    paint(g,'#3a8ccd');
    paint(g,light,1.1);
    path(g,[0,-13,0,-30,5,-20]);
    paint(g,light,0,.8);
    path(g,[0,0,0,-21,-4,-15,0,-11,4,-15]);
    paint(g,white,1.2);
    path(g,[-4,-8,0,-5,4,-8]);
    paint(g,light,1.4);
  }
  spark(g,0,0,6,white);
  g.restore();
  for (const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    for(let i=0;i<4;i++) {
      const grow=out(span(t,.18+i*.065,.59+i*.07));
      const x=16+i*5, y=i*3-7;
      g.save();
      g.translate(x,y);
      g.rotate(.1+i*.3);
      g.scale(1,grow*(1-.7*span(t,1,1.58)));
      const h=[36,56,47,24][i];
      path(g,[-7,-h*.63,0,-h,6,-h*.72,4,-2,-5,1,-7,-h*.63]);
      paint(g,'#224b99',0,.8);
      paint(g,light,1.3);
      path(g,[-7,-h*.63,0,-h,0,-5,-4,-22]);
      paint(g,'#57daff');
      path(g,[0,-h,6,-h*.72,0,-h*.48,-7,-h*.63]);
      paint(g,white,0,.8);
      path(g,[4,-h*.64,4,-8,-4,1]);
      paint(g,color);
      if (level>=3) spark(g,1,-h,4,white);
      g.restore();
    }
    g.restore();
  }
  sparks(g,t,61,98,light,level,reduced);
}

function bolt(g,x,y,tx,ty,phase,width,bend=0) {
  const points=[x,y];
  for(let i=1;i<12;i++) {
    const p=i/12, offset=sin(i*13.44+phase)*5+sin(i*3.2-phase*.46)*4;
    points.push(x+(tx-x)*p+offset+sin(PI*p)*bend,y+(ty-y)*p);
  }
  points.push(tx,ty);
  path(g,points);
  paint(g,'#8133fc',width*7,.27);
  paint(g,'#b16aff',width*3,.86);
  paint(g,'#fff1ff',width);
}

function thunder(g,t,{color,light,level,reduced}) {
  const drop=out(span(t,.01,.46)), y=-127+drop*43;
  const strike=span(t,.28,.39);
  seal(g,t,56,color,light,level,reduced);
  g.save();
  g.globalAlpha*=1-span(t,.8,1.26);
  const phase=t*14;
  if (strike>0) {
    const end=y+strike*(-y-6);
    glow(g,0,end,43,color,.58);
    bolt(g,0,y,0,end,phase,2.4,18);
    for(const side of [-1,1]) {
      bolt(g,side*15,y,side*34,end,phase+side,1.3);
      if (level>=3) bolt(g,side*31,y*.47,side*56,end-11,phase+side*3,.9);
      spark(g,side*34,end,6,light);
    }
    spark(g,0,end,13,white);
  }
  g.restore();
  g.save();
  g.translate(0,y);
  glow(g,0,0,46,color,.9);
  ring(g,0,0,32,32,light,1,.65);
  ring(g,0,0,46,10,color,1.4,.85,t*.8);
  ring(g,0,0,46,10,light,1,.78,-t*.8);
  g.save();
  g.rotate(PI/4);
  for(let i=0;i<4;i++) {
    g.rotate(PI/2);
    path(g,[-20,-20,-20,-25,-14,-25,-14,-21,14,-21,14,-25,20,-25,20,-20]);
    paint(g,gold,1.4);
    spark(g,-20,-20,3,light);
  }
  g.fillStyle='#351566';
  g.fillRect(-17,-17,34,34);
  g.strokeStyle=gold;
  g.lineWidth=1.6;
  g.strokeRect(-17,-17,34,34);
  g.strokeStyle='#bf7ffe';
  g.strokeRect(-14,-14,28,28);
  g.restore();
  path(g,[7,-17,-10,1,-1,2,-7,17,10,-3,2,-3]);
  paint(g,white);
  paint(g,'#ffceff',1);
  g.restore();
  sparks(g,t,66,104,light,level,reduced);
}

function eclipse(g,t,{color,light,level,reduced}) {
  const merge=span(t,.06,.64), pulse=span(t,.61,.91);
  const align=(1+cos(merge*PI))*.5;
  const y=-85+8*align-10*span(t,.89,1.6);
  const moon='#63caff';
  seal(g,t,72,gold,light,level,reduced);
  ring(g,0,0,58,19,moon,1.5);
  g.save();
  g.translate(0,y);
  if (merge>.64) {
    g.save();
    g.globalAlpha*=span(merge,.64,1)*(1-span(t,.81,1.32));
    const beam=5+9*sin(pulse*PI);
    for (const sign of [-1,1]) {
      const x=sign*beam;
      g.beginPath();
      g.moveTo(x,0);
      g.bezierCurveTo(x*1.8,38,-x*3,47,0,-y);
      paint(g,sign>0?color:moon,beam,.35);
      paint(g,sign>0?light:'#c5f8ff',2);
    }
    spark(g,0,-y,11+sin(pulse*PI)*5,white);
    g.restore();
  }
  const r=20+4*merge+2*sin(pulse*PI);
  for(const sign of [-1,1]) {
    const hue=sign>0?moon:gold;
    g.save();
    g.translate(sign*53*align,sign*sin(merge*turn)*15);
    glow(g,0,0,56,hue,.75);
    ring(g,0,0,38,38,hue,1,.88);
    ring(g,0,0,34,34,sign>0?light:moon,1.2,.85);
    g.rotate(t*sign*.78);
    for(let i=0;i<8;i++) {
      g.rotate(PI/4);
      path(g,[-5,-35,0,-48,5,-35,0,-31,-5,-35]);
      paint(g,hue,0,.42);
      paint(g,hue,1);
      path(g,[-7,-33,0,-41,7,-33]);
      paint(g,light,1);
      spark(g,0,-39,2,white);
    }
    g.restore();
  }
  for(const sign of [-1,1]) {
    const x=sign*53*align;
    ring(g,x,sign*sin(merge*turn)*15,r,r,sign>0?'#131635':'#ff9423',0);
    ring(g,x,sign*sin(merge*turn)*15,r,r,sign>0?moon:gold,2);
  }
  const flare=span(merge,.5,1);
  if(flare>0) {
    g.save();
    g.globalAlpha*=flare;
    ring(g,0,0,r+2,r+2,color,5,.5);
    ring(g,0,0,r+2,r+2,white,1.7);
    g.beginPath();
    g.arc(0,0,r,-PI*.52,PI*.74);
    g.arc(-4,-4,r-1,PI*.74,-PI*.52,true);
    paint(g,light,0,.94);
    spark(g,r*.74,r*.72,11,white);
    for(const side of [-1,1]) {
      const a=side*t*.76;
      g.beginPath();
      g.ellipse(0,0,67,12,a,-1.03,PI+1.03);
      paint(g,side===1?gold:moon,1.3);
      spark(g,side*67*cos(a),side*67*sin(a),6,white);
    }
    g.restore();
  }
  g.restore();
  sparks(g,t,74,112,light,level,reduced);
}

const spells=new Map([
  ['thanh-lien',lotus], ['huyen-chung',bell], ['xich-ho-lo',dragon],
  ['bang-kinh',mirror], ['loi-an',thunder], ['nhat-nguyet',eclipse]
]);

// All coordinates are projected foot positions. No timers, sprite loads or
// random samples: a late network frame can start directly in the current pose.
export function drawArtifactSkill(ctx,{id,level=1,x,y,tx=x,ty=y,age},reduced=false) {
  const draw=spells.get(id);
  if (!draw || !(age>=0 && age<1.6) || ![x,y,tx,ty].every(Number.isFinite)) return;
  const rank=Number.isInteger(level) ? Math.max(1,Math.min(maxArtifactLevel,level)) : 1;
  const scale=.80+.04*rank;
  const self=draw===lotus || draw===bell;
  ctx.save();
  ctx.translate(self?x:tx,self?y:ty);
  ctx.scale(scale,scale);
  ctx.lineJoin='round';
  ctx.lineCap='round';
  ctx.globalAlpha*=span(age,0,.13)*(1-span(age,1.02,1.6))*(reduced ? .72:1);
  const {color,light}=getArtifact(id);
  draw(ctx,reduced ? .68:age,{level:rank,color,light,reduced,sx:(x-tx)/scale,sy:(y-ty)/scale});
  ctx.restore();
}
