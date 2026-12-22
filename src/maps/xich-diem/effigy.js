import {clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,beveled,diamond,outline,wash,TAU} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {shine} from './fire-art.js';

const {sin,cos,PI}=Math;
const ink='#140f1f',rim='#f2b264',gleam='#fff1b0';
const basalt=['#8a7780','#594b5c','#3a3042','#271e31','#563341'];
const iron=['#625463','#403948','#292537','#191424','#432936'];
const gilt=['#fff1b0','#e79f51','#945133','#4a2430','#c27034'];
const worn=['#b38d74','#6f5350','#493743','#261d2a','#573238'];
const fang=['#a57149','#f4c47e','#fff0c1'];
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
function gradient(g,y,h,colors){
  const a=g.createLinearGradient(0,y,0,y+h);
  colors.forEach((color,i)=>a.addColorStop(i/(colors.length-1),color));
  return a;
}
function both(g,paint){
  g.save();paint();g.scale(-1,1);paint();g.restore();
}
function stroke(g,d,c,w=1){
  g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(d));
}
// Chisel the light edge and recess the underside. Each plane has an
// independent top light and picks up a warm bounce from the floor.
function relief(g,d,y,h,colors=basalt,width=1.6){
  const p=new Path2D(d);
  g.fillStyle=gradient(g,y,h,colors);g.fill(p);
  g.save();g.clip(p);
  g.translate(0,1.2);g.lineWidth=width+.65;
  g.strokeStyle=colors===gilt?'#fff4acaa':'#d1bdb968';g.stroke(p);
  g.translate(0,-3);g.strokeStyle='#100d1a9c';g.stroke(p);
  g.restore();
  g.lineWidth=width;g.strokeStyle=ink;g.stroke(p);
}
function vein(g,d,r=1){
  stroke(g,d,'#9c201c73',r*7);
  stroke(g,d,'#651728',r*3.75);
  stroke(g,d,'#fe4810',r*2.5);
  stroke(g,d,'#ffb732',r*1.2);
  stroke(g,d,'#fff2a2',r*.52);
}
function cabochon(g,x,y,r){
  diamond(g,x,y,r*1.15,r*1.63,ink);
  diamond(g,x,y,r,r*1.47,gradient(g,y-r,r*2,gilt));
  diamond(g,x,y,r*.76,r*1.22,'#58182a');
  diamond(g,x,y,r*.54,r*.98,'#ed421c');
  polygon(g,'#ffb73d',[[x,y-r],[x+r*.55,y],[x,y+r*.33],[x-r*.54,y]]);
  diamond(g,x,y-r*.3,r*.28,r*.49,gleam);
}
// Broken highlights and pitting are baked once on the carving. Clip to
// the current material so no flecks follow the transparent silhouette.
function patina(g,width,h,n){
  const rng=randomFrom(36229);
  g.save();g.globalCompositeOperation='source-atop';
  // Low relief broken planes beneath the fine tool marks.
  for(let i=0;i<n/9;i++){
    const x=(rng()-.5)*width,y=rng()*h,r=2+rng()*10;
    polygon(g,i%5?'#110d1a17':'#ffd8ae15',[[x,y],[x+r*.58,y-r*.36],
      [x+r,y-r*.24],[x+r*.65,y+r*.19],[x+r*.17,y+r*.27]]);
  }
  for(let i=0;i<n*1.6;i++){
    const x=Math.floor((rng()-.5)*width),y=Math.floor(rng()*h);
    const w=.6+rng()**3*2.6;
    g.fillStyle=i%3?'#12091562':'#ffd39c4d';
    g.fillRect(x,y,w,.52+rng());
    if(w>2.3){g.fillStyle='#09091560';g.fillRect(x+.5,y+1.1,w*.65,.7);}
  }
  // Rust underlight catches the outside facets nearest the two falls.
  for(const s of [-1,1])wash(g,s*width*.53,h*.68,width*.31,h*.51,'#ee62233d');
  wash(g,-width*.17,h*.085,width*.31,h*.28,'#faad6630');
  g.restore();
}
function sphere(g,x,y,r,colors=gilt){
  const grad=g.createRadialGradient(x-r*.24,y-r*.59,0,x,y,r);
  colors.forEach((color,i)=>grad.addColorStop(i/(colors.length-1),color));
  ellipse(g,ink,x,y+.65,r+1.1,r+1.15);ellipse(g,grad,x,y,r,r);
  arc(g,x,y,r-.6,r-.6,3.8,5.62,colors[0],.75);
}
function rosette(g,x,y,r){
  g.save();g.translate(x,y);g.scale(r/20,r/20);
  for(let i=0;i<8;i++){
    g.rotate(PI/4);
    const tip=i%2?21:26;
    diamond(g,0,-15,7,tip-14,ink);
    diamond(g,0,-15,5.5,tip-15,gradient(g,-tip,16,gilt));
    diamond(g,0,-15,2.4,tip-17,'#673033');
  }
  sphere(g,0,0,14);
  ellipse(g,'#4a1e2a',0,0,11,11);
  arc(g,0,0,9,9,0,TAU,rim,1.2);
  cabochon(g,0,0,5.1);
  g.restore();
}

