import {setText} from './hud.js';

export function bindMapTransition(overlay, reducedMotion) {
  const content = overlay.querySelector('.map-transition-content');
  const title = overlay.querySelector('.map-transition-name');
  const status = overlay.querySelector('.map-transition-status');
  const progress = overlay.querySelector('progress');
  let animation, panelTimer;

  function fade(from, to, duration) {
    animation?.cancel();
    animation = overlay.animate([{opacity:from}, {opacity:to}], {
      duration:reducedMotion.matches || document.hidden ? 0 : duration,
      easing:'ease-in-out',
      fill:'forwards'
    });
    return animation;
  }

  function start(name, hasScene) {
    const opacity = overlay.hidden ? (hasScene ? 0 : 1) : Number(getComputedStyle(overlay).opacity);
    clearTimeout(panelTimer);
    overlay.hidden = false;
    overlay.classList.remove('is-revealing');
    content.hidden = true;
    setText(title, name);
    setText(status, 'Đang tải địa hình và hình ảnh…');
    progress.value = 0;
    panelTimer = setTimeout(() => { content.hidden = false; }, 400);
    return fade(opacity, 1, 130).finished.catch(() => {});
  }

  function prepare() {
    progress.removeAttribute('value');
    setText(status, 'Đang chuẩn bị lối vào…');
    return !content.hidden;
  }

  function finish(ready) {
    clearTimeout(panelTimer);
    if (ready) {
      progress.value = 100;
      setText(status, 'Đã sẵn sàng');
    } else {
      content.hidden = true;
    }
    overlay.classList.add('is-revealing');
    const reveal = fade(Number(getComputedStyle(overlay).opacity), 0, 210);
    reveal.finished.then(() => {
      if (animation !== reveal) return;
      overlay.hidden = true;
      content.hidden = true;
      reveal.cancel();
    }, () => {});
  }

  return {start, prepare, finish, setProgress:value => { progress.value = value; }};
}
