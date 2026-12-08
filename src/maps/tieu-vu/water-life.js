import {canvas, pixel, polygon, randomFrom} from '../../engine/pixels.js';
import {spring} from './layout.js';

const turn = Math.PI * 2;
const lightFrameCount = 16;
const swimFrameCount = 12;

// Light pools share a moving refraction pattern, sampled at different phases and scales.
const clearWater = [
  {x:448, y:330, w:200, h:104, phase:.17},
  {x:814, y:464, w:142, h:77, phase:.71},
  {x:510, y:582, w:172, h:62, phase:.46}
];

function paintCaustics() {
  const w=92, h=46, columns=11, rows=8, random=randomFrom(39027);
  const seeds=Array.from({length:columns*rows}, (_,i)=>({
    x:i%columns+(random()-.5)*.64, y:Math.floor(i/columns)+(random()-.5)*.64,
    phase:random()*turn
  }));
  return Array.from({length:lightFrameCount}, (_,frame)=>{
    const art=canvas(w,h), g=art.getContext('2d');
    const texture=g.createImageData(w,h), phase=frame*turn/lightFrameCount;
    const points=seeds.map(p=>({
      x:p.x+.21*Math.cos(phase+p.phase),
      y:p.y+.18*Math.sin(phase+p.phase)
    }));
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const u=x/w, v=y/h;
      const edge=1-(u*2-1)**2-(v*2-1)**2;
      if(edge<=0) continue;
      const px=1+u*7.6+.23*Math.sin(v*14+u*7+phase);
      const py=1+v*4.8+.26*Math.sin(u*12-v*8-phase);
      const ix=Math.round(px), iy=Math.round(py);
      let near=Infinity, next=Infinity;
      for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) {
        const p=points[(iy+dy)*columns+ix+dx];
        const d=(px-p.x)**2+(py-p.y)**2;
        if(d<near) { next=near; near=d; }
        else if(d<next) next=d;
      }
      const focus=Math.max(0,1-(Math.sqrt(next)-Math.sqrt(near))*5.2);
      const light=.5+.5*Math.sin(u*10+v*8+Math.sin(v*9+phase));
      const i=(y*w+x)*4;
      texture.data[i]=182;
      texture.data[i+1]=243;
      texture.data[i+2]=196;
      texture.data[i+3]=focus*focus*edge*edge*(20+light*100);
    }
    g.putImageData(texture,0,0);
    return art;
  });
}

const koiColors = [
  {back:'#d8c9aa', side:'#abada0', red:'#d96840', flame:'#ee9660', fin:'#bac9b5'},
  {back:'#e29457', side:'#bb7f51', red:'#b9553b', flame:'#edd394', fin:'#d2ba8a'},
  {back:'#d3d6bc', side:'#8ea69e', red:'#cd7053', flame:'#ecb289', fin:'#acbfb1'}
];

// Draw at native pixel size. The tail bends first at the wrist, then fans out a beat later.
function paintKoi(colors, variant, phase) {
  const art=canvas(34,22), g=art.getContext('2d');
  g.translate(18,11);
  const wrist=Math.round(Math.sin(phase)*1.6);
  const tail=Math.round(Math.sin(phase-.65)*3);
  const fin=Math.round(Math.sin(phase+.6));
  const {back,side,red,flame}=colors;
  polygon(g,colors.fin,[[-8,wrist],[-12,tail-2],[-16,tail-5],[-15,tail-1],[-13,tail+1],[-15,tail+4],[-11,tail+3]]);
  pixel(g,-14,tail-3,2,1,'#d6d7b9');
  polygon(g,colors.fin,[[4,-2],[1,-6-fin],[-3,-6-fin],[-1,-2]]);
  polygon(g,side,[[3,2],[0,6-fin],[-3,6-fin],[-1,2]]);
  polygon(g,side,[[-11,wrist-1],[-7,-2],[0,-4],[6,-4],[10,-2],[11,0],[9,2],[4,4],[-1,4],[-7,2],[-11,wrist+1]]);
  polygon(g,back,[[-10,wrist],[-5,-2],[0,-4],[6,-3],[9,-2],[10,0],[8,2],[2,3],[-4,2]]);
  polygon(g,red,[[1,-3],[5,-3],[7,-1],[5,1],[2,2],[3,0],[0,-1]]);
  pixel(g,3,-3,3,1,flame);
  polygon(g,variant===2?'#53645f':red,[[-7,0],[-5,-2],[-2,-2],[-3,0],[-2,1],[-4,2]]);
  pixel(g,-1,1,2,1,'#819188');
  pixel(g,0,-3,2,1,'#ede0ba');
  pixel(g,7,-2,1,1,'#3f524e');
  pixel(g,8,1,1,1,'#51615a');
  pixel(g,9,-1,1,1,'#e9d1a4');
  return art;
}

