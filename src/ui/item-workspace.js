import {cultivationTiers} from '../characters/cultivation-tiers.js';
import {alchemyMaterials, pillCount, pillRecipes} from '../characters/alchemy.js';
import {learnedPlanKey, relicIds, studyPlans} from '../characters/collections.js';
import {bagCapacity,canUseEquipment, equipmentMaterials, getEnhancedItemStats, getEquipmentItem, getEnhancementLevel} from '../characters/equipment.js';
import {previewDecompose} from '../characters/equipment-crafting.js';
import {fieldSupplies, fieldSupplyById} from '../characters/field-supplies.js';
import {lootExchanges, lootSources} from '../characters/loot-catalog.js';
import {huntCamps} from '../maps/regional-hunts.js';
import {maps} from '../maps/index.js';
import {closeItemDetail, describeItem, itemName, lootEligibility, openItemDetail} from './item-detail.js';
import {formatEquipmentBonuses, showItemImage} from './equipment-panel.js';
import {huntLookById} from '../characters/hunt-cosmetics.js';
import {materialIconUrl} from './loot-icons.js';
import {createItemButton} from './enhancement-panel.js';

const tabs = {
  bag: [['all','Tất cả','▦'],['weapons','Vũ khí','⚔'],['armor','Pháp y','◈'],['accessories','Phụ kiện','◇'],
    ['materials','Nguyên liệu','✦'],['supplies','Tiêu hao','✚'],['plans','Bản vẽ','▤'],['relics','Di vật','✧']],
  rewards: [['all','Tất cả'],['hunt','Săn quái'],['ice','Bí cảnh'],['boss','Boss thế giới'],['pvp','Đấu kiếm']],
  exchange: [['all','Tất cả'],['tide','Bắc Minh'],['ice','Băng Mạch'],['region','Quái vùng'],['other','Đổi khác']]
};
const titles = {bag:'Túi đồ',rewards:'Thưởng chờ nhận',hunts:'Săn quái',exchange:'Đổi thưởng',relics:'Sưu tầm'};
const groups = {'ice-bat':'ice','ice-boss':'ice','kun-boss':'boss','pvp-victory':'pvp'};
const camps = new Map([...huntCamps].map(([id,units]) => [id,[...units]]));
camps.get('rung-tuyet').push({id:'tuyet-lang',points:[[885,172]]});

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function art(id, override) {
  const gear = getEquipmentItem(id.replace(/^gear:/,''));
  const pill = pillRecipes.find(recipe => recipe.id === id);
  const image = node('img');
  image.alt = '';
  if (gear && !override) showItemImage(image,gear);
  else image.src = override ?? (pill ? new URL(`../../assets/ui/alchemy/${id}.png`,import.meta.url).href : materialIconUrl(id));
  return image;
}

function itemList(title, lines) {
  const block = node('section',null,'item-workspace-facts');
  const list = node('ul');
  list.append(...lines.map(line => node('li',line)));
  block.append(node('h4',title),list);
  return block;
}

