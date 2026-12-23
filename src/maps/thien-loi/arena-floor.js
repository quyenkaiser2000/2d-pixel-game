import {ellipse,polygon} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,beveled,contour,diamond,outline,path,TAU,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {arena,sockets} from './arena-plan.js';

const {PI,cos,sin}=Math;
const ink='#0b1127',steel='#657da2',gilt='#cda46b',edge='#f7dba2';
const step=TAU/20;
// Two stations on either side of the east-west axis point at each socket.
// Project the wheel, its ornaments and all four discharges with one transform.
const [east,south]=sockets[3];
const pitch=south/(east*Math.tan(step*2)),foot=east/cos(step*2);
const bearings=[PI+2*step,-2*step,PI-2*step,2*step];
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const circle=(g,r,c,w)=>arc(g,0,0,r,r,0,TAU,c,w);
const rim=(d=0,z=0)=>beveled(0,z,arena.w+d,arena.h+d,arena.cut+d*(2-Math.SQRT2));
const pick=(rng,tones)=>tones[Math.floor(rng()*tones.length)];
const lerp=([x,y],[u,v],f)=>[x+(u-x)*f,y+(v-y)*f];
function curl(g,p,c,w){
  contour(g,p,false,.42);g.strokeStyle=c;g.lineWidth=w;g.stroke();
}
function bronze(g,p,size=2){
  line(g,p,ink,size+4);line(g,p,'#704c3b',size+2);line(g,p,gilt,size);
}
function bezel(g,r,w=4){
  circle(g,r,ink,w+7);
  circle(g,r,'#735041',w+2);
  circle(g,r-1,gilt,w);
  arc(g,0,0,r-w*.5,r-w*.5,2.87,5.89,edge,1.4);
  arc(g,0,0,r+w*.5,r+w*.5,.12,2.65,'#bc8051',1.2);
}
function lens(g,x,y,w,h){
  diamond(g,x,y,w+6,h+6,ink);
  diamond(g,x,y,w+4,h+4,gilt);
  diamond(g,x,y,w+1,h+1,'#181b37');
  diamond(g,x,y,w,h,'#55518b');
  polygon(g,'#6aafe4',[[x-w,y],[x,y-h],[x+w,y],[x,y+h*.31]]);
  polygon(g,'#b3eaff',[[x-w,y],[x,y-h],[x-1,y+h*.29]]);
  diamond(g,x,y,w*.45,h*.44,'#deffff');
}

// The inner seam, nosing and bottom of each riser are concentric offsets
// of the same eight planes used by courtLift. Only the south faces show.
function staircase(g,rng){
  const {run,rise,steps}=arena,depth=run/steps,height=rise/steps;
  polygon(g,'#080d20a8',rim(run+7,rise+2));
  const treads=['#435171','#4c5976','#394967','#424e6f'];
  for(let k=steps;k>0;k--){
    const d=depth*k,z=(k-1)*height;
    const top=rim(d,z),low=rim(d,z+height),inner=rim(d-depth,z);
    polygon(g,ink,low);
    for(let i=3;i<=5;i++){
      polygon(g,['#121730','#202942','#303956'][i-3],[top[i],top[i+1],low[i+1],low[i]]);
      line(g,[low[i],low[i+1]],'#0b1025',2.2);
    }
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      const n=Math.ceil(Math.hypot(top[i][0]-top[j][0],top[i][1]-top[j][1])/69);
      const at=(p,f)=>lerp(p[i],p[j],f);
      for(let m=0;m<n;m++){
        const f=m/n,b=(m+1)/n;
        const p=at(top,f),q=at(top,b),u=at(inner,f),v=at(inner,b);
        polygon(g,pick(rng,treads),[p,q,v,u]);
        line(g,[p,u],ink,1.7);
        if(i>=3&&i<=5)line(g,[p,at(low,f)],ink,2);
        const chip=rng();
        if(chip>.61){
          const a=lerp(p,q,chip*.86);
          polygon(g,'#171e37',[a,lerp(a,lerp(u,v,chip),.32),lerp(a,q,.27)]);
        }
      }
    }
    outline(g,top,ink,2);
    outline(g,rim(d-1.7,z),'#adc3dc',1.4);
    outline(g,rim(d-10,z),'#10173177',4);
    if(k===1||k===steps)outline(g,rim(d-5,z),gilt,1.4);
    // The bridge landing meets the last tread at y=500. Break the inlay
    // on each upright face so the gold edge shows the depth of the step.
    const y=arena.h+d+z;
    g.fillStyle='#222b4d';g.fillRect(-58,y-depth,116,depth);
    for(const s of [-1,1]){
      for(const x of [52,58])line(g,[[x*s,y-depth],[x*s,y]],gilt,1.8);
      line(g,[[58*s,y],[58*s,y+height]],'#835b44',2);
      diamond(g,30*s,y-6,6,2.7,steel);
      diamond(g,30*s,y-6,3,1.6,edge);
    }
    diamond(g,0,y-6,15,5,gilt);
    diamond(g,0,y-6,9,3,'#76cafa');
    line(g,[[-58,y],[58,y]],'#909bbe',1.5);
  }
}

