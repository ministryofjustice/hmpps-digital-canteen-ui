import { expect, test } from '@playwright/test'
import { loginWithPrisonerAuth } from '../testUtils'
import CanteenHomePage from '../pages/canteenHomePage'
import digitalCanteenApi from '../mockApis/digitalCanteenApi'

test.describe('Canteen home page', () => {
  test.beforeEach(async ({ page }) => {
    await digitalCanteenApi.stubGetBalances('A-BOOKING-ID')
    await digitalCanteenApi.stubPrisonCatalogue('CKI')
    await loginWithPrisonerAuth(page)
    await page.goto('/canteen')
  })

  test('can see page heading with username', async ({ page }) => {
    await CanteenHomePage.verifyOnPage(page)
    await expect(page.locator('h1')).toContainText("A TestUser's Canteen")
  })

  test('can see all expected tabs', async ({ page }) => {
    const canteenPage = await CanteenHomePage.verifyOnPage(page)

    const tabs = (await canteenPage.items.allTextContents()).map(text => text.trim())
    expect(tabs).toEqual(['Shop Canteen', 'Current order', 'Previous orders'])
  })

  test('can see summary cards', async ({ page }) => {
    const canteenHomePage = await CanteenHomePage.verifyOnPage(page)
    // Verify summary card labels
    await expect(canteenHomePage.summaryLabels.nth(0)).toHaveText('Canteen spends balance')
    await expect(canteenHomePage.summaryLabels.nth(1)).toContainText('Basket total')
    await expect(canteenHomePage.summaryLabels.nth(2)).toHaveText('Canteen closes on')
    await expect(canteenHomePage.summaryLabels.nth(3)).toHaveText('You have')
    // Verify summary card values
    await expect(canteenHomePage.summaryValues.nth(0)).toContainText('£')
    await expect(canteenHomePage.summaryValues.nth(1)).toContainText('£')
    await expect(canteenHomePage.summaryValues.nth(2)).toContainText('Friday')
    await expect(canteenHomePage.summaryValues.nth(3)).toContainText('hours left to order')
  })

  test('can see spends balance', async ({ page }) => {
    const canteenHomePage = await CanteenHomePage.verifyOnPage(page)
    await expect(canteenHomePage.summaryValues.nth(0)).toHaveText('£100.00')
  })

  test('can see search component', async ({ page }) => {
    const canteenPage = await CanteenHomePage.verifyOnPage(page)
    await expect(canteenPage.searchLabel).toHaveText('Search for products')
    await expect(canteenPage.searchHint).toHaveText('You can search by name or description')
    await expect(canteenPage.searchInput).toBeVisible()
    await expect(canteenPage.searchButton).toBeVisible()
    await expect(canteenPage.searchButton).toHaveText('Search')
  })

  test('can see the categories, with All products active', async ({ page }) => {
    const canteenPage = await CanteenHomePage.verifyOnPage(page)

    const categories = (await canteenPage.categories.allTextContents()).map(text => text.trim())
    expect(categories).toEqual(['All products (14)', 'Batteries (4)', 'Hot drinks - tea (5)', 'Stamps (5)'])
    await expect(canteenPage.activeCategory).toHaveText('All products (14)')
  })

  test('can see the products', async ({ page }) => {
    const canteenPage = await CanteenHomePage.verifyOnPage(page)

    await expect(canteenPage.productsHeading).toHaveText('All products (14)')
    await expect(canteenPage.productCards).toHaveCount(12)

    const stamp = canteenPage.productCards.first()
    await expect(stamp.getByRole('link', { name: '10p Postage Stamp' })).toHaveAttribute(
      'href',
      '/canteen/product/prod_01M9WJNAFVMDABS95T39JD5N44',
    )
    await expect(stamp.getByText('No allergens')).toBeVisible()
    await expect(stamp.getByText('£0.10')).toBeVisible()
    await expect(stamp.getByRole('button', { name: 'Add to basket 10p Postage Stamp' })).toBeVisible()
  })

  test("can see a category's products", async ({ page }) => {
    await page.goto('/canteen?category=HOT+DRINKS+-+TEA')
    const canteenPage = await CanteenHomePage.verifyOnPage(page)

    await expect(canteenPage.productsHeading).toHaveText('Hot drinks - tea (5)')
    await expect(canteenPage.activeCategory).toHaveText('Hot drinks - tea (5)')
    await expect(canteenPage.productCards).toHaveCount(5)
    await expect(canteenPage.productCard('PG Tips 40s')).toBeVisible()
  })

  test('can see the page links', async ({ page }) => {
    const canteenPage = await CanteenHomePage.verifyOnPage(page)

    await expect(canteenPage.pagination.getByRole('link', { name: 'Page 2' })).toBeVisible()
    await expect(canteenPage.pagination.getByRole('link', { name: /Next/ })).toHaveAttribute('href', '/canteen?page=2')
  })
})