// An octagonal stepped altar. All three courses share a foreshortened
// floor plane. The animals lean over the front lip of the highest one.
function altar(g,w,h){
  const course=(r,y,rise,cap)=>{
    const d=r*.22,cut=r*.1;
    const top=beveled(0,y-d,r,d,cut),foot=beveled(0,y-d+rise,r,d,cut);
    polygon(g,ink,foot);outline(g,foot,ink,1.8);
    for(let i=3;i<=5;i++){
      const side=[top[i],top[i+1],foot[i+1],foot[i]];
      polygon(g,i===3?'#302435':i===5?'#63505b':gradient(g,y,rise,iron),side);
      outline(g,side,ink,1);
    }
    polygon(g,gradient(g,y-2*d,2*d,worn),top);outline(g,top,ink,1.1);
    line(g,top.slice(3,7),cap?rim:'#bc917a',1);
    line(g,foot.slice(3,7),'#130e1e',2);
    const half=r-cut;
    for(let j=-4;j<4;j++){
      const l=j*half/4+.5,u=(j+1)*half/4-.5;
      line(g,[[l,y+1],[l,y+rise-1]],ink,.94);
      line(g,[[l+1,y+1.8],[u,y+1.8]],'#b58a7f88',.85);
      if(!cap)continue;
      const x=(l+u)/2,b=rise*.38;
      line(g,[[l+1,y+rise-3],[l+1,y+3],[u-1,y+3],[u-1,y+rise-3]],'#8d5840',1);
      diamond(g,x,y+rise*.51,b*.83,b*.77,ink);
      diamond(g,x,y+rise*.51,b*.67,b*.61,gradient(g,y+2,rise,gilt));
      diamond(g,x,y+rise*.51,b*.33,b*.33,ink);
    }
  };
  course(w,h-12,12,false);
  course(w*.95,h-22,10,false);
  course(w*.89,h-44,22,true);
  course(w*.92,h-53,9,false);
  both(g,()=>{
    for(const x of [w*.56,w*.83]){
      relief(g,`M${x-4} ${h-53}h9v31l5 5h-19l5-5Z`,h-53,35,gilt,1);
      diamond(g,x,h-34,3.8,7,ink);
      diamond(g,x,h-34,2.2,4.5,'#ff8424');
    }
  });
  rosette(g,0,h-32,19);
}

