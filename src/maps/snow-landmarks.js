import {clamp,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {gameFont} from '../engine/game-font.js';
import {graphics} from '../engine/graphics.js';
import {beam,column,frontRect,lattice,slab} from './tong-mon/architecture-materials.js';
import {arc,beveled,contour,diamond,outline,TAU,wash} from './tong-mon/inlay-art.js';
import {jewel,scroll} from './tong-mon/seal-stone-art.js';
import {lotusWings} from './tong-mon/mountain-roof.js';
import {smallSprite} from './tong-mon/static-sprite.js';

const stone={edge:'#26384b',dark:'#3f5265',face:'#667b8f',light:'#9cb6c7',trim:'#d5e6ee'};
const cedar={edge:'#251f2c',dark:'#472e34',face:'#844439',light:'#c37850',trim:'#dbb06e'};
const gold='#deb777',sun='#fff3be',ink='#1d2d40',ice='#9be7f3',snow='#f3fcfd';
const project=(x,d,z)=>[x,.52*d-.86*z];
const line=(g,points,color,width=1)=>outline(g,points,color,width,false);
const row=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const lower=(points,h)=>points.map(([x,y])=>[x,y+h]);

export function frost(g,points,depth) {
  for(const [h,color] of [[depth,'#4a6c88'],[depth*.69,'#a2c6dd'],[0,'#e0f2fc']]) {
    contour(g,lower(points,h),true,.32);
    g.fillStyle=color;
    g.fill();
  }
  g.save();
  g.clip();
  const left=Math.min(...points.map(p=>p[0])),right=Math.max(...points.map(p=>p[0]));
  const y=Math.min(...points.map(p=>p[1])),h=Math.max(...points.map(p=>p[1]))-y;
  const tint=g.createLinearGradient(left,y,right,y+h);
  tint.addColorStop(0,'#fffef5db');
  tint.addColorStop(.46,'#cfe8fb30');
  tint.addColorStop(1,'#7ca4c88f');
  g.fillStyle=tint;
  g.fillRect(left,y,right-left,h);
  const rng=randomFrom(Math.round(left*57+y*39));
  for(let i=0;i<(right-left)*h*.19;i++) {
    const u=left+rng()*(right-left),v=y+h*rng();
    pixel(g,u,v,1+rng()*2,1,i%3?'#ffffff79':'#8cb0d059');
  }
  g.restore();
  line(g,points.slice(0,3),snow,.75);
}

export function icicle(g,x,y,w,h) {
  polygon(g,'#5c92ac',[[x-w,y],[x+w,y],[x-.24*w,y+h]]);
  polygon(g,'#c4edf8',[[x-w,y],[x+.36*w,y],[x-.24*w,y+h]]);
  line(g,[[x-w*.64,y],[x-.33*w,y+h*.66]],snow,.46);
}

function trim(g,p,width) {
  line(g,p,ink,width+1.2);
  line(g,p,'#875939',width);
  line(g,lower(p,-.24*width),gold,width*.54);
  line(g,lower(p,-.34*width),sun,.47);
}

// Tiles, windblown drifts, ice and the underside share one curved lip.
// The shorter, foreshortened rear corners appear behind the two hips.
function roof(g,half,ridge,top,rise,seed) {
  const rng=randomFrom(seed);
  const lift=rise*.37;
  const face=(u,t)=>[u*(ridge+(half-ridge)*t),top+rise*t**.75-(1.7+t*lift)*u**6];
  const cross=t=>row(48,u=>face(2*u-1,t));
  const eave=cross(1),back=cross(0);
  for(const s of [-1,1]) {
    const [x,y]=face(s,1),[a,b]=face(s,0);
    const hip=[[a,b],[x-s*4,y-14],[x-s*2,y-10],[x,y]];
    polygon(g,s<0?'#3c7185':'#203f59',hip);
    for(let i=1;i<6;i++) {
      const p=hip[1];
      line(g,[[a+(p[0]-a)*i/6,b+(p[1]-b)*i/6],[a+(x-a)*i/6,b+(y-b)*i/6]],'#a2bec482',.75);
    }
    trim(g,hip,1.65);
    frost(g,[[a,b-.5],[x-s*8,y-14.5],[x-s*4,y-15],[x-s*6,y-12],[x-s*11,y-12.5]],1);
  }
  const skirt=eave.map(([x,y])=>[x*.94,y+5]);
  polygon(g,'#372532',[...eave,...skirt.toReversed()]);
  trim(g,skirt,1.5);
  const field=[...back,...eave.toReversed()];
  const color=g.createLinearGradient(0,top,0,top+rise);
  for(const [u,c] of [[0,'#1b3049'],[.44,'#39697d'],[.86,'#26536a'],[1,'#132b40']]) color.addColorStop(u,c);
  polygon(g,color,field);
  const n=Math.round(half/3.2);
  for(let j=1;j<5;j++) {
    const seam=cross(j/5);
    line(g,seam,ink,1.22);
    line(g,lower(seam,.45),'#6695a6',.6);
  }
  for(let i=-n+1;i<n;i++) {
    const u=i/n;
    const rib=row(12,t=>face(u,t));
    line(g,rib,ink,1.55);
    line(g,rib.map(([x,y])=>[x-.44,y]),'#87b8c8',.78);
    const [x,y]=rib.at(-1);
    pixel(g,x-1,y+2,2,2,i%2?'#b88857':'#6b4642');
    if(rng()<.38) icicle(g,x,y+1.3,.45+rng()*.45,2+rng()*5);
  }
  // Cold-blue windward edge and a ragged scalloped underside of the snow.
  const front=row(4*n,t=>face(2*t-1,.3+.12*Math.cos(t*14+seed)+.06*Math.cos(t*21)+rng()*.22));
  frost(g,[...back,...front.reverse()],2.5);
  for(let i=0;i<26;i++) {
    const [x,y]=face(rng()*1.8-.9,.63+rng()*.25);
    pixel(g,x,y,1+2*rng(),1,'#d3f4ff96');
  }
  for(const s of [-1,1]) {
    const [x,y]=face(s,1);
    const hip=row(15,t=>face(s,t));
    trim(g,[...hip,[x+s*2,y-1],[x+s*3,y-5],[x+s*2,y-6]],2.35);
    const [a,b]=face(s,0);
    trim(g,[[a,b],[a+s*2,b-1.4],[a+s*2.4,b-4.6]],2);
    frost(g,[[a,b-2],[a+s*4,b+1],[a+s*7,b+4.5],[a+s*3,b+3]],1.25);
  }
  trim(g,eave,2);
  trim(g,back,2.4);
  for(let i=-n+1;i<n;i++) {
    const [x,y]=face(i/n,1);
    ellipse(g,ink,x,y,1.25,1.16);
    ellipse(g,i%3?'#a99064':sun,x-.12,y-.2,.65,.6);
  }
  frost(g,[[half*-.83,eave[5][1]-1],...cross(.91).slice(5,13),
    ...lower(eave.slice(5,13),-.6).reverse()],1.4);
}

export function drawFrostRoof(g,half,ridge,top,rise,seed) {
  // On the trail lights, scale the depth of beams and icy eaves with the canopy.
  const scale=Math.min(1,half/30,rise/22);
  g.save();
  g.translate(0,top);
  g.scale(scale,scale);
  roof(g,half/scale,ridge/scale,0,rise/scale,seed);
  g.restore();
}

function footing(g,half,depth,width) {
  const p=project;
  wash(g,6,depth*.27,half+17,depth*.8,'#1d3558aa');
  const contact=[[-half,-9],[half,-9],[half+8,6],[half+5,depth*.56],[-half+9,depth*.59],[-half,depth*.26]];
  polygon(g,'#29476355',contact);
  slab(g,p,-half,half,-depth,depth,0,6,stone,6);
  slab(g,p,-half-.5,half+.5,-depth,depth,6,8,stone,6);
  const lip=depth*.52;
  const rng=randomFrom(half);
  for(let x=-half+8;x<half-4;x+=14) {
    line(g,[[x,lip],[x,lip-3]],stone.dark,.7);
    line(g,[[x+4,lip-3],[x+4,lip-5]],stone.dark,.7);
  }
  for(let x=-half+10;x<half-5;x+=11) line(g,[[x,lip-7],[x,-4]],'#68889fa2',.75);
  line(g,[[-half+3,lip-8],[half-3,lip-8]],'#365471a8',.7);
  for(let i=0;i<half*2;i++) {
    const x=(rng()-.5)*(half*2-8);
    pixel(g,x,lip-rng()*11-2,2,1,i%3===0?'#fff7d74d':'#4056734a');
  }
  polygon(g,'#18334e61',[[-half+7,-8],[half-10,-7],[half-2,lip-5],[-half+13,lip-5]]);
  wash(g,0,lip-7,half,.56*depth,'#1629418a');
  for(let i=0;i<3;i++) {
    const h=i*2.66,d=depth+12-i*4;
    slab(g,p,-width+i*.8,width-i*.8,d-5,d,h,h+2.66,stone,1.1);
  }
  for(const s of [-1,1]) {
    const x=s*(half-6);
    line(g,[[x,lip-5],[x,lip-.4]],stone.dark);
    frost(g,[[x-s*7,lip-7.8],[x,lip-8.6],[x+s*4,lip-9],[x,lip-7],[x-s*4,lip-7]],1.4);
  }
}

function lamp(g,x) {
  g.save();
  g.globalCompositeOperation='screen';
  wash(g,x,3,18,7,'#ffd7809c');
  g.restore();
  slab(g,project,x-4,x+4,4,10,8,11,stone,2);
  pixel(g,x-2,-15,4,10,ink);
  pixel(g,x-1,-15,2,10,stone.light);
  const rim=beveled(x,-15,4.3,5.3,1.3);
  polygon(g,'#ffa658',rim);
  outline(g,rim,ink,1.2);
  pixel(g,x-2,-19,4,8,sun);
  pixel(g,x-1,-18,1,6,'#ffffff');
  for(const s of [-1,1]) line(g,[[x+2.5*s,-19],[x+2.5*s,-11]],'#874430',.7);
  polygon(g,'#294254',[[x-6,-19],[x,-25],[x+6,-19],[x+4,-18],[x-4,-18]]);
  line(g,[[x-6,-19],[x,-18.5],[x+6,-19]],gold,.9);
  frost(g,[[x-5,-20],[x-1,-24],[x+1,-24],[x+5,-20],[x,-21]],1.2);
  g.save();
  g.globalCompositeOperation='screen';
  wash(g,x,-15,12,14,'#ffb94f82');
  g.restore();
}

function scrollAt(g,side,x,y,s) {
  g.save();
  g.scale(side,1);
  scroll(g,x,y,s);
  g.restore();
}

function lampAt(g,x,y) {
  g.save();g.translate(x,y);
  const glass=beveled(0,0,4.9,7.2,2.5);
  polygon(g,'#f78229',glass);
  outline(g,glass,ink,1.2);
  for(const s of [-1,1]) {
    line(g,[[s*2.8,-6],[s*3.4,0],[s*2.8,6]],'#a53d1d',.7);
    pixel(g,-4,7*s-1,8,2,ink);
    pixel(g,-3,7*s-1,6,1,gold);
  }
  diamond(g,0,0,3,6,sun);
  pixel(g,-1,8,2,5,'#ae352d');
  diamond(g,0,10,1.5,1.8,gold);
  g.restore();
}

function shrine(g) {
  footing(g,31,12,11);
  frontRect(g,project,-17,17,-7,8,45,ink);
  slab(g,project,-14,14,-9,1,8,11,stone,1.5);
  ellipse(g,'#1d4356',0,-24,12,12);
  arc(g,0,-24,11.5,11.5,0,TAU,gold,.72);
  arc(g,0,-24,8,8,0,TAU,'#74cad6',.6);
  g.save();g.translate(0,-24);
  for(let i=0;i<8;i++) {
    g.rotate(TAU/8);
    diamond(g,0,-9.9,1.35,1.45,ice);
    diamond(g,0,-5,2.1,3.6,'#818765');
    diamond(g,0,-5,1.5,3,'#66eed1');
  }
  g.restore();
  for(const s of [-1,1]) {
    column(g,project,15*s,2,8,43,2.75,cedar,stone);
    trim(g,[[s*11,-34],[s*15,-30],[s*20,-34]],1.1);
    for(const y of [-14,-28]) {
      pixel(g,s*15-3,y,6,2,ink);
      pixel(g,s*15-3,y,6,1,gold);
    }
    jewel(g,s*15,-21,1.35,3.5,ice);
    scrollAt(g,s,13,-33,.64);
    lamp(g,26*s);
  }
  beam(g,project,-23,23,1,46,[-15,15],cedar);
  slab(g,project,-9,9,1,8,8,10,stone,2);
  slab(g,project,-6,6,1,7,10,16,cedar,1.5);
  ellipse(g,ink,0,-12,8.2,2.7);
  ellipse(g,gold,0,-13.3,8,2.65);
  ellipse(g,'#22697b',0,-13.7,6,1.7);
  for(const s of [-1,1]) {
    const petal=[[0,-11],[s*5,-13],[s*10,-16],[s*8,-11],[s*3,-9],[0,-9]];
    polygon(g,'#a86442',petal);
    outline(g,petal,ink,.9);
    line(g,petal.slice(0,3),sun,.9);
  }
  jewel(g,0,-10,1.9,1.45,ice);
  wash(g,0,-16,14,12,'#50e6ff88');
  roof(g,35,10,-66,26,86);
  lotusWings(g,-39,.29);
  jewel(g,0,-39,3.3,3.6,ice);
  lotusWings(g,-69,.38);
  jewel(g,0,-70,3.8,7.6,ice);
}

function spiritFire(g,time) {
  const t=time??0,dx=1.8*Math.sin(2.6*t)+.72*Math.cos(t*6.9);
  const h=-28+1.4*Math.sin(4*t);
  if(graphics.light) {
    g.save();
    g.globalCompositeOperation='screen';
    wash(g,0,-20,15+dx,17+dx,'#58eeff99');
    wash(g,0,-70,13,13,'#67ffec99');
    wash(g,0,1,17,7,'#66dfff52');
    g.restore();
  }
  contour(g,[[-4,-15],[-5,-20],[-3,-18],[-3,-23],[dx,h],[dx+1,-23],[4,-20],[5,-17],[3,-14],[0,-13]],true,.28);
  g.fillStyle='#49dbf4';g.fill();
  polygon(g,'#b6fffb',[[-3,-16],[-1,-24],[1,-20],[3,-16],[1,-14],[-2,-14]]);
  diamond(g,0,-17,1.5,3.7,'#ffffff');
  if(time===undefined || !graphics.particles) return;
  for(let i=0;i<5;i++) {
    const u=(time*(.41+i*.06)+i*.29)%1;
    g.save();
    g.globalAlpha*=Math.sin(u*Math.PI);
    diamond(g,Math.sin(i*5.1+u*3.4)*(3+u*7),-17-15*u,.56,.94,'#dcffff');
    g.restore();
  }
}

function outpost(g) {
  footing(g,55,25,17);
  // A recessed door, deep porch and snow in front of the shuttered windows.
  frontRect(g,project,-48,48,-9,8,68,cedar.dark);
  for(let h=8;h<=60;h+=5) {
    frontRect(g,project,-47,47,-8,h,h+4,cedar.face);
    frontRect(g,project,-47,47,-8,h+3.3,h+4,'#a6634b');
  }
  const windows={...cedar,paper:['#395264','#87aebc'],trim:'#b18d69'};
  for(const s of [-1,1]) {
    const x=30*s;
    lattice(g,project,x,-7,22,9,19,windows);
    frost(g,[[x-10,-20],[x-2,-22],[x+5,-21],[x+10,-22],[x+11,-19],[x-10,-19]],2);
    if(s===1) {
      for(const [w,c] of [[4,cedar.edge],[2.7,'#966d56']]) line(g,[[20,-32],[40,-22]],c,w);
      pixel(g,22,-31,1,1,gold);
      pixel(g,37,-24,1,1,gold);
    }
    // Double doors closed with an iron bar.
    frontRect(g,project,Math.min(0,s*13),Math.max(0,s*13),-7,8,44,cedar.edge);
    for(let i=0;i<3;i++) pixel(g,s*(2+i*4)-1,-40,3,28,['#5d3833','#684035','#77483a'][i]);
    for(const y of [-33,-17]) {
      pixel(g,s*8-4,y,8,2,ink);
      pixel(g,s*6,y,1,1,gold);
    }
    arc(g,s*3,-24,1.6,1.7,0,TAU,gold,.8);
  }
  pixel(g,-12,-28,24,2,'#332d30');
  polygon(g,'#201c3070',[[-49,-54],[48,-54],[48,-32],[27,-37],[-46,-38]]);
  slab(g,project,-47,47,-8,0,7,10,stone,1.2);
  const columns=[-45,-16,16,45];
  for(const x of columns) {
    column(g,project,x,6,8,56,3.3,cedar,stone);
    for(const y of [-13,-34]) {
      pixel(g,x-3,y,6,2,ink);
      pixel(g,x-3,y,6,1,'#af7a4f');
    }
  }
  beam(g,project,-53,53,7,59,columns,cedar);
  for(const s of [-1,1]) {
    for(let i=0;i<4;i++) {
      const x=s*(23+6*i);
      frontRect(g,project,x-1,x+1,9,8,18,cedar.dark);
    }
    slab(g,project,s*32-12,s*32+12,7,10,17,20,cedar,1);
    frost(g,[[s*21,-13],[s*29,-13.4],[s*34,-14],[s*41,-13],[s*43,-12],[s*28,-11.6]],1.6);
    trim(g,[[s*38,-43],[s*45,-34],[s*52,-44]],1.3);
  }
  // Snow banks settle along the shaded side of the porch and posts.
  frost(g,[[27,10],[41,6],[44,4],[53,8],[58,12],[50,14],[39,13]],2);
  frost(g,[[-54,9],[-51,5],[-44,4],[-38,8],[-33,11],[-44,12]],2.3);
  roof(g,66,40,-72,24,397);
  // The watch chamber rests above the ridge; its roof shares the main pitch.
  frontRect(g,project,-26,26,-5,80,107,cedar.dark);
  for(const x of [-18,0,18]) lattice(g,project,x,0,84,6.8,13,windows);
  for(const x of [-26,-9,9,26]) column(g,project,x,1,84,23,1.75,cedar,stone);
  beam(g,project,-30,30,1,104,[-26,-9,9,26],cedar);
  pixel(g,-28,-73,56,6,cedar.dark);
  slab(g,project,-29,29,-3,3,81,83,cedar,1.8);
  trim(g,[[-29,-69],[29,-69]],1);
  for(let x=-25;x<=25;x+=5) diamond(g,x,-70,1.55,1.55,x%10===0?gold:cedar.light);
  frost(g,[[-29,-69],[-23,-69],[-12,-68],[-7,-66],[-24,-66]],1.5);
  frost(g,[[13,-68],[19,-68],[27,-69],[27,-66],[21,-66]],1.4);
  roof(g,38,15,-111,21,22);
  lotusWings(g,-112,.38);
  jewel(g,0,-112,2.8,5.7,'#8addd1');
  // One surviving watch light. The other shutter is boarded up.
  for(const s of [-1,1]) {
    jewel(g,45*s,-21,1.65,3.8,s<0?'#7ccebf':'#53747a');
    scrollAt(g,s,44,-41,.55);
    line(g,[[s*54,-46],[s*54,-31]],ink,1.8);
    diamond(g,s*54,-31,2,3,gold);
  }
  lampAt(g,-54,-21);
  line(g,[[54,-31],[54,-28],[56,-26]],'#775844',1.1);
  pixel(g,53,-28,3,1,ink);
  // A snow-capped lintel marks the boarded entry.
  const lintel=beveled(0,-39,14,4.4,2);
  polygon(g,ink,lintel);
  outline(g,lintel,gold,.89);
  lotusWings(g,-39,.25);
  jewel(g,0,-39,2.4,3.4,'#57cbbf');
  for(const y of [-33,-17]) {
    for(const s of [-1,1]) {
      pixel(g,s*11,y,1,1,gold);
      pixel(g,s*3,y,1,1,gold);
    }
  }
  line(g,[[48,-65],[48,-104]],ink,2.6);
  line(g,[[47.5,-65],[47.5,-104]],'#b99369',.85);
  jewel(g,48,-104,1.6,2.9,gold);
  pixel(g,46,-68,5,3,ink);
  pixel(g,46,-68,5,1,gold);
}

// The hoist stays fixed. Move the embroidery and the torn edge with the folds.
function watchFlag(g,t=0) {
  const point=(u,v)=>{
    const bend=Math.sin(u*.31-t*4.3)+.44*Math.cos(u*.48-t*2.85);
    return [49+u-.018*u*bend,-101+v+u*(.095+.064*bend)];
  };
  const top=row(12,k=>point(k*2,0));
  const tail=[[22,2],[19,3],[22,5],[19,5.5],[16,5],[20,10],[17,9],[14,8],[11,10],[8,9],[6,8],[3,9],[0,9]];
  const cloth=[...top,...tail.map(([u,v])=>point(u,v))];
  g.save();
  const alpha=g.globalAlpha;
  polygon(g,'#922f38',cloth);
  g.clip();
  for(let i=0;i<12;i++) {
    const a=i*2,b=a+2;
    const lit=Math.cos(a*.31-t*4.3);
    g.globalAlpha=alpha*(.12+Math.abs(lit)*.23);
    polygon(g,lit<0?'#41192b':'#ff8f52',[point(a,0),point(b,0),point(b,11),point(a,11)]);
  }
  g.restore();
  outline(g,cloth,'#472537',.8);
  line(g,top,gold,.9);
  line(g,row(7,k=>point(k*2,7)),gold,.75);
  diamond(g,...point(5,4.3),2.6,2.8,gold);
  diamond(g,...point(5,4.3),1.5,1.8,'#732f3c');
}

function sign(g,{boards}) {
  const top=-9-boards.length*12;
  wash(g,4,1,13,4,'#35506e95');
  slab(g,project,-4,4,-4,4,0,4,stone,1);
  pixel(g,-2,top-4,4,3-top,ink);
  pixel(g,-1,top-4,2,2-top,'#96674b');
  line(g,[[0,-3],[0,top-2]],'#e6ab68',.7);
  frost(g,[[-5,-1],[-4,-2.2],[-1,-1.5],[1,.3],[-3,.2]],.9);
  jewel(g,0,top-4,2.3,3.4,'#65d9d9');
  g.font=gameFont(6.8);
  g.textAlign='center';
  g.textBaseline='middle';
  boards.forEach(([label,arrow],i)=>{
    const y=top+i*12+5;
    const caption=arrow==='←'?arrow+' '+label:label+' '+arrow;
    const w=Math.min(46,Math.max(23,Math.ceil(g.measureText(caption).width*.5)+5));
    const edge=beveled(0,y,w,5.65,2);
    polygon(g,'#123344',edge);
    polygon(g,'#245266',[[1-w,y-3],[4-w,y-5],[w-4,y-5],[w-1,y-3],[w-1,y-1],[1-w,y-2]]);
    outline(g,edge,'#273347',1.5);
    outline(g,beveled(0,y,w-.8,4.85,1.8),'#be9261',.7);
    for(const s of [-1,1]) {
      const u=s*(w-2.3);
      diamond(g,u,y,1.9,2.9,gold);
      diamond(g,u,y,1.3,2.1,ink);
      diamond(g,u,y,.82,1.5,ice);
    }
    g.fillStyle='#101e34';
    g.fillText(caption,0,y+1.1,w*2-8);
    g.fillStyle='#fff2cb';
    g.fillText(caption,0,y+.33,w*2-8);
    if(i===0) frost(g,[[-w,-6+y],[-w+3,-7+y],[-w*.42,y-7.5],[-w*.24,y-6.3],[0,y-6],[-w*.66,y-5.5]],.74);
  });
}

function bake(width,height,paint) {
  return smallSprite(width,height,26,g=>{
    g.lineJoin='round';
    g.lineCap='round';
    paint(g);
  });
}

const landmarks={
  shrine:bake(104,84,shrine),
  outpost:bake(158,122,outpost)
};
const signs=new WeakMap();

export function drawSnowLandmark(ctx,item,time,hero) {
  const {x,y,type}=item;
  let draw=landmarks[type];
  if(type==='sign') {
    if(!signs.has(item)) signs.set(item,bake(100,18+12*item.boards.length,g=>sign(g,item)));
    draw=signs.get(item);
  }
  if(!draw) return;
  ctx.save();
  ctx.translate(x,y);
  if(hero && hero.y<y) {
    const h=type==='outpost'?116:type==='shrine'?76:18+item.boards.length*12;
    const rx=type==='sign'?43:item.rx+5;
    const edge=Math.max(Math.abs(x-hero.x)-rx,y-hero.y-h);
    ctx.globalAlpha*=.36+.64*clamp((edge+6)/13,0,1);
  }
  draw(ctx,0,0);
  if(type==='shrine') spiritFire(ctx,time);
  if(type==='outpost') {
    watchFlag(ctx,time);
    if(graphics.light) {
      ctx.globalCompositeOperation='screen';
      wash(ctx,-54,-21,18,18,'#ff9a3abc');
      wash(ctx,-51,1,16,8,'#ffa84886');
    }
  }
  ctx.restore();
}
