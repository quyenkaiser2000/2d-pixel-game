import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {contour,outline} from './inlay-art.js';

const ink='#18142f',gilt='#dfa665',sun='#fff0b9',bronze='#945044';
const stroke=(g,p,c,w=1)=>outline(g,p,c,w,false);
const row=(n,sample)=>Array.from({length:n+1},(_,i)=>sample(i/n));
const lower=(p,h)=>p.map(([x,y])=>[x,y+h]);
const band=(g,p,t,b,c)=>polygon(g,c,[...lower(p,t),...lower(p,b).reverse()]);

function glaze(g,top,bottom,colors) {
  const tone=g.createLinearGradient(0,top,0,bottom);
  colors.forEach((c,i)=>tone.addColorStop(i/(colors.length-1),c));
  return tone;
}

// A hipped slope is cut from parallel, overlapping channels. Each channel
// keeps its diameter all the way to its intersection with the hip.
function frontTiles(g,face,width,rise) {
  const left=row(18,t=>face(-1,t)),right=row(18,t=>face(1,t)),hem=row(72,u=>face(2*u-1,1));
  g.save();
  const field=[...left,...hem,...right.reverse()];
  const start=face(0,0)[1],end=face(.55,1)[1];
  polygon(g,glaze(g,start,end,['#1e1937','#4a3879','#58428b','#463375','#2a2249']),field);
  g.clip();
  const rng=randomFrom(9891+Math.round(width*rise));
  const count=Math.max(5,Math.round(width/7)),rows=Math.max(3,Math.round((end-start)/5.8));
  const dx=.76/(width*.5);
  for(let i=0;i<rows;i++) {
    const seam=row(48,j=>face(2*j-1,(i+1)/rows));
    band(g,seam,-1.1,0,'#1610376e');
    stroke(g,lower(seam,.5),'#c499fa57',.59);
  }
  for(let i=-count;i<=count;i++) {
    const u=i/count;
    const ridge=row(15,v=>face(u,v,true));
    stroke(g,ridge,'#19132fc7',2);
    stroke(g,ridge,'#67519b',1.34);
    stroke(g,row(15,v=>face(u-dx*.69,v,true)),'#cdbaff98',.55);
    for(let j=1;j<rows;j++) {
      const f=j/rows;
      const [x,y]=face(u,f,true);
      stroke(g,[[x-.9,y],[x+.87,y]],'#201935a0',.56);
      if(rng()<.32) stroke(g,[[x-.87,y+.64],[x-.08,y+.54]],'#ecdeffa5',.62);
      if(rng()<.23) stroke(g,[[x+1.3,y-1.5],[x+2.5,y-1.6]],'#f9e0ff44',.54);
    }
  }
  g.restore();
  return {hem,count};
}

// The two hips and the outside return bound a single side slope. Its
// channels drain outwards, transverse to the tiles on the front plane.
function hipTiles(g,side,roof,length,hip) {
  const flank=row(32,t=>roof(1,t*2-1));
  const rim=[...flank,...row(18,t=>roof(1-t,1)),...row(18,t=>roof(t,-1))];
  g.save();
  const colors=side<0?['#7965ae','#5b498e','#433570']:['#443467','#372958','#261c48'];
  polygon(g,glaze(g,flank[0][1],flank.at(-1)[1],colors),rim);
  g.clip();
  const n=Math.max(2,Math.round(hip/7));
  for(let i=1;i<n;i++) {
    const seam=row(22,t=>roof(i/n,t*2-1));
    stroke(g,seam,'#21173499',1.2);
    stroke(g,seam.map(([x,y])=>[x+side*.7,y]),'#bd99ec73',.63);
  }
  const rows=Math.ceil(length/7);
  for(let k=1-rows;k<rows;k++) {
    const start=Math.abs(k/rows);
    const tile=row(12,v=>{
      const t=start+(1-start)*v;
      return roof(t,t?k/rows/t:0);
    });
    stroke(g,tile,'#17112baa',1.65);
    stroke(g,lower(tile,-.65),side<0?'#e7bfef88':'#af89df78',.62);
  }
  g.restore();
  // The rear corner never ends as an isolated post. It mitres into
  // the rear hip exactly where the transverse courses stop.
  const rail=[...row(12,t=>roof(t,-1)),...flank];
  stroke(g,rail,ink,2.98);
  stroke(g,rail,'#97644e',1.6);
  stroke(g,rail,side<0?'#f1c084':'#c48a5c',.7);
}

