import {swimFrames} from './con-seat-motion.js';

export const lamPhongDensity = 2;
const columns = 7;
export const lamPhongBounds = [
  [-138,-53,220,137],
  [-95,-68,158,144],
  [-101,-52,167,143],
  [-79,-70,155,160],
  [-70,-55,140,153]
];

const stride = Math.max(...lamPhongBounds.map(([, , width]) => width));
let nextRow = 0;
const rows = lamPhongBounds.map(([, , , height]) => {
  const top = nextRow;
  nextRow += height*swimFrames/columns;
  return top;
});
export const lamPhongAtlasSize = [stride*columns*lamPhongDensity, nextRow*lamPhongDensity];

export function lamPhongAtlasOrigin(row, frame) {
  return [
    frame%columns*stride*lamPhongDensity,
    (rows[row]+Math.floor(frame/columns)*lamPhongBounds[row][3])*lamPhongDensity
  ];
}
