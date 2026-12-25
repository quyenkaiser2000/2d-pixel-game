import { addCraftMaterials } from '../../characters/equipment-crafting.js';
import { bagFreeSlots } from '../../characters/equipment.js';
import {directionFromVector} from '../../characters/directions.js';
import { awakeningDuration } from './awakening-art.js';
import {learnIntroCultivation, starterStones} from '../../characters/intro-cultivation.js';
import {acceptChapterWork, canStartAlchemyTraining, chapterOneView, recordChapterOne, rewardText} from '../../quests/chapter-one.js';
import {canEnterRetreat, retreatEntrance, retreatMapId, retreatRequirement} from '../cultivation-retreat.js';
import {orderView} from '../../characters/alchemy-orders.js';
import {pillCount} from '../../characters/alchemy.js';
import {danElder,guides, herbs, interactionRadius, spiritStone, zoneAt} from './layout.js';
import {relicCounterRange} from '../harvest-sites.js';
import {towerKeeper,towerStatues} from '../../tower/site.js';
import {sealContact as seal} from './island-layout.js';
import {astrolabe,moonIslet} from './moon-layout.js';
import {courtAxis,greatGateY,insideCourt,lowerCourt,mainCourt,ritualTablet,upperCourt} from './plaza-layout.js';

const guidance={
  smith:'Đây là Xưởng rèn Vấn Kiếm Phong. Hãy mang nguyên liệu tới khi muốn rèn trang bị.',
  instructor:'Đọc chỉ dẫn ở bảng nhiệm vụ rồi thực hành từng việc tại Tông Môn.',
  escort:'Qua cổng nhỏ rồi men bậc đá. Sơn môn chính ở trên tầng mây.',
  trainer:'Giữ hai phím hướng để chém chéo. Dùng Shift để lướt tới mục tiêu, rồi chém đủ ba cọc.',
  elder:'Tìm ba vị thuốc ở Linh Dược và gặp Thủ các tại Tàng Vân Các để nhận thử luyện của Hộ pháp Trấn Uyên.',
  herbalist:'Ba vị thuốc nằm cạnh các luống khác màu. Tới gần từng cây và nhấn E.',
  librarian:'Ta đã ghi danh cho bạn. Hành lang đá phía tây dẫn về Thiên Môn.',
  warden:'Chém sáng ba trụ đá rồi tới ấn môn để khép khe vực.'
};

const guideIdentity={
  escort:{role:'Sơn Môn'},
  instructor:{speaker:'Giáo tập Nội môn',role:'Thiên Môn Phong'},
  smith:{speaker:'Thợ rèn Tần Thiết',role:'Xưởng rèn · Vấn Kiếm Phong'},
  trainer:{speaker:'Kiếm sư Hứa An',role:'Vấn Kiếm Phong'},
  elder:{speaker:'Trưởng lão Từ Chiếu',role:'Thiên Môn Điện'},
  herbalist:{speaker:'Dược sư Lục Uyển',role:'Linh Dược Các'},
  librarian:{speaker:'Thủ các Kỷ Tàng',role:'Tàng Vân Các'},
  warden:{speaker:'Hộ pháp Yến Thạch',role:'Trấn Uyên'}
};

const lessonSupplies = {
  'lesson-receive-sword': {guide:'trainer', label:'Nhận kiếm tập', reward:'Một kiếm tập', text:'Đây là kiếm tập. Mở Trang bị, chọn kiếm trong túi và bấm Mặc trước khi vào bài Kiếm Khí.'},
  'lesson-smith-supplies': {guide:'smith', label:'Nhận nguyên liệu rèn', reward:'Da Tuyết Lang và Tùng Mộc Chi Tủy',
    text:'Da Tuyết Lang dùng để làm phôi áo giáp, còn Chi Tủy hỗ trợ mẻ rèn. Hãy mở Chế tạo, rèn áo giáp Tùng Mộc rồi mặc lên thử.'}
};

