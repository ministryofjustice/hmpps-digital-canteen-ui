import { expect, test } from '@playwright/test'
import { loginWithPrisonerAuth } from '../testUtils'
import OrderSubmittedPage from '../pages/orderSubmittedPage'

test.describe('Order submitted confirmation page', () => {
  test.beforeEach(async ({ page }) => {
    await loginWithPrisonerAuth(page)
    await page.goto('/canteen/order-submitted')
  })

  test('can see breadcrumbs', async ({ page }) => {
    const orderPage = await OrderSubmittedPage.verifyOnPage(page)
    await expect(orderPage.breadcrumbHome).toBeVisible()
    await expect(orderPage.breadcrumbCanteen).toBeVisible()
  })

  test('can see confirmation panel with order date', async ({ page }) => {
    const orderPage = await OrderSubmittedPage.verifyOnPage(page)
    await expect(orderPage.panelTitle).toHaveText('Canteen order submitted')
    await expect(orderPage.panelBody).toContainText('Order date')
  })

  test('can see order details table with correct headers', async ({ page }) => {
    const orderPage = await OrderSubmittedPage.verifyOnPage(page)
    await expect(orderPage.orderDetailsHeading).toBeVisible()
    await expect(orderPage.orderTableHeaders.nth(0)).toContainText('Item')
    await expect(orderPage.orderTableHeaders.nth(1)).toContainText('Quantity')
    await expect(orderPage.orderTableHeaders.nth(2)).toContainText('Price')
  })

  test('can see order items in table', async ({ page }) => {
    const orderPage = await OrderSubmittedPage.verifyOnPage(page)
    const rowCount = await orderPage.orderTableRows.count()
    expect(rowCount).toBeGreaterThan(0)

    await expect(orderPage.orderTableRows.nth(0)).toContainText('£')
  })

  test('can see your money summary', async ({ page }) => {
    const orderPage = await OrderSubmittedPage.verifyOnPage(page)
    await expect(orderPage.yourMoneyHeading).toBeVisible()
    await expect(orderPage.summaryListKeys.nth(0)).toHaveText('Spends')
    await expect(orderPage.summaryListKeys.nth(1)).toHaveText('Order total')
    await expect(orderPage.summaryListKeys.nth(2)).toHaveText('Spends after order')
  })

  test('can see what happens next section', async ({ page }) => {
    const orderPage = await OrderSubmittedPage.verifyOnPage(page)
    await expect(orderPage.whatHappensNextHeading).toBeVisible()
    await expect(orderPage.yourOrderLink).toBeVisible()
  })

  test('can see back to canteen button', async ({ page }) => {
    const orderPage = await OrderSubmittedPage.verifyOnPage(page)
    await expect(orderPage.backToCanteenButton).toBeVisible()
    await expect(orderPage.backToCanteenButton).toHaveAttribute('href', '/')
  })
})
