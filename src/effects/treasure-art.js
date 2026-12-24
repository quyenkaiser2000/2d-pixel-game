/* Hình vẽ tay của pháp bảo trong assets/effects/phap-bao, tải khi cần.
   sheets: tên -> [rộng ô, cao ô, số cột, x neo, y neo]; điểm neo đặt trùng gốc toạ độ khi vẽ. */
export function createTreasureArt(prefix,sheets) {
  const images=new Map();
  function sheet(name) {
    if (typeof Image==='undefined') return;
    if (!images.has(name)) {
      const image=new Image();
      image.src=new URL(`../../assets/effects/phap-bao/${prefix}-${name}.webp`,import.meta.url).href;
      images.set(name,image);
    }
    return images.get(name);
  }
  return {
    load() { for (const name in sheets) sheet(name); },
    ready() { return Promise.all(Object.keys(sheets).map(name=>sheet(name)?.decode?.())); },
    // tall: chỉ lấy phần dưới của ô, cao chừng này điểm ảnh gốc. stretch: hệ số cao so với rộng.
    cell(g,name,frame,opacity,scale,{x=0,lift=0,tall,stretch=1}={}) {
      const image=sheet(name), [w,h,columns,ax,ay]=sheets[name];
      if (!(opacity>0) || !image?.complete || !image.naturalWidth) return;
      const top=tall ? Math.max(0,ay-tall) : 0, alpha=g.globalAlpha;
      g.globalAlpha=alpha*Math.min(1,opacity);
      g.drawImage(image,frame%columns*w,Math.floor(frame/columns)*h+top,w,h-top,
        x-ax*scale,(top-ay)*scale*stretch-lift,w*scale,(h-top)*scale*stretch);
      g.globalAlpha=alpha;
    }
  };
}
export const span=(t,start,end)=>Math.min(1,Math.max(0,(t-start)/(end-start)));
export const ease=t=>t*t*(3-2*t);
