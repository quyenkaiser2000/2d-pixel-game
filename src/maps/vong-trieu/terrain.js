import {canvas,ellipse,pixel,polygon,randomFrom,detailLine} from '../../engine/pixels.js';
import {bank,buildings,frontagePaths,mapWidth,mapHeight,pavedStreets,quay,riverbed,square,stairs} from './layout.js';

export function terrainNoise(x,y) {
  return Math.sin(x*.074+y*.09)*.4+Math.sin(y*.168-x*.119)*.24+Math.sin(x*.3+y*.22)*.14;
}

const hash=(x,y)=>{let h=(x*374761393+y*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;};

const trace=(ctx,points)=>{
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for(const point of points.slice(1)) ctx.lineTo(...point);
};

const cobbles=['#465165','#4a5466','#50586a','#434e61','#485468'];
const marketBlocks=[
  [[305,372],[548,372],[548,662],[305,662]],
  [[940,372],[1183,372],[1183,662],[940,662]]
];

function pavedGround(ctx,scenery) {
  const height=704;
  const mask=canvas(mapWidth,height),m=mask.getContext('2d');
  const stone=canvas(mapWidth,height),g=stone.getContext('2d');
  const paths=[
    ...frontagePaths.map(points=>[points,43]),
    ...pavedStreets.map(points=>[points,104]),
    [quay.map(([x,y])=>[x,y-17]),30]
  ];
  const aprons=scenery.filter(({kind,y})=>y<655&&['house','forge','watch','stallRed','stallBlue'].includes(kind));
  m.lineJoin='bevel';
  m.lineCap='butt';
  for(const [points,width] of paths) {
    trace(m,points);
    m.lineWidth=width;
    m.stroke();
  }
  // Chợ hai bên lát kín thành một khối, không còn ô cỏ lọt thỏm giữa các lối.
  for(const block of marketBlocks) polygon(m,'#000',block);
  ellipse(m,'#000',square.x,square.y,square.rx+6,square.ry+6);
  for(const {x,y,w,kind} of aprons){
    const broad=w*(kind==='watch'?.47:.44),step=kind==='watch'?12:10;
    polygon(m,'#000',[[x-broad,y-13],[x+broad,y-13],[x+broad,y+3],
      [x+broad*.79,y+step],[x-broad*.81,y+step],[x-broad,y+3]]);
  }

  // One slab pattern spans every street, threshold and shop apron.
  g.fillStyle='#293547';
  g.fillRect(0,0,mapWidth,height);
  tiled(g,0,0,mapWidth,height,cobbles,4109,34,18);
  // Bo tròn góc, lấp khe nhỏ: làm mờ rồi cắt ngưỡng.
  const soft=canvas(mapWidth,height),sg=soft.getContext('2d');
  sg.filter='blur(5px)';
  sg.drawImage(mask,0,0);
  sg.filter='none';
  const md=sg.getImageData(0,0,mapWidth,height),a=md.data;
  for(let i=3;i<a.length;i+=4) a[i]=a[i]>110?255:0;
  sg.putImageData(md,0,0);
  g.globalCompositeOperation='destination-in';
  g.drawImage(soft,0,0);
  g.globalCompositeOperation='source-over';
  // Bó vỉa: mép trên sáng, mép dưới đổ bóng xuống cỏ; cỏ lấn nhẹ lên mép đá.
  const edge=g.getImageData(0,0,mapWidth,height),e=edge.data;
  const inMask=(x,y)=>x>=0&&y>=0&&x<mapWidth&&y<height&&a[(y*mapWidth+x)*4+3]>0;
  const shade=ctx.getImageData(0,0,mapWidth,height),sd=shade.data;
  for(let y=1;y<height-1;y++) for(let x=1;x<mapWidth-1;x++){
    const i=(y*mapWidth+x)*4, inside=a[i+3]>0;
    if(inside){
      const up=!inMask(x,y-2)||!inMask(x,y-1), down=!inMask(x,y+1)||!inMask(x,y+2);
      const side=!inMask(x-1,y)||!inMask(x+1,y)||!inMask(x-2,y)||!inMask(x+2,y);
      if(up||down||side){
        const light=up&&!down;
        const c=light?[146,150,152]:down?[42,52,66]:[96,102,112];
        e[i]=c[0];e[i+1]=c[1];e[i+2]=c[2];
      }
    } else if(inMask(x,y-1)||inMask(x,y-2)||inMask(x,y-3)) {
      sd[i]*=.62;sd[i+1]*=.64;sd[i+2]*=.7;
    }
  }
  ctx.putImageData(shade,0,0);
  g.putImageData(edge,0,0);
  ctx.drawImage(stone,0,0);
  const random=randomFrom(5150);
  for(let n=0;n<900;n++){
    const x=Math.floor(random()*mapWidth),y=Math.floor(random()*height);
    if(!inMask(x,y) || inMask(x,y-4)&&inMask(x,y+4)&&inMask(x-4,y)&&inMask(x+4,y)) continue;
    for(let b=0;b<4;b++) detailLine(ctx,x+b-2,y+1,x+b-2+(random()-.5)*3,y-2-random()*3,b%2?'#3f5d4a':'#5a7a5c');
  }
}

function gardens(ctx,random) {
  const groups=[
    [159,231,83,69],[338,189,61,52],[518,185,55,55],
    [969,185,54,57],[1161,192,61,65],[1353,243,87,77],
    [235,388,83,71],[1240,387,78,66],[284,577,65,69],[1227,582,70,62]
  ];
  for(const [x,y,rx,ry] of groups){
    const patches=[];
    for(let i=0;i<17;i++){
      const angle=random()*Math.PI*2,dist=Math.sqrt(random());
      const px=x+Math.cos(angle)*rx*dist,py=y+Math.sin(angle)*ry*dist;
      patches.push([px,py,14+random()*33,8+random()*20]);
    }
    for(const [a,b,w,h] of patches) ellipse(ctx,'#4763542b',a,b,w,h);
    for(let i=0;i<126;i++){
      const angle=random()*Math.PI*2,dist=Math.sqrt(random());
      const a=x+Math.cos(angle)*rx*dist,b=y+Math.sin(angle)*ry*dist;
      pixel(ctx,a,b,1+random()*5,1+random()*2,['#73816552','#263e3977','#506b566a','#93896949'][i%4]);
      if(i%11===0){
        pixel(ctx,a,b-2,1,3,'#657d60');
        pixel(ctx,a-2,b-3,2,1,i%4===0?'#9d8363':'#5e6d5b');
      }
    }
  }
}

function gateContacts(ctx) {
  const [gate]=buildings;
  const {x,y,w}=gate;
  const random=randomFrom(7838);
  for(const side of [-1,1]){
    const point=(u,v)=>[x+u*side,y+v];
    polygon(ctx,'#222b3a9a',[
      point(w*.142,-9),point(w*.48,-18),point(w*.507,-4),point(w*.50,0),
      point(w*.372,1),point(w*.354,5),point(w*.233,4),point(w*.176,8),point(w*.147,6)
    ]);
    for(let i=0;i<65;i++){
      const a=w*(.182+random()*.33),v=-7+random()*17;
      const [px,py]=point(a,v);
      pixel(ctx,px,py,1+random()*5,1+random(),'#61647065');
    }
    const [a,b]=point(w*.23,0),[c,d]=point(w*.458,-1);
    detailLine(ctx,a,b,c,d,'#1f273279');
  }
}

function worldTexture(ctx) {
  const image=ctx.createImageData(mapWidth,mapHeight);
  for(let y=0;y<mapHeight;y++) for(let x=0;x<mapWidth;x++){
    const i=(y*mapWidth+x)*4;
    const n=terrainNoise(x,y)*10;
    const chip=(((Math.imul(x,6389)^Math.imul(y,3347)^Math.imul(x*y,37))>>>7)&7)-3;
    const c=Math.sin(y*.029+Math.sin(x*.016)*2)*4;
    image.data[i]=19+n*.36+chip*.45+c;
    image.data[i+1]=37+n*.61+chip*.62+c;
    image.data[i+2]=54+n*.78+chip*.79+c*1.2;
    image.data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
}

function tiled(ctx,x0,y0,w,h,colors,seed,size=35,depth=18) {
  const random=randomFrom(seed);
  const xStart=Math.floor(x0/size)*size-size;
  const yStart=Math.floor(y0/depth)*depth;
  for(let y=yStart;y<y0+h;y+=depth){
    const shift=(Math.floor(y/depth)%2)*Math.round(size/2);
    for(let x=xStart-shift;x<x0+w;x+=size) {
      const i=Math.floor(hash(Math.floor((x+shift)/size),Math.floor(y/depth))*colors.length);
      pixel(ctx,x,y,size-1,depth-1,colors[i]);
      pixel(ctx,x+1,y,size-3,1,'#bcc0bc2c');
      pixel(ctx,x+1,y+depth-2,size-3,1,'#141e2c6f');
      for(let k=0;k<4;k++){
        pixel(ctx,x+2+random()*(size-5),y+2+random()*(depth-5),1+random()*4,1,k%2?'#1a253454':'#ddd3b730');
      }
      if(random()<.18) {
        const px=x+size*.56,py=y+depth*.49;
        detailLine(ctx,px,py,px+7,py+2,'#202c3a74');
        detailLine(ctx,px+7,py+2,px+10,py+6,'#202c3a74');
      }
    }
  }
}

function townBank(ctx,random,scenery) {
  polygon(ctx,'#111d2d',bank.map(([x,y])=>[x+2,y+28]));
  polygon(ctx,'#283848',bank.map(([x,y])=>[x,y+16]));
  polygon(ctx,'#444b54',bank.map(([x,y])=>[x,y+7]));
  polygon(ctx,'#33443f',bank);
  ctx.save();
  ctx.clip();
  for(let i=0;i<3200;i++){
    const x=49+random()*1424,y=44+random()*671;
    const patch=Math.sin(x*.021+y*.012)*Math.sin(x*.008-y*.019);
    const chips=['#51615466','#63705a45','#26323d6f','#92917a34'];
    pixel(ctx,x,y,1+random()*(patch>.3?10:5),1+random()*2,chips[i%4]);
  }
  for(let i=0;i<74;i++){
    const x=55+random()*1390,y=59+random()*644;
    for(let a=0;a<7;a++){
      const u=x+(random()-.5)*29,v=y+(random()-.5)*17;
      pixel(ctx,u,v,3+random()*7,2+random()*5,a%2?'#455749':'#35483f');
      if(a%3===0) {
        pixel(ctx,u+2,v,1,5,'#687158');
        pixel(ctx,u+3,v-1,2,2,'#948067');
      }
    }
  }

  gardens(ctx,random);
  // cụm cỏ có khối dưới ánh trăng, thay cho nền tối trơn
  const tufts=['#2c4a3e','#3d6150','#5f846a'], grass=randomFrom(88123);
  for(let n=0;n<1500;n++){
    const x=60+grass()*1390,y=60+grass()*600;
    ellipse(ctx,'#14222a55',x,y+1,6,2);
    const blades=5+Math.floor(grass()*4);
    for(let b=0;b<blades;b++){
      const bx=x+(b-blades/2)*1.3,lean=(b-blades/2)*1.4+(grass()-.5)*2,hgt=3+grass()*5;
      detailLine(ctx,bx,y,bx+lean,y-hgt,tufts[b%2]);
      pixel(ctx,bx+lean,y-hgt,1,1,tufts[2]);
    }
    if(n%23===0){
      const fx=x+5,fy=y-3,petal=n%2?'#c9d4e8':'#e8d3a2';
      pixel(ctx,fx,fy,1,3,'#2e4a3c');pixel(ctx,fx-1,fy-1,3,1,petal);pixel(ctx,fx,fy-2,1,3,petal);
    }
    if(n%31===0){ellipse(ctx,'#1b2a3088',x+9,y+2,4,1.5);ellipse(ctx,'#5e6a70',x+9,y,3.4,2);ellipse(ctx,'#8a969a',x+8,y-.6,1.8,1);}
  }
  pavedGround(ctx,scenery);
  ctx.restore();
  for(let i=0;i<bank.length;i++){
    const [ax,ay]=bank[i],[bx,by]=bank[(i+1)%bank.length];
    if(ay>=642 && by>=642) continue;
    const count=Math.ceil(Math.hypot(bx-ax,by-ay)/13);
    for(let n=0;n<count;n++){
      const a=n/count,x=ax+(bx-ax)*a,y=ay+(by-ay)*a;
      pixel(ctx,x,y,11+(n%3),4,n%3?'#59606a':'#6b6d6a');
      pixel(ctx,x+2,y+4,9,2,'#333e50');
    }
  }
}

function townSquare(ctx) {
  const {x,y,rx,ry}=square;
  const left=Math.floor(x-rx-8),top=Math.floor(y-ry-8),w=Math.ceil(rx*2)+17,h=Math.ceil(ry*2)+17;
  const art=canvas(w,h),g=art.getContext('2d'),img=g.createImageData(w,h),d=img.data;
  const light=['#525a6a','#59606e','#5e6472','#555c6b','#61667a'].map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));
  const bands=[[.94,.985,'rim'],[.655,.705,'inlay'],[.395,.425,'inlay']];
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){
    const px=left+i+.5,py=top+j+.5,dx=(px-x)/rx,dy=(py-y)/ry,r=Math.hypot(dx,dy);
    if(r>1.02) continue;
    const ang=Math.atan2(dy,dx);
    let c;
    const band=bands.find(([a,b])=>r>=a&&r<=b);
    if(band){
      const [a,b,type]=band, seg=Math.floor(ang*(type==='rim'?38:r*44)/Math.PI), t=(r-a)/(b-a);
      if(t<.12||t>.88) c=type==='rim'?[40,48,62]:[166,128,82];
      else if(type==='rim') {c=hash(seg,3)<.5?[118,122,128]:[108,113,121]; if(t<.3) c=c.map(v=>v+26);}
      else {c=hash(seg,9)<.5?[52,62,80]:[58,68,86]; if(t<.3) c=c.map(v=>v+12);}
      if(Math.abs((ang*(type==='rim'?38:r*44)/Math.PI)%1)<.05) c=c.map(v=>v-20);
    } else if(r>.985) c=[70,76,88];
    else {
      const row=Math.floor(py/18),ly=py-row*18,shift=(row&1)*17,col=Math.floor((px+shift)/34),lx=px+shift-col*34;
      if(lx>=33||ly>=17) c=[38,48,62];
      else {
        c=light[Math.floor(hash(col,row)*light.length)].slice();
        if(ly<1) c=c.map(v=>v+20); else if(ly>=16) c=c.map(v=>v-22);
        if(hash(col*5,row*3)<.12 && Math.abs(lx-10-ly*.8)<.7) c=c.map(v=>v-18);
      }
      const lamp=Math.max(0,1-r*1.15)*16;
      c=c.map((v,k)=>v+lamp*(k===2?.5:1));
    }
    const p=(j*w+i)*4;d[p]=c[0];d[p+1]=c[1];d[p+2]=c[2];d[p+3]=255;
  }
  g.putImageData(img,0,0);
  ellipse(ctx,'#1a243388',x+2,y+6,rx+3,ry+3);
  ctx.drawImage(art,left,top);
  for(const dy of [-1,1]) for(const dx of [-1,1]){
    const a=x+dx*184,b=y+dy*88;
    polygon(ctx,'#2f3846',[[a-11,b],[a,b-6],[a+11,b],[a,b+6]]);
    polygon(ctx,'#b89670',[[a-6,b],[a,b-3],[a+6,b],[a,b+3]]);
  }
  // bệ tròn hai bậc cho đèn hiệu ở tâm
  for(const [r1,r2,top,face] of [[64,30,'#6d7280','#3c4452'],[46,22,'#7c808c','#464e5c']]){
    ellipse(ctx,'#1c2532aa',x+3,y+7,r1+3,r2+3);
    ellipse(ctx,face,x,y+4,r1,r2);
    ellipse(ctx,top,x,y,r1,r2);
    ellipse(ctx,'#9a9ca4',x,y-1,r1-2,r2-2);
    ellipse(ctx,top,x,y,r1-4,r2-3);
    for(let k=0;k<16;k++){
      const t=k/16*Math.PI*2;
      if(Math.sin(t)<.1) continue;
      pixel(ctx,x+Math.cos(t)*r1,y+3+Math.sin(t)*r2,1,3,'#2c3442');
    }
  }
}

