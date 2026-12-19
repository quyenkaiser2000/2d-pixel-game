// Each row is one logical pixel. The profile stays readable at HUD scale.
const bodies={
 tiger:[
 '                   k  k',
 '  kk              kakak',
 ' kbk           kkkabbbkk',
 '  kbkk  kkkkkkkabkbbkack',
 '   kbbkkabkabkabkbbbcbbbk',
 '    kkkaabkabkabkbbccccck',
 '     kabbbbabbbbaccckkk',
 '     kbbbaccccbbaack',
 '     kabakk  kkaabk',
 '    kabak      kabk',
 '   kbbkak      kabkk',
 '   kcckkcc     kccck'],
 deer:[
 '                 a  a   a',
 '                 aa a  aa',
 '                  aaa aa',
 '              kk    aaa',
 '              kbbkkaabkk',
 '                kabbkcbkk',
 '               kabbbcccbk',
 '  cck         kabbckkkkk',
 '   kbbkkkkkkkkaabck',
 '   kabcbcbabbabbck',
 '   kabbbabbccccck',
 '   kbakkkkkkakak',
 '   kaak     akak',
 '  ak  ak    ak ak',
 '  ck   ck   ck ck'],
 crane:[
 '   c',
 '   bcc',
 '   abbcc',
 '    abbccc       dkk',
 '    kabbbcc     kcbckaaaa',
 '     kabbbcc    kck',
 '  cc  kabbbcc   kck',
 '   bcckabbbcck kck',
 'kkkkabbabbbcccccck',
 '   kkkaaaabccccck',
 '       kkaakkkk',
 '        a  a',
 '       a    a',
 '      aa    aa'],
 kun:[
 '  bb     c',
 '  abb   cc     bbb',
 '   abbbcc    abbcccckk',
 '    kaackkkkabbcbbbbbbk',
 '     kabbbabbcbbbdcbbcck',
 '      kabbabbbbbbbbbkcbk',
 '      kabbbcccccccccbbbk',
 '     kabbbcccccccccccck',
 '   kkabkkkabbcccccckkk',
 '   kabk  kabbbkkkkk',
 '   kk   kabkk',
 '        kk']
};
const crowns={
 tiger:[['    c    c','  cabc  cac',' caaacccaaac'],['a     a','aa   aa','daa aad',' ddadd ']],
 crane:[['       c','   c  cc',' cccccc','bbbbbb'],[' c    c    c','  bcc  bccc','   aabbcc']],
 deer:[['  d   d',' bdb bdb','  c   c'],['   cccc','  cb','  cb','   cccc']],
 kun:[['  c    c','  bc   bc','  bcc  bcc',' abbbcabbc'],['   aaaaa','  abdd**a',' abdd**bba','abbbbbbbba']]
};
const colors={
 tiger:[['52669a','cde4ff','fffbe5','ffc549'],['8f254b','ed5056','ffd097','ffc241']],
 deer:[['25795f','74de8d','fff5ac','ffae60'],['614cb0','bcaaff','f9fcff','7fffff']],
 crane:[['bb7043','ffd992','fffef0','ef4747'],['276898','5bcce7','e4feff','fcbb74']],
 kun:[['216692','37cfd2','bffff7','ffe372'],['463e89','8876df','f1dcff','78faff']]
};
export function drawSpirit(ctx,kind,path,x,y,scale=1,frame=0) {
  const i=path===2?1:0;
  const [a,b,c,d]=colors[kind][i].map(hex=>'#'+hex);
  const ink={k:'#192037',a,b,c,d,'*':'#ffffff'};
  const rows=bodies[kind];
  function paint(lines,dx,dy) {
    lines.forEach((line,v)=>{
      for(let u=0;u<line.length;u++) if (ink[line[u]]) {
        ctx.fillStyle=ink[line[u]];
        ctx.fillRect(dx+u,dy+v,1,1);
      }
    });
  }
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  ctx.scale(scale,scale);
  const top=-rows.length+(frame%2);
  paint(rows,-12,top);
  const crest=crowns[kind][i];
  paint(crest,kind==='deer'?5:kind==='tiger'?1:-8,top-crest.length+(kind==='tiger'?3:1));
  ctx.restore();
}

export function drawLinkPulse(ctx,hero,project,time,reduced) {
  const pulse=hero.linkPulse;
  if (!pulse) return;
  const t=(time-pulse.start)/.65;
  if (t<0 || t>=1) return;
  const {kind,path}=pulse;
  const [x,y]=project(pulse.x,pulse.y);
  ctx.save();
  ctx.globalAlpha*=Math.min(1,(1-t)*3);
  if (!reduced) {
    ctx.fillStyle='#'+colors[kind][path===2?1:0][2];
    for(let j=0;j<24;j++) {
      const u=j/24,phase=u*Math.PI*2+t,r=9+t*22;
      let dx=Math.cos(phase)*r,dy=Math.sin(phase)*r*.55;
      if(kind==='tiger'){dx=(j%3-1)*7+Math.floor(j/3)*3-11;dy=Math.floor(j/3)*3-20+t*12;}
      if(kind==='deer') dy-=32*t;
      if(kind==='crane') {dx*=1.5;dy-=dx*.4;}
      ctx.fillRect(Math.round(x+dx),Math.round(y+dy),3,2);
    }
  }
  drawSpirit(ctx,kind,path,x,y-29-(reduced?0:Math.sin(t*Math.PI)*9),1,Math.floor(t*4));
  ctx.restore();
}
