# SkyBook TypeScript Playwright Framework

![Playwright](https://img.shields.io/badge/Playwright-TypeScript-2EAD33)
![Tests](https://img.shields.io/badge/tests-UI%20%7C%20API%20%7C%20Accessibility-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6)

An enterprise-style Playwright + TypeScript framework for a controlled airline booking application. It demonstrates page-object design, custom fixtures, typed API testing, end-to-end UI coverage, accessibility checks, parallel execution, report merging, a quality gate, and sharded CI.

The System Under Test is **SkyBook**, a dependency-light Node.js demo application located in [`demo-app/`](demo-app). The demo app is started automatically unless `BASE_URL` is set.

## Highlights

- **Page Object Model:** reusable locators and actions in `src/pages/`
- **Custom fixtures:** authenticated UI/API setup through `src/fixtures/`
- **Typed API client:** authenticated REST calls through `src/api/BookingApiClient.ts`
- **Test data factories:** unique passenger data and route/user constants
- **UI and API consistency:** booking created in the UI is verified through the API
- **Accessibility:** axe-core WCAG 2.1 A/AA scans on key screens
- **Cross-browser:** Chromium, Firefox, WebKit, and mobile-Safari project profiles
- **CI quality controls:** sharding, report merging, flaky/pass-rate thresholds, and optional AI triage
- **Failure diagnostics:** screenshots, video, and traces retained on failures

## Architecture

```mermaid
flowchart LR
  UI[tests/ui] --> FX[Custom fixtures]
  API[tests/api] --> FX
  A11Y[tests/a11y] --> FX
  FX --> POM[Page objects]
  FX --> CLIENT[Typed API client]
  FX --> DATA[Test data factories]
  POM --> APP[(SkyBook demo app)]
  CLIENT --> APP
  CI[Sharded GitHub Actions] --> MERGE[Merged reports]
  MERGE --> GATE{Quality gate}
  GATE --> TRIAGE[Optional AI triage]
```

## Repository structure

```text
skybook-ts-framework/
├── demo-app/                 SkyBook UI and REST API
│   ├── public/               Static demo application assets
│   └── server.js             Express-compatible Node server
├── src/
│   ├── api/                  BookingApiClient typed API wrapper
│   ├── data/                 Passenger, route, and user factories
│   ├── fixtures/             Custom Playwright fixtures
│   └── pages/                BasePage, LoginPage, SearchPage, BookingPage
├── tests/
│   ├── api/                  Authentication and booking API tests
│   ├── ui/                   Login, search, and booking E2E tests
│   └── a11y/                 axe-core WCAG accessibility tests
├── ci/skybook-ci.yml         GitHub Actions workflow template
├── scripts/quality-gate.mjs  Report-based pass/flaky gate
├── global-setup.ts           Health check and local data reset
├── merge.config.ts           Shard report merge configuration
├── playwright.config.ts      Projects, web server, reporters, and retries
└── package.json              Local scripts and dependencies
```

## Test coverage

| Area | Examples |
|---|---|
| Authentication | Valid login, wrong password, unknown/locked account, logout |
| Flight search | Available flights, sold-out flights, no-flight route, same-city validation |
| Booking UI | Passenger form, confirmation, PNR, total, invalid email, seat limits |
| API health/auth | Health contract, valid token, 401/423 login errors |
| Booking lifecycle | Create, read, cancel, authentication, unknown IDs/flights, validation, overbooking |
| Accessibility | Login, search results, booking form, visible form fields |
| Cross-browser | Chromium, Firefox, WebKit, and mobile Safari smoke coverage |

All browser/UI tests use role-, label-, test-id-, or semantic locators where practical. Test data is unique to prevent parallel-test collisions, and local global setup resets demo-app data before a run.

## Getting started

From the repository root:

```bash
cd "Playwright TypeScript Framework/skybook-ts-framework"
npm install
npx playwright install
npm test
```

The default `npm test` command starts SkyBook on `http://localhost:3000` and runs all configured projects. Browser executables must be installed locally before a browser test can run.

To start SkyBook manually:

```bash
npm run app
```

## Common commands

| Command | Purpose |
|---|---|
| `npm test` | Run all test projects |
| `npm run test:smoke` | Run tests tagged `@smoke` |
| `npm run test:api` | Run API tests |
| `npm run test:ui` | Run UI tests on Chromium |
| `npm run test:a11y` | Run axe-core accessibility tests |
| `npm run test:cross-browser` | Run Chromium, Firefox, WebKit, and mobile-Safari UI projects |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run quality-gate` | Evaluate the latest JSON report |
| `npm run report` | Open the HTML report server |

You can run a focused spec directly:

```bash
npx playwright test tests/ui/booking-e2e.spec.ts --project=chromium
npx playwright test tests/a11y/accessibility.spec.ts --project=a11y
npx playwright test tests/api/bookings.api.spec.ts --project=api
```

## Reports and debugging

Local report locations:

- HTML: `reports/html/index.html`
- JSON: `reports/results.json`
- JUnit: `reports/junit.xml`
- Failure artifacts: `test-results/`

The Playwright configuration retains traces, screenshots, and video on failures. Retries are enabled in CI so intermittent failures can be identified without hiding their first outcome.

If port `9323` is occupied, stop the existing HTML report server or run:

```bash
npx playwright show-report reports/html --port 9324
```

## Environment configuration

Copy `.env.example` if you want to configure environment variables explicitly:

```dotenv
BASE_URL=
TEST_USERNAME=
TEST_PASSWORD=
MIN_PASS_RATE=100
MAX_FLAKY=2
```

- Leave `BASE_URL` empty to use the local demo app.
- Set `BASE_URL` when testing another environment.
- Set `TEST_USERNAME` and `TEST_PASSWORD` only when credentials differ from the demo-app defaults.
- `MIN_PASS_RATE` and `MAX_FLAKY` control the local quality gate.

The local demo app accounts and password are defined in `src/data/factories.ts`.

## Quality gate

`scripts/quality-gate.mjs` reads `reports/results.json` and fails when:

- pass rate is below `MIN_PASS_RATE` (default `100%`)
- flaky-test count exceeds `MAX_FLAKY` (default `2`)
- no tests were executed

Run it after a local JSON-producing test run:

```bash
npx playwright test --reporter=json
npm run quality-gate
```

## CI/CD

`ci/skybook-ci.yml` is a GitHub Actions workflow template. Copy it to `.github/workflows/skybook-ci.yml` to enable it.

The workflow:

1. runs TypeScript type checking
2. runs impacted tests for pull requests
3. runs the complete suite in three shards
4. installs Chromium, Firefox, and WebKit browsers
5. merges blob reports into HTML, JSON, and JUnit output
6. uploads reports for 14 days
7. applies the quality gate
8. optionally triages failures with `ai-test-intelligence`

The file only triggers for changes under `skybook-ts-framework/`, so it can run alongside workflows for the root JavaScript framework.

## AI-assisted CI

The repository can use [ai-test-intelligence](https://github.com/Pavan098/ai-test-intelligence) to:

- select specs affected by changed files on pull requests
- classify failed tests as product defects, test defects, environment problems, or flakes
- write a failure summary into the GitHub job summary

AI triage is optional and can run in rules-only mode without an API key.

## Notable defensive test cases

- **Seat validation:** zero and out-of-range seats must return `422` validation errors.
- **Overbooking:** a request for more seats than remain must return `409`.
- **Authentication:** unauthenticated booking creation must return `401`.
- **Locked accounts:** login must return `423` and a clear error.
- **UI/API consistency:** UI booking data must match the REST API record.
- **Accessibility:** key screens are scanned for WCAG 2.1 A/AA violations.

## Troubleshooting

- **Browser executable missing:** run `npx playwright install`.
- **Port 3000 already used:** stop the existing app or set `BASE_URL` to the running instance.
- **Port 9323 already used:** open/stop the existing report server or choose another port.
- **No report generated:** run tests with the local HTML/JSON reporters and check `reports/`.
- **External environment:** set `BASE_URL`, `TEST_USERNAME`, and `TEST_PASSWORD`; local global reset will not run.
- **TypeScript errors:** run `npm run typecheck` to obtain exact file and line diagnostics.

---

**Author:** Pavan Motwani — Senior QA Automation Engineer
