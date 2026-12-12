// Run from the repository root with Node and ImageMagick. Pack painted poses without resampling them.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {tigerMountIds} from '../src/characters/tiger.js';

const dir='assets/mounts';
const run=(exe,args,input)=>execFileSync(exe,args,{input,maxBuffer:80*1024*1024});
const canvas=(w,h)=>({w,h,p:Buffer.alloc(w*h*4)});
function read(name) {
  const path=dir+'/tiger-source/'+name+'.webp';
  const [w,h]=run('identify',['-format','%w %h',path]).toString().split(' ').map(Number);
  return {w,h,p:run('convert',[path,'-depth','8','rgba:-'])};
}
function save(image,name) {
  run('convert',['-size',image.w+'x'+image.h,'-depth','8','rgba:-','-define','webp:lossless=true',dir+'/'+name+'.webp'],image.p);
}
function blit(dst,src,x,y) {
  if (x<0 || y<0 || x+src.w>dst.w || y+src.h>dst.h) throw Error('Outside atlas');
  for (let j=0;j<src.h;j++) src.p.copy(dst.p,((y+j)*dst.w+x)*4,j*src.w*4,(j+1)*src.w*4);
}

// Follow each silhouette rather than cutting the sheet at equal intervals. Some tips cross cell borders.
function poses(name,rows=5,cols=4,{alpha=false}={}) {
  const {w,h,p}=read(name);
  const groups=new Int32Array(w*h),queue=new Int32Array(w*h),pieces=[];
  for (let i=0;i<w*h;i++) {
    const k=i*4,red=p[k],green=p[k+1],blue=p[k+2];
    // Use the painted alpha silhouette for transparent sources instead of a chroma key.
    if (alpha) {
      if (p[k+3]<128) groups[i]=-1;
      else p[k+3]=255;
      continue;
    }
    const spill=green-Math.max(red,blue);
    if (spill>28 || (green>130 && green>red+12 && green>blue+18)) groups[i]=-1;
    else if (spill>0) p[k+1]=Math.max(red,blue);
  }
  for (let i=0;i<w*h;i++) {
    if (groups[i]) continue;
    const id=pieces.length+1;
    let left=w,top=h,right=0,bottom=0,n=1;
    queue[0]=i;
    groups[i]=id;
    for (let j=0;j<n;j++) {
      const v=queue[j],x=v%w,y=Math.floor(v/w);
      left=Math.min(x,left);right=Math.max(x,right);
      top=Math.min(y,top);bottom=Math.max(y,bottom);
      for (let a=Math.max(0,y-1);a<=Math.min(h-1,y+1);a++) {
        for (let b=Math.max(0,x-1);b<=Math.min(w-1,x+1);b++) {
          const next=a*w+b;
          if (!groups[next]) {groups[next]=id;queue[n++]=next;}
        }
      }
    }
    pieces.push({n,id,left,right,top,bottom});
  }
  const bodies=pieces.filter(x=>x.n>3200).sort((a,b)=>a.top+a.bottom-b.top-b.bottom);
  if (bodies.length!==rows*cols) throw Error(name+' '+bodies.length+' '+JSON.stringify(bodies.map(({left,top,right,bottom})=>[left,top,right,bottom])));
  return Array.from({length:rows},(_,i)=>bodies.slice(i*cols,(i+1)*cols).sort((a,b)=>a.left-b.left).map(({left,top,right,bottom,id})=>{
    const image=canvas(right-left+1,bottom-top+1);
    for (let y=top;y<=bottom;y++) for (let x=left;x<=right;x++) {
      const index=y*w+x,group=groups[index];
      if (group===id || (group>0 && pieces[group-1].n>=5 && pieces[group-1].n<250)) {
        image.p.writeUInt32LE(p.readUInt32LE(index*4),((y-top)*image.w+x-left)*4);
      }
    }
    return {...image,left,top};
  }));
}
const base=['son','linh','huyen','bach','than'].map(name=>poses(name));
const diagonalTop=2+Math.max(...base[4][0].map(p=>p.h))+4;
base[4][0]=poses('than-front',2,2,{alpha:true}).flat();
const front=poses('front'),gather=poses('gather'),idle=poses('idle',4,5);
for (const [index,file] of ['diagonal','side','away'].entries()) base[4][index+1]=poses(file,2,2).flat();

