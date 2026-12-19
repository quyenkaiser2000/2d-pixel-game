// Rebuild the orbit and inventory sprites with node scripts/render-artifacts.mjs.
import {mkdirSync, writeFileSync} from 'node:fs';
import {encodePng} from './pixel-png.mjs';

const palette=s=>s.split(' ').map(c=>parseInt(c,16));
const gold=palette('4b1f20 8b3b19 d47a22 ffb836 ffe59a fffff3');
const jade=palette('00283e 015b57 03996f 19deb1 7cfec1 eaffdd');
const cyan=palette('082640 0a596f 048eaf 2ad9f8 9bfaff ffffff');
const red=palette('360f29 80112a c7242e fc4c26 ff9351 ffcaa0');
const ice=palette('111c53 2543a1 177efd 34cdff 96f9ff f4fcff');
const silver=palette('151b45 343c87 618cda a1daff e0f6ff ffffff');
const violet=palette('220f49 4e1c89 8430d4 b658fc e39dff fff4fd');
const blue=palette('090d2a 111348 122284 1548c9 2d8fff 9ce6ff');
const ink=0x0c0a20, white=0xfffdeb;
const pixels=new Array(4096);
let reflected=false;
function both(fn) {
  fn();
  reflected=true;
  fn();
  reflected=false;
}
function dot(x,y,c) {
  x=Math.round(x);
  y=Math.round(y);
  if(reflected) x=63-x;
  if(x>=0&&x<=63&&y>=0&&y<=63) pixels[x+y*64]=typeof c==='function'?c(x,y):c;
}
function line(c,...p) {
  for(let i=2;i<p.length;i+=2) {
    const dx=p[i]-p[i-2],dy=p[i+1]-p[i-1],n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))));
    for(let t=0;t<=n;t++) dot(p[i-2]+dx*t/n,p[i-1]+dy*t/n,c);
  }
}
function poly(c,edge,...p) {
  const ys=p.filter((_,i)=>i%2);
  for(let y=Math.min(...ys);y<=Math.max(...ys);y++) {
    const hits=[];
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2) {
      if((p[i+1]>y)!==(p[j+1]>y)) hits.push(p[i]+(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1]));
    }
    hits.sort((a,b)=>a-b);
    for(let i=0;i<hits.length;i+=2) for(let x=Math.ceil(hits[i]);x<=hits[i+1];x++) dot(x,y,c);
  }
  line(edge??c,...p,p[0],p[1]);
}
function oval(x,y,a,b,c) {
  for(let j=Math.ceil(y-b);j<=y+b;j++) for(let i=Math.ceil(x-a);i<=x+a;i++) {
    if(((j-y)/b)**2+((i-x)/a)**2<=1) dot(i,j,c);
  }
}
const band=(p,x,r)=>(u)=>p[Math.max(0,Math.round(4.5-4*Math.abs((u-x)/r+.26)))];
function gem(x,y,r,p) {
  for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++) {
    const d=Math.abs(i)+Math.abs(j);
    if(d>r) continue;
    const a=reflected?-i:i;
    dot(x+i,y+j,d===r?gold[a+j<0?4:2]:d===r-1?p[0]:j<0?p[4]:a<0?p[3]:j===0?p[2]:p[1]);
  }
  dot(x,y-1,white);
}
function flare(x,y,r,p=gold) {
  line(p[3],x-r,y,x+r,y);
  line(p[3],x,y-r-1,x,y+r+1);
  line(white,x-1,y,x+1,y);
  line(white,x,y-r+1,x,y+r-1);
}
function cord(x,y,p) {
  line(gold[0],x-1,y,x-1,y+6,x+1,y+6,x+1,y);
  line(gold[3],x,y,x,y+6);
  poly(p[2],p[0],x,y+4,x+2,y+8,x+1,y+12,x-2,y+11,x-1,y+9,x-2,y+7);
  line(p[4],x-1,y+6,x-1,y+10);
  line(gold[4],x-1,y+5,x+1,y+5);
}

