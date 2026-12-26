import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,path,TAU,wash} from '../tong-mon/inlay-art.js';
import {jewel,mirrored} from '../tong-mon/seal-stone-art.js';
import {carve,gold,ink,line,pearl,sample,shape,tint} from '../dong-bang-mach/halls-stone.js';
import {brokenSword} from './layout.js';
import {windAt} from './wind.js';

const jade='#83ebda',oxblood='#7d2931',patina='#30605a',brass='#ad7742';
const lean=.32,guardY=-169,ringY=-248;
const {angle,length,projection,edge}=brokenSword;

// One break in blade coordinates. The tip lies flat, with its width
// foreshortened, and the standing fragment is buried down to this edge.
const cut=[[-22,0],[-17,-5],[-12,-3],[-9,5],[-3,-6],[0,-10],[6,2],[10,0],[13,7],[17,2],[22,4]];
const point=[...cut,[20,66],[18,76],[20,78],[16,132],[11,172],[0,length],
  [-11,172],[-16,132],[-18,102],[-15,98],[-18,97],[-20,65]];
const tang=[...cut,[24,-58],[21,-62],[24,-62],[27,-126],[32,-146],[24,guardY],
  [-24,guardY],[-32,-146],[-27,-126],[-25,-95],[-22,-88],[-25,-90]];

function metal(g,pts,lit=true){
  const color=lit?tint(g,-21,0,29,0,'#b8e2db','#577775','#a1b6ab','#425767','#17283e','#4a656e'):
    tint(g,-23,0,24,0,'#314859','#192c41','#5b7c83','#849b92','#344d60');
  shape(g,pts,color,2.2);
}

function steel(g,fallen){
  const pts=fallen?point:tang,rng=randomFrom(fallen?887:334);
  const end=fallen?length:guardY;
  // Exposed side wall below the top face, especially visible at the fracture.
  g.save();
  g.translate(5,fallen?1:3);
  shape(g,pts,'#1d2a3b',2);
  if(fallen)line(g,cut,'#578987',2);
  g.restore();
  metal(g,pts,!fallen);
  g.save();path(g,pts);g.clip();
  const ridge=fallen?edge:
    [[22,0],[24,-62],[27,-126],[32,-146],[29,end]];
  mirrored(g,s=>{
    const rim=ridge.map(([x,y])=>[x*.77,y]);
    const glint=s===(fallen?1:-1);
    polygon(g,glint?'#dce8d8':'#79979e',[...ridge,...rim.slice().reverse()]);
    line(g,rim,'#162836',1.6);
    line(g,rim.map(([x,y])=>[x-1,y]),glint?'#f8fff7':'#97b6af',.7);
    line(g,[[9,8],[9,-12],[12,-27],[12,-58],[9,-72],[9,-104],[16,-131]],brass,1.3);
    if(fallen)line(g,[[9,0],[9,23],[11,31],[10,67],[5,94]],'#c8975c',1);
  });
  const spine=[[0,end],[6,end*.66],[4,-end*.08],[0,-end*.15],[-4,-end*.08],[-6,end*.66]];
  shape(g,spine,'#132d3b',.9);
  line(g,[[0,end*.85],[0,end*.45],[0,0]],patina,2);
  for(let i=1;i<5;i++){
    const y=end*i*.13;
    line(g,[[0,y-6],[0,y+6]],gold,.85);
    line(g,[[-2.5,y-4],[0,y-1],[2.5,y-4]],i%2?jade:gold,.85);
    diamond(g,0,y+2,1.7,2.7,i%2?gold:jade);
  }
  // Worn polish, surviving lamination and the fine cracks near the cut.
  for(let i=0;i<106;i++){
    const x=rng()*54-27,y=rng()*end;
    line(g,[[x,y],[x+rng()*1.2,y+rng()*8]],i%2?'#efece449':'#0e213d59',.4+rng()*1.2);
    if(i%9===0)polygon(g,'#85543599',[[x,y],[x+3,y-6],[x+3,y-1],[x+1,y+4]]);
  }
  for(const s of [-1,1]){
    const d=fallen?1:-1;
    const crack=[[s*10,0],[s*8,d*10],[s*14,d*17],[s*13,d*21],[s*19,d*34]];
    line(g,crack,ink,2.2);line(g,crack.slice(0,4),'#7ce9dc',.95);
    line(g,[crack[2],[s*18,d*15],[s*20,d*17]],ink,.9);
  }
  // Lichen collects around chips in the bevel rather than on the polished ridge.
  for(const [x,y] of pts.slice(cut.length)){
    if(Math.abs(x)<12)continue;
    for(let i=0;i<10;i++){
      const u=x-Math.sign(x)*rng()*7,v=y+(rng()-.5)*18;
      line(g,[[u,v],[u-1,v+2],[u-1,v+4]],i%3?'#764730a1':'#cd894faf',.7+rng()*1.8);
    }
  }
  g.restore();
  outline(g,pts,ink,1.4);
  line(g,cut,'#13353a',4.4);
  line(g,cut,'#42b4ad',2.6);
  line(g,cut,'#d7fff0',.95);
}

