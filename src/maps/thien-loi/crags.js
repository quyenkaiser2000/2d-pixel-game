import {clamp,randomFrom} from '../../engine/pixels.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {mapWidth} from './layout.js';
import {terrainHeightAt} from './elevation.js';
import {cliffColumns,moisture} from './cliff-profile.js';
import {dressCliff} from './cliff-gardens.js';

const unit=v=>clamp(v,0,1);
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);

// Each buttress has its own lit facet, cleavage angle and pitch. A broader
// inclined bed crosses several buttresses, breaking up the vertical joints.
const blocks=[],rand=randomFrom(329177);
while(blocks.length<mapWidth+448){
  const width=18+Math.floor(rand()*rand()*67+rand()*18);
  const rock={left:blocks.length,width,bright:.16+rand()*.28,shade:.56+rand()*.31,
    tilt:rand()*.56-.32,pitch:23+rand()*47,offset:rand()*87,cap:5+rand()*16,
    tone:rand()*22-11,split:rand()*.21-.12,ore:rand(),length:rand()*56-25};
  for(let i=0;i<width;i++)blocks.push(rock);
}

// Carry each cleft across the top bevel and down its face. Drift is zero
// where the planes meet. Never use tile-local randomness along the cut.
function strike(x,y,drift,chip){
  const u=x+drift;
  const bend=field(u/68,y/77,341);
  return u+211+14*(bend-.5)+chip*3.6+Math.floor(field(u/32,(y+.38*u)/15,342)*5)-2;
}

export function stoneRim(d,i,x,y,m,dx,dy){
  const chip=field(x/5,y/4,389)-.5;
  const patch=field(x/67,y/38,390);
  const flake=field((x+y*.38)/23,(y-x*.17)/11,391);
  const depth=m+chip*3;
  const width=5+31*unit(1.3*patch+.75*flake-.48);
  const weight=unit((width-depth)/9);
  if(!weight)return;
  // Vertical returns need transverse fractures too, even where the camera
  // sees the top plane alone along the northern and lateral silhouettes.
  const u=strike(x,y,m*(patch-.5)*.6,chip);
  const block=blocks[Math.floor(u)];
  const cross=(y+block.tilt*(u-block.left)+block.offset+flake*8+chip*2)%block.pitch;
  const joint=Math.min(u-block.left,block.left+block.width-u,cross);
  const cut=joint<1.15?-30:joint<2.3?17:joint<4?-6:0;
  const curl=depth-2-5*flake-2*patch;
  const lip=m<1?-18:curl<-1?-5:curl<.55?19:curl<2.4?-12:0;
  const grain=fieldNode(x,y,398);
  const light=block.tone*.63+cut+lip+Math.floor(flake*6)*7+chip*21+
    clamp(12*dx+9*dy,-14,16)+grain*16;
  const wet=moisture(x,y);
  const moss=unit((wet+.32*chip+.21*flake+.16*grain-.71)*7);
  const silver=wet>.59&&chip>.22&&flake>.59?26:0;
  d[i]=mix(d[i],54+light-moss*16+silver,weight);
  d[i+1]=mix(d[i+1],62+light+moss*29+silver,weight);
  d[i+2]=mix(d[i+2],90+light-moss*4+silver,weight);
}

