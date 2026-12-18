import {dummy,scale} from './character.js';
import {combatFrames,bladePoint} from './sword-poses.js';
import {inStrikeArea,pvpMeleeContactRadius} from '../../src/net/pvp-rules.js';

const clamp=t=>Math.max(0,Math.min(1,t));

// The grip and tip were marked separately for every view. The sweep uses
// that blade as its starting radius, easing out once the arm has passed.
function trail(ctx,p){
  const {age,technique:tech,index,dx,dy,heading,cel,offX,offY}=p;
  const skill=p.action==='skill';
  const contact=skill?.129:tech.strike;
  const time=age-contact;
  if(time<-.039||time>.124)return;
  const fade=clamp(1+time/.039)*(1-clamp((time-.019)/.105));
  const swing=skill?2:index;
  const blade=combatFrames[heading][swing*3+1];
  const tip=bladePoint(p.current,blade.tip),guard=bladePoint(p.current,blade.guard);
  const color=skill?'#a6eadf':tech.color;
  ctx.save();
  ctx.translate(p.x+offX,p.y+offY);
  if(swing===2){
    // Xuyên Tuyết projects a narrow line from the physical sword. The
    // separate movement skill only carries a glint on the steel itself.
    const len=skill?3:50*clamp((time+.039)/.086);
    const [x,y]=tip;
    const span=Math.hypot(x-guard[0],y-guard[1]);
    const ux=(x-guard[0])/span,uy=(y-guard[1])/span;
    const endX=x+ux*len,endY=y+uy*len;
    for(const [width,alpha,tint] of [[3.2,.34,color],[1.25,.94,'#fffbe0']]){
      ctx.globalAlpha=alpha*fade;
      ctx.fillStyle=tint;
      ctx.beginPath();
      ctx.moveTo(...guard);
      ctx.lineTo(x-uy*width,y+ux*width);
      ctx.lineTo(endX,endY);
      ctx.lineTo(x+uy*width,y-ux*width);
      ctx.closePath();ctx.fill();
    }
  }else{
    // The first slash sweeps across the ground plane. The second arcs
    // upward from the low finish, opening the guard for the straight thrust.
    const rise=swing===1;
    const head=clamp((time+.043)/(rise?.047:.09));
    const tail=clamp((time+.043-.066)/(rise?.047:.09));
    const [tx,ty]=tip;
    const [hx,hy]=guard;
    const x=p.touch?.[0]??(dx*47),y=p.touch?.[1]??(-36+dy*42);
    // A running opener may catch the pad beyond the physical steel. Carry
    // its edge to the contact instead of showing an unattached spark.
    if(!rise&&p.touch&&time>=-.018&&time<.06&&Math.hypot(x-tx,y-ty)>7){
      const reach=clamp((time+.018)/.018);
      const u=tx+(x-tx)*reach,v=ty+(y-ty)*reach;
      ctx.globalAlpha=.84*fade*clamp(1-time/.06);
      ctx.fillStyle=color;
      ctx.beginPath();
      ctx.moveTo(tx-dy*1.6,ty+dx*1.6);
      ctx.quadraticCurveTo((u+tx)*.5,(v+ty)*.5-2,u,v);
      ctx.lineTo(tx+dy*1.6,ty-dx*1.6);
      ctx.fill();
    }
    function point(t){
      const z=t-.36;
      if(rise){
        // Travel from below the elbow through the pad into the high tip.
        if(z>0){
          const u=z/.64;
          return [x+(tx-x)*u*u,y+(ty-y)*u*(1.6-.6*u)];
        }
        return [x-99*dx*z*z+dy*z*53,y-84*z-68*dy*z*z];
      }
      // Seen from the front or rear, the swinging arm is foreshortened.
      // Join tip and contact along the same projected curve. The tip
      // starts the ribbon, the near side of the pad is the apex.
      if(Math.abs(dy)>.35&&Math.hypot(tx-x,ty-y)>14){
        const u=t/.48;
        const bowX=(tx-x)*.62, bowY=(ty-y)*.62;
        const side=dy*(tx-x)>0?1:-1;
        if(u<1)return [
          tx+(x-tx)*u+side*bowY*u*(1-u),
          ty+(y-ty)*u-side*bowX*u*(1-u)
        ];
        const q=u-1;
        const vx=x-tx-side*bowY,vy=y-ty+side*bowX;
        const advance=31*q/Math.max(10,Math.hypot(vx,vy));
        return [x+advance*vx-dx*15*q*q,y+advance*vy-dy*15*q*q];
      }
      const a=(t-.43)*3.35;
      return [x+51*((Math.cos(a)-1)*dx-Math.sin(a)*dy),
        y+51*((Math.cos(a)-1)*dy+Math.sin(a)*Math.abs(dx)*.58)];
    }
    for(const [width,opacity,tint] of [[8,.3,color],[4.1,.75,color],[1.65,.97,'#fffde8']]){
      const inner=[];
      ctx.beginPath();
      for(let i=0;i<=22;i++){
        const q=i/22,t=tail+(head-tail)*q;
        const [px,py]=point(t);
        const vx=px-hx,vy=py-hy;
        const w=width*Math.sin(Math.PI*q)**.8*(.55+.55*q)/Math.max(1,Math.hypot(vx,vy));
        ctx.lineTo(px,py);inner.push([px-w*vx,py-w*vy]);
      }
      for(const v of inner.reverse())ctx.lineTo(...v);
      ctx.closePath();ctx.fillStyle=tint;ctx.globalAlpha=opacity*fade;ctx.fill();
    }
  }
  if(cel===blade){
    ctx.globalAlpha=fade;ctx.strokeStyle='#fffdeb';ctx.lineWidth=1.1;
    ctx.beginPath();ctx.moveTo(...guard);ctx.lineTo(...tip);ctx.stroke();
  }
  ctx.restore();
}

