import {fileURLToPath} from 'node:url';
import {conPairIds} from '../src/characters/con-pair-art.js';
import {conHoverFrames, conPairFrames, conSwimFrames} from '../src/characters/con-pair-motion.js';
import {conPairAtlasOrigin, conPairAtlasSize, conPairBounds,
  conPairDensity as density} from '../src/characters/con-pair-frames.js';
import {cleanAlpha, imageMagick, packWebp, restoreDetail, smoothEdge, writeSample} from './sprite-pixels.mjs';

// Source landmarks are marked on the whole mounted poses. The flexible
// zones lead from the body toward the tips. Each has its own late follow-through.
const diagonalWaves = ['body','tail','tail','tail','head','whisker','whisker','farFin','farFin','nearFin','nearFin'];
const frontWaves = ['body','tail','tail','head','farFin','farFin','nearFin','nearFin','whisker','whisker','whisker','whisker'];
const backWaves = ['body','tail','tail','tail','farFin','farFin','nearFin','nearFin'];
const strokeByPart = {
  body: {swim:.63, hover:.21, delay:0},
  tail: {swim:1.65, hover:.26, delay:0},
  head: {swim:.35, hover:.12, delay:0},
  nearFin: {swim:1.33, hover:.24, delay:.25},
  farFin: {swim:1.13, hover:.19, delay:.63},
  whisker: {swim:1.16, hover:.37, delay:.78}
};

const views = [
  {sheet:1, pose:0, ref:[93,71,1197,686], parts:diagonalWaves, seat:[800,308], scale:.176, rider:[697,61,922,373], waves:[
    [541,347,267,165,1.6,3,.7], [399,348,194,138,2.8,5,1.54],
    [256,395,157,100,4.3,6.4,2.36], [113,370,108,76,4.6,7,3.19],
    [1086,359,152,106,1.1,2.25,-.5], [1154,465,134,130,3.55,2.8,.98],
    [1053,550,134,109,4.2,3.2,2.08], [579,511,236,115,3.2,4.8,1.6],
    [337,572,134,93,4.6,6,2.52], [708,620,218,121,3.5,4.9,2.58],
    [438,672,146,91,4.3,5.6,3.45]
  ]},
  {sheet:0, pose:1, ref:[688,26,1363,636], parts:diagonalWaves, seat:[1095,320], scale:.195, rider:[967,112,1182,411], waves:[
    [945,254,173,113,2.1,3.3,.79], [880,157,129,118,3.2,5.3,1.73],
    [764,119,142,95,4.7,7,2.75], [699,55,73,78,3.8,6.2,3.18],
    [1249,412,132,135,1.1,2.55,-.43], [1330,495,84,101,3.5,3.2,1],
    [1259,588,91,77,4.2,3.5,2.1], [949,436,201,114,3.2,5.6,1.82],
    [736,455,107,87,4.5,6.3,2.68], [1012,575,214,111,4.1,5.6,2.65],
    [771,588,146,84,3.95,6.7,3.51]
  ]},
  {sheet:0, pose:2, ref:[1346,60,2112,700], parts:diagonalWaves, seat:[1820,273], scale:.184, rider:[1695,62,1916,350], waves:[
    [1691,400,216,121,2,3.1,.8], [1567,476,135,138,3.5,5.1,1.67],
    [1450,560,116,126,4.3,6.7,2.51], [1370,647,88,84,5,7,3.4],
    [1990,191,136,123,1.25,2.3,-.4], [2080,260,88,111,3.2,2.8,.95],
    [2042,372,86,86,4,3.2,2.1], [1800,455,123,151,4,4.1,1.51],
    [1600,595,114,111,4.6,5.4,2.42], [1945,496,103,141,4.5,4.4,2.4],
    [1797,671,151,91,5,5.4,3.7]
  ]},
  {sheet:0, pose:0, ref:[16,27,677,702], parts:frontWaves, seat:[354,325], scale:.204, rider:[241,112,461,410], waves:[
    [354,217,161,133,2.35,3.1,.83], [161,112,140,108,-3.5,6.6,2.36],
    [523,115,146,108,3.65,6.4,2.36], [350,469,174,138,1.5,2.4,-.42],
    [129,551,160,99,-4,4.3,1.65], [40,600,87,91,-4.9,6,2.63],
    [542,539,148,108,4,4.7,1.49], [634,608,85,86,5.1,6,2.38],
    [272,584,98,101,-3.05,2.7,1], [426,599,98,110,3.1,2.7,1.46],
    [221,677,83,67,-4.1,3.76,2.14], [446,682,71,56,4.23,3.35,2.56]
  ]},
  {sheet:1, pose:1, ref:[1370,12,2000,709], parts:backWaves, seat:[1688,249], scale:.186, rider:[1564,10,1810,294], waves:[
    [1684,372,146,132,1.9,3.15,.81], [1688,508,166,119,3.45,4.8,1.57],
    [1546,630,127,96,4.7,6.64,2.46], [1832,629,126,97,5.2,6.75,3.16],
    [1495,467,127,134,-4.35,5.45,1.35], [1384,598,95,86,-5.3,6.1,2.28],
    [1888,461,121,131,4,4.65,1.63], [1984,599,98,79,5.25,6.25,2.65]
  ]}
];
const [skin, threeViews, sideAndRear] = process.argv.slice(2);
if (!conPairIds.includes(skin) || !threeViews || !sideAndRear) {
  throw new Error('Usage: node scripts/bake-con-pair.mjs SKIN FRONT_AND_DIAGONALS.png SIDE_AND_REAR.png');
}

