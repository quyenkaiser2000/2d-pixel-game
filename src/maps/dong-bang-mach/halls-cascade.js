import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {wash} from '../tong-mon/inlay-art.js';
import {bankField,gardenStream,projectY,springs} from './layout.js';
import {carve,line,shape,tint} from './halls-stone.js';

// Resolve each strand against the same signed shore field as the ground.
// A lower terrace may return into view directly beneath the spillway.
function profile(x,y,h) {
  while(bankField(x,y)>0)y++;
  const lip=projectY(x,y)-2;
  let end=y+12;
  while(end<y+h && bankField(x,end)<0)end+=4;
  return {lip,clearance:Math.min(h,projectY(x,end)-lip-9)};
}

function ledge(g,random,x,y,w){
  const h=w*(.54+random()*.6),k=w*(.34+random()*.31);
  const lip=[[x-w,y-h*.35],[x-w*.44,y-h],[x+k,y-h*.79],[x+w,y-h*.42]];
  const base=[[x+w*.9,y],[x+w*.45,y+h*.23],[x-w*.65,y+h*.27],[x-w,y]];
  shape(g,[...lip,...base],tint(g,x-w,0,x+w,0,'#52769c','#315272','#1c394e'),.75);
  polygon(g,'#9ac0cc',[...lip,[x+w*.6,y-h*.27],[x-w*.58,y-h*.18]]);
  polygon(g,'#1e304599',[lip[3],base[0],base[1],[x+w*.6,y-h*.27]]);
  line(g,lip.slice(0,3),'#d9f5f8b5',2.2);
  line(g,[lip[2],[x+k*.8,y-h*.23],base[1]],'#21394b99');
  line(g,[lip[0],[x-w*.77,y-h*.15]],'#b5edffc7',1.3);
}

const spindrift=carve(192,90,90,g=>{
  const random=randomFrom(152);
  for(let i=0;i<14;i++)wash(g,(random()-.5)*90,(random()-.5)*63,44,35,'#c9efff45');
},1);

