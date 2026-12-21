export const mobileLandscapeQuery = '(orientation: landscape) and (pointer: coarse) and (hover: none) and (max-height: 540px)';

export function bindMobileFeatureMenu(toggle, shortcuts, landscape) {
  const navigator = toggle.parentElement;
  const ranking = navigator.querySelector('#ranking-button');
  const achievements = navigator.querySelector('#achievements-button');
  const dungeons = navigator.querySelector('#dungeons-button');
  const worldBoss = navigator.querySelector('#world-boss-button');
  const tower = navigator.querySelector('#tower-button');
  const daily = navigator.querySelector('#daily-button');
  const checkin = navigator.querySelector('#checkin-button');
  const activities = [daily, checkin, worldBoss, dungeons, navigator.querySelector("#tide-button"), tower, achievements, ranking, navigator.querySelector('#market-button'), navigator.querySelector('#mail-button')].filter(Boolean);
  const achievementTools = achievements.parentElement;
  const account = navigator.querySelector('#account-button');
  const settings = navigator.querySelector('#settings-button');
  const expanded = () => toggle.getAttribute('aria-expanded') === 'true';

  function close(restoreFocus = true) {
    if (!expanded()) return false;
    if (restoreFocus && shortcuts.contains(document.activeElement)) toggle.focus({preventScroll: true});
    toggle.setAttribute('aria-expanded', 'false');
    return true;
  }

  function updateLayout({matches}) {
    close(false);
    if (matches) shortcuts.append(...activities, account, settings);
    else {
      achievementTools.append(...activities);
      toggle.before(account, settings);
    }
  }

  toggle.addEventListener('click', () => {
    if (landscape.matches && !close()) toggle.setAttribute('aria-expanded', 'true');
  });
  shortcuts.addEventListener('focusin', event => {
    if (landscape.matches && expanded()) event.target.scrollIntoView({block: 'nearest', inline: 'nearest'});
  });
  document.addEventListener('pointerdown', event => {
    if (expanded() && !toggle.contains(event.target) && !shortcuts.contains(event.target)) close(false);
  });
  document.addEventListener('keydown', event => {
    if (event.code === 'Escape' && close()) {
      event.preventDefault();
      event.stopPropagation();
    }
  });
  landscape.addEventListener('change', updateLayout);
  if (landscape.matches) updateLayout(landscape);

  return {
    get collapsed() { return landscape.matches && !expanded(); },
    close
  };
}
