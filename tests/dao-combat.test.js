import assert from 'node:assert/strict';
import {test} from 'node:test';
import {daoSkills} from '../src/skills/dao-catalog.js';
import {canCastDao, createDaoState, daoActive, daoAim, daoDefense, daoImpact, daoRangeScale,
  daoStatus, isDaoSkill, releaseDaoGuard, startDaoCast, tickDao} from '../src/skills/dao-combat.js';

const point = (x, y = 0) => ({x, y});
const enemy = (id, x, y, extra) => ({id, ...point(x, y), ...extra});

function fight(dao, passives = [], level = 3) {
  const state = createDaoState(), hits = [], moves = [];
  const opts = {
    now:0, origin:point(0), dao, level, equipped:id => passives.includes(id),
    targets:[], random:() => 1,
    hit({cast,target,push,dx,dy,critical,multiplier}) {
      const result = daoImpact(state,{...opts,id:cast.id,cast,target,multiplier,critical});
      hits.push({id:target.id, index:cast.index, chain:!!cast.chain, rain:!!cast.rain,
        power:result.multiplier, critical:result.critical, refund:result.refundQi, push, dx, dy});
    },
    move(to) { moves.push(to); return opts.origin = to; }
  };
  return {state,opts,hits,moves,
    start:(id,extra) => startDaoCast(state,{...opts,id,...extra}),
    tick(now) { opts.now = now; tickDao(state,opts); },
    defend:(now, extra) => daoDefense(state,{...opts,now,damage:100,hp:500,maxHp:500,...extra}),
    hit:(id,target,extra) => daoImpact(state,{...opts,id,target,cast:{},multiplier:1,...extra}),
    status:() => daoStatus(state,opts.now)};
}

test('Đủ chín chiêu của ba đạo và năm võ kỹ Trúc Cơ, chỉ tuyệt kỹ khóa theo đạo và thử luyện. Không nhận tọa độ hỏng', () => {
  assert.equal(daoSkills.filter(skill => skill.dao).length, 9);
  assert.equal(daoSkills.length, 14);
  for (const {id,dao,daoLevel,effect} of daoSkills) {
    assert.ok(isDaoSkill(id));
    assert.equal(daoAim(id).range, effect.range);
    assert.equal(canCastDao(id,{dao,level:3}), true);
    assert.equal(canCastDao(id,{dao,level:2}), daoLevel !== 3);
    assert.equal(canCastDao(id,{dao:null,level:3}), daoLevel !== 3);
  }
  const f = fight('anh');
  for (const id of ['constructor','kiem-khi',null]) assert.equal(f.start(id), null);
  for (const aim of [point(0),point(NaN),point(2, Infinity)]) assert.equal(f.start('luu-tinh-kiem',{aim}), null);
  assert.equal(f.start('tam-tai-phi-kiem',{origin:point(null)}), null);
  assert.equal(daoActive(f.state,0), false);
});

test('Tam Tài đổi mục tiêu mỗi lần phóng, theo vị trí mới của người dùng', () => {
  const f = fight('khi');
  const targets = [enemy('a', 60),enemy('b', 80),enemy('c', 210)];
  f.opts.targets = () => targets.values();
  f.start('tam-tai-phi-kiem');
  f.tick(179);
  assert.equal(f.hits.length, 0);
  f.tick(180);
  targets[0].hp = 0;
  f.tick(2180);
  f.opts.origin = point(200);
  f.tick(4180);
  f.tick(6000);
  assert.deepEqual(f.hits.map(hit => hit.id), ['a','b','c']);
  assert.equal(f.hits[0].power, 1.05);
  assert.equal(f.status().stacks, 2);
  assert.equal(daoActive(f.state,6000), false);
});

test('Truy Tinh chỉ nổ sau ba lần đánh trúng cùng mục tiêu, kể cả khi cập nhật muộn', () => {
  const f = fight('khi');
  f.opts.targets = [enemy('a',20),enemy('b',200),enemy('c',201),enemy('d',2,0,{protected:true})];
  const cast = targetId => f.start('truy-tinh-kiem',{targetId});
  for (const id of ['c','d','missing']) assert.equal(cast(id), null);
  assert.deepEqual(cast('b').aim, point(200));
  f.tick(1040);
  f.tick(1040);
  assert.deepEqual(f.hits.map(hit => [hit.id,hit.power]), [['b',.65],['b',.65],['b',.65],['b',1.85]]);
  assert.equal(cast().targetId, 'a');
  f.tick(1220);
  f.opts.targets[0].x = 201;
  f.tick(1520);
  f.opts.targets[0].x = 20;
  f.tick(2080);
  assert.equal(f.hits.length, 6);
  cast('a');
  f.opts.targets[0].generation = 2;
  f.tick(3200);
  assert.equal(f.hits.length, 6);
  cast('a');
  const apply = f.opts.hit;
  f.opts.hit = event => event.cast.index === 1 ? false : apply(event);
  f.tick(4500);
  assert.equal(f.hits.length, 8);
});

