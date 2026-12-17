// Pixel sprites use short text codes so old clients and plain text logs stay readable.
export const faces=['cười','mến','ngầu','khóc','giận','ngủ','ngạc nhiên','nháy mắt'];
const fur=['#ffcf75','#ffb9ad','#8adcd1','#a1d6ff','#ff8a64','#c7baff','#f6e7c1','#ffc47d'];
const ink='#251a29';
export function face(i) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=18;
  canvas.title=faces[i];
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',faces[i]);
  canvas.className='s-face';
  const c=canvas.getContext('2d');
  const dot=(x,y,w=1,h=1,color=ink)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const pair=(x,y,w,h,color)=>{dot(x,y,w,h,color);dot(18-x-w,y,w,h,color);};
  const color=fur[i];
  for (const [x,y,w,h] of [[2,1,3,7],[3,2,4,5],[1,6,8,8],[2,5,7,10],[4,4,5,12],[6,4,3,13]]) pair(x,y,w,h);
  pair(3,2,1,5,color);pair(4,3,1,4,color);pair(4,4,2,3,'#ed8174');
  dot(2,7,14,6,color);dot(3,6,12,8,color);dot(5,5,8,10,color);
  dot(6,13,6,3,'#fff1c9');dot(4,12,10,2,'#fff1c9');
  dot(7,5,4,1,'#fff6ca');pair(3,11,2,1,'#fa7566');
  if (i===1) {
    for(const x of [3,10]) {
      for (const d of [0,3]) dot(x+d,8,2,1,'#dc2349');
      dot(x,9,5,1,'#dc2349');dot(x+1,10,3,1,'#dc2349');dot(x+2,11,1,1,'#dc2349');
    }
  } else if (i===2) {
    dot(2,8,14,2);pair(4,10,4,1);pair(5,8,1,2,'#b1f5ff');
  } else if (i===0 || i===7) {
    dot(4,9,3,1);dot(5,8);
    if (i===0) {dot(11,9,3,1);dot(12,8);} else dot(11,8,2,3);
  } else if (i===5) pair(4,10,3,1);
  else {
    pair(5,8,2,3);pair(5,8,1,1,'#fff');
    if(i===3)pair(5,11,2,4,'#40bcff');
    if(i===4){pair(4,7,2,1);pair(6,8,2,1);}
  }
  if(i===0 || i===6) {dot(7,11,4,3);dot(8,13,2,1,'#ff8294');}
  else {dot(8,12,2,1);pair(7,i===3||i===4?13:11,1,1);}
  return canvas;
}
export function richText(text) {
  const span=document.createElement('span');
  for (const part of text.split(/(\[[^\]]{1,14}\])/u)) {
    const index=part.startsWith('[')?faces.indexOf(part.slice(1,-1)):-1;
    span.append(index<0?part:face(index));
  }
  return span;
}
