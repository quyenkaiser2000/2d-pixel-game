import {playCombatCue} from '../effects/combat-sound.js';
import {inspect,pinButton} from './material-guide.js';
import {ingredient} from './material-catalog.js';
import {startBrew,hues} from './alchemy-fire.js';
import {realmAllows,realmLevel} from '../characters/realm.js';
import {practiceAdvancePlan} from '../characters/intro-cultivation.js';
import {canStartAlchemyTraining} from '../quests/chapter-one.js';
import {activeFurnace, herbCapacity, alchemyMaterials, alchemyMaterialSources, alchemistProfile, alchemistRanks, brewOdds, fieldBrewChance, maxSuccessChance, successCap, effectText, pillCount, pillGrades,
  qualityLabel, commonRecipes, pillQualities, pillRecipes, questPillOpen, recipeMastery} from '../characters/alchemy.js';
import {fieldSupplies} from '../characters/field-supplies.js';
import {itemName} from './item-detail.js';
import {materialIconUrl} from './loot-icons.js';
import {setText} from './hud.js';

const pillColors = ['#b9ecc5','#b4e6fa','#e3bef8','#ffbe99','#ffe19a'];
const materialImages = {
  herb: new URL('../../assets/ui/alchemy/herb.png',import.meta.url).href,
  core: new URL('../../assets/ui/alchemy/core.png',import.meta.url).href,
  frost: new URL('../../assets/ui/alchemy/frost.png',import.meta.url).href,
  'tuyet-lien': new URL('../../assets/ui/alchemy/tuyet-lien.png',import.meta.url).href,
  'bang-tam': new URL('../../assets/ui/alchemy/bang-tam.png',import.meta.url).href,
  'tru-dam': new URL('../../assets/ui/alchemy/tru-dam.png',import.meta.url).href
};
const percent = value => Number((value*100).toFixed(1))+'%';

function oddsRows(player, recipe) {
  const plain = (chance,cap) => chance===1 ? 'Luôn thành' : `${percent(chance)} · tối đa ${percent(cap)}`;
  const lost = ['Khi thất bại','Thu hồi một nửa mỗi loại nguyên liệu'];
  if (recipe.field) {
    const chance=fieldBrewChance(player,recipe);
    return [['Thành công',plain(chance,maxSuccessChance)],...(chance<1?[lost]:[])];
  }
  const odds = brewOdds(player, recipe.id);
  const mastery = recipeMastery(player, recipe.id);
  const grades = pillGrades(player, recipe.id);
  const rows = [['Thành công', plain(odds.success,successCap(recipe))]];
  if (recipe.quest) {
    const pot=activeFurnace(player);
    if (pot) rows.unshift([pot.name+' +'+pot.level,pot.effect+' +'+pot.bonus+'% · đã tính vào tỷ lệ']);
    rows.push(lost);
  } else if (!recipe.tutorial) {
    rows.push(lost);
    const bonus=odds.effects;
    const notes=[bonus.salvage && ('Giữ nguyên liệu '+bonus.salvage+'% mỗi đơn vị còn mất'),
      bonus.xp && ('Kinh nghiệm +'+bonus.xp+'%'),bonus.refine && ('Tinh luyện '+bonus.refine+'% · đã tính vào phẩm chất')].filter(Boolean);
    if (notes.length) rows.push(['Đan thuật',notes.join(' · ')]);
    rows.push(['Nổ hũ', `${percent(odds.burst)} · ra 2 đến 3 viên`]);
    rows.push(['Thành thạo', `${mastery.label} · đã luyện ${mastery.brews}${mastery.next ? `/${mastery.next}` : ''}`]);
    rows.push(['Phẩm chất', pillQualities.filter(({id}) => odds.quality[id] > 0)
      .map(({id,label}) => ({id,text:`${label} ${percent(odds.quality[id])}`}))]);
    const effects = pillQualities.map(({id,label}) => effectText(recipe.effect, id) && `${label}: ${effectText(recipe.effect, id)}`).filter(Boolean);
    if (effects.length) rows.push(['Hiệu ứng kèm', effects.join(' · ')]);
    const pot=activeFurnace(player);
    if (pot) rows.unshift([pot.name+' +'+pot.level,pot.effect+' +'+pot.bonus+'% · đã tính vào tỷ lệ']);
    const owned = pillQualities.filter(({id}) => grades[id] > 0).map(({id,label}) => ({id,text:`${label} ×${grades[id]}`}));
    if (owned.length) rows.push(['Trong túi', owned]);
  }
  return rows;
}

