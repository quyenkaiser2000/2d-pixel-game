import {createDungeonTiles} from '../dungeon-tiles.js';
import {floorProfile,understory} from './forest-floor.js';
import {drawHabitats} from './habitats.js';
import {crest,bank as mountainFoot,west,east} from './spring.js';
import {canvas,randomFrom,ellipse,polygon} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';
import {drawOldRoad} from './old-road.js';
import {drawBanks,bankProfile} from './banks.js';
import {projectGroundTile} from '../../engine/elevation.js';
import {elevation,rise} from './elevation.js';
import {cliffBounds,paintCliff} from './gorge.js';
import {den as cave,landscape,cols,rows,FOREST,PATH,WATER,DECK} from './layout.js';

export const span=320;
const grass=[56,98,66],shade=[14,42,45],marsh=[50,88,74],poison=[68,64,94];
const water=[16,65,77],bank=[62,153,133],trail=[137,121,85];
const blend=(a,b,t)=>a+(b-a)*t;

// Only the navigation mask is quantized. Interpolate shorelines and derive the
// colour channels in world space so neighbouring cached tiles always agree.
export function paintPlanTile(left,top,surface=canvas,tangentAt,grid){
  const base=surface(span,span),soil=base.getContext('2d'),{at}=grid??landscape();
  const profile=floorProfile(left,top,span,at,grid?.camps);
  const pixels=soil.createImageData(span,span),d=pixels.data;
  const distance=bankProfile(left,top,span,at);
  for(let j=0;j<span;j+=2)for(let i=0;i<span;i+=2){
    const x=left+i,y=top+j,u=x-x%8,v=y-y%8;
    const a=at(u,v),b=at(u+8,v),c=at(u,v+8),e=at(u+8,v+8);
    const weight=k=>blend(blend(+(a===k),+(b===k),(x-u)/8),blend(+(c===k),+(e===k),(x-u)/8),(y-v)/8);
    const broad=field(x/104,y/77,772),medium=field(x/29,y/18,615),grain=field(x/8,y/5,873);
    // Broad stepped colour fields, with small breaks only along their edges.
    const relief=broad*.68+medium*.24+grain*.08;
    const noise=relief<.27?-8:relief<.42?-4:relief<.61?0:relief<.75?4:7;
    const fringe=(broad-.5)*155+(medium-.5)*45;
    const toxin=grid?0:Math.min(1,Math.max(0,1.42-((x-4580)/1540)**2-((y-720)/1120)**2+fringe/430));
    const bog=grid?0:Math.min(1,Math.max(0,1.48-((x-5860)/1460)**2-((y-2800)/1100)**2+fringe/510));
    const wet=weight(WATER)+weight(DECK);
    // Sample the water line on both sides of the fragment. On the far
    // shore the grass overhangs a visible cut bank, on the near one it hides it.
    const back=wet>0?Math.max(0,1-distance(i,j-8)):0;
    const shadowed=wet>0?Math.max(0,1-distance(i,j-16)*.6):0;
    const shallows=wet>0?Math.max(0,1-(distance(i,j)-1)*.27+(grain-.5)*.28)**2:0;
    const depth=wet>0?field(x*.029,y*.16,57):0;
    const stream=!grid&&y<2100&&y>1290&&x>1380&&x<2140;

    const den=grid?0:Math.max(0,1-((x-cave[0])/430)**2-((y-cave[1]+50)/285)**2);
    const glade=grid?0:Math.max(0,1-((x-1580)/445)**2-((y-905)/315)**2);
    const gladeSoil=Math.min(1,glade*(1.1+medium*.8));
    const road=weight(PATH)*(.48+.29*medium+.19*grain)*(1-Math.min(1,2*(den+glade)));
    const slope=!grid&&x>west-200 && x<east+200 && y>1400 && y<2590;
    const side=slope?Math.max(0,Math.min(1,(x-west+200)/255,(east+200-x)/255)):0;
    const shelf=slope?side*Math.min(1,(y-1400)/350,Math.max(0,(crest(x)-y+26)/85)):0;
    const shadow=slope?side*Math.max(0,1-Math.abs(y-mountainFoot(x)-21)/107):0;
    const {value,soil:exposed}=profile(i,j);
    const forest=weight(FOREST),terrainLight=(1-wet)*(1-forest)*(1-.6*weight(PATH));
    const purple=Math.max(toxin,den);
    const flecks=grain>.72?8:grain<.24?-6:0;
    const dapple=field((x+y*.43)/118,y/82,986)*.45+medium*.37+grain*.18;
    const light=(dapple-.5)*38+(dapple>.63?9:0);
    const edgeWet=wet+(grain-.5)*.62*(1-wet*.9);
    for(let k=0;k<3;k++){
      const ground=blend(blend(grass[k],marsh[k],bog),poison[k],toxin);
      let color=blend(ground,shade[k],forest*.81);
      color=blend(color,blend(trail[k],[95,84,99][k],purple),road)+noise;
      if(den>0)color=blend(color,[62,56,79][k]+noise,Math.min(1,den*1.42));
      if(glade>0)color=blend(color,[58,94,79][k]+noise+12*grain,gladeSoil);
      if(slope){
        color+=shelf*([21,26,8][k]+medium*14)+noise*shelf*.45;
        color-=shadow*26;
      }
      const earth=blend(blend([112,94,62][k],[80,85,66][k],bog),[90,66,79][k],purple);
      color=blend(color,earth+noise+flecks,exposed*terrainLight*.76);
      color+=value*terrainLight*(k===2 ? .62 : 1);
      color+=light*[.93,.85,.32][k]+(grain-.5)*8;
      if(wet>.02){
        const base=stream?[30,111,105][k]:blend(water[k],[38,79,72][k],bog);
        const lake=blend(base,bank[k],shallows*.49+broad*.19)+noise*.85+(depth-.5)*16;
        if(edgeWet<.27)color+=6;
        else if(edgeWet<.5)color=blend(color,[65,82,52][k],.65)+(back?22:-8);
        else color=blend(lake-shadow*23-shadowed*16+(edgeWet<.81?13:0),
          [37,57,53][k]+(grain-.5)*29+(edgeWet>.92?-6:2),back);
      }
      const z=(j*span+i)*4+k;
      d[z]=d[z+4]=d[z+span*4]=d[z+span*4+4]=color;
    }
    const z=(j*span+i)*4+3;
    d[z]=d[z+4]=d[z+span*4]=d[z+span*4+4]=255;
  }
  soil.putImageData(pixels,0,0);
  // Keep the soil pixel grid, but resolve reeds, silk and paving at PC density.
  const image=surface(span*2,span*2),g=image.getContext('2d');
  g.imageSmoothingEnabled=false;
  g.scale(2,2);
  g.drawImage(base,0,0);
  g.translate(-left,-top);
  if(!grid)drawOldRoad(g,left,top,span,at);
  understory(g,left,top,span,at,tangentAt);
  if(!grid)drawHabitats(g,left,top,span,at);
  drawBanks(g,left,top,span,at,grid);
  if(grid)return image;
  // Litter settles beneath the canopy, thinning towards the combat lane.
  if(left<2050 && left+span>1100 && top<1210 && top+span>690){
    const leaf=randomFrom(51102);
    for(let i=0;i<1350;i++){
      const a=leaf()*Math.PI*2,r=.64+leaf()*.47;
      const x=1580+Math.cos(a)*r*372,y=865+Math.sin(a)*r*231;
      const length=2+leaf()*5,dy=leaf()*6-3;
      const color=['#60af91','#498f84','#90c99d','#acf1d1','#426552'][i%5];
      if(x<left-8||x>left+span+8||y<top-8||y>top+span+8||y<698)continue;
      ellipse(g,'#212f3066',x,y+1,length*.61,1.6);
      polygon(g,color+'a1',[[x-length*.5,y],[x,y-1+dy*.5],[x+length*.5,y+dy],[x,y+1+dy*.5]]);
    }
  }
  return image;
}

