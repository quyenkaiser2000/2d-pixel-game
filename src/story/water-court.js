import {ellipse} from '../engine/pixels.js';

// Sân đá ở đập Vọng Triều: mặt đập khi luận kiếm, và bệ đá trước cửa van dưới lòng sông.
export const area = {left:-260, top:-110, width:1480, height:860};

/* Cửa van phụ: khung đá, cánh gỗ nẹp sắt và trục van. open: độ hé (0–1). Gốc ở giữa chân cửa. */
export function drawSluice(g, x, y, time, still, open = .5, scale = 1) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  g.save();
  g.scale(.74,.84);
  g.fillStyle = '#071319';
  g.fillRect(-58, -82, 116, 84);
  const lift = open && -14 - open * 34;
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? '#4a3423' : '#5b412b';
    g.fillRect(-56 + i * 18.7, -82, 17.7, 82 + lift);
    g.fillStyle = '#8a6844';
    g.fillRect(-56 + i * 18.7, -82, 1.4, 82 + lift);
  }
  for (const v of [-68, lift - 12]) {
    g.fillStyle = '#2b3136';
    g.fillRect(-57, v, 114, 7);
    g.fillStyle = '#727c82';
    g.fillRect(-57, v, 114, 1.4);
    for (let i = 0; i < 7; i++) ellipse(g, '#a5adae', -51 + i * 17, v + 4, 1.5, 1.5);
  }
  g.restore();

  // Nước phun qua khe hở, cửa đóng thì không có.
  if (open) {
    g.scale(.68,.84);
    const gush = g.createLinearGradient(0, lift, 0, 22);
    gush.addColorStop(0, '#d8f3f2');
    gush.addColorStop(.6, '#6fb5bda0');
    gush.addColorStop(1, '#4f9aa500');
    g.fillStyle = gush;
    g.beginPath();
    g.moveTo(-54, lift);
    g.lineTo(54, lift);
    g.quadraticCurveTo(62, 8, 76, 24);
    g.lineTo(-76, 24);
    g.quadraticCurveTo(-62, 8, -54, lift);
    g.fill();
    g.fillStyle = '#f1fffb';
    for (let i = 0; i < 26; i++) {
      const t = still ? i * .37 % 1 : (time * 1.5 + i * .37) % 1, u = (i * 67 % 104 - 52) * (1 + t * .35);
      g.globalAlpha = (1 - t) * .7;
      g.fillRect(u, lift + t * (24 - lift), 1.4, 5 + i % 4 * 2);
    }
  }
  g.restore();
}

export const spray = (g, x, y, time, still, count, radius) => {
  for (let i = 0; i < count; i++) {
    const t = still ? .5 : (time * .9 + i / count) % 1, a = i * 2.4;
    g.globalAlpha = Math.sin(t * Math.PI) * .8;
    ellipse(g, '#dff9f4', x + Math.cos(a) * radius * (.5 + t * .6), y + Math.sin(a) * radius * .3 - Math.sin(t * Math.PI) * 20, 2, 1.7);
  }
  g.globalAlpha = 1;
};