function lotus(){
  // Fluted chalice and pedestal.
  oval(31.5,53,17,4,gold[0]);
  oval(31.5,52,16,3,band(gold,32,17));
  poly(band(gold,32,11),gold[0],19,41,44,41,38,49,44,52,19,52,25,49);
  oval(31.5,47,10,3,gold[1]);
  line(gold[3],22,47,41,47);
  line(gold[2],17,53,46,53);
  line(gold[4],21,54,42,54);
  line(white,24,54,31,54);
  both(()=>{
    poly(gold[2],gold[0],31,48,18,46,11,41,10,36,31,39);
    line(gold[4],11,37,13,41,23,45,30,44);
    poly(jade[1],jade[0],31,42,20,40,11,31,13,13,23,21,26,29);
    poly(jade[3],null,16,19,21,23,29,39,17,31);
    line(jade[5],13,14,18,21,22,30);
  });
  // Taller central petal, faceted sides.
  poly(jade[3],jade[0],21,30,25,16,32,6,39,18,42,30,31,41);
  poly(jade[2],null,32,8,37,18,40,29,32,36);
  poly(jade[4],null,32,8,31,28,26,20);
  line(jade[5],22,29,26,17,32,7,37,16);
  line(jade[1],31,31,32,16);
  both(()=>{
    poly(jade[2],jade[0],30,42,21,42,12,38,5,27,3,23,16,25,25,30);
    poly(jade[3],null,5,25,17,28,25,36,15,34);
    line(jade[5],4,24,16,26,24,31);
    line(jade[1],8,29,21,38,26,39);
    poly(jade[3],jade[0],31,44,23,41,18,30,19,20,29,26,32,35);
    poly(jade[4],null,20,23,26,28,30,40,24,33);
    line(jade[5],19,21,25,26,28,30);
    line(jade[1],19,26,22,35,27,41);
    line(gold[4],12,39,21,42,28,41);
  });
  poly(jade[3],jade[0],32,44,26,36,27,30,32,23,37,30,37,36);
  poly(jade[5],null,32,25,32,36,28,32);
  gem(32,43,6,jade);
  line(gold[4],32,17,32,28);
  flare(32,22,3);
  flare(15,18,2,jade);flare(46,28,3,jade);
}

function bell(){
  // Hanging cord, brocade loop, and bronze shell.
  both(()=>{
    poly(red[2],red[0],31,4,21,4,18,8,19,12,29,15,31,11,24,10,23,8,30,9);
    line(red[4],21,5,26,5,29,7);
    poly(red[3],red[0],28,12,21,19,10,18,5,24,7,16,13,13,21,15,28,9);
    line(red[4],7,20,11,15,21,16);
    cord(8,23,red);
  });
  gem(32,8,6,cyan);
  oval(31.5,17,10,6,gold[0]);
  oval(31.5,17,9,5,band(gold,31,10));
  oval(31.5,52,6,7,gold[0]);
  oval(31.5,52,5,6,band(gold,32,6));
  poly(band(gold,32,25),gold[0],23,16,40,16,46,22,48,37,55,47,55,51,8,51,8,47,15,37,17,22);
  oval(31.5,50,24,5,gold[0]);
  oval(31.5,49,23,4,band(gold,31,23));
  oval(31.5,51,20,2,ink);
  both(()=>{
    line(gold[1],17,24,20,26,31,27);
    line(gold[4],17,23,22,25,31,26);
    line(gold[0],12,44,21,42,31,44);
    line(gold[4],12,45,21,43,31,45);
    line(gold[1],19,28,16,41);
    line(gold[4],20,28,17,41);
    for(let i=0;i<3;i++) {
      oval(21+i*4,21,1.8,1.8,gold[1]);
      dot(21+i*4,20,gold[5]);
    }
    line(gold[0],24,17,24,15,27,14);
  });
  poly(cyan[0],gold[1],32,21,43,31,42,39,32,49,21,39,20,31);
  line(gold[4],21,33,32,22,42,32,42,38,32,48,22,38);
  line(cyan[3],27,32,32,27,37,32,32,37,27,32);
  line(cyan[4],27,36,32,41,37,36);
  line(white,32,29,32,43);
  line(cyan[4],25,34,39,34);
  both(()=>{
    line(gold[0],10,48,14,47,19,48,22,46,24,47);
    line(gold[4],10,49,14,48,19,49,22,47);
    line(gold[1],21,36,19,39,22,40);
  });
  flare(20,22,2);flare(45,43,2);
}

