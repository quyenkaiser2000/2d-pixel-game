import {swordDomainContains,swordDomainTiming} from '../skills/sword-domain.js';
import {domainGrade} from '../skills/tuyet-hoc.js';
import {swordArts} from '../skills/sword-arts.js';
import {heavenBladeEffect,heavenBladeTiming} from '../skills/heaven-blade.js';
import {swordSweepEffect} from '../skills/sword-sweep.js';
import {daoAim} from '../skills/dao-combat.js';

/* Bộ não của bóng. Mỗi nhịp nó đọc trận như một người chơi giỏi:
   1. đòn nào sắp trúng mình: đi bộ ra được thì đi, không kịp thì lướt đúng lúc hoặc bật hộ thể;
   2. đối thủ đang hở (choáng, đang kẹt trong chiêu, vừa hết thể lực) thì tung chiêu nặng nhất kịp trúng;
   3. đối thủ đang bật hộ thể thì dùng chiêu rẻ để phá, giữ chiêu nặng lại;
   4. không có gì thì giữ khoảng cách, đi vòng, áp sát chém thường khi có cơ hội.
   Nó chỉ thấy thứ người chơi thấy: vùng đòn trên đất, dáng ra chiêu, đối thủ đang choáng hay bật hộ thể. Lúc đòn trúng và
   mép vùng nó phải ước chừng, có sai số. Nó không biết thể lực, hồi chiêu hay đối thủ còn kẹt bao lâu.
   Nó chỉ gửi lệnh như bàn phím. Bậc càng cao thì phản xạ càng nhanh, ngắm càng chuẩn và càng ít bỏ sót.
   react: giây từ lúc thấy đòn tới lúc phản ứng. miss: tỷ lệ bỏ sót một đòn. breath: né xong bao lâu mới né tiếp được.
   timing, edge: sai số khi ước lúc đòn trúng (giây) và mép vùng (px). */
const levels = [
  {react:.33,think:.20,aimError:18,miss:.42,breath:2,timing:.18,edge:22,patience:.40,press:.65},
  {react:.28,think:.16,aimError:15,miss:.31,breath:1.5,timing:.13,edge:16,patience:.43,press:.76},
  {react:.24,think:.13,aimError:12,miss:.22,breath:1.2,timing:.09,edge:11,patience:.45,press:.85}
];
const arena = {left:112,right:848,top:90,bottom:550};
const inside = p => p.x>=arena.left && p.x<=arena.right && p.y>=arena.top && p.y<=arena.bottom;
const gap = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const headings = Array.from({length:16},(_,i)=>({x:Math.cos(i*Math.PI/8),y:Math.sin(i*Math.PI/8)}));
const rest = {x:0,y:0};
// Tốc độ đi bộ dọc chậm hơn ngang vì mặt sàn nghiêng.
const walkY = .75, dashReach = 96, dashSafe = .16;

