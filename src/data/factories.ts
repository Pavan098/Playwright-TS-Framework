import { randomBytes } from 'crypto';

export interface Passenger {
  firstName: string;
  lastName: string;
  email: string;
}

const FIRST_NAMES = ['Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan', 'Sara', 'Omar', 'Layla'];
const LAST_NAMES = ['Sharma', 'Patel', 'Khan', 'Mehta', 'Iyer', 'Al Mansoori', 'Desai'];

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const uid = () => randomBytes(4).toString('hex');

/**
 * Test data factory: every call returns fresh, unique data so tests can run
 * in parallel without colliding. Pass overrides for the field under test.
 */
export function buildPassenger(overrides: Partial<Passenger> = {}): Passenger {
  const firstName = pick(FIRST_NAMES);
  const lastName = pick(LAST_NAMES);
  return {
    firstName,
    lastName,
    email: `${firstName}.${uid()}@test.skybook.dev`.toLowerCase(),
    ...overrides,
  };
}

export const ROUTES = {
  withSeats: { from: 'DXB', to: 'BOM', flightId: 'EK501', price: 1250 },
  fewSeats: { from: 'DXB', to: 'BOM', flightId: 'EK503', seatsLeft: 2 },
  soldOut: { from: 'DXB', to: 'AMD', flightId: 'EK521' },
  noFlights: { from: 'BOM', to: 'LAX' },
} as const;

/** Demo-app test accounts. Override with env vars when pointing at another environment. */
export const USERS = {
  standard: {
    username: process.env.TEST_USERNAME ?? 'qa.user',
    password: process.env.TEST_PASSWORD ?? 'Test@123',
    name: 'QA User',
  },
  locked: { username: 'locked.user', password: 'Test@123' },
  invalid: { username: 'qa.user', password: 'wrong-password' },
} as const;
