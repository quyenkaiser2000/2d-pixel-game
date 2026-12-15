import {canvas,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,diamond,outline,TAU,wash} from './inlay-art.js';
import {spawn} from './layout.js';
import {ascentLamps} from './ascent-layout.js';
import {etch,jewel} from './seal-stone-art.js';
import {artFrame,artTime,createArtCache} from '../../engine/art-cache.js';

const [x,y]=spawn;
const {sin,cos,PI}=Math;
const pitch=.48,radius=80,sector=TAU/8;
const ink='#10202c',gold='#dcaf71',jade='#87ffe0',ivory='#fff6bc';
const polar=(r,a)=>[r*cos(a),r*sin(a)];
const ground=(r,a)=>[r*cos(a),pitch*r*sin(a)];
const ring=(g,r,color,width=1)=>arc(g,0,0,r,r,0,TAU,color,width);

// One path for the bronze channel and its travelling light. The curve
// leaves the lamp horizontally and approaches the seal along a radius.
const feeds=ascentLamps.map(([lx,ly])=>{
  const side=Math.sign(lx-x);
  return Array.from({length:49},(_,i)=>{
    const t=i/48,s=1-t;
    return [s**3*(lx-x)+side*(3*s*s*t*99+3*s*t*t*108+t**3*78),
      (ly-y-4)*s*s*(1+2*t)];
  });
});

function channel(g,points) {
  for(const [color,w] of [[ink,9],['#97704b',7.4],['#ddbd83',5.9],['#243436',4.6],['#0e232e',3],['#427d79',1]]) {
    outline(g,points,color,w,false);
  }
  for(const i of [12,27,40]) {
    const [u,v]=points[i];
    jewel(g,u,v,i===27?4:2.4,i===27?3:1.6,'#52c3ba');
  }
}

// The front lip is visible below the carved top. Radial joints stop at
// the bronze tracks so the eight stone tablets read as separate pieces.
function dial(g) {
  const rng=randomFrom(76833);
  wash(g,0,2,103,46,'#0a1821dc');
  ellipse(g,ink,0,1.4,radius+1,radius*pitch+.7);
  arc(g,0,1.4,radius,radius*pitch,.08,PI-.08,'#967955',1);
  g.save();
  g.scale(1,pitch);
  ellipse(g,ink,0,0,radius,radius);
  const tablets=['#344a4b','#344448','#344f50','#384c50'];
  for(let i=0;i<16;i++) {
    const a=(i-.5)*sector/2;
    g.beginPath();
    g.moveTo(0,0);
    g.arc(0,0,78,a+.012,a+sector/2-.012);
    g.fillStyle=tablets[i%4];
    g.fill();
    arc(g,0,0,78,78,a+.016,a+sector/2-.016,i%3?'#988364':'#d3b67e',1.35);
    arc(g,0,0,73,73,a+.018,a+sector/2-.018,'#132531',2);
    outline(g,[polar(57,a+.027),polar(72,a+.027)],'#b5c7a460',.9,false);
  }
  ellipse(g,'#132936',0,0,56,56);
  for(const [r,w,c] of [[80,1.6,ink],[75,1,gold],[57,4,ink],[57,1.35,gold],[52,1,'#678580']]) ring(g,r,c,w);
  for(let i=0;i<96;i++) {
    const a=i*TAU/96;
    outline(g,[polar(74,a),polar(i%3?75.5:78,a)],i%3?'#ccac72':'#161d25',i%3?.7:1.6,false);
  }
  for(let i=0;i<650;i++) {
    const [u,v]=polar(Math.sqrt(rng())*79,rng()*TAU);
    g.fillStyle=i%4?'#0a182654':'#d6d9b544';
    g.fillRect(u,v,rng()*1.6+.3,.8);
  }
  g.restore();
}

