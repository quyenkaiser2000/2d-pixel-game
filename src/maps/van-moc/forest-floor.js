import {field} from '../tong-mon/terrain-field.js';
import {randomFrom} from '../../engine/pixels.js';
import {camps,GRASS,PATH,WATER,FOREST} from './layout.js';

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

// Group small understory plants along the tree line and damp banks.
export function understory(g,left,top,span,at){
  for(let v=top-40;v<=top+span;v+=40)for(let u=left-40;u<=left+span;u+=40){
    const rand=randomFrom(9125+u*1723+v*31);
    const x=u+Math.floor(rand()*40),y=v+Math.floor(rand()*40);
    if(at(x,y)!==GRASS)continue;
    const edge=[at(x,y-48),at(x+44,y),at(x-44,y),at(x,y+48)].some(k=>k===FOREST||k===WATER);
    if(!edge&&rand()>.28)continue;
    const violet=((x-4580)/1540)**2+((y-720)/1120)**2<.74+field(x/113,y/79,40)*.45;
    const colors=violet?['#28263c','#594577','#80659b','#b293b4']:['#173933','#336148','#548150','#92ad66'];
    const count=edge?5:2;
    for(let n=0;n<count;n++){
      const a=x+Math.floor(rand()*38)-19,b=y+Math.floor(rand()*16)-8;
      if(at(a,b)!==GRASS)continue;
      const size=(edge?7:4)+Math.floor(rand()*6);
      g.fillStyle=colors[0]+'99';g.fillRect(a-size,b-1,size*2,3);
      for(let k=-2;k<=2;k++){
        const h=Math.floor(size*(.8+rand()*.5-Math.abs(k)*.21));
        for(let t=h-1;t>=0;t--){
          const px=a+Math.round(k*(1+t*.55)),py=b-t;
          g.fillStyle=colors[0];g.fillRect(px-1,py+1,4,1);
          g.fillStyle=colors[t<h*.38?1:t<h-2?2:3];g.fillRect(px-1,py,3,1);
        }
      }
    }
  }
}
