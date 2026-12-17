import {canvas,clamp,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {dryCreekX,frozenCrossings,lakeEdge} from './snow-expansion.js';
import {bankWidth,openWidth} from './snow-river.js';
import {field} from './tong-mon/terrain-field.js';
import {outline,path,TAU,wash} from './tong-mon/inlay-art.js';

import {frost} from './snow-landmarks.js';
import {iceFringe} from './snow-rime.js';

const line=(g,points,color,w)=>outline(g,points,color,w,false);

// The same eight shoulders define the upper lip, exposed rock and contact
// with the snow. Upper-left sunlight is warmer than the blue water bounce.
const shoulders=[[-1,0],[-.68,-.33],[-.17,-.47],[.64,-.35],[.97,.01],[.56,.32],[-.2,.39],[-.84,.23]];
const strata=['#16263e','#2d455f','#486881','#7898ad'];
const between=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];

export function bankStone(g,x,y,r,rng,warm=false) {
  // Preserve the spring's original height, eight coordinate pairs and snow
  // draw. Weathering has an independent seed, so no later stones move.
  const rise=r<4?.16:.62;
  const h=r*((warm?.19:.23)+rise*rng());
  const detail=randomFrom(Math.round(713*x+2021*y));
  const lip=.55+detail()*.39,shift=r*(detail()-.5)*.48;
  const tilt=.38*(detail()-.5);
  const foot=shoulders.map(([a,b])=>[x+r*(a+(rng()-.5)*.23),y+r*(b+(rng()-.5)*.14)]);
  const cap=foot.map(([u,v])=>[x+(u-x)*lip+shift,v-h+tilt*(u-x)-h*.14*detail()]);
  const snow=rng()<(warm?.84:.95);
  const front=warm?y<0:y<171;
  const wet=front && warm;
  const glint=wet?'#74d2c7':'#aac7db';
  const base=foot.slice(4).concat([foot[0]]);
  if(r>4) {
    wash(g,x+r*.24,y+r*.18,r*1.6,r*.72,'#112741ab');
    polygon(g,'#172f5038',foot.map(([u,v])=>[u+h*.52,v+h*.24]));
  }
  polygon(g,'#16263e',foot);
  for(let i=4;i<8;i++) {
    const j=(i+1)%8;
    const a=cap[i],b=cap[j],c=foot[j],d=foot[i];
    polygon(g,strata[i-4],[a,b,c,d]);
    if(r<4) continue;
    const sliver=between(b,c,.3+detail()*.57);
    const cut=between(a,b,.32+detail()*.45);
    polygon(g,'#b2d1dc45',[cut,b,sliver,between(c,d,.31)]);
    polygon(g,'#111c37a1',[a,between(a,b,.22),between(a,d,.58),d]);
    polygon(g,'#15253a72',[between(a,d,.64),between(b,c,.85),c,d]);
    line(g,[a,between(a,d,.65)],'#16263ea0',.73);
  }
  polygon(g,'#7898ad',cap);
  const peak=between(cap[2],cap[6],.21+.47*detail());
  polygon(g,'#aac7db',[cap[0],cap[1],cap[2],peak,cap[7]]);
  polygon(g,'#486881',[cap[3],cap[4],cap[5],peak]);
  line(g,[cap[0],cap[7],cap[6],cap[5]],glint,.76);
  if(r>5) {
    // Fold the main fault across the high point, then branch off down
    // either the sunlit bevel or the right-hand shaded one.
    const j=detail()<.5?5:6;
    const elbow=between(cap[j],foot[j],.46);
    elbow[0]+=(detail()-.5)*r*.32;
    const crack=[cap[2],peak,between(cap[j],peak,.44),cap[j],elbow,foot[j]];
    crack[2][0]-=r*.18;
    line(g,crack.map(([u,v])=>[u-.65,v]),'#bccfdc94',.82);
    line(g,crack,'#16263ec9',.88);
    line(g,[elbow,between(cap[j+1],foot[j+1],.71)],'#233d55b2',.61);
    g.save();
    path(g,[...cap.slice(0,5),...base]);
    g.clip();
    // The bed is stratified, but the cap fractures at a steeper angle.
    const z=y-h*.39;
    const vein=[[x-r,z],[x-r*.51,z+.12*r],[x+r*.06,z],[x+r*.17,z+r*.1],[x+r,z-.07*r]];
    line(g,vein,'#102e47ae',.82);
    line(g,vein.slice(1,4).map(([u,v])=>[u,v+.74]),wet?'#84e7d587':'#b8d5ef82',.69);
    for(let i=0;i<r*1.85;i++) {
      const u=x+r*(detail()*2-1),v=y-h+(detail()-.2)*h*1.5;
      pixel(g,u,v,detail()*2+.62,1,i%3?'#0b223861':'#d8eef189');
    }
    g.restore();
  }
  line(g,base,'#132942b8',.93);
  if(r>4 && front) {
    // Short broken caustics sit on the wet lower plane, not the snow.
    line(g,[between(cap[6],foot[6],.84),between(cap[5],foot[5],.84)],glint,.74);
    if(wet) {
      const sheen=base.slice(0,4).map(([u,v])=>[u,v+.5]);
      line(g,sheen,'#186379b8',1.4);
      line(g,sheen.slice(1,3),'#b5f2e99e',.77);
    }
    for(let n=0;n<3;n++) {
      const px=x+(detail()-.5)*r*1.36,py=y+r*(.4+detail()*.37);
      pixel(g,px,py,1+detail()*.61*r,1,wet?'#8de7d397':'#d3f9ff80');
    }
  }
  if(snow) {
    const depth=.4+r*(warm?.105:.17);
    const retreat=warm?.4+detail()*.6:1.03;
    const top=cap.map(([u,v],i)=>{
      const t=i>3?retreat:1;
      return [x+shift+(u-x-shift)*(i===4?retreat:1),y-h+(v-y+h)*t-depth*(.8+.31*detail())];
    });
    if(r>5) {
      const ridge=between(top[5],top[6],.42);
      ridge[1]+=r*(detail()-.36)*.33;
      top.splice(6,0,ridge);
      if(!warm && h>4.7) {
        const [u,v]=ridge;
        const len=Math.min(h*.68,y+r*.23-v-depth-1);
        iceFringe(g,u,v+depth*.69,.85,len);
        iceFringe(g,u+1.76,v+depth*.53,.55,len*.75);
      }
      frost(g,top,depth);
    } else {
      polygon(g,'#e4f5ff',top);
    }
  }
  if(r>5 && !front) {
    const [u,v]=foot[6],s=r*(.39+.53*detail());
    for(let i=0;i<3;i++) {
      const a=u+r*(detail()*2-1),b=v+detail()*r*.2;
      pixel(g,a,b,detail()*2+1,1,'#67829b');
      pixel(g,a-.7,b-1,1.7,1,'#f3fbff');
    }
    frost(g,[[u-s,v-.44],[u-s*.38,v-r*.21],[u+s*.18,v-r*.12],[u+s,v-.6],
      [u+s*.46,v+1],[u-s*.34,v+1.25]],.79);
  }
}

