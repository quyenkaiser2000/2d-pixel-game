import {canvas} from '../../engine/pixels.js';
import {createDungeonTiles} from '../dungeon-tiles.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {landscape,cell,cols,rows,mapWidth,mapHeight,altar,kindAt,ROCK,ROAD,WATER} from './layout.js';

/* Nền Kiếm Trủng, vẽ theo ô 320 px trên lưới điểm ảnh 2 px: đất tro, đường đá phiến, vách đá và Vạn Kiếm Đài. */
export const span=320;
const wall=96; // chiều cao mặt vách nhìn thấy
const hex=text=>text.split(' ').map(c=>[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)));
const soil=hex('23252f 2b2e39 343843 3e424c 494d54 55575a');
const grass=hex('33382e 414834 525a3c 666b46');
const flag=hex('2a2d38 474d59 565d68 666e78 78818a');
const face=hex('12141f 1b1e2b 272b3a 353b4c 485063 626c7e');
const crown=hex('0c0d16 11131d 171a26 1f2331');
const lake=hex('0c2a36 11394a 184e5e 246a77 3d8f95');
const slab=hex('242835 353b49 434a59 525a69 646d7b 7d8792');
const gold=hex('6a4a26 a77c37 dcb564 fbe7a4'), glow=hex('16505b 269097 69dccf d8fff5');
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const pick=(ramp,t)=>ramp[clamp(Math.floor(t*ramp.length),0,ramp.length-1)];

// Kiếm khảm trên đài: thân dọc theo tia, đầu hướng ra ngoài.
function inlay(along,across) {
  if (along<0 || along>1) return;
  const half=along<.16?.022:along<.21?.085:along<.88?.034:.034*(1-along)/.12;
  if (Math.abs(across)>half) return;
  return along<.16?gold[0]:along<.21?gold[2]:Math.abs(across)<.009?glow[2]:across<0?slab[5]:slab[1];
}
function altarPixel(x,y,grain) {
  const dx=(x-altar.x)/altar.rx, dy=(y-altar.y)/altar.ry, r=Math.hypot(dx,dy);
  if (r>1.12) return;
  // Bậc thềm ngoài: mặt bắc sáng, mặt nam đổ bóng.
  if (r>1) {
    const step=(r-1)/.12;
    return step>.86?face[0]:pick(slab,.34+.2*Math.sin(step*9)-dy*.16+grain*.18);
  }
  let a=Math.atan2(dy,dx);
  if (a<0) a+=Math.PI*2;
  if (r>.955 || Math.abs(r-.62)<.012 || Math.abs(r-.235)<.014) return pick(gold,.42-dy*.3+grain*.34);
  if (Math.abs(r-.9)<.006 || Math.abs(r-.66)<.005) return slab[0];
  const sector=Math.PI/4, k=Math.round(a/sector), off=a-k*sector, sword=inlay((r-.27)/.32,Math.sin(off)*r);
  if (sword) return sword;
  if (r<.22) {
    const swirl=Math.sin(a*3+r*34);
    return r<.05?glow[3]:swirl>.72?glow[1]:pick(slab,.3+grain*.2-swirl*.06);
  }
  if (r>.67 && r<.9) {
    // Vòng phù văn: mỗi ô một ký hiệu bốn nét.
    const cells=36, u=a/(Math.PI*2)*cells, n=Math.floor(u), s=u-n, t=(r-.67)/.23;
    if (s<.07) return slab[0];
    if (s>.28 && s<.76 && t>.24 && t<.78) {
      const bit=Math.floor((s-.28)/.16)+3*Math.floor((t-.24)/.18);
      if (fieldNode(n*7+bit,3,820)>.52) return n%3?gold[1]:glow[1];
    }
  }
  const ring=Math.floor(r*9), blocks=8+ring*4, u=a/(Math.PI*2)*blocks+ring*.5, edge=Math.min(r*9-ring,(u-Math.floor(u))*3);
  if (edge<.1) return slab[0];
  return pick(slab,.38+fieldNode(Math.floor(u),ring,821)*.2+grain*.22-dy*.08+(edge<.24?.12:0));
}

