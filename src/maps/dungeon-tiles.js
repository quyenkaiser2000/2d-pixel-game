// Keep the visible terrain synchronous for entry, teleports and browsers
// without workers. Prepare the surrounding ring while the camera travels.
export function createDungeonTiles(id,span,paint,maxTiles,courts=[]){
  const cache=new Map(),plazas=new Map();
  let worker,busy=false,queue=[],bounds='';
  const key=(x,y)=>y*10000+x;
  function remember(k,image,store=cache){
    const limit=store===cache?maxTiles:3;
    store.delete(k);
    store.set(k,image);
    while(store.size>limit){
      const oldest=store.keys().next().value;
      store.get(oldest).close?.();
      store.delete(oldest);
    }
  }
  function stop(){
    worker?.terminate();
    worker=undefined;
    queue=[];
  }
  function pump(){
    while(worker && !busy && queue.length){
      const {x,y,court}=queue.shift();
      if(court ? plazas.has(key(court[0],court[1])) : cache.has(key(x,y)))continue;
      busy=true;
      worker.postMessage(court ? {id,court} : {id,x,y});
    }
  }
  if(typeof Worker!=='undefined' && typeof OffscreenCanvas!=='undefined'){
    try{
      worker=new Worker(new URL('./dungeon-tiles-worker.js',import.meta.url),{type:'module'});
      worker.onerror=stop;
      worker.onmessage=({data:{x,y,court,bitmap}})=>{
        busy=false;
        const k=court ? key(court[0],court[1]) : key(x,y),store=court?plazas:cache;
        if(!worker || store.has(k))bitmap.close();
        else remember(k,bitmap,store);
        pump();
      };
    }catch{stop();}
  }
  function draw(g,x,y,width,height,place){
    const left=Math.floor(x/span)*span,top=Math.floor(y/span)*span;
    const right=Math.ceil((x+width)/span)*span,bottom=Math.ceil((y+height)/span)*span;
    const count=((right-left)/span+2)*((bottom-top)/span+2);
    // Quantize the look-ahead, so motion inside one tile can still trigger
    // the next batch without rebuilding the queue on every pixel.
    const margin=span/2;
    const next=[left,top,right,bottom,Math.floor((x-margin)/span),Math.floor((y-margin)/span),
      Math.ceil((x+width+margin)/span),Math.ceil((y+height+margin)/span)].join('/');
    if(next!==bounds){
      const first=!bounds;
      bounds=next;
      queue=[];
      // Skip speculation for whole-map captures.
      if((worker || first) && count<=maxTiles){
        for(let v=top-span;v<=bottom;v+=span)for(let u=left-span;u<=right;u+=span){
          if(u<0||v<0||cache.has(key(u,v)))continue;
          if(u>=left && u<right && v>=top && v<bottom)continue;
          const gap=Math.max(x-u-span,u-x-width,y-v-span,v-y-height);
          // During the initial draw the worker may still be loading its map.
          if(first && gap<96)remember(key(u,v),paint(u,v));
          else if(worker && (first || gap<=margin))queue.push({x:u,y:v,gap});
        }
        queue.sort((a,b)=>a.gap-b.gap);
        // Start the worker during entry even if the next strip is distant.
        if(first && queue.length)queue=queue.filter(p=>p.gap<=Math.max(margin,queue[0].gap));
        // Court artwork is larger than a tile. Queue it before its rim enters view.
        for(const court of courts){
          if(plazas.has(key(court[0],court[1])))continue;
          const [u,v,w,h]=court;
          const gap=Math.max(x-u-w,u-w-x-width,y-v-h,v-h-y-height);
          if(gap>40 && gap<span+margin)queue.push({court,gap:gap-100});
        }
        queue.sort((a,b)=>a.gap-b.gap);
        pump();
      }
    }
    for(let v=top;v<bottom;v+=span)for(let u=left;u<right;u+=span){
      const k=key(u,v),image=cache.get(k)??paint(u,v);
      remember(k,image);
      if(place)place(g,image,u,v,span);
      else g.drawImage(image,u,v,span,span);
    }
  }
  draw.court=(x,y,w,h,paintCourt)=>{
    const k=key(x,y),image=plazas.get(k)??paintCourt(x,y,w,h);
    remember(k,image,plazas);
    return image;
  };
  draw.dispose=()=>{
    stop();
    for(const image of cache.values())image.close?.();
    cache.clear();
    for(const image of plazas.values())image.close?.();
    plazas.clear();
  };
  return draw;
}