function renderOdds(list, rows) {
  if (!list) return;
  list.replaceChildren(...rows.flatMap(([term, value]) => {
    const dt = document.createElement('dt');
    dt.textContent = term;
    const dd = document.createElement('dd');
    if (Array.isArray(value)) {
      value.forEach(({id,text}, index) => {
        const span = document.createElement('span');
        span.dataset.quality = id;
        span.textContent = (index ? ' · ' : '') + text;
        dd.append(span);
      });
    } else dd.textContent = value;
    return [dt, dd];
  }));
}

function pillImage(id) {
  return new URL(`../../assets/ui/alchemy/${id}.png`,import.meta.url).href;
}

export function bindAlchemyPanel(panel, {brew, gather, submitLoot, online}) {
  const list = panel.querySelector('[data-alchemy-recipes]');
  const preview = panel.querySelector('[data-alchemy-preview]');
  const vessel=panel.querySelector('.alchemy-pot');
  const product = panel.querySelector('[data-alchemy-product]');
  const title = panel.querySelector('[data-alchemy-name]');
  const ingredients = panel.querySelector('[data-alchemy-ingredients]');
  const owned = panel.querySelector('[data-alchemy-owned]');
  const status = panel.querySelector('[data-alchemy-status]');
  const brewButton = panel.querySelector('[data-alchemy-brew]');
  const gatherButton = panel.querySelector('[data-alchemy-gather]');
  const odds = panel.querySelector('[data-alchemy-odds]');
  const rank = panel.querySelector('[data-alchemist-rank]');
  const rankXp = panel.querySelector('[data-alchemist-xp]');
  const rankMeter = panel.querySelector('[data-alchemist-progress]');
  const hearth=panel.querySelector('.alchemy-hearth');
  const skip=hearth.querySelector('.brew-skip input');
  const resultBox=panel.querySelector('.brew-result');
  const required=panel.querySelector('.forge-required');
  let player, selected, busy = false;
  function clearResult() {
    resultBox.hidden=true;
    required.hidden=false;
    setText(status,'');
  }
  function showResult(recipe,batch) {
    const {success,quality,count,burst,refund,xp}=batch;
    playCombatCue(success ? 'brew-success' : 'brew-failure');
    required.hidden=true;
    resultBox.hidden=false;
    resultBox.style.setProperty('--yield',success?hues[quality]??hues.ha:'#ffab84');
    const image=new Image(54,54);
    image.src=imageFor(recipe);
    image.alt='';
    const copy=document.createElement('div');
    const heading=document.createElement('strong');
    const grade=quality && !recipe.tutorial && !recipe.quest?' · '+qualityLabel(quality):'';
    heading.textContent=success?(burst?'Bạo đan':'Thành đan')+grade+' · '+recipe.name+' ×'+count:'Luyện thất bại · '+recipe.name;
    const note=document.createElement('p');
    const returned=Object.entries(refund??{}).map(([k,v])=>(recipe.field && k!=='herb'?itemName(k):alchemyMaterials[k])+' ×'+v).join(', ');
    note.textContent=success?(recipe.description && !recipe.effect?recipe.description:effectText(recipe.effect,quality) ||
      ({foundation:'Dùng để đột phá Trúc Cơ.',guard:'Giữ tu vi khi đột phá Trúc Cơ hoặc ngưng Giả Đan thất bại.',surplus:'Dùng để tiến tầng Luyện Khí.',
        layer:'Dùng để tiến tầng Trúc Cơ.',fusion:'Dùng để dung hợp hành mới vào Đạo Cơ.'}[recipe.effect]??'Dùng để bước vào Luyện Khí.')):
      returned?'Thu hồi · '+returned:'Không thu hồi được nguyên liệu.';
    const details=document.createElement('small');
    details.textContent=[xp!==undefined && '+'+xp+' kinh nghiệm nghề',batch.refined && 'Tinh luyện tăng phẩm',
      batch.mastery && 'Thành thạo · '+batch.mastery,batch.examReady && 'Đủ điều kiện khảo hạch'].filter(Boolean).join(' · ');
    copy.append(heading,note,details);
    const back=document.createElement('button');
    back.type='button';
    back.className='alchemy-secondary';
    back.textContent='Công thức';
    back.onclick=clearResult;
    resultBox.replaceChildren(image,copy,back);
    resultBox.scrollIntoView({block:'nearest',behavior:'instant'});
  }

  const supplyRecipes = fieldSupplies.map(recipe=>({...recipe,field:true}));
  const imageFor = recipe => recipe.field ? materialIconUrl(recipe.id) : pillImage(recipe.id);
  // Đan nhiệm vụ đứng đầu danh sách khi đang cần.
  const recipes = [...pillRecipes.filter(r=>r.quest),...commonRecipes,...supplyRecipes].map((recipe,index) => {
    const color = pillColors[index % pillColors.length];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'forge-choice';
    button.dataset.alchemyRecipe = recipe.id;
    button.style.setProperty('--pill-accent',color);
    const image = new Image(40,40);
    image.alt = '';
    image.src = imageFor(recipe);
    const details = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = recipe.name;
    const availability = document.createElement('small');
    details.append(name,availability);
    button.append(image,details);
    button.addEventListener('click', () => {
      if (busy || selected === recipe) return;
      clearResult();
      selected = recipe;
      setText(status,'');
      render();
    });
    return {recipe, button, availability, color};
  });
  list.replaceChildren(...recipes.map(({button})=>button));

  function render() {
    const {learned, alchemy:{materials}} = player.cultivation.initiation;
    const available = learned && canStartAlchemyTraining(player);
    const count = (recipe,material) => (recipe.field && material!=='herb' ?
      player.equipment.materials[material] : materials[material]) ?? 0;
    const needsFoundation=r=>r.realm>realmLevel(player.tier);
    const unknown=r=>r.price && !player.cultivation.initiation.alchemy.orders?.known.includes(r.id);
    // Đan nhiệm vụ chỉ hiện khi đang cần hoặc còn trong túi.
    const held=r=>r.quest && pillCount(player,r.id)>0;
    const hasIngredients = recipe => Object.entries(recipe.costs).every(([material,required]) => count(recipe,material) >= required);
    for (const {recipe,button,availability,color} of recipes) {
      button.hidden = Boolean(recipe.quest) && !questPillOpen(player,recipe) && !held(recipe);
      const ready = !unknown(recipe) && !held(recipe) && !needsFoundation(recipe) && hasIngredients(recipe);
      const active = selected === recipe;
      button.setAttribute('aria-pressed',String(active));
      button.dataset.ready = String(ready);
      button.disabled = busy;
      setText(availability,held(recipe)?'Đã luyện xong':needsFoundation(recipe)?'Cần Trúc Cơ':unknown(recipe)?'Chưa học · '+recipe.price+' cống hiến':ready ? 'Đủ nguyên liệu' : 'Thiếu nguyên liệu');
      if (active) preview.style.setProperty('--pill-accent',color);
    }
    const pot=activeFurnace(player);
    if (pot) vessel.dataset.vessel=pot.id;
    else delete vessel.dataset.vessel;
    const profile = alchemistProfile(player);
    if (rank) setText(rank, profile.label);
    if (rankXp) setText(rankXp, profile.next ? `${profile.xp} / ${profile.next} kinh nghiệm · kế tiếp ${profile.nextLabel}` : `${profile.xp} kinh nghiệm · phẩm cấp cao nhất`);
    const floor = alchemistRanks[profile.grade].xp;
    if (rankMeter) rankMeter.value = profile.next ? (profile.xp - floor) / (profile.next - floor) : 1;
    renderOdds(odds, oddsRows(player, selected));
    product.src = imageFor(selected);
    setText(title,selected.name);
    setText(owned,`Đang có · ${selected.field ? player.equipment.materials[selected.id]??0 : pillCount(player,selected.id)}`);
    setText(panel.querySelector('[data-alchemy-description]'),selected.description??'');
    pinButton(ingredients.previousElementSibling,{page:'alchemy',id:selected.id,name:selected.name,
      costs:Object.fromEntries(Object.entries(selected.costs).map(([k,n])=>[ingredient(k,!selected.field),n]))});
    ingredients.replaceChildren(...Object.entries(selected.costs).map(([material,required]) => {
      const row = document.createElement('li');
      row.dataset.enough = String(count(selected,material) >= required);
      const icon = new Image(32,32);
      icon.alt = '';
      icon.className = 'forge-material-icon';
      icon.src = selected.field && material!=='herb' ? materialIconUrl(material) : materialImages[material] ?? materialIconUrl(material);
      const info = document.createElement('span');
      const source = document.createElement('small');
      source.textContent = material === 'herb' ? `Linh Dược Các · từ LK1 tích ${herbCapacity} cây` : selected.field ? '' : alchemyMaterialSources[material] ?? '';
      info.append(selected.field && material!=='herb' ? itemName(material) : alchemyMaterials[material],source);
      const amount = document.createElement('strong');
      amount.textContent = `${count(selected,material)} / ${required}`;
      inspect(row,ingredient(material,!selected.field));
      source.textContent=count(selected,material)<required?'Thiếu '+(required-count(selected,material))+' · Tìm nguồn ›':'Đủ · Xem nguồn ›';
      row.append(icon,info,amount);
      return row;
    }));
    const sealed=needsFoundation(selected);
    const locked=sealed || selected.id==='truc-co' && !realmAllows(player,'foundation-pill');
    if (locked) setText(panel.querySelector('[data-alchemy-description]'),sealed?'Mở luyện khi đã Trúc Cơ.':'Mở luyện Trúc Cơ Đan từ Luyện Khí 9.');
    if (unknown(selected)) setText(panel.querySelector('[data-alchemy-description]'),'Học tại Trưởng lão Đan Phòng · Linh Dược Các.');
    brewButton.disabled = !!unknown(selected) || locked || busy || (selected.field ? !learned || !online() : !available) || held(selected) || !hasIngredients(selected);
    gatherButton.disabled = busy || !available;
  }

  for (const [button,action] of [[brewButton,async ()=>{
    const recipe=selected,owner=player;
    const animation=startBrew(hearth,[...ingredients.querySelectorAll('img')],product,vessel.dataset.vessel??'bronze',skip);
    try {
      const result=recipe.field ? await submitLoot({action:'brew',id:recipe.id}) : await brew(recipe.id);
      const batch=recipe.field ? result?.brewed : result?.batch;
      await animation.finish(batch);
      if (owner!==player || selected!==recipe || panel.hidden || !panel.closest('dialog')?.open) return '';
      if (batch) {
        showResult(recipe,batch);
        return '';
      }
      return typeof result==='string'?result:result?.message;
    } finally { animation.stop(); }
  }],[gatherButton,gather]]) {
    button.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      clearResult();
      render();
      try {
        setText(status,(await action()) ?? 'Chưa nhận được phản hồi. Hãy thử lại.');
      } catch (error) {
        setText(status,error.message);
      } finally {
        busy = false;
        render();
      }
    });
  }

  return (current,focus) => {
    player = current;
    if (busy) return;
    clearResult();
    selected = recipes.find(r=>r.recipe.id===focus)?.recipe ??
      pillRecipes.find(r=>r.quest && questPillOpen(player,r) && !pillCount(player,r.id)) ?? practiceAdvancePlan(player)?.pill ?? pillRecipes.find(r=>r.id==='truc-co');
    if (!busy) setText(status,player.cultivation.initiation.learned ? '' : 'Học Pháp quyết vận công để mở luyện đan.');
    render();
    requestAnimationFrame(() => {
      const active = list.querySelector('[aria-pressed="true"]');
      if (list.clientWidth && active && active.offsetLeft + active.offsetWidth > list.scrollLeft + list.clientWidth) {
        list.scrollLeft = active.offsetLeft - list.offsetLeft;
      }
    });
  };
}
