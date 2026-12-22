// Project the discharge from the same world footprint as the attack warning.
export function lightningImpact(g,attack,hunt,project){
  const event=hunt.attack;
  const angle=attack.shape==='line'?Math.atan2(hunt.dy,hunt.dx):0;
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const point=(x,y,z)=>project(event.x+x*dx-y*dy,event.y+x*dy+y*dx,z);
  const age=(event.duration??attack.recovery)-event.remaining;
  const duration=attack.linger??300;
  if(age<0||age>=duration)return;
  const radius=attack.reach,tick=Math.floor(age/85);
  g.save();
  g.globalAlpha*=1-age/duration;
  function arc(x,y,u,v,seed,lift=0){
    [x,y]=point(x,y,lift);
    [u,v]=point(u,v);
    const n=Math.ceil(Math.hypot(x-u,y-v)/14);
    g.beginPath();g.moveTo(x,y);
    for(let i=1;i<n;i++){
      const a=i/n,phase=(i+seed*7+tick*31)*34.7;
      g.lineTo(Math.round(x+(u-x)*a+Math.sin(phase)*8),Math.round(y+(v-y)*a+Math.cos(phase*.41)*7));
    }
    g.lineTo(u,v);
    for(const [width,color] of [[9,'#8555ff55'],[4,'#76bfff'],[1.5,'#ffffff']]){
      g.lineWidth=width;g.strokeStyle=color;g.stroke();
    }
  }
  if(attack.shape==='line'){
    for(const side of [-1,1])arc(0,0,radius,side*attack.width*.66,side);
  }else{
    if(attack.aim)arc(-37,0,0,0,6,340);
    const count=attack.aim?6:12;
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count,x=radius*Math.cos(a),y=radius*Math.sin(a);
      arc(x*.4,y*.4,x,y,i);
      if(!attack.aim)arc(x,y,x,y,i,65);
    }
  }
  g.restore();
}
