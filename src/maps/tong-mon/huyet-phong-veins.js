import {clamp} from '../../engine/pixels.js';
import {outline} from './inlay-art.js';
import {playerClearance} from './huyet-phong-qi.js';

// Pick out the grooves in the bark. Gaps between the grooves stay dark.
const seams=[
  {delay:.04,width:3.8,points:[[460,730],[478,705],[491,687],[502,681]]},
  {delay:.18,width:3.5,points:[[514,670],[532,651],[546,641],[563,629]]},
  {delay:.34,width:4.4,points:[[581,622],[595,610],[603,592],[616,564],[621,547]]},
  {delay:.50,width:3.7,points:[[622,538],[628,520],[632,506],[640,494],[653,472]]},
  {delay:.67,width:4.1,points:[[657,464],[671,450],[679,430],[684,413],[686,399]]},
  {delay:.87,width:3.9,points:[[692,388],[692,373],[687,351],[680,337],[671,324]]},
  {delay:1.08,width:3.6,points:[[661,313],[649,296],[631,285],[618,275],[599,270]]},
  {delay:1.28,width:3.4,points:[[593,268],[576,262],[557,251],[544,240],[539,223]]},
  {delay:1.45,width:2.8,points:[[539,216],[544,199],[554,191],[563,186]]},
  {delay:.40,width:2.7,points:[[602,579],[598,564],[597,545],[591,533]]},
  {delay:.73,width:3.1,points:[[647,409],[658,391],[663,376],[667,351],[663,338]]},
  {delay:1.19,width:2.9,points:[[710,364],[723,355],[738,341],[754,332],[777,329]]},
  {delay:.48,width:2.5,points:[[549,483],[532,475],[518,477],[498,469],[479,466]]}
].map(({points,...seam})=>({...seam,points:points.map(([x,y])=>[x*4/3,y*4/3])}));

function flashAt(seconds) {
  if(seconds<=0 || seconds>=.79) return 0;
  const ignite=clamp(seconds/.14,0,1);
  const die=1-clamp((seconds-.16)/.63,0,1);
  return ignite*die**1.7;
}

export function drawMapleVeins(ctx,time,reduced,player) {
  const opacity=ctx.globalAlpha;
  const pulse=(time+.87)%3.85;
  ctx.save();
  ctx.lineJoin='round';
  ctx.lineCap='round';
  for(const {points,delay,width} of seams) {
    const [x,y]=points[Math.floor(points.length/2)];
    const shown=playerClearance(x,y,player);
    const beat=reduced?0:flashAt(pulse-delay);
    const glow=beat*(.90+.10*Math.sin(time*13+delay*16));
    if(shown<.03) continue;
    ctx.globalAlpha=opacity*shown*(.07+glow*.40);
    outline(ctx,points,'#9d3b34',width*3.6,false);
    ctx.globalAlpha=opacity*shown*(.13+glow*.73);
    outline(ctx,points,'#f3724b',width,false);
    if(glow>.13) {
      ctx.globalAlpha=opacity*shown*glow;
      outline(ctx,points.slice(1,-1),'#ffd88d',width*.29,false);
    }
  }
  ctx.restore();
}
