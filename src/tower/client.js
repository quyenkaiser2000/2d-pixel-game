import {restorePlayer,snapshotPlayer} from '../characters/player-save.js';
import {playerCharacter} from '../characters/player.js';
import {createTowerPanel} from '../ui/tower.js';
import {applyTower,getTower,grantTowerRewards,weekKey,weeklyChallenge} from './progress.js';
import {loadWolfArt} from './wolf-art.js';
import {hasGuardianSheet,loadGuardianArt} from './guardian-art.js';
import {createTowerSession} from './arena.js';
import {createTowerAudio} from './boss-sound.js';

const fail=message=>({ok:false,message});
export function createTowerClient({player,online,presence,accounts,saveGuest,openDialog,sessionOptions,enter,leave,announce,
  mapTransition,returnMapName}){
  let serial=0,run,viewing,writing=false,leaving=false,lastUpdate=0;
  const requests=new Map();
  const panel=createTowerPanel({player,openDialog,onRefresh:refresh,onStart:start,onAction:action,onExit:exit});
  function request(command){
    if(!online) return Promise.resolve(applyTower(player,command));
    const request=++serial;
    return new Promise(resolve=>{
      const complete=result=>{
        clearTimeout(timer);
        requests.delete(request);
        resolve(result);
      };
      const timer=setTimeout(()=>complete(fail('Máy chủ chưa phản hồi. Hãy thử lại.')),12000);
      requests.set(request,complete);
      if(!presence.sendTower({t:'tower',command,request})) complete(fail('Đang kết nối với máy chủ, hãy thử lại.'));
    });
  }
  function apply(result,write=false){
    if(result.board) player.towerBoard=result.board;
    if(online){
      if(write && result.ok){
        getTower(player);
        grantTowerRewards(player,result.rewards??[]);
        accounts.acceptTower(result.revision);
      }
      if(result.tower) player.tower=result.tower;
    } else if(write && result.ok) saveGuest();
    if(result.ok) lastUpdate=Date.now();
    return result;
  }
  function refresh(){
    if(run || writing) return;
    viewing??=request({type:'view'}).then(result=>apply(result)).finally(()=>{viewing=undefined;});
    return viewing;
  }
  async function action(command){
    if(writing || leaving || (run && !(run.settled && command.type==='start'))) return fail('Đang xử lý lượt khiêu chiến.');
    writing=true;
    try{
      await viewing;
      if(online && !await accounts.saveNow()) return fail('Chưa lưu được nhân vật.');
      const result=await request({...command,revision:accounts.towerRevision()});
      return apply(result,command.type!=='start');
    }finally{writing=false;}
  }
  async function exit(){
    if(!run || leaving || (run.finished && !run.settled)) return;
    leaving=true;
    const covered=mapTransition.startTimed(returnMapName(),'Đang rời Thông Thiên Tháp…');
    try{
      if(online && !run.settled) presence.sendTower({t:'tower-input',runId:run.runId,leave:true});
      run.session.dispose();
      panel.close();
      await covered;
      run=undefined;
      leave();
    }finally{
      leaving=false;
      mapTransition.finish(true);
    }
  }
  function result(won,ms,data){
    if(!run || run.finished || leaving) return;
    const {floor,weekly}=run;
    run.finished=true;
    apply(data,won);
    run.session.finish(won,()=>{
      run.settled=true;
      panel.refresh(data);
      panel.result({floor,weekly,won,ms,rewards:data.rewards,reason:data.message});
    });
  }
  async function start(floor,weekly){
    const covered=mapTransition.startTimed('Thông Thiên Tháp','Đang chuẩn bị tầng '+floor+'…');
    let accepted;
    try{
      accepted=await startDuel(floor,weekly,covered);
      return accepted;
    }finally{
      mapTransition.finish(Boolean(accepted?.ok));
    }
  }
  async function startDuel(floor,weekly,covered){
    const audio=createTowerAudio();
    audio.start();
    const startAt=Date.now(),week=weekKey(startAt);
    // Load before the server starts its clock, including direct retries and weekly rotations.
    const guardian=weekly?weeklyChallenge(startAt).order[floor-1]:floor;
    let wolfArt,guardianArt,accepted;
    try {
      if(guardian===1) wolfArt=await loadWolfArt();
      if(hasGuardianSheet(guardian)) guardianArt=await loadGuardianArt(guardian);
      await covered;
      accepted=await action({type:'start',floor,weekly,week});
    } catch(error) {
      audio.dispose();
      throw error;
    }
    if(!accepted.ok){audio.dispose();return accepted;}
    const {runId,now,snapshot}=accepted;
    try{
      const {player:actor}=restorePlayer(snapshotPlayer(player),undefined,{character:playerCharacter(player)});
      actor.name=player.name;
      const session=createTowerSession(actor,{...sessionOptions(),audio,panel,floor,weekly,now,wolfArt,guardianArt,
        send:online?input=>presence.sendTower({t:'tower-input',runId,...input}):undefined,
        onFinish(won,ms,reason){
          const data=won?applyTower(player,{type:'clear',floor,weekly,week,ms}):fail(reason);
          result(data.ok,ms,data);
        }
      });
      if(snapshot) session.accept(snapshot);
      run?.session.dispose();
      run={runId,floor,weekly,session};
      panel.close();
      enter(session);
      session.start();
      return accepted;
    }catch(error){
      audio.dispose();
      if(online) presence.sendTower({t:'tower-input',runId,leave:true});
      if(run?.session && !run.settled){
        run.session.dispose();
        run=undefined;
        leave();
      }
      console.error(error);
      if(!panel.isOpen()) panel.open(weekly?'weekly':'climb');
      return fail('Không tải được đấu trường.');
    }
  }
  presence.onTower=data=>{
    if(data.t==='tower-disconnected'){
      const error=fail('Mất kết nối. Tiến độ trước lượt này vẫn được giữ.');
      for(const complete of requests.values()) complete(error);
      if(run) result(false,undefined,error);
      lastUpdate=0;
    }else if(data.t==='tower-reply'){
      const done=requests.get(data.request);
      if(done) done(data.result);
      else if(data.result?.runId) presence.sendTower({t:'tower-input',runId:data.result.runId,leave:true});
    }else if(data.t==='tower-news'){
      announce(data);
      lastUpdate=0;
    }else if(run && !run.finished && !leaving && run.runId===data.runId){
      if(data.t==='tower-frame') run.session.accept(data.snapshot);
      if(data.t==='tower-result') result(data.won,data.ms,data.result);
    }
  };
  let nextRefresh=0;
  return {
    get active(){return Boolean(run);},
    isOpen:()=>leaving || panel.isOpen(),previewingGuardian:panel.previewingGuardian,exit,
    update(){
      const now=Date.now();
      if(now<nextRefresh || now-lastUpdate<60000 || run || writing || viewing) return;
      nextRefresh=now+2500;
      void refresh()?.then(data=>{if(data.ok) panel.refresh(data);});
    },
    open(item){
      if(run || panel.isOpen()) return;
      if(!item.rank) return panel.open(item.shop?'shop':'climb');
      const entry=player.towerBoard?.permanent?.[item.rank-1];
      if(entry) panel.inspect(entry);
      else panel.open('rank');
    }
  };
}