// Absolute saddle landmarks in source pixels. Order within each view is rest, drive, extension,
// landing, gathering, alert. The saddle is the pivot for the rider and the point tracked by the map.
const seats=[
  [
    [[195,50],[181,52],[518,48],[861,68],[1195,50],[156,61]],
    [[183,272],[577,272],[955,268],[1334,276],[218,51],[427,79]],
    [[204,474],[588,471],[970,475],[1352,477],[623,53],[773,88]],
    [[224,669],[601,663],[997,659],[1381,667],[1037,49],[1128,84]],
    [[194,860],[575,859],[959,857],[1346,867],[1344,53],[1380,69]]
  ],[
    [[199,47],[183,282],[519,271],[860,298],[1197,278],[162,307]],
    [[173,258],[562,250],[951,251],[1336,258],[193,255],[428,344]],
    [[205,451],[586,451],[966,451],[1356,454],[619,257],[760,350]],
    [[222,649],[598,644],[985,642],[1380,649],[1035,257],[1125,348]],
    [[195,842],[579,837],[958,835],[1344,845],[1344,256],[1382,330]]
  ],[
    [[202,42],[181,510],[518,500],[856,524],[1196,508],[156,558]],
    [[174,275],[563,273],[943,272],[1320,277],[191,455],[418,600]],
    [[202,462],[582,459],[984,460],[1350,468],[607,462],[750,593]],
    [[217,652],[597,646],[989,644],[1363,653],[1026,458],[1109,585]],
    [[191,848],[576,838],[960,836],[1340,851],[1343,456],[1386,585]]
  ],[
    [[192,40],[181,716],[517,708],[857,739],[1197,719],[161,802]],
    [[184,251],[570,252],[958,249],[1343,252],[211,647],[427,848]],
    [[217,459],[601,458],[994,457],[1374,460],[633,653],[775,847]],
    [[234,633],[615,634],[999,629],[1386,634],[1037,645],[1131,838]],
    [[192,842],[576,839],[960,837],[1343,843],[1346,648],[1386,846]]
  ],[
    // Head-on: center on the bridge of the nose. The saddle projects behind
    // the thick mane, well below the crown, across the whole stride.
    [[415,173],[1206,183],[395,702],[1200,665]],
    [[385,220],[1144,217],[417,725],[1171,715]],
    [[429,242],[1191,239],[433,746],[1201,735]],
    [[424,218],[1190,215],[428,722],[1195,712]],
    [[190,858],[562,858],[954,851],[1344,860]]
  ]
];
// World scale stays constant through the stride, including flight. A taller wing does not shrink the body.
const scales=[
  [.287,.269,.284,.284,.302],
  [.363,.35,.356,.36,.354],
  [.416,.443,.424,.424,.414],
  [.46,.454,.478,.46,.452],
  [.286,.344,.362,.342,.57]
];
const gaitAdjust=[
  [1,.94,.94,.94,.94,1], [1,.92,.92,.92,.92,.95], [1,1,1,1,1,1.1], [1,1,1,1,1,.95], [1,1,1,1,1,1]
];
const round=n=>Math.round(n*100)/100;

const [leap,gatherRear]=poses('stride',2,2)[0];
base[4][3][2]=leap;
seats[4][3][2]=[431,211];
base[4][3].push(gatherRear);
seats[4][3].push([1197,231]);

const contact=poses('contact',2,2);
base[4][2].push(...contact[0]);
seats[4][2].push([420,226],[1201,234]);
base[4][1].push(contact[1][0]);
seats[4][1].push([424,746]);

