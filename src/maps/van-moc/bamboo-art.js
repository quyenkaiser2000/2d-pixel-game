import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {wash} from '../tong-mon/inlay-art.js';

// The shadow side picks up the cool light of the forest floor. Only blades
// high in the crown catch the pale, almost silver, skylight.
const jade=['#091f29','#0e3536','#145045','#1e6c4d','#399358','#6cbf72','#96d891','#ccf9bd','#eeffdc'];
const blue=['#0a222d','#0c353b','#10494c','#18625b','#248171','#48b48a','#81d8af','#b4f2d3','#dcfff5'];
const {sin,cos}=Math;

function bow(g,color,line,x,y,mx,my,tx,ty){
  g.beginPath();
  g.moveTo(x,y);
  g.quadraticCurveTo(mx,my,tx,ty);
  g.strokeStyle=color;
  g.lineWidth=line;
  g.stroke();
}

// Two sides of a folded blade share a curved midrib. Length, droop and the
// visible width of the underside vary independently along each branchlet.
function blade(g,x,y,angle,len,w,curve,palette,tone){
  const dx=cos(angle)*len,dy=sin(angle)*len;
  const u=-sin(angle)*w,v=cos(angle)*w;
  const mx=x+dx*.44+u*curve,my=y+dy*.44+v*curve;
  g.beginPath();
  g.moveTo(x,y);
  g.quadraticCurveTo(mx-u,my-v,x+dx,y+dy);
  g.quadraticCurveTo(mx+u,my+v,x,y);
  g.fillStyle=palette[tone-1];
  g.fill();
  g.strokeStyle=tone===1?'#072a3026':'#072a30a8';
  g.lineWidth=.52;
  g.stroke();
  g.beginPath();
  g.moveTo(x,y);
  g.quadraticCurveTo(mx-u,my-v,x+dx,y+dy);
  g.quadraticCurveTo(mx+u*.14,my+v*.14,x,y);
  g.fillStyle=palette[tone];
  g.fill();
  if(tone>3)bow(g,palette[tone+1],.39,x,y,mx-u*.42,my-v*.42,x+dx,y+dy);
}

// Branch points and leaves are measured outwards from the node. The paired
// twigs rise first, then fall over the branch below under their own weight.
function spray(g,r,span,light,palette){
  const lift=span*(.18+r()*.48),drop=span*(.25+r()*.54);
  const point=u=>[span*u,u*(drop*u-lift)];
  const [tx,ty]=point(1);
  bow(g,'#0c2a2a',1.55,0,0,span*.5,-lift*.5,tx,ty);
  bow(g,light>3?'#91b075':'#507456',.7,0,-.4,span*.5,-lift*.5-.4,tx,ty);
  const count=span>28?4:3;
  for(let j=count-1;j>=0;j--){
    const u=(j+.72+r()*.24)/count;
    const [x,y]=point(u),up=j%2===0;
    const tilt=(up?-.65:.16)+r()*.42+(drop*u*2-lift)/span*.38;
    const l=span*(.14+r()*.18);
    const bx=x+cos(tilt)*l,by=y+sin(tilt)*l;
    bow(g,'#507952',.84,x,y,(x+bx)/2,(y+by)/2-1.4,bx,by);
    const blades=4+Math.floor(r()*4);
    for(let k=0;k<blades;k++){
      const f=k/(blades-1),a=tilt+1.23-1.92*f+r()*.47;
      const len=(6+span*.26)*(.87+r()*.98);
      const tone=Math.max(1,Math.min(7,light+(up?0:-1)+Math.floor(r()*3.6-.92)));
      const b=.32+r()*.68;
      blade(g,x+(bx-x)*b,y+(by-y)*b-.6,a,len,len*(.114+.092*r()),-.74-r()*1.25,palette,tone);
    }
  }
}

