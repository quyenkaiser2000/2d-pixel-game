import {drawAbyss} from './abyss-fx.js';
import {canvas,ellipse} from '../../engine/pixels.js';
import {crispFrame} from '../crisp-frame.js';
import {wash} from '../tong-mon/inlay-art.js';
import {basics,roster} from './enemies.js';

// Source rectangles and foot pivots. Attacking weapons extend past the normal cell.
const poses={
  'huyet-nga':[[0,0,620,585,304,532],[640,0,614,588,927,540],[0,645,614,609,305,1198],[633,687,621,560,990,1180]],
  'nhiep-hon':[[83,0,490,606,291,592],[680,0,537,610,886,598],[0,627,584,618,298,1225],[587,636,667,613,970,1217]],
  'thiet-giap':[[14,13,604,519,318,501],[639,0,615,560,939,514],[0,623,615,580,284,1150],[617,671,637,564,930,1141]],
  'do-hon':[[0,0,582,589,337,546],[630,0,602,592,955,545],[58,630,537,596,308,1187],[595,663,659,566,1000,1164]],
  'ma-quan':[[0,0,627,590,286,564],[627,0,627,593,906,562],[0,633,622,601,282,1195],[622,628,632,598,915,1195]]
};
// Four rows on the direction sheet. The original attack sheet supplies the
// forward diagonals. Anchor to the ground line, not to wings or flame trails.
const feet={
  'huyet-nga':[295,565,909,1225],
  'nhiep-hon':[295,599,922,1230],
  'thiet-giap':[283,591,903,1220],
  'do-hon':[290,602,908,1226],
  'ma-quan':[297,603,922,1233]
};
// One full cycle per pair of planted feet. Keep body lift and contacts
// on the same distance clock regardless of the frame rate.
const cycles={'huyet-nga':72,'nhiep-hon':96,'thiet-giap':66,'do-hon':76,'ma-quan':96};
function gait(m){return (m.stride/cycles[m.kind])%1;}
export function animationFrame(m){
  const dir=(Math.round(m.angle*4/Math.PI)+8)%8;
  const row=[1,4,0,4,1,3,2,3][dir];
  if(m.basic&&m.kind==='thiet-giap'&&row!==4){
    // Alternate the lead fist rather than reusing the two-handed ground slam.
    const punch=m.basic.progress>=.42&&m.basic.progress<.82;
    const col=punch?(m.hand>0?1:2):0;
    const mirror=col===2&&(row===1||row===3);
    return {row,col,flip:(dir===0||dir===7)!==mirror};
  }
  const walking=m.state==='move',leaping=m.kind==='huyet-nga'&&m.state==='cast'&&m.timer<=m.leap;
  const p=m.basic?.progress,release=basics[m.kind].ranged?.25:.47;
  const casting=(m.state==='cast'&&!leaping)||(p>=.08&&p<release);
  const hit=m.state==='hit'||leaping||(p>=release&&p<.81);
  const beat=Math.floor(gait(m)*4);
  let col=walking?[0,1,0,2][beat]:0;
  let flip=dir===0||dir===1||dir===7;
  if(row===4){
    // The original three-quarter sheet has only one extended stride.
    col=casting?2:hit?3:walking?beat%2:0;
  }else{
    const raised=m.kind==='do-hon'&&(row===1||row===3);
    if(casting)col=raised?3:1;
    if(hit&&raised)return {row:row===1?4:2,col:3,flip:row===3?!flip:flip};
    if(hit)col=3;
    // The second side and rear strides on these two sheets face right.
    if(col===2&&(row===1||row===3)&&['ma-quan','thiet-giap'].includes(m.kind))flip=!flip;
  }
  return {row,col,flip};
}

