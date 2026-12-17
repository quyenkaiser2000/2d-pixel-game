import {canvas,clamp} from '../engine/pixels.js';
import {coniferArt} from './snow-conifer.js';

const variants=36;
const levels=8;

// Reuse the snow-covered drawing across the forest. Only trees hit by a
// sword need a bare drawing. The intermediate rasters share a bounded cache.
export function createConifers(render) {
  const models=new Map(),fades=new Map();
  function imageAt(model,loss) {
    const level=Math.round(clamp(loss,0,1)*levels);
    if(!level) return model.full;
    model.bare??=coniferArt(model.seed,false,2);
    if(level===levels) return model.bare;
    const key=model.seed*levels+level;
    if(fades.has(key)) return fades.get(key);
    const {width,height}=model.full;
    const image=canvas(width,height),g=image.getContext('2d');
    g.globalAlpha=1-level/levels;
    g.drawImage(model.full,0,0);
    g.globalCompositeOperation='lighter';
    g.globalAlpha=level/levels;
    g.drawImage(model.bare,0,0);
    if(fades.size>=32) fades.delete(fades.keys().next().value);
    fades.set(key,image);
    return image;
  }

  function plant(tree,roll,neighbors) {
    // Reuse the layout's existing random draw. Additional variation is
    // deterministic so it cannot move obstacles in a headless world.
    let variant=Math.floor(roll*variants);
    for(let i=0;i<variants && neighbors.some(t=>t.variant===variant &&
      Math.abs(t.x-tree.x)<123 && Math.abs(t.y-tree.y)<100);i++) variant=(variant+17)%variants;
    tree.variant=variant;
    tree.mirror=(Math.floor(tree.x*11+tree.y*37)&1)?-1:1;
    if(!render) return;
    if(!models.has(variant)) {
      const seed=variant*113+7;
      models.set(variant,{seed,full:coniferArt(seed,true,2)});
    }
    tree.model=models.get(variant);
  }

  function draw(g,tree,bend=0,loss=0,drawCaps) {
    const {x,y,size,widthScale,mirror,model}=tree;
    const width=86*size*widthScale,height=117*size;
    const image=imageAt(model,loss);
    g.save();
    g.translate(x,y);
    g.transform(mirror,0,-bend,1,0,0);
    g.drawImage(image,-width/2,-height*124/130,width,height);
    if(drawCaps) drawCaps(g,tree,model.full,bend,loss);
    g.restore();
  }
  return {plant,draw};
}
