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
const wornCloakUrl=new URL('../../assets/characters/hunt-looks/ao-choang-da-soi.png',import.meta.url).href;
function getIllustration(id) {
  if (!illustrations.has(id)) {
    const image=new Image();
    image.src=id==='ao-choang-da-soi'?wornCloakUrl:new URL(`../../assets/ui/loot/${id}.png`,import.meta.url).href;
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
  if (art) {
    ctx.drawImage(art,0,0,49,160,-x-6,-11,11,22);
    ctx.drawImage(art,111,0,49,160,x-5,-11,11,22);
  }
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
  const width=Math.max(54,Math.min(100,Math.ceil(ctx.measureText(look.name).width)+19));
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
    ctx.drawImage(art,-x-7,-7,14,14);
    ctx.drawImage(art,x-7,-7,14,14);
  }
  ctx.fillStyle=theme.light;
  ctx.fillText(look.name,0,.4,width-15);
  shine(ctx,theme,width,time);
  ctx.restore();
}

const cloakViews = {
  2:0, 1:1, '-1':1, 3:2, '-4':2, 4:3, '-3':3, '-2':4
};

export function drawWolfCloak(ctx,direction,time,stride,reduced,{front=false,fall=0}={}) {
  const art=illustration('ao-choang-da-soi');
  if (!art) return;
  const axis=directions[direction]??directions[2];
  const view=cloakViews[direction]??0;
  if (!front && view>=3) return;

  const sway=reduced?0:Math.sin(time*(stride?10:3))*(stride?.12:.045);
  ctx.save();
  ctx.translate(0,-27);
  ctx.scale(axis.x<0?-1:1,1);
  ctx.imageSmoothingEnabled=false;
  if (!front || view>=3) {
    // Movement bends the hem around the shoulder anchor.
    ctx.transform(1,0,sway,1+Math.min(0,fall)/65,0,0);
  }
  ctx.drawImage(art,view*44,front?40:0,44,40,-22,-8,44,40);
  ctx.restore();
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
  [[-36,24,-1,.68],[-44,41,-1,.83]],
  [[25,25,1,.69],[-31,26,-1,.84]],
  [[28,28,1,.65],[-34,28,-1,.83]],
  [[-36,22,-1,.86],[36,22,1,.86]],
  [[-34,25,-1,.82],[34,25,1,.82]]
];

export function drawJadeFins(ctx,row,time,reduced,{behind=false}={}) {
  const anchors=jadeAnchors[row];
  for (const [index,[x,y,side,scale]] of anchors.entries()) {
    if (behind !== (index===0 && row<3)) continue;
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