function coping(g,p,width) {
  stroke(g,p,ink,width+1.5);
  stroke(g,p,bronze,width);
  stroke(g,lower(p,-.33),gilt,width*.63);
  stroke(g,lower(p,-width*.31),sun,.63);
}

// A continuous curved blade grows out of the last span of fascia.
// Its heel seats on the hip and the recessed web stays below the lip.
function wing(g,edge,side,size) {
  const [x,y]=edge.at(-1);
  g.save();
  g.translate(x,y);
  g.scale(side*size,size);
  g.beginPath();
  g.moveTo(0,4.4);
  g.bezierCurveTo(3,2,5,-3,4,-10);
  g.bezierCurveTo(1,-5,-1,-3,-7,-2);
  g.quadraticCurveTo(-6,-.8,-5,.1);
  g.lineTo(-1,.1);
  g.closePath();
  g.fillStyle='#9e5e43';g.fill();
  g.strokeStyle=ink;g.lineWidth=1.77;g.stroke();
  g.strokeStyle=gilt;g.lineWidth=.86;g.stroke();
  const sweep=[...edge.slice(-6).map(([u,v])=>[(u-x)*side/size,(v-y)/size+2]),
    [2,-1],[3.6,-5],[4,-10]];
  contour(g,sweep);
  for(const [c,w] of [[ink,3.2],[gilt,2.1],[sun,.84]]) {g.strokeStyle=c;g.lineWidth=w;g.stroke();}
  ellipse(g,ink,-1.7,-.11,1.55,1.5);
  ellipse(g,'#d7adfb',-1.85,-.23,.95,.82);
  g.restore();
}

function soffit(g,face,hem,count,wide) {
  const depth=wide?7.7:5.7;
  const underside=h=>hem.map(([x,y],i)=>[x,y+h*(1-.58*Math.abs(2*i/(hem.length-1)-1)**15)]);
  polygon(g,ink,[...hem,...underside(depth+.6).reverse()]);
  polygon(g,'#49253d',[...lower(hem,2),...underside(depth-.6).reverse()]);
  stroke(g,underside(depth-1.4),'#a05546',1.1);
  stroke(g,underside(depth-.3),gilt,.8);
  for(let i=1;i<count*2;i+=2) {
    const [x,y]=face(i/count-1,1);
    const h=depth*(1-.58*Math.abs(i/count-1)**15);
    polygon(g,'#21162e',[[x-3,y+1],[x+3,y+1],[x+1.36,y+h-1],[x-1.4,y+h-1]]);
    stroke(g,[[x-1.7,y+2],[x-1,y+h-1],[x+.9,y+h-1],[x+1.7,y+2]],'#cb885e',.75);
    ellipse(g,'#ffe19b',x,y+3.6,.9,.77);
  }
  for(const [v,c,w] of [[.905,ink,1.6],[.905,'#bd8871',.79],[.969,ink,1.9],[.969,gilt,.9]])
    stroke(g,row(72,t=>face(t*2-1,v)),c,w);
  stroke(g,lower(hem,1),ink,2.8);
  stroke(g,lower(hem,1),gilt,1.1);
  for(let i=1;i<count*2;i++) {
    const [x,y]=face(i/count-1,1);
    ellipse(g,'#211731',x,y,1.37,1.17);
    ellipse(g,i%2?'#c19162':'#9279bb',x,y,.95,.8);
    ellipse(g,i%2?sun:'#e5c8ff',x-.25,y-.28,.47,.4);
  }
}

