export const craneMap = 'khe-truc';
export const craneFlightMs = 1200;
export const craneFlightCooldown = 12_000;
export const craneBait = 'moi-thu-hac';
export const craneFood = 'thuc-an-linh-thu';
export const craneFeedBondPerFood = 5;
export const craneFeather = 'long-hac-rung';
export const craneQuill = 'linh-vu-so-khai';
export const craneJourney = 'hac';
export const mountSlotCount=5;
export const legacyCraneId='legacy';
export const cranePotentialMin=480;
export const cranePotentialMax=544;
export const cranePotentialParts=4;
const validCraneId=id=>id===legacyCraneId || typeof id==='string' && /^[a-f0-9-]{36}$/.test(id);
export const craneProgress = Object.freeze({
  trait:'hac-to-chat', xp:'hac-kinh-nghiem', tier:'hac-bac', talent:'hac-thien-phu'
});

export const craneTraits = ['','Nhanh nhẹn','Bền bỉ','Sáng dạ'];
export const craneTraitNotes = ['','Cưỡi nhanh hơn 2%.','Đạp Gió hồi nhanh hơn 1,5 giây.','Nhận thêm kinh nghiệm và luyện kỹ năng nhanh hơn.'];
export const craneTalents = ['','Thuận Phong','Hồi Phong'];
export const craneHighTalents = ['','Vũ Dực','Thanh Âm'];
export const craneXpThresholds = [0,20,50,90,140,...Array.from({length:45},(_,i)=>140+55*(i+1)+(i+1)*(i+1))];
export const craneMountIds = ['da-hac','linh-hac','bach-hac','van-hac','tien-hac'];
export const craneNames = ['Dã Hạc','Linh Hạc','Bạch Hạc','Vân Hạc','Tiên Hạc'];
export const craneAttributes = {life:'Sinh lực',guard:'Phòng ngự',agility:'Thân pháp',power:'Công kích'};

export const craneSkills = [
  {id:'thanh-phong',name:'Thanh Phong',tier:3,practice:0,cooldown:14_000},
  {id:'vu-ho',name:'Vũ Hộ',tier:3,practice:6,manual:'hac-bi-kip-vu-ho',cooldown:22_000},
  {id:'dan-phong',name:'Dẫn Phong',tier:4,practice:10,manual:'hac-bi-kip-dan-phong',cooldown:28_000}
];
export const craneGear = [
  {id:'yen',name:'Yên Hạc',cost:{[craneFeather]:12,'hac-van-thach':1},enhance:'hac-van-thach'},
  {id:'vu',name:'Linh Vũ',cost:{[craneFeather]:10,'hac-van-thach':2},enhance:'hac-van-thach'}
];
export const craneEvolutions = [
  {level:5, feathers:6, item:craneQuill, name:'Linh Vũ Sơ Khai', trial:'hac-linh-vu'},
  {level:12, feathers:10, item:'hac-vuot-gio', name:'Linh Vũ Vượt Gió', trial:'hac-luong-gio'},
  {level:22, feathers:16, item:'hac-van-thach', name:'Vân Thạch', trial:'hac-tran-gio'},
  {level:35, feathers:24, item:'hac-tien-vu', name:'Linh Vũ Tiên Hạc', trial:'hac-ho-tong'}
];
export const craneMaterials = [
  {id:'hac-vuot-gio',label:'Linh Vũ Vượt Gió',source:'Ba luồng gió Khe Trúc'},
  {id:'hac-van-thach',label:'Vân Thạch',source:'Trúc Nha Trấn Gió'},
  {id:'hac-tien-vu',label:'Linh Vũ Tiên Hạc',source:'Hộ tống qua Khe Trúc'},
  {id:'hac-bi-kip-vu-ho',label:'Bí kíp Vũ Hộ',source:'Trúc Nha Trấn Gió'},
  {id:'hac-bi-kip-dan-phong',label:'Bí kíp Dẫn Phong',source:'Trúc Nha Trấn Gió; hộ tống'}
];
export const craneElite = 'truc-nha-tran-gio';
export const craneEscortGuard = 'truc-nha-pha-gio';
export const craneEscortLanding={x:1201,y:601,radius:76};
export const craneCaptureMs=2400;
export const craneRespawnMs=30_000;
export const craneCaptureRange=32;
export const craneFlockBounds=Object.freeze({left:901,right:1205,top:269,bottom:319});

