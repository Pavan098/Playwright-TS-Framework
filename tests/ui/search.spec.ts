import { test, expect } from '../../src/fixtures';
import { ROUTES } from '../../src/data/factories';

test.describe('Flight search', () => {
  test('shows available flights for a route', { tag: ['@smoke'] }, async ({ loggedIn: search }) => {
    await search.search(ROUTES.withSeats.from, ROUTES.withSeats.to);

    await expect(search.resultCount).toHaveText('2 flight(s) found');
    await expect(search.results).toHaveCount(2);
    await expect(search.flight(ROUTES.withSeats.flightId)).toContainText(`AED ${ROUTES.withSeats.price}`);
  });

  test('sold-out flight cannot be selected', { tag: ['@regression'] }, async ({ loggedIn: search }) => {
    await search.search(ROUTES.soldOut.from, ROUTES.soldOut.to);

    await expect(search.flight(ROUTES.soldOut.flightId).getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  test('route with no flights shows zero results', { tag: ['@regression'] }, async ({ loggedIn: search }) => {
    await search.search(ROUTES.noFlights.from, ROUTES.noFlights.to);

    await expect(search.resultCount).toHaveText('0 flight(s) found');
    await expect(search.results).toHaveCount(0);
  });

  test('same origin and destination is rejected', { tag: ['@regression'] }, async ({ loggedIn: search }) => {
    await search.search('DXB', 'DXB');

    await expect(search.error).toHaveText('from and to must be different');
  });
});
