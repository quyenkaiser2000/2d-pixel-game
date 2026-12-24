import {graphics} from '../../engine/graphics.js';

/* Hình chiêu của Vạn Niên Thụ Yêu: rễ gai trồi khỏi đất, lá xoáy, độc vụ. Mọi hình là ảnh điểm vẽ sẵn một lần rồi dùng lại. */
const tau=Math.PI*2, clamp=v=>Math.max(0,Math.min(1,v));
const noise=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v);};
const bark=['#1d1420','#3a2430','#5c3a38','#855a45','#b78a5c'], moss=['#1c4a35','#37824a','#7cc85e','#d6f59a'];
const venom=['#2a1640','#5b2c78','#8a4bb0','#9fdc6a','#e4ffab'];

function canvas(w,h,paint) {
  const image=document.createElement('canvas');
  image.width=w; image.height=h;
  const g=image.getContext('2d');
  paint((x,y,color)=>{ g.fillStyle=color; g.fillRect(Math.round(x),Math.round(y),1,1); },g);
  return image;
}

// Rễ cong thon dần, ngọn quặp, có gai và rêu. Sáng từ trên bên trái.
function root(seed) {
  const w=54,h=84,lean=(noise(seed,1)-.5)*30,hook=noise(seed,2)<.5?-1:1;
  const at=t=>[w/2+lean*t*t+hook*13*Math.sin(t*Math.PI*1.25)*t,h-3-(h-14)*t*(1.12-.12*t)];
  const thick=t=>(8.2-1.5*noise(seed,3))*(1-t)**.72+.7;
  return canvas(w,h,px=>{
    const body=new Map();
    for (let i=0;i<=220;i++) {
      const t=i/220,[x,y]=at(t),r=thick(t);
      for (let v=-Math.ceil(r)-1;v<=r+1;v++) for (let u=-Math.ceil(r)-1;u<=r+1;u++) {
        const d=Math.hypot(u,v); if (d>r+.9) continue;
        const key=Math.round(x+u)+','+Math.round(y+v), light=(-u*.8-v*.45)/r;
        const tone=d>r-.1?0:light>.55?4:light>.12?3:light>-.4?2:1;
        const old=body.get(key);
        if (old===undefined || old===0 && tone) body.set(key,(tone && Math.floor(t*17+u*.3)%5===0)?Math.max(1,tone-1):tone);
      }
    }
    for (const [key,tone] of body) { const [x,y]=key.split(',').map(Number); px(x,y,bark[tone]); }
    for (let i=1;i<6;i++) { // gai
      const t=.14+i*.13,[x,y]=at(t),r=thick(t),side=i%2?1:-1;
      for (let k=0;k<6;k++) for (let q=0;q<3-k/2;q++) px(x+side*(r+k),y-k*.7+q,k>4?'#f3e3b0':q?bark[1]:bark[4]);
    }
    for (let i=0;i<4;i++) { // rêu và lá non
      const t=.2+noise(seed,i+9)*.6,[x,y]=at(t);
      for (let k=0;k<9;k++) px(x-2+k%4,y+Math.floor(k/4),moss[(k+i)%4]);
    }
  });
}
const leaf=seed=>canvas(13,9,px=>{
  for (let x=0;x<13;x++) { const half=3.7*Math.sin(Math.PI*(x+.6)/13.2);
    for (let y=-4;y<=4;y++) if (Math.abs(y)<=half) px(x,4+y,Math.abs(y)>half-1?moss[0]:y===0?moss[3]:y<0?moss[2]:moss[1+seed%2]); }
});
const puff=seed=>canvas(46,38,px=>{
  const blobs=Array.from({length:6},(_,i)=>[13+noise(seed,i)*20,15+noise(seed,i+7)*11,6+noise(seed,i+13)*6]);
  for (let y=0;y<38;y++) for (let x=0;x<46;x++) {
    const d=Math.max(...blobs.map(([u,v,r])=>1-Math.hypot(x-u,(y-v)*1.15)/r));
    if (d<=0) continue;
    const top=Math.max(...blobs.map(([u,v,r])=>1-Math.hypot(x-u+2.5,(y-v+3.5)*1.15)/r));
    if (d<.16 && (x+y)%2) continue;
    px(x,y,top>.62?venom[4]:top>.4?venom[3]:top>.12?venom[2]:venom[1]);
  }
});
let art;
const sprites=()=>art??={roots:[1,2,3,4,5].map(root),leaves:[0,1].map(leaf),puffs:[1,2,3].map(puff)};

