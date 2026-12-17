import {clamp,randomFrom} from '../../engine/pixels.js';
import {peaks} from './layout.js';
import {archiveGroves,archiveStones} from './tang-van-groves.js';
import {canGrowWildPlant} from './planting-layout.js';
import {field} from './terrain-field.js';

const peak=peaks.find(p=>p.id==='tang-van');
// The little western spur carries the end of the bridge from Nguyệt Đài.
const west=peak.x-peak.rx-52,east=peak.x+peak.rx+32;
const north=peak.y-peak.ry-30,south=peak.y+peak.ry+30;
const cache=new WeakMap();
const unit=v=>clamp(v,0,1);

export function archiveCliff(land,left,top,w,h) {
  if(left>=east || left+w<=west || top+h<=north || top>=south+340) return;
  if(!cache.has(land)) cache.set(land,build(land));
  return cache.get(land);
}

// The same split in the purple slate appears on the upper surface and
// continues down the cliff. Only the part below the lip tapers.
const strata=[];
{
  const random=randomFrom(47911);
  for(let start=west-90;start<east+90;) {
    const span=15+Math.floor(random()**1.4*49);
    const slab={start,span,sun:.19+random()*.24,turn:.61+random()*.29,
      tone:random()*18-9,slant:random()*.47-.31,pitch:22+random()*37,
      shift:random()*57,cap:random()*14+7,quartz:random()>.68};
    for(let i=0;i<span;i++) strata.push(slab);
    start+=span;
  }
}

function strike(x,y) {
  const fold=field(x/43,(y+x*.22)/47,739);
  const chip=field((x-y*.17)/8,y/13,740);
  const slip=field(x/36,(y-x*.31)/19,741);
  return x+(fold-.5)*15+(chip-.5)*5+Math.floor(5*slip)-2+(slip>.69?7:0);
}
const slabAt=x=>strata[Math.floor(x)-west+90];
const wetAt=(x,y)=>field((x+y*.28)/61,y/33,742)*.67+field(x/19,y/13,743)*.33;

function surface(data,i,x,y,margin,weather,grain) {
  // Jade turf breaks into islands over tilted sheets of grey-purple shale.
  // Project its raised south lip onto the lower bed, in the same light as
  // the court. Coarser shade belongs to the bank, fine grain to its surface.
  const curl=field(x/91,y/55,745);
  const grit=field((x+y*.3)/5,y/3,746)-.5;
  const shale=field((x-y*.33)/31+curl,y/13,747);
  const wet=wetAt(x,y),level=.43+(.5-shale)*.1;
  const cover=wet+.13*grit-level;
  let relief=0;
  if(Math.abs(cover)<.24) {
    if(cover>=0) {
      if(wetAt(x,y+1.6)+grit*.09<level) relief=18;
    } else if(wetAt(x-1,y-3)+grit*.09>=level) relief=-22+grit*11;
  }
  const moss=unit(.66+cover*4.5);
  const bed=curl*.44+shale*.56+grit*.10;
  const split=(y+x*.17+shale*7+curl*33+grit*2)%17;
  const seam=(split<1?-20:split<1.9?14:0)*unit((.48-wet)*6)*unit((shale+.23*grit-.33)*5);
  const light=weather[4]*.63+Math.floor(bed*6)*7+grit*14+grain*1.9-15;
  const tone=light+relief+seam+(cover>=0?6:-4);
  let r=104+tone-56*moss,g=90+tone+18*moss,b=123+tone-31*moss;
  if(margin<39) {
    const flake=field(x/11,y/6,748);
    const d=margin+grit*3+grain*.24;
    const exposed=unit((9+27*shale+7*flake-13*wet-d)/5);
    if(exposed) {
      const u=strike(x,y),slab=slabAt(u),t=(u-slab.start)/slab.span;
      const gap=Math.min(t,1-t)*slab.span;
      const cut=(y+slab.slant*u+slab.shift+grit*2+flake*6+1100)%slab.pitch;
      const edge=d<.7?-27:d<2?19:d<4?-2:0;
      const split=gap<1.25 || (cut<1.3 && flake>.3)?-32:gap<2.5?18:t>slab.turn?-13:0;
      const damp=unit((wet+flake*.38+grit*.23-.69)*5);
      const tone=light+slab.tone+edge+split+Math.floor(flake*5)*5;
      r+=(82+tone-21*damp-r)*exposed;
      g+=(84+tone+28*damp-g)*exposed;
      b+=(119+tone-19*damp-b)*exposed;
    }
  }
  data[i]=r;data[i+1]=g;data[i+2]=b;
}

