import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {outline} from '../maps/tong-mon/inlay-art.js';
import {valleyRockSprite} from '../maps/tong-mon/rock-art.js';
import {towerOffset} from './site.js';

// Use the planting plan for the seed so relocating the island keeps each crown.
const planting=(x,y)=>({x:x+towerOffset.x,y:y+towerOffset.y,seed:x*397+y});

// The large crowns reach out over the cliff. Their much smaller bases are the
// same on the server and client, independent of any local canvas or sprite.
const trees=[
  [1997,1674,'pine',1.08,-1],[1986,1753,'gold',.54,-1],
  [2372,1640,'gold',.86,1],[2395,1732,'pine',.83,1],
  [2032,1795,'pine',.37,-1],[2390,1769,'gold',.32,1]
].map(([x,y,kind,size,lean])=>({type:'tree',kind,...planting(x,y),size,lean,
  // Both crowns lean out over the cliff, away from the path.
  coverOffset:(kind==='pine'?46:15)*size*lean,
  age:size>.8?'ancient':'mature',footprint:{rx:10*size,ry:6*size}}));

const crags=[
  [2008,1640,14,6,29],[2013,1686,12,6,13],[1987,1703,16,7,22],
  [1997,1732,10,5,11],[2028,1772,14,6,19],[2055,1805,9,5,10],
  [2350,1617,14,7,26],[2375,1657,11,5,12],[2394,1684,15,8,24],
  [2377,1702,10,6,12],[2390,1743,13,5,13],[2364,1784,12,6,18]
].map(([x,y,rx,ry,height])=>({type:'rock',x:x+towerOffset.x,y:y+towerOffset.y,rx,ry,height,seed:x*43+y,
  footprint:{rx:rx*.83,ry:ry*.83}}));
export const towerGroveObstacles=[...trees,...crags];

const shrubs=[
  [2011,1619,.84,-1],[2011,1664,.58,-1],[1985,1721,.66,-1],
  [2371,1627,.63,1],[2380,1674,.98,1],[2385,1750,.61,1]
];
const orchids=[
  [2016,1650],[1981,1683],[2020,1706],[1998,1744],[2037,1780],[2071,1814],
  [2351,1625],[2383,1663],[2393,1714],[2373,1748],[2356,1796],[2335,1817]
];
const models=new Map();
function sprite(site,w,h,anchor,paint) {
  if(!models.has(site)) {
    const image=canvas(2*w,2*h),g=image.getContext('2d');
    g.setTransform(2*site.lean,0,0,2,w,2*(h-anchor));
    paint(g,randomFrom(site.seed));
    models.set(site,image);
  }
  return {...site,image:models.get(site),w:w*site.size,h:h*site.size,anchor:anchor*site.size};
}

// Staggered sprays of amber leaves with cool shadows under the outer lip.
const amber=['#3e3032','#673b29','#975024','#c37929','#eca638','#ffd66a','#fff0ab'];
function goldSpray(g,random,x,y,r) {
  const clusters=[];
  for(let i=-2;i<=2;i++) {
    const w=r*(.34+.19*random()),h=w*(.66+.36*random());
    const cx=x+i*r*.37,cy=y+Math.abs(i)*r*.09+random()*4;
    clusters.push({cx,cy,w,h});
    const edge=Array.from({length:22},(_,j)=>{
      const a=j*Math.PI/11,k=.82+.33*random();
      return [cx+w*Math.cos(a)*k,cy+h*Math.sin(a)*k];
    });
    polygon(g,amber[0],edge);
    polygon(g,amber[1],edge.map(([u,v])=>[u,cy+(v-cy)*.88-1]));
  }
  for(const {cx,cy,w,h} of clusters) {
    for(let row=4;row>=0;row--) {
      const v=row*.39-.88;
      const span=w*Math.sqrt(1-v*v);
      for(let u=-span;u<=span;u+=1.5+random()*2) {
        const px=cx+u,py=cy+v*h+random()*3-2;
        const shade=Math.max(1,Math.min(5,Math.floor(4-row*.65-u/w*.55+random()*1.6)));
        const len=2+random()*3;
        polygon(g,amber[shade],[[px-3,py],[px-1,py-2],[px+3,py],[px+1,py+len],[px-1,py+2]]);
        pixel(g,px-2,py-1,3,1,amber[shade+1]);
        if(random()<.26) pixel(g,px+2,py+len,2,2,amber[shade]);
      }
    }
  }
}

