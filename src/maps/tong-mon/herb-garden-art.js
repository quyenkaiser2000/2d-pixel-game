import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {beveled,diamond,outline,path,wash} from './inlay-art.js';
import {drawHerbFlight,herbRetainingFace,herbRosette,herbStairSides,herbStairStone as stone} from './herb-court-art.js';
import {graphics} from '../../engine/graphics.js';
import {bedOffset,herbBeds,herbGarden,herbGardenBasins,herbGardenIntakes,herbGardenTiers,herbs} from './herb-garden-layout.js';
import {stoneCourse} from './seal-stone-art.js';
import {herbRelief,lotusCup} from './herb-lotus.js';
import {drawStairFootShadow} from './masonry-art.js';
import {crop} from './herb-crops.js';
import {smallSprite} from './static-sprite.js';
import {drawBedInlet,drawIrrigation,drawIrrigationMotion} from './herb-irrigation.js';

const trim='#e4bd76', ivory='#fff0c6', deep='#1b423b';
const cropColors=[
  {soil:'#312920',furrow:'#614933',litSoil:'#ac8452',light:'#aede5d',crest:'#fffba4',mist:'#cffc77'},
  {soil:'#1c3332',furrow:'#425648',litSoil:'#7b986c',light:'#68dfcb',crest:'#e3fffb',mist:'#a7fffa'},
  {soil:'#35211f',furrow:'#623a27',litSoil:'#b87849',light:'#ff7935',crest:'#ffdf7a',mist:'#ffb953'}
];
const limestone=['#84907d','#b5bba0','#596e62','#ccc9aa','#fff0c9'];
const jade=['#315d50','#4b7e64','#203f3b','#59876c','#b8deab'];
const brass=['#92683d','#dbad66','#664b32','#eac37b','#ffe7a7'];

// Two planes meet along the midrib, with the light on the upper left.
function blade(ctx,x,y,dx,dy,w,base,lit) {
  const u=x+dx*.43,v=y+dy*.63;
  const nx=Math.sign(dx)*dy*.07*w,ny=-Math.abs(dx)*.08*w;
  polygon(ctx,base,[[x,y],[u+nx,v+ny],[x+dx,y+dy],[u-nx,v-ny]]);
  polygon(ctx,lit,[[x,y],[u+nx,v+ny],[x+dx,y+dy],[u,v]]);
}

const harvestSprites=cropColors.map((_,kind)=>smallSprite(32,35,2,g=>crop(g,0,-5,kind,1.24,2)));

export function drawGardenHerb(ctx,{x,y,kind},time,reduced) {
  const {crest,mist}=cropColors[kind];
  const high=kind===2?24:32;
  // Harvest visibility and the floating glint change independently of the plant.
  harvestSprites[kind](ctx,x,y);
  if(reduced) return;
  const dy=Math.sin(time*2+x)*1.5;
  diamond(ctx,x,y-high-3-dy,1.5,2.5,crest);
  pixel(ctx,x-3,y-high-3-dy,6,1,mist+'7a');
}

function tileTerrace(ctx,points,top,left,right,front,seed) {
  const random=randomFrom(seed),colors=['#b8b89e','#c2c1a7','#cbc4aa','#b9baa0','#b5b99e'];
  polygon(ctx,'#87947e',points);
  ctx.save();
  path(ctx,points);
  ctx.clip();
  for(let row=0,y=top;y<=front;y+=13,row++) {
    for(let x=left-(row%2)*17;x<right;) {
      const length=27+Math.floor(random()*12);
      const corners=[[x,y+1],[x+1,y],[x+length-3,y],[x+length-1,y+1],
        [x+length-1,y+11],[x+length-4,y+12],[x+1,y+12],[x,y+11]];
      polygon(ctx,colors[Math.floor(random()*colors.length)],corners);
      pixel(ctx,x+2,y,length-5,1,'#fff2cb50');
      pixel(ctx,x+1,y+11,length-3,1,'#7c887260');
      if(random()<.48) pixel(ctx,x+4+random()*16,y+4+random()*6,2+random()*5,1,'#727a5e66');
      x+=length;
    }
  }
  ctx.restore();
  outline(ctx,points,'#c3c2a4',1);
}

