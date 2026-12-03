// Ground extents of the outcrops. Their painted crowns are higher than the walkable floor.
export const herbOutcrops=[
  {x:531,y:1416,rx:35,ry:12,height:40,seed:119},
  {x:570,y:1411,rx:21,ry:10,height:27,seed:293},
  {x:685,y:1577,rx:36,ry:13,height:28,seed:57},
  {x:662,y:1607,rx:22,ry:11,height:19,seed:425},
  {x:1095,y:1600,rx:34,ry:14,height:32,seed:173},
  {x:1080,y:1652,rx:28,ry:13,height:23,seed:517}
];

export const herbKiln={x:675,y:1490};
export const herbBrook=[[539,1405],[540,1431],[548,1449],[530,1470],[525,1490],[517,1535],
  [501,1559],[491,1568],[486,1577]];
export const herbBrookCrossing={x:512,y:1481,w:32,h:22};

export const sealOutcrops=[
  {x:2673,y:1190,rx:53,ry:21,height:57,seed:81},
  {x:2718,y:1224,rx:55,ry:21,height:84,seed:31},
  {x:2744,y:1252,rx:34,ry:16,height:64,seed:52},
  {x:2658,y:1281,rx:49,ry:19,height:78,seed:289},
  {x:2648,y:1353,rx:44,ry:18,height:62,seed:297},
  {x:2658,y:1411,rx:38,ry:16,height:56,seed:371},
  {x:3002,y:1177,rx:63,ry:20,height:64,seed:903},
  {x:2970,y:1211,rx:56,ry:19,height:73,seed:47},
  {x:2950,y:1244,rx:40,ry:15,height:63,seed:831},
  {x:3025,y:1270,rx:47,ry:17,height:59,seed:613},
  {x:3028,y:1396,rx:36,ry:13,height:50,seed:406},
  {x:2996,y:1441,rx:32,ry:12,height:35,seed:43},
  {x:2917,y:1504,rx:33,ry:12,height:35,seed:627},
  {x:3031,y:1521,rx:20,ry:9,height:31,seed:705}
];

const outcrops=[...herbOutcrops,...sealOutcrops];
const brookSections=herbBrook.slice(1).map(([bx,by],i)=>{
  const [ax,ay]=herbBrook[i],dx=bx-ax,dy=by-ay;
  return {ax,ay,dx,dy,lengthSquared:dx*dx+dy*dy};
});

export function valleySolidAt(x,y) {
  const herbValley=x>=458 && x<=1135 && y>=1388 && y<=1668;
  const sealValley=x>=2600 && x<=3076 && y>=1156 && y<=1532;
  if(!herbValley && !sealValley) return false;
  const crossing=herbBrookCrossing;
  const onCrossing=x>=crossing.x && x<=crossing.x+crossing.w && y>=crossing.y && y<=crossing.y+crossing.h;
  if(x>=458 && x<=559 && y>1397 && y<1582 && !onCrossing){
    if(brookSections.some(({ax,ay,dx,dy,lengthSquared})=>{
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/lengthSquared));
      return Math.hypot(x-ax-t*dx,y-ay-t*dy)<6;
    })) return true;
  }
  if(Math.hypot((x-herbKiln.x)/16,(y-herbKiln.y)/10)<1) return true;
  const rocks=herbValley?herbOutcrops:sealOutcrops;
  return rocks.some(rock=>((x-rock.x)/rock.rx)**2+((y-rock.y)/rock.ry)**2<.83**2);
}

export function valleySceneryAt(x,y) {
  if(x>464 && x<715 && y>1383 && y<1540) return true;
  if(x>2620 && x<3065 && y>1160 && y<1459) return true;
  return outcrops.some(rock=>Math.hypot((x-rock.x)/(rock.rx+12),(y-rock.y)/(rock.ry+19))<1);
}
