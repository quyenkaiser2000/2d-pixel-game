import { techniques } from './sword-combo.js';
import { spiritRootSkills } from './spirit-root-skills.js';
import { flyingSwordEffect, flyingSwordSkillId } from './flying-sword.js';

import {moonSwordSkill} from './moon-sword.js';
import {heavenSwordSkill} from './heaven-sword.js';
import {guardianSwordSkill} from './guardian-sword.js';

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
    description:'Nhấn liên tiếp 3 lần để nối ba thức kiếm. Chém theo 8 hướng hoặc hướng về mục tiêu đang khóa.',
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
    description:'Kết kiếm luân 20 thanh quay sau lưng, rồi phóng thành một tràng. Mỗi thanh chốt vị trí mục tiêu đang khóa ' +
      '(hoặc vùng phía trước) lúc rời vòng và cắm thẳng xuống đó, gây 32% Tấn công. Thanh cuối cắm xong thì kiếm trận nổ, ' +
      'gây 440% Tấn công trong vùng. Vòng báo đỏ hiện từ lúc kết kiếm luân; chạy hoặc lướt khỏi vòng là né được.',
    damageStages:Object.freeze([
      Object.freeze({name:'Phi kiếm ×20', damageMultiplier:flyingSwordEffect.bladeMultiplier, description:'Mỗi thanh cắm trúng một lần.'}),
      Object.freeze({name:'Kiếm trận nổ', damageMultiplier:flyingSwordEffect.explosionMultiplier, description:'Nổ tại điểm thanh cuối cắm xuống.'})
    ]),
    effect:flyingSwordEffect,
    action:'flying-sword',
    qiCost:20,
    cooldown:12
  }),
  moonSwordSkill,
  heavenSwordSkill,
  guardianSwordSkill
]);

const catalogsByClass = new Map([['kiem-tu', swordCultivatorSkills]]);

export function getSkillCatalog(classId) {
  const classSkills = catalogsByClass.get(classId);
  return classSkills ? Object.freeze([...classSkills, ...spiritRootSkills]) : spiritRootSkills;
}
