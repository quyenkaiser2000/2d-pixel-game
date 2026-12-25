import {createRubbing, rubbingPuzzle} from '../../quests/act-two-puzzles.js';
import {drawSign, signImage} from './signs.js';

const width = 320, height = 190, density = 3;
// Vùng có ba nét khắc, nằm dọc theo mép gãy của tấm bài.
const field = {x:62, y:66, w:196, h:62};
const spots = [[92, 100], [154, 97], [222, 96]];

function sheet() {
  const canvas = document.createElement('canvas');
  canvas.width = width * density;
  canvas.height = height * density;
  const g = canvas.getContext('2d');
  g.scale(density, density);
  return [canvas, g];
}

function noise(seed) {
  let state = seed;
  return () => (state = state * 16807 % 2147483647) / 2147483647;
}

// Hình tấm bài: góc trên bên phải bị khuyết.
function tokenShape(g, inset = 0) {
  const i = inset;
  g.beginPath();
  g.moveTo(34 + i, 26 + i);
  g.lineTo(196 - i * .4, 26 + i);
  for (const [x, y] of [[206, 36], [217, 38], [228, 49], [244, 52], [256, 64], [272, 68], [288, 80]]) g.lineTo(x - i * .7, y + i * .8);
  g.lineTo(288 - i, 214);
  g.lineTo(34 + i, 214);
  g.closePath();
}

function drawPaper(g) {
  const random = noise(71);
  g.fillStyle = '#ece0c4';
  g.fillRect(8, 8, width - 16, height - 16);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = i % 3 ? '#cdbb9338' : '#fffaf04d';
    g.fillRect(8 + random() * (width - 34), 8 + random() * (height - 18), 4 + random() * 18, .6);
  }
  // Tấm bài hằn nhẹ dưới giấy, đủ để biết xoa chỗ nào.
  g.save();
  g.beginPath();
  g.rect(8, 8, width - 16, height - 16);
  g.clip();
  g.lineWidth = 1.4;
  g.strokeStyle = '#a8946a66';
  tokenShape(g);
  g.stroke();
  g.strokeStyle = '#fff7e066';
  g.translate(1, 1);
  tokenShape(g);
  g.stroke();
  g.restore();
}

function drawPrint(g) {
  const random = noise(1913);
  drawPaper(g);
  g.save();
  g.beginPath();
  g.rect(8, 8, width - 16, height - 16);
  g.clip();
  tokenShape(g);
  g.fillStyle = '#2f2b2b';
  g.fill();
  g.clip();
  // Thớ than: giấy ăn mực không đều.
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = i % 4 ? '#e9dcbd2e' : '#0f0d0f66';
    g.fillRect(20 + random() * 276, 20 + random() * 168, .6 + random() * 2.4, .6 + random());
  }
  g.strokeStyle = '#e7dabb';
  g.lineWidth = 1.6;
  tokenShape(g, 7);
  g.stroke();
  g.lineWidth = .9;
  tokenShape(g, 11);
  g.stroke();
  rubbingPuzzle.signs.forEach((id, index) => {
    const [x, y] = spots[index];
    drawSign(g, id, x, y, 50, '#efe3c6', 3);
    drawSign(g, id, x + .8, y + .9, 50, '#fffaf055', 1);
  });
  // Dòng chữ phía dưới tấm bài chỉ lộ nửa trên.
  for (let i = 0; i < 6; i++) {
    const x = 74 + i * 34;
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(x, 158); g.lineTo(x + 18, 157);
    g.moveTo(x + 9, 150); g.lineTo(x + 9, 184);
    if (i % 2) { g.moveTo(x + 1, 168); g.lineTo(x + 17, 167); } else { g.moveTo(x + 3, 164); g.lineTo(x, 180); g.moveTo(x + 15, 164); g.lineTo(x + 19, 180); }
    g.stroke();
  }
  g.restore();
}

function charcoalBrush(radius) {
  const canvas = document.createElement('canvas');
  const size = canvas.width = canvas.height = radius * 2 * density;
  const g = canvas.getContext('2d'), random = noise(37);
  const glow = g.createRadialGradient(size / 2, size / 2, size * .12, size / 2, size / 2, size / 2);
  glow.addColorStop(0, '#000000b8');
  glow.addColorStop(.7, '#0000006e');
  glow.addColorStop(1, '#0000');
  g.fillStyle = glow;
  g.fillRect(0, 0, size, size);
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 240; i++) {
    g.fillStyle = `rgba(0,0,0,${random() * .55})`;
    g.fillRect(random() * size, random() * size, 1 + random() * 5, 1 + random() * 3);
  }
  return canvas;
}

