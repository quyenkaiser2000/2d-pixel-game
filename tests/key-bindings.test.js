import test from 'node:test';
import assert from 'node:assert/strict';
import {createKeyBindings, defaultKeys, keyActions, keyBindings, suggestedKeys} from '../src/engine/key-bindings.js';
import {createInput} from '../src/engine/input.js';

const memory = () => { const data = new Map(); return {getItem:key => data.get(key) ?? null, setItem:(key, value) => data.set(key, value)}; };

test('Mặc định giữ nguyên phím cũ, J vẫn chém', () => {
  const keys = createKeyBindings(memory());
  assert.deepEqual(['Digit1','KeyJ','Digit8','Digit9','KeyQ','KeyE','KeyV','KeyG','KeyZ'].map(keys.actionFor),
    ['slot1','slot1','slot8','artifact','target','interact','meditate','support',undefined]);
});

test('Trùng phím thì hai thao tác đổi cho nhau, mỗi kiểu điều khiển lưu riêng', () => {
  const store = memory(), keys = createKeyBindings(store);
  assert.equal(keys.assign('slot2','KeyW').ok, false);
  assert.equal(keys.assign('slot2','F5').ok, false);
  assert.deepEqual(keys.assign('slot2','KeyQ'), {ok:true, swapped:'target'});
  assert.equal(keys.actionFor('Digit2'), 'target');
  keys.setMode('mouse');
  assert.equal(keys.actionFor('KeyQ'), 'target');
  assert.ok(keys.assign('slot3','KeyW').ok);
  const again = createKeyBindings(store);
  assert.equal(again.actionFor('KeyQ'), 'slot2');
  again.setMode('mouse');
  assert.equal(again.actionFor('KeyW'), 'slot3');
  again.reset();
  assert.equal(again.actionFor('KeyW'), undefined);
});

test('Bộ gợi ý không trùng phím; dữ liệu lưu hỏng thì về mặc định', () => {
  for (const set of [defaultKeys, suggestedKeys.mouse, suggestedKeys.keyboard]) {
    assert.equal(Object.keys(set).length, keyActions.length);
    assert.equal(new Set(Object.values(set)).size, keyActions.length);
  }
  for (const text of ['{', '{"mouse":{"slot1":"KeyA"}}', JSON.stringify({keyboard:suggestedKeys.mouse})]) {
    const keys = createKeyBindings({getItem:() => text, setItem(){}});
    assert.equal(keys.actionFor('Digit1'), 'slot1');
  }
});

test('Đi bằng chuột thì QWER ASD tung chiêu, đi bằng bàn phím thì WASD vẫn là di chuyển', t => {
  const listeners = {}, saved = globalThis.window;
  globalThis.window = {addEventListener:(type, fn) => { listeners[type] = fn; }};
  t.after(() => { globalThis.window = saved; keyBindings.setMode('mouse'); keyBindings.reset(); keyBindings.setMode('keyboard'); });
  const control = {addEventListener(){}}, calls = [];
  const input = createInput({dashButton:control, jumpButton:control, meditateButton:control, skillBar:control, primarySkillButton:control, pad:[]}, {
    canMoveWithKeys:() => keyBindings.mode() !== 'mouse', blur(){},
    useSkill:slot => calls.push(slot), castArtifact:() => calls.push('artifact'), target:() => calls.push('target')
  });
  const press = (code, repeat = false) => listeners.keydown({code, repeat, preventDefault(){}});
  press('KeyW');
  assert.deepEqual([calls, input.axes()], [[], {x:0, y:-1}]);
  input.clear();
  keyBindings.setMode('mouse');
  keyBindings.useSuggested();
  for (const code of ['KeyQ','KeyW','KeyA','KeyF','KeyC','KeyT']) { press(code); press(code, true); }
  assert.deepEqual(calls, [1, 2, 5, 8, 'artifact', 'target']);
  assert.deepEqual(input.axes(), {x:0, y:0});
  press('ArrowUp');
  assert.deepEqual(input.axes(), {x:0, y:0});
});
