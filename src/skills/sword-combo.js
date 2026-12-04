// Stage order defines the combo. The sprite row is explicit so it can be reused.
export const techniques = [
  {
    id: 'hoanh-tram', name: 'Hoành Trảm', spriteRow: 0,
    build: .050, cue: .083, strike: .153, release: .275, chain: .298, end: .365,
    move: 9, reach: 95, lane: 30, damageMultiplier: .36, color: '#8be9da',
    sockets: { side: [-29,-29], up: [26,-32], down: [-16,-30] },
    hit: { freeze: .038, shake: 1, particles: 19 },
    glow: [61,-32,49],
    arc: { x:40,y:-31,rx:83,ry:41,start:1.97,end:-.72,width:20,edge:'#144757',body:'#3cadaf',core:'#e5fff4' },
    wind: { reach:154,start:6,spread:79,curve:24,lifetime:3.4,lift:83,points:19,travel:.24,
      shake:4,traceRun:12,traceWidth:.70,plantForce:1.13,coverLoss:.76,cloudStyle:0,cloudForce:1.06 }
  },
  {
    id: 'nghich-vu', name: 'Nghịch Vũ', spriteRow: 1,
    build: .064, cue: .106, strike: .186, release: .325, chain: .345, end: .405,
    move: 11, reach: 92, lane: 26, damageMultiplier: .48, color: '#d2c9ff',
    sockets: { side: [-29,-10], up: [24,-10], down: [-16,-16] },
    hit: { freeze: .052, shake: 1, particles: 24 },
    glow: [61,-56,49],
    arc: { x:13,y:-42,rx:84,ry:69,start:1.28,end:-1.18,width:22,edge:'#392965',body:'#a181eb',core:'#f7ecff' },
    wind: { reach:132,start:4,spread:59,curve:-33,lifetime:3.2,lift:159,points:17,travel:.26,
      shake:5,traceRun:12,traceWidth:.55,plantForce:1.13,coverLoss:.82,cloudStyle:1,cloudForce:1.23 }
  },
  {
    id: 'xuyen-tuyet', name: 'Xuyên Tuyết', spriteRow: 2, afterimage: true,
    build: .094, cue: .159, strike: .259, release: .418, chain: .52, end: .585,
    move: 27, reach: 165, lane: 17, damageMultiplier: .64, color: '#ffe6a3',
    sockets: { side: [24,-22], up: [9,-46], down: [0,-7] },
    hit: { freeze: .084, shake: 3, particles: 31 },
    glow: [96,-32,69],
    wind: { reach:222,start:12,spread:29,curve:0,lifetime:4.4,lift:111,points:25,travel:.29,
      shake:8,traceRun:16,traceWidth:.73,plantForce:1.38,coverLoss:.94,cloudStyle:0,cloudForce:1.06 }
  }
];
