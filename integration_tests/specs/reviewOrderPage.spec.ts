import { expect, test } from '@playwright/test'
import { loginWithPrisonerAuth } from '../testUtils'
import ReviewOrderPage from '../pages/reviewOrderPage'
import config from '../../server/config'
import digitalCanteenApi, { addBasketItems } from '../mockApis/digitalCanteenApi'

test.describe('Review Order page', () => {
  test.beforeEach(async ({ page }) => {
    await digitalCanteenApi.stubGetBalances('A-BOOKING-ID')
    await loginWithPrisonerAuth(page)
    await addBasketItems(page)
    await page.goto('/canteen/review-order')
  })

  test('can see page heading with username', async ({ page }) => {
    await ReviewOrderPage.verifyOnPage(page)
    await expect(page.locator('h1')).toContainText('Checkout')
  })

  test('can see correct breadcrumbs', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Home' })).toHaveAttribute('href', config.launchpadHome)

    await expect(page.getByRole('link', { name: 'Canteen' })).toHaveAttribute('href', '/')

    await expect(page.locator('.govuk-breadcrumbs__list-item').last()).toContainText('Checkout')
  })

  test('Table data: caption, headers, initial rows, and Remove item', async ({ page }) => {
    const checkoutPage = await ReviewOrderPage.verifyOnPage(page)
    await expect(checkoutPage.table).toBeVisible()
    await expect(checkoutPage.caption).toContainText("A TestUser's Basket")
    await expect(checkoutPage.headers).toHaveCount(4)

    // Verify initial row values
    await expect(checkoutPage.rows).toHaveCount(2)

    const firstRowCells = checkoutPage.rows.nth(0).locator('td')
    await expect(firstRowCells.nth(0)).toContainText('10p Postage Stamp')
    await expect(firstRowCells.nth(1).locator('.app-quantity-selector__value')).toContainText('1')
    await expect(firstRowCells.nth(2)).toHaveText('£ 0.10')

    const secondRowCells = checkoutPage.rows.nth(1).locator('td')
    await expect(secondRowCells.nth(0)).toContainText('Apple Juice 1L')
    await expect(secondRowCells.nth(1).locator('.app-quantity-selector__value')).toContainText('1')
    await expect(secondRowCells.nth(2)).toHaveText('£ 1.10')

    // Remove first item
    await firstRowCells.locator('[data-basket-action="remove"]').click()

    await expect(checkoutPage.rows).toHaveCount(1)

    const rowCells = checkoutPage.rows.nth(0).locator('td')
    await expect(rowCells.nth(0)).toContainText('Apple Juice 1L')
    await expect(rowCells.nth(1).locator('.app-quantity-selector__value')).toContainText('1')
    await expect(rowCells.nth(2)).toHaveText('£ 1.10')

    // still 1 item in basket Send Order Button is enabled
    await expect(page.getByRole('button', { name: 'Send order' })).toBeEnabled()

    await rowCells.locator('[data-basket-action="remove"]').click()

    // No item into the basket so button diabled
    await expect(page.getByRole('button', { name: 'Send order' })).toBeDisabled()
  })

  test('can see review orders details', async ({ page }) => {
    const checkoutPage = await ReviewOrderPage.verifyOnPage(page)
    await expect(checkoutPage.summaryRows).toHaveCount(3)

    await expect(checkoutPage.summaryRows.nth(0)).toContainText('Spends')
    await expect(checkoutPage.summaryRows.nth(0)).toContainText('£ 100.00')

    await expect(checkoutPage.summaryRows.nth(1)).toContainText('Basket total')
    await expect(checkoutPage.summaryRows.nth(1)).toContainText('£ 1.20')

    await expect(checkoutPage.summaryRows.nth(2)).toContainText('Spends after order')
    await expect(checkoutPage.summaryRows.nth(2)).toContainText('£ 98.80')
  })

  test('can see button group', async ({ page }) => {
    const checkoutPage = await ReviewOrderPage.verifyOnPage(page)
    await expect(checkoutPage.sendOrderButton).toBeVisible()
    await expect(checkoutPage.sendOrderButton).toHaveClass(/govuk-button/)

    await expect(checkoutPage.backToCanteen).toBeVisible()
    await expect(checkoutPage.backToCanteen).toHaveClass(/govuk-button--secondary/)
    await expect(checkoutPage.backToCanteen).toHaveAttribute('href', '/canteen')
  })

  test('navigates back to canteen when clicking Back to Canteen', async ({ page }) => {
    await page.getByRole('button', { name: 'Back to Canteen' }).click()
    await expect(page).toHaveURL(/\/canteen$/)
  })
})
