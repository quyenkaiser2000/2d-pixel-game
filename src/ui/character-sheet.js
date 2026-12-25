import { drawPower } from './power-numerals.js';
import { alchemistProfile, alchemyStudy } from '../characters/alchemy.js';
import { spiritRoots } from '../characters/spirit-roots.js';
import { daoSchools, daoLevel } from '../skills/sword-dao.js';
import { defaultAnimal, groundBranches, mountStableSlots } from '../characters/mount-stable.js';
import { craneProfile } from '../characters/crane.js';
import { craneMounts, getMount } from '../characters/mounts.js';
import { bindCharacterWeapon } from './character-weapon.js';
import { deployedPetPower } from '../characters/character-power.js';
import { calculateCombatPower, calculateDamageReduction, calculateHitDamage, dashStaminaCost } from '../skills/combat-stats.js';
import { techniques } from '../skills/sword-combo.js';
import { swordIntent, swordIntentMax } from '../skills/sword-intent.js';
import { displayedStamina, formatMeterValue, formatNumber, setText } from './hud.js';

const percent = new Intl.NumberFormat('vi-VN', {style:'percent', maximumFractionDigits:3});

function companionLabel(player) {
  const roster = mountStableSlots(player);
  const record = roster.find(a => a?.deployed) ?? (player.journeys && defaultAnimal(player,false));
  if (!record) return 'Chưa có';
  const index = roster.findIndex(a => a?.id === record.id);
  const branch = groundBranches.find(b => player.journeys[b.journey]?.slots?.[index]);
  const animal = (branch?.profile ?? craneProfile)(player,record);
  const art = branch ? getMount(branch.mountIds[animal.tier-1]) : craneMounts[animal.tier-1];
  return (animal.name || art.name)+' · Cấp '+animal.level+(animal.deployed?' · Xuất chiến':' · Nghỉ');
}

export function characterPaths(player) {
  const dao = daoSchools.find(item => item.id === player.skillBook?.sword?.dao);
  const rank = alchemistProfile(player);
  const {school} = alchemyStudy(player);
  const roots = player.spiritRoots;
  const names = roots?.awakened ? spiritRoots.filter(r => roots.rootIds.includes(r.id))
    .map(r => r.name + (r.id === roots.primaryId && roots.rootIds.length > 1 ? ' (chính)' : '')) : [];
  return {
    dao:dao ? dao.name+' · Cấp '+daoLevel(player) : 'Chưa chọn',
    alchemy:rank.label + (school ? ' · '+school.name : rank.grade >= 3 ? ' · Chưa chọn chuyên môn' : ''),
    roots:names.length ? names.join(' · ') : 'Chưa thức tỉnh',
    companion:companionLabel(player)
  };
}

export function bindCharacterSheet(panel) {
  const fields = Object.fromEntries([...panel.querySelectorAll('[data-value]')].map(el => [el.dataset.value, el]));
  const renderWeapon = bindCharacterWeapon(panel.querySelector('.hero'));
  const hits = techniques.map(({name}, i) => {
    const row = document.createElement('div');
    row.title = name;
    const value = document.createElement('b');
    row.append('Đòn '+(i+1), value);
    panel.querySelector('.hits').append(row);
    return value;
  });

  function meter(key, current, max) {
    const field = fields[key];
    const text = formatMeterValue(current, max);
    if (field.textContent === text) return;
    field.textContent = text;
    field.parentElement.style.setProperty('--n', Math.max(0, Math.min(100, 100*current/max))+'%');
  }

  return (hero, path) => {
    const {player, hp, qi, stamina} = hero;
    const {attack, defense, maxHp, maxQi, maxStamina} = player.stats;
    const pet = deployedPetPower(player);
    const personal = calculateCombatPower(player.stats, player.spiritRoots);
    renderWeapon(player);
    const damage = techniques.map(({damageMultiplier}) => calculateHitDamage(damageMultiplier, attack, 0));
    hits.forEach((el,i) => setText(el, formatNumber(damage[i])));
    const values = {
      ...characterPaths(player),
      name:player.name, realm:player.tier.label,
      path:({body:'Thể tu', talisman:'Phù tu'})[path] ?? player.cultivationPath,
      personal:formatNumber(personal), pet:formatNumber(pet),
      attack:formatNumber(attack), defense:formatNumber(defense),
      damageReduction:percent.format(calculateDamageReduction(defense)),
      comboDamage:formatNumber(damage.reduce((a,b)=>a+b,0)),
      cost:formatNumber(dashStaminaCost)+' Thể lực mỗi lần',
      dashes:Math.floor(maxStamina/dashStaminaCost)+' lần'
    };
    drawPower(fields.power, formatNumber(personal+pet));
    for (const [key,value] of Object.entries(values)) setText(fields[key], value);
    meter('health', hp, maxHp);
    meter('qi', qi, maxQi);
    meter('stamina', displayedStamina(stamina,maxStamina), maxStamina);
    fields.intent.parentElement.hidden = path !== 'sword';
    if (path === 'sword') meter('intent', swordIntent(player), swordIntentMax);
  };
}
