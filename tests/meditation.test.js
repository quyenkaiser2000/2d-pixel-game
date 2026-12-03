import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createMeditation} from '../src/skills/meditation.js';

function situation(send=()=>undefined) {
  const hero={hp:30,qi:5,player:{stats:{maxHp:100,maxQi:60}}};
  let time=0, status;
  const meditation=createMeditation(hero,{
    canAct:()=>true,
    send,
    showStatus:text=>{status=text;},
    idleTitle:()=> 'Võ quán',
    now:()=>time
  });
  return {hero,meditation,wait:ms=>{time+=ms;},status:()=>status};
}

test('Ngồi thiền sau đúng 5 giây ngoài giao tranh và hồi theo thời gian đã trôi', () => {
  const {hero,meditation,wait,status}=situation();
  meditation.markCombat();
  wait(4999);
  assert.equal(meditation.start(),false);
  assert.match(status(),/1 giây/);
  wait(1);
  assert.equal(meditation.start(),true);
  meditation.update(2);
  assert.equal(hero.hp,54);
  assert.equal(hero.qi,35);
  meditation.update(20);
  assert.equal(hero.hp,100);
  assert.equal(hero.qi,60);
  meditation.markCombat();
  assert.equal(hero.meditating,false);
  assert.equal(meditation.start(),false);
});

test('Thiền online đợi máy chủ chấp nhận, rồi bù Chân khí nếu tab đã ẩn', () => {
  const commands=[];
  const {hero,meditation}=situation(active=>{commands.push(active); return commands.length;});
  assert.equal(meditation.start(),true);
  meditation.update(2);
  assert.equal(hero.qi,5);
  meditation.acknowledge(true,1);
  assert.equal(hero.qi,35);
  meditation.update(1);
  assert.equal(hero.hp,30);
  assert.equal(hero.qi,50);
  meditation.acknowledge(false);
  assert.equal(hero.meditating,false);
  assert.deepEqual(commands,[true]);

  assert.equal(meditation.start(),true);
  meditation.acknowledge(false,2,3000);
  assert.equal(hero.meditating,false);
  assert.equal(hero.qi,50);
});

test('Đếm ngược ngồi thiền giảm theo thời gian và về 0 sau 5 giây giao tranh', () => {
  const {hero,meditation,wait}=situation();
  assert.equal(meditation.remaining(),0);
  meditation.markCombat();
  assert.equal(meditation.remaining(),5);
  wait(1500);
  assert.equal(meditation.remaining(),3.5);
  wait(4000);
  assert.equal(meditation.remaining(),0);
  assert.equal(meditation.start(),true);
  assert.equal(hero.meditating,true);
});
