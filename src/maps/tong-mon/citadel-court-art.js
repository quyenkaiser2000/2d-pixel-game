import {canvas,ellipse,pixel,polygon} from '../../engine/pixels.js';
import {frontRect,slab} from './architecture-materials.js';
import {beveled,outline,TAU,wash} from './inlay-art.js';
import {citadelCourtLanterns,citadelCourtMedallion,citadelView} from './plaza-layout.js';

const {depthScale,heightScale}=citadelView;
const stone={edge:'#364f55',dark:'#546e73',face:'#7d9392',light:'#a3b5aa',trim:'#cbd2b7'};
const gilt={edge:'#443d43',dark:'#745640',face:'#aa7e51',light:'#ba9b6b',trim:'#e6c38e'};
const project=(x,depth,z)=>[x,depth*depthScale-z*heightScale];
const footY=56,footX=23;
let lantern;

function makeLantern() {
  const image=canvas(48,67),g=image.getContext('2d');
  g.translate(footX,footY);
  ellipse(g,'#263d4162',3,2.4,15,5);
  slab(g,project,-13,13,-9,9,0,4,stone,3.2);
  slab(g,project,-10,10,-7,7,4,8,stone,2.5);
  slab(g,project,-7,7,-5.5,5.5,8,12,gilt,1.9);
  slab(g,project,-5,5,-4.3,4.3,12,34,stone,1.4);
  frontRect(g,project,-3.5,2.8,4.5,16,29,'#526f73');
  polygon(g,'#c4b18b',[[0,4.7,29],[2,4.7,24],[0,4.7,19],[-2,4.7,24]].map(p=>project(...p)));
  slab(g,project,-7,7,-5.8,5.8,33,37,stone,2);
  slab(g,project,-10.6,10.6,-8,8,36,40,gilt,2.6);
  slab(g,project,-10.4,10.4,-7.8,7.8,40,51,{edge:'#47333d',dark:'#5e4648',
    face:'#794f45',light:'#8c6250',trim:'#c49b6b'},2.5);
  polygon(g,'#b68055',[[7.9,7.8,41.3],[10.4,5.3,42],[10.4,5.3,49.5],[7.9,7.8,50]]
    .map(p=>project(...p)));
  polygon(g,'#e8b66f',[[-10.4,5.3,42],[-7.9,7.8,41.3],[-7.9,7.8,50],[-10.4,5.3,49.5]]
    .map(p=>project(...p)));
  frontRect(g,project,-6.7,6.7,7.9,41.2,50,'#ffda96');
  for(const x of [-6.6,-2.9,2.9,6.6]) frontRect(g,project,x-.55,x+.55,8,41,50.5,'#79513e');

  slab(g,project,-13.5,13.5,-10.2,10.2,51,53.5,gilt,3.6);
  const roof=[[-13,6,54],[-9.4,10,54],[9.4,10,54],[13,6,54]].map(p=>project(...p));
  const ridge=[[-3.6,0,64],[3.6,0,64]].map(p=>project(...p));
  polygon(g,'#304861',[...roof,ridge[1],ridge[0]]);
  polygon(g,'#597384',[roof[0],roof[1],ridge[0],project(-7.3,-5,58.4)]);
  polygon(g,'#3a5573',[roof[2],roof[3],project(7.3,-5,58.4),ridge[1]]);
  for(let i=1;i<8;i++) {
    const t=i/8,[a,b]=roof.slice(1,3),[l,r]=ridge;
    outline(g,[[a[0]+t*(b[0]-a[0]),a[1]],[l[0]+t*(r[0]-l[0]),l[1]]],i%2?'#688097':'#263c55',.78,false);
  }
  outline(g,roof,'#e3bd85',1.45,false);
  for(const [side,i] of [[-1,0],[1,3]]) {
    const [x,y]=roof[i];
    outline(g,[[x-side*1.8,y+.65],[x+side*1.3,y-.5],[x+side*2.1,y-3.15]],'#e1b781',1.25,false);
  }
  outline(g,ridge,'#bfa177',1.6,false);
  polygon(g,'#aa794e',[[0,0,70],[2.8,0,65],[0,0,62],[-2.8,0,65]].map(p=>project(...p)));
  pixel(g,-.5,-54,1.2,2,'#f1d7a1');
  return image;
}

