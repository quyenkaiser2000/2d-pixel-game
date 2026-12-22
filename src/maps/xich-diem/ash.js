import {clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';
import {outline,wash} from '../tong-mon/inlay-art.js';
import {ASH,RIDGE,ROAD,mapHeight,landscape} from './layout.js';
import {terraces} from './court-plan.js';
import {terrainHeightAt} from './elevation.js';

const line=(g,points,color,width=1)=>outline(g,points,color,width,false);
const shale=['#5b4851','#483948','#53424b','#443949','#59444a'];
const grade=(x,y)=>(terrainHeightAt(x,y-6)-terrainHeightAt(x,y+6))/12;
function shaleBed(g,x,y,r,rand){
  const width=r*(1.15+rand()),depth=r*(.31+rand()*.48);
  const edge=[[x-width,y],[x-width*.62,y-depth],[x+.31*width,y-depth*.87],
    [x+.93*width,y-depth*.13],[x+width*.75,y+.5*depth],[x+rand()*r*.2,y+depth],[x-width*.81,y+depth*.69]];
  ellipse(g,'#170f1a87',x+1,y+depth,width*1.11,depth*.89);
  polygon(g,'#281d2a',edge.map(([u,v])=>[u,v+depth*.57]));
  polygon(g,shale[Math.floor(rand()*shale.length)],edge);
  polygon(g,'#91766852',[edge[1],edge[2],edge[3],[x,y]]);
  line(g,edge.slice(0,3),'#9f786966',.84);
  line(g,edge.slice(4),'#2c192baa',.9);
  if(depth>3){
    const seam=edge.slice(3).map(([u,v])=>[u,v+depth*.28]);
    line(g,seam,'#674f53b0',.9);
    polygon(g,'#2317266d',[edge[0],edge[5],[x-width*.28,y+depth*.18]]);
    line(g,[[x-width*.47,y-depth*.43],[x-width*.13,y-depth*.21],
      [x+width*.45,y-depth*.26]],'#b08e704e',.95);
  }
}

// Waxy leaves take on the mineral colours of the sheltered rock beds.
const dusk=['#181424','#302439','#54405d','#855779','#c5888a','#ce4b41','#ffab66'];
const copper=['#211525','#442131','#733333','#a7512e','#e58c41','#eb6726','#ffdc7c'];
const wine=['#201321','#3c1a2a','#692039','#9e3541','#cf6350','#e54026','#ffb652'];
function colours(x,y){
  const edge=x+230*(field(x/206,y/149,861)-.5);
  return edge<2960?dusk:edge>4910?copper:wine;
}

function fern(g,c,rand){
  for(const scale of [1,-1,2,-2]){
    const side=Math.sign(scale);
    const reach=scale*(6+rand()*4),h=20-Math.abs(reach)*.56+rand()*5;
    let start=[0,1];
    for(let n=1;n<=6;n++){
      const t=n/6,tip=[reach*t*t,-h*t*(1.8-t)],w=4.6-t*2.7;
      const mid=[tip[0]-side*w*.7,tip[1]-w];
      const lower=[tip[0]+side*w,tip[1]+w*.37];
      polygon(g,c[0],[start,[mid[0],mid[1]-.6],tip,[lower[0]+side*.7,lower[1]+1]]);
      polygon(g,c[n<3?1:2],[start,tip,lower]);
      polygon(g,c[n<3?2:3],[start,mid,tip]);
      line(g,[start,tip],c[n<4?3:4],.88);
      start=tip;
    }
  }
}

function lily(g,c,rand){
  // Long, recessed leaves first. The split facets fold around the midrib.
  for(const i of [-3,3,0,-2,2,-1,1]){
    const x=i*4.6+rand()*4-2,h=(i===0?19:13)-Math.abs(i)*1.7+rand()*4;
    const knee=[x*.55-2,-h*.7],tip=[x,-h],fold=[x*.54,-h*.53];
    const foot=[i*.37,1],front=[x*.6+3,-h*.36];
    polygon(g,c[0],[[foot[0],2],[knee[0]-1,knee[1]],tip,[front[0]+.8,front[1]+.6]]);
    polygon(g,c[1],[foot,knee,tip,front]);
    polygon(g,c[2],[foot,knee,tip,fold]);
    polygon(g,c[i>0?3:2],[tip,fold,front]);
    line(g,[knee,tip,fold],c[i<0?3:4],.86);
  }
  if(rand()<.55)return;
  for(let i=0;i<2;i++){
    const u=(i?6:-4)+rand()*3,v=-23+rand()*6+i*5;
    line(g,[[0,-1],[u*.72,v*.6],[u,v]],c[3],1.3);
    wash(g,u,v,10,8,c[5]+'60');
    for(const s of [-1,1,0]){
      const h=s?3:5;
      polygon(g,c[5],[[u,v+2],[u+s*2-1.5,v-1],[u+s*4,v-h],[u+s*2+1,v]]);
    }
    polygon(g,c[6],[[u-1.5,v],[u,v-3.6],[u+1.3,v],[u,v+1.7]]);
    g.fillStyle='#ffefb9';g.fillRect(u-.55,v-1.4,1.2,1.2);
  }
}

function charcoal(g,rand){
  const h=5+rand()*4;
  ellipse(g,'#190e1f81',0,2,21,4);
  line(g,[[-3,-2],[4,-7],[6,-12],[10,-14]],'#251925',3);
  line(g,[[1,-6],[5,-8],[7,-12]],'#92614d',.9);
  polygon(g,'#1c1221',[[-21,-h],[-14,-h+2],[-9,-h-1],[14,-4],[21,0],[15,3],
    [-8,0],[-17,-1],[-13,-3]]);
  polygon(g,'#44303a',[[-19,-h+1],[-6,-h+1],[12,-3],[13,-1],[-9,-4]]);
  line(g,[[-12,-h],[-8,-h+1],[-5,-h],[7,-4]],'#865044',1);
  line(g,[[-6,-3],[-2,-4],[3,-2],[12,-1]],'#a53920',1.1);
  g.fillStyle='#ed7a2b';g.fillRect(-3,-4,2,1);
}

// Cast leaves and fractured ore downwind from real objects. The same seeds
// and world origins are replayed on either side of every tile boundary.
function scatter(g,left,top,span,at){
  for(const {kind,x,y,size} of landscape().props){
    const tree=kind==='tree';
    if(!tree&&kind!=='needle'&&kind!=='gem')continue;
    const r=tree?size*.53:Math.min(size*.65,84);
    if(x<left-r*1.24-5||x>left+span+r*.76+5||y<top-r*.48-3||y>top+span+r*.48+3)continue;
    const rand=randomFrom(Math.imul(x,936733)^Math.imul(y,693791));
    const c=x<2900?dusk:x>5000?copper:wine;
    for(let i=0;i<(tree?42:19);i++){
      const u=x+r*(rand()+rand()-.76),v=y+r*(rand()+rand()-1)*.48;
      if(at(u,v)!==ASH)continue;
      const d=(rand()<.45?-1:1)*(1+rand()*2.4);
      if(tree){
        const a=rand()*3-1.5;
        ellipse(g,'#24132286',u,v+1.2,3,1.4);
        polygon(g,c===copper?'#a34d29':c===dusk?'#6c2641':'#862838',[[u-d,v-1],[u,v+a],[u+d,v],
          [u+.46*d,v+1],[u,v+2],[u-.41*d,v+1]]);
        g.fillStyle=rand()<.4?c[4]:c===dusk?'#aa3451':c[3];g.fillRect(u,v,1.7,.85);
      }else{
        polygon(g,'#1e1524',[[u-d,v],[u,v-2],[u+d,v],[u,v+2]]);
        polygon(g,c===dusk?'#756074':'#866256',[[u-d,v],[u,v-2],[u+d,v]]);
        g.fillStyle=rand()<.18?'#e78548':'#b69379';g.fillRect(u-1,v-1.7,1.5,.73);
      }
    }
  }
}

function growth(g,left,top,span,at){
  const x0=Math.floor((left-28)/40)*40,y0=Math.floor((top-8)/32)*32;
  for(let j=y0;j<=top+span+36;j+=32)for(let i=x0;i<=left+span+28;i+=40){
    const rand=randomFrom(Math.imul(i,73559)^Math.imul(j,84347)^89273);
    const x=i+rand()*40,y=j+rand()*32;
    if(x<left-28||x>left+span+28||y<top-8||y>top+span+36)continue;
    if(at(x,y)!==ASH)continue;
    const cover=field(x/109,y/74,121);
    if(rand()>.07+.53*clamp((.62-cover)*3,0,1))continue;
    if(at(x-24,y)!==ASH||at(x+24,y)!==ASH||at(x,y-29)!==ASH||at(x,y+10)!==ASH)continue;
    if(terraces.some(p=>Math.abs(x-p.x)<p.w+44&&Math.abs(y-p.y)<p.h+48))continue;
    const size=.57+rand()*.54,c=colours(x,y),roll=rand();
    g.save();g.translate(x,y);
    // Cancel only the vertical stretch of upright foliage on steep flights.
    g.scale(rand()<.5?size:-size,size/(1+grade(x,y)));
    ellipse(g,'#1c122181',1,1,15,4);
    if(roll<.13)charcoal(g,rand);
    else if(roll<(c===dusk?.76:.48))fern(g,c,rand);
    else lily(g,c,rand);
    g.restore();
  }
}

function fissure(g,x,y,rand,lit){
  const p=[[x,y]];
  for(let i=0;i<6;i++){
    x+=4+rand()*9;y+=rand()*14-6;p.push([x,y]);
    if(i===2)line(g,[[x,y],[x-4,y+7],[x+2,y+10],[x-2,y+18]],'#23182895',1.35);
  }
  line(g,p.map(([u,v])=>[u,v+1.7]),'#bc816349',2);
  line(g,p,'#261628bc',2.8);
  if(lit){
    line(g,p.slice(1,6),'#9b3d23',1.65);
    line(g,p.slice(2,5),'#ff7029',.93);
    const [u,v]=p[3];
    wash(g,u,v,37,20,'#fc47132b');
  }
}

// A seam follows one altitude across the whole hillside. Solve in world
// coordinates even for the samples shared by adjacent cached tiles.
function ledgePoint(i,z,at){
  const rand=randomFrom(Math.imul(i,374761393)^Math.imul(z,668265263));
  const x=i*13+rand()*7;
  let top=0,foot=mapHeight;
  for(let n=0;n<14;n++){
    const mid=(top+foot)*.5;
    if(terrainHeightAt(x,mid)>z)top=mid;
    else foot=mid;
  }
  const y=top+(field(x*.016,z,214)-.5)*21+rand()*6-3;
  if(at(x,y)!==ASH||at(x-15,y)!==ASH||at(x+15,y)!==ASH||
     at(x,y-18)!==ASH||at(x,y+18)!==ASH)return null;
  const exposed=clamp((field(x/108,z,865)-.21)*2,0,1);
  const dy=grade(x,y);
  const h=Math.min(10,(22+rand()*19)*dy/(1+dy))*exposed;
  return {x,y,h};
}

function ledges(g,left,top,span,at){
  const high=terrainHeightAt(left,top),low=terrainHeightAt(left,top+span);
  for(let z=Math.floor((high-5)/12)*12+5;z>low;z-=12){
    const points=[],first=Math.floor(left/13)-3;
    for(let i=first;i<=(left+span)/13+3;i++)points.push(ledgePoint(i,z,at));
    for(let i=1;i<points.length-2;i++){
      const a=points[i],b=points[i+1];
      if(!a||!b)continue;
      const h=points[i-1]?a.h:0,k=points[i+2]?b.h:0;
      if(h+k<1.4)continue;
      const {x,y}=a,{x:u,y:v}=b,rand=randomFrom(Math.imul(first+i,92837111)^z);
      const mid=[x+(u-x)*(.2+.6*rand()),(y+v)*.5+(rand()-.5)*3];
      const lip=[[x,y],mid,[u,v]],toe=[[x,y+h],[mid[0]+.6,mid[1]+(h+k)*.54],[u,v+k]];
      // Narrow strips of cap rock disappear into the ash uphill. The vertical
      // face is shortened here to compensate for the later ground projection.
      polygon(g,'#180f206a',[...lip,[u,v+k*1.7],[x,y+h*1.7]]);
      polygon(g,rand()<.45?'#271b2c':'#342332',[...lip,...toe.slice().reverse()]);
      line(g,toe,'#150e1ec4',1.1);
      polygon(g,'#a0806348',[...lip,[u,v-k*.93],[x,y-h*.93]]);
      line(g,lip,rand()<.35?'#a47962c0':'#865e50a0',1);
      if(h>3){
        line(g,[[x,y],[x+.45,y+h]],'#140d1a',1.2);
        line(g,[[x+1.5,y+1],[x+2,y+h*.77]],rand()<.095?'#d06235':'#90605a85',.8);
        if(rand()<.41)shaleBed(g,x+rand()*5,y+h+1,1.8+rand()*2.8,rand);
      }
    }
  }
}

// Seed in world coordinates with enough overscan for a fracture crossing a
// tile boundary. Keep the central flagstones free of big piles and plants.
export function drawAsh(g,left,top,span,at){
  ledges(g,left,top,span,at);
  for(let j=top-64;j<=top+span+64;j+=16)for(let i=left-112;i<=left+span+48;i+=16){
    const rand=randomFrom(Math.imul(i,92837111)^Math.imul(j,689287499)^73533);
    const x=i+rand()*16,y=j+rand()*16,k=at(x,y);
    if(k!==ASH&&k!==ROAD&&k!==RIDGE)continue;
    const dust=field(x/92,y/67,121),rim=at(x-24,y)===RIDGE||at(x,y-24)===RIDGE||
      at(x+24,y)===RIDGE||at(x,y+18)===RIDGE;
    const ash=k===ASH;
    if(ash && rand()<.032 && at(x+62,y)===ASH)fissure(g,x,y,rand,dust>.6);
    if(ash&&rand()<(rim?.36:.09)&&dust>.33){
      const size=(rim?7:2)+rand()*7,count=2+Math.floor(rand()*4),drift=rand()*16-8;
      for(let n=0;n<count;n++)shaleBed(g,x+rand()*16-8+n*drift,y+n*3,size*(1-n/count),rand);
    }
    if(rand()<.6){
      for(let n=0;n<(ash?6:3);n++){
        const u=x+rand()*19-10,v=y+rand()*9-4,w=.7+rand()**4*3.3;
        g.fillStyle=n%2?'#1c10228a':'#b390775a';
        g.fillRect(u,v,w,.62+w*.16);
        if(w>2.5&&ash){
          g.fillStyle='#24182bbd';g.fillRect(u,v+1,w,.91);
        }
      }
    }
  }
  scatter(g,left,top,span,at);
  growth(g,left,top,span,at);
}