function lakeStones(g,shore) {
  // Low shattered scree embedded in the shore, with open reaches at the
  // western wolf approach and beneath the eastern cascade.
  const rng=randomFrom(39721);
  const rocks=[];
  for(const [i,size] of [[6,9],[18,6],[43,7],[68,5],[85,11],[102,6],[123,8],
    [134,7],[166,6],[187,10],[211,12],[218,6],[236,10],[254,7]]) {
    const [x,y]=shore[i];
    const u=x+(x-902)*.023,v=y+(y-171)*.029;
    rocks.push([u,v,size]);
    for(let k=0;k<6;k++) {
      const [a,b]=shore[i+Math.floor(rng()*10)-4];
      const s=.992+rng()*.046;
      rocks.push([902+(a-902)*s,171+(b-171)*s,1.5+rng()**2*size*.47]);
    }
  }
  rocks.sort((a,b)=>a[1]-b[1]);
  for(const [u,v,r] of rocks) bankStone(g,u,v,r,rng);
}

function fracture(g,rng,x,y,direction,reach,width,fork=true) {
  const turns=fork?5:3;
  for(let i=0;i<turns;i++) {
    const len=reach/turns*(.68+rng()*.62);
    const a=direction+(rng()-.5)*1.17;
    const u=x+Math.cos(a)*len,v=y+.56*Math.sin(a)*len;
    const size=width*(1-i*.76/turns);
    line(g,[[x,y],[u,v]],'#16436485',size*1.65);
    line(g,[[x,y-.53],[u,v-.53]],'#defcffe0',size);
    if(fork && i<turns-1 && rng()<.58) {
      fracture(g,rng,u,v,direction+(rng()>.5?-1:1)*(1+rng()),reach*(.18+rng()*.21),size*.65,false);
    }
    x=u;y=v;
  }
}

