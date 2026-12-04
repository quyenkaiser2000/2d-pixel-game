// Stage order defines the combo. The sprite row is explicit so it can be reused.
export const techniques = [
  {
    id: 'hoanh-tram', name: 'Hoành Trảm', spriteRow: 0,
    build: .050, cue: .083, strike: .153, release: .275, chain: .298, end: .365,
    move: 9, reach: 95, lane: 30, damageMultiplier: .36, color: '#74dcb6',
    sockets: { side: [-29,-29], up: [26,-32], down: [-16,-30] },
    hit: { freeze: .038, shake: 1, particles: 12 },
    wind: { reach:154,start:6,spread:43,curve:24,lifetime:2.1,lift:58,points:19,travel:.24,
      shake:1,traceRun:9,traceWidth:.48,plantForce:.67,coverLoss:.36,cloudStyle:0,cloudForce:.48 }
  },
  {
    id: 'nghich-vu', name: 'Nghịch Vũ', spriteRow: 1,
    build: .064, cue: .106, strike: .186, release: .325, chain: .345, end: .405,
    move: 11, reach: 92, lane: 26, damageMultiplier: .48, color: '#c8fff0',
    sockets: { side: [-29,-10], up: [24,-10], down: [-16,-16] },
    hit: { freeze: .052, shake: 1, particles: 15 },
    wind: { reach:132,start:4,spread:34,curve:-33,lifetime:2.2,lift:88,points:17,travel:.26,
      shake:1.3,traceRun:9,traceWidth:.46,plantForce:.72,coverLoss:.40,cloudStyle:1,cloudForce:.55 }
  },
  {
    id: 'xuyen-tuyet', name: 'Xuyên Tuyết', spriteRow: 2, afterimage: true,
    build: .094, cue: .159, strike: .259, release: .418, chain: .52, end: .585,
    move: 27, reach: 165, lane: 17, damageMultiplier: .64, color: '#ffe9a0',
    sockets: { side: [24,-22], up: [9,-46], down: [0,-7] },
    hit: { freeze: .084, shake: 3, particles: 20 },
    wind: { reach:222,start:12,spread:21,curve:0,lifetime:2.6,lift:83,points:25,travel:.29,
      shake:2.2,traceRun:13,traceWidth:.49,plantForce:.94,coverLoss:.54,cloudStyle:0,cloudForce:.61 }
  }
];
