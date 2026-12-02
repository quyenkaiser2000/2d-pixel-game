import {canvas,ellipse,pixel,polygon,randomFrom,detailLine} from '../../engine/pixels.js';
import {square} from './layout.js';

export function materialSprites() {
  const tree=canvas(80,89),g=tree.getContext('2d');
  const rng=randomFrom(1963);
  const crown=[[-21,-39,12],[-19,-51,14],[-8,-63,16],[7,-66,15],[22,-53,14],
    [18,-38,14],[1,-35,18],[-13,-38,12],[5,-52,16]];
  const shades=['#1d3436','#253e3c','#304b46','#3e574b','#536351','#667658'];
  g.translate(40,86);
  polygon(g,'#473e3c',[[-5,1],[-9,-8],[-4,-30],[-7,-47],[6,-52],[8,-34],[6,-12],[12,0]]);
  polygon(g,'#66554a',[[0,-49],[5,-41],[3,-22],[6,-10],[1,-3],[-2,-7],[-1,-26]]);
  for(let layer=0;layer<shades.length;layer++) for(const [x,y,r] of crown){
    for(let j=0;j<17;j++){
      const a=rng()*Math.PI*2,len=Math.sqrt(rng())*r*(1-layer*.115);
      const px=x+Math.cos(a)*len-layer*.94,py=y+Math.sin(a)*len*.63-layer*1.44;
      pixel(g,px,py,Math.max(2,6-layer*.76),Math.max(1,4-layer*.41),shades[layer]);
    }
  }

  const rock=canvas(96,56),r=rock.getContext('2d');
  polygon(r,'#263847',[[0,43],[9,29],[30,24],[40,8],[53,5],[77,16],[95,40],[90,49],[68,55],[15,52]]);
  polygon(r,'#52666b',[[8,36],[18,27],[30,28],[40,10],[52,6],[67,18],[77,33],
    [65,41],[55,35],[38,39],[29,47],[14,46]]);
  polygon(r,'#738081',[[36,27],[42,12],[50,8],[62,17],[61,26],[54,31],[45,26]]);
  polygon(r,'#415264',[[73,17],[79,21],[94,42],[89,48],[68,53],[66,44],[78,34]]);
  detailLine(r,41,23,51,30,'#3e545b',2);
  detailLine(r,9,37,27,36,'#9a9f8a');
  detailLine(r,41,13,53,14,'#8d9c95');
  for(let i=0;i<70;i++){
    const x=13+rng()*72,y=29+rng()*17;
    pixel(r,x,y,1+rng()*4,1,i%2?'#899b9875':'#24334285');
  }
  return {tree,rock};
}

const cloth={
  ochre:['#d3a368','#986336','#6b493a'],jade:['#8fae98','#567a68','#3a5650'],
  teal:['#9fbcc4','#5a7c9a','#3c4f6e'],red:['#d08870','#a04c44','#6a3a40']
};
const hairs={ochre:'#3a2a24',jade:'#1f2226',teal:'#2a2428',red:'#1c1a20'};