export function drawCitadelCourtLantern(ctx,{x,y},time,reduced) {
  lantern??=makeLantern();
  ctx.drawImage(lantern,x-footX,y-footY);
  const phase=time%8*TAU/8+(x<citadelCourtMedallion.x?.52:2.09);
  const pulse=reduced?.70:.69+.13*Math.sin(phase)+.05*Math.sin(phase*3+.22);
  ctx.save();
  ctx.globalAlpha*=pulse;
  pixel(ctx,x-1.5,y-32,3,4,'#fff3c6');
  pixel(ctx,x-.5,y-33,1,4,'#ffffe2');
  ctx.restore();
}

const faceColors=['#49615d','#4b6360','#526b64','#465f5b'];
const gold='#d9c188';

export function drawCitadelCourtFloor(ctx) {
  const {x,y}=citadelCourtMedallion;
  const onFloor=([u,v])=>[x+u,y+v*depthScale];
  const plate=(rx,ry,cut)=>beveled(0,0,rx,ry,cut).map(onFloor);
  const rim=plate(75,61,24),tile=plate(66,52,21),inner=plate(55,42,17);

  polygon(ctx,'#5b6458',rim);
  polygon(ctx,'#959677',plate(73,59,23));
  outline(ctx,plate(71,57,23),'#e5d3a7',1.1);
  polygon(ctx,'#384e4b',tile);
  for(let i=0;i<8;i++) {
    const j=(i+1)%8;
    polygon(ctx,faceColors[i%4],[tile[i],tile[j],inner[j],inner[i]]);
    outline(ctx,[tile[i],inner[i]],'#293f406e',1,false);
    outline(ctx,[tile[i],tile[j]],'#b7a87e',.85,false);
    const middle=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
    const [sx,sy]=middle(middle(tile[i],tile[j]),middle(inner[i],inner[j]));
    const corner=(dx,dy)=>[sx+dx,sy+dy*depthScale];
    polygon(ctx,gold,[corner(-3,0),corner(0,-4),corner(3,0),corner(0,4)]);
    pixel(ctx,sx-.5,sy-.5,1,1,'#f1e3b4');
  }
  polygon(ctx,'#3f5755',inner);
  outline(ctx,inner,'#bca974',1.2);
  outline(ctx,plate(51,38,15),'#7e9380',.8);

  const mountains=[[-40,11],[-28,-4],[-19,-1],[-5,-25],[5,-14],[13,-18],[29,2],[37,10],
    [24,18],[-25,17]];
  polygon(ctx,'#344a4a',mountains.map(onFloor));
  outline(ctx,mountains.map(onFloor),gold,1.22);
  polygon(ctx,'#8f9b83',[[-5,-25],[-2,-10],[-10,3],[-25,12],[-17,-1]].map(onFloor));
  polygon(ctx,'#6d8d7f',[[13,-18],[20,1],[27,8],[8,12],[3,-1]].map(onFloor));
  for(const wave of [[[-44,18],[-31,18],[-20,21],[-7,22],[2,18],[11,17],[24,21],[37,20],[44,17]],
    [[-34,26],[-23,26],[-13,29],[-1,29],[8,25],[16,25],[28,28],[35,27]]]) {
    outline(ctx,wave.map(onFloor),'#b4c1a4',1,false);
  }
  for(const {x:lampX,y:lampY} of citadelCourtLanterns) {
    wash(ctx,lampX,lampY+1,25,11,'#ffcf836b');
    wash(ctx,lampX-1,lampY,12,6,'#ffe5aa67');
  }
}
