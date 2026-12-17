import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {drawAstrolabeInlay} from './moon-dial.js';
import {drawMoonLanternGroundLight} from './moon-lantern-art.js';
import {arc,diamond,outline,path,TAU,wash} from './inlay-art.js';
import {moonBank,moonBasinFoot,moonBridgeLanding,moonForecourt,moonLake,moonLights,moonObservatory,
  moonPavilion,moonWestLanding,moonWillow} from './moon-layout.js';
import {drawMoonCliff} from './moon-cliff.js';
import {dressMoonTurf} from './moon-turf.js';
import {drawMoonLake} from './moon-lake.js';
import {drawStoneChip} from './rock-art.js';
import {sealPathRows} from './tran-uyen-ground.js';

export const moonArtBounds={x:2205,y:427,w:740,h:625};

const blueStone=['#6d8299','#8394a9','#738598','#819aaaa','#7e90a4','#8598a8'];
const rim='#30465f',gilt='#dfbf87',silver='#c8dde0';
const lanes=[
  [[2360,600,23],[2382,576,21],[2429,551,20],[2467,541,21]],
  [[2360,600,24],[2354,657,22],[2372,712,21],[2417,764,22],[2442,792,25]],
  [[2782,551,24],[2760,600,21],[2758,656,21],[2741,721,21],[2686,760,22],
    [2620,785,22],[2552,778,21],[2501,778,23]],
  [[2810,622,31],[2754,625,27]],
  [[2416,821,30],[2441,795,28],[2457,781,27]],
  [[2298,594,34],[2360,600,30]]
];

// The cap joins the three abutments under the actual bridge deck. All
// clipped ground work is stamped once into the streamed terrain atlas.
export function drawMoonOverview(g,crossings) {
  polygon(g,'#405e69',moonBank);
  polygon(g,'#8394a9',moonWestLanding);
  for(const bridge of crossings) if(bridge.moonBank) polygon(g,'#8394a9',moonBridgeLanding(bridge));
  polygon(g,'#244873',moonLake);
  ellipse(g,gilt,moonObservatory.x,moonObservatory.y,moonObservatory.rx,moonObservatory.ry);
}

// Select the lit edge in screen space, even where the path turns back
// around the lake. The side facing the viewer sits above its turf shadow.
function pave(g,points,rand) {
  const rows=sealPathRows(points,14);
  const run=span=>[...rows.map(at=>at(-span)),...rows.map(at=>at(span)).reverse()];
  const edge=run(1);
  polygon(g,'#0a1e365c',run(1.12).map(([x,y])=>[x+1,y+2.3]));
  polygon(g,'#243550',edge.map(([x,y])=>[x,y+2]));
  polygon(g,'#40546f',edge);
  for(let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i],joint=(i%2?.18:-.18)+rand()*.14;
    for(const [l,r] of [[-1,-.81],[-.81,joint],[joint,.81],[.81,1]]) {
      const side=l===-1||r===1;
      const slab=[a(l+.014,1.4),a(l+.053,.46),a(r-.014,.46),
        b(r-.014,-1.13),b(r-.054,-.26),b(l+.014,-.26)];
      const color=side?(i%3?'#637d98':'#7490a8'):blueStone[Math.floor(rand()*blueStone.length)];
      polygon(g,color,slab);
      for(let j=0;j<slab.length;j++) {
        const p=slab[j],q=slab[(j+1)%slab.length];
        const bright=q[0]-p[0]>(q[1]-p[1])*.45;
        outline(g,[p,q],bright?'#d0ebf485':'#24395896',bright?.84:1.05,false);
      }
      if(side && i%5===2) {
        const d=(l+r)/2;
        for(const [w,h,c] of [[.116,4.8,rim],[.076,3.4,gilt],[.041,2,'#beefff']]) {
          polygon(g,c,[a(d-w,7),a(d,7-h),a(d+w,7),a(d,7+h)]);
        }
        continue;
      }
      const [px,py]=a((l+r)*.5,4+rand()*6);
      const w=side?1:2+rand()*2;
      pixel(g,px-1,py,w,1,'#29364e4f');
      pixel(g,px,py+1,w*.73,1,'#d6e1ed59');
    }
  }
  for(const s of [-1,1]) {
    outline(g,rows.map(at=>at(s*.81)),'#284162',2,false);
    outline(g,rows.map(at=>at(s*.81)),gilt+'cd',.95,false);
    outline(g,rows.map(at=>at(s*.986)),silver+'b0',.85,false);
  }
}

