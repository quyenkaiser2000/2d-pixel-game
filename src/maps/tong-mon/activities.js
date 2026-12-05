import {getSpiritRoot} from '../../characters/spirit-roots.js';
import {acceptChapterWork, chapterOneView, cultivateChapterOne, recordChapterOne} from '../../quests/chapter-one.js';
import {guides, herbs, zoneAt} from './layout.js';
import {astrolabe,moonIslet} from './moon-layout.js';
import {insideCourt,mainCourt,ritualTablet,upperCourt} from './plaza-layout.js';

const guidance={
  escort:'Qua cổng nhỏ rồi men bậc đá. Sơn môn chính ở trên tầng mây.',
  trainer:'Giữ hai phím hướng để chém chéo. Dùng Shift để lướt tới mục tiêu, rồi chém đủ ba cọc.',
  elder:'Tìm ba vị thuốc ở Linh Dược và gặp Thủ các tại Tàng Vân Các để nhận thử luyện của Hộ pháp Trấn Uyên.',
  herbalist:'Ba vị thuốc nằm cạnh các luống khác màu. Tới gần từng cây và nhấn E.',
  librarian:'Ta đã ghi danh cho bạn. Hành lang đá phía tây dẫn về Thiên Môn.',
  warden:'Chém sáng ba trụ đá rồi tới ấn môn để khép khe vực.'
};

const guideIdentity={
  escort:{role:'Sơn Môn'},
  trainer:{speaker:'Kiếm sư Hứa An',role:'Vấn Kiếm Phong'},
  elder:{speaker:'Trưởng lão Từ Chiếu',role:'Thiên Môn Điện'},
  herbalist:{speaker:'Dược sư Lục Uyển',role:'Linh Dược Các'},
  librarian:{speaker:'Thủ các Kỷ Tàng',role:'Tàng Vân Các'},
  warden:{speaker:'Hộ pháp Yến Thạch',role:'Trấn Uyên'}
};

const chapterActions={
  'sect-drill':{guide:'warden', label:'Trình lại ba trụ', event:'drill',
    text:'Ba cọc đã nhận kiếm khí, ba trụ cũng đã sáng. Hãy trình lại cho ta luồng hàn khí ngươi thấy dưới ấn môn.'},
  'sect-compare':{guide:'herbalist', label:'Đối chứng mẫu băng', event:'compare',
    text:'Đặt mẫu băng lên khay đá. Nếu các thớ băng thật sự quay về đầu nguồn, ta sẽ ghi việc này vào dược án.'},
  'sect-report':{guide:'elder', label:'Báo cáo Băng ngược dòng', event:'report',
    text:'Đặt dấu khắc cạnh ghi chép ở trạm tuần. Ta muốn biết Mạc Tầm đã đánh dấu nơi ấy vì điều gì.'},
  'sect-breath':{guide:'warden', label:'Nhận bài Một vòng qua mạch tuyết', event:'breath'},
  'sect-tablet':{guide:'librarian', label:'Hỏi về lệnh bài tuần tra', event:'tablet',
    text:'Nét khuyết trên dấu khắc khớp với sổ đội tuần. Để ta chỉ cho ngươi trang sổ có ghi nửa lệnh bài ấy.'}
};

