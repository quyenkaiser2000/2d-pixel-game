import {gradeMaterial} from './material-grade.js';
// Bảng Hằng ngày: Điểm danh tháng, timeline mốc Cống hiến và 7 việc Nhật Vụ.
// Mọi số liệu do máy chủ trả về; bảng chỉ vẽ và gửi thao tác.
import {materialIconUrl as iconFor} from './loot-icons.js';
import {bandNames, dailyMapName, dailyMaxPoints} from '../quests/daily-quests.js';

const pad = value => String(value).padStart(2, '0');
const clock = ms => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor(total % 3600 / 60))}:${pad(total % 60)}`;
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const taskIcons = {
  'tinh-tu':'thanh-lien-tu', 'thu-hai':'truc-bi', lo:'linh-hoa-dang',
  'tuan-tra':'kiem-truc-tap', 'vung-xa':'kiem-bach-nha',
  'tong-mon':'hoi-tong-phu', 'thu-thach':'an-kiem-dau'
};

function giftChip({id, name, count}) {
  const chip = element('span', 'daily-gift');
  chip.title = `${name} ×${count}`;
  const image = new Image(22, 22);
  image.alt = name;
  image.src = iconFor(id);
  chip.append(gradeMaterial(image,id,'icon'), element('b', '', '×' + count));
  return chip;
}

const amountText = (quest, value) => quest.unit === 'seconds'
  ? `${Math.floor(value / 60)}/${Math.round(quest.goal / 60)} phút`
  : `${value}/${quest.goal}`;

export function bindDailyPanel(dialog, {openDialog, load, act, go, online}) {
  const find = selector => dialog.querySelector(selector);
  const status = find('[data-daily-status]');
  const band = find('[data-daily-band]');
  const countdown = find('[data-daily-reset]');
  const calendar = find('[data-daily-calendar]');
  const checkinButton = find('[data-daily-checkin]');
  const checkinNote = find('[data-daily-checkin-note]');
  const points = find('[data-daily-points]');
  const track = find('[data-daily-track]');
  const fill = find('[data-daily-fill]');
  const quests = find('[data-daily-quests]');
  let selected, month, view, busy = false, timer;

  find('.hud-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => clearInterval(timer));

  function say(text, tone) {
    status.textContent = text ?? '';
    if (tone) status.dataset.tone = tone;
    else delete status.dataset.tone;
  }

  async function run(command) {
    if (busy) return;
    busy = true;
    dialog.toggleAttribute('data-busy', true);
    try {
      const result = await act(command);
      if (result?.view) view = result.view;
      if (command.action === 'checkin') selected = undefined;
      say(result?.message ?? '', 'ok');
      render();
    } catch (error) {
      say(error.message || 'Chưa thực hiện được. Hãy thử lại.', 'error');
    } finally {
      busy = false;
      dialog.toggleAttribute('data-busy', false);
    }
  }

  function renderCalendar() {
    const {checkin} = view;
    checkinButton.disabled = checkin.done || checkin.count >= checkin.days;
    checkinButton.textContent = checkin.done ? 'Đã điểm danh hôm nay' : 'Điểm danh';
    if (month !== checkin.month) selected = undefined;
    month = checkin.month;
    find('[data-month]').textContent = 'Tháng ' + Number(month.slice(5)) + ' · ' + checkin.count + '/' + checkin.days + ' lần';
    checkinNote.textContent = 'Tích lũy theo số lần, không cần liên tục. Quà lớn ở lần ' + checkin.milestones.join(' · ') + '.';
    const current = checkin.count + (checkin.done ? 0 : 1);
    function preview(count) {
      const label = count === current ? 'Hôm nay' : count <= checkin.count ? 'Đã nhận' : 'Phần thưởng';
      find('.daily-preview').textContent = label + ' · Lần ' + count + ' — ' +
        checkin.rewards[count - 1].map(gift => gift.name + ' ×' + gift.count).join(' · ');
      for (const [index, button] of calendar.querySelectorAll('button').entries()) {
        button.setAttribute('aria-pressed', String(index + 1 === count));
      }
    }
    calendar.replaceChildren(...checkin.rewards.map((gifts, index) => {
      const count = index + 1;
      const cell = element('li', 'daily-day');
      if (count <= checkin.count) cell.dataset.state = 'done';
      else if (count === checkin.count + 1 && !checkin.done) cell.dataset.state = 'next';
      if (checkin.milestones.includes(count)) cell.dataset.big = '';
      const button = element('button', 'daily-cell');
      button.type = 'button';
      button.append(element('span', 'daily-day-number', String(count)), giftChip(gifts[0]));
      if (gifts.length > 1) {
        const bonus = element('span', 'daily-bonus');
        for (const gift of gifts.slice(1)) {
          const extra = new Image(24, 24);
          extra.src = iconFor(gift.id);
          extra.alt = gift.name;
          bonus.append(gradeMaterial(extra,gift.id,'icon'));
        }
        button.append(bonus);
      }
      button.addEventListener('click', () => {
        selected = count;
        preview(count);
      });
      cell.append(button);
      cell.title = `Lần ${count}: ` + gifts.map(({name, count}) => `${name} ×${count}`).join(', ');
      button.setAttribute('aria-label', cell.title);
      return cell;
    }));
    preview(selected ?? Math.min(current, checkin.days));
  }

  function renderTimeline() {
    points.textContent = `${view.points}/${dailyMaxPoints}`;
    const first = view.milestones[0].points;
    const progress = Math.max(0, (view.points - first) / (dailyMaxPoints - first));
    fill.style.setProperty('--daily-progress', (progress * 100) + '%');
    find('[data-reward-detail]').textContent = '';
    track.replaceChildren(...view.milestones.map(mark => {
      const node = element('li', 'daily-mark');
      node.append(element('strong', '', mark.points + ' điểm'));
      node.dataset.state = mark.claimed ? 'claimed' : mark.ready ? 'ready' : 'locked';
      const gifts = element('div', 'daily-mark-gifts');
      const inspect = element('button', 'daily-inspect');
      inspect.type = 'button';
      inspect.append(...mark.gifts.map(giftChip));
      const details = mark.points + ' điểm — ' + mark.gifts.map(gift => gift.name + ' ×' + gift.count).join(' · ');
      inspect.setAttribute('aria-label', details);
      inspect.title = details;
      inspect.addEventListener('click', () => {
        const note = find('[data-reward-detail]');
        note.textContent = note.textContent === details ? '' : details;
      });
      gifts.append(inspect);
      const button = element('button', 'daily-mark-button', mark.claimed ? 'Đã nhận' : mark.ready ? 'Nhận' : 'Chưa đủ');
      button.type = 'button';
      button.disabled = !mark.ready || mark.claimed;
      button.setAttribute('aria-label', button.textContent + ' · ' + mark.points + ' điểm');
      button.addEventListener('click', () => run({action:'claim', id:String(mark.points)}));
      node.append(gifts, button);
      return node;
    }));
  }

  function renderQuests() {
    find('[data-summary]').textContent = view.quests.filter(q => q.done).length + '/' + view.quests.length +
      ' xong · Còn ' + view.rerolls.left + ' lượt đổi';
    quests.replaceChildren(...view.quests.map(quest => {
      const card = element('li', 'daily-quest');
      card.dataset.slot = quest.slot;
      if (quest.done) card.dataset.done = '';
      const head = element('header', 'daily-quest-head');
      head.append(element('h4', '', quest.name), element('span', 'daily-quest-points', `+${quest.points}`));
      const text = element('p', 'daily-quest-text', quest.text);
      const bar = element('div', 'daily-quest-bar');
      bar.style.setProperty('--quest-progress', `${Math.round(100 * quest.progress / quest.goal)}%`);
      bar.append(element('span', '', quest.done ? 'Hoàn thành' : amountText(quest, quest.progress)));
      const actions = element('div', 'daily-quest-actions');
      if (quest.turnIn && !quest.done) {
        const turnIn = element('button', 'daily-primary', 'Nộp');
        turnIn.type = 'button';
        turnIn.addEventListener('click', () => run({action:'turn-in', id:quest.slot}));
        actions.append(turnIn);
      }
      if (!quest.done && quest.map && !quest.turnIn) {
        const travel = element('button', '', 'Đi tới');
        travel.type = 'button';
        travel.title = dailyMapName(quest.map);
        travel.addEventListener('click', async () => {
          const message = await go(quest);
          if (message) say(message);
        });
        actions.append(travel);
      }
      if (!quest.done && quest.progress === 0 && view.rerolls.left > 0) {
        const reroll = element('button', 'daily-reroll', view.rerolls.cost ? `Đổi · ${view.rerolls.cost} LT` : 'Đổi · miễn phí');
        reroll.type = 'button';
        reroll.addEventListener('click', () => run({action:'reroll', id:quest.slot}));
        actions.append(reroll);
      }
      const emblem = element('div', 'daily-emblem');
      const icon = new Image(36, 36);
      icon.alt = '';
      icon.src = iconFor(taskIcons[quest.slot]);
      emblem.append(icon);
      const task = element('div', 'daily-task');
      task.append(head, text);
      card.append(emblem, task, bar, actions);
      return card;
    }));
  }

  // Refit only after content or viewport changes, never on the countdown tick.
  function fitBoard() {
    if (!dialog.open) return;
    dialog.style.zoom = '';
    const scale = Math.min(1, (document.documentElement.clientHeight - 12) / dialog.offsetHeight,
      (document.documentElement.clientWidth - 8) / dialog.offsetWidth);
    if (scale < 1) dialog.style.zoom = Math.floor(scale * 1000) / 1000;
  }
  const changes = new MutationObserver(records => {
    if (records.some(record => record.target !== countdown)) fitBoard();
  });
  dialog.addEventListener('close', () => {
    changes.disconnect();
    window.removeEventListener('resize', fitBoard);
  });

  function tick() {
    if (!view) return;
    const left = view.resetAt - Date.now();
    if (countdown) countdown.textContent = `Làm mới sau ${clock(left)}`;
    if (left <= 0 && !busy) void refresh();
  }

  function render() {
    if (!view) return;
    if (band) band.textContent = bandNames[view.band] ?? '';
    if (calendar) renderCalendar();
    if (track) renderTimeline();
    if (quests) renderQuests();
    tick();
  }

  async function refresh() {
    try {
      const result = await load();
      view = result.view;
      render();
      return view;
    } catch (error) {
      say(error.message || 'Chưa tải được Nhật Vụ.', 'error');
    }
  }

  checkinButton?.addEventListener('click', () => run({action:'checkin'}));

  return {
    async open() {
      if (!online()) return 'Nhật Vụ Tông Môn cần đăng nhập để máy chủ ghi tiến độ.';
      selected = undefined;
      say('Đang tải…');
      openDialog(dialog);
      changes.observe(dialog, {childList:true, subtree:true});
      window.addEventListener('resize', fitBoard);
      document.fonts.ready.then(fitBoard);
      clearInterval(timer);
      timer = setInterval(tick, 1000);
      if (await refresh()) say('');
    },
    refresh,
    accept(next) {
      view = next;
      if (dialog.open) render();
    },
    // Có quà chờ nhận (mốc đủ điểm hoặc chưa điểm danh hôm nay): nút hiện chấm đỏ.
    pending:() => Boolean(view && ((calendar && !view.checkin.done) || (track && view.milestones.some(mark => mark.ready))))
  };
}
