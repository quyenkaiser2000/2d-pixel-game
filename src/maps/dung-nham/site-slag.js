import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';

// The cooled flows break into plates at the rim, with only hairline seams on the walkable ground.
const shelves=[
  [1008,1013,76,29,-.27],[1086,1007,76,22,.14],[1177,1015,91,26,-.18],
  [1286,1044,69,27,.41],[1330,1091,36,64,-.42],[1332,1194,57,32,.48],
  [1221,1266,75,29,-.37],[1141,1282,67,23,.26],[1030,1252,70,27,.19],
  [959,1210,45,53,-.32],[947,1127,46,53,.16],[954,1064,45,34,.43]
];

const vents=[
  {points:[[1002,1034],[1013,1032],[1020,1038],[1030,1036],[1038,1040],[1051,1038]],
    branch:[[1020,1038],[1023,1042],[1029,1044]],offset:.9},
  {points:[[1186,1036],[1195,1039],[1201,1035],[1212,1039],[1221,1037],[1231,1040]],
    branch:[[1201,1035],[1203,1030],[1209,1029]],offset:2.2},
  {points:[[1307,1082],[1309,1092],[1316,1097],[1316,1104],[1324,1107],[1325,1115]],
    branch:[[1316,1097],[1323,1096],[1327,1100]],offset:3.3},
  {points:[[1270,1230],[1263,1232],[1261,1238],[1250,1240],[1244,1237],[1233,1241]],
    branch:[[1250,1240],[1249,1245],[1242,1248]],offset:1.4},
  {points:[[971,1190],[964,1187],[963,1180],[956,1176],[957,1169]],
    branch:[[963,1180],[968,1178],[971,1173]],offset:4.7}
];

function line(g,points,color,width=1) {
  g.beginPath();
  for(const [x,y] of points) g.lineTo(x,y);
  g.strokeStyle=color;
  g.lineWidth=width;
  g.stroke();
}

function paintShelf(g,[x,y,width,height,angle],random) {
  g.save();
  g.translate(x,y);
  g.rotate(angle);
  const rim=[[-.51,0],[-.41,-.24],[-.24,-.43],[-.05,-.38],[.16,-.48],[.37,-.30],
    [.51,-.11],[.43,.19],[.26,.38],[.06,.45],[-.19,.36],[-.37,.29]];
  const points=rim.map(([u,v])=>[
    Math.round(u*width+(random()-.5)*7),
    Math.round(v*height+(random()-.5)*6)
  ]);
  polygon(g,'#372d31ef',points);
  g.save();
  g.beginPath();
  for(const [px,py] of points) g.lineTo(px,py);
  g.closePath();
  g.clip();
  const weathered=randomFrom(x*521+y*193);
  polygon(g,'#71524691',[points[0],points[1],points[2],points[3],[-width*.05,height*.12],points[10]]);
  polygon(g,'#20191e91',[points[8],points[9],points[10],[-width*.08,height*.04],[width*.33,-height*.04]]);
  for(let i=0;i<width*1.4;i++) {
    const px=(weathered()-.5)*width, py=(weathered()-.5)*height;
    g.fillStyle=i%3===0?'#bb87674f':'#211a215e';
    g.fillRect(px,py,.5+weathered()*2,.5);
  }
  g.restore();
  const fold=[[-.45,.01],[-.25,-.16],[-.09,-.19],[.11,-.34],[.30,-.19],[.39,-.01]];
  line(g,fold.map(([u,v])=>[u*width,v*height]),'#85605480');
  line(g,[points[0],points[1],points[2],points[3]],'#a88165a8',.85);
  line(g,[points[6],points[7],points[8],points[9],points[10]],'#211a21db',1.5);
  // Ripples follow the direction of the old lava where the crust cooled in place.
  for(let i=0;i<3;i++) {
    const ax=-width*(.16+random()*.16), bx=width*(.07+random()*.24);
    const y=-height*.11+i*3.1, step=(bx-ax)/3;
    line(g,[[ax,y+1],[ax+step,y-2],[bx-step,y-3],[bx,y-1]],
      i%2?'#241b2094':'#9a77634f');
  }
  for(let i=0;i<18;i++) {
    const px=(random()-.5)*width*.69, py=(random()-.5)*height*.49;
    pixel(g,px,py,random()>.78?3:1,1,i%3?'#78604d64':'#211a21a8');
  }
  g.restore();
}

