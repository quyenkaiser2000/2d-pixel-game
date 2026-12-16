import {ellipse,randomFrom} from '../../engine/pixels.js';
import {arc,TAU,wash} from './inlay-art.js';
import {smallSprite} from './static-sprite.js';

export const herbCrownHeight=53;
const ink='#081f26',ivory='#fff1ae',brass='#d9a653';
const dewY=-26.2;

function gradient(g,x,y,u,v,colors) {
  const p=g.createLinearGradient(x,y,u,v);
  colors.forEach((c,i)=>p.addColorStop(i/(colors.length-1),c));
  return p;
}
function line(g,data,tone,w) {
  g.strokeStyle=tone;
  g.lineWidth=w;
  g.stroke(typeof data==='string'?new Path2D(data):data);
}
function fill(g,data,tone) {
  g.fillStyle=tone;
  g.fill(typeof data==='string'?new Path2D(data):data);
}
function edge(g,data,face,trim) {
  const p=new Path2D(data);
  fill(g,p,face);
  line(g,p,ink,2.2);
  line(g,p,trim,1.04);
}
function paired(g,draw) {
  for(const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    draw(side);
    g.restore();
  }
}

// A pair of saddles follows the pitch of the two upper hips. The far
// edge of the socket disappears behind the calyx, the near edge stays lit.
function socket(g,wide=true) {
  const bronze=gradient(g,-18,0,18,0,
    ['#603725','#ecac57','#ffefb1','#b37538','#744124','#dfa453','#67402d']);
  ellipse(g,'#07141993',2,4,23,5.6);
  ellipse(g,'#04171bf2',0,2,20,4.9);
  if(wide) paired(g,s=>{
    const foot='M10 -5 C18 -3 24 -2 29 -7 C33 -11 37 -10 37 -6 C37 -3 34 -2 32 -4 C29 0 25 3 12 4Z';
    const metal=gradient(g,19,-7,24,3,['#744119','#fff3ac','#b07035','#673224']);
    edge(g,foot,'#113f3e',metal);
    line(g,'M13 1 C25 2 29 -4 32 -7 Q35 -9 35 -6 Q35 -5 34 -5',s<0?ivory:brass,1.25);
    fill(g,'M19 -.5 Q23 -3 28 -4 Q24 -.4 19 -.5','#5fb59d');
    ellipse(g,'#714725',17,1.5,1.63,1.36);
    ellipse(g,ivory,17-.32*s,1,.81,.67);
  });
  for(const [y,r,h,tone] of [[-.6,17.6,2.75,bronze],[-4.5,14.8,3.8,
    gradient(g,-15,0,15,0,['#11312c','#558f71','#134338','#0c2929','#306548'])],[-7,16,2.45,bronze]]) {
    const ry=r*.292;
    ellipse(g,ink,0,y+h,r+.55,ry+.73);
    ellipse(g,tone,0,y+h,r,ry);
    g.fillStyle=tone;g.fillRect(-r,y,r*2,h);
    ellipse(g,'#122d29',0,y,r,ry);
    arc(g,0,y,r,ry,0,Math.PI,'#4c3224',1);
    arc(g,0,y+.4,r,ry,.12,2.97,'#ffdc83',.68);
    arc(g,0,y+.36,r,ry,1.7,2.46,'#fffaca',.62);
  }
  for(let i=1;i<12;i++) {
    const a=i*Math.PI/12,x=14.8*Math.cos(a),y=-2.1+4.35*Math.sin(a);
    ellipse(g,ink,x,y,.83,.85);
    ellipse(g,i%2?brass:'#80e3c7',x-.07,y-.21,.59,.55);
  }
}

