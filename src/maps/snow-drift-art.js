import {pixel,polygon,randomFrom} from '../engine/pixels.js';
import {dryCreekEdge,lakeEdge} from './snow-expansion.js';
import {bankWidth} from './snow-river.js';
import {seededClearings} from './snow-camp-layout.js';
import {field} from './tong-mon/terrain-field.js';
import {outline,wash} from './tong-mon/inlay-art.js';

const stroke=(g,p,c,w)=>outline(g,p,c,w,false);

// The wind cuts a long uneven cornice. Its lit upper surface fades into
// untouched powder. The small lee face catches blue light from below.
function snowbank(g,x,y,r,h,slope,rand) {
  const n=Math.ceil(r*.39),ridge=[],back=[],toe=[],shade=[];
  const bend=(rand()-.36)*r*.29,phase=rand()*6.28;
  for(let i=0;i<=n;i++) {
    const t=2*i/n-1,f=1-t*t,u=x+r*t;
    const curl=bend+Math.sin(phase+t*4.3)*h*.51+(rand()-.5)*h*.26;
    const v=y+r*t*slope+f*curl;
    const rise=h*f*(.68+.21*Math.sin(phase*3+t*9)+rand()*.29);
    ridge.push([u,v-rise]);
    back.push([u-rise*.72,v-rise*(2+rand()*.47)]);
    toe.push([u+rise*.55,v+rise*.18]);
    shade.push([u+rise,v+rise*.84]);
  }
  const band=(top,bottom,c)=>polygon(g,c,[...top,...bottom.toReversed()]);
  const crown=g.createLinearGradient(x-r,y,x+r,y);
  crown.addColorStop(0,'#edf9ff0a');
  crown.addColorStop(.38,'#f3fdffb4');
  crown.addColorStop(1,'#d5f1ff26');
  band(ridge,shade,'#5375a330');
  band(ridge,toe,'#658ab683');
  band(back,ridge,crown);
  for(let i=1;i<n;i++) {
    const [a,b]=ridge[i],[u,v]=toe[i];
    if(rand()<.38) polygon(g,'#5483a949',[ridge[i-1],[a,b],[u,v],toe[i-1]]);
    if(rand()<.64) stroke(g,[ridge[i-1],[a,b]],'#f9ffffb9',1.07);
    if(rand()<.47) pixel(g,a-2,b-1-rand()*h,1+rand()*5,1,'#fbfffbb0');
    if(rand()<.46) pixel(g,u,v,1+rand()*3,1,'#b5d2e0a6');
    if(rand()<.17) {
      const w=1+rand()*3;
      pixel(g,u+1,v+2,w+1,1,'#6888a980');
      pixel(g,u,v+1,w,1,'#f2ffffc4');
    }
  }
}

// Where the crest has been scoured clean, show a shallow pocket of soil.
// Broken snow, frozen sedge and lichen interrupt the exposed edge.
function tundra(g,x,y,r,d,rand) {
  const top=[],bottom=[],rim=[];
  const n=Math.ceil(r*.74),tilt=(rand()-.5)*d;
  for(let i=0;i<=n;i++) {
    const t=2*i/n-1,q=d*(1-t*t),u=x+t*r,v=y+t*tilt;
    top.push([u,v-q*(.25+rand()*.67)]);
    bottom.push([u,v+q*(.35+rand()*.48)]);
    rim.push([u,v+q*(.93+rand()*.36)]);
  }
  wash(g,x,y,r*1.17,d*1.65,'#5e6d7266');
  polygon(g,'#67839a79',[...top,...rim.toReversed()]);
  polygon(g,rand()>.5?'#77786589':'#75676a83',[...top,...bottom.toReversed()]);
  stroke(g,top,'#44597369',.86);
  stroke(g,rim,'#eefffe98',.94);
  for(let i=1;i<n;i++) {
    const [u,a]=top[i],b=bottom[i][1];
    const v=a+rand()*(b-a);
    pixel(g,u,v,1+rand()*3,1,i%2?'#46454d80':'#c5b78acd');
    if(i%4===1) {
      const m=u+(rand()-.5)*5;
      pixel(g,m,a-d*.4,2,1,'#5c796680');
      pixel(g,m+1,a-d*.4,1,1,'#decd94a3');
    }
    if(rand()>.55) pixel(g,u-1,a-1,1+rand()*3,1,'#e1f4ffe3');
    if(rand()<.24) {
      pixel(g,u-1,b-1,4,1,'#86a8be');
      pixel(g,u,b-2,3,1,'#e9f7fe');
    }
  }
}

