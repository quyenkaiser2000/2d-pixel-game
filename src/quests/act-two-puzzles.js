// Câu đố Hồi II: dữ liệu và luật thuần. Giao diện nằm ở src/ui/story-puzzle.js.

// Nét khắc ở góc bài: xoa than cho nét nổi lên, đối với bảng ký hiệu rồi chọn nơi.
export const rubbingPuzzle = {
  signs:['sen', 'song', 'coc'],
  legend:[
    {id:'truc', name:'Rừng trúc'}, {id:'song', name:'Nước sâu'}, {id:'nha', name:'Có nhà dân'},
    {id:'coc', name:'Cọc báo lũ'}, {id:'da', name:'Bãi đá'}, {id:'sen', name:'Đầm sen'}
  ],
  places:[
    {id:'khe-truc', name:'Khê Trúc', note:'Suối chảy giữa rừng trúc',
      reply:'Khê Trúc thì phải có nét lá trúc. Nhìn lại nét đầu tiên xem, nó xòe cánh chứ không có đốt.'},
    {id:'vong-trieu', name:'Trấn Vọng Triều', note:'Bến thuyền, nhà cửa sát mép nước',
      reply:'Trấn Vọng Triều đông nhà dân, ký hiệu phải có mái nhà. Trên bài không có nét ấy.'},
    {id:'lien-vu', name:'Liên Vụ Đàm', note:'Đầm sen mù sương, có cọc báo lũ', right:true,
      reply:'Đầm sen, nước sâu, cọc báo lũ. Đúng là Liên Vụ Đàm. Mạc Tầm khắc dấu này để có người lần theo. ' +
        'Bản dập ngươi giữ lấy. Ở đầm ấy người ta hay tranh đấu, đi nhớ để ý sau lưng.'}
  ]
};

// Vùng giấy phủ lên nét khắc, chia ô để biết đã xoa được bao nhiêu. Tọa độ tính theo bề rộng và bề cao vùng (0–1).
export function createRubbing({columns = 18, rows = 9, need = .72} = {}) {
  const rubbed = new Uint8Array(columns * rows);
  let count = 0;
  const share = () => count / rubbed.length;
  return {
    rub(x, y, rx, ry) {
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const index = row * columns + column;
          const dx = ((column + .5) / columns - x) / rx, dy = ((row + .5) / rows - y) / ry;
          if (rubbed[index] || dx * dx + dy * dy > 1) continue;
          rubbed[index] = 1;
          count++;
        }
      }
      return share();
    },
    share,
    ready:() => share() >= need
  };
}

export const choosePlace = id => rubbingPuzzle.places.find(place => place.id === id);
