const width=144, height=162, baseline=144;
const views={2:0,3:1,1:2,4:3,'-2':4,'-3':5,'-1':6,'-4':7};
let armorBuffer;

export const bodyAtlas = new URL('../../assets/characters/the-tu.webp', import.meta.url).href;

export const bodyArt = Object.freeze({idle:0,jump:4,dash:5,meditate:6});

export function drawBodyFrame(ctx, sheet, direction, pose, scale=1/3, form=0) {
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  const {a,d,e,f}=ctx.getTransform();
  ctx.translate((Math.round(e)-e)/a,(Math.round(f)-f)/d);
  const sx=pose*width,sy=(views[direction]??0)*height,dx=-width*scale/2,dy=-baseline*scale;
  ctx.drawImage(sheet,sx,sy,width,height,dx,dy,width*scale,height*scale);
  if (form>0 && typeof OffscreenCanvas!=='undefined') {
    armorBuffer ??= new OffscreenCanvas(width,height).getContext('2d');
    const armor=armorBuffer;
    armor.globalCompositeOperation='source-over';
    armor.clearRect(0,0,width,height);
    armor.drawImage(sheet,sx,sy,width,height,0,0,width,height);
    armor.globalCompositeOperation='source-in';
    const bronze=armor.createLinearGradient(25,35,107,133);
    bronze.addColorStop(0,'#683c25d0');
    bronze.addColorStop(.42,'#c1773388');
    bronze.addColorStop(.59,'#2b1827dc');
    bronze.addColorStop(1,'#1d1724da');
    armor.fillStyle=bronze;
    armor.fillRect(0,0,width,height);
    ctx.globalAlpha*=.64*Math.min(1,(10-form)*4,form*1.75);
    ctx.drawImage(armor.canvas,dx,dy,width*scale,height*scale);
  }
  ctx.restore();
}
