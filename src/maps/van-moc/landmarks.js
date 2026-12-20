// Each planting bed shares its centre and footprint with the collision mask.
export const beds=[
  {x:3400,y:4882,scale:.83,model:0},
  {x:3800,y:4882,scale:.83,model:1},
  {x:1580,y:658,scale:1.36,model:2}
];
export const fixtures=[];
function pair(kind,x,y,d){
  for(const side of [-1,1])fixtures.push({kind,x:x+side*d,y,index:fixtures.length,size:96});
}
pair('lamp',3600,4913,94);
pair('lamp',1580,1002,143);
pair('fire',1580,792,177);
pair('lamp',1580,1415,144);
for(const y of [698,1004])fixtures.push({kind:'lamp',x:2400,y,size:90});
for(const [x,y,text] of [[3505,4770,'← Rừng Trúc'],[3695,4770,'Hang Nhện →'],[1370,3840,'Hồ Linh Tuyền ↑'],
  [6120,3100,'Đầm Lầy'],[4900,1850,'Rừng Độc ↑'],[1685,1500,'Cổ Thụ ↑'],[5270,4160,'Hang Nhện']])
  fixtures.push({kind:'sign',x,y,text,size:60});