test('Thiên Hà đánh mười nhịp theo vị trí mới và hướng ban đầu, mỗi quái chỉ một lần mỗi nhịp', () => {
  const f = fight('khi',['kiem-hai-vo-bien']);
  f.opts.targets = [enemy('a',40,50),enemy('a',40,80),enemy('b',42,50),enemy('b',0,250),enemy('c',0,-1)];
  const cast = f.start('thien-ha-dao-quyen',{aim:point(0,40)});
  assert.deepEqual(cast.aim,point(0,210));
  assert.equal(daoRangeScale(f.opts),1.15);
  f.tick(350);
  assert.equal(f.hits.length, 1);
  f.opts.origin = point(400);
  f.opts.targets.push(enemy('d',400,211,{radius:3}),enemy('d',400,200),enemy('e',400,-5));
  f.tick(5000);
  assert.deepEqual(f.hits.map(h=>h.id),['a',...Array(9).fill('d')]);
  assert.deepEqual(cast.origin,point(0));
  assert.deepEqual(cast.aim,point(0,210));
  assert.equal(f.hits.filter(hit => hit.id === 'c').length, 0);
  assert.ok(f.hits.every(h => h.power === .72 && h.push === 8 && h.dx === 0 && h.dy === 1));
});

test('Ngưng Tụ chỉ đếm mục tiêu mới, mưa kiếm sau 180ms không tự tích tầng hay hoàn khí lần hai', () => {
  const f = fight('khi',['van-kiem-dong-nguyen','khi-quan-truong-hong']);
  const cast = {};
  const target = enemy('a',40);
  for (const id of ['a','a','b','c','d']) f.hit('ngu-kiem-phi-hong', enemy(id,40), {cast});
  assert.equal(f.status().stacks, 3);
  f.hit('kiem-khi',target);
  f.hit('kiem-khi',target);
  assert.equal(f.status().stacks, 5);
  f.opts.targets = [target,enemy('b',105),enemy('c',106)];
  f.start('tam-tai-phi-kiem');
  f.tick(180);
  assert.equal(f.hits[0].refund,7);
  assert.equal(f.status().stacks,0);
  f.tick(359);
  assert.equal(f.hits.length, 1);
  f.tick(360);
  assert.deepEqual(f.hits.slice(1).map(h => [h.id,h.power,h.rain,h.refund]), [['a',1,true,0],['b',1,true,0]]);
  assert.equal(f.status().stacks,0);
  const basic = fight('khi',[],1);
  for (const id of ['a','b','c']) basic.hit('ngu-kiem-phi-hong',enemy(id,40),{cast});
  assert.equal(basic.status().stacks,1);
});

test('Mưa kiếm nổ được từ mọi chiêu kiếm, kể cả đòn thường không có trong bảng Kiếm Đạo', () => {
  const ordinary = ['kiem-khi','ngu-kiem-phi-hong','thien-kiem-tram','kim-lang-phe','van-kiem-quy-tong'];
  assert.ok(ordinary.every(id => !isDaoSkill(id)));
  for (const id of [...ordinary,...daoSkills.map(skill => skill.id)]) {
    const f = fight('khi'), target = enemy('a',40,0,{victim:{}});
    for (let i = 0; i < 6; i++) f.hit(id,target);
    f.opts.targets = [target];
    f.tick(180);
    assert.deepEqual(f.hits.map(h => [h.id,h.power,h.rain]), [['a',1,true]], id);
  }
});

