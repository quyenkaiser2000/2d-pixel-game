// Vẽ lại icon đan, Tinh và kim loại Huyền cấp của Trúc Cơ: node scripts/render-dao-icons.mjs
// Lưới 36×36, phóng 3 lần như các viên đan sẵn có trong assets/ui/alchemy.
import {mkdirSync,writeFileSync} from 'node:fs';
import {encodePng} from './pixel-png.mjs';

const size=36;
const palette=s=>s.split(' ').map(c=>parseInt(c,16));
const ink=0x0b0d22, white=0xffffff, gold=0xffd873, amber=0xff9a34;
// Tối đến sáng.
const hues={
  kim:palette('4a3a1c 8a6a26 c79a35 f0cb5c ffeeaa'),
  moc:palette('0d3b2a 17694a 2ba268 62d889 c6ffce'),
  thuy:palette('0c2a5e 16529c 2587d4 58c4f5 c4f3ff'),
  hoa:palette('55121f 97222a d8432e ff8145 ffd394'),
  tho:palette('3c2519 6c4527 a06c38 d3a058 f7deA0'),
  jade:palette('0a3a44 116570 1e9ea0 54dbc9 c9fff0'),
  azure:palette('132c6b 2450a8 3b80e0 72b8ff d3edff'),
  violet:palette('2a1560 53289e 8648d8 b985ff ebd7ff'),
  sun:palette('5e2508 a84e12 e98d22 ffc64e fff3b4'),
  storm:palette('1c1850 3a3796 5a6fe0 8bc0ff eafaff')
};
let cells;
const dot=(x,y,c)=>{ x=Math.round(x); y=Math.round(y); if (x>=0 && y>=0 && x<size && y<size) cells[x+y*size]=c; };
function line(c,...p) {
  for (let i=2;i<p.length;i+=2) {
    const dx=p[i]-p[i-2], dy=p[i+1]-p[i-1], n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))));
    for (let t=0;t<=n;t++) dot(p[i-2]+dx*t/n,p[i-1]+dy*t/n,c);
  }
}
function poly(c,...p) {
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    let inside=false;
    for (let i=0,j=p.length-2;i<p.length;j=i,i+=2) {
      if ((p[i+1]>y)!==(p[j+1]>y) && x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i]) inside=!inside;
    }
    if (inside) dot(x,y,typeof c==='function'?c(x,y):c);
  }
}
// Khối vẽ xong được viền mực một điểm ảnh để nổi trên mọi nền.
function outline() {
  const copy=cells.slice();
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    if (copy[x+y*size]!==undefined) continue;
    if ([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>x+a>=0 && x+a<size && y+b>=0 && y+b<size && copy[x+a+(y+b)*size]!==undefined)) dot(x,y,ink);
  }
}
function sparkle(x,y) { dot(x,y,white); for (const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) dot(x+a,y+b,white); }

function sphere(p) {
  const cx=17.5, cy=17.5, r=14.5;
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const dx=(x-cx)/r, dy=(y-cy)/r, d=dx*dx+dy*dy;
    if (d>1) continue;
    const light=.5-dx*.34-dy*.5+(1-d)*.25+((x+y)%2?.03:-.03);
    dot(x,y,d>.86 && light<.45?p[0]:p[Math.max(0,Math.min(4,Math.floor(light*4.4)))]);
  }
  for (const [x,y] of [[10,8],[11,7],[12,7],[9,9],[10,9]]) dot(x,y,white);
}
function rim(c=gold) {
  // Đường vân vàng ôm đáy viên đan.
  for (let a=.18;a<=.82;a+=.02) dot(17.5+Math.cos(Math.PI*a)*12,17.5+Math.sin(Math.PI*a)*11,a<.3 || a>.7?amber:c);
}
const glyphs={
  kim(c) { poly(c,17,7,20,11,20,21,15,21,15,11); line(c,12,22,23,22); line(c,17,23,17,27); line(c,18,23,18,27); },
  moc(c) { poly(c,18,7,24,14,22,21,18,25,13,21,11,14); line(0x17694a,18,11,18,27); line(0x17694a,18,17,21,14); line(0x17694a,18,20,14,17); },
  thuy(c) { poly(c,18,6,24,17,24,21,21,25,15,25,12,21,12,17); line(0x2587d4,15,19,16,22,18,23); },
  hoa(c) { poly(c,18,6,21,12,24,16,24,21,21,25,15,25,12,21,13,15,16,17,16,11); poly(0xd8432e,18,18,20,22,18,25,16,22); },
  tho(c) { poly(c,17,8,27,25,8,25); poly(0xa06c38,13,18,17,25,8,25); line(0xa06c38,17,9,20,17,18,20,22,25); }
};
const pills={
  // Đan tiến tầng: mỗi kỳ thêm một vòng Đạo Cơ quanh lõi.
  'ngung-nguyen-so':['jade',1],'ngung-nguyen-trung':['azure',2],'ngung-nguyen-hau':['violet',3],'ket-nguyen':['sun',0],
  'canh-kim':['kim','kim'],'at-moc':['moc','moc'],'quy-thuy':['thuy','thuy'],'binh-hoa':['hoa','hoa'],'mau-tho':['tho','tho']
};
const shards={'tinh-kim':'kim','tinh-moc':'moc','tinh-thuy':'thuy','tinh-hoa':'hoa','tinh-tho':'tho'};