export function createShadowMind(self,foe,{rank=1,random=Math.random,record=()=>{}}={}) {
  const skill = levels[rank-1], me = self.hero, you = foe.hero;
  const domain = domainGrade(rank), domainRadius = 280*domain.scale;
  let clock = 0, nextThought = 0, move = rest, circle = random()<.5 ? 1 : -1, circleUntil = 0, chargeUntil, chargePlan;
  let pace = 98, last = {x:me.x,y:me.y}, foeLast = {x:you.x,y:you.y}, drift = {x:0,y:0}, retreatUntil = 0, swinging = 0;
  const ignored = new Map();
  let ignoredSerial = 0;

  function send(act,center) {
    let ok = self.receive({x:move.x,y:move.y,lock:'shadow',act,center});
    if (act==='dash') ok = self.combat.dash.active || self.combat.dash.requested>0;
    if (ok && (act==='dash' || act==='charge' || act==='cancel' || act==='dao-release')) record(act);
    return ok;
  }

  // Đo tốc độ thật của hai bên, vì trang bị và linh thú làm đổi tốc độ.
  function observe(dt) {
    const v = gap(me,last)/dt;
    if (v>20 && v<230 && !self.combat.dash.active) pace += (Math.min(190,v)-pace)*.1;
    const k = Math.min(1,dt*9);
    const jump = gap(you,foeLast)/dt;
    const seen = jump<260 ? {x:(you.x-foeLast.x)/dt,y:(you.y-foeLast.y)/dt} : drift;
    drift = {x:drift.x+(seen.x-drift.x)*k,y:drift.y+(seen.y-drift.y)*k};
    last = {x:me.x,y:me.y};
    foeLast = {x:you.x,y:you.y};
  }
  const ahead = seconds => {
    const p = {x:you.x+drift.x*seconds,y:you.y+drift.y*seconds};
    return {x:Math.min(arena.right,Math.max(arena.left,p.x)),y:Math.min(arena.bottom,Math.max(arena.top,p.y))};
  };

  /* Đôi mắt: thứ duy nhất đọc từ đối thủ. Mỗi đòn được ước một lần, sai số giữ nguyên tới khi đòn qua. */
  const guesses = new WeakMap();
  const spread = () => random()+random()-1;
  function seenThreats() {
    return foe.combat.threats().filter(t=>t.age>=skill.react).map(t=>{
      if (!guesses.has(t.center)) guesses.set(t.center,{late:spread()*skill.timing*1.5,wide:spread()*skill.edge*1.5});
      const {late,wide} = guesses.get(t.center);
      return {...t,start:Math.max(0,t.start+late),end:t.end+late,inside(p,slack=0) {
        const margin = slack+wide;
        if (margin>=0) return t.inside(p,margin);
        // Ước vùng nhỏ hơn thật: chỗ sát mép tưởng là đã thoát.
        const dx = p.x-t.center.x, dy = p.y-t.center.y, d = Math.hypot(dx,dy) || 1;
        return t.inside({x:p.x-dx/d*margin,y:p.y-dy/d*margin},0);
      }};
    });
  }
  // Trạng thái nhìn thấy được, nhận ra sau một nhịp phản xạ. since: nó đã thấy trạng thái đó bao lâu.
  const sight = {stunned:-1,casting:-1,guard:-1};
  function look(dt) {
    const shown = {stunned:Boolean(you.stunned),casting:Boolean(foe.combat.spiritCasterPose()),guard:foe.guarding()};
    for (const key in sight) sight[key] = shown[key] ? Math.max(0,sight[key])+dt : -1;
  }
  const sees = key => sight[key]>=skill.react;
  // Choáng thường khoảng một giây, dáng ra chiêu khoảng nửa giây: đoán phần còn lại, không biết chính xác.
  const stuckFor = () => Math.max(sees('stunned') ? Math.max(.12,1-sight.stunned) : 0,sees('casting') ? Math.max(.08,.5-sight.casting) : 0);

  // Mỗi đòn chỉ được "bỏ sót" một lần, theo xác suất của bậc.
  function noticed(threat) {
    const key = threat.center;
    if (!ignored.has(key)) {
      ignored.set(key,random()<skill.miss);
      if (++ignoredSerial%40===0) for (const old of [...ignored.keys()].slice(0,20)) ignored.delete(old);
    }
    return !ignored.get(key);
  }

  function escape(threats,at) {
    // Hướng nào ra khỏi mọi vùng kịp lúc mà vẫn còn gần đối thủ nhất.
    let best, score = -Infinity;
    for (const h of headings) {
      for (const [mode,reach] of [['walk',Math.max(0,at)*pace],['dash',dashReach]]) {
        const p = {x:me.x+h.x*reach,y:me.y+h.y*reach*(mode==='walk' ? walkY : .8)};
        if (!inside(p) || threats.some(t=>!t.homing && t.inside(p,7))) continue;
        const value = (mode==='walk' ? 60 : 0)-Math.abs(gap(p,you)-95)*.35-(gap(p,{x:480,y:320})*.06);
        if (value>score) { score = value; best = {h,mode}; }
      }
    }
    return best;
  }

  // Né xong phải lấy lại nhịp mới né đòn khác được. Đây là chỗ hở để người chơi nhử rồi đánh tiếp.
  let dodging, breathUntil = 0;
  function defend() {
    const seen = seenThreats().filter(t=>noticed(t));
    if (dodging && !seen.some(t=>t.center===dodging)) { dodging = undefined; breathUntil = clock+skill.breath; }
    const threats = clock<breathUntil ? [] : seen;
    const mine = threats.filter(t=>t.homing ? t.start<.9 : t.inside(me,6));
    if (!mine.length || self.guarding()) return false;
    dodging ??= mine[0].center;
    const {combat} = self, dashReady = me.stamina>=20 && combat.dash.cooldown<=.02 && !combat.dash.active;
    const guard = self.arsenal().find(s=>s.action==='sword-guard' && self.canCast(s));
    const worst = mine.reduce((a,b)=>b.power>a.power ? b : a);
    const first = Math.min(...mine.map(t=>t.start));
    const way = escape(threats,first-.02);
    if (chargeUntil!==undefined && first<.5) { send('cancel'); chargeUntil = undefined; }
    if (worst.homing) {
      // Phi kiếm chốt chỗ đứng lúc rời vòng: chạy liên tục là trượt gần hết, hộ thể đỡ trọn.
      if (guard && worst.start<.5 && send('sword-guard')) return true;
      const h = headings.map(d=>({d,v:inside({x:me.x+d.x*70,y:me.y+d.y*50}) ? Math.abs(d.x*(you.y-me.y)-d.y*(you.x-me.x))/(gap(me,you)||1)+(d.x*move.x+d.y*move.y)*.8 : -9}))
        .reduce((a,b)=>b.v>a.v ? b : a).d;
      move = h;
      return true;
    }
    if (way?.mode==='walk') { move = way.h; return true; }
    // Lướt miễn đòn trong chốc lát: canh đúng lúc đòn chạm, hoặc lướt hẳn ra ngoài.
    if (way?.mode==='dash' && dashReady && (first<.24 || worst.kind==='domain' && worst.start<=.3)) {
      move = way.h;
      send('dash');
      return true;
    }
    if (guard && worst.power>=2 && first<.7 && send('sword-guard')) return true;
    if (dashReady && first<=dashSafe && worst.power>=.45) {
      const h = headings.find(d=>inside({x:me.x+d.x*dashReach,y:me.y+d.y*dashReach*.8}) && (d.x*(you.x-me.x)+d.y*(you.y-me.y))<0) ?? headings[0];
      move = h;
      send('dash');
      return true;
    }
    const parry = self.arsenal().find(s=>['ban-thach-kiem-the','thuy-kinh-hoi-phong'].includes(s.action) && self.canCast(s));
    if (parry && first<.4 && send(parry.action)) return true;
    if (way) { move = way.h; return true; }
    return false;
  }

  // Khả năng trúng: đối thủ kẹt càng lâu so với độ trễ của chiêu thì càng chắc.
  function odds(delay,radius) {
    const stuck = stuckFor();
    if (stuck>=delay-.08) return 1;
    const speed = Math.max(70,Math.hypot(drift.x,drift.y));
    const free = delay-stuck-.22;
    return Math.max(.08,Math.min(.95,radius/(Math.max(.05,free)*speed+24)));
  }

  function options(distance) {
    const list = [];
    const add = (item,value,delay,chance,{center,charge,self:own=false}={}) => list.push({item,value,delay,chance,center,charge,own});
    for (const item of self.arsenal()) {
      if (!item.action || item.action==='basic-attack' || item.action==='sword-guard' || !self.canCast(item)) continue;
      const aim = seconds => { const p = ahead(seconds*.55), e = skill.aimError; return {x:p.x+(random()-.5)*2*e,y:p.y+(random()-.5)*2*e}; };
      switch (item.action) {
        case 'sword-domain':
          if (distance<domainRadius*.62) add(item,8*domain.damage+4,.78,Math.min(.95,.5+.5*(1-distance/domainRadius)+(sees('casting') ? .2 : 0)));
          break;
        case 'sword-sweep':
          if (distance<swordSweepEffect.radius*.86) add(item,5.2,swordSweepEffect.strikeAt,odds(swordSweepEffect.strikeAt,58),{center:aim(.5)});
          break;
        case 'heaven-blade':
          if (distance<heavenBladeEffect.length*.92) add(item,4.1,heavenBladeTiming.strike,odds(heavenBladeTiming.strike,17),{center:aim(.9)});
          break;
        case 'heaven-sword': {
          const {range} = item.effect;
          if (distance<range*.95) add(item,4.4,.88,odds(.88,66),{center:aim(.88)});
          break;
        }
        case 'myriad-swords':
          if (distance<swordArts['myriad-swords'].effect.range*.95) add(item,9,1.08,Math.min(.9,odds(1.5,70)+(self.combat.threats().some(t=>t.kind==='domain') ? .12 : 0)),{center:aim(1.1)});
          break;
        case 'star-vortex':
          if (distance<swordArts['star-vortex'].effect.range*.95) add(item,3.4,1.2,odds(1.4,78),{center:aim(.6)});
          break;
        case 'moon-sword':
          if (distance<96) add(item,3,.6,.55);
          break;
        case 'flying-sword':
          if (distance<140) add(item,4.6,.9,Math.max(.5,odds(1,40)));
          break;
        case 'guardian-sword': add(item,2.6,.2,.9,{self:true}); break;
        case 'sword-lunge':
          if (distance<128) add(item,1.6,.1,.72,{center:{x:you.x,y:you.y}});
          break;
        case 'rift-slash':
          if (distance<176) add(item,distance<110 ? 2.4 : 3.6,.25,.6,{center:{x:you.x,y:you.y},charge:distance<90 ? 0 : .35+.7*random()});
          break;
        default: {
          const profile = daoAim(item.action);
          if (!profile || ['ban-thach-kiem-the','thuy-kinh-hoi-phong'].includes(item.action)) break;
          const reach = profile.type==='self' ? (item.id==='tam-tai-phi-kiem' ? 400 : profile.range) : profile.range;
          const total = (item.damageStages ?? []).reduce((sum,s)=>sum+s.damageMultiplier*(s.count ?? 1),0) || 1.5;
          if (distance<reach*.92) add(item,Math.min(6,total),profile.pulses[0]/1000 || .1,profile.type==='target' ? .8 : .6,
            {center:profile.type==='self' ? undefined : {x:you.x,y:you.y},self:item.id==='tam-tai-phi-kiem'});
        }
      }
    }
    return list;
  }

  function attack(distance) {
    const {combat} = self;
    if (combat.castLockLeft()>0 || combat.dash.active || me.jumpProgress!==undefined) return false;
    const shielded = sees('guard'), stunned = sees('stunned');
    // Đang có đòn sắp rơi vào mình thì đừng tự khóa chân bằng chiêu chậm.
    const danger = seenThreats().filter(t=>!t.homing && t.inside(me,8)).reduce((s,t)=>Math.min(s,t.start),9);
    const pool = options(distance).filter(o=>o.delay<danger || o.own);
    if (self.artifactReady() && (me.hp<me.player.stats.maxHp*.55 || stunned)) send('artifact');
    if (shielded) {
      // Phá hộ thể bằng chiêu rẻ nhất.
      const cheap = pool.filter(o=>!o.own && o.value<3.5).sort((a,b)=>a.value-b.value)[0];
      return cheap ? cast(cheap) : false;
    }
    let best, score = 0;
    for (const o of pool) {
      const v = o.value*o.chance/(1+.12*o.delay)*(o.own ? .8 : 1);
      const worth = o.own || o.value<2 || o.chance>=skill.patience || stunned;
      if (worth && v>score) { score = v; best = o; }
    }
    // Để dành chân khí cho hộ thể khi đang yếu máu.
    if (best && me.qi-best.item.qiCost<14 && me.hp<me.player.stats.maxHp*.4 && best.chance<.7) return false;
    return best ? cast(best) : false;
  }

  function cast({item,center,charge}) {
    if (item.action==='rift-slash') {
      if (!charge) return send('rift-slash',center);
      if (!send('charge')) return false;
      chargeUntil = clock+charge;
      chargePlan = item;
      return true;
    }
    return send(item.action,center);
  }

  function steer(distance) {
    if (clock>circleUntil) { circle = random()<.45 ? -circle : circle; circleUntil = clock+.7+random()*1.6; }
    const dx = (you.x-me.x)/(distance||1), dy = (you.y-me.y)/(distance||1);
    const own = self.combat.threats().find(t=>t.kind==='domain');
    const heavy = self.arsenal().some(s=>s.action!=='basic-attack' && s.action!=='sword-guard' && self.canCast(s));
    let want = sees('stunned') ? 48 : sees('guard') ? 150 : clock<retreatUntil ? 165 : heavy ? 78 : 60;
    // Kiếm Vực của mình đang mở: đứng về phía lối thoát để giữ đối thủ trong trận.
    if (own) want = 45;
    else if (self.arsenal().some(s=>s.action==='sword-domain' && self.canCast(s))) want = Math.min(want,domainRadius*.45);
    const pull = Math.max(-1,Math.min(1,(distance-want)/42));
    let x = dx*pull-dy*circle*(1-Math.abs(pull)*.55), y = dy*pull+dx*circle*(1-Math.abs(pull)*.55);
    // Không để bị dồn vào góc.
    const wall = 70;
    if (me.x<arena.left+wall) x += (arena.left+wall-me.x)/wall;
    if (me.x>arena.right-wall) x -= (me.x-arena.right+wall)/wall;
    if (me.y<arena.top+wall) y += (arena.top+wall-me.y)/wall;
    if (me.y>arena.bottom-wall) y -= (me.y-arena.bottom+wall)/wall;
    const n = Math.hypot(x,y) || 1;
    move = {x:x/n,y:y/n};
    // Đừng đi vào vùng đòn đang mở.
    const zones = seenThreats().filter(t=>!t.homing && t.kind!=='melee');
    if (zones.length) {
      const next = {x:me.x+move.x*30,y:me.y+move.y*22};
      if (zones.some(t=>t.inside(next,8) && !t.inside(me,0))) move = {x:-move.x*.3,y:-move.y*.3};
    }
  }

  function think(dt) {
    observe(dt);
    look(dt);
    clock += dt;
    if (!(me.hp>0) || !(you.hp>0)) return;
    if (self.battle.status.stun>0 || self.combat.statusLeft()>0) { move = rest; self.receive({...rest,lock:'shadow'}); return; }
    const distance = gap(me,you);
    if (chargeUntil!==undefined && clock>=chargeUntil) {
      chargeUntil = undefined;
      if (!send(chargePlan.action,{x:you.x,y:you.y})) send('cancel');
    }
    if (clock<nextThought) { self.receive({x:move.x,y:move.y,lock:'shadow'}); return; }
    nextThought = clock+skill.think*(.8+.4*random());
    if (defend()) { self.receive({x:move.x,y:move.y,lock:'shadow'}); return; }
    steer(distance);
    if (chargeUntil===undefined && random()<=skill.press) {
      if (attack(distance)) return;
      const {fight} = self.combat;
      const reachable = distance<(sees('guard') ? 74 : 82);
      if (reachable && clock>=swinging && !self.combat.castLockLeft()) {
        send('basic-attack');
        // Hết chuỗi ba thức thì lùi một nhịp, tránh bị bắt bài.
        if (fight.index===2) { swinging = clock+.3+random()*.5; if (random()<.4) retreatUntil = clock+.5+random()*.6; }
      } else if (distance>190 && me.stamina>=70 && !seenThreats().length && random()<.25) send('dash');
    }
    self.receive({x:move.x,y:move.y,lock:'shadow'});
  }
  return {think,move:()=>({...move})};
}
