function node(x,y,seed) {
  let hash=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1274126177);
  hash=Math.imul(hash^(hash>>>13),1274126177);
  return ((hash^(hash>>>16))>>>0)/4294967296;
}

export {node as fieldNode};

export function field(x,y,seed) {
  const ix=Math.floor(x),iy=Math.floor(y);
  let tx=x-ix,ty=y-iy;
  tx=tx*tx*(3-2*tx);
  ty=ty*ty*(3-2*ty);
  const a=node(ix,iy,seed),b=node(ix,iy+1,seed);
  const upper=a+(node(ix+1,iy,seed)-a)*tx;
  const lower=b+(node(ix+1,iy+1,seed)-b)*tx;
  return upper+(lower-upper)*ty;
}

// One lattice cell of a row: the same arithmetic as field(), with the corners known.
function blendCell(out,blend,from,to,a,right,b,below,ty) {
  for(let i=from;i<to;i++) {
    const upper=a+right*blend[i],lower=b+below*blend[i];
    out[i]=upper+(lower-upper)*ty;
  }
}

// field() for one whole row of samples: field((x0+i)/sx, y, seed) for every i.
// Neighbours in a lattice cell share its corners, so they are hashed once per cell.
// The values match field() exactly.
export function fieldRow(x0,count,sx,seed) {
  const blend=new Float64Array(count),cells=[];
  for(let i=0;i<count;i++) {
    const x=(x0+i)/sx,ix=Math.floor(x),t=x-ix;
    if(cells.at(-1)?.ix!==ix) cells.push({ix,from:i,to:i});
    cells.at(-1).to=i+1;
    blend[i]=t*t*(3-2*t);
  }
  return (y,out)=>{
    const iy=Math.floor(y);
    let ty=y-iy;
    ty=ty*ty*(3-2*ty);
    let last,c,d;
    for(const {ix,from,to} of cells) {
      const a=last===ix?c:node(ix,iy,seed),b=last===ix?d:node(ix,iy+1,seed);
      last=ix+1;
      c=node(last,iy,seed);d=node(last,iy+1,seed);
      blendCell(out,blend,from,to,a,c-a,b,d-b,ty);
    }
    return out;
  };
}
