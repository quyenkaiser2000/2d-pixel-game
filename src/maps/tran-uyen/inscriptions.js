import {polygon,ellipse,randomFrom} from '../../engine/pixels.js';
import {bridgeOffset} from '../tong-mon/bridges.js';
import {pier} from '../tong-mon/tran-uyen-art.js';
import {sealPathRows} from '../tong-mon/tran-uyen-ground.js';
import {arc,diamond,outline,sealInlay,cloudMark,wash,TAU} from '../tong-mon/inlay-art.js';

const ink='#170f26',gold='#d4a878',bronze='#89614f';
const line=(g,points,c,w=1)=>outline(g,points,c,w,false);
const colors=['#7edcef','#eca1ff','#ff955f'];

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
  for(let i=9;i<rows.length-5;i+=18)crest(g,...rows[i](),24,side);
}

export function bindBridge(g,b,side){
  const light=colors[side+1],span=b.end-b.start;
  const at=(t,d)=>bridgeOffset(b.along(b.start+span*t),d);
  const edge=d=>Array.from({length:41},(_,i)=>at(i/40,d));
  polygon(g,'#211c38a8',[...edge(-75),...edge(75).reverse()]);
  for(const s of [-1,1]){
    for(const d of [42,54,69]){
      const points=edge(s*d);
      line(g,points,ink,5);line(g,points,d===42?light:gold,1.6);
    }
    for(let j=1;j<16;j+=2)diamond(g,...at(j/16,s*48),4,6,light);
    for(let i=0;i<4;i++){
      const chain=[];
      for(let k=0;k<=16;k++){
        const [x,y]=at((i+k/16)/4,s*76);
        chain.push([x,y-25+Math.sin(Math.PI*k/16)*14]);
      }
      line(g,chain,ink,6);line(g,chain,gold,2);
    }
    for(let i=0;i<=4;i++){
      const [x,y]=at(i/4,s*76),h=i%2?27:43;
      pier(g,x,y,h,10,true);
      wash(g,x,y-h-6,24,28,light+'62');
      diamond(g,x,y-h-6,6,10,ink);diamond(g,x,y-h-6,4,8,light);
      diamond(g,x,y-h-6,1.5,5,'#ffffef');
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
  crest(g,...at(.5,0),38,side);
}

export function brokenCourt(g,x,side){
  const light=colors[side+1],rng=randomFrom(x);
  g.save();g.translate(x,-790);
  ellipse(g,'#120f21b8',0,4,217,153);
  for(let i=0;i<24;i++){
    const a=i*TAU/24,b=a+TAU/24-.009;
    const point=(r,t)=>[r*Math.cos(t),r*.71*Math.sin(t)];
    for(const [r,w] of [[93,43],[140,63]]){
      const pts=[point(r,a),point(r+w,a),point(r+w,b),point(r,b)];
      polygon(g,rng()<.5?'#392a40':'#302438',pts);
      line(g,pts.slice(1,3),'#79566b');
      for(let k=0;k<12;k++){
        const [u,v]=point(r+rng()*w,a+rng()*(b-a));
        g.fillStyle=k%2?'#bc859633':'#130f2777';g.fillRect(u,v,1+rng()*4,1);
      }
    }
    const m=(a+b)/2;
    line(g,[point(156,a),point(122,m),point(156,b)],bronze,1.4);
    diamond(g,...point(177,m),4,3,i%2?light:bronze);
  }
  for(const r of [96,106,200,206])arc(g,0,0,r,r*.71,0,TAU,bronze,1.5);
  // A shattered lunar disc to the west, a sun wheel to the east.
  for(const s of [-1,1]){
    g.save();g.scale(s,1);
    for(let i=0;i<12;i++){
      const a=(i-6)*.19,b=a+.177;
      const point=(r,t)=>[r*Math.cos(t),.71*r*Math.sin(t)];
      const r=209+rng()*14;
      const corners=[point(r,a),point(r+34,a),point(r+34,b),point(r,b)];
      if(i===2||i===9)continue;
      polygon(g,'#191329',corners.map(([x,y])=>[x,y+6]));
      polygon(g,'#41314a',corners);outline(g,corners,bronze,1.4);
      diamond(g,...point(r+17,(a+b)/2),6,5,i%3?gold:light);
    }
    for(const a of [-.72,0,.72]){
      const u=Math.cos(a)*195,v=Math.sin(a)*137;
      line(g,[[65,0],[u*.7,v],[u,v]],ink,7);
      line(g,[[65,0],[u*.7,v],[u,v]],bronze,2);
      crest(g,u,v,20,side);
    }
    g.restore();
  }
  crest(g,0,0,88,side);g.restore();
}
