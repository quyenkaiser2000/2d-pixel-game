// Ground extents of the outcrops. Their painted crowns are higher than the walkable floor.
export const herbOutcrops=[
  {x:335,y:1502,rx:28,ry:12,height:34,seed:119},
  {x:900,y:1342,rx:21,ry:10,height:27,seed:293},
  {x:894,y:1380,rx:36,ry:13,height:28,seed:57},
  {x:921,y:1370,rx:22,ry:11,height:19,seed:425},
  {x:1095,y:1600,rx:34,ry:14,height:32,seed:173},
  {x:1080,y:1652,rx:28,ry:13,height:23,seed:517}
];

export const herbKiln={x:826,y:1474};
// Spring x, opening width, fall length, lip drop and lateral drift.
export const herbSprings=[[405,16,138,4,-8],[610,42,196,5,5],[934,14,114,4,7]];
// The bank, moving highlights and lip all follow the same narrowing bed.
// t=0 is the overfall and t=1 is the spring under the rocks.
export function springSection(x,width,u,v,t) {
  const bend=Math.sin(t*3+x)*width*.1*t;
  return [x+(u-x)*(1-.48*t)+bend,v-t*(width*.55+8)];
}

export const herbBrookCrossing={x:420,y:1525,w:49,h:28};
// The narrow conduit widens into a brook only when it reaches the
// long span. Its six-unit banks must clear both edges of the elbow.
export const herbBrook=[[463,1532],[452,1533],[444,1537],[438,1550],[431,1560],[417,1579]];

export const sealOutcrops=[];

const outcrops=[...herbOutcrops,...sealOutcrops];
const brookX=herbBrook.map(([x])=>x),brookY=herbBrook.map(([,y])=>y);
const brookBounds={left:Math.min(...brookX)-6,right:Math.max(...brookX)+6,
  top:Math.min(...brookY)-6,bottom:Math.max(...brookY)+6};
const brookSections=herbBrook.slice(1).map(([bx,by],i)=>{
  const [ax,ay]=herbBrook[i],dx=bx-ax,dy=by-ay;
  return {ax,ay,dx,dy,lengthSquared:dx*dx+dy*dy};
});

export function valleySolidAt(x,y) {
  const herbValley=x>=300 && x<=1135 && y>=1328 && y<=1668;
  const sealValley=x>=2520 && x<=3220 && y>=1220 && y<=1620;
  if(!herbValley && !sealValley) return false;
  const crossing=herbBrookCrossing;
  const onCrossing=x>=crossing.x && x<=crossing.x+crossing.w && y>=crossing.y && y<=crossing.y+crossing.h;
  if(!onCrossing && x>=brookBounds.left && x<=brookBounds.right && y>=brookBounds.top && y<=brookBounds.bottom){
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
  if(x>2600 && x<3090 && y>1120 && y<1560) return true;
  return outcrops.some(rock=>Math.hypot((x-rock.x)/(rock.rx+12),(y-rock.y)/(rock.ry+19))<1);
}