function maple(g,random) {
  const trunk=[[0,1,12],[-4,-11,10],[-3,-26,8],[9,-44,7],[12,-58,6],
    [5,-73,5],[9,-86,4],[23,-99,3],[28,-116,2],[24,-131,.6]];
  const tiers=[[4,-31,-89,22],[6,47,-102,22],[7,0,-119,22],[3,56,-64,21],
    [4,36,-80,18],[5,-21,-72,19],[8,49,-121,18],[6,14,-100,21],[9,22,-137,25]];
  ellipse(g,'#17232b80',0,1,25,6);
  for(const side of [-1,1]) for(const d of [12,25]) {
    bough(g,[[-3,-18,5],[side*6,-6,4],[side*d*.66,0,2.6],[d*side,d===12?8:3,.35]]);
  }
  bough(g,trunk);
  for(const [joint,tx,ty,r] of tiers) {
    const [x,y,s]=trunk[joint],dx=tx-x;
    const tip=ty+random()*8-4;
    const fork=[x+dx*.58,y+(tip-y)*.33,s*.56];
    bough(g,[[x,y,s*.77],[x+dx*.28,y-2,s*.68],fork,[tx,tip+8,1.5],[tx,tip,.4]]);
    for(const side of [-1,1]) {
      bough(g,[fork,[tx+side*r*.34,tip+9,1.35],[tx+side*r*.75,tip+1,.4]]);
    }
    goldSpray(g,random,tx,tip,r);
  }
}

function bough(g,points) {
  const rim=amount=>points.map(([x,y,r],i)=>{
    const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],k=r*amount/(Math.hypot(dx,dy)||1);
    return [x+dy*k,y-dx*k];
  });
  for(const [a,b,tone] of [[1,-1,'#172831'],[.77,-.66,'#564134'],[.45,-.22,'#826047']]) {
    polygon(g,tone,[...rim(a),...rim(b).reverse()]);
  }
  if(points[0][2]>=3) {
    outline(g,rim(.54).slice(0,3),'#b98a56',1,false);
    outline(g,rim(-.27).slice(1,4),'#362c29',1,false);
  }
}

const needles=['#122b32','#19413e','#1e5c54','#33816b','#5d9e73','#a0c78a','#e7db90'];
function pinePad(g,random,x,y,r) {
  const tufts=[];
  for(let i=-3;i<=3;i++) {
    const u=i/3,px=x+u*r*.78,py=y+Math.abs(u)*r*.14+random()*3;
    const w=r*(.24+random()*.18),h=w*(.46+random()*.42);
    tufts.push({px,py,w,h});
    polygon(g,needles[0],[[px-w,py],[px-w*.45,py-h],[px+w*.3,py-h],
      [px+w,py],[px+w*.41,py+h*.55],[px-w*.74,py+h*.4]]);
  }
  for(const {px,py,w,h} of tufts) {
    const edge=Array.from({length:9},(_,i)=>{
      const u=i/4-1;
      return [px+w*u,py-h*(.3+.73*(1-u*u)+random()*.4)];
    });
    polygon(g,needles[1],[...edge,[px+w*.67,py],[px-w*.63,py+h*.24]]);
    polygon(g,needles[2],[...edge,[px-w*.49,py-h*.22]]);
    for(const [tx,ty] of edge) {
      const n=random();
      pixel(g,tx-1,ty+1,4,1,needles[n<.55?3:2]);
      pixel(g,tx,ty-1,2,2,needles[n<.22?5:4]);
      if(n<.16) pixel(g,tx,ty-2,1,1,needles[6]);
      pixel(g,tx,py+random()*3,3,1,needles[n<.3?2:0]);
    }
  }
}

