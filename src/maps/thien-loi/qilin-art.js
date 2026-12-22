import {ellipse,randomFrom} from '../../engine/pixels.js';
import {arc,diamond,TAU,wash} from '../tong-mon/inlay-art.js';
import {jewel,stoneCourse,etch,mirrored} from '../tong-mon/seal-stone-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {guardianBase} from './layout.js';

// The drawing faces the passage at right. The top of the octagonal slab
// is at y=140, its front rim at 157. The hooves sit at different depths.
const ink='#10152d',deep='#202841',light='#d3edff',edge='#a3c1df',gold='#edbe72';
const slate=['#abc4e0','#738bab','#485b80','#263456','#161e3b'];
const silver=['#e0edfb','#a4bed4','#6e86ab','#475d84','#29334f'];
const dark=['#7387a9','#44547a','#293254','#191d38','#111632'];
const bronze=['#fff2bc','#e8bb76','#af784c','#744139','#381f30'];
const base=['#35476b','#556b90','#202940','#63799c','#c0d9eb'];
const lapis=['#202846','#374466','#14182d','#3c527b','#8999ba'];
const metal=['#976445','#cea369','#704139','#d3aa70','#fff0b5'];

function fade(g,x,y,u,v,colors){
  const grad=g.createLinearGradient(x,y,u,v);
  colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
  return grad;
}
function cut(g,path,color,width=1){
  g.strokeStyle=color;g.lineWidth=width;g.stroke(new Path2D(path));
}
function plane(g,path,color){
  g.fillStyle=color;g.fill(new Path2D(path));
}
// A bright bevel on the upper lip and a shadow on the return. All of
// these paths are cut once into a cached sprite, never on the game tick.
function chisel(g,d,y,h,palette=slate,w=1.45){
  const p=new Path2D(d);
  g.fillStyle=fade(g,0,y,0,y+h,palette);g.fill(p);
  g.save();g.clip(p);
  g.translate(0,1.3);g.strokeStyle=palette===bronze?'#fff1acb5':'#dbf3ff8c';g.lineWidth=w+1;g.stroke(p);
  g.translate(0,-3);g.strokeStyle='#0c0d247d';g.stroke(p);g.restore();
  g.strokeStyle=ink;g.lineWidth=w;g.stroke(p);
}
function gild(g,path,w=2.4){
  cut(g,path,ink,w+1.8);cut(g,path,'#90563b',w+.45);
  cut(g,path,gold,w*.69);
  g.save();g.translate(0,-w*.24);cut(g,path,'#fff0b3',w*.27);g.restore();
}

function pedestal(g){
  const {width,depth,cut:bevel}=guardianBase;
  stoneCourse(g,0,width,depth,bevel,0,5,lapis);
  stoneCourse(g,0,54,35,18,5,9,base);
  stoneCourse(g,0,52,33,17,9,11,metal);
  stoneCourse(g,0,49,31,16,11,26,lapis);
  mirrored(g,()=>{
    etch(g,[[6,-3],[12,-6],[26,-6],[29,-3],[26,0],[20,0],[18,-2],[20,-3],[23,-3]]);
    cut(g,'M9 1H29L31 -1M32 -9V3','#8495b6',.9);
    for(let i=0;i<3;i++)diamond(g,36+i*5,-4-i*2.5,1.7,3.2,i%2?'#eac17f':'#7089a8');
  });
  stoneCourse(g,0,51,33,17,26,29,metal);
  stoneCourse(g,0,54,35,18,29,34,base);
  stoneCourse(g,0,53,34,18,34,36,base);
  jewel(g,0,-3,5.2,6.7,'#7ec8eb');
  wash(g,0,-35,53,18,'#070e28fc');
  ellipse(g,'#0b102b85',-3,-35,43,12);
}

