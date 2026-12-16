import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,contour,diamond,outline,path,TAU,wash} from './inlay-art.js';
import {drawHerbBudLight,drawHerbCrownLight} from './herb-crown.js';
import {herbBalustrade} from './herb-lotus.js';
import {stoneCourse} from './seal-stone-art.js';
import {stairTreadAt} from './layout.js';
import {stairHalfWidthAt} from './island-layout.js';
import {herbDoorDepth,herbHall,herbHallCheek,herbHallCourt,herbHallFlights,herbHallGroundY,
  herbHallLandings,herbHallPlan,herbHallView,herbProjection,herbRidgeY,herbSideRoofs} from './herb-hall-layout.js';
import {drawMasonryFlight,drawStairFootShadow} from './masonry-art.js';

const bronze='#bd9864', gold='#e9cc8e', light='#f8efcc', jade='#477663', ink='#2d493e';
const limestone=['#dbd3b7','#e1d9bf','#ccc7a9','#d3cfb4','#d7ccb0'];
const plinth=['#979c85','#bdb89c','#737e6c','#d8d0b4','#fff0c6'];
export const herbStairStone={
  wall:['#33443b','#737c69','#4f6557','#b4b49a','#969d81','#eadfbb','#627664','#889178','#566a58','#b5b69b'],
  tread:['#d3c9ad','#c5bea5','#d8ceb1'],riser:['#7c826e','#73806d'],
  nose:'#eee3c3',shadow:'#364b40',joint:'#a69f85',riserJoint:'#44584a',fleck:'#8a8a6f67',
  groundShadow:'#233b2dba'
};

function leaf(ctx,x,y,angle,size,face=gold,shadow=jade) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.scale(size,size);
  polygon(ctx,shadow,[[0,2],[-4,-2],[-5,-7],[0,-14],[5,-8],[5,-4]]);
  polygon(ctx,face,[[0,1],[-3,-3],[-4,-7],[0,-13],[3,-8],[3,-4]]);
  detailLine(ctx,0,1,0,-10,shadow);
  detailLine(ctx,0,-4,-2,-6,shadow);
  ctx.restore();
}

export function herbRosette(ctx,x,y,r,tone=gold) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(r/16,r*.56/16);
  // The socket sits below the paving, with its near lip catching the sun.
  ellipse(ctx,'#f7e7c9b3',0,1.2,16.8,16.8);
  ellipse(ctx,'#243d36',0,0,16.6,16.6);
  ellipse(ctx,'#334d42',0,.6,14.5,14.5);
  arc(ctx,0,0,15.3,15.3,0,TAU,'#a28a56',1);
  arc(ctx,0,0,15.3,15.3,Math.PI,TAU,tone,.97);
  const blade=new Path2D('M0 -1 Q-6 -6 0 -13 Q6 -6 0 -1Z');
  for(let i=0;i<8;i++){
    ctx.fillStyle=i%2?'#397960':'#679a70';ctx.fill(blade);
    ctx.lineWidth=.96;ctx.strokeStyle=tone;ctx.stroke(blade);
    polygon(ctx,'#b4ca91',[[0,-2],[-1.5,-7],[0,-11]]);
    ctx.rotate(TAU/8);
  }
  ellipse(ctx,ink,0,0,4.1,4.1);
  ellipse(ctx,gold,0,0,3.25,3.25);
  ellipse(ctx,jade,0,0,2.24,2.24);
  ellipse(ctx,light,-.6,-.5,1,1);
  ctx.restore();
}

