import {ellipse, polygon, randomFrom} from '../engine/pixels.js';
import {graphics} from '../engine/graphics.js';
import {beveled,diamond,outline,wash} from './tong-mon/inlay-art.js';
import {smallSprite} from './tong-mon/static-sprite.js';
import {slab} from './tong-mon/architecture-materials.js';

const stone={edge:'#213044',dark:'#374760',face:'#546c80',light:'#95b4c3',trim:'#d7eaff'};
const ink='#222335',gold='#d5a964',snow='#f0fcff';
const line=(g,points,color,width)=>outline(g,points,color,width,false);
const project=(x,d,z)=>[x,d*.52-z];

function lantern(g,x,y,winter) {
  g.save();
  g.translate(x,y);
  polygon(g,ink,beveled(0,-3,3.55,4.25,.93));
  polygon(g,'#fb883c',beveled(0,-3,2.94,3.33,.64));
  polygon(g,'#ffdb7c',beveled(-.5,-3,2.09,3,.64));
  for(const side of [-1,1]) line(g,[[side*1.91,-6],[side*1.91,0]],'#782e28',.51);
  diamond(g,-.15,-3.1,1.4,2.7,'#fffada');
  // Low hipped cap. The projecting corners on the near eave sit below
  // the back slope, leaving a visible strip of tile under the snow.
  polygon(g,ink,[[-5,-7.7],[-2.4,-10],[0,-12],[2.4,-10],[5,-7.7],[4,-5.7],[-4,-5.7]]);
  polygon(g,'#40617b',[[-4.6,-7.7],[0,-11],[4.6,-7.7],[2,-7],[-2,-7]]);
  polygon(g,winter?'#b9d9e9':'#48776f',[[-4,-8],[0,-11.3],[4.2,-8.3],[1.3,-8.6],[.3,-8],[-1,-8.5]]);
  line(g,[[-3.5,-8.6],[0,-11],[2.3,-9.5]],winter?snow:gold,.85);
  line(g,[[-4.6,-7],[-2,-6.36],[2,-6.36],[4.6,-7]],gold,.69);
  diamond(g,0,-11.27,1,1.7,'#705049');
  diamond(g,-.13,-11.49,.6,1.03,gold);
  g.restore();
}

function lamplight(g,x,y,rx,ry) {
  g.save();
  g.translate(x,y);
  g.scale(rx,ry);
  const light=g.createRadialGradient(0,0,0,0,0,1);
  light.addColorStop(0,'#ffda839e');
  light.addColorStop(.36,'#ffad4b55');
  light.addColorStop(1,'#ffad4b00');
  g.fillStyle=light;
  g.fillRect(-1,-1,2,2);
  g.restore();
}

function span(g,a,b,height,sag,winter) {
  // Both bindings are fixed to the actual top of their supporting post.
  const curve=Array.from({length:17},(_,i)=>{
    const t=i/16;
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-height+sag*t*(1-t)*4];
  });
  line(g,curve,ink,2.15);
  line(g,curve,'#91654b',1.24);
  line(g,curve.map(([x,y])=>[x,y-.37]),'#edc380',.58);
  for(let i=2;i<16;i+=3) {
    const [x,y]=curve[i];
    line(g,[[x-.21,y-.75],[x+.24,y+.49]],'#704137',.48);
  }
  if(winter && sag>1.5) line(g,curve.slice(4,11).map(([x,y])=>[x,y-.93]),snow,.84);
}

function rail(g,end,heightAt,back,winter) {
  const posts=[-end,-18,0,18,end].map(x=>[x,-heightAt(x)]);
  const high=back?11:8;
  for(let i=1;i<posts.length;i++) {
    span(g,posts[i-1],posts[i],high,2.06,winter);
    if(back) span(g,posts[i-1],posts[i],high-4,.95,winter);
  }
  for(const [x,y] of posts) {
    const anchor=Math.abs(x)===end;
    const r=anchor?2.3:1.47;
    const top=y-high-1;
    g.fillStyle=ink;
    g.fillRect(x-r,top,2*r,y-top+1);
    g.fillStyle='#834832';
    g.fillRect(x-r+.44,top,1.27*r,y-top);
    line(g,[[x-r*.58,top],[x-r*.58,y-.67]],'#cb8556',.6);
    for(const h of [top+1,y-1.2]) {
      line(g,[[x-r,h],[x+r,h]],ink,1.95);
      line(g,[[x-r,h-.24],[x+r-.41,h-.24]],gold,.8);
    }
    if(anchor) {
      g.save();
      g.translate(x,y);
      slab(g,project,-4,4,-4,5,-.5,2.7,stone,1.5);
      polygon(g,ink,[[-3.3,-2.25],[-2.3,-3.4],[2.3,-3.4],[3.3,-2.25],[2,-1.23],[-2,-1.23]]);
      line(g,[[-3,-2.1],[-2,-1.34],[2,-1.34],[3,-2.1]],gold,.63);
      if(winter)polygon(g,'#edfbff',[[-4,-2.45],[-3.8,-3.7],[-2.3,-4.5],[-2.6,-3.2],[-3.25,-2.28],[-3.3,-1.17]]);
      diamond(g,0,1.13,1.43,1.37,gold);
      diamond(g,0,1.13,.74,.82,ink);
      g.restore();
    }
    if(anchor && back) lantern(g,x,top,winter);
    else {
      ellipse(g,ink,x,top,r+.86,1.51);
      ellipse(g,winter?'#95b6ca':'#497370',x,top-.76,r+.67,1.05);
      ellipse(g,winter?snow:gold,x-.27,top-1.21,r+.28,.8);
    }
  }
}