function debris(g,x,y,w,rng){
  const h=w*(.23+rng()*.38),a=w*(.18+rng()*.34);
  const cap=[[x-w,y-h*.4],[x-a,y-h],[x+w*.5,y-h*.86],[x+w,y-h*.32],[x+a,y]];
  polygon(g,'#17222bcc',[[x-w,y-h*.4],[x-w*.69,y+h*.43],[x+w*.7,y+h*.39],[x+w,y-h*.32]]);
  polygon(g,'#45454b',[[x-w,y-h*.4],[x+a,y],[x+a,y+h*.33],[x-w*.69,y+h*.43]]);
  polygon(g,rng()<.45?'#777066':'#71777a',cap);
  line(g,cap.slice(0,3),'#b2b09a',.75);
}

function grip(g){
  const wrap=tint(g,-10,0,10,0,'#281d29','#973934','#621c27','#271923');
  shape(g,[[-10,guardY],[-8,ringY+9],[8,ringY+9],[10,guardY]],wrap,2);
  for(let i=0;i<8;i++){
    const y=-186-i*6.7;
    line(g,[[-8,y-6],[0,y],[8,y-6]],'#351627',3);
    line(g,[[-8,y-7],[0,y-1],[8,y-7]],i%3?'#d38a53':'#f8d088',1.2);
    diamond(g,0,y-4,2.1,1.8,'#301824');
  }
  for(const y of [-186,-231]){
    const band=[[-12,y-4],[-9,y-6],[9,y-6],[12,y-4],[12,y+3],[0,y+5],[-12,y+3]];
    shape(g,band,tint(g,-12,0,12,0,'#6c4233',pearl,brass,'#523436'));
    line(g,band.slice(0,4),gold);
    jewel(g,0,y,3,4,jade);
  }
  // Hollow pommel, with the inner sleeve visible against the ground.
  arc(g,1,ringY+2,13,14,0,TAU,ink,10);
  arc(g,0,ringY,13,14,0,TAU,brass,7);
  arc(g,0,ringY,13,14,1.8,5.8,pearl,3);
  arc(g,0,ringY,13,14,.1,2.1,patina,3);
  jewel(g,0,ringY-14,4.8,7,jade);
}

function quillons(g){
  g.save();g.translate(0,guardY);
  mirrored(g,s=>{
    const wing=[[3,-14],[23,-8],[45,-10],[65,-19],[78,-33],[84,-32],[79,-13],[70,-1],
      [56,9],[38,14],[32,21],[12,18],[0,12]];
    const lip=[[8,9],[33,13],[53,7],[69,-4],[80,-22]];
    shape(g,wing.map(([x,y])=>[x,y+5]),'#543339',2.7);
    shape(g,wing,tint(g,43,-18,53,19,'#a98550','#28434a','#132538','#4b3331'),2.5);
    line(g,wing.slice(0,6),brass,5);
    line(g,wing.slice(0,6),s<0?pearl:gold,1.5);
    line(g,lip,brass,3.6);line(g,lip.map(([x,y])=>[x,y-1]),pearl,.95);
    line(g,[[20,0],[38,4],[52,-1],[65,-9],[60,-11],[55,-7],[59,-7]],gold,1.7);
    line(g,[[17,-9],[20,-2],[25,-1],[26,-4],[24,-5]],'#a6a46d',1.3);
    line(g,[[39,-7],[48,-6],[54,-9],[51,-10]],'#b3b388',1);
    for(let i=0;i<3;i++)diamond(g,44+3*i,7-i,1.3,1.3,jade);
    const fin=[[7,3],[26,14],[29,30],[16,23],[9,31],[0,24]];
    shape(g,fin,patina);line(g,fin.slice(1,5),gold,1.5);
    jewel(g,33,-2,4,6,jade);
    jewel(g,78,-24,3.2,4.7,gold);
  });
  const socket=[[0,-24],[11,-15],[25,-10],[20,9],[10,18],[0,38],[-10,18],[-20,9],[-25,-10],[-11,-15]];
  shape(g,socket,tint(g,-20,-12,16,15,pearl,brass,'#624037',gold),2.5);
  shape(g,socket.map(([x,y])=>[x*.83,y*.83]),'#193644');
  line(g,[[-17,-7],[-13,6],[-6,16],[0,25],[6,16],[13,6],[17,-7]],brass,1);
  jewel(g,0,2,11,19,jade);
  diamond(g,0,0,3,9,'#e2fff6');
  arc(g,60,10,3.5,5,0,TAU,ink,3);arc(g,60,10,3.5,5,0,TAU,gold,1.3);
  g.restore();
}

