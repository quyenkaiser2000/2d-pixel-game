import {clamp,randomFrom} from '../../engine/pixels.js';
import {bridgeDistance,bridgeOffset} from './bridges.js';
import {moonAxis,moonBank,moonIslet,moonObservatory,moonPitch} from './moon-layout.js';
import {paintMoonTurf} from './moon-turf.js';
import {field} from './terrain-field.js';

const pad=14, xs=moonBank.map(([x])=>x), ys=moonBank.map(([,y])=>y);
const left=Math.floor(Math.min(...xs))-pad, right=Math.ceil(Math.max(...xs))+pad;
const top=Math.max(427,Math.floor(Math.min(...ys))-pad);
const bottom=1052, width=right-left+1;
const unit=n=>clamp(n,0,1);

// A vertical screen pixel spans more ground than a horizontal one.
// Rasterize a single distance field in the surface plane. Both sides of
// every corner, including steep and re-entrant banks, share the same lip.
function bankDistances() {
  const scale=1/moonPitch, depth=Math.ceil(pad*moonPitch);
  const distance=new Float32Array(width*(Math.ceil(Math.max(...ys))+pad-top));
  distance.fill(Infinity);
  for(let i=0;i<moonBank.length;i++) {
    const [ax,ay]=moonBank[i], [bx,by]=moonBank[(i+1)%moonBank.length];
    const dx=bx-ax, dy=(by-ay)*scale, length2=dx*dx+dy*dy;
    if(!length2) continue;
    const x0=Math.floor(Math.min(ax,bx))-pad, x1=Math.ceil(Math.max(ax,bx))+pad;
    const y0=Math.max(top,Math.floor(Math.min(ay,by))-depth), y1=Math.ceil(Math.max(ay,by))+depth;
    for(let y=y0;y<=y1;y++) {
      const v=(y-ay)*scale;
      for(let x=x0;x<=x1;x++) {
        const u=x-ax, t=unit((u*dx+v*dy)/length2);
        const d=(u-t*dx)**2+(v-t*dy)**2;
        const k=(y-top)*width+x-left;
        if(d<Math.abs(distance[k])) distance[k]=dx*v-dy*u>0?-d:d;
      }
    }
  }
  return distance;
}

function shoreline(data,marginAt) {
  const cols=Array.from({length:width},()=>({bank:Infinity,lip:0,stop:bottom}));
  const rows=Array.from({length:bottom-top},()=>({min:width,max:-1}));
  const distance=bankDistances();
  for(let i=0;i<distance.length;i++) {
    if(Math.abs(distance[i])>pad*pad) continue;
    const index=i%width, x=left+index, y=top+Math.floor(i/width);
    const soil=field((x+y*.27)/22,(y-x*.17)/17,634);
    const curl=field(x/6,y/5,635);
    const reach=2+soil*7+curl*3.6;
    const d=Math.sign(distance[i])*Math.sqrt(Math.abs(distance[i]));
    if(d>reach) continue;
    const col=cols[index];
    const row=rows[y-top];
    row.min=Math.min(row.min,index);
    row.max=Math.max(row.max,index);
    col.bank=Math.min(col.bank,y);
    col.lip=Math.max(col.lip,y);
    const leaves=field(x/4,y/2,636), grain=field(x,y,637);
    const rock=field((x-y*.33)/16,(y+x*.13)/10,646);
    const bare=unit((.65-soil+.23*leaves-.49*rock)*5)*unit(Math.abs(d)/4);
    const moss=unit((soil+curl*.44+leaves*.37+.39*rock-1.09)*4);
    const ridge=reach-d;
    const fleck=grain>.84 && leaves>.54?34:grain<.17?-10:0;
    const light=Math.floor(curl*4)*4+leaves*13+fleck+Math.floor(rock*6)*4-12+
      (ridge<1?-18:ridge<2.3 && leaves>.43?13:-7);
    data[i*4]=48+light+bare*18-6*moss;
    data[i*4+1]=68+light+bare*10+18*moss;
    data[i*4+2]=83+light+bare*26-5*moss;
    data[i*4+3]=255;
  }
  const first=cols.findIndex(col=>col.lip), last=cols.findLastIndex(col=>col.lip);
  for(let i=first;i<=last;i++) {
    const col=cols[i], x=left+i, y=col.lip;
    // The foremost intersection always hides the far shore. On the two
    // returns, shorten the projected drop as the face becomes edge-on.
    const a=cols[Math.max(first,i-5)], b=cols[Math.min(last,i+5)];
    col.slope=clamp((b.lip-a.lip)/10,-3,3);
    col.side=(x-moonAxis)/moonIslet.rx;
    col.wet=field(x/43,y/31,633)*.76+field(x/8,y/9,635)*.24;
    for(let v=y+10;v<bottom;v+=4) {
      if(marginAt?.(x,v)>0) {col.stop=v-4;break;}
    }
    const spur=field(x/68,y/83,619), chip=field(x/29,y/37,620);
    col.reach=Math.min(col.stop-y+12,(154+spur*77+chip*24)*(1-.26*col.side**2));
  }
  return {cols,rows};
}

