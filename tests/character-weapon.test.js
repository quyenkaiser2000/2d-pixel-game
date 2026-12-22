import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getEquipmentItem} from '../src/characters/equipment.js';
import {bindCharacterWeapon} from '../src/ui/character-weapon.js';

// Finger masks are calibrated to the original pixels, including transparent margins.
const portraits = {
  male:[1024,1536], 'lam-phong':[1052,1495], female:[835,1884],
  'nguyet-hoa':[885,1777], 'truc-anh':[1024,1536], 'thanh-lien':[1024,1536]
};

test('Profile portraits retain their alpha channel and hand coordinate space', () => {
  for (const [key,size] of Object.entries(portraits)) {
    const data = readFileSync(new URL(`../assets/characters/profile/${key}.webp`,import.meta.url));
    assert.equal(data.toString('ascii',8,16),'WEBPVP8X',key);
    assert.ok(data[20] & 0x10,key);
    assert.deepEqual([data.readUIntLE(24,3)+1,data.readUIntLE(27,3)+1],size,key);
  }
});

test('The latest outfit keeps its equipped sword, including duplicate items, until unequipped', async t => {
  const slow = Promise.withResolvers();
  const previous = {Image:globalThis.Image, Path2D:globalThis.Path2D};
  t.after(() => {
    for (const [key,value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  });
  globalThis.Image = class {
    async decode() {
      this.key = new URL(this.src).pathname.split('/').pop().split('.')[0];
      [this.width,this.height] = portraits[this.key];
      if (this.key === 'male') await slow.promise;
    }
  };
  globalThis.Path2D = class {lineTo(){} closePath(){}};
  const layers = [];
  const canvas = {width:864,height:800,getContext:()=>ctx};
  const ctx = new Proxy({
    canvas,
    clearRect(){ layers.length = 0; },
    drawImage(image){ layers.push(image.key); },
    stroke(){ if (layers.at(-1) !== 'sword') layers.push('sword'); },
    createLinearGradient(){ return {addColorStop(){}}; }
  }, {get:(target,key)=>target[key] ?? (()=>{})});
  const render = bindCharacterWeapon(canvas);
  const equipped = {weapon:'hoang-ha-weapon'};
  const player = {appearance:'male',skin:'default',equipment:{equipped}};
  const pending = render(player);
  player.skin = 'lam-phong';
  equipped.weapon = 'hoang-tu-dien-weapon#2';
  await render(player);
  slow.resolve();
  await pending;
  assert.equal(canvas.title,getEquipmentItem(equipped.weapon).name);
  assert.deepEqual(layers,['lam-phong','sword','lam-phong']);

  delete equipped.weapon;
  await render(player);
  assert.deepEqual(layers,['lam-phong']);
  equipped.weapon = 'hoang-ha-weapon';
  await render(player);
  assert.equal(canvas.title,getEquipmentItem(equipped.weapon).name);
  assert.deepEqual(layers,['lam-phong','sword','lam-phong']);
});