function lotusPost(ctx,x,y,rise) {
  ctx.save();
  ctx.translate(x,y);
  ellipse(ctx,'#20362f94',1,1,8,3);
  stoneCourse(ctx,0,6,5,2,0,3,limestone);
  stoneCourse(ctx,0,4,4,1.6,3,rise,jade);
  stoneCourse(ctx,0,5,4,2,rise,rise+2,brass);
  lotusCup(ctx,0,-rise-3,.47);
  wash(ctx,0,-rise-7,9,9,'#85ffce69');
  ctx.restore();
}

function terraceTop(ctx,{top,front,left,right}) {
  const {axis}=herbGarden;
  const points=[[left+8,top],[right-8,top],[right,top+7],[right,front-5],
    [right-8,front],[left+8,front],[left,front-5],[left,top+7]];
  tileTerrace(ctx,points,top,left,right,front,top*17);
  const mid=(top+front)*.5;
  for(const side of [-1,1]) {
    const x=axis+side*23;
    pixel(ctx,x-2,top,4,front-top-1,'#527263');
    pixel(ctx,x,top,1,front-top-1,trim);
    for(const py of [mid-16,mid+16]) {
      diamond(ctx,x,py,3.4,2.5,deep);
      diamond(ctx,x,py,2,1.3,trim);
    }
    const shadow=ctx.createLinearGradient(x,0,x-side*11,0);
    shadow.addColorStop(0,'#28392e70');
    shadow.addColorStop(1,'#29433200');
    pixel(ctx,x,top+16,-side*11,front-top-19,shadow);
  }
  herbRosette(ctx,axis,mid,9,'#bfc692');
}

function terraceFront(ctx,{front,left,right,depth,stair}) {
  const {axis}=herbGarden;
  for(const side of [-1,1]) {
    const edge=side<0?left:right,a=axis+side*26,b=edge-side*8;
    const [l,r]=[a,b].sort((u,v)=>u-v);
    const foot=front+depth;
    const shade=ctx.createLinearGradient(0,foot-2,0,foot+9);
    shade.addColorStop(0,'#122c26c2');
    shade.addColorStop(1,'#23382f00');
    polygon(ctx,shade,[[l,foot-2],[r,foot-2],[r+4,foot+9],[l+4,foot+9]]);
    herbRetainingFace(ctx,[l,front],[r,front],depth,front+side);
    const [p,q]=[[edge,front-5],[b,front]].sort((u,v)=>u[0]-v[0]);
    herbRetainingFace(ctx,p,q,depth,front+side+821);
    // The pilasters carry the planter lip. Their side returns are darker
    // than the moulding, with an inset under the projecting stone cap.
    for(const offset of [-49,-17,17,49]) {
      ctx.save();
      const u=axis+side*(bedOffset+offset);
      ctx.translate(u,foot);
      polygon(ctx,'#142e278c',[[-5,-depth+3],[6,-depth+3],[10,1],[4,3],[-5,2]]);
      stoneCourse(ctx,0,6,5,2,0,2,limestone);
      stoneCourse(ctx,0,4.5,4,1,2,depth-1,limestone);
      stoneCourse(ctx,0,5.5,5,2,depth-1,depth+1,jade);
      const panel=beveled(0,2-depth*.54,2.7,(depth-5)*.5,1.4);
      polygon(ctx,'#395d4d',panel);
      outline(ctx,panel.slice(3,7),'#d0c693',.75,false);
      ellipse(ctx,'#af975b',0,2-depth*.54,1.58,2.51);
      ellipse(ctx,'#436056',0,2-depth*.54,1.07,1.81);
      ctx.restore();
    }
  }
  drawStairFootShadow(ctx,stair,4,stone);
}

