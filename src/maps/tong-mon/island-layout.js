export const islandCourts={
  sword:{x:785,y:896,rx:280,ry:150},
  herb:{x:602,y:1490,rx:126,ry:61},
  library:{x:3370,y:625,rx:328,ry:166},
  seal:{x:2845,y:1375,rx:236,ry:156}
};

const poolProfile=[
  [3197,567],[3224,553],[3265,542],[3312,546],[3355,566],[3371,584],[3377,616],
  [3360,643],[3331,664],[3294,674],[3250,666],[3217,655],[3188,633],[3171,594],[3177,578]
];
export const libraryPondWaterline=poolProfile.map(([x,y])=>[
  3274+(x-3274)*.96,y+Math.max(-3,4-(y-603)*.11)
]);
// Orient the masonry in the horizontal plane. Only the far inner wall and
// the outside of the near bank are visible from this elevation.
export const libraryPondRim=libraryPondWaterline.map(([x,y],i,water)=>{
  const pitch=.6;
  const [a,b]=water.at(i-1),[u,v]=water[(i+1)%water.length];
  const dx=u-a,dy=(v-b)/pitch,len=Math.hypot(dx,dy);
  const nx=dy/len,ny=-dx/len;
  const top=y-12*Math.min(1,Math.max(0,-ny*1.35));
  const edge=[x+nx*10,top+ny*10*pitch];
  return {lip:[x,top],edge,foot:[edge[0],edge[1]+5.6],line:[x,y]};
});
// Collision, lantern placement and the paving all use the outside at ground level.
export const libraryPond={x:3274,y:603,rx:110,ry:81,theme:'library',outline:libraryPondRim.map(r=>r.foot)};
// Freestanding lights on the two dry shoulders, beyond the bank and its coping.
export const libraryPondLamps=[[3203,534],[3349,534]];
export const libraryBankScale=.68;

export const herbPond={x:393,y:1630,rx:82,ry:54,theme:'herb'};
export const herbFountain={x:herbPond.x,y:herbPond.y,w:164,h:80,overhang:45};
export const islandPools=[herbPond,libraryPond];

export const swordBeds=[];
export const libraryBeds=[[3246,441,27,15],[3080,626,18,13],[3710,602,17,14],[3585,775,24,13]];
export const sealBeds=[];
export const herbIslandBeds=[[302,1470,17,12],[306,1741,18,8],[1100,1505,22,25],[864,1857,25,10]];
export function onSwordBed(x,y,padding=0) {
  return libraryBeds.some(([bx,by,rx,ry])=>((x-bx)/(rx+2+padding))**2+((y-by)/(ry+1+padding))**2<1) ||
    [...swordBeds,...herbIslandBeds,...sealBeds].some(([bx,by,rx,ry])=>((x-bx)/(rx+9+padding))**2+((y-by)/(ry+7+padding))**2<1);
}

/* Vấn Kiếm Phong (dựng lại theo ảnh mẫu): bệ điện cao phía bắc, nền vuông nâng cao,
   sân tròn ở giữa, bốn hồ sen ở bốn góc, bốn lối chữ thập, vòi nước tràn qua tường nam thành thác. */
export const swordPlaza={
  x:785,y:912,
  plaza:{rx:200,ry:110}, coping:{rx:209,ry:118},
  platform:{x:505,y:740,w:560,h:300,inset:12},
  plinth:{x:560,y:624,w:450,face:709,bottom:740},
  arms:[{x:725,y:740,w:120,h:70},{x:743,y:1000,w:84,h:86},{x:505,y:886,w:110,h:64},{x:955,y:886,w:110,h:64}],
  openings:{east:{y:886,h:64},west:{y:886,h:64},south:{x:743,w:84}},
  spouts:[{x:600,wall:1040,pool:{x:600,y:1062,rx:20,ry:9},edge:1142},{x:972,wall:1040,pool:{x:972,y:1060,rx:20,ry:9},edge:1119}]
};
export const swordExitStair={x:swordPlaza.x,top:swordPlaza.platform.y+swordPlaza.platform.h,
  bottom:1084,topWidth:swordPlaza.openings.south.w,width:swordPlaza.openings.south.w+8,cheek:8,run:9,painted:true};