function crystal(p) {
  // Ba tinh thể mọc từ một gốc, mặt trái sáng, mặt phải tối.
  const spire=(x,y,w,h,lean)=>{
    const tip=x+lean;
    poly(p[3],tip,y-h,x-w,y-h*.62,x-w,y,x,y+3,x,y-h*.5);
    poly(p[1],tip,y-h,x+w,y-h*.62,x+w,y,x,y+3,x,y-h*.5);
    poly(p[2],tip,y-h,x+w,y-h*.62,x,y-h*.5);
    line(p[4],tip,y-h,x-w,y-h*.62,x-w,y-2);
    line(p[4],tip,y-h,x,y-h*.5);
  };
  spire(10,28,4,15,-3);
  spire(26,28,4,18,3);
  spire(18,29,6,26,0);
  line(p[0],7,31,28,31);
  line(p[1],9,32,26,32);
}
function ingot(p) {
  poly(p[3],8,13,27,10,31,16,12,20);
  poly((x,y)=>(x*3+y*5)%17<2?p[1]:p[2],12,20,31,16,30,26,13,31);
  poly(p[1],8,13,12,20,13,31,6,23);
  line(p[4],8,13,27,10);
  line(p[4],12,20,31,16);
  line(p[0],13,31,30,26);
}
function marrow() {
  // Lôi Tủy: tủy sấm đông trong khúc xương rồng.
  const p=hues.storm, bone=palette('4b4664 8a86a6 cfcfe4 f8f7ff');
  poly((x,y)=>x+y>38?bone[1]:x+y<30?bone[3]:bone[2],9,30,5,26,8,22,12,22,22,12,22,8,26,5,30,9,27,13,24,14,14,24,13,28);
  poly(p[2],12,25,10,23,23,10,25,12);
  line(p[3],12,23,24,11);
  line(p[4],11,24,15,18,17,20,21,13,22,15,26,8);
  line(white,15,18,17,20);
}
for (const [id,[hue,mark]] of Object.entries(pills)) write(id,()=>{
  sphere(hues[hue]);
  if (typeof mark==='string') { glyphs[mark](0xfff6c8); rim(); }
  else if (mark) {
    for (let k=1;k<=mark;k++) for (let a=0;a<Math.PI*2;a+=.05) dot(17.5+Math.cos(a)*(3+k*3),18+Math.sin(a)*(1.2+k*1.5),k===mark?gold:0xfff6c8);
    poly(white,17,14,20,18,18,22,15,18);
  } else {
    // Kết Nguyên Đan: lõi đan nhỏ tỏa tám tia.
    for (let i=0;i<8;i++) { const a=i*Math.PI/4; line(i%2?gold:0xfff6c8,17.5+Math.cos(a)*6,17.5+Math.sin(a)*6,17.5+Math.cos(a)*(i%2?9:11),17.5+Math.sin(a)*(i%2?9:11)); }
    for (let y=-4;y<=4;y++) for (let x=-4;x<=4;x++) if (x*x+y*y<=17) dot(17.5+x,17.5+y,x+y<-2?white:x+y>3?gold:0xfff3b4);
  }
});
for (const [id,hue] of Object.entries(shards)) write(id,()=>{ crystal(hues[hue]); });
write('loi-tuy',marrow);
write('loi-van-thiet',()=>{
  // Thỏi thép tím xanh, tia sét chạy nổi trên mặt.
  const p=palette('1d1a44 37357e 5d62bd 97a6ec e2ecff');
  ingot(p);
  for (const [c,d] of [[0x2a2468,1],[gold,0],[white,-1]]) line(c,20,10+d,14,18+d,20,18+d,14,27+d);
},'loot');
write('tang-kiem-thiet',()=>{
  // Khối thép chôn lâu năm còn hằn hình lưỡi kiếm gãy.
  const p=palette('1a2026 38454d 64767d 9db4b8 e6f4ee'), rust=palette('5c2c1c 9a5230 cf8a4c');
  ingot(p);
  for (const [x,y] of [[8,19],[9,20],[10,24],[24,24],[25,23],[26,21],[22,27],[11,26],[27,17]]) { dot(x,y,rust[1]); dot(x+1,y,rust[0]); dot(x,y-1,rust[2]); }
  poly(0x15323a,18,3,23,9,21,24,15,24,13,9);
  poly(0x7fe4da,18,5,18,22,16,22,15,9);
  poly(0x2c9a9c,18,5,21,9,20,22,18,22);
  line(0xe2fff6,16,9,17,21);
  line(gold,12,24,24,24);
  line(amber,13,25,23,25);
},'loot');
// Tàn Quyển võ kỹ: nửa cuộn trục rách mép phải, giữa trang là dấu của chiêu.
const paper=palette('6b4a2a a87f4c d9b877 f3dda6 fff6d6');
function scroll(rod,emblem) {
  poly((x,y)=>(x*5+y*3)%23<2?paper[1]:y<12?paper[2]:paper[3],8,8,27,6,29,10,26,14,30,18,27,22,29,27,9,29);
  line(paper[4],10,9,26,8);
  line(paper[1],10,27,27,25);
  for (const [x,y] of [[27,14],[28,18],[27,23],[25,14]]) dot(x,y,paper[0]);
  // Trục cuộn bên trái, hai đầu bịt vàng.
  poly((x)=>x<6?rod[1]:x<8?rod[3]:rod[2],4,6,9,6,10,31,5,31);
  line(rod[4],7,8,8,29);
  poly(gold,4,3,9,3,9,6,4,6); poly(amber,5,30,10,30,10,33,5,33);
  emblem();
}
write('tan-quyen-tang-kiem',()=>scroll(palette('0d2c33 17505a 24848c 4cc4c2 b7fff0'),()=>{
  poly(0x15323a,18,9,21,13,20,22,23,22,23,24,20,24,20,27,17,27,17,24,14,24,14,22,16,22,15,13);
  poly(0x4cc4c2,18,11,19,14,18,22,17,22,16,14);
  line(0xe2fff6,17,14,17,20);
}),'loot');
write('tan-quyen-loi-tran',()=>scroll(hues.violet,()=>{
  for (let a=0;a<Math.PI*2;a+=.08) dot(18.5+Math.cos(a)*7,18+Math.sin(a)*7,Math.floor(a*4)%5?hues.violet[2]:hues.violet[0]);
  poly(hues.storm[1],20,11,14,19,18,19,16,26,23,17,19,17);
  line(hues.storm[3],19,13,16,18,19,18,18,23);
}),'loot');
write('tan-quyen-tho-cuong',()=>scroll(hues.tho,()=>{
  poly(hues.tho[0],18,10,25,12,24,20,18,27,12,20,11,12);
  poly(hues.tho[2],18,12,23,13,22,19,18,24,14,19,13,13);
  poly(hues.tho[3],18,12,18,24,14,19,13,13);
  line(gold,18,13,18,23); line(gold,15,16,21,16);
}),'loot');

