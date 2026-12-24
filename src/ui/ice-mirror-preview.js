import {costumeArtFiles} from '../characters/atlas.js';
import {costumeArtKeys} from '../characters/costume-art.js';
import {playerScale} from '../characters/player-scale.js';
import {drawRobe,robeSheets} from '../characters/robe-poses.js';
import {paintPose,pick} from '../characters/thanh-lien/paint.js';
import {drawArtifactSkill} from '../effects/artifact-skill-fx.js';
import {shieldSeconds,wardScale} from '../effects/bell-fx.js';
import {drawIceWard,iceFade,mirrorId,readyIceMirrorArt} from '../effects/ice-mirror-fx.js';
import {loadAtlases} from '../engine/assets.js';
import {drawTarget} from '../npcs/training-target-art.js';

export const icePreviewSeconds=shieldSeconds+iceFade;

// Chỉ lấy dáng đứng đã có trong bộ nhớ của bản đồ, không tải cả bộ động tác.
export async function prepareIcePreview(player,level) {
  const key=costumeArtKeys(player).find(k=>k.endsWith('Idle') || k.endsWith('Walk') || k==='lien-guard8');
  const [atlas]=await Promise.all([loadAtlases({[key]:costumeArtFiles[key]}),readyIceMirrorArt()]);
  const robe=robeSheets(atlas,player);
  const pose=key==='lien-guard8' && pick({action:'idle',heading:2,age:1},0);
  const scale=wardScale(level);
  const x=102,y=253,tx=319,ty=y;
  return (ctx,age,reduced)=>{
    const cast={id:mirrorId,level,x,y,tx,ty,age};
    drawArtifactSkill(ctx,cast,reduced,'ground');
    drawTarget(ctx,{x:tx,y:ty},reduced);
    drawArtifactSkill(ctx,cast,reduced,'air');

    ctx.save();
    ctx.translate(x,y);
    ctx.save();
    ctx.scale(playerScale,playerScale);
    if (pose) paintPose(ctx,pose,0,0,atlas);
    else drawRobe(ctx,robe,2,'walk',0);
    ctx.restore();
    ctx.scale(scale,scale);
    // Minh họa một đòn trúng khiên rồi hết giờ, độc lập với trạng thái chiến đấu thật.
    const hit=2.1;
    const ward={amount:age<shieldSeconds ? 1 : 0,hit:age>=hit ? hit : -Infinity};
    drawIceWard(ctx,ward,age,{reduced,held:age,gone:age-shieldSeconds,seconds:shieldSeconds});
    ctx.restore();
  };
}