// Glazed petals with a translucent inner blade and an opaque, rolled edge.
// The upper whorl is visible behind the seed, with cool shadows at its root.
function corolla(g) {
  const tip=gradient(g,0,-45,0,-12,[ivory,'#dea556','#845433','#523023']);
  edge(g,'M0 -13 C-19 -28 -5 -35 0 -45 C3 -36 19 -29 0 -13Z',
    gradient(g,-10,-25,9,-30,['#0e594f','#65c5a3','#e0ffd7','#66cfb4','#15504e']),tip);
  fill(g,'M0 -42 C1 -35 6 -31 5 -25 L-2 -24 Q1 -34 0 -42','#1c816a');
  line(g,'M0 -43 Q-1 -36 -4 -32','#ffffcd',.78);
  paired(g,s=>{
    const back=gradient(g,7,-16,23,-39,['#082833','#0b6b60','#65ccaa','#c5f9cf','#fff8cf']);
    edge(g,'M3 -13 C-4 -36 15 -30 22 -40 C18 -30 32 -26 3 -13Z',back,tip);
    fill(g,'M5 -16 C6 -30 18 -28 21 -37 Q18 -20 5 -16',s<0?'#278673':'#0c615c');
    line(g,'M4 -16 C8 -26 18 -26 21 -37','#acffd3',.91);
    line(g,'M9 -21 Q18 -24 20 -30','#75bf92',.64);
    line(g,'M9 -26 Q13 -29 18 -31','#c8ffb4',.57);
    line(g,'M9 -32 Q18 -33 21 -39',ivory,.79);
    fill(g,'M15 -34 Q21 -37 22 -40 Q19 -34 15 -34',ivory);
    line(g,'M16 -32 Q19 -33 20 -36','#fffee0',.62);
    const blade=gradient(g,10,-8,22,-32,['#102e31','#0d564d','#269e83','#a7ebac','#f3ffca']);
    edge(g,'M3 -12 C13 -15 15 -27 26 -25 Q33 -24 37 -30 C33 -14 26 -10 3 -12Z',blade,tip);
    fill(g,'M10 -13 C23 -13 31 -18 34 -26 C27 -18 20 -24 10 -13Z','#12726a');
    line(g,'M11 -14 C22 -24 29 -19 35 -27',s<0?'#ceffca':'#88dcbd',.9);
    line(g,'M17 -15 C21 -18 29 -17 32 -22','#529e82',.62);
    line(g,'M19 -23 C24 -26 30 -22 35 -28',ivory,.84);
    arc(g,24,-21.83,.66,.66,0,TAU,'#e3ffd7',.42);
  });
}

function seed(g) {
  // Recessed cup, then pollen-tipped stamens reflected in the lower glass.
  ellipse(g,ink,0,-15,14.5,6.2);
  ellipse(g,'#be8434',0,-15.4,13.5,5.38);
  ellipse(g,'#144b3c',0,-15.7,12.24,4.6);
  wash(g,0,-18,13,8,'#ffdb68c4');
  paired(g,s=>{
    for(let j=0;j<3;j++) {
      const u=8+j*2.35,v=-28+j*2.7+s*.48;
      const stem='M3 -14 Q'+(u+2)+' -17 '+u+' '+v;
      line(g,stem,'#3c3723',1.57);
      line(g,stem,'#f4c25b',.7);
      ellipse(g,'#754527',u,v,1.39,1.72);
      ellipse(g,'#f6c461',u,v-.26,1.09,1.43);
      ellipse(g,'#ffffd0',u-.29*s,v-.68,.62,.73);
    }
  });
  g.save();
  g.translate(0,dewY);
  wash(g,0,0,17.5,16,'#abffb8bb');
  const glass=g.createRadialGradient(-1.4,-1.7,.24,0,0,9.25);
  for(const [t,c] of [[0,'#ffffe5'],[.21,'#d6ff8e'],[.44,'#63f5a7'],[.7,'#04b290'],
    [.89,'#086761'],[1,'#063c42']]) glass.addColorStop(t,c);
  ellipse(g,'#073c39',0,0,9.73,9.73);
  ellipse(g,glass,0,0,9.06,9.06);
  arc(g,0,0,9.09,9.09,2.49,5.99,'#dcffd2',.75);
  arc(g,0,.26,8.72,8.62,.21,2.26,'#58fbd9',.84);
  arc(g,.15,.85,7.6,6.94,.52,1.73,'#d3ffd7',.67);
  fill(g,'M-7 -3 Q-5 -9 2 -7 Q-3 -6 -4 -3 Q-6 -1 -7 -3','#ebfff48a');
  // A pair of tiny leaves suspended in the glass.
  fill(g,'M-.8 2 Q-.6 -3 4.6 -4.6 Q4.2 .5 -.8 2','#ecffbf');
  fill(g,'M-.4 2.3 Q-4 1.6 -4.4 -1.45 Q-.81 -.83 -.4 2.3','#f9ffcd');
  line(g,'M-1 4.5 Q-.54 .5 2.5 -2.4','#fffee5',.65);
  line(g,'M-6.5 .8 C-6.7 5 1 7.7 5.6 2.3','#aaffdeaf',.54);
  ellipse(g,'#ffffff',-4.98,-4.62,1.16,1.39);
  ellipse(g,'#ffffff',-6.4,-2.12,.55,.62);
  ellipse(g,'#cbffbc',5.8,1.58,.58,.87);
  g.restore();
}

