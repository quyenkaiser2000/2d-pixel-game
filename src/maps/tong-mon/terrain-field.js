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