function floe(g,rng,x,y,r,depth,snow) {
  const shape=Array.from({length:8},(_,i)=>{
    const a=TAU*(i+rng()*.47)/8,s=r*(.72+.3*rng());
    return [x+Math.cos(a)*s,y+Math.sin(a)*s*.57];
  });
  polygon(g,'#1c3b5c77',shape.map(([u,v])=>[u+1.6,v+depth+.7]));
  polygon(g,snow?'#557e98':'#436178',shape.map(([u,v])=>[u,v+depth]));
  polygon(g,snow?'#b2d9ea':'#829daf',shape);
  if(snow) polygon(g,'#ebfafc',shape.map(([u,v])=>[x+(u-x)*.89-.16,y+(v-y)*.8-r*.087]));
  line(g,shape.slice(3,7),snow?'#faffff':'#ccdade',.67);
}

// Low sun crosses the frozen surface at a grazing angle. The glints
// are interrupted where the ice fractured or trapped a pocket of air.
function packIce(g,shore) {
  const rng=randomFrom(7182);
  for(const [x,y,w,h] of [[753,131,91,53],[975,205,113,55],[1111,146,83,48]]) {
    wash(g,x,y,w,h,'#67efd675');
  }
  for(let i=0;i<shore.length;i+=5) {
    const [x,y]=shore[i],w=6+rng()*19,h=6+rng()**2*39;
    const a=Math.atan2(171-y,902-x);
    const far=[x+h*Math.cos(a),y+h*.66*Math.sin(a)];
    const plate=[shore[(i+5)%shore.length],[x,y],[far[0]-w*.37,far[1]],[far[0]+w*.49,far[1]-3]];
    polygon(g,i%3?'#a7f1ed38':'#12436631',plate);
    line(g,plate.slice(1,3),'#b9f9fb65',.7);
  }
  for(let i=0;i<42;i++) {
    const x=650+rng()*527,y=52+rng()*220;
    const w=8+rng()**3*62,h=6+rng()**2*22;
    polygon(g,i%4?'#d2fffa18':'#164b7c1c',[[x,y],[x+w,y-2],[x+w-h,y+h*.61],[x-h,y+h*.73]]);
    if(i%3===1) pixel(g,x,y,w*.75,1,'#c2fffb5f');
    for(let j=0;j<6;j++) {
      const u=x+rng()*17,v=y+rng()*8,r=.67+rng()**2*2.6;
      ellipse(g,'#194e735f',u,v+1,r,r*.58);
      ellipse(g,'#c0fdff70',u,v,r,r*.58);
      if(r>1.6) pixel(g,u-1,v-1,1,1,'#efffffcc');
    }
  }
  for(let x=770;x<1180;x+=19+rng()*116) {
    const w=6+rng()*36;
    const sheen=g.createLinearGradient(x,54,x-124,268);
    sheen.addColorStop(0,'#98d0ff00');
    sheen.addColorStop(.62,'#cfebff33');
    sheen.addColorStop(1,'#ccfff10d');
    for(const [dx,span] of [[0,w],[w+3,2],[w+9,w*.12]]) {
      polygon(g,sheen,[[x+dx,54],[x+dx+span,54],[x+dx+span-124,268],[x+dx-124,268]]);
    }
  }
}

