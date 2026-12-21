import {field} from '../tong-mon/terrain-field.js';
import {wash} from '../tong-mon/inlay-art.js';
import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {camps,GRASS,PATH,WATER,FOREST,den} from './layout.js';

// Sample beyond each tile so raised turf casts a continuous shadow across seams.
export function floorProfile(left,top,span,at,sites=camps){
  const stride=span/2+4;
  const heights=new Float32Array(stride*stride),wear=new Float32Array(heights.length);
  const clearings=sites.filter(([,x,y])=>x>left-230&&x<left+span+230&&y>top-170&&y<top+span+170);
  for(let j=0;j<stride;j++)for(let i=0;i<stride;i++){
    const x=left+2*i-4,y=top+2*j-4,id=i+j*stride;
    let worn=0;
    for(const [,u,v] of clearings)worn=Math.max(worn,1-((x-u)/188)**2-((y-v)/124)**2);
    const patch=field(x/71,y/33,193)*.58+field(x/27,y/12,856)*.28+field(x/9,y/5,433)*.14;
    const road=at(x,y)===PATH;
    const verge=at(x,y+12)===PATH||at(x,y-12)===PATH||at(x-12,y)===PATH||at(x+12,y)===PATH;
    const shore=at(x,y-16)===WATER||at(x,y+16)===WATER||at(x-16,y)===WATER||at(x+16,y)===WATER;
    const pressure=worn*.29+(road ? .21 : verge ? .11 : shore ? .19 : 0);
    heights[id]=patch-pressure;
    wear[id]=pressure;
  }
  return (i,j)=>{
    const id=(j/2+2)*stride+i/2+2,h=heights[id],up=heights[id-stride],down=heights[id+stride];
    const turf=h>.46,lip=turf&&down<=.46,foot=!turf&&up>.46;
    const light=(down-up)*29+(heights[id+1]-heights[id-1])*12;
    const level=h>.67?13:h>.56?8:turf?4:h>.35?-2:-6;
    const edge=lip?10:foot?-12:!turf&&heights[id-2*stride]>.46?-6:0;
    const soil=Math.min(1,Math.max(0,(.35-h)*5))*(.32+wear[id]*1.65);
    return {value:level+edge+Math.round(light),soil};
  };
}

const green=['#193934','#346043','#55844f','#a3c472','#ffe4ac'];
const violet=['#25283a','#443760','#735286','#c387c2','#91ecf9'];
const marsh=['#113c3f','#1a6056','#398c62','#a4c95e','#ffe1ae'];
function sprig(g,x,y,h,c,rand,flowers){
  ellipse(g,'#10292e8a',x+2,y+1,h*.91,h*.25);
  for(let i=-3;i<=3;i++){
    const u=x+i*h*(.21+rand()*.17),v=y-h*(.79+rand()*.5-Math.abs(i)*.17);
    const a=(x+u)/2,b=(y+v)/2,w=.82+h*.11;
    polygon(g,c[0],[[x,y+1],[a-w,b+1],[u,v],[a+w,b+1],[x+1,y+1]]);
    polygon(g,c[i%2?1:2],[[x,y],[a-w,b],[u,v],[a+w,b]]);
    polygon(g,c[i%2?2:3],[[x,y],[a-w,b],[u,v]]);
    if(flowers&&i%2===0) {
      ellipse(g,c[1],u,v+1,2.5,1.6);
      ellipse(g,c[4],u,v-1,1.4,2);
      ellipse(g,c[4],u,v,2.6,.9);
      ellipse(g,'#ffba60',u,v,.77,.77);
    }
  }
}