function gourd(){
  // Wind-blown silk tied around the waist.
  poly(gold[1],gold[0],38,30,46,25,52,17,58,17,55,28,47,33,43,33);
  poly(red[0],null,43,30,51,23,54,21,52,26,47,30);
  line(gold[4],43,28,50,21,53,18,57,18,54,26);
  poly(gold[2],gold[0],29,32,17,23,8,22,3,15,5,26,15,31,26,32);
  line(gold[4],4,19,8,24,17,25,25,31);
  poly(gold[2],gold[0],31,32,13,33,6,41,9,52,10,46,16,42,13,41,18,37,29,39);
  line(gold[4],9,45,8,41,14,35,24,34);
  poly(gold[2],gold[0],30,32,45,38,50,47,58,48,61,54,60,43,51,40,46,31);
  line(gold[4],47,33,51,41,59,44);
  cord(51,31,red);
  function lacquer(x,y,a,b){
    oval(x,y,a,b,red[0]);
    oval(x,y,a-1,b-1,(u,v)=>{
      const d=Math.hypot((u-x)/a,(v-y)/b),shine=Math.hypot((u-x)/a+.37,(v-y)/b+.43);
      return shine<.17?red[5]:shine<.29?red[4]:d>.8&&u>x&&v>y?red[2]:shine<.83?red[3]:shine<1.15?red[2]:red[1];
    });
    line(white,x-5,y-4,x-4,y-5,x-3,y-5);
  }
  lacquer(38,21,11,11);lacquer(29,44,16,16);
  poly(band(gold,41,8),gold[0],36,10,39,4,47,7,43,14,40,16,36,14);
  line(gold[4],35,11,43,15,47,15);
  line(gold[4],38,6,45,9);
  line(gold[0],35,10,45,14);
  line(white,35,11,41,14);
  line(gold[2],41,27,45,25,46,22,44,21,43,23);
  line(gold[4],42,26,44,25);
  line(gold[2],16,44,17,47,20,47,20,44,19,44);
  line(gold[4],18,47,20,46);
  line(red[0],23,30,32,28,40,31,45,36);
  poly(gold[2],gold[0],23,29,32,27,42,30,44,34,40,36,31,32,21,34);
  line(gold[4],23,30,33,28,41,31);
  gem(34,31,5,jade);
  line(gold[2],14,48,17,53,24,56,32,57,40,53,43,49);
  line(gold[3],39,40,37,37,33,37,31,40,33,43,36,41);
  poly(gold[2],gold[0],21,43,32,37,37,47,26,53);
  poly(red[1],gold[4],23,43,31,39,35,47,27,51);
  line(gold[4],26,44,31,42,32,46,29,48,28,45,30,45);
  line(white,28,41,31,48);
  flare(23,32,2);flare(35,17,2,red);
}

