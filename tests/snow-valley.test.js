import {arrivals} from '../src/npcs/people.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {snowFraming} from '../src/maps/snow-valley.js';
import {createMap} from '../src/maps/snow-forest.js';
import {mapWidth,mapHeight} from '../src/maps/lien-vu/layout.js';
import {hotSpring,snowPass,frozenCrossings,createSnowTrails} from '../src/maps/snow-expansion.js';
import {snowClearings,snowElite} from '../src/maps/snow-camp-layout.js';
import {mapMarkers} from '../src/maps/minimap-markers.js';
import {arrivalCourt,arrivalStairs,insideCourt} from '../src/maps/snow-arrival-layout.js';
import {createSwordsman} from '../src/characters/swordsman.js';
import {createAutoRun,findWalkingRoute} from '../src/engine/walking-route.js';
import {huntCamps,huntLeash} from '../src/maps/regional-hunts.js';

const map=createMap();
const start={x:map.spawn[0],y:map.spawn[1]};

test('Snow hunting pins identify each separate pack and the lake wolf',()=>{
  const markers=mapMarkers('rung-tuyet',map);
  const pins=markers.filter(p=>p.kind==='hunt' || p.kind==='elite');
  assert.equal(pins.length,11);
  const packs=huntCamps.get('rung-tuyet');
  for(const site of snowClearings) {
    const pin=pins.find(p=>p.siteName===site.name);
    assert.equal(pin.name,packs.find(c=>c.id===site.id).name);
    assert.equal(pin.kind,site===snowElite?'elite':'hunt');
    assert.deepEqual(pin.target,{x:site.x,y:site.y});
    assert.equal(map.snowLocation(site.x,site.y),site.name);
  }
  assert.deepEqual(pins.find(p=>p.name==='Tuyết Lang').target,map.wolfArena.home);
  const solo=mapMarkers('rung-tuyet',{...map,snowHunts:{regular:true,elite:false}});
  assert.equal(solo.filter(p=>p.kind==='hunt').length,9);
  assert.deepEqual(solo.filter(p=>p.kind==='elite').map(p=>p.name),['Tuyết Lang']);
});

test('The snow arrival seal replaces all four training posts and keeps its approaches clear',()=>{
  assert.deepEqual(map.trainingPosts,[]);
  assert.ok(!map.objects.some(o=>o.type==='target'));
  const name='Đài Truyền Tống';
  const pin=mapMarkers('rung-tuyet',map).find(p=>p.name===name);
  assert.deepEqual(pin.target,start);
  const scout=arrivals['rung-tuyet'];
  const guide={x:start.x+scout.dx,y:start.y+scout.dy};
  assert.ok(map.canWalk(guide.x,guide.y));
  assert.equal(map.startTransit(guide,'out'),false);
  assert.ok(map.startTransit(start,'in'));
  assert.ok(map.startTransit({x:start.x+60,y:start.y+30},'out'));
  for(const [x,y] of [[293,292],[480,230],[574,381],[445,395],...arrivalStairs.map(s=>s.point(1,0))]) {
    assert.equal(map.startTransit({x,y},'in'),false);
    for(let i=0;i<=120;i++) {
      const u=start.x+(x-start.x)*i/120,v=start.y+(y-start.y)*i/120;
      assert.ok(map.canWalk(u,v));
      assert.equal(map.leavesFootprint(u,v),false);
      assert.equal(map.snowLocation(u,v),name);
    }
  }
  for(const [x,y] of [[395,316],[495,316],[445,258],[445,377]]) {
    assert.ok(map.canWalk(x,y));
  }
  for(const {type,x,y} of map.objects) {
    if(['tree','rock','shrub','tuft'].includes(type) && map.snowLocation(x,y)===name)
      assert.ok(map.leavesFootprint(x,y),type);
  }
});

