import { test, expect } from '../../src/fixtures';
import { USERS } from '../../src/data/factories';

test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
  });

  test('valid user can sign in and sees a welcome message', { tag: ['@smoke'] }, async ({ loginPage, searchPage }) => {
    await loginPage.login(USERS.standard.username, USERS.standard.password);

    await expect(loginPage.welcome).toHaveText(`Welcome, ${USERS.standard.name}`);
    await expect(searchPage.heading).toBeVisible();
  });

  test('wrong password shows an error and stays on login', { tag: ['@regression'] }, async ({ loginPage }) => {
    await loginPage.login(USERS.invalid.username, USERS.invalid.password);

    await expect(loginPage.error).toHaveText('Invalid username or password');
    await expect(loginPage.submit).toBeVisible();
  });

  test('locked account is rejected', { tag: ['@regression'] }, async ({ loginPage }) => {
    await loginPage.login(USERS.locked.username, USERS.locked.password);

    await expect(loginPage.error).toHaveText('Account is locked');
  });

  test('empty form shows a required-field message', { tag: ['@regression'] }, async ({ loginPage }) => {
    await loginPage.submit.click();

    await expect(loginPage.error).toHaveText('Username and password are required');
  });

  test('user can log out', { tag: ['@regression'] }, async ({ loginPage }) => {
    await loginPage.login(USERS.standard.username, USERS.standard.password);
    await loginPage.logout.click();

    await expect(loginPage.submit).toBeVisible();
    await expect(loginPage.welcome).toBeHidden();
  });
});
