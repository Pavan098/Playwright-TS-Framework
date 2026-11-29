import { request, type FullConfig } from '@playwright/test';

/** Verifies the environment is healthy and starts every run from clean test data. */
export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL ?? 'http://localhost:3000';
  const ctx = await request.newContext({ baseURL });

  const health = await ctx.get('/api/health');
  if (!health.ok()) {
    throw new Error(`Environment not ready: GET /api/health returned ${health.status()}`);
  }

  if (!process.env.BASE_URL) {
    await ctx.post('/api/test/reset');
  }
  await ctx.dispose();
}