const point=(id,name,x,y,extra)=>Object.freeze({id,name,map:craneMap,x,y,...extra});
export const craneRoutes = [
  {id:'hac-luong-gio',name:'Luồng gió Bãi Lau',x:833,y:535,to:{x:948,y:535},long:{x:982,y:535},tier:2},
  {id:'hac-gio-hanh-lang',name:'Luồng gió Hành Lang',x:960,y:526,to:{x:1085,y:554},long:{x:1120,y:560},tier:2},
  {id:'hac-gio-bo-truc',name:'Luồng gió Bờ Trúc',x:1095,y:565,to:{x:1227,y:640},long:{x:1240,y:657},tier:2},
  {id:'hac-gio-ho-tong-1',name:'Luồng hộ tống qua hồ',x:866,y:516,to:{x:1106,y:527},long:{x:1123,y:527},tier:4,escort:1,ms:1900},
  {id:'hac-gio-ho-tong-2',name:'Luồng hộ tống đến bãi đáp',x:1110,y:536,to:{x:1214,y:605},long:{x:1228,y:615},tier:4,escort:2,ms:1700},
  {id:'hac-gio-tien',name:'Tiên Lộ',x:838,y:440,to:{x:1225,y:460},long:{x:1235,y:461},tier:5,ms:2350}
];
export const craneRouteById=id=>craneRoutes.find(route=>route.id===id);
export const craneFlockGuide=point('hac-dan-hoang','Bãi Dã Hạc',872,292);
export const wildCraneSites=Object.freeze(Array.from({length:5},(_,index)=>
  Object.freeze({id:`hac-hoang-${index+1}`,map:craneMap})));
export const wildCraneSite=id=>wildCraneSites.find(site=>site.id===id);

export const craneSites = Object.freeze([
  point('hac-ba-o','Trạm Mồi Thuần Hạc',696,492,{range:25}),
  point('hac-bai-lau','Bãi Lau · Thức ăn và lông Hạc',462,557,{range:26}),
  point('hac-linh-vu','Hạc bị thương',850,751,{range:26}),
  point('hac-bai-dap','Bãi đáp tiến hóa',640,804,{range:27}),
  point('hac-tran-gio','Bãi thử thách Trấn Gió',1074,624,{range:25}),
  point('hac-ho-tong','Trạm hộ tống đàn Hạc',762,506,{range:26}),
  point('hac-bao-ve-bai-dap','Bảo vệ bãi đáp',1201,601,{range:26}),
  ...craneRoutes.map(route=>point(route.id,route.name,route.x,route.y,{route,range:22}))
]);
export const craneFlightEntry = craneSites.find(site=>site.id==='hac-luong-gio');
export const craneFlightExit = craneRoutes[0].to;

const cap=(number,max)=>Number.isSafeInteger(number) && number>=0?Math.min(number,max):0;
const validList=(array,allowed)=>Array.isArray(array)?[...new Set(array.filter(value=>allowed.includes(value)))]:[];

