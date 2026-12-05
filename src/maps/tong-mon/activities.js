import { addCraftMaterials } from '../../characters/equipment-crafting.js';
import { bagFreeSlots, enhancementMetalId } from '../../characters/equipment.js';
import { grantSpiritStones } from '../../characters/currency.js';
import { awakeningDuration } from './awakening-art.js';
import {learnIntroCultivation, practiceCultivation, starterStones} from '../../characters/intro-cultivation.js';
import {acceptChapterWork, canCultivateTier, chapterOneView, recordChapterOne} from '../../quests/chapter-one.js';
import {guides, herbs, quietSeat, spiritStone, zoneAt} from './layout.js';
import {astrolabe,moonIslet} from './moon-layout.js';
import {insideCourt,mainCourt,ritualTablet,upperCourt} from './plaza-layout.js';

const guidance={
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
  instructor:{speaker:'Giáo tập Nội môn',role:'Đài Minh Tâm'},
  trainer:{speaker:'Kiếm sư Hứa An',role:'Vấn Kiếm Phong'},
  elder:{speaker:'Trưởng lão Từ Chiếu',role:'Thiên Môn Điện'},
  herbalist:{speaker:'Dược sư Lục Uyển',role:'Linh Dược Các'},
  librarian:{speaker:'Thủ các Kỷ Tàng',role:'Tàng Vân Các'},
  warden:{speaker:'Hộ pháp Yến Thạch',role:'Trấn Uyên'}
};

const lessonSupplies = {
  'lesson-receive-sword': {guide:'trainer', label:'Nhận kiếm tập', reward:'Một kiếm tập', text:'Đây là kiếm tập. Mở Trang bị, chọn kiếm trong túi và bấm Mặc trước khi vào bài Kiếm Khí.'},
  'lesson-craft-supplies': {guide:'herbalist', label:'Nhận nguyên liệu chế tạo', reward:'Nanh, da Tuyết Lang, Hàn tinh và Tùng Mộc Chi Tủy', text:'Dùng các vật tư này ở bảng Chế tạo. Chọn công thức Tùng Mộc và thêm Tùng Mộc Chi Tủy để luyện chế.'},
  'lesson-enhance-supplies': {guide:'herbalist', label:'Nhận vật liệu rèn', reward:'Linh Thiết, Hàn tinh và Linh thạch Hạ phẩm', text:'Rèn đồ dùng Linh Thiết và Linh thạch để tăng chỉ số của trang bị. Hãy thử cường hóa kiếm tập.'}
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
    text:'Nét khuyết trên dấu khắc khớp với sổ đội tuần. Để ta chỉ cho ngươi trang sổ có ghi nửa lệnh bài ấy.'}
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

const interactionRadius=38;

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

