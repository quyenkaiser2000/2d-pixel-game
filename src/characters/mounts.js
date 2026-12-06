export const defaultMount = Object.freeze({
  id:'long-lan-xich-ngoc',
  name:'Long Lân Xích Ngọc',
  description:'Linh thú vảy đỏ, bờm lửa và yên ngọc, dùng để di chuyển trên bản đồ.',
  speedMultiplier:1.25,
  portrait:new URL('../../assets/mounts/long-lan-chan-dung.webp', import.meta.url).href
});

export const mountCatalog = Object.freeze([defaultMount]);
const mountsById = new Map(mountCatalog.map(mount => [mount.id, mount]));

export function getMount(id) {
  return mountsById.get(id);
}
