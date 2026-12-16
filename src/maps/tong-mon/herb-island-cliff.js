import {clamp,randomFrom} from '../../engine/pixels.js';
import {peaks} from './layout.js';
import {field} from './terrain-field.js';
import {herbSprings} from './valley-layout.js';

const peak=peaks.find(({id})=>id==='linh-duoc');
const left=peak.x-peak.rx-24,right=peak.x+peak.rx+25;
const top=peak.y-peak.ry-32,bottom=peak.y+peak.ry+36;
const depthLimit=280;
const cache=new WeakMap();
const unit=n=>clamp(n,0,1);
const mix=(a,b,t)=>a+(b-a)*t;

export function herbIslandCliff(land,x,y,w,h) {
  if(x>=right || x+w<=left || y+h<=top || y>=bottom+depthLimit) return;
  if(!cache.has(land)) cache.set(land,build(land));
  return cache.get(land);
}

export function herbCliffLip(land,x) {
  return herbIslandCliff(land,x,top,1,1)?.lipAt(x);
}

function mossCover(x,y) {
  const curl=field(x/45,y/33,146);
  return field((x+y*.24)/64,(y-x*.12)/36,147)*.66+curl*.34;
}

// Project the same joint through the weathered cap and down the wall.
// The vertical displacement is zero at the lip, even on a steep bank.
function displacedX(x,y,drift) {
  const u=x+drift;
  const bend=field(u/49,y/53,152)-.5;
  const chip=field(u/9,y/16,151)-.5;
  const step=Math.floor(field(u/34,(y+u*.38)/14,150)*5)-2;
  return u-left+bend*17+chip*4+step*.89;
}

function surface(data,i,x,y,margin,weather,grain) {
  const bed=field((x+y*.32)/33,(y-x*.16)/15,148);
  const grit=field(x/4,y/5,149)-.5;
  const patch=mossCover(x,y)+grit*.10;
  const roll=field((x-y*.32)/126,y/66,158);
  const basin=field((x+y*.6)/74,(y-x*.12)/35,159);
  const light=weather[4]*.48+roll*15+(basin-.5)*30+grit*10+grain*1.25;
  // Small turf banks run across the slope. The top catches warm light,
  // the roots form a dark edge where the turf gives way to damp loam.
  const sprig=field((x+y*.48)/7,y/3.2,172);
  const fold=bed*.49+basin*.28+roll*.23+grit*.12+(sprig-.5)*.13;
  const lip=fold>.68?15:fold>.55?7:fold>.518?14:fold>.47?-10:fold>.34?-3:-11;
  const soil=unit((.57-fold-.15*patch)*6);
  const shade=unit((patch-.44)*3+.23*(.5-roll));
  const sun=unit((roll+.49*basin-.47)*1.4)*(1-shade*.52);
  const fleck=sprig>.78?9:sprig<.26?-7:0;
  const value=light+lip+fleck;
  let r=52+value+sun*32+soil*22-shade*18;
  let g=94+value+sun*24+shade*8-soil*9;
  let b=67+value*.72+shade*17-sun*21-soil*7;
  if(margin<50) {
    const flake=field((x+y*.33)/17,(y-x*.18)/8,156);
    const broken=field(x/55,y/28,155);
    const chip=field(x/3,y/2,166);
    const reach=4+unit(1.53*broken+.69*flake-patch*.55-.51)*34;
    const d=margin-3*grit+grain*.28;
    const bare=unit((reach-d+chip*4)/5);
    if(bare) {
      const dip=(field(x/96,y/67,167)-.55)*1.25;
      const local=displacedX(x,y,dip*margin);
      const block=profiles[clamp(Math.floor(local),0,profiles.length-1)];
      const t=unit((local-block.origin)/block.width);
      const joint=Math.min(t,1-t)*block.width;
      // Expose broken slabs between patches of thin soil. Smaller transverse
      // splits die out in the hollows instead of dividing the entire rim.
      const seam=(y+x*.19+8*flake+6*grit+block.offset)%block.pitch;
      const cracked=joint<1.25 || (seam<1.5 && flake>.31);
      const secondary=unit((flake-.37)*5)*unit((d-3)/5);
      const hairline=Math.abs(t-.56+.34*flake)*block.width;
      const relief=cracked?-36:joint<2.6?21:t>.82?-15:0;
      const cut=relief+secondary*(hairline<.7?-19:hairline<1.7?8:0);
      const ledge=d-(2.3+flake*5+bed*4);
      const edge=d<.7?-22:d<2.2?16:ledge<-2?-8:ledge<0?-19:ledge<1.5?15:0;
      const lichen=unit((patch+.44*flake+.26*chip-.82)*6);
      const chalk=light*.67+cut+edge+block.tone+Math.floor(flake*5)*7+grain*1.55+chip*7;
      r=mix(r,83+chalk-32*lichen,bare);
      g=mix(g,102+chalk+3*lichen,bare);
      b=mix(b,97+chalk-39*lichen,bare);
    }
  }
  data[i]=r;
  data[i+1]=g;
  data[i+2]=b;
}

