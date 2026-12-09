export const iceBatName='Hàn Dực Băng Bức';
export const iceBatIds=['ice-bat-1','ice-bat-2','ice-bat-3'];
export const iceBatCampEntrance={x:2496,y:1777};

export function inIceBatCamp(x,y) {
  return ((x-2690)/530)**2+((y-1795)/365)**2<=1;
}
