import {domainTitle} from '../skills/tuyet-hoc.js';

// The inheritance title keeps its mythic rank, but has its own sword crest.
export const achievementFrame = item => item?.id === domainTitle.id ? 'kiem-vuc' : item?.rarity;
export const titleWidth = frame => frame === 'kiem-vuc' ? .54 : .46;