// Kỷ vật của các cơ duyên, hiện trên bảng kết quả của các trận riêng.
const bronze=palette('3a2410 7a4c1c b9822f e6bd5a fff0b4');
write('token',()=>{
  // Lệnh Bài Khuyết: bài đồng mất góc trên bên phải, hàn khí bám mép gãy.
  poly((x,y)=>x+y*.6<24?bronze[3]:bronze[2],9,7,20,7,22,12,20,15,25,18,28,17,28,27,23,32,13,32,8,27);
  poly(bronze[1],11,11,19,11,20,15,18,17,24,21,25,26,21,29,14,29,11,25);
  line(bronze[3],12,12,18,12); line(bronze[0],14,16,14,25); line(bronze[3],15,16,15,25);
  line(bronze[3],15,20,20,20); line(bronze[3],20,20,20,26); line(bronze[3],17,26,21,26);
  poly(bronze[3],16,3,19,3,20,7,15,7); dot(17,5,bronze[0]);
  for (const [x,y] of [[21,8],[23,12],[21,15],[26,16],[29,18]]) { dot(x,y,0xc4f3ff); dot(x+1,y-1,0x58c4f5); dot(x+1,y,0xeaffff); }
},'ky-vat');
write('seal',()=>{
  // Mảnh Ấn Thật: nửa con dấu ngọc, mặt dưới còn son.
  const p=hues.jade;
  poly(p[2],8,13,21,13,19,17,23,20,20,25,8,25);
  poly(p[3],8,13,21,13,20,16,8,16);
  poly(p[1],8,22,21,22,20,25,8,25);
  poly((x)=>x<14?p[4]:p[3],10,6,16,4,19,7,18,13,10,13);
  poly(p[1],12,8,15,7,16,11,12,11);
  poly(0xc93a2c,8,26,20,26,19,30,8,30); line(0xff8a6a,9,27,18,27);
  for (const [x,y] of [[23,15],[25,20],[23,25]]) { dot(x,y,p[4]); dot(x+1,y+1,p[2]); }
},'ky-vat');
write('note',()=>{
  // Lời chứng của Mạc Tầm: mảnh giấy ướt gấp đôi, có dấu tay son.
  poly((x,y)=>(x*5+y*3)%19<2?paper[2]:paper[3],7,7,26,5,29,28,10,31);
  poly(paper[2],7,18,28,16,28,18,8,20);
  for (const [x,n] of [[23,9],[19,11],[15,8]]) for (let i=0;i<n;i++) if (i%4<3) { dot(x,9+i,0x3a2c22); if (i%3===0) dot(x+1,9+i,0x3a2c22); }
  poly(0xc93a2c,12,23,16,22,18,25,16,28,12,28,11,25); line(0xff9a7c,13,24,15,24); line(0xff9a7c,13,26,16,26);
},'ky-vat');
write('ledger',()=>{
  // Bản Sao Sổ Lệnh: sổ đóng chỉ, gáy bên phải.
  const cover=palette('0f2438 1d4060 2f6188 5a93b4 b6dcea');
  poly(paper[2],8,8,28,6,29,30,9,32);
  poly((x,y)=>x+y<34?cover[2]:cover[1],6,6,26,4,27,28,7,30);
  line(cover[3],7,7,25,5); line(cover[3],7,8,8,28);
  for (const y of [8,13,18,23]) line(0xf3dda6,22,y,26,y-.4);
  line(0xf3dda6,22,6,23,27);
  poly(paper[3],10,9,16,8.5,17,22,11,22.5); line(paper[0],13,11,13.6,20); line(paper[0],12,13,15,13); line(paper[0],12,17,15,17);
},'ky-vat');
write('frost',()=>{
  // Băng ấn Trấn Uyên: tinh thể lạnh giữa một vòng kinh mạch.
  const p=hues.azure;
  for (let a=0;a<Math.PI*2;a+=.04) { const r=13+Math.sin(a*5)*1.2; dot(17.5+Math.cos(a)*r,17.5+Math.sin(a)*r,a%1.05<.7?p[3]:p[1]); dot(17.5+Math.cos(a)*(r-1),17.5+Math.sin(a)*(r-1),p[2]); }
  for (let i=0;i<6;i++) { const a=i*Math.PI/3+Math.PI/6; const x=17.5+Math.cos(a)*13,y=17.5+Math.sin(a)*13; dot(x,y,gold); dot(x+1,y,gold); dot(x,y+1,amber); dot(x+1,y+1,amber); }
  poly(p[1],17,7,24,14,22,24,18,28,13,24,11,14);
  poly(p[3],17,8,17,27,13,23,12,14);
  poly(p[2],18,8,23,14,21,23,18,27);
  poly(0xeaffff,17,10,17,20,14,17,14,14);
},'ky-vat');

