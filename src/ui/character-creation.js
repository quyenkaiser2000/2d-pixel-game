import { normalizeCharacterName } from '../characters/appearance.js';

export function bindCharacterCreation(dialog, openDialog) {
  const form = dialog.querySelector('form');
  const name = form.elements.namedItem('name');
  const status = dialog.querySelector('[data-creation-status]');
  const logoutButton = form.querySelector('[data-creation-logout]');
  const controls = form.querySelectorAll('input, button');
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
          const profile = await persist(appearance==='thanh-lien'
            ? {name:normalizedName,appearance:'female',skin:'thanh-lien'} : {name:normalizedName,appearance});
          if (appearance==='thanh-lien' && (profile?.appearance!=='female' || profile.skin!=='thanh-lien')) {
            throw new Error('Máy chủ chưa lưu đúng Thanh Liên. Hãy cập nhật máy chủ, tải lại game rồi chọn Thanh Liên trong Nhân vật → Ngoại trang.');
          }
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
