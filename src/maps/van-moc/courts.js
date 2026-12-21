import {smallSprite} from '../tong-mon/static-sprite.js';
import {polygon} from '../../engine/pixels.js';
import {drawStill,fontKey} from '../../engine/art-cache.js';
import {gameFont} from '../../engine/game-font.js';
import {graphics} from '../../engine/graphics.js';
import {beveled,contour,diamond,outline,wash} from '../tong-mon/inlay-art.js';
import {jewel,mirrored,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {courtGardenLayers} from '../tong-mon/court-gardens.js';
import {gardens} from '../tong-mon/plaza-layout.js';
import {beds,lampPower} from './landmarks.js';
import {spawn} from './layout.js';
import {drawWoodCourt} from './leaf-seal.js';

const planting=beds.map(({model})=>smallSprite(218,68,62,g=>{
  const {x,y,w,h}=gardens[model];
  g.translate(-x-w/2,-y-h/2);
  courtGardenLayers[model].paint(g);
}));
export function drawCourts(g,b,t=0,reduced=false){
  const [cx,cy]=spawn;
  if(cx<b.x-300||cx>b.x+b.width+300||cy<b.y-176||cy>b.y+b.height+156)return;
  drawWoodCourt(g,cx,cy,t,reduced);
  for(const [i,{x,y,scale}] of beds.entries()){
    g.save();g.translate(x,y);g.scale(scale,scale);
    planting[i](g,0,0);g.restore();
  }
}

const ink='#14282e',gold='#e1b366',ivory='#fff5c2',jade='#88ffbc';
const stone=['#526357','#7c8e71','#324549','#899474','#eadeae'];
const enamel=['#224943','#3f7460','#183439','#396556','#a6cf89'];
const bronze=['#895936','#cc9055','#674537',gold,ivory];
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);

// A seed of amber inside a bronze calyx. Draw the far leaves first so the
// inner light is cradled by the near leaves rather than painted onto them.
function calyx(g,far){
  mirrored(g,side=>{
    const p=far?[[5,-37],[10,-53],[16,-60],[15,-48],[12,-40]]:
      [[0,-33],[3,-41],[10,-44],[19,-52],[16,-41],[10,-35]];
    polygon(g,side>0?'#226554':'#45865f',p);
    polygon(g,side>0?'#194840':'#235442',[p[0],p[far?2:3],...p.slice(far?3:4)]);
    outline(g,p,ink,3.3);outline(g,p,side>0?'#ca8c4e':gold,1.3);
    line(g,far?[[8,-40],[14,-55]]:[[3,-36],[11,-40],[16,-47]],'#b8d690');
  });
}
const lantern=lit=>smallSprite(64,94,15,g=>{
  const gem=lit?jade:'#34484a';
  g.lineJoin='round';
  wash(g,3,0,26,11,'#0a1b23d3');
  stoneCourse(g,0,15,13,6,0,4,stone);
  stoneCourse(g,0,13,11,5,4,7,enamel);
  stoneCourse(g,0,11,10,4,7,9,bronze);
  stoneCourse(g,0,8,8,4,9,33,enamel);
  const inset=beveled(0,-16,4.5,10,2.4);
  polygon(g,ink,inset);outline(g,inset,'#758b6b');
  line(g,[[-7,-28],[-7,-9]],'#bac188');
  line(g,[[7,-28],[7,-9]],'#496d57');
  jewel(g,0,-16,3.3,7,gem);
  stoneCourse(g,0,10,10,5,30,33,bronze);
  stoneCourse(g,0,13,11,6,33,37,enamel);
  calyx(g,true);
  const light=g.createLinearGradient(-12,0,12,0);
  const glass=lit?['#87502a','#ffb947',ivory,'#ed9e35','#93462b']:
    ['#172b31','#476258','#263c3a','#1e3031','#14242a'];
  for(const [i,t] of [0,.28,.56,.8,1].entries())light.addColorStop(t,glass[i]);
  const globe=[[0,-70],[8,-67],[12,-57],[10,-45],[0,-37],[-10,-45],[-12,-57],[-8,-67]];
  polygon(g,light,globe);outline(g,globe,ink,2);
  mirrored(g,()=>{
    const rib=[[5,-67],[8,-57],[6,-44],[2,-39]];
    line(g,rib,lit?'#874623':ink,2.3);line(g,rib,lit?gold:'#92734f',1);
  });
  diamond(g,0,-54,4.5,11,lit?'#fffed0':ink);
  if(!lit)polygon(g,'#577169',[[0,-63],[-3.5,-54],[0,-49]]);
  calyx(g,false);jewel(g,0,-36,4.2,5.2,gem);
  stoneCourse(g,0,13,10,5,66,69,bronze);
  // The curved lower eave exposes a sliver of the copper soffit.
  const roof=[[-17,-73],[-9,-72],[0,-81],[9,-72],[17,-73],[12,-67],[0,-63],[-12,-67]];
  polygon(g,enamel[0],roof);outline(g,roof,ink,2);
  polygon(g,'#44826b',[roof[0],roof[1],roof[2],roof[6],roof[7]]);
  const eave=[[-17,-73],[-14,-68],[-6,-65],[0,-64],[6,-65],[14,-68],[17,-73]];
  for(const [x,y] of eave.slice(1,-1)){
    line(g,[[0,-79],[x*.5,-71],[x,y]],ink,2);
    line(g,[[0,-79],[x*.5-.5,-71],[x-.5,y]],x>0?'#558466':'#85ad7e');
  }
  contour(g,eave);
  g.strokeStyle=ink;g.lineWidth=3.5;g.stroke();
  g.strokeStyle=gold;g.lineWidth=1.6;g.stroke();
  line(g,[[-14,-69],[-7,-66],[-4,-65.5]],ivory);
  jewel(g,0,-80,3.7,6,gem);
});
const lamp=lantern(true),unlit=lantern(false);
const glow=smallSprite(92,46,46,g=>{
  wash(g,0,0,45,44,'#ffc86385');
  wash(g,0,0,18,25,'#ffa1339c');
},{density:2});

