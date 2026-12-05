import {hex, smooth} from './pixel-fx/painter.js';

const tip = 46;
const steel = {
  outline:hex('#142126'), shadow:hex('#243840'), face:hex('#3a5b60'),
  ridge:hex('#71938f'), silver:hex('#abc2bc'), brightEdge:hex('#c9ddd5')
};
const bronze = {
  shadow:hex('#463429'), face:hex('#876646'), rim:hex('#b89666'), patina:hex('#587367')
};
const grip = {dark:hex('#223036'), band:hex('#3b4846'), thread:hex('#52605a')};
const jade = hex('#83c8b0');
const ivory = hex('#f1dfb6');
const aura = {
  bed:hex('#29d2b0'), edge:hex('#368f80'), jade:hex('#65e6c5'),
  mint:hex('#a9ffe8'), core:hex('#e6fff2'), point:hex('#fff4d8')
};

function drawAuraRibbons(p, t, strength, reach, dissolve, reduced) {
  const steps = reduced ? 13 : 23;
  const count = reduced ? 2 : 4;
  for (let index=0;index<count;index++) {
    const primary = index<2;
    const side = index%2===0 ? -1 : 1;
    const phase = t*(primary ? 4.2 : 3.1)+index*Math.PI+(primary ? 0 : .85);
    const position = u => {
      const envelope = Math.sin(Math.PI*u)**.82;
      const wave = phase+u*(primary ? 5.35 : -4.3);
      if (primary) {
        return [-8+(tip+14)*u+2.4*Math.cos(wave)*envelope,
          Math.sin(wave)*(5.5+reach*envelope)];
      }
      return [3+index*2+(43-index*2)*u+1.8*Math.cos(wave)*envelope,
        side*(6.8+reach*.77*envelope+3*Math.sin(wave)*envelope)];
    };
    let a = position(0);
    for (let j=1;j<=steps;j++) {
      const u = (j-.5)/steps;
      const b = position(j/steps);
      const taper = Math.sin(Math.PI*u)**.79;
      const shimmer = .81+.19*Math.sin(t*10.5-9*u+index);
      const alpha = Math.min(.99,strength*(primary ? 1 : .76)*taper*shimmer);
      const width = .55+taper*strength*(reduced ? 2.2 : primary ? 4.8 : 3.65);
      const edge = Math.min(Math.abs(a[1]),Math.abs(b[1]));
      const bright = edge>8 && (primary || u>.49);
      p.beam(...a,...b,width,(s,v)=>v<.35 ? bright ? aura.core : aura.mint : v<.68 ? aura.jade : aura.edge,
        (s,v)=>alpha*(1-v*.45));
      if (!reduced && edge>9 && taper>.43) p.glowLine(...a,...b,6.2,aura.bed,alpha*.34);
      a = b;
    }
    if (reduced || !primary) continue;
    const drift = (t*.94+index*.51)%1;
    const [x,y] = position(.32+.55*drift);
    const offset = (y<0 ? -1 : 1)*(3.8+6*drift+10*dissolve);
    const fade = Math.sin(drift*Math.PI)*strength;
    p.line(x-4,y+offset-.65,x+1,y+offset,aura.jade,fade*.73);
    p.dot(x+3.1,y+offset,drift>.78 ? ivory : aura.mint,fade*.76);
  }
}

function drawTipFlare(p, t, strength, opening, charge, reduced) {
  const point = tip+(reduced ? 5 : 9)+4*opening+4*charge;
  const spread = (reduced ? 2.4 : 4.1)+2.5*opening+1.4*charge;
  const alpha = Math.min(1,strength*(.83+.17*Math.sin(t*9.1)));
  p.poly([[tip-6,0],[tip-1,-spread],[tip+5,-spread*.61],[point,0],
    [tip+4,spread*.52],[tip-1,spread]],aura.jade,alpha*.91);
  p.poly([[tip-3,0],[tip+2,-spread*.34],[point-2,0],[tip+2,spread*.34]],aura.point,alpha);
  if (reduced) return;
  for (const side of [-1,1]) {
    p.line(tip-7,side*spread*.9,tip-2,side*spread*1.28,aura.jade,alpha*.53);
    p.line(tip-2,side*spread*1.28,point+1,0,aura.mint,alpha*.75);
  }
  p.glow(tip+6,0,5.5,aura.bed,alpha*.46);
}

