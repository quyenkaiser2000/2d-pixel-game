import {canvas} from '../engine/pixels.js';

// The tongues are opaque, integer-aligned horizontal strokes. Resolve their
// overlaps in a small scratch buffer, then composite once above the sparks.
export function createFlameStamp(width,height,originX,originY) {
  const image=canvas(width,height);
  const ctx=image.getContext('2d');
  const frame=ctx.createImageData(width,height);
  const pixels=new Uint32Array(frame.data.buffer);
  const colors=new Map();
  function span(x,y,count,color) {
    let value=colors.get(color);
    if(value===undefined) {
      const rgb=parseInt(color.slice(1),16);
      value=new Uint32Array(Uint8Array.of(rgb>>16,rgb>>8,rgb,255).buffer)[0];
      colors.set(color,value);
    }
    const start=(originY+y)*width+originX+x;
    pixels.fill(value,start,start+count);
  }
  function draw(g) {
    ctx.putImageData(frame,0,0);
    g.drawImage(image,-originX,-originY);
    pixels.fill(0);
  }
  return {span,draw};
}
