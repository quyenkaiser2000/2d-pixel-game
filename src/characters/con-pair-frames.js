import {conPairFrames} from './con-pair-motion.js';

export const conPairDensity = 2;
const columns = 9;
const banks = Math.ceil(conPairFrames/columns);
export const conPairBounds = [
  [-138,-56,222,143],
  [-96,-71,160,151],
  [-102,-55,170,150],
  [-82,-73,159,165],
  [-73,-59,146,161]
];

const stride = Math.max(...conPairBounds.map(([, , width]) => width));
let nextRow = 0;
const rows = conPairBounds.map(([, , , height]) => {
  const top = nextRow;
  nextRow += height*banks;
  return top;
});
export const conPairAtlasSize = [stride*columns*conPairDensity, nextRow*conPairDensity];

export function conPairAtlasOrigin(row, frame) {
  return [
    frame%columns*stride*conPairDensity,
    (rows[row]+Math.floor(frame/columns)*conPairBounds[row][3])*conPairDensity
  ];
}