test('Lưu Tinh đâm địch gần trước, chỉ nhát cuối xuyên hàng và tiêu ấn của từng mục tiêu', () => {
  const f = fight('anh',['tan-anh-hoi-phong']);
  const a = enemy('a',40), b = enemy('b',80), c = enemy('c',50,20);
  f.opts.targets = [b,a,c];
  for (const target of [a,b]) {
    const cast = {};
    f.hit('tang-phong-bo',target,{cast});
    f.hit('tang-phong-bo',target,{cast});
  }
  assert.equal(f.hit('tang-phong-bo',a).reduceDashMs,0);
  assert.equal(f.hit('tang-phong-bo',a).reduceDashMs,1500);
  assert.equal(f.hit('tang-phong-bo',a).reduceDashMs,0);
  f.start('luu-tinh-kiem',{aim:point(1000)});
  f.tick(240);
  assert.deepEqual(f.status().marks.map(m => m.count),[3,1]);
  f.tick(380);
  assert.deepEqual(f.hits.map(h => [h.id,h.critical,h.power]),
    [['a',false,.9],['a',false,.9],['a',true,.9*1.3*1.5],['b',false,.9*1.1]]);
  assert.equal(f.status().marks.length,0);
});

test('Ảnh Ấn hết sau 5 giây. Chí mạng, sát thương kết liễu và giới hạn phá giáp được tính một lần', () => {
  const f = fight('anh',['anh-bo-vo-tung','nhat-kich-tat-sat'],1);
  const target = enemy('a',40,0,{hp:30,maxHp:100});
  for (let i=0; i<3; i++) f.hit('tang-phong-bo',target);
  f.opts.random = () => .19;
  assert.equal(f.hit('kiem-khi',target).multiplier,1.5);
  f.tick(2000);
  target.hp--;
  assert.equal(f.hit('nhat-kiem-cach-the',target).multiplier,1.3*1.15);
  assert.equal(f.hit('kinh-hong-nhat-thuan',target,{noCrit:true}).multiplier,1.15);
  f.hit('tang-phong-bo',target);
  f.tick(7000);
  assert.equal(f.hit('nhat-kiem-cach-the',target).marks,0);
});

test('Phong Lôi chém theo ba đoạn 56px. Mỗi đoạn truyền một tia sét, tia sét không đánh dấu', () => {
  const f = fight('anh');
  f.opts.targets = [enemy('a',30),enemy('b',90),enemy('c',140),enemy('d',80,32),enemy('e',80,36)];
  f.start('phong-loi-bo-kiem',{aim:point(2)});
  f.tick(470);
  assert.deepEqual(f.moves, [point(56),point(112),point(168)]);
  assert.deepEqual(f.hits.filter(h => !h.chain).map(h => h.id),['a','b','c']);
  assert.deepEqual(f.hits.filter(h => h.chain).map(h => h.id),['d','d','b']);
  assert.ok(f.hits.every(h => h.power === (h.chain ? .4 : .85)));
  assert.deepEqual(f.status().marks.map(m => m.id),['a','b','c']);
});

test('Địa hình chặn Phong Lôi và Kinh Hồng. Địch chạy khỏi tầm không bị dịch chuyển theo', () => {
  const f = fight('anh');
  const target = enemy('a',110);
  f.opts.targets = [target];
  const move = f.opts.move;
  f.opts.move = () => move(point(20));
  f.start('phong-loi-bo-kiem');
  f.tick(470);
  f.start('kinh-hong-nhat-thuan');
  f.tick(610);
  assert.equal(f.hits.length,0);
  f.opts.move = move;
  f.start('kinh-hong-nhat-thuan');
  target.x = 185;
  f.tick(750);
  assert.equal(f.opts.origin.x,20);
  target.x = 180;
  f.start('kinh-hong-nhat-thuan');
  f.tick(890);
  assert.equal(f.opts.origin.x,198);
  assert.equal(f.hits[0].power,3.8*1.5);
  assert.equal(f.hits[0].critical,true);
});

test('Bàn Thạch giảm sát thương, phản đòn và cho điểm luyện một lần. Có thể bỏ thế sớm', () => {
  const f = fight('cuong',['kim-cuong-kiem-cot','ta-luc-da-luc']);
  const guard = f.start('ban-thach-kiem-the');
  assert.equal(f.status().defense,guard.id);
  assert.deepEqual(f.defend(400),{damage:60,reflect:20,blocked:false,cast:guard});
  assert.equal(f.status().stacks,3);
  assert.deepEqual(f.defend(500),{damage:55,reflect:20,blocked:false,cast:null});
  assert.equal(f.status().stacks,3);
  assert.equal(releaseDaoGuard(f.state,600),true);
  assert.equal(releaseDaoGuard(f.state,600),false);
  assert.equal(f.defend(650).damage,91);
  f.tick(700);
  assert.equal(f.hit('kiem-khi',enemy('a',0)).multiplier,1.25);
  assert.equal(f.hit('kiem-khi',enemy('a',0)).multiplier,1);
  f.start('ban-thach-kiem-the');
  f.tick(2700);
  assert.equal(f.status().defense,null);
});