write('rubbing',()=>{
  // Nửa Vân Ấn Chép Tay: tờ giấy in son nửa con dấu, mép xé dọc.
  poly((x,y)=>(x*5+y*3)%19<2?paper[2]:paper[3],7,6,25,5,23,11,26,16,23,21,26,26,24,31,8,31);
  line(paper[4],8,7,24,6); line(paper[1],8,31,24,31);
  poly(0xc93a2c,10,11,23,10,22,13,13,14,13,24,24,24,25,27,10,27);
  poly(0xc93a2c,16,17,22,16,24,19,16,20); poly(0xc93a2c,16,21,22,21,22,23,16,23);
  line(0xff9a7c,11,12,21,11); line(0xff9a7c,11,13,11,25);
},'ky-vat');
write('bolt',()=>{
  // Then Sắt Cửa Van: thanh sắt chéo hai đầu bịt đồng, khắc vạch tên.
  const p=palette('1a2026 38454d 64767d 9db4b8 e6f4ee');
  poly(p[1],5,25,24,5,30,11,11,31); poly(p[3],6,24,24,6,27,9,9,27); line(p[4],7,24,24,7);
  poly(bronze[2],4,25,8,21,15,28,11,32); poly(bronze[3],5,25,8,22,12,26,9,29);
  poly(bronze[2],20,8,25,4,31,10,27,15); poly(bronze[3],21,8,25,5,28,8,24,12);
  for (const x of [13,16,19]) { line(p[0],x,33-x*1.05,x+4,37-x*1.05); }
},'ky-vat');
write('moon-seal',()=>{
  // Mảnh Nguyệt Ấn: ngọc trắng khuyết hình trăng, cạnh gãy bám băng.
  const p=hues.azure;
  for (let y=0;y<36;y++) for (let x=0;x<36;x++) {
    const d=Math.hypot(x-17,y-18), c=Math.hypot(x-23,y-14);
    if (d<14 && c>9.5) dot(x,y,d>12.4?p[1]:d>11?0xeaffff:x+y<30?0xdff0ff:x+y<42?0xa9cdf0:0x7ba4d4);
  }
  line(0xc93a2c,10,14,10,23); line(0xc93a2c,10,23,18,27); line(0xc93a2c,14,17,14,21); line(0xc93a2c,14,21,20,24);
  for (const [x,y] of [[15,9],[27,23],[24,25],[17,7]]) { dot(x,y,0xffffff); dot(x+1,y-1,p[3]); dot(x+1,y,p[4]); }
},'ky-vat');

