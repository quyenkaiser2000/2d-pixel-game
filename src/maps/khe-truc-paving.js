import {detailLine, ellipse, pixel, polygon, randomFrom} from '../engine/pixels.js';

const flagstones = [[151,144,125],[157,149,130],[146,144,129],[161,152,132],[153,148,132]];
const courtSlates = [[99,120,127],[104,124,131],[109,127,132],[107,124,129],[99,117,124]];
const lowerSlates = [[108,124,116],[115,129,121],[113,128,123],[118,131,123],[106,123,119]];
const axisSlabs = [[172,164,141],[176,168,144],[167,161,141],[178,169,149],[173,164,145]];
const borderStone = [150,146,122];
const horizonSoil = [45,66,62];
const poolDepth = [23,63,65];
const soil = [[69,96,67],[62,95,73],[91,105,69],[71,99,77]];

function insideCourt(x,y, [left,top,width,height], inset=0) {
  const dx=Math.abs(x-left-width/2),dy=Math.abs(y-top-height/2);
  return dx<=width/2-inset && dy<=height/2-inset && dx+dy<=(width+height)/2-22-inset*1.45;
}

export function paintKheTrucGround(land,layout,waterAt,terrainNoise) {
  const {width,height}=land.canvas;
  const art=land.createImageData(width,height), pixels=art.data;
  const {court,lowerCourt,beds,pond:p}=layout;
  const shadeX=Float32Array.from({length:width},(_,x)=>Math.exp(-((x-546)**2)/132000));
  const shadeY=Float32Array.from({length:height},(_,y)=>Math.exp(-((y-395)**2)/250000));
  for(let y=0;y<height;y++) {
    for(let x=0;x<width;x++) {
      const i=(y*width+x)*4;
      const grit=((x*739^y*1531^x*y*71)>>>3&7)-3;
      const yLight=shadeX[x]*shadeY[y];
      let base,light=1+yLight*13+grit*.44, green=0;
      if(y<228) {
        // Shaded ground beyond the wall. Distinct layers of forest sit above it.
        const band=((x+(y>>4)*17)%29===0||y%16===0)?-3:0;
        base=horizonSoil;
        light+=band+(y-140)*.07;
      } else if(Math.abs(x-p.x)<p.rx+10 && Math.abs(y-p.y)<p.ry+10 && waterAt(x,y)) {
        const depth=Math.hypot((x-p.x)/p.rx,(y-p.y)/p.ry);
        const shallows=Math.max(0,depth-.36);
        const flow=Math.sin(x*.102-y*.27+Math.sin(y*.11)*1.8)*2.7+Math.cos(y*.61+x*.04)*1.1;
        light=flow+shallows*37+grit*.35;
        base=poolDepth;
        green=shallows*37;
      } else {
        const north=y>=court[1] && y<=court[1]+court[3] && insideCourt(x,y,court);
        const south=y>=lowerCourt[1] && y<=lowerCourt[1]+lowerCourt[3] && insideCourt(x,y,lowerCourt);
        const axial=Math.abs(x-640)<=((y<277 || y>762)?56:44);
        let bed=-1;
        if(x<401 || x>879) {
          for(let b=0;b<beds.length;b++) {
            const [left,top,w,h]=beds[b];
            if(x>=left && x<=left+w && y>=top && y<=top+h) {bed=b;break;}
          }
        }
        if(bed>=0) {
          const distance=Math.min(x-beds[bed][0], beds[bed][0]+beds[bed][2]-x, y-beds[bed][1], beds[bed][1]+beds[bed][3]-y);
          const clay=terrainNoise(x,y);
          base=soil[bed];
          light+=clay*17-4+Math.min(distance,24)*.33;
          green+=clay*7;
        } else {
          const withinCourt=north||south;
          const edge=withinCourt&&!insideCourt(x,y,north?court:lowerCourt,6);
          const tiles=withinCourt?(north?courtSlates:lowerSlates):axial?axisSlabs:flagstones;
          const tileH=withinCourt?21:axial?23:18;
          const tileW=withinCourt?36:axial?27:33;
          const row=Math.floor(y/tileH);
          const offset=x+(axial&&!withinCourt?8:row%2*Math.floor(tileW/2));
          const col=Math.floor(offset/tileW);
          const seam=offset%tileW,cross=y%tileH;
          const motif=((col*787^row*479^col*row*61)>>>2)%tiles.length;
          const weather=Math.sin(x*.023+y*.018)+Math.cos(y*.034-x*.011)*.42;
          base=edge?borderStone:tiles[motif];
          light+=weather*2.2;
          if(seam===0 || cross===0) {
            light-=withinCourt?18:21;
            if(weather<-.55) green+=4;
          } else if(seam===1 || cross===1) light+=withinCourt?9:11;
          else if(seam===tileW-1 || cross===tileH-1) light-=4;
          if(!withinCourt && !axial && (x<86 || x>1192 || y>829)) light-=7;
        }
      }
      pixels[i]=base[0]+light;
      pixels[i+1]=base[1]+light+green;
      pixels[i+2]=base[2]+light+green*.26;
      pixels[i+3]=255;
    }
  }
  land.putImageData(art,0,0);
}