// Only the small stair openings need a denser raster. The entire bed and
// irrigation layer can keep using its existing cache while the camera moves.
export const gardenStepLayers=herbGardenTiers.map(({stair})=>({
  bounds:{x:stair.x-42,y:stair.top-11,w:84,h:stair.bottom-stair.top+19},
  scale:3,court:true,
  paint(ctx) {
    drawHerbFlight(ctx,stair);
    herbStairSides(ctx,stair,4);
  }
}));

// Project 45-degree cuts in plan at half depth, as on the spring pedestals.
function plan(x,y,rx,ry,cut) {
  return beveled(0,0,rx,ry*2,cut).map(([u,v])=>[x+u,y+v*.5]);
}

// Vertical courses share a footprint. The forward arris projects lower
// than the rear arris, while lifting the coping changes only its height.
function planter(ctx,x,y,w,h,kind) {
  const rim=plan(x,y-6,w/2,h/2-8,11);
  const foot=rim.map(([u,v])=>[u,v+11]);
  // The edge of the block leaves a narrow damp shadow on the landing.
  const sun=randomFrom(y*731+x);
  for(const s of [-1,1]) {
    const corner=x+s*(w/2-8);
    for(let i=0;i<18;i++) {
      const u=corner+s*(sun()*9-3),v=y+18+sun()*10;
      pixel(ctx,u,v,1+sun()*3,1,i%3?'#44523f99':'#849353bd');
    }
  }
  polygon(ctx,'#11251f73',foot.map(([u,v])=>[u+3,v+4]));
  polygon(ctx,'#223b30c4',foot);
  for(let i=3;i<=5;i++) {
    const [a,b]=[rim[i+1],rim[i]];
    const [l,r]=[a[0],b[0]];
    ctx.save();
    ctx.translate(...a);
    ctx.transform(1,(b[1]-a[1])/(r-l),0,1,0,0);
    const span=r-l;
    const bands=[
      [0,11,'#172f2b'],[1,1,'#847b58'],[3,6,'#326956'],
      [3,1,'#1c493f'],[8,1,'#80a380'],[9,1,'#a7aa88']
    ];
    for(const [v,d,c] of bands) pixel(ctx,0,v,span,d,c);
    if(i!==4) pixel(ctx,0,2,span,8,i===3?'#101e2b6e':'#ffde923a');
    pixel(ctx,0,0,1,10,'#152a29');
    pixel(ctx,1,0,1,10,'#efe0a583');
    ctx.restore();
  }
  const lip=ctx.createLinearGradient(x-w/2,y-20,x+w/2,y+16);
  for(const [at,c] of [[0,'#b6b8a0'],[.38,'#fff0ca'],[.7,'#ddd4af'],[1,'#a5ae92']])
    lip.addColorStop(at,c);
  polygon(ctx,lip,rim);
  outline(ctx,rim,'#3c4a3f',1.1);
  outline(ctx,rim.slice(3,7),ivory,1.25,false);
  for(let i=0;i<27;i++) {
    const u=x+(sun()-.5)*(w-26),v=y-6+(i%2?-1:1)*(19+sun()*3);
    pixel(ctx,u,v,1+sun()*2,1,i%3?'#766e475e':'#fff8d9a8');
  }
  const lining=plan(x,y-6,w/2-5,h/2-12,8);
  polygon(ctx,deep,lining);
  outline(ctx,lining,'#8e744a',1.15);
  outline(ctx,lining.slice(0,3),'#526d56',2,false);
  for(const side of [-1,1]) {
    for(let i=-2;i<=2;i++) {
      const u=x+i*22,v=y-6+side*(h/2-8);
      pixel(ctx,u,v,1,-side*4,'#828773');
      pixel(ctx,u+1,v,1,-side*4,'#fff6ce');
    }
    const u=x+side*(w/2-2);
    pixel(ctx,u-2,y-1,5,1,'#738370');
    pixel(ctx,u-2,y,5,1,ivory);
    for(const s of [-1,1]) {
      const v=y-6+s*(h/2-12);
      const plate=beveled(x+side*(w/2-8),v,4,2.5,2);
      polygon(ctx,deep,plate);
      outline(ctx,plate,trim,.8);
      diamond(ctx,x+side*(w/2-8),v,1.8,1.25,cropColors[kind].light);
    }
  }
}

