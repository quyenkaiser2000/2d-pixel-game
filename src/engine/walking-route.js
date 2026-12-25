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

// Opposite of each entry in `directions`, so a blocked edge is recorded from both ends.
const opposite = [1,0,3,2,7,6,5,4];
// Short enough that the page keeps drawing at full rate while a long route is searched.
const sliceMs = 6;

class OpenNodes {
  nodes=[];
  ranks=[];

  get size() { return this.nodes.length; }

  push(node,rank) {
    const {nodes,ranks}=this;
    let index=nodes.length;
    nodes.push(node);
    ranks.push(rank);
    while(index>0){
      const parent=(index-1)>>1;
      if(ranks[parent]<=rank) break;
      nodes[index]=nodes[parent];
      ranks[index]=ranks[parent];
      index=parent;
    }
    nodes[index]=node;
    ranks[index]=rank;
  }

  pop() {
    const {nodes,ranks}=this;
    const best=nodes[0], node=nodes.pop(), rank=ranks.pop();
    if(!nodes.length) return best;
    let index=0;
    while(index*2+1<nodes.length){
      let next=index*2+1;
      if(next+1<nodes.length && ranks[next+1]<ranks[next]) next++;
      if(rank<=ranks[next]) break;
      nodes[index]=nodes[next];
      ranks[index]=ranks[next];
      index=next;
    }
    nodes[index]=node;
    ranks[index]=rank;
    return best;
  }
}

// Hand control back to the page between search slices. A message is not
// clamped like setTimeout(0), and keeps running while the tab is hidden.
function pause() {
  if(typeof MessageChannel==='undefined') return new Promise(resolve=>setTimeout(resolve,0));
  return new Promise(resolve=>{
    const channel=new MessageChannel();
    channel.port1.onmessage=()=>{
      channel.port1.close();
      resolve();
    };
    channel.port2.postMessage(0);
  });
}

// Walkability on a half-step lattice: even points are route nodes, odd points
// are the middles of the edges between them. Each point is sampled at most once
// per search, which replaces the full segment scan for every edge the search tries.
function createLattice(world) {
  const {mapWidth,mapHeight,canWalk}=world;
  const cols=Math.ceil(mapWidth/step), rows=Math.ceil(mapHeight/step);
  const width=cols*2-1, half=step/2;
  const samples=new Int8Array(width*(rows*2-1));
  const sample=(fx,fy)=>{
    const index=fx+fy*width;
    if(!samples[index]) samples[index]=canWalk(fx*half,fy*half)?1:-1;
    return samples[index]===1;
  };
  return {cols,rows,canWalk,sample,
    indexOf:(col,row)=>col+row*cols,
    point:index=>({x:index%cols*step,y:Math.floor(index/cols)*step}),
    open:index=>sample(index%cols*2,Math.floor(index/cols)*2)};
}

function nearbyNodes(lattice,position,radius,connect) {
  const {cols,rows,indexOf,point,open,canWalk}=lattice;
  const x0=Math.round(position.x/step),y0=Math.round(position.y/step);
  const candidates=[];
  for(let row=Math.max(0,y0-radius);row<=Math.min(rows-1,y0+radius);row++){
    for(let col=Math.max(0,x0-radius);col<=Math.min(cols-1,x0+radius);col++){
      const index=indexOf(col,row), node=point(index);
      if(open(index) && (!connect || clearSegment(canWalk,position,node))) {
        candidates.push({index,gap:distance(position,node)});
      }
    }
  }
  return candidates.sort((a,b)=>a.gap-b.gap);
}

// The open node closest to a point, searched in growing rings around it.
function closestOpenNode(lattice,position) {
  const {cols,rows,indexOf,point,open}=lattice;
  const x0=Math.min(cols-1,Math.max(0,Math.round(position.x/step)));
  const y0=Math.min(rows-1,Math.max(0,Math.round(position.y/step)));
  let best, bestGap=Infinity;
  for(let radius=0;radius<Math.max(cols,rows);radius++){
    // Nodes in a later ring are at least `radius-1` steps away.
    if((radius-1)*step>bestGap) break;
    for(let row=y0-radius;row<=y0+radius;row++){
      if(row<0 || row>=rows) continue;
      const edge=row===y0-radius || row===y0+radius;
      for(let col=x0-radius;col<=x0+radius;col+=edge?1:radius*2||1){
        if(col<0 || col>=cols) continue;
        const index=indexOf(col,row);
        if(!open(index)) continue;
        const gap=distance(point(index),position);
        if(gap<bestGap) { best=index; bestGap=gap; }
      }
    }
  }
  return best;
}

