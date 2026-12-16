import {hallFootprintAt,hallGroundY,pointInOutline,stairHalfWidthAt,swordHallView} from './island-layout.js';
import {herbCrownHeight} from './herb-crown.js';

export const herbHall={type:'hall',x:483,y:1445,width:428,style:'herb',name:'Linh Dược Các'};
export const herbHallHeight=280+herbCrownHeight;
const flight=(top,bottom,topWidth,width,run)=>({x:herbHall.x,top,bottom,topWidth,width,run,painted:true});
export const herbHallFlights=[flight(1410,1438,54,70,7),flight(1450,1490,80,100,8)];
export const herbHallLandings=[{x:herbHall.x,top:1438,bottom:1450,topWidth:70,width:80}];
export const herbHallCheek=8;
export const herbHallCanalCrossing={x:463,y:1502,w:40,h:32};
export const herbHallView={...swordHallView,doorY:herbHallFlights[0].top,groundHeight:-40};
export const herbHallGroundY=depth=>hallGroundY(herbHallView,depth);
export const herbHallCrownRoof={left:-74,right:74,front:-46,back:-126,eave:189,rise:29,hip:29};
export const herbHallPlan={
  main:{left:-103,right:103,back:-131,front:0},
  wings:[
    {left:-165,right:-96,back:-101,front:-43},
    {left:96,right:165,back:-101,front:-43}
  ],
  towers:[
    {left:-199,right:-150,back:-86,front:-23},
    {left:150,right:199,back:-86,front:-23}
  ]
};
export const herbHallFootprints=[herbHallPlan.main,...herbHallPlan.wings,...herbHallPlan.towers];
const stairSections=[...herbHallFlights,...herbHallLandings];

export function herbHallFootprintAt(x) {
  return hallFootprintAt({x:x-herbHall.x,parts:herbHallFootprints,groundY:herbHallGroundY});
}

export function herbHallSolidAt(x,y) {
  const side=Math.abs(x-herbHall.x);
  const section=stairSections.find(stair=>y>=stair.top && y<=stair.bottom);
  const half=section?stairHalfWidthAt(section,y):0;
  if(section && side>=half && side<half+herbHallCheek) return true;
  const footprint=herbHallFootprintAt(x);
  return Boolean(footprint && y>=footprint.back && y<footprint.front && !(section && side<half));
}

export const herbHallCourt=[
  [383,1353],[581,1353],[614,1375],[661,1393],[687,1412],[694,1444],[683,1475],
  [644,1502],[548,1502],[514,1515],[449,1515],[415,1497],[338,1482],
  [290,1456],[272,1430],[292,1405],[344,1375]
];
export function onHerbHallCourt(x,y,padding=0) {
  return x>=272-padding && x<=694+padding && y>=1353-padding && y<=1515+padding &&
    pointInOutline(x,y,herbHallCourt,padding);
}