// Slate splits into broad facing planes and narrow, darker returns.
// Cross faults cut the rock at different depths so the same joint never
// stretches unbroken from turf to cloud.
function fractures() {
  const random=randomFrom(6592), rock=new Array(width);
  for(let i=0;i<width;) {
    const span=14+Math.floor(random()**1.4*44);
    const block={start:i,span,tone:random()*20-11,facet:.13+random()*.34,
      turn:.59+random()*.29,pitch:17+random()*31,phase:random()*33,tilt:random()*.46-.24};
    rock.fill(block,i,i+span);
    i+=span;
  }
  return rock;
}

function slate(data,k,col,rock,x,y,h) {
  const depth=h/(1+.14*Math.abs(col.slope));
  const u=x+col.side*depth*(.075+.00095*depth);
  const curl=field(u/47,y/64,625)-.5, chip=field(u/8,y/14,626)-.5;
  const bed=field((u-y*.31)/59,(y+u*.4)/34,628);
  const split=field((u-y*.06)/6,y/22,627);
  const grit=field(x/3.2,y/4,629)-.5;
  const grain=(((x*739 ^ y*1531 ^ x*y*71)>>>3)&7)-3;
  const slip=bed+chip*.1;
  const joint=u-left+curl*22+chip*7+Math.floor(bed*5)-2+(slip>.63?17:slip<.26?-12:0);
  const block=rock[clamp(Math.floor(joint),0,width-1)];
  const t=unit((joint-block.start)/block.span), crack=Math.min(t,1-t)*block.span;
  const lamina=(y+x*block.tilt+block.phase+chip*4+grit+curl*11+6*bed)%block.pitch;
  const fold=crack<1?-29:crack<2.2 && t<.5?23:t<block.facet?16:t>block.turn?-20:0;
  const bevel=slip>.63?14:slip>.57?-7:slip<.26?-12:2;
  const cut=(lamina<1.4?-26:lamina<2.7?16:lamina<5?6:0)*unit((split-.21)*3);
  const blade=split>.74?12:split<.19?-14:0;
  const cap=depth-chip*5-grit*.7;
  const lip=cap-3-8*bed-5*t;
  const overhang=cap<1?-13:lip<-3?7:lip<0?-15:lip<3?-28:lip<5 && chip>.1?7:-3;
  const light=block.tone+fold+bevel+cut+blade+overhang+Math.floor(curl*5)*5+
    grit*11+grain*1.6-8*col.side;
  const quartz=unit((split+bed*.54+chip*.45-1.13)*5)*unit((.68-t)*4);
  const vein=unit(1-Math.abs(crack-1.7)*.86)*unit((bed+curl*.63-.65)*5)*unit(1-depth/102);
  const damp=col.wet+grit*.24+chip*.29;
  const moss=unit((damp-.26-Math.max(0,cap)*(crack<3 ? .016 : .034))*5);
  const frond=moss*(cap<2.5 && grit>.03?26:cap<4?3:-9);
  const haze=unit(h/Math.max(1,col.reach));
  const shade=light*(1-.57*haze)+frond+quartz*22;
  data[k]=50+shade+13*haze-11*moss+vein*77;
  data[k+1]=62+shade+18*haze+23*moss+quartz*14+vein*72;
  data[k+2]=92+shade+28*haze-9*moss+quartz*22+vein*97;
  data[k+3]=255*unit((1-haze)*2.3)*unit((col.stop-y)/24);
}

