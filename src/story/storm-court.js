import {canvas,clamp,ellipse,randomFrom} from '../engine/pixels.js';
import {valleyRockSprite} from '../maps/tong-mon/rock-art.js';
import {wash} from '../maps/tong-mon/inlay-art.js';
import {field} from '../maps/tong-mon/terrain-field.js';
import {FOREST,GRASS,WATER,cell} from '../maps/van-moc/layout.js';
import {paintPlanTile,span} from '../maps/van-moc/terrain.js';
import {drawWater} from '../maps/van-moc/water-art.js';
import {createGorge} from '../maps/van-moc/gorge.js';
import {bank,centre,east,west} from '../maps/van-moc/spring.js';
import {prepareScenery,contact,drawTree} from '../maps/van-moc/trees.js';
import {stormReef} from './storm-stage.js';

export const area={left:-260,top:-250,width:1480,height:980};
const {x:cx,y:cy,rx,ry}=stormReef;
const scale=1.5,ox=400,oy=384;
const bounds={x:0,y:0,width:7*span,height:5*span};
const {width,height}=bounds;
const lip=96,fallScale=1.32,relief=.7;

// Lạch hẹp ở phía nam, nước thượng nguồn đi qua đúng miệng thác.
function landscape(){
  const cells=new Uint8Array(width*height/(cell*cell)),cols=width/cell;
  for(let j=0;j<height/cell;j++)for(let i=0;i<cols;i++){
    const x=(i*cell-ox)/scale,y=(j*cell-oy)/scale;
    const rough=(field(x/83,y/77,61)-.5)*.22+(field(x/31,y/23,813)-.5)*.1;
    const depth=1-Math.abs((x-cx)/492)**2.6-Math.abs((y-cy)/301)**2.4+rough;
    const stream=y<lip?Math.abs(x-cx-21*Math.sin((y+63)/53))<23+rough*40:
      y>545&&Math.abs(x-540-44*Math.sin(y/55))<89+rough*175;
    cells[j*cols+i]=stream||depth>0?WATER:depth>-.47?GRASS:FOREST;
  }
  const at=(x,y)=>x<0||y<0||x>=width||y>=height?FOREST:cells[(y>>3)*cols+(x>>3)];
  return {at,width,height,camps:[],patches:new Map()};
}

// Đá phiến dưới nước. Khoảng cách tới hai tâm gần nhất tạo khe nứt giữa các phiến.
function reef(g){
  const w=900,h=540,layer=canvas(w,h),ctx=layer.getContext('2d'),p=ctx.createImageData(w,h);
  const rng=randomFrom(216),stride=34;
  const seeds=Array.from({length:stride*stride},(_,i)=>[i%stride+rng(),Math.floor(i/stride)+rng(),rng()]);
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
    const a=field(i/68,j/43,170),b=field(i/17,j/13,77);
    const r=Math.hypot((i-w/2)/rx,(j-h/2)/ry)+(.5-a)*.074+(.5-b)*.024;
    if(r>1.06)continue;
    const u=i/36+2+a*.39+b*.12,v=j/22+2+b*.15;
    let d=9,next=9,tone=0;
    for(let y=(v|0)-1;y<=(v|0)+1;y++)for(let x=(u|0)-1;x<=(u|0)+1;x++){
      const s=seeds[y*stride+x],q=(s[0]-u)**2+(s[1]-v)**2;
      if(q<d){next=d;d=q;tone=s[2];}else if(q<next)next=q;
    }
    const crack=next-d,light=26*a+10*b+tone*13+rng()*5+(crack<.04?-13:crack<.075?7:0);
    p.data[k]=30+light;p.data[k+1]=74+light;p.data[k+2]=85+light;
    p.data[k+3]=clamp((1.04-r)*16,0,1)*(105+60*a+40*r);
  }
  ctx.putImageData(p,0,0);
  g.drawImage(layer,cx-w/2,cy-h/2);
}

function forest(g,grid){
  const rng=randomFrom(733),trees=[];
  for(let i=0;i<940;i++){
    const x=rng()*width,y=rng()*height,u=(x-ox)/scale,v=(y-oy)/scale;
    if(grid.at(x,y)===WATER||Math.abs(u-cx)<332&&v>-102&&v<130)continue;
    const size=83+rng()*112;
    if(Math.hypot((u-cx)/(rx+72),(v-cy)/(ry+98))<1)continue;
    trees.push({x,y,size,kind:rng()<.6?'pine':'jade',variant:1+Math.floor(rng()*3)});
  }
  for(const tree of prepareScenery(trees,{})){
    contact(g,tree);drawTree(g,tree,{x:-500,y:-500},0,true);
  }
}

