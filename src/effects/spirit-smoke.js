import {canvas} from '../engine/pixels.js';

export const spiritSmokeUrl=new URL('../../assets/maps/tong-mon/ngu-hanh-khoi.webp',import.meta.url).href;
export const spiritSmokeTiles={kim:0,moc:1,thuy:2,hoa:3,tho:4};

/* Độ đậm và dày của luồng khí theo bậc Linh căn, từ Hạ tới Thiên. Bậc Hạ là nét khói gốc.
   spread: dải khói nở thêm về hai phía, tính theo bán kính. layers: số lớp chồng, càng nhiều càng đặc.
   opacity và glow: độ rõ và độ sáng khi vẽ lên cảnh. */
export const smokeGrades=Object.freeze([
  {spread:0,layers:1,opacity:1,glow:.15},
  {spread:.04,layers:3,opacity:1.05,glow:.15},
  {spread:.08,layers:5,opacity:1.1,glow:.16},
  {spread:.13,layers:8,opacity:1.16,glow:.18},
  {spread:.18,layers:11,opacity:1.22,glow:.2}
].map(Object.freeze));
// Phần nở ra ngoài cần khung rộng hơn ô ảnh gốc.
export const smokeReach=1.2;

// Góc của đuôi khói trong ảnh gốc. Từ đây khói chạy theo chiều kim đồng hồ tới mũi, hết khoảng 5/6 vòng.
const smokeTail=Math.PI/8;
const thickened=new WeakMap();
// Dựng sẵn nét khói dày một lần cho mỗi hành và bậc, nên lúc vẽ vẫn chỉ tốn hai lần chép ảnh như bậc Hạ.
function thickSmoke(atlas,element,grade) {
  if (!thickened.has(atlas)) thickened.set(atlas,new Map());
  const cache=thickened.get(atlas), key=element*smokeGrades.length+grade;
  if (cache.has(key)) return cache.get(key);
  const tile=atlas.naturalHeight, size=Math.ceil(tile*smokeReach), image=canvas(size,size), g=image.getContext('2d');
  const {spread,layers}=smokeGrades[grade];
  g.imageSmoothingEnabled=true;
  const stamp=width=>g.drawImage(atlas,element*tile,0,tile,tile,(size-width)/2,(size-width)/2,width,width);
  for (let i=0;i<layers;i++) stamp(tile*(1-spread+2*spread*i/(layers-1)));
  // Phần nở thêm tắt dần về đuôi và mũi khói, để đuôi vẫn mảnh, mũi vẫn nhọn.
  const fade=g.createConicGradient(smokeTail,size/2,size/2);
  for (const [at,alpha] of [[0,0],[.12,.05],[.4,1],[.72,1],[.83,0],[1,0]]) fade.addColorStop(at,`rgba(0,0,0,${alpha})`);
  g.globalCompositeOperation='destination-in';
  g.fillStyle=fade;
  g.fillRect(0,0,size,size);
  g.globalCompositeOperation='source-over';
  stamp(tile);
  if (grade>1) stamp(tile);
  cache.set(key,image);
  return image;
}

export function drawSpiritSmoke(ctx, atlas, element, radius, depth, angle, opacity, grade=0) {
  if (!atlas?.naturalWidth || opacity <= 0) return;
  const look = smokeGrades[grade] ?? smokeGrades[0], tile = atlas.naturalHeight;
  const thick = look.layers > 1 && thickSmoke(atlas, element, grade);
  const reach = thick ? radius * smokeReach : radius, alpha = Math.min(1, opacity * look.opacity);
  const paint = () => thick ? ctx.drawImage(thick, -reach, -reach, reach * 2, reach * 2)
    : ctx.drawImage(atlas, element * tile, 0, tile, tile, -reach, -reach, reach * 2, reach * 2);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.scale(1, depth);
  ctx.rotate(angle);
  paint();
  // Reuse the smoke alpha for the emitted light so the fringes stay soft.
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha * look.glow;
  paint();
  ctx.restore();
}
