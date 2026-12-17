import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {islandCompounds,islandMarkers,islandStructures,libraryExit,libraryGardenSteps,libraryStairFlights} from './island-layout.js';
import {beveled,contour,diamond,outline,TAU,wash} from './inlay-art.js';

const court=islandCompounds.library.outline;
const ink='#302841',mortar='#4c465f',bronze='#b48762',gilt='#e3bc83',silk='#fff0c6';
const slate=['#898398','#948da1','#998fa3','#87859d','#968fa4','#908a9b'];
const pale=['#c8baca','#bbafc4','#bbb1c7','#d0c2cc','#b8b1c8'];
const pitch=.59;
const at=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];
const down=([x,y],h)=>[x,y+h];
const line=(g,pts,color,width=1)=>outline(g,pts,color,width,false);
const pick=(rng,palette)=>palette[Math.floor(rng()*palette.length)];
const dot=(g,x,y,w,h,c)=>{
  g.fillStyle=c;
  g.fillRect(Math.round(x*2)/2,Math.round(y*2)/2,w,h);
};

// Broken joints and shallow chamfers catch the same north-west light as
// the risers. Marble veins run lengthwise in the compressed ground plane.
function ashlar(g,x,y,w,h,rng) {
  const left=x+.5,top=y+.5,right=x+w-.5,bottom=y+h-.5,cut=.5+Math.round(rng()*2)*.5;
  const p=[[left+cut,top],[right-1,top],[right,top+1],[right,bottom-cut],
    [right-cut,bottom],[left+1,bottom],[left,bottom-1],[left,top+cut]];
  polygon(g,pick(rng,slate),p);
  line(g,p.slice(2,6),'#39325485',1.4);
  line(g,[p[6],p[7],p[0],p[1]],'#eee2e095',.92);
  line(g,[[left+2,bottom-1.2],[right-2,bottom-1.2]],'#ded2de64',.72);
  const drift=rng()>.5?1:-1;
  for(let k=0;k<2;k++) {
    const start=x+w*(.03+.42*rng()),v=y+3+rng()*(h-6);
    const pts=Array.from({length:6},(_,i)=>[start+w*.09*i,v+drift*(i-2)*.75+rng()-.5]);
    line(g,pts,k?'#55436334':'#ede7f439',.5+rng()*1.4);
    line(g,pts.slice(1,4).map(p=>down(p,.76)),'#ffedd93b',.66);
  }
  for(let i=0;i<10;i++) {
    const u=x+2+rng()*(w-7),v=y+2+rng()*(h-4);
    dot(g,u,v,.5+3*rng()**2,.5+rng()*.5,i%2?'#41375251':'#f8ecdf64');
  }
  if(rng()<.22) {
    const u=left+5+rng()*(w-13);
    const crack=[[u-1,top],[u,top+2],[u+3,top+3],[u+2,top+4],[u+5,top+6]];
    line(g,crack.map(([u,v])=>[u-1,v]),'#f8eee081',.75);
    line(g,crack,'#39344c88',.82);
    polygon(g,mortar,[[u-2,y],[u+2,y],[u,top+2]]);
  }
}

// A retaining face exists only below a south-facing edge. The plinth
// tapers into flush landings at either end where the rear path meets it.
function wall(g,a,b,h0,h1,rng) {
  const point=(t,h)=>down(at(a,b,t),(h0+(h1-h0)*t)*h);
  const band=(start,end,c,l=0,r=1)=>polygon(g,c,[point(l,start),point(r,start),point(r,end),point(l,end)]);
  const n=Math.max(1,Math.ceil((b[0]-a[0])/35));
  band(.92,1.35,'#19172f48');
  band(.9,1.15,'#13122c87');
  band(0,1,ink);
  for(let j=0;j<n;j++) {
    const l=j/n,r=(j+1)/n;
    band(.24,.81,pick(rng,['#605675','#544965','#554f6d']),l,r);
    line(g,[point(l,.25),point(l,.84)],ink,1.6);
    line(g,[point(l+.047/n,.29),point(l+.047/n,.77)],'#aaa0b7',.77);
    if((h0+h1)>20 && (b[0]-a[0])/n>22) {
      const edge=(p,q,d,c,w)=>line(g,[point(l+p/n,d),point(l+q/n,d)],c,w);
      edge(.12,.9,.51,ink,3.4);
      edge(.12,.9,.59,'#ac8b78',.94);
      const [x,y]=point(l+.51/n,.53);
      diamond(g,x,y,5,3,ink);
      diamond(g,x,y,3.3,1.97,bronze);
      diamond(g,x,y,1.6,1.15,'#ecdbaa');
    }
  }
  band(0,.14,'#807491');
  band(.14,.25,'#201b39');
  band(.79,.89,'#897a8c');
  line(g,[a,b],'#efe4d7',1);
  line(g,[point(0,.88),point(1,.88)],'#3a324c',1);
}