// Mỏm đá chỉ nhô ở phía ngoài ranh đi được. Đặt thành cụm, chừa dòng chảy ở cửa lạch.
function outcrops(g){
  const rng=randomFrom(392),stones=[];
  for(const [angle,size] of [[-2.83,21],[-2.19,27],[-1.03,19],[-.47,29],[.18,18],[.82,23],[1.97,22],[2.65,26],[3.08,14]]){
    for(let i=0;i<8;i++){
      const a=angle+(i?(rng()-.5)*.35:0),r=i?size*(.16+rng()*.44):size;
      const d=r+3+rng()*12;
      const x=cx+(rx+d)*Math.cos(a),y=cy+(ry+d)*Math.sin(a);
      stones.push({x,y,rx:r,ry:r*.32,height:r*(.44+rng()*.68),seed:Math.floor(rng()*9999)});
    }
  }
  for(const rock of stones.sort((a,b)=>a.y-b.y)){
    const {x,y,rx:r}=rock,{image,w,h,anchor}=valleyRockSprite(rock,false);
    wash(g,x,y,r*2.2,r*.72,'#020e20ea');
    g.drawImage(image,x-w/2,y-h+anchor,w,h);
    g.strokeStyle='#91d6dca1';g.lineWidth=.9;
    g.beginPath();g.ellipse(x,y,r*1.17,r*.33,0,.28,2.91);g.stroke();
  }
}

function rainRings(g,t){
  g.save();
  g.strokeStyle='#addef2';
  g.lineWidth=.85;
  for(let i=0;i<85;i++){
    const a=i*2.4,r=Math.sqrt(i/85),age=(i*.37+t*(.82+i%5*.13))%1;
    const x=cx+rx*r*Math.cos(a),y=cy+ry*r*Math.sin(a);
    g.globalAlpha=.32*(1-age);
    g.beginPath();g.ellipse(x,y,1+age*13,1+age*4,0,0,Math.PI*2);g.stroke();
  }
  g.restore();
}

let scene;
function build(){
  const grid=landscape(),sheet=canvas(width,height),g=sheet.getContext('2d');
  for(let y=0;y<height;y+=span)for(let x=0;x<width;x+=span)
    g.drawImage(paintPlanTile(x,y,canvas,undefined,grid),x,y,span,span);
  g.save();g.translate(ox,oy);g.scale(scale,scale);reef(g);outcrops(g);g.restore();
  const gorge=createGorge(x=>(bank(x)-bank(centre))*relief);
  const dx=ox+cx*scale-centre,dy=oy+lip*scale-bank(centre)*fallScale;
  g.save();g.translate(dx,dy);g.scale(1,fallScale);
  gorge.drawGorge(g,{x:980,y:1600,width:1400,height:900},3);
  g.restore();
  // Dòng nước hẹp dần trước khi tràn qua gờ đá.
  wash(g,ox+cx*scale,oy-99,53,115,'#42aea67a');
  forest(g,grid);
  g.translate(ox+cx*scale,oy+cy*scale);g.scale(scale,scale*.68);
  const dim=g.createRadialGradient(0,0,224,0,0,755);
  dim.addColorStop(0,'#10193128');dim.addColorStop(.52,'#0a154255');dim.addColorStop(1,'#04091bea');
  g.fillStyle=dim;g.fillRect(-780,-960,1560,1600);
  // Không vẽ sóng hay lá trôi lên mặt vách.
  const waterAt=(x,y)=>{
    const u=x-dx;
    if(u>west&&u<east&&y<oy+lip*scale+fallScale*(1-relief)*(bank(u)-bank(centre))+8)return FOREST;
    return grid.at(x,y);
  };
  return {grid,sheet,gorge,dx,dy,waterAt};
}