function pavement(x,y,near,grain) {
  // Đá phiến so le, càng xa tim đường càng khuyết.
  const row=Math.floor(y/20), shift=fieldNode(row,1,822)*40, long=30+Math.floor(fieldNode(row,2,822)*16);
  const col=Math.floor((x+shift)/long), u=x+shift-col*long, v=y-row*20, id=fieldNode(col,row,823);
  if (near>50*(.52+id*.56)) return;
  if (u<2 || v<2) return flag[0];
  const chip=field(x/9,y/7,824);
  if (chip<.2 && id<.5) return flag[0];
  return pick(flag,.34+id*.3+grain*.26+(v<4||u<4?.16:0)-(v>16?.12:0));
}

export function paintTile(left,top,surface=canvas) {
  const base=surface(span/2,span/2), g=base.getContext('2d'), n=span/2;
  const {margin,road,shore}=landscape();
  const pixels=g.createImageData(n,n), d=pixels.data;
  const sample=(values,x,y)=>{
    const u=clamp(x/cell,0,cols-1.001), v=clamp(y/cell,0,rows-1.001), i=Math.floor(u), j=Math.floor(v), k=j*cols+i, a=u-i, b=v-j;
    return (values[k]*(1-a)+values[k+1]*a)*(1-b)+(values[k+cols]*(1-a)+values[k+cols+1]*a)*b;
  };
  for (let i=0;i<n;i++) {
    const x=left+i*2;
    let foot=Infinity;
    // Đi từ dưới lên: nhớ mép đất gần nhất bên dưới để biết điểm này có nằm trên mặt vách không.
    for (let j=n+wall/2;j>=0;j--) {
      const y=top+j*2, grain=field(x/7,y/5,801);
      const m=sample(margin,x,y)+(grain-.5)*7;
      if (m>0) foot=y;
      if (j>=n) continue;
      let color;
      if (m<=0) {
        const height=foot-y, lip=wall*(.72+field(x/70,3,802)*.34);
        if (height<=lip) {
          const strata=field(x/11,y/46,803)*.6+field(x/4.5,y/20,804)*.4;
          const crack=field(x/19+y/120,y/64,805);
          color=pick(face,.2+strata*.46+height/lip*.26-(crack<.24?.26:0)+(height>lip-5?.3:0)-(height<9?.16:0));
        } else {
          const bump=field(x/42,y/27,806)*.62+field(x/12,y/8,807)*.38;
          color=pick(crown,bump*1.05+(m>-26?.24:0)-(m<-150?.2:0));
        }
      } else {
        const court=Math.abs(y-altar.y)<altar.ry*1.13 && Math.abs(x-altar.x)<altar.rx*1.13 && altarPixel(x,y,grain);
        const w=sample(shore,x,y)+(grain-.5)*5;
        if (court) color=court;
        else if (w>0) {
          const wave=field(x/38+field(x/60,y/30,808)*2,y/9,809);
          color=w<5?flag[3]:w<9?lake[0]:pick(lake,.12+wave*.62+clamp(w/110,0,.2)-(grain<.2?.12:0));
        } else {
          const near=sample(road,x,y);
          const stone=near<60 && w<-14 && pavement(x,y,near+(field(x/33,y/24,810)-.5)*22,grain);
          if (stone) color=stone;
          else {
            const broad=field(x/88,y/60,811), medium=field(x/23,y/15,812);
            const green=field(x/57,y/44,813)+medium*.3+(m<90?.1:0);
            const tone=.12+broad*.42+medium*.3+grain*.2+clamp(m/220,0,.12)-(w>-20?.14:0);
            color=green>.86 && near>70?pick(grass,tone+(grain>.7?.24:0)):pick(soil,tone);
            // Vệt gỉ quanh kiếm chôn sâu.
            if (field(x/31,y/19,814)>.79 && grain>.45) color=[color[0]+22,color[1]+6,color[2]-6];
          }
        }
        // Bóng của vách phía trên đổ xuống chân.
        if (m<34 && sample(margin,x,y-30)<0) color=color.map(c=>c*(.58+m/34*.42));
      }
      const z=(j*n+i)*4;
      d[z]=color[0]; d[z+1]=color[1]; d[z+2]=color[2]; d[z+3]=255;
    }
  }
  g.putImageData(pixels,0,0);
  litter(g,left,top);
  return base;
}

