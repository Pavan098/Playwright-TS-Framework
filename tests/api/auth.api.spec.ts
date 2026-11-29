import { test, expect } from '../../src/fixtures';
import { USERS } from '../../src/data/factories';

test.describe('API – auth & health', () => {
  test('health endpoint reports UP', { tag: ['@smoke'] }, async ({ api }) => {
    const res = await api.health();
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ status: 'UP', version: expect.any(String) });
  });

  test('login returns a token for valid credentials', { tag: ['@smoke'] }, async ({ api }) => {
    const res = await api.login(USERS.standard.username, USERS.standard.password);
    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({
      token: expect.stringMatching(/^[0-9a-f-]{36}$/),
      name: USERS.standard.name,
    });
  });

  const negativeCases = [
    { title: 'wrong password', user: USERS.invalid, status: 401, error: 'Invalid username or password' },
    { title: 'unknown user', user: { username: 'ghost', password: 'x' }, status: 401, error: 'Invalid username or password' },
    { title: 'locked account', user: USERS.locked, status: 423, error: 'Account is locked' },
  ];

  for (const c of negativeCases) {
    test(`login rejects ${c.title} with ${c.status}`, { tag: ['@regression'] }, async ({ api }) => {
      const res = await api.login(c.user.username, c.user.password);
      expect(res.status()).toBe(c.status);
      expect(await res.json()).toEqual({ error: c.error });
    });
  }
});