function folio(g,[x,y],scale) {
  g.save();
  g.translate(x,y+3);g.scale(scale,scale);
  for(const sign of [-1,1]) {
    g.save();g.scale(sign,1);
    // Curled parchment resting on a thin bronze bracket.
    g.beginPath();
    g.moveTo(0,-6);
    g.bezierCurveTo(6,-14,11,-5,17,-11);
    g.quadraticCurveTo(13,-8,13,-3);
    g.bezierCurveTo(6,-2,5,-5,0,1);
    g.closePath();
    g.fillStyle=glaze(g,-12,0,['#e6cbfb','#6e5399','#33244e']);g.fill();
    for(const [c,w] of [[ink,3.2],[gilt,1.4],[sun,.57]]) {g.strokeStyle=c;g.lineWidth=w;g.stroke();}
    g.beginPath();g.moveTo(3,-5);
    g.bezierCurveTo(6,-8,10,-5,13,-7);
    g.strokeStyle='#fff1b3';g.lineWidth=.84;g.stroke();
    g.beginPath();
    g.moveTo(1,1);g.bezierCurveTo(8,-6,23,4,23,-3);
    g.bezierCurveTo(23,-8,17,-5,19,-2);
    for(const [c,w] of [[ink,3.6],[gilt,1.72],[sun,.67]]) {g.strokeStyle=c;g.lineWidth=w;g.stroke();}
    g.restore();
  }
  for(const [w,h,c] of [[4.7,5.4,ink],[3.74,4.52,gilt],[2.91,3.5,'#563869'],[2.34,2.89,'#bb83f4']])
    ellipse(g,c,0,-3,w,h);
  ellipse(g,'#fffbe6',-.87,-4.3,1.27,1.11);
  g.restore();
}

export function drawArchiveRoof(g,project,{left,right,front,back,eave,rise,hip,gable=0}) {
  const width=right-left,h=width*.5,cx=left+h,run=(front-back)*.5,depth=back+run;
  const wide=width>100,curl=wide?14.5:Math.min(10,width*.164);
  const z=t=>eave+rise*(1-t)**1.33;
  const peak=project(cx,depth,eave+rise);
  // In the horizontal plane the eaves flare outwards and the hip line
  // meets the last tile. Both faces use this same rail, depth and lift.
  const lip=t=>h-hip*(1-t);
  const lift=t=>curl*t**2.45;
  const setback=wide?6:4;
  const roof=(s,t,u)=>{
    const tuck=setback*(1-u)*.5+Math.min(4,h*.115)*(1-u*u);
    return project(cx+s*(lip(t)-t*tuck),depth+run*t*u,z(t)+lift(t)*(.18+.82*Math.max(0,u)**3));
  };
  const face=(u,t,parallel=false)=>{
    const x=u*(parallel?h:lip(t));
    const bow=Math.max(0,1-(x/lip(t))**2);
    return project(cx+x,depth+run*t,z(t)+lift(t)*(1-bow)**3+gable*bow**4*t*t);
  };
  g.save();g.lineJoin='round';g.lineCap='round';
  const far=row(32,t=>roof(-1,1-t,-1)),rear=row(32,t=>roof(1,t,-1));
  const backLip=far[0],across=rear.at(-1);
  if(backLip[1]<peak[1]) {
    polygon(g,'#352852',[...far,...rear]);
    const n=Math.floor((across[0]-backLip[0])/4);
    for(let i=1;i<n;i++) {
      const x=backLip[0]+(across[0]-backLip[0])*i/n;
      stroke(g,[[x,backLip[1]],[x,peak[1]]],'#75619b',.7);
    }
    stroke(g,[backLip,across],ink,2.3);
    stroke(g,[backLip,across],'#b8825c',1.1);
  }
  for(const s of [-1,1]) hipTiles(g,s,(v,t)=>roof(s,v,t),run,hip);
  const {hem,count}=frontTiles(g,face,width,rise);
  soffit(g,face,hem,count,wide);
  for(const s of [-1,1]) {
    const spine=row(20,t=>roof(s,t,1));
    coping(g,spine,wide?2.45:1.7);
    wing(g,s<0?hem.toReversed():hem,s,wide?.96:.69);
  }
  const ridge=row(24,t=>project(cx+(2*t-1)*(h-hip),depth,eave+rise+2.5*(2*t-1)**6));
  coping(g,ridge,2.87);
  if(gable) folio(g,face(0,1),Math.min(1,width/159));
  g.restore();
  return peak;
}