function paintWall(d,i,x,v,h,s){
  // Measure the wall in projected pixels, independent of the ramp beneath
  // it. Narrow spurs recede earlier than the central mass of the island.
  const drift=h*(.047+h*.00108)*s.side;
  const grain=fieldNode(x,Math.floor(v),520)-.5;
  const chip=field(x/8,v/11,521)-.5;
  const edge=unit((s.width+4+chip*3-h*.041-Math.abs(drift))/6+.63*unit(1-h/17));
  if(!edge)return;
  const u=strike(x,v,drift,chip);
  const rock=blocks[Math.floor(u)],offset=u-rock.left,t=offset/rock.width;
  const joint=Math.min(offset,rock.width-offset);
  const keel=s.reach+rock.length-24*Math.abs(2*t-1)+chip*11;
  const depth=h/s.reach;
  // Leave wispy openings in the toe for the moving cloud layers behind it.
  const veil=depth>.38?unit((depth-.38)*2.7)*field((x+h*.7)/152,(v+x*.13)/27,528):0;
  const fade=unit((s.reach-h)/65);
  const opacity=edge*smooth(fade)*(.36+.64*smooth(unit((keel-h)/68)))*(1-.54*veil*veil);
  if(!opacity)return;

  const slant=u+rock.split*h;
  const plane=field(slant/28,(v+u*.79)/39,522);
  const split=field(slant/6,v/39,523);
  const fold=field(u/52,(v+x*.26)/19,524);
  const bed=v+.18*x+11*fold+plane*5+chip*3+grain*.9;
  const seam=(bed+rock.offset+offset*rock.tilt)%rock.pitch;
  const cleft=(seam<1.4?-23:seam<2.5?18:seam<4?5:0)*unit((split-.21)*3);
  const strata=(bed+field(x/122,v/95,525)*29)%83;
  const slab=(strata<1.7?22:strata<4?-29:strata<9?-11:0)*unit((fold-.42)*3.7);
  const ridge=joint<1.3?-27:t<.084?-9:t<.14?32:t<rock.bright?17:t<rock.shade?0:-17;
  const facet=plane>.72?19:plane>.54?8:plane>.34?-2:-13;
  const crack=split<.18?-16:split>.79?10:0;
  const cap=h-rock.cap*(1-Math.abs(t-.46))-fold*4-chip*3;
  const cut=h<2?-21:cap<-4?5:cap<0?-6:cap<1.4?21:cap<4?-25:cap<10?-12:0;
  const flake=field((x+v*.4)/12,v/7,527);
  const light=rock.tone+ridge+slab+facet+cleft+crack+cut+grain*12+chip*19+
    (flake>.72?11:flake<.29?-8:0)-11*s.side-18*unit(h/106)-18*depth;
  const damp=unit((s.wet+chip*.24+split*.23-.58)*6)*unit(1-h/(24+fold*56));
  const leaves=unit((s.wet+.46*chip+.22*split-.66)*6)*unit(1-h/19);
  let r=52+light-damp*8-9*leaves;
  let g=59+light+damp*23+32*leaves;
  let b=96+light*.94-damp*10+7*leaves;

  // Charged quartz grows in selected joints. Branches turn along bedding,
  // with a pale core and a wider indigo reflection in the adjacent stone.
  if(rock.ore>.53&&s.clear&&h<166){
    const pressure=unit((field(x/94,v/87,526)+.25*split-.48)*4);
    const power=pressure*unit((h-4)/22)*unit((166-h)/67);
    const spine=1.4+4*fold+Math.min(seam,8)*.29;
    const branch=seam>2&&seam<rock.pitch*.56?Math.abs(offset-1.31*seam)+.25:30;
    const vein=Math.min(Math.abs(offset-spine),branch);
    const core=vein<.64?1:vein<1.4?.35:0;
    const glow=unit(1-vein/10)**2;
    r+=(109*core+40*glow)*power;
    g+=(134*core+39*glow)*power;
    b+=(185*core+92*glow)*power;
  }
  const haze=unit((depth-.25)*.73+chip*.05+veil*.18);
  d[i]=mix(r,89,haze);
  d[i+1]=mix(g,109,haze);
  d[i+2]=mix(b,162,haze);
  d[i+3]=255*opacity;
}

export function cliffFaces(data,left,top,size){
  const columns=cliffColumns();
  let exposed=false;
  for(let x=Math.max(0,left);x<Math.min(left+size,columns.length);x++){
    for(const s of columns[x]){
      const start=Math.max(s.lip,top),end=Math.min(s.base,s.lip+s.reach,top+size);
      if(start-10>=end)continue;
      exposed=true;
      let i=4*((start-top)*size+x-left);
      for(let y=start;y<end;y++,i+=4*size){
        const h=y-s.lip+s.lift-terrainHeightAt(x,y);
        if(h>=s.reach)break;
        paintWall(data,i,x,s.lip+h,h,s);
      }
    }
  }
  if(exposed)dressCliff(data,left,top,size,columns);
}