const inRectP=(x,y,r,p=0)=>x>r.x-p&&x<r.x+r.w+p&&y>r.y-p&&y<r.y+r.h+p;
const plazaR=(x,y,e)=>((x-swordPlaza.x)/e.rx)**2+((y-swordPlaza.y)/e.ry)**2;
export function swordPondAt(x,y,padding=0) {
  const {platform:pl,coping,arms}=swordPlaza, i=pl.inset-padding;
  if(x<pl.x+i||x>pl.x+pl.w-i||y<pl.y+i||y>pl.y+pl.h-i) return false;
  if(plazaR(x,y,{rx:coping.rx+padding,ry:coping.ry+padding})<=1) return false;
  return !arms.some(r=>inRectP(x,y,r,padding));
}
export const swordRunoffX=(spout,y)=>spout.x+Math.sin((y-spout.pool.y)*.07)*4;
export function swordMoatAt(x,y,padding=0) {
  if(swordPondAt(x,y,padding)) return true;
  for(const s of swordPlaza.spouts) {
    if(((x-s.pool.x)/(s.pool.rx+padding))**2+((y-s.pool.y)/(s.pool.ry+padding))**2<1) return true;
    if(Math.abs(x-swordRunoffX(s,y))<6+padding && y>s.pool.y && y<s.edge+padding) return true;
  }
  return false;
}
export function swordPlazaSolidAt(x,y) {
  const {platform:pl,plinth,openings}=swordPlaza, right=pl.x+pl.w, bottom=pl.y+pl.h;
  // lan can bao quanh nền (chừa bốn lối), tường nam
  const nearX=Math.min(Math.abs(x-pl.x),Math.abs(x-right)), nearY=Math.abs(y-bottom);
  if(y>pl.y && y<bottom+4 && nearX<4 && !(y>openings.east.y && y<openings.east.y+openings.east.h)) return true;
  if(x>pl.x-4 && x<right+4 && y>bottom-4 && y<bottom+14 &&
    Math.abs(x-swordExitStair.x)>=stairHalfWidthAt(swordExitStair,Math.max(bottom,y))) return true;
  // lan can mép trên nền hai bên bệ điện
  if(Math.abs(y-pl.y)<4 && ((x>pl.x && x<plinth.x) || (x>plinth.x+plinth.w && x<right))) return true;
  const side=Math.abs(x-swordPlaza.x);
  const section=swordStairSections.find(stair=>y>=stair.top && y<=stair.bottom);
  const half=section ? stairHalfWidthAt(section,y) : 0;
  // The steps occupy the opening in the retaining wall. Their stone cheeks are solid.
  if(section && side>=half && side<half+(section.cheek??swordStairCheek)) return true;
  if(y>=plinth.face && y<plinth.bottom && x>plinth.x && x<plinth.x+plinth.w && side>=half) return true;
  if(y>=plinth.y+12 && y<plinth.bottom && (Math.abs(x-plinth.x)<4 || Math.abs(x-plinth.x-plinth.w)<4)) return true;
  const footprint=swordHallFootprintAt(x);
  return Boolean(footprint && y>=footprint.back && y<footprint.front && !(section && side<half));
}
const swordOutline=[[505,1040],[505,740],[560,740],[560,652],[1010,652],[1010,740],[1065,740],[1065,1040],
  [827,1040],[831,1084],[739,1084],[743,1040]];

export const swordStairCheek=9;
const swordSection=(top,bottom,topWidth,width)=>({x:swordPlaza.x,top,bottom,topWidth,width});
const swordFlight=(top,bottom,topWidth,width,run)=>({...swordSection(top,bottom,topWidth,width),run,painted:true});
export const swordStairFlights=[
  swordFlight(652,694,58,78,8),
  swordFlight(703,731,82,96,9),
  swordFlight(750,798,96,112,10)
];
export const swordStairLandings=[
  swordSection(694,703,78,82),
  swordSection(731,750,96,96)
];
const swordStairSections=[...swordStairFlights,...swordStairLandings,swordExitStair];

