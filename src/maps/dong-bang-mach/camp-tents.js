import {ellipse,polygon,randomFrom,pixel} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {diamond,outline,path,wash} from '../tong-mon/inlay-art.js';
import {carve,gold,ink,line,pearl,sample,shape,tint} from './halls-stone.js';
import {tentFrame,between,shift,flysheet,spar} from './tent-frame.js';
import {campHeat} from './camp-flame.js';

const strip=(g,a,b,color)=>polygon(g,color,[...a,...b.slice().reverse()]);
const bead='#acfff4';
const rope='#ddb97e';

function drift(g,at,rng){
  for(let i=0;i<24;i++){
    const t=i/24,[x,y]=at(t),r=1.7+3.6*rng()+1.4*Math.cos(12*t);
    ellipse(g,'#31475995',x,y+1,r*1.4,r*.6);
    ellipse(g,'#62849c',x,y,r*1.3,r*.46);
    ellipse(g,'#b2cfe1',x-.36,y-1,r*1.22,r*.5);
    pixel(g,x-1.3,y-r*.54-1.2,r*.7,1,'#ecfaff');
  }
}

function lattice(g,w,p){
  const frame=(a,b,l,h)=>[w(a,l),w(b,l),w(b,h),w(a,h)];
  const [x,y]=w(.5,.22),[u,v]=w(.5,.77);
  shape(g,frame(.16,.84,.25,.79),p[5]);
  const glass=frame(.22,.78,.33,.73);
  shape(g,glass,tint(g,x,y,u,v,'#732f30','#ffb651','#ffe297','#b55637'));
  for(const f of [.3,.5,.7])line(g,[w(f,.33),w(f,.73)],'#5e3432',1.5);
  for(const f of [.4,.65])line(g,[w(.22,f),w(.78,f)],'#84453a',1);
  for(const f of [.32,.44,.56,.68]){
    line(g,[w(f-.055,.73),w(f,.66),w(f+.055,.73)],'#573035',1.3);
  }
  for(const f of [.27,.77]){
    line(g,[w(.16,f),w(.84,f)],gold,1.6);
  }
  for(const f of [.18,.82])line(g,[w(f,.28),w(f,.76)],gold,1.3);
}

function wall(g,m,face,rng){
  const {wall:w,i,light}=face,[shadow,dark,mid,lit,shine,trim]=m.colors;
  const row=t=>sample(10,u=>w(u,t));
  const seam=f=>sample(12,t=>w(f,t));
  const [x,y]=w(0,.6),[u,v]=w(1,.6);
  const [a,b]=w(.5,.1),[c,d]=w(.5,.94);
  const cloth=row(0).concat(seam(1),row(1).reverse(),seam(0).reverse());
  shape(g,cloth,tint(g,x,y,u,v,dark,light<-.24?mid:lit,mid,dark));
  for(let j=0;j<11;j++){
    const s=(j+rng()*.23)/11;
    const fold=offset=>sample(8,t=>w(s*(1-.18*t)+.105*t+offset*(1-.84*t),t));
    strip(g,fold(0),fold(.045),j%2?shadow+'54':shine+'52');
    line(g,fold(.06),shine+'49',1.31);
  }
  polygon(g,tint(g,a,b,c,d,'#1420397e','#51263600','#121328b0'),cloth);
  strip(g,row(.01),row(.19),trim);
  line(g,row(.17),gold,1.5);line(g,row(.045),gold,1);
  for(let j=0;j<6;j++)diamond(g,...w((j+.5)/6,.106),1.5,1.8,'#ecba72');
  if(i===(m.index?1:7))lattice(g,w,m.colors);
  spar(g,seam(0),3.8);spar(g,seam(1),3.8);
  drift(g,face.foot,rng);
}

