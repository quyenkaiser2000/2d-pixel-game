export function visibleTrainingControl(selector, scope = document) {
  return [...scope.querySelectorAll(selector)].find(element => !element.disabled &&
    !element.closest('[hidden]') && element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden');
}

export function createTrainingPointer(getTarget, allowInteraction) {
  const pointer = document.createElement('span');
  pointer.className = 'training-pointer';
  pointer.setAttribute('aria-hidden', 'true');
  pointer.textContent = '➤';
  pointer.hidden = true;
  document.body.append(pointer);
  let target;

  function update() {
    const next = getTarget();
    if (next !== target) {
      target?.classList.remove('training-highlight');
      target = next;
      target?.classList.add('training-highlight');
      if (target?.closest('dialog')) target.scrollIntoView({block:'nearest', inline:'nearest'});
      (target?.closest('dialog') ?? document.body).append(pointer);
    }
    const bounds = target?.getBoundingClientRect();
    pointer.hidden = !bounds || bounds.bottom <= 0 || bounds.top >= innerHeight;
    if (pointer.hidden) return;
    const left = bounds.left > 53;
    pointer.classList.toggle('points-left', !left);
    pointer.style.left = `${left ? bounds.left - 48 : Math.min(innerWidth - 32, bounds.right + 10)}px`;
    pointer.style.top = `${Math.max(4, bounds.top + bounds.height / 2 - 17)}px`;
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
