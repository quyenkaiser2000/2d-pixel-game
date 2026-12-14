import {centeredView} from '../engine/player-camera.js';
import {canvas,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {arc,beveled,diamond,outline,path,TAU,wash} from '../maps/tong-mon/inlay-art.js';

const {sin,cos}=Math;
const left=-480,top=-352,width=1920,height=1344;
const ink='#192d35',copper='#a98b5d',gold='#e1cd91',bronze='#7f643c';
const line=(g,points,color,size=1)=>outline(g,points,color,size,false);
const lamps=[[90,86],[258,74],[480,74],[702,74],[870,86],[90,302],[870,302],
  [90,557],[870,557],[250,584],[710,584]];

export function forestView(w,h,hero) {
  const density=Math.max(w/1260,h/790,Math.min(w/955,h/625));
  return {density,...centeredView(hero,w/density,h/density,left+width,top+height,density,top,left)};
}

function mountains(g,rng) {
  const dawn=g.createLinearGradient(0,top,0,22);
  dawn.addColorStop(0,'#4f8298');
  dawn.addColorStop(.57,'#89b6b0');
  dawn.addColorStop(1,'#ffdca8');
  pixel(g,left,top,width,440,dawn);
  wash(g,301,-182,410,220,'#ffe8b498');
  ellipse(g,'#fff1bd',301,-182,33,33);
  for(let i=0;i<3;i++) {
    const base=['#698e98','#537d83','#365e6c'][i];
    const light=['#9cb2ad','#83a292','#699482'][i];
    for(let x=left-74;x<1470;x+=47+rng()*70) {
      const y=-289+i*91+rng()*157;
      const size=24+rng()*54;
      const cliff=[[x-size*1.7,27],[x-size*.9,y+96],[x-size*.6,y+20],[x-size*.36,y-4],
        [x+5,y],[x+size*.5,y+16],[x+size*.78,y+76],[x+size*1.5,35]];
      polygon(g,base,cliff);
      polygon(g,light,[cliff[1],cliff[2],cliff[3],[x-7,y+7],[x-14,y+10],[x-10,y+24],[x-35,y+102]]);
      for(let k=0;k<12;k++) {
        const u=x+(rng()-.5)*size;
        pixel(g,u,y+29+rng()*73,1+rng()*3,20+rng()*95,k%3?'#102e452b':'#fce9b32b');
      }
    }
    for(let k=0;k<24;k++) wash(g,left+rng()*width,-135+i*64+rng()*45,191,29,'#d2e0ca72');
  }
}

function water(g,rng) {
  const river=g.createLinearGradient(0,0,0,944);
  river.addColorStop(0,'#487b77');
  river.addColorStop(.14,'#245560');
  river.addColorStop(.64,'#1d4150');
  river.addColorStop(1,'#102c3d');
  pixel(g,left,-6,width,1000,river);
  for(let i=0;i<88;i++) {
    const x=left+rng()*width,y=960*rng();
    wash(g,x,y,94+rng()*160,84,i%4?'#09787866':'#92ffb877');
  }
  for(let i=0;i<6200;i++) {
    const x=left+width*rng(),y=995*rng();
    pixel(g,x,y,3+rng()*31,1+rng(),i%6?'#82d1bc43':'#12344599');
    if(i%12===1) pixel(g,x+3,y+2,rng()*12,1,'#eff3ca99');
  }
  for(let i=0;i<185;i++) {
    const x=left+width*rng(),y=995*rng();
    ellipse(g,'#0b27363d',x,y+2,23,9);
    for(let j=0;j<6;j++) {
      const u=x+(rng()-.5)*36,v=y+(rng()-.5)*17,r=3+rng()*8;
      ellipse(g,'#193d45',u,v+1,r,r*.48);
      ellipse(g,j%2?'#426f57':'#4f845f',u,v,r,r*.48);
      arc(g,u,v,r-1,r*.47,3.33,5.68,'#93b96d');
      line(g,[[u,v],[u+r*.6,v+r*.4]],'#2d5853');
    }
    if(i%3===0) {
      for(let j=-2;j<=2;j++) diamond(g,x+j*3,y-2-Math.abs(j),3,5-Math.abs(j),'#e3988b');
      diamond(g,x,y-5,3,5,'#fff5d3');
    }
  }
}

function bambooSpray(g,x,y,direction,length,leaf,rng) {
  const endX=x+direction*length;
  line(g,[[x,y],[x+direction*length*.46,y-11],[endX,y-16]],leaf[0],1.3);
  for(let k=0;k<12;k++) {
    const t=rng(),u=x+(endX-x)*t,v=y-17*t-4;
    const dx=direction*(.12+rng()*.59)*length,dy=(rng()-.34)*length*.87;
    const blade=[[u,v],[u+dx*.44,v+dy*.2-3],[u+dx*.87,v+dy*.65],[u+dx,v+dy],[u+dx*.32,v+dy*.4+1]];
    polygon(g,leaf[k%leaf.length],blade);
  }
}

function bamboo(g,x,y,height,lean,palette,rng) {
  const {bark,leaf}=palette;
  const joints=Math.ceil(height/31),size=2+height*.022;
  let a=[x,y];
  for(let j=0;j<joints;j++) {
    const t=(j+1)/joints,w=size*(1-t*.7);
    const b=[x+lean*t**1.3,y-t*height];
    for(const [dx,width,color] of [[0,w+2,bark[0]],[0,w,bark[1]],[-w*.16,w*.32,bark[2]]]) {
      line(g,[[a[0]+dx,a[1]+1],[b[0]+dx,b[1]]],color,width);
    }
    pixel(g,b[0]-w/2-1,b[1],w+2,2,bark[0]);
    pixel(g,b[0]-w/2,b[1],w,1,bark[2]);
    if(t>.25 && rng()>.35) bambooSpray(g,b[0],b[1],j%2?1:-1,18+rng()*33,leaf,rng);
    a=b;
  }
}

const groveTones=[
  {bark:['#284950','#467264','#71917c'],leaf:['#2f5958','#407264','#528969','#6e9b74']},
  {bark:['#182e35','#2d5544','#84aa61'],leaf:['#153c3c','#206153','#398558','#8db85d']},
  {bark:['#101e2a','#163b39','#467748'],leaf:['#112b32','#15453f','#225a45','#438451']}
];

function boulder(g,x,y,r,rng) {
  const p=[[x-r,y],[x-r*.84,y-r*.55],[x-r*.26,y-r],[x+r*.38,y-r*.91],
    [x+r*.92,y-r*.67],[x+r,y],[x+r*.39,y+r*.19],[x-r*.65,y+r*.17]];
  ellipse(g,'#071e2f90',x+4,y+4,r*1.27,r*.42);
  polygon(g,'#213d46',p);
  polygon(g,'#405e58',[p[0],p[1],p[2],[x+r*.25,y-r*.52],[x+r*.06,y+r*.1],p[7]]);
  polygon(g,'#678574',[...p.slice(1,5),[x+r*.25,y-r*.52],[x-r*.42,y-r*.55]]);
  line(g,p.slice(1,4),'#a9bc88',2);
  for(let j=0;j<10;j++) {
    const u=x+(rng()-.5)*r*1.4,v=y-r*(.63+rng()*.24);
    ellipse(g,j%2?'#50784b':'#75934f',u,v,r*.21,r*.09);
    pixel(g,u-2,v-3,5,1,'#a0b670');
  }
}

function groves(g,rng) {
  for(let layer=0;layer<3;layer++) {
    const colors=groveTones[layer];
    for(let i=0;i<53;i++) {
      const x=left+width*rng();
      if(layer===2 && Math.abs(480-x)<200) continue;
      const y=-8+layer*21+rng()*23;
      const h=90+rng()*216,lean=(rng()-.5)*94;
      ellipse(g,'#122f3485',x,y,14,4);
      bamboo(g,x,y,h,lean,colors,rng);
      arc(g,x,y,13,3,.4,2.9,'#9eeec19e');
      if(layer>0) arc(g,x+2,y+1,8,1.5,0,Math.PI,'#abebca85');
    }
    for(const side of [-1,1]) {
      for(let j=0;j<32;j++) {
        const x=480+side*(433+layer*68+rng()*346),y=52+rng()*900;
        const h=88+rng()*187;
        boulder(g,x,y,18+rng()*40,rng);
        bamboo(g,x,y,h,(rng()-.5)*89,colors,rng);
      }
    }
    for(let i=0;i<14;i++) wash(g,left+width*rng(),-92+rng()*122,256,51,'#9ed8b06b');
  }
  for(let i=0;i<46;i++) {
    const x=left+width*rng();
    const y=750+rng()*252;
    boulder(g,x,y,21+rng()*37,rng);
    bamboo(g,x,y,Math.min(y-605,rng()*267+126),(rng()-.5)*74,groveTones[2],rng);
  }
}

function stonework(g,rng) {
  const court=(inset,drop=0)=>beveled(480,320+drop,401-inset,263-inset,29);
  polygon(g,'#0c283189',court(-20,42));
  for(const [dy,color] of [[35,'#122d35'],[31,'#41585a'],[24,'#203b42'],[19,'#3a5454'],[11,'#516967']]) {
    polygon(g,color,court(0,dy));
    for(let x=117+dy%2*22;x<853;x+=46) pixel(g,x,581+dy,2,7,'#223f43');
  }
  polygon(g,'#26494b',court(0));
  for(const [inset,color,weight] of [[1,ink,3],[4,'#9ba989',4],[8,'#62836d',5],[12,'#293e3d',4],
    [15,copper,2],[17,'#9cad8c',2]]) outline(g,court(inset),color,weight);
  g.save();
  path(g,court(19));
  g.clip();
  const flags=['#53786c','#557a6f','#53756b','#507369','#56786b','#527669'];
  for(let j=-10;j<=11;j++) for(let i=-8;i<=8;i++) {
    const x=480+i*64+(j%2)*32,y=320+j*29;
    if(x<40 || x>879 || y<44 || y>580) continue;
    pixel(g,x,y,63,28,flags[Math.floor(rng()*flags.length)]);
    line(g,[[x,y+28],[x,y],[x+63,y]],'#98ac8d85');
    line(g,[[x+2,y+27],[x+63,y+27],[x+63,y+1]],'#20394476');
    for(let n=0;n<9;n++) pixel(g,x+rng()*57,y+rng()*26,1+rng()*5,1,n%2?'#25454949':'#bbcc9d56');
    if(rng()<.22) {
      const u=x+rng()*41;
      line(g,[[u,y],[u+8,y+6],[u+6,y+10],[u+14,y+14]],'#304948ab');
    }
  }
  for(let j=0;j<46;j++) wash(g,80+rng()*810,60+rng()*530,98,55,j%4?'#132f3933':'#acc8753b');
  for(let j=0;j<330;j++) {
    const axis=rng()>.5,side=j%2?-1:1;
    const x=axis?480+side*(341+rng()*41):100+rng()*761;
    const y=axis?68+rng()*497:320+side*(216+rng()*31);
    for(let i=0;i<8;i++) pixel(g,x+rng()*18,y+rng()*11,rng()*11,1+rng()*2,
      ['#273f3880','#918d4580','#2e654b70','#89a44b74'][i%4]);
  }
  g.restore();
  for(const side of [-1,1]) {
    for(let x=148;x<837;x+=37) {
      diamond(g,x,320+side*254,6,4,ink);
      diamond(g,x,320+side*254,3,2,gold);
    }
    for(let y=116;y<534;y+=34) {
      diamond(g,480+side*393,y,4,6,ink);
      diamond(g,480+side*393,y,2,3,gold);
    }
  }
}

function jadeSeal(g) {
  g.save();
  g.translate(480,320);
  g.scale(1,.62);
  g.globalAlpha=.73;
  const ring=(r,color,w)=>arc(g,0,0,r,r,0,TAU,color,w);
  ellipse(g,'#173f4094',0,0,244,244);
  for(const [r,color,w] of [[245,ink,5],[244,copper,2],[233,'#173d3a',4],[232,'#8fbc89',1],
    [218,ink,4],[218,copper,1.5],[194,'#aecb9672',1],[109,ink,3],[109,'#93af83',1],[90,copper,1]]) ring(r,color,w);
  for(let i=0;i<96;i++) {
    g.rotate(TAU/96);
    if(i%12) {
      line(g,[[0,221],[0,i%3?226:231]],i%3?'#988f6d':'#baa376',2);
      continue;
    }
    diamond(g,0,229,13,23,'#173b3a');
    diamond(g,0,229,8,17,copper);
    diamond(g,0,229,6,14,'#23534e');
    diamond(g,0,229,3,8,'#9eeac0');
    const leaf=[[0,85],[-27,129],[-25,159],[0,208],[25,159],[27,129]];
    polygon(g,'#40786a',leaf);
    outline(g,leaf,'#aec08c',1.5);
    diamond(g,0,154,6,29,'#28584e');
    diamond(g,0,154,3,17,'#78ad85');
    for(const side of [-1,1]) line(g,[[0,95],[36*side,128],[40*side,156],[21*side,181]],'#92ab79',1);
  }
  for(let i=0;i<8;i++) {
    g.rotate(TAU/8);
    const blade=[[0,0],[-15,18],[-15,50],[0,78],[14,39]];
    polygon(g,'#325554',blade);
    outline(g,blade,'#89b384',2);
  }
  diamond(g,0,0,24,24,copper);
  diamond(g,0,0,19,19,'#1c514a');
  diamond(g,0,0,11,11,'#81a979');
  g.restore();
}

function pillar(g,x,y) {
  g.save();
  g.translate(x,y);
  ellipse(g,'#10253373',5,1,20,7);
  for(const [h,w,rise,tint] of [[0,15,5,'#506d67'],[6,12,5,'#738a74'],[11,7,22,'#526867'],
    [33,11,5,'#425553'],[39,14,4,'#416366']]) {
    polygon(g,ink,beveled(0,-h-rise/2,w+1,rise/2+3,3));
    pixel(g,-w,-h-rise,w*2,rise,tint);
    pixel(g,-w,-h-rise,3,rise,'#91a894');
    pixel(g,w-4,-h-rise,4,rise,'#30464b');
    polygon(g,'#a2ad8d',beveled(0,-h-rise,w,3,3));
  }
  diamond(g,0,-22,4,8,ink);
  diamond(g,0,-22,2,5,copper);
  pixel(g,-9,-59,18,16,ink);
  pixel(g,-7,-58,14,14,'#eda357');
  pixel(g,-5,-58,10,14,'#ffdf88');
  for(const u of [-5,4]) pixel(g,u,-59,1,15,bronze);
  const roof=[[-16,-62],[-11,-60],[-5,-65],[0,-71],[5,-65],[11,-60],[16,-62],[10,-55],[-10,-55]];
  polygon(g,ink,roof);
  line(g,roof.slice(0,7),'#c59e5a',2);
  line(g,[[-12,-59],[0,-62],[12,-59]],'#4d8576',2);
  diamond(g,0,-71,3,5,gold);
  wash(g,0,-51,39,37,'#ffdb8361');
  g.restore();
}

let forest;
function bake() {
  const img=canvas(width,height),g=img.getContext('2d'),rng=randomFrom(33278);
  g.translate(-left,-top);
  mountains(g,rng);
  water(g,rng);
  groves(g,rng);
  stonework(g,rng);
  jadeSeal(g);
  for(const [x,y] of lamps) pillar(g,x,y);
  wash(g,257,184,345,333,'#fff3a329');
  wash(g,802,440,289,248,'#10273d49');
  return img;
}

export function drawForest(g,time,reduced=false) {
  forest??=bake();
  g.drawImage(forest,left,top);
  if(reduced) return;
  for(const [x,y] of lamps) {
    const r=21+4*sin(time*3+x+y*.21);
    wash(g,x,y-50,r,r,'#ffce6896');
  }
  for(let i=0;i<63;i++) {
    const x=480+(i%2?1:-1)*(425+(i*113)%275)+8*sin(time*.7+i);
    const y=(i*93)%730;
    const size=9+8*sin(i+time*1.5);
    pixel(g,x,y,size,1,'#cff5cb93');
  }
}

export function drawLeaves(g,time,reduced=false) {
  const t=reduced?0:time;
  g.save();
  for(let i=0;i<3;i++) {
    const x=132+i*293+19*sin(t*.31+i);
    const light=g.createLinearGradient(x,-110,x+293,446);
    light.addColorStop(0,'#efffa92b');
    light.addColorStop(1,'#dcffba00');
    polygon(g,light,[[x-174,-258],[x-134,-258],[x+340,460],[x+143,456]]);
    polygon(g,light,[[x-123,-258],[x-118,-258],[x+415,460],[x+355,460]]);
  }
  for(let i=0;i<68;i++) {
    const phase=i*31.179;
    const age=(t*(.062+.007*(i%5))+i*.618034)%1;
    const x=(i*433)%1290-310+age*223+27*cos(phase+t*1.32);
    const y=-82+age*812+8*sin(t*1.6+phase);
    const dx=4*cos(t*2.5+phase),dy=3*sin(phase+t*2);
    g.globalAlpha=Math.min(1,age*7,(1-age)*8)*.83;
    polygon(g,i%4?'#bcd465':'#ffda80',[[x-dx,y-dy],[x+1,y-2],[x+dx,y+dy],[x,y+2]]);
    pixel(g,x,y,2,1,'#f5ed99');
    if(i%4===0) {
      const pulse=sin(t*1.9+phase);
      wash(g,x+17,y-15,9,9,'#c8ff6690');
      pixel(g,x+16,y-16,2,2+pulse,'#fcffd2');
    }
  }
  g.restore();
}
