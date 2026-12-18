import {standingHeight} from './character.js';

// Distances are measured on the paving, before the vertical projection.
// One step goes from one footfall to the other. An eight-cel loop has two.
export const runSpeed={x:136.5,y:102};
export const depth=runSpeed.y/runSpeed.x;
export const stepLength=standingHeight*(50/68.103);

export function strideAt(phase,dir){
  const half=phase>=.5?1:0;
  const t=phase*2-half,axial=dir===2||dir===6;
  // The front/back boots are seen end-on. Release the toe slightly sooner
  // so the passing leg can clear it. The long reach is on opposite sides
  // of the two profile sheets.
  const land=axial?.255:.21,off=axial?.505:.535;
  const pass=(dir===0&&!half||dir===4&&half)?.315:.375;
  const index=t<land?0:t<pass?1:t<off?2:t<.86?3:4;
  const slot=(half*4+index)%8;
  const centre=dir===6?.365:.40;
  return {slot,half,t,land,off,centre,contact:index===1||index===2};
}

export function advanceStride(s,dx,dy,dt,dir){
  const distance=Math.hypot(dx,dy/depth);
  s.pace=distance/(dt*runSpeed.x);
  s.phase=(s.phase+distance/(2*stepLength))%1;
  s.runDir=dir;
  const step=strideAt(s.phase,dir);
  if(!step.contact||!distance){
    s.support=null;
    return;
  }
  // In the actor's coordinates the planted foot travels exactly the
  // opposite distance. Use resolved movement, including wall slides.
  const foot=s.support;
  if(foot&&foot.dir===dir&&foot.half===step.half){
    foot.x-=dx;
    foot.y-=dy;
  }else{
    const remaining=(step.centre-step.t)*stepLength;
    const wide=(dir===2||dir===6)?(step.half?-1.75:1.25):0;
    s.support={dir,half:step.half,x:dx/distance*remaining+wide,y:dy/distance*remaining};
  }
}