// Layered curls taper away from the face and frame the heavy brow.
function lock(g,x,y,a,k,colors){
  g.save();g.translate(x,y);g.rotate(a);g.scale(k,k);
  relief(g,'M-8 -12Q-22 6 -8 21Q5 39 -5 49Q19 36 14 17Q23 21 24 13Q12 15 9 -4L0 -13Z',-10,50,colors);
  stroke(g,'M-6 -5Q-12 4 1 21Q6 29 2 38M10 21Q10 27 8 30','#130e20',1.6);
  stroke(g,'M-10 -2Q-15 8 -8 15M-1 14Q5 20 6 24','#d7a38a98',1.35);
  stroke(g,'M12 27Q11 36 2 42','#a74e359c',1.4);
  g.restore();
}
function wrist(g){
  relief(g,'M73 132Q113 106 140 141L151 159L162 172L151 204L133 227L112 272L72 266Q31 187 73 132Z',123,143,iron,2.8);
  relief(g,'M77 147Q95 127 116 142L134 160L144 193L121 237L98 242L83 210Z',134,103,basalt);
  relief(g,'M122 105L130 139L149 133L150 150L162 155L155 164L164 195Q129 177 97 206L83 193L88 154L113 139Z',114,90,gilt,2.7);
  relief(g,'M121 125L126 145Q147 149 153 180Q127 171 99 193L93 180Q93 160 116 147Z',132,67,worn);
  rosette(g,121,164,16);
  for(let i=0;i<3;i++)sphere(g,144-i*20,186+i*i*2,3.6);
  relief(g,'M95 214L120 200L135 209L151 240L163 227L157 266L135 298L134 314L62 314L64 280L89 232Z',205,110,basalt,2.4);
  relief(g,'M99 216L117 207L124 228L117 254L103 271L90 264L90 238Z',213,69,iron);
  stroke(g,'M103 224L111 230L115 219M131 212L141 249L133 264M160 239L142 273','#ad8059',1.2);
  relief(g,'M92 221L88 248L96 250L107 221L99 228L98 218Z',214,32,basalt,.8);
  relief(g,'M128 213L141 243L131 257L126 235L129 241Z',219,34,worn,.87);
  stroke(g,'M87 238L71 260L81 241M157 242L148 270M110 231L109 236L106 239L96 245M126 224L128 247L135 258L141 252L148 255',ink,1);
  stroke(g,'M131 252L138 242L137 236M84 249L85 235M111 226L113 229','#c59061',.84);
  vein(g,'M154 242L143 254L138 253L130 263L127 275L116 284L111 305M130 263L121 257L122 252L114 244L113 239',1.22);
  vein(g,'M122 252L114 256L110 255L103 258M151 246L152 251L149 261M115 244L117 242L115 232',.43);
  wash(g,131,263,27,22,'#ff4c104d');
  relief(g,'M70 261Q102 251 141 282L131 306Q90 279 62 286Z',255,48,gilt,2.6);
  stroke(g,'M69 274Q100 270 136 293','#381a2a',7.2);
  for(let i=0;i<6;i++)diamond(g,76+10*i,273+1.8*i+.39*i*i,3.1,3.5,rim);
  cabochon(g,114,280,8);
}
function fist(g){
  relief(g,'M51 326L63 296L81 284L111 288L130 301L131 337L66 350L54 342Z',286,65,iron,2.6);
  for(let i=3;i>=0;i--){
    const x=63+i*16,y=298+2*(i-1)**2;
    g.save();g.translate(x,y);g.rotate((i-1)*-.085);
    relief(g,'M-10 5L-4 -4L5 -6L11 3L10 41L6 50L-4 51L-9 44Z',-5,54,basalt,2);
    relief(g,'M-5 34Q-1 29 7 33L6 43Q0 50 -5 45Z',31,16,worn,.9);
    stroke(g,'M-7 20L3 18L7 20M-5 22L3 21M-4 7L-1 14L-5 18','#211422',1.4);
    stroke(g,'M-5 23L1 22M-5 1L4 -1M-6 27L-2 25L2 25M-3 36L-1 34L3 34','#ce9c80',1);
    if(i!==3)vein(g,'M9 16L8 24L10 26L9 39',.57);
    g.restore();
  }
  relief(g,'M49 338L39 329L40 309Q48 286 76 291L74 306L55 320Z',288,47,basalt,2.2);
  relief(g,'M42 316Q43 308 55 311L54 323L46 327Z',310,16,worn,.97);
  stroke(g,'M46 314L51 312M49 300L57 296','#d5a483',1.03);
}

