import {cranePotentialMax,cranePotentialMin,cranePotentialParts} from './crane.js';

// Một loại nguyên liệu cho mọi việc nâng cấp linh thú, chỉ rơi từ rương boss bí cảnh.
export const petStone='thu-linh-thach';
// Lộc, Hổ, Côn chỉ có từ trứng. Hạc bắt ở Bãi Dã Hạc.
export const petEggs=Object.freeze([
  {kind:'deer',id:'trung-loc',label:'Trứng Lộc',source:'Boss bí cảnh'},
  {kind:'tiger',id:'trung-ho',label:'Trứng Hổ',source:'Thắng Trấn Uyên'},
  {kind:'kun',id:'trung-con',label:'Trứng Côn',source:'Côn Tổ Bắc Minh'}
].map(Object.freeze));
export const eggOf=kind=>petEggs.find(egg=>egg.kind===kind);
export const eggById=id=>petEggs.find(egg=>egg.id===id);
export const petMaterials=Object.freeze([
  {id:petStone,label:'Thú Linh Thạch',source:'Boss bí cảnh'},
  ...petEggs.map(({id,label,source})=>({id,label,source}))
]);

// Trứng dư cho con cùng loài ăn, mỗi phần tư chất tăng chừng này tới mức cao nhất.
export const eggPotential=8;
export const potentialGain=animal=>animal.potential.reduce((sum,part)=>sum+Math.min(eggPotential,cranePotentialMax-part),0);

// roll(a, b): số nguyên ngẫu nhiên từ a tới b - 1. Dùng chung cho Hạc hoang và trứng nở.
export const rollPet=(roll,traits=4)=>({trait:roll(1,traits),
  potential:Array.from({length:cranePotentialParts},()=>roll(cranePotentialMin,cranePotentialMax+1))});
export const validPet=pet=>[1,2,3].includes(pet?.trait) && Array.isArray(pet.potential) && pet.potential.length===cranePotentialParts &&
  pet.potential.every(part=>Number.isInteger(part) && part>=cranePotentialMin && part<=cranePotentialMax);
