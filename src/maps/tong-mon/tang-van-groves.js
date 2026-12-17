import {ellipse} from '../../engine/pixels.js';
import {dab,layeredTreeSprite} from './grove-tree-art.js';
import {placeRock,rockProfile} from './rock-art.js';

// Outward-leaning leaders leave the bridgeheads and the long circuit
// behind the archive clear. Coordinates are the root contacts.
export const archiveGroves=[
  [2984,620,'wisteria',.94,-1],[3033,634,'pine',.45,-1],
  [3005,498,'plum',.85,-1],[3047,421,'pine',.52,-1],
  [3120,351,'pine',.73,-1],[3180,326,'plum',.90,-1],[3229,348,'pine',.45,1],
  [3320,322,'wisteria',.84,-1],[3408,310,'pine',.71,-1],
  [3619,320,'plum',.89,1],[3670,347,'pine',.56,-1],[3721,390,'pine',.72,1],
  [3803,523,'pine',.62,1],[3811,627,'wisteria',.93,1],[3760,725,'plum',.53,1],
  [3633,820,'pine',.53,1],[3556,831,'plum',.53,1],
  [3375,873,'pine',.65,-1],[3270,838,'wisteria',.68,1],
  [3207,826,'plum',.56,-1],[3085,784,'pine',.45,-1]
].map(([x,y,form,size,lean])=>({
  type:'tree',x,y,form,size,lean,kind:form==='plum'?'medicinalPlum':form,
  age:size>.83?'ancient':size<.56?'young':'mature',footprint:{rx:11*size,ry:6*size}
}));

const stone=['#24213b','#514f6b','#9a97aa'];
// The client and the movement validator both use the same planted rocks.
const outcrops=[
  [3031,438,.56,0],[3134,780,.58,2],[3187,798,.34,5],[3350,831,.61,3],[3332,837,.27,2],
  [3602,810,.48,0],[3312,453,.75,1],[3292,457,.38,3],[3264,309,.65,4],[3411,285,.4,0]
];
export const archiveStones=outcrops.map(([x,y,size,k])=>{
  const {rx,ry}=rockProfile(4,k).footprint;
  return {type:'rock',x,y,footprint:{rx:rx*size,ry:ry*size}};
});

export function archiveRocks(models) {
  return outcrops.map(([x,y,size,k])=>placeRock(models[k],x,y,size));
}
const bark=['#19182a','#332335','#513646','#735057','#b48476','#e5bd98'];
const foliage=['#181e35','#1c3343','#235054','#356869','#5b9380','#98bfa1','#c5daae'];
const lavender=['#302049','#4b3367','#694689','#8b63af','#af85d8','#cca7e9','#ead5fa','#fff2f9'];

function blossom(g,x,y,s,lit) {
  dab(g,x-s*1.9,y-s*1.5,s*3.6,s*2.4,'#a85978');
  for(const [u,v] of [[-1.6,-.4],[0,-1.5],[.7,.2],[-.7,1]]) {
    dab(g,x+s*u,y+s*v,s*1.6,s*1.6,lit?'#fff9e0':'#ffd3ce');
  }
  dab(g,x-s*.3,y,s,s,'#ffbe65');
}

