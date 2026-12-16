import {canvas,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,contour,diamond,outline,TAU,wash} from './inlay-art.js';
import {kilnSeatHeight} from './kiln-terrace.js';

const ink='#122428',sun='#ffeca8',gold='#d99a48',burnish='#7c4028';
const bronze=['#78422d','#b57237','#ffe294','#ca853a','#ffdc88','#a56331','#6c3a28','#442b24'];
const glaze=['#276352','#4c9880','#92ccb0','#3b9679','#247865','#16524c','#113941','#226054'];
const stroke=(g,p,c,w=1)=>outline(g,p,c,w,false);
const pitch=.47;
const fireY=-14,pearlY=-58;
function finish(g,r,colors) {
  const grad=g.createLinearGradient(-r,0,r,0);
  colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
  return grad;
}

function band(g,y,r,h,face) {
  const ry=r*pitch;
  const metal=finish(g,r,bronze);
  ellipse(g,ink,0,y+h,r+.85,ry+.95);
  for(let i=h;i>=0;i--) ellipse(g,metal,0,y+i,r,ry);
  ellipse(g,face,0,y,r-.9,ry-.65);
  arc(g,0,y,r,ry,.5,3.8,sun,.68);
  arc(g,0,y+h,r,ry,.09,3.05,burnish,.73);
}

