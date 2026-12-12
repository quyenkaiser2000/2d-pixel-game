const step = 8;
const directions = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];

function distance(a,b) {
  return Math.hypot(a.x-b.x,a.y-b.y);
}

function clearSegment(canWalk,a,b) {
  const dx=b.x-a.x, dy=b.y-a.y;
  const length=Math.hypot(dx,dy);
  const count=Math.max(1,Math.ceil(length));
  for(let i=1;i<=count;i++){
    const t=i/count;
    const x=a.x+dx*t,y=a.y+dy*t;
    if(!canWalk(x,y)) return false;
    if(i===count) continue;
    // Keep shortcuts clear of corners even when a frame samples between route checks.
    const padding=Math.min(1,length*Math.min(t,1-t));
    const px=-dy/length*padding,py=dx/length*padding;
    if(!canWalk(x+px,y+py) || !canWalk(x-px,y-py)) return false;
  }
  return true;
}

class OpenNodes {
  nodes=[];

  push(node) {
    const queue=this.nodes;
    let index=queue.length;
    queue.push(node);
    while(index>0){
      const parent=(index-1)>>1;
      if(queue[parent].rank<=node.rank) break;
      queue[index]=queue[parent];
      index=parent;
    }
    queue[index]=node;
  }

  pop() {
    const queue=this.nodes;
    const best=queue[0], last=queue.pop();
    if(!queue.length) return best;
    let index=0;
    while(index*2+1<queue.length){
      let next=index*2+1;
      if(next+1<queue.length && queue[next+1].rank<queue[next].rank) next++;
      if(last.rank<=queue[next].rank) break;
      queue[index]=queue[next];
      index=next;
    }
    queue[index]=last;
    return best;
  }
}

export async function findWalkingRoute(world,start,requested,signal) {
  const {mapWidth,mapHeight,canWalk}=world;
  const inside=({x,y})=>x>=0 && y>=0 && x<mapWidth && y<mapHeight;
  if(!Number.isFinite(requested.x) || !Number.isFinite(requested.y) || !inside(requested) || signal?.aborted) return null;
  const cols=Math.ceil(mapWidth/step), rows=Math.ceil(mapHeight/step);
  const indexOf=(x,y)=>x+y*cols;
  const point=index=>({x:index%cols*step,y:Math.floor(index/cols)*step});
  const walkable=new Int8Array(cols*rows);
  function openAt(index) {
    if(!walkable[index]){
      const {x,y}=point(index);
      walkable[index]=canWalk(x,y)?1:-1;
    }
    return walkable[index]===1;
  }
  function nearby(position,radius,connect) {
    const x0=Math.round(position.x/step),y0=Math.round(position.y/step);
    const candidates=[];
    for(let row=Math.max(0,y0-radius);row<=Math.min(rows-1,y0+radius);row++){
      for(let col=Math.max(0,x0-radius);col<=Math.min(cols-1,x0+radius);col++){
        const index=indexOf(col,row), node=point(index);
        if(openAt(index) && (!connect || clearSegment(canWalk,position,node))) {
          candidates.push({index,gap:distance(position,node)});
        }
      }
    }
    return candidates.sort((a,b)=>a.gap-b.gap);
  }

  const exact=canWalk(requested.x,requested.y);
  if(exact && clearSegment(canWalk,start,requested)) return [requested];
  const goals=nearby(requested,exact?2:4,exact).filter(({gap})=>gap<=(exact?18:32));
  if(!goals.length) return null;
  const destination=exact?requested:point(goals[0].index);
  if(!exact && clearSegment(canWalk,start,destination)) return [destination];
  const starts=nearby(start,2,true);
  if(!starts.length) return null;
  const goalNodes=new Set(exact?goals.map(goal=>goal.index):[goals[0].index]);
  const score=new Float64Array(cols*rows).fill(Infinity);
  const parent=new Int32Array(cols*rows).fill(-1);
  const closed=new Uint8Array(cols*rows);
  const queue=new OpenNodes();
  for(const {index,gap} of starts){
    score[index]=gap;
    queue.push({index,cost:gap,rank:gap+distance(point(index),destination)});
  }

  let deadline=performance.now()+9;
  while(queue.nodes.length){
    if(performance.now()>deadline){
      await new Promise(resolve=>setTimeout(resolve,0));
      if(signal?.aborted) return null;
      deadline=performance.now()+9;
    }
    const {index,cost}=queue.pop();
    if(closed[index] || score[index]!==cost) continue;
    if(goalNodes.has(index)){
      const result=[destination];
      for(let cursor=index;cursor!==-1;cursor=parent[cursor]) result.push(point(cursor));
      result.reverse();
      // Collapse nearby segments only when their full length remains walkable.
      const route=[];
      for(let i=0,anchor=start;i<result.length;){
        let next=Math.min(i+9,result.length-1);
        while(next>i && !clearSegment(canWalk,anchor,result[next])) next--;
        anchor=result[next];
        route.push(anchor);
        i=next+1;
      }
      return route;
    }
    closed[index]=1;
    const col=index%cols,row=Math.floor(index/cols), from=point(index);
    for(const [dx,dy] of directions){
      const x=col+dx,y=row+dy;
      if(x<0 || y<0 || x>=cols || y>=rows) continue;
      const next=indexOf(x,y), to=point(next), nextCost=cost+Math.hypot(dx,dy)*step;
      if(closed[next] || nextCost>=score[next] || !openAt(next)) continue;
      if(dx && dy && (!openAt(indexOf(x,row)) || !openAt(indexOf(col,y)))) continue;
      if(!clearSegment(canWalk,from,to)) continue;
      parent[next]=index;
      score[next]=nextCost;
      queue.push({index:next,cost:nextCost,rank:nextCost+distance(to,destination)});
    }
  }
  return null;
}

export function createAutoRun(world) {
  let search, route=[], cursor=0, manual=false;

  function cancel(hero) {
    manual=false;
    search?.abort();
    search=undefined;
    route=[];
    cursor=0;
    hero.destination=undefined;
  }

  async function goTo(hero,x,y,{arrivalRadius=0,manual:byMouse=false}={}) {
    cancel(hero);
    if(hero.hp<=0) return false;
    const goal={x,y}, start={x:hero.x,y:hero.y};
    if(arrivalRadius>0 && distance(start,goal)<arrivalRadius) return true;
    manual=byMouse;
    const pending=new AbortController();
    search=pending;
    const next=await findWalkingRoute(world,start,goal,pending.signal);
    if(pending.signal.aborted) return false;
    search=undefined;
    if(!next || hero.hp<=0) return false;
    if(arrivalRadius>0) {
      const index=next.findIndex(point=>distance(point,goal)<arrivalRadius);
      if(index<0) return false;
      const point=next[index], previous=next[index-1] ?? start;
      const setback=Math.min(distance(previous,point),Math.max(0,arrivalRadius-distance(point,goal)-1));
      if(setback>0) {
        const fraction=setback/distance(previous,point);
        next[index]={x:point.x+(previous.x-point.x)*fraction,y:point.y+(previous.y-point.y)*fraction};
      }
      next.length=index+1;
    }
    route=next;
    hero.destination=route.at(-1);
    return true;
  }

  function target(hero) {
    while(cursor<route.length && hero.x===route[cursor].x && hero.y===route[cursor].y) cursor++;
    if(cursor===route.length && route.length) cancel(hero);
    return route[cursor];
  }

  return {goTo,cancel,target,get manual(){return manual;}};
}
