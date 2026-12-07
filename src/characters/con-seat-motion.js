export const swimFrames = 14;
export const swimSeats = [[137,63], [127,63], [127,63], [110,63], [110,63]];
export const swimDensity = 2;
export const swimAtlasColumns = 7;
export const swimBounds = [
  [7,32,207,107], [8,0,203,153], [15,14,191,153], [22,8,177,157], [30,16,164,153]
];
const swimBanks = swimFrames/swimAtlasColumns;
let nextAtlasRow = 0;
const swimRows = swimBounds.map(([, , , height]) => {
  const top = nextAtlasRow;
  nextAtlasRow += height*swimBanks;
  return top;
});
const swimColumnWidth = Math.max(...swimBounds.map(([, , width]) => width));
export const swimAtlasSize = [swimColumnWidth*swimAtlasColumns*swimDensity, nextAtlasRow*swimDensity];

export const riderCell = 64;
export const riderDensity = 2;
export const riderFrames = 7;
export const riderColumns = riderFrames*2;
export const riderDirections = [1,3,4,2,-2,-1,-4,-3];
export const riderHip = [32, 37];
export const riderSkinRows = {'nguyet-hoa':2, 'truc-anh':3, 'lam-phong':4};
export const riderAtlasRows = (Object.keys(riderSkinRows).length+2)*riderDirections.length/2;
export const crestBox = [91, 59, 38, 46];

export function swimAtlasOrigin(row, frame) {
  return [
    (frame % swimAtlasColumns)*swimColumnWidth*swimDensity,
    (swimRows[row]+Math.floor(frame/swimAtlasColumns)*swimBounds[row][3])*swimDensity
  ];
}

export function swimAngle(frame) {
  return frame * 2 * Math.PI / swimFrames;
}

export function seatPose(row, frame) {
  const phase = swimAngle(frame);
  const centered = row >= 3;
  return {
    x:(centered ? .62 : .86) * Math.sin(phase - .55),
    y:(centered ? 1.3 : 1.1) * Math.sin(phase + .42),
    pitch:(centered ? .017 : .036) * Math.sin(phase - .85)
  };
}

export function conRiderCell(skin, angle, frame) {
  const pose = skin*riderDirections.length+angle;
  return [(pose%2)*riderFrames+Math.floor(frame*riderFrames/swimFrames), Math.floor(pose/2)];
}
