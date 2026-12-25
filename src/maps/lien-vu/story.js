import {metEncounter} from '../../quests/encounters.js';
import {createStoryMarks} from '../../quests/story-marks.js';
import {encounterTalk} from '../../story/scenes.js';
import {zoneAt} from './layout.js';
import {brokenPost, patrolSpot, vineGate} from './story-layout.js';

// Cơ duyên trên Liên Vụ Đàm: Mạc Tầm bị rễ giữ chân, rồi cần người dìu về; ổ Thanh Đằng thì còn mãi.
export function createLakeStory(hero, hud) {
  const {player} = hero;
  const meet = scene => () => hud.openQuestDialogue?.(encounterTalk(player, scene, () => hud.enterStory?.(scene)));

  const scenery = () => {
    const rescued = metEncounter(player, 'rescue');
    return {rescued, waiting:rescued && !metEncounter(player, 'escort')};
  };
  const story = createStoryMarks({hero, hud, zone:zoneAt, idleObjective:'Dạo quanh Liên Vụ Đàm', canInteract:() => hero.hp > 0,
    places() {
      const {rescued, waiting} = scenery();
      if (!rescued) return [{x:brokenPost.x, y:brokenPost.y + 13, lift:14, label:'Gọi người bên cọc gãy', act:meet('rescue')}];
      return [
        ...(waiting ? [{x:patrolSpot.x, y:patrolSpot.y + 10, lift:46, label:'Nói chuyện với Mạc Tầm', act:meet('escort')}] : []),
        {x:vineGate.x, y:vineGate.y, label:'Lội vào bãi rễ', act:meet('hunt')}
      ];
    }
  });
  return {...story, scenery};
}