// Project the two side silhouettes independently. A concave section can
// expose several short faces in one column above the main cliff.
function walls(data,rows,cols) {
  const rock=fractures(), exposed=new Uint16Array(width);
  let west=width,east=-1;
  for(let r=0;r<rows.length;r++) {
    const {min,max}=rows[r], y=top+r;
    west=Math.min(min,west+.09+field(1,y/27,648)*.1);
    east=Math.max(max,east-.09-field(2,y/29,648)*.1);
    const low=Math.min(min,Math.ceil(west+field(3,y/13,648)*4));
    const high=Math.max(max,Math.floor(east-field(4,y/15,648)*4));
    for(let i=low;i<=high;i++) {
      const k=(r*width+i)*4;
      if(i>=min && i<=max && y<=cols[i].lip) {
        if(data[k+3]) exposed[i]=y;
        continue;
      }
      const col=cols[i], h=y-exposed[i];
      if(!exposed[i] || h>=col.reach || y>=col.stop) continue;
      slate(data,k,col,rock,left+i,y,h);
      data[k+3]*=unit((Math.min(i-low,high-i)+2)/Math.max(2,h*.14));
    }
  }
}

// Broken sheets have a shallow top plane, a projecting corner and a
// dark return that narrows into the face. The deepest beds bear the piers.
function shelves(data,cols,bridges) {
  const random=randomFrom(4904), sheets=[];
  function fan(i,depth,span,anchor) {
    const pitch=anchor?0:clamp(cols[i].slope*.48,-.58,.58);
    const y=anchor ?? cols[i].lip+depth;
    const positions=anchor?[-.81,.92,0]:[-.74,0,.84];
    for(const offset of positions) {
      const mid=i+Math.round(span*offset);
      const radius=Math.round(span*(offset===0?1:.34+random()*.37));
      const rise=offset===0?0:random()*14-4;
      const level=y+rise+(mid-i)*pitch;
      const height=(anchor?35:17)+random()*17;
      const tilt=pitch+(random()-.5)*(anchor ? .08 : .32);
      const tone=random()*14-9;
      sheets.push({mid,radius,height,tilt,level,tone,anchor});
    }
  }
  for(let i=39;i<width-40;i+=49+Math.floor(random()*50)) {
    const deep=random()<.45;
    fan(i,deep?14+random()*32:random()*6,10+random()*12);
  }
  fan(moonObservatory.x-left+15,10,25);
  fan(moonAxis-left+88,33,19);
  // Follow the spring line used by drawBridgeStructure. Where a bridge
  // pier ends on a slope, let its seat sink into the neighboring strata.
  for(const {moonBank:landing,start,end,along,width:deck} of bridges) {
    if(end<=start) continue;
    const [x,y]=bridgeOffset(along(landing==='end'?end:start),deck/2);
    const i=Math.round(x)-left;
    const span=(end-start)/Math.ceil((end-start)/136);
    const foot=y+clamp(span*.58,34,64)+15;
    if(i<=30 || i>=width-30 || foot<cols[i].lip-4) continue;
    fan(i,0,18,foot);
    for(let u=i-13;u<i+26;u++) {
      const col=cols[u];
      for(let v=Math.max(col.lip,Math.floor(y));v<=foot;v++) {
        const k=4*((v-top)*width+u);
        const offset=u-i-(v-y)*.1;
        const shade=1-.42*unit((18-Math.abs(offset))/9);
        data[k]*=shade;data[k+1]*=shade;data[k+2]*=shade;
      }
    }
  }
  sheets.sort((a,b)=>a.level-b.level);
  for(const {mid,radius,height,tilt,level,tone,anchor} of sheets) {
    for(let dx=-radius;dx<=radius;dx++) {
      const index=mid+dx,col=cols[index],x=left+index,t=dx/radius;
      const corner=Math.max(0,Math.abs(t)-.48);
      const rake=field(x/8,level/5,651)-.5, grit=field(x/3.5,level,652)-.5;
      const plane=level+tilt*dx+rake*4+grit*1.8;
      const run=radius*moonPitch*(anchor ? .72 : .43);
      const rear=Math.round(plane-run*(1-corner*1.6));
      const nose=Math.round(plane+run*(.66-corner*1.7));
      const foot=Math.min(col.stop,nose+height*(1-.57*Math.abs(t))*(.86+rake*.46));
      const damp=field(x/13,level/6,653)*.54+col.wet*.46;
      for(let y=Math.max(rear,col.lip-4);y<foot;y++) {
        const k=4*((y-top)*width+index);
        if(!data[k+3]) continue;
        const h=y-nose, part=unit(h/(foot-nose));
        const fleck=field(x,y,654);
        const slant=t+part*(.27*rake+.39*t);
        const facet=slant<-.78?-13:slant<-.53?22:slant<.08?6:slant<.56?-3:-29;
        const planeLight=y===rear?-15:h===-1?54:h<0?29:h===0?-18:h<=2?-11:0;
        const chip=field((x+y*.27)/4,y/6,655);
        const light=planeLight+facet*(h<0 ? .35 : 1)+Math.floor(chip*5)*4+tone+fleck*10-13;
        const wet=unit((damp+chip*.31+fleck*.18-.78)*6)*unit(1-h/8);
        const shade=unit((part-.76)*4);
        const opacity=.94*unit((1-part)*1.64)*unit((1.1-Math.abs(slant))*6);
        const v=light-21*shade;
        data[k]+=(53+v-11*wet-data[k])*opacity;
        data[k+1]+=(65+v+22*wet-data[k+1])*opacity;
        data[k+2]+=(94+v-8*wet-data[k+2])*opacity;
      }
    }
  }
}

