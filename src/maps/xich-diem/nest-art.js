import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,wash,TAU} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

const ink='#180f1f',gold='#e7a04f';
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const below=(p,h)=>p.map(([x,y])=>[x,y+h]);

// The tile compositor pitches the ground later. Undo just that pitch for
// raised details so the eggs and trunk keep their height on a hillside.
function upright(g,plane,sign,x,y){
  g.save();g.translate(x,y);
  g.transform(1,-plane.dx*sign/plane.dy,0,1/plane.dy,0,0);
}
function shale(g,x,y,r,h,lit){
  const rim=[[x-r,y-1],[x-r*.46,y-r*.45],[x+r*.46,y-r*.36],[x+r,y],[x+r*.43,y+r*.34],[x-r*.59,y+r*.24]];
  const base=below(rim,h);
  polygon(g,ink,base);
  for(let k=3;k<6;k++){
    const j=(k+1)%6;
    polygon(g,['#201827','#392334','#422d39'][k-3],[rim[k],rim[j],base[j],base[k]]);
  }
  polygon(g,lit?'#795253':'#51404a',rim);outline(g,rim,ink,1.15);
  line(g,rim.slice(0,3),lit?'#ff9755':'#997069',1.05);
  line(g,[rim[1],[x-.25*r,y],[x+r*.44,y-.15*r]],'#241928',.85);
}

// A split lava crust exposes a warm bed. Step down into it at the back,
// then overlap the near edge of the clutch with a low lip of obsidian.
function clutch(g,rand,{plane,sign}){
  const rim=[[-37,-2],[-30,-12],[-6,-17],[15,-15],[34,-7],[38,3],[20,12],[-5,16],[-29,10]];
  polygon(g,'#27101c',rim);
  line(g,rim.slice(0,6),'#6d2430',4);
  for(let j=0;j<8;j++){
    const a=j*.75+rand()*.4;
    const x=29*Math.cos(a),y=12*Math.sin(a);
    line(g,[[x*.4,y*.4],[x*.78,y*.64+1],[x,y],[x*1.3,y*1.38]],'#9a311d',2.5);
    line(g,[[x*.4,y*.4],[x*.78,y*.64+1],[x,y]],'#ff9334',1.2);
  }
  for(let j=0;j<7;j++){
    const a=j*.46+.16;
    shale(g,34*Math.cos(a),-14*Math.sin(a)-2,5+rand()*6,3+rand()*4,true);
  }
  wash(g,0,0,35,18,'#ff521887');
  const eggs=[[-17,-4],[-4,-6],[10,-6],[18,1],[-10,5],[5,7]];
  for(const [u,v] of eggs){
    const r=4.3+rand()*1.8;
    upright(g,plane,sign,u+rand()*3-1,v);
    ellipse(g,'#170c18e8',1,0,r+1.5,2.9);
    g.scale(r,r);g.rotate((rand()-.5)*.53);
    const egg=[[0,-2.88],[.6,-2.5],[.96,-1.67],[1,-.81],[.63,-.16],[0,0],[-.72,-.22],[-1,-.92],[-.89,-1.8],[-.46,-2.59]];
    polygon(g,'#521c29',egg);outline(g,egg,ink,.26);
    polygon(g,'#b23421',[[0,-2.85],[.62,-2.37],[.81,-1.5],[.32,-.5],[-.55,-.41],[-.92,-1.19],[-.56,-2.36]]);
    ellipse(g,'#f76b22',-.16,-1.87,.62,.73);
    ellipse(g,'#ffe996',-.33,-2.16,.24,.3);
    const vein=[[-.96,-1.6],[-.38,-1.11],[-.16,-1.35],[.18,-.95],[.86,-1.21]];
    line(g,vein,'#7e291c',.32);line(g,vein,'#ffb447',.13);
    line(g,[[.18,-.95],[.07,-.47],[.28,-.23]],'#ff8236',.15);
    g.restore();
  }
  for(let i=0;i<10;i++){
    const a=.16+i*.32;
    shale(g,Math.cos(a)*(32+rand()*5),Math.sin(a)*15,3+rand()*5,1.4+rand()*2,true);
  }
}

