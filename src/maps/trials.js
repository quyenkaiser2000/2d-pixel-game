import * as thunder from './thien-loi/layout.js';
import * as palace from './xich-diem/layout.js';
import * as forest from './van-moc/layout.js';
import * as tomb from './kiem-trung/layout.js';
// Coordinates are world pixels. The upper court is sealed across its entire width.
export const trialWidth=2880, trialHeight=2160, sealY=586;
export const trialSpawn=[1440,1760];
// Images stay fresh in the browser for 24 hours. Bump when replacing trial artwork.
export const trialArtVersion=id=>id==='thien-loi'?'?v=61613ae':'';
export const trialArt=(id,pose)=>new URL('../../assets/maps/trials/'+id+(pose==null?'':'-'+pose)+'.webp'+trialArtVersion(id),import.meta.url).href;
export const trials=[
  {id:'van-moc',name:'Vạn Mộc Bí Cảnh',level:7,minutes:12,boss:'Vạn Niên Thụ Yêu',color:'#88f9c1',
    bossArea:'Cổ Thụ Ngàn Năm',counts:[40,6,1],hp:16000,attack:150,defense:20,theme:'poison',
    types:['nguyet-anh-chu','thuy-tuc-oa','vu-lan-ngu'],names:['Mộc Độc Chu','Linh Oa','Đằng Ngư','Thụ Vệ','Độc Đằng Vương'],
    hint:'Thụ Yêu hút sinh lực khi đánh trúng. Còn nửa máu thì nổi giận: né giữa các rễ cây và áp sát khi độc hải lan ra.',
    gifts:[['lien-tam-chau','Liên Tâm Châu'],['thanh-lien-tu','Thanh Liên Tử']]},
  {id:'xich-diem',name:'Xích Diễm Địa Cung',level:9,minutes:15,boss:'Xích Diễm Ma Viên',color:'#ffb471',
    bossArea:'Ma Viên Điện',counts:[50,8,2],hp:32000,attack:330,defense:30,theme:'heat',
    types:['hoa-nham-tich','xich-giap-trung','sa-giap-hat','phong-nha-tru'],names:['Nham Tích','Hỏa Giáp Trùng','Xích Hạt','Nham Nha Trư','Hỏa Vệ','Địa Hỏa Hộ Pháp'],
    hint:'Rời chỗ Ma Viên sắp nhảy xuống và vùng nham thạch. Còn nửa máu thì nổi giận: né giữa các khe lửa, áp sát khi vòng lửa lan ra.',
    gifts:[['dung-hoa-tam','Dung Hỏa Tâm'],['hoa-tinh','Hỏa Tinh']]},
  {id:'thien-loi',name:'Thiên Lôi Cổ Điện',level:11,minutes:20,boss:'Cửu Thiên Lôi Long',color:'#c8b4ff',
    bossArea:'Cửu Thiên Lôi Đài',counts:[60,10,2],hp:80000,attack:600,defense:60,packStats:{hp:12300,attack:68,defense:16,multiplier:5},theme:'storm',
    types:['vu-lan-ngu','nguyet-anh-chu','hai-giap-trung','sa-giap-hat'],names:['Lôi Ngư','Tử Điện Chu','Vân Giáp Trùng','Lôi Hạt','Lôi Vệ','Thiên Lôi Sứ'],
    moves:['Lôi Long Đột Kích','Lôi Ngục','Thiên Lôi'],rageMoves:['Lục Mạch Lôi Đình','Thiên Kiếp Hoàn'],
    hint:'Tản ra khi bị đánh dấu. Còn nửa máu, rồng nổi giận. Né giữa các tia sét và áp sát khi vành sét xuất hiện.',
    gifts:[['hai-linh-chau','Hải Linh Châu'],['trieu-ngoc','Triều Ngọc']]},
  {id:'kiem-trung',name:'Kiếm Trủng',level:11,minutes:20,boss:'Vạn Kiếm Khôi',color:'#8fe9df',
    bossArea:'Vạn Kiếm Đài',counts:[46,8,2],hp:86000,attack:610,defense:62,packStats:{hp:12600,attack:69,defense:16,multiplier:5},theme:'blade',
    types:['nguyet-anh-chu','sa-giap-hat','xich-giap-trung','phong-nha-tru'],names:['Tàn Kiếm Linh','Thiết Thi','Kiếm Giáp Trùng','Kiếm Vũ Nha','Kiếm Nô','Thủ Mộ Tướng'],
    hint:'Kiếm rơi đúng chỗ có bóng, rời bóng là né được. Còn nửa máu thì nổi giận: né giữa các hàng kiếm và áp sát khi kiếm trận lan ra.',
    gifts:[['hai-linh-chau','Hải Linh Châu'],['trieu-ngoc','Triều Ngọc']]}
];
export const trialById=new Map(trials.map(t=>[t.id,t]));
export const sealAnnouncement=plan=>'Kết giới đã mở · '+plan.boss+' xuất hiện ở '+plan.bossArea+'!';
export const trialModes=[
  {hp:1,damage:1,armor:1,speed:1,revives:5,rare:1},
  {hp:1.8,damage:1.3,armor:1.2,speed:1.15,revives:3,rare:1.5},
  {hp:3,damage:1.7,armor:1.5,speed:1.3,revives:1,rare:2}
];
export const trialWalk=(x,y,open=false)=>x>=340 && x<=2540 && y>=(open?320:sealY+8) && y<=1810;
export const geography=id=>id==='van-moc'?forest:id==='xich-diem'?palace:id==='thien-loi'?thunder:id==='kiem-trung'?tomb:{canWalk:trialWalk,spawn:trialSpawn,mapWidth:trialWidth,mapHeight:trialHeight};
export const trialSpeciesId=(trial,rank,type=0)=>trial.id+'-'+rank+'-'+type;
export const trialGroups=['normal','elite','mini','boss'];
export function trialStats(plan,rank,difficulty=trialModes[0],size=1){
  const i=trialGroups.indexOf(rank);
  const stats=rank==='boss'?plan:plan.packStats??plan;
  // Multiply after rounding to preserve the exact boost at every party size and difficulty.
  const scale=value=>Math.round(value)*(stats.multiplier??1);
  return {
    hp:scale(stats.hp*[.019,.055,.23,1][i]*difficulty.hp*(1+(size-1)*.35)),
    defense:scale(stats.defense*[.38,.62,.85,1][i]*difficulty.armor),
    attack:scale(stats.attack*[.32,.53,.78,1][i]*difficulty.damage)
  };
}
export function trialSpawns(trial){
  const layout=geography(trial.id);
  if(layout.encounters)return layout.encounters().map(({rank,type,...p})=>({...p,rank,species:trialSpeciesId(trial,rank,type)}));
  const result=[];
  const add=(rank,type,x,y,pack)=>result.push({rank,species:trialSpeciesId(trial,rank,type),x,y,pack});
  // Flanks leave a safe approach from the southern gate.
  const camps=[[580,760],[1020,790],[1440,820],[1870,790],[2300,760],
    [620,1160],[1160,1180],[1710,1180],[2260,1160],[650,1560],[1040,1510],[1830,1510],[2220,1560]];
  for(let i=0;i<trial.counts[0];i++){
    const k=i%camps.length,[x,y]=camps[k],a=Math.floor(i/camps.length)*Math.PI*.4+k;
    add('normal',k%trial.types.length,Math.round(x+91*Math.cos(a)),Math.round(y+85*Math.sin(a)),k);
  }
  for(let i=0;i<trial.counts[1];i++){
    const k=i*5%camps.length;
    add('elite',0,...camps[k],k);
  }
  if(trial.counts[2]===1)add('mini',0,1440,1040,20);
  else {add('mini',0,840,970,20);add('mini',0,2040,970,21);}
  add('boss',0,1440,420,22);
  return result;
}
