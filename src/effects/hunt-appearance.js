import {directions} from '../characters/directions.js';
import {polygon} from '../engine/pixels.js';

const themes = {
  snow:{edge:'#98c9ec',light:'#eefbff',dark:'#162a49',base:'#365578',
    emblem:[[-7,-4],[-2,-3],[0,-6],[2,-3],[7,-4],[5,2],[0,6],[-5,2]]},
  ice:{edge:'#65eaf8',light:'#d5ffff',dark:'#113247',base:'#235e78',
    emblem:[[0,-8],[4,-4],[7,0],[4,5],[0,8],[-4,5],[-7,0],[-4,-4]]},
  tide:{edge:'#66e2c7',light:'#e1fff3',dark:'#153744',base:'#236e70',
    emblem:[[-8,1],[-4,-3],[2,-5],[7,-3],[8,1],[4,0],[1,2],[-4,5],[-7,5]]},
  duel:{edge:'#e8ab58',light:'#fff2bb',dark:'#42212b',base:'#974933',
    emblem:[[-7,-6],[-5,-7],[0,-2],[5,-7],[7,-6],[2,0],[7,5],[5,7],[0,2],[-5,7],[-7,5],[-2,0]]}
};

const scheme = {
  'tho-san-tuyet-lam':'snow','khung-tuyet-nha':'snow',
  'pha-bang':'ice','khung-huyen-bang':'ice',
  'bac-minh-tran-hai':'tide','khung-hai-trieu':'tide',
  'kiem-dau':'duel','khung-vo-dai':'duel'
};

const illustrations=new Map();
function getIllustration(id) {
  if (!illustrations.has(id)) {
    const image=new Image();
    image.src=new URL(`../../assets/ui/loot/${id}.png`,import.meta.url).href;
    illustrations.set(id,image);
  }
  return illustrations.get(id);
}

function illustration(id) {
  const image=getIllustration(id);
  return image.naturalWidth?image:undefined;
}

export function preloadHuntIllustration(id) {
  return getIllustration(id).decode();
}

export function hasHuntNameplate(look) {
  return Boolean(look && Object.hasOwn(scheme,look.id));
}

function crest(ctx, theme) {
  polygon(ctx,theme.dark,theme.emblem);
  ctx.save();
  ctx.scale(.79,.79);
  polygon(ctx,theme.edge,theme.emblem);
  ctx.fillStyle=theme.light;
  ctx.fillRect(-1,-3,2,6);
  ctx.fillRect(-3,-1,6,2);
  ctx.restore();
}

function shine(ctx, theme, width, time) {
  if (!time) return;
  const phase=(time*.65)%1;
  const x=Math.round(-width/2+phase*width);
  ctx.fillStyle=theme.light;
  ctx.globalAlpha*=.46*Math.sin(phase*Math.PI);
  ctx.fillRect(x-1,-7,3,1);
  ctx.fillRect(-x-1,6,3,1);
}

export function drawHuntFrame(ctx,look,width,y,time) {
  const theme=themes[scheme[look.id]], x=Math.round(width/2);
  ctx.save();
  ctx.translate(0,y);
  polygon(ctx,theme.edge,[[-x-3,-4],[-x+1,-7],[x-1,-7],[x+3,-4],[x+3,4],[x-1,7],[-x+1,7],[-x-3,4]]);
  polygon(ctx,theme.dark,[[-x-1,-3],[-x+2,-6],[x-2,-6],[x+1,-3],[x+1,3],[x-2,6],[-x+2,6],[-x-1,3]]);
  ctx.fillStyle=theme.base;
  ctx.fillRect(-x+4,4,2*x-8,1);
  for (const side of [-1,1]) {
    ctx.save();
    ctx.translate(side*x,0);
    ctx.scale(side*.62,.64);
    crest(ctx,theme);
    ctx.restore();
  }
  const art=illustration(look.id);
  if (art) ctx.drawImage(art,-x-13,-13,2*x+26,26);
  shine(ctx,theme,width,time);
  ctx.restore();
}

