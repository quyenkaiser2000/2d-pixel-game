import {polygon} from '../../engine/pixels.js';
import {outline} from './inlay-art.js';

export function paintTextureSample(ctx,image,[x,y,w,h],dx,dy,dw,dh) {
  const {naturalWidth:sw,naturalHeight:sh}=image;
  ctx.drawImage(image,x*sw,y*sh,w*sw,h*sh,dx,dy,dw,dh);
}

export function frontRect(ctx,project,left,right,depth,low,high,color) {
  polygon(ctx,color,[[left,depth,low],[right,depth,low],[right,depth,high],[left,depth,high]]
    .map(point=>project(...point)));
}

export function slab(ctx,project,left,right,back,front,low,high,c,bevel=2) {
  const ring=z=>[[left,back+bevel,z],[left+bevel,back,z],[right-bevel,back,z],[right,back+bevel,z],
    [right,front-bevel,z],[right-bevel,front,z],[left+bevel,front,z],[left,front-bevel,z]]
    .map(point=>project(...point));
  const bottom=ring(low),top=ring(high);
  for(const i of [3,4,5,6,7]) {
    const next=(i+1)%8;
    polygon(ctx,i===5?c.face:c.dark,[top[i],top[next],bottom[next],bottom[i]]);
  }
  polygon(ctx,c.light,top);
  outline(ctx,top.slice(3),c.trim,.65,false);
  outline(ctx,bottom.slice(4,8),c.edge,.85,false);
}

export function column(ctx,project,x,d,z,height,half,wood,foot) {
  slab(ctx,project,x-half-2,x+half+2,d-4,d+3,z,z+4,foot,1.4);
  slab(ctx,project,x-half-1,x+half+1,d-3,d+2,z+4,z+7,foot,1);
  const shaft=[[x-half,d,z+6],[x+half,d,z+6],[x+half*.82,d,z+height-5],
    [x-half*.82,d,z+height-5]].map(p=>project(...p));
  polygon(ctx,wood.edge,shaft);
  polygon(ctx,wood.face,shaft.map(([px,py],i)=>[px+(i===0 || i===3?.75:-1.15),py]));
  outline(ctx,[project(x-half*.59,d,z+7),project(x-half*.51,d,z+height-5)],wood.light,.9,false);
  for(const [low,wide] of [[height-8,half+.65],[height-4,half+1.65]]) {
    slab(ctx,project,x-wide,x+wide,d-2,d+3,z+low,z+low+3,wood,1);
  }
}

export function beam(ctx,project,left,right,d,z,axes,wood) {
  frontRect(ctx,project,left,right,d,z-4,z+7,wood.edge);
  frontRect(ctx,project,left,right,d+1,z+1,z+5,wood.face);
  frontRect(ctx,project,left,right,d+1,z+3.8,z+5,wood.trim);
  for(const x of axes) {
    frontRect(ctx,project,x-5,x+5,d+2,z-1,z+2,wood.dark);
    frontRect(ctx,project,x-3,x+3,d+3,z-4,z,wood.face);
    frontRect(ctx,project,x-2,x+2,d+3,z-1,z,wood.trim);
  }
}

export function lattice(ctx,project,center,d,z,half,height,c) {
  const left=center-half,right=center+half;
  const [paper,paperLight]=c.paper??['#d9ad78','#edcd8d'];
  frontRect(ctx,project,left-2,right+2,d,z-2,z+height+2,c.edge);
  frontRect(ctx,project,left-1,right+1,d+.2,z-1,z+height+1,c.trim);
  frontRect(ctx,project,left,right,d+.4,z,z+height,paper);
  frontRect(ctx,project,left+1,right-1,d+.4,z+3,z+height-2,paperLight);
  for(const x of [center-half*.55,center,center+half*.55])
    frontRect(ctx,project,x-.55,x+.55,d+.5,z,z+height,c.dark);
  for(const y of [z+height*.29,z+height*.63])
    frontRect(ctx,project,left,right,d+.5,y,y+1.3,c.dark);
  frontRect(ctx,project,left,right,d,z-3,z-1,c.light);
}