function quayWall(ctx) {
  const random=randomFrom(40745),treads=[
    ['#56616b','#505b68','#5b6269'],
    ['#495664','#45545f','#495967'],
    ['#394e58','#3b515a','#3e515c']
  ];
  for(let i=1;i<quay.length;i++){
    const [left,leftY]=quay[i-1],[right,rightY]=quay[i];
    if(left===stairs.x-stairs.width/2) continue;
    const y=x=>leftY+(rightY-leftY)*(x-left)/(right-left);
    const strip=(a,b,near,far,color)=>polygon(ctx,color,[
      [a,y(a)+near],[b,y(b)+near],[b,y(b)+far],[a,y(a)+far]
    ]);
    strip(left,right,-2,31,'#213543');
    strip(left,right,21,33,'#1b354680');
    for(let row=0;row<3;row++){
      const top=row*8+2;
      for(let x=left-(row%2)*15;x<right;){
        const w=25+Math.floor(random()*12),a=Math.max(left,x),b=Math.min(right,x+w);
        if(b-a>1){
          strip(a,b-.6,top,top+7,treads[row][Math.floor(random()*3)]);
          strip(a+1,b-1,top,top+1,row===2?'#6376746a':'#93969465');
          if(b-a>11){
            const slot=a+2+random()*(b-a-7);
            strip(slot,slot+5,top+3,top+4,'#ac9b7f44');
          }
        }
        x+=w;
      }
    }
    strip(left,right,-5,1,'#656b71');
    strip(left,right,-5,-4,'#91908b');
    strip(left,right,0,2,'#333f4d');
    for(let x=left+8;x<right-4;x+=24+random()*9){
      strip(x,x+1,-4,1,'#3d4752');
      if(random()>.43) strip(x-5,x+6,24,27,'#5f77726c');
    }
  }
}

