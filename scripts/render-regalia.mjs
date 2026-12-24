// Rebuild with node scripts/render-regalia.mjs (Node 22+).
// Integer pixel art. Coordinates are inclusive. Never resample the finished sprites.
import {writeFileSync} from 'node:fs';
import {encodePng} from './pixel-png.mjs';

const palette=hex=>hex.split(' ').map(c=>parseInt(c,16));
const gilt=palette('3f1e26 823a1b c3762a f0b647 ffe798 fffff0');
const silver=palette('20223e 414970 7686a5 b3cddf e4feff ffffff');
const rose=palette('350f30 842550 c76762 ff9789 ffdaac fffff6');
const bronze=palette('332027 65372b a66a43 dd9c54 ffdd97 fffdda');

// Set, decoration tier, motif, textile and gemstone palettes, edging.
const sets=[
  ['ha',1,'leaf','351f22 623b2d 98593b ca8850 e7b675 ffeab9','08212a 11534a 139375 4ee290 a3ffb6 f6ffec',bronze],
  ['trung',2,'wind','102231 145056 288377 64c993 a8ecb1 edffda','0c2e37 166b69 1fc88d 59fcc4 b8ffed fffff5',gilt],
  ['thuong',3,'ice','141d40 1a3979 3465ab 589bd5 95e1ff e2fdff','141244 144cab 1bbdeb 51f6ff b1ffff ffffff',silver],
  ['cuc',4,'moon','210e36 492464 743893 a957c0 eb96ee ffd9ff','32092c 87124f df2275 ff63bb ffbae6 ffffea',gilt],
  ['suong-liep',1,'fur','141828 29354c 535d72 8a92a0 b9c9c5 f2f6e2','220f2b 85183a d74236 ff944f ffdf8c fffff2',silver],
  ['lien-vu',2,'lotus','0e2131 105361 0e798a 33b3ab 82ecce edffec','3f1b36 8a2454 dd4488 ff8ec4 ffdbe9 ffffe9',gilt],
  ['vong-trieu',2,'wave','16183b 213573 2363a2 2a9cbb 67dcd7 cfffe8','0e1a5a 2042ad 257bf1 4aeafa a0ffff ffffff',silver],
  ['tran-sa',3,'rock','281e29 433339 76504b b37b53 f5b96c ffe5a6','381529 8d3018 e9760c ffc02e fffe79 fffde2',gilt],
  ['bang-mach',3,'shard','0f1a3b 123461 155b8f 0d9fcb 63ebf4 e6ffff','141349 1463be 0bc2ec 14ffff adffff ffffff',silver],
  ['xich-lo',4,'flame','210e21 421528 7c192d c8302a ff6740 ffa254','4d1013 952000 ef4a06 ff8b00 fffe63 ffffea',gilt],
  ['bac-minh',4,'fin','0b1631 1b2968 1d49ab 1579ed 45c2ff d1fffb','091b38 0d55a4 01cbbb 36ffd4 c5fff5 ffffff',gilt],
  ['van-truc',2,'reed','112a29 275744 538446 8eca52 d1e77a fff4b4','102828 114c41 149349 26e274 88ffc4 effff7',gilt],
  ['tu-dien',3,'bolt','161637 2a2161 522eb2 8357f2 b690ff e5daff','0d1b44 293d98 168bd2 34ebff b0ffff ffffff',rose],
  ['loi-tieu',4,'thunder','0b0f2e 1b2466 2f45b8 4f7cf0 93c6ff eaf8ff','4a2606 a5610c f0a81e ffdc4c fff4a6 fffff2',silver,'huyen'],
  ['tang-kiem',4,'blade','101419 262d36 47525e 74828e abb8c1 ecf3f3','05211f 0b5750 14a28d 3ff0c8 a9ffe7 f5fffb',bronze,'huyen'],
  ['hon-nguyen',4,'origin','2b2150 5a4b8c 9a8cc8 cfc6ec f1ecff ffffff','5c3a0c b57a18 f2bb3c ffe07a fff5bd ffffff',gilt,'huyen'],
  ['nhat-luan',4,'sun','4a121a 941c22 d8421f f88726 ffcd57 fff3ae','6b1b07 dd5c09 ffab01 ffe62f ffffb0 ffffff',gilt]
];

