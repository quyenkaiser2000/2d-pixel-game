import {sculptedSacredTree} from '../tong-mon/sacred-tree-art.js';
import {coniferArt} from '../snow-conifer.js';
import {drawGorge,drawFalls} from './gorge.js';
import {drawCourts,drawFixture} from './courts.js';
import {wash} from '../tong-mon/inlay-art.js';
import {canvasViewport,ellipse} from '../../engine/pixels.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {centeredView} from '../../engine/player-camera.js';
import {forestSprite} from '../tong-mon/forest-art.js';
import {presence} from '../../net/presence.js';
import {mapWidth,mapHeight,spawn,den,canWalk,landscape,zoneAt,markers,gates,WATER} from './layout.js';
import {createGround,overview,frontRails} from './terrain.js';

function barrier(g,gate,t,age){
  const [x,y,w,h]=gate,len=w||h,fade=Math.min(1,age/950);
  g.save();g.translate(x,y);
  g.globalAlpha=1-fade;
  if(h)g.rotate(Math.PI/2);
  const glow=g.createLinearGradient(0,-58,0,0);
  glow.addColorStop(0,'#59ffb100');glow.addColorStop(1,'#52e7afac');
  g.fillStyle=glow;g.fillRect(-len/2,-58,len,58);
  g.fillStyle='#caffd9';g.fillRect(-len/2,-2,len,3);
  for(let i=0;i<len;i+=6){
    const rise=(i*1.37+t*29)%60+fade*(40+i%75);
    g.fillRect(i-len/2,-Math.round(rise),2,5);
  }
  if(h)g.rotate(-Math.PI/2);
  g.font='bold 15px serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#10292c';
  const label=age?'Kết giới đã mở':'Kết giới Cổ Thụ';
  g.strokeText(label,0,-35);g.fillText(label,0,-35);g.restore();
}

function canopyLight(g,{x,y,width,height},t){
  g.save();
  g.translate(x,y);
  const drift=24*Math.sin(t*.21);
  g.save();g.transform(1,0,-.58,1,drift,0);
  for(const [offset,w,alpha] of [[.31,84,.13],[.41,21,.08],[.45,44,.06],[.89,115,.09],[1.01,42,.05]]){
    const u=width*offset;
    const beam=g.createLinearGradient(u-w,0,u+w,0);
    beam.addColorStop(0,'#fff6ba00');beam.addColorStop(.45,'#fff6ba');beam.addColorStop(1,'#fff6ba00');
    g.globalAlpha=alpha;g.fillStyle=beam;g.fillRect(u-w,0,w*2,height);
  }
  g.restore();
  wash(g,width*.22+drift,height*.72,width*.36,height*.13,'#c5eee90b');
  wash(g,width*.84-drift,height*.28,width*.32,height*.1,'#e2f3de0a');
  g.scale(width,height);
  const shade=g.createRadialGradient(.5,.5,.28,.5,.5,.71);
  shade.addColorStop(0,'#09253a00');shade.addColorStop(1,'#081b3055');
  g.fillStyle=shade;g.fillRect(0,0,1,1);g.restore();
}

// Anchor art at the base of the trunk or the contact line of the rock.
// Coordinates of the imported sprites are measured in their 512px source frames.
const feet={rock:443,bamboo:476,tree:460,cap:428,cave:459};
function prepareScenery(props,art){
  const pines=Array.from({length:10},(_,i)=>coniferArt(i*113+7,false,2,false));
  return props.map(p=>{
    const {kind,x,y,size,variant}=p;
    if(kind==='grove')return {...p,...sculptedSacredTree('van-diep',art.vanDiep),footprint:{rx:58,ry:15}};
    if(['pine','jade','fern','magnolia'].includes(kind)){
      const image=pines[variant+(kind==='pine'?5:0)];
      return {...p,image,h:size,w:size*86/117,anchor:size*6/130,footprint:{rx:size*.13,ry:size*.043}};
    }
    if(['sign','lamp','fire'].includes(kind))return p;
    const tree=art[kind]?null:forestSprite(kind,'ancient',7341+variant*37);
    const image=tree?.image??art[kind],h=Math.round(size),w=Math.round(h*image.width/image.height);
    const anchor=tree?h*tree.anchor*tree.density/image.height:h*(1-feet[kind]/512);
    const rx=w*(tree ? .095 : kind==='cave' ? .38 : kind==='tree' ? .32 : .35);
    return {...p,image,w,h,anchor,footprint:{rx,ry:rx*.29}};
  });
}
function contact(g,{x,y,footprint,kind}){
  if(!footprint){
    if(kind!=='sign')ellipse(g,'#12242c7a',x+2,y+1,17,5);
    return;
  }
  const {rx,ry}=footprint;
  if(kind==='grove'){wash(g,x,y-6,rx*1.2,ry*1.7,'#071b26bd');return;}
  wash(g,x+rx*.2,y+ry*.18,rx*1.65,ry*1.8,'#081e29bd');
  ellipse(g,'#13272468',x+rx*.16,y+ry*.24,rx*1.09,ry*.86);
  ellipse(g,'#0e212985',x,y,rx*.9,ry*.62);
}

