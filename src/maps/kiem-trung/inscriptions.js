// Individual brush strokes in a 32×32 square. Do not mirror the inscription
// when the stone or its carved ornaments face the opposite way.
const strokes=[
  // 劍
  'M1 11L11 2L21 10 M6 10H16 M3 14V20H9V14H3 M13 14V20H19V14H13 M6 22L1 30 M5 24L10 29 M16 22L11 30 M15 24L20 29 M23 7V23 M29 2V29L25 28',
  // 塚
  'M1 11H10 M6 4V25 M1 27L10 23 M11 9V4H30L29 9 M13 10H27 M20 10Q17 15 10 17 M17 14Q26 21 21 30L17 29 M19 17L11 22 M21 21L11 28 M23 15L26 18 M29 14L23 20 M22 13Q24 23 31 27',
  // 魂
  'M2 6H12 M1 13H13 M7 13L2 25L11 22 M9 19L13 25 M21 1L18 6 M15 6V18H29V6H15 M15 12H29 M22 6V15Q22 25 12 30 M23 18V28Q23 31 30 29L31 25 M27 18L25 23L29 22 M28 20L30 23',
  // 銘
  'M1 11L8 2L14 9 M4 11H12 M1 16H14 M8 11V27 M2 20L4 25 M14 19L11 24 M1 30L14 26 M21 2Q19 8 14 12 M20 6H29Q25 15 14 20 M18 10L23 14 M18 18V30 M18 18H29V30 M18 28H29',
  // 心
  'M5 12Q5 19 1 22 M10 9Q8 27 13 28Q22 31 24 27L25 21 M13 2Q18 5 19 9 M24 10Q29 14 31 20',
  // 道
  'M3 3L8 8 M1 14H7V23L2 28 M6 24Q12 29 19 29H31 M14 1L17 6 M26 1L22 6 M10 7H31 M20 7L17 11 M13 11V25 M13 11H28V25 M13 15H28 M13 19H28 M13 24H28'
];
export function inscription(g,index,x,y,size,color){
  g.save();
  g.translate(x-size/2,y-size/2);
  g.scale(size/32,size/32);
  g.lineJoin='round';g.lineCap='round';
  const glyph=new Path2D(strokes[index%strokes.length]);
  for(const [ink,width] of [['#090f1b',3.3],[color,1.8]]){
    g.strokeStyle=ink;g.lineWidth=width;g.stroke(glyph);
  }
  g.restore();
}
