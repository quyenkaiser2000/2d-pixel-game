import {createStoryMarks} from '../../quests/story-marks.js';
import {zoneAt} from './layout.js';
import {brokenPost, floodPosts, lookout, northStump, westPool} from './story-layout.js';

const mainMarks = {
  'lake-posts':{event:'posts', x:brokenPost.x, y:brokenPost.y + 13, lift:14, label:'Tìm giữa ba tảng đá', main:true, lookout,
    clues:Object.fromEntries(Object.entries(floodPosts).map(([id, {x, y}]) => [id, {x, y:y + 9, lift:58, label:'Đọc chữ khắc trên cọc lũ'}])),
    decoys:[
      {x:westPool.x, y:westPool.y + 8, label:'Tìm quanh vũng bè dồn',
        reply:'Bè sen dồn hết về đây, vậy đây là cuối dòng. Cọc thứ ba đứng ở đầu dòng, phía bè trôi tới.'},
      {x:northStump.x, y:northStump.y + 11, lift:14, label:'Tìm quanh gốc cây mục',
        reply:'Chỉ là gốc liễu mục, không có vạch sơn đo nước. Bè sen cũng không trôi qua chỗ này.'}
    ]}
};

export function createLakeStory(hero, hud) {
  return createStoryMarks({hero, hud, zone:zoneAt, idleObjective:'Dạo quanh Liên Vụ Đàm', mainMarks,
    canInteract:() => hero.hp > 0});
}
