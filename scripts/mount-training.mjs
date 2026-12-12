import {craneFeedBondPerFood} from '../src/characters/crane.js';

export function feedMount(animal,name,stock,food,amount,plan) {
  if (!Number.isSafeInteger(amount) || amount<1) return {error:'Số phần thức ăn phải là số nguyên dương.'};
  const {xpPerFood,xpRemaining,bondRemaining,useful}=plan;
  if (!useful) return {error:name+' đã đạt giới hạn kinh nghiệm và thân mật của bậc này.'};
  if (amount>(stock[food]??0)) return {error:'Chưa đủ Thức Ăn Linh Thú.'};
  if (amount>useful) return {error:`${name} còn có thể ăn tối đa ${useful} phần.`};
  const xp=Math.min(xpRemaining,amount*xpPerFood);
  const bond=Math.min(bondRemaining,amount*craneFeedBondPerFood);
  stock[food]-=amount;
  animal.xp+=xp;
  animal.bond+=bond;
  const gains=[xp?`+${xp} EXP`:'',bond?`+${bond} thân mật`:''].filter(Boolean);
  return {message:`Đã cho ${name} ăn ${amount} phần · ${gains.join(' · ')}.`,gifts:[]};
}

export function allocateMountPoints(profile,name,allocations,singlePoint) {
  const request=singlePoint===undefined?allocations:{[singlePoint]:1};
  if (!request || typeof request!=='object' || Array.isArray(request)) return {error:'Phân bổ điểm tiềm năng không hợp lệ.'};
  const changes=Object.entries(request);
  if (changes.some(([key,points])=>!Object.hasOwn(profile.attributes,key) || !Number.isSafeInteger(points) || points<0)) {
    return {error:'Phân bổ điểm tiềm năng không hợp lệ.'};
  }
  const total=changes.reduce((sum,[,points])=>sum+points,0);
  if (!total) return {error:'Hãy chọn ít nhất một điểm tiềm năng.'};
  if (total>profile.points) return {error:`${name} còn ${profile.points} điểm tiềm năng để phân bổ.`};
  for (const [key,points] of changes) profile.attributes[key]+=points;
  return {message:singlePoint?'Đã cộng tiềm năng.':`Đã phân bổ ${total} điểm tiềm năng.`,gifts:[]};
}
