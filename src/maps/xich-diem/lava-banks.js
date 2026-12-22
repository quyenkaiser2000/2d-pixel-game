import {pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {outline} from '../tong-mon/inlay-art.js';
import {cell,LAVA,DECK} from './layout.js';

const line=(g,points,color,w=1)=>outline(g,points,color,w,false);
const crowns=['#54323b','#653740','#472b35','#3b2432'];
const facets=['#321928','#291626','#4c202d','#5b2430'];
const mix=([x,y],[u,v],f)=>[x+(u-x)*f,y+(v-y)*f];

// Each half-cell crossing has one profile on both sides of a tile seam.
// The normal points into the melt. Only the far shore shows a vertical
// face; side ledges turn edge-on and the near shore hides its own wall.
function profile(x,y,at){
  const wet=(u,v)=>+(at(u,v)===LAVA);
  const dx=wet(x+12,y)-wet(x-12,y)+wet(x+8,y-8)-wet(x-8,y-8)+wet(x+8,y+8)-wet(x-8,y+8);
  const dy=wet(x,y+12)-wet(x,y-12)+wet(x+8,y+8)-wet(x+8,y-8)+wet(x-8,y+8)-wet(x-8,y-8);
  const len=Math.hypot(dx,dy)||1,nx=dx/len,ny=dy/len;
  const chip=fieldNode(x,y,729),salt=fieldNode(x,y,731);
  const atDepth=(d,z=0)=>[x+nx*d,y+ny*.64*d+z];
  const rise=field(x/69,y/51,153);
  const width=3+field(x/26,y/21,526)*7+salt*3;
  const back=atDepth(-width,-1.5*salt),lip=atDepth(chip*3-1);
  let depth=Math.max(0,ny)*(9+rise*13+salt*3);
  // Don't bridge an inlet or run a tall wall over the opposite rim.
  while(depth>2&&!wet(x+nx*3,y+ny*2+depth))depth-=3;
  const foot=atDepth(2+chip*3,Math.max(0,depth));
  const cooled=field(x/36,y/25,827);
  const crust=3+cooled*10+chip*4;
  const raft=[foot[0]+nx*crust,foot[1]+ny*.57*crust];
  return {back,lip,foot,raft,depth,nx,ny,cooled};
}

// Angular caps break away from the shelf in small clusters. A thin hot
// facet faces the pool while the underside and the occluded side stay dark.
function chip(g,x,y,r,nx,ny,rng){
  const skew=r*(rng()-.55),d=r*(.22+.28*rng());
  const top=[[x-r,y],[x-r*.48,y-d],[x+skew+r*.4,y-d*.85],
    [x+r,y+.1*d],[x+r*.54,y+d],[x-r*.45,y+.8*d]];
  polygon(g,'#201323',top.map(([a,b])=>[a,b+d*.83]));
  polygon(g,crowns[Math.floor(rng()*4)],top);
  polygon(g,'#29162581',[top[0],top[1],top[2],[x+skew,y+.6*d]]);
  const side=ny>.65?3:ny<-.65?0:nx>0?2:5;
  line(g,[top[side],top[(side+1)%6],top[(side+2)%6]],rng()<.36?'#f18344':'#ad5435',r>7?1.15:.8);
}

function bed(g,a,b,seed){
  const rng=randomFrom(seed*79191779);
  const cool=(a.cooled+b.cooled)*.5;
  // Torn skin: fractures stay open on the downstream edge of the clinker.
  const tip=mix(a.raft,b.raft,.15+seed*.7),mid=mix(a.foot,b.foot,.53);
  const front=mix(tip,mid,rng()*.56-.2);
  polygon(g,cool>.5?'#4b1520b2':'#bd2e1284',[a.foot,b.foot,b.raft,front,a.raft]);
  if(cool>.28){
    const left=mix(a.foot,a.raft,.26+rng()*.55);
    const right=mix(b.foot,b.raft,.26+rng()*.55);
    polygon(g,'#321622d6',[a.foot,b.foot,right,front,left]);
    if(seed<.45)line(g,[left,mix(tip,mid,.6),mix(a.foot,a.raft,.24)],seed<.16?'#ff9625':'#bb321b',.86);
    if(rng()<.56)line(g,[front,right],'#f35422b5',1.2);
  }
  for(let i=0;i<6;i++){
    const x=front[0]+rng()*10-5,y=front[1]+rng()*6-3,w=1+rng()**2*4;
    pixel(g,x,y,w,.65+rng(),i===0?'#ffb436':i%3?'#451421bb':'#df421bc9');
  }
  // Local bounce light falls off sharply into the ash behind the rim.
  line(g,[a.back,b.back],'#ff50121a',11);
}

function rock(g,a,b,seed){
  const rng=randomFrom(seed*4294967296);
  const high=(a.depth+b.depth)*.5;
  const heat=field(a.foot[0]/35,a.foot[1]/18,827);
  if(high>1){
    const face=[a.lip,b.lip,b.foot,a.foot];
    polygon(g,facets[Math.floor(seed*4)],face);
    if(seed<.74)line(g,[a.lip,a.foot],'#200f1f',1.2);
    const left=mix(a.foot,a.lip,.16+rng()*.45),right=mix(b.foot,b.lip,.3+rng()*.34);
    polygon(g,'#f546124d',[left,right,b.foot,a.foot]);
    polygon(g,'#e959234d',[a.foot,b.foot,mix(right,b.foot,.39)]);
    if(high>8){
      line(g,[a.lip,mix(a.lip,b.foot,.34),mix(left,a.foot,.45)],'#110f1b90',1.1);
      if(seed>.63)line(g,[left,mix(left,right,.5),mix(a.foot,b.foot,.63)],'#ef632990',.9);
    }
  }
  const cap=[a.back,b.back,b.lip,a.lip];
  polygon(g,crowns[Math.floor(field(a.lip[0]/23,a.lip[1]/21,369)*4)],cap);
  polygon(g,'#23152097',[a.back,mix(a.back,b.back,rng()),b.lip,mix(a.lip,a.back,.76*rng())]);
  line(g,[a.lip,b.lip],high>3?'#8b4640':'#ab482d',1.23);
  const [u,v]=mix(a.foot,b.foot,.2+rng()*.6),p=[u+rng()*2-1,v+rng()*2-1];
  if(seed>.12){
    const glow=[a.foot,p,b.foot];
    line(g,glow,'#f7511d55',4+rng()*4);
    line(g,glow,heat>.55?'#ca3417b9':'#fc651c',1.5+rng());
    if(heat<.58&&seed<.84)line(g,[mix(a.foot,p,rng()),p,mix(b.foot,p,rng())],heat<.36?'#ffed89':'#ffb43a',1+rng()*.62);
    if(rng()<.4)pixel(g,u+1,v+1,1,1,'#ffda65');
  }
  if(seed>.48){
    const [x,y]=mix(a.back,a.lip,.47);
    chip(g,x,y,3+rng()*7,a.nx,a.ny,rng);
    for(let k=0;k<3;k++)chip(g,x+rng()*18-9,y+rng()*7-4,1+rng()*2.6,a.nx,a.ny,rng);
  }
}

// March the same 8-unit cells as navigation. The apron covers the largest
// projected drop, plus the splash of crust at the foot of the wall. Lay
// every raft first so an adjacent projection cannot paint over a cliff.
export function drawBanks(g,left,top,span,at){
  const edges=[],points=new Map(),half=cell/2;
  function cross(x,y){
    const key=y*10000+x;
    if(!points.has(key))points.set(key,profile(x,y,at));
    return points.get(key);
  }
  g.save();g.beginPath();g.rect(left,top,span,span);
  for(let y=top-56;y<=top+span+32;y+=cell)for(let x=left-48;x<=left+span+40;x+=cell){
    const k=at(x,y);
    if(k===DECK){
      if(x>=left&&x<=left+span&&y>=top&&y<=top+span)g.rect(x-half,y-half,cell,cell);
      continue;
    }
    const r=at(x+cell,y),s=at(x,y+cell),t=at(x+cell,y+cell);
    if(r===DECK||s===DECK||t===DECK)continue;
    const a=k===LAVA,b=r===LAVA,c=s===LAVA,d=t===LAVA;
    if(a===b&&a===c&&a===d)continue;
    const p=[];
    if(a!==b)p.push(cross(x+half,y));
    if(b!==d)p.push(cross(x+cell,y+half));
    if(d!==c)p.push(cross(x+half,y+cell));
    if(c!==a)p.push(cross(x,y+half));
    if(p.length===4&&a)p.unshift(p.pop());
    for(let i=0;i<p.length;i+=2)edges.push([p[i],p[i+1],fieldNode(x,y,356+i)]);
  }
  if(edges.length){
    g.clip('evenodd');g.lineJoin='round';
    for(const [a,b,k] of edges)bed(g,a,b,k);
    for(const [a,b,k] of edges)rock(g,a,b,k);
  }
  g.restore();
}
