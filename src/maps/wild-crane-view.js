import {clamp} from '../engine/pixels.js';

const interpolationMs=120;
const positionReset=52;

export function createWildCraneView() {
  const birds=new Map();
  let previous;

  return function view(snapshot,now) {
    if (snapshot!==previous) {
      previous=snapshot;
      const active=new Set();
      for (const state of snapshot?.birds??[]) {
        const {id,kind,x,y,d,moving}=state;
        active.add(id);
        const busy=snapshot.busy?.includes(id)??false;
        let bird=birds.get(id);
        if (!bird) {
          bird={id,kind,x,y,type:'wild-crane',w:108,h:86};
          birds.set(id,bird);
        }
        const reset=Math.hypot(x-bird.x,y-bird.y)>positionReset;
        Object.assign(bird,{
          fromX:reset?x:bird.x,fromY:reset?y:bird.y,toX:x,toY:y,at:now,d,moving,busy
        });
      }
      for (const id of birds.keys()) if (!active.has(id)) birds.delete(id);
    }
    for (const bird of birds.values()) {
      const amount=clamp((now-bird.at)/interpolationMs,0,1);
      bird.x=bird.fromX+(bird.toX-bird.fromX)*amount;
      bird.y=bird.fromY+(bird.toY-bird.fromY)*amount;
    }
    return birds.values();
  };
}