// Discarded wing covers. One face catches the light, the broken
// hinge is dull, and the shadow below it is visible through the gap.
function wing(g,x,y,angle,r){
  g.save();g.translate(x,y);g.scale(r,r*.71);g.rotate(angle);
  const shell=[[-5,-11],[0,-14],[6,-11],[8,-5],[6,4],[1,11],[-6,14],[-4,4],[-6,0]];
  polygon(g,'#130d18b8',below(shell,4));
  polygon(g,'#4a172b',shell);outline(g,shell,ink,2.6);
  polygon(g,'#84192b',[[-4,-10],[0,-13],[6,-10],[7,-5],[1,6],[-5,13],[-3,0]]);
  polygon(g,'#cc3824',[[-4,-10],[1,-12],[5,-9],[4,-5],[-2,3],[-4,-4]]);
  line(g,shell.slice(1,7),gold,1.5);
  line(g,[[-5,-10],[0,-8],[2,-5],[-1,-2],[-3,-4],[0,-5]],'#ffcb62',1.5);
  line(g,[[3,-10],[5,-6],[2,1],[-2,7]],'#b36a34',1.1);
  diamond(g,-2,-10,1.5,1.8,'#fff3af');
  g.restore();
}
function comb(g,rand,{plane,sign}){
  // Amber cells are open at the top, with walls of varying thickness.
  for(let row=0;row<3;row++){
    for(let i=0;i<5;i++){
      if(rand()<.16&&(row===0||i===0||i===4))continue;
      const x=(i-2)*11+(row%2?5.5:0)-3,y=row*5-10;
      upright(g,plane,sign,x,y);
      const depth=(3-row)*3+rand()*4;
      const rim=[[-5.5,-2],[0,-4],[5.5,-2],[5.5,2],[0,4],[-5.5,2]];
      const shape=below(rim,-depth);
      polygon(g,'#542035',[shape[3],shape[5],rim[5],rim[4],rim[3]]);
      polygon(g,'#94351e',[shape[5],shape[4],rim[4],rim[5]]);
      line(g,[shape[5],rim[5]],ink,1.7);
      polygon(g,'#48191e',shape);outline(g,shape,ink,2.6);outline(g,shape,'#cf702b',1.3);
      line(g,shape.slice(0,3),'#ffcf6f',1.2);
      if(rand()<.64){
        ellipse(g,'#ea6a1d',0,-depth+.7,3.7,2.1);
        ellipse(g,'#ffed7b',-.7,-depth+.4,2.2,1);
      }
      g.restore();
    }
  }
  wing(g,-25,2,-.71,1.19);wing(g,18,4,1.54,1.23);
  wing(g,-5+rand()*7,12,-1.8,.88);
  for(let i=0;i<7;i++)diamond(g,rand()*41-23,rand()*7+10,1.5,1.1,i%2?gold:'#9a3328');
}
function burrow(g,rand){
  const rim=[[-36,-2],[-27,-12],[-15,-15],[8,-16],[21,-9],[25,0],[9,9],[-10,12],[-24,8]];
  polygon(g,'#79534e',rim);
  polygon(g,'#442b39',below(rim,2));
  polygon(g,'#120b1c',[[-29,-2],[-20,-9],[3,-12],[15,-8],[19,-2],[9,4],[-4,7],[-22,5]]);
  line(g,[[-26,-1],[-14,-7],[5,-9],[13,-5]],'#321728',2.1);
  for(let j=0;j<5;j++){
    shale(g,-29+j*11,-11-Math.sin(j*.66)*6,6.5+rand()*4.8,4+rand()*3,false);
  }
  shale(g,-31,-4,10,4,false);shale(g,-27,4,7,3,false);
  line(g,[[-21,5],[-7,9],[5,8],[12,6]],'#c78158',1.5);
  for(let k=0;k<3;k++){
    const x=-19+7*k,y=8+rand()*3;
    line(g,[[x,y],[x-4,y+5],[x-12,y+8]],'#341e30',2.7);
    line(g,[[x,y+2],[x-4,y+6],[x-12,y+9]],'#966259',.95);
  }
  // Curl of articulated, shed plates ending in an ivory sting.
  for(let j=0;j<10;j++){
    const a=.39*j-1.66,x=17+14*Math.cos(a),y=1+10*Math.sin(a),r=5.1-j*.24;
    ellipse(g,ink,x,y,r+1,r*.86);
    ellipse(g,'#812134',x,y-1,r,r*.68);
    arc(g,x,y-1,r*.88,r*.59,2.88,5.08,'#e16445',1.36);
    arc(g,x,y-1,r*.73,r*.5,3.4,4.2,'#ffb55e',.82);
  }
  const tip=[[12,9],[11,14],[6,16],[0,14],[-3,10],[2,12],[7,12],[9,9]];
  polygon(g,'#d19869',tip);outline(g,tip,ink,1);
  line(g,tip.slice(4),'#ffdf9e',1.15);
}

