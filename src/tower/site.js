export const towerRidge={id:'foothills',x:2190,y:1695,rx:204,ry:153};
export const towerHall={type:'sky-tower',name:'Thông Thiên Tháp',x:2212,y:1655,w:280,h:314,anchor:10};
export const towerStair={x:towerHall.x,top:1650,bottom:1686,width:64,run:6,painted:true};
export const towerKeeper={
  id:'tower-keeper',name:'Thủ Tháp Chân Nhân',label:'Thông Thiên Tháp',type:'tower-keeper',
  x:towerHall.x,y:1721,w:132,h:72
};
export const towerStatues=[[2212,1796],[2120,1784],[2304,1784]].map(([x,y],i)=>({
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
  if(x<2085 || x>2340 || y<1550 || y>1810) return false;
  const dx=Math.abs(x-towerHall.x);
  if(dx<99 && y>=1569 && y<=towerHall.y && dx+Math.max(0,y-1630,1598-y)<110) return true;
  if(dx>32 && dx<42 && y>towerHall.y && y<towerHall.y+31) return true;
  return towerStatues.some(item=>((x-item.x)/22)**2+((y-item.y)/10)**2<=1);
}
