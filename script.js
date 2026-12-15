const canvas = document.getElementById('clock');
const ctx = canvas.getContext('2d');
const digitalReadout = document.getElementById('digitalReadout');

const presetBtns = document.querySelectorAll('.preset-btn');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');

let selectedMinutes = 5;
let totalDurationMs = selectedMinutes * 60 * 1000;
let remainingMs = totalDurationMs;
let isRunning = false;
let lastFrameTime = null;
let animationFrameId = null;

const APPLE_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';

// Lighter, softer pastel clock palette
const COLORS = {
  clockFill: '#FAF5FF',      // Very light milky lavender inside
  clockBorder: '#D5B8F2',    // Soft light purple border
  wedgeFill: '#E5CEFA',      // Light pastel lilac fill
  wedgeEdge: '#A374D4',      // Soft medium purple leading edge
  tickSecond: '#C9A9EB',     // Light purple small second ticks (1-59)
  tickFiveSec: '#A374D4',    // Medium-light purple 5-second ticks
  tickMinute: '#7E51B3',     // Soft plum minute ticks
  secText: '#8E62C2',        // Light 5-second labels
  minText: '#6F43A3',        // Minute numbers
  minuteHand: '#6F43A3',     // Unfilled minute hand
  centerCap: '#6F43A3'
};

function formatTime(ms) {
  const clamped = Math.max(0, ms);
  const totalSeconds = Math.floor(clamped / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const milliseconds = Math.floor(clamped % 1000);

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  const mmm = String(milliseconds).padStart(3, '0');
  return `${mm}:${ss}.${mmm}`;
}

function drawClock() {
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const radius = 185;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 1. Very Light Pastel Lavender Clock Face
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.clockFill;
  ctx.fill();

  // 2. Opaque Light Lilac Fill
  if (remainingMs > 0) {
    const fraction = remainingMs / totalDurationMs;
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (fraction * Math.PI * 2);

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, endAngle, false);
    ctx.closePath();
    ctx.fillStyle = COLORS.wedgeFill;
    ctx.fill();

    // Leading edge line
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(
      cx + Math.cos(endAngle) * (radius - 5),
      cy + Math.sin(endAngle) * (radius - 5)
    );
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = COLORS.wedgeEdge;
    ctx.stroke();
  }

  // 3. Outer Border
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.lineWidth = 10;
  ctx.strokeStyle = COLORS.clockBorder;
  ctx.stroke();

  // 4. Ledger Lines & Labels
  const totalSeconds = selectedMinutes * 60;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let s = 0; s < totalSeconds; s++) {
    const angle = (s / totalSeconds) * (Math.PI * 2) - Math.PI / 2;
    const secInMinute = s % 60;
    const isMinuteMark = secInMinute === 0;
    const isFiveSecMark = !isMinuteMark && (secInMinute % 5 === 0);

    let innerRadius;
    let lineWidth;
    let strokeStyle;

    if (isMinuteMark) {
      innerRadius = radius - 26;
      lineWidth = 4;
      strokeStyle = COLORS.tickMinute;
    } else if (isFiveSecMark) {
      innerRadius = radius - 16;
      lineWidth = 1.6;
      strokeStyle = COLORS.tickFiveSec;
    } else {
      innerRadius = radius - 10;
      lineWidth = 0.9;
      strokeStyle = COLORS.tickSecond;
    }

    const outerRadius = radius - 4;

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * innerRadius, cy + Math.sin(angle) * innerRadius);
    ctx.lineTo(cx + Math.cos(angle) * outerRadius, cy + Math.sin(angle) * outerRadius);
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = strokeStyle;
    ctx.stroke();

    if (isMinuteMark) {
      const labelRadius = radius + 24;
      const lx = cx + Math.cos(angle) * labelRadius;
      const ly = cy + Math.sin(angle) * labelRadius;
      const minuteNum = s === 0 ? selectedMinutes : (s / 60);

      ctx.font = `bold 17px ${APPLE_FONT}`;
      ctx.fillStyle = COLORS.minText;
      ctx.fillText(String(minuteNum), lx, ly);
    }

    if (isFiveSecMark) {
      const secLabelRadius = radius - 28;
      const slx = cx + Math.cos(angle) * secLabelRadius;
      const sly = cy + Math.sin(angle) * secLabelRadius;

      ctx.font = `600 9px ${APPLE_FONT}`;
      ctx.fillStyle = COLORS.secText;
      ctx.fillText(String(secInMinute), slx, sly);
    }
  }

  // 5. Minutes Hand (Shifted forward by 30 seconds / +0.5 minutes)
  const elapsedMs = totalDurationMs - remainingMs;
  const currentMinute = Math.min(selectedMinutes, Math.floor(elapsedMs / 60000) + 1);
  const adjustedMinute = currentMinute + 0.5;
  const minAngle = (adjustedMinute / selectedMinutes) * (Math.PI * 2) - Math.PI / 2;
  const minHandLength = radius * 0.62;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(minAngle);
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(0, -minHandLength);
  ctx.lineWidth = 6;
  ctx.strokeStyle = COLORS.minuteHand;
  ctx.stroke();
  ctx.restore();

  // 6. Center Pin
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.centerCap;
  ctx.fill();
}

