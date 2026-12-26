import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {altar,forge,tomb,pool,valley,forest,plans,roadRadius} from './layout.js';
import {heightAt,rise} from './elevation.js';

const unit=x=>Math.min(1,Math.max(0,x));
const mix=(a,b,t)=>a+(b-a)*t;
const breakLine=p=>Math.floor(p*6);
function influence(x,y,cx,cy,rx,ry){
  const u=(x-cx)/rx,v=(y-cy)/ry;
  return unit((1-u*u-v*v)*1.7);
}

// Micro-relief affects material and light only. It never moves a foot, the
// lower edge of a stair, or a spot selected on the navigation grid.
export function soil(left,top,n,bleed,lift,props){
  const count=n*n,rock=new Float32Array(count),cover=new Float32Array(count);
  const shade=new Float32Array(count),wash=new Float32Array(count);
  const x0=left-bleed*2,y0=top-bleed*2;
  // Cast connected patches under vegetation and the feet of the monuments.
  for(const p of props){
    const radius=p.w?p.w*.43:p.kind==='tablet'?54:p.kind==='grave'?34:0;
    if(!radius)continue;
    const u=(p.x-x0+radius*.16)*.5,v=(p.y-heightAt(p.x,p.y)-y0+radius*.05)*.5;
    const w=radius*.5,h=radius*.26;
    if(u< -w||v< -h||u-w>=n||v-h>=n)continue;
    for(let j=Math.max(0,Math.ceil(v-h));j<=Math.min(n-1,v+h);j++){
      const sy=1-((j-v)/h)**2;
      for(let i=Math.max(0,Math.ceil(u-w));i<=Math.min(n-1,u+w);i++){
        const f=sy-((i-u)/w)**2;
        if(f<=0)continue;
        const k=j*n+i;
        shade[k]=Math.max(shade[k],f*f*(p.w?.62:1));
        if(p.kind==='ember')wash[k]=Math.max(wash[k],f);
      }
    }
  }
  // Court fronts cast a short, dark shadow under the projecting sill.
  for(const [x,y,w,h,c] of plans){
    const u=x-x0+5,v=y-heightAt(x,y)-y0+14;
    if(u+w< -30||v+h< -30||u-w>n*2+30||v-h>n*2+30)continue;
    for(let j=Math.max(0,Math.floor((v-h-24)/2));j<n&&2*j<v+h+24;j++){
      const b=Math.abs(2*j-v)-h;
      for(let i=Math.max(0,Math.floor((u-w-24)/2));i<n&&2*i<u+w+24;i++){
        const a=Math.abs(2*i-u)-w,dist=Math.max(a,b,(a+c)*.5+b);
        const k=j*n+i;
        shade[k]=Math.max(shade[k],unit((20-dist)/21)*1.24);
      }
    }
  }
  for(let j=bleed-2;j<n-bleed+2;j++)for(let i=bleed-2;i<n-bleed+2;i++){
    const k=j*n+i,x=x0+2*i,y=y0+2*j+lift[k];
    const wind=field(x/137,y/91,166)-.5;
    const seam=field((x-.41*y)/65,(y+.23*x)/22+wind*.92,101);
    const crust=field((x+.38*y)/33,(y-.25*x)/13,113);
    const grit=field(x/7,y/5,67)-.5;
    rock[k]=seam*.51+crust*.26+wind*.26+grit*.104;
    cover[k]=field(x/84+wind,y/55,501)*.59+field(x/18,y/11,505)*.33+grit*.22;
  }

  return (d,o,k,x,y,m,road,shore,back)=>{
    const level=lift[k]/rise,grain=fieldNode(x,y,940)-.5;
    const bed=rock[k],cluster=cover[k],canopy=shade[k];
    const broad=field(x/166,y/106,97)-.5;
    const shift=broad*88+(bed-.4)*42;
    const rust=influence(x+shift,y,valley[1],valley[2],1060,686);
    const coal=influence(x,y+shift,forge[1],forge[2],788,574);
    const shrine=influence(x,y+shift,tomb[1],tomb[2],819,816);
    const spray=influence(x+shift,y,pool.x,pool.y,1034,658);
    const grove=influence(x,y+shift,forest[1],forest[2],1200,763);
    const arena=influence(x+shift,y,altar.x,altar.y,1006,694);
    const wear=unit((roadRadius+41-road+16*(cluster-.46))/36);
    const talus=unit((59-m+shift*.27)/54);
    const exposed=unit((bed+talus*.16+arena*.32-.43)*6);
    const moss=unit((cluster+.12*grove+.08*spray-.399)*5)*
      (1-wear)*(1-.88*coal)*(1-.85*rust)*(1-.85*arena)*(1-.8*exposed);
    const damp=unit((shore+94)/83)+spray*.35;
    const flakes=(rock[k+n]-rock[k-n])*32+(rock[k+1]-rock[k-1])*21;
    const edge=(breakLine(rock[k+n])-breakLine(rock[k-n]))*7+
      (breakLine(rock[k+1])-breakLine(rock[k-1]))*4;
    const slope=(lift[k+5]-lift[k-5])*2+(lift[k+n*5]-lift[k-n*5])*1.5;
    const light=unit((slope+16)/32)*25-12;
    const tuft=(cover[k+n]+cover[k+1]-cover[k-n]-cover[k-1])*moss*26;
    const occlusion=unit((78-m)/76)*(back<6?29:11)+canopy*32+13*damp;
    const roadShade=unit(1-Math.abs(road-roadRadius-3)/13)*27;
    const tone=broad*33+Math.floor((bed-.32)*13)*2.6+flakes+edge*exposed+
      light+tuft+grain*8-occlusion-roadShade;
    // Iron-rich scree in the grave valley, charcoal by the forge,
    // pale green slate beneath the steles and wet schist by the spring.
    const ember=wash[k]*(.7+cluster);
    let r=49+level*10+rust*35+coal*12+shrine*16+ember*32-11*spray;
    let g=63+level*6+rust*3-coal*24-shrine*9+grove*8+5*spray;
    let b=78-level*10-rust*16-coal*35+shrine*15+grove*3+spray*2-ember*18;
    const chips=unit(talus*.53+wear*.74);
    r=mix(r,84+rust*14,chips);
    g=mix(g,81+rust*4,chips);
    b=mix(b,83-rust*9,chips);
    const mineral=field((x-.31*y)/32,(y+.22*x)/14,911);
    const split=exposed*(mineral<.21?-15:mineral<.255?10:0);
    const ochre=cluster*16+bed*11;
    r+=split+exposed*4+moss*(ochre-25)+tone;
    g+=split+exposed*7+moss*(ochre+8)+tone;
    b+=split+exposed*12+moss*(ochre-21)+tone;
    if(arena>0){
      const slate=light+tone*.63+Math.floor(mineral*6)*3-7;
      r=mix(r,49+slate,arena);g=mix(g,61+slate,arena);b=mix(b,79+slate,arena);
    }
    d[o]=r;d[o+1]=g;d[o+2]=b;
  };
}