export function bindItemWorkspace(dialog, actions) {
  const title = dialog.querySelector('h2');
  const tabBar = dialog.querySelector('[data-item-tabs]');
  const bagCount = dialog.querySelector('[data-item-bag-count]');
  const layout = dialog.querySelector('.item-workspace-layout');
  const list = dialog.querySelector('[data-item-list]');
  const detail = dialog.querySelector('[data-item-pane]');
  const status = dialog.querySelector('[data-item-status]');
  const badge = document.querySelector('[data-item-reward-count]');
  const rewardButton = badge.closest('button');
  let page, tab, selected, pending = false, receipts, loading;
  let activeAccount;
  const amount = id => actions.player()?.equipment.materials[id] ?? 0;
  const huntTabs = [...camps.keys()].map(id => [id,maps.get(id).name]);

  dialog.querySelector('.hud-dialog-close').addEventListener('click',() => dialog.close());

  function button(label, onClick, disabled = false) {
    const control = node('button',label);
    control.type = 'button';
    control.disabled = disabled || pending;
    control.addEventListener('click',onClick);
    return control;
  }

  async function refresh() {
    const account = actions.account();
    if (activeAccount !== account) {
      activeAccount = account;
      loading = receipts = undefined;
      paintBadge();
    }
    if (!account || loading) return loading;
    const request = actions.load().then(data => {
      if (account !== activeAccount) return;
      receipts = data.receipts;
      paintBadge();
      if (page === 'rewards' && dialog.open) render();
    }).catch(error => {
      if (account === activeAccount && page === 'rewards' && dialog.open) status.textContent = error.message;
    }).finally(() => { if (loading === request) loading = undefined; });
    loading = request;
    return request;
  }

  function paintBadge() {
    badge.hidden = !receipts?.length;
    badge.textContent = receipts?.length ?? '';
    rewardButton.setAttribute('aria-label',receipts?.length ? `Thưởng chờ nhận · ${receipts.length} gói` : 'Thưởng chờ nhận');
  }

  async function submit(command, message, feedback = status) {
    if (pending) return;
    pending = true;
    feedback.textContent = '';
    render();
    try {
      const result = await actions.submit(command);
      if (!result) throw new Error('Đăng nhập và chờ lưu tiến độ rồi thử lại.');
      feedback.textContent = message;
      if (command.action === 'claim') {
        receipts = receipts?.filter(receipt => receipt.id !== command.id);
        paintBadge();
        void refresh();
      }
    } catch (error) {
      feedback.textContent = error.message;
    } finally {
      pending = false;
      render();
    }
    return feedback.textContent === message;
  }

  function entry(id, name, subtitle, fields = {}) {
    return {id,name,subtitle,...fields};
  }

  function bagRows() {
    const player = actions.player();
    const materials = player.equipment.materials;
    const gear = player.equipment.inventory.flatMap(id => {
      const item = getEquipmentItem(id);
      if (!item) return [];
      const level = getEnhancementLevel(player.equipment,id);
      const category = item.slot==='weapon'?'weapons':item.slot==='armor'?'armor':'accessories';
      return [entry(id,item.name,`${item.qualityLabel} +${level}`,{gear:item,category})];
    });
    const supplies = [
      ...fieldSupplies.map(({id,name})=>stockRow(id,name,amount(id),'supplies')),
      ...pillRecipes.map(({id,name})=>stockRow(id,name,pillCount(player,id),'supplies',{pill:true}))
    ];
    const plans = studyPlans.map(({id,name})=>stockRow(id,name,amount(id),'plans'));
    const relics = relicIds.map(id=>stockRow(id,itemName(id),amount(id),'relics'));
    const excluded = new Set([...relicIds,...studyPlans.map(({id})=>id),...fieldSupplies.map(({id})=>id)]);
    const ingredients = Object.entries(player.cultivation.initiation.alchemy.materials).map(([id,count]) =>
      stockRow(id==='herb'?id:`alchemy:${id}`,alchemyMaterials[id],count,'materials'));
    const materialRows = equipmentMaterials.filter(({id})=>!excluded.has(id) && !huntLookById.has(id))
      .map(({id,label})=>stockRow(id,label,materials[id],'materials'));
    return [...gear,...materialRows,...ingredients,...supplies,...plans,...relics].filter(row=>
      (row.gear || row.count>0) && (tab==='all' || tab===row.category));
  }

  function stockRow(id,name,count,category,extra) {
    return entry(id,name,`Đang có ${count??0}`,{count,category,...extra});
  }

  function drawBag(rows) {
    const {equipment} = actions.player();
    bagCount.textContent = `Trang bị ${equipment.inventory.length} / ${bagCapacity(equipment)}`;
    const cells = rows.map(row=>{
      const control = row.gear ? createItemButton(row.gear,equipment,false)
        : button('',()=>openBagItem(row));
      if (row.gear) {
        control.removeAttribute('aria-pressed');
        control.addEventListener('click',()=>openBagItem(row));
      } else {
        control.className = 'enhancement-stock-cell bag-stock-button';
        const label = `${row.name} · ${row.subtitle}`;
        control.title = label;
        control.setAttribute('aria-label',label);
        control.append(art(row.id),node('strong',row.count.toLocaleString('vi-VN'),'enhancement-tile-level'));
      }
      control.disabled = pending;
      return control;
    });
    const visibleSlots = Math.max(36,Math.ceil(rows.length/6)*6);
    const empty = Array.from({length:visibleSlots-rows.length},()=>{
      const cell = node('span',null,'enhancement-vacancy');
      cell.setAttribute('aria-hidden','true');
      return cell;
    });
    list.replaceChildren(...cells,...empty);
  }

  function openBagItem(row, message) {
    openItemDetail(row.id,actions.player(),{
      info:{name:row.name,subtitle:row.subtitle},image:art(row.id),
      content:container=>{
        showItem(row,container);
        if (message) {
          const feedback = node('p',message,'item-workspace-status');
          feedback.setAttribute('role','status');
          container.append(feedback);
        }
      }
    });
  }

  function rowsForPage() {
    if (page === 'bag') return bagRows();
    if (page === 'relics') return relicIds.map(id => entry(id,itemName(id),amount(id)?'Đã sưu tầm':'Chưa tìm thấy'));
    if (page === 'rewards') return (receipts ?? []).filter(({source}) => tab==='all' || (groups[source]??'hunt')===tab)
      .map(receipt=>entry(receipt.id,lootSources[receipt.source].name,`${receipt.gifts.length} loại vật phẩm`,{receipt,icon:receipt.gifts[0]?.id}));
    if (page === 'hunts') return camps.get(tab).map(camp => {
      const file = ['han-nha-thu','tuyet-dinh-trung','suong-bi-tru'].includes(camp.id)?'snow-camps':'regional-hunts';
      const sprite = new URL(`../../assets/npcs/${file}/${camp.id}.png`,import.meta.url).href;
      return entry(camp.id,lootSources[camp.id].name,camp.id==='tuyet-lang'?'Thủ lĩnh chung':camp.elite?'Tinh anh / Thủ lĩnh':'Quái thường',
        {camp,icon:lootSources[camp.id].guaranteed?.[0]?.id??lootSources[camp.id].separate?.[0]?.gift.id, sprite:camp.id==='tuyet-lang'?undefined:sprite});
    });
    return lootExchanges.filter(({cost,counter}) => {
      const type = counter==='tide'?'tide':cost.id==='bang-mach-tinh-hach'?'ice':
        ['lien-tam-chau','sa-giap-hach','dung-hoa-tam'].includes(cost.id)?'region':'other';
      return tab==='all' || tab===type;
    }).map(exchange=>entry(exchange.id,exchange.gift.name,`${amount(exchange.cost.id)} / ${exchange.cost.count} ${exchange.cost.name}`,
      {exchange,icon:exchange.gift.id}));
  }

  function showItem(row, pane = detail) {
    const info = describeItem(row.id,actions.player());
    if (row.gear) {
      const player = actions.player();
      const worn = Object.values(player.equipment.equipped).includes(row.id);
      pane.append(itemList('Trang bị',[
        row.subtitle,
        worn?'Đang mặc':'Trong túi',
        formatEquipmentBonuses(getEnhancedItemStats(player.equipment,row.gear))
      ]), button('Mở Trang bị',()=>actions.openFeature('equipment')));
      const refund = previewDecompose(player,row.id);
      if (!worn && refund) {
        const confirm = node('details');
        confirm.className = 'item-workspace-facts';
        const feedback = node('p');
        feedback.setAttribute('role','status');
        confirm.append(node('summary','Phân rã'),itemList('Nhận lại',Object.entries(refund.refunds).map(([id,count])=>`${itemName(id)} ×${count}`)),
          button('Xác nhận phân rã',async ()=>{
            if (pending) return;
            pending = true;
            render();
            try {
              const result = await actions.decompose(row.id);
              if (result) {
                closeItemDetail();
                status.textContent = `Đã phân rã ${row.name}.`;
              } else feedback.textContent = 'Chưa thể phân rã món này.';
            } catch (error) {
              feedback.textContent = error.message;
            } finally {
              pending = false;
              render();
            }
          }),feedback);
        pane.append(confirm);
      }
      return;
    }
    if (row.pill) {
      pane.append(node('p','Dùng khi tiến tầng trong bảng Tu vi.'),button('Mở Tu vi',()=>actions.openFeature('cultivation')));
      return;
    }
    const source = info.sources.length ? info.sources : ['Chưa ghi nhận nguồn kiếm.'];
    pane.append(itemList('Nguồn kiếm',source));
    if (info.uses.length) pane.append(itemList('Công dụng',info.uses));
    if (info.exchanges.length) pane.append(itemList('Nơi đổi',info.exchanges));
    if (fieldSupplyById.has(row.id)) {
      const feedback = node('p');
      feedback.setAttribute('role','status');
      const use = button('Dùng',async ()=>{
        use.disabled = true;
        const message = `Đã dùng ${row.name}.`;
        if (await submit({action:'use',id:row.id},message,feedback) && dialog.open) {
          const current = amount(row.id);
          openBagItem({...row,count:current,subtitle:`Đang có ${current}`},message);
        } else use.disabled = !amount(row.id);
      },!actions.account()||!amount(row.id));
      pane.append(use,feedback);
    }
    const currencyExchanges=lootExchanges.filter(({cost})=>cost.id===row.id);
    const tideCurrency=currencyExchanges.some(({counter})=>counter==='tide');
    if (currencyExchanges.length) {
      pane.append(button('Mở Đổi thưởng',()=>workspace.open('exchange',tideCurrency?'tide':undefined)));
    }
    if (tideCurrency) {
      pane.append(button('Chỉ đường đến quầy',()=>actions.goToExchange()));
    }
    if (row.category==='plans') pane.append(button('Mở Chế tạo',()=>actions.openFeature('craft')));
    if (page==='relics') {
      const count = relicIds.filter(id=>amount(id)).length;
      pane.append(node('p',`Bộ di vật Tàng Vân Các · ${count}/${relicIds.length}`),
        button('Chỉ đường đến Tàng Vân Các',()=>actions.goToRelics()));
      if (actions.nearRelics()) pane.append(button('Nhận thưởng bộ di vật',
        ()=>submit({action:'collection',id:'tang-van-cac'},'Đã nhận thưởng bộ di vật.'),count<relicIds.length||!actions.account()));
    }
  }

  function showReceipt({receipt}) {
    const gifts = node('ul',null,'item-workspace-gifts');
    for (const gift of receipt.gifts) {
      const row = node('li');
      row.append(art(gift.id),node('span',`${gift.name} ×${gift.count}`));
      if (!gift.id.startsWith('gear:')) row.append(button('Chi tiết',()=>openItemDetail(gift.id,actions.player())));
      gifts.append(row);
    }
    detail.append(gifts,button('Nhận thưởng',()=>submit({action:'claim',id:receipt.id},'Đã nhận thưởng.')));
  }

  function showHunt({camp}) {
    const source = lootSources[camp.id];
    const guaranteed = [...source.guaranteed??[],...source.extraRewards??[]].map(({name,count})=>`${name} ×${count}`);
    const chances = [...source.separate??[],...source.bonus??[]].map(({odds,gift})=>`${gift.name} ×${gift.count} · ${odds.toLocaleString('vi-VN')}%`);
    const eligibility=lootEligibility(source);
    if (eligibility) detail.append(node('p',eligibility));
    const suggested=cultivationTiers.find(tier=>tier.id===camp.suggestedTier);
    if (suggested) detail.append(node('p',`Cảnh giới gợi ý · ${suggested.label}`));
    if (camp.attacks) detail.append(itemList('Chiêu của quái',camp.attacks.map(({name})=>name)));
    if (guaranteed.length) detail.append(itemList('Rơi bảo đảm',guaranteed));
    if (chances.length) detail.append(itemList('Có thể rơi',chances));
    if (camp.points.length) detail.append(button('Chỉ đường đến bãi săn',()=>actions.goToHunt(tab,camp)));
    if (camp.id==='suong-bi-tru') {
      detail.append(node('p',`Kiếm hoặc Pháp Y Sương Liệp cần 4 Da Sương Bì · Đang có ${amount('da-suong-bi')}/4`),
        button('Mở Chế tạo',()=>actions.openFeature('craft')));
    }
  }

  function showExchange({exchange}) {
    const {id,cost,gift,extra,requires,unique,plan,fromGrade,keepEnhancement=.75} = exchange;
    const costs=[cost,extra].filter(Boolean);
    const player=actions.player();
    detail.append(itemList('Vật phẩm cần',costs.map(({id,name,count})=>`${name} · ${amount(id)} / ${count}`)));
    const atCounter=exchange.counter!=='tide' || actions.nearExchange();
    if (!atCounter) detail.append(button('Chỉ đường đến quầy Bắc Minh',()=>actions.goToExchange()));
    const learned=!plan || Boolean(amount(learnedPlanKey(plan)));
    if (!learned) detail.append(node('p','Cần học Bản Vẽ Băng Mạch trước.'));
    const target=requires && getEquipmentItem(gift.id.slice(5));
    const ready=!target || canUseEquipment(player.tier,target);
    if (!ready) detail.append(node('p','Chưa đạt cảnh giới để nâng món này.'));
    let picker;
    const unavailable=!actions.account() || !atCounter || !learned || !ready ||
      costs.some(({id,count})=>amount(id)<count) || unique && amount(gift.id)>0;
    const trade=button(requires?'Xác nhận nâng':'Đổi',
      ()=>submit({action:'exchange',id,targetId:picker?.value},`Đã nhận ${gift.name}.`),unavailable||Boolean(requires));
    if (requires) {
      picker=node('select');
      picker.setAttribute('aria-label','Chọn phôi trang bị để nâng');
      picker.append(new Option('Chọn phôi trang bị',''));
      const {equipment}=player;
      for (const itemId of equipment.inventory) {
        const item=getEquipmentItem(itemId);
        if (item?.blueprintId===requires && (!fromGrade || item.gradeId===fromGrade)) {
          picker.append(new Option(`${item.name} · ${item.qualityLabel} +${getEnhancementLevel(equipment,itemId)}`,itemId));
        }
      }
      const preview=node('section');
      preview.setAttribute('aria-live','polite');
      picker.addEventListener('change',()=>{
        trade.disabled=unavailable||!picker.value;
        preview.replaceChildren();
        if (!picker.value) return;
        const source=getEquipmentItem(picker.value);
        const current=getEnhancementLevel(equipment,picker.value);
        const kept=Math.floor(current*keepEnhancement);
        const fromStats=getEnhancedItemStats(equipment,source);
        const toStats=getEnhancedItemStats(equipment,target,kept);
        preview.append(itemList('Kết quả nâng',[
          `Tiêu ${source.name} · ${source.qualityLabel} +${current}`,
          `Nhận ${target.name} · ${target.qualityLabel} +${kept}`,
          `Chỉ số phôi · ${formatEquipmentBonuses(fromStats)}`,
          `Chỉ số sau nâng · ${formatEquipmentBonuses(toStats)}`
        ]));
      });
      if (picker.options.length===1) preview.textContent='Chưa có phôi phù hợp trong túi.';
      detail.append(picker,preview);
    }
    detail.append(trade);
    if (unique && amount(gift.id)>0) detail.append(button('Mở trong Ngoại trang',()=>actions.openAppearance(gift.id)));
  }

  function render() {
    if (!page || !actions.player()) return;
    if (page==='interaction') return;
    const isBag = page==='bag';
    dialog.dataset.itemPage = page;
    bagCount.hidden = !isBag;
    tabBar.classList.toggle('enhancement-filters',isBag);
    list.classList.toggle('enhancement-gallery',isBag);
    layout.classList.toggle('enhancement-bag',isBag);
    detail.hidden = isBag;
    const options = page==='hunts'?huntTabs:tabs[page]??[];
    tabBar.replaceChildren(...options.map(([id,label,symbol]) => {
      const control = button(label,()=>{ tab=id; selected=undefined; status.textContent=''; render(); });
      if (symbol) {
        const mark = node('span',symbol);
        mark.setAttribute('aria-hidden','true');
        control.prepend(mark);
      }
      control.setAttribute('aria-pressed',String(tab===id));
      return control;
    }));
    if (page==='bag' && tab==='relics') tabBar.append(button('Mở Sưu tầm',()=>workspace.open('relics')));
    if (page==='exchange' && actions.nearExchange()) title.textContent = 'Quầy đổi Bắc Minh';
    if (page==='hunts' && actions.nearHarvest()) tabBar.append(button('Thu thập gần đây',()=>{
      dialog.close();
      actions.harvest();
    },!actions.account()));
    tabBar.hidden = !options.length;
    const rows = rowsForPage();
    if (isBag) { drawBag(rows); return; }
    const active = rows.find(row=>row.id===selected)??rows[0];
    selected = active?.id;
    list.replaceChildren(...rows.map(row=>{
      const control = button('',()=>{ selected=row.id; status.textContent=''; render(); list.querySelector('[aria-pressed="true"]')?.focus(); });
      control.className = 'item-workspace-row';
      control.setAttribute('aria-pressed',String(row===active));
      const labels = node('span');
      labels.append(node('strong',row.name),node('small',row.subtitle));
      control.append(art(row.icon??row.id,row.sprite),labels);
      return control;
    }));
    detail.replaceChildren();
    if (!active) {
      const empty = page==='rewards' ? !actions.account()?'Đăng nhập để nhận thưởng.':receipts?'Chưa có phần thưởng chờ nhận.':'Đang tải phần thưởng…'
        : 'Chưa có vật phẩm trong mục này.';
      detail.append(node('p',empty,'item-workspace-empty'));
    } else {
      const header = node('header',null,'item-workspace-preview');
      header.append(art(active.icon??active.id,active.sprite),node('h3',active.name),node('p',active.subtitle));
      detail.append(header);
      if (page==='rewards') showReceipt(active);
      else if (page==='hunts') showHunt(active);
      else if (page==='exchange') showExchange(active);
      else showItem(active);
    }
  }

  const workspace = {
    chooseInteraction(choices) {
      page='interaction';
      dialog.dataset.itemPage=page;
      title.textContent='Chọn điểm tương tác';
      status.textContent='';
      bagCount.hidden=tabBar.hidden=detail.hidden=true;
      layout.classList.remove('enhancement-bag');
      list.classList.remove('enhancement-gallery');
      list.replaceChildren(...choices.map(({label,run})=>{
        const control=button(label,()=>{ dialog.close(); run(); });
        control.className='item-workspace-row';
        return control;
      }));
      if (!dialog.open) actions.openDialog(dialog);
    },
    open(next, filter, highlight) {
      if (!actions.player()) return;
      closeItemDetail();
      page = next;
      tab = filter ?? (page==='hunts'?camps.has(actions.map())?actions.map():'rung-tuyet':tabs[page]?.[0][0]);
      selected = highlight;
      status.textContent = '';
      title.textContent = titles[page];
      render();
      if (!dialog.open) actions.openDialog(dialog);
      if (page==='rewards') void refresh();
    },
    refresh,
    close:()=>{ closeItemDetail(); dialog.close(); }
  };
  return workspace;
}

