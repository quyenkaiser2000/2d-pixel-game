import {ellipse,polygon,randomFrom} from '../engine/pixels.js';
import {slab} from './tong-mon/architecture-materials.js';
import {beveled,diamond,outline,wash} from './tong-mon/inlay-art.js';
import {dab} from './tong-mon/grove-tree-art.js';
import {smallSprite} from './tong-mon/static-sprite.js';
import {iceFringe} from './snow-rime.js';

const ink='#172338',gold='#e4b666',snow='#f3fdff';
const granite={edge:'#192e45',dark:'#274158',face:'#43617a',light:'#89abc1',trim:'#dff7ff'};
const project=(x,d,z)=>[x,d*.52-z];
const line=(g,p,c,w)=>outline(g,p,c,w,false);
const ends=[-31,31],sides=[-1,1];
const pier=18.8;

function light(g,x,y,r) {
  const glow=g.createRadialGradient(x,y,0,x,y,r);
  glow.addColorStop(0,'#ffe49f80');
  glow.addColorStop(.42,'#ffae4d35');
  glow.addColorStop(1,'#ffae4d00');
  g.fillStyle=glow;
  g.fillRect(x-r,y-r,2*r,2*r);
}

function lanternPost(g,x,y) {
  g.save();
  g.translate(x,y);
  slab(g,project,-5,5,-5.4,6,0,2.8,granite,1.8);
  slab(g,project,-4,4,-4,4,2.8,4.3,granite,1.4);
  diamond(g,0,1.64,1.58,1.32,ink);
  diamond(g,0,1.64,1.01,.81,gold);
  polygon(g,snow,[[-5,-2.4],[-4,-3.6],[-1,-3.7],[-3,-2.6],[-4,-1],[-5,-.8]]);
  dab(g,-2.6,-12,5.2,9.25,ink);
  dab(g,-2,-11,3.5,7.5,'#165864');
  dab(g,-1.65,-11,.98,7.5,'#379797');
  for(const z of [-11,-5]) {
    dab(g,-3.5,z,7,1.82,ink);
    dab(g,-3,z,6,.72,gold);
  }
  diamond(g,0,-7.4,1.75,2.3,gold);
  diamond(g,0,-7.4,.93,1.61,'#2c6166');
  diamond(g,0,-7.6,.5,.96,'#c7ffdc');

  // Warm paper is inset behind gilded bars beneath a snow-capped tile roof.
  light(g,0,-15,17);
  polygon(g,ink,beveled(0,-15.1,4.14,4.67,1.18));
  polygon(g,'#ad5025',beveled(0,-15.1,3.42,3.96,.77));
  polygon(g,'#ffa638',beveled(-.32,-15.1,2.96,3.65,.92));
  polygon(g,'#ffe995',beveled(-.35,-15,2.09,3.38,.56));
  for(const side of sides) line(g,[[side*2.1,-18.2],[side*1.92,-11.56]],'#783c26',.5);
  diamond(g,-.25,-15,1.61,2.98,'#ffffe6');
  const rim=[[-5.6,-20.1],[-3.1,-19.1],[3.1,-19.1],[5.6,-20.1]];
  polygon(g,ink,[[-5.8,-20.9],[-3.76,-21.1],[0,-24.6],[3.76,-21.1],[5.8,-20.9],
    [5.2,-19.1],[3.5,-18.19],[-3.5,-18.19],[-5.2,-19.1]]);
  polygon(g,'#1e5660',[[-4.7,-20.4],[0,-24.2],[4.7,-20.4],[2,-19.44],[-2,-19.44]]);
  for(const dx of [-3,-1,1,3]) line(g,[[dx,-19.72],[dx*.4,-22.53]],'#5ca49e',.56);
  line(g,rim,gold,.67);
  const side=Math.sign(x);
  line(g,[[side*5.14,-19.61],[side*5.14,-16.14]],ink,.8);
  diamond(g,side*5.14,-15.38,1.24,2.54,'#544233');
  diamond(g,side*5.14,-15.38,.92,2.03,gold);
  diamond(g,side*5.14,-15.48,.58,1.44,'#59f8dd');
  dab(g,side*5.14-.55,-13.5,1.22,2.5,'#237075');
  polygon(g,'#c2e2ee',[[-4.8,-21],[-2.69,-21.9],[-.3,-24.47],[3.65,-21.32],
    [1,-21.64],[-.64,-20.8],[-2,-21.1]]);
  line(g,[[-4.8,-21.2],[-2.67,-22],[0,-24.23]],snow,.92);
  diamond(g,0,-24.31,1.27,2.1,ink);
  diamond(g,-.14,-24.54,.77,1.49,gold);
  light(g,0,-15,8);
  g.restore();
}

