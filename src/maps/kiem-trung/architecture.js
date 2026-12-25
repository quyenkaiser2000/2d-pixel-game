import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {gameFont} from '../../engine/game-font.js';
import {arc,beveled,diamond,outline,wash,TAU} from '../tong-mon/inlay-art.js';
import {etch,jewel,mirrored,scroll,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {bronze,carve,gold,ink,line,pearl,sample,schist,shape,tint} from '../dong-bang-mach/halls-stone.js';
import {cinders,drawBrazier,fire,shine,smoke} from '../xich-diem/fire-art.js';

const {cos,sin,PI}=Math;
const jade='#63fde4',paper='#ffcf74',night='#0c1024',glaze='#084457';
const basalt=['#22314b','#405370','#151d34','#445977','#96aebf'];
const iron=['#423240','#725052','#201925','#795a52','#ffc277'];
const wood=['#7e3232','#a34938','#402131','#a04937','#ff955a'];
const tier=(g,r,d,b,h,m)=>stoneCourse(g,0,r,d,Math.min(.48*r,d*.72),b,h,m);
const shift=(p,dy)=>p.map(([x,y])=>[x,y+dy]);

function gild(g,p,w=3){
  line(g,p,night,w+2.2);
  line(g,p,'#8b4f31',w+1);
  line(g,shift(p,-w*.19),gold,w*.54);
  line(g,shift(p,-w*.35),pearl,.75);
}
function wreath(g,x,y,k,c){
  g.save();g.translate(x,y);g.scale(k,k);
  mirrored(g,()=>{
    const wing=[[0,6],[23,3],[39,-6],[47,-17],[35,-12],[24,-11],[27,-19],[13,-14],[4,-8]];
    shape(g,wing,tint(g,0,-17,0,6,glaze,'#253248',ink));
    gild(g,wing.slice(0,8),2.1);
    line(g,[[8,-1],[23,-4],[34,-9]],c,1.45);
    scroll(g,4,-1,.85);
  });
  jewel(g,0,-4,7,14,c);
  g.restore();
}

// The underside, rib ends, and return hips all meet along the curved eave.
function eaves(g,y,w,h,k,red=false,emblem=false){
  const rng=randomFrom(232+w*8+h), n=Math.ceil(w/6);
  const at=(u,t)=>[u*w*(k+(1-k)*t*t),y-h*(1-t+(.17+.26*t)*u**6+.06*(1-u*u)**4)];
  const row=t=>sample(64,s=>at(2*s-1,t)),lip=row(1),ridge=row(0);
  mirrored(g,()=>{
    const wing=[at(.96,0),[w*.76,y-h],[w*.87,y-h*1.22],at(1,1)];
    shape(g,wing,ink);
    for(let i=0;i<10;i++)line(g,[[w*(.87+.011*i),y-h*(1.18-.066*i)],at(.98,.17+.088*i)],'#498290',1.3);
    gild(g,wing,2.7);
    scroll(g,w*.87-7,y-h*1.22+3,.81);
  });
  shape(g,lip.concat(shift(lip,13).reverse()),night);
  gild(g,shift(lip,13),1.2);
  for(let i=1-n;i<n;i++){
    const [x,v]=at(i/n,1);
    pixel(g,x-2,v+2,4,9,i%3?'#864735':'#526d83');
    pixel(g,x-1,v+6,2,3,i%3?paper:jade);
  }
  const shades=red?['#261825','#873334','#b65335','#5b232d','#351928']:
    ['#102538','#276176','#3b828b','#17506a','#142842'];
  shape(g,ridge.concat(lip.slice().reverse()),tint(g,0,y-h,0,y,...shades));
  for(let j=1;j<h/8;j++){
    const roll=row(j*8/h);
    line(g,roll,'#0c1429a6',2);
    line(g,shift(roll,-1.3),'#effffb59',.7);
  }
  for(let i=1-n;i<n;i++){
    const p=sample(14,t=>at(i/n,t));
    line(g,p,'#11162dc2',2.1);
    line(g,p.map(([a,b])=>[a+.9,b]),'#ddffff87',.72);
    const [x,v]=p.at(-1);
    ellipse(g,ink,x,v+1,2.65,2);
    ellipse(g,red?'#d78c54':'#89aaab',x,v,2,1.3);
  }
  // Tarnished leaf litter collects below a few ridges, leaving most tiles clear.
  for(let i=0;i<w/12;i++){
    const u=rng()*1.86-.94,t=rng()**3*.85+.05;
    for(let j=0;j<8;j++){
      const [x,v]=at(u+rng()*.044,t+rng()*.07);
      pixel(g,x,v,2+rng()*3,1+rng(),['#281c2bab','#773932','#df8d42','#b5432d'][j%4]);
    }
  }
  gild(g,ridge,4.2);gild(g,lip,3.7);
  mirrored(g,()=>{
    gild(g,sample(14,t=>at(1,t)),4.3);
    for(const t of [0,1]){
      const [x,v]=at(1,t);
      g.save();g.translate(x,v);if(!t)g.scale(.65,.65);
      shape(g,[[-25,6],[-5,-5],[6,-24],[6,-8],[1,3],[-11,7]],glaze);
      gild(g,[[-26,6],[-6,-4],[5,-23],[6,-10],[0,3],[-15,8]],2.2);
      scroll(g,-18,2,1.16);jewel(g,-6,1,3.6,5.4,red?paper:jade);
      g.restore();
    }
  });
  if(emblem)wreath(g,0,y+4,Math.min(w/160,.89),red?paper:jade);
}

function chain(g,x,y,u,v,sag){
  const n=Math.ceil(Math.hypot(u-x,v-y)/6);
  const point=t=>[x+(u-x)*t,y+(v-y)*t+4*sag*t*(1-t)];
  line(g,sample(n,point),night,4);
  for(let i=0;i<n;i++){
    const [a,b]=point((i+.5)/n);
    g.save();g.translate(a,b);
    g.rotate(Math.atan2(v-y+4*sag*(1-2*(i+.5)/n),u-x));
    arc(g,0,0,4.3,i%2?1:2.7,0,TAU,night,3.7);
    arc(g,0,0,4.3,i%2?1:2.7,0,TAU,'#987555',2);
    arc(g,0,0,4.3,i%2?1:2.7,PI,TAU,pearl,.75);
    g.restore();
  }
}

function lantern(g,x,y,c,wire){
  g.save();g.translate(x,y);
  line(g,[[0,-wire],[0,35]],night,3);
  line(g,[[0,-wire],[0,24]],gold,1);
  const silk=c===paper?['#7c1f26','#ea3e1b','#ffac42','#fe6a23','#971827']:
    ['#102d52','#27b6c2','#b9ffed','#38bacc','#173b6e'];
  shape(g,beveled(0,0,11,15,5),tint(g,-11,0,11,0,...silk));
  for(const u of [-6,-3,3,6])line(g,[[u*.56,-14],[u,-4],[u,5],[u*.56,14]],'#45212f87',.85);
  for(const s of [-1,1])gild(g,[[-7,15*s],[7,15*s]],3);
  diamond(g,0,0,3,9,pearl);
  for(let i=-1;i<=1;i++)line(g,[[0,20],[i*3,32],[i*2,38-i*i*5]],c===paper?'#d13422':'#399e99',1.6);
  jewel(g,0,20,2.5,3,gold);
  g.restore();
}
function hanging(g,x,y,blue=false){
  g.save();g.translate(x,y);
  const colors=blue?['#10324c','#33838a','#204369','#13263d','#23697b']:
    ['#50162b','#c0312b','#942331','#551a2b','#b73a31'];
  shape(g,[[-14,0],[14,0],[12,43],[16,79],[5,103],[-12,90],[-17,51]],tint(g,-14,0,14,0,...colors));
  line(g,[[-11,0],[-14,50],[-9,88],[4,99],[13,80],[9,40],[11,0]],gold,1);
  gild(g,[[-19,0],[18,0]],3);
  jewel(g,-1,30,5,9,gold);
  line(g,[[-9,39],[7,39]],pearl,2);
  diamond(g,-1,62,1.75,22,gold);
  for(let j=-1;j<=1;j++)line(g,[[5,j*6+94],[j*4+4,112-8*j*j]],colors[1],2);
  g.restore();
}

// The sword runs through the vertical keystone. Keep its point clear of the foot.
function blade(g,x,y,length,r,gem){
  g.save();g.translate(x,y);g.scale(r/10,length/100);
  shape(g,[[0,0],[-9,-16],[-9,-72],[0,-81],[9,-72],[9,-16]],'#33617e',2.2);
  polygon(g,'#b2dfe6',[[0,-2],[-8,-17],[-8,-71],[0,-77]]);
  line(g,[[-7,-20],[-7,-68]],'#fbffff',1.8);
  diamond(g,0,-44,4,31,ink);diamond(g,0,-44,1.8,26,gem);
  line(g,[[0,-76],[0,-99]],night,9);line(g,[[0,-77],[0,-99]],'#9a3e33',5);
  for(let j=0;j<4;j++)line(g,[[-3,-80-j*4],[3,-83-j*4]],gold,1.4);
  mirrored(g,()=>{
    gild(g,[[0,-73],[12,-76],[19,-82],[18,-75],[9,-70],[0,-65]],2.6);
  });
  jewel(g,0,-74,6,9,gem);jewel(g,0,-99,4,5,gold);
  g.restore();
}
function pier(g,x,locked){
  g.save();g.translate(x,-5);
  tier(g,36,35,0,6,basalt);
  tier(g,33,32,6,13,schist);
  tier(g,30,30,13,26,basalt);
  tier(g,34,34,26,31,bronze);
  tier(g,33,32,31,37,schist);

  mirrored(g,()=>{
    etch(g,[[1,-2],[9,2],[15,2],[18,-1],[15,-5],[12,-2]]);
  });
  for(const [w,b,h,m] of [[26,37,42,bronze],[26,134,140,bronze],[31,140,150,schist],[34,150,155,bronze],[42,155,164,basalt]])tier(g,w,w*.95,b,h,m);
  tier(g,23,22,42,134,locked?basalt:wood);
  pixel(g,-23,-134,46,44,tint(g,0,-134,0,-90,'#090d24e3','#090d2400'));
  mirrored(g,()=>{
    line(g,[[13,-32],[13,-128]],gold,1.2);
    line(g,[[15,-32],[15,-128]],ink,1.4);
    for(let j=0;j<5;j++)diamond(g,19,-44-j*18,1.5,4,locked?jade:gold);
  });
  shape(g,beveled(0,-81,11,45,5),night);
  blade(g,0,-36,91,8,locked?jade:paper);
  jewel(g,0,-2,4,6,locked?jade:gold);
  g.restore();
}
function sign(g,locked){
  const y=locked?-157:-166;
  for(const [w,h,c] of [[93,21,night],[90,20,'#a0623b'],[88,18,pearl],[86,17,locked?glaze:'#401429']])
    shape(g,beveled(0,y,w,h,7),c,1);
  mirrored(g,()=>{
    etch(g,[[74,y+4],[78,y],[74,y-4],[71,y],[73,y+2]]);
    scroll(g,88,y+1,.95);jewel(g,89,y,4,6,locked?jade:paper);
  });
  g.font=gameFont(locked?15:17);
  g.textAlign='center';
  g.fillStyle=night;g.fillText(locked?'KHÓA KIẾM MÔN':'KIẾM TRỦNG',0,y+7);
  g.fillStyle=pearl;g.fillText(locked?'KHÓA KIẾM MÔN':'KIẾM TRỦNG',0,y+6);
}

function gate(g,locked){
  const c=locked?jade:paper;
  mirrored(g,()=>{
    chain(g,136,-106,91,-153,13);
    if(locked){
      chain(g,159,-183,238,-109,15);
      chain(g,167,-130,236,-92,15);
      blade(g,238,-92,90,8,jade);
    }
  });
  for(const x of [-150,150])pier(g,x,locked);
  for(const [b,h,m] of [[151,157,bronze],[157,179,locked?basalt:wood],[179,184,bronze]])
    tier(g,202,16,b,h,m);
  mirrored(g,()=>{
    for(let u=95;u<200;u+=12){
      diamond(g,u,-161,5.2,5.6,night);
      diamond(g,u,-161,4,4.4,gold);
      diamond(g,u,-161,2.5,2.9,locked?glaze:wood[2]);
    }
    line(g,[[99,-153],[198,-153]],gold,1.3);
    if(!locked){
      gild(g,[[1,-145],[47,-145],[58,-142],[71,-131],[76,-121],[84,-121]],2.5);
      scroll(g,64,-134,.75);
    }
    const bracket=[[118,-103],[121,-134],[80,-145],[72,-150],[106,-153],[139,-149],[136,-128]];
    shape(g,bracket,locked?basalt[1]:wood[0]);
    gild(g,bracket.slice(0,4),2);
    scroll(g,106,-130,1.3);
    hanging(g,198,-156,locked);
    lantern(g,96,-117,c,34);
  });
  if(locked){
    mirrored(g,()=>{
      // A pair of shoulders, instead of a continuous tiled roof, supports the seal.
      chain(g,0,-227,154,-228,29);
      chain(g,0,-215,154,-226,38);
      shape(g,[[0,-164],[0,-210],[67,-188],[136,-197],[147,-167]],basalt[0]);
      gild(g,[[0,-207],[67,-186],[128,-197]],3);
      for(let i=0;i<5;i++)diamond(g,38+16*i,-177,2.5,4,jade);
      g.translate(150,0);
      tier(g,34,26,174,216,schist);
      eaves(g,-197,73,29,.5);
      blade(g,0,-174,98,13,jade);
    });
    ellipse(g,ink,0,-204,44,44);
    for(const [r,color,w] of [[41,gold,3],[37,basalt[3],6],[33,pearl,1],[29,jade,1.6]])
      arc(g,0,-204,r,r,0,TAU,color,w);
    wreath(g,0,-195,1.5,jade);
    blade(g,0,-173,97,11,jade);
  }else{
    eaves(g,-189,242,44,.65);
    eaves(g,-218,142,34,.49,false,true);
    wreath(g,0,-248,.98,jade);
  }
  sign(g,locked);
}

function landing(g,width,m){
  tier(g,width,41,5,11,m);
  tier(g,width-4,38,11,23,basalt);
  tier(g,width,42,23,27,bronze);
  tier(g,width,43,27,32,m);
  mirrored(g,()=>{
    for(let i=57;i<width-28;i+=16){
      line(g,[[i,-5],[i,8]],night);
      diamond(g,i+8,2,5,3.8,gold);
      diamond(g,i+8,2,3.5,2,ink);
    }
  });
  for(let i=0;i<4;i++){
    g.save();g.translate(0,18-i*8);
    tier(g,51-i*3,9,0,5,m);
    g.restore();
  }
}

function lattice(g,x,y,w,h,c){
  shape(g,beveled(x,y,w,h,4),tint(g,0,y-h,0,y+h,ink,c,ink));
  for(let i=-w+4;i<w;i+=9)line(g,[[x+i,y-h],[x+i,y+h]],night,2.2);
  for(let j=7;j<2*h-1;j+=12){
    line(g,[[x-w,y-h+j],[x+w,y-h+j]],night,2);
    for(let i=-w+4;i<w-7;i+=9)
      line(g,[[x+i,y-h+j],[x+i+4.5,y-h+j-6],[x+i+9,y-h+j]],night,1.4);
  }
  outline(g,beveled(x,y,w,h,3),gold);
}

function tomb(g){
  landing(g,150,schist);
  for(const [w,b,h] of [[125,31,139],[86,140,191],[55,191,232]]){
    tier(g,w,24,b,h,basalt);
    mirrored(g,()=>{
      lattice(g,w*.58,10-(b+h)/2,w*.33,(h-b)*.39,jade);
      g.translate(w-8,0);
      tier(g,11,17,b,h,schist);
      tier(g,14,21,b,b+5,bronze);
      tier(g,15,22,h-12,h-5,bronze);
      tier(g,19,21,h-6,h,schist);
    });
  }
  mirrored(g,()=>{
    g.save();g.translate(117,0);tier(g,11,17,36,127,schist);
    tier(g,12,17,43,47,bronze);tier(g,11,17,47,127,basalt);g.restore();
    hanging(g,89,-120,true);
    lantern(g,158,-104,jade,54);
    chain(g,156,-156,110,-69,18);
  });
  // Sealed bronze doors and their two heavy circular pulls.
  shape(g,beveled(0,-79,62,59,19),night);
  outline(g,beveled(0,-79,58,57,18),gold,1.7);
  mirrored(g,()=>{
    const leaf=[[1,-24],[38,-24],[54,-41],[54,-116],[40,-132],[1,-132]];
    shape(g,leaf,tint(g,0,-28,0,-116,ink,'#235260',night));
    line(g,[[1,-24],[1,-129]],jade,2.6);
    for(const x of [8,45])for(const y of [-46,-64,-82,-100,-118])jewel(g,x,y,1.7,2.2,gold);
    arc(g,39,-76,7,9,0,TAU,night,5);
    arc(g,39,-76,7,9,0,TAU,gold,2);
  });
  ellipse(g,night,0,-78,32,32);
  for(const [r,c] of [[31,gold],[28,glaze],[25,jade],[19,gold]])arc(g,0,-78,r,r,0,TAU,c,1.5);
  blade(g,0,-27,102,11,jade);
  for(const [y,w,h] of [[-141,183,40],[-186,133,31],[-221,96,32]])eaves(g,y,w,h,.52,false,y===-141);
  wreath(g,0,-254,.95,jade);
  jewel(g,0,-269,4.5,11,jade);
}

function chimney(g,x){
  g.save();g.translate(x,0);
  for(const [r,b,h,m] of [[26,27,160,iron],[20,160,213,iron],[23,213,219,bronze],[24,219,232,iron],[27,232,241,bronze]])
    tier(g,r,r*.9,b,h,m);
  ellipse(g,night,0,-241,20,8);
  ellipse(g,'#ff7130',0,-240,17,5.3);
  ellipse(g,pearl,0,-239,13,3);
  for(let i=-1;i<=1;i++)diamond(g,7*i,-214,2,5,paper);
  g.restore();
}
function furnace(g){
  landing(g,163,iron);
  tier(g,140,26,29,149,iron);
  for(const x of [-124,124])chimney(g,x);
  mirrored(g,()=>{
    lattice(g,97,-92,21,49,'#ff7227');
    chain(g,155,-144,53,-79,23);
    g.translate(136,0);
    tier(g,16,25,31,147,iron);
    for(const v of [30,51,98,131]){
      tier(g,20,24,v,v+6,bronze);tier(g,16,25,v+6,v+20,iron);
    }
    hanging(g,27,-135);
    lantern(g,-1,-95,paper,62);
  });
  // A deep octagonal firebox with stepped brass voussoirs and a riveted lip.
  const center=-86;
  for(const [r,c] of [[73,night],[70,iron[1]],[64,iron[0]],[59,gold],[56,night],[51,'#861e16']])
    shape(g,beveled(0,center,r,r*.92,r*.52),c);
  for(let i=0;i<8;i++){
    g.save();g.translate(0,center);g.rotate(i*PI/4);
    line(g,[[-21,52],[-27,67]],night,2.6);
    gild(g,[[-19,57],[19,57]],1.8);
    jewel(g,0,60,5,7,paper);
    g.restore();
  }
  shape(g,beveled(0,center,49,44,20),tint(g,0,-132,0,-44,'#301125','#b4251c','#ff7028','#ffd677'));
  mirrored(g,()=>{
    g.translate(0,-94);
    // Swept cast horns behind the mouth of the kiln.
    const horn=[[40,-18],[57,-13],[85,-37],[79,-12],[66,-1],[48,6]];
    shape(g,horn,tint(g,0,-35,0,4,pearl,'#a94c2a','#652628'));
    gild(g,horn.slice(0,3),2.7);scroll(g,54,-5,1.3);
  });
  eaves(g,-151,181,43,.5,true,true);
  eaves(g,-188,99,31,.39,true);
  wreath(g,0,-218,.85,paper);
}

function forgeLight(g,t,reduced){
  for(const x of [-124,124]){
    // Apply the same eastward wind to both plumes, anchored at the flues.
    g.save();g.translate(x,-245);g.transform(1,0,-.42,1,0,0);
    smoke(g,0,0,t+2+x*.003,1.14,reduced);
    if(!reduced&&graphics.mist)for(let i=0;i<10;i++){
      const f=(i/10+t*.29+(x+124)*.002)%1;
      g.save();g.globalAlpha*=Math.sin(Math.PI*f);
      wash(g,6*Math.sin(t+f*10),-8-131*f,11+28*f,15+21*f,"#c8a89c55");
      g.restore();
    }
    g.restore();
    fire(g,x,-240,t+2+x*.01,.67,reduced);
  }
  g.save();g.translate(0,-86);
  fire(g,-20,33,t,.97,reduced);
  fire(g,20,33,t+1,1.09,reduced);
  fire(g,0,34,t+2,1.61,reduced);
  for(let i=-3;i<=3;i++){
    const v=43-Math.max(0,Math.abs(i)-2)*11,x=i*12;
    line(g,[[x,-v],[x,v]],'#3d1722',5);
    line(g,[[x-1,-v],[x-1,v]],'#f88f41',1.6);
  }
  // One sword blank is set edge-on in the coals.
  blade(g,0,31,94,8,paper);
  diamond(g,0,9,5,23,'#ff8042');
  diamond(g,-1,10,2,18,'#ffefaa');
  cinders(g,0,20,t,1.3,reduced);
  shine(g,0,27,146,107,.64+.09*cos(6*t));
  g.restore();
  for(const x of [-105,105]){
    g.save();g.translate(x,-15);g.scale(.76,.76);
    drawBrazier(g,t+2+x*.01,reduced,0);g.restore();
  }
}

// Funeral lamps on the lower steps echo the cold jade of the sealed doorway.
const censer=carve(68,48,16,g=>{
  tier(g,22,18,1,6,basalt);tier(g,17,14,6,9,bronze);
  tier(g,9,8,9,17,schist);tier(g,13,11,17,22,bronze);
  tier(g,17,15,22,30,basalt);tier(g,20,17,30,33,bronze);
  mirrored(g,()=>{
    gild(g,[[15,-19],[23,-23],[28,-34],[24,-39],[22,-33]],2);
    diamond(g,6,-19,1.4,2,jade);
  });
  ellipse(g,ink,0,-33,16,6.4);
  ellipse(g,'#1facc1',0,-32,13,4);
  ellipse(g,jade,0,-32,8,2.8);
  jewel(g,0,-18,2,4,jade);
});
function spiritLamp(g,x,t,reduced){
  g.save();g.translate(x,-11);g.scale(.8,.8);
  censer(g,0,0);
  const clock=t*4+x;
  if(graphics.light)wash(g,0,-45,58,70,'#3ff8ef9f');
  for(let i=0;i<3;i++){
    const w=[11,7,4][i],h=[38,29,19][i]+sin(clock+i)*4;
    const edge=(s,f)=>[s*w*(.7+.3*sin(f*PI))*(1-f*f)+f*6*sin(clock-f*6),-32-f*h];
    polygon(g,['#14aabd','#61f1e7','#ffffff'][i],sample(10,f=>edge(1,f)).concat(sample(10,f=>edge(-1,1-f))));
  }
  if(!reduced&&graphics.particles){
    for(let i=0;i<8;i++){
      const a=(t*.45+i*.133)%1;
      diamond(g,16*sin(i*7+a*6),-41-a*51,sin(a*PI),2.6*sin(a*PI),jade);
    }
  }
  g.restore();
}

function engraving(draw,seed){
  return carve(550,290,26,g=>{
    draw(g);
    g.globalCompositeOperation='source-atop';
    const rand=randomFrom(seed);
    for(let i=0;i<9600;i++){
      const x=rand()*520-260,y=rand()*300-282;
      pixel(g,x,y,.6+rand()*2,1,i%3?'#0b152432':'#fee0ba2c');
    }
  });
}
const entrance=engraving(g=>gate(g,false),841);
const lock=engraving(g=>gate(g,true),842);
const eastern=engraving(tomb,843);
const western=engraving(furnace,844);

export function drawArchitecture(g,p,time,reduced){
  const t=reduced?0:time,gate=p.kind==='gate',sealed=gate&&p.sealed,forge=p.kind==='forge';
  g.save();
  if(graphics.shadows){
    if(gate){
      for(const x of [-150,150])wash(g,x,-4,88,32,'#090d1bee');
    }else wash(g,0,1,216,38,'#080e1bf5');
  }
  const art=gate?(sealed?lock:entrance):forge?western:eastern;
  art(g,0,0);
  if(forge)forgeLight(g,t,reduced);
  if(p.kind==='tomb')for(const x of [-118,118])spiritLamp(g,x,t,reduced);
  if(graphics.light){
    const [x,y]=gate?[96,-117]:forge?[136,-95]:[158,-104];
    const warm=forge||gate&&!sealed;
    for(const s of [-1,1]){
      const r=45+4*sin(t*3+s)+3*sin(5*t+s);
      if(warm)shine(g,s*x,y,r,r*1.1,.88);
      else wash(g,s*x,y,r,r*1.14,'#4df7df77');
    }
    if(!forge&&(!gate||sealed)){
      const v=gate?-203:-78;
      const r=48+5*sin(t*2.1);
      wash(g,0,v,r*1.18,r*1.5,'#52f6f073');
      for(let i=0;i<8;i++){
        const a=t*.32+i*TAU/8;
        diamond(g,cos(a)*r*.72,v+sin(a)*r*.72,1.5,3,pearl);
      }
    }
  }
  g.restore();
}