// Low growth only. These clusters follow the edge of already impassable
// ground, leaving the route and the centres of the encounter clearings open.
function thicket(g,x,y,c,rand) {
  const gold=c===green;
  wash(g,x,y,32,13,'#0e2128af');
  for(let j=-2;j<=2;j++){
    const u=x+j*7+rand()*4,v=y+rand()*4,h=3+rand()*10;
    const rim=[[u-9,v-3],[u-6,v-h],[u+4,v-h-1],[u+8,v-4],[u+2,v-2]];
    polygon(g,'#192d32',[...rim,[u+5,v+2],[u-7,v+2]]);
    polygon(g,c[1],rim);
    for(let k=0;k<18;k++){
      const a=u-7+rand()*13,b=v-h+(rand()-.5)*4;
      ellipse(g,c[0],a,b+1.5,2.4,1.5);
      ellipse(g,c[k%4===1?3:2],a-1,b,1.9,1.2);
      if(k%8===0)ellipse(g,gold?'#fce38b':c[4],a,b,1.1,1.3);
    }
  }
}
function orchid(g,x,y,c,rand){
  const bud=c===violet?'#86f3ff':'#fdd6aa';
  const inner=c===violet?'#805bdd':'#d48e61';
  for(let j=0;j<3;j++){
    const u=x+j*8,v=y+rand()*7,r=j===1?8:5;
    ellipse(g,'#10252ca8',u,v,9,3);
    for(const d of [-1,1]){
      polygon(g,c[1],[[u,v],[u+d*3,v-6],[u+d*10,v-8],[u+d*6,v-2]]);
      polygon(g,c[3],[[u,v-1],[u+d*3,v-6],[u+d*10,v-8]]);
    }
    wash(g,u,v-r,18,14,inner+'88');
    for(const k of [0,-1,1,-2,2]){
      const a=u+k*r*.45,b=v-r*(2-Math.abs(k)*.44);
      polygon(g,inner,[[u,v-1],[u+k-3,v-r],[a,b],[u+k+3,v-r]]);
      polygon(g,bud,[[u,v-r*.42],[u+k-1,v-r],[a,b],[u+k+1,v-r]]);
    }
    ellipse(g,'#fff8c7',u,v-r*.68,2,1.6);
  }
}

export function understory(g,left,top,span,at,tangentAt){
  function plant(draw,x,y,...args){
    if(!tangentAt)return draw(g,x,y,...args);
    const {dx,dy}=tangentAt(x,y);
    if(!dx&&dy===1)return draw(g,x,y,...args);
    g.save();
    g.translate(x,y);
    g.transform(1,-dx/dy,0,1/dy,0,0);
    draw(g,0,0,...args);
    g.restore();
  }
  for(let v=top-40;v<=top+span+40;v+=40)for(let u=left-40;u<=left+span+40;u+=40){
    const rand=randomFrom(9125+u*1723+v*31);
    const x=u+Math.floor(rand()*40),y=v+Math.floor(rand()*40);
    if(at(x,y)!==GRASS)continue;
    const near=[at(x,y-48),at(x+44,y),at(x-44,y),at(x,y+48)];
    const edge=near.includes(FOREST)||near.includes(WATER);
    const patch=field(x/67,y/37,114);
    const nest=((x-den[0])/460)**2+((y-den[1])/328)**2<1;
    const dark=nest||((x-4580)/1540)**2+((y-720)/1120)**2<.74+patch*.45;
    const c=dark?violet:near.includes(WATER)||x>4950&&y<3720?marsh:green;
    const bloom=rand()<(dark?.29:.14);
    // A few drifts of fallen leaves and grit keep the bare fighting areas
    // distinct from the tangled shoulders of the trail.
    for(let j=0;j<6+patch*13;j++){
      const a=x+rand()*44-22,b=y+rand()*20-10;
      if(at(a,b)!==GRASS)continue;
      const r=rand()*2.5+.45;
      g.fillStyle='#14272478';g.fillRect(a+1,b+1,r+1,.95);
      g.fillStyle=j%3===0?(dark?'#ad829795':'#ceb466ae'):c[j%4]+'af';
      g.fillRect(a,b,r+1,1.25);
    }
    if(near.includes(FOREST)&&patch>.55&&at(x,y-8)===FOREST)
      plant(thicket,x,y-8,c,rand);
    if((dark||near.includes(WATER))&&patch>.57&&bloom&&at(x+16,y)===GRASS)plant(orchid,x,y,c,rand);
    if((!edge&&patch<.51+rand()*.18)||(nest&&patch<.68))continue;
    const count=edge?6:3;
    for(let n=0;n<count;n++){
      const a=x+Math.floor(rand()*38)-19,b=y+Math.floor(rand()*16)-8;
      if(at(a,b)!==GRASS)continue;
      plant(sprig,a,b,(edge?6:3)+rand()**2*(edge?15:9),c,rand,bloom&&n<2);
    }
  }
}
