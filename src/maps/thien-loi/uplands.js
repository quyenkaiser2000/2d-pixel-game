import {clamp} from '../../engine/pixels.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {cutFor,run,terrainHeightAt} from './elevation.js';
import {courts,sites} from './layout.js';

const unit=n=>clamp(n,0,1);
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);

// Exposed slate, living turf, violet mineral stain. Blend at the small
// shoulders between islands so no colour change follows a tile boundary.
const soil=[
  [ .28,.68,.14], [ .67,.41,.28], [ .14,.95,.10], [ .33,.60,.52],
  [ .92,.17,.58], [ .19,.82,.35], [ .57,.47,.40], [ .38,.74,.23],
  [ .39,.49,.65], [ .65,.34,.34], [ .84,.24,.79]
];
function climate(x,y){
  let stone=0,green=0,iris=0,total=0;
  for(let i=0;i<sites.length;i++){
    const [,cx,cy,w,h]=sites[i];
    const dx=(x-cx)/w,dy=(y-cy)/h;
    const value=Math.max(0,2.25-dx*dx-dy*dy)**2;
    if(value===0)continue;
    const c=soil[i];
    stone+=value*c[0];green+=value*c[1];iris+=value*c[2];total+=value;
  }
  return total?[stone/total,green/total,iris/total]:[.5,.55,.34];
}

// Low shelves of split basalt below the soft loam. Sample a small border
// for rake light, the face of a raised tuft and its contact shadow.
export function uplands(left,top,size,land,distance){
  const stride=size/2+6,count=stride*stride;
  const bed=new Float32Array(count),cover=new Float32Array(count);
  const treeShade=new Float32Array(count),petals=new Float32Array(count);
  const coarse=size/32+1,climateGrid=[];
  for(let j=0;j<coarse;j++)for(let i=0;i<coarse;i++)
    climateGrid.push(climate(left+32*i,top+32*j));
  const localCourts=courts.filter(([x,y,w,h])=>x+w+92>=left&&x-w-92<=left+size&&
    y+h+92>=top&&y-h-92<=top+size);
  // Pockets of open shade around each root system, not a ring of dots.
  for(const {kind,x,y,w} of land.props){
    if(!['maple','pine','dead','peak','gem'].includes(kind))continue;
    const r=w*(kind==='peak'?.69:.84),ry=r*.54;
    const u=x-left+6,v=y-top+6;
    if(u<-r||u>size+12+r||v<-ry||v>size+12+ry)continue;
    for(let j=Math.max(0,Math.floor((v-ry)/2));j<stride&&j*2<v+ry;j++){
      const a=1-((j*2-v)/ry)**2;
      for(let i=Math.max(0,Math.floor((u-r)/2));i<stride&&i*2<u+r;i++){
        const k=j*stride+i,f=a-((i*2-u)/r)**2;
        if(f<=0)continue;
        treeShade[k]=Math.max(treeShade[k],f*f);
        if(kind==='maple')petals[k]=Math.max(petals[k],f);
      }
    }
  }
  for(let j=0;j<stride;j++)for(let i=0;i<stride;i++){
    const x=left+i*2-6,y=top+j*2-6,k=i+j*stride;
    if(land.bank(x,y)<-16)continue;
    const drift=field(x/137,y/98,838)-.5;
    const ridge=field((x+y*.29)/92+drift,(y-.13*x)/46,374);
    const split=field((x+y*.46)/35,(y-x*.23)/13,375);
    const curl=field(x/16,y/9,376);
    const grit=field(x/5,y/4,377)-.5;
    bed[k]=ridge*.55+split*.3+curl*.15+grit*.084;
    const patch=field(x/96+drift*.6,y/51,738)*.56+field(x/38,y/21,739)*.44;
    cover[k]=patch*.67+curl*.23+grit*.18+treeShade[k]*.09;
  }

  return (d,a,x,y)=>{
    const i=(x-left)/2,j=(y-top)/2,k=i+3+(j+3)*stride;
    const grid=(i>>4)+(j>>4)*coarse,fx=(i&15)/16,fy=(j&15)/16;
    const sample=c=>mix(mix(climateGrid[grid][c],climateGrid[grid+1][c],fx),
      mix(climateGrid[grid+coarse][c],climateGrid[grid+coarse+1][c],fx),fy);
    const stone=sample(0),green=sample(1),violet=sample(2);
    const n=bed[k],p=cover[k],rng=fieldNode(x,y,800)-.5;
    const dist=distance(x,y);
    const wear=unit((86-dist+12*(n-.5))/36);
    const grass=unit((p+green*.17-.47)*6)*(1-wear*.93);
    const exposed=unit((n+stone*.26-.57)*6)*(1-grass*.65);
    // A low scarp has a bright top edge, a visible south-facing return
    // and a short soft shadow. Its north edge shows only reflected sky.
    const height=q=>Math.floor(bed[q]*6.5+stone*.42);
    const h=height(k),front=height(k+stride),back=height(k-stride);
    const lip=h>front?11:h<back?-14:h<height(k-2*stride)?-6:0;
    const turf=.565-green*.17;
    const root=p>=turf?(cover[k+stride]<turf?13:0):cover[k-stride]>=turf?-16:0;
    const grade=terrainHeightAt(x,y-12)-terrainHeightAt(x,y+12);
    const rake=(bed[k+stride]-bed[k-stride])*38+(bed[k+1]-bed[k-1])*22;
    const broad=field(x/208,y/121,238),vein=field((x+y*.57)/52,y/28,640);
    const damp=unit((.42-n)*4)*unit((.5-p)*5);
    const light=(h-3)*4+(broad-.5)*30+rake+lip*(.35+.65*exposed)+
      root*(1-wear)*(.48+green*.58)+rng*9-grade*.56-treeShade[k]*19-damp*11;
    const violetBed=unit((violet+.48*vein+.43*petals[k]-.47)*1.36);
    let r=52+light+8*exposed-23*grass+violetBed*22;
    let g=68+light+6*exposed+33*grass-violetBed*13+damp*5;
    let b=88+light+16*exposed-9*grass+violetBed*26+damp*10;
    // Diagonal bedding is exposed only on weathered rock. The erosion
    // line breaks up into small pockets at the transition to moist turf.
    if(exposed>.28){
      const crack=(y-x*.21+vein*13+11*n+1.7*rng+2200)%39;
      const chip=(crack<1.45?-22:crack<3?15:0)*exposed;
      r+=chip;g+=chip;b+=chip;
    }
    if(wear>0){
      const value=light*.62+(vein-.5)*26+Math.floor(4*p)*4;
      r=mix(r,70+value,wear);g=mix(g,72+value,wear);b=mix(b,91+value,wear);
    }
    let shade=0;
    for(const [cx,cy,w,h] of localCourts){
      const dx=Math.abs(x-cx-3)-w,dy=Math.abs(y-cy-6)-h;
      const edge=Math.max(dx,dy,(dx+dy+cutFor(h))*Math.SQRT1_2)-run;
      shade=Math.max(shade,smooth(unit((20-edge)/22))*(y>cy?.55:.36));
    }
    const fade=1-shade;
    d[a]=r*fade;d[a+1]=g*fade;d[a+2]=b*(1-shade*.81);
  };
}