function flags(g,rng){
  const face=['#364464','#303c5a','#384864','#36435c','#414e69'];
  polygon(g,'#161c34',rim());
  for(let j=-10;j<=10;j++){
    let x=-776-rng()*82;
    const y=j*41;
    while(x<680){
      const w=91+Math.floor(rng()*36);
      const slab=beveled(x+w/2,y,w/2-.8,19.8,2+rng()*2);
      polygon(g,pick(rng,face),slab);
      line(g,slab.slice(0,2),'#7790a679',1.6);
      line(g,slab.slice(3,6),'#10173793',2.5);
      if(rng()<.25){
        const u=x+w*rng();
        const chip=[[u-8,y+20],[u,y+14],[u+9,y+20]];
        polygon(g,'#131a33',chip);line(g,chip,'#5f7090',1);
      }
      x+=w;
    }
  }
  outline(g,rim(),'#11183199',121);
  outline(g,rim(),'#0d1633',64);
  for(const d of [2,9,25,32]){
    outline(g,rim(-d),ink,5);
    outline(g,rim(-d),d===9||d===32?gilt:'#7089a6',2);
  }
  const corners=rim(-17);
  for(let i=0;i<8;i++){
    const from=corners[i],to=corners[(i+1)%8];
    const n=Math.round(Math.hypot(from[0]-to[0],from[1]-to[1])/48);
    for(let j=1;j<n;j++){
      const [x,y]=lerp(from,to,j/n);
      diamond(g,x,y,5,3,j%2?steel:gilt);
    }
    lens(g,...from,11,6);
  }
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      g.save();g.scale(side,end);
      // Corner cloud scrolls continue across the joints of the cut stones.
      bronze(g,[[648,128],[635,141],[635,214],[481,368],[369,368],[353,352],[295,352]],2);
      const scroll=[[593,239],[605,214],[605,189],[582,179],[564,193],[574,207],
        [589,204],[589,191],[578,193],[592,177],[615,188],[615,215],[597,226]];
      curl(g,scroll,ink,8);curl(g,scroll,gilt,2);
      lens(g,290,352,9,5);
      bronze(g,[[470,355],[429,355],[402,328],[402,316],[420,316],[420,335],[386,335],[370,319],[328,319]],2);
      g.restore();
    }
  }
}

