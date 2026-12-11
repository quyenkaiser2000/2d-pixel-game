import {canvas, detailLine, ellipse, pixel, polygon} from '../engine/pixels.js';

const stone = {ink:'#344443', deep:'#526465', side:'#728282', face:'#a4aaa0', edge:'#cbd0ba'};
const timber = {ink:'#302827', deep:'#46362e', side:'#6a4c39', face:'#92714e', edge:'#c09663'};
const bronze = {ink:'#695138', dark:'#987444', face:'#ba9559', light:'#e1c483'};
const jade = {ink:'#253c3b', deep:'#375450', face:'#52736a', edge:'#84a491'};
const crimson = {ink:'#512e2b', deep:'#76423a', face:'#a45444', edge:'#c5775d'};

function sprite(w,h,paint) {
  const art=canvas(w,h);
  paint(art.getContext('2d'));
  return art;
}

function beam(g,x,y,w,h,depth,material) {
  const {ink,side,face,edge}=material;
  polygon(g,ink,[[x,y],[x+depth,y-depth],[x+w+depth,y-depth],[x+w+depth,y+h-depth],[x+w,y+h],[x,y+h]]);
  polygon(g,face,[[x+1,y],[x+depth,y-depth+1],[x+w+depth-1,y-depth+1],[x+w,y]]);
  pixel(g,x+1,y+1,w-1,h-2,side);
  polygon(g,material.deep,[[x+w,y+1],[x+w+depth-1,y-depth+1],[x+w+depth-1,y+h-depth-1],[x+w,y+h-1]]);
  pixel(g,x+1,y,w-1,1,edge);
}

function collar(g,x,y,w) {
  pixel(g,x,y,w,3,bronze.ink);
  pixel(g,x+1,y,w-2,1,bronze.dark);
  pixel(g,x+1,y+1,w-2,1,bronze.face);
  pixel(g,x+1,y+1,1,1,bronze.light);
}

function staff(g,x,y,end,finish) {
  detailLine(g,x,y,x-2,end,timber.ink,3);
  detailLine(g,x+1,y,x-1,end,timber.face);
  detailLine(g,x+2,y+2,x,end,timber.deep);
  collar(g,x-1,y+4,5);
  pixel(g,x-2,end-2,4,2,finish);
}

function practiceSword(g,x,y,angle,wrap) {
  polygon(g,'#3e5258',[[x,y],[x+4,y+8],[x+angle+4,y+35],[x+angle+1,y+41],[x+angle-1,y+37],[x-1,y+8]]);
  polygon(g,'#a0b3b7',[[x,y+1],[x+3,y+9],[x+angle+3,y+34],[x+angle+1,y+39],[x+angle,y+35],[x,y+8]]);
  detailLine(g,x+1,y+6,x+angle+1,y+36,'#dde1ca');
  pixel(g,x-2,y-1,8,3,bronze.ink);
  pixel(g,x-1,y-1,6,1,bronze.light);
  pixel(g,x+1,y-11,3,10,timber.ink);
  for(let line=y-9;line<=y-3;line+=2) pixel(g,x+1,line,3,1,wrap.face);
  collar(g,x,y-13,5);
}

function banner(g,x,y,material) {
  polygon(g,material.ink,[[x-6,y],[x+6,y],[x+6,y+14],[x,y+18],[x-6,y+14]]);
  polygon(g,material.deep,[[x-5,y+1],[x+5,y+1],[x+5,y+13],[x,y+16],[x-5,y+13]]);
  pixel(g,x-3,y+1,7,1,material.edge);
  detailLine(g,x-1,y+13,x+1,y+5,bronze.face);
  detailLine(g,x,y+9,x-3,y+6,bronze.face);
  detailLine(g,x,y+11,x+4,y+8,bronze.face);
  pixel(g,x-6,y+13,2,1,bronze.dark);
  pixel(g,x+4,y+13,2,1,bronze.dark);
}

function weaponRack(g,wrap) {
  ellipse(g,'#202e354d',45,69,39,5);
  ellipse(g,'#202e3559',43,68,32,2);
  beam(g,10,61,12,7,3,stone);
  beam(g,65,61,12,7,3,stone);
  beam(g,15,21,6,44,3,timber);
  beam(g,67,21,6,44,3,timber);
  beam(g,14,47,60,6,3,timber);
  beam(g,12,22,65,6,3,timber);

  staff(g,27,9,63,wrap.edge);
  staff(g,61,8,62,wrap.edge);
  practiceSword(g,34,25,-3,wrap);
  practiceSword(g,52,22,4,wrap);
  staff(g,43,11,64,wrap.edge);
  polygon(g,'#506365',[[40,14],[43,4],[47,14],[44,13]]);
  polygon(g,'#c5d1c7',[[41,12],[43,5],[44,13]]);
  pixel(g,40,17,7,2,wrap.face);

  beam(g,12,48,65,6,3,timber);
  beam(g,12,59,65,4,2,timber);
  for(const x of [16,26,35,44,53,62,71]) {
    pixel(g,x,49,3,3,timber.deep);
    pixel(g,x,49,1,1,bronze.light);
    pixel(g,x,60,6,1,'#b28b58');
  }
  for(const x of [14,67]) {
    beam(g,x-1,19,8,4,3,timber);
    collar(g,x,26,7);
    collar(g,x,54,7);
  }
  banner(g,43,49,wrap);
}

