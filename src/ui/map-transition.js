import {setText} from './hud.js';

const minimumLoadingMs = 1000;

// Animations do not advance in a hidden tab, so their `finished` never settles there.
// Resolves at once when the tab is hidden, or as soon as it becomes hidden.
function untilHidden(signal) {
  if (document.hidden) return Promise.resolve();
  return new Promise(resolve => {
    document.addEventListener('visibilitychange', () => { if (document.hidden) resolve(); }, {signal});
  });
}

export function bindMapTransition(overlay, reducedMotion) {
  const fog = overlay.querySelector('.map-transition-fog');
  const content = overlay.querySelector('.map-transition-content');
  const title = overlay.querySelector('.map-transition-name');
  const status = overlay.querySelector('.map-transition-status');
  const progress = overlay.querySelector('progress');
  let animation, fogAnimation;

  function fade(from, to, duration, minimum=0) {
    animation?.cancel();
    const fadeTime = document.hidden ? 0 : reducedMotion.matches ? 90 : duration;
    const totalTime = Math.max(fadeTime,minimum);
    const keyframes = fadeTime===0
      ? [{opacity:to}, {opacity:to}]
      : totalTime>fadeTime
      ? [{opacity:from}, {opacity:to, offset:fadeTime/totalTime}, {opacity:to}]
      : [{opacity:from}, {opacity:to}];
    animation = overlay.animate(keyframes, {
      duration:totalTime,
      easing:'ease-in-out',
      fill:'forwards'
    });
    return animation;
  }

  function sweepFog(from, to, duration) {
    fogAnimation?.cancel();
    if (reducedMotion.matches || document.hidden) return;
    fogAnimation = fog.animate([{transform:`translateX(${from}%)`}, {transform:`translateX(${to}%)`}], {
      duration,
      easing:'ease-out',
      fill:'forwards'
    });
  }

  function start(name, hasScene) {
    const opacity = overlay.hidden ? (hasScene ? 0 : 1) : Number(getComputedStyle(overlay).opacity);
    overlay.hidden = false;
    overlay.classList.remove('is-revealing');
    content.hidden = false;
    setText(title, name);
    setText(status, 'Đang tải địa hình và hình ảnh…');
    progress.value = 0;
    // Animation timelines can advance in large ticks when a browser tab is backgrounded.
    const minimum = new Promise(resolve => setTimeout(resolve,minimumLoadingMs));
    sweepFog(-24,0,175);
    const waiting = new AbortController();
    const cover = Promise.race([fade(opacity, 1, 175, minimumLoadingMs).finished.catch(() => {}), untilHidden(waiting.signal)])
      .finally(() => waiting.abort());
    return Promise.all([minimum,cover]);
  }

  function prepare() {
    progress.removeAttribute('value');
    setText(status, 'Đang chuẩn bị lối vào…');
  }

  // Tower transitions also run with a warm cache or a suspended map.
  // Fill the bar during the cover, then wait for assets / server readiness.
  async function startTimed(name, message) {
    const covered=start(name,false);
    setText(status,message);
    const current=animation;
    const began=performance.now();
    let frame;
    function tick(now) {
      if(animation!==current) return;
      progress.value=Math.min(90,90*(now-began)/minimumLoadingMs);
      if(progress.value<90) frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    await covered;
    cancelAnimationFrame(frame);
    // Preserve the filled portion through the handoff to finish().
    if(animation===current) progress.value=90;
  }

  function finish(ready) {
    if (ready) {
      progress.value = 100;
      setText(status, 'Đã sẵn sàng');
    } else {
      content.hidden = true;
    }
    overlay.classList.add('is-revealing');
    sweepFog(0,24,245);
    const reveal = fade(Number(getComputedStyle(overlay).opacity), 0, 245);
    reveal.finished.then(() => {
      if (animation !== reveal) return;
      overlay.hidden = true;
      content.hidden = true;
      reveal.cancel();
      fogAnimation?.cancel();
    }, () => {});
  }

  return {start, startTimed, prepare, finish, setProgress:value => { progress.value = value; }};
}