function mirror(){
  cord(32,48,ice);
  both(()=>{
    poly(silver[2],silver[0],26,20,11,13,6,12,10,23,4,19,7,30,14,35,7,36,13,41,19,41);
    line(silver[5],7,13,14,18,20,24);
    line(ice[4],5,21,10,28,15,29,18,32);
    poly(ice[3],silver[0],16,37,14,47,27,41);
    line(silver[4],21,16,16,10,22,11,26,15,28,10);
  });
  const x=31.5,y=29;
  for(const [r,c] of [[22,ink],[21,band(silver,x,24)],[19,silver[0]],[18,band(gold,x,18)],[17,ice[0]]]) oval(x,y,r,r,c);
  oval(x,y,15.8,15.8,(u,v)=>{
    const d=Math.hypot(u-x,v-y), k=(u+v)*.5;
    if(d>14) return v<25?ice[5]:ice[3];
    if(k<25||k>34&&k<36)return ice[3];
    return d<7?ice[5]:d<11?ice[3]:k>35?ice[2]:ice[1];
  });
  both(()=>{
    line(ice[4],31,11,27,7,26,12,20,9,24,16);
    gem(12,29,4,ice);
    gem(19,44,3,ice);
    gem(18,15,3,ice);
  });
  both(()=>{
    line(gold[4],15,19,19,18,19,14,25,11);
    line(ice[4],8,36,12,38,16,45);
    line(white,15,24,17,21);
  });
  gem(32,10,7,ice);gem(32,48,6,ice);
  poly(ice[2],ice[4],32,15,35,26,44,29,35,32,32,42,29,32,19,29,29,26);
  gem(32,29,6,ice);
  flare(32,29,4,cyan);
  flare(45,21,3,ice);
  line(ice[5],20,31,23,36,28,40);
}

function seal(){
  // Raised gold guardian mask, curling thunder horns and a four-sided jade seal.
  poly(violet[1],ink,8,33,32,24,55,33,55,51,32,60,8,51);
  poly(violet[2],gold[1],9,34,31,41,31,58,9,50);
  poly(violet[4],gold[0],8,33,31,24,55,33,32,42);
  both(()=>{
    poly(gold[2],gold[0],6,47,31,55,31,60,6,52);
    line(gold[4],7,48,31,56);
    poly(gold[2],gold[0],6,31,31,39,31,44,6,36);
    line(gold[5],7,32,31,40);
    line(violet[4],10,38,10,47,15,48,15,42,21,44,21,48,18,47);
    line(violet[5],12,40,12,46,13,46);
    poly(gold[3],gold[0],17,32,9,25,14,26,6,17,6,7,13,15,20,17,24,23,19,8,27,13,31,7,31,30);
    poly(gold[1],null,16,19,21,24,13,21,18,28,15,27,18,31,26,29,23,23);
    line(gold[5],7,10,10,17,17,20,22,24);
    line(gold[4],11,26,19,29,14,25);
    poly(gold[2],gold[0],19,21,25,15,31,14,31,38,28,37,20,32,23,29,20,26);
    poly(violet[0],null,19,22,29,25,28,29,22,27);
    line(gold[5],18,20,28,24,31,19);
    line(violet[4],22,24,27,26,24,26);
    line(white,23,25,25,26);
    poly(gold[4],gold[1],24,30,29,31,26,36);
    line(gold[0],23,31,16,33,18,29);
    line(gold[5],24,30,17,32,19,28);
  });
  gem(32,16,6,violet);
  oval(31.5,32,5,3,gold[1]);
  line(gold[4],28,32,31,30,35,32);
  gem(32,46,10,violet);
  poly(cyan[5],cyan[4],34,37,27,47,32,46,29,54,36,43,31,44);
  line(gold[4],7,50,14,53,22,56);
  line(gold[3],56,50,48,53,41,56);
  line(violet[3],5,46,3,40,7,41,3,31,11,34);
  line(violet[5],4,43,6,40,4,33,8,34);
  line(violet[4],54,28,60,23,55,23,60,12);
  flare(50,20,2,violet);
}

