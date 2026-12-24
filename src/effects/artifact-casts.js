import {drawArtifactSkill} from './artifact-skill-fx.js';
import {launchSeal} from './artifact-orbit.js';
import {playCombatCue} from './combat-sound.js';
import {artifactSkill} from '../skills/artifact-combat.js';
import {getArtifact} from '../characters/artifact-catalog.js';

export function createArtifactEffects(hero,canSee) {
  const active=[];
  function add(event,mine) {
    const {id,level,x,y,tx,ty}=event;
    if (!mine && !canSee(x,y) && !canSee(tx,ty)) return;
    const skill=artifactSkill(id,level);
    if (!skill || ![x,y,tx,ty].every(Number.isFinite)) return;
    // Keep the player's cast legible, even in a busy boss arena.
    if (active.length>=8) {
      const oldest=active.findIndex(c=>!c.mine);
      if (oldest<0) return;
      active.splice(oldest,1);
    }
    active.push({...event,start:performance.now(),mine,name:skill.name});
    playCombatCue('bao-'+id,mine ? undefined : {x,y,gain:.75});
  }
  // layer 'ground' gọi trước khi vẽ người, 'air' gọi sau.
  function draw(ctx,project,now,reduced,actor,layer) {
    for (let i=active.length-1;i>=0;i--) {
      const cast=active[i],age=(now-cast.start)/1000;
      if (age>=1.6) {active.splice(i,1);continue;}
      const owner=cast.mine ? hero : actor(cast.a);
      const [x,y]=project(owner?.x??cast.x,owner?.y??cast.y);
      const [tx,ty]=project(cast.tx,cast.ty);
      const {id,level}=cast;
      const simple=reduced || (!cast.mine && active.length>3);
      if (layer==='ground' && id==='loi-an' && owner && !simple) launchSeal(owner,cast.start/1000);
      ctx.save();
      if (!cast.mine) ctx.globalAlpha*=.68;
      drawArtifactSkill(ctx,{id,level,x,y,tx,ty,age},simple,layer);
      if (cast.mine && age>=.1 && layer!=='ground') {
        ctx.globalAlpha*=Math.min(1,(age-.1)*7,(1.6-age)*3);
        const height=Math.round(y-(id==='huyen-chung' ? 122 : 80)-(reduced?0:age*7));
        ctx.font='bold 11px system-ui';
        ctx.textAlign='center';
        ctx.lineJoin='round';
        ctx.strokeStyle='#101323';
        ctx.lineWidth=3;
        ctx.fillStyle=getArtifact(id).light;
        const amount=cast.heal>0 ? '  +'+Math.round(cast.heal)+' HP' : cast.shield>0 ? '  +'+cast.shield+' khiên' : '';
        const label=cast.name+amount;
        ctx.strokeText(label,x,height);
        ctx.fillText(label,x,height);
      }
      ctx.restore();
    }
  }
  return {add,draw};
}