// The straight drop belongs to the masonry face. The rim projects in
// the ground plane and overshadows the mortar under it.
export function herbRetainingFace(ctx,a,b,height,seed) {
  const [x,y]=a,[ux,uy]=b,dx=ux-x,dy=uy-y;
  const turn=Math.abs(dy)>1,shadow=dy*dx<0;
  const random=randomFrom(seed);
  const at=(t,z)=>[x+dx*t,y+dy*t+z];
  const band=(z,v)=>[at(0,z),at(1,z),at(1,v),at(0,v)];
  const cap=Math.min(4,height*.27),toe=Math.min(4,height*.28);
  polygon(ctx,'#2c433584',band(height-1,height+4).map(([u,v])=>[u+2,v+2]));
  polygon(ctx,shadow?'#354b42':'#475646',band(0,height));
  const count=Math.max(1,Math.round(Math.hypot(dx,dy)/26));
  const rows=height>=12?2:1;
  const course=(height-toe-2)/rows;
  for(let row=0;row<rows;row++) {
    const z=2+row*course,low=z+course-.65;
    for(let i=0;i<=count;i++) {
      const l=Math.max(0,(i-row*.45)/count),r=Math.min(1,(i+.96-row*.45)/count);
      if(r<=l) continue;
      const tint=shadow?['#526c60','#587365','#657b69']:['#7d8972','#88917a','#778570'];
      polygon(ctx,tint[Math.floor(random()*tint.length)],[at(l,z),at(r,z),at(r,low),at(l,low)]);
      outline(ctx,[at(l,z),at(r,z)],shadow?'#a1af8e5e':'#d9cda966',.7,false);
    }
  }
  // A projecting cap casts its strongest shadow immediately underneath.
  polygon(ctx,'#1c362c9c',band(.1,2.35));
  polygon(ctx,turn?'#455b53':'#506c5d',band(height-toe,height-.8));
  outline(ctx,[at(0,height-toe+.5),at(1,height-toe+.5)],'#adc49b',.82,false);
  outline(ctx,[at(0,height),at(1,height)],'#34493b',1,false);
  polygon(ctx,shadow?'#a5af93':'#c5bfa4',band(-cap,0));
  outline(ctx,[at(0,-cap),at(1,-cap)],'#6e806d',.8,false);
  outline(ctx,[at(0,-.42),at(1,-.42)],'#f0e4bf',.85,false);
  for(let i=0;i<count*4;i++) {
    const t=random(),v=-cap*random(),w=Math.min(1-t,.09/count);
    outline(ctx,[at(t,v),at(t+w,v)],i%2?'#6c755e92':'#fff4cba1',.53,false);
  }
  for(let i=1;i<count;i++) {
    const t=i/count;
    outline(ctx,[at(t,-cap),at(t,0)],'#7e8e74',.9,false);
    if(random()<.28) {
      const [u,v]=at(t,0);
      outline(ctx,[[u,v-1],[u+1,v+2],[u+.6,v+5]],'#5b6a52',.85,false);
      for(let j=0;j<4;j++) pixel(ctx,u+(random()-.5)*5,v+random()*3-2,2,1,'#7f916791');
    }
  }
}

function courtPaving(ctx) {
  const random=randomFrom(36191);
  polygon(ctx,'#3648396c',herbHallCourt.map(([x,y])=>[x+5,y+13]));
  polygon(ctx,'#929781',herbHallCourt);
  ctx.save();
  path(ctx,herbHallCourt);
  ctx.clip();
  for(let y=1348,row=0;y<1518;y+=13,row++) for(let x=250-(row%2)*19;x<696;x+=38) {
    pixel(ctx,x,y,37,12,limestone[Math.floor(random()*limestone.length)]);
    pixel(ctx,x+1,y,35,1,'#fff2cc9e');
    pixel(ctx,x+1,y+11,35,1,'#82957b83');
    for(let i=0;i<4;i++) pixel(ctx,x+4+random()*29,y+3+random()*7,1+random()*3,1,
      i%3?'#90977852':'#f8ecca80');
    if(random()<.17) outline(ctx,[[x+18,y+7],[x+22,y+8],[x+28,y+6],[x+33,y+7]],'#f9edba8c',.7,false);
  }
  const shade=ctx.createLinearGradient(0,1430,0,1491);
  shade.addColorStop(0,'#102e28a3');
  shade.addColorStop(.39,'#28463447');
  shade.addColorStop(1,'#79957300');
  polygon(ctx,shade,herbHallCourt);
  outline(ctx,herbHallCourt,'#738370',13);
  outline(ctx,herbHallCourt,'#4a6355',9);
  outline(ctx,herbHallCourt,'#c5bb9b',6);
  ctx.restore();
  for(const flank of [herbHallCourt.slice(5,9),herbHallCourt.slice(10,15)]) {
    for(let i=1;i<flank.length;i++) {
      // The platform toes bend into the central walk at the last bays.
      const [a,b]=[flank[i-1],flank[i]].sort((p,q)=>p[0]-q[0]);
      const height=Math.min(12,5+Math.abs((a[0]+b[0])*.5-herbHall.x)*.04);
      herbRetainingFace(ctx,a,b,height,a[0]*71+b[1]);
    }
  }
  const seam=[[298,1450],[342,1474],[418,1489],[449,1505],[514,1505],[548,1493],[641,1493],[675,1470]];
  outline(ctx,seam,'#738875',3.5,false);
  outline(ctx,seam,'#dfcd9d',1,false);
  for(const [u,v] of seam.slice(1,-1)) {
    diamond(ctx,u,v,5.2,2.8,ink);
    diamond(ctx,u,v,3.9,1.7,gold);
    diamond(ctx,u,v,2.4,1.2,jade);
  }
}

