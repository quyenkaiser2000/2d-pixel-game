import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';
import {arc,outline,wash} from '../tong-mon/inlay-art.js';
import {WATER,DECK,cell} from './layout.js';

// The distance transform extends past each tile by the shading radius
// plus two cells for the far-bank shadow. The river continues under decks.
export function bankProfile(left,top,span,at){
  const radius=5,pad=radius+2,stride=span/cell+2*pad+1;
  const bed=new Float32Array(stride*stride);
  for(let j=0;j<stride;j++)for(let i=0;i<stride;i++){
    const kind=at(left+(i-pad)*cell,top+(j-pad)*cell);
    if(kind!==WATER&&kind!==DECK)continue;
    const n=j*stride+i;
    bed[n]=!i||!j||i===stride-1||j===stride-1?radius:
      Math.min(radius,1+bed[n-1],1+bed[n-stride],Math.SQRT2+bed[n-stride-1],Math.SQRT2+bed[n-stride+1]);
  }
  for(let j=stride-2;j>0;j--)for(let i=stride-2;i>0;i--){
    const n=j*stride+i;
    bed[n]=Math.min(bed[n],1+bed[n+1],1+bed[n+stride],Math.SQRT2+bed[n+stride+1],Math.SQRT2+bed[n+stride-1]);
  }
  return (x,y)=>{
    const u=Math.floor(x/cell),v=Math.floor(y/cell),tx=x/cell-u,ty=y/cell-v;
    const n=(pad+v)*stride+pad+u;
    return (bed[n]*(1-tx)+bed[n+1]*tx)*(1-ty)+(bed[n+stride]*(1-tx)+bed[n+stride+1]*tx)*ty;
  };
}


export function lotus(g,x,y,r,bloom,mauve) {
  ellipse(g,'#0c2d3aa3',x+1,y+2,r*1.18,r*.52);
  arc(g,x,y+2,r*1.27,r*.56,.58,2.65,'#87d5b684',.76);
  g.beginPath();
  g.ellipse(x,y,r,r*.49,0,1.45,7.24);
  g.lineTo(x,y);g.fillStyle=mauve?'#428577':'#599354';g.fill();
  arc(g,x,y,r*.93,r*.45,3.18,5.35,'#b7d586',1.35);
  for(let i=0;i<4;i++)ellipse(g,'#214f4b6e',x+r*Math.cos(i*1.64)*.53,y+r*Math.sin(i*1.64)*.26,r*.19,.92);
  if(!bloom)return;
  wash(g,x,y-4,r*1.9,r*1.13,mauve?'#8dd5ff6a':'#ffd6e55d');
  for(const j of [0,-1,1,-2,2]){
    const u=x+j*r*.46,v=y-r*(1.12-Math.abs(j)*.27);
    polygon(g,mauve?'#9379bd':'#ce6285',[[x,y],[x-4,y-4],[u,v],[x+4,y-4]]);
    polygon(g,mauve?'#e3d6fc':'#ffe5cf',[[x,y-2],[x-2,y-4],[u,v],[x+2,y-4]]);
  }
  ellipse(g,'#fff7a8',x,y-2,2,1);
}

function outcrop(g,x,y,r,rand) {
  const top=y-r*(.29+rand()*.55),w=.47+rand()*.3;
  const a=[x-r,y-r*.18],b=[x-r*w,top],c=[x+r*.26,top-1],
    d=[x+r*.8,top+r*.23],e=[x+r*.34,y],f=[x-r*.66,y+r*.09];
  const base=[x+r*.34,y+r*.45];
  ellipse(g,'#0e3037aa',x+1,y+3,r*1.2,r*.44);
  polygon(g,'#203840',[a,f,e,base,[x-r*.71,y+r*.36]]);
  polygon(g,'#345255',[d,e,base,[x+r*.96,y+r*.16]]);
  polygon(g,'#55716a',[a,b,c,d,e,f]);
  polygon(g,'#849279',[a,b,c,[x+r*.36,top+.21*r],[x-r*.53,y-.12*r]]);
  outline(g,[a,b,c],'#cccf9b9c',1,false);
  if(rand()>.38)for(let k=0;k<6;k++){
    const u=x-r*.75+rand()*r,v=top+rand()*r*.29;
    ellipse(g,'#364f3d',u,v+1.5,r*.26,1.7);
    ellipse(g,k%3?'#678643':'#9caa60',u,v,r*.21,1.55);
  }
}

// Seed over the apron around each tile too: a reed above or a shadow below
// the tile must see the exact same jitter, rock facets and bloom sizes.
export function drawBanks(g,left,top,span,at,grid){
  for(let y=top-40;y<=top+span+40;y+=8)for(let x=left-40;x<=left+span+40;x+=8){
    const kind=at(x,y);
    if(kind===DECK)continue;
    if(kind===WATER){
      const rand=randomFrom(x*839+y*1307);
      if(rand()>.036||at(x,y-16)!==WATER||at(x+16,y)!==WATER||at(x-16,y)!==WATER||
         at(x,y+14)!==WATER||at(x,y+35)===WATER&&at(x+40,y)===WATER&&at(x-40,y)===WATER)continue;
      if(grid ? !grid.lotusAt?.(x,y) : y<2220&&x>1310&&x<2140)continue;
      lotus(g,x,y,4+rand()*6,rand()<.28,x<3600);
      continue;
    }
    if(at(x+8,y)!==WATER&&at(x-8,y)!==WATER&&at(x,y+8)!==WATER&&at(x,y-8)!==WATER)continue;
    const rand=randomFrom(x*973+y*379),u=x+rand()*6-3,v=y+rand()*6-3;
    const patch=field(x/43,y/31,87);
    if(patch>.32&&rand()<.68)outcrop(g,u,v,2+rand()**2*14,rand);
    if(patch<.5||rand()<.28){
      const size=4+rand()*15;
      ellipse(g,'#162d32ac',u,v,7,2);
      for(let n=-3;n<=3;n++){
        const a=u+n+rand()*2,h=size*(.48+rand()*.65),b=a+n*h*.16;
        polygon(g,'#284b42',[[a-2,v],[a+1,v],[b,v-h]]);
        polygon(g,n%2?'#89ac5a':'#b9bf68',[[a-1,v-h*.21],[a+.4,v-h*.31],[b,v-h]]);
        if(n===0&&size>14){
          ellipse(g,'#693e31',b,v-h,1.5,4);
          ellipse(g,'#ffc56e',b-.6,v-h-2,.78,1.8);
        }
      }
    }
  }
}
