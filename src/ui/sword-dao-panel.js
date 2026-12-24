import { canChooseDao, daoLevel, daoSchools, daoTrial } from '../skills/sword-dao.js';
import { daoBuilds } from '../skills/dao-builds.js';
import { daoSkills } from '../skills/dao-catalog.js';
import { swordForms } from '../skills/sword-forms.js';

const techniques = {
  khi: {
    role:['Tầm xa','Diện rộng'],
    first:'Mỗi chiêu trúng đích tích 1 tầng Ngưng Tụ. Đủ 5 tầng, chiêu tiếp theo trúng địch gọi mưa kiếm.',
    advanced:'Một chiêu trúng từ 3 mục tiêu tích thêm 1 tầng.'
  },
  anh: {
    role:['Cơ động','Bạo kích'],
    first:'Lướt trúng địch đặt tối đa 3 Ảnh Ấn trong 5 giây. Dùng nhát cuối Lưu Tinh Kiếm, Nhất Kiếm Cách Thế hoặc Kinh Hồng Nhất Thuấn để tiêu ấn, tăng 10% sát thương mỗi ấn.',
    advanced:'Đủ 3 ấn, đòn tiêu ấn chắc chắn bạo kích.'
  },
  cuong: {
    role:['Phòng ngự','Phản đòn'],
    first:'Đỡ đòn tích 2 tầng Cương Khí, chịu đòn tích 1 tầng mỗi giây, tối đa 5. Thiên Kiếm Trảm hoặc Kim Cương Trấn Kiếm tiêu hết tầng, tăng 10% sát thương mỗi tầng.',
    advanced:'Đỡ chuẩn trong 0,4 giây đầu tích thêm 1 tầng.'
  }
};

function suggestedForm(build, id) {
  const choice = build.forms[id];
  return choice && swordForms(id).find(form => form.id === choice)?.name;
}

export function daoCastRequirement(player, skill) {
  if (skill?.daoLevel !== 3 || (player.skillBook.sword.dao === skill.dao && daoLevel(player) >= 3)) return '';
  return 'Cần ' + daoSchools.find(school => school.id === skill.dao).name + ' bậc 3';
}

export function renderDaoTip(tip, player, skill) {
  const {id} = skill;
  const current = player.skillBook.sword.dao;
  const matches = daoSchools.filter(school => {
    const build = daoBuilds[school.id];
    return build.skills.includes(id) || build.passives.includes(id);
  });
  tip.hidden = matches.length === 0;
  if (tip.hidden) return;
  const trialSchool = matches.find(school => school.trialSkills.includes(id));
  const school = matches.find(school => school.id === current) ?? trialSchool ?? matches[0];
  const trial = trialSchool && daoTrial(player, trialSchool.id);
  tip.dataset.dao = school.id;
  const tags = matches.map(({id:dao, name}) => {
    const form = suggestedForm(daoBuilds[dao], id);
    return form ? name + ' (' + form + ')' : name;
  });
  const hints = ['Hợp ' + tags.join(', ')];
  const requirement = daoCastRequirement(player, skill);
  if (requirement) hints.push(requirement + ' để thi triển');
  if (trial) hints.push('Thử luyện ' + trialSchool.name + ' ' + trial.progress + '/' + trial.goal);
  tip.textContent = hints.join(' · ');
}

function recommendation({skill, learned, slot}, build) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.daoSkill = skill.id;
  button.dataset.equipped = String(Boolean(slot));
  const icon = document.createElement('span');
  icon.className = 'skills-art';
  icon.dataset.skillIcon = skill.icon ?? skill.id;
  const name = document.createElement('strong');
  name.textContent = skill.name;
  const state = document.createElement('small');
  const availability = slot ? 'Ô ' + slot : learned ? 'Đã học' : 'Chưa học';
  const form = suggestedForm(build, skill.id);
  state.textContent = form ? availability + ' · ' + form : availability;
  button.title = 'Xem ' + skill.name + ' trong Kiếm phổ' + (form ? ' · Gợi ý biến thức ' + form : '');
  button.append(icon, name, state);
  return button;
}

