import {clamp} from '../../engine/pixels.js';
import {sacredCanopySprite} from './sacred-canopy.js';

// Branch hinges and foliage masks in normalized 1000 × 1000 sprite coordinates.
const profiles={
  'thanh-tam':{
    width:520,height:312,origin:[.55,.947],wind:.85,sway:.86,
    foliage:(r,g,b)=>clamp((g-r-1)/23,0,1)*clamp((g-b+7)/25,0,1),
    clusters:[
      {pivot:[331,185],patches:[[326,103,174,126],[238,229,106,82]],phase:.24,reach:.86},
      {pivot:[535,417],patches:[[467,358,162,88],[589,334,149,100]],phase:2.33,reach:.73},
      {pivot:[703,405],patches:[[725,305,159,121],[875,387,158,96],[843,510,94,71]],phase:4.51,reach:1.13},
      {pivot:[324,649],patches:[[215,556,167,102],[88,650,102,92]],phase:5.66,reach:1.05}
    ]
  },
  'van-diep':{
    width:472,height:355,origin:[.545,.906],wind:1.06,sway:1,
    foliage:(r,g,b)=>clamp((g-b-15)/44,0,1)*clamp((g-r*.55)/29,0,1),
    clusters:[
      {pivot:[401,443],patches:[[218,392,214,145],[117,535,110,142],[296,268,147,118]],phase:.58,reach:1.19},
      {pivot:[506,451],patches:[[434,366,136,121],[521,413,115,109]],phase:2.12,reach:.87},
      {pivot:[665,228],patches:[[688,112,158,132],[565,194,132,100]],phase:3.47,reach:.84},
      {pivot:[787,382],patches:[[805,253,156,153],[911,341,109,127]],phase:4.04,reach:1.02}
    ]
  },
  'ngan-nguyet':{
    width:425,height:359,origin:[.695,.924],wind:.82,sway:1.29,
    foliage:(r,g,b)=>clamp((b-r-5)/23,0,1)*clamp((g-r+2)/23,0,1),
    clusters:[
      {pivot:[382,301],patches:[[178,478,166,225],[83,529,96,237],[229,435,126,233]],phase:.72,reach:1.23},
      {pivot:[575,443],patches:[[426,552,131,193],[299,534,133,172],[532,610,96,115]],phase:1.76,reach:1.08},
      {pivot:[603,279],patches:[[389,155,202,147],[549,148,168,139],[634,246,103,126]],phase:3.13,reach:.84},
      {pivot:[793,369],patches:[[783,281,137,158],[894,426,99,167],[943,470,66,131]],phase:5.82,reach:1.36}
    ]
  }
};

export function sculptedSacredTree(id,image) {
  const profile=profiles[id];
  const {width,height,origin:[u,v]}=profile;
  const left=-width*u,top=-height*v;
  return sacredCanopySprite(image,{width,height,left,top},
    {...profile,sourceWidth:1000,sourceHeight:1000});
}
