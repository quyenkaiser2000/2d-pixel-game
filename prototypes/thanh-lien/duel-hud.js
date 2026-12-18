import {spells} from './cultivator.js';
const jade='#8bf6d3',gold='#ffd794';
const Serif='Lora, Georgia, serif',Sans='"Segoe UI", sans-serif';

function text(ctx,value,x,y,colour,size,align='center',family=Sans){
  ctx.fillStyle=colour;ctx.font='600 '+size+'px '+family;ctx.textAlign=align;
  ctx.fillText(value,x,y);
}
function panel(ctx,x,y,w,h){
  ctx.fillStyle='#081c25e8';ctx.strokeStyle='#edc386bf';ctx.lineWidth=1;
  ctx.beginPath();ctx.roundRect(x,y,w,h,8);ctx.fill();ctx.stroke();
}

function health(ctx,f,x,colour,flip,time){
  const {hero:h,motion:m}=f;
  const {maxHp,maxStamina,maxQi}=h.player.stats;
  panel(ctx,x,22,412,m.arts?107:82);
  const left=x+17,right=x+395;
  const from=flip?right:left,align=flip?'right':'left',opposite=flip?'left':'right';
  text(ctx,f.name,from,49,colour,20,align,Serif);
  text(ctx,Math.ceil(h.hp)+' / '+maxHp,flip?left:right,49,'#fff5db',17,opposite);
  for(const [y,height,fraction,c] of [[57,9,h.hp/maxHp,colour],[70,3,h.stamina/maxStamina,'#d9e5f4']]){
    ctx.fillStyle='#425157';ctx.fillRect(left,y,378,height);
    ctx.fillStyle=c;ctx.fillRect(from,y,(flip?-1:1)*378*fraction,height);
  }
  const s=m.state;
  const last=f.cast;
  const casting=m.arts&&last&&time-last.at<(last.action==='myriad-swords'?2.85:1.5);
  const state=h.hp<=0?'Bại trận':f.down>0?'Ngã':casting?spells.get(last.action).name:s.technique?.name??
    ({run:'Di chuyển',idle:'Thủ thế',dash:'Lướt',skill:'Phá Phong Kiếm'})[s.action];
  text(ctx,state,from,94,'#f9f2dc',15,align);
  text(ctx,'Né  '+f.dodges+'     Phản công  '+f.counters,flip?left:right,94,'#d3dddc',15,opposite);
  if(m.arts){
    text(ctx,'Khí  '+Math.floor(h.qi)+' / '+maxQi,from,118,'#ade3ff',14,align);
    ctx.fillStyle='#435762';ctx.fillRect(left+(!flip?135:0),109,243,6);
    ctx.fillStyle='#79cafa';ctx.fillRect(from+135*(flip?-1:1),109,(flip?-243:243)*h.qi/maxQi,6);
  }
}

export function drawDuelHud(ctx,duel){
  ctx.save();ctx.setTransform(1.5,0,0,1.5,0,0);
  const {player,npc,time,over,auto}=duel;
  health(ctx,player,42,jade,false,time);health(ctx,npc,826,gold,true,time);
  panel(ctx,536,22,208,59);
  text(ctx,duel.skills?'Trúc Cơ · Tông Môn':'Tông Môn',640,48,gold,duel.skills?17:20,'center',Serif);
  text(ctx,(auto?'Đấu thử':'Tự điều khiển')+'   ·   '+time.toFixed(1).replace('.',',')+' s',640,70,'#d5e5df',15);
  if(over&&duel.finish>.36){
    const winner=player.hero.hp?player:npc.hero.hp?npc:null;
    panel(ctx,465,578,350,82);
    text(ctx,winner?winner.name+' thắng':'Hòa',640,614,gold,25,'center',Serif);
    text(ctx,'N  ·  Xem lại             B  ·  Tự đấu',640,642,'#f8eed7',16);
  }
  ctx.restore();
}

// Draw above both sprites so the nearer robe cannot obscure a confirmed hit.
export function drawFeedback(ctx,duel,quiet){
  for(const f of [duel.player,duel.npc]){
    const {hero:h,notice:e,wound:w}=f;
    const colour=f===duel.player?jade:gold;
    const age=w?duel.time+duel.finish-w.time:1;
    ctx.save();
    ctx.textAlign='center';ctx.lineJoin='round';
    function label(value,x,y,col,size){
      ctx.font='bold '+size+'px '+Sans;
      ctx.strokeStyle='#0d1726ed';ctx.lineWidth=2.3;ctx.strokeText(value,x,y);
      ctx.fillStyle=col;ctx.fillText(value,x,y);
    }
    if(age<.3){
      const q=age/.3;
      if(!quiet&&f===duel.player&&q<.39){
        ctx.save();ctx.translate(w.x-6*f.hitX,w.y-35);ctx.rotate(.43+q);
        ctx.fillStyle='#fff2bc';
        for(let i=0;i<4;i++){
          ctx.rotate(Math.PI/2);
          ctx.beginPath();ctx.moveTo(-2,0);ctx.lineTo(0,(1-q*2.4)*(i%2?7:13));ctx.lineTo(2,0);ctx.fill();
        }
        ctx.restore();
      }
      ctx.globalAlpha=Math.min(1,(1-q)*4);
      label('−'+w.amount,w.x+16*(Math.sign(f.hitX)||1),w.y-68-19*q,'#fff0c0',w.heavy?13:11);
    }
    if(e&&duel.time+duel.finish-e.time<.37&&['dodge','counter','down','block','resist'].includes(e.type)&&(e.type!=='down'||age>.09)){
      ctx.globalAlpha=Math.min(1,(.37-duel.time-duel.finish+e.time)*12);
      const value={dodge:'Né',counter:'Phản công',down:'Ngã',block:'Đỡ chiêu',resist:'Né choáng'}[e.type];
      label(value,h.x,h.y-(e.type==='down'?43:82),colour,10.4);
    }
    ctx.restore();
  }
}
