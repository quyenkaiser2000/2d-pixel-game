function skill(requiredSpiritRoot, definition) {
  return Object.freeze({
    ...definition,
    kind:'active',
    action:'spirit-root',
    requiredSpiritRoot,
    icon:definition.id,
    effect:Object.freeze(definition.effect),
    damageStages:Object.freeze((definition.damageStages ?? []).map(Object.freeze))
  });
}

const kim = {type:'line', range:104, lane:12, damageMultiplier:1.8, defensePierce:.35};
const moc = {type:'heal', fraction:.03, ticks:4, interval:1};
const thuy = {type:'area', range:88, offset:62, radius:32, damageMultiplier:1.05, slowFraction:.35, duration:3};
const hoa = {type:'cone', range:92, angle:40, damageMultiplier:1.35, burnMultiplier:.25, ticks:3, interval:1};
const tho = {type:'shield', fraction:.15, duration:5};

export const spiritRootSkills = Object.freeze([
  skill('kim', {
    id:'kim-phong-tram', name:'Kim Phong Trảm', qiCost:12, cooldown:7,
    description:'Phóng linh nhận theo một đường thẳng hẹp. Gây 180% Tấn công và bỏ qua 35% Phòng ngự của mục tiêu trúng chiêu.',
    effect:kim,
    damageStages:[{name:'Linh nhận', damageMultiplier:kim.damageMultiplier, description:'Xuyên qua các mục tiêu trên đường chém.'}]
  }),
  skill('moc', {
    id:'thanh-moc-hoi-nguyen', name:'Thanh Mộc Hồi Nguyên', qiCost:18, cooldown:18,
    description:'Dẫn mộc linh khí hồi 3% Máu tối đa cho bản thân mỗi giây trong 4 giây, tổng cộng 12% Máu tối đa.',
    effect:moc
  }),
  skill('thuy', {
    id:'han-thuy-an', name:'Hàn Thủy Ấn', qiCost:14, cooldown:9,
    description:'Đặt ấn lạnh dưới mục tiêu đang khóa trong tầm, hoặc theo hướng thi triển. Kẻ địch trong ấn nhận 105% Tấn công và giảm 35% tốc độ đi, chạy trong 3 giây.',
    effect:thuy,
    damageStages:[{name:'Hàn ấn', damageMultiplier:thuy.damageMultiplier, description:'Gây sát thương một lần khi ấn hình thành.'}]
  }),
  skill('hoa', {
    id:'liet-hoa-chuong', name:'Liệt Hỏa Chưởng', qiCost:16, cooldown:10,
    description:'Đẩy hỏa khí theo hình quạt trước mặt, gây 135% Tấn công. Mục tiêu trúng chiêu bị thiêu đốt thêm 25% Tấn công mỗi giây trong 3 giây.',
    effect:hoa,
    damageStages:[
      {name:'Hỏa chưởng', damageMultiplier:hoa.damageMultiplier, description:'Sát thương ngay khi trúng chưởng.'},
      ...Array.from({length:hoa.ticks}, (_, index) => ({
        name:`Thiêu đốt ${index + 1}`,
        damageMultiplier:hoa.burnMultiplier,
        description:`Sát thương sau ${(index + 1) * hoa.interval} giây.`
      }))
    ]
  }),
  skill('tho', {
    id:'thach-giap-quyet', name:'Thạch Giáp Quyết', qiCost:14, cooldown:15,
    description:'Tạo thạch giáp bằng 15% Máu tối đa trong 5 giây. Giáp hấp thụ sát thương từ quái sau khi tính Phòng ngự và vỡ khi hấp thụ hết.',
    effect:tho
  })
]);

const skillsByRoot = new Map(spiritRootSkills.map(skill => [skill.requiredSpiritRoot, skill]));

export function getSpiritRootSkill(rootId) {
  return skillsByRoot.get(rootId);
}