function bakeFloor(site) {
  const x=Math.min(...site.polygon.map(([x])=>x)), y=Math.min(...site.polygon.map(([,y])=>y));
  const width=Math.max(...site.polygon.map(([x])=>x))-x+1;
  const height=Math.max(...site.polygon.map(([,y])=>y))-y+1;
  const layer=canvas(width*2,height*2), g=layer.getContext('2d'), random=randomFrom(36815);
  g.scale(2,2);
  g.translate(-x,-y);
  for(const [px,py,w,h] of shelves) {
    for(let i=0;i<5;i++) {
      const chipX=px+(random()-.5)*w*1.65, chipY=py+(random()-.5)*h*1.45;
      const size=2+random()*5;
      polygon(g,'#2c212786',[[chipX-size,chipY],[chipX,chipY-2],[chipX+size,chipY],
        [chipX+size*.45,chipY+1]]);
      pixel(g,chipX-2,chipY-1,4,1,'#8d6a4b86');
    }
  }
  for(const shelf of shelves) paintShelf(g,shelf,random);
  for(const {points,branch} of vents) {
    line(g,points,'#241a20c9',3);
    line(g,branch,'#392229c9',2);
    line(g,points,'#884833a8',1);
  }
  return {layer,x,y,width,height};
}

function makeGlow() {
  const sprite=canvas(48,48), g=sprite.getContext('2d');
  const gradient=g.createRadialGradient(24,24,0,24,24,24);
  gradient.addColorStop(0,'#e4582858');
  gradient.addColorStop(.45,'#db51272f');
  gradient.addColorStop(1,'#db512700');
  ellipse(g,gradient,24,24,24,24);
  return sprite;
}

function paintProp(g,{rx,ry,height,seed,feature}) {
  const random=randomFrom(seed);
  const h=height, w=rx;
  const base=ry*.76;
  const point=(x,y)=>[Math.round(x*w),Math.round(y*h)];
  const shape=points=>points.map(([x,y])=>point(x,y));
  const shell=[[-.96,-.16],[-.78,-.39],[-.67,-.45],[-.59,-.68],[-.42,-.76],[-.27,-.91],
    [-.12,-.86],[-.06,-.69],[.06,-.72],[.20,-.98],[.36,-.88],[.53,-.83],[.65,-.55],
    [.80,-.42],[.99,-.12],[.86,.04],[.43,base/h],[-.40,base/h],[-.79,.11]];
  const contour=shape(shell);
  g.save();
  if(seed%2===0) g.scale(-1,1);
  polygon(g,'#211a20',contour);
  polygon(g,'#58413b',shape([[-.96,-.16],[-.78,-.39],[-.59,-.68],[-.42,-.76],[-.27,-.91],
    [-.12,-.86],[-.06,-.69],[-.23,-.57],[-.19,-.36],[-.39,-.23],[-.79,.04]]));
  polygon(g,'#765747',shape([[-.59,-.68],[-.42,-.76],[-.27,-.91],[-.12,-.86],[-.28,-.69],[-.42,-.65],
    [-.53,-.47],[-.71,-.37]]));
  polygon(g,'#392c30',shape([[-.27,-.56],[-.06,-.69],[.06,-.72],[.16,-.62],[.20,-.41],[.36,-.31],
    [.48,-.11],[.21,base*.78/h],[-.36,base*.89/h],[-.47,-.11],[-.30,-.27]]));
  polygon(g,'#5f483e',shape([[.08,-.73],[.20,-.98],[.36,-.88],[.53,-.83],[.65,-.55],[.51,-.43],
    [.28,-.47],[.21,-.64]]));
  polygon(g,'#806050',shape([[.15,-.86],[.20,-.98],[.36,-.88],[.53,-.83],[.43,-.76],[.27,-.80]]));
  polygon(g,'#443338',shape([[.53,-.56],[.65,-.55],[.80,-.42],[.99,-.12],[.86,.04],[.43,base/h],
    [.48,-.11],[.36,-.31],[.42,-.44]]));
  polygon(g,'#553e38',shape([[-.93,-.16],[-.71,-.24],[-.49,-.21],[-.57,-.13],[-.54,.03],[-.40,base/h],
    [-.79,.11]]));

  g.save();
  g.beginPath();
  for(const [x,y] of contour) g.lineTo(x,y);
  g.closePath();
  g.clip();
  for(let i=0;i<(feature?65:31);i++) {
    const x=(random()-.5)*w*2, y=-random()*h;
    const length=(2+random()*5)*(feature?1.5:1);
    detailLine(g,x,y,x+length,y-length*.24,i%3?'#2a202578':'#ba8d606e');
  }
  g.restore();

  const fractures=[
    shape([[-.12,-.67],[-.19,-.53],[-.07,-.42],[-.11,-.31],[.02,-.24],[.01,-.12]]),
    shape([[-.11,-.31],[-.25,-.29],[-.36,-.19],[-.55,-.13]]),
    shape([[.20,-.71],[.31,-.58],[.27,-.48],[.40,-.38],[.45,-.27]])
  ];
  for(const crack of fractures) {
    line(g,crack,'#21191d',feature?3.5:2);
    if(feature || seed%3===0) line(g,crack,feature?'#bd562fab':'#9d432e82',1);
  }
  if(feature) {
    const embers=shape([[-.11,-.31],[.04,-.23],[.30,-.48],[-.22,-.27]]);
    for(const [x,y] of embers) pixel(g,x,y,2,1,'#e68b53');
  }
  g.restore();
}

