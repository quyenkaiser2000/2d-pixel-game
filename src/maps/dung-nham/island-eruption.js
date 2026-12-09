import {canvas,clamp,ellipse,pixel,randomFrom} from '../../engine/pixels.js';
import {createIslandSpray} from './island-spray.js';
import {createLavaCrustSampler,lavaTemperatureColor} from './lava.js';

const duration=1.92;
const jetWidth=106, jetHeight=195;
const jetOriginX=jetWidth/2, jetOriginY=174;
const tau=Math.PI*2;

function ease(value,from,to) {
  const unit=clamp((value-from)/(to-from),0,1);
  return unit*unit*(3-2*unit);
}

function makeHalo(color) {
  const art=canvas(48,48), g=art.getContext('2d');
  const fill=g.createRadialGradient(24,24,0,24,24,24);
  fill.addColorStop(0,'rgba('+color+',1)');
  fill.addColorStop(.36,'rgba('+color+',.53)');
  fill.addColorStop(.73,'rgba('+color+',.12)');
  fill.addColorStop(1,'rgba('+color+',0)');
  ellipse(g,fill,24,24,24,24);
  return art;
}

function createVerticalJet() {
  const art=canvas(jetWidth,jetHeight), buffer=art.getContext('2d');
  const image=buffer.createImageData(jetWidth,jetHeight), pixels=image.data;
  const sample=createLavaCrustSampler();

  return (g,phase,strength,opacity,seed)=>{
    const first=ease(phase,0,.14)*(1-ease(phase,.32,.97));
    const second=ease(phase,.21,.37)*(1-ease(phase,.46,1.13))*.70;
    const thrust=Math.max(first,second);
    const height=132*strength*thrust;
    if (height<1) return;
    const mass=ease(phase,0,.11)*(1-ease(phase,.62,1.12));
    const shot=phase*38;
    pixels.fill(0);

    for (let rise=-19;rise<=Math.min(jetOriginY,Math.ceil(height+9));rise++) {
      const progress=clamp(rise/height,0,1);
      const center=Math.sin(rise*.104-shot)*1.35+Math.sin(rise*.064+shot*.48)*1.1;
      const spread=(14.2+5.5*mass)*strength*(1-.52*progress);
      const spreading=ease(-rise,-2,16);
      const throat=spread*(.89+.13*Math.sin(rise*.20-shot)+.10*Math.sin(rise*.38-shot*.63)+spreading*.47);
      const flowUp=(rise-phase*248)*1.59;
      const sideLimit=Math.ceil(throat+8);
      const row=(jetOriginY-rise)*jetWidth*4;

      for (let x=-sideLimit;x<=sideLimit;x++) {
        const cell=sample((x-center)*2.25+seed,flowUp);
        const fold=sample((x+12)*4.3+seed*.29,flowUp*.53+36);
        const turbulence=(cell-75)*.048+(fold-75)*.027;
        const tip=height-rise+turbulence*1.7+Math.sin(x*.58-shot)*3.1;
        const wall=throat-Math.abs(x-center)+turbulence;
        const breakup=ease(progress,.55,1)*ease(phase,.28,.81);
        // Let the column run into the surface in uneven tongues before the alpha falls away.
        const join=ease(rise+Math.sin(x*.48-shot)*2.3+turbulence,-16,-1);
        const cover=ease(wall,-.6,2.6)*ease(tip,-.6,5.6)*
          (1-breakup*(1-ease(cell,42,75))*.83)*join;
        if (cover<.09) continue;

        const core=clamp(1-Math.abs(x-center)/(throat+1),0,1);
        const heat=77+core**.67*82+cell*.68+(fold-73)*.37+
          mass*16-progress*21-Math.max(0,2-wall)*14-spreading*23;
        const [r,green,b]=lavaTemperatureColor(heat);
        const p=row+(x+jetOriginX)*4;
        pixels[p]=r;
        pixels[p+1]=green;
        pixels[p+2]=b;
        pixels[p+3]=Math.round(255*cover*mass);
      }
    }
    buffer.putImageData(image,0,0);
    g.globalAlpha=opacity;
    g.imageSmoothingEnabled=false;
    g.drawImage(art,-jetOriginX,-jetOriginY);
  };
}

