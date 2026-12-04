import { expect, type Locator, type Page } from '@playwright/test'
import AbstractPage from './abstractPage'

export default class PreviousOrdersPage extends AbstractPage {
  readonly header: Locator

  readonly selectedTab: Locator

  readonly heading: Locator

  readonly columnHeadings: Locator

  readonly orderRows: Locator

  readonly backLink: Locator

  private constructor(page: Page) {
    super(page)
    this.header = page.locator('h1')
    this.selectedTab = page.locator('.moj-sub-navigation__link[aria-current="page"]')
    this.heading = page.getByRole('heading', { level: 2, name: 'Previous orders' })
    this.columnHeadings = page.locator('[data-qa="previous-orders"] thead th')
    this.orderRows = page.locator('[data-qa="previous-orders"] tbody tr')
    this.backLink = page.locator('.govuk-back-link')
  }

  static async verifyOnPage(page: Page): Promise<PreviousOrdersPage> {
    const previousOrdersPage = new PreviousOrdersPage(page)
    await expect(previousOrdersPage.heading).toBeVisible()
    return previousOrdersPage
  }
}
