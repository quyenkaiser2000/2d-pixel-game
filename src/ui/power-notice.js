import { formatNumber, setText } from './hud.js';

const countDuration = 550;
const noticeDuration = 2200;

export function bindPowerNotice(panel, reducedEffects) {
  const notice = panel.querySelector('#hud-power-notice');
  const value = panel.querySelector('#hud-power-notice-value');
  const delta = panel.querySelector('#hud-power-notice-delta');
  const status = panel.querySelector('#hud-power-notice-status');
  let previousScore;
  let frame;
  let hideTimer;
  let animation;

  return function showPowerNotice(score) {
    const from = previousScore;
    previousScore = score;
    if (from === undefined || from === score) return;

    clearTimeout(hideTimer);
    cancelAnimationFrame(frame);
    animation?.cancel();

    const increased = score > from;
    const change = formatNumber(Math.abs(score - from));
    const finalScore = formatNumber(score);
    notice.dataset.direction = increased ? 'up' : 'down';
    setText(delta, (increased ? '+' : '−') + change);
    setText(status, `Chiến lực ${finalScore}. ${increased ? 'Tăng' : 'Giảm'} ${change}.`);
    notice.hidden = false;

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

      frame = requestAnimationFrame(count);
    }

    hideTimer = setTimeout(() => {
      cancelAnimationFrame(frame);
      setText(value, finalScore);
      notice.hidden = true;
    }, noticeDuration);
  };
}