function openSheet(path, count) {
  const [width,height] = imageMagick([path,'-format','%w %h','info:']).toString().split(' ').map(Number);
  const pixels = imageMagick([path,'-depth','8','rgba:-']);
  const size = width*height;
  const labels = new Int32Array(size);
  const queue = new Int32Array(size);
  const groups = [];
  const opaque = 120;

  function flood(start, label) {
    let end=1, cx=0;
    queue[0] = start;
    labels[start] = label;
    for (let head=0;head<end;head++) {
      const i = queue[head];
      cx += i%width;
      for (const n of neighbors(i,width,size)) {
        if (labels[n] || pixels[n*4+3]<opaque) continue;
        labels[n] = label;
        queue[end++] = n;
      }
    }
    return [end,cx/end];
  }

  for (let i=0;i<size;i++) {
    if (labels[i] || pixels[i*4+3]<opaque) continue;
    const label = groups.length+1;
    const [area,cx] = flood(i,label);
    groups.push({label,area,cx});
  }
  const islands = groups.sort((a,b)=>b.area-a.area).slice(0,count).sort((a,b)=>a.cx-b.cx);
  if (islands.length!==count || islands.some(({area})=>area<3000)) {
    throw new Error(`Expected ${count} separate mounted poses in ${path}`);
  }

  // Grow each opaque island into its translucent edge before cropping. This
  // keeps adjacent fins separate even when their horizontal ranges overlap.
  const selected = new Map(islands.map(({label},i)=>[label,i+1]));
  let end=0;
  for (let i=0;i<size;i++) {
    labels[i] = selected.get(labels[i]) ?? 0;
    if (labels[i]) queue[end++] = i;
  }
  for (let head=0;head<end;head++) {
    const i = queue[head];
    for (const n of neighbors(i,width,size)) {
      if (labels[n] || pixels[n*4+3]<25) continue;
      labels[n] = labels[i];
      queue[end++] = n;
    }
  }
  return {width,height,pixels,labels};
}

function neighbors(i,width,size) {
  const x = i%width;
  const points = [];
  if (x>0) points.push(i-1);
  if (x+1<width) points.push(i+1);
  if (i>=width) points.push(i-width);
  if (i+width<size) points.push(i+width);
  return points;
}

function texture(view, sheet) {
  const {width,height,pixels,labels} = sheet;
  let x0=width, y0=height, x1=0, y1=0;
  let coreLeft=width, coreTop=height, coreRight=0, coreBottom=0;
  const label = view.pose+1;
  for (let i=0;i<labels.length;i++) {
    if (labels[i]!==label) continue;
    const x = i%width, y = Math.floor(i/width);
    x0=Math.min(x0,x); x1=Math.max(x1,x);
    y0=Math.min(y0,y); y1=Math.max(y1,y);
    if (pixels[i*4+3]>=120) {
      coreLeft=Math.min(coreLeft,x); coreRight=Math.max(coreRight,x);
      coreTop=Math.min(coreTop,y); coreBottom=Math.max(coreBottom,y);
    }
  }
  const w=x1-x0+1, h=y1-y0+1;
  const source = Buffer.alloc(w*h*4);
  for (let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const i=(y0+y)*width+x0+x;
    if (labels[i]===label) pixels.copy(source,(y*w+x)*4,i*4,i*4+4);
  }
  // Register painted variants against the silhouette where the joint landmarks were marked.
  const [refLeft,refTop,refRight,refBottom] = view.ref;
  const sx=(refRight-refLeft)/(coreRight-coreLeft), sy=(refBottom-refTop)/(coreBottom-coreTop);
  const tw=Math.round(w*sx*view.scale*density), th=Math.round(h*sy*view.scale*density);
  const image = imageMagick(['-size',`${w}x${h}`,'-depth','8','rgba:-',
    '-filter','Lanczos2Sharp','-resize',`${tw}x${th}!`,'-depth','8','rgba:-'],source);
  cleanAlpha(image,24);
  return {image,tw,th,ox:(refLeft+(x0-coreLeft)*sx-view.seat[0])*view.scale,
    oy:(refTop+(y0-coreTop)*sy-view.seat[1])*view.scale};
}

