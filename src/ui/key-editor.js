import {codeLabel, keyActions, keyBindings, showKeyLabels} from '../engine/key-bindings.js';
import {setText} from './hud.js';

/* Đổi phím ngay trong bảng Kỹ năng: bấm "Đổi phím", chọn một ô (hoặc thao tác bên dưới), rồi nhấn phím mới. */
export function bindKeyEditor(panel, {slotName, onToggle}) {
  const hotbar = panel.querySelector('.skills-hotbar');
  const box = document.createElement('div');
  box.className = 'skills-keys';
  box.innerHTML = `
    <button type="button" data-keys-toggle aria-expanded="false">Đổi phím</button>
    <div data-keys-editor hidden>
      <p class="skills-keys-help" role="status" data-keys-help></p>
      <ul class="skills-keys-other" aria-label="Phím thao tác khác">
        ${keyActions.slice(8).map(({id, name}) => `
          <li><button type="button" data-key-action="${id}"><kbd data-key-for="${id}"></kbd>${name}</button></li>`).join('')}
      </ul>
      <div class="skills-keys-sets">
        <button type="button" data-keys-suggested></button>
        <button type="button" data-keys-reset>Về phím mặc định</button>
      </div>
    </div>`;
  hotbar.after(box);
  const toggle = box.querySelector('[data-keys-toggle]'), editor = box.querySelector('[data-keys-editor]');
  const help = box.querySelector('[data-keys-help]'), suggested = box.querySelector('[data-keys-suggested]');
  const others = Array.from(box.querySelectorAll('[data-key-action]'));
  const slots = Array.from(hotbar.querySelectorAll('[data-skill-slot]'));
  let active = false, waiting;

  const idle = 'Chọn một ô chiêu ở trên hoặc một thao tác bên dưới, rồi nhấn phím mới.';
  const nameOf = id => {
    const slot = /^slot(\d)$/.exec(id)?.[1];
    return slot ? `ô ${slot}${slotName(Number(slot)) ? ` · ${slotName(Number(slot))}` : ''}` : keyActions.find(action => action.id === id).name;
  };
  function render(message) {
    toggle.setAttribute('aria-expanded', String(active));
    setText(toggle, active ? 'Xong' : 'Đổi phím');
    editor.hidden = !active;
    panel.toggleAttribute('data-editing-keys', active);
    setText(suggested, keyBindings.mode() === 'mouse' ? 'Dùng bộ Q W E R · A S D F' : 'Dùng bộ 1 2 3 4 · R F C X');
    if (message !== undefined) setText(help, message);
    for (const button of slots) button.toggleAttribute('data-key-waiting', waiting === `slot${button.dataset.skillSlot}`);
    for (const button of others) button.toggleAttribute('data-key-waiting', waiting === button.dataset.keyAction);
    showKeyLabels(panel);
  }
  function setActive(next) {
    if (active === next) return;
    active = next;
    waiting = undefined;
    render(idle);
    onToggle();
  }
  function wait(id, button) {
    waiting = waiting === id ? undefined : id;
    button.focus();
    render(waiting ? `Nhấn phím mới cho ${nameOf(id)}. Esc để thôi.` : idle);
  }

  toggle.addEventListener('click', () => setActive(!active));
  // Bắt trước nút ô chiêu, để lúc đổi phím không mở việc thay chiêu.
  hotbar.addEventListener('click', event => {
    const button = active && event.target.closest('[data-skill-slot]');
    if (!button) return;
    event.stopPropagation();
    wait(`slot${button.dataset.skillSlot}`, button);
  }, true);
  for (const button of others) button.addEventListener('click', () => wait(button.dataset.keyAction, button));
  suggested.addEventListener('click', () => { waiting = undefined; keyBindings.useSuggested(); render('Đã đổi sang bộ phím gợi ý.'); });
  box.querySelector('[data-keys-reset]').addEventListener('click', () => {
    waiting = undefined; keyBindings.reset(); render('Đã về phím mặc định.');
  });
  panel.addEventListener('keydown', event => {
    if (!active || !waiting || event.ctrlKey || event.altKey || event.metaKey || event.code === 'Tab') return;
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat) return;
    const id = waiting;
    if (event.code === 'Escape') { waiting = undefined; return render(idle); }
    const result = keyBindings.assign(id, event.code);
    if (!result.ok) return render(result.reason);
    waiting = undefined;
    render(`Đã gán phím ${codeLabel(event.code)} cho ${nameOf(id)}.` +
      (result.swapped ? ` ${nameOf(result.swapped).replace(/^ô/, 'Ô')} chuyển sang phím ${keyBindings.label(result.swapped)}.` : ''));
  }, true);
  keyBindings.onChange(() => render());
  render(idle);
  return {active:() => active, close:() => setActive(false)};
}
