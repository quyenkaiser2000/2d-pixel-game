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
  const dock = document.querySelector('#jade-dock');
  const fullscreen = navigator.querySelector('#mobile-fullscreen-button');
  const heading = document.createElement('h3');
  heading.textContent = 'Hoạt động';
  const expanded = () => toggle.getAttribute('aria-expanded') === 'true';

  function close(restoreFocus = true) {
    if (!expanded()) return false;
    if (restoreFocus && shortcuts.contains(document.activeElement)) toggle.focus({preventScroll: true});
    toggle.setAttribute('aria-expanded', 'false');
    return true;
  }

  function updateLayout({matches}) {
    close(false);
    if (matches) {
      fullscreen.before(toggle);
      shortcuts.append(heading, ...activities, account);
    }
    else {
      heading.remove();
      dock.append(toggle);
      achievementTools.append(...activities);
      fullscreen.before(account);
    }
  }

  toggle.addEventListener('click', () => {
    if (close()) return;
    toggle.setAttribute('aria-expanded', 'true');
    shortcuts.scrollTop = 0;
  });
  shortcuts.querySelector('header button').addEventListener('click', () => close());
  dock.querySelector('[data-quick=bag]').onclick = () => shortcuts.querySelector('[data-item-open=bag]').click();
  dock.querySelector('[data-quick=cultivation]').onclick = () => shortcuts.querySelector('[data-hud-page=cultivation]').click();
  shortcuts.addEventListener('focusin', event => {
    if (expanded()) event.target.scrollIntoView({block: 'nearest', inline: 'nearest'});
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
  updateLayout(landscape);

  return {
    get collapsed() { return !expanded(); },
    close
  };
}