const cultivationGuides={
  'cultivate-2':'warden', 'cultivate-3':'herbalist', 'cultivate-4':'warden'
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

const warden=guides.find(({id})=>id==='warden');
const breathDuration=3;
const interactionRadius=38;

function workAction(view,npc) {
  const work=chapterWork[npc];
  if(work && view?.availableWork.includes(work.event)) return work;
}

function chapterAction(view,npc) {
  if(!view) return;
  const action=chapterActions[view.step];
  if(action?.guide===npc) return action;
  if(cultivationGuides[view.step]===npc) return {label:view.title};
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
  let speech='', speechTime=0, nearby, story, practice, trackedWork;
  let breathAccepted=false, breathReady=false, breathSeconds=0;
  const trainingHits=state.trainingHits ??= new Set();
  const runeHits=state.runeHits ??= new Set();
  const atOpening=!trainingHits.size && !runeHits.size &&
    !(state.drilled || state.elder || state.library || state.trialReady || state.warden || state.sealed);
  const needsAwakening=()=>hero.player?.spiritRoots?.awakened===false;
  const requiresAwakening=()=>atOpening && needsAwakening();
  const currentChapter=()=>hero.player?.tier ? chapterOneView(hero.player) : undefined;
  const inReach=npc=>Math.hypot(hero.x-npc.x,hero.y-npc.y)<interactionRadius;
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
    const result=event ? recordChapterOne(hero.player,event) : cultivateChapterOne(hero);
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
    } else if(action.event==='breath') {
      if(breathReady) return '?';
      if(!breathAccepted) return '!';
    } else if(action.event || view.canCultivate) return '?';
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
    if(npc==='escort' && needsAwakening()) return '!';
    if(story) return actionMarker(story,npc,chapterInteraction(story,npc));
    if(requiresAwakening()) return;
    if(npc==='elder' && state.drilled && !state.elder) return '!';
    if(npc==='librarian' && !state.library) return '?';
    if(npc==='warden' && state.trialReady && !state.warden) return '!';
  }

  function updateBreathing(dt) {
    if(story?.step!=='sect-breath') {
      breathAccepted=false;
      breathReady=false;
      breathSeconds=0;
      return;
    }
    if(!breathAccepted || breathReady) return;
    if(!hero.meditating || Math.hypot(hero.x-warden.x,hero.y-warden.y)>48) {
      breathSeconds=0;
      return;
    }
    breathSeconds+=dt;
    if(breathSeconds<breathDuration) return;
    if(hud.openQuestDialogue) {
      breathReady=true;
      say('Đã điều tức đủ ba giây. Hãy nói chuyện với Hộ pháp để báo kết quả.');
    } else {
      completeChapterAction('breath');
      breathAccepted=false;
      breathSeconds=0;
      story=chapterOneView(hero.player);
    }
  }

  function objective() {
    if(requiresAwakening()) return 'Gặp đệ tử dẫn đường để thức tỉnh linh căn';
    if(state.sealed) {
      if(breathReady) return 'Gặp Hộ pháp để báo kết quả';
      if(breathAccepted) return 'Ở gần Hộ pháp, ngồi thiền đủ 3 giây';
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
    const zone=zoneAt(hero.x,hero.y);
    state.reachedCourt ||= zone===moonIslet.name || [mainCourt,upperCourt].some(court=>insideCourt(hero.x,hero.y,court));
    state.revealed ||= state.reachedCourt || (hero.y<1380 && Math.abs(hero.x-1700)<190);
    if(!requiresAwakening()) {
      const totalHits=trainingHits.size+runeHits.size;
      rememberHits(training,trainingHits);
      rememberHits(runes,runeHits);
      state.drilled ||= trainingHits.size===3;
      if(trainingHits.size+runeHits.size!==totalHits) hud.onChapterProgress?.();
    }
    if(!state.trialReady && state.elder && state.library && state.herbs.size===herbs.length) {
      state.trialReady=true;
      say('Bạn đã đủ điều kiện nhận thử luyện của Hộ pháp Trấn Uyên.');
    }
    story=state.sealed ? currentChapter() : undefined;
    if(practice && practice.tier!==hero.player.tier.id) practice=undefined;
    if(trackedWork && !story?.availableWork.includes(trackedWork)) trackedWork=undefined;
    updateBreathing(dt);
    speechTime=Math.max(0,speechTime-dt);
    const candidates=[...guides,ritualTablet,astrolabe];
    if(state.elder) candidates.push(...herbs.filter(herb=>!state.herbs.has(herb.id)));
    if(state.warden) candidates.push(seal);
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
      const action=chapterInteraction(story,nearby.id);
      const label=nearby.id==='escort' && needsAwakening() ? 'Chạm Đá Thử Linh' :
        action?.event==='breath' && breathReady ? 'Báo kết quả điều tức' :
        action?.label ?? (nearby.id==='librarian' ? 'Nói chuyện với Thủ các' :
          nearby.label ?? (nearby.kind===undefined?nearby.name:'Hái '+nearby.name));
      if(interactLabel.textContent!==label) interactLabel.textContent=label;
    }
  }

  function startSwordDrill() {
    practice={tier:hero.player.tier.id,hits:training.map(({hitCount})=>hitCount ?? 0)};
    trackedWork='sword-drill';
    say('Chém trúng cả ba cọc trong sân rồi trở lại nhận linh khí.');
  }

  function interactWork(npc,{event,offer,turnIn},view) {
    const swordDrill=event==='sword-drill';
    if(!hud.openQuestDialogue) {
      if(!swordDrill) completeChapterAction(event);
      else if(!practice) startSwordDrill();
      else if(practiceCount()===3) {
        practice=undefined;
        completeChapterAction(event);
      } else say('Chém trúng cả ba cọc trong sân rồi trở lại nhận linh khí.');
      return;
    }
    const {title,objective,reward}=view.work.find(work=>work.id===event);
    const accepted=view.acceptedWork.includes(event);
    const tierId=hero.player.tier.id;
    const earned=Math.min(reward,view.cost-view.essence);
    const rewardText=earned ? '+'+earned+' linh khí' : undefined;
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

  function interactBreathing(npc,{title}) {
    const objective='Ở gần Hộ pháp Trấn Uyên và ngồi thiền (V) liên tục đủ 3 giây.';
    if(breathReady) {
      return converse(npc,{kind:'turn-in',title,objective,actionLabel:'Hoàn thành',
        text:'Khí tức đã đều qua ba nhịp. Ngươi có thể giữ mạch ổn định khi gặp hàn khí ở Trấn Uyên.'},()=>{
        if(breathReady) completeChapterAction('breath');
      });
    } else if(breathAccepted) {
      return converse(npc,{title,objective,text:'Ngồi lại cạnh ta và giữ hơi thở đều. Hãy ở yên trong vòng đá cho tới khi kết thúc.'});
    } else {
      return converse(npc,{kind:'offer',title,objective,actionLabel:'Nhận nhiệm vụ',
        text:'Muốn đi qua mạch lạnh, trước hết phải giữ được chân khí. Hãy ngồi thiền cạnh ta và cảm nhận trọn ba nhịp thở.'},()=>{
        if(chapterOneView(hero.player).step!=='sect-breath') return;
        breathAccepted=true;
        say('Ấn V hoặc nút ngồi thiền. Giữ một nhịp thở đều cạnh ta để hoàn thành bài tập.');
      });
    }
  }

  function interactChapter(npc,action,view) {
    const {step,title,objective,hint,canCultivate}=view;
    if(action===chapterWork[npc.id]) return interactWork(npc,action,view);
    if(action.event==='breath') return interactBreathing(npc,view);
    if(!action.event && !canCultivate) return converse(npc,{title,objective,text:hint});
    return converse(npc,{kind:'turn-in',title,objective,
      text:action.text ?? 'Linh khí đã đủ. Hãy dẫn khí theo mạch, giữ tâm ổn định và thử vận công lên tầng kế tiếp.',
      actionLabel:action.event?'Hoàn thành':'Vận công'},()=>{
      if(chapterOneView(hero.player).step===step) completeChapterAction(action.event);
    });
  }

  function interactGuide(npc,action,view=story) {
    const {id}=npc;
    if(id==='escort' && needsAwakening()) {
      return converse(npc,{kind:'offer',title:'Lễ thức tỉnh Linh căn',actionLabel:'Chạm Đá Thử Linh',
        text:'Đây là Đá Thử Linh của Sơn Môn. Đặt tay lên mặt đá và tĩnh tâm. Linh căn sẽ tự hiện khi đá nhận được khí tức của ngươi.',
        objective:'Chạm Đá Thử Linh tại Sơn Môn.',reward:'Thức tỉnh Linh căn'},()=>{
        if(!needsAwakening()) return;
        const {rootIds}=hero.player.awakenSpiritRoots();
        const names=rootIds.map(rootId=>getSpiritRoot(rootId).name).join(' · ');
        say(`Đá Thử Linh đã thức tỉnh linh căn của bạn. ${names}. Xem kết quả trong bảng Linh căn.`);
      });
    } else if(action) return interactChapter(npc,action,view);
    else if(requiresAwakening() && (id==='elder' || id==='librarian' || id==='warden')) {
      return converse(npc,{text:'Hãy trở lại Sơn Môn và chạm Đá Thử Linh trước khi nhập môn.'});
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
    if(guideIdentity[id]) {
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
      const sealed=state.sealed;
      state.sealed ||= runeHits.size===3;
      if(state.sealed && !sealed) hud.onChapterProgress?.();
      say(state.sealed?'Ba trụ đã sáng, nhưng hơi lạnh vẫn chảy ngược trên ấn. Hãy báo Hộ pháp.':'Hãy đánh thức cả ba trụ đá quanh ấn môn.');
    }
    update(0);
  }

  function activeGuide() {
    if(requiresAwakening() || story?.step==='awakening') return 'escort';
    const selected=workGuide(trackedWork);
    if(selected) return selected.id;
    if(story) return chapterActions[story.step]?.guide ?? cultivationGuides[story.step];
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
    if(!current) return;
    if(id===current.step) {
      const guide=id==='awakening' ? 'escort' : chapterActions[id]?.guide ?? cultivationGuides[id];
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
    trackedWork=id===current.step ? undefined : id;
    if(guideIdentity[point.id]) return {x:point.x,y:point.y,radius:16,npcId:point.id};
    if(point.type==='target' || point.type==='rune') return {x:point.x,y:point.y+20,radius:8};
    return {x:point.x,y:point.y,radius:16};
  }

  function openChapterDialogue(id) {
    if(!hud.openQuestDialogue || hero.hp<=0) return false;
    const current=currentChapter();
    const npc=chapterTarget(id,current);
    if(!npc || !guideIdentity[npc.id] || !inReach(npc)) return false;
    const action=id===current.step ? chapterAction(current,npc.id) : workAction(current,npc.id);
    return Boolean(interactGuide(npc,action,current));
  }

  return {update,interact,activeGuide,questMarker,chapterDestination,openChapterDialogue,chapterWorkProgress,
    trackedChapterWork:()=>trackedWork};
}
