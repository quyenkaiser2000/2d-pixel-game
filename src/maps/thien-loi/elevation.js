import {createElevation} from '../../engine/elevation.js';
import {clamp} from '../../engine/pixels.js';
import {courts,mapHeight,landscape} from './layout.js';
import {locate} from './bridge-contact.js';
import {apronLength} from './road-plan.js';
import {arena,apronDistance,isArena} from './arena-plan.js';

// Each flight ends on level rock. Keep the pond, its lip and the two
// guardian arenas horizontal. The gaps between shelves carry the rise.
const flights=[[1944,2456,340,210],[3776,4184,210,92],[5224,5592,92,0]];
export const terrainRise=484,plinth=18,run=54;
const smooth=f=>f*f*(3-2*f);
export function terrainHeightAt(x,y){
  // Only the north bridge climbs past the two guardian islands. Blend
  // laterally over the cloud gaps, well outside all three court aprons.
  if(y<1440){
    const spine=smooth(clamp((1450-Math.abs(x-4200))/430,0,1));
    return 340+144*spine*smooth(Math.min(1,(1440-y)/296));
  }
  for(const [top,foot,high,low] of flights){
    if(y<=top)return high;
    if(y<foot)return high-(high-low)*smooth((y-top)/(foot-top));
  }
  return 0;
}
export function rockBounds(x,y,width,height){
  const middle=clamp(4200,x,x+width);
  const edge=x+width/2<4200?x:x+width;
  // Match projectGroundTile's nearest screen row on both sides of a seam.
  // Rounding outwards would blend the translucent cliff toe twice.
  return {high:-Math.round(-terrainHeightAt(middle,y)),low:-Math.round(-terrainHeightAt(edge,y+height))};
}

// Signed distance along the axes to the eight sides of each stone apron.
// The same bevel is used to draw the coping and blend the approach.
export const cutFor=h=>Math.round(h*.42);
export function courtLift(x,y){
  for(const [u,v,w,h] of courts){
    if(isArena(u,v)){
      const d=apronDistance(x-u,y-v);
      return arena.rise*clamp(1-d/arena.run,0,1);
    }
    const a=Math.abs(x-u)-w,b=Math.abs(y-v)-h;
    if(a>=run||b>=run)continue;
    const d=Math.max(a,b,(a+b+cutFor(h))*Math.SQRT1_2);
    if(d<run)return d<=0?plinth:plinth*(1-d/run);
  }
  return 0;
}
// Bank elevations are sampled along the span, never across it. Both rails,
// the stone surface and a character's feet share this centreline datum.
export const deckRise=7;
export function surfaceHeightAt(x,y){
  const ground=terrainHeightAt(x,y)+courtLift(x,y);
  const b=landscape().bridgeAt(x,y);
  if(!b)return ground;
  const {d,p,side}=locate(b,x,y);
  const off=Math.max(b.start-d,d-b.end,0);
  const edge=Math.max(0,Math.abs(side)-b.width/2-4);
  // Leave the outer end of the apron level with the road, including
  // the offset of its oblique corner stones. Blend in the air outside.
  const approach=Math.min(52,apronLength(b));
  if(off>=approach||edge>=72)return ground;
  const weight=smooth(1-off/approach)*smooth(1-edge/72);
  return ground+(terrainHeightAt(p.x,p.y)+deckRise-ground)*weight;
}
export const {project,groundPointAt,tangentAt}=createElevation(surfaceHeightAt,terrainRise+arena.rise);

// The map edge and the middle of the spine bound every rise inside the view.
// Invert rock only since the stepped courts are independent overlays.
const {groundPointAt:rockPoint}=createElevation(terrainHeightAt,terrainRise);
export function visiblePlan({x,y,width,height}){
  const edge=x+width/2<4200?x:x+width;
  const top=Math.max(0,Math.floor(rockPoint(edge,y).y));
  const bottom=Math.ceil(rockPoint(clamp(4200,x,x+width),y+height).y);
  return {x,y:top,width,height:Math.min(mapHeight,bottom)-top};
}

export function stormView(){
  let lift,u,v;
  return ({x,y},dt,reduced)=>{
    const z=surfaceHeightAt(x,y);
    if(reduced||!dt||lift===undefined||Math.hypot(x-u,y-v)>104)lift=z;
    else lift+=(z-lift)*-Math.expm1(-dt*9);
    u=x;v=y;
    const near=(a,b,r)=>smooth(clamp((r-Math.hypot(x-a,y-b))/(r*.75),0,1));
    const grade=clamp((terrainHeightAt(x,y-100)-terrainHeightAt(x,y+100))/95,0,1);
    const summit=near(arena.x,arena.y,1040);
    // Open the sightline over the southern stairs. On the far side of
    // the fight, ease the view back to the dragon instead of the horizon.
    const approach=smooth(clamp((y-arena.y+180)/560,0,1));
    const gate=Math.max(near(4200,5760,480),near(4200,1720,500));
    const hall=Math.max(near(2096,1512,500),near(6296,1512,500),near(6560,4584,510));
    const lake=near(7304,3530,520),altar=near(4200,3168,490);
    return {y:y-lift,scale:.795-.194*summit-.106*gate-.086*hall-.055*grade-.092*lake-.08*altar,
      look:.056+(.025+.125*approach)*summit+.14*gate+.131*hall+.044*grade-.16*lake+.054*altar};
  };
}
