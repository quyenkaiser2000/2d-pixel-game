import {field} from '../maps/tong-mon/terrain-field.js';
import {randomFrom,pixel,ellipse} from '../engine/pixels.js';
import {drawShorePlants} from '../maps/lien-vu/foliage.js';

// The same eroded bank profile supports both long shores and the small alluvial islands.
export function bank(g,left,right,profile,seed){
  const r=randomFrom(seed);
  for(let x=left;x<right;x+=2){
    const [top,base]=profile(x);
    const edge=field(x/24,2,seed)*9+field(x/6,3,seed)*5-7;
    const a=Math.round(top+edge), b=Math.round(base+edge);
    const h=6+Math.floor(field(x/13,0,seed)*8);
    pixel(g,x,a-4,2,b-a+h+15,'#94cfac35');
    pixel(g,x,a-1,2,b-a+h+5,'#123631b0');
    pixel(g,x,b,2,h,['#513e30','#362f28','#665038'][Math.floor(field(x/9,1,seed)*3)]);
    pixel(g,x,b,2,h*.5,'#82663f');
    if(r()<.36)pixel(g,x,b+h+3,r()*11+2,1,'#c7efe3a1');
    for(let y=a;y<=b;y+=2){
      const f=field(x/22,y/15,seed)*.63+field(x/7,y/5,seed)*.26+r()*.11;
      const margin=Math.min(y-a,b-y);
      const center=.5+(seed===2?.16*Math.sin(x/31):seed===3?.15*Math.cos(x/24):.06*Math.sin(x/12));
      const path=Math.abs((y-a)/Math.max(1,b-a)-center)+.22*f;
      const c=margin<3?'#395235':path<.35&&seed<10?
        ['#907446','#b1945e','#cdad74','#ddc38a','#ecd59b']:['#204636','#36593a','#527239','#779347','#a8b957'];
      pixel(g,x,y,2,2,typeof c==='string'?c:c[Math.min(4,Math.floor(f*5))]);
      if(r()<.12)pixel(g,x,y,2+r()*3,1,r()<.6?'#e3db9670':'#1d2d2860');
    }
    if(r()<.27){
      const y=r()<.5?a:b;
      for(let i=0;i<10;i++){
        const u=x+r()*10,v=y+r()*6;
        ellipse(g,'#26482e',u,v,3,2);
        pixel(g,u-2,v-2,4,2,r()<.6?'#709943':'#9abb59');
        if(r()<.06)pixel(g,u,v-3,2,2,'#ffe5ab');
      }
    }
    if(r()<.11)drawShorePlants(g,x,a+5,.45+r()*.55,x+seed);
  }
}

export function paintChannel(g,path,seed){
  const r=randomFrom(5300+seed);
  for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[c,d]=path[i],n=Math.hypot(c-a,d-b);
    for(let j=0;j<n;j+=3){
      const t=j/n,x=a+(c-a)*t,y=b+(d-b)*t;
      const m=Math.min(1,(i-1+t)*1.4,(path.length-i-t)*1.5);
      const w=(11+field(x/32,y/28,12)*14)*m;
      ellipse(g,'#1039420a',x,y,w,w*.85);
      if(r()<.38)pixel(g,x+r()*w-w*.5,y,3+r()*13,1,'#85dbc66e');
      if(r()<.14){
        const u=x+(d-b)/n*w*(r()<.5?-1:1),v=y-(c-a)/n*w;
        for(let k=0;k<6;k++){
          const xx=u+r()*15,yy=v+r()*8;
          ellipse(g,'#1c403f',xx,yy,4,2.8);
          ellipse(g,'#658572',xx,yy-1,3,1.6);
          pixel(g,xx-2,yy-2,3,1,'#afbb8d');
        }
      }
    }
  }
}
