import {formatCultivationPercent} from '../characters/intro-cultivation.js';
import { clamp } from '../engine/pixels.js';
import { characterSkinArtwork } from '../characters/heroine-previews.js';
import {
  createCultivationEffects, cultivationBreakthroughDuration, cultivationOverflowThreshold
} from './cultivation-effects.js';

export function setText(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

export function bindCharacterPortrait(panel) {
  const target=panel.querySelector('.hud-portrait span');
  let shown;
  return player => {
    const portrait=characterSkinArtwork(player)?.portrait;
    if (shown===portrait) return;
    shown=portrait;
    if (portrait) target.style.setProperty('--character-portrait',`url("${portrait}")`);
    else target.style.removeProperty('--character-portrait');
  };
}

export const formatNumber = new Intl.NumberFormat('vi-VN').format;

// Đồ rèn cộng chỉ số tới phần trăm đơn vị, thanh trên màn hình chỉ cần số nguyên.
export function formatMeterValue(value, max) {
  const whole = Math.round(max);
  return `${formatNumber(value >= max ? whole : Math.min(Math.round(value), whole))} / ${formatNumber(whole)}`;
}

export function displayedStamina(value, max) {
  return value >= max ? max : Math.floor(value);
}

export function bindMeter(meter, valueLabel, display=value=>value) {
  return (value, max) => {
    if (meter.max !== max) meter.max = max;
    if (meter.value !== value || !meter.hasAttribute('value')) meter.value = value;
    setText(valueLabel, formatMeterValue(value >= max ? max : display(value), max));
  };
}

export function bindCultivationHud(panel, reducedEffects) {
  const meter = panel.querySelector('#cultivation-progress');
  const label = panel.querySelector('#cultivation-progress-value');
  const drawEffects = createCultivationEffects(panel.querySelector('.hud-cultivation-effects'));
  let previousCultivation;
  let previousBreakthroughCount;
  let breakthroughTime = null;

  return function showCultivation(cultivation, now = performance.now() / 1000) {
    if (cultivation !== previousCultivation) {
      previousCultivation = cultivation;
      previousBreakthroughCount = cultivation.breakthroughCount;
      breakthroughTime = null;
    } else if (cultivation.breakthroughCount > previousBreakthroughCount) {
      previousBreakthroughCount = cultivation.breakthroughCount;
      breakthroughTime = now;
    }

    const age = breakthroughTime === null ? null : now - breakthroughTime;
    const breaking = age !== null && age < cultivationBreakthroughDuration;
    const progress = clamp(cultivation.progress, 0, 1);
    const shownProgress = breaking && age < .32 ? 1 : progress;
    const state = breaking ? 'breakthrough'
      : progress >= cultivationOverflowThreshold ? 'overflow' : 'filling';
    if (panel.dataset.state !== state) panel.dataset.state = state;
    if (!meter.hasAttribute('value') || meter.value !== shownProgress) {
      meter.value = shownProgress;
      setText(label, formatCultivationPercent(shownProgress));
      meter.setAttribute('aria-valuetext', label.textContent);
    }
    drawEffects(shownProgress, now, age, reducedEffects.matches);
  };
}

export function bindTargetHud(panel, lockButton, notice) {
  const name = panel.querySelector('#hud-target-name');
  const rank = panel.querySelector('#hud-target-rank');
  const health = panel.querySelector('#target-health');
  const healthBar = health.parentElement;
  const showHealth = bindMeter(health, panel.querySelector('#target-health-value'),Math.ceil);
  const lockIndicator = panel.querySelector('#hud-lock-state');
  const focus = panel.querySelector('#hud-target-focus');
  const focusName = panel.querySelector('#hud-target-focus-name');
  const detail = panel.querySelector('#hud-target-detail');
  const status = notice.querySelector('#encounter-status');
  const retry = notice.querySelector('#retry-encounter');

  const hunt=panel.querySelector('#hunt-readout');
  const poise=hunt.querySelector('.hunt-poise');
  const gauge=poise.querySelector('span');
  const fill=gauge.firstElementChild;
  const count=poise.querySelector('b');
  const action=hunt.querySelector('.hunt-action');
  function updateHunt(data) {
    if (hunt.hidden===Boolean(data)) hunt.hidden=!data;
    if (!data) return;
    const {profile,variant,cue:[phase,text,ratio]}=data;
    if (hunt.dataset.variant!==String(variant)) {
      hunt.dataset.variant=variant;
      hunt.style.setProperty('--hunt-accent',profile.color);
      poise.hidden=!profile.guard;
    }
    if (profile.guard) {
      const percent=Math.round(100*data.poise/profile.guard);
      if (gauge.getAttribute('aria-valuenow')!==String(percent)) {
        gauge.setAttribute('aria-valuenow',percent);
        fill.style.width=percent+'%';
        setText(count,percent+'%');
      }
    }
    if (action.dataset.phase!==phase) action.dataset.phase=phase;
    setText(action.firstElementChild,profile.label ?? (profile.level?'LK '+profile.level:''));
    setText(action.lastElementChild,text);
    const progress=Math.round(clamp(ratio,0,1)*100)+'%';
    if (action.style.getPropertyValue('--charge')!==progress) action.style.setProperty('--charge',progress);
  }

  return function showTarget(target) {
    const locked = target?.locked === true;
    const pressed = String(locked);
    const label = locked ? 'Bỏ khóa' : 'Khóa mục tiêu';
    if (lockButton.getAttribute('aria-pressed') !== pressed) {
      lockButton.setAttribute('aria-pressed', pressed);
      lockButton.setAttribute('aria-label', label);
      lockButton.title = label;
    }
    const hideLock = !locked;
    const hidePanel = !locked && !target?.visible;
    if (lockIndicator.hidden !== hideLock) lockIndicator.hidden = hideLock;
    if (panel.hidden !== hidePanel) panel.hidden = hidePanel;

    const message = target?.message ?? '';
    const hideRetry = !target?.canRetry;
    const hideStatus = message === '';
    const hideNotice = hideStatus && hideRetry;
    setText(status, message);
    if (status.hidden !== hideStatus) status.hidden = hideStatus;
    if (retry.hidden !== hideRetry) retry.hidden = hideRetry;
    if (notice.hidden !== hideNotice) notice.hidden = hideNotice;
    if (hidePanel) return;
    updateHunt(target.hunt);

    // Both ranks use the same live data. A boss selects the ornate frame and larger meter.
    const {name: targetName, rank: targetRank = 'normal', hp, maxHp, focusName: aimedAt = '', detail: about = ''} = target;
    setText(detail, about);
    if (detail.hidden !== (about === '')) detail.hidden = about === '';
    if (panel.dataset.rank !== targetRank) panel.dataset.rank = targetRank;
    const hideRank = targetRank !== 'boss' && targetRank !== 'elite';
    if (!hideRank) setText(rank,targetRank==='boss' ? (target.stage?'Pha '+target.stage:'Boss') : 'Tinh anh');
    if (rank.hidden !== hideRank) rank.hidden = hideRank;
    setText(name, targetName);
    const hasHealth = Number.isFinite(maxHp);
    if (healthBar.hidden === hasHealth) healthBar.hidden = !hasHealth;
    if (hasHealth) showHealth(hp, maxHp);
    setText(focusName, aimedAt);
    const hideFocus = aimedAt === '';
    if (focus.hidden !== hideFocus) focus.hidden = hideFocus;
  };
}
