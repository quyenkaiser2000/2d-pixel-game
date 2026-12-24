import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {gameFont} from '../../engine/game-font.js';
import {graphics} from '../../engine/graphics.js';
import {arc,beveled,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {jewel} from '../tong-mon/seal-stone-art.js';
import {carve,gold,ink,jade,line,pearl,sample,shape,star,tint} from './halls-stone.js';
import {iceCrystal,projectY} from './layout.js';
import {crystalPads,padRadiusX,padRadiusY} from './crystal-pads.js';
import {shine} from './crystal-spire.js';

const violet='#e9baff',ice='#d4ffff',night='#151a38';
const cx=iceCrystal.x,cy=projectY(cx,iceCrystal.y);
const pitch=.565;
const point=(r,a)=>[r*Math.cos(a),r*pitch*Math.sin(a)];
const ring=(g,r,c,w=1)=>arc(g,0,0,r,r*pitch,0,TAU,c,w);

// A shallow, walkable apron around the solid foot. Each voussoir has its
// own bevel and shade. The brass channels meet the foot under the plinth.
export const crystalApron=carve(562,159,183,g=>{
  const rng=randomFrom(5679);
  wash(g,0,18,278,161,'#070b22dc');
  ellipse(g,'#11162cef',0,6,239,135);
  ellipse(g,'#22324b',0,0,238,135);
  const slabs=['#485778','#525f7b','#53607e','#475977','#42506f'];
  for(let i=0;i<32;i++){
    const a=i*TAU/32,b=(i+1)*TAU/32;
    const outer=sample(5,t=>point(238,a+(b-a)*t));
    if(i<16)shape(g,outer.concat(outer.map(([x,y])=>[x,y+5]).reverse()),'#2c344e',.9);
    const inner=sample(5,t=>point(204,a+(b-a)*t));
    shape(g,[...outer,...inner.reverse()],slabs[Math.floor(rng()*slabs.length)],1.4);
    line(g,outer,'#a2bed5',1.4);
    line(g,[point(233,a+.005),point(210,a+.005)],'#b3dffb8a',1.3);
    for(let k=0;k<30;k++){
      const [x,y]=point(205+rng()*31,a+rng()*(b-a));
      g.fillStyle=k%3?'#1d284f35':'#b2c8dc3d';
      g.fillRect(x,y,1+rng()*3,rng()+.5);
    }
  }
  for(const [r,c,w] of [[237,ink,1],[233,gold,1.2],[210,ink,4],[210,gold,1.6],[205,ink,3]])ring(g,r,c,w);
  ellipse(g,tint(g,0,-117,0,109,'#162444','#2d4263','#393155','#213455'),0,0,203,115);
  for(let i=0;i<16;i++){
    const a=TAU*i/16;
    const p=(r,d=0)=>point(r,a+d);
    line(g,[p(96),p(205)],'#0f1d36',1.7);
    line(g,[p(100,.007),p(205,.007)],'#9cc6cb78',1);
    for(const sign of [-1,1]){
      const draft=[p(220,sign*.04),p(214,sign*.068),p(214,sign*.114),p(222,sign*.15),p(227,sign*.125),p(224,sign*.101),p(220,sign*.112)];
      line(g,draft,ink,2.7);line(g,draft,'#a99b87',1.12);
    }
    diamond(g,...p(222),i%4?5.6:10,i%4?3.7:6,ink);
    diamond(g,...p(222),i%4?3.9:7,i%4?2.1:4,i%4?gold:pearl);
    const sprig=[p(98,.196),p(146,.057),p(183,.196),p(146,.335)];
    shape(g,sprig,'#354869',1.26);outline(g,sprig,'#ba9d76',.9);
    polygon(g,'#645d827c',[sprig[0],sprig[1],sprig[2]]);
    for(const s of [-1,1]){
      const vein=[p(114,.196),p(140,.196+s*.087),p(168,.196+s*.032)];
      line(g,vein,'#a7bec788',.95);
      line(g,[p(134,.196+s*.041),p(144,.196+s*.049),p(151,.196+s*.035)],'#ecd89699',.8);
    }
    line(g,[p(124,.196),p(152,.196),p(157,.162),p(164,.196),p(157,.23),p(152,.196)],'#acb9d5',1.1);
  }
  for(const [r,c,w] of [[196,'#6d6183',4],[192,gold,1],[187,'#8183a7',1],[107,ink,4],[105,gold,1.3],[98,'#b7c5e2',1.1],[90,ink,3]])ring(g,r,c,w);
  for(let i=0;i<64;i++){
    const a=i*TAU/64;
    line(g,[point(183,a),point(i%4?187:190,a)],i%4?'#baafac':pearl,1.4);
    if(i%8===0)jewel(g,...point(101,a),5,3.6,violet);
  }
  for(let i=0;i<1500;i++){
    const a=rng()*TAU,r=86+117*rng(),[x,y]=point(r,a);
    g.fillStyle=i%4?'#07152d28':'#accfcc2a';g.fillRect(x,y,1+rng()*3,.55+rng());
  }
  wash(g,0,0,120,65,'#0e0c25cf');
},1.5);

function socket(lit){
  return carve(125,42,45,g=>{
    const hue=lit?jade:violet;
    wash(g,0,4,62,40,'#020b26e3');
    ellipse(g,ink,0,4,51,29);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/12;
      arc(g,0,3,49,28,a,a+.248,i%2?'#547499':'#354367',3);
    }
    ellipse(g,night,0,0,51,29);
    ring(g,50,'#a2abcb',1.85);ring(g,47,gold,1.4);
    ellipse(g,lit?'#136b80':'#462e69',0,0,padRadiusX,padRadiusY);
    arc(g,0,0,padRadiusX,padRadiusY,0,TAU,hue,2.3);
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      const p=[point(8,a),point(26,a-.29),point(38,a),point(26,a+.29)];
      polygon(g,lit?'#25889b':'#73538e',p);
      outline(g,p,hue,1.2);
      diamond(g,...point(46,a),3.4,2.1,pearl);
    }
    g.save();g.scale(1,pitch);star(g,0,0,20,ice);g.restore();
    jewel(g,0,0,6,4,hue);
  });
}
const vacant=socket(false),filled=socket(true);
const arrangements=[1,2,3].map(n=>crystalPads(n).map(p=>{
  const x=p.x-cx,y=projectY(p.x,p.y)-cy;
  const a=Math.atan2(y/pitch,x),r=Math.hypot(x,y/pitch);
  const along=u=>point((1-u)*r+u*54,a);
  const groove=carve(420,64,150,g=>{
    const run=[along(0),along(1)];
    line(g,run,ink,16);line(g,run,gold,12);line(g,run,'#191c42',9);
    for(let i=1;i<5;i++)diamond(g,...along(i/5),3.4,2.2,'#998cbd');
  });
  return {x,y,along,groove};
}));

