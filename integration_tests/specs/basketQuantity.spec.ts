import { expect, test } from '@playwright/test'
import { loginWithPrisonerAuth, resetStubs } from '../testUtils'
import CanteenHomePage from '../pages/canteenHomePage'
import digitalCanteenApi from '../mockApis/digitalCanteenApi'

// The product catalogue is the app's mock API responses (server/data/mocks): the first page starts with these products
const TEN_PENCE_STAMP = '10p Postage Stamp'
const FIRST_CLASS_STAMP = '1st Class Stamp'

test.describe('Adding products to the basket, and changing their quantity', () => {
  test.beforeEach(async ({ page }) => {
    await resetStubs()
    // The home page shows the prisoner's spends balance
    await digitalCanteenApi.stubGetBalances('A-BOOKING-ID')
    await digitalCanteenApi.stubPrisonCatalogue('CKI')
    await digitalCanteenApi.stubGetProducts('prod_01M9WJNAFV6306QJT1DK9XM24C')
    await digitalCanteenApi.stubGetProducts('prod_01M9WJNAFVMDABS95T39JD5N44')
    await loginWithPrisonerAuth(page)
    await page.goto('/canteen')
  })

  test('starts with an empty basket', async ({ page }) => {
    const canteenPage = await CanteenHomePage.verifyOnPage(page)

    await expect(canteenPage.basketLabel).toHaveText('Basket total (0 items)')
    await expect(canteenPage.basketTotal).toHaveText('£ 0.00')
    await expect(canteenPage.productCard(TEN_PENCE_STAMP).getByRole('button', { name: /Add to basket/ })).toBeVisible()
  })

  test('adding a product shows its quantity selector, and updates the basket total, without reloading', async ({
    page,
  }) => {
    const canteenPage = await CanteenHomePage.verifyOnPage(page)
    const card = canteenPage.productCard(TEN_PENCE_STAMP)
    await page.evaluate(() => {
      ;(window as unknown as { notReloaded: boolean }).notReloaded = true
    })

    await card.getByRole('button', { name: `Add to basket ${TEN_PENCE_STAMP}` }).click()

    await expect(card.getByRole('button', { name: `Remove one ${TEN_PENCE_STAMP}` })).toBeVisible()
    await expect(card.getByRole('button', { name: `Add one more ${TEN_PENCE_STAMP}` })).toBeFocused()
    await expect(card.locator('[data-qa="product-quantity"]')).toHaveText('1 in basket')
    await expect(card.getByRole('button', { name: /Add to basket/ })).toHaveCount(0)
    await expect(canteenPage.basketLabel).toHaveText('Basket total (1 item)')
    await expect(canteenPage.basketTotal).toHaveText('£ 0.10')
    expect(await page.evaluate(() => (window as unknown as { notReloaded: boolean }).notReloaded)).toBe(true)
  })

  test('the increase and decrease controls change the quantity and basket total, and 0 shows Add to basket again', async ({
    page,
  }) => {
    const canteenPage = await CanteenHomePage.verifyOnPage(page)
    const card = canteenPage.productCard(TEN_PENCE_STAMP)
    const quantity = card.locator('[data-qa="product-quantity"]')

    await card.getByRole('button', { name: `Add to basket ${TEN_PENCE_STAMP}` }).click()
    await card.getByRole('button', { name: `Add one more ${TEN_PENCE_STAMP}` }).click()
    await card.getByRole('button', { name: `Add one more ${TEN_PENCE_STAMP}` }).click()
    await expect(quantity).toHaveText('3 in basket')
    await expect(canteenPage.basketLabel).toHaveText('Basket total (3 items)')
    await expect(canteenPage.basketTotal).toHaveText('£ 0.30')

    await card.getByRole('button', { name: `Remove one ${TEN_PENCE_STAMP}` }).click()
    await expect(quantity).toHaveText('2 in basket')
    await expect(card.getByRole('button', { name: `Remove one ${TEN_PENCE_STAMP}` })).toBeFocused()
    await expect(canteenPage.basketTotal).toHaveText('£ 0.20')

    await card.getByRole('button', { name: `Remove one ${TEN_PENCE_STAMP}` }).click()
    await card.getByRole('button', { name: `Remove one ${TEN_PENCE_STAMP}` }).click()
    await expect(card.getByRole('button', { name: `Add to basket ${TEN_PENCE_STAMP}` })).toBeFocused()
    await expect(canteenPage.basketLabel).toHaveText('Basket total (0 items)')
    await expect(canteenPage.basketTotal).toHaveText('£ 0.00')
  })

  test('the basket total adds up every product', async ({ page }) => {
    const canteenPage = await CanteenHomePage.verifyOnPage(page)

    await canteenPage
      .productCard(TEN_PENCE_STAMP)
      .getByRole('button', { name: /Add to basket/ })
      .click()
    await canteenPage
      .productCard(FIRST_CLASS_STAMP)
      .getByRole('button', { name: /Add to basket/ })
      .click()
    await canteenPage
      .productCard(FIRST_CLASS_STAMP)
      .getByRole('button', { name: `Add one more ${FIRST_CLASS_STAMP}` })
      .click()

    await expect(canteenPage.basketLabel).toHaveText('Basket total (3 items)')
    await expect(canteenPage.basketTotal).toHaveText('£ 3.50')
  })

  test('changes made at the same time to different products are all kept', async ({ page }) => {
    const canteenPage = await CanteenHomePage.verifyOnPage(page)

    // Both submitted in the same instant, as two very fast clicks would be. The basket is kept in the session, so
    // changes made at the same time could otherwise each start from the same basket, and one be lost
    await page.evaluate(() => {
      ;[
        'basket-control-variant_01M9WJNB3Q0E108KPN8X2PHMD9',
        'basket-control-variant_01M9WJNB3Q4SVVVGH9B7049JCF',
      ].forEach(id => {
        const form = document.getElementById(id) as HTMLFormElement
        form.requestSubmit(form.querySelector<HTMLButtonElement>('[data-basket-action="add"]'))
      })
    })

    await expect(canteenPage.basketLabel).toHaveText('Basket total (2 items)')
    await expect(canteenPage.basketTotal).toHaveText('£ 1.80')
    await page.reload()
    await expect(canteenPage.basketLabel).toHaveText('Basket total (2 items)')
  })

  test('the basket is kept when the page is reloaded, and on other pages and categories', async ({ page }) => {
    let canteenPage = await CanteenHomePage.verifyOnPage(page)
    await canteenPage
      .productCard(TEN_PENCE_STAMP)
      .getByRole('button', { name: /Add to basket/ })
      .click()
    await expect(canteenPage.basketLabel).toHaveText('Basket total (1 item)')

    await page.reload()
    canteenPage = await CanteenHomePage.verifyOnPage(page)
    await expect(canteenPage.productCard(TEN_PENCE_STAMP).locator('[data-qa="product-quantity"]')).toHaveText(
      '1 in basket',
    )

    await page.goto('/canteen?page=2')
    canteenPage = await CanteenHomePage.verifyOnPage(page)
    await expect(canteenPage.basketLabel).toHaveText('Basket total (1 item)')

    await page.goto('/canteen?category=STAMPS')
    canteenPage = await CanteenHomePage.verifyOnPage(page)
    await expect(canteenPage.productCard(TEN_PENCE_STAMP).locator('[data-qa="product-quantity"]')).toHaveText(
      '1 in basket',
    )
    await expect(canteenPage.basketTotal).toHaveText('£ 0.10')
  })

  test('tells screen reader users what changed', async ({ page }) => {
    const canteenPage = await CanteenHomePage.verifyOnPage(page)

    await canteenPage
      .productCard(TEN_PENCE_STAMP)
      .getByRole('button', { name: /Add to basket/ })
      .click()

    await expect(page.locator('[data-basket-status]')).toHaveText(
      `${TEN_PENCE_STAMP}: 1 in basket. Basket total (1 item), £0.10.`,
    )
  })
})

