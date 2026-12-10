import {canvas,detailLine,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {gateFootings} from './scenery-collision.js';

const styles={
  jade:{
    tiles:['#132a34','#20454b','#2e5f60','#527f77','#95ad8c'],
    wood:['#362829','#603831','#934d38','#c2784c','#edbb78'],
    metal:['#574532','#a87a44','#d4a75d','#ffe0a0'],
    stone:['#344548','#4b6260','#6d8279','#9eaa92','#d4ccb0'],
    enamel:'#203f43'
  },
  great:{
    tiles:['#1d243d','#303e63','#425980','#607fa7','#a4b8c5'],
    wood:['#38212a','#5b3039','#9c493f','#c36d4c','#e49e65'],
    metal:['#554037','#a16f41','#d9aa63','#ffe2a1'],
    stone:['#424d5c','#627181','#879898','#b1bbaf','#ded5bf'],
    enamel:'#253e52'
  }
};

function rail(g,y,left,right,wood,metal) {
  pixel(g,left,y,right-left,8,wood[0]);
  pixel(g,left+1,y,right-left-2,2,wood[3]);
  pixel(g,left+1,y+2,right-left-2,3,wood[2]);
  pixel(g,left+2,y+5,right-left-4,1,wood[1]);
  pixel(g,left+2,y+7,right-left-4,1,metal[1]);
}

function bracket(g,x,y,style,width) {
  const {wood,metal}=style;
  polygon(g,wood[0],[[x-width,y],[x+width,y],[x+width-3,y+5],[x+7,y+5],
    [x+7,y+11],[x+3,y+11],[x+3,y+16],[x-4,y+16],[x-4,y+11],[x-8,y+11],
    [x-8,y+6],[x-width+3,y+6]]);
  pixel(g,x-width+2,y+2,(width-2)*2,2,wood[3]);
  pixel(g,x-7,y+6,13,3,wood[2]);
  pixel(g,x-4,y+10,7,3,wood[3]);
  pixel(g,x-2,y+4,4,3,metal[2]);
  pixel(g,x-1,y+4,2,1,metal[3]);
}

function ridgeEnd(g,x,y,side,style,large) {
  const {metal}=style, lift=large?10:7;
  const form=(color,points)=>polygon(g,color,points.map(([dx,dy])=>[x+dx*side,y+dy]));
  form(metal[0],[[-8,3],[-3,-1],[0,-4],[1,-lift],[5,-lift-2],[7,-lift],
    [5,-lift+2],[5,-3],[1,1],[-4,4]]);
  form(metal[2],[[-7,2],[-2,-2],[1,-5],[2,-lift],[5,-lift-1],
    [6,-lift],[3,-lift+2],[3,-3],[-1,0]]);
  pixel(g,x+side*3,y-lift,2,1,metal[3]);
}

function ridgeCap(g,x,y,style) {
  const {metal}=style;
  polygon(g,metal[0],[[x-7,y+1],[x-7,y-2],[x-4,y-5],[x-2,y-6],[x-1,y-10],
    [x+2,y-10],[x+3,y-6],[x+6,y-5],[x+7,y-2],[x+7,y+1]]);
  polygon(g,metal[2],[[x-6,y-1],[x-3,y-4],[x-1,y-5],[x,y-9],[x+1,y-7],
    [x+2,y-5],[x+5,y-4],[x+6,y-1],[x+3,y-2],[x-2,y-2]]);
  pixel(g,x-1,y-5,2,3,metal[3]);
  pixel(g,x-5,y,11,1,metal[1]);
}

function entranceRoof(g,width,eave,depth,style,ornament=false) {
  const {tiles,wood,metal}=style;
  const half=width/2, ridge=half*.62;
  const eaveFor=t=>eave-(Math.max(0,Math.abs(t)-.70)/.30)**2*15;
  const point=(t,v)=>[
    t*(ridge+(half-ridge)*v),
    eave-depth+Math.abs(t)*2+(eaveFor(t)-eave+depth-Math.abs(t)*2)*v**.81
  ];
  const ribs=Math.round(width/5.7);
  const edge=Array.from({length:ribs+1},(_,i)=>point(i/ribs*2-1,1));
  const front=edge.slice().reverse();
  const back=[point(-1,0),point(0,0),point(1,0)];
  polygon(g,wood[0],[...edge.map(([x,y])=>[x,y-1]),
    ...front.map(([x,y])=>[x*.96,y+7])]);
  const random=randomFrom(width*31+depth*47);
  polygon(g,tiles[0],[...back,...front]);
  for(let i=0;i<ribs;i++){
    const t=-1+2*i/ribs,next=t+2/ribs;
    const mid=t+(next-t)*.41,far=t+(next-t)*.81;
    const cool=random()>.48;
    for(let course=0;course<5;course++){
      const row=course/5,end=(course+1)/5;
      const cut=end-.026;
      const bright=course===0 || course===4;
      polygon(g,tiles[cool?2:1],[point(t,row),point(next,row),point(next,cut),point(t,cut)]);
      polygon(g,tiles[bright?3:2],[point(t,row),point(mid,row),point(mid,cut),point(t,cut)]);
      polygon(g,tiles[1],[point(far,row),point(next,row),point(next,cut),point(far,cut)]);
      const [lx,ly]=point(t+(next-t)*.24,row+.045);
      if(bright || (i+course*3)%4===0) pixel(g,lx,ly,bright?2:1,1,tiles[(i+course)%5===0?4:3]);
    }
    const [ex,ey]=point(mid,1);
    pixel(g,ex-1,ey+1,3,3,tiles[1]);
    pixel(g,ex-1,ey+1,2,1,tiles[4]);
    pixel(g,ex,ey+4,2,1,wood[3]);
  }
  for(const side of [-1,1]){
    const [rx,ry]=point(side,0);
    const [ex,ey]=point(side,1);
    const elbow=point(side,.62);
    polygon(g,metal[0],[[rx,ry-2],[elbow[0],elbow[1]],[ex+side*2,ey-4],
      [ex+side,ey+1],[elbow[0],elbow[1]+3],[rx-side*2,ry+2]]);
    detailLine(g,rx,ry-1,elbow[0],elbow[1],metal[2]);
    detailLine(g,elbow[0],elbow[1],ex,ey-3,metal[1]);
    ridgeEnd(g,ex-side*2,ey-1,side,style,ornament);
  }
  const crown=eave-depth;
  polygon(g,metal[0],[[-ridge,crown],[-ridge+6,crown-3],[-ridge/2,crown-2],[ridge/2,crown-2],
    [ridge-6,crown-3],[ridge,crown],[ridge-6,crown+2],[-ridge+6,crown+2]]);
  detailLine(g,-ridge+7,crown-1,ridge-7,crown-1,metal[2]);
  for(const side of [-1,1]) ridgeEnd(g,side*(ridge-3),crown,side,style,false);
  if(ornament) ridgeCap(g,0,crown,style);
}

function entranceFoot(g,x,half,depth,style) {
  const {stone}=style;
  polygon(g,stone[0],[[x-half,-4],[x-half+4,-11],[x+half-4,-11],[x+half,-4],
    [x+half,1],[x+half-3,4],[x-half+3,4],[x-half,1]]);
  polygon(g,stone[2],[[x-half,-4],[x-half+4,-11],[x+half-4,-11],[x+half,-4],
    [x+half-3,-2],[x-half+3,-2]]);
  pixel(g,x-half+3,-3,(half-3)*2,1,stone[4]);
  pixel(g,x-half+3,-1,(half-3)*2,3,stone[1]);
  const width=half-3;
  polygon(g,stone[1],[[x-width,-7],[x-width,-depth+4],[x-width+4,-depth],
    [x+width-3,-depth],[x+width,-depth+5],[x+width,-7],[x+width-3,-4],[x-width+2,-4]]);
  polygon(g,stone[2],[[x-width,-7],[x-width+2,-depth+6],[x+width-4,-depth+6],
    [x+width-3,-6],[x-width+2,-5]]);
  polygon(g,stone[3],[[x-width,-depth+5],[x-width+2,-depth+1],[x+width-3,-depth+1],
    [x+width,-depth+5],[x+width-3,-depth+7],[x-width+2,-depth+7]]);
  pixel(g,x-width+2,-depth+6,2*width-5,1,stone[4]);
  pixel(g,x-width+4,-depth+9,2*width-8,1,stone[1]);
  pixel(g,x-width+4,-8,2*width-8,1,stone[3]);
  for(const side of [-1,1]){
    pixel(g,x+side*(width-5),-depth+10,1,Math.max(1,depth-20),stone[1]);
    pixel(g,x+side*(width-5)+1,-8,2,1,stone[0]);
  }
}

function entrancePost(g,x,half,depth,top,style) {
  const {wood,metal}=style;
  entranceFoot(g,x,half,depth,style);
  const bottom=-depth+5, trunk=Math.round(half*.62);
  const shaft=g.createLinearGradient(x-trunk,0,x+trunk,0);
  for(const [at,color] of [[0,wood[1]],[.23,wood[3]],[.39,wood[2]],[.73,wood[1]],[1,wood[0]]])
    shaft.addColorStop(at,color);
  pixel(g,x-trunk,top,trunk*2,bottom-top,shaft);
  for(let grain=0;grain<7;grain++){
    const gx=x-trunk+2+(grain*11%(2*trunk-4));
    const gy=top+11+grain*4;
    const length=Math.max(0,Math.min(11+grain*2,bottom-gy-6));
    pixel(g,gx,gy,1,length,grain%3===0?wood[1]+'60':wood[3]+'61');
  }
  for(const band of [top+2,bottom-8]){
    pixel(g,x-trunk-1,band,trunk*2+2,4,metal[0]);
    pixel(g,x-trunk-1,band,trunk*2+2,1,metal[2]);
    pixel(g,x-trunk+2,band+1,3,1,metal[3]);
    pixel(g,x+trunk-2,band+1,2,2,metal[1]);
  }
  pixel(g,x-trunk-2,top-1,trunk*2+4,3,wood[0]);
  pixel(g,x-trunk-2,top-1,trunk*2+4,1,wood[3]);
}

export function warmLantern(g,x,y,size=1) {
  g.save();
  g.translate(x,y);
  g.scale(size,size);
  polygon(g,'#713d32',[[-6,-8],[5,-8],[8,-4],[8,4],[5,8],[-5,8],[-8,3],[-8,-4]]);
  polygon(g,'#df723d',[[-5,-7],[5,-7],[7,-3],[7,3],[4,7],[-4,7],[-7,3],[-7,-3]]);
  polygon(g,'#efb262',[[-4,-7],[3,-7],[5,-3],[5,4],[3,7],[-3,7],[-5,3],[-5,-4]]);
  pixel(g,-3,-5,2,10,'#ffdf8f');
  pixel(g,1,-4,1,8,'#ffeba6');
  pixel(g,4,-2,1,5,'#cf7240');
  pixel(g,-3,-8,6,1,'#f9cc7f');
  pixel(g,-4,7,8,2,'#99603f');
  pixel(g,-1,9,2,4,'#c88149');
  g.restore();
}

function gateInscription(g,name,y,style) {
  const {metal}=style;
  g.font='bold 9px serif';
  g.textAlign='center';
  const width=Math.ceil(g.measureText(name).width/2)+9;
  const edge=[[-width+2,y], [width-2,y],[width,y+2],[width,y+12],
    [width-2,y+14],[-width+2,y+14],[-width,y+12],[-width,y+2]];
  polygon(g,'#2e2d2e',edge);
  pixel(g,-width+1,y+1,width*2-2,12,metal[1]);
  pixel(g,-width+3,y+3,width*2-6,8,style.enamel);
  pixel(g,-width+3,y+3,width*2-6,1,'#75826f');
  pixel(g,-width+3,y+1,width*2-6,1,metal[3]);
  for(const side of [-1,1]) pixel(g,side*(width-2)-1,y+5,2,3,metal[2]);
  g.fillStyle='#fff1cb';
  g.fillText(name,0,y+10);
}

export function entranceGate(item) {
  const great=item.style==='great',style=great?styles.great:styles.jade;
  const w=item.width,h=great?168:158,anchor=5;
  const base=canvas(w*2,h*2),upper=canvas(w*2,h*2),image=canvas(w*2,h*2);
  const ground=base.getContext('2d'),g=upper.getContext('2d');
  for(const ctx of [ground,g]) ctx.setTransform(2,0,0,2,w,(h-anchor)*2);
  const y=great?-91:-69, span=great?244:w-13;
  for(const footing of gateFootings(item)) {
    const x=footing.x-item.x, wing=great && Math.abs(x)>w*.3;
    entrancePost(ground,x,footing.rx,footing.ry*2,wing?-56:y,style);
    if(!wing) bracket(g,x,y-11,style,great?17:13);
  }
  if(great) {
    for(const side of [-1,1]){
      const fitting=[[70,-92],[107,-92],[111,-88],[106,-83],[92,-83],[87,-71],[75,-72],[76,-85]];
      polygon(g,style.wood[0],fitting.map(([x,z])=>[side*x,z]));
      detailLine(g,side*74,-89,side*105,-89,style.wood[3]);
      detailLine(g,side*91,-86,side*84,-77,style.metal[2]);
      g.save();
      g.translate(side*107,0);
      rail(g,-61,-38,38,style.wood,style.metal);
      for(const x of [-26,26]) bracket(g,x,-62,style,10);
      entranceRoof(g,100,-64,23,style);
      g.restore();
    }
  }
  rail(g,y-4,-span*.41,span*.41,style.wood,style.metal);
  for(const x of [-.32,-.23,-.15,.15,.23,.32]){
    bracket(g,x*span,y-11,style,great?8:6);
  }
  entranceRoof(g,span,y-9,great?36:22,style,!great);
  if(great) {
    polygon(g,style.wood[0],[[-64,y-39],[-51,y-54],[51,y-54],[64,y-39]]);
    pixel(g,-55,y-48,110,7,style.wood[2]);
    for(let x=-47;x<48;x+=12){
      pixel(g,x,y-48,6,8,style.wood[1]);
      pixel(g,x+1,y-47,1,6,style.metal[2]);
    }
    entranceRoof(g,147,y-51,15,style,true);
  }
  if(!great) {
    // A second roof and carved frieze sit above the existing gate opening.
    polygon(g,style.wood[0],[[-50,y-26],[-44,y-55],[44,y-55],[50,y-26]]);
    rail(g,y-50,-47,47,style.wood,style.metal);
    for(let x=-36;x<=36;x+=12) {
      pixel(g,x-4,y-42,8,9,style.tiles[0]);
      polygon(g,style.metal[2],[[x,y-42],[x+3,y-38],[x,y-34],[x-3,y-38]]);
    }
    entranceRoof(g,120,y-50,22,style,true);
    for(const side of [-1,1]) {
      const x=side*59;
      pixel(ground,x-5,-50,10,27,style.wood[0]);
      pixel(ground,x-4,-49,8,25,style.metal[1]);
      pixel(ground,x-3,-47,6,21,style.enamel);
      for(let i=0;i<3;i++) {
        const py=-43+6*i;
        polygon(ground,style.metal[2],[[x,py-2],[x+2,py],[x,py+2],[x-2,py]]);
      }
    }
  }
  gateInscription(g,item.name,y+3,style);
  for(const side of [-1,1]) {
    const x=side*(great?64:45);
    pixel(g,x,y+5,1,10,style.metal[2]);
    warmLantern(g,x,y+20,great?1.02:.89);
  }
  const composite=image.getContext('2d');
  composite.drawImage(base,0,0);
  composite.drawImage(upper,0,0);
  return {image,w,h,anchor,entranceLayers:{base,upper}};
}
