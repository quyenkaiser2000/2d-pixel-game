import {drawConvergence,loadConvergenceArt} from '../effects/five-elements-fx.js';
import {convergence,fiveElements} from '../skills/five-elements.js';

const art=new URL('../../assets/ui/ngu-hanh/',import.meta.url);
const asset=file=>new URL(file,art).href;
const flowers=[
  {x:78,y:31,w:9,h:8,path:'shape(from 78% 34%, curve to 63% 45% with 79% 56% / 68% 42%, curve to 51% 58% with 57% 43% / 54% 49%)'},
  {x:21,y:31,w:9,h:8,path:'shape(from 21% 34%, curve to 35% 47% with 22% 45% / 26% 48%, curve to 51% 58% with 42% 45% / 40% 55%)'},
  {x:13,y:53,w:10,h:9,path:'shape(from 13% 55%, curve to 29% 53% with 21% 67% / 24% 51%, curve to 51% 58% with 36% 53% / 33% 61%)'},
  {x:31,y:74,w:12,h:11,path:'shape(from 31% 77%, curve to 46% 68% with 36% 78% / 46% 73%, curve to 51% 58% with 47% 62% / 48% 60%)'},
  {x:85,y:57,w:10,h:10,path:'shape(from 85% 61%, curve to 66% 63% with 82% 70% / 71% 68%, curve to 51% 58% with 60% 58% / 55% 60%)'}
];

export const fiveElementsMarkup=`
  <article class="convergence-card" aria-labelledby="convergence-heading">
    <header>
      <h3 id="convergence-heading">Ngũ Hành Quy Nguyên</h3>
      <span data-convergence-status></span>
    </header>
    <div class="convergence-art">
      <div class="convergence-scene">
        <div class="convergence-illustration" aria-hidden="true">
          <img src="${asset('tranh-ngu-hanh.webp')}" class="convergence-awakened" alt="">
          <img src="${asset('ho-tinh-tuc.webp')}" class="convergence-dormant" alt="">
          ${fiveElements.map(({id,color},index)=>{
            const {x,y,w,h,path}=flowers[index];
            return `<span class="convergence-flower" data-convergence-flower="${id}" style="--flower-x:${x}%;--flower-y:${y}%;--flower-w:${w}%;--flower-h:${h}%"></span>
              <span class="convergence-light" data-flow="${id}" style="--path:${path};--shine:${color};--delay:-${(index*.47).toFixed(2)}s" hidden><i></i><i></i></span>`;
          }).join('')}
          <img src="${asset('seed.webp')}" class="convergence-seed" alt="">
        </div>
        <canvas class="convergence-replay" width="640" height="400" aria-hidden="true" hidden></canvas>
      </div>
      <ol aria-label="Thứ tự kích hoạt khi giao chiến">
        ${fiveElements.map(({id,name,effect})=>`
          <li data-root-element="${id}" title="${effect}">
            <span class="spirit-root-glyph" aria-hidden="true"></span>${name}
          </li>`).join('')}
      </ol>
    </div>
    <footer>
      <p data-convergence-hint></p>
      <p><strong>${convergence.damage*100}% Công kích</strong> · Tầm Kiếm Vực · Choáng quái thường 2 giây</p>
      <button type="button" data-convergence-replay hidden>Xem thức tỉnh</button>
    </footer>
    <details>
      <summary>Hiệu ứng từng hành</summary>
      <ul>${fiveElements.map(({id,name,effect})=>`
        <li data-root-element="${id}"><b>${name}</b> ${effect}</li>`).join('')}</ul>
    </details>
  </article>`;

export function bindFiveElementsPanel(stage) {
  const canvas=stage.querySelector('canvas');
  const g=canvas.getContext('2d');
  const status=stage.querySelector('[data-convergence-status]');
  const hint=stage.querySelector('[data-convergence-hint]');
  const replay=stage.querySelector('[data-convergence-replay]');
  const list=[...stage.querySelectorAll('ol li')];
  const motes=[...stage.querySelectorAll('[data-flow]')];
  const petals=[...stage.querySelectorAll('[data-convergence-flower]')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let signature, frame;

  function stop() {
    cancelAnimationFrame(frame);
    frame=undefined;
    canvas.hidden=true;
  }

  replay.addEventListener('click',()=>{
    stop();
    loadConvergenceArt();
    const start=performance.now();
    const hero={ngBurst:{x:0,y:0,at:start+140}};
    canvas.hidden=false;
    function animate(now) {
      if (!stage.getClientRects().length || !hero.ngBurst) { stop(); return; }
      g.clearRect(0,0,canvas.width,canvas.height);
      if (now>=hero.ngBurst.at) {
        g.save();
        g.translate(canvas.width*.5,canvas.height*.55);
        g.scale(.91,.77);
        drawConvergence(g,hero,()=>[0,0],now/1000,reduced.matches,()=>{});
        g.restore();
      }
      frame=requestAnimationFrame(animate);
    }
    frame=requestAnimationFrame(animate);
  });

  return owned=>{
    const next=fiveElements.map(({id})=>+owned.has(id)).join('');
    if (next===signature) return;
    signature=next;
    stop();
    const ready=owned.size===5;
    stage.dataset.convergenceReady=String(ready);
    status.textContent=ready?'Đã thức tỉnh':`${owned.size}/5 linh căn`;
    hint.textContent=ready?'Đòn trúng quái tích từng hành. Đủ năm hành, sen nổ ngay dưới chân.':'Mở đủ năm linh căn để thức tỉnh.';
    replay.hidden=!ready;
    for (const [index,entry] of fiveElements.entries()) {
      const lit=owned.has(entry.id);
      list[index].dataset.owned=String(lit);
      list[index].setAttribute('aria-label',`${entry.name} · ${lit?'Đã mở':'Chưa mở'}`);
      motes[index].hidden=!lit;
      petals[index].dataset.owned=String(lit);
    }
    if (ready) loadConvergenceArt();
  };
}
