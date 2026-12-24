import {detailLine,pixel} from '../engine/pixels.js';
import {directions} from '../characters/directions.js';
import {spareEffect} from './pool.js';
import {drawImpact,drawImpactDust,dustLife,impactLife,impactReady} from './impact-art.js';

const accents={
  critical:{life:.17,edge:'#ff803b',light:'#ffdf73'},
  guard:{life:.18,edge:'#3490df',light:'#a7eaff'},
  perfect:{life:.21,edge:'#18cea4',light:'#a9ffdf'},
  dodge:{life:.135,edge:'#69b7ce',light:'#c4f4ff'}
};

// Draw in the local impact frame. Critical shards continue through the
// target, a parry deflects sideways, and evasion leaves an open wake.
function drawAccent(ctx,hit,reduced) {
  const {x,y,axis,kind}=hit;
  const {edge,light}=accents[kind];
  const t=reduced?0:hit.age/hit.life, out=1-(1-t)**3;
  const line=(a,b,c,d,color,size=1)=>detailLine(ctx,
    x+a*axis.x-b*axis.y,y+a*axis.y+b*axis.x,
    x+c*axis.x-d*axis.y,y+c*axis.y+d*axis.x,color,size);
  if (kind==='critical') {
    const span=reduced?6:8+11*out;
    line(-span*.75,0,span,0,edge,2);
    line(-span*.5,0,span*.9,0,light);
    for (const side of [-1,1]) {
      line(-1,0,4,side*span*.55,light);
      if (!reduced) line(span*.6,side*span*.32,span,side*span*.58,edge);
    }
    pixel(ctx,x-2,y-1,5,3,'#fffce4');
    pixel(ctx,x-1,y-3,3,7,'#ffffff');
  } else if (kind==='guard') {
    for (const side of [-1,1]) {
      line(-3,0,0,side*9,edge,2);
      line(-3,0,0,side*8,light);
      if (!reduced) line(-4,side*(6+out*4),-7-out*4,side*(9+out*8),light);
    }
    pixel(ctx,x-4,y-1,4,3,'#f0ffff');
  } else {
    const reach=reduced?6:8+out*13;
    const gap=kind==='perfect'?6:4;
    for (const side of [-1,1]) {
      line(-reach,side*(gap+4),-reach*.25,side*gap,edge);
      line(-reach*.25,side*gap,0,side*(gap-2),light);
      if (kind==='perfect') line(-reach+3,side*(gap+6),-reach*.35,side*(gap+3),'#ecffeb');
    }
  }
}

export function createSwordMotes(ctx,fxRandom,reducedEffects,surfaceHeightAt) {
  impactReady(); // tải sẵn hình, cú đầu tiên đã có vết chém
  const motes=Array.from({length:96},()=>({age:1,life:0}));
  const contacts=Array.from({length:12},()=>({age:1,life:0}));

  function accent(x,y,height,direction,kind) {
    const axis=directions[direction], style=accents[kind];
    if (!axis || !style) return;
    const hit=spareEffect(contacts);
    hit.x=x;
    hit.y=y-height-(surfaceHeightAt?.(x,y) ?? 0);
    Object.assign(hit,{kind,axis,age:0,life:style.life});
  }

  /** look: 'critical', 'hurt'... chọn bộ hình va chạm. aim: hướng lẻ thật của lực, không có thì lấy tám hướng. */
  function burst(x, y, height, direction, count, ice, heavy=false, look, aim) {
    const axis=directions[direction];
    if (!axis || count<=0) return;
    y-=surfaceHeightAt?.(x,y) ?? 0;
    // An elevated hit is distinct from foot dust and the cold motes
    // emitted on every swing. Rapid damage pulses keep their tiny sparks.
    if (height>0 && (heavy || (!ice && count>4))) {
      const hit=spareEffect(contacts);
      hit.x=x; hit.y=y-height; hit.axis=axis; hit.heavy=heavy; hit.kind=undefined;
      hit.age=0; hit.life=heavy ? .12:.08;
      hit.look=undefined;
      if (!reducedEffects?.matches && impactReady()) {
        hit.look=look==='hurt' ? heavy ? 'hurt-heavy' : 'hurt' : look ?? (heavy ? 'heavy' : 'light');
        hit.aim=aim ?? axis;
        hit.ground=heavy ? height : 0;
        hit.life=Math.max(impactLife(hit.look),heavy ? dustLife : 0)/1000;
      }
    }
    if (reducedEffects?.matches) count=Math.min(count,2);
    let emitted = 0;
    for (const mote of motes) {
      if (emitted >= count) break;
      if (mote.age < mote.life) continue;
      mote.x = x; mote.y = y; mote.z = height;
      const speed=13+fxRandom()*73, sideways=(fxRandom()-.5)*63;
      mote.vx=axis.x*speed+axis.lx*sideways;
      mote.vy=axis.y*speed+axis.ly*sideways;
      mote.vz = 10+fxRandom()*53;
      mote.life = .22+fxRandom()*.20;
      mote.age = 0;
      mote.color = ice ? '#d8f7fb' : fxRandom()<.5 ? '#fff0bb' : '#ffc56f';
      emitted++;
    }
  }

  function drawCombatMotes() {
    const alpha=ctx.globalAlpha;
    for (const hit of contacts) {
      if (hit.age>=hit.life) continue;
      const fade=1-hit.age/hit.life;
      const {x,y,axis,heavy}=hit;
      if (!hit.kind && hit.look) {
        ctx.globalAlpha=alpha;
        if (hit.ground) drawImpactDust(ctx,x,y+hit.ground,hit.age*1000,.8);
        drawImpact(ctx,hit.look,hit.aim,x,y,hit.age*1000);
        continue;
      }
      ctx.globalAlpha=alpha*fade;
      if (hit.kind) {
        drawAccent(ctx,hit,reducedEffects?.matches);
        continue;
      }
      if (!reducedEffects?.matches) {
        const reach=(heavy ? 17:11)*(.5+.5*fade);
        const dx=axis.x*reach, dy=axis.y*reach;
        detailLine(ctx,x-dx*.6,y-dy*.6,x+dx,y+dy,'#ffa94d',2);
        detailLine(ctx,x+dy*.63,y-dx*.63,x-dy*.63,y+dx*.63,'#ffe09b');
        detailLine(ctx,x-dx*.35,y-dy*.35,x+dx*.84,y+dy*.84,'#fffbe3');
      }
      pixel(ctx,x-2,y-1,5,3,'#fff7ce');
      pixel(ctx,x-1,y-2,3,5,'#ffffff');
    }
    for (const mote of motes) {
      if (mote.age >= mote.life) continue;
      const t=mote.age;
      const x=mote.x+mote.vx*t;
      const y=mote.y+mote.vy*t-Math.max(0,mote.z+mote.vz*t-157*t*t);
      ctx.globalAlpha=alpha*(1-t/mote.life);
      if (mote.z>0 && !reducedEffects?.matches) {
        // Point along the actual displacement, including the arc's fall.
        const tail=Math.min(t,.055)*(1-t/mote.life);
        detailLine(ctx,x,y,x-mote.vx*tail,y-(mote.vy-mote.vz+314*t)*tail,mote.color);
        pixel(ctx,x,y,2,1,'#fff8dd');
      } else pixel(ctx,x,y,2,2,mote.color);
    }
    ctx.globalAlpha=alpha;
  }
  function updateMotes(dt) {
    for (const mote of motes) mote.age+=dt;
    for (const hit of contacts) hit.age+=dt;
  }

  return {burst,accent,drawCombatMotes,updateMotes};
}