// The mouth, tongue and gold-inlaid tusks sit inside the muzzle. This
// order leaves a dark gap under the nose even when both eyes flare.
function snarl(g){
  relief(g,'M-44 150L-39 138H39L44 150L37 188L28 210Q0 219 -28 210L-37 188Z',138,74,basalt,2.5);
  relief(g,'M-33 169L-29 147L-17 138H17L29 147L33 169L25 195Q0 203 -25 195Z',136,65,['#642034','#15091a','#1f0d1b','#8e2926'],3.4);
  wash(g,0,184,27,18,'#ff5915b8');
  relief(g,'M-17 192Q-16 173 0 180Q16 173 17 192Q0 198 -17 192Z',174,22,['#ee6332','#861829','#370e1e']);
  both(g,()=>{
    for(let i=0;i<3;i++){
      const x=i*6;
      relief(g,`M${x} 148h6l-1 9l-4-1Z`,148,8,fang,1.1);
      relief(g,`M${x+1} 196l1 -8l4-2l1 9Z`,195,-9,fang,.9);
    }
    relief(g,'M15 194Q20 174 27 171L24 191Z',195,-20,fang,1.4);
    relief(g,'M15 151L18 145L28 146Q33 163 18 176Q21 160 15 151Z',149,22,fang,1.7);
    stroke(g,'M21 152Q25 159 22 167','#edcc86',1.45);
    relief(g,'M4 121L24 115Q48 121 42 156L35 166L31 149L13 148L0 152L-3 142Z',118,44,worn,1.7);
    stroke(g,'M28 127Q36 135 37 148M12 143Q28 137 32 143M11 140L25 135','#261622',1.6);
    stroke(g,'M30 129L34 140M20 139L28 139','#e5b08a',1.3);
  });
  relief(g,'M-24 127L-17 115Q0 108 17 115L24 127L16 133L6 135L0 142L-6 135L-16 133Z',112,30,iron,2);
  stroke(g,'M-13 118Q0 114 13 118M0 138V132','#b49781',1.6);
  both(g,()=>{
    relief(g,'M17 125Q11 119 6 132Q10 128 17 128Z',122,7,['#050413','#220f1a'],1.4);
    stroke(g,'M6 133L16 129L20 131','#aa6c4e',.9);
  });
}
function mane(g){
  for(const [x,y,a,k] of [
    [42,94,-2.32,1.27],[65,100,-1.63,1.17],[54,122,-1.5,1.2],
    [57,126,-1.11,1.29],[54,139,-.83,1.24],[48,150,-.45,1.12],
    [39,168,-.47,1.08],[34,179,-.15,1],[21,189,-.13,.96],
    [59,118,-1.26,.81],[47,125,-.66,.97],[47,142,-.41,.86],
    [38,165,.08,.87],[25,184,.21,.77]
  ])lock(g,x,y,a,k,y>168||x>55?iron:basalt);
  relief(g,'M51 105Q68 75 85 91Q91 118 56 128Z',85,42,worn,2.7);
  relief(g,'M59 110Q74 83 80 99L77 109L68 113L64 121Z',99,24,iron);
  arc(g,72,124,6.5,12,-1.14,4.6,ink,5);
  arc(g,72,124,6.5,12,-1.14,4.6,rim,2.4);
  cabochon(g,71,141,4);
}
function eyeRidge(g){
  relief(g,'M0 87L15 72L49 72L56 91L49 116L33 127L22 120L7 120L-1 106Z',74,56,basalt);
  relief(g,'M8 101L38 89L49 93L38 107L24 113L11 111Z',93,16,['#180f1a','#110a18','#4d2129'],1.7);
  const iris='M14 104Q29 102 39 95Q31 115 14 104Z';
  stroke(g,iris,'#bc321e',4.4);
  g.fillStyle='#ffa824';g.fill(new Path2D(iris));
  stroke(g,'M20 104Q29 105 34 99','#fff8ce',3.8);
  relief(g,'M4 99L-2 81L10 82L16 91Q33 74 58 79L69 72Q62 88 43 91L17 102Z',73,31,basalt,2.1);
  stroke(g,'M10 93L19 94L38 85L51 85M44 105L48 108L62 98M27 117L41 111L53 113','#271828',1.5);
  stroke(g,'M24 93L37 87L48 86M30 118L45 114M53 110L59 107','#b69a80',1.1);
  relief(g,'M40 115L58 108L71 109L58 119L69 120L49 134L40 132L48 124L32 121Z',107,26,iron,1);
  vein(g,'M34 110L46 101L51 97L56 90',.64);
}
function coronet(g){
  both(g,()=>{
    for(const [x,y,a,k] of [[40,61,2.66,1.1],[24,54,2.84,1.1],[9,58,2.98,1.31],[38,68,2.17,1.21],[23,62,2.47,1.2]])
      lock(g,x,y,a,k,basalt);
    relief(g,'M-4 64Q51 59 70 44Q87 38 91 21Q101 59 70 68Q44 77 0 86Z',33,55,gilt,2.5);
    relief(g,'M8 71Q69 63 88 41Q81 66 8 79Z',53,29,iron,.8);
    stroke(g,'M20 74Q43 71 60 64L65 57M68 60Q78 56 82 49',rim,1.6);
    for(let i=0;i<4;i++)diamond(g,24+i*9,75-2*i-.25*i*i,2.5,2.7,gleam);
    relief(g,'M6 72Q34 49 35 28L48 44Q62 55 40 67L49 57Q22 76 6 76Z',30,42,gilt,1.7);
    sphere(g,37,54,8.4);
    stroke(g,'M12 69Q22 35 38 47Q47 55 38 58Q32 60 32 54L36 51','#512031',2.3);
    stroke(g,'M16 67Q23 46 33 48',gleam,1.3);
    cabochon(g,65,59,5.1);
  });
  relief(g,'M0 3L10 27L8 36L22 27Q26 44 16 51L20 66L0 89L-20 66L-16 51Q-26 44 -22 27L-8 36L-10 27Z',5,82,gilt,2.4);
  diamond(g,0,46,9,28,'#5a2432');
  diamond(g,0,43,6,22,'#f7a54a');
  rosette(g,0,62,20);
}
function monarch(g){
  g.lineJoin='round';g.lineCap='round';
  altar(g,168,400);
  wash(g,0,317,160,37,'#0b0718dd');
  relief(g,'M-92 150L-28 124H28L92 150L135 209L97 310L60 337H-60L-97 310L-135 209Z',159,194,iron,3);
  both(g,()=>{
    relief(g,'M0 245L48 223L84 194L112 230L64 281L16 286L6 280Z',212,69,basalt,2);
    stroke(g,'M19 285L54 287L42 306L12 301M71 268L55 294L60 311','#21131f',3);
    relief(g,'M33 254L32 269L17 287L17 296L7 281L11 261Z',251,56,iron,.9);
    relief(g,'M53 270L64 265L76 272L62 283L42 302L33 295L45 289Z',256,44,worn,1.2);
    stroke(g,'M13 282L28 269L24 272M16 276L24 267M27 303L39 307L56 291L57 284',ink,1);
    stroke(g,'M31 296L43 289L50 286M10 270L13 272L25 267','#ba8a6c',1);
    vein(g,'M67 233L55 256L47 255L40 264L42 267L31 278L29 285L24 287L20 299L15 301L13 311L0 321',1.44);
    vein(g,'M24 287L35 290L42 284L45 285L55 268L57 259M31 278L24 277L18 272L13 272M13 311L18 316L17 325L21 331',.72);
    vein(g,'M55 269L66 266M40 263L36 261L33 264M24 278L22 285L18 287',.39);
    wash(g,26,284,32,46,'#ff571440');
    wrist(g);
    mane(g);
  });
  for(let i=-5;i<=5;i++){
    const a=i*.272,x=87*sin(a),y=164+81*cos(a);
    sphere(g,x,y,11+cos(a)*3.1,i%2?worn:gilt);
    arc(g,x,y,8.5,8.5,0,TAU,'#311626',1.1);
    diamond(g,x,y,4,7,'#4a2130');
    diamond(g,x,y-1,2,4,rim);
  }
  rosette(g,0,247,22);
  relief(g,'M-61 121L-58 63L-37 42H37L58 63L61 121L33 175H-33Z',48,131,iron,3);
  both(g,()=>{
    for(const [x,y,a,k] of [[47,139,-.62,.98],[41,148,-.44,.88],[34,169,-.24,1],[26,180,.05,.89],[14,187,.14,.96]])
      lock(g,x,y,a,k,basalt);
    eyeRidge(g);
  });
  lock(g,0,191,-.04,.91,iron);
  snarl(g);
  coronet(g);
  both(g,()=>fist(g));
  patina(g,336,398,13100);
}

