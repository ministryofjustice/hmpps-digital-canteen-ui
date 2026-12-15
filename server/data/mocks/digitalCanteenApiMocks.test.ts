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
    it('has the categories and product counts in the UCD designs, sorted by name', async () => {
      const { categories } = await mocks.getPrisonProducts.mock({ prisonId: 'HEI', limit: 12, offset: 0 })

      expect(categories).toEqual([
        { name: 'BATTERIES', count: 2 },
        { name: 'BISCUITS_AND_BAKERY', count: 15 },
        { name: 'CHILLED_AND_DAIRY', count: 23 },
        { name: 'CLEANING_AND_LAUNDRY', count: 4 },
        { name: 'FRUIT_AND_VEGETABLES', count: 12 },
        { name: 'GROCERIES', count: 21 },
        { name: 'HOT_DRINKS', count: 10 },
        { name: 'RELIGIOUS_ITEMS', count: 10 },
        { name: 'SOFT_DRINKS', count: 10 },
        { name: 'STAMPS_STATIONERY_AND_CARDS', count: 9 },
        { name: 'SWEETS_AND_SNACKS', count: 16 },
        { name: 'TOBACCO_AND_VAPING', count: 15 },
        { name: 'TOILETRIES_AND_HEALTH', count: 12 },
      ])
    })

    it('returns a page of all products, sorted by title, with the total count', async () => {
      const { products, count, offset, limit } = await mocks.getPrisonProducts.mock({
        prisonId: 'HEI',
        limit: 12,
        offset: 0,
      })

      expect({ count, offset, limit }).toEqual({ count: 159, offset: 0, limit: 12 })
      expect(products.map(product => product.title).slice(0, 4)).toEqual([
        '10p Postage Stamp',
        '1p Postage Stamp',
        '1st Class Stamp',
        '2nd Class Stamp',
      ])
      expect(products[0]).toEqual({
        id: 'prod_10p-postage-stamp',
        title: '10p Postage Stamp',
        description: '10p Postage Stamp',
        thumbnail: '/assets/images/products/placeholder.svg',
        selectionCategory: 'STAMPS_STATIONERY_AND_CARDS',
        allergens: [],
        variantId: 'variant_10p-postage-stamp',
        price: 0.1,
        currencyCode: 'gbp',
      })
    })

    it('returns the remaining products on the last page, and none after it', async () => {
      expect((await mocks.getPrisonProducts.mock({ prisonId: 'HEI', limit: 12, offset: 156 })).products).toHaveLength(3)
      expect((await mocks.getPrisonProducts.mock({ prisonId: 'HEI', limit: 12, offset: 168 })).products).toEqual([])
    })

    it("returns a category's products, with counts matching the category list", async () => {
      const { categories } = await mocks.getPrisonProducts.mock({ prisonId: 'HEI', limit: 12, offset: 0 })

      const counts = await Promise.all(
        categories.map(async category => {
          const { products, count } = await mocks.getPrisonProducts.mock({
            prisonId: 'HEI',
            category: category.name,
            limit: 200,
            offset: 0,
          })
          expect(products.every(product => product.selectionCategory === category.name)).toBe(true)
          return count
        }),
      )
      expect(counts).toEqual(categories.map(category => category.count))
    })

    it('has each listed product by its id, with the same variant and price, for the basket', async () => {
      const { products } = await mocks.getPrisonProducts.mock({ prisonId: 'HEI', limit: 200, offset: 0 })

      await Promise.all(
        products.map(async listed => {
          const { product } = await mocks.getProduct.mock({ prisonId: 'HEI', productId: listed.id })
          expect(product.id).toEqual(listed.id)
          expect(product.variants[0].id).toEqual(listed.variantId)
          expect(product.variants[0].calculatedPrice.calculatedAmount).toEqual(listed.price)
          expect(product.metadata.allergens).toEqual(listed.allergens)
        }),
      )
    })

    it('returns a product by its id, and a 404 for an unknown id', async () => {
      const { product } = await mocks.getProduct.mock({ prisonId: 'HEI', productId: 'prod_1st-class-stamp' })

      expect(product).toEqual(expect.objectContaining({ id: 'prod_1st-class-stamp', title: '1st Class Stamp' }))
      await expect(mocks.getProduct.mock({ prisonId: 'HEI', productId: 'prod_not-a-product' })).rejects.toEqual(
        expect.objectContaining({ responseStatus: 404 }),
      )
    })

    it('has unique product titles, as ids are made from them', () => {
      const titles = catalogueData.categories.flatMap(category => category.products.map(product => product.title))
      expect(titles.filter((title, index) => titles.indexOf(title) !== index)).toEqual([])
    })

    it('only uses the 14 UK food allergens', () => {
      const ukAllergens = [
        'celery',
        'cereals containing gluten',
        'crustaceans',
        'eggs',
        'fish',
        'lupin',
        'milk',
        'molluscs',
        'mustard',
        'nuts',
        'peanuts',
        'sesame',
        'soya',
        'sulphites',
      ]
      const allergens = catalogueData.categories.flatMap(category => category.products.flatMap(p => p.allergens))
      expect(allergens.filter(allergen => !ukAllergens.includes(allergen))).toEqual([])
    })
  })

  describe('basket', () => {
    it('has products from the catalogue, at their prices, with consistent totals', async () => {
      const basket = await mocks.retrieveCurrentBasket.mock({ metadata: { offenderNo: 'A1234BC', cartId: null } })
      const { products } = await mocks.getPrisonProducts.mock({ prisonId: 'HEI', limit: 200, offset: 0 })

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
    expect(nextPage.categories[0].name).toEqual('BATTERIES')
    expect(nextPage.products[0].title).toEqual('10p Postage Stamp')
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
