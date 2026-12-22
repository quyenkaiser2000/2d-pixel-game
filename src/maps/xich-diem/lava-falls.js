import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {fieldNode} from '../tong-mon/terrain-field.js';
import {arc,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {falls,LAVA} from './layout.js';

const {sin,cos,PI,abs}=Math;
function ledge(g,x,y,r,rng){
  const h=(.19+rng()*.25)*r,u=r*(rng()*.85-.5);
  polygon(g,'#2c1421',[[x-r,y],[x-r*.48,y-h],[x+r*.52,y-h],[x+r,y],[x+r*.55,y+h*2],[x-r*.74,y+h*1.5]]);
  polygon(g,'#36202a',[[x-r,y],[x-r*.47,y-h],[x+r*.46,y-h],[x+u,y+h]]);
  polygon(g,'#763528',[[x+u,y+h],[x+r*.46,y-h],[x+r,y],[x+r*.53,y+h*1.5]]);
  outline(g,[[x-r*.7,y-h*.55],[x-r*.45,y-h],[x+r*.45,y-h]],rng()<.24?'#eb7536':'#ae5340',1,false);
}

// These are volcanic vents. The back wall rises in stepped columns above the
// cleft. A narrow lip fans out into a plunge pool at the projected impact row.
function basalt(g,x,y,r,h,side,rng){
  const top=y-h,u=x+side*(rng()-.18)*r*.45;
  const rim=[[u-r,top],[u-r*.48,top+r*.39],[u+r*.53,top+r*.34],[u+r,top-r*.08]];
  const foot=[[x-r,y],[x-r*.59,y+r*.34],[x+r*.55,y+r*.48],[x+r,y]];
  const stained=side>0?['#692b29','#41212a','#241722']:['#211524','#3e222b','#722f2a'];
  for(let i=0;i<3;i++){
    const [a,b]=rim[i],[c,d]=rim[i+1],[e,f]=foot[i],[p,q]=foot[i+1];
    polygon(g,stained[i],[[a-1,b],[c+1,d],[p+1,q],[e-1,f]]);
    for(let j=0;j<30;j++){
      const k=rng(),v=rng()*.91;
      const tx=a+(c-a)*k,ty=b+(d-b)*k;
      const dx=e+(p-e)*k-tx,dy=f+(q-f)*k-ty;
      const l=j%4?.016:.073;
      outline(g,[[tx+v*dx,ty+v*dy],[tx+(v+l)*dx,ty+(v+l)*dy]],rng()>.38?'#160e1b58':'#f8945434',rng()*1.4+.55,false);
    }
    outline(g,[[a,b],[e,f]],i===1?'#1e111dc9':'#ff8a3036',1,false);
    if(i===1){
      const k=.14+rng()*.62,v=b+h*k,crack=[[a+(e-a)*k,v],[u+(x-u)*k,v+4],[p,v-3]];
      outline(g,crack,'#b970454c',2,false);
      outline(g,crack,'#1f1420',1,false);
      const f=k+.11;
      outline(g,[crack[1],[x+(u-x)*(1-f)-2,v+7],[u+(x-u)*f,b+h*f]],'#211421',1,false);
    }
  }
  polygon(g,'#4d3035',[...rim,[u+r*.49,top-r*.39],[u-r*.46,top-r*.4]]);
  for(let i=0;i<17;i++){
    g.fillStyle=rng()<.44?'#24142484':'#ee8b503f';
    g.fillRect(u+(rng()-.5)*1.27*r,top+(rng()-.5)*r*.54,rng()*4+.7,.92);
  }
  outline(g,rim,'#865047',1.1,false);
  // Small broken facets keep a shared ledge from reading as one long bevel.
  for(let i=0;i<3;i++){
    const [a,b]=rim[i],[c,d]=rim[i+1];
    const u=(a+c)*.5,v=(b+d)*.5;
    polygon(g,i===1?'#351c25':'#5f3736',[[a,b],[u,v+2],[u+2,v+1],[c,d],[u,v-1]]);
  }
  const start=side===1?0:3;
  outline(g,[rim[start],rim[start+side],foot[start+side]],'#ff732735',2,false);
}

function vent(g,x,h,w){
  const rng=randomFrom(x+56897);
  // The cliff broadens at the toe. Stagger the fracture heights and rims
  // to make each source part of a broken escarpment around its reservoir.
  const bank=randomFrom(3714+x);
  for(const s of [-1,1]){
    for(let i=0;i<7;i++){
      const a=i/7,dy=h-51+bank()*24-15*(1-a);
      const size=14+bank()*16;
      const u=s*(w*.54+73-a*72);
      basalt(g,u,dy,size,h*(.22+a*.43+bank()*.29),s,bank);
      wash(g,u,dy,size*1.4,26,'#ff551168');
      for(let j=0;j<4;j++)ledge(g,u+s*(bank()-.38)*size,dy+bank()*14,4+bank()*8,bank);
    }
  }
  ellipse(g,'#23131dee',0,h-15,w*.5+28,25);
  for(let i=-4;i<=4;i++){
    const r=13+rng()*11;
    const y=h-31-abs(i)*15;
    basalt(g,i*(w*.09+6),y,r,y+28+rng()*64,i<0?-1:1,rng);
  }
  for(const s of [-1,1])for(let i=0;i<6;i++){
    const a=i/5,r=12+rng()*8,y=h-30+a*26;
    basalt(g,s*(w*.58+18-a*32),y,r,(1-.7*a)*h*(.85+.31*rng()),s,rng);
  }
  wash(g,0,h*.55,w+28,h*.85,'#ff5f1973');
  wash(g,0,2,w+34,57,'#ff5b13ab');
  // A fissure higher up feeds the shallow bowl before it spills forward.
  const seam=(rng()-.5)*w*.4;
  polygon(g,'#1d101c',[[seam-19,-10],[seam-13,-25],[seam-10,-37],
    [seam+4,-40],[seam+11,-37],[seam+10,-25],[seam+17,-10]]);
  ellipse(g,'#33131b',0,-3,w*.64,19);
  ellipse(g,'#e1370e',0,-2,w*.58,15);
  ellipse(g,'#ff8018',0,0,w*.53,12);
  for(let i=0;i<36;i++){
    const a=rng()*TAU,k=rng();
    ellipse(g,i%3?'#ffbf32':'#a82c15',cos(a)*k*w*.48,sin(a)*k*11,1+rng()*6,.65+rng());
  }
  for(let i=0;i<16;i++){
    const a=PI+rng()*PI;
    if(abs(cos(a)*w*.56-seam)<13)continue;
    ledge(g,cos(a)*w*.56,17*sin(a)-rng()*4,rng()*8+4,rng);
  }
  polygon(g,'#c4340f',[[seam-14,-10],[seam-10,-16],[seam-8,-29],
    [seam+1,-32],[seam+6,-29],[seam+7,-18],[seam+13,-10]]);
  for(let i=-4;i<=4;i++){
    const u=seam+i*1.7;
    outline(g,[[u-2,-30+rng()*6],[u-1,-24],[u+rng()*2,-18],[u+i*1.3,-8]],i%3?'#ff751a':'#ffc125',1.5,false);
  }
  for(const s of [-1,1])for(let i=0;i<3;i++)ledge(g,seam+s*(9+i*3),-31+i*8,5+4*rng(),rng);
  wash(g,seam,-20,32,28,'#ff7f1373');
  for(const s of [-1,1])for(let j=0;j<8;j++){
    ledge(g,s*(w*.53+4+rng()*9),j*.5,rng()*7+4,rng);
    ledge(g,s*(w*.41+8+rng()*27),h-16+rng()*24,rng()*11+4,rng);
  }
  // Talus fans and warm occlusion sit against the mass of the outer cliff.
  for(const s of [-1,1]){
    for(let i=0;i<19;i++){
      const u=s*(w*.5+54+26*rng()),v=h-22-i*(1.5+rng()*3);
      ledge(g,u,v,2+7*rng(),rng);
    }
    wash(g,s*(w*.5+67),h-34,36,74,'#341a2693');
  }
}

// Rock teeth obscure the near edges of the moving sheet. The reflected
// side faces and cracked shelves are drawn after the spray and hot foam.
function apron(g,x,w){
  const rand=randomFrom(1247+x);
  for(const s of [-1,1]){
    const toe=w*(.39+rand()*.22);
    for(let i=0;i<6;i++){
      const r=9+rand()*8;
      const u=s*(toe+(6-i)*9),v=rand()*20-4;
      const h=(1-i/6)*(32+rand()*82);
      basalt(g,u,v,r,h,s,rand);
      const left=u-s*r*.82;
      outline(g,[[left,v-h+3],[left+s*3,v-h*.68],[left,v-h*.54],[left+s*2,v-3]],'#f8802a8e',1.3,false);
      wash(g,u,v+4,r*1.4,14,'#ff6424a6');
      outline(g,[[u-r,v+4],[u,v+7],[u+r*.66,v+4]],'#ff6c25',1.8,false);
      for(let j=0;j<3;j++)ledge(g,u+(rand()-.5)*r,v+rand()*6,r*(.34+rand()*.48),rand);
      for(let j=0;j<4;j++)ledge(g,u+(rand()-.5)*r*1.7,v+10+rand()*7,1+rand()*4,rand);
    }
  }
}

// Follow a parcel of melt. Its time of flight f is linear, but its projected
// distance grows quadratically. The skin necks, then flattens onto the pool.
function fallLine(side,f,h,w,phase,out){
  const bend=sin(f*PI);
  const channel=side*w*(.5-.26*f+.094*f**9);
  const u=channel+bend*(sin(phase+side*4)*2.3+sin(phase*1.7+side*2)*1.35);
  const v=h*f*(.2+.8*f)+(1-side*side)*(8-f*4);
  out[0]=u;out[1]=v;
  return out;
}

// A scalloped lip and strands of dark skin caught against the source rock.
// The near side of this pool hides the point where the feed emerges.
function spillway(g,w,t){
  const surge=.5+.5*sin(t*3);
  ellipse(g,'#ff931aab',0,0,w*.49,9.4);
  for(let i=0;i<17;i++){
    const side=fieldNode(i,w,46)*1.85-.925;
    const u=(i*.618+t*(.48+.43*fieldNode(i,w,38)))%1;
    const y=(u*18-9)*(1-side*side*.73);
    g.globalAlpha=.87*sin(PI*u);
    ellipse(g,i%3?'#ffda46':'#b83412',side*w*.5,y,1+u*4,1+u);
  }
  g.globalAlpha=1;
  for(const s of [-1,1]){
    arc(g,0,0,w*.51,9,s<0?2.56:0,s<0?PI:.54,'#741d1a',3);
    arc(g,0,0,w*.48,8,s<0?2.66:0,s<0?PI:.45,'#ff9d34',1.6);
  }
  for(let i=-6;i<=6;i++){
    const s=i/6,a=sin(i*1.78+t*3.8);
    const x=s*w*.405,y=(1-s*s*.6)*7.5+a;
    ellipse(g,'#ffce37',x,y,w*.053,1.6+1.1*surge+.58*a);
    if(i%4)ellipse(g,'#fff085',x+a,y+1,w*.036+1.3*a,.86+.62*a);
  }
}

const flare=smallSprite(160,40,40,g=>{
  wash(g,0,0,79,39,'#ff4b0cb0');
  wash(g,0,0,52,16,'#ffb021ba');
},{density:1});
const smoke=smallSprite(96,42,44,g=>{
  const rng=randomFrom(5079);
  for(let i=0;i<16;i++){
    const x=42*rng()-21,y=33*rng()-15;
    wash(g,x,y,15+9*rng(),22,y>6?'#ba614c93':'#45263774');
  }
},{density:1});

// Scorched islands in cooler lanes and small exposed seams between them.
// Cache this low-contrast grain separately from the moving filaments.
function surface(g,x,h,w){
  const rng=randomFrom(x*191);
  const a=[],b=[],c=[];
  for(let i=0;i<w*3;i++){
    const f=rng()*.91,side=rng()*1.71-.86,l=.025+.06*rng();
    fallLine(side,f,h,w,0,a);
    fallLine(side+.018,f+l*.44,h,w,0,b);
    fallLine(side,f+l,h,w,0,c);
    outline(g,[a,b,c],i%3?'#fff78068':'#8020137c',.35+rng(),false);
  }
}

// Detached threads form at the two colder margins of the spillway. Each
// trails the edge briefly, then breaks up on the same accelerated flight.
function rivulets(g,w,h,t,still){
  for(const s of [-1,1]){
    const x=f=>s*(w*(.49-f*.167)+(6+2*sin(t*3.3-f*5))*sin(PI*f));
    const y=f=>h*f*(.2+.8*f);
    const end=.32+.16*sin(t*2.3+s*2);
    const lip=[[x(0),0],[x(end*.3),y(end*.3)],[x(end*.68),y(end*.68)],[x(end),y(end)]];
    outline(g,lip,'#b22a12',3.3,false);
    outline(g,lip,'#ff9319',1.6,false);
    if(still)continue;
    for(let i=0;i<4*graphics.particles/100;i++){
      const seed=fieldNode(i,s*w,36);
      const f=(t*(.55+.13*seed)+seed)%1;
      const d=y(f);
      g.globalAlpha=sin(PI*f);
      ellipse(g,'#ff7115',x(f),d,1.09+seed,2.1+f*3.8);
      ellipse(g,'#ffdc56',x(f),d-.9,.53+seed*.52,1.22+f*2);
    }
    g.globalAlpha=1;
  }
}

const segments=20;

// The skin travels with the flow. A knot born at the lip retains its
// lateral offset as it accelerates. Each rope has its own travelling phase.
function curtain(g,{h,w,lanes,grain},t,still){
  const n=segments,clock=t*3.9,point=[];
  const edge=(s,j)=>fallLine(s,j/n,h,w,clock-j*6/n,point);
  g.beginPath();
  for(let j=0;j<=n;j++)g.lineTo(...edge(-1,j));
  for(let j=n;j>=0;j--)g.lineTo(...edge(1,j));
  g.closePath();g.fillStyle='#ec4310';g.fill();
  g.strokeStyle='#8e2117';g.lineWidth=2;g.stroke();
  g.lineJoin='round';g.lineCap='round';
  for(const lane of lanes){
    const {side,phase,speed,width,shade,core,path}=lane;
    const a=t*speed+phase;
    for(let j=0;j<=n;j++){
      const f=j/n,angle=a-f*speed*1.54;
      const s=side+.039*sin(angle*1.17)+.024*cos(1.62*angle);
      fallLine(s,f,h,w,clock-f*6,path[j]);
    }
    outline(g,path,shade,width,false);
    outline(g,path,core+'91',1,false);
    for(let i=0;i<3;i++){
      const f=(a/TAU*(1+.09*i)+i*.32)%1,len=i===0?4:2;
      const start=f*(n-len),first=Math.floor(start);
      g.beginPath();
      for(let j=first;j<first+len;j++){
        const [x,y]=path[j],[u,v]=path[j+1];
        g.lineTo(x+(u-x)*(start-first),y+(v-y)*(start-first));
      }
      g.globalAlpha=sin(f*PI);
      g.strokeStyle=i?core:lane.hot?'#fff499':'#951e16';
      g.lineWidth=width*(i?.29:.45);
      g.stroke();
    }
    g.globalAlpha=1;
  }
  grain(g,0,0);
  rivulets(g,w,h,t,still);
  spillway(g,w,t);
  if(graphics.light){
    g.globalCompositeOperation='lighter';
    g.globalAlpha=.35+.053*sin(t*3);
    flare(g,0,8);
    g.globalAlpha=1;
    g.globalCompositeOperation='source-over';
  }
}

// Hot folds are forced outward and flatten into a broken, cooling wave.
// Leave enough headroom for the dark apron to cross the two outer edges.
function splash(g,{x,y,w,h},t,still,at){
  const beat=.5+.31*sin(t*3.2)+.19*sin(t*6.7);
  g.save();
  g.translate(0,h);
  if(graphics.light){
    g.globalCompositeOperation='lighter';
    g.globalAlpha=.51+.35*beat;
    flare(g,0,4);
    g.globalAlpha=1;g.globalCompositeOperation='source-over';
  }
  for(let i=0;i<14;i++){
    const seed=fieldNode(i,x,54);
    const age=(t*(.35+seed*.22)+i*.381)%1;
    const r=(.25+.68*age)*w;
    const start=.26+fieldNode(i,x,7)*2.1;
    const arcLen=.23+seed*.49;
    if(at(x+cos(start)*r,y+h+sin(start)*r*.47+4)!==LAVA)continue;
    g.globalAlpha=sin(age*PI)*.92;
    arc(g,0,5,r,r*.47,start,start+arcLen,'#972213',3.8);
    arc(g,0,4,r,r*.47,start+.05,start+arcLen,'#ff9718',2.4);
    arc(g,0,4,r,r*.47,start+.07,start+arcLen*.82,'#ffe679',1.3);
  }
  g.globalAlpha=1;
  ellipse(g,'#f97710',0,3,w*.45,10+beat*2);
  for(let i=0;i<24;i++){
    const f=(i*.718+t*.78)%1,r=sin(PI*f),s=sin(i*2.4);
    const u=s*w*(.32+f*.16),v=1+(1-s*s)*f*16;
    ellipse(g,i%3?'#ffc229':'#ff7b11',u,v,(4+w*.08)*r,(2+i%4)*r);
    ellipse(g,'#ffeb6b',u-2,v-1,(2+w*.04)*r,2.6*r);
  }
  if(graphics.light){
    g.globalCompositeOperation='lighter';g.globalAlpha=.43+.46*beat;
    flare(g,0,2);g.globalAlpha=1;g.globalCompositeOperation='source-over';
  }
  // Each droplet spawns once, follows a parabola, then leaves one ring at
  // its actual landing point. Both animations vanish before the next cycle.
  if(!still)for(let i=0;i<w*.34*graphics.particles/100;i++){
    const p=fieldNode(i,x,84),s=2*fieldNode(i,x,492)-1;
    const age=(t*(.66+.46*p)+fieldNode(i,x,260))%1;
    const f=Math.min(1,age/.66),d=14+11*fieldNode(i,x,164);
    const u=s*(w*.32+f*31),v=3+f*d;
    if(f<1){
      const z=(44+101*p)*f*(1-f),length=abs(f-.5)*4;
      g.globalAlpha=Math.min(1,f*12);
      ellipse(g,'#fe6c18',u,v-z,1.4+p,1.5+length);
      ellipse(g,'#fff58c',u,v-z,p+.75,.9+length*.62);
    }else{
      const life=(age-.66)/.34,r=2+life*9;
      g.globalAlpha=(1-life)*.84;
      arc(g,u,v,r,r*.48,.35,2.64,'#ffdb58',1.4);
    }
  }
  if(!still&&graphics.mist)for(let i=0;i<7;i++){
    const p=fieldNode(i,x,603),f=(p+t*(.17+.09*p))%1;
    g.globalAlpha=sin(PI*f)*.24;
    smoke(g,(i%2?1:-1)*w*(.3+.34*f)+9*sin(6*f+p*8),8-f*(73+58*p));
  }
  g.restore();
}

const vents=falls.map(([x,y,h,w],i)=>{
  const rng=randomFrom(x*71);
  const count=Math.ceil(w/6);
  const lanes=Array.from({length:count},(_,i)=>{
    const side=(i+.5)*2/count-1;
    const hot=abs(side)<.87&&rng()>.26;
    const shade=hot?(rng()<.55?'#ff9a14':'#ff7410'):(rng()<.45?'#b52810':'#d63a12');
    return {side,phase:rng()*TAU,speed:3.5+rng()*.64,width:3+rng()*4,hot,shade,
      path:Array.from({length:segments+1},()=>[0,0]),
      core:hot?(i%2?'#ffea6d':'#ffc832'):'#f55c0b'};
  });
  return {
    x,y,h,w,lanes,lean:[.09,-.065,.064,-.081][i],
    grain:smallSprite(w*1.7,28,h+14,g=>surface(g,x,h,w),{density:2}),
    front:smallSprite(326,123,36,g=>apron(g,x,w),{density:2}),
    draw:smallSprite(360,140,h+40,g=>vent(g,x,h,w),{density:2})
  };
});

export function drawFalls(g,bounds,t,reduced,at,heightAt){
  const {x,y,width,height}=bounds,still=reduced||!graphics.water;
  for(const source of vents){
    const {x:u,y:v,h,lean}=source;
    if(u+209<x||u-209>x+width||v+h+110<y||v-142>y+height)continue;
    const time=still?u:t+u;
    g.save();g.translate(u,v-heightAt(u,v));
    g.save();g.transform(1,0,lean,1,-lean*h,0);
    source.draw(g,0,0);
    curtain(g,source,time,still);
    g.restore();
    splash(g,source,time,still,at);
    source.front(g,0,h);
    g.restore();
  }
}