function calyx(g) {
  const trim=gradient(g,0,-22,0,-3,[ivory,'#ffd87a','#9b5a29','#e8b95d']);
  paired(g,s=>{
    const blade=gradient(g,14,-18,18,-7,['#80e8a6','#21977f','#164d4c','#092d35']);
    edge(g,'M3 -8 Q10 -18 21 -17 C27 -17 31 -14 37 -20 C35 -12 29 -10 24 -9 Q16 -5 3 -8Z',blade,trim);
    line(g,'M9 -9 C23 -17 27 -10 35 -18',s<0?'#a5ecc1':'#5ab49c',.84);
    line(g,'M22 -11 Q31 -12 35 -17','#1d726d',.68);
    const cup=gradient(g,3,-6,18,-20,['#092531','#0e5248','#3eac79','#cef7b5']);
    edge(g,'M1 -7 C9 -21 15 -15 21 -23 Q21 -5 1 -7Z',cup,trim);
    fill(g,'M6 -9 Q17 -10 20 -20 Q19 -8 6 -9','#06534a');
    line(g,'M5 -9 C11 -15 15 -11 20 -21','#a8edad',.73);
    const curl='M3 -5 C11 -5 19 -5 21 -10 C22 -14 17 -14 18 -11 Q18 -10 19 -10.5';
    line(g,curl,ink,2.93);
    line(g,curl,'#b06f31',1.97);
    g.save();g.translate(0,-.42);
    line(g,curl,s<0?ivory:'#ffd282',.83);
    g.restore();
  });
  const enamel=gradient(g,-5,-14,5,-9,['#155649','#57c995','#106353','#082f36']);
  edge(g,'M0 -3 C-10 -7 -4 -12 0 -18 C3 -13 10 -7 0 -3Z',enamel,trim);
  fill(g,'M0 -5 Q-5 -8 0 -15 Q-1 -9 0 -5','#b3ed9b');
  line(g,'M0 -15 Q4 -8 0 -5','#e6bd63',.67);
  ellipse(g,'#f7d68a',0,-8.74,1.19,1.65);
  ellipse(g,'#ffffdd',-.28,-9.3,.67,.73);
}

export function paintHerbCrown(g,x,y) {
  g.save();
  g.translate(x,y);
  g.lineJoin='round';g.lineCap='round';
  wash(g,0,-23,44,28,'#54e3b567');
  for(const side of [-1,1]) wash(g,side*21,-29,26,23,'#6bffb581');
  socket(g);
  corolla(g);
  seed(g);
  calyx(g);
  g.restore();
}

