import {canvas,clamp,detailLine,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {TAU} from './inlay-art.js';

const bark=['#292e31','#51483d','#807057','#a68d68'];
const twigs=['#2c3233','#594f42','#71644e'];

const species={
  pine:['pine','#182f2e','#25453a','#3c6550','#6e9662','#b2c890'],
  jade:['pine','#17363e','#245954','#398477','#68bfa1','#bcf1ca'],
  fern:['broad','#263c32','#3e6542','#65864d','#9eb974','#dbe1a1'],
  gold:['broad','#443c2b','#735c35','#a88945','#d7ae62','#ffdb96'],
  peach:['broad','#4e373d','#8c5553','#c47c64','#e8a681','#ffdeb0'],
  purple:['broad','#302d49','#514365','#75567e','#b482b5','#e5bde7'],
  violet:['pine','#292d45','#41445e','#616582','#9295ae','#d1cadf'],
  silver:['cascade','#2e4d64','#496b88','#80adc0','#b7d5dc','#f0f8e9'],
  ember:['broad','#442835','#6f3844','#a64d50','#df7770','#ffd1a0'],
  magnolia:['broad','#304535','#526d49','#859277','#b3bf97','#e4dfbb'],
  medicinalPlum:['broad','#55334a','#7d4967','#ae6d91','#d89cbb','#f9d7da'],
  wisteria:['cascade','#293e43','#526482','#8d84b4','#ba9ccb','#eed5e6'],
  ash:['bare','#343146','#484153','#66596c','#a09299','#c5aeb3']
};

const blossoms={
  magnolia:['#a7a580','#f7e9c5','#fff8e9','#d28b6f'],
  medicinalPlum:['#98668a','#e9a7c4','#ffdeee','#f2bd8a'],
  wisteria:['#776992','#b49bd2','#e0c6ed','#fff1d4']
};

const crowns={
  young:{w:72,h:96,top:75,trunk:3.3,boughs:5},
  mature:{w:116,h:138,top:107,trunk:5,boughs:7},
  ancient:{w:166,h:172,top:128,trunk:8,boughs:7},
  sacred:{w:210,h:193,top:150,trunk:11,boughs:8}
};

function tapered(ctx,ax,ay,bx,by,base,tip,tones,lit=true) {
  const len=Math.hypot(bx-ax,by-ay),nx=(by-ay)/len,ny=(ax-bx)/len;
  polygon(ctx,tones[0],[[ax+nx*base,ay+ny*base],[ax-nx*base,ay-ny*base],
    [bx-nx*tip,by-ny*tip],[bx+nx*tip,by+ny*tip]]);
  polygon(ctx,tones[1],[[ax+nx*base*.72,ay+ny*base*.72],[ax-nx*base*.22,ay-ny*base*.22],
    [bx-nx*tip*.12,by-ny*tip*.12],[bx+nx*tip*.75,by+ny*tip*.75]]);
  if(lit) detailLine(ctx,ax+nx*base*.51,ay+ny*base*.51,bx+nx*tip*.38,by+ny*tip*.38,tones[2]);
}

function branchesFor(spec,form,random) {
  const tips=[], {w,top,boughs,trunk}=spec;
  if(form==='pine') {
    for(let i=0;i<boughs;i++) {
      const tier=i/(boughs-1), y=-top*(.24+tier*.67);
      const r=w*(.38-tier*.27);
      for(const side of [-1,1]) tips.push({
        x:side*r*(.63+random()*.42),y:y-4-random()*11,root:y+5+random()*13,
        width:Math.max(1.2,trunk*(.37-tier*.20)),leaf:r*.42+4,depth:side===1?-2:1
      });
    }
    tips.push({x:0,y:-top,root:-top+18,width:1.4,leaf:w*.10,depth:4});
  } else {
    for(const side of [-1,1]) for(let i=0;i<3;i++) {
      const spread=w*(.31+.09*random()-i*.06);
      tips.push({x:side*spread,y:-top*(.48+i*.18)-random()*14,
        root:-top*(.22+i*.18)+random()*10,width:trunk*(.54-i*.07),
        leaf:w*(.13+random()*.035),depth:side===1?0:2,
        fork:[side*(5+random()*8),-9-random()*13]});
    }
    tips.push({x:-w*.08,y:-top,root:-top*.55,width:trunk*.34,leaf:w*.15,depth:3});
  }
  return tips;
}

// Each row gives the attachment height, tip height, sideways reach and depth of a main limb.
const branchLayouts={
  pine:[
    [.27,.35,-.38,1], [.35,.41,.34,-1],
    [.49,.56,.37,1], [.57,.63,-.26,-1],
    [.69,.75,-.23,1], [.74,.80,.16,-1], [.84,.91,.12,1]
  ],
  hillsidePine:[
    [.26,.37,-.35,1], [.35,.48,.26,-1], [.45,.59,.35,1],
    [.55,.67,-.22,1], [.68,.83,.20,-1], [.77,.89,.14,1], [.83,.94,-.13,-1]
  ],
  broad:[
    [.28,.61,-.34,1], [.38,.72,.36,1], [.48,.79,-.22,-1],
    [.57,.87,.21,-1], [.68,.91,-.11,1]
  ],
  oldGold:[
    [.22,.57,-.39,1], [.33,.62,.36,1], [.41,.78,-.28,-1],
    [.51,.78,.25,1], [.59,.87,.21,-1], [.67,.91,-.16,1], [.76,.96,.08,-1]
  ],
  cascade:[
    [.33,.57,-.37,1], [.44,.66,.37,1], [.53,.75,-.25,-1],
    [.63,.77,.23,-1], [.72,.90,-.14,1]
  ],
  bare:[
    [.28,.70,-.32,1], [.39,.77,.35,1], [.51,.88,-.18,-1],
    [.59,.86,.21,1], [.68,.94,-.13,1], [.75,.94,.10,-1]
  ]
};

function branchOutline(ctx,path,rear,bare) {
  const edges=path.map(([x,y,r],i)=>{
    const prev=path[Math.max(0,i-1)], next=path[Math.min(path.length-1,i+1)];
    const dx=next[0]-prev[0],dy=next[1]-prev[1],length=Math.hypot(dx,dy)||1;
    return [x,y,-dy*r/length,dx*r/length];
  });
  const edge=offset=>edges.map(([x,y,nx,ny])=>[x+nx*offset,y+ny*offset]);
  const band=(tone,from,to)=>polygon(ctx,tone,[...edge(from),...edge(to).reverse()]);
  band(bark[0],-1,1);
  band(rear?twigs[1]:bark[1],-.70,.65);
  if(!rear) band(bark[2],-.20,.43);
  if(bare && !rear && path[0][2]<1.2) {
    const [x,y]=path[0], [nextX,nextY]=path[1];
    detailLine(ctx,x,y,nextX,nextY,twigs[2]);
  }
}

function growBranches({w,top,trunk,boughs},form,layout,trunkX,random) {
  const pine=form==='pine', bare=form==='bare', hanging=form==='cascade';
  const mirror=random()<.5?-1:1, mature=boughs>5;
  const spreadBias=(random()-.5)*.32;
  const limbWeight=layout==='oldGold'?1.22:layout==='hillsidePine'?.91:1;
  const endX=x=>clamp(x,-w*.45,w*.45);
  const endY=y=>Math.max(-top+4,y);
  const limbs=[];
  for(const [height,tipHeight,spread,depth] of branchLayouts[layout]) {
    if(!mature && depth<0 && height>.55) continue;
    const y=-top*(height+(random()-.5)*.046), x=trunkX(-y);
    const side=Math.sign(spread)*mirror;
    const reach=spread*w*mirror*(.92+random()*.15+side*spreadBias);
    const tx=endX(x+reach), ty=endY(-top*(tipHeight+(random()-.5)*.046));
    const dx=tx-x, dy=ty-y;
    const radius=trunk*(1-height)**1.34*(depth<0?.68:.92)*limbWeight;
    const elbowY=y+dy*.50-top*(hanging?.105:.031);
    const shoulderY=y+dy*.88-top*(hanging?.145:pine?-.018:.028);
    const main=[[x,y,radius],[x+dx*.29,elbowY,radius*.78],
      [x+dx*.70,shoulderY,radius*.45],[tx,ty,.34]];
    const leaf=w*(pine?.151:.146)*(1-height*.32)*(depth<0?.90:1);
    const paths=[main], buds=[{path:main,leaf,outer:true}];

    // Forks grow from different joints, with the inner shoot rising into the crown.
    const wideLimb=Math.abs(spread)>.20;
    const shootCount=mature && wideLimb?2:1;
    for(let i=0;i<shootCount;i++) {
      const [sx,sy,sr]=main[i+1];
      const forkSide=i===0?-side:side;
      const fly=w*(i===0?.045+random()*.071:.075+random()*.072);
      const fx=endX(sx+fly*forkSide);
      const rise=top*(i===0?.105+random()*.080:.064+random()*.064);
      const fy=endY(sy-rise);
      const joint=[sx+(fx-sx)*.40,sy+(fy-sy)*.54,Math.max(.34,sr*.42)];
      const shoot=[[sx,sy,Math.max(.40,sr*.62)],joint,[fx,fy,.27]];
      paths.push(shoot);
      buds.push({path:shoot,leaf:leaf*(i===0?.80:.72),outer:false});

      if(bare && Math.abs(spread)>.18) {
        const [jx,jy,jr]=joint;
        const twigSide=-forkSide;
        const twigX=endX(jx+twigSide*w*(.065+random()*.065));
        const twigY=endY(jy-top*(.088+random()*.078));
        paths.push([joint,[jx+(twigX-jx)*.66,jy+(twigY-jy)*.53,jr*.74],[twigX,twigY,.27]]);
      }
    }
    limbs.push({depth,paths,buds});
  }
  const leaderX=trunkX(top), leader=[[trunkX(top*.91),-top*.91,.5],[leaderX,-top+2,.3]];
  limbs.push({depth:2,paths:[],buds:[{path:leader,leaf:w*(pine?.117:.132),outer:true}]});
  return limbs;
}

function grainBark(ctx,trunkX,top,trunk,random) {
  for(let i=0;i<40;i++) {
    const y=random()*top*.88,span=(1-y/top)**.8*trunk;
    const x=trunkX(y)+(random()-.5)*span*1.52;
    const length=1+random()*(4+trunk*.3);
    pixel(ctx,x,-y,1,length,i%4===0?bark[3]:bark[i%3]);
  }
}

function legacyLeaves(ctx,x,y,rx,ry,palette,random,bright) {
  const contour=Array.from({length:24},(_,i)=>{
    const a=i*TAU/24,ruffle=.83+random()*.25;
    return [x+Math.cos(a)*rx*ruffle,y+Math.sin(a)*ry*ruffle];
  });
  polygon(ctx,palette[0],contour);
  polygon(ctx,palette[1],contour.map(([px,py])=>[x+(px-x)*.92,y+(py-y)*.71-.8]));
  polygon(ctx,palette[bright?2:1],contour.map(([px,py])=>[x+(px-x)*.79-1,y+(py-y)*.59-ry*.19]));
  // Group the lit leaves into irregular clusters and leave gaps in the shadow.
  for(let i=0;i<Math.ceil(rx*3.5);i++) {
    const dx=(random()-.5)*rx*1.8,dy=(random()-.5)*ry*1.49;
    if((dx/rx)**2+(dy/ry)**2>.76) continue;
    const sun=dy<ry*.07 && dx<rx*.66, sprig=2+random()*rx*.13;
    const color=palette[sun?(bright && i%8===0?4:3):2];
    pixel(ctx,x+dx,y+dy,sprig,1+(i%3===0),color);
    if(i%3===0) pixel(ctx,x+dx+1,y+dy-1,Math.max(1,sprig-2),1,palette[sun?3:2]);
    if(sun && bright && i%11===0) pixel(ctx,x+dx+1,y+dy-2,2,1,palette[4]);
  }
}

function leafLobe(ctx,x,y,rx,ry,phase,color) {
  ctx.fillStyle=color;
  const bottom=Math.floor(y+ry);
  for(let row=Math.ceil(y-ry);row<=bottom;row++) {
    const slope=(row-y)/ry;
    const half=rx*Math.sqrt(Math.max(0,1-slope*slope));
    const step=Math.sin(Math.floor(row*.6)*2.1+phase)*Math.min(.85,rx*.14);
    const lean=slope*rx*.12;
    const left=Math.round(x+lean-half+step), right=Math.round(x+lean+half-step*.55);
    if(right>left) ctx.fillRect(left,row,right-left,1);
  }
}

// Overlapping clusters leave a stepped outline and short shadow breaks inside the pad.
const canopyClusters=[
  [-.36,-.32,.48,.68], [.19,-.34,.53,.65], [.58,-.07,.39,.64],
  [-.60,.02,.43,.58], [-.21,.23,.57,.69], [.35,.29,.51,.61]
];

function leafPad(ctx,x,y,rx,ry,palette,random,bright,pine) {
  const direction=random()<.5?-1:1, phase=random()*TAU;
  leafLobe(ctx,x,y+ry*.10,rx*.88,ry*.84,phase,palette[0]);
  for(const [dx,dy,width,height] of canopyClusters) {
    const cx=x+rx*(dx*direction+(random()-.5)*.14);
    const cy=y+ry*(dy+(random()-.5)*.16);
    const w=rx*width*(.91+random()*.16), h=ry*height*(.92+random()*.16);
    const grain=phase+dx*4;
    leafLobe(ctx,cx,cy,w,h,grain,palette[0]);
    leafLobe(ctx,cx-.35,cy-h*.10,w*.94,h*.85,grain,palette[1]);
    leafLobe(ctx,cx-w*.06,cy-h*.23,w*.82,h*.67,grain,palette[2]);
    if(bright && w>=4 && h>=1.8) {
      const span=w*(.24+random()*.18);
      leafLobe(ctx,cx-w*(.15+random()*.26),cy-h*.42,span,h*.21,grain,palette[3]);
    }

    // The bright pixels belong to short sprigs on each cluster's upper face.
    const count=Math.ceil(w*.62);
    for(let i=0;i<count;i++) {
      const px=cx+(random()-.53)*w*1.36;
      const py=cy-h*(.05+random()*.51);
      if(((px-cx)/w)**2+((py-cy)/h)**2>.73) continue;
      const light=bright && i%5===0 && py<cy-h*.25;
      const color=palette[light?4:3];
      pixel(ctx,px,py,pine?2:1,1,color);
      pixel(ctx,px+(pine?1:0),py+(i%2===0?1:-1),1,1,palette[2]);
    }
  }
}

function floweringPad(kind) {
  const [shade,petal,tip,heart]=blossoms[kind];
  return (ctx,x,y,rx,ry,palette,random,bright)=>{
    leafPad(ctx,x,y,rx,ry,palette,random,bright,false);
    const count=Math.floor(rx*(kind==='magnolia'?.48:.84));
    for(let i=0;i<count;i++) {
      const dx=(random()-.50)*rx*1.54,dy=(random()-.63)*ry*1.19;
      if((dx/rx)**2+(dy/ry)**2>.54) continue;
      const u=x+dx,v=y+dy;
      pixel(ctx,u-2,v,5,2,shade);
      pixel(ctx,u-1,v-2,3,3,petal);
      pixel(ctx,u-2,v-1,2,1,bright?tip:petal);
      pixel(ctx,u+1,v,2,1,bright?petal:shade);
      pixel(ctx,u,v-1,1,1,bright?heart:petal);
      if(bright && i%4===0) pixel(ctx,u+1,v-2,1,1,tip);
    }
  };
}

function oldGoldPad(ctx,x,y,rx,ry,palette,random,bright) {
  const phase=random()*TAU, turn=random()<.5?-1:1;
  const sprays=canopyClusters.map(([dx,dy,width,height])=>({
    x:x+rx*(dx*turn+(random()-.5)*.17),y:y+ry*(dy+(random()-.5)*.26),
    w:rx*width*(.86+random()*.22),h:ry*height*(.79+random()*.29)
  })).sort((a,b)=>a.y-b.y);
  for(const spray of sprays) leafLobe(ctx,spray.x,spray.y+1,spray.w,spray.h,phase,palette[0]);
  for(const [index,spray] of sprays.entries()) {
    const {x:cx,y:cy,w,h}=spray;
    leafLobe(ctx,cx,cy,w*.91,h*.86,phase+index,palette[1]);
    leafLobe(ctx,cx-w*.06,cy-h*.18,w*.77,h*.62,phase+index,palette[bright?2:1]);
    for(let i=0;i<Math.ceil(w*1.2);i++) {
      const a=random()*TAU,r=Math.sqrt(random())*.89;
      const dx=Math.cos(a)*w*r,dy=Math.sin(a)*h*r;
      const size=1+random()*2;
      const light=bright && dy<h*-.10;
      pixel(ctx,cx+dx,cy+dy,size,1,light?palette[i%5===0?4:3]:palette[2]);
      if(light && i%3===0) pixel(ctx,cx+dx-1,cy+dy+1,2,1,palette[2]);
    }
  }
}

function needlePad(ctx,x,y,rx,ry,palette,random,bright,_pine,direction) {
  const phase=random()*TAU;
  const sprays=[[-.55,.23,.43],[-.16,-.45,.53],[.30,-.58,.46],[.64,-.04,.35]];
  leafLobe(ctx,x,y+.5,rx*.72,ry*.91,phase,palette[0]);
  for(const [dx,dy,spread] of sprays) {
    const cx=x+dx*rx*direction,cy=y+(dy+(random()-.5)*.29)*ry;
    const w=rx*spread*(.83+random()*.23),h=ry*(.49+random()*.24);
    leafLobe(ctx,cx,cy+.5,w,h,phase+dx*6,palette[0]);
    leafLobe(ctx,cx-w*.07,cy-h*.15,w*.84,h*.76,phase+dx*6,palette[1]);
    if(bright) leafLobe(ctx,cx-w*.05,cy-h*.32,w*.67,h*.48,phase+dx*6,palette[2]);
    for(let i=0;i<Math.ceil(w*1.05);i++) {
      const sx=(random()-.5)*w*1.59,sy=(random()-.69)*h;
      if((sx/w)**2+(sy/h)**2>.69) continue;
      const px=cx+sx,py=cy+sy,tip=px+direction*(i%3===0?2:1);
      pixel(ctx,px,py,2,1,palette[bright&&i%4===0?3:2]);
      pixel(ctx,tip,py-1,1,1,palette[bright&&i%9===0?4:2]);
    }
  }
}

function branchLeaves(ctx,tip,form,colors,random,foliageRandom) {
  const {x,y,leaf}=tip, pine=form==='pine';
  const drawPad=foliageRandom?leafPad:legacyLeaves;
  for(let i=0;i<4;i++) {
    const px=x+(random()-.5)*leaf*1.3,py=y+(random()-.5)*leaf*.58;
    const r=leaf*(.60+random()*.42);
    drawPad(ctx,px,py,r,r*(pine?.28+.13*random():.58+.18*random()),colors,foliageRandom??random,tip.depth>=1,pine);
  }
  if(form==='cascade') {
    for(let i=0;i<9;i++) {
      const px=x+(random()-.5)*leaf*1.68, len=8+random()*leaf*1.43;
      for(let u=0;u<len;u+=2) {
        const sway=Math.sin(u*.14+i)*1.4;
        pixel(ctx,px+sway,y+u,1+Number(i%3===0),2,colors[u>len*.72?3:2]);
        if(i%2===0 && u%6===0) pixel(ctx,px+sway-1,y+u+1,1,1,colors[4]);
      }
    }
  }
}

function drawLimbs(ctx,limbs,form,palette,random,foliageRandom,rear,drawPad) {
  const bare=form==='bare';
  const visible=limbs.filter(({depth})=>(depth<0)===rear);
  for(const {paths} of visible) for(const path of paths) branchOutline(ctx,path,rear,bare);
  if(bare) return;

  const pine=form==='pine';
  const buds=visible.flatMap(limb=>limb.buds).sort((a,b)=>a.path.at(-1)[1]-b.path.at(-1)[1]);
  for(const {path,leaf,outer} of buds) {
    const [x,y]=path.at(-1), [px,py]=path.at(-2);
    const rx=leaf*(.93+random()*.14),ry=rx*(pine?.34:.64);
    const direction=Math.sign(x-px)||1;
    if(outer) {
      const offset=Math.min(.66,leaf*.62/(Math.hypot(x-px,y-py)||1));
      drawPad(ctx,x+(px-x)*offset,y+(py-y)*offset,rx*.87,ry*.88,palette,foliageRandom,!rear&&!pine,pine,direction);
    }
    drawPad(ctx,x,y-ry*.33,rx,ry,palette,foliageRandom,!rear,pine,direction);
    if(form==='cascade') {
      const count=outer?4:2;
      for(let i=0;i<count;i++) {
        const dx=rx*((i-(count-1)*.5)*.38+(random()-.5)*.17);
        const length=leaf*(.67+random()*.83),bend=(random()-.5)*.36;
        for(let down=0;down<length;down+=2) {
          const sway=down*bend+Math.sin(down*.21+i);
          pixel(ctx,x+dx+sway,y+down,down<length*.35?2:1,2,palette[rear?2:3]);
          if(!rear && i%2===0 && down%6===2) pixel(ctx,x+dx+sway,y+down,1,1,palette[4]);
        }
      }
    }
  }
}

const models=new Map();

export function forestSprite(kind,age,seed) {
  const key=kind+':'+age+':'+seed;
  if(models.has(key)) return models.get(key);
  const [form,...palette]=species[kind], spec=crowns[age];
  const {w,h,top,trunk}=spec, anchor=10,density=age==='sacred'?2:1;
  const spriteWidth=w+2*Math.ceil(w*.12);
  const image=canvas(spriteWidth*density,h*density),ctx=image.getContext('2d'),random=randomFrom(seed);
  const foliageRandom=age==='sacred'?null:randomFrom(seed+7619);
  ctx.setTransform(density,0,0,density,spriteWidth*density/2,(h-anchor)*density);
  const lean=(random()-.45)*w*.21, curve=(random()>.5?1:-1)*w*(age==='sacred'?.078:.052);
  const oldGold=kind==='gold' && age==='ancient';
  const hillsidePine=(kind==='jade' || kind==='pine') && age!=='sacred';
  const layout=oldGold?'oldGold':hillsidePine?'hillsidePine':form;
  const flowers=Boolean(blossoms[kind]);
  const drawPad=flowers?floweringPad(kind):oldGold?oldGoldPad:hillsidePine?needlePad:leafPad;
  const trunkX=y=>lean*y/top+Math.sin(y/top*TAU*(oldGold?1.10:.81))*curve*(oldGold?1.38:1);
  const shaped=age==='young'||age==='mature'||(age==='ancient'&&(form==='pine'||oldGold||flowers));
  const limbs=shaped?growBranches(spec,form,layout,trunkX,random):null;
  const tips=shaped?[]:branchesFor(spec,form,random);
  // Roots fan out from the collision point; the trunk keeps its heavier side in shadow.
  for(const side of [-1,1]) {
    const rootX=side*(trunk*1.9+random()*5), z=2+random()*3;
    tapered(ctx,side*trunk*.10,-6,rootX,z,trunk*.58,.55,bark);
    tapered(ctx,side*trunk*.50,-4,side*trunk*1.53,6,trunk*.42,.48,bark);
    if(age==='sacred') detailLine(ctx,side*4,-2,rootX*.8,z-1,palette[3]);
  }
  if(limbs) drawLimbs(ctx,limbs,form,palette,random,foliageRandom,true,drawPad);
  const knots=Array.from({length:13},(_,i)=>{
    const y=top*i/12,r=trunk*(1-i/13)**1.34*(oldGold?1+.21*(1-i/12)**2:1);
    return [trunkX(y),-y,r];
  });
  const side=u=>knots.map(([x,y,r])=>[x+r*u,y]);
  polygon(ctx,bark[0],[...side(-1.08),...side(1).reverse()]);
  polygon(ctx,bark[1],[...side(-.84),...side(.49).reverse()]);
  polygon(ctx,bark[2],[...side(-.63),...side(-.38).reverse()]);
  polygon(ctx,bark[0],[...side(-.26),...side(-.08).reverse()]);
  grainBark(ctx,trunkX,top,trunk,random);
  if(limbs) drawLimbs(ctx,limbs,form,palette,random,foliageRandom,false,drawPad);
  const canopy=[];
  for(const tip of tips) {
    const {x,y,root,width,fork}=tip;
    const end=x+trunkX(-y),origin=trunkX(-root), elbow=origin+(end-origin)*.56;
    const midY=(y+root)*.5-2;
    tapered(ctx,origin,root,elbow,midY,width,width*.58,bark,tip.depth>0);
    tapered(ctx,elbow,midY,end,y,width*.60,.54,twigs,false);
    canopy.push({...tip,x:end});
    if(fork) {
      const fx=end+fork[0],fy=y+fork[1];
      tapered(ctx,elbow,midY,fx,fy,width*.40,.5,twigs,false);
      canopy.push({...tip,x:fx,y:fy,leaf:tip.leaf*.76,depth:tip.depth-1});
    }
    if(form==='bare') {
      const side=Math.sign(x)||1;
      detailLine(ctx,elbow,midY,elbow+side*10,y-10,bark[1],2);
      detailLine(ctx,elbow+side*10,y-10,end+side,y-18,bark[2]);
    }
  }
  if(form!=='bare') {
    canopy.sort((a,b)=>a.depth-b.depth || a.y-b.y);
    for(const tip of canopy) branchLeaves(ctx,tip,form,palette,random,foliageRandom);
  }
  if(age==='sacred') {
    for(let i=0;i<14;i++) {
      const y=4+i*3.5,px=trunkX(y)+trunk*.29*Math.sin(i*.92);
      pixel(ctx,px,-y,1,2,palette[i%4===0?4:3]);
    }
  }
  const model={image,density,anchor,kind};
  models.set(key,model);
  return model;
}
