import {canvas,clamp,ellipse} from '../../engine/pixels.js';
import {combatSiteProps,combatSites,isInside} from './expedition-layout.js';
import {createAshSite} from './site-ash.js';
import {createBasaltSite} from './site-basalt.js';
import {createSlagSite} from './site-slag.js';

const styles={
  'tro-den':{kind:'ash',create:createAshSite,shadow:'#27262c',cast:.52},
  'cot-bazan':{kind:'column',create:createBasaltSite,shadow:'#20202e',cast:-.58},
  'nham-thach':{kind:'slag',create:createSlagSite,shadow:'#30232a',cast:-.15}
};

const propRasterScale=2;
const stoneGrain={
  ash:{along:14,cross:4,tilt:.32,roughness:1.15,mineral:[.96,.98,1.06]},
  column:{along:29,cross:3,tilt:.11,roughness:.9,mineral:[.87,.97,1.14]},
  slag:{along:24,cross:4,tilt:.24,roughness:1.20,mineral:[1.13,1.00,.90]}
};

const visible=(a,b)=>a.x+a.width>b.x && a.x<b.x+b.width && a.y+a.height>b.y && a.y<b.y+b.height;

function archivePatchBounds({x,y,rx,archiveHeight}) {
  return {x:x-rx-21,y:y-archiveHeight-18,width:rx*2+73,height:archiveHeight+46};
}

function patchSource(target,prop,site,props) {
  const angle=Math.atan2(site.center[1]-prop.y,site.center[0]-prop.x);
  const obstacles=props.map(archivePatchBounds);
  for (const distance of [86,115,142,173]) {
    for (const offset of [0,-.46,.46,-.92,.92]) {
      const source={...target,x:target.x+Math.round(Math.cos(angle+offset)*distance),
        y:target.y+Math.round(Math.sin(angle+offset)*distance)};
      const top=source.y+8, bottom=source.y+source.height-8;
      const left=source.x+8, right=source.x+source.width-8;
      if ([[left,top],[right,top],[left,bottom],[right,bottom]]
          .every(([x,y])=>isInside(x,y,site.polygon)) && !obstacles.some(other=>visible(other,source))) return source;
    }
  }
  return {...target,x:site.center[0]-Math.floor(target.width/2),y:site.center[1]-Math.floor(target.height/2)};
}

function feather(value,inner) {
  const t=clamp((1-value)/(1-inner),0,1);
  return t*t*(3-2*t);
}

// Reuse nearby terrain grain to remove the old props and shadows from the flat background.
function patchArchive(source,prop,site,props) {
  const target=archivePatchBounds(prop);
  const sample=patchSource(target,prop,site,props);
  const {x,y,width,height}=target;
  const art=canvas(width,height), g=art.getContext('2d',{willReadFrequently:true});
  g.drawImage(source,sample.x,sample.y,width,height,0,0,width,height);
  const image=g.getImageData(0,0,width,height);
  for (let row=0;row<height;row++) {
    const dy=y+row-prop.y;
    for (let col=0;col<width;col++) {
      const dx=x+col-prop.x;
      const grain=Math.sin(col*.39+row*.33)*.024+Math.sin(row*.71-col*.2)*.016;
      const body=Math.hypot(dx/(prop.rx+16),(dy+prop.archiveHeight*.45)/(prop.archiveHeight*.55+16));
      const shadow=Math.hypot((dx-15)/(prop.rx+34),(dy+4)/23);
      image.data[(row*width+col)*4+3]=Math.round(255*Math.max(feather(body+grain,.72),feather(shadow+grain,.55)*.88));
    }
  }
  g.putImageData(image,0,0);
  return {...target,art};
}

function grit(x,y,seed) {
  const value=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(seed,2246822519);
  const mixed=Math.imul(value^(value>>>13),1274126177);
  return ((mixed^(mixed>>>16))>>>0)/4294967295;
}

function stoneNoise(x,y,seed) {
  const x0=Math.floor(x), y0=Math.floor(y);
  const dx=x-x0, dy=y-y0;
  const sx=dx*dx*(3-2*dx), sy=dy*dy*(3-2*dy);
  const tl=grit(x0,y0,seed), tr=grit(x0+1,y0,seed);
  const bl=grit(x0,y0+1,seed), br=grit(x0+1,y0+1,seed);
  const top=tl+(tr-tl)*sx, bottom=bl+(br-bl)*sx;
  return top+(bottom-top)*sy;
}

