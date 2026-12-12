import {kunBranch} from '../src/characters/kun.js';
import {canWalk as pondWalk} from '../src/maps/lien-vu/layout.js';
import {tigerFlockBounds,tigerTraits,wildTigerSites} from '../src/characters/tiger.js';
import {randomInt} from 'node:crypto';
import {
  craneCaptureMs, craneCaptureRange, craneFlockBounds, cranePotentialMax, cranePotentialMin,
  cranePotentialParts, craneRespawnMs, craneTraits, wildCraneSites
} from '../src/characters/crane.js';
import {deerFlockBounds,deerTraits,wildDeerSites} from '../src/characters/deer.js';
import {directionFromVector} from '../src/characters/directions.js';
import {kheTrucCanWalk} from '../src/maps/khe-truc-layout.js';

const separation=35;
const normalSpeed=20;
const maxTickMs=200;
const mountFlocks=[
  {sites:kunBranch.wildSites,bounds:kunBranch.flockBounds,name:'Linh Ngư',traits:kunBranch.traits},
  {sites:wildCraneSites,bounds:craneFlockBounds,name:'Hạc',traits:craneTraits},
  {sites:wildDeerSites,bounds:deerFlockBounds,name:'Lộc',traits:deerTraits},
  {sites:wildTigerSites,bounds:tigerFlockBounds,name:'Hổ',traits:tigerTraits}
];