export function createMap(ctx,art){
  const current=()=>presence.trial()?.id==='van-moc'?presence.trial():null;
  const {at,props:objects}=landscape(),props=prepareScenery(objects,art),ground=createGround();

  let raster;
  function createRenderer({hero},actor,effects,manualZoom=()=>1){
    const zoom=createViewZoom({response:4});
    return (dt,time)=>{
      const reduced=effects.reducedEffects.matches,t=reduced?0:time,view=canvasViewport(ctx);
      const focus=Math.max(0,Math.min(1,(590-Math.min(Math.hypot(hero.x-den[0],hero.y-den[1]),
        Math.hypot(hero.x-1580,hero.y-850)))/340));
      const scale=zoom({scene:.8-.1*focus,user:manualZoom(),dt,reduced,fit:Math.max(view.width/mapWidth,view.height/mapHeight)});
      const width=view.width/scale,height=view.height/scale,density=ctx.canvas.width/width;
      const {cx,cy}=centeredView({x:hero.x,y:hero.y-height*.23*focus},width,height,mapWidth,mapHeight,density);
      const bounds={x:cx,y:cy,width,height};
      ctx.save();ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(cx*density),-Math.round(cy*density));
      ground(ctx,bounds);drawGorge(ctx,bounds,t);drawCourts(ctx,bounds);
      const nearby=[];
      for(const p of props){
        if(p.y<cy-64)continue;
        if(p.y>cy+height+480)break;
        if(p.x+p.size<cx||p.x-p.size>cx+width||p.y-(p.h??p.size)>cy+height)continue;
        nearby.push(p);
        contact(ctx,p);
      }
      for(let x=Math.floor(cx/44)*44;x<cx+width;x+=44)for(let y=Math.floor(cy/23)*23;y<cy+height;y+=23){
        const u=x+Math.round(11*Math.sin(t+x+y)),v=y+Math.round(5*Math.cos(t*.9+x));
        if(at(u,v)===WATER){
          ctx.fillStyle='#a3f6da70';ctx.fillRect(u,v,12,1);ctx.fillRect(u-4,v+3,6,1);
        }
      }
      const data=current();
      if(!data?.open||data.openedAge<950)for(const gate of gates)barrier(ctx,gate,t,data?.openedAge??0);
      actor.drawDashGhosts();
      let drawn=false;
      function player(){actor.drawAfterimages();actor.drawHero();drawn=true;}
      for(const p of nearby){
        const {x,y,kind,image,w,h,anchor}=p;
        if(y>hero.y&&!drawn)player();
        const reach=image?w*.4:kind==='sign'?65:32;
        const covered=y>hero.y&&y-hero.y<(h??96)+20&&Math.abs(x-hero.x)<reach;
        if(covered)ctx.globalAlpha=.4;
        if(p.drawCanopyBody){
          ctx.save();ctx.translate(x,y);
          p.drawCanopyBody(ctx,hero.x-x,hero.y-y,t,reduced);
          ctx.restore();
        }else if(image)ctx.drawImage(image,x-w/2,y-h+anchor,w,h);
        else drawFixture(ctx,p,t,reduced,hero);
        ctx.globalAlpha=1;
        if(kind==='cap'){
          const glow=ctx.createRadialGradient(x,y-h*.55,0,x,y-h*.55,h);
          glow.addColorStop(0,'#6fe5ff59');glow.addColorStop(1,'#9c52f600');
          ctx.fillStyle=glow;ctx.fillRect(x-h,y-h*1.55,h*2,h*2);
        }
      }
      if(!drawn)player();frontRails(ctx,hero);
      if(cx<1640&&cx+width>1430&&cy<2300&&cy+height>2040)
        drawFalls(ctx,t);
      canopyLight(ctx,bounds,t);
      effects.drawCombatMotes();effects.drawPowder();
      if(!reduced)for(let i=0;i<46;i++){
        const x=(i*631+Math.sin(t+i)*22+Math.floor(cx/width)*width);
        const u=cx+((x-cx)%width+width)%width,v=cy+((i*1297-t*9-cy)%height+height)%height;
        ctx.globalAlpha=.55+.42*Math.sin(t*2+i);
        ctx.fillStyle=u>3300&&v<1750?'#cca2fa':'#f7f69d';
        ctx.fillRect(Math.floor(u),Math.floor(v),2,2);
      }
      ctx.restore();
    };
  }
  return {id:'van-moc',title:'Vạn Mộc Bí Cảnh',mapWidth,mapHeight,spawn,zoneAt,
    canWalk:(x,y)=>canWalk(x,y,!!current()?.open),objects,trainingPosts:[],
    minimapMarkers:markers,createOverview:()=>raster??=overview(),createRenderer,
    leavesFootprint:()=>false,emitsDashDust:()=>false,
    environment:{palette:{cloudLight:['#a4e6c6','#efffe6'],cloudShadow:'#244655',cloudMid:'#629895',
      dustShadow:'#37564d',dustLight:'#dcebac'},showsGroundTrace:()=>false,emitsWindDust:()=>false,
      showsWindTrace:()=>false,rippleOrigin:()=>undefined,showsRipple:()=>false}};
}
