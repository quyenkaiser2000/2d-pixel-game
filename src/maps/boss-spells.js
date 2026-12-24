import {treeSpell} from './van-moc/tree-spells.js';
import {apeSpell} from './xich-diem/ape-spells.js';
import {risingSpell} from './rising-spells.js';

const tau=Math.PI*2;
const themes={
  'van-moc':{spell:treeSpell,fill:[96,48,140],line:'#a8f070',dark:'#1d2a1ecc'},
  'xich-diem':{spell:apeSpell,fill:[190,52,22],line:'#ffae4a',dark:'#2c0f18cc'},
  'kiem-trung':{spell:risingSpell('sword'),fill:[38,150,160],line:'#8ff3e4',dark:'#0d1a26cc'},
  'sa-mac':{spell:risingSpell('stone'),fill:[196,112,38],line:'#ffd07a',dark:'#33201acc'}
};

/* Báo vùng đánh của boss Vạn Mộc, Xích Diễm, Kiếm Trủng và Sa Mạc, đủ mọi vùng của một chiêu. Đường viền trùng đúng vùng máy chủ tính trúng.
   Rễ, độc vụ và cột lửa vẽ theo từng vùng. Vết nứt lửa của Xích Diễm do bản đồ vẽ dưới chân mọi người. */
export function bossSpell(g,hunt,skill,project,now,reduced,area) {
  const cast=hunt.attack, casting=hunt.phase==='windup', theme=themes[area];
  const age=cast.duration-cast.remaining, life=skill.linger??620;
  if (!casting && age>=life) return;
  const f=casting?Math.max(0,Math.min(1,age/cast.duration)):1;
  const heading=Math.atan2(hunt.dy,hunt.dx);
  const zones=(cast.zones??[cast]).map(({x,y,dx=Math.cos(heading),dy=Math.sin(heading)})=>({
    point:skill.shape==='line' ? (u,v)=>project(x+u*dx-v*dy,y+u*dy+v*dx) : (u,v)=>project(x+u,y+v)
  }));
  const path=(point,reach)=>{
    if (skill.shape==='line') {
      const n=Math.ceil(reach/14);
      for (const side of [-1,1]) for (let i=0;i<=n;i++) g.lineTo(...point(reach*(side<0?i:n-i)/n,side*skill.width));
      g.closePath();
      return;
    }
    for (const r of [reach,skill.inner].filter(Boolean)) {
      for (let i=0;i<72;i++) { const p=point(r*Math.cos(i*tau/72),r*Math.sin(i*tau/72)); if (i) g.lineTo(...p); else g.moveTo(...p); }
      g.closePath();
    }
  };
  g.save();
  g.lineJoin='round';
  if (!casting) g.globalAlpha*=Math.min(1,(life-age)/220);
  for (const {point} of zones) {
    g.beginPath(); path(point,skill.reach);
    g.fillStyle=`rgba(${theme.fill},${casting?.16+.14*f:.2})`; g.fill('evenodd');
    if (casting) { // vùng đầy dần tới lúc ra đòn
      g.beginPath(); path(point,skill.inner?skill.inner+(skill.reach-skill.inner)*f:Math.max(1,skill.reach*f));
      g.fillStyle=`rgba(${theme.fill},.3)`; g.fill('evenodd');
    }
    g.beginPath(); path(point,skill.reach);
    g.lineWidth=4; g.strokeStyle=theme.dark; g.stroke();
    g.lineWidth=1.8; g.strokeStyle=casting && f>.74?'#fff4b4':theme.line; g.stroke();
  }
  theme.spell(g,skill,{casting,f,age,zones,time:reduced?0:now,reduced});
  g.restore();
}