export function createCraneCapture({random=randomInt,includeDeer=false,includeTiger=false,includeKun=false}={}) {
  const flocks=mountFlocks.filter(({sites})=>sites===kunBranch.wildSites?includeKun:sites===wildCraneSites || (sites===wildDeerSites?includeDeer:includeTiger));
  const attempts=new Map();
  const birds=new Map();
  let previousTick=Date.now();

  function free(x,y,except,spacing=separation,bounds=except?.flock.bounds) {
    if (!(bounds===kunBranch.flockBounds?pondWalk:kheTrucCanWalk)(x,y)) return false;
    for (const bird of birds.values()) {
      if (bird.flock.bounds===bounds && bird!==except && !bird.respawnAt && Math.hypot(bird.x-x,bird.y-y)<spacing) return false;
    }
    return true;
  }

  function findSpawn(bounds) {
    const {left,right,top,bottom}=bounds;
    for (let i=0;i<48;i++) {
      const x=random(left,right+1), y=random(top,bottom+1);
      if (free(x,y,undefined,separation+5,bounds)) return {x,y};
    }
    // Fall back to a spaced grid if the random samples hit occupied spots.
    for (let y=top;y<=bottom;y+=10) for (let x=left;x<=right;x+=10) {
      if (free(x,y,undefined,separation,bounds)) return {x,y};
    }
  }

  function spawn(site,flock,now) {
    const position=findSpawn(flock.bounds);
    if (!position) return;
    const potential=Array.from({length:cranePotentialParts},()=>random(cranePotentialMin,cranePotentialMax+1));
    const profile=Object.freeze({trait:random(1,flock.traits.length),potential:Object.freeze(potential)});
    birds.set(site.id,{site,flock,profile,...position,d:random(0,2)?1:-1,moving:false,
      wakeAt:now+random(300,1501),speed:normalSpeed+random(-4,7)});
  }

  for (const flock of flocks) for (const site of flock.sites) spawn(site,flock,previousTick);

  function pickDestination(bird,now) {
    const {left,right,top,bottom}=bird.flock.bounds;
    for (let i=0;i<20;i++) {
      const x=random(left,right+1), y=random(top,bottom+1);
      const distance=Math.hypot(x-bird.x,y-bird.y);
      if (distance<24 || distance>118 || !free(x,y,bird)) continue;
      bird.destination={x,y};
      return;
    }
    bird.wakeAt=now+random(450,1001);
  }

  function roam(bird,seconds,now) {
    if (attempts.has(bird.site.id)) return;
    if (!bird.destination && now>=bird.wakeAt) pickDestination(bird,now);
    if (!bird.destination || seconds<=0) return;
    const {x,y}=bird.destination;
    const dx=x-bird.x, dy=y-bird.y;
    const distance=Math.hypot(dx,dy);
    const step=Math.min(distance,bird.speed*seconds);
    const nextX=distance ? bird.x+dx*step/distance : x;
    const nextY=distance ? bird.y+dy*step/distance : y;
    if (step && free(nextX,nextY,bird)) {
      bird.x=nextX;
      bird.y=nextY;
      bird.d=directionFromVector(dx,dy);
      bird.moving=true;
      if (step<distance) return;
      bird.wakeAt=now+random(650,2601);
    } else {
      bird.wakeAt=now+random(350,951);
    }
    bird.destination=undefined;
    bird.moving=false;
  }

  function valid(attempt,now) {
    const {player,bird,x,y,hurtAt}=attempt;
    const state=player.state;
    return !attempt.cancelled && !bird.respawnAt && state && player.ws.readyState===player.ws.OPEN &&
      !player.disconnectUntil && !player.health.deadUntil && player.health.hurtAt===hurtAt && !player.health.meditator &&
      player.map===bird.site.map && Math.hypot(state.x-bird.x,state.y-bird.y)<=craneCaptureRange &&
      Math.hypot(state.x-x,state.y-y)<=10 && !state.mt && !state.j && !state.da && !state.f &&
      !player.craneFlight && player.stunUntil<=now;
  }

  function begin(player,site,now) {
    const bird=birds.get(site.id);
    if (!bird || bird.respawnAt) return {error:'Thú này đang hồi lại.'};
    const {name}=bird.flock;
    if (!player?.state) return {error:`Hãy đến gần ${name} để thuần hóa.`};
    if (!player.mountSlotFree) return {error:'Cần một ô thú cưỡi trống.'};
    if (attempts.has(site.id)) return {error:`Đã có người đang thuần hóa con ${name} này.`};
    if (player.craneCapture) return {error:'Bạn đang thuần hóa một con thú khác.'};
    const {x,y}=player.state;
    const attempt={player,bird,x,y,start:now,hurtAt:player.health.hurtAt,cancelled:false};
    if (!valid(attempt,now)) return {error:`Hãy xuống thú cưỡi, đứng yên gần ${name} rồi thử lại.`};

    const ready=new Promise(resolve=>{attempt.finish=resolve;});
    const cancel=()=>{ attempt.cancelled=true; attempt.finish(false); };
    attempts.set(site.id,attempt);
    player.craneCapture=attempt;
    bird.moving=false;
    return {ready,cancel,profile:bird.profile,
      validate:()=>Date.now()-now>=craneCaptureMs && valid(attempt,Date.now()),
      commit:()=>{bird.respawnAt??=Date.now()+craneRespawnMs;},
      release() {
        if (attempts.get(site.id)===attempt) attempts.delete(site.id);
        if (player.craneCapture===attempt) player.craneCapture=undefined;
        cancel();
      }
    };
  }

  function tick(now) {
    const seconds=Math.min(maxTickMs,Math.max(0,now-previousTick))/1000;
    previousTick=now;
    for (const flock of flocks) for (const site of flock.sites) {
      const bird=birds.get(site.id);
      if (!bird || bird.respawnAt && now>=bird.respawnAt) spawn(site,flock,now);
      else if (!bird.respawnAt) roam(bird,seconds,now);
    }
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
      return {id:attempt.bird.site.id,elapsed:Math.min(craneCaptureMs,now-attempt.start)};
    }
  }

  function snapshot(map) {
    const active=[],gone=[];
    for (const [id,bird] of birds) {
      if (map && bird.site.map!==map) continue;
      if (bird.respawnAt) gone.push(id);
      else active.push({id,...(bird.site.kind&&{kind:bird.site.kind}),x:Math.round(bird.x*10)/10,y:Math.round(bird.y*10)/10,d:bird.d,moving:bird.moving});
    }
    return {birds:active,gone,busy:[...attempts.keys()].filter(id=>!map || birds.get(id).site.map===map)};
  }

  return {begin,tick,progress,snapshot,
    close() {
      for (const attempt of attempts.values()) {
        attempt.cancelled=true;
        attempt.finish(false);
      }
    }
  };
}
