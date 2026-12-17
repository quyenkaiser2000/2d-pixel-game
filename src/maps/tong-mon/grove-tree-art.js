import {canvas,clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';

const warmBark=['#21252b','#3c2f30','#583d34','#805941','#ab7e53','#d7ae71'];
const moss=['#142c31','#193e3c','#205448','#598842','#80a452','#aac371'];
const cached=new WeakMap();

export function dab(g,x,y,w,h,c) {
  g.fillStyle=c;
  g.fillRect(Math.round(x*2)/2,Math.round(y*2)/2,Math.round(w*2)/2,Math.round(h*2)/2);
}

// Smooth tapered wood with continuous, twisting bands of light. Interpolate
// the radii too, so forks meet the parent branch without a hard seam.
export function wood(g,knots,rear=false,bark=warmBark) {
  const path=[];
  for(let i=0;i<knots.length-1;i++) {
    const a=knots[i-1]??knots[i],b=knots[i],c=knots[i+1],d=knots[i+2]??c;
    for(let k=0;k<5;k++) {
      const t=k/5;
      path.push(b.map((v,j)=>v+t*.5*(c[j]-a[j]+t*(2*a[j]-5*v+4*c[j]-d[j]+t*(3*v-a[j]-3*c[j]+d[j])))));
    }
  }
  path.push(knots.at(-1));
  const cross=path.map(([x,y,r],i)=>{
    const a=path[i-1]??path[i],b=path[i+1]??path[i],dx=b[0]-a[0],dy=b[1]-a[1];
    const scale=r/(Math.hypot(dx,dy)||1);
    return [x,y,dy*scale,-dx*scale];
  });
  const edge=t=>cross.map(([x,y,nx,ny],i)=>{
    const s=t+(.98-t*t)*(.19*Math.sin(i*.48)+.08*Math.sin(i*1.13));
    return [x+nx*s,y+ny*s];
  });
  const strip=(l,r,tone)=>polygon(g,bark[tone],[...edge(l),...edge(r).reverse()]);
  strip(-1,1,0);
  strip(-.87,.76,1);
  strip(-.77,.35,rear?2:3);
  strip(-.28,.13,rear?1:2);
  if(!rear) {
    strip(-.67,-.49,4);
    strip(.3,.5,2);
  }
  if(!rear && knots[0][2]>=2) {
    // Interrupted grain follows the direction of growth around each bend.
    for(let j=1;j<cross.length-1;j++) {
      const [x,y,nx,ny]=cross[j];
      if(nx*nx+ny*ny<1.5) break;
      for(let k=0;k<3;k++) {
        const wave=Math.sin(j*7.61+k*4.1+x*.41);
        const t=(k-1)*.46+wave*.22;
        const [u,v,a,b]=cross[j+1];
        const tone=k===0?(wave<-.23?5:2):k===1?1:3;
        const end=t+.06;
        polygon(g,bark[tone],[[x+nx*t,y+ny*t],[x+nx*(t+.14),y+ny*(t+.14)],
          [u+a*end,v+b*end]]);
      }
    }
  }
}

export function rootFan(g,stem,rand,bark=warmBark) {
  const [sx,sy,r]=stem[1];
  for(const [dx,z,weight] of [[-19,1,.85],[17,2,.8],[11,-5,.64],[-13,-4,.62],[-4,-6,.5]]) {
    // The roots start as narrow ridges along the same leaning leader.
    const u=rand()*.40+.45;
    wood(g,[[sx*u,sy*u,.25],[sx*.28+dx*.17,5,r*weight],
      [dx*.44,1+z*.42,r*weight*.62],[dx*.75,z+1,r*weight*.35],[dx,z,.28]],false,bark);
  }
  for(const side of [-1,1]) {
    for(let i=0;i<22;i++) {
      const x=side*(6+rand()*10),y=rand()*4-4+.18*Math.abs(x);
      const j=Math.floor(rand()*3);
      dab(g,x,y,2,1.5,moss[j]);
      dab(g,x-.5,y+1,1.5,1,moss[j+2]);
    }
  }
}

function rockBed(g,rand,[dark,face,rim]) {
  ellipse(g,'#111d2482',1,-1,23,6);
  for(let j=0;j<9;j++) {
    const x=(rand()-.5)*42,y=5-rand()*6,r=1+rand()*5;
    polygon(g,dark,[[x-r,y],[x-r*.4,y+r],[x+r*.7,y+r*.8],[x+r,y],[x,y-r*.36]]);
    polygon(g,face,[[x-r,y],[x-r*.4,y+r],[x+r*.7,y+r*.8],[x,y+r*.4]]);
    dab(g,x-r*.48,y+r,r*.72,.9,rim);
  }
}

// Dark horizontal shelves with broken, upturned needle edges. In the
// flowering crowns the same light falls on separate rounded sprays.
function fan(g,form,{x,y,r},rear,rand) {
  const {aspect,shades,needle,flower}=form,h=r*aspect;
  const tilt=(rand()-.5)*.49;
  const bank=[];
  for(let i=0;i<8;i++) {
    const t=(i%4)/3,u=t*1.55-.78+(rand()-.5)*.31;
    const v=(i<4?-.25:.36)+(rand()-.5)*.46-.45*u*u+tilt*u;
    const w=r*(.33+rand()*.18)*(1-.17*Math.abs(u));
    const depth=h*(.48+rand()*.37);
    const px=x+u*r,py=y+v*h;
    const light=(i<4?0:2)+(u<.3?1:0)+(rear?0:1);
    bank.push({px,py,w,depth,light});
    g.fillStyle=shades[0];
    g.beginPath();
    g.ellipse(px,py-.8,w,depth,0,0,Math.PI*2);
    g.fill();
  }
  for(const {px,py,w,depth,light} of bank) {
    for(let i=0;i<2;i++) {
      g.fillStyle=shades[light+i];
      g.beginPath();
      g.ellipse(px-.7*i,py+depth*.25*i,w*(.94-.18*i),depth*(.85-.24*i),0,0,Math.PI*2);
      g.fill();
    }
    for(let i=0;i<Math.ceil(w*2.8);i++) {
      const t=i*2.4,d=Math.sqrt(i/(w*2.8));
      const u=Math.cos(t)*d,v=Math.sin(t)*d;
      const a=px+w*u,b=py+depth*v;
      const shade=clamp(light+Math.floor(rand()*2.1+1.3*v-u*.7),1,6);
      const dir=u>0?1:-1;
      const len=1+rand()*(needle?2.4:1.4),start=a+(u>0?0:-len);
      dab(g,start,b-1,len+1,1.5,shades[shade-1]);
      dab(g,start+dir,b,len,1.5,shades[shade]);
      dab(g,start+dir*1.7,b+1,len*.75,1,shades[shade+1]);
      if(needle && v>.06 && i%3===1) {
        dab(g,a,b+.5,1,2,shades[shade]);
        dab(g,a+.5*dir,b+2,.5,1,shades[shade+1]);
      }
      if(flower && i%7===2 && light>=2) flower(g,a,b,rand()*.43+.61,light>3);
    }
  }
}

// Project a single skeleton for the artwork, hero occlusion and falling leaves.
// Some sites have individually pruned limbs to clear lights and narrow bridges.
function paintTree(g,form,side,rand) {
  const {bark,flower,spray=fan,pruned,stone}=form;
  const lean=(rand()-.5)*.19,reach=.90+rand()*.16;
  const point=pruned?(x,y)=>[x*side,y]:
    (x,y)=>[(x*reach+lean*y+(rand()-.5)*5)*side,y+(rand()-.5)*5];
  const stem=form.stem.map(([x,y,r])=>y?[...point(x,y),r]:[0,0,r]);
  const pads=[];
  function branches(limbs,rear) {
    const clusters=[];
    for(const [joint,ex,ey,tx,ty,r] of limbs) {
      const [x,y,radius]=stem[joint],[px,py]=stem[joint-1];
      const [u,v]=point(ex,ey),[a,b]=point(tx,pruned?ty:ty+rand()*6-3);
      const dir=Math.sign(a-x),base=radius*(rear?.62:.79);
      const crook=[u+(a-u)*.59,v+(b-v)*.56+(form.lift??-3*rand()),base*.36];
      wood(g,[[x+(px-x)*.39,y+(py-y)*.39,.4],[x+dir*base*.47,y,base],
        [x+(u-x)*.5,y+(v-y)*.26,base*.81],[u,v,base*.61],crook,[a,b,.35]],rear,bark);
      // Extend the leading shoots towards light. Stagger the forks so
      // the branch can be seen through a gap in the upper foliage.
      const fx=u+dir*(rand()-.5)*16,fy=v+8+rand()*9;
      const bx=a+dir*(4+rand()*6),by=b+(rand()-.51)*r*.86;
      wood(g,[[u,v,base*.53],[u-dir*2,v+(fy-v)*.45,base*.29],[fx,fy,.24]],rear,bark);
      wood(g,[crook,[a-dir*3,b+(by-b)*.41,.7],[bx,by,.24]],rear,bark);
      clusters.push({x:fx,y:fy,r:r*.51},{x:bx,y:by,r:r*.47},{x:a,y:b,r:r*(.81+rand()*.26)});
      if(flower && !rear) {
        // Fine flowering spur on the exposed side of the limb.
        const qx=u+dir*10,qy=v-4;
        wood(g,[[u,v,1.2],[u+dir*4,v-3,.7],[qx,qy,.25]],false,bark);
        flower(g,qx,qy,.96,true);
        flower(g,qx-dir*3,qy+1.5,.72,false);
      }
    }
    if(!rear) clusters.push({x:stem.at(-1)[0],y:stem.at(-1)[1],r:form.crown});
    clusters.sort((a,b)=>b.y-a.y);
    for(const pad of clusters) spray(g,form,pad,rear,rand);
    pads.push(...clusters);
  }
  if(stone) rockBed(g,rand,stone);
  branches(form.back,true);
  wood(g,stem,false,bark);
  rootFan(g,stem,rand,bark);
  branches(form.front,false);
  return {pads,stem};
}

export function layeredTreeSprite(tree,form) {
  const {breadth,height,aspect}=form;
  return groveSprite(tree,{breadth,height,aspect,widthScale:tree.widthScale,scale:tree.size,seed:tree.seed,
    paint:(g,rand)=>paintTree(g,form,tree.lean,rand)});
}

// The art, projected foliage and trunk coordinates share the same scale.
// Render once per planting, never during the animation loop.
export function groveSprite(tree,{breadth,height,scale,widthScale=1,aspect,paint,seed=tree.x*193+tree.y*997}) {
  if(cached.has(tree)) return cached.get(tree);
  const anchor=10,density=2;
  const image=canvas(breadth*density,height*density),g=image.getContext('2d');
  g.setTransform(density,0,0,-density,image.width/2,image.height-anchor*density);
  const {pads,stem}=paint(g,randomFrom(seed));
  const sx=scale*widthScale;
  const crownPads=pads.map(({x,y,r})=>({x:x*sx,y:y*scale,rx:r*sx,ry:r*scale*aspect*1.2}));
  const trunk=stem.map(([x,y,r])=>({x:x*sx,y:y*scale,r:r*sx}));
  const sprite={crownPads,trunk,image,anchor:anchor*scale,w:breadth*sx,h:height*scale};
  cached.set(tree,sprite);
  return sprite;
}

// Keep the foliage opaque when the hero only overlaps the empty space
// beside the trunk or above the tips of the tree.
export function groveCover(item,hero) {
  const depth=item.y-hero.y,x=hero.x-item.x;
  if(depth<=0 || depth>item.h || Math.abs(x)>item.w*.5+10) return 0;
  let cover=0;
  for(let i=1;i<item.trunk.length;i++) {
    const a=item.trunk[i-1],b=item.trunk[i];
    if(a.y>depth+39 || b.y<depth) continue;
    const u=clamp((depth-a.y)/(b.y-a.y),0,1),v=clamp((depth+39-a.y)/(b.y-a.y),0,1);
    const left=a.x+(b.x-a.x)*u,right=a.x+(b.x-a.x)*v;
    const distance=Math.max(0,Math.min(left,right)-x,x-Math.max(left,right));
    cover=Math.max(cover,(a.r+10-distance)/9);
    if(cover>=1) return 1;
  }
  for(const pad of item.crownPads) {
    const dx=(x-pad.x)/(pad.rx+10);
    if(Math.abs(dx)>=1) continue;
    const dy=(pad.y-clamp(pad.y,depth+4,depth+35))/(pad.ry+5);
    cover=Math.max(cover,(1-dx*dx-dy*dy)*1.55);
    if(cover>=1) return 1;
  }
  return cover;
}

const petalColors={medicinalPlum:'#ffc2cb',magnolia:'#fff2cf',wisteria:'#dfbdff',silver:'#dcf8ff',
  osmanthus:'#ffeda7',gold:'#ffd064',maple:'#ff8054',mist:'#c6caff'};
export function shedPetals(g,tree,time,particles) {
  const color=petalColors[tree.kind];
  if(!color || !particles) return;
  const count=Math.ceil((tree.age==='ancient'?7:tree.age==='mature'?4:1)*particles/100);
  const alpha=g.globalAlpha;
  for(let i=0;i<count;i++) {
    const phase=tree.x*.23+tree.y*.41+i*2.4;
    const t=(time*(.14+.027*Math.cos(phase))+i*.618+tree.x*.02)%1;
    const flutter=phase+t*9;
    const pad=tree.crownPads[(i*7+tree.x)%tree.crownPads.length];
    const x=pad.x+t*10+Math.sin(flutter)*5;
    const y=-pad.y*(1-t)+Math.cos(flutter)*1.2;
    g.globalAlpha=alpha*.86*Math.sin(t*Math.PI);
    dab(g,x,y,1.7+Math.sin(flutter*2.3),1,color);
    dab(g,x+.5,y+Math.cos(flutter*2),1,.8,color);
  }
  g.globalAlpha=alpha;
}
