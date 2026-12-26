import {metEncounter} from '../../quests/encounters.js';
import {createStoryMarks} from '../../quests/story-marks.js';
import {encounterTalk, openToday} from '../../story/scenes.js';
import {stormShoal} from '../../story/storm-stage.js';
import {zoneAt} from './layout.js';
import {brokenPost, patrolSpot, vineGate} from './story-layout.js';

// Cơ duyên trên Liên Vụ Đàm: hôm nào bãi rễ động thì cứu được Mạc Tầm, từ lần sau là săn Thanh Đằng.
// Đã cứu rồi thì hôm nào cũng dìu Mạc Tầm về được. Hôm nào có kiếp vân thì Hắc Giao ở Lạch Nước Sâu, dưới thác.
export function createLakeStory(hero, hud) {
  const {player} = hero;
  const meet = scene => () => hud.openQuestDialogue?.(encounterTalk(player, scene, () => hud.enterStory?.(scene)));

  const scenery = () => {
    const rescued = metEncounter(player, 'rescue');
    return {rescued, roots:openToday(player,'hunt'), waiting:rescued && !metEncounter(player, 'escort'), storm:openToday(player, 'hac-giao')};
  };
  const story = createStoryMarks({hero, hud, zone:zoneAt, idleObjective:'Dạo quanh Liên Vụ Đàm', canInteract:() => hero.hp > 0,
    places() {
      const {rescued, waiting, storm} = scenery(), nest = rescued ? {x:vineGate.x, y:vineGate.y, omen:'roots', lift:49, label:'Lội vào bãi rễ', act:meet('hunt')}
        : {x:brokenPost.x, y:brokenPost.y + 13, omen:'rescue', lift:36, label:'Gọi người bên cọc gãy', act:meet('rescue')};
      return [
        ...(waiting ? [{x:patrolSpot.x, y:patrolSpot.y + 10, omen:'escort', lift:59, label:'Nói chuyện với Mạc Tầm', act:meet('escort')}] : []),
        ...(openToday(player, 'hunt') ? [nest] : []),
        ...(storm ? [{...stormShoal, omen:'storm', label:'Nhìn lên kiếp vân', act:meet('hac-giao')}] : [])
      ];
    }
  });
  return {...story, scenery};
}
