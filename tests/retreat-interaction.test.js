import assert from 'node:assert/strict';
import test from 'node:test';
import {harvestSites, nearbyItemPoints} from '../src/maps/harvest-sites.js';
import {center, pool, retreatMapId, spawn, waterAt} from '../src/maps/tieu-vu/layout.js';
import {retreatInteraction, retreatLessonStep} from '../src/maps/tieu-vu/interactions.js';

const dew = harvestSites.find(site => site.id === 'linh-lo');

// Điểm trong nước ngay mép nam, trên đường thẳng từ chỗ xuất hiện lên giữa hồ.
function southWater() {
  for (let y = spawn[1]; y > center.y; y--) if (waterAt(spawn[0], y)) return {x:spawn[0], y};
}

test('Giọt sương Linh Trì chồng lên lối xuống nước phía nam', () => {
  const entry = southWater();
  assert.ok(entry && entry.y > center.y + pool.ry - 5);
  assert.deepEqual(nearbyItemPoints(retreatMapId, entry), [dew]);
});

test('Trong bài lên Luyện Khí tầng 1, phím E không bị Giọt sương chiếm', () => {
  const entry = southWater();
  const points = nearbyItemPoints(retreatMapId, entry);
  const view = retreatInteraction({points, inWater:true, lessonStep:retreatLessonStep});
  assert.deepEqual(view.points, []);
  assert.equal(view.seat.label, 'Mở Tu Vi');
});

test('Sau bài nhập môn, gần Giọt sương vẫn chọn được Tu Vi hoặc thu thập', () => {
  const points = nearbyItemPoints(retreatMapId, southWater());
  assert.deepEqual(retreatInteraction({points, inWater:true, lessonStep:'snow-patrol'}),
    {points:[dew], seat:{label:'Mở Tu Vi'}});
  assert.equal(retreatInteraction({points, inWater:false, lessonStep:'complete'}).seat.label, 'Xuống Linh Trì');
});
