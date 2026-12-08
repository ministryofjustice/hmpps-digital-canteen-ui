import { expect, type Locator, type Page } from '@playwright/test'
import AbstractPage from './abstractPage'

export default class PreviousOrderDetailsPage extends AbstractPage {
  readonly header: Locator

  readonly selectedTab: Locator

  readonly heading: Locator

  readonly orderInformationTitle: Locator

  readonly orderInformationKeys: Locator

  readonly orderInformationValues: Locator

  readonly itemColumnHeadings: Locator

  readonly itemRows: Locator

  readonly goBackButton: Locator

  private constructor(page: Page) {
    super(page)
    this.header = page.locator('h1')
    this.selectedTab = page.locator('.moj-sub-navigation__link[aria-current="page"]')
    this.heading = page.getByRole('heading', { level: 2, name: 'Order details' })
    this.orderInformationTitle = page.getByRole('heading', { level: 3, name: 'Order information' })
    this.orderInformationKeys = page.locator('[data-qa="order-information"] .govuk-summary-list__key')
    this.orderInformationValues = page.locator('[data-qa="order-information"] .govuk-summary-list__value')
    this.itemColumnHeadings = page.locator('[data-qa="order-items"] thead th')
    this.itemRows = page.locator('[data-qa="order-items"] tbody tr')
    this.goBackButton = page.getByRole('button', { name: 'Go back' })
  }

  static async verifyOnPage(page: Page): Promise<PreviousOrderDetailsPage> {
    const previousOrderDetailsPage = new PreviousOrderDetailsPage(page)
    await expect(previousOrderDetailsPage.heading).toBeVisible()
    return previousOrderDetailsPage
  }
}
