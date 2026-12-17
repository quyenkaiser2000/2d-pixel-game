import {createLakeSampler} from './moon-ripples.js';

let sample;
self.onmessage=({data})=>{
  if(data.source) {
    sample=createLakeSampler(data.source,data.drops);
    self.postMessage({ready:true});
    return;
  }
  const {key,time,out}=data;
  sample(out,time);
  self.postMessage({key,out},[out.buffer]);
};
