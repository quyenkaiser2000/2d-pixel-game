import {kheTrucLayout,kheTrucCanWalk,kheWaterAt as waterAt,kheTerrainNoise as terrainNoise} from './khe-truc-layout.js';
import { canvas, canvasViewport, clamp, detailLine, ellipse, pixel, polygon, randomFrom } from '../engine/pixels.js';
import { directions } from '../characters/directions.js';
import { plantBend } from '../effects/plant-motion.js';
import { createTrainingTargets, drawTarget, drawTrainingDamage } from '../npcs/training-target.js';
import {craneRoutes,craneSites,craneProfile} from '../characters/crane.js';
import {drawWildCrane} from '../characters/crane-flight-art.js';
import {presence} from '../net/presence.js';
import { createMountZoom } from './mount-camera.js';

export function createMap(ctx, atlases) {
  const mapWidth = 1280, mapHeight = 900;

  const random = randomFrom(3049);

  const range = (a, b) => a + (b - a) * random();

  const pick = (list) => list[Math.floor(random() * list.length)];

  const layout=kheTrucLayout;

  const ground=canvas(mapWidth,mapHeight),land=ground.getContext('2d');
  ground.dataset.map='khe-truc';

  const objects=[],solids=[];

  const architecture = { hall: atlases.hall, gate: atlases.gate, hallLamps: [[49,71],[121,73],[171,73],[244,71]] };

  const pavingPalette=[[175,155,120],[180,161,127],[172,154,123],[185,165,130],[178,161,131],[174,153,120]];

  const stonePalette=[[128,143,146],[120,139,144],[134,147,148],[124,141,148],[130,145,146],[118,136,142]];

  function courtContains(x,y,inset=0) {
    return [layout.court,layout.lowerCourt].some(([left,top,w,h])=>{
      const dx=Math.abs(x-left-w/2),dy=Math.abs(y-top-h/2);
      return dx<=w/2-inset && dy<=h/2-inset && dx+dy<=(w+h)/2-22-inset*1.45;
    });
  }

  function garden(x,y,inset=4) {
    return layout.beds.some(([left,top,w,h])=>
      x>=left+inset&&x<left+w-inset&&y>=top+inset&&y<top+h-inset);
  }

  function drawTerrain() {
    const art=land.createImageData(mapWidth,mapHeight);
    for(let y=0;y<mapHeight;y++) for(let x=0;x<mapWidth;x++) {

      const grit=(((x*739^y*1531^(x*y*71))>>>3)&7)-3;
      const n=terrainNoise(x,y);
      const light=Math.exp(-((x-510)**2/385000+(y-355)**2/350000));
      const shade=n*3+grit*.4+light*5+13;
      let color;
      if(y<232) {
        const seam=(x+Math.floor(y/8)*3)%11===0 || y%8===0;
        color=[57+(seam?-7:0),69+(seam?-7:0),66+(seam?-7:0)];
      } else if(waterAt(x,y)) {
        const p=layout.pond, depth=Math.hypot((x-p.x)/p.rx,(y-p.y)/p.ry);
        const weave=Math.sin(x*.12+y*.18+Math.sin(x*.06)*2.8)+Math.cos(y*.32-x*.09);
        const reflected=Math.sin(x*.081+Math.sin(y*.14)*1.7)*Math.max(0,1-depth)*6;
        const l=weave*2.4+reflected+Math.sin(y*.63+x*.03)*1.4;
        const bottom=[34,75,80],near=[98,139,117];
        const blend=clamp((depth-.20)*1.28,0,1)**2.6;
        color=bottom.map((c,i)=>c+(near[i]-c)*blend+l);
      } else if(garden(x,y)) {
        color=[104,132,82];
        if(waterAt(x,y,8)) color=[111,119,100];
      } else {
        const training=courtContains(x,y);
        const border=training&&!courtContains(x,y,6);
        const row=Math.floor(y/(training?18:14)), step=training?33:24;
        const shifted=x+(row%2)*Math.floor(step*.5);
        const col=Math.floor(shifted/step);
        const motif=((col*787^row*479^col*row*61)>>>2)&7;
        const seam=shifted%step;
        const cross=y%(training?18:14);
        const tileHeight=training?18:14;
        const chips=((x*131^y*379^(col*row*17))>>>3)&15;
        const joint=seam===0||cross===0||(chips<3&&(seam===1||cross===1));
        const bevel=!joint&&(seam===1||cross===1);
        const farEdge=seam===step-1||cross===tileHeight-1;
        const base=border?[196,188,160]:training?stonePalette[motif%stonePalette.length]:pavingPalette[motif%pavingPalette.length].map(v=>v+12);
        const mineral=((chips&3)-1.5)*.68;
        const worn=((col*71^row*911)>>>3)%5-2;
        const moss=joint&&n>.30;
        color=base.map((c,k)=>{
          if(joint) return c-29+(moss?(k===1?10:k===0?-4:-1):0)+mineral;
          return c+worn+mineral+(bevel?14:farEdge?-6:0);
        });
      }
      const i=(y*mapWidth+x)*4;
      for(let c=0;c<3;c++) art.data[i+c]=color[c]+shade;
      art.data[i+3]=255;
    }
    land.putImageData(art,0,0);
    const strokes=randomFrom(5884);
    for(let i=0;i<1950;i++) {
      const x=Math.floor(strokes()*mapWidth),y=Math.floor(strokes()*mapHeight);
      if(y<232||waterAt(x,y)) continue;
      const grass=garden(x,y);
      pixel(land,x,y,2+strokes()*4,1,grass?(i%2?'#435b4547':'#c0b47661'):(i%2?'#6c695210':'#f0e2b848'));
      if(grass&&i%6===0) detailLine(land,x,y,x+2,y-4,'#4f654d');
    }
  }

  function contact(x,y,w,depth=6) {
    ellipse(land,'#3c4a3f38',x+w*.24,y+depth*.32,w,depth);
    ellipse(land,'#313b333e',x,y,w*.65,depth*.54);
  }

  function prop(type,x,y,w,h,paint,rect=null) {
    const art=canvas(w,h);
    paint(art.getContext('2d'),w,h);
    objects.push({type,x,y,w,h,art});
    if(rect) solids.push(rect);
  }

  function roof(g,w,start,end) {
    const outline=[[0,end-4],[12,end-17],[32,start+13],[41,start+3],[w-42,start+3],[w-31,start+13],[w-13,end-17],[w,end-4],[w-18,end+3],[18,end+3]];
    polygon(g,'#283d40',outline);
    g.save();
    g.beginPath();outline.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();
    for(let row=0;row<(end-start)/6;row++) {
      const y=start+5+row*6, extent=38-row*3.1;
      for(let x=Math.floor(extent);x<w-extent+5;x+=5) {
        const colors=['#48635e','#526f65','#63786b','#526861','#435d5a'];
        const hue=colors[((x*31^row*329)>>>0)%colors.length];
        pixel(g,x,y,4,6,hue);
        pixel(g,x,y,1,5,row%3===0?'#8c997f':'#798977');
        if(((x*327^row*219)&31)<4) pixel(g,x+1,y+1,2,2,'#9c9d7490');
        pixel(g,x+1,y+5,3,1,'#304848');
        pixel(g,x+2,y+1,1,4,'#394e4b75');
        if(((x*71+row*193)&15)===0) pixel(g,x+1,y+3,2,1,'#ad9f7377');
      }
    }
    g.restore();
    for(const [a,b,c,d] of [[5,end-7,41,start+4],[41,start+4,w-42,start+4],[w-42,start+4,w-6,end-7]]) {
      detailLine(g,a,b,c,d,'#b0a381',2);
      detailLine(g,a,b+2,c,d+2,'#52655c');
    }
    pixel(g,40,start+4,w-80,1,'#c6b489');
    pixel(g,41,start+6,w-82,2,'#69796a');
    for(let k=19;k<w-19;k+=5) {
      pixel(g,k,end-3,3,3,'#344b49');
      pixel(g,k,end-3,2,1,'#8d977c');
      pixel(g,k+1,end,2,1,'#253a3e');
    }
    const crest=w/2;
    polygon(g,'#857c65',[[crest-17,start+6],[crest-14,start+2],[crest-8,start+3],[crest,start],[crest+8,start+3],[crest+14,start+2],[crest+17,start+6]]);
    pixel(g,crest-5,start+2,10,1,'#c2ad80');
    pixel(g,17,end-1,w-34,1,'#87907b');
    pixel(g,19,end+2,w-38,2,'#423d35');
    for(const x of [10,w-15]) {
      polygon(g,'#6d7461',[[x-3,end-9],[x-2,end-16],[x+2,end-18],[x+4,end-14],[x+4,end-7]]);
      pixel(g,x,end-16,3,1,'#b5a684');
    }
  }

  function hall() {
    const [x,y,w,h]=layout.hall;
    contact(x+13,y,w*.47,13);
    polygon(land,'#4f493d32',[[x-w*.42,y-2],[x+w*.43,y-2],[x+w*.51,y+16],[x-w*.33,y+18]]);

    for(let s=0;s<4;s++) {
      const width=100+s*4, yy=y+s*4;
      pixel(land,x-width/2,yy,width,4,'#837969');
      pixel(land,x-width/2,yy,width,1,'#d4c5a8');
      for(let j=-34;j<45;j+=23) pixel(land,x+j,yy+1,1,3,'#a09177');
    }
    objects.push({type:'hall',x,y,w,h,art:architecture.hall});
    solids.push([x-w*.41,y-59,w*.82,59]);

  }

  function wall(x,y,w,h,side=false) {
    contact(x,y,w*.48,4);
    prop('wall',x,y,w,h,(g,w,h)=>{
      pixel(g,0,5,w,h-5,'#736f5e'); pixel(g,0,6,w,h-12,'#aca389');
      for(let j=12;j<h-2;j+=5) for(let i=(j%2)*4;i<w;i+=10) {
        pixel(g,i,j,8,1,'#928874'); pixel(g,i+1,j-2,5,1,'#b9ad91');
      }
      const wr=randomFrom(x*7+y);
      for(let k=0;k<14;k++) pixel(g,wr()*w,12+wr()*(h-18),4+wr()*6,2,wr()<.5?'#9a917a55':'#c5b99a40');
      if(h>40){pixel(g,0,h-6,w,6,'#625f50');pixel(g,0,h-6,w,1,'#8c8772');
        for(let k=0;k<5;k++) pixel(g,wr()*w,h-6-wr()*3,3+wr()*5,2,'#5f7a4f99');
        pixel(g,0,5,2,h-5,'#6a6655');pixel(g,w-2,5,2,h-5,'#c2b698');}
      pixel(g,0,0,w,6,'#3f5754'); pixel(g,0,0,w,1,'#758075');
      for(let a=1;a<w;a+=4) pixel(g,a,2,1,3,'#879182');
    },[x-w/2,y-(side?11:7),w,side?14:9]);
  }

  function lantern(x,y,hung=false) {
    if(!hung){
      castShadow(x,y,56,6,0,.18);
      objects.push({type:'prop',x,y:y+6,w:44,h:64,art:lanternSprite,glow:[0,-39]});
      solids.push([x-6,y-4,12,7]);
      return;
    }
    if(!hung) contact(x,y,13,4);
    prop('lantern',x,y,hung?14:23,hung?36:34,(g,w,h)=>{
      if(hung) {
        pixel(g,6,2,1,14,'#824b3a');
        ellipse(g,'#70463b',7,19,6,7); ellipse(g,'#a75d45',7,19,5,6);
        pixel(g,6,15,3,7,'#ebac62'); pixel(g,6,26,2,5,'#a96d49');
      } else {
        pixel(g,3,29,18,4,'#686c5e'); pixel(g,6,28,13,2,'#aaa78b');
        pixel(g,10,18,5,11,'#858674'); pixel(g,7,9,11,10,'#5f695e');
        pixel(g,10,12,5,5,'#e1b372');
        polygon(g,'#405957',[[1,10],[6,6],[10,6],[12,2],[16,6],[20,7],[22,10]]);
      }
    },hung?null:[x-6,y-4,12,7]);
    objects.at(-1).hung=hung;
  }

  function gate() {
    const x=layout.spawn[0],y=layout.gateY;
    contact(x,y,74,9);
    // A closed pair of timber leaves occupies the opening against the inner boundary.
    prop('gateDoor',x,y-3,84,52,(g,w,h)=>{
      pixel(g,0,0,w,h,'#3e322d');
      for(const a of [3,43]) {
        pixel(g,a,3,38,47,'#74533a');
        for(let j=0;j<7;j++) {
          pixel(g,a+j*5,3,1,46,'#4c392e');
          pixel(g,a+j*5+1,5,1,42,'#96714c');
        }
        for(const t of [13,34]) {
          pixel(g,a,t,38,4,'#4c3b31');
          pixel(g,a,t,38,1,'#aa8253');
        }
      }
      ellipse(g,'#c4a46c',35,27,2,3);ellipse(g,'#c4a46c',48,27,2,3);
    },[x-43,y-26,86,23]);
    objects.push({type:'gateTop',x,y,w:166,h:92,art:architecture.gate});
    solids.push([x-66,y-25,26,28],[x+40,y-25,26,28]);
  }

  function pineArt(seed, full) {
    const art = canvas(98, 130);
    const g = art.getContext('2d');
    const rnd = randomFrom(seed);
    const lean = (rnd()-.5)*13;
    const breadth = .83 + rnd()*.28;
    const crown = 95 + rnd()*18;
    const green = seed % 3 === 0
      ? ['#1c343d','#2c4a50','#3b625e','#547371']
      : ['#192e3d','#294650','#3b5c63','#54737a'];

    polygon(g,'#384348',[[42,124],[44,102],[45,27],[50,26],[52,98],[55,125],[50,126],[47,123]]);
    polygon(g,'#626760',[[46,119],[46,91],[48,72],[49,105],[49,124],[46,125]]);
    for (let i=0;i<20;i++) {
      const y=101+rnd()*24, x=44+rnd()*9;
      pixel(g,x,y,1,2+rnd()*5,i%3===0?'#8d8d7e':'#454b4c');
    }

    function branch(mid, y, span, sign, front) {
      const reach = span*(.67+rnd()*.39);
      const tip = 5+rnd()*5, lower = 14+rnd()*6, rag = rnd()*3;
      const shape = (color, points) => polygon(g,color,points.map(([x,z])=>[mid+x*sign,y+z]));
      shape(green[0], [[-4,-8],[6,0],[reach*.59,tip-4],[reach,tip+2],[reach-2,tip+4],
        [reach*.82,tip+3+rag],[reach*.85,lower-1],[reach*.69,lower-3],[reach*.68,lower+2],
        [reach*.52,lower],[reach*.44,lower+4],[reach*.37,lower-1],[reach*.14,lower+4],[-5,lower-2]]);
      shape(front ? green[2] : green[1], [[-3,-5],[6,1],[reach*.59,tip-2],[reach-1,tip+2],
        [reach*.54,tip+5],[reach*.45,lower],[reach*.3,lower-2],[reach*.13,lower+1],[-4,lower-4]]);
      const starts = [0,.24,.54,.76];
      for (let i=0;i<starts.length;i++) {
        if (i>0 && rnd()<.21) continue;
        const x = reach*starts[i], w = Math.max(3,reach*(.17+rnd()*.22));
        const z = x/reach*tip + (i===0 ? -2 : rnd()*4-1);
        const cap = 2+rnd()*4, drop = 1+rnd()*3.5;
        if (!full) continue;
        const lighter = front ? '#a5ae78' : '#788b69';
        shape('#4a6b58',[[x-1,z],[x+w*.3,z-cap],[x+w*.83,z-cap+1],[x+w+2,z+1],
          [x+w*.8,z+3],[x+w*.62,z+drop+3],[x+w*.4,z+2],[x+w*.12,z+drop+2],[x-2,z+2]]);
        shape(lighter,[[x-1,z],[x+w*.3,z-cap],[x+w*.83,z-cap+1],[x+w,z+1],
          [x+w*.66,z+1],[x+w*.46,z+3],[x+w*.29,z+1],[x+w*.14,z+3],[x-1,z+2]]);
        if (front && i<3) shape('#c3bd86',[[x+1,z-1],[x+w*.3,z-cap],[x+w*.71,z-cap+1],[x+w*.5,z],[x+2,z+1]]);
      }
      for (let i=0;i<8;i++) {
        const x=rnd()*reach*.82, yOffset=tip+3+rnd()*4-x/reach*3;
        pixel(g,mid+x*sign,y+yOffset,1+rnd()*2,1,i%3===0?green[3]:green[1]);
      }
    }

    for (let level=7;level>=0;level--) {
      const t=level/7;
      const y=12 + t*crown*.76 + (rnd()-.5)*4;
      const mid=49 + lean*(1-t);
      const spread=(8+t*31)*breadth;
      branch(mid,y,spread,-1,false);
      branch(mid,y+2-rnd()*6,spread,1,false);
      if (level>0 && rnd()<.84) branch(mid+2,y+5,spread*.61,rnd()<.43?-1:1,true);
    }
    const tip=49+lean;
    polygon(g,'#2a464f',[[tip,2],[tip+3,10],[tip+7,20],[tip+3,18],[tip-5,22],[tip-3,14]]);
    if (full) polygon(g,'#a8ad79',[[tip,2],[tip+2,9],[tip+3,12],[tip-1,11],[tip-4,16],[tip-2,8]]);
    return art;
  }

  const pineSprites=Array.from({length:8},(_,i)=>[pineArt(7+i*113,true),pineArt(7+i*113,false)]);

  const P={wood:[92,66,52],gold:[190,156,92]};

  const rgb=(c,d=0)=>`rgb(${Math.max(0,Math.min(255,c[0]+d))|0},${Math.max(0,Math.min(255,c[1]+d))|0},${Math.max(0,Math.min(255,c[2]+d))|0})`;

  function makeSprite(w,h,ax,ay,fn){const c=canvas(w,h);fn(c.getContext('2d'),ax,ay);return c;}

  const shadowBlob=(g,x,y,rx,ry,a=.3)=>ellipse(g,`rgba(22,40,52,${a})`,x,y,rx,ry);

  const drumSprite = makeSprite(80, 72, 40, 64, (g, ax, ay) => {
    shadowBlob(g, ax + 5, ay, 34, 5, .3);
    const wood = (x, y, w, h, d = 0) => pixel(g, ax + x, ay + y, w, h, rgb(P.wood, d));
    for (const s of [-1, 1]) polygon(g, rgb(P.wood, -14), [[ax + s * 26 - 4, ay], [ax + s * 24 - 3, ay - 22], [ax + s * 22 + 3, ay - 22], [ax + s * 28 + 5, ay]]);
    wood(-31, -3, 62, 3, -24); wood(-31, -3, 62, 1, 22);
    // drum body (side view): lacquered wood barrel with a thin vermilion band and brass studs
    ellipse(g, '#2c1c1a', ax + 2, ay - 33, 30, 25);
    ellipse(g, '#a8382c', ax, ay - 34, 29, 24);
    ellipse(g, '#c85442', ax - 4, ay - 38, 22, 14);
    ellipse(g, '#e0806a', ax - 8, ay - 43, 12, 5);
    for (const dy of [-8, 8]) { // vermilion hoops
      const hy = ay - 34 + dy * 1.55;
      pixel(g, ax - 22 + Math.abs(dy) * .3, hy, 44 - Math.abs(dy) * .6, 2, '#9c3a30'); pixel(g, ax - 22 + Math.abs(dy) * .3, hy, 44 - Math.abs(dy) * .6, 1, '#cc6450');
    }
    for (let i = 0; i < 20; i++) {
      const a = i / 20 * Math.PI * 2, x = ax + Math.cos(a) * 26, y = ay - 34 + Math.sin(a) * 20.5;
      if (Math.sin(a) > -.9) { pixel(g, x - 1, y - 1, 3, 3, rgb(P.gold, -34)); pixel(g, x - 1, y - 1, 1, 1, '#f0dca0'); }
    }
    // skin face on the right (we see it at an angle)
    ellipse(g, '#4a2e28', ax + 17, ay - 34, 7, 21); ellipse(g, '#e4d8bc', ax + 15, ay - 34, 5.4, 17.4);
    ellipse(g, '#c4b494', ax + 15, ay - 33, 3, 10); pixel(g, ax + 13, ay - 42, 1, 6, '#f6f0dc');
    for (let k = 0; k < 8; k++) pixel(g, ax + 11 + (k % 3), ay - 46 + k * 4.5, 1, 1, '#a89878');
    // two drumsticks resting on the frame
    detailLine(g, ax - 7, ay - 12, ax - 24, ay - 5, '#b49c78'); pixel(g, ax - 25, ay - 6, 3, 3, '#e4d0a4');
    detailLine(g, ax - 5, ay - 11, ax - 21, ay - 3, '#a08a68');
  });

  const rackSprite = makeSprite(86, 76, 43, 68, (g, ax, ay) => {
    shadowBlob(g, ax + 5, ay, 38, 5, .3);
    const wood = (x, y, w, h, d = 0) => pixel(g, ax + x, ay + y, w, h, rgb(P.wood, d));
    const steel = '#c4d0d6', steelD = '#7c8c96', cord = '#a64034', black = '#2a2224';
    const items = [[-30, 'staff'], [-23, 'sword'], [-16, 'spear'], [-8, 'sword'], [0, 'halberd'], [8, 'sword'], [16, 'spear'], [23, 'sword'], [30, 'staff']];
    for (const [dx, kind] of items) {
      const x = ax + dx, top = kind === 'spear' ? ay - 64 : kind === 'halberd' ? ay - 60 : kind === 'staff' ? ay - 52 : ay - 44;
      if (kind === 'sword') {
        pixel(g, x - 1, top + 12, 3, 40, steelD); pixel(g, x, top + 12, 1, 40, steel); pixel(g, x - 3, top + 10, 7, 2, '#a88848');
        pixel(g, x - 1, top, 3, 10, black); for (let k = 0; k < 4; k++) pixel(g, x - 1, top + 1 + k * 2, 3, 1, '#6a5a4a');
        pixel(g, x - 1, top - 1, 3, 2, '#a88848'); pixel(g, x + 1, top + 10, 1, 4, cord);
      } else if (kind === 'staff') {
        pixel(g, x - 1, top, 3, 58, '#7a5a42'); pixel(g, x - 1, top, 1, 58, '#b08c68'); pixel(g, x - 1, top + 5, 3, 1, black); pixel(g, x - 1, top + 54, 3, 1, black);
      } else {
        pixel(g, x - 1, top + 8, 2, 62, '#64483a'); pixel(g, x - 1, top + 8, 1, 62, '#9a7858');
        polygon(g, steelD, [[x - 3, top + 8], [x, top], [x + 3, top + 8], [x, top + 6]]); polygon(g, steel, [[x - 2, top + 7], [x, top + 1], [x, top + 6]]);
        pixel(g, x - 2, top + 8, 4, 2, cord); pixel(g, x - 2, top + 10, 5, 3, '#c25a48');
        if (kind === 'halberd') polygon(g, steelD, [[x + 1, top + 12], [x + 8, top + 14], [x + 9, top + 22], [x + 3, top + 20]]), polygon(g, steel, [[x + 2, top + 13], [x + 7, top + 15], [x + 4, top + 19]]);
      }
    }
    for (const sx of [-37, 33]) { wood(sx, -50, 5, 50, -10); wood(sx, -50, 1, 50, 40); wood(sx - 2, -2, 9, 3, -20); wood(sx - 1, -54, 7, 5, 6); wood(sx - 1, -54, 7, 1, 40); }
    wood(-37, -42, 75, 5, -6); wood(-37, -42, 75, 1, 38); wood(-37, -16, 75, 4, -16); wood(-37, -16, 75, 1, 28);
    for (let x = -34; x < 34; x += 12) pixel(g, ax + x, ay - 41, 2, 2, rgb(P.gold, -20));
    pixel(g, ax - 37, ay, 75, 1, 'rgba(20,16,20,.4)');
  });

  function castShadow(x,y,h,w=7,blob=0,a=.2){
    const dx=h*.62,dy=-h*.26;
    polygon(land,`rgba(34,48,60,${a})`,[[x-w,y+1],[x+w,y+1],[x+dx+w*.35,y+dy],[x+dx-w*.35,y+dy-1]]);
    if(blob) ellipse(land,`rgba(34,48,60,${a*.9})`,x+dx,y+dy,blob,blob*.46);
  }

  function treeShadow(x,y,s){
    const pts=[[-9,1],[1,-5],[12,-4],[19,-9],[28,-10],[26,-13],[38,-17],[36,-20],[48,-22],[45,-25],[56,-30],[61,-29],[56,-18],[49,-13],[49,-10],[35,-7],[37,-4],[24,0],[27,4],[15,5],[7,3]];
    polygon(land,'#3a4a5a55',pts.map(([a,b])=>[x+a*s*1.25,y+b*s*1.25]));
    ellipse(land,'#2c3a4a44',x+1,y+1,13*s,4*s);
  }

  const lanternSprite = makeSprite(44, 64, 22, 58, (g, ax, ay) => {
    shadowBlob(g, ax + 5, ay, 15, 4, .3);
    const st = (x, y, w, h, c, d = 0) => pixel(g, ax + x, ay + y, w, h, rgb(c, d));
    const S = [150, 154, 150];
    st(-10, -6, 20, 6, S, -22); st(-10, -6, 20, 1, S, 44); st(-10, -6, 3, 6, S, 10); st(7, -6, 3, 6, S, -40);
    st(-4, -24, 8, 18, S, -10); st(-4, -24, 2, 18, S, 30); st(2, -24, 2, 18, S, -36);
    for (const y of [-20, -13]) st(-4, y, 8, 1, S, -50);
    st(-9, -28, 18, 5, S, -14); st(-9, -28, 18, 1, S, 50);
    st(-7, -41, 14, 13, S, -18); st(-7, -41, 3, 13, S, 20); st(4, -41, 3, 13, S, -40);
    st(-3, -38, 6, 8, [40, 30, 28]); st(-3, -38, 6, 3, [255, 222, 140]); st(-3, -35, 6, 5, [255, 166, 74]);
    polygon(g, rgb(S, -26), [[ax - 14, ay - 41], [ax - 5, ay - 50], [ax + 5, ay - 50], [ax + 14, ay - 41], [ax + 17, ay - 43], [ax + 12, ay - 38], [ax - 12, ay - 38], [ax - 17, ay - 43]]);
    polygon(g, rgb(S, 24), [[ax - 12, ay - 42], [ax - 4, ay - 49], [ax + 1, ay - 49], [ax + 1, ay - 42]]);
    st(-2, -55, 4, 5, S, 6); st(-2, -55, 1, 4, S, 50); st(-1, -58, 2, 3, S, 24);
    for (const dx of [-8, -2, 4]) pixel(g, ax + dx, ay - 3, 4, 1, '#5e8466');
  });

  function pine(x,y,s,i) {
    treeShadow(x,y,s);
    s*=1.12;const w=Math.round(86*s),h=Math.round(117*s);
    contact(x,y,s*21,s*6);
    objects.push({type:'tree',x,y,w,h,covers:pineSprites[i%pineSprites.length]});
    solids.push([x-9*s,y-4*s,18*s,8*s]);
  }

  function rock(x,y,s) {
    castShadow(x,y,26*s,8*s,9*s,.16);
    contact(x,y,17*s,5*s);
    prop('rock',x,y,Math.round(36*s),Math.round(24*s),(g,w,h)=>{
      const p=(color,pts)=>polygon(g,color,pts.map(([a,b])=>[w*a,h*b]));
      p('#52635c',[[.05,.78],[.17,.27],[.38,.05],[.75,.11],[.92,.42],[.98,.76],[.78,.97],[.28,.94]]);
      p('#8c9481',[[.11,.66],[.19,.27],[.39,.07],[.76,.15],[.86,.39],[.57,.56],[.32,.75]]);
      p('#acaa8a',[[.2,.28],[.39,.07],[.68,.15],[.54,.27],[.36,.29]]);
      p('#697453',[[.65,.51],[.81,.31],[.9,.41],[.84,.59],[.74,.64]]);
      p('#617064',[[.27,.47],[.45,.39],[.63,.48],[.56,.53],[.37,.54]]);
      p('#a3a487',[[.23,.29],[.32,.19],[.47,.16],[.54,.23],[.36,.24]]);
      detailLine(g,w*.37,h*.47,w*.59,h*.31,'#727b6a');
      pixel(g,w*.55,h*.25,w*.17,1,'#b0ac8c');
      pixel(g,w*.62,h*.65,w*.18,1,'#435951');

    },s>.65?[x-10*s,y-5*s,20*s,8*s]:null);
  }

  function equipment(type,x,y) {
    const c=type==='rack'?rackSprite:drumSprite;
    castShadow(x,y,type==='rack'?58:46,type==='rack'?30:24,type==='rack'?0:20);
    objects.push({type:'prop',x,y:y+8,w:c.width,h:c.height,art:c});
    solids.push(type==='rack'?[x-34,y-7,68,10]:[x-30,y-8,60,10]);
  }

  function crackedSlab(g,x,y,n) {
    const c='#5c645668', lit='#d9ceb078';
    const a=x+3+(n%16),b=y+3+(n%8),k=4+n%6;
    detailLine(g,a,b,a+3,b+2,c);
    detailLine(g,a+3,b+2,a+5,b+1,c);
    detailLine(g,a+5,b+1,a+k+5,b+4,c);
    detailLine(g,a+5,b+2,a+k+5,b+5,lit);
    if(n%3===0) detailLine(g,a+5,b+1,a+7,b-2,c);
  }

  function gardenFinish() {
    const r=randomFrom(304873),p=layout.pond;
    for(let i=0;i<410;i++) {
      const x=p.x+(r()-.5)*130,y=p.y+(r()-.5)*100;
      if(!waterAt(x,y,-8)) continue;
      const val=Math.sin(x*.17+y*.47)+Math.sin(x*.38-y*.19);
      if(val<.83) continue;
      const w=2+r()*6;
      detailLine(land,x,y,x+w,y+.7, val>1.55?'#a1ba9163':'#799f8c41');
    }
    for(let i=0;i<182;i++) {
      const a=r()*Math.PI*2, radius=.89+r()*.12;
      const x=p.x+Math.cos(a)*p.rx*radius,y=p.y+Math.sin(a)*p.ry*radius;
      if(!waterAt(x,y,-1)) continue;
      const w=2+r()*5;
      ellipse(land,i%3===0?'#9bad8266':'#527e6e88',x,y,w,w*.5);
      pixel(land,x-w*.42,y-w*.28,w*.8,1,'#bfcb9b63');
    }
    for(let i=0;i<85;i++) {
      const a=i*Math.PI*2/85;
      const x=p.x+Math.cos(a)*(p.rx+3),y=p.y+Math.sin(a)*(p.ry+3);
      if(waterAt(x,y,1)) continue;
      const w=2+r()*4;
      ellipse(land,'#48594d83',x+1,y+2,w,w*.62);
      ellipse(land,i%3?'#8a8e72':'#aaa286',x,y,w,w*.43);
      pixel(land,x-2,y-1,w,1,'#c1b09888');
    }
    for(const [x,y,s] of [[p.x-32,p.y-32,1],[p.x-44,p.y-23,.8],[p.x-30,p.y-25,.63],[p.x+43,p.y+20,1],[p.x+53,p.y+29,.75],[p.x+46,p.y+33,.58]]) {
      polygon(land,'#253f39',[[x-6*s,y],[x-3*s,y-4*s],[x+2*s,y-4*s],[x+6*s,y-1*s],[x+5*s,y+3*s],[x-4*s,y+3*s]]);
      polygon(land,'#7d9258',[[x-5*s,y],[x-3*s,y-4*s],[x+2*s,y-4*s],[x+5*s,y-1*s],[x+1*s,y],[x+3*s,y+2*s],[x-4*s,y+2*s]]);
      pixel(land,x-3*s,y-3*s,3*s,1,'#aab17a');
      if(s===1) {
        pixel(land,x-1,y-4,2,2,'#c9957b');
        pixel(land,x,y-5,1,2,'#eac9a1');
      }
    }
    // Clumps keep the main paths and training tiles legible.
    for(let i=0;i<210;i++) {
      const x=r()*mapWidth,y=r()*mapHeight;
      if(!garden(x,y)||waterAt(x,y,5)) continue;
      const shades=['#425b43','#63744d','#82925a','#a39d63'];
      ellipse(land,'#3c51453a',x+1,y+1,5+r()*4,2);
      for(let j=0;j<6;j++) {
        const a=x+(r()-.5)*11,b=y+(r()-.5)*5, h=2+r()*8, lean=(r()-.48)*9;
        detailLine(land,a,b,a+lean,b-h,shades[j%4]);
        if(i%9===0 && j%2===0) pixel(land,a+lean,b-h,1,1,j%3?'#d6c89f':'#bb9766');
      }
    }
    for(let i=0;i<2200;i++) {
      const x=r()*mapWidth,y=r()*mapHeight;
      if(!garden(x,y)||waterAt(x,y,5)) continue;
      const color=terrainNoise(x,y)>.1?'#8c985762':'#455d4072';
      const size=1+r()*4;
      pixel(land,x,y,size,1,color);
      if(i%6===0) detailLine(land,x,y,x+(r()-.5)*5,y-2-r()*3,color);
    }
    // Cut stone edges, worn joints, and a few repaired stair tiles.
    for(const [left,top,w,h] of [layout.court,layout.lowerCourt]) {
      for(let i=0;i<52;i++) {
        const x=left+8+r()*(w-17),y=top+8+r()*(h-17);
        if(!courtContains(x,y,5)) continue;
        if(i%4===0) crackedSlab(land,x,y,i);
        else {
          pixel(land,x,y,2+r()*4,1,i%3?'#ddd4b248':'#626b5766');
          pixel(land,x+2,y+1,2,1,'#a8a88d56');
        }
      }
    }
  }

  function courtInlay(left,top,w,h) {
    for(const [inset,tone] of [[0,'#776b51'],[7,'#c9b98d']]) {
      const lx=left+inset,rx=left+w-inset,ty=top+inset,by=top+h-inset,b=22-inset*.6;
      const path=[[lx+b,ty],[rx-b,ty],[rx,ty+b],[rx,by-b],[rx-b,by],[lx+b,by],[lx,by-b],[lx,ty+b]];
      path.forEach(([x,y],i)=>{
        const [nx,ny]=path[(i+1)%path.length];
        detailLine(land,x,y,nx,ny,tone);
      });
    }
    for(const [x,y] of [[left+28,top+30],[left+w-28,top+30],[left+28,top+h-30],[left+w-28,top+h-30]]) {
      polygon(land,'#7c745b',[[x-8,y],[x,y-6],[x+8,y],[x,y+6]]);
      polygon(land,'#aa9e79',[[x-5,y],[x,y-4],[x+5,y],[x,y+4]]);
      pixel(land,x-1,y-1,3,2,'#d6c398');
    }
    const x=left+w/2,y=top+h/2;
    ellipse(land,'#777e6237',x,y,29,16);
    ellipse(land,'#a5a18048',x,y-1,25,14);
    polygon(land,'#b3a67760',[[x,y-10],[x+14,y],[x,y+9],[x-14,y]]);
  }

  function maple(x,y,scale,seed) {
    const w=Math.round(123*scale),h=Math.round(102*scale);
    const rng=randomFrom(seed);
    contact(x,y,w*.42,h*.105);
    polygon(land,'#344d373d',[[x-10,y],[x+10,y-5],[x+62*scale,y+9],[x+41*scale,y+17],[x+10,y+7]]);
    prop('maple',x,y,w,h,(g,w,h)=>{
      const p=(fill,pts)=>polygon(g,fill,pts.map(([a,b])=>[w*a,h*b]));
      p('#3e342d',[[.42,.98],[.46,.87],[.47,.61],[.29,.35],[.33,.33],[.5,.54],[.61,.37],[.65,.38],[.55,.66],[.55,.92],[.62,1],[.55,.98],[.49,1]]);
      p('#8b6845',[[.46,.95],[.49,.63],[.37,.45],[.39,.42],[.52,.61],[.51,.88],[.55,.95]]);
      for(const [cx,cy,r] of [[.50,.50,.24],[.22,.46,.16],[.78,.46,.16],[.32,.32,.20],[.68,.32,.20],[.50,.24,.22],[.40,.14,.14],[.60,.14,.14]]) {
        p('#4c4f38',[[cx-r,cy],[cx-r*.65,cy-r*.8],[cx+.03,cy-r],[cx+r*.8,cy-r*.55],[cx+r,cy],[cx+r*.58,cy+r*.56],[cx-r*.28,cy+r*.68]]);
        for(let i=0;i<110;i++) {
          const t=rng()*6.283,d=Math.sqrt(rng())*r;
          const a=cx+Math.cos(t)*d,b=cy+Math.sin(t)*d*.69;
          const palette=['#666340','#87764a','#a18a53','#bc9a5d','#d8ad69'];
          const c=palette[Math.min(4,Math.floor(rng()*3+(b<cy?1.6:0)))];
          p(c,[[a-.016,b],[a-.004,b-.015],[a+.017,b-.009],[a+.029,b+.007],[a+.004,b+.012]]);
        }
      }
    },[x-8,y-4,16,8]);
  }

  function planter(left,top,w,h) {
    const rim=5,south=top+h;
    for(const [x,y,a,b] of [[left,top,w,rim],[left,south-rim,w,rim],[left,top,rim,h],[left+w-rim,top,rim,h]]) {
      pixel(land,x+2,y+3,a,b,'#51473875');
      pixel(land,x,y,a,b,'#a29a80');
      pixel(land,x,y,a,1,'#c4b89a');
      pixel(land,x,y+b-1,a,1,'#6a6d5b');
      for(let k=13;k<a;k+=14) pixel(land,x+k,y,1,b,'#7b7b64');
    }
  }

  function gallery(x,y,w) {
    contact(x,y,w*.47,9);
    castShadow(x,y,56,w*.5,'solid');
    const H=112;
    prop('porch',x,y,w,H,(g,w,h)=>{
      const wr=randomFrom(Math.round(x*13+y));
      const T=['#1c4448','#2a5e5f','#3a7470','#58968a'];
      // ---- stone plinth (darker than the courtyard so the building separates from it)
      pixel(g,6,98,w-12,14,'#6a7066'); pixel(g,6,98,w-12,2,'#b4b5a2'); pixel(g,6,100,w-12,1,'#8c8f80');
      pixel(g,6,110,w-12,2,'#3f433d');
      for(let a=6+(wr()*8|0);a<w-8;a+=14+(wr()*6|0)) pixel(g,a,101,1,9,'#4c5048');
      pixel(g,6,105,w-12,1,'#575c53');
      for(let k=0;k<7;k++) pixel(g,8+wr()*(w-22),102+wr()*7,4+wr()*5,1,'#78946e99');
      const cx=Math.round(w/2);
      for(let i=0;i<3;i++){pixel(g,cx-24+i*3,104+i*3,48-i*6,3,i?'#b9bba6':'#d2d1b8');pixel(g,cx-24+i*3,106+i*3,48-i*6,1,'#5f6459');}
      // ---- wall zone
      pixel(g,10,58,w-20,40,'#cdbd96'); pixel(g,10,58,w-20,5,'#8f7f62');
      pixel(g,10,90,w-20,8,'#767a6c'); pixel(g,10,90,w-20,1,'#a9ab98');
      const cols=[]; for(let a=14;a<w-20;a+=37) cols.push(a);
      const lastCol=cols[cols.length-1]; const span=(w-20-14-7)/Math.max(1,cols.length-1);
      for(let i=0;i<cols.length;i++) cols[i]=Math.round(14+i*span);
      for(let i=0;i<cols.length-1;i++){
        const a0=cols[i]+8,bw=cols[i+1]-cols[i]-9, mid=(i===(cols.length-2)/2);
        pixel(g,a0-1,64,bw+2,26,'#5a2f20');
        pixel(g,a0,65,bw,24,'#2a2220');
        const gl=g.createLinearGradient(0,65,0,89); gl.addColorStop(0,'#f2c27a'); gl.addColorStop(1,'#9a603a');
        g.fillStyle=gl; g.globalAlpha=.62; g.fillRect(a0,65,bw,24); g.globalAlpha=1;
        for(let u=a0+4;u<a0+bw;u+=5) pixel(g,u,65,1,24,'#6e432c');
        for(let v=71;v<89;v+=6) pixel(g,a0,v,bw,1,'#6e432c');
        pixel(g,a0-1,64,bw+2,1,'#d29a60'); pixel(g,a0-1,89,bw+2,2,'#767a6c');
      }
      // ---- orange timber pillars + beams (matches the main hall)
      pixel(g,10,57,w-20,6,'#7a3c26'); pixel(g,10,57,w-20,1,'#d68a4c'); pixel(g,10,62,w-20,1,'#3b1c12');
      for(let a=14;a<w-20;a+=11) pixel(g,a,59,2,2,'#e4be70');
      for(const a of cols){
        pixel(g,a,60,8,38,'#b4622c'); pixel(g,a+1,60,2,38,'#e48c44'); pixel(g,a+6,60,2,38,'#6c3218'); pixel(g,a+3,60,1,38,'#c8743a');
        pixel(g,a-2,94,12,5,'#8d9082'); pixel(g,a-2,94,12,1,'#c6c7b2'); pixel(g,a-1,92,10,2,'#6e7266');
        pixel(g,a-2,56,12,3,'#7a3c26'); pixel(g,a-2,56,12,1,'#e0a060');
        polygon(g,'#6c3218',[[a-6,62],[a-1,56],[a-1,62]]); polygon(g,'#6c3218',[[a+14,62],[a+9,56],[a+9,62]]);
        polygon(g,'#b4622c',[[a-4,62],[a,57],[a,62]]); polygon(g,'#b4622c',[[a+12,62],[a+8,57],[a+8,62]]);
      }
      // hanging lanterns
      for(let i=0;i<cols.length-1;i++){
        const lx=Math.round((cols[i]+cols[i+1])/2)+4;
        pixel(g,lx,63,1,5,'#5a2f20'); ellipse(g,'#6a2a22',lx,75,4,6); ellipse(g,'#c25a40',lx,75,3,5);
        pixel(g,lx-1,73,3,5,'#f6bc6c'); pixel(g,lx-2,81,5,1,'#e4b868'); pixel(g,lx-1,82,3,2,'#a64a34');
      }
      // ---- hip roof: teal tiles, curved eaves, ridge ornaments
      const top=6, bot=50, ridgeL=w*.27;
      for(let yy=top;yy<=bot;yy++){
        const t=(yy-top)/(bot-top), xl=ridgeL+(2-ridgeL)*t, xr=w-xl;
        const sag=Math.pow(t,3)*5;
        for(let xx=Math.floor(xl);xx<=Math.ceil(xr);xx++){
          const col=Math.floor((xx-xl)/5), row=Math.floor((yy-top)/4);
          let c=T[(col+row)%2?1:2];
          if((yy-top)%4===3) c=T[0];
          else if((xx-xl)%5<1) c=T[0];
          else if((xx-xl)%5>3.2) c=T[3];
          pixel(g,xx,yy+sag,1,1,c);
        }
      }
      // hip ridges (diagonal highlights) and top ridge cap
      for(let yy=top;yy<=bot;yy++){
        const t=(yy-top)/(bot-top), xl=ridgeL+(2-ridgeL)*t, sag=Math.pow(t,3)*5;
        pixel(g,xl,yy+sag,3,1,'#9ac4ae'); pixel(g,w-xl-3,yy+sag,3,1,'#9ac4ae');
        pixel(g,xl+3,yy+sag,1,1,'#143236'); pixel(g,w-xl-4,yy+sag,1,1,'#143236');
      }
      pixel(g,ridgeL,top-3,w-2*ridgeL,4,'#3f8078'); pixel(g,ridgeL,top-3,w-2*ridgeL,1,'#a8d2bc'); pixel(g,ridgeL,top,w-2*ridgeL,1,'#143236');
      for(const fx of [ridgeL-1,w-ridgeL-3]){ polygon(g,'#d8b05c',[[fx,top],[fx+1,top-8],[fx+3,top-3],[fx+4,top-9],[fx+5,top]]); pixel(g,fx,top,5,1,'#8a6a30'); }
      // eave edge: round end tiles and upturned corners
      pixel(g,2,bot+4,w-4,3,'#12302f');
      for(let xx=4;xx<w-4;xx+=5){ ellipse(g,'#2e6a66',xx+1,bot+5,2.3,2.6); pixel(g,xx,bot+4,2,1,'#9ac4ae'); }
      for(const sgn of [-1,1]){
        const ex=sgn<0?2:w-2;
        polygon(g,'#12302f',[[ex,bot+5],[ex+sgn*-2+(sgn<0?-2:2),bot-5],[ex+(sgn<0?7:-7),bot+2],[ex+(sgn<0?9:-9),bot+7]]);
        polygon(g,'#3a7470',[[ex,bot+3],[ex+(sgn<0?-1:1),bot-4],[ex+(sgn<0?6:-6),bot+2]]);
      }
      pixel(g,6,bot+7,w-12,3,'rgba(30,18,14,.42)');
    },[x-w/2+12,y-31,w-24,31]);
  }

  function connectingWalk() {
    const x=592,y=449,w=96,h=157;
    pixel(land,x,y,w,h,'#a09272');
    for(let row=0;row*12<h;row++) for(let j=0;j<4;j++) {
      const a=x+j*24,b=y+row*12,depth=Math.min(11,y+h-b-1);
      pixel(land,a+1,b+1,23,depth,['#b6ab8c','#ada184','#b9ac8d','#b3a88b'][(j+row*3)%4]);
      pixel(land,a+2,b+1,21,1,'#c5b89a');
    }
    for(const edge of [x+1,x+w-3]) {
      pixel(land,edge,y,2,h,'#82765c');
      pixel(land,edge+1,y,1,h,'#c4b492');
    }
  }

  function buildMap() {
    drawTerrain();
    connectingWalk();
    gardenFinish();
    layout.beds.forEach(rect=>planter(...rect));
    courtInlay(...layout.court);
    courtInlay(...layout.lowerCourt);
    pixel(land,267,229,746,15,'#827c69');
    pixel(land,267,231,746,4,'#b9ae95');
    pixel(land,267,242,746,2,'#5d5f52');
    for(let x=268;x<1013;x+=31) {
      pixel(land,x,234,1,8,'#6f6b59');
      pixel(land,x+1,235,28,1,'#a39a85');
    }
    hall();
    // The wall line defines the entire map frame.
    for(let y=279;y<=870;y+=49) {wall(28,y,20,56,true);wall(1252,y,20,56,true);}
    // Connected north frontage: the hall and both wings sit in the same continuous wall.
    for(let x=43;x<mapWidth;x+=83) wall(x,229,85,106);
    for(let x=43;x<=541;x+=83) wall(x,884,85,41);
    for(let x=739;x<mapWidth;x+=83) wall(x,884,85,41);
    gate();
    for(const [i,[x,y,s]] of [[207,400,.84],[264,378,.72],[211,483,1.04],[354,396,.77],
      [1159,435,.74],[191,778,.73],[343,793,.80],[952,792,.82],[1091,790,.83],[180,320,.95],[372,330,.9],[1140,700,.95],[170,720,.9]].entries()) pine(x,y,s,i);
    for(const [x,y,s] of [[179,394,.81],[226,322,.67],[354,476,.91],[334,494,.68],
      [915,446,.92],[947,367,.80],[1030,370,.71],[1070,409,.81],[1046,475,.85],
      [952,478,.81],[159,759,.91],[353,804,.77],[908,754,.7],[1099,802,.9]]) rock(x,y,s);
    maple(311,482,.93,783);
    maple(1162,490,.68,852);
    maple(268,801,.88,899);
    maple(1024,796,.82,921);
    equipment('rack',867,262); equipment('drum',448,376);
    equipment('rack',466,664); equipment('drum',836,698);
    for(const [x,y] of [[489,452],[791,452],[589,512],[691,512],[849,404],
      [475,596],[806,596],[479,776],[801,776],[548,826],[733,826],
      [159,248],[390,248],[1120,248],[465,252],[815,252]]) lantern(x,y);
    const p=layout.pond;
    for(let i=0;i<54;i++) {
      const x=range(p.x-p.rx,p.x+p.rx),y=range(p.y-p.ry,p.y+p.ry);
      if(waterAt(x,y,-5)) pixel(land,x,y,range(2,7),1,pick(['#a6bd9a70','#6b9d8b7a','#294f574e']));
    }
    objects.sort((a,b)=>a.y-b.y || (a.type==='hall' ? 1 : b.type==='hall' ? -1 : 0));
  }

  for (const site of craneSites) {
    if (site.trait || site.id==='hac-linh-vu') objects.push({...site,type:'wild-crane',w:46,h:69});
  }
  objects.sort((a,b)=>a.y-b.y);

  function drawObject(item, time, hero, snowOpacity, reducedEffects) {
    if (item.type==='wild-crane') {
      ellipse(ctx,'#283e4560',item.x,item.y,15,4);
      drawWildCrane(ctx,atlases.craneBody,item.x,item.y,item.trait===3?-4:1,item.id==='hac-linh-vu');
      return;
    }
    if(item.type==='target') {drawTarget(ctx,item,reducedEffects.matches);return;}
    const {x,y,w,h}=item;
    const left=Math.round(x-w/2),top=Math.round(y-h);
    const covers=item.type==='tree';
    let lean=covers?plantBend(item, reducedEffects.matches)*.16:0;
    if(covers) {
      const bed=layout.beds.find(([a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h);
      if(bed) lean=clamp(lean,(bed[0]+2-left)/h,(bed[0]+bed[2]-left-w-2)/h);
    }
    const occludes=Math.abs(hero.x-x)<w*.49 && (item.type==='gateTop'
      ? hero.y<y && hero.y-12>top
      : y>hero.y && hero.y-12>top);
    const art=covers?item.covers[item.snowLoss && snowOpacity(item.snowLoss)>.56?1:0]:item.art;
    ctx.save();
    if(occludes) ctx.globalAlpha=.45;
    ctx.translate(Math.round(x),Math.round(y));
    if(lean) ctx.transform(1,0,-lean,1,0,0);
    if(item.type==='hall') {
      ctx.drawImage(art,left-Math.round(x),top-Math.round(y),w,h);
      for(const lamp of architecture.hallLamps) {
        const lx=lamp[0]*w/art.width-w/2,ly=lamp[1]*h/art.height-h;
        const glow=ctx.createRadialGradient(lx,ly,1,lx,ly,14);
        glow.addColorStop(0,'#ffab6552');
        glow.addColorStop(1,'#ffab6500');
        ctx.fillStyle=glow;
        ctx.fillRect(lx-14,ly-14,28,28);
      }
      ctx.restore();
      return;
    }
    if(item.hung) {
      const glow=ctx.createRadialGradient(0,-17,0,0,-17,15);
      glow.addColorStop(0,'#e4a35b42');
      glow.addColorStop(1,'#e4a35b00');
      ctx.fillStyle=glow;
      ctx.fillRect(-15,-32,30,30);
      if(!reducedEffects.matches) ctx.rotate(Math.sin(time*2.3+x)*.016);
    }
    ctx.drawImage(art,left-Math.round(x),top-Math.round(y),w,h);
    if(item.glow){
      const gx=item.glow[0],gy=item.glow[1]-6,fl=.9+.1*Math.sin(time*6+x);
      const glow=ctx.createRadialGradient(gx,gy,0,gx,gy,26);
      glow.addColorStop(0,'rgba(255,190,110,'+(.42*fl)+')');
      glow.addColorStop(1,'rgba(255,170,90,0)');
      ctx.fillStyle=glow;ctx.fillRect(gx-26,gy-26,52,52);
    }
    ctx.restore();
  }

  buildMap();

  const canWalk=(x,y)=>kheTrucCanWalk(x,y) &&
    !solids.some(([a,b,w,h])=>x>a-2&&x<a+w+2&&y>b-2&&y<b+h+2);
  const spawn = layout.spawn;

  const trainingPosts = createTrainingTargets([[590,358],[690,358],[640,298],[640,418],[585,687],[695,687]],'bamboo');
  objects.push(...trainingPosts);
  objects.sort((a,b)=>a.y-b.y);

  const environment = {
    palette: {
      cloudLight: ['#d8c49f','#d4be91'], cloudShadow:'#887a5d', cloudMid:'#b9a47a',
      traceDark:'#7c725e', traceMid:'#a18c6b', traceLight:'#d7c49e', traceGrain:'#bba779',
      dustShadow:'#beaa78', dustLight:'#dfc79a'
    },
    exposeSurface: (r,g,b) => [r*.84,g*.85,b*.86],
    showsGroundTrace: (x,y) => !waterAt(x,y,3) && !solids.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h),
    rippleOrigin: (x,y) => waterAt(x,y,-5) && waterAt(x,y) ? [x,y] : undefined,
    emitsWindDust: canWalk,
    showsWindTrace: canWalk,
    showsRipple: (x,y) => waterAt(x,y,-2)
  };

  function createRenderer({hero, feet}, character, effects, manualZoom=()=>1) {
    const {drawDashGhosts, drawAfterimages, drawHero} = character;
    const {reducedEffects, impact, windWaves, drawExposedGround, drawWaterRipples, traceSnow, drawCombatMotes, drawPowder, snowOpacity} = effects;
    let {width:screenWidth,height:screenHeight} = canvasViewport(ctx);
    let width=screenWidth, height=screenHeight;
    const mountZoom=createMountZoom(hero);
    const snow = Array.from({length: 34}, () => ({
      x: range(0,screenWidth), y: range(0,screenHeight), speed: range(9,26),
      opacity: range(.27,.87), size: pick([1,1,1,1,2,2,3,4]), phase: range(0,Math.PI*2)
    }));

    const waterLights=Array.from({length:32},()=>({x:range(layout.pond.x-layout.pond.rx,layout.pond.x+layout.pond.rx),y:range(layout.pond.y-layout.pond.ry,layout.pond.y+layout.pond.ry),phase:range(0,6.28)}));

    const camera = {x: hero.x - width/2, y: clamp(hero.y-height/2-76,layout.northView,mapHeight-height)};
    let vignette = createVignette();

    function createVignette() {
      const shade = ctx.createRadialGradient(screenWidth*.51,screenHeight*.47,screenHeight*.45,screenWidth*.51,screenHeight*.47,screenWidth*.62);
      shade.addColorStop(0,'#263f5900');
      shade.addColorStop(1,'#23384e1c');
      return shade;
    }

    function drawScene(dt, time) {
      const viewport = canvasViewport(ctx);
      if (viewport.width !== screenWidth || viewport.height !== screenHeight) {
        for (const flake of snow) {
          flake.x *= viewport.width / screenWidth;
          flake.y *= viewport.height / screenHeight;
        }
        ({width:screenWidth,height:screenHeight} = viewport);
        vignette = createVignette();
      }
      const zoom=Math.max(mountZoom(dt)*manualZoom(dt,reducedEffects.matches),screenWidth/mapWidth,
        screenHeight/(mapHeight-layout.northView));
      const nextWidth=screenWidth/zoom, nextHeight=screenHeight/zoom;
      camera.x+=(width-nextWidth)/2;
      camera.y+=(height-nextHeight)/2;
      width=nextWidth;
      height=nextHeight;
      camera.x += (clamp(hero.x-width/2,0,mapWidth-width)-camera.x) * Math.min(1,dt*5);
      camera.y += (clamp(hero.y-height/2-76,layout.northView,mapHeight-height)-camera.y) * Math.min(1,dt*5);
      const kick=(!reducedEffects.matches && impact.age<impact.life)
        ? impact.force*(1-impact.age/impact.life)**2 : 0;
      const recoil=directions[impact.direction];
      const cx=clamp(Math.round(camera.x+recoil.x*kick*Math.cos(impact.age*47)),0,mapWidth-width);
      const cy=clamp(Math.round(camera.y+kick*(recoil.y*Math.cos(impact.age*47)+.39*Math.sin(impact.age*58))),layout.northView,mapHeight-height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(ground,cx,cy,width,height,0,0,screenWidth,screenHeight);
      ctx.save();
      ctx.scale(zoom,zoom);
      ctx.translate(-cx,-cy);
      drawExposedGround(cx,cy,width,height);
      for (const glint of waterLights) {
        const x=glint.x+Math.sin(time*.65+glint.phase)*9,y=glint.y+Math.sin(time*.72+glint.phase)*3;
        if(!waterAt(x,y,-3)) continue;
        ctx.globalAlpha=.25+.18*Math.sin(time*2+glint.phase);
        pixel(ctx,x,y,3+(glint.x%4),1,'#d4dfad');
      }
      ctx.globalAlpha = 1;
      drawWaterRipples();
      const bird=craneProfile(hero.player);
      for (const site of craneRoutes.filter(route=>bird?.tier>=route.tier &&
        (!route.escort || route.escort===bird.escort)).flatMap(route=>[route,route.to])) {
        const pulse=reducedEffects.matches?0:Math.sin(time*3.2);
        ellipse(ctx,'#76dbc845',site.x,site.y,18+pulse,7);
        detailLine(ctx,site.x-6,site.y,site.x+6,site.y-5,'#b6fff0b8');
      }
      for (const site of craneSites) {
        if (site.route || site.trait || Math.hypot(hero.x-site.x,hero.y-site.y)>90) continue;
        pixel(ctx,site.x-2,site.y-15,4,4,'#a8fff0');
        pixel(ctx,site.x-1,site.y-18,2,3,'#79bfb6');
      }
      for (const wave of windWaves) if (wave.age < wave.life) traceSnow(wave);
      for (const foot of feet) {
        foot.age += dt;
        if (foot.age > 10) continue;
        ctx.save();
        ctx.translate(Math.round(foot.x),Math.round(foot.y));
        ctx.rotate(foot.angle);
        ctx.globalAlpha = .57 * (1-foot.age/10);
        pixel(ctx,-2,-2,3,4,'#819bb2');
        pixel(ctx,-1,-2,2,2,'#637f9d');
        ctx.restore();
      }
      const expired = feet.findIndex((foot)=>foot.age <= 10);
      if (expired < 0) feet.length = 0;
      else if (expired > 0) feet.splice(0, expired);

      drawDashGhosts();
      let heroDrawn = false;
      const absentCranes=presence.me()?.wildCranes?.gone;
      for (const item of objects) {
        if (item.type==='wild-crane' && absentCranes?.includes(item.id)) continue;
        if (!heroDrawn && item.y > hero.y) { drawAfterimages(); drawHero(); heroDrawn = true; }
        const halfWidth=(item.w||35)/2;
        if(item.x+halfWidth<cx||item.x-halfWidth>cx+width||item.y<cy-6||item.y-(item.h||50)>cy+height) continue;
        drawObject(item, time, hero, snowOpacity, reducedEffects);
      }
      if (!heroDrawn) { drawAfterimages(); drawHero(); }
      drawCombatMotes();
      drawPowder();
      drawTrainingDamage(ctx,trainingPosts,reducedEffects.matches);
      ctx.restore();

      if(!reducedEffects.matches) {
      const windKick=reducedEffects.matches?0:kick*10;
      for (const flake of snow) {
        const near=1-Math.min(1,Math.abs(flake.y-(hero.y-cy)*zoom)/109);
        flake.x += recoil.x*windKick*near*dt;
        flake.y += recoil.y*windKick*near*dt;
        if (flake.y < -4) flake.y += screenHeight+8;
        if (flake.x < -4) flake.x += screenWidth+8;
        flake.x += (flake.speed + Math.sin(time*.95+flake.phase)*8 + Math.sin(time*.6)*7) * dt;
        flake.y += flake.speed * (.48 + flake.size*.095) * dt;
        if (flake.x > screenWidth+4) flake.x -= screenWidth+8;
        if (flake.y > screenHeight+4) flake.y -= screenHeight+8;
        ctx.globalAlpha = flake.opacity;
        if (flake.size > 2) {
          ctx.globalAlpha = flake.opacity*.32;
          pixel(ctx,flake.x-1,flake.y-1,flake.size+2,flake.size+1,'#eff6f0');
          ctx.globalAlpha = flake.opacity*.82;
        }
        pixel(ctx,flake.x,flake.y,flake.size,Math.max(1,flake.size-1),'#d8c99a');
      }
      ctx.globalAlpha = 1;
      }
      ctx.fillStyle = vignette;
      ctx.fillRect(0,0,screenWidth,screenHeight);
    }

    return drawScene;
  }

  return {
    title: 'Võ Quán Khê Trúc', spawn, mapWidth, mapHeight, ground, objects, terrainNoise, trainingPosts, environment,
    canWalk, createRenderer,
    leavesFootprint: (x,y) => !waterAt(x,y,4),
    emitsDashDust: canWalk
  };
}
