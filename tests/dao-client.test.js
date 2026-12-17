import test from 'node:test';
import assert from 'node:assert/strict';
import {foundationTier} from '../src/characters/cultivation-tiers.js';
import {createPlayer} from '../src/characters/player.js';
import {createSwordsman} from '../src/characters/swordsman.js';
import {createTrainingTargets} from '../src/npcs/training-target.js';
import {createCombat} from '../src/skills/combat.js';
import {getSkillCatalog} from '../src/skills/skill-catalog.js';
import {createSkillCasting} from '../src/skills/skill-casting.js';
import {createSwordControls} from '../src/skills/sword-action-buffer.js';
import {daoSkills} from '../src/skills/dao-catalog.js';

const learned=getSkillCatalog('kiem-tu').map(skill=>skill.id);
const mastery={'ngu-kiem-phi-hong':60,'tang-phong-bo':60,'kiem-khi-ho-the':60};

function setup(dao,{passives=[],posts=[[560,502]],canWalk=()=>true,...options}={}) {
  let now=0;
  const casts=[];
  const world={canWalk,mapWidth:1200,mapHeight:900,leavesFootprint:()=>false,trainingPosts:createTrainingTargets(posts)};
  const input={axes:()=>({x:0,y:0})};
  const player=createPlayer(foundationTier,{savedSkills:{learned,sword:{dao,mastery,learned:passives,passives}}});
  const actor=createSwordsman([500,500],canWalk,world.leavesFootprint,input,undefined,player);
  const {hero}=actor;
  hero.direction=1;
  const fx={update(){},burst(){},scatterPowder(){},beginSwordWind(){},impact:{force:0},reducedEffects:{matches:true}};
  const hud={showStatus(){}};
  const casting=createSkillCasting(()=>now/1000);
  const combat=createCombat(actor,world,input,fx,hud,{announceDao:event=>casts.push(event),daoNow:()=>now,
    reduceSwordDash:ms=>casting.reduce(player,'tang-phong-bo',ms/1000),rollTrainingCritical:()=>1,...options});
  const controls=createSwordControls(combat,hero,{cancel(){}},{knockedOut:()=>false,active:()=>false},input,hud);
  function cast(id,aim) {
    return casting.castSkill(hero,daoSkills.find(skill=>skill.id===id),()=>controls.castDao(id,aim));
  }
  function advance(ms) {
    for (let step;ms>0;ms-=step) {
      step=Math.min(ms,10);
      now+=step;
      controls.advanceCombat(step/1000);
    }
  }
  return {controls,combat,cast,hero,casts,casting,posts:world.trainingPosts,advance,archive:player.skillBook.sword};
}

for (const [id,dao,ms,hits] of [
  ['tam-tai-phi-kiem','khi',4200,3],['truy-tinh-kiem','khi',1050,4],['thien-ha-dao-quyen','khi',5000,10],
  ['luu-tinh-kiem','anh',390,3],['phong-loi-bo-kiem','anh',500,2],['kinh-hong-nhat-thuan','anh',150,1],
  ['kim-cuong-tran-kiem','cuong',460,1]
]) {
  test(id+' dùng đúng nhịp trên cọc, tính khí và thông thạo một lần',()=>{
    const {hero,casts,cast,advance,posts,archive,controls}=setup(dao);
    const before=hero.qi;
    assert.ok(cast(id,controls.quickSwordAim(id)));
    assert.ok(hero.qi<before);
    assert.equal(cast(id),false);
    assert.equal(casts.length,1);
    advance(ms);
    assert.equal(posts[0].hitCount,hits);
    assert.equal(archive.xp(id),1);
  });
}

test('Bàn Thạch phản lực ngay, bấm lần nữa ngắt thế mà không tốn thêm khí',()=>{
  const {controls,combat,hero,cast,casts,advance}=setup('cuong');
  assert.ok(cast('ban-thach-kiem-the'));
  advance(300);
  let reflected;
  const hit=()=>combat.absorbMonsterDamage(100,{attackerId:'post:0',reflect:amount=>reflected=amount});
  assert.equal(hit(),60);
  assert.equal(reflected,20);
  assert.equal(controls.daoStatus().stacks,3);
  const qi=hero.qi;
  assert.ok(controls.releaseDao());
  assert.equal(hero.qi,qi);
  assert.equal(casts.at(-1).phase,'release');
  assert.equal(hit(),100);
  assert.equal(controls.daoStatus().defense,null);
});

test('Thủy Kính chỉ phản đòn bắn đầu tiên trong cửa sổ phòng thủ',()=>{
  const {cast,combat}=setup('cuong');
  assert.ok(cast('thuy-kinh-hoi-phong'));
  let reflected=0;
  const hit=projectile=>combat.absorbMonsterDamage(80,{projectile,attackerId:'post:0',reflect:n=>reflected+=n});
  assert.equal(hit(false),80);
  assert.equal(hit(true),0);
  assert.equal(hit(true),80);
  assert.equal(reflected,80);
});

