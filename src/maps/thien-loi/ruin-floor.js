import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,beveled,contour,diamond,outline,path,TAU,wash} from '../tong-mon/inlay-art.js';
import {cutFor,plinth,run} from './elevation.js';
import {bell,remnants,ruin} from './eastern-plan.js';

const {sin,cos}=Math;
const {w,h}=ruin,pitch=.59,bellY=bell.y-ruin.y;
const rim=(d=0,z=0)=>beveled(0,z,w+d,h+d,cutFor(h)+d*(2-Math.SQRT2));
const seam='#13182d',brass='#b89665';
const slate=['#414d65','#41465f','#4a5069','#4e576d','#394459','#3a455f'];
const pick=(rng,a)=>a[Math.floor(rng()*a.length)];
const lerp=([x,y],[u,v],f)=>[x+(u-x)*f,y+(v-y)*f];
const line=(g,p,c,width=1)=>outline(g,p,c,width,false);
function groove(g,p,c=brass,width=2){
  line(g,p,seam,width+3);
  line(g,p,c,width);
}

// Offset the eight joint planes by the same distance as the walking surface.
// Recess the missing stones, leaving the rubble at or below tread height.
function steps(g,rng){
  polygon(g,'#0b102569',rim(run+6,plinth+3));
  for(let k=3;k>0;k--){
    const d=run*k/3,z=plinth*(k-1)/3;
    const top=rim(d,z),low=rim(d,z+plinth/3),inside=rim(d-run/3,z);
    polygon(g,seam,low);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      const n=Math.round(Math.hypot(top[i][0]-top[j][0],top[i][1]-top[j][1])/44);
      const at=(p,f)=>lerp(p[i],p[j],f);
      let a=0;
      for(let m=0;m<n;m++){
        const b=m===n-1?1:(m+.78+.44*rng())/n;
        const p=at(top,a),q=at(top,b),u=at(inside,a),v=at(inside,b);
        const erosion=i===5||i===1||i===4&&p[0]>122&&p[0]<236;
        const sunken=rng()<(erosion?.32:.045);
        if(i>=3&&i<=5){
          const face=[p,q,at(low,b),at(low,a)];
          polygon(g,sunken?'#171f2d':['#161933','#242a40','#344051'][i-3],face);
          outline(g,face,seam,1.4);
        }
        const f=.22+.56*rng(),chip=lerp(p,q,f),depth=sunken?.74:rng()**3*.48;
        const lip=[p,lerp(chip,p,.23),lerp(chip,lerp(u,v,f+.1*cos(9*m+k)),depth),lerp(chip,q,.35),q];
        polygon(g,sunken?'#2a3b40':pick(rng,slate),[...lip,v,u]);
        line(g,lip,sunken?'#566658':'#93a1af',1.4);
        line(g,[p,u,v],seam,1.6);
        if(!sunken&&k===3&&rng()>.21)line(g,[lerp(p,u,.7),lerp(q,v,.7)],'#ab9068',1.3);
        if(sunken)debris(g,rng,...lerp(chip,u,.43),18,8,7);
        a=b;
      }
    }
    outline(g,inside,'#0b122577',5);
  }
}

function flags(g,rng){
  polygon(g,seam,rim());
  for(let row=-7;row<=7;row++){
    let x=-420+rng()*54;
    const y=row*29;
    while(x<w){
      const width=54+Math.floor(37*rng());
      const face=beveled(x+width/2,y,width/2-.7,13.9,1+3*rng());
      polygon(g,pick(rng,slate),face);
      line(g,[face[7],face[0],face[1]],'#adbadc77',1.4);
      line(g,face.slice(2,6),'#1d26398a',2.3);
      for(let j=0;j<4;j++){
        const u=x+width*rng(),v=y+14;
        polygon(g,'#242c42aa',[[u-4,v],[u+rng()*4,v-5*rng()],[u+4,v]]);
      }
      x+=width;
    }
  }
  outline(g,rim(-8),'#1b273c',23);
  for(const d of [2,13,19])outline(g,rim(-d),d===13?brass:'#627480',d===13?2.1:1.4);
  for(const [x,y] of rim(-12)){
    diamond(g,x,y,14,8,seam);diamond(g,x,y,11,6,brass);diamond(g,x,y,7,4,'#427171');
  }
}