// Silver ferns curl over damp joints. Start each hanging strand at the
// actual rim of its own column, even on a steep flank.
function vines(data,cols,bridges) {
  const random=randomFrom(9836);
  function dot(x,y,r,g,b) {
    const col=cols[x-left];
    if(!col || y>=col.stop-4 || y<col.bank) return;
    const k=4*((y-top)*width+x-left);
    data[k]=r;data[k+1]=g;data[k+2]=b;data[k+3]=255;
  }
  function fern(x,y) {
    for(const dir of [-1,1]) {
      const size=3+Math.floor(random()*5);
      for(let s=0;s<=size;s++) {
        const u=x+dir*s;
        const v=y+Math.round((s/size-.34)**2*size*1.85);
        dot(u+1,v+1,23,47,59);
        dot(u,v,56+s*6,90+s*6,85+s*6);
        if(s%2) {
          dot(u,v+1,47,73,86);
          dot(u+dir,v-1,90+s*6,119+s*5,125+s*4);
        }
      }
    }
  }
  for(let i=24;i<width-24;i++) {
    const col=cols[i];
    if(!col.lip || col.wet<.37 || col.reach<22 || random()>.23) continue;
    if(bridges.some(b=>bridgeDistance(b,left+i,col.lip).side<b.width/2+8)) continue;
    const size=unit((col.wet-.31)*2.26);
    const count=1+Math.floor(random()*size*4);
    const span=Math.min(col.reach*.55,8+size*size*(17+random()*53));
    for(let j=0;j<count;j++) {
      const stem=i+Math.round(random()*8)-4, root=cols[stem];
      const n=Math.min(root.stop-root.lip-8,Math.round(span*(j ? .35+random()*.46 : 1)));
      const phase=random()*6.28, lean=random()*.19-.08;
      let side=random()>.5?1:-1;
      for(let h=0;h<n;h++) {
        const x=left+stem+Math.round((Math.sin(phase+h*.21)-Math.sin(phase))*1.45+h*lean);
        const y=root.lip+h-1;
        dot(x+1,y+1,27,40,61);
        dot(x,y,47,80,81);
        if(random()>.52-h/n*.28) continue;
        side=-side;
        const glow=random()**2*44+19*(1-h/n);
        const spread=1+Math.ceil(random()*(1-h/n)*2.5);
        for(let offset=1;offset<=spread;offset++) {
          const u=x+side*offset,v=y+Math.floor(offset*.54);
          dot(u,v+1,31,55,72);
          dot(u,v,48+glow,89+glow,95+glow);
        }
        dot(x+side*spread,y+1,82+glow,117+glow,116+glow);
        if(random()<.09) {
          dot(x+side*spread,y+2,161,173,224);
          dot(x+side*spread,y+3,108,105,171);
        }
      }
    }
    if(random()<.74) fern(left+i,col.lip);
    i+=4+Math.floor(random()*8);
  }
}

// First layer of the cached 1:1 moon terrain canvas. putImageData does
// not apply its world-to-tile translation, unlike the subsequent paths.
export function drawMoonCliff(ctx,crossings,marginAt) {
  const art=ctx.createImageData(width,bottom-top), {rows,cols}=shoreline(art.data,marginAt);
  walls(art.data,rows,cols);
  const bridges=crossings.filter(b=>b.moonBank);
  shelves(art.data,cols,bridges);
  vines(art.data,cols,bridges);
  paintMoonTurf(art,left,top,marginAt);
  const {e,f}=ctx.getTransform();
  ctx.putImageData(art,left+e,top+f);
}