// Each column can have multiple fronts around the western inlet. End a
// projection at the next bank, even where Trấn Uyên rises through the haze.
function banks(land) {
  const columns=[];
  for(let x=west;x<east;x++) {
    const spans=[];
    for(let y=north;y<south;y+=5) {
      if(land.marginAt(x,y)<=0 || land.marginAt(x,y+5)>0 || land.biomeAt(x,y)!==4) continue;
      let lip=y+1;
      while(land.marginAt(x,lip)>0) lip++;
      let stop=lip+340;
      for(let v=y+10;v<stop;v+=5) {
        if(land.marginAt(x,v)<=0) continue;
        stop=v;
        while(land.marginAt(x,stop-1)>0) stop--;
        break;
      }
      const side=(x-peak.x)/peak.rx;
      const height=154+90*field(x/73,lip/92,749)+36*field(x/31,lip/26,750);
      const reach=height*(1-.32*side**2);
      spans.push({lip,stop,side,reach,wet:wetAt(x,lip),edge:Infinity});
    }
    columns.push(spans);
  }
  for(const step of [1,-1]) {
    for(let i=step===1?0:columns.length-1;columns[i];i+=step) {
      for(const bank of columns[i]) {
        const other=columns[i-step]?.find(b=>Math.abs(b.lip-bank.lip)<50);
        bank.edge=Math.min(bank.edge,other?other.edge+1:0);
      }
    }
  }
  return columns;
}

function slate(data,i,x,y,weather,grain,{lip,stop,side,reach,wet,edge}) {
  const h=y-lip,drift=side*h*(.055+.00091*h);
  const taper=unit((edge+5-Math.abs(drift))/7+.3*unit(1-h/25));
  const mist=unit(h*(.0017+weather[3]*.0021)+.57*unit((y-stop+33)/33)*unit(h/45));
  const opacity=(1-mist)*taper*unit((reach-h)/63);
  for(let c=0;c<3;c++) data[i+c]=weather[c]+grain*.42;
  if(!opacity) return;
  const u=strike(x+drift,y),slab=slabAt(u),t=(u-slab.start)/slab.span;
  const gap=Math.min(t,1-t)*slab.span;
  const coarse=field((u+y*.28)/26,y/34,751);
  const splinter=field((u-y*.08)/5,y/27,752);
  const flake=field(x/6,y/8,753);
  // Cleavage crosses the vertical folds. Offset the finer lamination
  // at each deep joint and limit highlights to the exposed upper facets.
  const bed=field(u/58,(y-u*.34)/15,754);
  const seam=(y+slab.slant*u+slab.shift+bed*8+flake*3+grain*.3+1100)%slab.pitch;
  const cut=(seam<1.4?-31:seam<2.6?18:seam<4?6:0)*unit((splinter-.22)*4);
  const ridge=gap<1.25?-32:t<.08?-9:t<.14?23:t<slab.sun?12:t<slab.turn?0:-17;
  const facet=coarse>.74?16:coarse>.56?8:coarse>.31?-5:-16;
  const fall=h-slab.cap*(1-Math.abs(t-.4))-bed*6-flake*2;
  const shadow=h<1.6?-24:fall<-5?6:fall<-1?-9:fall<0?15:fall<3?-29:fall<6?-14:0;
  const damp=wet+flake*.21+splinter*.16+grain*.024;
  const moss=unit((damp-.59-h*(gap<3?.009:.024))*6);
  const sparkle=slab.quartz && t<.5?unit(1-Math.abs(gap-1.9))*unit((bed+splinter-.82)*3)*unit(1-h/113):0;
  const shade=slab.tone+cut+ridge+facet+shadow+Math.floor(flake*5)*3+grain*2.3-
    9-12*side-15*unit(h/128)+(splinter>.78?12:splinter<.2?-13:0);
  data[i]+=(60+shade-12*moss+sparkle*95-data[i])*opacity;
  data[i+1]+=(61+shade+27*moss+sparkle*78-data[i+1])*opacity;
  data[i+2]+=(95+shade*.95-9*moss+sparkle*112-data[i+2])*opacity;
}