// Paired stone suanni sit with the inner paw on an openwork brocade ball.
// The back haunch and the plinth are seen from above, even at the east gate.
function curl(g,x,y,r){
  sphere(g,x,y,r,basalt);
  g.save();g.translate(x,y);g.scale(r/10,r/10);
  stroke(g,'M-7 4Q-13 -5 -3 -9Q5 -11 8 -3C12 5 -1 10 -4 3C-7 -4 4 -6 3 1L0 3',ink,1.8);
  stroke(g,'M-6 3Q-10 -5 -2 -7Q4 -8 6 -3M-3 0Q0 -4 2 0','#c49770',1.3);
  g.restore();
}
function foot(g,x,y){
  g.save();g.translate(x,y);
  relief(g,'M-10 -5Q-2 -16 10 -13L17 -6L14 4H-15Z',-12,16,basalt);
  for(let i=0;i<3;i++){
    relief(g,'M-15 -3Q-12 -10 -6 -6L-4 0L-6 6H-16Z',-8,14,basalt);
    stroke(g,'M-14 4Q-15 1 -11 0','#c48954',1.1);
    g.translate(8,0);
  }
  g.restore();
}
function guardian(g){
  g.lineJoin='round';g.lineCap='round';
  altar(g,79,184);
  wash(g,0,119,78,20,'#0e0b14e5');
  relief(g,'M38 107Q75 102 61 79Q53 67 61 57Q72 47 67 31Q86 56 71 68Q92 107 47 121Z',51,78,iron,2.2);
  lock(g,64,68,-2.92,.71,basalt);
  stroke(g,'M57 109Q75 105 70 80M61 59Q58 51 65 43',rim,1);
  // Back leg and forepaw resting across the ball.
  relief(g,'M-31 57Q-34 83 -48 85L-44 98Q-12 95 -5 67L-9 49Z',53,43,iron,2.1);
  sphere(g,-49,114,18,iron);
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    g.save();g.translate(-49,114);g.rotate(a);
    relief(g,'M-4 11L-3 14L0 16L3 14L4 11L0 7Z',7,9,gilt,1.2);
    g.restore();
  }
  arc(g,-49,114,16.5,16.5,0,TAU,'#c58451',1);
  rosette(g,-49,114,6);
  foot(g,-46,92);
  relief(g,'M-17 44L9 40Q53 50 58 100Q62 123 37 125H-3L-21 90Z',46,77,iron,1.8);
  relief(g,'M45 81Q62 90 57 110Q54 124 40 121L18 110Q10 84 28 79Z',77,46,basalt);
  relief(g,'M45 85L39 90L32 90L26 101L33 102L29 110L46 112Q50 102 49 97Z',84,28,iron,1);
  stroke(g,'M38 86L31 85L22 94M29 99L24 102L27 105','#c99971',1.3);
  foot(g,24,122);
  relief(g,'M-12 68Q15 49 25 75L13 103L9 115L17 124H-22L-10 106Q-13 98 -17 90Z',60,62,basalt,1.9);
  stroke(g,'M12 78Q17 90 1 106L3 113M-6 95L-4 108L-8 112',ink,1.6);
  vein(g,'M19 75L13 83L13 88L10 90L11 94L1 99L-4 108M10 94L4 87L0 86',.81);
  relief(g,'M-13 106L12 109L11 118L-14 117Z',106,13,gilt);
  foot(g,-6,124);
  for(let i=0;i<9;i++){
    const f=i/8;
    sphere(g,-27+f*49,83-21*f*f,4.9);
  }
  rosette(g,-16,87,9);
  // Leonine mane, hammered crest, ear and cheek.
  for(const [x,y,a] of [[13,20,-2.31],[23,26,-1.98],[27,34,-1.46],[28,45,-1.05],[29,48,-.88],[28,56,-.64],[15,60,-.45]])
    lock(g,x,y,a,.59,iron);
  for(const [x,y,r] of [[-32,19,11],[-21,14,11],[-6,13,13],[12,15,11],[22,25,10],[31,37,12],[33,53,11],[22,61,12],[11,71,10]])
    curl(g,x,y,r);
  relief(g,'M-41 30L-31 16Q-9 6 13 25L27 17Q32 33 20 39L17 54L-1 71L-30 65L-48 53Z',16,59,basalt,2);
  relief(g,'M0 38L20 30L23 23L11 27Z',22,15,worn,1);
  curl(g,16,44,12);curl(g,9,55,11);curl(g,-1,64,10);
  relief(g,'M-33 50L-44 47L-54 40L-60 45L-54 53L-34 61L-45 65L-55 59Q-54 78 -39 77L-20 62L-17 44Z',41,37,iron,2.1);
  relief(g,'M-53 49Q-38 43 -28 59L-35 70L-48 70L-53 63L-42 64Z',47,19,['#060416','#43111f','#a23218'],1);
  relief(g,'M-20 40Q-41 35 -56 43L-54 52L-40 51L-29 58L-19 48Z',37,20,worn);
  relief(g,'M-40 53L-32 54L-38 65Z',51,13,fang,1);
  relief(g,'M-49 54L-44 52L-47 60ZM-40 71L-37 65L-34 70Z',52,13,fang,1);
  relief(g,'M-60 42Q-51 37 -44 41L-50 49L-57 50Z',40,10,iron,1.4);
  stroke(g,'M-55 44L-49 43M-46 73L-38 74','#db9569',1);
  relief(g,'M-39 33Q-32 26 -19 26L-27 36L-36 37Z',27,10,iron);
  stroke(g,'M-36 34Q-30 34 -25 29','#ff7b20',3.3);
  stroke(g,'M-34 34L-29 32',gleam,1.8);
  relief(g,'M-42 30Q-33 27 -25 21L-8 22L-20 29L-31 30L-39 35Z',23,10,gilt,1.5);
  relief(g,'M-36 22L-14 4L-9 13L11 5L1 20L-19 23Z',6,20,gilt,1.8);
  cabochon(g,-24,16,5);
  curl(g,-9,31,10);curl(g,-6,43,7);
  stroke(g,'M-12 47L-19 60L-27 64M-31 40L-26 40L-22 37',rim,1.08);
  patina(g,158,184,2767);
}

