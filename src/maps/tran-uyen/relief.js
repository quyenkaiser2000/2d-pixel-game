import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';
import {sealPathRows,flake,sedge} from '../tong-mon/tran-uyen-ground.js';
import {wash,outline,TAU} from '../tong-mon/inlay-art.js';
import {lanes,sides,planting,snags,ruins,axis,standards,maple} from './layout.js';

export const tones=['#64e6fc','#d897ff','#ff9050'];
const veins=['#266c93','#992f88','#cf332b'];
export const laneAt=x=>x<axis-540?0:x>axis+540?2:1;

// Height of weathered plates, sampled in local units. One preceding row
// supplies the lip shadow even at the boundary of a patch of scorched soil.
export function plateHeight(x,y,fold,shelf){
  const f=field((x+y*.47)/48,(y-x*.11)/21,219)*.5+shelf*.35+fold*.15;
  return Math.floor(f*5)+Number(f>.54)+Number(f>.67);
}

// Cut an irregular hot seam with a dark, chipped overhang and a warm lower lip.
function fissure(g,land,x,y,a,rng,lane,count,width){
  const tone=tones[lane],points=[[x,y]];
  for(let i=1;i<=count;i++){
    const angle=a+(rng()-.5)*1.8;
    x+=Math.cos(angle)*(11+rng()*17);
    y+=Math.sin(angle)*(8+rng()*11);
    if(land.marginAt(x,y)<9)break;
    points.push([x,y]);
  }
  if(points.length<3)return;
  const edge=[],inner=[];
  for(let i=0;i<points.length;i++){
    const [u,v]=points[i],k=Math.sin(Math.PI*i/(points.length-1))*width;
    const d=k*(.36+rng()*.82);
    edge.push([u-d*Math.sin(a),v+d*Math.cos(a)]);
    inner.push([u+d*Math.sin(a),v-d*Math.cos(a)]);
    if(k>2){
      wash(g,u,v,k*9,k*5,veins[lane]+'88');
      if(i%3===1)fissure(g,land,u,v,a+(i%2?1:-1)*1.24,rng,lane,4,1.4);
      if(i%2)flake(g,u+5,v-5,5+rng()*6,rng);
    }
  }
  outline(g,edge,'#ac829455',2,false);
  polygon(g,'#0c0919',[...inner,...edge.reverse()]);
  outline(g,points,veins[lane],width*.8,false);
  outline(g,points,tone+'cd',width*.24,false);
}

export function fractures(g,land){
  for(const {x,side} of lanes){
    const rng=randomFrom(524+x);
    for(const s of sides){
      for(const [dx,y,a] of [[110,-1105,-.68],[151,-830,.6],[172,-689,-.36],[106,-502,.34],[90,-310,-.76]]){
        fissure(g,land,x+s*dx,y+rng()*64,s===1?a:Math.PI-a,rng,side+1,10+rng()*10,3+rng()*3);
      }
    }
  }
}

// Edge blocks step down into the ash. Keep the worn strip, debris and
// hairline cracks clear of the fighting lane and off the abyss.
export function shoulders(g,land){
  const rng=randomFrom(879);
  for(const {upper,lower,side} of lanes)for(const road of [upper,lower]){
    const rows=sealPathRows(road,15);
    for(const s of sides)for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i],north=a()[1]<0;
      const [x,y]=a(s);
      if(land.marginAt(x,y)<8)continue;
      wash(g,x,y+6,51,26,'#100d23ae');
      const out=1.06+rng()*.09;
      const face=[a(s*.94),a(s*out),b(s*out),b(s*.94)];
      polygon(g,'#151122',face.map(([u,v])=>[u,v+5]));
      polygon(g,i%2?'#534759':'#473e52',face);
      outline(g,face.slice(1,3),'#c6a89688',1,false);
      for(let j=0;j<4;j++){
        const [u,v]=a(s*(1.16+rng()**2*.57),rng()*13);
        if(land.marginAt(u,v)<10)continue;
        if(j===0&&rng()>.3)flake(g,u,v,3+rng()*6,rng);
        else if(j===1&&rng()<.28)sedge(g,u,v,rng,!north);
        else pixel(g,u,v,2+rng()*3,1,tones[side+1]+'66');
      }
    }
  }
}

export function groundCover(g,land){
  const rng=randomFrom(1249);
  for(const p of [...planting,...snags,...ruins,...standards,maple,...land.trees.filter(p=>p.type==='tree'),...land.rocks]){
    const r=p===maple?132:p.w?p.w*.43:p.type==='seal-ward'?24:p.size*59;
    wash(g,p.x+9,p.y+3,r*1.55,r*.66,'#0e0b20d6');
    ellipse(g,'#0b0a1da1',p.x,p.y+1,r*.39,r*.11);
    for(let i=0;i<r*.48;i++){
      const a=rng()*TAU,d=(.42+rng())*r,x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d*.5;
      if(land.marginAt(x,y)<11||land.rifts.at(Math.round(x),Math.round(y))>0)continue;
      if(i%5===0)flake(g,x,y,3+rng()*9,rng);
      else sedge(g,x,y,rng,p.y>350&&p.kind!=='maple'&&p!==maple);
    }
  }
}

