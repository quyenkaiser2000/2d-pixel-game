export function bindMobileViewport(shell, landscape) {
  const viewport = window.visualViewport;
  if (!viewport) return;
  let frame;

  function update() {
    frame = undefined;
    const {width, height, scale, pageLeft, pageTop, offsetLeft, offsetTop} = viewport;
    const active = landscape.matches && scale > 0 && width > 0 && height > 0;
    const fit = active && (Math.abs(scale - 1) > .01 || Math.abs(pageLeft) > .5 || Math.abs(pageTop) > .5);
    shell.toggleAttribute('data-mobile-viewport-fit', fit);
    if (!active) return;

    const style = shell.style;
    style.setProperty('--mobile-viewport-width', `${width * scale}px`);
    style.setProperty('--mobile-viewport-height', `${height * scale}px`);
    if (!fit) return;

    // Keep the HUD's layout size while compensating for the browser's page zoom.
    style.setProperty('--mobile-viewport-left', `${pageLeft}px`);
    style.setProperty('--mobile-viewport-top', `${pageTop}px`);
    style.setProperty('--mobile-viewport-scale', String(1 / scale));
    style.setProperty('--mobile-viewport-center-x', `${offsetLeft + width / 2}px`);
    style.setProperty('--mobile-viewport-center-y', `${offsetTop + height / 2}px`);
  }

  function schedule() {
    frame ??= requestAnimationFrame(update);
  }

  window.addEventListener('resize', schedule);
  window.addEventListener('scroll', schedule, {passive: true});
  document.addEventListener('fullscreenchange', schedule);
  document.addEventListener('webkitfullscreenchange', schedule);
  viewport.addEventListener('resize', schedule, {passive: true});
  viewport.addEventListener('scroll', schedule, {passive: true});
  landscape.addEventListener('change', schedule);
  update();
}
