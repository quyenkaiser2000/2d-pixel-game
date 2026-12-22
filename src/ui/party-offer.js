import {dungeons,difficultyModes} from '../maps/dungeons.js';

export function bindPartyOffer({maps,openDialog,presence}) {
  const dialog=document.querySelector('#party-offer');
  const find=selector=>dialog.querySelector(selector);
  const accept=find('[data-join]'), decline=find('[data-decline]'), error=find('p');
  let current;

  function respond(action) {
    if (!current || decline.disabled || current.expires<=Date.now()) return;
    if (!presence.social({op:'field',action,token:current.token})) {
      error.textContent='Mất kết nối. Hãy thử lại.';
      error.hidden=false;
      return;
    }
    accept.disabled=decline.disabled=true;
  }
  accept.onclick=()=>respond('join');
  decline.onclick=()=>respond('decline');
  dialog.oncancel=e=>{e.preventDefault();respond('decline');};

  function show(invite) {
    if (!invite) {
      current=undefined;
      if (dialog.open) dialog.close();
      return;
    }
    if (current?.token!==invite.token) {
      current=invite;
      accept.disabled=decline.disabled=false;
      error.hidden=true;
      const dungeon=dungeons.get(invite.dungeon);
      const map=maps.get(invite.map)?.name;
      find('[data-host]').textContent=invite.name;
      find('[data-activity]').textContent=dungeon
        ? dungeon.name+' · '+difficultyModes[invite.mode??0].name
        : map?'Tự do · '+map:'Tự do';
      if (!dialog.open) openDialog(dialog);
      decline.focus();
    }
    const size=invite.size+' / 3 người';
    if (find('[data-size]').textContent!==size) find('[data-size]').textContent=size;
    find('time').textContent=Math.max(0,Math.ceil((invite.expires-Date.now())/1000))+' giây';
  }
  return {show,open:()=>dialog.open};
}
