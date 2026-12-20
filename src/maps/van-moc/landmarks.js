// Props and their footings are shared by the server and renderer.
export const fixtures=[];
function pair(kind,x,y,d,extra={}){
  for(const side of [-1,1])fixtures.push({kind,x:x+side*d,y,index:fixtures.length,size:96,...extra});
}
pair('lamp',3600,4913,94);
pair('banner',3600,4780,126);
pair('shrine',3600,4850,248);
pair('lamp',1580,1002,143);
pair('banner',1580,787,192);
pair('fire',1580,815,134);
pair('pillar',1580,915,226);
pair('shrine',1580,1070,191);
pair('lamp',1580,1415,144);
for(const y of [698,1004])fixtures.push({kind:'lamp',x:2400,y,size:90});
pair('fire',5570,4270,174);
pair('pillar',5570,4340,129);
pair('lamp',1540,3065,103);
pair('banner',4780,1510,127);
pair('shrine',5730,2310,107);
for(const [x,y,text] of [[3470,4712,'← Rừng Trúc'],[3730,4712,'Hang Nhện →'],[1398,3880,'Hồ Linh Tuyền ↑'],
  [6150,3060,'Đầm Lầy'],[4900,1850,'Rừng Độc ↑'],[1660,1490,'Cổ Thụ ↑'],[5280,4250,'Hang Nhện']])
  fixtures.push({kind:'sign',x,y,text,size:60});
