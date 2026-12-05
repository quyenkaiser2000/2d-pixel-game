const portraits = {
  instructor: new URL('../../assets/ui/npc-dialogue/elder.webp', import.meta.url).href,
  escort: new URL('../../assets/ui/npc-dialogue/escort.webp', import.meta.url).href,
  smith: new URL('../../assets/ui/npc-dialogue/warden.webp', import.meta.url).href,
  trainer: new URL('../../assets/ui/npc-dialogue/trainer.webp', import.meta.url).href,
  elder: new URL('../../assets/ui/npc-dialogue/elder.webp', import.meta.url).href,
  herbalist: new URL('../../assets/ui/npc-dialogue/herbalist.webp', import.meta.url).href,
  librarian: new URL('../../assets/ui/npc-dialogue/librarian.webp', import.meta.url).href,
  warden: new URL('../../assets/ui/npc-dialogue/warden.webp', import.meta.url).href
};

const steps = {
  offer: {label:'Nhiệm vụ mới', action:'Nhận nhiệm vụ'},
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

  const close = field('close');
  close.addEventListener('click', () => {
    if (!close.hidden) dialog.close();
  });
  dialog.addEventListener('cancel', event => {
    if (close.hidden) event.preventDefault();
  });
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

  function writeDetail(row, value) {
    row.hidden = !value;
    row.querySelector('dd').textContent = value ?? '';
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
    details.hidden = !data.objective && !data.reward;
    writeDetail(objective, data.objective);
    writeDetail(reward, data.reward);
    confirm.textContent = data.actionLabel ?? step.action;
    pending = data.onConfirm;
    close.hidden = Boolean(data.required && pending);
    openDialog(dialog);
    if (close.hidden) confirm.focus();
    return true;
  };
}
