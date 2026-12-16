import {canvas,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {flameFrame} from '../../effects/lotus-fire.js';
import {arc,contour,diamond,outline,TAU,wash} from './inlay-art.js';
import {drawKilnFire} from './kiln-fire.js';
import {kilnSeatHeight} from './kiln-terrace.js';
import {smallSprite} from './static-sprite.js';

const ink='#122428',sun='#ffeca8',gold='#d99a48',burnish='#7c4028';
const bronze=['#78422d','#b57237','#ffe294','#ca853a','#ffdc88','#a56331','#6c3a28','#442b24'];
const glaze=['#276352','#4c9880','#92ccb0','#3b9679','#247865','#16524c','#113941','#226054'];
const stroke=(g,p,c,w=1)=>outline(g,p,c,w,false);
const pitch=.47;
const fireY=-14,collarY=-49;
const pearlY=-11.8,ventX=12.4,ventY=-8.1;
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
  for(const [r,color] of [[1.18,ink],[1.06,finish(g,9,bronze)],[.91,'#f5b963'],[.86,'#54251d'],[.81,'#260f18']]) {
    g.save();g.scale(r,r);
    g.beginPath();g.moveTo(-7,5);
    g.bezierCurveTo(-10,-4,-5,-5,0,-9);
    g.bezierCurveTo(5,-5,10,-4,7,5);
    g.quadraticCurveTo(0,9,-7,5);g.fillStyle=color;g.fill();
    g.restore();
  }
  // The near edge of the grate is below the opening, seen from above.
  arc(g,0,3.12,6.55,2.39,.04,3.1,ink,1.65);
  arc(g,0,3.12,6.55,2.39,.04,3.1,finish(g,6,bronze),1);
  for(let j=-1;j<=1;j++) {
    const y=j?4.02:4.62;
    stroke(g,[[j*3.5,y],[j*4,y+1.18]],burnish,1.18);
    ellipse(g,sun,j*3.5,y,.48,.3);
  }
  g.restore();
}

// Reflected light catches the inner cheeks, the sill, and the underside
// of the lid. Keep the dark outer contour so the bronze still reads.
const firelight=smallSprite(24,10,10,g=>{
  wash(g,0,1,11,8,'#ff581837');
  wash(g,0,4.5,6.7,1.7,'#ffb43587');
  wash(g,0,-6.94,6,1.36,'#ff6d1e9c');
  for(const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    wash(g,6.3,1.9,2.3,5.1,'#ff6b1390');
    g.beginPath();
    g.moveTo(6.25,3.6);
    g.quadraticCurveTo(7.45,.4,5.57,-2.57);
    g.strokeStyle='#ffb343b3';g.lineWidth=.44;g.stroke();
    g.restore();
  }
});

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
  lotusFinial(g);
}

function petal(g,shape,fold,side) {
  const blade=new Path2D(shape);
  const jade=g.createLinearGradient(0,-2,6,-11);
  jade.addColorStop(0,'#092e34');
  jade.addColorStop(.55,side<0?'#23866e':'#145956');
  jade.addColorStop(1,'#8bd5a7');
  g.fillStyle=jade;g.fill(blade);
  g.strokeStyle=ink;g.lineWidth=1.82;g.stroke(blade);
  const rim=g.createLinearGradient(0,-13,0,0);
  rim.addColorStop(0,sun);rim.addColorStop(.55,side<0?'#ffcf74':gold);
  rim.addColorStop(1,burnish);
  g.strokeStyle=rim;g.lineWidth=.86;g.stroke(blade);
  g.fillStyle=side<0?'#aaefb5':'#57bc9f';
  g.fill(new Path2D(fold));
}

function pearl(g) {
  g.save();
  g.translate(0,pearlY);
  const glass=g.createRadialGradient(-1.2,-1.3,.26,0,0,5.9);
  for(const [stop,c] of [[0,'#ffffd6'],[.26,'#a4ffba'],[.55,'#36e1ac'],[.8,'#0e947d'],[1,'#06383e']])
    glass.addColorStop(stop,c);
  ellipse(g,ink,0,0,6.45,6.45);
  ellipse(g,glass,0,0,5.94,5.94);
  arc(g,0,0,5.9,5.9,2.54,5.85,'#ceffdc',.58);
  arc(g,0,0,5.51,5.51,.11,2.03,'#6df9d5',.59);
  arc(g,.3,-.51,4.17,4.56,.61,2.46,'#d9ffc9',.43);
  g.fillStyle='#defff1ae';
  g.fill(new Path2D('M-4.8 -1.4 Q-4 -5.3 1 -5 Q-2 -4.5 -3.3 -2.3 Q-4.3 -.6 -4.8 -1.4'));
  ellipse(g,'#ffffff',-3.21,-3.17,.79,.89);
  ellipse(g,'#eaffd2',3.58,1.64,.46,.69);
  g.restore();
}