// Waves on the cast bronze soundboard echo the broken bell. Several of
// the bronze strips have been lost, exposing their empty stone channels.
function soundboard(g,rng){
  g.save();g.scale(1,pitch);
  ellipse(g,'#1a233c',0,0,251,251);
  for(let k=0;k<4;k++){
    const n=10+7*k,r=30+60*k;
    for(let j=0;j<n;j++){
      const a=TAU*(j+.35*k)/n,b=a+TAU/n;
      arc(g,0,0,r,r,a+.65/r,b-.65/r,pick(rng,slate),58);
      arc(g,0,0,r+28,r+28,a+.65/r,b-.65/r,'#8f9ca575',2.1);
    }
  }
  ellipse(g,'#121b32a3',0,0,246,246);
  arc(g,0,0,213,213,0,TAU,'#23545280',48);
  const step=TAU/16;
  for(let i=0;i<16;i++){
    g.rotate(step);
    const gone=i===1||i===6||i===10;
    for(const r of [88,159,181,191,236,247]){
      const start=-step/2+.004,end=step/2-.004;
      arc(g,0,0,r,r,start,end,seam,7);
      if(gone&&rng()<.7)continue;
      arc(g,0,0,r,r,start,end,rng()<.26?'#669185':brass,3);
      arc(g,0,0,r-1,r-1,start,end,'#ead29680',1.1);
    }
    const hook=[[201,-35],[221,-19],[225,-1],[217,14],[205,14],[201,5],[205,-3],
      [212,-2],[212,4],[208,6]];
    contour(g,hook);
    g.lineWidth=7;g.strokeStyle=seam;g.stroke();
    if(!gone){
      g.lineWidth=3;g.strokeStyle=i%3?brass:'#80a599';g.stroke();
      groove(g,[[209,33],[224,21],[230,6]],'#b6a37e',2);
      groove(g,[[199,-18],[205,-11],[215,-12]],'#8aa79b',1.6);
      if(i%2===1){
        diamond(g,173,0,21,11,seam);diamond(g,173,0,17,8,brass);
        diamond(g,173,0,12,6,'#527a80');diamond(g,170,-1,6,2,'#8bb6bc');
      }
    }
    if(i%4===0){
      const crest=[[63,-21],[99,-41],[122,-27],[112,-21],[172,0],[117,9],
        [135,23],[86,22],[111,45],[86,46],[57,19]];
      polygon(g,'#2d464f',crest);outline(g,crest,seam,7);outline(g,crest,'#b39a70',2.7);
      groove(g,[[82,-8],[109,-10],[96,-2],[139,1]],'#8eae9d',2.5);
    }
  }
  ellipse(g,'#172136',0,0,61,61);
  for(let i=0;i<3;i++){
    g.rotate(TAU/3);
    const curl=[[2,-5],[30,-24],[51,-8],[43,22],[7,47],[20,19],[-7,11],[7,4],[22,10],[31,-1],[23,-8]];
    contour(g,curl,true,.35);
    g.fillStyle='#457172';g.fill();g.strokeStyle='#bf9c6d';g.lineWidth=2.4;g.stroke();
  }
  g.restore();
}

function debris(g,rng,x,y,rx,ry,count){
  for(let i=0;i<count;i++){
    const f=rng(),a=TAU*rng(),u=x+rx*f*cos(a),v=y+ry*f*sin(a);
    const r=1+(1-f)*rng()**2*Math.min(16,rx*.56),z=.64*r;
    const p=[[u-r,v],[u-.4*r,v-z],[u+.66*r,v-z*.8],[u+r,v],[u+.25*r,v+z*.47]];
    ellipse(g,'#0d1527af',u+2,v+2,r+1,z);
    polygon(g,'#222e3d',p);
    polygon(g,pick(rng,slate),p.slice(0,4));
    line(g,p.slice(0,3),'#9ca9b1',1.2);
    if(r>6)line(g,[p[1],lerp(p[0],p[3],.5)],'#32394e',1.5);
  }
}

function lichen(g,rng,x,y,r){
  for(let j=0;j<51;j++){
    const a=TAU*rng(),f=Math.sqrt(rng());
    const u=x+cos(a)*f*r,v=y+sin(a)*f*.56*r;
    const s=1.3+6*rng()*(1-f);
    g.fillStyle='#152c31';g.fillRect(u-s,v,s*2,s*.65);
    g.fillStyle=pick(rng,['#2b4547','#2a504b','#3b6152','#506952']);
    g.fillRect(u-s,v-s*.4,s*2,s*.69);
    g.fillStyle='#95af736f';g.fillRect(u-s,v-s*.4,s,1);
  }
}

