// Run from the repository root with node scripts/chat-load.mjs.
// Only temporary accounts on our own loopback server are used.
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import WebSocket from 'ws';
import {seedLegacyAccounts} from '../tests/helpers/seed.js';

const count=40, peers=[], times=[], sent=new Map();
let errors=0;
const dir=await mkdtemp(join(tmpdir(),'truyen-am-'));
const {cookies,file}=await seedLegacyAccounts(dir,Array.from({length:count},(_,i)=>({
  username:'testchat'+i,progress:{tier:'luyen-khi-3'}
})));
const server=spawn(process.execPath,['scripts/serve.mjs'],{
  env:{HOST:'127.0.0.1',PORT:'0',GAME_DATA_FILE:file},stdio:['ignore','pipe','inherit']
});
async function connect(base,cookie) {
  const headers={cookie,'content-type':'application/json'};
  const {account}=await (await fetch(base+'/api/account',{headers})).json();
  const tab=randomUUID(),session=account.session;
  const claim=await fetch(base+'/api/play',{method:'POST',headers:{...headers,'X-Game-Session':session,'X-Game-Tab':tab},
    body:JSON.stringify({action:'claim'})});
  if (!claim.ok) throw Error('claim '+claim.status);
  const ws=new WebSocket(base.replace('http:','ws:')+'/ws?'+new URLSearchParams({tab,session}),{headers:{cookie}});
  const send=data=>ws.send(JSON.stringify(data));
  const received=new Set();
  peers.push({ws,send,received});
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('World sync timed out')),15000);
    ws.on('error',reject);
    ws.on('open',()=>{
      send({t:'map',m:'tong-mon'});
      send({t:'s',m:'tong-mon',x:810,y:172,d:2,st:0,f:0,da:0,w:null});
    });
    ws.on('message',raw=>{
      const data=JSON.parse(raw);
      if (data.t==='w' && data.me) {clearTimeout(timer);resolve();}
      if (data.t!=='social') return;
      if (data.error) errors++;
      if (data.post && sent.has(data.post.text)) {
        times.push(performance.now()-sent.get(data.post.text));
        received.add(data.post.text);
      }
    });
  });
}

try {
  const [line]=await once(server.stdout,'data',{signal:AbortSignal.timeout(15000)});
  const base=line.toString().trim();
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw Error('Invalid local address');
  await Promise.all(Object.values(cookies).map(cookie=>connect(base,cookie)));
  for (const channel of ['world','map','world']) {
    for (const {send} of peers) {
      const text='Xin chào '+sent.size;
      sent.set(text,performance.now());
      send({t:'social',op:'post',channel,text});
    }
    await delay(1700);
  }
  times.sort((a,b)=>a-b);
  console.log({clients:peers.length,errors,received:times.length,expected:sent.size*count,p95Ms:times[Math.floor(times.length*.95)]});
  if (errors || times.length!==sent.size*count || peers.some(p=>p.received.size!==sent.size)) process.exitCode=1;
} finally {
  for (const p of peers) p.ws.terminate();
  if (server.exitCode===null && server.signalCode===null) {
    const closed=once(server,'exit');
    server.kill();
    await closed;
  }
  await rm(dir,{recursive:true,force:true});
}