// Previewing another school is local. Only a deliberate confirmation changes the current loadout.
export function bindSwordDao(container, {selectSwordDao, canEditSword, practicePath, entries, onChange, onStudy, onTree}) {
  container.innerHTML = `
    <button type="button" data-dao-open aria-haspopup="dialog">
      <span>Kiếm Đạo</span><strong></strong><b aria-hidden="true">›</b>
    </button>
    <button type="button" data-dao-guide aria-haspopup="dialog">Gợi ý bộ chiêu</button>`;
  const open = container.querySelector('[data-dao-open]');
  const guide = container.querySelector('[data-dao-guide]');
  const parent = container.closest('dialog');
  const dialog = document.createElement('dialog');
  dialog.className = 'dao-picker';
  dialog.setAttribute('aria-labelledby','dao-title');
  dialog.innerHTML = `
    <header>
      <h3 id="dao-title">Kiếm Đạo</h3>
      <span data-dao-preset></span>
      <button type="button" data-dao-close aria-label="Đóng Kiếm Đạo">×</button>
    </header>
    <div class="dao-scroll">
      <div class="dao-schools" role="group" aria-label="Xem từng Kiếm Đạo">
        ${daoSchools.map(({id, name}) => `
          <button type="button" data-dao-choice="${id}" data-dao="${id}">
            <span class="dao-portrait" data-dao="${id}" aria-hidden="true"></span>
            <strong>${name}</strong>
            <small>${techniques[id].role.map(text => `<span>${text}</span>`).join('')}</small>
            <span class="dao-active" hidden>Đang dùng</span>
          </button>`).join('')}
      </div>
      <div class="skills-tabs" role="group" aria-label="Chi tiết Kiếm Đạo">
        <button type="button" data-dao-view="path">Tu luyện</button>
        <button type="button" data-dao-view="guide">Gợi ý bộ chiêu</button>
      </div>
      <section class="dao-path" aria-label="Các mốc tu luyện">
        <p data-dao-description></p>
        <ol>
          <li><strong>Luyện Khí tầng 4</strong><span></span></li>
          <li><strong>Luyện Khí tầng 7</strong><span></span></li>
          <li><strong>Luyện Khí Viên Mãn</strong><div>
            <button type="button" class="dao-trial"></button>
            <progress aria-label="Thông thạo chiêu thử luyện"></progress>
          </div></li>
          <li><strong>Trúc Cơ</strong><button type="button" class="dao-ultimate"></button></li>
        </ol>
      </section>
      <section class="dao-guide" hidden>
        <p>Chọn chiêu để xem bí kíp và biến thức gợi ý.</p>
        <h4>Võ kỹ · 8 ô, ô đầu cố định</h4><div data-dao-list="active"></div>
        <h4>Tâm pháp · Chọn tối đa <span data-dao-passives>3</span></h4><div data-dao-list="passive"></div>
      </section>
    </div>
    <footer>
      <p role="status"></p>
      <button type="button" data-dao-tree>Cây kỹ năng</button>
      <button type="button" data-dao-clear>Bỏ chọn</button>
      <button type="button" data-dao-confirm class="skills-primary"></button>
    </footer>`;
  container.closest('.skills-layout').append(dialog);
  const find = selector => dialog.querySelector(selector);
  const cards = [...dialog.querySelectorAll('[data-dao-choice]')];
  const tabs = [...dialog.querySelectorAll('[data-dao-view]')];
  const milestones = [...dialog.querySelectorAll('.dao-path li')];
  const trial = find('.dao-trial');
  const ultimate = find('.dao-ultimate');
  const progress = find('progress');
  const confirm = find('[data-dao-confirm]');
  const clear = find('[data-dao-clear]');
  const notice = find('[role="status"]');
  const scroll = find('.dao-scroll');
  let player, preview, view;

  function renderPicker() {
    const {dao, preset} = player.skillBook.sword;
    const {id, name, description} = preview;
    const details = techniques[id];
    const level = daoLevel(player, id);
    const test = daoTrial(player, id);
    dialog.dataset.dao = id;
    find('[data-dao-preset]').textContent = 'Bộ ' + (preset + 1);
    for (const card of cards) {
      card.setAttribute('aria-pressed', String(card.dataset.dao === id));
      card.querySelector('.dao-active').hidden = card.dataset.dao !== dao;
    }
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.daoView === view));
    find('.dao-path').hidden = view !== 'path';
    find('.dao-guide').hidden = view !== 'guide';
    if (view === 'path') {
      find('[data-dao-description]').textContent = description;
      const achieved = [level >= 1, level >= 2, test.completed, level >= 3];
      milestones.forEach((item, i) => { item.dataset.met = String(achieved[i]); });
      milestones[0].querySelector('span').textContent = details.first;
      milestones[1].querySelector('span').textContent = details.advanced;
      trial.dataset.daoStudy = test.skillId;
      trial.textContent = `Thử luyện · ${test.skillName} ${test.progress}/${test.goal} điểm ›`;
      progress.max = test.goal;
      progress.value = test.progress;
      const skill = daoSkills.find(item => item.dao === id && item.daoLevel === 3);
      ultimate.dataset.daoStudy = skill.id;
      ultimate.textContent = (level === 3 ? 'Xem bí kíp ' : 'Qua thử luyện để mở ') + skill.name + ' ›';
    } else {
      const build = daoBuilds[id];
      find('[data-dao-passives]').textContent = player.skillBook.sword.passiveCount;
      for (const list of dialog.querySelectorAll('[data-dao-list]')) {
        const kind = list.dataset.daoList;
        const options = new Map(entries(kind).map(entry => [entry.skill.id, entry]));
        const order = kind === 'active' ? build.skills : build.passives;
        list.replaceChildren(...order.filter(key => options.has(key)).map(key => recommendation(options.get(key), build)));
      }
    }
    const allowed = canEditSword();
    clear.hidden = !dao;
    clear.disabled = !allowed;
    confirm.textContent = dao === id ? 'Đang dùng' : 'Chọn ' + name;
    confirm.disabled = !allowed || dao === id || !canChooseDao(player);
    notice.textContent = !allowed ? (practicePath() === 'sword' ? 'Chỉ đổi Kiếm Đạo ngoài giao chiến.' : 'Quay về Kiếm Tu để đổi Kiếm Đạo.')
      : !canChooseDao(player) ? 'Đạt Luyện Khí tầng 4 để chọn Kiếm Đạo.' : '';
  }

  function show(next) {
    preview = daoSchools.find(school => school.id === player.skillBook.sword.dao) ?? daoSchools[0];
    view = next;
    renderPicker();
    dialog.showModal();
    find('[data-dao-choice][aria-pressed="true"]').focus({preventScroll:true});
    scroll.scrollTop = 0;
  }

  function choose(id) {
    if (!canEditSword() || (id && !canChooseDao(player)) || !selectSwordDao(id)) {
      notice.textContent = 'Chưa thể đổi Kiếm Đạo lúc này.';
      return;
    }
    dialog.close();
    onChange(id ? 'Đã chọn ' + preview.name + ' cho bộ chiêu này.' : 'Đã bỏ chọn Kiếm Đạo.');
  }

  parent.addEventListener('close', () => dialog.close());
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') event.stopPropagation();
  });
  find('[data-dao-close]').addEventListener('click', () => dialog.close());
  open.addEventListener('click', () => show('path'));
  guide.addEventListener('click', () => show('guide'));
  confirm.addEventListener('click', () => choose(preview.id));
  clear.addEventListener('click', () => choose(null));
  find('[data-dao-tree]').addEventListener('click', () => {
    dialog.close();
    onTree(preview.id);
  });
  for (const card of cards) card.addEventListener('click', () => {
    preview = daoSchools.find(school => school.id === card.dataset.dao);
    renderPicker();
  });
  for (const tab of tabs) tab.addEventListener('click', () => {
    view = tab.dataset.daoView;
    renderPicker();
  });
  scroll.addEventListener('click', event => {
    const skill = event.target.closest('[data-dao-skill], [data-dao-study]');
    if (!skill) return;
    dialog.close();
    onStudy(skill.dataset.daoSkill ?? skill.dataset.daoStudy, skill.closest('[data-dao-list]')?.dataset.daoList ?? 'active');
  });

  return {
    render(hero) {
      player = hero;
      const current = daoSchools.find(school => school.id === player.skillBook.sword.dao);
      container.dataset.dao = current?.id ?? '';
      const level = daoLevel(player);
      open.querySelector('strong').textContent = current ? current.name + (level ? ' · Bậc ' + level : '')
        : canChooseDao(player) ? 'Chọn hướng tu' : 'Mở ở Luyện Khí tầng 4';
      if (dialog.open) renderPicker();
    }
  };
}
