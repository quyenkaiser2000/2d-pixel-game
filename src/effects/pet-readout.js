import {petSkillName} from '../characters/linh-thu.js';
import {graphics} from '../engine/graphics.js';

const colors={crane:'#fff2a3',tiger:'#ffbe7a',deer:'#94ffc0',kun:'#8aedff'};

// Use the local animation clock. Server timestamps can repeat across many snapshots.
export function updatePetReadout(actor,events,now) {
  const labels=actor.labels??=[];
  while(labels.length&&now-labels[0].start>=1) labels.shift();
  if(!events) return;
  for(const e of events){
    if(e.at<actor.labelAt||e.at===actor.labelAt&&e.id<=actor.labelId) continue;
    actor.labelAt=e.at;
    actor.labelId=e.id;
    let lane=0;
    while(labels.some(l=>l.lane===lane&&Math.abs(l.x-e.x)<150&&Math.abs(l.y-e.y)<26)) lane++;
    labels.push({...e,start:now,lane});
  }
}

export function drawPetReadout(ctx,pet,project,now,reduced) {
  if(!graphics.damageText||!pet?.labels?.length) return;
  for(const e of pet.labels){
    const age=now-e.start;
    const [x,y]=project(e.x,e.y);
    const color=colors[pet.kind];
    const amount=e.heal?'+'+e.heal:e.shield?'Khiên +'+e.shield:e.damage===0?'Đỡ':
      e.damage?(e.critical?'Bạo kích −':'−')+e.damage:'';
    const skill=petSkillName(pet.kind,e.i);
    ctx.save();
    // Flip to the left of targets close to the right edge, including zoomed maps.
    const transform=ctx.getTransform();
    const right=(ctx.canvas.width-transform.e)/transform.a;
    const left=-transform.e/transform.a;
    const numberFont=e.critical?'bold 16px serif':'bold 14px serif';
    ctx.font=numberFont;
    const amountWidth=ctx.measureText(amount).width;
    ctx.globalAlpha*=Math.min(1,(1-age)*4);
    ctx.font='bold 11px serif';
    ctx.textAlign='left';
    ctx.lineJoin='round';
    const width=Math.ceil(ctx.measureText(skill).width)+22;
    const full=width+amountWidth+6;
    const start=x+36+full<=right?x+36:Math.max(left+3,x-36-full);
    ctx.translate(Math.round(start),Math.round(y-50-e.lane*25-(reduced?0:age*16)));
    ctx.fillStyle='#081d28ee';
    ctx.fillRect(-2,-12,width,16);
    ctx.fillStyle=color;
    ctx.fillRect(-2,-12,2,16);
    // Pixel paw identifies companion attacks, including ordinary hits.
    ctx.fillRect(4,-5,7,4);
    ctx.fillRect(3,-8,2,2);
    ctx.fillRect(6,-10,2,3);
    ctx.fillRect(9,-9,2,3);
    ctx.fillText(skill,15,0);
    if(amount){
      ctx.font=numberFont;
      ctx.strokeStyle='#101723';
      ctx.lineWidth=3;
      ctx.fillStyle=e.heal?'#84ffad':e.shield?'#95efff':e.critical?'#ffdc65':'#fff0cd';
      ctx.strokeText(amount,width+2,1);
      ctx.fillText(amount,width+2,1);
    }
    ctx.restore();
  }
}
