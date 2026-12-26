import {petFoodCamp,recordPetFoodKill} from '../quests/chapter-one.js';
import {createStoryMarks} from '../quests/story-marks.js';
import {arrivals} from '../npcs/people.js';
import {craneFlockGuide} from '../characters/crane.js';
import {huntSpecies} from './regional-hunts.js';
import {kheTrucLayout} from './khe-truc-layout.js';
import {presence} from '../net/presence.js';

const {dx,dy,role}=arrivals['khe-truc'];
const [x,y]=kheTrucLayout.spawn;
const master={x:x+dx,y:y+dy+9};
const talk='Dã Hạc ăn hạt trúc, mà Trúc Nha Thử tha hết hạt về hang. Hạ vài con ở phía đông lấy lại thức ăn, rồi hãy tới Bãi Dã Hạc. '+
  'Khóa một con, lại gần và đứng yên cho nó quen hơi. Lộc, Hổ, Côn thì không bắt được, chỉ nở ra từ trứng linh thú.';

// Nhiệm vụ linh thú đầu tiên ở Khê Trúc.
export function createKheTrucStory(hero,hud) {
  let story;
  const camp=huntSpecies.get(petFoodCamp).points;
  const rats={x:Math.round(camp.reduce((sum,[a])=>sum+a,0)/camp.length),y:Math.round(camp.reduce((sum,[,b])=>sum+b,0)/camp.length)};
  const meet=()=>hud.openQuestDialogue?.({speaker:role,kind:'offer',title:'Hỏi chuyện đàn Hạc',text:talk,
    objective:'Bắt một con Dã Hạc, cho ăn rồi cho ra trận.',reward:'5 Thức Ăn Linh Thú, 2 Thú Linh Thạch',
    onConfirm:()=>story.record('pet-master')});
  story=createStoryMarks({hero,hud,canInteract:()=>hero.hp>0,zone:()=>'Võ Quán Khê Trúc',idleObjective:'Dạo quanh Võ Quán Khê Trúc',
    mainMarks:{
      'pet-master':{event:'pet-master',...master,lift:58,label:'Nói chuyện với '+role,main:true,act:meet},
      'pet-food':{...rats,main:true,requiresCombat:true},
      'pet-capture':{x:craneFlockGuide.x+60,y:craneFlockGuide.y+14,main:true,requiresCombat:true}
    }});
  const stop=presence.onHuntDefeat(({t,kind})=>{
    if (t==='hunt-defeat' && kind===petFoodCamp && recordPetFoodKill(hero.player)) hud.onChapterProgress?.();
  });
  return {...story,dispose:stop};
}
