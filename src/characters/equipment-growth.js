// Each band adds a share of the item's original stat for each level earned in it.
const growthBands = [
  {id:'ha', firstLevel:1, basisPoints:1400},
  {id:'trung', firstLevel:4, basisPoints:1200},
  {id:'thuong', firstLevel:7, basisPoints:1000},
  {id:'cuc', firstLevel:10, basisPoints:800},
  {id:'linh', firstLevel:15, basisPoints:500}
];

const statGrowthWeights = {
  attack:100,
  maxHp:65,
  defense:30,
  maxQi:65,
  maxStamina:25
};

export function getEnhancementGrowthBand(level) {
  return growthBands.findLast(band => level >= band.firstLevel);
}

export function roundEquipmentStat(value) {
  return Math.round(value * 100) / 100;
}

export function scaleEnhancedStats(stats, level) {
  if (level === 0) return stats;
  const points = growthBands.reduce((total, band, index) => {
    const nextBand = growthBands[index + 1];
    const lastLevel = nextBand ? Math.min(level, nextBand.firstLevel - 1) : level;
    return total + Math.max(0, lastLevel - band.firstLevel + 1) * band.basisPoints;
  }, 0);
  return Object.fromEntries(Object.entries(stats).map(([stat, base]) => {
    const weight = statGrowthWeights[stat] ?? 100;
    const baseInHundredths = Math.round(base * 100);
    const gainInHundredths = Math.round(baseInHundredths * points * weight / 1000000);
    return [stat, (baseInHundredths + gainInHundredths) / 100];
  }));
}