export function drawHuntTitle(ctx,look,y,time) {
  const theme=themes[scheme[look.id]];
  ctx.save();
  ctx.translate(0,y);
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font='700 7px Lora, serif';
  const width=Math.max(67,Math.min(112,Math.ceil(ctx.measureText(look.name).width)+26));
  const x=Math.round(width/2);
  polygon(ctx,theme.edge,[[-x-3,0],[-x-1,-4],[-x+7,-8],[x-7,-8],[x+1,-4],[x+3,0],[x+1,4],[x-7,8],[-x+7,8],[-x-1,4]]);
  polygon(ctx,theme.dark,[[-x-1,0],[-x+8,-7],[x-8,-7],[x+1,0],[x-8,7],[-x+8,7]]);
  ctx.fillStyle=theme.base;
  ctx.fillRect(-x+11,-6,2*x-22,1);
  for (const side of [-1,1]) {
    ctx.save();
    ctx.translate(side*(x-3),0);
    ctx.scale(side,.86);
    crest(ctx,theme);
    ctx.restore();
  }
  const art=illustration(look.id);
  if (art) {
    ctx.drawImage(art,-x-9,-10,19,19);
    ctx.drawImage(art,x-10,-10,19,19);
  }
  ctx.fillStyle=theme.light;
  ctx.fillText(look.name,0,.4,width-22);
  shine(ctx,theme,width,time);
  ctx.restore();
}

export function drawWolfCloak(ctx,direction,time,stride,reduced,{front=false,fall=0}={}) {
  const axis=directions[direction]??directions[2];
  const back=axis.y<-.4;
  const side=axis.x;
  const sway=reduced?0:Math.sin(time*(stride?11:3.2))*(stride?3.5:1.1);
  const hem=Math.min(0,fall);
  const art=illustration('ao-choang-da-soi');
  if (front) {
    if (back) {
      if (art) {
        ctx.save();
        ctx.transform(1,0,-sway/32,1,0,hem*.4);
        ctx.drawImage(art,-16,-34,32,34);
        ctx.restore();
        return;
      }
      polygon(ctx,'#334c65',[[-8,-29],[6,-30],[8,-25],[7+sway,-12+hem],[-7+sway,-12+hem],[-9,-24]]);
      polygon(ctx,'#7399ad',[[-6,-28],[5,-29],[6,-24],[5+sway,-14+hem],[-6+sway,-14+hem],[-7,-23]]);
      polygon(ctx,'#dbe8ea',[[-4,-25],[-1,-23],[3,-25],[4,-21],[2,-17],[-1,-16],[-4,-18],[-5,-21]]);
      polygon(ctx,'#52728a',[[-3,-21],[-1,-20],[2,-21],[1,-18],[-1,-17],[-2,-18]]);
      return;
    }
    if (art) {
      for (const shoulder of [-1,1]) {
        const far=shoulder*side<-.4;
        ctx.save();
        ctx.translate(shoulder*(far?5:4),-31);
        ctx.scale(-shoulder*(far?.62:1),far?.78:1);
        ctx.drawImage(art,25,22,60,39,-9,0,10,8);
        ctx.restore();
      }
      return;
    }
    polygon(ctx,'#2d394e',[[-12,-29],[-7,-34],[-3,-29],[-6,-24],[-13,-23]]);
    polygon(ctx,'#bbcddd',[[-12,-29],[-7,-33],[-4,-29],[-7,-26],[-12,-25]]);
    polygon(ctx,'#2d394e',[[5,-32],[10,-31],[13,-26],[11,-23],[6,-25],[4,-28]]);
    polygon(ctx,'#d6e4ed',[[6,-31],[10,-30],[12,-26],[9,-25],[6,-27]]);
    polygon(ctx,'#eee1b7',[[1,-28],[4,-27],[3,-24],[0,-25]]);
    return;
  }
  const end=-side*8+sway;
  if (art) {
    ctx.save();
    ctx.transform(1,0,end/30,1,0,hem*.35);
    ctx.drawImage(art,-20,-35,40,37);
    ctx.restore();
    return;
  }
  const span=back?13:11;
  polygon(ctx,'#233043',[[-10,-31],[7,-33],[11,-26],[end+span+4,-4+hem],
    [end+5,-1+hem],[end-3,-4+hem],[end-span-5,-1+hem],[-13,-15]]);
  polygon(ctx,'#59768d',[[-8,-29],[7,-31],[9,-26],[end+span+2,-6+hem],
    [end+5,-4+hem],[end-3,-7+hem],[end-span-3,-4+hem],[-12,-16]]);
  polygon(ctx,'#a9c2d3',[[-8,-28],[-2,-28],[end-6,-8+hem],[end-span-2,-5+hem],[-11,-15]]);
  polygon(ctx,'#3e546e',[[0,-28],[6,-30],[end+span,-7+hem],[end+4,-6+hem]]);
  polygon(ctx,'#d4e2eb',[[-11,-30],[-7,-34],[6,-35],[11,-30],[7,-28],[3,-29],[-1,-26],[-7,-28]]);
}

