// Rows are the loaded crouch, low glide and rise. Each cell is a whole new pose.
const frameWidth=72, frameHeight=64;
const feetX=36, feetY=60;
// The sword is painted behind the sprite at the right palm, so the fingers cover the hilt.
const views={
  2: {column:0, blade:[-.98,.2], hands:[[29,48.4],[30.6,46.1],[33.2,33.7]]},
  3: {column:1, blade:[-.97,.24], hands:[[31.3,48.2],[32.4,47.5],[32.8,34.9]]},
  1: {column:2, blade:[-.99,.14], hands:[[35.7,49.4],[38.6,47.8],[32.7,36.9]]},
  4: {column:3, blade:[.97,.24], hands:[[41.9,49],[43.9,49.7],[39,37.1]]},
  '-2': {column:4, blade:[.96,.28], hands:[[46.6,44.9],[45.4,47.5],[45.1,35.4]]},
  '-3': {column:5, blade:[.97,.24], hands:[[46,45.4],[41,45.8],[44.5,34.4]]},
  '-1': {column:6, blade:[.99,.14], hands:[[41.5,46.1],[40.7,51.2],[45,37]]},
  '-4': {column:7, blade:[.99,.14], hands:[[43.2,46.5],[42.4,51],[46.7,38.4]]}
};

export function createDashArt(ctx,sheet,drawBlade,drawSwordAura) {
  function drawBody(column,row) {
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(sheet,column*frameWidth,row*frameHeight,frameWidth,frameHeight,
      -feetX,-feetY,frameWidth,frameHeight);
  }

  function draw(direction,row,weapon,auraTime) {
    const {column,blade,hands}=views[direction];
    const [handX,handY]=hands[row];
    const x=handX-feetX, y=handY-feetY;
    const [dx,dy]=blade;
    const length=drawBlade(ctx,x,y,dx,dy,weapon);
    drawBody(column,row);
    if (auraTime!==undefined && length) {
      const reach=length/Math.hypot(dx,dy);
      drawSwordAura(weapon,x,y,x+dx*reach,y+dy*reach,auraTime);
    }
  }

  return {
    dash(direction,progress,weapon,auraTime) {
      const row=progress<.26 ? 0 : progress<.78 ? 1 : 2;
      draw(direction,row,weapon,auraTime);
    },
    recovery(direction,weapon,auraTime) {
      draw(direction,2,weapon,auraTime);
    }
  };
}