// The depth axis runs north-south. The porch meets the hall at elevation zero.
export const swordHallView={depthScale:.62,heightScale:.79,doorY:swordStairFlights[0].top,groundHeight:-54};
export const swordHallPlan={
  main:{left:-102,right:102,front:0,back:-134},
  galleries:[
    {left:-184,right:-88,front:-70,back:-130},
    {left:88,right:184,front:-70,back:-130}
  ],
  towers:[
    {left:-204,right:-148,front:-24,back:-104},
    {left:148,right:204,front:-24,back:-104}
  ]
};
export const swordHallFootprints=[swordHallPlan.main,...swordHallPlan.galleries,...swordHallPlan.towers];

const libraryAxis=3500;
export const libraryExit={x:3474,top:751,bottom:779,topWidth:56,width:66,run:7,cheek:7,painted:true};
export const libraryGardenSteps={x:3239,top:738,bottom:760,topWidth:34,width:40,cheek:5,run:7,painted:true};
// These low galleries return at the corners, leaving the bridge mouths,
// the pool path and the entrance to the east wing clear.
export const libraryRails=[
  [[3044,729],[3108,739],[3214,739]],
  [[3264,739],[3408,739],[3438,751]],
  [[3510,751],[3540,739],[3616,739]],
  [[3684,640],[3684,508],[3665,490]]
];
export const libraryStairCheek=8;
export const libraryStairFlights=[
  {x:libraryAxis,top:484,bottom:512,topWidth:54,width:64,run:7,painted:true},
  {x:libraryAxis,top:523,bottom:555,topWidth:74,width:86,run:8,painted:true}
];
export const libraryStairLandings=[{x:libraryAxis,top:512,bottom:523,topWidth:64,width:74}];
const libraryStairSections=[...libraryStairFlights,...libraryStairLandings];
const libraryAscents=[...libraryStairSections,libraryExit,libraryGardenSteps];
export const libraryHallView={...swordHallView,doorY:libraryStairFlights[0].top,groundHeight:-38};
export const libraryHallPlan={
  main:{left:-83,right:83,front:0,back:-112},
  galleries:[{left:-143,right:-74,front:-39,back:-93},{left:74,right:143,front:-39,back:-93}],
  towers:[{left:-156,right:-120,front:-18,back:-77},{left:120,right:156,front:-18,back:-77}]
};
export const libraryHallFootprints=[libraryHallPlan.main,...libraryHallPlan.galleries,...libraryHallPlan.towers];

export function stairHalfWidthAt({top,bottom,width,topWidth=width},y) {
  return (topWidth+(width-topWidth)*(y-top)/(bottom-top))/2;
}

// On an uphill step the stone cheeks converge. Only guide a runner who
// is already on the treads and whose straight step catches the inside edge.
export function slideAlongLibraryStair(x,y,dx,dy) {
  if(dy>=0 || Math.abs(dx)>Math.abs(dy)*.5 || y<libraryStairFlights[0].top || y>libraryExit.bottom) return;
  const flight=libraryAscents.find(f=>y>=f.top && y<=f.bottom && Math.abs(x-f.x)<stairHalfWidthAt(f,y));
  if(!flight) return;
  const next=libraryAscents.find(f=>f.x===flight.x && y+dy>=f.top && y+dy<=f.bottom);
  if(!next || Math.abs(x-flight.x)<stairHalfWidthAt(next,y+dy)) return;
  // Include the steepest taper crossed at a change of flight. Do not
  // accelerate the character when redirecting their movement.
  const taper=f=>(f.width-f.topWidth)/(2*(f.bottom-f.top));
  const slope=Math.max(taper(flight),taper(next))+.04;
  const rise=-dy/Math.hypot(1,slope);
  return [x-Math.sign(x-flight.x)*slope*rise,y-rise];
}

