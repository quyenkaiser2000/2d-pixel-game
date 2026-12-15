import {clamp,ellipse,pixel,polygon} from '../../engine/pixels.js';
import {beveled,diamond} from './inlay-art.js';
import {swordPalette} from './van-kiem-palette.js';

const ink='#122536',gold='#e4ad61',ivory='#ffedab';

// The outer poles catch more wind. The two sheltered banners have different
// tension, so a passing gust does not set the whole row swinging in step.
const flags=[
  {x:-305,exposure:1.08,rate:2.61,phase:.45,twist:1.1,length:1},
  {x:-258,exposure:.67,rate:3.54,phase:3.3,twist:-.85,length:.97},
  {x:258,exposure:.83,rate:3.13,phase:1.6,twist:.78,length:1.02},
  {x:305,exposure:1,rate:2.87,phase:5.1,twist:-1,length:.99}
];

export function drawHangingBanner(g,{x,exposure,rate,phase,twist,length},t,sword=false) {
  g.save();
  g.translate(x,-59);
  const air=t-x/360;
  const gust=.55+.28*Math.sin(air*1.34)+.17*Math.sin(air*2.21+.8);
  const eddy=Math.sin(t*(rate-.92)+phase);
  const wind=exposure*(.1+.24*gust+.13*eddy);
  const wave=t*rate+phase+.68*Math.sin(air*.91+phase);
  const ripple=t*(rate+2.28)+phase*2.7;
  const amplitude=exposure*(.33+.4*gust+.11*Math.cos(t*1.71+phase));
  // Integrate the tilt of successive strips. A lifted hem shortens the
  // vertical projection instead of stretching the cloth during a gust.
  const strips=12,step=49*length/strips;
  const spine=[[0,0]];
  for(let i=0;i<strips;i++) {
    const h=(i+.5)/strips;
    const bend=wind*(.55+.8*h)+amplitude*(.3+.7*h)*Math.sin(wave-h*(rate+1.65))
      +.2*h*h*Math.sin(ripple-9*h);
    const angle=.63*Math.tanh(bend/.63);
    const [px,py]=spine[i];
    spine.push([px+step*Math.sin(angle),py+step*Math.cos(angle)]);
  }
  function cloth(u,v) {
    const h=clamp(v/49,0,1),i=Math.min(strips-1,Math.floor(h*strips)),f=h*strips-i;
    const [a,b]=spine[i],[c,d]=spine[i+1];
    const fold=wave-h*5.2+u*.09*twist;
    return [a+(c-a)*f+u*(1-.12*h*(1+Math.cos(fold))),
      b+(d-b)*f+h*u*.19*twist*Math.sin(fold)+h*h*Math.sin(ripple-h*7+u*.17)];
  }
  // Use the same curved seams for the silhouette, piping and silk folds.
  function seam(u,start,end) {
    const step=(end-start)/3;
    for(let i=0;i<3;i++) {
      const v=start+i*step;
      g.bezierCurveTo(...cloth(u,v+step/3),...cloth(u,v+2*step/3),...cloth(u,v+step));
    }
  }
  function hem(r,y) {
    g.beginPath();
    g.moveTo(...cloth(-r,0));
    seam(-r,0,y);
    g.quadraticCurveTo(...cloth(-4,y+4),...cloth(0,y+8));
    g.quadraticCurveTo(...cloth(4,y+4),...cloth(r,y));
    seam(r,y,0);
    g.closePath();
  }
  function stroke(color,width) {
    g.strokeStyle=color;
    g.lineWidth=width;
    g.stroke();
  }

  const [tx,ty]=cloth(0,49);
  const swing=wind*5+2.7*Math.sin(wave-rate-2.45)+.9*Math.sin(ripple-10);
  g.beginPath();
  g.moveTo(tx,ty);
  g.quadraticCurveTo(tx+swing*.3,ty+4,tx+swing,ty+7);
  stroke(ink,2.8);
  stroke(gold,1.45);
  diamond(g,tx+swing,ty+6,1.45,2.1,ivory);

  g.save();
  g.translate(1.5+wind*4,2+gust);
  hem(13,41);
  g.fillStyle='#0d1c32a8';
  g.fill();
  g.restore();
  hem(13,41);
  g.fillStyle=sword?swordPalette.lapis:'#145463';
  g.fill();
  stroke(ink,2.6);
  stroke(gold,1.25);
  hem(10.5,38);
  g.fillStyle=sword?swordPalette.blue:'#197779';
  g.fill();
  stroke('#f3cb88',.8);

  if(sword) {
    // The long embroidered blade bends with the centre seam of the banner.
    g.beginPath();
    g.moveTo(...cloth(0,7));
    seam(0,7,15);
    for(const side of [-1,1]) {
      g.moveTo(...cloth(0,15));
      g.quadraticCurveTo(...cloth(side*6,12),...cloth(side*8,18));
      g.moveTo(...cloth(side*2,16));
      seam(side*2,16,25);
      g.lineTo(...cloth(0,36));
    }
    stroke(swordPalette.ivory,1.3);
    polygon(g,swordPalette.ice,[cloth(0,11),cloth(2.5,15),cloth(0,19),cloth(-2.5,15)]);
  } else {
    g.beginPath();
    for(const side of [-1,1]) {
      g.moveTo(...cloth(0,12));
      g.bezierCurveTo(...cloth(side*3,19),...cloth(side*9,15),...cloth(side*8,22));
      g.bezierCurveTo(...cloth(side*7,27),...cloth(side*1,21),...cloth(side*6,21));
      g.moveTo(...cloth(side*7,27));
      g.quadraticCurveTo(...cloth(side*2,27),...cloth(0,33));
    }
    stroke(ivory,1.55);
    g.beginPath();
    for(const [u,v] of [[0,17.5],[2.3,22],[0,27],[-2.3,22]]) g.lineTo(...cloth(u,v));
    g.fillStyle='#c5ffe1';
    g.fill();
  }

  const alpha=g.globalAlpha;
  for(const [u,w,tint] of [[-6,3,sword?'#a7ddff4a':'#91ffe43b'],[0,4,'#0d28452d'],[7,2,'#06223c60']]) {
    g.globalAlpha=alpha*(.68+.32*Math.sin(wave+u*.35));
    const bottom=46-Math.abs(u)*.65;
    g.beginPath();
    g.moveTo(...cloth(u,0));
    seam(u,0,bottom);
    seam(u+w,bottom,0);
    g.fillStyle=tint;
    g.fill();
  }
  g.globalAlpha=alpha;
  g.fillStyle=ink;
  g.fillRect(-17,-2,34,4);
  g.fillStyle=gold;
  g.fillRect(-17,-1,34,2);
  for(const side of [-1,1]) {
    g.fillRect(side*8-1,-1,2,6);
    diamond(g,side*17,0,3,3.4,gold);
    diamond(g,side*17,0,1.6,2,ivory);
  }
  g.restore();
}