// A broken bronze sun floats just behind the crown. Its moving runes
// share one pivot with the carved rim and disappear behind the statue.
const sun=smallSprite(400,197,114,g=>{
  g.scale(1,.89);
  for(let i=0;i<12;i++){
    const a=(i-3.5)*PI/6,b=a+PI/6;
    if(sin(a+PI/12)>.51)continue;
    arc(g,0,3,154,154,a+.013,b-.013,ink,18);
    arc(g,0,3,154,154,a+.013,b-.013,'#733234',16);
    arc(g,0,0,154,154,a+.013,b-.013,ink,18);
    arc(g,0,0,154,154,a+.016,b-.016,gradient(g,-160,248,['#84443a','#372238','#5a2830']),14);
    for(const r of [148,154,161])arc(g,0,0,r,r,a+.016,b-.016,r===154?'#e16326':rim,r===154?1.5:1);
    arc(g,0,0,135,135,a+.034,b-.034,'#ff7020',1.4);
    for(let j=1;j<16;j++){
      if(i%2&&j>2&&j<14)continue;
      const u=a+PI*j/96;
      g.save();g.rotate(u);
      line(g,[[159,0],[j%4?155:151,0]],j%4?'#c76d3e':'#ffda7c',1.1);
      if(j%4===2)diamond(g,151,0,1.5,1.3,gleam);
      g.restore();
    }
    g.save();g.rotate(a+PI/12);g.translate(154,0);g.rotate(PI*.5);
    if(i%2===0){
      relief(g,'M0 -36L13 -1L0 23L-13 -1Z',-36,58,gilt,1.8);
      diamond(g,0,-1,10,19,ink);
      cabochon(g,0,0,7);
    }else{
      stroke(g,'M-26 -3H-17L-13 3H-5L0 -5L5 3H13L17 -3H26','#ff9b3f',1.3);
      diamond(g,0,1,2,3,gleam);
    }
    g.restore();
  }
},{density:2});
const body=smallSprite(350,406,8,g=>{
  g.translate(0,-400);monarch(g);
},{density:2.5});
// A cooled carving uses the exact silhouette of the active statue. Bake
// the patina once rather than filtering a large combat layer every frame.
const sleeping=smallSprite(350,406,8,g=>{
  body(g,0,0);
  g.globalCompositeOperation='source-atop';
  const patina=g.createLinearGradient(0,-375,0,0);
  patina.addColorStop(0,'#30294244');patina.addColorStop(.8,'#1b192c87');patina.addColorStop(1,'#24142840');
  g.fillStyle=patina;g.fillRect(-175,-406,350,414);
  g.translate(0,-400);
  both(g,()=>{
    const iris='M14 104Q29 102 39 95Q31 115 14 104Z';
    stroke(g,iris,'#180e1d',4);
    g.fillStyle='#281f32';g.fill(new Path2D(iris));
    stroke(g,'M19 106Q28 109 34 102','#9a6851',.84);
  });
},{density:2});
const beast=smallSprite(172,193,8,g=>{
  g.translate(0,-184);guardian(g);
},{density:3});
const shade=smallSprite(438,126,42,g=>{
  wash(g,0,-32,211,70,'#080716e6');
  wash(g,0,-13,181,42,'#0b0716ee');
  polygon(g,'#11091baf',beveled(0,-37,167,42,18));
},{density:1});

