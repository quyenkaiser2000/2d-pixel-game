import {fileURLToPath} from 'node:url';
import {swimFrames as frames, swimSeats, swimDensity as density, swimAtlasSize, swimBounds,
  swimAtlasOrigin, crestBox, seatPose, swimAngle} from '../src/characters/con-seat-motion.js';
import {imageMagick, cleanAlpha, packWebp, restoreDetail, smoothEdge, writeSample} from './sprite-pixels.mjs';

// Pack the five hand-drawn angles into a loop of texture poses.
// Each control sets the center, radius, horizontal/vertical amplitude, and phase delay.
const east = {
  source:0, size:[1774,887], anchor:[1146,224], scale:.1075,
  bones:[
    [850,311,330,160,1.1,3.1,.8], [578,239,275,232,1.7,5.3,1.65],
    [275,315,312,180,4.1,6.6,2.5], [146,318,178,116,4.8,7.9,3.5],
    [1215,398,285,203,1.0,2.9,.4], [1590,296,192,127,1.4,1.9,-.4],
    [958,522,370,105,2.7,4.6,1.4], [650,538,255,154,4.2,5.7,2.4],
    [983,713,427,128,2.8,5.2,2.9], [566,760,266,107,4.0,5.5,3.8],
    [1631,452,165,150,4,2.6,.95], [1512,559,143,114,3.7,2.6,2]
  ]
};
const southEast = {
  source:1, size:[635,575], anchor:[382,238], scale:.287,
  bones:[
    [281,229,120,108,1.8,2.8,.85], [202,163,112,99,3.1,4.9,1.65],
    [105,127,106,80,4,6.8,2.6], [49,95,71,67,3.9,7.2,3.35],
    [474,365,151,98,1.8,2.8,.15], [546,325,90,79,1.4,2,-.4],
    [226,364,148,77,3.8,5.1,1.4], [99,373,87,63,4.1,5.8,2.6],
    [292,468,164,77,3.7,5.4,2.7], [127,465,110,71,4.9,6,3.8],
    [552,431,78,73,4,3,.95], [487,478,72,52,3.8,2.8,2]
  ]
};
const northEast = {
  source:1, size:[634,585], crop:[635,0], anchor:[395,187], scale:.267,
  bones:[
    [252,276,147,104,1.9,2.3,.85], [179,337,99,113,2.8,4.7,1.7],
    [105,402,105,122,4.1,6.1,2.65], [45,467,67,89,4.8,6.7,3.5],
    [464,215,134,108,1.5,2.5,.2], [543,134,90,75,1.3,1.9,-.55],
    [356,400,91,108,4.8,3.8,1.45], [235,492,112,84,5,4.4,2.45],
    [451,420,96,113,5,3.3,2.6], [331,507,104,68,5.5,4.1,3.6],
    [581,208,58,86,3.2,2.8,.95], [540,268,55,72,4,2.7,1.95]
  ]
};
const south = {
  source:1, size:[635,620], crop:[0,620], anchor:[320,186], scale:.257,
  bones:[
    [319,169,125,100,2,3.2,.9], [319,60,151,95,4,5.2,1.6],
    [199,91,94,83,3.6,6.9,2.6], [441,94,94,80,-3.5,6.7,2.6],
    [322,368,158,112,1.3,2.9,-.4],
    [164,384,115,90,-4,4.2,1.7], [75,423,78,72,-5,6,2.7],
    [476,376,112,103,3.6,4.4,1.35], [557,425,74,74,5,5.5,2.4],
    [270,462,63,67,-3,2.4,1], [368,463,66,70,3.1,2.7,1.6],
    [226,511,63,62,-3.7,3.8,2.1], [417,514,59,53,4,3.3,2.7]
  ]
};
const north = {
  source:1, size:[634,620], crop:[635,620], anchor:[316,144], scale:.242,
  bones:[
    [312,262,113,115,1.9,3.2,.7], [310,352,159,103,3.6,4.7,1.6],
    [244,457,111,110,4.7,6.6,2.6], [395,467,116,107,5.2,6.9,3.25],
    [310,55,147,109,1.4,2.15,-.4],
    [168,293,87,115,-4.3,4.6,1.45], [76,394,78,92,-5,5.5,2.4],
    [474,301,91,116,4.2,4.9,1.8], [555,396,73,97,5.3,5.2,2.9],
    [115,157,83,62,3,2.2,1.1], [504,159,78,61,-3,2.3,1.5]
  ]
};
const views = [east, southEast, northEast, south, north].map((view, row) => ({...view, seat:swimSeats[row]}));
const sources = process.argv.slice(2);
if (sources.length !== 2) throw new Error('Usage: node scripts/bake-con-swim.mjs SIDE.png TURNAROUND.png (requires ImageMagick)');

const asset = name => fileURLToPath(new URL(`../assets/mounts/${name}`, import.meta.url));
const [crestX, crestY, crestWidth, crestHeight] = crestBox;
const crest = Buffer.alloc(crestWidth * crestHeight * density**2 * frames * 4);
const [atlasWidth,atlasHeight] = swimAtlasSize;

