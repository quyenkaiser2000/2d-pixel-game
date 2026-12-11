export function buildBridge(definition) {
  const {points:[a,d],bend:[b,c],width}=definition;
  function sample(t) {
    const u=1-t;
    const point=(i)=>u**3*a[i]+3*u*u*t*b[i]+3*u*t*t*c[i]+t**3*d[i];
    const tangent=(i)=>u*u*(b[i]-a[i])+2*u*t*(c[i]-b[i])+t*t*(d[i]-c[i]);
    const tx=tangent(0),ty=tangent(1),length=Math.hypot(tx,ty);
    return {x:point(0),y:point(1),tx:tx/length,ty:ty/length};
  }
  const stations=Array.from({length:41},(_,i)=>sample(i/40));
  let length=0;
  const sections=stations.slice(1).map(({x,y},i)=>{
    const {x:ax,y:ay}=stations[i],dx=x-ax,dy=y-ay;
    const len=Math.hypot(dx,dy);
    length+=len;
    return {ax,ay,dx,dy,len,end:length};
  });
  function along(distance) {
    if(distance<=0) return stations[0];
    if(distance>=length) return stations.at(-1);
    const index=sections.findIndex(section=>section.end>=distance);
    const part=sections[index];
    const t=(distance-part.end+part.len)/part.len;
    return sample((index+t)/40);
  }
  const xs=stations.map(({x})=>x), ys=stations.map(({y})=>y), reach=width/2+44;
  const bounds={left:Math.min(...xs)-reach,right:Math.max(...xs)+reach,
    top:Math.min(...ys)-reach,bottom:Math.max(...ys)+reach+51};
  return {...definition,length,along,stations,sections,bounds};
}

export function bridgeOffset({x,y,tx,ty},lateral=0,along=0,drop=0) {
  return [x-ty*lateral+tx*along,y+tx*lateral+ty*along+drop];
}

export function bridgeDistance(bridge,x,y) {
  let nearest=Infinity, position=0, lateral=0;
  for(const {ax,ay,dx,dy,len,end} of bridge.sections) {
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(len*len)));
    const square=(x-ax-dx*t)**2+(y-ay-dy*t)**2;
    if(square<nearest) {
      nearest=square;
      position=end-len+len*t;
      lateral=(dx*(y-ay)-dy*(x-ax))/len;
    }
  }
  return {side:Math.sqrt(nearest),position,lateral};
}

export function fitBridgeToBanks(bridge,marginAt) {
  const {along,length,width,endApron}=bridge;
  const half=width/2, edge=half-3;
  const sampleCount=Math.ceil(length/3);
  const stations=Array.from({length:sampleCount+1},(_,i)=>length*i/sampleCount);
  const rails=[-edge,edge].map(lateral=>{
    const grounded=stations.map(distance=>marginAt(...bridgeOffset(along(distance),lateral))>=7);
    const firstGap=grounded.indexOf(false), lastGap=grounded.lastIndexOf(false);
    const first=stations[Math.max(0,firstGap-1)];
    const last=stations[Math.min(sampleCount,lastGap+1)];
    return firstGap===-1?{lateral,first:0,last:0}:{lateral,first,last};
  });
  const spans=rails.filter(({first,last})=>last>first);
  const start=spans.length?Math.min(...spans.map(({first})=>first)):length/2;
  const end=spans.length?Math.max(...spans.map(({last})=>last)):length/2;
  if(endApron) {
    const postStation=Math.min(length,end+5);
    for(const rail of spans) rail.last=postStation;
  }
  return {...bridge,rails,start,end};
}

export function onBridgeRail(bridge,{position,lateral}) {
  const postDepth=bridge.endApron?5:0;
  return bridge.rails.some(rail=>rail.last>rail.first && position>=rail.first && position<=rail.last+postDepth &&
    Math.abs(rail.lateral-lateral)<=4);
}

export function slideAlongBridge(bridge,x,y,dx,dy) {
  const {position,lateral}=bridgeDistance(bridge,x,y);
  const {tx,ty}=bridge.along(position);
  const advance=dx*tx+dy*ty;
  if(Math.abs(advance)<Math.hypot(dx,dy)*.5) return;
  // Follow the deck around a bend when movement catches its side.
  const inward=Math.sign(lateral)*Math.abs(advance)*.35;
  return [x+tx*advance+ty*inward,y+ty*advance-tx*inward];
}
