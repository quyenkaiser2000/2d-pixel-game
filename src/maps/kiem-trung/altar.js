import {canvas,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,contour,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {altar} from './layout.js';

// The twelve inlaid sword bearings also locate the carved stairs, the bosses in
// the bronze band and the seams where the ten standing relics feed the seal.
const pitch=altar.ry/altar.rx,step=TAU/12;
const ink='#0b1424',gold='#b58853',lit='#e8c68b',pearl='#ccfff0',teal='#56d5c5';
const {sin,cos}=Math;
const polar=(r,a)=>[r*cos(a),r*sin(a)];
const run=(g,p,c,w)=>outline(g,p,c,w,false);
const ring=(g,r,c,w)=>arc(g,0,0,r,r,0,TAU,c,w);
const mix=([x,y],[u,v],k)=>[x+(u-x)*k,y+(v-y)*k];
const pick=(rng,colors)=>colors[Math.floor(rng()*colors.length)];
function repeat(g,n,paint,offset=0){
  for(let i=0;i<n;i++){
    g.save();g.rotate((i+offset)*TAU/n);paint(i);g.restore();
  }
}
function mirror(g,paint){
  for(const s of [-1,1]){g.save();g.scale(1,s);paint(s);g.restore();}
}
function scroll(g,p,c,w){
  contour(g,p,false,.4);
  g.strokeStyle=c;g.lineWidth=w;g.stroke();
}
function chase(g,p,col=gold,w=2){
  run(g,p,ink,w+3);run(g,p,'#764533',w+1.5);run(g,p,col,w);
}
function chasedRing(g,r,w){
  ring(g,r,ink,w+7);ring(g,r,'#865236',w+3);ring(g,r,gold,w);
  arc(g,0,0,r+w*.42,r+w*.42,2.9,5.67,lit,1.5);
  arc(g,0,0,r-w*.42,r-w*.42,.1,2.48,'#d5a96b',1.3);
}
function crystal(g,x,w,h){
  diamond(g,x,0,w+7,h+6,ink);
  diamond(g,x,0,w+4,h+3,gold);
  diamond(g,x,0,w+1,h+1,'#0f333b');
  diamond(g,x,0,w,h,'#226373');
  polygon(g,'#43adad',[[x-w,0],[x,-h],[x+w,0],[x+.15*w,.25*h]]);
  polygon(g,'#82e3cc',[[x-w,0],[x,-h],[x+.15*w,.25*h]]);
  diamond(g,x-2,0,w*.48,h*.46,pearl);
}

function moss(g,rng,x,y){
  wash(g,x,y,22,13,'#102829c7');
  const shade=['#152e36','#2d5148','#436959','#6f8960'];
  for(let i=0;i<18;i++){
    const u=x+(rng()-.5)*28,v=y+(rng()-.5)*12;
    g.fillStyle=shade[i%4];
    g.fillRect(u,v-i%4,2+5*rng(),4-i%3);
  }
  for(let i=0;i<7;i++){
    const u=x+(rng()-.5)*20;
    polygon(g,shade[1+i%3],[[u,y],[u+2,y-6-rng()*12],[u+3,y-3]]);
  }
}
// Chips follow stair joints and expose the shaded face beneath.
function steps(g,rng){
  const rim=r=>Array.from({length:12},(_,i)=>polar(r,(i+.5)*step));
  const treads=['#3c5269','#455b70','#495e73','#506578','#3d5067'];
  const shadow=rim(536).map(([x,y])=>[x,y+45]);
  polygon(g,'#050a17a5',shadow);
  for(let k=4;k>=0;k--){
    g.save();g.translate(0,k*9);
    const top=rim(456+17*k),back=rim(439+17*k),bottom=top.map(([x,y])=>[x,y+9]);
    polygon(g,ink,bottom);
    for(let i=0;i<12;i++){
      const j=(i+1)%12,n=4+(k>1?1:0);
      const point=(p,f)=>mix(p[i],p[j],f);
      if(top[j][0]<top[i][0]){
        polygon(g,i===2?'#1d3147':i<2?'#111e32':'#293c51',[top[i],top[j],bottom[j],bottom[i]]);
        run(g,[bottom[i],bottom[j]],ink,2);
      }
      for(let t=0;t<n;t++){
        const a=t/n,b=(t+1)/n,u=point(top,a),v=point(top,b),p=point(back,a),q=point(back,b);
        const slab=[u,v,q,p];
        polygon(g,pick(rng,treads),slab);outline(g,slab,ink,1.5);
        run(g,[mix(u,p,.14),mix(v,q,.14)],'#96b1be',1.6);
        run(g,[mix(u,p,.82),mix(v,q,.82)],'#13213a93',3);
        if(top[j][0]<top[i][0])run(g,[u,point(bottom,a)],ink,2);
        if(rng()>.42){
          const t=.2+rng()*.55,l=mix(u,v,t),r=mix(u,v,t+.13);
          const chip=[l,mix(l,p,.18),mix(l,q,.27),r];
          polygon(g,'#132234',chip);run(g,chip,'#263649',1.2);
        }
      }
    }
    outline(g,top,ink,2);
    if(k===0||k===4)outline(g,rim(449+17*k),'#e3af69',2.2);
    g.restore();
  }
  const growth=randomFrom(725);
  for(let i=0;i<12;i++){
    const j=(i+1)%12;
    for(let k=2;k<=4;k++){
      const top=rim(456+17*k);
      for(let m=0;m<2;m++){
        if(growth()<.32)continue;
        const a=(m+.08+.84*growth())*.5;
        const [x,y]=mix(top[i],top[j],a);
        if(i===2&&Math.abs(x)<71)continue;
        moss(g,growth,x,y+9*k-5);
      }
    }
  }
  // The southern flight is the actual entrance. Its bronze curb and
  // central runner drop over each riser separately.
  for(let k=4;k>=0;k--){
    const y=(456+17*k)*cos(step/2)+k*9;
    g.fillStyle='#131727';g.fillRect(-65,y-23,130,32);
    g.fillStyle='#642337';g.fillRect(-56,y-24,112,31);
    g.fillStyle='#8f3540';g.fillRect(-56,y-20,112,19);
    g.fillStyle='#4a2132';g.fillRect(-56,y+1,112,7);
    for(const x of [-61,-50,50,61]){
      g.fillStyle=gold;g.fillRect(x-1.5,y-21,3,21);
      g.fillStyle='#764730';g.fillRect(x-1.5,y,3,8);
    }
    for(const x of [-27,0,27]){
      diamond(g,x,y-10,x?6:14,5,gold);
      diamond(g,x,y-10,x?3:8,3,x?'#70323b':'#ffe7aa');
    }
  }
}

function paving(g,rng){
  const flag=['#26394f','#30435a','#324861','#253b53','#263e55'];
  const courses=[438,401,351,309,257,199,145,81,0];
  ellipse(g,ink,0,0,438,438);
  for(let k=0;k<courses.length-1;k++){
    const hi=courses[k],lo=courses[k+1],n=[48,36,32,24,20,16,12,8][k];
    for(let j=0;j<n;j++){
      const a=(j+(k%2)*.5)*TAU/n,b=a+TAU/n;
      const r=(hi+lo)/2;
      arc(g,0,0,r,r,a+1/r,b-1/r,pick(rng,flag),hi-lo-2);
      arc(g,0,0,hi-2,hi-2,a+.005,b-.005,'#809ba883',1.6);
      arc(g,0,0,lo+3,lo+3,a+.005,b-.005,'#0d1c328a',4);
      if(rng()<.39){
        const p=[polar(hi,a+.013),polar(hi-8,a+.035),polar(hi-13,a+.023),polar(hi-23,a+.052)];
        run(g,p.map(([x,y])=>[x+1,y+2]),'#b4c6cf57',2);
        run(g,p,'#101a2cec',1.7);
      }
    }
  }
  wash(g,0,0,418,418,'#061128aa');
  ring(g,387,'#0d203bd4',77);
  for(const [r,w] of [[434,3],[417,4],[350,4],[341,1.6],[124,2.8],[114,2]])chasedRing(g,r,w);
  for(let i=0;i<192;i++){
    const a=TAU*i/192;
    if(i%4===0)diamond(g,...polar(426,a),3.3,4.2,lit);
    else run(g,[polar(423,a),polar(429,a)],'#b38957',1.8);
  }
}

// A phoenix feather on each wing of a guard, with two smaller barbs
// underneath it. The brighter face of the bevel points toward the light.
function feather(g,x,y,length,angle,bright){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(length/72,length/72);
  const p=[[0,0],[9,-10],[24,-11],[42,-3],[63,-3],[72,-9],[57,6],[41,11],[28,10],[12,5]];
  polygon(g,bright?'#527783':'#395268',p);outline(g,p,ink,5);outline(g,p,'#b28c5e',1.8);
  polygon(g,bright?'#95b2b0':'#60768c',[[5,-1],[14,-6],[26,-7],[43,-1],[53,0],[38,2],[25,-2]]);
  scroll(g,[[6,0],[19,-3],[37,5],[54,3],[66,-3]],'#192c42',2.5);
  g.restore();
}
function blade(g,minor){
  g.save();
  if(minor){g.translate(95,0);g.scale(.75,.68);}
  const p=[[97,0],[158,-14],[288,-15],[301,-24],[324,0],[301,24],[288,15],[158,14]];
  polygon(g,'#365060',p);outline(g,p,ink,7);outline(g,p,minor?'#687e89':'#978567',2);
  polygon(g,minor?'#456073':'#637f8c',[[100,0],[160,-12],[294,-12],[311,0]]);
  polygon(g,'#233c52',[[121,0],[168,-6],[298,-6],[304,0],[298,6],[168,6]]);
  diamond(g,216,0,88,2.2,minor?'#659caa':'#91c9bf');
  for(let i=0;i<3;i++)diamond(g,256+14*i,0,6,4,'#c2a36d');
  mirror(g,s=>{
    feather(g,302,25,70,.78,s<0);
    feather(g,300,24,56,1.35,s<0);
    feather(g,297,20,48,1.95,s<0);
    const shoulder=[[279,1],[296,14],[298,32],[313,42],[321,30],[312,21],[305,28],[312,32]];
    scroll(g,shoulder,ink,10);scroll(g,shoulder,gold,4);
  });
  for(const [w,c] of [[25,ink],[18,'#936343'],[12,'#291c2c']])run(g,[[309,0],[401,0]],c,w);
  for(let i=0;i<7;i++)run(g,[[329+8*i,-6],[334+8*i,6]],'#d3a469',2.6);
  crystal(g,306,19,13);crystal(g,398,12,12);
  g.restore();
}

// Repeating smoke clouds in the recesses between the twelve pommels.
function cloud(g){
  mirror(g,()=>{
    const vapor=[[363,9],[358,32],[376,59],[396,55],[402,37],[390,26],[378,35],[383,44],[390,39]];
    scroll(g,vapor,ink,8);scroll(g,vapor,'#ab8258',3.2);
    scroll(g,[[382,57],[397,65],[405,58],[409,43],[401,54]],'#d1aa71',2.6);
    chase(g,[[372,17],[383,17],[399,10],[405,13]],'#bc935e',2.2);
  });
  const seal=[[343,0],[374,-27],[401,-16],[413,0],[401,16],[374,27]];
  polygon(g,'#163044',seal);outline(g,seal,ink,6);outline(g,seal,gold,2);
  crystal(g,380,19,9);
}

// Shallow wave reliefs in the blue stone, cut with a two-sided chisel.
// The inside stays low contrast so the red areas of enemy strikes read first.
function relief(g,i){
  g.save();
  g.scale(1,i%2?1:-1);
  const swells=[
    [[135,0],[158,-8],[190,-3],[214,20],[249,26],[269,14],[265,-5],[250,-12],[235,-7],[236,5],[247,8],[251,0],[245,-2]],
    [[161,-13],[194,-13],[222,8],[211,-7],[217,-24],[245,-33],[266,-28],[286,-10],[292,-20]],
    [[219,28],[245,36],[268,33],[282,23],[287,5],[280,-11]],
    [[191,11],[218,31],[192,26],[178,14],[187,9]]
  ];
  for(const swell of swells){
    scroll(g,swell.map(([x,y])=>[x+1.7,y+1.5]),'#72969b69',3.5);
    scroll(g,swell,'#0c1b2e9e',4.2);
    scroll(g,swell,'#435c7185',1.6);
  }
  g.restore();
  if(i===2||i===3)return;
  // Slots cut across the stairs connect the seal to the standing swords.
  for(const [w,c] of [[27,ink],[22,'#83654a'],[17,'#283b4f'],[8,ink],[3,'#3f736f']])
    run(g,[[406,0],[554,0]],c,w);
  for(const x of [419,442,462,482,502,522,542]){
    for(const s of [-1,1]){
      run(g,[[x-3,s*6],[x+2,s*10]],'#d0ac74',2);
      run(g,[[x+3,s*6],[x+8,s*10]],ink,2);
    }
  }
  crystal(g,487,12,8);
}

function center(g){
  ellipse(g,'#0e2133',0,0,110,110);
  repeat(g,16,i=>{
    const p=[[23,0],[72,-12],[105,0],[72,12]];
    polygon(g,i%2?'#415469':'#2d4658',p);outline(g,p,ink,3);
    polygon(g,'#687978',[[34,0],[72,-8],[98,0]]);
    diamond(g,70,0,20,3,'#2d6469');
  });
  ellipse(g,'#1a3141',0,0,54,54);chasedRing(g,54,3);
  mirror(g,s=>{
    g.scale(s,1);
    g.beginPath();g.arc(0,0,46,0,Math.PI);g.arc(-23,0,23,Math.PI,0);g.arc(23,0,23,Math.PI,0,true);
    g.fillStyle=s===1?'#45878a':'#142639';g.fill();
    ellipse(g,s===1?'#0b2032':'#7eafa3',-23,0,6,6);
  });
}

function inlay(g,rng){
  steps(g,rng);paving(g,rng);
  repeat(g,12,i=>relief(g,i),.5);
  repeat(g,12,()=>cloud(g),.5);
  repeat(g,12,i=>blade(g,i%2));
  center(g);
  // Dark patina near the flanks, blue light raking over the north-west slabs.
  wash(g,-170,-225,300,248,'#7bb2c226');
  wash(g,216,117,272,322,'#0e192551');
  for(let i=0;i<18;i++){
    const [x,y]=polar(127+rng()*298,TAU*rng());
    wash(g,x,y,35+86*rng(),32+rng()*64,i%2?'#10202e5a':'#3370692e');
  }
  // Pits and hairline scratches laid across the metals and stone together.
  for(let i=0;i<11000;i++){
    const r=Math.sqrt(rng())*468,[x,y]=polar(r,rng()*TAU);
    g.fillStyle=i%3?'#08132635':'#bbd0d52e';
    g.fillRect(x,y,1+3*rng(),1+rng());
  }
}

// Use the same integer origin and raster in every overlapping tile, including
// tiles prepared by dungeon-tiles-worker. No DOM is required in the worker.
let terrace;
export function paintAltar(g){
  if(!terrace){
    terrace=typeof OffscreenCanvas==='function'?new OffscreenCanvas(1130,720):canvas(1130,720);
    const ctx=terrace.getContext('2d');
    ctx.translate(565,360);ctx.lineJoin='round';
    wash(ctx,0,17,565,343,'#080f21ff');

    ctx.scale(1,pitch);
    inlay(ctx,randomFrom(290218));
  }
  g.drawImage(terrace,altar.x-565,altar.y-360);
}

// Energy follows the metal from the standing greatswords to the twelve
// inlaid blades. Keep the centre dim and clear for boss attack telegraphs.
export function drawAltar(g,time,reduced,charge){
  if(charge<.01||!graphics.light)return;
  const t=reduced?0:time;
  g.save();g.translate(altar.x,altar.y);g.scale(1,pitch);
  g.globalCompositeOperation='lighter';
  g.globalAlpha=charge*(reduced?.42:.42+.09*sin(t*1.8));
  wash(g,0,0,360,360,'#188b887a');
  repeat(g,12,i=>{
    const f=reduced?.5:(t*.32+i*.153)%1;
    const x=279-143*f;
    g.save();
    if(i%2){g.translate(95,0);g.scale(.75,.68);}
    g.globalAlpha=charge*(.44+.22*cos(t*2+i));
    wash(g,306,0,59,49,'#5bdccead');
    run(g,[[146,0],[278,0]],'#2e938e',2);
    g.globalAlpha=charge*.62*sin(Math.PI*f);
    run(g,[[x,0],[x+21,0]],teal,4);
    diamond(g,x,0,11,3,pearl);
    g.restore();

    const a=step*.5;
    g.rotate(a);
    const pulse=reduced?.6:.55+.28*sin(t*1.7+i*.84);
    g.globalAlpha=charge*pulse*.75;
    wash(g,380,0,76,57,'#4befd3ac');
    diamond(g,380,0,17,6,'#a9ffdd');
    if(i!==2&&i!==3){
      const p=515+41*(1-f);
      run(g,[[413,0],[554,0]],'#238988',3);
      g.globalAlpha=charge*.53*sin(Math.PI*f);
      run(g,[[p,0],[p-100,0]],'#53b5b5',3);
      diamond(g,p-100,0,14,4,pearl);
    }
    if(!reduced&&i%2===0){
      const u=t*.24;
      arc(g,0,0,341,341,u-.23,u,teal,3);
      diamond(g,...polar(341,u),7,5,pearl);
    }
  });
  g.restore();
}
