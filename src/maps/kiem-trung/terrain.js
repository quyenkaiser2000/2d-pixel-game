import {details} from './wilderness.js';
import {courts,paintCourt,courtPad} from './court.js';
import {canvas} from '../../engine/pixels.js';
import {createDungeonTiles} from '../dungeon-tiles.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {landscape,cell,cols,rows,mapWidth,mapHeight,plans,forge,tomb,lock,altar,kindAt,ROCK,ROAD,WATER} from './layout.js';

export {paintCourt};
export const span=320;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const unit=v=>clamp(v,0,1);

// Broad lighting and local colour describe the valley before the masonry,
// cliff ledges and groups of low plants are drawn at native resolution.
export function paintTile(left,top,surface=canvas) {
  const n=span/2,base=surface(n,n),g=base.getContext('2d');
  const {margin,road,shore}=landscape();
  const pixels=g.createImageData(n,n), d=pixels.data;
  const sample=(values,x,y)=>{
    const u=clamp(x/cell,0,cols-1.001),v=clamp(y/cell,0,rows-1.001),i=Math.floor(u),j=Math.floor(v),k=j*cols+i,a=u-i,b=v-j;
    return (values[k]*(1-a)+values[k+1]*a)*(1-b)+(values[k+cols]*(1-a)+values[k+cols+1]*a)*b;
  };
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=left+i*2,y=top+j*2,z=(j*n+i)*4;
    const large=field(x/133,y/98,16),medium=field(x/36,y/27,67),fine=field(x/8,y/5,81),grain=fieldNode(x,y,13);
    const m=sample(margin,x,y)+(fine-.5)*6;
    const hot=unit((820-Math.abs(x-forge[1])-Math.abs(y-forge[2]+34)*1.15)/444);
    const violet=unit((820-Math.abs(x-tomb[1])-Math.abs(y-tomb[2]+34)*1.15)/462);
    const cold=unit((lock[2]+474-y)/724);
    let r,gr,b;
    if(m<0){
      const apron=unit((m+111)/101);
      const rift=field(x/17+medium*.3,y/63,101);
      const tooth=field(x/5,y/26,170);
      const beam=Math.floor(6*(rift*.6+tooth*.26+medium*.14))*6+(rift<.22?-8:0);
      const color=large*10+medium*6+fine*4+apron*(beam+9);
      r=6+color*.81+hot*apron*27;
      gr=9+color+apron*4;
      b=21+color*1.21+apron*9;
    }else{
      const near=sample(road,x,y),wet=sample(shore,x,y);
      const traffic=unit((95-near+(medium-.5)*26+(fine-.5)*11)/49);
      const lichen=field(x/70+large*.63,y/41+medium*.26,93);
      const moss=unit((lichen*.62+medium*.22+fine*.16-.41)*4.8)*(1-traffic)*(1-hot);
      const dust=field(x/19+large*.52,y/8+medium*.86,89);
      const veils=field(x/95+y/76,y/42-x/65,112);
      const ash=Math.floor((large*.38+medium*.24+fine*.09+grain*.055+dust*.12+veils*.115)*14)*4-26;
      const shade=unit((45-m)/45)*(sample(margin,x,y-38)<0?22:11);
      const rise=ash-shade;
      r=43+rise+traffic*30-moss*15+hot*33+violet*8;
      gr=60+rise+traffic*21+moss*24-hot*15-violet*10-cold*6;
      b=76+rise+traffic*12-moss*13-hot*23+violet*13+cold*10;
      if(wet>=0){r=14;gr=75;b=86;}
    }
    d[z]=r;d[z+1]=gr;d[z+2]=b;d[z+3]=255;
  }
  g.putImageData(pixels,0,0);
  const tile=surface(span,span),brush=tile.getContext('2d');
  brush.imageSmoothingEnabled=false;
  brush.drawImage(base,0,0,span,span);
  brush.translate(-left,-top);
  details(brush,left,top,span);
  return tile;
}

export function createGround(){
  const tiles=createDungeonTiles('kiem-trung',span,paintTile,60,courts);
  const draw=(g,{x,y,width,height})=>{
    tiles(g,x,y,width,height);
    for(const [u,v,w,h] of courts){
      const rx=w+courtPad,ry=h+courtPad;
      if(u+rx<x||u-rx>x+width||v+ry<y||v-ry>y+height)continue;
      const image=tiles.court(u,v,w,h,paintCourt);
      g.save();g.imageSmoothingEnabled=true;
      g.drawImage(image,u-rx,v-ry,2*rx,2*ry);
      g.restore();
    }
  };
  draw.dispose=tiles.dispose;
  return draw;
}

// Bản đồ nhỏ: thu nhỏ đúng nền đang chơi, tô sáng đường đi.
export function overview() {
  const scale=.25, map=canvas(mapWidth*scale,mapHeight*scale), g=map.getContext('2d');
  const image=g.createImageData(map.width,map.height), d=image.data;
  for (let j=0,z=0;j<map.height;j++) for (let i=0;i<map.width;i++,z+=4) {
    const x=i/scale, y=j/scale, kind=kindAt(x,y), broad=field(x/88,y/60,811);
    const court=((x-altar.x)/altar.rx)**2+((y-altar.y)/altar.ry)**2;
    const below=kind===ROCK && kindAt(x,Math.min(mapHeight,y+64))!==ROCK;
    const [r,gr,b]=court<1?(court>.9||Math.abs(court-.38)<.03?[222,184,104]:[104,114,128]):
      kind===ROCK?(below?[62,70,88]:[12,19,38]):kind===ROAD?[150,153,150]:kind===WATER?[44,124,136]:[32+broad*30,60+broad*30,78+broad*26];
    d[z]=r; d[z+1]=gr; d[z+2]=b; d[z+3]=255;
  }
  g.putImageData(image,0,0);
  // Project the same chamfered landings as the tile renderer, including the
  // off-centre approaches. The world scale also applies to the minimap.
  g.save();
  g.scale(scale,scale);
  for(const [x,y,w,h,cut,r,dy,tone] of plans){
    g.beginPath();
    for(const [u,v] of [[-w+cut,-h],[w-cut,-h],[w,-h+cut/2],[w,h-cut/2],
      [w-cut,h],[-w+cut,h],[-w,h-cut/2],[-w,-h+cut/2]])g.lineTo(x+u,y+v);
    g.closePath();g.fillStyle='#3b495e';g.fill();
    g.lineWidth=7;g.strokeStyle='#be9c69';g.stroke();
    g.beginPath();g.ellipse(x,y+dy,r,r*.55,0,0,2*Math.PI);
    g.strokeStyle=tone;g.stroke();
  }
  g.restore();
  for (const {kind,x,y} of landscape().props) {
    const size={great:5,cairn:5,stele:3,lamp:2,forge:16,tomb:16,gate:10}[kind];
    if (!size) continue;
    g.fillStyle='#10121b'; g.fillRect(x*scale-size/2-1,y*scale-size-1,size+2,size+2);
    g.fillStyle=kind==='lamp'?'#7ff0dd':kind==='great'||kind==='cairn'?'#c4d2d6':'#d8b264'; g.fillRect(x*scale-size/2,y*scale-size,size,size);
  }
  return map;
}