test.describe('Without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test.beforeEach(async ({ page }) => {
    await resetStubs()
    // The home page shows the prisoner's spends balance
    await digitalCanteenApi.stubGetBalances('A-BOOKING-ID')
    await digitalCanteenApi.stubPrisonCatalogue('CKI')
    await digitalCanteenApi.stubGetProducts('prod_01M9WJNAFVMDABS95T39JD5N44')
    await loginWithPrisonerAuth(page)
    await page.goto('/canteen?category=STAMPS')
  })

  test('the basket controls work as forms, returning to the same page', async ({ page }) => {
    let canteenPage = await CanteenHomePage.verifyOnPage(page)

    await canteenPage
      .productCard(TEN_PENCE_STAMP)
      .getByRole('button', { name: /Add to basket/ })
      .click()

    await expect(page).toHaveURL(/\/canteen\?category=STAMPS#basket-control-variant_01M9WJNB3Q0E108KPN8X2PHMD9$/)
    canteenPage = await CanteenHomePage.verifyOnPage(page)
    await expect(canteenPage.productCard(TEN_PENCE_STAMP).locator('[data-qa="product-quantity"]')).toHaveText(
      '1 in basket',
    )
    await expect(canteenPage.basketLabel).toHaveText('Basket total (1 item)')

    await canteenPage
      .productCard(TEN_PENCE_STAMP)
      .getByRole('button', { name: `Add one more ${TEN_PENCE_STAMP}` })
      .click()
    await expect(canteenPage.basketTotal).toHaveText('£ 0.20')
  })
})
