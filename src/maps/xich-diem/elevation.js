import {clamp} from '../../engine/pixels.js';
import {createElevation} from '../../engine/elevation.js';
import {courtLift,plinth,terraces,backRun} from './court-plan.js';

// Ascend from the mouth to the old city, iron crossing, side halls and throne.
// Between flights the rock levels out under landings, bridges and molten pools.
// A cross slope can bend the interior of a flight but not its two edges.
const flights=[
  [1145,1279,288,240],
  [2080,2224,240,207],
  [2264,2544,207,132],
  [3568,3824,132,94],
  [3872,4144,94,54],
  [4912,5120,54,20],
  [5136,5256,20,0]
];
export const terrainRise=flights[0][2],rise=terrainRise+plinth;
function smooth(v){
  return v*v*(3-2*v);
}

export function terrainHeightAt(x,y){
  if(y>=5256)return 0;
  for(const [top,foot,high,low] of flights){
    if(y<=top)return high;
    if(y<foot){
      const f=(y-top)/(foot-top);
      const skew=.35*Math.sin(x/297+top)+.19*Math.sin(x/94+foot);
      return high-(high-low)*smooth(f+skew*f*(1-f));
    }
  }
  return 0;
}
// The masonry is a separate layer over the rock. Project tiles against the
// rock and feet against the upper surface, so no tile seam crosses a stair.
export function surfaceHeightAt(x,y){
  return terrainHeightAt(x,y)+courtLift(x,y);
}
export const elevation=createElevation(surfaceHeightAt,rise);
export const {project,groundPointAt,tangentAt}=elevation;

// A level has a single inverse Y. On a curved flight, bound all possible
// inverse positions with its two landings, without scanning across the view.
function planEdge(v,bottom){
  for(const [top,foot,high,low] of flights){
    if(v<=top-high)return v+high;
    if(v<foot-low)return bottom?Math.min(foot,v+high):Math.max(top,v+low);
  }
  return v;
}

export function visiblePlan({x,y,width,height}){
  const top=Math.max(0,planEdge(y,false));
  let bottom=planEdge(y+height,true);
  for(const p of terraces){
    if(p.flush||x>p.x+p.w+backRun||x+width<p.x-p.w-backRun)continue;
    if(bottom<p.y-p.h-backRun-plinth||bottom>p.y+p.h+backRun)continue;
    bottom=planEdge(y+height+plinth,true);
    break;
  }
  return {x,y:top,width,height:bottom-top};
}

// Retain the side view of a rise when walking across a slope. Teleports
// reset lag immediately; only the height component trails a moving hero.
export function palaceView(){
  let lift,lastX,lastY;
  return ({x,y},dt,reduced)=>{
    const z=surfaceHeightAt(x,y);
    if(reduced || lift===undefined || Math.hypot(x-lastX,y-lastY)>96)lift=z;
    else lift+=(z-lift)*-Math.expm1(-9*dt);
    lastX=x;lastY=y;
    const grade=clamp((terrainHeightAt(x,y-120)-terrainHeightAt(x,y+120))/65,0,1);
    const focus=(u,v,r)=>smooth(clamp((r-Math.hypot(x-u,y-v))/(r*.64),0,1));
    const lake=focus(6216,3192,650);
    const stone=focus(1256,3280,590);
    const court=Math.max(focus(3900,840,510),focus(1536,1590,480),focus(6280,1570,460));
    const gate=Math.max(focus(3900,5440,440),focus(3900,1490,370));
    // Reveal the crest on approach while preserving the space to dodge
    // south. Follow position only, never the boss animation or camera shake.
    const crest=focus(3900,885,390);
    return {y:y-lift,look:.052+.177*court+.23*lake+.216*gate+.052*grade+.036*stone+.046*crest,
      scale:.803-.08*grade-.113*court-.18*lake-.134*gate-.087*stone};
  };
}
