import { expect, test } from '@playwright/test'
import { loginWithPrisonerAuth } from '../testUtils'
import config from '../../server/config'
import CurrentOrderPage from '../pages/currentOrderPage'

test.describe('Canteen current order page', () => {
  test.beforeEach(async ({ page }) => {
    await loginWithPrisonerAuth(page)
    await page.goto('/canteen/current-order')
  })

  test('can see page heading with username', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Current canteen window')
  })
  test('can see correct breadcrumbs', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Home' })).toHaveAttribute('href', config.launchpadHome)

    await expect(page.getByRole('link', { name: 'Canteen' })).toHaveAttribute('href', '/')

    await expect(page.locator('.govuk-breadcrumbs__list-item').last()).toContainText('Current order')
  })

  test('Table data: caption, headers, initial rows, and summary list', async ({ page }) => {
    const checkoutPage = await CurrentOrderPage.verifyOnPage(page)
    await expect(checkoutPage.table).toBeVisible()
    await expect(checkoutPage.headers).toHaveCount(4)

    await expect(checkoutPage.rows).toHaveCount(2)

    const firstRowCells = checkoutPage.rows.nth(0).locator('td')
    await expect(firstRowCells.nth(0)).toContainText('Orange')
    await expect(firstRowCells.nth(1)).toContainText('1')
    await expect(firstRowCells.nth(2)).toHaveText('£ 0.70')

    const secondRowCells = checkoutPage.rows.nth(1).locator('td')
    await expect(secondRowCells.nth(0)).toContainText('Apple')
    await expect(secondRowCells.nth(1)).toContainText('2')
    await expect(secondRowCells.nth(2)).toHaveText('£ 1.20')

    // can see summary list
    await expect(checkoutPage.summaryList).toBeVisible()
    await expect(checkoutPage.summaryList).toContainText('Order total')
    await expect(checkoutPage.summaryList).toContainText('£1.90')
  })

  test('can see action buttons', async ({ page }) => {
    const checkoutPage = await CurrentOrderPage.verifyOnPage(page)

    await expect(checkoutPage.buttonGroup).toBeVisible()
    await expect(checkoutPage.buttonGroup.getByRole('button', { name: 'Cancel order' })).toBeVisible()
    await expect(checkoutPage.buttonGroup.getByRole('button', { name: 'Back to Canteen' })).toBeVisible()
    await expect(checkoutPage.buttonGroup.getByRole('button', { name: 'Back to Canteen' })).toHaveAttribute(
      'href',
      '/canteen',
    )
  })
})
