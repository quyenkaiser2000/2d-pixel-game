export function plantBend(item, reducedMotion) {
  if (!(item.sway>0)) return 0;
  const left=item.sway/item.swayDuration;
  const age=item.swayDuration-item.sway;
  const recoil=Math.sin(age*14)*left**1.5;
  return item.windDirection*(Math.min(1,age*17)*left*.60+recoil*.70)
    *item.windStrength*(reducedMotion?.53:1);
}
