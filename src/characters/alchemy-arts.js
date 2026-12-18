// Each column has a basic technique and a continuation. Save only choices, never points or odds.
export const arts=[
  {id:'fire',name:'Khống Hỏa',icon:'loot/hoa-tinh',step:2,text:'tỷ lệ luyện thành'},
  {id:'herbs',name:'Dược Lý',icon:'alchemy/herb',step:10,text:'cơ hội giữ lại từng nguyên liệu còn mất sau khi hoàn trả'},
  {id:'condense',name:'Ngưng Đan',icon:'loot/dan-yeu-huong',step:2,text:'tỷ lệ ra Thượng phẩm trước tinh luyện'},
  {id:'split',name:'Phân Đan',icon:'alchemy/core',step:2,text:'tỷ lệ bạo đan khi luyện thành',parent:'fire'},
  {id:'heart',name:'Đan Tâm',icon:'loot/dung-hoa-tam',step:5,text:'kinh nghiệm nghề mỗi mẻ, phần lẻ được tích lũy',parent:'herbs'},
  {id:'refine',name:'Tinh Luyện',icon:'loot/hai-linh-chau',step:4,text:'cơ hội tự nâng cả mẻ thêm một phẩm, tối đa Cực phẩm',parent:'condense'}
];
export const schools=[
  {id:'healer',name:'Dược Sư',icon:'loot/dai-hoi-xuan-dan',text:'+3% luyện thành và thêm 15% cơ hội giữ từng nguyên liệu còn mất khi thất bại.'},
  {id:'pyro',name:'Hỏa Sư',icon:'loot/hoa-tinh',text:'+5% bạo đan. Mỗi lần bạo đan thu được 2 hoặc 3 viên.'},
  {id:'sage',name:'Đan Đạo Sư',icon:'loot/hai-linh-chau',text:'+4% Thượng phẩm trước tinh luyện và 5% cơ hội nâng cả mẻ thêm một phẩm.'}
];
export const artLimit=3;
export const pointsPerGrade=2;
export function studyProfile(master,grade) {
  const levels={};
  let points=grade*pointsPerGrade;
  for (const {id,parent} of arts) {
    const n=master.arts?.[id];
    if (parent && (!levels[parent] || grade<2)) continue;
    if (!Number.isInteger(n) || n<1 || n>artLimit || n>points) continue;
    levels[id]=n;
    points-=n;
  }
  const school=grade>=3 && schools.find(s=>s.id===master.school);
  return {levels,points,school:school || null,grade};
}

export function restoreStudy(master,grade) {
  const {levels,school}=studyProfile(master,grade);
  const carry=master.carry;
  return {...(Object.keys(levels).length && {arts:levels}),...(school && {school:school.id}),
    ...(levels.heart && Number.isInteger(carry) && carry>0 && carry<100 && {carry})};
}

export function studyEffects({levels,school}) {
  const value=id=>(levels[id]??0)*arts.find(a=>a.id===id).step;
  return {
    success:value('fire')+(school?.id==='healer'?3:0),
    salvage:value('herbs')+(school?.id==='healer'?15:0),
    burst:value('split')+(school?.id==='pyro'?5:0),
    quality:value('condense')+(school?.id==='sage'?4:0),
    refine:value('refine')+(school?.id==='sage'?5:0),
    xp:value('heart')
  };
}

// Raise a batch by at most one grade, without recomputing the original drop weights.
export function finalGrades({ha,trung,thuong,cuc},rate) {
  return {ha:ha*(1-rate),trung:trung*(1-rate)+ha*rate,
    thuong:thuong*(1-rate)+trung*rate,cuc:cuc+thuong*rate};
}