function lake(g) {
  const rng=randomFrom(9443);
  // Invert the same warped ellipse as the sliding surface, then narrow
  // the snow shelf at the waterline where the ground turns to solid ice.
  const shore=Array.from({length:300},(_,i)=>{
    const a=i*TAU/300,dx=246*Math.cos(a),dy=101.2*Math.sin(a);
    let lo=.73,hi=1.21;
    for(let j=0;j<9;j++) {
      const k=(lo+hi)*.5;
      if(lakeEdge(902+dx*k,171+dy*k)<.94) lo=k;
      else hi=k;
    }
    const r=lo+.012*Math.sin(a*23)+.008*Math.cos(a*51)+(rng()-.5)*.012;
    return [902+dx*r,171+dy*r];
  });
  const edge=(points,k,h)=>points.map(([x,y])=>[902+(x-902)*k,171+(y-171)*k+h]);
  g.save();
  path(g,shore);g.clip();
  const shade=g.createLinearGradient(0,61,0,276);
  shade.addColorStop(0,'#153957b8');
  shade.addColorStop(.55,'#1e749888');
  shade.addColorStop(1,'#a6ffff57');
  g.fillStyle=shade;
  g.fillRect(635,40,540,249);
  packIce(g,shore);
  for(let i=0;i<690;i++) {
    const x=650+rng()*490,y=58+rng()*215;
    const w=rng()**3*11+1;
    pixel(g,x,y,w,1,i%3?'#4b8cbc4d':'#c7ffff68');
  }
  // Stress fractures start at a pressure ridge. The taper and branch
  // direction follow the impact, rather than repeating a common glyph.
  for(let i=0;i<shore.length;i+=13+Math.floor(rng()*24)) {
    const [x,y]=shore[i];
    const a=Math.atan2((171-y)*1.9,902-x);
    fracture(g,rng,x,y,a+rng()-.5,27+rng()*61,.97);
  }
  for(const [x,y] of [[785,145],[975,207],[929,107]]) {
    for(let k=0;k<3;k++) fracture(g,rng,x,y,k*TAU/3+rng()*.78,12+rng()*28,.69);
    ellipse(g,'#ccfffcb2',x,y,1.4,.83);
  }
  g.restore();

  const ring=shore.concat([shore[0]]);
  line(g,edge(ring,.986,1.7),'#24527552',5.75);
  line(g,edge(ring,.995,1.2),'#315b806b',2.62);
  line(g,edge(ring,1,-.6),'#d7fbffbd',1.4);
  for(let i=0;i<ring.length-2;) {
    const next=i+2+Math.floor(rng()*12);
    const section=ring.slice(i,next+1);
    const sun=i<150;
    const lip=edge(section,1.005+rng()*.009,sun?-.6:-2.32);
    const back=edge(section,1.044+rng()*.022,-.82);
    polygon(g,sun?'#8ebed59e':'#345a7399',[...back,...section.toReversed()]);
    polygon(g,'#e7f7ffba',[...back,...lip.toReversed()]);
    line(g,lip,sun?'#f5ffff':'#acd8eb',.92);
    if(rng()<.81) {
      const [x,y]=section[1];
      const count=1+rng()**2*5;
      for(let k=0;k<count;k++) {
        const r=1+rng()*5;
        floe(g,rng,x+(rng()-.5)*19,y+(rng()-.5)*11,r,.75+rng(),true);
      }
    }
    i=next+Math.floor(rng()*5);
  }
  lakeStones(g,shore);
}

