import { expect, type Locator, type Page } from '@playwright/test'
import AbstractPage from './abstractPage'

export default class OrderSubmittedPage extends AbstractPage {
  readonly panel: Locator

  readonly panelTitle: Locator

  readonly panelBody: Locator

  readonly orderDetailsHeading: Locator

  readonly orderTable: Locator

  readonly orderTableHeaders: Locator

  readonly orderTableRows: Locator

  readonly yourMoneyHeading: Locator

  readonly summaryListKeys: Locator

  readonly summaryListValues: Locator

  readonly whatHappensNextHeading: Locator

  readonly whatHappensNextBody: Locator

  readonly yourOrderLink: Locator

  readonly backToCanteenButton: Locator

  readonly breadcrumbHome: Locator

  readonly breadcrumbCanteen: Locator

  private constructor(page: Page) {
    super(page)
    this.panel = page.locator('.govuk-panel--confirmation')
    this.panelTitle = page.locator('.govuk-panel__title')
    this.panelBody = page.locator('.govuk-panel__body')
    this.orderDetailsHeading = page.getByRole('heading', { name: 'Order details' })
    this.orderTable = page.locator('.govuk-table')
    this.orderTableHeaders = page.locator('.govuk-table__header')
    this.orderTableRows = page.locator('.govuk-table__body .govuk-table__row')
    this.yourMoneyHeading = page.getByRole('heading', { name: 'Your money' })
    this.summaryListKeys = page.locator('.govuk-summary-list__key')
    this.summaryListValues = page.locator('.govuk-summary-list__value')
    this.whatHappensNextHeading = page.getByRole('heading', { name: 'What happens next' })
    this.whatHappensNextBody = page.locator('.govuk-body')
    this.yourOrderLink = page.locator('a', { hasText: 'Your order' })
    this.backToCanteenButton = page.getByRole('button', { name: 'Back to Canteen' })
    this.breadcrumbHome = page.locator('.govuk-breadcrumbs__link', { hasText: 'Home' })
    this.breadcrumbCanteen = page.locator('.govuk-breadcrumbs__link', { hasText: 'Canteen' })
  }

  static async verifyOnPage(page: Page): Promise<OrderSubmittedPage> {
    const orderSubmittedPage = new OrderSubmittedPage(page)
    await expect(orderSubmittedPage.panelTitle).toHaveText('Canteen order submitted')
    return orderSubmittedPage
  }
}