write('sword-relief',()=>{
  // Kiếm Phổ Khắc Đá: phiến đá mẻ góc, giữa khắc dáng người múa kiếm.
  const p=palette('2a2226 54454a 7d6a68 a8918a dcc8b8');
  poly((x,y)=>(x*7+y*5)%23<2?p[1]:x+y<30?p[3]:p[2],7,6,24,4,27,9,30,10,29,29,24,32,9,31,6,27);
  line(p[4],8,7,24,5); line(p[4],8,8,7,26); line(p[1],10,30,24,31); line(p[1],29,12,28,28);
  const carve=(c,d)=>{ line(c,16,15+d,16,21+d,12,27+d); line(c,16,21+d,21,26+d); line(c,16,16+d,21,14+d,27,8+d); line(c,16,16+d,12,19+d,10,17+d); poly(c,14,10+d,18,10+d,18,14+d,14,14+d); };
  carve(p[0],1); carve(gold,0);
  line(0xfff0b8,21,14,27,8);
},'ky-vat');
write('shell',()=>{
  // Mảnh Mai Ngàn Năm: vảy mai lục giác, khe nứt còn đỏ lửa.
  const p=palette('241a20 40303a 63505a 8d7680 c3adb0'), hot=palette('7a1c0c c43a10 f5821f ffc24a fff0b0');
  poly((x,y)=>(x*5+y*7)%29<2?p[1]:y<13?p[3]:p[2],10,5,25,4,32,14,28,27,19,32,11,28,5,16);
  poly(p[1],11,28,19,32,28,27,27,24,19,28,12,25);
  poly(p[3],13,10,23,9,27,15,24,22,15,23,10,16); poly(p[2],15,13,22,12,24,16,22,20,16,20,13,16);
  line(p[4],10,6,25,5); line(p[4],13,10,23,9);
  for (const [c,d] of [[hot[1],1],[hot[3],0]]) { line(c,17,6+d,19,11+d,16,16+d,20,20+d,18,27+d); line(c,16,16+d,9,18+d); line(c,20,20+d,27,18+d); }
  for (const [x,y] of [[19,11],[16,16],[20,20]]) { dot(x,y,hot[4]); dot(x+1,y,hot[3]); }
},'ky-vat');
write('dragon-scale',()=>{
  // Vảy Nghịch Hắc Giao: vảy đen ánh lam, gân vảy còn chạy tia sét.
  const p=palette('10132c 232a58 3a4a8e 5fa0dc c9ecff');
  poly((x)=>x<17?p[2]:p[1],17,3,26,9,30,19,25,28,17,33,9,28,5,19,9,9);
  poly(p[1],17,33,25,28,30,19,27,20,22,27,17,29,12,27,7,20,5,19,9,28);
  for (const [r,c] of [[0,p[3]],[4,p[2]],[8,p[3]]]) { line(c,9+r*.5,11+r,17,6+r,25-r*.5,11+r); }
  line(p[4],9,10,17,4,24,8); line(p[3],17,5,17,31);
  for (const [c,d] of [[0x16204a,1],[gold,0]]) line(c,20,8+d,14,17+d,20,18+d,14,27+d);
  line(white,18,11,15,16);
},'ky-vat');