function flightWidth(section,y) {
  return stairHalfWidthAt(section,y)*.52;
}

// Cloth wraps around the nosing in separate tread and riser planes.
function clothCourse(ctx,section,top,nose,bottom) {
  const {x}=section,a=flightWidth(section,top),b=flightWidth(section,nose),c=flightWidth(section,bottom);
  const fabric=ctx.createLinearGradient(0,top,0,nose);
  fabric.addColorStop(0,'#153e36');
  fabric.addColorStop(.38,'#2f705b');
  fabric.addColorStop(1,'#4b9070');
  polygon(ctx,fabric,[[x-a,top],[x+a,top],[x+b,nose],[x-b,nose]]);
  if(nose<bottom) {
    const fold=ctx.createLinearGradient(0,nose,0,bottom);
    fold.addColorStop(0,'#0b2628');
    fold.addColorStop(.74,'#205248');
    fold.addColorStop(1,'#0d2e2b');
    polygon(ctx,fold,[[x-b,nose],[x+b,nose],[x+c,bottom],[x-c,bottom]]);
  }
  for(const s of [-1,1]) {
    const edge=[[x+s*(a-2),top],[x+s*(b-2),nose],[x+s*(c-2),bottom]];
    outline(ctx,edge,'#133a35',2.8,false);
    outline(ctx,edge.slice(0,2),gold,1.12,false);
    outline(ctx,edge.slice(1),'#a37745',1.05,false);
    outline(ctx,[[x+s*(a-4),top],[x+s*(b-4),nose]],'#b7c899',.65,false);
  }
  if(nose<bottom) pixel(ctx,x-b+2,nose-1,2*b-4,1,'#c5d3a87a');
}

export function drawHerbFlight(ctx,section,markCloth=false) {
  const random=randomFrom(section.x*31+section.top*17);
  drawMasonryFlight(ctx,section,herbStairStone,random);
  const {x,top,bottom}=section;
  for(let y=top,row=0;y<bottom;row++) {
    const {nose,end}=stairTreadAt(section,y);
    const a=stairHalfWidthAt(section,y),b=stairHalfWidthAt(section,nose);
    const c=stairHalfWidthAt(section,end);
    const grade=ctx.createLinearGradient(0,y,0,nose);
    grade.addColorStop(0,'#344a40ad');
    grade.addColorStop(.58,'#53695300');
    grade.addColorStop(1,'#fff3be74');
    polygon(ctx,grade,[[x-a,y],[x+a,y],[x+b,nose],[x-b,nose]]);
    polygon(ctx,'#18372ebe',[[x-b,nose],[x+b,nose],[x+c,nose+.78],[x-c,nose+.78]]);
    outline(ctx,[[x-c,end-.26],[x+c,end-.26]],'#233f38',.66,false);
    for(let k=0;k<4;k++) {
      const u=x-a+1+random()*(2*a-3);
      ctx.fillStyle=k%2?'#a8ae90ad':'#354b407a';
      ctx.fillRect(u,nose+1+random()*.65,.6+random()*2.1,.42);
    }
    for(let k=0;k<3;k++) {
      const u=x-b+random()*2*b;
      pixel(ctx,u,nose-1,1+random()*3,1,k%2?'#adac92':'#b8b69b');
    }
    if(markCloth) {
      clothCourse(ctx,section,y,nose,end);
      if(nose-y>=3) {
        const center=(y+nose)*.5;
        if(row%2===0) {
          ellipse(ctx,'#173b31',x,center,3,1.65);
          ellipse(ctx,gold,x,center,2.13,1.18);
          ellipse(ctx,'#77ba97',x,center,1.26,.78);
          for(const side of [-1,1]) {
            const reach=flightWidth(section,y)-5;
            contour(ctx,[[x+side*2,center+.3],[x+side*reach*.59,y+.6],[x+side*reach,y+.75],
              [x+side*reach*.81,center+1],[x+side*reach*.7,center]]);
            ctx.lineWidth=.78;
            ctx.strokeStyle='#efcf84';
            ctx.stroke();
          }
        } else for(const s of [-1,1])
          polygon(ctx,'#b8d394',[[x,center+.7],[x+s*2,center-.7],[x+s*5,center-.9],[x+s*2,center+.6]]);
      }
    }
    y=end;
  }
}

