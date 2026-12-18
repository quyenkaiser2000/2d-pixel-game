// Shapes around the rider's hip, in unscaled mount pixels. The stirrups
// follow the visible boots and the pad curves across the back in each view.
const saddleViews = [
  {pad:[[-15,0],[-12,-5],[-4,-6],[9,-5],[13,-2],[10,4],[-3,7],[-11,6]], straps:[[5,4,9,17]]},
  {pad:[[-14,-1],[-9,-7],[1,-6],[11,-2],[13,2],[7,8],[-5,8],[-13,4]], straps:[[-6,6,-8,17]]},
  {pad:[[-14,2],[-8,-1],[2,-7],[10,-8],[14,-4],[12,1],[5,8],[-5,10],[-14,7]], straps:[[7,4,10,16]]},
  {pad:[[-14,0],[-12,-4],[-6,-7],[6,-7],[12,-4],[14,0],[10,6],[0,8],[-10,6]], straps:[[-9,4,-11,17],[9,4,11,17]]},
  {pad:[[-14,1],[-11,-5],[-5,-8],[5,-8],[11,-5],[14,1],[10,7],[0,9],[-10,7]], straps:[[-9,4,-11,17],[9,4,11,17]]}
];

function tracePad(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
}

export function drawConSaddle(ctx, row, stirrups=true) {
  const {pad,straps} = saddleViews[row];
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.ellipse(0,3,16,7,.04,0,Math.PI*2);
  ctx.fillStyle = '#183d6659';
  ctx.fill();

  for (const [topX,topY,footX,footY] of stirrups ? straps : []) {
    ctx.beginPath();
    ctx.moveTo(topX,topY);
    ctx.quadraticCurveTo(footX,topY+4,footX,footY);
    ctx.strokeStyle = '#34576f';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#cfb879';
    ctx.lineWidth = .85;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(footX,footY,2.7,1.65,0,0,Math.PI*2);
    ctx.strokeStyle = '#e3c98e';
    ctx.stroke();
  }

  tracePad(ctx,pad);
  ctx.fillStyle = '#1d485e';
  ctx.fill();
  ctx.lineWidth = 2.3;
  ctx.strokeStyle = '#203c5b';
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#ddc080';
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(-1,-1,7,3,-.10,0,Math.PI*2);
  ctx.fillStyle = '#497489';
  ctx.fill();
}
