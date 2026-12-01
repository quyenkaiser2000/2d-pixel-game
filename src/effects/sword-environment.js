import { canvas, clamp, detailLine, pixel, polygon, randomFrom } from '../engine/pixels.js';
import { directions } from '../characters/directions.js';
import { spareEffect } from './pool.js';

export function createSwordEffects(ctx, world, hero, reducedEffects) {
  const {width, height} = ctx.canvas;
  const {mapWidth, mapHeight, ground, objects, terrainNoise, environment} = world;
  const {palette, exposeSurface, showsGroundTrace, rippleOrigin, emitsWindDust, showsWindTrace, showsRipple} = environment;
  const motes = Array.from({length:96}, () => ({age:1, life:0}));

  const fxRandom = randomFrom(34822);

  let windStamp=0;

  const windWaves = Array.from({length:10}, () => ({age:0, life:0}));

  const waterRipples = Array.from({length:24}, () => ({age:0, life:0}));

  const powder = Array.from({length:295}, () => ({age:0, life:0}));

  const drifts = Array.from({length:60}, () => ({age:0, life:0}));

  const movingPlants = objects.filter((item)=>item.type==='tree' || item.type==='shrub' || item.type==='tuft');

  const snowTile = 4;

  const snowColumns = Math.ceil(mapWidth/snowTile);

  const exposedSnow = new Map();

  const exposedGround = canvas(mapWidth,mapHeight);

  let snowClock = 0;

  {
    const g = exposedGround.getContext('2d');
    g.drawImage(ground,0,0);
    const dirt = g.getImageData(0,0,mapWidth,mapHeight);
    for (let y=0;y<mapHeight;y++) {
      for (let x=0;x<mapWidth;x++) {
        const i=(y*mapWidth+x)*4;
      const relief=terrainNoise(x,y)*21;
        const speck=((Math.imul(x,523) ^ Math.imul(y,983) ^ (x*y*17)) & 31)-15;
        const colors = exposeSurface(dirt.data[i], dirt.data[i+1], dirt.data[i+2]);
        dirt.data[i]=colors[0]+relief+speck*.65;
        dirt.data[i+1]=colors[1]+relief+speck*.52;
        dirt.data[i+2]=colors[2]+relief+speck*.46;
      }
    }
    g.putImageData(dirt,0,0);
  }

  const impact = {age:0, life:0, direction:1, force:0};

  const afterimages = Array.from({length:4}, () => ({age:0, life:0}));

  const dashGhosts=Array.from({length:12},()=>({age:0,life:0}));

  const cloudSprites = Array.from({length:3}, (_,i)=>{
    const sprite=canvas(48,28), g=sprite.getContext('2d');
    const light=i===2?'#d9f7fd':palette.cloudLight[i];
    polygon(g,palette.cloudShadow,[[0,17],[5,13],[11,12],[17,5],[28,4],[34,9],[42,9],[46,15],[47,20],[38,23],[12,24],[3,21]]);
    polygon(g,palette.cloudMid,[[1,16],[8,12],[13,12],[19,3],[28,5],[34,9],[41,8],[45,15],[41,19],[33,22],[21,19],[10,22],[4,19]]);
    polygon(g,light,[[3,15],[9,12],[15,11],[19,4],[26,4],[32,8],[32,11],[39,9],[44,14],[41,17],[33,16],[26,18],[21,16],[11,19],[7,16]]);
    return sprite;
  });

  function snowOpacity(cover) {
    return cover.amount*clamp((cover.until-snowClock)/4,0,1);
  }

  function stripGroundSnow(wave,x,y,spread,progress) {
    const run=wave.shape.traceRun;
    const width=spread*wave.shape.traceWidth;
    const axis=directions[wave.direction];
    const rx=axis.x?run:width, ry=axis.x?width:run;
    for (let row=Math.floor((y-ry)/snowTile);row<=Math.floor((y+ry)/snowTile);row++) {
      const py=(row+.5)*snowTile;
      if (py<0 || py>=mapHeight) continue;
      for (let col=Math.floor((x-rx)/snowTile);col<=Math.floor((x+rx)/snowTile);col++) {
        const px=(col+.5)*snowTile;
        if (px<0 || px>=mapWidth || !showsGroundTrace(px,py)) continue;
        const edge=((px-x)/rx)**2+((py-y)/ry)**2;
        const texture=terrainNoise(px,py)*.36+((row*113 ^ col*311)&7)*.043;
        const strength=clamp((1-edge)*1.9+texture-.19,0,1)*(1-progress*.22);
        if (strength<.12) continue;
        const key=row*snowColumns+col;
        const old=exposedSnow.get(key);
        exposedSnow.set(key,{amount:Math.max(strength,old?snowOpacity(old):0),until:snowClock+11});
      }
    }
  }

  function drawExposedGround(cx,cy) {
    for (const [key,cover] of exposedSnow) {
      if (cover.until<=snowClock) { exposedSnow.delete(key); continue; }
      const x=key%snowColumns*snowTile, y=Math.floor(key/snowColumns)*snowTile;
      if (x<cx-snowTile || y<cy-snowTile || x>cx+width || y>cy+height) continue;
      ctx.globalAlpha=snowOpacity(cover);
      const h=Math.min(snowTile,mapHeight-y), w=Math.min(snowTile,mapWidth-x);
      ctx.drawImage(exposedGround,x,y,w,h,x,y,w,h);
    }
    ctx.globalAlpha=1;
  }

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
    if (waterRipples.some(r=>r.age<.33 && r.age<r.life && Math.abs(r.y-y)<15)) return;
    const ripple=spareEffect(waterRipples);
    ripple.age=0; ripple.life=1.38; ripple.x=x; ripple.y=y; ripple.direction=direction;
    scatterPowder(x,y,0,direction,reducedEffects.matches?5:19,154,true);
    billow(x,y,7,direction,2,1.18);
  }

  function beginSwordWind(technique, direction) {
    const wave=spareEffect(windWaves);
    wave.age=0; wave.life=technique.wind.lifetime;
    wave.x=hero.x; wave.y=hero.y; wave.direction=direction;
    wave.shape=technique.wind;
    wave.color=technique.color;
    wave.tick=0; wave.stamp=++windStamp;
    impact.age=0; impact.life=.29; impact.direction=direction;
    impact.force=technique.wind.shake;
    advanceWind(wave);
  }

  function advanceWind(wave) {
    const shape=wave.shape, axis=directions[wave.direction];
    const count=Math.min(shape.points,Math.floor(wave.age*shape.points/shape.travel)+1);
    while (wave.tick<count) {
      const t=wave.tick++/(shape.points-1);
      const ahead=(shape.start+(shape.reach-shape.start)*t)*(axis.x?1:.8);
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
            reducedEffects.matches?2:8,57);
          scatterPowder(plant.x+13*plant.size,plant.y,75*plant.size,wave.direction,
            reducedEffects.matches?2:6,36);
        }
      }
      if (wave.tick%2===0) {
        for (let n=-2;n<=2;n++) {
          const span=n*spread*.42;
          const waterY=y+axis.ly*span, waterX=x+axis.lx*span;
          const point = rippleOrigin(waterX, waterY);
          if (point) kickWater(...point, wave.direction);
        }
      }
      const side=wave.tick%2===0?1:-1;
      const launchX=x+axis.lx*side*spread*.61, launchY=y+axis.ly*side*spread*.61;
      if (emitsWindDust(launchX,launchY)) {
        scatterPowder(launchX,launchY,0,wave.direction,reducedEffects.matches?1:5,shape.lift);
        if (wave.tick%3!==0) billow(launchX,launchY,0,wave.direction,shape.cloudStyle, shape.cloudForce);
      }
    }
  }

  function updateSwordWind(dt) {
    impact.age+=dt;
    snowClock+=dt;
    for (const image of afterimages) image.age+=dt;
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

  function traceSnow(wave) {
    const shape=wave.shape;
    const progress=Math.min(1,wave.age/shape.travel);
    const fade=(1-wave.age/wave.life)**1.55;
    ctx.save();
    ctx.translate(wave.x,wave.y);
    const axis=directions[wave.direction], length=axis.x?1:.8;
    ctx.transform(axis.x*length,axis.y*length,axis.lx,axis.ly,0,0);
    const samples=29;
    for (let n=0;n<samples*progress;n++) {
      const t=(n+.5)/samples, x=shape.start+(shape.reach-shape.start)*t;
      const center=shape.curve*Math.sin(t*Math.PI), spread=waveWidth(shape,t);
      const w=(shape.reach-shape.start)/samples+1;
      for (const offset of [-.52,0,.52]) {
        const lane=center+spread*offset;
        const px=wave.x+axis.x*x*length+axis.lx*lane;
        const py=wave.y+axis.y*x*length+axis.ly*lane;
        if (!showsWindTrace(px,py)) continue;
        const deep=offset===0;
        const thick=spread*(deep?.23:.11);
        ctx.globalAlpha=fade*(deep?.63:.42);
        polygon(ctx,deep?palette.traceDark:palette.traceMid,[[x-w/2,lane-thick*.5],[x+w/2,lane-thick*.69],
          [x+w/2,lane+thick*.42],[x-w/2,lane+thick*.56]]);
        ctx.globalAlpha=fade*.80;
        pixel(ctx,x-w/2,lane+thick*.55,w,deep?2:1,palette.traceLight);
        if (!deep && n%2===0) pixel(ctx,x,lane-thick,3,2,palette.traceGrain);
      }
    }
    if (progress<1) {
      const x=shape.start+(shape.reach-shape.start)*progress;
      const y=shape.curve*Math.sin(progress*Math.PI);
      const w=waveWidth(shape,progress);
      ctx.globalAlpha=.75*(1-progress*.5);
      polygon(ctx,wave.color,[[x-19,y-w*.83],[x-3,y-w*.55],[x+12,y],[x-3,y+w*.55],[x-19,y+w*.83],[x+2,y]]);
      polygon(ctx,'#f9fff5',[[x-4,y-w*.57],[x+12,y],[x-3,y+w*.48],[x+7,y]]);
    }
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
          if (!showsRipple(px,py)) continue;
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
        polygon(ctx,flake.water?'#a4d7f2':palette.dustShadow,
          [[x-2,y-z],[x+flake.size,y-z-2],[x+3,y-z+flake.size],[x,y-z+3]]);
      }
      pixel(ctx,x,y-z,flake.size,Math.max(1,flake.size-2),flake.water?'#d9faff':palette.dustLight);
    }
    ctx.globalAlpha=1;
  }

  function burst(x, y, height, direction, count, ice) {
    let emitted = 0;
    for (const mote of motes) {
      if (emitted >= count) break;
      if (mote.age < mote.life) continue;
      mote.x = x; mote.y = y; mote.z = height;
      const axis=directions[direction], speed=13+fxRandom()*73, sideways=(fxRandom()-.5)*63;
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
    for (const mote of motes) {
      if (mote.age >= mote.life) continue;
      const t=mote.age;
      const x=mote.x+mote.vx*t;
      const y=mote.y+mote.vy*t-Math.max(0,mote.z+mote.vz*t-157*t*t);
      ctx.globalAlpha=1-t/mote.life;
      if (mote.z>0) {
        const streak=1+(1-t/mote.life)*5;
        detailLine(ctx,x,y,x-Math.sign(mote.vx)*streak,y+streak*.36,mote.color);
        pixel(ctx,x,y,2,1,'#fff8dd');
      } else pixel(ctx,x,y,2,2,mote.color);
    }
    ctx.globalAlpha=1;
  }
  function update(dt) {
    updateSwordWind(dt);
    for (const mote of motes) mote.age += dt;
  }

  return {update, scatterPowder, burst, beginSwordWind, impact, afterimages, dashGhosts,
    reducedEffects, windWaves, drawExposedGround, drawWaterRipples, traceSnow,
    drawCombatMotes, drawPowder, snowOpacity};
}
