import {clamp,randomFrom} from '../../engine/pixels.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {bankField,cell,elevation,mapHeight,mapWidth,projectY,rooms} from './layout.js';

const unit=t=>clamp(t,0,1);
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);

// Solve each change of sign in the *same* bilinear cells as canWalk.
// Project the two ends separately, since there can be another terrace
// underneath the waterfall, on a different level from the source.
let profiles;
export function iceCliffs(){
  if(profiles)return profiles;
  const columns=Array.from({length:mapWidth/2},()=>[]);
  for(let x=0;x<mapWidth;x+=cell){
    let a=bankField(x,0),b=bankField(x+cell,0);
    for(let y=0;y<mapHeight;y+=cell){
      const c=bankField(x,y+cell),d=bankField(x+cell,y+cell);
      if(Math.min(a,b,c,d)<0&&Math.max(a,b,c,d)>=0){
        for(let i=0;i<cell;i+=2){
          const m=mix(a,b,i/cell),n=mix(c,d,i/cell);
          if((m>=0)===(n>=0))continue;
          const u=x+i,v=y+cell*m/(m-n),py=projectY(u,v);
          const column=columns[u/2];
          if(m>=0)column.push({lip:py,ground:v,base:mapHeight,width:Infinity});
          else if(column.length)column.at(-1).base=py;
        }
      }
      a=c;b=d;
    }
  }
  for(const dir of [1,-1]){
    for(let j=dir===1?0:columns.length-1;columns[j];j+=dir){
      const prev=columns[j-dir]??[];
      for(const wall of columns[j]){
        let width=0;
        for(const other of prev){
          if(Math.abs(wall.lip-other.lip)<34)width=Math.max(width,other.width+2);
        }
        wall.width=Math.min(wall.width,width);
      }
    }
  }
  for(let j=0;j<columns.length;j++)for(const wall of columns[j]){
    const x=j*2,y=wall.ground;
    // The two flanks recede towards each other. A narrow spur dissolves
    // earlier than the main mass, even under the same overhanging slab.
    const slope=clamp((bankField(x-16,y)-bankField(x+16,y))/32,-1,1);
    const wide=smooth(unit(wall.width/105));
    const length=214+elevation(x,y)*.26+132*field(x/167,y/157,746)+69*field(x/52,y/77,743);
    wall.side=slope;
    wall.reach=length*(1-.21*slope*slope)*(.62+.38*wide);
    wall.frozen=field(x/103,y/89,750)*.72+field(x/28,y/33,785)*.28;
    wall.ore=unit(1.55-Math.abs(y-rooms.mine.y)/600);
    wall.herb=unit(1.55-Math.abs(y-rooms.garden.y)/552);
  }
  return profiles=columns;
}

const beds=[],split=randomFrom(95574),offset=320;
while(beds.length<mapWidth+offset*2){
  const size=19+Math.floor(split()**1.42*81);
  const slab={left:beds.length,size,light:.14+split()*.24,right:.47+split()*.34,
    tilt:split()*.73-.41,phase:split()*59,pitch:26+split()*53,cap:6+split()*21,
    shear:split()*.25-.11,color:split()*19-9,cleft:split(),ice:split()};
  for(let i=0;i<size;i++)beds.push(slab);
}
function vein(x,y,skew,grain){
  const u=x+skew;
  return offset+u+19*(field(u/85,y/93,792)-.5)+grain*2.7+
    Math.floor(field(u/39,(y+.34*u)/18,793)*5)-2;
}