function outline(ctx,points,color,width=1) {
  points.forEach(([x,y],index)=>{
    const [nx,ny]=points[(index+1)%points.length];
    detailLine(ctx,x,y,nx,ny,color,width);
  });
}

function octagon(x,y,w,h,cut) {
  return [[x+cut,y],[x+w-cut,y],[x+w,y+cut],[x+w,y+h-cut],
    [x+w-cut,y+h],[x+cut,y+h],[x,y+h-cut],[x,y+cut]];
}

function bambooSeal(ctx,x,y,tone,scale=1) {
  const s=(x1,y1,x2,y2,color=tone,width=1)=>detailLine(ctx,x+x1*scale,y+y1*scale,x+x2*scale,y+y2*scale,color,width);
  for(const [root,top,lean] of [[-11,-12,5],[1,-19,1],[9,-14,7]]) {
    s(root,13,root+lean,top,tone,2);
    for(let i=1;i<=3;i++){
      const t=i/4, a=root+lean*t,b=13+(top-13)*t;
      s(a-2,b,a+2,b);
      const side=i%2===0?1:-1;
      s(a,b,a+side*5,b-3);
      s(a+side*5,b-3,a+side*9,b-4,tone,2);
    }
  }
  s(-19,14,19,14);
}

function courtFinish(ctx,rect,north) {
  const [x,y,w,h]=rect;
  outline(ctx,octagon(x,y+2,w,h,22),'#303e424a',3);
  outline(ctx,octagon(x,y,w,h,22),'#6f6250');
  outline(ctx,octagon(x+5,y+5,w-10,h-10,19),'#c3ae80');
  outline(ctx,octagon(x+9,y+9,w-18,h-18,16),'#526969');
  outline(ctx,octagon(x+13,y+13,w-26,h-26,13),'#d3c09a38');
  for(const corner of [[x+24,y+24],[x+w-24,y+24],[x+24,y+h-24],[x+w-24,y+h-24]]) {
    const [a,b]=corner;
    const diamond=[[a-8,b],[a,b-6],[a+8,b],[a,b+6]];
    polygon(ctx,'#3e5759',diamond);
    outline(ctx,diamond,'#cbb183aa');
    pixel(ctx,a-1,b-1,3,2,'#dbc195bb');
  }

  const rng=randomFrom(north?45:48);
  for(let i=0;i<85;i++){
    const a=x+15+rng()*(w-30),b=y+13+rng()*(h-26);
    if(!insideCourt(a,b,rect,15)) continue;
    pixel(ctx,a,b,2+rng()*5,1,i%2?'#ede2bd24':'#30484736');
    if(i%11===0){
      detailLine(ctx,a,b,a+5,b+3,'#374b52a0');
      detailLine(ctx,a+5,b+3,a+10,b+3,'#374b5270');
      pixel(ctx,a+5,b+4,3,1,'#d4d3ac35');
    }
  }

  const cx=x+w/2,cy=y+h/2;
  ellipse(ctx,'#465b5b66',cx,cy,57,39);
  ellipse(ctx,north?'#8aa3aa52':'#8eaa9048',cx,cy-1,53,35);
  outline(ctx,octagon(cx-45,cy-29,90,58,17),'#d6bf8da6');
  outline(ctx,octagon(cx-41,cy-25,82,50,15),'#475f5e');
  bambooSeal(ctx,cx,cy,north?'#d2bf91aa':'#ccbc87aa');
  for(const side of [-1,1]) {
    pixel(ctx,cx+side*37-1,cy-1,3,3,'#d2bf8d');
    pixel(ctx,cx+side*41-1,cy,2,1,'#ccaa73');
  }
}

