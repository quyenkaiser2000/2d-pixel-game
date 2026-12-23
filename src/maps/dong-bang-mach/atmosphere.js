import {canvas,clamp,ellipse,pixel,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {wash,TAU} from '../tong-mon/inlay-art.js';
import {gardenBridges,gardenStream,projectY,road,bankField,iceStageAt} from './layout.js';

const points=road.map(([x,y])=>[x,projectY(x,y)]);
const shafts=[
  [2440,9120,487,-.44,'#afe4ff'],[934,8790,377,-.51,'#d7f3ff'],[1160,7780,361,-.41,'#dbffe7'],
  [3680,6534,412,.33,'#d8baff'],[1413,4114,405,-.2,'#c0c8ff'],
  [2290,2714,444,-.33,'#9ae8ff'],[3170,1344,713,-.45,'#a6efff']
];
function light(g,{bounds:b,time:t,boss}){
  for(const [cx,cy,w,slant,color] of shafts){
    const y=projectY(cx,cy);
    if(y+210<b.top||y-820>b.bottom||cx+w+220<b.left||cx-w-220>b.right)continue;
    g.save();
    g.globalCompositeOperation='screen';
    g.translate(cx,y);g.transform(1,0,slant,1,0,0);
    const quiet=cy<2200&&boss?.phase==='windup';
    const haze=g.createLinearGradient(0,-870,0,98);
    haze.addColorStop(0,color+'00');haze.addColorStop(.45,color+'57');
    haze.addColorStop(.85,color+'24');haze.addColorStop(1,color+'00');
    const seed=randomFrom(cx);
    for(let i=0;i<16;i++){
      const x=(seed()-.5)*w*1.43+Math.sin(t*.17+i)*21;
      const radius=12+seed()**2*65;
      g.globalAlpha=(.08+.18*seed())*(quiet?.21:1)*(.88+.12*Math.cos(t*.34+i));
      g.fillStyle=haze;
      g.beginPath();g.moveTo(x*.7-radius*.5,-870);
      g.lineTo(x*.7+radius*.5,-870);g.lineTo(x+radius,98);
      g.lineTo(x-radius,98);g.fill();
    }
    g.restore();
  }
}
const stream=gardenStream.filter(([x,y])=>bankField(x,y)>0).map(([x,y])=>[x,projectY(x,y)]);
const span=(x,n)=>x-n*Math.floor(x/n);
function drift(g,env){
  const {time:t,bounds:b}=env;
  if(b.top>stream.at(-1)[1]+20||b.left>1670||b.bottom<stream[0][1]-20||b.right<1050)return;
  for(let i=0;i<115;i++){
    const u=span(t*(1.71+.63*Math.sin(i*17))+i*1.238,stream.length-1);
    const j=Math.floor(u),a=stream[j],c=stream[j+1];
    const x=a[0]+(u-j)*(c[0]-a[0])+39*Math.cos(i*2.7+t*.31);
    const y=a[1]+(u-j)*(c[1]-a[1]);
    if(gardenBridges.some(p=>Math.abs(projectY(p.x,p.y)-y)<p.h*.55+12))continue;
    g.globalAlpha=.14+.26*Math.sin(1.5*t+i)**2;
    pixel(g,x,y,3+6*Math.cos(i)**2,1.5,i%3?'#b6ffff':'#409899');
    if(i%9===0){
      const f=span(i*.879+t*.5,1);
      g.globalAlpha=.35*(1-f);
      g.strokeStyle='#c3f9fc';g.lineWidth=1.3;g.beginPath();
      g.ellipse(x,y,2+f*11,1+f*5,0,0,TAU);g.stroke();
    }
  }
  g.globalAlpha=1;
}
function mist(){
  const art=canvas(384,128),g=art.getContext('2d'),rng=randomFrom(924);
  for(let i=0;i<65;i++){
    const x=53+rng()*278,y=54+rng()*33;
    wash(g,x,y,25+rng()*48,10+rng()*26,'#9dd7f732');
  }
  return art;
}

export function createCaveAtmosphere(){
  const cloud=mist(),rng=randomFrom(741);
  const dust=Array.from({length:300},()=>[rng(),rng(),rng(),rng()*TAU]);
  function ground(g,env){
    const {time:t,bounds:b,hero,progress}=env;
    if(graphics.water)drift(g,env);
    const stage=iceStageAt(hero.x,hero.y);
    const hue=stage===2?'#81ffce':stage===3||stage===4?'#cfacff':'#91edff';
    // A staggered trickle of light in the stone, interrupted by both seals.
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i],prev=points[i-1];
      if(x<b.left-60||x>b.right+60||y<b.top-60||y>b.bottom+60||Math.abs(prev[1]-y)>200)continue;
      const stageAtStone=iceStageAt(x,road[i][1]);
      if(!progress.crystal&&stageAtStone>3||progress.bats<3&&stageAtStone>4)continue;
      const head=t*4.4;
      const a=span(Math.floor(head)-i,17);
      if(a>=4)continue;
      const u=span(head,1),fade=Math.min(1,(a+u)*2)*(1-(a+u)/4);
      const dx=prev[0]+(x-prev[0])*u,dy=prev[1]+(y-prev[1])*u;
      g.globalAlpha=fade*.66;
      wash(g,dx,dy,28,13,hue+'b0');
      ellipse(g,hue,dx,dy,2.6,1.5);
      g.globalAlpha=1;
    }
    if(stage===2&&graphics.mist){
      for(let i=0;i<8;i++){
        const [x,y]=stream[i*4];
        g.globalAlpha=.3;g.drawImage(cloud,x-133+30*Math.sin(t*.29+i*21),y-67,266,90);
      }
      g.globalAlpha=1;
    }
  }
  function air(g,env){
    const {time:t,bounds:b,hero,boss,reduced}=env,stage=iceStageAt(hero.x,hero.y);
    const w=b.right-b.left,h=b.bottom-b.top;
    const quiet=stage===7&&(boss?.phase==='windup'||boss?.hp===0);
    const storm=stage===7&&boss?.enraged&&!quiet;
    const garden=stage===2,mine=stage===3||stage===4;
    const max=quiet?26:storm?300:mine?64:stage===6?205:127;
    const count=Math.min(300,Math.ceil(max*clamp(w*h/720000,.65,1.6)))*(reduced?.22:1)*graphics.particles/100;
    if(graphics.light&&graphics.rays)light(g,env);
    g.save();g.imageSmoothingEnabled=true;
    // Clouds scroll in projected space, with a slower parallax for deep layers.
    for(let i=0;graphics.mist&&i<(quiet?2:9);i++){
      const q=i%3,x=span(i*571+t*(5+q*4)-b.left*.91,w+710)+b.left-355;
      const y=span(i*347-b.top*.93+25*Math.sin(t*.22+i),h+180)+b.top-90;
      g.globalAlpha=(quiet?.04:mine?.095:.145)+q*.018;
      g.drawImage(cloud,x-340,y-93,680,183);
    }
    g.imageSmoothingEnabled=false;
    for(let i=0;i<count;i++){
      const [u,v,depth,phase]=dust[i],s=1+depth*1.85;
      const wind=storm?121:stage===6?57:stage===1?23:13;
      const x=b.left-10+span(u*1301-b.left*(.96+depth*.06)+t*wind*(.46+depth)+Math.cos(t*.61+phase)*16,w+20);
      const y=b.top-10+span(v*1171-b.top*(.98+depth*.05)+t*(garden||mine?-9-depth*12:14+depth*38),h+20);
      const color=garden?'#f2ffa1':mine?'#dfc8ff':'#dbfcff';
      g.globalAlpha=(.24+.52*Math.sin(phase+t*.78)**2)*(quiet?.56:1);
      pixel(g,x,y,s,s,color);
      if(stage===1&&depth>.74){
        const glint=.5+.5*Math.sin(phase+1.4*t);
        pixel(g,x-1.8,y+1,3.5+glint,1,color);
        pixel(g,x+.6,y-1,1,2+glint*2,color);
      }
      if(i%9===0){
        if(graphics.light)wash(g,x,y,7*s,7*s,color+'60');
        pixel(g,x-s,y,3*s,1.2,color);pixel(g,x,y-1.5*s,1.2,4*s,color);
      }
    }
    g.restore();
  }
  return {ground,air};
}