// Fish on the same route keep company but round each turn at slightly different depths.
const schools = [
  {x:513,y:429,rx:100,ry:56,speed:.14,fish:[
    {phase:2.1,size:1.06,color:0,offset:0},{phase:2.42,size:.78,color:2,offset:9},
    {phase:2.68,size:.85,color:1,offset:-7}
  ]},
  {x:755,y:521,rx:91,ry:46,speed:-.115,fish:[
    {phase:.98,size:1,color:2,offset:0},{phase:1.37,size:.86,color:0,offset:6}
  ]}
];

// Inlaid petals on the stone under the spring, foreshortened in the water.
function paintSpringInlay() {
  const art=canvas(150,88), g=art.getContext('2d');
  g.translate(75,44);
  g.scale(1,.54);
  for(let i=0;i<8;i++) {
    g.rotate(turn/8);
    g.beginPath();
    g.moveTo(0,-10);
    g.bezierCurveTo(-7,-23,-16,-32,0,-54);
    g.bezierCurveTo(12,-36,11,-28,0,-10);
    g.fillStyle='#32797d';
    g.fill();
    g.lineWidth=3;
    g.strokeStyle='#164b59';
    g.stroke();
    g.beginPath();
    g.moveTo(-1,-14);
    g.quadraticCurveTo(-16,-34,0,-52);
    g.lineWidth=1.8;
    g.strokeStyle='#9bbdad';
    g.stroke();
    g.beginPath();
    g.arc(0,0,61,i%2===0?-.24:-.14,.23);
    g.strokeStyle='#77a9a4';
    g.stroke();
    pixel(g,-1,-63,2,3,'#dfce95');
  }
  return art;
}

export function createUnderwaterLife() {
  const light=paintCaustics();
  const inlay=paintSpringInlay();
  const koi=koiColors.map((colors,k)=>Array.from({length:swimFrameCount},
    (_,i)=>paintKoi(colors,k,i*turn/swimFrameCount)));
  return function drawWaterLife(g,time) {
    g.save();
    g.imageSmoothingEnabled=false;
    g.globalAlpha=.66+.08*Math.sin(time*.8);
    g.drawImage(inlay,spring.x-inlay.width/2,spring.y-inlay.height/2);
    g.globalAlpha=1;
    for(const lane of schools) for(const fish of lane.fish) {
      const a=time*lane.speed+fish.phase;
      const x=lane.x+Math.cos(a)*lane.rx;
      const y=lane.y+Math.sin(a)*(lane.ry+fish.offset)+Math.sin(a*2+.4)*9;
      const dx=-Math.sin(a)*lane.rx*lane.speed;
      const dy=(Math.cos(a)*(lane.ry+fish.offset)+18*Math.cos(a*2+.4))*lane.speed;
      const frame=Math.floor((time*(1.08+fish.size*.16)+fish.phase)%1*swimFrameCount);
      g.save();
      g.translate(x+3,y+5);
      g.rotate(Math.atan2(dy,dx));
      g.fillStyle='rgba(9,55,60,.24)';
      g.beginPath();
      g.ellipse(0,0,12*fish.size,3*fish.size,0,0,turn);
      g.fill();
      g.restore();
      g.save();
      g.translate(x,y);
      g.rotate(Math.atan2(dy,dx));
      g.scale(fish.size,fish.size);
      g.globalAlpha=.76+.09*Math.cos(a);
      g.drawImage(koi[fish.color][frame],-18,-11);
      g.restore();
    }
    for(const patch of clearWater) {
      const t=((time*.14+patch.phase)%1)*lightFrameCount;
      const index=Math.floor(t), blend=t-index;
      const x=patch.x-patch.w/2, y=patch.y-patch.h/2;
      g.globalAlpha=1-blend;
      g.drawImage(light[index],x,y,patch.w,patch.h);
      g.globalAlpha=blend;
      g.drawImage(light[(index+1)%lightFrameCount],x,y,patch.w,patch.h);
    }
    g.restore();
  };
}