export function bindStudyPlans(host, {submitLoot,online,openLootExchange}) {
  const list = node('div',null,'item-plan-list');
  const status = node('p');
  status.setAttribute('role','status');
  host.append(list,status);
  let player, busy = false;

  function render(current = player) {
    player = current;
    const stock = player.equipment.materials;
    list.replaceChildren(...studyPlans.map(({id,name,exchange})=>{
      const learned = Boolean(stock[learnedPlanKey(id)]);
      const row = node('section',null,'item-workspace-row');
      const copy = node('span');
      copy.append(node('strong',name),node('small',learned?'Đã học':stock[id]?'Đang có trong túi':'Chưa tìm thấy'));
      const control = node('button',learned?'Đã học':'Học');
      control.type = 'button';
      control.disabled = busy||learned||!stock[id]||!online();
      control.addEventListener('click',async ()=>{
        busy = true;
        render();
        try {
          const result = await submitLoot({action:'study',id});
          status.textContent = result?`Đã học ${name}.`:'Chưa thể học lúc này. Hãy thử lại.';
        } catch (error) {
          status.textContent = error.message;
        } finally {
          busy = false;
          render();
        }
      });
      const info = node('button','Nguồn kiếm');
      info.type = 'button';
      info.addEventListener('click',()=>openItemDetail(id,player));
      row.append(art(id),copy,info,control);
      if (learned && exchange) {
        const upgrade=node('button','Mở nâng cấp tại quầy');
        upgrade.type='button';
        upgrade.addEventListener('click',()=>openLootExchange(lootExchanges.find(option=>option.id===exchange)));
        row.append(upgrade);
      }
      return row;
    }));
  }

  return render;
}