// The inner edge of the ice and the outer foot of the bank have
// independent widths. Sample both in the same space as the collision map.
function channelBed(g,riverX,start,height) {
  const mid=new Float32Array(height),span=new Float32Array(height);
  let left=Infinity,right=-Infinity;
  for(let y=0;y<height;y++) {
    const row=start+y+.5,bound=bankWidth(row)+4;
    mid[y]=riverX(row);
    span[y]=openWidth(row);
    left=Math.min(left,Math.floor(mid[y]-bound));
    right=Math.max(right,Math.ceil(mid[y]+bound));
  }
  // Only sample the wet pixels. Coordinates along the current keep the
  // long streaks parallel even through the narrow bends.
  const width=right-left+1;
  const bed=canvas(width,height),ctx=bed.getContext('2d');
  const image=ctx.createImageData(width,height);
  const pixels=image.data;
  for(let y=0;y<height;y++) {
    const x0=mid[y]-left,w=span[y];
    const row=start+y,shoal=field(row/63,0,118);
    const drift=3*Math.sin(row*.071)+2*Math.sin(row*.119);
    const bound=bankWidth(row+.5)+3;
    for(let x=Math.floor(x0-bound);x<=x0+bound;x++) {
      const i=4*(y*width+x);
      const inset=w-Math.abs(x-x0);
      pixels[i+3]=255;
      if(inset<-3) {
        // Underpaint the shelf as well, closing seams between the
        // antialiased faces of ice on nearly horizontal stretches.
        pixels[i]=138;
        pixels[i+1]=184;
        pixels[i+2]=204;
        continue;
      }
      const u=(x-x0)/w;
      const lane=u*21+drift;
      const bedrock=field(lane*.095,row*.042,486);
      const wave=field(lane*.19,row*.26,814);
      const streak=field(lane*.43,row*.065,1793);
      const shade=clamp((5-inset)/5,0,1);
      const depth=clamp(Math.abs(u+.13*Math.sin(row*.047))*.82+.48*(bedrock-.51),0,1);
      const light=Math.floor((4*bedrock+wave*3+streak*2-4)*1.44)*3;
      const tint=depth+.52*shoal;
      pixels[i]=22+15*tint+light-5*shade;
      pixels[i+1]=64+66*tint+light-44*shade;
      pixels[i+2]=87+52*tint+light-29*shade;
    }
  }
  ctx.putImageData(image,0,0);
  g.save();
  g.imageSmoothingEnabled=false;
  g.drawImage(bed,left,start);
  g.restore();
}

// Keep consistent spacing in the camera's oblique ground plane. On the
// diagonal reach the centre moves over six units along x per unit of y.
function riverStep(riverX,y) {
  return 1/Math.hypot(1,.29*(riverX(y+1)-riverX(y-1)));
}

function current(g,riverX,height) {
  const rand=randomFrom(5873);
  const point=(lane,y)=>[riverX(y)+openWidth(y)*lane,y];
  for(let y=3;y<height;y+=(2+rand()*6)*riverStep(riverX,y)) {
    const lane=(rand()-.5)*1.64;
    const [x,v]=point(lane,y);
    // Underwater pebbles have a short blurred edge of reflected daylight.
    if(Math.abs(lane)>.33 && rand()<.71) {
      const r=1.4+rand()**2*5.6;
      const rock=[[x-r,v],[x-r*.45,v-r*.62],[x+r*.36,v-r*.46],[x+r,v],[x+r*.52,v+r*.53],[x-r*.36,v+r*.32]];
      polygon(g,'#0b334959',rock);
      line(g,rock.slice(0,3),'#80c1b762',.8);
      pixel(g,x-1,v,1+r*.43,1,'#55969373');
    }
    if(rand()<.28) {
      const len=(8+rand()*17)*riverStep(riverX,y);
      const turn=rand()*.26-.13;
      const ribbon=Array.from({length:8},(_,i)=>point(lane+turn*Math.sin(i*.5),y+i*len/7));
      line(g,ribbon,'#92ead919',2.9);
      line(g,ribbon.slice(1,6),'#b5fdef56',.75);
      line(g,ribbon.slice(2,5).map(([a,b])=>[a+2,b]),'#b6fbe85e',.73);
    }
    const glint=1+rand()**2*6;
    pixel(g,x-glint*.5,v,glint,1,rand()<.42?'#c6f7f163':'#85e4d641');
    if(rand()<.11) {
      pixel(g,x-2,v-2,2,1,'#defffbbb');
      pixel(g,x+1,v-1,1,1,'#f4fff7ce');
      pixel(g,x-1,v+1,3,1,'#a6f8e994');
    }
  }
}

