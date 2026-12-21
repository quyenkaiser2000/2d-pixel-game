import {clamp,randomFrom} from '../../engine/pixels.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {cell} from './layout.js';
import {west,east,centre,crest,bank} from './spring.js';

const unit=v=>clamp(v,0,1);
const mix=(a,b,t)=>a+(b-a)*t;

// The contour is shared with the movement mask. Sweep a foreshortened disc
// along it: a fixed offset in screen Y collapses to a hairline on the flanks.
function offset(sections,i,key,radius,side){
  let edge=sections[i][key];
  for(let j=Math.max(0,i-radius);j<=Math.min(sections.length-1,i+radius);j++){
    const reach=.60*Math.sqrt(radius*radius-(i-j)**2);
    const y=sections[j][key]+side*reach;
    edge=side<0?Math.min(edge,y):Math.max(edge,y);
  }
  return edge;
}

// Position, half-span, descent along the cliff, exposed depth and lateral grade.
// Each bench splits the face below it, so the lower rock supports its whole lip.
const benches=[
  [1216,79,.45,17,-.20],[1301,60,.21,14,-.02],[1425,54,.46,10,.16],
  [1320,103,.54,23,.10],[1228,91,.86,18,-.17],[1429,68,.87,15,-.08],
  [1663,70,.32,16,-.16],[1832,95,.20,19,.06],[1973,113,.50,23,.20],
  [1801,69,.56,13,-.14],[1694,98,.76,21,.14],[1939,86,.78,16,-.20],
  [1818,77,.89,14,.08]
];

export function wallSections(heightAt){
  const project=(x,y)=>y-heightAt(x,y);
  const sections=[];
  for(let x=west;x<=east;x++){
    const top=project(x,crest(x)),foot=project(x,bank(x));
    sections.push({x,top,foot,ledges:[]});
  }
  for(const [i,s] of sections.entries()){
    const {x,top,foot}=s;
    // At the two tips the last half-cell can already be traversable.
    const taper=unit(Math.min((foot-top)/64,(Math.min(i,east-x)-cell/2)/14));
    const wet=unit((Math.abs(x-centre)-27)/12);
    const width=Math.round((19+field(x/52,top/95,135)*9)*taper*wet);
    s.back=offset(sections,i,'top',width,-1);
    s.lip=Math.min(top+(foot-top)*.15,offset(sections,i,'top',Math.round(width*.23),1));
    s.toe=Math.max(foot-(foot-top)*.26,offset(sections,i,'foot',Math.round(17*taper),-1));
    s.taper=taper;
    s.sun=(sections[Math.min(i+13,east-west)].top-sections[Math.max(i-13,0)].top)/26;
  }
  for(const [cx,w,t,depth,tilt] of benches){
    const mid=project(cx,mix(crest(cx),bank(cx),t));
    for(let x=Math.max(west,cx-w);x<=Math.min(east,cx+w);x++){
      const s=sections[x-west],u=(x-cx)/w;
      const span=Math.sqrt(1-u*u);
      const room=Math.min(1,(s.toe-s.lip)/160);
      const rough=field(x/25,mid/19,83)*11+field(x/8,mid/13,41)*4-7;
      const y=mid+tilt*(x-cx)+rough+span*depth*.56;
      const width=span*depth*room*unit(Math.min(y-s.lip,s.toe-y)/32);
      if(width>1)s.ledges.push({y,width});
    }
  }
  // In plan view and on steep shoulders two outcrops can converge.
  // Pinch the lower bench out where it would cut through the one above.
  for(const s of sections){
    s.ledges.sort((a,b)=>a.y-b.y);
    let last=s.lip;
    s.ledges=s.ledges.filter(l=>{
      l.width=Math.min(l.width,l.y-last-4);
      if(l.width<=1)return false;
      last=l.y;
      return true;
    });
  }
  return sections;
}

// Large, interlocking, weathered cuts. A single fault continues across the
// upper stone, the shaded face and its toe. Only a physical ledge resets it.
function joints(seed){
  const rand=randomFrom(seed),stones=[];
  for(let x=west-160;x<east+160;){
    const span=22+Math.floor(rand()*50);
    const stone={x,span,lit:.18+rand()*.31,shade:.6+rand()*.27,
      pitch:31+rand()*52,shift:rand()*87,tilt:rand()*.57-.28,tone:rand()*15-7};
    for(let i=0;i<span;i++)stones[x++]=stone;
  }
  return stones;
}

// Interpolate on triangles rather than soft noise cells: rock fractures
// change direction abruptly, while soil and lichen soften their edges.
function fracture(x,y,seed){
  const a=Math.floor(x),b=Math.floor(y);
  const u=x-a,v=y-b;
  const left=fieldNode(a,b,seed),right=fieldNode(a+1,b+1,seed);
  return u>v?left*(1-u)+fieldNode(a+1,b,seed)*(u-v)+right*v:
    left*(1-v)+fieldNode(a,b+1,seed)*(v-u)+right*u;
}

