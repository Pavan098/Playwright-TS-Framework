import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import type { Passenger } from '../data/factories';

export class BookingPage extends BasePage {
  readonly selectedFlight: Locator;
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly email: Locator;
  readonly seats: Locator;
  readonly confirm: Locator;
  readonly error: Locator;
  readonly confirmationHeading: Locator;
  readonly bookingId: Locator;
  readonly pnr: Locator;
  readonly total: Locator;

  constructor(page: Page) {
    super(page);
    this.selectedFlight = page.locator('#selected-flight');
    this.firstName = page.getByLabel('First name');
    this.lastName = page.getByLabel('Last name');
    this.email = page.getByLabel('Email');
    this.seats = page.getByLabel('Seats');
    this.confirm = page.getByRole('button', { name: 'Confirm booking' });
    this.error = page.locator('#booking-error');
    this.confirmationHeading = page.getByRole('heading', { name: 'Booking confirmed' });
    this.bookingId = page.getByTestId('booking-id');
    this.pnr = page.getByTestId('pnr');
    this.total = page.getByTestId('total');
  }

  async fillPassenger(passenger: Passenger, seats = 1) {
    await this.firstName.fill(passenger.firstName);
    await this.lastName.fill(passenger.lastName);
    await this.email.fill(passenger.email);
    await this.seats.fill(String(seats));
  }

  async book(passenger: Passenger, seats = 1) {
    await this.fillPassenger(passenger, seats);
    await this.confirm.click();
  }
}
