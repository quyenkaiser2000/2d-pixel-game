import {combatSites} from './dung-nham/expedition-layout.js';
import {icePackSpecies} from './dong-bang-mach/pack-rules.js';
import {chapterCamps,sealRuin,snowElite,snowWildCamps} from './snow-camp-layout.js';

const line=(name,reach,width,windup,recovery,extra={})=>({name,shape:'line',reach,width,windup,recovery,...extra});
const circle=(name,reach,windup,recovery,extra={})=>({name,shape:'circle',reach,windup,recovery,...extra});
export const huntLeash=155;
const profiles={
  'truc-nha-tran-gio':[line('Gió quật',82,16,675,1000),circle('Lốc trúc',51,900,1180)],
  'truc-nha-pha-gio':[line('Xé màn gió',62,16,570,900,{charge:38})],
  'truc-nha-thu':[line('Vồ khỏi bụi trúc',35,13,610,980)],
  'han-nha-thu':[line('Cắn táp',28,13,425,790)],
  'tuyet-dinh-trung':[line('Phun băng',66,12,650,950)],
  'suong-bi-tru':[line('Húc xé tuyết',86,17,735,1250,{charge:66})],
  'bach-vi-thu':[line('Quẫy đuôi tuyết',34,14,520,880),circle('Sương mù hồ ảnh',38,760,1100)],
  'bang-tam':[line('Phun tơ băng',72,12,690,1000)],
  'han-son-tru':[line('Húc nanh',58,20,760,1150,{charge:30}),circle('Dậm đất băng',62,980,1500)],
  'tuyet-dinh-tinh-anh':[line('Xuyên băng',112,21,790,1150),circle('Băng đinh trồi',83,960,1350)],
  'thuy-tuc-oa':[circle('Nhảy đập nước',32,720,1040,{aim:74})],
  'vu-lan-ngu':[line('Lao ven bờ',76,14,665,1050,{charge:54})],
  'lien-dam-yeu-ngu':[line('Sóng quét',128,24,870,1250),circle('Nước xoáy',42,1000,1380,{aim:104})],
  'thanh-dang-trung':[circle('Phun nhựa độc',30,740,1020,{aim:78}),line('Húc gai',46,13,600,1000,{charge:30})],
  'phu-anh':[line('Lá bùa đỏ',104,13,720,1050),circle('Mực loang',52,860,1200)],
  'nguyet-anh-chu':[circle('Phun tơ độc',31,760,1000,{aim:81})],
  'phong-nha-tru':[line('Xé cát',90,16,720,1200,{charge:68})],
  'sa-giap-hat':[line('Chích độc',30,13,485,850)],
  'sa-giap-thu-linh':[line('Càng bổ',100,23,790,1550),circle('Cát dội',86,1020,1450)],
  'hoa-nham-tich':[line('Phun lửa',70,16,720,900)],
  'xich-giap-trung':[circle('Vỡ vỏ nóng',49,790,1080)],
  'dung-nham-hoa-tich':[line('Nham lưu',130,28,915,1250),circle('Nham thạch phun',48,1100,1450,{aim:116,linger:1100})],
  'hai-giap-trung':[line('Càng kẹp bãi triều',43,20,690,1050)]
};