export function paintWall(g,sections,surface){
  const y0=Math.floor(Math.min(...sections.map(s=>s.back)))-4;
  const bottom=Math.ceil(Math.max(...sections.map(s=>s.foot)))+4;
  const width=sections.length,height=bottom-y0;
  const image=surface(width,height),ctx=image.getContext('2d');
  const pixels=ctx.createImageData(width,height),data=pixels.data;
  const rocks=joints(8264),rand=randomFrom(5214);
  for(const s of sections){
    const {x,top,foot,lip,back,toe,sun,taper}=s;
    const facing=clamp(sun,-1,1);
    const cover=field(x/63,top/49,71);
    for(let y=Math.floor(back);y<foot;y++){
      const i=((y-y0)*width+x-west)*4;
      const depth=y-lip,base=foot-y,scale=unit(depth/(foot-lip));
      let edge=lip,breadth=lip-back,shift=0;
      for(const ledge of s.ledges){
        if(y>=ledge.y-ledge.width&&ledge.y>edge){
          edge=ledge.y;breadth=ledge.width;shift+=ledge.width*.84;
        }
      }
      const coarse=fracture((x-y*.23)/61,(y+x*.35)/88,12)-.5;
      const chip=field(x/9,y/7,31)-.5,grain=rand()-.5;
      const cutPlane=fracture((x-y*.35)/25,(y+x*.64)/33,93);
      const fault=coarse*25+chip*2+(cutPlane-.5)*12;
      const strata=fracture((x+fault)/33,(y+x*.47)/15,29);
      const cut=Math.floor(strata*6)-3;
      const u=x+fault+cut*1.18+(y-1920)*.074-shift;
      const stone=rocks[Math.floor(u)];
      const t=(u-stone.x)/stone.span,joint=Math.min(t,1-t)*stone.span;
      const bed=(y+stone.shift+fault*.9+cut*.94+stone.tilt*(u-stone.x))%stone.pitch;
      const seam=(joint<1.4?-22:joint<2.6?16:0)*unit(cutPlane*2.3);
      const shelf=bed<1.5?-25:bed<3?22:bed<6?7:0;
      const split=fracture((u+y*.08)/9,(y+u*.29)/29,17);
      const plane=t<.09?-10:t<stone.lit?13:t<stone.shade?3:-12;
      const flake=split<.24?-13:split>.72?16:0;
      const mineral=stone.tone+seam+cut*6+grain*11+chip*13+coarse*24;
      const salt=field(x/18,y/14,56);
      const underRim=edge===lip;
      const d=(y-edge)/(underRim?Math.hypot(1,sun*.5):1)+chip*3+grain*1.2;
      const moss=unit((salt*.42+cover*.3+strata*.18+chip*.27+.1-.46)*5);
      // Broad directional lighting and undercuts read at normal zoom.
      const valley=unit(1-Math.abs(x-centre)/126);
      const sunlit=(1-scale*.8)*facing;
      const dark=unit(1-Math.max(0,d)/(16+Math.min(22,breadth)*1.4))*25+unit(1-base/36)*21;
      const facets=cutPlane>.72?18:cutPlane>.52?6:cutPlane>.28?-4:-14;
      const v=plane+mineral+facets+flake+shelf*(strata>.47?.95:.12)+sunlit*17-dark;
      const light=clamp(v+6-14*valley,-28,63);
      const damp=moss*unit(1-d/98);
      let r=42+light*.86-damp*5,b=66+light*.77-damp*12;
      let green=63+light+damp*22;
      const alpha=y<top?unit((y-back)/Math.max(1,top-back)*1.45+chip*.46+salt*.33-.19):1;
      // Broken highlights catch on the sunward faces of wet seams.
      if(d>6&&base>12){
        const glint=(joint>1.5&&joint<3.2&&split>.54||bed>1.5&&bed<3.5&&strata>.56)
          ?24+salt*23:grain>.47&&chip>0?19:0;
        r+=glint*.79;green+=glint;b+=glint*.97;
      }
      // The narrow exposed rock face underneath the turf is distinct from
      // its top plane, which catches the skylight from the upper left.
      const overhang=unit(breadth/6);
      if(d<14&&overhang){
        const lipHeight=4+salt*5;
        const shade=d<0?0:d<1.4?10:d<lipHeight?-17:d<lipHeight+2?-34:-16;
        const chipped=d>=0?0:d>-1.8?31:d>-4?12:0;
        const topLight=unit(-d*.64);
        const lichen=unit(moss+topLight*(salt-.26));
        const inside=underRim?0:unit((edge-y)/breadth)**3;
        const tone=mineral+shade+chipped+topLight*(33-41*inside)+facing*8+plane*.44+grain*13;
        const amount=overhang*unit((14-d)/4);
        r=mix(r,60+tone-lichen*14,amount);
        green=mix(green,80+tone+lichen*18,amount);
        b=mix(b,77+tone*.84-lichen*30,amount);
      }
      if(y>toe){
        const debris=(y-toe)/Math.max(1,foot-toe);
        const value=stone.tone+seam+chip*19+cut*5+grain*8;
        const wet=unit((debris-.38)*2+chip*.4);
        const amount=unit(debris*5);
        r=mix(r,48+value-wet*27,amount);
        green=mix(green,74+value-wet*20,amount);
        b=mix(b,74+value-wet*14,amount);
      }
      data[i]=r;data[i+1]=green;data[i+2]=b;
      data[i+3]=255*alpha*unit(taper*3);
    }
  }
  ctx.putImageData(pixels,0,0);
  g.save();
  g.imageSmoothingEnabled=false;
  g.drawImage(image,west,y0);
  g.restore();
}