// --- Light Pastel Confetti ---
const confettiCanvas = document.getElementById('confettiCanvas');
const cCtx = confettiCanvas.getContext('2d');
let confettiPieces = [];
let confettiActive = false;

function resizeConfetti() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeConfetti);
resizeConfetti();

function launchConfetti() {
  confettiPieces = [];
  const palette = ['#E5CEFA', '#D5B8F2', '#FAD4E6', '#F7BFD9', '#CBE5FC', '#B5DAFA'];
  for (let i = 0; i < 160; i++) {
    confettiPieces.push({
      x: Math.random() * confettiCanvas.width,
      y: Math.random() * confettiCanvas.height - confettiCanvas.height,
      w: 10,
      h: 7,
      color: palette[Math.floor(Math.random() * palette.length)],
      vx: (Math.random() - 0.5) * 4,
      vy: Math.random() * 4 + 2.5,
      rotation: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 10
    });
  }
  confettiActive = true;
  animateConfetti();
}

function animateConfetti() {
  if (!confettiActive) return;
  cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

  let stillOnScreen = false;
  for (const p of confettiPieces) {
    p.x += p.vx;
    p.y += p.vy;
    p.rotation += p.vRot;

    if (p.y < confettiCanvas.height + 20) {
      stillOnScreen = true;
    }

    cCtx.save();
    cCtx.translate(p.x, p.y);
    cCtx.rotate((p.rotation * Math.PI) / 180);
    cCtx.fillStyle = p.color;
    cCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    cCtx.restore();
  }

  if (stillOnScreen) {
    requestAnimationFrame(animateConfetti);
  } else {
    confettiActive = false;
    cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  }
}

// --- Timer Loop ---
function updateLoop(now) {
  if (!isRunning) return;

  const delta = now - lastFrameTime;
  lastFrameTime = now;
  remainingMs -= delta;

  if (remainingMs <= 0) {
    remainingMs = 0;
    isRunning = false;
    digitalReadout.textContent = formatTime(0);
    drawClock();
    launchConfetti();
    return;
  }

  digitalReadout.textContent = formatTime(remainingMs);
  drawClock();
  animationFrameId = requestAnimationFrame(updateLoop);
}

function selectPreset(minutes) {
  isRunning = false;
  cancelAnimationFrame(animationFrameId);
  confettiActive = false;
  cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

  selectedMinutes = minutes;
  totalDurationMs = selectedMinutes * 60 * 1000;
  remainingMs = totalDurationMs;

  presetBtns.forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.minutes) === minutes);
  });

  digitalReadout.textContent = formatTime(remainingMs);
  drawClock();
}

presetBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    selectPreset(Number(btn.dataset.minutes));
  });
});

startBtn.addEventListener('click', () => {
  if (isRunning) return;
  if (remainingMs <= 0) {
    selectPreset(selectedMinutes);
  }
  isRunning = true;
  lastFrameTime = performance.now();
  animationFrameId = requestAnimationFrame(updateLoop);
});

pauseBtn.addEventListener('click', () => {
  isRunning = false;
  cancelAnimationFrame(animationFrameId);
});

resetBtn.addEventListener('click', () => {
  selectPreset(selectedMinutes);
});

selectPreset(5);
