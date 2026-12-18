import {swordsmanFiles} from '../characters/atlas.js';
import {loadCostumeArt,ownCostumeFiles} from '../characters/costume-art.js';
import {drawNameplate} from '../characters/nameplate.js';
import {createSwordsmanRenderer} from '../characters/render-swordsman.js';
import {loadAtlases} from '../engine/assets.js';
import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {techniques} from '../skills/sword-combo.js';
import {drawBossPreview} from '../tower/boss-art.js';
import {towerBosses} from '../tower/enemies.js';
import {hasGuardianSheet,loadGuardianArt} from '../tower/guardian-art.js';
import {createGuardianPreview} from '../tower/guardian-preview.js';
import {loadWolfPreview} from '../tower/wolf-art.js';
import {createWolfPreview} from '../tower/wolf-preview.js';
import {drawTowerEffect,drawTowerLook,drawTowerTitle} from './tower-title.js';

const width=448,height=336,center=width/2,ground=248;
const tau=Math.PI*2;
let backdrop,characters;

function bamboo(g,random,x,foot,scale,lean,colours) {
  g.save();
  g.translate(x,foot);
  g.rotate(lean);
  g.scale(scale,scale);
  const [shade,main,light]=colours;
  for(let end=0;end>-470/scale;end-=39) {
    pixel(g,-5,end-39,10,40,shade);
    pixel(g,-3,end-39,7,39,main);
    pixel(g,-2,end-38,1,37,light);
    pixel(g,-6,end-1,12,3,shade);
    pixel(g,-6,end-2,11,1,light);
    if(random()<.45) continue;
    const side=random()>.5?1:-1;
    g.save();
    g.translate(0,end);
    g.scale(side,1);
    detailLine(g,0,0,31,-27,main,1.4);
    for(let j=0;j<10;j++) {
      const a=5+random()*27,b=-a*.86;
      const dx=7+random()*20,dy=32*random()-18;
      polygon(g,j%4?shade:main,[[a,b],[a+dx*.42,b+dy*.35-3],[a+dx,b+dy],[a+dx*.5,b+dy*.4+1]]);
    }
    g.restore();
  }
  g.restore();
}

