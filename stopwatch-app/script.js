// ── State ──────────────────────────────────────────────
let running   = false;
let startTime = 0;
let elapsed   = 0;
let lapStart  = 0;
let laps      = [];
let animId    = null;

// ── DOM refs ───────────────────────────────────────────
const displayEl    = document.getElementById('display');
const msDisplayEl  = document.getElementById('msDisplay');
const lapCurrentEl = document.getElementById('lapCurrent');
const startStopBtn = document.getElementById('startStopBtn');
const startStopLbl = document.getElementById('startStopLabel');
const startStopIco = document.getElementById('startStopIcon');
const resetBtn     = document.getElementById('resetBtn');
const lapBtn       = document.getElementById('lapBtn');
const clearBtn     = document.getElementById('clearBtn');
const lapsListEl   = document.getElementById('lapsList');
const emptyMsg     = document.getElementById('emptyMsg');
const statusBadge  = document.getElementById('statusBadge');
const statusText   = document.getElementById('statusText');
const statLapsEl   = document.getElementById('statLaps');
const statBestEl   = document.getElementById('statBest');
const statAvgEl    = document.getElementById('statAvg');

// ── Helpers ────────────────────────────────────────────
function formatTime(ms) {
  const totalSec = Math.floor(ms / 1000);
  const m  = Math.floor(totalSec / 60);
  const s  = totalSec % 60;
  const cs = Math.floor(ms % 1000);
  return {
    main: `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
    ms:   `.${String(cs).padStart(3, '0')}`
  };
}

function formatShort(ms) {
  const f = formatTime(ms);
  return f.main + f.ms;
}

// ── Tick (rAF loop) ────────────────────────────────────
function tick() {
  const now   = performance.now();
  const total = elapsed + (now - startTime);
  const f     = formatTime(total);

  displayEl.childNodes[0].nodeValue = f.main;
  msDisplayEl.textContent           = f.ms;

  const lapElapsed = total - lapStart;
  lapCurrentEl.innerHTML = `Current lap: <span>${formatShort(lapElapsed)}</span>`;

  animId = requestAnimationFrame(tick);
}

// ── Start / Pause ──────────────────────────────────────
function toggleStartStop() {
  if (!running) {
    startTime = performance.now();
    running   = true;
    animId    = requestAnimationFrame(tick);

    startStopLbl.textContent = 'Pause';
    startStopIco.innerHTML   =
      '<rect x="4" y="3" width="3.5" height="12" rx="1.5" fill="currentColor"/>' +
      '<rect x="10.5" y="3" width="3.5" height="12" rx="1.5" fill="currentColor"/>';

    lapBtn.disabled   = false;
    resetBtn.disabled = false;

    statusBadge.className  = 'sw-status-dot running';
    statusText.textContent = 'Running';
  } else {
    elapsed  += performance.now() - startTime;
    running   = false;
    cancelAnimationFrame(animId);

    startStopLbl.textContent = 'Resume';
    startStopIco.innerHTML   = '<polygon points="5,3 15,9 5,15" fill="currentColor"/>';

    statusBadge.className  = 'sw-status-dot paused';
    statusText.textContent = 'Paused';
  }
}

// ── Record lap ─────────────────────────────────────────
function recordLap() {
  const now   = performance.now();
  const total = elapsed + (running ? (now - startTime) : 0);
  const lapTime = total - lapStart;
  lapStart = total;

  laps.unshift({ time: lapTime, total });
  laps.forEach((l, i) => { l.num = laps.length - i; });

  renderLaps();
}

// ── Reset ──────────────────────────────────────────────
function reset() {
  if (running) {
    running = false;
    cancelAnimationFrame(animId);
  }
  elapsed   = 0;
  startTime = 0;
  lapStart  = 0;
  laps      = [];

  const f = formatTime(0);
  displayEl.childNodes[0].nodeValue = f.main;
  msDisplayEl.textContent           = f.ms;
  lapCurrentEl.innerHTML            = '';

  startStopLbl.textContent = 'Start';
  startStopIco.innerHTML   = '<polygon points="5,3 15,9 5,15" fill="currentColor"/>';

  lapBtn.disabled   = true;
  resetBtn.disabled = true;

  statusBadge.className  = 'sw-status-dot';
  statusText.textContent = 'Ready';

  lapsListEl.innerHTML = '';
  lapsListEl.appendChild(emptyMsg);

  statLapsEl.textContent = '—';
  statBestEl.textContent = '—';
  statAvgEl.textContent  = '—';
}

// ── Render lap list ────────────────────────────────────
function renderLaps() {
  if (laps.length === 0) {
    lapsListEl.innerHTML = '';
    lapsListEl.appendChild(emptyMsg);
    statLapsEl.textContent = '—';
    statBestEl.textContent = '—';
    statAvgEl.textContent  = '—';
    return;
  }

  const times = laps.map(l => l.time);
  const best  = Math.min(...times);
  const worst = Math.max(...times);
  const avg   = times.reduce((a, b) => a + b, 0) / times.length;

  statLapsEl.textContent = laps.length;
  statBestEl.textContent = formatShort(best);
  statAvgEl.textContent  = formatShort(avg);

  lapsListEl.innerHTML = '';

  laps.forEach((lap, i) => {
    const isBest  = laps.length > 1 && lap.time === best;
    const isWorst = laps.length > 1 && lap.time === worst;
    const prev    = laps[i + 1];
    const delta   = prev ? lap.time - prev.time : null;

    const item = document.createElement('div');
    item.className = 'sw-lap-item' + (isBest ? ' best' : isWorst ? ' worst' : '');

    const badge    = isBest ? 'Best' : isWorst ? 'Slow' : `#${lap.num}`;
    const deltaStr = delta !== null
      ? (delta >= 0 ? '+' : '') + formatShort(delta)
      : '';

    item.innerHTML = `
      <div class="sw-lap-num">Lap ${lap.num}</div>
      <div class="sw-lap-time">${formatShort(lap.time)}</div>
      <div class="sw-lap-delta">${deltaStr}</div>
      <div class="sw-lap-badge">${badge}</div>
    `;
    lapsListEl.appendChild(item);
  });
}

// ── Event listeners ────────────────────────────────────
startStopBtn.addEventListener('click', toggleStartStop);
lapBtn.addEventListener('click', recordLap);
resetBtn.addEventListener('click', reset);

clearBtn.addEventListener('click', () => {
  laps = [];
  lapStart = elapsed + (running ? (performance.now() - startTime) : 0);
  lapCurrentEl.innerHTML = '';
  renderLaps();
});

document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') { e.preventDefault(); toggleStartStop(); }
  if (e.code === 'KeyL' && !lapBtn.disabled) recordLap();
  if (e.code === 'KeyR') reset();
});