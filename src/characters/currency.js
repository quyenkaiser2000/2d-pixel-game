export function getSpiritStones(player) {
  const balance = player.currency?.linhThach;
  return Number.isSafeInteger(balance) && balance >= 0 ? balance : 0;
}

export function grantSpiritStones(player, amount) {
  if (!Number.isSafeInteger(amount) || amount <= 0) return false;
  const balance = getSpiritStones(player) + amount;
  if (!Number.isSafeInteger(balance)) return false;
  (player.currency ??= {}).linhThach = balance;
  return true;
}

export function spendSpiritStones(player, amount) {
  const balance = getSpiritStones(player);
  if (!Number.isSafeInteger(amount) || amount <= 0 || balance < amount) return false;
  player.currency.linhThach = balance - amount;
  return true;
}
