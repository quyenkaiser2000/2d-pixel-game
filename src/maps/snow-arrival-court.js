import {pixel,polygon,randomFrom} from '../engine/pixels.js';
import {beveled,contour,diamond,outline,path,wash} from './tong-mon/inlay-art.js';
import {smallSprite} from './tong-mon/static-sprite.js';
import {frost} from './snow-landmarks.js';
import {drawFrostSeal} from './snow-transit.js';
import {arrivalCourt,arrivalStairs} from './snow-arrival-layout.js';
import {drawFoundation} from './snow-court-foundation.js';

const {w,h,cut,rise}=arrivalCourt;
const ink='#172f40',gold='#d6a967',pearl='#ffe8ac',jade='#91eee3';
const frame=(n,y=0)=>beveled(0,y,w-n,h-n,cut-n*(2-Math.SQRT2));
const line=(g,p,c,t=.8)=>outline(g,p,c,t,false);
const between=([x,y],[u,v],k)=>[x+(u-x)*k,y+(v-y)*k];
const offset=(points,d)=>points.map(([x,y])=>[x,y+d]);

// Green-grey slate with staggered joints and glacial striations. Keep the
// same uninterrupted masonry beneath the separately drawn transfer array.
function floor(g,rand) {
  polygon(g,'#304c5a',frame(0));
  g.save();
  path(g,frame(0));
  g.clip();
  const tones=['#658589','#6d888e','#718c91','#718f90','#68838c','#748e96'];
  for(let j=-6;j<6;j++) {
    const y=(j+.5)*13;
    for(let i=-5;i<6;i++) {
      const x=i*34+(j%2)*17;
      const face=beveled(x,y,16.7,6.12,.55+rand()*1.1);
      polygon(g,tones[Math.floor(rand()*tones.length)],face);
      line(g,[face[6],face[7],face[0],face[1]],'#d5ebdf96',.82);
      line(g,face.slice(2,6),'#274055a1',.86);
      const v=y-4+rand()*7;
      if(rand()<.68) {
        const u=x+rand()*6-3;
        line(g,[[u-10,v+1.5],[u-6,v+.6],[u-5,v+.47-rand()],[u+6,v-1],[u+7+rand()*6,v-1.7]],'#d7e4d720',.8);
      }
      if(rand()<.17) {
        const u=x-12+rand()*21;
        const s=rand()<.5?1:-1;
        const crack=[[u,y-6],[u+s*1.1,y-5+rand()*2],[u-s*2,y-3+rand()*3],[u+s*rand()*3,y+rand()*3]];
        line(g,offset(crack,.65),'#aec7c38b');
        line(g,crack,'#344e5e85');
      }
      for(let k=0;k<24;k++) {
        pixel(g,x-15+rand()*29,y-5+rand()*9,1+rand()*2,1,k%3?'#23455736':'#e2ebd740');
      }
    }
  }
  const shade=g.createLinearGradient(-110,-90,95,72);
  shade.addColorStop(0,'#fbf1d833');
  shade.addColorStop(.51,'#c0e4f10c');
  shade.addColorStop(1,'#07204130');
  g.fillStyle=shade;
  g.fillRect(-w,-h,w*2,h*2);
  g.restore();
}

function gem(g,x,y,r) {
  for(const [k,c] of [[1,ink],[.83,gold],[.64,'#183d48'],[.46,jade]]) diamond(g,x,y,r*k,r*.64*k,c);
  polygon(g,'#f6fff6',[[x-r*.42,y],[x,y-r*.27],[x+r*.11,y]]);
}

