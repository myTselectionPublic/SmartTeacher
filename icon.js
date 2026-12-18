// Original SmartTeacher exam sheet and checkmark. No third-party artwork.
export function drawIcon(ctx, state, size) {
  ctx.save();
  ctx.scale(size / 48, size / 48);
  if (state === 2) {
    ctx.fillStyle = '#0068ee';
    ctx.beginPath(); ctx.roundRect(0, 0, 48, 48, 7); ctx.fill();
    ctx.translate(5, 5); ctx.scale(38 / 48, 38 / 48);
  }
  ctx.fillStyle = state ? '#ff520e' : '#84888e';
  ctx.beginPath(); ctx.roundRect(0, 0, 48, 48, 5); ctx.fill();
  ctx.strokeStyle = 'white'; ctx.lineWidth = 2.8;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(13, 9, 22, 30, 3); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(19, 17); ctx.lineTo(29, 17);
  ctx.moveTo(19, 23); ctx.lineTo(25, 23);
  ctx.moveTo(19, 31); ctx.lineTo(23, 35); ctx.lineTo(30, 28);
  ctx.stroke(); ctx.restore();
}
