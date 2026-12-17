import {canvas,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {artFrame,artTime} from '../../engine/art-cache.js';
import {arc,diamond,outline,path,TAU,wash} from './inlay-art.js';
import {moonObservatory,moonPitch} from './moon-layout.js';
import {drawAstrolabeStand} from './astrolabe-base.js';
import {drawGateCutaway} from './great-gate-art.js';

const elevation=Math.sqrt(1-moonPitch**2);
const center=-101*elevation,outerRadius=48;
const ink='#101d37',gold='#e6b571',ivory='#fff1c4',ice='#c8ffff';
const brass=['#503541','#9b633d','#fff3c0','#db9d57','#724440','#f8d894'];
const silver=['#263f6e','#47789a','#e3ffff','#90c1cf','#356586','#a4f6ff'];
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
function shine(g,x,y,u,v,stops) {
  const grad=g.createLinearGradient(x,y,u,v);
  for(let i=0;i<stops.length;i++) grad.addColorStop(i/(stops.length-1),stops[i]);
  return grad;
}

function star(g,x,y,size,tone) {
  diamond(g,x,y,size,size*.17,tone);
  diamond(g,x,y,size*.16,size*1.4,tone);
  diamond(g,x,y,size*.36,size*.36,'#fffef8');
}

// Project both radial and axial dimensions of the band. A and B are
// orthogonal 3D unit vectors in the ring's plane, N is its face normal.
// The third coordinate increases towards the camera.
function band(r,width,thickness,metal,marks,spin,A,B) {
  const [ax,ay,az]=A,[bx,by,bz]=B;
  const sign=ax*by-ay*bx<0?-1:1;
  const nx=(ay*bz-az*by)*sign,ny=(az*bx-ax*bz)*sign;
  const front=Math.atan2(bz,az);
  const at=(a,radius=r,h=thickness*.5)=>{
    const x=radius*Math.cos(a),y=radius*Math.sin(a);
    return [ax*x+bx*y+h*nx,ay*x+by*y+h*ny];
  };
  return {r,width,thickness,metal,marks,spin,front,at};
}

function tilt(roll,ratio) {
  const c=Math.cos(roll),s=Math.sin(roll);
  return [[c,s,0],[-s*ratio,c*ratio,Math.sqrt(1-ratio**2)]];
}

function rings(t) {
  const a=t*TAU/32,b=t*TAU/21,c=t*TAU/14;
  const yaw=.38*Math.sin(a+.52);
  // The meridian swivels on the vertical spindle. Its pole stays exactly
  // on the bearing. The two free hoops precess inside its clear radius.
  return [
    band(outerRadius,4.6,2.6,brass,48,a+.12*Math.sin(a),
      [Math.cos(yaw),Math.sin(yaw)*moonPitch,Math.sin(yaw)*elevation],[0,-elevation,moonPitch]),
    band(39,3,2.1,brass,32,-b+.3*Math.sin(b+.72),
      ...tilt(-.37+.34*Math.sin(b-.85),.32+.13*Math.sin(b+.23))),
    band(31.2,2.55,1.8,silver,16,c+.28*Math.sin(2*c+.3),
      ...tilt(.97+.52*Math.sin(c-.39),.49+.18*Math.sin(c+1.3)))
  ];
}

function stud(g,x,y,size,warm) {
  const s=size;
  ellipse(g,ink,x,y+.36,s+.6,s+.43);
  ellipse(g,warm?gold:'#74a9c6',x,y,s,s*.94);
  ellipse(g,'#264668',x,y,s*.76,s*.72);
  diamond(g,x,y,s*.58,s*.78,warm?'#80dff0':ivory);
  diamond(g,x-.24,y-.36,s*.31,s*.38,'#ffffff');
}

function drawBand(g,{r,width,thickness,metal,marks,spin,front,at},near,light) {
  const rim=r+width*.5,hole=r-width*.5,h=thickness*.5;
  const start=front+(near?-Math.PI/2:Math.PI/2);
  const row=(radius,height)=>Array.from({length:33},(_,i)=>at(start+Math.PI*i/32,radius,height));
  const inner=row(hole,h),outer=row(rim,h);
  const wall=near?outer:inner;
  const lip=row(near?rim:hole,-h);
  const coat=shine(g,-r,-r*.55,r,r*.55,metal);
  // On the far side the inner cut is visible. At the front we see
  // the outside edge. Expose the actual thickness even when nearly edge-on.
  const side=[...wall,...lip.reverse()];
  polygon(g,metal[1],side);
  outline(g,side,ink,1.1);
  const face=[...outer,...inner.slice().reverse()];
  polygon(g,coat,face);
  outline(g,face,ink,1.02);
  line(g,inner,metal[5],.63);
  line(g,outer,near?metal[2]:metal[5],.8);
  if(marks===48) {
    line(g,row(r,h),'#523a46',1.95);
    line(g,row(r-.08,h),'#213852',1.2);
  }
  if(!near) {
    polygon(g,'#0f224453',face);
    polygon(g,'#122a435e',side);
  }
  for(let i=0;i<marks;i++) {
    const angle=spin+TAU*i/marks;
    if((Math.cos(angle-front)>=0)!==near) continue;
    // Inset studs pass through the two stationary polar collars.
    const clearance=marks===48?Math.min(1,Math.max(0,(Math.abs(Math.cos(angle))-.1)*10)):1;
    if(clearance===0) continue;
    const major=i%4===0;
    if(major && i%8===0) {
      const [x,y]=at(angle);
      stud(g,x,y,(marks===48?3.22:2.14)*clearance,metal===brass);
      if(light && near && i===0) star(g,x,y,3.6*clearance,ice);
    } else if(major) {
      diamond(g,...at(angle),1.45*clearance,1.65*clearance,near?ivory:gold);
    } else {
      line(g,[at(angle,rim-.2),at(angle,r-(i%2?0:width*.27))],near?metal[2]:ink,.66);
    }
  }
}

function crown(g,light) {
  const y=-outerRadius*elevation;
  g.save();g.translate(0,y);
  // A crescent cradles a suspended pearl above the north pivot.
  for(const s of [-1,1]) {
    g.save();g.scale(s,1);
    g.beginPath();g.moveTo(0,3);
    g.bezierCurveTo(6,3,12,-3,10,-11);
    g.bezierCurveTo(9,-6,6,-3,0,-2);
    g.fillStyle=shine(g,0,2,9,-10,brass);g.fill();
    g.strokeStyle=ink;g.lineWidth=1.36;g.stroke();
    g.beginPath();g.moveTo(1,-1.5);g.quadraticCurveTo(9,-3.5,10,-11);
    g.lineWidth=1.05;g.strokeStyle=ivory;g.stroke();
    line(g,[[4,1],[9,-1],[14,-4],[17,-4]],ink,2.4);
    line(g,[[4,1],[9,-1],[14,-4],[17,-4]],gold,1);
    diamond(g,15,-4,1.4,2.2,ivory);
    g.restore();
  }
  for(const [r,c] of [[4.2,ink],[3.4,gold],[2.3,'#185287'],[1.5,ice]]) diamond(g,0,1.5,r,r*1.36,c);
  if(light) wash(g,0,-8,15,14,'#75eaffb0');
  ellipse(g,shine(g,-3,-11,3,-5,['#ffffff','#b6ffff','#4797d8','#174377']),0,-8,3.6,3.6);
  arc(g,0,-8,3.6,3.6,0,TAU,ivory,.7);
  star(g,-1,-9,2.8,ice);
  star(g,0,-15.2,2.15,ivory);
  g.restore();
}

// Each bevel of this convex crystal has its own slope. A facet leaves
// view when its projected width vanishes, not when its centre passes the
// equator. Keep a ridge lit as long as either of its neighbours is visible.
function crystal(g,t,pulse,light) {
  const phase=t*TAU/12,cy=1.5*Math.sin(t*TAU/4.8);
  const tip=[0,cy-22.4],toe=[0,cy+22.4];
  if(light) {
    wash(g,0,cy,31,35,'#70faff86');
    wash(g,0,cy,16,32,'#bffcffac');
  }
  const hex=Array.from({length:6},(_,i)=>{
    const a=phase+i*TAU/6,x=Math.cos(a),y=Math.sin(a)*moonPitch;
    const vertex=(r,z)=>[r*x,cy+r*y-z*elevation];
    return {high:vertex(7.4,12),mid:vertex(11.6,2.5),low:vertex(7.4,-9.4),
      depth:Math.sin(a+TAU/12),normal:Math.cos(a+TAU/12)};
  });
  const faces=hex.map(({high,mid,low},i)=>{
    const next=hex[(i+1)%6];
    return [
      facing(tip,next.high,high),facing(high,next.high,mid),
      facing(mid,next.mid,low),facing(low,next.low,toe)
    ];
  });
  for(let i=0;i<6;i++) {
    const {high,mid,low,depth,normal}=hex[i],next=hex[(i+1)%6];
    const [cap,upper,lower,base]=faces[i];
    const key=Math.max(0,depth*.68-normal*.73);
    if(cap>0) {
      polygon(g,`rgb(${126+67*key} ${210+45*key} 255)`,[tip,next.high,high]);
    }
    if(upper>0) {
      polygon(g,`rgb(${37+117*key} ${126+119*key} ${203+52*key})`,[high,next.high,next.mid,mid]);
      polygon(g,`rgba(236,255,255,${key*.57})`,[high,next.high,mid]);
    }
    if(lower>0) {
      polygon(g,'#3960bc',[mid,next.mid,next.low,low]);
      polygon(g,`rgb(${62+75*key} ${172+63*key} 243)`,[mid,next.low,low]);
    }
    if(base>0) {
      polygon(g,`rgb(${67+70*key} ${160+75*key} 231)`,[low,next.low,toe]);
    }
  }
  for(let i=0;i<6;i++) {
    const {high,mid,low}=hex[i],next=hex[(i+1)%6];
    const points=[tip,high,mid,low,toe];
    const alpha=g.globalAlpha;
    for(let j=0;j<4;j++) {
      const area=Math.max(faces[i][j],faces.at(i-1)[j]);
      if(area<=0) continue;
      g.globalAlpha=alpha*Math.min(1,area/24);
      line(g,[points[j],points[j+1]],'#e3ffff',.77);
    }
    const edge=Math.max(faces[i][1],faces[i][2]);
    g.globalAlpha=alpha*Math.min(1,Math.max(0,edge)/24);
    line(g,[mid,next.mid],'#dafcffad',.6);
    g.globalAlpha=alpha;
  }
  if(light) {
    wash(g,0,cy,16,26,'#88fffbb9');
    wash(g,0,cy,8,18,'#bcffffdb');
  }
  diamond(g,0,cy,3.7,14,'#82faff');
  diamond(g,0,cy,1.95,10.7,'#fff8da');
  star(g,0,cy-.5,5+1.4*pulse,'#ffffff');
  star(g,0,cy-21.8,2.4,ice);
}

// Signed double area in screen space, positive for front-facing triangles.
function facing([x,y],[a,b],[u,v]) {
  return (b-y)*(u-x)-(a-x)*(v-y);
}

// Stars rise from the bearing. Their own ages govern their opacity so a
// new particle begins invisibly even if the camera re-enters mid-cycle.
const rand=randomFrom(16321);
const sparks=Array.from({length:17},(_,i)=>({
  phase:rand(),angle:rand()*TAU,radius:8+rand()*16,life:3.6+rand()*2.6,size:i%4?1.1:2.2
}));
function stardust(g,t,near,strength,density) {
  const alpha=g.globalAlpha;
  const count=Math.round(sparks.length*density/100);
  for(let i=0;i<count;i++) {
    const p=sparks[i];
    const age=(p.phase+t/p.life)%1;
    const angle=p.angle+age*3.4;
    if((Math.sin(angle)>0)!==near) continue;
    const r=p.radius*Math.sin(age*Math.PI*.84);
    const x=r*Math.cos(angle),y=37-age*76+r*Math.sin(angle)*.36;
    g.globalAlpha=alpha*Math.sin(age*Math.PI)**2*(.82+.18*strength);
    if(p.size>2) star(g,x,y,p.size,ice);
    else diamond(g,x,y,p.size,p.size*1.25,ivory);
  }
  g.globalAlpha=alpha;
}

function comet(g,ring,t,near,strength) {
  const angle=t*TAU/6.5,alpha=g.globalAlpha;
  for(let i=9;i>=0;i--) {
    const a=angle-i*.064;
    if((Math.cos(a-ring.front)>=0)!==near) continue;
    const [x,y]=ring.at(a,ring.r-3.7);
    g.globalAlpha=alpha*(1-i*.10)*(near?1:.6);
    if(i) line(g,[ring.at(a-.072,ring.r-3.7),[x,y]],ice,1.45-i*.12);
    else {
      wash(g,x,y,9,9,'#6ffeffc6');
      star(g,x,y,3.1+strength*1.8,ivory);
    }
  }
  g.globalAlpha=alpha;
}

// Two coiling streams leave the narrow bearing and fan out just below
// the crystal. Nothing is tethered to a screen-space ellipse.
function moonlight(g,t,near,power) {
  const alpha=g.globalAlpha;
  // Split at the actual plane crossings so the change of depth does not
  // jump by a whole segment. Stroke each run once to avoid dotted joins.
  const turn=5.65,phase=(t%5.8)*TAU/5.8;
  const at=(a,s)=>{
    const f=(a+phase)/turn,r=2+Math.sin(f*2)*14;
    return [s*Math.cos(a)*r,38-44*f+s*Math.sin(a)*r*.29];
  };
  const lo=-phase,hi=turn-phase;
  for(let i=Math.floor(lo/Math.PI);i<hi/Math.PI;i++) {
    const a=Math.max(i*Math.PI,lo),b=Math.min((i+1)*Math.PI,hi);
    const s=(i%2===0)===near?1:-1;
    const pts=Array.from({length:20},(_,j)=>at(a+(b-a)*j/19,s));
    const tone=s<0?'#acfffc':'#fff2bd';
    const fade=shine(g,0,38,0,-6,[tone+'00',tone+'a2',tone,tone+'92',tone+'00']);
    path(g,pts,false);
    g.lineCap='butt';
    g.strokeStyle=fade;
    g.globalAlpha=alpha*(.14+.17*power);
    g.lineWidth=2.6+power*1.6;g.stroke();
    g.globalAlpha=alpha*(.46+.5*power);
    g.lineWidth=.86;g.stroke();
  }
  g.lineCap='round';
  g.globalAlpha=alpha;
}

const pulseAt=t=>.5+.5*Math.sin(t*TAU/5.4);

function instrument(back,front,t,reduced,light,particles,power) {
  const hoops=rings(t),pulse=pulseAt(t);
  drawAstrolabeStand(back);
  back.translate(0,center);
  if(light) {
    wash(back,0,4,52,52,'#3957d17b');
    wash(back,0,2,36,35+4*pulse,'#33dfff75');
    wash(back,0,40,22,10,'#56e9ffd6');
    if(power) {
      back.globalAlpha=power;
      wash(back,0,0,54,55,'#85f8ffff');
      polygon(back,'#9cf7ff93',[[0,-24],[4,3],[0,43],[-4,3]]);
      for(const s of [-1,1]) star(back,s*16,-10,4,ice);
      back.globalAlpha=1;
    }
  }
  // Far meridian first, near meridian last. The gem sits inside all three.
  for(const ring of hoops) drawBand(back,ring,false,light);
  if(particles) comet(back,hoops[1],t,false,power);
  if(light && !reduced) moonlight(back,t,false,power);
  if(particles) stardust(back,t,false,power,particles);

  front.translate(0,center);
  if(light && !reduced) moonlight(front,t,true,power);
  if(particles) stardust(front,t,true,power,particles);
  for(let i=hoops.length-1;i>=0;i--) {
    drawBand(front,hoops[i],true,light);
    if(i===1 && particles) comet(front,hoops[i],t,true,power);
  }
  crown(front,light);
  stud(front,0,outerRadius*elevation,3.55,true);
  if(light) {
    star(front,0,outerRadius*elevation,2.6+pulse,ice);
    wash(front,0,42,15,6,'#7efcff8a');
    if(power) {
      front.globalAlpha=power;
      wash(front,0,55,26,19,'#68e6ffcc');
      star(front,0,40,5,ice);
      star(front,0,63,5,ivory);
      front.globalAlpha=1;
    }
    wash(front,0,62,6,8,'#89edffac');
    star(front,0,63,1.75+pulse*.68,ice);
  }
}

// A short response to "Xem Thiên Nghi". Light travels down the eight
// inlaid petals before reaching the socket. Keep the dial under the feet.
export function drawAstrolabeLight(g,progress) {
  const {x,y,rx,ry}=moonObservatory;
  g.save();
  g.translate(x,y);
  g.globalCompositeOperation='lighter';
  g.globalAlpha*=Math.sin(progress*Math.PI)**2;
  const r=.79-.49*Math.min(1,progress*1.8);
  for(let i=0;i<8;i++) {
    const a=TAU*i/8;
    const u=rx*Math.cos(a)*.93,v=ry*Math.sin(a)*.93;
    wash(g,u,v,7,4,'#80cfff9e');
    diamond(g,u,v,2.5,1.25,ice);
    const px=rx*Math.cos(a+TAU/16),py=ry*Math.sin(a+TAU/16);
    line(g,[[px*.29,py*.29],[px*.78,py*.78]],'#81e3ff95',1.2);
    wash(g,r*px,r*py,7,5,'#9becffbc');
    diamond(g,r*px,r*py,1.85,1.08,ivory);
  }
  arc(g,0,0,rx*.86,ry*.86,0,TAU,'#91ceffc1',1.2);
  wash(g,0,0,45,23,'#6cbdffb6');
  g.restore();
}

// Cache the expensive metalwork in two depth layers. The gem between
// them turns on the game clock, including frames between ring updates.
const rate=30,scale=3,w=120,h=166,anchor=146;
let back,front,sprite,lastFrame,lastLight,lastParticles,lastPower,lastTime;
function beginLayer(g) {
  g??=canvas(w*scale,h*scale).getContext('2d');
  g.setTransform(scale,0,0,scale,w*.5*scale,anchor*scale);
  g.clearRect(-w*.5,-anchor,w,h);
  g.lineJoin='round';g.lineCap='round';
  return g;
}

export function drawAstrolabe(ctx,{x,y},time,reducedMotion,hero,cover=0,progress=0) {
  const frame=reducedMotion?-1:artFrame(time,rate);
  const t=reducedMotion?1.4:time;
  const light=graphics.light,particles=reducedMotion?0:graphics.particles;
  const power=light && !reducedMotion && progress>.22?
    Math.round(30*Math.sin((progress-.22)*Math.PI/.78)**2)/30:0;
  const refresh=frame!==lastFrame || light!==lastLight || particles!==lastParticles || power!==lastPower;
  if(refresh) {
    back=beginLayer(back);
    front=beginLayer(front);
    instrument(back,front,reducedMotion?t:artTime(frame,rate),reducedMotion,light,particles,power);
    lastFrame=frame;lastLight=light;lastParticles=particles;lastPower=power;
  }
  if(refresh || lastTime!==t) {
    sprite=beginLayer(sprite);
    sprite.drawImage(back.canvas,-w/2,-anchor,w,h);
    sprite.save();
    sprite.translate(0,center);
    crystal(sprite,t,pulseAt(t),light);
    sprite.restore();
    sprite.drawImage(front.canvas,-w/2,-anchor,w,h);
    lastTime=t;
  }
  ctx.save();
  ctx.imageSmoothingEnabled=ctx.getTransform().a<scale;
  if(cover>0 && hero) {
    ctx.globalAlpha*=1-cover*.18;
    drawGateCutaway(ctx,{x,y,w,h,anchor:h-anchor},sprite.canvas,hero,cover);
  } else ctx.drawImage(sprite.canvas,x-w/2,y-anchor,w,h);
  ctx.restore();
}
