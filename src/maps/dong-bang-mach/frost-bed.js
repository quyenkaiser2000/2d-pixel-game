import {clamp} from '../../engine/pixels.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {bankField,projectY,unprojectY,rooms,scenery} from './layout.js';
import {stoneLip} from './ice-crags.js';

const unit=t=>clamp(t,0,1);
const smooth=t=>t*t*(3-2*t);

// Wind packs the snow on the lee side of each outcrop. The material below
// changes gradually at the passes, independently of the tile grid.
export function groundPalette(y){
  const near=(p,r)=>smooth(unit(1.62-Math.abs(y-p.y)/r));
  const fresh=near(rooms.entrance,550),herb=near(rooms.garden,579);
  const ore=near(rooms.mine,544),dusk=near(rooms.bats,554);
  const summit=smooth(unit((3680-y)/1150));
  return {
    herb,ore,dusk,
    red:43+19*fresh+11*ore-14*herb-13*dusk,
    green:72+16*fresh-13*ore+15*herb-29*dusk,
    blue:101+13*fresh+6*ore-19*herb-26*dusk,
    frost:.09+.12*fresh-.31*herb-.18*ore-.24*dusk+.06*summit,
    powder:unit(.87+.12*fresh-.63*herb-.44*ore-.52*dusk+.1*summit)
  };
}

// Stamp only the bases of nearby props onto the underlying rock. This is
// baked in the terrain worker; no shadow or normal sampling on live frames.
function roots(left,top,stride){
  const shadow=new Float32Array(stride*stride);
  const crystal=new Float32Array(stride*stride);
  for(const p of scenery()){
    if(p.x<left-164||p.x>left+stride*2+164)continue;
    const pine=p.sprite==='pine',rock=p.sprite==='boulder';
    const w=(pine?88:rock?67:62)*(p.scale??1)*.5,h=w*.59;
    const u=(p.x-left)*.5+w*.12,v=(projectY(p.x,p.y)-top)*.5+h*.14;
    if(v<-h||v>stride+h)continue;
    for(let j=Math.max(0,Math.ceil(v-h));j<=Math.min(stride-1,v+h);j++){
      const dy=(j-v)/h;
      for(let i=Math.max(0,Math.ceil(u-w));i<=Math.min(stride-1,u+w);i++){
        const t=1-((i-u)/w)**2-dy*dy;
        if(t<=0)continue;
        const k=j*stride+i;
        shadow[k]=Math.max(shadow[k],t*t*(pine?1:rock?.8:.45));
        // The sign tracks the strongest local source without another buffer.
        if(!pine&&!rock&&t*t>Math.abs(crystal[k]))crystal[k]=p.sprite==='ore'?-t*t:t*t;
      }
    }
  }
  return {shadow,crystal};
}

// One extra sample around each tile permits central differences even at
// the join. Relief is micro-topography only; the walk surface is unchanged.
export function frostBed(left,top,size){
  const stride=size/2+2,count=stride*stride;
  const margin=new Float32Array(count),relief=new Float32Array(count);
  const snow=new Float32Array(count),rock=new Float32Array(count);
  const {shadow,crystal}=roots(left-2,top-2,stride);
  const zones=[];
  for(let j=0;j<stride;j++){
    const y=top+2*(j-1),ground=unprojectY(left,y);
    const zone=groundPalette(ground);
    zones.push(zone);
    for(let i=0;i<stride;i++){
      const x=left+2*(i-1),k=j*stride+i;
      const m=margin[k]=bankField(x,ground);
      if(m<-6)continue;
      const fold=field((x+y*.4)/194,y/125,724);
      const slant=field((x-fold*49)/215,(y+.31*x)/76,723);
      const drift=field((x-.33*y+fold*27)/61,(y+.13*x+slant*14)/28,715);
      const chip=field(x/11,y/7,737);
      const stone=field((x+.52*y+9*slant)/35,(y-.26*x+7*drift)/17,714);
      const pack=.68*fold+.57*slant+.37*drift+.18*chip+zone.frost-.32*shadow[k]-.995;
      const cover=snow[k]=smooth(unit(3.6*pack+.36));
      // A broken shale step under the softer, continuous wind crest.
      const plane=Math.floor(stone*5+chip*.53);
      rock[k]=fold*12+slant*13+drift*18+chip*12+plane*3.4-32;
      relief[k]=fold*13+drift*6+chip*.94+(1-cover)*plane*.95+cover*5+pack*12;
    }
  }
  return {stride,margin,relief,snow,rock,shadow,crystal,zones};
}

export function paintBed(d,i,x,y,bed,k,row){
  const {stride,margin,relief,snow,rock,shadow,crystal,zones}=bed;
  const zone=zones[row],s=snow[k],m=margin[k];
  const grain=fieldNode(x,y,710);
  const fleck=grain>.986?19:grain<.022?-14:0;
  const wind=field((x+y*.22)/56,(y+.16*x+rock[k]*.29)/6,768);
  const cut=relief[k+1]-relief[k-1]+1.3*(relief[k+stride]-relief[k-stride]);
  const slope=clamp(cut*3.7,-26,22)*unit(m*.19);
  const ledge=s>.08&&s<.36?-8:s>.52&&s<.78?6:0;
  const scratch=wind>.78?9:wind<.21?-6:0;
  const tone=rock[k]+slope+fleck+ledge+scratch+grain*6-shadow[k]*(27+wind*20);
  const white=s*zone.powder*(.82+.18*wind);
  const moss=zone.herb*unit((wind+grain*.24-.67)*3.5)*(1-s);
  const violet=crystal[k]<0;
  const glint=Math.abs(crystal[k])*(.54+.46*wind);
  d[i]=zone.red+tone+41*s+70*white+9*moss+(violet?31:7)*glint;
  d[i+1]=zone.green+tone+47*s+64*white+21*moss+(violet?15:42)*glint;
  d[i+2]=zone.blue+tone+43*s+56*white-5*moss+51*glint;
  if(m<46)stoneLip(d,i,x,y,m,(margin[k+1]-margin[k-1])*.25,
    (margin[k+stride]-margin[k-stride])*.25,s*zone.powder,zone.herb,zone.ore);
}
