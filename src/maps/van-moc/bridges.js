import {clamp,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {beveled,diamond,outline,wash} from '../tong-mon/inlay-art.js';
import {stoneCourse,jewel,mirrored} from '../tong-mon/seal-stone-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {bridges} from './layout.js';

const ink='#17272d',gold='#dbaf67',glint='#ffe0a0';
const limestone=['#55665a','#80907c','#3a514e','#98a589','#d2d5a5'];
const jade=['#25534c','#477968','#1b393b','#508379','#8bc2a0'];
const brass=['#92623d','#d49e5e','#5b4131','#d5a561','#ffe3a6'];
const line=(g,points,color,width=1)=>outline(g,points,color,width,false);

// The cheeks carry the stringers down to the riverbed. Set each pier
// directly under a rail post, including the central support of long spans.
function undercroft(g,posts,rand){
  const end=posts.at(-1),piers=posts.length===3?[-end,end]:[-end,0,end];
  for(let i=1;i<piers.length;i++){
    const left=piers[i-1],right=piers[i];
    const edge=Array.from({length:25},(_,k)=>{
      const f=k/24;
      return [left+f*(right-left),34-19*Math.pow(Math.sin(Math.PI*f),.55)];
    });
    polygon(g,'#0d262c9e',[[left,0],[right,0],...[...edge].reverse().map(([x,y])=>[x+5,y+8])]);
    polygon(g,'#452f2a',[[left,0],[right,0],...[...edge].reverse()]);
    line(g,edge,ink,4);
    line(g,edge.map(([x,y])=>[x,y-2]),'#916646',3);
    line(g,edge.map(([x,y])=>[x,y-4]),'#be8652');
    for(const s of [-1,1]){
      const x=s<0?left:right;
      line(g,[[x,30],[x-s*32,8]],ink,7);
      line(g,[[x,29],[x-s*32,7]],'#8a513b',4);
    }
  }
  for(const x of piers){
    g.save();g.translate(x,0);
    wash(g,4,32,44,11,'#092328cc');
    stoneCourse(g,0,16,11,5,-30,-23,limestone);
    stoneCourse(g,0,13,9,4,-24,-9,jade);
    stoneCourse(g,0,17,11,5,-11,-6,limestone);
    jewel(g,0,20,3,4,'#8fdd9c');
    g.restore();
  }
  for(const [y,h,color] of [[0,14,ink],[4,7,'#764531'],[5,1,'#b47441'],[9,1,'#995c38'],[12,1,'#ab8850']])
    pixel(g,-end-6,y,end*2+12,h,color);
  for(const x of posts){
    pixel(g,x-6,0,12,14,ink);
    pixel(g,x-4,0,8,13,'#36514a');
    for(const u of [x-4,x+3])pixel(g,u,3,1,10,gold);
    ellipse(g,glint,x,9,1.4,1);
  }
  // Moss collects in damp joints. Keep it off the walked surface.
  for(let i=0;i<posts.length+2;i++){
    const x=(rand()-.5)*(end*2-22);
    for(let j=0;j<9;j++){
      const u=x+rand()*24-12,v=4+rand()*5;
      ellipse(g,'#142e2a',u,v+1,4,2.5);
      ellipse(g,j%2?'#376341':'#52834e',u,v,4,2);
      pixel(g,u-2,v-2,3,1,'#a5b861');
      if(rand()>.26)continue;
      const length=9+rand()*17;
      for(let k=1;k<length;k+=3){
        const a=u+Math.sin(k*.26)*2,b=v+k,s=rand()>.5?1:-1;
        line(g,[[a,b-3],[a,b+2],[a+4*s,b+4]],'#14392b',2);
        polygon(g,k%2?'#579254':'#407c4b',[[a,b],[a+4*s,b],[a+6*s,b+4],[a+s,b+3]]);
        pixel(g,a+2*s,b,2,1,'#a4ba68');
      }
    }
  }
}

// The flat crown coincides with the walk mesh. Each threshold steps down
// to a staggered apron of shrinking worn stones at the edge of the trail.
function flagstones(g,edge,r,rand){
  const colors=['#7c8872','#8e9178','#8e9c81','#809182'];
  for(let i=0;i<4;i++){
    const x=edge+i*13;
    // Match the 37-unit half-width of the old road at the outer course.
    const extent=r-(r-37)*i/3;
    for(let a=-extent;a<extent;){
      const b=Math.min(extent,a+17+Math.floor(rand()*13));
      if(b-a<5)break;
      const w=6.5-Math.max(0,i-1)*rand()*2,y=(a+b)/2;
      if(i<3||rand()>.42){
        const shape=beveled(x,y,w,(b-a)/2,1.7);
        polygon(g,'#192e2d99',shape.map(([u,v])=>[u+1,v+3]));
        polygon(g,colors[Math.floor(rand()*4)],shape);
        outline(g,shape,'#405246',1);
        line(g,shape.slice(0,3),'#d4c998ab');
        line(g,shape.slice(3,6),'#586b5d');
        for(let j=0;j<7;j++)pixel(g,x+rand()*7-4,a+2+rand()*(b-a-4),1+rand()*3,1,j%2?'#394f4d5c':'#e6dba961');
        if(a===-extent||b===extent){
          const lip=a===-extent?a:b;
          for(let j=0;j<6;j++){
            const u=x-6+rand()*12,v=lip+rand()*6-3;
            ellipse(g,'#263f38',u,v+1,3,1.5);
            ellipse(g,j%2?'#64854e':'#496141',u,v,2.5,1.5);
            pixel(g,u-1,v-1,2,1,'#a2ac60');
          }
        }
      }
      a=b;
    }
  }
}

function decking(g,posts,r,rand){
  const end=posts.at(-1),count=Math.round(end*2/15),pitch=end*2/count;
  const boards=['#986440','#a8744a','#946043','#a06d46','#996b49'];
  pixel(g,-end,-r,end*2,r*2,'#422e27');
  for(let n=0;n<count;n++){
    const x=-end+n*pitch;
    const face=beveled(x+pitch/2,0,pitch/2-.55,r-1,1.6);
    polygon(g,boards[Math.floor(rand()*boards.length)],face);
    line(g,[face[6],face[7],face[0]],'#d19c63');
    line(g,face.slice(2,5),'#66412f',1.3);
    const knot=rand()>.63;
    const y=(rand()-.5)*r;
    for(let k=0;k<24;k++){
      const a=x+2+rand()*(pitch-4),b=(2*r-26)*rand()-r+3;
      const bend=knot&&Math.abs(b-y)<14?Math.sign(a-x-pitch/2)*1.4:0;
      line(g,[[a,b],[a+bend,b+rand()*7],[a+rand()-.5,b+8+rand()*13]],k%3?'#482e2c35':'#fdd8914a',.7);
    }
    if(knot){
      ellipse(g,'#e5bb7b62',x+pitch*.5,y+1,1.9,4.7);
      ellipse(g,'#603a2fa8',x+pitch*.5,y,1.5,4);
    }
    for(const s of [-1,1]){
      const u=x+pitch/2,v=s*(r-14);
      ellipse(g,'#563d30',u,v,1.8,1.35);
      ellipse(g,'#d6a566',u-.35,v-.3,1,.65);
    }
  }
  for(const s of [-1,1]){
    const y=s*(r-5);
    pixel(g,-end,y-5,end*2,10,ink);
    pixel(g,-end,y-3,end*2,6,'#34534a');
    for(const v of [-3,2])pixel(g,-end,y+v,end*2,1,gold);
    // Bronze shoes lock the last boards into the abutment.
    const x=s*end;
    pixel(g,x-5,-r,10,r*2,ink);
    pixel(g,x-3,-r,6,r*2,'#4e7663');
    for(const u of [-3,2])pixel(g,x+u,-r,1,r*2,gold);
    for(const v of [-r+18,0,r-18])jewel(g,x,v,3,5,'#95dfa7');
  }
  pixel(g,-end,-r+11,end*2,5,'#1a242954');
  for(const x of posts){
    polygon(g,'#19252967',[[x-7,-r],[x+7,-r],[x+20,-r+24],[x+11,-r+24]]);
    wash(g,x,-r+4,29,16,'#14232699');
  }
}

function lotus(g){
  mirrored(g,()=>{
    const sepals=[[0,-31],[8,-34],[14,-43],[8,-41],[3,-39]];
    polygon(g,'#287662',sepals);
    outline(g,sepals,ink,2.5);
    outline(g,sepals,'#c69550');
    line(g,[[3,-34],[8,-37],[11,-41]],'#82cd8d',1.3);
  });
  const bud=[[0,-53],[5,-44],[6,-39],[3,-34],[0,-33],[-3,-34],[-6,-39],[-5,-44]];
  polygon(g,'#34c6a8',bud);
  outline(g,bud,ink,3);
  outline(g,bud,gold,1.3);
  polygon(g,'#a2fcd4',[[0,-51],[-5,-40],[0,-36]]);
  diamond(g,0,-41,2.5,6.5,'#ffffd3');
  stoneCourse(g,0,5,4,2,31,33,brass);
}

function balustrade(g,posts){
  for(let i=1;i<posts.length;i++){
    const a=posts[i-1],b=posts[i],w=b-a;
    // Gentle swept rails with a carved leaf between the two open spandrels.
    const lip=Array.from({length:15},(_,k)=>[a+w*k/14,-24+3*Math.sin(k*Math.PI/14)]);
    line(g,lip,ink,8);
    line(g,lip,'#965439',5);
    line(g,lip.map(([x,y])=>[x,y-1.5]),gold,1.5);
    pixel(g,a,-10,w,8,ink);
    pixel(g,a,-9,w,5,'#2b6257');
    pixel(g,a,-9,w,1,'#88ac79');
    g.save();g.translate((a+b)/2,0);
    mirrored(g,()=>{
      const brace=[[w/2-5,-20],[w*.34,-13],[w*.22,-11],[10,-14],[5,-14]];
      line(g,brace,ink,4.8);
      line(g,brace,'#b98548',2.4);
      line(g,brace.slice(0,3),glint,.8);
    });
    jewel(g,0,-13,5.1,6.3,'#84e6b8');
    g.restore();
  }
  for(const x of posts){
    g.save();g.translate(x,0);
    const lamp=Math.abs(x)===posts.at(-1);
    stoneCourse(g,0,11,9,4,-2,2,limestone);
    stoneCourse(g,0,9,8,3,2,6,jade);
    stoneCourse(g,0,6,6,3,6,23,jade);
    jewel(g,0,-11.5,2.2,3.7,'#9cd9ab');
    stoneCourse(g,0,7,6,3,22,25,brass);
    stoneCourse(g,0,9,8,4,25,29,jade);
    if(lamp)lotus(g);
    else stoneCourse(g,0,5,4,2,29,31,limestone);
    g.restore();
  }
}

// Generate in world units. Longer crossings gain additional bays and
// planks without stretching the post caps, lamps or support arches.
const spans=bridges.map(([x,y,w,h])=>{
  const end=w/2-10,r=h/2,bays=w<250?2:w>400?6:4;
  const posts=Array.from({length:bays+1},(_,i)=>Math.round(2*i*end/bays-end));
  const deck=smallSprite(w+104,r+64,r+62,g=>{
    const rand=randomFrom(x*51+y);
    g.lineJoin='round';
    wash(g,4,24,end+56,r+79,'#072426c7');
    g.save();g.translate(0,r);undercroft(g,posts,rand);g.restore();
    mirrored(g,()=>flagstones(g,end+6,r,rand));
    decking(g,posts,r,rand);
    g.translate(0,-r);
    balustrade(g,posts);
  },{density:2});
  const rail=smallSprite(w+8,58,12,g=>{
    g.lineJoin='round';
    balustrade(g,posts);
  },{density:2});
  return {x,y,end,r,deck,rail};
});

const glow=smallSprite(94,83,24,g=>{
  wash(g,0,-41,40,40,'#50ffc653');
  wash(g,0,-41,14,17,'#ccffa58f');
  wash(g,0,1,46,20,'#7bffb131');
},{density:1});

function visible({x,y,r,end},b){
  return x+end+62>b.x&&x-end-62<b.x+b.width&&y+r+62>b.y&&y-r-85<b.y+b.height;
}

function lights(g,{x,end},y,t,reduced){
  if(!graphics.light)return;
  for(const s of [-1,1]){
    g.save();
    if(!reduced)g.globalAlpha*=.84+.09*Math.cos(t*1.78+s)+.07*Math.sin(t*2.3+s*y);
    glow(g,x+s*end,y);
    g.restore();
  }
}

export function drawBridges(g,bounds,t,reduced,heightAt){
  for(const span of spans){
    if(!visible(span,bounds))continue;
    const {x,y,r,deck}=span;
    const level=y-(heightAt?.(x,y)??0);
    deck(g,x,level);
    lights(g,span,level-r,t,reduced);
  }
}

export function frontRails(g,hero,bounds,t,reduced,heightAt){
  for(const span of spans){
    if(!visible(span,bounds))continue;
    const {x,y,r,end,rail}=span;
    const dx=Math.max(0,Math.abs(hero.x-x)-end-10);
    const dy=hero.y-y-r;
    const distance=Math.hypot(dx,Math.max(0,-dy-14,dy-46));
    g.save();
    g.globalAlpha*=.34+.66*clamp(distance/26,0,1);
    const level=y-(heightAt?.(x,y)??0);
    rail(g,x,level+r);
    lights(g,span,level+r,t,reduced);
    g.restore();
  }
}