export function createSlagSite(site,props) {
  const floor=bakeFloor(site);
  const glow=makeGlow();
  const random=randomFrom(60251);
  const feature=props.find(prop=>prop.feature);
  const heat=vents.map(vent=>({...vent,source:vent.points[2]}));
  if(feature) {
    const x=feature.x, y=feature.y+5;
    heat.push({source:[x,y],points:[[x-13,y],[x-6,y-3],[x,y],[x+7,y-2],[x+16,y-1]],offset:2.85});
  }
  const sparks=heat.flatMap(({source:[x,y]})=>Array.from({length:3},()=>({
    x:x+(random()-.5)*18,y:y+(random()-.5)*6,offset:random(),speed:.22+random()*.27,
    lift:10+random()*22,drift:(random()-.4)*17,tint:random()>.6?'#ed9a5d':'#c15d3b'
  })));

  return {
    drawFloor(g,time,reduced) {
      const t=reduced?0:time;
      g.drawImage(floor.layer,floor.x,floor.y,floor.width,floor.height);
      g.save();
      const opacity=g.globalAlpha;
      for (const {points,source:[x,y],offset} of heat) {
        const pulse=.56+.24*Math.sin(t*1.45+offset)+.09*Math.sin(t*3.8+offset);
        g.globalAlpha=opacity*pulse;
        g.drawImage(glow,x-31,y-13,62,26);
        line(g,points,'#e27c46',1);
        const [ax,ay]=points[1], [bx,by]=points[2];
        detailLine(g,ax,ay,bx,by,'#ffae6c',1);
      }
      if (!reduced) {
        for (const {x,y,offset,speed,lift,drift,tint} of sparks) {
          const age=(t*speed+offset)%1;
          if(age>.52) continue;
          const progress=age/.52;
          g.globalAlpha=opacity*Math.sin(Math.PI*progress)*(.74-progress*.28);
          pixel(g,x+progress*drift+Math.sin(progress*3)*4,y-lift*progress,1,progress<.3?2:1,tint);
        }
      }
      g.restore();
    },
    paintProp
  };
}