// The cup sits on a short enamel neck. The outer petals return into
// two hollow bronze lips, with a second row cupping the lower glass.
function lotusFinial(g) {
  g.save();
  g.translate(0,collarY);
  ellipse(g,'#071c22a6',.7,2.44,9.8,4.13);
  band(g,0,8.45,1.63,'#183c38');
  ellipse(g,finish(g,7,glaze),0,-.34,7.3,3.43);
  band(g,-3.14,7.54,1.51,'#0f423f');
  for(const s of [-1,1]) {
    g.save();g.scale(s,1);
    petal(g,'M2 -4 C1 -13 7 -11 9.5 -16 Q12 -6 2 -4Z',
      'M4 -6 Q5 -10 9 -13.5 Q8 -10 4 -6',s);
    petal(g,'M2 -2 Q5 -8 11 -7.8 L14 -8 Q12 -.6 2 -2Z',
      'M5 -3 Q8 -6.7 12 -6.6 Q10 -6 5 -3',s);
    ellipse(g,ink,ventX,ventY,2.27,1.39);
    ellipse(g,gold,ventX,ventY,1.96,1.02);
    ellipse(g,'#0a3434',ventX,ventY-.1,1.43,.63);
    arc(g,ventX,ventY,1.88,.96,.34,2.85,sun,.48);
    g.restore();
  }
  ellipse(g,ink,0,-5.16,7.43,3.27);
  ellipse(g,finish(g,7,bronze),0,-5.52,7.12,3.07);
  ellipse(g,'#103f37',0,-5.56,6.51,2.39);
  pearl(g);
  for(const s of [-1,1]) {
    g.save();g.scale(s,1);
    petal(g,'M.5 -.65 C2 -6 6 -5.1 8.7 -10 Q10 -.4 .5 -.65Z',
      'M2 -2 Q4.2 -5 8 -8 Q6.8 -4.9 2 -2',s);
    g.restore();
  }
  petal(g,'M0 .91 C-5.4 -1.6 -2 -4.8 0 -8 C2 -4.8 5.4 -1.6 0 .91Z',
    'M0 -6 Q-3 -2.4 0 -.41 Q-.85 -3 0 -6',-1);
  ellipse(g,sun,0,-2.5,.68,.98);
  g.restore();
}

const pearlLight=smallSprite(34,17,17,g=>{
  wash(g,0,0,16,16,'#54ffb675');
  wash(g,0,-.8,7,7,'#caff9591');
  for(const s of [-1,1]) wash(g,s*ventX,ventY-pearlY,4,3,'#7affbc87');
});
const glint=smallSprite(8,5,5,g=>{
  wash(g,0,0,4,4,'#acffc7a1');
  g.fillStyle='#fffeda';
  g.fill(new Path2D('M0 -4 Q.26 -.4 3.4 0 Q.2 .28 0 4 Q-.32 .3 -3.4 0 Q-.26 -.42 0 -4'));
});
let vapour;
function drawFinialLight(g,time,reduced,particles) {
  g.save();
  g.translate(0,collarY);
  g.globalCompositeOperation='screen';
  const alpha=g.globalAlpha*g.globalAlpha;
  const phase=reduced?0:time/6%1,a=phase*TAU;
  const pulse=.5+.5*Math.sin(2*a);
  g.globalAlpha=alpha*(.38+.27*pulse);
  pearlLight(g,0,pearlY);
  if(!reduced) {
    g.globalAlpha=alpha*pulse**6;
    glint(g,-3.21,pearlY-3.17);
  }
  const count=reduced?0:Math.round(particles/10);
  if(count) {
    if(!vapour) {
      vapour=canvas(32,40);
      const mist=vapour.getContext('2d');
      wash(mist,16,20,16,20,'#71ffd5ae');
      wash(mist,16,20,6,19,'#e2ffdda3');
    }
    // Narrow at the lip, then curl outwards before the breeze takes over.
    g.imageSmoothingEnabled=true;
    for(const s of [-1,1]) for(let i=0;i<count;i++) {
      const t=(phase*(s<0?3:2)+i/count+(s+1)*.17)%1;
      const life=Math.sin(t*Math.PI);
      const curl=3.3*life+3.6*t*Math.sin(2*a-8*t+s*1.6);
      const x=s*(ventX+curl)+4*t*t*Math.sin(a),y=ventY-t*27;
      const rx=1.33+3.4*t,ry=3.5+3.6*t;
      g.globalAlpha=alpha*life*.54;
      g.drawImage(vapour,x-rx,y-ry,rx*2,ry*2);
      if(i%4===0) {
        g.globalAlpha=alpha*life*.82;
        ellipse(g,'#fff5ae',x+s*1.5,y,.37,.64);
      }
    }
  }
  g.restore();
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

export function drawMedicineKiln(g,item,time,reduced,hero,particles=100) {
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
  const frame=flameFrame(time,0,reduced);
  const pulse=reduced?.55:frame.pulse;
  g.save();
  g.translate(0,fireY);
  g.imageSmoothingEnabled=true;
  // Fade the second, luminous layer faster to keep the hero visible.
  g.globalAlpha*=alpha;
  drawKilnFire(g,frame);
  g.globalCompositeOperation='screen';
  g.globalAlpha*=pulse;
  firelight(g,0,0);
  g.restore();
  drawFinialLight(g,time,reduced,particles);
  g.globalCompositeOperation='lighter';
  wash(g,0,2,8+pulse*4,3+pulse,'#ff96355f');
  wash(g,0,9,17,4,'#ffa65344');
  g.restore();
}
