// Timers on a hidden page are throttled to once a second or slower, and animation
// frames stop. A worker keeps an even beat so travel and map loading continue.
let timer;

self.addEventListener('message',({data})=>{
  clearInterval(timer);
  timer=data.interval>0 ? setInterval(()=>self.postMessage(0),data.interval) : undefined;
});