function stalk(g,r,nodes,thickness,behind,first,last){
  const colors=behind?['#0a252c','#255046','#4f8470','#2b6756','#12413e','#091f2b','#23524d']:
    ['#112f30','#49936e','#abe6a5','#50b37d','#21845f','#0c4141','#3e8f77'];
  for(let i=first;i<=last;i++){
    const [x,y]=nodes[i-1],[tx,ty]=nodes[i];
    const w=thickness*(1-.64*i/nodes.length),h=Math.hypot(tx-x,ty-y);
    g.save();
    g.translate(x,y);
    g.rotate(Math.atan2(tx-x,y-ty));
    const body=g.createLinearGradient(-w,0,w,0);
    colors.forEach((c,k)=>body.addColorStop([0,.13,.26,.37,.64,.88,1][k],c));
    g.beginPath();
    g.moveTo(-w-.28,0);
    g.quadraticCurveTo(-w+.4,-h*.56,-w,-h);
    g.lineTo(w,-h);
    g.quadraticCurveTo(w-.32,-h*.55,w+.26,0);
    g.closePath();
    g.fillStyle=body;g.fill();
    g.strokeStyle='#082428';g.lineWidth=1.05;g.stroke();
    const shade=g.createLinearGradient(0,-h,0,0);
    shade.addColorStop(0,'#052533b8');shade.addColorStop(.12+r()*.45,'#12333705');
    shade.addColorStop(.88,i===1?'#062735b0':'#e9ffc023');
    shade.addColorStop(1,'#1236326b');
    g.fillStyle=shade;g.fillRect(-w,-h,2*w,h);
    for(let j=0;j<9;j++){
      g.fillStyle=j%2?'#082e394a':'#dcffc642';
      g.fillRect((r()-.5)*w*1.72,-3-r()*(h-4),.42+r()*.4,.65+r()**4*4);
    }
    g.restore();
  }
  // The lip is seen from above, including a dark band below each collar.
  for(let i=first;i<=last;i++){
    const [x,y]=nodes[i],w=thickness*(1-.64*i/nodes.length)+.65;
    bow(g,'#09282a',2.9,x-w,y,x-.35,y+1.8,x+w,y);
    bow(g,behind?'#638d69':'#94bc7d',1.5,x-w,y-.44,x,y+1.32,x+w,y-.44);
    bow(g,behind?'#8eaf82':'#e6f5ae',.78,x-w*.85,y-.76,x-w*.55,y-.15,x+w*.1,y-.02);
    if(r()<.78){
      const a=x+(r()<.5?-1:1)*w;
      polygon(g,behind?'#415644':'#958151',[[a,y],[a+(a-x)*.58,y-4],[a+(x-a)*.43,y+.2]]);
    }
  }
}

// Each moving spray has its own small raster, pivoted at its actual joint.
function branch(g,b){
  g.save();
  g.translate(b.x,b.y);
  g.scale(b.side,1);
  g.rotate(b.angle);
  spray(g,randomFrom(b.seed),b.span,b.light,b.palette);
  g.restore();
}

function cane(r,x,y,h,width,lean,back){
  const n=Math.round(h/(19+r()*7)),bend=(r()-.5)*24;
  const nodes=Array.from({length:n+1},(_,i)=>{
    const a=i/n;
    return [lean*a+bend*sin(a*Math.PI),-h*(a+.033*sin(a*2*Math.PI))];
  });
  const joint=Math.max(1,Math.floor(n*.27));
  const [pivot,rise]=nodes[joint];
  const fixed=[],tips=[];
  const seed=r()*1e8;
  for(let i=1;i<=n;i++){
    if(i<n-1&&(i<=joint||r()<.43))continue;
    const [x,y]=nodes[i];
    const dir=r()<.5?-1:1;
    for(const side of i===n?[dir,-dir]:[dir]){
      const span=(.55+i/n*.45)*(18+18*r());
      const light=(back?2:3)+(i===n?2:i>=n*.7?1:0);
      const b={x,y,span,light,palette:r()<.49?blue:jade,side,
        angle:(i===n?-.56:-.36)+r()*.69,seed:r()*1e8};
      if(!back&&((i===n&&side===dir)||(i===n-1&&r()<.46))){
        const paint=smallSprite(108,65,65,g=>branch(g,{...b,x:-37,y:0,angle:0,side:1}),{density:2});
        tips.push({...b,paint});
      }else fixed.push(b);
    }
  }
  // The fine leader grows through the last fork, bending into the light.
  fixed.push({x:lean,y:-h,side:lean<0?-1:1,angle:-.84-r()*.55,span:13+r()*10,
    light:back?4:5,palette:r()<.4?blue:jade,seed:r()*1e8});
  const min=Math.min(...fixed.map(b=>b.x+(b.side<0?-81:-24)),lean-41,0);
  const max=Math.max(...fixed.map(b=>b.x+(b.side>0?81:24)),lean+41,0);
  const mid=(max+min)*.5;
  const paint=smallSprite(Math.ceil(max-min),Math.ceil(h)+63,31,g=>{
    g.translate(-mid,0);
    for(const b of fixed)if(b.side===-1&&b.y>-h)branch(g,b);
    stalk(g,randomFrom(seed),nodes,width,back,joint+1,n);
    for(const b of fixed)if(b.side===1||b.y===-h)branch(g,b);
  },{density:2});
  const base=g=>{
    g.save();
    g.translate(x,y);
    stalk(g,randomFrom(seed+171),nodes,width,back,1,joint);
    g.restore();
  };
  return {x,y,mid,pivot,rise,base,paint,tips,phase:r()*6.28,flex:1.3-width*.12};
}

