import {graphics, profiles, profileName, saveGraphics, limits, chooseProfile, dynamicFloor} from '../engine/graphics.js';

const titles = {
  performance:['Hiệu năng','Giữ độ nét 100%. Tinh giản kiếm kỹ, tắt tàn ảnh, ánh sáng môi trường, mây, sương, bóng, chuyển động cây và gợn nước.'],
  balanced:['Cân bằng','Giữ tia nắng, sương, biển mây và cây lay. Giảm một nửa đốm sáng, tắt bóng mây và linh khí thần thụ.'],
  high:['Cao','Bật đầy đủ cảnh vật. Kiếm kỹ tự giảm chi tiết khi giao tranh bị giật.'],
  ultra:['Tối đa','Bật đầy đủ cảnh vật và giữ chi tiết kiếm kỹ khi giao tranh đông người.'],
  custom:['Tùy chỉnh','Đang dùng thiết lập riêng. Chọn cấu hình phía trên để khôi phục độ nét 100% và thay đổi hiệu ứng.']
};
const groups = [
  ['Hiển thị', 'Độ nét và tốc độ khung hình', [
    ['fps','Giới hạn FPS','',
      limits.map(n => [n,n === 0 ? 'Tự động' : n === -1 ? 'Theo màn hình' : n+' FPS'])],
    ['resolution','Độ phân giải','',
      [['auto','Theo game'],['dynamic','Linh hoạt'],['fixed','Cố định']]],
    ['scale','Tỷ lệ dựng hình','',60],
    ['meter','Hiện FPS trong game','Hiện số khung hình mỗi giây và kích thước khung hình thực tế.']
  ]],
  ['Chiến đấu', 'Hiệu ứng nhân vật', [
    ['skills','Hiệu ứng kiếm kỹ','',
      [['auto','Tự động'],['low','Tinh giản'],['full','Đầy đủ']]],
    ['shake','Rung màn hình','Rung nhẹ khi đòn đánh chạm mục tiêu.'],
    ['damageText','Số chiến đấu','Hiện sát thương, hồi máu và chuỗi trúng đòn.'],
    ['trails','Tàn ảnh nhân vật','Vệt bóng phía sau khi lướt và ra đòn.']
  ]],
  ['Không khí', 'Tông Môn và Linh Trì', [
    ['light','Ánh sáng mặt đất','Quầng sáng dưới đèn và vệt nắng trên nền. Tắt để giảm tải ở sân lớn.'],
    ['cloudShadow','Bóng mây','Mảng tối trôi trên mặt đất và tán cây. Tắt để cảnh sáng đều hơn.'],
    ['rays','Tia nắng','Dải sáng xuyên qua không khí. Tắt nếu khu vực nhiều ánh sáng bị chói.'],
    ['mist','Sương mỏng','Sương phủ phía trước cảnh vật. Tắt để thấy rõ chi tiết ở xa.'],
    ['particles','Mật độ đốm sáng','Linh quang lơ lửng trong không khí. Không ảnh hưởng hiệu ứng kỹ năng.',0]
  ]],
  ['Cảnh vật', 'Riêng Tông Môn', [
    ['sea','Biển mây','Mây chuyển động và đàn hạc dưới đảo nổi. Tắt để giảm tải khi nhìn toàn đảo.'],
    ['shadows','Bóng cảnh vật','Bóng đổ dưới cây, đá, cổng và đài chuông.'],
    ['foliage','Cây lay trong gió','Thân cây nghiêng và tán linh thụ đung đưa. Tắt để cây đứng yên.'],
    ['treeAura','Linh khí thần thụ','Luồng khí, ánh sáng và lá rơi. Tắt nếu FPS giảm khi đến gần cây lớn.'],
    ['water','Gợn nước','Sóng nhỏ và phản chiếu trên hồ. Thác nước vẫn chảy.']
  ]]
];

