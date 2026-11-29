#!/usr/bin/env node
/**
 * Quality gate: reads the Playwright JSON report and fails the build when
 * results fall below the agreed thresholds. Writes a Markdown summary to the
 * GitHub Actions job summary when running in CI.
 *
 *   MIN_PASS_RATE  (default 100)  minimum % of tests that must pass
 *   MAX_FLAKY      (default 2)    max tests allowed to pass only on retry
 */
import { readFileSync, appendFileSync, existsSync } from 'fs';

const REPORT = process.argv[2] ?? 'reports/results.json';
const MIN_PASS_RATE = Number(process.env.MIN_PASS_RATE ?? 100);
const MAX_FLAKY = Number(process.env.MAX_FLAKY ?? 2);

if (!existsSync(REPORT)) {
  console.error(`❌ Report not found: ${REPORT}. Run the tests first.`);
  process.exit(1);
}

const report = JSON.parse(readFileSync(REPORT, 'utf8'));
const { expected = 0, unexpected = 0, flaky = 0, skipped = 0, duration = 0 } = report.stats ?? {};
const executed = expected + unexpected + flaky;
const passRate = executed ? ((expected + flaky) / executed) * 100 : 0;

// Collect failing test titles for the summary
const failures = [];
const walk = (suite, trail = []) => {
  const names = suite.title ? [...trail, suite.title] : trail;
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests ?? []) {
      if (t.status === 'unexpected') failures.push(`[${t.projectName}] ${[...names, spec.title].join(' › ')}`);
    }
  }
  for (const child of suite.suites ?? []) walk(child, names);
};
(report.suites ?? []).forEach((s) => walk(s));

const checks = [
  { name: `Pass rate ≥ ${MIN_PASS_RATE}%`, ok: passRate >= MIN_PASS_RATE, value: `${passRate.toFixed(1)}%` },
  { name: `Flaky tests ≤ ${MAX_FLAKY}`, ok: flaky <= MAX_FLAKY, value: String(flaky) },
  { name: 'Tests executed > 0', ok: executed > 0, value: String(executed) },
];
const passed = checks.every((c) => c.ok);

const md = [
  `## ${passed ? '✅' : '❌'} Quality gate ${passed ? 'passed' : 'failed'}`,
  '',
  `| Passed | Failed | Flaky | Skipped | Duration |`,
  `|---|---|---|---|---|`,
  `| ${expected} | ${unexpected} | ${flaky} | ${skipped} | ${(duration / 1000).toFixed(1)}s |`,
  '',
  '| Check | Result | Value |',
  '|---|---|---|',
  ...checks.map((c) => `| ${c.name} | ${c.ok ? '✅' : '❌'} | ${c.value} |`),
  ...(failures.length ? ['', '### Failed tests', ...failures.map((f) => `- ${f}`)] : []),
].join('\n');

console.log(md);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
process.exit(passed ? 0 : 1);