function rootBed(g,r){
  for(const side of [-1,1]){
    const x=side*(21+r()*7),h=23+r()*14;
    g.save();
    g.translate(x,1);
    g.rotate(side*(.15+r()*.25));
    // Young shoots are still wrapped in folded, overlapping sheaths.
    for(let k=3;k>=0;k--){
      const w=4-k*.75,y=-h*k*.23;
      polygon(g,'#0a312f',[[-w,y],[0,y-h*.45],[w,y],[0,y+2]]);
      polygon(g,k>1?'#b1d987':'#709261',[[-w+.3,y],[0,y-h*.4],[w-.8,y-.4],[0,y+1]]);
      polygon(g,'#276656',[[0,y+1],[0,y-h*.36],[w-.6,y-.4]]);
    }
    g.restore();
  }
  for(let i=0;i<27;i++){
    const x=(r()-.5)*51,y=2+r()*4-x*x*.007;
    const w=2+r()*4;
    ellipse(g,'#09282a',x,y,w,w*.66);
    ellipse(g,i%2?'#16493a':'#255440',x-.54,y-1,w*.82,w*.46);
    ellipse(g,i%2?'#4a8758':'#73a364',x-w*.27,y-w*.59,w*.47,.86);
  }
  for(let i=0;i<15;i++){
    const x=(r()-.5)*64,y=6+r()*4-x*x*.009;
    for(let j=0;j<6;j++){
      const a=-2.7+j*.49+r()*.25;
      blade(g,x,y,a,5+r()*15,1.6+r()*2,-cos(a)*1.3,j%3?jade:blue,2+Math.floor(r()*5));
    }
  }
  // Fallen sheaths and flecks of moss break up the dark contact line.
  for(let i=0;i<24;i++){
    const x=r()*70-35,y=r()*5+8-x*x*.006;
    ellipse(g,i%3?'#769f65':'#acc885',x,y,r()*1.25+.25,.58);
    if(i%6===0)blade(g,x,y+.8,r()*.52-.26,6+r()*4,1.6,-.7,jade,4);
  }
}

export function bambooArt(index){
  const r=randomFrom(25771+index*31337);
  const drift=r()*29-14,side=r()<.5?-1:1;
  const stems=[
    cane(r,-9,-3,104+r()*43,2+r(),drift-r()*27,true),
    cane(r,10,-2,110+r()*47,2.4+r(),drift+r()*28,true),
    cane(r,side*17,0,92+r()*36,2.9+r(),side*(16+r()*17)+drift,false),
    cane(r,-side*15,1,122+r()*33,3+r(),-side*(9+r()*19)+drift,false),
    cane(r,-3+r()*6,3,150+r()*16,3.9+r()*.8,drift+r()*12-6,false)
  ];
  const bases=smallSprite(104,72,14,g=>{
    for(const s of stems)s.base(g);
  },{density:2});
  const bed=smallSprite(110,60,18,g=>rootBed(g,r),{density:2});
  const shadow=smallSprite(228,26,72,g=>{
    wash(g,3,2,43,13,'#041d2bdb');
    wash(g,48,33,63,34,'#0624324a');
    const shade=randomFrom(70+index);
    for(const s of stems){
      bow(g,'#061f2933',5,s.x,s.y,s.x+28,21,s.x+52,39);
      for(let i=0;i<14;i++){
        const x=s.x+60+shade()*30-22,y=shade()*19+27;
        blade(g,x,y,shade()*1.7-.55,shade()*16+8,3,-1,['#08252e25','#08252e17'],1);
      }
    }
  },{density:1});
  return {stems,bases,bed,shadow};
}
