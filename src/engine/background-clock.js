// Calls onTick(now) every `interval` ms while started, even when the tab is hidden.
// Uses a worker for the beat and falls back to setInterval where workers fail.
export function createBackgroundClock(onTick,interval=100) {
  let worker, fallback, running=false;

  function useFallback() {
    worker?.terminate();
    worker=undefined;
    if(running) fallback??=setInterval(()=>onTick(performance.now()),interval);
  }

  function start() {
    if(running) return;
    running=true;
    if(!worker && !fallback && typeof Worker!=='undefined') {
      try {
        worker=new Worker(new URL('./background-clock-worker.js',import.meta.url),{type:'module'});
        worker.addEventListener('message',()=>{ if(running) onTick(performance.now()); });
        worker.addEventListener('error',event=>{
          event.preventDefault();
          useFallback();
        });
      } catch {
        worker=undefined;
      }
    }
    if(worker) worker.postMessage({interval});
    else useFallback();
  }

  function stop() {
    running=false;
    worker?.postMessage({interval:0});
    clearInterval(fallback);
    fallback=undefined;
  }

  return {start,stop};
}
