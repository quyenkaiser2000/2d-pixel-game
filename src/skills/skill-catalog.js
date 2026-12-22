import { techniques } from './sword-combo.js';
import { flyingSwordEffect, flyingSwordSkillId } from './flying-sword.js';
import { swordDomainEffect, swordDomainSkillId } from './sword-domain.js';
import { heavenBladeEffect, heavenBladeSkillId } from './heaven-blade.js';
import { swordGuardEffect, swordGuardSkillId } from './sword-guard.js';

import {moonSwordSkill} from './moon-sword.js';
import {heavenSwordSkill} from './heaven-sword.js';
import {guardianSwordSkill} from './guardian-sword.js';
import {phaPhongKiemSkill} from './pha-phong-kiem.js';
import {swordSweepSkill} from './sword-sweep.js';
import {swordArts} from './sword-arts.js';
import {daoSkills} from './dao-catalog.js';
import {foundationSkills} from './foundation-skills.js';

const swordStageDescriptions = {
  'hoanh-tram': 'Chém ngang vùng trước mặt.',
  'nghich-vu': 'Chém ngược ở tầm gần.',
  'xuyen-tuyet': 'Tiến bước, đâm xa theo đường hẹp.'
};

const swordCultivatorSkills = Object.freeze([
  Object.freeze({
    id:'kiem-khi',
    name:'Kiếm Khí',
    kind:'active',
    fixedSlot:1,
    startsLearned:true,
    icon:'sword-qi',
    description:'Nhấn liên tiếp 3 lần để nối ba thức kiếm. Giữ hướng để vừa di chuyển vừa chém. Khóa mục tiêu để đánh khi chạy ngang hoặc lùi.',
    damageStages:techniques.map(({id, name, damageMultiplier}) => ({
      name, damageMultiplier, description:swordStageDescriptions[id]
    })),
    action:'basic-attack',
    qiCost:0,
    cooldown:0
  }),
  Object.freeze({
    id:flyingSwordSkillId,
    name:'Ngự Kiếm Phi Hồng',
    kind:'active',
    icon:flyingSwordSkillId,
    description:'Kéo đến mục tiêu rồi thả để kết kiếm luân 20 thanh. Có thể di chuyển khi phóng kiếm. Mỗi thanh chốt vị trí mục tiêu ' +
      'lúc rời vòng và cắm thẳng xuống đó, gây 32% Tấn công. Thanh cuối cắm xong thì kiếm trận nổ, ' +
      'gây 440% Tấn công trong vùng. Chạy hoặc lướt khỏi vòng đỏ để né.',
    damageStages:Object.freeze([
      Object.freeze({name:'Phi kiếm ×20', damageMultiplier:flyingSwordEffect.bladeMultiplier, description:'Mỗi thanh cắm trúng một lần.'}),
      Object.freeze({name:'Kiếm trận nổ', damageMultiplier:flyingSwordEffect.explosionMultiplier, description:'Nổ tại điểm thanh cuối cắm xuống.'})
    ]),
    effect:flyingSwordEffect,
    action:'flying-sword',
    qiCost:20,
    cooldown:12
  }),
  Object.freeze({
    id:swordDomainSkillId,
    name:'Kiếm Vực',
    kind:'active',
    icon:swordDomainSkillId,
    description:`Bay lên và chỉ kiếm lên trời để mở Kiếm Vực bán kính ${swordDomainEffect.radius} tại vị trí thi triển. ` +
      'Trận kiếm lơ lửng trên tâm, dẫn mưa kiếm khí ghim xuống trong 3 giây. Mỗi nhịp gây 10% Tấn công. ' +
      'Khi khép trận, kiếm khí hội tụ rồi nổ 120% Tấn công. ' +
      'Đòn trúng đầu tiên khiến quái choáng 2 giây rồi chậm 2 giây. Người chơi choáng 0,65 giây rồi chậm. ' +
      'Hầu hết boss không bị choáng.',
    damageStages:Object.freeze([
      Object.freeze({name:'Kiếm khí ×10', damageMultiplier:swordDomainEffect.pulseMultiplier, description:'Mỗi 0,3 giây trong vùng.'}),
      Object.freeze({name:'Kiếm trận nổ', damageMultiplier:swordDomainEffect.explosionMultiplier, description:'Khi vùng khép lại.'})
    ]),
    effect:swordDomainEffect,
    action:'sword-domain',
    qiCost:25,
    cooldown:18
  }),
  Object.freeze({
    id:swordGuardSkillId,
    name:'Kiếm Khí Hộ Thể',
    kind:'active',
    icon:swordGuardSkillId,
    description:'Một thanh kiếm hiện sau gáy, tỏa kiếm khí hộ thể quanh người tối đa 4 giây. Kỹ năng đầu tiên của đối thủ trúng bạn bị chặn trọn cả lần thi triển ' +
      '(mọi nhát, choáng, chậm và vụ nổ), rồi hộ thể vỡ. Chém thường không làm vỡ hộ thể. Không dùng được khi đang choáng.',
    damageStages:Object.freeze([]),
    effect:swordGuardEffect,
    action:'sword-guard',
    qiCost:15,
    cooldown:20
  }),
  Object.freeze({
    id:heavenBladeSkillId,
    name:'Thiên Kiếm Trảm',
    kind:'active',
    icon:heavenBladeSkillId,
    description:'46 thanh kiếm từ bốn phía bay về hội tụ trên đầu thành một cự kiếm rực sáng, ngả ra sau lấy đà rồi bổ xuống ' +
      'một dải thẳng dài 170, rộng 30. Kéo để chọn hướng bổ kiếm, kể cả khi đang khóa mục tiêu. Dải đất nổ nối tiếp từ gần ra xa. ' +
      'Có thể bước chậm khi tụ lực. Dừng chân lúc bổ kiếm. Dải báo trên đất cho đối thủ thời gian né hoặc dùng Hộ thể.',
    damageStages:Object.freeze([
      Object.freeze({name:'Nửa gần', damageMultiplier:heavenBladeEffect.multiplier + heavenBladeEffect.nearBonus, description:'Nửa dải sát người thi triển.'}),
      Object.freeze({name:'Nửa xa', damageMultiplier:heavenBladeEffect.multiplier, description:'Nửa dải phía xa.'})
    ]),
    effect:heavenBladeEffect,
    action:'heaven-blade',
    qiCost:25,
    cooldown:14
  }),
  moonSwordSkill,
  heavenSwordSkill,
  guardianSwordSkill,
  phaPhongKiemSkill,
  swordSweepSkill,
  ...Object.values(swordArts),
  ...daoSkills,
  // Căn Cơ dùng chung cho mọi loại tu, xếp sau võ kỹ của đạo thống.
  ...foundationSkills
]);

const catalogsByClass = new Map([['kiem-tu', swordCultivatorSkills]]);
const emptyCatalog = Object.freeze([]);

export function getSkillCatalog(classId) {
  return catalogsByClass.get(classId) ?? emptyCatalog;
}