// The stone keeps its silhouette. Hot fragments peel out from the joints
// under the paws and travel behind the shoulders to the bronze sun.
function coronation(g,time,hall,alpha){
  const intensity=Math.min(1,hall.flash+hall.charge*.58);
  if(intensity<.01)return;
  g.save();g.globalCompositeOperation='lighter';
  for(const s of [-1,1]){
    g.save();g.scale(s,1);
    g.globalAlpha=alpha*intensity;
    shine(g,145,-82,90,132,.84);
    shine(g,134,-270,78,123,.67);
    for(let i=0;i<28*graphics.particles/100;i++){
      const phase=i*2.47+s*.67;
      const f=(time*(.43+.12*sin(phase))+i*.618+2+s*.12)%1;
      const u=142+38*sin(f*PI*1.28)+13*sin(phase+f*9)+17*cos(phase);
      const v=-35-321*f+16*sin(f*5+phase);
      g.globalAlpha=alpha*intensity*sin(f*PI);
      diamond(g,u,v,i%4?1.5:2.8,2+4*f,i%3?'#ff8837':'#ffe28c');
    }
    // Light climbs the real sun segments in order, meeting at the crest.
    g.translate(0,-272);g.scale(1,.89);
    for(let i=0;i<8;i++){
      const a=(1-i)*PI/12;
      const k=hall.age<2.36?sin(PI*clamp((hall.age-.27-i*.09)/.84,0,1)):hall.charge;
      g.globalAlpha=alpha*k;
      arc(g,0,0,154,154,a+.022,a+PI/12-.022,'#ffac44',3);
      shine(g,154*cos(a+.13),154*sin(a+.13),33,33,.8);
    }
    g.restore();
  }
  g.restore();
}

