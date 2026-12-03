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
  let speech='', speechTime=0, nearby;
  const trainingHits=state.trainingHits ??= new Set();
  const runeHits=state.runeHits ??= new Set();
  restoreHits(training,trainingHits);
  restoreHits(runes,runeHits);
  const seal={id:'seal', x:2845,y:1596,label:'Chạm phong ấn'};

  function say(message) {
    speech=message;
    speechTime=5.8;
  }

  function objective() {
    if(state.sealed) return 'Đã hoàn thành thử luyện nhập môn';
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
    rememberHits(training,trainingHits);
    rememberHits(runes,runeHits);
    state.drilled ||= trainingHits.size===3;
    if(!state.trialReady && state.elder && state.library && state.herbs.size===herbs.length) {
      state.trialReady=true;
      say('Bạn đã đủ điều kiện nhận thử luyện của Hộ pháp Trấn Uyên.');
    }
    speechTime=Math.max(0,speechTime-dt);
    const candidates=[...guides,ritualTablet,astrolabe];
    if(state.elder) candidates.push(...herbs.filter(herb=>!state.herbs.has(herb.id)));
    if(state.warden) candidates.push(seal);
    nearby=undefined;
    let closest=38;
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
      const label=nearby.id==='librarian' ? 'Nói chuyện với Thủ các' :
        nearby.label ?? (nearby.kind===undefined?nearby.name:'Hái '+nearby.name);
      if(interactLabel.textContent!==label) interactLabel.textContent=label;
    }
  }

  function interact() {
    if(!nearby) return;
    const {id,name,kind}=nearby;
    if(kind!==undefined) {
      if(state.herbs.has(id)) return;
      state.herbs.add(id);
      hud.receiveRewards?.([{label:name, amount:1, tone:'material'}]);
      say('Đã thu '+name);
    } else if(id==='astrolabe') {
      say('Thiên Nghi ghi lại đường đi của các vì sao. Cầu phía đông dẫn đến Tàng Vân Các.');
    } else if(id==='ritual') {
      say('Đài Minh Tâm. Lên bậc phía bắc để đến chính điện. Võ đài ở cánh đông, cầu Vấn Kiếm ở cánh tây.');
    } else if(id==='elder' && !state.drilled) {
      say('Trước hết hãy sang Vấn Kiếm Phong và chém đủ ba cọc.');
    } else if(id==='elder') {
      state.elder=true;
      say(guidance.elder);
    } else if(id==='librarian') {
      state.library=true;
      say(guidance.librarian);
    } else if(id==='warden') {
      if(state.trialReady) {
        state.warden=true;
        say(guidance.warden);
      } else {
        say('Hãy trình diện Trưởng lão, tìm đủ ba vị thuốc và gặp Thủ các Tàng Vân trước khi nhận thử luyện.');
      }
    } else if(id==='seal') {
      state.sealed ||= runeHits.size===3;
      say(state.sealed?'Ấn môn đã yên. Bạn đã hoàn thành thử luyện nhập môn.':'Hãy đánh thức cả ba trụ đá quanh ấn môn.');
    } else say(guidance[id]);
    update(0);
  }

  return {update,interact};
}
