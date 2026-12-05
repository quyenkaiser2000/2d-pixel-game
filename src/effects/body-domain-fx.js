import {Painter, Rng, TAU, WHITE, createCompositor, createFrame, ease, fit, hash, seg, smooth} from './pixel-fx/painter.js';
import {band, flare, sparkle} from './pixel-fx/sim.js';
import {GroundImpact} from './pixel-fx/ground-impact.js';
import {drawStunStars} from './sword-domain-fx.js';
import {loadBodySpirits, spiritFlipped, spiritImage} from './body-spirit-art.js';
import {bodyTiming, longDomainArea} from '../skills/body-combat.js';

const amber = fit(['#1e1115','#48201d','#823525','#c75b24','#ff9b36','#ffce6b','#fff2bf','#ffffff'],8);
const ring = [amber[1],amber[3],amber[5],amber[6]];
const {radius} = longDomainArea;
const pitch = .47;

function createFieldState(field, reduced) {
  const rng = new Rng(hash(field.x,field.y,251));
  const impact = new GroundImpact({seed:rng.int(1,1e9),at:0,x:0,y:0,size:.98,hot:amber,pillars:2,
    shards:{colors:[amber[3],amber[4],amber[5]],count:14}});
  impact.fire(reduced);
  const fractures = Array.from({length:9},(_,i)=>{
    const angle=i*TAU/9+rng.range(-.17,.17), length=rng.range(23,49), points=[[0,0]];
    for (let j=1;j<=5;j++) {
      const direction=angle+rng.range(-.20,.20);
      points.push([Math.cos(direction)*length*j/5,Math.sin(direction)*length*j/5*pitch]);
    }
    return points;
  });
  const embers=Array.from({length:reduced?16:42},(_,i)=>({
    angle:i*2.39996, radius:rng.range(.53,.98)*radius,
    height:rng.range(7,34), drift:rng.range(.6,1.28), offset:rng.next(), bright:rng.chance(.23)
  }));
  return {impact,fractures,embers};
}

function drawCharge(p, action, layer, reduced) {
  const age=action.age, charge=smooth(0,.27,age);
  if (layer==='back') {
    const r=13+15*(1-charge);
    band(p,0,0,r,pitch,1.4,charge*.85,ring,a=>Math.cos(a*5-age*15)>.16);
    p.glowEllipse(0,0,12,5,7,amber[4],charge*.53);
    return;
  }
  const pinch=1-smooth(.26,bodyTiming.domainRelease,age)*.65;
  for (let i=0;i<(reduced?5:10);i++) {
    const angle=i*2.39996+age*5, progress=(age*3+i*.23)%1;
    const distance=(1-progress)*(17+6*(i%3))*pinch;
    const x=Math.cos(angle)*distance, y=-15+Math.sin(angle)*distance*.72;
    const light=Math.sin(progress*Math.PI)*charge;
    p.line(x,y,x*.79,(y+15)*.8-15,amber[4+i%3],light);
    p.dot(x*.79,(y+15)*.8-15,amber[6],light);
  }
}

function drawFormation(p, age, fade) {
  const reveal=ease.outCubic(seg(age,.05,.68));
  if (reveal<=0) return;
  const r=radius*reveal;
  const pulse=Math.exp(-age*2.8);
  const inner=r*.48;
  p.each(-r,-r*pitch,r,r*pitch,(x,y,sx,sy)=>{
    const distance=(x/r)**2+(y/(r*pitch))**2;
    if (distance<=1) p.blendPx(sx,sy,amber[0],fade*(1-distance)*(.21+pulse*.13));
  });
  band(p,0,0,r,pitch,1.6,fade*(.56+pulse*.32),ring,a=>Math.cos(a*12)>.00);
  band(p,0,0,inner,pitch,2,fade*.73,ring);
  p.glowEllipse(0,0,inner,inner*pitch,6,amber[4],fade*(.20+pulse*.25));
  for (let i=0;i<12;i++) {
    const a=i*TAU/12, x=Math.cos(a), y=Math.sin(a)*pitch;
    const tx=-Math.sin(a), ty=Math.cos(a)*pitch;
    const light=(.5+.5*Math.cos(a-age*3))**3;
    const k=fade*(.55+.45*light);
    const at=r*.83;
    p.line(x*(at-5),y*(at-5),x*at+tx*4,y*at+ty*4,amber[4],k);
    p.line(x*at+tx*4,y*at+ty*4,x*(at+5),y*(at+5),amber[6],k);
    p.line(x*(at+5),y*(at+5),x*at-tx*4,y*at-ty*4,amber[5],k);
    p.line(x*at-tx*4,y*at-ty*4,x*(at-5),y*(at-5),amber[3],k);
    p.dot(x*at,y*at,amber[6],k);
    p.glow(x*at,y*at,5,amber[4],light*k*.45);
    p.line(x*inner,y*inner,x*(inner+6),y*(inner+6),amber[5],k*.7);
  }
  for (const offset of [0,.16]) {
    const wave=seg(age,offset,offset+.64);
    if (wave<=0 || wave>=1) continue;
    const distance=10+radius*.9*ease.outCubic(wave);
    band(p,0,0,distance,pitch,2.5,(1-wave)**2,ring);
  }
}

