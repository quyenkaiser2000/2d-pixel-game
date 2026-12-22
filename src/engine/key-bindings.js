/* Phím của ô chiêu, pháp bảo và vài thao tác. Người chơi đổi được trong bảng Kỹ năng; lưu trên máy đang dùng.
   Mỗi kiểu điều khiển có bộ phím riêng: đi bằng chuột thì WASD để trống, đi bằng bàn phím thì không. */
const storageKey = 'luyen-kiem-keys';
export const keyActions = [
  ...Array.from({length:8}, (_, index) => ({id:`slot${index+1}`, name:`Ô ${index+1}`})),
  {id:'artifact', name:'Pháp bảo'}, {id:'target', name:'Khóa mục tiêu'}, {id:'interact', name:'Tương tác'},
  {id:'meditate', name:'Ngồi thiền'}, {id:'support', name:'Linh thú'}
];
const order = keyActions.map(action => action.id);
const layout = codes => Object.fromEntries(order.map((id, index) => [id, codes[index]]));
const digits = Array.from({length:9}, (_, index) => `Digit${index+1}`);
const letters = text => text.split(' ').map(key => /\d/.test(key) ? `Digit${key}` : `Key${key}`);
export const defaultKeys = layout([...digits, ...letters('Q E V G')]);
export const suggestedKeys = {
  mouse:layout(letters('Q W E R A S D F C T G V B')),
  keyboard:layout(letters('1 2 3 4 R F C X Z Q E V G'))
};
const moving = new Set(['KeyW','KeyA','KeyS','KeyD']);
const bindable = /^(Key[A-Z]|Digit\d)$/;

export const codeLabel = code => code.replace(/^(Key|Digit)/, '');

function validKeys(saved, mode) {
  if (!saved || typeof saved !== 'object') return {...defaultKeys};
  const codes = order.map(id => saved[id]);
  const usable = codes.every(code => typeof code === 'string' && bindable.test(code) && !(mode === 'keyboard' && moving.has(code)));
  return usable && new Set(codes).size === codes.length ? layout(codes) : {...defaultKeys};
}

export function createKeyBindings(storage) {
  let saved = {};
  try { saved = JSON.parse(storage?.getItem(storageKey)) ?? {}; } catch { /* dữ liệu hỏng: dùng phím mặc định */ }
  const sets = {keyboard:validKeys(saved.keyboard, 'keyboard'), mouse:validKeys(saved.mouse, 'mouse')};
  const listeners = new Set();
  let mode = 'keyboard';

  const code = id => sets[mode][id];
  const changed = () => { for (const listener of listeners) listener(); };
  function store(next) {
    sets[mode] = next;
    try { storage?.setItem(storageKey, JSON.stringify(sets)); } catch { /* chế độ riêng tư: chỉ áp dụng trong lần chơi này */ }
    changed();
  }

  return {
    code, label:id => codeLabel(code(id)), slotLabel:slot => codeLabel(code(`slot${slot}`)),
    mode:() => mode,
    setMode(next) {
      if (mode === next || !sets[next]) return;
      mode = next;
      changed();
    },
    actionFor(pressed) {
      const action = order.find(id => sets[mode][id] === pressed);
      // J vẫn chém như trước, trừ khi người chơi đã gán J cho việc khác.
      return action ?? (pressed === 'KeyJ' ? 'slot1' : undefined);
    },
    // Phím đang thuộc thao tác khác thì hai bên đổi phím cho nhau, nên không thao tác nào bị mất phím.
    assign(id, pressed) {
      if (!bindable.test(pressed)) return {ok:false, reason:'Chỉ gán được phím chữ hoặc phím số.'};
      if (mode === 'keyboard' && moving.has(pressed)) {
        return {ok:false, reason:`Phím ${codeLabel(pressed)} đang dùng để di chuyển. Muốn gán phím này, chọn điều khiển bằng chuột trong Cài đặt.`};
      }
      const next = {...sets[mode]}, other = order.find(entry => next[entry] === pressed);
      if (other && other !== id) next[other] = next[id];
      next[id] = pressed;
      store(next);
      return {ok:true, swapped:other !== id ? other : undefined};
    },
    useSuggested() { store({...suggestedKeys[mode]}); },
    reset() { store({...defaultKeys}); },
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };
}

let storage;
try { storage = globalThis.window?.localStorage; } catch { /* trình duyệt chặn lưu trữ */ }
export const keyBindings = createKeyBindings(storage);

// Mọi <kbd data-key-for="..."> trong trang hiện đúng phím đang gán.
export function showKeyLabels(root) {
  for (const key of root.querySelectorAll('[data-key-for]')) {
    const label = keyBindings.label(key.dataset.keyFor);
    if (key.textContent !== label) key.textContent = label;
    const button = key.closest('button[aria-keyshortcuts]');
    if (button) button.setAttribute('aria-keyshortcuts', label);
  }
}
