import { techniques } from './sword-combo.js';
import { spiritRootSkills } from './spirit-root-skills.js';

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
  })
]);

const catalogsByClass = new Map([['kiem-tu', swordCultivatorSkills]]);

export function getSkillCatalog(classId) {
  const classSkills = catalogsByClass.get(classId);
  return classSkills ? Object.freeze([...classSkills, ...spiritRootSkills]) : spiritRootSkills;
}
