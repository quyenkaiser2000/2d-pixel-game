import {hallFootprintAt,hallGroundY,pointInOutline,stairHalfWidthAt,swordHallView} from './island-layout.js';
import {herbCrownHeight} from './herb-crown.js';

export const herbHall={type:'hall',x:483,y:1445,width:428,style:'herb',name:'Linh Dược Các'};
const flight=(top,bottom,topWidth,width,run)=>({x:herbHall.x,top,bottom,topWidth,width,run,painted:true});
export const herbHallFlights=[flight(1410,1438,54,70,7),flight(1450,1490,80,100,8)];
export const herbHallLandings=[{x:herbHall.x,top:1438,bottom:1450,topWidth:70,width:80}];
export const herbHallCheek=8;
export const herbHallCanalCrossing={x:463,y:1502,w:40,h:32};
export const herbHallView={...swordHallView,doorY:herbHallFlights[0].top,groundHeight:-40};
export const herbHallGroundY=depth=>hallGroundY(herbHallView,depth);
// All dimensions are in the same depth/height space as the stair threshold.
// The foot of each upper storey is also the inner rim of the roof below it.
export const herbGallery={left:-80,right:80,front:-24,back:-117,z:126};
export const herbAttic={left:-54,right:54,front:-48,back:-103,z:192};
export const herbMainEave={left:-122,right:122,front:13,back:-133,eave:108,arch:18};
export const herbHallCrownRoof={left:-75,right:75,front:-36,back:-112,eave:231,rise:16,hip:54,arch:7};
export function herbProjection(x,d,z) {
  const {doorY,depthScale,heightScale}=herbHallView;
  return [x*(1+Math.min(0,d)*.00047),doorY+d*depthScale-z*heightScale];
}
const {front,back,eave,rise}=herbHallCrownRoof;
export const herbRidgeY=herbProjection(0,(front+back)/2,eave+rise)[1];
export const herbHallHeight=Math.ceil(herbHall.y-herbRidgeY+herbCrownHeight);
export const herbDoorDepth=-22;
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
// Share the upper roof geometry with the light pass. The live bud glow
// needs the projected ridge centre, not the tower's ground position.
export const herbSideRoofs=herbHallPlan.towers.map(tower=>{
  const upper={left:tower.left+4,right:tower.right-4,front:tower.front-12,back:tower.back+4,z:96};
  const lower={left:tower.left-10,right:tower.right+10,front:tower.front+9,back:tower.back-8,eave:82};
  const left=tower.left-8,right=tower.right+8,front=upper.front+9,back=upper.back-7;
  const eave=147,rise=19;
  return {upper,lower,left,right,front,back,eave,rise,hip:24,
    at:herbProjection((left+right)/2,(front+back)/2,eave+rise)};
});
// Hooks and front tiles follow the same curve under the arch and hips.
export const fasciaDepth=7.4;
export const eaveCut=span=>Math.min(span*.31,26);
export const eaveLift=(bow,arch=0)=>arch*bow**8-4*bow;
function hook({left,right,front,eave,arch},x,size) {
  const span=(right-left)/2;
  const offset=Math.abs(x-(left+right)/2)/(span-eaveCut(span));
  const z=eave+3+eaveLift(Math.cos(offset*Math.PI/2),arch);
  const [dx,y]=herbProjection(x,front,z);
  return {at:[dx,y+fasciaDepth],size};
}
export const herbLanterns=[
  ...herbSideRoofs.map(({lower})=>hook(lower,(lower.left+lower.right)/2,.79)),
  ...[-1,1].map(side=>hook(herbMainEave,side*79,1))
];
export const herbBanners=[-56,56].map(dx=>{
  const {at}=hook(herbMainEave,dx,1);
  return {x:herbHall.x+at[0],y:at[1]+5};
});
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
