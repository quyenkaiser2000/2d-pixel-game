import {randomUUID} from 'node:crypto';
import {restorePlayer} from '../src/characters/player-save.js';
import {createTowerDuel} from '../src/tower/duel.js';
import {towerTimeLimit,weekKey} from '../src/tower/progress.js';
import {towerKeeper} from '../src/tower/site.js';
import {createShadowTrial} from '../src/tower/shadow.js';
import {createStoryDuel,storyFailure,storyScenes} from '../src/story/scenes.js';
import {playerCharacter} from '../src/characters/player.js';
import {fieldPeaceMs} from '../src/characters/field-supplies.js';
import {relicCounter} from '../src/maps/harvest-sites.js';
import {retreatMapId} from '../src/maps/cultivation-retreat.js';
import {clearElements} from './five-elements.mjs';

const allowed=new Set(['start','view','buy','equip','claim','trial-open','trial','heart','story']);
const failure=message=>({ok:false,message});
// Ra khỏi cảnh truyện là trở lại bản đồ có đánh nhau: có vài giây để định thần.
const returnGraceMs=3000;
const secondsOf=duel=>duel.limit??towerTimeLimit/1000;
export function createTowerRooms({players,send,store,resetWorldSkills,createTrial=createShadowTrial}) {
  const rooms=new Map(),busy=new Set();
  function resetSkills(player) {
    clearElements(player);
    player.elementCooldowns?.delete(player.accountId);
    player.elementReadyAt=undefined;
    resetWorldSkills?.(player);
  }
  function drop(ws) {
    const room=rooms.get(ws);
    if(!room) return;
    rooms.delete(ws);
    resetSkills(room.player);
    if(room.scene) room.player.safeUntil=Date.now()+returnGraceMs;
  }
  const atGate=p=>p.map==='tong-mon' && p.state && p.health.hp>0 && !p.craneFlight &&
    Math.hypot(p.state.x-towerKeeper.x,p.state.y-towerKeeper.y)<=110;

  // Truyền thừa mở tại Tàng Vân Các.
  const atLibrary=p=>p.map===relicCounter.map && p.state && p.health.hp>0 && !p.craneFlight &&
    Math.hypot(p.state.x-relicCounter.x,p.state.y-relicCounter.y)<=110;

  // Tâm Ma chỉ hiện khi đang ở Linh Trì.
  const atPool=p=>p.map===retreatMapId && p.state && p.health.hp>0 && !p.craneFlight;

  // Cảnh truyện vào từ một chỗ trên bản đồ chung. Đang giao tranh thì chưa vào được, để không ai trốn vào đây.
  function sceneRefusal(p,scene,now){
    const place=Object.hasOwn(storyScenes,scene ?? '') && storyScenes[scene].place;
    if(!place) return 'Yêu cầu không hợp lệ.';
    if(p.map!==place.map || !p.state || !(p.health.hp>0) || p.craneFlight ||
      Math.hypot(p.state.x-place.x,p.state.y-place.y)>110) return 'Hãy đến gần chỗ đó rồi thử lại.';
    if(now-(p.health.lastCombatAt??0)<fieldPeaceMs) return 'Hãy rời giao tranh trước khi vào.';
  }

  async function request(ws,player,{request,command},now){
    const reply=result=>send(ws,{t:'tower-reply',request,result});
    const id=player.accountId;
    if(!store || id==null || !allowed.has(command?.type)) return reply(failure('Yêu cầu không hợp lệ.'));
    if(busy.has(id) || rooms.has(ws)) return reply(failure('Đang xử lý lượt khiêu chiến.'));
    if(command.type==='start' && !atGate(player)) return reply(failure('Hãy đến gần Thủ Tháp Chân Nhân.'));
    if(command.type==='trial' && !atLibrary(player)) return reply(failure('Hãy đến Tàng Vân Các.'));
    if(command.type==='heart' && !atPool(player)) return reply(failure('Hãy đến Linh Trì để đối diện Tâm Ma.'));
    const refusal=command.type==='story' && sceneRefusal(player,command.scene,now);
    if(refusal) return reply(failure(refusal));
    if(command.type!=='view' && [...rooms.values()].some(room=>room.id===id))
      return reply(failure('Bạn đang khiêu chiến ở một phiên khác.'));
    busy.add(id);
    try {
      const {type,floor,weekly=false,slot,id:item,revision,week,rank,scene}=command;
      const {progress,...result}=await store(id,{type,floor,weekly,slot,id:item,revision,week,rank,scene},now);
      if(players.get(ws)!==player) return;
      if(result.ok && result.tower) player.adornment=result.tower.equipped;
      if(result.ok && (type==='trial' || type==='heart')) {
        const heart=type==='heart';
        if(heart ? !atPool(player) : !atLibrary(player)) return reply(failure(heart?'Bạn đã rời Linh Trì.':'Bạn đã rời Tàng Vân Các.'));
        const {player:hero}=restorePlayer(progress,undefined,{character:playerCharacter(player)});
        const duel=createTrial(hero,{rank:result.rank??rank,heart,now,accountId:id});
        const runId=randomUUID();
        resetSkills(player);
        rooms.set(ws,{id,runId,duel,trial:rank,heart,last:Date.now(),player});
        Object.assign(result,{runId,now,snapshot:duel.snapshot()});
      }
      if(result.ok && type==='story') {
        const moved=sceneRefusal(player,scene,Date.now());
        if(moved) return reply(failure(moved));
        const {player:hero}=restorePlayer(progress,undefined,{character:playerCharacter(player)});
        const duel=createStoryDuel(hero,{scene,now,accountId:id});
        const runId=randomUUID();
        resetSkills(player);
        // Nhân vật ngoài đầm đứng yên trong lúc này: không ai và không quái nào đánh được.
        player.safeUntil=now+(secondsOf(duel)+120)*1000;
        rooms.set(ws,{id,runId,duel,scene,startedAt:now,last:Date.now(),player});
        Object.assign(result,{runId,now,snapshot:duel.snapshot()});
      }
      if(result.ok && type==='start'){
        if(!atGate(player)) return reply(failure('Bạn đã rời cổng tháp.'));
        const {player:hero}=restorePlayer(progress);
        const duel=createTowerDuel(hero,{floor,weekly,now,accountId:id});
        const runId=randomUUID();
        resetSkills(player);
        rooms.set(ws,{id,runId,duel,floor,weekly,week:weekKey(now),last:Date.now(),player});
        Object.assign(result,{runId,now,snapshot:duel.snapshot()});
      }
      reply(result);
    } catch(error) {
      console.error('Không thể mở Thông Thiên Tháp',error);
      reply(failure('Không thể kết nối với Thông Thiên Tháp.'));
    } finally {busy.delete(id);}
  }
  function input(ws,msg,now){
    const room=rooms.get(ws);
    if(!room || room.runId!==msg.runId || room.finished) return;
    room.player.lastReceivedAt=now;
    if(msg.leave===true) {drop(ws);return;}
    room.duel.receive(msg);
  }
  async function finish(ws,room,now,reason){
    room.finished=true;
    const {duel,runId,weekly,floor,week,player,id,scene,startedAt}=room;
    const ms=Math.min(secondsOf(duel)*1000,Math.max(1,Math.round(duel.elapsed()*1000)));
    let result={ok:false,message:reason};
    try{
      if(!reason && duel.state().won && room.trial) {
        const {progress,...data}=await store(id,{type:room.heart?'heart-win':'trial-win',rank:room.trial},now);
        result=data;
      } else if(!reason && duel.state().won && scene) {
        const {progress,...data}=await store(id,{type:'story-win',scene,runId,startedAt},now);
        result=data;
      } else if(!reason && duel.state().won) {
        const {progress,...data}=await store(id,{type:'clear',weekly,floor,ms,week},now);
        result=data;
        if(data.ok) player.adornment=data.tower.equipped;
        if(data.record) for(const socket of players.keys()) {
          send(socket,{t:'tower-news',name:player.name,floor,weekly,ms});
        }
      }
    }catch(error){
      console.error('Lỗi lưu điểm Thông Thiên Tháp',error);
      result=failure(scene?'Chưa lưu được kết quả. Hãy thử lại.':'Không lưu được thành tích. Vui lòng kiểm tra lại bảng xếp hạng.');
    }finally{
      if(rooms.get(ws)===room) drop(ws);
    }
    send(ws,{t:'tower-result',runId,won:result.ok,ms,result});
  }
  function tick(now){
    for(const [ws,room] of rooms){
      if(room.finished) continue;
      const {duel,runId}=room;
      if(players.get(ws)!==room.player || ws.readyState!==ws.OPEN) {drop(ws);continue;}
      try{
        const dt=(now-room.last)/1000;
        if(dt<=0) continue;
        room.last=now;
        if(dt>3) {void finish(ws,room,now,'Kết nối bị gián đoạn. Hãy thử lại.');continue;}
        duel.advance(dt);
        const story=storyScenes[room.scene];
        if(duel.state().won || duel.state().lost || !duel.hero.hp || duel.elapsed()>=secondsOf(duel)) {
          // Deliver the decisive hit (including HP and lotus effects) before
          // settling rewards. Never skip this frame due to backpressure.
          send(ws,{t:'tower-frame',runId,snapshot:duel.snapshot()});
          void finish(ws,room,now,duel.state().won?'':story?storyFailure(story,duel.hero,duel.state()):duel.hero.hp?'Đã hết 180 giây.':'Bạn đã bị đánh bại.');
        } else if(ws.bufferedAmount<65536) send(ws,{t:'tower-frame',runId,snapshot:duel.snapshot()});
      }catch(error){
        console.error('Lỗi phòng Thông Thiên Tháp',error);
        void finish(ws,room,now,'Lượt khiêu chiến bị gián đoạn.');
      }
    }
  }
  return {request,input,tick,active:ws=>rooms.has(ws),drop};
}
