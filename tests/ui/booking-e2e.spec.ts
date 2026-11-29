import { test, expect } from '../../src/fixtures';
import { buildPassenger, ROUTES } from '../../src/data/factories';

test.describe('Booking – end to end', () => {
  test('user books a flight and the booking is verifiable via the API', { tag: ['@smoke', '@e2e'] }, async ({
    loggedIn: search,
    bookingPage,
    authedApi,
  }) => {
    const passenger = buildPassenger();
    const seats = 2;

    await test.step('search and select a flight', async () => {
      await search.search(ROUTES.withSeats.from, ROUTES.withSeats.to);
      await search.selectFlight(ROUTES.withSeats.flightId);
      await expect(bookingPage.selectedFlight).toContainText(ROUTES.withSeats.flightId);
    });

    await test.step('enter passenger details and confirm', async () => {
      await bookingPage.book(passenger, seats);
      await expect(bookingPage.confirmationHeading).toBeVisible();
      await expect(bookingPage.total).toHaveText(`AED ${ROUTES.withSeats.price * seats}`);
      await expect(bookingPage.pnr).toHaveText(/^[A-F0-9]{6}$/);
    });

    await test.step('backend has the same booking (UI ↔ API consistency)', async () => {
      const bookingId = (await bookingPage.bookingId.textContent())!;
      const res = await authedApi.getBooking(bookingId);
      expect(res.status()).toBe(200);
      expect(await res.json()).toMatchObject({
        id: bookingId,
        status: 'CONFIRMED',
        seats,
        passenger: { email: passenger.email },
      });
    });
  });

  test('invalid email is rejected on the booking form', { tag: ['@regression'] }, async ({ loggedIn: search, bookingPage }) => {
    await search.search(ROUTES.withSeats.from, ROUTES.withSeats.to);
    await search.selectFlight(ROUTES.withSeats.flightId);
    await bookingPage.book(buildPassenger({ email: 'not-an-email' }));

    await expect(bookingPage.error).toContainText('passenger.email must be a valid email');
    await expect(bookingPage.confirmationHeading).toBeHidden();
  });

  test('cannot book more seats than are left', { tag: ['@regression'] }, async ({ loggedIn: search, bookingPage }) => {
    await search.search(ROUTES.fewSeats.from, ROUTES.fewSeats.to);
    await search.selectFlight(ROUTES.fewSeats.flightId);
    await bookingPage.book(buildPassenger(), ROUTES.fewSeats.seatsLeft + 1);

    await expect(bookingPage.error).toHaveText('Not enough seats available');
  });
});
