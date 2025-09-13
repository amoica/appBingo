const gridEl = document.getElementById('grid');
const currentEl = document.getElementById('current-number');
const recentEl = document.getElementById('recent');
const fullscreenBtn = document.getElementById('fullscreen-btn');
const socket = io();

const TOTAL = 99;
const cells = new Map();

function buildGrid() {
  for (let i = 1; i <= TOTAL; i++) {
    const div = document.createElement('div');
    div.className = 'cell';
    div.textContent = String(i);
    gridEl.appendChild(div);
    cells.set(i, div);
  }
}

function renderState({ picked = [], lastNumber = null, order = [] } = {}) {
  cells.forEach((div) => div.classList.remove('marked', 'current'));
  picked.forEach((n) => {
    const cell = cells.get(Number(n));
    if (cell) cell.classList.add('marked');
  });
  if (lastNumber) {
    const curr = cells.get(Number(lastNumber));
    if (curr) curr.classList.add('current');
    currentEl.textContent = lastNumber;
  } else {
    currentEl.textContent = '--';
  }

  // Render recent numbers (last 10)
  if (recentEl) {
    const recent = order.slice(-10).reverse();
    recentEl.innerHTML = '';
    recent.forEach((n, idx) => {
      const pill = document.createElement('div');
      pill.className = 'pill' + (idx === 0 ? ' current' : '');
      pill.textContent = n;
      recentEl.appendChild(pill);
    });
  }
}

buildGrid();

fetch('/api/state').then((r) => r.json()).then(renderState).catch(() => {});

socket.on('state:update', (s) => {
  renderState(s);
});

// Fullscreen handler (for TVs)
if (fullscreenBtn) {
  fullscreenBtn.addEventListener('click', async () => {
    const el = document.documentElement;
    if (!document.fullscreenElement) {
      try { await el.requestFullscreen(); } catch {}
    } else {
      try { await document.exitFullscreen(); } catch {}
    }
  });
}
