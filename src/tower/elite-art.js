// Five poses per strip. The four non-lateral rows look south, south-east,
// north and north-east. The renderer mirrors the two diagonal strips.
export function elitePose(enemy,time,attack,row,reduced,fade) {
  const {kind,moving,bound,hurt}=enemy;
  const cat=kind==='panther',profile=row===undefined;
  const side=pose=>({sheet:'side',pose});
  const turn=pose=>({sheet:'turns',pose:row*5+pose});
  const rest=pose=>({sheet:'idle',pose:row*5+pose});
  const gait=i=>profile?side(5+i):{sheet:'stride',pose:row*5+i};
  if(fade) {
    const step=Math.min(4,Math.floor(fade*7));
    if(profile) return side(15+step);
    if(step===0) return rest(3);
    if(step===1) return turn(1);
    if(step===2) return rest(4);
    return turn(4);
  }
  if(attack) {
    const {skill,age,windup,travel,resolved}=attack;
    const t=age/windup,after=age-windup-(travel??0);
    if(skill==='gust' && !resolved && t>=1) return gait(Math.floor((age-windup)*18)%5);
    const spell=skill==='venom' || skill==='bond' || skill==='snare';
    if(!profile) {
      if(resolved) return after>.2?rest(0):turn(spell?1:3);
      if(skill==='gust' || skill==='veil') return turn(t<.24?0:1);
      if(spell && !cat) return t<.2?rest(1):t<.45?rest(3):t<.82?turn(2):turn(0);
      return turn(t<.18?0:t<.43?1:2);
    }
    if(spell) {
      const release=skill==='venom'?.57:1;
      const pose=resolved?4:t<release*.23?0:t<release*.43?1:t<release*.76?2:t<release?3:4;
      return {sheet:'attacks',pose};
    }
    if(skill==='gust' || skill==='veil') return side(resolved?3:t<.2?2:t<.47?3:4);
    if(resolved) return side(cat?(after<.18?13:14):(after<.14?12:after<.24?13:14));
    return side(10+(cat?(t<.2?0:t<.5?1:2):(t<.27?0:1)));
  }
  if(!reduced && moving && !bound) return gait(Math.floor(time*(cat?12:8))%5);
  if(!reduced && hurt>0) return profile?side(15):rest(3);
  const breath=reduced?0:Math.floor(time*4)%10;
  return profile?side((cat?[0,0,1,1,2,2,1,1,0,0]:[0,1,2,3,4,3,2,1,0,0])[breath]):
    rest([0,0,0,1,1,0,0,2,2,0][breath]);
}
