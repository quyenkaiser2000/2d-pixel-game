export const craneMap = 'khe-truc';
export const craneFlightMs = 1200;
export const craneFlightCooldown = 12_000;
export const craneBait = 'moi-thu-hac';
export const craneFood = 'thuc-an-linh-thu';
export const craneFeather = 'long-hac-rung';
export const craneQuill = 'linh-vu-so-khai';
export const craneJourney = 'hac';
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
export const craneSites = Object.freeze([
  point('hac-ba-o','Bãi thuần hóa Hạc',811,496),
  point('hac-than-phap','Dã Hạc nhanh nhẹn',832,481,{trait:1}),
  point('hac-phong-thu','Dã Hạc bền bỉ',831,509,{trait:2}),
  point('hac-ngo-tinh','Dã Hạc sáng dạ',810,528,{trait:3}),
  point('hac-bai-lau','Dấu Hạc ở bãi lau',865,557),
  point('hac-linh-vu','Hạc bị thương',990,570),
  point('hac-bai-dap','Bãi đáp tiến hóa',947,535),
  point('hac-tran-gio','Bãi thử thách Trấn Gió',1074,624),
  point('hac-ho-tong','Bắt đầu hộ tống Hạc',848,519),
  point('hac-bao-ve-bai-dap','Bảo vệ bãi đáp',1201,601),
  ...craneRoutes.map(route=>point(route.id,route.name,route.x,route.y,{route}))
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
  return {
    name:craneCustomName(data?.name), bond:cap(data?.bond,100), attributes, gear, gearOn,
    skills:validList(data?.skills,craneSkills.map(skill=>skill.id)),
    manuals:validList(data?.manuals,craneSkills.map(skill=>skill.id)),
    support:craneSkills.some(skill=>skill.id===data?.support)?data.support:'',
    practice:cap(data?.practice,100), deployed:data?.deployed===true,
    selected:craneMountIds.includes(data?.selected)?'hac':data?.selected==='hac'?'hac':'con',
    routes:validList(data?.routes,craneRoutes.map(route=>route.id)), highTalent:cap(data?.highTalent,2),
    healed:data?.healed===true, elite:data?.elite===true,
    escort:[0,1,2,3,4].includes(data?.escort)?data.escort:0,
    ribbon:data?.ribbon===true
  };
}
export function craneProfile(player) {
  const stock=player?.equipment?.materials;
  const trait=stock?.[craneProgress.trait];
  if (![1,2,3].includes(trait)) return;
  const xp=stock[craneProgress.xp]??0;
  const level=craneXpThresholds.filter(amount=>xp>=amount).length;
  const tier=Math.min(craneNames.length,Math.max(1,stock[craneProgress.tier]??1));
  const bird=restoreCrane(player.journeys?.[craneJourney]);
  const points=Math.max(0,level-1-Object.values(bird.attributes).reduce((sum,count)=>sum+count,0));
  return {...bird,trait,xp,level,tier,talent:stock[craneProgress.talent]??0,points};
}
export function craneGearLevel(profile,id) {
  return profile?.gearOn?.includes(id)?profile.gear[id]:0;
}
export function craneSpeedBonus(profile) {
  return (profile?.trait===1?.02:0)+craneGearLevel(profile,'yen')*.008+(profile?.attributes?.agility??0)*.001;
}
export function craneFlightPosition({from,to},progress) {
  return {x:from.x+(to.x-from.x)*progress,y:from.y+(to.y-from.y)*progress};
}
export function craneFlightHeight(progress) {
  return 66*Math.sin(Math.PI*progress);
}