function edging(g) {
  const outer=frame(.9),inner=frame(8.9);
  for(let i=0;i<8;i++) {
    const j=(i+1)%8;
    const n=[12,4,6,4][i%4];
    for(let k=0;k<n;k++) {
      const edge=ring=>[between(ring[i],ring[j],k/n),between(ring[i],ring[j],(k+1)/n)];
      const [a,b]=edge(outer),[c,d]=edge(inner);
      polygon(g,['#6c8795','#7894a0','#88a0aa'][(i+k)%3],[a,b,d,c]);
      line(g,[d,b],'#354d61',1.2);
      line(g,[between(d,c,.08),between(b,a,.08)],'#c0d4cd',.66);
      if(i>=3 && i<=5) {
        line(g,[b,[b[0],b[1]+4.4]],'#21394c',1);
      }
    }
  }
  for(const [n,c,t] of [[.7,'#d8e7dc',1.42],[3,ink,2.28],[3,gold,.97],
    [10,ink,10],[10,'#205062',7.3],[6.6,gold,1.13],[13.4,gold,1.13],[16,'#345762',.9]]) {
    outline(g,frame(n),c,t);
  }
  const rail=frame(10);
  for(let i=0;i<8;i++) {
    const n=[6,2,2,2][i%4];
    const at=t=>between(rail[i],rail[(i+1)%8],t/n);
    for(let j=0;j<n;j++) {
      const a=at(j+.13),b=at(j+.87),c=at(j+.5);
      line(g,[a,c,b],'#af915d',.94);
      line(g,[a,at(j+.33)],'#e3cf9a',.76);
      diamond(g,...c,4.1,2.5,ink);
      diamond(g,...c,3,1.65,gold);
      diamond(g,...c,1.6,.97,'#37838a');
      for(const k of [-.06,.06]) diamond(g,...at(j+.5+k+.36*Math.sign(k)),.97,.62,'#75b2b5');
    }
    gem(g,...rail[i],7.8);
  }
}

// Paired ruyi heads and a swept tail, inlaid flat into each corner. All
// ornaments stay outside the ellipse reserved for the moving spokes.
function cloud(g) {
  const panel=[[58,65],[72,59],[77,54],[95,54],[99,50],[99,42],
    [107,38],[125,38],[119,45],[116,46],[99,63],[85,65]];
  polygon(g,'#163647',panel);
  outline(g,panel,'#304b58',2.8);
  outline(g,panel,gold,1);
  const scrolls=[
    [[69,63],[81,62],[86,58],[96,58],[105,53],[107,48],[102,47],[101,51],[105,51]],
    [[89,63],[100,62],[109,54],[117,50],[117,45],[114,42],[109,43],[109,47],[113,47],[112,45]],
    [[54,63],[69,59],[74,53],[83,50],[90,51],[95,47],[93,43],[86,42],[84,45],[88,47],[90,45]]
  ];
  for(const points of scrolls) {
    contour(g,points,false,.46);
    for(const [c,t] of [[ink,2.73],[gold,1.32],[pearl,.51]]) {
      g.strokeStyle=c;g.lineWidth=t;g.stroke();
    }
  }
  const leaf=[[76,54],[86,48],[84,52],[78,54],[80,52]];
  polygon(g,'#195467',leaf);
  line(g,leaf,'#84ddcf',.86);
  line(g,[[106,42],[102,44],[100,48]],'#87d1c7',.92);
  line(g,[[67,61],[74,60],[82,55]],'#4e8484',.83);
  gem(g,81,59,5.2);
  gem(g,120,40,4.6);
}

// Project the depth of a stone onto its edge normal. Light then falls
// evenly across the full width of an oblique tread or riser.
function acrossStone(g,[x,y],[u,v],[endX,endY]) {
  const nx=v-y,ny=x-u;
  const run=((endX-x)*nx+(endY-y)*ny)/(nx*nx+ny*ny);
  return g.createLinearGradient(x,y,x+nx*run,y+ny*run);
}

