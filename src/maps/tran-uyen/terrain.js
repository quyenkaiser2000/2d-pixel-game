import {groundTiles} from './surface.js';
import {paintRifts} from './rift-art.js';
import {weatherCourt,fractures,groundCover,ridges,plateHeight,laneAt,scree} from './relief.js';
import {bastion,sigil} from './battlefield.js';
import {gateFooting} from './gate.js';
import {drawRelic} from './breach.js';
import {paveCrossing,paveSouth,crossroads} from './paving.js';
import {canvas,randomFrom,polygon,pixel} from '../../engine/pixels.js';
import {sampleClimate} from '../tong-mon/range-art.js';
import {field} from '../tong-mon/terrain-field.js';
import {buildSealCliff} from '../tong-mon/tran-uyen-cliff.js';
import {drawBridgeStructure} from '../tong-mon/bridge-art.js';
import {footpath,compass,sedge} from '../tong-mon/tran-uyen-ground.js';
import {drawTranUyen,drawSealDais,gateThreshold,pier,tile,gem} from '../tong-mon/tran-uyen-art.js';
import {beveled,outline,path,wash} from '../tong-mon/inlay-art.js';
import {sealPlaza,sealGate} from '../tong-mon/island-layout.js';
import {drawOpenPaving,drawSealPaving} from '../tong-mon/seal-array.js';
import {axis,piers,sides,west,north,scale,mapWidth,mapHeight,trails,planting,snags,ruins,shrines,pyres,lanes,towers} from './layout.js';

export function project(g){
  g.scale(scale,scale);
  g.translate(-west,-north);
}

function crags(g,land){
  const w=mapWidth/scale,h=mapHeight/scale;
  const sample=sampleClimate(west,north,w,h,1,1),weather=new Float32Array(5);
  const image=g.createImageData(w,h),data=image.data;
  const cliffs=[[0,-1300,-700],[1900,0,940]].map(([south,base,cy])=>
    buildSealCliff(land,field,{west,east:west+w,base,south,cx:axis,cy}));
  const heights=new Uint8Array(w);
  for(let j=0;j<h;j++)for(let k=0;k<w;k++){
    const i=(j*w+k)*4,x=west+k,y=north+j,m=land.marginAt(x,y);
    const grain=((x*739^y*1531^x*y*71)>>>3&7)*.52-1.82;
    const south=y>0;
    const cliff=cliffs[Number(south)];
    data[i+3]=255;
    if(m>0){
      const shelf=field(x/22,y/12,91),fold=field(x/8,y/6,81);
      const z=plateHeight(x,y,fold,shelf),edge=z-heights[k];
      heights[k]=z;
      const l=laneAt(x);
      const ridge=field(x/97,y/59,73);
      const moss=south?Math.max(0,ridge-.37)*29:0;
      const veil=Math.min(1,m/46);
      const strata=field((x+y*.37)/12,y/4,612);
      const chips=field(x/3,y/2,314);
      const detail=Math.min(17,Math.max(-19,edge*10))+(z-3)*5+
        (Math.floor(strata*5)-2)*3+(chips-.5)*12+grain*1.55;
      const c=46+ridge*27+fold*10+detail*veil+Math.max(0,14-m);
      const warmth=(south?0:ridge*.8+.2);
      data[i]=c-moss*.48+(south?-2:[-22,6,21][l]*warmth);
      data[i+1]=c-3+moss*.8-(south?0:[5,24,21][l]*warmth);
      data[i+2]=c+17-moss*.37+(south?1:[18,9,-16][l]*warmth);
      if(m<14)cliff.rim(data,i,x,y,m,grain);
    }else{
      sample(x,y,weather);
      const gloom=Math.min(1,Math.max(0,(890-y)/1200));
      weather[0]*=.85-gloom*.22;weather[1]*=.77-gloom*.62;weather[2]*=.86-gloom*.56;
      const face=y>=cliffs[1].frontAt(x)?cliffs[1]:cliffs[0];
      if(y>=face.frontAt(x))face.face(data,i,x,y,weather,grain);
      else for(let c=0;c<3;c++)data[i+c]=weather[c]+grain;
    }
  }
  for(const cliff of cliffs)cliff.details(data,west,north,w,h);
  g.putImageData(image,0,0);
}

const slate=['#69677e','#605b70','#736c81','#625f79','#6d6679'];
const ash=['#56455d','#564a67','#463e54','#5f5067','#453854'];
function wardCompass(g,y,reach){
  for(const s of sides){
    g.save();g.translate(axis,y);g.scale(s,1);
    const wing=[[30,-16],[reach-29,-16],[reach,0],[reach-29,16],[30,16]];
    polygon(g,'#181a35',wing);
    outline(g,wing,'#0b1023',6);
    outline(g,wing,'#bd9668',1.5);
    for(const d of sides){
      outline(g,[[42,d*10],[reach-30,d*10],[reach-14,0]],'#587b98',2,false);
    }
    wash(g,reach-28,0,28,18,'#60dbff64');
    gem(g,reach-28,0,10,8);
    g.restore();
  }
  compass(g,axis,y);
  wash(g,axis,y,35,22,'#66eaff83');
  gem(g,axis,y,9,12);
}