// Each half-petal curls out of the hub like a cloud. Use identical paths
// for the cut, the metal rim and the cached luminous filaments.
function flower(g,lit) {
  g.save();
  g.scale(1,pitch);
  for(let i=0;i<8;i++) {
    g.rotate(sector);
    for(const side of [-1,1]) {
      g.save();
      g.scale(1,side);
      g.beginPath();
      g.moveTo(12,0);
      g.bezierCurveTo(23,15,34,12,51,0);
      g.bezierCurveTo(31,6,35,-1,12,0);
      if(!lit) {
        g.fillStyle=side>0?'#285458':'#3f6661';
        g.fill();
        g.strokeStyle=ink;
        g.lineWidth=3;
        g.stroke();
      }
      g.lineWidth=lit?1.45:1.1;
      g.strokeStyle=lit?'#63fce5':side>0?'#c8a16e':'#eed19d';
      g.stroke();
      if(!lit) outline(g,[[32,11],[37,14],[43,13],[44,10],[41,9],[40,11]],'#ad905f',.95,false);
      g.restore();
    }
    if(!lit) {
      diamond(g,28,0,9,4.8,ink);
      diamond(g,28,0,7,3.6,gold);
      diamond(g,28,0,5.5,2.4,'#246866');
      for(let k=0;k<3;k++) {
        const u=60+k*4.5;
        if((i+1)&(1<<k)) {
          etch(g,[[u,-7],[u,-1.9]]);
          etch(g,[[u,2],[u,7]]);
        } else etch(g,[[u,-7],[u,7]]);
      }
    }
    diamond(g,28,0,3.5,1.5,lit?'#d7fff3':'#7cb5a5');
    g.save();
    g.rotate(sector/2);
    if(!lit) {
      const lozenge=[[54,0],[60,-8],[66,-10],[75,0],[66,10],[60,8],[54,0]];
      polygon(g,'#182f38',lozenge);
      etch(g,lozenge);
      for(const v of [-1,1]) etch(g,[[64,v*9],[64,v*14],[67,v*16]]);
      jewel(g,64,0,5,5,'#489790');
    } else diamond(g,64,0,3.8,3.6,'#93ffed');
    g.restore();
  }
  if(!lit) {
    ellipse(g,'#112332',0,0,17,17);
    ring(g,17,gold,1.7);
    ring(g,14,'#5a978a',1);
    for(let j=0;j<2;j++) {
      g.rotate(PI);
      g.beginPath();
      g.arc(0,0,12,0,PI);
      g.arc(-6,0,6,PI,0);
      g.arc(6,0,6,PI,0,true);
      g.fillStyle=j?'#84d0b5':'#23626a';
      g.fill();
      ellipse(g,j?'#164353':ivory,-6,0,2.3,2.3);
    }
  } else ring(g,14,'#80f8e5',1.6);
  g.restore();
}

export function drawTransitStone(g) {
  g.save();
  g.translate(x,y);
  g.lineJoin='round';
  g.lineCap='round';
  for(const feed of feeds) channel(g,feed);
  dial(g);
  flower(g,false);
  g.restore();
}

function bakeLight() {
  const image=canvas(360,192),g=image.getContext('2d');
  g.setTransform(2,0,0,2,180,96);
  g.shadowColor='#1cdda8';
  g.shadowBlur=6;
  flower(g,true);
  return image;
}

function flow(g,points,phase,power) {
  g.save();
  outline(g,points,'#18a6ac68',1.4+power,false);
  const distance=phase*48,k=Math.floor(distance),t=distance-k;
  const [a,b]=points[k],[c,d]=points[k+1];
  const u=a+(c-a)*t,v=b+(d-b)*t;
  g.globalAlpha=Math.min(1,phase*6,(1-phase)*6);
  for(let j=0;j<4;j++) {
    g.beginPath();
    for(let i=Math.max(0,k-15+j*4);i<=k;i++) g.lineTo(...points[i]);
    g.lineTo(u,v);
    g.strokeStyle=j===3?'#87ffe7':'#29aab653';
    g.lineWidth=4.2-j;
    g.stroke();
  }
  wash(g,u,v,11,7,'#3ae6d395');
  diamond(g,u,v,2.5,1.5,ivory);
  g.restore();
}