function riverBank(g,riverX,height,side,bridgeY) {
  const rand=randomFrom(3001+side),foot=[],lip=[],rim=[],crest=[],bank=[];
  const seed=1272+side;
  for(let y=0;y<=height+2;y+=2.43*riverStep(riverX,y)) {
    const x=riverX(y),open=openWidth(y),width=bankWidth(y);
    const s=field(y/26,x/39,seed),chips=field(y/5,x/9,seed+7);
    const drift=field(x/11,y/11,seed+11)-.5;
    const angle=(riverX(y+1)-riverX(y-1))*.5;
    const ledge=x+side*(open+clamp((chips-.5)*5+drift*6,-3,2));
    const face=clamp(1.4+1.13*angle*side+2.2*s,.47,(width-open)*.29);
    const atBank=x+side*width;
    const snow=x+side*(open+(width-open)*(.34+.36*s+drift*.22));
    foot.push([ledge-side*.89,y]);
    lip.push([ledge+side*face,y]);
    rim.push([snow,y]);
    crest.push([snow+side*clamp(1+rand()*2.34+angle*side,.45,(width-open)*.2),y]);
    bank.push([atBank+side*(1.2+chips*6.9),y]);
  }
  const fill=(a,b,color)=>polygon(g,color,[...a,...b.toReversed()]);
  const copy=(a,x,y)=>a.map(([u,v])=>[u+x,v+y]);
  line(g,copy(foot,-side*1.7,1),'#0e304166',3.6);
  fill(foot,lip,'#366884');
  fill(lip,rim,side>0?'#99cad9':'#6aa1b8');
  fill(rim,crest,'#526f8c');
  fill(crest,bank,'#c4dfeb');
  line(g,bank,'#e6f6f986',1);
  line(g,rim,'#345d7780',1.48);
  for(let i=0;i<lip.length-1;i++) {
    const j=i+1;
    if(rand()<.53) {
      polygon(g,rand()<.5?'#4882ad6b':'#e0fffa7d',[lip[i],lip[j],rim[Math.min(i+Math.floor(rand()*4),rim.length-1)]]);
      polygon(g,rand()<.5?'#85c2d6':'#46849c',[foot[i],lip[i],lip[j],foot[j]]);
    }
    if(rand()<.19) line(g,[lip[i],between(lip[j],rim[i],.46),rim[j]],'#2b61837e',.73);
    if(rand()<.66) {
      polygon(g,'#e8f6ffa6',[crest[i],crest[j],bank[Math.min(i+2,bank.length-1)]]);
    }
    const [x,y]=rim[i];
    if(rand()<.51) pixel(g,x,y,1+rand()*3,1,'#48769194');
  }
  line(g,lip,'#d5faf8d4',1.15);
  line(g,crest,'#f5ffffef',1.25);
  // Shadows, shallow shelves and broken snow blend into the ground. Keep
  // the larger stones in the blocked band and away from every crossing.
  const stones=[];
  for(let i=2;i<lip.length-5;i+=2+Math.floor(rand()*5)) {
    const [x,y]=lip[i];
    if(Math.abs(y-bridgeY)<22 || frozenCrossings.some(v=>Math.abs(y-v)<24)) continue;
    const [a,b]=crest[i];
    if(rand()<.61) {
      const end=i+2+Math.floor(rand()*3);
      const cap=[...crest.slice(i,end+1),...bank.slice(i,end+1).reverse()];
      frost(g,cap,.62+rand()*1.84);
    }
    if(rand()<.19) {
      const sample=foot.slice(i,i+5).map(([k,z])=>[k-side*(1.1+rand()),z+.78]);
      line(g,sample,'#acfbf48c',.83);
      floe(g,rand,x-side,y,1.53+rand()*2.7,1.16,true);
    }
    const band=bankWidth(y)-openWidth(y);
    if(rand()<.41) {
      const radius=Math.min(band*.85+1,4+rand()**1.78*10);
      stones.push([riverX(y)+side*(bankWidth(y)-Math.max(radius*.83,.47*band)),y,radius]);
      for(let j=0;j<5;j++) {
        const py=y+(rand()*16-5)*riverStep(riverX,y);
        stones.push([riverX(py)+side*(bankWidth(py)-1-rand()*band),py,1.2+rand()*radius*.48]);
      }
    } else if(rand()<.71) {
      floe(g,rand,a,b,1.27+rand()*3.37,1+rand(),true);
    }
  }
  stones.sort((a,b)=>a[1]-b[1]);
  for(const [x,y,r] of stones) {
    if(r>4 && Math.abs(x-riverX(y))-r<openWidth(y)) {
      // Curl around the submerged toe of the largest projections.
      const lane=(x-riverX(y)-side*r*1.04)/openWidth(y);
      const wake=Array.from({length:8},(_,i)=>{
        const z=y+(i-2)*1.29*riverStep(riverX,y);
        return [riverX(z)+openWidth(z)*lane+side*Math.abs(i-2)*r*.12,z];
      });
      line(g,wake,'#b7f6f693',1);
      line(g,wake.slice(2,7).map(([u,v])=>[u-side*1.7,v]),'#d5ffff86',.69);
    }
    if(r<3.3) floe(g,rand,x,y,r,1,true);
    else bankStone(g,x,y,r,rand);
  }
}