function rockColumns(land) {
  const columns=[];
  for(let x=left;x<right;x++) {
    const spans=[];
    for(let y=top;y<bottom;y+=4) {
      if(land.biomeAt(x,y)!==3 || land.marginAt(x,y)<=0 || land.marginAt(x,y+4)>0) continue;
      let lip=y+1;
      while(land.marginAt(x,lip)>0) lip++;
      // Stop at closer banks instead of painting a curtain over a neighbor.
      let back=lip+depthLimit;
      for(let v=lip+4;v<back;v+=4) {
        if(land.marginAt(x,v)<=0) continue;
        back=v;
        while(back>lip && land.marginAt(x,back-1)>0) back--;
        break;
      }
      const shoulder=field(x/84,lip/123,171);
      const toe=field(x/32,lip/37,172);
      const seam=field(x/8,lip/23,173);
      const reach=(142+shoulder*89+toe*41+seam*8)*(1-.38*((x-peak.x)/peak.rx)**2);
      const wetness=mossCover(x,lip-4);
      const fringe=(wetness-.42)*24+(field(x/5,lip/7,168)-.43)*12;
      spans.push({lip,back,distance:Infinity,reach,wetness,fringe});
    }
    columns.push(spans);
  }
  for(const side of [1,-1]) {
    for(let i=side>0?0:columns.length-1;columns[i];i+=side) {
      for(const span of columns[i]) {
        const previous=columns[i-side]?.find(candidate=>Math.abs(candidate.lip-span.lip)<65);
        span.distance=Math.min(span.distance,previous?previous.distance+1:0);
      }
    }
  }
  return columns;
}

function reliefProfiles() {
  const random=randomFrom(734091),result=[];
  while(result.length<right-left) {
    const width=17+Math.floor(random()*43);
    const rock={
      origin:result.length,width,tilt:random()*.41-.27,pitch:19+random()*26,
      offset:random()*61,light:random()*.26+.19,returnAt:.61+random()*.23,
      strike:(random()-.5)*.21,tone:random()*22-11,overhang:random()*17+5
    };
    for(let i=0;i<width;i++) result.push(rock);
  }
  return result;
}

const profiles=reliefProfiles();

