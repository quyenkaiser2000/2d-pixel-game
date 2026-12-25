import {guardFor,drainGuard} from '../skills/boss-poise.js';
import {directionFromVector,directions} from '../characters/directions.js';
import {clamp} from '../engine/pixels.js';

// The same skill ids drive targeting, the visual warnings and their sound cues.
const skills={
  rush:['Lang Đột','Né ngang khi sói hạ vai lao tới.'],
  bite:['Liên Nha','Rời vòng đỏ để tránh cả hai cú cắn.'],
  spit:['Độc Tiễn','Né ngang khỏi đường độc đã đánh dấu.'],
  venom:['Độc Đàm','Tránh vũng độc tím trong 4,5 giây.'],
  quake:['Chấn Địa','Nện đất gây choáng. Nhảy hoặc lướt qua sóng.'],
  claw:['Thiết Trảo','Quét vuốt về phía trước. Né ngang khỏi vùng đỏ.'],
  leap:['Phi Thân','Rời vòng tròn trước khi Bạch Viên đáp xuống.'],
  rock:['Lạc Thạch','Đá bay theo đường vòng cung. Né khỏi điểm rơi.'],
  root:['Địa Phược','Nhảy qua rễ để tránh bị trói.'],
  vine:['Đằng Tiên','Lướt ngang tránh dây leo quất thẳng.'],
  mend:['Dẫn Sinh','Rút 3,5% máu tối đa để ngắt hồi máu.'],
  briar:['Kinh Cức','Gai mọc từ giữa ra hai bên.'],
  pack:['Lang Đàn','Gọi hai sói bọc sườn.'],
  howl:['Huyết Khiếu','Tránh bãi gai máu 3,6 giây.'],
  ram:['Liên Hoàn Húc','Húc hai lần, giảm 50% giáp trong 4 giây.'],
  tremor:['Địa Chấn','Nhảy qua vùng đá nứt.'],
  snare:['Mộc Trận','Gai độc chặn lối, giữ khoảng trống để lướt.'],
  veil:['Ẩn Phong','Ẩn thân rồi vồ từ sau.'],
  rake:['Phong Trảo','Né hai vệt vuốt chéo.'],
  gust:['Truy Phong','Né ngang đường lao tới.'],
  frost:['Hàn Nha','Tia băng trói chân 1 giây.'],
  bond:['Song Sinh','Hồi 5% máu cho Thanh Xà.'],
  seed:['Tam Mộc','Ba cây bảo hộ và hồi máu cho Yêu Vương. Phá hết để gỡ khiên.'],
  bloom:['Mộc Hóa','Hóa thân, tăng tốc và đánh rộng quanh thân.'],
  haven:['Sơn Hà','Tìm vòng ngọc an toàn hoặc lướt đúng lúc trận nổ.'],
  thicket:['Vạn Mộc','Cuồng nộ, liên tiếp dựng rừng gai dưới chân.']
};

export const isSerpent=kind=>kind==='jade' || kind==='ivory';
export const guardianKind=kind=>isSerpent(kind)?'twins':kind;

const skillTips={
  king:{vine:'Né ngang roi gai.',briar:'Nhảy qua hàng gai.',seed:'Phá ba cây hồi máu.',
    bloom:'Rời vòng chấn động.',haven:'Vào vòng ngọc.',thicket:'Né các đợt gai đỏ.'},
  treant:{briar:'Từ 50% máu, gai mọc từ giữa ra hai bên.'},
  panther:{snare:'Tránh bãi gai độc 3,6 giây.'},
  twins:{spit:'Né ngang tia độc xanh.',venom:'Tránh vũng độc tím 4,5 giây.'}
};

function guardian(name,kind,tip,ids,cooldowns) {
  return {name,kind,tip,skills:ids.map(id=>({
    id,name:skills[id][0],description:skillTips[kind]?.[id]??skills[id][1],
    ...(kind==='king' && {unlock:({seed:70,bloom:40,haven:40,thicket:15})[id]??100}),
    ...(kind==='twins' && {owner:id==='spit' || id==='venom'?'jade':'ivory'}),
    ...(cooldowns && {cooldown:cooldowns[id]})
  }))};
}

