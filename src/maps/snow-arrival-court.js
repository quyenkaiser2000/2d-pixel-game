import {pixel,polygon,randomFrom} from '../engine/pixels.js';
import {beveled,contour,diamond,outline,path,wash} from './tong-mon/inlay-art.js';
import {smallSprite} from './tong-mon/static-sprite.js';
import {frost} from './snow-landmarks.js';
import {drawFrostSeal} from './snow-transit.js';
import {arrivalCourt,arrivalStairs} from './snow-arrival-layout.js';
import {drawFoundation} from './snow-court-foundation.js';

const {w,h,cut,rise}=arrivalCourt;
const ink='#172f40',gold='#d6a967',pearl='#ffe8ac',jade='#91eee3';
const frame=(n,y=0)=>beveled(0,y,w-n,h-n,cut-n*(2-Math.SQRT2));
const line=(g,p,c,t=.8)=>outline(g,p,c,t,false);
const between=([x,y],[u,v],k)=>[x+(u-x)*k,y+(v-y)*k];
const offset=(points,d)=>points.map(([x,y])=>[x,y+d]);

// Green-grey slate with staggered joints and glacial striations. Keep the
// same uninterrupted masonry beneath the separately drawn transfer array.
function floor(g,rand) {
  polygon(g,'#304c5a',frame(0));
  g.save();
  path(g,frame(8));
  g.clip();
  const tones=['#658589','#6d888e','#718c91','#718f90','#68838c','#748e96'];
  for(let j=-6;j<6;j++) {
    const y=(j+.5)*13;
    for(let i=-5;i<6;i++) {
      const x=i*34+(j%2)*17;
      const face=beveled(x,y,16.7,6.12,.55+rand()*1.1);
      polygon(g,tones[Math.floor(rand()*tones.length)],face);
      line(g,[face[6],face[7],face[0],face[1]],'#d5ebdf96',.82);
      line(g,face.slice(2,6),'#274055a1',.86);
      const v=y-4+rand()*7;
      if(rand()<.68) {
        const u=x+rand()*6-3;
        line(g,[[u-10,v+1.5],[u-6,v+.6],[u-5,v+.47-rand()],[u+6,v-1],[u+7+rand()*6,v-1.7]],'#d7e4d720',.8);
      }
      if(rand()<.17) {
        const u=x-12+rand()*21;
        const s=rand()<.5?1:-1;
        const crack=[[u,y-6],[u+s*1.1,y-5+rand()*2],[u-s*2,y-3+rand()*3],[u+s*rand()*3,y+rand()*3]];
        line(g,offset(crack,.65),'#aec7c38b');
        line(g,crack,'#344e5e85');
      }
      for(let k=0;k<24;k++) {
        pixel(g,x-15+rand()*29,y-5+rand()*9,1+rand()*2,1,k%3?'#23455736':'#e2ebd740');
      }
    }
  }
  const shade=g.createLinearGradient(-110,-90,95,72);
  shade.addColorStop(0,'#fbf1d833');
  shade.addColorStop(.51,'#c0e4f10c');
  shade.addColorStop(1,'#07204130');
  g.fillStyle=shade;
  g.fillRect(-w,-h,w*2,h*2);
  g.restore();
}

function gem(g,x,y,r) {
  for(const [k,c] of [[1,ink],[.83,gold],[.64,'#183d48'],[.46,jade]]) diamond(g,x,y,r*k,r*.64*k,c);
  polygon(g,'#f6fff6',[[x-r*.42,y],[x,y-r*.27],[x+r*.11,y]]);
}