const chapterActions={
  'sect-pill':{guide:'herbalist',label:'Nhận Trúc Cơ Đan',event:'pill',
    text:'Kinh mạch đã ổn định. Hãy dùng viên đan này khi tu vi Viên Mãn đầy.'},
  'sect-drill':{guide:'warden', label:'Trình lại ba trụ', event:'drill',
    text:'Ba cọc đã nhận kiếm khí, ba trụ cũng đã sáng. Hãy trình lại cho ta luồng hàn khí ngươi thấy dưới ấn môn.'},
  'sect-compare':{guide:'herbalist', label:'Đối chứng mẫu băng', event:'compare',
    text:'Đặt mẫu băng lên khay đá. Nếu các thớ băng thật sự quay về đầu nguồn, ta sẽ ghi việc này vào dược án.'},
  'sect-report':{guide:'elder', label:'Báo cáo Băng ngược dòng', event:'report',
    text:'Đặt dấu khắc cạnh ghi chép ở trạm tuần. Ta muốn biết Mạc Tầm đã đánh dấu nơi ấy vì điều gì.'},
  'sect-breath':{guide:'warden', label:'Hỏi cách điều tức', event:'breath',
    text:'Khi hàn khí dội ngược, hãy thả lỏng kinh mạch và giữ hơi thở đều. Giờ ngươi có thể hỏi Thủ các về nét khuyết đã tìm được.'},
  'sect-tablet':{guide:'librarian', label:'Hỏi về lệnh bài tuần tra', event:'tablet',
    text:'Nét khuyết này khớp với trang sổ ghi nửa lệnh bài của đội tuần. Mạc Tầm xin ra suối Rừng Tuyết tìm nó, tới nay chưa về. Người gác suối nói Tuyết Lang Vương vừa kéo đàn tới gốc tùng bên bờ. Mài kiếm cho kỹ rồi hãy ra đó.'},
  'sect-unseal':{guide:'librarian', label:'Mở Lệnh Bài Khuyết', event:'unseal', pill:'giai-han', actionLabel:'Đưa Giải Hàn Đan',
    text:'Viên đan này dược khí còn đậm, đủ để ép hàn khí ra khỏi mặt bài. Đưa đây, ta hơ bài trên khói đan rồi xem nét khắc ở góc khuyết.',
    waiting:'Tấm bài này đúng là của đội tuần, nhưng hàn khí của Lang Vương đã phong kín mặt chữ, chạm tay vào là tê buốt. Phải có Giải Hàn Đan mới mở được. Đan phương ta đã ghi vào Đan Phòng của ngươi, thiếu Băng Tàm Dịch thì tìm ở Bãi Kén Băng.'},
  'sect-ledger':{guide:'librarian', label:'Mở lại sổ trực', event:'ledger', scene:'ledger', actionLabel:'Bước vào mực cảnh', keepsake:'Bản Sao Sổ Lệnh',
    text:'Ta vừa đặt Mảnh Ấn Thật lên trang sổ thì mực chảy ngược, con dấu giả đứng dậy thành một kiếm tu. Nó giữ dòng giao ca bị cạo, ta không lại gần được. Ngươi vào trong đó đánh tan nó đi.'},
  'sect-wind':{guide:'warden', label:'Vào trụ hàn khí', event:'wind', scene:'wind', actionLabel:'Bước qua ấn môn', keepsake:'Hàn khí nhập mạch',
    text:'Muốn lần tiếp theo dấu kẻ sửa sổ thì phải vào nơi lạnh hơn cả Rừng Tuyết. Ta hé ấn môn cho ngươi năm đợt. Đứng giữa hàn khí mà đánh, để khí lạnh đi hết một vòng kinh mạch.'}
};

const chapterWork={
  escort:{event:'gate-errand',label:'Kiểm tra đường Sơn Môn',
    offer:'Sương sớm che mất lối tuần cũ. Khi rảnh, hãy cùng ta xem lại dấu chân dưới cổng và đánh dấu đoạn cần dọn.',
    turnIn:'Ta đã ghi những chỗ đường trơn vào sổ tuần. Hãy xác nhận để ta báo lại với người trực cổng.'},
  trainer:{event:'sword-drill',label:'Luyện ba cọc lần nữa',
    offer:'Chém trúng cả ba cọc trên sân. Đổi hướng giữa các nhát để kiếm khí theo được ý của ngươi.',
    turnIn:'Cả ba cọc đều còn vết kiếm khí mới. Ta đã thấy ngươi giữ được thế kiếm khi đổi hướng.'},
  elder:{event:'court-errand',label:'Kiểm sổ giao ca',
    offer:'Sổ giao ca có một hàng mực nhòe. Hãy cùng ta đối chiếu tên người trực với thẻ tre ở bàn.',
    turnIn:'Tên các đệ tử đã khớp với thẻ tre. Xác nhận bản đối chiếu rồi ta sẽ đóng dấu.'},
  herbalist:{event:'herb-errand',label:'Đối soát khay linh dược',
    offer:'Mấy nhánh linh dược đổi màu sau đêm sương. Giúp ta đối lại từng khay với nhãn đã ghi.',
    turnIn:'Ta đã tách những nhánh ngậm sương ra khỏi khay. Xác nhận bản kê để tránh lẫn thuốc.'},
  librarian:{event:'library-errand',label:'Sao bản sổ trực',
    offer:'Bản sổ trực này sắp mục ở mép giấy. Giúp ta sao lại những dòng còn đọc được trước khi cất vào tàng các.',
    turnIn:'Bản sao đã đủ tên và canh giờ. Hãy giao lại để ta lưu cùng bản gốc.'},
  warden:{event:'watch-errand',label:'Kiểm tra trụ Trấn Uyên',
    offer:'Trụ đá hướng bắc tỏa hàn khí trước hai trụ còn lại. Hãy cùng ta kiểm tra lại ghi chép của ca trước.',
    turnIn:'Thứ tự phát lạnh đã rõ. Xác nhận ghi chép này để người trực sau biết phải nhìn trụ nào trước.'}
};