function drum(g,wrap) {
  ellipse(g,'#202e3555',41,64,35,5);
  beam(g,10,59,13,5,3,stone);
  beam(g,62,59,10,5,3,stone);
  polygon(g,timber.ink,[[13,62],[20,39],[26,39],[22,62]]);
  polygon(g,timber.face,[[15,60],[21,40],[23,40],[18,60]]);
  polygon(g,timber.ink,[[62,63],[54,39],[58,36],[70,60]]);
  polygon(g,timber.side,[[63,61],[56,39],[58,40],[68,60]]);
  beam(g,16,51,49,5,3,timber);

  g.save();
  g.translate(40,32);
  g.rotate(-.26);
  polygon(g,timber.ink,[[-24,-15],[-15,-21],[12,-21],[23,-14],[29,-1],[25,15],[16,21],[-12,21],[-24,15],[-26,4]]);
  polygon(g,wrap.ink,[[-23,-13],[-14,-19],[10,-19],[17,-12],[19,15],[10,19],[-12,19],[-23,13],[-25,3]]);
  polygon(g,wrap.face,[[-22,-12],[-13,-17],[10,-18],[12,-13],[-12,-10],[-24,0]]);
  polygon(g,wrap.deep,[[-24,5],[-12,11],[16,9],[17,16],[10,19],[-12,19],[-22,14]]);
  for(const [x,y,w] of [[-22,-6,22],[-24,4,24],[-21,13,24]]) {
    detailLine(g,x,y,x+w,y-4,wrap.ink);
    detailLine(g,x+1,y+1,x+w,y-3,wrap.edge);
  }
  ellipse(g,bronze.ink,-17,0,4.5,17.5);
  ellipse(g,wrap.deep,-15,0,3.6,17);
  ellipse(g,timber.ink,12,0,16.5,21);
  ellipse(g,bronze.dark,12,0,15.4,20);
  ellipse(g,'#dec297',12,0,13.2,17.4);
  ellipse(g,'#c5a77b',13,2,11.5,14);
  ellipse(g,'#ead0a0',10,-1,10.5,11.9);
  detailLine(g,10,7,14,-7,'#917950');
  detailLine(g,12,1,7,-3,'#ae8b58');
  detailLine(g,11,4,17,0,'#ae8b58');
  for(let i=0;i<15;i++) {
    const rad=i/15*Math.PI*2, x=12+Math.cos(rad)*14.1, y=Math.sin(rad)*18.7;
    pixel(g,x,y,2,2,bronze.ink);
    pixel(g,x,y,1,1,bronze.light);
  }
  g.restore();
  for(const [x,y] of [[23,47],[26,49]]) {
    detailLine(g,x,y,x+17,y-4,timber.ink,2);
    detailLine(g,x,y,x+16,y-4,bronze.face);
    pixel(g,x+15,y-5,4,2,bronze.light);
  }
}

function lantern(g,roof) {
  ellipse(g,'#202e354a',24,59,17,4);
  ellipse(g,'#202e354f',22,58,11,2);
  beam(g,10,53,24,5,3,stone);
  beam(g,13,50,17,4,2,stone);
  beam(g,17,35,8,16,3,stone);
  pixel(g,19,39,3,9,'#869b91');
  pixel(g,19,41,2,2,'#728376');
  detailLine(g,20,44,22,42,stone.edge);
  beam(g,13,32,16,4,3,stone);
  beam(g,15,20,13,12,4,stone);
  pixel(g,17,22,10,8,'#523b29');
  pixel(g,18,23,8,6,'#c78a48');
  pixel(g,19,23,6,5,'#f6c275');
  pixel(g,20,24,4,3,'#ffdfa3');
  pixel(g,22,22,1,8,'#65513b');
  pixel(g,17,26,10,1,'#806348');
  pixel(g,18,23,1,2,'#f0b574');
  polygon(g,'#986845',[[29,22],[31,20],[31,27],[29,29]]);
  pixel(g,15,30,12,1,bronze.face);

  polygon(g,roof.ink,[[5,16],[10,18],[15,13],[20,8],[25,8],[30,13],[35,17],[39,14],[38,19],[33,22],[11,22],[7,20]]);
  polygon(g,roof.face,[[7,17],[11,18],[15,14],[20,9],[24,9],[29,14],[35,18],[33,20],[11,20]]);
  detailLine(g,9,18,21,9,roof.edge);
  detailLine(g,24,10,34,19,roof.deep);
  detailLine(g,13,19,19,12,roof.deep);
  detailLine(g,18,20,21,11,roof.edge);
  detailLine(g,23,20,23,11,roof.deep);
  detailLine(g,28,20,25,12,roof.edge);
  pixel(g,10,20,24,1,bronze.dark);
  polygon(g,bronze.ink,[[19,9],[20,6],[22,5],[22,3],[23,2],[24,4],[24,5],[26,8],[25,10]]);
  pixel(g,22,5,2,3,bronze.face);
  pixel(g,22,5,1,2,bronze.light);
  for(const [x,y,w] of [[12,56,4],[19,57,3],[24,55,3],[14,52,2]]) {
    pixel(g,x,y,w,1,'#597c62');
    pixel(g,x,y,w-1,1,'#789474');
  }
}

export function createKheTrucFurnishings() {
  return {
    rack:sprite(86,76,g=>weaponRack(g,jade)),
    drum:sprite(80,72,g=>drum(g,crimson)),
    lantern:sprite(44,64,g=>lantern(g,jade)),
    sideRack:sprite(86,76,g=>weaponRack(g,crimson)),
    sideDrum:sprite(80,72,g=>drum(g,jade)),
    sideLantern:sprite(44,64,g=>lantern(g,{ink:stone.ink,deep:stone.deep,face:stone.side,edge:stone.face}))
  };
}