export function hallGroundY({doorY,depthScale,groundHeight,heightScale},depth) {
  return doorY+depth*depthScale-groundHeight*heightScale;
}

export const swordHallGroundY=depth=>hallGroundY(swordHallView,depth);
export const libraryHallGroundY=depth=>hallGroundY(libraryHallView,depth);

export function hallFootprintAt({x,parts,groundY}) {
  let front=-Infinity, back=Infinity;
  for(const part of parts) {
    if(x<part.left || x>part.right) continue;
    front=Math.max(front,part.front);
    back=Math.min(back,part.back);
  }
  if(front>-Infinity) return {front:groundY(front),back:groundY(back)};
}

export const swordHallFootprintAt=x=>hallFootprintAt({
  x:x-swordPlaza.x,parts:swordHallFootprints,groundY:swordHallGroundY
});
export const libraryHallFootprintAt=x=>hallFootprintAt({
  x:x-libraryAxis,parts:libraryHallFootprints,groundY:libraryHallGroundY
});

export function libraryHallSolidAt(x,y) {
  if(x<2998 || x>3691 || y<400 || y>libraryExit.bottom+3) return false;
  if(y>=libraryGardenSteps.top) {
    const stair=x<3360?libraryGardenSteps:libraryExit;
    const d=Math.abs(x-stair.x)-stairHalfWidthAt(stair,y);
    if(y>=stair.top && y<=stair.bottom && d>=0 && d<stair.cheek) return true;
  }
  for(const rail of libraryRails) for(let i=1;i<rail.length;i++) {
    const [a,b]=rail[i-1],[u,v]=rail[i];
    if(x<Math.min(a,u)-4 || x>Math.max(a,u)+4 || y<Math.min(b,v)-3 || y>Math.max(b,v)+3) continue;
    const dx=u-a,dy=v-b;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
    if(((x-a-t*dx)/4)**2+((y-b-t*dy)/3)**2<=1) return true;
  }
  const side=Math.abs(x-libraryAxis);
  const section=libraryStairSections.find(stair=>y>=stair.top && y<=stair.bottom);
  const half=section ? stairHalfWidthAt(section,y) : 0;
  if(section && side>=half && side<half+libraryStairCheek) return true;
  const footprint=libraryHallFootprintAt(x);
  return Boolean(footprint && y>=footprint.back && y<footprint.front && !(section && side<half));
}

// Trấn Uyên. Both causeways meet the northern flight. The gate faces south.
export const sealPlaza={
  x:2845,y:1375, rx:215, ry:135, chamfer:92,
  terrace:{x:2700,y:1500,w:290,face:1643,bottom:1666},
  north:{x:2800,w:90}, south:{x:2805,w:80,depth:34},
  pedestal:{rx:45,ry:23,cut:10},
  braziers:[[2688,1292],[3002,1292],[2688,1458],[3002,1458]]
};
export const sealStairBraziers=[
  {type:'stair-brazier',x:2770,y:sealPlaza.terrace.face-6,phase:0},
  {type:'stair-brazier',x:2920,y:sealPlaza.terrace.face-6,phase:19}
];
export const sealStairBrazierBase={rx:18,ry:5};
export const sealGate={type:'seal',x:sealPlaza.x,y:1616,width:268,name:'Trấn Uyên'};
export const sealContact={id:'seal',x:sealGate.x,y:sealGate.y-20,label:'Chạm phong ấn'};
export const sealGateFootprint={offset:62,halfWidth:21,back:-29,front:0};
export const sealTerraceStair={x:sealPlaza.x,top:sealPlaza.terrace.face-1,bottom:1691,width:88,run:7,painted:true};
const sealNorthEdge=sealPlaza.y-sealPlaza.ry;
export const sealNorthStair={x:sealPlaza.x,top:sealNorthEdge-38,bottom:sealNorthEdge+4,
  width:sealPlaza.north.w,run:7,reverse:true,painted:true};