export function createJourney(state,hero,hud,training,runes,meditationReady=()=>true) {
  const {journeyZone,journeyObjective,journeySpeech,interactButton,interactLabel}=hud;
  let speech='', speechTime=0, nearby, story, practice, trackedWork, awakeningAge;

  const trainingHits=state.trainingHits ??= new Set();
  const runeHits=state.runeHits ??= new Set();
  const atOpening=!trainingHits.size && !runeHits.size &&
    !(state.drilled || state.elder || state.library || state.trialReady || state.warden || state.sealed);
  const needsAwakening=()=>hero.player?.spiritRoots?.awakened===false;
  const requiresAwakening=()=>atOpening && needsAwakening();
  const currentChapter=()=>hero.player?.tier ? chapterOneView(hero.player) : undefined;
  const inReach=npc=>Math.hypot(hero.x-npc.x,hero.y-npc.y)<interactionRadius;
  const atSeat=()=>inReach(quietSeat);
  const atStone=()=>inReach(spiritStone);
  const canPractice=()=>atSeat() && hero.hp>0 && hero.player?.cultivation.initiation.learned && canCultivateTier(hero.player) &&
    hero.meditating && (hud.canTrain?.() ?? true) && meditationReady();
  const guideTutorial=()=>currentChapter()?.tutorial;
  const teaching=()=>hero.player?.spiritRoots.awakened && !hero.player.cultivation.initiation.learned;
  restoreHits(training,trainingHits);
  restoreHits(runes,runeHits);
  const seal={id:'seal', x:2845,y:1596,label:'Chạm phong ấn'};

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
        if(hero.hp<=0 || !inReach(npc)) return;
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
    if(npc===spiritStone.id && needsAwakening() && awakeningAge===undefined) return '!';
    if(npc===quietSeat.id && guideTutorial()?.step==='first-practice') return '!';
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
    if(state.reachedCourt) return hero.y>1420 && Math.abs(hero.x-1700)<280
      ? 'Lên quảng trường rồi qua cầu Vấn Kiếm'
      : 'Đến Vấn Kiếm Phong · Chém cọc '+trainingHits.size+'/3';
    if(state.revealed) return 'Qua cổng lớn, lên quảng trường';
    return 'Qua cổng nhỏ và leo bậc đá lên núi';
  }

  function update(dt) {
    if(awakeningAge!==undefined) {
      awakeningAge+=dt;
      if(hero.hp<=0) awakeningAge=undefined;
      else if(awakeningAge>=awakeningDuration) {
        awakeningAge=undefined;
        const profile=hero.player.awakenSpiritRoots();
        hud.onChapterProgress?.();
        hud.onAwakeningResult?.(profile, true);
        say('Linh căn đã thức tỉnh. Gặp Giáo tập Nội môn để học cách dẫn khí.');
      }
    }
    const zone=zoneAt(hero.x,hero.y);
    state.reachedCourt ||= zone===moonIslet.name || [mainCourt,upperCourt].some(court=>insideCourt(hero.x,hero.y,court));
    state.revealed ||= state.reachedCourt || (hero.y<1380 && Math.abs(hero.x-1700)<190);
    if(!requiresAwakening() && (state.sealed || currentChapter()?.step==='intro')) {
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
    story=state.sealed ? currentChapter() : undefined;
    if(practice && practice.tier!==hero.player.tier.id) practice=undefined;
    if(trackedWork && !story?.availableWork.includes(trackedWork)) trackedWork=undefined;
    if(canPractice()) {
      const {player}=hero;
      const {progress, initiation}=player.cultivation;
      const first=!initiation.practiced;
      if(practiceCultivation(player,dt)) {
        if(first) hud.onChapterProgress?.();
        else if(progress<1 && player.cultivation.progress===1) hud.onCultivationReady?.();
      }
    }
    speechTime=Math.max(0,speechTime-dt);
    const candidates=[...guides,spiritStone,quietSeat,ritualTablet,astrolabe];
    if(state.elder) candidates.push(...herbs.filter(herb=>!state.herbs.has(herb.id)));
    if(state.warden && (!state.sealed || currentChapter()?.step==='sect-stability')) candidates.push(seal);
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
    if(nearby) {
      if(nearby===spiritStone && awakeningAge!==undefined) {
        interactButton.hidden=true;
        return;
      }
      const action=chapterInteraction(story,nearby.id);
      const supply=lessonSupplies[currentChapter()?.step];
      const label=supply?.guide===nearby.id ? supply.label : nearby.id==='instructor' && teaching() ? 'Học khẩu quyết dẫn khí' :
        action?.label ?? (nearby.id==='librarian' ? 'Nói chuyện với Thủ các' :
          nearby.label ?? (nearby.kind===undefined?nearby.name:'Hái '+nearby.name));
      if(interactLabel.textContent!==label) interactLabel.textContent=label;
    }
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
    const {title,objective,reward}=view.work.find(work=>work.id===event);
    const accepted=view.acceptedWork.includes(event);
    const tierId=hero.player.tier.id;
    const rewardText='+'+reward+' Linh thạch';
    if(!accepted || (swordDrill && !practice)) {
      return converse(npc,{kind:'offer',title,text:offer,objective,reward:rewardText,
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
      return converse(npc,{kind:'turn-in',title,text:turnIn,objective,reward:rewardText,actionLabel:'Hoàn thành'},()=>{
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
    const {step,title,objective,reward}=view;
    if(action===chapterWork[npc.id]) return interactWork(npc,action,view);
    return converse(npc,{kind:'turn-in',title,objective,text:action.text,
      reward:reward ? `+${reward} Linh thạch` : undefined,actionLabel:'Hoàn thành'},()=>{
      if(chapterOneView(hero.player).step===step) completeChapterAction(action.event);
    });
  }

  function interactStone() {
    if(!atStone() || hero.hp<=0 || awakeningAge!==undefined) return false;
    if(!needsAwakening()) {
      hud.onAwakeningResult?.(hero.player.spiritRoots, false);
      return true;
    }
    if(!state.shownStone) return false;
    hud.onAwakeningStart?.();
    awakeningAge=0;
    say('Ngũ hành đang tụ về Đá Thử Linh…');
    return true;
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
      } else if(chapter.step==='lesson-craft-supplies') {
        addCraftMaterials(equipment,{fang:12,hide:8,frost:4,'tung-moc-chi-tuy':2});
      } else {
        addCraftMaterials(equipment,{[enhancementMetalId]:3,frost:4});
        grantSpiritStones(hero.player,60);
      }
      hud.onTrainingAction?.(chapter.step);
    });
    if(id==='escort' && needsAwakening()) {
      if(hero.player.tier.realmId==='pham-nhan' && !state.guided) return converse(npc,{text:'Hãy bấm mục Nhiệm vụ chính ở bên trái để ghi danh và bắt đầu.'});
      return converse(npc,{title:'Lễ thức tỉnh Linh căn',actionLabel:'Đã hiểu',
        text:'Qua cổng lớn, ngươi sẽ thấy Đá Thử Linh lơ lửng trên Đài Minh Tâm. Đến gần và chạm vào đá để thức tỉnh.',
        objective:'Tương tác với Đá Thử Linh ở giữa quảng trường Đài Minh Tâm.'},()=>{
        state.shownStone=true;
        hud.onChapterProgress?.();
      });
    } else if(id==='instructor' && teaching()) {
      return converse(npc,{kind:'offer',title:'Khẩu quyết dẫn khí',actionLabel:'Học khẩu quyết',
        text:'Khẩu quyết là cách đưa linh khí vào cơ thể khi ngồi vận công. Con vẫn là Phàm Nhân. Sau khi thực hành nhập môn, con mới được ngồi tĩnh tu để tích tu vi.',
        objective:'Bấm Học khẩu quyết, sau đó làm theo chỉ dẫn từng bước.',reward:`Khẩu quyết và ${starterStones} Linh thạch Hạ phẩm`},()=>{
        if(!learnIntroCultivation(hero.player)) return;
        hud.onChapterProgress?.();
        say('Đã học khẩu quyết. Hãy theo chỉ dẫn nhập môn trong Nhật ký.');
      });
    } else if(action) return interactChapter(npc,action,view);
    else if(requiresAwakening() && (id==='elder' || id==='librarian' || id==='warden')) {
      return converse(npc,{text:'Hãy chạm Đá Thử Linh ở Đài Minh Tâm trước khi nhập môn.'});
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
    const {id,name,kind}=nearby;
    if(id===spiritStone.id) interactStone();
    else if(id===quietSeat.id) hud.openCultivation?.();
    else if(guideIdentity[id]) {
      interactGuide(nearby,chapterInteraction(story,id));
    } else if(kind!==undefined) {
      if(state.herbs.has(id)) return;
      state.herbs.add(id);
      hud.onChapterProgress?.();
      hud.receiveRewards?.([{label:name, amount:1, tone:'material'}]);
      say('Đã thu '+name);
    } else if(id==='astrolabe') {
      say('Thiên Nghi ghi lại đường đi của các vì sao. Cầu phía đông dẫn đến Tàng Vân Các.');
    } else if(id==='ritual') {
      say('Đài Minh Tâm. Lên bậc phía bắc để đến chính điện. Võ đài ở cánh đông, cầu Vấn Kiếm ở cánh tây.');
    } else if(id==='seal') {
      if(currentChapter()?.step==='sect-stability') {
        completeChapterAction('stability');
        update(0);
        return;
      }
      if(state.sealed || currentChapter()?.step!=='intro') return;
      const sealed=state.sealed;
      state.sealed ||= runeHits.size===3;
      if(state.sealed && !sealed) hud.onChapterProgress?.();
      say(state.sealed?'Ba trụ đã sáng, nhưng hơi lạnh vẫn chảy ngược trên ấn. Hãy báo Hộ pháp.':'Hãy đánh thức cả ba trụ đá quanh ấn môn.');
    }
    update(0);
  }

  function activeGuide() {
    const tutorial=guideTutorial();
    if(tutorial?.step==='awakening') return state.shownStone ? spiritStone.id : 'escort';
    if(tutorial?.step==='learn-qi') return 'instructor';
    if(lessonSupplies[tutorial?.step]) return lessonSupplies[tutorial.step].guide;
    if(tutorial?.step==='first-practice' && !state.sealed) return quietSeat.id;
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
    if(id==='cultivation-seat' || id==='cultivate-tier') return quietSeat;
    if(!current) return;
    if(id===current.step || id===current.tutorial?.step) {
      if(id==='awakening') return state.shownStone ? spiritStone : guides[0];
      if(id==='learn-qi') return guides.find(npc=>npc.id==='instructor');
      if(id==='lesson-map') return guides.find(npc=>npc.id==='trainer');
      if(lessonSupplies[id]) return guides.find(npc=>npc.id===lessonSupplies[id].guide);
      if(id==='sect-stability') return seal;
      if(current.atYard) return {x:690,y:909,radius:25};
      if(id==='first-practice') return quietSeat;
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
    if(guideIdentity[point.id] || point===quietSeat) return {x:point.x,y:point.y,radius:16,npcId:point.id};
    if(point.type==='target' || point.type==='rune') return {x:point.x,y:point.y+20,radius:8};
    return {x:point.x,y:point.y,radius:point.radius ?? 16};
  }

  function openChapterDialogue(id) {
    if(!hud.openQuestDialogue || hero.hp<=0) return false;
    const current=currentChapter();
    const npc=chapterTarget(id,current);
    if(!npc || !inReach(npc)) return false;
    if(npc===quietSeat) return hud.openCultivation?.();
    if(!guideIdentity[npc.id]) return false;
    const action=id===current.tutorial?.step ? undefined :
      id===current.step ? chapterAction(current,npc.id) : workAction(current,npc.id);
    return Boolean(action ? interactChapter(npc,action,current) : interactGuide(npc,undefined,current));
  }

  return {update,interact,activeGuide,questMarker,chapterDestination,openChapterDialogue,chapterWorkProgress,atSeat,canPractice,
    touchStone, awakeningAge:()=>awakeningAge, trackedChapterWork:()=>trackedWork};
}