const ink=0x0e0d20;
const white=0xfffdf2;
const sq=x=>x*x;
// Ngọc của bộ Hỗn Nguyên lần lượt theo Kim, Mộc, Thủy, Hỏa, Thổ.
const fiveStones=['4a3208 9c6c10 e8b82c ffdf66 fff3b0 fffff0','06301c 0d6a38 1fb65c 5ce08a b4ffcb f4fff6','0a2050 1450a8 2a8cec 62c4ff b8ecff f4fdff',
  '48100c 9c2214 ec4a2c ff8258 ffc8a4 fff6ee','3a2410 74481c b87a34 e0a860 f7d9a4 fffaf0'].map(palette);
function render([,tier,mode,cloth,stone,metal,rank],slot) {
  const c=palette(cloth),j=palette(stone),m=metal;
  const pixels=new Array(4096);
  const ice=mode==='ice'||mode==='shard'||mode==='blade';
  const solar=mode==='sun';
  const body=solar?silver:c;
  let ox=0,oy=0,dir=1,tilt=0;
  function space(x,y,fn,lean=0) {
    ox=x;oy=y;tilt=lean;
    fn();
    ox=oy=tilt=0;
  }
  function both(fn) {
    fn();
    dir=-1;
    fn();
    dir=1;
  }
  function dot(x,y,color) {
    const u=Math.round(ox+x*dir+tilt*y),v=Math.round(oy+y);
    if(u<0||u>63||v<0||v>63) return;
    pixels[v*64+u]=typeof color==='function'?color(x,y):color;
  }
  function line(col,...points) {
    for(let i=2;i<points.length;i+=2){
      const x=points[i-2],y=points[i-1],dx=points[i]-x,dy=points[i+1]-y;
      const n=Math.max(1,Math.abs(dx),Math.abs(dy));
      for(let k=0;k<=n;k++)dot(Math.round(x+dx*k/n),Math.round(y+dy*k/n),col);
    }
  }
  function poly(col,edge,...p) {
    const ys=p.filter((_,i)=>i%2);
    for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
      const hits=[];
      for(let i=0,l=p.length-2;i<p.length;l=i,i+=2){
        if((p[i+1]>y)!==(p[l+1]>y))hits.push(p[i]+(p[l]-p[i])*(y-p[i+1])/(p[l+1]-p[i+1]));
      }
      hits.sort((a,b)=>a-b);
      for(let i=0;i<hits.length;i+=2){
        for(let x=Math.ceil(hits[i]);x<=hits[i+1];x++)dot(x,y,col);
      }
    }
    line(edge??col,...p,p[0],p[1]);
  }
  function oval(x,y,w,h,col) {
    for(let u=-w;u<=w;u++)for(let v=-h;v<=h;v++){
      if(sq(u/w)+sq(v/h)<=1.05)dot(x+u,y+v,col);
    }
  }
  const shine=(p,x,w)=>(u,v)=>p[Math.max(0,Math.round(4.6-4.5*Math.abs(dir*(u-x)/w+.25)))];
  let stones=0;
  function jewel(x,y,w,h,p=mode==='origin'&&w<5?fiveStones[stones++%5]:j){
    for(let v=-h;v<=h;v++){
      const r=Math.round(w*Math.min(1,1.48*(1-Math.abs(v)/h)));
      for(let u=-r;u<=r;u++){
        const a=u*dir/w,b=v/h;
        const shade= Math.abs(u)===r ? (b<-.3?m[5]:b<.45?m[3]:m[1])
          : Math.abs(u)===r-1&&w>4?p[0]
          : b<-.5 ? p[4] : a<-.45?p[3]:a>.4?p[1]: b>.54?p[4]:b<0?p[3]:p[2];
        dot(x+u,y+v,shade);
      }
    }
    dot(x-1*dir,y-Math.floor(h/3),white);
  }
  function spark(x,y,k=2) {
    line(j[4],x-k,y,x+k,y);
    line(j[3],x,y-k-1,x,y+k+1);
    line(white,x,y-1,x,y+1);
  }

  // Hand-cut profiles for embroidery, crown teeth, feathers and fins.
  const profiles={
    leaf:[0,0,1,-4,8,-6,5,-1],
    wind:[0,0,2,-3,9,-6,5,-2,8,-2,3,1],
    ice:[0,0,0,-7,2,-4,7,-8,5,-2,7,-3,4,1],
    moon:[0,0,1,-4,4,-7,3,-3,4,-2,9,-5,7,-1,4,1],
    fur:[0,1,-1,-3,1,-5,2,-3,5,-6,5,-3,9,-3,7,-1,8,2,4,0],
    lotus:[0,1,0,-6,2,-4,6,-7,5,-3,9,-2,6,1],
    wave:[0,0,2,-4,6,-6,9,-4,6,-4,4,-2,8,-2,4,1],
    rock:[0,0,0,-6,4,-5,8,-6,8,-2,4,2],
    shard:[0,0,1,-8,3,-4,8,-9,5,-2,9,-4,6,1],
    flame:[0,1,1,-5,3,-8,3,-4,7,-9,6,-3,10,-6,6,1],
    fin:[0,1,0,-7,3,-4,9,-8,6,-3,9,-3,6,0],
    reed:[0,1,0,-7,2,-3,7,-7,4,-2,9,-1,3,1],
    bolt:[-1,0,2,-6,3,-4,9,-9,6,-3,9,-4,3,1],
    sun:[0,1,0,-8,3,-4,8,-9,7,-3,10,-3,5,1],
    thunder:[-1,1,1,-6,0,-6,5,-11,4,-6,10,-10,6,-4,10,-5,3,1],
    blade:[0,1,1,-6,3,-6,4,-12,6,-6,8,-5,6,-3,5,1],
    origin:[0,1,-1,-5,2,-9,6,-9,8,-6,6,-4,5,-6,3,-5,3,-3,7,-1,4,1]
  };
  function plume(x,y) {
    const p=mode==='fur'?silver:tier>2?j:c;
    const coords=profiles[mode].map((v,i)=>v+(i%2?y:x));
    poly((u,v)=>p[Math.min(5,Math.max(0,Math.floor((y-v)*.75)))],tier>2?m[2]:c[1],...coords);
    line(p[4],x+1,y-1,x+4,y-3);
    dot(x+2,y-2,white);
  }
  function armor(){
    space(31,0,()=>{
      const skirt=mode==='fur'||mode==='rock'?49:tier===4?58:54;
      const width=15+tier*2;
      poly(shine(body,0,17),ink,-7,27,7,27,14,55,0,60,-14,55);
      both(()=>{
        poly(body[1],ink,0,11,13,10,23,17,29,36,19,42,11,28,4,31);
        poly(body[3],body[0],11,12,19,14,27,33,18,38,12,26);
        poly(body[2],null,14,16,20,26,19,35,14,25);
        line(body[4],17,17,21,24,24,31);
        line(body[0],13,18,17,25,15,24,18,31);
        poly(c[1],m[3],16,32,26,28,29,36,19,41);
        line(m[4],18,35,21,35,22,32,27,31);
        if(tier>=3)jewel(23,35,2,3);
        // Flared robe panels, shadowed folds and a pierced hem.
        poly(body[2],ink,1,29,10,28,14,39,width,skirt-4,10,skirt+2,1,56);
        poly(body[3],null,2,31,6,31,10,44,8,52,4,53);
        poly(body[1],null,7,31,12,40,width-4,skirt-5,12,skirt-2);
        line(body[4],10,32,14,42,width-1,skirt-5);
        line(m[3],2,32,3,55,10,skirt, width-1,skirt-5);
        line(m[4],4,53,8,skirt-2);
        if(tier>=2){
          line(m[3],6,51,7,45,11,49,14,48,12,45);
          dot(8,48,white);
        }
        if(tier>=3)plume(width-9,skirt-5);
      });
      poly(shine(body,0,13),ink,-8,30,-15,12,-5,5,5,5,15,12,8,30);
      both(()=>{
        if(tier===4){
          poly(body[1],m[2],12,10,18,9,27,4,25,14,17,22);
          line(m[4],17,17,24,12,26,6);
          line(j[3],19,13,24,9);
          plume(19,20);
        }else if(mode==='fur'){
          poly(silver[3],silver[1],10,9,17,7,23,10,26,17,23,15,24,20,20,17,18,21);
          line(silver[5],20,10,23,13);
        }else if(ice||mode==='bolt'){
          plume(19,16);
        }
        plume(15,tier>=3?12:14);
        poly(c[1],ink,10,10,15,9,22,14,16,20,12,18);
        line(m[3],11,10,15,10,21,14,16,18,13,17);
        line(m[5],13,11,16,11,18,13);
        if(tier>=2)jewel(16,14,3,4);
      });
      poly(c[0],m[3],-7,7,-4,4,5,4,7,7,0,19);
      line(body[3],-4,7,4,7);
      poly(body[4],m[1],-7,5,-10,10,5,26,9,24);
      poly(body[1],m[3],7,5,10,10,-5,27,-10,25);
      line(m[5],7,7,-7,25);
      poly(shine(c,0,13),ink,-10,25,10,25,10,31,-10,31);
      both(()=>{
        line(m[3],0,28,10,26);
        line(m[2],0,30,10,30);
        if(tier>=3)line(j[3],8,31,10,36,9,42,12,40);
      });
      poly(c[0],m[2],-4,31,4,31,3,43,0,47,-3,43);
      line(m[4],0,33,0,40);
      jewel(0,28,5,5);
      jewel(0,42,2,3);
      if(mode==='fur'){
        both(()=>line(silver[4],6,6,9,8,11,8,9,11,7,11,8,14,4,16,5,19));
      }
      if(tier>=3){
        both(()=>{
          line(m[4],6,29,8,32,15,36,20,36,23,33);
          jewel(20,38,2,4);
          if(tier===4){
            line(c[3],21,39,25,45,24,50,28,46);
            line(j[3],21,41,23,46);
          }
        });
        if(tier===4)spark(17,11);
      }
    });
  }

  function bracers(){
    for(const [x,y] of [[45,8],[26,16]])space(x,y,()=>{
      poly(shine(body,0,14),ink,-12,3,10,3,8,29,10,36,6,41,-5,41,-12,37,-9,27);
      for(const z of [6,11,16,21,26,31,36]){
        line(body[0],-9,z,0,z+3,8,z);
        line(body[4],-8,z+1,-2,z+3);
      }
      both(()=>{
        if(tier>=2||mode==='fur')plume(4,5);
        if(tier>=3)plume(6,15);
        poly(shine(m,0,13),ink,0,1,12,0,11,6,0,12);
        line(m[5],0,3,10,1);
        line(c[0],0,7,10,3);
        line(j[3],2,8,9,5);
        poly(c[0],m[3],1,8,8,6,6,21,0,31);
        line(c[3],6,9,5,17,2,21);
        line(m[3],8,13,9,16,4,24,7,23);
      });
      poly(shine(m,0,12),ink,-10,29,0,32,10,29,11,35,0,39,-11,35);
      line(c[0],-9,32,0,35,9,32);
      line(m[5],-8,31,-2,33);
      jewel(0,15,5,9);
      jewel(0,35,3,4);
      if(tier>2)spark(-3,11);
    },-.24);
  }

  function boots(){
    for(const [x,y] of [[45,7],[30,19]])space(x,y,()=>{
      poly(shine(body,0,14),ink,-9,2,10,1,6,18,8,26,7,33,-4,36,-12,40,-22,40,-27,35,-26,30,-20,30,-10,24,-7,18);
      poly(body[2],null,-18,31,-9,22,-2,26,2,31,-7,36,-23,36);
      line(body[4],-22,32,-16,31,-10,27,-6,28);
      poly(c[0],ink,-26,34,-20,37,-13,37,7,30,7,35,-10,41,-22,41,-27,37);
      line(m[3],-26,36,-21,39,-14,39,6,33);
      line(m[5],-21,39,-17,39);
      line(m[2],-25,31,-20,34,-13,32,-12,35);
      line(m[4],-25,31,-23,33,-20,33,-17,31);
      line(c[1],-6,6,3,11,-6,14,4,18,-4,21);
      line(c[4],-6,11,-2,13,-5,15);
      if(tier>=2||mode==='fur')plume(4,4);
      poly(c[0],ink,-10,1,11,-1,9,6,-4,10,-10,6);
      line(m[3],-10,1,-4,4,10,0);
      line(m[5],-9,1,-4,3,4,1);
      line(m[2],-8,6,-4,8,8,5);
      jewel(-4,6,3,4);
      poly(c[0],m[3],-9,20,-2,23,6,17,6,22,-4,29,-10,24);
      line(m[5],-9,21,-4,24);
      if(tier>=3){
        plume(4,21);
        line(m[3],-23,30,-26,26,-26,31,-23,33);
        dot(-25,29,j[4]);
      }
      if(tier===4)plume(6,14);
      jewel(-6,23,4,5);
      if(tier>=3)spark(-7,21);
    });
  }

  function ring(){
    space(34,34,()=>{
      const p=tier===1?m:c;
      // A swept band. The face and the inside wall catch opposite highlights.
      for(let y=-25;y<=25;y++)for(let x=-26;x<=26;x++){
        const u=(x-y)*.707,v=(x+y)*.707;
        const outer=Math.hypot(u/20,v/27),inner=Math.hypot(u/13,(v-4)/17);
        if(outer>1.015||inner<1)continue;
        let color=p[2];
        if(outer>.965||inner<1.065)color=ink;
        else if(outer>.91||inner<1.14)color=m[v>0?2:4];
        else if(v<0)color=p[1];
        else if(v<10)color=p[4];
        else if(v<17)color=p[3];
        else color=p[1];
        if(v>2&&v<5)color=m[5];
        if(outer>.83&&outer<.88)color=m[3];
        if(v>15&&outer<.8)color=m[4];
        dot(x,y,color);
      }
      line(m[4],-15,-2,-17,4,-14,9);
      line(m[4],-2,-15,4,-17,9,-14);
      jewel(7,-14,3,4);
      jewel(-15,6,3,4);
    });
    space(20,19,()=>{
      both(()=>{
        if(tier===4){
          poly(c[2],m[3],6,-4,9,-13,12,-8,17,-10,14,-2,5,4);
          line(j[3],7,1,11,-3,15,-8);
          line(m[5],8,-6,9,-11);
          plume(10,2);
        }
        if(mode==='fur'||mode==='lotus'||mode==='wave'||tier===3)plume(9,0);
        plume(6,0);
        if(tier>2)plume(8,7);
      });
      oval(0,0,11,12,ink);
      oval(0,0,10,11,shine(m,0,12));
      oval(0,0,8,9,c[0]);
      jewel(0,0,5+tier,6+tier);
      if(mode==='moon'){
        oval(0,0,6,6,j[4]);
        oval(2,-2,5,5,j[1]);
        spark(2,-2,1);
      }else if(solar){
        oval(0,0,5,5,j[3]);
        oval(0,0,3,3,white);
      }
      both(()=>{
        line(m[4],4,8,7,6,8,2);
        dot(7,5,white);
      });
      spark(-3,-5,tier===4?4:2);
      if(tier>=3)spark(25,26,2);
    });
  }

  function pendant(){
    space(31,0,()=>{
      both(()=>{
        line(ink,0,2,4,4,6,8,5,11,0,17);
        line(c[4],0,3,3,4,5,8,4,11,0,16);
        line(c[2],0,4,3,6,4,9,0,15);
        const len=50+tier;
        line(m[2],9,32,12,40,17,43,17,len);
        line(m[4],10,32,13,40,17,42);
        jewel(17,45,2,3);
        line(c[3],17,48,16,len);
        if(tier>=3)jewel(17,len,2,4);
      });
      poly(c[2],ink,0,43,5,56,2,54,0,60,-2,55,-5,57);
      line(c[4],0,45,-2,53);
      line(j[3],0,49,0,57);
      jewel(0,46,3,4);
      oval(0,29,15,16,ink);
      oval(0,29,14,15,shine(m,0,17));
      oval(0,29,12,13,shine(c,0,18));
      oval(0,29,10,11,c[0]);
      both(()=>{
        if(tier===4){
          plume(15,19);
          line(m[3],15,21,22,19,25,17,22,24,17,27);
        }
        plume(10,24);
        if(tier>=3)plume(12,32);
        line(m[4],1,39,8,35,10,30,8,26);
        line(c[4],4,41,9,37,11,34);
        jewel(13,28,3,4);
      });
      jewel(0,14,4,5);
      if(mode==='moon'){
        oval(0,29,9,9,j[3]);
        oval(3,26,8,8,c[0]);
        spark(3,25,3);
      }else if(solar){
        oval(0,29,8,8,c[3]);
        oval(0,29,6,6,j[4]);
        oval(0,29,4,4,white);
      }else if(mode==='lotus'||mode==='reed'||mode==='leaf'){
        both(()=>{
          poly(j[2],j[4],0,37,2,29,9,24,7,32);
          line(j[1],0,36,6,29);
        });
        jewel(0,28,4,8);
      }else if(mode==='bolt'||mode==='thunder'){
        poly(j[3],j[4],6,19,-7,30,0,30,-5,39,8,27,1,27);
        if(mode==='thunder') line(white,4,21,-4,29,2,29,-2,36);
      }else if(mode==='blade'){
        // Thanh kiếm cắm ngược giữa ngọc bội.
        poly(c[4],ink,0,40,-3,36,-3,24,3,24,3,36);
        line(white,-1,25,-1,36);line(j[3],1,26,1,35);
        poly(m[3],m[4],-7,22,7,22,7,24,-7,24);
        line(m[2],0,17,0,21);
      }else if(mode==='origin'){
        oval(0,29,9,10,c[4]);
        for(let i=0;i<5;i++){
          const a=i*Math.PI*.4-Math.PI/2;
          oval(Math.round(7*Math.cos(a)),Math.round(29+7*Math.sin(a)),2,2,fiveStones[i][3]);
          dot(Math.round(7*Math.cos(a)),Math.round(28+7*Math.sin(a)),white);
        }
        oval(0,29,4,4,j[3]);oval(0,29,2,2,white);
      }else{
        jewel(0,29,6+tier%3,10);
        if(tier>=2)spark(-3,24);
      }
    });
  }

  ({armor,bracers,boots,ring,pendant})[slot]();
  // Đồ Huyền cấp có viền linh quang quanh món đồ và vài hạt sáng bay ở góc.
  if(rank==='huyen'){
    const filled=pixels.map(Boolean),at=(x,y)=>x>=0&&y>=0&&x<64&&y<64&&filled[y*64+x];
    for(let y=0;y<64;y++)for(let x=0;x<64;x++){
      if(at(x,y))continue;
      let near=3;
      for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++)if(at(x+u,y+v))near=Math.min(near,Math.max(Math.abs(u),Math.abs(v)));
      if(near===1)pixels[y*64+x]=ink;
      else if(near===2)pixels[y*64+x]=(mode==='origin'?fiveStones[Math.floor((Math.atan2(y-32,x-32)/Math.PI+1)*2.5)%5]:j)[y<22?2:1];
    }
    for(const [x,y] of [[5,7],[58,11],[7,55],[57,57]])if(!at(x,y)){space(x,y,()=>spark(0,0,1));}
  }
  const rgba=Buffer.alloc(64*64*4);
  for(let i=0;i<4096;i++){
    const color=pixels[i]??([1,-1,64,-64].some(d=>pixels[i+d])?ink:0);
    if(color)rgba.writeUInt32BE(color*256+255,i*4);
  }
  return encodePng(64,64,rgba);
}

// Truyền thêm tên bộ để chỉ vẽ lại vài bộ: node scripts/render-regalia.mjs loi-tieu
const only=process.argv.slice(2);
for(const set of sets){
  if(only.length&&!only.includes(set[0]))continue;
  for(const slot of ['armor','bracers','boots','ring','pendant']){
    const path=new URL('../assets/ui/equipment/'+(set[6]??'hoang')+'-'+set[0]+'-'+slot+'.png',import.meta.url);
    writeFileSync(path,render(set,slot));
  }
}
