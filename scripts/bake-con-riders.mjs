import {fileURLToPath} from 'node:url';
import {conRiderCell, riderCell as size, riderFrames, riderColumns, riderAtlasRows, riderHip,
  riderDirections, riderDensity as density, swimFrames, swimAngle} from '../src/characters/con-seat-motion.js';
import {clamp, imageMagick, packWebp, smoothEdge, writeSample} from './sprite-pixels.mjs';

// Every pose is sampled from the same runtime atlases used when the character
// stands or moves. The anchors are measured at the center of each character's hips.
const source = [
  {file:'nu-kiem-tu/mac-dinh.webp', hips:[71,83,74,77,72,65,68,63], hipY:122, scale:.356},
  {file:'thanh-van-luot.png', hips:[36,36,36,36,36,36,36,36], hipY:47, scale:.93, dash:true},
  {file:'nu-kiem-tu/nguyet-hoa.webp', hips:[72,80,75,77,73,65,69,65], hipY:122, scale:.356},
  {file:'nu-kiem-tu/truc-anh.webp', hips:[73,79,77,78,72,65,67,65], hipY:121, scale:.356, lapBlade:true},
  {file:'lam-phong/chuyen-dong.webp', hips:[73,82,78,80,72,65,66,66], hipY:121, scale:.379}
];
const sourceRows = {2:0,3:1,1:2,4:3,'-2':4,'-3':5,'-1':6,'-4':7};
const root = name => fileURLToPath(new URL(`../assets/characters/${name}`, import.meta.url));
const output = fileURLToPath(new URL('../assets/mounts/con-riders.webp', import.meta.url));

function readFrame(file, width, height, column, row) {
  return imageMagick([root(file),'-crop',`${width}x${height}+${column*width}+${row*height}`,
    '+repage','-depth','8','rgba:-']);
}

function sample(pixels, width, height, x, y, color) {
  color[3] = 0;
  writeSample(pixels,width,height,x,y,color,0);
  return color[3] ? color : undefined;
}

function blendPose(upper, lower, amount) {
  const a = (upper?.[3] ?? 0)*amount;
  const b = (lower?.[3] ?? 0)*(1-amount);
  const alpha = a+b;
  if (!alpha) return;
  const red = (upper?.[0] ?? 0)*a+(lower?.[0] ?? 0)*b;
  const green = (upper?.[1] ?? 0)*a+(lower?.[1] ?? 0)*b;
  const blue = (upper?.[2] ?? 0)*a+(lower?.[2] ?? 0)*b;
  return [red/alpha,green/alpha,blue/alpha,alpha];
}

function stamp(atlas, offset, pixel, opacity = 1) {
  if (!pixel || pixel[3]<16) return;
  const a = pixel[3]*opacity/255;
  const background = atlas[offset+3]*(1-a)/255;
  const mix = a+background;
  if (mix<=0) return;
  for (let channel=0;channel<3;channel++) {
    atlas[offset+channel] = Math.round((pixel[channel]*a+atlas[offset+channel]*background)/mix);
  }
  atlas[offset+3] = Math.round(255*mix);
}

function shoe(idle, width, height, side) {
  const footCenter = width*(.5+side*.05);
  const reach = width*.075;
  let bottom = 0;
  for (let yy = height-1; yy>height*.66 && !bottom; yy--) {
    for (let xx = Math.round(footCenter-reach); xx<=footCenter+reach; xx++) {
      if (idle[(yy*width+xx)*4+3] >= 145) {
        bottom = yy;
        break;
      }
    }
  }
  return {footCenter, reach, bottom};
}

function belongsToLapBlade(pixel, viewRow, x,y) {
  if (!pixel || y<111 || y>129) return false;
  const [r,g,b] = pixel;
  const blueBlade = b>150 && b-r>38 && b-g>13;
  const lightEdge = r>198 && g>222 && b>242;
  const outward = viewRow < 4 ? x>83 : x<61;
  return outward && (blueBlade || lightEdge);
}