function retainingWalls(g,rng) {
  const {x,topWidth,cheek}=libraryGardenSteps;
  const side=topWidth/2+cheek;
  // The wall returns into the sides of both flights, never across a step.
  const runs=[
    [[3022,727,4],[3107,743,15],[x-side,743,15]],
    [[x+side,743,15],[3407,743,15],[3438,755,16]],
    [[3510,755,16],[3541,743,15],[3618,743,15],[3633,735.75,0]],
    [[3675,715.45,0],[3678,714,3],[3688,690,0]],
    [[3094,548,6],[3121,574,3]]
  ];
  for(const run of runs) for(let i=1;i<run.length;i++) {
    const a=run[i-1],b=run[i];
    wall(g,a,b,a[2],b[2],rng);
  }
}

// Offset each curb course in the ground plane. Intersecting the two
// adjacent parallels gives one mitred joint shared by both runs.
function innerCorner(polygon,i,d) {
  const [x,y]=polygon[i];
  function normal([a,b],[u,v]) {
    const dx=u-a,dy=(v-b)/pitch,length=Math.hypot(dx,dy);
    return [-dy/length,dx/length];
  }
  const [nx,ny]=normal(polygon.at(i-1),polygon[i]);
  const [mx,my]=normal(polygon[i],polygon[(i+1)%polygon.length]);
  const k=d/(1+nx*mx+ny*my);
  return [x+k*(nx+mx),y+pitch*k*(ny+my)];
}
function curb(g,perimeter,width,rng) {
  const inside=perimeter.map((p,i)=>innerCorner(perimeter,i,width));
  for(let i=0;i<perimeter.length;i++) {
    const a=perimeter.at(i-1),b=perimeter[i],u=inside.at(i-1),v=inside[i];
    // The two levels meet flush across these three bays.
    if(perimeter===court && a[0]===3121 && b[0]===3121) {
      const end=[3121,607],insideEnd=[3131,607];
      polygon(g,pick(rng,pale),[a,end,insideEnd,u]);
      line(g,[a,end],ink,1.2);
      line(g,[u,insideEnd],mortar,2.4);
      line(g,[u,insideEnd],gilt,.83);
      continue;
    }
    if(perimeter===court && (a[0]===3678 && b[0]===3618 || i===0)) continue;
    const n=Math.max(1,Math.round(Math.hypot(a[0]-b[0],(a[1]-b[1])/pitch)/22));
    const strip=t=>[at(a,u,t),at(b,v,t)];
    polygon(g,mortar,[a,b,v,u]);
    for(let j=0;j<n;j++) {
      const p=at(a,b,j/n),q=at(u,v,j/n);
      polygon(g,pick(rng,pale),[p,at(a,b,(j+1)/n),at(u,v,(j+1)/n),q]);
      line(g,[p,q],mortar,1.1);
      line(g,[at(p,b,.06/(n-j)),at(q,v,.06/(n-j))],'#eee0d390',1.1);
    }
    line(g,strip(.02),ink,1.35);
    line(g,strip(.15),'#fff4dea8',1);
    line(g,strip(.58),'#826e8795',.7);
    line(g,strip(.89),mortar,2.4);
    line(g,strip(.89),gilt,.83);
  }
}

