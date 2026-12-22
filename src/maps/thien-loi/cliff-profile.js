import {clamp} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';
import {cell,landscape,mapHeight,mapWidth,LAND,sites} from './layout.js';
import {terrainHeightAt} from './elevation.js';

// The southern edge of every piece of land in a column can support a wall.
// Keep the next piece as a hard occluder, even for very narrow inlets.
let coast;
export function cliffColumns(){
  if(coast)return coast;
  const {bank,at}=landscape();
  const columns=Array.from({length:mapWidth},()=>[]);
  for(let u=0;u<mapWidth;u+=cell){
    let a=bank(u,0),b=bank(u+cell,0);
    for(let y=0;y<mapHeight;y+=cell){
      const c=bank(u,y+cell),d=bank(u+cell,y+cell);
      if(Math.min(a,b,c,d)<0&&Math.max(a,b,c,d)>=0){
        for(let j=0;j<cell;j++){
          const m=a*cell+(b-a)*j,n=c*cell+(d-c)*j;
          if((m<0)===(n<0))continue;
          const line=columns[u+j],hit=y+cell*m/(m-n);
          // The contour itself belongs to the ground (margin >= 0).
          if(m>=0)line.push({lip:Math.floor(hit)+1,base:mapHeight,width:Infinity});
          else if(line.length)line.at(-1).base=Math.ceil(hit);
        }
      }
      a=c;b=d;
    }
  }
  // Taper each spur individually. A nearby island sharing the same x must
  // never widen this wall, nor inherit a vine from the bank overhead.
  for(const dir of [1,-1]){
    for(let x=dir===1?0:mapWidth-1;columns[x];x+=dir){
      for(const s of columns[x]){
        // Follow the widest continuous shoulder through forks. Picking
        // the first match gives a sudden vertical cut when two lips merge.
        let reach=0;
        for(const t of columns[x-dir]??[]){
          if(Math.abs(t.lip-s.lip)<90)reach=Math.max(reach,t.width+1);
        }
        s.width=Math.min(s.width,reach);
      }
    }
  }
  for(let x=0;x<mapWidth;x++)for(const s of columns[x]){
    const y=s.lip;
    let side=0,nearest=Infinity;
    for(const [,cx,cy,w,h] of sites){
      const dx=(x-cx)/w,dy=(y-cy)/h;
      const distance=dx*dx+dy*dy;
      if(distance<nearest){side=dx;nearest=distance;}
    }
    const slope=clamp((bank(x-16,y)-bank(x+16,y))/32,-1,1);
    s.side=clamp(side*.72+slope*.28,-1,1);
    s.lift=terrainHeightAt(x,y);
    const shoulder=field(x/179,y/168,172),rib=field(x/45,y/88,171);
    const length=142+s.lift*.122+shoulder*98+rib*56;
    s.reach=Math.min(mapHeight-y-2,length*(1-.26*s.side*s.side));
    s.wet=moisture(x,y);
    s.clear=!(y>3590&&y<3780&&x>7324&&x<7448)&&s.width>3&&
      at(x,y-8)===LAND&&at(x-10,y-8)===LAND&&at(x+10,y-8)===LAND;
  }
  return coast=columns;
}

export function moisture(x,y){
  return field(x/73,y/46,219)*.67+field((x+y*.33)/26,y/16,278)*.33;
}
