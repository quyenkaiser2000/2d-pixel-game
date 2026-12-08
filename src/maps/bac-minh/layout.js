export const seaMapId = 'bac-minh';
export const seaName = 'Biển Bắc Minh';
export const mapWidth = 3680;
export const mapHeight = 2280;
export const spawn = [530, 1110];

export function shoreX(y) {
  return 575 + 122*Math.cos((y-1080)*.0035) + 91*Math.sin(y*.005)
    + 43*Math.cos((y+90)*.011) + 12*Math.sin(y*.025);
}

export function waterAt(x,y) {
  return x > shoreX(y);
}

export function canWalk(x,y) {
  return x>=22 && y>=22 && x<=mapWidth-22 && y<=mapHeight-22;
}

export function seaZone(x,y) {
  const distance=x-shoreX(y);
  if (distance<=8) return 'Bến Đá Bắc Minh';
  return distance<720 ? 'Vùng Nước Nông' : 'Ngoài Khơi Bắc Minh';
}