// The short ridges carry a single closed bud. The tall inner petal is
// cupped by two overlapping folds and a foreshortened sepal in front.
export function paintHerbBud(g,x,y) {
  g.save();
  g.translate(x,y);
  g.lineJoin='round';g.lineCap='round';
  wash(g,0,-17,15,18,'#6affbc50');
  g.save();
  g.scale(.55,.66);
  socket(g,false);
  g.restore();

  const rim=gradient(g,0,-29,3,-5,[ivory,'#e6af58','#9e5f2a','#ffd979']);
  const glass=g.createRadialGradient(-1.9,-19,.3,0,-16,11.4);
  for(const [t,c] of [[0,'#fffed3'],[.23,'#c6ffb3'],[.48,'#70e8ad'],[.77,'#1e9480'],[1,'#0b443f']])
    glass.addColorStop(t,c);
  edge(g,'M0 -4 C-15 -8 -4 -24 0 -29 C2 -24 16 -10 0 -4Z',glass,rim);
  fill(g,'M0 -27 Q7 -19 3 -13 Q3 -20 0 -27','#125b5c98');
  line(g,'M-5.2 -16 Q-4.6 -21 -.36 -26.3','#ffffd5',.81);
  line(g,'M-.4 -15 C2 -19 -.4 -21 .4 -25','#efffb2a4',.61);
  ellipse(g,'#ffffff',-3.32,-19.4,.73,1.15);

  const far=gradient(g,-7,-16,3,-7,['#9add9b','#338d6b','#0c544c','#082b34']);
  edge(g,'M1 -4 C-7 -4 -11 -12 -5.8 -21 C-5 -14 3 -16 4 -7Z',far,rim);
  line(g,'M-6 -19 Q-5.6 -11 1 -9','#ccffba',.66);
  line(g,'M-5.8 -20 Q-5.1 -17 -2.6 -16',ivory,.76);
  const near=gradient(g,-2,-13,7,-6,['#cef7ae','#47b997','#0e655a','#0c343b']);
  edge(g,'M-3 -5 C-5 -14 5 -12 5.3 -22 C11 -13 7 -4 -3 -5Z',near,rim);
  fill(g,'M-2 -6 Q6 -12 6 -18 Q7 -8 -2 -6','#0c554dd6');
  line(g,'M-2.2 -7 C0 -11 4 -11 5.8 -18','#dcffbc',.72);
  line(g,'M-3 -9 Q-2.5 -11 1 -13.5','#ffda7c',.66);
  line(g,'M3.6 -17.2 Q5.1 -19 5.3 -21',ivory,.78);
  // Gold lip over the roots of the petals, seated inside the upper ring.
  const cup=gradient(g,-5,-8,5,-4,['#4fa37b','#0d574c','#092e30']);
  edge(g,'M0 -3 Q-8 -4 -7.7 -11 Q-3 -6 0 -11 Q4 -6 7.7 -11 Q8 -4 0 -3Z',cup,rim);
  line(g,'M-6.6 -6.5 Q-5 -4 -1 -3.6',ivory,.62);
  ellipse(g,ink,0,-6.3,1.99,2.55);
  ellipse(g,brass,0,-6.5,1.57,2.1);
  ellipse(g,'#35bf97',0,-6.5,1.04,1.43);
  ellipse(g,'#ffffcd',-.31,-7,.52,.65);
  g.restore();
}

// Only local light moves. The ceramic, glass and castings are rasterized
// once with the roof, including their highlights with lighting turned off.
const nimbus=smallSprite(68,26,26,g=>{
  wash(g,0,0,33,25,'#4bffb969');
  wash(g,0,0,16,15,'#9aff9e85');
  wash(g,-1,-1,7,7,'#ffffaba4');
});
const sparkle=smallSprite(12,7,7,g=>{
  wash(g,0,0,5.5,5.5,'#ffeba9a4');
  fill(g,'M0 -6 Q.32 -.5 4.4 0 Q.34 .4 0 6 Q-.32 .42 -4.4 0 Q-.3 -.54 0 -6',ivory);
  ellipse(g,'#ffffff',0,0,.94,1.2);
});
const pollen=smallSprite(8,4,4,g=>{
  wash(g,0,0,4,4,'#acffb899');
  ellipse(g,'#fbffbb',0,0,.66,.96);
});
const gleam=smallSprite(28,13,13,g=>{
  wash(g,0,0,14,13,'#6efdb66e');
  wash(g,0,0,6,6,'#d6ff9981');
});
const rng=randomFrom(7147);
const grains=Array.from({length:18},(_,i)=>({
  side:i%2?1:-1, phase:rng(), outer:i%3===1,
  drift:6+rng()*10, rise:rng()*7, scale:.58+rng()*.65
}));

function glint(g,x,y,scale,alpha) {
  if(scale<.08) return;
  g.save();
  g.globalAlpha=alpha;
  g.translate(x,y);g.scale(scale,scale);
  sparkle(g,0,0);
  g.restore();
}

