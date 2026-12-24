// Vẽ sẵn ảnh bản đồ nhỏ của Rừng Tuyết, để vào bản đồ không phải vẽ lại cả khu rừng.
// Chạy lại sau khi đổi địa hình hoặc hình vẽ Rừng Tuyết. Mở game bằng máy chủ tĩnh có
// phục vụ scripts/ rồi gõ vào console của trình duyệt:
// (await import('/scripts/snow-overview.mjs')).downloadOverview()
// Lưu vào assets/maps/rung-tuyet/overview.webp. Người chơi, quái và tên địa danh vẫn vẽ trực tiếp.
import {createMap} from '../src/maps/snow-forest.js';
import {canvas} from '../src/engine/pixels.js';
import {graphics,profiles} from '../src/engine/graphics.js';
import {loadGameFont} from '../src/engine/game-font.js';

export async function buildOverview() {
  await loadGameFont();
  const previous={...graphics};
  try {
    Object.assign(graphics,profiles.high);
    const world=createMap(canvas(16,16).getContext('2d'),()=>0);
    const output=canvas(world.mapWidth/2,world.mapHeight/2).getContext('2d');
    output.imageSmoothingQuality='high';
    output.drawImage(world.createOverview(),0,0,output.canvas.width,output.canvas.height);
    return output.canvas.toDataURL('image/webp',.9);
  } finally {
    Object.assign(graphics,previous);
  }
}

export async function downloadOverview() {
  const link=document.createElement('a');
  link.download='overview.webp';
  link.href=await buildOverview();
  link.click();
}
