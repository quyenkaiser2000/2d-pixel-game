import {arenaTurn,newArena} from '../src/characters/spirit-arena.js';
import {randomInt} from 'node:crypto';
import {growth} from '../src/characters/spirit-growth.js';
import {challenge} from '../src/characters/spirit-trials.js';
import {levelOf} from '../src/characters/resonance.js';
import {trainSpirit} from './spirit-training.mjs';

export function spiritAction(player,a,kind,branch,id,now) {
  const duel=['arena','left','right','strike','guard'].includes(id);
  if (!duel && !['start','trial','leave'].includes(id) && !/^move[0-2]$/.test(id)) return trainSpirit(player,a,kind,branch,id);
  const s=growth(a);
  const {name,tier,level,bond,rounds}=challenge(kind,s);
  if (s.trial>=4 || a.tier<tier || levelOf(a)<level || a.bond+s.heart<bond) return {error:'Chưa đủ điều kiện thử luyện.'};
  const save=message=>{a.spirit=s;return {message,gifts:[]};};
  const q=s.quest;
  if (id==='leave') {
    if (!q || q.step===rounds) return {error:'Không có lượt đang chơi.'};
    delete s.quest;
    return save('Đã dừng thử luyện.');
  }
  if (duel) {
    if (q?.step===rounds) return {error:'Đã vượt thử luyện.'};
    if (id!=='arena' && !q?.arena) return {error:'Chưa vào đấu trường.'};
    const arena=id==='arena'?newArena(s.trial):arenaTurn(q,id);
    if (!arena) return {error:'Đã tới mép đấu trường.'};
    if (!arena.hp || (arena.turn>=15 && arena.boss>0)) {
      delete s.quest;
      return save('Thử luyện thất bại. Có thể thử lại miễn phí.');
    }
    if (arena.boss<=0) {
      s.quest={step:rounds,deadline:now,answer:0};
      return save('Chiến thắng! Đã mở đột phá.');
    }
    s.quest={arena,step:0,deadline:now,answer:randomInt(3)};
    return save('Đấu trường · Lượt '+(arena.turn+1)+'/15');
  }
  if (id==='trial') {
    if (q?.step!==rounds) return {error:'Hãy hoàn thành '+name+' trước.'};
    const result=trainSpirit(player,a,kind,branch,id);
    if (!result.error) delete a.spirit.quest;
    return result;
  }
  let step=0;
  if (id!=='start') {
    if (!q || q.arena || q.step>=rounds) return {error:'Hãy bắt đầu thử luyện.'};
    if (now>q.deadline || Number(id.at(-1))!==q.answer) {
      delete s.quest;
      return save('Chưa vượt qua '+name+'. Thử lại miễn phí.');
    }
    step=q.step+1;
  }
  s.quest={step,answer:randomInt(3),deadline:now+12000};
  return save(step===rounds?'Đã vượt '+name+'. Có thể đột phá.':name+' · '+step+'/'+rounds);
}