function planterCarving(ctx,x,y,kind) {
  for(const s of [-1,1]) {
    const u=x+s*49;
    const band=ctx.createLinearGradient(u-3,0,u+3,0);
    band.addColorStop(0,'#31473d');
    band.addColorStop(.32,'#cbbf87');
    band.addColorStop(1,'#435b4b');
    pixel(ctx,u-3,y-4,6,8,band);
    for(const i of [-3,2]) pixel(ctx,u-3,y+i,6,1,trim);
    const vine=new Path2D();
    vine.moveTo(x+s*14,y);
    vine.bezierCurveTo(x+s*24,y-5,x+s*26,y+4,x+s*42,y);
    ctx.strokeStyle='#a69f68';
    ctx.lineWidth=.86;
    ctx.stroke(vine);
    for(const [offset,rise] of [[22,1.9],[27,-2.2],[34,2.2]])
      blade(ctx,x+s*offset,y,s*6,rise,3.2,'#548060','#bfcd8e');
  }
  herbRelief(ctx,x,y,15,9,cropColors[kind].light);
}

function bed(ctx,{x,y,w,h,kind},inlet) {
  const random=randomFrom(x*17+y*31);
  const {soil,furrow,litSoil,mist}=cropColors[kind];
  planter(ctx,x,y,w,h,kind);
  // Expose the back of the lining and bury the bottom of the plant
  // stems behind the near rim. The tops can overhang the rear edge.
  const earth=plan(x,y-4,w/2-6,h/2-14,8);
  const plants=[];
  ctx.save();
  path(ctx,earth);
  ctx.clip();
  polygon(ctx,soil,earth);
  for(let row=0;row<3;row++) {
    const cy=y-13+row*11;
    const ridge=beveled(x,cy,57,4.7,3);
    polygon(ctx,furrow,ridge);
    outline(ctx,ridge.slice(0,3),litSoil+'94',1,false);
    outline(ctx,ridge.slice(3,7),'#1b1c1cba',1.3,false);
    for(let i=0;i<46;i++) {
      const px=x-56+random()*112;
      pixel(ctx,px,cy-4+random()*8,1+random()*2,1,i%3?litSoil+'8a':'#271f23a4');
    }
    // Moisture feathers out from the feeder rather than flooding the roots.
    const {outlet,side}=inlet;
    const damp=ctx.createLinearGradient(outlet,0,x-side*30,0);
    damp.addColorStop(0,'#449587');
    damp.addColorStop(.35,'#286362aa');
    damp.addColorStop(1,'#23353100');
    pixel(ctx,outlet,cy+1,x-side*30-outlet,2,damp);
    for(let i=0;i<4;i++)
      pixel(ctx,outlet-side*(3+i*8),cy+1,3,1,'#9cdbc78a');
    const count=row===1?4:5;
    for(let col=0;col<count;col++) {
      const px=x+(col-(count-1)*.5)*21-inlet.side*2+(random()-.5)*5;
      const py=cy+(random()-.5)*3.5;
      const size=(kind===2?.82:.74)+random()*.37+(row===1?.09:0);
      plants.push([px,py,kind,size,Math.floor(random()*4)]);
      ellipse(ctx,'#151e1e91',px+2,py+1,9*size,2.7*size);
      for(let i=0;i<3;i++)
        blade(ctx,px,py,(random()-.5)*21,-random()*6,3,'#24432c',i%2?'#658737':'#478152');
    }
  }
  const shadow=ctx.createLinearGradient(x,y-22,x,y+14);
  shadow.addColorStop(0,'#172124c7');
  shadow.addColorStop(.3,'#17212412');
  shadow.addColorStop(.83,'#17212400');
  shadow.addColorStop(1,'#17212480');
  polygon(ctx,shadow,earth);
  ctx.restore();
  drawBedInlet(ctx,inlet);
  for(const plant of plants) {
    crop(ctx,...plant);
    const [px,py]=plant;
    for(const s of [-1,1]) {
      const u=px+s*5;
      blade(ctx,u,py,s*(4+random()*3),-3,4,'#144433',kind===1?'#62c9a6':'#79a846');
      if(random()<.42) blade(ctx,u,py,-s*3,-3,5,'#154532','#a2bd4c');
    }
  }
  planterCarving(ctx,x,y+22,kind);
  for(const s of [-1,1]) wash(ctx,x+s*(12+random()*27),y-8,29,19,mist+'35');
  // A few rooted runners hang over the stone at different lengths.
  const side=inlet.side;
  const u=x+side*(21+random()*19);
  for(let n=0;n<2;n++) {
    const count=4+Math.floor(random()*7);
    const stem=u+side*n*5;
    for(let i=0;i<count;i++) {
      const a=stem+2.5*Math.sin(.65*i+n)+i*.35*side,b=y+11+i*2.1;
      pixel(ctx,a,b,1,3,'#325a33');
      blade(ctx,a,b,(i%2?-1:1)*(2+random()*3),2.8,5.3,'#153c26',i%3?'#78ab54':'#bdd269');
    }
  }
}