// Rễ trồi lên từ mặt đất: chỉ lộ phần đã nhô khỏi đất.
function sprout(g,[x,y],index,grow,scale) {
  if (grow<=0) return;
  const image=sprites().roots[index%5],h=Math.max(1,Math.round(image.height*grow)),w=image.width*scale;
  g.fillStyle='#1a1018a6';
  g.beginPath(); g.ellipse(x,y,13*scale,5*scale,0,0,tau); g.fill();
  g.drawImage(image,0,0,image.width,h,Math.round(x-w/2),Math.round(y-h*scale+3),w,h*scale);
  for (let i=0;i<4 && grow<1;i++) { // đất văng
    g.fillStyle=i%2?'#6d4a3a':'#2c1c22';
    const a=noise(index,i)*tau;
    g.fillRect(Math.round(x+Math.cos(a)*22*grow*scale),Math.round(y-26*Math.sin(grow*Math.PI)*noise(i,index)),3,3);
  }
}
const pop=t=>t<=0?0:t<1?1.12*Math.sin(t*Math.PI/2)-.12*t:1;

/* f: tiến độ vận chiêu 0-1. age: mili giây từ lúc ra đòn. point(u,v): điểm trên đất của vùng đánh. */
export function treeSpell(g,skill,{casting,f,age,zones,time,reduced}) {
  const {roots,leaves,puffs}=sprites();
  const life=skill.linger??620, end=casting?1:clamp((life-age)/220), few=reduced || !graphics.particles;
  const items=[];
  zones.forEach(({point},z)=>{
    const add=(at,draw)=>items.push({y:at[1],draw});
    if (skill.shape==='line') {
      const count=Math.max(3,Math.round(skill.reach/(skill.basic?27:34)));
      for (let i=0;i<count;i++) {
        const at=point((i+.75)/count*skill.reach,(noise(z,i)-.5)*skill.width*.9);
        const t=casting?clamp(f*1.5-.9-i/count*.4)*.2:pop((age-i*(skill.basic?16:22))/110);
        add(at,()=>sprout(g,at,z*3+i,Math.min(1,t)*(casting?1:end),skill.basic?.62:.8+.12*noise(i,z)));
      }
    } else if (skill.linger || skill.inner) {
      const inner=skill.inner??0, count=skill.inner?46:15;
      for (let i=0;i<count;i++) {
        const a=i*tau/count+noise(i,z), r=skill.inner?inner+16+(skill.reach-inner-34)*Math.sqrt(noise(i,z+3)):skill.reach*.82*Math.sqrt(noise(i,z+3));
        const at=point(r*Math.cos(a),r*Math.sin(a)), spread=skill.inner?clamp((age-(r-inner)*1.1)/140):clamp(age/130);
        const k=casting?.8*clamp(f*1.6-.7-noise(i,5)*.3):(1.15+.55*noise(i,8))*spread*end;
        if (k<=.02) continue;
        const bob=few?0:Math.sin(time/260+i)*3-(casting?0:age*.012);
        add(at,()=>{ const p=puffs[i%3],alpha=g.globalAlpha; g.globalAlpha=alpha*(casting?.45:.72);
          g.drawImage(p,Math.round(at[0]-p.width*k/2),Math.round(at[1]-p.height*k*.72+bob),p.width*k,p.height*k); g.globalAlpha=alpha; });
      }
    } else if (skill.scatter) {
      for (let i=0;i<4;i++) {
        const a=i*tau/4+z, r=i?skill.reach*.52:0, at=point(r*Math.cos(a),r*Math.sin(a));
        const t=casting?.18*clamp(f*3-2.1):pop((age-z*28-i*14)/120);
        add(at,()=>sprout(g,at,z+i*2,Math.min(1,t)*(casting?1:end),i?.62:1));
      }
    } else { // lá xoáy quanh thân cây
      const count=few?16:44;
      for (let i=0;i<count;i++) {
        const spin=time/(casting?340:150)+i*2.4, out=casting?.35+.35*noise(i,2)*f:.3+.7*clamp(age/330)*(.55+.45*noise(i,2));
        const r=skill.reach*out, at=point(r*Math.cos(spin),r*Math.sin(spin)), lift=8+noise(i,4)*(casting?46*f:34);
        const image=leaves[i%2], size=1.1+noise(i,6)*.9;
        add(at,()=>{ g.save(); g.translate(Math.round(at[0]),Math.round(at[1]-lift)); g.rotate(spin+1.7); g.globalAlpha*=(casting?f:end);
          g.drawImage(image,-6*size,-4*size,13*size,9*size); g.restore(); });
      }
    }
  });
  g.imageSmoothingEnabled=false;
  items.sort((a,b)=>a.y-b.y);
  for (const item of items) item.draw();
}
