import {setText} from './hud.js';

const labels = {
  khi:['Ngưng Tụ', 'Khi đủ 5 tầng, chiêu trúng địch kế tiếp gọi mưa kiếm.'],
  anh:['Ảnh Ấn', 'Số ấn cao nhất trên một mục tiêu. Dấu trên đầu từng địch cho biết số ấn riêng.'],
  cuong:['Cương Khí', 'Tích khi đỡ hoặc chịu đòn. Dùng Thiên Kiếm Trảm hoặc Kim Cương Trấn Kiếm để phản công.']
};

export function bindDaoMeter(node) {
  const label = node.querySelector('span'), value = node.querySelector('b');
  return (dao, status) => {
    if (node.hidden === Boolean(dao)) node.hidden = !dao;
    if (!dao) return;
    if (node.dataset.dao !== dao) {
      node.dataset.dao = dao;
      setText(label, labels[dao][0]);
      node.title = labels[dao][1];
    }
    const max = dao === 'anh' ? 3 : 5;
    const count = status?.dao !== dao ? 0 : dao === 'anh'
      ? status.marks.reduce((peak, mark) => Math.max(peak,mark.count), 0)
      : status.stacks;
    setText(value, count + '/' + max);
    node.toggleAttribute('data-full', count === max);
  };
}