function forest() {
  const scene=canvas(width,height),g=scene.getContext('2d'),random=randomFrom(97456);
  const bg=g.createRadialGradient(center,132,9,center,125,253);
  bg.addColorStop(0,'#dfedaf');
  bg.addColorStop(.26,'#81caa1');
  bg.addColorStop(.61,'#337e70');
  bg.addColorStop(1,'#133a40');
  g.fillStyle=bg;
  g.fillRect(0,0,width,height);
  for(let j=0;j<3;j++) {
    g.globalAlpha=.25;
    polygon(g,'#20645a',[[0,253],...Array.from({length:67},(_,i)=>
      [7*i,132+Math.cos(i*.25+j*1.4)*24+random()*14+j*21]),[width,253]]);
    for(let i=0;i<20;i++) {
      bamboo(g,random,random()*width,171+j*24,.23+j*.125,random()*.27-.125,
        ['#1a5054','#397f70','#a8d993']);
    }
  }
  g.globalAlpha=1;
  for(const x of [26,53,111,332,408,455]) {
    bamboo(g,random,x,210,.73,random()*.4-.2,['#23564f','#2a6860','#7da879']);
  }
  for(let j=0;j<15;j++) {
    const x=random()*width;
    polygon(g,'#ffe89c13',[[x,0],[x+random()*37,0],[x-85,215],[x-137,215]]);
  }
  const water=g.createLinearGradient(0,198,0,height);
  water.addColorStop(0,'#628e73');
  water.addColorStop(.3,'#235e59');
  water.addColorStop(1,'#0f3536');
  g.fillStyle=water;
  g.fillRect(0,198,width,height-198);
  for(let i=0;i<640;i++) {
    const x=random()*width;
    pixel(g,x,198+random()*123,random()*22,1,Math.abs(x-center)<80?'#c1f5ab30':'#102e3859');
  }
  for(const side of [-1,1]) {
    g.save();
    if(side<0) {
      g.translate(width,0);
      g.scale(-1,1);
    }
    for(let j=0;j<14;j++) {
      const x=j*9,y=223-26*Math.cos(j*.14),r=random()*22+11;
      polygon(g,'#11373b',[[x-r,y],[x-r*.73,y-r],[x+5,y-.8*r],[x+r,y],[x+6,y+6]]);
      polygon(g,'#29594f',[[x-r*.73,y-r],[x+5,y-.8*r],[x+r,y],[x+9,y-4]]);
      detailLine(g,x-r*.73,y-r,x+6,y-.8*r,'#86a76d',2);
    }
    for(const [x,y,w,lean] of [[18,229,1.6,.16],[64,212,1.08,-.16],[4,252,2.2,-.07]]) {
      bamboo(g,random,x,y,w,lean,['#102f32','#195043','#659569']);
    }
    for(let i=0;i<84;i++) {
      const x=random()*125,y=185+random()*44;
      ellipse(g,i%3?'#12423c':'#32634c',x,y,random()*11,random()*4);
      pixel(g,x,y-3,random()*6,1,'#8cad64');
    }
    g.restore();
  }
  // Carved jade landing reflected in the water.
  ellipse(g,'#0c28329f',center,ground+24,164,41);
  const point=(i,r,dy=0)=>[center+r*Math.cos(i),ground+dy+r*.24*Math.sin(i)];
  for(let i=0;i<18;i++) {
    const a=i*Math.PI/18,b=a+Math.PI/18;
    polygon(g,['#354747','#283a3c','#334949'][i%3],
      [point(a,147),point(b,147),point(b,147,21),point(a,147,21)]);
    detailLine(g,...point(a,147),...point(a,147,21),'#162d33',2);
    detailLine(g,...point(a,147,16),...point(b,147,16),'#7a7551');
  }
  for(const [r,c] of [[148,'#8f9d78'],[145,'#364d48'],[138,'#a9ab73'],[136,'#4b675e'],[117,'#293f43'],[115,'#98ad7f'],[112,'#456c61']]) {
    ellipse(g,c,center,ground,r,r*.24);
  }
  for(let i=0;i<36;i++) {
    const a=i*tau/36;
    detailLine(g,...point(a,119),...point(a,137),'#263936');
    if(i%3===0) {
      const [x,y]=point(a+.07,126);
      polygon(g,'#e7c78e',[[x-4,y],[x,y-2],[x+4,y],[x,y+2]]);
    }
  }
  for(const side of [-1,1]) for(let i=0;i<240;i++) {
    const x=random()**1.7*191,y=271+x*.3+random()*74;
    const px=side<0?x:width-x;
    const angle=random()*2.3-1;
    polygon(g,i%6?'#0e302f':'#1d583e',[[px,y],[px+6,y+3],[px+Math.sin(angle)*19,y-14*Math.cos(angle)]]);
  }
  return scene;
}

function leaves(g,time,front,floor) {
  for(let i=0;i<(front?9:38);i++) {
    const age=(i*.713+time*(.052+i%6*.007))%1;
    const x=(i*97+age*126+Math.sin(age*12+i)*12)%(width+50)-25;
    const y=height*age;
    const angle=i+age*8,dx=Math.sin(angle)*(front?9:4);
    if(front && Math.abs(x-center)<76 && y>100 && y<245) continue;
    g.globalAlpha=Math.min(age*10,(1-age)*8,1);
    if(floor===4) ellipse(g,'#eefbffd0',x,y,front?2:1,front?2:1);
    else polygon(g,floor===5?'#ffbdb4':i%3?'#91c85e':'#f2e598',[[x-dx,y+3],[x,y-2],[x+dx,y-3],[x,y+2]]);
  }
  g.globalAlpha=1;
}

