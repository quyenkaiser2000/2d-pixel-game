import {directions} from './directions.js';

// Each outfit has two hand-keyed cel strips. Both are drawn behind the
// silhouette. Head ornaments, the face and the painted hand never move with them.
export function createDrapery(ctx,sheet,hero) {
  if (!sheet) return ()=>{};
  let last, hair=0, hem=0, lastDirection, movingAt;
  return function draw(now,direction,drive,neck,waist,root=0) {
    // As the feet stop, tuck the free ends into the painted idle silhouette.
    // A change of facing or a long gap invalidates the previous garment.
    const resting=drive===undefined;
    if (!resting) movingAt=now;
    else if (lastDirection!==direction || !(now-movingAt<.16)) return;
    const settle=resting ? (now-movingAt)/.16 : 0;
    if (resting) drive=0;
    const axis=directions[direction];
    const look=hero.player.appearance==='female'
      ? hero.player.skin==='truc-anh'?3:hero.player.skin==='nguyet-hoa'?2:1
      : hero.player.skin==='lam-phong'?4:0;
    const dt=now-last;
    if (!(dt>=0 && dt<.22) || lastDirection!==direction) {
      hair=hem=drive;
    } else {
      // Garment trails behind the braid on acceleration and settles later.
      hair+=(drive-hair)*(1-Math.exp(-dt*34));
      hem+=(drive-hem)*(1-Math.exp(-dt*19));
    }
    last=now;
    lastDirection=direction;
    const drift=hero.stride ? Math.sin(hero.stride*Math.PI/7)*.8 : 0;
    const hairKey=Math.max(0,Math.min(11,Math.round(hair+drift)));
    const hemKey=Math.max(0,Math.min(11,Math.round(hem-drift)));
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    // Vertical poses foreshorten the train. Do not mirror a front-facing hat.
    const width=(axis.x ? axis.y ? .88 : 1 : .64)*(1-.86*settle*settle);
    ctx.scale((axis.x<0?-1:1)*width,1);
    const x=root/width;
    ctx.drawImage(sheet,hairKey*96,look*160,96,80,x-30,neck-16/3,32,80/3);
    ctx.drawImage(sheet,hemKey*96,look*160+80,96,80,x*.52-30,waist-16/3,32,80/3);
    ctx.restore();
  };
}