export function bindGraphics(dialog, resize) {
  const find = s => dialog.querySelector(s);
  const tabs = dialog.querySelectorAll('.settings-pages button');
  const fields = find('.graphics-fields');
  const presets = find('.graphics-presets');
  const message = find('.graphics-status');
  const compare = find('.graphics-compare');
  const meters = dialog.querySelectorAll('[data-frame-rate]');
  if (['localhost','127.0.0.1'].includes(location.hostname) &&
      new URLSearchParams(location.search).get('fps') === '1') graphics.meter = true;
  let saved = {...graphics}, draft = {...saved}, comparing = false;

  function page(id) {
    for (const tab of tabs) {
      const panel = tab.getAttribute('aria-controls');
      tab.setAttribute('aria-pressed',String(panel === id));
      find('#'+panel).hidden = panel !== id;
    }
  }
  for (const tab of tabs) tab.onclick = () => page(tab.getAttribute('aria-controls'));

  // Only static Vietnamese labels and enumerated values go into the template.
  function control([key,label,help,options]) {
    let input;
    if (Array.isArray(options)) {
      input = '<select name="'+key+'">'+options.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select>';
    } else if (typeof options === 'number') {
      input = '<span class="graphics-slider"><input type="range" name="'+key+'" min="'+options+
        '" max="100" step="'+(options ? 5 : 25)+'"><span data-value="'+key+'"></span></span>';
    } else {
      input = '<input type="checkbox" role="switch" name="'+key+'">';
    }
    return '<label class="graphics-row"><span><b id="gfx-'+key+'">'+label+'</b><small id="hint-'+key+'">'+help+
      '</small></span>'+input+'</label>';
  }
  fields.innerHTML = groups.map(([,title,rows],i)=>'<fieldset id="gfx-group-'+i+'"><legend>'+title+'</legend>'+
    rows.map(control).join('')+'</fieldset>').join('');
  const categories = document.createElement('div');
  categories.className = 'graphics-categories';
  categories.setAttribute('role','group');
  categories.setAttribute('aria-label','Chi tiết đồ họa');
  fields.before(categories);
  function showGroup(index) {
    for (const [i,section] of Array.from(fields.children).entries()) {
      section.hidden = i !== index;
      categories.children[i].setAttribute('aria-pressed',String(i === index));
    }
  }
  groups.forEach(([label],i)=>{
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-controls',fields.children[i].id);
    button.onclick = () => showGroup(i);
    categories.append(button);
  });
  const inputs = fields.querySelectorAll('input,select');
  for (const input of inputs) {
    input.setAttribute('aria-labelledby','gfx-'+input.name);
    input.setAttribute('aria-describedby','hint-'+input.name);
  }
  for (const id of Object.keys(profiles)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = titles[id][0];
    button.dataset.profile = id;
    button.onclick = () => { draft = chooseProfile(id,draft); refresh(); };
    presets.append(button);
  }

  function preview(next) {
    const resized = next.scale !== graphics.scale || next.resolution !== graphics.resolution;
    Object.assign(graphics,next);
    if (resized) resize();
  }
  function refresh() {
    const id = profileName(draft);
    const dirty = Object.keys(draft).some(k=>draft[k] !== saved[k]);
    for (const button of presets.children) {
      button.setAttribute('aria-pressed',String(id === button.dataset.profile));
    }
    find('.graphics-summary').textContent = (id === 'custom' ? 'Tùy chỉnh · ' : '') + titles[id][1];
    find('#hint-fps').classList.toggle('graphics-warning',draft.fps > 0 && draft.fps < 60);
    find('#hint-fps').textContent = draft.fps === -1
      ? 'Game vẽ theo nhịp màn hình, không đặt trần FPS riêng. Đổi cấu hình vẫn giữ lựa chọn này.'
      : draft.fps === 0
        ? 'Tự giảm nhịp vẽ khi máy quá tải trên màn hình tần số cao.'
        : 'Đang giới hạn ở '+draft.fps+' FPS. Đổi cấu hình vẫn giữ mức này. Chọn “Theo màn hình” để bỏ giới hạn.';
    find('#hint-resolution').textContent = {
      fixed:'Giữ nguyên tỷ lệ bên dưới kể cả khi FPS giảm. Nên dùng nếu muốn hình ảnh luôn sắc nét.',
      auto:'Game có thể giảm độ phân giải trên màn hình mật độ điểm ảnh cao khi máy chậm.',
      dynamic:dynamicFloor(draft.scale) === draft.scale
        ? 'Đã chạm mức tối thiểu. Game sẽ không tự giảm thêm.'
        : 'Tự điều chỉnh từ '+dynamicFloor(draft.scale)+'% đến '+draft.scale+'% theo tải máy. Hình có thể mềm đi.'
    }[draft.resolution];
    find('#hint-scale').textContent = draft.scale === 100
      ? '100% cho độ nét gốc của bản đồ. Giảm hiệu ứng trước khi hạ tỷ lệ này.'
      : 'Chỉ vẽ khoảng '+Math.round(draft.scale**2/100)+'% số điểm ảnh gốc. Nhân vật và cảnh có thể bị mờ.';
    find('#hint-scale').classList.toggle('graphics-warning',draft.scale < 100);
    find('#hint-skills').textContent = {
      auto:'Giảm chi tiết kiếm kỹ khi khung hình chậm và phục hồi khi ổn định.',
      low:'Giảm hạt sáng và các lớp hiệu ứng kiếm kỹ. Giữ nguyên sát thương và thời gian hồi.',
      full:'Giữ chi tiết kiếm kỹ khi FPS giảm. Chế độ giảm chuyển động của hệ thống vẫn được ưu tiên.'
    }[draft.skills];
    for (const input of inputs) {
      const value = draft[input.name];
      if (input.type === 'checkbox') input.checked = value;
      else input.value = value;
      if (input.type === 'range') {
        find('[data-value="'+input.name+'"]').textContent = value+'%';
        input.setAttribute('aria-valuetext',value+'%');
      }
    }
    find('[data-save]').disabled = find('[data-undo]').disabled = !dirty;
    find('[data-switch]').hidden = !dirty;
    message.textContent = dirty ? 'Đang thử · Đóng khi chưa áp dụng sẽ bỏ thay đổi.' : 'Cài đặt được lưu riêng trên thiết bị này.';
    preview(draft);
  }
  fields.addEventListener('input',({target})=>{
    if (!Object.hasOwn(draft,target.name)) return;
    draft[target.name] = target.type === 'checkbox' ? target.checked :
      typeof draft[target.name] === 'number' ? Number(target.value) : target.value;
    refresh();
  });
  find('[data-defaults]').onclick = () => { draft = {...profiles.high}; refresh(); };
  find('[data-undo]').onclick = () => { draft = {...saved}; refresh(); };
  find('[data-save]').onclick = () => {
    saved = {...draft};
    refresh();
    message.textContent = saveGraphics() ? 'Đã lưu thiết lập đồ họa.' : 'Trình duyệt chặn lưu. Chỉ áp dụng trong phiên này.';
  };
  function comparison(show) {
    comparing = false;
    dialog.classList.toggle('view-scene',show);
    compare.hidden = !show;
    find('[data-switch]').textContent = 'So với bản đã lưu';
    if (show) find('[data-return]').focus();
    else { preview(draft); find('[data-preview]').focus(); }
  }
  find('[data-preview]').onclick = () => comparison(true);
  find('[data-switch]').onclick = event => {
    comparing = !comparing;
    preview(comparing ? saved : draft);
    event.currentTarget.textContent = comparing ? 'Xem bản đang thử' : 'So với bản đã lưu';
  };
  find('[data-return]').onclick = () => comparison(false);
  dialog.addEventListener('cancel',event=>{
    if (compare.hidden) return;
    event.preventDefault();
    comparison(false);
  });
  dialog.addEventListener('close',()=>{
    if (dialog.open) return;
    dialog.classList.remove('view-scene');
    compare.hidden = true;
    preview(saved);
  });
  return {
    open() {
      draft = {...saved};
      page('graphics-panel');
      showGroup(0);
      find('.graphics-scroll').scrollTop = 0;
      refresh();
    },
    updateMeter(value) {
      if (dialog.open) for (const meter of meters) meter.textContent = value;
    }
  };
}