// Drawn with the painter along +x so the spear point, inlays and wisps rotate together.
export function drawSwordDomainBlade(p, t, charge, dissolve, reduced) {
  const risen = smooth(.24,.57,t);
  const opening = smooth(.47,.63,t)*(1-smooth(.77,1.01,t));
  const strength = (.24+.69*risen+.24*opening+.28*charge)*(reduced ? .76 : 1);
  const reach = (5+14*risen+6*opening+5*charge+9*dissolve)*(reduced ? .57 : 1);
  drawAuraRibbons(p,t,strength,reach,dissolve,reduced);
  drawTipFlare(p,t,strength,opening,charge,reduced);

  p.poly([[-22,-2],[-19,-3],[-7,-2.4],[-7,2.4],[-19,3],[-22,2]],steel.outline);
  p.poly([[-20,-1.7],[-8,-1.5],[-8,1.5],[-20,1.7]],grip.dark);
  for (let x=-17;x<=-10;x+=2.4) p.line(x,-1.5,x+1.3,1.1,grip.band);
  p.line(-17,-1,-10,-.8,grip.thread,.58);
  p.poly([[-22,-.8],[-20,-2.7],[-18.1,-2],[-18.6,2.2],[-20.5,2.5],[-22,1]],bronze.shadow);
  p.line(-21,-.5,-19,-1.8,bronze.rim);

  p.poly([[-7,-3.8],[-3,-5.7],[6,-5.5],[20,-4.9],[32,-4.1],[41,-1.9],[tip,0],
    [41,1.9],[32,4.1],[20,4.9],[6,5.5],[-3,5.7],[-7,3.8]],steel.outline);
  p.poly([[-5,0],[-2,-4.6],[7,-4.4],[20,-3.8],[32,-3],[39,-1.5],[tip-1,0],
    [33,.35],[13,.5],[-4,.6]],steel.face);
  p.poly([[-5,.3],[13,.5],[32,.36],[tip-1,0],[32,3.1],[20,3.8],[6,4.45],[-2,4.6]],steel.shadow);

  // The bevel narrows to a point and leaves most of the blade face in dark steel.
  p.poly([[-2,-4.8],[7,-4.65],[20,-4.1],[32,-3.33],[41,-1.64],[tip,0],
    [32,-1.8],[20,-2.68],[5,-3.2],[-2,-3.35]],steel.ridge);
  p.line(-1,-4.4,15,-4,steel.silver,.96);
  p.line(15,-4,31,-3.05,steel.silver,.92);
  p.line(31,-3.05,41,-1.38,steel.brightEdge,.94);
  p.line(41,-1.38,tip,0,steel.silver,.91);
  p.line(4,4.35,22,3.7,steel.ridge,.80);
  p.line(22,3.7,32,3.15,steel.ridge,.83);
  p.line(32,3.15,tip,0,steel.silver,.74);
  p.line(-3,.25,28,.12,steel.ridge,.74);
  p.line(28,.12,39,0,steel.silver,.64);
  p.line(1,-1.05,24,-1.35,steel.shadow,.95);
  p.line(6,1.1,26,.95,steel.face,.87);

  p.poly([[-10,0],[-7.5,-3.1],[-6,-6.6],[-2.7,-8.9],[.4,-7.5],[-3.35,-4.7],[-4,-1.85],
    [-2.6,0],[-4,1.85],[-3.35,4.7],[.4,7.5],[-2.7,8.9],[-6,6.6],[-7.5,3.1]],steel.outline);
  p.poly([[-9,0],[-6.8,-3.4],[-5.25,-6.4],[-2.4,-7.8],[-.9,-7.35],[-4.2,-4.65],[-5,-1.45],[-3.55,0],
    [-5,1.45],[-4.2,4.65],[-.9,7.35],[-2.4,7.8],[-5.25,6.4],[-6.8,3.4]],bronze.face);
  p.line(-5.3,-5.95,-2.2,-7.5,bronze.rim);
  p.line(-5,5.85,-2.35,7.4,bronze.patina);
  p.poly([[-8,0],[-6.1,-2.05],[-4.3,0],[-6.1,2.05]],bronze.shadow);
  p.poly([[-7.35,0],[-6.08,-1.34],[-4.95,0],[-6.08,1.25]],jade);
  p.dot(-6.15,-.45,steel.brightEdge,.85);

  const shine = .42+.34*charge+.19*Math.sin(t*4.7);
  p.line(33,-2.64,38,-1.82,ivory,shine);
  p.dot(37,-1.82,ivory,shine);
}
