import {ellipse} from '../engine/pixels.js';

// All sheets use transparent, foot-aligned cells with the same pixel density.
export const sectRoles=['escort','smith','trainer','elder','herbalist','librarian','instructor','warden'];
export const townRoles=['ferry','fruit','fish','lotus','apprentice','accountant','lantern','porter'];

// Position relative to the arrival point. Keep the central path and travel trigger open.
export const arrivals={
  'tran-uyen-thu-trieu':{tile:7,dx:-78,dy:-10,role:'Hộ pháp Trấn Uyên'},
  'van-moc':    {tile:0,dx:-68,dy:-12,role:'Hộ pháp Vạn Mộc'},
  'xich-diem':  {tile:5,dx:-68,dy:-12,role:'Hộ pháp Xích Diễm'},
  'thien-loi':  {tile:7,dx:-68,dy:-12,role:'Hộ pháp Thiên Lôi'},
  'kiem-trung': {tile:8,dx:-68,dy:-12,role:'Người giữ Kiếm Trủng'},
  'tieu-vu':    {tile:0,dx:-58,dy:-8,role:'Người giữ Linh Trì'},
  'lien-vu':    {tile:1,dx:-54,dy:-8,role:'Người lái đò'},
  'vong-trieu': {tile:2,dx:-52,dy:-20,role:'Lính gác cổng trấn'},
  'sa-mac':     {tile:3,dx:-52,dy:-8,role:'Người dẫn đường sa mạc'},
  'rung-tuyet': {tile:4,dx:-77,dy:-61,role:'Trinh sát Tuyết Lâm'},
  'dung-nham':  {tile:5,dx:-56,dy:-8,role:'Hộ pháp Dung Nham'},
  'dong-bang-mach':{tile:6,dx:-66,dy:-8,role:'Trưởng lão Hàn Tinh'},
  'bac-minh':   {tile:7,dx:-56,dy:-8,role:'Tư tế Bắc Minh'},
  'khe-truc':   {tile:8,dx:-91,dy:-30,role:'Võ sư Khê Trúc'}
};

export function drawPerson(ctx,image,tile,x,y,h,columns=4) {
  if (!image || tile<0) return;
  const {a,d,e,f}=ctx.getTransform();
  const w=h*256/288;
  ctx.save();
  ellipse(ctx,'#16222b55',x,y,Math.round(h*.24),h*.067);
  // Sample once from the full sheet and align both feet to physical pixels.
  const left=(Math.round((x-w/2)*a+e)-e)/a;
  const bottom=(Math.round(y*d+f)-f)/d;
  const width=Math.round(w*a)/a,height=Math.round(h*d)/d;
  ctx.imageSmoothingEnabled=Math.abs(height*d)<288;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,tile%columns*256,Math.floor(tile/columns)*288,256,288,left,bottom-height,width,height);
  ctx.restore();
}

export function entrancePerson(map,world,image,reducedEffects) {
  const role=arrivals[map];
  if (!role || !image) return;
  const [sx,sy]=world.spawn;
  const x=sx+role.dx,y=sy+role.dy;
  return {x,y,draw(ctx) {
    const foot=y-(world.surfaceHeightAt?.(x,y)??0);
    drawPerson(ctx,image,role.tile,x,foot,50,3);
    if (!reducedEffects?.matches) drawSpirit(ctx,map,x,foot,50,performance.now()*0.001);
  }};
}

// Light originates at the relic, measured on a half-size 128 x 144 cell.
const relics={
  escort:[99,25,'82ffbc'], smith:[51,21,'ff8127'], trainer:[30,114,'ffc9bc'],
  elder:[102,30,'ffdc73'], herbalist:[85,56,'ffa6dd'], librarian:[89,49,'dbabff'],
  instructor:[73,45,'fff6c5'], warden:[98,20,'d395ff'],
  'tieu-vu':[97,44,'ffb9dd'], 'lien-vu':[108,14,'6affcb'], 'vong-trieu':[117,36,'ff983d'],
  'sa-mac':[106,26,'ffce61'], 'rung-tuyet':[111,33,'adfaff'], 'dung-nham':[105,35,'ff722c'],
  'dong-bang-mach':[105,20,'70daff'], 'bac-minh':[106,31,'58ecff'], 'khe-truc':[82,42,'b5ff83']
};

export function drawSpirit(ctx,id,x,y,h,time) {
  const relic=relics[id];
  if (!relic) return;
  const [u,v,tint]=relic;
  const phase=time*2+x;
  ctx.save();
  ctx.translate(x+(u-64)*h/144,y+(v-144)*h/144);
  const radius=h*(.15+.025*Math.sin(phase));
  const glow=ctx.createRadialGradient(0,0,0,0,0,radius);
  glow.addColorStop(0,'#'+tint+'98');
  glow.addColorStop(1,'#'+tint+'00');
  ctx.fillStyle=glow;
  ctx.fillRect(-radius,-radius,radius*2,radius*2);
  ctx.fillStyle='#'+tint;
  for(let i=0;i<4;i++) {
    const age=(time*.61+i*.25+u)%1;
    const dx=Math.sin(phase*.6+i*9)*h*.095;
    const dy=-age*h*.28;
    ctx.globalAlpha=Math.sin(age*Math.PI);
    ctx.fillRect(dx-.5,dy-1,1,2);
    ctx.fillRect(dx-1,dy-.5,2,1);
  }
  ctx.restore();
}