// Radial stone courses laid with staggered joints. Leave the middle dark
// so even low-contrast telegraphs show on top of the mineral grain.
function masonry(g,rng){
  ellipse(g,'#0b102383',0,6,568,568);
  ellipse(g,ink,0,0,561,561);
  const inner=['#283853','#23334d','#293753','#263550'];
  const outer=['#414e6c','#344766','#465672','#3d506d'];
  const rings=[560,513,424,339,256,174,93];
  for(let i=0;i<rings.length-1;i++){
    const r=rings[i],v=rings[i+1],n=[48,40,32,24,16,12][i];
    const spacing=TAU/n,gap=1.1/r;
    for(let j=0;j<n;j++){
      const a=(j+(i%2)*.5)*spacing+gap,b=a+spacing-2*gap;
      arc(g,0,0,(r+v)*.5,(r+v)*.5,a,b,pick(rng,i<2?outer:inner),r-v-1.4);
      arc(g,0,0,r-2,r-2,a,b,i<2?'#8995b1':'#5a6f8e90',1.4);
      arc(g,0,0,v+1,v+1,a,b,'#10173588',2);
    }
  }
  wash(g,0,0,428,428,'#080f26cd');
  circle(g,470,'#121831bd',92);
  for(const [r,w] of [[560,3],[540,5],[519,2],[425,4],[414,2]])bezel(g,r,w);
  for(let j=0;j<160;j++){
    g.rotate(TAU/160);
    if(j%4===0)diamond(g,529,0,5,8,edge);
    else line(g,[[525,0],[532,0]],'#9494a6',1.8);
  }
}

function sigil(g,i){
  // Alternating strokes fork off a central lightning-shaped stave.
  const p=[[491,-17],[468,5],[469,-8],[448,13],[468,-2],[466,10],[490,-9]];
  polygon(g,gilt,p);
  for(const s of [-1,1]){
    g.save();g.scale(s,s);g.translate(s<0?-940:0,0);
    const d=i%3;
    bronze(g,[[473,12],[483,12],[492,4],[492,16],[485,24],[466,24],[458,32],[446,32]],2.6);
    if(d===0)line(g,[[457,18],[454,24],[446,23]],edge,2.5);
    if(d===1)diamond(g,451,19,4,5,'#a0c0e6');
    if(d===2)line(g,[[460,13],[449,23]],edge,3);
    g.restore();
  }
}

function station(g,j){
  for(const s of [-1,1]){
    g.save();g.scale(1,s);
    // The recessed scroll in each arched bronze panel follows its rim.
    const ribbon=[[434,2],[440,26],[453,45],[479,50],[487,42],[497,30],[510,25]];
    bronze(g,ribbon,2.5);
    const wave=[[440,31],[447,57],[474,72],[493,65],[492,54],[476,54],[477,63],
      [486,63],[486,58]];
    curl(g,wave,ink,7);curl(g,wave,'#b99568',2.6);
    g.restore();
  }
  if(j%5===0){
    const tip=[[368,0],[428,-26],[453,-15],[493,-28],[551,0],[493,28],[453,15],[428,26]];
    polygon(g,'#282f53',tip);outline(g,tip,ink,7);outline(g,tip,gilt,3);
    polygon(g,'#6d7d9a',[[376,0],[428,-20],[454,-10],[493,-22],[544,0]]);
    lens(g,466,0,42,15);
    lens(g,531,0,10,9);
  }else if(j%10!==2&&j%10!==8)sigil(g,j);
}

function feed(g){
  // Recess a bronze conduit in the stone from pillar socket to central lens.
  for(const [color,w] of [[ink,32],['#7d604b',27],[gilt,23],['#273354',18],[ink,9],['#557393',2]]){
    line(g,[[410,0],[foot,0]],color,w);
  }
  for(const [color,w] of [['#131e39',10],['#536383',5],['#25304b',3]])
    line(g,[[93,0],[415,0]],color,w);
  for(const x of [167,254,339])diamond(g,x,0,9,4,'#5d6c8a');
  for(const x of [435,455,491,510,544,558])for(const s of [-1,1])
    line(g,[[x,7*s],[x+6,14*s]],edge,3);
  lens(g,472,0,23,16);
  for(const [r,c] of [[94,ink],[88,'#987655'],[79,'#273452'],[70,steel],[64,ink]])
    ellipse(g,c,foot,0,r,r);
  for(let j=0;j<12;j++)diamond(g,foot+81*cos(j*TAU/12),81*sin(j*TAU/12),4,4,gilt);
}

