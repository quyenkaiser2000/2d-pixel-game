import {canvas, clamp, ellipse, pixel, polygon, randomFrom} from '../engine/pixels.js';
import {graphics} from '../engine/graphics.js';
import {breezeAt} from './mountain-air.js';
import {directions, directionReach} from '../characters/directions.js';
import {spareEffect} from './pool.js';
import {createSwordMotes} from './sword-motes.js';
import {drawSwordWake} from './sword-wake.js';

export function createSnowEffects(ctx, world, hero, reducedEffects) {
  const {mapWidth,mapHeight,atOpenRiver,sceneryScale,objects,ground,terrainNoise,surfaceHeightAt,detailLine,leavesFootprint}=world;

  const fxRandom=randomFrom(34822);
  const {burst,accent,drawCombatMotes,updateMotes}=createSwordMotes(ctx,fxRandom,reducedEffects,surfaceHeightAt);

  // Sword wind moves out from the impact in map space and fades independently of the combo.
  let windStamp=0;
  const windWaves = Array.from({length:10}, () => ({age:0, life:0}));
  const waterRipples = Array.from({length:24}, () => ({age:0, life:0}));
  const powder = Array.from({length:295}, () => ({age:0, life:0}));
  const drifts = Array.from({length:60}, () => ({age:0, life:0}));
  const movingPlants = objects.filter((item)=>item.type==='tree' || item.type==='shrub' || item.type==='tuft');
  const snowTile = 4;
  const snowColumns = Math.ceil(mapWidth/snowTile);
  const exposedSnow = new Map();
  let snowClock = 0;

  // Sweeping a sword only exposes a few tiles. Avoid a full-map GPU readback
  // and another 5 Mpx bitmap on entry. The relief stays continuous across
  // chunks because the soil grain and terrain both use world coordinates.
  const patchSize=64; // divisible by snowTile
  const soil=new Map();
  function soilPatch(left,top) {
    const key=top*mapWidth+left;
    if (soil.has(key)) return soil.get(key);
    const patch=canvas(Math.min(patchSize,mapWidth-left),Math.min(patchSize,mapHeight-top));
    const g=patch.getContext('2d');
    const {width,height}=patch;
    const dirt=g.createImageData(width,height);
    for (let j=0;j<height;j++) for (let i=0;i<width;i++) {
      const x=left+i, y=top+j, offset=(j*width+i)*4;
      const relief=terrainNoise(x,y)*24;
      const speck=((Math.imul(x,523) ^ Math.imul(y,983) ^ (x*y*17)) & 31)-15;
      dirt.data[offset]=132+relief+speck*.75;
      dirt.data[offset+1]=122+relief+speck*.58;
      dirt.data[offset+2]=110+relief+speck*.52;
      dirt.data[offset+3]=255;
    }
    g.putImageData(dirt,0,0);
    g.globalCompositeOperation='multiply';
    g.drawImage(ground,left*sceneryScale,top*sceneryScale,width*sceneryScale,height*sceneryScale,0,0,width,height);
    if (soil.size>=48) soil.delete(soil.keys().next().value);
    soil.set(key,patch);
    return patch;
  }

  function snowOpacity(cover) {
    return cover.amount*clamp((cover.until-snowClock)/4,0,1);
  }

  function stripGroundSnow(wave,x,y,spread,progress) {
    const run=wave.shape.traceRun;
    const width=spread*wave.shape.traceWidth;
    const axis=directions[wave.direction];
    const rx=Math.hypot(axis.x*run,axis.lx*width);
    const ry=Math.hypot(axis.y*run,axis.ly*width);
    for (let row=Math.floor((y-ry)/snowTile);row<=Math.floor((y+ry)/snowTile);row++) {
      const py=(row+.5)*snowTile;
      if (py<0 || py>=mapHeight) continue;
      for (let col=Math.floor((x-rx)/snowTile);col<=Math.floor((x+rx)/snowTile);col++) {
        const px=(col+.5)*snowTile;
        if (px<0 || px>=mapWidth || !leavesFootprint(px,py)) continue;
        const dx=px-x, dy=py-y;
        const edge=((dx*axis.x+dy*axis.y)/run)**2+((dx*axis.lx+dy*axis.ly)/width)**2;
        const texture=terrainNoise(px,py)*.36+((row*113 ^ col*311)&7)*.043;
        const strength=clamp((1-edge)*1.9+texture-.19,0,1)*(.62-progress*.16);
        if (strength<.12) continue;
        const key=row*snowColumns+col;
        const old=exposedSnow.get(key);
        exposedSnow.set(key,{amount:Math.max(strength,old?snowOpacity(old):0),until:snowClock+6.5});
      }
    }
  }

  function drawExposedGround(cx,cy,width,height) {
    for (const [key,cover] of exposedSnow) {
      if (cover.until<=snowClock) { exposedSnow.delete(key); continue; }
      const x=key%snowColumns*snowTile, y=Math.floor(key/snowColumns)*snowTile;
      if (x<cx-snowTile || y<cy-snowTile || x>cx+width || y>cy+height) continue;
      ctx.globalAlpha=snowOpacity(cover);
      const h=Math.min(snowTile,mapHeight-y), w=Math.min(snowTile,mapWidth-x);
      const dx=x%patchSize,dy=y%patchSize;
      ctx.drawImage(soilPatch(x-dx,y-dy),dx,dy,w,h,x,y,w,h);
    }
    ctx.globalAlpha=1;
  }

  const impact = {age:0, life:0, direction:1, force:0};

  const cloudSprites = Array.from({length:3}, (_,i)=>{
    const sprite=canvas(48*sceneryScale,28*sceneryScale), g=sprite.getContext('2d');
    g.scale(sceneryScale,sceneryScale);
    const light=i===2?'#d9f7fd':i===1?'#fffdf3':'#effcff';
    polygon(g,'#688dac',[[0,17],[5,13],[11,12],[17,5],[28,4],[34,9],[42,9],[46,15],[47,20],[38,23],[12,24],[3,21]]);
    polygon(g,'#a6c3d3',[[1,16],[8,12],[13,12],[19,3],[28,5],[34,9],[41,8],[45,15],[41,19],[33,22],[21,19],[10,22],[4,19]]);
    polygon(g,light,[[3,15],[9,12],[15,11],[19,4],[26,4],[32,8],[32,11],[39,9],[44,14],[41,17],[33,16],[26,18],[21,16],[11,19],[7,16]]);
    return sprite;
  });

  function scatterPowder(x,y,z,direction,count,lift,water=false) {
    if (x<1 || x>mapWidth-1 || y<1 || y>mapHeight-1) return;
    const axis=directions[direction];
    for (let i=0;i<count;i++) {
      const flake=spareEffect(powder);
      flake.age=0; flake.life=water ? .45+fxRandom()*.29 : .52+fxRandom()*.62;
      flake.x=x+(fxRandom()-.5)*13; flake.y=y+8*fxRandom()-4; flake.z=z;
      const speed=13+fxRandom()*(water?95:128), cross=(fxRandom()-.5)*77;
      flake.vx=axis.x*speed+axis.lx*cross;
      flake.vy=axis.y*speed+axis.ly*cross;
      flake.vz=21+fxRandom()*lift; flake.size=1+Math.floor(fxRandom()*5);
      flake.water=water;
    }
  }

  function billow(x,y,z,direction,style,force) {
    if (reducedEffects.matches) return;
    const cloud=spareEffect(drifts);
    cloud.age=0; cloud.life=.60+fxRandom()*.58;
    cloud.x=x; cloud.y=y; cloud.z=z; cloud.direction=direction; cloud.style=style; cloud.force=force;
  }

  function waveCenter(wave,t) {
    return wave.shape.curve*Math.sin(t*Math.PI);
  }

  function waveWidth(shape,t) {
    return 7+shape.spread*Math.sin(Math.PI*(.12+.77*t))*(1-.48*t);
  }

  function kickWater(x,y,direction) {
    if (!atOpenRiver(x,y)) return;
    if (waterRipples.some(r=>r.age<.33 && r.age<r.life && Math.abs(r.y-y)<15)) return;
    const ripple=spareEffect(waterRipples);
    ripple.age=0; ripple.life=1.38; ripple.x=x; ripple.y=y; ripple.direction=direction;
    scatterPowder(x,y,0,direction,reducedEffects.matches?5:19,154,true);
    billow(x,y,7,direction,2,1.18);
  }

  function beginSwordWind(technique,direction,index) {
    const wave=spareEffect(windWaves);
    wave.age=0; wave.life=technique.wind.lifetime;
    wave.x=hero.x; wave.y=hero.y; wave.direction=direction;
    wave.baseHeight=surfaceHeightAt(hero.x,hero.y);
    wave.shape=technique.wind; wave.index=index;
    wave.color=technique.color;
    wave.tick=0; wave.stamp=++windStamp;
    advanceWind(wave);
  }

  function advanceWind(wave) {
    const shape=wave.shape, axis=directions[wave.direction];
    const count=Math.min(shape.points,Math.floor(wave.age*shape.points/shape.travel)+1);
    while (wave.tick<count) {
      const t=wave.tick++/(shape.points-1);
      const ahead=(shape.start+(shape.reach-shape.start)*t)*directionReach(axis);
      const curve=waveCenter(wave,t);
      const x=wave.x+axis.x*ahead+axis.lx*curve;
      const y=wave.y+axis.y*ahead+axis.ly*curve;
      const spread=waveWidth(shape,t);
      if (x<1 || x>mapWidth-1 || y<1 || y>mapHeight-1) continue;
      stripGroundSnow(wave,x,y,spread,t);
      for (const plant of movingPlants) {
        if (plant.windStamp===wave.stamp) continue;
        const reach=plant.type==='tree'?25:12;
        const dx=plant.x-x, dy=plant.y-y;
        if (Math.abs(dx*axis.x+dy*axis.y)>reach || Math.abs(dx*axis.lx+dy*axis.ly)>spread+reach*.68) continue;
        plant.windStamp=wave.stamp;
        plant.swayDuration=plant.type==='tree'?1.28:.96;
        plant.sway=plant.swayDuration;
        plant.windDirection=axis.x || (plant.x < x ? -.75:.75);
        plant.windStrength=shape.plantForce*(1-t*.28);
        if (plant.type==='tree') {
          const previous=plant.snowLoss?snowOpacity(plant.snowLoss):0;
          const removed=shape.coverLoss*(1-t*.27);
          plant.snowLoss={amount:Math.min(1,previous+removed),until:snowClock+14};
          if (previous>=.97) continue;
          scatterPowder(plant.x-11*plant.size,plant.y,51*plant.size,wave.direction,
            reducedEffects.matches?1:4,57);
          scatterPowder(plant.x+13*plant.size,plant.y,75*plant.size,wave.direction,
            reducedEffects.matches?1:3,36);
        }
      }
      if (wave.tick%2===0) {
        for (let n=-1;n<=1;n++) {
          const span=n*spread*.53;
          const waterY=y+axis.ly*span, waterX=x+axis.lx*span;
          kickWater(waterX,waterY,wave.direction);
        }
      }
      const side=wave.tick%2===0?1:-1;
      const launchX=x+axis.lx*side*spread*.61, launchY=y+axis.ly*side*spread*.61;
      if (leavesFootprint(launchX,launchY)) {
        scatterPowder(launchX,launchY,0,wave.direction,reducedEffects.matches?1:2,shape.lift);
        if (wave.tick%4===0) billow(launchX,launchY,0,wave.direction,shape.cloudStyle,shape.cloudForce);
      }
    }
  }

  function updateSwordWind(dt) {
    impact.age+=dt;
    snowClock+=dt;
    updateMotes(dt);
    for (const wave of windWaves) {
      if (wave.age>=wave.life) continue;
      wave.age+=dt;
      if (wave.tick<wave.shape.points) advanceWind(wave);
    }
    for (const ripple of waterRipples) ripple.age+=dt;
    for (const flake of powder) flake.age+=dt;
    for (const cloud of drifts) cloud.age+=dt;
    for (const plant of movingPlants) if (plant.sway>0) plant.sway=Math.max(0,plant.sway-dt);
  }

  function plantBend(item) {
    const wind=graphics.foliage && !reducedEffects.matches
      ? breezeAt(item.x,item.y,snowClock)*(item.type==='tree' ? .055 : .088) : 0;
    if (!(item.sway>0)) return wind;
    const left=item.sway/item.swayDuration;
    const age=item.swayDuration-item.sway;
    const recoil=Math.sin(age*14)*left**1.5;
    return wind+item.windDirection*(Math.min(1,age*17)*left*.60+recoil*.70)
      *item.windStrength*(reducedEffects.matches?.53:1);
  }

  function traceSnow(wave) {
    const shape=wave.shape;
    const progress=Math.min(1,wave.age/shape.travel);
    const fade=(1-wave.age/wave.life)**1.55;
    ctx.save();
    ctx.translate(wave.x,wave.y);
    const axis=directions[wave.direction], length=directionReach(axis);
    ctx.transform(axis.x*length,axis.y*length,axis.lx,axis.ly,0,0);
    const samples=23;
    for (let n=0;n<samples*progress;n++) {
      const t=(n+.5)/samples, x=shape.start+(shape.reach-shape.start)*t;
      const center=shape.curve*Math.sin(t*Math.PI), spread=waveWidth(shape,t);
      const w=(shape.reach-shape.start)/samples+1;
      for (const offset of [-.52,0,.52]) {
        const lane=center+spread*offset;
        const px=wave.x+axis.x*x*length+axis.lx*lane;
        const py=wave.y+axis.y*x*length+axis.ly*lane;
        if (!leavesFootprint(px,py)) continue;
        const deep=offset===0;
        const thick=Math.max(1,spread*(deep?.14:.06));
        ctx.globalAlpha=fade*(deep?.43:.23);
        polygon(ctx,deep?'#577b9d':'#7f9fb5',[[x-w/2,lane-thick*.5],[x+w/2,lane-thick*.69],
          [x+w/2,lane+thick*.42],[x-w/2,lane+thick*.56]]);
        ctx.globalAlpha=fade*(deep?.52:.29);
        pixel(ctx,x-w/2,lane+thick*.55,w,1,'#f8fff4');
      }
    }
    ctx.restore();
  }

  function swordFront(wave) {
    const { shape } = wave;
    const progress = wave.age / shape.travel;
    const axis = directions[wave.direction];
    const forward = (shape.start+(shape.reach-shape.start)*progress)*directionReach(axis);
    const sideways = waveCenter(wave,progress);
    const lift = [12,25,11][wave.index];
    return {
      wave, axis, progress,
      x:wave.x+axis.x*forward+axis.lx*sideways,
      y:wave.y+axis.y*forward+axis.ly*sideways,
      z:wave.baseHeight*(1-progress)+5*(1-progress)+lift*Math.sin(progress*Math.PI),
      spread:waveWidth(shape,progress)
    };
  }

  function drawSwordFront(front) {
    const { wave, axis, progress, x, y, z, spread } = front;
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y-z));
    ctx.transform(axis.x,axis.y,axis.lx,axis.ly,0,0);
    drawSwordWake(ctx,0,0,spread,progress,wave.color,reducedEffects.matches);
    ctx.restore();
  }

  function drawWaterRipples() {
    for (const ripple of waterRipples) {
      if (ripple.age>=ripple.life) continue;
      const age=ripple.age, axis=directions[ripple.direction];
      const y=ripple.y+age*(13+axis.y*6), x=ripple.x+axis.x*age*6;
      for (let ring=0;ring<3;ring++) {
        const phase=age-ring*.085;
        if (phase<=0) continue;
        const radius=4+phase*50;
        for (let a=0;a<46;a++) {
          const angle=a*Math.PI/23, px=x+Math.cos(angle)*radius, py=y+Math.sin(angle)*radius*.68;
          if (!atOpenRiver(px,py)) continue;
          ctx.globalAlpha=(1-age/ripple.life)*(1-ring*.23)*.96;
          pixel(ctx,px,py,3,ring===0?2:1,a%3?'#9fdaee':'#fafffa');
        }
      }
    }
    ctx.globalAlpha=1;
  }

  function drawPowder() {
    for (const cloud of drifts) {
      if (cloud.age>=cloud.life) continue;
      const t=cloud.age/cloud.life;
      const axis=directions[cloud.direction], drift=8*t+23*t*t;
      const x=cloud.x+axis.x*drift;
      const h=(cloud.style===1?59:cloud.style===2?44:25)*Math.sin(t*Math.PI)*cloud.force;
      const w=(23+44*t)*cloud.force, size=(11+17*t)*cloud.force;
      ctx.globalAlpha=.55*Math.sin(Math.PI*t)**.65;
      ctx.drawImage(cloudSprites[cloud.style],Math.round(x-w*.5),Math.round(cloud.y+axis.y*drift-cloud.z-h-size*.72),
        Math.round(w),Math.round(size));
    }
    for (const flake of powder) {
      if (flake.age>=flake.life) continue;
      const t=flake.age;
      const x=flake.x+flake.vx*t/(1+t),y=flake.y+flake.vy*t;
      const z=Math.max(0,flake.z+flake.vz*t-225*t*t);
      const alpha=1-t/flake.life;
      if (z>0 && flake.size>2 && !flake.water) {
        ctx.globalAlpha=alpha*.23;
        pixel(ctx,x,y,flake.size+2,2,'#577793');
      }
      ctx.globalAlpha=alpha*.85;
      if (flake.size>2 && z>3) {
        polygon(ctx,flake.water?'#a4d7f2':'#c1e1ee',
          [[x-2,y-z],[x+flake.size,y-z-2],[x+3,y-z+flake.size],[x,y-z+3]]);
      }
      pixel(ctx,x,y-z,flake.size,Math.max(1,flake.size-2),flake.water?'#d9faff':'#fbfff9');
    }
    ctx.globalAlpha=1;
  }

  function drawTuft(item) {
    const {x,y,size}=item;
    const bend=plantBend(item)*17;
    ellipse(ctx,'#83969b41',x+1,y,7*size,2);
    detailLine(ctx,x-4,y,x-8+bend,y-7*size,'#747e6d');
    detailLine(ctx,x-3,y,x-4+bend*.85,y-10*size,'#929481');
    detailLine(ctx,x,y,x+1+bend,y-12*size,'#61766d');
    detailLine(ctx,x+3,y,x+6+bend*.72,y-8*size,'#7a8a75');
    detailLine(ctx,x+4,y,x+10+bend*.51,y-5*size,'#8b927b');
    pixel(ctx,x+bend,y-12*size,2,1,'#e4e7d6');
    pixel(ctx,x-6,y,13,1,'#f4f5ea');
  }

  return {windWaves, impact, scatterPowder, beginSwordWind, update:updateSwordWind, reducedEffects, burst, accent, drawCombatMotes, plantBend, snowOpacity, drawExposedGround, traceSnow, swordFront, drawSwordFront, drawWaterRipples, drawPowder, drawTuft};
}