export function herbStairSides(ctx,section,cheek) {
  const {x,top,bottom}=section;
  for(const s of [-1,1]) {
    const u=x+s*stairHalfWidthAt(section,top),v=x+s*stairHalfWidthAt(section,bottom);
    const run=section.run?1:0;
    const a=[u,top-4-run*2],b=[v,bottom-4],c=[v+s*cheek,bottom-4],d=[u+s*cheek,top-4-run*2];
    const fade=ctx.createLinearGradient(u,top,u-s*(s===1?10:15),top);
    fade.addColorStop(0,s===1?'#273b318c':'#253c31b8');
    fade.addColorStop(1,'#30483f00');
    polygon(ctx,fade,[[u,top],[v,bottom],[v-s*8,bottom],[u-s*16,top]]);
    polygon(ctx,s===1?'#4c6055':'#637768',[d,c,[c[0],bottom+2],[d[0],top+2]]);
    polygon(ctx,'#42574b',[b,c,[c[0],bottom+3],[b[0],bottom+3]]);
    polygon(ctx,'#5a6f60',[a,b,[b[0],bottom+1],[a[0],top]]);
    const cap=ctx.createLinearGradient(u,top,v,bottom);
    cap.addColorStop(0,'#6b7f6d');
    cap.addColorStop(.28,s===1?'#a9ac90':'#bdbea3');
    cap.addColorStop(1,'#d5d0aa');
    polygon(ctx,cap,[a,d,c,b]);
    outline(ctx,[a,b],'#e3d9b4',1,false);
    outline(ctx,[d,c],'#607965',1,false);
    outline(ctx,[b,c],'#f0dfb3',.83,false);
    outline(ctx,[[a[0]+s*1.5,a[1]],[b[0]+s*1.5,b[1]]],'#657664',.68,false);
    if(bottom-top>=13) for(const t of [.29,.66]) {
      const px=a[0]+(b[0]-a[0])*t,py=a[1]+(b[1]-a[1])*t;
      outline(ctx,[[px,py],[px+s*cheek,py]],'#637762',.85,false);
      outline(ctx,[[px,py+.8],[px+s*cheek,py+.8]],'#d1c7a4',.65,false);
    }
  }
}

function stairs(ctx) {
  const lower=herbHallFlights.at(-1);
  drawStairFootShadow(ctx,lower,herbHallCheek,herbStairStone);
  for(const section of [...herbHallFlights,...herbHallLandings].sort((a,b)=>a.top-b.top)) {
    const {x,top,bottom,run,topWidth,width}=section;
    if(run) drawHerbFlight(ctx,section,true);
    else {
      polygon(ctx,limestone[0],[[x-topWidth/2,top],[x+topWidth/2,top],[x+width/2,bottom],[x-width/2,bottom]]);
      pixel(ctx,x-width/2,bottom-2,width,1,light);
      clothCourse(ctx,section,top,bottom,bottom);
      herbRosette(ctx,x,(top+bottom)*.5,8);
    }
    herbStairSides(ctx,section,herbHallCheek);
  }
}