// Coordinates below are relative to the saddle on the original 2x2 sheets.
// The halo must track the skull, independently of the wing and the saddle.
function registerSun() {
  const at=(view,k,left,top)=>{
    const frame=base[4][view][k];
    const [x,y]=seats[4][view][k];
    return (u,v)=>{
      const col=x-frame.left+left+u,row=y-frame.top+top+v;
      if (col<0 || col>=frame.w || row<0 || row>=frame.h) throw Error('Crest outside pose '+[view,k]);
      return (row*frame.w+col)*4;
    };
  };
  const awayFrames=base[4][3];
  // Extract the rays from the original disk before separating it from the saddle.
  // The lower half of the original rectangle also contains an unrelated tuft.
  const cap=canvas(76,44);
  const source=at(3,0,-25,-126);
  for (let y=0;y<cap.h;y++) {
    const i=source(0,y);
    awayFrames[0].p.copy(cap.p,y*cap.w*4,i,i+cap.w*4);
  }
  // Reflect only the painted cap below its equator. In profile the disk sits
  // in front of the far wing. Keep the brow ornament in the foreground.
  function attach(frame,index,earX,earY,side) {
    const cx=earX-(side?8:5),cy=earY-(side?36:35);
    for (let y=-43;y<=43;y++) for (let x=-37;x<39;x++) {
      const j=index(cx+x,cy+y);
      const pixel=cap.p.readUInt32LE(((43-Math.abs(y))*cap.w+37+x)*4);
      const overWing=side && (y<-13 || (x<0 && y<13));
      if ((pixel>>>24) && (!frame.p[j+3] || overWing)) frame.p.writeUInt32LE(pixel,j);
    }
  }

  // Rear three-quarter views. The near wing must cross in front of the disk.
  const away=[
    [[77,116],[[0,50],[101,50],[101,85],[94,94],[89,108],[79,124],[70,143],[63,144],[56,144],[40,145],[28,148],[20,148],[0,136]]],
    [[85,103],[[0,51],[107,51],[107,85],[102,97],[94,112],[84,125],[77,138],[63,142],[46,144],[23,149],[0,132]]],
    [[85,109],[[0,52],[109,52],[109,94],[101,104],[96,114],[83,134],[78,145],[60,146],[47,148],[24,152],[0,134]]],
    [[95,136],[[3,74],[107,74],[109,110],[105,121],[94,130],[83,144],[75,165],[61,162],[47,162],[26,166],[0,142]]],
    [[86,123],[[0,52],[109,52],[109,90],[101,101],[93,113],[83,127],[74,141],[55,142],[40,143],[24,148],[0,136]]]
  ];
  for (const [k,frame] of awayFrames.entries()) {
    const [ear,cut]=away[k],index=at(3,k,-42,-180);
    for (let y=cut[0][1];y<168;y++) {
      const ends=[];
      for (let i=0;i<cut.length;i++) {
        const [ax,ay]=cut[i],[bx,by]=cut[(i+1)%cut.length];
        if ((ay>y)!==(by>y)) ends.push(Math.round(ax+(bx-ax)*(y-ay)/(by-ay)));
      }
      if (ends.length) frame.p.fill(0,index(Math.min(...ends),y),index(Math.max(...ends),y));
    }
    attach(frame,at(3,k,70,-166),...ear,false);
  }

  // In profile the old disk was part of the far wing. Keep the curved gold horn,
  // restore the wing underneath from its own feathers, then seat the rays behind the brow.
  const side=[
    [[125,127],[75,59]],
    [[131,129],[80,62]],
    [[139,135],[86,69]],
    [[134,144],[82,76]],
    [[130,127],[80,63]],
    [[119,118],[69,54]]
  ];
  // Upper and lower edges of the old disk, relative to its topmost ray.
  const outline=[[-52,31,36],[-49,29,41],[-43,26,52],[-40,18,56],[-35,14,59],[-31,10,48],
      [-28,9,56],[-26,6,57],[-18,6,59],[-13,5,59],[-11,3,52],[-5,-3,57],
      [4,-3,58],[6,8,48],[11,8,51],[16,4,52],[25,4,51],[30,15,47],
      [36,21,48],[41,29,45],[48,29,44]];
  for (const [k,frame] of base[4][2].entries()) {
    const [ear,[sunX,sunY]]=side[k];
    const atSun=at(2,k,40+sunX,-166+sunY);
    const original=Buffer.from(frame.p);
    for (let i=1;i<outline.length;i++) {
      const [x0,top,bottom]=outline[i-1],[x1,endTop,endBottom]=outline[i];
      for (let x=x0;x<x1;x++) {
        const t=(x-x0)/(x1-x0);
        const high=Math.round(top+(endTop-top)*t),low=Math.round(bottom+(endBottom-bottom)*t);
        for (let y=high;y<low;y++) {
          const dst=atSun(x,y);
          if (x>=17 && (x>=25 || y<36)) {
            frame.p.writeUInt32LE(0,dst);
            continue;
          }
          const src=atSun(x-12,y-49);
          const mix=Math.min(1,(y-high+1)/8);
          for(let c=0;c<4;c++) frame.p[dst+c]=Math.round(original[src+c]*mix+original[dst+c]*(1-mix));
        }
      }
    }
    attach(frame,at(2,k,40,-166),...ear,true);
  }
}
registerSun();

