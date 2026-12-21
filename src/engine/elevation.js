// The simulation stays in plan coordinates. A unit of elevation is a unit
// of vertical lift at native zoom. Horizontal cuts must remain single-valued
// (the north face of a hill must rise by less than one unit per world unit).
export function createElevation(surfaceHeightAt,maxRise){
  function project(x,y,z=0,groundX=x,groundY=y){
    return [x,y-surfaceHeightAt(groundX,groundY)-z];
  }
  function groundPointAt(x,screenY){
    let low=screenY,high=low+maxRise;
    if(!surfaceHeightAt(x,low))return {x,y:low};
    if(surfaceHeightAt(x,high)===maxRise)return {x,y:high};
    // Invert y - height(x,y), including the steep face by the waterfall,
    // where adding the height under the cursor repeatedly would oscillate.
    for(let i=0;i<22;i++){
      const y=(low+high)*.5;
      if(y-surfaceHeightAt(x,y)<screenY)low=y;
      else high=y;
    }
    return {x,y:(low+high)*.5};
  }
  // Local ground plane in canvas coordinates. Its inverse lets a short
  // upright blade of grass survive projection when baked into the soil.
  function tangentAt(x,y){
    const dx=(surfaceHeightAt(x-4,y)-surfaceHeightAt(x+4,y))/8;
    const dy=1+(surfaceHeightAt(x,y-4)-surfaceHeightAt(x,y+4))/8;
    return {dx,dy};
  }
  return {surfaceHeightAt,project,groundPointAt,tangentAt,maxRise};
}

// Project only the static ground when a terrain tile is cached. Upright
// scenery and actors use their root projection, never this ground sampler.
// Adjacent tiles evaluate the same edge. A single texel of bleed at the top
// avoids fine cracks at fractional zoom without stretching the ground plane.
export function projectGroundTile(raw,left,top,span,surface,{surfaceHeightAt,maxRise}){
  const w=raw.width,density=w/span,extra=Math.ceil(maxRise*density);
  const source=raw.getContext('2d').getImageData(0,0,w,w);
  const pixels=new Uint32Array(source.data.buffer);
  const tile=surface(w,w+extra),ctx=tile.getContext('2d');
  const data=ctx.createImageData(w,w+extra),out=new Uint32Array(data.data.buffer);
  const stride=Math.max(1,Math.round(4*density));
  for(let col=0;col<w;col++){
    const x=left+(col+.5)/density;
    let edge=extra-density*surfaceHeightAt(x,top);
    let row=Math.max(0,Math.round(edge)-1);
    for(let start=0;start<w;start+=stride){
      const end=Math.min(w,start+stride);
      const next=end+extra-density*surfaceHeightAt(x,top+end/density);
      const scale=(end-start)/(next-edge),stop=Math.round(next);
      for(;row<stop;row++){
        const index=Math.max(0,Math.min(w-1,Math.floor(start+(row+.5-edge)*scale)));
        out[col+row*w]=pixels[col+index*w];
      }
      edge=next;
    }
  }
  ctx.putImageData(data,0,0);
  return tile;
}