function build(land) {
  const columns=rockColumns(land),random=randomFrom(734091);
  const lipAt=x=>columns[Math.floor(x)-left]?.at(-1)?.lip;

  function face(data,i,x,y,weather,grain) {
    const spans=columns[Math.floor(x)-left];
    if(!spans?.length) return false;
    for(const {lip,back,distance,reach,wetness,fringe} of spans) {
      if(y<lip || y>=back) continue;
      const h=y-lip,side=(x-peak.x)/peak.rx;
      const drift=side*h*(.055+h*.00112);
      // The silhouette belongs to the supporting bank. A fold tilted under a
      // shorter neighbor cannot reappear as a disconnected shard in the fog.
      const taper=unit((distance-Math.abs(drift)+6)/9+.35*unit(1-h/18));
      const mist=h*.00165+weather[3]*h/485;
      const recess=unit((y-back+42)/42)*unit(h/57)*.58;
      const fade=unit((reach-h)/60);
      const opacity=(1-unit(mist+recess))*taper*fade;
      if(!opacity) {
        for(let c=0;c<3;c++) data[i+c]=weather[c]+grain*.42;
        return true;
      }
      const local=displacedX(x,y,drift);
      const rock=profiles[clamp(Math.floor(local),0,profiles.length-1)];
      const t=unit((local-rock.origin)/rock.width);
      const joint=Math.min(t,1-t)*rock.width;
      const u=local+left,slant=u+h*rock.strike;
      const plane=field(slant/24,(y+u*.63)/39,161);
      const splinter=field(slant/5,y/38,162);
      const fold=field(u/62,(y+u*.21)/13,163);
      const grainCut=field(x/7,y/9,164);
      // Diagonal limestone beds sweep across several spurs. Smaller cleavage
      // planes stop at the first joint and cast a narrow shadow below the cut.
      const strike=y+u*.17+fold*7+plane*6+grainCut*2+grain*.17;
      const seam=(strike+rock.offset+rock.tilt*(local-rock.origin))%rock.pitch;
      const crack=(seam<1.3?-27:seam<2.7?16:0)*unit((splinter-.32)*4);
      const bed=(strike+14*field(u/121,y/95,160))%66;
      const breakage=unit((plane+fold*.38-.38)*2.4);
      const ledge=(bed<1.4?17:bed<3?-31:bed<7?-13:0)*breakage;
      const ridge=joint<1.4?-30:t<.08?-12:t<.145?26:t<rock.light?14:t<rock.returnAt?1:-18;
      const facet=plane>.71?18:plane>.55?7:plane>.36?-2:-15;
      const fracture=splinter<.14?-18:splinter>.79?17:0;
      const cap=h-rock.overhang*(1-Math.abs(t-.46))-fold*6-grainCut*2;
      const undercut=h<2?-24:cap<-5?6:cap<-1?-7:cap<0?17:cap<3?-27:cap<9?-14:0;
      const light=rock.tone+ridge+ledge+crack+fracture+facet+undercut+grain*3-
        12*side+Math.floor(grainCut*5)*3-5-23*unit(h/125)-16*(1-fade);
      // Fern-green dampness follows cracks, breaking into small patinas on
      // sunny rock. Calcite catches the sky only along wet, open fractures.
      const wet=wetness+grainCut*.21+splinter*.22+grain*.017;
      const moss=unit((wet-.64)*7)*unit(1-h/(24+fold*49));
      const seep=unit((wet-.78)*6)*unit(1-h/119);
      const vein=Math.min(Math.abs(joint-1.8),seam<10 && t<.37?Math.abs(joint-.97*seam)+.5:12);
      const jade=seep*((vein<.72 && splinter>.39?.84:0)+unit(1-vein/7)*.26);
      const clump=unit((fringe-h+grain+2*grainCut)*.67);
      const leaves=Math.floor(grainCut*6)*8+grain*4-h*1.85;
      const r=mix(57+light+5*moss+64*jade,56+leaves,clump);
      const g=mix(81+light+32*moss+109*jade,95+leaves,clump);
      const b=mix(88+light*.91-24*moss+85*jade,52+leaves*.6,clump);
      data[i]=mix(weather[0]+grain*.42,r,opacity);
      data[i+1]=mix(weather[1]+grain*.42,g,opacity);
      data[i+2]=mix(weather[2]+grain*.42,b,opacity);
      return true;
    }
    return false;
  }

  // An outcrop is either an extension of the top surface or a lower shelf
  // following the dip of the rock. Use the actual bank to clip both kinds.
  const openAt=x=>!herbSprings.some(([u,width])=>Math.abs(x-u)<width*.5+6);
  const shelves=[],roots=[],sprigs=[];
  for(let x=left+19;x<right-21;x+=23+Math.floor(random()*44)) {
    const lip=lipAt(x),slope=(lipAt(x+9)-lipAt(x-9))/18;
    if(lip===undefined || !(Math.abs(slope)<2) || land.nearBridge(x,lip) || !openAt(x)) continue;
    const low=random()<.44;
    const level=lip+(low?20+random()*55:random()*8-1);
    const dip=low?-.11-random()*.19:slope*.76;
    const breadth=9+random()*14,spread=2+random()*2;
    for(let n=0;n<spread;n++) {
      const center=Math.floor(x+(n%2?1:-1)*breadth*n*.51);
      const half=Math.round(n?5+random()*breadth*.63:breadth);
      const rise=10+random()*16,cap=3+random()*5;
      const y=level+(random()-.5)*11;
      const tint=(random()-.47)*23-(low?22:0);
      for(let u=center-half;u<=center+half;u++) {
        const bank=columns[u-left]?.at(-1);
        if(!bank || !openAt(u) || Math.abs(bank.lip-lip)>46) continue;
        const t=(u-center)/half;
        const corner=unit((Math.abs(t)-.48)*1.89);
        const fracture=field(u/5,y/7,153);
        const edge=y+(u-x)*dip+4*fracture+field(u/2,y/3,176)*1.9;
        const nose=Math.floor(edge+3-5*corner);
        const rear=Math.max(bank.lip-10,Math.floor(edge-cap+corner*cap*.8));
        const foot=Math.min(bank.back-1,Math.floor(nose+rise*(1-corner*.78)));
        if(rear>=nose-1 || nose>=foot || foot<bank.lip+2 || nose>bank.lip+bank.reach-48) continue;
        const facet=t<-.68?19:t<-.19?9:t<.39?0:t<.68?-13:-25;
        const lichen=unit((bank.wetness+.38*fracture-.54)*5);
        shelves.push({u,rear,nose,foot,facet,tint,lichen});
        if(low && lichen>.29 && field(u,y,177)>.69) {
          const height=Math.floor(2+4*field(u/2,nose,178));
          const side=u<center?-1:1;
          sprigs.push({u,v:nose-2,height,side});
        }
        if(n===0 && u===center && lichen>.2) roots.push([u,nose-2]);
      }
    }
  }

  // Roots hang from moist seams and from the tops of projecting shelves.
  // A leaf cluster has a single side and length. The next one can turn.
  for(let x=left+19;x<right-20;x+=18+Math.floor(random()*44)) {
    const bank=columns[x-left].at(-1);
    if(!bank || bank.wetness<.35 || land.nearBridge(x,bank.lip)) continue;
    roots.push([x,bank.lip-3]);
  }
  const vines=[];
  for(const [x,y] of roots) {
    if(!openAt(x)) continue;
    const strands=2+Math.floor(random()*4),flower=random();
    for(let n=0;n<strands;n++) {
      const length=Math.floor((n?8:24)+random()*(n?31:49));
      const phase=random()*6,lean=(random()-.5)*.42;
      let tx=x,side=1;
      for(let h=0;h<length;h++) {
        const u=Math.round(tx),v=y+h,bank=columns[u-left]?.at(-1);
        if(!bank || v>=bank.back || v<bank.lip-6 || v>bank.lip+bank.reach-45 || !openAt(u)) break;
        if(random()<.43) side=-side;
        const size=random()<.40?0:side*Math.ceil((1-h/length)*3.7*random());
        const bloom=size && h>5 && flower<.55 && random()<.21 ? (flower<.28?1:2):0;
        vines.push({u,v,size,bloom,lit:random(),alpha:1-.34*h/length});
        tx+=lean+Math.sin(phase+h*.24)*.49+(random()-.5)*.44;
      }
    }
  }

  function details(data,x,y,w,h) {
    const plot=(u,v,r,g,b,t)=>{
      if(u<x || v<y || u>=x+w || v>=y+h) return;
      const i=4*((v-y)*w+u-x);
      data[i]=mix(data[i],r,t);
      data[i+1]=mix(data[i+1],g,t);
      data[i+2]=mix(data[i+2],b,t);
    };
    for(const {u,rear,nose,foot,facet,tint,lichen} of shelves) {
      if(u<x || u>=x+w || foot<y || rear>=y+h) continue;
      for(let v=Math.max(rear,y);v<foot && v<y+h;v++) {
        const flake=field(u/3,v/4,154),depth=v-nose;
        const chip=field(u,v,179);
        const moss=unit(lichen+flake*.66+chip*.56-.69)*unit(1-depth/9);
        const shade=v===rear?-13:depth===-1?51:depth<0?24:depth===0?-23:depth<=2?-10:-5;
        const light=shade+facet*(depth<0?.46:1)+tint+Math.floor(flake*6)*4+15*(chip-.5);
        const opacity=.93*unit((foot-v)/(foot-nose));
        plot(u,v,78+light-20*moss,97+light+20*moss,100+light-38*moss,opacity);
        if(depth>=0) plot(u,v,14,34,37,unit(1-depth/6)*.34);
      }
    }
    for(const {u,v,height,side} of sprigs) {
      for(let d=0;d<height;d++) {
        const px=u+side*Math.floor(d*.6);
        plot(px+1,v-d,28,56,37,.82);
        plot(px,v-d,70+d*14,117+d*13,72+d*5,.94);
        if(d<height-2) plot(u-side*Math.floor(d*.8),v-d,108,160,82,.9);
      }
    }
    for(const {u,v,size,bloom,lit,alpha} of vines) {
      plot(u+1,v+1,19,40,39,alpha*.79);
      plot(u,v,55+lit*23,87+lit*28,62,alpha);
      if(!size) continue;
      const dir=Math.sign(size);
      const tip=u+size;
      for(let p=u+dir;p!==tip+dir;p+=dir) {
        plot(p+1,v+1,24,44,41,alpha*.86);
        plot(p,v,52+lit*31,111+lit*18,76,alpha);
        plot(p,v-1,90+lit*36,145+lit*39,86+lit*22,alpha);
      }
      plot(tip,v-2,143+lit*34,180+lit*38,111,alpha);
      if(bloom) {
        plot(tip,v,79,47,83,alpha);
        plot(tip,v-1,217,bloom===1?134:142,bloom===1?235:136,alpha);
        plot(tip+dir,v-1,255,bloom===1?198:207,bloom===1?248:162,alpha);
        plot(tip,v-2,244,223,169,alpha);
      }
    }
  }
  return {surface,face,details,lipAt};
}