export function pine(g,random) {
  const trunk=[[0,0,10],[-4,-10,8],[1,-25,6],[14,-35,5],[15,-46,4.6],[9,-58,4.1],
    [15,-68,3.8],[33,-77,3.1],[39,-90,2.5],[36,-104,2],[49,-114,.6]]
    .map(([x,y,r],i)=>[i?x+random()*7-4:x,y,r]);
  const limbs=[[3,49,-39,23],[4,-16,-60,22],[5,37,-61,20],[6,-8,-79,16],
    [7,69,-78,22],[8,55,-93,17],[9,18,-102,19],[10,45,-115,22]];
  ellipse(g,'#172e3266',-1,1,21,5);
  for(const x of [-19,-10,12,20]) bough(g,[[0,-11,3],[x*.4,-4,2.7],[x*.8,1,1.4],[x,4,.3]]);
  bough(g,trunk);
  // Short broken grooves follow the bend of each section of the bark.
  for(let i=1;i<trunk.length-1;i++) {
    const [x,y,r]=trunk[i-1],[u,v]=trunk[i];
    for(let j=0;j<r+2;j++) {
      const t=random()*.76,dx=u-x,dy=v-y;
      const px=x+dx*t+r*(random()-.5),py=y+dy*t;
      detailLine(g,px,py,px+dx*.18,py+dy*.18,j%3?'#30262294':'#e6b36896');
    }
  }
  for(const [fork,tx,ty,r] of limbs) {
    const [x,y,s]=trunk[fork],dx=tx-x,dy=ty-y,joint=[x+dx*.58,y+dy*.4+random()*5,s*.5];
    bough(g,[[x,y,s*.71],[x+dx*.3,y+random()*7,s*.62],joint,[tx,ty+6,1],[tx,ty,.3]]);
    bough(g,[joint,[tx-dx*.18,ty,1],[tx-dx*.37,ty-4,.3]]);
    bough(g,[[tx,ty+5,1.3],[tx+dx*.24,ty+4,1],[tx+dx*.37,ty,.2]]);
    pinePad(g,random,tx,ty,r);
  }
}

function bamboo(g,rng) {
  ellipse(g,'#13272666',0,0,13,4);
  for(let i=-2;i<=2;i++) {
    const h=44+rng()*40,spread=i*6+rng()*8;
    const at=t=>[i*3+spread*t*t,-h*t];
    const length=5+Math.round(h/35);
    for(let j=0;j<length;j++){
      const [x,y]=at(j/length),end=at((j+1)/length);
      detailLine(g,x,y,...end,'#183d39',3);
      detailLine(g,x+1,y,end[0]+1,end[1],i%2?'#407059':'#6b9359');
      pixel(g,x,y,4,1,'#a8b573');
      if(j<3 || rng()<.26) continue;
      const dx=(rng()-.46)*33,dy=-rng()*9-2;
      detailLine(g,x,y,x+dx,y+dy,'#325b48');
      for(let k=0;k<6;k++) {
        const px=x+dx*(k+1)/6,py=y+dy*(k+1)/6;
        const ex=px+Math.sign(dx)*(5+rng()*7),ey=py+(k%2===0?-4:7)*rng();
        polygon(g,needles[1+Math.floor(rng()*4)],[[px,py],[px*.55+ex*.45,py-2],[ex,ey],[px*.55+ex*.45,py+1]]);
      }
    }
  }
  for(let i=0;i<18;i++){
    const x=rng()*18-9;
    polygon(g,needles[1+i%4],[[x,1],[x+rng()*19-9,-4-rng()*8],[x+3,1]]);
  }
}

function orchid(g,rng) {
  ellipse(g,'#18312e78',0,0,14,4);
  for(let i=0;i<13;i++) {
    const x=(rng()-.5)*27,y=-4-rng()*10;
    polygon(g,needles[1+i%4],[[0,1],[x*.55-2,y],[x,y+3],[x*.63,y+2]]);
    if(i%3) continue;
    detailLine(g,0,1,x,y-2,'#638459');
    pixel(g,x-2,y-3,5,2,i%2?'#ef975b':'#b6ddd9');
    pixel(g,x-1,y-4,2,4,i%2?'#fed581':'#fff1b6');
    pixel(g,x,y-3,1,1,'#fff6d6');
  }
}

const beds=[...shrubs.map(([x,y,size,lean])=>({...planting(x,y),type:'shrub',size,lean,kind:'bamboo'})),
  ...orchids.map(([x,y])=>({...planting(x,y),type:'shrub',size:.77,lean:x%2?1:-1,kind:'orchid'}))];
export function towerGroves(land) {
  return [
    ...trees.map(tree=>tree.kind==='gold'?sprite(tree,188,186,12,maple):sprite(tree,196,149,10,pine)),
    ...crags.map(rock=>({...valleyRockSprite(rock,false),...rock})),
    ...beds.filter(s=>land.marginAt(s.x,s.y)>8 && !land.nearBridge(s.x,s.y)).map(site=>
      site.kind==='bamboo'?sprite(site,116,110,6,bamboo):sprite(site,35,24,6,orchid))
  ];
}
