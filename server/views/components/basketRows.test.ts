import express from 'express'
import nunjucks from 'nunjucks'
import nunjucksSetup from '../../utils/nunjucksSetup'
import { ApplicationInfo } from '../../applicationInfo'
import { BasketRow } from '../../services/basketService'

const render = (rows: BasketRow[]): string => {
  nunjucksSetup(express(), { applicationName: 'test' } as ApplicationInfo)
  return nunjucks.renderString(
    '{% from "components/basket-rows.njk" import basketRows %}{{ basketRows(rows, "csrf-token", "/canteen/checkout") }}',
    { rows },
  )
}

const row = (quantity: number): BasketRow => ({
  variantId: 'variant_1st-class-stamp',
  productId: '1st-class-stamp',
  title: '1st Class Stamp',
  quantity,
  atMaxQuantity: false,
  href: '/canteen/product/1st-class-stamp',
  unitPrice: '£0.63',
  lineTotal: `£${(0.63 * quantity).toFixed(2)}`,
})

describe('basket-rows.njk', () => {
  it("shows each product's link, price, review mode basket control and total", () => {
    const html = render([row(2)])

    expect(html).toContain('<a class="govuk-link" href="/canteen/product/1st-class-stamp">1st Class Stamp</a>')
    expect(html).toContain('£0.63')
    expect(html).toMatch(/data-basket-line-total>£1.26</)
    expect(html).toContain('name="mode" value="review"')
    expect(html).toContain('name="returnTo" value="/canteen/checkout"')
    expect(html).toContain('name="_csrf" value="csrf-token"')
    // expect(html).toMatch(/value="remove"[\s\S]*Remove<span class="govuk-visually-hidden"> 1st Class Stamp from basket/)
    expect(html).not.toMatch(/value="decrease"[^>]*disabled/)
  })

  it('disables − at a quantity of 1, so a product is only removed with Remove', () => {
    expect(render([row(1)])).toMatch(/value="decrease"[^>]*disabled/)
  })

  it('says the basket is empty with no rows', () => {
    const html = render([])

    expect(html).toContain('Your basket is empty.')
    expect(html).not.toContain('<table')
  })
})
