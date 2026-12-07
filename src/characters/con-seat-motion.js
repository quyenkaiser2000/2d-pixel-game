export const swimWidth = 220;
export const swimHeight = 174;
export const swimFrames = 14;
export const swimSeats = [[137,63], [127,63], [127,63], [110,63], [110,63]];

export const riderCell = 64;
export const riderColumns = swimFrames;
export const riderDirections = [1,3,4,2,-2,-1,-4,-3];
export const riderHip = [32, 37];
export const riderSkinRows = {'nguyet-hoa':2, 'truc-anh':3, 'lam-phong':4};
export const crestBox = [91, 59, 38, 46];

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
  return [frame, skin*riderDirections.length+angle];
}