function harvestPot(ctx,x,y,kind) {
  ctx.save();
  ctx.translate(x,y);
  ellipse(ctx,'#2e443f8c',1,1.5,9,3);
  stoneCourse(ctx,0,5.4,4.8,2,0,2,brass);
  stoneCourse(ctx,0,6.6,6,3,2,5,jade);
  stoneCourse(ctx,0,7.5,7,3,5,6,brass);
  ellipse(ctx,cropColors[kind].soil,0,-5.5,5.5,2.2);
  diamond(ctx,0,-.8,2,1.5,cropColors[kind].crest);
  wash(ctx,0,-8,13,14,cropColors[kind].mist+'69');
  ctx.restore();
}

function entrance(ctx) {
  const {axis}=herbGarden;
  const step=herbGardenBasins[0].y;
  for(const side of [-1,1]) {
    const x=axis+side*62;
    pixel(ctx,x-17,step-3,34,6,'#688575');
    pixel(ctx,x-17,step-1,34,2,'#d3c592');
    for(const u of [x-10,x,x+10]) {
      diamond(ctx,u,step,5,3,deep);
      diamond(ctx,u,step,3,1.8,'#abd19e');
    }
    lotusPost(ctx,axis+side*32,step+6,10);
  }
  herbRosette(ctx,axis,step,18);
}

export function drawHerbGarden(ctx) {
  for(const tier of herbGardenTiers) terraceTop(ctx,tier);
  for(const tier of herbGardenTiers) terraceFront(ctx,tier);
  drawIrrigation(ctx);
  entrance(ctx);
  for(const [i,plot] of herbBeds.entries()) bed(ctx,plot,herbGardenIntakes[i]);
  for(const {x,y,kind} of herbs) harvestPot(ctx,x,y,kind);
}

export function drawHerbGardenMotion(ctx,time) {
  ctx.save();
  const count=Math.ceil(5*graphics.particles/100);
  for(const {x,y,kind} of herbBeds) {
    const {mist}=cropColors[kind];
    for(let i=0;i<count;i++) {
      const clock=time*(.15+i*.017)+(x+i*37+y%51)*.13,age=clock-Math.floor(clock);
      const px=x-47+i*23+Math.sin(age*2.5+i)*5;
      const py=y-12+(i*13)%29-age*(9+(i%2)*5);
      ctx.globalAlpha=Math.sin(Math.PI*age)**2*.86;
      if(i%4===0) {
        pixel(ctx,px-1,py,3,1,mist);
        pixel(ctx,px,py-2,1,5,mist);
      } else pixel(ctx,px,py,1,1,mist);
    }
  }
  ctx.restore();
  if(graphics.water) drawIrrigationMotion(ctx,time);
}