export function openRubbing({stage, say, actions, finish, reduced}) {
  const [view, g] = sheet(), [paper, paperPaint] = sheet(), [print, printPaint] = sheet();
  const [mask, maskPaint] = sheet(), [layer, layerPaint] = sheet();
  const rubbing = createRubbing(), radius = 23, brush = charcoalBrush(radius);
  let last, revealed = 0, frame, bands = 0;
  drawPaper(paperPaint);
  drawPrint(printPaint);
  view.className = 'puzzle-paper';
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'Tờ giấy phủ lên góc khuyết của lệnh bài');

  function paint() {
    layerPaint.save();
    layerPaint.setTransform(1, 0, 0, 1, 0, 0);
    layerPaint.globalCompositeOperation = 'copy';
    layerPaint.drawImage(print, 0, 0);
    layerPaint.globalCompositeOperation = 'destination-in';
    layerPaint.drawImage(mask, 0, 0);
    layerPaint.restore();
    g.clearRect(0, 0, width, height);
    g.drawImage(paper, 0, 0, width, height);
    g.drawImage(layer, 0, 0, width, height);
    if (!revealed) return;
    g.globalAlpha = revealed;
    g.drawImage(print, 0, 0, width, height);
    g.globalAlpha = 1;
  }

  function stamp(x, y) {
    maskPaint.drawImage(brush, x - radius, y - radius, radius * 2, radius * 2);
    rubbing.rub((x - field.x) / field.w, (y - field.y) / field.h, radius * .8 / field.w, radius * .8 / field.h);
  }

  function rubTo(x, y) {
    if (revealed) return;
    const from = last ?? [x, y], gap = Math.hypot(x - from[0], y - from[1]);
    for (let step = 0; step <= gap; step += 5) {
      const t = gap ? step / gap : 0;
      stamp(from[0] + (x - from[0]) * t, from[1] + (y - from[1]) * t);
    }
    last = [x, y];
    paint();
    if (rubbing.ready()) reveal();
  }

  const at = event => {
    const box = view.getBoundingClientRect();
    return [(event.clientX - box.left) / box.width * width, (event.clientY - box.top) / box.height * height];
  };
  view.addEventListener('pointerdown', event => {
    if (event.button) return;
    view.setPointerCapture(event.pointerId);
    last = undefined;
    rubTo(...at(event));
  });
  view.addEventListener('pointermove', event => { if (view.hasPointerCapture(event.pointerId)) rubTo(...at(event)); });

  // Không kéo được (bàn phím, trình đọc màn hình): mỗi lần bấm xoa một dải ngang.
  function rubBand() {
    if (revealed) return;
    const y = field.y + 10 + bands++ % 3 * 21;
    last = undefined;
    for (let x = field.x - 6; x <= field.x + field.w + 6; x += 12) rubTo(x, y);
  }

  function reveal() {
    revealed = reduced ? 1 : .02;
    const start = performance.now();
    const grow = now => {
      revealed = Math.min(1, .02 + (now - start) / 520);
      paint();
      if (revealed < 1) frame = requestAnimationFrame(grow);
    };
    if (reduced) paint(); else frame = requestAnimationFrame(grow);
    view.classList.add('is-done');
    ask();
  }

  function ask() {
    say('Nét đã nổi. Đây là dấu nhận đường của đội tuần, không phải vết xước. Đối với bảng ký hiệu rồi nói ta biết nó chỉ nơi nào.');
    const legend = document.createElement('ul');
    legend.className = 'puzzle-legend';
    legend.setAttribute('aria-label', 'Bảng ký hiệu đội tuần');
    for (const {id, name} of rubbingPuzzle.legend) {
      const item = document.createElement('li');
      item.append(signImage(id, 30, '#f3d79a'), name);
      legend.append(item);
    }
    const choices = document.createElement('div');
    choices.className = 'puzzle-choices';
    for (const {id, name, note, reply, right} of rubbingPuzzle.places) {
      const button = document.createElement('button');
      const title = document.createElement('b'), small = document.createElement('small');
      button.type = 'button';
      button.dataset.place = id;
      title.textContent = name;
      small.textContent = note;
      button.append(title, small);
      button.addEventListener('click', () => {
        say(reply);
        if (!right) return button.disabled = true;
        for (const other of choices.children) other.disabled = other !== button;
        button.classList.add('is-right');
        actions([{label:'Nhận bản dập', run:finish, primary:true}]);
      });
      choices.append(button);
    }
    stage.append(legend, choices);
    actions([]);
    choices.firstElementChild.focus();
  }

  stage.append(view);
  paint();
  say('Góc này không phải gãy khi đánh nhau, là có người đục bỏ. Phủ giấy lên rồi xoa than, nét khắc sẽ nổi lên.');
  actions([{label:'Xoa một dải', run:rubBand}], 'Giữ và kéo trên tờ giấy để xoa than.');
  return () => cancelAnimationFrame(frame);
}