// One RAF per visible preview, stopped on tab changes and dialog close.
export function animateTowerPreview(target,{floor,player,look}) {
  const g=target.getContext('2d');
  target.width=width;
  target.height=height;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fight={direction:1,index:-1,age:0};
  let actor,renderer,frame,stopped=false;
  const densityFactor=floor===1 || hasGuardianSheet(floor)?2:1;
  let base=ground,scale=1,wolf,guardian;
  backdrop??=forest();
  function draw(now) {
    frame=undefined;
    if(stopped || !target.isConnected) return;
    const time=reduced.matches?0:now/1000;
    g.setTransform(densityFactor,0,0,densityFactor,0,0);
    g.imageSmoothingEnabled=false;
    const vertical=base/ground;
    const stageWidth=target.width/densityFactor;
    const boardWidth=Math.max(stageWidth,width*vertical);
    const top=(base-ground*Math.max(vertical,(height-base)/(height-ground)));
    g.drawImage(backdrop,(stageWidth-boardWidth)/2,top,boardWidth,(base-top)*height/ground);
    g.translate(stageWidth/2,base);
    g.scale(scale,scale);
    g.translate(-center,-ground);
    if(floor===4) {
      g.fillStyle='#577cd152';
      g.fillRect(0,0,width,height);
    }
    leaves(g,time,false,floor);
    const radius=79+Math.sin(time)*3;
    const halo=g.createRadialGradient(center,ground-63,radius*.3,center,ground-63,radius*1.6);
    halo.addColorStop(0,floor===4?'#c2faffad':'#f2ffbe99');
    halo.addColorStop(1,'#adffaa00');
    g.fillStyle=halo;
    g.fillRect(center-150,ground-207,300,243);
    if(floor===1) {
      if(wolf) wolf(g,center,ground+2,time);
    } else if(hasGuardianSheet(floor) && guardian!==null) {
      if(guardian) guardian(g,center,ground+1,time,target.hasAttribute('data-beast'));
    } else if(floor) {
      drawBossPreview(g,floor,center,ground+3,1.7,time);
    } else if(renderer) {
      const slash=look==='moc-anh';
      const strike=techniques[0];
      fight.age=reduced.matches?strike.strike+.07:time%1.35;
      fight.index=slash && fight.age<strike.end?0:-1;
      g.save();
      g.translate(slash?center-42:center,ground);
      g.scale(2.55,2.55);
      if(look==='truc-diep') drawTowerLook(g,0,0,time);
      renderer.drawHero(0);
      if(slash && fight.index===0) drawTowerEffect(g,0,0,time,1);
      drawNameplate(g,{name:player.name||'Kiếm tu',realm:player.tier.label,skin:player.skin},0,-3,
        {spriteScale:1,now:time,reducedEffects:reduced.matches});
      if(look==='so-nhap' || look==='de-nhat') drawTowerTitle(g,0,-80,look,time);
      g.restore();
    }
    leaves(g,time,true,floor);
    if(!reduced.matches) frame=requestAnimationFrame(draw);
  }
  function schedule() {
    if(!stopped && frame===undefined) frame=requestAnimationFrame(draw);
  }
  const fit=()=>{
    const {width:w,height:h}=target.getBoundingClientRect();
    if(!w || !h) return;
    const caption=target.nextElementSibling.getBoundingClientRect().height;
    const density=height/h;
    target.width=Math.ceil(w*density)*densityFactor;
    target.height=height*densityFactor;
    base=Math.max(96,Math.min(ground,height-(caption+3)*density));
    scale=Math.min(1.12,target.width/densityFactor/(floor===9?332:284),base/245);
    schedule();
  };
  const observer=new ResizeObserver(fit);
  observer.observe(target);
  target.addEventListener('formchange',schedule);
  observer.observe(target.nextElementSibling);
  if(floor===1) {
    loadWolfPreview().then(image=>{
      if(stopped) return;
      wolf=createWolfPreview(image);
      schedule();
    }).catch(()=>{ /* Starting the fight retries the assets and reports any error. */ });
  }
  if(hasGuardianSheet(floor)) {
    loadGuardianArt(floor,true).catch(()=>null).then(art=>{
      if(stopped) return;
      guardian=art && createGuardianPreview(art.side,towerBosses[floor-1].kind,art.ivory?.side??art.beast?.side);
      schedule();
    });
  }
  if(player) {
    actor={player:{...player,tower:undefined},hp:1,x:0,y:0,direction:look==='moc-anh'?1:2,stride:0};
    characters??=loadAtlases(swordsmanFiles).catch(()=>{ characters=undefined; });
    void characters.then(async atlases=>{
      // Bring this player's costume before the first drawing.
      if (atlases) await loadCostumeArt(atlases,ownCostumeFiles(player)).catch(()=>{});
      if(stopped || !atlases) return;
      renderer=createSwordsmanRenderer(g,atlases,actor,{fight,dash:{}},{reducedEffects:reduced},{spriteScale:1,drawSpirit:false});
      schedule();
    });
  }
  schedule();
  reduced.addEventListener('change',schedule);
  return ()=>{
    stopped=true;
    target.removeEventListener('formchange',schedule);
    observer.disconnect();
    cancelAnimationFrame(frame);
    reduced.removeEventListener('change',schedule);
  };
}
