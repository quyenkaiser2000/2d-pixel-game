import {craneCaptureMs,craneRespawnMs} from '../src/characters/crane.js';
import {isNearItemPoint} from '../src/maps/harvest-sites.js';

export function createCraneCapture() {
  const attempts=new Map();
  const respawns=new Map();

  function valid(attempt,now) {
    const {player,site,x,y,hurtAt}=attempt;
    const state=player.state;
    return !attempt.cancelled && player.ws.readyState===player.ws.OPEN && !player.disconnectUntil &&
      !player.health.deadUntil && player.health.hurtAt===hurtAt && !player.health.meditator &&
      isNearItemPoint(site,player.map,state) && Math.hypot(state.x-x,state.y-y)<=10 &&
      !state.mt && !state.j && !state.da && !state.f && !player.craneFlight && player.stunUntil<=now;
  }

  function begin(player,site,now) {
    if (!player?.state) return {error:'Hãy đến gần Hạc để thuần hóa.'};
    if (!player.craneCaptureReady) return {error:'Cần Mồi Thuần Hạc và một ô thú cưỡi trống.'};
    if ((respawns.get(site.id)??0)>now) return {error:'Con Hạc này đang hồi lại.'};
    if (attempts.has(site.id)) return {error:'Đã có người đang thuần hóa con Hạc này.'};
    if (player.craneCapture) return {error:'Bạn đang thuần hóa Hạc.'};
    const {x,y}=player.state;
    const attempt={player,site,x,y,start:now,hurtAt:player.health.hurtAt,cancelled:false};
    if (!valid(attempt,now)) return {error:'Hãy xuống thú cưỡi, đứng yên gần Hạc rồi thử lại.'};
    const ready=new Promise(resolve=>{attempt.finish=resolve;});
    const cancel=()=>{ attempt.cancelled=true; attempt.finish(false); };
    attempts.set(site.id,attempt);
    player.craneCapture=attempt;
    return {ready,cancel,
      validate:()=>Date.now()-now>=craneCaptureMs && valid(attempt,Date.now()),
      commit:()=>{respawns.set(site.id,Date.now()+craneRespawnMs);},
      release() {
        attempts.delete(site.id);
        player.craneCapture=undefined;
        cancel();
      }
    };
  }

  function tick(now) {
    for (const [id,at] of respawns) if (now>=at) respawns.delete(id);
    for (const attempt of attempts.values()) {
      if (!valid(attempt,now)) {
        attempt.cancelled=true;
        attempt.finish(false);
      } else if (now-attempt.start>=craneCaptureMs) attempt.finish(true);
    }
  }

  function progress(player,now) {
    const attempt=player.craneCapture;
    if (attempt && !attempt.cancelled) {
      return {id:attempt.site.id,elapsed:Math.min(craneCaptureMs,now-attempt.start)};
    }
  }

  return {begin,tick,progress,
    snapshot:()=>({gone:[...respawns.keys()],busy:[...attempts.keys()]}),
    close() {for (const attempt of attempts.values()) attempt.finish(false);}
  };
}
