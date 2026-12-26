import {guardAura} from './kiem-trung/relics.js';
import {createHuntReactions,huntFlash,huntRecoil} from './hunt-reactions.js';
import {drawImpact,drawImpactDust} from '../effects/impact-art.js';
import {bossPoses,bossFallMs} from './boss-poses.js';
import {bossShadow,bossTitle,paintBody,skillTip} from './boss-title.js';
import {dragonSpell,drawDragon} from './thien-loi/dragon.js';
import {bossSpell} from './boss-spells.js';
import {lightningImpact} from './thien-loi/impact.js';
import {wake,spray} from './van-moc/water-combat.js';
import {trialArt} from './trials.js';
import {iceVeinMapId} from './dong-bang-mach/layout.js';
import {drawWildDetails} from '../npcs/snow-wild-art.js';
import {drawCaterpillar} from '../npcs/thanh-dang.js';
import {drawPhuAnh} from '../npcs/phu-anh.js';
import {drawBeetle} from '../npcs/tuyet-dinh.js';
import {drawLakeFish} from '../npcs/lien-dam.js';
import {drawStunMark} from '../effects/stun-mark.js';
import {drawHuntMark} from '../npcs/hunt-balance.js';
import {huntSpecies} from './regional-hunts.js';
import {traceSkillArea} from '../skills/ground-aim.js';

// Quái thường Rừng Tuyết dùng lại sprite sheet của trại cũ: 6 khung × 4 hàng (đứng, đi, đánh, gục), mỗi khung 64×48.
const sheet={cellWidth:64,cellHeight:48,frames:6,rows:{idle:0,walk:1,attack:2,down:3}};
function sheetFrame(hunt,now) {
  if (hunt.phase==='down') return [sheet.rows.down,Math.min(5,Math.floor(hunt.downAge/95))];
  if (hunt.phase==='windup' || hunt.phase==='recovery') return [sheet.rows.attack,hunt.phase==='windup'?Math.min(2,Math.floor(progress(hunt)/.34)):3];
  if (hunt.phase==='chase') return [sheet.rows.walk,Math.floor(now/110)%sheet.frames];
  return [sheet.rows.idle,Math.floor(now/260)%sheet.frames];
}

function progress(hunt) {
  const attack=huntSpecies.get(hunt.species).attacks[hunt.attack?.index];
  return attack ? Math.max(0,Math.min(1,1-hunt.attack.remaining/(hunt.attack.duration??attack.windup))) : 0;
}

