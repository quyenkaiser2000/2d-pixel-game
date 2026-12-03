const impactTime = 165;
const effectDuration = 690;
const reducedDuration = 270;

const palettes = {
  success: {edge:'#8ef4b7', pale:'#f8ffd2', spark:'#ffdb87'},
  drop: {edge:'#ff705b', pale:'#ffd3a0', spark:'#ff9d67'},
  protected: {edge:'#73edee', pale:'#ecffff', spark:'#9aeef1'}
};

function polygon(ctx, color, points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function hammer(ctx, elapsed) {
  const approach = Math.min(1, elapsed / impactTime);
  const strike = approach ** 2.4;
  const lift = Math.max(0, (elapsed - impactTime) / 135);
  if (lift >= 1) return;

  ctx.save();
  ctx.globalAlpha = Math.min(1, .32 + approach * 2) * (1 - lift ** 2);
  ctx.translate(95 * (1 - strike) + 32 * lift, -92 * (1 - strike) - 42 * lift);
  ctx.rotate(.67 * (1 - strike) - .29 + lift * .41);

  // The head stays in front of the wooden haft and leads the swing.
  polygon(ctx, '#251c2a', [[0,-3],[32,-43],[39,-36],[9,9],[-6,8]]);
  polygon(ctx, '#9e603b', [[6,-1],[32,-40],[36,-36],[9,5]]);
  polygon(ctx, '#ffbe6d', [[10,-5],[32,-38],[33,-36],[12,-2]]);
  polygon(ctx, '#4b2d2b', [[23,-27],[29,-36],[36,-32],[30,-24]]);
  polygon(ctx, '#c17d47', [[25,-29],[28,-34],[34,-30],[31,-27]]);
  polygon(ctx, '#25253a', [[-20,-15],[-9,-23],[21,-16],[27,-9],[21,4],[-14,9],[-23,0]]);
  polygon(ctx, '#636378', [[-18,-13],[-9,-20],[19,-14],[24,-9],[18,1],[-13,5],[-19,-1]]);
  polygon(ctx, '#b0b4c7', [[-17,-13],[-9,-19],[19,-14],[22,-10],[-10,-10]]);
  polygon(ctx, '#f0dbc2', [[-12,-15],[-8,-17],[13,-14],[14,-12],[-9,-12]]);
  polygon(ctx, '#747d98', [[-13,-8],[20,-9],[18,1],[-13,5]]);
  polygon(ctx, '#cc9a5c', [[-20,-12],[-14,-10],[-13,5],[-17,3],[-21,-1]]);
  ctx.restore();
}

function star(ctx, x, y, radius, color) {
  polygon(ctx, color, [[x-radius,y],[x-1,y-1],[x,y-radius],[x+1,y-1],
    [x+radius,y],[x+1,y+1],[x,y+radius],[x-1,y+1]]);
}

function impact(ctx, age) {
  if (age >= 105) return;
  ctx.save();
  ctx.globalAlpha = .9 * (1 - age / 105);
  const radius = 8 + age * .28;
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, radius);
  glow.addColorStop(0, '#fffbdc');
  glow.addColorStop(.24, '#ffe8a6bb');
  glow.addColorStop(1, '#ffc56d00');
  ctx.fillStyle = glow;
  ctx.fillRect(-radius, -radius, 2 * radius, 2 * radius);
  star(ctx, 0, 0, radius * .7, '#fffadb');
  ctx.restore();
}

function makeShards() {
  return Array.from({length:22}, (_, index) => {
    const angle = -Math.PI * (index / 21) + (Math.random() - .5) * .5;
    const speed = 64 + Math.random() * 230;
    return {
      vx:Math.cos(angle) * speed,
      vy:Math.sin(angle) * speed - 9,
      size:1.6 + Math.random() * 4,
      spin:(Math.random() - .5) * 13,
      life:255 + Math.random() * 230
    };
  });
}

function drawShards(ctx, shards, age, outcome, colors) {
  const time = age / 1000;
  for (const shard of shards) {
    if (age >= shard.life) continue;
    const gravity = outcome === 'drop' ? 510 : 300;
    const x = shard.vx * time;
    const y = shard.vy * time + gravity * time ** 2;
    const length = shard.size * (1.2 + 1.7 * (1 - age / shard.life));
    ctx.save();
    ctx.globalAlpha = (1 - age / shard.life) ** .65;
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(shard.vy + 2 * gravity * time, shard.vx) + shard.spin * time * .24);
    ctx.fillStyle = colors.spark;
    ctx.fillRect(-length, -.8, length + 1, 1.6);
    polygon(ctx, colors.pale, [[-2,-.8],[0,-shard.size * .5],[shard.size,0],[.5,shard.size * .42]]);
    ctx.restore();
  }
}

