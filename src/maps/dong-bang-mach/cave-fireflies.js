import {graphics} from '../../engine/graphics.js';
import {clamp,ellipse,randomFrom} from '../../engine/pixels.js';
import {TAU,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {beds,bridgeInfo,iceStageAt,isBossRoom,projectY,scenery,springs} from './layout.js';

function lantern(color,core){
  const halo=smallSprite(44,22,22,g=>{
    wash(g,0,0,22,22,color+'4f');
    wash(g,0,0,10,10,color+'af');
    wash(g,0,0,5,5,core+'d4');
  },{density:1.5});
  return {color,core,halo};
}
const jade=lantern('#50ffaf','#edff98'),gold=lantern('#ffad32','#fff9a2');
const aqua=lantern('#23ebff','#a2fff6'),lilac=lantern('#ae86ff','#ffdbfd');
const colors=[null,[gold,aqua],[jade,gold],[aqua,lilac],[lilac,jade],[gold,jade],[aqua,gold],[aqua,lilac]];

// Groups hover close to their feeding sites in world space, even on slopes.
function habitats(pools){
  const groups=[],rng=randomFrom(7036);
  const {ax,ay,bx,by,halfWidth}=bridgeInfo;
  const bridgeRim={x:(ax+bx)/2-halfWidth-65,y:(ay+by)/2};
  for(const {x,y,py=projectY(x,y)} of [...springs,bridgeRim,...beds,...pools,...scenery()]){
    if(isBossRoom(x,y)||groups.some(p=>((x-p.x)/284)**2+((py-p.py)/185)**2<1))continue;
    const stage=iceStageAt(x,y),palette=colors[stage];
    const tone=rng()<.68?0:1;
    const count=(stage===4||stage===7?1:stage===2?3:2)+Math.floor(rng()*2);
    const flies=Array.from({length:count},(_,i)=>({
      lamp:palette[i===3?1-tone:tone],
      phase:rng()*TAU,lag:i*.6+rng()*.45,rate:.55+rng()*.66,
      dx:(rng()-.5)*104,radius:19+rng()*25,height:19+rng()*55,
      size:.91+rng()*.42,threshold:100*(i+rng())/count
    }));
    groups.push({x,py,flies,phase:rng()*TAU,rate:1.8+rng()*1.17,stage});
  }
  return groups;
}

export function createFireflies(pools){
  const groups=habitats(pools);
  return function fireflies(g,{time:t,bounds:b,hero,reduced,boss}){
    if(reduced||!graphics.particles)return;
    const head=projectY(hero.x,hero.y)-(hero.jumpHeight||0)-41;
    for(const group of groups){
      if(group.x<b.left-140||group.x>b.right+140||group.py<b.top-38||group.py>b.bottom+135)continue;
      if(group.stage===7&&boss?.phase==='windup')continue;
      for(const f of group.flies){
        if(f.threshold>=graphics.particles)continue;
        const a=t*f.rate+f.phase,turn=a+.74*Math.sin(a*1.47+f.phase);
        const x=group.x+f.dx+f.radius*Math.sin(turn)+6*Math.sin(a*3.8);
        const y=group.py-f.height+f.radius*.32*Math.cos(turn)+8*Math.sin(a*2.31)+2*Math.sin(a*6.1);
        if(x<b.left-27||x>b.right+27||y<b.top-27||y>b.bottom+27)continue;
        const clear=clamp(((hero.x-x)/67)**2+((head-y)/94)**2-.65,0,1);
        if(!clear)continue;
        // A short flash followed by a long fade. Neighbours answer a little later.
        const beat=t*group.rate+group.phase-f.lag+.47*Math.sin(a);
        const pulse=(.5+.5*Math.sin(beat+.38*Math.sin(beat)))**2;
        const alpha=clear*(group.stage===4?.56:.94);
        g.save();
        g.translate(x,y);g.scale(f.size,f.size);
        if(graphics.light){
          g.globalAlpha=alpha*(.25+.75*pulse);
          f.lamp.halo(g,0,0);
        }
        const wing=.55+.45*Math.sin(t*36+f.phase);
        g.globalAlpha=alpha*(.56+.44*pulse);
        g.rotate(.42*Math.cos(turn));
        ellipse(g,'#1e2b43',0,-1.25,1.15,1.95);
        for(const side of [-1,1]){
          ellipse(g,'#e0fff7be',side*(1.3+wing),-2.4,.65+wing,.8);
        }
        ellipse(g,'#19294799',0,0,2.1,2.55);
        ellipse(g,f.lamp.color,0,0,1.65,2.08);
        ellipse(g,f.lamp.core,0,.4,.96,1.2);
        if(pulse>.5)ellipse(g,'#fffff6',0,.7,pulse,pulse);
        g.restore();
      }
    }
  };
}