const roof=['#2b5249','#5e936e','#143e39','#47755d','#e6c38a'];
function lantern(g,x,y) {
  g.save();
  g.translate(x,y);
  ellipse(g,'#23372e87',3,2,10,4);
  wash(g,0,0,17,8,'#ffcb6d62');
  stoneCourse(g,0,7.7,6,2.5,0,3,plinth);
  stoneCourse(g,0,6.8,5,2.2,3,5,roof);
  stoneCourse(g,0,5.4,4.8,2.2,5,15,plinth);
  ellipse(g,ink,0,-7.8,2.21,3.9);
  ellipse(g,gold,0,-7.8,1.65,3.14);
  ellipse(g,jade,0,-7.8,1.07,2.5);
  stoneCourse(g,0,6.7,5,2.3,14,16,roof);
  stoneCourse(g,0,7.8,6,2.4,16,18,plinth);
  const glass=g.createRadialGradient(-1,-22,0,0,-22,8.2);
  for(const [t,c] of [[0,'#fffef4'],[.47,'#ffec9f'],[.8,'#e19341'],[1,'#824433']]) glass.addColorStop(t,c);
  polygon(g,glass,[[-6,-29],[6,-29],[6,-17],[3.5,-15.8],[-3.5,-15.8],[-6,-17]]);
  for(const s of [-1,1]) {
    const u=s*3.45;
    polygon(g,s===1?'#91412a74':'#d3813147',[[u,-28],[6*s,-29],[6*s,-17],[u,-15.8]]);
    for(const px of [u,s*6]) {
      const a=px===u?-15.8:-17;
      outline(g,[[px,-29],[px,a]],'#3b3023',1.6,false);
      outline(g,[[px-.33,-29],[px-.33,a]],gold,.64,false);
    }
    outline(g,[[0,-26],[u,-23],[0,-18.8]],'#b06935',.68,false);
  }
  outline(g,[[-6,-17],[-3.5,-15.8],[3.5,-15.8],[6,-17]],'#80512a',1.3,false);
  wash(g,0,-22,13,14,'#ffdd7b91');
  stoneCourse(g,0,7.4,6,2.9,28,30,roof);
  // Each valley rolls down to the same hexagonal drip edge.
  const edge=[[-10,-32.5],[-5,-28.5],[5,-28.5],[10,-32.5],[5,-35],[-5,-35]];
  const glaze=['#558973','#297367','#113f40','#112f32','#215145','#326656'];
  for(let i=0;i<6;i++) {
    const a=edge[i],b=edge[(i+1)%6];
    polygon(g,glaze[i],[[0,-37],a,b]);
    outline(g,[[0,-37],a],i<3?'#98b89b':'#2a4440',.72,false);
  }
  for(let i=-2;i<=2;i++) outline(g,[[i,-34],[i*2,-29]],'#133831',.78,false);
  for(const [c,w] of [['#142b2a',2.4],[gold,1.2]]) outline(g,edge.slice(0,4),c,w,false);
  ellipse(g,'#b38044',0,-37,2.6,1.35);
  ellipse(g,light,-.4,-38,1.12,1.37);
  g.restore();
}

export function drawHerbHallCourt(ctx) {
  courtPaving(ctx);
  const {x}=herbHall, lower=herbHallFlights.at(-1);
  // Paint the contact shadows on the paving. They extend beyond the
  // building's sprite and must stay on the ground when the roof fades.
  const {main,towers,wings}=herbHallPlan;
  for(const {left,right,front} of [main,...wings,...towers]) {
    const y=herbHallGroundY(front),a=x+herbProjection(left,front,0)[0],b=x+herbProjection(right,front,0)[0];
    const shade=ctx.createLinearGradient(0,y-2,0,y+16);
    shade.addColorStop(0,'#112723d9');
    shade.addColorStop(.38,'#1a2c268f');
    shade.addColorStop(1,'#26372d00');
    polygon(ctx,shade,[[a-2,y-3],[b,y-3],[b+10,y+16],[a+5,y+16]]);
  }
  for(const side of [-1,1]) {
    const u=x+side*88,y=lower.bottom-11;
    outline(ctx,[[u-side*27,y],[u,y],[u+side*10,y+7]],bronze,1,false);
    herbRosette(ctx,u,y,16);
    leaf(ctx,u+side*23,y+6,side*.62,.55,'#608469','#97a98b');
  }
}

