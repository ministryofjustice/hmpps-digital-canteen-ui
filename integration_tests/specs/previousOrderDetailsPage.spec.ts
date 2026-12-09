import { expect, test } from '@playwright/test'
import { loginWithPrisonerAuth, resetStubs } from '../testUtils'
import PreviousOrdersPage from '../pages/previousOrdersPage'
import PreviousOrderDetailsPage from '../pages/previousOrderDetailsPage'

// The orders are the app's mock API responses (server/data/mocks), as the endpoints aren't in the API yet.
// When they are, stub them in mockApis/digitalCanteenApi.ts and update these tests
test.describe('Previous order details page', () => {
  test.beforeEach(async ({ page }) => {
    await resetStubs()
    await loginWithPrisonerAuth(page)
  })

  test("is shown when an order's View button is selected on the Previous orders page", async ({ page }) => {
    await page.goto('/canteen/previous-orders')
    const previousOrdersPage = await PreviousOrdersPage.verifyOnPage(page)

    await previousOrdersPage.orderRows
      .first()
      .getByRole('button', { name: 'View order CAN-1008 from 22 April 2026' })
      .click()

    await expect(page).toHaveURL(/\/canteen\/previous-orders\/order_01MOCK0008$/)
    const orderDetailsPage = await PreviousOrderDetailsPage.verifyOnPage(page)
    await expect(orderDetailsPage.header).toContainText("A TestUser's Canteen")
    await expect(orderDetailsPage.selectedTab).toHaveText('Previous orders')
  })

  test("shows the order's information, and each product with its image, name, description, quantity and price", async ({
    page,
  }) => {
    await page.goto('/canteen/previous-orders/order_01MOCK0008')
    const orderDetailsPage = await PreviousOrderDetailsPage.verifyOnPage(page)

    await expect(orderDetailsPage.orderInformationTitle).toBeVisible()
    await expect(orderDetailsPage.orderInformationKeys).toHaveText(['Order date', 'Order status', 'Order total'])
    await expect(orderDetailsPage.orderInformationValues).toHaveText(['22 April 2026', 'In progress', '£6.04'])
    await expect(orderDetailsPage.itemColumnHeadings).toHaveText(['Item', 'Quantity', 'Price'])

    await expect(orderDetailsPage.itemRows).toHaveCount(4)
    const firstItem = orderDetailsPage.itemRows.first()
    await expect(firstItem.locator('img')).toBeVisible()
    await expect(firstItem.getByRole('link', { name: 'Blackcurrant Squash 1L' })).toHaveAttribute(
      'href',
      '/canteen/product/blackcurrant-squash-1l',
    )
    await expect(firstItem.getByTestId('order-item-description')).toHaveText(
      'Concentrated blackcurrant squash with no added sugar',
    )
    await expect(firstItem.locator('td').nth(1)).toHaveText('1')
    await expect(firstItem.locator('td').nth(2)).toHaveText('£ 1.45')
  })

  test('the products can be sorted by price', async ({ page }) => {
    await page.goto('/canteen/previous-orders/order_01MOCK0008')
    const orderDetailsPage = await PreviousOrderDetailsPage.verifyOnPage(page)

    await page.getByRole('button', { name: 'Price' }).click()

    await expect(orderDetailsPage.itemRows.locator('td:nth-child(3)')).toHaveText([
      '£ 0.70',
      '£ 1.45',
      '£ 1.89',
      '£ 2.00',
    ])
  })

  test('the Go back button goes back to the Previous orders page', async ({ page }) => {
    await page.goto('/canteen/previous-orders/order_01MOCK0008')
    const orderDetailsPage = await PreviousOrderDetailsPage.verifyOnPage(page)

    await orderDetailsPage.goBackButton.click()

    await expect(page).toHaveURL(/\/canteen\/previous-orders$/)
    await PreviousOrdersPage.verifyOnPage(page)
  })
})