function textureStone(g,{kind,seed}) {
  const {width,height}=g.canvas;
  const image=g.getImageData(0,0,width,height), {data}=image;
  const {along,cross,tilt,roughness,mineral}=stoneGrain[kind];
  const tones=new Float32Array(width*height);
  for (let i=0;i<tones.length;i++) {
    const p=i*4;
    tones[i]=data[p]*.26+data[p+1]*.64+data[p+2]*.10;
  }
  for (let y=2;y<height-2;y++) {
    for (let x=2;x<width-2;x++) {
      const i=y*width+x, p=i*4;
      if (data[p+3]<245 || (kind==='slag' && data[p]>103 && data[p]-data[p+1]>31)) continue;
      const face=tones[i];
      const length=kind==='column' ? y : x;
      const depth=kind==='column' ? x : y;
      const swerved=depth+length*tilt+(stoneNoise(x/18,y/18,seed+9)-.5)*6;
      const strata=stoneNoise(length/along,swerved/cross,seed);
      const pits=stoneNoise(x/4.7,y/3.6,seed+19);
      const sand=grit(x,y,seed+26);
      const chipped=landmarkChip(strata,pits,sand);
      const top=i-width, side=i-1;
      const facet=data[top*4+3]>245 && data[side*4+3]>245
        ? clamp(face-(tones[top]+tones[side])*.5,-20,21)*.24 : 0;
      const support=clamp((face-30)/39,.26,1);
      const texture=((strata-.50)*20+(pits-.50)*18+(sand-.50)*10+chipped)*roughness*support;
      const mineralRim=clamp((strata-.68)*14,0,5)*support;
      for (let channel=0;channel<3;channel++) {
        data[p+channel]+=texture*mineral[channel]+facet+mineralRim;
      }
    }
  }
  g.putImageData(image,0,0);
}

function landmarkChip(strata,pits,sand) {
  if (strata>.75 && pits>.62 && sand>.49) return 11;
  if (pits<.23 && sand<.64) return -8;
  return 0;
}

function bakeProp(prop,paint,color,cast) {
  const footX=prop.rx+15, footY=prop.height+18;
  const width=footX*2, height=footY+prop.ry+7;
  const art=canvas(width*propRasterScale,height*propRasterScale);
  const g=art.getContext('2d',{willReadFrequently:true});
  g.scale(propRasterScale,propRasterScale);
  g.translate(footX,footY);
  paint(g,prop);
  textureStone(g,prop);
  const shadow=canvas(art.width,art.height), s=shadow.getContext('2d');
  s.drawImage(art,0,0);
  s.globalCompositeOperation='source-in';
  s.fillStyle=color;
  s.fillRect(0,0,shadow.width,shadow.height);
  return {art,shadow,prop,footX,footY,cast,
    bounds:{x:prop.x-footX,y:prop.y-footY,width,height}};
}

export function createCombatSiteScenery(source) {
  const sites=combatSites.map(site=>{
    const {kind,create,shadow,cast}=styles[site.id];
    const props=combatSiteProps.filter(prop=>prop.kind===kind);
    const {drawFloor,paintProp}=create(site,props);
    const path=new Path2D();
    const [[x,y],...rest]=site.polygon;
    path.moveTo(x,y);
    for (const [px,py] of rest) path.lineTo(px,py);
    path.closePath();
    const xs=site.polygon.map(point=>point[0]), ys=site.polygon.map(point=>point[1]);
    const left=Math.min(...xs), top=Math.min(...ys);
    return {bounds:{x:left,y:top,width:Math.max(...xs)-left,height:Math.max(...ys)-top},path,drawFloor,
      patches:props.map(prop=>patchArchive(source,prop,site,props)),
      sprites:props.map(prop=>bakeProp(prop,paintProp,shadow,cast))};
  });
  const sprites=sites.flatMap(site=>site.sprites).sort((a,b)=>a.prop.y-b.prop.y);
  // Patch the archive before the new ground material is baked so old pixels cannot reappear around props.
  const terrain=source.getContext('2d');
  for (const site of sites) {
    for (const patch of site.patches) terrain.drawImage(patch.art,patch.x,patch.y);
  }

  function drawGround(g,view,time,reduced) {
    for (const site of sites) {
      if (!visible(site.bounds,view)) continue;
      g.save();
      g.clip(site.path);
      site.drawFloor(g,time,reduced);
      g.restore();
    }
    for (const {prop,shadow,footX,footY,cast,bounds} of sprites) {
      const reach=prop.height*.65;
      if (!visible({x:bounds.x-reach,y:bounds.y,width:bounds.width+reach*2,height:bounds.height+reach},view)) continue;
      g.save();
      g.translate(prop.x,prop.y-2);
      ellipse(g,'#1e192157',0,2,prop.rx*.88,prop.ry*.71);
      ellipse(g,'#19182056',0,0,prop.rx*.64,prop.ry*.45);
      g.transform(1,0,cast,-.25,0,0);
      g.globalAlpha*=.34;
      g.drawImage(shadow,-footX,-footY,bounds.width,bounds.height);
      g.restore();
    }
  }

  function drawProps(g,view,minY=-Infinity,maxY=Infinity) {
    for (const {prop,art,bounds} of sprites) {
      if (prop.y>=minY && prop.y<maxY && visible(bounds,view)) {
        g.drawImage(art,bounds.x,bounds.y,bounds.width,bounds.height);
      }
    }
  }

  return {drawGround,drawProps};
}
