import {enemyImage,enemyRect,enemyPose} from '../../characters/enemy-motion.js';
import {drawStunMark} from '../../effects/stun-mark.js';
import {drawImpactDust} from '../../effects/impact-art.js';
import {createHuntReactions,drawHuntHit,huntFlash,huntRecoil} from '../hunt-reactions.js';
import {walkFrame} from './locomotion.js';
import {drawAbyss} from './abyss-fx.js';
import {canvas,ellipse} from '../../engine/pixels.js';
import {crispFrame} from '../crisp-frame.js';
import {wash} from '../tong-mon/inlay-art.js';
import {animationFrame,bodyMotion,drawMotionAccents,gait} from './enemy-motion.js';
export {animationFrame} from './enemy-motion.js';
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
export function createEnemyArt(art){
  const cache=new Map(),hits=createHuntReactions();
  // Cache one raster per pose. Wait for wheel zoom to settle before
  // rebuilding; the 75 units in a wave share the same few frames.
  let density,pending,changed;
  function sprite(id,row,col,ratio,time,travel){
    density??=ratio;
    if(Math.abs(ratio-density)>.025){
      if(!pending||Math.abs(ratio-pending)>.012){pending=ratio;changed=time;}
      else if(time-changed>.14){density=ratio;pending=undefined;cache.clear();}
    }else pending=undefined;
    const key=id+row+col+(travel?'w':'');
    if(cache.has(key))return cache.get(key);
    const walk=travel?walkFrame(id,row,col):null;
    const original=row===4,source=art[walk?.sheet??(original?id:id+'-dirs')];
    const ax=Math.round((col+.5)*313.5);
    const x=Math.round(col*313.5),y=Math.round(row*313.5);
    const [sx,sy,w,h,cx,cy]=walk?.rect??(original?poses[id][col]:
      [x,y,Math.round((col+1)*313.5)-x,Math.round((row+1)*313.5)-y,ax,feet[id][row]]);
    const scale=roster[id].size/(walk?.size??(original?600:313.5));
    const raster=Math.min(1,scale*density);
    const image=canvas(Math.round(w*raster),Math.round(h*raster)),g=image.getContext('2d');
    g.imageSmoothingQuality='high';
    g.drawImage(source,sx,sy,w,h,0,0,image.width,image.height);
    // The general carries the axe on one side. Swap the leading boot
    // below the belt/cape on the return step without flipping the weapon.
    if(walk&&id==='do-hon'&&col>=3&&(row===0||row===2)){
      const axis=Math.round((cx-sx)*image.width/w);
      const half=Math.round(61*image.width/w);
      const line=Math.round(((row===0?468:797)-sy)*image.height/h);
      g.save();
      g.beginPath();g.rect(axis-half,line,half*2,image.height-line);g.clip();
      g.clearRect(0,0,image.width,image.height);
      g.translate(axis*2,0);g.scale(-1,1);
      g.drawImage(source,sx,sy,w,h,0,0,image.width,image.height);
      g.restore();
    }
    crispFrame(g,image.width,image.height,raster<.65 ? .98 : .68);
    const frame={image,left:(sx-cx)*scale,top:(sy-cy)*scale,w:w*scale,h:h*scale};
    cache.set(key,frame);return frame;
  }
  return function draw(g,m,time,reduced,label=true,hero){
    const {kind,x,y,hp,maxHp,state}=m,spec=roster[kind];
    const t=reduced?0:time+m.id*.31,size=spec.size;
    const {row,col,flip,travel}=animationFrame(m);
    const transform=g.getTransform(),ratio=transform.a;
    const motion=enemyImage(kind);
    const frame=motion?null:sprite(kind,row,col,ratio,time,travel);
    const hover=kind==='nhiep-hon'||spec.boss;
    const offset=bodyMotion(m,t,reduced);
    // Trận đông người: chỉ tính hướng theo mình khi mình đứng gần, còn lại lấy ngược hướng quái đang nhìn.
    const now=performance.now(),near=hero&&Math.hypot(hero.x-x,hero.y-y)<240?hero:undefined,last=near?.lastImpact;
    const struck=hits.read({id:m.unit??m.id,x,y,hp,maxHp,dx:Math.cos(m.angle),dy:Math.sin(m.angle)},near,now,
      {boss:spec.boss,elite:spec.elite,critical:Boolean(last?.critical&&now-last.at<130)});
    const hitAge=struck?now-struck.at:-1,recoil=struck?huntRecoil(struck,hitAge,reduced):undefined;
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
    const contact=hover?0.8:1-Math.max(0,-offset.y)*.015;
    ellipse(g,'#0c081c8c',0,1,size*.35*contact,size*.076*contact);
    if(struck?.heavy&&!spec.boss&&!reduced)drawImpactDust(g,0,3,hitAge,1);
    if(!reduced)drawMotionAccents(g,m,size,spec.color,offset);
    wash(g,0,-6,size*.57,size*.19,spec.color+(state==='cast'?'80':'37'));
    g.save();
    // Align the two edges to device pixels even on fractional camera zoom.
    const dx=Math.round(transform.e+(x+offset.x+(recoil?.x??0))*ratio);
    const dy=Math.round(transform.f+(y+offset.y+(recoil?.y??0)-(recoil?.lift??0))*ratio);
    const mirror=motion?Math.cos(m.angle)<0:flip;
    g.setTransform(mirror?-1:1,0,0,1,dx,dy);
    g.imageSmoothingEnabled=false;
    let paint;
    if(motion){
      const impact=basics[kind].ranged ? .30 : .65;
      const windup=m.basic?m.basic.progress/impact:state==='cast'?1-m.timer/m.duration:undefined;
      let pose=enemyPose(kind,time*1000,{
        reduced,moving:state==='move',skill:m.basic?0:1,
        windup:m.basic&&windup>=1?undefined:windup,
        release:m.basic?(m.basic.progress-impact)*basics[kind].cycle*1000:
          state==='hit'?(m.recovery-m.timer)*1000:undefined,
        fallen:state==='dead'?(.35-m.timer)*1000:undefined,stunned:m.stun>0,hit:hitAge
      });
      // Front, forward diagonal, rear diagonal and back follow the side strips.
      const dir=(Math.round(m.angle*4/Math.PI)+8)%8;
      const facing=[-1,1,0,1,-1,2,3,2][dir];
      if(state==='move' && !m.basic && !m.stun && pose<3 && !reduced)pose=[0,1,2,1][Math.floor(gait(m)*4)]??0;
      if(facing>=0 && pose<15){
        const col=pose<3?pose:pose>=12?pose-12:pose<8||pose===9||pose===10?3:pose===8?4:5;
        pose=18+6*facing+col;
      }
      const rect=enemyRect(motion,pose,size*ratio);
      paint=()=>g.drawImage(motion,...rect);
    }else{
      const left=Math.round(frame.left*ratio),top=Math.round(frame.top*ratio);
      const w=Math.round(frame.w*ratio),h=Math.round(frame.h*ratio);
      paint=()=>g.drawImage(frame.image,left,top,w,h);
    }
    paint();
    const bright=Math.max(m.flash>0?.38:0,struck?huntFlash(struck,hitAge):0);
    if(bright>.04){
      g.globalCompositeOperation='lighter';g.globalAlpha*=bright;
      paint();
    }
    g.restore();
    if(struck&&!reduced)drawHuntHit(g,struck,hitAge,-struck.axis.x*size*.12,-size*.42-struck.axis.y*size*.1,spec.boss?1.5:1);
    if(hp>0&&m.stun>0)drawStunMark(g,0,-size-(hover?20:6),time*1000,size*.4);
    if(hp>0){
      const w=spec.boss?170:spec.elite?130:64,top=-size-(spec.boss?43:hover?32:18);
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