// Both the worker and the synchronous fallback use the same projected tile.
// On the flat shelf, move the entire tile without resampling a single pixel.
const onShelf=(x,y)=>y>=540&&x+span<=3020&&y+span<=(x+span<=2220?1810:1600);
export function paintTile(x,y,surface=canvas){
  const raw=paintPlanTile(x,y,surface,elevation.tangentAt);
  if(x>=3720||y>=2420||onShelf(x,y))return raw;
  return projectGroundTile(raw,x,y,span,surface,elevation);
}

// Adjacent projected images overlap by the full rise. Draw that overlap
// using identical source and device row counts in both images. Rounding
// only the outside of each image would rescale its internal alpha edge
// independently of the next one, exposing a row of sky at some zooms.
export function drawGroundTile(g,image,x,y,snap){
  const left=snap(x),width=snap(x+span)-left;
  const size=image.width,overlap=image.height-size;
  if(!overlap){
    const start=y-(onShelf(x,y)?rise:0);
    g.drawImage(image,left,snap(start),width,snap(start+span)-snap(start));
    return;
  }
  const a=snap(y-rise),b=snap(y),c=snap(y+span-rise),d=snap(y+span);
  g.drawImage(image,0,0,size,overlap,left,a,width,b-a);
  g.drawImage(image,0,overlap,size,size-overlap,left,b,width,c-b);
  g.drawImage(image,0,size,size,overlap,left,c,width,d-c);
}

// The tile worker calls paintCourt to pre-render large static scenery.
export function paintCourt(x,y,w,h,surface=canvas){
  return paintCliff(x,y,w,h,surface,elevation.surfaceHeightAt);
}
export function createGround(){
  const cliff=cliffBounds(rise);
  const tiles=createDungeonTiles('van-moc',span,paintTile,42,[cliff]);
  function draw(g,{x,y,width,height}){
    // The view translation is an integer number of device pixels. Round
    // shared boundaries, not widths, so the alpha tiles meet at every zoom.
    const scale=g.getTransform().a,snap=v=>Math.round(v*scale)/scale;
    tiles(g,x,y,width,height,(ctx,image,u,v)=>drawGroundTile(ctx,image,u,v,snap));
  }
  draw.cliff=()=>tiles.court(...cliff,paintCourt);
  draw.dispose=tiles.dispose;
  return draw;
}
export function overview(){
  const map=canvas(cols,rows),g=map.getContext('2d'),{grid}=landscape();
  const key=['#142f30','#447754','#c3a664','#288699','#f5c783'];
  for(let i=0;i<grid.length;i++){
    g.fillStyle=key[grid[i]];g.fillRect(i%cols,Math.floor(i/cols),1,1);
  }
  return map;
}