// Sample the server's footprint on the ground, including the long edges
// of a charge that can start on the shelf and end partway down a slope.
function traceSlopeAttack(ctx,project,hunt,attack) {
  const {x,y}=hunt.attack;
  if(attack.shape==='circle'){
    traceSkillArea(ctx,project,hunt.attack,{shape:'circle',radius:attack.reach});
    return;
  }
  const angle=Math.atan2(hunt.dy,hunt.dx),dx=Math.cos(angle),dy=Math.sin(angle);
  const point=(u,v)=>project(x+dx*u-dy*v,y+dy*u+dx*v);
  const w=attack.width,r=attack.reach;
  ctx.beginPath();
  ctx.moveTo(...point(0,-w));
  function edge(a,b,c,d){
    const n=Math.ceil(Math.hypot(c-a,d-b)/12);
    for(let i=1;i<=n;i++)ctx.lineTo(...point(a+(c-a)*i/n,b+(d-b)*i/n));
  }
  edge(0,-w,r,-w);edge(r,-w,r,w);
  edge(r,w,0,w);edge(0,w,0,-w);
  ctx.closePath();
}
// Native atlas rectangles, with the baseline at the bottom of each frame.
// Share the decoded sheet across enemy types and all three attack poses.
const forestFrames={
  'moc-doc-chu':[89,123,462,396], 'linh-oa':[696,69,472,445],
  'dang-ngu':[35,680,548,488], 'thu-ve':[631,629,596,548],
  'doc-dang-vuong':[10,20,492,450]
};
const treeFrames=[[22,7,358,360],[399,7,366,356],[765,25,483,338]];
const thunderFrames={
  'loi-ngu':[13,25,481,438],'tu-dien-chu':[524,42,487,400],
  'van-giap-trung':[1037,28,490,408],'loi-hat':[13,504,485,484],
  'loi-ve':[575,481,428,515],'thien-loi-su':[1031,469,502,527]
};
const palaceFrames={
  'nham-tich':[4,53,496,414],'hoa-giap-trung':[522,62,497,408],
  'xich-hat':[1034,6,502,472],'nham-nha-tru':[5,554,514,442],
  'hoa-ve':[545,512,403,501],'dia-hoa-ho-phap':[1031,513,505,500]
};
// Khung do scripts/bake-sword-tomb.py in ra.
const tombFrames={
  'tan-kiem-linh':[0,0,144,182],'thiet-thi':[148,0,194,198],'kiem-giap-trung':[346,0,214,140],
  'kiem-vu-nha':[564,0,196,170],'kiem-no':[764,68,256,170],'thu-mo-tuong':[1024,0,512,426]
};
// Boss vẽ theo dải: phần thân trong khung đầu của dáng đứng, dùng để tính tỉ lệ và vẽ tạm khi dải khác chưa tải.
const poseBodies={'kiem-trung':['kiem-trung/boss/kiem-khoi-tinh',[34,56,428,368]],'sa-mac':['sa-mac/boss/thach-quan-dung',[144,92,258,336]]};
// The second row of the original trial boss sheet is Ma Viên.
const apeFrames=[[21,426,352,332],[399,415,354,347],[754,437,485,317]];
const hardColors={
  'khe-truc':'#e7e7cb', 'rung-tuyet':'#d3ebff', 'lien-vu':'#8be6c8', 'sa-mac':'#f9cf8a', 'dung-nham':'#ffac79', 'vong-trieu':'#99e8ff'
};

// Resample each atlas pose once, retaining dark contours at gameplay size.
// The cached pixels stay fixed while the camera moves and zooms.
function forestSprite(image,frame,w,h){
  const sprite=document.createElement('canvas');
  sprite.width=w*2;sprite.height=h*2;
  const g=sprite.getContext('2d');
  g.imageSmoothingQuality='high';
  g.drawImage(image,...frame,0,0,sprite.width,sprite.height);
  const pixels=g.getImageData(0,0,sprite.width,sprite.height);
  const d=pixels.data,src=d.slice(),stride=sprite.width*4;
  for(let i=stride+4;i<d.length-stride-4;i+=4){
    if(!src[i+3])continue;
    for(let k=i;k<i+3;k++){
      const mean=(src[k-4]+src[k+4]+src[k-stride]+src[k+stride])*.25;
      d[k]=src[k]+Math.max(-28,Math.min(24,(src[k]-mean)*.8));
    }
  }
  g.putImageData(pixels,0,0);
  return sprite;
}

