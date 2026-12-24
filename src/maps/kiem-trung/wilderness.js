import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {outline,wash} from '../tong-mon/inlay-art.js';
import {field} from '../tong-mon/terrain-field.js';
import {surveyRoad} from '../snow-road-art.js';
import {paintAltar} from './altar.js';
import {paintSpring} from './spring.js';
import {cols,cell,landscape,altar,forge,tomb,spring,lock,pool,paths,kindAt,WATER} from './layout.js';

const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const lower=(p,h)=>p.map(([x,y])=>[x,y+h]);
const select=(a,rand)=>a[Math.floor(rand()*a.length)];
const heat=(x,y)=>Math.abs(x-forge[1])+1.15*Math.abs(y-forge[2]+34)<538+200*field(x/96,y/79,66);
const shale=['#55677b','#697685','#637586','#516171','#637082'];
const russet=['#6e565c','#806266','#786261','#705659'];
const quartz=['#56637c','#616d83','#566983','#505978'];
const fern=['#123d3b','#206055','#4d8c69','#8ab977'];
const dry=['#422733','#75372d','#984931','#bc763c'];
const iris=['#1c3147','#264965','#51779b','#86aab5'];

// Round the bends in the same plane as the stone courts. Two neighbouring
// courses share their end section so there are no seams at a turn.
function bend(route){
  const out=[route[0]];
  for(let i=1;i<route.length-1;i++){
    const [x,y]=route[i];
    const approach=([u,v])=>{
      const f=Math.min(.4,64/Math.hypot(u-x,v-y));
      return [(u-x)*f,(v-y)*f];
    };
    const [a,b]=approach(route[i-1]),[c,d]=approach(route[i+1]);
    for(let j=0;j<=8;j++){
      const f=(1-j/8)**2,h=(j/8)**2;
      out.push([x+a*f+c*h,y+b*f+d*h]);
    }
  }
  return [...out,route.at(-1)];
}

// The two paths on either side of the spring meet on open ground, unlike
// the other junctions that are hidden under a terrace.
const routes=paths.filter(p=>p[0][0]!==spring[1]).map(p=>p.at(-1)[0]===spring[1]?
  [...p,...paths.find(r=>r[0][0]===spring[1]).slice(1)]:p);
const roads=routes.map(p=>surveyRoad(bend(p),()=>34));
function paving(g,at,lo,hi,rand,tones){
  const p=(u,v)=>at(.025+.947*u,lo+(hi-lo)*(.018+.964*v));
  const chip=.06+rand()*.17;
  const rim=[p(0,chip),p(.12,0),p(.93,0),p(1,.08),p(1,.84),p(.88,1),p(chip,1),p(0,.94)];
  polygon(g,'#182335',lower(rim,2));
  polygon(g,select(tones,rand),rim);
  const [x,y]=p(.5,.5);
  for(let j=0;j<8;j++){
    const a=rim[j],b=rim[(j+1)%8];
    const lit=a[1]+b[1]-2*y+(a[0]+b[0]-2*x)*.45<0;
    if(lit&&j%2)polygon(g,'#e0ffff19',[a,b,[(a[0]+x)*.5,(a[1]+y)*.5]]);
    line(g,[a,b],lit?'#bedce192':'#2832448e',1);
  }
  if(rand()>.64){
    const fault=[p(0,.43),p(.32,.29),p(.44,.4),p(.6,.34)];
    line(g,lower(fault,1),'#95b7bd9c');
    line(g,fault,'#1b2738a8');
  }
  for(let i=0;i<4;i++)pixel(g,...p(.12+rand()*.77,.12+rand()*.77),rand()*2+1,1,i%2?'#1b273862':'#d0dbdf53');
}