// Local (x, depth) coordinates. Every board, longitudinal beam and railing
// uses the same two ramps as the player's feet, including the slope breaks.
export function createSnowBridge(half,width,heightAt,winter=true,raster) {
  const end=half-4;
  const at=(x,y)=>[x,y-heightAt(x)];
  const deck=smallSprite(half*2+26,23,27,g=>{
    const rng=randomFrom(5211);
    wash(g,4,6,half+6,19,'#11223adb');
    for(const side of [-1,1]) {
      g.save();
      g.translate(side*(half-7),width);
      slab(g,project,-8,8,-11,6,-6,-1,stone,2);
      slab(g,project,-8.5,8.5,-12,6,-1,1,stone,2);
      diamond(g,0,5.73,2.76,2.25,ink);
      diamond(g,0,5.73,1.83,1.53,gold);
      diamond(g,0,5.73,1.1,.9,'#397586');
      g.restore();
      const brace=[[side*32,width+3],[side*13,width-5.5]];
      line(g,brace,ink,4.9);
      line(g,brace,'#855343',3);
      line(g,brace,'#bf8156',.75);
      ellipse(g,ink,side*30,width+2.1,1.24,1.25);
      ellipse(g,gold,side*30,width+1.97,.67,.65);
    }
    const edge=y=>[-half,-half+12,half-12,half].map(x=>at(x,y));
    polygon(g,ink,[...edge(-width),...edge(width+4.6).reverse()]);
    line(g,edge(width+2),'#734435',2.7);
    line(g,edge(width+1),'#cf9360',.85);
    // Staggered icicles hang beneath the sheltered joist instead of
    // crossing the walkable surface.
    if(winter)for(const x of [-24,-21,-16,-4,-2,8,15,20,23]) {
      const [,y]=at(x,width+4.1),h=1.5+rng()*4;
      polygon(g,'#89b7ce',[[x-1,y],[x+1,y],[x+.14,y+h]]);
      line(g,[[x-.58,y],[x,y+h*.73]],snow,.63);
    }
    for(let x=-half;x<half;x+=4) {
      polygon(g,['#a67553','#99674b','#ac7c56','#956247'][Math.floor(rng()*4)],
        [at(x,-width),at(x+4,-width),at(x+4,width),at(x,width)]);
      line(g,[at(x,-width),at(x,width)],'#422e32',.85);
      line(g,[at(x+.64,-width),at(x+.64,width)],'#d2a275',.6);
      for(let k=0;k<4;k++) {
        const u=x+1+rng()*2.5,v=-width+2+rng()*10;
        line(g,[at(u,v),at(u+.19,v+1+rng()*4)],k%2?'#efc99784':'#60342e82',.4);
      }
      for(const side of [-1,1]) {
        const [u,v]=at(x+2,side*(width-2.2));
        ellipse(g,ink,u,v,.6,.47);
        if(winter && rng()<.75) {
          const lip=side*width;
          polygon(g,'#d9eff7dc',[at(x,lip),at(x+4,lip),at(x+3,lip-side*rng()*3.5),at(x+.8,lip-side)]);
        }
      }
    }
    for(const side of [-1,1]) {
      line(g,edge(side*width),ink,1.78);
      line(g,edge(side*width-.4),winter&&side<0?snow:'#dea774',.86);
      if(winter)for(const x of [-half+11,-17,0,17,half-11]) {
        const [u,v]=at(x,side*width);
        line(g,[[u-1.7,v-.92],[u+1.7,v-.92]],snow,.86);
      }
      if(!winter)continue;
      const drift=[[0,-width],[4,-width],[6,-width+3],[4,-3],[1,-2],[3,2],
        [4,4],[6,width],[0,width],[-2,4],[-1,1],[-2,-4]];
      polygon(g,'#e8f7fae0',drift.map(([dx,dy])=>dx<0?[side*(half-dx),dy]:at(side*(half-dx),dy)));
      for(let i=0;i<12;i++) {
        const [x,y]=at(side*(half-rng()*7),rng()*14-7);
        ellipse(g,'#f8fcfaab',x,y,.38+rng()*.66,.45);
      }
    }
  },raster);
  const rails=[false,true].map(back=>smallSprite(half*2+24,35,9,g=>rail(g,end,heightAt,back,winter),raster));
  const glow=smallSprite(half*2+38,39,11,g=>{
    for(const x of [-end,end]) {
      lamplight(g,x,-heightAt(x)-15,15,15);
      lamplight(g,x,-heightAt(x)+1,18,9);
    }
  });
  function drawRail(g,x,y,back,time=0) {
    rails[back?1:0](g,x,y);
    if(back && graphics.light) {
      g.save();
      g.globalAlpha*=.91+.05*Math.sin(time*2.1)+.04*Math.cos(time*4.7);
      glow(g,x,y);
      g.restore();
    }
  }
  return {deck,drawRail};
}
