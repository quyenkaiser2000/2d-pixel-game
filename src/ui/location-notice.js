// A return to the idle label after an attack is not another arrival.
export function bindLocationNotice(title,status,sword){
  const box=title.closest('.hud-location');
  let zone,arrivalTimer,messageTimer,arriving=false,showingMessage=false;
  function refresh(){
    const quiet=!arriving && !showingMessage && sword.hidden;
    box.classList.toggle('is-quiet',quiet);
    if(!quiet){
      box.classList.toggle('message-only',!arriving);
      status.hidden=!showingMessage && !(arriving && zone && zone!==title.textContent);
    }
  }
  function arrive(name,area){
    title.textContent=name;
    zone=area || name;
    status.textContent=zone;
    clearTimeout(arrivalTimer);
    clearTimeout(messageTimer);
    showingMessage=false;
    arriving=true;
    refresh();
    arrivalTimer=setTimeout(()=>{arriving=false;refresh();},2600);
  }
  function showStatus(message){
    if(status.textContent===message)return;
    status.textContent=message;
    clearTimeout(messageTimer);
    showingMessage=!!message && message!==zone && message!==title.textContent;
    if(showingMessage)messageTimer=setTimeout(()=>{showingMessage=false;refresh();},3200);
    refresh();
  }
  function showZone(area){
    if(area!==zone)arrive(title.textContent,area);
    else showStatus(area);
  }
  return {arrive,showStatus,showZone,refresh};
}