function boards(g,rand) {
  // Only the joists project below the banks. Every tread stays at z=0.
  wash(g,4,3,26,39,'#0a2239db');
  wash(g,14,3,12,34,'#18314fbc');
  for(const y of [-20,-8,5,18]) {
    dab(g,-20,y,40,3.67,ink);
    dab(g,-20,y+.46,40,1.76,'#885642');
    dab(g,-20,y+.28,40,.67,'#ce8756');
    for(const side of sides) {
      iceFringe(g,19*side,y+3,.78,2+rand()*4.3);
      dab(g,side*19-1.2,y-.66,2.5,1.11,snow);
    }
  }
  dab(g,-16.5,-35,33,70,ink);
  const pine=['#956449','#a26e4b','#915c42','#b47d57','#a16d53'];
  for(let i=0;i<16;i++) {
    const y=-32+i*4;
    dab(g,-15,y,30,3.67,pine[Math.floor(rand()*pine.length)]);
    dab(g,-15,y,30,.75,'#dfaa77');
    dab(g,-15,y+3,30,.56,'#5b3334');
    for(let j=0;j<6;j++) {
      const u=rand()*22-13,v=y+1+rand()*1.8;
      line(g,[[u,v],[u+2,v-.26],[u+3+rand()*3,v]],j%2?'#482c3496':'#efb57499',.46);
    }
    for(const s of sides) {
      const x=s*11.8;
      ellipse(g,ink,x,y+1.85,.64,.53);
      dab(g,x-.42,y+1.33,.66,.37,'#e6c281');
      if(rand()>.72) continue;
      const a=s*(14-rand()*4),b=s*15;
      polygon(g,'#b8d4e8d6',[[b,y],[a,y+1],[a-s,y+3],[b,y+4]]);
      line(g,[[b,y],[a,y+1],[a-s,y+2.2]],snow,.82);
    }
  }
  // Polished foot traffic wears a pale, irregular stripe down the centre.
  const worn=g.createLinearGradient(-14,0,14,0);
  for(const [u,c] of [[0,'#28182e98'],[.27,'#e2cda822'],[.6,'#f4d7ac33'],[1,'#341a2861']]) worn.addColorStop(u,c);
  g.fillStyle=worn;
  g.fillRect(-14,-32,28,64);
  for(const s of sides) {
    const x=s*15;
    dab(g,x-1.18,-32,2.4,64,'#543836');
    dab(g,x-1,-31,.75,62,'#e5ad6d');
    for(const v of [-26,-6,10,27]) {
      const u=s*13.36;
      polygon(g,ink,beveled(u,v,1.73,2.51,.72));
      polygon(g,'#27676b',beveled(u,v,1.19,2.13,.53));
      diamond(g,u,v,.72,1.13,gold);
    }
    // Flush stone sills meet the path, with drifts confined to their ends.
    const y=s*33.5;
    polygon(g,ink,beveled(0,y,16.5,1.9,.92));
    dab(g,-15,y-1,30,2,'#486376');
    dab(g,-15,y-1.3,30,.5,'#b3d1e1');
    for(const side of sides) {
      diamond(g,side*8,y,1.97,1.24,gold);
      diamond(g,side*8,y,.94,.67,ink);
      const p=[[14,29],[10,31],[11,33],[6,34],[8,35.5],[13,36],[17,34]];
      polygon(g,'#ccdfed',p.map(([a,b])=>[a*side,b*s]));
      line(g,[[side*6,s*34],[side*8,s*34],[side*11,s*33]],snow,.75);
      for(let j=0;j<10;j++) dab(g,side*(5+rand()*9),s*(30+rand()*6),1+rand(),.92,snow);
    }
  }
}

function suspension(g,side) {
  const span=[];
  for(let i=0;i<=24;i++) {
    const t=i/24,sag=4*t*(1-t);
    // The ropes bow inwards from both flared stone anchors. The ties
    // start at the supporting cable and descend to the flat side beam.
    const y=62*t-31,x=side*(pier-2.83*sag);
    const top=y-10.7+sag*5.26;
    span.push([x,top]);
    if(i%4 || !i || i===24) continue;
    const p=[[x,top],[side*16,y]];
    line(g,p,ink,2.2);
    line(g,p,'#b78654',1.1);
    dab(g,side*16-1.6,y-.8,3.22,1.58,ink);
    dab(g,side*16-1,y-.66,2,.62,gold);
  }
  // Cast the handrope toward the southeast across the sunward boards.
  if(side<0) line(g,span.map(([x,y])=>[x+6,y+8]),'#3225375c',1.88);
  line(g,span,ink,2.66);
  line(g,span,'#9f623d',1.63);
  line(g,span.map(([x,y])=>[x-.34,y]),'#efba73',.52);
  for(let i=2;i<24;i+=2) {
    const [x,y]=span[i];
    const knot=i%4===0;
    line(g,[[x-1.4,y-.47],[x+1.4,y+.36]],ink,knot?2.1:1.1);
    if(knot) {
      line(g,[[x-1.2,y-.62],[x+1.1,y+.23]],gold,.82);
      ellipse(g,snow,x-.26,y-.94,1.59,.72);
    }
  }
}

export const drawPassBridge=smallSprite(80,68,47,g=>{
  const rand=randomFrom(68443);
  g.lineJoin='round';
  for(const y of ends) {
    wash(g,2,y,29,9,'#223b58b9');
    for(const s of sides) wash(g,s*pier+4,y+2,12,6,'#19314bd4');
  }
  boards(g,rand);
  for(let i=0;i<65;i++) {
    const x=(rand()-.5)*23,y=(rand()>.5?1:-1)*(33-rand()**2*29);
    dab(g,x,y,.47+rand()*1.36,.43+rand()*.52,i%4?'#e8f6ff7d':'#a6ceea89');
  }
  for(const s of sides) {
    suspension(g,s);
    for(const y of ends) {
      light(g,s*pier,y,13);
      lanternPost(g,s*pier,y);
    }
  }
});
