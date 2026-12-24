// Run from the repository root with Node and ImageMagick. Pack painted poses without resampling them.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {tigerMountIds} from '../src/characters/tiger.js';

const dir='assets/mounts';
const run=(exe,args,input)=>execFileSync(exe,args,{input,maxBuffer:80*1024*1024});
const canvas=(w,h)=>({w,h,p:Buffer.alloc(w*h*4)});
function read(name) {
  const path='art-source/mounts/tiger-source/'+name+'.webp';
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
function poses(name,rows=5,cols=4,key='green') {
  const {w,h,p}=read(name);
  const groups=new Int32Array(w*h),queue=new Int32Array(w*h),pieces=[];
  for (let i=0;i<w*h;i++) {
    const k=i*4,red=p[k],green=p[k+1],blue=p[k+2];
    if (key==='teal') {
      // The four new sheets have a cool, dark matte. Keep the warm dark
      // outlines of the mane, armor and feathers at native resolution.
      if (red<65 && green>red+4 && blue>=green-1) groups[i]=-1;
      continue;
    }
    if (key==='alpha') {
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
base[4][0]=poses('than-front',2,2,'alpha').flat();
const front=poses('front'),gather=poses('gather'),idle=poses('idle',4,5);
base[4][1]=[...poses('diagonal',2,2).flat(),poses('contact',2,2)[1][0]];

// Each pose is a complete painting, including the crown and both wings.
// The standing sheets show left and right. As with the other mounts the
// renderer mirrors the right-facing poses for the opposite directions.
const standing=poses('than-rest',2,2,'teal');
const alert=poses('than-alert',2,2,'teal');
base[4][2]=[standing[1][1],...poses('side',2,2,'teal').flat(),alert[1][1]];
base[4][3]=[standing[0][1],...poses('away',2,2,'teal').flat(),alert[0][1]];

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
    [[385,220],[1144,217],[417,725],[1171,715],[424,746]],
    [[1194,735],[418,237],[1187,245],[424,734],[1194,739],[1194,735]],
    [[1193,217],[508,199],[1245,201],[502,700],[1253,691],[1193,217]],
    [[190,858],[562,858],[954,851],[1344,860]]
  ]
];
// World scale stays constant through the stride, including flight. A taller wing does not shrink the body.
const scales=[
  [.287,.269,.284,.284,.302],
  [.363,.35,.356,.36,.354],
  [.416,.443,.424,.424,.414],
  [.46,.454,.478,.46,.452],
  [.286,.344,.377,.33,.57]
];
const gaitAdjust=[
  [1,.94,.94,.94,.94,1], [1,.92,.92,.92,.92,.95], [1,1,1,1,1,1.1], [1,1,1,1,1,.95], [1,1,1,1,1,1]
];
const divineRunScale={
  2:[.364,.348,.351,.35],
  3:[.320,.319,.321,.322]
};
const round=n=>Math.round(n*100)/100;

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
    // Keep the previous back/front band origin when other poses get shorter.
    if (rank===4 && view===4) top=Math.max(top,1563);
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
      // Normalize the relative size of the saddle across full gallop paintings.
      if (rank===4 && divineRunScale[view] && k>0 && k<5) scale=divineRunScale[view][k-1];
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
