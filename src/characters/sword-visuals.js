import {detailLine, polygon} from '../engine/pixels.js';

// Grip and tip are measured in the same 64px item image used in Trang bị.
export const swordVisuals = {
  'hoang-ha-weapon': {
    grip:[20.5, 45.5], tip:[53, 9], portraitAngle:184, bladeLength:22,
    bladeColors:[[61, 37, 19], [190, 111, 40], [255, 225, 149]]
  },
  'hoang-trung-weapon': {
    grip:[44, 19], tip:[15, 54], portraitAngle:4, bladeLength:21,
    bladeColors:[[31, 53, 47], [144, 171, 156], [242, 251, 232]]
  },
  'hoang-thuong-weapon': {
    grip:[46, 17], tip:[14, 56], portraitAngle:5, bladeLength:23,
    bladeColors:[[23, 44, 75], [102, 169, 230], [225, 250, 255]]
  },
  'hoang-cuc-weapon': {
    grip:[20.5, 44.5], tip:[54, 9], portraitAngle:181, bladeLength:24,
    bladeColors:[[47, 29, 71], [157, 122, 206], [247, 233, 255]]
  }
};

// Pivots of the original in-sprite swords, in the unscaled front idle cells.
export const costumeSwordVisuals = {
  'skin-female': {grip:[55,102], tip:[34,138], scale:.47/1.5},
  'skin-nguyet-hoa': {grip:[55,102], tip:[34,139], scale:.47/1.5},
  'skin-truc-anh': {grip:[44,100], tip:[22,132], scale:.47/1.5},
  'skin-lam-phong': {grip:[53.5,101], tip:[32,136], scale:.5/1.5}
};

const woodenBlade=['#523824','#ba8146','#ebc181'];

export function createHeldSwordArt(images) {
  const readySwords=Object.fromEntries(Object.entries({...swordVisuals,...costumeSwordVisuals}).map(([id,visual])=>{
    const image=images[id];
    const [gripX,gripY]=visual.grip;
    const tipX=visual.tip[0]-gripX, tipY=visual.tip[1]-gripY;
    image.dataset.atlas=`hero-sword:${id}`;
    return [id,{image,gripX,gripY,angle:Math.atan2(tipY,tipX),scale:visual.scale ?? visual.bladeLength/Math.hypot(tipX,tipY)}];
  }));

  return function drawBlade(ctx,x,y,dx,dy,weapon) {
    const sword=readySwords[weapon];
    if (sword) {
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.translate(x,y);
      ctx.rotate(Math.atan2(dy,dx)-sword.angle);
      ctx.scale(sword.scale,sword.scale);
      ctx.drawImage(sword.image,-sword.gripX,-sword.gripY);
      ctx.restore();
      return;
    }
    const [edge,body,highlight]=woodenBlade;
    const point=(forward,side)=>[x+dx*forward-dy*side,y+dy*forward+dx*side];
    polygon(ctx,'#263440',[point(-5,-1.7),point(5,-1.7),point(5,1.7),point(-5,1.7)]);
    detailLine(ctx,...point(-4,0),...point(4,0),'#96755a');
    polygon(ctx,edge,[point(3,-2.6),point(20,-2.6),point(24,0),point(20,2.4),point(3,2.4)]);
    polygon(ctx,body,[point(5,-1.5),point(20,-1.5),point(23,0),point(20,1.3),point(5,1.3)]);
    detailLine(ctx,...point(5,-1),...point(22,-.6),highlight);
    detailLine(ctx,...point(3,-3),...point(3,3),'#523f37');
    detailLine(ctx,...point(4,-2.5),...point(4,2.5),'#d8af6d');
  };
}