// Follow the changing angle of the muscle. The upper row laps over
// the bases of the scales below it, like overlapping cloud carving.
function scales(g,contour,x,y,rows,cols,size,tilt){
  g.save();g.clip(new Path2D(contour));g.translate(x,y);g.rotate(tilt);
  g.scale(size,size);
  for(let j=rows-1;j>=0;j--)for(let i=0;i<cols;i++){
    const u=i*8+(j%2?4:0),v=j*5;
    g.save();g.translate(u,v);
    const shape='M-4 -2 Q0 -4 4 -2 Q5 2 0 5 Q-5 2 -4 -2Z';
    plane(g,shape,fade(g,-1,-1,1,5,['#203252','#566b8a','#879eb8']));
    cut(g,shape,'#15213d',1.05);
    cut(g,'M-3.3 .4 Q-2.5 2.6 0 3.9 L2 2.4',(i+j)%4?'#b0ceda':'#f0cb87',.8);
    g.restore();
  }
  g.restore();
}
// Swept flame locks. A ridge splits the lit crest from the concave channel.
function lock(g,x,y,angle,length,breadth,palette=slate){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(length/33,breadth/15);
  chisel(g,'M0 0C-6 -9 -15 -3 -21 -5Q-28 -6 -33 -13C-33 -3 -26 3 -19 4Q-22 6 -27 5C-19 12 -6 11 0 0Z',-9,19,palette,1.35);
  plane(g,'M-32 -11Q-29 -1 -18 0C-12 1 -8 -5 -2 0C-14 -2 -21 12 -32 -11Z','#d3ebff66');
  cut(g,'M-30 -8C-21 5 -11 -5 -4 0',palette===silver?light:edge,1.1);
  cut(g,'M-22 5Q-13 8 -7 2','#10182da3',1);
  g.restore();
}
function tail(g){
  chisel(g,'M45 123Q28 139 17 123C3 105 29 94 22 77C45 85 13 109 26 117Q33 121 39 109Z',82,52,dark,2);
  gild(g,'M38 125C13 140 13 110 21 100',1.7);
  chisel(g,'M22 111C19 96 -2 96 14 67Q18 60 13 53Q27 58 24 78Q31 72 31 63C42 82 21 91 22 111Z',56,55,slate);
  lock(g,24,99,1.23,29,11);
  lock(g,22,95,1.73,31,12,silver);
  cut(g,'M13 54C28 75 5 79 19 91',gold,1.5);
}
function hoof(g,x,y,k){
  g.save();g.translate(x,y);g.scale(k,k);
  ellipse(g,'#080c22cd',0,0,10,3.2);
  chisel(g,'M-7 -11Q-2 -14 4 -10L10 -2Q6 2 -6 0L-9 -3Z',-12,13,dark);
  plane(g,'M-5 -9L0 -10L4 -3L-5 -2Z','#788dad');
  plane(g,'M2 -10L4 -9L9 -3L6 -3Z','#9caecd');
  cut(g,'M0 -9L5 -2V0',ink,1.5);
  gild(g,'M-8 -10Q-4 -8 4 -11',1.9);
  g.restore();
}
function pearl(g){
  ellipse(g,'#0c102abe',114,140,13,3);
  const gem=g.createRadialGradient(109,121,1,114,128,12);
  ['#eeffff','#83e1ff','#375793','#1c204c','#79a4d3'].forEach((c,i)=>gem.addColorStop(i/4,c));
  ellipse(g,ink,114,128,13,13);ellipse(g,gem,114,128,11.7,11.7);
  arc(g,114,128,12,12,0,TAU,gold,1.1);
  cut(g,'M103 123Q108 132 124 128','#95c7e3',1);
  gild(g,'M100 131Q107 149 127 134',2);
  jewel(g,114,138,3.2,4,'#94edff');
}
function torso(g){
  // Far haunch and raised foreleg beyond the chest.
  chisel(g,'M51 92Q80 83 95 101L99 124L81 133H52Z',91,42,dark);
  hoof(g,81,134,.78);
  pearl(g);
  chisel(g,'M81 86L99 83Q104 88 118 91L120 99L115 111L105 112L108 102Q95 105 82 110Z',87,27,slate);
  plane(g,'M102 96L116 96L112 107L107 108L109 101Z','#283653');
  cut(g,'M103 94L117 95L113 109',edge,1.6);
  cut(g,'M119 96L116 103L115 107',light,1.35);
  hoof(g,113,119,1);
  const body='M37 117C31 86 46 85 59 78L72 58L101 68C115 104 94 114 79 125Q60 134 37 117Z';
  chisel(g,body,72,60,slate,2);
  scales(g,body,32,83,9,10,1,-.19);
  const thigh='M65 142Q34 148 33 124C31 102 50 94 66 106C78 117 64 126 55 132Q68 127 69 135Z';
  chisel(g,thigh,101,43,slate,1.9);
  scales(g,'M34 127Q31 104 51 101Q67 101 70 116Q51 110 34 127Z',34,99,6,7,.95,.2);
  plane(g,'M43 136Q34 127 53 116Q68 108 66 121Q60 112 49 124Q42 132 51 137Z','#9db4ce');
  cut(g,'M41 134C38 119 65 108 66 120Q67 126 57 126Q55 123 60 121',deep,2);
  cut(g,'M41 131Q40 122 54 115',light,1.35);
  lock(g,50,136,-.43,23,9);
  hoof(g,65,145,1);
  // Near shoulder, bent knee, pastern and split hoof.
  chisel(g,'M73 85Q95 83 94 103L88 117L89 124L83 137L77 139L74 133L76 122Q67 106 73 85Z',87,54,silver,2);
  plane(g,'M91 98L80 117L83 123L78 136L84 137L88 123L87 117Z','#283450');
  cut(g,'M74 104L78 118L77 126M82 125L78 135',light,1.45);
  lock(g,84,115,-.09,18,8,silver);
  lock(g,82,125,.38,14,7);
  hoof(g,83,149,1.09);
}