export function drawHerbBudLight(g,x,y,side,time,reduced,particles,bounds) {
  if(bounds && (y<bounds.y || y-40>bounds.y+bounds.height ||
    x+18<bounds.x || x-18>bounds.x+bounds.width)) return;
  g.save();
  g.translate(x,y);
  const alpha=g.globalAlpha,a=TAU*(time/6%1);
  const breath=reduced ? .5 : .5+.5*Math.sin(a+side*1.24);
  g.globalAlpha=alpha*(.33+.34*breath);
  gleam(g,0,-19);
  if(!reduced) {
    glint(g,-3.32,-19.4,.14+.32*breath**4,alpha*.78);
    g.globalAlpha=alpha*(.14+.33*breath);
    gleam(g,0,-26.8);
    // Slow rising pollen follows the closed sides, leaving the main
    // crown as the only open flower with long trails of vapour.
    const count=Math.round(4*particles/100);
    for(let i=0;i<count;i++) {
      const t=(a/TAU*(i%2?1:2)+i*.37+(side+1)*.16)%1;
      const drift=Math.sin(t*Math.PI);
      const u=side*(i%2?1:-1)*(6+4*drift-4*t)+1.65*Math.sin(t*6+i);
      const v=-15-t*(18+i);
      if(i===1) glint(g,u,v,.37*drift,alpha*.69*drift);
      else {
        g.globalAlpha=alpha*.65*drift*drift;
        pollen(g,u,v);
      }
    }
  }
  g.restore();
}

// The base stays attached to the petal. Delay the bend with height so
// the curl travels upward, then let both tips drift with the same breeze.
function vapour(g,side,a) {
  const phase=side*1.83;
  const bend=35+4*Math.sin(3*a+phase);
  const turn=32+6*Math.sin(3*a+phase-2.23);
  const end=24+7*Math.sin(3*a+phase-4.45)+side*5*Math.sin(a);
  const crest=-35+2.4*Math.sin(2*a+phase);
  const spread=2.2+1.7*Math.sin(4*a+phase);
  g.save();
  g.scale(side,1);
  const silk=new Path2D();
  silk.moveTo(17,-20);
  silk.bezierCurveTo(bend,-21,turn-6,-28,turn,crest);
  silk.bezierCurveTo(turn+7,crest-7,end-7,-42,end,-50);
  silk.bezierCurveTo(end-10,-42,turn+11,crest-8,turn+spread,crest);
  silk.bezierCurveTo(turn-6,-28,bend+9,-21,17,-20);
  const sheen=gradient(g,0,-20,0,-50,['#67efbb00','#58f8bd71','#d3ffbf5a','#81fadb37','#6adfde00']);
  fill(g,silk,sheen);
  line(g,silk,sheen,.42);
  gleam(g,turn,crest);
  g.restore();
}

export function drawHerbCrownLight(g,x,y,time,reduced,particles,bounds) {
  if(bounds && (y+6<bounds.y || y-herbCrownHeight>bounds.y+bounds.height ||
    x+56<bounds.x || x-56>bounds.x+bounds.width)) return;
  g.save();
  g.translate(x,y);
  const alpha=g.globalAlpha,a=reduced?0:TAU*(time/6%1);
  const bloom=.5+.5*Math.sin(2*a);
  g.globalAlpha=alpha*(.4+.35*bloom);
  nimbus(g,0,dewY);
  if(!reduced) {
    glint(g,-4.97,dewY-4.6,.38+.72*bloom**4,alpha);
    for(const s of [-1,1]) {
      const flash=Math.max(0,Math.cos(a*2+s*1.97))**8;
      g.globalAlpha=alpha*(.28+.5*flash);
      gleam(g,s*21.4,-38.2);
      glint(g,s*21.7,-39.2,flash*.67,alpha*.94);
      glint(g,s*36.4,-29.3,Math.max(0,Math.cos(a*2+s*1.97-.6))**8*.61,alpha);
    }
  }
  if(!reduced && particles>0) {
    // Two strands of vapour curl away from the cup and thin above the
    // side petals. They never cross the seed or form a solid ring.
    for(const side of [-1,1]) {
      g.globalAlpha=alpha*(.59+.31*Math.sin(a*2+side*1.7))*particles/100;
      vapour(g,side,a);
    }
    const count=Math.round(grains.length*particles/100);
    for(let i=0;i<count;i++) {
      const {side,phase,outer,drift,rise,scale}=grains[i];
      const t=(a/TAU*(outer?2:3)+phase)%1;
      const u=side*((outer?31:7)+drift*t+3*Math.sin(t*5+phase*TAU))+3*t*Math.sin(a);
      const v=(outer?-23:-18)-(28-rise)*t;
      const life=Math.sin(t*Math.PI);
      if(i%5===0) glint(g,u,v,scale*life*.54,alpha*life);
      else {
        g.globalAlpha=alpha*life*(.68+.28*Math.sin(3*a+i));
        pollen(g,u,v);
      }
    }
  }
  g.restore();
}
