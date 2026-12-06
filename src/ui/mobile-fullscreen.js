export function bindMobileFullscreen(button, dialog, landscape, openDialog, clearInput) {
  const root = document.documentElement;
  const installed = matchMedia('(display-mode: fullscreen), (display-mode: standalone)');
  const fullscreen = () => document.fullscreenElement || document.webkitFullscreenElement;

  function sync() {
    button.hidden = !landscape.matches || Boolean(fullscreen()) || installed.matches || navigator.standalone === true;
    if (button.hidden && dialog.open) dialog.close();
  }

  function showHelp() {
    if (!button.hidden && !dialog.open) openDialog(dialog);
  }

  button.addEventListener('click', async () => {
    if (button.hidden) return;
    try {
      if (document.fullscreenEnabled !== false && root.requestFullscreen) {
        await root.requestFullscreen({navigationUI: 'hide'});
      } else if (document.webkitFullscreenEnabled !== false && root.webkitRequestFullscreen) {
        await root.webkitRequestFullscreen();
      } else {
        showHelp();
      }
    } catch {
      showHelp();
    }
  });

  function fullscreenChanged() {
    if (landscape.matches) clearInput();
    sync();
  }

  dialog.querySelector('.hud-dialog-close').addEventListener('click', () => dialog.close());
  document.addEventListener('fullscreenchange', fullscreenChanged);
  document.addEventListener('webkitfullscreenchange', fullscreenChanged);
  document.addEventListener('webkitfullscreenerror', showHelp);
  landscape.addEventListener('change', sync);
  installed.addEventListener('change', sync);
  sync();
}