function axisFinish(ctx,start,end,half) {
  const x=640;
  for(const side of [-1,1]) {
    const edge=x+half*side;
    pixel(ctx,edge-2,start,4,end-start,'#4d584f73');
    pixel(ctx,edge,start,1,end-start,'#e0cc9c93');
    pixel(ctx,edge-side*5,start,1,end-start,'#a69373a3');
    for(let y=start+11;y<end-8;y+=21){
      const d=edge-side*5;
      detailLine(ctx,d,y,d+side*3,y+3,'#9d8d6f98');
      detailLine(ctx,d+side*3,y+3,d,y+6,'#bca57dbe');
    }
  }
  for(let y=start+24;y<end-13;y+=48) {
    const shape=[[x-7,y],[x,y-4],[x+7,y],[x,y+4]];
    polygon(ctx,'#92927387',shape);
    outline(ctx,shape,'#e0cda284');
  }
}

function sideTerraces(ctx) {
  // Low-contrast paving gives the garden-facing walks their own routes.
  for(const [x,y,w,h] of [[160,526,224,56],[148,620,230,40],[888,519,312,40],[912,608,286,48]]) {
    const shape=octagon(x,y,w,h,12);
    polygon(ctx,'#a6a28348',shape);
    outline(ctx,shape,'#67796b77');
    outline(ctx,octagon(x+3,y+3,w-6,h-6,10),'#e6d3a560');
    for(let i=x+28;i<x+w-23;i+=32) {
      detailLine(ctx,i,y+4,i,y+h-5,'#8b8a7262');
      detailLine(ctx,i+1,y+5,i+1,y+h-5,'#cabda032');
    }
  }
  for(const [x,y] of [[249,596],[1013,591]]) {
    ellipse(ctx,'#4f686047',x,y,28,12);
    ellipse(ctx,'#c8bb956d',x,y-1,26,10);
    const shape=[[x-15,y],[x,y-7],[x+15,y],[x,y+6]];
    outline(ctx,shape,'#7b826385');
    pixel(ctx,x-2,y-1,5,2,'#d8c999');
  }
}

export function finishKheTrucPaving(ctx,layout) {
  const {court,lowerCourt,gateY}=layout;
  axisFinish(ctx,246,court[1],56);
  axisFinish(ctx,court[1]+court[3],lowerCourt[1],44);
  axisFinish(ctx,lowerCourt[1]+lowerCourt[3],gateY-12,56);
  sideTerraces(ctx);
  courtFinish(ctx,court,true);
  courtFinish(ctx,lowerCourt,false);

  // Worn paving outside the two practice courts.
  const rng=randomFrom(84092);
  for(let i=0;i<540;i++){
    const x=44+rng()*1192,y=247+rng()*611;
    if(layout.beds.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h) ||
        insideCourt(x,y,court)||insideCourt(x,y,lowerCourt)) continue;
    const line=2+rng()*6;
    pixel(ctx,x,y,line,1,i%3?'#e8d7a823':'#62756547');
    if(i%9===0) detailLine(ctx,x,y,x+line,y+2,'#6c695850');
  }

  for(let row=0;row<6;row++){
    const width=116+row*6, x=640-width/2, y=226+row*5;
    pixel(ctx,x+3,y+2,width,6,'#35484257');
    pixel(ctx,x,y,width,5,row%2?'#a9a28c':'#b5ac94');
    pixel(ctx,x,y,width,1,'#d3c7a8');
    pixel(ctx,x,y+4,width,1,'#626d65');
    for(let seam=x+20;seam<x+width-9;seam+=23) pixel(ctx,seam,y+1,1,3,'#777968');
  }
}
