import {drawCostumeFrame} from './costume-frame.js';
import {clamp, pixel, polygon} from '../engine/pixels.js';
import {swordsmanScale} from './swordsman-poses.js';

const frameWidth=96;
const frameHeight=112;
const anchorX=48;
const anchorY=98;
// An 84-pixel standing frame draws about 39 map pixels, just below Thanh Vân's 42.
const scale=.47;
const rows={2:0,3:1,1:2,4:3,'-2':4,'-3':5,'-1':6,'-4':7};
const meditationFrames=[13,14,12,15];
// Attack atlases have three rows per heading, in combo order, and four phases per row.
const attackRows={2:0,3:3,1:6,4:9,'-2':12,'-3':9,'-1':6,'-4':3};
const attackWidth=216, attackHeight=192;
const attackScale=1/3;
const attackAnchorX=108*attackScale, attackAnchorY=156*attackScale;
// Active tip positions measured from the foot anchor, in atlas row order.
// The robes with a hat have a horizontal thrust even in diagonal cells.
const bladeTips=[
  [17,-3],[15,-45],[1,2], [24,-10],[19,-41],[25,-14],
  [28,-7],[23,-41],[30,-20], [27,-34],[20,-46],[26,-43],
  [23,-10],[11,-44],[7,-45]
];
const moonBladeTips=[
  [16,-2],[17,-45],[1,2], [25,-10],[20,-42],[26,-14],
  [25,-7],[23,-42],[28,-21], [26,-33],[20,-46],[26,-43],
  [22,-10],[10,-45],[6,-45]
];
const bambooBladeTips=[
  [6,3],[19,-44],[22,-23], [21,-2],[21,-44],[26,-23],
  [26,-4],[21,-42],[29,-24], [26,-6],[18,-43],[27,-26],
  [19,-8],[14,-42],[15,-25]
];
const azureBladeTips=[
  [15,1],[17,-39],[1,2], [23,0],[23,-41],[27,-21],
  [26,-4],[25,-42],[27,-22], [28,-4],[20,-44],[27,-26],
  [22,-5],[15,-44],[23,-27]
];
// Loaded poses. On the hatted outfits the drawn sword remains low until
// the cut, so a flash at the default costume's raised hand would float.
const loadedTips=[
  [-20,-24],[-19,-5],[1,-2], [-19,-25],[-16,-10],[12,-14],
  [-22,-22],[-19,-10],[18,-17], [-18,-26],[18,-28],[15,-31],
  [21,-23],[21,-8],[7,-35]
];
const bambooLoaded=[
  [-20,-17],[6,3],[-20,-17], [-19,-15],[20,-2],[-19,-15],
  [-18,-15],[26,-4],[-18,-15], [-18,-13],[25,-6],[-18,-13],
  [16,-14],[18,-8],[16,-14]
];
const azureLoaded=[
  [-16,-10],[14,0],[-16,-10], [-16,-10],[22,0],[-16,-10],
  [-16,-10],[24,-4],[-16,-10], [-14,-11],[26,-4],[-14,-11],
  [19,-8],[22,-5],[19,-8]
];
// Visible blade segments in the Nguyệt Hoa idle frames, in atlas row order.
const moonBlade=[[34,75,25,90],[39,75,31,89],[46,75,40,90],[62,75,67,89],
  [64,75,70,89],[61,76,67,89],[33,75,27.5,83],[32,76,26,89]];

// Landmarks on each 96x112 motion cell. Only light the exposed section of
// the blade: these costumes have their own sword baked into the artwork.
const defaultBlade=[[35,70,23,91],[37,70,27,91],[46,71,38,92],[59,70,66,92],
  [61,70,71,91],[61,72,67,89],[34,75,27,86],[34,70,22,91]];
const bambooBlade=[[32,68,15,88],[34,68,16,88],[50,69,67,90],[65,68,79,88],
  [65,68,78,88],[31,68,17,88],[43,68,28,90],[65,68,80,88]];
const azureBlade=[[35,69,21,91],[34,69,22,90],[51,70,46,94],[65,69,76,91],
  [68,69,79,91],[32,69,21,91],[34,70,40,94],[60,70,73,91]];