function build(land) {
  const columns=banks(land);
  function face(data,i,x,y,weather,grain) {
    const spans=columns[Math.floor(x)-west];
    if(!spans) return false;
    for(const bank of spans) {
      if(y<bank.lip || y>=bank.stop) continue;
      slate(data,i,x,y,weather,grain,bank);
      return true;
    }
    return false;
  }
  return {surface,face,details:decoration(land,columns)};
}

// Horizontal plates rise just a few pixels above the soil. The lower
// return is visible only at the front, with moss spilling over one edge.
function shalePlate(dot,x,y,r,seed) {
  const slope=seed*.43-.34,cut=(seed-.5)*r;
  const height=.28+(seed*17%1)*.21;
  for(let u=-r;u<=r;u++) {
    const t=u/r;
    const back=Math.round(y+u*slope-r*Math.min(height+t*.13,.94-.91*Math.abs(t)));
    const nose=Math.round(y+u*slope+r*Math.min(.28-t*.11,.85-.83*Math.abs(t)));
    const bottom=nose+1+Math.round(r*.21*(1-t*t));
    for(let v=bottom-1;v<=bottom+1;v++) dot(x+u+2,v,20,20,43,.53);
    for(let v=back;v<=bottom;v++) {
      const lichen=u<cut && v<=nose+1 && wetAt(x+u,v)>.39;
      const chip=field((x+u)/4,v/3,752);
      const seam=r>8 && u===Math.round(cut+(y-v)*.28+chip*1.5);
      const face=t<-.56?11:t<.21?-7:t<.7?-14:-21;
      const facet=v===back?43:v===nose?16:v>nose?face-24:v<back+(nose-back)*.4?24:4;
      const tone=facet+Math.floor(chip*5)*4-11+(seam?-34:0);
      dot(x+u,v,101+tone-32*lichen,101+tone+18*lichen,129+tone-29*lichen,.92);
    }
  }
}

function tuft(dot,x,y,s,seed,bloom) {
  const rng=randomFrom(seed);
  const wind=3*rng()-1,light=field(x/33,y/18,764)>.44?18:0;
  for(let u=-s;u<=s;u++) dot(x+u+1,y+1,14,27,46,.57);
  for(let j=-2;j<=2;j++) {
    const h=Math.ceil(s*(.71+rng()*.53-Math.abs(j)*.19));
    const start=x+Math.round(j*.28*s),lean=(wind+j*1.57)*s*.18;
    for(let k=0;k<h;k++) {
      const v=k/h,u=start+Math.round(lean*v*v);
      const tone=light+Math.floor(v*3)*21+rng()*11;
      dot(u+1,y-k,22,53,63,.78);
      dot(u,y-k,32+tone,83+tone,79+tone*.7,.91);
      if(k===h-1) dot(u,y-k,106+tone,154+tone*.6,136+tone*.5,.77);
    }
  }
  if(bloom) {
    // Small sprays of pale, star-shaped orchids punctuate the damp banks.
    const n=s<5?1:3;
    for(let j=0;j<n;j++) {
      const u=x+(n===1?0:j*3-3),v=y-s+(j===1?-1:Math.floor(rng()*3));
      dot(u,v+1,98,56,139,1);
      dot(u-1,v,201,162,241,.98);dot(u+1,v,194,151,222,.95);
      dot(u,v-1,249,215,255,.96);dot(u,v,255,222,153,1);
    }
  }
}

