import { getEnhancementGrowthBand } from '../characters/equipment-growth.js';
import { formatNumber } from './hud.js';

export function showEnhancementLevel(element, level) {
  element.textContent = level == null ? '—' : `+${formatNumber(level)}`;
  if (level == null) delete element.dataset.enhancementBand;
  else element.dataset.enhancementBand = getEnhancementGrowthBand(level)?.id ?? 'plain';
}