export function drawMoonGround(g,crossings,marginAt) {
  drawMoonCliff(g,crossings,marginAt);
  dressMoonTurf(g,marginAt);
  const rand=randomFrom(7481);
  const landings=[moonWestLanding,...crossings.filter(b=>b.moonBank).map(moonBridgeLanding)];
  for(const shape of landings) {
    g.save();
    polygon(g,rim,shape);
    path(g,shape);
    g.clip();
    const xs=shape.map(p=>p[0]),ys=shape.map(p=>p[1]);
    const left=Math.min(...xs),right=Math.max(...xs),bottom=Math.max(...ys);
    for(let y=Math.min(...ys),j=0;y<bottom;y+=12,j++) {
      for(let x=left-11*(j%2);x<right;x+=23) {
        pixel(g,x,y,22,11,blueStone[Math.floor(rand()*blueStone.length)]);
        pixel(g,x,y,21,1,'#dbf7f87f');
        pixel(g,x+1,y+10,21,1,'#31486577');
        pixel(g,x+3+rand()*10,y+4+rand()*3,2+rand()*4,1,'#344d6a52');
      }
    }
    outline(g,shape,rim,5);
    outline(g,shape,'#acc2cd',2);
    g.restore();
  }
  for(const lane of lanes) pave(g,lane,rand);
}

function moonSeal(g,x,y,r,side) {
  g.save();
  g.translate(x,y);g.scale(side,.61);
  for(const [d,tone] of [[0,'#1c304c'],[1,silver],[2,'#405876'],[5,gilt],[6,'#283f60']]) {
    ellipse(g,tone,0,0,r-d,r-d);
  }
  for(let i=0;i<16;i++) {
    const a=i*TAU/16,u=(r-3)*Math.cos(a),v=(r-3)*Math.sin(a);
    diamond(g,u,v,1.55,2.1,i%4?silver:gilt);
  }
  g.beginPath();
  g.moveTo(-3,-14);
  g.bezierCurveTo(-24,-8,-12,24,10,10);
  g.bezierCurveTo(-1,12,-10,-3,-3,-14);
  g.fillStyle='#9dbad2';g.fill();
  g.lineWidth=1;g.strokeStyle=gilt;g.stroke();
  diamond(g,5,-3,2.5,7,'#d5ebfa');
  diamond(g,5,-3,6,1.6,'#ffda88');
  g.restore();
}

function apron(g) {
  const {x,y}=moonPavilion;
  const rand=randomFrom(80821);
  g.save();
  polygon(g,rim,moonForecourt);
  path(g,moonForecourt);
  g.clip();
  for(let j=0;j<10;j++) {
    const py=y-73+j*13;
    for(let px=2400+j%2*14;px<2825;px+=31) {
      g.fillStyle=blueStone[Math.floor(rand()*blueStone.length)];
      g.fillRect(px,py,30.3,12.4);
      g.fillStyle='#ccdee19e';g.fillRect(px+1,py,29,.75);
      g.fillStyle='#44537473';g.fillRect(px,py+11,30.3,1.3);
      pixel(g,px+4+rand()*13,py+5,3+rand()*3,1,'#41557741');
    }
  }
  const light=g.createLinearGradient(0,y-13,0,y+16);
  light.addColorStop(0,'#101631bb');
  light.addColorStop(1,'#16254600');
  g.fillStyle=light;g.fillRect(x-190,y-23,385,40);
  // A continuation of the stair carpet laid flush with the stone.
  for(const [r,c] of [[20,rim],[18,gilt],[17,'#2c4b6f'],[14,'#7c9dab'],[13,'#365c7d']]) {
    g.fillStyle=c;g.fillRect(x-r,y-2,r*2,39);
  }
  for(const [r,c] of [[11,gilt],[9,'#253859'],[6,silver],[4,'#7fc8df']]) diamond(g,x,y+15,r,r*.61,c);
  for(const [w,c] of [[9,'#304560'],[7,'#92a9b9'],[4,'#51627a'],[1.8,gilt]]) outline(g,moonForecourt,c,w);
  g.restore();
}