function understory(land) {
  const rng=randomFrom(29063),patches=[],flecks=[];
  const shade=[...archiveGroves,...archiveStones].map(({x,y,footprint,size})=>({
    x,y,r:Math.round(size?44*size:footprint.rx*1.42)
  }));
  for(let row=north;row<south;row+=9) for(let col=west;col<east;col+=11) {
    const x=col+Math.floor(rng()*11),y=row+Math.floor(rng()*9);
    if(land.biomeAt(x,y)!==4 || !canGrowWildPlant(land,x,y,4)) continue;
    const wet=wetAt(x,y),density=field(x/48,y/26,762);
    // Keep bands of quieter turf between clumps and scatter only a few
    // horizontal flecks through them, following the camera foreshortening.
    if(density>.38) {
      for(let i=0;i<3;i++) flecks.push({
        x:x+Math.floor(11*rng())-5,y:y+Math.floor(7*rng())-3,
        len:1+Math.floor(4*rng()),wet:wet>.43,alpha:.18+.42*rng()
      });
    }
    const rock=wet<.44;
    if(rng()>(rock?.27:.78)*Math.max(density-.19,0)) continue;
    const s=rock?3+Math.floor(11*rng()**2):3+Math.floor(rng()*5);
    if(land.marginAt(x,y)<s+3 || (s>8 && !canGrowWildPlant(land,x,y,s))) continue;
    const seed=rng()*0x7fffffff|0;
    patches.push({x,y,s,rock,seed,bloom:wet>.53 && rng()<.16});
    if(s>=6 && rng()>.4) {
      const u=x-Math.floor(.8*s),v=y+Math.ceil(s*.49),r=Math.floor(s*.57);
      if(canGrowWildPlant(land,u,v,r)) patches.push({x:u,y:v,s:r,rock,seed:seed+1});
    }
  }
  patches.sort((a,b)=>a.y-b.y);
  return function dress(dot,left,top,w,h) {
    for(const {x,y,r} of shade) {
      if(x+r*1.3<left || x-r>left+w || y+r<top || y-r>top+h) continue;
      for(let u=-r;u<=r;u++) for(let v=-r;v<=r;v++) {
        const d=1-(u*u+v*v*4.7)/(r*r);
        if(d>0) dot(x+u+Math.floor(r*.18),y+v+2,12,18,38,d*d*.63);
      }
    }
    for(const {x,y,len,wet,alpha} of flecks) {
      for(let u=0;u<len;u++) {
        dot(x+u,y+1,29,34,51,alpha);
        dot(x+u,y,wet?120:169,wet?169:145,wet?134:174,alpha);
      }
    }
    for(const {x,y,s,rock,seed,bloom} of patches) {
      if(x<left-18 || x>left+w+18 || y<top-18 || y>top+h+18) continue;
      if(rock) shalePlate(dot,x,y,s,seed/0x7fffffff);
      else tuft(dot,x,y,s,seed,bloom);
    }
  };
}