// Nút Menu của trang Đạo Cơ: đài đá ba bậc viền vàng, năm hạt ngũ hành quanh bậc giữa, lõi linh khí ở trên.
write('dao-co-shortcut',()=>{
  const stone=palette('1d3440 2f5560 4d7f84 7fb3ae c4e6d6'), core=hues.jade;
  const step=(cy,rx,ry,h)=>{
    for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
      const dx=(x-17.5)/rx, top=(y-cy)/ry, side=(y-cy-h)/ry;
      if (Math.abs(dx)>1) continue;
      if (dx*dx+top*top<=1) dot(x,y,stone[dx*dx+top*top>.72?4:dx<-.1?3:2]);
      else if (y>cy && dx*dx+side*side<=1) dot(x,y,stone[dx<-.35?2:dx<.45?1:0]);
    }
    for (let a=0;a<=1;a+=.01) dot(17.5+Math.cos(Math.PI*a)*(rx-.6),cy+Math.sin(Math.PI*a)*(ry-.4),a>.62?0xfff0b8:a>.3?gold:amber);
  };
  step(26,16,5,4);
  step(21,11.5,3.8,4);
  step(16.5,7,2.4,3.5);
  for (const [x,y,p] of [[5,27,hues.moc],[11,30,hues.hoa],[17,31,hues.tho],[23,30,hues.kim],[29,27,hues.thuy]]) {
    poly(ink,x-1,y-2,x+3,y-2,x+3,y+2,x-1,y+2);
    dot(x,y-1,p[4]); dot(x+1,y-1,p[3]); dot(x,y,p[3]); dot(x+1,y,p[2]);
  }
  poly(core[1],17,2,23,9,18,16,12,9);
  poly(core[3],17,3,17,15,13,9);
  poly(core[2],18,3,22,9,18,15);
  poly(core[4],17,5,18,9,17,12,15,9);
},'');

function write(id,draw,folder='alchemy') {
  cells=new Array(size*size);
  draw();
  outline();
  if (!pills[id]) { sparkle(id==='loi-tuy'?29:27,id==='loi-tuy'?22:6); dot(6,12,white); }
  // Icon trên Menu cùng cỡ 72 điểm ảnh với các nút khác.
  const zoom=folder?3:2, side=size*zoom, rgba=Buffer.alloc(side*side*4);
  for (let y=0;y<side;y++) for (let x=0;x<side;x++) {
    const c=cells[Math.floor(x/zoom)+Math.floor(y/zoom)*size];
    if (c!==undefined) rgba.set([c>>16,c>>8&255,c&255,255],(x+y*side)*4);
  }
  if (folder) mkdirSync(new URL(`../assets/ui/${folder}/`,import.meta.url),{recursive:true});
  writeFileSync(new URL(`../assets/ui/${folder && folder+'/'}${id}.png`,import.meta.url),encodePng(side,side,rgba));
}