function sphere(){
  const cx=31.5,cy=31.5;
  // Celestial armillary rings, in two passes so they occlude the orbit correctly.
  function ring(a,b,angle,front,p) {
    const ca=Math.cos(angle),sa=Math.sin(angle);
    for(let y=1;y<63;y++)for(let x=1;x<63;x++){
      const dx=x-cx,dy=y-cy;
      const u=dx*ca+dy*sa,v=-dx*sa+dy*ca;
      if((v>0)!==front)continue;
      const d=Math.hypot(u/a,v/b)-1;
      const dist=d/(Math.hypot(u/(a*a),v/(b*b))||1);
      if(Math.abs(dist)>2.4)continue;
      const shine=(u/a<-.25&&u/a>-.55)||(u/a>.62&&u/a<.75);
      dot(x,y,Math.abs(dist)>1.45?p[0]:dist>.25?p[2]:shine?p[5]:front?p[4]:p[3]);
    }
  }
  for(let i=0;i<12;i++){
    const t=i*Math.PI/6;
    const at=(r,d=0)=>[Math.round(cx+r*Math.cos(t+d)),Math.round(cy+r*Math.sin(t+d))];
    poly(gold[2],gold[0],...at(22,-.14),...at(i%3?27:30),...at(22,.14));
    line(gold[4],...at(24,-.09),...at(i%3?27:30));
  }
  ring(30,10,-.62,false,gold);
  ring(28,11,.72,false,silver);
  for(const [r,c] of [[24,ink],[23,band(gold,32,27)],[21,blue[0]],[20,band(gold,32,24)],[19,blue[1]]]) oval(cx,cy,r,r,c);
  oval(cx,cy,18,18,(x,y)=>{
    const d=Math.hypot(x-36,y-25);
    return d<12?blue[1]:d<18?blue[2]:d<23?blue[3]:blue[4];
  });
  // Crescent and radiant sun.
  for(let y=14;y<=47;y++)for(let x=13;x<=47;x++){
    const a=Math.hypot(x-30,y-29),b=Math.hypot(x-35,y-24);
    if(a<13&&b>10)dot(x,y,a>11?ice[2]:b<11?white:ice[4]);
  }
  oval(36,26,7,7,red[2]);
  oval(36,26,6,6,gold[3]);
  oval(35,25,4,4,gold[4]);
  for(const [x,y] of [[31,17],[38,17],[44,20],[46,26],[44,31],[28,22],[28,28]]) {
    line(gold[3],36+(x-36)*.75,26+(y-26)*.75,x,y);
  }
  flare(35,25,4);
  flare(24,22,2,cyan);
  ring(28,11,.72,true,silver);
  ring(30,10,-.62,true,gold);
  gem(31,10,5,red);
  gem(32,53,5,cyan);
  gem(9,32,4,ice);
  gem(54,31,4,red);
  flare(44,38,3);
  flare(16,46,2,ice);
}

function render(fn){
  pixels.fill(undefined);
  fn();
  const rgba=new Uint8Array(64*64*4);
  for(let i=0;i<pixels.length;i++) {
    const c=pixels[i]??([1,-1,64,-64].some(d=>pixels[i+d]!==undefined)?ink:undefined);
    if(c!==undefined) rgba.set([c>>16,(c>>8)&255,c&255,255],i*4);
  }
  return encodePng(64,64,rgba);
}

const output=new URL('../assets/ui/artifacts/',import.meta.url);
mkdirSync(output,{recursive:true});
const designs={'thanh-lien':lotus,'huyen-chung':bell,'xich-ho-lo':gourd,'bang-kinh':mirror,'loi-an':seal,'nhat-nguyet':sphere};
for(const [id,fn] of Object.entries(designs)) writeFileSync(new URL(id+'.png',output),render(fn));

