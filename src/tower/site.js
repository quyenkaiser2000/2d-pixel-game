import {plazaExtension} from '../maps/tong-mon/plaza-layout.js';

// Keep the island clear of the south-east corner of the expanded gate court.
export const towerOffset={x:60,y:plazaExtension};
const {x:shiftX,y:shiftY}=towerOffset;
export const towerRidge={id:'foothills',x:2190+shiftX,y:1695+shiftY,rx:232,ry:172};
export const towerRailBounds={x:2020+shiftX,y:1584+shiftY,w:354,h:274};
export function inTowerGrounds(x,y) {
  return Math.abs(x-towerRidge.x)<towerRidge.rx+8 && Math.abs(y-towerRidge.y)<towerRidge.ry+13;
}
export const towerHall={type:'sky-tower',name:'Thông Thiên Tháp',x:towerRidge.x+22,y:towerRidge.y-40,w:312,h:378,anchor:10};
export const towerStair={x:towerHall.x,top:towerHall.y-5,bottom:towerHall.y+31,topWidth:54,width:64,run:6,painted:true};
// Leave the bridge mouth and the two garden landings open. The same lines
// locate both the coping stones and the collision strips.
export const towerWalls=[
  [[2032,1692],[2032,1674]],
  [[2099,1674],[2099,1612],[2324,1612],[2360,1652],[2360,1692]],
  [[2032,1738],[2032,1752],[2080,1805],[2145,1833],[2260,1833],[2321,1814],[2350,1786],[2360,1751],[2360,1738]]
].map(line=>line.map(([x,y])=>[x+shiftX,y+shiftY]));
export const towerLamps=[[2032,1674],[2099,1674],[2360,1676],[2032,1752],[2360,1751]].map(([x,y])=>({
  type:'tower-lamp',x:x+shiftX,y:y+shiftY,w:22,h:78,anchor:5
}));
const parapets=towerWalls.flatMap(points=>points.slice(1).map(([x,y],i)=>{
  const [ax,ay]=points[i],dx=x-ax,dy=y-ay;
  return {ax,ay,dx,dy,length2:dx*dx+dy*dy};
}));
export const towerKeeper={
  id:'tower-keeper',name:'Thủ Tháp Chân Nhân',label:'Thông Thiên Tháp',type:'tower-keeper',
  x:towerHall.x,y:towerHall.y+66,w:132,h:72
};
export const towerStatues=[[0,75],[-80,48],[80,48]].map(([dx,dy],i)=>({
  id:'tower-statue-'+(i+1),type:'tower-statue',rank:i+1,label:'Tượng vinh danh · Hạng '+(i+1),
  x:towerKeeper.x+dx,y:towerKeeper.y+dy,w:92,h:i===0?89:79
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
  if(!inTowerGrounds(x,y)) return false;
  const dx=Math.abs(x-towerHall.x);
  // The plinth's front face spans 130 px. Both returns recede 20 px
  // over their 36 px run, in the same projection as the carved side bays.
  if(dx<=101 && y>=towerHall.y-86+Math.max(0,dx-76) && y<=towerHall.y-Math.max(0,dx-65)*20/36) return true;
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