export function drawEffigy(g,p,t,reduced,ritual){
  const idol=p.kind==='idol',size=p.size/(idol?336:158);
  const time=reduced?0:t,beat=.76+.16*sin(2.48*time)+.08*sin(time*5.31);
  g.save();g.scale(size,size);
  if(graphics.shadows){
    g.save();if(!idol)g.scale(.5,.5);shade(g,0,0);g.restore();
  }
  if(idol){
    const rest=ritual?.hall?1-ritual.hall.power:ritual&&!ritual.open?1:0;
    const flare=ritual?.cleared?sin(PI*Math.min(1,ritual.after/980)):
      (ritual?.hall?.flash??0)+(ritual?.hall?.charge??0)*.5;
    const alpha=g.globalAlpha;
    shine(g,0,-283,204,184,(beat*.56+flare*.45)*(1-rest));
    sun(g,0,-272);
    if(!reduced&&graphics.light&&ritual?.hall)coronation(g,t,ritual.hall,alpha);
    g.save();g.translate(0,-272);g.scale(1,.89);
    g.globalAlpha*=1-rest;
    for(let i=0;i<15;i++){
      const a=(time*.16+i*TAU/15)%TAU;
      if(sin(a)>.26)continue;
      g.save();g.rotate(a);g.globalAlpha*=Math.min(1,(.26-sin(a))*7);
      diamond(g,141,0,2.1,4,gleam);
      arc(g,0,0,141,141,-.162,-.033,'#ed6023',1.3);
      g.restore();
    }
    g.restore();
    if(rest<1)body(g,0,0);
    if(rest){
      g.globalAlpha=alpha*rest;sleeping(g,0,0);
      g.globalAlpha=alpha;
    }
    if(rest===1){g.restore();return;}
    g.globalAlpha=alpha*(1-rest);
    const pulse=reduced?0:Math.max(0,cos(time*1.65))**6;
    for(const s of [-1,1]){
      shine(g,s*26,-296,35,18,beat+pulse*.32);
      if(flare)shine(g,s*26,-296,72,35,flare);
      shine(g,s*119,-141,52,63,beat*.45);
      shine(g,s*67,-2,74,26,beat*.37);
      // One pulse advances through the split breastplate, then reaches
      // the eyes. Neither the carving nor its highlights move with it.
      if(!reduced&&graphics.light){
        const f=((time*1.65+2.9)%TAU)/2.25;
        if(f<1)shine(g,s*(4+51*f),-82-66*f,22,31,.69*sin(f*PI));
      }
    }
    shine(g,0,-216,29,30,beat*.45);
    shine(g,0,-338,28,37,beat*.46);
    shine(g,0,-32,49,38,beat*.57);
    if(ritual?.cleared){
      const f=Math.min(1,ritual.after/1100);
      shine(g,0,-296+264*f,64,64,flare);
    }
    if(!reduced)for(let i=0;i<22*graphics.particles/100;i++){
      const f=(t*(.16+.06*sin(i*51))+i*.618)%1;
      const x=(i%2?-1:1)*(132+26*sin(i*8)+26*f+11*sin(f*7+i));
      g.save();g.globalAlpha*=sin(PI*f);
      diamond(g,x,-113-f*229,1.3,2.7,i%3?rim:gleam);
      g.restore();
    }
  }else{
    beast(g,0,0);
    shine(g,-31,-151,17,11,beat*.86);
    shine(g,-16,-97,18,19,beat*.43);
    shine(g,0,-32,25,18,beat*.43);
  }
  g.restore();
}