export const towerBosses=[
  guardian('Trúc Lâm Lang','wolf','Lách ngang cú lao rồi phản công từ sườn.',['rush','bite'],{rush:6,bite:2}),
  guardian('Thanh Độc Xà','cobra','Dẫn các vũng độc ra rìa sân để giữ lối đi.',['spit','venom'],{spit:4.5,venom:10.5}),
  guardian('Thiết Bì Hùng','bear','Nhảy qua sóng chấn động rồi áp sát.',['quake','claw'],{quake:10.5,claw:3.75}),
  guardian('Bạch Viên','ape','Né điểm rơi rồi phản công lúc Bạch Viên vừa tiếp đất.',
    ['leap','rock'],{leap:9,rock:4.5}),
  guardian('Thanh Mộc Thụ Yêu','treant','Dồn sát thương khi hoa nở để ngắt Dẫn Sinh.',
    ['root','vine','mend','briar'],{root:9,vine:4.5,mend:18,briar:7.5}),
  guardian('Huyết Nha Lang Vương','alpha','Diệt sói con, né gai và cú lao.',['pack','howl','rush','bite'],
    {pack:18,howl:10.5,rush:6,bite:3}),
  guardian('Độc Giác Tê','rhino','Để dành lướt cho cú húc thứ hai.',['ram','tremor','snare'],
    {ram:9,tremor:10.5,snare:7.5}),
  guardian('Tật Phong Báo','panther','Né dấu chân, lướt ngang cú vồ.',['veil','rake','gust','snare'],
    {veil:12,rake:4.5,gust:6,snare:9}),
  guardian('Thanh Xà – Bạch Xà','twins','Hạ Bạch Xà trước để ngắt hồi máu.',['spit','venom','frost','bond'],
    {spit:4.5,venom:10.5,frost:6,bond:12}),
  guardian('Thanh Mộc Yêu Vương','king','70% gọi Mộc Linh · 40% hóa thú · 15% cuồng nộ',
    ['vine','briar','seed','bloom','haven','thicket'],{vine:4.5,briar:6,bloom:7.5,haven:12,thicket:3})
];

// Balance is tied to the floor attempted, even when a weekly trial swaps its guardian.
// [HP, base attack, defence] from early Luyện Khí through Trúc Cơ.
const floorStats=[
  [560,16,4],[780,21,6],[1120,28,8],[1480,36,9],[2060,48,11],
  [2800,62,14],[3620,78,16],[4920,103,19],[6810,137,22],[9500,202,26]
];

export const kingIntroSeconds=3.8;
export const kingChangeSeconds={2:1,3:1.8,4:.75};
const rotation={
  cub:['bite'], ape:['leap','rock'],
  treant:['root','vine','mend'], alpha:['pack','howl','rush','bite'],
  rhino:['ram','tremor','snare'], panther:['veil','rake','gust','snare'],
  jade:['venom','spit'], ivory:['frost','bond'],
  king:['vine','briar','vine']
};
const lateTreant=['briar','vine','mend','root'];
const transformed=['bloom','vine','haven','briar'];
const frenzied=['thicket','vine','thicket','bloom','thicket','haven'];
const sizes={wolf:23,cobra:23,bear:28,ape:24,treant:31,alpha:30,rhino:34,panther:24,
  jade:22,ivory:22,king:36,cub:15,sapling:17};
const speeds={wolf:122,cub:139,cobra:84,bear:85,ape:118,treant:56,alpha:143,panther:164,jade:82,ivory:82,king:92,rhino:113};
const gustRange=369,frostRange=525;
const approach={rake:82,gust:gustRange,bite:42,claw:61,quake:76,bloom:87,tremor:83};
const rushRange=345,spitRange=538,ramRange=440;
export const hasGuardianArt=kind=>['wolf','cobra','bear','ape','treant','alpha','rhino','panther','twins','king'].includes(guardianKind(kind));
// Lay out the opening across the screen, away from the boss meter.
export const towerStart=guardian=>guardian===1?[589,282]:guardian===9?[480,320]:guardian===10?[550,320]:[602,320];
const floorPoint=(x,y)=>({x:clamp(x,128,832),y:clamp(y,104,536)});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const attackSpeed=modifier=>modifier==='fury'?1.15:1;

export function skillCooldown(skill,modifier) {
  return (skill.cooldown??0)/attackSpeed(modifier);
}