function texture(view) {
  const [w, h] = view.size;
  const [x,y] = view.crop ?? [0,0];
  const tw = Math.round(w * view.scale * density), th = Math.round(h * view.scale * density);
  const data = imageMagick([sources[view.source], '-crop', `${w}x${h}+${x}+${y}`, '+repage',
    '-filter', 'Lanczos2Sharp', '-resize', `${tw}x${th}!`, '-depth', '8', 'rgba:-']);
  cleanAlpha(data,24);
  const origin = view.seat.map((v,i) => v - view.anchor[i] * view.scale);
  return {data, tw, th, origin};
}

function writeCrest(sprite, index, x, y, frame, rawX, rawY) {
  // Extract the center blue horn from its painted contour. The pale head stays behind the rider.
  const red = sprite[index], green = sprite[index+1], blue = sprite[index+2];
  const color = smoothEdge((blue-red-30)/58) * smoothEdge((blue-green-17)/28);
  const band = smoothEdge((32-Math.abs(rawX-324))/14) *
    smoothEdge((rawY-192)/18) * smoothEdge((335-rawY)/18);
  const alpha = Math.round(sprite[index+3]*color*band);
  if (alpha < 5) return;
  const dest = (y*crestWidth*frames*density + frame*crestWidth*density + x)*4;
  crest[dest] = red;
  crest[dest+1] = green;
  crest[dest+2] = blue;
  crest[dest+3] = alpha;
}

function pose(view, {data, tw, th, origin}, target, row, frame) {
  const phase = swimAngle(frame);
  const [ox,oy] = origin;
  const motion = seatPose(row, frame);
  const cos = Math.cos(motion.pitch), sin = Math.sin(motion.pitch);
  const [seatX,seatY] = view.seat;
  const points = view.bones.map(([x,y,rx,ry,dx,dy,lag])=>[
    x * view.scale + ox, y * view.scale + oy, 1/(rx * view.scale), 1/(ry * view.scale),
    Math.sin(phase - lag + .94) * dx, Math.sin(phase - lag) * dy
  ]);
  function flow(x,y) {
    let dx = 0, dy = 0, weight = 0;
    for (const [cx,cy,rx,ry,tx,ty] of points) {
      const distance = ((x-cx)*rx)**2 + ((y-cy)*ry)**2;
      if (distance >= 1) continue;
      const influence = (1-distance)**2;
      weight += influence;
      dx += tx*influence;
      dy += ty*influence;
    }
    const sx = x-seatX, sy = y-seatY;
    const release = smoothEdge((Math.hypot(sx,sy)-9)/25);
    const scale = release / Math.max(1,weight);
    const brace = 1-release;
    return [
      dx*scale + brace*(motion.x + (cos-1)*sx - sin*sy),
      dy*scale + brace*(motion.y + sin*sx + (cos-1)*sy)
    ];
  }
  function sourcePoint(x,y) {
    const [dx,dy] = flow(x,y);
    const [dx2,dy2] = flow(x-dx,y-dy);
    return [x-dx2-ox, y-dy2-oy];
  }

  const [left,top,width,height] = swimBounds[row];
  const pixelWidth = width*density, pixelHeight = height*density;
  const sprite = Buffer.alloc(pixelWidth*pixelHeight*4);
  for (let y=0;y<pixelHeight;y++) for(let x=0;x<pixelWidth;x++) {
    const [u,v] = sourcePoint(left+x/density,top+y/density);
    writeSample(data,tw,th,u*density,v*density,sprite,(y*pixelWidth+x)*4);
  }
  restoreDetail(sprite,pixelWidth,pixelHeight);
  const [atlasX,atlasY] = swimAtlasOrigin(row,frame);
  for (let y=0;y<pixelHeight;y++) {
    sprite.copy(target,((atlasY+y)*atlasWidth+atlasX)*4,y*pixelWidth*4,(y+1)*pixelWidth*4);
  }
  if (row !== 3) return;
  for (let y=0;y<crestHeight*density;y++) for(let x=0;x<crestWidth*density;x++) {
    const [u,v] = sourcePoint(crestX+x/density,crestY+y/density);
    const i = (((crestY-top)*density+y)*pixelWidth+(crestX-left)*density+x)*4;
    writeCrest(sprite,i,x,y,frame,u/view.scale,v/view.scale);
  }
}
const atlas = Buffer.alloc(atlasWidth*atlasHeight*4);
for (const [row,view] of views.entries()) {
  const sprite = texture(view);
  for (let frame = 0; frame < frames; frame++) {
    pose(view,sprite,atlas,row,frame);
  }
}
packWebp(asset('con-swim.webp'),atlasWidth,atlasHeight,atlas);
packWebp(asset('con-crest.webp'),crestWidth*frames*density,crestHeight*density,crest);
imageMagick([sources[0], '-resize', '560x', '-define', 'webp:lossless=true', '-quality', '85', asset('con-portrait.webp')]);