function handle(g) {
  // Double cast scroll, brazed onto the shoulder at both ends.
  const loop=[[18,-24],[25,-23],[33,-31],[36,-41],[34,-48],[27,-50],[23,-47],[23,-42],[27,-41],[29,-43]];
  for(const [w,c,dy] of [[5,ink,1],[3.9,burnish,1],[2.9,gold,0],[.98,sun,-1]]) {
    contour(g,loop.map(([u,v])=>[u,v+dy]));
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  ellipse(g,ink,28.6,-43,2.52,2.5);
  ellipse(g,gold,28.6,-43,1.86,1.85);
  ellipse(g,sun,28.1,-43.6,.74,.76);
  const fin=[[22,-24],[27,-31],[34,-32],[40,-41],[38,-31],[33,-26],[27,-25]];
  contour(g,fin,true);
  g.fillStyle='#1c6059';g.fill();
  g.strokeStyle=ink;g.lineWidth=2.7;g.stroke();
  g.strokeStyle=gold;g.lineWidth=1.15;g.stroke();
  stroke(g,[[26,-27],[34,-31],[36,-34]],sun,.78);
  diamond(g,32,-31,3.5,4.8,burnish);
  diamond(g,32,-31,2.75,4,gold);
  diamond(g,32,-31,1.8,2.9,'#0a524d');
  diamond(g,31.75,-31.4,1.25,1.8,'#94ffcf');
}

function leg(g,x,y) {
  g.save();
  g.translate(x,y);
  if(x<0) g.scale(-1,1);
  ellipse(g,'#08191880',1.4,.5,6.7,2.4);
  ellipse(g,'#081918ef',0,0,5,2);
  const ankle=[[-6,-14],[5,-14],[3,-7],[3,-4],[5,-2],[4,0],[-4,0],[-2.5,-5],[-5,-9]];
  polygon(g,finish(g,5,bronze),ankle);
  outline(g,ankle,ink,1.1);
  stroke(g,[[-2,-8],[0,-5],[0,-2],[3,-2]],sun,.85);
  ellipse(g,burnish,0,-1,4.6,1.65);
  ellipse(g,finish(g,4,bronze),0,-1.8,4.15,1.38);
  arc(g,0,-1.6,4,1.4,.2,3,gold,.8);
  arc(g,0,-1.6,4,1.4,2.14,3,sun,.66);
  diamond(g,-1,-8,2.4,3.6,'#503326');
  diamond(g,-1,-8,1.25,2.2,'#90dcc1');
  g.restore();
}

function belly(g) {
  const hull=[[0,-37],[15,-36],[23,-32],[26,-25],[24,-16],[18,-9],[10,-5],[0,-4],
    [-10,-5],[-18,-9],[-24,-16],[-26,-25],[-23,-32],[-15,-36]];
  contour(g,hull,true);
  g.strokeStyle=ink;g.lineWidth=2.9;g.stroke();
  g.fillStyle=finish(g,25,glaze);g.fill();
  g.save();g.clip();
  const shade=g.createRadialGradient(-9,-26,5,-4,-28,28);
  shade.addColorStop(0,'#c1ebac48');
  shade.addColorStop(.56,'#20504428');
  shade.addColorStop(.9,'#081924b8');
  shade.addColorStop(1,'#101d21');
  g.fillStyle=shade;g.fillRect(-28,-40,56,40);
  ellipse(g,'#0b2022a8',0,-31,25,11.2);
  const rng=randomFrom(764);
  for(let i=0;i<126;i++)
    pixel(g,rng()*52-26,rng()*21-27,.8+rng(),.67,i%3?'#12232340':'#f4db983c');
  for(const [v,r,w] of [[-22,25,1.1],[-19,24,2],[-15,21,1.1]]) {
    arc(g,0,v,r,r*pitch,.05,3.09,ink,w+1.25);
    arc(g,0,v,r,r*pitch,.05,3.09,finish(g,r,bronze),w);
  }
  for(const side of [-1,1]) {
    g.save();g.scale(side,1);
    const stem=[[5,-14],[11,-14],[16,-16],[18,-22],[22,-23],[23,-20],[21,-18],[19,-20]];
    for(const [w,c] of [[2.3,'#1e372f'],[1.1,'#e6c478']]) {
      contour(g,stem);g.lineWidth=w;g.strokeStyle=c;g.stroke();
    }
    polygon(g,'#9dcd93',[[9,-15],[10,-19],[15,-19],[13,-16]]);
    for(let i=0;i<3;i++) {
      const x=10+i*4,y=-8-i*1.7;
      diamond(g,x,y,1.5,2.6,burnish);
      diamond(g,x,y-.4,1,1.7,sun);
    }
    g.restore();
  }
  g.restore();
}

// Recess the lit chamber behind a cast, scalloped bronze arch.
function firebox(g) {
  g.save();g.translate(0,fireY);
  for(const [r,color] of [[1.18,ink],[1.06,finish(g,9,bronze)],[.87,'#532922'],[.72,'#ad3821']]) {
    g.save();g.scale(r,r);
    g.beginPath();g.moveTo(-7,5);
    g.bezierCurveTo(-10,-4,-5,-5,0,-9);
    g.bezierCurveTo(5,-5,10,-4,7,5);
    g.quadraticCurveTo(0,9,-7,5);g.fillStyle=color;g.fill();
    g.restore();
  }
  ellipse(g,'#fa8023',0,1,4.4,3.9);
  polygon(g,'#ffe081',[[-4,3],[-4,-1],[-2,0],[0,-5],[1,-1],[4,-2],[3,3],[0,4]]);
  for(let j=-1;j<=1;j++) {
    stroke(g,[[j*3,3],[j*4,5.8]],burnish,1.5);
    pixel(g,j*3,3,1,1,sun);
  }
  arc(g,0,3,6,2,.03,3.1,gold,1.2);
  g.restore();
}

function lid(g) {
  band(g,-34,22,3,'#19352f');
  ellipse(g,'#ffb649',0,-34,20.2,9.55);
  band(g,-36,23,1.6,'#1f4737');
  // Paint the far side first. Each flute follows a meridian on a
  // flattened dome, with a raised vein from the collar to the rim.
  const point=(a,t)=>{
    const r=21*Math.sin(t*Math.PI/2);
    return [Math.cos(a)*r,-49+13*(1-Math.cos(t*Math.PI/2))+Math.sin(a)*r*pitch];
  };
  for(const side of [-1,1]) for(let j=0;j<8;j++) {
    const a=side*j*TAU/16,b=side*(j+1)*TAU/16,m=(a+b)/2;
    const left=[],right=[];
    for(let i=1;i<=9;i++) {
      left.push(point(a,i/9));
      right.push(point(b,i/9));
    }
    const face=[...left,point(m,1),...right.reverse()];
    const light=Math.round((1-Math.cos(m)) * 2);
    polygon(g,['#123937','#194c41','#226656','#30816a','#5c9a77'][light],face);
    stroke(g,left,'#523a25',1.45);
    stroke(g,left,light>1?'#efbc67':'#b4823e',.8);
    stroke(g,left.slice(4,7),light>1?sun:gold,.7);
    if(side<0) continue;
    const [x,y]=point(m,.64);
    g.save();
    g.translate(x,y);
    g.transform(.4+Math.sin(m)*.6,0,Math.cos(m)*.35,1,0,0);
    diamond(g,0,0,2.3,3.1,'#ad874a');
    diamond(g,0,-.2,1.63,2.69,ink);
    diamond(g,0,.26,.75,1.43,'#ffdf88');
    g.restore();
    stroke(g,[point(a,.82),point(m,.89),point(b,.82)],'#d9bd76',.7);
  }
  band(g,-49,8.2,2.2,'#244f45');
  for(const side of [-1,1]) {
    g.beginPath();
    g.moveTo(0,-48);
    g.bezierCurveTo(side*7,-48,side*10,-52,side*12,-57);
    g.quadraticCurveTo(side*3,-56,0,-48);
    g.fillStyle='#298267';g.fill();
    g.strokeStyle=ink;g.lineWidth=2.4;g.stroke();
    g.strokeStyle=gold;g.lineWidth=.93;g.stroke();
    stroke(g,[[0,-48],[side*9,-54]],'#97ebb2',.8);
  }
  const pearl=g.createRadialGradient(-1.8,pearlY-1.9,.45,0,pearlY,4.9);
  for(const [stop,c] of [[0,'#ffffff'],[.32,'#a3ffe1'],[.68,'#36b295'],[1,'#115853']]) pearl.addColorStop(stop,c);
  ellipse(g,ink,0,pearlY,6.1,6);
  ellipse(g,gold,0,pearlY,5.5,5.5);
  ellipse(g,pearl,0,pearlY,4.75,4.9);
  arc(g,0,pearlY,4,4,.25,1.8,'#bcffcd',.72);
  for(const s of [-1,1]) {
    const petal=[[0,-48],[s*5,-51],[s*7,-57],[s*2,-54]];
    polygon(g,'#0f5850',petal);outline(g,petal,sun,.91);
  }
  diamond(g,0,-51,2.4,4.5,gold);
  diamond(g,0,-51.6,1.1,2.4,sun);
}

// Two vents feed the wisps. Only the particle positions change each frame.
let vapour;
function vapourStamp() {
  const image=canvas(32,40);
  wash(image.getContext('2d'),16,20,16,20,'#a5ffdc86');
  return image;
}

export function medicineKiln({x,y}) {
  const w=88,h=114,anchor=5,scale=3;
  const image=canvas(w*scale,h*scale),g=image.getContext('2d');
  g.scale(scale,scale);
  g.translate(w/2,h-anchor-kilnSeatHeight);
  g.lineJoin='round';
  g.lineCap='round';
  leg(g,0,-7);
  for(const s of [-1,1]) {
    g.save();g.scale(s,1);handle(g);g.restore();
    leg(g,s*14,4);
  }
  belly(g);
  firebox(g);
  lid(g);
  return {type:'herb-kiln',x,y,w,h,anchor,image};
}

export function drawMedicineKiln(g,item,time,reduced,hero) {
  const {x,y,w,h,anchor,image}=item;
  g.save();
  if(hero && hero.y<y) {
    const cover=Math.min(1,(44-Math.abs(hero.x-x))/15,(hero.y-y+92)/16);
    g.globalAlpha*=1-.66*Math.max(0,cover);
  }
  g.translate(x,y);
  g.imageSmoothingEnabled=g.getTransform().a<3;
  g.drawImage(image,-w/2,anchor-h,w,h);
  g.translate(0,-kilnSeatHeight);
  const alpha=g.globalAlpha;
  const pulse=reduced?.55:.52+.24*Math.sin(time*3.6)+.13*Math.sin(time*7.7);
  g.globalCompositeOperation='lighter';
  wash(g,0,fireY,12+pulse*4,12,'#ff872394');
  wash(g,0,pearlY,13,13,'#71ffdf39');
  wash(g,0,2,8+pulse*4,3+pulse,'#ff96355f');
  wash(g,0,9,17,4,'#ffa65344');
  if(!reduced) {
    const tilt=Math.sin(time*7)*1.3;
    polygon(g,'#ffeca29f',[[-2,fireY+2],[-1,fireY-1],[tilt,fireY-1-5*pulse],[2,fireY+1],[0,fireY+3]]);
    vapour??=vapourStamp();
    for(const s of [-1,1]) for(let i=0;i<10;i++) {
      const t=(time*(s<0?.43:.37)+i/10+(s+1)*.19)%1;
      const u=s*(10+Math.sin(t*7-time*1.65+s)*t*9)+7*t*t;
      const v=-35-t*49;
      const rx=2+t*7,ry=5+t*6;
      g.globalAlpha=alpha*Math.sin(Math.PI*t)*.47;
      g.drawImage(vapour,u-rx,v-ry,rx*2,ry*2);
      if(i%4===0) pixel(g,u+s*3,v,1,2,sun);
    }
  }
  g.restore();
}