function orbit(g,r,a,brightness) {
  for(let i=0;i<3;i++) {
    const tip=a+TAU*i/3;
    for(let j=0;j<5;j++) {
      g.globalAlpha=brightness*(.18+j*.14);
      arc(g,0,0,r,r*pitch,tip-.65+.13*j,tip-.52+.13*j,jade,1.1);
    }
    const [u,v]=ground(r,tip);
    g.globalAlpha=brightness;
    wash(g,u,v,9,5,'#46ccffe3');
    diamond(g,u,v,2.2,1.3,'#e4fff8');
  }
}

// A ring of light sweeps across the engraving at touchdown or lift-off.
function ripple(g,t) {
  const r=13+82*(1-(1-t)**2);
  g.globalAlpha=sin(PI*t);
  arc(g,0,0,r,r*pitch,0,TAU,'#1eaba974',6);
  arc(g,0,0,r,r*pitch,0,TAU,'#94ffef',1.1);
  for(let i=0;i<24;i++) {
    const a=i*TAU/24;
    outline(g,[ground(r,a),ground(r-(i%3?3:8),a)],ivory,1,false);
    if(i%3===0) diamond(g,...ground(r,a),2,1.5,jade);
  }
}

// The wisps follow the projection of the two ends of a petal, then turn
// upwards. Fade the tips before they reach a nameplate above the player.
function wisp(g,a,t) {
  const [u,v]=ground(46,a);
  const side=cos(a);
  g.globalAlpha=.68*sin(t*PI);
  const px=u+side*t*11+sin(t*6+a)*3,py=v-t*19;
  g.beginPath();
  g.moveTo(u,v);
  g.quadraticCurveTo(u+side*t*13,v-6*t,px,py);
  g.strokeStyle='#66eed480';
  g.lineWidth=.9;
  g.stroke();
  wash(g,px,py,6,7,'#3ee1c191');
  diamond(g,px,py,1.2,2.4,ivory);
}

function column(g,p,out) {
  // The descending crest touches down just before the wave opens.
  // On departure the column stretches into the sky before the map fades.
  const power=sin(PI*p)**1.6;
  const lift=out?Math.min(1,p*1.42)**2:Math.max(0,1-p*1.9)**2;
  const h=115+lift*133;
  const light=g.createLinearGradient(0,0,0,-h);
  light.addColorStop(0,'#57d4bb50');
  light.addColorStop(.42,'#238cbf36');
  light.addColorStop(1,'#64f9ff00');
  g.globalAlpha=power;
  wash(g,0,-38,69,116,'#146aa871');
  polygon(g,light,[[-42,0],[-17,-h*.42],[-7,-h],[7,-h],[17,-h*.42],[42,0]]);
  const progress=out?p:1-p;
  for(let i=0;i<21;i++) {
    const a=i*2.4;
    const u=cos(a)*39,v=sin(a)*14;
    const t=(i*.618+progress)%1;
    const tip=u*(1-.48*t)+sin(t*6+a)*4;
    g.globalAlpha=power*sin(PI*t);
    outline(g,[[tip,v-h*t],[tip+(u-tip)*.18,v-h*t+14]],'#86f8da75',.85,false);
    diamond(g,tip,v-h*t,1.1,2+i%3,i%3?jade:ivory);
  }
  // Thin overlapping curtains with a common vanishing point. The edge
  // facing the light is narrow, the reverse side dissolves into the haze.
  for(let j=0;j<5;j++) {
    const edge=[],inner=[];
    for(let i=0;i<=32;i++) {
      const t=i/32,a=t*4-progress*3+j*TAU/5;
      const r=(49-35*t)*(1-.14*sin(t*TAU));
      const u=r*cos(a),v=-t*h+sin(a)*r*.36;
      edge.push([u,v]);
      inner.push([u*.66,v-4*sin(t*PI)]);
    }
    g.globalAlpha=power;
    polygon(g,light,[...edge,...inner.reverse()]);
    outline(g,edge,light,2.5,false);
    const crest=Math.round(progress*22)+j%3;
    outline(g,edge.slice(crest,crest+8),j%2?'#ffda929c':'#91fde6b0',1,false);
  }
  const height=lift*175+3;
  const r=19+(1-lift)*32;
  g.globalAlpha=power;
  arc(g,0,-height,r,r*pitch,0,TAU,'#6cbcf88a',4);
  arc(g,0,-height,r,r*pitch,0,TAU,'#d6ffe6',1);
  for(let k=0;k<8;k++) {
    const [u,v]=ground(r,k*sector+progress*2);
    diamond(g,u,v-height,2,4,k%2?ivory:jade);
    wash(g,u,v-height,5,9,'#77fbdea1');
  }
}

