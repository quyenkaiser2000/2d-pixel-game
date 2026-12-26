import {ellipse,pixel,polygon} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';
import {cell,cols,forest,forge,inArena,landscape,lock,onCourt,pool,tomb,valley} from './layout.js';
import {heightAt} from './elevation.js';

// Root, underside, leaf, ridge, tip, flower and pollen. Use the same
// colours for the wind-blown stems as for the low, sheltered growth.
const heath=['#122c2b','#1c463c','#357054','#669460','#aac279','#d28160','#ffe8ad'];
const jade=['#0f2c31','#17443e','#206854','#479879','#97cea0','#8ed3bd','#fff4bc'];
const spray=['#0c2b35','#154352','#23696b','#4f9a91','#9bdab2','#a6dafe','#fffadd'];
const silver=['#22233d','#323659','#555882','#8785a9','#b2bdcd','#bf96d9','#fff7d3'];
const straw=['#392836','#59413d','#836046','#b18c60','#d3ae72','#ce5640','#fdb471'];
const cinder=['#261e2c','#422730','#693832','#995239','#cb8248','#e77539','#ffcf74'];
const steel=['#142535','#203a4b','#36566c','#64889a','#9bbcbf','#80c7d8','#d0faee'];

export function meadowColors(x,y){
  const edge=.84+.31*field(x/103,y/83,923);
  const near=(cx,cy,w,h)=>((x-cx)/w)**2+((y-cy)/h)**2<edge;
  if(near(valley[1],valley[2],1030,669))return straw;
  if(near(forge[1],forge[2]-34,755,568))return cinder;
  if(near(forest[1],forest[2],1220,751))return jade;
  if(near(tomb[1],tomb[2],890,961))return silver;
  if(near(pool.x,pool.y,1070,707))return spray;
  return near(lock[1],lock[2],1370,1210)?steel:heath;
}

// Alternating blades catch light along a single bevel like a sword's fuller.
// Lower, folded blades hide the feet of their taller neighbours.
function blades(g,x,y,h,c,rand){
  const lean=(rand()-.5)*h*.86;
  const count=5+Math.floor(rand()*4);
  for(let i=0;i<count;i++){
    const s=(i%2?1:-1)*(i+rand())/count;
    const u=x+s*4,v=y-2+i*.43;
    const length=h*(.62+rand()*.44);
    const tip=[u+s*length*1.1+lean,v-length*(1-.85*s*s)];
    const a=u+(tip[0]-u)*.43,b=v+(tip[1]-v)*.68-length*.13;
    const base=[u,v],w=1+rand()*1.35;
    polygon(g,c[i%3?1:0],[[u-1,v],[a-w,b],tip,[a+w,b+1],[u+1,v]]);
    polygon(g,c[i%3?2:3],[base,[a-w,b],tip,[a,b+1]]);
    if(i%3===1)pixel(g,a-1,b-1,1,2,c[4]);
  }
}

// Pairs of tapering leaflets along each arched frond. Reserve these wider
// silhouettes for banks of moss, with their own foreshortened front row.
function fern(g,x,y,h,c,rand){
  const sign=rand()<.5?-1:1;
  for(let i=0;i<3;i++){
    const dir=i%2?-sign:sign;
    const wide=h*(.53+.35*i+rand()*.34);
    const high=h*(1-.28*i)*(.7+.38*rand());
    let u=x,v=y-2+i;
    for(let j=1;j<=5;j++){
      const t=j*.2,a=x+dir*wide*t*t,b=y-2+i-high*t*(1.8-t);
      const w=(1.14-t*.69)*h*.32;
      polygon(g,c[1],[[u-1,v+1],[a,b-1],[u+1,v]]);
      polygon(g,c[2],[[u,v],[u-dir*w,v-w*.87],[a,b]]);
      polygon(g,c[j===3?4:3],[[u,v],[a,b],[a+dir*w,b-w*.58]]);
      u=a;v=b;
    }
  }
}

function inflorescence(g,x,y,h,c,rand){
  const dx=(rand()-.5)*12;
  const a=x+dx,b=y-h;
  polygon(g,c[3],[[x-1,y],[a,b],[x+1,y]]);
  if(c===straw||c===cinder){
    for(let i=0;i<4;i++){
      const u=a+dx*i*.12,v=b-i*2;
      pixel(g,u-2,v,4-i*.6,2,c[i%2?4:3]);
      pixel(g,u-1,v,1,1,c[6]);
    }
    return;
  }
  pixel(g,a-3,b,7,3,c[1]);
  pixel(g,a-1,b-3,3,6,c[5]);
  pixel(g,a-3,b-1,7,2,c[5]);
  pixel(g,a-1,b-1,2,2,c[6]);
}

function lichen(g,x,y,c,rand){
  for(let i=0;i<12;i++){
    const u=x+(rand()-.5)*28,v=y+(rand()-.5)*11,w=1+rand()*4;
    pixel(g,u,v,w+1,2,c[0]+'88');
    pixel(g,u,v-1,w,1,i%5?c[2]:c[3]);
  }
}

// Test each displaced root in plan space, then project it separately.
// Neighbouring raster tiles make identical choices, even on a steep slope.
export function paintPatch(g,x,y,rand,edge=false){
  const {margin,road,shore,solid}=landscape();
  const c=meadowColors(x,y);
  const dry=c===straw||c===cinder;
  const wind=field(x/137,y/91,166)-.5;
  const moss=field(x/84+wind,y/55,501);
  const bank=field(x/148,y/93,85)*.46+moss*.54;
  if(!edge&&bank<(dry?.48:.39))return;
  const count=edge?1:bank>.67?3:bank>.53?2:1;
  for(let i=0;i<count;i++){
    const u=i?x+(i===1?-1:1)*(rand()*18+10):x;
    const v=i?y+rand()*9+2:y;
    const k=Math.round(v/cell)*cols+Math.round(u/cell);
    if(solid[k]||margin[k]<14||road[k]<82||shore[k]>-26||inArena(u,v)||onCourt(u,v,40))continue;
    const foot=v-heightAt(u,v);
    if(!i)lichen(g,u,foot,c,rand);
    if(edge&&bank<.39||rand()<(dry?.35:.15))continue;
    const h=(edge?7:i?8:12)*(rand()*.64+.61)*(dry?.82:1);
    ellipse(g,'#08162580',u+1,foot+1,h*.94,h*.27);
    if(!edge&&!dry&&!i&&moss>.56&&rand()<.58)fern(g,u,foot,h,c,rand);
    else blades(g,u,foot,h,c,rand);
    if(!edge&&bank>.57&&rand()<(dry?.39:.24)){
      inflorescence(g,u,foot,h*1.22,c,rand);
      if(!dry&&rand()<.42)inflorescence(g,u+4,foot+1,h*.88,c,rand);
    }
  }
}
