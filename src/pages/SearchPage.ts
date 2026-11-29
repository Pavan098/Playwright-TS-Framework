import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class SearchPage extends BasePage {
  readonly heading: Locator;
  readonly from: Locator;
  readonly to: Locator;
  readonly searchButton: Locator;
  readonly resultCount: Locator;
  readonly results: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Search flights' });
    this.from = page.getByLabel('From');
    this.to = page.getByLabel('To');
    this.searchButton = page.getByRole('button', { name: 'Search' });
    this.resultCount = page.locator('#result-count');
    this.results = page.getByRole('list', { name: 'Flight results' }).getByRole('listitem');
    this.error = page.locator('#search-error');
  }

  async search(from: string, to: string) {
    await this.from.selectOption(from);
    await this.to.selectOption(to);
    await this.searchButton.click();
  }

  flight(flightId: string): Locator {
    return this.page.getByTestId(`flight-${flightId}`);
  }

  async selectFlight(flightId: string) {
    await this.flight(flightId).getByRole('button', { name: `Select ${flightId}` }).click();
  }
}
