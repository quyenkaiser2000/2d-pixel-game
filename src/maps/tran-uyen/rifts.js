import {fieldRow} from '../tong-mon/terrain-field.js';
import {randomFrom} from '../../engine/pixels.js';

// Pools are excavated in local coordinates. Distances are in ground units.
// Each bend carries its own radius. Confluences share one bank and floor.
const cuts=[
  // The drowned western quarry and its broken spillway.
  [-1,0,[[-376,-975,17],[-374,-900,54],[-347,-757,94],[-260,-650,46],[-147,-586,19]]],
  [-1,0,[[345,-976,19],[331,-807,52],[287,-735,46],[252,-613,18]]],
  [-1,0,[[-177,-516,22],[-258,-421,48],[-145,-332,17]]],
  [-1,0,[[-253,-425,34],[-291,-337,25],[-260,-284,29],[-264,-193,28]]],
  // Splintered trench either side of the central prison.
  [0,1,[[-412,-900,16],[-386,-777,42],[-435,-711,17],[-334,-560,25],[-177,-518,8]]],
  [0,1,[[384,-978,16],[396,-808,36],[356,-719,18],[291,-684,11]]],
  [0,1,[[172,-605,15],[259,-518,28],[213,-370,44],[146,-291,11]]],
  // A braided river of slag from the eastern vent.
  [1,2,[[201,-1140,17],[245,-960,24],[387,-863,65],[330,-730,70],[254,-657,32],[316,-523,19]]],
  [1,2,[[352,-752,36],[435,-714,15]]],
  [1,2,[[-297,-978,20],[-348,-818,43],[-263,-738,26],[-297,-619,44],[-165,-512,19],[-226,-356,26]]],
  [1,2,[[-298,-623,30],[-409,-711,12]]],
  [1,2,[[271,-647,20],[243,-547,38],[280,-469,25],[266,-388,30],[244,-328,21],[250,-164,26]]],
  // Eroded gullies beyond the watch houses. Leave the whole rally apron clear.
  [-1,0,[[263,248,22],[350,316,48],[416,474,34],[336,634,69],[213,676,23]]],
  [-1,0,[[-357,565,16],[-272,637,55],[-108,745,27]]],
  [0,1,[[-302,547,16],[-239,663,44],[-305,697,13]]],
  [1,2,[[-349,263,16],[-412,425,24],[-356,568,49],[-245,623,29],[-138,595,11]]],
  [1,2,[[314,558,14],[285,623,29],[106,761,11]]]
];

export function carveRifts(axis,marginAt){
  // One continuous field per island, so tributaries never paint over each other.
  const beds=[];
  const fieldFor=(cx,kind,top)=>{
    let bed=beds.find(b=>b.kind===kind&&b.y0===top);
    if(!bed){
      const w=1000,h=top<0?1010:740;
      bed={x0:cx-500,y0:top,w,h,kind,depth:new Int16Array(w*h).fill(-500)};
      beds.push(bed);
    }
    return bed;
  };
  for(const [side,kind,path] of cuts){
    const cx=axis+side*1080;
    const {x0,y0,w,h,depth}=fieldFor(cx,kind,path[0][1]<0?-1210:100);
    for(let k=1;k<path.length;k++){
      const [a,b,r]=path[k-1],[c,d,q]=path[k];
      const dx=c-a,dy=(d-b)*1.4,len=dx*dx+dy*dy;
      const pad=Math.max(r,q)+38;
      const l=Math.max(0,Math.min(a,c)+cx-x0-pad),right=Math.min(w-1,Math.max(a,c)+cx-x0+pad);
      for(let j=Math.max(0,Math.min(b,d)-y0-pad);j<=Math.min(h-1,Math.max(b,d)-y0+pad);j++)for(let i=l;i<=right;i++){
        const u=x0+i-cx-a,v=(y0+j-b)*1.4,t=Math.max(0,Math.min(1,(u*dx+v*dy)/len));
        const z=r+(q-r)*t-Math.sqrt((u-t*dx)**2+(v-t*dy)**2);
        depth[j*w+i]=Math.max(depth[j*w+i],Math.round(z*4));
      }
    }
  }
  const at=(x,y)=>{
    let z=-125;
    for(const b of beds){
      const i=x-b.x0,j=y-b.y0;
      if(i>=0&&j>=0&&i<b.w&&j<b.h)z=Math.max(z,b.depth[j*b.w+i]/4);
    }
    return z;
  };
  const vents=[],falls=[];
  for(const {x0,y0,w,h,depth,kind} of beds){
    const [broad,middle,fine]=[[44,21],[11,34],[3,24]].map(([sx,seed])=>fieldRow(x0,w,sx,seed));
    const [a,b,c]=[0,1,2].map(()=>new Float64Array(w));
    for(let j=0;j<h;j++){
      const y=y0+j;
      broad(y/27,a);middle(y/8,b);fine(y/2,c);
      for(let i=0,k=j*w;i<w;i++,k++){
        if(depth[k]<-180)continue;
        const chip=(a[i]-.5)*29+(b[i]-.5)*11+(c[i]-.5)*4;
        depth[k]=Math.round(Math.min(depth[k]/4+chip,marginAt(x0+i,y)-11)*4);
      }
    }
    const rng=randomFrom(x0+y0);
    if(kind!==1&&y0<0){
      // Cut the spillway through the same irregular lip used for collision.
      const cx=axis+(kind===0?-1344:1330);
      const streams=[];
      for(let dx=-19;dx<=19;dx++){
        const x=cx+dx;
        let y=-155;
        while(y> -365&&marginAt(x,y)<=0)y--;
        for(let k=0;k<=90;k++){
          const id=(y-k-y0)*w+x-x0;
          depth[id]=Math.max(depth[id],Math.round((22-Math.abs(dx))*4*Math.min(1,(90-k)/49)));
        }
        streams.push({x,y:y-4,span:235+rng()*52,seed:rng()*60});
      }
      falls.push({kind,cx,streams});
    }
    for(let k=0;k<w*h/290;k++){
      const x=x0+Math.floor(rng()*w),y=y0+Math.floor(rng()*h);
      if(at(x,y)>9)vents.push({x,y,kind,seed:rng()*70});
    }
  }
  return {beds,at,vents,falls};
}
