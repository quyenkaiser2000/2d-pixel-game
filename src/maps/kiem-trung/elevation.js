import {createElevation} from '../../engine/elevation.js';

// The western rim descends east to the steles, then south past the tomb.
// The recovery path crosses both gradients on its way to the seal. Keep
// the courts, the full lake and the fighting floor on level shelves.
export const rise=232;
function ramp(start,end,v){
  if(v<=start)return 0;
  if(v>=end)return 1;
  const t=(v-start)/(end-start);
  return t*t*(3-2*t);
}

export function heightAt(x,y){
  const shelf=rise-88*ramp(2360,3240,x)-80*ramp(2640,3440,y)*ramp(2440,3680,x);
  // The central cut has its own profile. Its north face must never fold
  // over in projection. The last descent starts beyond the seal's steps.
  const southLip=3640+504*ramp(2720,3480,x);
  const hollow=ramp(2256,2664,x)*(1-ramp(4144,4632,x))*
    ramp(1512,2216,y)*(1-ramp(3224,southLip,y));
  return shelf*(1-hollow);
}

export const elevation=createElevation(heightAt,rise);
export const {project,groundPointAt,tangentAt}=elevation;