// Each tread is a horizontal stone slab. Project its two long edges at
// the same height, then lower the next slab. Back-facing risers disappear
// behind the tread above them; the near flight exposes its risers.
function stair(g,{point,width,apronPoint,count},rand,lift,winter=true) {
  const at=(t,v,drop=t*lift)=>{
    const [x,y]=point(t,v);
    return [x-arrivalCourt.x,y-arrivalCourt.y+drop];
  };
  const edge=(t,s,drop)=>at(t,s*width(t),drop);
  const sideView=point(0,1)[0]===point(0,0)[0];
  const away=point(0,0)[1]-point(1,0)[1];
  const back=!sideView && away>0;
  const mouth=[edge(0,-1),edge(0,1),edge(1,1),edge(1,-1)];
  // A level apron meets the timber deck at x=273. The other two aprons
  // turn into the trail, with a narrower, partly buried outer course.
  const footPoint=(t,v)=>{
    const [x,y]=apronPoint(t,v);
    return [x-arrivalCourt.x,y-arrivalCourt.y+lift];
  };
  const apron=[mouth[3],mouth[2],footPoint(1,1),footPoint(1,-1)];
  if(back && lift) {
    const [x,y]=at(1,0);
    wash(g,x+3,y+3,width(1)+20,15,'#102a4dd4');
    for(const s of [-1,1]) {
      const [u,v]=edge(1,s);
      if(winter) frost(g,[[u-9,v-4],[u-6,v-7],[u-2,v-6],[u+3,v-8],
        [u+9,v-4],[u+5,v],[u-6,v+2]],1.3);
    }
  }
  polygon(g,'#344d62',offset(apron,1));
  for(let j=0;j<3;j++) {
    const a=j*2/3-1,b=a+2/3;
    const slab=[footPoint(0,a),footPoint(0,b),footPoint(1,b),footPoint(1,a)];
    polygon(g,['#718894','#829ba2','#68848f'][j],slab);
    outline(g,slab,'#334b5b',.85);
    line(g,[between(slab[0],slab[1],.08),between(slab[3],slab[2],.08)],'#bed6dc',.67);
    if(j!==1) {
      const s=j-1;
      if(winter) frost(g,[footPoint(.3,s),footPoint(1,s*1.16),footPoint(1.13,s*.45),
        footPoint(.76,s*.56),footPoint(.65,s*.8)],.6);
    }
  }
  polygon(g,'#1a3653',mouth);
  if(lift) {
    polygon(g,'#2c436751',offset(mouth,4));
    line(g,offset([mouth[2],mouth[3]],2),'#35547383',5);
    for(const s of [-1,1]) {
      const [x,y]=edge(1,s);
      wash(g,x+1.7,y+1,14,6,'#233b60c9');
    }
  }

  const step=lift/count;
  function tread(i) {
    // The upper step hides one riser's height of the rear tread.
    // Centre its joints and inlays on the part visible to the camera.
    const a=i/count+(back?step/away:0),b=(i+1)/count;
    // At the front the first riser is the exposed face of the deck itself.
    // Looking across the flight only the side of a tread is visible.
    const z=(i+(sideView?.5:1))*step;
    const p=edge(a,-1,z),q=edge(a,1,z),u=edge(b,1,z),v=edge(b,-1,z);
    const joint=width(a)*(i%2?.29:-.32);
    if(lift && !back && !sideView) {
      const head=offset([p,q],-step);
      const face=acrossStone(g,head[0],head[1],p);
      face.addColorStop(0,'#142d40');
      face.addColorStop(.6,'#486478');
      face.addColorStop(1,'#233e53');
      polygon(g,face,[...head,q,p]);
      line(g,offset(head,1.5),'#789394',.65);
      line(g,[at(a,joint,z-step),at(a,joint,z)],'#172d43',.74);
      line(g,head,'#d2ddcd',1.16);
      line(g,[p,q],'#162b3b',1.1);
    }
    const stone=acrossStone(g,p,q,v);
    if(back && lift) {
      // The riser faces away. Its overhang casts a narrow shadow on
      // the lower stone, while the exposed nose catches the sky.
      stone.addColorStop(0,'#162f45');
      stone.addColorStop(.19,'#36516a');
      stone.addColorStop(.4,'#728f9b');
      stone.addColorStop(.81,'#a4b9b7');
      stone.addColorStop(1,'#d2ddd3');
    } else {
      stone.addColorStop(0,'#425d6a');
      stone.addColorStop(.42,i%2?'#839b9f':'#799399');
      stone.addColorStop(1,'#afc2bc');
    }
    polygon(g,stone,[p,q,u,v]);
    const seam=[at(a,joint,z),at(b,joint,z)];
    line(g,seam,'#395664',.87);
    line(g,offset(seam,.74),'#ccdfd3',.5);
    for(let k=0;k<16;k++) {
      const t=a+(b-a)*(.11+.74*rand());
      pixel(g,...at(t,(rand()-.5)*width(t)*1.65,z),1+rand()*1.1,.8,
        k%3?'#37526a47':'#dae7da6e');
    }
    // The same inlay as the Sơn Môn steps, set into each tread plane.
    for(const s of sideView?[-1]:[-1,1]) {
      const t=(a+b)/2,center=s*(width(t)-(sideView?5:7));
      for(const [size,color] of [[1,'#234550'],[.68,gold],[.38,'#39707b']]) {
        const dt=.24*size*(b-a),dv=(sideView?2.5:3.35)*size;
        polygon(g,color,[at(t-dt,center,z),at(t,center+dv,z),at(t+dt,center,z),at(t,center-dv,z)]);
      }
    }
    if(back && lift) {
      const chip=between(v,u,i%2?.63:.35);
      line(g,[chip,[chip[0]+1,chip[1]+1.1],[chip[0]+3,chip[1]]],'#4e6776',.84);
      line(g,offset([u,v],1.32),'#e4eddd',.84);
      line(g,offset([u,v],.51),'#70888c',.65);
    }
    line(g,[u,v],'#173444',1.25);
    line(g,[between(u,q,.11),between(v,p,.11)],back?'#c2d4cf':'#e1ede0',.93);
    if(i===count-1) {
      const drift=(t,d)=>at(t,width(t)-d,z);
      if(winter) frost(g,[drift(a,1),drift((a+b)/2,3.1),drift(b,4.5),drift(b,1)],.5);
    }
  }

  // The stone stringers share the exact head and foot of the flight.
  // A vertical return from the head ties the near side into the plinth.
  function cheek(s) {
    const atSide=(t,inset,d=0)=>at(t,s*(width(t)+inset),t*lift+d);
    const band=(a,b,d)=>[atSide(0,a,d),atSide(1,a,d),atSide(1,b,d),atSide(0,b,d)];
    const half=back?3.65:sideView?3:2.6;
    if(lift && !back && s>0) {
      const base=[atSide(0,half,lift),atSide(1,half)];
      const panel=[atSide(0,half,-2),...base,atSide(1,half,-2)];
      polygon(g,'#425e71',panel);
      outline(g,panel,ink,1);
      for(let i=1;i<count;i++) {
        const t=i/count;
        line(g,[atSide(t,half),between(...base,t)],'#213e53',.9);
      }
      line(g,offset(base,-1.6),'#7899a4',1.1);
      line(g,base,ink,1.3);
    }
    const reach=back && s<0?14:8;
    const shade=acrossStone(g,atSide(0,0),atSide(1,0),atSide(0,-reach));
    shade.addColorStop(0,'#102938d6');
    shade.addColorStop(1,'#16334800');
    polygon(g,shade,band(-reach,0,0));
    if(back && lift) {
      // Each coping block has a top, a vertical return and a gold channel.
      for(let i=count-1;i>=0;i--) {
        const a=i/count,b=(i+1)/count;
        const cap=[atSide(a,-half,-4),atSide(b,-half,-4),
          atSide(b,half,-4),atSide(a,half,-4)];
        polygon(g,'#233d54',[cap[0],cap[3],atSide(a,half),atSide(a,-half)]);
        polygon(g,s<0?'#96adb0':'#708d99',cap);
        outline(g,cap,ink,.9);
        line(g,[atSide(a,0,-4),atSide(b,0,-4)],'#234655',4.2);
        line(g,[atSide(a,0,-4),atSide(b,0,-4)],gold,.95);
        line(g,offset([cap[0],cap[3]],-1),'#d2ddd1',.76);
        line(g,[cap[0],cap[3]],ink,.96);
      }
      if(!winter)return;
      const [x,y]=edge(0,s);
      for(const [level,r,color] of [[1,5.6,ink],[3,5,'#54717c'],[5,4.5,'#264353'],
          [7,5.4,gold],[8,5.7,ink],[9,4.9,'#88a8ad']]) {
        polygon(g,color,beveled(x,y-level,r,r*.61,r*.39));
      }
      gem(g,x,y-9,4.8);
      return;
    }
    polygon(g,ink,band(-half,half,0));
    const cap=band(-half,half,-2.3);
    polygon(g,'#779399',cap);
    outline(g,cap,ink,.98);
    polygon(g,'#205062',band(-half*.63,half*.63,-2.3));
    line(g,[atSide(0,0,-2.3),atSide(1,0,-2.3)],gold,.94);
    line(g,cap.slice(0,2),'#cfdfcd',.8);
    for(let i=1;i<count;i++) {
      const t=i/count;
      line(g,[atSide(t,-half,-2.3),atSide(t,half,-2.3)],ink,.75);
    }
  }

  for(let i=0;i<count;i++) tread(back?count-i-1:i);
  if(back && lift) {
    const shade=g.createLinearGradient(...at(0,0),...at(1,0));
    shade.addColorStop(0,'#0c233e8c');
    shade.addColorStop(.36,'#17315040');
    shade.addColorStop(1,'#2e536700');
    polygon(g,shade,mouth);
  }
  cheek(-1);
  cheek(1);
  // The upper seam stays on the perimeter, with no stone in the courtyard.
  line(g,[at(0,2-width(0)),at(0,width(0)-2)],'#e4ddbb',1);

  for(const side of [-1,1]) for(const t of [0,1]) {
    if(!t && !sideView) continue;
    const [x,y]=edge(t,side);
    if(t && lift) {
      // Loose snow over the joint between the stair foot and the path.
      const drift=[[x-6,y+.7],[x-3,y-.7],[x+4,y-.5],[x+6.3,y+1],
        [x+2,y+2.4],[x-3.6,y+2.2]];
      if(winter) frost(g,drift,.84);
    }
    const cap=beveled(x,y-5,sideView?3.4:4.3,2.65,1.52);
    polygon(g,ink,offset(cap,5.8));
    polygon(g,'#4d6475',offset(cap,4.65));
    polygon(g,'#213f50',offset(cap,3.3));
    outline(g,offset(cap,2.4),gold,.8);
    polygon(g,'#708a99',cap);
    outline(g,cap,ink,1);
    gem(g,x,y-5,sideView?3:3.7);
    if(t && winter) frost(g,[[x-4,y-5],[x-2,y-7.4],[x+1,y-7.5],[x+4,y-6],[x+.5,y-5.4]],.83);
  }
}