function pack(id,rank) {
  const rows=base[rank],parts=[];
  if (rank<4) {
    rows[0]=[rows[0][0],...front[rank]];
    for (let i=1;i<5;i++) rows[i].push(gather[rank][i-1]);
    for (let i=0;i<5;i++) rows[i].push(idle[rank][i]);
  }
  // Preserve the other Thần Hổ source rectangles. Moving their origins changes
  // nearest-neighbor rounding in Canvas. The wide front poses fit beside the rear poses.
  const frames=[];
  let top=rank===4?diagonalTop:2,width=0,left=2,band=0;
  for (const view of rank===4?[1,2,3,4,0]:[0,1,2,3,4]) {
    const row=rows[view];
    const rest=row[0];
    const restScale=scales[rank][view];
    const height=(rest.h+rest.top-seats[rank][view][0][1])*restScale;
    frames[view]=row.map((image,k)=>{
      const [x,y]=seats[rank][view][k];
      const sx=x-image.left,sy=y-image.top;
      if (sx<0 || sx>=image.w || sy<0 || sy>=image.h) throw Error([id,view,k,sx,sy]);
      let scale=restScale;
      if (view===0 && rank<4) scale*=gaitAdjust[rank][k];
      if (k===4 && rank<4 && view!==0) scale*=[1,.95,.96,.94,1][view];
      if (k===5) scale=height/(image.h-sy);
      if (rank===4 && view===3 && k===2) scale*=.96;
      const seat=-(image.h-sy)*scale;
      const lift=k===0 || k===5 ? 0 : [0,1,8,0,3][k];
      const anchored=k===0 || k===5 ? seat : Math.min(seat-lift,-height+[0,1,-6,3,1][k]);
      const result=[left,top,image.w,image.h,round(-sx*scale),round(anchored-sy*scale),round(anchored),Number(scale.toFixed(5))];
      parts.push({image,left,top});
      left+=image.w+4;
      return result;
    });
    band=Math.max(band,...row.map(p=>p.h));
    width=Math.max(width,left);
    if (rank===4 && view===4) continue;
    top+=band+4;
    band=0;
    left=2;
  }
  if (width>4096 || top>4096) throw Error('Oversize atlas '+id);
  const atlas=canvas(width,top);
  for (const {image,left,top} of parts) blit(atlas,image,left,top);
  save(atlas,id+'-body');
  const portrait=rows[1][0],side=Math.max(portrait.w,portrait.h)+12;
  const square=canvas(side,side);
  blit(square,portrait,Math.floor((side-portrait.w)/2),Math.floor((side-portrait.h)/2));
  save(square,id+'-portrait');
  console.log(id,width,top,frames.map(row=>row.map(f=>Math.round(f[6])).join('/')).join('  '));
  return frames;
}

function effects() {
  // Keep the same registration throughout a burst. The source was painted on black.
  const {p,w}=read('fx');
  const centers=[184,550,940,1342],floor=[133,318,492,668,873];
  const bounds=[0,197,377,560,761,1024];
  const cuts=[0,359,712,1160,1536];
  const out=canvas(448*4,288*5);
  for (let rank=0;rank<5;rank++) for (let key=0;key<4;key++) {
    for (let y=bounds[rank];y<bounds[rank+1];y++) for (let x=cuts[key];x<cuts[key+1];x++) {
      const i=(y*w+x)*4;
      const a=Math.max(p[i],p[i+1],p[i+2]);
      if (a<14) continue;
      const j=((rank*288+134+y-floor[rank])*out.w+key*448+224+x-centers[key])*4;
      const alpha=Math.min(255,(a-12)*1.42);
      for (let c=0;c<3;c++) out.p[j+c]=Math.min(255,p[i+c]*255/Math.max(alpha,56));
      out.p[j+3]=Math.round(alpha);
    }
  }
  save(out,'tiger-effects');
}

const frames=tigerMountIds.map(pack);
writeFileSync('src/characters/tiger-sprite-frames.js',
  '// Generated by scripts/bake-tiger-art.mjs. Atlas x,y,w,h, world x,y, saddle Y, scale.\n'+
  'export const tigerSpriteFrames=[\n'+frames.map(rank=>'  [\n'+rank.map(row=>'    '+JSON.stringify(row)).join(',\n')+'\n  ]').join(',\n')+'\n];\n');
effects();