function platform(g,x,y,w,h,cut,south=false){
  const ring=d=>beveled(x,y,w-d,h-d,cut-.58*d);
  const random=randomFrom(x+y),colors=south?ash:slate;
  // The lower courses project past the floor. Leave the approaches open.
  for(const [offset,color] of [[22,'#0c081a69'],[16,'#140f22'],[13,'#504457'],[10,'#241e34'],[5,'#62586c'],[3,'#352a3e']]){
    polygon(g,color,ring(0).map(([a,b])=>[a,b+offset]));
  }
  for(let a=x-w+cut+8;a<x+w-cut;a+=22){
    pixel(g,a,y+h,1,14,'#171127');
    pixel(g,a+1,y+h,1,12,'#ba908573');
  }
  g.save();path(g,ring(0));g.clip();
  for(let j=0,b=y-h;b<y+h;b+=15,j++)for(let a=x-w-j%2*18;a<x+w;a+=36){
    tile(g,[[a,b],[a+36,b],[a+36,b+15],[a,b+15]],colors[Math.floor(random()*5)]);
    for(let k=0;k<5;k++)pixel(g,a+random()*36,b+random()*15,1+random()*3,1,k%2?'#d6c8ef27':'#19132447');
  }
  g.restore();
  for(const d of [2,10,14]){
    outline(g,ring(d),'#271d35',d===10?5:3);
    outline(g,ring(d),south?'#bc745a':'#cdaa75',1.2);
  }
  for(const [a,b] of ring(10))gem(g,a,b,5,3);
}

function landing(g,x,top,bottom,width){
  const count=Math.ceil((bottom-top)/9);
  for(let j=0;j<count;j++){
    const y=top+(bottom-top)*j/count,z=top+(bottom-top)*(j+1)/count;
    for(let i=0;i<4;i++){
      const a=x-width+i*width/2,b=a+width/2;
      tile(g,[[a,y],[b,y],[b,z],[a,z]],slate[(i+j)%slate.length]);
    }
  }
}

function arena(g,lane){
  if(!lane.side)platform(g,axis,-790,324,165,64,true);
  {
    const {portal}=lane;
    g.save();g.translate(portal.x-axis,0);
    wash(g,axis,-1022,250,90,'#0a0618ef');
    polygon(g,'#10091fb8',beveled(axis+7,-1046,187,64,36));
    platform(g,axis,-1084,183,64,36,true);
    g.save();g.translate(axis,portal.y);gateFooting(g);g.restore();
    g.save();g.translate(0,portal.y-sealGate.y);gateThreshold(g);g.restore();
    landing(g,axis,portal.y+111,-962,45);
    g.restore();
  }
  {
    const {x,y,side}=shrines[lane.side+1];
    const light=side<0?'#55cfff':side>0?'#fa743b':'#ec87ff';

    for(const s of sides)wash(g,x+s*152,y+74,77,40,light+'3d');
    g.save();g.translate(x-sealPlaza.x,y-sealPlaza.y);
    drawSealDais(g);
    drawOpenPaving(g);
    sigil(g,sealPlaza.x,sealPlaza.y,55,side);
    weatherCourt(g,sealPlaza.x,sealPlaza.y,166,109,side);
    g.restore();
  }
}

