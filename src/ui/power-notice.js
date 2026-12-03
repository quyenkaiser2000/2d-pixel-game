import { formatNumber, setText } from './hud.js';

const countDuration = 550;
const noticeDuration = 2200;

export function bindPowerNotice(panel, reducedEffects) {
  const notice = panel.querySelector('#hud-power-notice');
  const value = panel.querySelector('#hud-power-notice-value');
  const delta = panel.querySelector('#hud-power-notice-delta');
  const status = panel.querySelector('#hud-power-notice-status');
  const shell = panel.closest('.game-shell');
  const supportsPopover = typeof notice.showPopover === 'function';
  let previousScore;
  let activeDialog;
  let frame;
  let hideTimer;
  let animation;

  function positionNotice() {
    if (!supportsPopover || activeDialog || notice.hidden) return;
    const {left, top, width} = panel.getBoundingClientRect();
    notice.style.setProperty('--power-notice-x', `${left + width / 2}px`);
    notice.style.setProperty('--power-notice-y', `${top - 5}px`);
  }

  function syncLayer(dialog = activeDialog) {
    const openDialog = dialog?.open ? dialog : [...shell.querySelectorAll('dialog[open]')].at(-1);
    const layerChanged = openDialog !== activeDialog;
    activeDialog = openDialog;
    const host = activeDialog ?? panel;
    if (status.parentElement !== host) host.append(status);
    notice.toggleAttribute('data-over-dialog', Boolean(activeDialog));
    if (notice.hidden) return;

    if (supportsPopover) {
      positionNotice();
      // The top layer follows insertion order, including dialogs opened during a toast.
      if (layerChanged && notice.matches(':popover-open')) notice.hidePopover();
      if (!notice.matches(':popover-open')) notice.showPopover();
    } else if (notice.parentElement !== host) {
      host.append(notice);
    }
  }

  const dialogObserver = new MutationObserver(records => {
    const dialogs = records.filter(({target}) => target instanceof HTMLDialogElement);
    if (dialogs.length) syncLayer(dialogs.findLast(({target}) => target.open)?.target);
  });
  dialogObserver.observe(shell, {subtree:true, attributes:true, attributeFilter:['open']});
  window.addEventListener('resize', positionNotice);

  return function showPowerNotice(score, {announceUnchanged = false} = {}) {
    const from = previousScore ?? score;
    previousScore = score;
    if (from === score && !announceUnchanged) return;

    clearTimeout(hideTimer);
    cancelAnimationFrame(frame);
    animation?.cancel();

    const direction = score > from ? 'up' : score < from ? 'down' : 'same';
    const change = formatNumber(Math.abs(score - from));
    const finalScore = formatNumber(score);
    notice.dataset.direction = direction;
    setText(delta, direction === 'same' ? 'Giữ nguyên' : (direction === 'up' ? '+' : '−') + change);
    notice.hidden = false;
    syncLayer();
    const spokenChange = direction === 'same' ? 'Giữ nguyên' : `${direction === 'up' ? 'Tăng' : 'Giảm'} ${change}`;
    setText(status, `Chiến lực ${finalScore}. ${spokenChange}.`);

    if (reducedEffects.matches) {
      setText(value, finalScore);
    } else {
      setText(value, formatNumber(from));
      animation = notice.animate({
        opacity: [0, 1, 1, 0],
        translate: ['0 6px', '0 0', '0 0', '0 -6px'],
        offset: [0, .09, .82, 1]
      }, {duration: noticeDuration, fill: 'forwards'});
      const started = performance.now();

      function count(now) {
        const progress = Math.min(1, Math.max(0, (now - started) / countDuration));
        const eased = 1 - (1 - progress) ** 2;
        setText(value, formatNumber(Math.round(from + (score - from) * eased)));
        if (progress < 1) frame = requestAnimationFrame(count);
      }

      if (from !== score) frame = requestAnimationFrame(count);
    }

    hideTimer = setTimeout(() => {
      cancelAnimationFrame(frame);
      setText(value, finalScore);
      if (supportsPopover && notice.matches(':popover-open')) notice.hidePopover();
      notice.hidden = true;
      setText(status, '');
    }, noticeDuration);
  };
}
