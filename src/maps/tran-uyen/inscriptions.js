import {tones} from './relief.js';
import {sigil} from './battlefield.js';
import {polygon,ellipse,randomFrom,canvas} from '../../engine/pixels.js';
import {bridgeOffset} from '../tong-mon/bridges.js';
import {pier} from '../tong-mon/tran-uyen-art.js';
import {sealPathRows} from '../tong-mon/tran-uyen-ground.js';
import {arc,diamond,outline,sealInlay,cloudMark,wash,TAU} from '../tong-mon/inlay-art.js';

const ink='#170f26',gold='#d4a878',bronze='#89614f';
const line=(g,points,c,w=1)=>outline(g,points,c,w,false);
const colors=tones;

function crest(g,x,y,r,side){
  const light=colors[side+1];
  g.save();g.translate(x,y);g.scale(r/50,r/50);
  sealInlay(g,0,0,50,33,['#241b33',ink,gold,light],12);
  wash(g,0,0,42,32,light+'44');
  g.scale(1,.68);
  for(let i=0;i<8;i++){
    g.rotate(TAU/8);
    diamond(g,31,0,6,2.5,i%2?bronze:gold);
  }
  if(side<0){
    arc(g,0,0,19,19,-.23,Math.PI*1.25,light,5);
    diamond(g,4,-5,5,10,'#fff2db');
  }else if(side>0){
    for(let i=0;i<8;i++){
      g.rotate(TAU/8);diamond(g,19,0,7,2.5,light);
    }
    ellipse(g,'#ffe7af',0,0,10,10);
  }else{
    diamond(g,0,0,17,25,light);diamond(g,0,0,14,20,ink);
    diamond(g,0,0,6,16,'#ffe2ed');
  }
  g.restore();
}

// Follow the actual swept width, including the perspective of the bends.
export function engrave(g,route,side){
  const rows=sealPathRows(route,14),light=colors[side+1];
  for(const s of [-1,1]){
    const edge=rows.map(row=>row(s*.63));
    line(g,edge,'#231932cc',9);line(g,edge,bronze,5);line(g,edge,ink,3);
    for(let i=3;i<rows.length-3;i+=6){
      const a=rows[i],b=rows[i+1],c=rows[i+2];
      const knot=[a(s*.63),b(s*.52),c(s*.63),b(s*.74)];
      polygon(g,ink,knot);outline(g,knot,gold,1.2);
      diamond(g,...b(s*.63),3,2,light);
      const hook=[a(s*.45),b(s*.35),c(s*.45),c(s*.51),b(s*.44)];
      line(g,hook,'#282135',3);line(g,hook,gold);
    }
  }
  for(let i=12;i<rows.length-8;i+=32)crest(g,...rows[i](),24,side);
}

export function bindBridge(g,b,side){
  const light=colors[side+1],span=b.end-b.start;
  const at=(t,d)=>bridgeOffset(b.along(b.start+span*t),d);
  const edge=d=>Array.from({length:41},(_,i)=>at(i/40,d));
  polygon(g,'#211c3866',[...edge(-75),...edge(75).reverse()]);
  for(const s of [-1,1]){
    for(const d of [42,54,69]){
      const points=edge(s*d);
      line(g,points,ink,5);line(g,points,d===42?light:gold,1.6);
    }
    for(let j=1;j<16;j+=2)diamond(g,...at(j/16,s*48),4,6,light);
    // Weight-bearing voussoirs follow the bend all the way into the bank.
    for(let j=0;j<18;j++){
      const a=j/18,b=(j+.96)/18;
      const block=[at(a,s*55),at(a,s*68),at(b,s*68),at(b,s*55)];
      polygon(g,j%2?'#625872':'#544b61',block);outline(g,block,ink,1);
      line(g,block.slice(0,2),'#b0a0b4');
      if(j%3===1)diamond(g,...at((a+b)/2,s*61),3,4,gold);
    }
  }
  for(const t of [0,1]){
    const u=t?1:-1;
    const step=[at(t,-69),at(t,69),at(t+u*9/span,69),at(t+u*9/span,-69)];
    polygon(g,ink,step);outline(g,step,gold,1.3);
    for(const d of [-56,-28,0,28,56])diamond(g,...at(t+u*4/span,d),6,3,light);
  }
  for(const t of [.16,.84]){
    const [x,y]=at(t,0);
    for(const s of [-1,1]){
      g.save();g.translate(x,y);g.scale(s,1);
      cloudMark(g,21,0,15,gold);g.restore();
    }
  }
  sigil(g,...at(.5,0),39,side);
}

// Rails are tall sprites, separated from the deck and sorted at the foot
// of each pier. Paint each curved segment just once at full world density.
export function bridgeRails(crossings){
  const rails=[];
  crossings.forEach((b,lane)=>{
    const at=(t,s)=>bridgeOffset(b.along(b.start+(b.end-b.start)*t),s*75);
    for(const s of [-1,1])for(let j=0;j<=4;j++){
      const [x,y]=at(j/4,s),h=j%2?32:46;
      const image=canvas(144,280),g=image.getContext('2d');
      g.setTransform(2,0,0,2,72-2*x,224-2*y);
      if(j){
        const sample=k=>at((j-1+k)/4,s);
        const edge=Array.from({length:13},(_,n)=>sample(n/12));
        for(const [offset,c,w] of [[3,ink,7],[0,bronze,4],[-2,gold,1]]){
          line(g,edge.map(([u,v])=>[u,v+offset]),c,w);
        }
        // Use alternating broad and edge-on links between the two capitals.
        for(let k=0;k<=13;k++){
          const t=k/13,[u,v]=sample(t),[px,py]=sample(Math.min(1,t+.02));
          const height=(78-h)*(1-t)+h*t-8-11*Math.sin(t*Math.PI);
          const slope=2*h-78-11*Math.PI*Math.cos(t*Math.PI);
          g.save();g.translate(u,v-height);g.rotate(Math.atan2(py-v-slope*.02,px-u));
          const a=k%2?1:2.5;
          arc(g,0,0,4.3,a,0,TAU,ink,3.3);arc(g,0,0,4.3,a,0,TAU,'#927881',1.8);
          arc(g,0,0,4.3,a,Math.PI,TAU,'#f4ce97',.85);
          g.restore();
        }
      }
      pier(g,x,y,h,10,true);
      wash(g,x,y-h-6,22,25,tones[lane]+'86');
      diamond(g,x,y-h-6,5,9,ink);diamond(g,x,y-h-6,3,7,tones[lane]);
      diamond(g,x,y-h-6,1,4,'#fffffa');
      rails.push({type:'rail',image,x,y,w:72,h:140});
    }
  });
  return rails;
}
