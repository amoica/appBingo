const loginSection = document.getElementById('login-section');
const adminSection = document.getElementById('admin-section');
const loginForm = document.getElementById('login-form');
const usernameEl = document.getElementById('username');
const passwordEl = document.getElementById('password');
const loginError = document.getElementById('login-error');
const pickInput = document.getElementById('pick-input');
const pickBtn = document.getElementById('pick-btn');
const logoutBtn = document.getElementById('logout-btn');
const gridEl = document.getElementById('grid');
const currentEl = document.getElementById('current-number');
const recentEl = document.getElementById('recent');
const socket = io();

const TOTAL = 99;
const cells = new Map();

function buildGrid() {
  for (let i = 1; i <= TOTAL; i++) {
    const div = document.createElement('div');
    div.className = 'cell';
    div.textContent = String(i);
    div.addEventListener('click', () => doPick(i));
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

async function doLogin(e) {
  e?.preventDefault();
  const username = usernameEl.value.trim();
  const password = passwordEl.value.trim();
  const r = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ username, password }),
  });
  if (r.ok) {
    if (loginError) loginError.style.display = 'none';
    loginSection.classList.add('hidden');
    adminSection.classList.remove('hidden');
    fetch('/api/state').then((x) => x.json()).then(renderState);
  } else {
    if (loginError) loginError.style.display = 'block';
    passwordEl.focus();
    passwordEl.select?.();
  }
}

async function doPick(n) {
  const number = Number(n ?? pickInput.value);
  if (!Number.isInteger(number) || number < 1 || number > 99) return;
  const r = await fetch('/api/pick', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ number }),
  });
  if (!r.ok) {
    const msg = (await r.json().catch(() => ({}))).error || 'Error al marcar';
    alert(msg);
  } else {
    pickInput.value = '';
  }
}

async function doLogout() {
  await fetch('/api/logout', { method: 'POST', credentials: 'include' });
  adminSection.classList.add('hidden');
  loginSection.classList.remove('hidden');
}

async function doDraw() {
  const r = await fetch('/api/draw', { method: 'POST', credentials: 'include' });
  if (!r.ok) {
    const msg = (await r.json().catch(() => ({}))).error || 'No quedan números';
    alert(msg);
  }
}

async function doReset() {
  if (!confirm('¿Reiniciar el tablero?')) return;
  const r = await fetch('/api/reset', { method: 'POST', credentials: 'include' });
  if (!r.ok) alert('Error al reiniciar');
}

loginForm.addEventListener('submit', doLogin);
pickBtn.addEventListener('click', () => doPick());
logoutBtn.addEventListener('click', doLogout);
document.getElementById('draw-btn').addEventListener('click', doDraw);
document.getElementById('reset-btn').addEventListener('click', doReset);

buildGrid();
fetch('/api/state').then((r) => r.json()).then(renderState);
socket.on('state:update', renderState);
