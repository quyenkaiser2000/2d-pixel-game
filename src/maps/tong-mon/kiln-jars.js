import {canvas,ellipse,polygon} from '../../engine/pixels.js';
import {arc,diamond,outline} from './inlay-art.js';
import {kilnTableHeight} from './kiln-terrace.js';

const ink='#192d2c',gold='#d9ac66',rim='#ffe5a4';
const celadon=['#427575','#90cbb5','#e4f2d0','#96c5a9','#417572','#284f4b'];
const amber=['#6d3825','#be6737','#f4b465','#c66e35','#7d3923','#502920'];
const pine=['#143235','#296967','#53a893','#226456','#15383a','#112c2f'];
const porcelain=['#57636b','#c4c8b6','#fff7d9','#dcd9bd','#8eaa9e','#536868'];

function glaze(g,r,colors) {
  const grad=g.createLinearGradient(-r,0,r,0);
  [0,.12,.31,.49,.82,1].forEach((stop,k)=>grad.addColorStop(stop,colors[k]));
  return grad;
}

// A jar is turned about its vertical axis. The upper shoulder, the
// foot and the open mouth are seen from the same angle as the furnace.
function jar(g,{r,neck,lip,colors,stopper,kind}) {
  ellipse(g,'#13232255',3,1,r+2,r*.41);
  ellipse(g,'#152d2db3',.9,.5,r*.84,r*.32);
  ellipse(g,ink,0,0,r*.62,r*.28);
  ellipse(g,'#846348',0,-1,r*.61,r*.26);
  const h=-neck,paint=glaze(g,r,colors);
  g.beginPath();
  g.moveTo(-lip*.79,neck);
  g.bezierCurveTo(-lip*.7,neck+h*.27,-r,neck+h*.21,-r,neck+h*.54);
  g.bezierCurveTo(-r,-h*.14,-r*.64,1,0,.35);
  g.bezierCurveTo(r*.64,1,r,-h*.14,r,neck+h*.54);
  g.bezierCurveTo(r,neck+h*.21,lip*.7,neck+h*.27,lip*.79,neck);
  g.closePath();
  g.lineWidth=1.5;g.strokeStyle=ink;g.stroke();
  g.fillStyle=paint;g.fill();
  g.save();
  g.clip();
  const shade=g.createLinearGradient(0,neck,0,0);
  shade.addColorStop(0,'#17232690');
  shade.addColorStop(.4,'#17363c00');
  shade.addColorStop(1,'#10192399');
  g.fillStyle=shade;g.fillRect(-r,neck,2*r,h+1);
  arc(g,0,-h*.39,r,r*.41,.04,3.10,kind===3?'#245775':ink,1.8);
  arc(g,0,-h*.39,r,r*.41,.04,3.10,kind===3?'#95b4b8':gold,.68);
  arc(g,0,-h*.68,r*.95,r*.41,0,3.14,kind===3?'#315e82':gold,.85);
  if(kind===0) {
    // Painted stems follow the belly below the neck of the celadon bottle.
    for(const s of [-1,1]) {
      outline(g,[[0,-4],[s*3,-6],[s*4,-9],[s*6,-10]],'#315e4b',.82,false);
      polygon(g,'#3a725d',[[s*2,-5.5],[s*4,-5.5],[s*6,-7.5],[s*4,-7]]);
    }
  }
  if(kind===3) {
    for(const s of [-1,1]) {
      polygon(g,'#275279',[[0,-3],[s*2,-6],[s*5,-7],[s*4,-4]]);
      diamond(g,s*5,-4,1,1.6,'#37758b');
    }
  }
  ellipse(g,'#fff9dcbb',-r*.54,-h*.53,.85,1.55);
  ellipse(g,'#ffffff9d',-r*.36,-h*.61,.67,.64);
  g.restore();
  ellipse(g,ink,0,neck+1,lip+.65,lip*.45+.55);
  ellipse(g,paint,0,neck,lip+.5,lip*.46+.35);
  arc(g,0,neck,lip+.3,lip*.46,.36,3,rim,.78);
  ellipse(g,'#1c2827',0,neck,lip*.77,lip*.32);
  if(stopper) {
    const a=lip*.78;
    g.fillStyle='#663520';g.fillRect(-a,neck-2,a*2,2.5);
    ellipse(g,'#4e3424',0,neck-2,a+.35,a*.46+.42);
    ellipse(g,'#db9b56',0,neck-2,a,a*.44);
    arc(g,0,neck-2,a,a*.44,3,5.2,rim,.6);
    arc(g,0,neck-2,a*.65,a*.25,0,3.9,'#ad6930',.6);
    const tie=kind===1?'#204c4b':'#9d3627';
    arc(g,0,neck+2,lip,lip*.4,0,Math.PI,tie,1.55);
    const end=neck+3;
    if(kind===0) {
      for(const side of [-1,1]) {
        outline(g,[[0,end],[side*3,end-1],[side*4,end+1],[side*2,end+1.4],[0,end]],tie,1,false);
        outline(g,[[0,end],[side*1.7,end+1],[side*2.6,end+4.6]],tie,1.1,false);
      }
      diamond(g,0,end,1.45,1.7,gold);
      return;
    }
    if(kind===1) {
      for(const s of [-1,1]) {
        ellipse(g,ink,s*7.1,-11.5,2,2.8);
        arc(g,s*7.1,-11.5,1.6,2.4,0,Math.PI*2,gold,.9);
      }
    }
    outline(g,[[0,end],[2,end+3],[1,end+6]],tie,1.55,false);
    diamond(g,0,end,1.6,1.1,rim);
    polygon(g,'#f4d59a',[[-1.5,end+1],[1,end+1],[1.7,end+6],[-1,end+5]]);
    outline(g,[[0,end+2],[.5,end+4]],'#9a3821',.83,false);
  } else {
    ellipse(g,'#323e32',0,neck+.38,lip*.64,lip*.22);
    arc(g,0,neck,lip*.74,lip*.36,3.2,5.8,'#547169',.64);
  }
}

const pots=[
  {dx:-44,dy:-7,r:8.3,neck:-20,lip:3.9,colors:celadon,stopper:true},
  {dx:44,dy:-7,r:8.7,neck:-17,lip:5.3,colors:amber,stopper:true},
  {dx:-36,dy:6,r:7,neck:-11,lip:4.4,colors:pine,stopper:true},
  {dx:36,dy:6,r:6.7,neck:-12,lip:4,colors:porcelain}
];

export function kilnJars({x,y}) {
  return pots.map((pot,kind)=>{
    const w=32,h=42,scale=3;
    const image=canvas(w*scale,h*scale),g=image.getContext('2d');
    g.scale(scale,scale);
    g.translate(w/2,h-kilnTableHeight);
    jar(g,{...pot,kind});
    return {type:'kiln-jar',x:x+pot.dx,y:y+pot.dy,w,h,anchor:0,image};
  });
}