export function sealPlazaEdge(x,y) {
  const {x:cx,y:cy,rx,ry,chamfer}=sealPlaza, a=rx-Math.abs(x-cx), b=ry-Math.abs(y-cy);
  return Math.min(a,b,(a+b-chamfer)/Math.SQRT2);
}
export function sealSolidAt(x,y,hasAltar=true) {
  const {x:cx,y:cy,terrace,north,pedestal,braziers}=sealPlaza;
  const e=sealPlazaEdge(x,y);
  // Leave both stair mouths open but keep their side walls solid.
  if(e>-4 && e<4 && Math.abs(x-cx)>=north.w/2) return true;
  if(y>=sealNorthStair.top && y<=sealNorthStair.bottom && Math.abs(Math.abs(x-cx)-north.w/2-3)<5) return true;
  const dx=Math.abs(x-cx),dy=Math.abs(y-cy);
  if(hasAltar && dx<=pedestal.rx && dy<=pedestal.ry && dx+dy<=pedestal.rx+pedestal.ry-pedestal.cut) return true;
  if(braziers.some(([bx,by])=>((x-bx)/15)**2+((y-by)/8)**2<1)) return true;
  const base=sealStairBrazierBase;
  if(sealStairBraziers.some(brazier=>((x-brazier.x)/base.rx)**2+((y-brazier.y)/base.ry)**2<=1)) return true;
  // The center stairs interrupt the retaining wall, with solid stone on either side.
  const stairSide=Math.abs(x-sealTerraceStair.x)-sealTerraceStair.width/2;
  if(y>=terrace.face && y<terrace.bottom && x>terrace.x && x<terrace.x+terrace.w && stairSide>=-2) return true;
  if(y>=terrace.bottom && y<sealTerraceStair.bottom && Math.abs(stairSide-3)<5) return true;
  if(y>terrace.y+12 && y<terrace.bottom && (Math.abs(x-terrace.x)<4 || Math.abs(x-terrace.x-terrace.w)<4)) return true;
  return false;
}

export const islandMarkers=[
  {x:372,y:1509,theme:'herb'},{x:417,y:1713,theme:'herb'},
  {x:641,y:1806,theme:'herb'},{x:751,y:1806,theme:'herb'},
  ...libraryPondLamps.map(([x,y])=>({x,y,theme:'library',h:46,w:26,scale:libraryBankScale})),
  ...[[3430,550],[3570,550],[3114,675,.82],[3389,681,.82],[3431,753],[3517,753]]
    .map(([x,y,scale=1])=>({x,y,theme:'library',h:66,w:36,scale}))
];

export const islandPoolMonuments=islandPools.filter(pool=>pool.theme!=='sword' && !pool.outline)
  .map(pool=>pool===herbPond?{...pool,...herbFountain}:pool);

const hall=(style,x,y,width,name)=>({type:'hall',compound:true,style,x,y,width,name});

export const islandCompounds={
  sword:{
    hall:{...hall('sword',785,700,432,'Vấn Kiếm Điện'),plantClearance:208},
    stair:swordStairFlights.at(-1),
    court:islandCourts.sword,
    outline:swordOutline
  },
  library:{
    hall:{...hall('library',libraryAxis,514,336,'Tàng Vân Các'),plantClearance:169},
    stair:libraryStairFlights.at(-1),
    court:islandCourts.library,
    outline:[[3022,677],[3088,671],[3121,618],[3121,574],[3094,548],[3094,492],[3112,474],
      [3242,474],[3264,491],[3330,491],[3366,462],[3630,462],[3670,486],[3688,506],
      [3688,690],[3678,714],[3618,743],[3541,743],[3510,755],[3509,779],[3439,779],
      [3438,755],[3407,743],[3107,743],[3022,727]]
  }
};
const academyCourts=Object.values(islandCompounds);
// Wild plant placement consumes one seeded stream across the whole map.
// Preserve its exclusion area so an altered landing cannot move scenery
// on later islands. Actual navigation and artwork use the new outline.
const plantingReserve=[[3007,684],[3087,675],[3123,618],[3132,580],[3106,550],[3098,526],
      [3111,485],[3146,474],[3241,474],[3262,492],[3300,485],[3386,497],[3420,476],
      [3648,477],[3682,501],[3683,662],[3671,708],[3615,738],[3545,735],[3505,765],
      [3502,806],[3447,806],[3445,773],[3411,737],[3293,743],[3217,730],[3106,737],[3010,723]];

