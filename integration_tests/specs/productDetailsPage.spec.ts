import { expect, test } from '@playwright/test'
import { loginWithPrisonerAuth, resetStubs } from '../testUtils'
import ProductDetailsPage from '../pages/productDetailsPage'
import digitalCanteenApi from '../mockApis/digitalCanteenApi'
import config from '../../server/config'
import { PATHS } from '../../server/constants/paths'

// A product in the app's mock API responses (server/data/mocks)
const PRODUCT_PAGE = '/canteen/product/prod_01M9WJNAFXTC2Z9K87Z0DT3ZP2'

test.describe('Canteen Product details page', () => {
  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await digitalCanteenApi.stubPrisonCatalogue('CKI')
    await digitalCanteenApi.stubGetProducts('prod_01M9WJNAFXTC2Z9K87Z0DT3ZP2')
    await loginWithPrisonerAuth(page)
    await page.goto(PRODUCT_PAGE)
  })

  test('can see page heading with username', async ({ page }) => {
    await expect(page.locator('h1')).toContainText("A TestUser's Canteen")
  })
  test('can see correct breadcrumbs', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Home' })).toHaveAttribute('href', config.launchpadHome)

    await expect(page.getByRole('link', { name: 'Canteen' })).toHaveAttribute('href', '/')

    await expect(page.locator('.govuk-breadcrumbs__list-item').last()).toContainText('Tetley Tea Original 80s')
  })

  test('can see basket summary card', async ({ page }) => {
    const productDetailsPage = await ProductDetailsPage.verifyOnPage(page)
    await expect(productDetailsPage.basketImage).toBeVisible()
    await expect(productDetailsPage.basketLabel).toHaveText('Basket total (0 items)')
    await expect(productDetailsPage.basketTotal).toHaveText('£ 0.00')
  })

  test('can see back to all products link', async ({ page }) => {
    const productDetailsPage = await ProductDetailsPage.verifyOnPage(page)
    await expect(productDetailsPage.backToProductButton).toBeVisible()
  })

  test('returns to products page', async ({ page }) => {
    const productDetailsPage = await ProductDetailsPage.verifyOnPage(page)
    await productDetailsPage.backToProductButton.click()
    await expect(page).toHaveURL(PATHS.LANDING_PAGE)
  })

  test('displays product information', async ({ page }) => {
    const productDetailsPage = await ProductDetailsPage.verifyOnPage(page)
    await expect(productDetailsPage.productImage).toBeVisible()
    await expect(productDetailsPage.productName).toHaveText('Tetley Tea Original 80s')
    await expect(productDetailsPage.productDescription).toBeVisible()
    await expect(productDetailsPage.productPrice).toHaveText('£3.35')
    await expect(productDetailsPage.addToBasketButton).toBeVisible()
    await expect(productDetailsPage.ingredientsSection).toBeVisible()
    await expect(productDetailsPage.allergensSection).toBeVisible()
    await expect(productDetailsPage.nutritionSection).toBeVisible()
  })

  test('adding the product shows its quantity and updates the basket total, without reloading', async ({ page }) => {
    const productDetailsPage = await ProductDetailsPage.verifyOnPage(page)
    await page.evaluate(() => {
      ;(window as unknown as { notReloaded: boolean }).notReloaded = true
    })

    await productDetailsPage.addToBasketButton.click()
    await expect(productDetailsPage.quantity).toHaveText('1 in basket')
    await expect(productDetailsPage.basketLabel).toHaveText('Basket total (1 item)')
    await expect(productDetailsPage.basketTotal).toHaveText('£ 3.35')

    await productDetailsPage.increaseQuantityButton.click()
    await expect(productDetailsPage.quantity).toHaveText('2 in basket')
    await expect(productDetailsPage.basketTotal).toHaveText('£ 6.70')

    await productDetailsPage.decreaseQuantityButton.click()
    await productDetailsPage.decreaseQuantityButton.click()
    await expect(productDetailsPage.addToBasketButton).toBeVisible()
    await expect(productDetailsPage.basketTotal).toHaveText('£ 0.00')

    expect(await page.evaluate(() => (window as unknown as { notReloaded?: boolean }).notReloaded)).toBe(true)
  })

  test('the basket is the same on the Canteen home page', async ({ page }) => {
    const productDetailsPage = await ProductDetailsPage.verifyOnPage(page)
    await productDetailsPage.addToBasketButton.click()
    await expect(productDetailsPage.quantity).toHaveText('1 in basket')

    // The home page shows the prisoner's spends balance
    await digitalCanteenApi.stubGetBalances('A-BOOKING-ID')
    await page.goto('/canteen?category=HOT DRINKS - TEA')
    await expect(page.locator('[data-basket-label]')).toHaveText('Basket total (1 item)')
    await expect(
      page
        .locator('[data-qa="product-card"]', { hasText: 'Tetley Tea Original 80s' })
        .locator('[data-qa="product-quantity"]'),
    ).toHaveText('1 in basket')
  })

  test("shows page not found for a product that isn't in the catalogue", async ({ page }) => {
    const response = await page.goto('/canteen/product/not-a-product')
    expect(response?.status()).toEqual(404)
  })
})

test.describe('Canteen Product details page without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await digitalCanteenApi.stubPrisonCatalogue('CKI')
    await digitalCanteenApi.stubGetProducts('prod_01M9WJNAFV6306QJT1DK9XM24C')
    await loginWithPrisonerAuth(page)
    await page.goto('/canteen/product/prod_01M9WJNAFV6306QJT1DK9XM24C')
  })

  test('the basket control works as a form, returning to the product page', async ({ page }) => {
    let productDetailsPage = await ProductDetailsPage.verifyOnPage(page)

    await productDetailsPage.addToBasketButton.click()

    await expect(page).toHaveURL(
      /\/canteen\/product\/prod_01M9WJNAFV6306QJT1DK9XM24C#basket-control-variant_01M9WJNB3Q4SVVVGH9B7049JCF$/,
    )

    productDetailsPage = await ProductDetailsPage.verifyOnPage(page)
    await expect(productDetailsPage.quantity).toHaveText('1 in basket')
    await expect(productDetailsPage.basketLabel).toHaveText('Basket total (1 item)')

    await productDetailsPage.increaseQuantityButton.click()
    await expect(productDetailsPage.basketTotal).toHaveText('£ 3.40')
  })
})