export function createEnemyArt(art){
  const cache=new Map();
  function sprite(id,row,col){
    const key=id+row+col;
    if(cache.has(key))return cache.get(key);
    const original=row===4,source=art[original?id:id+'-dirs'];
    const ax=Math.round((col+.5)*313.5);
    const x=Math.round(col*313.5),y=Math.round(row*313.5);
    const [sx,sy,w,h,cx,cy]=original?poses[id][col]:
      [x,y,Math.round((col+1)*313.5)-x,Math.round((row+1)*313.5)-y,ax,feet[id][row]];
    const scale=roster[id].size/(original?600:313.5);
    const image=canvas(Math.round(w*scale),Math.round(h*scale)),g=image.getContext('2d');
    g.imageSmoothingQuality='high';
    g.drawImage(source,sx,sy,w,h,0,0,image.width,image.height);
    crispFrame(g,image.width,image.height,.42);
    const frame={image,left:Math.round((sx-cx)*scale),top:Math.round((sy-cy)*scale)};
    cache.set(key,frame);return frame;
  }
  return function draw(g,m,time,reduced,label=true){
    const {kind,x,y,hp,maxHp,state}=m,spec=roster[kind];
    const t=reduced?0:time+m.id*.31,size=spec.size;
    const {row,col,flip}=animationFrame(m);
    const frame=sprite(kind,row,col);
    const hover=kind==='nhiep-hon'||spec.boss;
    const moving=state==='move',phase=gait(m)*Math.PI*2;
    const airborne=kind==='huyet-nga'&&state==='cast'&&m.timer<=m.leap;
    const bounce=kind==='huyet-nga'?5:kind==='thiet-giap'?2:3;
    const lift=reduced?0:hover?9+Math.sin(t*3)*4:
      airborne?10*Math.sin(Math.PI*m.timer/m.leap):
      moving?bounce*Math.cos(phase)**2:0;
    g.save();g.translate(x,y);
    if(state==='dead'){
      const fade=Math.max(0,m.timer/.35);
      if(spec.boss&&!reduced){
        const burst=1-fade;
        g.save();
        g.globalAlpha=Math.sin(burst*Math.PI);
        wash(g,0,-size*.45,size*.66,size*.55,'#cd61fbad');
        for(let i=0;i<56;i++){
          const a=i*2.4,r=size*(.12+burst*.68)*(.4+(i%9)/14);
          g.fillStyle=['#feeac8','#b66aff','#fe7b93'][i%3];
          g.fillRect(Math.round(r*Math.cos(a)),Math.round(r*Math.sin(a)*.73-size*(.42+.24*burst)),3,3+i%6);
        }
        g.restore();
      }
      g.globalAlpha=fade;
    }
    ellipse(g,'#0c081c8c',0,1,size*.35,size*.076);
    wash(g,0,-6,size*.57,size*.19,spec.color+(state==='cast'?'80':'37'));
    g.save();
    if(m.basic&&!reduced){
      const p=m.basic.progress;
      const lean=hover?0:p<.39?-5*Math.sin(p/.39*Math.PI):
        Math.min(22,size*.15)*Math.sin((p-.39)/.61*Math.PI);
      g.translate(Math.round(lean*Math.cos(m.angle)),Math.round(lean*Math.sin(m.angle)));
    }
    g.scale(flip?-1:1,1);
    if(moving&&!hover&&!reduced&&row!==4){
      const sway=(row===0||row===2)?2:1;
      g.translate(Math.round(sway*Math.sin(phase)),0);
    }
    g.drawImage(frame.image,frame.left,frame.top-Math.round(lift));
    if(m.flash>0){
      g.globalCompositeOperation='lighter';g.globalAlpha*=.5;
      g.drawImage(frame.image,frame.left,frame.top-Math.round(lift));
    }
    g.restore();
    if(hp>0){
      const w=spec.boss?170:spec.elite?130:64,top=-size-(hover?26:14);
      g.fillStyle=spec.elite||spec.boss?'#cca467':'#171224';g.fillRect(-w/2-1,top-1,w+2,8);
      g.fillStyle='#2a101c';g.fillRect(-w/2,top,w,6);
      g.fillStyle='#eb5a53';g.fillRect(-w/2+1,top+1,(w-2)*hp/maxHp,4);
      if(label&&(spec.boss||spec.elite||m.selected||state==='cast')){
        const title=state==='cast'?m.skill:spec.name;
        g.textAlign='center';g.font='bold '+(spec.boss?19:15)+'px serif';
        g.lineWidth=4;g.strokeStyle='#130d1d';g.strokeText(title,0,top-6);
        g.fillStyle=state==='cast'?spec.color:spec.boss?'#ffe2a0':'#ffecd1';g.fillText(title,0,top-6);
      }
    }
    g.restore();
  };
}

export function drawThreat(g,m,reduced){
  const impact=m.state==='hit',spec=roster[m.kind];
  const progress=impact?1:1-m.timer/m.duration;
  if(!reduced&&m.state==='cast'){
    for(const z of m.zones){
      const bolt=m.kind==='nhiep-hon',lord=spec.boss;
      if(!bolt&&!lord)break;
      const u=Math.max(0,1-m.timer/.44);
      if(!u)break;
      g.save();
      for(let i=8;i>=0;i--){
        const p=Math.max(0,u-i*.022);
        const x=bolt?m.x+(z.x-m.x)*p:z.x;
        const y=bolt?m.y-54+(z.y-m.y+54)*p-42*Math.sin(Math.PI*p):z.y-220*(1-p);
        g.globalAlpha=1-i*.105;
        wash(g,x,y,29,27,spec.color+'88');
        ellipse(g,spec.color,x,y,11-i,13-i);
        ellipse(g,'#fffbe5',x,y,6-i*.6,8-i*.6);
      }
      g.restore();
    }
  }
  for(const z of m.zones){
    g.save();g.translate(z.x,z.y);g.rotate(z.angle);
    g.beginPath();
    if(z.shape==='rush')g.rect(-15,-34,z.r+15,68);
    else if(z.shape==='fan'){
      const a=Math.acos(.26);
      g.moveTo(0,0);g.arc(0,0,z.r,-a,a);g.closePath();
    }else g.arc(0,0,z.r,0,Math.PI*2);
    g.fillStyle=spec.color+(impact?'65':'30');g.fill();
    g.strokeStyle=spec.color;g.lineWidth=2;g.stroke();g.clip();
    if(!reduced){
      g.strokeStyle='#ffe7c6a0';g.lineWidth=impact?5:2;
      if(z.shape==='rush')g.strokeRect(z.r*progress,-34,2,68);
      else{g.beginPath();g.arc(0,0,z.r*progress,0,Math.PI*2);g.stroke();}
      if(impact){
        const f=1-m.timer/m.recovery;
        g.globalAlpha=1-f;
        g.fillStyle=spec.color;
        for(let i=0;i<24;i++){
          const a=i*2.4,r=z.r*(.26+f*.74)*(1-i%4*.12);
          g.fillRect(Math.round(r*Math.cos(a)),Math.round(r*Math.sin(a)),5,9);
        }
      }
    }
    g.restore();
  }
  drawAbyss(g,m,reduced);
}
