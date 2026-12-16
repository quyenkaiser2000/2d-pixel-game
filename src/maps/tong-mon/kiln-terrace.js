import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,TAU,wash} from './inlay-art.js';
import {stoneCourse} from './seal-stone-art.js';
import {herbKiln} from './valley-layout.js';

const ink='#1b3433',gold='#c29c5f',sun='#ffe4a1';
const foot=['#415451','#61736b','#344644','#88947e','#cdd1a6'];
const wall=['#66786e','#879888','#435b54','#969b80','#dfd4ad'];
const slab=['#879383','#b4b89a','#596f67','#c5c3a6','#ffefc3'];
const jade=['#1e5048','#337061','#1c433e','#436f60','#bbce96'];
export const kilnTableHeight=14;
export const kilnSeatHeight=kilnTableHeight+5;
const line=(g,p,c,w=.85)=>outline(g,p,c,w,false);

// The stone courses and flanking returns share a 1:2 ground projection.
// The corner insets occupy the sloping faces rather than the cap above.
function masonry(g) {
  const plan=stoneCourse(g,0,61,40,17,0,2,foot);
  stoneCourse(g,0,59,39,16,2,4,slab);
  stoneCourse(g,0,57,38,15,4,11,wall);
  for(const s of [-1,1]) {
    g.save();
    g.scale(s,1);
    const panel=beveled(22,11.8,17.5,2.55,1.7);
    polygon(g,ink,panel);
    line(g,panel.slice(3,7),'#a5ad8e');
    for(let i=0;i<5;i++) {
      const x=10+i*6;
      line(g,[[x-3,11.7],[x,10.1],[x+3,11.7],[x,13.3],[x-3,11.7]],i%2?'#769b80':gold,.77);
    }
    g.save();
    g.transform(1,-.5,0,1,42,11.7);
    const recess=beveled(7.5,0,5.6,2.35,1.4);
    polygon(g,'#294741',recess);
    line(g,recess.slice(3,7),'#b6b78f');
    diamond(g,7.5,0,3.6,1.8,gold);
    diamond(g,7.5,0,1.7,1.1,ink);
    g.restore();
    g.restore();
  }
  stoneCourse(g,0,59,39,16,10,11.5,jade);
  const top=stoneCourse(g,0,61,40,17,11.5,kilnTableHeight,slab);
  for(const u of [-42,0,42]) {
    g.save();
    g.translate(u,17.7);
    stoneCourse(g,0,4,4,2,0,2,foot);
    stoneCourse(g,0,3,3,1,2,8,wall);
    stoneCourse(g,0,4,3,1,8,10,slab);
    diamond(g,0,-4.2,2.7,3.6,ink);
    diamond(g,0,-4.2,2.1,2.8,gold);
    diamond(g,0,-4.3,1.15,1.8,'#72dabc');
    pixel(g,-1,-5,1,1,sun);
    g.restore();
  }
  line(g,[plan[4],plan[5]],'#192d2bb3',1);
  return top;
}

function tabletop(g,top) {
  const rng=randomFrom(5580);
  g.save();
  polygon(g,'#c3c2a6',top);
  g.clip();
  g.translate(0,-kilnTableHeight);
  for(let i=-2;i<=2;i++) {
    const y=i*11;
    for(let j=-3;j<=2;j++) {
      const x=j*31+(i%2)*13;
      const shape=beveled(x,y,15.5,5.5,1.25);
      polygon(g,['#b9b69a','#c3bea1','#cec7a6','#b6b79c'][Math.floor(rng()*4)],shape);
      line(g,shape.slice(3,7),'#696f5b',.7);
      line(g,shape.slice(0,3),'#efdfbd',.7);
    }
  }
  for(let i=0;i<128;i++)
    pixel(g,rng()*122-61,rng()*42-21,1+rng()*2,.65,i%3?'#3c4d423b':'#fff5c082');
  const trim=top.map(([x,y])=>[x*.94,(y+kilnTableHeight)*.86]);
  outline(g,trim,ink,3.4);
  outline(g,trim,'#527063',2.1);
  outline(g,trim,'#dab878',.7);
  for(const s of [-1,1]) for(const y of [-17.2,17.2]) {
    diamond(g,s*31,y,5,2,ink);
    diamond(g,s*31,y,3.7,1.3,sun);
    diamond(g,s*31,y,2,.8,'#4a9474');
  }
  g.restore();
  outline(g,top,ink,1.2);
  line(g,top.slice(3,7),'#fff3c5',1);
}

// The hearth is socketed into a round, raised bed of wedge-cut stone.
function hearth(g) {
  wash(g,5,3,39,17,'#24352899');
  ellipse(g,'#192c2988',3,3,30,14);
  ellipse(g,ink,0,0,28.5,13.8);
  ellipse(g,'#405a51',0,-1,28,13.3);
  arc(g,0,-1.5,28,13.3,.1,3.04,gold,1);
  ellipse(g,ink,0,-4,28.6,13.7);
  g.translate(0,kilnTableHeight-kilnSeatHeight);
  const point=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r*.47];
  for(let i=0;i<20;i++) {
    const a=i*TAU/20,b=a+TAU/20,m=(a+b)/2;
    const block=[point(a,28),point(m,28),point(b,28),point(b,22),point(m,22),point(a,22)];
    polygon(g,i%3?'#93a08a':'#babe9c',block);
    line(g,block.slice(0,3),i<10?'#f4e7bc':'#64776c',.8);
    line(g,block.slice(2,4),'#384c47');
    if(i%2) {
      diamond(g,...point(m,25.2),2.3,1.18,ink);
      diamond(g,...point(m,25.2),1.22,.68,gold);
    }
  }
  ellipse(g,'#1e3834',0,0,22.5,10.8);
  arc(g,0,0,21.5,10.1,0,TAU,gold,.78);
  ellipse(g,'#6b8072',0,0,20.4,9.3);
  ellipse(g,'#374b45',0,-.5,18.6,8);
  for(let i=0;i<12;i++) {
    const a=i*TAU/12;
    line(g,[point(a,20),point(a,10)],ink,.72);
  }
  ellipse(g,'#192f2b',0,-1.2,13,6.5);
  arc(g,0,-1,13,6.4,.1,3,gold,.8);
  for(let i=-2;i<=2;i++) {
    const x=i*3.3,y=2.6-i*i*.33;
    ellipse(g,'#0f2525',x,y,1.22,2.1);
    ellipse(g,'#bd6235',x,y+.2,.67,1.2);
  }
  ellipse(g,'#081c1d66',4,-.7,19,6.2);
  wash(g,0,3,16,6,'#fc893d7f');
}

export function drawKilnTerrace(g) {
  g.save();
  g.translate(herbKiln.x,herbKiln.y);
  polygon(g,'#1725238a',beveled(4,3,61,20,11));
  const top=masonry(g);
  tabletop(g,top);
  g.translate(0,-kilnTableHeight);
  hearth(g);
  g.restore();
}
