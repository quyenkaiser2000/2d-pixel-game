import {restorePlayer,snapshotPlayer} from '../characters/player-save.js';
import {playerCharacter} from '../characters/player.js';
import {createTowerPanel} from '../ui/tower.js';
import {applyTower,getTower,grantTowerRewards,weekKey,weeklyChallenge} from './progress.js';
import {loadWolfArt} from './wolf-art.js';
import {hasGuardianSheet,loadGuardianArt} from './guardian-art.js';
import {createTowerSession} from './arena.js';
import {createShadowSession} from './shadow-session.js';
import {domainGrades,openDomainTrial,tuyetHocJourney,winDomainTrial,domainTrial} from '../skills/tuyet-hoc.js';
import {daoCoOf,heartTrial,winHeartTrial} from '../characters/dao-co.js';
import {createTowerAudio} from './boss-sound.js';

const fail=message=>({ok:false,message});
export function createTowerClient({player,online,presence,accounts,saveGuest,openDialog,sessionOptions,enter,leave,announce,
  mapTransition,returnMapName,onTrialChange}){
  let serial=0,run,viewing,writing=false,leaving=false,lastUpdate=0;
  const requests=new Map();
  const panel=createTowerPanel({player,openDialog,onRefresh:refresh,onStart:start,onAction:action,onExit:exit});
  function request(command){
    if(!online) return Promise.resolve(/^(trial|heart)/.test(command.type)?localTrial(command):applyTower(player,command));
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
  // Chơi một mình: trình duyệt tự giữ bí tịch và bậc.
  function localTrial({type,rank}){
    if(type.startsWith('heart')){
      const trial=heartTrial(player);
      if(trial?.level!==rank || type==='heart-win' && !winHeartTrial(player,rank)) return fail('Hiện không có Tâm Ma cần vượt qua.');
      return {ok:true,rank:trial.rank,daoCo:daoCoOf(player)};
    }
    if(type==='trial-open') return openDomainTrial(player)?{ok:true}:fail('Chưa đủ tàn quyển.');
    if(type==='trial-win') return winDomainTrial(player,rank)?{ok:true}:fail('Trận truyền thừa này không còn hiệu lực.');
    const trial=domainTrial(player);
    return trial?.ready && trial.rank===rank?{ok:true}:fail('Chưa đủ điều kiện vào truyền thừa.');
  }
  function applyTrial(result,opened){
    if(!result.ok) return result;
    if(online){
      if(opened) player.equipment.materials['tan-quyen-kiem-vuc']-=opened;
      if(result.arts) (player.journeys??={})[tuyetHocJourney]=result.arts;
      if(result.daoCo) player.cultivation.initiation.daoCo=result.daoCo;
      if(result.arts?.['kiem-vuc']) player.skillBook.learn('kiem-vuc',player.tier);
      accounts.acceptTower(result.revision);
    } else saveGuest();
    onTrialChange?.();
    return result;
  }
  async function guarded(work){
    if(writing || leaving) return fail('Đang xử lý. Hãy đợi một chút.');
    writing=true;
    try{
      await viewing;
      if(online && !await accounts.saveNow()) return fail('Chưa lưu được nhân vật.');
      return await work();
    }finally{writing=false;}
  }
  const openTrial=()=>{
    const cost=domainTrial(player)?.scrolls;
    return guarded(async()=>applyTrial(await request({type:'trial-open'}),cost));
  };
  // heart: rank là bậc Trúc Cơ sắp lên, không phải bậc Kiếm Vực.
  async function startTrial(rank,heart=false){
    if(run && !run.settled) return fail('Đang khiêu chiến.');
    const covered=mapTransition.startTimed(heart?'Tâm Ma':'Truyền thừa Kiếm Vực',heart?'Tâm Ma đang thành hình…':'Kiếm Ảnh đang ngưng tụ…');
    const audio=createTowerAudio();
    let accepted;
    try{
      audio.start();
      const court=await loadGuardianArt(5);
      await covered;
      accepted=await guarded(()=>request({type:heart?'heart':'trial',rank}));
      if(!accepted.ok) return accepted;
      const {runId,now,snapshot}=accepted;
      const {player:copy}=restorePlayer(snapshotPlayer(player),undefined,{character:playerCharacter(player)});
      copy.name=player.name;
      const session=createShadowSession(copy,{...sessionOptions(),audio,panel,rank:accepted.rank??rank,heart,now,court,
        send:online?input=>presence.sendTower({t:'tower-input',runId,...input}):undefined,
        onFinish(won,ms,reason){ void finishTrial(won,ms,won?localTrial({type:heart?'heart-win':'trial-win',rank}):fail(reason)); }
      });
      if(snapshot) session.accept(snapshot);
      run?.session.dispose();
      run={runId,trial:rank,heart,session};
      panel.close();
      enter(session,{auto:false,title:heart?'Tâm Ma':'Truyền thừa Kiếm Vực'});
      session.start();
      return accepted;
    }catch(error){
      console.error(error);
      if(online && accepted?.runId) presence.sendTower({t:'tower-input',runId:accepted.runId,leave:true});
      return fail(heart?'Không vào được tâm cảnh.':'Không mở được truyền thừa.');
    }finally{
      if(!accepted?.ok) audio.dispose();
      mapTransition.finish(Boolean(accepted?.ok));
    }
  }
  function finishTrial(won,ms,data){
    if(!run || run.finished || leaving) return;
    const {trial:rank,heart}=run;
    run.finished=true;
    if(won) applyTrial(data);
    run.session.finish(won && data.ok,()=>{
      run.settled=true;
      panel.result({trial:rank,heart,grade:domainGrades[rank-1]?.name,won:won && data.ok,ms,reason:data.message,retry(){
        panel.close();
        void startTrial(rank,heart);
      }});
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
    const covered=mapTransition.startTimed(returnMapName(),run.heart?'Đang rời tâm cảnh…':run.trial?'Đang rời truyền thừa…':'Đang rời Thông Thiên Tháp…');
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
    if(run?.trial) return finishTrial(won,ms,data);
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
    isOpen:()=>leaving || panel.isOpen(),previewingGuardian:panel.previewingGuardian,exit,openTrial,startTrial,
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
