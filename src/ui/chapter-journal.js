import { maps } from '../maps/index.js';
import { chapterOneView } from '../quests/chapter-one.js';
import { setText } from './hud.js';

export function bindChapterJournal(panel, {getCurrentMap, goToChapterObjective, onTrainingAction}) {
  const find = name => panel.querySelector(`[data-chapter-${name}]`);
  const template = find('card');
  const entries = panel.querySelector('#chapter-entries');
  const filters = [...panel.querySelectorAll('[data-chapter-filter]')];
  const main = find('main');
  const side = find('work');
  const mainGroup = find('main-group');
  const sideGroup = find('work-group');
  const guide = find('guide');
  const tutorial = find('tutorial');
  const empty = find('empty');
  const travel = find('travel');
  const routeLabel = travel.querySelector('b');
  const status = find('route-status');
  const footer = travel.parentElement;
  let current, currentRoute;
  let filter = 'all';
  let pending = false;

  function showStatus(message) {
    status.hidden = !message;
    setText(status, message);
    footer.hidden = status.hidden && travel.hidden;
  }

  async function routeTo(destination) {
    if (!destination || pending) return;
    pending = true;
    panel.dataset.routing = 'true';
    showStatus('Đang tìm đường…');
    let result;
    try {
      result = await goToChapterObjective(destination);
    } catch {
      result = false;
    } finally {
      pending = false;
      delete panel.dataset.routing;
    }
    showStatus(result === true ? '' : (typeof result === 'string' && result) || 'Chưa tìm được đường đến nhiệm vụ này.');
  }

  function card(quest, state, route) {
    const row = template.content.firstElementChild.cloneNode(true);
    let body = row.firstElementChild;
    const heading = body.querySelector('.chapter-card-title');
    const description = body.querySelector('.chapter-card-objective');
    const detail = body.querySelector('.chapter-card-detail');
    const badge = body.querySelector('.chapter-card-state');
    const reward = body.querySelector('.chapter-card-reward');
    const prizes = [...(quest.reward ? [`+${quest.reward} Linh thạch`] : []), ...(quest.gifts ?? []).map(({name, count}) => `+${count} ${name}`)];
    reward.hidden = !prizes.length || quest.done;
    if (!reward.hidden) setText(reward, prizes.join(' · '));

    setText(heading, quest.title);
    setText(badge, state);
    const descriptionText = quest.result || quest.objective;
    description.hidden = !descriptionText;
    if (!description.hidden) setText(description, descriptionText);
    const location = maps.get(quest.map)?.name;
    const detailText = [quest.contact, location, quest.level ? `Luyện Khí tầng ${quest.level}` : ''].filter(Boolean).join(' · ');
    detail.hidden = !detailText;
    if (!detail.hidden) setText(detail, detailText);

    if (route) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = body.className;
      button.append(...body.childNodes);
      body.replaceWith(button);
      body = button;
      button.dataset.chapterRoute = route.id;
      button.dataset.chapterMap = route.map;
      button.setAttribute('aria-label', `Dẫn đường tới ${route.title}`);
      button.addEventListener('click', () => routeTo(route));
      description.id = `chapter-objective-${route.id}`;
      detail.id = `chapter-location-${route.id}`;
      reward.id = `chapter-reward-${route.id}`;
      badge.id = `chapter-state-${route.id}`;
      button.setAttribute('aria-describedby', [description, detail, reward, badge].filter(field => !field.hidden).map(field => field.id).join(' '));
    }

    body.dataset.icon = quest.icon || 'scroll';
    if (quest.current) {
      row.setAttribute('aria-current', 'step');
      heading.dataset.chapterTitle = '';
      description.dataset.chapterObjective = '';
    } else if (quest.done) {
      row.classList.add('is-done');
    } else if (!route) {
      row.classList.add('is-locked');
    }
    return row;
  }

  function render() {
    const completed = filter === 'done';
    const stageRows = filter === 'side' ? [] : current.stages.flatMap(stage => {
      if (completed) return stage.done ? [card(stage, 'Đã xong')] : [];
      if (stage.current) {
        const quest = {...stage, map:current.targetMap, objective:current.objective};
        const state = current.tutorial?.step === current.step ? 'Hướng dẫn nhập môn' : 'Đang tiến hành';
        return [card(quest, state, currentRoute)];
      }
      return [];
    });
    if (filter === 'all' && current.step === 'complete') {
      stageRows.push(card({...current, done:true, icon:'scroll'}, 'Đã xong'));
    }

    const sideRows = filter === 'main' ? [] : (completed ? current.completedWork ?? [] : current.work).map(job => {
      if (completed) return card({...job, done:true}, 'Đã xong');
      return card(job, job.accepted ? 'Đang tiến hành' : 'Có thể nhận', maps.has(job.map) ? job : undefined);
    });

    main.replaceChildren(...stageRows);
    side.replaceChildren(...sideRows);
    mainGroup.hidden = !stageRows.length;
    sideGroup.hidden = !sideRows.length;
    const emptyMessage = completed && !stageRows.length && !sideRows.length ? 'Chưa hoàn thành nhiệm vụ nào.' :
      filter === 'main' && !stageRows.length ? 'Đã hoàn thành chính tuyến hiện tại. Xem lại trong mục Đã xong.' :
      (filter === 'side' || filter === 'all') && !sideRows.length
        ? current.active ? 'Bạn chưa nhận nhiệm vụ phụ nào.' : 'Nhiệm vụ phụ mở sau thử luyện nhập môn.'
        : '';
    empty.hidden = !emptyMessage;
    if (emptyMessage) setText(empty, emptyMessage);

    travel.hidden = !currentRoute || filter === 'side' || completed;
    travel.dataset.chapterMap = current.targetMap;
    if (!travel.hidden) {
      const label = current.targetMap === getCurrentMap() ? 'Dẫn đường chính tuyến' : `Dẫn đường tới ${maps.get(current.targetMap).name}`;
      setText(routeLabel, label);
    }
    footer.hidden = status.hidden && travel.hidden;
  }

  tutorial.addEventListener('click', () => {
    const step = current?.tutorial;
    if (step) void routeTo({id:step.step, map:step.map, title:step.title});
  });
  travel.addEventListener('click', () => routeTo(currentRoute));
  for (const button of filters) {
    button.addEventListener('click', () => {
      if (button.dataset.chapterFilter === 'main') onTrainingAction?.('lesson-journal');
      if (!current || filter === button.dataset.chapterFilter) return;
      filter = button.dataset.chapterFilter;
      for (const tab of filters) tab.setAttribute('aria-pressed', String(tab === button));
      render();
      entries.scrollTop = 0;
    });
  }

  return player => {
    current = chapterOneView(player, {journal:true});
    const {step, title, targetMap} = current;
    currentRoute = maps.has(targetMap) && step !== 'complete' ? {id:step, map:targetMap, title} : undefined;
    setText(guide, current.tutorial?.step === current.step
      ? 'Hoàn thành từng bài nhập môn tại Tông Môn để mở cách vận công.'
      : 'Chọn nhiệm vụ phụ hoặc mở Tu Vi để tiếp tục tu luyện.');
    tutorial.hidden = !current.tutorial || current.tutorial.step === step;
    if (!tutorial.hidden) setText(tutorial, `Hướng dẫn tu luyện · ${current.tutorial.title}`);
    if (!pending) showStatus('');
    render();
    entries.scrollTop = 0;
  };
}
