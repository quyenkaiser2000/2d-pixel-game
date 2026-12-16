import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,path,TAU,wash} from './inlay-art.js';
import {drawHerbFlight,herbRetainingFace,herbRosette,herbStairSides,herbStairStone as stone} from './herb-court-art.js';
import {graphics} from '../../engine/graphics.js';
import {herbBeds,herbChannels,herbCulverts,herbGarden,herbGardenBasins,herbGardenIntakes,herbGardenSluices,
  herbGardenTiers,herbs} from './herb-garden-layout.js';
import {stoneCourse} from './seal-stone-art.js';
import {drawRetainingEdge,drawStairFootShadow} from './masonry-art.js';

const trim='#d6bb83', ivory='#f5e7bf', deep='#294d43';
const cropColors=[
  {soil:'#39362b',furrow:'#605036',litSoil:'#96815a',shade:'#163b2e',stem:'#789d48',
    leaf:'#4b923d',light:'#abd75c',crest:'#effca4',mist:'#cffc77'},
  {soil:'#213f3a',furrow:'#345446',litSoil:'#688b62',shade:'#15423f',stem:'#71b97c',
    leaf:'#288369',light:'#72e1ab',crest:'#f1ffdf',mist:'#a7ffea'},
  {soil:'#49362d',furrow:'#634839',litSoil:'#a57850',shade:'#632432',stem:'#bb744e',
    leaf:'#c3372a',light:'#f37637',crest:'#ffce70',mist:'#ffd16a'}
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

function crop(ctx,x,y,kind,size,variation) {
  const {shade,stem,leaf,light,crest}=cropColors[kind];
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  ctx.scale(size,size);
  ellipse(ctx,'#122922a6',1,1,8,2.4);
  const side=variation%2?-1:1;
  ctx.scale(side,1);
  ctx.transform(1,0,.16*Math.sin(x*1.37+y),1,0,0);
  if(kind===0) {
    // Tall sprigs only on mature plants. Newer shoots are still folded.
    for(const s of [-1,1]) {
      blade(ctx,0,0,s*(7+variation),-8,3.1,shade,leaf);
      blade(ctx,0,0,s*(4+variation),-13+variation,2.5,leaf,light);
    }
    blade(ctx,0,-1,1,-16+variation,1.7,light,crest);
    blade(ctx,0,-1,-9,-4,2.3,leaf,light);
    blade(ctx,1,-1,8,-4,2.6,shade,stem);
    if(variation===2 || variation===3) {
      detailLine(ctx,0,-2,-2,-17,stem);
      for(let n=0;n<(variation===2?4:3);n++) {
        const px=n%2?-2:-4,py=-19+n*2;
        pixel(ctx,px,py,2,2,n%2?'#ffcc59':'#fff6a0');
        pixel(ctx,px,py-1,1,1,'#ffffe2');
      }
    }
  } else if(kind===1) {
    for(const s of [-1,1]) {
      blade(ctx,0,0,s*11,-4,3.2,shade,leaf);
      blade(ctx,0,-1,s*(7+variation),-8,2.3,leaf,stem);
      blade(ctx,0,0,s*7,-2,1.8,leaf,light);
    }
    const dx=variation-1,dy=-7-variation*1.5;
    const outer=variation===1?'#c3bcfc':light;
    detailLine(ctx,0,-1,dx,dy,stem);
    const open=variation===0?.52:1;
    for(const s of [-1,1]) {
      blade(ctx,dx,dy,s*6*open,-5,4,'#5db3ac',outer);
      blade(ctx,dx,dy,s*2.3*open,-7.5,3,'#a0ecd3',crest);
      blade(ctx,dx,dy+1,s*6*open,-3,3,'#398e8c','#e5fff3');
      blade(ctx,dx,dy+1,s*4,-1,3,leaf,light);
    }
    diamond(ctx,dx,dy-1,2,1.5,'#ffdd72');
    pixel(ctx,dx-1,dy-3,1,2,'#fffde1');
  } else {
    // Ganoderma shelves overlap from back to front with ivory growing edges.
    const caps=[[variation-1,-10,6],[5,-5,4],[-4,-3,5]];
    for(let i=0;i<(variation===2?3:variation===1?1:2);i++) {
      const [u,v,r]=caps[i];
      polygon(ctx,'#662d28',[[0,0],[u-2,v],[u+2,v],[2,0]]);
      detailLine(ctx,u-1,v,0,-1,stem);
      ellipse(ctx,shade,u,v+1,r+1,r*.62);
      ellipse(ctx,crest,u,v,r,r*.5);
      ellipse(ctx,leaf,u,v-1,r,r*.5);
      arc(ctx,u,v-1,r*.62,r*.3,.1,2.8,'#942939',.9);
      arc(ctx,u,v-1,r*.8,r*.42,2.8,5.8,light,1.35);
      pixel(ctx,u-r+2,v-2,2,1,'#fff2b5');
      pixel(ctx,u,v-1,2,1,'#802125');
    }
  }
  ctx.restore();
}

export function drawGardenHerb(ctx,{x,y,kind},time,reduced) {
  const {crest,mist}=cropColors[kind];
  const high=kind===2?21:29;
  crop(ctx,x,y-5,kind,1.24,2);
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
  const z=-rise-2;
  for(const s of [-1,1]) blade(ctx,0,z,s*6,-5,3.4,'#366e5d','#e8cb86');
  diamond(ctx,0,z-4,3,5,'#1e403b');
  diamond(ctx,0,z-4,2.2,4,'#72d1a8');
  diamond(ctx,-.5,z-4,1.1,2.7,'#fffac0');
  wash(ctx,0,z-4,11,10,'#85ffce69');
  ctx.restore();
}

function terraceTop(ctx,{top,front,left,right}) {
  const {axis}=herbGarden;
  const points=[[left+12,top],[right-12,top],[right,top+11],[right,front-9],
    [right-14,front],[left+14,front],[left,front-9],[left,top+11]];
  tileTerrace(ctx,points,top,left,right,front,top*17);
  // A pair of inlaid guides align with the narrow ramp at each descent.
  const center=(top+front)*.5;
  for(const side of [-1,1]) {
    const x=axis+side*22;
    pixel(ctx,x-1,top,3,front-top-1,'#597262');
    pixel(ctx,x,top,1,front-top-1,trim);
    for(const py of [top+22,front-11]) {
      diamond(ctx,x,py,3.4,2.5,deep);
      diamond(ctx,x,py,2,1.3,trim);
    }
    const shadow=ctx.createLinearGradient(x,0,x-side*10,0);
    shadow.addColorStop(0,'#29433264');
    shadow.addColorStop(1,'#29433200');
    pixel(ctx,x,top+14,-side*10,front-top-21,shadow);
  }
  herbRosette(ctx,axis,center,10,'#b4ce94');
}

function terraceFront(ctx,{front,left,right,depth,stair}) {
  const {axis}=herbGarden;
  for(const side of [-1,1]) {
    const edge=side<0?left:right,a=axis+side*29,b=edge-side*14;
    const [l,r]=[a,b].sort((u,v)=>u-v);
    // Keep the top of the slope clear of the cropped beds while the
    // face and its cast shadow lie on top of the lower deck.
    const shade=ctx.createLinearGradient(0,front+depth-2,0,front+depth+14);
    shade.addColorStop(0,'#2b4438a5');
    shade.addColorStop(1,'#2b443800');
    polygon(ctx,shade,[[l,front+depth-2],[r,front+depth-2],
      [r+2,front+depth+13],[l+4,front+depth+13]]);
    herbRetainingFace(ctx,[l,front],[r,front],depth,front+side);
    const outer=[edge,front-9],corner=[b,front];
    const [p,q]=[outer,corner].sort((u,v)=>u[0]-v[0]);
    herbRetainingFace(ctx,p,q,depth,front+side+821);
    const post=b-side*6;
    // One cut-stone buttress by the stair and another at the return.
    for(const x of [a+side*5,post]) {
      polygon(ctx,'#60746a',[[x-4,front-2],[x+3,front-2],[x+4,front+depth],[x-5,front+depth]]);
      outline(ctx,[[x-3,front-1],[x-4,front+depth-1]],'#b3b99b',1,false);
    }
    // Recess the jade lintel behind the cap so a raking light catches its lower edge.
    const py=front+depth*.51;
    const panel=beveled((l+r)/2,py,(r-l)/2-12,3.5,3);
    polygon(ctx,deep,panel);
    outline(ctx,panel,'#233931',1);
    outline(ctx,panel.slice(3,7),'#b39c6e',.8,false);
    for(let k=1;k<6;k++) {
      const x=l+10+(r-l-20)*k/6;
      diamond(ctx,x,py,4,2.5,'#bc995a');
      diamond(ctx,x,py,2.8,1.6,k%2?'#658767':'#bbdfaa');
      for(const s of [-1,1])
        outline(ctx,[[x+s*4,py],[x+s*6,py+1],[x+s*8,py]],'#aba26f',.85,false);
    }
  }
  drawStairFootShadow(ctx,stair,4,stone);
  drawHerbFlight(ctx,stair,true);
  herbStairSides(ctx,stair,4);
}

function canal(ctx,{points,width}) {
  ctx.save();
  ctx.lineJoin='round';
  ctx.lineCap='round';
  for(const [size,color] of [[width+9,'#31493d'],[width+7,'#b4b89b'],[width+3,'#f3ddab'],
    [width+1,'#456858'],[width,'#184a48'],[width-3,'#399285']]) outline(ctx,points,color,size,false);
  for(let i=1;i<points.length;i++) {
    const [x,y]=points[i-1],[u,v]=points[i];
    const n=Math.ceil(Math.hypot(u-x,v-y)/15),dx=(u-x)/n,dy=(v-y)/n;
    for(let j=1;j<n;j++) {
      const px=x+j*dx,py=y+j*dy;
      for(const s of [-1,1]) {
        const r=s*(width/2+1),end=r+3*s;
        const joint=dx?[[px,py+r],[px,py+end]]:[[px+r,py],[px+end,py]];
        outline(ctx,joint,'#657766',.8,false);
      }
      pixel(ctx,px-2,py-2,2,1,'#c3f5d29d');
    }
  }
  ctx.restore();
}

function basin(ctx,{x,y,rx,ry}) {
  const lip=beveled(x,y,rx,ry,4);
  drawRetainingEdge(ctx,lip.slice(3,7),5,stone,x*3);
  polygon(ctx,'#c1c5a6',lip);
  polygon(ctx,'#3a6156',beveled(x,y,rx-3,ry-2,3));
  polygon(ctx,'#559b87',beveled(x,y+1,rx-4,ry-3,3));
  outline(ctx,lip,'#345449',1.2);
  outline(ctx,lip.slice(3,7),trim,1.2,false);
  diamond(ctx,x,y+ry+2,3,1.6,trim);
  pixel(ctx,x-rx+6,y-3,rx+3,1,'#a0c9aa');
  pixel(ctx,x+5,y+3,7,1,'#84b5a1');
  // The lip of the bronze vessel sits in front of the water jets.
  const dx=x<herbGarden.axis?-1:1;
  ctx.save();
  ctx.translate(x,y-5);
  stoneCourse(ctx,0,11,6,3,0,3,jade);
  stoneCourse(ctx,0,7,5,2,3,11,limestone);
  stoneCourse(ctx,0,10,6,3,11,13,brass);
  for(const s of [-1,1]) {
    blade(ctx,0,-12,s*12,-7,4,deep,trim);
    blade(ctx,0,-13,s*7,-10,4,'#366e5d','#a3d49c');
  }
  diamond(ctx,0,-17,3.5,7,deep);
  diamond(ctx,0,-17,2.3,5,'#bff8b5');
  ctx.scale(dx,1);
  polygon(ctx,deep,[[2,-9],[6,-9],[11,-6],[11,-3],[6,-3],[2,-6]]);
  outline(ctx,[[2,-9],[6,-9],[11,-6],[11,-3],[6,-3]],trim,1,false);
  detailLine(ctx,8,-3,7,7,'#7bd8b8',2);
  pixel(ctx,6,6,4,1,'#bde4cb');
  wash(ctx,0,-17,15,13,'#98f8ba59');
  ctx.restore();
}

function band(ctx,x,y,half) {
  polygon(ctx,'#646f5a',beveled(x,y+1,half,3.5,2));
  polygon(ctx,'#b1ab89',beveled(x,y-1,half,2.5,2));
  pixel(ctx,x-half+3,y-2,half*2-6,1,'#dad0a6');
  diamond(ctx,x,y-1,2,1.5,'#628c76');
}

function sluice(ctx,x,y,depth) {
  const foot=y+depth-2;
  const shade=ctx.createLinearGradient(0,y,0,foot+2);
  shade.addColorStop(0,'#719581');
  shade.addColorStop(.45,'#3b6a5d');
  shade.addColorStop(1,'#2d4e43');
  polygon(ctx,'#364f42',[[x-9,y-2],[x+9,y-2],[x+10,foot],[x+6,foot+3],
    [x-7,foot+3],[x-11,foot]]);
  polygon(ctx,shade,[[x-6,y],[x+6,y],[x+7,foot],[x-7,foot]]);
  outline(ctx,[[x-9,y],[x-10,foot],[x-7,foot+2]],'#b0b997',1,false);
  outline(ctx,[[x+9,y],[x+9,foot],[x+6,foot+1]],'#94a58c',1,false);
  polygon(ctx,'#79b8a3a1',[[x-3,y],[x+3,y],[x+2.5,foot],[x-2.5,foot]]);
  outline(ctx,[[x-2,y+1],[x-2,foot-1]],'#c0e0bb',1,false);
  band(ctx,x,y-2,10);
  pixel(ctx,x-3,foot,6,1,'#c6fbca');
  arc(ctx,x,foot,5,2,0,Math.PI,'#91e6cd',.9);
}

function culvert(ctx,{x,y,w,h}) {
  const mid=x+w/2,v=y+h/2;
  polygon(ctx,'#203e38',beveled(mid,v+2,w/2,h/2,2));
  polygon(ctx,'#999e83',beveled(mid,v,w/2,h/2,2));
  for(let k=0;k<4;k++) {
    const u=x+1+k*8;
    pixel(ctx,u,y+1,7.5,h-3,k%2?'#c1bda1':'#d3ceb0');
    pixel(ctx,u,y+1,1,h-3,'#eee5bb');
  }
  for(const edge of [y,y+h-2]) {
    pixel(ctx,x+1,edge,w-2,2,'#395449');
    pixel(ctx,x+2,edge,w-4,1,trim);
  }
  diamond(ctx,mid,v-1,5,3,deep);
  diamond(ctx,mid,v-1,3.7,2,trim);
  diamond(ctx,mid,v-1,2,1,'#589c7e');
}

function bed(ctx,{x,y,w,h,kind}) {
  const random=randomFrom(x*17+y*31);
  const {soil,furrow,litSoil,light,crest,mist}=cropColors[kind];
  const frame=beveled(x,y-4,w/2,h/2-2,9);
  const cut=beveled(x,y-4,w/2-5,h/2-6,6);
  const tray=beveled(x,y-2,w/2-6,h/2-8,5);
  polygon(ctx,'#203b308f',frame.map(([u,v])=>[u+2,v+8]));
  for(let i=3;i<6;i++) {
    const [a,b]=[frame[i],frame[i+1]].sort((m,n)=>m[0]-n[0]);
    herbRetainingFace(ctx,a,b,7,x*21+y+i);
  }
  polygon(ctx,'#bdb797',frame);
  for(const s of [-1,1]) {
    const u=x+s*(w/2-3);
    for(const dv of [-15,12]) {
      pixel(ctx,u-2,y+dv,4,1,'#5f725e');
      pixel(ctx,u-2,y+dv+1,4,1,ivory);
    }
    for(let i=1;i<4;i++) {
      const px=x+s*i*15;
      pixel(ctx,px,y-h/2-2,1,4,'#7c866f');
      pixel(ctx,px+1,y-h/2-2,1,4,'#dfd7ad');
    }
  }
  outline(ctx,frame,'#495e4e',1.4);
  outline(ctx,frame.slice(0,3),'#f8e9bf',1);
  polygon(ctx,deep,cut);
  outline(ctx,cut,trim,1);
  polygon(ctx,soil,tray);

  // Soil is recessed, but the leaves must reach above the back lip.
  // Plant each row after the ground so the next furrow cannot cut the foliage.
  ctx.save();
  path(ctx,tray);
  ctx.clip();
  const plants=[];
  for(let row=0;row<3;row++) {
    const by=y-13+row*14;
    polygon(ctx,furrow,beveled(x+(row-1)*1.5,by,w/2-7,5,4));
    pixel(ctx,x-w/2+9,by+4,w-18,1,'#281f2590');
    for(let i=0;i<45;i++) {
      const px=x-w/2+8+random()*(w-16);
      pixel(ctx,px,by-4+random()*9,1+random()*2,1,i%4?litSoil+'88':'#281f2590');
    }
    const count=kind===2?5:6;
    for(let col=0;col<count;col++) {
      const px=x+((col+.5)/count-.5)*(w-21)+(row%2?3:-2)+(random()-.5)*6;
      const py=by+(random()-.5)*5;
      const size=(kind===2?.63:.75)+random()*.48,variation=Math.floor(random()*4);
      plants.push([px,py,kind,size,variation]);
      ellipse(ctx,'#182d24aa',px+1,py,8*size,3*size);
      for(let i=0;i<5;i++) {
        const dx=(random()-.5)*21,dy=py+random()*6-2;
        blade(ctx,px,dy,dx,-random()*6,2,'#24432c',i%2?'#658737':'#478152');
      }
    }
  }
  ctx.restore();
  for(const plant of plants) {
    crop(ctx,...plant);
    const [px,py]=plant;
    // Low leaf pairs overlap the shaded root line.
    for(const s of [-1,1]) {
      const u=px+s*(2+random()*3);
      blade(ctx,u,py+1,s*(4+random()*3),-3,3,'#1b492d','#74a545');
    }
  }

  outline(ctx,frame.slice(3,7),ivory,1.2,false);
  const plaque=y+h/2-2;
  pixel(ctx,x-w/2+11,plaque-2,w-22,3,deep);
  pixel(ctx,x-w/2+11,plaque,w-22,1,'#9ab18c');
  polygon(ctx,deep,beveled(x,plaque,17,4.1,3));
  outline(ctx,beveled(x,plaque,16,3.4,2.2),trim,.9);
  for(const s of [-1,1]) {
    outline(ctx,[[x+s*3,plaque],[x+s*6,plaque-1.5],[x+s*12,plaque]],ivory,.8,false);
    const u=x+s*(w/2-12);
    polygon(ctx,'#4c7160',beveled(u,plaque,5,3,1.6));
    diamond(ctx,u,plaque,2,1.5,trim);
  }
  diamond(ctx,x,plaque,3.5,2.5,light);
  diamond(ctx,x-.5,plaque,1.5,1.5,crest);
  // Let trailing stems break the front edge without obscuring the harvest aisle.
  const side=x<herbGarden.axis?-1:1;
  for(let n=0;n<3;n++) {
    const u=x+side*(w*.3+n*4),len=3+Math.floor(random()*5);
    for(let i=0;i<len;i++) {
      const a=u+1.5*Math.sin(.72*i+n),b=plaque-8+i*2;
      const dir=i%2?-1:1;
      pixel(ctx,a,b,1,3,'#375032');
      blade(ctx,a,b,dir*(2+random()*3),2.7,5.3,'#1b462c',i%3?'#74a555':'#a6c454');
      if(random()<.2) diamond(ctx,a-1,b,1.2,1.3,crest);
    }
  }
  // Soft pools of bounced light, baked once with the terrace.
  for(const s of [-1,1]) wash(ctx,x+s*(15+random()*23),y-5,34,21,mist+'36');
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
  const step=herbGardenBasins[0].y+2;
  polygon(ctx,'#5d6e5b',beveled(axis,step,27,13,5));
  polygon(ctx,'#c0b69b',beveled(axis,step-2,25,11,5));
  for(const side of [-1,1]) lotusPost(ctx,axis+side*34,step+4,10);
  herbRosette(ctx,axis,step-2,17);
}

export function drawHerbGarden(ctx) {
  for(const tier of herbGardenTiers) terraceTop(ctx,tier);
  for(const tier of herbGardenTiers) terraceFront(ctx,tier);
  for(const channel of herbChannels.slice(1)) canal(ctx,channel);
  // Open the bank at the feedwater junction. The approach is painted
  // before the terrace and passes beneath a small stone crossing.
  const [supply,west]=herbChannels;
  const joint=[supply.points[1],west.points[0]];
  outline(ctx,joint,'#399285',supply.width-2,false);
  for(const pool of herbGardenBasins) basin(ctx,pool);
  for(const [i,{x,y}] of herbGardenSluices.entries())
    sluice(ctx,x,y,herbGardenTiers[Math.floor(i/2)].depth);
  for(const cover of herbCulverts) culvert(ctx,cover);
  for(const plot of herbBeds) bed(ctx,plot);
  for(const {x,y} of herbGardenIntakes) band(ctx,x,y,5);
  for(const {front,depth,stair} of herbGardenTiers) {
    for(const s of [-1,1]) lotusPost(ctx,stair.x+s*(stair.width/2+5),front+depth-3,8);
  }
  entrance(ctx);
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
  if(graphics.water) for(const {x,y} of herbGardenBasins) {
    const clock=time*.46+x*.13,age=clock-Math.floor(clock);
    const radius=1+age*10;
    const dx=x<herbGarden.axis?-1:1,drip=time*4.2+x*.17;
    for(let i=0;i<3;i++) {
      const phase=drip+i/3-Math.floor(drip+i/3);
      const fall=phase**1.45;
      ctx.globalAlpha=.47+(1-phase)*.31;
      pixel(ctx,x+dx*(8-fall),y-8+fall*10,1,1+phase*2,'#d3f8e0');
    }
    ctx.globalAlpha=(1-age)**2*.74;
    arc(ctx,x+dx*6,y+2,radius,radius*.30,.15,TAU*.86,'#caf3d6',.9);
  }
  ctx.restore();
}