// The visible sliver of floor, the thresholds and the exterior mat are all
// measured in the same ground plane. The back wall is clipped by the jambs.
function vestibule(g,m){
  const {at,faces,colors,index}=m;
  const {wall:w}=faces[0];
  const plane=(x,d,h=2)=>at(x,d,h);
  const floor=(a,b,l,r)=>[plane(a,l),plane(b,l),plane(b,r),plane(a,r)];
  const wall=(a,b,l,h,d)=>[at(a,d,l),at(b,d,l),at(b,d,h),at(a,d,h)];
  const frame=[w(0,0),w(1,0),w(1,1),w(0,1)];
  g.save();path(g,frame);g.clip();
  const [x,y]=at(0,40,54),[u,v]=at(0,40);
  polygon(g,tint(g,x,y,u,v,'#100f24','#391e30','#955042'),frame);
  for(let j=-8;j<=8;j++)line(g,[at(j*9,12,0),at(j*9,12,70)],j%3?'#170c2663':'#5c3434',j%3?1:3);
  for(let j=0;j<10;j++){
    const d=6+j*8;
    shape(g,floor(-75,75,d,d+8),j%2?'#995236':'#874232',.87);
    line(g,[plane(-74,d+1),plane(74,d+1)],'#ffc58068',.8);
  }
  const mat=floor(-22,22,21,79);
  shape(g,mat,index?'#803941':'#145064',1);
  for(const s of [-1,1]){
    line(g,[plane(s*18,23),plane(s*18,79)],gold,1);
    line(g,[plane(s*16,23),plane(s*16,79)],'#f2c278a3',.7);
  }
  outline(g,[plane(0,32),plane(13,51),plane(0,70),plane(-13,51)],gold,1.3);
  diamond(g,...plane(0,51),6,4.7,colors[6]);
  // A low travel chest in the recess, with brass straps and a folded quilt.
  const side=index?1:-1;
  const prop=(a,b,l,h,d,c)=>shape(g,wall(a*side,b*side,l,h,d),c,1.1);
  prop(-17,11,2,22,22,'#572b2b');
  prop(-19,13,18,23,22,'#bd7442');
  for(const a of [-14,5])prop(a,a+2.5,3,22,22,'#eaba62');
  for(let j=0;j<2;j++){
    const a=23+j*5;
    prop(-14+j,10-j,a,a+5,18,j?'#f3cd88':colors[3]);
    line(g,[at(-11*side,18,a+3),at(8*side,18,a+3)],'#fff0b37f',1);
  }
  // Cool recesses inside the fly, warm floor boards towards the door.
  polygon(g,tint(g,x,y,u,v+30,'#090f24b9','#13153463','#34152116','#ffad5730'),frame);
  const [lx,ly]=at(23*side,21,22);
  wash(g,lx,ly,41,44,'#ff944fca');
  ellipse(g,'#532235',lx,ly+5,6,2.5);
  ellipse(g,'#ffce67',lx,ly,2.9,5);ellipse(g,pearl,lx,ly,1.2,3);
  g.restore();
  for(const side of [-1,1]){
    const seam=(d,h)=>at(side*d,78,h);
    spar(g,[w(side>0?1:0,0),w(side>0?1:0,1)],5);
    // Fan the curtain folds from two tether knots. The inner edges turn
    // behind the ties, so the opening widens in the middle.
    const cloth=(u,t)=>{
      const tie=Math.sin(Math.PI*t)**1.8;
      const inner=.014+.23*(1-t)**3+.33*tie;
      return w(.5+side*(inner+u*(.53-inner+.045*Math.cos(t*6.28))),t);
    };
    const band=u=>sample(23,t=>cloth(u,t));
    strip(g,band(0),band(1),colors[1]);
    for(let j=0;j<14;j++){
      const tone=[colors[0],colors[2],colors[3],colors[4],colors[3],colors[2],colors[1]][j%7];
      strip(g,band(j/14),band((j+1)/14),tone);
    }
    line(g,band(.06),ink,5);line(g,band(.06),gold,2.4);
    line(g,band(.17),pearl,1);
    const p=cloth(.52,.44);
    line(g,[cloth(0,.45),cloth(1,.42)],ink,6);
    line(g,[cloth(0,.45),cloth(1,.42)],gold,3);
    const [tx,ty]=p;
    line(g,[p,[tx+side*3,ty+13]],'#5c3540',2.5);
    diamond(g,tx+side*3,ty+15,2.4,5,gold);
    diamond(g,tx+side*3,ty+15,1,2,bead);
    line(g,[seam(37,1),seam(33,1)],ink,3);
  }
  shape(g,wall(-33,33,-1,4,80),'#512f2a',1);
  line(g,[at(-32,80,4),at(32,80,4)],gold,1.4);
}

// A slack guy line connects a rafter to its own driven stake, outside the
// opening. Binding and ground contact share the same projected anchor.
function tether(g,m,i,rng){
  const d=m.faces[i];
  const [x,y]=d.roof(0,1);
  const [a,b]=d.foot(0);
  const foot=[a*1.43,b*1.43];
  const [u,v]=foot;
  const cable=sample(14,t=>{
    const p=between([x,y+5],[u,v-12],t);
    return [p[0],p[1]+Math.sin(t*Math.PI)*2.2];
  });
  ellipse(g,'#1624378f',u+2,v,7.6,3);
  spar(g,[[u,v],[u+(u-x)*.085,v-17]],3.5);
  line(g,cable,ink,2.8);line(g,cable,rope,1.12);
  for(const k of [10,12,14])line(g,[[u-2,v-k],[u+3,v-k-.6]],'#f3ce8b',1);
  for(let i=0;i<5;i++)ellipse(g,i%2?'#597087':'#aacbdb',u+rng()*12-6,v+rng()*2,1+rng(),1.1);
}

