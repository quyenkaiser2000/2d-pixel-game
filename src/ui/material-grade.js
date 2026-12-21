import {materialGrade,materialGrades} from '../characters/material-grades.js';

export function gradeMaterial(node,id,part='name'){
  const grade=materialGrade(id);
  if(grade){
    node.dataset.rarity=grade;
    node.dataset.rarityPart=part;
    if(part==='icon')node.title=materialGrades[grade];
  }
  return node;
}