function keystone(g){
  ellipse(g,'#191f38',0,0,94,94);bezel(g,94,3);
  circle(g,82,'#675448',4);
  for(let j=0;j<8;j++){
    g.rotate(PI/4);
    const rib=[[20,0],[57,-15],[49,-5],[78,0],[49,5],[57,15]];
    polygon(g,'#454669',rib);outline(g,rib,'#997b5d',2);
  }
  lens(g,0,0,25,25);
}

// Two chased dragons in the stone. Bend the spine, mane and antlers around
// the same centre before projecting them onto the horizontal plane.
function dragon(g){
  const bend=([u,v])=>{
    const angle=.31+u/264,r=264+v;
    return [r*cos(angle),r*sin(angle)];
  };
  const bevel=(p,c='#43516c')=>{
    const q=p.map(bend);
    polygon(g,c,q);outline(g,q,'#101a33',6);outline(g,q,'#998266',2);
  };
  const spine=u=>36*sin(u/65)+13*cos(u/32);
  const body=[];
  for(let u=-616;u<=-24;u+=8)body.push([u,spine(u)+29*(1+u/616)]);
  for(let u=-24;u>=-616;u-=8)body.push([u,spine(u)-29*(1+u/616)]);
  bevel(body,'#384363');
  for(let u=-80;u>-540;u-=29){
    const h=23*(1+u/616);
    const p=[[u-8,-h],[u+9,0],[u-8,h],[u-2,0]].map(([x,y])=>bend([x,spine(x)+y]));
    polygon(g,'#61738a',p);
    if(u>-430)bevel([[u,-h],[u-20,-h-17],[u+18,-h+7]].map(([x,y])=>[x,spine(x)+y]));
  }
  bevel([[-27,-8],[-89,-70],[-52,-54],[-60,-86],[-25,-49],[-18,-88],
    [4,-39],[31,-55],[14,-22],[27,-5],[59,-10],[66,6],[59,19],[22,17],
    [13,25],[57,29],[18,44],[-10,65],[1,33],[-62,56],[-38,20],[-83,19]]);
  bevel([[1,-23],[-34,-61],[-67,-70],[-65,-84],[-86,-96],[-75,-76],
    [-117,-80],[-83,-64],[-111,-54],[-58,-54]],'#76644d');
  const brow=[[-31,-31],[16,-14],[6,1],[-10,-3]].map(bend);
  polygon(g,'#131933',brow);line(g,brow.slice(0,2),'#d0ac73',3);
  polygon(g,'#82afd1',[[-12,-18],[9,-11],[3,-7]].map(bend));
  const whiskers=[[32,14],[76,28],[79,62],[49,72],[28,55],[57,46],[52,63]].map(bend);
  curl(g,whiskers,ink,7);curl(g,whiskers,'#b19568',2.5);
}

function landing(g){
  const trim=[[58,410],[58,380],[82,357],[70,328],[-70,328],[-82,357],[-58,380],[-58,410]];
  polygon(g,'#212a49',trim);
  for(const s of [-1,1]){
    g.save();g.scale(s,1);
    bronze(g,trim.slice(0,4));
    line(g,[[52,410],[52,376],[72,356],[63,330]],gilt,2);
    bronze(g,[[9,371],[31,373],[49,357],[27,358]],1.6);
    g.restore();
  }
  lens(g,0,367,16,17);
}

export function paintArenaFloor(g,rng){
  g.save();
  g.lineJoin='round';
  staircase(g,rng);
  path(g,rim());g.clip();
  flags(g,rng);
  landing(g);
  g.save();g.scale(1,pitch);
  masonry(g,rng);
  g.save();g.globalAlpha=.65;
  dragon(g);g.rotate(PI);dragon(g);
  g.restore();
  for(let i=0;i<20;i++){
    station(g,i);g.rotate(step);
  }
  arc(g,0,3/pitch,564,564,.04,PI-.04,'#0c1027b0',10);
  arc(g,0,0,562,562,PI+.04,TAU-.04,'#cadeffa8',3);
  for(const a of bearings){
    g.save();g.rotate(a);feed(g);g.restore();
  }
  keystone(g);
  g.restore();
  // Cold light from the storm eye catches the north rim. A dark undercut
  // below the hammered outer band seats the bronze in the flagstones.
  wash(g,-66,-445,796,540,'#83b1fa42');
  wash(g,152,468,836,340,'#080e2a56');
  // Vary the pitting and bevel highlights without a per-frame texture pass.
  for(let i=0;i<14400;i++){
    g.fillStyle=i%3?'#0d142c3d':'#d8dbe632';
    g.fillRect((rng()*2-1)*arena.w,(rng()*2-1)*arena.h,1+rng()*5,.6+rng()*1.1);
  }
  g.restore();
}

