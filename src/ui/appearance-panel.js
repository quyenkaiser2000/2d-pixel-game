export function bindAppearancePanel(panel, {setAppearance}) {
  const choices = [...panel.querySelectorAll('[data-skin]')];
  const status = panel.querySelector('[data-appearance-status]');
  let player;
  let pending = false;

  function refresh() {
    for (const choice of choices) {
      const selected = choice.dataset.skin === (player.skin ?? 'default');
      choice.disabled = pending;
      choice.setAttribute('aria-pressed', String(selected));
      choice.querySelector('[data-skin-state]').textContent = selected ? 'Đang mặc' : 'Mặc';
    }
  }

  for (const choice of choices) {
    choice.addEventListener('click', async () => {
      if (pending || !player || choice.getAttribute('aria-pressed') === 'true') return;
      pending = true;
      status.textContent = 'Đang đổi ngoại trang…';
      refresh();
      try {
        if (!await setAppearance(choice.dataset.skin)) throw new Error('Chưa đổi được ngoại trang. Hãy thử lại.');
        status.textContent = '';
      } catch (error) {
        status.textContent = error.message || 'Chưa đổi được ngoại trang. Hãy thử lại.';
      } finally {
        pending = false;
        refresh();
        if (!panel.hidden) choice.focus();
      }
    });
  }

  return function showAppearance(hero) {
    player = hero.player;
    if (!pending) status.textContent = '';
    refresh();
  };
}
