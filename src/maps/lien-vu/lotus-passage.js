import {ellipse} from '../../engine/pixels.js';
import {arc,wash} from '../tong-mon/inlay-art.js';

// Two square frames, pink before rescue and ivory while the passage is open.
export function drawPassage(g,sheet,{x,y},open,time,still){
  if(!sheet)return;
  const t=still?0:time,cell=sheet.height;
  g.save();
  g.translate(x,y);
  ellipse(g,'#0a333964',0,-15,39,10);
  if(open)wash(g,0,-12,65,30,'#51f7c577');
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality='high';
  g.drawImage(sheet,open?cell:0,0,cell,cell,-46,-75+Math.sin(t*1.6),92,92);
  for(const side of [0,Math.PI])
    arc(g,0,-15,42+Math.sin(t)*2,12,side+.16,side+1.3,'#abe3db85',.8);
  if(open)for(let i=0;i<8;i++){
    const f=(t*.32+i*.37)%1;
    ellipse(g,'#ffefaf',Math.sin(i*2.3)*39+Math.sin(t+i)*4,-12-f*34,1,1.2);
  }
  g.restore();
}
