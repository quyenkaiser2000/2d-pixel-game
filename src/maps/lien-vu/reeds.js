import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';

const underwaterStones=['#75959455','#8ba4934f','#5e898a59','#a6ab8867'];
const underwaterBlades=['#406f685f','#527f685e','#578e786d','#70a08a68'];
const shoreBlades=['#426052','#53765b','#64875f','#7c9769','#95ac77'];

export function drawSubmergedPlants(g,x,y,scale=1,seed=1) {
  const random=randomFrom(seed);
  const direction=random()<.5?-1:1;
  g.save();
  g.translate(Math.round(x),Math.round(y));
  g.scale(scale*direction,scale);

  for(let i=0;i<4;i++){
    const px=-15+i*7+random()*6;
    const py=(random()-.45)*7;
    const rw=1.5+random()*3.5,rh=1+random()*1.5;
    ellipse(g,'#244f5555',px+.8,py+1.4,rw+.7,rh+.5);
    polygon(g,underwaterStones[i],[
      [px-rw,py],[px-rw*.62,py-rh],[px+rw*.35,py-rh*.88],
      [px+rw,py],[px+rw*.7,py+rh*.76],[px-rw*.47,py+rh]
    ]);
    pixel(g,px-rw*.4,py-rh*.6,rw*.7,1,'#c0c2a14b');
  }

  for(let i=0;i<9;i++){
    const px=-9+random()*12,py=(random()-.2)*5;
    const bend=(random()-.35)*9;
    const height=3+random()*11;
    const joint=[px+bend*.29,py-height*.53];
    const shade=underwaterBlades[i%underwaterBlades.length];
    detailLine(g,px,py,...joint,shade);
    detailLine(g,...joint,px+bend,py-height,shade);
    if(i%3===0) pixel(g,px+bend*.54,py-height*.78,2,1,'#a6b59746');
  }
  g.restore();
}

export function drawLotusBank(g,x,y,scale=1,seed=1) {
  const random=randomFrom(seed);
  g.save();
  g.translate(Math.round(x),Math.round(y));
  g.scale(scale,scale);
  ellipse(g,'#31544854',2,2,17,3);
  for(const center of [-11,0,10]){
    const tallest=10+random()*12;
    for(let i=0;i<5;i++){
      const px=center+(random()-.5)*9,py=(random()-.45)*5;
      const bend=(random()-.5)*12;
      const height=tallest*(.36+random()*.64);
      const joint=[px+bend*.3,py-height*.58];
      const shade=shoreBlades[(i+Math.round(random()*2))%shoreBlades.length];
      detailLine(g,px,py,...joint,shade);
      detailLine(g,...joint,px+bend,py-height,shade);
      if(i===2 && height>10) {
        pixel(g,px+bend-1,py-height-2,2,4,'#8b7e59');
        pixel(g,px+bend-1,py-height-2,1,3,'#b8a471');
      }
    }
  }
  g.restore();
}
