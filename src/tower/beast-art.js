// Rows for the non-lateral angles are front, front three-quarter, back,
// back three-quarter. The opposite flank uses the same gait, reflected.
export const beastColumns={alpha:5,rhino:5,cub:4};
const frame=(sheet,pose)=>({sheet,pose});
const side=i=>frame('side',i);
const strike=i=>frame('attacks',i);
const run=(row,i)=>row===undefined?side(5+i):frame('stride',row*5+i);

export function beastPose(enemy,time,attack,row,reduced,fade) {
  const {kind,moving,bound,hurt}=enemy;
  const lateral=row===undefined;
  const base=lateral?0:row*5;
  if(kind==='cub') {
    const pose=attack?attack.age/attack.windup<.64?1:3:
      !reduced && moving && !bound?[1,0,2,0][Math.floor(time*12)%4]:0;
    return frame('pack',(lateral?0:row+1)*4+pose);
  }
  if(fade) {
    const step=Math.min(4,Math.floor(fade*7));
    if(lateral) return side(15+step);
    if(step===0) return frame('idle',row*2+1);
    return frame('turns',base+(step===1?1:4));
  }
  if(attack) {
    const {skill,age,windup,resolved,travel}=attack;
    const t=age/windup;
    const after=age-windup-(travel??0);
    if(travel && t>=1 && !resolved) return run(row,Math.floor((age-windup)*17)%5);
    if(!lateral) {
      const turn=i=>frame('turns',base+i);
      if(travel) return turn(resolved?3:t<.24?0:1);
      if(skill==='bite') return turn(resolved?3:t<.22?0:1);
      if(resolved) return turn(after<.18?1:0);
      return turn(t<.17?0:t<.35?1:2);
    }
    if(skill==='pack') return side(resolved?after<.16?11:10:t<.18?0:t<.38?10:t<.64?11:12);
    if(skill==='howl') return strike(resolved?after<.16?2:0:Math.min(3,Math.floor(t*5)));
    if(skill==='bite') return strike(resolved?after<.13?6:7:t<.22?1:t<.5?4:5);
    if(skill==='tremor') return side(resolved?after<.18?14:3:t<.2?10:t<.42?11:t<.83?12:13);
    if(skill==='snare') return strike(resolved?after<.17?3:4:t<.31?0:t<.59?1:2);
    if(skill==='ram' && resolved) return strike(after<.13?6:7);
    if(resolved) return side(after<.15?4:2);
    return side(Math.min(4,Math.floor(t*6)));
  }
  if(!reduced && moving && !bound) return run(row,Math.floor(time*(kind==='alpha'?11:8))%5);
  if(!reduced && hurt>0) return lateral?side(15):frame('turns',base+1);
  const breath=reduced?0:[0,0,0,0,1,1,1,0][Math.floor(time*4)%8];
  return lateral?side(breath):frame('idle',row*2+breath);
}
