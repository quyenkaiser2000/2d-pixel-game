import {canvas,pixel,polygon,randomFrom} from '../engine/pixels.js';

export function coniferArt(seed, snowy, sceneryScale, foliage) {
  const art = canvas(98*sceneryScale, 130*sceneryScale);
  const g = art.getContext('2d');
  g.scale(sceneryScale,sceneryScale);
  const rnd = randomFrom(seed);
  const lean = (rnd()-.5)*13;
  const breadth = .83 + rnd()*.28;
  const crown = 95 + rnd()*18;
  const green = foliage?.colors ?? (seed % 3 === 0
    ? ['#1c343d','#2c4a50','#3b625e','#547371']
    : ['#192e3d','#294650','#3b5c63','#54737a']);

  polygon(g,'#384348',[[42,124],[44,102],[45,27],[50,26],[52,98],[55,125],[50,126],[47,123]]);
  polygon(g,'#626760',[[46,119],[46,91],[48,72],[49,105],[49,124],[46,125]]);
  for (let i=0;i<20;i++) {
    const y=101+rnd()*24, x=44+rnd()*9;
    pixel(g,x,y,1,2+rnd()*5,i%3===0?'#8d8d7e':'#454b4c');
  }

  function branch(mid, y, span, sign, front) {
    const reach = span*(.67+rnd()*.39);
    const tip = 5+rnd()*5, lower = 14+rnd()*6, rag = rnd()*3;
    const shape = (color, points) => polygon(g,color,points.map(([x,z])=>[mid+x*sign,y+z]));
    shape(green[0], [[-4,-8],[6,0],[reach*.59,tip-4],[reach,tip+2],[reach-2,tip+4],
      [reach*.82,tip+3+rag],[reach*.85,lower-1],[reach*.69,lower-3],[reach*.68,lower+2],
      [reach*.52,lower],[reach*.44,lower+4],[reach*.37,lower-1],[reach*.14,lower+4],[-5,lower-2]]);
    shape(front ? green[2] : green[1], [[-3,-5],[6,1],[reach*.59,tip-2],[reach-1,tip+2],
      [reach*.54,tip+5],[reach*.45,lower],[reach*.3,lower-2],[reach*.13,lower+1],[-4,lower-4]]);
    const starts = [0,.24,.54,.76];
    for (let i=0;i<starts.length;i++) {
      if (i>0 && rnd()<.21) continue;
      const x = reach*starts[i], w = Math.max(3,reach*(.17+rnd()*.22));
      const z = x/reach*tip + (i===0 ? -2 : rnd()*4-1);
      const cap = 2+rnd()*4, drop = 1+rnd()*3.5;
      if (!snowy) {
        if (foliage) {
          shape(front?green[3]:foliage.light,[[x-1,z],[x+w*.3,z-cap*.48],[x+w*.83,z-.8],
            [x+w,z+1],[x+w*.65,z+2],[x+w*.27,z+1],[x-1,z+2]]);
        }
        continue;
      }
      const lighter = front ? '#f1f3ed' : '#d7e4e9';
      shape('#8ba6bb',[[x-1,z],[x+w*.3,z-cap],[x+w*.83,z-cap+1],[x+w+2,z+1],
        [x+w*.8,z+3],[x+w*.62,z+drop+3],[x+w*.4,z+2],[x+w*.12,z+drop+2],[x-2,z+2]]);
      shape(lighter,[[x-1,z],[x+w*.3,z-cap],[x+w*.83,z-cap+1],[x+w,z+1],
        [x+w*.66,z+1],[x+w*.46,z+3],[x+w*.29,z+1],[x+w*.14,z+3],[x-1,z+2]]);
      if (front && i<3) shape('#fcfaf0',[[x+1,z-1],[x+w*.3,z-cap],[x+w*.71,z-cap+1],[x+w*.5,z],[x+2,z+1]]);
    }
    for (let i=0;i<8;i++) {
      const x=rnd()*reach*.82, yOffset=tip+3+rnd()*4-x/reach*3;
      pixel(g,mid+x*sign,y+yOffset,1+rnd()*2,1,i%3===0?green[3]:green[1]);
    }
  }

  for (let level=7;level>=0;level--) {
    const t=level/7;
    const y=12 + t*crown*.76 + (rnd()-.5)*4;
    const mid=49 + lean*(1-t);
    const spread=(8+t*31)*breadth;
    branch(mid,y,spread,-1,false);
    branch(mid,y+2-rnd()*6,spread,1,false);
    if (level>0 && rnd()<.84) branch(mid+2,y+5,spread*.61,rnd()<.43?-1:1,true);
  }
  const tip=49+lean;
  polygon(g,foliage?green[2]:'#2a464f',[[tip,2],[tip+3,10],[tip+7,20],[tip+3,18],[tip-5,22],[tip-3,14]]);
  if (snowy) polygon(g,'#e7eeed',[[tip,2],[tip+2,9],[tip+3,12],[tip-1,11],[tip-4,16],[tip-2,8]]);
  return art;
}
