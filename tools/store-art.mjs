// Runs in the local capture page. All geometry is in the 440 x 280 tile coordinate system.
export async function storeArt(wide) {
  const { drawIcon } = await import('./icon.js');
  const canvas = document.createElement('canvas');
  canvas.width = wide ? 1400 : 440;
  canvas.height = wide ? 560 : 280;
  const ctx = canvas.getContext('2d');
  if (wide) ctx.scale(2, 2);
  const width = wide ? 700 : 440;
  const blue = '#0867c7', navy = '#062f69', orange = '#ff580f', white = '#ffffff';
  function box(x, y, w, h, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.fill();
  }
  function line(points, stroke, weight) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.strokeStyle = stroke; ctx.lineWidth = weight; ctx.stroke();
  }
  function label(text, x, y, size, color = white, weight = 700) {
    ctx.fillStyle = color;
    ctx.font = weight + ' ' + size + 'px "Segoe UI", Arial';
    ctx.fillText(text, x, y);
  }
  function shadow() {
    ctx.shadowColor = '#001e5540'; ctx.shadowBlur = wide ? 24 : 12; ctx.shadowOffsetY = wide ? 12 : 6;
  }
  const bg = ctx.createLinearGradient(0, 0, width, 280);
  bg.addColorStop(0, '#042e72'); bg.addColorStop(.59, '#0055b7'); bg.addColorStop(1, '#009acc');
  box(0, 0, width, 280, 0, bg);
  ctx.save();
  ctx.translate(wide ? 507 : 220, wide ? 144 : 165);
  for (const radius of [129, 157, 185]) {
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = '#b7efff27'; ctx.lineWidth = 1; ctx.stroke();
  }
  if (wide) ctx.scale(1.13, 1.13);
  // Report sheet and comparison bars.
  ctx.save(); ctx.rotate(-.08); ctx.save(); shadow();
  box(-100, -78, 196, 146, 12, white); ctx.restore();
  label('8', -83, -30, 41, navy);
  label('/ 10', -55, -31, 21, blue);
  [88, 59, 113, 76].forEach((w, i) => {
    const y = -9 + i * 16;
    box(-83, y, 142, 9, 5, '#e1efff');
    box(-83, y, w, 9, 5, i === 1 ? orange : blue);
  });
  ctx.restore();
  // A feedback bubble and a teacher's check mark.
  ctx.save(); ctx.translate(83, -40); ctx.rotate(.1); ctx.save(); shadow();
  box(-48, -34, 96, 68, 18, orange); ctx.restore();
  ctx.fillStyle = orange;
  ctx.beginPath(); ctx.moveTo(-26, 30); ctx.lineTo(-27, 49); ctx.lineTo(-4, 30); ctx.fill();
  line([[-19, 0], [-5, 13], [19, -13]], white, 8);
  ctx.restore();
  ctx.save(); ctx.translate(-131, 46); ctx.rotate(.045);
  for (const [i, key] of ['H', 'J', 'K', 'L'].entries()) {
    const x = i * 45;
    ctx.save(); shadow(); box(x, 0, 39, 42, 8, i === 2 ? '#ce4106' : '#adcdf6'); ctx.restore();
    box(x, 0, 39, 36, 8, i === 2 ? orange : white);
    ctx.textAlign = 'center'; label(key, x + 19.5, 25, 20, i === 2 ? white : navy);
  }
  ctx.restore();
  for (const [x, y, r] of [[-132,-61,7], [117,50,8], [145,22,4]]) {
    line([[x-r,y],[x+r,y]], '#9deaff', 3); line([[x,y-r],[x,y+r]], '#9deaff', 3);
  }
  ctx.restore();
  ctx.save(); ctx.translate(wide ? 36 : 74, wide ? 54 : 18);
  drawIcon(ctx, 1, 44);
  label('SmartTeacher', 56, 34, 34);
  ctx.restore();
  if (wide) {
    label('Punten en vakcommentaar', 36, 148, 25);
    label('voor Smartschool', 36, 180, 25);
    label('Voor leerkrachten', 36, 221, 17, '#bcf0ff', 600);
  }
  return canvas.toDataURL('image/png').split(',')[1];
}
