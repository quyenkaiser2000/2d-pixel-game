export function visibleTrainingControl(selector, scope = document) {
  return [...scope.querySelectorAll(selector)].find(element => !element.disabled &&
    !element.closest('[hidden]') && element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden');
}

export function createTrainingPointer(getTarget, allowInteraction) {
  const overlay = document.createElement('div');
  overlay.className = 'training-overlay';
  overlay.hidden = true;
  overlay.setAttribute('aria-hidden', 'true');
  if (overlay.showPopover) overlay.setAttribute('popover', 'manual');

  const spotlight = document.createElement('div');
  spotlight.className = 'training-spotlight';
  const pointer = document.createElement('span');
  pointer.className = 'training-pointer';
  pointer.textContent = '➤';
  overlay.append(spotlight, pointer);
  document.body.append(overlay);
  let target;

  function hideOverlay() {
    if (overlay.hidePopover && overlay.matches(':popover-open')) overlay.hidePopover();
    overlay.hidden = true;
  }

  function update() {
    const next = getTarget();
    if (next !== target) {
      target?.classList.remove('training-highlight');
      target = next;
      target?.classList.add('training-highlight');
      if (target?.closest('dialog')) target.scrollIntoView({block:'nearest', inline:'nearest'});
      const container = target?.closest('dialog') ?? document.body;
      if (overlay.parentElement !== container) {
        hideOverlay();
        container.append(overlay);
      }
    }
    const bounds = target?.getBoundingClientRect();
    if (!bounds || bounds.bottom <= 0 || bounds.top >= innerHeight || bounds.right <= 0 || bounds.left >= innerWidth) {
      hideOverlay();
      return;
    }
    const padding = 5;
    spotlight.style.inset = [
      Math.max(0, bounds.top - padding), Math.max(0, innerWidth - bounds.right - padding),
      Math.max(0, innerHeight - bounds.bottom - padding), Math.max(0, bounds.left - padding)
    ].map(value => `${value}px`).join(' ');
    const left = bounds.left > 53;
    pointer.classList.toggle('points-left', !left);
    pointer.style.left = `${left ? bounds.left - 48 : Math.min(innerWidth - 32, bounds.right + 10)}px`;
    pointer.style.top = `${Math.max(4, bounds.top + bounds.height / 2 - 17)}px`;
    overlay.hidden = false;
    if (overlay.showPopover && !overlay.matches(':popover-open')) overlay.showPopover();
  }

  function block(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  let pressed;
  window.addEventListener('pointerdown', event => {
    const current = getTarget();
    pressed = current?.contains(event.target) ? current : undefined;
    if (current && !pressed && !allowInteraction(event)) block(event);
  }, true);
  window.addEventListener('click', event => {
    const authorized = pressed?.contains(event.target) || (target === event.target && target.matches('input[type="checkbox"]'));
    pressed = undefined;
    if (authorized) return;
    const current = getTarget();
    if (current && !current.contains(event.target) && !allowInteraction(event)) block(event);
  }, true);
  window.addEventListener('contextmenu', event => {
    if (getTarget()) block(event);
  }, true);

  window.addEventListener('keydown', event => {
    const current = getTarget();
    if (!current || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === 'Tab') {
      current.focus();
      block(event);
      return;
    }
    if (current.contains(event.target) && ['Enter', 'Space'].includes(event.code) && !event.repeat) return;
    block(event);
  }, true);

  return update;
}