function causeway(g,visible){
  for(const track of roads)for(let j=0;j<track.length-2;j+=2){
    const a=track[j],b=track[j+2],{x,y}=a;
    if(!visible(x,y,88,68))continue;
    const rand=randomFrom(7117+Math.floor(x)*239+Math.floor(y)*37);
    const exposed=field(x/125,y/95,291);
    const bank=Math.hypot((x-pool.x)/pool.rx,(y-pool.y)/pool.ry);
    const w=(31+exposed*13)*Math.max(.56,Math.min(1,(bank-1)*3.6));
    const at=(u,v)=>{
      const [ax,ay]=a.point(0,a.drift+w*v),[bx,by]=b.point(0,b.drift+w*v);
      return [ax+u*(bx-ax),ay+u*(by-ay)];
    };
    const tones=heat(x,y)?russet:x>tomb[1]-906&&y<tomb[2]+774?quartz:shale;
    const cuts=j%4?[-1,0,1]:[-1,-.45,.48,1];
    for(let k=1;k<cuts.length;k++){
      if(bank>1.72&&exposed<.32&&rand()<.31)continue;
      if(bank<1.4&&kindAt(...at(.5,(cuts[k-1]+cuts[k])*.5))===WATER)continue;
      paving(g,at,cuts[k-1],cuts[k],rand,tones);
    }
    for(const s of [-1,1]){
      if(exposed>.43){
        const edging=[at(0,s*1.03),at(1,s*1.03),at(.96,s*1.22),at(.05,s*1.22)];
        polygon(g,'#1e283c',lower(edging,2));
        polygon(g,'#435066',edging);
        line(g,edging.slice(0,2),'#b19066');
        line(g,edging.slice(2),'#798192');
      }
      if(rand()<.54){
        const [u,v]=at(rand(),s*1.2);
        for(let n=0;n<6;n++){
          const dx=u+rand()*16-8,dy=v+rand()*8-4;
          ellipse(g,'#172c35ae',dx,dy,3,2);
          ellipse(g,tones===russet?'#844836':n%2?'#386251':'#617e5e',dx,dy-1.2,2,1);
        }
      }
    }
  }
}

function herb(g,x,y,h,colors,rand,bloom){
  ellipse(g,'#10192b80',x,y+1,h*.86,h*.21);
  for(let k=-4;k<=4;k++){
    const length=h*(.46+rand()*.58),u=x+k*.8,v=y+rand()*3-2;
    const dx=length*k*.23,dy=length*(1-Math.abs(k)*.11);
    const tip=[u+dx,v-dy],mid=[u+dx*.39-1.6,v-dy*.71];
    polygon(g,colors[k%2?1:0],[[u-1,v],mid,tip,[mid[0]+3,mid[1]+2],[u+1,v]]);
    line(g,[mid,tip],colors[2+k%2],.82);
    if(bloom&&k%3===0){
      const [a,b]=tip;
      ellipse(g,colors===iris?'#a699de':colors===dry?'#df6b38':'#93dbe0',a,b,2,1.8);
      pixel(g,a-1,b-1,1,1,'#fff7c6');
    }
  }
}

