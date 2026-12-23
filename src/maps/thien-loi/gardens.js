// Each row is a deliberately placed group, ordered from the back of the
// grove towards the path. Negative sizes mirror the crown towards the view.
export function plantGardens(add){
  function group(kind,points){
    for(const [x,y,size] of points){
      const w=Math.abs(size);
      add(kind,x,y,w,w*(kind==='peak'?.32:kind==='gem'?.28:.16),size<0);
    }
  }
  // Entrance avenue, ruined wings and the steps of the inner gate.
  for(const side of [-1,1]){
    function pair(kind,x,y,w){group(kind,[[4200+side*x,y,-side*w]]);}
    pair('pine',434,5756,144);
    pair('pine',392,5820,201);
    pair('pine',362,5952,125);
    pair('pine',492,4480,196);
    pair('pine',612,4550,168);
    pair('dead',458,4616,125);
    pair('pine',510,5008,164);
    pair('pine',376,5072,210);
    pair('pine',418,1576,154);
    pair('pine',391,1648,129);
    pair('pine',365,1904,160);
    // Exposed quartz ridges frame the arena while leaving its six exits open.
    for(const [dx,y,w] of [[508,2752,195],[632,2844,161],[479,2828,111],[696,2942,92]]){
      pair('peak',dx,y,w);
      pair('gem',dx-48,y+18,51);
    }
  }
  // Leave the platform and its five courses bare. A broken basalt ridge
  // catches the lightning just outside the side landings.
  group('peak',[[3380,644,184],[3412,708,93],[5010,542,-156],[5108,691,-208],[5042,854,119]]);
  group('gem',[[3426,663,54],[5014,581,-47],[5074,727,-62]]);
  // The western escarpment bends around the fork and opens onto the chains.
  group('pine',[[1000,4224,-173],[1152,4272,241],[958,4368,-203],[1296,4360,162],
    [808,4456,150],[1480,4416,-224],[1288,4496,136],[904,4600,-224],[1096,4664,202],
    [1272,4720,-163],[1432,4752,223],[1592,4776,-129],[2136,4104,212],[2304,4064,-152],
    [2024,4176,-140],[2504,4016,204],[2368,4424,-244],[2552,4496,177],[2232,4480,136]]);
  group('dead',[[1512,4544,-130],[2096,4712,185],[1912,4752,-116]]);
  // Three veins of different scale. The large western spire catches the bolt.
  group('peak',[[966,2624,-201],[1168,2712,150],[1096,2856,238],[888,2800,-156],
    [796,2920,113],[648,3136,-227],[832,3192,195],[984,3264,-150],[712,3264,120],
    [1040,3408,208],[1632,2464,-212],[1752,2584,148],[1536,2672,176],[1688,2800,-245],
    [1512,2856,115],[1808,2864,-121],[1656,3248,-179],[1504,3336,205],[1712,3376,110]]);
  group('gem',[[997,2864,89],[1168,2872,-77],[840,2944,62],[618,3280,91],[1112,3424,76],
    [1560,2864,56],[1752,2824,92],[1440,3352,-77],[1656,3392,68]]);
  group('dead',[[744,2816,168],[904,3400,-170],[1832,2720,-164]]);
  // Temple gardens share the same axis as the hall they belong to.
  for(const side of [-1,1]){
    for(const [x,y,kind] of [[2096,1480,'pine'],[6296,1480,'maple']]){
      for(const [dx,dy,w] of [[524,-228,161],[488,-152,211],[554,-76,187],[470,-5,133]])
        group(kind,[[x+side*dx,y+dy,-side*w]]);
    }
  }
  // The lake has a continuous flowering bank, with a gap at the outlet.
  group('maple',[[7112,2600,-202],[7248,2640,148],[7016,2720,158],[7376,2656,-220],
    [7552,2728,196],[7664,2840,-172],[7768,2968,213],[7696,3088,137],[7640,3232,-152],
    [6512,2744,176],[6680,2816,-225],[6544,2864,123],[6448,3344,-205],[6624,3416,241],
    [6792,3488,-169],[6504,3536,143],[7192,3416,159],[7224,3560,-133]]);
  group('maple',[[5912,4504,167],[6024,4576,-193],[6280,4312,176],[6424,4288,-134],[6776,4304,193],[7064,4504,177],[7184,4560,-227],[7312,4616,154],[5984,4880,203],[6152,4952,-154],[7064,4840,-225],[7240,4880,150],
    [7144,4984,-155]]);
}
