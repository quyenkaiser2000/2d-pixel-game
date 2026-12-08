export const retreatMapId = 'tieu-vu';
export const mapWidth = 1280;
export const mapHeight = 960;
export const center = {x:640,y:450};
export const paving = {rx:475,ry:340};
export const pool = {rx:330,ry:235};
export const spring = {...center};
export const spawn = [640,746];

export function radiusAt(x,y,{rx,ry}) {
  return Math.hypot((x-center.x)/rx,(y-center.y)/ry);
}

export const canWalk = (x,y) => x >= 18 && x <= mapWidth-18 && y >= 18 && y <= mapHeight-18;
export const waterAt = (x,y) => radiusAt(x,y,pool) < 1;