function edging(g) {
  const outer=frame(.9),inner=frame(8.9);
  for(let i=0;i<8;i++) {
    const j=(i+1)%8;
    const n=[12,4,6,4][i%4];
    for(let k=0;k<n;k++) {
      const edge=ring=>[between(ring[i],ring[j],k/n),between(ring[i],ring[j],(k+1)/n)];
      const [a,b]=edge(outer),[c,d]=edge(inner);
      polygon(g,['#6c8795','#7894a0','#88a0aa'][(i+k)%3],[a,b,d,c]);
      line(g,[d,b],'#354d61',1.2);
      line(g,[between(d,c,.08),between(b,a,.08)],'#c0d4cd',.66);
      if(i>=3 && i<=5) {
        line(g,[b,[b[0],b[1]+4.4]],'#21394c',1);
      }
    }
  }
  for(const [n,c,t] of [[.7,'#d8e7dc',1.42],[3,ink,2.28],[3,gold,.97],
    [10,ink,10],[10,'#205062',7.3],[6.6,gold,1.13],[13.4,gold,1.13],[16,'#345762',.9]]) {
    outline(g,frame(n),c,t);
  }
  const rail=frame(10);
  for(let i=0;i<8;i++) {
    const n=[6,2,2,2][i%4];
    const at=t=>between(rail[i],rail[(i+1)%8],t/n);
    for(let j=0;j<n;j++) {
      const a=at(j+.13),b=at(j+.87),c=at(j+.5);
      line(g,[a,c,b],'#af915d',.94);
      line(g,[a,at(j+.33)],'#e3cf9a',.76);
      diamond(g,...c,4.1,2.5,ink);
      diamond(g,...c,3,1.65,gold);
      diamond(g,...c,1.6,.97,'#37838a');
      for(const k of [-.06,.06]) diamond(g,...at(j+.5+k+.36*Math.sign(k)),.97,.62,'#75b2b5');
    }
    gem(g,...rail[i],7.8);
  }
}

// Paired ruyi heads and a swept tail, inlaid flat into each corner. All
// ornaments stay outside the ellipse reserved for the moving spokes.
function cloud(g) {
  const panel=[[58,65],[72,59],[77,54],[95,54],[99,50],[99,42],
    [107,38],[125,38],[119,45],[116,46],[99,63],[85,65]];
  polygon(g,'#163647',panel);
  outline(g,panel,'#304b58',2.8);
  outline(g,panel,gold,1);
  const scrolls=[
    [[69,63],[81,62],[86,58],[96,58],[105,53],[107,48],[102,47],[101,51],[105,51]],
    [[89,63],[100,62],[109,54],[117,50],[117,45],[114,42],[109,43],[109,47],[113,47],[112,45]],
    [[54,63],[69,59],[74,53],[83,50],[90,51],[95,47],[93,43],[86,42],[84,45],[88,47],[90,45]]
  ];
  for(const points of scrolls) {
    contour(g,points,false,.46);
    for(const [c,t] of [[ink,2.73],[gold,1.32],[pearl,.51]]) {
      g.strokeStyle=c;g.lineWidth=t;g.stroke();
    }
  }
  const leaf=[[76,54],[86,48],[84,52],[78,54],[80,52]];
  polygon(g,'#195467',leaf);
  line(g,leaf,'#84ddcf',.86);
  line(g,[[106,42],[102,44],[100,48]],'#87d1c7',.92);
  line(g,[[67,61],[74,60],[82,55]],'#4e8484',.83);
  gem(g,81,59,5.2);
  gem(g,120,40,4.6);
}

