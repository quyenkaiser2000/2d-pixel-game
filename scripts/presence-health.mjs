const checkpointMs = 1000;

function snapshot(health) {
  const {hp,deadUntil,hurtAt,lastCombatAt}=health;
  return {hp,deadUntil,hurtAt,lastCombatAt};
}

function matches(a,b) {
  return Boolean(a && a.hp===b.hp && a.deadUntil===b.deadUntil && a.hurtAt===b.hurtAt && a.lastCombatAt===b.lastCombatAt);
}

export function createPresenceHealth({readHealth,saveHealth}={}) {
  const byAccount = new Map();
  const byHealth = new Map();

  async function acquire(accountId,maxHp) {
    if (accountId==null || !readHealth || !saveHealth) {
      return {hp:maxHp,deadUntil:0,hurtAt:0,lastCombatAt:0,meditator:null};
    }
    const key=String(accountId);
    let entry=byAccount.get(key);
    if (!entry) {
      entry={key,accountId,connections:0,updatedAt:Date.now(),saving:null,current:null,saved:null};
      byAccount.set(key,entry);
      entry.ready=Promise.resolve().then(()=>readHealth(accountId)).then(saved=>{
        entry.saved=saved;
        const hp=saved ? Math.min(maxHp,Math.max(0,saved.hp)) : maxHp;
        entry.current={
          hp,deadUntil:saved?.deadUntil || (hp===0 ? Date.now() : 0),
          hurtAt:saved?.hurtAt ?? 0,lastCombatAt:saved?.lastCombatAt ?? 0,meditator:null
        };
        if (!saved) entry.saved=snapshot(entry.current);
        byHealth.set(entry.current,entry);
        return entry.current;
      });
    }
    entry.connections++;
    try {
      return await entry.ready;
    } catch (error) {
      entry.connections--;
      if (!entry.connections) byAccount.delete(key);
      throw error;
    }
  }

  function cleanup(entry) {
    if (!entry.connections && !entry.saving && matches(entry.saved,entry.current)) {
      byHealth.delete(entry.current);
      byAccount.delete(entry.key);
    }
  }

  function checkpoint(entry,now,force=false) {
    if (entry.saving) {
      if (force) entry.flushAgain=true;
      return entry.saving;
    }
    if (!force && now-entry.updatedAt<checkpointMs) return;
    const state=snapshot(entry.current);
    if (matches(entry.saved,state)) {
      cleanup(entry);
      return;
    }
    entry.updatedAt=now;
    let succeeded=false;
    entry.saving=Promise.resolve().then(()=>saveHealth(entry.accountId,state)).then(()=>{
      entry.saved=state;
      succeeded=true;
    },error=>{
      console.error('Không lưu được HP nhân vật',error);
    }).finally(()=>{
      entry.saving=null;
      const flushAgain=entry.flushAgain || !entry.connections;
      entry.flushAgain=false;
      if (succeeded && flushAgain) return checkpoint(entry,Date.now(),true);
      cleanup(entry);
    });
    return entry.saving;
  }

  return {
    acquire,
    flush(health) {
      const entry=byHealth.get(health);
      if (entry) return checkpoint(entry,Date.now(),true);
    },
    release(health) {
      const entry=byHealth.get(health);
      if (!entry) return;
      entry.connections--;
      return checkpoint(entry,Date.now(),true);
    },
    tick(now) {
      for (const entry of byHealth.values()) checkpoint(entry,now);
    },
    flushAll() {
      return Promise.all([...byHealth.values()].map(entry=>checkpoint(entry,Date.now(),true)));
    }
  };
}