function bluffs(g,x,y,w,h,rand,colors){
  const offset=rand()*w*.63-w*.31;
  const brow=.75+rand()*.31;
  const back=[[-1,.4],[-.71,.85],[rand()*.45-.57,1],[.29,brow],[.61+rand()*.22,brow*.77],[1,.34]];
  const top=back.map(([u,t])=>[x+u*w+offset,y-h*t]);
  const base=back.map(([u])=>[x+u*w,y+rand()*9-Math.abs(u)*9]);
  const shades=colors===dry?['#342234','#593649','#3d283b','#2c2038','#1d1528']:
    colors===iris?['#24344b','#3c526a','#2f3c55','#24283f','#121d30']:
    ['#233b4c','#3a5361','#2a4154','#1a3044','#101e33'];
  wash(g,x,y,w*1.5,h*.47,'#060d1ad6');
  for(let i=0;i<5;i++){
    const a=top[i],b=top[i+1],c=base[i+1],d=base[i];
    const edge=[a,b,c,d];
    polygon(g,shades[i],edge);
    line(g,[a,d],'#101c338a',2);
    const dip=.3+rand()*.4;
    if(i%2===1)line(g,[a,[(a[0]+d[0])*.5-2,(a[1]+d[1])*.5],d],'#9bc4c855',1.2);
    const middle=[a[0]*(1-dip)+d[0]*dip,a[1]*(1-dip)+d[1]*dip];
    polygon(g,'#0409173d',[middle,[b[0],middle[1]-8],c,d]);
    if(i===1||i===3){
      const split=[[a[0]+1,middle[1]-6],[middle[0]+4,middle[1]-3],[(b[0]+a[0])*.5,middle[1]-6],[b[0],middle[1]-9]];
      line(g,split,'#101829a8',1.4);
      line(g,lower(split,1.6),'#b2cede40',1.1);
    }
    for(let j=0;j<5;j++){
      const f=rand(),u=a[0]*(1-f)+b[0]*f,v=a[1]*(1-f)+b[1]*f;
      line(g,[[u,v],[u-offset*.18,v+rand()*.4*h],[u-offset*.6,v+rand()*.4*h+.45*h]],j%2?'#060a1a3b':'#b1e0ef20',rand()*2+.5);
    }
  }
  const crest=top.slice(1,5);
  const lip=[...crest,[x+w*.19+offset,y-h*(brow-.16)],[x-w*.42+offset,y-h*.76]];
  polygon(g,colors===dry?'#5e3944':'#465c6e',lip);
  line(g,crest,colors===dry?'#a56b57':'#8397a4',1.3);
  line(g,lip.slice(3),'#ced8ff60',1);
  for(let k=0;k<16;k++){
    const px=x+offset+rand()*w-w*.56,py=y-h*(.87+rand()*.07);
    pixel(g,px,py,1+rand()*4,1,k%2?'#08172c54':'#dcf6ff33');
  }
  if(colors!==dry&&rand()<.7){
    for(let k=0;k<20;k++){
      const u=x+offset+rand()*w-w*.58,v=y-h*.94+rand()*6;
      ellipse(g,colors[k%3],u,v,rand()*6+1,rand()*2+1);
      if(k%5===0){
        for(let f=0;f<3+rand()*11;f++)ellipse(g,colors[f%3],u+Math.sin(f),v+f*2,1.8,1.5);
      }
    }
  }
}

export function details(g,left,top,span){
  const visible=(x,y,w,h)=>x+w>=left&&x-w<=left+span&&y+h>=top&&y-h<=top+span;
  const {margin,road,shore}=landscape();
  for(let j=Math.floor((top-128)/32);j<=(top+span+180)/32;j++){
    for(let i=Math.floor((left-148)/42);i<=(left+span+148)/42;i++){
      const rand=randomFrom(i*39719+j*67337);
      const x=i*42+Math.floor(rand()*41),y=j*32+Math.floor(rand()*31);
      const k=Math.round(y/cell)*cols+Math.round(x/cell);
      const colors=heat(x,y)?dry:y<lock[2]+204||x>tomb[1]-756&&y<tomb[2]+894?iris:fern;
      if(margin[k]<0){
        if(!visible(x,y,134,166)||margin[k]<-156||rand()<.46)continue;
        const front=margin[k+cols*5]>0;
        g.save();
        g.globalAlpha=Math.max(.35,Math.min(1,1.45+margin[k]/105));
        bluffs(g,x,y,26+rand()*35,front?78+rand()*64:24+rand()*49,rand,colors);
        for(let l=0;l<2;l++)bluffs(g,x+(l?1:-1)*(18+rand()*16),y+6,10+rand()*13,12+rand()*18,rand,colors);
        g.restore();
      }else if(visible(x,y,71,53)&&road[k]>43&&shore[k]<-10){
        const patch=field(x/110,y/65,85);
        if(patch<.37)continue;
        if(colors===dry&&rand()<.23){
          wash(g,x,y,44,20,'#d7362042');
          line(g,[[x-14,y+3],[x-2,y-2],[x+5,y+1],[x+15,y-4]],'#f9823075',1);
        }
        for(let n=0;n<patch*3;n++){
          herb(g,x+rand()*33-16,y+rand()*16-8,5+rand()*9,colors,rand,patch>.73&&rand()<.17);
        }
      }
    }
  }
  causeway(g,visible);
  if(visible(altar.x,altar.y,565,360))paintAltar(g);
  if(visible(pool.x,pool.y-65,380,275))paintSpring(g);
}