function lantern(g){
  spar(g,[[0,0],[0,8]],1.6);
  const points=[[-5,9],[5,9],[7,14],[6,23],[3,26],[-3,26],[-6,23],[-7,14]];
  shape(g,points,tint(g,-7,17,7,17,'#98472c','#ffab42','#fff7ad','#ffa038','#a8422d'));
  for(const side of [-1,1])line(g,[[side*3,10],[side*4,17],[side*3,25]],'#a35131b8',1);
  for(const y of [9,25]){
    ellipse(g,ink,0,y,6.4,2.4);
    ellipse(g,'#c47a3d',0,y-1,6,1.46);
    line(g,[[-3,y-1],[2,y-1]],pearl,1.1);
  }
  diamond(g,0,29,2,3,bead);
  for(const i of [-1,0,1])line(g,[[0,31],[i*1.8,39-Math.abs(i)]],i===0?'#ffc45e':'#c34230',1.3);
}
const lamp=carve(20,4,42,lantern);
const radiance=carve(108,54,54,g=>{
  wash(g,0,0,54,54,'#ff942ba5');
  wash(g,0,0,19,21,'#ffd274d1');
},1);
function glow(g,p,w,h,alpha){
  g.save();g.translate(...p);g.scale(w/54,h/54);
  g.globalCompositeOperation='screen';g.globalAlpha*=alpha;
  radiance(g,0,0);g.restore();
}

function construction(g,m){
  const rng=randomFrom(7419+m.index*711);
  for(const f of m.order)if(f.near&&f.i!==0)wall(g,m,f,rng);
  vestibule(g,m);
  for(const i of [2,7])tether(g,m,i,rng);
  flysheet(g,m);
}

function foundation(g,m){
  const {at,colors}=m;
  const rng=randomFrom(154+m.index);
  const sole=m.faces.map(f=>f.foot(0));
  wash(g,0,7,143,75,'#061027e0');
  polygon(g,'#11182ccc',shift(sole,0,3));
  outline(g,sole,'#11182c79',7);
  for(let j=0;j<24;j++){
    const [x,y]=at(rng()*112-56,90+rng()*42);
    ellipse(g,'#0917295e',x,y,2+rng()*6,1+rng());
    pixel(g,x,y,1+rng()*3,1,'#bddfee75');
  }
  for(let j=0;j<3;j++){
    const d=80+7*j,r=34-j*2;
    const p=[at(-r,d),at(r,d),at(r,d+7),at(-r,d+7)];
    polygon(g,ink,shift(p,0,2));shape(g,p,j===1?'#85543c':'#a66d4b',1);
    line(g,[p[2],p[3]],'#e99a62',.9);
  }
  const mat=[at(-16,80),at(16,80),at(16,102),at(-16,102)];
  shape(g,mat,colors[5],.95);outline(g,mat,gold,1);
  for(let i=-2;i<=2;i++)diamond(g,...at(i*5.2,95),1.65,1.38,gold);
}

function ribbon(g,m,t){
  const fabric=(u,f)=>[u*36,-m.peak-27+u*4+Math.sin(u*8-t*2+m.index)*u*3+f*(5+u)];
  for(const h of [1,0]){
    const at=(u,d)=>{
      const [x,y]=fabric(u,d);
      return [x*(1-h*.31),y+h*(u*7+2)];
    };
    const row=d=>sample(14,u=>at(u,d));
    strip(g,row(0),row(1),h?'#80374a':m.colors[3]);
    line(g,row(0),gold,.94);line(g,row(.86),h?'#c78949':m.colors[4],.9);
  }
}

function createTent(index){
  const m=tentFrame(index);
  const floor=carve(318,102,91,g=>foundation(g,m));
  const body=carve(318,208,89,g=>construction(g,m));
  const lamps=[0,1].map(i=>m.faces[i].roof(0,1));
  return {
    ground(g,{time,reduced}){
      if(graphics.shadows){
        g.save();g.transform(1,0,-.28,.31,-5,-28);
        wash(g,0,-40,132,156,'#060c23e5');g.restore();
      }
      floor(g,0,0);
      if(graphics.light)glow(g,m.at(0,101),70,40,.62+.1*campHeat(time,reduced));
    },
    draw(g,{time,reduced}){
      body(g,0,0);
      const t=reduced?0:time;
      ribbon(g,m,t);
      if(graphics.light){
        const flicker=campHeat(t+index*9,reduced);
        glow(g,m.at(0,67,13),58,51,.52*flicker);
        if(!index)glow(g,m.at(40,77,7),65,50,.23*flicker);
      }
      for(const [i,[x,y]] of lamps.entries()){
        const a=index*4.3+i*2.1;
        g.save();g.translate(x,y+10);
        g.rotate(reduced?0:.06*Math.sin(t*1.75+a)+.026*Math.cos(t*2.6+a));
        lamp(g,0,0);
        if(graphics.light)glow(g,[0,17],32,36,.54+.08*Math.sin(t*3.6+a));
        g.restore();
      }
    }
  };
}
export const campTents=[createTent(0),createTent(1)];
