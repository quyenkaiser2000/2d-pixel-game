import {canvas,pixel} from '../engine/pixels.js';

// Offsets measured on the 64 x 48 source cells in idle, walk, attack, down order.
// Despawn columns 2–5 of the last row contain only scattered debris.
const mouse=[
  [0,0,0,0],[0,0,-1,0],[0,0,-2,-1],[0,1,-1,-1],[0,0,0,0],[0,0,1,1],
  [-1,0,-2,0],[1,-1,-3,-2],[1,-3,-4,-3],[1,-1,-1,-1],[-1,1,1,1],[-1,0,0,0],
  [-2,-1,0,0],[-3,2,-2,1],[-6,3,-4,2],[5,0,-3,-3],[3,2,-1,0],[0,2,1,1],
  [-3,3,-2,1],[-2,4,-1,0]
];
const silk=[
  [0,0],[0,0],[0,0],[0,0],[0,0],[0,0],
  [0,0],[0,0],[1,0],[0,1],[0,1],[-1,0],
  [0,1],[-1,2],[-1,3],[3,-1],[-2,1],[0,0],
  [-2,1],[-2,1]
];
const boar=[
  [0,0,0,0],[0,0,0,1],[0,-1,0,0],[0,-1,1,0],[0,0,0,0],[0,0,-1,0],
  [0,0,0,0],[0,-1,0,-1],[0,-1,1,-1],[0,0,1,0],[0,-1,0,0],[0,-1,0,-1],
  [-1,0,-1,1],[-2,1,-3,3],[-2,1,-4,4],[3,0,3,2],[1,1,2,2],[0,1,0,1],
  [1,2,0,4],[-1,10,1,4]
];

const colors={
  k:'#192435',d:'#2e4663',b:'#507fa1',i:'#75bfd7',c:'#a0eef5',s:'#d9f8ff',w:'#fffefa',
  m:'#52447b',p:'#9284c3',v:'#cebff0',r:'#ff7143',o:'#ffe1a0',h:'#965b4a',g:'#d1ab72'
};

function stamp(g,x,y,rows) {
  rows.forEach((line,v)=>{
    for(let u=0;u<line.length;u++) {
      const color=colors[line[u]];
      if(color) pixel(g,x+u,y+v,1,1,color);
    }
  });
}

function whiteTail(g,[ex,ey,tip,root]) {
  // The downy plume curves around the original tail. Its tip and base travel
  // independently when the animal coils low and springs forward.
  const plume=[
    '.........kkk',
    '.......kkwwk',
    '.....kkwwsk',
    '...kkwwwsik',
    '..kwwwssik',
    '.kwwcssik',
    '.kwscsik',
    'kwswsibk',
    'kwswcsdk',
    'ksccssbk..k',
    'ksscsiskkkwk',
    '.kswcsiwwsk',
    '.kdsscisssik...kd',
    '..kbcscccswskkksid',
    '...kibisssscsssbdk',
    '....kkbbicccibddk',
    '......kkkddddkkk',
    '.........kkkk'
  ];
  for(let x=0;x<18;x++) {
    const lift=Math.round(tip+(root-tip)*Math.max(0,(x-7)/10));
    for(let y=0;y<plume.length;y++) {
      const color=colors[plume[y][x]];
      if(color) pixel(g,2+x,20+y+lift,1,1,color);
    }
  }
  stamp(g,21+Math.round(ex*.4),19+Math.round(ey*.5),[
    '......ss...cc','...ccswccssi','..swssbiib','csibbid','..ib'
  ]);
  stamp(g,29+ex,14+ey,[
    '.kk','..kskk','..kwsckk','..kwscsck','.kssivssik',
    '..kicpvvsb','...ksivpib','...kbcbibk','....kbibk','....kddsc','.....kswsk','....kssib'
  ]);
}

function cocoon(g,[x,y],frame) {
  stamp(g,16+x,16+y,[
    '.........kkkkkk',
    '......kkksswwwskk',
    '....kkswwwwwwcssikk',
    '...kswwwssccssswwcpk',
    '..kwswwciswwwsscssvbk',
    '.kswswciwwssccccssipk',
    '.kwcsciwsssciivvvscibk',
    'ksccbiwssccipvsssscibk',
    'kscibssccipvswwccscipk',
    'kicpbcipvsswscipvvibmk',
    'kibvppvsssccipvsscibmk',
    '.kpvvswwscipvswscibdmk',
    '.kmvsssciivswsccibmpk',
    '..kmpciivssccibbpmvk',
    '...kmpvvccibbpmvvpk',
    '....kkpbbppmvvpmmk',
    '......kkmmmppmmkk',
    '........kkkkkkk'
  ]);
  stamp(g,37+x,21+y,['.kk','kcck','ksibk','kiibk','kcbk','kibk','.kdk']);
  stamp(g,42+x,26+y,['kkk','kwc','kik']);
  if(frame>=18) stamp(g,25+x,17+y,['d','.b','.d','..k','.dk','.k','k','dk','.k','..d']);
}

function tusks(g,[mx,my,hx,hy],frame) {
  stamp(g,14+mx,5+my,[
    '............kk.....kk',
    '........k...kck..k.kik..kk',
    '.......kck..ksckkckkwckkiik',
    '....kk.kick.kswcsskiscisbk',
    '....kskkbsikcsiwssccisbddk',
    '.kk.kcsicsscswsicibbibdk',
    '.kskkbswsiccsibibddbbk',
    '..kscibiccibbdbddk..k',
    'kkkcsicbibbdk.dk',
    'kswscibiibdk',
    '.kbciibdk..k',
    '..kibdk',
    '..kdk'
  ]);
  if(frame===19) return;
  stamp(g,56+hx,17+hy,[
    '...kk','..kwk','..ksk','..ksk','.ksik','.kcbk','.kibk','kbbk','kdk'
  ]);
  stamp(g,44+hx,21+hy,['kkkk','.kro','.krk']);
  stamp(g,44+hx,21+hy+4,[
    '...........kk','..........ksk','.........kswk','..kk....kswik',
    '.kgkkkkkswwbk','kggbsswwwwik','.khgissssibk','..khgbcibbk','...kkddddk','.....kkkk'
  ]);
}

const species={
  'bach-vi-thu':{paint:whiteTail,poses:mouse},
  'bang-tam':{paint:cocoon,poses:silk},
  'han-son-tru':{paint:tusks,poses:boar}
};
const layers=new WeakMap();
export function drawWildDetails(ctx,campId,row,column) {
  const frame=row*6+column;
  const pose=species[campId]?.poses?.[frame];
  if(!pose) return;
  // Rasterize once per pose and reuse across spawns and facing directions.
  let image=layers.get(pose);
  if(!image) {
    image=canvas(64,48);
    species[campId].paint(image.getContext('2d'),pose,frame);
    layers.set(pose,image);
  }
  ctx.drawImage(image,-32,-38);
}