// The roots dip into the same ellipse targeted by the willow dew. Only
// the near face is extruded, so the rim sits on the bank below the roots.
function silverBasin(g,{x,y,planter:{rx,ry,dy}}) {
  const cy=y+dy;
  wash(g,x,cy+6,rx+28,ry+17,'#051126e8');
  ellipse(g,'#101d36',x,moonBasinFoot.y,moonBasinFoot.rx,moonBasinFoot.ry);
  for(const [r,h,tone] of [[2,4,'#7081a4'],[2,3,'#30486c'],
    [0,2,gilt],[1,0,rim],[0,-1,silver],[-2,-1,'#546d88'],[-4,-1,gilt],
    [-5,-1,'#152745'],[-7,1,'#295378']]) ellipse(g,tone,x,cy+h,rx+r,ry+r*.62);
  for(let i=0;i<32;i++) {
    const a=i*TAU/32,c=Math.cos(a),s=Math.sin(a);
    const point=r=>[x+(rx-r)*c,cy-1+(ry-r*.62)*s];
    outline(g,[point(0),point(5)],rim,.8,false);
    if(!(i%4)) {
      const [px,py]=point(2);
      diamond(g,px,py,4.5,2.7,rim);
      diamond(g,px,py,3,1.9,'#9deaf2');
    }
    arc(g,x,cy+1,rx-8-i%5,ry-4-i%6,a,a+.09,i%3?'#7dcfe189':'#bddde7',.8);
  }
  ellipse(g,'#132438',x,cy-1,rx*.58,ry*.51);
  wash(g,x,cy+8,rx,ry,'#73efff55');
  for(const s of [-1,1]) {
    wash(g,x+s*39,cy+12,21,8,'#9befff83');
    diamond(g,x+s*43,cy+12,2.6,1.2,'#bde6ff');
  }
}

const gardens=[
  [2294,538,20,12],[2427,488,18,13],[2301,670,21,27],[2370,692,10,7],
  [2397,602,10,9],[2387,709,9,8],[2440,729,13,5],
  [2343,786,14,7],[2482,830,19,9],[2530,820,16,9],
  [2587,832,20,8],[2619,817,29,10],[2692,788,16,8],[2766,753,18,8],
  [2811,683,16,12],[2811,567,10,9],[2729,619,10,10],[2712,594,20,11],
  [2679,744,12,6],[2621,757,18,6],[2541,747,18,9],[2493,563,13,4]
];
const chips=['#293752','#455575','#63869e','#849eb0','#b8d7d0'];

// Moonwort growing in clumps along the stone rather than a continuous trim.
function moonwort(g,x,y,s,rand,bloom) {
  ellipse(g,'#14243c82',x+1,y+1,7*s,2.85*s);
  for(let i=-3;i<=3;i++) {
    const dx=(i+rand()-.5)*2*s,dy=(rand()*4+6-Math.abs(i))*s;
    polygon(g,i%2?'#286767':'#438984',[[x-1.6*s,y],[x+dx*.5-1.4*s,y-dy*.7],
      [x+dx,y-dy],[x+dx*.66+1*s,y-dy*.35],[x+1*s,y]]);
    outline(g,[[x,y-1],[x+dx,y-dy]],i%2?'#82b4ae':'#c3d7b2',.55,false);
  }
  if(!bloom) return;
  const h=(9+rand()*5)*s;
  outline(g,[[x,y],[x-1,y-h*.6],[x+1,y-h]],'#9ccba1',.8,false);
  for(let i=0;i<5;i++) {
    const a=TAU*i/5;
    ellipse(g,i<2?'#a69ad9':bloom===1?'#d3f1ff':'#f1d9f9',
      x+1+Math.cos(a)*2*s,y-h+Math.sin(a)*1.6*s,1.5*s,1.6*s);
  }
  ellipse(g,'#ffdd93',x+1,y-h,1.1*s,s);
}

function gardenBorders(g) {
  const rand=randomFrom(2555682);
  for(const [x,y,w,h] of gardens) {
    wash(g,x,y,w+8,h+6,'#1d3f4ede');
    for(let i=0;i<w*.35;i++) {
      const px=x+(rand()-.5)*w*1.6,py=y+(rand()-.5)*h;
      drawStoneChip(g,px,py,i?1+rand()*3:Math.min(11,w*.6),rand()-.5,chips);
    }
    for(let i=0;i<w*.8;i++) {
      const a=rand()*TAU,r=Math.sqrt(rand());
      moonwort(g,x+w*r*Math.cos(a),y+h*r*Math.sin(a),.38+rand()*.65,rand,i%3===0?1+i%2:0);
    }
  }
}

export function drawMoonDetails(g,pavilion) {
  gardenBorders(g);
  moonSeal(g,2358,599,28,1);
  moonSeal(g,2759,624,25,-1);
  silverBasin(g,moonWillow);
  apron(g);
  drawMoonLake(g,pavilion);
  drawAstrolabeInlay(g,moonObservatory);
  for(const [x,y] of moonLights) drawMoonLanternGroundLight(g,{x,y});
}
