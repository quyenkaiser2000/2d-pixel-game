import {ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {field} from '../maps/tong-mon/terrain-field.js';
import {line,ink} from '../maps/dong-bang-mach/halls-stone.js';
import {arc,TAU,outline,beveled,wash} from '../maps/tong-mon/inlay-art.js';
import {at} from './craft.js';

// Vertical seams, broken corners and lichen are generated in local stone coordinates.
export function block(g,x,y,w,h,ice,r){
  const colors=ice==='ford'?['#847e63','#998e70','#aa997a','#928969']:ice?['#394f68','#415a72','#3c536b','#364960']:['#37474b','#3d5050','#405355','#425358'];
  const cut=1+r()*3;
  const face=beveled(x+w/2,y+h/2,w/2-.55,h/2-.55,cut);
  polygon(g,colors[Math.floor(r()*4)],face);
  line(g,[[x+1,y+h-4],[x+1,y+cut],[x+cut,y+1],[x+w-cut,y+1]],'#bddae259',1);
  line(g,[[x+2,y+h-2],[x+w-3,y+h-2],[x+w-1,y+h-4]],'#0d17277d',2);
  for(let j=0;j<w*h/28;j++){
    const u=x+r()*(w-6),v=y+r()*(h-3);
    pixel(g,u+2,v+1,r()*4+1,1,field(u/18,v/14,42)>.52?'#dce7df18':'#000f191e');
  }
  if(r()<.24){
    const u=x+w*.45;
    line(g,[[u,y],[u+7,y+h*.42],[u+4,y+h*.48],[u+10,y+h*.76]],'#182538aa',1);
  }
}

export function terrace(g,ice,r){
  const edge=beveled(0,0,402,250,38);
  for(let j=25;j>=0;j--){
    polygon(g,j%8===0?'#67798a':j%8<3?'#293346':'#111d2c',edge.map(([x,y])=>[x,y+j]));
  }
  g.save();g.beginPath();for(const p of edge)g.lineTo(...p);g.closePath();g.clip();
  for(let j=0;j<16;j++)for(let x=-402-(j%2)*31;x<402;x+=62)
    block(g,x,j*32-250,62,32,ice,r);
  g.restore();
  for(const [d,w,c] of [[4,8,ink],[9,2,'#ad9768'],[18,13,'#202e40'],[25,2,ice?'#a7cfe8':'#b19462']])
    outline(g,beveled(0,0,402-d,250-d,38-d*.48),c,w);
  for(const s of [-1,1]){
    for(let i=-11;i<=11;i++)at(g,i*30,s*233,1,()=>{
      const p=[[-14,0],[-7,-4],[0,0],[7,4],[14,0]];
      line(g,p,ice?'#92adc8':'#a68d5e',1.6);
    });
  }
}

export function crest(g,r,ice){
  const metal=ice?'#acd6ec':'#e7bc73',lit=ice?'#dbfaff':'#ffdd9c';
  g.save();g.scale(1,.58);
  wash(g,0,0,r*1.5,r*1.5,'#091520ca');
  ellipse(g,'#162637',0,0,r,r);
  for(const [k,c,w] of [[1,ink,8],[1,metal,2],[.96,'#56677b',5],[.86,metal,2],[.78,metal,1],[.32,metal,2]])
    arc(g,0,0,k*r,k*r,0,TAU,c,w);
  for(let j=0;j<48;j++){
    arc(g,0,0,.91*r,.91*r,j*TAU/48+.01,(j+1)*TAU/48-.01,j%4?metal:lit,j%4?3:9);
  }
  if(ice){
    for(let i=0;i<6;i++){
      g.rotate(TAU/6);
      for(const s of [-1,1]){
        const p=[[0,22],[s*12,52],[s*7,89],[s*37,114],[s*36,124],[s*6,104],[0,146]];
        polygon(g,s>0?'#426788':'#75adca',p);outline(g,p,lit,1.8);
        line(g,[[s*15,47],[s*42,76],[s*37,97]],metal,3);
      }
    }
    ellipse(g,'#183451',0,0,27,27);
    wash(g,0,0,58,58,'#83e9ffbb');
    for(let i=0;i<6;i++){g.rotate(TAU/6);line(g,[[0,0],[0,24]],lit,3);}
  }else{
    for(let j=0;j<5;j++)for(const d of [-1,1]){
      const p=Array.from({length:46},(_,i)=>[d*(16+i*2.4),j*16-28+13*Math.cos(i*.17)]);
      line(g,p,j%2?metal:'#6b9caa',2);
    }
    for(const s of [-1,1]){
      const p=[[0,-139],[s*12,-95],[s*8,61],[0,64]];
      polygon(g,s>0?'#478499':'#b0e2e4',p);outline(g,p,metal,2);
    }
    line(g,[[0,67],[0,123]],metal,10);
    line(g,[[-46,48],[-24,64],[24,64],[46,48]],metal,9);
  }
  g.restore();
}
