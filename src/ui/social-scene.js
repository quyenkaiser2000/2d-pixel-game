import {gameFont} from '../engine/game-font.js';

const actors=[], speech=new Map();
function bubble(ctx,x,y,id) {
  const line=speech.get(id);
  if (socialScene.muted || !line) return;
  if (line.end<performance.now()) { speech.delete(id); return; }
  ctx.save();
  ctx.font=gameFont(10);
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  const width=Math.min(164,ctx.measureText(line.text).width+16);
  ctx.translate(Math.round(x),Math.round(y)-87);
  ctx.fillStyle='#0b212af5';
  ctx.strokeStyle='#d9b574';
  ctx.lineWidth=1;
  ctx.beginPath();
  ctx.roundRect(-width/2,-10,width,19,4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-4,9);ctx.lineTo(0,13);ctx.lineTo(4,9);
  ctx.fillStyle='#d9b574';ctx.fill();
  ctx.fillStyle='#fff4d9';
  ctx.fillText(line.text,0,0,width-10);
  ctx.restore();
}
export const socialScene={
  selected:null,
  allies:new Set(),
  say(id,text) {
    for (const [key,line] of speech) if (line.end<performance.now()) speech.delete(key);
    speech.set(id,{text:Array.from(text).slice(0,24).join('')+(text.length>24?'…':''),end:performance.now()+4000});
  },
  begin(ctx,x,y) {
    actors.length=0;
    if (speech.size) bubble(ctx,x,y,'self');
  },
  actor(ctx,x,y,id) {
    if (!ctx.getTransform) return;
    const {a,d,e,f}=ctx.getTransform();
    actors.push({id,x:x*a+e,y:(y-22)*d+f,w:17*a,h:25*d});
    if (speech.size) bubble(ctx,x,y,id);
  },
  label(ctx,{x,top,bottom,half},id) {
    if (!ctx.getTransform) return;
    const {a,d,e,f}=ctx.getTransform();
    actors.push({id,x:x*a+e,y:(top+bottom)*d/2+f,w:half*a,h:(bottom-top)*d/2});
  },
  hit({x,y}) {
    return actors.filter(p=>Math.abs(p.x-x)<p.w && Math.abs(p.y-y)<p.h)
      .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]?.id;
  },
  clear(){ actors.length=0; speech.clear(); }
};
