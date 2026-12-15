import { expect, Locator, Page } from '@playwright/test'
import AbstractPage from './abstractPage'

export default class ProductDetailsPage extends AbstractPage {
  readonly header: Locator

  readonly breadcrumbs: Locator

  readonly summaryCard: Locator

  readonly backToProductButton: Locator

  readonly productRow: Locator

  readonly productName: Locator

  readonly productPrice: Locator

  readonly productDescription: Locator

  readonly productImage: Locator

  readonly quantity: Locator

  readonly basketLabel: Locator

  readonly basketTotal: Locator

  readonly ingredientsSection: Locator

  readonly allergensSection: Locator

  readonly nutritionSection: Locator

  readonly addToBasketButton: Locator

  readonly decreaseQuantityButton: Locator

  readonly increaseQuantityButton: Locator

  readonly basketImage: Locator

  private constructor(page: Page) {
    super(page)
    this.header = page.locator('h1')
    this.breadcrumbs = page.locator('.govuk-breadcrumbs__link', { hasText: 'Home' })
    this.summaryCard = page.locator('.summary-card')
    this.backToProductButton = page.getByText('Back to all products')
    this.productRow = page.locator('.product-row')
    this.productImage = this.productRow.locator('img')
    this.productName = this.productRow.locator('h2')
    this.productDescription = this.productRow.locator('.govuk-body')
    this.productPrice = this.productRow.locator('.govuk-heading-l').last()
    this.quantity = this.productRow.locator('[data-qa="product-quantity"]')
    this.ingredientsSection = page.getByText('Ingredients')
    this.allergensSection = page.getByText('Allergens')
    this.nutritionSection = page.getByText('Quick nutrition guide')
    this.addToBasketButton = this.productRow.getByRole('button', { name: /^Add to basket/ })
    this.decreaseQuantityButton = this.productRow.getByRole('button', { name: /^Remove one/ })
    this.increaseQuantityButton = this.productRow.getByRole('button', { name: /^Add one more/ })
    this.basketLabel = page.locator('[data-basket-label]')
    this.basketTotal = page.locator('[data-basket-total]')
    this.basketImage = this.summaryCard.locator('.icon-basket')
  }

  static async verifyOnPage(page: Page): Promise<ProductDetailsPage> {
    const productPage = new ProductDetailsPage(page)
    await expect(productPage.header).toBeVisible()
    return productPage
  }
}