export function drawFrostPrint(ctx,x,y,direction,foot,age) {
  const axis=directions[direction]??directions[2];
  const fade=Math.max(0,1-age);
  ctx.save();
  ctx.translate(x+axis.lx*foot*3,y+axis.ly*foot*3);
  ctx.rotate(Math.atan2(axis.y,axis.x));
  ctx.globalAlpha*=fade*.95;
  polygon(ctx,'#367899',[[-4,-2],[-1,-3],[3,-2],[5,-1],[5,2],[2,3],[-3,2]]);
  polygon(ctx,'#b8f7ff',[[-3,-1],[0,-2],[4,-1],[4,1],[1,2],[-3,1]]);
  ctx.fillStyle='#ecffff';
  ctx.fillRect(2,-1,2,2);
  ctx.fillRect(-4,-3,1,1);
  ctx.fillRect(1,4,2,1);
  ctx.restore();
}

export function drawTideWake(ctx,axis,time,reduced) {
  ctx.save();
  ctx.transform(axis.x,axis.y,axis.lx,axis.ly,-17,3);
  for (let i=0;i<4;i++) {
    const phase=reduced?i*.22:(time*1.28+i*.25)%1;
    const x=-8-phase*67, side=9+phase*15;
    ctx.save();
    ctx.globalAlpha*=(1-phase)*.88;
    polygon(ctx,'#248f9e',[[x+18,0],[x+5,-side*.78],[x-8,-side],[x-21,-side*.75],
      [x-6,-side*.61],[x+3,0],[x-6,side*.61],[x-21,side*.75],[x-8,side],[x+5,side*.78]]);
    polygon(ctx,'#a5ffee',[[x+13,0],[x+3,-side*.72],[x-13,-side*.89],[x-3,-side*.62],
      [x+6,0],[x-3,side*.62],[x-13,side*.89],[x+3,side*.72]]);
    ctx.fillStyle='#e0fff7';
    ctx.fillRect(x-17,side-1,3,2);
    ctx.fillRect(x-12,-side,2,2);
    ctx.restore();
  }
  ctx.restore();
}

const jadeAnchors=[
  [[-24,14,-1,.72],[-37,38,-1,1]],
  [[-26,19,-1,1],[24,22,1,.74]],
  [[-26,21,-1,1],[25,23,1,.72]],
  [[-32,17,-1,1],[32,17,1,1]],
  [[-27,17,-1,1],[27,17,1,1]]
];

