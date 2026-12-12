// Run from the project root with node scripts/bake-young-kun.mjs (ImageMagick).
import {writeFileSync} from 'node:fs';
import {imageMagick,smoothEdge,writeSample,cleanAlpha} from './sprite-pixels.mjs';
import {kunAngles,kunCycles,kunStride} from '../src/characters/kun-motion.js';
import {kunMountIds} from '../src/characters/kun.js';

// Saddle coordinates measured in the painted sheets, including tail lift and foreshortening.
const seats=[
  [[164,120,444,120,716,120,983,120],[179,393,458,394,732,393,1010,396],[186,642,459,644,733,646,1006,647],[148,914,427,915,705,916,981,918],[149,1141,428,1147,705,1148,979,1150]],
  [[200,120,477,119,753,120,1025,119],[201,405,478,403,751,404,1031,400],[219,600,486,610,761,612,1041,609],[143,902,425,902,700,904,979,903],[148,1149,426,1148,702,1147,978,1147]],
  [[172,114,448,116,723,117,978,117],[179,372,454,375,725,380,994,381],[179,634,450,635,720,638,989,636],[149,901,426,903,702,903,980,905],[149,1165,426,1165,702,1165,980,1165]],
  [[179,116,454,116,723,118,1001,116],[192,396,463,396,735,397,1003,397],[207,619,478,621,745,620,1020,619],[150,870,427,871,701,872,975,873],[150,1138,426,1138,703,1138,977,1138]]
];
const edges=[0,262,546,778,1060,1402];
const columns=[0,285,562,838,1122];
const width=1122,height=1402;
const scales=[.32,.42,.48,.57];
const views=[0,1,2,3,4,0,1,2];

// Use different painted keys for the two sides. Discard stray pixels from adjacent cells.
function skin(sheet,rank,angle) {
  const row=views[angle],col=angle>=5?2:1;
  const [cx,cy]=seats[rank][row].slice(2*col);
  const seen=new Uint8Array(width*height);
  const stack=[(cy+20)*width+cx,cy*width+cx],image=Buffer.alloc(sheet.length);
  let left=cx,top=cy,right=cx,bottom=cy;
  while (stack.length) {
    const i=stack.pop();
    if (seen[i]) continue;
    seen[i]=1;
    const x=i%width,y=Math.floor(i/width);
    if (x<columns[col] || x>=columns[col+1] || y<edges[row] || y>=edges[row+1] || !sheet[i*4+3]) continue;
    image.writeUInt32LE(sheet.readUInt32LE(i*4),i*4);
    left=Math.min(left,x);right=Math.max(right,x);
    top=Math.min(top,y);bottom=Math.max(bottom,y);
    stack.push(i-1,i+1,i-width,i+width);
  }
  if (right-left<95) throw Error('Missing body '+[rank,angle]);
  return {image,cx,cy,left,top,right,bottom,row};
}

// Saddle-local coordinates. Propagate a travelling wave through four tail joints.
// Fish drive laterally, whales drive vertically. Front/rear views foreshorten the stroke.
function jointPose(skin,rank,angle,mode,phase) {
  const {left,top,bottom,cx,cy,row}=skin;
  const front=row===3,rear=row===4,axial=front||rear,whale=rank>=2;
  const extent=front?cy-top:rear?bottom-cy:cx-left;
  const power=mode==='rest'?.29:mode==='swim'?1:1.25;
  const wave=phase*2*Math.PI;
  const joints=Array.from({length:4},(_,i)=>{
    const beat=wave-i*.61;
    return {pivot:extent*(.14+i*.18),yaw:power*(whale?.055:.14)*Math.sin(beat),
      pitch:power*(whale?.125:.07)*Math.cos(beat)};
  });
  const scale=scales[rank]*1.5;
  return (u,v)=>{
    const x=u-cx,y=v-cy;
    const aft=front?-y:rear?y:-x;
    const slope=row===1?.5:row===2?-.46:0;
    const cross=y-slope*x;
    let X=x,Y=y,Z=32*Math.sqrt(Math.max(0,1-(x/87)**2-((cross-30)/62)**2));
    const fin=axial?smoothEdge((Math.abs(x)-36)/74):
      smoothEdge((cross-32)/49)*smoothEdge((x+110)/65);
    const flap=fin*(.22+.19*power)*Math.sin(wave+.8-fin);
    const arm=axial?Math.max(0,Math.abs(x)-32):Math.max(0,cross-27);
    Y+=arm*(Math.sin(flap)-.12*fin);
    X+=axial?Math.sign(x)*arm*(Math.cos(flap)-1):arm*flap*.52;
    if (mode==='sprint') {
      if (axial) X-=Math.sign(x)*fin*9;
      else X-=fin*13;
    }
    for (const {pivot,yaw,pitch} of joints) {
      if (aft<=pivot) continue;
      const lever=aft-pivot;
      const turn=lever*Math.sin(yaw),lift=lever*Math.sin(pitch);
      const shorten=lever*(1-Math.cos(yaw)*Math.cos(pitch));
      if (axial) {
        X+=turn;
        Y+=(front?1:-1)*shorten+lift*.56;
        Z+=lift;
      } else {
        X+=shorten+turn*slope;
        Y+=lift+turn*.35;
        Z+=turn;
      }
    }
    const projection=1000/(1000-Z);
    return {x:X*projection*scale*(angle>=5?-1:1),y:Y*projection*scale,z:Z,u,v};
  };
}