function drawSocket(g,p,t,held,charge,reduced){
  const {x,y,along}=p;
  p.groove(g,0,0);
  const strength=held ? .8 : .4+.17*Math.sin(t*2.9);
  if(held){
    line(g,[along(0),along(charge?1:.34)],jade,3);
    if(charge)for(let i=0;i<4;i++){
      const u=(t*1.37+i/4)%1;
      const [a,b]=along(u);
      shine(g,a,b,28,14,1,.88);
      diamond(g,a,b,4,2,ice);
    }
  }
  (held?filled:vacant)(g,x,y);
  shine(g,x,y,76,44,held?1:0,strength);
  for(const s of [-1,1]){
    const a=s*Math.PI*.5+(reduced?0:t*.84);
    arc(g,x,y,54,31,a-.96,a+.96,held?jade:pearl,1.8);
    diamond(g,x+54*Math.cos(a),y+31*Math.sin(a),3.5,2.5,ice);
  }
  if(!held){
    const tip=y-19+3*Math.sin(t*2.9);
    const arrow=[[x-7,tip-5],[x,tip],[x+7,tip-5]];
    line(g,arrow,ink,5);line(g,arrow,pearl,2.6);
  }else{
    if(graphics.light){
      const halo=tint(g,0,y,0,y-50,'#78fcff8b','#acffff00');
      polygon(g,halo,[[x-37,y],[x+37,y],[x+29,y-50],[x-29,y-50]]);
    }
    if(!reduced)for(let i=0;i<12*graphics.particles/100;i++){
      const u=(t*.66+i*.618)%1,a=i*2.24+t*.61;
      const k=1.7*Math.sin(Math.PI*u);
      diamond(g,x+34*Math.sin(a),y+15*Math.cos(a)-u*64,k,k*2,ice);
    }
  }
}

