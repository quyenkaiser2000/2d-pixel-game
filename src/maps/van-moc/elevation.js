import {createElevation} from '../../engine/elevation.js';

export const rise=180;
function smooth(a,b,v){
  if(v<=a)return 0;
  if(v>=b)return 1;
  const t=(v-a)/(b-a);
  return t*t*(3-2*t);
}

// Both tracks reach the same shelf before the bridge. Between them the
// stream holds its level up to the lip, then drops sharply to the lake.
// The eastern shoulder runs behind the neighbouring pools, clear of water.
export function surfaceHeightAt(x,y){
  if(x>=3720||y>=2420||y<=0)return 0;
  const upper=1-smooth(3020,3720,x);
  const lower=1-smooth(2220,2500,x);
  const shelf=upper+(lower-upper)*smooth(1600,2100,y);
  // The banks flare farther out than the stream above. Taper the foot
  // separately, so the lake stays level even in its shallow side coves.
  const rock=smooth(1160,1380,x)*(1-smooth(1870,2090,x));
  const basin=smooth(1040,1195,x)*(1-smooth(1960,2100,x));
  const fall=smooth(1810+302*rock,2420-192*basin,y);
  return rise*shelf*smooth(0,540,y)*(1-fall);
}

export const elevation=createElevation(surfaceHeightAt,rise);
export const {project,groundPointAt}=elevation;

// Let the camera trail changes in level slightly while keeping XY responsive.
// Open the view toward the lake at the lip, and settle back before the seal.
export function passView(){
  let lift,lastX,lastY;
  return ({x,y},dt,reduced)=>{
    const z=surfaceHeightAt(x,y);
    if(reduced||lift===undefined||Math.hypot(x-lastX,y-lastY)>96)lift=z;
    else lift+=(z-lift)*-Math.expm1(-dt*9);
    lastX=x;lastY=y;
    const pass=smooth(560,930,x)*(1-smooth(2280,2560,x))*smooth(1400,1780,y);
    const high=pass*z/rise;
    const outlook=high*smooth(1750,2030,y)*smooth(1070,1390,x)*(1-smooth(1900,2200,x));
    return {z,y:y-lift,pullback:.076*high+.05*outlook,look:.055*high+.21*outlook};
  };
}
