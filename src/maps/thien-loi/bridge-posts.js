import {ellipse,polygon} from '../../engine/pixels.js';
import {diamond,outline} from '../tong-mon/inlay-art.js';
import {jewel,mirrored,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

const ink='#14152f',gold='#c7955b',glint='#ffdf9b';
const basalt=['#383c60','#596485','#23243e','#7985a1','#afbbd5'];
const indigo=['#242c50','#475479','#191b39','#515c80','#819ac0'];
const brass=['#966444','#d39f65','#563540','#d4a565','#ffdf9b'];
const line=(g,points,c,w=1)=>outline(g,points,c,w,false);

function finial(g){
  // Rear socket and prongs cradle the lower facets of the stone.
  ellipse(g,ink,0,-36,9,4);
  ellipse(g,'#4973a3',0,-36,7,2.6);
  const cut=[[0,-61.4],[7,-53],[5,-45],[0,-38],[-5,-45],[-7,-53]];
  polygon(g,'#4964ae',cut);
  outline(g,cut,ink,2.8);
  outline(g,cut,gold,1.2);
  polygon(g,'#72dcfa',[cut[0],[-2,-49],cut[5]]);
  polygon(g,'#beffff',[cut[0],[2,-52],[-2,-49]]);
  polygon(g,'#96cff6',[cut[0],cut[1],[2,-52]]);
  polygon(g,'#76c4f2',[cut[4],cut[5],[-2,-49],cut[3]]);
  polygon(g,'#3581cf',[cut[2],[2,-52],cut[1]]);
  polygon(g,'#adfaff',[[-2,-49],[2,-52],cut[3]]);
  diamond(g,0,-51,1.6,6.2,'#f1ffff');
  line(g,[cut[0],cut[5],cut[4]],glint);
  mirrored(g,side=>{
    const wing=[[0,-36],[6,-41],[11,-50],[12,-44],[9,-39],[5,-36],[9,-36],[6,-33],[2,-33]];
    polygon(g,side===1?'#7c533e':gold,wing);
    outline(g,wing,ink,1.5);
    line(g,wing.slice(0,3),side===1?gold:glint,1.3);
    line(g,[[3,-36],[7,-38],[10,-42]],'#ffda89',1);
  });
  jewel(g,0,-36,3.4,4.6,'#8be9ff');
}

function post(end){
  return smallSprite(30,end?63:37,7,g=>{
    g.lineJoin='round';
    const course=(r,z,h,c)=>stoneCourse(g,0,r,r*.82,r*.39,z,h,c);
    const r=end?13:11,cap=end?35:30;
    ellipse(g,'#0f132d8a',.5,.4,r+1,5.9);
    course(r,0,4,basalt);
    course(r-2,4,6,brass);
    course(r-3,6,8,indigo);
    course(r-5,8,cap-7,indigo);
    // Thin bronze channels follow the two chamfers of the front face.
    mirrored(g,side=>{
      const x=(r-5)*.61;
      line(g,[[x,-6],[x,-cap+10]],side<0?'#e7b27a':'#906445');
    });
    jewel(g,0,end?-14:-12,end?3.2:2.6,end?6.1:4.3,end?'#88dafe':'#778fbd');
    course(r-3,cap-7,cap-5,brass);
    course(r-1,cap-5,cap-1,basalt);
    course(r-2,cap-1,cap,brass);
    if(end)finial(g);
    else{
      course(7,cap,cap+1.4,indigo);
      jewel(g,0,-cap-1.4,4,2.2,'#9dd7eb');
    }
  },{density:3});
}

const middle=post(false),terminal=post(true);
export function pylon(g,x,y,end){
  (end?terminal:middle)(g,x,y);
}