function coordinates(skin,row,facing,x,y,phase) {
  const centered = row===0 || row===4;
  const hip = skin.hips[row];
  const scale = skin.scale;
  const drop = Math.max(0,y);
  // Keep the hat, face, hair roots and bodice pixel for pixel. Below the
  // belt, move the knees apart and lower the legs around the saddle.
  const bend = smoothEdge((drop+2)/12);
  const spread = centered ? .30 : .10;
  const swing = facing*(skin.dash ? 2.5 : 3.8)*Math.sin(Math.PI*clamp(drop/20,0,1));
  const half = (x-swing*bend)/(1+spread*bend);
  let u = hip+half/scale;
  let v = skin.hipY+y/(scale*(1+(skin.dash ? .34 : 1.02)*bend));
  const hem = smoothEdge((drop-2)/10) * smoothEdge((Math.abs(x)-8)/9);
  const hairTip = !centered && x*facing < 0 ? smoothEdge((-x*facing-8)/11) *
    smoothEdge((y+28)/9) * smoothEdge((-y-8)/9) : 0;
  const sway = skin.dash ? .5 : 1;
  u -= facing * Math.sin(phase-1.2)*(1.6*hem + 1.15*hairTip)*sway;
  v -= Math.sin(phase-1.8)*(.85*hem + .58*hairTip)*sway;
  return [u,v];
}

const cell = size*density;

function bakePose(atlas, width, rowIndex, skinIndex, skin, pose, idle, boots, w, h, frame) {
  const direction = riderDirections[rowIndex];
  const row = sourceRows[direction];
  const facing = Math.sign(row===0 || row===4 ? 0 : row>4 ? -1 : 1);
  const centered = facing === 0;
  const [column,line] = conRiderCell(skinIndex,rowIndex,frame);
  const phase = swimAngle(frame);
  const idleDensity = skin.dash ? 3 : 1;
  const iw = w*idleDensity, ih = h*idleDensity;
  const idlePixel = new Uint8Array(4), seatedPixel = new Uint8Array(4);
  for (let y=0;y<cell;y++) for (let x=0;x<cell;x++) {
    const dx=x/density-riderHip[0], dy=y/density-riderHip[1];
    const offset = ((line*cell+y)*width+column*cell+x)*4;
    const nearFoot = centered ? dx >= 0 : facing > 0;
    const visit = centered ? Math.abs(dx)-10.5 : (dx-facing*5.5);
    const {footCenter, reach, bottom} = boots[Number(nearFoot)];
    if (bottom && Math.abs(visit)<5 && dy>9 && dy<=20) {
      const foot = sample(idle,iw,ih,footCenter+visit*reach/5,bottom-(20-dy)*ih*.015,idlePixel);
      stamp(atlas,offset,foot,smoothEdge((dy-9)/4));
    }
    const [u,v] = coordinates(skin,row,facing,dx,dy,phase);
    const crouch = sample(pose,w,h,u,v,seatedPixel);
    // Thanh Vân's standing torso joins the bent knees from the ready pose at the belt.
    const upper = 1-smoothEdge((v-43-Math.abs(dx)*.13)/6);
    const pixel = skin.dash ? blendPose(sample(idle,iw,ih,u*idleDensity,(v-8)*idleDensity,idlePixel),crouch,upper) : crouch;
    if (skin.lapBlade && belongsToLapBlade(pixel,row,u,v)) continue;
    // The pad and the mount show between the legs. Preserve hanging
    // material at the sides, taper the center opening at the pelvis.
    const inside = smoothEdge((dy-5)/7) * smoothEdge(((centered ? 8 : 4)-Math.abs(dx))/4);
    stamp(atlas,offset,pixel,1-inside);
  }
}

const width = cell*riderColumns;
const height = cell*riderAtlasRows;
const atlas = Buffer.alloc(width*height*4);
for (const [skinIndex,skin] of source.entries()) {
  const w = skin.dash ? 72 : 144, h = skin.dash ? 64 : 168;
  for (const [rowIndex,direction] of riderDirections.entries()) {
    const row = sourceRows[direction];
    const idle = skin.dash ? readFrame('thanh-van-di-bo.webp',216,192,0,row) :
      readFrame(skin.file,w,h,0,row);
    const body = skin.dash ? readFrame(skin.file,w,h,row,0) : readFrame(skin.file,w,h,12,row);
    const idleDensity = skin.dash ? 3 : 1;
    const boots = [-1,1].map(side => shoe(idle,w*idleDensity,h*idleDensity,side));
    for (let frame=0;frame<swimFrames;frame+=swimFrames/riderFrames) {
      bakePose(atlas,width,rowIndex,skinIndex,skin,body,idle,boots,w,h,frame);
    }
  }
}
packWebp(output,width,height,atlas);
