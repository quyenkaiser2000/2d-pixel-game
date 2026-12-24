import {graphics} from '../engine/graphics.js';

/* Hình chiêu trồi từ đất hoặc rơi từ trời, dùng cho Vạn Kiếm Khôi (kiếm) và Hậu Thổ Thạch Quân (đá).
   Ảnh vẽ sẵn một lần rồi dùng lại. Vùng tính trúng vẫn do boss-spells.js kẻ theo máy chủ. */
const tau=Math.PI*2, clamp=v=>Math.max(0,Math.min(1,v));
const noise=(i,k)=>{ const v=Math.sin(i*127.1+k*311.7)*43758.5453; return v-Math.floor(v); };
const pop=t=>t<=0?0:t<1?1.14*Math.sin(t*Math.PI/2)-.14*t:1;

function canvas(w,h,color) {
  const image=document.createElement('canvas'), g=image.getContext('2d');
  image.width=w; image.height=h;
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) { const c=color(x,y); if (c) { g.fillStyle=c; g.fillRect(x,y,1,1); } }
  return image;
}
const steel=['#12202e','#33505f','#6f9dac','#b9e2e4','#f2fffb'], brass=['#4a3118','#b98a3e','#f3d98c'];
// Kiếm dựng đứng, mũi lên trên. Rơi từ trời thì lật ngược.
const blade=i=>canvas(17,84,(x,y)=>{
  const c=x-8, half=y<16?.6+y*.24:4.4-(i%2)*.7;
  if (y<62) {
    if (Math.abs(c)>half+.9) return;
    if (Math.abs(c)>half-.1) return steel[0];
    if (c===0) return steel[1];
    return c<0?(c<-half+1.4?steel[4]:steel[3]):(y*7+i*3)%23<2?steel[1]:steel[2];
  }
  if (y<67) return Math.abs(c)<8?brass[y===62?2:y===66?0:1]:undefined;
  if (y<80) return Math.abs(c)<2?(y%3?'#6b4237':'#3c232a'):undefined;
  return Math.hypot(c,y-81)<2.8?brass[1]:undefined;
});
const rock=['#241519','#54352b','#8a5c40','#c0925f','#ecd199'];
const spike=i=>canvas(38,70,(x,y)=>{
  const lean=(i%2?1:-1)*3*(1-y/70), c=x-19-lean, half=2+y*.235*(1+.12*Math.sin(y*.6+i));
  if (Math.abs(c)>half) return;
  if (Math.abs(c)>half-1.2 || y>66) return rock[0];
  const facet=c+half*.18+Math.sin(y*.24+i*2)*2;
  return facet<-half*.42?rock[4]:facet<0?rock[3]:(x*3+y*5+i)%19<2?rock[1]:rock[2];
});
const boulder=i=>canvas(46,42,(x,y)=>{
  const u=(x-22.5)/21, v=(y-20.5)/19, a=Math.atan2(v,u), r=Math.hypot(u,v)/(1+.09*Math.sin(a*5+i*2)+.05*Math.sin(a*9+i));
  if (r>1) return;
  if (r>.92) return rock[0];
  const light=.5-u*.36-v*.46+.13*Math.sin(x*.5+y*.31+i*3);
  return (x*2+y*3+i*7)%31<2?rock[1]:rock[Math.max(1,Math.min(4,Math.floor(light*4.6)))];
});

let sets;
const art=()=>sets??={
  sword:{up:[0,1,2].map(blade), down:[0,1,2].map(blade), fall:true, dust:['#8ff3e4','#1d2a38'], shade:'#0a1420a6', long:78},
  stone:{up:[0,1,2].map(spike), down:[0,1,2].map(boulder), fall:false, dust:['#d8a567','#5a3a2c'], shade:'#2a1a16a6', long:64}
};