// Shared by the authoritative simulation and render interpolation.
export function leapPosition({x,y,tx,ty,age,windup}) {
  const fly=clamp((age/windup-.48)/.52,0,1);
  return {x:x+(tx-x)*fly,y:y+(ty-y)*fly,lift:Math.sin(fly*Math.PI)*85};
}

// Width is the radius of a swept disk, also used for endpoints in the telegraph.
export function insideThreat(action,point) {
  const {x,y,tx,ty,radius,skill}=action;
  if(skill==='haven') return Math.hypot(point.x-tx,point.y-ty)>radius;
  if(skill==='rock' || skill==='leap') return Math.hypot(point.x-tx,point.y-ty)<=radius;
  const dx=tx-x,dy=ty-y;
  const t=clamp(((point.x-x)*dx+(point.y-y)*dy)/(dx*dx+dy*dy || 1),0,1);
  return Math.hypot(point.x-x-t*dx,point.y-y-t*dy)<=radius;
}

// foe: cảnh truyện mượn bộ chiêu của một thủ vệ nhưng có tên, chỉ số và chỗ đứng riêng. stats xếp như floorStats.
export function createTowerBattle(floor,{level=floor,modifier,onDamage,onEvent,foe}={}) {
  const boss=towerBosses[floor-1];
  const [health,attack,defense]=foe?.stats??floorStats[level-1];
  const enemies=[],attacks=[],events=[];
  const status={stun:0,root:0,armorBreak:0};
  const ai=new Map();
  const haste=attackSpeed(modifier);
  let serial=0,elapsed=0,won=false;

  function notify(type,enemy,skill,text,point=enemy,extra={}) {
    const event={id:++serial,at:elapsed,type,enemyId:enemy.id,x:point.x,y:point.y,skill,text,...extra};
    events.push(event);
    onEvent?.(event);
  }

  function spawn(kind,name,x,y,hpRatio,delay,isBoss=true) {
    const maxHp=Math.round(health*hpRatio);
    const enemy={id:'tower-'+(++serial),name,kind,x,y,hp:maxHp,maxHp,boss:isBoss,defense,
      radius:sizes[kind],phase:1,facing:x<=480?1:-1,hidden:false,shield:false,
      moving:false,lift:0,hurt:0,windup:0,skill:'',bound:0};
    if(isBoss) {
      Object.assign(enemy,guardFor(maxHp));
      // Tam Mộc triggers once at 70% and has no recast timer.
      const own=boss.skills.filter(skill=>skill.cooldown && (!skill.owner || skill.owner===kind));
      enemy.cooldowns=Object.fromEntries(own.map(skill=>[skill.id,0]));
      enemy.cooldownDurations=Object.fromEntries(own.map(skill=>[skill.id,skillCooldown(skill,modifier)]));
    }
    enemies.push(enemy);
    ai.set(enemy,{wait:delay,index:0,cast:null,heal:1.5});
    return enemy;
  }

  // Flank the player so both raised hoods are visible below the HUD.
  if(boss.kind==='twins') {
    spawn('jade','Thanh Xà',244,348,.53,1);
    spawn('ivory','Bạch Xà',724,267,.47,2.3);
  } else if(boss.kind==='wolf') spawn(boss.kind,boss.name,345,282,1,1);
  else if(boss.kind==='king') spawn(boss.kind,boss.name,366,369,1,1);
  else spawn(boss.kind,foe?.name??boss.name,...foe?.at??[358,320],1,1);

  function heal(enemy,ratio,cap=1) {
    const amount=Math.min(Math.round(enemy.maxHp*ratio),Math.ceil(enemy.maxHp*cap)-enemy.hp);
    if(amount<=0 || !enemy.hp) return;
    enemy.hp+=amount;
    notify('heal',enemy,'mend','+'+amount,enemy,{amount});
  }

  function artifactHeal(hero,amount) {
    notify('heal',hero,'artifact','+'+amount,hero,{amount});
  }

  function cancel(enemy) {
    const state=ai.get(enemy);
    state.cast=null;
    enemy.windup=enemy.lift=0;
    enemy.hidden=false;
    enemy.skill='';
    for(const a of attacks) if(a.owner===enemy.id && (!a.resolved || !enemy.hp)) a.cancelled=true;
  }

  function transition(enemy,phase,label) {
    cancel(enemy);
    enemy.phase=phase;
    if(enemy.kind==='king') {
      enemy.phaseAt=elapsed;
      enemy.moving=false;
      // A burst cannot skip the reveal or the final rage cue.
      if(phase>=3) enemy.changing=kingChangeSeconds[phase];
    }
    Object.assign(ai.get(enemy),{index:0,wait:.85});
    notify('phase',enemy,enemy.kind==='treant'?'briar':phase===2?'seed':phase===3?'bloom':'thicket',label);
  }

  function phaseChange(enemy) {
    if(enemy.kind==='treant' && enemy.phase===1 && enemy.hp<=enemy.maxHp*.5) {
      transition(enemy,2,'Thụ Yêu gọi gai');
    }
    if(enemy.kind!=='king') return;
    const fraction=enemy.hp/enemy.maxHp;
    if(enemy.phase===1 && fraction<=.7) {
      transition(enemy,2,'Tam Mộc · Phá ba cây hộ mệnh');
      enemy.shield=true;
      for(const [x,y] of [[522,332],[232,337],[363,485]]) spawn('sapling','Mộc Linh',x,y,.052,0,false);
    } else if(enemy.phase===2 && fraction<=.4) {
      transition(enemy,3,'Yêu Vương hiện chân thân');
    } else if(enemy.phase===3 && fraction<=.15) {
      transition(enemy,4,'Cuồng nộ · Né gai đỏ');
    }
  }

  function defeat(enemy) {
    cancel(enemy);
    notify('death',enemy,'','');
    if(isSerpent(enemy.kind)) {
      // Preserve who fell first even if several snapshots are skipped.
      enemy.defeatedAt=elapsed;
      const mate=enemies.find(e=>e!==enemy && e.hp>0);
      if(mate?.skill==='bond') cancel(mate);
    }
    if(enemy.kind==='sapling' && !enemies.some(e=>e.kind==='sapling' && e.hp>0)) {
      enemies[0].shield=false;
      notify('phase',enemies[0],'seed','Khiên Mộc Linh đã vỡ');
    }
    if(!enemies.some(e=>e.boss && e.hp>0)) {
      won=true;
      for(const e of enemies) e.hp=0;
      attacks.length=0;
    }
  }

  function hit(id,amount,critical=false) {
    const enemy=enemies.find(e=>e.id===id);
    if(!enemy?.hp || enemy.hidden || enemy.shield || enemy.changing || !Number.isFinite(amount) || amount<=0) return 0;
    if (!critical && enemy.boss && !enemy.poise && enemy.stun>0) {
      critical=true;
      amount*=1.5;
    }
    const threshold=enemy.kind==='king'?[.7,.4,.15,0][enemy.phase-1]:0;
    const dealt=Math.min(Math.round(amount),enemy.hp-Math.floor(enemy.maxHp*threshold));
    if(dealt<=0) return 0;
    enemy.hp-=dealt;
    enemy.hurt=.15;
    notify('damage',enemy,'',String(dealt),enemy,{amount:dealt,critical});
    if(!enemy.hp) defeat(enemy);
    else {
      const state=ai.get(enemy);
      if(enemy.skill==='mend' && (state.cast.interrupt-=dealt)<=0) {
        cancel(enemy);
        state.wait=1.75;
        notify('phase',enemy,'mend','Đã ngắt Dẫn Sinh');
      }
      phaseChange(enemy);
      if (enemy.boss && !enemy.changing && !enemy.shield && drainGuard(enemy,dealt)) {
        cancel(enemy);
        enemy.stun=2;
        enemy.moving=false;
        notify('phase',enemy,'','Phá thế');
      }
    }
    return dealt;
  }

  function bind(id,seconds) {
    const enemy=enemies.find(e=>e.id===id);
    if(!enemy?.hp || enemy.hidden || enemy.shield || enemy.changing || !Number.isFinite(seconds)) return false;
    enemy.bound=Math.max(enemy.bound,Math.min(seconds,enemy.boss?.85:2));
    return true;
  }

  function stun(id,seconds) {
    const enemy=enemies.find(e=>e.id===id);
    if(!enemy?.hp || enemy.boss || enemy.shield || enemy.hidden) return;
    cancel(enemy);
    enemy.moving=false;
    enemy.stun=Math.max(enemy.stun??0,seconds);
  }

  function slow(id,seconds,fraction) {
    const enemy=enemies.find(e=>e.id===id);
    if(!enemy?.hp || enemy.boss || enemy.shield || enemy.hidden) return;
    const state=ai.get(enemy);
    state.slow={left:Math.max(state.slow?.left??0,seconds),rate:1-fraction};
  }

  function prepare(enemy,hero,skill,returning=false) {
    const state=ai.get(enemy);
    const {x,y,kind,phase}=enemy;
    const distanceToHero=distance(hero,enemy);
    const length=distanceToHero || 1;
    const useFacing=!distanceToHero && ['cobra','treant','rhino','alpha','panther','jade','ivory','king'].includes(kind);
    const dx=useFacing?enemy.facing:(hero.x-x)/length,dy=(hero.y-y)/length;
    const ahead=range=>floorPoint(x+dx*range,y+dy*range);
    const rage=kind==='king' && phase>=3;
    const speed=haste*(rage?1.17:1);
    let active,recovery=1.22;
    function mark(start,end,radius,windup,power,delay=0) {
      const action={id:++serial,owner:enemy.id,skill,x:start.x,y:start.y,tx:end.x,ty:end.y,
        radius,power,windup:windup/speed,age:-delay/speed,resolved:false};
      if((hasGuardianArt(kind) && kind!=='wolf') || kind==='cub') action.direction=directionFromVector(dx,dy) || enemy.facing;
      attacks.push(action);
      if(!active) active=action;
      return action;
    }
    const circle=(point,...args)=>mark(point,point,...args);
    const line=(range,...args)=>mark(enemy,ahead(range),...args);
    // Clip the ray at the first arena edge without rotating the aim near corners.
    const ray=(range,...args)=>{
      const edge=(at,dir,min,max)=>dir===0?Infinity:((dir>0?max:min)-at)/dir;
      const reach=Math.min(range,edge(x,dx,110,850),edge(y,dy,88,552));
      return mark(enemy,{x:x+dx*reach,y:y+dy*reach},...args);
    };
    const dash=(range,radius,windup,power)=>{
      const reach=Math.min(range,length+(skill==='ram'?118:54));
      const a=(kind==='wolf'?line:ray)(reach,radius,windup,power);
      a.travel=Math.max(.14,Math.hypot(a.x-a.tx,a.y-a.ty)/810);
    };
    switch(skill) {
      case 'rush': dash(rushRange,31,.75,1.13);recovery=.57;break;
      case 'bite': {
        const cub=kind==='cub',target=ahead(Math.min(30,length));
        circle(target,cub?35:45,.48,cub?.32:.65);
        if(!cub) circle(target,45,.5,.65,.31);
        recovery=cub?1.5:1.13;
        break;
      }
      case 'spit': ray(spitRange,27,.84,1.05);break;
      case 'frost': ray(frostRange,27,.96,.82);break;
      case 'venom': {
        const pool=circle(hero,65,1,.54);
        pool.duration=4.5;
        break;
      }
      case 'quake': circle(enemy,113,.96,1.35);recovery=1.6;break;
      case 'claw': circle(ahead(43),59,.64,1.06);break;
      case 'leap': mark(enemy,floorPoint(hero.x,hero.y),86,1.16,1.36);recovery=1.38;break;
      case 'rock': mark(enemy,hero,55,1.25,1.05);recovery=1.05;break;
      case 'root': circle(hero,58,.88,.71);recovery=.66;break;
      case 'vine': ray(645,34,.84,1.13);break;
      case 'mend':
        circle(enemy,57,2.4,0).interrupt=Math.ceil(enemy.maxHp*.035);
        break;
      case 'briar': case 'thicket': {
        const furious=skill==='thicket';
        state.briarHit=false;
        for(const i of [0,-1,1,-2,2]) {
          const offset=i*72;
          const point={x:hero.x-dy*offset,y:hero.y+dx*offset};
          if(point.x>80 && point.x<880 && point.y>62 && point.y<578) {
            const spike=circle(point,43,furious?.82:.98,1,Math.abs(i)*.08);
            if(i) spike.secondary=true;
          }
        }
        if(furious) recovery=.35;
        break;
      }
      case 'pack': {
        // Lock the portals at cast time so the pair appears exactly on its marks.
        const alive=enemies.filter(e=>e.kind==='cub' && e.hp);
        const portals=[1,-1].map(side=>floorPoint(x+dx*46-dy*side*87,y+dy*46+dx*side*87));
        if(alive.length) portals.sort((a,b)=>distance(b,alive[0])-distance(a,alive[0]));
        for(const point of portals.slice(0,2-alive.length)) {
          const secondary=!!active;
          const portal=circle(point,31,1,0);
          if(secondary) portal.secondary=true;
        }
        break;
      }
      case 'howl': case 'snare':
        circle(hero,60,.96,.69).duration=3.6;
        recovery=.35;
        break;
      case 'ram':
        dash(ramRange,39,.83,1.15);
        active.pass=returning?2:1;
        recovery=returning?1.36:.33;
        break;
      case 'tremor': circle(enemy,131,1.03,1.18);break;
      case 'veil': {
        const axis=directions[hero.direction]??directions[2];
        const point=floorPoint(hero.x-axis.x*51,hero.y-axis.y*51);
        const portal=circle(point,33,.88,0);
        portal.fromX=x;
        portal.fromY=y;
        enemy.hidden=true;
        recovery=.08;
        break;
      }
      case 'rake': circle(ahead(Math.min(39,length)),68,.65,1.33);recovery=.74;break;
      case 'gust': dash(gustRange,30,.66,1.17);break;
      case 'bond': {
        const jade=enemies.find(e=>e.kind==='jade' && e.hp);
        const link=mark(enemy,jade,14,1.32,0);
        link.direction=directionFromVector(jade.x-x,jade.y-y) || enemy.facing;
        break;
      }
      case 'bloom': circle(enemy,158,1.28,1.55);break;
      case 'haven': {
        const tx=hero.x>480?hero.x-90:hero.x+90;
        circle(floorPoint(tx,hero.y),65,2.2,2);
        break;
      }
    }
    state.wait=recovery/speed;
    state.cast=active;
    // Start once at windup. Both delayed bite impacts belong to this cast.
    if(enemy.cooldowns && !returning) enemy.cooldowns[skill]=enemy.cooldownDurations[skill];
    enemy.skill=skill;
    enemy.moving=false;
    const warning=skill==='haven'?'Vào vòng ngọc an toàn':skills[skill][0];
    notify('warning',enemy,skill,warning);
  }

  // Each wolf keeps one flank. At a wall turn the unavailable flank inward
  // instead of stacking the pair on top of the player's name and health.
  function flankPoint(hero,side) {
    const x=hero.x+side*51;
    if(x<128 || x>832) return floorPoint(hero.x,hero.y+(hero.y>320?-54:54));
    return floorPoint(x,hero.y+side*19);
  }

  function decide(enemy,hero,dt) {
    const state=ai.get(enemy);
    const {kind,phase}=enemy;
    enemy.hurt=Math.max(0,enemy.hurt-dt);
    enemy.bound=Math.max(0,enemy.bound-dt);
    const pace=state.slow?.rate??1;
    if(state.slow && (state.slow.left-=dt)<=0) state.slow=undefined;
    if(enemy.stun>0) {
      enemy.stun=Math.max(0,enemy.stun-dt);
      if (!enemy.stun && enemy.boss) enemy.poise=enemy.guard;
      return;
    }
    if(enemy.cooldowns) {
      for(const id in enemy.cooldowns) enemy.cooldowns[id]=Math.max(0,enemy.cooldowns[id]-dt);
    }
    if(enemy.changing>0) {
      enemy.changing=Math.max(0,enemy.changing-dt);
      return;
    }
    if(kind==='sapling') {
      state.heal-=dt;
      if(state.heal<=0) {
        heal(enemies[0],.003,.82);
        state.heal=2;
      }
      return;
    }
    if(state.cast) return;
    enemy.facing=hero.x<enemy.x?-1:1;
    let cycle=rotation[kind];
    if(kind==='treant' && phase>1) cycle=lateTreant;
    if(kind==='king' && phase>2) cycle=phase===3?transformed:frenzied;
    const range=distance(hero,enemy);
    let skill,chosen=state.index;
    if(state.returnRam) {
      // The second pass starts a new warning aimed at the player's new position.
      state.wait-=dt;
      if(state.wait<=0) {
        state.returnRam=false;
        prepare(enemy,hero,'ram',true);
      }
      return;
    }
    if(kind==='wolf') skill=enemy.cooldowns.rush>0?'bite':'rush';
    else if(kind==='bear') skill=enemy.cooldowns.quake>0?'claw':'quake';
    else if(kind==='cobra') {
      // Open with a straight shot, then place a pool as soon as it is ready.
      const poolReady=!enemy.cooldowns.venom && (state.index>0 || range>spitRange);
      skill=poolReady?'venom':'spit';
    } else if(enemy.cooldowns) {
      // Rotate through ready skills. Skip healing at full health and do
      // not stall a whole rotation waiting on the longest cooldown.
      for(let i=0;i<cycle.length;i++){
        const next=(state.index+i)%cycle.length;
        const id=cycle[next];
        if(enemy.cooldowns[id] || (id==='mend' && enemy.hp>=enemy.maxHp)) continue;
        if(id==='bond' && !enemies.some(e=>e.kind==='jade' && e.hp>0 && e.hp<e.maxHp)) continue;
        if(id==='pack' && enemies.filter(e=>e.kind==='cub' && e.hp).length>=2) continue;
        skill=id;
        chosen=next;
        break;
      }
    } else skill=cycle[state.index%cycle.length];
    const speed=speeds[kind]??0;
    const reach=skill==='rush'?rushRange:skill==='ram'?ramRange:
      !skill && (kind==='alpha' || kind==='rhino' || kind==='panther')?112:
      isSerpent(kind)?(skill==='spit'?spitRange:skill==='frost'?frostRange:skill?undefined:273):
      kind==='ape'?(skill==='leap'?385:skill==='rock'?560:112):
      kind==='king'?(skill==='vine'?645:skill==='bloom'?126:skill?undefined:phase>=3?96:215):
      kind==='treant'?(skill==='vine'?645:skill?undefined:224):
      kind==='cobra' && skill==='spit'?(enemy.cooldowns.spit?224:spitRange):approach[skill];
    enemy.moving=false;
    state.wait-=dt;
    // Keep the two ranged attackers on different sides of the hero when closing.
    let destination=kind==='cub'?flankPoint(hero,state.flank):hero;
    if(isSerpent(kind) && range>reach) {
      destination=floorPoint(hero.x,hero.y+(kind==='jade'?-110:110));
    }
    const gap=destination===hero?range:distance(enemy,destination);
    const stop=kind==='cub'?4:reach;
    const remaining=kind==='cub'?gap:range;
    // Allow for diagonal steps ending a fraction of a pixel outside melee range.
    const closing=remaining>stop+1e-6 && (enemy.cooldowns || kind==='cub' || state.wait>-3.5);
    if(stop && closing && state.wait<.65) {
      if(enemy.bound>0) return;
      const velocity=speed*pace*(kind==='king' && phase>=3?1.66:1);
      const step=Math.min(remaining-stop,velocity*dt);
      const target=floorPoint(enemy.x+(destination.x-enemy.x)*step/gap,enemy.y+(destination.y-enemy.y)*step/gap);
      if(kind==='cub' || isSerpent(kind)) enemy.direction=directionFromVector(destination.x-enemy.x,destination.y-enemy.y);
      enemy.moving=true;
      Object.assign(enemy,target);
      return;
    }
    if(skill && state.wait<=0 && !enemy.cooldowns?.[skill]) {
      state.index=chosen+1;
      prepare(enemy,hero,skill);
    }
  }

  function impact(enemy,a,hero) {
    const {skill,tx,ty}=a;
    const point={x:tx,y:ty};
    switch(skill) {
      case 'veil': case 'leap':
        Object.assign(enemy,floorPoint(tx,ty));
        enemy.hidden=false;
        enemy.lift=0;
        break;
      case 'mend': heal(enemy,.068);break;
      case 'bond': {
        const mate=enemies.find(e=>e.kind==='jade' && e.hp);
        if(mate) heal(mate,.05);
        break;
      }
      case 'pack': {
        const other=enemies.find(e=>e.kind==='cub' && e.hp);
        const cub=spawn('cub',foe?.cub??'Huyết Nha Lang',tx,ty,.063,a.secondary?.87:.6,false);
        ai.get(cub).flank=other?-ai.get(other).flank:ty>=hero.y?1:-1;
        break;
      }
    }
    if(a.power<=0) return;
    // The overlapping circles in a single wave count as one attack.
    const wave=skill==='briar' || skill==='thicket';
    if(wave && ai.get(enemy).briarHit) return;
    if((!a.travel && !insideThreat(a,hero)) || hero.dashing) return;
    if(hero.jumpHeight>=11 && ['quake','root','tremor','snare','howl','briar','thicket','venom'].includes(skill)) return;
    const raw=Math.round(attack*a.power);
    const received=onDamage?.(raw,a)??raw;
    if(received<=0) return;
    if(wave) ai.get(enemy).briarHit=true;
    if(skill==='ram') status.armorBreak=4;
    if(skill==='quake') status.stun=.83;
    if(skill==='root' || skill==='frost') status.root=1.08;
    notify('hurt',enemy,skill,String(received),hero,{amount:received});
  }

  function advance(a,hero,dt) {
    const enemy=enemies.find(e=>e.id===a.owner);
    if(!enemy?.hp || a.cancelled) return;
    a.age+=dt;
    const state=ai.get(enemy);
    const t=clamp(a.age/a.windup,0,1);
    if(state.cast===a) {
      enemy.windup=t;
      if(a.skill==='leap') Object.assign(enemy,leapPosition(a));
    }
    if(a.skill==='bond') {
      const jade=enemies[0];
      a.tx=jade.x;
      a.ty=jade.y;
    }
    const elapsedStrike=a.age-a.windup;
    if(elapsedStrike<0) return;
    if(a.travel && !a.resolved) {
      const fraction=Math.min(1,elapsedStrike/a.travel);
      const fromX=enemy.x,fromY=enemy.y;
      enemy.x=a.x+(a.tx-a.x)*fraction;
      enemy.y=a.y+(a.ty-a.y)*fraction;
      // A charge only strikes while the creature passes the player. Stepping
      // onto the empty part of the trail after it passes is safe.
      if(!a.passed && insideThreat({...a,x:fromX,y:fromY,tx:enemy.x,ty:enemy.y},hero)) {
        a.passed=true;
        impact(enemy,a,hero);
      }
      if(fraction<1) return;
    }
    if(!a.resolved) {
      a.resolved=true;
      if(a.skill==='ram' && a.pass===1) state.returnRam=true;
      if(state.cast===a) {
        state.cast=null;
        enemy.skill='';
        enemy.windup=0;
      }
      if(!a.secondary) notify('impact',enemy,a.skill,'',{x:a.tx,y:a.ty});
      if(!a.travel) impact(enemy,a,hero);
      a.nextTick=.71;
    } else if(a.duration && elapsedStrike>=a.nextTick && elapsedStrike<a.duration) {
      impact(enemy,a,hero);
      a.nextTick+=.71;
    }
  }

  function update(dt,hero) {
    if(!(dt>0 && Number.isFinite(dt))) return;
    // Short substeps prevent a delayed frame from skipping entire warmups or poison ticks.
    while(dt>0 && !won && hero.hp!==0) {
      const step=Math.min(1/30,dt);
      dt-=step;
      elapsed+=step;
      for(const key of Object.keys(status)) status[key]=Math.max(0,status[key]-step);
      while(events.length && elapsed-events[0].at>.36) events.shift();
      for(let i=enemies.length-1;i>=0;i--) {
        const enemy=enemies[i];
        if(enemy.hp>0) decide(enemy,hero,step);
        else if(!enemy.boss) {
          ai.delete(enemy);
          enemies.splice(i,1);
        }
      }
      for(let i=attacks.length-1;i>=0;i--) {
        const a=attacks[i];
        advance(a,hero,step);
        if(a.cancelled || a.age>a.windup+(a.travel??0)+(a.duration??.37)) attacks.splice(i,1);
      }
    }
  }

  function snapshot() {
    return {enemies:enemies.map(e=>e.cooldowns
      ? {...e,cooldowns:{...e.cooldowns},cooldownDurations:{...e.cooldownDurations}}
      : {...e}),attacks:attacks.filter(a=>!a.cancelled).map(a=>({...a})),
      elapsed,status:{...status},won,events:events.slice()};
  }
  return {enemies,attacks,events,status,hit,bind,stun,slow,update,snapshot,artifactHeal,
    get won(){return won;},get elapsed(){return elapsed;}};
}
