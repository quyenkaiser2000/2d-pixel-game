// Waterline is the mob's ground coordinate, shared by its wake and shadow.
export function wake(g,now,size,front){
  g.save();
  for(let i=0;i<2;i++){
    const age=(now/1250+i*.5)%1;
    g.globalAlpha=(1-age)*.82;
    g.beginPath();
    g.ellipse(0,0,size*(.34+age*.35),3+age*7,0,front?0:Math.PI,front?Math.PI:2*Math.PI);
    g.strokeStyle=i?'#98ebde':'#d2fffa';g.lineWidth=1;g.stroke();
  }
  if(front){
    for(let i=0;i<11;i++){
      const x=(i-5)*3;
      g.globalAlpha=.55+.28*Math.sin(i+now/180);
      g.fillStyle=i%2?'#a2f8e9':'#4fbab9';
      g.fillRect(x,Math.round(Math.sin(i+now/230)),3,1);
    }
  }
  g.restore();
}

export function spray(g,hunt,attack){
  const t=((hunt.attack.duration??attack.recovery)-hunt.attack.remaining)/430;
  if(t<0||t>=1)return;
  g.save();
  g.rotate(Math.atan2(hunt.dy,hunt.dx));
  const end=attack.reach;
  for(let i=0;i<45;i++){
    const u=i/44;
    const spread=1+u*4+t*3;
    const v=Math.sin(i*1.9+t*8)*spread;
    g.globalAlpha=Math.max(0,1-t*(1.45-u*.65));
    g.fillStyle='#2c92bcbf';g.fillRect(u*end,v-4,7,8);
    g.fillStyle='#7dedfa';g.fillRect(u*end,v-2,6,4);
    g.fillStyle='#edffff';g.fillRect(u*end,v-1,5,1);
  }
  g.restore();
  g.save();
  g.globalAlpha=1-t;
  for(let i=0;i<32;i++){
    const a=i*2.4,r=(6+t*24)*(1+i%4*.3);
    const d=i%2?end:12;
    g.fillStyle=i%3?'#99f3ff':'#fff';
    g.fillRect(Math.round(d*hunt.dx+Math.cos(a)*r),Math.round(d*hunt.dy+Math.sin(a)*r*.52-48*t*(1-t)),2,3);
  }
  g.restore();
}
