import {canvas,ellipse,pixel,polygon} from '../../engine/pixels.js';
import {jewel,stoneCourse} from './seal-stone-art.js';
import {beveled,diamond,outline,TAU,wash} from './inlay-art.js';
import {citadelCourtLanterns,citadelCourtMedallion,citadelView} from './plaza-layout.js';

const {depthScale}=citadelView;
const stone=['#304655','#637f7b','#142639','#597477','#b6ceac'];
const bronze=['#ad703a','#dda25a','#5b342a','#dca457','#fff0b4'];
const ink='#0b182b',gilt='#f1b960';
const width=50,height=78,foot=69;
let lantern;

function makeLantern() {
  const density=4,image=canvas(width*density,height*density),g=image.getContext('2d');
  g.setTransform(density,0,0,density,width*density/2,foot*density);
  g.lineJoin=g.lineCap='round';
  ellipse(g,'#13213699',2,1,16,5);
  stoneCourse(g,0,13,10,4,0,4,stone);
  stoneCourse(g,0,11,8,3,4,6,bronze);
  stoneCourse(g,0,9,7,3,6,9,stone);
  stoneCourse(g,0,6,5,2,9,27,stone);
  polygon(g,ink,beveled(0,-15,4.5,9,2));
  jewel(g,0,-15,2.8,6,'#6bffdb');
  diamond(g,0,-16,1,3,'#ebffde');
  stoneCourse(g,0,9,6,3,25,28,bronze);
  stoneCourse(g,0,12,8,4,28,32,stone);
  const frame=beveled(0,-37,11,10,3);
  const light=g.createLinearGradient(-10,0,10,0);
  for(const [p,c] of [[0,'#e37829'],[.25,'#ffb83f'],[.5,'#fffbc2'],[.75,'#ffcc53'],[1,'#c3521e']])
    light.addColorStop(p,c);
  polygon(g,light,frame);
  outline(g,frame,ink,3);
  outline(g,frame,gilt,1.1);
  for(const side of [-1,1]) {
    const x=side*7;
    pixel(g,x-1,-46,2,18,'#56272a');
    outline(g,[[0,-46],[x,-37],[0,-28]],'#8b4726',1.3,false);
  }
  for(const y of [-46,-28]) {
    pixel(g,-13,y-2,26,4,ink);
    pixel(g,-12,y-1,24,1,gilt);
  }
  diamond(g,0,-37,3.2,6,'#fffde1');

  // Curved tile ribs converge on the jade finial above the lantern.
  const eave=u=>[u*17,-47-5*u**4];
  const rim=Array.from({length:33},(_,i)=>eave(i/16-1));
  const roof=[[-4,-59],[4,-59],...rim.toReversed()];
  polygon(g,'#104552',roof);
  outline(g,roof,ink,2.6);
  for(let i=-4;i<=4;i++) {
    const u=i/5;
    g.beginPath();
    g.moveTo(u*4,-59);
    g.quadraticCurveTo(u*8,-52,...eave(u));
    g.strokeStyle=ink;g.lineWidth=2.3;g.stroke();
    g.strokeStyle='#73bbae';g.lineWidth=.95;g.stroke();
  }
  for(const side of [-1,1]) {
    outline(g,[[4*side,-59],[13*side,-52],[18*side,-52],[19*side,-55]],gilt,1.6,false);
    diamond(g,17*side,-50,1.6,3,'#88ffdf');
  }
  outline(g,rim,ink,3.5,false);
  outline(g,rim,'#ffcf79',1.6,false);
  jewel(g,0,-60,3.5,5.5,'#7affde');
  return image;
}

export function drawCitadelCourtLantern(ctx,{x,y},time,reduced) {
  lantern??=makeLantern();
  const phase=time*TAU/5+x*.29;
  const pulse=reduced?0:Math.sin(phase)*.7+Math.sin(phase*2.4)*.3;
  ctx.save();
  // Keep the halo behind the silhouette so the bronze ribs stay sharp.
  wash(ctx,x,y-37,34+pulse*3,31,'#ffb342ad');
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(lantern,x-width/2,y-foot,width,height);
  wash(ctx,x,y-37,6,8+pulse,'#fff7b994');
  ctx.restore();
}

const faceColors=['#225357','#27575b','#325e5e','#214852'];
const gold='#d9c188';

export function drawCitadelCourtFloor(ctx) {
  const {x,y}=citadelCourtMedallion;
  const onFloor=([u,v])=>[x+u,y+v*depthScale];
  const plate=(rx,ry,cut)=>beveled(0,0,rx,ry,cut).map(onFloor);
  const rim=plate(75,61,24),tile=plate(66,52,21),inner=plate(55,42,17);

  polygon(ctx,'#173442',rim);
  polygon(ctx,'#936e46',plate(73,59,23));
  outline(ctx,plate(71,57,23),'#e5d3a7',1.1);
  polygon(ctx,'#193343',tile);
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
  polygon(ctx,'#1a434c',inner);
  outline(ctx,inner,'#bca974',1.2);
  outline(ctx,plate(51,38,15),'#7e9380',.8);

  const mountains=[[-40,11],[-28,-4],[-19,-1],[-5,-25],[5,-14],[13,-18],[29,2],[37,10],
    [24,18],[-25,17]];
  polygon(ctx,'#344a4a',mountains.map(onFloor));
  outline(ctx,mountains.map(onFloor),gold,1.22);
  polygon(ctx,'#65ba9c',[[-5,-25],[-2,-10],[-10,3],[-25,12],[-17,-1]].map(onFloor));
  polygon(ctx,'#3c8c80',[[13,-18],[20,1],[27,8],[8,12],[3,-1]].map(onFloor));
  for(const wave of [[[-44,18],[-31,18],[-20,21],[-7,22],[2,18],[11,17],[24,21],[37,20],[44,17]],
    [[-34,26],[-23,26],[-13,29],[-1,29],[8,25],[16,25],[28,28],[35,27]]]) {
    outline(ctx,wave.map(onFloor),'#92dcbf',1,false);
  }
  for(const {x:lampX,y:lampY} of citadelCourtLanterns) {
    wash(ctx,lampX,lampY+1,25,11,'#ffcf836b');
    wash(ctx,lampX-1,lampY,12,6,'#ffe5aa67');
  }
}
