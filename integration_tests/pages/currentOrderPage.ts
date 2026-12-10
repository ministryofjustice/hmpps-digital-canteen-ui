import { expect, Locator, Page } from '@playwright/test'
import AbstractPage from './abstractPage'

export default class CurrentOrderPage extends AbstractPage {
  readonly header: Locator

  readonly breadcrumbs: Locator

  readonly table: Locator

  readonly caption: Locator

  readonly headers: Locator

  readonly rows: Locator

  readonly orderTotal: Locator

  readonly orderTotalLabel: Locator

  readonly orderTotalValue: Locator

  readonly buttonGroup: Locator

  private constructor(page: Page) {
    super(page)
    this.header = page.locator('h1')
    this.breadcrumbs = page.locator('.govuk-breadcrumbs__link', { hasText: 'Home' })
    this.table = page.locator('table[data-module="moj-sortable-table"]')
    this.caption = this.table.locator('caption')
    this.headers = this.table.locator('thead th')
    this.rows = this.table.locator('tbody tr')
    this.orderTotal = page.locator('.order-total')
    this.orderTotalLabel = page.locator('.order-total__label')
    this.orderTotalValue = page.locator('.order-total__amount')
    this.buttonGroup = page.locator('.govuk-button-group')
  }

  static async verifyOnPage(page: Page): Promise<CurrentOrderPage> {
    const currentOrderPage = new CurrentOrderPage(page)
    await expect(currentOrderPage.header).toBeVisible()
    return currentOrderPage
  }
}