function dam(ctx) {
  quayWall(ctx);
  const {x,top,bottom,width}=stairs;
  const left=x-width/2,right=x+width/2;
  polygon(ctx,'#172336',[[left-8,top],[right+8,top],[right+10,bottom+8],[left-10,bottom+8]]);
  for(let y=top;y<=bottom;y+=7){
    pixel(ctx,left,y,width,6,'#555867');
    pixel(ctx,left,y+1,width,2,'#747783');
    pixel(ctx,left,y+5,width,1,'#272f40');
    pixel(ctx,x+Math.sin(y)*19,y+2,11,1,'#a1a49b50');
    if(y%4===0) pixel(ctx,x+22,y+4,13,1,'#b6a78560');
  }
  for(const a of [left-4,right-1]) {
    pixel(ctx,a,top,6,bottom-top,'#3a4a57');
    pixel(ctx,a+1,top,2,bottom-top,'#8a8474');
    for(let y=top+8;y<bottom;y+=19) {
      pixel(ctx,a-3,y,11,6,'#6e6e74');
      pixel(ctx,a-2,y,9,2,'#a2a196');
    }
  }
}

function basin(ctx,random) {
  polygon(ctx,'#0e202c',riverbed.map(([x,y])=>[x+7,y+17]));
  polygon(ctx,'#253846',riverbed.map(([x,y])=>[x+4,y+8]));
  polygon(ctx,'#3a4950',riverbed);
  ctx.save();
  ctx.clip();
  for(let i=0;i<3200;i++){
    const x=252+random()*1035,y=783+random()*340;
    pixel(ctx,x,y,2+random()*8,1+random()*4,['#65717750','#24354175','#91a2a14d','#607d7668'][i%4]);
  }
  for(const [x1,y1,x2,y2] of [[387,947,576,1003],[524,913,680,954],[773,856,989,889],[825,1051,1111,999],[317,956,516,1058],[1102,943,1180,861]]){
    detailLine(ctx,x1,y1,x2,y2,'#273c4a66',3);
    detailLine(ctx,x1,y1+2,x2,y2+3,'#7b89895c');
  }
  const [x,y]=[748,952];
  ellipse(ctx,'#273c44',x,y,250,134);
  ctx.save();
  ctx.clip();
  tiled(ctx,x-251,y-135,502,270,['#495960','#566064','#526465','#4b5a65'],421,38,17);
  ctx.restore();
  for(const scale of [.99,.959,.71]){
    ctx.beginPath();
    ctx.ellipse(x,y,250*scale,134*scale,0,0,Math.PI*2);
    ctx.strokeStyle=scale===.959?'#6b857d':'#293d4b';
    ctx.lineWidth=scale===.71?2:4;
    ctx.stroke();
  }
  ctx.restore();
}