export function huntAttackContains(attack,origin,axis,point) {
  const dx=point.x-origin.x,dy=point.y-origin.y;
  if (attack.shape==='circle') {
    const radius=Math.hypot(dx,dy);
    return radius<=attack.reach && radius>=(attack.inner??0);
  }
  const forward=dx*axis.dx+dy*axis.dy;
  return forward>=0 && forward<=attack.reach && Math.abs(dx*axis.dy-dy*axis.dx)<=attack.width;
}
const camp=(id,name,art,area,hp,attack,defense,points,elite=false,extra={})=>Object.freeze({id,name,art,area,hp,attack,defense,points,elite,attacks:profiles[id],suggestedTier:id==='nguyet-anh-chu'?'luyen-khi-vien-man':undefined,...extra});
function snowCamp(id,name,hp,attack,defense) {
  const {sites}=chapterCamps[id];
  const points=sites.flatMap(site=>site.spawns);
  return Object.freeze({...camp(id,name,id,'rung-tuyet',hp,attack,defense,points),sites});
}
// Chiêu của boss: thứ tự trong mảng là số chiêu gửi về máy khách. Chiêu cuối là đánh thường.
const bossMoves={
  'van-moc':[
    line('Địa Đằng',240,40,760,900,{cooldown:11000}),
    circle('Vạn Diệp',168,1000,1000,{cooldown:14000}),
    circle('Độc Vụ',84,900,1300,{aim:320,linger:850,party:true,cooldown:13000}),
    circle('Mộc Thích Trận',56,950,1000,{aim:320,scatter:6,spread:122,cooldown:15000}),
    line('Vạn Căn Triều',300,24,1150,900,{rays:8,power:1.2,cooldown:20000}),
    circle('Độc Hải',300,1300,1000,{inner:96,power:1.25,cooldown:24000}),
    line('Cành Quật',135,40,420,760,{basic:true,power:.6})
  ],
  'xich-diem':[
    line('Liệt Hỏa Quyền',230,44,720,850,{charge:110,cooldown:10000}),
    circle('Địa Chấn',178,980,1050,{cooldown:14000}),
    circle('Nham Thạch Bạo',82,900,1500,{aim:320,linger:1400,party:true,cooldown:15000}),
    circle('Ma Viên Giáng',108,1000,950,{aim:320,leap:true,power:1.1,cooldown:13000}),
    line('Địa Hỏa Liệt',330,28,1150,850,{rays:6,power:1.2,cooldown:20000}),
    circle('Hỏa Hoàn',300,1300,1000,{inner:100,power:1.25,cooldown:24000}),
    line('Hỏa Quyền',120,36,360,700,{basic:true,power:.6})
  ],
  'kiem-trung':[
    line('Đoạn Trủng Trảm',250,42,720,880,{charge:88,cooldown:10000}),
    circle('Kiếm Mộ Chấn',172,980,1000,{cooldown:14000}),
    circle('Phi Kiếm Truy Hồn',80,900,1300,{aim:340,party:true,fall:true,linger:760,cooldown:13000}),
    circle('Kiếm Vũ',54,980,1000,{aim:330,scatter:7,spread:130,fall:true,cooldown:14000}),
    line('Vạn Kiếm Quy Mộ',330,25,1150,900,{rays:8,power:1.2,cooldown:20000}),
    circle('Khóa Hồn Kiếm Trận',310,1300,1000,{inner:100,power:1.25,cooldown:24000}),
    line('Quét kiếm',140,40,400,740,{basic:true,power:.6})
  ],
  'sa-mac':[
    line('Địa Long Phá',240,42,780,900,{charge:64,cooldown:11000}),
    circle('Hậu Thổ Chấn',168,1020,1050,{cooldown:14000}),
    circle('Lạc Thạch',80,950,1200,{aim:320,party:true,fall:true,cooldown:13000}),
    circle('Thạch Thích Trận',54,980,1000,{aim:320,scatter:6,spread:120,cooldown:15000}),
    line('Đại Địa Nứt',310,26,1180,900,{rays:6,power:1.2,cooldown:20000}),
    circle('Cuồng Sa Hoàn',290,1300,1000,{inner:98,power:1.25,cooldown:24000}),
    line('Thạch Quyền',128,38,420,760,{basic:true,power:.6})
  ]
};
// gap: quãng chỉ đánh thường sau mỗi chiêu. rage dùng khi còn nửa máu, chiêu nổi giận đứng đầu.
const rotations={
  'van-moc':{calm:[0,3,2,1],rage:[4,3,5,0,2,1],gap:4500,rageGap:3200,speed:105},
  'xich-diem':{calm:[0,3,1,2],rage:[4,3,5,0,2,1],gap:4500,rageGap:3200,speed:150},
  'thien-loi':{calm:[0,1,2],rage:[3,2,0,4,1],gap:4500,rageGap:3000,speed:168},
  'kiem-trung':{calm:[0,3,1,2],rage:[4,3,5,0,2,1],gap:4500,rageGap:3100,speed:158},
  'sa-mac':{calm:[0,3,1,2],rage:[4,3,5,0,2,1],gap:4600,rageGap:3400,speed:112}
};
// Quái mới dùng lại sprite sheet trại cũ, đổi màu (tint) và cỡ để nhận ra loài khác.
function wildCamp(id,name,art,hp,attack,defense,look) {
  const {sites}=snowWildCamps[id];
  return Object.freeze({...camp(id,name,art,'rung-tuyet',hp,attack,defense,sites.flatMap(site=>site.spawns),false,look),sites});
}
export const huntCamps=new Map([
  ['khe-truc',[
    camp('truc-nha-thu','Trúc Nha Thử','han-nha-thu','khe-truc',28,5,1,[[1128,587],[1157,566]]),
    camp('truc-nha-tran-gio','Trúc Nha Trấn Gió','han-nha-thu','khe-truc',220,16,5,[[1064,613]],true),
    camp('truc-nha-pha-gio','Trúc Nha Phá Gió','han-nha-thu','khe-truc',95,11,3,[[1179,624]])
  ]],
  ['rung-tuyet',[
    snowCamp('han-nha-thu','Hàn Nha Thử',22,5,1),
    snowCamp('tuyet-dinh-trung','Tuyết Đinh Trùng',26,4,3),
    snowCamp('suong-bi-tru','Sương Bì Trư',34,7,4),
    wildCamp('bach-vi-thu','Bạch Vĩ Thử','han-nha-thu',30,6,2,{tint:'grayscale(.75) brightness(1.35)',scale:1.1}),
    wildCamp('bang-tam','Băng Tàm','tuyet-dinh-trung',46,8,5,{tint:'hue-rotate(95deg) saturate(1.3) brightness(1.15)',scale:1.05}),
    wildCamp('han-son-tru','Hàn Sơn Trư Vương','suong-bi-tru',165,14,7,{tint:'grayscale(.55) brightness(.78) contrast(1.2)',scale:1.55,leader:true}),
    // Phù Ảnh lọt ra từ ấn giả: người từ tầng 6 mới có việc ở đây nên không đánh trước. own: có hình riêng, không dùng sprite sheet trại cũ.
    camp('phu-anh','Phù Ảnh','phu-anh','rung-tuyet',240,24,12,sealRuin.spawns,false,{sites:[sealRuin],level:6,passive:true,shared:true,own:true,scale:1.45,color:'#ffd98a'}),
    camp(snowElite.id,'Tuyết Đinh Tinh Anh','tuyet-dinh-trung','rung-tuyet',119,11,5,[[snowElite.x,snowElite.y]],true)
  ]],
  ['lien-vu',[
    camp('thuy-tuc-oa','Thủy Tức Oa','han-nha-thu','lien-vu',82,13,6,[[1281,1660],[1432,1704]]),
    camp('vu-lan-ngu','Vụ Lân Ngư','tuyet-dinh-trung','lien-vu',108,16,7,[[1170,1530],[1352,1519]]),
    camp('lien-dam-yeu-ngu','Liên Đàm Yêu Ngư','tuyet-dinh-trung','lien-vu',440,24,10,[[1048,1411]],true),
    camp('thanh-dang-trung','Thanh Đằng Trùng','thanh-dang-trung','lien-vu',150,18,8,[[1262,612],[1338,584],[1404,630],[1318,664]],false,{level:5,scale:1.2}),
    camp('nguyet-anh-chu','Nguyệt Ảnh Chu','tuyet-dinh-trung','lien-vu',680,67,25,[[1960,1280],[2040,1310]])
  ]],
  ['sa-mac',[
    camp('phong-nha-tru','Phong Nha Trư','suong-bi-tru','sa-mac',174,22,12,[[380,1040],[420,1040],[460,1020]]),
    camp('sa-giap-hat','Sa Giáp Hạt','tuyet-dinh-trung','sa-mac',192,24,14,[[540,1020],[500,1040]]),
    camp('sa-giap-thu-linh','Sa Giáp Thủ Lĩnh','tuyet-dinh-trung','sa-mac',735,37,18,[[620,1060]],true),
    // Boss ngoài đồng cho người đã Trúc Cơ: đứng yên ở góc đông bắc sau Thạch Phật, chỉ đánh ai lại gần, hồi sinh sau 10 phút.
    camp('hau-tho-thach-quan','Hậu Thổ Thạch Quân','sa-giap-thu-linh','sa-mac',62000,430,56,[[1180,600]],true,{
      rank:'boss',field:true,scale:3.6,color:'#ffd07a',suggestedTier:'truc-co-1',respawn:600_000,leash:300,aggro:165,
      attacks:bossMoves['sa-mac'],rotation:rotations['sa-mac']})
  ]],
  ['dung-nham',[
    camp('hoa-nham-tich','Hỏa Nham Tích','han-nha-thu','dung-nham',430,44,24,
      [[combatSites[0].center[0]-34,combatSites[0].center[1]],combatSites[0].center]),
    camp('xich-giap-trung','Xích Giáp Trùng','tuyet-dinh-trung','dung-nham',505,51,26,
      [[combatSites[1].center[0]+36,combatSites[1].center[1]],combatSites[1].center]),
    camp('dung-nham-hoa-tich','Dung Nham Hỏa Tích','suong-bi-tru','dung-nham',1910,86,32,[combatSites.at(-1).center],true)
  ]],
  ['vong-trieu',[
    camp('hai-giap-trung','Hải Giáp Trùng','tuyet-dinh-trung','vong-trieu',705,70,29,[[1190,632],[1280,642]])
  ]]
]);
export const huntSpecies=new Map([...huntCamps.values()].flat().map(species=>[species.id,species]));

