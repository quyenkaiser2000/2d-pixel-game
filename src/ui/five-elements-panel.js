import {convergence,fiveElements} from '../skills/five-elements.js';

const art=new URL('../../assets/ui/ngu-hanh/',import.meta.url);
const asset=file=>new URL(file,art).href;
const growthFrames=[510,820,1160,1510,1850,2190];
const lastFrame=growthFrames.length-1;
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
      <span data-convergence-status aria-live="polite"></span>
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
          <div class="convergence-tree">
            ${growthFrames.map((_,index)=>`<img src="${asset(`cay-linh-can-${index+1}.webp`)}" alt="" data-tree-frame="${index}">`).join('')}
          </div>
          <img src="${asset('seed.webp')}" class="convergence-seed" alt="">
          <span class="convergence-root-light"></span>
        </div>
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
      <button type="button" data-convergence-replay hidden>Thức tỉnh</button>
    </footer>
    <details>
      <summary>Hiệu ứng từng hành</summary>
      <ul>${fiveElements.map(({id,name,effect})=>`
        <li data-root-element="${id}"><b>${name}</b> ${effect}</li>`).join('')}</ul>
    </details>
  </article>`;

export function bindFiveElementsPanel(stage, awaken) {
  const status=stage.querySelector('[data-convergence-status]');
  const hint=stage.querySelector('[data-convergence-hint]');
  const replay=stage.querySelector('[data-convergence-replay]');
  const list=[...stage.querySelectorAll('ol li')];
  const motes=[...stage.querySelectorAll('[data-flow]')];
  const petals=[...stage.querySelectorAll('[data-convergence-flower]')];
  const treeFrames=[...stage.querySelectorAll('[data-tree-frame]')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let roots, awakened=false, pending=false, frameId, treeFrame=-1;

  function showTreeFrame(index) {
    if (treeFrame===index) return;
    treeFrames[treeFrame]?.removeAttribute('data-visible');
    treeFrames[index]?.setAttribute('data-visible','');
    treeFrame=index;
  }

  function finishRitual() {
    if (!stage.dataset.convergenceRitual) return;
    cancelAnimationFrame(frameId);
    showTreeFrame(lastFrame);
    delete stage.dataset.convergenceRitual;
    update(roots,awakened);
  }

  function playRitual() {
    if (!stage.getClientRects().length || reduced.matches) return;
    stage.dataset.convergenceRitual='growing';
    replay.disabled=true;
    status.textContent='Đang thức tỉnh';
    showTreeFrame(-1);
    const start=performance.now();

    function advance(now) {
      if (!stage.getClientRects().length || now-start>=3050) { finishRitual(); return; }
      const index=growthFrames.findLastIndex(at=>now-start>=at);
      showTreeFrame(index);
      frameId=requestAnimationFrame(advance);
    }

    frameId=requestAnimationFrame(advance);
  }

  stage.closest('dialog')?.addEventListener('close',finishRitual);

  function update(owned, active=false, testing=false) {
    roots=owned;
    awakened=Boolean(active && owned.size===5);
    stage.dataset.convergenceReady=String(awakened);
    if (!stage.dataset.convergenceRitual) showTreeFrame(awakened?lastFrame:-1);
    status.textContent=stage.dataset.convergenceRitual?'Đang thức tỉnh':awakened?'Đã thức tỉnh':owned.size===5?'Đủ 5 linh căn':`${owned.size}/5 linh căn`;
    hint.textContent=awakened?'Kỹ năng trúng quái tích từng hành. Đủ năm hành, sen nổ ngay dưới chân.'
      :owned.size===5?'Bấm Thức tỉnh để kích hoạt Ngũ Hành Quy Nguyên.':'Mở đủ năm linh căn để thức tỉnh.';
    replay.hidden=owned.size!==5 || testing;
    replay.disabled=pending || Boolean(stage.dataset.convergenceRitual);
    replay.textContent=awakened?'Xem lại thức tỉnh':'Thức tỉnh';
    for (const [index,entry] of fiveElements.entries()) {
      const lit=owned.has(entry.id);
      list[index].dataset.owned=String(lit);
      list[index].setAttribute('aria-label',`${entry.name} · ${lit?'Đã mở':'Chưa mở'}`);
      motes[index].hidden=!lit;
      petals[index].dataset.owned=String(lit);
    }
  }

  replay.addEventListener('click',async()=>{
    if (pending || stage.dataset.convergenceRitual || roots?.size!==5) return;
    if (awakened) { playRitual(); return; }
    pending=true;
    stage.dataset.convergenceCharging='true';
    replay.disabled=true;
    status.textContent='Đang hội tụ';
    try {
      if (!await awaken?.()) return;
      update(roots,true);
      playRitual();
    } finally {
      pending=false;
      delete stage.dataset.convergenceCharging;
      update(roots,awakened);
    }
  });

  return update;
}