function rootBed(g,rand,{plane,sign}){
  // Gouged furrows and a snapped, still-smouldering tree stump.
  for(let i=0;i<9;i++){
    const x=rand()*51-28,y=rand()*21-8;
    line(g,[[x-9,y+4],[x-2,y+2],[x+7,y-2]],ink,3.5);
    line(g,[[x-10,y+6],[x-3,y+4],[x+8,y]],'#aa6543',1.15);
  }
  for(let j=0;j<8;j++){
    const a=j*TAU/8+rand()*.4,u=Math.cos(a),v=Math.sin(a)*.51;
    const r=22+rand()*13;
    const path=[[-4,-3],[-4+u*14,v*14-2],[-6+u*19,v*19+1],[-4+u*r,v*r]];
    line(g,path,ink,5.5);line(g,below(path,-1),'#804039',3.8);line(g,below(path,-2),'#cd7d45',1.1);
    const [x,y]=path[2];
    line(g,[[x,y],[x+v*10,y+3],[x+v*17,y+3]],'#9b5733',2);
  }
  upright(g,plane,sign,-5,-1);
  const top=[[-13,-11],[-11,-16],[-3,-19],[6,-18],[13,-15],[12,-10],[4,-7],[-5,-8]];
  const wood=[[-21,5],[-11,-4],top[0],top[3],top[5],[14,-3],[21,1],[9,3],[4,6],[-5,5],[-11,9],[-10,3]];
  polygon(g,'#422130',wood);outline(g,wood,ink,2);
  for(const [x,y] of [[-11,1],[-7,4],[0,5],[5,3],[10,0]]){
    const path=[[x,-11],[x+1,-5],[x-1,y-3],[x*1.4,y]];
    line(g,path,ink,3.5);line(g,below(path,-1),'#9c553c',1.35);
  }
  polygon(g,'#7d3b31',top);outline(g,top,ink,2.1);
  line(g,top.slice(0,6),'#c97949',1.25);
  for(let j=0;j<3;j++)arc(g,-1,-13,10-3*j,4.8-j*1.5,.42,5.94,j%2?'#722624':'#f4954c',1.08);
  line(g,[[0,-13],[3,-11],[4,-7],[8,-3]],ink,2.2);
  g.restore();
  for(const [x,y] of [[-29,-5],[21,4],[29,1],[-18,11],[16,12]]){
    for(let i=0;i<4;i++){
      const u=x+(i-2)*4,v=y-5-rand()*8;
      polygon(g,i%2?'#93402e':'#c56e37',[[x-2,y],[u,v],[x+2,y]]);
      line(g,[[u,v],[x,y-3]],'#f7a74c',.76);
    }
  }
}

const beds=[clutch,comb,burrow,rootBed];
export function nest(g,rand,site){
  const {type}=site;
  g.lineJoin='round';
  ellipse(g,'#1f0e1c77',1,4,41,16);
  wash(g,0,3,52,25,'#120819db');
  for(let j=0;j<2;j++){
    if(j)beds[type](g,rand,site);
    for(let i=0;i<10;i++){
      const a=(i+rand())*.314+j*Math.PI;
      const r=35+rand()*11,u=Math.cos(a)*r,v=-Math.sin(a)*r*.46;
      if(rand()<.3)continue;
      shale(g,u,v,1.5+rand()*4.7,.6+rand()*1.66,false);
    }
  }
}

// On paved courts only loose husks, a few splinters and scorched scales
// lie above the stone. Keep the permanent seal carving readable.
export const fallenScales=[0,1].map(type=>smallSprite(62,19,20,g=>{
  const rand=randomFrom(type+2245);
  g.lineJoin='round';
  if(type)wing(g,-8,-2,.77,.91);
  for(let i=0;i<(type?4:8);i++){
    const x=rand()*40-20,y=rand()*18-9;
    const shape=[[x-3,y],[x-4,y-4],[x+2,y-2],[x+3,y+1],[x,y+1]];
    polygon(g,'#822923',shape);outline(g,shape,ink,1.3);
    line(g,shape.slice(1,3),i%2?gold:'#dd572e',1);
  }
},{density:2}));

// An iron ward, half-buried beside the guard's patrol. A broken gold
// collar and the last few links point back to its original fastening.
export const guardSeal=smallSprite(64,20,18,g=>{
  wash(g,2,2,29,12,'#100819cf');
  for(let j=0;j<6;j++){
    const x=13+j*3,y=2-j*1.85;
    arc(g,x,y,3.2,j%2?1:2.1,0,TAU,ink,2.2);
    arc(g,x,y-1,3.2,j%2?1:2.1,0,TAU,'#bc8045',1.1);
  }
  g.scale(1,.57);g.rotate(-.36);
  const shape=beveled(0,0,15,15,8);
  polygon(g,'#140e1d',below(shape,5));
  polygon(g,'#33202d',shape);outline(g,shape,ink,3);outline(g,shape,'#b0723d',1.6);
  const inset=beveled(0,0,12,12,7);
  polygon(g,'#5c2025',inset);outline(g,inset,gold,1);
  for(const s of [-1,1]){
    line(g,[[s*9,-5],[s*8,1],[s*2,6]],gold,1.5);
    diamond(g,s*9,-5,1.55,2.8,'#ffdd8c');
  }
  diamond(g,0,-1,5.3,9,'#b6623b');diamond(g,0,-1,3,6,'#461027');
},{density:2});
