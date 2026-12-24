import {setText} from './hud.js';
import {createPlayRecovery} from './play-recovery.js';

async function request(path, method = 'GET', data, keepalive = false, binding) {
  const response = await fetch(new URL('./api/' + path, document.baseURI), {
    method, keepalive, cache:'no-store',
    headers:{...binding,...(data && {'Content-Type':'application/json'})},
    ...(data && {body:JSON.stringify(data)})
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw Object.assign(new Error(result?.error ?? 'Không kết nối được máy chủ tài khoản.'), {status:response.status});
  }
  return result;
}

export function bindAccounts(dialog, button, capture, openDialog, {onBlocked=()=>{}, onPlay=()=>{}, onCorrected=()=>{}, onReclaimed=()=>{}}={}) {
  const form = dialog.querySelector('form');
  const close = dialog.querySelector('[data-close-account]');
  const status = dialog.querySelector('[data-account-status]');
  const logout = dialog.querySelector('[data-logout]');
  const retry = dialog.querySelector('[data-retry-account]');
  let account, saved, pending, blocked, forgeRequest;
  const takeover = dialog.querySelector('[data-takeover-account]');
  const transferred=sessionStorage.getItem('luyen-kiem:transferred-tab');
  if (transferred) sessionStorage.removeItem('luyen-kiem:transferred-tab');
  const tab = transferred || Array.from(crypto.getRandomValues(new Uint8Array(18)), n=>n.toString(16).padStart(2,'0')).join('');
  let reloading=false;
  const channel = typeof BroadcastChannel==='undefined' ? undefined : new BroadcastChannel('luyen-kiem-session');
  let closing = false, control=false, playRequest, waitingForControl, lastPlayAt=0;
  const boundRequest = (path,method,body,keepalive) => request(path,method,body,keepalive,
    {'X-Game-Session':account.session,'X-Game-Tab':tab});

  function loseControl(code) {
    control=false;
    blocked=true;
    message(code===423 ? 'Nhân vật đang hoạt động ở tab khác.' : 'Tài khoản đã đổi ở tab khác hoặc phiên đã hết. Tải lại để tiếp tục.');
    form.hidden=true;
    close.hidden=true;
    logout.hidden=true;
    retry.hidden=code===423;
    takeover.hidden=code!==423;
    onBlocked();
    if (!dialog.open) openDialog(dialog);
  }

  // 423 từ máy chủ có thể chỉ là hạn giữ quyền của chính tab này đã trôi qua lúc mất kết nối.
  // Xin lại một lần trước khi báo có tab khác; tab khác nhận quyền qua kênh dưới vẫn bị chặn ngay.
  const playRefused = createPlayRecovery({
    claim:()=>claim('claim'),
    lose:code=>loseControl(code),
    resumed:()=>onReclaimed()
  });
  const refuse = (code, sentAt) => playRefused(code, {holding:control && !blocked && !closing, sentAt});

  channel?.addEventListener('message', ({data})=>{
    if (!account || data.tab===tab) return;
    if (data.type==='login') void request('account').then(({account:current})=>{
      if (current?.session!==account.session) loseControl(401);
    }).catch(()=>{});
    if (data.type==='takeover' && data.session===account.session) loseControl(423);
  });

  function acceptPlay(data) {
    if (!control || !data.view || data.view.at<lastPlayAt || data.revision<account.revision) return;
    lastPlayAt=data.view.at;
    if (Number.isSafeInteger(data.revision)) account.revision=Math.max(account.revision,data.revision);
    onPlay(data.view);
  }

  async function claim(action) {
    const result=await boundRequest('play','POST',{action});
    blocked=false;
    control=true;
    takeover.hidden=true;
    retry.hidden=true;
    close.hidden=false;
    logout.hidden=false;
    acceptPlay(result);
    return result;
  }

  takeover?.addEventListener('click',async ()=>{
    takeover.disabled=true;
    try {
      await claim('takeover');
      channel?.postMessage({type:'takeover',session:account.session,tab});
      const loaded=await request('account');
      if (loaded.account?.session!==account.session) {loseControl(401);return;}
      Object.assign(account,loaded.account);
      if (waitingForControl) { waitingForControl(); waitingForControl=undefined; dialog.close(); }
      else { reloading=true; sessionStorage.setItem('luyen-kiem:transferred-tab',tab); location.reload(); }
    } catch (error) {
      if (error.status===401) loseControl(401);
      else message(error.message);
    } finally { takeover.disabled=false; }
  });


  function message(text) {
    setText(status, text);
    button.title = [button.textContent, text].join(' · ');
  }

  async function save() {
    if (!account || !control || blocked) return !blocked;
    if (pending) return pending;
    const progress = capture();
    if (!progress) return true;
    const serialized = JSON.stringify(progress);
    if (serialized === saved) return true;
    const sentAt = Date.now();
    pending = boundRequest('progress', 'PUT', {revision:account.revision, progress}, true)
      .then(({revision, corrected}) => {
        account.revision = revision;
        // Cho phép gửi lại đúng bộ chiêu vừa bị từ chối sau khi thoát giao chiến.
        saved = corrected?.skills ? undefined : serialized;
        if (corrected) onCorrected(corrected);
        message('Đã lưu tiến độ.');
        return true;
      }).catch(error => {
        if (error.status===401 || error.status===423) { void refuse(error.status, sentAt); return false; }
        blocked = error.status === 409;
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
      button.title = 'Tài khoản · '+account.username;
      form.hidden = true;
      close.hidden = false;
      try { await claim('claim'); }
      catch (error) {
        if (error.status!==423) { loseControl(error.status); return {}; }
        loseControl(423);
        await new Promise(resolve=>{ waitingForControl=resolve; });
      }
      message('Đã đăng nhập.');
      setInterval(() => { if (!closing && !forgeRequest && !playRequest) void save(); }, 2500);
    } else openDialog(dialog);
    return {account};
  }

  dialog.addEventListener('cancel', event => {
    if (!account || !control) event.preventDefault();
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
      channel?.postMessage({type:'login',tab});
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
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void saveNow();
    else if (control) void play('sync');
  });
  window.addEventListener('pagehide', () => {
    if (!control || reloading) return;
    const release=()=>boundRequest('play','POST',{action:'release'},true).catch(()=>{});
    void saveNow().finally(release);
  });
  window.addEventListener('pageshow',event=>{
    if (event.persisted) location.reload();
  });

  function play(action, details) {
    if (!control || blocked || closing) return Promise.resolve();
    const waiting=playRequest;
    const operation=(async ()=>{
      if (waiting) await waiting;
      if (pending && !await pending) return;
      if (forgeRequest) await forgeRequest.catch(()=>{});
      if (!control || blocked) return;
      if (['start','boost','advance','gather','select-root','select-primary-root','brew','alchemy-order','alchemy-study','furnace','alchemist-exam','awaken-root','unlock-root','fuse-root','carve-pattern','raise-root','awaken-convergence'].includes(action) && !await save()) return;
      const sentAt=Date.now();
      try {
        const result=await boundRequest('play','POST',{action,...details});
        acceptPlay(result);
        return result.view;
      } catch (error) {
        if (error.status===401 || error.status===423) void refuse(error.status, sentAt);
        else message(error.message);
      }
    })().finally(()=>{ if (playRequest===operation) playRequest=undefined; });
    playRequest=operation;
    return operation;
  }

  // Lưu ngay (ví dụ chiến lực vừa đổi), không chờ lượt tự lưu; đang lưu dở thì lưu tiếp sau đó.
  const saveNow = async () => {
    if (playRequest) await playRequest;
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
      await boundRequest('logout', 'POST', {});
      channel?.postMessage({type:'login',tab});
      location.reload();
    } catch (error) {
      closing = false;
      throw error;
    }
  }

  function forge(path, details, apply) {
    if (!account || !control || closing || forgeRequest || playRequest) return null;
    forgeRequest = (async () => {
      if (pending && !await pending || !await save()) throw new Error(status.textContent);
      const response = await boundRequest(path, 'POST', {...details, revision:account.revision});
      account.revision = response.revision;
      if (response.result) apply(response);
      return response.result;
    })().finally(() => { forgeRequest = undefined; });
    return forgeRequest;
  }

  async function saveCharacter(path, method, fields) {
    const {character} = await boundRequest(path, method, fields);
    account.character = character;
    return character;
  }

  return {
    towerRevision:()=>account?.revision,
    acceptTower(revision) {
      if (account && Number.isSafeInteger(revision) && revision>=account.revision) account.revision=revision;
    },
    async administer(command) {
      if (!account?.localAdmin || !control || closing || playRequest || forgeRequest || !await saveNow())
        throw Error('Hãy đợi lưu tiến độ rồi thử lại.');
      closing=true;
      try {
        await boundRequest('local-admin','POST',{...command,revision:account.revision});
        sessionStorage.setItem('luyen-kiem:transferred-tab',tab);
        reloading=true;
        location.reload();
      } catch (err) { closing=false; throw err; }
    },
    init, saveNow, signOut, forge, play, acceptPlay, loseControl, playRefused:(code,sentAt)=>refuse(code,sentAt), tab, forging:() => Boolean(forgeRequest),
    createCharacter:fields => saveCharacter('character', 'POST', fields),
    setCharacterSkin:skin => saveCharacter('character/skin', 'PUT', {skin}),
    loadAchievements:() => boundRequest('achievements'),
    equipAchievement:id => boundRequest('achievements', 'PUT', {id}),
    loadLoot:()=>boundRequest('loot'),
    mail:read=>read===undefined?boundRequest('mail'):boundRequest('mail','POST',{read}),
    loadMarket:()=>boundRequest('market'),
    marketNotice:()=>boundRequest('market/notice'),
    loadDaily:()=>boundRequest('daily'),
    loadDungeons:()=>boundRequest('dungeons'),
    updateParty:(action,id,mode,deadline)=>boundRequest('party','POST',{action,id,mode,deadline}),
    enterDungeon:(id,mode,solo)=>boundRequest('dungeons/enter','POST',{id,mode,solo})
  };
}