function reflection(color,core){
  return smallSprite(170,85,85,g=>{
    wash(g,0,0,85,85,color+'aa');
    wash(g,0,0,34,34,core+'af');
  },{density:1});
}
const cold=reflection('#574aff','#54baff'),hot=reflection('#fc5065','#ffb241');
const spireShadow=smallSprite(316,32,159,g=>{
  const shade=g.createLinearGradient(0,-12,0,153);
  shade.addColorStop(0,'#060926cc');
  shade.addColorStop(.5,'#10133386');
  shade.addColorStop(1,'#12162b00');
  polygon(g,shade,[[-48,17],[-14,-18],[61,-4],[94,39],[85,49],
    [111,83],[140,89],[155,150],[67,149],[43,99],[55,89],[28,64],[-12,61]]);
},{density:1});
export function lightArenaFloor(g,t,state,reduced){
  if(graphics.shadows){
    for(const [x,y] of sockets){
      g.save();g.translate(x,y);g.scale(Math.sign(x),y<0?1:.61);
      spireShadow(g,0,0);
      g.restore();
    }
  }
  if(!graphics.light||!state.power)return;
  const {power,focus,rage,energy,awakening,wave}=state;
  const strength=power*(1-.87*focus);
  const glow=rage>.5?hot:cold;
  const hue=rage>.5?'#ffa053':'#6499ff',spark=rage>.5?'#ffeca6':'#acfcff';
  const time=reduced?0:t;
  g.save();g.scale(1,pitch);g.globalCompositeOperation='lighter';
  for(let i=0;i<4;i++){
    const charge=energy[i];
    g.save();g.rotate(bearings[i]);
    g.globalAlpha=strength*(.23+.6*charge);
    line(g,[[501,0],[562,0]],hue,11);
    line(g,[[501,0],[562,0]],spark,3);
    glow(g,472,0);
    g.globalAlpha=strength*(.06+.29*charge);
    line(g,[[95,0],[414,0]],hue,6);
    line(g,[[95,0],[414,0]],spark,2);
    if(!reduced){
      const f=(time*.52+i*.28)%1,x=562-467*f;
      g.globalAlpha=strength*(.33+.55*charge)*sin(PI*f);
      glow(g,x,0);
      diamond(g,x,0,16,3,spark);
    }
    g.restore();
  }
  g.globalAlpha=strength*(.35+.5*awakening);
  glow(g,0,0);
  for(let i=0;i<4;i++){
    const f=reduced?.5:.5+.5*sin(time*1.8+i*PI*.5);
    g.globalAlpha=strength*(.26+.34*f+.4*awakening);
    glow(g,466,0);
    const a=reduced?0:time*.29;
    arc(g,0,0,519,519,a,a+.29,hue,4);
    arc(g,0,0,519,519,a+.17,a+.29,spark,2);
    diamond(g,519*cos(a+.29),519*sin(a+.29),6,6,spark);
    g.rotate(PI*.5);
  }
  // The return wave stays under the dragon and its ground warnings.
  if(!reduced&&wave>0&&wave<1){
    const r=80+wave*469;
    g.globalAlpha=.13*strength*sin(PI*wave);
    circle(g,r,hue,20);
    g.globalAlpha*=2.3;
    circle(g,r,spark,2.7);
    circle(g,r-23,hue,2);
  }
  g.restore();
}
