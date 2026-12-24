/* Nghe trận đánh từ tin máy chủ gửi về: ai mất máu, quái nào vận đòn, boss nào gầm. Chỉ phát tiếng, không đổi gì trong trận. */
import {huntSpecies} from '../maps/regional-hunts.js';

// Boss: tiếng gầm và tiếng chiêu theo loài.
const bosses={
  'van-moc':{roar:'roar-tree',blow:'boss-poison'}, 'xich-diem':{roar:'roar-ape',blow:'boss-fire'}, 'thien-loi':{roar:'roar-dragon',blow:'boss-thunder'},
  'ice-boss':{roar:'roar-beast',blow:'boss-ice'}, 'kun-boss':{roar:'roar-whale',blow:'boss-water'}, wolf:{roar:'roar-beast',blow:'boss-swipe',rate:1.22}
};
const plainKinds=new Set(['bite','swipe','swim','pounce']);
const hissing=/trung|chu$|hat$|nga|tam$/;
const struck=new Set(['windup','pounce','charge','dive']);
// Tuyết Lang dùng tên trạng thái riêng.
const wolfPhases={idle:'idle',chase:'chase',windup:'windup',lunge:'charge',bite:'charge',art:'charge',recover:'recovery'};
// Côn Tổ và dơi có hẳn một nhịp ra đòn, trúng ngay khi vào nhịp đó.
const landed={attack:'windup',bite:'bite-windup'};

/** play(tên,{x,y,gain,rate}); music: boss(), duel(). heard(): vừa có tiếng va chạm chưa. */
export function createWorldSound({play,heard,music,now=()=>performance.now()}) {
  let seen=new Map(), heroHp, lastMap, roaredAt=-Infinity, walked=0, foot;

  function blow(mob,id,species) {
    const theme=bosses[species?.trial] ?? bosses[id], skill=mob.attack?.index!==undefined ? species?.attacks[mob.attack.index] : undefined;
    const kind=mob.attack?.kind, at={x:mob.x,y:mob.y};
    if (theme) {
      if (skill?.basic || plainKinds.has(kind)) play('boss-swipe',{...at,rate:theme.rate});
      else {
        play('boss-slam',at);
        play(theme.blow,at);
      }
    } else play('mob-strike',{...at,gain:species?.elite ? 1.5 : 1,rate:species?.elite ? .82 : 1});
  }

  function creature(id,mob,before,species,hero,time) {
    const theme=bosses[species?.trial && species.rank==='boss' ? species.trial : id];
    const at={x:mob.x,y:mob.y}, near=Math.hypot(mob.x-hero.x,mob.y-hero.y);
    if (near>700) return;
    if (theme && mob.hp>0 && mob.phase!=='idle' && near<640) music.boss();
    if (!before) return;
    const lost=before.hp-mob.hp, share=mob.maxHp>0 ? lost/mob.maxHp : 0;
    if (before.hp>0 && !(mob.hp>0)) {
      play(theme ? 'boss-die' : 'mob-die',{...at,gain:species?.elite ? 1.35 : 1,rate:species?.elite ? .84 : 1});
      return;
    }
    // Máu tụt mà tay mình chưa kêu tiếng nào: chiêu tầm xa, đồng đội đánh, hoặc máy chủ xác nhận trễ.
    if (lost>0 && !heard()) play(share>.16 || theme && share>.015 ? 'sword-heavy' : 'sword-hit',{...at,gain:near<230 ? .85 : .5});
    if (!mob.phase || before.phase===mob.phase) return;
    if (mob.phase==='windup') {
      if (theme) {
        const skill=species?.attacks[mob.attack?.index], plain=skill?.basic || plainKinds.has(mob.attack?.kind);
        if (!plain) {
          play('boss-charge',at);
          if (time-roaredAt>7500) { roaredAt=time; play(theme.roar,{...at,rate:theme.rate}); }
        }
      } else play(hissing.test(species?.id ?? id) ? 'mob-hiss' : 'mob-growl',{...at,rate:species?.elite ? .78 : 1});
    } else if (mob.phase==='recovery' && struck.has(before.phase)) blow(mob,id,species);
    else if (landed[mob.phase] && landed[mob.phase]===before.phase) blow(mob,id,species);
    else if (theme && before.phase==='idle' && time-roaredAt>7500) { roaredAt=time; play(theme.roar,{...at,rate:theme.rate}); }
  }

  /** Gọi sau mỗi tin thế giới. */
  function observe({map,hero,hunts=[],worldBoss,wolf,bats=[]}) {
    if (!hero) return;
    if (map!==lastMap) { lastMap=map; seen=new Map(); heroHp=undefined; }
    const time=now(), next=new Map();
    const visit=(id,mob,species)=>{
      if (!mob) return;
      if (!mob.phase && wolfPhases[mob.state]) mob={...mob,phase:wolfPhases[mob.state]};
      const before=seen.get(id);
      creature(id,mob,before && before.generation===mob.generation ? before : undefined,species,hero,time);
      next.set(id,{hp:mob.hp,phase:mob.phase,generation:mob.generation});
    };
    for (const hunt of hunts) visit(hunt.id,hunt,huntSpecies.get(hunt.species));
    visit(map==='bac-minh' ? 'kun-boss' : 'ice-boss',worldBoss);
    visit('wolf',wolf);
    for (const bat of bats) visit('bat:'+bat.id,bat);
    seen=next;
    // Mình mất máu do quái, boss hay khí độc. Đòn PK đã có tiếng riêng ngay lúc trúng.
    const max=hero.player?.stats?.maxHp || 1, lost=(heroHp ?? hero.hp)-hero.hp;
    if (lost>max*.012 && hero.hp>0 && !heard()) play('hurt',{gain:.65+Math.min(.5,lost/max*2.5),rate:lost/max>.15 ? .86 : 1});
    heroHp=hero.hp;
  }

  const soft=new Set(['rung-tuyet','dong-bang-mach','sa-mac']);
  /** Gọi đều đặn: bước chân theo quãng đường thật. */
  function walk(hero,map) {
    if (!hero) return;
    const previous=foot;
    foot={x:hero.x,y:hero.y};
    if (!previous || hero.mounted || hero.jumpProgress!==undefined || hero.meditating || hero.hp<=0) { walked=0; return; }
    const moved=Math.hypot(foot.x-previous.x,foot.y-previous.y);
    if (moved>60) return;
    if (moved<.4) { walked=Math.min(walked,20); return; }
    walked+=moved;
    if (walked<34) return;
    walked%=34;
    play(soft.has(map) ? 'step-snow' : 'step');
  }
  return {observe,walk};
}