const hilt=carve(320,286,27,g=>{
  const rng=randomFrom(7214);
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const x=s*(7+rng()*13),y=rng()*18-10;
      const crack=[[x,y],[x*1.6,y+4],[x*2.3,y+1],[x*2.9,y+6]];
      line(g,crack.map(([u,v])=>[u,v+1]),'#d0aa825a',2);
      line(g,crack,'#172531',1.4);
    }
  }
  for(let i=0;i<13;i++)debris(g,rng()*63-31,-7-rng()*5,3+rng()*9,rng);
  g.save();g.rotate(lean);steel(g,false);grip(g);quillons(g);g.restore();
  for(let i=0;i<10;i++){
    const x=rng()*65-32;
    debris(g,x,6+x*.19+rng()*5,2+rng()*6,rng);
  }
});

function lieFlat(g){
  g.translate(0,-4);g.rotate(Math.PI/2+angle);g.scale(projection,1);
}

const tip=carve(302,53,78,g=>{
  const rng=randomFrom(4381);
  g.translate(100,0);
  g.save();lieFlat(g);
  const rim=sample(26,i=>[(22+rng()*8)*(1-i**3),i*length]);
  const bank=sample(25,i=>[-(20+rng()*7)*(1-(1-i)**3),(1-i)*length]);
  polygon(g,'#422e2b95',[...rim,...bank]);
  for(const pt of rim.slice(0,-1))debris(g,...pt,1+rng()*6,rng);
  steel(g,true);
  g.restore();
  for(let i=0;i<23;i++){
    const d=rng()*length,edge=(1-d/length)*14+4;
    debris(g,-d*Math.cos(angle),edge-d*Math.sin(angle)+rng()*4,1+rng()*5,rng);
  }
});

// Footprint, lean and tie positions all come from the same local transform.
function anchor(x,h,a){
  return [x*Math.cos(a)+h*Math.sin(a),x*Math.sin(a)-h*Math.cos(a)];
}

function cairn(g,rng,height,row,form){
  const n=9,depth=10,rx=30;
  const rim=sample(n-1,i=>{
    const a=i*TAU*(n-1)/n;
    return [(rx-rng()*4)*Math.cos(a),(depth-rng()*1.9)*Math.sin(a)];
  });
  const cap=rim.map(([x,y])=>[x*(.45+form*.12+rng()*.17),y*.64-height+rng()*1.7]);
  const worn=['#373338','#443a3d','#5f514b','#736256','#54474a'];
  const slate=['#252636','#343541','#50525a','#666664','#514d51'];
  const lip=cap.map(([x,y])=>[x*1.1,y-1]);
  for(let i=0;i<5;i++){
    const j=i+1;
    const facet=[rim[i],rim[j],cap[j],cap[i]];
    shape(g,facet,(form===0?worn:slate)[i],.95);
    g.save();path(g,facet);g.clip();
    for(let k=0;k<9;k++){
      const x=rim[i][0]+(rim[j][0]-rim[i][0])*rng(),y=rim[i][1]-rng()*height;
      line(g,[[x,y],[x+.7,y+1.9]],k%3?'#28202a75':'#bfb79880',rng()+.5);
    }
    g.restore();
    line(g,[rim[j],cap[j]],'#a3988366',.8);
    if(form===2){
      shape(g,[lip[i],lip[j],[lip[j][0],lip[j][1]+3],[lip[i][0],lip[i][1]+3]],'#52565c',.75);
    }
    if(i===2&&form!==0){
      const v=-height*.31+2;
      line(g,[[-6,v],[0,v-5],[6,v]],'#272532',2);
      line(g,[[-5,v],[0,v-4],[5,v]],brass,.8);
      diamond(g,0,v+1,1.6,2.6,row===0?jade:gold);
    }
  }
  const surface=form===2?lip:cap;
  shape(g,surface,tint(g,-16,0,19,2,'#aeab96','#7b7e74','#5a6262'),1.2);
  line(g,surface.slice(2,6),'#e0ccaa',1);
  for(const k of [1,4,7]){
    const [u,v]=surface[k];
    const crack=[[0,-height],[u*.49,v+1.1],[u*.75,v-1],[u,v]];
    if(k!==7)crack.push([u*1.08,v+3.7],[u*.92,v+5.4],[u*1.12,v+height*.65]);
    line(g,crack,'#2c3038',.95);
  }
  if(form===0){
    for(let k=-2;k<=2;k++)debris(g,k*7,6+rng()*3,4+rng()*4,rng);
  }
  const edge=surface[1+Math.floor(rng()*4)];
  for(let i=0;i<16;i++){
    const x=edge[0]+rng()*9-5,y=edge[1]+rng()*3;
    ellipse(g,i%3?'#494938':'#938353',x,y,.7+rng()*1.8,.5+rng());
  }
  ellipse(g,'#131722',0,-height+1,11,3.9);
  arc(g,0,-height,11,3.9,.5,5.7,'#99825b',1.4);
  arc(g,0,-height,10,3.4,1.8,3.6,'#ecc17c',.7);
  for(let i=0;i<13;i++){
    const x=(i%2?1:-1)*(16+rng()*14),y=3+rng()*6;
    debris(g,x,y,1+rng()*5,rng);
    if(i%3===1){
      for(let j=-2;j<=2;j++)polygon(g,j%2?'#787342':'#b49453',
        [[x-1,y],[x+j*3,y-rng()*9-2],[x+1,y]]);
    }
  }
}