function drawFractures(p, state, age) {
  if (age>=2.1) return;
  const glow=1-smooth(.19,1.12,age), fade=1-smooth(.84,2.1,age);
  for (const points of state.fractures) {
    for (let i=1;i<points.length;i++) {
      if (age<(i-1)*.023) break;
      const [ax,ay]=points[i-1], [bx,by]=points[i];
      p.beam(ax,ay,bx,by,2.6,amber[0],fade);
      p.line(ax,ay,bx,by,glow>.52?amber[6]:amber[3],fade*(.44+glow*.54));
      if (glow>.08) p.glowLine(ax,ay,bx,by,3,amber[4],glow*.53);
      if (i===3) p.line(ax,ay,bx*.96-by*.23,by+bx*.14,amber[3],fade*.72);
    }
  }
}

function drawEmbers(p, state, age, fade, near) {
  const reveal=smooth(.10,.62,age);
  for (const mote of state.embers) {
    const progress=(age*mote.drift*.44+mote.offset)%1;
    const angle=mote.angle+age*.23+progress*.28;
    const radiusNow=mote.radius*(.88-.45*progress);
    const x=Math.cos(angle)*radiusNow, floorY=Math.sin(angle)*radiusNow*pitch;
    if ((floorY>=0)!==near) continue;
    const y=floorY-progress*mote.height;
    const strength=Math.sin(progress*Math.PI)*fade*reveal;
    p.line(x,y,x*1.033,y+4+2*progress,amber[4],strength*.7);
    p.dot(x,y,mote.bright?amber[6]:amber[5],strength);
    if (mote.bright && strength>.22) p.glow(x,y,4.5,amber[4],strength*.6);
  }
}

function drawSpiritWake(p, age, rise, fade, reduced) {
  const haze=fade*rise;
  p.glowEllipse(0,-22,23,15,8,amber[3],haze*.23);
  if (reduced) return;
  for (let i=0;i<3;i++) {
    const side=i%2?-1:1;
    const phase=(age*.9+i*.31)%1;
    const opacity=Math.sin(phase*Math.PI)*haze;
    let px=0, py=-14-phase*10;
    for (let j=1;j<=9;j++) {
      const u=j/9;
      const x=side*(u*(16+phase*30)+Math.sin(u*5+age*8)*3);
      const y=-16-u*(19+phase*21)+Math.sin(u*5)*6;
      p.glowLine(px,py,x,y,3.8-u*2,amber[4],opacity*(1-u)*.32);
      p.line(px,py,x,y,amber[5],opacity*(1-u)*.67);
      px=x;
      py=y;
    }
  }
}

