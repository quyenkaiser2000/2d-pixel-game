import {snowWolfId} from './snow-wolf-motion.js';

export const defaultMount = Object.freeze({
  id:'long-lan-xich-ngoc',
  name:'Long Lân Xích Ngọc',
  description:'Linh thú vảy đỏ, bờm lửa và yên ngọc, dùng để di chuyển trên bản đồ.',
  speedMultiplier:1.25,
  portrait:new URL('../../assets/mounts/long-lan-chan-dung.webp', import.meta.url).href
});

export const snowWolfMount = Object.freeze({
  id:snowWolfId,
  name:'Tuyết Lang',
  description:'Linh thú Rừng Tuyết. Tuyết Lang đi vài bước đầu rồi chuyển sang phi khi giữ hướng di chuyển.',
  speedMultiplier:1.25,
  portrait:new URL('../../assets/mounts/tuyet-lang-chan-dung.webp', import.meta.url).href
});

export const mountCatalog = Object.freeze([defaultMount, snowWolfMount]);
const mountsById = new Map(mountCatalog.map(mount => [mount.id, mount]));

export function getMount(id) {
  return mountsById.get(id);
}
