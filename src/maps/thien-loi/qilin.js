import {clamp,ellipse} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {diamond,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {discharge} from './discharge.js';
import {carving,footing,headFrame} from './qilin-art.js';

const {sin,cos,PI}=Math;
const azure='#79faff',violet='#ceafff';
const spark=smallSprite(48,24,24,g=>wash(g,0,0,24,24,'#56baffcc'),{density:1});
const amethyst=smallSprite(48,24,24,g=>wash(g,0,0,24,24,'#ad77f5dc'),{density:1});
const haze=smallSprite(32,16,16,g=>wash(g,0,0,16,16,'#b7ebff94'),{density:1});
const shadow=smallSprite(172,40,40,g=>{
  wash(g,4,4,81,32,'#090e27ed');
  ellipse(g,'#0c112985',4,4,59,18);
},{density:1});
const horns=[[[49,3],[63,13],[67,23],[79,28],[91,41]],
  [[100,2],[107,15],[106,27],[112,38]]];
const crest={seed:77,period:6.4,phase:3.92};
const ward={seed:1263,period:8,phase:4.2,strike:true};
const rest={attention:0,u:0,v:0};

function glow(g,sprite,x,y,rx,ry,intensity){
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=intensity;
  g.translate(x,y);g.scale(rx/24,ry/24);sprite(g,0,0);
  g.restore();
}

// Track the approaching player only with the light inside the carved eye.
// A view from the back or a reduced-motion setting leaves the iris at rest.
export function watch(p,hero,reduced){
  if(!hero||reduced)return rest;
  const dx=(p.flip?-1:1)*(hero.x-p.x),dy=(hero.y-p.planY)/.62;
  const r=Math.hypot(dx,dy);
  if(r>=420||dy<=-155)return rest;
  const f=clamp((420-r)/225,0,1)*clamp((dy+155)/112,0,1);
  const attention=f*f*(3-2*f);
  return {attention,u:attention*clamp((dx-102)/87,-1,1),v:attention*clamp(dy/150,-1,1)};
}

function eyes(g,state,lit,energy,halo){
  const x=101.4+state.u*1.8,y=68.4+state.v*.43+state.u*.42;
  if(graphics.light){
    glow(g,halo,101,68,21,14,.29+energy*.54);
    glow(g,halo,122,63,9,7,.12+energy*.37);
  }
  ellipse(g,lit,x,y,3.35,2.34);
  ellipse(g,'#103355',x+.21,y,.97,2.05);
  ellipse(g,'#ffffff',x-.94,y-.75,.96,.82);
  if(graphics.light){
    glow(g,halo,x,y,7,4,.34+energy*.51);
    diamond(g,122.4,62.7,1.05,2.05,lit);
  }
}

// A short exhalation curls up from the nostril before it reaches the post.
// Each wisp has a continuous life envelope, including the loop boundary.
function breath(g,t,strength,tone){
  const phase=t%4.9;
  if(phase>1.81)return;
  g.save();g.globalCompositeOperation='lighter';
  const alpha=g.globalAlpha*strength,limit=graphics.particles/100;
  for(let i=0;i<12*limit;i++){
    const f=(phase-i*.047)/1.27;
    if(f<0||f>1)continue;
    const x=135+f*(24+5*sin(f*8+i*1.17));
    const y=78+f*(29-50*f)+f*8*cos(i*1.84+f*4);
    g.save();g.translate(x,y);g.rotate(.35-1.65*f);
    g.globalAlpha=alpha*sin(f*PI)*.43;
    g.scale(.32+.51*f,.17+.38*f);haze(g,0,0);g.restore();
    if(i===1||i===8){
      g.globalAlpha=alpha*sin(f*PI)**2*.82;
      diamond(g,x+3*f,y+3*f,.78,1.25,tone);
    }
  }
  g.restore();
}

export function drawGuardian(g,p,t,reduced,open,hero,age){
  const {inner}=p,dormant=inner&&open;
  const clock=reduced?0:t+(p.flip ? .49 : 0);
  const state=watch(p,hero,reduced);
  const released=dormant&&!reduced?sin(PI*clamp(age/1280,0,1)):0;
  const energy=dormant ? .13+.86*released:.29+.46*state.attention+.16*sin(clock*2.7);
  const lit=inner&&!open?violet:azure,halo=lit===violet?amethyst:spark;
  g.save();g.translate(p.x,p.y);
  if(graphics.shadows)shadow(g,0,0);
  footing(g,0,0);
  if(p.flip)g.scale(-1,1);
  carving(g,0,0);
  g.translate(-80,-176);
  if(graphics.light){
    glow(g,halo,114,127,23,22,.13+energy*.78);
    glow(g,halo,96,105,14,18,.11+energy*.6);
    glow(g,halo,80,173,12,9,.4*energy);
    diamond(g,114,128,2.5,5.4,lit);
  }
  headFrame(g);
  eyes(g,state,lit,energy,halo);
  if(graphics.light){
    glow(g,halo,109,51,17,20,.13+energy*.48);
    if(!reduced&&!dormant){
      if(graphics.particles)breath(g,clock,.47+state.attention*.48,lit);
      g.globalAlpha*=.37+state.attention*.32;
      discharge(g,inner?ward:crest,horns,inner?t:clock,false);
    }
  }
  g.restore();
}