export function drawStormCourt(g,time,still){
  const {grid,sheet,gorge,dx,dy,waterAt}=scene??=build();
  g.save();
  g.imageSmoothingEnabled=true;
  g.scale(1/scale,1/scale);g.translate(-ox,-oy);
  g.drawImage(sheet,0,0);
  drawWater(g,bounds,time,still,waterAt,undefined,grid);
  g.translate(dx,dy);g.scale(1,fallScale);
  gorge.drawFalls(g,time,still);
  g.restore();
  rainRings(g,still?0:time);
}

// Đường sét gấp khúc từ trời xuống một điểm, giữ nguyên hình theo seed.
export function lightning(g, x, y, seed, alpha, height = 420) {
  const random = randomFrom(seed * 7919 + 17), steps = 11, points = [[x + (random() - .5) * 90, y - height]];
  for (let i = 1; i < steps; i++) points.push([x + (points[0][0] - x) * (1 - i / steps) + (random() - .5) * 46, y - height * (1 - i / steps)]);
  points.push([x, y]);
  const branches = [3, 5, 7].map(i => {
    const side = random() < .5 ? -1 : 1, [bx, by] = points[i];
    return [[bx, by], [bx + side * (14 + random() * 20), by + 26], [bx + side * (30 + random() * 34), by + 44 + random() * 24]];
  });
  g.save();
  g.lineJoin = 'round';
  for (const [width, color, strength] of [[13, '#6f8cff', .3], [6, '#a9c9ff', .7], [2.4, '#ffffff', 1]]) {
    g.globalAlpha = alpha * strength;
    g.strokeStyle = color;
    for (const [i, line] of [points, ...branches].entries()) {
      g.lineWidth = i ? width * .45 : width;
      g.beginPath();
      line.forEach(([px, py], k) => g[k ? 'lineTo' : 'moveTo'](px, py));
      g.stroke();
    }
  }
  g.restore();
}

// Kiếp vân, mưa và ánh chớp. Mây bám mép trên khung hình nên đứng đâu cũng thấy nó trên đầu.
// rage: mức dữ của kiếp vân 0–1, flash: độ sáng của tia chớp vừa đánh.
export function drawStormSky(g, time, still, rage, flash) {
  g.save();
  const {d, f} = g.getTransform(), crest = Math.max(area.top, -f / d), low = crest + 34 + rage * 34;
  const murk = g.createLinearGradient(0, crest, 0, low + 70);
  murk.addColorStop(0, '#0b0f1cf0');
  murk.addColorStop(.45, '#141a2c90');
  murk.addColorStop(1, '#1a203300');
  g.fillStyle = murk;
  g.fillRect(area.left, crest, area.width, low + 70 - crest);
  for (let i = 0; i < 30; i++) {
    const wide = 90 + i % 5 * 26, span = area.width + 320, x = area.left - 160 + ((i * 131.7 + (still ? 0 : time * (9 + i % 4 * 5) * (1 + rage))) % span + span) % span;
    g.globalAlpha = .17;
    ellipse(g, i % 3 ? '#1a2033' : '#36405f', x, low - 40 + i % 6 * 9, wide, 20 + i % 3 * 6);
  }
  // Chớp ngầm trong mây.
  const spark = still ? 0 : clamp(Math.sin(time * 1.9) * Math.sin(time * 5.3) * 1.4 - .5, 0, 1);
  if (spark) {
    const x = 480 + Math.sin(Math.floor(time * .8) * 4.7) * 420, glow = g.createRadialGradient(x, low - 30, 4, x, low - 30, 210);
    glow.addColorStop(0, '#c9d8ffcc');
    glow.addColorStop(1, '#7d95ff00');
    g.globalAlpha = spark * .7;
    g.fillStyle = glow;
    g.fillRect(x - 210, low - 240, 420, 420);
  }
  g.globalAlpha = 1;
  g.strokeStyle = '#c4e2f0';
  g.lineWidth = 1;
  g.beginPath();
  for (let i = 0; i < 150; i++) {
    const t = still ? i * .618 % 1 : (time * (1.5 + i % 4 * .2) + i * .618) % 1, x = area.left + i * 97.31 % area.width - t * 60, y = area.top + 40 + t * 960;
    g.moveTo(x, y);
    g.lineTo(x - 3, y + 17);
  }
  g.globalAlpha = .34;
  g.stroke();
  if (flash > 0 && !still) {
    g.globalAlpha = flash * .2;
    g.fillStyle = '#dbe6ff';
    g.fillRect(-700, -700, 2400, 2000);
  }
  g.restore();
}
