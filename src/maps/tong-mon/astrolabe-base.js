import {canvas,ellipse,polygon} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,wash,TAU} from './inlay-art.js';
import {astrolabeFoot} from './moon-layout.js';

const ink='#101d35',pearl='#ffefbe',gold='#daae6b',ice='#d2ffff';
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const metal=['#876149','#f8d48b','#98643e','#f5c981','#654438'];
const slate=['#2f456a','#7e9fb9','#38547a','#597aa0','#233857'];
function shine(g,x,r,colors) {
  const grad=g.createLinearGradient(x-r,0,x+r,0);
  colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
  return grad;
}

// Project the visible returns separately so the same joint traverses the
// bevel, the polished front and the vertical shadow under each moulding.
function course(g,r,h,y,depth,trim=false,cut=r*.28) {
  const top=beveled(0,y,r,h,cut),bottom=top.map(([u,v])=>[u,v+depth]);
  const colors=trim?metal:slate;
  polygon(g,ink,bottom);
  for(let i=2;i<=6;i++) {
    const face=[top[i],top[i+1],bottom[i+1],bottom[i]];
    polygon(g,i===4?shine(g,0,r,colors):colors[6-i],face);
    line(g,face.slice(1,3),i===5?'#c5e0ec':ink,.8);
  }
  line(g,bottom.slice(2),ink,1.55);
  polygon(g,shine(g,0,r,trim?['#cb9052',pearl,gold]:['#7299ba','#c6dfdf','#526c8d']),top);
  outline(g,top,ink,1.4);
  line(g,top.slice(2),trim?pearl:'#d8e8ec',1);
}

function gems(g,x,y,r) {
  for(const [s,tone] of [[1,ink],[.85,gold],[.63,'#104769'],[.47,'#44bcdb']]) diamond(g,x,y,r*s,r*1.42*s,tone);
  polygon(g,ice,[[x,y-r*.64],[x,y+r*.44],[x-r*.34,y]]);
}

// Swept bronze braces rise out of the dark central socket and meet just
// below the bearing. Their two returns catch different sides of the light.
function brace(g,s) {
  g.save();
  g.scale(s,1);
  g.beginPath();
  g.moveTo(6,-13);
  g.bezierCurveTo(19,-20,14,-29,23,-34);
  g.bezierCurveTo(20,-27,23,-18,14,-13);
  g.lineTo(7,-10);
  g.closePath();
  g.fillStyle=s<0?'#ab7646':'#6f4c41';g.fill();
  g.strokeStyle=ink;g.lineWidth=1.75;g.stroke();
  g.beginPath();
  g.moveTo(8,-13);g.bezierCurveTo(18,-19,16,-28,23,-34);
  g.bezierCurveTo(19,-23,22,-18,8,-13);
  g.fillStyle=shine(g,16,7,[pearl,'#b78748',pearl]);g.fill();
  g.strokeStyle=gold;g.lineWidth=.72;g.stroke();
  line(g,[[10,-14],[16,-18],[19,-24],[20.2,-27.5]],ink,.92);
  line(g,[[16,-17.7],[18.4,-18.2],[21,-21],[20.4,-20.6]],gold,.96);
  line(g,[[17.7,-20.4],[20,-21.5],[21,-24]],pearl,.76);
  gems(g,14.4,-17.6,2.3);
  g.restore();
}

let stand;
function makeStand() {
  const img=canvas(76*3,70*3),g=img.getContext('2d');
  g.setTransform(3,0,0,3,38*3,51*3);
  g.lineJoin='round';g.lineCap='round';
  wash(g,3,4,35,15,'#061127f5');
  ellipse(g,'#0713279c',1,3,27,11);
  const {rx,ry,dy,cut}=astrolabeFoot;
  course(g,rx,ry,dy-4,4,false,cut);
  course(g,24,10,-5.5,2.6,true);
  course(g,22,9,-10,5);
  for(const s of [-1,1]) {
    line(g,[[s*3,.6],[s*7,.6],[s*9,2],[s*13,2],[s*15,.7]],pearl,.7);
    diamond(g,s*11,.1,1.5,.9,gold);
    gems(g,s*18,-1,1.8);
  }
  gems(g,0,1,3);
  course(g,20,8,-12.4,2.5,true);
  course(g,17,7,-15,3);
  // Fluted throat with a recessed window, between the two stepped caps.
  const stem=[[-13,-15],[-8,-26],[-11,-33],[11,-33],[8,-26],[13,-15],[8,-10],[-8,-10]];
  polygon(g,shine(g,0,12,[ink,'#7698ad','#203a61','#526a87',ink]),stem);
  outline(g,stem,ink,1.4);
  for(const s of [-1,1]) {
    polygon(g,s<0?'#a8cbdb':'#6286a2',[[s*6,-28],[s*8,-28],[s*11,-15],[s*7,-12]]);
    line(g,[[s*4,-29],[s*6,-23],[s*7,-13]],gold,1);
    brace(g,s);
  }
  course(g,12,4.5,-32,4);
  course(g,15,6,-35.5,3.4,true);
  ellipse(g,ink,0,-35.5,12,4.5);
  arc(g,0,-35.5,10,3.4,0,TAU,'#7ae1ec',1);
  gems(g,0,-19.8,6.3);
  for(const s of [-1,1]) {
    const prong=[[0,-28],[s*10,-32],[s*16,-40],[s*13,-31],[s*7,-26]];
    polygon(g,'#476589',prong);outline(g,prong,ink,1.6);
    polygon(g,'#8ee7e5',[[s*5,-29],[s*10,-31],[s*13,-35],[s*11,-31]]);
    line(g,prong.slice(0,3),pearl,1);
    line(g,prong.slice(2),gold,1.3);
  }
  course(g,6.8,2.8,-40,5);
  course(g,5,2,-43.5,3.6,true);
  wash(g,0,-20,9,9,'#49dcff67');
  return img;
}

export function drawAstrolabeStand(g) {
  stand??=makeStand();
  g.drawImage(stand,-38,-51,76,70);
}
