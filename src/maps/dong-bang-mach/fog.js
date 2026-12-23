import {canvas} from '../../engine/pixels.js';
import {floorAt, isBossRoom, mapWidth, mapHeight} from './layout.js';

const step = 16;
const columns = Math.ceil(mapWidth/step), rows = Math.ceil(mapHeight/step);
const radius = 436;
const rim = 24;

export function createExploration(terrainAt = floorAt) {
  const cells = new Uint8Array(columns*rows);
  let lastCol, lastRow, revision = 0;
  let fullyRevealed=false;

  function visibleFrom(x,y,targetX,targetY) {
    const dx=targetX-x, dy=targetY-y;
    const distance=Math.hypot(dx,dy);
    // Show the near face of the cliff, while stopping light from crossing the gap.
    let hasSeenEdge=false;
    for (let d=step; d<=distance; d+=step) {
      const onFloor=terrainAt(x+dx*d/distance,y+dy*d/distance);
      if (!onFloor) {
        if (distance-d>rim) return false;
        hasSeenEdge=true;
      } else if (hasSeenEdge) return false;
    }
    return !hasSeenEdge || !terrainAt(targetX,targetY);
  }

  let boosted=false, dirty;
  function reveal(x,y,lit=false) {
    if (fullyRevealed) return;
    if (isBossRoom(x,y)) {
      fullyRevealed=true;
      revision++;
      return;
    }
    const col=Math.floor(x/step), row=Math.floor(y/step);
    if (col===lastCol && row===lastRow && lit===boosted) return;
    boosted=lit;
    if (!terrainAt(x,y)) return;
    lastCol=col;
    lastRow=row;

    let left=columns,top=rows,right=-1,bottom=-1;
    const sight=radius*(lit?1.42:1);
    const reach=Math.ceil(sight/step);
    for (let r=Math.max(0,row-reach); r<=Math.min(rows-1,row+reach); r++) {
      for (let c=Math.max(0,col-reach); c<=Math.min(columns-1,col+reach); c++) {
        const i=r*columns+c;
        if (cells[i]) continue;
        const px=(c+.5)*step, py=(r+.5)*step;
        if (Math.hypot(px-x,py-y)>sight || !visibleFrom(x,y,px,py)) continue;
        cells[i]=1;
        left=Math.min(left,c);right=Math.max(right,c);
        top=Math.min(top,r);bottom=Math.max(bottom,r);
      }
    }
    if (right>=0) {
      dirty={left,top,right,bottom};
      revision++;
    }
  }

  function isExplored(x,y) {
    return x>=0 && y>=0 && x<mapWidth && y<mapHeight &&
      (fullyRevealed || cells[Math.floor(y/step)*columns+Math.floor(x/step)]===1);
  }

  return {cells, reveal, isExplored, get dirty(){return dirty;}, get revision(){ return revision; }, get fullyRevealed(){ return fullyRevealed; }};
}

export function createFog(exploration) {
  const mask=canvas(columns,rows);
  const g=mask.getContext('2d');
  const pixels=g.createImageData(columns,rows);
  let drawnRevision=-1;

  for (let y=0; y<rows; y++) {
    for (let x=0; x<columns; x++) {
      const i=(y*columns+x)*4;
      const cloud=(Math.sin(x*.095+y*.12)+Math.cos(y*.18-x*.038))*2.7;
      pixels.data[i]=15+cloud;
      pixels.data[i+1]=24+cloud;
      pixels.data[i+2]=40+cloud*1.5;
    }
  }

  function draw(ctx,x,y,width,height) {
    if (exploration.fullyRevealed) return;
    if (drawnRevision!==exploration.revision) {
      // A resumed or skipped frame may span multiple reveals.
      const patch=drawnRevision>=0 && drawnRevision+1===exploration.revision && exploration.dirty;
      const {left,top,right,bottom}=patch || {left:0,top:0,right:columns-1,bottom:rows-1};
      for(let r=top;r<=bottom;r++)for(let c=left;c<=right;c++){
        const i=r*columns+c;
        pixels.data[i*4+3]=exploration.cells[i] ? 0 : 255;
      }
      g.putImageData(pixels,0,0,left,top,right-left+1,bottom-top+1);
      drawnRevision=exploration.revision;
    }
    ctx.save();
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(mask,x,y,width,height);
    ctx.restore();
  }

  return {
    reveal:exploration.reveal, isExplored:exploration.isExplored, draw,
    get revision(){ return exploration.revision; }
  };
}