function groundContacts(ctx,scenery) {
  gateContacts(ctx);
  const random=randomFrom(3617);
  for(const {x,y,w,kind} of scenery){
    if(kind==='gate') continue;
    if(kind==='tree'){
      ellipse(ctx,'#17242b84',x+1,y-2,w*.17,4);
      pixel(ctx,x-3,y-1,7,2,'#19292f86');
      continue;
    }
    if(kind==='rock'||kind==='bell'){
      ellipse(ctx,'#14243089',x,y-4,w*.38,kind==='bell'?20:6);
      continue;
    }
    const half=kind==='lamp'?8:w*(kind==='watch'?.435:.40);
    const front=kind==='lamp'?2:kind.startsWith('stall')?3:5;
    polygon(ctx,'#1f293a8f',[[x-half,y-9],[x+half,y-9],[x+half+1,y+front-1],
      [x+half*.60,y+front+1],[x-half*.66,y+front],[x-half-1,y+front-1]]);
    for(let i=0;i<Math.max(10,w/5);i++){
      const u=x+(random()-.5)*half*2.05,v=y+random()*(front+3)-2;
      pixel(ctx,u,v,1+random()*4,1,i%3?'#77737648':'#29313f62');
    }
  }
}

export function createTerrain(scenery) {
  const art=canvas(mapWidth,mapHeight),ctx=art.getContext('2d');
  const random=randomFrom(762331);
  worldTexture(ctx);
  basin(ctx,random);
  townBank(ctx,random,scenery);
  dam(ctx);
  townSquare(ctx);
  groundContacts(ctx,scenery);
  // The town stays above the water when the floodway is covered.
  const flood=canvas(mapWidth,mapHeight),water=flood.getContext('2d');
  const left=stairs.x-stairs.width/2-7,right=stairs.x+stairs.width/2+7;
  const surface=new Path2D();
  surface.moveTo(...riverbed[0]);
  for(const point of riverbed.slice(1)) surface.lineTo(...point);
  surface.closePath();
  surface.rect(left,stairs.top+39,right-left,stairs.bottom-stairs.top-27);
  water.fillStyle='#18374bdc';
  water.fill(surface);
  water.save();
  water.clip(surface);
  // nước nông sáng hơn dọc bờ, sâu dần vào giữa
  water.lineJoin='round';
  for(const [width,color] of [[46,'#2a566830'],[26,'#3a6e7c36'],[10,'#5b939c40']]){
    water.lineWidth=width;water.strokeStyle=color;water.stroke(surface);
  }
  // bậc đá chìm dần: càng xuống càng tối
  const deep=water.createLinearGradient(0,stairs.top+39,0,stairs.bottom+12);
  deep.addColorStop(0,'#0c1e2c00');deep.addColorStop(1,'#0c1e2c90');
  water.fillStyle=deep;
  water.fillRect(left,stairs.top+39,right-left,stairs.bottom-stairs.top);
  // nước tràn qua từng bậc: vệt bọt ngang ở mép bậc
  for(let y=stairs.top+42;y<stairs.bottom;y+=7){
    const fade=1-(y-stairs.top)/(stairs.bottom-stairs.top);
    pixel(water,left+8,y,right-left-16,1,`rgba(170,214,220,${.18+fade*.25})`);
    for(let k=0;k<6;k++) pixel(water,left+8+random()*(right-left-26),y-1+random()*2,3+random()*8,1,`rgba(235,248,250,${.2+fade*.35})`);
  }
  // ánh đèn soi xuống mặt nước
  for(const [lx,ly] of [[688,701],[806,701],[508,876],[986,862],[574,1022],[916,1032]]){
    for(let k=0;k<14;k++){
      const yy=ly+8+k*5+random()*3, len=10-k*.55+random()*4;
      pixel(water,lx-len/2+(random()-.5)*4,yy,len,1,k<5?'#f4c27a70':'#e2a86044');
    }
  }
  for(let i=0;i<830;i++){
    const x=250+random()*1040,y=694+random()*440;
    pixel(water,x,y,3+random()*20,i%6===0?2:1,i%2?'#60a8b143':'#132b486a');
  }
  water.restore();
  art.dataset.map='vong-trieu';
  return {art,flood};
}