test('All three flights start flush with the outer rim and descend entirely outside it',()=>{
  const {rise}=arrivalCourt;
  const north=arrivalStairs.find(s=>s.point(1,0)[1]<arrivalCourt.y-arrivalCourt.h);
  assert.ok(north.width(0)>north.width(1),'North stairs narrow toward the snow');
  for(const {point,width,apronPoint} of arrivalStairs) {
    for(const side of [-1,-.65,0,.65,1]) {
      const head=point(0,side*width(0));
      assert.ok(insideCourt(arrivalCourt,...head));
      assert.ok(!insideCourt(arrivalCourt,...head,-.01));
      assert.equal(map.surfaceHeightAt(...head),rise);
      assert.ok(!insideCourt(arrivalCourt,...point(.01,side*width(.01))));
      if(Math.abs(side)===1) continue;
      for(let i=1;i<=16;i++) {
        const approach=point(-i/32,side*width(0));
        assert.ok(map.canWalk(...approach));
        assert.equal(map.surfaceHeightAt(...approach),rise);
      }
      const foot=apronPoint(.5,side);
      assert.ok(map.canWalk(...foot));
      assert.equal(map.surfaceHeightAt(...foot),0);
      assert.equal(map.leavesFootprint(...foot),false);
    }
  }
});

test('The walls stop walkers, leaving only three usable flights up to the frost seal',async()=>{
  const {rise}=arrivalCourt;
  assert.equal(map.surfaceHeightAt(...map.spawn),rise);
  assert.equal(arrivalStairs.length,3);
  // The former eastern shortcut is now solid wall above the bevel.
  for(const [x,y] of [[295,330],[445,402],[445,230],[595,296],[319,384],[595,350],[599,350]]) {
    assert.equal(map.canWalk(x,y),false,[x,y].join());
    assert.equal(map.canWalk(x,y,true),true,[x,y].join());
  }
  for(const {point,width} of arrivalStairs) {
    for(let i=0;i<=100;i++) {
      const t=i/100;
      for(const v of [-.7,0,.7]) {
        const [x,y]=point(t,v*width(t)),z=map.surfaceHeightAt(x,y);
        assert.ok(map.canWalk(x,y));
        assert.equal(map.leavesFootprint(x,y),false);
        assert.ok(Math.abs(z-(1-t)*rise)<1e-6);
        assert.ok(Math.abs(map.groundPointAt(x,y-z).y-y)<1e-6);
      }
    }
    for(const side of [-1,1]) assert.ok(!map.canWalk(...point(.5,width(.5)*side)));
  }
  // Walk both ways between the seal and each trail, including a detour
  // around the solid south wall.
  const autoRun=createAutoRun(map);
  const {hero,move}=createSwordsman(map.spawn,map.canWalk,map.leavesFootprint,
    {axes:()=>({x:0,y:0})},map.onIce,undefined,map.movementSpeedAt,autoRun);
  for(const [x,y] of [[208,292],map.spawn,[522,165],map.spawn,[660,422],map.spawn,[445,421],map.spawn]) {
    assert.ok(await autoRun.goTo(hero,x,y,{manual:true}));
    let slope=false;
    for(let frame=0;frame<720 && hero.destination;frame++) {
      const previous=map.surfaceHeightAt(hero.x,hero.y);
      move(1/60);
      const z=map.surfaceHeightAt(hero.x,hero.y);
      if(z>0 && z<rise) slope=true;
      assert.ok(Math.abs(previous-z)<2);
    }
    assert.ok(slope);
    assert.deepEqual([hero.x,hero.y],[x,y]);
  }
});

test('Screen-space aiming recovers every walkable point around the projected terrace',()=>{
  for(let y=176;y<=425;y++) for(let x=274;x<=641;x++) {
    if(!map.canWalk(x,y)) continue;
    const projectedY=y-map.surfaceHeightAt(x,y);
    const target=map.groundPointAt(x,projectedY);
    assert.ok(Math.abs(target.y-y)<1e-6 && target.x===x);
  }
});

test('Roaming packs leave the patrol stops, arrival court and through trails outside aggro range',()=>{
  const trail=createSnowTrails(map.riverX);
  const scout=arrivals['rung-tuyet'];
  const stops=[map.spawn,[293,292],[177,304],[702,189],[1207,374],[1171,388],[map.spawn[0]+scout.dx,map.spawn[1]+scout.dy],
    [295,292],[480,230],[595,350],[574,381],[445,402]];
  for(const camp of huntCamps.get('rung-tuyet')) {
    const radius=camp.elite?huntLeash:Math.max(85,...camp.attacks.map(a=>a.reach+10));
    for(const [x,y] of camp.points) {
      for(const [a,b] of stops) assert.ok(Math.hypot(a-x,b-y)>radius+15,camp.name);
      // Probe the boundary of the aggro circle, allowing for the road width.
      for(let i=0;i<96;i++) {
        const t=i*Math.PI/48;
        assert.ok(trail(x+radius*Math.cos(t),y+radius*Math.sin(t))>17,camp.name);
      }
    }
  }
});