// Short striations within a patch follow the prevailing wind.
function crust(g,x,y,r,slope,rand) {
  const n=1+Math.floor(rand()*3);
  for(let j=0;j<n;j++) {
    const w=(.24+rand()*.57)*r,u=x+(r-w)*(rand()-.5)*2;
    const v=y+slope*(u-x)+j*2.6-3+rand()*2;
    const a=[u-w,v-slope*w],b=[u+w,v+slope*w];
    polygon(g,'#5f91b43e',[a,[u-1,v-1],b,[u+2,v+1]]);
    polygon(g,'#faffff89',[a,[u-w*.24,v-1-rand()*1.9],b,[u,v-.68]]);
    if(rand()<.51) pixel(g,u+w*.34,v-1,1+rand()*2,1,'#f3ffffbd');
  }
}

export function paintDrifts(g,{mapWidth,mapHeight,trailDistance,leavesFootprint,riverX,objects}) {
  const rand=randomFrom(76187);
  // Check the whole footprint before painting, including the long tips of
  // each drift. The map uses the same walkable snow mask for footprints.
  const protectedAreas=[...seededClearings.map(({x,y})=>({x,y,rx:114,ry:80})),
    ...objects.filter(o=>o.type==='crag')];
  function clear(x,y,w,h) {
    if(trailDistance(x,y)<26 || !leavesFootprint(x,y)) return false;
    if(x-w<500 && x+w>110 && Math.abs(y-292)<h+24) return false;
    for(const a of protectedAreas) {
      const dx=Math.max(0,Math.abs(x-a.x)-w);
      if(dx>=a.rx) continue;
      const dy=Math.max(0,Math.abs(y-a.y)-h);
      if((dx/a.rx)**2+(dy/a.ry)**2<1) return false;
    }
    // On the long diagonal reaches both banks can cross an entire patch
    // between samples. Every scan must remain on the original side.
    const bank=x<riverX(y)?-1:1;
    const rows=Math.ceil(h/6);
    for(let j=0;j<=rows;j++) {
      const v=y-h+2*h*j/rows;
      if((x-riverX(v))*bank<w+bankWidth(v)+13) return false;
    }
    const steps=Math.ceil(w/7);
    for(let i=0;i<=steps;i++) {
      const u=x-w+2*w*i/steps;
      for(let j=-1;j<=1;j++) {
        const v=y+h*j;
        if(trailDistance(u,v)<30 || !leavesFootprint(u,v) ||
            dryCreekEdge(u,v)<35 || lakeEdge(u,v)<1.13) return false;
      }
    }
    return true;
  }

  g.save();
  g.lineJoin='round';
  // Broad low ridges on exposed high ground. Warm hollows and the forest
  // floor have smaller drifts with scattered patches of exposed tundra.
  for(let i=0;i<2850;i++) {
    const x=rand()*mapWidth,y=rand()*mapHeight;
    const exposure=field(x*.007,y*.013,618);
    const wind=(field(x*.004,y*.007,440)-.5)*.39-.04;
    const high=x>1460 && y<925;
    const thaw=x>1710 && y>1040 && y<1520;
    if(i<795) {
      const r=19+(high?47:35)*rand(),h=2.2+exposure*(high?5:3.8);
      if(exposure>.21 && clear(x,y,r+5,r*(Math.abs(wind)+.22)+h*2.33)) snowbank(g,x,y,r,h,wind,rand);
    } else if(exposure<.29 && !high && rand()<(thaw?.76:.36)) {
      const r=9+rand()*12,d=2.7+rand()*3;
      if(clear(x,y,r*1.2,d*1.7)) tundra(g,x,y,r,d,rand);
    } else {
      const r=4+rand()*14;
      if(clear(x,y,r+2,9)) crust(g,x,y,r,wind,rand);
    }
  }
  for(const o of objects) {
    if((o.type!=='tree' && o.type!=='rock') || o.buried || rand()>.62) continue;
    const rock=o.type==='rock',x=o.x+(rock?11:8)*o.size,y=o.y+o.ry;
    const r=(rock?14:8)+rand()*9;
    if(!clear(x,y,r+5,15)) continue;
    if(!rock && rand()>.53) tundra(g,x-r*.23,y,r*.82,3.8,rand);
    else snowbank(g,x,y,r,2+rand()*2,-.08,rand);
  }
  g.restore();
}
