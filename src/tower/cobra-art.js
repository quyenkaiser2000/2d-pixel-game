import {loadAtlases} from '../engine/assets.js';
import {canvas,clamp} from '../engine/pixels.js';

const guardian=new URL('../../assets/tower/thanh-doc-xa/guardian.webp',import.meta.url).href;
const {sin,cos,PI}=Math;

// Arena sprite and pointer coordinates only. Combat uses the enemy radius.
export const cobraBattleScale=.84;

export function pickCobra(dx,dy) {
  const x=dx/cobraBattleScale,y=dy/cobraBattleScale;
  return (x/56)**2+((y+82)/34)**2<=1 ||  // hood at either end of the sway
    (x/26)**2+((y+45)/25)**2<=1 ||       // neck
    (x/66)**2+((y+18)/24)**2<=1;         // coils
}

// Atlas coordinates. The hood ends under a belly plate. The front edge of
// the coil hides the base of the spine even as the neck leans sideways.
const hood='M80 0 H686 V366 H466 Q428 394 388 359 H80 Z';
const coils='M0 575 H228 V437 H1090 V768 H0 Z';
const rim='M274 460 L353 485 Q546 571 777 482 L832 467 V665 H274 Z';

function glow(g,x,y,r,color) {
  const light=g.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);
  light.addColorStop(1,'transparent');
  g.fillStyle=light;
  g.fillRect(x-r,y-r,r*2,r*2);
}

// Sample the spine from throat to coil. The upper tangent follows the
// skull while the bend below responds later and the base stays planted.
function spine(u,x,y,tilt,bend) {
  const v=1-u;
  const a=x-(-168-y)*Math.tan(tilt)/3,b=-186+bend;
  const px=v*v*v*x+3*v*v*u*a+3*v*u*u*b-u*u*u*24;
  const py=y+(-168-y)*u;
  const dx=3*(v*v*(a-x)+2*v*u*(b-a)+u*u*(-24-b));
  const angle=Math.atan2(-dx,-168-y);
  const w=75+u*26;
  return {x:px,y:py,angle,w};
}

// Cut each band on the bisector of adjacent tangents. A one-pixel bleed
// covers antialiasing at shared edges, including at the tightest bends.
function neck(g,img,x,y,tilt,bend) {
  const count=32;
  let a=spine(0,x,y,tilt,bend);
  for(let i=1;i<=count;i++) {
    const b=spine(i/count,x,y,tilt,bend);
    const angle=(a.angle+b.angle)*.5;
    const len=Math.hypot(b.x-a.x,b.y-a.y);
    const w=(a.w+b.w)*.5;
    const slope=Math.tan(b.angle-angle)*w;
    g.save();
    g.translate((a.x+b.x)*.5,(a.y+b.y)*.5);
    g.rotate(angle);
    g.beginPath();
    g.moveTo(-w,-len*.5+slope-2);
    g.lineTo(w,-len*.5-slope-2);
    g.lineTo(w,len*.5+slope+2);
    g.lineTo(-w,len*.5-slope+2);
    g.closePath();
    g.clip();
    const sy=42+360*(i-.5)/count;
    const band=48*len*count/360;
    g.drawImage(img,0,sy-24,152,48,-w,-band*.5,w*2,band);
    g.restore();
    a=b;
  }
}

function tongue(g,t,cast) {
  const age=(t+1.2)%3.8;
  if(age>=.72) return;
  const flick=sin(age*PI/.72)**2*(.82+.18*sin(age*25))*(1-cast);
  const x=517+100*flick,y=208+(94+23*sin(age*29))*flick;
  g.beginPath();
  g.moveTo(517,206);
  g.bezierCurveTo(517,208+64*flick,x-40*flick,y-24*flick,x,y);
  for(const side of [-1,1]) {
    g.moveTo(x,y);
    g.lineTo(x+(29+side*8)*flick,y+(5-side*14)*flick);
  }
  g.lineCap='round';
  g.strokeStyle='#39182e';
  g.lineWidth=9;
  g.stroke();
  g.strokeStyle='#ff6071';
  g.lineWidth=5;
  g.stroke();
}

export async function loadCobraArt() {
  const {img}=await loadAtlases({img:guardian});
  const frame=canvas(608,480),g=frame.getContext('2d');
  // Crop and mask the stationary parts once. Only the narrow bands of
  // the spine and their changing projection need clipping every frame.
  function piece(x,y,w,h,outline) {
    const layer=canvas(w,h),p=layer.getContext('2d');
    p.translate(-x,-y);
    if(outline) p.clip(new Path2D(outline));
    p.drawImage(img,0,0);
    return layer;
  }
  const crest=piece(80,0,606,384,hood);
  const base=piece(0,437,1090,331,coils);
  const lip=piece(274,460,558,205,rim);
  const tail=piece(16,410,216,184);
  const scales=piece(794,0,152,430);
  return (t,windup=0)=>{
    const wave=t*1.56+.24*sin(t*.88);
    const breath=sin(t*2.36);
    const cast=sin(PI*clamp(windup,0,1))**2;
    const strike=sin(PI*clamp((windup-.68)/.32,0,1))**2;
    const x=37+107*sin(wave)+14*sin(t*2.8)-44*cast+55*strike;
    const y=-522+12*sin(wave*2-.6)+6*breath+15*sin(wave)**2-26*cast+45*strike;
    const tilt=.093*cos(wave)+.063*sin(t*2.3)+.028+.1*strike;
    const bend=61*sin(wave-1.38)+.18*x;
    g.setTransform(1,0,0,1,0,0);
    g.clearRect(0,0,frame.width,frame.height);
    g.setTransform(.5,0,0,.5,304,466);
    const coil=layer=>{
      g.save();
      g.scale(1+.007*breath,1+.018*sin(t*2.36-.7));
      g.translate(-556,-752);
      if(layer===base) {
        g.save();
        g.translate(104,582);
        g.rotate(.21*sin(wave-2.4)+.095*sin(2.9*t));
        g.drawImage(tail,16-104,410-582);
        g.restore();
        g.drawImage(base,0,437);
      } else g.drawImage(lip,274,460);
      g.restore();
    };
    coil(base);
    neck(g,scales,x,y,tilt,bend);
    g.globalCompositeOperation='source-atop';
    glow(g,-52,-220,159,'#041e24bd');
    g.globalCompositeOperation='source-over';
    coil(lip);
    g.translate(x,y);
    g.rotate(tilt);
    g.scale(1+.016*breath+.045*cast,1);
    g.translate(-420,-340);
    g.drawImage(crest,80,0);
    tongue(g,t,cast);
    g.globalCompositeOperation='lighter';
    glow(g,470,141,26+cast*16,'#ff8b18a6');
    glow(g,554,147,15+cast*12,'#ffa32d8c');
    glow(g,513,101,18+breath*5+cast*18,'#ff451387');
    g.globalCompositeOperation='source-over';
    return frame;
  };
}
