import test from 'node:test';
import assert from 'node:assert/strict';
import {describeItem} from '../src/ui/item-detail.js';

test('Chi tiết nguyên liệu: có nguồn thu thập, quái rơi kèm tỷ lệ và công thức dùng tới', () => {
  const info=describeItem('thanh-lien-tu',{equipment:{materials:{'thanh-lien-tu':3}}});
  assert.equal(info.name,'Thanh Liên Tử');
  assert.equal(info.stock,3);
  assert.ok(info.sources.some(line=>line.includes('Đài sen xanh') && line.includes('Liên Vụ Đàm')));
  assert.ok(info.sources.some(line=>line.startsWith('Thủy Tức Oa') && line.includes('35%') && line.includes('lượt thưởng mỗi giờ')));
  assert.ok(info.uses.some(line=>line.startsWith('Luyện Hồi Xuân Tán')));
});

test('Chi tiết đan dược và vật đổi: mô tả công dụng, công thức luyện và nơi đổi', () => {
  const pill=describeItem('hoi-xuan-tan');
  assert.match(pill.kind,/Đan dược/);
  assert.ok(pill.sources.some(line=>line.startsWith('Luyện tại Đan Phòng')));
  assert.ok(pill.uses[0].includes('Hồi 25% máu'));
  const scale=describeItem('vay-con-to');
  assert.ok(scale.sources.some(line=>line.includes('Côn Tổ') && line.includes('ít nhất 160 sát thương')));
  assert.ok(scale.uses.some(line=>line.startsWith('Đổi Vệt Sóng')));
  const look=describeItem('vet-song-con');
  assert.ok(look.exchanges.some(line=>line.includes('Quầy đổi Bắc Minh')));
});

test('Chi tiết nguyên liệu Đan Phòng đọc đúng kho luyện đan', () => {
  const info=describeItem('alchemy:frost',{cultivation:{initiation:{alchemy:{materials:{frost:4}}}},equipment:{materials:{}}});
  assert.equal(info.stock,4);
  assert.ok(info.uses.some(line=>line.startsWith('Luyện Trúc Cơ Đan')));
});

test('Bản Vẽ Băng Mạch đã ngừng sử dụng và giới hạn nhận thưởng vẫn hiện đúng',()=>{
  assert.ok(describeItem('ban-ve-bang-mach').uses.some(line=>line.includes('đã ngừng sử dụng')));
  assert.ok(describeItem('frost').sources.some(line=>line.startsWith('Hàn Dực') && line.includes('mỗi lượt bí cảnh')));
  assert.ok(describeItem('linh-thach').sources.some(line=>line.startsWith('Tuyết Lang') && line.includes('×5/7/10/13')));
  assert.ok(describeItem('vay-lam-ngoc').exchanges.some(line=>line.includes('30 Ấn Săn Côn')));
});

test('Điều kiện nhận thưởng Tuyết Lang phân biệt cấp I–III và IV', () => {
  const rule = describeItem('fang',{}).sources.find(line=>line.startsWith('Tuyết Lang ·'));
  assert.match(rule,/Cấp I–III · Người kết liễu nhận thưởng/);
  assert.match(rule,/Đồng đội ở gần.*10%/);
  assert.match(rule,/Cấp IV · .*10% máu tối đa/);
  assert.match(rule,/Nếu không ai đạt, người gây sát thương cao nhất/);
  assert.match(rule,/12 lượt thưởng mỗi giờ/);
  assert.doesNotMatch(rule,/Gây ít nhất 10% máu tối đa của thủ lĩnh/);
  assert.ok(describeItem('han-tru-bi',{}).sources.some(line=>line.includes('Gây ít nhất 15%')));
});
