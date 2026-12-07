import {loadAtlases} from '../engine/assets.js';

const files = {lamPhongCon:new URL('../../assets/mounts/lam-phong-cuoi-con.webp', import.meta.url).href};
let image, pending, retryAfter = 0;

export function preloadLamPhongCon() {
  if (!pending && Date.now() >= retryAfter) {
    pending = loadAtlases(files).then(atlases => {
      image = atlases.lamPhongCon;
    }).catch(() => {
      pending = undefined;
      retryAfter = Date.now()+10000;
    });
  }
  return pending;
}

export function lamPhongConImage() {
  if (!image) preloadLamPhongCon();
  return image;
}
