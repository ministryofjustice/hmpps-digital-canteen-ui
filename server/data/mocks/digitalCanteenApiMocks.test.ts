import DigitalCanteenApiClient from '../digitalCanteenApiClient'
import mocks from './digitalCanteenApiMocks'
import catalogueData from './data/catalogue.json'

describe('digitalCanteenApiMocks', () => {
  it('has a mock for every DigitalCanteenApiClient endpoint', () => {
    const endpoints = Object.getOwnPropertyNames(DigitalCanteenApiClient.prototype).filter(
      name => name !== 'constructor',
    )

    expect(Object.keys(mocks).sort()).toEqual(endpoints.sort())
  })

  describe('product catalogue', () => {
    const allProducts = () => mocks.getPrisonProducts.mock({ prisonId: 'CKI', limit: 1000, offset: 0 })

    it("has CKI's 627 products in their 68 selection categories, sorted by name", async () => {
      const { categories, count } = await allProducts()

      expect(count).toEqual(627)
      expect(categories).toHaveLength(68)
      expect(categories.slice(0, 3)).toEqual([
        { name: 'BAKERY & CAKE', count: 13 },
        { name: 'BATTERIES', count: 4 },
        { name: 'BISCUITS', count: 15 },
      ])
      expect(categories).toContainEqual({ name: 'CONFECTIONERY - BAGS', count: 15 })
      expect(categories.map(category => category.name)).toEqual(
        [...categories.map(category => category.name)].sort((a, b) => a.localeCompare(b, 'en')),
      )
      expect(categories.reduce((total, category) => total + category.count, 0)).toEqual(627)
    })

    it('returns a page of all products, sorted by title, with the total count', async () => {
      const { products, count, offset, limit } = await mocks.getPrisonProducts.mock({
        prisonId: 'CKI',
        limit: 12,
        offset: 0,
      })

      expect({ count, offset, limit }).toEqual({ count: 627, offset: 0, limit: 12 })
      expect(products.map(product => product.title).slice(0, 3)).toEqual([
        '10 A4 Index Dividers Assorte',
        '10p Postage Stamp',
        '12 HB Pencils with Erasers',
      ])
      expect(products[1]).toEqual({
        id: 'prod_01M9WJNAFVMDABS95T39JD5N44',
        title: '10p Postage Stamp',
        description: '10p Postage Stamp Sheet 25s',
        thumbnail: '/assets/images/products/placeholder.svg',
        selectionCategory: 'STAMPS',
        allergens: null,
        variantId: 'variant_01M9WJNB3Q0E108KPN8X2PHMD9',
        price: 0.1,
        currencyCode: 'gbp',
      })
    })

    it('returns the remaining products on the last page, and none after it', async () => {
      expect((await mocks.getPrisonProducts.mock({ prisonId: 'CKI', limit: 12, offset: 624 })).products).toHaveLength(3)
      expect((await mocks.getPrisonProducts.mock({ prisonId: 'CKI', limit: 12, offset: 636 })).products).toEqual([])
    })

    it("returns a category's products, with counts matching the category list", async () => {
      const { categories } = await allProducts()

      const counts = await Promise.all(
        categories.map(async category => {
          const { products, count } = await mocks.getPrisonProducts.mock({
            prisonId: 'CKI',
            category: category.name,
            limit: 1000,
            offset: 0,
          })
          expect(products.every(product => product.selectionCategory === category.name)).toBe(true)
          return count
        }),
      )
      expect(counts).toEqual(categories.map(category => category.count))
    })

    it('has each listed product by its id, with the same variant, price and allergens, for the basket', async () => {
      const { products } = await allProducts()

      await Promise.all(
        products.map(async listed => {
          const { product } = await mocks.getProduct.mock({ prisonId: 'CKI', productId: listed.id })
          expect(product.id).toEqual(listed.id)
          expect(product.variants[0].id).toEqual(listed.variantId)
          expect(product.variants[0].calculatedPrice.calculatedAmount).toEqual(listed.price)
          expect(product.metadata?.allergens ?? null).toEqual(listed.allergens)
        }),
      )
    })

    it('returns a product by its id, and a 404 for an unknown id', async () => {
      const { product } = await mocks.getProduct.mock({ prisonId: 'CKI', productId: 'prod_01M9WJNAFV6306QJT1DK9XM24C' })

      expect(product).toEqual(
        expect.objectContaining({ id: 'prod_01M9WJNAFV6306QJT1DK9XM24C', title: '1st Class Stamp' }),
      )
      await expect(mocks.getProduct.mock({ prisonId: 'CKI', productId: 'prod_not-a-product' })).rejects.toEqual(
        expect.objectContaining({ responseStatus: 404 }),
      )
    })

    it('has only priced products, as the prison sells them', () => {
      const products = catalogueData.categories.flatMap(category => category.products)
      expect(products.every(product => typeof product.price === 'number' && product.price > 0)).toBe(true)
    })

    it('has unique product and variant ids', () => {
      const products = catalogueData.categories.flatMap(category => category.products)
      expect(new Set(products.map(product => product.id)).size).toEqual(products.length)
      expect(new Set(products.map(product => product.variantId)).size).toEqual(products.length)
    })

    it("has no allergens yet, as Medusa doesn't have them: null, not known, rather than none", () => {
      const products = catalogueData.categories.flatMap(category => category.products)
      expect(products.every(product => product.allergens === null)).toBe(true)
    })
  })

  describe('basket', () => {
    it('has products from the catalogue, at their prices, with consistent totals', async () => {
      const basket = await mocks.retrieveCurrentBasket.mock({ metadata: { offenderNo: 'A1234BC', cartId: null } })
      const { products } = await mocks.getPrisonProducts.mock({ prisonId: 'CKI', limit: 1000, offset: 0 })

      basket.items.forEach(item => {
        const product = products.find(p => p.variantId === item.variantId)
        expect(product?.price).toEqual(item.unitPrice)
        expect(item.lineTotal).toBeCloseTo(item.unitPrice * item.quantity, 2)
      })
      expect(basket.itemCount).toEqual(basket.items.reduce((total, item) => total + item.quantity, 0))
      expect(basket.allItemsTotal).toBeCloseTo(
        basket.items.reduce((total, item) => total + item.lineTotal, 0),
        2,
      )
    })
  })

  it('returns new data on every call, so changing a response does not change later ones', async () => {
    const page = await mocks.getPrisonProducts.mock({ prisonId: 'HEI', limit: 12, offset: 0 })
    page.categories.reverse()
    page.products[0].title = 'Changed'
    const basket = await mocks.retrieveCurrentBasket.mock({ metadata: { offenderNo: 'A1234BC', cartId: null } })
    basket.items.pop()

    const nextPage = await mocks.getPrisonProducts.mock({ prisonId: 'HEI', limit: 12, offset: 0 })
    expect(nextPage.categories[0].name).toEqual('BAKERY & CAKE')
    expect(nextPage.products[0].title).toEqual('10 A4 Index Dividers Assorte')
    expect(
      (await mocks.retrieveCurrentBasket.mock({ metadata: { offenderNo: 'A1234BC', cartId: null } })).items,
    ).toHaveLength(3)
  })

  it('returns a response from every endpoint', async () => {
    await expect(
      mocks.createMedusaUser.mock({ metadata: { prisonId: 'HEI', offenderNo: 'A1234BC' } }),
    ).resolves.toEqual({
      status: 'success',
    })
    await expect(
      mocks.addLineItems.mock({
        metadata: { prisonId: 'HEI', offenderNo: 'A1234BC', productVariantId: 'variant_x', cartId: null },
      }),
    ).resolves.toEqual({ cartId: 'cart_01MOCKBASKET' })
    await expect(
      mocks.removeLineItemFromBasket.mock({ metadata: { cartId: 'cart_1', lineItemId: 'item_1', quantity: 0 } }),
    ).resolves.toEqual({ cartId: 'cart_1' })
    await expect(mocks.removeBasket.mock({ metadata: { cartId: 'cart_1' } })).resolves.toEqual({ status: 'success' })
    await expect(mocks.retrievePrisonerBalances.mock('A1234BC')).resolves.toEqual(
      expect.objectContaining({
        cashPence: 1250,
        currency: 'GBP',
        damageObligationsPence: 0,
        savingsPence: 5000,
        spendsPence: 3000,
      }),
    )
  })
})
