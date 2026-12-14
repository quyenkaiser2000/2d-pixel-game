import {directions} from '../characters/directions.js';
import {gameFont} from '../engine/game-font.js';
import {ellipse,pixel,polygon} from '../engine/pixels.js';

function leaf(g,x,y,angle,size) {
  g.save();
  g.translate(x,y);
  g.rotate(angle);
  g.scale(size,size);
  polygon(g,'#3ca689',[[-4,0],[0,-2],[3,-1],[5,0],[0,1]]);
  polygon(g,'#cbffad',[[-4,0],[0,-1.3],[4,0]]);
  g.restore();
}

export function drawTowerTitle(g,x,y,title,time=0) {
  if(!title) return;
  const first=title==='de-nhat';
  const text=first?'Đệ Nhất Thông Thiên':title==='so-nhap'?'Sơ Nhập Thông Thiên':title;
  g.save();
  g.translate(Math.round(x),Math.round(y));
  g.font=gameFont(7);
  g.textAlign='center';
  g.textBaseline='middle';
  const r=Math.min(52,Math.ceil(g.measureText(text).width/2)+6);
  const rim=first?'#ffe88c':'#d5c185';
  for(const [w,h,colour] of [[r+1,7,'#172027'],[r,6,rim],[r-1,5,first?'#683730':'#123836']]) {
    polygon(g,colour,[[-w,0],[-w+4,-h],[w-4,-h],[w,0],[w-4,h],[-w+4,h]]);
  }
  g.fillStyle=first?'#fff6bf':'#deffce';
  g.fillText(text,0,.1,(r-5)*2);
  for(const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    g.translate(r,0);
    polygon(g,rim,[[-3,0],[0,-4],[2,-2],[10,-5],[5,0],[2,1],[1,4]]);
    polygon(g,'#153537',[[-2,0],[0,-2],[2,0],[0,2]]);
    leaf(g,5,2,Math.sin(time*2)*.21+.34,.82);
    const star=1+Math.sin(time*3)*.75;
    pixel(g,0,-star,1,2*star+1,'#d2fff1');
    pixel(g,-star,0,2*star+1,1,'#feffe1');
    g.restore();
  }
  g.restore();
}

// A slow, rising spiral around the player's feet and shoulders.
export function drawTowerLook(g,x,y,time=0) {
  g.save();
  g.translate(x,y);
  ellipse(g,'#57ffd323',0,0,17,6);
  g.beginPath();
  g.ellipse(0,0,17,6,0,0,Math.PI*2);
  g.lineWidth=.8;
  g.strokeStyle='#a8ffce94';
  g.stroke();
  for(let i=0;i<9;i++) {
    const age=(time/4+i/9)%1;
    const angle=age*Math.PI*2+i*2.4;
    const px=Math.cos(angle)*(16+age*6);
    const py=5*Math.sin(angle)-age*43;
    g.globalAlpha=Math.sin(age*Math.PI);
    leaf(g,px,py,angle*.7,.69+Math.sin(i)*.23);
    pixel(g,px+Math.sin(i)*3,py+4,1,1,'#f5ffad');
  }
  g.restore();
}

export function drawTowerEffect(g,x,y,time=0,direction=1) {
  const facing=directions[direction]??directions[1];
  g.save();
  g.translate(x,y-18);
  g.scale(1,.68);
  g.rotate(Math.atan2(facing.y,facing.x));
  g.globalCompositeOperation='lighter';
  for(let i=0;i<3;i++) {
    g.beginPath();
    g.arc(0,0,29+i*2,-.95+i*.15,1.06-i*.25);
    g.strokeStyle=['#00b98680','#8bffcfde','#d8ffc74d'][i];
    g.lineWidth=i===0?5:1;
    g.stroke();
  }
  for(let i=0;i<12;i++) {
    const age=(time*1.9+i*.31)%1;
    const angle=Math.sin(i*5.7)*1.07;
    const distance=27+age*(10+i%5);
    g.globalAlpha=1-age;
    leaf(g,Math.cos(angle)*distance,Math.sin(angle)*distance,angle+age,.71);
  }
  g.restore();
}
