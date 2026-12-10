export const kheTrucLayout={
  spawn:[640,358], court:[502,277,276,172], lowerCourt:[506,606,268,156],
  bounds:[38,243,1242,866], northView:92, gateY:883,
  pond:{x:991,y:420,rx:92,ry:65}, hall:[640,231,410,139],
  beds:[[153,285,245,231],[883,337,330,173],[140,679,245,133],[895,675,245,140]]
};

export function kheTerrainNoise(x,y) {
  return Math.sin(x*.041+y*.054)*.39+Math.sin(y*.087-x*.069)*.28+Math.sin(x*.137+y*.195)*.16;
}

export function kheWaterAt(x,y,pad=0) {
  const pond=kheTrucLayout.pond;
  return ((x-pond.x)/(pond.rx+pad))**2+((y-pond.y)/(pond.ry+pad))**2<1+kheTerrainNoise(x,y)*.085;
}

export function kheTrucCanWalk(x,y) {
  const [left,top,right,bottom]=kheTrucLayout.bounds;
  return x>=left && x<=right && y>=top && y<=bottom && !kheWaterAt(x,y,1) &&
    !kheTrucLayout.beds.some(([a,b,w,h])=>x>a-2 && x<a+w+2 && y>b-2 && y<b+h+2);
}