/* Dân trấn: cùng tỉ lệ với nhân vật chính (đầu, tóc búi, mặt, áo có đai, tay áo, quần, giày), thở và đung đưa tay. */
export function drawVillager(ctx,item,t) {
  const {x,y,tone}=item;
  const [light,mid,dark]=cloth[tone], hair=hairs[tone];
  const phase=t*2+x*.37, breath=Math.sin(phase)*.5, sway=Math.round(Math.sin(phase*.5)*1);
  const skin='#e2b38f', skinShade='#bf8b6c';
  ellipse(ctx,'#14233488',x+2,y+1,13,4);
  // chân + giày
  pixel(ctx,x-5,y-9,4,8,'#2c3240');pixel(ctx,x+1,y-9,4,8,'#2c3240');
  pixel(ctx,x-6,y-2,5,2,'#1a1c22');pixel(ctx,x+1,y-2,5,2,'#1a1c22');
  pixel(ctx,x-6,y-2,5,1,'#4a4c56');pixel(ctx,x+1,y-2,5,1,'#4a4c56');
  // thân áo dài
  const top=y-34+breath;
  polygon(ctx,dark,[[x-7,top+11],[x+7,top+11],[x+9,y-8],[x+5,y-6],[x-5,y-6],[x-9,y-8]]);
  polygon(ctx,mid,[[x-6,top+11],[x+6,top+11],[x+7,y-9],[x-7,y-9]]);
  polygon(ctx,light,[[x-6,top+11],[x-2,top+11],[x+2,top+18],[x-2,top+24],[x-6,y-11]]);
  detailLine(ctx,x-2,top+11,x+2,top+18,dark);
  // đai lưng
  pixel(ctx,x-7,top+21,14,2,dark);pixel(ctx,x-7,top+21,14,1,light);
  pixel(ctx,x+2,top+22,2,5,dark);
  // tay áo
  for(const side of [-1,1]){
    const sx=x+side*8, swing=side*sway;
    polygon(ctx,dark,[[sx-2,top+12],[sx+2,top+12],[sx+2+swing,top+24],[sx-2+swing,top+25]]);
    polygon(ctx,mid,[[sx-1,top+12],[sx+1,top+12],[sx+1+swing,top+23],[sx-1+swing,top+23]]);
    pixel(ctx,sx-1+swing,top+24,3,2,skin);
  }
  // cổ + đầu
  pixel(ctx,x-1,top+8,3,4,skinShade);
  polygon(ctx,skin,[[x-5,top-1],[x+5,top-1],[x+6,top+3],[x+4,top+7],[x+1,top+9],[x-1,top+9],[x-4,top+7],[x-6,top+3]]);
  pixel(ctx,x-4,top+7,8,1,skinShade);
  pixel(ctx,x-3,top+3,1,2,'#2a2226');pixel(ctx,x+2,top+3,1,2,'#2a2226');
  pixel(ctx,x-1,top+7,2,1,'#b06e60');
  pixel(ctx,x-5,top+5,2,1,'#e89a8a60');pixel(ctx,x+3,top+5,2,1,'#e89a8a60');
  // tóc + búi
  polygon(ctx,hair,[[x-6,top+4],[x-6,top-3],[x-3,top-6],[x+3,top-6],[x+6,top-3],[x+6,top+4],[x+5,top+1],[x-1,top-1],[x-5,top+1]]);
  pixel(ctx,x-3,top-5,5,1,'#5a4c50');
  if(tone==='ochre') {
    polygon(ctx,'#8a7650',[[x-11,top-1],[x+11,top-1],[x+6,top-6],[x-6,top-6]]);
    polygon(ctx,'#b39c6a',[[x-5,top-6],[x+5,top-6],[x+2,top-11],[x-2,top-11]]);
    pixel(ctx,x-11,top-1,22,1,'#5c4c34');
  } else {
    ellipse(ctx,hair,x,top-8,3,2.5);
    pixel(ctx,x-4,top-8,8,1,tone==='red'?'#c9a24c':'#9aa8b4');
  }
}

export function drawBeacon(ctx,time,on) {
  const {x,y}=square;
  ellipse(ctx,'#202736aa',x+6,y+7,32,14);
  ellipse(ctx,'#777b73',x,y+3,31,12);
  ellipse(ctx,'#a4947b',x,y,28,10);
  ellipse(ctx,'#474f56',x,y-2,23,8);
  polygon(ctx,'#4f5559',[[x-18,y-10],[x-13,y-26],[x+13,y-26],[x+18,y-10],
    [x+12,y-3],[x-12,y-3]]);
  polygon(ctx,'#898273',[[x-14,y-11],[x-11,y-24],[x+5,y-23],[x+9,y-6],[x-12,y-6]]);
  ellipse(ctx,'#b4a187',x,y-26,20,8);
  ellipse(ctx,'#514f48',x,y-27,15,6);
  ellipse(ctx,on?'#80b0b5':'#d69a50',x,y-29,9,4);
  ellipse(ctx,on?'#d3f4dd':'#fee0a6',x,y-31,4+Math.sin(time*3),3);
  for(const a of [-1,1]){
    pixel(ctx,x+11*a-2,y-21,4,11,on?'#4d969a':'#cc9660');
    pixel(ctx,x+11*a-1,y-22,1,8,on?'#9cddd1':'#ecc590');
  }
}