function snow(g,rand) {
  // Stagger the drifts at joints along the outside lip. Keep the north
  // stairs and both side landings swept through to the road.
  const rim=frame(.4);
  for(let i=0;i<8;i++) {
    const a=rim[i],b=rim[(i+1)%8],n=[19,7,11,7][i%4];
    for(let j=0;j<n;j++) {
      if(rand()<.37) continue;
      const [x,y]=between(a,b,(j+.73*rand())/n);
      const w=4+rand()*10,h=1.2+w*rand()*.31;
      if(arrivalStairs.some(({point,width})=>{
        const [cx,cy]=point(0,0);
        return Math.abs(cx-arrivalCourt.x-x)<width(0)+w+2 &&
          Math.abs(cy-arrivalCourt.y-y)<width(0)+h+2;
      })) continue;
      const drift=[[-1,0],[-.69,-.54],[-.35,-.68],[-.19,-1],[.42,-.8],
        [.68,-.35],[1,.12],[.48,.74],[.22,.48],[-.23,.76],[-.67,.29]]
        .map(([u,v])=>[x+w*u,y+h*v]);
      frost(g,drift,.6+h*.31);
      for(let k=0;k<9;k++) {
        const u=x+w*(rand()*2-1),v=y+(rand()-.5)*h*3;
        pixel(g,u,v+1,1+rand()*2,1,'#344b6042');
        pixel(g,u,v,1+rand()*2,1,'#f0fbffca');
      }
    }
  }
}