// Transverse cuts are visible on the top plane, including the far lip
// where the camera cannot see any of the cliff face.
export function stoneLip(d,i,x,y,margin,dx,dy,frost,moss,ore){
  const grain=field(x/6,y/5,784)-.5;
  const patch=field(x/69,y/41,786);
  const chip=field((x+.42*y)/25,(y-.14*x)/12,787);
  const depth=margin+grain*3.5;
  const width=9+34*unit(1.42*patch+.68*chip-.47);
  const strength=unit((width-depth)/9);
  if(!strength)return;
  const u=vein(x,y,margin*(patch-.5)*.49,grain);
  const slab=beds[Math.floor(u)],a=u-slab.left;
  const cross=(y+slab.phase+slab.tilt*a+chip*8+grain*2+slab.pitch*12)%slab.pitch;
  const joint=Math.min(a,slab.size-a,cross);
  const crack=joint<1.7?-29:joint<3?16:joint<4.6?-7:0;
  const snow=unit((frost*.44+patch*.77+chip*.49+grain*.32-.49-depth*.009)*2.65);
  const curl=depth-2-6*chip-4*patch;
  const turn=margin<1?-21:curl<-1?-4:curl<1?26:curl<3?-13:0;
  const shine=clamp(dx*15+dy*11,-21,23);
  const tone=slab.color+Math.floor(chip*6)*7+shine+grain*20+fieldNode(x,y,739)*15+
    turn+crack*(1-.52*snow);
  const damp=moss*unit((patch+grain*.34+.2*chip-.45)*3.4);
  const violet=ore*unit((chip+patch*.41-.49)*2);
  d[i]=mix(d[i],42+tone+snow*98-damp*12+violet*21,strength);
  d[i+1]=mix(d[i+1],68+tone+snow*99+damp*29-violet*12,strength);
  d[i+2]=mix(d[i+2],94+tone+snow*89+violet*24,strength);
}

export function cliffFace(d,i,x,y,wall){
  const h=y-wall.lip,depth=h/wall.reach;
  const chip=field(x/7,y/9,783)-.5;
  const drift=h*(.06+.00052*h)*wall.side;
  const flank=unit((wall.width+4+chip*3-Math.abs(drift)-h*.039)/7+unit(1-h/18));
  if(flank<=0)return;
  const u=vein(x,y,drift,chip);
  const slab=beds[Math.floor(u)],a=u-slab.left,t=a/slab.size;
  const joint=Math.min(a,slab.size-a);
  const ridges=field((u+h*slab.shear)/28,(y+.45*u)/64,798);
  const crushed=field(u/9,y/58,765);
  const cleavage=field(u/77,(y+x*.34)/38,764);
  const facet=joint<1.8?-21:t<.12?32:t<slab.light?18:t<slab.right?2:-17;
  const mineral=ridges<.29?-16:ridges<.48?-4:ridges<.75?7:19;
  const fault=y+.27*x+cleavage*22+ridges*7+chip*3;
  const seam=(fault+slab.phase+a*slab.tilt+12*slab.pitch)%slab.pitch;
  const fine=(seam<1.4?-21:seam<3?17:seam<6?4:0)*unit((crushed-.25)*3.2);
  const split=(fault+31*field(x/140,y/96,753)+420)%105;
  const shelf=(split<2?19:split<5?-30:split<10?-12:0)*unit((cleavage-.31)*3.8);
  const nose=h-slab.cap*(1-Math.abs(t-.39)*.75)-cleavage*7-chip*3;
  const turn=h<1.5?-21:nose<-4?5:nose<0?-6:nose<2?21:nose<5?-26:nose<12?-13:0;
  const speck=fieldNode(x,y,744);
  const frost=unit((wall.frozen+.29*chip+.44*crushed-.5)*3.2);
  const cap=frost*unit(1-h/(7+28*cleavage))*unit(.6+slab.ice);
  const glaze=unit((crushed+slab.ice*.25+wall.frozen*.51-.81)*3.7);
  const glass=glaze*unit(1-h/(32+184*glaze))*(.45+.4*cleavage);
  const rim=unit(1-joint/8)**2*unit((slab.cleft-.4)*2.5)*unit(1-h/175);
  const amethyst=wall.ore*(.42+slab.cleft*.58);
  const light=slab.color+facet+mineral+fine+shelf+turn+chip*17+speck*12-
    11*wall.side-18*unit(h/92)-13*depth+88*cap;
  const fog=unit((depth-.28)*.68+chip*.04);
  const cloud=field((x+.56*h)/155,y/39,745);
  const veil=unit((depth-.44)*2.8)*cloud;
  const weight=flank*smooth(unit((wall.reach-h)/83))*(1-.61*veil);
  const r=32+light*.85+49*glass+rim*44+amethyst*(19+45*rim);
  const g=55+light+106*glass+rim*78-amethyst*10+11*wall.herb;
  const b=85+light+117*glass+rim*102+amethyst*23;
  d[i]=mix(d[i],mix(r,82,fog),weight);
  d[i+1]=mix(d[i+1],mix(g,126,fog),weight);
  d[i+2]=mix(d[i+2],mix(b,168,fog),weight);
}
