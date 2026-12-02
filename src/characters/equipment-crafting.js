import { getEquipmentItem } from './equipment.js';

export function addCraftMaterials(equipment, materials) {
  for (const [id, amount] of Object.entries(materials)) {
    equipment.materials[id] = (equipment.materials[id] ?? 0) + amount;
  }
}

export function canCraftEquipment(player, item) {
  const {equipment} = player;
  return Boolean(item?.recipe) && !equipment.inventory.includes(item.id)
    && Object.entries(item.recipe).every(([id, amount]) => (equipment.materials[id] ?? 0) >= amount);
}

export function craftEquipment(player, itemId) {
  const item = getEquipmentItem(itemId);
  if (!canCraftEquipment(player, item)) return false;

  const {equipment} = player;
  for (const [id, amount] of Object.entries(item.recipe)) equipment.materials[id] -= amount;
  equipment.inventory.push(item.id);
  return true;
}
