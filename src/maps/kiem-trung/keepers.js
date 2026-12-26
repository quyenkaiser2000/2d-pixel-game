import {sentinelFoot} from './layout.js';
import {ellipse,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {carve,ink,line,tint} from '../dong-bang-mach/halls-stone.js';
import {diamond,wash} from '../tong-mon/inlay-art.js';
import {etch,jewel,mirrored,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {carving,headFrame} from '../thien-loi/qilin-art.js';

const jade='#88ffe2',gold='#e0b577',edge='#c1d0dc';
const plinth=['#41445c','#64667d','#292a41','#707385','#bcc4ce'];
const basal=['#252942','#363951','#1a1b30','#494d67','#8995ad'];
const brass=['#885e42','#b88952','#593c38','#d1a46a','#fff1c1'];
const ash=['#abb8c8','#7b849f','#4a536d','#242942'];
const deep=['#727f95','#4e566e','#353c59','#171c34'];
const gilt=['#ffe3a6','#cb9555','#92603a','#462f2a'];

function stroke(g,path,color,width=1){
  g.strokeStyle=color;g.lineWidth=width;g.stroke(new Path2D(path));
}

// Carved edges catch light at the top and recede along the lower lip.
function relief(g,path,y,h,palette=ash){
  const p=new Path2D(path);
  g.fillStyle=tint(g,0,y,0,y+h,...palette);g.fill(p);
  g.save();g.clip(p);
  g.translate(0,1.2);g.strokeStyle=palette===gilt?'#ffe9bb':'#d7edff98';
  g.lineWidth=2;g.stroke(p);g.restore();
  g.strokeStyle=ink;g.lineWidth=1.25;g.stroke(p);
}

function distress(g,seed,w,h,front){
  const rand=randomFrom(seed);
  g.save();g.globalCompositeOperation='source-atop';
  for(let i=0;i<Math.ceil(w*h/16);i++){
    const x=rand()*w-w/2,y=front-rand()*(h+front);
    g.fillStyle=i%3?'#11122455':'#fcfacf5c';
    g.fillRect(x,y,.35+rand()**2*2,.38+rand()*.62);
  }
  g.restore();
}

// First course is the actual collision octagon. Deeper capstones carry
// the near and far feet on the same projected plane.
function beastPedestal(g){
  const [w,h,cut,top]=[55,18,18,46];
  const slab=(inset,low,high,stone)=>stoneCourse(g,0,w-inset,2*h-inset,cut-inset*.4,low,high,stone);
  const foot=8;
  slab(0,0,foot,basal);slab(2,foot,foot+3,plinth);
  slab(5,foot+3,top-7,basal);
  const y=h-2.5-(foot+3+top-7)*.5;
  mirrored(g,()=>{
    etch(g,[[6,y+1],[14,y-4],[27,y-4],[30,y-1],[26,y+3],[18,y+3],[16,y+1],[20,y-1]]);
    line(g,[[9,y+6],[29,y+6],[32,y+3]],'#838290');
    for(let i=0;i<3;i++)diamond(g,35+i*5,y-1.5-i*2.5,1.7,4,i===1?gold:'#747990');
  });
  slab(3,top-7,top-5,brass);slab(1,top-5,top,plinth);
  jewel(g,0,y,5,9,jade);
  stroke(g,'M-50 -5L-43 -7L-39 -3L-42 -1L-38 1V5M25 -32L21 -29L25 -25',ink,1);
  ellipse(g,'#10142899',0,-top,w*.83,h*.62);
  distress(g,735,2*w,top+h,h);
}
const tallBase=carve(114,66,20,beastPedestal,3);

// Reproject the original carving around its hoof plane rather than its
// bounding box so both hooves and the pearl still touch the capstone.
function beastFrame(g,body){
  g.translate(0,-46);g.scale(1.043,1.043);
  if(body)carving(g,0,36);
  g.translate(-80,-140);
}
const beast=carve(172,202,0,g=>{
  beastFrame(g,true);
  g.save();g.globalCompositeOperation='source-atop';
  g.fillStyle='#33877826';g.fillRect(-4,-14,168,190);g.restore();
  // Enamel barding and the downturned blade of the grave wardens.
  relief(g,'M52 80Q62 81 72 88Q63 99 63 109L51 117L40 108Q52 98 52 80Z',80,37,
    ['#528081','#265258','#173845','#152134']);
  stroke(g,'M53 85Q52 97 43 108L51 114L60 108Q61 97 68 89',gold,1.35);
  stroke(g,'M49 98Q55 101 63 98M57 89L53 108',ink,3);
  stroke(g,'M49 98Q55 101 63 98M57 89L53 108',gold,1.3);
  stroke(g,'M55 100L53 108',jade,1.7);
  jewel(g,57,89,3,4,jade);
  stroke(g,'M63 106Q70 115 77 111M40 108L37 104',ink,2.8);
  stroke(g,'M63 106Q70 115 77 111M40 108L37 104',gold,1.35);
  jewel(g,96,105,6,9,jade);
  stroke(g,'M109 125L114 121L119 125L114 132ZM114 122V132',jade,1.35);
  headFrame(g);jewel(g,109,51,4.7,8,jade);
  stroke(g,'M96 66Q100 71 106 69M121 63L123 61',jade,2);
},3);

// A frontal guardian stands with its feet straddling the blade socket.
// Heights measured from the paving: boots 37, knees 82, belt 133,
// shoulders 182, eyes 211. The crown and trailing robe are stone too.
const shadow=['#555971','#383e55','#232941','#151e34'];
const stone=['#b4c1cd','#818ea0','#48546a','#31384d'];
const skin=['#c4c9cc','#a2aeba','#6a778c','#414c62'];
const ridge='#e1e2db',patina='#ab844e';

function footing(g){
  const [w,h,cut]=sentinelFoot;
  stoneCourse(g,0,w,2*h,cut,0,6,basal);
  stoneCourse(g,0,w-2,38,17,6,10,plinth);
  stoneCourse(g,0,46,34,15,10,28,basal);
  mirrored(g,()=>{
    etch(g,[[3,0],[12,-5],[23,-5],[27,-2],[23,1],[18,1],[16,-1],[20,-2]]);
    stroke(g,'M5 5H27L40 -2M31 -6V3M37 -9V0','#717687');
  });
  jewel(g,0,-1,5,7,jade);
  stoneCourse(g,0,48,37,17,28,31,brass);
  stoneCourse(g,0,51,39,18,31,37,plinth);
  stoneCourse(g,0,46,34,16,37,39,basal);
  stroke(g,'M-49 6L-36 12H-28L-24 9L-19 11L-12 9M29 -21L24 -19L19 -20L16 -16M38 8L34 13L37 14L36 17',ink);
  ellipse(g,'#121a30be',0,-38,38,10);
  distress(g,441,102,56,19);
}

// The robe flares behind the greaves, with a deep return and a chipped
// hem. A narrow wedge of daylight separates the legs below the tassets.
function mantle(g){
  relief(g,'M-33 -182Q-44 -148 -41 -110Q-41 -67 -59 -48L-41 -50L-38 -47L-21 -50L0 -74L23 -49L41 -47L39 -51L58 -48Q44 -64 42 -114Q40 -170 31 -181Z',-182,141,shadow);
  mirrored(g,()=>{
    relief(g,'M34 -162L42 -145Q42 -89 54 -58L58 -49Q45 -60 37 -84L28 -140Z',-155,109,deep);
    stroke(g,'M41 -112Q44 -69 54 -52L40 -55L33 -52',patina,1.5);
    stroke(g,'M34 -122Q35 -78 42 -62M37 -72L38 -60M45 -79L49 -62','#84869b',1);
    // Leg and boot. Toes extend towards the viewer across the top slab.
    relief(g,'M10 -107L31 -98L32 -80L27 -52L33 -43L33 -35L26 -32L13 -34L12 -42L17 -53L11 -78Z',-104,73,shadow);
    relief(g,'M15 -79L24 -86L32 -79L28 -58L24 -52L17 -55Z',-84,36,stone);
    stroke(g,'M16 -79L23 -73L31 -78M18 -57L24 -54L28 -58',patina,1.6);
    stroke(g,'M23 -73L24 -57M18 -70L20 -62M28 -70L26 -62',edge);
    relief(g,'M12 -92L24 -98L33 -91L32 -82L24 -75L14 -80Z',-97,25);
    stroke(g,'M16 -87L24 -82L30 -88M17 -51L27 -49L31 -52',edge,1.4);
    relief(g,'M16 -46L24 -48L31 -45L36 -40L34 -35L25 -33L14 -35L13 -40Z',-48,17,deep);
    stroke(g,'M15 -39L25 -37L34 -40M17 -44L23 -42L30 -45',gold,1.1);
    stroke(g,'M15 -36L25 -34L33 -36',edge,1);
  });
}

function cuirass(g){
  relief(g,'M-15 -189L-38 -176L-26 -136L-31 -92L0 -82L31 -92L26 -136L38 -176L15 -189Z',-187,111,deep);
  mirrored(g,()=>{
    relief(g,'M1 -139L26 -139L39 -96L28 -86L8 -90Z',-140,53,shadow);
    for(let i=3;i>=0;i--){
      g.save();g.translate(2.4*i,-134+10*i);
      relief(g,'M5 -2L26 -5L29 5L13 11L6 10Z',-5,19);
      stroke(g,'M7 7L13 8L27 3M13 1L14 4M19 -1L20 2M24 -2L25 1',i===3?gold:edge,1);
      g.restore();
    }
    relief(g,'M9 -135L16 -132L32 -77L23 -80L20 -76L12 -88Z',-132,60,deep);
    stroke(g,'M14 -126Q18 -101 28 -80L21 -84',gold,1.25);
    relief(g,'M4 -180L26 -186L35 -172L21 -151L2 -149Z',-183,35,stone);
    stroke(g,'M6 -164L28 -179M7 -158L30 -173M9 -153L24 -161',ink,2.6);
    stroke(g,'M6 -165L28 -180M7 -159L30 -174M8 -154L24 -162',edge,1);
  });
  relief(g,'M-15 -138L-6 -131H6L15 -138L13 -86L0 -65L-13 -86Z',-135,70,shadow);
  stroke(g,'M-13 -130L-10 -89L0 -76L10 -89L13 -130',patina,1.4);
  relief(g,'M-29 -141L0 -136L29 -141L29 -130L0 -124L-29 -130Z',-141,17,gilt);
  stroke(g,'M-27 -134L0 -130L27 -134',ink,3);
  // Raised collar disappears under the jaw and the two stone locks.
  relief(g,'M-26 -187L-18 -195H18L26 -187L14 -171L0 -166L-14 -171Z',-195,30,shadow);
  stroke(g,'M-25 -187L-14 -175L0 -171L14 -175L25 -187',gold,1.5);
}

// Lion-mask pauldrons. Each lip overlaps the next stone plate.
function shoulders(g){
  mirrored(g,side=>{
    for(let i=2;i>=0;i--){
      g.save();g.translate(-i*1.6,i*8);
      relief(g,'M23 -175L42 -177L52 -164L53 -156L41 -160L28 -155L20 -163Z',-175,22,deep);
      stroke(g,'M25 -161L41 -164L52 -160',i===2?gold:edge,1.4);
      g.restore();
    }
    relief(g,'M19 -179L31 -190Q43 -192 50 -182L58 -185L55 -172L49 -167L36 -160L19 -168Z',-190,31,side<0?skin:stone);
    relief(g,'M23 -181Q32 -188 37 -181Q43 -186 52 -180L48 -175L36 -167L25 -173Z',-183,20,deep);
    stroke(g,'M22 -182L31 -181L36 -177L43 -181L52 -181M31 -168L36 -164L42 -169',gold,1.6);
    stroke(g,'M27 -178L33 -175M39 -175L45 -178',ink,2.8);
    stroke(g,'M28 -178L32 -176M40 -176L44 -178',ridge,1);
    relief(g,'M31 -171L36 -175L41 -171L39 -166H33Z',-175,10);
    stroke(g,'M20 -178L22 -168L30 -161M45 -164L54 -173',edge,1.2);
    jewel(g,36,-186,2,3,gold);
  });
}

function visage(g,variant){
  // Locks behind the neck leave the stone brow, nose and jaw in relief.
  mirrored(g,()=>{
    relief(g,'M11 -221L19 -216L20 -194L25 -182L17 -186L19 -176L10 -184L6 -206Z',-222,48,shadow);
    stroke(g,'M16 -210L16 -194L20 -187M14 -196L16 -186','#73829a',1);
  });
  relief(g,'M-14 -220L-12 -204L-10 -197L-5 -192H5L10 -197L13 -207L14 -220L0 -225Z',-224,35,skin);
  g.fillStyle='#2930485e';
  g.fill(new Path2D('M0 -220L14 -220L11 -200L4 -194L1 -198L3 -203Z'));
  mirrored(g,()=>{
    relief(g,'M12 -209Q18 -214 15 -204L12 -201Z',-211,11);
    stroke(g,'M3 -211L9 -213L12 -215M3 -210L9 -210L11 -212',ink,2);
    stroke(g,'M2.8 -210L8.6 -211',jade,1.4);
    stroke(g,'M4 -206L10 -207L8 -202M3 -203L6 -201',edge,1);
  });
  relief(g,'M-1 -211L-3 -204L0 -203L3 -204L1 -211',-211,10,skin);
  stroke(g,'M0 -210L-1 -205L1 -205',ridge);
  relief(g,'M-11 -204L-6 -199Q0 -197 6 -199L11 -204L10 -192Q8 -183 0 -175L-2 -181L-6 -179Q-4 -185 -9 -191Z',-202,29,deep);
  mirrored(g,()=>{
    stroke(g,'M1 -202Q9 -202 11 -193M3 -193L2 -184M7 -195L6 -189',edge,.95);
    stroke(g,'M1 -201Q7 -201 11 -195',ink,1.3);
  });
  stroke(g,'M-3 -198H3',ink,1.5);
  stroke(g,'M-2 -196H2M0 -191L-1 -182',ridge,.8);
  // A swept crest on a low domed crown, with the top plane visible.
  relief(g,'M-14 -211L-16 -219Q-13 -232 0 -232Q13 -232 16 -219L14 -211L0 -216Z',-232,23,deep);
  mirrored(g,()=>{
    relief(g,'M3 -220L15 -226L24 -233L21 -222L16 -218L24 -220L17 -214L8 -213Z',-231,22,stone);
    stroke(g,'M6 -218L14 -221L22 -230M7 -216L15 -218',gold,1.25);
    stroke(g,'M2 -220Q4 -230 12 -226',edge,1.1);
    relief(g,'M0 -217L9 -219L16 -216L13 -211L9 -215L0 -213Z',-220,10,gilt);
  });
  const finial=[
    'M0 -252L5 -240L4 -234L9 -238L8 -229L0 -219L-8 -229L-9 -238L-4 -234L-5 -240Z',
    'M0 -247L5 -238L10 -243L7 -227L0 -219L-7 -227L-10 -243L-5 -238Z',
    'M0 -251L7 -236L5 -228L0 -219L-5 -228L-7 -236Z',
    'M0 -246L6 -235L11 -237L8 -227L0 -219L-8 -227L-11 -237L-6 -235Z'
  ];
  relief(g,finial[variant],-249,29,gilt);
  stroke(g,'M0 -243V-229M-5 -231L0 -226L5 -231','#473638',1.6);
  jewel(g,0,-222,4.4,7.2,jade);
}

function oathSword(g){
  // The blade lands in a notch on the front of the cap, ahead of the boots.
  ellipse(g,'#0a1329',0,-27,9,2.6);
  relief(g,'M-9 -122H9L6 -45L0 -26L-6 -45Z',-122,100,deep);
  relief(g,'M-9 -121L0 -115V-28L-6 -45Z',-121,95,skin);
  stroke(g,'M-8 -114L-5 -46L0 -28',ridge,1.35);
  stroke(g,'M0 -118V-39',ink,2.4);
  stroke(g,'M0 -104V-48',jade,.95);
  stroke(g,'M-8 -108L0 -98L8 -108M-7 -103L0 -94L7 -103',patina,1.3);
  // Crossguard, grip and pommel share the vertical centre of the face.
  relief(g,'M0 -132L13 -123L24 -124L29 -117L17 -119L8 -115L0 -106L-8 -115L-17 -119L-29 -117L-24 -124L-13 -123Z',-131,26,gilt);
  stroke(g,'M-24 -121L-14 -120L0 -125L14 -120L24 -121',ridge);
  jewel(g,0,-119,6,9,jade);
  stroke(g,'M0 -161V-128',ink,10);
  for(let i=0;i<7;i++){
    const y=-131-4*i;
    line(g,[[-4,y],[4,y-3]],i%2?gold:patina,2.1);
  }
  jewel(g,0,-161,5,7,gold);
}

function clasp(g){
  // One forearm passes over the other. The two hands close around
  // different sections of the hilt, leaving the pommel exposed.
  for(const s of [1,-1]){
    g.save();g.scale(s,1);
    const y=s===1?-142:-153;
    relief(g,'M27 -156L42 -160L48 -140L43 -130L31 -131L23 -143Z',-160,32,deep);
    stroke(g,'M29 -154L43 -155M29 -149L44 -150M29 -144L45 -145',edge,1);
    relief(g,`M39 -145Q48 -145 43 -130L37 -127L11 ${y+8}L6 ${y-6}Z`,y-7,30,stone);
    relief(g,`M10 ${y-8}L22 ${y-4}L19 ${y+10}L8 ${y+7}Z`,y-8,19,deep);
    stroke(g,`M12 ${y-6}L10 ${y+6}M21 ${y-4}L18 ${y+9}M38 -143L42 -137L39 -132`,gold,1.6);
    stroke(g,`M24 ${y+1}L36 -138M24 ${y+5}L35 -134`,ink);
    g.translate(0,y);
    relief(g,'M11 -6L3 -7L-4 -6L-8 -3L-7 3L-4 5L3 6L9 4Z',-7,14,skin);
    stroke(g,'M-6 -2L4 -3L7 -1M-4 -1V3M-1 -2V4M2 -2V4M5 0V3',ink,.98);
    stroke(g,'M-4 -5L3 -6L7 -4',ridge,1);
    g.restore();
  }
}

function warrior(g,variant){
  footing(g);
  mantle(g);
  cuirass(g);
  shoulders(g);
  visage(g,variant);
  oathSword(g);
  clasp(g);
  // Broken highlights, wear at the shoulders and lichen at the feet.
  const side=variant%2?1:-1;
  g.save();g.scale(side,1);g.translate(variant>1?4:0,0);
  stroke(g,'M-48 -181L-43 -176L-45 -171L-41 -165M-44 -173L-48 -170M31 -102L27 -93L30 -89L26 -85',ink,.92);
  stroke(g,'M-44 -176L-46 -171M28 -92L31 -89',edge,.76);
  g.restore();
  distress(g,142+variant,111,232,-30);
  const rand=randomFrom(75135+variant);
  for(const x of [-36,31]){
    for(let i=0;i<19;i++){
      g.fillStyle=i<11?'#283f44':'#617267';
      g.fillRect(x+(rand()-rand())*10,-30-rand()*4,1+rand()*3,1+rand());
    }
  }
}
const guards=Array.from({length:4},(_,i)=>carve(136,264,24,g=>warrior(g,i),3));
const beastLight=carve(172,202,0,g=>{
  beastFrame(g,false);
  wash(g,114,128,25,22,'#37ecc375');
  wash(g,96,105,15,18,'#50d4bc55');
  headFrame(g);
  wash(g,100,68,16,9,'#55ffd580');
  wash(g,122,63,9,8,'#55ffd556');
});
const guardLight=carve(80,248,0,g=>{
  wash(g,0,-211,21,7,'#4dfff36b');
  wash(g,0,-222,12,16,'#5affe14a');
  wash(g,0,-119,19,22,'#6dfcdc64');
});

export function drawKeeper(g,p,t,reduced){
  const large=p.kind==='guardian';
  if(large){
    g.save();if(p.flip)g.scale(-1,1);
    tallBase(g,0,0);g.restore();
  }
  (large?beast:guards[p.variant??0])(g,0,0);
  if(!graphics.light)return;
  g.save();
  g.globalAlpha*=reduced ? .82 : .79+.2*Math.sin(t*1.65+p.y*.015);
  g.globalCompositeOperation='lighter';
  (large?beastLight:guardLight)(g,0,0);
  g.restore();
}
