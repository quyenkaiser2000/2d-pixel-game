import { normalizeCharacterName } from '../characters/appearance.js';

import { wardrobePreview } from '../characters/heroine-previews.js';

export function bindCharacterCreation(dialog, openDialog) {
  const form = dialog.querySelector('form');
  const name = form.elements.namedItem('name');
  const status = dialog.querySelector('[data-creation-status]');
  const logoutButton = form.querySelector('[data-creation-logout]');
  const controls = form.querySelectorAll('input, button');
  const style = form.elements.namedItem('skin');
  function showStyle() {
    for (const option of form.querySelectorAll('.creation-option')) {
      const appearance = option.querySelector('input').value;
      option.querySelector('img').src = wardrobePreview({appearance, skin:style.value}).figure;
    }
  }
  form.addEventListener('change', event => {
    if (event.target.name === 'skin') showStyle();
  });
  let ongoing;

  function setBusy(message) {
    for (const control of controls) control.disabled = Boolean(message);
    if (message) status.textContent = message;
  }

  dialog.addEventListener('cancel', event => event.preventDefault());
  form.addEventListener('input', () => {
    status.textContent = '';
    name.removeAttribute('aria-invalid');
  });

  return function chooseCharacter(persist, logout) {
    if (ongoing) return ongoing;
    form.reset();
    showStyle();
    status.textContent = '';
    logoutButton.hidden = !logout;
    ongoing = new Promise(resolve => {
      const listeners = new AbortController();
      logoutButton.addEventListener('click', async () => {
        setBusy('Đang đăng xuất…');
        try {
          await logout();
        } catch (error) {
          status.textContent = error.message || 'Chưa đăng xuất được. Hãy thử lại.';
          setBusy('');
          logoutButton.focus();
        }
      }, {signal:listeners.signal});
      form.addEventListener('submit', async event => {
        event.preventDefault();
        const appearance = form.elements.namedItem('appearance').value;
        const normalizedName = normalizeCharacterName(name.value);
        if (!normalizedName) {
          status.textContent = 'Tên nhân vật chưa hợp lệ. Hãy nhập 2–24 ký tự theo hướng dẫn.';
          name.setAttribute('aria-invalid', 'true');
          name.focus();
          return;
        }
        setBusy('Đang tạo nhân vật…');
        try {
          const profile = await persist({name: normalizedName, appearance, skin:style.value});
          listeners.abort();
          dialog.close();
          resolve(profile);
        } catch (error) {
          status.textContent = error.message || 'Chưa tạo được nhân vật. Hãy thử lại.';
        } finally {
          setBusy('');
        }
      }, {signal:listeners.signal});
      openDialog(dialog);
    }).finally(() => { ongoing = undefined; });
    return ongoing;
  };
}
