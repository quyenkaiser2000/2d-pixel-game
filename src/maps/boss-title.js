/* Tên, thanh máu và bóng dưới chân dùng chung cho boss của cả bốn bí cảnh. top: mép dưới của dòng tên, tính từ chân. */
export function bossTitle(g,{name,hp,maxHp,top,light,bar,tip,rage=false}) {
  const w=236;
  g.save();
  g.textAlign='center'; g.lineJoin='round';
  g.lineWidth=5; g.strokeStyle='#170d2d'; g.font='bold 17px system-ui';
  const title=(text,y,color)=>{ g.strokeText(text,0,y); g.fillStyle=color; g.fillText(text,0,y); };
  title((rage?'CUỒNG NỘ  ·  ':'')+name,top-8,rage?'#ffcf77':light);
  g.fillStyle='#1a112c'; g.fillRect(-w/2-2,top-2,w+4,12);
  g.fillStyle='#4a3a4a'; g.fillRect(-w/2,top,w,8);
  g.fillStyle=rage?'#ff6846':bar; g.fillRect(-w/2,top,w*Math.max(0,hp)/maxHp,8);
  g.fillStyle='#ffecb8'; g.fillRect(-1,top-2,2,12); // vạch nửa máu
  if (tip) title(tip,top+32,'#ffeb9a');
  g.restore();
}

export const skillTip=attack=>attack.name+' · '+(attack.inner?'Áp sát':attack.rays?'Né giữa các khe':
  attack.leap || attack.scatter?'Rời vòng':attack.party?'Tản ra':attack.shape==='line'?'Né ngang':'Lùi xa');

export function bossShadow(g,rx,lift=0) {
  const k=Math.max(.5,1-lift/280);
  for (const [scale,color] of [[1.14,'#0f1e3040'],[1,'#0c18286e']]) {
    g.fillStyle=color;
    g.beginPath(); g.ellipse(0,4,rx*scale*k,rx*.23*scale*k,0,0,Math.PI*2); g.fill();
  }
}

// Người chơi đứng sau thân boss thì thân trong đi ở đúng chỗ đó.
export function paintBody(g,sprite,rect,overlap) {
  if (!overlap) { g.drawImage(sprite,...rect); return; }
  const [x,y]=overlap;
  for (const inside of [false,true]) {
    g.save();
    g.beginPath();
    if (!inside) g.rect(-400,-540,800,800);
    g.ellipse(x,y-30,42,58,0,0,Math.PI*2);
    g.clip('evenodd');
    if (inside) g.globalAlpha*=.28;
    g.drawImage(sprite,...rect);
    g.restore();
  }
}
