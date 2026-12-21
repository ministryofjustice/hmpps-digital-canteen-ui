import { expect, Locator, Page } from '@playwright/test'
import AbstractPage from './abstractPage'

export default class ReviewOrderPage extends AbstractPage {
  readonly header: Locator

  readonly table: Locator

  readonly caption: Locator

  readonly headers: Locator

  readonly rows: Locator

  readonly summaryRows: Locator

  readonly sendOrderButton: Locator

  readonly backToCanteen: Locator

  private constructor(page: Page) {
    super(page)
    this.header = page.locator('h1')
    this.table = page.locator('table[data-module="moj-sortable-table"]')

    // Table structure locators
    this.caption = this.table.locator('caption')
    this.headers = this.table.locator('thead th')
    this.rows = this.table.locator('tbody tr')
    this.summaryRows = page.locator('.govuk-summary-list__row')
    this.sendOrderButton = page.getByRole('button', {
      name: 'Send order',
    })
    this.backToCanteen = page.getByRole('button', {
      name: 'Back to Canteen',
    })
  }

  static async verifyOnPage(page: Page): Promise<ReviewOrderPage> {
    const reviewOrderPage = new ReviewOrderPage(page)
    await expect(reviewOrderPage.header).toContainText('Checkout')
    return reviewOrderPage
  }
}
