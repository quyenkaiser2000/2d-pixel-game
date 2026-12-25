// Bãi rễ trên Liên Vụ Đàm, nơi Mạc Tầm bị giữ. Nước chảy từ đông sang tây như ngoài đầm.
// Máy chủ và trình duyệt dùng chung địa hình này.
const within = ({x, y, rx, ry}, px, py, pad = 0) => ((px - x) / (rx + pad)) ** 2 + ((py - y) / (ry + pad)) ** 2 < 1;

export const stageWidth = 960, stageHeight = 640;
export const heroStart = [566, 474];
export const bossStart = Object.freeze({x:410, y:292});
export const nest = Object.freeze({x:212, y:172, rx:54, ry:27});
// Cọc lũ gãy có Mạc Tầm, trên bãi khô phía đông.
export const captive = Object.freeze({x:794, y:206, rx:22, ry:11});
export const sandbars = Object.freeze([
  {x:318, y:452, rx:88, ry:37}, {x:548, y:318, rx:82, ry:34}, {x:794, y:214, rx:86, ry:45}
].map(Object.freeze));

/* Hai cửa lạch chắn bằng then gỗ. (x, y) là chỗ đứng rút then, path là lòng lạch từ đầu nước tới chỗ nước đổ về.
   Lạch tràn đưa nước về ổ rễ. Lạch kia đổ thẳng vào chân cọc lũ, nơi Mạc Tầm đang bị giữ. */
export const channels = Object.freeze([
  {id:'lach-tran', label:'Mở lạch tràn phía bắc', x:610, y:138, right:true,
    path:[[616, 30], [611, 84], [608, 124], [582, 140], [534, 132], [466, 117], [398, 119], [328, 136], [272, 151], [234, 165]]},
  {id:'lach-coc', label:'Mở lạch dưới chân cọc', x:650, y:462, right:false,
    path:[[640, 600], [649, 520], [650, 446], [673, 408], [708, 368], [737, 322], [759, 280], [778, 246]]}
].map(Object.freeze));
export const channelReach = 36;

export const isDry = (x, y) => sandbars.some(bar => within(bar, x, y));
export function canWalk(x, y) {
  return x >= 110 && x <= 850 && y >= 88 && y <= 552 && !within(nest, x, y) && !within(captive, x, y);
}
// Lội nước chậm hơn đi trên bãi khô.
export const speedAt = (x, y) => isDry(x, y) ? 1 : .86;
