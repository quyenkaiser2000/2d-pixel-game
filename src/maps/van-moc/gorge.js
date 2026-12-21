import {canvas,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {drawCliffWater} from '../tong-mon/cliff-waterfall.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {arc,wash,outline} from '../tong-mon/inlay-art.js';
import {field} from '../tong-mon/terrain-field.js';
import {bank as footY,centre,crest as rimY,lip as sourceY,west,east} from './spring.js';
import {wallSections,paintWall} from './gorge-wall.js';

function turf(g,x,y,size,rand){
  const green=rand()>.5?'#477543':'#3e704b';
  ellipse(g,'#0e241fb0',x+1,y+2,size*1.18,size*.53);
  for(let n=0;n<7;n++){
    const u=x+(rand()-.5)*size*1.68,v=y+(rand()-.5)*size*.55;
    const r=1+rand()*size*.45;
    ellipse(g,'#203c32',u,v+.8,r,r*.72);
    ellipse(g,green,u-.6,v-.42,r,r*.55);
    ellipse(g,n%3?'#699044':'#8ab250',u-.9,v-r*.45,r*.62,r*.25);
    if(rand()<.21)pixel(g,u-1,v-r*.52,1.4,.84,'#bacc75');
  }
}

// The top of a broken slab stays nearly level with the camera. Seat the
// short dark face first, then expose a chipped, sunlit upper surface.
function slab(g,x,y,r,tilt,rand,wet=false){
  const h=r*(.28+rand()*.23),deep=r*(.27+rand()*.46);
  const point=(a,b)=>[x+a*r,y+a*tilt*r+b*h];
  const lip=[point(-1,0),point(-.61,1),point(.31,.87),point(1,-.3)];
  const cap=[...lip,point(.39,-1),point(-.51,-.78)];
  const bottom=lip.map(([u,v])=>[u+.06*r,v+deep]);
  ellipse(g,'#071e29aa',x+1,y+deep,r*1.15,h*1.21);
  polygon(g,'#152d30',[...lip,...bottom.toReversed()]);
  polygon(g,wet?'#295057':'#354b43',[lip[0],lip[1],lip[2],bottom[2],bottom[1]]);
  polygon(g,wet?'#46656a':'#52685b',cap);
  polygon(g,wet?'#638381':'#849574',[cap[0],cap[1],point(.16,.27),cap[4],cap[5]]);
  outline(g,lip.slice(0,3),wet?'#9bcbc28a':'#d4dfa07d',.78,false);
}

function dressEdge(g,s,y,width,room,rand){
  const {x}=s;
  const cover=field(x/33,y/24,114)+.32*field(x/8,y/7,201);
  if(width<4)return;
  const tilt=y===s.lip?Math.max(-.48,Math.min(.48,s.sun*.52)):0;
  if(cover<.79&&width>7&&room>14&&rand()<.092){
    const r=3+rand()**2*(9-11*Math.abs(tilt));
    slab(g,x+tilt*r,y-r*.41,r,tilt,rand);
  }
  if(cover>.60&&rand()<.55)turf(g,x,y-1,2+rand()*4,rand);
  if(cover>.72&&width>6&&rand()<.122&&room>16)vine(g,x,y-1,room-6,rand);
  if(cover>.69&&width>8&&rand()<.085){
    // Small fern fans only on the upward-facing, soil-bearing ledges.
    const v=y-2;
    ellipse(g,'#102d23a8',x+1,v+1,7,2);
    for(let i=-3;i<=3;i++){
      const l=5+rand()*8;
      const tip=[x+i*l*.36,v-l*(1-.17*Math.abs(i))];
      const mid=[(tip[0]+x)/2,(tip[1]+v)/2-1];
      polygon(g,'#2a5a3a',[[x,v+1],[mid[0]-2,mid[1]],tip,[mid[0]+2,mid[1]+1]]);
      polygon(g,i%2?'#6d9951':'#9ab65d',[[x,v],[mid[0]-1.5,mid[1]],tip,mid]);
    }
  }
}
// Curtains of fern cling to actual lips of the outcrops. Leave a dark
// interval between clusters to show the depth of the granite behind them.
function vine(g,x,y,room,rand){
  const length=Math.min(room,12+rand()**1.8*85);
  if(length<9)return;
  const curl=rand()*6,flower=rand()>.81,scale=.53+rand()*.44;
  const root=t=>x+Math.sin(curl+.095*t)*2+.21*t*Math.cos(curl);
  const trail=[];
  for(let a=0;a<length;a+=3)trail.push([root(a),y+a]);
  outline(g,trail.map(([u,v])=>[u+2,v+2]),'#071f299f',2.5,false);
  outline(g,trail,'#416447',1.2,false);
  const dark=rand()<.43;
  for(let a=0,i=0;a<length;a+=2+rand()*4,i++){
    const side=i%2?-1:1,u=root(a),v=y+a,w=side*(3+rand()*6)*scale*(1-.44*a/length);
    const h=scale*(1+rand()*6),shape=[[u,v],[u+w*.42,v-1],[u+w*.8,v+h*.27],
      [u+w,v+h],[u+w*.36,v+h*.7]];
    polygon(g,'#102a25c9',shape.map(([px,py])=>[px+1,py+1]));
    polygon(g,dark?'#285a42':'#426d4b',shape);
    polygon(g,dark?'#52865a':rand()>.35?'#829e54':'#62a46d',shape.slice(0,4));
    if(i%4===2&&!dark)pixel(g,u+w*.38,v,1.5,1,'#abc872');
    if(flower&&i%3===1){
      pixel(g,u,v,2,3,'#ad699a');pixel(g,u-1,v,2,1,'#ffd7c5');
    }
  }
}
// Use the dungeon scenery cache for the whole connected rock mass.
// The upper bound moves with the shelf, while the bottom stays at the lake.
export function cliffBounds(drop){
  const top=sourceY-drop-260,bottom=sourceY+350;
  return [(west+east)/2,(top+bottom)/2,(east-west)/2+60,(bottom-top)/2];
}

export function paintCliff(cx,cy,w,h,surface,heightAt){
  const image=surface(4*w,4*h),g=image.getContext('2d');
  const rand=randomFrom(645);
  const herbs=randomFrom(33179);
  g.setTransform(2,0,0,2,2*(w-cx),2*(h-cy));
  const sections=wallSections(heightAt);
  // Contact with the lake and the two lower grassy approaches.
  for(const {x,foot,taper} of sections){
    if(x%10===0&&taper>.2)wash(g,x,foot+2,28,15*taper,'#041b26a6');
  }
  paintWall(g,sections,surface);
  for(const s of sections){
    const {x,foot,lip:rim,taper,ledges}=s;
    if(taper<.25||Math.abs(x-centre)<31)continue;
    let stop=foot;
    for(let i=ledges.length-1;i>=0;i--){
      const {y,width}=ledges[i];
      dressEdge(g,s,y,width,stop-y,herbs);
      stop=y-width;
    }
    dressEdge(g,s,rim,Math.min(26,rim-s.back),stop-rim,herbs);
    const worn=field(x/48,foot/33,351);
    if(Math.abs(x-centre)>43&&rand()<.06+worn**3*.72){
      const r=1.8+rand()**2*(4+9*worn);
      slab(g,x,foot-3-r*.53+rand()*5,r,0,rand,true);
      if(x>1210&&x<1950&&r>5){
        ellipse(g,'#173335b3',x,foot+4,r*1.3,1.5);
        pixel(g,x-r*.52,foot+3,r*.83,1,'#7bb9a886');
      }
    }
  }
  return image;
}

// Project the rim and the foot independently. The stone ribs, wet faces and
// jets are generated at this new drop, rather than scaling the finished art.
export function createGorge(heightAt=()=>0){
  const drop=heightAt(centre,sourceY);
  const lip=sourceY-drop;
  const crest=x=>rimY(x)-heightAt(x,rimY(x));
  const bank=x=>footY(x)-heightAt(x,footY(x));
  const [cx,cy,w,h]=cliffBounds(drop);
  let localCliff;
  // A rock in the stream divides the water before the lip. Both sheets
  // reach the lower pool, where the impact fans open in the ground plane.
  const pool=bank(centre)+22,width=56;
  const edge=Array.from({length:width+1},(_,i)=>{
    const x=centre+i-width/2;
    return [x,Math.min(lip-4,crest(x)-2)];
  });
  const mouth=edge.map(([x,y],i)=>[x,y+5+Math.sin(i*.63)]);
  const branches=[[0,33,-3],[39,width,4]].map(([from,to,drift])=>{
    const crest=mouth.slice(from,to+1),mid=(crest[0][0]+crest.at(-1)[0])/2;
    return {crest,mid,drift,launch:0,end:pool,bank:edge.slice(from,to+1)};
  });
  const fall={x:centre,y:lip,width,edge,mouth,branches,length:pool-lip,drift:0};
  const basin=smallSprite(252,68,292+drop,g=>{
    g.translate(-centre,-lip);
    const rand=randomFrom(8172);
    const flow=g.createLinearGradient(0,lip-47,0,lip);
    flow.addColorStop(0,'#4bc7a800');flow.addColorStop(.51,'#309d8f95');flow.addColorStop(1,'#71debf');
    polygon(g,flow,[[centre-width/2,lip-47],[centre+width/2,lip-47],...edge.toReversed()]);
    // The dividing spur projects into the channel before the two streams
    // separate. Its reflected side sits under the upstream waterline.
    const [x,y]=edge[36];
    ellipse(g,'#123b36b0',x+2,y-3,10,6);
    polygon(g,'#253e37',[[x-6,y],[x-3,y-9],[x+1,y-12],[x+6,y-4],[x+4,y+2]]);
    polygon(g,'#45665c',[[x-6,y],[x-3,y-9],[x+1,y-12],[x+3,y-5]]);
    polygon(g,'#86a66a',[[x-4,y-7],[x+1,y-12],[x+3,y-7],[x+1,y-5]]);
    arc(g,x,y-5,7,6,3.6,5.7,'#8ef1cd');
    wash(g,centre,(lip+pool)/2,69,(pool-lip)*.58,'#147f77c2');
    wash(g,centre,pool+2,122,49,'#50dcbbb3');
    wash(g,centre,pool-7,77,58,'#7de7d5ab');
    // Carry the curtain through the spray. The island renderer normally
    // lets the last third fade into clouds below a floating cliff.
    for(const branch of branches){
      const start=branch.mid,w=(branch.crest.length-1)/2;
      const end=start+branch.drift;
      const veil=g.createLinearGradient(0,lip,0,pool);
      veil.addColorStop(0,'#18b9ae00');veil.addColorStop(.36,'#61ddcf72');
      veil.addColorStop(.75,'#46cdba67');veil.addColorStop(1,'#e5fff5eb');
      for(let j=0;j<36;j++){
        const u=(rand()-.5)*2*w;
        const lo=lip+18+rand()*64,hi=pool-rand()*8;
        const a=start+u*.79,b=end+u*1.21+rand()*8-4;
        const r=.7+rand()*3;
        polygon(g,veil,[[a,lo],[a+.72,lo],[b+r,hi],[b-r*.41,hi]]);
      }
      wash(g,end,pool,44,17,'#cafde4d7');
      for(let j=0;j<95;j++){
        const u=(rand()-.5)*w*3.6;
        const elev=rand()**2*13;
        const x=end+u,y=pool+rand()*6-elev;
        ellipse(g,j%2?'#7cd5c6a6':'#dcfff1be',x,y,rand()*5+.6,rand()*2+.4);
        pixel(g,x,y-1.5,1+rand()*3,1,'#ecfff7cb');
      }
    }
    for(let i=0;i<83;i++){
      const x=centre+(rand()-.5)*88,a=rand();
      pixel(g,x,pool+5+a*45,2+rand()*11,1,i%3?'#bcffec4e':'#80e9ca6b');
    }
  },{density:2});
  const mist=smallSprite(128,36,36,g=>{
    wash(g,-6,2,57,27,'#c0f8ea9c');wash(g,19,-5,41,20,'#eafff1a9');
  },{density:1});
  const sprayRand=randomFrom(729);
  const spray=Array.from({length:46},(_,i)=>({
    x:centre+52*(sprayRand()-.5),range:(i%2?1:-1)*(7+sprayRand()*28),
    height:6+29*sprayRand()**2,speed:1.17+sprayRand()*.92,phase:sprayRand()
  }));

  function impact(g,t){
    for(let i=0;i<5;i++){
      const f=(t*(.48+i*.029)+i*.2)%1,r=24+f*(122-f*47),x=centre+9*Math.sin(i*3.7);
      g.globalAlpha=.73*Math.min(1,f*13)*(1-f)**1.6;
      const start=.2+.15*Math.cos(t+i*3),end=2.93+.17*Math.sin(t+i);
      arc(g,x,pool+2,r,r*.37,start,end,'#146365',2.2);
      for(let j=0;j<4;j++){
        const a=start+(end-start)*j*.25,b=a+.4+.19*Math.cos(i+4*j+t);
        arc(g,x,pool,r,r*.37,a,b,'#b4f6da',1.35);
        arc(g,x,pool,r+5,r*.37+2,b-.12,b+.03,'#ddffed');
      }
    }
    for(let i=0;i<spray.length*graphics.particles/100;i++){
      const {x,range,height,speed,phase}=spray[i],f=(t*speed+phase)%1;
      const u=x+range*f,v=pool+f*11-4*f*(1-f)*height;
      g.globalAlpha=Math.sin(f*Math.PI);
      ellipse(g,'#f3fff4',u,v,.88,.9+Math.abs(f-.5)*2.1);
      if(i%7===0&&graphics.light){
        const k=1-Math.abs(f-.51)*5;
        if(k>0){
          g.globalAlpha=k;
          g.fillRect(u-3,v,6,.9);g.fillRect(u,v-3,1,6);
        }
      }
    }
    if(graphics.mist)for(let i=0;i<7;i++){
      const f=(t*(.32+i*.013)+i*.41)%1;
      g.globalAlpha=.38*Math.sin(Math.PI*f);
      mist(g,centre+(i%2?1:-1)*(8+f*53),pool-9-f*(24+i*4));
    }
  }
  function drawFalls(g,t,reduced=false,bounds){
    const still=reduced||!graphics.water;
    g.save();
    basin(g,centre,lip);
    drawCliffWater(g,fall,t,still,bounds);
    if(!still&&(!bounds||bounds.y+bounds.height>pool-100))impact(g,t);
    g.restore();
  }
  function drawGorge(g,b,t,eyeHeight=0,getCliff){
    if(b.x>cx+w||b.x+b.width<cx-w||b.y>cy+h||b.y+b.height<cy-h)return;
    const image=getCliff?getCliff():(localCliff??=paintCliff(cx,cy,w,h,canvas,heightAt));
    g.drawImage(image,cx-w,cy-h,2*w,2*h);
    if(!graphics.mist)return;
    g.save();
    for(let i=0;i<8;i++){
      const x=1250+i*97+19*Math.sin(i*3.31+t*.38);
      g.globalAlpha=.14+.07*Math.sin(t*.48+i*1.27);
      mist(g,x,bank(x)-22+Math.sin(i+t*.39)*9);
    }
    // Spray hangs above the lake, moving against the distant rock as
    // the viewer climbs. Keep this layer behind the players and trees.
    for(let i=0;i<5;i++){
      const phase=i*3.43+t*.22;
      g.save();
      g.translate(centre+(i-2)*147+42*Math.sin(phase),
        pool-40-i%3*51-eyeHeight*.17+10*Math.cos(phase*.7));
      g.scale(2.8+i%2,1.15);
      g.globalAlpha=.16+.05*Math.sin(phase*.87);
      mist(g,0,0);
      g.restore();
    }
    g.restore();
  }
  return {drawGorge,drawFalls};
}