export function drawJadeFins(ctx,row,time,reduced) {
  for (const [x,y,side,scale] of jadeAnchors[row]) {
    const flap=reduced?0:Math.sin(time*6+side*.7)*.085;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(side*scale,scale);
    ctx.rotate(-.24+flap);
    const art=illustration('vay-lam-ngoc');
    if (art) {
      ctx.drawImage(art,80,0,80,160,-4,-28,47,48);
      ctx.restore();
      continue;
    }
    polygon(ctx,'#174b52',[[0,-4],[14,-14],[44,-23],[35,-11],[48,-11],[35,-1],[43,1],[29,10],[11,6],[0,4]]);
    polygon(ctx,'#45bd9c',[[1,-3],[16,-12],[40,-20],[31,-10],[44,-9],[31,0],[39,2],[28,8],[11,4],[1,3]]);
    polygon(ctx,'#a2f4cc',[[3,-2],[17,-9],[37,-18],[23,-8],[37,-9],[25,-2],[33,0],[20,3],[8,2]]);
    polygon(ctx,'#ddffdf',[[8,-2],[23,-11],[29,-11],[20,-6],[25,-6],[18,-3]]);
    ctx.fillStyle='#eaffd8';
    ctx.fillRect(30,-14,3,2);
    ctx.fillRect(34,-7,2,2);
    ctx.restore();
  }
}

export function drawSpiritHammer(ctx) {
  const art=illustration('bua-ren-linh-hoa');
  if (art) {
    ctx.save();
    ctx.translate(-3,-17);
    ctx.rotate(-Math.PI*.25);
    ctx.drawImage(art,-49,-49,233,233);
    ctx.restore();
    return;
  }
  polygon(ctx,'#302039',[[-16,-29],[38,-35],[49,-23],[212,-29],[240,-18],[240,-7],
    [217,2],[49,-13],[39,3],[-16,2],[-22,-9],[-22,-21]]);
  polygon(ctx,'#92472d',[[43,-21],[216,-26],[236,-17],[236,-10],[211,-4],[45,-14]]);
  polygon(ctx,'#e69a50',[[45,-20],[211,-24],[223,-20],[213,-16],[46,-16]]);
  for (let x=132;x<227;x+=11) {
    polygon(ctx,'#533346',[[x,-23],[x+4,-23],[x+11,-8],[x+7,-7]]);
  }
  polygon(ctx,'#b85d3c',[[-18,-20],[-10,-28],[34,-31],[45,-21],[39,-1],[-13,-1],[-18,-8]]);
  polygon(ctx,'#ec934b',[[-14,-20],[-7,-25],[32,-29],[41,-21],[29,-17],[-12,-16]]);
  polygon(ctx,'#ffe095',[[-14,-9],[-4,-12],[31,-12],[36,-8],[33,-2],[-11,-2]]);
  polygon(ctx,'#4c3041',[[0,-23],[21,-26],[29,-21],[26,-13],[3,-12],[-2,-17]]);
  polygon(ctx,'#ffb357',[[6,-17],[12,-23],[11,-18],[17,-21],[22,-16],[18,-13],[9,-13]]);
}

export function drawSpiritForgeImpact(ctx,x,y,age,time,reduced) {
  ctx.save();
  ctx.translate(x,y);
  if (age>=0 && age<370) {
    const t=reduced?0:age/370;
    ctx.globalAlpha*=1-t;
    for (let i=0;i<10;i++) {
      const angle=Math.PI+i*Math.PI/9;
      const dx=Math.cos(angle)*(18+t*(42+i*3)), dy=Math.sin(angle)*(9+t*39);
      polygon(ctx,i%2?'#ff9a49':'#fff0a9',[[dx-4,dy],[dx,dy-5],[dx+3,dy],[dx,dy+3]]);
    }
  } else if (!reduced) {
    for (let i=0;i<5;i++) {
      const t=(time*.002+i*.21)%1;
      ctx.fillStyle=i%2?'#ff9845':'#ffd788';
      ctx.fillRect(-26+i*13,-3-t*37,2,2);
    }
  }
  ctx.restore();
}
