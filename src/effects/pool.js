export function spareEffect(pool) {
  let oldest=pool[0];
  for (const item of pool) {
    if (item.age >= item.life) return item;
    if (item.age/item.life > oldest.age/oldest.life) oldest=item;
  }
  return oldest;
}
