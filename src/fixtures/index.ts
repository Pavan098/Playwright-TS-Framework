import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { SearchPage } from '../pages/SearchPage';
import { BookingPage } from '../pages/BookingPage';
import { BookingApiClient } from '../api/BookingApiClient';
import { USERS } from '../data/factories';

type Fixtures = {
  loginPage: LoginPage;
  searchPage: SearchPage;
  bookingPage: BookingPage;
  /** A logged-in browser session, already on the search screen. */
  loggedIn: SearchPage;
  /** Unauthenticated API client. */
  api: BookingApiClient;
  /** API client already authenticated as the standard user. */
  authedApi: BookingApiClient;
};

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  searchPage: async ({ page }, use) => use(new SearchPage(page)),
  bookingPage: async ({ page }, use) => use(new BookingPage(page)),

  loggedIn: async ({ loginPage, searchPage }, use) => {
    await loginPage.open();
    await loginPage.login(USERS.standard.username, USERS.standard.password);
    await expect(searchPage.heading).toBeVisible();
    await use(searchPage);
  },

  api: async ({ request }, use) => use(new BookingApiClient(request)),

  authedApi: async ({ request }, use) => {
    const client = new BookingApiClient(request);
    const res = await client.login(USERS.standard.username, USERS.standard.password);
    expect(res.status(), 'API login should succeed').toBe(200);
    await use(client);
  },
});

export { expect };