// The inner fractures start at the bell's footprint. The same paths
// carry the transient afterglow on the live layer.
const faults=[
  [[-49,bellY+34],[-42,-29],[-65,-10],[-50,11],[-90,29],[-121,31],[-161,64],[-195,61],[-219,85],[-291,98]],
  [[-65,-10],[-97,-2],[-123,-17],[-132,-10],[-182,-21]],
  [[38,bellY+38],[66,-41],[59,-29],[95,-13],[100,6],[137,15],[145,34],[173,44],[182,69],[221,88]],
  [[100,6],[79,24],[85,51],[67,63],[75,89],[57,112],[63,132],[40,155],[47,191]],
  [[85,51],[116,56],[125,84],[143,92],[146,118],[173,138],[172,179]]
].map((p,i)=>{
  const jitter=randomFrom(i+719);
  const fissure=[p[0]];
  for(let j=1;j<p.length;j++){
    for(const f of [.28,.4,.78]){
      const [x,y]=lerp(p[j-1],p[j],f);
      fissure.push([x+jitter()*6-3,y+jitter()*6-3]);
    }
    fissure.push(p[j]);
  }
  return fissure;
});
function damage(g,rng){
  for(const p of faults){
    line(g,p.map(([x,y])=>[x,y+1.7]),'#9c9db1',1.6);
    line(g,p,'#0b1225',2);
    for(let i=1;i<p.length;i++){
      const [x,y]=p[i];
      const strength=1-i/p.length;
      polygon(g,'#121a2d',[p[i-1],[x+6*rng()*strength,y-3*rng()],[x-5*rng()*strength,y+3*rng()]]);
      if(rng()<.16){
        const side=rng()<.5?-1:1;
        line(g,[[x,y],[x+side*13,y-5],[x+side*11,y-10],[x+side*21,y-16]],'#171e34',1.35);
      }
    }
  }
  for(const [x,y,r] of [[-252,59,44],[-179,89,27],[156,122,51],[243,170,31],
    [309,-85,54],[-301,-162,64],[-108,-180,33],[-349,122,33],[57,142,15]]){
    const pit=Array.from({length:17},(_,i)=>{
      const a=i*TAU/17,d=r*(.47+rng()*.59);
      return [x+cos(a)*d,y+sin(a)*d*.7];
    });
    polygon(g,'#222f35',pit);
    for(let i=0;i<pit.length;i++){
      const [u,v]=pit[i],[a,b]=pit[(i+1)%pit.length];
      if(a>u){
        polygon(g,seam,[[u,v],[a,b],[a,b+7],[u,v+9]]);
        line(g,[[u,v],[a,b]],'#909dae');
      }else line(g,[[u,v],[a,b]],'#566476',2);
    }
    lichen(g,rng,x-r*.35,y+r*.24,r*.75);
    debris(g,rng,x,y,r*1.5,r*.87,33);
  }
  for(const [x,y] of remnants)lichen(g,rng,x-19,y+12,31);
  for(const [x,y,r] of [[-278,167,18],[156,179,23],[67,141,9],[332,-22,20],[193,-42,11],[-362,98,25]]){
    lichen(g,rng,x,y,r);
  }
}

export function paintRuinFloor(g,rng){
  g.save();g.lineJoin='bevel';
  steps(g,rng);
  g.save();path(g,rim());g.clip();
  flags(g,rng);
  soundboard(g,rng);
  g.restore();
  damage(g,rng);
  wash(g,1,bellY,212,114,'#070d22d1');
  const bound=rim(run,plinth);
  path(g,bound);g.clip();
  for(let j=0;j<7800;j++){
    g.fillStyle=j%2?'#bfcbdb26':'#0710293b';
    g.fillRect(rng()*800-400,rng()*490-227,rng()*3+.75,.5+rng());
  }
  g.restore();
}

export function lightRuinFloor(g,t,reduced,pulse){
  if(!graphics.light||reduced||!pulse)return;
  g.save();g.globalCompositeOperation='lighter';
  g.globalAlpha*=pulse;
  wash(g,0,bellY+62,182,87,'#9073dd8c');
  for(const p of faults){
    line(g,p,'#573cdd63',7);line(g,p,'#a39fff9d',1.6);
  }
  g.restore();
}