// Broad returns meet the actual transverse joints of the garden path.
// Each row recedes into the court, with a different depth for the oblique gate.
function returnCourse(g,a,b,dx,dy) {
  const atDepth=(t,s)=>[a[0]+t*(b[0]-a[0])+s*dx,a[1]+t*(b[1]-a[1])+s*dy];
  const row=(l,r,d,h)=>[atDepth(l,d),atDepth(r,d),atDepth(r,h),atDepth(l,h)];
  polygon(g,ink,row(0,1,0,1));
  for(const [d,h,n] of [[0,.5,3],[.5,1,4]]) {
    for(let i=0;i<n;i++) {
      const p=row(i/n,(i+1)/n,d,h);
      polygon(g,pale[i],p);
      outline(g,p,mortar,1);
      line(g,[p[2],p[3]],'#eee6d9',.76);
    }
  }
  // Carry both bronze lines from the garden sill into the landing and
  // finish them with small, inset studs instead of cutting them off.
  for(const t of [.245,.755]) {
    const side=[atDepth(t,0),atDepth(t,1)];
    line(g,side,ink,3.4);
    line(g,side,gilt,1.23);
    const [u,v]=side[1];
    diamond(g,u,v,3.1,1.95,ink);
    diamond(g,u,v,2,1.25,gilt);
  }
  const [x,y]=atDepth(.5,.5);
  diamond(g,x,y,7.6,4.4,ink);
  diamond(g,x,y,6.1,3.6,gilt);
  diamond(g,x,y,4.6,2.7,'#725a89');
  diamond(g,x,y,2.2,1.3,silk);
}

function thresholds(g) {
  for(const {theme,x,y,w} of islandStructures) {
    if(theme!=='library') continue;
    const half=w*.5;
    const foot=beveled(x,y-6,half+6,13,6);
    polygon(g,'#271d3b66',foot.map(p=>down(p,4)));
    polygon(g,'#6d607e',foot);
    outline(g,foot,ink,1.8);
    line(g,foot.slice(2,7),'#ccbfc8',1.36);
    for(const s of [-1,1]) {
      line(g,[[x+18*s,y+3],[x+s*half,y+3],[x+s*(half+4),y]],bronze,1.2);
      diamond(g,x+(half-7)*s,y+3,3,1.9,gilt);
    }
    const stone=beveled(x,y+5,18,4.7,3);
    polygon(g,'#bcb1c3',stone);
    outline(g,stone,mortar,1.2);
    line(g,stone.slice(3,7),silk,1.02);
    diamond(g,x,y+5,8,3.4,mortar);
    diamond(g,x,y+5,5.5,2.2,gilt);
    diamond(g,x,y+5,2.6,1.1,ink);
  }
}

// The moon bridge, the garden flight and the south landing share one
// stone course. The long stones change bond at each of the three junctions.
function gallery(g) {
  const x0=3022,slope=(716-702)/(libraryExit.x-x0);
  g.save();
  g.transform(1,slope,0,1,x0,702);
  const mid=libraryGardenSteps.x-x0,end=libraryExit.x-x0-32;
  const bays=[0,58,90,123,155,mid-30,mid+30,276,305,335,end-58,end];
  const rng=randomFrom(7421);
  const depth=u=>19-4.5*Math.min(1,u/60);
  const ribbon=(a,b,c)=>{
    const strip=t=>[[0,depth(0)*t],[60,depth(60)*t],[end,depth(end)*t]];
    polygon(g,c,[...strip(a),...strip(b).reverse()]);
  };
  ribbon(-1.24,1.24,ink);
  for(let i=1;i<bays.length;i++) {
    const u=bays[i-1],v=bays[i],x=(u+v)/2,key=v-u>50;
    const p=(s,t)=>[u+(v-u)*s,depth(u+(v-u)*s)*t];
    if(key) {
      const frame=[p(0,-.81),p(1,-.81),p(1,.81),p(0,.81)];
      polygon(g,'#493958',frame);
      const plate=beveled(x,0,(v-u)/2-2,10.7,4);
      polygon(g,'#56486e',plate);
      outline(g,plate,'#b79475',1.1);
      for(const s of [-1,1]) {
        const curl=[[4,-1],[11,-1],[16,-5],[22,-4],[23,-1],[20,1],[18,-1],[20,-2]]
          .map(([a,b])=>[x+s*a,s*b]);
        contour(g,curl);
        g.strokeStyle=ink;g.lineWidth=3;g.stroke();
        g.strokeStyle=gilt;g.lineWidth=1.14;g.stroke();
      }
      for(const [r,c] of [[13,ink],[11,gilt],[8,ink],[5.5,'#ba90d7'],[2,silk]])
        diamond(g,x,0,r,r*.55,c);
    } else {
      // Each slab spans the lane. Joints stay square to the line of travel.
      const tile=[p(0,-.83),p(1,-.83),p(1,.83),p(0,.83)];
      polygon(g,pick(rng,['#7c7592','#8b8299','#847e98','#807792']),tile);
      line(g,[tile[3],tile[0],tile[1]],'#d9c8c7',1);
      line(g,tile.slice(1),mortar,1.35);
      for(let j=0;j<12;j++) {
        const px=u+2+rng()*(v-u-7),y=rng()*20-10;
        dot(g,px,y,rng()*4+.68,.76,j%3?'#f6e2d34e':'#291f465e');
      }
      for(const s of [-1,1]) {
        line(g,[p(0,.52*s),p(1,.52*s)],'#483a568f',.93);
        line(g,[p(0,.45*s),p(1,.45*s)],'#d3bcc360',.81);
      }
    }
    for(const s of [-1,1]) {
      polygon(g,i%2?'#b5a7b7':'#9a90ab',[p(0,s),p(1,s),p(1,1.19*s),p(0,1.19*s)]);
      line(g,[p(0,s),p(0,s*1.19)],ink,1);
      line(g,[p(0,s*.92),p(1,s*.92)],gilt,1.1);
      line(g,[p(0,s*1.18),p(1,s*1.18)],'#e7d7ce',.77);
    }
  }
  g.restore();
}

