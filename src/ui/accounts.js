import {setText} from './hud.js';

async function request(path, method = 'GET', data, keepalive = false) {
  const response = await fetch(new URL('./api/' + path, document.baseURI), {
    method, keepalive, cache:'no-store',
    ...(data && {headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)})
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw Object.assign(new Error(result?.error ?? 'Không kết nối được máy chủ tài khoản.'), {status:response.status});
  }
  return result;
}

export function bindAccounts(dialog, button, capture, openDialog) {
  const form = dialog.querySelector('form');
  const close = dialog.querySelector('[data-close-account]');
  const status = dialog.querySelector('[data-account-status]');
  const logout = dialog.querySelector('[data-logout]');
  const retry = dialog.querySelector('[data-retry-account]');
  let account, saved, pending, blocked, forgeRequest;
  let closing = false;

  function message(text) {
    setText(status, text);
    button.title = text;
  }

  async function save() {
    if (!account || blocked) return !blocked;
    if (pending) return pending;
    const progress = capture();
    if (!progress) return true;
    const serialized = JSON.stringify(progress);
    if (serialized === saved) return true;
    pending = request('progress', 'PUT', {revision:account.revision, progress}, true)
      .then(({revision}) => {
        account.revision = revision;
        saved = serialized;
        message('Đã lưu tiến độ.');
        return true;
      }).catch(error => {
        blocked = error.status === 401 || error.status === 409;
        message(blocked ? error.message : 'Mất kết nối. Game sẽ thử lưu lại.');
        retry.hidden = !blocked;
        if (blocked) {
          button.textContent = 'Kiểm tra bản lưu';
          if (!dialog.open && !document.querySelector('dialog[open]')) openDialog(dialog);
        }
        return false;
      }).finally(() => { pending = undefined; });
    return pending;
  }

  async function init() {
    if (!document.querySelector('meta[name="luyen-kiem-online"]')) return {offline:true};
    try {
      ({account} = await request('account'));
    } catch (error) {
      form.hidden = true;
      retry.hidden = false;
      message(error.message);
      openDialog(dialog);
      return {};
    }
    if (account) {
      button.hidden = false;
      setText(button, account.username);
      form.hidden = true;
      close.hidden = false;
      logout.hidden = false;
      message('Đã đăng nhập.');
      setInterval(() => { if (!closing && !forgeRequest) void save(); }, 2500);
    } else openDialog(dialog);
    return {account};
  }

  dialog.addEventListener('cancel', event => {
    if (!account) event.preventDefault();
  });
  close.addEventListener('click', () => dialog.close());
  button.addEventListener('click', () => openDialog(dialog));
  retry.addEventListener('click', () => location.reload());
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const fields = new FormData(form);
    const action = event.submitter?.value === 'register' ? 'register' : 'login';
    const buttons = form.querySelectorAll('button');
    for (const button of buttons) button.disabled = true;
    message('Đang kết nối…');
    try {
      await request(action, 'POST', Object.fromEntries(fields));
      location.reload();
    } catch (error) {
      message(error.message);
      for (const button of buttons) button.disabled = false;
    }
  });
  logout.addEventListener('click', async () => {
    logout.disabled = true;
    try {
      await signOut();
    } catch (error) {
      message(error.message);
      logout.disabled = false;
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) void saveNow(); });
  window.addEventListener('pagehide', () => { void saveNow(); });

  // Lưu ngay (ví dụ chiến lực vừa đổi), không chờ lượt tự lưu; đang lưu dở thì lưu tiếp sau đó.
  const saveNow = async () => {
    if (forgeRequest) await forgeRequest.catch(() => {});
    if (pending && !await pending) return false;
    return save();
  };

  async function signOut() {
    if (closing) return;
    closing = true;
    try {
      // Flush again in case progress changed while an earlier save was in flight.
      if (!await saveNow()) throw new Error(status.textContent);
      await request('logout', 'POST', {});
      location.reload();
    } catch (error) {
      closing = false;
      throw error;
    }
  }

  function forge(path, details, apply) {
    if (!account || closing || forgeRequest) return null;
    forgeRequest = (async () => {
      if (pending && !await pending || !await save()) throw new Error(status.textContent);
      const response = await request(path, 'POST', {...details, revision:account.revision});
      account.revision = response.revision;
      if (response.result) apply(response);
      return response.result;
    })().finally(() => { forgeRequest = undefined; });
    return forgeRequest;
  }

  async function saveCharacter(path, method, fields) {
    const {character} = await request(path, method, fields);
    account.character = character;
    return character;
  }

  return {
    init, saveNow, signOut, forge, forging:() => Boolean(forgeRequest),
    createCharacter:fields => saveCharacter('character', 'POST', fields),
    setCharacterSkin:skin => saveCharacter('character/skin', 'PUT', {skin})
  };
}
