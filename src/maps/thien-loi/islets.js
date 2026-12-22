import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {diamond,outline,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

const ink='#263154',rim='#c6c5f3',stone='#484e79',crest='#7e87bc';
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const cache=[];

// Both halves follow one broken rim so every facet has a matching cap.
function shard(g,rand,x,y,r,h){
  const count=r>30?24:7,front=[],back=[];
  for(let i=0;i<=count;i++){
    const f=i/count*2-1,u=x+f*r,v=y+rand()*r*.078;
    const b=r*Math.sqrt(1-f*f)*(.17+rand()*.12);
    front.push([u,v+b]);back.push([u,v-b]);
  }
  const tip=x+(rand()-.5)*r*.51;
  polygon(g,ink,[...front,[tip,y+h]]);
  for(let i=0;i<count;i++){
    const [u,v]=front[i],[a,b]=front[i+1];
    const depth=y+h*(1-Math.abs(u-x)/r*.67)*(.58+rand()*.54);
    const t=tip*.6+u*.4;
    polygon(g,i%3?stone:'#353e66',[[u,v],[u,depth*.44+v*.56],[t,depth],[a,b+2]]);
    polygon(g,i%3?'#3e456e':ink,[[u,v],[a,b],[a-(a-u)*.2,(depth+b)*.5],[t,depth]]);
    line(g,[[u,v],[u+(t-u)*.09,v+(depth-v)*.38]],i%3?crest:'#626496',.75);
    if(i%4===1)line(g,[[a,b],[a-1,b+r*.11],[a+1,b+r*.19]],'#a69cdd');
  }
  polygon(g,crest,[...front,...back.reverse()]);
  line(g,back,rim,1.6);line(g,front,'#93a3cf',1.6);
  for(let i=1;i<count;i++){
    const [u,v]=front[i];
    ellipse(g,i%4?'#425579':'#566d96',u,v-1,rand()*r*.09+.8,r*.055);
    if(i%3===1)ellipse(g,'#a9bde0',u-1,v-3,r*.039,r*.015);
  }
}

function pavilion(g,floors){
  g.fillStyle=ink;g.fillRect(-18,-3,36,4);
  for(let i=0;i<floors;i++){
    const y=-3-i*14,r=22-i*3;
    g.fillStyle=ink;g.fillRect(5-r,y-11,2*r-10,11);
    g.fillStyle='#e3ba92';
    for(let u=8-r;u<r-7;u+=4)g.fillRect(u,y-8,2,5);
    for(const side of [-1,1]){
      const edge=[[0,y-8],[r*.7*side,y-8],[r*side,y-15]];
      polygon(g,ink,[[0,y-20],[r*.65*side,y-12],...edge.reverse()]);
      line(g,edge,'#e5b384');
      line(g,[[0,y-20],[r*.65*side,y-12],[r*side,y-15]],rim);
    }
  }
  const pole=-floors*14-20;
  line(g,[[0,pole],[0,pole+14]],ink,1.5);
  diamond(g,0,pole,1.9,4,'#fff1ca');
}

function islet(i){
  const rand=randomFrom(7151+i*701);
  return smallSprite(184,109,125,g=>{
    const tower=i%4===0;
    wash(g,-5,-3,84,55,'#ba9ae359');
    shard(g,rand,0,-8,56+rand()*7,66+rand()*26);
    const side=i%2===0?1:-1;
    for(let j=0;j<5;j++){
      const s=j%2===0?side:-side;
      const x=s*(25+rand()*17),y=-9+rand()*5,r=8+rand()*7;
      const h=(10+rand()*30)*(tower?.55:1);
      polygon(g,stone,[[x-r,y],[x-4,y-h],[x+6,y-h*.82],[x+r,y]]);
      polygon(g,ink,[[x-r,y],[x-4,y-h],[x,y-h*.25],[x+r,y]]);
      line(g,[[x-r,y],[x-4,y-h],[x+6,y-h*.82]],rim);
      const treetop=y-h-8;
      line(g,[[x-3,y-h+3],[x-7,treetop+5],[x-4,treetop-4]],ink,1.5);
      for(let k=0;k<4;k++){
        const a=x-4+(k%2?1:-1)*(4-k),b=treetop+4-k*3;
        ellipse(g,ink,a,b,9-k,3);ellipse(g,'#6c819d',a,b-1,9-k,1.6);
      }
    }
    if(tower){
      g.save();g.translate(0,-7);pavilion(g,i%8===0?3:2);g.restore();
    }else{
      shard(g,rand,side*62,19+rand()*15,10+rand()*9,26+rand()*18);
    }
    for(let j=0;j<4;j++)shard(g,rand,(j%2?1:-1)*(41+rand()*33),39+rand()*34,2+rand()*4,7+rand()*9);
  },{density:2});
}

export function drawIsle(g,x,y,w,t){
  const i=Math.floor(x*13+y*7+w)&15;
  const draw=cache[i]??=islet(i);
  g.save();g.translate(x,y+Math.sin(t*.53+x)*5);g.scale(w/162,w/162);
  g.globalAlpha*=.84;
  draw(g,0,0);
  if(i%4===0&&graphics.light)wash(g,0,-22,24,21,'#ffcd8366');
  g.restore();
}
