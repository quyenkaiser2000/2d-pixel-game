// Pixel layers follow the shoulder of each pose, including crouch and flight.
const crests=[
  [],
  ['...aaa......','..ahhha.....','.ahhhhha....','abhccchba...','abbcccbbba..','.abbbbbaaa..','..ahchba....','...ahba.....','....aa......'],
  ['......h....h...','..h..hc...hc...','..c..hc..hcb...','..bc.hcbhcb...h','.hbchccbcbb.hc.','..bcccccccbcb..','...bbchccbbb...','.....bbbbb.....'],
  ['h.....h.....h','hc...hhh...ch','.ch..hch..hc.','.hchhccchhch.','.bcchchchccb.','..bbbbcbbbb..','..ahhhchhha..','...abbhbba...','....abcba....','.....aba.....']
];
const palettes=[{}, {a:'#153049',b:'#23766c',c:'#56fbd6',h:'#e6fffd'},
  {b:'#50276a',c:'#c278ec',h:'#fff1fd'}, {a:'#562123',b:'#ad5524',c:'#ffbe33',h:'#fff5a1'}];
const layers=new Map();
export function regalia(ctx,rank,pose,frame) {
  if (!rank) return;
  let layer=layers.get(rank);
  if (!layer) {
    layer=document.createElement('canvas');
    layer.width=16; layer.height=10;
    const paint=layer.getContext('2d');
    crests[rank].forEach((row,y)=>[...row].forEach((part,x)=>{
      if (part==='.') return;
      paint.fillStyle=palettes[rank][part];
      paint.fillRect(x,y,1,1);
    }));
    layers.set(rank,layer);
  }
  const y=pose==='base'?[0,6,15,7][frame]:pose==='tween'?8:4;
  ctx.imageSmoothingEnabled=false;
  if (rank===1) ctx.drawImage(layer,0,-33+y,21,14);
  if (rank===2) ctx.drawImage(layer,-14,-42+y*.55,28,19);
  if (rank===3) {
    ctx.drawImage(layer,9,-53+y,21,14);
    ctx.drawImage(layer,-3,-36+y*.65,18,12);
  }
}