test('Rừng Tuyết covers the Liên Vụ Đàm area and keeps the chapter routes open',async()=>{
  assert.deepEqual([map.mapWidth,map.mapHeight],[mapWidth,mapHeight]);
  const chapter=[[293,292],[177,304],[1207,374],[702,189],[446,348],[543,319],[1171,388],[1114,161],[1135,165]];
  for(const [x,y] of chapter) {
    assert.ok(map.canWalk(x,y),[x,y].join());
    assert.ok(await findWalkingRoute(map,start,{x,y}));
  }
  for(const mob of huntCamps.get('rung-tuyet')) {
    for(const [x,y] of mob.points) assert.ok(map.canWalk(x,y),mob.name);
  }
});

test('Every snow map pin has a reachable approach including the pass and hot spring',async()=>{
  const pins=mapMarkers('rung-tuyet',map);
  for(const place of [snowPass,hotSpring]) assert.ok(pins.some(p=>p.name===place.name));
  for(const {name,target} of pins) {
    assert.ok(target && map.canWalk(target.x,target.y),name);
    const path=await findWalkingRoute(map,start,target);
    assert.ok(path && !path.nearest,name);
  }
});

test('Fords, pass supports and spring have consistent ground contact',()=>{
  for(const y of [map.bridgeY,...frozenCrossings]) {
    for(let x=-47;x<=47;x++) assert.ok(map.canWalk(map.riverX(y)+x,y),[x,y].join());
  }
  assert.ok(!map.canWalk(map.riverX(450),450));
  assert.ok(!map.canWalk(hotSpring.x,hotSpring.y));
  assert.ok(map.canWalk(hotSpring.x,hotSpring.y,true));
  assert.ok(!map.leavesFootprint(hotSpring.x,hotSpring.y));
  for(const side of [-1,1]) assert.ok(!map.canWalk(snowPass.x+side*58,snowPass.y));
  for(let y=860;y<=1050;y++) assert.ok(map.canWalk(snowPass.x,y));
});

test('Paving suppresses snow traces without changing the walkable route',()=>{
  for(const [x,y] of [map.spawn,[287,292],[480,226],[589,389],[278,295],[320,295],[445,389],[574,350],[1570,1001],[1208,383],[600,111],[map.riverX(map.bridgeY),map.bridgeY]]) {
    assert.ok(map.canWalk(x,y),[x,y].join());
    assert.equal(map.leavesFootprint(x,y),false);
  }
  for(const [x,y] of [[278,311],[1570,1095],[445,416],[503,178]]) {
    assert.ok(map.leavesFootprint(x,y),[x,y].join());
  }
});

test('Snow scenery keeps the gate and spring approaches visible at normal zoom',()=>{
  const {scene,lookUp}=snowFraming({x:snowPass.x,y:snowPass.y+100});
  assert.deepEqual(snowFraming(start),{scene:1,lookUp:0});
  assert.ok((.5+lookUp)*360/scene>100+158);
  assert.ok(lookUp<.2);
  const bank=hotSpring.y+hotSpring.ry;
  for(const o of map.objects) {
    if(o.type==='tree' && Math.abs(o.x-hotSpring.x)<68 && o.y>bank) {
      assert.ok(o.y-o.size*117>bank);
    }
  }
});

test('Wild plants, stones and tree roots have deterministic locations and depth order',()=>{
  const positions=m=>m.objects.map(({type,x,y,size})=>[type,x,y,size]);
  assert.deepEqual(positions(createMap()),positions(map));
  let y=0;
  for(const o of map.objects) {
    assert.ok(o.y>=y);
    y=o.y;
    if(['tree','rock','frostTree','crag','beacon','vein'].includes(o.type)) {
      assert.ok(!map.canWalk(o.x,o.y),o.type);
    }
  }
});

test('Conifers vary between neighbors without changing their trunk collision radius',()=>{
  const trees=map.objects.filter(o=>o.type==='tree');
  assert.equal(new Set(trees.map(t=>t.variant)).size,36);
  assert.equal(new Set(trees.map(t=>t.mirror)).size,2);
  const nearby=[];
  for(const tree of trees) {
    assert.equal(tree.rx,9*tree.size);
    assert.equal(tree.ry,tree.rx);
    assert.ok(!nearby.some(other=>other.variant===tree.variant &&
      Math.abs(tree.x-other.x)<123 && Math.abs(tree.y-other.y)<100));
    nearby.push(tree);
  }
});
