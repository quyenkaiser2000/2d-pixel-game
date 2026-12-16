import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,beveled,outline,wash} from './inlay-art.js';
import {smallSprite} from './static-sprite.js';
import {stoneCourse} from './seal-stone-art.js';

const ink='#142a2b',gold='#e0b56c',ivory='#fff0ba';
const metal=['#664332','#ebba6b','#fff0b0','#be793e','#70432b','#ca9249'];
const celadon=['#19473f','#56987b','#86bd92','#36785d','#164538','#295849'];
const basalt=['#334944','#76897b','#97a383','#54695c','#324641','#516356'];

function finish(g,r,tones) {
  const p=g.createLinearGradient(-r,0,r,0);
  tones.forEach((c,i)=>p.addColorStop(i/(tones.length-1),c));
  return p;
}

function form(g,d,fill,stroke=ink,width=.86) {
  const path=new Path2D(d);
  g.fillStyle=fill;
  g.fill(path);
  if(width) {
    g.strokeStyle=stroke;
    g.lineWidth=width;
    g.stroke(path);
  }
}

// A turned moulding: the lower ellipse is only visible along the front.
// Keep the same ellipse on both sides of a joint to seat each ring.
function rim(g,y,r,h,tones,top) {
  const depth=r*.41;
  const side=finish(g,r,tones);
  ellipse(g,ink,0,y+h+.45,r+.42,depth+.18);
  ellipse(g,side,0,y+h,r,depth);
  g.fillStyle=side;
  g.fillRect(-r,y,r*2,h);
  ellipse(g,top,0,y,r,depth);
  arc(g,0,y,r,depth,0,Math.PI,ink,.85);
  arc(g,0,y+.24,r,depth,.34,2.99,tones[2],.63);
  arc(g,0,y+h,r,depth,.44,2.85,'#0f241f9d',.52);
}

// A hollow bud with a rolled gold lip. The two halves of the folded leaf
// have different normals, including on the side facing away from the light.
function petal(g,x,y,angle,w,h,near,left) {
  g.save();
  g.translate(x,y);
  g.rotate(angle);
  g.scale(w/5,h/14);
  const blade='M0 1 C-9 -5 -.8 -11 0 -14 C.5 -11 9 -5 0 1Z';
  const glaze=finish(g,4,near?celadon:['#165246','#3a906a','#7dd095','#5cc490','#2b6961','#1b5246']);
  form(g,blade,glaze,ink,2.1);
  form(g,blade,glaze,left?'#ffdf90':'#d0984e',1.02);
  form(g,'M0 -1 Q-1 -6 0 -12 Q1 -8 3 -5 Q3 -3 0 -1Z',near?'#0b403a':'#1b6757',null,0);
  form(g,'M0 -2 Q-5 -5 0 -12 Q-1 -7 0 -2Z',left?'#c7e89a':'#76b58a',null,0);
  g.restore();
}

// The ring of sepals is drawn on either side of the glass, never over
// its centre. The same cup at a smaller scale tops the garden spillways.
export function lotusCup(g,x,y,scale=1) {
  g.save();
  g.translate(x,y);
  g.scale(scale,scale);
  g.lineJoin='round';
  const brass=finish(g,11,metal);
  for(const s of [-1,1]) {
    petal(g,s*1.5,-4,s*.61,5.55,14.5,false,s<0);
    petal(g,s*5,-2,s*1.16,4.8,11.6,false,s<0);
  }
  form(g,'M-11 -2 Q-10 4 -4 5 H4 Q10 4 11 -2Z',brass);
  ellipse(g,ink,0,-2,11,4.9);
  ellipse(g,brass,0,-2,10.5,4.35);
  ellipse(g,'#113a36',0,-2.4,9.3,3.35);
  ellipse(g,'#57bf92',0,-2,7.6,2.45);
  const glass=g.createRadialGradient(-1.9,-10,0,0,-9,8.2);
  for(const [t,c] of [[0,'#fffed2'],[.28,'#adffcf'],[.56,'#22d8b4'],[.79,'#148471'],[1,'#07554d']])
    glass.addColorStop(t,c);
  const drop='M0 -21 C-1 -16 -7 -15 -7 -9 C-7 .2 7 .2 7 -9 C7 -15 1 -16 0 -21Z';
  form(g,drop,glass,ink,2.7);
  form(g,drop,glass,'#f4cb7c',1.2);
  form(g,'M-1 -16 C-4 -12 -5 -13 -5 -9 Q-3 -12 -1 -16Z','#ecffdc',null,0);
  form(g,'M.7 -17 Q7 -10 3 -5 Q5 -11 .7 -17Z','#75fbd0',null,0);
  form(g,'M0 -14 C-1 -11 -4 -8 0 -6 Q3 -6 0 -14Z','#faffcf',null,0);
  ellipse(g,'#ffffff',-4.4,-8.1,.65,.88);
  ellipse(g,'#c2ffeb',2.7,-12.6,.65,.71);
  arc(g,0,-8.2,6.3,5.3,.03,3.08,'#82f8c4',.67);
  // The nearer row springs from a lower ring. Each outer petal curves
  // outwards, with a dark underside where it rolls back over the rim.
  for(const s of [-1,1]) {
    g.save();
    g.scale(s,1);
    form(g,'M3 1 Q6 -7 15 -8 Q12 -4 11 -2 Q10 2 3 1Z',brass);
    form(g,'M4 .2 C7 -6 9 -5 14 -7 Q7 2 4 .2Z',s<0?'#51977d':'#23795f','#f0cc7a',.7);
    form(g,'M4 1 Q10 -7 14 -7 Q8 1 4 1Z',s<0?'#8ac994':'#6bb781',null,0);
    g.restore();
    petal(g,s*1,3.1,s*.97,5.1,10.5,true,s<0);
  }
  petal(g,0,4,0,4.35,7.6,true,true);
  if(scale>.6) {
    for(const s of [-1,1]) {
      g.save();
      g.scale(s,1);
      const curl=new Path2D('M1 3 C5 3 9 -1 8 -3 Q7 -4 6 -2 Q6 -1 7 -1');
      for(const [w,c] of [[1.5,'#113c34'],[.72,gold]]) {
        g.lineWidth=w;g.strokeStyle=c;g.stroke(curl);
      }
      g.restore();
    }
    ellipse(g,ink,0,1,1.39,1.86);
    ellipse(g,'#8ce3a2',0,.8,1,1.26);
    ellipse(g,ivory,-.3,.45,.41,.62);
  }
  arc(g,0,1.1,8.4,3.9,.26,2.9,ink,1.75);
  arc(g,0,1.1,8.4,3.9,.26,2.9,gold,1.06);
  ellipse(g,ivory,-2,4.85,1,.45);
  g.restore();
}