function stroke(phase, lag) {
  // Both cycles share an identical neutral. Delays travel outward from each joint.
  return (Math.sin(phase-lag)-Math.sin(-lag))*.75;
}

function bakeFrame(atlas, row, view, sprite, frame) {
  const {image,tw,th,ox,oy} = sprite;
  const [seatX,seatY] = view.seat;
  const scale = view.scale;
  const hover = frame>=conSwimFrames;
  const phase = (hover ? (frame-conSwimFrames)/conHoverFrames : frame/conSwimFrames)*Math.PI*2;
  const [riderLeft,riderTop,riderRight,riderBottom] = view.rider.map((coordinate,i)=>
    (coordinate-view.seat[i%2])*scale);
  const seatDrift = stroke(phase,.14)*(hover ? .25 : 1);
  const seatXOffset = .28*seatDrift, seatYOffset = .45*seatDrift;
  const pitch = .012*seatDrift;
  const cos = Math.cos(pitch), sin = Math.sin(pitch);
  const waves = view.waves.map(([x,y,rx,ry,dx,dy,lag],i)=>{
    const part = strokeByPart[view.parts[i]];
    const gain = hover ? part.hover : part.swim;
    const at = lag+part.delay;
    return [(x-seatX)*scale,(y-seatY)*scale,1/(rx*scale),1/(ry*scale),
      stroke(phase,at-.7)*dx*gain,stroke(phase,at)*dy*gain];
  });

  function flow(x,y) {
    let dx=0, dy=0, total=0;
    for (const [cx,cy,rx,ry,tx,ty] of waves) {
      const q = ((x-cx)*rx)**2+((y-cy)*ry)**2;
      if (q>=1) continue;
      const w = (1-q)**2;
      dx+=tx*w; dy+=ty*w; total+=w;
    }
    const outsideX = Math.max(riderLeft-x,0,x-riderRight);
    const outsideY = Math.max(riderTop-y,0,y-riderBottom);
    const brace = 1-smoothEdge(Math.hypot(outsideX,outsideY)/12);
    const free = (1-brace)/Math.max(1,total);
    return [
      dx*free + brace*(seatXOffset+(cos-1)*x-sin*y),
      dy*free + brace*(seatYOffset+sin*x+(cos-1)*y)
    ];
  }

  const [left,top,width,height] = conPairBounds[row];
  const [atlasX,atlasY] = conPairAtlasOrigin(row,frame);
  const [atlasWidth] = conPairAtlasSize;
  const pixelWidth = width*density, pixelHeight = height*density;
  const mountedFrame = Buffer.alloc(pixelWidth*pixelHeight*4);
  for(let y=0;y<pixelHeight;y++) for(let x=0;x<pixelWidth;x++) {
    const u=left+x/density, v=top+y/density;
    const [dx,dy]=flow(u,v);
    const [wx,wy]=flow(u-dx,v-dy);
    writeSample(image,tw,th,(u-wx-ox)*density,(v-wy-oy)*density,mountedFrame,(y*pixelWidth+x)*4);
  }
  restoreDetail(mountedFrame,pixelWidth,pixelHeight);
  for (let y=0;y<pixelHeight;y++) {
    mountedFrame.copy(atlas,((atlasY+y)*atlasWidth+atlasX)*4,y*pixelWidth*4,(y+1)*pixelWidth*4);
  }
}

const sheets = [openSheet(threeViews,3),openSheet(sideAndRear,2)];
const [width,height] = conPairAtlasSize;
const atlas = Buffer.alloc(width*height*4);
for (const [row,view] of views.entries()) {
  const sprite = texture(view,sheets[view.sheet]);
  for(let frame=0;frame<conPairFrames;frame++) bakeFrame(atlas,row,view,sprite,frame);
}
const output = fileURLToPath(new URL(`../assets/mounts/${skin}-cuoi-con.webp`,import.meta.url));
packWebp(output,width,height,atlas);