// The current rises out of each socket, bends around the actor's silhouette
// and enters the gem. Draw it under characters, above the stone floor.
function transmit(g,p,t,q){
  const side=Math.sign(p.x)||1;
  const bow=p.x===0?105:62;
  const at=(f,k)=>{
    const wave=Math.sin(Math.PI*f),a=t*3.3-f*9+k*Math.PI;
    return [p.x*(1-f)+wave*(side*bow+Math.cos(a)*14),
      p.y-(p.y+139+q*7)*f-wave*(43+15*Math.sin(a))];
  };
  for(let i=0;i<2;i++){
    const path=sample(39,f=>at(f,i));
    line(g,path,i?'#b8afff47':'#79fdff40',7);
    line(g,path,i?'#e2cbffc0':'#b5ffffdd',i?1:1.65);
    for(let j=0;j<5;j++){
      const u=(t*.97+j*.2+i*.1)%1,[x,y]=at(u,i);
      shine(g,x,y,18,18,1,.7);
      diamond(g,x,y,1.8,3.4,ice);
    }
  }
}

export function ritualLabel(ritual){
  const {required=1,mask=0,charge=0,durationMs}=ritual??{};
  let held=0;
  for(let i=0;i<required;i++)if(mask&(1<<i))held++;
  // A running room can predate the client bundle. Only quote a duration
  // when that room has advertised the value used by its own timer.
  const seconds=Number.isFinite(durationMs)&&durationMs>0?durationMs/1000:0;
  if(charge>0){
    const remaining=Math.ceil(seconds*(1000-Math.round(charge*1000))/1000);
    return 'Truyền linh lực · '+Math.floor(charge*100)+'%'+(seconds?' · '+remaining+'s':'');
  }
  if(required===1)return seconds?'Đứng trên bệ '+seconds+' giây':'Đứng trên bệ truyền lực';
  return 'Mỗi người một bệ · '+held+'/'+required+(seconds?' · '+seconds+'s':'');
}

function plaque(g,label,q,open){
  const panel=beveled(0,0,96,14,6);
  shape(g,panel,'#0d182eea',2);
  outline(g,panel,open?jade:gold,1.08);
  for(const s of [-1,1])jewel(g,s*93,0,3.5,5,open?jade:violet);
  g.font=gameFont(11.8);g.textAlign='center';g.textBaseline='middle';
  g.fillStyle=open?ice:pearl;g.fillText(label,0,q?-1:0,166);
  if(q){
    line(g,[[-80,9],[80,9]],'#53537b',2.5);
    line(g,[[-80,9],[-80+160*q,9]],jade,2.5);
  }
}

export function createCrystalCourt(){
  let last;
  return (g,env)=>{
    const {progress,reduced,time,hero,bounds:b}=env;
    const open=!!progress?.crystal;
    if(!open)last=progress?.ritual;
    if(cx+299<b.left||cx-299>b.right||cy-250>b.bottom||cy+229<b.top)return;
    g.save();g.translate(cx,cy);g.lineJoin='round';g.lineCap='round';
    crystalApron(g,0,0);
    const age=open?env.mineOpening:0;
    const q=open?1:last?.charge??0;
    if(q>0){
      g.save();
      g.globalAlpha*=open ? .46 : Math.min(1,.3+q);
      arc(g,0,0,196,196*pitch,-TAU/4,TAU*(q-.25),jade,2.2);
      for(let i=0;i<16*q;i++){
        const [x,y]=point(222,i*TAU/16-TAU/4);
        shine(g,x,y,30,17,1,.57+.28*Math.cos(time*3-i*.7));
        diamond(g,x,y,4,2.2,ice);
      }
      g.restore();
    }
    if(age<1.3&&last){
      g.save();g.globalAlpha*=1-age/1.3;
      const pads=arrangements[last.required-1]??[];
      for(const [i,p] of pads.entries()){
        drawSocket(g,p,time,!!(last.mask&(1<<i)),q,reduced);
        if(q>0)transmit(g,p,time,q);
      }
      g.restore();
    }
    if(age<3.2&&last&&hero&&Math.hypot(hero.x-cx,hero.y-iceCrystal.y)<355){
      const y=last.required===2?161:188;
      if(Math.abs(hero.x-cx)>115||hero.y-iceCrystal.y<y-17||hero.y-iceCrystal.y>y+98){
        g.save();g.translate(0,y);
        plaque(g,open?'Đã mở kết giới phía bắc':ritualLabel(last),q,open);
        g.restore();
      }
    }
    g.restore();
  };
}