export function createTransitArray() {
  let at=-Infinity,out=false,light;
  function start(hero,direction) {
    if(!hero || Math.hypot((hero.x-x)/radius,(hero.y-y)/(radius*pitch))>1) return false;
    out=direction==='out';
    at=performance.now()/1000;
    return true;
  }

  const progress=time=>Math.min(1,Math.max(0,(time-at)/(out?.95:1.65)));
  // Ánh sáng trận toàn bộ là cộng sáng ('lighter'): vẽ 20 lần mỗi giây vào ảnh tạm rồi cộng lên cảnh.
  const glowCache=createArtCache({left:x-160,top:y-80,width:320,height:160,blend:'lighter'});
  function draw(g,bounds,time,reduced) {
    if(x+150<bounds.x || x-150>bounds.x+bounds.width ||
      y+64<bounds.y || y-65>bounds.y+bounds.height) return;
    const frame=artFrame(time);
    glowCache(g,frame,c=>paintGlow(c,artTime(frame),reduced));
  }
  function paintGlow(g,time,reduced) {
    const p=progress(time);
    const power=p<1?sin(PI*p)**2:0;
    const phase=reduced?0:time;
    g.save();
    g.translate(x,y);
    g.globalCompositeOperation='lighter';
    const breath=.5+.5*sin(phase*1.65);
    light??=bakeLight();
    g.globalAlpha=.09+.14*breath+(reduced?.12:.29)*power;
    g.drawImage(light,-90,-48,180,96);
    g.globalAlpha=1;
    for(const points of feeds) flow(g,points,reduced?.48:(phase*.39)%1,power);
    wash(g,0,0,33,15,'#27c4b44a');
    for(let i=0;i<8;i++) {
      const a=(i+.5)*sector;
      const [u,v]=ground(64,a);
      const pulse=(1+cos(phase*1.65-i*sector))/2;
      g.globalAlpha=.2+.46*pulse+.3*power;
      wash(g,u,v,13,9,'#1cbdddab');
      diamond(g,u,v,2.4,1.6,jade);
      if(reduced) continue;
      const age=(time*(.21+i%3*.035)+i*.618)%1;
      const dx=sin(age*6+i)*4;
      g.globalAlpha=sin(age*PI)*.85;
      wash(g,u+dx,v-age*25,4,6,'#39c1c195');
      diamond(g,u+dx,v-age*25,1.1,2.3,i%3?jade:ivory);
      if(i%2===0) wisp(g,i*sector,(time*.29+i*.217)%1);
    }
    if(!reduced) {
      orbit(g,55,phase*.6,.64+.3*power);
      orbit(g,19,-phase*.86,.42+.42*power);
      if(p<1) ripple(g,out?Math.max(0,1-p*1.6):Math.max(0,(p-.47)/.53));
    }
    g.restore();
  }
  // Depth-sort the shaft in front of the eaves and behind every landing
  // position on the dial. Ground illumination stays below all actors.
  function drawAir(g,time,reduced) {
    const p=progress(time);
    if(reduced || p===1 || p===0) return;
    g.save();
    g.translate(x,y);
    g.globalCompositeOperation='lighter';
    column(g,p,out);
    g.restore();
  }
  const air={type:'transit-light',x,y:y-40,h:218,overhang:77};
  return {start,draw,drawAir,air};
}
