import {detailLine, polygon} from '../engine/pixels.js';

// Sprite coordinates are shared with scripts/render-swords.mjs and the portrait.
// Each row specifies a silhouette, reach in pose space, shadows, enamel, edge and gem.
const blades = [
  ['ha',        'pine',    21, '572729', 'c97830', 'fff2a4', '7dffbd'],
  ['trung',     'wind',    22, '143b42', '29b597', 'd9fff3', '98ffcc'],
  ['thuong',    'frost',   23, '1f336a', '519cfa', 'efffff', '6dffff'],
  ['cuc',       'moon',    24, '442060', 'b46dff', 'fff0ff', 'ff9cde'],
  ['suong-liep','fang',    21, '263251', '819aba', 'ffffff', '66ddff'],
  ['lien-vu',   'lotus',   22, '144563', '2adac6', 'ebffda', 'ffadc8'],
  ['vong-trieu','wave',    22, '172369', '3978d5', 'adfffe', '63fff3'],
  ['tran-sa',   'dune',    23, '512034', 'db641b', 'ffef9b', 'ffc237'],
  ['bang-mach', 'ice',     23, '133192', '06caff', 'ffffff', '9bfbff'],
  ['xich-lo',   'flame',   24, '4c1026', 'ff3826', 'ffdc82', 'ffa933'],
  ['bac-minh',  'tide',    24, '15205d', '2550dd', 'c2fbff', '54ffe1'],
  ['van-truc',  'bamboo',  22, '134238', '6cbb34', 'f4ffc1', 'baff53'],
  ['tu-dien',   'storm',   23, '352068', '8b55f9', 'f4eaff', '56faff'],
  ['nhat-luan', 'sun',     24, '882528', 'ff8427', 'fffcec', 'fff47b'],
  ['loi-tieu',  'thunder', 24, '14195c', '3d6bff', 'eaf6ff', 'ffd84a', 'huyen'],
  ['tang-kiem', 'tomb',    24, '1d2630', '71818f', 'f1fffb', '3ff0c8', 'huyen'],
  ['hon-nguyen','origin',  24, '4b3a7e', 'cbb9ff', 'ffffff', 'fff2b8', 'huyen']
];

const rgb = hex => hex.match(/../g).map(pair => Number.parseInt(pair,16));
export const swordVisuals = Object.fromEntries(blades.map(([id, motif, bladeLength, dark, mid, edge, gem, rank='hoang']) =>
  [`${rank}-${id}-weapon`, {
    motif, grip:[14.5,49.5], tip:[59.5,4.5], portraitAngle:166, bladeLength,
    bladeColors:[dark,mid,edge].map(rgb), light:'#'+gem, enamel:'#'+mid
  }]
));

// Pivots of the original in-sprite swords, in the unscaled front idle cells.
export const costumeSwordVisuals = {
  'skin-female': {grip:[55,102], tip:[34,138], scale:.47/1.5},
  'skin-nguyet-hoa': {grip:[55,102], tip:[34,139], scale:.47/1.5},
  'skin-truc-anh': {grip:[44,100], tip:[22,132], scale:.47/1.5},
  'skin-lam-phong': {grip:[53.5,101], tip:[32,136], scale:.5/1.5}
};

const woodenBlade=['#523824','#ba8146','#ebc181'];

// Cosmetic only: no changes to hitboxes or combat range.
const gradeScale={ha:.87,trung:.92,thuong:.96,cuc:1};
export const swordGradeScale = grade => gradeScale[grade] ?? 1;
export function createHeldSwordArt(images, getGrade=()=>undefined) {
  const readySwords=Object.fromEntries(Object.entries({...swordVisuals,...costumeSwordVisuals}).map(([id,visual])=>{
    const image=images[id];
    const [gripX,gripY]=visual.grip;
    const tipX=visual.tip[0]-gripX, tipY=visual.tip[1]-gripY;
    image.dataset.atlas=`hero-sword:${id}`;
    return [id,{image,bladeLength:visual.bladeLength,gripX,gripY,angle:Math.atan2(tipY,tipX),scale:visual.scale ?? visual.bladeLength/Math.hypot(tipX,tipY)}];
  }));

  return function drawBlade(ctx,x,y,dx,dy,weapon) {
    const sword=readySwords[weapon];
    if (sword) {
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.translate(x,y);
      ctx.rotate(Math.atan2(dy,dx)-sword.angle);
      const factor=sword.bladeLength ? swordGradeScale(getGrade()) : 1;
      const scale=sword.scale*factor;
      ctx.scale(scale,scale);
      // Equipment grips use a 64px canvas. Costume sprites have their own native pivots.
      if (sword.bladeLength) ctx.drawImage(sword.image,-sword.gripX,-sword.gripY,64,64);
      else ctx.drawImage(sword.image,-sword.gripX,-sword.gripY);
      ctx.restore();
      return sword.bladeLength && sword.bladeLength*factor;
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