function landingInlay(g,h) {
  // A brush tip and two gilded cloud tendrils mark the turn to the stairs.
  for(const side of [1,-1]) {
    g.save();g.translate(0,h);g.scale(side,1);
    for(const path of [[[1,7],[7,6],[11,1],[19,0],[20,4],[16,5],[16,3]],
      [[1,-6],[6,-5],[9,-8],[15,-8],[16,-5],[13,-4],[12,-6]],
      [[9,1],[12,-2],[18,-3],[24,-1]]]) {
      contour(g,path);
      g.strokeStyle=ink;g.lineWidth=2.65;g.stroke();
      g.strokeStyle='#edc18b';g.lineWidth=1.09;g.stroke();
    }
    polygon(g,side===1?'#8d5993':'#b99ace',[[0,-11],[5,-3],[4,3],[0,10]]);
    line(g,[[0,-11],[5,-3],[4,3],[0,10]],ink,3);
    line(g,[[0,-11],[5,-3],[4,3],[0,10]],gilt,1.23);
    g.restore();
  }
  diamond(g,0,h,2.1,5.7,silk);
}

function approach(g,flight,near) {
  const {x}=flight;
  const y=near?flight.top:flight.bottom,dir=near?-1:1;
  const w=(near?flight.topWidth:flight.width)/2;
  const rng=randomFrom(flight.x);
  g.save();g.translate(x,y);g.scale(1,dir);
  // Centre the upper end beneath the circular inlay. The landing below
  // stays square to the flight until the transverse gallery joins it.
  const drift=near?libraryStairFlights[0].x-x:0;
  const reach=near?105:75;
  const axis=t=>drift*Math.max(0,t-48)/(reach-48);
  const edge=(s,t,d=0)=>[axis(t)+s*(w+Math.min(4,t*.25)+Math.max(0,t-48)*.3-d),t];
  const cuts=near?[0,16,32,48,62,83,105]:[0,13,26,48,75];
  const palette=['#726387','#807497','#827799','#817294'];
  for(let i=1;i<cuts.length;i++) {
    const a=cuts[i-1],b=cuts[i];
    const tile=(d=0)=>[edge(-1,a,d),edge(1,a,d),edge(1,b,d),edge(-1,b,d)];
    polygon(g,ink,tile());
    polygon(g,pick(rng,palette),tile(5.5));
    for(const s of [-1,1]) {
      const segment=d=>[edge(s,a,d),edge(s,b,d)];
      line(g,segment(2.5),'#a78e87',3.5);
      line(g,segment(1.6),gilt,1);
      line(g,segment(7),'#d5b88b',.95);
      line(g,[edge(s,a,0),edge(s,a,5.5)],ink,.95);
    }
    line(g,tile(5.5).slice(0,2),'#534960',1);
    line(g,tile(5.5).slice(2),'#d1bdcb',.86);
    const [nw,ne,se,sw]=tile(10);
    for(let k=0;k<15;k++) {
      const u=rng(),v=rng();
      const [px,py]=at(at(nw,ne,u),at(sw,se,u),v);
      dot(g,px,py,.5+rng()*4,.64,k%2?'#2d20454f':'#e7d4df55');
    }
  }
  const h=near?34:14;
  polygon(g,ink,beveled(0,h,25,13.4,7));
  polygon(g,'#53466c',beveled(0,h,24,12.6,6));
  outline(g,beveled(0,h,23,12,6),bronze,.85);
  landingInlay(g,h);
  g.restore();
}

