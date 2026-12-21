// Distances and speeds use the same world units as the three approaches.
export const roster={
  'huyet-nga':{name:'Huyết Nha Ma Khuyển',size:98,hp:450,speed:156,damage:95,range:142,windup:.52,delay:1.1,color:'#ff6754',skill:'Phệ Huyết'},
  'nhiep-hon':{name:'Nhiếp Hồn Quỷ Cơ',size:102,hp:380,speed:102,damage:125,range:340,windup:.86,delay:1.5,color:'#44f5de',skill:'Quỷ Hỏa'},
  'thiet-giap':{name:'Thiết Giáp Ngục Thú',size:142,hp:1350,speed:77,damage:180,range:122,windup:1,delay:1.65,color:'#ff9c40',skill:'Chấn Địa'},
  'do-hon':{name:'Đồ Hồn Ma Tướng',size:172,hp:4200,speed:95,damage:240,range:181,windup:.94,delay:1.4,color:'#ff6347',skill:'Đoạt Mệnh Phủ',elite:true},
  'ma-quan':{name:'Trấn Uyên Ma Quân',size:254,hp:15000,speed:84,damage:325,range:320,windup:1.22,delay:1.6,color:'#dc83ff',skill:'Ma Nhãn',boss:true}
};
export const enemyAssets=Object.fromEntries(Object.keys(roster).map(id=>[id,new URL('../../../assets/maps/tran-uyen/'+id+'.png',import.meta.url).href]));
for(const id of Object.keys(roster)){
  enemyAssets[id+'-dirs']=new URL('../../../assets/maps/tran-uyen/'+id+'-dirs.png',import.meta.url).href;
}
