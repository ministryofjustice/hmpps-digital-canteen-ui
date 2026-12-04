import { expect, test } from '@playwright/test'
import { loginWithPrisonerAuth, resetStubs } from '../testUtils'
import PreviousOrdersPage from '../pages/previousOrdersPage'

// The previous orders are the app's mock API responses (server/data/mocks), as the endpoint isn't in the API yet.
// When it is, stub it in mockApis/digitalCanteenApi.ts and update these tests
test.describe('Previous orders page', () => {
  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await loginWithPrisonerAuth(page)
  })

  test('is shown when the Previous orders tab is selected on the Canteen home page', async ({ page }) => {
    await page.goto('/canteen')

    await page.getByRole('link', { name: 'Previous orders' }).click()

    await expect(page).toHaveURL(/\/canteen\/previous-orders$/)
    const previousOrdersPage = await PreviousOrdersPage.verifyOnPage(page)
    await expect(previousOrdersPage.selectedTab).toHaveText('Previous orders')
  })

  test('shows the heading, column headings, and each order with its View button', async ({ page }) => {
    await page.goto('/canteen/previous-orders')
    const previousOrdersPage = await PreviousOrdersPage.verifyOnPage(page)

    await expect(previousOrdersPage.header).toContainText("A TestUser's Canteen")
    await expect(previousOrdersPage.backLink).toHaveText('Back to Launchpad')
    await expect(previousOrdersPage.columnHeadings).toHaveText(['Order date', 'Order status', 'Action'])

    await expect(previousOrdersPage.orderRows).toHaveCount(8)
    const firstOrder = previousOrdersPage.orderRows.first()
    await expect(firstOrder.locator('td').nth(0)).toHaveText('22 April 2026')
    await expect(firstOrder.locator('td').nth(1)).toHaveText('In progress')
    await expect(firstOrder.getByRole('button', { name: 'View order CAN-1008 from 22 April 2026' })).toBeVisible()
    await expect(previousOrdersPage.orderRows.nth(5).locator('td').nth(1)).toHaveText('Cancelled')
  })

  test('the Shop Canteen tab goes back to the Canteen home page', async ({ page }) => {
    await page.goto('/canteen/previous-orders')

    await page.getByRole('link', { name: 'Shop Canteen' }).click()

    await expect(page).toHaveURL(/\/canteen$/)
  })
})
