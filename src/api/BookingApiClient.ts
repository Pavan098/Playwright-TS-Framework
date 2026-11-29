import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { Passenger } from '../data/factories';

export interface BookingRequest {
  flightId: string;
  passenger: Passenger;
  seats?: number;
}

/** Thin, typed wrapper over the SkyBook REST API. Tests call this, never raw URLs. */
export class BookingApiClient {
  private token?: string;

  constructor(private readonly request: APIRequestContext) {}

  private headers(): Record<string, string> {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {};
  }

  async login(username: string, password: string): Promise<APIResponse> {
    const res = await this.request.post('/api/auth/login', { data: { username, password } });
    if (res.ok()) this.token = (await res.json()).token;
    return res;
  }

  health() {
    return this.request.get('/api/health');
  }

  searchFlights(from: string, to: string) {
    return this.request.get('/api/flights', { params: { from, to } });
  }

  createBooking(body: BookingRequest | Record<string, unknown>) {
    return this.request.post('/api/bookings', { data: body, headers: this.headers() });
  }

  getBooking(id: string) {
    return this.request.get(`/api/bookings/${id}`, { headers: this.headers() });
  }

  cancelBooking(id: string) {
    return this.request.delete(`/api/bookings/${id}`, { headers: this.headers() });
  }
}
