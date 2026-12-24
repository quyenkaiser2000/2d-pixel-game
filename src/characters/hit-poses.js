import {robeSheets,robeView,facingLeft} from './robe-poses.js';
import {drawCostumeFrame} from './costume-frame.js';
import {canvas, clamp} from '../engine/pixels.js';

// Complete illustrated frames in pvp-hit-poses.webp, in the order used by pack-hit-sprites.py.
const frameWidth=96, frameHeight=64, anchorX=42, anchorY=55;
const density=2;
const costumeRows={'nguyet-hoa':2,'truc-anh':3,'lam-phong':4};

// Six right-hand sockets per costume: recoil, stumble, prone, sit, kneel, rise.
// In the left-facing master art the anatomical right arm is on the far side.
// The mirrored drawing uses the other arm on screen so the sword stays right-handed.
const farHand=[
  [[-8,-26],[-2,-26],[9,-10],[-9,-19],[-10,-17],[-12,-12]],
  [[-4,-26],[1,-23],[10,-10],[-9,-16],[-9,-16],[-11,-14]],
  [[-7,-27],[2,-23],[9,-10],[-8,-18],[-10,-17],[-11,-13]],
  [[-7,-25],[-4,-25],[11,-10],[-8,-16],[-8,-15],[-14,-13]],
  [[-5,-28],[-2,-28],[11,-11],[-9,-16],[-9,-17],[-10,-15]]
];
const nearHand=[
  [[14,-23],[22,-7.5],[9,-2],[14,-2],[-1.5,-2],[13,-16]],
  [[14,-18],[20,-5],[9,-2],[13,-1.5],[3,-1],[1.5,-11.5]],
  [[10.5,-18],[20,-5],[12.5,-2.5],[12.5,-2.5],[.5,-1],[1,-12]],
  [[10,-17],[20,-5],[11,-3],[12,-3],[3.5,-2],[3,-10]],
  [[11,-19],[20,-5],[10,-3],[14,-2],[3,-2],[9,-10]]
];
const farAngles=[2.65,2.72,4.12,2.70,2.61,2.51];
const nearAngles=[.52,.19,2.92,-.12,2.91,.42];

function reactionFrame(hit, age, remaining) {
  if (!hit.down) return age < (hit.pulse ? 58 : 90) ? 0 : 5;
  if (age < 34) return 0;
  if (age < 80) return 1;
  if (remaining >= 150) return 2;
  if (remaining > 106) return 3;
  return remaining > 54 ? 4 : 5;
}

// Follow the confirmed impact axis. Keep recoil on the illustrated body
// and blade only, so the physics position and the ground shadow never move.
export function swordHitDisplacement(hit,age,remaining) {
  const rise=hit.down ? 70 : hit.pulse ? 24 : 42;
  const recover=hit.down ? 150 : hit.pulse ? 80 : 120;
  const peak=hit.down ? 19 : hit.pulse ? 3 : hit.heavy ? 16 : 9;
  // Khựng một nhịp ngay lúc lưỡi kiếm chạm vào, rồi mới bật lùi.
  const hold=hit.pulse ? 0 : hit.heavy || hit.down ? 48 : 20;
  if (age<hold) return peak*.16*Math.min(1,age/8);
  const u=clamp((age-hold)/rise,0,1), v=clamp(remaining/recover,0,1);
  return peak*(.16+.84*(1-(1-u)**3))*v*v*(3-2*v);
}

// Rung ngang trong nhịp khựng, đổi bên mỗi khung hình 60 Hz.
export function swordHitShake(hit,age) {
  const hold=hit.pulse ? 0 : hit.heavy || hit.down ? 48 : 20;
  return age>=0 && age<hold ? (hit.heavy || hit.down ? 2 : 1)*(Math.floor(age/16)%2 ? -1 : 1) : 0;
}

export function createHitPoseRenderer(ctx, atlas, hero, drawBlade, atlases={}) {
  let tint;
  return function drawHitPose(hit, age, remaining, flashAge, reduced, weapon) {
    const {appearance,skin}=hero.player;
    const costume=costumeRows[skin] ?? (appearance === 'female' ? 1 : 0);
    const style=hero.bodyStance ? 5 : costume;
    const column=reactionFrame(hit,age,remaining);
    const art=!hero.bodyStance && robeSheets(atlases,hero.player);
    const custom=art?.move && (art.magic || (art.extra && art.reaction));
    let sheet=atlas, width=frameWidth*density, height=frameHeight*density;
    let sx=column*width, sy=style*height;
    let dest=[-anchorX,-anchorY,frameWidth,frameHeight];
    if (custom) {
      const [action,cell]=art.magic ? ['move',[4,0,5,0,0,4][column]] :
        [['extra',3],['move',0],['reaction',0],['reaction',1],['move',0],['reaction',1]][column];
      sheet=art[action];
      width=288;
      height=336;
      sx=cell*width;
      sy=robeView(hero.direction)*height;
      dest=[-48,-98,96,112].map(v=>v*art.scale);
    }

    const distance=hit.down ? (remaining<150 ? 18*remaining/150 : 8+10*Math.min(1,age/65))
      : (hit.heavy ? 19 : hit.pulse ? 8 : 13)*Math.min(1,.55+age/52)*clamp(remaining/100,0,1);
    const sword=!hero.bodyStance && !hero.talismanStance;
    const move=sword ? (reduced ? 0 : swordHitDisplacement(hit,age,remaining)) : distance*(reduced ? .6 : 1);
    ctx.save();
    const shake=sword && !reduced ? swordHitShake(hit,age) : 0;
    ctx.translate(Math.round(hit.axis.x*move-hit.axis.y*shake),Math.round(hit.axis.y*move+hit.axis.x*shake));
    const flip=custom ? facingLeft(hero.direction) : (hit.axis.x || hit.axis.y)<0;
    if (flip) ctx.scale(-1,1);
    ctx.imageSmoothingEnabled=false;
    if (sword && !custom) {
      const [x,y]=(flip ? nearHand : farHand)[costume][column];
      const angle=(flip ? nearAngles : farAngles)[column];
      // Draw beneath the whole sprite so the painted hand covers the hilt.
      drawBlade(ctx,x,y,Math.cos(angle),Math.sin(angle),weapon);
    }
    if (custom) {
      ctx.save();
      drawCostumeFrame(ctx,sheet,sx,sy,width,height,...dest);
      ctx.restore();
    } else ctx.drawImage(sheet,sx,sy,width,height,...dest);

    const flashDuration=hit.heavy ? 105 : hit.pulse ? 72 : 83;
    if (flashAge<flashDuration) {
      if (tint?.canvas.width!==width) tint=canvas(width,height).getContext('2d');
      tint.clearRect(0,0,width,height);
      tint.drawImage(sheet,sx,sy,width,height,0,0,width,height);
      tint.globalCompositeOperation='source-in';
      tint.fillStyle=flashAge<36 ? '#fff9e5' : '#ffd099';
      tint.fillRect(0,0,width,height);
      tint.globalCompositeOperation='source-over';

      const peak=reduced ? .34 : hit.pulse ? .65 : sword ? .75 : .98;
      const strength=flashAge<36 ? 1 : .72*(1-(flashAge-36)/(flashDuration-36));
      ctx.globalAlpha*=peak*strength;
      ctx.drawImage(tint.canvas,...dest);
    }
    ctx.restore();
  };
}