export function buildTerrain(land,atlas,ridge,sites){
  const ground=canvas(mapWidth/scale,mapHeight/scale),g=ground.getContext('2d');
  crags(g,land);
  g.imageSmoothingEnabled=false;
  g.translate(-west,-north);
  const rng=randomFrom(83);
  for(let i=0;i<15900;i++){
    const x=west+rng()*ground.width,y=north+rng()*ground.height;
    if(land.marginAt(x,y)<20)continue;
    if(y<320){
      for(let j=0;j<4;j++){
        const u=x+(rng()-rng())*32,v=y+(rng()-rng())*15;
        if(land.marginAt(u,v)>1)rubble(g,u,v,1+rng()**4*4,rng);
      }
    }
    else if(i%3===0&&y>600)sedge(g,x,y,rng,true);
    else pixel(g,x,y,4,1,'#cbb3d446');
  }
  for(const p of planting){
    wash(g,p.x,p.y,64,31,p.kind==='maple'?'#461330c9':'#192e38d9');
    for(let n=0;n<144;n++){
      const x=p.x+(rng()-rng())*76,y=p.y+(rng()-rng())*40;
      if(land.marginAt(x,y)>8)pixel(g,x,y,rng()*3+1,1.5,p.kind==='maple'?'#e0674590':'#8ab2958c');
    }
  }
  groundCover(g,land);
  fractures(g,land);
  paintRifts(g,land,west,north);
  scree(g,land,ridge,sites);

  anchors(g,land,rng,atlas);
  const patches=[],soil=groundTiles(ground,land);
  // Keep the soil on its two-world-unit grid like Vạn Mộc. Bake the fine
  // masonry separately, clipped to each occupied region instead of allocating
  // an oversized surface spanning empty sky between the three islands.
  function layer(left,top,w,h,paint,density=scale){
    const image=canvas(w*density,h*density),ctx=image.getContext('2d');
    ctx.setTransform(density,0,0,density,-left*density,-top*density);
    ctx.imageSmoothingEnabled=false;
    paint(ctx);
    patches.push({left,top,w,h,image});
  }
  for(const [i,b] of land.crossings.entries()){
    const lane=lanes[i],x=lane.x;
    layer(x-168,-646,336,915,g=>{
      drawBridgeStructure(g,b,land.marginAt);
      paveCrossing(g,b,lane);
      const mid=b.along((b.start+b.end)/2);
      sigil(g,mid.x,mid.y,38,lane.side);
    });
    layer(x-366,-1400,732,811,g=>{
      ridges(g,ridge,lane);
      arena(g,lane);
    });
    const left=Math.min(x,axis)-120;
    layer(left,550,Math.abs(x-axis)+240,644,g=>paveSouth(g,lane));
    layer(x-409,200,818,420,g=>{
      platform(g,x,415,235,142,39);
      bastion(g,x,lane.side);
      weatherCourt(g,x,415,225,142,lane.side);
      for(const [u,v] of piers)if(Math.abs(u-x)<235)pier(g,u,v,18,7,true);
      for(const p of towers)if(Math.abs(p.x-x)<400)platform(g,p.x,p.y-18,70,46,19);
    });
  }
  layer(axis-300,1008,600,826,g=>{
    for(const route of trails)footpath(g,route,938);
    crossroads(g);
    compass(g,axis,1122);
    platform(g,axis,1747,111,50,32);
    wardCompass(g,1747,96);
    landing(g,axis,1690,1712,44);
    drawTranUyen(g,{threshold:false});
    drawSealPaving(g);
    for(let i=0;i<3;i++){
      const y=1536+i*32;
      for(const s of sides){
        const pts=[[axis,y],[axis+s*28,y+11],[axis+s*28,y+17],[axis,y+7]];
        polygon(g,'#235471',pts);
        outline(g,pts,'#151126',4);
        outline(g,pts,'#e3c48a',1.2);
        wash(g,axis+s*12,y+8,24,13,'#52cfff54');
      }
      gem(g,axis,y+4,5,8);
    }
  });
  return {
    draw(ctx,view,b){
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      soil.draw(ctx,view);
      project(ctx);
      for(const {left,top,w,h,image} of patches){
        if(left+w<b.x||top+h<b.y||left>b.x+b.width||top>b.y+b.height)continue;
        ctx.drawImage(image,left,top,w,h);
      }
      ctx.restore();
    },
    dispose(){
      soil.dispose();
      for(const p of patches)p.image.width=0;
      patches.length=0;
    }
  };
}

function anchors(g,land,rng,atlas){
  for(const p of [...ruins,...land.rocks,...snags,...pyres]){
    const span=p.type==='snag'?p.w*.44:p.w ? .55*p.w : 24;
    wash(g,p.x+5,p.y+3,span*1.6,span*.55,'#0a0615ee');
    wash(g,p.x,p.y,span,span*.24,'#090615ef');
    if(p.w&&p.type==="snag"){
      g.save();g.translate(p.x,p.y);g.transform(1,0,-.46,-.24,0,0);
      g.globalAlpha=.42;
      drawRelic(g,{...p,x:0,y:0},atlas,{x:0,y:0},true);
      g.restore();
    }
    for(let j=0;j<44;j++){
      const x=p.x+(rng()-rng())*span*1.7,y=p.y+(rng()-rng())*span*.48;
      if(land.marginAt(x,y)<4)continue;
      rubble(g,x,y,rng()*3+1,rng);
    }
    if(!p.w)wash(g,p.x,p.y-4,60,32,'#ff772b61');
  }

}

function rubble(g,x,y,r,rng){
  const a=Math.round(x),b=Math.round(y);
  pixel(g,a-r,b,r*2,r*.55,'#160d20b0');
  pixel(g,a-r,b-r*.35,r*1.6,r*.58,rng()<.5?'#5b4c66':'#453451');
  pixel(g,a-r,b-r*.35,r*.84,1,'#95839766');
}
