import { test, expect } from '../../src/fixtures';
import { buildPassenger, ROUTES } from '../../src/data/factories';

/** Response contract for a booking. Any missing or wrongly typed field fails the test. */
const bookingContract = {
  id: expect.stringMatching(/^BK[A-F0-9]{6}$/),
  pnr: expect.stringMatching(/^[A-F0-9]{6}$/),
  flightId: expect.any(String),
  passenger: { firstName: expect.any(String), lastName: expect.any(String), email: expect.any(String) },
  seats: expect.any(Number),
  totalPrice: expect.any(Number),
  currency: 'AED',
  status: expect.stringMatching(/^(CONFIRMED|CANCELLED)$/),
  createdBy: expect.any(String),
  createdAt: expect.any(String),
};

test.describe('API – flights', () => {
  test('search returns flights for a valid route', { tag: ['@smoke'] }, async ({ api }) => {
    const res = await api.searchFlights(ROUTES.withSeats.from, ROUTES.withSeats.to);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.count).toBe(body.flights.length);
    for (const f of body.flights) {
      expect(f).toMatchObject({ from: ROUTES.withSeats.from, to: ROUTES.withSeats.to });
    }
  });

  test('search requires from and to', { tag: ['@regression'] }, async ({ request }) => {
    const res = await request.get('/api/flights');
    expect(res.status()).toBe(400);
  });
});

test.describe('API – bookings lifecycle', () => {
  test('create → read → cancel a booking', { tag: ['@smoke'] }, async ({ authedApi }) => {
    const passenger = buildPassenger();

    const created = await authedApi.createBooking({ flightId: ROUTES.withSeats.flightId, passenger, seats: 1 });
    expect(created.status()).toBe(201);
    const booking = await created.json();
    expect(booking).toEqual(bookingContract);
    expect(created.headers()['location']).toBe(`/api/bookings/${booking.id}`);
    expect(booking.totalPrice).toBe(ROUTES.withSeats.price);

    const fetched = await authedApi.getBooking(booking.id);
    expect(fetched.status()).toBe(200);
    expect(await fetched.json()).toEqual(booking);

    const cancelled = await authedApi.cancelBooking(booking.id);
    expect(cancelled.status()).toBe(200);
    expect(await cancelled.json()).toMatchObject({ id: booking.id, status: 'CANCELLED' });
  });

  test('bookings require authentication', { tag: ['@regression', '@security'] }, async ({ api }) => {
    const res = await api.createBooking({ flightId: ROUTES.withSeats.flightId, passenger: buildPassenger() });
    expect(res.status()).toBe(401);
  });

  test('unknown booking id returns 404', { tag: ['@regression'] }, async ({ authedApi }) => {
    const res = await authedApi.getBooking('BK000000');
    expect(res.status()).toBe(404);
  });

  test('unknown flight returns 404', { tag: ['@regression'] }, async ({ authedApi }) => {
    const res = await authedApi.createBooking({ flightId: 'XX999', passenger: buildPassenger() });
    expect(res.status()).toBe(404);
  });

  const invalidPayloads = [
    { title: 'missing first name', passenger: buildPassenger({ firstName: '' }), seats: 1, detail: 'passenger.firstName is required' },
    { title: 'missing last name', passenger: buildPassenger({ lastName: '' }), seats: 1, detail: 'passenger.lastName is required' },
    { title: 'invalid email', passenger: buildPassenger({ email: 'bad@' }), seats: 1, detail: 'passenger.email must be a valid email' },
    { title: 'zero seats', passenger: buildPassenger(), seats: 0, detail: 'seats must be between 1 and 9' },
    { title: 'too many seats', passenger: buildPassenger(), seats: 10, detail: 'seats must be between 1 and 9' },
  ];

  for (const c of invalidPayloads) {
    test(`validation: ${c.title} → 422`, { tag: ['@regression'] }, async ({ authedApi }) => {
      const res = await authedApi.createBooking({ flightId: ROUTES.withSeats.flightId, passenger: c.passenger, seats: c.seats });
      expect(res.status()).toBe(422);
      expect((await res.json()).details).toContain(c.detail);
    });
  }

  test('overbooking returns 409', { tag: ['@regression'] }, async ({ authedApi }) => {
    const res = await authedApi.createBooking({
      flightId: ROUTES.fewSeats.flightId,
      passenger: buildPassenger(),
      seats: ROUTES.fewSeats.seatsLeft + 1,
    });
    expect(res.status()).toBe(409);
  });
});
