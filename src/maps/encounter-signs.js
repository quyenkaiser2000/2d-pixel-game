// Small in-world cues. Nothing here changes the footprint of an encounter.
import {ellipse,polygon} from '../engine/pixels.js';
import {arc,diamond,outline,wash,TAU} from './tong-mon/inlay-art.js';

const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const gold='#edbd73',ink='#21192a',pearl='#fff4c1';
const colors={
  roots:['#103f39','#6ae3b4'],rescue:['#663329','#ffbe65'],escort:['#334743','#ffe5a0'],
  storm:['#192d55','#92ccff'],wolf:['#213d5d','#9ceaff'],
  turtle:['#62212a','#ff9d42'],cave:['#513320','#ffd072']
};

// A pair of open brackets points at the usable spot. Keep the middle
// transparent and leave the character clear when the action prompt appears.
export function drawContact(g,id,x,y,near,lift=0){
  const [dark,light]=colors[id];
  g.save();
  g.translate(x,y);
  wash(g,0,0,24,10,light+'55');
  for(const a of [0,Math.PI]){
    arc(g,0,0,14,5,a-.96,a+.96,dark,2.3);
    arc(g,0,0,14,5,a-.96,a+.96,light,1);
    diamond(g,Math.cos(a)*14,0,2,1.5,pearl);
  }
  if(!near){
    g.translate(0,-lift);
    wash(g,0,-17,18,21,light+'79');
    for(const [w,h,c] of [[8,10,dark],[6.7,8.5,light],[5,6.6,dark]])
      diamond(g,0,-18,w,h,c);
    diamond(g,0,-18,2.3,4,pearl);
    diamond(g,0,-5,1.5,2,light);
  }
  g.restore();
}

function keeper(g,id,t){
  const ice=id==='warden',paper=id==='librarian';
  const light=ice?'#a7edff':paper?'#ffcf82':'#ffe1a0';
  const x=ice?-28:28;
  wash(g,0,0,32,9,light+'40');
  for(let i=0;i<7;i++){
    const life=(i*.37+t*.3)%1;
    const u=x+Math.sin(i*23+life*4)*7;
    diamond(g,u,-5-life*34,Math.sin(life*Math.PI)*1.2,1.6,light);
  }
  g.translate(x,-36+Math.sin(2*t)*2);
  wash(g,0,0,19,24,light+'70');
  if(paper){
    g.rotate(.16);
    g.fillStyle='#451e28';g.fillRect(-7,-11,14,22);
    g.fillStyle='#ffdc92';g.fillRect(-6,-10,12,20);
    for(const y of [-10,10]){
      line(g,[[-9,y],[9,y]],ink,3.5);
      line(g,[[-9,y],[9,y]],gold,1.6);
    }
    for(let i=0;i<4;i++)line(g,[[-4,-6+i*2.5],[3-i%2*3,-6+i*2.5]],'#714430',1);
    g.fillStyle='#af3522';g.fillRect(1,4,3,3);
  }else if(ice){
    for(let i=0;i<6;i++){
      g.rotate(TAU/6);
      line(g,[[0,0],[0,11]],'#22608b',2.5);
      line(g,[[0,0],[0,11]],light,1.2);
      line(g,[[-3,8],[0,5],[3,8]],light,1.3);
    }
    diamond(g,0,0,3,4,'#fff');
  }else{
    g.rotate(.43);
    polygon(g,ink,[[-3,-7],[3,-7],[2,10],[0,15],[-2,10]]);
    polygon(g,'#fff7cc',[[-2,-7],[2,-7],[0,13]]);
    polygon(g,'#7db1bb',[[0,-7],[2,-7],[0,13]]);
    line(g,[[0,-7],[0,-15]],ink,4);
    line(g,[[0,-7],[0,-15]],gold,2);
    for(const [w,c] of [[4,ink],[2,gold]])line(g,[[-6,-9],[0,-6],[6,-9]],c,w);
    diamond(g,0,-6,2,2,'#d23f2b');
  }
}

export function omen(g,id,x,y,time,still){
  const t=still?0:time;
  g.save();g.translate(x,y);
  if(['librarian','warden','ta-hanh'].includes(id)){
    keeper(g,id,t);
  }else if(id==='moon'){
    for(const a of [0,Math.PI]){
      arc(g,0,0,34,12,a-.84,a+.84,'#152442',2.4);
      arc(g,0,0,34,12,a-.84,a+.84,'#9bd4f5',1);
      diamond(g,34*Math.cos(a),0,2,3,gold);
    }
    g.translate(0,-29+Math.sin(t)*1.5);
    wash(g,0,0,23,23,'#90ddff9a');
    g.beginPath();g.arc(0,0,11,.91,4.52);
    g.bezierCurveTo(-11,-4,-5,10,6.75,8.68);
    g.fillStyle='#dbfbff';g.fill();
    diamond(g,6,-3,2.4,4.4,pearl);
  }else if(id==='turtle'){
    for(let i=0;i<12;i++){
      const a=i*2.4,f=(i*.371+t*.35)%1,u=83*Math.cos(a),v=13*Math.sin(a)-32*f;
      wash(g,u,v,5,9,'#ff7115aa');
      ellipse(g,'#fff2a4',u,v,1,1.6);
    }
  }else if(id==='giao'){
    for(let i=0;i<19;i++){
      const a=i*2.4+t*.27,r=49+i*4.7;
      arc(g,0,0,r,r*.41,a,a+.19+i%4*.1,'#88c9ed70',.9);
      ellipse(g,'#d3f2ffba',r*Math.cos(a),r*.41*Math.sin(a),1.8,.7);
    }
  }else if(id==='wolf'){
    for(let i=0;i<7;i++){
      const u=-101+8*i+(i%2)*6,v=66-7*i;
      ellipse(g,'#f3ffffaa',u,v+1,3.2,2);
      ellipse(g,'#476182ac',u,v,3,1.7);
      for(let j=-1;j<=1;j++)ellipse(g,'#42577eac',u+j*2,v-3+j*.6,.8,1);
    }
    wash(g,-54,10,68,25,'#8aeaff66');
  }
  g.restore();
}
