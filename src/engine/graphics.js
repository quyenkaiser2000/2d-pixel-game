// Render preferences only. Neither simulation time nor combat cues depend on these.
const key = 'luyen-kiem-graphics-v2';
const original = {
  scale:100, resolution:'fixed', fps:-1, meter:false, shake:true, damageText:true, skills:'auto', trails:true,
  cloudShadow:true, light:true, rays:true, mist:true, particles:100,
  sea:true, shadows:true, foliage:true, water:true, treeAura:true
};

export const profiles = {
  performance: {...original, skills:'low', trails:false,
    cloudShadow:false, light:false, rays:false, mist:false, particles:0,
    sea:false, shadows:false, foliage:false, water:false, treeAura:false},
  balanced: {...original,
    cloudShadow:false, particles:50, treeAura:false},
  high: original,
  ultra: {...original, skills:'full'}
};

export const limits = [-1,0,30,45,60,90,120,144,165,240];
export const dynamicFloor = scale => Math.min(scale, Math.max(85, Math.round(scale*.9)));

export function chooseProfile(id, current) {
  return {...profiles[id], meter:current.meter, fps:current.fps, shake:current.shake??true, damageText:current.damageText??true};
}
export function sanitizeGraphics(input) {
  const result = {...original};
  for (const name of Object.keys(result)) {
    const value = input?.[name];
    if (typeof result[name] === 'boolean' && typeof value === 'boolean') result[name] = value;
  }
  if (['auto','fixed','dynamic'].includes(input?.resolution)) result.resolution = input.resolution;
  if (['auto','low','full'].includes(input?.skills)) result.skills = input.skills;
  if (Number.isInteger(input?.scale) && input.scale >= 60 && input.scale <= 100) result.scale = input.scale;
  if ([0,25,50,75,100].includes(input?.particles)) result.particles = input.particles;
  if (limits.includes(input?.fps)) result.fps = input.fps;
  return result;
}

export function profileName(values) {
  return Object.keys(profiles).find(id => Object.keys(original).every(
    k => k === 'meter' || k === 'fps' || k === 'damageText' || k === 'shake' || profiles[id][k] === values[k])) ?? 'custom';
}

// Only v1 bundled resolution and FPS. Keep hand-edited effects and never
// reinterpret a manual cap in a v2 save.
export function migrateLegacy(input) {
  const prefs = sanitizeGraphics(input);
  const performance = prefs.scale === 75 && prefs.resolution === 'dynamic';
  const balanced = prefs.scale === 90 && prefs.resolution === 'dynamic';
  if (performance || balanced) {
    prefs.scale = 100;
    prefs.resolution = 'fixed';
    if (prefs.fps === (performance ? 30 : 60)) prefs.fps = -1;
  }
  if (prefs.resolution === 'auto' && prefs.scale === 100 && prefs.fps === 0) {
    prefs.resolution = 'fixed';
    prefs.fps = -1;
  }
  return prefs;
}

function restore() {
  try {
    const current = localStorage.getItem(key);
    if (current !== null) return sanitizeGraphics(JSON.parse(current));
    return migrateLegacy(JSON.parse(localStorage.getItem('luyen-kiem-graphics-v1')));
  }
  catch { return {...original}; }
}
export const graphics = restore();
export function saveGraphics() {
  try { localStorage.setItem(key, JSON.stringify(graphics)); return true; }
  catch { return false; }
}

// Accumulate fractional refreshes, so e.g. 45 FPS on 60 Hz alternates
// intervals instead of snapping down to 30. Never replay a backlog.
export function createPaintGate() {
  let next, cap;
  return (now, fps, resumed = false) => {
    if (fps <= 0) { next = undefined; return true; }
    const step = 1000 / fps;
    if (next === undefined || cap !== fps || resumed || now - next >= step) {
      cap = fps;
      next = now + step;
      return true;
    }
    if (now + .5 < next) return false;
    next += step;
    return true;
  };
}

export function renderSize(width, height, prefs, limit) {
  const max = Math.max(1, Math.round(width * prefs.scale / 100));
  const min = prefs.resolution === 'dynamic' ? Math.max(1, Math.round(width * dynamicFloor(prefs.scale) / 100)) : max;
  const actual = Math.max(min, Math.min(max, limit));
  return {width:actual, height:Math.max(1, Math.round(height * actual / width)), min, max};
}