// Rasterize a textured mesh at 1.5x gameplay resolution.
function render(skin,pose) {
  const {image,left,top,right,bottom}=skin;
  const grid=[];
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
  for (let v=top-3;v<=bottom+6;v+=3) {
    const line=[];
    for (let u=left-3;u<=right+6;u+=3) {
      const p=pose(u,v);
      line.push(p);
      l=Math.min(l,p.x);r=Math.max(r,p.x);
      t=Math.min(t,p.y);b=Math.max(b,p.y);
    }
    grid.push(line);
  }
  l=Math.floor(l);t=Math.floor(t);
  const w=Math.ceil(r)-l+1,h=Math.ceil(b)-t+1;
  const data=Buffer.alloc(w*h*4),depth=new Float32Array(w*h).fill(-Infinity);
  function triangle(a,b,c) {
    const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y;
    const det=dx*ey-dy*ex;
    if (Math.abs(det)<1e-7) return;
    const x0=Math.ceil(Math.min(a.x,b.x,c.x)),x1=Math.max(a.x,b.x,c.x);
    const y0=Math.ceil(Math.min(a.y,b.y,c.y)),y1=Math.max(a.y,b.y,c.y);
    for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) {
      const s=((x-a.x)*ey-(y-a.y)*ex)/det,q=((y-a.y)*dx-(x-a.x)*dy)/det;
      if (s< -1e-7 || q< -1e-7 || s+q>1.0000001) continue;
      const z=a.z+s*(b.z-a.z)+q*(c.z-a.z),i=(y-t)*w+x-l;
      if (depth[i]>=z) continue;
      writeSample(image,width,height,a.u+s*(b.u-a.u)+q*(c.u-a.u),a.v+s*(b.v-a.v)+q*(c.v-a.v),data,i*4);
      if (data[i*4+3]) depth[i]=z;
    }
  }
  for (let j=1;j<grid.length;j++) for (let i=1;i<grid[j].length;i++) {
    const a=grid[j-1][i-1],b=grid[j-1][i],c=grid[j][i-1],d=grid[j][i];
    triangle(a,b,c);triangle(b,c,d);
  }
  let x0=w,x1=0,y0=h,y1=0;
  for (let i=0;i<w*h;i++) if (data[i*4+3]) {
    x0=Math.min(x0,i%w);x1=Math.max(x1,i%w);
    y0=Math.min(y0,Math.floor(i/w));y1=Math.max(y1,Math.floor(i/w));
  }
  return {data,stride:w,x0,y0,w:x1-x0+1,h:y1-y0+1,left:l+x0,top:t+y0};
}

function bake(id,rank) {
  const sheet=imageMagick(['scripts/kun-source/'+id+'-body.webp','-depth','8','rgba:-']);
  cleanAlpha(sheet,20);
  const frames=[];
  for (const angle of kunAngles.keys()) {
    const body=skin(sheet,rank,angle);
    for (const [mode,{count,start}] of Object.entries(kunCycles)) {
      if (frames.length!==angle*kunStride+start) throw Error('Unexpected order');
      for(let i=0;i<count;i++) frames.push(render(body,jointPose(body,rank,angle,mode,i/count)));
    }
  }
  const size=rank<2?1792:2560;
  let x=2,y=2,row=0;
  for(const f of [...frames].sort((a,b)=>b.h-a.h)) {
    if (x+f.w+2>size) {x=2;y+=row+4;row=0;}
    f.x=x;f.y=y;x+=f.w+4;row=Math.max(row,f.h);
  }
  const height=y+row+2;
  if (height>4096) throw Error('Atlas too tall '+height);
  const pixels=Buffer.alloc(size*height*4);
  for(const f of frames) for(let j=0;j<f.h;j++){
    const start=((f.y0+j)*f.stride+f.x0)*4;
    f.data.copy(pixels,((f.y+j)*size+f.x)*4,start,start+f.w*4);
  }
  console.log(id,size,height);
  imageMagick(['-size',size+'x'+height,'-depth','8','rgba:-','-quality','90','assets/mounts/'+id+'-body.webp'],pixels);
  return frames.map(f=>[f.x,f.y,f.w,f.h,f.left,f.top]);
}
const sheets=kunMountIds.slice(0,4).map(bake);
writeFileSync('src/characters/kun-frames.js','// Generated by scripts/bake-young-kun.mjs. Atlas rectangles and offsets from saddle at 1.5x.\nexport const kunFrames=[\n'+sheets.map(s=>'[\n'+s.map(f=>JSON.stringify(f)).join(',\n')+'\n]').join(',\n')+'\n];\n');
