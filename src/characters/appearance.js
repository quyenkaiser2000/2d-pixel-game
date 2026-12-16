const defaultSkin = 'default';
const femaleSkins = new Set(['nguyet-hoa', 'truc-anh']);

export const maleCosmeticSkin = 'lam-phong';

export const startingAppearance = Object.freeze({name:'Thanh Vân', appearance:'male', skin:defaultSkin});

export function normalizeCharacterName(value) {
  if (typeof value !== 'string') return '';
  const name = value.normalize('NFC').trim().replace(/\s+/gu, ' ');
  if ([...name].length < 2 || [...name].length > 24 ||
      !/^[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:[ -][\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*$/u.test(name)) return '';
  return name;
}

export function characterAppearance(value) {
  const name = normalizeCharacterName(value?.name);
  const appearance = value?.appearance;
  if (!name || (appearance !== 'female' && appearance !== 'male')) return null;
  return {name, appearance, skin:value.skin === 'thanh-ngoc' ? 'thanh-ngoc' : defaultSkin};
}

export function isCharacterSkin(appearance, skin) {
  return skin === defaultSkin || (skin === 'thanh-ngoc' && (appearance === 'female' || appearance === 'male')) || (appearance === 'female' && femaleSkins.has(skin)) ||
    (appearance === 'male' && skin === maleCosmeticSkin);
}

export function restoreCharacterAppearance(value) {
  const character = characterAppearance(value);
  if (!character) return null;
  if (isCharacterSkin(character.appearance, value.skin)) character.skin = value.skin;
  return character;
}
