export const portraits = {
  instructor: new URL('../../assets/ui/npc-dialogue/instructor.webp', import.meta.url).href,
  escort: new URL('../../assets/ui/npc-dialogue/escort.webp', import.meta.url).href,
  smith: new URL('../../assets/ui/npc-dialogue/smith.webp', import.meta.url).href,
  trainer: new URL('../../assets/ui/npc-dialogue/trainer.webp', import.meta.url).href,
  elder: new URL('../../assets/ui/npc-dialogue/elder.webp', import.meta.url).href,
  herbalist: new URL('../../assets/ui/npc-dialogue/herbalist.webp', import.meta.url).href,
  librarian: new URL('../../assets/ui/npc-dialogue/librarian.webp', import.meta.url).href,
  warden: new URL('../../assets/ui/npc-dialogue/warden.webp', import.meta.url).href,
  patrol: new URL('../../assets/ui/npc-dialogue/patrol.webp', import.meta.url).href,
  'ta-hanh': new URL('../../assets/ui/npc-dialogue/ta-hanh.webp', import.meta.url).href
};

const steps = {
  encounter: {label:'Cơ duyên', action:'Bước vào', objective:'Khí tức', reward:'Có thể được'},
  offer: {label:'Nhiệm vụ mới', action:'Nhận nhiệm vụ'},
  omen: {label:'Điềm báo', action:'Đã rõ'},
  'turn-in': {label:'Báo cáo nhiệm vụ', action:'Hoàn thành'},
  talk: {label:'Hội thoại', action:'Tạm biệt'}
};

export function bindQuestDialogue(dialog, openDialog) {
  const field = name => dialog.querySelector(`[data-quest-dialogue-${name}]`);
  const status = field('status');
  const image = field('portrait');
  const speaker = field('speaker');
  const role = field('role');
  const title = field('title');
  const text = field('text');
  const objective = field('objective');
  const reward = field('reward');
  const details = field('details');
  const confirm = field('confirm');
  let pending;

  field('close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (!dialog.open) pending = undefined;
  });
  confirm.addEventListener('click', () => {
    if (!dialog.open) return;
    const action = pending;
    pending = undefined;
    dialog.close();
    action?.();
  });

  function writeDetail(row, value, label) {
    row.querySelector('dt').textContent = label;
    row.hidden = !value;
    row.querySelector('dd').textContent = value ?? '';
  }

  // Các dòng riêng của bảng điềm báo. spent: đã qua, vẽ mờ đi.
  function writeRows(rows = []) {
    for (const row of details.querySelectorAll('[data-omen]')) row.remove();
    for (const {label, value, spent} of rows) {
      const row = document.createElement('div'), name = document.createElement('dt'), text = document.createElement('dd');
      row.dataset.omen = spent ? 'spent' : '';
      name.textContent = label;
      text.textContent = value;
      row.append(name, text);
      details.append(row);
    }
  }

  return data => {
    if (dialog.open) return false;
    const step = steps[data.kind] ?? steps.talk;
    const portrait = portraits[data.portrait];
    dialog.dataset.kind = data.kind;
    status.textContent = step.label;
    speaker.textContent = data.speaker;
    role.hidden = !data.role;
    role.textContent = data.role ?? '';
    image.hidden = !portrait;
    if (portrait) image.src = portrait;
    title.hidden = !data.title;
    title.textContent = data.title ?? '';
    text.textContent = data.text;
    details.hidden = !data.objective && !data.reward && !data.rows;
    writeRows(data.rows);
    writeDetail(objective, data.objective, step.objective ?? 'Mục tiêu');
    writeDetail(reward, data.reward, step.reward ?? 'Phần thưởng');
    confirm.textContent = data.actionLabel ?? step.action;
    pending = data.onConfirm;
    openDialog(dialog);
    return true;
  };
}