function ford(g,riverX,y) {
  const rng=randomFrom(6849+y);
  const section=side=>Array.from({length:29},(_,i)=>{
    const t=i/14-1;
    const py=y+side*(11+rng()*1.21+Math.abs(t)**3*2);
    return [riverX(py)+t*(bankWidth(py)+4),py];
  });
  const top=section(-1),front=section(1);
  const underside=front.map(([x,v])=>[x,v+2+rng()*1.25]);
  // Bend both ends around the actual banks. On the sharp eastern bend
  // the upstream end can be several body widths west of the trail centre.
  const end=s=>Array.from({length:25},(_,i)=>{
    const v=y-12+i;
    return [riverX(v)+s*(bankWidth(v)+6),v];
  });
  const surface=[...top,...end(1),...front.toReversed(),...end(-1).reverse()];
  line(g,underside,'#11304a7a',3.31);
  polygon(g,'#51839d',[...front,...underside.toReversed()]);
  const glass=g.createLinearGradient(0,y-12,0,y+12);
  glass.addColorStop(0,'#78acc6');
  glass.addColorStop(.58,'#97dddf');
  glass.addColorStop(1,'#cceefa');
  polygon(g,glass,surface);
  g.save();
  path(g,surface);g.clip();
  const span=bankWidth(y)+14,c=riverX(y);
  for(let i=0;i<14;i++) {
    const x=c+(rng()*2-1)*span,v=y-12+rng()*25;
    polygon(g,i%3?'#478baf30':'#eaffff6e',[[x-13,v+5],[x-3,v-6],[x+8,v-7],[x-2,v+4]]);
  }
  for(let i=0;i<8;i++) {
    const [x,v]=(i%2?top:front)[Math.floor(rng()*24)+2];
    fracture(g,rng,x,v,(i%2?1:-1)*(1+rng()*1.5),11+rng()*13,.93);
  }
  for(let i=0;i<62;i++) pixel(g,c+(rng()*2-1)*span,y+rng()*25-12,1+rng()*3,1,'#ecffff99');
  g.restore();
  for(const side of [top,front]) {
    line(g,side,'#e5fcff',1.25);
    for(let j=0;j<9;j++) {
      const [x,v]=side[Math.floor(rng()*side.length)];
      floe(g,rng,x,v,1.6+rng()*3.3,.54+rng()*1.4,true);
    }
  }
  // The walkable band is exactly eleven units on either side of the
  // centre. Keep the compacted tracks in its middle, tapered onto land.
  const fade=g.createLinearGradient(c-span,y,c+span,y);
  for(const [t,color] of [[0,'#a5b3bd00'],[.19,'#bacad5ff'],[.54,'#c7dce9fc'],[.81,'#c3d3dfff'],[1,'#a5b3bd00']]) fade.addColorStop(t,color);
  const track=(s,r)=>Array.from({length:28},(_,i)=>{
    const u=i/27*2-1;
    return [c+u*span,y+s*(r+u*u*2)+(rng()-.5)*1.81];
  });
  polygon(g,fade,[...track(-1,8),...track(1,8).reverse()]);
  for(const s of [-1,1]) {
    const path=track(s,3.93);
    line(g,path,'#53566a46',2.6);
    line(g,path.map(([x,v])=>[x,v+1.23]),'#f9ffff9e',.83);
    for(let i=2;i<26;i++) {
      const [x,v]=path[i];
      pixel(g,x,v-.83,rng()*4+1,1,i%2?'#7a8da16e':'#fcfffae3');
      if(i%3===1) pixel(g,x-2,v+1,2,1,'#92aabe85');
    }
    for(const side of [-1,1]) {
      const [u,v]=path[side<0?2:25];
      floe(g,rng,u,v,2.39+rng()*2,.92,false);
      const py=y+s*(18+rng()*4);
      const x=riverX(py)+side*(bankWidth(py)-5.2);
      bankStone(g,x,py,5.5+rng()*3.8,rng);
      bankStone(g,x-side*3,py+3.5,1.9+rng()*1.7,rng);
    }
  }
}

