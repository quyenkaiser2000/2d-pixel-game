const sources={
  'dong-bang-mach':()=>import('./dong-bang-mach/terrain.js'),
  'thien-loi':()=>import('./thien-loi/terrain.js'),
  'xich-diem':()=>import('./xich-diem/terrain.js'),
  'van-moc':()=>import('./van-moc/terrain.js'),
  'kiem-trung':()=>import('./kiem-trung/terrain.js')
};
function surface(w,h){
  const canvas=new OffscreenCanvas(w,h);
  canvas.getContext('2d',{willReadFrequently:true});
  return canvas;
}
let paint,paintCourt;
self.onmessage=async({data:{id,x,y,court}})=>{
  try{
    if(court)paintCourt??=(id==='thien-loi'?await import('./thien-loi/scenery.js'):await sources[id]()).paintCourt;
    else paint??=(await sources[id]()).paintTile;
    const bitmap=(court?paintCourt(...court,surface):paint(x,y,surface)).transferToImageBitmap();
    // Leave time for the visible canvas on devices with few CPU cores.
    setTimeout(()=>self.postMessage({x,y,court,bitmap},[bitmap]),12);
  }catch(error){
    // Surface module and canvas failures as worker errors for synchronous fallback.
    setTimeout(()=>{throw error;},0);
  }
};
