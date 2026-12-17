import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {seal,traceStars,motionBounds} from './tang-van-inscription.js';
import {drawAcademyGround} from './academy-art.js';
import {drawArchiveTrail} from './tang-van-trail.js';
import {drawLibraryApproach} from './van-kiem-architecture.js';
import {libraryBeds,libraryExit,libraryGardenSteps,libraryRails} from './island-layout.js';
import {diamond,outline,TAU} from './inlay-art.js';
import {jewel,stoneCourse} from './seal-stone-art.js';
import {drawMasonryFlight,drawMasonryCheeks,drawStairFootShadow,sealStone} from './masonry-art.js';

const ink='#211c39',slate='#433b64',bronze='#b18555',gold='#e9bc79',paper='#ffedbe',lilac='#dcbcff';
const plum=['#514365','#8c7b98','#362e51','#ac9bb2','#e8d5cd'];
const dark=['#393149','#674e69','#28253b','#796685','#bb9cad'];
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const pitch=.59;

function rail(g,points) {
  const posts=[points[0]];
  for(let i=1;i<points.length;i++) {
    const [x,y]=points[i-1],[u,v]=points[i];
    const n=Math.ceil(Math.hypot(u-x,(v-y)/pitch)/45);
    for(let j=1;j<=n;j++) posts.push([x+(u-x)*j/n,y+(v-y)*j/n]);
  }
  line(g,points.map(([x,y])=>[x+4,y+2]),'#21173265',7);
  for(let i=1;i<posts.length;i++) {
    const [x,y]=posts[i-1],[u,v]=posts[i];
    const at=(t,h)=>[x+(u-x)*t,y+(v-y)*t-h];
    for(const h of [2,10]) {
      line(g,[at(0,h),at(1,h)],ink,4);
      line(g,[at(0,h+1),at(1,h+1)],h===2?'#918394':gold,1.3);
    }
    for(const j of [.21,.5,.79]) {
      const piece=[at(j-.13,6),at(j,10),at(j+.13,6),at(j,2)];
      polygon(g,slate,piece);outline(g,piece,j===.5?gold:'#a99694',1.05);
      if(j===.5) diamond(g,...at(j,6),1.6,1.8,lilac);
    }
  }
  for(const [i,[x,y]] of posts.entries()) {
    g.save();g.translate(x,y);
    stoneCourse(g,0,5.7,4.2,2,0,3,plum);
    stoneCourse(g,0,3.8,3,1,3,13,dark);
    line(g,[[0,-3],[0,-11]],bronze,1.1);
    stoneCourse(g,0,5.2,4.6,2,12,15,plum);
    if(!i || i===posts.length-1) jewel(g,0,-17,1.7,3.1,lilac);
    g.restore();
  }
}

function border(g,pts) {
  line(g,pts,ink,4.5);
  line(g,pts,bronze,2);
  line(g,pts,paper,.55);
}

function exit(g,flight) {
  const {x,top,bottom,width,topWidth,cheek}=flight;
  drawStairFootShadow(g,flight,cheek,sealStone);
  drawMasonryFlight(g,flight,sealStone);
  drawMasonryCheeks(g,flight,cheek,sealStone);
  for(const s of [-1,1]) {
    const a=x+s*(topWidth+cheek)*.5,b=x+s*(width+cheek)*.5;
    const shadow=g.createLinearGradient(a,top,a-s*12,top+(b-a)*s*12/(bottom-top));
    shadow.addColorStop(0,'#201936c9');shadow.addColorStop(1,'#281b4100');
    polygon(g,shadow,[[a,top],[b,bottom],[b-14*s,bottom],[a-14*s,top]]);
    border(g,[[a,top-6],[b,bottom-6]]);
    g.save();g.translate(b,bottom);
    stoneCourse(g,0,5,4,2,0,8,dark);
    stoneCourse(g,0,6,5,2,8,11,plum);
    diamond(g,0,-3,1.4,2.5,gold);
    g.restore();
  }
}

function flowerBed(g,[x,y,rx,ry]) {
  const rng=randomFrom(x*791+y);
  g.save();g.translate(x,y);
  ellipse(g,'#19162b77',4,3,rx+6,ry+3);
  for(const [h,r,c] of [[0,2,ink],[2,1,slate],[4,1,bronze],[5,1,ink],[7,2,'#a398b0'],[7,0,'#e4c494'],[7,-1,ink],[6,-3,'#413345']])
    ellipse(g,c,0,-h,rx+r,ry+r*.58);
  for(let i=0;i<12;i++) {
    const a=i*TAU/12;
    line(g,[[(rx+2)*Math.cos(a),-7+(ry+1)*Math.sin(a)],[(rx-1)*Math.cos(a),-7+(ry-1)*Math.sin(a)]],slate,.9);
  }
  for(let i=0;i<30;i++) {
    const u=(rng()-.5)*(rx-4)*1.58,v=-8+(i/30-.5)*ry;
    const h=rng()*7+5,s=rng()>.5?1:-1;
    polygon(g,i%2?'#35575a':'#233947',[[u,v+1],[u-4,v-2],[u-7,v-h],[u,v-4],[u+6,v-h*.8],[u+3,v]]);
    line(g,[[u,v],[u+5*s,v-h*.86]],'#82a791',.7);
    if(i%2) continue;
    for(let j=0;j<5;j++) {
      const a=j*TAU/5;
      ellipse(g,j%2?'#ebc5eb':i%6?'#b588d4':'#fff2ea',u+2*Math.sin(a),v-h+1.4*Math.cos(a),1.6,1.35);
    }
    diamond(g,u,v-h,1.2,1.3,'#ffd06b');
  }
  g.restore();
}

export function drawArchiveCourt(g,land) {
  g.save();g.lineJoin='round';
  // A single sampling scale keeps stone joints sharp across both entrances.
  drawArchiveTrail(g,land);
  for(const bed of libraryBeds) flowerBed(g,bed);
  drawAcademyGround(g,'library');
  drawLibraryApproach(g);
  seal(g);
  for(const r of libraryRails) rail(g,r);
  exit(g,libraryExit);
  exit(g,libraryGardenSteps);
  g.restore();
}

export const archiveLayer={
  bounds:{x:2996,y:330,w:810,h:591},scale:2,court:true,paint:drawArchiveCourt,
  motionBounds,motion:traceStars
};