test('Phong Lôi ngắm chéo, giới hạn bước và vệt kiếm tại tường',()=>{
  const {controls,combat,cast,hero,advance}=setup('anh',{canWalk:x=>x<571});
  const id='phong-loi-bo-kiem';
  const aim=controls.previewSwordAim(id,{x:600,y:600});
  assert.equal(aim.end.blocked,true);
  assert.ok(cast(id,aim));
  advance(500);
  const steps=combat.daoEffects.filter(event=>event.action==='dao-step');
  assert.equal(steps.length,2);
  assert.ok(hero.x<571 && hero.x>569);
  assert.equal(hero.y,hero.x);
  assert.equal(steps.at(-1).x,hero.x);
  assert.ok(Math.abs(aim.end.x-hero.x)<1);
});

test('Đổi đạo khóa tuyệt chiêu khác hệ, giữ nguyên tài nguyên',()=>{
  const {cast,hero,casting}=setup('anh');
  const before=hero.qi, id='thien-ha-dao-quyen';
  assert.equal(cast(id),false);
  assert.equal(hero.qi,before);
  assert.equal(casting.remaining(hero.player,id),0);
});

test('Khóa người chơi gửi id gốc, nhận hiệu ứng và điểm ấn từ máy chủ, không tập trên người chơi',()=>{
  const enemy={key:'p:foo',x:570,y:500,hp:100,radius:12,hit(){assert.fail('sát thương do máy chủ quyết định');}};
  const {controls,combat,casts,cast,archive,advance}=setup('anh',{posts:[],onlineHealth:()=>true,pvpActive:()=>true,
    flyingSwordTargets:()=>[enemy],flyingSwordLock:()=>enemy});
  const id='kinh-hong-nhat-thuan';
  assert.ok(cast(id,controls.quickSwordAim(id)));
  advance(150);
  assert.equal(casts[0].targetId,'foo');
  assert.equal(archive.xp(id),0);
  combat.syncDao({t:'dao-status',at:500,dao:'anh',stacks:0,marks:[{id:'foo',count:2,until:5500}],until:0});
  assert.equal(controls.daoStatus().marks[0].count,2);
  combat.syncDao({t:'dao',action:'dao-step',skill:id,a:'foo',x:500,y:500,origin:{x:570,y:500}},false);
  assert.equal(combat.daoEffects.at(-1).a,'foo');
});

test('Một lượt Truy Tinh chỉ đánh mở đầu một lần, kể cả khi có tinh bạo',()=>{
  const openings=[];
  const enemy={key:'enemy',x:570,y:500,hp:100,radius:12,hitDirect:(_multi,opening)=>openings.push(opening)};
  const {cast,advance}=setup('khi',{posts:[],flyingSwordTargets:()=>[enemy]});
  assert.ok(cast('truy-tinh-kiem'));
  advance(1100);
  assert.deepEqual(openings,[true,false,false,false]);
});

test('Đổi đạo xóa tầng tích cũ và không tự phục hồi khi đổi lại',()=>{
  const {cast,advance,archive,controls}=setup('khi');
  assert.ok(cast('truy-tinh-kiem'));
  advance(1100);
  assert.equal(controls.daoStatus().stacks,1);
  assert.ok(archive.setDao('cuong'));
  assert.equal(controls.daoStatus().stacks,0);
  assert.ok(archive.setDao('khi'));
  assert.equal(controls.daoStatus().stacks,0);
});

test('Ẩn tab không lướt xuyên địa hình hay phát bù sát thương khi quay lại',()=>{
  const {cast,combat,hero,posts,advance}=setup('anh');
  assert.ok(cast('phong-loi-bo-kiem'));
  combat.advanceAmbient(1);
  advance(600);
  assert.equal(hero.x,500);
  assert.equal(posts[0].hitCount ?? 0,0);
});

test('Bậc ba trong tháp tuân theo bộ chiêu và đồng hồ của trận đấu',async()=>{
  const {createTowerDuel}=await import('../src/tower/duel.js');
  const id='kim-cuong-tran-kiem';
  const player=createPlayer(foundationTier,{savedSkills:{learned,slots:['kiem-khi',id],sword:{dao:'cuong',mastery}}});
  const duel=createTowerDuel(player,{floor:1});
  assert.ok(duel.receive({x:0,y:0,act:id}));
  assert.equal(duel.receive({x:0,y:0,act:'dao-release'}),false);
  duel.advance(.4);
  assert.equal(duel.receive({x:0,y:0,act:id}),false);
  assert.equal(duel.receive({x:0,y:0,act:'tam-tai-phi-kiem'}),false);
  assert.equal(duel.snapshot().hero.dao.dao,'cuong');
});

test('Thiên Hà đổi làn khi chạy ngang, quay lưng và trở về làn cũ',()=>{
  const {controls,cast,hero,advance,posts}=setup('khi',{posts:[[600,500],[600,600],[400,600]]});
  const id='thien-ha-dao-quyen';
  assert.ok(cast(id,controls.quickSwordAim(id)));
  const counts=()=>posts.map(post=>post.hitCount??0);
  advance(350);
  assert.deepEqual(counts(),[1,0,0]);
  hero.y=600;
  hero.direction=-1;
  advance(1000);
  assert.deepEqual(counts(),[1,2,0]);
  hero.y=500;
  advance(3650);
  assert.deepEqual(counts(),[8,2,0]);
});