function mane(g){
  chisel(g,'M84 35C71 39 61 30 48 28Q56 39 44 42Q25 49 33 72Q47 68 35 95Q46 91 61 103L98 83Z',28,74,dark,2);
  for(const [x,y,a,l,w] of [[74,56,.49,43,20],[65,62,.05,40,19],
    [65,66,-.64,40,20],[62,80,-.78,39,21],[69,80,-1.27,30,17],
    [65,65,-.31,28,18],[72,52,.18,34,15],[83,45,.11,40,16]]){
    lock(g,x,y,a,l,w);
  }
  chisel(g,'M60 76C36 71 47 48 60 56Q71 63 57 67Q65 62 56 60Q48 66 60 76Z',54,22,silver);
  gild(g,'M58 87C38 83 34 94 27 94Q39 92 40 81',1.65);
  // The gorget hangs below the mane, following the curve of the ribcage.
  chisel(g,'M50 82Q73 83 89 66L108 75Q112 99 96 113Q86 94 50 82Z',68,46,dark);
  scales(g,'M69 82L98 74L106 84L97 101Z',66,74,6,8,.81,-.16);
  gild(g,'M50 82Q86 90 96 112Q109 98 108 75',3);
  gild(g,'M58 79Q81 83 96 100Q101 94 105 80',1.7);
  jewel(g,54,82,3.6,4.5,'#8cb6dc');
  jewel(g,96,105,6,9,'#8ddff8');
  for(let j=0;j<4;j++)ellipse(g,gold,69+j*6,85+j*j*.91,1.3,1.3);
}
// Two receding tines with narrow gold ridges, broad roots and worn tips.
function antlers(g){
  chisel(g,'M109 52Q108 39 99 34Q88 26 92 15Q96 23 102 24Q106 10 99 1Q114 10 108 30Q116 36 120 21Q125 32 114 41L117 49Z',2,50,bronze,1.6);
  cut(g,'M104 8Q109 15 105 29L112 40M103 29L95 23','#ffe7a4',1.5);
  chisel(g,'M88 52Q77 36 62 32Q47 29 39 12Q50 21 60 20Q59 11 48 3Q64 5 67 21L76 27Q79 20 74 11Q86 16 83 32Q95 35 99 50Z',5,48,bronze,2);
  plane(g,'M39 12Q51 26 64 24L82 35L92 48Q77 32 63 31Q50 29 39 12Z','#9b5f3b');
  cut(g,'M46 18Q54 24 64 23Q81 34 85 36L94 46M64 23Q62 11 53 6M79 33Q82 24 77 16','#fff3c0',1.8);
  cut(g,'M48 22Q59 30 66 28L82 36','#674334',1);
  for(let i=0;i<3;i++)gild(g,'M'+(80+i*2.8)+' '+(40+i*3)+'l8 -6',1.35);
}
function head(g){
  // Far ear and cheek, then the axial plane of the skull.
  chisel(g,'M109 47Q123 30 140 32Q136 48 116 53Z',32,22,slate);
  cut(g,'M118 47L134 36Q130 45 118 47',ink,2);
  chisel(g,'M75 62L90 42Q104 34 119 48Q131 57 123 70L136 83L120 96Q91 97 80 78Z',38,57,silver,2);
  plane(g,'M108 41L119 49L124 58L121 67L129 75L117 82L109 58Z','#49597d');
  antlers(g);
  lock(g,103,47,.34,37,13,silver);
  lock(g,104,51,.11,47,17,slate);
  lock(g,91,59,-.26,31,16,silver);
  lock(g,88,65,-.55,38,20);
  lock(g,89,72,-.69,36,17,silver);
  lock(g,82,70,-.36,26,14);
  lock(g,97,76,-1.28,21,14);
  // A swept deer ear in front of the mane.
  chisel(g,'M87 60Q69 60 56 37Q60 40 70 39C83 40 88 49 87 60Z',37,24,silver,1.8);
  plane(g,'M64 43Q70 52 83 55Q79 43 64 43Z','#17243d');
  cut(g,'M68 45Q78 47 83 55',gold,1.3);
  // Brow ridge and receding eye socket.
  chisel(g,'M117 55L132 44Q135 54 125 59L123 66L117 63Z',45,22,slate);
  plane(g,'M118 63L126 56L124 65L120 68Z',ink);
  plane(g,'M120 63L124 60L122 65Z','#8df6ff');
  chisel(g,'M94 69Q101 61 104 47L109 41L117 49L115 57L126 74L113 85L107 77L99 79Z',44,42,silver);
  plane(g,'M113 60L126 74L119 76L111 70Z','#566889');
  cut(g,'M111 64L113 70L120 75',light,1.55);
  chisel(g,'M105 61C98 49 87 53 79 42Q77 53 84 57L77 55Q82 66 99 67Z',44,23,silver,1.4);
  cut(g,'M81 47C84 56 98 55 103 63M87 59L95 61',light,1.45);
  chisel(g,'M89 63Q97 60 110 68Q103 81 90 73L84 67L93 68Z',62,18,dark);
  cut(g,'M91 63Q100 62 109 69',gold,1.75);
  plane(g,'M94 65Q102 65 108 69Q98 75 94 65Z','#90eaf5');
  jewel(g,109,51,4.7,8,'#97e6ff');
  chisel(g,'M93 70Q90 79 78 75Q84 84 93 82Q87 88 80 86Q94 95 110 77Q98 81 93 70Z',70,20,slate);
  cut(g,'M83 78Q90 82 94 76Q99 82 106 78',edge,1);
  // Split beard, jaw recess and upward fangs.
  lock(g,121,89,-1.6,24,14);
  lock(g,119,93,-.95,20,12,silver);
  lock(g,130,91,-1.3,17,10);
  chisel(g,'M96 78L110 79L133 82Q138 92 127 96Q105 98 96 78Z',78,20,silver,1.65);
  plane(g,'M98 80L127 79L135 83L128 91L116 91Z',ink);
  plane(g,'M105 81L111 84L115 93L112 91Z M125 90L131 83L132 86Z','#fff3c7');
  cut(g,'M119 90Q125 94 131 89','#b4caea',1);
  // Long bridge, flared nostrils and the two sides of the upper lip.
  chisel(g,'M101 80Q110 74 115 72Q122 68 134 72Q146 78 136 86Q130 90 124 85Q114 90 101 80Z',70,19,slate,1.6);
  plane(g,'M115 74Q124 67 135 73L132 77L122 79Z','#c7e0ef');
  cut(g,'M112 76Q114 82 122 81M129 82L135 80',light,1.45);
  plane(g,'M117 78Q117 71 125 75Q128 80 117 78Z M134 74Q141 75 136 79Z',ink);
  cut(g,'M116 76Q119 71 125 74',light,1.3);
  gild(g,'M136 81C148 78 151 62 139 63Q134 65 139 68',1.5);
  gild(g,'M119 81C104 70 97 94 80 88C69 83 67 74 76 72Q80 72 79 76',1.9);
}

// Use the same frame for the moving lights and the carved eye sockets.
export function headFrame(g){
  g.translate(8,-7);g.scale(.90,.89);
}
// Mirror the creatures while keeping the sunlit return of both plinths
// on the same side of the court.
export const footing=smallSprite(116,57,22,pedestal,{density:3});
export const carving=smallSprite(168,190,0,g=>{
  g.lineCap='round';g.lineJoin='round';
  g.translate(-80,-176);
  tail(g);torso(g);mane(g);
  g.save();headFrame(g);head(g);g.restore();
  // A little pitting on the stone, clipped to the actual silhouette.
  const rng=randomFrom(1079);
  g.globalCompositeOperation='source-atop';
  for(let i=0;i<1450;i++){
    g.fillStyle=i%3?'#080e253b':'#eef7ff42';
    g.fillRect(Math.floor(rng()*160),Math.floor(rng()*147),.5+rng()**3*2,.4+rng()*.7);
  }
},{density:3});
