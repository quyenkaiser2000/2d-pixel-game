import {randomFrom,ellipse} from '../../engine/pixels.js';
import {wash,outline,TAU} from '../tong-mon/inlay-art.js';
import {cloudDeck} from '../tong-mon/cloud-sea.js';
import {drawMoonLotus} from '../tong-mon/moon-lotus.js';
import {drawCliffWater} from '../tong-mon/cliff-waterfall.js';
import {landscape,POOL,cell,mapWidth,mapHeight} from './layout.js';

function bolt(g,x,y,u,v,t){
  const rng=randomFrom(Math.floor(t*8)+x*51+u),line=[[x,y]];
  const n=Math.ceil(Math.hypot(u-x,v-y)/17);
  for(let i=1;i<n;i++)line.push([Math.round(x+(u-x)*i/n+18*rng()-9),Math.round(y+(v-y)*i/n+21*rng()-10)]);
  line.push([u,v]);
  for(const [w,c] of [[10,'#8769ff37'],[5,'#777aff7c'],[2,'#c3efff'],[1,'#ffffff']])outline(g,line,c,w,false);
  wash(g,u,v,54,44,'#aedaffae');
}

function outlet(x,width,length){
  const y=3672;
  const edge=Array.from({length:width+1},(_,i)=>[x+i-width/2,y-14]);
  const mouth=edge.map(([u])=>[u,y+4]);
  return {x,y,width,length,edge,mouth,sword:true,drift:8,
    branches:[{bank:edge,crest:mouth,mid:x,end:y+length,launch:2,drift:8}]};
}
// Terrain interpolates the bank between 8px samples. Skip a block only
// when all samples (including one cell of padding) are on solid ground.
export function skyMask(bank){
  const size=cell*8,cols=Math.ceil(mapWidth/size),rows=Math.ceil(mapHeight/size);
  const exposed=new Uint8Array(cols*rows);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const k=j*cols+i;
    for(let y=j*size-cell;y<=(j+1)*size+cell && !exposed[k];y+=cell){
      for(let x=i*size-cell;x<=(i+1)*size+cell;x+=cell){
        if(bank(x,y)<0){exposed[k]=1;break;}
      }
    }
  }
  return (g,b)=>{
    const left=Math.floor(b.x/size),right=Math.ceil((b.x+b.width)/size);
    const bottom=Math.ceil((b.y+b.height)/size);
    g.beginPath();
    let visible=false;
    for(let j=Math.floor(b.y/size);j<bottom;j++){
      let start=left;
      for(let i=left;i<=right;i++){
        if(i<right && exposed[j*cols+i])continue;
        if(i>start){
          g.rect(start*size,j*size,(i-start)*size,size);
          visible=true;
        }
        start=i+1;
      }
    }
    if(visible)g.clip();
    return visible;
  };
}

export function createStorm(isle){
  const clipSky=skyMask(landscape().bank);
  const low=cloudDeck(9123,1672,766),high=cloudDeck(2357,963,419);
  const falls=[outlet(7360,43,365),outlet(7404,42,326)];
  const {at,props}=landscape(),pillars=props.filter(p=>p.kind==='pillar'&&Math.hypot(p.x-4200,p.y-3168)<550);
  const rng=randomFrom(4718),islets=[],flowers=[];
  for(let i=0;i<1000;i++){
    const x=rng()*8400,y=rng()*6400;
    if(islets.length<32&&[0,1,2,3,4,5,6,7].every(k=>!at(x+195*Math.cos(TAU*k/8),y+190*Math.sin(TAU*k/8)))&&!at(x,y)
      &&islets.every(([u,v])=>Math.hypot(u-x,v-y)>518))islets.push([x,y,85+Math.round(rng()*111)]);
  }
  for(let i=0;i<90;i++){
    const x=7000+rng()*614,y=2750+rng()*610;
    if(at(x,y)===POOL&&flowers.every(([u,v])=>Math.hypot(u-x,v-y)>83))flowers.push([x,y,1+rng()*.65,i%4]);
  }
  function sky(g,b,t){
    g.save();
    if(!clipSky(g,b)){g.restore();return;}
    g.fillStyle='#222f56';g.fillRect(b.x,b.y,b.width,b.height);
    low(g,b,5*t,t,.96);
    for(const [x,y,w] of islets){
      if(x+w<b.x||x-w>b.x+b.width||y+w<b.y||y-w>b.y+b.height)continue;
      isle(g,x,y,w,t);
    }
    high(g,b,14*t,2*t,.6);
    g.restore();
  }
  function water(g,b,t,reduced){
    for(const f of falls)if(b.x<7500&&b.x+b.width>7260&&b.y<4130&&b.y+b.height>3610)drawCliffWater(g,f,t,reduced,b);
    for(let x=Math.floor(b.x/42)*42;x<b.x+b.width;x+=42)for(let y=Math.floor(b.y/18)*18;y<b.y+b.height;y+=18){
      if(at(x,y)!==POOL)continue;
      g.fillStyle='#9eefff79';g.fillRect(x+Math.round(8*Math.cos(t+x+y)),y,13,1);
    }
    for(const [x,y,w,i] of flowers){
      if(x+48<b.x||x-48>b.x+b.width||y+48<b.y||y-48>b.y+b.height)continue;
      drawMoonLotus(g,x,y+Math.sin(t+y),w,i);
    }
    if(!reduced&&t%4<.75)bolt(g,7230,2912,7412,2972,t);
  }
  function air(g,b,t,reduced){
    if(reduced)return;
    const p=pillars[Math.floor(t/1.75)%8];
    if(t%1.75<.68)bolt(g,p.x,p.y-123,4200,3052+Math.sin(t*1.4)*6,t);
    if(t%7<.38)bolt(g,1000,2104,1096,2668,t);
    if(t%8<.48)bolt(g,6420,704,6296,1176,t);
    if(t%6<.31)bolt(g,3568,0,3812,393,t);
    for(let i=0;i<3600;i++){
      const x=(i*379+t*14)%8400;
      if(x<b.x||x>b.x+b.width)continue;
      const y=(i*677+t*6+Math.sin(t+i)*9)%6400;
      if(y<b.y||y>b.y+b.height)continue;
      g.globalAlpha=.52+.42*Math.sin(t+i);
      ellipse(g,i%3?'#ccefff':'#dfc2ff',x,y,i%3?1:3,1);
    }
    g.globalAlpha=1;
  }
  return {sky,water,air};
}