function relicBlade(g,v,rng){
  const {reach:h,style,w,row}=v;
  const left=style===0?'#b6c4bb':style===1?'#80a99e':'#c0a17b';
  const blade=[[-w,1],[-w-1,-h*.38],[-w+1,-h*.47],[-w-1,-h*.45],
    [-w-2,-h+4],[-w,-h-1],[w,-h-1],[w+2,-h+4],[w,1]];
  shape(g,blade,'#283746',1.8);
  g.save();path(g,blade);g.clip();
  polygon(g,tint(g,0,0,0,-h,'#67544b',left,'#566271'),[[-w-3,3],[-w-3,-h],[0,-h],[0,1]]);
  line(g,[[-w,0],[-w-2,-h+3]],'#d8d9b2',2);
  line(g,[[w,1],[w+2,-h+2]],'#8b9285',2);
  line(g,[[0,-1],[0,-h]],ink,2.3);
  for(let i=0;i<10+row*6;i++){
    const u=(rng()*2-1)*w,y=-rng()*h;
    line(g,[[u,y],[u-.7,y+rng()*4]],i%2?'#6c332da6':'#ab713fab',.8+rng());
  }
  g.restore();
  line(g,[[0,-5],[0,-h+4]],style===1?jade:gold,.7);
  g.translate(0,-h);
  shape(g,[[-3,1],[-2.5,-23],[2.5,-23],[3,1]],style===0?oxblood:'#202536');
  for(let i=0;i<5;i++)line(g,[[-2,-7-i*3],[2,-9-i*3]],i%2?brass:gold,1);
  if(style===0){
    arc(g,0,-24,4,4.4,0,TAU,ink,3.6);
    arc(g,0,-24,4,4.4,0,TAU,gold,1.7);
  }else jewel(g,0,-23,3.2,4,style===1?jade:gold);
  const metal=tint(g,-15,-4,14,3,brass,pearl,brass,'#784433');
  mirrored(g,s=>{
    const wing=[
      [[0,-4],[9,-1],[18,-8],[16,-1],[9,4],[0,4]],
      [[0,-5],[12,-5],[16,1],[13,1],[10,-1],[0,5]],
      [[0,-4],[8,-1],[15,-3],[12,4],[8,2],[0,5]]
    ][style];
    shape(g,wing,metal,1.7);line(g,wing.slice(0,3),s<0?pearl:gold,.85);
    line(g,[[3,1],[9,0],[13,style===1?-2:-1]],patina,1.4);
  });
  jewel(g,0,0,4,6,row===0||style===1?jade:'#c87344');
}

const graveShade=carve(92,18,19,g=>wash(g,3,2,43,15,'#130e1edd'),1);
const graves=new WeakMap();
function grave(p){
  if(graves.has(p))return graves.get(p);
  const {row,angle:a,variant}=p,rng=randomFrom(p.x*931+variant*7129);
  const tilt=(.13+.125*row)*Math.cos(a)+(rng()-.5)*.16;
  const form=Math.floor(rng()*3);
  const base=Math.round(15+form*2-row*2+rng()*4),reach=59-13*row-Math.floor(rng()*6);
  const style=(variant+row)%3,tie=anchor(11,reach,tilt);
  const v={base,reach,tilt,style,row,w:6-row*.6+rng(),tie:[tie[0],tie[1]-base]};
  v.draw=carve(116,124,16,g=>{
    cairn(g,rng,base,row,form);
    g.save();g.translate(0,-base);g.rotate(tilt);
    relicBlade(g,v,rng);
    g.restore();
    for(let i=0;i<6;i++)debris(g,rng()*17-9,-base+3+rng(),1+rng()*2,rng);
  });
  graves.set(p,v);
  return v;
}