// Mảnh kiếm gãy, sỏi, cỏ khô và giấy bùa rơi: rải theo ô 64 px, giống nhau ở mọi máy.
function litter(g,left,top) {
  const dot=(x,y,w,h,color)=>{ g.fillStyle=color; g.fillRect(Math.round((x-left)/2),Math.round((y-top)/2),w,h); };
  for (let v=Math.floor(top/64)-1;v<=(top+span)/64;v++) for (let u=Math.floor(left/64)-1;u<=(left+span)/64;u++) for (let n=0;n<3;n++) {
    const pick=fieldNode(u*3+n,v,830), x=u*64+fieldNode(u,v*3+n,831)*64, y=v*64+fieldNode(u*3+n,v,832)*64, kind=kindAt(x,y);
    if (kind===ROCK || kind===WATER || ((x-altar.x)/altar.rx)**2+((y-altar.y)/altar.ry)**2<1.3) continue;
    if (pick<.3) { // sỏi
      dot(x,y,3,2,'#14161f'); dot(x,y-2,3,2,'#565d68'); dot(x,y-2,2,1,'#8a939b');
    } else if (pick<.56) { // cỏ khô
      if (kind===ROAD) continue;
      for (let i=0;i<5;i++) { const h=2+Math.floor(fieldNode(u+i,v+n,833)*4); dot(x+i*3,y-h*2,1,h,i%2?'#7f8152':'#54593a'); }
    } else if (pick<.8) { // mảnh lưỡi kiếm
      const s=fieldNode(u+n,v,834)<.5?1:-1, size=4+Math.floor(fieldNode(u,v+n,835)*5);
      for (let i=0;i<size;i++) { dot(x+i*2*s,y-i,1,1,i%4===2?'#97573a':'#a9bcc4'); dot(x+i*2*s,y-i+2,1,1,'#171a26'); }
    } else if (pick<.88) { // giấy bùa
      dot(x,y,3,4,'#d8bf72'); dot(x+2,y+2,1,2,'#8f2630'); dot(x,y+8,3,1,'#171a26');
    }
  }
}

export function createGround() {
  const tiles=createDungeonTiles('kiem-trung',span,paintTile,60);
  const draw=(g,{x,y,width,height})=>tiles(g,Math.max(0,x),Math.max(0,y),Math.min(width,mapWidth-Math.max(0,x)),Math.min(height,mapHeight-Math.max(0,y)));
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
      kind===ROCK?(below?[62,70,88]:[19,21,31]):kind===ROAD?[150,153,150]:kind===WATER?[44,124,136]:[62+broad*30,66+broad*30,76+broad*26];
    d[z]=r; d[z+1]=gr; d[z+2]=b; d[z+3]=255;
  }
  g.putImageData(image,0,0);
  for (const {kind,x,y} of landscape().props) {
    const size={great:5,cairn:5,stele:3,lamp:2,forge:16,tomb:16,gate:10}[kind];
    if (!size) continue;
    g.fillStyle='#10121b'; g.fillRect(x*scale-size/2-1,y*scale-size-1,size+2,size+2);
    g.fillStyle=kind==='lamp'?'#7ff0dd':kind==='great'||kind==='cairn'?'#c4d2d6':'#d8b264'; g.fillRect(x*scale-size/2,y*scale-size,size,size);
  }
  return map;
}
