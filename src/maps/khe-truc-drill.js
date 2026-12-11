export const kheDrillMap='khe-truc';
export const kheDrillTarget=Object.freeze({x:642,y:407});
export const kheDrillSite='ban-ve-tung-moc-kiem';
export const kheDrillReach=112;
export const kheDrillHalfWidth=17;
export const nearKheDrill=(map,point)=>map===kheDrillMap && point &&
  Math.hypot(point.x-kheDrillTarget.x,point.y-kheDrillTarget.y)<=85;

export function inKheDrillStrike(point,{dx,dy}) {
  const x=point.x-kheDrillTarget.x,y=point.y-kheDrillTarget.y;
  const forward=x*dx+y*dy;
  return forward>=0 && forward<=kheDrillReach && Math.abs(x*dy-y*dx)<=kheDrillHalfWidth;
}