test('Thủy Kính chỉ phản một đòn tầm xa. Không phản đòn phản lại. Hết hạn đúng lúc 600ms', () => {
  const f = fight('cuong');
  const guard = f.start('thuy-kinh-hoi-phong');
  assert.equal(releaseDaoGuard(f.state,1),false);
  assert.equal(f.defend(20,{reflected:true,projectile:true}).reflect,0);
  assert.equal(f.status().stacks,0);
  assert.equal(f.defend(50).damage,100);
  assert.deepEqual(f.defend(599,{projectile:true}),{damage:0,reflect:100,blocked:true,cast:guard});
  assert.equal(f.status().stacks,3);
  assert.equal(f.defend(599,{projectile:true}).damage,100);
  f.tick(610);
  f.start('thuy-kinh-hoi-phong');
  assert.equal(f.defend(1210,{projectile:true}).damage,100);
});

test('Cương Khí tích khi chịu đòn và Kiếm Khí Hộ Thể. Tiêu một lần cho cả vùng Kim Cương', () => {
  const f = fight('cuong');
  f.defend(0);
  f.defend(999);
  f.defend(1000);
  assert.equal(f.status().stacks,2);
  f.defend(1200,{blocked:true,guardSince:1000});
  assert.equal(f.status().stacks,5);
  f.opts.targets = [enemy('a',20),enemy('b',105),enemy('c',106)];
  f.tick(1400);
  f.start('kim-cuong-tran-kiem');
  f.tick(1850);
  assert.deepEqual(f.hits.map(h => h.power),[3.2*1.5,3.2*1.5]);
  assert.equal(f.status().stacks,0);
  f.defend(2000,{blocked:true,guardSince:1000});
  assert.equal(f.hit('thien-kiem-tram',enemy('a',20)).multiplier,1.2);
  assert.equal(f.status().stacks,0);
});

test('Bất Động Kiếm Tâm tạo khiên dưới ngưỡng, đổi đạo xóa hiệu lực nhưng không làm mới hồi chiêu', () => {
  const f = fight('cuong',['bat-dong-kiem-tam']);
  assert.equal(f.defend(0,{hp:250}).damage,100);
  assert.equal(f.status().shield,0);
  assert.equal(f.defend(100,{hp:249}).damage,100);
  assert.equal(f.status().shield,75);
  assert.equal(f.defend(101,{damage:50,hp:149}).blocked,true);
  assert.equal(f.status().shield,25);
  f.start('ban-thach-kiem-the');
  f.start('tam-tai-phi-kiem');
  f.opts.dao = 'anh';
  f.tick(150);
  assert.equal(f.status().shield,0);
  assert.equal(f.status().stacks,0);
  assert.equal(daoActive(f.state,150),false);
  f.opts.dao = 'cuong';
  f.defend(30099,{hp:200});
  assert.equal(f.status().shield,0);
  f.defend(30100,{hp:200});
  assert.equal(f.status().shield,75);
  f.tick(35100);
  assert.equal(f.status().shield,0);
});

test('Khóa theo mép gần của quái lớn nhưng không cộng bán kính lần thứ hai vào vùng đánh', () => {
  const f = fight('cuong');
  f.opts.targets = [
    enemy('a',112,0,{aimX:130,aimY:0,radius:20}),
    enemy('b',107,0,{aimX:125,aimY:0,radius:20})
  ];
  f.start('kim-cuong-tran-kiem');
  f.tick(450);
  assert.deepEqual(f.hits.map(h => h.id),['b']);
  f.start('luu-tinh-kiem');
  f.tick(830);
  assert.equal(f.hits.length,1);
  f.opts.targets[0] = enemy('a',199,0,{aimX:217,aimY:0,radius:20});
  assert.ok(f.start('truy-tinh-kiem',{targetId:'a'}));
});

test('Kinh Hồng xuất hiện sau lưng theo hướng đối thủ quay, cùng kết quả với dữ liệu mạng', () => {
  for (const extra of [{direction:2},{victim:{state:{d:2}}}]) {
    const f = fight('anh');
    f.opts.targets = [enemy('opponent',80,0,extra)];
    f.start('kinh-hong-nhat-thuan');
    f.tick(140);
    assert.deepEqual(f.opts.origin,point(80,-18));
    assert.equal(f.hits.length,1);
  }
});