export function drawLever(ctx,item,open) {
  const {x,y}=item;
  ellipse(ctx,'#17243890',x+3,y+2,20,7);
  polygon(ctx,'#596066',[[x-18,y-2],[x-14,y-11],[x+14,y-11],[x+18,y-2],[x+13,y+3],[x-13,y+3]]);
  pixel(ctx,x-11,y-20,22,14,'#624b46');
  pixel(ctx,x-12,y-20,24,3,'#a88964');
  pixel(ctx,x-7,y-17,3,10,'#bea17c');
  pixel(ctx,x+6,y-17,3,10,'#392e39');
  detailLine(ctx,x,y-15,x+(open?8:-9),y-28,'#a18a72',3);
  pixel(ctx,x+(open?5:-11),y-30,7,4,open?'#9dd1b7':'#e0a267');
}

export function drawStele(ctx,item) {
  const {x,y}=item;
  ellipse(ctx,'#182b3694',x+3,y,16,6);
  polygon(ctx,'#657a75',[[x-12,y],[x-10,y-22],[x-6,y-27],[x+7,y-27],[x+11,y-22],[x+12,y]]);
  polygon(ctx,'#8d9a89',[[x-10,y-3],[x-8,y-22],[x-5,y-25],[x+5,y-25],[x+8,y-22],[x+8,y-3]]);
  for(let i=0;i<3;i++) pixel(ctx,x-5,y-19+i*4,10-i%2*3,1,'#536c67');
  pixel(ctx,x-13,y-4,26,3,'#566c69');
}

const planterKinds=[
  {leaf:['#65745b','#738267'],bloom:'#c29964',tip:'#ddac78'},
  {leaf:['#4f6e5c','#62836c'],bloom:'#c9b6dd',tip:'#efe2f4'},
  {leaf:['#5d7a52','#7a9460'],bloom:'#d47f6a',tip:'#f2b49a'}
];
export function drawPlanter(ctx,{x,y}) {
  const kind=planterKinds[(x*7+y*3)%3], tall=(x+y)%2===0;
  ellipse(ctx,'#1524338a',x+3,y-1,11,4);
  polygon(ctx,'#746456',[[x-9,y-9],[x+9,y-9],[x+7,y],[x-6,y]]);
  polygon(ctx,'#a08064',[[x-9,y-10],[x-5,y-13],[x+5,y-13],[x+9,y-10],[x+6,y-7],[x-6,y-7]]);
  pixel(ctx,x-7,y-5,14,1,'#5f5246');
  ellipse(ctx,'#514d4b',x,y-10,6,2);
  const count=tall?5:7;
  for(let i=0;i<count;i++){
    const u=x+(i-(count-1)/2)*(tall?2.2:2.4),v=y-(tall?20:15)-((i*17+x)%5);
    detailLine(ctx,x+(i-(count-1)/2)*.6,y-10,u,v,kind.leaf[i%2]);
    pixel(ctx,u-1,v,3,2,i%3===1?kind.bloom:kind.leaf[1]);
    if(i%3===1) pixel(ctx,u,v-1,1,1,kind.tip);
  }
}

export function drawBanner(ctx,{x,y},time) {
  const sway=Math.round(Math.sin(time*1.3+x*.05)*1.4);
  ellipse(ctx,'#16232f80',x+2,y,9,3);
  pixel(ctx,x-6,y-4,12,4,'#4b5963');
  pixel(ctx,x-5,y-5,10,2,'#7e7970');
  pixel(ctx,x-2,y-58,4,54,'#493e3d');
  pixel(ctx,x-1,y-58,1,53,'#9c7d58');
  pixel(ctx,x-13,y-54,26,3,'#ad8354');
  pixel(ctx,x-12,y-55,24,1,'#d6ac6c');
  polygon(ctx,'#60404a',[[x-10,y-51],[x+10,y-51],[x+9+sway,y-22],[x+sway,y-17],[x-9+sway,y-22]]);
  polygon(ctx,'#854b4a',[[x-8,y-50],[x+7,y-50],[x+7+sway,y-23],[x+sway,y-20],[x-8+sway,y-23]]);
  detailLine(ctx,x-7,y-48,x-7+sway,y-24,'#a67454');
  detailLine(ctx,x+6,y-48,x+6+sway,y-24,'#a67454');
  for(let i=0;i<3;i++){
    detailLine(ctx,x-5,y-40+i*4,x-1,y-42+i*4,'#c59b69');
    detailLine(ctx,x-1,y-42+i*4,x+4,y-40+i*4,'#e2b882');
  }
  pixel(ctx,x-5+sway,y-22,10,1,'#d2a372');
}