export function craneCustomName(value) {
  if (typeof value!=='string') return '';
  const name=value.normalize('NFC').trim().replace(/ +/g,' ');
  return /^[\p{L}\p{N}][\p{L}\p{M}\p{N} -]{1,23}$/u.test(name)?name:'';
}
export function restoreCrane(data) {
  const gear=Object.fromEntries(craneGear.map(({id})=>[id,cap(data?.gear?.[id],4)]));
  const gearOn=validList(data?.gearOn,craneGear.map(item=>item.id)).filter(id=>gear[id]>0);
  const attributes=Object.fromEntries(Object.keys(craneAttributes).map(id=>[id,cap(data?.attributes?.[id],49)]));
  const tier=Math.max(1,cap(data?.tier,craneNames.length));
  const potential=Array.from({length:cranePotentialParts},(_,index)=>
    Math.max(cranePotentialMin,cap(data?.potential?.[index],cranePotentialMax)));
  return {
    id:validCraneId(data?.id)?data.id:legacyCraneId,
    trait:[1,2,3].includes(data?.trait)?data.trait:0,
    tier,xp:cap(data?.xp,craneXpThresholds.at(-1)),
    talent:tier>=2 && [1,2].includes(data?.talent)?data.talent:0,
    potential,name:craneCustomName(data?.name), bond:cap(data?.bond,100), attributes, gear, gearOn,
    skills:validList(data?.skills,craneSkills.map(skill=>skill.id)),
    manuals:validList(data?.manuals,craneSkills.map(skill=>skill.id)),
    support:craneSkills.some(skill=>skill.id===data?.support)?data.support:'',
    practice:cap(data?.practice,100), deployed:data?.deployed===true,
    routes:validList(data?.routes,craneRoutes.map(route=>route.id)), highTalent:cap(data?.highTalent,2),
    healed:data?.healed===true, elite:data?.elite===true,
    escort:[0,1,2,3,4].includes(data?.escort)?data.escort:0,
    ribbon:data?.ribbon===true
  };
}
export function restoreCraneRoster(saved,materials) {
  if (Array.isArray(saved?.slots)) {
    const ids=new Set();
    const slots=Array.from({length:mountSlotCount-1},(_,index)=>{
      const record=saved.slots[index];
      if (!validCraneId(record?.id) || ![1,2,3].includes(record?.trait) || ids.has(record.id)) return null;
      ids.add(record.id);
      return restoreCrane(record);
    });
    const active=slots.find(bird=>bird?.id===saved.activeId && bird) ?? slots.find(Boolean);
    const deployed=slots.find(bird=>bird?.deployed && bird.tier>=3);
    for (const bird of slots) if (bird && bird!==deployed) bird.deployed=false;
    return {slots,activeId:active?.id??null,selected:active && saved.selected==='hac'?'hac':'con'};
  }
  const trait=materials?.[craneProgress.trait];
  if (![1,2,3].includes(trait)) return;
  // Earlier saves stored the active Hạc's level and talent in the materials table.
  const bird=restoreCrane({...saved,id:legacyCraneId,trait,xp:materials[craneProgress.xp],
    tier:materials[craneProgress.tier],talent:materials[craneProgress.talent]});
  const selected=saved?.selected==='hac' || craneMountIds.includes(saved?.selected)?'hac':'con';
  return {activeId:bird.id,selected,slots:[bird,...Array(mountSlotCount-2).fill(null)]};
}

export function activeCraneRecord(player) {
  const stable=player?.journeys?.[craneJourney];
  return stable?.slots?.find(bird=>bird?.id===stable.activeId);
}

export function craneEvolutionTrialDone(bird) {
  if (bird.tier===1) return bird.healed;
  if (bird.tier===2) return craneRoutes.filter(route=>route.tier===2).every(route=>bird.routes.includes(route.id));
  if (bird.tier===3) return bird.elite;
  return bird.escort===4;
}

export function craneAptitude(bird) {
  return bird.potential.reduce((total,point)=>total+point,0);
}

export function craneProfile(player,bird=activeCraneRecord(player)) {
  if (!bird) return;
  const level=craneXpThresholds.filter(amount=>bird.xp>=amount).length;
  const points=Math.max(0,level-1-Object.values(bird.attributes).reduce((sum,count)=>sum+count,0));
  return {...bird,level,points,aptitude:craneAptitude(bird),selected:player.journeys[craneJourney].selected};
}

export function craneFeedPlan(bird) {
  const xpPerFood=(bird.tier===1?30:60)*(bird.trait===3?1.2:1);
  return mountFeedPlan(bird,xpPerFood);
}

export function mountFeedPlan(animal,xpPerFood) {
  const xpCap=animal.tier===1?craneXpThresholds[4]:craneXpThresholds.at(-1);
  const xpRemaining=Math.max(0,xpCap-animal.xp);
  const bondRemaining=Math.max(0,100-animal.bond);
  const useful=Math.max(Math.ceil(xpRemaining/xpPerFood),Math.ceil(bondRemaining/craneFeedBondPerFood));
  return {xpPerFood,xpRemaining,bondRemaining,useful};
}

export function craneAptitudeFactor(profile) {
  const floor=cranePotentialParts*cranePotentialMin;
  return ((profile?.aptitude??floor)-floor)/(cranePotentialParts*(cranePotentialMax-cranePotentialMin));
}

export function craneGearLevel(profile,id) {
  return profile?.gearOn?.includes(id)?profile.gear[id]:0;
}
export function craneSpeedBonus(profile) {
  return (profile?.trait===1?.02:0)+craneGearLevel(profile,'yen')*.008+(profile?.attributes?.agility??0)*.001+craneAptitudeFactor(profile)*.012;
}
export function craneFlightPosition({from,to},progress) {
  return {x:from.x+(to.x-from.x)*progress,y:from.y+(to.y-from.y)*progress};
}
export function craneFlightHeight(progress) {
  return 66*Math.sin(Math.PI*progress);
}
