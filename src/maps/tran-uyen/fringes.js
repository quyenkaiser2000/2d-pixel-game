import {randomFrom} from '../../engine/pixels.js';
import {sealPathRows} from '../tong-mon/tran-uyen-ground.js';

// Fan out from the sheltered faces of the island. Keep the tall canopy on
// the far side of a road so that the foreground never conceals a troop column.
export function fringes(land,axis,routes,fixtures){
  const trees=[],rocks=[],rng=randomFrom(7339);
  const roads=routes.flatMap(path=>sealPathRows(path,17).map(row=>{
    const [x,y]=row(),[u,v]=row(1);
    return {x,y,r:Math.hypot(x-u,(y-v)/.6)};
  }));
  const occupied=fixtures.map(p=>({x:p.x,y:p.y,r:p.type==='pavilion'?89:p.w?p.w*.32:p.size?p.size*35:16}));
  const near=(x,y,r,p)=>Math.abs(x-p.x)<r+p.r&&(x-p.x)**2+((y-p.y)/.6)**2<(r+p.r)**2;
  const clear=(x,y,r)=>land.marginAt(x,y)>r&&land.rifts.at(x,y)<-r*.65&&
    !roads.some(p=>near(x,y,r+13,p))&&!occupied.some(p=>near(x,y,r,p));
  for(const s of [-1,1]){
    for(const [dx,y0,w,h] of [[273,688,145,135],[441,775,129,68],[859,621,166,95],
      [1126,675,171,104],[954,898,191,112],[716,1004,164,76],
      [380,1125,156,83],[349,1322,98,165],[322,1514,120,94],[240,1642,80,63]]){
      for(let j=0;j<100;j++){
        const a=rng()*Math.PI*2,k=Math.sqrt(rng());
        const x=axis+s*Math.round(dx+Math.cos(a)*w*k),y=y0+Math.round(Math.sin(a)*h*k);
        if(y>1148&&s===1&&y<1592||y<579||y>1028&&Math.abs(x-axis)<200)continue;
        const large=j<51;
        const size=large ? .43+.12*Math.floor(rng()*4) : .9+.2*Math.floor(rng()*3);
        const r=large?size*33:6;
        if(!clear(x,y,r)||large&&roads.some(p=>near(x,y-size*58,35,p)))continue;
        const kind=large ? (rng()<.64?(s<0?'mist':'maple'):'pine') : 'fern';
        trees.push({x,y,kind,lean:rng()<.5?-1:1,seed:Math.floor(rng()*1e6),
          type:large?'tree':'shrub',size,footprint:{rx:size*8,ry:size*5}});
        occupied.push({x,y,r});
      }
    }
  }
  for(const bed of land.rifts.beds){
    const {x0,y0,w,h,kind}=bed;
    for(let j=0;j<860;j++){
      const x=x0+Math.floor(rng()*w),y=y0+Math.floor(rng()*h),d=land.rifts.at(x,y);
      if(d> -9||d< -48)continue;
      const offset=Math.abs(x-(axis+(kind-1)*1080));
      if(y<0&&offset<(y< -591?(kind===1?360:246):137)||y< -973||
        y>0&&y<578&&offset<268||y>0&&offset>445)continue;
      const width=38+Math.floor(rng()**2*114);
      if(!clear(x,y,width*.33))continue;
      const variant=rng()<.28?2:3;
      rocks.push({x,y,w:width,h:width,s:rng()<.5?1:-1,type:'basalt',variant,
        footprint:{rx:width*.34,ry:width*.09,dy:0}});
      occupied.push({x,y,r:width*.33});
    }
  }
  return {trees,rocks};
}