// Keep the top of the spring level. It fans towards a slanting spill lip,
// then drops straight down, accelerating and separating as it falls.
export function cascade(cx,cy,r,h,bend=0,outlet=false,local=false) {
  const random=randomFrom(cx);
  const y=local?cy:projectY(cx,cy);
  const sheets=Array.from({length:2*r+1},(_,i)=>{
    const u=i/r-1,x=r*u+bend;
    const {lip,clearance}=local?{lip:y+7+Math.sin(x*.14)*3,clearance:h}:profile(cx+x,cy,h);
    const top=lip-y,edge=Math.abs(u);
    const startX=outlet?x:35*u,startY=outlet?-24:2-8*edge**2;
    const reach=clearance*(.88+Math.sin(i*.091)*.027+Math.cos(i*.27)*.032+random()*.056);
    const drift=6*Math.sin(i*.04)+x*.09+random()*3+4*Math.sin(i*.22);
    const path=f=>[x+drift*Math.sqrt(f),top+reach*f];
    return {x,edge,top,reach,startX,startY,path,tip:random()*43+17,phase:random(),speed:.5+random()*.2};
  });
  const maxTop=Math.max(...sheets.map(s=>s.top));
  const panel=carve(2*r+182,97,h+maxTop+55,g=>{
    const spring=tint(g,0,-10,0,80,'#113450','#226181','#479fc2','#69cde3');
    if(!outlet) {
      ellipse(g,'#0b182f99',0,4,54,21);
      for(let i=0;i<15;i++){
        const u=i/7-1;
        ledge(g,random,u*47,-13+17*u*u+random()*8,8+random()*12);
      }
      ellipse(g,'#102f4a',0,-3,40,12);
      ellipse(g,'#204b64',0,-1,37,11);
      ellipse(g,'#2f8fb5',0,0,32,8);
    }
    for(const {x,top,tip,edge,startX,startY,phase} of sheets) {
      const shade=outlet?tint(g,x,startY,x,top,'#4db3c600','#58c1d998','#89e2f4'):spring;
      line(g,[[startX,startY],[x,top]],shade,2.5);
      line(g,[[x,top-6],[x,top+3]],'#aff6ff4d',2);
      if(phase>.54){
        const f=random()*.77+.1;
        ellipse(g,'#e7ffff80',startX*(1-f)+x*f,startY*(1-f)+top*f,1+phase*2,.68);
      }
      if(edge>.74)polygon(g,'#98d1ebe8',[[x-4,top],[x,top+tip],[x+4,top]]);
    }
    if(!outlet)for(const side of [-1,1])for(let i=0;i<9;i++){
      const u=i/8,{x,top}=sheets[side===1?2*r:0];
      ledge(g,random,side*41*(1-u)+(x+side*4)*u,4+(top-4)*u,4+random()*9);
    }
    if(!outlet){
      // Water emerges from between two uneven shelves of blue schist.
      for(const side of [-1,1]){
        ledge(g,random,side*30,-1,15);
        ledge(g,random,side*40,7,12);
        ledge(g,random,side*26,8,7);
      }
      wash(g,0,6,34,11,'#44d2ff89');
    }
    for(const {x,edge,top,reach,phase,path} of sheets){
      const end=top+reach;
      const shade=tint(g,x,top,x,end,'#acf1ff','#4eacdae8','#5d99bb8f','#80ccf55f','#85c7e600');
      const intensity=.69+Math.cos(x*.25)*.15+Math.cos(x*.63)*.1+phase*.13;
      g.globalAlpha=Math.min(1,intensity)*(1-.68*edge**6);
      line(g,[path(0),path(.04),path(.22),path(.56),path(1)],shade,2.8);
      line(g,[path(0),path(phase*.15)],'#e8fbff6f',1.5);
    }
    g.globalAlpha=1;
    for(const {x,top,phase} of sheets){
      const foam=top+phase*9-4+Math.sin(x*.22)*2;
      ellipse(g,'#c8ffff88',x,foam,phase*4,phase*2);
      if(phase>.55){
        line(g,[[x,foam-1],[x+1.5,foam+phase*18],[x+.7,foam+phase**4*43]],'#d4ffff72');
        ellipse(g,'#f8ffff',x,foam+phase*6,1.8,1);
      }
    }
    const mid=sheets[r].top;
    wash(g,bend,mid,r+17,51,'#c2ffff89');
    wash(g,bend,mid+h*.74,r*1.86,Math.min(h*.25,116),'#b0e6ff59');
  },1);
  return (g,{time,bounds,reduced})=>{
    const {left,top,right,bottom}=bounds;
    if(cx+r+162<left||cx-r-162>right||y+h+maxTop+90<top||y-99>bottom)return;
    g.save();g.translate(cx,y);panel(g,0,0);
    if(!reduced){
      for(let i=0;i<sheets.length;i+=2) {
        const s=sheets[i],u=(s.phase+time*s.speed)%1;
        const f=u*(.19+.81*u),v=Math.max(0,u-.053),p=v*(.19+.81*v);
        g.globalAlpha=(1-f)*(.32+s.phase*.5);
        line(g,[s.path(p),s.path(f)],'#e5ffff',1.4);
        if(i%10===0){
          const q=(s.phase+time*.32)%1;
          g.globalAlpha=Math.sin(q*Math.PI)*.42;
          spindrift(g,s.x+q*41,s.top+s.reach*(.83-.25*q));
        }
        if(i%4===0){
          g.globalAlpha=.52*Math.sin(Math.PI*u);
          ellipse(g,'#e0fcff',s.x,s.top-12*Math.sin(Math.PI*u),1.2,1.5);
          ellipse(g,'#a8f4ff',s.startX+(s.x-s.startX)*u,s.startY+(s.top-s.startY)*u,2.7,.9);
        }
      }
    }
    g.restore();
  };
}

export function createCascades(){
  const [a,b]=springs;
  const west=cascade(a.x,a.y,56,370,24),east=cascade(b.x,b.y,66,506);
  const lip=gardenStream.findIndex(([x,y])=>bankField(x,y)<0);
  const [cx,cy]=gardenStream[lip<0?gardenStream.length-1:lip-1];
  const garden=cascade(cx,cy-12,54,217,0,true);
  return (g,env)=>{west(g,env);east(g,env);garden(g,env);};
}