const font=gameFont(12);
function sign(g,text){
  g.font=font;g.lineJoin='round';
  const w=Math.ceil(g.measureText(text).width*.5)+15;
  wash(g,3,1,18,7,'#102019c9');
  stoneCourse(g,0,10,9,4,0,4,stone);
  stoneCourse(g,0,5,5,2,4,24,bronze);
  stoneCourse(g,0,7,6,3,8,11,enamel);
  const face=beveled(0,-29,w,13,6);
  polygon(g,'#67412a',face.map(([x,y])=>[x,y+3]));
  polygon(g,'#163c39',face);outline(g,face,ink,3);outline(g,face,gold,1.3);
  line(g,[face[7],face[0],face[1]],ivory);
  mirrored(g,()=>{
    jewel(g,w-6,-29,3,5,jade);
    line(g,[[w-9,-37],[w-16,-37],[w-18,-39]],'#bab983');
    line(g,[[w-9,-21],[w-16,-21],[w-18,-19]],'#819368');
  });
  g.textAlign='center';g.textBaseline='alphabetic';
  g.fillStyle='#091a20';g.fillText(text,0,-23);
  g.fillStyle=ivory;g.fillText(text,0,-25);
}

export function drawFixture(g,p,t,reduced,age=0){
  const {x,y,kind}=p;
  if(kind==='sign'){
    g.save();g.translate(x,y);
    drawStill(g,p,{left:-90,top:-50,width:180,height:62},ctx=>sign(ctx,p.text),fontKey(font));
    g.restore();
  }else if(kind==='lamp'){
    const power=lampPower(p,age);
    if(power<1)unlit(g,x,y);
    if(!power)return true;
    g.save();
    g.globalAlpha*=power;
    lamp(g,x,y);
    if(graphics.light){
      g.globalCompositeOperation='lighter';
      g.globalAlpha*=reduced?.55:.55+.11*Math.sin(1.7*t+x+y);
      glow(g,x,y-54);
    }
    g.restore();
  }else return false;
  return true;
}
