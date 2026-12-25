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
import {chapterOneKey} from '../quests/chapter-one.js';
import {comprehensionJourney} from '../skills/comprehension.js';
import {encounterJourney,encounterState} from '../quests/encounters.js';
import {createStorySession,loadStoryArt} from '../story/session.js';
import {drawSwordWill,dykeGround} from '../story/dyke-court.js';
import {drawLedgerCourt,drawSealAura} from '../story/ledger-court.js';
import {entryRefusal,openOmens,storyRefusal,storyScenes,winStory} from '../story/scenes.js';
import {createTowerAudio} from './boss-sound.js';

const fail=message=>({ok:false,message});
// Vỏ của kiếm tu trong từng cảnh đấu tay đôi.
const duelGuise=(spec,art,{title,label,limitText,lostText,texts,foe}=spec)=>({name:foe.name,title,label,limitText,lostText,leaveNote:texts.leaveNote,
  ...spec.art==='dyke'?{tint:'#27506b',depth:.5,ink:'#a9dcff',ground:dykeGround(art),aura:drawSwordWill}
    :{tint:'#15131c',depth:.8,ink:'#ff9a84',ground:drawLedgerCourt,aura:drawSealAura}});
export function createTowerClient({player,online,presence,accounts,saveGuest,openDialog,sessionOptions,enter,leave,announce,
  mapTransition,returnMapName,onTrialChange,onStory,renewEncounters}){
  let serial=0,run,viewing,writing=false,leaving=false,lastUpdate=0;
  // Đồ rơi trong cảnh truyện: nhận vào túi sau khi đã trở ra bản đồ.
  let found=[];
  const requests=new Map();
  const panel=createTowerPanel({player,openDialog,onRefresh:refresh,onStart:start,onAction:action,onExit:exit});
  function request(command){
    if(!online) return Promise.resolve(command.type==='story'?localStory(command.scene):/^(trial|heart)/.test(command.type)?localTrial(command):applyTower(player,command));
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
  // Chơi một mình: chỉ ghi phần truyện. Đồ rơi và cảm ngộ cần có tài khoản. startedAt: có khi đã thắng, là lúc vào trận.
  function localStory(scene,startedAt){
    const refusal=startedAt?storyRefusal(player,scene):entryRefusal(player,scene,Date.now());
    if(refusal) return {...fail(refusal),closed:true};
    return startedAt?{ok:true,first:winStory(player,scene,startedAt)}:{ok:true};
  }
  function applyStory({ok,chapter,study,encounters,revision,loot}){
    if(!ok) return;
    if(online && chapter){
      const journeys=player.journeys??={};
      journeys[chapterOneKey]=chapter;
      if(study) journeys[comprehensionJourney]=study;
      if(encounters) journeys[encounterJourney]=encounters;
      accounts.acceptTower(revision);
    } else if(!online) saveGuest();
    if(loot?.gifts.length) found.push(loot);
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
  // Trận riêng của một cơ duyên: cùng phòng và cùng đường truyền với tháp, chỉ khác luật và hình.
  async function startStory(scene){
    const spec=storyScenes[scene];
    if(run && !run.settled) return fail('Đang khiêu chiến.');
    const covered=mapTransition.startTimed(spec.title,spec.entering);
    const audio=createTowerAudio();
    let accepted;
    try{
      audio.start();
      const art=await loadStoryArt(scene);
      await covered;
      const startedAt=Date.now();
      accepted=await guarded(()=>request({type:'story',scene}));
      if(!accepted.ok){
        // Vừa sang ngày mới hoặc nơi này đã qua: bản rút đang giữ là bản cũ.
        if(accepted.closed) renewEncounters();
        return accepted;
      }
      const {runId,now,snapshot}=accepted;
      const {player:copy}=restorePlayer(snapshotPlayer(player),undefined,{character:playerCharacter(player)});
      copy.name=player.name;
      const setup={...sessionOptions(),audio,panel,now,
        send:online?input=>presence.sendTower({t:'tower-input',runId,...input}):undefined,
        onFinish(won,ms,reason){ finishStory(won,ms,won?localStory(scene,startedAt):fail(reason)); }};
      // Cảnh đấu tay đôi với kiếm tu dùng phiên đấu bóng, các cảnh khác dùng phiên cốt truyện.
      const session=spec.foe?createShadowSession(copy,{...setup,rank:1,heart:true,force:spec.foe.force(copy),vigor:spec.foe.vigor(copy),foe:duelGuise(spec,art)})
        :createStorySession(copy,{...setup,scene,art});
      if(snapshot) session.accept(snapshot);
      run?.session.dispose();
      run={runId,story:scene,session};
      panel.close();
      enter(session,{auto:false,title:spec.title,mode:'story'});
      session.start();
      return accepted;
    }catch(error){
      console.error(error);
      if(online && accepted?.runId) presence.sendTower({t:'tower-input',runId:accepted.runId,leave:true});
      return fail('Chưa vào được. Hãy thử lại.');
    }finally{
      if(!accepted?.ok) audio.dispose();
      mapTransition.finish(Boolean(accepted?.ok));
    }
  }
  function finishStory(won,ms,data){
    if(!run || run.finished || leaving) return;
    const {story:scene}=run;
    run.finished=true;
    if(won) applyStory(data);
    const passed=won && data.ok;
    run.session.finish(passed,()=>{
      run.settled=true;
      showStory(scene,{won:passed,ms,reason:data.message,closed:data.closed,loot:data.loot,first:data.first,insight:data.insight});
    });
  }
  function showStory(scene,outcome){
    const gone=outcome.won && encounterState(player,storyScenes[scene].loot)==='done';
    panel.result({...outcome,story:scene,solo:!online,left:gone?openOmens(player).map(({region})=>region):undefined,retry(){
      panel.close();
      void startStory(scene).then(reply=>{ if(!reply.ok) showStory(scene,{won:false,reason:reply.message,closed:reply.closed}); });
    }});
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
    const covered=mapTransition.startTimed(returnMapName(),run.story?storyScenes[run.story].leaving:
      run.heart?'Đang rời tâm cảnh…':run.trial?'Đang rời truyền thừa…':'Đang rời Thông Thiên Tháp…');
    try{
      if(online && !run.settled) presence.sendTower({t:'tower-input',runId:run.runId,leave:true});
      run.session.dispose();
      panel.close();
      await covered;
      const {story}=run;
      run=undefined;
      leave();
      if(story) onStory?.(found.splice(0));
    }finally{
      leaving=false;
      mapTransition.finish(true);
    }
  }
  function result(won,ms,data){
    if(run?.trial) return finishTrial(won,ms,data);
    if(run?.story) return finishStory(won,ms,data);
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
    isOpen:()=>leaving || panel.isOpen(),previewingGuardian:panel.previewingGuardian,exit,openTrial,startTrial,startStory,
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