export const risingSpell=name=>function spell(g,skill,{casting,f,age,zones,reduced}) {
  const set=art()[name], life=skill.linger??620, end=casting?1:clamp((life-age)/220), few=reduced || !graphics.particles, items=[];
  // Trồi lên: chỉ lộ phần đã nhô khỏi đất.
  const rise=(at,i,t,scale)=>{
    if (t<=.02) return;
    items.push({y:at[1],draw() {
      const image=set.up[i%3], h=Math.max(1,Math.round(Math.min(image.height,set.long)*Math.min(1,t))), w=image.width*scale;
      g.fillStyle=set.shade; g.beginPath(); g.ellipse(at[0],at[1],13*scale,5*scale,0,0,tau); g.fill();
      g.drawImage(image,0,0,image.width,h,Math.round(at[0]-w/2),Math.round(at[1]-h*scale+3),w,h*scale);
      if (few || t>=1 || casting) return;
      for (let k=0;k<4;k++) {
        const a=noise(i,k)*tau;
        g.fillStyle=set.dust[k%2];
        g.fillRect(Math.round(at[0]+Math.cos(a)*24*t*scale),Math.round(at[1]-30*Math.sin(t*Math.PI)*noise(k,i)),3,3);
      }
    }});
  };
  // Rơi xuống: bóng thu dần trong lúc vận chiêu, chạm đất đúng lúc ra đòn.
  const drop=(at,i,delay,scale)=>items.push({y:at[1],draw() {
    const fall=casting?clamp((f-.35-delay*.2)/.65):1, height=(1-fall**2)*330, image=set.down[i%3], w=image.width*scale, h=image.height*scale;
    g.fillStyle=set.shade; g.beginPath(); g.ellipse(at[0],at[1],(8+10*fall)*scale,(3+4*fall)*scale,0,0,tau); g.fill();
    if (casting && fall<=0) return;
    g.save();
    g.translate(Math.round(at[0]),Math.round(at[1]-height));
    if (set.fall) { g.rotate((noise(i,3)-.5)*.34); g.scale(1,-1); g.drawImage(image,-w/2,-14*scale,w,h); }
    else g.drawImage(image,-w/2,-h+8,w,h);
    g.restore();
    if (casting || few || age>300) return;
    for (let k=0;k<6;k++) {
      const a=k*tau/6+i, r=age/300*34*scale;
      g.fillStyle=set.dust[k%2]; g.fillRect(Math.round(at[0]+Math.cos(a)*r),Math.round(at[1]+Math.sin(a)*r*.5-10*Math.sin(age/300*Math.PI)),3,3);
    }
  }});
  zones.forEach(({point},z)=>{
    const place=(u,v,far,i,scale)=>{
      const t=casting?.16*clamp(f*2.4-1.3-far*.5):pop((age-far*150-i%3*12)/120)*end;
      rise(point(u,v),i+z,t,scale);
    };
    if (skill.shape==='line') {
      const count=Math.max(3,Math.round(skill.reach/(skill.basic?30:36)));
      for (let i=0;i<count;i++) place((i+.75)/count*skill.reach,(noise(z,i)-.5)*skill.width,i/count,i,skill.basic?.6:.78+.18*noise(i,z));
    } else if (skill.fall) {
      const count=skill.reach>70?6:4;
      for (let i=0;i<count;i++) {
        const a=i*tau/(count-1)+z, r=i?skill.reach*.6:0;
        drop(point(r*Math.cos(a),r*Math.sin(a)),i+z*3,noise(i,z),i?.78:1.08);
      }
    } else {
      const inner=skill.inner??0, rings=skill.inner?3:skill.reach>100?3:2;
      for (let ring=0;ring<rings;ring++) {
        const r=inner+(skill.reach-inner)*(ring+.5)/rings, count=Math.max(3,Math.round(r*(few?.055:.09)));
        for (let i=0;i<count;i++) {
          const a=i*tau/count+ring*.5+z;
          place(r*Math.cos(a),r*Math.sin(a),ring/rings,i+ring*5,.66+.3*noise(i,ring+z));
        }
      }
    }
  });
  g.imageSmoothingEnabled=false;
  items.sort((a,b)=>a.y-b.y);
  for (const item of items) { g.save(); if (!casting) g.globalAlpha*=end; item.draw(); g.restore(); }
};
