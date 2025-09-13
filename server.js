import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import session from 'express-session';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, { cors: { origin: '*' } });

const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || 'supersecret';
const ORIGIN = process.env.ORIGIN || null; // e.g. https://tu-dominio.com
const COOKIE_SECURE = (process.env.COOKIE_SECURE || '').toLowerCase() === 'true' || process.env.NODE_ENV === 'production';
const TRUST_PROXY = (process.env.TRUST_PROXY || '') === '1';

// Trust proxy if behind reverse proxy (for secure cookies)
if (TRUST_PROXY) app.set('trust proxy', 1);

// CORS with credentials (only relevant if serving API cross-origin)
const corsOptions = {
  origin: (origin, cb) => {
    if (!origin) return cb(null, true); // same-origin or non-browser
    if (!ORIGIN) return cb(null, true); // allow all in dev if not specified
    const allowed = ORIGIN.split(',').map((s) => s.trim());
    if (allowed.includes(origin)) return cb(null, true);
    return cb(new Error('Not allowed by CORS'));
  },
  credentials: true,
};
app.use(cors(corsOptions));
app.use(express.json());
app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      sameSite: COOKIE_SECURE ? 'none' : 'lax',
      secure: COOKIE_SECURE,
      maxAge: 1000 * 60 * 60 * 24 * 30, // 30 días
    },
  })
);

const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'admin123';

const TOTAL_NUMBERS = 99;
let picked = new Set();
let order = [];
let lastNumber = null;

const state = () => ({
  picked: Array.from(picked),
  order,
  lastNumber,
  total: TOTAL_NUMBERS,
});

app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    req.session.isAdmin = true;
    return res.json({ ok: true });
  }
  return res.status(401).json({ ok: false, error: 'Credenciales inválidas' });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/state', (req, res) => {
  res.json(state());
});

app.post('/api/pick', (req, res) => {
  if (!req.session.isAdmin) {
    return res.status(403).json({ ok: false, error: 'No autorizado' });
  }
  const { number } = req.body || {};
  const n = Number(number);
  if (!Number.isInteger(n) || n < 1 || n > TOTAL_NUMBERS) {
    return res.status(400).json({ ok: false, error: 'Número inválido' });
  }
  if (!picked.has(n)) {
    picked.add(n);
    order.push(n);
  }
  lastNumber = n;
  const s = state();
  io.emit('state:update', s);
  return res.json({ ok: true, ...s });
});

// Random draw (admin only)
app.post('/api/draw', (req, res) => {
  if (!req.session.isAdmin) {
    return res.status(403).json({ ok: false, error: 'No autorizado' });
  }
  const remaining = [];
  for (let i = 1; i <= TOTAL_NUMBERS; i++) if (!picked.has(i)) remaining.push(i);
  if (remaining.length === 0) {
    return res.status(400).json({ ok: false, error: 'No quedan números' });
  }
  const n = remaining[Math.floor(Math.random() * remaining.length)];
  picked.add(n);
  order.push(n);
  lastNumber = n;
  const s = state();
  io.emit('state:update', s);
  return res.json({ ok: true, ...s });
});

// Reset board (admin only)
app.post('/api/reset', (req, res) => {
  if (!req.session.isAdmin) {
    return res.status(403).json({ ok: false, error: 'No autorizado' });
  }
  picked = new Set();
  order = [];
  lastNumber = null;
  const s = state();
  io.emit('state:update', s);
  return res.json({ ok: true, ...s });
});

io.on('connection', (socket) => {
  socket.emit('state:update', state());
});

server.listen(PORT, () => {
  console.log(`Bingo server on http://localhost:${PORT}`);
});