// Kept separate from the larger valley raster so that the steps can use
// the same 3x source density as the porch without upscaling every flower bed.
function drawHerbHallSteps(ctx) {
  const {x}=herbHall,lower=herbHallFlights.at(-1);
  stairs(ctx);
  for(const side of [-1,1]) {
    const near=Array.from({length:5},(_,i)=>{
      const y=lower.top+i*(lower.bottom-lower.top)/4;
      return [x+side*(stairHalfWidthAt(lower,y)+herbHallCheek/2),y];
    });
    const upper=herbHallFlights[0];
    const link=[x+side*(stairHalfWidthAt(upper,upper.bottom)+herbHallCheek/2),upper.bottom];
    herbBalustrade(ctx,[link,...near],false);
    // The far post continues the upper handrail. A second tall lamp here
    // would be cut off behind the projected foundation of the hall.
    lantern(ctx,...near.at(-1));
  }
}

const {doorY}=herbHallView;
const foot=herbHallFlights.at(-1);
// Include both lanterns, the outer edge of their light pools, and the
// projected contact shadows past the last tread.
const stepHalf=foot.width/2+herbHallCheek+19;
export const herbHallStepLayer={
  bounds:{x:herbHall.x-stepHalf,y:doorY-26,w:stepHalf*2,h:foot.bottom-doorY+42},
  scale:3,court:true,paint:drawHerbHallSteps
};
const sill=herbProjection(0,herbDoorDepth,0)[1];
let amberLight,lotusLight;
function lightStamp(tone) {
  const image=canvas(96,96);
  wash(image.getContext('2d'),48,48,48,48,tone);
  return image;
}

// The ground lighting pass shades the rail and stairs with the terrain.
// Return warm light from the lanterns to both their glass and nearby stone.
export function drawHerbHallLight(ctx,time,reduced,bounds) {
  amberLight??=lightStamp('#ffc56f');
  const {x}=herbHall,lower=herbHallFlights.at(-1);
  const pulse=reduced?0:Math.sin(time*1.55);
  const alpha=ctx.globalAlpha;
  const shine=(image,u,v,rx,ry,power)=>{
    if(bounds && (u+rx<bounds.x || u-rx>bounds.x+bounds.width ||
        v+ry<bounds.y || v-ry>bounds.y+bounds.height)) return;
    ctx.globalAlpha=alpha*power;
    ctx.drawImage(image,u-rx,v-ry,2*rx,2*ry);
  };
  ctx.save();
  ctx.globalCompositeOperation='screen';
  drawHerbCrownLight(ctx,x,herbRidgeY,time,reduced,graphics.particles,bounds);
  for(const {at:[dx,y]} of herbSideRoofs) {
    drawHerbBudLight(ctx,x+dx,y,Math.sign(dx),time,reduced,graphics.particles,bounds);
  }
  lotusLight??=lightStamp('#8dfbc5');
  shine(lotusLight,x,sill-40,14,9,.27+.08*pulse);
  shine(amberLight,x,sill-15,2.9,17,.39);
  shine(amberLight,x,sill+2,24,7,.44+.05*pulse);
  shine(amberLight,x,doorY,25,7,.17+.03*pulse);
  for(const side of [-1,1]) {
    const u=x+side*(lower.width+herbHallCheek)*.5;
    const flicker=reduced?0:Math.sin(time*3.6+side)*.045;
    shine(amberLight,u,lower.bottom-22,6,9,.7+flicker);
    shine(amberLight,u,lower.bottom-22,24,26,.34-flicker);
    shine(amberLight,u,lower.bottom,34,12,.39+flicker);
  }
  ctx.restore();
}