export function drawGateFlags(ctx,time,reduced) {
  ctx.save();
  ctx.lineCap='round';
  ctx.lineJoin='round';
  for(const flag of flags) drawHangingBanner(ctx,flag,reduced?0:time);
  ctx.restore();
}

export function drawCourtBanner(g,{x,y,index,theme},time,reduced) {
  const sword=theme==='sword';
  g.save();
  g.translate(x,y);
  g.lineCap=g.lineJoin='round';
  ellipse(g,'#14283471',4,1,14,4);
  polygon(g,ink,beveled(0,-3,9,5,3));
  polygon(g,sword?'#667ea6':'#536f70',beveled(0,-6,9,3,3));
  pixel(g,-7,-4,14,1,gold);
  pixel(g,-3,-64,6,58,ink);
  pixel(g,-2,-64,3,57,'#8b5035');
  pixel(g,-2,-63,1,56,'#d6974c');
  for(const py of [-64,-12,-9]) pixel(g,-4,py,8,2,gold);
  diamond(g,0,-67,4,7,ink);
  diamond(g,0,-67,3,6,gold);
  diamond(g,0,-67,2,4,sword?swordPalette.ice:'#8bffdb');
  const wind=flags[index%flags.length];
  g.translate(-wind.x,0);
  drawHangingBanner(g,wind,reduced?0:time+y*.017,sword);
  g.restore();
}
