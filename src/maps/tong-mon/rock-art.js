import {canvas,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {outline,path} from './inlay-art.js';

// Rock faces step from shade on the right to the lit stone on top.
const palettes=[
  {tones:['#414d45','#5a6656','#71806a','#899579','#a6aa89','#bdba98'],growth:['#647c4c','#8a9a61'],seam:'#424b3e'},
  {tones:['#435253','#596b64','#728276','#8c9888','#a7b09d','#c1c5aa'],growth:['#5d7659','#819367'],seam:'#415655'},
  {tones:['#354b52','#4a6268','#607880','#79929a','#9badb0','#bdc7bb'],growth:['#55786c','#739483'],seam:'#38545c'},
  {tones:['#384f46','#587168','#798e83','#99aa98','#b9c2a9','#d0d5b7'],growth:['#537957','#94a869'],seam:'#42584e'},
  {tones:['#464054','#5e5670','#7a718a','#96889d','#b0a3b9','#c5b8ca'],growth:['#686775','#908696'],seam:'#504963'},
  {tones:['#232138','#343147','#433e58','#57516c','#686780','#9390aa'],growth:['#2c4a49','#4d7764'],seam:'#211e34'}
];

const ground=[[-.97,-.18],[-.61,-.83],[.08,-1],[.7,-.65],[1,-.12],
  [.69,.69],[.17,1],[-.60,.75]];
// Width, depth, lean and elevation of the ledges in each silhouette.
const forms={
  face:{ledges:[[.99,1,-.01,.22],[.84,.81,-.08,.67],[.62,.65,-.18,.95]],tilt:-.16},
  blade:{ledges:[[1,.93,-.035,.14],[.70,.76,-.19,.57],[.29,.53,-.32,.97]],tilt:.35},
  shelf:{ledges:[[.99,.94,.02,.18],[.88,.83,.04,.59],[.77,.67,.08,.90]],tilt:.14},
  fractured:{ledges:[[.95,.92,.015,.17],[.86,.87,.09,.62],[.58,.60,.15,.95]],tilt:-.22},
  weathered:{ledges:[[.98,.96,-.03,.22],[.86,.81,-.04,.53],[.60,.58,-.06,.83]],tilt:.07}
};
const regionalForms=[
  ['face','weathered','shelf','fractured','weathered','shelf','blade'],
  ['face','blade','shelf','fractured','blade','face','shelf'],
  ['blade','face','fractured','shelf','blade','fractured','face'],
  ['weathered','shelf','fractured','weathered','fractured','shelf','weathered'],
  ['fractured','blade','shelf','weathered','face','fractured','blade'],
  ['fractured','shelf','blade','fractured','face','shelf','weathered']
];
const blend=([ax,ay],[bx,by],t)=>[ax+(bx-ax)*t,ay+(by-ay)*t];

function flecks(ctx,quad,palette,random,layer,index) {
  const [topLeft,topRight,bottomRight,bottomLeft]=quad;
  const height=Math.max(1,bottomLeft[1]-topLeft[1],bottomRight[1]-topRight[1]);
  const width=Math.max(2,Math.abs(topRight[0]-topLeft[0]));
  const ridge=(u,v)=>blend(blend(topLeft,topRight,u),blend(bottomLeft,bottomRight,u),v);
  ctx.save();
  path(ctx,quad);
  ctx.clip();
  for(let i=0;i<Math.ceil(width*height/41);i++) {
    const u=random(),v=random(),[x,y]=ridge(u,v);
    const tone=i%3===0?palette.tones[0]+'52':palette.tones[5]+'54';
    pixel(ctx,x,y,1+random()*Math.min(4,width*.16),1,tone);
  }
  if(height>6 && width>5) {
    const u=.21+.46*random(), v=.37+.32*random();
    const a=ridge(.02,v),b=ridge(u,v-.10),c=ridge(.94,v+.08);
    outline(ctx,[a,b,c],palette.seam+'92',.8,false);
    outline(ctx,[a,b,c].map(([x,y])=>[x,y+1]),palette.tones[5]+'58',.75,false);
    if(layer===1 && index%2===0) {
      const joint=[ridge(u,.09),ridge(u+.08,.41),ridge(u-.02,.62),ridge(u+.12,.96)];
      outline(ctx,joint,palette.seam+'b8',1.05,false);
      outline(ctx,joint.slice(1).map(([x,y])=>[x+1,y+.6]),palette.tones[4]+'76',.72,false);
    }
  }
  ctx.restore();
}

function moss(ctx,x,y,spread,palette,random) {
  const [shade,light]=palette.growth;
  for(let i=0;i<6;i++) {
    const px=x+(random()-.5)*spread,py=y+(random()-.5)*4;
    const w=2+random()*5;
    polygon(ctx,shade+'cc',[[px-w/2,py],[px-1,py-2],[px+w/2,py-1],[px+w*.4,py+1],[px,py+2]]);
    pixel(ctx,px-1,py-1,Math.max(1,w*.43),1,light+'c4');
  }
}

export function drawStoneChip(ctx,x,y,size,lean,tones) {
  polygon(ctx,tones[0],[[x-size,y],[x-size*.65,y-size*.63],[x+size*lean,y-size*.88],
    [x+size*.69,y-size*.46],[x+size*.84,y+.4],[x+size*.32,y+size*.32],[x-size*.48,y+size*.27]]);
  polygon(ctx,tones[3],[[x-size*.7,y-size*.23],[x-size*.54,y-size*.62],[x+size*lean,y-size*.83],
    [x+size*.61,y-size*.46],[x+size*.1,y-size*.25]]);
  pixel(ctx,x-size*.45,y-size*.55,size*.54,1,tones[4]);
}

function paintBoulder(ctx,{rx,ry,height,seed,form},palette) {
  const random=randomFrom(seed),{ledges,tilt}=forms[form];
  const shift=(random()-.5)*.20;
  const base=ground.map(([x,y])=>[x*(.93+random()*.13),y*(.92+random()*.13)]);
  const topTone=palette.tones;
  const rings=[[1,1,0,0],...ledges].map(([width,depth,lean,z],level)=>base.map(([px,py])=>{
    const uneven=(random()-.5)*.064*z, elevation=z+(px*tilt*.26+uneven)*z;
    return [(px*width+lean+shift*z)*rx,py*depth*ry-elevation*height+z*.12*ry*(level%2)];
  }));
  polygon(ctx,topTone[0],rings[0]);
  for(const edges of [[0,1,2,3],[4,5,6,7]]) {
    for(let layer=0;layer<rings.length-1;layer++) {
      const bottom=rings[layer],top=rings[layer+1];
      for(const i of edges) {
        const next=(i+1)%bottom.length;
        const front=i>=4;
        const index=front?[layer,layer+1,layer+1,layer+2][i-4]:1+Math.floor(layer*.5);
        const face=[top[i],top[next],bottom[next],bottom[i]];
        polygon(ctx,topTone[index],face);
        if(front) flecks(ctx,face,palette,random,layer,i);
        if(front && (layer===1 || i>=6))
          outline(ctx,[top[i],top[next]],topTone[index+1]+'a8',layer===1?1:.72,false);
      }
    }
  }
  const top=rings.at(-1),high=[rx*shift,height*(-ledges.at(-1)[3])];
  polygon(ctx,topTone[4],top);
  for(const i of [0,1,2,6,7]) polygon(ctx,topTone[i<3?5:4],[top[i],top[(i+1)%top.length],high]);
  outline(ctx,top.slice(0,4),topTone[5],1.05,false);
  const crack=[blend(top[2],top[3],.44),[high[0]+rx*.10,high[1]-ry*.13],
    [high[0]-rx*.07,high[1]+ry*.12],blend(top[5],top[6],.63)];
  ctx.save();
  path(ctx,top);
  ctx.clip();
  outline(ctx,crack,palette.seam+(form==='fractured'?'df':'82'),form==='fractured'?1.75:.75,false);
  outline(ctx,crack.map(([x,y])=>[x-1,y+.5]),topTone[5]+'ab',.6,false);
  if(form==='weathered') moss(ctx,high[0]-rx*.17,high[1],rx*.40,palette,random);
  ctx.restore();
  if(form==='fractured' || form==='blade') {
    const fault=rings.toReversed().map((ring,i)=>blend(ring[5],ring[6],[.65,.49,.58,.39][i]));
    const widths=[1,2.4,1.4,.4].map(n=>n*rx/32);
    polygon(ctx,palette.seam+'cc',[...fault,...fault.map(([x,y],i)=>[x+widths[i],y]).reverse()]);
    outline(ctx,fault.map(([x,y],i)=>[x+widths[i]+.45,y]),topTone[3]+'a8',.9,false);
  }
  for(const i of [5,6,7]) {
    const [x,y]=blend(rings[0][i],rings[1][i],.43);
    if(i===6 || random()>.58) moss(ctx,x,y,rx*.25,palette,random);
  }
  if(form!=='shelf') drawStoneChip(ctx,-rx*.78,ry*.33,rx*.13,-.14,topTone);
  if(form==='fractured' || form==='face') drawStoneChip(ctx,rx*.76,ry*.63,rx*.11,.18,topTone);
}

function boulderSprite(rock,biome) {
  const {rx,ry,height}=rock;
  const density=2,w=Math.ceil(rx*2.46+4),anchor=Math.ceil(ry*1.22+4),h=Math.ceil(height*1.19+ry*1.66)+anchor;
  const image=canvas(w*density,h*density),ctx=image.getContext('2d');
  ctx.scale(density,density);
  ctx.translate(w/2,h-anchor);
  paintBoulder(ctx,rock,palettes[biome]);
  return {image,w,h,anchor};
}

export function rockProfile(biome,index) {
  const form=regionalForms[biome][index],seed=1873+biome*267+index*601,random=randomFrom(seed);
  const rx=34+random()*8,ry=9+random()*5;
  const height=(form==='blade'?47:form==='shelf'?26:34)+random()*14;
  return {rx,ry,height,seed,form,footprint:{rx:rx*.82,ry:ry*.83}};
}

export function createRockModels() {
  return regionalForms.map((variants,biome)=>variants.map((_,index)=>{
    const profile=rockProfile(biome,index);
    return {...boulderSprite(profile,biome),footprint:profile.footprint};
  }));
}

export function placeRock(model,x,y,size,widthScale=1) {
  const scaleX=size*widthScale;
  return {type:'rock',x,y,size,image:model.image,anchor:model.anchor*size,w:model.w*scaleX,h:model.h*size,
    footprint:{rx:model.footprint.rx*scaleX,ry:model.footprint.ry*size}};
}

export function valleyRockSprite(rock,dry) {
  const biome=dry?5:3;
  const form=regionalForms[biome][rock.seed%regionalForms[biome].length];
  return {type:'valley-rock',x:rock.x,y:rock.y,size:1,footprint:{rx:rock.rx*.83,ry:rock.ry*.83},
    ...boulderSprite({...rock,form},biome)};
}