// Rear rock faces are cut from the same atlas, with their feet embedded
// in overlapping shelves. The foreground gate is independently depth sorted.
export function ridges(g,image){
  for(const {x,side} of lanes){
    const i=side+1;
    wash(g,x,-1217,344,150,tones[i]+'52');
    for(const s of sides){
      const u=x+s*180;
      wash(g,u,-1168,182,47,'#0b0819ef');
      g.save();g.translate(u,-1166);g.scale(-s,1);
      g.drawImage(image,627,627,627,627,-120,-199,240,240);
      g.restore();
    }
    wash(g,x,-1164,207,44,'#090818ff');
    g.drawImage(image,i%2*627,i===2?627:0,627,627,x-166,-1433,332,332);
    wash(g,x,-1156,183,33,'#150e25bd');
  }
}

// Small pieces of the escarpment and dead brush, painted below the
// silhouettes so their extremities disappear into the same scree.
export function scree(g,land,ridge,sites){
  const rng=randomFrom(6118);
  for(const p of [...snags,...ruins,...sites.filter(p=>p.kind==='pine')]){
    const {x,y}=p;
    const w=p.type==='tree'?82:p.w*.8;
    const side=x<axis?-1:1;
    const u=x+side*w*.28;
    if(land.marginAt(u,y)<w*.5)continue;
    wash(g,u,y+1,w*.8,w*.29,'#0c091be6');
    g.save();g.translate(u,y+2);g.scale(side,1);
    g.globalAlpha=.84;
    g.drawImage(ridge,627,627,627,627,-w*.5,-w*.55,w,w*.64);
    g.restore();
    for(let j=0;j<16;j++){
      const xx=u+(rng()-.5)*w*1.34,yy=y+(rng()-.4)*w*.25;
      if(land.marginAt(xx,yy)>9)flake(g,xx,yy,2+rng()**2*8,rng);
    }
  }
}

// Collect fallen needles, shale and windblown ash along the actual verge.
// Leave an open band down the road so combat tells remain readable.
export function wornVerge(g,land){
  for(const {upper,lower,side} of lanes)for(const road of [upper,lower]){
    const rng=randomFrom(4127+road[0][0]),rows=sealPathRows(road,7);
    for(const s of sides){
      for(const row of rows){
        const [x,y]=row(s);
        if(land.marginAt(x,y)<14)continue;
        const patches=field(x/75,y/51,992);
        const leaves=y>500,hot=side===1&&y<240;
        const colors=leaves?(x<axis?['#7985bc','#6f749c','#a5acde']:['#ed7833','#be3930','#fea955']):
          hot?['#ff8042','#80444a','#fbac58']:['#aaa1af','#595976','#787489'];
        if(patches>.38)wash(g,x,y,24,12,leaves?'#28213290':'#120f215a');
        for(let j=0;j<patches*19;j++){
          const [u,v]=row(s*(1+(rng()-.46)*.63),rng()*15);
          const k=1+rng()**4*4;
          pixel(g,u,v,k+1,2,'#110b20a6');
          pixel(g,u,v-1,k,1,colors[j%3]+(j%4?'79':'d0'));
        }
      }
    }
  }
}

// Fractures fade into the outer courses. Their outlines belong to the
// chipped stone and stop short of the stair treads and seal itself.
export function weatherCourt(g,x,y,width,height,side){
  const rng=randomFrom(x+31*y);
  for(const s of sides){
    for(let j=0;j<4;j++){
      let u=x+s*width,v=y+(j-1.6)*height*.43;
      const points=[[u,v]];
      for(let k=0;k<6;k++){
        u-=s*(4+rng()*10);v+=rng()*19-9;
        points.push([u,v]);
        if(k%2===0)outline(g,[[u,v],[u-s*8,v-10],[u-s*19,v-13]],'#170f2396',1,false);
      }
      wash(g,points[0][0],points[0][1],64,32,tones[side+1]+'39');
      outline(g,points.map(([a,b])=>[a,b+1.8]),'#ddccbd6c',1.4,false);
      outline(g,points,'#120d22af',2,false);
      for(const [a,b] of points){
        for(let i=0;i<6;i++)pixel(g,a+rng()*14-7,b+rng()*6-3,1+rng()*2,1,i%2?'#1a0f27ac':'#d7b79552');
      }
    }
  }
}
