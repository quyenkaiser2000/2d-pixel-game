import {canvas,randomFrom} from '../../engine/pixels.js';
import {bambooArt} from './bamboo-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {wash} from '../tong-mon/inlay-art.js';
import {graphics} from '../../engine/graphics.js';

const {sin}=Math;

// A travelling gust crosses neighbouring plants before their individual
// branches spring back. No frame counter or loop boundary in the motion.
export function bambooWind(x,y,t){
  const wave=t-x*.0041-y*.0016;
  const gust=.59+.41*sin(wave*.83+.52*sin(t*.34));
  return .23+gust*(.62*sin(wave*1.94)+.28*sin(wave*3.35+.8))+.18*sin(wave*.88);
}

export function prepareBamboo(p,models){
  const r=randomFrom(Math.imul(p.x,73856093)^Math.imul(p.y,19349663));
  const index=Math.floor(r()*10);
  if(!models.has(index))models.set(index,bambooArt(index));
  const sy=p.size/190,sx=sy*(.85+r()*.21);
  return {...p,bamboo:models.get(index),sx,sy,h:sy*226,w:sx*308,phase:r()*6.28};
}

function bend(stem,phase,t,wind){
  return stem.flex*(wind*.063+sin(2.52*t+phase)*.01);
}

// Resolve a real socket at the moment of detachment. A falling blade must
// no longer follow its parent when the wind changes direction.
export function bambooLeafOrigin(p,t){
  const stem=p.bamboo.stems.at(-1),tip=stem.tips[0];
  const a=bend(stem,p.phase+stem.phase,t,bambooWind(p.x,p.y,t));
  const dx=tip.x-stem.pivot,dy=tip.y-stem.rise;
  return [p.sx*(stem.x+stem.pivot+dx*Math.cos(a)-dy*sin(a)),
    p.sy*(stem.y+stem.rise+dx*sin(a)+dy*Math.cos(a))];
}

const dew=smallSprite(52,26,26,g=>{
  wash(g,0,0,26,23,'#53f6be64');
  wash(g,0,0,8,8,'#6affddaa');
  g.fillStyle='#dffff3';
  g.fillRect(-.4,-3,.8,6);
  g.fillRect(-2,-.4,4,.8);
  g.fillRect(-.9,-.9,1.8,1.8);
},{density:2});

function paint(g,p,t,moving){
  const wind=moving?bambooWind(p.x,p.y,t):0;
  const delayed=moving?bambooWind(p.x,p.y,t-.24):0;
  p.bamboo.bases(g,0,0);
  for(const stem of p.bamboo.stems){
    const phase=p.phase+stem.phase;
    const sway=moving?bend(stem,phase,t,wind):0;
    g.save();
    // The stiff lower section stays planted. The upper section rocks at
    // the collar, with the tips responding a little later than the cane.
    g.translate(stem.x+stem.pivot,stem.y+stem.rise);
    g.rotate(sway);
    g.translate(-stem.pivot,-stem.rise);
    stem.paint(g,stem.mid,0);
    for(const tip of stem.tips){
      const response=moving ? .066*sin(t*2.09+phase)+.032*sin(t*4.78+tip.y)+delayed*.18 : 0;
      g.save();
      g.translate(tip.x,tip.y);
      g.scale(tip.side,1);
      g.rotate(tip.angle+response*tip.side);
      tip.paint(g,37,0);
      g.restore();
      if(moving&&graphics.light&&graphics.treeAura){
        const glint=sin(t*1.53+phase+tip.y);
        if(glint>.72){
          g.globalAlpha=(glint-.72)*3;
          dew(g,tip.x,tip.y);
          g.globalAlpha=1;
        }
      }
    }
    g.restore();
  }
  p.bamboo.bed(g,0,0);
}

// Only the clumps crossing the actor need a separate surface. Cut away the
// obstruction around the body and name without fading the entire canopy.
let layer;
export function drawBamboo(ctx,p,hero,t,moving){
  const dx=hero.x-p.x,dy=hero.y-p.y;
  const cover=dy<0&&dy>-p.h-59&&Math.abs(dx)<p.sx*130+70;
  ctx.save();
  ctx.translate(p.x,p.y);
  ctx.scale(p.sx,p.sy);
  if(cover){
    // Match the device pixel grid so entering the mask never changes
    // the apparent sharpness of leaves outside the reveal.
    const {a,d,e,f}=ctx.getTransform();
    const left=Math.floor(e-a*154),top=Math.floor(f-d*226);
    const width=Math.ceil(a*308)+2,height=Math.ceil(d*250)+2;
    layer??=canvas(1,1).getContext('2d');
    if(layer.canvas.width<width)layer.canvas.width=Math.ceil(width/256)*256;
    if(layer.canvas.height<height)layer.canvas.height=Math.ceil(height/256)*256;
    layer.resetTransform();
    layer.clearRect(0,0,width,height);
    layer.setTransform(a,0,0,d,e-left,f-top);
    paint(layer,p,t,moving);
    layer.save();
    layer.translate(dx/p.sx,(dy-29)/p.sy);
    layer.scale(70/p.sx,88/p.sy);
    const fade=layer.createRadialGradient(0,0,0,0,0,1);
    fade.addColorStop(0,'#000');
    fade.addColorStop(.43,'#000000fe');
    fade.addColorStop(.68,'#000000aa');
    fade.addColorStop(1,'#00000000');
    layer.globalCompositeOperation='destination-out';
    layer.globalAlpha=Math.min(1,-dy/16);
    layer.fillStyle=fade;
    layer.fillRect(-1,-1,2,2);
    layer.restore();
    ctx.resetTransform();
    ctx.drawImage(layer.canvas,0,0,width,height,left,top,width,height);
  }else paint(ctx,p,t,moving);
  ctx.restore();
}