function court(g,lift,winter=true,opening=0) {
  const rand=randomFrom(19037);
  g.lineJoin='round';g.lineCap='round';
  if(lift) drawFoundation(g,frame,lift,randomFrom(19037),winter);
  // Paint away-facing steps first so the deck occludes their upper riser.
  const [west,north,east]=arrivalStairs;
  g.save();
  if(!winter)g.translate(arrivalCourt.x-north.point(0,0)[0],0);
  if(!opening)stair(g,north,randomFrom(192),lift);
  g.restore();
  floor(g,rand);
  // Leave a level stone threshold where the landing opens onto the lake.
  if(opening){
    // The floor normally stops under the trim. Complete the exposed paving.
    for(let i=-2;i<2;i++){
      const u=i*opening/2;
      const slab=[[u+.4,-h],[u+opening/2-.4,-h],[u+opening/2-.4,-78.5],[u+.4,-78.5]];
      polygon(g,i%2?'#728d8f':'#678489',slab);
      line(g,[slab[3],slab[0]],'#bacac0',.6);
      line(g,[slab[3],slab[2]],'#405c66',.75);
    }
    g.save();
    g.beginPath();
    g.rect(-w-2,-h-2,2*w+4,2*h+4);
    g.rect(-opening,-h-2,opening*2,20);
    g.clip('evenodd');
  }
  edging(g);
  if(opening)g.restore();
  for(const side of [-1,1]) {
    for(const half of [-1,1]) {
      g.save();
      g.scale(side,half);
      cloud(g);
      g.restore();
    }
  }
  if(!winter)return;
  snow(g,rand);
  stair(g,west,randomFrom(193),lift);
  stair(g,east,randomFrom(194),lift);
}