// Thanh Phong Kiếm. The blade follows the rising diagonal so it also
// reads as a long, slender sword in the 32px equipment slot.
function windSword() {
  // Split silk streamers and pommel cord.
  poly(jade[2],jade[0],6,53,3,45,6,37,5,31,2,28,8,30,10,36,6,44);
  line(jade[4],4,45,8,35,7,32,4,29);
  poly(jade[3],jade[0],7,55,15,57,26,52,34,54,38,58,29,56,17,61,11,60);
  line(jade[5],10,57,16,58,26,53,32,54);
  line(cyan[2],17,61,27,57,33,58);
  // Wrapped grip.
  poly(jade[1],gold[0],4,55,20,39,24,43,8,59);
  for(let i=0;i<12;i+=3) {
    line(gold[3],7+i,52-i,11+i,56-i);
    line(jade[4],8+i,51-i,10+i,53-i);
  }
  gem(6,57,4,jade);
  // Two polished facets, white bevel and inset fuller.
  poly(cyan[2],cyan[0],16,39,48,7,61,2,56,15,24,47);
  poly(jade[4],null,17,39,49,8,60,3,21,42);
  line(white,18,39,49,8,60,3,54,13,24,43);
  line(cyan[4],24,45,55,14,59,5);
  poly(jade[1],null,20,40,46,16,55,8,47,18,23,43);
  line(jade[3],24,40,50,13);
  line(white,31,32,43,20);
  // Paired cloud wings curl around the jade heart.
  for (const flip of [false,true]) {
    const wing=(...xy)=>flip?xy.map((_,i)=>63-xy[i^1]):xy;
    poly(gold[2],gold[0],...wing(20,44,11,41,9,36,12,29,15,33,21,34,26,29,25,37));
    poly(gold[4],null,...wing(11,37,12,31,15,35,22,35,18,39,14,39));
    line(white,...wing(12,32,13,35,17,37,21,36));
    line(gold[1],...wing(12,36,14,39,18,40));
    poly(jade[2],gold[0],...wing(21,39,27,30,32,28,27,37));
    line(jade[5],...wing(23,37,29,31));
  }
  gem(21,42,7,jade);
  gem(29,34,3,cyan);
  flare(18,39,2);
  flare(45,12,3,cyan);
  flare(48,27,2,jade);
  flare(33,18,1,jade);
}
writeFileSync(new URL('thanh-phong-kiem.png',output),render(windSword));

// The side view is drawn on-axis so the blade stays straight at world scale.
function windSwordSide() {
  poly(jade[2],jade[0],3,32,6,36,13,38,19,44,12,41,5,40,2,36);
  line(jade[4],3,34,6,38,13,39,17,42);
  poly(jade[1],gold[0],4,30,19,30,19,34,4,34);
  for(let i=5;i<17;i+=3) {
    line(jade[4],i,31,i+2,31);
    line(gold[3],i,30,i+2,34);
  }
  gem(4,32,3,jade);
  poly(cyan[2],cyan[0],19,27,52,27,62,32,52,37,19,37);
  poly(jade[3],null,19,28,52,28,60,32,20,32);
  line(white,22,28,52,28,60,32,52,36,21,36);
  line(jade[5],26,29,51,29,56,31);
  line(cyan[4],24,35,52,35,56,33);
  poly(jade[1],null,21,30,44,31,57,32,44,33,21,34);
  line(jade[4],27,32,53,32);
  for (const s of [-1,1]) {
    const wing=(...coords)=>coords.map((n,i)=>i%2?32+s*n:n);
    poly(gold[2],gold[0],...wing(16,0,14,8,17,12,25,14,22,10,26,4,23,0));
    poly(gold[4],null,...wing(16,6,16,9,23,13,20,9,22,5));
    line(white,...wing(16,7,18,10,21,11));
    poly(jade[2],gold[0],...wing(20,1,24,7,32,8,27,4));
    line(jade[5],...wing(23,4,26,6,30,7));
  }
  gem(19,32,6,jade);
  gem(28,32,3,cyan);
  flare(17,29,2);
}
writeFileSync(new URL('../assets/effects/thanh-phong-kiem.png',import.meta.url),render(windSwordSide));
