import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {altar,cell,cols,forge} from './layout.js';
import {heightAt} from './elevation.js';

const unit=t=>Math.max(0,Math.min(1,t));
const mix=(a,b,t)=>a+(b-a)*t;

// Piecewise planar folds, with the same diagonal on both sides of a tile.
function fold(x,y,seed){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,t=y-j;
  const a=fieldNode(i,j,seed),b=fieldNode(i+1,j+1,seed);
  return u>t?a*(1-u)+fieldNode(i+1,j,seed)*(u-t)+b*t:
    a*(1-t)+fieldNode(i,j+1,seed)*(t-u)+b*u;
}

// Two differently eroded beds. A spur can break straight up on the west
// and split into shelves farther east, without tracing every bend in the road.
export function ridgeHeight(x,y,d){
  const buttress=fold((x+y*.21)/211,y/154,209);
  const rib=fold((x-y*.22)/69,y/112,562);
  const chip=fold((x+y*.35)/22,y/33,951)-.5;
  const crown=unit((910-Math.abs(y-altar.y+350))/400)*unit((1200-Math.abs(x-altar.x))/340);
  const face=(d+((rib-.5)*46+(buttress-.5)*60+chip*14)*unit(d/65));
  const cap=109+buttress*101+rib*37+crown*109;
  const toe=unit(face/28),lower=unit((face-12-rib*16)/(11+buttress*20));
  const upper=unit((face-50-buttress*44)/(9+rib*34));
  const z=toe*18+lower*(32+rib*46)+upper*(cap-75)+chip*19*toe;
  return Math.min(360,Math.max(0,z));
}

// Keep each exposed lip tied to its own projected height. A tall drop from
// the rim may share a column with a second, much shorter drop at the pool.
export function ledgeDepth(north){
  // Round the flanks of spurs in the column scan. Otherwise where one
  // column misses a ledge the whole rock face can end at a vertical line.
  const drop=north.slice();
  for(let row=0;row<drop.length;row+=cols){
    for(let k=row+1;k<row+cols;k++)drop[k]=Math.min(drop[k],drop[k-1]+cell*3);
    for(let k=row+cols-2;k>=row;k--)drop[k]=Math.min(drop[k],drop[k+1]+cell*3);
  }
  for(let k=0;k<north.length;k++){
    const v=drop[k];
    if(!v)continue;
    if(v>448){drop[k]=512;continue;}
    const x=k%cols*cell,y=Math.floor(k/cols)*cell;
    drop[k]=Math.round(v+heightAt(x,y-v)-heightAt(x,y));
  }
  return drop;
}

// Shade the upturned shoulder and the sheer south face in screen space.
// The rib axis leans with the strata instead of following the grid.
export function shadeRock(data,o,z,k,n,x,y,planY,d,drop,level){
  const h=z[k],dx=(z[k+1]-z[k-1])*.25,dy=(z[k+n]-z[k-n])*.25;
  const up=1+dy;
  const light=(.71*up+.62*dx+.38*dy)/Math.sqrt(.06+up*up+dx*dx+dy*dy);
  const peak=4*h-z[k+2]-z[k-2]-z[k+2*n]-z[k-2*n];
  const hollow=(z[k-9]+z[k+9]+z[k-9*n]+z[k+9*n])*.25-h;
  const shadow=unit((z[k-8*n-8]-h-10)/23);
  const grain=fieldNode(x,y,480)-.5;
  const chip=fold(x/12,y/10,730)-.5;
  const dip=fold((x+.34*y)/131,y/93,520)-.5;
  const axis=x+.119*y+dip*22+chip*2;
  const rib=fold(axis/47,y/139,516),vein=fold(axis/17,y/67,212);
  const bed=fold((x-y*.23)/78,(y-.29*x+dip*42+chip*3)/27,963);
  const joint=Math.abs(vein-.5);
  const crack=joint<.023?-20:joint<.057&&vein>.5?14:0;
  const seam=bed<.34?-12:bed<.39?10:0;
  const cleft=unit((.38-rib)*4);
  const flake=Math.floor(rib*6)*6+Math.floor(vein*6)*3-22+chip*12+grain*7;
  const edge=unit((peak-1)/6)*(.5+.5*light);
  const cut=unit(.17-dy);
  const relief=light*36+edge*42-shadow*21-Math.max(-11,Math.min(19,hollow*1.5));
  let tone=relief+flake+(crack+seam)*(.28+.72*cut)-cleft*12;
  // The underside should read as a drop, never another hill rising from
  // the same edge. Feather it against side walls at the ends of each lip.
  const apron=unit((1.98*d+3-drop)/Math.max(18,.7*d))*unit((360+dip*144-drop)/114);
  const depth=unit(drop/222);
  const bevel=unit((rib-.4)*5)*unit((.53-vein)*5)*22;
  const face=(30+flake*1.5+crack+seam*.72+bevel-cleft*24)*(1-.45*depth)-19-25*depth;
  tone=mix(tone,face,apron);
  const wet=unit((rib+chip*.23-dip*.56-.65)*4);
  const moss=unit((bed*.35+wet*.7+grain*.28-.49)*2.1)*unit(up*1.7)*(1-.77*apron);
  const rim=unit((14+chip*7-d)/7);
  tone+=rim*(apron*38-14+chip*12);
  const warm=unit((784-Math.hypot(x-forge[1],planY-forge[2]))/362);
  const quartz=unit((.026-joint)*48)*unit((dip+bed*.39-.53)*7);
  const shade=Math.max(-34,Math.min(83,tone));
  let r=40+shade*.92+warm*29+level*7-moss*7+quartz*29;
  let g=55+shade+warm*2+level*6+moss*19+quartz*60;
  let b=72+shade*1.09-warm*18-level*8-moss*12+quartz*46;
  // Wind pools in the deep cuts. Break up the distant ridges with
  // horizontal mist, fading small fractures before the large rock masses.
  const far=unit((d-103+dip*85)/214),veil=Math.max(far,apron*depth*.82);
  if(veil>0){
    const cloud=field(x/137+dip*.24,y/27,156);
    const haze=(cloud-.5)*33+dip*34+grain*3;
    const floor=unit((d-261)/196);
    r=mix(r,27+haze*.7+floor*10,veil*.89);
    g=mix(g,56+haze+floor*21,veil*.89);
    b=mix(b,76+haze+floor*25,veil*.89);
  }
  data[o]=r;data[o+1]=g;data[o+2]=b;
}
