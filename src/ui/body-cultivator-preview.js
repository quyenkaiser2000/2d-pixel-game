import {bodyAtlas, drawBodyFrame} from '../characters/body-poses.js';
import { directions } from '../characters/directions.js';
import { bodySkills } from '../skills/body-combat.js';
import { walkCycleFrame } from '../characters/swordsman-walk-art.js';
import { loadAtlases } from '../engine/assets.js';

const files = {body:bodyAtlas};
const headings = [2, 3, 1, 4, -2, -3, -1, -4];

// A keyframe is [time in ms, sprite column, forward offset, elevation].
const sequences = {
  jump:[[0,0,0,0], [80,4,3,0], [225,4,9,32], [390,4,14,9], [455,0,15,0]],
  dash:[[0,0,0,0], [45,5,2,0], [220,5,45,0], [320,0,48,0]],
  combo:[[0,11,0,0], [85,7,4,0], [230,8,8,0], [390,9,16,0], [560,0,16,0]],
  rush:[[0,11,0,0], [65,5,6,0], [215,10,38,0], [360,0,39,0]],
  guard:[[0,0,0,0], [70,11,0,0], [560,0,0,0]],
  slam:[[0,13,0,0], [105,4,9,0], [240,4,20,34], [340,12,34,0], [620,0,34,0]],
  flying:[[0,13,0,0], [360,7,4,0], [565,0,4,0]],
  domain:[[0,13,0,0], [155,15,0,0], [680,0,0,0]],
  ascent:[[0,13,0,0], [290,14,0,0], [660,0,0,0]],
  form:[[0,13,0,0], [250,16,0,0], [670,0,0,0]]
};

const moves = [
  ['idle', 'Đứng', 'Hai tay thả cạnh hông, chân đứng vững.'],
  ['walk', 'Di chuyển', 'Đổi chân theo nhịp đặt chân và chuyển trọng tâm.'],
  ['jump', 'Nhảy', 'Co gối và giữ hai tay sát thân khi rời đất.'],
  ['dash', 'Lướt', 'Hạ hông, nghiêng người về trước và dồn lực qua chân trụ.'],
  ['meditate', 'Ngồi thiền', 'Ngồi xếp bằng, thả lỏng hai tay.']
];

const forms = [
  ['combo', 'Phá Sơn Quyền', 'Bấm liên tiếp để nối đấm, chỏ và chưởng. Cú cuối đẩy nhẹ mục tiêu.'],
  ['rush', 'Tấn Bộ Chấn Quyền', 'Chọn hướng để lao tới. Cú đấm dừng ở mục tiêu đầu tiên và làm choáng 0,4 giây.'],
  ['guard', 'Kim Cương Thể', 'Đỡ trong 0,45 giây. Đỡ thành công giảm sát thương và cường hóa một lần Quyền hoặc Trấn Nhạc.'],
  ['slam', 'Trấn Nhạc', 'Chọn điểm đáp để giáng quyền. Bản cường hóa hất tung mục tiêu ở tâm 0,6 giây và đẩy nhẹ ở rìa.'],
  ['flying', 'Phi Long Quyền', 'Phóng rồng cương xuyên mục tiêu. Rồng vòng lại và có thể đánh lần nữa trên đường về.'],
  ['domain', 'Bàn Long Vực', 'Rồng cuộn quanh vùng trong 6 giây. Mục tiêu bị kéo, choáng rồi chậm.'],
  ['ascent', 'Thăng Long Giáng Thế', 'Ngắm rồi dùng 3–5 Long Ấn để giáng rồng. Số ấn tăng phạm vi và sát thương.'],
  ['form', 'Long Hóa', 'Trong 10 giây, tăng công thủ, tích gấp đôi Long Ấn và thêm đầu rồng vào cả ba thức quyền.']
];

function sample(motion, elapsed) {
  if (motion === 'walk') return [walkCycleFrame(1 + elapsed * .078), 0, 0, true];
  if (motion === 'idle' || motion === 'meditate') return [motion === 'meditate' ? 6 : 0, 0, 0, false];
  const timeline = sequences[motion];
  const next = timeline.findIndex(([at]) => elapsed < at);
  if (next === -1) return [...timeline.at(-1).slice(1), false];
  const [t0, sprite, x0, z0] = timeline[next - 1];
  const [t1, , x1, z1] = timeline[next];
  const phase = (elapsed - t0) / (t1 - t0);
  return [sprite, x0+(x1-x0)*phase, z0+(z1-z0)*phase, true];
}