// Each pad carries a dark shelf of leaves, then racemes of different
// lengths. Open flowers spread at the shoulder, tapering to a single bud.
function racemes(g,form,pad,rear,rand) {
  const {x,y,r}=pad,h=r*.4;
  for(let j=0;j<6;j++) {
    const t=j/5*1.56-.78,px=x+t*r,py=y+(.22-t*t*.62+rand()*.43)*h;
    const w=(.31+rand()*.14)*r,d=(.56+rand()*.54)*h;
    const lit=(rear?0:1)+(j<3?1:0);
    ellipse(g,foliage[lit],px,py,w,d);
    ellipse(g,foliage[lit+1],px-.6,py+d*.3,w*.92,d*.74);
    for(let i=0;i<2*w;i++) {
      const dx=rand()*2-1,dy=Math.sqrt(1-dx*dx)*(.2+rand()*.96);
      const u=px+dx*w,v=py+dy*d,shade=lit+Math.floor(rand()*2+dy*1.6);
      dab(g,u,v,3,1.4,foliage[shade]);
      dab(g,u-.6,v+1,1.7,1,foliage[shade+1]);
    }
  }
  const count=Math.ceil(r*.53);
  let bottom=y;
  for(let j=0;j<count;j++) {
    const t=1.94*(j+.12+rand()*.72)/count-.97;
    const px=x+t*r,py=y+h*(rand()*.49-.32*t*t);
    const length=Math.min(py-4,r*(.45+rand()**1.45*1.24));
    const width=1.45+rand()*2.1,drift=(rand()-.56)*3;
    const lit=(rear?0:1)+(t<.15?1:0)+(rand()>.45?1:0);
    bottom=Math.min(bottom,py-length);
    for(let k=0;k<=length;k+=1.5) {
      const f=k/length,u=px+drift*f+Math.sin(j+f*3.4)*.73,v=py-k;
      const s=.48+width*(1-f)*(.64+rand()*.53);
      const light=lit+Math.floor(rand()*1.55+f*1.42);
      dab(g,u-s,v-1,s*2+.7,2.4,lavender[light]);
      dab(g,u-s-.4,v,s*1.52,1.6,lavender[light+1]);
      if(rand()>.24) dab(g,u-s,v+.6,1.36,1,lavender[light+2]);
    }
  }
  // Use the whole curtain when testing whether the hero is obscured.
  pad.y=(y+h*1.6+bottom)*.5;
}

const forms={
  pine:{
    stone,bark,breadth:230,height:152,aspect:.34,needle:true,crown:22,
    shades:['#111b30','#153241','#214958','#2a6266','#40887f','#75aca0','#a8c8af','#ebf2cc'],
    stem:[[0,0,11],[5,17,8],[-2,32,6.6],[4,44,6],[24,53,5],[34,68,4.2],
      [30,81,3.7],[35,92,3],[49,101,2],[56,112,.6]],
    back:[[2,-10,42,-30,42,17],[3,19,36,38,35,21],[5,11,76,-7,77,17],[7,57,94,66,90,14]],
    front:[[3,-8,55,-26,59,21],[4,47,51,63,57,22],[5,49,72,64,68,18],
      [6,13,89,-2,87,19],[8,30,102,16,105,15]]
  },
  plum:{
    stone,bark,breadth:212,height:164,aspect:.51,crown:21,flower:blossom,lift:1.2,
    shades:['#38243b','#65364e','#935577','#b2718b','#dc98a6','#f9bfb5','#ffe3ce','#fffceb'],
    stem:[[0,0,10],[-7,16,7.4],[-4,31,6],[13,41,5.2],[21,56,4.8],[14,74,4],
      [17,85,3.6],[32,97,2.4],[32,109,1.6],[45,119,.4]],
    back:[[2,-7,58,-27,67,18],[3,30,59,50,64,20],[5,0,99,-10,103,17],[7,51,89,67,94,16]],
    front:[[2,-21,40,-43,51,19],[3,31,42,52,47,19],[4,-7,68,-35,80,20],
      [5,39,74,55,67,21],[6,2,85,-11,82,16],[7,12,104,16,115,15]]
  },
  wisteria:{
    stone,bark,breadth:266,height:178,aspect:1.05,crown:25,spray:racemes,
    stem:[[0,0,14],[6,19,11],[-3,36,9],[5,51,7.4],[22,61,6.4],[31,76,5.8],
      [24,93,4.7],[28,106,4],[48,118,3],[58,132,2],[68,138,.55]],
    back:[[2,-22,58,-43,56,22],[3,7,81,-20,82,18],[4,47,69,68,71,22],
      [6,52,104,80,97,22],[7,14,122,-5,122,20]],
    front:[[3,46,46,74,51,23],[4,-16,66,-38,74,25],[5,59,84,89,81,24],
      [6,4,94,-25,100,22],[7,56,113,68,110,20],[8,21,123,13,130,20]]
  }
};

export function archiveGarden() {
  return archiveGroves.map(tree=>({...tree,...layeredTreeSprite(tree,forms[tree.form])}));
}