function createVentFootprint() {
  const halfWidth=53, halfHeight=21;
  const art=canvas(halfWidth*2,halfHeight*2), buffer=art.getContext('2d');
  const image=buffer.createImageData(art.width,art.height), pixels=image.data;
  const sample=createLavaCrustSampler();

  return (g,phase,strength,opacity,seed)=>{
    const charge=ease(phase,-.78,0)*(1-ease(phase,.02,.38));
    const pulse=ease(phase,-.06,.10)*(1-ease(phase,.21,1.42));
    const energy=Math.max(charge*.63,pulse);
    if (energy<.02) return;
    const spread=(24+pulse*17)*strength;
    const depth=(8+pulse*7)*strength;
    pixels.fill(0);
    for (let row=0;row<art.height;row++) {
      const y=row-halfHeight-1;
      for (let col=0;col<art.width;col++) {
        const x=col-halfWidth;
        const radius=Math.hypot(x/spread,y/depth);
        if (radius>1.17) continue;
        const grain=sample((x-phase*20)*2.1+seed,(y+phase*13)*3.1);
        const ripple=Math.sin(radius*15.3-phase*21+(grain-68)*.045);
        const edge=radius+(grain-70)*.0027;
        const fade=1-ease(edge,.32,1.12);
        const hot=104+grain*.71+(1-radius)*32+ripple*17+pulse*22;
        const [r,green,b]=lavaTemperatureColor(hot);
        const i=(row*art.width+col)*4;
        pixels[i]=r;
        pixels[i+1]=green;
        pixels[i+2]=b;
        pixels[i+3]=Math.round(238*fade*energy*(.69+.31*ripple**2));
      }
    }
    buffer.putImageData(image,0,0);
    g.globalAlpha=opacity;
    g.drawImage(art,-halfWidth,-halfHeight);
  };
}

function drawImpact(g,phase,strength,opacity,seed) {
  for (let wave=0;wave<3;wave++) {
    const age=phase-wave*.13;
    if (age<0 || age>.82) continue;
    const radius=(9+age*64)*strength;
    const force=opacity*(1-age/.82)**1.6*(wave===0?.79:.46);
    for (let i=0;i<41;i++) {
      const angle=i*tau/41;
      const ridge=Math.sin(angle*7+wave*2+seed);
      if (ridge<-.23 || Math.sin(i*2.23+seed+age*10)<-.67) continue;
      const x=Math.cos(angle)*(radius+ridge*2.4)+age*4;
      const y=Math.sin(angle)*radius*.28+ridge*1.4+age*3;
      g.globalAlpha=force*(.66+.34*Math.sin(angle*3+seed)**2);
      pixel(g,x,y,2+(i%3),i%7===0?2:1,i%4===0?'#ffd173':'#f77f36');
    }
  }
}

export function createIslandEruption() {
  const amber=makeHalo('255,99,26'), soot=makeHalo('62,32,40');
  const drawJet=createVerticalJet(), drawSpray=createIslandSpray();
  const drawFootprint=createVentFootprint();
  const random=randomFrom(32147);
  const wisps=Array.from({length:6},(_,i)=>({
    delay:.17+i*.063, lane:(random()-.5)*54, height:21+random()*32, width:17+random()*18
  }));

  function drawSurface(g,{x,y},phase,strength=1) {
    if (phase<-.8 || phase>=1.45) return;
    g.save();
    g.translate(Math.round(x),Math.round(y));
    const opacity=g.globalAlpha;
    const seed=x%257;
    drawFootprint(g,phase,strength,opacity,seed);
    const charge=ease(phase,-.8,0)*(1-ease(phase,0,.37));
    const ignition=ease(phase,-.06,.09)*(1-ease(phase,.22,1.10));
    g.globalAlpha=opacity*(charge*.38+ignition*.59);
    g.drawImage(amber,-47*strength,-15*strength,94*strength,34*strength);
    drawImpact(g,phase,strength,opacity*.85,seed);
    g.restore();
  }

  function drawPlume(g,{x,y,drift=0},phase,strength=1) {
    if (phase<0 || phase>=duration) return;
    g.save();
    g.translate(Math.round(x),Math.round(y));
    const opacity=g.globalAlpha;
    const seed=x%257;
    for (const wisp of wisps) {
      const age=phase-wisp.delay;
      if (age<0 || age>1.24) continue;
      const fade=Math.sin(age/1.24*Math.PI)**1.25;
      const width=wisp.width+age*25;
      const dx=(wisp.lane+drift*18)*age, dy=-(wisp.height*(.42+age)+age*23)*strength;
      g.globalAlpha=opacity*fade*.36;
      g.drawImage(soot,dx-width/2,dy-width*.38,width,width*.76);
    }

    drawJet(g,phase,strength,opacity,seed);
    g.globalAlpha=opacity;
    drawSpray(g,phase,strength,seed);
    g.restore();
  }
  return {drawSurface,drawPlume};
}