function stream(g,riverX,height,bridgeY) {
  for(let y=0;y<height;y+=128) channelBed(g,riverX,y,Math.min(height-y,128));
  current(g,riverX,height);
  for(const s of [-1,1]) riverBank(g,riverX,height,s,bridgeY);
  for(const y of frozenCrossings) ford(g,riverX,y);
}

function creek(g) {
  const rng=randomFrom(12916);
  for(const side of [-1,1]) {
    const rim=y=>{
      const span=clamp(26-Math.max(0,533-y,y-772)*.8,0,26);
      return dryCreekX(y)+side*(span+Math.sin(y*.138)*3);
    };
    for(let y=509;y<800;) {
      const n=3+Math.floor(rng()*8);
      const lip=Array.from({length:n},(_,i)=>[rim(y+i*2)+rng()*3-1.5,y+i*2]);
      const shade=side<0?5:2;
      const toe=lip.map(([x,v])=>[x-side*(shade+rng()*2),v+2.2]).reverse();
      polygon(g,'#35536a81',[...lip,...toe]);
      line(g,lip,'#98b5c6',2.5);
      line(g,lip.map(([x,v])=>[x,v-.91]),'#e6f8ff',1.43);
      const [x,v]=lip[1];
      if(rng()<.72) floe(g,rng,x,v,2+rng()*4,1+rng(),true);
      y+=2*n+rng()*5;
    }
  }
  for(let i=0;i<205;i++) {
    const y=520+rng()*264,x=dryCreekX(y)+(rng()-.5)*35;
    if(i%5) pixel(g,x,y,.87+rng()*3,1,i%3?'#d5dae1bd':'#33495f83');
    else floe(g,rng,x,y,1.5+rng()*2,.6+rng()*.62,i%4===0);
  }
}

export function drawSnowIce(g,riverX,height,bridgeY) {
  g.save();
  g.lineJoin='round';
  lake(g);
  stream(g,riverX,height,bridgeY);
  creek(g);
  g.restore();
}