// Lay out details once in world coordinates, then paint the slice in
// each terrain tile. A strand can drape across a tile boundary intact.
function decoration(land,columns) {
  const random=randomFrom(87201),outcrops=[],tendrils=[],petals=[];
  const dress=understory(land);
  const at=x=>columns[x-west]?.at(-1);
  for(let x=west+32;x<east-32;x+=27+Math.floor(random()*56)) {
    const bank=at(x);
    if(!bank || land.nearBridge(x,bank.lip)) continue;
    const left=at(x-9),right=at(x+9);
    if(!left || !right || Math.abs(right.lip-left.lip)>32) continue;
    const slope=(right.lip-left.lip)/24;
    const drop=random()<.46?11+random()*30:random()*5;
    const span=9+Math.floor(random()*17);
    for(const wing of [-1,1,0]) {
      const cx=x+Math.round(wing*span*.82);
      const size=wing?Math.round(span*(.33+random()*.41)):span;
      const y=bank.lip+drop+(cx-x)*slope+(wing?random()*15-5:0);
      const height=(wing?10:18)+random()*14;
      const tint=random()*19-11;
      const tilt=slope+(random()-.5)*.24;
      for(let dx=-size;dx<=size;dx++) {
        const u=cx+dx,t=dx/size,b=at(u);
        if(!b || b.lip<bank.lip-45 || land.nearBridge(u,b.lip)) continue;
        const flake=field(u/6,y/4,757);
        const plane=y+tilt*dx+(flake-.5)*4;
        const corner=Math.max(0,Math.abs(t)-.56);
        const rear=Math.max(b.lip-7,Math.round(plane-size*(.29-.53*corner)));
        const nose=Math.round(plane+size*(.15-.41*corner));
        const base=Math.min(b.stop,nose+Math.ceil(height*(1-.55*Math.abs(t))));
        if(nose<=rear || base<=nose || base>b.lip+b.reach-33) continue;
        const side=t<-.77?-13:t<-.49?18:t<.21?3:t<.68?-8:-22;
        outcrops.push({u,rear,nose,base,tint,side,wet:b.wet});
      }
    }
  }

  // Violet racemes grow from damp clefts. The stems follow gravity,
  // whereas leaf pairs spread out and shorten towards the tips.
  for(let x=west+18;x<east-18;x+=14+Math.floor(random()*29)) {
    const bank=at(x);
    if(!bank || bank.wet<.35 || land.nearBridge(x,bank.lip)) continue;
    const strength=unit((bank.wet-.31)*2.5);
    const strands=2+Math.floor(strength*4),cluster=random();
    const length=18+Math.floor(strength*(35+random()*43));
    for(let j=0;j<strands;j++) {
      const n=j?length*(.26+random()*.58):length;
      const phase=random()*6,lean=(random()-.5)*.33;
      const start=x+Math.floor(random()*11)-5;
      const root=at(start);
      if(!root) continue;
      let side=1;
      for(let h=0;h<n;h++) {
        const u=start+Math.round(h*lean+Math.sin(h*.25+phase)*1.37);
        const b=at(u),v=root.lip+h-3;
        if(!b || v>=b.stop-4 || v<b.lip-8 || v>b.lip+b.reach-38 || land.nearBridge(u,v)) break;
        const age=h/n;
        const leaf=random()<.37;
        if(leaf) side=-side;
        const spread=leaf?side*Math.ceil((1-age)*random()*3.7):0;
        const petal=cluster<.48 && j && age>.45 && random()>.28;
        tendrils.push({u,v,spread,petal,light:random()*27+age*15,alpha:1-.41*age});
      }
    }
  }

  // Petals settle in narrow windrows in the lee of each flowering tree.
  for(const {x:cx,y:cy,form,size,lean} of archiveGroves) {
    if(form==='pine') continue;
    const violet=form==='wisteria',radius=(violet?86:71)*size;
    for(let i=0;i<5;i++) {
      const x=cx+(random()-.5+lean*.24)*radius,y=cy+(random()-.5)*radius*.75;
      const rise=random()*.72-.36;
      for(let j=0;j<17;j++) {
        const t=(random()-.5)*radius;
        const u=Math.round(x+t),v=Math.round(y+rise*t+Math.sin(t*.095)*4+(random()-.5)*14);
        if(land.marginAt(u,v)<6 || land.nearBridge(u,v) || land.onRoad(u,v,2)) continue;
        petals.push({u,v,violet,side:random()>.5?1:-1,pale:random(),alpha:random()*.35+.36});
      }
    }
  }

  return function details(data,left,top,w,h) {
    function dot(x,y,r,g,b,alpha) {
      if(x<left || x>=left+w || y<top || y>=top+h) return;
      const i=4*((y-top)*w+x-left);
      data[i]+=(r-data[i])*alpha;
      data[i+1]+=(g-data[i+1])*alpha;
      data[i+2]+=(b-data[i+2])*alpha;
    }
    for(const {u,rear,nose,base,tint,side,wet} of outcrops) {
      if(u<left || u>=left+w || rear>=top+h || base<=top) continue;
      for(let y=Math.max(top,rear);y<base && y<top+h;y++) {
        const d=y-nose,chip=field(u/4,y/3,760),grain=field(u,y,761);
        const moss=unit((wet+chip*.42+grain*.28-.76)*5)*unit(1-d/9);
        const plane=y===rear?-11:d===-1?57:d<0?29:d<2?-21:d<4?-8:-3;
        const value=plane+tint+side*(d<0?.48:1)+Math.floor(chip*5)*4+grain*13-6;
        const alpha=.94*unit(1-d/(base-nose));
        dot(u,y,63+value-14*moss,69+value+27*moss,100+value-18*moss,alpha);
      }
    }
    for(const {u,v,spread,petal,light,alpha} of tendrils) {
      if(u<left-5 || u>=left+w+5 || v<top-1 || v>=top+h+2) continue;
      dot(u+1,v+1,21,24,42,alpha);
      dot(u,v,52+light,82+light,81+light,alpha);
      if(spread) {
        const dir=Math.sign(spread);
        for(let j=1;j<=Math.abs(spread);j++) {
          const x=u+j*dir,y=v-Math.floor(j*.46);
          dot(x,y+1,32,56,60,alpha);
          dot(x,y,56+light,109+light,95+light,alpha);
          dot(x,y-1,85+light,128+light,124+light,alpha);
        }
      }
      if(petal) {
        dot(u-1,v,153+light,109+light,188+light,alpha);
        dot(u,v-1,197+light,155+light,216+light,alpha);
      }
    }
    if(top<south) dress(dot,left,top,w,h);
    for(const {u,v,violet,side,pale,alpha} of petals) {
      dot(u,v+1,54,42,77,alpha);
      dot(u,v,(violet?162:214)+40*pale,124+84*pale,(violet?211:167)+40*pale,alpha);
      if(pale>.37) dot(u+side,v,246,214,235,alpha);
    }
  };
}
