import {kunBoss} from './boss-rules.js';


export const kunPicture=Object.freeze({width:952,height:952*1016/1792});
export const kunAtlas=Object.freeze({width:1152,height:654,columns:3,idle:18,perSkill:6});
export const kunSkillAtlases=Object.freeze({tail:['kunFront',0],surge:['kunFront',6],breach:['kunRear',0],tide:['kunRear',6]});

export function createKunSprite(assets) {
  const {width,height}=kunPicture;
  return function draw(ctx,time,state,age,reduced) {
    const {attack,phase}=state;
    let image=assets.kunRest;
    let index=Math.floor((time/1.76%1)*kunAtlas.idle);
    if (attack && (phase==='windup' || phase==='attack' || phase==='recovery')) {
      const [key,first]=kunSkillAtlases[attack.kind];
      const duration=phase==='windup'?attack.windupMs:
        phase==='attack'?kunBoss[attack.kind].duration:kunBoss[attack.kind].recovery;
      const p=Math.min(1,age/duration);
      let pose;
      if (phase==='windup') pose=p<.44?0:p<.76?1:2;
      else if (phase==='attack') pose=2+Math.min(3,Math.floor(p*4));
      else pose=p<.38?5:0;
      if (phase==='attack' || pose) { image=assets[key]; index=first+pose; }
    }
    ctx.imageSmoothingEnabled=Math.hypot(ctx.getTransform().a,ctx.getTransform().b)*width<kunAtlas.width;
    ctx.imageSmoothingQuality='high';
    if (reduced) {
      ctx.drawImage(assets.kunAncestor,-width/2,-height/2,width,height);
      return;
    }
    const fx=index%kunAtlas.columns*kunAtlas.width, fy=Math.floor(index/kunAtlas.columns)*kunAtlas.height;
    ctx.drawImage(image,fx,fy,kunAtlas.width,kunAtlas.height,-width/2,-height/2,width,height);
  };
}
