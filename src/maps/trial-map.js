import {canvasViewport} from '../engine/pixels.js';
import {centeredView} from '../engine/player-camera.js';
import {presence} from '../net/presence.js';
import {trialWidth as mapWidth,trialHeight as mapHeight,trialSpawn as spawn,sealY,trialWalk} from './trials.js';

export function createTrialMap(ctx,{ground},plan){
  const current=()=>presence.trial()?.id===plan.id?presence.trial():undefined;
  const canWalk=(x,y)=>trialWalk(x,y,!!current()?.open);
  function createRenderer({hero},actor,effects,manualZoom=()=>1){
    return (dt,time)=>{
      const view=canvasViewport(ctx);
      const zoom=Math.max(view.width/mapWidth,view.height/mapHeight,Math.min(view.width/840,view.height/460)*manualZoom());
      const width=view.width/zoom,height=view.height/zoom,density=ctx.canvas.width/width;
      const {cx,cy}=centeredView(hero,width,height,mapWidth,mapHeight,density);
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(cx*density),-Math.round(cy*density));
      ctx.drawImage(ground,0,0,mapWidth,mapHeight);
      const progress=current(),reduced=effects.reducedEffects.matches;
      if(!progress?.open || progress.openedAge<900){
        const fade=progress?.open?progress.openedAge/900:0;
        ctx.save();
        ctx.globalAlpha=1-fade;
        ctx.fillStyle='#08132191';ctx.fillRect(0,0,mapWidth,sealY);
        const beam=ctx.createLinearGradient(0,sealY-80,0,sealY);
        beam.addColorStop(0,plan.color+'00');beam.addColorStop(1,plan.color+'88');
        ctx.fillStyle=beam;ctx.fillRect(260,sealY-80,2360,80);
        ctx.fillStyle=plan.color;ctx.fillRect(260,sealY-3,2360,4);
        for(let x=270;x<2620;x+=22){
          const rise=reduced?0:(time*38+x*13)%70+fade*85;
          ctx.fillRect(x,sealY-7-Math.floor(rise),3,6);
        }
        ctx.textAlign='center';ctx.font='bold 17px serif';ctx.lineWidth=4;ctx.strokeStyle='#06202b';
        const label='Kết giới · '+plan.boss;
        ctx.strokeText(label,1440,sealY-30);ctx.fillText(label,1440,sealY-30);
        ctx.restore();
      }
      actor.drawDashGhosts();actor.drawAfterimages();actor.drawHero();
      effects.drawCombatMotes();effects.drawPowder();
      ctx.restore();
    };
  }
  return {id:plan.id,title:plan.name,mapWidth,mapHeight,spawn,canWalk,createOverview:()=>ground,
    leavesFootprint:()=>false,emitsDashDust:()=>false,
    environment:{palette:{cloudLight:[plan.color,'#e9f8ff'],cloudShadow:'#274455',cloudMid:'#61859a',dustShadow:'#374957',dustLight:plan.color},
      rippleOrigin:()=>undefined,showsGroundTrace:()=>false,emitsWindDust:()=>false,showsWindTrace:()=>false,showsRipple:()=>false},
    objects:[],trainingPosts:[],
    zoneAt:(_,y)=>y<sealY?plan.boss:plan.name,createRenderer};
}