// Each tread is a horizontal stone slab. Project its two long edges at
// the same height, then lower the next slab. Back-facing risers disappear
// behind the tread above them; the near flight exposes its risers.
function stair(g,{point,width,count},rand,lift) {
  const at=(t,v,drop=t*lift)=>{
    const [x,y]=point(t,v);
    return [x-arrivalCourt.x,y-arrivalCourt.y+drop];
  };
  const edge=(t,s,drop)=>at(t,s*width(t),drop);
  const back=at(1,0)[1]<at(0,0)[1];
  const sideView=point(0,1)[0]===point(0,0)[0];
  const mouth=[edge(0,-1),edge(0,1),edge(1,1),edge(1,-1)];
  polygon(g,'#1a3653',mouth);
  if(lift) {
    polygon(g,'#2c436751',offset(mouth,4));
    line(g,offset([mouth[2],mouth[3]],2),'#35547383',5);
    for(const s of [-1,1]) {
      const [x,y]=edge(1,s);
      wash(g,x+1.7,y+1,14,6,'#233b60c9');
    }
    if(back) {
      // The camera sees the east side of the descending flight only
      // down to the line where the raised terrace hides the masonry.
      const lip=-h;
      const contact=(a,b)=>between(a,b,(lip-a[1])/(b[1]-a[1]));
      const bottom=edge(1,1),upper=contact(edge(0,1),bottom);
      const foot=contact(edge(0,1,lift),bottom);
      polygon(g,'#385067',[upper,bottom,foot]);
      line(g,[bottom,foot],'#243d56',1.5);
      line(g,offset([bottom,foot],1.3),'#29455f55',2);
      for(let i=1;i<count;i++) {
        const u=edge(i/count,1),v=edge(i/count,1,lift);
        if(u[1]<lip) line(g,[u,[v[0],Math.min(lip,v[1])]],ink,.8);
      }
    }
  }

  function tread(i) {
    const a=i/count,b=(i+1)/count,z=lift*(a+b)*.5;
    const p=edge(a,-1,z),q=edge(a,1,z),u=edge(b,1,z),v=edge(b,-1,z);
    const face=[p,q,u,v];
    if(!back && !sideView && lift) {
      const lower=offset([u,v],lift/count);
      polygon(g,'#344b61',[v,u,...lower]);
      line(g,lower,'#142b43',1.1);
      line(g,offset([u,v],1.1),'#4f6571',.85);
    }
    polygon(g,['#7a939d','#8da3ae','#839ba4','#8da5ac'][i%4],face);
    outline(g,face,'#21394c',.92);
    const seam=(i%2?.34:-.26);
    const joint=[at(a,width(a)*seam,z),at(b,width(b)*seam,z)];
    line(g,joint,'#3a5668',.87);
    line(g,offset(joint,.85),'#cedfd7',.57);
    for(let k=0;k<13;k++) {
      const t=a+(b-a)*(.09+.81*rand());
      pixel(g,...at(t,(rand()-.5)*width(t)*1.72,z),1+rand()*1.3,.8,
        k%3?'#37526a47':'#dae7da6e');
    }
    const lip=[between(u,q,.11),between(v,p,.11)];
    line(g,lip,back?'#adbfca':'#e5f3ed',1.13);
    line(g,[between(p,v,.13),between(q,u,.13)],'#33495e97',.91);
    if(back) {
      line(g,[between(p,v,.27),between(q,u,.27)],'#2436535a',1.6);
      line(g,[between(p,v,.04),between(q,u,.04)],'#e3eded',.83);
    }
    if(lift && i>1 && (i%2 || i===count-1)) {
      const s=i%3?1:-1;
      const drift=(t,d)=>at(t,s*(width(t)-d),z);
      const t=(a+b)*.5;
      frost(g,[drift(a,1),drift(t,3.1),drift(b,4.5),drift(b,1.4),drift(t,.3)],.5);
    }
  }

  // Stone cheeks carry the slope past the edge of the octagonal plinth.
  // The nearer cheek covers the ends of the treads, not the other way round.
  function cheek(s) {
    const p=(t,inset,d=0)=>at(t,s*(width(t)+inset),lift*t+d);
    const high=p(0,1.6,-2),low=p(1,1.6,-2);
    const base=[p(0,1.6,1),p(.46,1.6,lift*.54+1),p(1,1.6,1)];
    if(lift && s>0 && !back) {
      const face=[high,low,...base.slice().reverse()];
      polygon(g,'#465e73',face);
      outline(g,face,ink,1.1);
      for(let i=1;i<count;i++) {
        const t=i/count;
        const foot=t<.46?between(base[0],base[1],t/.46):between(base[1],base[2],(t-.46)/.54);
        line(g,[p(t,1.6),foot],'#233b52',.85);
      }
      line(g,base,'#223c52',1.5);
      line(g,offset(base,-1.3),'#769198',.83);
    }
    const track=[p(0,0,-2),p(1,0,-2)];
    line(g,offset(track,2),ink,6.2);
    line(g,track,'#223c51',6.3);
    line(g,track,'#708894',4.7);
    line(g,track,'#2a4753',2.9);
    line(g,track,gold,1.45);
    line(g,offset(track,-.4),pearl,.64);
    for(const t of [.33,.67]) gem(g,...p(t,0,-2),2.6);
  }
  for(let i=0;i<count;i++) tread(back?count-i-1:i);
  // The shallow threshold joins the last level stone to the first tread.
  const sill=[mouth[0],mouth[1]];
  for(const [c,d] of [[ink,3.1],['#bd9a62',1.65],[pearl,.58]]) line(g,sill,c,d);
  cheek(-1);
  cheek(1);

  for(const side of [-1,1]) for(const t of [0,1]) {
    const [x,y]=edge(t,side);
    if(t && lift) {
      // Loose snow over the joint between the stair foot and the path.
      const drift=[[x-6,y+.7],[x-3,y-.7],[x+4,y-.5],[x+6.3,y+1],
        [x+2,y+2.4],[x-3.6,y+2.2]];
      frost(g,drift,.84);
    }
    const cap=beveled(x,y-5,4.3,2.65,1.52);
    polygon(g,ink,offset(cap,5.8));
    polygon(g,'#4d6475',offset(cap,4.65));
    polygon(g,'#213f50',offset(cap,3.3));
    outline(g,offset(cap,2.4),gold,.8);
    polygon(g,'#708a99',cap);
    outline(g,cap,ink,1);
    gem(g,x,y-5,3.7);
    if(t) frost(g,[[x-4,y-5],[x-2,y-7.4],[x+1,y-7.5],[x+4,y-6],[x+.5,y-5.4]],.83);
  }
}