// A low relief in a recessed stone panel, shared by the podium and beds.
// A dark inner bevel above and a pale lower return show the depth of the cut.
export function herbRelief(g,x,y,half,height,tone='#8fe9bc') {
  g.save();
  g.translate(x,y);
  g.scale(1,height/14);
  g.lineJoin='round';
  const frame=beveled(0,0,half,6.5,3.9);
  const face=g.createLinearGradient(0,-6,0,6);
  for(const [t,c] of [[0,'#142928'],[.42,'#24473e'],[1,'#507566']]) face.addColorStop(t,c);
  polygon(g,face,frame);
  outline(g,frame,'#263e38',1.35);
  outline(g,frame.slice(3,8).map(([u,v])=>[u,v+1]),'#dcd9ac',.94,false);
  outline(g,beveled(0,0,half-1.7,5.1,3),'#a8925c',.68);
  for(const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    g.scale((half-2)/20,1);
    const curl=new Path2D('M3 2 C8 2 9 -4 15 -3 C21 -2 18 4 15 2 C13 1 14 -1 15.5 -.7');
    for(const [dy,c,w] of [[.8,'#142e2a',2.4],[0,'#b1804d',1.55],[-.35,'#f8de97',.82]]) {
      g.save();
      g.translate(0,dy);
      g.strokeStyle=c;g.lineWidth=w;g.stroke(curl);
      g.restore();
    }
    form(g,'M6 3 Q9 -1 13 3 Q9 4 6 3Z','#99bb7c','#285242',.64);
    form(g,'M2 1 Q4 -3 8 -3 Q6 1 2 1Z','#bcd28c','#295642',.66);
    g.restore();
  }
  ellipse(g,ink,0,.3,4.6,5.3);
  ellipse(g,finish(g,4,metal),0,0,4.1,5);
  ellipse(g,'#16443d',0,0,3.1,4);
  form(g,'M0 -3.5 Q-4.4 .4 -1.8 2.2 Q0 4.1 1.8 2.2 Q4.4 .4 0 -3.5Z',tone,ink,.46);
  arc(g,0,.5,1.98,1.8,.15,2.78,'#306656',.67);
  ellipse(g,'#fff9c1',-.8,-.28,.72,1.21);
  g.restore();
}