const arcade=(id,x,y,w,h,depth,columns)=>({
  type:'island-structure',kind:'arcade',id,x,y,w,h,depth,
  posts:columns.flatMap(dx=>[{x:x+dx,y:y-depth+8},{x:x+dx,y:y-2}])
});
const annex=(id,x,y,w,h,depth)=>({
  type:'island-structure',kind:'annex',id,x,y,w,h,depth,
  wall:{x:x-w*.44,y:y-depth,w:w*.88,h:depth}
});

export const islandStructures=[
  {...annex('library-west',3169,504,144,85,31),theme:'library'},
  {...annex('library-east',3640,686,96,78,28),theme:'library'}
];

const inRect=(x,y,{x:left,y:top,w,h})=>x>=left && x<=left+w && y>=top && y<=top+h;

export function pointInOutline(x,y,points,padding=0) {
  let inside=false;
  for(let i=0;i<points.length;i++){
    const [ax,ay]=points[i], [bx,by]=points[(i+1)%points.length],dx=bx-ax,dy=by-ay;
    if((ay>y)!==(by>y) && x<ax+(y-ay)*dx/dy) inside=!inside;
    if(padding>0){
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
      if((x-ax-t*dx)**2+(y-ay-t*dy)**2<=padding*padding) return true;
    }
  }
  return inside;
}

export function islandCompoundSolidAt(x,y) {
  if(sealSolidAt(x,y)) return true;
  if(swordPlazaSolidAt(x,y)) return true;
  if(libraryHallSolidAt(x,y)) return true;
  return islandStructures.some(item=>{
    if(Math.abs(x-item.x)>item.w*.58 || y<item.y-item.depth-12 || y>item.y+8) return false;
    if(item.wall) return inRect(x,y,item.wall);
    return item.posts.some(post=>((x-post.x)/5)**2+((y-post.y)/4)**2<1);
  });
}

export function islandWaterAt(x,y,padding=0) {
  if(swordMoatAt(x,y,padding)) return true;
  return islandPools.some(pool=>{
    if(Math.abs(x-pool.x)>pool.rx+padding || Math.abs(y-pool.y)>pool.ry+padding) return false;
    return pool.outline?pointInOutline(x,y,pool.outline,padding):((x-pool.x)/(pool.rx+padding))**2+
      ((y-pool.y)/(pool.ry+padding))**2<1;
  });
}

export function onIslandCourt(x,y,padding=0,planting=false) {
  if(academyCourts.some(({outline,court})=>Math.abs(x-court.x)<court.rx+padding+55 &&
      Math.abs(y-court.y)<court.ry+padding+30 &&
      pointInOutline(x,y,planting && court===islandCourts.library?plantingReserve:outline,padding))) return true;
  return [islandCourts.herb,islandCourts.seal].some(court=>((x-court.x)/(court.rx+padding))**2+
    ((y-court.y)/(court.ry+padding))**2<1);
}

export function behindIslandHall(x,y) {
  return academyCourts.some(({hall})=>Math.abs(x-hall.x)<(hall.plantClearance ?? hall.width/2+8) &&
    y>=hall.y-155 && y<=hall.y+15) || islandStructures.some(item=>
    Math.abs(x-item.x)<item.w/2+9 && y>=item.y-item.h && y<=item.y+12);
}

export function nearIslandWalk(x,y) {
  return academyCourts.some(({stair})=>Math.abs(x-stair.x)<stair.width/2+20 &&
    y>=stair.top-10 && y<=stair.bottom+38);
}
