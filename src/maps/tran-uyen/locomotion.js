// Per-view trims for the travel atlases. The pivot follows the torso above
// the ground, independent of the reach of a weapon, paw or wing tip.
// Each row: top, bottom, ground, design scale, horizontal cuts, pivot Xs.
const diagonal=[0,256,512,768,1024,1280,1536];
const regular=[0,300,600,890,1180,1490,1774];
const wings=[0,299,588,900,1194,1480,1774];
const poses={
  'huyet-nga':[
    [290,565,545,272,regular,[154,452,742,1026,1315,1617]],
    [25,270,244,264,[0,320,615,906,1187,1472,1774],[157,456,750,1036,1320,1619]],
    [580,873,844,279,regular,[155,453,742,1026,1314,1617]],
    [256,512,496,266,diagonal,[127,383,640,896,1152,1408]],
    [0,256,235,260,diagonal,[132,388,644,900,1156,1412]]
  ],
  'thiet-giap':[
    [304,590,566,308,regular,[147,447,741,1035,1336,1630]],
    [5,300,277,308,[0,300,606,890,1180,1512,1774],[160,457,749,1043,1339,1640]],
    [600,885,865,308,regular,[151,446,743,1036,1335,1630]],
    [768,1024,998,266,diagonal,[130,386,642,898,1154,1410]],
    [512,768,740,266,diagonal,[137,393,649,905,1161,1417]]
  ],
  'do-hon':[
    [290,585,565,306,regular,[158,454,750,1046,1341,1637]],
    [0,285,270,302,regular,[158,454,750,1046,1341,1637]],
    [590,887,863,306,regular,[158,454,750,1046,1341,1637]],
    [256,505,485,254,diagonal,[116,372,628,884,1140,1396]],
    [0,256,237,254,diagonal,[119,375,631,887,1143,1399]]
  ],
  'ma-quan':[
    [288,582,565,270,wings,[151,445,741,1036,1333,1626]],
    [0,286,276,266,wings,[131,422,723,1016,1312,1607]],
    [585,887,862,270,wings,[151,445,741,1036,1333,1626]],
    [765,1024,999,230,diagonal,[127,383,639,895,1151,1407]],
    [508,760,744,230,diagonal,[124,380,636,892,1148,1404]]
  ]
};
export function walkFrame(id,row,col){
  const [top,bottom,ground,size,cuts,pivots]=poses[id][row];
  const atlas=row<3?id:(id==='ma-quan'||id==='do-hon'?'abyss':'beasts');
  return {sheet:atlas+'-walk',size,rect:[cuts[col],top,cuts[col+1]-cuts[col],bottom-top,pivots[col],ground]};
}