export function createHuntRenderer(ctx,hero,reducedEffects) {
  const images=new Map(),forestSprites=new Map(),gaits=new Map(),reactions=createHuntReactions();
  return (hunts,project,locked,now)=>{
    for (const hunt of hunts) {
      const species=huntSpecies.get(hunt.species);
      const fall=species && bossPoses[species.area] && species.rank==='boss'?bossFallMs:540;
      if (!species || !hunt.hp && !(hunt.downAge<fall)) continue;
      const existing=species.area==='khe-truc' || species.area==='rung-tuyet' && !species.elite && !species.own || species.area===iceVeinMapId;
      const boss=species.rank==='boss';
      const caterpillar=species.id==='thanh-dang-trung';
      const ghost=species.id==='phu-anh';
      const beetle=species.id==='tuyet-dinh-tinh-anh';
      const fish=species.id==='lien-dam-yeu-ngu';
      const pose=hunt.phase==='windup'?1:hunt.phase==='recovery' && hunt.attack && hunt.attack.remaining>(hunt.attack.duration??species.attacks[hunt.attack.index].recovery)-300?2:0;
      const palace=species.area==='xich-diem';
      const thunder=species.area==='thien-loi';
      const dragon=species.skin==='loi-long';
      const reduced=!!reducedEffects?.matches;
      const tomb=species.area==='kiem-trung';
      const still=boss?poseBodies[species.area]:undefined;
      const bodies=palace?apeFrames:treeFrames;
      const frame=still?still[1]:thunder?thunderFrames[species.skin]:tomb?tombFrames[species.skin]:palace?(boss?bodies[pose]:palaceFrames[species.skin]):
        species.area==='van-moc'?(boss?bodies[pose]:forestFrames[species.skin]):null;
      const atlas=still?still[0]:frame?(thunder?'thien-loi/yeu-thu':tomb?'kiem-trung/yeu-thu':boss?'van-moc/thu-yeu':palace?'xich-diem/yeu-thu':
        'van-moc/'+(species.rank==='mini'?species.skin:'yeu-thu')):null;
      const key=atlas??(boss?species.id+pose:existing || species.trial?species.art:species.id);
      let image=images.get(key);
      if (!image) {
        image=new Image();
        image.src=caterpillar?new URL('../../assets/npcs/regional-hunts/thanh-dang-8.webp',import.meta.url).href:
          ghost?new URL('../../assets/npcs/regional-hunts/phu-anh-8.webp',import.meta.url).href:
          beetle?new URL('../../assets/npcs/regional-hunts/tuyet-dinh-8.webp',import.meta.url).href:
          fish?new URL('../../assets/npcs/regional-hunts/lien-dam-8.webp',import.meta.url).href:
          tomb && !boss?new URL('../../assets/maps/kiem-trung/yeu-thu.webp?v=3dea4b8',import.meta.url).href:
          atlas?new URL('../../assets/maps/'+atlas+'.webp',import.meta.url).href:
          boss?trialArt(species.trial,pose):new URL(`../../assets/npcs/${existing?'snow-camps':'regional-hunts'}/${key}.png`,import.meta.url).href;
        images.set(key,image);
      }
      if(dragon && !images.has('loi-long')){
        const sheet=new Image();
        sheet.src=new URL('../../assets/maps/thien-loi/loi-long.webp',import.meta.url).href;
        images.set('loi-long',sheet);
      }
      // Kiếm Trủng dùng một khung 560×460 cho mọi trạng thái, không tải dải động tác cũ.
      const poses=boss && !tomb && bossPoses[species.area];
      if(poses)poses.load(images);
      const color=species.color??hardColors[species.area];
      const [x,y]=project(hunt.x,hunt.y);
      const size=Math.round((species.elite?64:existing?46:34)*(species.scale??1));

      const mine=hero?.lastImpact, struck=reactions.read(hunt,hero,now,{boss,elite:species.elite,
        critical:Boolean(mine?.critical && now-mine.at<130 && Math.hypot(hunt.x-hero.x,hunt.y-hero.y)<330)});
      const hitAge=struck ? now-struck.at : -1, recoil=struck && huntRecoil(struck,hitAge,reduced);
      ctx.save();
      ctx.translate(Math.round(x),Math.round(y));
      if (hunt.spawnAge<500) ctx.globalAlpha*=.25+.0015*hunt.spawnAge;
      if (!hunt.hp) ctx.globalAlpha=fall===540?Math.max(0,1-hunt.downAge/540):Math.min(1,(fall-hunt.downAge)/500);
      const swim=fish || hunt.swimming;
      const dip=swim?Math.round(size*.39+Math.sin(now/310+hunt.x)*1.3):0;
      if(boss)bossShadow(ctx,size*(dragon?.42:.38),hunt.lift);
      else if(!fish) {
        ctx.fillStyle=swim?'#082c3b9a':'#12232a70';
        ctx.beginPath();
        ctx.ellipse(0,1,size*.33,5,0,0,Math.PI*2);
        ctx.fill();
      }
      if(swim)wake(ctx,now,size,false);
      const attack=species.attacks[hunt.attack?.index];
      if(dragon && attack){
        ctx.save();
        ctx.translate(-Math.round(x),-Math.round(y));
        dragonSpell(ctx,hunt,attack,project,reduced);
        ctx.restore();
      } else if(boss && !thunder && attack){
        ctx.save();
        ctx.translate(-Math.round(x),-Math.round(y));
        bossSpell(ctx,hunt,attack,project,now,reduced,species.area);
        ctx.restore();
      } else if (attack && (hunt.phase==='windup' || hunt.phase==='recovery' && hunt.attack.remaining>(hunt.attack.duration??attack.recovery)-(attack.linger??(thunder?300:120)))) {
        const charged=hunt.phase==='windup'?progress(hunt):1;
        ctx.save();
        const slope=palace || thunder || tomb || species.area==='van-moc' || species.area===iceVeinMapId;
        if(slope)ctx.translate(-Math.round(x),-Math.round(y));
        else {
          const [tx,ty]=project(hunt.attack.x,hunt.attack.y);
          ctx.translate(tx-x,ty-y);
        }
        ctx.globalAlpha=.45+charged*.55;
        ctx.fillStyle=thunder?(hunt.phase==='recovery'?'#7945ff99':'#be63ff55'):hunt.phase==='recovery' && attack.linger?'#f0683a77':'#e47c5d49';
        ctx.lineWidth=1.6;
        ctx.strokeStyle=charged>.72?'#fff1ac':thunder?'#c8a6ff':'#972833';
        if (slope) {
          traceSlopeAttack(ctx,project,hunt,attack);
          ctx.fill();
          ctx.stroke();
        } else if (attack.shape==='circle') {
          ctx.beginPath();
          ctx.arc(0,0,attack.reach,0,Math.PI*2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.rotate(Math.atan2(hunt.dy,hunt.dx));
          ctx.fillRect(0,-attack.width,attack.reach,attack.width*2);
          ctx.strokeRect(0,-attack.width,attack.reach,attack.width*2);
        }
        if(thunder&&hunt.phase==='recovery')lightningImpact(ctx,attack,hunt,project);
        ctx.restore();
      }
      // Bụi nằm dưới thân để không che con quái nhỏ.
      if(struck?.heavy && !boss && !reduced && !swim)drawImpactDust(ctx,0,2,hitAge,.8);
      if ((dragon && images.get('loi-long')?.naturalWidth) || (image.complete && image.naturalWidth)) {
        ctx.save();
        if(hunt.lift)ctx.translate(0,-Math.round(hunt.lift));
        if(recoil)ctx.translate(Math.round(recoil.x),Math.round(recoil.y-recoil.lift));
        // Lóe bằng cách vẽ chồng thân một lớp cộng sáng: nhẹ hơn bộ lọc và chạy được trên iPhone.
        const bright=struck ? huntFlash(struck,hitAge)*(dragon ? .5 : 1) : hunt.flash ? .35 : 0;
        const tint=[species.tint,hunt.mutant?'hue-rotate(68deg) saturate(1.5)':'',boss && !dragon && hunt.hp*2<=hunt.maxHp?'saturate(1.45) brightness(1.12)':''].filter(Boolean).join(' ')||'none';
        if(tomb)guardAura(ctx,species,size,hunt,reduced?0:now/1000);
        const body=()=>{
          ctx.imageSmoothingEnabled=false;
          if(caterpillar) return drawCaterpillar(ctx,image,hunt,now,attack,reduced,size);
          if(ghost) return drawPhuAnh(ctx,image,hunt,now,attack,reduced,size);
          if(beetle) return drawBeetle(ctx,image,hunt,now,attack,reduced,size);
          if(fish) return drawLakeFish(ctx,image,hunt,now,attack,reduced,size);
          if (boss?hunt.dx>0:hunt.dx<0) ctx.scale(-1,1);
          const bob=hunt.phase==='chase'?Math.round(Math.sin(now/80)*2):0;
          if(dragon){
            let overlap;
            if(hero && hero.y<hunt.y){
              const [hx,hy]=project(hero.x,hero.y);
              if(Math.abs(hx-x)<285 && hy-y>-430)overlap=[(hx-x)*(hunt.dx>0?-1:1),hy-y];
            }
            drawDragon(ctx,hunt,image,size,now,hunt.phase==='windup'?progress(hunt):0,reduced,images.get('loi-long'),overlap);
          } else if (existing) {
            // Chỉ cắt một khung của sprite sheet, không vẽ cả tấm.
            const [row,frame]=sheetFrame(hunt,now);
            const height=Math.round(size*sheet.cellHeight/sheet.cellWidth);
            if(species.area==='rung-tuyet' || species.area===iceVeinMapId) {
              // Keep the fur, armour and tusks on the same pixel grid as the base pose.
              ctx.translate(0,bob);
              ctx.scale(size/sheet.cellWidth,height/sheet.cellHeight);
              ctx.drawImage(image,frame*64,row*48,64,48,-32,-38,64,48);
              ctx.filter='none';
              drawWildDetails(ctx,species.wild??species.id,row,frame);
            } else {
              ctx.drawImage(image,frame*sheet.cellWidth,row*sheet.cellHeight,sheet.cellWidth,sheet.cellHeight,
                -size/2,-height+bob+6,size,height);
            }
          } else if (boss && frame) {
            let gait=gaits.get(hunt.id);
            if(!gait)gaits.set(hunt.id,gait={x:hunt.x,y:hunt.y,run:0});
            const moved=Math.hypot(hunt.x-gait.x,hunt.y-gait.y);
            if(hunt.phase!=='chase')gait.run=0;
            else if(moved<90)gait.run+=moved;
            gait.x=hunt.x;gait.y=hunt.y;
            // Vẽ thẳng từ ảnh gốc, mọi dáng chung một tỉ lệ để thân không đổi cỡ giữa các dáng.
            const unit=size*.92/(still?frame:bodies[0])[3], w=Math.round(frame[2]*unit), h=Math.round(frame[3]*unit);
            let overlap;
            if(hero && hero.y<hunt.y){
              const [hx,hy]=project(hero.x,hero.y);
              if(Math.abs(hx-x)<w*.55 && hy-y>-h)overlap=[(hx-x)*(hunt.dx>0?-1:1),hy-y];
            }
            const [name,column]=tomb?[atlas,0]:poses.at(hunt,attack,gait.run,now,reduced), sheet=images.get(name);
            if(sheet?.naturalWidth)paintBody(ctx,sheet,[column*560,0,560,460,
              -Math.round(280*unit),2-Math.round(420*unit),Math.round(560*unit),Math.round(460*unit)],overlap);
            else paintBody(ctx,image,[...frame,-Math.round(w/2),2-h,w,h],overlap);
          } else {
            const height=frame?Math.round(size*(boss ? .92 : .90)):boss?size:Math.round(size*image.naturalHeight/image.naturalWidth);
            const lean=hunt.phase==='windup' ? -2-4*progress(hunt) : hunt.phase==='recovery' ? 3 : 0;
            if (!hunt.hp) ctx.rotate(.18+hunt.downAge/600);
            const w=frame?Math.round(height*frame[2]/frame[3]):boss?Math.round(height*image.naturalWidth/image.naturalHeight):size;
            if(frame){
              if(!forestSprites.has(frame))forestSprites.set(frame,forestSprite(image,frame,w,height));
              const sprite=forestSprites.get(frame),left=Math.round(-w/2+lean),top=-height+bob+2+dip;
              if(swim){
                ctx.save();
                ctx.globalAlpha*=.29;
                ctx.drawImage(sprite,left,top,w,height);
                ctx.restore();
                ctx.beginPath();ctx.rect(-w,-height,2*w,height);ctx.clip();
              }
              ctx.drawImage(sprite,left,top,w,height);
            }else ctx.drawImage(image,-w/2+lean,-height+bob,w,height);
          }
        };
        if(tint!=='none')ctx.filter=tint;
        ctx.save();
        body();
        ctx.restore();
        if(bright>.04){
          ctx.globalCompositeOperation='lighter';
          ctx.globalAlpha*=bright;
          body();
        }
        ctx.restore();
      }
      if(struck && !reduced){
        const aim=struck.axis, near=boss ? size*.2 : size*.12;
        drawImpact(ctx,struck.kind,aim,-aim.x*near,-size*(boss ? .34 : existing ? .3 : .42)-Math.round(hunt.lift??0)-aim.y*near,hitAge,boss ? 1.5 : species.elite ? 1 : .8);
      }
      if(swim)wake(ctx,now,size,true);
      if(attack && (species.skin==='dang-ngu'||species.skin==='loi-ngu') && hunt.phase==='recovery')spray(ctx,hunt,attack);
      if (!hunt.hp) { ctx.restore(); continue; }
      if (hunt.phase==='stunned') drawStunMark(ctx,0,-Math.round(size*(existing ? .62 : .95))-9+dip,now,Math.max(16,size*.4));
      if(boss){
        const skill=attack && !ghost && hunt.phase==='windup';
        bossTitle(ctx,{name:species.name,hp:hunt.hp,maxHp:hunt.maxHp,rage:hunt.hp*2<=hunt.maxHp,light:'#f6ebff',
          bar:species.color,top:-Math.round(size*(dragon?1:.92))-(dragon?66:80)-Math.round(hunt.lift??0),tip:skill && skillTip(attack)});
        ctx.restore();
        continue;
      }
      // Khung sprite sheet có khoảng trống phía trên con quái: đặt thanh máu sát đầu quái.
      let top=existing?(species.elite?-Math.max(43,Math.round(size*.62)):Math.round(-30*(species.scale??1))):-size-5;
      if(frame)top=-Math.round(size*(boss ? .92 : .90))-4+dip;
      const named=locked===hunt.id || species.elite || species.leader;
      if(species.area==='rung-tuyet' && hero) {
        const dx=Math.abs(hero.x-x),dy=hero.y-y;
        if(named) {
          if(dx<92 && top>dy-71 && top<dy+9) top=dy-71;
        } else if(!ghost) {
          // An ordinary creature only needs a short bar. Keep it tied to
          // its feet when the two actors overlap instead of moving with the hero.
          top=Math.round(-size*.44)-2;
          if(dx<46 && top>dy-68 && top<dy-24) top=7;
        }
      }
      ctx.fillStyle='#15232d';
      ctx.fillRect(-size*.35,top,size*.7,4);
      ctx.fillStyle=locked===hunt.id?'#ffcb83':'#c85b59';
      ctx.fillRect(-size*.35+1,top+1,(size*.7-2)*hunt.hp/hunt.maxHp,2);
      drawHuntMark(ctx,-size*.35-6,top+2,hunt.mutant,species.elite);
      if (named) {
        ctx.textAlign='center';
        ctx.font='bold 11px system-ui';
        ctx.strokeStyle='#13232e';
        ctx.lineWidth=3;
        ctx.strokeText(species.name,0,top-4);
        ctx.fillStyle=color;
        ctx.fillText(species.name,0,top-4);
        if (attack && !caterpillar && !ghost && !beetle && !fish && hunt.phase==='windup') {
          ctx.strokeText(attack.name,0,top-17);
          ctx.fillText(attack.name,0,top-17);
        }
      }
      ctx.restore();
    }
  };
}
