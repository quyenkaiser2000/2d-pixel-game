// Local axes map a forward distance and a sideways offset into the forest.
export const directions = {
  1:{x:1,y:0,lx:0,ly:1,face:'side',label:'Phải'},
  '-1':{x:-1,y:0,lx:0,ly:1,face:'side',label:'Trái'},
  2:{x:0,y:1,lx:-1,ly:0,face:'down',label:'Xuống'},
  '-2':{x:0,y:-1,lx:1,ly:0,face:'up',label:'Lên'},
  3:{x:Math.SQRT1_2,y:Math.SQRT1_2,lx:-Math.SQRT1_2,ly:Math.SQRT1_2,face:'side',label:'Xuống phải'},
  '-3':{x:-Math.SQRT1_2,y:-Math.SQRT1_2,lx:-Math.SQRT1_2,ly:Math.SQRT1_2,face:'side',label:'Lên trái'},
  4:{x:Math.SQRT1_2,y:-Math.SQRT1_2,lx:Math.SQRT1_2,ly:Math.SQRT1_2,face:'side',label:'Lên phải'},
  '-4':{x:-Math.SQRT1_2,y:Math.SQRT1_2,lx:Math.SQRT1_2,ly:Math.SQRT1_2,face:'side',label:'Xuống trái'}
};
const directionOctants=[1,3,2,-4,-1,-3,-2,4];
export function directionFromVector(x,y) {
  if (!x && !y) return 0;
  return directionOctants[(Math.round(Math.atan2(y,x)*4/Math.PI)+8)%8];
}

export function directionReach(axis) {
  return 1-.2*axis.y*axis.y;
}
