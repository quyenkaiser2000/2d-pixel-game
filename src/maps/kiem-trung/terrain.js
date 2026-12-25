import {details} from './wilderness.js';
import {courts,paintCourt,courtPad} from './court.js';
import {canvas} from '../../engine/pixels.js';
import {createDungeonTiles} from '../dungeon-tiles.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {landscape,cell,cols,rows,mapWidth,mapHeight,plans,valley,forge,tomb,lock,altar,kindAt,ROCK,ROAD,WATER} from './layout.js';

export {paintCourt};
export const span=320;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const unit=v=>clamp(v,0,1);

function sample(v,k,u,t){
  const a=v[k]+(v[k+1]-v[k])*u;
  return a+(v[k+cols]+(v[k+cols+1]-v[k+cols])*u-a)*t;
}

// Piecewise planar noise keeps fractures angular across adjoining tile edges.
function fracture(x,y,seed){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,t=y-j;
  const a=fieldNode(i,j,seed),b=fieldNode(i+1,j+1,seed);
  return u>t?a*(1-u)+fieldNode(i+1,j,seed)*(u-t)+b*t:
    a*(1-t)+fieldNode(i,j+1,seed)*(t-u)+b*u;
}

function height(x,y,d){
  const fold=fracture(x/257,y/182,209);
  const flank=fracture((x+y*.27)/87,(y-x*.17)/78,562)-.5;
  const crack=fracture((x-y*.33)/27,(y+x*.4)/24,951)-.5;
  const lip=fracture(x/11,y/9,137)-.5;
  const rough=flank*51+crack*15+lip*5;
  // Three successive scarps in the first 126 pixels, then receding folds.
  const crown=unit((altar.y+530-y)/300)*unit((1200-Math.abs(x-altar.x))/340);
  const mass=Math.min(d*(1.72+crown),126+fold*68+crown*160);
  const raw=mass+rough*unit(d/38);
  const pitch=46+field(x/171,y/216,587)*9;
  const band=raw/pitch,level=Math.floor(band),t=band-level;
  return clamp(pitch*(level+.16*t+.84*unit((t-.26)/.13))+rough*.17,0,200+crown*160);
}

// Sample the surface in plan space and fill its front-facing spans in depth
// order. A nearer shelf replaces the one behind it. The extra rows to the
// south and on the sides give neighbouring tiles identical projections and
// normals. Only the collision mask determines where the cliff meets the road.
const margin=12;
function projectRock(left,top,n,{distance,north}){
  const z=new Float32Array(n*n);
  for(let i=0;i<n;i++){
    const x=left+2*(i-margin),u=clamp(x/cell,0,cols-1.001),ix=Math.floor(u);
    let old=0;
    for(let j=-step;j<=2*n+rise+step;j+=step){
      const y=top+j-2*margin,v=clamp(y/cell,0,rows-1.001),k=Math.floor(v),t=v-k,key=k*cols+ix;
      const d=sample(distance,key,u-ix,t)-4;
      if(d<=0&&!old)continue;
      const limit=sample(north,key,u-ix,t)-4;
      const h=d<=0?0:Math.min(height(x,y,d),Math.max(0,Math.min(limit*.55,18+Math.max(0,limit-130)*.75)));
      const end=j-h,start=j-step-old;
      const a=Math.max(0,Math.round(start/2)),b=Math.min(n,Math.round(end/2));
      if(a<b){
        const slope=(h-old)/(end-start);
        for(let p=a;p<b;p++){
          z[p*n+i]=old+slope*(2*p+1-start);
        }
      }
      old=h;
    }
  }
  return z;
}


// Like Xích Diễm, project in world coordinates. Extend the margin's zero
// contour into the unsurveyed interior instead of using its -900 sentinel.
const step=4,rise=360;
let relief;
function ridgeField(bank){
  if(relief)return relief;
  const distance=new Uint16Array(bank.length),north=new Uint16Array(bank.length);
  for(let k=0;k<bank.length;k++)if(bank[k]<6){
    distance[k]=4096;
    north[k]=k<cols?4096:north[k-cols]+cell;
  }
  for(const dir of [1,-1]){
    const dy=dir*cols;
    for(let k=dir>0?cols:distance.length-cols-1;k>=0&&k<distance.length;k+=dir){
      if(!distance[k])continue;
      const x=k%cols;
      distance[k]=Math.min(distance[k],distance[k-dy]+cell,
        (dir>0?x>0:x<cols-1)?distance[k-dir]+cell:4096,
        x?distance[k-dy-1]+11:4096,x<cols-1?distance[k-dy+1]+11:4096);
    }
  }
  return relief={distance,north};
}
function rockTone(z,s,n,x,y,h){
    // Invert the foreshortening to recover the surface normal. On steep
    // vertical faces the up component approaches zero.
    const dx=(z[s+1]-z[s-1])/4,dy=(z[s+n]-z[s-n])/4;
    const side=unit(-dy),up=1+dy;
    const light=(.75*up+.61*dx+.43*dy)/Math.sqrt(.05+up*up+dx*dx+dy*dy);
    const peak=4*h-z[s+2]-z[s-2]-z[s+2*n]-z[s-2*n];
    const hollow=(z[s-9]+z[s+9]+z[s-9*n]+z[s+9*n])*.25-h;
    const shadow=unit((z[s-9*n-9]-h-9)/16);
    const edge=unit((peak-1)/6)*(.58+.37*light);
    const tone=Math.floor(light*5)*8+edge*29-shadow*18-clamp(hollow*2,-14,17)+h*.045;
    const rough=fracture((x-y*.27)/43,(y+x*.68)/27,31)-.5;
    const chip=fracture(x/9,y/6,730)-.5;
    const fault=rough*9+chip*2;
    const seam=fracture((x+y*.18+fault)/29,(y+x*.27)/77,212);
    const joint=Math.abs(seam-.5);
    const crack=joint<.019?-23:seam<.54&&seam>.5?13:0;
    const bed=fracture((x-y*.3)/97,(y+x*.21+fault)/22,963);
    const band=Math.abs(bed-.51);
    const split=band<.035?-17:band<.08?11:0;
    const grain=fieldNode(x,y,480)-.5;
    const mineral=grain*7+Math.floor(chip*5)*4+Math.floor(rough*5)*4;
    const lit=clamp(tone+mineral+crack+split*side,-28,77);

    return lit+edge*15;
}