/**
 * A walking route from `start` toward `requested`, as waypoints ending at the destination.
 * Returns null when the destination cannot be reached. With `nearest`, an unreachable or
 * blocked destination is replaced by the closest point the hero can actually walk to.
 */
export async function findWalkingRoute(world,start,requested,signal,{nearest=false}={}) {
  const {mapWidth,mapHeight,canWalk}=world;
  const inside=({x,y})=>x>=0 && y>=0 && x<mapWidth && y<mapHeight;
  if(!Number.isFinite(requested.x) || !Number.isFinite(requested.y) || !inside(requested) || signal?.aborted) return null;
  const lattice=createLattice(world);
  const {cols,rows,indexOf,point,open,sample}=lattice;

  const exact=canWalk(requested.x,requested.y);
  if(exact && clearSegment(canWalk,start,requested)) return [requested];
  let goals=nearbyNodes(lattice,requested,exact?2:4,exact).filter(({gap})=>gap<=(exact?18:32));
  let destination=exact?requested:goals[0] && point(goals[0].index);
  if(!goals.length) {
    if(!nearest) return null;
    const closest=closestOpenNode(lattice,requested);
    if(closest===undefined) return null;
    goals=[{index:closest,gap:0}];
    destination=point(closest);
  }
  if(!exact && clearSegment(canWalk,start,destination)) return Object.assign([destination],{nearest:true});
  const starts=nearbyNodes(lattice,start,2,true);
  if(!starts.length) return null;
  const goalNodes=new Set(exact?goals.map(goal=>goal.index):[goals[0].index]);

  // Edges are first judged on the lattice. Only the edges of a finished route get the
  // full segment scan; a failing edge is excluded and the search runs again.
  const blocked=new Set(), verified=new Set();
  const edgeClear=(from,direction)=>{
    const key=from*8+direction;
    if(verified.has(key)) return true;
    const [dx,dy]=directions[direction];
    const to=indexOf(from%cols+dx,Math.floor(from/cols)+dy);
    const clear=clearSegment(canWalk,point(from),point(to));
    (clear?verified:blocked).add(key).add(to*8+opposite[direction]);
    return clear;
  };

  const total=cols*rows;
  const score=new Float64Array(total), parent=new Int32Array(total), via=new Int8Array(total);
  const closed=new Uint8Array(total);
  let deadline=performance.now()+sliceMs;
  // True when the search was cancelled while the page had control.
  const yieldNow=async()=>{
    await pause();
    deadline=performance.now()+sliceMs;
    return Boolean(signal?.aborted);
  };
  for(let attempt=0;attempt<256;attempt++){
    score.fill(Infinity);
    parent.fill(-1);
    closed.fill(0);
    const queue=new OpenNodes();
    for(const {index,gap} of starts){
      score[index]=gap;
      queue.push(index,gap+distance(point(index),destination));
    }
    let reached=-1, closest=-1, closestGap=Infinity;
    while(queue.size){
      if(performance.now()>deadline && await yieldNow()) return null;
      const index=queue.pop();
      if(closed[index]) continue;
      closed[index]=1;
      if(goalNodes.has(index)) { reached=index; break; }
      const col=index%cols,row=Math.floor(index/cols), from=point(index), cost=score[index];
      const gap=distance(from,destination);
      if(gap<closestGap) { closest=index; closestGap=gap; }
      for(let direction=0;direction<8;direction++){
        const [dx,dy]=directions[direction];
        const x=col+dx,y=row+dy;
        if(x<0 || y<0 || x>=cols || y>=rows) continue;
        const next=indexOf(x,y);
        if(closed[next] || !open(next)) continue;
        if(dx && dy && (!open(indexOf(x,row)) || !open(indexOf(col,y)))) continue;
        if(!sample(col*2+dx,row*2+dy) || blocked.has(index*8+direction)) continue;
        const nextCost=cost+Math.hypot(dx,dy)*step;
        if(nextCost>=score[next]) continue;
        parent[next]=index;
        via[next]=direction;
        score[next]=nextCost;
        queue.push(next,nextCost+distance(point(next),destination));
      }
    }
    // The destination lies in another walkable area: walk to the closest place reached.
    let partial=false;
    if(reached<0) {
      // Not worth moving when no reachable place is closer than where the hero stands.
      if(!nearest || closest<0 || closestGap>=distance(start,destination)) return null;
      reached=closest;
      partial=true;
    }
    const nodes=[];
    for(let cursor=reached;cursor!==-1;cursor=parent[cursor]) nodes.push(cursor);
    nodes.reverse();
    let valid=true;
    for(let i=1;i<nodes.length;i++){
      if(performance.now()>deadline && await yieldNow()) return null;
      if(edgeClear(nodes[i-1],via[nodes[i]])) continue;
      valid=false;
      break;
    }
    if(!valid) continue;
    const result=nodes.map(point);
    if(!partial) result.push(destination);
    // Collapse nearby segments only when their full length remains walkable.
    const route=[];
    for(let i=0,anchor=start;i<result.length;){
      if(performance.now()>deadline && await yieldNow()) return null;
      let next=Math.min(i+9,result.length-1);
      while(next>i && !clearSegment(canWalk,anchor,result[next])) next--;
      anchor=result[next];
      route.push(anchor);
      i=next+1;
    }
    return !exact || partial ? Object.assign(route,{nearest:true}) : route;
  }
  return null;
}