// Project the full 48px actor body into the local frame of the tilted blade.
function intersects(a,u,h,lo,hi,w){
  const from=Math.max(0,(lo-h)/Math.cos(a));
  const to=Math.min(48,(hi-h)/Math.cos(a));
  if(from>to)return false;
  const left=from*Math.sin(a),right=to*Math.sin(a);
  return u>Math.min(left,right)-w-6&&u<Math.max(left,right)+w+6;
}

export function burialCovers(p,x,y){
  const depth=p.y-y,dx=x-p.x;
  if(depth<=2||p.kind==='tip')return false;
  if(p.kind==='grave'){
    if(depth>118||Math.abs(dx)>54)return false;
    const {tilt,base,reach}=grave(p);
    if(depth<base+4&&Math.abs(dx)<27)return true;
    const d=depth-base;
    const u=dx*Math.cos(tilt)-d*Math.sin(tilt),h=d*Math.cos(tilt)+dx*Math.sin(tilt);
    return intersects(tilt,u,h,0,reach,7)||intersects(tilt,u,h,reach-5,reach+7,16)||
      intersects(tilt,u,h,reach+7,reach+29,5);
  }
  if(p.kind!=='hilt'||depth>257)return false;
  const u=dx*Math.cos(lean)-depth*Math.sin(lean);
  const h=depth*Math.cos(lean)+dx*Math.sin(lean);
  return intersects(lean,u,h,0,149,28)||intersects(lean,u,h,149,181,69)||
    (Math.abs(u)>52&&intersects(lean,u,h,181,204,85))||intersects(lean,u,h,181,270,15);
}

// Cloth hangs in world gravity, even when its anchor is on a tilted guard.
function silk(g,x,y,l,wind){
  g.save();g.translate(x,y);g.scale(l/36,l/36);
  for(const s of [-1,1]){
    const spine=sample(8,u=>[u*(s*6+wind*(6+9*u))+2*u*Math.sin(u*7+wind),u*(s<0?28:36)]);
    const edge=spine.map(([u,v],i)=>[u-4.1+i*.3,v]);
    polygon(g,s<0?'#6a1d34':oxblood,[...edge,...spine.slice().reverse()]);
    line(g,edge,s<0?'#af4238':'#db7052',1.1);
    line(g,spine,'#391c2b',1.2);
  }
  jewel(g,-1,1,2,3,gold);
  g.restore();
}

const pendant=anchor(60,-guardY-15,lean),heart=anchor(0,-guardY-2,lean);
function wake(g,x,y,t){
  g.save();g.translate(x,y);
  if(graphics.light){
    const r=36+Math.sin(t*2)*4;
    wash(g,0,0,r,24,'#55ccb647');
  }
  const count=Math.round(graphics.particles*7/100);
  for(let i=0;i<count;i++){
    const u=(t*.31+i*.618)%1;
    diamond(g,Math.sin(i*6.8+u*3)*16,-u*30,.96*Math.sin(Math.PI*u),1.8*Math.sin(Math.PI*u),jade);
  }
  g.restore();
}

export function drawBurial(g,p,t,reduced){
  if(reduced)t=0;
  const wind=graphics.foliage&&!reduced?windAt(p.x,p.planY??p.y,t):0;
  if(p.kind==='grave'){
    const v=grave(p);
    if(graphics.shadows)graveShade(g,0,0);
    v.draw(g,0,0);
    if(v.style!==2&&p.row<3)silk(g,...v.tie,v.reach*.57,wind);
    if(graphics.mist&&p.variant%3===0)wash(g,wind*10,6,58,10,'#d1dedb2d');
  }else if(p.kind==='hilt'){
    if(graphics.shadows){
      wash(g,9,1,65,21,'#0a0717ef');
      wash(g,23,6,87,14,'#1e172873');
    }
    hilt(g,0,0);silk(g,...pendant,72,wind);
    if(graphics.light)wash(g,...heart,39,38,'#78f8d655');
    wake(g,0,0,t);
  }else if(p.kind==='tip'){
    if(graphics.shadows){
      g.save();g.rotate(angle);wash(g,-91,3,138,26,'#120f21e1');g.restore();
    }
    tip(g,-100,0);wake(g,0,-4,t);
  }
}