function lampBody(g) {
  g.lineJoin='round';
  ellipse(g,'#1c2f288f',3,1.8,15.6,5);
  ellipse(g,'#132921ab',0,.8,13,5.3);
  rim(g,-3,12,3,basalt,'#acb795');
  rim(g,-5.4,10.4,2.2,celadon,'#577765');
  rim(g,-6.8,9,1.4,metal,'#d9bc7b');
  rim(g,-9,7,1.5,celadon,'#8aab88');
  const shaft=finish(g,7,basalt);
  form(g,'M-6.4 -9 Q-4 -13 -6 -24 H6 Q4 -13 6.4 -9 Q0 -4.5 -6.4 -9Z',shaft);
  const random=randomFrom(128);
  for(let i=0;i<38;i++) {
    g.fillStyle=i%2?'#e4f2bc62':'#22332d69';
    g.fillRect(random()*9-4.5,-10-random()*10,.36+random()*.58,.43);
  }
  for(const s of [-1,1]) {
    g.save();
    g.scale(s,1);
    const edge=new Path2D('M5.35 -9 Q3.6 -14 4.6 -22');
    g.strokeStyle=s<0?'#e1dba7':'#203831';g.lineWidth=.9;g.stroke(edge);
    g.restore();
  }
  for(const [y,r] of [[-4.4,10.4],[-1.9,12]]) for(let i=1;i<12;i++) {
    const a=i*Math.PI/12,u=r*Math.cos(a),v=y+.41*r*Math.sin(a);
    ellipse(g,ink,u,v,.55,.61);
    ellipse(g,i%2?'#94ac84':gold,u-.16,v-.23,.37,.38);
  }
  const brass=finish(g,5,metal);
  form(g,'M0 -20 C-6 -16 -4 -10 0 -9 Q7 -13 0 -20Z',brass);
  form(g,'M0 -18 C-4 -14 -2 -11 0 -10.6 Q4 -13 0 -18Z','#164b43');
  ellipse(g,'#97e4af',0,-13.2,1.1,1.9);
  ellipse(g,ivory,-.42,-13.9,.44,.81);
  rim(g,-23.5,6.4,2.2,metal,'#dcc28b');
  arc(g,0,-21,6,2.7,.36,2.78,'#16322f',.78);
  rim(g,-26,8.5,2.7,celadon,'#47795d');
  rim(g,-28,9.4,1.8,metal,'#b88752');
  lotusCup(g,0,-30);
}

const body=smallSprite(40,56,9,lampBody);
const glow=smallSprite(60,30,30,g=>{
  wash(g,0,0,29,28,'#5af4bf8c');
  wash(g,0,0,11,14,'#fcffdaba');
});
const reflection=smallSprite(56,12,12,g=>wash(g,0,0,27,10,'#a5f7a96b'));

export function medicineLamp(ctx,x,y,time,lit) {
  body(ctx,x,y);
  if(!lit) return;
  const pulse=Math.sin(time*1.65+x*.063);
  ctx.save();
  ctx.globalCompositeOperation='screen';
  ctx.globalAlpha*=.53+.16*pulse;
  glow(ctx,x,y-39);
  reflection(ctx,x,y);
  ctx.restore();
}

const postStone=['#657f70','#9caf8e','#425d55','#c5c5a2','#f6e1b5'];
const postJade=['#286458','#498568','#13453f','#73a78b','#d4e1a2'];

// Both flights meet at the same post on the landing. The handrail has a
// narrow sunlit top, a recessed fascia and a continuous shadow on the treads.
export function herbBalustrade(g,feet,upper) {
  const top=feet.map(([x,y])=>[x,y-12]);
  const shifted=(dx,dy)=>top.map(([x,y])=>[x+dx,y+dy]);
  outline(g,shifted(3,12),'#1b312770',5,false);
  for(const [x,y] of feet) {
    g.save();
    g.translate(x,y);
    stoneCourse(g,0,3.45,2.9,1.2,0,2,postStone);
    polygon(g,finish(g,2.35,basalt),[[-2.5,0],[-1.9,-11],[1.9,-11],[2.5,0]]);
    rim(g,-8,2.7,1.3,metal,'#c9b17d');
    g.restore();
  }
  const side=Math.sign(feet.at(-1)[0]-feet[0][0]);
  const a=shifted(-2.6*side,0),b=shifted(2.6*side,0);
  polygon(g,'#1b3635',[...a,...shifted(-2.6*side,4).reverse()]);
  polygon(g,'#5a816c',[...a,...b.slice().reverse()]);
  outline(g,b,'#183d38',1.05,false);
  outline(g,top,'#b5c7a3',1.65,false);
  outline(g,a,'#f5d792',1.15,false);
  outline(g,shifted(-2.6*side,3),'#c39755',.83,false);
  if(!upper) return;
  for(const [x,y] of [feet[0],feet.at(-1)]) {
    g.save();
    g.translate(x,y);
    stoneCourse(g,0,5.6,4.4,2.3,0,2.9,postStone);
    stoneCourse(g,0,4.25,3.4,1.5,2.9,11.4,postStone);
    stoneCourse(g,0,5.5,4.2,2.2,11.4,14,postJade);
    outline(g,[[-2.6,-9],[-2.6,-2.2],[2.6,-2.2],[2.6,-9]],'#385b51',.84,false);
    ellipse(g,'#334c45',0,-5.8,1.64,3.48);
    ellipse(g,'#cdbb82',0,-5.9,.85,2.53);
    rim(g,-15.3,3.95,1.4,metal,'#a69e6c');
    lotusCup(g,0,-16,.29);
    g.restore();
  }
}
