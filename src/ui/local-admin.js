import {dungeons} from '../maps/dungeons.js';
import {equipmentItems,equipmentMaterials} from '../characters/equipment.js';
import {artifacts} from '../characters/artifact-catalog.js';
import {cultivationTiers,mortalTier} from '../characters/cultivation-tiers.js';

export function bindLocalAdmin(settings,openDialog,accounts,getHero,previewBoss) {
  const entry=document.createElement('button');
  entry.type='button';
  entry.className='trial-entry';
  entry.textContent='Admin';
  settings.querySelector('.hud-dialog-heading h2').after(entry);
  const dialog=document.createElement('dialog');
  dialog.className='hud-dialog trial-dialog';
  dialog.setAttribute('aria-labelledby','trial-title');
  dialog.innerHTML=`
    <header class="hud-dialog-heading">
      <h2 id="trial-title">Admin · Phòng thử</h2>
      <button type="button" class="hud-dialog-close" aria-label="Đóng">×</button>
    </header>
    <p data-profile></p>
    <div class="trial-grid">
      <section><h3>Thử boss bí cảnh</h3>
        <div><select name="dungeon" aria-label="Chọn bí cảnh"></select>
          <button data-action="boss">Vào thẳng khu boss</button></div>
        <small>Phòng riêng đã mở kết giới. Không trừ lượt, không nhận thưởng.</small>
      </section>
    </div>
    <div class="trial-grid">
      <section><h3>Tu vi</h3><select aria-label="Chọn cảnh giới" name="tier"></select>
        <button data-action="tier">Đặt tầng · 100% tu vi</button>
        <button data-action="roots">Thức tỉnh ngũ hành</button>
        <button data-action="skills">Mở toàn bộ kiếm kỹ và nội tại</button>
      </section>
      <section><h3>Trang bị và pháp bảo</h3>
        <select name="gear" aria-label="Trang bị"></select>
        <button data-action="gear">Cấp trang bị +10</button>
        <div><select name="artifacts" aria-label="Pháp bảo"></select>
          <select name="level" aria-label="Tầng pháp bảo"></select></div>
        <button data-action="artifacts">Đặt tầng pháp bảo</button>
      </section>
      <section><h3>Kho vật phẩm</h3>
        <select name="materials" aria-label="Vật phẩm"></select>
        <label>Số lượng <input type="number" min="1" max="1000000" value="100" name="amount"></label>
        <button data-action="materials">Cấp vật phẩm</button>
        <div><button data-action="stones">Linh Thạch</button><button data-action="alchemy">Đan dược</button></div>
      </section>
      <section><h3>Thử nhanh</h3>
        <button data-action="mounts">Tạo 4 linh thú bậc V</button>
        <button data-action="tower">Mở 10 tầng Tháp và ngoại trang</button>
        <button data-action="all">Nâng tối đa và cấp tất cả</button>
        <button data-action="reset">Đặt lại theo bản gốc</button>
      </section>
    </div>
    <p role="status"></p>
    <small>Chỉ thử trên bản sao local. Game sẽ tải lại khi áp dụng. Bản sao hết hiệu lực khi tắt máy chủ.</small>`;
  document.querySelector('.game-shell').append(dialog);
  const find=s=>dialog.querySelector(s);
  const field=k=>find('[name="'+k+'"]');
  const options=(key,rows)=>rows.forEach(([label,id])=>field(key).add(new Option(label,id)));
  options('dungeon',Array.from(dungeons,([id,d])=>[d.name,id]));
  field('dungeon').value='van-moc';
  options('tier',[mortalTier,...cultivationTiers].map(t=>[t.label,t.id]));
  options('artifacts',[['Cả 6 pháp bảo',''],...artifacts.map(a=>[a.name,a.id])]);
  options('level',[5,4,3,2,1].map(n=>['Tầng '+n,n]));
  options('materials',[['Tất cả vật phẩm',''],...equipmentMaterials.map(m=>[m.label,m.id])]);
  options('gear',[['Tất cả trang bị',''],...equipmentItems.map(i=>[i.name+' · '+i.qualityLabel,i.id])]);
  const status=find('[role=status]');
  let confirm='',busy=false;
  entry.onclick=()=>{
    const hero=getHero();
    if (!hero) return;
    settings.close();
    const {name,tier}=hero.player;
    find('[data-profile]').textContent=name+'  ·  '+tier.label+'  ·  Bản thử';
    field('tier').value=tier.id;
    status.textContent='Chọn một nhóm để cấp riêng hoặc nâng toàn bộ.';
    confirm='';
    openDialog(dialog);
  };
  find('.hud-dialog-close').onclick=()=>dialog.close();
  dialog.addEventListener('click',async e=>{
    const action=e.target.dataset.action;
    if (!action || busy) return;
    if(action==='boss'){
      dialog.close();
      await previewBoss(field('dungeon').value);
      return;
    }
    if (['all','mounts','reset'].includes(action) && confirm!==action) {
      confirm=action;
      status.textContent=action==='reset'?'Bấm lần nữa để bỏ thay đổi của bản thử.':'Bấm lần nữa để xác nhận thay chuồng linh thú trên bản thử.';
      return;
    }
    confirm='';
    const command={action};
    if (field(action)) command.item=field(action).value;
    if (action==='tier') command.tier=field('tier').value;
    if (action==='artifacts') command.level=Number(field('level').value);
    if (['materials','stones','alchemy'].includes(action)) {
      if (!field('amount').reportValidity() || !field('amount').value) return;
      command.amount=Number(field('amount').value);
    }
    busy=true;
    status.textContent='Đang áp dụng…';
    try {await accounts.administer(command);}
    catch(error) {status.textContent=error.message;busy=false;}
  });
}
