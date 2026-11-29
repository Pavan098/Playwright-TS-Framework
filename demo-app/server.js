/**
 * SkyBook - a small airline booking app used as the System Under Test.
 * Zero dependencies (Node's built-in http module) so the framework runs
 * anywhere, including CI, without depending on a public demo site.
 *
 *   node demo-app/server.js          -> http://localhost:3000
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');

const USERS = {
  'qa.user': { password: 'Test@123', name: 'QA User' },
  'locked.user': { password: 'Test@123', name: 'Locked User', locked: true },
};

const FLIGHTS = [
  { id: 'EK501', from: 'DXB', to: 'BOM', departure: '08:15', arrival: '12:50', price: 1250, seatsLeft: 9 },
  { id: 'EK503', from: 'DXB', to: 'BOM', departure: '21:40', arrival: '02:15', price: 980, seatsLeft: 2 },
  { id: 'EK508', from: 'BOM', to: 'DXB', departure: '04:30', arrival: '06:20', price: 1100, seatsLeft: 14 },
  { id: 'EK521', from: 'DXB', to: 'AMD', departure: '10:05', arrival: '14:20', price: 890, seatsLeft: 0 },
  { id: 'EK215', from: 'DXB', to: 'LAX', departure: '08:50', arrival: '13:55', price: 5400, seatsLeft: 30 },
];

let sessions = new Map();
let bookings = new Map();

function reset() {
  sessions = new Map();
  bookings = new Map();
}

function send(res, status, body, headers = {}) {
  const payload = body === undefined ? '' : JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
  res.end(payload);
}

function readJson(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => (data += c));
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        resolve(null);
      }
    });
  });
}

function auth(req) {
  const header = req.headers.authorization || '';
  const token = header.replace(/^Bearer\s+/i, '');
  return sessions.get(token);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validatePassenger(p) {
  const errors = [];
  if (!p || typeof p !== 'object') return ['passenger is required'];
  if (!p.firstName || !String(p.firstName).trim()) errors.push('passenger.firstName is required');
  if (!p.lastName || !String(p.lastName).trim()) errors.push('passenger.lastName is required');
  if (!p.email || !EMAIL_RE.test(p.email)) errors.push('passenger.email must be a valid email');
  return errors;
}

async function handleApi(req, res, url) {
  const { pathname, searchParams } = url;

  if (req.method === 'GET' && pathname === '/api/health') {
    return send(res, 200, { status: 'UP', version: '1.0.0' });
  }

  if (req.method === 'POST' && pathname === '/api/test/reset') {
    reset();
    return send(res, 204);
  }

  if (req.method === 'POST' && pathname === '/api/auth/login') {
    const body = await readJson(req);
    if (!body) return send(res, 400, { error: 'Invalid JSON' });
    const user = USERS[body.username];
    if (!user || user.password !== body.password) {
      return send(res, 401, { error: 'Invalid username or password' });
    }
    if (user.locked) return send(res, 423, { error: 'Account is locked' });
    const token = crypto.randomUUID();
    sessions.set(token, { username: body.username, name: user.name });
    return send(res, 200, { token, name: user.name });
  }

  if (req.method === 'GET' && pathname === '/api/flights') {
    const from = (searchParams.get('from') || '').toUpperCase();
    const to = (searchParams.get('to') || '').toUpperCase();
    if (!from || !to) return send(res, 400, { error: 'from and to are required' });
    if (from === to) return send(res, 400, { error: 'from and to must be different' });
    const results = FLIGHTS.filter((f) => f.from === from && f.to === to);
    return send(res, 200, { count: results.length, flights: results });
  }

  if (pathname.startsWith('/api/bookings')) {
    const session = auth(req);
    if (!session) return send(res, 401, { error: 'Unauthorized' });

    if (req.method === 'POST' && pathname === '/api/bookings') {
      const body = await readJson(req);
      if (!body) return send(res, 400, { error: 'Invalid JSON' });
      const flight = FLIGHTS.find((f) => f.id === body.flightId);
      if (!flight) return send(res, 404, { error: 'Flight not found' });
      const errors = validatePassenger(body.passenger);
      const seats = body.seats === undefined ? 1 : Number(body.seats);
      if (!Number.isInteger(seats) || seats < 1 || seats > 9) errors.push('seats must be between 1 and 9');
      if (errors.length) return send(res, 422, { error: 'Validation failed', details: errors });
      if (seats > flight.seatsLeft) return send(res, 409, { error: 'Not enough seats available' });

      const booking = {
        id: 'BK' + crypto.randomBytes(3).toString('hex').toUpperCase(),
        pnr: crypto.randomBytes(3).toString('hex').toUpperCase(),
        flightId: flight.id,
        passenger: body.passenger,
        seats,
        totalPrice: flight.price * seats,
        currency: 'AED',
        status: 'CONFIRMED',
        createdBy: session.username,
        createdAt: new Date().toISOString(),
      };
      bookings.set(booking.id, booking);
      return send(res, 201, booking, { Location: `/api/bookings/${booking.id}` });
    }

    const match = pathname.match(/^\/api\/bookings\/([A-Z0-9]+)$/);
    if (match) {
      const booking = bookings.get(match[1]);
      if (!booking || booking.createdBy !== session.username) {
        return send(res, 404, { error: 'Booking not found' });
      }
      if (req.method === 'GET') return send(res, 200, booking);
      if (req.method === 'DELETE') {
        booking.status = 'CANCELLED';
        return send(res, 200, booking);
      }
    }
  }

  return send(res, 404, { error: 'Not found' });
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

function serveStatic(req, res, url) {
  const file = url.pathname === '/' ? '/index.html' : url.pathname;
  const fullPath = path.normalize(path.join(PUBLIC_DIR, file));
  if (!fullPath.startsWith(PUBLIC_DIR)) return send(res, 403, { error: 'Forbidden' });
  fs.readFile(fullPath, (err, data) => {
    if (err) return send(res, 404, { error: 'Not found' });
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fullPath)] || 'text/plain' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname.startsWith('/api/')) {
    handleApi(req, res, url).catch((e) => send(res, 500, { error: e.message }));
  } else {
    serveStatic(req, res, url);
  }
});

server.listen(PORT, () => console.log(`SkyBook running on http://localhost:${PORT}`));
