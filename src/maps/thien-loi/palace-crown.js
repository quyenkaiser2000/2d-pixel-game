import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,contour,diamond,outline,wash,TAU} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

const ink='#1a1c4a',indigo='#35397a',azure='#6db2f1',light='#a6e1ff',gold='#ffd391';
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
function brush(g,p,c,w=1){
  contour(g,p);
  g.strokeStyle=c;g.lineWidth=w;g.stroke();
}

// Tail to neck, measured relative to the aureole. Follow the local normal
// so the ventral plates turn with the spine, including the returning coil.
const knots=[
  [-372,-96,0],[-386,-39,7],[-351,-17,10],[-312,-57,14],
  [-260,-89,15],[-222,-39,17],[-252,28,19],[-184,80,19],
  [-31,72,22],[132,14,22],[229,13,23],[319,-23,23],
  [312,-90,22],[264,-116,20],[224,-95,17]
];
function spine(t){
  const i=Math.min(knots.length-2,Math.floor(t));
  const f=t-i;
  return knots[i].map((b,k)=>{
    const a=knots[Math.max(i-1,0)][k],c=knots[i+1][k],d=knots[Math.min(knots.length-1,i+2)][k];
    return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
  });
}
function skin(t,d){
  const [x,y,r]=spine(t),[u,v]=spine(t+.001),s=-d*r/Math.hypot(u-x,v-y);
  return [x+(v-y)*s,y-(u-x)*s];
}
function coils(g,start,end){
  const samples=Array.from({length:(end-start)*20+1},(_,i)=>start+i*.05);
  function band(a,b,color){
    polygon(g,color,samples.map(t=>skin(t,a)).concat(samples.map(t=>skin(t,b)).reverse()));
  }
  for(let i=4;i<samples.length-2;i+=2){
    const t=samples[i];
    polygon(g,'#899de8', [skin(t,-.9),skin(t-.13,-1.38),skin(t+.13,-.9)]);
  }
  band(-1.08,1.04,ink);
  band(-.89,.91,indigo);
  band(-.77,.69,'#485ba6');
  band(.33,.9,'#a99ad6');
  for(let i=0;i<samples.length-2;i+=2){
    const t=samples[i];
    line(g,[skin(t,.35),skin(t+.04,.59),skin(t+.05,.94)],ink,1.2);
    brush(g,[skin(t,-.65),skin(t+.055,-.23),skin(t,.12)],'#26295d',1.4);
    brush(g,[skin(t+.024,-.65),skin(t+.079,-.23),skin(t+.024,.12)],'#a0cdff9e');
  }
  band(-.91,-.82,azure);
  band(.84,.91,light);
}
function head(g){
  g.save();g.translate(212,-95);
  const mane=[
    [[4,-19],[22,-44],[58,-57],[86,-46],[112,-62]],
    [[-2,-12],[18,-31],[47,-51],[76,-41],[93,-48]],
    [[6,-10],[54,-37],[72,-33],[113,-50],[126,-49]],
    [[13,-8],[35,-28],[83,-18],[110,-27]],
    [[8,-3],[24,-17],[70,-4],[92,-14]],
    [[12,1],[39,-5],[57,8],[77,4]],
    [[-3,9],[30,-1],[38,13],[68,12]],
    [[-9,4],[7,12],[34,14],[51,32]]
  ];
  for(const p of mane){
    const q=p.map(([x,y],i)=>[x-4,y+13-i*3]);
    contour(g,p.concat(q.reverse()),true,.23);
    g.fillStyle='#796eb6';g.fill();g.strokeStyle=ink;g.lineWidth=1.7;g.stroke();
    brush(g,p,light,2);
  }
  for(const [x,y] of [[-19,-6],[1,0]]){
    const horn=[[x,y],[x+10,y-28],[x+24,y-39],[x+26,y-53],[x+33,y-63],
      [x+31,y-44],[x+49,y-58],[x+58,y-75],[x+56,y-54],[x+41,y-39],[x+21,y-24],[x+13,y]];
    polygon(g,'#cf8857',horn);outline(g,horn,ink,2);
    line(g,horn.slice(1,8),gold,2.5);
  }
  const muzzle=[[-48,9],[-42,3],[-34,4],[-21,-11],[-28,-17],[-11,-16],[5,-29],
    [1,-17],[24,-23],[12,-7],[29,-8],[8,1],[19,7],[4,6],[-17,17],[-34,22],[-39,18],
    [-16,11],[-13,6],[-29,12],[-43,16]];
  polygon(g,indigo,muzzle);outline(g,muzzle,ink,3);line(g,muzzle,azure,1.4);
  polygon(g,ink,[[-29,2],[-20,-8],[-4,-11],[-17,1]]);
  line(g,[[-26,-2],[-13,-8],[-4,-9]],light,2);
  diamond(g,-19,-3,6,2.5,'#ffbe66');diamond(g,-20,-3,1.5,2.6,'#fffde6');
  line(g,[[-43,8],[-38,7]],ink,2.6);
  polygon(g,light,[[-35,12],[-29,10],[-32,17]]);
  brush(g,[[-37,7],[-71,16],[-79,41],[-59,56],[-64,66]],light,1.6);
  brush(g,[[-35,7],[-51,4],[-64,-13],[-87,-16],[-93,-8]],light,1.5);
  brush(g,[[-19,18],[-11,31],[15,24],[36,39]],light,2);
  g.restore();
}

const mural=smallSprite(824,601,0,g=>{
  g.translate(0,-395);g.lineJoin=g.lineCap='round';
  coils(g,0,8);
  wash(g,0,0,194,200,'#7964f489');
  for(const [radius,c,lineWidth] of [[172,ink,11],[177,gold,1.5],[169,'#ce9a60',1.5],[158,light,1]])
    arc(g,0,0,radius,radius,0,TAU,c,lineWidth);
  g.save();
  for(let i=0;i<72;i++){
    g.rotate(TAU/72);
    diamond(g,173,0,i%6?2:9,i%6?1:5,gold);
    if(!(i%6)){
      diamond(g,173,0,6,3,indigo);
      diamond(g,173,0,3,1.4,light);
    }
    if(i%3===0)arc(g,0,0,149,149,.05,.14,azure,2);
  }
  g.restore();
  coils(g,8,14);
  head(g);
},{density:1.5});
const corona=smallSprite(380,200,200,g=>{
  const rand=randomFrom(902);
  for(let i=0;i<6;i++){
    const p=[];
    for(let j=0;j<=28;j++){
      const a=TAU/6*(i+j/28),r=162+rand()*10;
      p.push([r*Math.cos(a),r*Math.sin(a)]);
    }
    line(g,p,'#844bff4c',8);line(g,p,'#68bdff9a',3);line(g,p,'#d8fbff',1.3);
  }
},{density:1.5});
export function drawCrown(g,x,y,t,reduced,open,cleared){
  g.save();g.translate(x,y);
  g.globalAlpha*=cleared?.23:open?.91:.54;
  mural(g,0,0);
  if(graphics.light&&!cleared){
    const phase=reduced?0:t;
    g.globalCompositeOperation='lighter';
    wash(g,193,-493,29,17,'#ffa457a6');
    if(open){
      const beat=.5+.5*Math.cos(phase*2);
      wash(g,0,-521,96,88,'#835dff80');
      ellipse(g,'#def5ff',193,-493,2,1);
      g.translate(0,-395);g.rotate(phase*.19);
      g.globalAlpha*=.35+.46*beat;
      corona(g,0,0);
    }
  }
  g.restore();
}
