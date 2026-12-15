import {clamp,randomFrom} from '../../engine/pixels.js';
import {swordPlaza} from './island-layout.js';
import {peaks} from './layout.js';
import {swordPalette} from './van-kiem-palette.js';

const peak=peaks.find(p=>p.id==='van-kiem');
// Ice in the bright quartz veins, mixed with the silver of the weathered face.
const quartzRGB=[1,3,5].map(i=>(parseInt(swordPalette.ice.slice(i,i+2),16)+
  parseInt(swordPalette.silver.slice(i,i+2),16))/320);
const west=peak.x-peak.rx-24,east=peak.x+peak.rx+16;
const north=peak.y-peak.ry-24,south=peak.y+peak.ry+60;
const cache=new WeakMap();
const unit=x=>clamp(x,0,1);

export function swordCliff(land,noise,x,y,w,h) {
  if(x>=east || x+w<=west || y+h<=north || y>=south+340) return;
  if(!cache.has(land)) cache.set(land,build(land,noise));
  return cache.get(land);
}

function build(land,noise) {
  // Follow every exposed lip. The eastern spur and bridge can give a single
  // column several faces, each ending where the next bank crosses in front.
  const columns=[];
  for(let x=west;x<east;x++) {
    const spans=[];
    let last;
    for(let y=north;y<=south+340;y+=5) {
      const rock=land.marginAt(x,y)>0;
      if(rock && last) {
        last.base=y;
        while(land.marginAt(x,last.base-1)>0) last.base--;
        last=undefined;
      }
      if(y>south && !last) break;
      if(rock && land.biomeAt(x,y)===2 && land.marginAt(x,y+5)<=0) {
        let lip=y+1;
        while(land.marginAt(x,lip)>0) lip++;
        last={lip,base:south+341};
        spans.push(last);
      }
    }
    columns.push(spans);
  }
  const first=west+columns.findIndex(c=>c.length),last=west+columns.findLastIndex(c=>c.length);
  // Measure the width of each spur independently. Tapering the entire island
  // as one silhouette would leave a vertical cut below the eastern crossing.
  for(const dir of [-1,1]) {
    for(let j=dir<0?columns.length-1:0;columns[j];j+=dir) {
      for(const span of columns[j]) {
        const adjacent=columns[j-dir]?.find(s=>Math.abs(span.lip-s.lip)<46);
        span.width=Math.min(span.width??Infinity,adjacent?adjacent.width+1:0);
      }
    }
  }

  // A thin alpine turf over blue slate. Sample along the bedding, with
  // shorter distances in the receding axis of the ground plane.
  function sward(x,y) {
    const stratum=noise((x+y*.35)/39,(y-x*.14)/18,916);
    return noise(x/78+stratum*.23,y/46,917)*.62+stratum*.38;
  }
  function surface(data,i,x,y,margin,weather,grain) {
    const chip=noise(x/7,y/4,915)-.5;
    const fold=noise((x+y*.42)/19,y/9,903);
    const cover=sward(x,y)+chip*.14;
    const moss=unit((cover-.28)*3.7);
    // Project the front edge of each low bank down the slope. Sample in
    // world space so the cast shadow continues across adjacent tiles.
    let relief=0;
    if(cover>.22 && cover<.86) {
      const level=.54+grain*.005;
      if(cover>level) {
        if(sward(x,y+2)+chip*.14<level) relief=18;
      } else if(sward(x-1,y-4)+chip*.1>level) {
        relief=-17+chip*9;
      }
    }
    const edge=cover>.65?6:cover>.63?-4:0;
    const value=weather[4]*.72+grain+chip*9+fold*12+edge+relief;
    data[i]=59+value-13*moss;
    data[i+1]=74+value+38*moss;
    data[i+2]=102+value-10*moss;
    if(margin<32) rim(data,i,x,y,margin,grain,fold);
  }

  // Blue-grey slate breaks through the turf in scattered shelves. Vary both
  // the width of the shelves and the distance moss descends over their edges.
  function rim(data,i,x,y,margin,grain,fold) {
    const patch=noise(x/45,y/27,901),chip=noise(x/6,y/5,902);
    const d=margin+(chip-.5)*4+grain*.28;
    const amount=unit((6+21*patch+5*chip-d)/8);
    if(!amount) return;
    const joint=(x*.053+y*.027+fold*.62+chip*.15)%1;
    const ledge=d-(2+patch*6+fold*3);
    const cut=joint<.07?-24:joint<.15?13:joint>.77?-9:2;
    const light=cut+grain*2+Math.floor(fold*5)*8+
      (d<1?-16:ledge<0?-8:ledge<1.5?24:ledge<3?-9:0);
    const lichen=unit((patch*.22+chip*.36+fold*.29+noise(x/13,y/9,913)*.34+d*.007-.66)*7);
    data[i]+=(52+light+lichen*5-data[i])*amount;
    data[i+1]+=(75+light+lichen*32-data[i+1])*amount;
    data[i+2]+=(108+light-lichen*19-data[i+2])*amount;
  }

  // The steep folds converge under the mountain. Thin diagonal seams of
  // pale quartz cut across the broader, darker planes of the bedrock.
  const random=randomFrom(7074),folds=[];
  while(folds.length<east-west) {
    const width=17+Math.floor(random()*41);
    const rock={left:folds.length,width,slope:random()*.46-.29,offset:random()*44,
      light:.16+random()*.27,shade:.63+random()*.23,tone:random()*16-8,
      height:143+random()*99,quartz:random()>.64,step:26+random()*32};
    for(let j=0;j<width;j++) folds.push(rock);
  }
  function face(data,i,x,y,weather,grain) {
    const spans=columns[Math.floor(x)-west];
    if(!spans) return false;
    for(const {lip,base,width} of spans) {
      if(y<lip || y>=base) continue;
      const depth=y-lip;
      for(let k=0;k<3;k++) data[i+k]=weather[k]+grain*.42;
      if(depth>296) return true;
      const side=(x-peak.x)/peak.rx;
      const drift=side*depth*(.084+depth*.0011);
      const bend=noise(x/42,y/46,904)-.5,chip=noise(x/9,y/12,905)-.5;
      const fold=noise(x/27,(y+x*.35)/15,906);
      const fault=bend*12+chip*3+Math.floor(fold*5)-2+grain*.18;
      const u=x-west+drift+fault;
      const rock=folds[clamp(Math.floor(u),0,east-west-1)];
      const t=unit((u-rock.left)/rock.width),joint=Math.min(t,1-t)*rock.width;
      const foot=rock.height*(1-.35*side*side)*(1-.21*Math.abs(t*2-1))+fault*2;
      const edge=unit((width-Math.abs(drift)+5+fault*.64)/6);
      const fog=unit(depth*(.0015+weather[3]*.0024)+.57*unit((y-base+47)/47)*unit(depth/54));
      const keel=unit((216-76*side*side+fault*1.2-depth)/62);
      const opacity=(1-fog)*edge*(.44*unit((foot+14-depth)/38)+.56*keel);
      if(!opacity) return true;
      const seam=(y+rock.offset+rock.slope*(u-rock.left)+fault*.68+fold*5)%rock.step;
      const bedding=(seam<1.3?-27:seam<2.5?19:seam<4?6:0)*unit((fold-.21)*4);
      const facet=joint<1.4?-23:t<.12?-8:t<.17?32:t<rock.light?15:t<rock.shade?0:-16;
      const fracture=noise((u-depth*.06)/5,y/31,907);
      const plane=noise((u+y*.15)/23,(y+u*.66)/31,908);
      const ledge=depth-fault*.83-(7+8*fold)*(1-Math.abs(t-.46));
      const cut=depth<1.5?-14:ledge<-5?7:ledge<0?-9:ledge<2?-22:ledge<3?15:0;
      const split=fracture<.14?-12:fracture>.78?13:0;
      const light=rock.tone+facet+bedding+cut+split+Math.floor(plane*5)*8+Math.floor(fracture*5)*5-
        25-side*8+grain*2.7-23*unit(depth/106);
      const moss=unit((noise(x/15,y/23,909)+chip*.32-.46)*7)*unit(1-depth/65);
      const vein=rock.quartz && t<.5 && fold>.36 ? Math.abs(joint-2.5-.59*Math.min(8,seam)) : 20;
      const quartz=unit(1-depth/107)*fracture*(unit(1-vein/6)*32+(vein<.79?113:0));
      data[i]+=(43+light+quartz*quartzRGB[0]-data[i])*opacity;
      data[i+1]+=(61+light+quartz*quartzRGB[1]+moss*31-data[i+1])*opacity;
      data[i+2]+=(99+light*.94+quartz*quartzRGB[2]-moss*29-data[i+2])*opacity;
      return true;
    }
    return false;
  }

  // Project shelves along the local tangent. Clip each column to its own
  // face so even the closest ledge cannot mark the opposite herb garden.
  const shelves=[],roots=[];
  for(let x=first+16;x<last-16;x+=22+Math.floor(random()*49)) {
    const mid=columns[x-west].at(-1)?.lip;
    if(!mid || land.nearBridge(x,mid) || swordPlaza.spouts.some(s=>Math.abs(s.x-x)<32)) continue;
    const slope=(columns[x-west+9].at(-1)?.lip-columns[x-west-9].at(-1)?.lip)/18;
    if(!(Math.abs(slope)<2.6)) continue;
    const y=mid+(random()<.57?-2:16+random()*22);
    for(let n=0;n<3;n++) {
      const cx=x+(n===0?0:n===1?-12:12),radius=6+Math.floor(random()*(n?7:14));
      const height=10+random()*18,level=y+random()*10,tint=random()*23-15;
      for(let px=cx-radius;px<=cx+radius;px++) {
        const span=columns[px-west]?.at(-1);
        if(!span) continue;
        const offset=(px-cx)/radius,corner=Math.max(0,Math.abs(offset)-.49);
        const axis=level+.74*slope*(px-x)+noise(px/5,mid,910)*3;
        const rear=Math.max(span.lip-9,Math.floor(axis-5+corner*5));
        const ledge=Math.floor(axis+1-corner*6);
        const foot=Math.min(span.base-1,Math.floor(ledge+height*(1-Math.abs(offset)*.63)));
        const shade=tint+(offset<-.66?14:offset<-.55?5:offset<.44?0:-15);
        if(rear<ledge && ledge<foot) shelves.push({px,rear,ledge,foot,shade});
        if(px===cx && rear<ledge && noise(px/11,ledge/7,912)>.5) {
          const length=13+Math.floor(random()*39),sway=random()*6;
          for(let k=0;k<length;k++) {
            const tx=px+Math.round(Math.sin(k*.26+sway)*1.5+k*Math.cos(sway)*.18);
            const ty=ledge+k,bank=columns[tx-west]?.at(-1);
            if(!bank || ty<bank.lip-4 || ty>=bank.base-3) break;
            const leaf=random()<.27*(1-k/length) ? (random()>.5?1:-1) : 0;
            roots.push({tx,ty,leaf});
          }
        }
      }
    }
  }
  function details(data,left,top,w,h) {
    for(const {px,rear,ledge,foot,shade} of shelves) {
      if(px<left || px>=left+w || rear>=top+h || foot<top) continue;
      for(let y=Math.max(rear,top);y<=foot && y<top+h;y++) {
        const i=4*((y-top)*w+px-left);
        const chip=noise(px,y,911);
        const plane=y===rear?-16:y===ledge-1?59:y<ledge?21:y===ledge?-19:0;
        const light=shade+plane+chip*17;
        const moss=unit((noise(px/11,y/7,912)+chip*.23-.53)*6)*unit(1-(y-ledge)/11);
        const opacity=.9*unit((foot-y)/(foot-ledge));
        data[i]+=(46+light+moss*11-data[i])*opacity;
        data[i+1]+=(67+light+moss*32-data[i+1])*opacity;
        data[i+2]+=(101+light-moss*32-data[i+2])*opacity;
      }
    }
    function dot(x,y,r,g,b) {
      if(x<left || x>=left+w || y<top || y>=top+h) return;
      const i=4*((y-top)*w+x-left);
      data[i]=r; data[i+1]=g; data[i+2]=b;
    }
    for(const {tx,ty,leaf} of roots) {
      dot(tx+1,ty+1,19,35,56);
      dot(tx,ty,79,105,96);
      if(leaf) {
        dot(tx+leaf,ty-1,61,103,73);
        dot(tx+leaf,ty,36,74,63);
        dot(tx+leaf*2,ty-1,122,157,105);
      }
    }
  }
  return {surface,face,details};
}