function workAction(view,npc) {
  const work=chapterWork[npc];
  if(work && view?.availableWork.includes(work.event)) return work;
}

function chapterAction(view,npc) {
  if(!view) return;
  const action=chapterActions[view.step];
  if(action?.guide===npc) return action;
}

export function getJourneyState(player) {
  if(!player) return {herbs:new Set()};
  const journeys=player.journeys ??= {};
  const state=journeys['tong-mon'] ??= {};
  for(const key of ['herbs','trainingHits','runeHits']) {
    if(!(state[key] instanceof Set)) state[key]=new Set(state[key]);
  }
  return state;
}

function restoreHits(targets,hits) {
  for(const index of hits) {
    const target=targets[index];
    if(target && !target.hitCount) target.hitCount=1;
  }
}

function rememberHits(targets,hits) {
  for(let index=0;index<targets.length;index++) {
    if(targets[index].hitCount>0) hits.add(index);
  }
}

export function createJourney(state,hero,hud,training,runes) {
  const {journeyZone,journeyObjective,journeySpeech,interactButton,interactLabel}=hud;
  let speech='', speechTime=0, nearby, story, practice, trackedWork, awakeningAge, sealTouches=0;
  let astrolabeProgress=1;

  const trainingHits=state.trainingHits ??= new Set();
  const runeHits=state.runeHits ??= new Set();
  const atOpening=!trainingHits.size && !runeHits.size &&
    !(state.drilled || state.elder || state.library || state.trialReady || state.warden || state.sealed);
  const needsAwakening=()=>hero.player?.spiritRoots?.awakened===false;
  const requiresAwakening=()=>atOpening && needsAwakening();
  const currentChapter=()=>hero.player?.tier ? chapterOneView(hero.player) : undefined;
  const inReach=(npc,range=interactionRadius)=>Math.hypot(hero.x-npc.x,hero.y-npc.y)<range;
  const atStone=()=>inReach(spiritStone);
  const guideTutorial=()=>currentChapter()?.tutorial;
  const teaching=()=>hero.player?.spiritRoots.awakened && !hero.player.cultivation.initiation.learned;
  restoreHits(training,trainingHits);
  restoreHits(runes,runeHits);
  const sealReady=()=>state.sealed || runeHits.size===runes.length;

  function say(message) {
    speech=message;
    speechTime=5.8;
  }

  function converse(npc,{kind='talk',text,...details},confirm) {
    if(!hud.openQuestDialogue) {
      if(confirm) confirm();
      else say(text);
      return;
    }
    return hud.openQuestDialogue({speaker:npc.name,...guideIdentity[npc.id],portrait:npc.id,kind,text,...details,
      onConfirm:confirm && (()=>{
        if(hero.hp<=0 || !inReach(npc,relicCounterRange)) return;
        confirm();
        update(0);
      })
    });
  }

  function completeChapterAction(event) {
    const result=recordChapterOne(hero.player,event);
    if(result.message) say(result.message);
    if(result.changed && trackedWork===event) trackedWork=undefined;
    if(result.changed) hud.onChapterProgress?.();
  }

  function practiceCount() {
    return training.filter(({hitCount},index)=>(hitCount ?? 0)>practice.hits[index]).length;
  }

  function chapterWorkProgress(id) {
    if(id!=='sword-drill' || !practice || practice.tier!==hero.player.tier.id) return;
    const count=practiceCount();
    return count===3 ? '3/3 cọc · Báo lại Kiếm sư' : `Chém cọc ${count}/3`;
  }

  function actionMarker(view,npc,action) {
    if(!action) return;
    if(action===chapterWork[npc]) {
      if(!view.acceptedWork.includes(action.event)) return '!';
      if(action.event!=='sword-drill' || (practice?.tier===hero.player.tier.id && practiceCount()===3)) return '?';
    } else if(action.event) return '?';
  }

  function chapterInteraction(view,npc) {
    const main=chapterAction(view,npc);
    const work=workAction(view,npc);
    const mainMarker=actionMarker(view,npc,main);
    const workMarker=actionMarker(view,npc,work);
    if(workMarker==='?' && (mainMarker!=='?' || work.event===trackedWork)) return work;
    if(mainMarker) return main;
    return work ?? main;
  }

  function questMarker(npc) {
    if (npc===danElder.id) {
      if (!hero.player?.cultivation?.initiation?.learned || !canStartAlchemyTraining(hero.player)) return;
      const view=orderView(hero.player);
      if (!view.accepted) return '!';
      if (view.jobs.some(job=>job.progress===job.goal)) return '?';
      return;
    }
    if(npc===spiritStone.id && needsAwakening() && awakeningAge===undefined) return '!';
    if(npc===retreatEntrance.id && guideTutorial()?.step==='lesson-retreat-entrance') return '!';
    if((npc==='escort' && needsAwakening() && !state.shownStone) || (npc==='instructor' && teaching())) return '!';
    if(lessonSupplies[currentChapter()?.step]?.guide===npc) return '!';
    if(story) return actionMarker(story,npc,chapterInteraction(story,npc));
    if(requiresAwakening()) return;
    if(npc==='elder' && state.drilled && !state.elder) return '!';
    if(npc==='librarian' && !state.library) return '?';
    if(npc==='warden' && state.trialReady && !state.warden) return '!';
  }

  function objective() {
    if(awakeningAge!==undefined) return 'Đang trải qua lễ thức tỉnh Linh căn';
    if(guideTutorial()?.step!=='intro') return currentChapter()?.objective ?? '';
    if(state.sealed) {
      return story?.objective || 'Đã hoàn thành thử luyện nhập môn';
    }
    if(state.warden) return runeHits.size<3?('Đánh thức ba trụ đá · '+runeHits.size+'/3'):'Chạm ấn môn Trấn Uyên';
    if(state.trialReady) return 'Đến Trấn Uyên gặp Hộ pháp';
    if(state.elder) return 'Linh thảo '+state.herbs.size+'/3 · '+(state.library?'Đã gặp Thủ các':'Gặp Thủ các tại Tàng Vân Các');
    if(state.drilled) return 'Trình diện Trưởng lão ở Thiên Môn Điện';
    if(state.reachedCourt) return hero.y>greatGateY+86 && Math.abs(hero.x-courtAxis)<280
      ? 'Lên quảng trường rồi qua cầu Vấn Kiếm'
      : 'Đến Vấn Kiếm Phong · Chém cọc '+trainingHits.size+'/3';
    if(state.revealed) return 'Qua cổng lớn, lên quảng trường';
    return 'Qua cổng nhỏ và leo bậc đá lên núi';
  }

  function update(dt) {
    if(astrolabeProgress<1) astrolabeProgress=Math.min(1,astrolabeProgress+dt/2.8);
    if(awakeningAge!==undefined) {
      awakeningAge+=dt;
      if(hero.hp<=0) awakeningAge=undefined;
      else if(awakeningAge>=awakeningDuration) {
        awakeningAge=undefined;
        const {spiritRoots:profile}=hero.player;
        hud.onAwakeningResult?.(profile, true);
        hud.onChapterProgress?.();
      }
    }
    const zone=zoneAt(hero.x,hero.y);
    state.reachedCourt ||= zone===moonIslet.name || [mainCourt,upperCourt].some(court=>insideCourt(hero.x,hero.y,court)) ||
      (hero.y<greatGateY-62 && insideCourt(hero.x,hero.y,lowerCourt));
    state.revealed ||= state.reachedCourt || (hero.y<greatGateY+46 && Math.abs(hero.x-courtAxis)<190);
    if(!needsAwakening() && hero.player.cultivation.initiation.learned) {
      const totalHits=trainingHits.size+runeHits.size;
      rememberHits(training,trainingHits);
      rememberHits(runes,runeHits);
      state.drilled ||= trainingHits.size===3;
      if(trainingHits.size+runeHits.size!==totalHits) hud.onChapterProgress?.();
    }
    if(!state.trialReady && state.elder && state.library && state.herbs.size===herbs.length) {
      state.trialReady=true;
      hud.onChapterProgress?.();
      say('Bạn đã đủ điều kiện nhận thử luyện của Hộ pháp Trấn Uyên.');
    }
    const chapter=currentChapter();
    story=chapter?.active ? chapter : undefined;
    if(practice && practice.tier!==hero.player.tier.id) practice=undefined;
    if(trackedWork && !story?.availableWork.includes(trackedWork)) trackedWork=undefined;
    speechTime=Math.max(0,speechTime-dt);
    const candidates=[...guides,danElder,spiritStone,ritualTablet,astrolabe,retreatEntrance,towerKeeper,...towerStatues];
    if(gathersAlchemyHerb()) candidates.push(...herbs);
    else if(state.elder) candidates.push(...herbs.filter(herb=>!state.herbs.has(herb.id)));
    if(!needsAwakening() && (state.warden || sealReady() || currentChapter()?.step==='sect-stability')) candidates.push(seal);
    nearby=undefined;
    let closest=interactionRadius;
    for(const item of candidates) {
      const distance=Math.hypot(item.x-hero.x,item.y-hero.y);
      if(distance>=closest) continue;
      nearby=item;closest=distance;
    }
    const task=objective();
    if(journeyZone.textContent!==zone) journeyZone.textContent=zone;
    if(journeyObjective.textContent!==task) journeyObjective.textContent=task;
    if(journeySpeech.textContent!==speech) journeySpeech.textContent=speech;
    journeySpeech.hidden=speechTime===0;
    interactButton.hidden=!nearby;
    interactButton.toggleAttribute?.('data-tower-hint',nearby===towerKeeper || towerStatues.includes(nearby));
    if(nearby) {
      if(nearby===spiritStone && awakeningAge!==undefined) {
        interactButton.hidden=true;
        return;
      }
      const action=chapterInteraction(story,nearby.id);
      const supply=lessonSupplies[currentChapter()?.step];
      const label=nearby.kind!==undefined && gathersAlchemyHerb(nearby) ? 'Hái Linh thảo' : supply?.guide===nearby.id ? supply.label : nearby.id==='instructor' && teaching() ? 'Học Pháp quyết vận công' :
        action?.label ?? (nearby.id==='librarian' ? 'Nói chuyện với Thủ các' :
          nearby.label ?? (nearby.kind===undefined?nearby.name:'Hái '+nearby.name));
      if(interactLabel.textContent!==label) interactLabel.textContent=label;
    }
  }

  // Linh thảo luyện đan hái được bất cứ lúc nào sau bài rèn nhập môn (mỗi lần cách nhau theo thời gian mọc lại).
  // Riêng luống nào còn nằm trong nhiệm vụ thu thập của Trưởng lão thì vẫn thu theo nhiệm vụ đó.
  function gathersAlchemyHerb(herb) {
    if(currentChapter()?.step==='lesson-gather-herb') return true;
    if(!hero.player || !canStartAlchemyTraining(hero.player)) return false;
    return !(herb && state.elder && !state.herbs.has(herb.id));
  }

  function startSwordDrill() {
    practice={tier:hero.player.tier.id,hits:training.map(({hitCount})=>hitCount ?? 0)};
    trackedWork='sword-drill';
    say('Chém trúng cả ba cọc trong sân rồi trở lại nhận Linh thạch.');
  }

  function interactWork(npc,{event,offer,turnIn},view) {
    const swordDrill=event==='sword-drill';
    if(!hud.openQuestDialogue) {
      if(!swordDrill) completeChapterAction(event);
      else if(!practice) startSwordDrill();
      else if(practiceCount()===3) {
        practice=undefined;
        completeChapterAction(event);
      } else say('Chém trúng cả ba cọc trong sân rồi trở lại nhận Linh thạch.');
      return;
    }
    const work=view.work.find(({id})=>id===event), {title,objective}=work;
    const accepted=view.acceptedWork.includes(event);
    const tierId=hero.player.tier.id;
    const reward=rewardText(work);
    if(!accepted || (swordDrill && !practice)) {
      return converse(npc,{kind:'offer',title,text:offer,objective,reward,
        actionLabel:accepted?'Bắt đầu bài luyện':'Nhận nhiệm vụ'},()=>{
        if(hero.player.tier.id!==tierId) return;
        if(!accepted) {
          const result=acceptChapterWork(hero.player,event);
          if(!result.changed) return;
          trackedWork=event;
          hud.onChapterProgress?.();
          say(result.message);
        } else if(!chapterOneView(hero.player).acceptedWork.includes(event)) return;
        if(swordDrill && !practice) startSwordDrill();
      });
    } else if(swordDrill && practiceCount()<3) {
      return converse(npc,{title,text:'Đã chém trúng '+practiceCount()+'/3 cọc. Quay lại sân kiếm và thử những cọc còn thiếu.',objective});
    } else {
      return converse(npc,{kind:'turn-in',title,text:turnIn,objective,reward,actionLabel:'Hoàn thành'},()=>{
        if(hero.player.tier.id!==tierId || !chapterOneView(hero.player).acceptedWork.includes(event)) return;
        if(swordDrill) {
          if(!practice || practiceCount()!==3) return;
          practice=undefined;
        }
        completeChapterAction(event);
      });
    }
  }

  function interactChapter(npc,action,view) {
    const {step,title,objective}=view;
    if(action===chapterWork[npc.id]) return interactWork(npc,action,view);
    // Bước cần một viên đan mà chưa có: chỉ nói cách kiếm, chưa nhận.
    if(action.pill && !pillCount(hero.player,action.pill)) return converse(npc,{title,objective,text:action.waiting});
    const reward=[action.keepsake,rewardText(view)].filter(Boolean).join(' · ') || undefined;
    return converse(npc,{kind:action.scene ? 'offer' : 'turn-in',title,objective,text:action.text,
      reward,actionLabel:action.actionLabel ?? 'Hoàn thành'},()=>{
      if(chapterOneView(hero.player).step!==step) return;
      // Trận riêng: thắng trong cảnh mới ghi bước.
      if(action.scene) hud.enterStory?.(action.scene);
      else completeChapterAction(action.event);
    });
  }

  function interactStone() {
    if(!atStone() || hero.hp<=0 || awakeningAge!==undefined) return false;
    if(!needsAwakening()) {
      hud.onAwakeningResult?.(hero.player.spiritRoots, false);
      return true;
    }
    if(!state.shownStone) return false;
    const startRite = () => {
      hud.onAwakeningStart?.();
      awakeningAge=0;
      say('Ngũ hành đang tụ về Đá Thử Linh…');
    };
    return hud.chooseFirstSpiritRoot?.(startRite) ?? false;
  }

  function touchStone(x,y) {
    const dx=x-spiritStone.x, dy=y-spiritStone.y;
    // The crystal hangs above its base so its visible sprite occupies a taller hit area.
    if(Math.abs(dx)>46 || dy<-136 || dy>18) return false;
    return interactStone();
  }

  function interactGuide(npc,action,view=story) {
    const {id}=npc;
    const chapter=currentChapter();
    const supply=lessonSupplies[chapter?.step];
    if(supply?.guide===id) return converse(npc,{kind:'offer',title:chapter.title,actionLabel:supply.label,text:supply.text,reward:supply.reward},()=>{
      if(currentChapter()?.step!==chapter.step) return;
      const equipment=hero.player.equipment;
      if(chapter.step==='lesson-receive-sword') {
        if(!equipment.inventory.includes('hoang-ha-weapon')) {
          if(!bagFreeSlots(equipment)) { say('Túi đầy. Cần một ô trống để nhận kiếm tập.'); return; }
          equipment.inventory.push('hoang-ha-weapon');
        }
      } else {
        addCraftMaterials(equipment,{hide:8,'tung-moc-chi-tuy':2});
      }
      hud.onTrainingAction?.(chapter.step);
    });
    if(id==='escort' && needsAwakening()) {
      return converse(npc,{title:'Lễ thức tỉnh Linh căn',actionLabel:'Đã hiểu',
        text:'Qua cổng lớn, lên quảng trường Thiên Môn Phong. Chạm Đá Thử Linh ở giữa quảng trường để biết mình có thể dẫn được hệ Linh khí nào.',
        objective:'Chạm vào Đá Thử Linh ở quảng trường Thiên Môn Phong.'},()=>{
        state.guided=true;
        state.shownStone=true;
        hud.onChapterProgress?.();
      });
    } else if(id==='instructor' && teaching()) {
      return converse(npc,{kind:'offer',title:'Pháp quyết vận công',actionLabel:'Học pháp quyết',
        text:'Dùng pháp quyết để luyện Linh khí thành Tu vi. Ngoài Linh Trì, mỗi giây vận công tăng 0,001% Tu vi. Con sẽ tới Linh Trì sau bài luyện Nhập Môn Đan.',
        objective:'Chọn hệ dẫn khí trong bảng Linh Căn. Con có thể thử vận công ngay tại chỗ sau khi chọn.',reward:`Pháp quyết và ${starterStones} Linh thạch Hạ phẩm`},()=>{
        if(!learnIntroCultivation(hero.player)) return;
        hud.onChapterProgress?.();
        say('Đã học Pháp quyết vận công. Hãy chọn hệ dẫn khí để bắt đầu.');
      });
    } else if(action) return interactChapter(npc,action,view);
    else if(requiresAwakening() && (id==='elder' || id==='librarian' || id==='warden')) {
      return converse(npc,{text:'Hãy chạm Đá Thử Linh ở quảng trường Thiên Môn Phong trước khi nhập môn.'});
    } else if(id==='elder' && !state.drilled) {
      return converse(npc,{text:'Trước hết hãy sang Vấn Kiếm Phong và chém đủ ba cọc.'});
    } else if(id==='elder' && !state.elder) {
      return converse(npc,{kind:'offer',title:'Trình diện tại Thiên Môn Điện',actionLabel:'Nhận nhiệm vụ',text:guidance.elder,
        objective:'Thu đủ ba vị thuốc và gặp Thủ các tại Tàng Vân Các.'},()=>{
        if(state.elder) return;
        state.elder=true;
        hud.onChapterProgress?.();
        say(guidance.elder);
      });
    } else if(id==='librarian' && !state.library) {
      return converse(npc,{kind:'turn-in',title:'Ghi danh tại Tàng Vân Các',actionLabel:'Ghi danh',
        text:'Hãy cho ta tên để ghi vào sổ nhập môn. Khi xong, ngươi có thể theo hành lang đá phía tây trở về Thiên Môn.'},()=>{
        if(state.library) return;
        state.library=true;
        hud.onChapterProgress?.();
        say(guidance.librarian);
      });
    } else if(id==='warden' && !state.trialReady) {
      return converse(npc,{text:'Hãy trình diện Trưởng lão, tìm đủ ba vị thuốc và gặp Thủ các Tàng Vân trước khi nhận thử luyện.'});
    } else if(id==='warden' && !state.warden) {
      return converse(npc,{kind:'offer',title:'Thử luyện Trấn Uyên',actionLabel:'Nhận nhiệm vụ',text:guidance.warden,
        objective:'Đánh thức ba trụ đá rồi chạm ấn môn Trấn Uyên.'},()=>{
        if(state.warden || !state.trialReady) return;
        state.warden=true;
        hud.onChapterProgress?.();
        say(guidance.warden);
      });
    } else return converse(npc,{text:guidance[id]});
  }

  function interact() {
    if(!nearby) return;
    if(nearby===danElder) return hud.onDanElder?.();
    if(nearby===towerKeeper || towerStatues.includes(nearby)) return hud.onTower?.(nearby);
    const {id,name,kind}=nearby;
    if(id===spiritStone.id) interactStone();
    else if(id===retreatEntrance.id) {
      if(canEnterRetreat(hero.player)) hud.travelToMap?.(retreatMapId);
      else say(retreatRequirement);
    }
    else if(guideIdentity[id]) {
      interactGuide(nearby,chapterInteraction(story,id));
    } else if(kind!==undefined) {
      if(gathersAlchemyHerb(nearby)) {
        void hud.gatherAlchemyHerb?.().then(message => {
          if(message) say(message);
          update(0);
        });
        return;
      }
      if(state.herbs.has(id)) return;
      state.herbs.add(id);
      hud.onChapterProgress?.();
      hud.receiveRewards?.([{label:name, amount:1, tone:'material'}]);
      say('Đã thu '+name);
    } else if(id==='astrolabe') {
      if(astrolabeProgress===1) astrolabeProgress=0;
      say('Thiên Nghi ghi lại đường đi của các vì sao. Cầu phía đông dẫn đến Tàng Vân Các.');
    } else if(id==='ritual') {
      say('Quảng trường Thiên Môn Phong. Lên bậc phía bắc để đến chính điện. Võ đài ở cánh đông, cầu Vấn Kiếm ở cánh tây.');
    } else if(id==='seal') {
      const step=currentChapter()?.step;
      if(step==='sect-stability') {
        sealTouches++;
        completeChapterAction('stability');
      } else if(!sealReady()) {
        say('Hãy đánh thức cả ba trụ đá quanh ấn môn.');
      } else {
        sealTouches++;
        if(step==='intro' && !state.sealed) {
          state.sealed=true;
          hud.onChapterProgress?.();
          say('Ba trụ đã sáng, nhưng hơi lạnh vẫn chảy ngược trên ấn. Hãy báo Hộ pháp.');
        } else {
          say('Ba trụ đá truyền linh khí về bệ trấn ấn.');
        }
      }
    }
    update(0);
  }

  function activeGuide() {
    const tutorial=guideTutorial();
    if(tutorial?.step==='awakening') return state.shownStone ? spiritStone.id : 'escort';
    if(tutorial?.step==='learn-qi') return 'instructor';
    if(lessonSupplies[tutorial?.step]) return lessonSupplies[tutorial.step].guide;
    if(tutorial?.step==='lesson-retreat-entrance') return retreatEntrance.id;
    const selected=workGuide(trackedWork);
    if(selected) return selected.id;
    if(story) return chapterActions[story.step]?.guide;
    if(state.trialReady && !state.warden) return 'warden';
    if(state.elder && !state.library) return 'librarian';
    if(state.drilled && !state.elder) return 'elder';
    if(state.reachedCourt && !state.drilled) return 'trainer';
  }

  function workGuide(id,view=story) {
    if(view?.availableWork.includes(id)) return guides.find(({id:npc})=>chapterWork[npc]?.event===id);
  }

  function nearest(points,eligible) {
    let closest, distance=Infinity;
    for(const [index,point] of points.entries()) {
      if(!eligible(point,index)) continue;
      const gap=Math.hypot(point.x-hero.x,point.y-hero.y);
      if(gap<distance) { closest=point; distance=gap; }
    }
    return closest;
  }

  function introductionTarget() {
    if(state.warden) return nearest(runes,(_,index)=>!runeHits.has(index)) ?? seal;
    if(state.trialReady) return guides.find(({id})=>id==='warden');
    if(state.elder) {
      return nearest(herbs,({id})=>!state.herbs.has(id)) ?? guides.find(({id})=>id==='librarian');
    }
    if(state.drilled) return guides.find(({id})=>id==='elder');
    return nearest(training,(_,index)=>!trainingHits.has(index)) ?? guides.find(({id})=>id==='trainer');
  }

  function chapterTarget(id,current) {
    if(id==='lesson-retreat-entrance' && canEnterRetreat(hero.player)) return retreatEntrance;
    if(!current) return;
    if(id===current.step || id===current.tutorial?.step) {
      if(id==='awakening') return state.shownStone ? spiritStone : guides[0];
      if(id==='learn-qi') return guides.find(npc=>npc.id==='instructor');
      if(id==='lesson-gather-herb') return nearest(herbs,()=>true);
      if(id==='lesson-map-yard') return {x:690,y:909,radius:25};
      if(id==='lesson-sword') {
        const [post]=training;
        return {x:post.x,y:post.y+60,radius:4,facing:directionFromVector(0,-1)};
      }
      if(lessonSupplies[id]) return guides.find(npc=>npc.id===lessonSupplies[id].guide);
      if(id==='sect-stability') return seal;
      if(current.atYard) return {x:690,y:909,radius:25};
      if(id==='lesson-retreat-entrance') return retreatEntrance;
      const guide=chapterActions[id]?.guide;
      return id==='intro' ? introductionTarget() : guides.find(({id:npc})=>npc===guide);
    }
    const npc=workGuide(id,current);
    if(npc && id==='sword-drill' && practice?.tier===hero.player.tier.id) {
      return nearest(training,({hitCount},index)=>(hitCount ?? 0)<=practice.hits[index]) ?? npc;
    }
    return npc;
  }

  function chapterDestination(id) {
    const current=currentChapter();
    const point=chapterTarget(id,current);
    if(!point) return;
    trackedWork=current?.work.some(job=>job.id===id) ? id : undefined;
    if(guideIdentity[point.id]) return {x:point.x,y:point.y,radius:16,npcId:point.id};
    if(point.type==='target' || point.type==='rune') return {x:point.x,y:point.y+20,radius:8};
    if(point.facing) return point;
    return {x:point.x,y:point.y,radius:point.radius ?? 16};
  }

  // Các việc đang chờ ở một nhân vật, để bảng chọn của họ liệt kê cạnh các mục khác (Thủ các còn giữ bộ sưu tầm).
  function npcTopics(id) {
    const npc=guides.find(guide=>guide.id===id);
    if(!npc || hero.hp<=0 || !inReach(npc,relicCounterRange)) return [];
    const main=chapterAction(story,id), work=workAction(story,id);
    const enrol=id==='librarian' && !state.library && !requiresAwakening();
    return [
      ...(enrol ? [{label:'Ghi danh tại Tàng Vân Các',run:()=>interactGuide(npc)}] : []),
      ...(main ? [{label:'Nhiệm vụ · '+story.title,run:()=>interactChapter(npc,main,currentChapter())}] : []),
      ...(work ? [{label:'Việc phụ · '+story.work.find(job=>job.id===work.event).title,run:()=>interactChapter(npc,work,currentChapter())}] : [])
    ];
  }

  function openChapterDialogue(id) {
    if(!hud.openQuestDialogue || hero.hp<=0) return false;
    const current=currentChapter();
    const npc=chapterTarget(id,current);
    if(!npc || !inReach(npc)) return false;
    if(!guideIdentity[npc.id]) return false;
    const action=id===current.tutorial?.step ? undefined :
      id===current.step ? chapterAction(current,npc.id) : workAction(current,npc.id);
    return Boolean(action ? interactChapter(npc,action,current) : interactGuide(npc,undefined,current));
  }

  return {update,interact,activeGuide,questMarker,chapterDestination,openChapterDialogue,npcTopics,chapterWorkProgress,
    astrolabePhase:()=>astrolabeProgress<1?astrolabeProgress:0,
    touchStone, sealTouchCount:()=>sealTouches, awakeningAge:()=>awakeningAge, trackedChapterWork:()=>trackedWork};
}
