export const kunAngles=[1,3,4,2,-2,-1,-4,-3];
export const kunCycles={
  swim:{start:0,count:14,period:.78},
  rest:{start:14,count:6,period:1.52},
  sprint:{start:20,count:10,period:.48}
};
export const kunStride=30;

export function kunGait(actor) {
  if (!actor.stride) return 'rest';
  if (actor.kunMode==='swim') return 'swim';
  return actor.kunMode==='sprint' || actor.kunChasing || actor.lootSpeedBoost===true ||
    actor.deerBoost>1 || actor.tigerBoost>1 || actor.craneRate>1 ? 'sprint':'swim';
}

export function createKunMotion() {
  const states=new WeakMap();
  return (actor,rank,time,reduced)=>{
    const key=actor.motionKey??actor;
    const mode=kunGait(actor);
    const cycle=kunCycles[mode];
    const previous=states.get(key);
    const period=cycle.period*(1+rank*.09)*(actor.ridePath===1 ? .84 : actor.ridePath===2 ? 1.18 : 1);
    const phase=reduced?0:previous && time>=previous.time
      ? (previous.phase+(time-previous.time)/period)%1 : time/period%1;
    states.set(key,{time,phase});
    const angle=kunAngles.indexOf(actor.direction);
    const step=Math.floor(phase*cycle.count);
    return {
      phase,index:(angle<0?3:angle)*kunStride+cycle.start+step,
      lean:mode==='rest'?0:(mode==='sprint'?.12:.045)+.025*Math.sin(phase*2*Math.PI),
      lift:Math.sin(phase*2*Math.PI)*(mode==='rest'?.35:mode==='swim'?.6:.8)
    };
  };
}
