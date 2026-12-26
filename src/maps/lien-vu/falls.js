import {canvas,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';
import {arc,wash} from '../tong-mon/inlay-art.js';
import {drawCliffWater} from '../tong-mon/cliff-waterfall.js';
import {paintWall} from '../van-moc/gorge-wall.js';
import {west,east,lip} from '../van-moc/spring.js';
import {falls,cliffFootAt,mapWidth} from './layout.js';
import {rock,meadow} from './garden.js';

export function northernRidge(g,stamp){
  const rand=randomFrom(758);
  const ledges=[];
  // Use the gorge painter in its native coordinates, one section at a time.
  const span=east-west;
  for(let left=0;left<mapWidth;left+=span){
    const sections=[];
    const offset=lip-160+Math.floor(left/span)*63;
    for(let x=left;x<Math.min(left+span,mapWidth);x++){
      const foot=offset+cliffFootAt(x)+field(x/13,0,23)*5-3;
      const s={x:west+x-left,top:offset-8,back:offset-9,lip:offset-5,foot,
        toe:foot-10-field(x/42,1,99)*13,sun:field(x/67,1,9)*2-1,taper:1,ledges:[]};
      for(let k=0;k<3;k++){
        const v=field(x/104,k,17);
        if(v<.39)continue;
        const y=26+k*68+field(x/98,k,721)*39+field(x/9,k,228)*3;
        const width=(v-.39)*32;
        s.ledges.push({y:y+offset,width});
        if(width>5&&rand()<.15)ledges.push([x,y-width*.35,width]);
      }
      sections.push(s);
      if(x%9===0)wash(g,x,foot-offset+2,34,19,'#051b2b59');
    }
    g.save();
    g.translate(left-west,-offset);
    paintWall(g,sections,canvas);
    g.restore();
  }
  let lastPine=-100;
  for(const [x,y,w] of ledges){
    if(falls.some(f=>y>f.top-8&&Math.abs(f.x-x)<f.width*.55))continue;
    meadow(stamp,g,x,y,7+w*.8,rand()<.5);
    if(w>9&&x-lastPine>93&&rand()<.25){
      stamp(g,2,x,y,54+w,39+w,rand()<.5);
      lastPine=x;
    }
  }
  for(let x=0;x<mapWidth;x+=5+rand()*16){
    if(falls.some(f=>Math.abs(f.x-x)<f.width*.57))continue;
    const y=cliffFootAt(x);
    rock(stamp,g,x,y,9+rand()**2*32,rand()<.6,true);
  }
  for(const {x,top,bottom,width} of falls){
    wash(g,x,bottom+7,width*1.9,55,'#4ad6bf91');
    // The summit renderer fades into clouds. Continue each jet to the pool.
    const veil=g.createLinearGradient(0,top,0,bottom);
    veil.addColorStop(0,'#7afbed00');
    veil.addColorStop(.66,'#70efdd67');
    veil.addColorStop(1,'#dafff5d9');
    for(let i=0;i<width*1.3;i++){
      const a=(rand()-.5)*width;
      const u=x+a*.84,v=x+a*1.2+rand()*4-2;
      polygon(g,veil,[[u,top+8],[u+.5,top+8],[v+rand()*3,bottom],[v-1,bottom]]);
    }
    wash(g,x,bottom-4,width,26,'#aefff2cf');
    for(let i=0;i<width*3;i++){
      const u=x+(rand()-.5)*width*1.58,v=bottom+rand()*7-rand()**3*18;
      ellipse(g,i%3?'#e6fffaab':'#83e3d4a1',u,v,rand()*4+.7,rand()*2+.4);
    }
    for(let i=0;i<width;i++){
      g.fillStyle='#adffea5c';
      g.fillRect(x+width*(rand()-.5),bottom+5+rand()*30,1+rand()*9,1);
    }
    wash(g,x,top,width,17,'#062529fa');
  }
}

export function waterfalls(){
  const streams=falls.map(({x,top:y,bottom,width})=>{
    const edge=Array.from({length:width+1},(_,i)=>[x-width/2+i,y+1.3*Math.sin(i*.28)]);
    const mouth=edge.map(([u,v])=>[u,v+4]);
    const parts=width>50?[[0,43],[49,width]]:[[0,width]];
    const branches=parts.map(([a,b])=>({
      bank:edge.slice(a,b+1),crest:mouth.slice(a,b+1),mid:x+(a+b-width)/2,end:bottom,launch:0,drift:0
    }));
    return {x,y,drift:0,length:bottom-y,width,edge,mouth,branches};
  });
  return (g,b,t)=>{
    g.save();
    for(const fall of streams){
      if(fall.x<b.x-90||fall.x>b.x+b.width+90||fall.y+fall.length<b.y-60)continue;
      drawCliffWater(g,fall,t,!t,b);
      for(let i=0;i<4;i++){
        const age=(t*.54+i*.25)%1,r=fall.width*(.42+age*.7);
        g.globalAlpha=.72*(1-age)**1.6;
        arc(g,fall.x,fall.y+fall.length,r,r*.32,.24,2.84,'#bdfff2',1.2);
      }
      g.globalAlpha=1;
    }
    g.restore();
  };
}
