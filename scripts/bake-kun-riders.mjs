// Pack the dedicated 5 x 5 Kun rider sheet. The seat, not the hat or hair,
// is the registration point. Leave a transparent gutter around each tile.
import {imageMagick,cleanAlpha,packWebp} from './sprite-pixels.mjs';
const src=imageMagick(['scripts/kun-source/riders.png','-depth','8','rgba:-']);
const size=1254,tile=304,width=5*tile;
if (src.length!==size*size*4) throw Error('Unexpected rider sheet size');
cleanAlpha(src,50);
const atlas=Buffer.alloc(width*width*4);
const columns=[0,254,494,766,986,size];
const rows=[0,252,501,753,999,size];
const hips=[151,408,651,891,1127];
const seatY=[177,427,678,927,1180];
// The front diagonal is painted in perspective, with the far leg behind
// the back. Register its hip at the same saddle point as the other poses.
const diagonals=[[0,0,272,312],[500,0,764,312],[1000,0,1282,312],[180,500,464,813],[764,500,1037,813]];
for(let row=0;row<5;row++) for(let view=0;view<5;view++) {
  if(view===1) {
    const [x,y,hx,hy]=diagonals[row];
    const pose=imageMagick(['scripts/kun-source/riders-diagonal.png','-crop','500x500+'+x+'+'+y,'+repage','-resize','290x290','-depth','8','rgba:-']);
    cleanAlpha(pose,50);
    const dx=152-Math.round((hx-x)*.58),dy=190-Math.round((hy-y)*.58);
    for(let v=0;v<290;v++) for(let u=0;u<290;u++) {
      const i=(v*290+u)*4;
      if(!pose[i+3]) continue;
      if(u+dx<1||u+dx>=tile-1||v+dy<1||v+dy>=tile-1) throw Error("Diagonal overflow "+[row,u,v]);
      atlas.writeUInt32LE(pose.readUInt32LE(i),4*((row*tile+v+dy)*width+tile+u+dx));
    }
    continue;
  }
  const x0=columns[view],x1=columns[view+1],y0=rows[row],y1=rows[row+1];
  // Ignore stray specks between the characters and pixels from adjacent hats.
  const seen=new Set(),queue=[(seatY[row]-35)*size+hips[view]];
  while(queue.length) {
    const p=queue.pop();
    if(seen.has(p)||!src[p*4+3]) continue;
    const x=p%size,y=Math.floor(p/size);
    if(x<x0||x>=x1||y<y0||y>=y1) continue;
    seen.add(p);
    const u=x-hips[view]+152,v=y-seatY[row]+190;
    if(u<1||u>=tile-1||v<1||v>=tile-1) throw Error('Overflow '+[row,view,u,v]);
    atlas.writeUInt32LE(src.readUInt32LE(p*4),4*((row*tile+v)*width+view*tile+u));
    queue.push(p-1,p+1,p-size,p+size);
  }
  if(seen.size<10000) throw Error('Empty tile '+[row,view]);
}
packWebp('assets/mounts/kun-riders.webp',width,width,atlas);
