// Flat ground signs and suspended omens have no extra collision footprint.
import {ellipse,polygon} from '../engine/pixels.js';
import {arc,diamond,wash,TAU} from './tong-mon/inlay-art.js';
import {gold,ink,line,pearl,sample,tint} from './dong-bang-mach/halls-stone.js';
import {smallSprite} from './tong-mon/static-sprite.js';
import {inscription} from './kiem-trung/inscriptions.js';

const scroll=smallSprite(67,21,24,g=>{
  g.rotate(-.23);
  g.fillStyle=tint(g,-20,0,20,0,'#d19154','#fff4bd','#eed394');
  g.fillRect(-17,-12,34,24);
  for(const x of [-18,18]){
    line(g,[[x,-15],[x,15]],ink,6);
    line(g,[[x,-15],[x,15]],gold,3);
    for(const y of [-12,12])diamond(g,x,y,4,3,'#b73f31');
  }
  inscription(g,0,6,0,14,'#33263b');
  inscription(g,4,-7,0,12,'#95211f');
});
function sword(g,x,y,c,angle){
  g.save();g.translate(x,y);g.rotate(angle);
  diamond(g,0,0,4,21,ink);diamond(g,0,0,2,20,c);
  line(g,[[0,-15],[0,-25]],gold,3);
  line(g,[[-7,-17],[0,-14],[7,-17]],gold,2);
  g.restore();
}

export function omen(g,id,x,y,time,still){
  const t=still?0:time;
  g.save();g.translate(x,y);
  if(id==='librarian'){
    wash(g,30,-46,36,32,'#ffb440ac');
    scroll(g,30,-46+Math.sin(2*t)*3);
    for(let i=0;i<9;i++){
      const life=(i*.37+t*.43)%1;
      ellipse(g,'#391c32',32+Math.sin(i*23+life*5)*10,-10-life*27,1.3,2);
    }
  }else if(id==='warden'||id==='ta-hanh'){
    const ice=id==='warden',tone=ice?'#88eaff':'#ffd678';
    wash(g,0,-4,64,26,tone+'86');
    for(let i=0;i<3;i++){
      const a=i*TAU/3+t*.55;
      arc(g,0,0,41,13,a,a+1.69,tone,1.4);
      const u=33*Math.cos(a),v=10*Math.sin(a)-26;
      if(ice){
        diamond(g,u,v,5,13,'#2e6ba5');diamond(g,u-1,v,3,11,tone);
        wash(g,u,v,17,31,'#9aefff8c');
      }else sword(g,u,v,tone,u/89);
    }
  }else if(id==='moon'){
    for(const [r,c] of [[49,ink],[47,'#9fcdf8'],[40,gold]])
      arc(g,0,0,r,r*.43,0,TAU,c,1.3);
    for(let i=0;i<12;i++){
      const a=i*TAU/12+t*.15;
      diamond(g,44*Math.cos(a),19*Math.sin(a),3,3,pearl);
    }
    const y=-34+Math.sin(t)*3;
    wash(g,0,y,43,48,'#90ddff89');
    polygon(g,'#c8f7ff',sample(32,u=>[16*Math.cos(1+u*4.5),y+16*Math.sin(1+u*4.5)])
      .concat(sample(32,u=>[6+14*Math.cos(4.96-u*3.55),y-1+14*Math.sin(4.96-u*3.55)])));
  }else if(id==='turtle'){
    for(const d of [-1,1]){
      for(let i=0;i<3;i++){
        const u=d*(104+i*15),v=i*11-12;
        polygon(g,ink,[[u-15,v],[u-10,v-18],[u+6,v-25],[u+14,v],[u,v+5]]);
        polygon(g,'#793129',[[u-14,v],[u-10,v-17],[u+6,v-24],[u+1,v]]);
        line(g,[[u-11,v-16],[u+6,v-24],[u,v-12],[u+4,v-9],[u-2,v]],'#ffa249',1.5);
        arc(g,u,v,18,5,0,Math.PI,'#ffcc55',2);
      }
    }
    for(let i=0;i<15;i++){
      const a=i*TAU/15,b=a+.29;
      arc(g,0,0,96,22,a+t*.12,b+t*.12,'#ffce72',1.5);
      const f=(i*.371+t*.35)%1;
      wash(g,92*Math.cos(a),18*Math.sin(a)-46*f,6,12,'#ff7115c4');
      ellipse(g,'#fff2a4',92*Math.cos(a),18*Math.sin(a)-46*f,1,2);
    }
  }else if(id==='giao'){
    for(let i=0;i<9;i++){
      const a=i*TAU/9+t*.35;
      const curl=sample(18,k=>[Math.cos(a+k)*(52+k*78),Math.sin(a+k)*(22+k*33)]);
      line(g,curl,'#06193377',4);
      line(g,curl,'#95ddff8c',1.6);
      for(let j=2;j<18;j+=4)ellipse(g,'#d3f2ffc0',...curl[j],2.6,1);
      if(i%3===0){
        const [u,v]=curl[12];
        line(g,[[u,v],[u-4,v-14],[u+3,v-13],[u+1,v-28]],'#8cbaff',2);
      }
    }
  }else if(id==='wolf'){
    for(let i=0;i<10;i++){
      const u=i*8-96,v=63-4*i+(i%2)*6;
      ellipse(g,'#536986a1',u,v,3,2);
      for(let j=-1;j<=1;j++)ellipse(g,'#42577eac',u+2+j*2,v-3+j,1,1);
    }
    wash(g,-54,0,97,42,'#8aeaff7e');
  }
  g.restore();
}