// The lake flight cuts through the rear trim. The last two treads dip
// below the surface, so fade the stone and side rails together.
export const drawLakeCourt=smallSprite(310,154,112,g=>{
  const head=-h,run=66;
  const width=t=>54-10*t;
  const point=(t,v)=>[arrivalCourt.x+v,arrivalCourt.y+head-run*t];
  const apronPoint=(t,v)=>point(1+t*.14,v*(width(1)-3*t));
  const fade=g.createLinearGradient(0,head-8,0,head-run+rise-7);
  fade.addColorStop(0,'#fff');
  fade.addColorStop(.52,'#ffffff85');
  fade.addColorStop(1,'#ffffff00');
  g.save();
  stair(g,{point,width,apronPoint,count:5},randomFrom(192),rise,false);
  g.globalCompositeOperation='destination-in';
  g.fillStyle=fade;
  g.fillRect(-155,-154,310,266);
  g.restore();
  // The deck is nearest the camera and hides the top riser.
  court(g,rise,false,width(0));
  line(g,[[-54,head],[54,head]],'#d7e7db',1.15);
  for(const side of [-1,1]){
    const u=side*width(0);
    line(g,[[u,head],[u,head+16]],ink,2.5);
    line(g,[[u,head],[u,head+16]],gold,1);
  }
});
export const drawForestCourt=smallSprite(418,134,140,g=>court(g,rise,false));
const plate=smallSprite(418,134,140,g=>court(g,rise));
export function drawArrivalCourt(g,x,y,overview=false) {
  if(overview) {
    // The minimap is a plan: all its pins and pointer coordinates are unprojected.
    g.save();g.translate(x,y);court(g,0);g.restore();
  } else {
    y-=rise;
    plate(g,x,y);
  }
  drawFrostSeal(g,x,y);
}
