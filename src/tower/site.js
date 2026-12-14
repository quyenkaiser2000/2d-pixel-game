export const towerRidge={id:'foothills',x:2190,y:1695,rx:232,ry:172};
export function inTowerGrounds(x,y) {
  return Math.abs(x-towerRidge.x)<towerRidge.rx+8 && Math.abs(y-towerRidge.y)<towerRidge.ry+13;
}
export const towerHall={type:'sky-tower',name:'Thông Thiên Tháp',x:2212,y:1655,w:312,h:378,anchor:10};
export const towerStair={x:towerHall.x,top:1650,bottom:1686,topWidth:54,width:64,run:6,painted:true};
// Leave the bridge mouth and the two garden landings open. The same lines
// locate both the coping stones and the collision strips.
export const towerWalls=[
  [[2032,1692],[2032,1674]],
  [[2099,1674],[2099,1612],[2324,1612],[2360,1652],[2360,1692]],
  [[2032,1738],[2032,1752],[2080,1805],[2145,1833],[2260,1833],[2321,1814],[2350,1786],[2360,1751],[2360,1738]]
];
export const towerLamps=[[2032,1674],[2099,1674],[2360,1676],[2032,1752],[2360,1751]].map(([x,y])=>({
  type:'tower-lamp',x,y,w:22,h:78,anchor:5
}));
const parapets=towerWalls.flatMap(points=>points.slice(1).map(([x,y],i)=>{
  const [ax,ay]=points[i],dx=x-ax,dy=y-ay;
  return {ax,ay,dx,dy,length2:dx*dx+dy*dy};
}));
export const towerKeeper={
  id:'tower-keeper',name:'Thủ Tháp Chân Nhân',label:'Thông Thiên Tháp',type:'tower-keeper',
  x:towerHall.x,y:1721,w:132,h:72
};
export const towerStatues=[[2212,1796],[2132,1769],[2292,1769]].map(([x,y],i)=>({
  id:'tower-statue-'+(i+1),type:'tower-statue',rank:i+1,label:'Tượng vinh danh · Hạng '+(i+1),
  x,y,w:92,h:i===0?89:79
}));

export function towerSiteAt(x,y) {
  const dy=y-towerKeeper.y;
  if(dy>=-70 && dy<=6 && Math.abs(x-towerKeeper.x)<(dy<=-54?56:23)) return towerKeeper;
  return towerStatues.find(item=>{
    const dy=y-item.y;
    return dy>=-item.h && dy<=21 && Math.abs(x-item.x)<(dy>=6?41:23);
  });
}

export function towerSolidAt(x,y) {
  if(x<2022 || x>2370 || y<1550 || y>1838) return false;
  const dx=Math.abs(x-towerHall.x);
  // The plinth's front face spans 130 px. Both returns recede 20 px
  // over their 36 px run, in the same projection as the carved side bays.
  if(dx<=101 && y>=1569+Math.max(0,dx-76) && y<=towerHall.y-Math.max(0,dx-65)*20/36) return true;
  if(y>towerHall.y && y<towerStair.bottom+2) {
    const {top,bottom,width,topWidth}=towerStair;
    const half=(topWidth+(width-topWidth)*(y-top)/(bottom-top))/2;
    if(dx>half && dx<half+10) return true;
  }
  for(const {ax,ay,dx,dy,length2} of parapets) {
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/length2));
    if((x-ax-dx*t)**2+(y-ay-dy*t)**2<=16) return true;
  }
  if(towerLamps.some(lamp=>Math.abs(x-lamp.x)<6 && Math.abs(y-lamp.y)<4)) return true;
  return towerStatues.some(item=>((x-item.x)/22)**2+((y-item.y)/10)**2<=1);
}