export function createHeroineArt(ctx, atlases, player, drawAura) {
  // Remote actors receive their appearance after the renderer is constructed.
  const isMale=()=>player.appearance==='male';
  // Sheets arrive on demand (costume-art.js), so read them when drawing.
  const sheets=(motion,attack)=>({get motion() { return atlases[motion]; }, get attack() { return atlases[attack]; }});
  const defaultArt=sheets('heroine','heroineAttack');
  const skinArt=new Map([
    ['nguyet-hoa', sheets('heroineMoon','heroineMoonAttack')],
    ['truc-anh', sheets('heroineBamboo','heroineBambooAttack')]
  ]);
  const azureArt=sheets('azureMotion','azureAttack');
  const activeArt=()=>isMale() ? azureArt : skinArt.get(player.skin) ?? defaultArt;
  const hasMoonSkin=()=>player.appearance==='female' && player.skin==='nguyet-hoa';

  function draw(direction, column) {
    const frontIdle=direction===2 && column===0 &&
      (isMale() ? atlases.azureIdle : player.skin==='truc-anh' && atlases.heroineBambooIdle);
    const sheet=frontIdle || activeArt().motion;
    const motionScale=isMale() ? .5 : scale;
    const row=rows[direction] ?? rows[2];
    const sourceHeight=frontIdle ? sheet.naturalHeight : sheet.naturalHeight/8;
    const sourceWidth=frameWidth*sourceHeight/frameHeight;
    if (column*sourceWidth >= sheet.naturalWidth) column=12;
    ctx.save();
    drawCostumeFrame(ctx,sheet,column*sourceWidth,row*sourceHeight,sourceWidth,sourceHeight,
      -anchorX*motionScale,-anchorY*motionScale,frameWidth*motionScale,frameHeight*motionScale);
    ctx.restore();
  }

  function drawAttackPose(direction,combo,phase,offsetX=0,offsetY=0) {
    const sheet=activeArt().attack;
    const attackOffsetScale=swordsmanScale*(isMale() ? 1 : .94);
    const row=attackRows[direction]+combo;
    ctx.save();
    if (direction<0 && direction!==-2) ctx.scale(-1,1);
    drawCostumeFrame(ctx,sheet,phase*attackWidth,row*attackHeight,attackWidth,attackHeight,
      offsetX*attackOffsetScale-attackAnchorX,offsetY*attackOffsetScale-attackAnchorY,
      attackWidth*attackScale,attackHeight*attackScale);
    ctx.restore();
  }

  return {
    hasMoonSkin,
    hasBambooPose:() => player.appearance === 'female' && player.skin === 'truc-anh' && Boolean(atlases.heroineBambooAttack),
    drawWalkingHero(direction,stride,weapon,auraTime) {
      const frame=stride>0 ? 1+Math.floor(stride/7)%4 : 0;
      draw(direction,frame);
      if (drawAura && weapon && auraTime!==undefined) {
        const blades=isMale()?azureBlade:hasMoonSkin()?moonBlade:player.skin==='truc-anh'?bambooBlade:defaultBlade;
        const [x,y,tx,ty]=blades===bambooBlade && direction===2 && frame===0 && atlases.heroineBambooIdle
          ? [31,69,15,90] : blades[rows[direction]??0];
        const k=isMale() ? .5 : scale;
        drawAura(weapon,(x-anchorX)*k,(y-anchorY)*k,(tx-anchorX)*k,(ty-anchorY)*k,auraTime);
      }
    },
    drawIdleBladeGlint(direction,now) {
      const phase=(now%3.1)/.64;
      if (phase>=1) return;
      const [x1,y1,x2,y2]=moonBlade[rows[direction] ?? rows[2]];
      const x=Math.round((x1+(x2-x1)*phase-anchorX)*scale);
      const y=Math.round((y1+(y2-y1)*phase-anchorY)*scale);
      ctx.save();
      ctx.globalAlpha*=Math.sin(Math.PI*phase);
      pixel(ctx,x-1,y,3,1,'#d8baec');
      pixel(ctx,x,y-2,1,5,'#e9d3ff');
      pixel(ctx,x,y,1,1,'#fff8ff');
      ctx.restore();
    },
    drawDashPose(direction,progress) {
      draw(direction,progress<.26 ? 5 : progress<.78 ? 6 : 7);
    },
    lungeRow(direction) {
      if (!isMale() && player.skin!=='truc-anh') return 2;
      if (direction===2 || direction===3 || direction===-4) return 0;
      return direction===-2 || direction===4 || direction===-3 ? 1 : 2;
    },
    attackBladeTip(direction,combo,loaded=false) {
      const tips=loaded ? (isMale() ? azureLoaded : player.skin==='truc-anh' ? bambooLoaded : loadedTips)
        : (isMale() ? azureBladeTips : player.skin==='truc-anh' ? bambooBladeTips : hasMoonSkin() ? moonBladeTips : bladeTips);
      const [x,y]=tips[attackRows[direction]+combo];
      return [direction<0 && direction!==-2 ? -x : x,y];
    },
    drawDashRecovery(direction) {
      draw(direction,7);
    },
    drawBambooLanding(direction, remaining) {
      draw(direction,remaining>.78 ? 7 : remaining>.43 ? 11 : 1);
    },
    drawJumpPose(direction,progress,landing) {
      if (progress===undefined) draw(direction,landing>.05 ? 11 : 7);
      else draw(direction,progress<.12 ? 8 : progress<.58 ? 9 : 10);
    },
    drawAttackPose,
    drawMeditation(direction,frame=0) {
      draw(direction,meditationFrames[frame]);
    }
  };
}

export function drawMoonSkinGround(ctx,now,reduced) {
  const pulse=reduced ? 1 : .82+.18*Math.sin(now*2.2);
  const points=Array.from({length:19},(_,index)=>{
    const angle=.14+index*(Math.PI-.28)/18;
    return [Math.cos(angle)*24*scale,(Math.sin(angle)*6-3)*scale];
  });
  ctx.save();
  ctx.globalAlpha*=pulse;
  for (let i=0;i<points.length-1;i++) {
    const [x,y]=points[i];
    const [nextX,nextY]=points[i+1];
    const w=x-nextX+1;
    pixel(ctx,nextX,(y+nextY)*.5+1,w,1,'#c8a2f07a');
    pixel(ctx,nextX,(y+nextY)*.5,w,1,i>4 && i<14 ? '#f7e3ff' : '#d9b9f0');
  }
  ctx.restore();
}

export function drawMoonSkinPetals(ctx,now,reduced) {
  if (reduced) return;
  const opacity=ctx.globalAlpha;
  ctx.save();
  for (let i=0;i<5;i++) {
    const phase=(now*.37+i*.23)%1;
    const angle=now*.73+i*2.3;
    const x=Math.round(Math.cos(angle)*(28+6*phase)*scale);
    const y=Math.round((6-34*phase)*scale);
    const sway=Math.sin(angle)*1.3;
    ctx.globalAlpha=opacity*clamp(Math.sin(Math.PI*phase)*1.3,0,.86);
    polygon(ctx,'#d5a6e9',[[x-2,y],[x+sway,y-2],[x+2,y-1],[x+1,y+1]]);
    pixel(ctx,x-1+sway,y-1,2,1,'#f5d7ff');
  }
  ctx.restore();
}