function drawDragon(ctx, dragon, p, x, y, age, fade, reduced, direction) {
  if (!dragon?.naturalWidth || age<.09) return;
  const rise=ease.outCubic(seg(age,.09,.68));
  const surge=(1-smooth(.88,2,age))*rise;
  const settle=1-smooth(5.25,6,age);
  const hover=reduced?0:Math.sin(age*3.7)*2.5;
  const height=92+29*surge, width=height*dragon.naturalWidth/dragon.naturalHeight;
  const frontal=Math.abs(direction)===2;
  const facing=spiritFlipped(direction) ? -1 : 1;
  const dragonX=x-(frontal?0:10*facing)+Math.sin(age*1.8)*3, base=y-12-13*rise+hover;
  const left=Math.round(dragonX-width*.5), top=Math.round(base-height*rise+17*(1-settle));
  drawSpiritWake(p,age,rise,fade*settle,reduced);
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.globalCompositeOperation='source-over';
  ctx.beginPath();
  ctx.rect(left-12,top,width+24,Math.max(0,y+2-top));
  ctx.clip();
  ctx.translate(left+(facing<0?Math.round(width):0),top);
  ctx.scale(facing,1);
  const rows=dragon.naturalHeight, bands=reduced?1:9;
  for (let i=0;i<bands;i++) {
    const row=Math.round(i*rows/bands), next=Math.round((i+1)*rows/bands);
    const start=Math.round(i*height/bands), end=Math.round((i+1)*height/bands);
    const sway=reduced?0:Math.round(Math.sin(age*6-i*.53)*i*.67);
    const alpha=fade*rise*settle*(.84+.16*surge)*(reduced?1:.96+.04*Math.sin(age*8-i*.61));
    ctx.globalAlpha=alpha;
    ctx.drawImage(dragon,0,row,dragon.naturalWidth,next-row,sway,start,Math.round(width),end-start);
    if (!reduced && i<6) {
      ctx.globalAlpha=alpha*.25*(1-i/8);
      ctx.drawImage(dragon,0,row,dragon.naturalWidth,next-row,sway,start,Math.round(width),end-start);
    }
  }
  ctx.restore();
  p.place(dragonX,top+height*.27);
  p.glow(frontal?0:13*facing,0,17,amber[5],(.11+.23*surge)*fade*rise);
  if (surge>.40) sparkle(p,8*facing,-height*.16,3+surge*1.8,amber[6],amber[4],.34*surge);
  p.place(x,y);
}

export function createBodyDomainFx() {
  const states=new WeakMap();
  const buffers=new Map();
  loadBodySpirits();

  function paint(ctx,x,y,reduced,draw,small=false) {
    let buffer=buffers.get(small);
    if (!buffer) {
      const frame=small?createFrame(80,82):createFrame(328,276);
      buffer={frame,painter:new Painter(frame),blit:createCompositor()};
      buffers.set(small,buffer);
    }
    const {frame,painter,blit}=buffer;
    frame.ox=Math.floor(x-frame.w/2);
    frame.oy=Math.floor(y-(small?50:179));
    frame.color.fill(0);
    frame.light.fill(0);
    draw(painter.reset().place(x,y));
    blit(ctx,frame,reduced?.58:.91);
  }

  function draw(ctx, project, layer, {action,fields,hits}, reduced) {
    if (action?.skill.id==='ban-long-vuc' && action.age<bodyTiming.domainRelease) {
      const [x,y]=project(action.from.x,action.from.y);
      paint(ctx,x,y,reduced,p=>drawCharge(p,action,layer,reduced),true);
    }
    for (const field of fields) {
      let state=states.get(field);
      if (!state) {
        state=createFieldState(field,reduced);
        states.set(field,state);
      }
      const age=field.age;
      const impactAge=Math.min(age,1.65);
      while (impactAge-state.impact.age>1e-6) state.impact.update(Math.min(1/60,impactAge-state.impact.age),reduced);
      const fade=1-smooth(5.23,6,age);
      const [x,y]=project(field.x,field.y);
      const [strikeX,strikeY]=project(field.x+field.axis.x*8,field.y+field.axis.y*8);
      paint(ctx,x,y,reduced,p=>{
        if (layer==='back') {
          drawFormation(p,age,fade);
          drawEmbers(p,state,age,fade,false);
          p.place(strikeX,strikeY);
          drawFractures(p,state,age);
          if (age<1.65) state.impact.drawBack(p);
          const direction=field.direction || 2;
          drawDragon(ctx,spiritImage(direction),p,x,y,age,fade,reduced,direction);
        } else {
          drawEmbers(p,state,age,fade,true);
          p.place(strikeX,strikeY);
          if (age<1.65) state.impact.drawFront(p);
          if (age<.11 && !reduced) flare(p,0,-3,23*(1-age/.11),1-age/.11,amber);
        }
      });
    }
    if (layer==='front') for (const hit of hits) {
      if (hit.kind!=='field-stun') continue;
      const [x,y]=project(hit.x,hit.y,33);
      paint(ctx,x,y,reduced,p=>{
        p.fade=1-smooth(1.15,1.5,hit.age);
        drawStunStars(p,x,y,hit.age);
        if (hit.age<.21) p.glow(0,0,9,WHITE,(1-hit.age/.21)*.35);
      },true);
    }
  }
  return {draw};
}
