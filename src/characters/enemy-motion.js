import {enemyStrips} from './enemy-strips.js';

const cache=new Map();
const bosses=new Set([
  'hac-giao','loi-long','kiem-y','hoa-quy','xa-quan','tran-linh','kiem-khoi','ma-quan',
  'thien-loi-su','thu-mo-tuong','dong-bang-mach-mini-0','dia-hoa-ho-phap','trung-chua',
  'han-linh-tuong','doc-dang-vuong'
]);
const elites=new Set([
  'do-hon','truc-nha-tran-gio','tuyet-dinh-tinh-anh','lien-dam-yeu-ngu','sa-giap-thu-linh',
  'dung-nham-hoa-tich','dong-bang-mach-elite-0','dong-bang-mach-elite-1','thu-ve',
  'hoa-ve','loi-ve','kiem-no'
]);
const directional=new Set(['huyet-nga','nhiep-hon','thiet-giap','do-hon','ma-quan']);

// Sequential square cells, six across. The four additional Trấn Uyên angles
// each carry a full gait and both attacks. All angles share the final collapse.
function clips(key,slots){
  const boss=bosses.has(key), strong=boss||elites.has(key);
  let cursor=0;
  const take=n=>Array.from({length:n},()=>cursor++);
  const idle=take(boss?6:4),walk=take(strong?8:6),basic=take(boss?8:6);
  const fall=take(strong?6:4);
  const attacks=[basic];
  for(let i=1;i<=Math.max(...slots);i++) attacks.push(take(strong?8:6));
  const angles=[];
  if(directional.has(key)){
    for(let d=0;d<4;d++){
      const poses=take(15);
      const [a,b,c,wind,hit,spell,x,y,z,u,v,rest,draw,extend,returning]=poses;
      const step=strong?[a,x,b,y,c,z,u,v]:[a,x,b,y,c,z];
      const ready=boss?[a,x,b,rest,c,y]:[a,b,rest,c];
      const strike=strong?[a,draw,b,wind,hit,extend,returning,rest]:[draw,b,wind,hit,extend,returning];
      const cast=strong?[rest,draw,c,wind,spell,extend,returning,a]:[draw,c,wind,spell,extend,returning];
      angles.push({walk:step,idle:ready,attacks:[strike,strike,cast]});
    }
  }
  return {idle,walk,basic,fall,attacks,angles,count:cursor};
}
export const enemyClips=Object.fromEntries(Object.entries(enemyStrips).map(([k,s])=>[k,clips(k,s)]));
export const huntArtKey=species=>species.id==='dong-bang-mach-normal-1'?'bang-tam':species.skin??species.id;

export function enemyImage(key) {
  if(!Object.hasOwn(enemyStrips,key) || typeof Image==='undefined') return;
  let image=cache.get(key);
  if(!image){
    // Keep the previous sprite as a fallback on a failed download.
    image=new Image();
    image.src=new URL('../../assets/enemies/'+key+'.webp?v=2',import.meta.url).href;
    cache.set(key,image);
  }
  if(image.naturalWidth) return image;
}

// The release starts on the damage event. Sample the simulation clock directly
// so a dropped render frame never delays a strike.
export function enemyPose(key,now,{
  moving=false,reduced=false,windup,release,recovery=300,skill=0,fallen,hit,
  stunned=false,direction=-1,stride
}={}){
  const clips=enemyClips[key],{idle,walk,attacks}=clips.angles[direction]??clips;
  const {fall}=clips;
  if(fallen!=null) return fall[Math.max(0,Math.min(fall.length-1,Math.floor(fallen/55)))];
  if(stunned) return fall[1];
  const frames=attacks[enemyStrips[key][skill]??0];
  const contact=frames.length/2;
  if(windup!=null){
    const progress=Math.max(0,Math.min(1,windup));
    return frames[Math.min(contact-1,Math.floor(progress*contact))];
  }
  const duration=Math.min(300,recovery);
  if(release>=0 && release<duration){
    return frames[contact+Math.floor(release*contact/duration)];
  }
  if(hit>=0 && hit<120 && !reduced) return fall[0];
  if(reduced) return idle[0];
  if(!moving) return idle[Math.floor(now/210)%idle.length];
  const step=Number.isFinite(stride)?stride*walk.length:now/92;
  return walk[Math.floor(step)%walk.length];
}
export function huntPose(key,hunt,now,reduced,hit,move){
  const {phase,attack}=hunt;
  const duration=attack?.duration??(phase==='windup'?move?.windup:move?.recovery);
  const elapsed=attack?duration-attack.remaining:0;
  return enemyPose(key,now,{
    reduced,hit,moving:phase==='chase',skill:attack?.index,
    fallen:hunt.hp===0?hunt.downAge??0:undefined,stunned:phase==='stunned',
    windup:phase==='windup'&&attack?elapsed/duration:undefined,
    release:phase==='recovery'?elapsed:undefined,recovery:duration
  });
}

export function enemyRect(image,pose,size,baseline=0) {
  const cell=image.naturalWidth/6, side=Math.round(size);
  return [pose%6*cell,Math.floor(pose/6)*cell,cell,cell,-Math.round(side/2),
    Math.round(baseline-side+4*side/cell),side,side];
}
