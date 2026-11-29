const state = { token: null, flight: null };
const $ = (id) => document.getElementById(id);

function show(sectionId) {
  ['login-section', 'search-section', 'booking-section', 'confirmation-section'].forEach((id) => {
    $(id).hidden = id !== sectionId;
  });
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(path, { ...options, headers });
  const body = res.status === 204 ? null : await res.json();
  return { status: res.status, body };
}

$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('login-error').textContent = '';
  const username = $('username').value.trim();
  const password = $('password').value;
  if (!username || !password) {
    $('login-error').textContent = 'Username and password are required';
    return;
  }
  const { status, body } = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  if (status !== 200) {
    $('login-error').textContent = body.error;
    return;
  }
  state.token = body.token;
  $('welcome').textContent = `Welcome, ${body.name}`;
  $('welcome').hidden = false;
  $('logout').hidden = false;
  show('search-section');
});

$('logout').addEventListener('click', () => {
  state.token = null;
  $('welcome').hidden = true;
  $('logout').hidden = true;
  $('login-form').reset();
  show('login-section');
});

$('search-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('search-error').textContent = '';
  $('results').innerHTML = '';
  $('result-count').textContent = '';
  const from = $('from').value;
  const to = $('to').value;
  const { status, body } = await api(`/api/flights?from=${from}&to=${to}`);
  if (status !== 200) {
    $('search-error').textContent = body.error;
    return;
  }
  $('result-count').textContent = `${body.count} flight(s) found`;
  body.flights.forEach((f) => {
    const li = document.createElement('li');
    li.dataset.testid = `flight-${f.id}`;
    li.innerHTML = `<strong>${f.id}</strong> ${f.from} ${f.departure} → ${f.to} ${f.arrival}
      <span class="price">AED ${f.price}</span>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = f.seatsLeft > 0 ? `Select ${f.id}` : 'Sold out';
    btn.disabled = f.seatsLeft === 0;
    btn.addEventListener('click', () => {
      state.flight = f;
      $('selected-flight').textContent = `${f.id}: ${f.from} → ${f.to}, AED ${f.price} per seat`;
      show('booking-section');
    });
    li.appendChild(btn);
    $('results').appendChild(li);
  });
});

$('booking-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('booking-error').textContent = '';
  const { status, body } = await api('/api/bookings', {
    method: 'POST',
    body: JSON.stringify({
      flightId: state.flight.id,
      seats: Number($('seats').value),
      passenger: {
        firstName: $('firstName').value.trim(),
        lastName: $('lastName').value.trim(),
        email: $('email').value.trim(),
      },
    }),
  });
  if (status !== 201) {
    $('booking-error').textContent = body.details ? body.details.join(', ') : body.error;
    return;
  }
  document.querySelector('[data-testid="booking-id"]').textContent = body.id;
  document.querySelector('[data-testid="pnr"]').textContent = body.pnr;
  document.querySelector('[data-testid="total"]').textContent = `${body.currency} ${body.totalPrice}`;
  show('confirmation-section');
});

$('new-search').addEventListener('click', () => {
  $('booking-form').reset();
  show('search-section');
});
