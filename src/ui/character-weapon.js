import { wardrobePreview } from '../characters/heroine-previews.js';
import { getEquipmentItem } from '../characters/equipment.js';
import { drawProfileSword } from './profile-sword.js';

// Grip and finger masks are in native portrait pixels. Each mask follows the
// back of the hand up to the gap between the thumb and curled index finger.
// Reach is measured in the shared 432 × 400 profile canvas, independent of DPI.
const poses = {
  male: {
    grip:[336,813], angle:34, reach:242,
    fingers:'M314 764L359 764Q384 795 381 809L366 810Q358 816 370 838Q363 856 351 856Q334 860 321 848Q307 844 298 829Q295 822 314 764Z'
  },
  'lam-phong': {
    grip:[388,854], angle:32, reach:238,
    fingers:'M354 801Q380 788 408 802L431 835L412 854Q417 864 420 870Q419 888 403 891Q377 893 346 871Q342 862 354 801Z'
  },
  female: {
    grip:[266,1052], angle:31, reach:240,
    fingers:'M245 993L300 991L318 1040L298 1048Q289 1058 305 1087Q300 1108 280 1104Q248 1096 222 1063Q219 1057 245 993Z'
  },
  'nguyet-hoa': {
    grip:[291,978], angle:31, reach:240,
    fingers:'M272 925L322 925L337 972L322 976Q316 983 324 1007Q316 1027 301 1024Q270 1022 252 987Q249 979 272 925Z'
  },
  'truc-anh': {
    grip:[396,820], angle:33, reach:246,
    fingers:'M383 772L418 771Q430 799 429 812L416 816Q410 821 418 840Q415 857 398 851Q381 844 367 824Q365 821 383 772Z'
  },
  'thanh-lien': {
    grip:[395,836], angle:34, reach:239,
    fingers:'M384 769L418 785L435 824L418 827Q411 833 422 857Q417 876 397 874Q380 871 359 839Q358 833 384 769Z'
  }
};

function drawPortrait(ctx, image, pose, weapon) {
  const scale = 390 / image.height;
  const left = 199 - image.width * scale / 2;
  ctx.save();
  ctx.setTransform(ctx.canvas.width/432, 0, 0, ctx.canvas.height/400, 0, 0);
  ctx.clearRect(0,0,432,400);
  ctx.translate(left,5);
  ctx.scale(scale,scale);
  ctx.drawImage(image,0,0);
  if (weapon && pose) {
    ctx.save();
    ctx.translate(...pose.grip);
    ctx.rotate(pose.angle * Math.PI/180);
    ctx.scale(1/scale,1/scale);
    drawProfileSword(ctx,pose.reach,weapon);
    ctx.restore();

    // Reuse the original knuckles in front of the hilt without redrawing skin.
    ctx.clip(new Path2D(pose.fingers));
    ctx.drawImage(image,0,0);
  }
  ctx.restore();
}

function loadImage(src) {
  const image = new Image();
  image.src = src;
  return image.decode().then(() => image);
}

export function bindCharacterWeapon(canvas) {
  const ctx = canvas.getContext('2d');
  let current;
  return async (player) => {
    const {id,figure} = wardrobePreview(player);
    const key = id === 'default' ? player.appearance : id;
    const weapon = getEquipmentItem(player.equipment.equipped.weapon);
    if (current?.key === key && current.weapon === weapon &&
        (!current.retryAt || performance.now() < current.retryAt)) return;
    const pose = poses[key];
    const src = pose ? new URL(`../../assets/characters/profile/${key}.webp`,import.meta.url) : figure;
    const portrait = current?.key === key && current.portrait || loadImage(src);
    const request = {key, weapon, portrait};
    current = request;
    const image = await portrait.catch(() => null);
    if (current !== request) return;
    if (!image) {
      // Avoid showing the previous outfit while the sheet retries on its refresh.
      request.retryAt = performance.now() + 5000;
      request.portrait = null;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      canvas.title = 'Chưa tải được ngoại trang';
      return;
    }
    drawPortrait(ctx,image,pose,weapon);
    canvas.title = weapon?.name ?? 'Chưa trang bị vũ khí';
  };
}