// Broad lighting and local colour describe the valley before the masonry,
// cliff ledges and groups of low plants are drawn at native resolution.
export function paintTile(left,top,surface=canvas) {
  const n=span/2,base=surface(n,n),g=base.getContext('2d');
  const {margin,road,shore}=landscape();
  const ridge=ridgeField(margin),stride=n+24;
  const zMap=projectRock(left,top,stride,ridge);
  const pixels=g.createImageData(n,n), d=pixels.data;
  const sample=(values,x,y)=>{
    const u=clamp(x/cell,0,cols-1.001),v=clamp(y/cell,0,rows-1.001),i=Math.floor(u),j=Math.floor(v),k=j*cols+i,a=u-i,b=v-j;
    return (values[k]*(1-a)+values[k+1]*a)*(1-b)+(values[k+cols]*(1-a)+values[k+cols+1]*a)*b;
  };
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=left+i*2,y=top+j*2,z=(j*n+i)*4;
    const large=field(x/133,y/98,16),medium=field(x/36,y/27,67),fine=field(x/8,y/5,81),grain=fieldNode(x,y,13);
    const m=sample(margin,x,y)+(fine-.5)*6;
    const hot=unit((686-Math.hypot(x-forge[1],(y-forge[2]+34)*1.15))/300);
    const violet=unit((780-Math.hypot(x-tomb[1],(y-tomb[2]-170)*.81))/335);
    const cold=unit((lock[2]+474-y)/724);
    let r,gr,b;
    // Each opaque 2×2 pixel lies in one 8×8 collision cell.
    const k=Math.min(rows-1,Math.round(y/cell))*cols+Math.min(cols-1,Math.round(x/cell));
    if(margin[k]<6){
      const idx=(j+12)*stride+i+12;
      const depth=ridge.distance[k],fade=unit((depth-100)/540);
      const warmth=unit((740-Math.hypot(x-forge[1],y-forge[2]))/300);
      const tone=rockTone(zMap,idx,stride,x,y,zMap[idx])*(1-.51*fade)-fade*14;
      r=46+tone*.88+warmth*39;
      gr=61+tone-warmth*9;
      b=81+tone*1.03-warmth*32;
    }else{
      const near=sample(road,x,y),wet=sample(shore,x,y);
      const traffic=unit((95-near+(medium-.5)*26+(fine-.5)*11)/49);
      const lichen=field(x/70+large*.63,y/41+medium*.26,93);
      const moss=unit((lichen*.62+medium*.22+fine*.16-.41)*4.8)*(1-traffic)*(1-hot)*(1-violet);
      const dust=field(x/19+large*.52,y/8+medium*.86,89);
      const veils=field(x/95+y/76,y/42-x/65,112);
      const ash=Math.floor((large*.38+medium*.24+fine*.09+grain*.055+dust*.12+veils*.115)*14)*4-26;
      const shade=unit((45-m)/45)*(sample(margin,x,y-38)<0?22:11);
      const rise=ash-shade;
      r=43+rise+traffic*30-moss*15+hot*2+violet*22;
      gr=60+rise+traffic*21+moss*24-hot*27-violet*2-cold*6;
      b=76+rise+traffic*12-moss*13-hot*39+violet*10+cold*10;
      if(y<altar.y+560&&Math.abs(x-altar.x)<1100){
        const stone=rise+Math.floor(fracture(x/44,y/36,94)*5)*4-9;
        r=54+stone;gr=61+stone;b=75+stone;
      }
      const arid=unit((1.17-Math.hypot((x-valley[1])/930,(y-valley[2])/580)+.09*(large-.5))*5);
      const loam=rise+traffic*12+Math.floor(lichen*5)*4-10;
      r+=(83+loam-r)*arid;gr+=(72+loam-gr)*arid;b+=(68+loam-b)*arid;
      const grit=unit((51-m)/28)*(1-traffic);
      r+=(78+ash-shade-r)*grit;
      gr+=(73+ash-shade-gr)*grit;
      b+=(72+ash-shade-b)*grit;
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
      kind===ROCK?(below?[62,70,88]:[12,19,38]):kind===ROAD?[150,153,150]:kind===WATER?[44,124,136]:Math.hypot((x-valley[1])/930,(y-valley[2])/580)<1?[75+broad*22,64+broad*22,60+broad*22]:[32+broad*30,60+broad*30,78+broad*26];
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