export function createBodyCultivatorPreview() {
  const section = document.createElement('section');
  section.className = 'body-cultivator-panel skills-frame';
  section.hidden = true;
  section.setAttribute('aria-labelledby', 'body-cultivator-title');
  section.innerHTML = `
    <div class="body-cultivator-stage">
      <canvas width="420" height="300" role="img" aria-label="Hoạt ảnh nhân vật nam Thể Tu"></canvas>
      <label>Góc nhìn
        <select aria-label="Góc nhìn Thể Tu">
          ${headings.map(direction => `<option value="${direction}"${direction === 3 ? ' selected' : ''}>${directions[direction].label}</option>`).join('')}
        </select>
      </label>
    </div>
    <div class="body-cultivator-controls">
      <h3 id="body-cultivator-title">Thể Tu</h3>
      <p class="body-cultivator-subtitle">Quyền cước tay không · Dùng thử với cọc tập và Tuyết Lang</p>
      <div class="body-cultivator-moves" role="group" aria-label="Di chuyển">
        ${moves.map(([id, label]) => `<button type="button" data-body-motion="${id}">${label}</button>`).join('')}
      </div>
      <div class="body-cultivator-forms" role="group" aria-label="Thế quyền">
        ${forms.map(([id, label]) => `<button type="button" data-body-motion="${id}">${label}</button>`).join('')}
      </div>
      <p class="body-cultivator-caption" data-body-caption aria-live="polite"></p>
      <button class="body-practice-toggle" type="button" data-body-toggle></button>
    </div>
  `;
  const canvas = section.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const dialog = () => section.closest('dialog');
  const selector = section.querySelector('select');
  const caption = section.querySelector('[data-body-caption]');
  const buttons = [...section.querySelectorAll('[data-body-motion]')];
  const motions = new Map([...moves, ...forms].map(([id, , text]) => [id, text]));
  for (const [index,[id]] of forms.entries()) {
    const {qiCost,cooldown}=bodySkills[index];
    if (qiCost) motions.set(id,`${motions.get(id)} · ${qiCost} Chân khí · Hồi ${cooldown}s`);
  }
  let motion = 'idle', started = 0, frame = 0, atlas;
  let active = false;

  function draw(now) {
    frame = 0;
    if (!active || !dialog()?.open || !atlas) return;
    const [sprite, travel, lift, animating] = sample(motion, Math.max(0,now-started));
    const heading = Number(selector.value);
    const {x, y} = directions[heading];
    const originX = Math.round(canvas.width/2 + x*travel);
    const originY = Math.round(256 + y*travel*.58);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = '#08070988';
    ctx.beginPath();
    ctx.ellipse(originX,originY+3,29-lift*.18,7-lift*.09,0,0,Math.PI*2);
    ctx.fill();
    ctx.save();
    ctx.translate(originX, Math.round(originY-lift));
    drawBodyFrame(ctx,atlas,heading,sprite,2);
    ctx.restore();
    if (animating) frame = requestAnimationFrame(draw);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function select(id) {
    motion = id;
    started = performance.now();
    caption.textContent = motions.get(id);
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.bodyMotion === id));
    stop();
    if (active && atlas) frame = requestAnimationFrame(draw);
  }

  for (const button of buttons) button.addEventListener('click', () => select(button.dataset.bodyMotion));
  selector.addEventListener('change', () => select(motion));

  function setActive(visible) {
    active = visible;
    section.hidden = !visible;
    if (!visible) {
      stop();
      return;
    }
    select('idle');
    if (atlas) return;
    caption.textContent = 'Đang tải sprite…';
    loadAtlases(files).then(({body}) => {
      atlas = body;
      if (active) select(motion);
    }).catch(() => {
      caption.textContent = 'Không tải được sprite. Mở lại mục Thể Tu để thử lại.';
    });
  }

  const toggle=section.querySelector('[data-body-toggle]');
  function setPractice(active, eligible, onSwitch) {
    toggle.disabled=!eligible;
    toggle.textContent=!eligible ? 'Bản thử dành cho nhân vật nam' : active ? 'Quay về bộ Kiếm Tu' : 'Dùng thử bộ Thể Tu';
    toggle.onclick=onSwitch;
  }

  return {section, setActive, setPractice};
}