function snow(g,rand) {
  // Stagger the drifts at joints along the outside lip. Keep the north
  // stairs and both side landings swept through to the road.
  const rim=frame(.4);
  for(let i=0;i<8;i++) {
    const a=rim[i],b=rim[(i+1)%8],n=[19,7,11,7][i%4];
    for(let j=0;j<n;j++) {
      if(rand()<.37) continue;
      const [x,y]=between(a,b,(j+.73*rand())/n);
      if(y<-74 && Math.abs(x-35)<39 || x<-139 && Math.abs(y+24)<29 ||
        x>130 && Math.abs(y-34)<28) continue;
      const w=4+rand()*10,h=1.2+w*rand()*.31;
      const drift=[[-1,0],[-.69,-.54],[-.35,-.68],[-.19,-1],[.42,-.8],
        [.68,-.35],[1,.12],[.48,.74],[.22,.48],[-.23,.76],[-.67,.29]]
        .map(([u,v])=>[x+w*u,y+h*v]);
      frost(g,drift,.6+h*.31);
      for(let k=0;k<9;k++) {
        const u=x+w*(rand()*2-1),v=y+(rand()-.5)*h*3;
        pixel(g,u,v+1,1+rand()*2,1,'#344b6042');
        pixel(g,u,v,1+rand()*2,1,'#f0fbffca');
      }
    }
  }
}

function court(g,lift) {
  const rand=randomFrom(19037);
  g.lineJoin='round';g.lineCap='round';
  if(lift) drawFoundation(g,frame,lift,randomFrom(19037));
  floor(g,rand);
  edging(g);
  for(const side of [-1,1]) {
    for(const half of [-1,1]) {
      g.save();
      g.scale(side,half);
      cloud(g);
      g.restore();
    }
  }
  snow(g,rand);
  for(const flight of arrivalStairs) stair(g,flight,rand,lift);
}

const plate=smallSprite(418,134,124,g=>court(g,rise));
export function drawArrivalCourt(g,x,y,overview=false) {
  if(overview) {
    // The minimap is a plan: all its pins and pointer coordinates are unprojected.
    g.save();g.translate(x,y);court(g,0);g.restore();
  } else {
    y-=rise;
    plate(g,x,y);
  }
  drawFrostSeal(g,x,y);
}