function lampSockets(g) {
  for(const {x,y,theme,scale} of islandMarkers) {
    if(theme!=='library') continue;
    g.save();
    g.translate(x,y);g.scale(scale,scale);g.translate(-x,-y);
    const r=y>740?13:14;
    const foot=beveled(x,y,r,7.8,4);
    if(y>740) {
      // Projecting piers support the two lights over the retaining wall.
      const foundation=beveled(x,y,r+1,8,4);
      for(const [depth,c] of [[14,ink],[12,'#877893'],[10,mortar],[6,'#5f506c'],[3,bronze],[2,ink]])
        polygon(g,c,foundation.map(p=>down(p,depth)));
      for(const side of [-1,1]) line(g,[[x+10*side,y+9],[x+10*side,y+18]],'#b2a0b5',.88);
    }
    polygon(g,'#2719348c',foot.map(([x,y])=>[x+3,y+2]));
    polygon(g,'#716680',foot);
    outline(g,foot,ink,1.6);
    outline(g,beveled(x,y,r-2,6,3),'#dbbd92',.85);
    g.restore();
  }
}

function patina(g,rng) {
  // Skylight on the open flags, shade under the eaves and inside the rail.
  wash(g,3279,606,218,135,'#aebbe134');
  wash(g,3470,630,240,117,'#ebceff44');
  const shade=g.createLinearGradient(0,498,0,560);
  shade.addColorStop(0,'#1d1334bf');shade.addColorStop(1,'#35254400');
  polygon(g,shade,[[3330,482],[3662,476],[3685,544],[3555,560],[3438,555],[3349,524]]);
  for(const [x,y] of [[3128,608],[3372,541],[3611,713],[3141,564],[3659,539],[3430,697],[3063,685]]) {
    for(let j=0;j<21;j++) {
      const t=rng()*TAU,r=rng()*33;
      const u=x+Math.cos(t)*r,v=y+Math.sin(t)*r*.55;
      ellipse(g,'#4c375566',u+1,v+.72,1.83,.85);
      ellipse(g,j%2?'#d6a1d8':'#e9c7d8',u,v,1+rng(),.75);
      if(j%3===0) dot(g,u-1,v-.5,1,.75,'#ffece9');
    }
  }
}

function gardenLanding(g) {
  const {x,bottom,width,cheek}=libraryGardenSteps;
  const half=width/2+cheek;
  const base=beveled(x,bottom+5,half+2,9,5);
  polygon(g,'#201c3477',base.map(([x,y])=>[x+2,y+4]));
  polygon(g,mortar,base.map(p=>down(p,2)));
  polygon(g,'#9c95a8',base);
  outline(g,base,ink,1.23);
  line(g,base.slice(2,7),'#d2c4c7',1);
  for(const s of [-1,1]) {
    line(g,[[x+10*s,bottom-1],[x+10*s,bottom+13]],mortar,1);
    line(g,[[x+14*s,bottom+7],[x+23*s,bottom+7]],'#70637e',1.6);
  }
  diamond(g,x,bottom+7,7.5,4.3,mortar);
  diamond(g,x,bottom+7,5.7,3.3,gilt);
  diamond(g,x,bottom+7,3,1.8,ink);
}

export function drawArchivePaving(g,bank) {
  const rng=randomFrom(80171);
  g.save();
  g.lineJoin='round';
  retainingWalls(g,rng);
  gardenLanding(g);
  polygon(g,mortar,court);
  g.clip();
  // Vary the bond by course, keeping the long axis across the view.
  let row=0;
  for(let y=458;y<755;) {
    const h=[16,20,16,14,18][row%5];
    for(let x=2980+row%2*17;x<3690;) {
      const w=pick(rng,[29,33,39,43,47]);
      ashlar(g,x,y,w,h,rng);
      x+=w;
    }
    y+=h;
    row++;
  }
  outline(g,court,'#251c3b52',22);
  curb(g,court,10,rng);
  returnCourse(g,[3121,575],[3121,607],17,0);
  returnCourse(g,[3675,715.45],[3633,735.75],-11,-12);
  // The coping follows the actual projected foot of the pool, including
  // the extra depth behind the north bank.
  curb(g,bank,-12,rng);
  thresholds(g);
  gallery(g);
  approach(g,libraryStairFlights.at(-1),false);
  approach(g,libraryExit,true);
  patina(g,rng);
  g.restore();
  lampSockets(g);
}