for(const species of icePackSpecies)huntSpecies.set(species.id,species);

// Instance-only enemies are registered for display and lock-on, never as public camps.
import {trials,trialSpeciesId,trialStats} from './trials.js';
const packMoves={
  'van-moc':{
    normal:[profiles['nguyet-anh-chu'],profiles['thuy-tuc-oa'],[line('Phun nước',180,15,740,1250)]],
    elite:[line('Rễ Quật',100,23,790,1550),circle('Mộc Chấn',86,1020,1450)],
    mini:[line('Độc Nha',125,32,710,1030,{charge:56}),circle('Tơ Độc',72,930,1600,{aim:175,linger:1180})]
  },
  'xich-diem':{
    normal:[[line('Phun Nham',106,17,720,990)],[circle('Hỏa Giáp Bạo',55,790,1080)],
      [line('Xích Vĩ Châm',60,14,540,920)],[line('Liệt Nha Xung',100,18,760,1250,{charge:68})]],
    elite:[line('Hỏa Đao Trảm',112,26,790,1500),circle('Liệt Hỏa Toàn',88,980,1400)],
    mini:[line('Phá Sơn Chùy',136,33,860,1250,{charge:42}),circle('Địa Hỏa Trận',72,1050,1650,{aim:184,linger:1200})]
  },
  'thien-loi':{
    normal:[[line('Lôi Quang Thủy Tiễn',180,16,740,1280)],[circle('Tử Điện Võng',52,890,1450,{aim:134,linger:850})],
      [line('Vân Giáp Xung',108,21,750,1220,{charge:66})],[line('Lôi Vĩ Châm',88,16,620,1070)]],
    elite:[line('Lôi Kích Trảm',128,27,800,1320),circle('Chấn Lôi',94,965,1410)],
    mini:[line('Thiên Chùy',152,34,880,1250,{charge:52}),circle('Tử Lôi Trận',79,1050,1610,{aim:195,linger:1250})]
  },
  'kiem-trung':{
    normal:[[circle('Tàn Kiếm Rơi',50,880,1400,{aim:136})],[line('Gỉ Kiếm Trảm',84,18,660,1120)],
      [line('Kiếm Giác Xung',106,20,740,1220,{charge:64})],[line('Vũ Kiếm Tiễn',176,15,740,1300)]],
    elite:[line('Thủ Mộ Trảm',128,27,790,1330),circle('Kiếm Toàn',92,960,1400)],
    mini:[line('Trấn Mộ Kiếm',152,34,870,1250,{charge:52}),circle('Kiếm Phần Trận',78,1040,1600,{aim:195,linger:1150})]
  }
};
const skins={
  'van-moc':{normal:['moc-doc-chu','linh-oa','dang-ngu'],elite:'thu-ve',mini:'doc-dang-vuong'},
  'xich-diem':{normal:['nham-tich','hoa-giap-trung','xich-hat','nham-nha-tru'],elite:'hoa-ve',mini:'dia-hoa-ho-phap',boss:'ma-vien'},
  'thien-loi':{normal:['loi-ngu','tu-dien-chu','van-giap-trung','loi-hat'],elite:'loi-ve',mini:'thien-loi-su',boss:'loi-long'},
  'kiem-trung':{normal:['tan-kiem-linh','thiet-thi','kiem-giap-trung','kiem-vu-nha'],elite:'kiem-no',mini:'thu-mo-tuong',boss:'kiem-khoi'}
};
const bossScale={'van-moc':3.31,'xich-diem':3.57,'thien-loi':5.5,'kiem-trung':3.75};
for(const trial of trials){
  const moves=packMoves[trial.id];
  const register=(rank,type,art,name,attacks,scale,extra)=>{
    const id=trialSpeciesId(trial,rank,type), look=skins[trial.id][rank];
    const skin=rank==='normal'?look[type]:look;
    const stats=trialStats(trial,rank);
    huntSpecies.set(id,{id,art,skin,name,area:trial.id,trial:trial.id,rank,scale,elite:rank!=='normal',
      attacks,attack:stats.attack,defense:stats.defense,points:[],color:trial.color,tint:undefined,...extra});
  };
  trial.types.forEach((art,i)=>register('normal',i,art,trial.names[i],moves.normal[i],1.28));
  register('elite',0,trial.types[1],trial.names.at(-2),moves.elite,1.12);
  register('mini',0,trial.types[0],trial.names.at(-1),moves.mini,1.65);
  register('boss',0,trial.id,trial.boss,trial.theme==='storm'?[
    line(trial.moves[0],338,49,690,720,{charge:142,cooldown:16000}),
    circle(trial.moves[1],191,1060,860,{cooldown:18000}),
    circle(trial.moves[2],86,930,1210,{aim:410,linger:830,party:true,cooldown:14000}),
    line(trial.rageMoves[0],390,32,1120,680,{rays:6,power:1.22,cooldown:22000}),
    circle(trial.rageMoves[1],325,1320,1040,{inner:104,power:1.32,cooldown:26000}),
    line('Quét vuốt',145,37,340,780,{basic:true,power:.65})
  ]:bossMoves[trial.id],bossScale[trial.id],{rotation:rotations[trial.id]});
}