export function createEffects(){
  const grains=[];
  let pose,hit,hits=0,seed=27;
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  function reset(){
    grains.length=0;
    seed=27;
    pose=hit=undefined;
    hits=0;
  }
  function grit(x,y,dx,dy){
    for(let i=0;i<3;i++){
      const speed=10+random()*22;
      grains.push({x:x-4*dx+random()*4-2,y:y-2*dy,age:0,
        vx:-dx*speed+random()*8-4,vy:-dy*speed*.66-6-random()*13,
        life:.12+.065*random(),color:i===1?'#ded9bc':'#b3b9a6',dust:true});
    }
  }
  function contact(target,quiet,hero,current){
    // The pad does not shrink with the character. Put the flash on the
    // near side of the padded face and leave it there as the hero passes.
    const dx=target.hitX,dy=target.hitY;
    let x=target.x-7*dx,y=target.y-dummy.center+5-5*dy;
    if(target.heavy&&current.cel.guard){
      const tip=bladePoint(current,current.cel.tip),guard=bladePoint(current,current.cel.guard);
      const gx=hero.x+current.x*scale+guard[0],gy=hero.y+current.y*scale+guard[1];
      const vx=tip[0]-guard[0],vy=tip[1]-guard[1];
      const u=clamp(((x-gx)*vx+(y-gy)*vy)/(vx*vx+vy*vy));
      const px=gx+vx*u,py=gy+vy*u;
      if(Math.hypot(px-target.x,py-target.y+dummy.center)<dummy.radius+3){
        x=px;y=py;
      }
    }
    hit={x,y,age:0,life:target.heavy?.125:.093};
    if(quiet)return;
    const n=target.heavy?6:4;
    for(let i=0;i<n;i++){
      const speed=40+random()*50;
      const a=(i+random()*.52)*Math.PI*2/n;
      grains.push({x,y,vx:Math.cos(a)*speed+dx*18,vy:Math.sin(a)*speed*.72-25+dy*9,
        age:0,life:.102+random()*.086,color:i%2?'#fff6cb':'#efbf7d',dust:false});
    }
  }
  function update(dt,hero,state,target,current){
    const {x,y}=hero;
    const {age,action,dx,dy,facing,id,speed,reducedEffects:quiet}=state;
    const same=pose?.id===id;
    if(quiet)grains.length=0;
    for(let i=grains.length-1;i>=0;i--){
      if((grains[i].age+=dt)>=grains[i].life)grains.splice(i,1);
    }
    if(hit&&(hit.age+=dt)>=hit.life)hit=undefined;
    if(!quiet&&action==='attack'&&!same&&state.fromRun)grit(x,y,dx,dy);
    if(!quiet && speed>65 && (action==='dash'||action==='skill')){
      if(!same||!pose.emitted)grit(x,y,dx,dy);
    }
    if(target.hits>hits&&target.hurt>0)contact(target,quiet,hero,current);
    hits=target.hits;
    const close=target.enabled&&state.technique&&
      (age>=state.technique.strike?state.connected:
        inStrikeArea(hero,{x:dx,y:dy,lx:-dy,ly:dx},state.technique,target.x,target.y,target.pvp?pvpMeleeContactRadius:0));
    const touch=close?(target.live&&state.connected&&hit
      ?[hit.x-x-current.x*scale,hit.y-y-current.y*scale]
      :[target.x-x-7*dx-current.x*scale,target.y-y-dummy.center+5-5*dy-current.y*scale]):null;
    pose={x,y,age,action,dx,dy,facing,id,speed,quiet,cel:current.cel,touch,current,
      offX:current.x*scale,offY:current.y*scale,index:state.index,
      technique:state.technique,heading:state.heading,emitted:(same&&pose.emitted)||speed>65};
  }
  function scatter(ctx,front){
    for(const g of grains){
      if(g.dust===front)continue;
      const left=1-g.age/g.life;
      const x=g.x+g.vx*g.age,y=g.y+g.vy*g.age+(g.dust?80:170)*g.age*g.age;
      ctx.fillStyle=g.color;
      ctx.globalAlpha=left*(g.dust?.43:.96);
      if(g.dust)ctx.fillRect(x,y,1.7,1);
      else{
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(Math.atan2(g.vy+340*g.age,g.vx));
        ctx.fillRect(-left*4,-.48,1+left*4,.96);
        ctx.restore();
      }
    }
  }
  function draw(ctx,front){
    if(!pose)return;
    ctx.save();
    if(!pose.quiet){
      if((pose.technique||pose.action==='skill')&&front===(pose.dy>-.9))trail(ctx,pose);
      scatter(ctx,front);
    }
    if(hit&&front){
      const k=1-hit.age/hit.life;
      ctx.globalAlpha=k*(pose.quiet?.48:.92);
      ctx.fillStyle='#fff0b5';
      ctx.translate(hit.x,hit.y);
      ctx.rotate(-.42);
      ctx.beginPath();
      for(let i=0;i<8;i++){
        const a=Math.PI*i/4,r=(i%2?1.7:i%4?7:10)*k;
        ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
      }
      ctx.closePath();ctx.fill();
    }
    ctx.restore();
  }
  return {update,drawBack:ctx=>draw(ctx,false),drawFront:ctx=>draw(ctx,true),reset};
}
