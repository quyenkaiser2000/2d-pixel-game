import {clamp,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {dryCreekX,frozenCrossings,lakeEdge,riverHalfWidth} from './snow-expansion.js';
import {outline,path,TAU} from './tong-mon/inlay-art.js';

const line=(g,points,color,w)=>outline(g,points,color,w,false);

function fracture(g,rng,x,y,direction,reach,width,fork=true) {
  const turns=fork?5:3;
  for(let i=0;i<turns;i++) {
    const len=reach/turns*(.68+rng()*.62);
    const a=direction+(rng()-.5)*1.17;
    const u=x+Math.cos(a)*len,v=y+.56*Math.sin(a)*len;
    const size=width*(1-i*.76/turns);
    line(g,[[x,y],[u,v]],'#16436485',size*1.65);
    line(g,[[x,y-.53],[u,v-.53]],'#defcffe0',size);
    if(fork && i<turns-1 && rng()<.58) {
      fracture(g,rng,u,v,direction+(rng()>.5?-1:1)*(1+rng()),reach*(.18+rng()*.21),size*.65,false);
    }
    x=u;y=v;
  }
}

function floe(g,rng,x,y,r,depth,snow) {
  const shape=Array.from({length:8},(_,i)=>{
    const a=TAU*(i+rng()*.47)/8,s=r*(.72+.3*rng());
    return [x+Math.cos(a)*s,y+Math.sin(a)*s*.57];
  });
  polygon(g,'#1c3b5c77',shape.map(([u,v])=>[u+1.6,v+depth+.7]));
  polygon(g,snow?'#557e98':'#436178',shape.map(([u,v])=>[u,v+depth]));
  polygon(g,snow?'#b2d9ea':'#829daf',shape);
  if(snow) polygon(g,'#ebfafc',shape.map(([u,v])=>[x+(u-x)*.89-.16,y+(v-y)*.8-r*.087]));
  line(g,shape.slice(3,7),snow?'#faffff':'#ccdade',.67);
}

function lake(g) {
  const rng=randomFrom(9443);
  // Invert the same warped ellipse as the sliding surface, then narrow
  // the snow shelf at the waterline where the ground turns to solid ice.
  const shore=Array.from({length:300},(_,i)=>{
    const a=i*TAU/300,dx=246*Math.cos(a),dy=101.2*Math.sin(a);
    let lo=.73,hi=1.21;
    for(let j=0;j<9;j++) {
      const k=(lo+hi)*.5;
      if(lakeEdge(902+dx*k,171+dy*k)<.94) lo=k;
      else hi=k;
    }
    const r=lo+.012*Math.sin(a*23)+.008*Math.cos(a*51)+(rng()-.5)*.012;
    return [902+dx*r,171+dy*r];
  });
  const edge=(points,k,h)=>points.map(([x,y])=>[902+(x-902)*k,171+(y-171)*k+h]);
  g.save();
  path(g,shore);g.clip();
  const shade=g.createLinearGradient(0,61,0,276);
  shade.addColorStop(0,'#153957b8');
  shade.addColorStop(.55,'#3479aa3d');
  shade.addColorStop(1,'#a6ffff57');
  g.fillStyle=shade;
  g.fillRect(635,40,540,249);
  for(let i=0;i<690;i++) {
    const x=650+rng()*490,y=58+rng()*215;
    const w=rng()**3*11+1;
    pixel(g,x,y,w,1,i%3?'#4b8cbc4d':'#c7ffff68');
  }
  // Stress fractures start at a pressure ridge. The taper and branch
  // direction follow the impact, rather than repeating a common glyph.
  for(let i=0;i<shore.length;i+=13+Math.floor(rng()*24)) {
    const [x,y]=shore[i];
    const a=Math.atan2((171-y)*1.9,902-x);
    fracture(g,rng,x,y,a+rng()-.5,27+rng()*61,.97);
  }
  for(const [x,y] of [[785,145],[975,207],[929,107]]) {
    for(let k=0;k<3;k++) fracture(g,rng,x,y,k*TAU/3+rng()*.78,12+rng()*28,.69);
    ellipse(g,'#ccfffcb2',x,y,1.4,.83);
  }
  g.restore();

  const ring=shore.concat([shore[0]]);
  line(g,edge(ring,.995,1.2),'#315b806b',2.62);
  line(g,edge(ring,1,-.6),'#d7fbffbd',1.4);
  for(let i=0;i<ring.length-2;) {
    const next=i+2+Math.floor(rng()*12);
    const section=ring.slice(i,next+1);
    const sun=i<150;
    const lip=edge(section,1.005+rng()*.009,sun?-.6:-2.32);
    const back=edge(section,1.044+rng()*.022,-.82);
    polygon(g,sun?'#8ebed59e':'#345a7399',[...back,...section.toReversed()]);
    polygon(g,'#e7f7ffba',[...back,...lip.toReversed()]);
    line(g,lip,sun?'#f5ffff':'#acd8eb',.92);
    if(rng()<.62) {
      const [x,y]=section[1];
      floe(g,rng,x,y,2.2+rng()*4.3,.75+rng(),true);
    }
    i=next+Math.floor(rng()*5);
  }
}

function ford(g,rng,riverX,y) {
  // The player crosses within ±11 on the y axis. Let the partly submerged
  // lip break up outside that band without narrowing the passage.
  const section=side=>Array.from({length:25},(_,i)=>{
    const u=i/12-1;
    const py=y+side*(11+rng()*1.66+Math.abs(u)**3*4.9);
    return [riverX(py)+u*(riverHalfWidth+2),py];
  });
  const top=section(-1),front=section(1);
  const underside=front.map(([x,v])=>[x,v+2+rng()*1.25]);
  const surface=[...top,...front.toReversed()];
  line(g,underside,'#11304a7a',3.31);
  polygon(g,'#51839d',[...front,...underside.toReversed()]);
  polygon(g,'#acd4e5',surface);
  g.save();
  path(g,surface);g.clip();
  for(let i=0;i<12;i++) {
    const x=riverX(y)-35+rng()*70,v=y-12+rng()*25;
    polygon(g,i%3?'#59a3c146':'#cdf5ffac',[[x-13,v-6],[x+4,v-2],[x+9,v+6],[x-4,v+3]]);
  }
  for(let i=0;i<6;i++) {
    const [x,v]=(i%2?top:front)[Math.floor(rng()*21)+2];
    fracture(g,rng,x,v,(i%2?1:-1)*(1+rng()*1.5),11+rng()*13,.93);
  }
  for(let i=0;i<62;i++) pixel(g,riverX(y)+rng()*61-30,y+rng()*25-12,1+rng()*3,1,'#ecffff99');
  g.restore();
  for(const side of [top,front]) {
    line(g,side,'#e5fcff',1.25);
    for(let j=0;j<9;j++) {
      const [x,v]=side[Math.floor(rng()*side.length)];
      floe(g,rng,x,v,1.6+rng()*4,.54+rng()*1.4,true);
    }
  }
  for(const s of [-1,1]) {
    const end=riverX(y)+s*riverHalfWidth;
    polygon(g,'#ecf7fbcc',[[end+s*5,y-11],[end-s*6,y-7],[end-s*9,y-3],
      [end-s*3,y-1],[end-s*8,y+4],[end-s*5,y+10],[end+s*4,y+12]]);
  }
}

function stream(g,riverX,height,bridgeY) {
  const rng=randomFrom(6254);
  for(const side of [-1,1]) {
    for(let y=6;y<height;y+=6+rng()*17) {
      if(Math.abs(y-bridgeY)<24 || frozenCrossings.some(v=>Math.abs(y-v)<21)) continue;
      const x=riverX(y)+side*(18.2+rng()*4);
      if(rng()<.56) {
        floe(g,rng,x,y,1+rng()*5,.6+rng()*1.4,true);
        if(rng()<.4) floe(g,rng,x-side*2,y+3,1+rng()*2,.6,true);
      }
      const edge=Array.from({length:5},(_,i)=>[riverX(y+i*2)+side*(16+rng()*3.5),y+2*i]);
      line(g,edge,'#3156748c',1.95);
      line(g,edge.map(([u,v])=>[u,v-.83]),'#acefffba',.82);
    }
  }
  for(const y of frozenCrossings) ford(g,rng,riverX,y);
}

function creek(g) {
  const rng=randomFrom(12916);
  for(const side of [-1,1]) {
    const rim=y=>{
      const span=clamp(26-Math.max(0,533-y,y-772)*.8,0,26);
      return dryCreekX(y)+side*(span+Math.sin(y*.138)*3);
    };
    for(let y=509;y<800;) {
      const n=3+Math.floor(rng()*8);
      const lip=Array.from({length:n},(_,i)=>[rim(y+i*2)+rng()*3-1.5,y+i*2]);
      const shade=side<0?5:2;
      const toe=lip.map(([x,v])=>[x-side*(shade+rng()*2),v+2.2]).reverse();
      polygon(g,'#35536a81',[...lip,...toe]);
      line(g,lip,'#98b5c6',2.5);
      line(g,lip.map(([x,v])=>[x,v-.91]),'#e6f8ff',1.43);
      const [x,v]=lip[1];
      if(rng()<.72) floe(g,rng,x,v,2+rng()*4,1+rng(),true);
      y+=2*n+rng()*5;
    }
  }
  for(let i=0;i<205;i++) {
    const y=520+rng()*264,x=dryCreekX(y)+(rng()-.5)*35;
    if(i%5) pixel(g,x,y,.87+rng()*3,1,i%3?'#d5dae1bd':'#33495f83');
    else floe(g,rng,x,y,1.5+rng()*2,.6+rng()*.62,i%4===0);
  }
}

export function drawSnowIce(g,riverX,height,bridgeY) {
  g.save();
  g.lineJoin='round';
  lake(g);
  stream(g,riverX,height,bridgeY);
  creek(g);
  g.restore();
}
