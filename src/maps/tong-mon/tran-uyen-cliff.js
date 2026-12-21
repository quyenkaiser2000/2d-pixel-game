import {clamp,randomFrom} from '../../engine/pixels.js';

const west=2380,east=3380,north=960,south=1800;
const cache=new WeakMap();

export function sealCliff(land,noise,x,y,w,h) {
  if(x>=east || x+w<=west || y+h<=north) return;
  if(!cache.has(land)) cache.set(land,buildSealCliff(land,noise,{west,east,south,base:1300,cx:2875,cy:1375}));
  return cache.get(land);
}

export function buildSealCliff(land,noise,{west,east,south,base,cx,cy}) {
  // First open pixel below each column of the walkable rock. Look up the
  // actual irregular contour, including the narrow horns on either side.
  const edge=new Int32Array(east-west);
  for(let x=west;x<east;x++) {
    let y=south;
    while(y>base && land.marginAt(x,y)<=0) y-=8;
    if(y<=base || land.biomeAt(x,y)!==5) continue;
    while(y<south && land.marginAt(x,y)>0) y++;
    edge[x-west]=y;
  }
  const frontAt=x=>edge[Math.floor(x)-west] || Infinity;
  const first=edge.findIndex(Boolean),last=edge.findLastIndex(Boolean);
  const random=randomFrom(52073),columns=[];
  for(let x=0;x<edge.length;) {
    const span=17+Math.floor(random()*39);
    const rock={
      center:x+span*.5,span,lit:.16+random()*.24,cut:.62+random()*.26,
      reach:136+random()*106,tone:random()*19-10,tilt:random()*.48-.24,
      joint:random()*50,glow:random()<.26?38+random()*57:0,
      pitch:27+Math.floor(random()*39), strike:(random()-.5)*.15, chip:random()
    };
    for(let j=0;j<span;j++) columns[x++]=rock;
  }

  function rim(data,i,x,y,margin,grain) {
    const chips=noise(x/7,y/5,62);
    const m=margin+(chips-.5)*2.4+grain*.25;
    const flake=noise(x/29,y/14,73);
    const a=Math.atan2((y-cy)*1.2,x-cx);
    const along=(a/Math.PI+1)*69+flake*.76+chips*.15;
    const joint=along-Math.floor(along);
    const fracture=joint<.09 || (chips<.35 && Math.abs(joint-.6)<.045);
    const cut=fracture?-26:joint<.21?9:m<1?-32:m<2?20:m<5?6:m<7?-7:3;
    const shade=grain*3+cut+Math.floor(flake*6)*9;
    const moss=clamp((flake+chips*.3-.69)*5,0,1);
    const f=clamp((11-m-3*chips+4*flake)/2,0,1);
    data[i]+=(72+shade-moss*16-data[i])*f;
    data[i+1]+=(67+shade+moss*12-data[i+1])*f;
    data[i+2]+=(91+shade-moss*19-data[i+2])*f;
  }

  function face(data,i,x,y,weather,grain) {
    const depth=y-frontAt(x);
    if(depth>330) {
      for(let c=0;c<3;c++) data[i+c]=weather[c]+grain*.42;
      return;
    }
    // Strike and taper are measured in world space. Faults continue across
    // cached tile boundaries and converge inwards beneath the floating peak.
    const side=2*(x-west)/(east-west)-1;
    const coarse=noise(x/63,y/44,86)-.5;
    const fine=noise(x/13,y/14,42)-.5;
    const fault=coarse*11+fine*4+grain*.28;
    const strata=noise(x/47,(y+x*.43)/13,71);
    const steps=Math.floor(strata*6)-2;
    const u=x-west+side*(.09*depth+.00125*depth*depth)+fault+steps*.87;
    const block=columns[clamp(Math.floor(u),0,edge.length-1)];
    const t=clamp(.5+(u-block.center)/block.span,0,1);
    const joint=Math.min(t,1-t)*block.span;
    const keel=noise(u/139,y/109,16);
    const taper=1-.36*Math.abs(side);
    const height=(block.reach*(1-.21*Math.abs(2*t-1)**1.4)+(keel-.5)*107)*taper+fault*1.1;
    const haze=clamp(depth*.0017+weather[3]*depth/338,0,1);
    const fade=clamp((depth-height*.974)/(height*.068),0,1);
    const shelf=clamp((depth-(131+keel*95)*taper)/35,0,1);
    const width=Math.min(x-west-first,last-(x-west));
    const cutaway=clamp((depth*.16+3*strata-width-2)/2,0,1);
    const mist=haze+(1-haze)*Math.max(cutaway,fade*(.45+.55*shelf));
    let r=0,g=0,b=0;
    if(mist<1) {
      const slope=block.tilt*(u-block.center);
      const bed=(y+block.joint+slope+fault*1.2+steps*.7-3*Math.abs(t-.25))%block.pitch;
      const ledge=(bed<1.6?-26:bed<2.8?29:bed<5?9:0)*(strata>.27?1:.14);
      const light=joint<1.6?-31:t<.10?-12:t<.15?36:t<block.lit?21:t<block.cut?7:-16;
      const splinter=noise((u+depth*block.strike)/5,y/37,5);
      const crack=splinter<.19?-16:splinter>.74?12:0;
      const slice=noise((u+depth*block.strike)/22,(y+u*.83)/27,29);
      const plane=slice>.72?22:slice>.59?12:slice>.35?-3:-17;
      const cap=depth-fault*.51-(5+block.chip*11)*(1-Math.abs(t-.5));
      const lip=depth<2?-29:cap<-6?5:cap<-1?-8:cap<2?-22:cap<3?22:cap<6?9:0;
      const value=block.tone+light+crack+plane+ledge+lip+Math.floor(fine*5)*3+coarse*11+grain*3-10*side-24*fade;
      const moss=clamp((noise(x/16,y/12,84)-.58)*6,0,1)*clamp(1-depth/67,0,1);
      r=61+value-moss*6;
      g=56+value+moss*22;
      b=80+value*.91-moss*3;
      if(block.glow && depth<block.glow && t<.5) {
        // A thin mineral vein follows the main fault and branches along a bedding plane.
        const branch=(bed-4)*1.35;
        const vein=Math.min(Math.abs(joint-1.3),branch>1 && branch<13?Math.abs(joint-branch)+.2:12);
        const power=Math.sin(depth/block.glow*Math.PI)*(.47+.82*strata);
        const shard=depth%17,tip=joint-2-(9-shard)*.41;
        const crystal=shard<10 && Math.abs(tip)<shard*.21 && splinter>.42;
        const core=crystal?(tip<0?1.35:.67):vein<.4+splinter*.63?1:0;
        const halo=clamp(1-vein/11,0,1)**2;
        r+=(core*90+halo*42)*power;
        g+=(core*139+halo*36)*power;
        b+=(core*125+halo*93)*power;
      }
    }
    data[i]=r+(weather[0]+grain*.42-r)*mist;
    data[i+1]=g+(weather[1]+grain*.42-g)*mist;
    data[i+2]=b+(weather[2]+grain*.42-b)*mist;
  }

  // Trace rooted strands once, then clip each one to the requested tile.
  const tendrils=[];
  for(let x=west+19;x<east-15;x+=24+Math.floor(55*random())) {
    const y=frontAt(x);
    if(!Number.isFinite(y) || random()<.38) continue;
    const points=[];
    for(let branch=0;branch<3;branch++) {
      const length=branch?11+random()*23:22+random()*41;
      let tx=x;
      const drift=(random()-.5)*.63;
      for(let j=0;j<length;j++) {
        tx+=drift+Math.sin(j*.23+x+branch)*.48+(random()-.5)*.65;
        const px=Math.floor(tx),py=y-4+j;
        if(py<frontAt(px)-6 || py>frontAt(px)+70) continue;
        const leaf=random()<.26;
        points.push([px,py,branch===0 && j<length*.65,leaf]);
      }
    }
    tendrils.push({x,y,points});
  }

  // Capstones project from the rock in small clusters. Each front lip
  // follows a local tangent to the rim rather than the whole island curve.
  const caps=[];
  for(let x=west+20;x<east-23;x+=15+Math.floor(random()*39)) {
    const ledge=random()<.35?8+random()*29:random()*6-4;
    for(let n=0;n<3;n++) {
      const width=5+Math.floor(random()*(n?8:15));
      const cx=x+(n===0?0:n===1?-10:11);
      const tilt=(frontAt(cx+width)-frontAt(cx-width))/(2*width);
      if(!Number.isFinite(tilt) || Math.abs(tilt)>2.2) continue;
      const cy=frontAt(cx)+ledge+(random()-.5)*9;
      caps.push({cx,cy,width,tilt:tilt*.77,depth:2+random()*4,height:8+random()*15,
        tint:random()*18-10,lichen:random()>.52});
    }
  }
  function details(data,left,top,w,h) {
    for(const {cx,cy,width,tilt,depth,height,tint,lichen} of caps) {
      if(cx<left-width || cx>left+w+width || cy<top-70 || cy>top+h+54) continue;
      for(let x=Math.max(left,cx-width);x<=Math.min(cx+width,left+w-1);x++) {
        const u=(x-cx)/width;
        const corner=Math.max(0,Math.abs(u)-.55);
        const y=cy+tilt*(x-cx);
        const lip=Math.floor(y+1.8-7*corner+noise(x/4,cy,39)*2.2);
        const rear=Math.floor(y-depth+5*corner);
        const base=Math.floor(lip+height*(1-.57*Math.abs(u)));
        const facet=u<-.62?19:u<-.55?6:u<.5?2:-13;
        const moss=lichen?clamp((noise(x/6,cy,82)-.44)*4,0,1):0;
        for(let py=Math.max(rear,top,frontAt(x)-11);py<=base && py<top+h;py++){
          const i=((py-top)*w+x-left)*4;
          const plane=py<lip?py===rear?-15:py===lip-1?53:22:py===lip?-18:facet;
          const grain=noise(x,py,38);
          const hue=51+tint+plane+grain*16;
          const patina=moss*(grain>.58?1.4:.7);
          const alpha=.79*clamp(1-(py-lip)/(base-lip),0,1);
          data[i]+=alpha*(hue-patina*8-data[i]);
          data[i+1]+=alpha*(hue-5+patina*24-data[i+1]);
          data[i+2]+=alpha*(hue+18-patina*9-data[i+2]);
        }
      }
    }
    function dot(x,y,r,g,b) {
      if(x<left || x>=left+w || y<top || y>=top+h) return;
      const i=4*((y-top)*w+x-left);
      data[i]=r; data[i+1]=g; data[i+2]=b;
    }
    for(const {x,y,points} of tendrils) {
      if(x<left-40 || x>left+w+40 || y<top-66 || y>top+h+6) continue;
      for(const [px,py,thick,leaf] of points) {
        dot(px+1,py+1,39,35,58);
        dot(px,py,77,60,74);
        if(thick) dot(px-1,py,119,89,82);
        if(leaf) {
          dot(px+1,py,72,92,87);
          dot(px+2,py-1,108,123,110);
        }
      }
    }
  }
  return {frontAt,rim,face,details};
}
