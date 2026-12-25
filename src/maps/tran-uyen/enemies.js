// Distances and speeds use the same world units as the three approaches.
export const roster={
  'huyet-nga':{name:'Huyết Nha Ma Khuyển',size:98,hp:450,speed:156,damage:95,range:142,windup:.70,delay:1.1,color:'#ff6754',skill:'Phệ Huyết'},
  'nhiep-hon':{name:'Nhiếp Hồn Quỷ Cơ',size:102,hp:380,speed:102,damage:125,range:340,windup:.86,delay:1.5,color:'#44f5de',skill:'Quỷ Hỏa'},
  'thiet-giap':{name:'Thiết Giáp Ngục Thú',size:142,hp:1350,speed:77,damage:180,range:122,windup:1,delay:1.65,color:'#ff9c40',skill:'Chấn Địa'},
  'do-hon':{name:'Đồ Hồn Ma Tướng',size:172,hp:4200,speed:95,damage:240,range:181,windup:.94,delay:1.4,color:'#ff6347',skill:'Đoạt Mệnh Phủ',elite:true},
  'ma-quan':{name:'Trấn Uyên Ma Quân',size:254,hp:15000,speed:84,damage:325,range:320,windup:1.22,delay:1.6,color:'#dc83ff',skill:'Ma Nhãn',boss:true}
};
// Nửa bề ngang thân quái, dùng chung cho lúc đánh nó và lúc nó đánh.
export const bodyRadius=kind=>Math.round(roster[kind].size*.28);
export const enemyAssets=Object.fromEntries(Object.keys(roster).map(id=>[id,new URL('../../../assets/maps/tran-uyen/'+id+'.png',import.meta.url).href]));
for(const id of Object.keys(roster)){
  enemyAssets[id+'-dirs']=new URL('../../../assets/maps/tran-uyen/'+id+'-dirs.png',import.meta.url).href;
}

for(const id of ['huyet-nga','thiet-giap','do-hon','ma-quan','beasts','abyss']){
  enemyAssets[id+'-walk']=new URL('../../../assets/maps/tran-uyen/'+id+'-walk.webp',import.meta.url).href;
}

// Seconds per normal swing. Range and damage are independent of the spell.
export const basics={
  'huyet-nga':{name:'Trảo Kích',range:76,damage:34,cycle:.44,radius:36},
  'nhiep-hon':{name:'Hồn Tiễn',range:340,damage:43,cycle:.62,radius:39,ranged:true},
  'thiet-giap':{name:'Thiết Quyền',range:122,damage:78,cycle:.84,radius:47},
  'do-hon':{name:'Hoành Phủ',range:181,damage:92,cycle:.65,radius:57},
  'ma-quan':{name:'Ma Châm',range:320,damage:108,cycle:.70,radius:44,ranged:true}
};
