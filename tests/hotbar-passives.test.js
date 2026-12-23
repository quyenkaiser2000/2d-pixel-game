import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fiveElements} from '../src/skills/five-elements.js';
import {bindHotbarPassives} from '../src/ui/skill-hotbar.js';

function node() {
  const attributes=new Map();
  return {dataset:{},children:[],hidden:false,textContent:'',style:{setProperty(){}},pops:0,
    setAttribute:(key,value)=>attributes.set(key,value),getAttribute:key=>attributes.get(key),
    append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;},animate(){this.pops++;}};
}

test('Icon Ngũ Hành đếm số hành đã tích, nổ xong thì về không và đếm hồi chiêu',t=>{
  const before=globalThis.document;
  globalThis.document={createElement:node};
  t.after(()=>{globalThis.document=before;});
  const list=node(), render=bindHotbarPassives(list);
  const hero={player:{spiritRoots:{awakened:true,convergenceAwakened:true,rootIds:fiveElements.map(({id})=>id)}}};
  render(hero);
  const [icon]=list.children, counter=icon.children.find(child=>child.className==='hud-convergence-count');
  assert.equal(counter.hidden,true);
  for (let count=1;count<=5;count++) {
    hero.ngCount=count;
    render(hero);
    render(hero);
    assert.deepEqual([counter.hidden,counter.textContent,counter.pops],[false,String(count),count]);
  }
  assert.match(icon.getAttribute('aria-label'),/Đã tích 5\/5/);
  hero.ngCount=0;
  hero.ngCooldownUntil=performance.now()+30_000;
  render(hero);
  assert.equal(counter.hidden,true);
  assert.equal(icon.children.find(child=>child.className==='hud-skill-timer').hidden,false);
});