function resultOutline(ctx, outcome, age, colors, reduced) {
  const progress = Math.min(1, age / (reduced ? reducedDuration : 350));
  const radius = reduced ? 30 : 18 + 57 * (1 - (1 - progress) ** 2);
  ctx.save();
  ctx.globalAlpha = (reduced ? .78 : .9) * (1 - progress) ** 1.3;
  ctx.strokeStyle = colors.edge;
  ctx.lineWidth = reduced ? 2 : 2.5 * (1 - progress) + .5;
  ctx.beginPath();
  if (outcome === 'protected') {
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius * .72, -radius * .65);
    ctx.lineTo(radius * .58, radius * .25);
    ctx.lineTo(0, radius * .76);
    ctx.lineTo(-radius * .58, radius * .25);
    ctx.lineTo(-radius * .72, -radius * .65);
    ctx.closePath();
  } else if (outcome === 'drop') {
    const y = reduced ? 6 : progress * 25;
    ctx.moveTo(-radius * .55, y - 10);
    ctx.lineTo(0, y + radius * .25);
    ctx.lineTo(radius * .55, y - 10);
  } else {
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
  }
  ctx.stroke();
  if (outcome === 'success') {
    const offset = reduced ? 21 : 18 + radius * .62;
    star(ctx, -offset, -offset * .55, 6, colors.pale);
    star(ctx, offset * .74, -offset * .76, 8, colors.edge);
    star(ctx, offset, offset * .37, 5, colors.pale);
  }
  ctx.restore();
}

export function bindEnhancementEffects(stage, focus) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const dialog = stage.closest('dialog');
  const weapon = focus.querySelector('img');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  canvas.className = 'enhancement-impact-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.hidden = true;
  Object.assign(canvas.style, {
    position:'absolute', inset:'0', width:'100%', height:'100%', zIndex:'3', pointerEvents:'none'
  });
  stage.append(canvas);
  let frame;
  let recoil;

  function cancel() {
    cancelAnimationFrame(frame);
    frame = undefined;
    recoil?.cancel();
    recoil = undefined;
    canvas.hidden = true;
    delete canvas.dataset.enhancementEffect;
  }

  function play(result) {
    cancel();
    if (!ctx || !result || !stage.clientWidth) return;

    const outcome = result.status === 'success' ? 'success' : result.protected ? 'protected' : 'drop';
    const colors = palettes[outcome];
    const reduced = reducedMotion.matches;
    const duration = reduced ? reducedDuration : effectDuration;
    const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    const stageBox = stage.getBoundingClientRect();
    const focusBox = focus.getBoundingClientRect();
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const unit = Math.min(1.22, Math.max(.52, focusBox.width / 115));
    const x = focusBox.left - stageBox.left + focusBox.width * .55;
    const y = focusBox.top - stageBox.top + focusBox.height * .45;
    const shards = reduced ? [] : makeShards();

    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    canvas.dataset.enhancementEffect = outcome;
    canvas.hidden = false;
    const started = performance.now();
    if (!reduced && weapon && outcome !== 'protected') {
      const down = outcome === 'drop' ? 10 : 4;
      recoil = weapon.animate([
        {transform:'translate(0, 0)', offset:0},
        {transform:'translate(0, 0)', offset:.31},
        {transform:`translate(${outcome === 'drop' ? '-3' : '2'}px, ${down}px) rotate(${outcome === 'drop' ? '-9' : '3'}deg)`, offset:.41},
        {transform:'translate(0, 0)', offset:1}
      ], {duration:500});
    }

    function draw(now) {
      const elapsed = Math.max(0, now - started);
      if (elapsed >= duration || (dialog && !dialog.open) || !stage.clientWidth) {
        cancel();
        return;
      }
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.translate(x, y);
      ctx.scale(unit, unit);
      if (reduced) {
        resultOutline(ctx, outcome, elapsed, colors, true);
      } else {
        const age = elapsed - impactTime;
        hammer(ctx, elapsed);
        if (age >= 0) {
          impact(ctx, age);
          drawShards(ctx, shards, age, outcome, colors);
          resultOutline(ctx, outcome, Math.max(0, age - 36), colors, false);
        }
      }
      frame = requestAnimationFrame(draw);
    }

    draw(started);
  }

  dialog?.addEventListener('close', cancel);
  return {play, cancel};
}