const stallSeconds=.6, maxRetries=4, retryProgress=40;

export function createAutoRun(world) {
  let search, route=[], cursor=0, manual=false, nearestRoute=false;
  // Đường bị vướng giữa chừng: chờ một khung hình cho vị trí khớp lại với máy chủ rồi tìm đường tiếp.
  let resume=false, retries=0, retriedAt, progress;

  function cancel(hero) {
    resume=false;
    retries=0;
    retriedAt=progress=hero.runStalled=undefined;
    manual=false;
    search?.abort();
    search=undefined;
    route=[];
    cursor=0;
    hero.destination=undefined;
  }

  async function goTo(hero,x,y,{arrivalRadius=0,manual:byMouse=false,nearest=false}={}) {
    cancel(hero);
    nearestRoute=false;
    if(hero.hp<=0) return false;
    const goal={x,y}, start={x:hero.x,y:hero.y};
    if(arrivalRadius>0 && distance(start,goal)<arrivalRadius) return true;
    manual=byMouse;
    const pending=new AbortController();
    search=pending;
    const next=await findWalkingRoute(world,start,goal,pending.signal,{nearest});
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
    nearestRoute=Boolean(next.nearest);
    route=next;
    hero.destination=route.at(-1);
    return true;
  }

  // Trả về false khi thử mãi không nhích lên được, lúc đó mới thật sự dừng.
  function blocked(hero) {
    if(!hero.destination) return false;
    if(!retriedAt || distance(retriedAt,hero)>retryProgress) retries=0;
    if(++retries>maxRetries) return false;
    retriedAt={x:hero.x,y:hero.y};
    route=[];
    cursor=0;
    progress=undefined;
    resume=hero.runStalled=true;
    return true;
  }

  function continueRun(hero) {
    resume=false;
    hero.runStalled=undefined;
    const end=hero.destination, pending=new AbortController();
    search=pending;
    void findWalkingRoute(world,{x:hero.x,y:hero.y},end,pending.signal).then(next=>{
      if(pending.signal.aborted) return;
      search=undefined;
      if(!next || next.nearest || hero.hp<=0) return cancel(hero);
      // Giữ nguyên đối tượng đích: nơi gọi dùng nó để biết vẫn là chuyến đi cũ.
      route=[...next.slice(0,-1),end];
    },()=>{ if(!pending.signal.aborted) cancel(hero); });
  }

  // Đi mãi mà không gần điểm kế tiếp hơn, vì máy chủ đang vướng và kéo lại.
  function watch(hero,point,seconds) {
    const gap=distance(hero,point);
    if(progress?.point!==point || gap<progress.gap-3) progress={point,gap,idle:0};
    else progress.idle+=Math.min(.05,seconds);
    if(progress.idle<stallSeconds) return false;
    if(!blocked(hero)) cancel(hero);
    return true;
  }

  function target(hero) {
    if(resume) continueRun(hero);
    while(cursor<route.length && hero.x===route[cursor].x && hero.y===route[cursor].y) cursor++;
    if(cursor===route.length && route.length) cancel(hero);
    return route[cursor];
  }

  // Keep a short preview for the server between movement packets.
  function ahead(){
    if(cursor+1<route.length) return route.slice(cursor+1,cursor+4).map(({x,y})=>[x,y]);
  }

  // nearest: the last route ends at the closest reachable place instead of the requested point.
  return {goTo,cancel,target,ahead,blocked,watch,get manual(){return manual;},get nearest(){return nearestRoute;}};
}
